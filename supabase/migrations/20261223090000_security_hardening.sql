-- Security hardening from the Dec 2026 audit.

-- 1. The two trigger functions were callable over the public API (anon and
--    signed-in users) as SECURITY DEFINER. Triggers do not need EXECUTE at
--    fire time, so removing it only stops direct calls.
REVOKE EXECUTE ON FUNCTION public.recompute_player_season_stats() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.restrict_team_import_urls() FROM PUBLIC, anon, authenticated;

-- 2. A signed-in user could add their player to ANY team's roster. Now only the
--    team's creator (or an admin) can add a player to a team, the same rule as
--    for players, matches and transfers. Rollback: drop this trigger and function.
CREATE OR REPLACE FUNCTION public.enforce_membership_team_ownership()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.teams WHERE id = NEW.team_id AND created_by = auth.uid()) THEN
    RAISE EXCEPTION 'You can only add players to teams you created.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS team_memberships_enforce_team_ownership ON public.team_memberships;
CREATE TRIGGER team_memberships_enforce_team_ownership
  BEFORE INSERT ON public.team_memberships
  FOR EACH ROW EXECUTE FUNCTION public.enforce_membership_team_ownership();
