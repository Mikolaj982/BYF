import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { upsertBet } from "../services/upsertBet";
import { UpsertBetData } from "../types/betting.types";
import { MESSAGES } from "../../../utils/messages";
import { getErrorMessage } from "../../../utils/errorUtils/getErrorMessage";

export function useUpsertBet() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (betData: UpsertBetData) => upsertBet(betData),
        onSuccess: (_, { lobbyId }) => {
            queryClient.invalidateQueries({ queryKey: ['bets', lobbyId] });
            toast.success(MESSAGES.SUCCESS.SAVED_BET, { toastId: 'save-bet-success' });
        },
        onError: (error) => toast.error(getErrorMessage(error), { toastId: 'save-bet-error' }),
    });
}
