import { defineConfig, loadEnv } from "vite";
import { fileURLToPath } from "node:url";

// Kept separate from vite.config.ts so tests don't pull in the TanStack Start
// and Nitro build plugins.
export default defineConfig(({ mode }) => ({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    // Database tests need a live Supabase project, so they run only via `npm run test:db`.
    exclude: process.env["RUN_DB_TESTS"] === "1" ? ["**/node_modules/**"] : ["**/node_modules/**", "src/**/*.db.test.ts"],
    // .env values (e.g. the Supabase keys) for the opt-in database test only.
    // The Everysport switch is on in tests, which never touch the real site (the network is stubbed).
    env: { ...loadEnv(mode, process.cwd(), ""), EVERYSPORT_FETCH_ENABLED: "true" },
  },
}));
