import type { Fils } from "@payroll/engine";
import { Money } from "../../ui/Money";
import { say } from "./words";
import s from "./health.module.css";

/** One member's share of the premium before VAT, whole fils. */
export interface MemberLine { key: string; name: string; fils: Fils }

/**
 * The premium before VAT, member by member: the lines the review and
 * the receipt show above the three totals, so they add up to "Premium
 * before VAT" (maternity loading and the emirate factor are already in
 * each member's line; "Why this price" shows the steps).
 */
export function MemberLines(p: { lines: readonly MemberLine[] }) {
  return (
    <ul className={s["lines"]} aria-label={say("pay.memberLines")}
      data-member-lines>
      {p.lines.map((m) => (
        <li key={m.key}><span>{m.name}</span>
          <Money value={m.fils} size="md" /></li>))}
    </ul>);
}
