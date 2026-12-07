import { hrefOf } from "../demo/route";
import { Money } from "../ui/Money";
import { FilterList, StatusPill, type StatusTone }
  from "../ui/templates";
import b from "../ui/button.module.css";
import type { QuoteStatus } from "../quotebuilder";
import { allQuotes, headline, pastDay, type QuoteRow } from "./model";
import { useBq } from "./useBq";
import { DEMO_PANEL, STATUS_WORD } from "./words";
import s from "./bq.module.css";

const TONE: Record<QuoteStatus, StatusTone> = { draft: "neutral",
  issued: "warn", shared: "warn", accepted: "done", expired: "neutral",
  declined: "neutral" };

/** `#/broker/quotes`: every quotation, newest first. */
export function List() {
  const { bq, today, readOnly } = useBq();
  const rows = allQuotes(bq);
  const open = rows.filter((r) => r.q.status === "issued" ||
    r.q.status === "shared").length;
  const seg = (id: string, label: string,
    match: (r: QuoteRow) => boolean) => ({ id, label, match });
  return (
    <FilterList title="Quotations"
      lede={`${DEMO_PANEL} Compare insurers, pick up to three, and ` +
        `share one quotation with the client. ${open} waiting for ` +
        "the client."}
      rows={rows} rowKey={(r) => r.q.id}
      searchPlaceholder="Search by client or number"
      searchText={(r) => `${r.q.id} ${r.clientName} ${r.q.risk.line} ` +
        STATUS_WORD[r.q.status]}
      rowHref={(r) => hrefOf("broker", "quotes", r.q.id)}
      segments={[seg("open", "Waiting for the client", (r) =>
        r.q.status === "issued" || r.q.status === "shared"),
      seg("draft", "Drafts", (r) => r.q.status === "draft"),
      seg("done", "Accepted", (r) => r.q.status === "accepted")]}
      columns={[
        { key: "q", label: "Quotation", render: (r) => (
          <span className={s.cell}>{r.q.id}
            <small>Version {r.q.version}</small></span>) },
        { key: "c", label: "Client", render: (r) => r.clientName },
        { key: "l", label: "Line", render: (r) => r.q.risk.line === "motor"
          ? "Motor" : "Medical" },
        { key: "s", label: "Status", render: (r) => (
          <span className={s.cell}>
            <StatusPill tone={TONE[r.q.status]}>
              {STATUS_WORD[r.q.status]}</StatusPill>
            {pastDay(r.q, today) && <small>Past its valid-until day</small>}
          </span>) },
        { key: "v", label: "Valid until", render: (r) =>
          r.q.validUntil ?? "Not issued" },
        { key: "t", label: "Recommended total", end: true,
          render: (r) => {
            const h = headline(r.q);
            return h === null ? "No options yet"
              : <Money value={h.total} size="sm" />;
          } },
      ]}
      empty="No quotations yet. Start one from a client."
      actions={readOnly ? null : (
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("broker", "quotes", "new")}>New quotation</a>)} />
  );
}
