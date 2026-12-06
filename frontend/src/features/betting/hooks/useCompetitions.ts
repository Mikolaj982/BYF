import { useQuery } from "@tanstack/react-query";
import { getCompetitions } from "../services/getCompetitions";

export function useCompetitions() {
    const {
        data: competitions = [],
        isPending: loadingCompetitions,
        error: errorCompetitions,
    } = useQuery({
        queryKey: ['competitions'],
        queryFn: getCompetitions,
        staleTime: Infinity,
    });

    return {
        competitions,
        loadingCompetitions,
        errorCompetitions,
    };
}
