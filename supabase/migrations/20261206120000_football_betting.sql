-- =============================================================================
-- Football betting mode for lobbies
--
-- * lobbies.mode            'custom' (existing behaviour) | 'betting'
-- * competitions            whitelist of competitions available from the provider
-- * football_matches        fixtures/results synced from the external API
--                           (shared by all lobbies, written only by the sync job)
-- * bets                    one prediction per (lobby, user, match)
--     points                3 = exact score, 1 = correct outcome, 0 = miss
--     goal_penalty          -(|home diff| + |away diff|), always <= 0,
--                           tie-breaker when points are equal
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- competitions
-- -----------------------------------------------------------------------------
CREATE TABLE public.competitions (
    code       text PRIMARY KEY,
    name       text NOT NULL,
    area       text,
    emblem_url text,
    provider   text NOT NULL DEFAULT 'football-data',
    is_active  boolean NOT NULL DEFAULT true
);

-- Competitions included in the football-data.org free tier
INSERT INTO public.competitions (code, name, area) VALUES
    ('CL',  'UEFA Champions League',         'Europe'),
    ('PL',  'Premier League',                'England'),
    ('ELC', 'Championship',                  'England'),
    ('PD',  'La Liga',                       'Spain'),
    ('BL1', 'Bundesliga',                    'Germany'),
    ('SA',  'Serie A',                       'Italy'),
    ('FL1', 'Ligue 1',                       'France'),
    ('DED', 'Eredivisie',                    'Netherlands'),
    ('PPL', 'Primeira Liga',                 'Portugal'),
    ('BSA', 'Campeonato Brasileiro Série A', 'Brazil'),
    ('WC',  'FIFA World Cup',                'World'),
    ('EC',  'European Championship',         'Europe');

ALTER TABLE public.competitions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read competitions"
    ON public.competitions FOR SELECT TO authenticated USING (true);

-- -----------------------------------------------------------------------------
-- lobbies: mode, competition, bets visibility
-- -----------------------------------------------------------------------------
ALTER TABLE public.lobbies
    ADD COLUMN mode text NOT NULL DEFAULT 'custom',
    ADD COLUMN competition_code text REFERENCES public.competitions(code),
    ADD COLUMN bets_visibility text NOT NULL DEFAULT 'visible',
    ADD CONSTRAINT lobbies_mode_check
        CHECK (mode IN ('custom', 'betting')),
    ADD CONSTRAINT lobbies_bets_visibility_check
        CHECK (bets_visibility IN ('visible', 'hidden_until_kickoff')),
    ADD CONSTRAINT lobbies_competition_required_for_betting
        CHECK (
            (mode = 'betting' AND competition_code IS NOT NULL)
            OR (mode = 'custom' AND competition_code IS NULL)
        );

-- Mode and competition are fixed once the lobby exists
CREATE FUNCTION public.prevent_lobby_mode_change() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF NEW.mode IS DISTINCT FROM OLD.mode
       OR NEW.competition_code IS DISTINCT FROM OLD.competition_code THEN
        RAISE EXCEPTION 'Lobby mode and competition cannot be changed';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER lobbies_prevent_mode_change
    BEFORE UPDATE ON public.lobbies
    FOR EACH ROW EXECUTE FUNCTION public.prevent_lobby_mode_change();

-- -----------------------------------------------------------------------------
-- football_matches
-- -----------------------------------------------------------------------------
CREATE TABLE public.football_matches (
    id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    provider         text NOT NULL DEFAULT 'football-data',
    external_id      bigint NOT NULL,
    competition_code text NOT NULL REFERENCES public.competitions(code),
    season           text,
    matchday         integer,
    stage            text,
    group_name       text,
    home_team_name   text NOT NULL,
    home_team_short  text,
    home_team_crest  text,
    away_team_name   text NOT NULL,
    away_team_short  text,
    away_team_crest  text,
    kickoff_at       timestamptz NOT NULL,
    -- football-data statuses: SCHEDULED, TIMED, IN_PLAY, PAUSED, FINISHED,
    -- SUSPENDED, POSTPONED, CANCELLED, AWARDED
    status           text NOT NULL,
    home_score       integer,
    away_score       integer,
    raw              jsonb,
    last_synced_at   timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT football_matches_provider_external_id_key UNIQUE (provider, external_id)
);

