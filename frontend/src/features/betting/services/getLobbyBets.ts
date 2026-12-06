import { supabase } from "../../../shared/api/supabaseClient";
import { Bet } from "../types/betting.types";

export async function getLobbyBets(lobbyId: string): Promise<Bet[]> {
    const { data, error } = await supabase
        .from('bets')
        .select(`
            id,
            user_id,
            football_match_id,
            home_goals,
            away_goals,
            points,
            goal_penalty,
            profiles (username)
        `)
        .eq('lobby_id', lobbyId);

    if (error) throw error;

    return (data ?? []).map((row) => {
        const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;

        return {
            id: row.id,
            userId: row.user_id,
            username: profile?.username ?? 'unknown',
            footballMatchId: row.football_match_id,
            homeGoals: row.home_goals,
            awayGoals: row.away_goals,
            points: row.points,
            goalPenalty: row.goal_penalty,
        };
    });
}
