export type LeaderboardEntry = {
    username: string;
    score: number;
    userId: string;
    // Secondary ranking value (higher is better), e.g. goal penalty in betting lobbies.
    tiebreaker?: number;
};
