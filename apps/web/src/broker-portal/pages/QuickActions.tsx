import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import { parseHash } from "../../demo/route";
import { portalHref } from "../routes";
import s from "../portal.module.css";

/**
 * Home's quick actions: the six things a customer comes to do. Words
 * are English (Arabic is parked for the broker edition). A link to a
 * page this build does not have yet (the online quote journey, the
 * assistant) shows "Coming next" instead of a dead link, and turns
 * into the link by itself once the page exists.
 */
const NEW_QUOTE = "#/get-quote/motor";
const ASSISTANT = "#/assistant";

interface Action { id: string; title: string; line: string;
  href: string; fallback?: string }

const ACTIONS: readonly Action[] = [
  { id: "claim", title: "Start a claim",
    line: "Tell us what happened, we take it from there.",
    href: portalHref("claims") },
  { id: "pay", title: "Pay", line: "Card, wallet or instalments (demo).",
    href: portalHref("payments") },
  { id: "quote", title: "Get a new quote",
    line: "Compare options for another car or person.",
    href: NEW_QUOTE, fallback: portalHref("quotes") },
  { id: "network", title: "Find a hospital or garage",
    line: "The networks your cover uses.", href: portalHref("network") },
  { id: "docs", title: "Documents", line: "Your cards and certificates.",
    href: portalHref("documents") },
  { id: "assistant", title: "Ask the assistant",
    line: "Questions about your cover.", href: ASSISTANT },
];

const there = (hash: string): boolean => !parseHash(hash).unknown;

export function QuickActions() {
  return (
    <section aria-labelledby="pt-quick" className={s.stack}>
      <SectionHeader id="pt-quick" title="Quick actions" />
      <ul className={`${s.list} ${s.grid} ${s.grid3}`}>
        {ACTIONS.map((a) => {
          const href = there(a.href) ? a.href : a.fallback;
          return (
            <li key={a.id}>
              {href === undefined ? (
                <Card pad="md" informational>
                  <div className={s.item}>
                    <span className={s.title}>{a.title}</span>
                    <span className={s.sub}>Coming next</span>
                  </div>
                </Card>
              ) : (
                <Card href={href} pad="md">
                  <div className={s.item}>
                    <span className={s.title}>{a.title}</span>
                    <span className={s.sub}>{a.line}</span>
                  </div>
                </Card>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
