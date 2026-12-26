import { InjuryBadge } from "@/components/InjuryBadge";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { overviewQuery } from "@/lib/queries";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { Button } from "@/components/ui/button";
import { CountUp } from "@/components/CountUp";
import { PlayerPhoto } from "@/components/PlayerPhoto";
import { ClubLogo } from "@/components/ClubLogo";
import { CrestStrip, FixturesAndResults, Leaders, MiniTables, PitchArt } from "@/components/HomeSections";
import { useLanguage } from "@/lib/i18n";
import { EmptyPitch } from "@/components/EmptyPitch";

const STORY_STEPS = [
  { title: "story.1.title", body: "story.1.body" },
  { title: "story.2.title", body: "story.2.body" },
  { title: "story.3.title", body: "story.3.body" },
] as const;

export const Route = createFileRoute("/_authenticated/")({
  head: () => ({
    meta: [
      { title: "TransferWire — player and team database" },
      {
        name: "description",
        content:
          "Search player profiles, clubs and teams from leagues, academies, schools and Sunday League teams around the world. Build the database together.",
      },
      { property: "og:title", content: "TransferWire — player and team database" },
      {
        property: "og:description",
        content: "Player profiles and team rosters for football all around the world.",
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(overviewQuery()),
  component: Index,
  errorComponent: ({ error }) => (
    <div role="alert" className="p-10 text-center text-sm text-muted-foreground">
      {error instanceof Error ? error.message : "Something went wrong."}
    </div>
  ),
  notFoundComponent: () => <div className="p-10 text-center">Not found.</div>,
});

function Index() {
  const { data } = useSuspenseQuery(overviewQuery());
  const { t } = useLanguage();


  return (
    <div className="home-stage min-h-screen">
      <SiteHeader />
      <section data-parallax className="hero-3d grain bg-pitch text-pitch-foreground pitch-stripes stripes-drift">
        <div className="relative mx-auto max-w-6xl px-4 py-20">
          <PitchArt />
          <p className="enter text-[0.8125rem] font-medium text-accent">{t("home.kicker")}</p>
          <h1 style={{ "--i": 1 } as React.CSSProperties} className="enter hero-title mt-3 max-w-5xl">{t("home.title")}</h1>
          <p style={{ "--i": 2 } as React.CSSProperties} className="enter mt-5 max-w-xl text-base opacity-85">{t("home.lead")}</p>
          <div style={{ "--i": 3 } as React.CSSProperties} className="enter mt-8 flex flex-wrap gap-3">
            <Button asChild variant="accent" size="lg" className="font-sans normal-case tracking-normal">
              <Link to="/players">
                {t("home.ctaPlayers")}
                <span aria-hidden="true" className="cta-arrow">→</span>
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-pitch-foreground/30 bg-transparent font-sans normal-case tracking-normal text-pitch-foreground hover:bg-pitch-foreground/10 hover:text-pitch-foreground"
            >
              <Link to="/clubs">
                {t("home.ctaClubs")}
                <span aria-hidden="true" className="cta-arrow">→</span>
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <CrestStrip crests={data.crests} />

      <section className="grain isolate relative overflow-clip border-b border-border bg-pitch text-pitch-foreground">
        <div aria-hidden="true" className="parallax-layer pitch-stripes absolute -inset-y-24 inset-x-0 -z-10" />
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 md:grid-cols-[1fr_1.2fr]">
          <div className="md:sticky md:top-28 md:self-start">
            <p className="text-[0.8125rem] font-medium text-accent">{t("story.kicker")}</p>
            <h2 className="hero-title mt-3 text-[clamp(3rem,8vw,7rem)]">{t("story.heading")}</h2>
            <div className="story-progress mt-10 h-1 w-full bg-accent" aria-hidden="true" />
          </div>
          <ol className="space-y-24">
            {STORY_STEPS.map((step, index) => (
              <li key={step.title} className="story-step">
                <span className="story-num">{`0${index + 1}`}</span>
                <h3 className="mt-2 text-4xl leading-none md:text-5xl">{t(step.title)}</h3>
                <p className="mt-3 max-w-md text-base opacity-85">{t(step.body)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="grain relative overflow-hidden border-b border-border bg-secondary/60">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="hero-title text-[clamp(2.5rem,6vw,5rem)]">{t("stats.heading")}</h2>
          <dl className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3">
            {[
              [t("home.statPlayers"), data.playerCount],
              [t("home.statClubs"), data.clubCount],
              [t("home.statTeams"), data.teamCount],
            ].map(([label, value]) => (
              <div key={label as string} className="stat-cell bg-card p-8 text-center sm:p-10">
                <dt className="text-[0.8125rem] font-medium text-muted-foreground">{label as string}</dt>
                <dd className="stat-num mt-2 font-display text-[clamp(5rem,13vw,10rem)] leading-none tabular-nums text-accent">
                  <CountUp value={value as number} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <FixturesAndResults overview={data} />
      <div className="band-recessed mt-16 border-y border-border bg-secondary/60 pb-16">
        <MiniTables standings={data.standings} />
        <Leaders topScorers={data.topScorers} bestRated={data.bestRated} />
      </div>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-3xl">{t("home.latest")}</h2>
        {data.latestPlayers.length === 0 ? (
          <div className="mt-6 max-w-2xl"><EmptyPitch message={t("home.empty")} /></div>
        ) : (
          <ul className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            {data.latestPlayers.map((player, index) => (
              <li
                key={player.id}
                className="reveal"
                style={{ animationRange: `entry ${Math.min(index, 5) * 5}% entry ${45 + Math.min(index, 5) * 5}%` }}
              >
                <Link
                  to="/players/$playerId"
                  params={{ playerId: player.id }}
                  className="lift block overflow-hidden rounded-lg border border-border bg-card shadow-card"
                >
                  <div className="relative">
                    <PlayerPhoto name={player.full_name} url={player.photo_url} className="aspect-[4/5] w-full !rounded-none" />
                    <InjuryBadge status={player.injury_status} className="absolute right-2 top-2" />
                    {player.shirt_number ? (
                      <span className="absolute left-2 top-2 rounded bg-pitch px-1.5 font-display text-lg leading-6 text-accent">
                        {player.shirt_number}
                      </span>
                    ) : null}
                    {player.position ? (
                      <span className="absolute bottom-2 right-2 rounded bg-accent px-1.5 py-0.5 text-[0.7rem] font-medium text-accent-foreground">
                        {player.position.replace(/\(.*\)/, "").trim().split(" ").map((w) => w[0]).join("").slice(0, 3).toUpperCase()}
                      </span>
                    ) : null}
                  </div>
                  <div className="p-3">
                    <p className="font-display text-xl leading-tight">
                      <span className="inline-block" style={{ viewTransitionName: `player-${player.id}` }}>
                        {player.full_name}
                      </span>
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                      {player.clubs ? <ClubLogo name={player.clubs.name} url={player.clubs.logo_url} className="size-4" /> : null}
                      <span className="truncate">{[player.birth_year, player.clubs?.name].filter(Boolean).join(" · ")}</span>
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <SiteFooter />
    </div>
  );
}
