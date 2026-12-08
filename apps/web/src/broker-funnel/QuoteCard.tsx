import { formatAed, type Fils } from "@payroll/engine";
import b from "../ui/button.module.css";
import type { AddOnCode } from "../quotebuilder";
import type { Card } from "./price";
import { Tick } from "./Fields";
import { useSay } from "./words";
import s from "./funnel.module.css";

const aed = (f: Fils | bigint): string => formatAed(f as Fils);

/** The panel's own lines, in plain words (a code becomes its name). */
export function whyLines(lines: readonly string[],
  name: (c: string) => string): string[] {
  return lines.map((l) => l
    .replace(/^Add-on (\w+):/, (_m, c: string) => `${name(c)}:`)
    .replace(/Registered in ([a-z_]+)/, (_m, e: string) =>
      `Registered in ${e.split("_").map((w) => w.charAt(0).toUpperCase() +
        w.slice(1)).join(" ")}`));
}

/** One insurer's quote: price with VAT, excess, repair, what is
 * included, the optional extras (tick to add), why the price is what it
 * is, and the button that chooses it. */
export function QuoteCard(p: { card: Card; chosen: boolean;
  onTicks(next: readonly string[]): void; onChoose(): void }) {
  const say = useSay();
  const c = p.card;
  const r = c.rated;
  const label = (code: string): string => say(`addon.${code}` as never);
  const agencyAdd = r.addOns.find((a) => a.code === "agency_repair" &&
    a.selected);
  // Said plainly: repairs at the agency are in the price either because
  // the insurer includes them, or because the visitor asked for them.
  const repair = agencyAdd === undefined ? "q.repair.network"
    : agencyAdd.status === "included" ? "q.repair.agencyIncluded"
      : "q.repair.agency";
  const optional = r.addOns.filter((a) => a.status === "optional");
  const ticked = r.addOns.filter((a) => a.status === "optional" &&
    a.selected).map((a) => a.code as string);
  const toggle = (code: AddOnCode, on: boolean): void => p.onTicks(on
    ? [...ticked, code] : ticked.filter((x) => x !== code));
  const id = `q-${c.cover}-${c.insurerId}`;
  return (
    <li className={s["card"]} data-chosen={p.chosen} data-insurer=
      {c.insurerId}>
      <div className={s["cardHead"]}>
        <h3 className={s["insurer"]}>{c.insurerName}</h3>
        <span className={s["price"]} aria-label={say("q.price")}>
          {aed(r.total)}</span>
      </div>
      {c.badges.length > 0 && (
        <div className={s["badges"]}>
          {c.badges.map((x) => (
            <span key={x} className={s["badge"]}>{say(`badge.${x}`)}
            </span>))}
        </div>)}
      <ul className={s["facts"]}>
        <li>{say("q.excess", { amount: aed(r.excess) })}</li>
        {c.cover === "comprehensive" && (
          <li>{say(repair)}</li>)}
        <li><strong>{say("q.included")}:</strong> {c.included.length === 0
          ? say("q.none") : c.included.map(label).join(", ")}</li>
      </ul>
      {optional.length > 0 && (
        <div className={s["addons"]}>
          <strong>{say("q.optional")}</strong>
          {optional.map((a) => (
            <Tick key={a.code} name={`${id}-${a.code}`} checked={a.selected}
              label={`${label(a.code)}: ${say("q.add", {
                price: aed(a.listPrice) })}`}
              onChange={(v) => toggle(a.code, v)} />))}
          {ticked.length > 0 && (
            <span className={s["help"]}>{say("q.addOnTotal", {
              amount: aed(r.addOnsTotal) })}</span>)}
        </div>)}
      <details className={s["why"]}>
        <summary>{say("q.why")}</summary>
        <ul>{whyLines(r.why, label).map((l) => <li key={l}>{l}</li>)}</ul>
      </details>
      <div className={s["actions"]}>
        <button type="button" className={`${b["btn"]} ${b["primary"]}`}
          onClick={p.onChoose} aria-pressed={p.chosen}>
          {say(p.chosen ? "q.chosen" : "q.choose")} - {c.insurerName}
        </button>
      </div>
    </li>);
}
