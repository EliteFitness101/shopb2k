import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import heroImg from "@/assets/hero-barbell.jpg";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { TrustBar } from "@/components/TrustBar";
import { TrustStories } from "@/components/TrustStories";
import { ProductImage } from "@/components/ProductImage";
import { EcosystemCarousel } from "@/components/EcosystemCarousel";
import { CinematicWellnessExperience } from "@/components/CinematicWellnessExperience";
import { HowItWorksStepper } from "@/components/HowItWorksStepper";
import { PRODUCTS_QUERY, approxUSD, formatMoney, storefrontApiRequest, type ShopifyProduct } from "@/lib/shopify";
import { trackEvent } from "@/lib/revenueOS";
import { track } from "@/lib/tracking";
import { preloadOnIdle } from "@/lib/imagePriority";
import { CTA } from "@/lib/ctas";

const CANONICAL_ORIGIN = "https://www.resofit.fit";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ResoFit — Africa's Personalized Wellness Platform" },
      { name: "description", content: "Discover premium Services, Custom Equipment Offers & Proprietary ChatB2K™ Ancestral Intelligence deployment for clarity, strength, longevity & healthy living." },
      { property: "og:title", content: "ResoFit — Africa's Personalized Wellness Platform" },
      { property: "og:description", content: "Discover premium Services, Custom Equipment Offers & Proprietary ChatB2K™ Ancestral Intelligence deployment for clarity, strength, longevity & healthy living." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${CANONICAL_ORIGIN}/` },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "canonical", href: `${CANONICAL_ORIGIN}/` },
      { rel: "preload", as: "image", href: heroImg, fetchpriority: "high" },
    ],
  }),
  component: Index,
});

async function fetchFeaturedProducts(): Promise<ShopifyProduct[]> {
  for (const q of ["tag:featured", "tag:best-seller", ""]) {
    const res = await storefrontApiRequest<{ products: { edges: ShopifyProduct[] } }>(PRODUCTS_QUERY, { first: 8, query: q || undefined });
    const edges = res?.data?.products?.edges ?? [];
    if (edges.length > 0) return edges.slice(0, 8);
  }
  return [];
}

function Index() {
  const { data: featured = [], isFetching: featuredLoading, isError: featuredError } = useQuery({
    queryKey: ["products", "homepage-featured"],
    queryFn: fetchFeaturedProducts,
    initialData: [],
    staleTime: 60_000,
  });
  useEffect(() => { trackEvent("landing_view"); }, []);
  useEffect(() => {
    if (!featured.length) return;
    preloadOnIdle(featured.slice(2, 6).map((p) => p.node.images.edges[0]?.node.url));
  }, [featured]);
  const handlePrimaryCta = () => { trackEvent("cta_click"); track("cta_click", { cta_id: "homepage_primary_assessment", cta_label: "Start assessment" }); };
  const handleAssessment = () => { trackEvent("assessment_click"); track("cta_click", { cta_id: "homepage_secondary_assessment", cta_label: "Take my wellness assessment" }); };

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main>
      <CinematicWellnessExperience />
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <img src={heroImg} alt="Loaded olympic barbell in dramatic studio light" width={1536} height={1280} fetchPriority="high" decoding="async" className="h-full w-full object-cover opacity-70" />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/70 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
        </div>
        <div className="relative z-20 mx-auto grid min-h-[88vh] max-w-7xl items-center px-6 py-24">
          <div className="max-w-2xl">
            <p className="mb-6 inline-flex items-center gap-3 text-xs uppercase tracking-[0.3em] text-gold"><span className="h-px w-10 bg-gold" />ChatB2K™ · ResoFit</p>
            <h1 className="font-display text-6xl leading-[0.95] sm:text-7xl md:text-8xl lg:text-9xl">Africa's<br /><span className="text-gradient-gold">personalized</span><br />wellness platform.</h1>
            <p className="mt-8 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">Programs, premium equipment and ChatB2K™ wellness intelligence — matched to how you live, eat and move.</p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link to="/me" onClick={handlePrimaryCta} className="group inline-flex h-14 items-center justify-center gap-3 rounded-sm bg-gold px-8 text-sm font-semibold uppercase tracking-widest text-gold-foreground shadow-gold transition-transform hover:-translate-y-0.5">{CTA.primary}<span className="transition-transform group-hover:translate-x-1">→</span></Link>
              <Link to="/me" onClick={handleAssessment} className="inline-flex h-14 items-center justify-center rounded-sm border border-border px-8 text-sm font-semibold uppercase tracking-widest text-foreground transition-colors hover:border-gold hover:text-gold">{CTA.assessment}</Link>
            </div>
            <p className="mt-6 text-[11px] uppercase tracking-[0.25em] text-muted-foreground">Take My Wellness Assessment · 60 seconds · No spam</p>
          </div>
        </div>
      </section>
      <TrustBar />
      <section className="border-t border-border/60 bg-black/30 py-20 sm:py-24" aria-labelledby="revenue-paths">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-gold">Choose your next step</p>
              <h2 id="revenue-paths" className="mt-3 font-display text-4xl sm:text-5xl">Premium wellness, made simple.</h2>
            </div>
            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">Tap the path that interests you. Every card opens a live production journey — not another return to the homepage.</p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: "Assessment", title: "Get My Personalized Plan", text: "60 seconds. ChatB2K™ matches your goal to the live ResoFit catalog.", to: "/me", cta: "Start assessment", accent: true },
              { label: "Programs", title: "Build My Body", text: "Strength, mobility, nutrition, recovery and longevity paths.", to: "/programs", cta: "Explore programs" },
              { label: "Equipment", title: "Premium Home Training", text: "ResoFlex™ equipment selected for practical home and performance use.", to: "/shop", cta: "Shop equipment" },
              { label: "Membership", title: "ResoLuxe Privé", text: "Concierge wellness, coaching and recovery for high-performers.", to: "/programs/$slug", params: { slug: "resoluxe" }, cta: "View membership" },
              { label: "Wellness", title: "Find a Wellness Experience", text: "Discover services, hubs and location-based wellness options.", to: "/wellness", cta: "Explore wellness" },
              { label: "Coaching", title: "Talk to CoachB2K™", text: "Move directly into premium 1:1 support when you want a human guide.", href: "https://wa.me/2348132255842?text=I%27d%20like%20to%20speak%20with%20CoachB2K%20about%20premium%20wellness%20coaching.", cta: "Chat on WhatsApp" },
            ].map((card) => {
              const baseCardClassName = "group flex min-h-[230px] flex-col justify-between rounded-3xl border border-border/60 bg-card/30 p-6 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-gold/50 hover:bg-card/60 hover:shadow-[0_24px_70px_rgba(0,0,0,.35)]";
              const className = "accent" in card && card.accent ? `${baseCardClassName} sm:col-span-2 lg:col-span-2 lg:row-span-2 lg:min-h-[480px]` : baseCardClassName;
              const content = <><div><p className="text-[10px] uppercase tracking-[0.3em] text-gold">{card.label}</p><h3 className="mt-4 font-display text-2xl leading-tight sm:text-3xl">{card.title}</h3><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{card.text}</p></div><span className="mt-8 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-gold">{card.cta}<span className="transition-transform group-hover:translate-x-1">→</span></span></>;
              return "href" in card
                ? <a key={card.title} href={card.href} target="_blank" rel="noopener noreferrer" className={className}>{content}</a>
                : <Link key={card.title} to={card.to as never} params={"params" in card ? card.params as never : undefined} className={className}>{content}</Link>;
            })}
          </div>
        </div>
      </section>
      <section className="border-t border-border/60 bg-card/20 py-20"><div className="mx-auto max-w-7xl px-6"><p className="mb-3 text-xs uppercase tracking-[0.3em] text-gold">Who We Help</p><h2 className="font-display text-4xl md:text-5xl">Built for every wellness path.</h2><div className="mt-10 grid gap-px bg-border/60 md:grid-cols-3">{[{t:"Longevity seekers",d:"Healthy ageing, energy and biomarker-backed protocols."},{t:"Strength builders",d:"Mobility, recovery and progressive strength — coached."},{t:"Body-confidence journeys",d:"Sustainable nutrition and habit systems that stick."}].map((x)=><div key={x.t} className="bg-background p-6"><div className="h-2 w-10 bg-gold/70"/><h3 className="mt-4 font-display text-xl">{x.t}</h3><p className="mt-2 text-sm text-muted-foreground">{x.d}</p></div>)}</div></div></section>
      <section className="border-t border-border/60 py-20"><div className="mx-auto max-w-7xl px-6"><p className="mb-3 text-xs uppercase tracking-[0.3em] text-gold">How It Works</p><h2 className="font-display text-4xl md:text-5xl">Three steps to your plan.</h2><HowItWorksStepper /></div></section>
      <section id="featured" className="border-t border-border/60 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-12 flex items-end justify-between gap-6"><div><p className="mb-3 text-xs uppercase tracking-[0.3em] text-gold">Featured Equipment</p><h2 className="font-display text-5xl md:text-6xl">Featured Hardware</h2></div><Link to="/shop" className="hidden text-xs uppercase tracking-widest text-muted-foreground hover:text-gold md:inline-block">View all →</Link></div>
          {featured.length > 0 ? (
            <div className="reso-gallery-rail -mx-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-4" aria-label="Featured ResoFlex products">
              {featured.slice(0, 8).map((p, i) => {
                const img = p.node.images.edges[0]?.node;
                const price = p.node.priceRange.minVariantPrice;
                return (
                  <Link key={p.node.id} to="/product/$handle" params={{ handle: p.node.handle }} className="group flex w-[82vw] max-w-[320px] shrink-0 snap-start flex-col bg-background p-5 transition-colors hover:bg-card sm:w-[45%] md:w-[calc(33.333%-0.75rem)] lg:w-[calc(25%-0.75rem)]">
                    <ProductImage src={img?.url} alt={img?.altText} title={p.node.title} category={p.node.productType} productId={p.node.id} placement={i} priority={i < 2} className="group-hover:[&>img]:scale-105" />
                    <div className="mt-5 flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        {p.node.productType && <p className="text-xs uppercase tracking-widest text-muted-foreground">{p.node.productType}</p>}
                        <h3 className="mt-2 truncate font-display text-xl leading-tight">{p.node.title}</h3>
                      </div>
                      <p className="whitespace-nowrap text-right">
                        <span className="block font-display text-lg text-gold">{formatMoney(price)}</span>
                        <span className="block text-[10px] uppercase tracking-widest text-muted-foreground">{approxUSD(price)}</span>
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : featuredLoading ? (
            <div className="reso-gallery-rail -mx-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-4" aria-label="Loading featured products" aria-busy="true">
              {Array.from({ length: 4 }, (_, index) => (
                <div key={index} className="w-[82vw] max-w-[320px] shrink-0 snap-start rounded-2xl border border-gold/15 bg-card/30 p-4 sm:w-[45%] md:w-[calc(33.333%-0.75rem)] lg:w-[calc(25%-0.75rem)]">
                  <div className="aspect-square animate-pulse rounded-xl bg-white/[0.06]" />
                  <div className="mt-5 h-3 w-1/3 animate-pulse rounded bg-white/[0.08]" />
                  <div className="mt-3 h-5 w-4/5 animate-pulse rounded bg-white/[0.08]" />
                  <div className="mt-3 h-3 w-2/3 animate-pulse rounded bg-white/[0.06]" />
                  <div className="mt-6 h-9 w-full animate-pulse rounded-xl bg-gold/[0.08]" />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex min-h-56 w-full flex-col items-center justify-center rounded-2xl border border-border/60 bg-card/20 p-8 text-center">
              <p className="text-sm text-muted-foreground">{featuredError ? "Featured equipment could not be loaded just now." : "No featured equipment is currently listed."}</p>
              <Link to="/shop" className="mt-4 inline-flex min-h-11 items-center rounded-xl border border-gold/30 px-5 text-xs font-semibold uppercase tracking-wider text-gold transition hover:bg-gold/10">Explore ResoFlex equipment</Link>
            </div>
          )}
        </div>
      </section>
      <TrustStories compact />
      <EcosystemCarousel surface="home" />
      <section className="border-t border-border/60 py-24"><div className="mx-auto max-w-3xl px-6 text-center"><p className="mb-4 text-xs uppercase tracking-[0.3em] text-gold">Start Today</p><h2 className="font-display text-4xl leading-tight md:text-6xl">Your body,<br /><span className="text-gradient-gold">personalized for life.</span></h2><div className="mt-10 flex flex-wrap justify-center gap-4"><Link to="/me" onClick={handlePrimaryCta} className="inline-flex h-14 items-center justify-center gap-3 rounded-sm bg-gold px-8 text-sm font-semibold uppercase tracking-widest text-gold-foreground shadow-gold transition-transform hover:-translate-y-0.5">{CTA.primary}<span>→</span></Link><Link to="/programs" onClick={handleAssessment} className="inline-flex h-14 items-center justify-center rounded-sm border border-border px-8 text-sm font-semibold uppercase tracking-widest text-foreground transition-colors hover:border-gold hover:text-gold">Explore Programs</Link></div></div></section>
      </main>
      <SiteFooter />
    </div>
  );
}
