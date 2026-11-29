-- Undo 20261130090000_add_player_match_stats.sql. NOT a migration (lives outside
-- supabase/migrations on purpose); run it by hand in the SQL editor only if you
-- want to remove the per-match stats. WARNING: this deletes any stats entered.

DROP VIEW IF EXISTS public.player_stat_totals;

ALTER TABLE public.match_player_ratings DROP CONSTRAINT IF EXISTS match_player_ratings_stats_sane;

ALTER TABLE public.match_player_ratings
  DROP COLUMN IF EXISTS minutes_played,
  DROP COLUMN IF EXISTS assists,
  DROP COLUMN IF EXISTS shots,
  DROP COLUMN IF EXISTS shots_on_target,
  DROP COLUMN IF EXISTS passes_completed,
  DROP COLUMN IF EXISTS passes_attempted,
  DROP COLUMN IF EXISTS key_passes,
  DROP COLUMN IF EXISTS dribbles_completed,
  DROP COLUMN IF EXISTS tackles_won,
  DROP COLUMN IF EXISTS interceptions,
  DROP COLUMN IF EXISTS clearances,
  DROP COLUMN IF EXISTS aerial_duels_won;
