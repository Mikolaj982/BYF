-- Security regression tests: RLS, function privileges, search_path.
-- Run: npx supabase test db   (local stack must be running)
--
-- Covers:
--   20261207000000_fix_is_group_member.sql
--   20261207010000_harden_api_privileges.sql
--   20261207020000_restrict_group_member_delete.sql
--   20261207030000_fix_delete_group.sql
--
-- Everything runs in one transaction and is rolled back.

BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;

SELECT plan(15);

-- -----------------------------------------------------------------------------
-- Seed (as postgres, RLS bypassed)
--   G1: owner, member, member2      G2: other_owner, outsider
-- -----------------------------------------------------------------------------
INSERT INTO auth.users (id, email) VALUES
    ('00000000-0000-0000-0000-000000000001', 'owner@test.local'),
    ('00000000-0000-0000-0000-000000000002', 'member@test.local'),
    ('00000000-0000-0000-0000-000000000003', 'member2@test.local'),
    ('00000000-0000-0000-0000-000000000004', 'outsider@test.local'),
    ('00000000-0000-0000-0000-000000000005', 'other_owner@test.local');

INSERT INTO public.profiles (id, username, email) VALUES
    ('00000000-0000-0000-0000-000000000001', 't_owner',       'owner@test.local'),
    ('00000000-0000-0000-0000-000000000002', 't_member',      'member@test.local'),
    ('00000000-0000-0000-0000-000000000003', 't_member2',     'member2@test.local'),
    ('00000000-0000-0000-0000-000000000004', 't_outsider',    'outsider@test.local'),
    ('00000000-0000-0000-0000-000000000005', 't_other_owner', 'other_owner@test.local');

INSERT INTO public.groups (id, name, owner, invite_code) VALUES
    ('10000000-0000-0000-0000-000000000001', 'G1', '00000000-0000-0000-0000-000000000001', 'tst001'),
    ('10000000-0000-0000-0000-000000000002', 'G2', '00000000-0000-0000-0000-000000000005', 'tst002');

INSERT INTO public.group_members (user_id, group_id, role) VALUES
    ('00000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'owner'),
    ('00000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'member'),
    ('00000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001', 'member'),
    ('00000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000002', 'owner'),
    ('00000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000002', 'member');

-- -----------------------------------------------------------------------------
-- search_path
-- -----------------------------------------------------------------------------
SELECT is(
    (SELECT string_agg(p.proname, ', ' ORDER BY p.proname)
     FROM pg_proc p
     JOIN pg_namespace n ON n.oid = p.pronamespace
     WHERE n.nspname = 'public'
       AND NOT EXISTS (SELECT 1 FROM unnest(p.proconfig) c WHERE c LIKE 'search_path=%')),
    NULL,
    'every function in public has search_path set'
);

-- -----------------------------------------------------------------------------
-- anon
-- -----------------------------------------------------------------------------
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claims', '{"role":"anon"}', true);

SELECT throws_ok(
    'SELECT * FROM public.groups',
    '42501', NULL,
    'anon cannot read tables'
);

SELECT throws_ok(
    $$SELECT public.delete_group_member(
        '10000000-0000-0000-0000-000000000001',
        '00000000-0000-0000-0000-000000000002')$$,
    '42501', NULL,
    'anon cannot execute delete_group_member'
);

SELECT is(
    public.get_email_by_username('t_member'),
    'member@test.local',
    'anon can use get_email_by_username (login with username)'
);

RESET ROLE;

-- -----------------------------------------------------------------------------
-- is_group_member: outsider belongs to G2 only
-- -----------------------------------------------------------------------------
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims',
    '{"sub":"00000000-0000-0000-0000-000000000004","role":"authenticated"}', true);

SELECT ok(
    NOT public.is_group_member('10000000-0000-0000-0000-000000000001'),
    'is_group_member is false for a foreign group'
);

SELECT ok(
    public.is_group_member('10000000-0000-0000-0000-000000000002'),
    'is_group_member is true for own group'
);

SELECT is(
    (SELECT count(*)::int FROM public.group_members
     WHERE group_id = '10000000-0000-0000-0000-000000000001'),
    0,
    'outsider sees no members of a foreign group'
);

RESET ROLE;

-- -----------------------------------------------------------------------------
-- Plain member: cannot remove others, can leave
-- -----------------------------------------------------------------------------
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims',
    '{"sub":"00000000-0000-0000-0000-000000000002","role":"authenticated"}', true);

SELECT results_eq(
    $$WITH d AS (
        DELETE FROM public.group_members
        WHERE group_id = '10000000-0000-0000-0000-000000000001'
          AND user_id  = '00000000-0000-0000-0000-000000000003'
        RETURNING 1)
      SELECT count(*)::int FROM d$$,
    $$VALUES (0)$$,
    'member cannot delete another member directly'
);

SELECT lives_ok(
    $$SELECT public.leave_group('10000000-0000-0000-0000-000000000001')$$,
    'member can call leave_group'
);

RESET ROLE;

SELECT ok(
    NOT EXISTS (SELECT 1 FROM public.group_members
                WHERE group_id = '10000000-0000-0000-0000-000000000001'
                  AND user_id  = '00000000-0000-0000-0000-000000000002'),
    'leave_group removes the member'
);

-- -----------------------------------------------------------------------------
-- Owner: removes members of own group only, deletes the group
-- -----------------------------------------------------------------------------
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims',
    '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}', true);

SELECT lives_ok(
    $$SELECT public.delete_group_member(
        '10000000-0000-0000-0000-000000000001',
        '00000000-0000-0000-0000-000000000003')$$,
    'owner can call delete_group_member'
);

SELECT results_eq(
    $$WITH d AS (
        DELETE FROM public.group_members
        WHERE group_id = '10000000-0000-0000-0000-000000000002'
        RETURNING 1)
      SELECT count(*)::int FROM d$$,
    $$VALUES (0)$$,
    'owner cannot delete members of another group'
);

SELECT lives_ok(
    $$SELECT public.delete_group('10000000-0000-0000-0000-000000000001')$$,
    'owner can call delete_group'
);

RESET ROLE;

SELECT ok(
    NOT EXISTS (SELECT 1 FROM public.group_members
                WHERE group_id = '10000000-0000-0000-0000-000000000001'
                  AND user_id  = '00000000-0000-0000-0000-000000000003'),
    'delete_group_member removes the member'
);

SELECT ok(
    NOT EXISTS (SELECT 1 FROM public.groups
                WHERE id = '10000000-0000-0000-0000-000000000001'),
    'delete_group deletes the group itself'
);

SELECT * FROM finish();
ROLLBACK;
