import { useId, useState } from "react";
import { LINE_WORD, type PayeeStatement } from "../broker-commission/model";
import { Money } from "../ui/Money";
import { splitHref, W } from "./words";
import s from "./broker-paycom.module.css";

/**
 * "Their split lines" on the commission card. The principal broker
 * opens the page of the person's split lines; every other seat that
 * sees the card (HR) reads the same lines here, read-only, so the link
 * never lands on a page the seat may not open. The toggle sits in the
 * row's links; the table is its own block under the row.
 */
export function useSplitLines(): { open: boolean; id: string;
  toggle: () => void } {
  const [open, setOpen] = useState(false);
  const id = useId();
  return { open, id, toggle: () => setOpen((v) => !v) };
}

export function SplitToggle(p: { slot: string; mayOpen: boolean;
  state: ReturnType<typeof useSplitLines> }) {
  if (p.mayOpen) return <a href={splitHref(p.slot)}>{W.lines}</a>;
  return (
    <button type="button" className={s.toggle} aria-expanded={p.state.open}
      aria-controls={p.state.id} onClick={p.state.toggle}
      data-testid={`bpc-lines-${p.slot}`}>{W.lines}</button>);
}

export function SplitTable(p: { slot: string; mayOpen: boolean;
  state: ReturnType<typeof useSplitLines>;
  statement: PayeeStatement | undefined }) {
  if (p.mayOpen || !p.state.open) return null;
  return (
    <table id={p.state.id} className={s.lineTable}
      data-testid={`bpc-lines-table-${p.slot}`}>
      <caption className={s.lineCaption}>{W.linesCaption}</caption>
      <thead><tr><th scope="col">{W.colPolicy}</th>
        <th scope="col">{W.colKind}</th>
        <th scope="col" className={s.num}>{W.colShare}</th></tr></thead>
      <tbody>
        {(p.statement?.lines ?? []).map((x, i) => (
          <tr key={`${x.policyNo}-${i}`}><td>{x.policyNo}</td>
            <td>{LINE_WORD[x.kind]}</td>
            <td className={s.num}>
              <Money value={x.share} size="sm" tween={false} /></td>
          </tr>))}
      </tbody>
    </table>);
}
