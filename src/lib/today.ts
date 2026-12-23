/** Today's date (YYYY-MM-DD) in Swedish time. UTC would show yesterday for the first hours after midnight in Sweden. */
export function todayIso(now: Date = new Date()): string {
  return now.toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });
}
