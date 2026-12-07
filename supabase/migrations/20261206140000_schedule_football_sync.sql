-- =============================================================================
-- Scheduling of the sync-football Edge Function
--
-- Requires two Vault secrets created manually (values are NOT stored in the repo):
--   select vault.create_secret('https://<project-ref>.supabase.co', 'project_url');
--   select vault.create_secret('<same value as SYNC_SECRET>', 'sync_football_secret');
-- =============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- Fires an async HTTP request to the Edge Function (pg_net, does not block).
CREATE FUNCTION public.request_football_sync(competition_codes text[] DEFAULT NULL)
    RETURNS bigint
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
    base_url text;
    secret text;
BEGIN
    SELECT decrypted_secret INTO base_url FROM vault.decrypted_secrets WHERE name = 'project_url';
    SELECT decrypted_secret INTO secret FROM vault.decrypted_secrets WHERE name = 'sync_football_secret';

    IF base_url IS NULL OR secret IS NULL THEN
        RAISE WARNING 'request_football_sync: vault secrets project_url / sync_football_secret are missing';
        RETURN NULL;
    END IF;

    RETURN net.http_post(
        url := base_url || '/functions/v1/sync-football',
        headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'x-sync-secret', secret
        ),
        body := CASE
            WHEN competition_codes IS NULL THEN '{}'::jsonb
            ELSE jsonb_build_object('competitions', to_jsonb(competition_codes))
        END,
        timeout_milliseconds := 120000
    );
END;
$$;

-- Only the database itself (cron, triggers) may call it.
REVOKE EXECUTE ON FUNCTION public.request_football_sync(text[]) FROM PUBLIC, anon, authenticated;

-- New betting lobby with a competition that has no matches yet -> sync it right away,
-- so players don't wait for the next cron run.
CREATE FUNCTION public.sync_competition_for_new_lobby() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
BEGIN
    IF NEW.mode = 'betting' AND NOT EXISTS (
        SELECT 1 FROM public.football_matches WHERE competition_code = NEW.competition_code
    ) THEN
        PERFORM public.request_football_sync(ARRAY[NEW.competition_code]);
    END IF;
    RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.sync_competition_for_new_lobby() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER lobbies_sync_competition
    AFTER INSERT ON public.lobbies
    FOR EACH ROW EXECUTE FUNCTION public.sync_competition_for_new_lobby();

-- Every 10 minutes (football-data free tier: 10 requests / minute)
SELECT cron.schedule(
    'sync-football',
    '*/10 * * * *',
    $$ SELECT public.request_football_sync(); $$
);

COMMIT;
