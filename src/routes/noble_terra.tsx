import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ProductImage } from "@/components/ProductImage";
import { RESOFIT_CATALOG_URL } from "@/lib/shopify";
import { withAttribution } from "@/lib/attribution";
import { track } from "@/lib/tracking";

type PartnerProduct = {
  handle: string;
  title: string;
  product_type: string | null;
  variant_price: number;
  variant_inventory_qty: number;
  image_src: string | null;
  sku: string | null;
  fulfillment_mode: string | null;
  published?: boolean;
};

async function loadPartnerProducts(): Promise<PartnerProduct[]> {
  try {
    const url = new URL(RESOFIT_CATALOG_URL);
    url.searchParams.set("limit", "200");
    const response = await fetch(url.toString(), { cache: "no-store" });
    if (!response.ok) return [];
    const payload = await response.json() as { data?: PartnerProduct[] };
    const products = Array.isArray(payload.data) ? payload.data : [];
    return products
      .filter((product) => product.published !== false && Number(product.variant_inventory_qty ?? 0) > 0)
      .slice(0, 8);
  } catch {
    return [];
  }
}

const formatNgn = (amount: number) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(amount);

const partnerHref = (path: string) => {
  const url = new URL(path, "https://store.resofit.fit");
  url.searchParams.set("utm_source", "noble_terra");
  url.searchParams.set("utm_medium", "partner");
  url.searchParams.set("utm_campaign", "noble_terra_collaboration");
  url.searchParams.set("funnel_origin", "noble_terra");
  return withAttribution(url.toString());
};

function trackPartnerProductClick(product: PartnerProduct) {
  track("product_click", {
    sku: product.sku ?? product.handle,
    product_id: product.sku ?? product.handle,
    product_title: product.title,
    value: product.variant_price,
    currency: "NGN",
    partner_ref: "noble_terra",
    funnel_origin: "noble_terra",
    utm_source: "noble_terra",
    utm_medium: "partner",
    utm_campaign: "noble_terra_collaboration",
  });
}

function partnershipRequest() {
  const message = encodeURIComponent(
    "Hello ResoFit, I am interested in the Noble Terra × ResoFit / ResoFlex sales and affiliate collaboration. Please share the partner activation and commercial terms.",
  );
  return `https://wa.me/?text=${message}`;
}

export const Route = createFileRoute("/noble_terra")({
  loader: async () => ({ recommendedProducts: await loadPartnerProducts() }),
  head: () => ({
    meta: [
      { title: "Noble Terra × ResoFit | ResoFlex Partner Collaboration" },
      {
        name: "description",
        content:
          "Explore ResoFlex wellness and fitness products through the Noble Terra collaboration with ResoFit. Partner attribution and affiliate earnings are activated only after approval.",
      },
      { property: "og:title", content: "Noble Terra × ResoFit / ResoFlex" },
      {
        property: "og:description",
        content: "A personalized product discovery and creator-commerce collaboration.",
      },
    ],
    links: [{ rel: "canonical", href: "https://resofit.fit/noble_terra" }],
  }),
  component: NobleTerraPage,
});

