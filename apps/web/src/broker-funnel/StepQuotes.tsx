import { useState } from "react";
import b from "../ui/button.module.css";
import type { Card } from "./price";
import { COVERS } from "./price";
import { QuoteCard } from "./QuoteCard";
import type { CoverKind, Journey } from "./types";
import { useSay } from "./words";
import s from "./funnel.module.css";

/** Step three: instant quotes, one card per Demo panel insurer, on two
 * tabs (comprehensive, third party), cheapest first. */
export function StepQuotes(p: { j: Journey;
  cardsOf(cover: CoverKind): Card[];
  onTicks(cover: CoverKind, insurerId: string, next: readonly string[])
    : void;
  onChoose(c: Card): void; onBack(): void }) {
  const say = useSay();
  const [cover, setCover] = useState<CoverKind>(
    p.j.choice?.cover ?? "comprehensive");
  const list = p.cardsOf(cover);
  return (
    <section className={s["form"]}>
      <h1 className={s["title"]}>{say("quotes.title")}</h1>
      <p className={s["lede"]}>{say("quotes.lede", { n: list.length })}</p>
      <div className={s["tabs"]} role="group" aria-label={say(
        "quotes.title")}>
        {COVERS.map((c) => (
          <button key={c} type="button" aria-pressed={cover === c}
            className={`${b["btn"]} ${cover === c ? b["primary"]
              : b["secondary"]}`} onClick={() => setCover(c)}>
            {say(`tab.${c}`)}</button>))}
      </div>
      {list.length === 0 ? <p role="status">{say("quotes.none")}</p> : (
        <ul className={s["cards"]}>
          {list.map((c) => (
            <QuoteCard key={c.insurerId} card={c}
              chosen={p.j.choice?.insurerId === c.insurerId &&
                p.j.choice.cover === cover}
              onTicks={(t) => p.onTicks(cover, c.insurerId, t)}
              onChoose={() => p.onChoose(c)} />))}
        </ul>)}
      <p className={s["demo"]}>{say("demo.panel")}</p>
      <div className={s["actions"]}>
        <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
          onClick={p.onBack}>{say("back")}</button>
      </div>
    </section>);
}
