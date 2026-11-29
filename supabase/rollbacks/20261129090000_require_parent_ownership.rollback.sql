-- Undo 20261129090000_require_parent_ownership.sql: remove the ownership checks
-- and per-user caps, restoring the previous (weaker) behaviour. NOT a migration
-- (lives outside supabase/migrations on purpose); run it by hand in the SQL
-- editor only if the new rules block something they should not.

DROP TRIGGER IF EXISTS teams_enforce_parent_ownership ON public.teams;
DROP TRIGGER IF EXISTS players_enforce_parent_ownership ON public.players;
DROP TRIGGER IF EXISTS matches_enforce_parent_ownership ON public.matches;
DROP TRIGGER IF EXISTS transfers_enforce_player_ownership ON public.transfers;
DROP TRIGGER IF EXISTS team_memberships_enforce_player_ownership ON public.team_memberships;

DROP TRIGGER IF EXISTS clubs_user_row_limit ON public.clubs;
DROP TRIGGER IF EXISTS teams_user_row_limit ON public.teams;
DROP TRIGGER IF EXISTS players_user_row_limit ON public.players;
DROP TRIGGER IF EXISTS matches_user_row_limit ON public.matches;
DROP TRIGGER IF EXISTS transfers_user_row_limit ON public.transfers;
DROP TRIGGER IF EXISTS team_memberships_user_row_limit ON public.team_memberships;

DROP FUNCTION IF EXISTS public.enforce_team_parent_ownership();
DROP FUNCTION IF EXISTS public.enforce_player_parent_ownership();
DROP FUNCTION IF EXISTS public.enforce_match_parent_ownership();
DROP FUNCTION IF EXISTS public.enforce_player_child_ownership();
DROP FUNCTION IF EXISTS public.enforce_user_row_limit();
