-- =============================================================================
-- Group leaderboard based on placement points per lobby
--
-- Every lobby in the group is ranked separately, then players receive points
-- for their place in that lobby:
--     1st = 3, 2nd = 2, 3rd = 1, further places = 0
-- Ties share the same place (dense ranking, same as assignPlaces on frontend).
--
-- custom lobbies:  ranked by SUM(match_scores.score)
-- betting lobbies: ranked by SUM(points), then SUM(goal_penalty); only players
--                  with at least one settled bet are ranked
-- Lobbies without any played match / settled bet give no points.
-- =============================================================================

BEGIN;

CREATE OR REPLACE FUNCTION public.get_group_leaderboard(input_group_id uuid)
    RETURNS TABLE(username text, user_id uuid, total_score bigint)
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$
    WITH custom_results AS (
        SELECT
            m.lobby_id,
            ms.user_id,
            DENSE_RANK() OVER (
                PARTITION BY m.lobby_id
                ORDER BY SUM(ms.score) DESC
            ) AS place
        FROM match_scores ms
        JOIN matches m ON m.id = ms.match_id
        JOIN lobbies l ON l.id = m.lobby_id
        WHERE l.group_id = input_group_id
          AND l.mode = 'custom'
        GROUP BY m.lobby_id, ms.user_id
    ),
    betting_results AS (
        SELECT
            b.lobby_id,
            b.user_id,
            DENSE_RANK() OVER (
                PARTITION BY b.lobby_id
                ORDER BY SUM(b.points) DESC, SUM(b.goal_penalty) DESC
            ) AS place
        FROM bets b
        JOIN lobbies l ON l.id = b.lobby_id
        WHERE l.group_id = input_group_id
          AND l.mode = 'betting'
          AND b.points IS NOT NULL
        GROUP BY b.lobby_id, b.user_id
    ),
    placements AS (
        SELECT * FROM custom_results
        UNION ALL
        SELECT * FROM betting_results
    )
    SELECT
        p.username,
        pl.user_id,
        SUM(
            CASE pl.place
                WHEN 1 THEN 3
                WHEN 2 THEN 2
                WHEN 3 THEN 1
                ELSE 0
            END
        )::bigint AS total_score
    FROM placements pl
    JOIN profiles p ON p.id = pl.user_id
    GROUP BY p.username, pl.user_id
    ORDER BY total_score DESC, p.username;
$$;

COMMIT;
