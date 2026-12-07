-- =============================================================================
-- Only the group owner may delete rows from group_members.
--
-- Before: any member could delete any other member of the same group directly
-- through the API, bypassing the owner check in delete_group_member().
--
-- Paths that delete group_members rows:
-- * delete_group()         invoker, caller is the owner        -> allowed by policy
-- * delete_group_member()  definer, checks ownership itself     -> bypasses RLS
-- * leave_group()          was invoker, deletes the caller's own row, which
--                          the new policy no longer allows -> made definer;
--                          it already checks auth.uid(), membership and that
--                          the owner cannot leave.
-- =============================================================================

BEGIN;

DROP POLICY "Enable delete for users based on user_id" ON public.group_members;

CREATE POLICY "Group owner can remove members"
    ON public.group_members FOR DELETE TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.groups g
            WHERE g.id = group_members.group_id
              AND g.owner = auth.uid()
        )
    );

ALTER FUNCTION public.leave_group(uuid) SECURITY DEFINER;

COMMIT;
