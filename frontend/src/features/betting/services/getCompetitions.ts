import { supabase } from "../../../shared/api/supabaseClient";
import { Competition } from "../types/betting.types";

export async function getCompetitions(): Promise<Competition[]> {
    const { data, error } = await supabase
        .from('competitions')
        .select('code, name, area, emblem_url')
        .eq('is_active', true)
        .order('name');

    if (error) throw error;

    return (data ?? []).map((row) => ({
        code: row.code,
        name: row.name,
        area: row.area,
        emblemUrl: row.emblem_url,
    }));
}
