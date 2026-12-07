export type Competition = {
    code: string;
    name: string;
    area: string | null;
    emblemUrl: string | null;
};

export type Team = {
    name: string;
    shortName: string | null;
    crest: string | null;
};

// football-data.org statuses
export type FootballMatchStatus =
    | 'SCHEDULED'
    | 'TIMED'
    | 'IN_PLAY'
    | 'PAUSED'
    | 'FINISHED'
    | 'SUSPENDED'
    | 'POSTPONED'
    | 'CANCELLED'
    | 'AWARDED';

export type FootballMatch = {
    id: string;
    competitionCode: string;
    matchday: number | null;
    stage: string | null;
    homeTeam: Team;
    awayTeam: Team;
    kickoffAt: string;
    status: FootballMatchStatus;
    homeScore: number | null;
    awayScore: number | null;
};

export type Bet = {
    id: string;
    userId: string;
    username: string;
    footballMatchId: string;
    homeGoals: number;
    awayGoals: number;
    points: number | null;
    goalPenalty: number | null;
};

export type UpsertBetData = {
    lobbyId: string;
    footballMatchId: string;
    homeGoals: number;
    awayGoals: number;
};
