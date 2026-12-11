import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { AlertCircle, Mail, MessageCircle, Scale } from "lucide-react";
import { whatsappUrl } from "@/lib/ctas";
import { track } from "@/lib/tracking";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Public Notice & Customer Support — ResoFit" },
      { name: "description", content: "ResoFit public notice for failed orders, payment evidence, fulfillment enquiries and formal claims." },
      { property: "og:title", content: "Public Notice — ResoFit" },
      { property: "og:description", content: "Submit payment evidence, unresolved fulfillment enquiries or formal claims to Resonance Fitness." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://resofit.fit/contact" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://resofit.fit/contact" }],
  }),
  component: Contact,
});

function Contact() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-6 py-16 md:py-20">
        <p className="mb-4 text-xs uppercase tracking-[0.3em] text-gold">Resonance Fitness Gym & Spa</p>
        <h1 className="font-display text-4xl leading-tight md:text-6xl">Public Notice</h1>
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">To whom it may concern</p>

        <section id="public-notice" className="mt-9 rounded-3xl border border-gold/30 bg-white/[0.03] p-6 md:p-9">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-1 h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
            <div>
              <h2 className="font-display text-2xl md:text-3xl">Unfulfilled orders & payment enquiries</h2>
              <p className="mt-4 text-sm leading-7 text-muted-foreground">
                Anyone with evidence of an unsuccessful order, incomplete fulfillment or unresolved payment to Resonance Fitness, Union Bank account <strong className="text-foreground">0149****22</strong>, is requested to contact us promptly with a valid transaction receipt or statement for review.
              </p>
            </div>
          </div>

          <div className="mt-7 grid gap-4 md:grid-cols-2">
            <a href="https://wa.me/2348132255842" target="_blank" rel="noopener noreferrer" onClick={() => track("chatb2k_handoff", { channel: "whatsapp", cta_id: "public_notice_whatsapp" })} className="flex items-center gap-3 rounded-2xl border border-[#25D366]/30 bg-[#25D366]/[0.06] p-4 transition-colors hover:border-[#25D366]/70">
              <MessageCircle className="h-5 w-5 shrink-0 text-[#25D366]" aria-hidden="true" />
              <span><span className="block text-sm font-semibold text-foreground">WhatsApp</span><span className="text-sm text-muted-foreground">08132255842</span></span>
            </a>
            <a href="mailto:payment@resofit.fit" className="flex items-center gap-3 rounded-2xl border border-border/70 p-4 transition-colors hover:border-gold/60">
              <Mail className="h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
              <span><span className="block text-sm font-semibold text-foreground">Payment enquiries</span><span className="text-sm text-muted-foreground">payment@resofit.fit</span></span>
            </a>
            <a href="mailto:support@resofit.fit" className="flex items-center gap-3 rounded-2xl border border-border/70 p-4 transition-colors hover:border-gold/60">
              <Mail className="h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
              <span><span className="block text-sm font-semibold text-foreground">Order & customer support</span><span className="text-sm text-muted-foreground">support@resofit.fit</span></span>
            </a>
          </div>

          <div className="mt-7 border-t border-border/60 pt-6">
            <div className="flex items-start gap-3">
              <Scale className="mt-1 h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
              <div>
                <h2 className="text-base font-semibold text-foreground">Claims, damages & material information</h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">For claims, reported damages, complaints or other material information relevant to Resonance Fitness Gym & Spa, please write to:</p>
                <a href="mailto:legal@resofit.fit" className="mt-2 inline-block text-sm font-semibold text-gold underline underline-offset-4">legal@resofit.fit</a>
              </div>
            </div>
          </div>

          <p className="mt-7 text-xs leading-5 text-muted-foreground">Please include the transaction date, amount, order reference (if available) and supporting evidence. Submissions are subject to review and verification.</p>
          <a href="https://resofit.fit/terms" className="mt-5 inline-flex text-sm font-semibold text-gold underline underline-offset-4">Read ResoFit Terms & Conditions</a>
        </section>

        <section className="mt-10 border-t border-border/60 pt-8">
          <p className="text-xs uppercase tracking-[0.25em] text-gold">General enquiries</p>
          <h2 className="mt-2 font-display text-2xl">Need other assistance?</h2>
          <p className="mt-3 max-w-xl text-sm text-muted-foreground">For general questions about ResoFit services and your wellness journey, contact our team on WhatsApp.</p>
          <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" onClick={() => track("chatb2k_handoff", { channel: "whatsapp", cta_id: "contact_page_general_whatsapp" })} className="mt-5 inline-flex items-center gap-2 rounded-full border border-gold/50 px-5 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-gold/10">
            <MessageCircle className="h-4 w-4 text-gold" aria-hidden="true" /> Chat with ResoFit
          </a>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