CREATE INDEX football_matches_competition_kickoff_idx
    ON public.football_matches (competition_code, kickoff_at);

ALTER TABLE public.football_matches ENABLE ROW LEVEL SECURITY;

-- Read-only for users; writes only by the sync job (service_role bypasses RLS)
CREATE POLICY "Authenticated users can read football matches"
    ON public.football_matches FOR SELECT TO authenticated USING (true);

-- -----------------------------------------------------------------------------
-- bets
-- -----------------------------------------------------------------------------
CREATE TABLE public.bets (
    id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    lobby_id          uuid NOT NULL REFERENCES public.lobbies(id) ON DELETE CASCADE,
    user_id           uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    football_match_id uuid NOT NULL REFERENCES public.football_matches(id) ON DELETE CASCADE,
    home_goals        smallint NOT NULL CHECK (home_goals BETWEEN 0 AND 99),
    away_goals        smallint NOT NULL CHECK (away_goals BETWEEN 0 AND 99),
    points            smallint,
    goal_penalty      smallint CHECK (goal_penalty <= 0),
    created_at        timestamptz NOT NULL DEFAULT now(),
    updated_at        timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT bets_lobby_user_match_key UNIQUE (lobby_id, user_id, football_match_id)
);

CREATE INDEX bets_football_match_id_idx ON public.bets (football_match_id);

ALTER TABLE public.bets ENABLE ROW LEVEL SECURITY;

-- Group members can read bets of the lobby; when the lobby hides bets,
-- other players' bets become visible only after kickoff.
CREATE POLICY "Group members can read lobby bets"
    ON public.bets FOR SELECT TO authenticated
    USING (
        public.is_group_member((SELECT l.group_id FROM public.lobbies l WHERE l.id = bets.lobby_id))
        AND (
            bets.user_id = auth.uid()
            OR (SELECT l.bets_visibility FROM public.lobbies l WHERE l.id = bets.lobby_id) = 'visible'
            OR (SELECT fm.kickoff_at FROM public.football_matches fm WHERE fm.id = bets.football_match_id) <= now()
        )
    );
-- No INSERT/UPDATE/DELETE policies: bets are written only through upsert_bet().

-- -----------------------------------------------------------------------------
-- Scoring
-- -----------------------------------------------------------------------------
CREATE FUNCTION public.calculate_bet_score(
    bet_home integer, bet_away integer, result_home integer, result_away integer,
    OUT points smallint, OUT goal_penalty smallint
)
    LANGUAGE sql IMMUTABLE
    AS $$
    SELECT
        (CASE
            WHEN bet_home = result_home AND bet_away = result_away THEN 3
            WHEN sign(bet_home - bet_away) = sign(result_home - result_away) THEN 1
            ELSE 0
        END)::smallint,
        (-(abs(bet_home - result_home) + abs(bet_away - result_away)))::smallint;
$$;

-- Recalculates bets whenever a match result/status changes (also covers
-- later corrections of the score by the provider).
CREATE FUNCTION public.settle_football_match_bets() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
    IF NEW.status IN ('FINISHED', 'AWARDED')
       AND NEW.home_score IS NOT NULL AND NEW.away_score IS NOT NULL THEN
        UPDATE bets b
        SET (points, goal_penalty) = (
            SELECT s.points, s.goal_penalty
            FROM calculate_bet_score(b.home_goals, b.away_goals, NEW.home_score, NEW.away_score) s
        )
        WHERE b.football_match_id = NEW.id;
    ELSE
        -- Not finished (or cancelled/postponed): no points
        UPDATE bets
        SET points = NULL, goal_penalty = NULL
        WHERE football_match_id = NEW.id
          AND (points IS NOT NULL OR goal_penalty IS NOT NULL);
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER football_matches_settle_bets
    AFTER INSERT OR UPDATE OF status, home_score, away_score ON public.football_matches
    FOR EACH ROW EXECUTE FUNCTION public.settle_football_match_bets();

