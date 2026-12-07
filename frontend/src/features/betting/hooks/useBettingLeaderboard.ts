import { useQuery } from "@tanstack/react-query";
import { getBettingLeaderboard } from "../services/getBettingLeaderboard";

const REFRESH_INTERVAL_MS = 5 * 60 * 1000;

export function useBettingLeaderboard(lobbyId: string) {
    const {
        data: leaderboard = [],
        isPending: loadingLeaderboard,
        error: errorLeaderboard,
    } = useQuery({
        queryKey: ['betting_leaderboard', lobbyId],
        queryFn: () => getBettingLeaderboard(lobbyId),
        refetchInterval: REFRESH_INTERVAL_MS,
    });

    return {
        leaderboard,
        loadingLeaderboard,
        errorLeaderboard,
    };
}
