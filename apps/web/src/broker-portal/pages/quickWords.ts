import { portalHref } from "../routes";

/**
 * The words and targets of Home's quick actions (QuickActions.tsx).
 * English only: Arabic is parked for the broker edition.
 */
export const NEW_QUOTE = "#/get-quote/motor";
/** The assistant opens in place (the floating Ask), so its tile stays
 * on Home and a press opens the panel (askOpen.ts). */
export const ASSISTANT_HREF = "#/client";
/** The network is a section of My cover (MyCover.tsx); the word after
 * the cover scrolls it into view. */
export const NETWORK_HREF = "#/client/cover/network";

export const QUICK_HEAD = "Quick actions";

export interface Action { id: string; title: string; line: string;
  href: string; fallback?: string; opensAssistant?: true }

export const ACTIONS: readonly Action[] = [
  { id: "claim", title: "Start a claim",
    line: "Tell us what happened, we take it from there.",
    href: portalHref("claims") },
  { id: "pay", title: "Pay", line: "Card, wallet or instalments (demo).",
    href: portalHref("payments") },
  { id: "quote", title: "Get a new quote",
    line: "Compare options for another car or person.",
    href: NEW_QUOTE, fallback: portalHref("quotes") },
  { id: "home", title: "Get a home quote",
    line: "Cover your home and what is in it.",
    href: "#/get-quote/home", fallback: portalHref("quotes") },
  { id: "network", title: "Find a hospital or garage",
    line: "The networks your cover uses.", href: NETWORK_HREF },
  { id: "docs", title: "Documents", line: "Your cards and certificates.",
    href: portalHref("documents") },
  { id: "assistant", title: "Ask the assistant",
    line: "Questions about your cover.", href: ASSISTANT_HREF,
    opensAssistant: true },
];
