import { supabase } from "../../../shared/api/supabaseClient";
import { LobbyMode } from "../types/lobby.types";

export type CreateLobbyData = {
    groupId: string;
    gameType: string;
    owner: string;
    mode: LobbyMode;
    competitionCode: string | null;
};

export async function createLobby(createLobbyData: CreateLobbyData): Promise<void> {
    const { groupId, gameType, owner, mode, competitionCode } = createLobbyData;
    const { error } = await supabase
        .from('lobbies')
        .insert([{
            group_id: groupId,
            game_type: gameType,
            created_by: owner,
            mode,
            competition_code: mode === 'betting' ? competitionCode : null,
        }]);

    if (error) throw error;
}
