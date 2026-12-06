--
-- PostgreSQL database dump
--


-- Dumped from database version 17.6
-- Dumped by pg_dump version 17.12 (Ubuntu 17.12-1.pgdg26.04+1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: create_group(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_group(input_name text, input_description text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    AS $$
DECLARE
  current_user_id uuid;
  invite_code text;
  new_group_id uuid;
  owner text;
BEGIN
  invite_code := substr(md5(random()::text), 1, 6);
  current_user_id := auth.uid();
  owner := 'owner';

  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  INSERT INTO groups (name, description, owner, invite_code)
  VALUES (input_name, input_description, current_user_id, invite_code)
  RETURNING id INTO new_group_id;

  INSERT INTO group_members(user_id, group_id, role)
  VALUES (current_user_id, new_group_id, owner);
  RETURN new_group_id;
END;
$$;


--
-- Name: create_match(uuid, text, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_match(input_lobby_id uuid, input_game_name text, input_participants jsonb) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    AS $$
DECLARE
  current_user_id uuid;
  new_match_id uuid;
  participant jsonb;
  participant_user_id uuid;
  participant_score int;
BEGIN

  current_user_id := auth.uid();

  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF input_lobby_id IS NULL THEN
    RAISE EXCEPTION 'Lobby is required';
  END IF;

  IF input_game_name IS NULL OR trim(input_game_name) = '' THEN
    RAISE EXCEPTION 'Game name is required';
  END IF;

  IF jsonb_array_length(input_participants) < 2 THEN
    RAISE EXCEPTION 'At least 2 participants required';
  END IF;

  IF NOT EXISTS (
    SELECT 1 
    FROM lobby_members 
    WHERE user_id = current_user_id
      AND lobby_id = input_lobby_id
  ) THEN
    RAISE EXCEPTION 'You must belong to this lobby';
  END IF;

  INSERT INTO matches (
    lobby_id,
    game_name,
    created_by
  )
  VALUES (
    input_lobby_id,
    input_game_name,
    current_user_id
  )
  RETURNING id INTO new_match_id;

  FOR participant IN
    SELECT *
    FROM jsonb_array_elements(input_participants)
  LOOP

    participant_user_id := (participant ->> 'user_id')::uuid;
    participant_score := (participant ->> 'score')::int;

    IF NOT EXISTS (
      SELECT 1
      FROM lobby_members
      WHERE user_id = participant_user_id
        AND lobby_id = input_lobby_id
    ) THEN
      RAISE EXCEPTION 'Participant is not in this lobby';
    END IF;

    INSERT INTO match_participants (
      match_id,
      user_id
    )
    VALUES (
      new_match_id,
      participant_user_id
    );

    INSERT INTO match_scores (
      match_id,
      user_id,
      score
    )
    VALUES (
      new_match_id,
      participant_user_id,
      participant_score
    );

  END LOOP;

  RETURN new_match_id;

END;
$$;


--
-- Name: create_match_with_scores(uuid, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_match_with_scores(input_lobby_id uuid, input_participants jsonb) RETURNS uuid
    LANGUAGE plpgsql
    AS $$DECLARE
  current_user_id uuid;
  new_match_id uuid;
  participant jsonb;
  participant_user_id uuid;
  participant_score int;
BEGIN

  current_user_id := auth.uid();

  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF input_lobby_id IS NULL THEN
    RAISE EXCEPTION 'Lobby is required';
  END IF;

  IF jsonb_array_length(input_participants) < 2 THEN
    RAISE EXCEPTION 'At least 2 participants required';
  END IF;

  IF NOT EXISTS (
  SELECT 1 
  FROM lobby_members 
  WHERE user_id = current_user_id
    AND lobby_id = input_lobby_id
) THEN
  RAISE EXCEPTION 'You must belong to this lobby';
END IF;

  INSERT INTO matches (lobby_id, game_name, created_by)
  VALUES (input_lobby_id, input_game_name, current_user_id)
  RETURNING id INTO new_match_id;

 FOR participant IN SELECT * FROM jsonb_array_elements(input_participants)
LOOP

  participant_user_id := (participant ->> 'user_id')::uuid;
  participant_score := (participant ->> 'score')::int;

  IF NOT EXISTS (
    SELECT 1
    FROM lobby_members
    WHERE user_id = participant_user_id
      AND lobby_id = input_lobby_id
  ) THEN
    RAISE EXCEPTION 'Participant is not in this lobby';
  END IF;

  INSERT INTO match_participants (match_id, user_id)
  VALUES (new_match_id, participant_user_id);

  INSERT INTO match_scores (match_id, user_id, score)
  VALUES (new_match_id, participant_user_id, participant_score);

END LOOP;

  RETURN new_match_id;

END;$$;


--
-- Name: delete_group(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.delete_group(input_group_id uuid) RETURNS void
    LANGUAGE plpgsql
    AS $$
DECLARE
  current_user_id uuid;
BEGIN
  current_user_id := auth.uid();

  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF NOT EXISTS (
  SELECT 1 FROM groups 
  WHERE id = input_group_id AND owner = current_user_id
) THEN
  RAISE EXCEPTION 'You are not the owner of this group';
END IF;

  DELETE FROM group_members
  WHERE group_id = input_group_id;

  DELETE FROM lobbies
  WHERE group_id = input_group_id;

  DELETE FROM groups
  WHERE id = input_group_id;
END;
$$;


--
-- Name: delete_group_member(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.delete_group_member(target_group_id uuid, target_user_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    AS $$
DECLARE
  current_user_id uuid;
  owner_id uuid;
BEGIN
  current_user_id := auth.uid();

  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT owner INTO owner_id FROM groups WHERE id = target_group_id;

  IF current_user_id != owner_id THEN 
  RAISE EXCEPTION 'do not have perrmision';
  END IF;

  IF owner_id = target_user_id THEN
    RAISE EXCEPTION 'Cannot kick yourself';
END IF;

  DELETE FROM lobby_members
  WHERE user_id = target_user_id
  AND lobby_id IN (
    SELECT id FROM lobbies WHERE group_id = target_group_id
  );

  DELETE FROM group_members
  WHERE user_id = target_user_id
  AND group_id = target_group_id;
END;
$$;


--
-- Name: delete_lobby(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.delete_lobby(input_lobby_id uuid) RETURNS void
    LANGUAGE plpgsql
    AS $$
DECLARE
  row_count int;
  current_user_id uuid;
BEGIN
  current_user_id := auth.uid();

  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  DELETE FROM lobbies
  WHERE id = input_lobby_id
    AND created_by = current_user_id;

  GET DIAGNOSTICS row_count = ROW_COUNT;
  IF row_count = 0 THEN
    RAISE EXCEPTION 'You are not the owner of this lobby';
  END IF;
END;
$$;


--
-- Name: delete_match(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.delete_match(input_match_id uuid) RETURNS void
    LANGUAGE plpgsql
    AS $$
DECLARE
  row_count int;
  current_user_id uuid;
BEGIN
  current_user_id := auth.uid();

  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  DELETE FROM matches
  WHERE id = input_match_id
    AND created_by = current_user_id;

  GET DIAGNOSTICS row_count = ROW_COUNT;
  IF row_count = 0 THEN
    RAISE EXCEPTION 'You are not the creator of this match';
  END IF;
END;
$$;


--
-- Name: get_email_by_username(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_email_by_username(input_username text) RETURNS text
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
    SELECT email FROM profiles WHERE username = input_username;
$$;


--
-- Name: get_group_leaderboard(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_group_leaderboard(input_group_id uuid) RETURNS TABLE(username text, user_id uuid, total_score bigint)
    LANGUAGE plpgsql
    AS $$
BEGIN

RETURN QUERY 
SELECT profiles.username, match_scores.user_id, SUM(match_scores.score) AS total_score
FROM match_scores
JOIN matches ON match_scores.match_id = matches.id
JOIN profiles ON match_scores.user_id = profiles.id
JOIN lobbies ON matches.lobby_id = lobbies.id
WHERE lobbies.group_id = input_group_id
GROUP BY profiles.username, match_scores.user_id;
END;
$$;


--
-- Name: get_lobby_leaderboard(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_lobby_leaderboard(input_lobby_id uuid) RETURNS TABLE(username text, user_id uuid, total_score bigint)
    LANGUAGE plpgsql
    AS $$
BEGIN

RETURN QUERY 
SELECT profiles.username, match_scores.user_id, SUM(match_scores.score) AS total_score
FROM match_scores
JOIN matches ON match_scores.match_id = matches.id
JOIN profiles ON match_scores.user_id = profiles.id
WHERE matches.lobby_id = input_lobby_id
GROUP BY profiles.username, match_scores.user_id;
END;
$$;


--
-- Name: is_group_member(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_group_member(group_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    AS $$
  SELECT EXISTS (
    SELECT 1
    FROM group_members gm
    WHERE gm.group_id = group_id
      AND gm.user_id = auth.uid()
  );
$$;


--
-- Name: is_lobby_member(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_lobby_member(p_lobby_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    AS $$
  SELECT EXISTS (
    SELECT 1
    FROM lobby_members lm
    WHERE lm.lobby_id = p_lobby_id
      AND lm.user_id = auth.uid()
  );
$$;


--
-- Name: is_match_accessible(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_match_accessible(p_match_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    AS $$
  SELECT is_lobby_member(
    (
      SELECT lobby_id
      FROM matches
      WHERE id = p_match_id
    )
  );
$$;


--
-- Name: join_group_by_code(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.join_group_by_code(code text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    AS $$DECLARE
  found_group_id UUID;
  current_user_id UUID;
BEGIN
  SELECT id INTO found_group_id
  FROM groups
  WHERE invite_code = code;

  IF found_group_id IS NULL THEN
    RAISE EXCEPTION 'Invalid invite code';
  END IF;

  current_user_id := auth.uid();

  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF EXISTS (
    SELECT 1 FROM group_members
    WHERE group_id = found_group_id
      AND user_id = current_user_id
  ) THEN
    RAISE EXCEPTION 'Already a member';
  END IF;

  INSERT INTO group_members (group_id, user_id)
  VALUES (found_group_id, current_user_id);

  RETURN found_group_id;
END;$$;


--
-- Name: leave_group(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.leave_group(input_group_id uuid) RETURNS void
    LANGUAGE plpgsql
    AS $$DECLARE
  current_user_id uuid;
  user_role text;
BEGIN
  current_user_id := auth.uid();

  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT role INTO user_role
  FROM group_members
  WHERE group_id = input_group_id
    AND user_id = current_user_id;

  IF user_role IS NULL THEN
    RAISE EXCEPTION 'Not a member';
  END IF;

  IF user_role = 'owner' THEN
    RAISE EXCEPTION 'Owner cannot leave group';
  END IF;

  DELETE FROM lobby_members
    WHERE user_id = current_user_id
    AND lobby_id IN (
    SELECT id FROM lobbies WHERE group_id = input_group_id
    );

  DELETE FROM group_members
  WHERE group_id = input_group_id
    AND user_id = current_user_id;

END;$$;


--
-- Name: leave_lobby(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.leave_lobby(input_lobby_id uuid) RETURNS void
    LANGUAGE plpgsql
    AS $$DECLARE
  current_user_id uuid;
BEGIN
  current_user_id := auth.uid();

  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  DELETE FROM lobby_members
  WHERE lobby_id = input_lobby_id
    AND user_id = current_user_id;

END;$$;


--
-- Name: policz_uczestnikow(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.policz_uczestnikow() RETURNS integer
    LANGUAGE plpgsql
    AS $$
DECLARE
  liczba_uczestnikow INTEGER;
BEGIN
  SELECT COUNT(*) INTO liczba_uczestnikow
  FROM match_participants;
  RETURN liczba_uczestnikow;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: group_members; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.group_members (
    user_id uuid NOT NULL,
    group_id uuid NOT NULL,
    role text DEFAULT 'member'::text NOT NULL
);


--
-- Name: groups; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.groups (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    description text,
    owner uuid,
    created_at timestamp without time zone DEFAULT now(),
    invite_code text
);


--
-- Name: lobbies; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lobbies (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    group_id uuid,
    game_type text NOT NULL,
    created_at timestamp without time zone DEFAULT now(),
    created_by uuid NOT NULL
);


--
-- Name: lobby_members; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lobby_members (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    lobby_id uuid,
    user_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: match_participants; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.match_participants (
    match_id uuid NOT NULL,
    user_id uuid NOT NULL
);


--
-- Name: match_scores; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.match_scores (
    match_id uuid NOT NULL,
    user_id uuid NOT NULL,
    score integer NOT NULL
);


--
-- Name: matches; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.matches (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    lobby_id uuid NOT NULL,
    created_by uuid NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    game_name text DEFAULT ''::text NOT NULL
);


--
-- Name: profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.profiles (
    id uuid NOT NULL,
    username text NOT NULL,
    created_at timestamp without time zone DEFAULT now(),
    email text NOT NULL
);


--
-- Name: group_members group_members_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.group_members
    ADD CONSTRAINT group_members_pkey PRIMARY KEY (user_id, group_id);


--
-- Name: groups groups_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.groups
    ADD CONSTRAINT groups_pkey PRIMARY KEY (id);


--
-- Name: lobbies lobbies_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lobbies
    ADD CONSTRAINT lobbies_pkey PRIMARY KEY (id);


--
-- Name: lobby_members lobby_members_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lobby_members
    ADD CONSTRAINT lobby_members_pkey PRIMARY KEY (id);


--
-- Name: match_participants match_participants_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.match_participants
    ADD CONSTRAINT match_participants_pkey PRIMARY KEY (match_id, user_id);


--
-- Name: match_scores match_scores_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.match_scores
    ADD CONSTRAINT match_scores_pkey PRIMARY KEY (match_id, user_id);


--
-- Name: matches matches_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.matches
    ADD CONSTRAINT matches_pkey PRIMARY KEY (id);


--
-- Name: profiles profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);


--
-- Name: profiles profiles_username_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_username_key UNIQUE (username);


--
-- Name: groups unique_invite_code; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.groups
    ADD CONSTRAINT unique_invite_code UNIQUE (invite_code);


--
-- Name: lobby_members unique_lobby_user; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lobby_members
    ADD CONSTRAINT unique_lobby_user UNIQUE (lobby_id, user_id);


--
-- Name: group_members group_members_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.group_members
    ADD CONSTRAINT group_members_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;


--
-- Name: group_members group_members_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.group_members
    ADD CONSTRAINT group_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id);


--
-- Name: groups groups_owner_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.groups
    ADD CONSTRAINT groups_owner_fkey FOREIGN KEY (owner) REFERENCES public.profiles(id);


--
-- Name: lobbies lobbies_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lobbies
    ADD CONSTRAINT lobbies_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.profiles(id);


--
-- Name: lobbies lobbies_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lobbies
    ADD CONSTRAINT lobbies_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE CASCADE;


--
-- Name: lobby_members lobby_members_lobby_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lobby_members
    ADD CONSTRAINT lobby_members_lobby_id_fkey FOREIGN KEY (lobby_id) REFERENCES public.lobbies(id) ON DELETE CASCADE;


--
-- Name: lobby_members lobby_members_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lobby_members
    ADD CONSTRAINT lobby_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id);


--
-- Name: match_participants match_participants_match_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.match_participants
    ADD CONSTRAINT match_participants_match_id_fkey FOREIGN KEY (match_id) REFERENCES public.matches(id) ON DELETE CASCADE;


--
-- Name: match_participants match_participants_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.match_participants
    ADD CONSTRAINT match_participants_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id);


--
-- Name: match_scores match_scores_match_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.match_scores
    ADD CONSTRAINT match_scores_match_id_fkey FOREIGN KEY (match_id) REFERENCES public.matches(id) ON DELETE CASCADE;


--
-- Name: match_scores match_scores_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.match_scores
    ADD CONSTRAINT match_scores_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id);


--
-- Name: matches matches_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.matches
    ADD CONSTRAINT matches_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.profiles(id);


--
-- Name: matches matches_lobby_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.matches
    ADD CONSTRAINT matches_lobby_id_fkey FOREIGN KEY (lobby_id) REFERENCES public.lobbies(id) ON DELETE CASCADE;


--
-- Name: profiles Authenticated users can read public profile fields; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Authenticated users can read public profile fields" ON public.profiles FOR SELECT TO authenticated USING (true);


--
-- Name: lobby_members Enable delete for user when leave group; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Enable delete for user when leave group" ON public.lobby_members FOR DELETE TO authenticated USING (((user_id = auth.uid()) AND public.is_group_member(( SELECT lobbies.group_id
   FROM public.lobbies
  WHERE (lobbies.id = lobby_members.lobby_id)))));


--
-- Name: group_members Enable delete for users based on user_id; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Enable delete for users based on user_id" ON public.group_members FOR DELETE TO authenticated USING (public.is_group_member(group_id));


--
-- Name: groups Enable delete for users based on user_id; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Enable delete for users based on user_id" ON public.groups FOR DELETE TO authenticated USING ((auth.uid() = owner));


--
-- Name: lobbies Enable delete for users based on user_id; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Enable delete for users based on user_id" ON public.lobbies FOR DELETE TO authenticated USING ((auth.uid() = created_by));


--
-- Name: lobby_members Enable delete for users based on user_id; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Enable delete for users based on user_id" ON public.lobby_members FOR DELETE TO authenticated USING (public.is_lobby_member(lobby_id));


--
-- Name: matches Enable delete for users based on user_id; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Enable delete for users based on user_id" ON public.matches FOR DELETE TO authenticated USING ((auth.uid() = created_by));


--
-- Name: matches Enable insert for authenticated users only; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Enable insert for authenticated users only" ON public.matches FOR INSERT TO authenticated WITH CHECK (public.is_lobby_member(lobby_id));


--
-- Name: lobby_members Enable insert for lobby members; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Enable insert for lobby members" ON public.lobby_members FOR INSERT TO authenticated WITH CHECK (public.is_group_member(( SELECT lobbies.group_id
   FROM public.lobbies
  WHERE (lobbies.id = lobby_members.lobby_id))));


--
-- Name: lobbies Enable insert for users based on user_id; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Enable insert for users based on user_id" ON public.lobbies FOR INSERT TO authenticated WITH CHECK (public.is_group_member(group_id));


--
-- Name: group_members Enable read access for all users; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Enable read access for all users" ON public.group_members FOR SELECT TO authenticated USING (public.is_group_member(group_id));


--
-- Name: lobbies Enable read access for all users; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Enable read access for all users" ON public.lobbies FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM public.group_members
  WHERE ((group_members.group_id = lobbies.group_id) AND (group_members.user_id = auth.uid())))));


--
-- Name: lobby_members Enable read access for all users; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Enable read access for all users" ON public.lobby_members FOR SELECT TO authenticated USING ((public.is_lobby_member(lobby_id) OR public.is_group_member(( SELECT lobbies.group_id
   FROM public.lobbies
  WHERE (lobbies.id = lobby_members.lobby_id)))));


--
-- Name: groups Enable users to view their own data only; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Enable users to view their own data only" ON public.groups FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM public.group_members
  WHERE ((group_members.group_id = groups.id) AND (group_members.user_id = auth.uid())))));


--
-- Name: match_participants Enable users to view their own data only; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Enable users to view their own data only" ON public.match_participants FOR SELECT TO authenticated USING ((public.is_match_accessible(match_id) OR public.is_group_member(( SELECT lobbies.group_id
   FROM public.lobbies
  WHERE (lobbies.id = ( SELECT matches.lobby_id
           FROM public.matches
          WHERE (matches.id = match_participants.match_id)))))));


