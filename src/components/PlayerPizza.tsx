import { useQuery } from "@tanstack/react-query";
import { PizzaChart } from "@/components/PizzaChart";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/lib/i18n";
import { MIN_MINUTES } from "@/lib/pizza";
import { playerPizzaQuery } from "@/lib/queries";

/** The "Per-90 profile" section of a player's Statistics tab. */
export function PlayerPizza({ playerId }: { playerId: string }) {
  const { t } = useLanguage();
  const { data, isLoading, error } = useQuery(playerPizzaQuery(playerId));

  const fill = (text: string, values: Record<string, string | number>) =>
    Object.entries(values).reduce((out, [key, value]) => out.replaceAll(`{${key}}`, String(value)), text);

  let body;
  if (isLoading) {
    body = (
      <div className="mx-auto mt-4 w-full max-w-[560px]" aria-busy="true" aria-label={t("player.pizzaLoading")}>
        <Skeleton className="aspect-square w-full rounded-full" />
      </div>
    );
  } else if (error || !data) {
    body = <p className="mt-3 text-sm text-muted-foreground">{t("player.pizzaNone")}</p>;
  } else if (data.result.status === "no_minutes") {
    body = <p className="mt-3 text-sm text-muted-foreground">{t("player.pizzaNone")}</p>;
  } else if (data.result.status === "few_minutes") {
    body = (
      <p className="mt-3 text-sm text-muted-foreground">
        {fill(t("player.pizzaFewMinutes"), { min: data.result.minMinutes, minutes: data.result.minutes })}
      </p>
    );
  } else if (data.result.status === "few_peers") {
    body = (
      <p className="mt-3 text-sm text-muted-foreground">
        {fill(t("player.pizzaFewPeers"), {
          peers: data.result.peers,
          min: MIN_MINUTES,
          need: data.result.minPeers,
        })}
      </p>
    );
  } else {
    const { result, season, scope } = data;
    body = (
      <>
        <div className="mt-4">
          <PizzaChart slices={result.slices} scope={scope ?? ""} peers={result.peers} />
        </div>
        <p className="mx-auto mt-3 max-w-xl text-center text-xs text-muted-foreground">
          {fill(t("player.pizzaNote"), {
            season: season ?? "",
            minutes: result.minutes,
            peers: result.peers,
            scope: scope ?? "",
            min: MIN_MINUTES,
          })}
        </p>
      </>
    );
  }

  return (
    <section className="reveal mb-10" aria-labelledby="pizza-heading">
      <h2 id="pizza-heading" className="text-2xl">
        {t("player.pizzaTitle")}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{t("player.pizzaIntro")}</p>
      {body}
    </section>
  );
}
