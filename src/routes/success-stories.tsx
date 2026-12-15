import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { EcosystemCarousel } from "@/components/EcosystemCarousel";
import { SUCCESS_STORIES } from "@/content/successStories";
import { CTA } from "@/lib/ctas";
import { track } from "@/lib/tracking";
import { ArrowDown, ArrowRight, Play, Sparkles } from "lucide-react";

const COACHING_SESSIONS = [
  {
    id: "group-session-01",
    label: "Group coaching · 01",
    src: "https://ab2ttlkn9no0tuoa.public.blob.vercel-storage.com/stories/groupcoaching/4D97C040-C9A0-4C6A-BAE4-5135EBDAC568.mp4",
    featured: true,
  },
  {
    id: "group-session-02",
    label: "Group coaching · 02",
    src: "https://ab2ttlkn9no0tuoa.public.blob.vercel-storage.com/stories/groupcoaching/C45390C0-EDC2-410A-8F77-F14885D22AC7.mp4",
  },
  {
    id: "group-session-03",
    label: "Group coaching · 03",
    src: "https://ab2ttlkn9no0tuoa.public.blob.vercel-storage.com/stories/groupcoaching/E3FF0936-F11A-422B-A958-112A574C9A0B.mp4",
  },
  {
    id: "group-session-04",
    label: "Group coaching · 04",
    src: "https://ab2ttlkn9no0tuoa.public.blob.vercel-storage.com/stories/groupcoaching/E98FDB8F-F9B7-474F-A488-CA9C71F40534.mp4",
  },
  {
    id: "group-session-05",
    label: "Group coaching · 05",
    src: "https://ab2ttlkn9no0tuoa.public.blob.vercel-storage.com/stories/groupcoaching/v09044g40000cd7fnsjc77uatkc1cklg.mp4",
  },
];

