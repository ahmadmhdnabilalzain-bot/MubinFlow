import { dayWords } from "../broker-links/text";
import { hrefOf } from "../demo/route";
import { useLocale } from "../i18n/LocaleProvider";
import { Money } from "../ui/Money";
import { FilterList, StatusPill, type StatusTone }
  from "../ui/templates";
import b from "../ui/button.module.css";
import type { QuoteStatus } from "../quotebuilder";
import { useBook } from "../broker-book/hook";
import { allQuotes, headline, pastDay, quoteInBook, type QuoteRow }
  from "./model";
import { useBq } from "./useBq";
import { DEMO_PANEL, STATUS_WORD, W } from "./words";
import s from "./bq.module.css";

const TONE: Record<QuoteStatus, StatusTone> = { draft: "neutral",
  issued: "warn", shared: "warn", accepted: "done", expired: "neutral",
  declined: "neutral" };

/** `#/broker/quotes`: every quotation, newest first. */
export function List() {
  const { bq, today, readOnly } = useBq();
  const { lang } = useLocale();
  const { book, staffing } = useBook();
  const rank = (r: QuoteRow): number => r.q.status === "issued" ||
    r.q.status === "shared" ? 0 : r.q.status === "draft" ? 1
      : r.q.status === "accepted" ? 2 : 3;
  // Those waiting for the client come first, then drafts, then the
  // accepted ones; newest first within each (the sort is stable).
  const rows = allQuotes(bq).filter((r) => quoteInBook(book, staffing, r))
    .sort((a, b) => rank(a) - rank(b));
  const waiting = (r: QuoteRow): boolean => r.q.status === "issued" ||
    r.q.status === "shared";
  // Open: not closed out. A draft, a waiting one and an accepted one
  // (the producer still places its cover) are open; expired and
  // declined are not.
  const isOpen = (r: QuoteRow): boolean => waiting(r) ||
    r.q.status === "draft" || r.q.status === "accepted";
  const nWaiting = rows.filter(waiting).length;
  const nOpen = rows.filter(isOpen).length;
  const seg = (id: string, label: string,
    match: (r: QuoteRow) => boolean) => ({ id, label, match });
  return (
    <FilterList title={W.quotations}
      lede={`${DEMO_PANEL} Compare insurers, pick up to three, and ` +
        `share one quotation with the client. ${nWaiting} waiting for ` +
        `the client. Showing open quotations (drafts, waiting and ` +
        `accepted): ${nOpen} of ${rows.length}. Choose "${W.allQuotes}" ` +
        "to see every one."}
      rows={rows} rowKey={(r) => r.q.id}
      searchPlaceholder="Search by client or number"
      searchText={(r) => `${r.q.id} ${r.clientName} ${r.q.risk.line} ` +
        STATUS_WORD[r.q.status]}
      rowHref={(r) => hrefOf("broker", "quotes", r.q.id)}
      segments={[seg("open", W.openQuotes, isOpen),
        seg("waiting", W.waiting, waiting),
        seg("draft", W.drafts, (r) => r.q.status === "draft"),
        seg("done", W.accepted, (r) => r.q.status === "accepted"),
        seg("all", W.allQuotes, () => true)]}
      columns={[
        { key: "q", label: W.client, render: (r) => (
          <span className={s.cell}>{r.clientName}
            <small>{r.q.id}, {W.version(r.q.version).toLowerCase()}
            </small></span>) },
        { key: "l", label: W.line, render: (r) => r.q.risk.line === "motor"
          ? "Motor" : "Medical" },
        { key: "s", label: W.status, render: (r) => (
          <span className={s.cell}>
            <StatusPill tone={TONE[r.q.status]}>
              {STATUS_WORD[r.q.status]}</StatusPill>
            {pastDay(r.q, today) && <small>{W.pastValidDay}</small>}
          </span>) },
        { key: "v", label: W.validUntil, render: (r) =>
          r.q.validUntil === null ? W.notIssued
            : dayWords(r.q.validUntil, lang) },
        { key: "t", label: W.recommendedTotal, end: true,
          render: (r) => {
            const h = headline(r.q);
            return h === null ? "No options yet"
              : <Money value={h.total} size="sm" />;
          } },
      ]}
      empty="No quotations yet. Start one from a client."
      actions={readOnly ? null : (
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("broker", "quotes", "new")}>{W.newQuotation}</a>)} />
  );
}
