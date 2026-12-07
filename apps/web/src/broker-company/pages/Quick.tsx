import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import { parseHash } from "../../demo/route";
import s from "../company.module.css";
import { QUICK_ACTIONS, QUICK_HEAD, QUICK_SOON } from "./quickWords";

/** The company overview's quick actions: the jobs a company contact
 * comes to do. A page this build lacks reads "Coming next", not a dead
 * link, and becomes the link once the page exists. */
const there = (hash: string): boolean => !parseHash(hash).unknown;

export function Quick() {
  return (
    <section aria-labelledby="co-quick" className={s["stack"]}>
      <SectionHeader id="co-quick" title={QUICK_HEAD} />
      <ul className={s["list"]}>
        {QUICK_ACTIONS.map((a) => (
          <li key={a.id}>
            {there(a.href) ? (
              <Card href={a.href} pad="md">
                <div className={s["item"]}>
                  <span className={s["name"]}>{a.title}</span>
                  <span className={s["sub"]}>{a.line}</span>
                </div>
              </Card>
            ) : (
              <Card pad="md" informational>
                <div className={s["item"]}>
                  <span className={s["name"]}>{a.title}</span>
                  <span className={s["sub"]}>{QUICK_SOON}</span>
                </div>
              </Card>
            )}
          </li>))}
      </ul>
    </section>);
}
