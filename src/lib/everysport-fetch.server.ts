import { BOT_USER_AGENT } from "./bot-user-agent.server";

const ALLOWED_HOSTS = new Set(["www.everysport.com", "everysport.com"]);

const NOT_ALLOWED = "Only everysport.com league or team page URLs can be used.";

export const FETCH_SWITCHED_OFF =
  "Fetching from Everysport is switched off until Everysport has given permission.";

/**
 * Kill switch. Nothing is fetched from Everysport unless EVERYSPORT_FETCH_ENABLED
 * is exactly "true", so a missing setting (the default) means off. Turn it on
 * for the live site with: npx wrangler secret put EVERYSPORT_FETCH_ENABLED
 */
export function isEverysportFetchEnabled(): boolean {
  return process.env["EVERYSPORT_FETCH_ENABLED"] === "true";
}

function assertAllowed(url: URL) {
  if (url.protocol !== "https:" || !ALLOWED_HOSTS.has(url.hostname)) throw new Error(NOT_ALLOWED);
}

/**
 * Every server-side fetch of an Everysport page goes through here, so a URL
 * stored on a team (or typed into the importer) can never make the server
 * request some other site — including after a redirect.
 */
export async function fetchEverysportHtml(rawUrl: string): Promise<string> {
  if (!isEverysportFetchEnabled()) throw new Error(FETCH_SWITCHED_OFF);
  const raw = rawUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    throw new Error("That doesn't look like a valid URL.");
  }
  assertAllowed(parsed);

  const res = await fetch(parsed.toString(), {
    headers: { "User-Agent": BOT_USER_AGENT },
  });
  if (res.url) assertAllowed(new URL(res.url));
  if (!res.ok) throw new Error(`Everysport request failed: ${res.status} ${res.statusText}`);
  return res.text();
}
