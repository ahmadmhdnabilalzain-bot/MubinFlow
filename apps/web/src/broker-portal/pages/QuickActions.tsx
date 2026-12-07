import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import { parseHash } from "../../demo/route";
import s from "../portal.module.css";
import { openAssistant } from "../askOpen";
import { ACTIONS, QUICK_HEAD } from "./quickWords";

/**
 * Home's quick actions: the six things a customer comes to do. A link
 * to a page this build does not have yet (the online quote journey)
 * falls back to the nearest page, and turns into the link by itself
 * once the page exists. "Ask the assistant" opens the floating
 * assistant in place. Words: quickWords.ts.
 */
const there = (hash: string): boolean => !parseHash(hash).unknown;

export function QuickActions() {
  return (
    <section aria-labelledby="pt-quick" className={s.stack}>
      <SectionHeader id="pt-quick" title={QUICK_HEAD} />
      <ul className={`${s.list} ${s.grid} ${s.grid3}`}>
        {ACTIONS.map((a) => (
          <li key={a.id}>
            <Card href={there(a.href) ? a.href : a.fallback ?? a.href}
              pad="md" onClick={a.opensAssistant === true
                ? () => openAssistant() : undefined}>
              <div className={s.item}>
                <span className={s.title}>{a.title}</span>
                <span className={s.sub}>{a.line}</span>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}
