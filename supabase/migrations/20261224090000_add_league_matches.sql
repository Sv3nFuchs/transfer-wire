-- Every game in the leagues we follow, one row per game, from the Everysport
-- series page. Keyed by our `league` string and the Everysport game id so a
-- re-sync updates rows in place instead of duplicating them.
CREATE TABLE public.league_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  league text NOT NULL,
  external_id text NOT NULL,
  match_date date NOT NULL,
  home_name text NOT NULL,
  home_logo_url text,
  away_name text NOT NULL,
  away_logo_url text,
  home_score int,
  away_score int,
  competition text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (league, external_id)
);

GRANT SELECT ON public.league_matches TO anon;
GRANT SELECT ON public.league_matches TO authenticated;
GRANT ALL ON public.league_matches TO service_role;
ALTER TABLE public.league_matches ENABLE ROW LEVEL SECURITY;

-- Public read; written only by the scheduled fixtures sync (service role).
CREATE POLICY league_matches_public_read ON public.league_matches FOR SELECT USING (true);

CREATE INDEX league_matches_league_date_idx ON public.league_matches (league, match_date);