function NobleTerraPage() {
  const { recommendedProducts } = Route.useLoaderData();
  const [copied, setCopied] = useState(false);
  const collaborationUrl = "https://resofit.fit/noble_terra";

  async function copyPageLink() {
    try {
      await navigator.clipboard.writeText(collaborationUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#08090B] text-zinc-100">
      <div className="border-b border-[#D4AF37]/30 bg-gradient-to-r from-[#17130A] via-[#3A2B12] to-[#17130A] px-4 py-3">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          <span className="text-zinc-200">Noble Terra × ResoFit / ResoFlex · Collaboration page</span>
          <button
            type="button"
            onClick={copyPageLink}
            className="rounded-full border border-[#D4AF37]/60 bg-black/40 px-3 py-1 font-semibold text-[#FDE68A]"
          >
            {copied ? "LINK COPIED" : "SHARE THIS PAGE"}
          </button>
        </div>
      </div>

      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#08090B]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <a href="#top" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4AF37]/50 bg-gradient-to-br from-[#D4AF37]/25 to-black font-serif text-lg font-bold text-[#FDE68A]">NT</span>
            <span>
              <span className="block font-serif text-sm font-bold tracking-[.18em]">NOBLE TERRA</span>
              <span className="block text-[10px] uppercase tracking-widest text-[#D4AF37]">ResoFit collaboration</span>
            </span>
          </a>
          <nav className="hidden items-center gap-6 text-sm text-zinc-300 md:flex">
            <a href="#story" className="hover:text-[#FDE68A]">The collaboration</a>
            <a href="#shop" className="hover:text-[#FDE68A]">Shop ResoFlex</a>
            <a href="#income" className="hover:text-[#FDE68A]">Partner income</a>
            <Link to="/" className="hover:text-[#FDE68A]">ResoFit home</Link>
          </nav>
          <a href={partnershipRequest()} target="_blank" rel="noopener noreferrer" className="rounded-full border border-[#D4AF37]/50 px-4 py-2 text-xs font-semibold text-[#FDE68A]">
            Partner enquiry
          </a>
        </div>
      </header>

      <section id="top" className="relative border-b border-white/10 bg-[radial-gradient(ellipse_at_78%_18%,rgba(212,175,55,.20),transparent_46%),linear-gradient(135deg,#17130A,#08090B_68%)]">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.15fr_.85fr]">
          <div>
            <span className="inline-flex rounded-full border border-[#D4AF37]/40 bg-black/40 px-4 py-2 text-[10px] font-bold uppercase tracking-[.2em] text-[#FDE68A]">
              ResoFit × ResoFlex · Noble Terra
            </span>
            <h1 className="mt-7 font-serif text-4xl font-bold leading-tight sm:text-6xl">
              Discover your next
              <span className="block bg-gradient-to-r from-[#FDE68A] via-[#D4AF37] to-[#B48A1E] bg-clip-text text-transparent">
                strength standard.
              </span>
              <span className="mt-2 block font-sans text-xl font-semibold text-zinc-200 sm:text-2xl">
                Curated wellness. Confident commerce.
              </span>
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-8 text-zinc-300">
              Welcome to the Noble Terra collaboration with ResoFit and ResoFlex. Explore
              selected fitness, wellness and lifestyle products, discover coaching pathways,
              and follow a transparent route into a creator-commerce partnership.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="#shop" className="rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#A77B18] px-6 py-4 text-center text-sm font-bold text-black shadow-lg shadow-amber-950/30">
                Explore ResoFlex products
              </a>
              <a href={partnershipRequest()} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-[#D4AF37]/50 bg-black/40 px-6 py-4 text-center text-sm font-bold text-[#FDE68A]">
                Discuss the collaboration
              </a>
            </div>
            <div className="mt-10 grid max-w-xl grid-cols-3 gap-3">
              {[
                ["LIVE CATALOG", "Published products"],
                ["TRACKABLE", "Campaign traffic"],
                ["PARTNER LEDGER", "Verified commissions"],
              ].map(([value, label]) => (
                <div key={value} className="rounded-2xl border border-[#D4AF37]/20 bg-white/[.04] p-3 text-center">
                  <p className="text-xs font-extrabold text-[#FDE68A] sm:text-sm">{value}</p>
                  <p className="mt-1 text-[10px] leading-4 text-zinc-400">{label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mx-auto w-full max-w-sm">
            <div className="rounded-[2rem] bg-gradient-to-br from-[#FDE68A] via-[#D4AF37] to-[#6E531A] p-1.5 shadow-2xl shadow-amber-950/30">
              <div className="flex min-h-[25rem] flex-col items-center justify-between rounded-[1.7rem] bg-gradient-to-b from-[#272012] via-[#11100D] to-[#08090B] p-7 text-center">
                <div className="flex w-full justify-between text-[10px] font-bold uppercase tracking-widest text-[#FDE68A]">
                  <span>Noble Terra</span><span>ResoFit partner</span>
                </div>
                <div className="w-full rounded-3xl border border-[#D4AF37]/40 bg-black/35 p-7">
                  <div className="mx-auto mb-6 flex h-28 w-28 items-center justify-center rounded-full border-2 border-[#D4AF37]/70 bg-gradient-to-br from-[#4B3A16] to-[#090909] shadow-[0_0_28px_rgba(212,175,55,.22)]">
                    <span className="font-serif text-4xl font-bold text-[#FDE68A]">NT</span>
                  </div>
                  <p className="font-serif text-2xl font-bold text-white">Noble Terra</p>
                  <p className="mt-3 text-xs leading-6 text-zinc-300">A dedicated destination for ResoFlex discovery, wellness commerce and an approved creator partnership.</p>
                  <a href="#shop" className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#A77B18] px-5 py-4 text-sm font-extrabold text-black">
                    Browse the collection
                  </a>
                </div>
                <div className="w-full rounded-2xl border border-[#D4AF37]/30 bg-black/40 p-4">
                  <p className="text-xs font-bold text-[#FDE68A]">Partner activation</p>
                  <p className="mt-1 text-[10px] text-zinc-400">Referral identity and commission terms require approval</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="story" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-8 md:grid-cols-[.8fr_1.2fr] md:items-start">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.25em] text-[#D4AF37]">The collaboration</p>
            <h2 className="mt-3 font-serif text-3xl font-bold sm:text-4xl">A clear path from discovery to delivery.</h2>
          </div>
          <div className="space-y-4 text-sm leading-7 text-zinc-300">
            <p>Noble Terra introduces its audience to products and services published through ResoFit’s canonical catalogue. ResoFlex product pages carry current catalogue details into the existing secure storefront checkout.</p>
            <p>Campaign links identify Noble Terra traffic for reporting. This campaign tracking is not itself an approved affiliate identity and does not create a commission entitlement.</p>
            <p>Once the partner identity is verified and approved, ResoFit can associate the official referral code with qualifying customer purchases under the published commission rules.</p>
          </div>
        </div>
      </section>

      <section id="shop" className="border-y border-[#D4AF37]/15 bg-[#100E09]">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.25em] text-[#D4AF37]">Live ResoFit catalogue</p>
              <h2 className="mt-3 font-serif text-3xl font-bold sm:text-4xl">Noble Terra’s <span className="text-[#D4AF37]">ResoFlex edit</span></h2>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-zinc-400">Published products, current catalogue prices and available stock. Product selection and checkout remain on the ResoFit storefront.</p>
            </div>
            <a href={partnerHref("/")} className="rounded-full border border-[#D4AF37]/50 px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#FDE68A]">Open ResoFit store</a>
          </div>
          {recommendedProducts.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {recommendedProducts.map((product) => (
                <article key={product.handle} className="overflow-hidden rounded-3xl border border-[#D4AF37]/20 bg-white/[.04]">
                  <a href={partnerHref(`/products/${product.handle}`)} onClick={() => trackPartnerProductClick(product)} className="block">
                    <ProductImage src={product.image_src} title={product.title} category={product.product_type ?? "Wellness"} aspect="square" fit="contain" priority />
                  </a>
                  <div className="p-5">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-[#D4AF37]">{product.product_type || "ResoFlex"}</p>
                    <h3 className="mt-2 text-lg font-bold">{product.title}</h3>
                    <p className="mt-3 text-xl font-extrabold text-[#FDE68A]">{formatNgn(product.variant_price)}</p>
                    <p className="mt-1 text-[11px] text-zinc-500">{product.fulfillment_mode === "digital" ? "Digital delivery" : "Catalogue availability · checkout at ResoFit"}</p>
                    <a href={partnerHref(`/products/${product.handle}`)} onClick={() => trackPartnerProductClick(product)} className="mt-5 block rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#A77B18] px-4 py-3 text-center text-xs font-extrabold uppercase tracking-wider text-black">View product</a>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-[#D4AF37]/20 p-8 text-center text-sm text-zinc-400">
              The live product feed is temporarily unavailable. Visit the ResoFit store to browse the current published catalogue.
              <a href={partnerHref("/")} className="mt-4 inline-block text-[#FDE68A] underline">Open ResoFit store</a>
            </div>
          )}
        </div>
      </section>

      <section id="income" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="mb-9 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[.25em] text-[#D4AF37]">Partner income collaboration</p>
          <h2 className="mt-3 font-serif text-3xl font-bold sm:text-4xl">Transparent. Attributed. Verified.</h2>
          <p className="mt-4 text-sm leading-7 text-zinc-400">Affiliate income is earned only on eligible sales recorded against an approved partner identity. No earnings are guaranteed and no commission is payable for clicks alone.</p>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {[
            ["01 · Activate", "Verify the partner identity, accept the commercial terms and receive an official referral code."],
            ["02 · Refer", "Share tracked product and campaign links. A qualifying order must retain the approved referral attribution."],
            ["03 · Earn", "Commission is calculated after successful payment using the active product and partner rules, subject to refund, dispute and payout review."],
          ].map(([title, description]) => (
            <article key={title} className="rounded-3xl border border-[#D4AF37]/20 bg-white/[.035] p-6">
              <p className="text-xs font-bold tracking-widest text-[#FDE68A]">{title}</p>
              <p className="mt-4 text-sm leading-7 text-zinc-300">{description}</p>
            </article>
          ))}
        </div>
        <div className="mt-7 rounded-2xl border border-[#D4AF37]/30 bg-[#D4AF37]/[.06] p-5">
          <p className="text-sm font-semibold text-[#FDE68A]">Current activation status: awaiting partner verification</p>
          <p className="mt-2 text-xs leading-6 text-zinc-400">This page currently records Noble Terra campaign traffic for analytics. It does not yet assign an affiliate account, official referral code, commission balance or payout entitlement. Those activate only after the partner is verified and approved in the ResoFit affiliate programme.</p>
          <a href={partnershipRequest()} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#A77B18] px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-black">Request partner activation</a>
        </div>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 text-xs text-zinc-500 sm:px-6 md:flex-row md:items-center md:justify-between">
        <p>© {new Date().getFullYear()} ResoFit · Noble Terra collaboration</p>
        <div className="flex gap-5"><Link to="/privacy" className="hover:text-[#FDE68A]">Privacy</Link><Link to="/terms" className="hover:text-[#FDE68A]">Terms</Link><Link to="/" className="hover:text-[#FDE68A]">ResoFit home</Link></div>
      </footer>
    </main>
  );
}
