// Syncs fixtures and results from football-data.org into public.football_matches.
//
// Called by pg_cron (every 10 minutes) and when a new betting lobby is created.
// Auth: request must carry the `x-sync-secret` header equal to the SYNC_SECRET secret.
//
// Body (optional): { "competitions": ["CL", "PL"] }
// Without body, every competition used by a betting lobby is synced.
//
// Bets are settled by the database trigger on football_matches, not here.

import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { FootballDataMatch, mapMatch, FootballMatchRow } from './mapping.ts';

const API_URL = 'https://api.football-data.org/v4';
const UPSERT_CHUNK = 500;

const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type CompetitionResponse = {
    competition?: { emblem?: string | null };
    matches: FootballDataMatch[];
};

// Free tier: 10 requests / minute. On 429 wait for the counter reset and retry once.
async function fetchCompetitionMatches(code: string, token: string): Promise<CompetitionResponse> {
    for (let attempt = 0; attempt < 2; attempt++) {
        const res = await fetch(`${API_URL}/competitions/${code}/matches`, {
            headers: { 'X-Auth-Token': token },
        });

        if (res.status === 429 && attempt === 0) {
            const resetSeconds = Number(res.headers.get('X-RequestCounter-Reset') ?? '60');
            await sleep((resetSeconds + 1) * 1000);
            continue;
        }

        if (!res.ok) {
            throw new Error(`football-data ${code}: HTTP ${res.status} ${await res.text()}`);
        }

        // Respect the per-minute limit before the next competition
        if (res.headers.get('X-Requests-Available-Minute') === '0') {
            const resetSeconds = Number(res.headers.get('X-RequestCounter-Reset') ?? '60');
            await sleep((resetSeconds + 1) * 1000);
        }

        return await res.json();
    }
    throw new Error(`football-data ${code}: rate limited`);
}

Deno.serve(async (req) => {
    if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

    const syncSecret = Deno.env.get('SYNC_SECRET');
    if (!syncSecret || req.headers.get('x-sync-secret') !== syncSecret) {
        return json({ error: 'Unauthorized' }, 401);
    }

    const apiToken = Deno.env.get('FOOTBALL_DATA_API_KEY');
    if (!apiToken) return json({ error: 'FOOTBALL_DATA_API_KEY is not set' }, 500);

    const supabase = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
        { auth: { persistSession: false } },
    );

    let requested: string[] | undefined;
    try {
        const body = await req.json();
        if (Array.isArray(body?.competitions)) requested = body.competitions.map(String);
    } catch {
        // empty body -> sync all active competitions
    }

    let codes: string[];
    if (requested?.length) {
        codes = requested;
    } else {
        const { data, error } = await supabase
            .from('lobbies')
            .select('competition_code')
            .eq('mode', 'betting')
            .not('competition_code', 'is', null);
        if (error) return json({ error: error.message }, 500);
        codes = [...new Set((data ?? []).map((row) => row.competition_code as string))];
    }

    const syncedAt = new Date().toISOString();
    const summary: Record<string, { upserted?: number; error?: string }> = {};

    for (const code of codes) {
        try {
            const { competition, matches } = await fetchCompetitionMatches(code, apiToken);

            const rows = matches
                .map((match) => mapMatch(match, code, syncedAt))
                .filter((row): row is FootballMatchRow => row !== null);

            for (let i = 0; i < rows.length; i += UPSERT_CHUNK) {
                const { error } = await supabase
                    .from('football_matches')
                    .upsert(rows.slice(i, i + UPSERT_CHUNK), { onConflict: 'provider,external_id' });
                if (error) throw new Error(error.message);
            }

            if (competition?.emblem) {
                await supabase.from('competitions').update({ emblem_url: competition.emblem }).eq('code', code);
            }

            summary[code] = { upserted: rows.length };
        } catch (error) {
            summary[code] = { error: error instanceof Error ? error.message : String(error) };
        }
    }

    const failed = Object.values(summary).some((s) => s.error);
    return json({ syncedAt, competitions: summary }, failed ? 207 : 200);
});
