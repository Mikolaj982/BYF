import { supabase } from "../../../shared/api/supabaseClient";
import { UpsertBetData } from "../types/betting.types";

export async function upsertBet({ lobbyId, footballMatchId, homeGoals, awayGoals }: UpsertBetData): Promise<string> {
    const { data, error } = await supabase.rpc('upsert_bet', {
        input_lobby_id: lobbyId,
        input_football_match_id: footballMatchId,
        input_home_goals: homeGoals,
        input_away_goals: awayGoals,
    });

    if (error) throw error;
    return data;
}
