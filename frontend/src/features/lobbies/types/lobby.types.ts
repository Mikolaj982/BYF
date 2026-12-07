export type LobbyMode = 'custom' | 'betting';

export type BetsVisibility = 'visible' | 'hidden_until_kickoff';

export type Lobby = {
    id: string;
    groupId: string;
    gameType: string;
    createdBy: string;
    createdAt: string | null;
    mode: LobbyMode;
    competitionCode: string | null;
    betsVisibility: BetsVisibility;
};

export type LobbyMember = {
    userId: string;
    username: string;
};

export type LobbyMatchData = {
    lobbyId: string;
    gameName: string;
    participants: {
        user_id: string;
        score: number;
    }[];
};

export type Player = {
    userId: string;
    username: string;
    score: number;
};

export type Match = {
    matchId: string;
    gameName: string;
    players: Player[];
    createdAt: string;
    owner: string;
};

export type DeleteLobbyMemberProps = {
    targetUserId: string;
    lobbyId: string;
};