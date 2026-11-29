import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { loadPlayerPizza } from "./pizza-data.server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A player's per-90 percentile profile. Signed-in users only. */
export const getPlayerPizza = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((input: { id: string }) => {
    // Checked at run time too: TypeScript types do not exist once the app is running.
    if (!input || typeof input.id !== "string" || !UUID.test(input.id)) throw new Error("Invalid player id.");
    return { id: input.id };
  })
  .handler(async ({ data, context }) => loadPlayerPizza(context.supabase, data.id));
