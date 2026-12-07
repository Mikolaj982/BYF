-- =============================================================================
-- Harden API privileges (Supabase security advisor warnings)
--
-- * function_search_path_mutable          -> pin search_path on every function
-- * anon_security_definer_function_executable
--                                         -> anon may execute only the one RPC
--                                            needed before sign-in
-- * pg_graphql_anon_table_exposed         -> anon has no table privileges, so
--                                            nothing is discoverable before
--                                            sign-in (REST or GraphQL)
--
-- The app needs no table access before sign-in. The only RPC called without a
-- session is get_email_by_username (login with a username).
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- Unused functions
-- create_match_with_scores references an undefined variable (input_game_name)
-- and can never succeed; policz_uczestnikow is a leftover debug helper.
-- -----------------------------------------------------------------------------
DROP FUNCTION public.create_match_with_scores(uuid, jsonb);
DROP FUNCTION public.policz_uczestnikow();

-- -----------------------------------------------------------------------------
-- search_path
-- -----------------------------------------------------------------------------
ALTER FUNCTION public.create_group(text, text)                 SET search_path = public, pg_temp;
ALTER FUNCTION public.create_match(uuid, text, jsonb)          SET search_path = public, pg_temp;
ALTER FUNCTION public.delete_group(uuid)                       SET search_path = public, pg_temp;
ALTER FUNCTION public.delete_group_member(uuid, uuid)          SET search_path = public, pg_temp;
ALTER FUNCTION public.delete_lobby(uuid)                       SET search_path = public, pg_temp;
ALTER FUNCTION public.delete_match(uuid)                       SET search_path = public, pg_temp;
ALTER FUNCTION public.get_lobby_leaderboard(uuid)              SET search_path = public, pg_temp;
ALTER FUNCTION public.is_lobby_member(uuid)                    SET search_path = public, pg_temp;
ALTER FUNCTION public.is_match_accessible(uuid)                SET search_path = public, pg_temp;
ALTER FUNCTION public.join_group_by_code(text)                 SET search_path = public, pg_temp;
ALTER FUNCTION public.leave_group(uuid)                        SET search_path = public, pg_temp;
ALTER FUNCTION public.leave_lobby(uuid)                        SET search_path = public, pg_temp;
ALTER FUNCTION public.prevent_lobby_mode_change()              SET search_path = public, pg_temp;
ALTER FUNCTION public.calculate_bet_score(integer, integer, integer, integer) SET search_path = '';

-- -----------------------------------------------------------------------------
-- Function privileges
-- Start from nothing for PUBLIC/anon, then grant what each role needs.
-- -----------------------------------------------------------------------------
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anon;

-- RPCs and helpers used by RLS policies (evaluated as the signed-in user)
GRANT EXECUTE ON FUNCTION
    public.create_group(text, text),
    public.create_match(uuid, text, jsonb),
    public.delete_group(uuid),
    public.delete_group_member(uuid, uuid),
    public.delete_lobby(uuid),
    public.delete_match(uuid),
    public.get_betting_leaderboard(uuid),
    public.get_group_leaderboard(uuid),
    public.get_lobby_leaderboard(uuid),
    public.is_group_member(uuid),
    public.is_lobby_member(uuid),
    public.is_match_accessible(uuid),
    public.join_group_by_code(text),
    public.leave_group(uuid),
    public.leave_lobby(uuid),
    public.upsert_bet(uuid, uuid, integer, integer)
TO authenticated;

-- Login with a username happens before there is a session
GRANT EXECUTE ON FUNCTION public.get_email_by_username(text) TO anon, authenticated;

-- Trigger functions and internal helpers are never called through the API.
-- (Trigger execution does not check EXECUTE of the role firing the trigger.)
REVOKE EXECUTE ON FUNCTION
    public.calculate_bet_score(integer, integer, integer, integer),
    public.prevent_lobby_mode_change(),
    public.settle_football_match_bets()
FROM authenticated;

-- -----------------------------------------------------------------------------
-- Table privileges: nothing for anon
-- -----------------------------------------------------------------------------
REVOKE ALL ON ALL TABLES    IN SCHEMA public FROM anon;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;

-- -----------------------------------------------------------------------------
-- Defaults for objects created later by the migration role
-- New functions are no longer executable by PUBLIC/anon; grant explicitly
-- when an RPC really must work before sign-in.
-- -----------------------------------------------------------------------------
ALTER DEFAULT PRIVILEGES REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES    FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon;

COMMIT;
