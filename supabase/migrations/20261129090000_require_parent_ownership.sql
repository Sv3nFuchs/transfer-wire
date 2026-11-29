-- Security fix (H1): any signed-in user could attach records to OTHER people's
-- clubs, teams and players. The insert/update policies only checked that the new
-- row's created_by was the caller, never that the caller owns the parent row it
-- points at. So a regular user could, for example, add a fake transfer to
-- someone else's player, log matches for someone else's team, or put a team
-- under someone else's club.
--
-- Row Level Security cannot compare a row with its previous version, so the rule
-- is enforced with BEFORE triggers (same pattern as restrict_team_import_urls):
--
--   * players:          club_id / team_id must be a club / team the caller created
--   * teams:            club_id must be a club the caller created
--   * matches:          team_id must be a team the caller created; the importer's
--                       external_source / external_id are reserved (so nobody can
--                       pre-claim an Everysport game id)
--   * transfers:        player_id must be a player the caller created
--   * team_memberships: player_id must be a player the caller created
--
-- Plus a per-user cap on how many rows one non-admin account can create.
--
-- Not affected: admins (has_role), and requests with no signed-in user, i.e. the
-- service role used by the 3-hourly Everysport sync and the SQL editor
-- (auth.uid() IS NULL). Reading is unchanged (all signed-in users can read).
-- A transfer's from/to club and a membership's team may still be anyone's:
-- history legitimately points at other clubs.
--
-- To undo: supabase/rollbacks/20261129090000_require_parent_ownership.rollback.sql

-- ---------------------------------------------------------------- ownership

CREATE OR REPLACE FUNCTION public.enforce_team_parent_ownership()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.club_id IS NOT DISTINCT FROM OLD.club_id THEN
    RETURN NEW;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.clubs WHERE id = NEW.club_id AND created_by = auth.uid()) THEN
    RAISE EXCEPTION 'You can only add teams to clubs you created.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_player_parent_ownership()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  check_club boolean := NEW.club_id IS NOT NULL;
  check_team boolean := NEW.team_id IS NOT NULL;
BEGIN
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    check_club := check_club AND NEW.club_id IS DISTINCT FROM OLD.club_id;
    check_team := check_team AND NEW.team_id IS DISTINCT FROM OLD.team_id;
  END IF;

  IF check_club AND NOT EXISTS (SELECT 1 FROM public.clubs WHERE id = NEW.club_id AND created_by = auth.uid()) THEN
    RAISE EXCEPTION 'You can only add players to clubs you created.' USING ERRCODE = '42501';
  END IF;
  IF check_team AND NOT EXISTS (SELECT 1 FROM public.teams WHERE id = NEW.team_id AND created_by = auth.uid()) THEN
    RAISE EXCEPTION 'You can only add players to teams you created.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_match_parent_ownership()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  claims_import_key boolean := NEW.external_source IS NOT NULL OR NEW.external_id IS NOT NULL;
  check_team boolean := true;
BEGIN
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    claims_import_key := claims_import_key AND (
      NEW.external_source IS DISTINCT FROM OLD.external_source
      OR NEW.external_id IS DISTINCT FROM OLD.external_id
    );
    check_team := NEW.team_id IS DISTINCT FROM OLD.team_id;
  END IF;

  IF claims_import_key THEN
    RAISE EXCEPTION 'Only the importer can set external ids on a match.' USING ERRCODE = '42501';
  END IF;
  IF check_team AND NOT EXISTS (SELECT 1 FROM public.teams WHERE id = NEW.team_id AND created_by = auth.uid()) THEN
    RAISE EXCEPTION 'You can only log matches for teams you created.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_player_child_ownership()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.player_id IS NOT DISTINCT FROM OLD.player_id THEN
    RETURN NEW;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.players WHERE id = NEW.player_id AND created_by = auth.uid()) THEN
    RAISE EXCEPTION 'You can only change the history of players you created.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS teams_enforce_parent_ownership ON public.teams;
CREATE TRIGGER teams_enforce_parent_ownership
  BEFORE INSERT OR UPDATE ON public.teams
  FOR EACH ROW EXECUTE FUNCTION public.enforce_team_parent_ownership();

