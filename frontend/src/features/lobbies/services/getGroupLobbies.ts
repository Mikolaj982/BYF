import { supabase } from "../../../shared/api/supabaseClient";
import { BetsVisibility, Lobby, LobbyMode } from "../types/lobby.types";

export async function getGroupLobbies(groupId: string): Promise<Lobby[]> {
    const { data, error } = await supabase
        .from('lobbies')
        .select(`
            id,
            group_id,
            game_type,
            created_by,
            created_at,
            mode,
            competition_code,
            bets_visibility
        `)
        .eq('group_id', groupId);

    if (error) throw error;

    return (data ?? []).flatMap((item) => {
        if (!item.group_id) return [];

        return [{
            id: item.id,
            groupId: item.group_id,
            gameType: item.game_type,
            createdBy: item.created_by,
            createdAt: item.created_at,
            mode: item.mode as LobbyMode,
            competitionCode: item.competition_code,
            betsVisibility: item.bets_visibility as BetsVisibility,
        }]
    });
}
