import { Bet, FootballMatch } from "../types/betting.types";
import { formatStage, getPlayedMatches, getUpcomingMatches, groupByRound, isBettingOpen } from "./bettingUtils";

const NOW = new Date('2026-12-06T12:00:00Z');

const match = (overrides: Partial<FootballMatch>): FootballMatch => ({
    id: 'm',
    competitionCode: 'CL',
    matchday: 6,
    stage: 'LEAGUE_STAGE',
    homeTeam: { name: 'Real Madrid CF', shortName: 'Real Madrid', crest: null },
    awayTeam: { name: 'FC Bayern München', shortName: 'Bayern', crest: null },
    kickoffAt: '2026-12-09T20:00:00Z',
    status: 'TIMED',
    homeScore: null,
    awayScore: null,
    ...overrides,
});

const bet = (footballMatchId: string): Bet => ({
    id: `bet-${footballMatchId}`,
    userId: 'u1',
    username: 'alice',
    footballMatchId,
    homeGoals: 1,
    awayGoals: 0,
    points: null,
    goalPenalty: null,
});

describe('isBettingOpen', () => {
    it('should be open for scheduled match before kickoff', () => {
        expect(isBettingOpen(match({}), NOW)).toBe(true);
    });

    it('should be closed after kickoff', () => {
        expect(isBettingOpen(match({ kickoffAt: '2026-12-06T11:59:00Z' }), NOW)).toBe(false);
    });

    it('should be closed for postponed match', () => {
        expect(isBettingOpen(match({ status: 'POSTPONED' }), NOW)).toBe(false);
    });
});

describe('groupByRound', () => {
    it('should group consecutive matches by stage and matchday', () => {
        const rounds = groupByRound([
            match({ id: 'a', matchday: 6 }),
            match({ id: 'b', matchday: 6 }),
            match({ id: 'c', matchday: 7 }),
        ]);

        expect(rounds.map(r => r.label)).toEqual(['League stage · Matchday 6', 'League stage · Matchday 7']);
        expect(rounds[0].matches.map(m => m.id)).toEqual(['a', 'b']);
    });
});

describe('getUpcomingMatches / getPlayedMatches', () => {
    const matches = [
        match({ id: 'old', kickoffAt: '2026-11-01T20:00:00Z', status: 'FINISHED', homeScore: 1, awayScore: 0 }),
        match({ id: 'old-bet', kickoffAt: '2026-11-02T20:00:00Z', status: 'FINISHED', homeScore: 2, awayScore: 2 }),
        match({ id: 'recent', kickoffAt: '2026-12-05T20:00:00Z', status: 'FINISHED', homeScore: 0, awayScore: 0 }),
        match({ id: 'live', kickoffAt: '2026-12-06T11:30:00Z', status: 'IN_PLAY' }),
        match({ id: 'next', kickoffAt: '2026-12-09T20:00:00Z' }),
    ];

    it('should return only matches open for betting', () => {
        expect(getUpcomingMatches(matches, NOW).map(m => m.id)).toEqual(['next']);
    });

    it('should return played matches after lobby creation or with bets, newest first', () => {
        const played = getPlayedMatches(matches, [bet('old-bet')], '2026-12-01T00:00:00Z', NOW);

        expect(played.map(m => m.id)).toEqual(['live', 'recent', 'old-bet']);
    });
});

describe('formatStage', () => {
    it('should format provider stage names', () => {
        expect(formatStage('QUARTER_FINALS')).toBe('Quarter finals');
        expect(formatStage(null)).toBe('');
    });
});
