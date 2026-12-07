import { Bet, FootballMatch, FootballMatchStatus } from "../types/betting.types";

const OPEN_STATUSES: FootballMatchStatus[] = ['SCHEDULED', 'TIMED'];
const LIVE_STATUSES: FootballMatchStatus[] = ['IN_PLAY', 'PAUSED'];
const SETTLED_STATUSES: FootballMatchStatus[] = ['FINISHED', 'AWARDED'];
const VOID_STATUSES: FootballMatchStatus[] = ['POSTPONED', 'CANCELLED', 'SUSPENDED'];

// Mirrors the check in the upsert_bet RPC (the server is the source of truth).
export const isBettingOpen = (match: FootballMatch, now: Date = new Date()): boolean =>
    OPEN_STATUSES.includes(match.status) && new Date(match.kickoffAt).getTime() > now.getTime();

export const isLive = (match: FootballMatch): boolean => LIVE_STATUSES.includes(match.status);

export const isSettled = (match: FootballMatch): boolean => SETTLED_STATUSES.includes(match.status);

export const isVoid = (match: FootballMatch): boolean => VOID_STATUSES.includes(match.status);

export type MatchRound = {
    key: string;
    label: string;
    matches: FootballMatch[];
};

export const formatStage = (stage: string | null): string =>
    stage
        ? stage.toLowerCase().split('_').map((word, i) => i === 0 ? word[0].toUpperCase() + word.slice(1) : word).join(' ')
        : '';

const roundLabel = (match: FootballMatch): string => {
    const stage = formatStage(match.stage);
    if (match.matchday !== null) return stage ? `${stage} · Matchday ${match.matchday}` : `Matchday ${match.matchday}`;
    return stage || new Date(match.kickoffAt).toLocaleDateString('pl-PL');
};

// Groups matches (already sorted by kickoff) into consecutive rounds.
export const groupByRound = (matches: FootballMatch[]): MatchRound[] =>
    matches.reduce<MatchRound[]>((rounds, match) => {
        const label = roundLabel(match);
        const last = rounds[rounds.length - 1];

        if (last && last.label === label) {
            last.matches.push(match);
        } else {
            rounds.push({ key: `${label}-${match.id}`, label, matches: [match] });
        }
        return rounds;
    }, []);

export const getUpcomingMatches = (matches: FootballMatch[], now: Date = new Date()): FootballMatch[] =>
    matches.filter((match) => isBettingOpen(match, now));

// Matches already started/finished that matter for the lobby:
// played after the lobby was created, or having at least one bet.
export const getPlayedMatches = (
    matches: FootballMatch[],
    bets: Bet[],
    lobbyCreatedAt: string | null,
    now: Date = new Date(),
): FootballMatch[] => {
    const betMatchIds = new Set(bets.map((bet) => bet.footballMatchId));
    const createdAt = lobbyCreatedAt ? new Date(lobbyCreatedAt).getTime() : 0;

    return matches
        .filter((match) => !isBettingOpen(match, now) && new Date(match.kickoffAt).getTime() <= now.getTime())
        .filter((match) => betMatchIds.has(match.id) || new Date(match.kickoffAt).getTime() >= createdAt)
        .sort((a, b) => new Date(b.kickoffAt).getTime() - new Date(a.kickoffAt).getTime());
};

export const formatKickoff = (kickoffAt: string): string =>
    new Date(kickoffAt).toLocaleString('pl-PL', {
        weekday: 'short',
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    });

export const formatScore = (home: number | null, away: number | null): string =>
    home === null || away === null ? '– : –' : `${home} : ${away}`;
