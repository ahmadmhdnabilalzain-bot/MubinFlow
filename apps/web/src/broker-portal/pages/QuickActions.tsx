import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import { parseHash } from "../../demo/route";
import s from "../portal.module.css";
import { ACTIONS, QUICK_HEAD, QUICK_SOON } from "./quickWords";

/**
 * Home's quick actions: the six things a customer comes to do. A link
 * to a page this build does not have yet (the online quote journey,
 * the assistant) falls back to the nearest page, or shows "Coming
 * next" instead of a dead link, and turns into the link by itself once
 * the page exists. Words: quickWords.ts.
 */
const there = (hash: string): boolean => !parseHash(hash).unknown;

export function QuickActions() {
  return (
    <section aria-labelledby="pt-quick" className={s.stack}>
      <SectionHeader id="pt-quick" title={QUICK_HEAD} />
      <ul className={`${s.list} ${s.grid} ${s.grid3}`}>
        {ACTIONS.map((a) => {
          const href = there(a.href) ? a.href : a.fallback;
          return (
            <li key={a.id}>
              {href === undefined ? (
                <Card pad="md" informational>
                  <div className={s.item}>
                    <span className={s.title}>{a.title}</span>
                    <span className={s.sub}>{QUICK_SOON}</span>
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