export const Route = createFileRoute("/success-stories")({
  head: () => ({
    meta: [
      { title: "Real Coaching & Member Stories — ResoFit" },
      {
        name: "description",
        content:
          "Step inside ResoFit group coaching. Explore real session footage and member journeys built through consistent coaching.",
      },
      { property: "og:title", content: "Real Coaching & Member Stories — ResoFit" },
      {
        property: "og:description",
        content: "Real ResoFit group coaching sessions and member journeys.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://resofit.fit/success-stories" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://resofit.fit/success-stories" }],
  }),
  component: Stories,
});

function Stories() {
  const featured = COACHING_SESSIONS[0];
  const featuredVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = featuredVideoRef.current;
    if (!video) return;

    // Keep the requested listening level even when autoplay policy requires mute.
    video.volume = 0.13;
    video.muted = false;
    const playback = video.play();
    if (playback) {
      void playback.catch(() => {
        video.muted = true;
        void video.play().catch(() => undefined);
      });
    }
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main>
        <section className="rf-luxury-hero relative isolate overflow-hidden border-b border-gold/15">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-32 -top-32 h-[34rem] w-[34rem] rounded-full bg-gold/10 blur-[120px]"
          />
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[.88fr_1.12fr] lg:gap-16 lg:px-10 lg:py-28">
            <div className="rf-reveal">
              <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-gold/25 bg-white/[0.035] px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-gold">
                <Sparkles className="h-3.5 w-3.5" />
                The ResoFit coaching journal
              </p>
              <h1 className="max-w-2xl font-display text-5xl leading-[.98] sm:text-6xl lg:text-7xl">
                Progress is built
                <span className="mt-2 block text-gradient-gold">together.</span>
              </h1>
              <p className="mt-7 max-w-xl text-sm leading-7 text-white/65 sm:text-base sm:leading-8">
                Step inside the sessions, the coaching and the community. Explore real group
                coaching footage, then discover the member journeys behind the work.
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link
                  to="/me"
                  onClick={() =>
                    track("cta_click", {
                      surface: "success_stories",
                      cta_id: "success_stories_primary_assessment",
                    })
                  }
                  className="group inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-gold px-7 py-3 text-[11px] font-bold uppercase tracking-[0.18em] text-black shadow-[0_12px_45px_rgba(212,175,55,.2)] transition-transform hover:-translate-y-0.5"
                >
                  {CTA.primary}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
                <a
                  href="#coaching-sessions"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.035] px-7 py-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/80 transition-colors hover:border-gold/40 hover:text-gold"
                >
                  Explore sessions
                  <ArrowDown className="h-3.5 w-3.5" />
                </a>
              </div>
              <p className="mt-8 text-[10px] uppercase tracking-[0.22em] text-white/35">
                Real coaching · Shared commitment · Lasting progress
              </p>
            </div>

            <div className="rf-reveal [animation-delay:140ms]">
              <div className="rounded-[1.75rem] border border-gold/25 bg-gradient-to-br from-white/[0.09] to-white/[0.015] p-2 shadow-[0_30px_100px_rgba(0,0,0,.55)] backdrop-blur-xl sm:rounded-[2rem] sm:p-3">
                <div className="relative overflow-hidden rounded-[1.25rem] bg-black sm:rounded-[1.5rem]">
                  <video
                    className="aspect-video w-full object-cover"
                    src={featured.src}
                    autoPlay
                    muted
                    loop
                    playsInline
                    controls
                    preload="auto"
                    aria-label="ResoFit group coaching session one"
                  >
                    Your browser does not support embedded video.
                  </video>
                  <div className="pointer-events-none absolute left-4 top-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/65 px-3 py-2 text-[9px] font-semibold uppercase tracking-[0.2em] text-white/90 backdrop-blur-md sm:left-5 sm:top-5">
                    <span className="h-1.5 w-1.5 rounded-full bg-gold shadow-[0_0_12px_#D4AF37]" />
                    Inside the session
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4 px-3 py-4 sm:px-4">
                  <div>
                    <p className="text-[9px] uppercase tracking-[0.24em] text-gold">
                      Featured coaching film · volume 13%
                    </p>
                    <p className="mt-1 font-display text-lg text-white sm:text-xl">
                      The work happens together.
                    </p>
                  </div>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-gold/30 bg-gold/10 text-gold">
                    <Play className="ml-0.5 h-4 w-4" fill="currentColor" />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="coaching-sessions" className="scroll-mt-24 py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <div className="mb-10 flex flex-col justify-between gap-5 md:mb-14 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.3em] text-gold">
                  Real sessions · Real community
                </p>
                <h2 className="font-display text-4xl leading-tight sm:text-5xl lg:text-6xl">
                  Inside the <span className="text-gradient-gold">coaching floor.</span>
                </h2>
                <p className="mt-5 max-w-xl text-sm leading-7 text-muted-foreground">
                  A closer look at the people, energy and shared discipline that make coaching
                  more than a workout.
                </p>
              </div>
              <p className="max-w-xs text-xs leading-6 text-white/40 md:text-right">
                Five original group coaching recordings, presented directly from ResoFit media
                storage.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {COACHING_SESSIONS.slice(1).map((session, index) => (
                <article
                  key={session.id}
                  className="group overflow-hidden rounded-[1.35rem] border border-gold/15 bg-gradient-to-b from-white/[0.055] to-white/[0.015] shadow-[0_18px_55px_rgba(0,0,0,.25)] transition-all duration-500 hover:-translate-y-1 hover:border-gold/35 hover:shadow-[0_24px_65px_rgba(0,0,0,.42)]"
                >
                  <div className="relative overflow-hidden bg-black">
                    <video
                      className="aspect-video w-full object-cover"
                      src={session.src}
                      controls
                      playsInline
                      preload="none"
                      aria-label={`ResoFit ${session.label}`}
                    >
                      Your browser does not support embedded video.
                    </video>
                    <span className="pointer-events-none absolute left-3 top-3 rounded-full border border-white/15 bg-black/65 px-3 py-1.5 text-[9px] uppercase tracking-[0.18em] text-white/80 backdrop-blur-md">
                      Session 0{index + 2}
                    </span>
                  </div>
                  <div className="p-5">
                    <p className="text-[9px] uppercase tracking-[0.24em] text-gold">
                      ResoFit · Group coaching
                    </p>
                    <h3 className="mt-2 font-display text-lg text-white">
                      {session.label}
                    </h3>
                    <p className="mt-2 text-xs leading-5 text-white/45">
                      Original coaching footage.
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="border-y border-gold/10 bg-gradient-to-b from-white/[0.025] to-transparent py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <div className="mb-10 max-w-2xl">
              <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.3em] text-gold">
                Beyond the session
              </p>
              <h2 className="font-display text-4xl leading-tight sm:text-5xl">
                Member <span className="text-gradient-gold">journeys.</span>
              </h2>
              <p className="mt-4 text-sm leading-7 text-muted-foreground">
                The consistency built in coaching carries into everyday life. Explore the
                experiences shared by ResoFit members.
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {SUCCESS_STORIES.map((story, index) => (
                <article
                  key={story.id}
                  className="luxury-glass-panel p-7 sm:p-8"
                  style={{ animationDelay: `${index * 90}ms` }}
                >
                  <div className="mb-6 flex items-center justify-between">
                    <span className="text-[9px] uppercase tracking-[0.24em] text-gold">
                      Member story · 0{index + 1}
                    </span>
                    <span className="h-px w-10 bg-gold/35" />
                  </div>
                  <p className="font-display text-xl leading-snug text-white sm:text-2xl">
                    “{story.quote}”
                  </p>
                  <div className="mt-7 border-t border-white/10 pt-5">
                    <p className="text-sm font-semibold text-white">{story.name}</p>
                    <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-white/40">
                      {story.location} · {story.program}
                    </p>
                    <p className="mt-4 text-xs font-medium leading-5 text-gold">
                      {story.outcome}
                    </p>
                  </div>
                </article>
              ))}
            </div>
            <p className="mt-5 text-[10px] leading-5 text-white/35">
              Individual stories and outcomes are presented separately from the group-session
              recordings.
            </p>
          </div>
        </section>

        <section className="rf-luxury-hero relative overflow-hidden py-20 sm:py-28">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-0 h-80 w-80 -translate-x-1/2 rounded-full bg-gold/10 blur-[110px]"
          />
          <div className="relative mx-auto max-w-4xl px-5 text-center sm:px-8">
            <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-gold">
              Your journey starts here
            </p>
            <h2 className="mt-5 font-display text-4xl leading-tight sm:text-6xl">
              Make your next move <span className="text-gradient-gold">count.</span>
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-muted-foreground">
              Get a personalized starting point and a coaching path built around your goals,
              schedule and real life.
            </p>
            <Link
              to="/me"
              onClick={() =>
                track("cta_click", {
                  surface: "success_stories",
                  cta_id: "success_stories_closing_assessment",
                })
              }
              className="group mt-9 inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-gold px-8 py-4 text-[11px] font-bold uppercase tracking-[0.18em] text-black shadow-[0_12px_45px_rgba(212,175,55,.2)] transition-transform hover:-translate-y-0.5"
            >
              {CTA.primary}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </section>

        <EcosystemCarousel surface="success-stories" />
      </main>
      <SiteFooter />
    </div>
  );
}
