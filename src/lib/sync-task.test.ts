import { afterEach, describe, expect, it, vi } from "vitest";

// The 3-hourly fixtures:sync task must do nothing at all while the Everysport
// switch is off: no database reads and no requests to the site.
const from = vi.fn();
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from } }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  from.mockReset();
});

async function runTask() {
  const { default: task } = await import("../../tasks/fixtures/sync");
  return task.run({} as never);
}

describe("fixtures:sync task", () => {
  it.each([
    ["not set", undefined],
    ["false", "false"],
  ])("skips everything while the switch is %s", async (_name, value) => {
    if (value === undefined) vi.stubEnv("EVERYSPORT_FETCH_ENABLED", undefined as unknown as string);
    else vi.stubEnv("EVERYSPORT_FETCH_ENABLED", value);
    const network = vi.fn();
    vi.stubGlobal("fetch", network);

    const out = await runTask();

    expect(JSON.stringify(out)).toMatch(/switched off/);
    expect(from).not.toHaveBeenCalled();
    expect(network).not.toHaveBeenCalled();
  });

  it("only looks at grassroots divisions 4–6 once the switch is on", async () => {
    vi.stubEnv("EVERYSPORT_FETCH_ENABLED", "true");
    const or = vi.fn(async (_filter: string) => ({ data: [] as unknown[], error: null }));
    from.mockReturnValue({ select: () => ({ not: () => ({ or }) }) });

    await runTask();

    expect(from).toHaveBeenCalledWith("teams");
    expect(or.mock.calls[0]?.[0]).toMatch(/Division 4.*Division 5.*Division 6/);
  });
});
