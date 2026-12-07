import { useMemo } from "react";
import { FilterList, StatusPill } from "../ui/templates";
import type { ClientDocument } from "@payroll/demo-data/broker/types";
import { useBrokerBook } from "./data";
import {
  docCounts, docFlag, daysLeft, EXPIRY_WINDOW_DAYS, type DocFlag,
} from "./model";
import { DOC_TONE } from "./tones";
import { DOC_WORD, DEMO_LINE, DOCUMENTS_LEDE, KIND_WORD } from "./words";
import { clientLabel } from "./rows";

/** The documents on file for each client (samples, metadata only). */
export function DocumentsTab() {
  const book = useBrokerBook();
  const today = book.today;
  const counts = useMemo(() => docCounts(book.documents, today),
    [book.documents, today]);
  const flagOf = (d: ClientDocument): DocFlag => docFlag(d, today);
  return (
    <FilterList<ClientDocument> title="Documents"
      lede={DOCUMENTS_LEDE}
      meta={<span>{DEMO_LINE} Counted against {today}. A document
        &quot;expires soon&quot; when it ends within{" "}
        {EXPIRY_WINDOW_DAYS} days.</span>}
      summary={[
        { label: "On file", value: counts.total },
        { label: "Expired", value: counts.expired },
        { label: "Expires soon", value: counts.expiring },
      ]}
      rows={[...book.documents]} rowKey={(d) => d.id}
      searchText={(d) => `${clientLabel(book, d.clientId)} ${d.title} ` +
        KIND_WORD[d.kind]}
      searchPlaceholder="Search documents"
      segments={[
        { id: "all", label: "All", match: () => true },
        { id: "expired", label: "Expired",
          match: (d) => flagOf(d) === "expired" },
        { id: "soon", label: "Expires soon",
          match: (d) => flagOf(d) === "expiring" },
      ]}
      columns={[
        { key: "client", label: "Client", render: (d) =>
          clientLabel(book, d.clientId) },
        { key: "doc", label: "Document", render: (d) => (
          <span>{KIND_WORD[d.kind]}<small> {d.title}</small></span>) },
        { key: "exp", label: "Expires", end: true, render: (d) => {
          const left = daysLeft(d, today);
          return left === null ? "-" : `${d.expiresOn} (${left} days)`;
        } },
        { key: "flag", label: "Status", render: (d) => (
          <StatusPill tone={DOC_TONE[flagOf(d)]}>
            {DOC_WORD[flagOf(d)]}</StatusPill>) },
      ]}
      empty="No documents on file."
    />
  );
}