DROP TRIGGER IF EXISTS players_enforce_parent_ownership ON public.players;
CREATE TRIGGER players_enforce_parent_ownership
  BEFORE INSERT OR UPDATE ON public.players
  FOR EACH ROW EXECUTE FUNCTION public.enforce_player_parent_ownership();

DROP TRIGGER IF EXISTS matches_enforce_parent_ownership ON public.matches;
CREATE TRIGGER matches_enforce_parent_ownership
  BEFORE INSERT OR UPDATE ON public.matches
  FOR EACH ROW EXECUTE FUNCTION public.enforce_match_parent_ownership();

DROP TRIGGER IF EXISTS transfers_enforce_player_ownership ON public.transfers;
CREATE TRIGGER transfers_enforce_player_ownership
  BEFORE INSERT OR UPDATE ON public.transfers
  FOR EACH ROW EXECUTE FUNCTION public.enforce_player_child_ownership();

DROP TRIGGER IF EXISTS team_memberships_enforce_player_ownership ON public.team_memberships;
CREATE TRIGGER team_memberships_enforce_player_ownership
  BEFORE INSERT ON public.team_memberships
  FOR EACH ROW EXECUTE FUNCTION public.enforce_player_child_ownership();

-- ------------------------------------------------------------ per-user caps

-- Stops one account from flooding the database. The cap is passed as the
-- trigger argument; admins and the service role are exempt. (Counting then
-- inserting can overshoot by a row or two under concurrency; that is fine.)
CREATE OR REPLACE FUNCTION public.enforce_user_row_limit()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  max_rows integer := TG_ARGV[0]::integer;
  used integer;
BEGIN
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  EXECUTE format('SELECT count(*) FROM %I.%I WHERE created_by = $1', TG_TABLE_SCHEMA, TG_TABLE_NAME)
    INTO used USING auth.uid();

  IF used >= max_rows THEN
    RAISE EXCEPTION 'You have reached the limit of % % per account.', max_rows, TG_TABLE_NAME
      USING ERRCODE = '54000';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS clubs_user_row_limit ON public.clubs;
CREATE TRIGGER clubs_user_row_limit
  BEFORE INSERT ON public.clubs
  FOR EACH ROW EXECUTE FUNCTION public.enforce_user_row_limit(10);

DROP TRIGGER IF EXISTS teams_user_row_limit ON public.teams;
CREATE TRIGGER teams_user_row_limit
  BEFORE INSERT ON public.teams
  FOR EACH ROW EXECUTE FUNCTION public.enforce_user_row_limit(20);

DROP TRIGGER IF EXISTS players_user_row_limit ON public.players;
CREATE TRIGGER players_user_row_limit
  BEFORE INSERT ON public.players
  FOR EACH ROW EXECUTE FUNCTION public.enforce_user_row_limit(100);

DROP TRIGGER IF EXISTS matches_user_row_limit ON public.matches;
CREATE TRIGGER matches_user_row_limit
  BEFORE INSERT ON public.matches
  FOR EACH ROW EXECUTE FUNCTION public.enforce_user_row_limit(500);

DROP TRIGGER IF EXISTS transfers_user_row_limit ON public.transfers;
CREATE TRIGGER transfers_user_row_limit
  BEFORE INSERT ON public.transfers
  FOR EACH ROW EXECUTE FUNCTION public.enforce_user_row_limit(500);

DROP TRIGGER IF EXISTS team_memberships_user_row_limit ON public.team_memberships;
CREATE TRIGGER team_memberships_user_row_limit
  BEFORE INSERT ON public.team_memberships
  FOR EACH ROW EXECUTE FUNCTION public.enforce_user_row_limit(500);

-- Trigger functions are never meant to be called directly through the API.
REVOKE ALL ON FUNCTION
  public.enforce_team_parent_ownership(),
  public.enforce_player_parent_ownership(),
  public.enforce_match_parent_ownership(),
  public.enforce_player_child_ownership(),
  public.enforce_user_row_limit()
FROM PUBLIC, anon, authenticated;
