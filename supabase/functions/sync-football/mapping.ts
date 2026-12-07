// Pure mapping from football-data.org v4 match objects to football_matches rows.
// Kept free of runtime imports so it can be unit-tested outside Deno.

export const PROVIDER = 'football-data';

type ScorePair = { home: number | null; away: number | null } | null | undefined;

export type FootballDataTeam = {
    id: number | null;
    name: string | null;
    shortName?: string | null;
    tla?: string | null;
    crest?: string | null;
};

export type FootballDataMatch = {
    id: number;
    utcDate: string;
    status: string;
    matchday: number | null;
    stage: string | null;
    group: string | null;
    season?: { startDate?: string; endDate?: string } | null;
    homeTeam: FootballDataTeam;
    awayTeam: FootballDataTeam;
    score: {
        duration?: string | null;
        fullTime?: ScorePair;
        regularTime?: ScorePair;
    };
};

export type FootballMatchRow = {
    provider: string;
    external_id: number;
    competition_code: string;
    season: string | null;
    matchday: number | null;
    stage: string | null;
    group_name: string | null;
    home_team_name: string;
    home_team_short: string | null;
    home_team_crest: string | null;
    away_team_name: string;
    away_team_short: string | null;
    away_team_crest: string | null;
    kickoff_at: string;
    status: string;
    home_score: number | null;
    away_score: number | null;
    raw: unknown;
    last_synced_at: string;
};

// Bets are settled on the result after 90 minutes (+ stoppage time).
// football-data puts extra time / penalties into fullTime, the 90-minute
// result is then available in regularTime.
export function regularTimeScore(score: FootballDataMatch['score']): { home: number | null; away: number | null } {
    const pair = !score.duration || score.duration === 'REGULAR'
        ? score.fullTime
        : score.regularTime;

    return {
        home: pair?.home ?? null,
        away: pair?.away ?? null,
    };
}

export function formatSeason(season: FootballDataMatch['season']): string | null {
    const start = season?.startDate?.slice(0, 4);
    const end = season?.endDate?.slice(0, 4);
    if (!start) return null;
    return end && end !== start ? `${start}/${end}` : start;
}

// Matches without known teams yet (e.g. future knockout rounds) are skipped.
export function mapMatch(match: FootballDataMatch, competitionCode: string, syncedAt: string): FootballMatchRow | null {
    if (!match.homeTeam?.name || !match.awayTeam?.name) return null;

    const { home, away } = regularTimeScore(match.score);

    return {
        provider: PROVIDER,
        external_id: match.id,
        competition_code: competitionCode,
        season: formatSeason(match.season),
        matchday: match.matchday ?? null,
        stage: match.stage ?? null,
        group_name: match.group ?? null,
        home_team_name: match.homeTeam.name,
        home_team_short: match.homeTeam.shortName ?? match.homeTeam.tla ?? null,
        home_team_crest: match.homeTeam.crest ?? null,
        away_team_name: match.awayTeam.name,
        away_team_short: match.awayTeam.shortName ?? match.awayTeam.tla ?? null,
        away_team_crest: match.awayTeam.crest ?? null,
        kickoff_at: match.utcDate,
        status: match.status,
        home_score: home,
        away_score: away,
        raw: match,
        last_synced_at: syncedAt,
    };
}