--
-- Name: match_scores Enable users to view their own data only; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Enable users to view their own data only" ON public.match_scores FOR SELECT TO authenticated USING ((public.is_match_accessible(match_id) OR public.is_group_member(( SELECT lobbies.group_id
   FROM public.lobbies
  WHERE (lobbies.id = ( SELECT matches.lobby_id
           FROM public.matches
          WHERE (matches.id = match_scores.match_id)))))));


--
-- Name: matches Enable users to view their own data only; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Enable users to view their own data only" ON public.matches FOR SELECT TO authenticated USING ((public.is_lobby_member(lobby_id) OR public.is_group_member(( SELECT lobbies.group_id
   FROM public.lobbies
  WHERE (lobbies.id = matches.lobby_id)))));


--
-- Name: profiles Enable users to view their own data only; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Enable users to view their own data only" ON public.profiles FOR INSERT WITH CHECK ((auth.uid() = id));


--
-- Name: groups Policy with table joins; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Policy with table joins" ON public.groups FOR UPDATE TO authenticated USING ((auth.uid() = owner));


--
-- Name: lobbies Policy with table joins; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Policy with table joins" ON public.lobbies FOR UPDATE TO authenticated USING ((auth.uid() = created_by));


--
-- Name: groups create group by logged user; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "create group by logged user" ON public.groups FOR INSERT TO authenticated WITH CHECK ((auth.uid() = owner));


--
-- Name: group_members; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;

--
-- Name: groups; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;

--
-- Name: lobbies; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.lobbies ENABLE ROW LEVEL SECURITY;

--
-- Name: lobby_members; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.lobby_members ENABLE ROW LEVEL SECURITY;

--
-- Name: match_participants; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.match_participants ENABLE ROW LEVEL SECURITY;

--
-- Name: match_scores; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.match_scores ENABLE ROW LEVEL SECURITY;

--
-- Name: matches; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;

--
-- Name: profiles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

--
-- PostgreSQL database dump complete
--


