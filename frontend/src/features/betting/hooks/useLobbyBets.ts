import { useQuery } from "@tanstack/react-query";
import { getLobbyBets } from "../services/getLobbyBets";

const REFRESH_INTERVAL_MS = 5 * 60 * 1000;

export function useLobbyBets(lobbyId: string) {
    const {
        data: bets = [],
        isPending: loadingBets,
        error: errorBets,
    } = useQuery({
        queryKey: ['bets', lobbyId],
        queryFn: () => getLobbyBets(lobbyId),
        enabled: !!lobbyId,
        refetchInterval: REFRESH_INTERVAL_MS,
    });

    return {
        bets,
        loadingBets,
        errorBets,
    };
}
