-- =============================================================================
-- Fix delete_group(): the group itself was never deleted.
--
-- delete_group() ran as the caller (SECURITY INVOKER). It first deletes all
-- group_members rows, including the owner's own row. The SELECT policy on
-- groups only shows a group to its members, so by the time the function
-- reached `DELETE FROM groups` the owner could no longer see the row and the
-- statement silently deleted nothing. Result: members and lobbies removed,
-- an orphaned group left behind.
--
-- The function already verifies auth.uid() and ownership itself, so it runs
-- as definer now (search_path is pinned by 20261207010000).
-- =============================================================================

ALTER FUNCTION public.delete_group(uuid) SECURITY DEFINER;
