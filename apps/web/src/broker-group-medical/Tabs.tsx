import { hrefOf } from "../demo/route";
import { PageHead } from "../ui/templates";
import type { ReactNode } from "react";
import { say, type WordKey } from "./words";
import s from "./group-medical.module.css";

export const TABS = ["census", "add", "endorsements", "dates", "upload",
] as const;
export type Tab = (typeof TABS)[number];

const LABEL: Record<Tab, WordKey> = { census: "tab.census",
  add: "tab.add", endorsements: "tab.endorsements",
  dates: "tab.deadlines", upload: "tab.upload" };

export const hrefOfTab = (companyId: string, tab: Tab): string =>
  hrefOf("broker-group-medical", companyId, ...(tab === "census" ? []
    : [tab]));

/** The company's pages as one row of links: a real page each, so a
 * link or a reload keeps the place. */
export function Tabs(p: { companyId: string; tab: Tab }) {
  return (
    <nav className={s.tabs} aria-label={say("title")}>
      {TABS.map((t) => (
        <a key={t} href={hrefOfTab(p.companyId, t)} className={s.tab}
          {...(t === p.tab ? { "aria-current": "page" as const } : {})}>
          {say(LABEL[t])}</a>))}
    </nav>
  );
}

/** A page of forms: the head, the tab links, the body. */
export function FormPage(p: { title: string; lede: string;
  companyId: string; tab: Tab; children: ReactNode }) {
  return (
    <div className={s.stack}>
      <PageHead title={p.title} lede={p.lede}
        back={{ label: say("back"), href: "#/broker-group-medical" }} />
      <Tabs companyId={p.companyId} tab={p.tab} />
      {p.children}
    </div>
  );
}
