import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { syncTeamFixtures } from "./everysport-sync.server";
import { importClubsFromEverysport } from "./everysport-clubs.server";
import { requireAdmin } from "./require-admin.server";

export const importEverysportClubs = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { url: string; level?: string | undefined }) => input)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    await requireAdmin(supabase, userId, "Only an admin can import clubs.");

    return importClubsFromEverysport(supabase, { url: data.url, level: data.level, userId });
  });

export const syncEverysportFixtures = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { teamId: string }) => input)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    await requireAdmin(supabase, userId, "Only an admin can sync fixtures.");

    const { data: team, error: teamError } = await supabase
      .from("teams")
      .select("id, league, everysport_url")
      .eq("id", data.teamId)
      .maybeSingle();
    if (teamError) throw new Error(teamError.message);
    if (!team) throw new Error("Team not found.");

    return syncTeamFixtures(supabase, team, userId);
  });
