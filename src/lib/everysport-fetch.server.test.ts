import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchEverysportHtml } from "./everysport-fetch.server";

function stubFetch(response: Partial<Response> & { text?: () => Promise<string> }) {
  const fn = vi.fn(async (_url: string, _init?: RequestInit) => response as Response);
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("fetchEverysportHtml", () => {
  it.each([
    ["another site", "https://evil.example.com/team/1"],
    ["plain http", "http://www.everysport.com/team/1"],
    ["a lookalike host", "https://www.everysport.com.evil.io/team/1"],
    ["credentials in front of another host", "https://everysport.com@evil.io/team/1"],
  ])("refuses %s without making a request", async (_name, url) => {
    const fn = stubFetch({ ok: true, text: async () => "" });
    await expect(fetchEverysportHtml(url)).rejects.toThrow(/everysport\.com/);
    expect(fn).not.toHaveBeenCalled();
  });

  it("identifies itself as TransferWire instead of pretending to be a browser", async () => {
    const fn = stubFetch({ ok: true, url: "https://www.everysport.com/team/1", text: async () => "<html>ok</html>" });
    await fetchEverysportHtml("www.everysport.com/team/1");
    const headers = fn.mock.calls[0]?.[1]?.headers as Record<string, string>;
    expect(headers["User-Agent"]).toMatch(/^TransferWire\//);
    expect(headers["User-Agent"]).not.toMatch(/Mozilla/i);
  });

  it.each([
    ["not set at all", undefined],
    ["empty", ""],
    ["false", "false"],
    ["anything but exactly true", "yes"],
  ])("makes no request while the Everysport switch is %s", async (_name, value) => {
    if (value === undefined) vi.stubEnv("EVERYSPORT_FETCH_ENABLED", undefined as unknown as string);
    else vi.stubEnv("EVERYSPORT_FETCH_ENABLED", value);
    const fn = stubFetch({ ok: true, url: "https://www.everysport.com/team/1", text: async () => "<html>ok</html>" });
    await expect(fetchEverysportHtml("https://www.everysport.com/team/1")).rejects.toThrow(/switched off/);
    expect(fn).not.toHaveBeenCalled();
  });

  it("rejects text that is not a URL", async () => {
    await expect(fetchEverysportHtml("not a url")).rejects.toThrow(/valid URL/);
  });

  it("fetches an everysport.com page, adding https:// when it is missing", async () => {
    const fn = stubFetch({ ok: true, url: "https://www.everysport.com/team/1", text: async () => "<html>ok</html>" });
    await expect(fetchEverysportHtml("www.everysport.com/team/1")).resolves.toBe("<html>ok</html>");
    expect(fn).toHaveBeenCalledWith("https://www.everysport.com/team/1", expect.anything());
  });

  it("refuses a page that redirects to another host", async () => {
    stubFetch({ ok: true, url: "https://evil.example.com/landing", text: async () => "<html>bad</html>" });
    await expect(fetchEverysportHtml("https://www.everysport.com/team/1")).rejects.toThrow(/everysport\.com/);
  });

  it("reports a failed request", async () => {
    stubFetch({ ok: false, status: 503, statusText: "Service Unavailable", url: "https://www.everysport.com/team/1" });
    await expect(fetchEverysportHtml("https://www.everysport.com/team/1")).rejects.toThrow(/503/);
  });
});
