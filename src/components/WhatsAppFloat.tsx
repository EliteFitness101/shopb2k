import { useEffect, useRef, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";
import { trackEvent } from "@/lib/revenueOS";
import { track } from "@/lib/tracking";

const WHATSAPP_NUMBER = "2348132255842";
const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
  "Hi ResoFit, I'd like help choosing the right wellness product, service or bundle for my goals and budget.",
)}`;

export function WhatsAppFloat() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const lastScrollY = useRef(0);
  const [hidden, setHidden] = useState(false);
  const [compact, setCompact] = useState(false);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [formFocused, setFormFocused] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const onOverlay = (event: Event) => {
      const detail = (event as CustomEvent<{ open?: boolean }>).detail;
      setOverlayOpen(detail?.open === true);
    };
    window.addEventListener("resofit:overlay-state", onOverlay);
    return () => window.removeEventListener("resofit:overlay-state", onOverlay);
  }, []);

  useEffect(() => {
    lastScrollY.current = window.scrollY;
    const onScroll = () => {
      const currentY = window.scrollY;
      const movingDown = currentY > lastScrollY.current;
      setCompact(currentY > 160);
      if (movingDown && currentY > 180) setHidden(true);
      else if (!movingDown || currentY <= 180) setHidden(false);
      lastScrollY.current = currentY;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const updateKeyboard = () => setKeyboardOpen(Boolean(window.visualViewport && window.visualViewport.height < window.innerHeight * 0.78));
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target;
      setFormFocused(target instanceof HTMLElement && target.matches("input,textarea,select,[contenteditable='true']"));
    };
    const onFocusOut = () => window.setTimeout(() => {
      const target = document.activeElement;
      setFormFocused(target instanceof HTMLElement && target.matches("input,textarea,select,[contenteditable='true']"));
    }, 0);
    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", updateKeyboard);
    window.addEventListener("focusin", onFocusIn);
    window.addEventListener("focusout", onFocusOut);
    updateKeyboard();
    return () => {
      viewport?.removeEventListener("resize", updateKeyboard);
      window.removeEventListener("focusin", onFocusIn);
      window.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  const checkoutContext = pathname.includes("/checkout") || pathname.includes("/payment") || pathname === "/cart";
  if (overlayOpen || formFocused || keyboardOpen || checkoutContext) return null;

  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => { trackEvent("whatsapp_click"); track("chatb2k_handoff", { channel: "whatsapp", cta_id: "whatsapp_float" }); }}
      aria-label="Chat with ResoFit on WhatsApp"
      className={`fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-40 inline-flex min-h-12 items-center gap-2 rounded-full border border-white/15 bg-[#25D366] text-sm font-semibold text-black shadow-[0_10px_35px_rgba(37,211,102,0.28)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366] ${compact ? "px-3" : "px-4"} ${hidden ? "pointer-events-none translate-y-[150%] opacity-0" : "translate-y-0 opacity-100"}`}
    >
      <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span className={compact ? "sr-only" : "hidden sm:inline"}>Chat on WhatsApp</span>
      <span className={compact ? "text-xs sm:hidden" : "sm:hidden"}>WhatsApp</span>
    </a>
  );
}
