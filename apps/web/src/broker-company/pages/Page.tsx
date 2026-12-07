import type { ReactNode } from "react";
import cs from "../../broker-client/client.module.css";
import s from "../company.module.css";

/** A company page: the head, then the body in one column. */
export function CompanyPage(p: { title: string; lede?: string;
  children: ReactNode }) {
  return (
    <>
      <h1 className={cs["title"]}>{p.title}</h1>
      {p.lede !== undefined && <p className={cs["lede"]}>{p.lede}</p>}
      <div className={s["stack"]}>{p.children}</div>
    </>);
}

export function Figure(p: { label: string; value: number | string }) {
  return (
    <div className={s["figure"]}><dt>{p.label}</dt>
      <dd>{p.value}</dd></div>);
}
