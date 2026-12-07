import { useQuery } from "@tanstack/react-query";
import { getCompetitionMatches } from "../services/getCompetitionMatches";

const REFRESH_INTERVAL_MS = 5 * 60 * 1000;
// A freshly created lobby waits for its first sync, so poll faster until fixtures arrive.
const EMPTY_REFRESH_INTERVAL_MS = 10 * 1000;

export function useCompetitionMatches(competitionCode: string | null) {
    const {
        data: matches = [],
        isPending: loadingMatches,
        error: errorMatches,
    } = useQuery({
        queryKey: ['football_matches', competitionCode],
        queryFn: () => getCompetitionMatches(competitionCode!),
        enabled: !!competitionCode,
        refetchInterval: (query) => query.state.data?.length ? REFRESH_INTERVAL_MS : EMPTY_REFRESH_INTERVAL_MS,
    });

    return {
        matches,
        loadingMatches,
        errorMatches,
    };
}
