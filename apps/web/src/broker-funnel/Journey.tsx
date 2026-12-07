import { useMemo } from "react";
import { knownLinks } from "./health/lead.crm";
import { useDemo } from "../demo/state";
import { HealthJourney } from "./health/HealthJourney";
import { say } from "./health/words";
import {
  linkOfToken, QUOTE_LINES, type QuoteLine, type QuoteLink,
} from "./link";
import s from "./health/health.module.css";

/**
 * `#/get-quote/<line|token>`: the public quote journey. This is the
 * smallest switch (health only); the shell with every line is PF1's and
 * replaces it. An open link names a line; a personal link names a lead.
 */
export function Journey(p: { rest: string[] }) {
  const { state } = useDemo();
  const key = p.rest[0] ?? "";
  const open = (QUOTE_LINES as readonly string[]).includes(key)
    ? key as QuoteLine : null;
  const known = useMemo<QuoteLink[]>(() => open !== null ? []
    : knownLinks(state), [open, state.crm]); // eslint-disable-line
  const link = open !== null ? null : linkOfToken(key, known);
  const line = open ?? link?.line ?? null;
  if (line === null) {
    return (
      <div className={s["page"]}><div className={s["wrap"]}>
        <h1 className={s["title"]}>{say("link.unknown")}</h1>
        <p className={s["lede"]}>{say("link.unknownText")}</p>
      </div></div>);
  }
  if (line !== "health") {
    return (
      <div className={s["page"]}><div className={s["wrap"]}>
        <h1 className={s["title"]}>{say("soon.title")}</h1>
        <p className={s["lede"]}>{say("soon.text")}</p>
      </div></div>);
  }
  return <HealthJourney link={link} />;
}
