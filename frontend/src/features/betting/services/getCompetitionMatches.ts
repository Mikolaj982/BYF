import { supabase } from "../../../shared/api/supabaseClient";
import { FootballMatch, FootballMatchStatus } from "../types/betting.types";

export async function getCompetitionMatches(competitionCode: string): Promise<FootballMatch[]> {
    const { data, error } = await supabase
        .from('football_matches')
        .select(`
            id,
            competition_code,
            matchday,
            stage,
            home_team_name,
            home_team_short,
            home_team_crest,
            away_team_name,
            away_team_short,
            away_team_crest,
            kickoff_at,
            status,
            home_score,
            away_score
        `)
        .eq('competition_code', competitionCode)
        .order('kickoff_at');

    if (error) throw error;

    return (data ?? []).map((row) => ({
        id: row.id,
        competitionCode: row.competition_code,
        matchday: row.matchday,
        stage: row.stage,
        homeTeam: {
            name: row.home_team_name,
            shortName: row.home_team_short,
            crest: row.home_team_crest,
        },
        awayTeam: {
            name: row.away_team_name,
            shortName: row.away_team_short,
            crest: row.away_team_crest,
        },
        kickoffAt: row.kickoff_at,
        status: row.status as FootballMatchStatus,
        homeScore: row.home_score,
        awayScore: row.away_score,
    }));
}
