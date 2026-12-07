import type { ReactNode } from "react";
import s from "./PhoneLabel.module.css";

/** On phone widths a list row has no column headers, so each figure says
 * what it is ("Members" above 73). Wide screens keep the plain value
 * under its column header. */
export function PhoneLabel(p: { label: string; children: ReactNode }) {
  return (
    <span>
      <span className={s.tag}>{p.label}</span>
      {p.children}
    </span>
  );
}
