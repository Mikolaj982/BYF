-- =============================================================================
-- Fix is_group_member(): the parameter was shadowed by the column.
--
-- In a SQL-language function a column name takes precedence over an argument
-- with the same name, so `gm.group_id = group_id` compared the column with
-- itself. The function therefore returned true whenever the caller belonged
-- to ANY group, and every RLS policy built on it (groups, group_members,
-- lobbies, lobby_members, matches, ...) let members of one group read data of
-- all groups.
--
-- The parameter name stays the same (policies and the API depend on the
-- signature); it is referenced through the function name instead.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.is_group_member(group_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  SELECT EXISTS (
    SELECT 1
    FROM group_members gm
    WHERE gm.group_id = is_group_member.group_id
      AND gm.user_id = auth.uid()
  );
$$;
