import { supabase } from "../../../shared/api/supabaseClient";
import { LeaderboardEntry } from "../../../shared/types/leaderboard.types";

export async function getBettingLeaderboard(lobbyId: string): Promise<LeaderboardEntry[]> {
    const { data, error } = await supabase.rpc('get_betting_leaderboard', { input_lobby_id: lobbyId });
    if (error) throw error;

    return (data ?? []).map((row) => ({
        username: row.username,
        userId: row.user_id,
        score: row.total_points,
        tiebreaker: row.total_goal_penalty,
    }));
}
