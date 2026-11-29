-- Per-match player stats, so a player's per-90 profile ("pizza chart") can be
-- drawn and ranked against the rest of their league.
--
-- All new columns are optional. Rule used by the app: if minutes_played is
-- filled in for a match, a blank stat counts as 0; if minutes_played is blank,
-- the match is left out of per-90 numbers altogether. Only admins can write
-- ratings (existing policies), so nothing about who may edit changes.
--
-- To undo: supabase/rollbacks/20261130090000_add_player_match_stats.rollback.sql

ALTER TABLE public.match_player_ratings
  ADD COLUMN IF NOT EXISTS minutes_played smallint,
  ADD COLUMN IF NOT EXISTS assists smallint,
  ADD COLUMN IF NOT EXISTS shots smallint,
  ADD COLUMN IF NOT EXISTS shots_on_target smallint,
  ADD COLUMN IF NOT EXISTS passes_completed smallint,
  ADD COLUMN IF NOT EXISTS passes_attempted smallint,
  ADD COLUMN IF NOT EXISTS key_passes smallint,
  ADD COLUMN IF NOT EXISTS dribbles_completed smallint,
  ADD COLUMN IF NOT EXISTS tackles_won smallint,
  ADD COLUMN IF NOT EXISTS interceptions smallint,
  ADD COLUMN IF NOT EXISTS clearances smallint,
  ADD COLUMN IF NOT EXISTS aerial_duels_won smallint;

-- Sanity checks: no negative counts, no impossible minutes, and no more
-- completed passes than attempted or shots on target than shots.
ALTER TABLE public.match_player_ratings
  ADD CONSTRAINT match_player_ratings_stats_sane CHECK (
    (minutes_played IS NULL OR minutes_played BETWEEN 0 AND 130)
    AND (assists IS NULL OR assists >= 0)
    AND (shots IS NULL OR shots >= 0)
    AND (shots_on_target IS NULL OR shots_on_target >= 0)
    AND (passes_completed IS NULL OR passes_completed >= 0)
    AND (passes_attempted IS NULL OR passes_attempted >= 0)
    AND (key_passes IS NULL OR key_passes >= 0)
    AND (dribbles_completed IS NULL OR dribbles_completed >= 0)
    AND (tackles_won IS NULL OR tackles_won >= 0)
    AND (interceptions IS NULL OR interceptions >= 0)
    AND (clearances IS NULL OR clearances >= 0)
    AND (aerial_duels_won IS NULL OR aerial_duels_won >= 0)
    AND (passes_completed IS NULL OR passes_attempted IS NULL OR passes_completed <= passes_attempted)
    AND (shots_on_target IS NULL OR shots IS NULL OR shots_on_target <= shots)
  );

-- One row per player, team and season with the stats added up. The app ranks
-- players against these totals instead of pulling every match row (a league
-- can have thousands, more than the API returns in one request).
--
-- security_invoker makes the view obey the same row level security as the
-- tables underneath, so it is readable by signed-in users only.
CREATE OR REPLACE VIEW public.player_stat_totals
WITH (security_invoker = true) AS
SELECT
  r.player_id,
  r.team_id,
  r.season,
  t.league,
  count(*)::int AS matches,
  coalesce(sum(r.minutes_played), 0)::int AS minutes,
  coalesce(sum(r.goals_scored), 0)::int AS goals,
  coalesce(sum(r.assists), 0)::int AS assists,
  coalesce(sum(r.shots), 0)::int AS shots,
  coalesce(sum(r.shots_on_target), 0)::int AS shots_on_target,
  coalesce(sum(r.passes_completed), 0)::int AS passes_completed,
  coalesce(sum(r.passes_attempted), 0)::int AS passes_attempted,
  coalesce(sum(r.key_passes), 0)::int AS key_passes,
  coalesce(sum(r.dribbles_completed), 0)::int AS dribbles_completed,
  coalesce(sum(r.tackles_won), 0)::int AS tackles_won,
  coalesce(sum(r.interceptions), 0)::int AS interceptions,
  coalesce(sum(r.clearances), 0)::int AS clearances,
  coalesce(sum(r.aerial_duels_won), 0)::int AS aerial_duels_won
FROM public.match_player_ratings r
JOIN public.teams t ON t.id = r.team_id
WHERE r.minutes_played IS NOT NULL
GROUP BY r.player_id, r.team_id, r.season, t.league;

REVOKE ALL ON public.player_stat_totals FROM PUBLIC, anon;
GRANT SELECT ON public.player_stat_totals TO authenticated;
GRANT SELECT ON public.player_stat_totals TO service_role;