-- -----------------------------------------------------------------------------
-- RPC: place or change a bet
-- -----------------------------------------------------------------------------
CREATE FUNCTION public.upsert_bet(
    input_lobby_id uuid,
    input_football_match_id uuid,
    input_home_goals integer,
    input_away_goals integer
) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
    current_user_id uuid;
    lobby_record lobbies%ROWTYPE;
    match_record football_matches%ROWTYPE;
    bet_id uuid;
BEGIN
    current_user_id := auth.uid();

    IF current_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    IF input_home_goals IS NULL OR input_away_goals IS NULL
       OR input_home_goals NOT BETWEEN 0 AND 99
       OR input_away_goals NOT BETWEEN 0 AND 99 THEN
        RAISE EXCEPTION 'Invalid score';
    END IF;

    SELECT * INTO lobby_record FROM lobbies WHERE id = input_lobby_id;

    IF lobby_record.id IS NULL THEN
        RAISE EXCEPTION 'Lobby not found';
    END IF;

    IF lobby_record.mode <> 'betting' THEN
        RAISE EXCEPTION 'This lobby is not a betting lobby';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM lobby_members
        WHERE lobby_id = input_lobby_id AND user_id = current_user_id
    ) THEN
        RAISE EXCEPTION 'You must belong to this lobby';
    END IF;

    SELECT * INTO match_record FROM football_matches WHERE id = input_football_match_id;

    IF match_record.id IS NULL THEN
        RAISE EXCEPTION 'Match not found';
    END IF;

    IF match_record.competition_code <> lobby_record.competition_code THEN
        RAISE EXCEPTION 'Match does not belong to this lobby competition';
    END IF;

    IF match_record.kickoff_at <= now()
       OR match_record.status NOT IN ('SCHEDULED', 'TIMED') THEN
        RAISE EXCEPTION 'Betting is closed for this match';
    END IF;

    INSERT INTO bets (lobby_id, user_id, football_match_id, home_goals, away_goals)
    VALUES (input_lobby_id, current_user_id, input_football_match_id, input_home_goals, input_away_goals)
    ON CONFLICT (lobby_id, user_id, football_match_id)
    DO UPDATE SET
        home_goals = EXCLUDED.home_goals,
        away_goals = EXCLUDED.away_goals,
        updated_at = now()
    RETURNING id INTO bet_id;

    RETURN bet_id;
END;
$$;

-- -----------------------------------------------------------------------------
-- RPC: betting leaderboard (all lobby members, also those without bets)
-- Ordering: points DESC, goal_penalty DESC (closer to 0 is better)
-- -----------------------------------------------------------------------------
CREATE FUNCTION public.get_betting_leaderboard(input_lobby_id uuid)
    RETURNS TABLE(
        username text,
        user_id uuid,
        total_points bigint,
        total_goal_penalty bigint,
        exact_hits bigint,
        settled_bets bigint
    )
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$
    SELECT
        p.username,
        lm.user_id,
        COALESCE(SUM(b.points), 0)       AS total_points,
        COALESCE(SUM(b.goal_penalty), 0) AS total_goal_penalty,
        COUNT(*) FILTER (WHERE b.points = 3) AS exact_hits,
        COUNT(b.points)                  AS settled_bets
    FROM lobby_members lm
    JOIN profiles p ON p.id = lm.user_id
    LEFT JOIN bets b
        ON b.lobby_id = lm.lobby_id
       AND b.user_id = lm.user_id
       AND b.points IS NOT NULL
    WHERE lm.lobby_id = input_lobby_id
    GROUP BY p.username, lm.user_id
    ORDER BY total_points DESC, total_goal_penalty DESC, p.username;
$$;

COMMIT;
