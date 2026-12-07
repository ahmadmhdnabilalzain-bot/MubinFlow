import { useId, useState } from "react";
import { LINE_WORD, type PayeeStatement } from "../broker-commission/model";
import { Money } from "../ui/Money";
import { splitHref, W } from "./words";
import s from "./broker-paycom.module.css";

/**
 * "Their split lines" on the commission card. The principal broker
 * opens the page of the person's split lines; every other seat that
 * sees the card (HR) reads the same lines here, read-only, so the link
 * never lands on a page the seat may not open.
 */
export function SplitLines(p: { slot: string; mayOpen: boolean;
  statement: PayeeStatement | undefined }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  if (p.mayOpen) return <a href={splitHref(p.slot)}>{W.lines}</a>;
  return (
    <>
      <button type="button" className={s.toggle} aria-expanded={open}
        aria-controls={id} onClick={() => setOpen(!open)}
        data-testid={`bpc-lines-${p.slot}`}>{W.lines}</button>
      {open && (
        <table id={id} className={s.lineTable}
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
        </table>)}
    </>);
}
