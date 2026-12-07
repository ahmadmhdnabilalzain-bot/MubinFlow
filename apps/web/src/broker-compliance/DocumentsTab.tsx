import { useMemo } from "react";
import { FilterList, StatusPill } from "../ui/templates";
import type { ClientDocument } from "./source";
import { useBrokerBook } from "./data";
import {
  docCounts, docFlag, daysLeft, EXPIRY_WINDOW_DAYS, type DocFlag,
} from "./model";
import { DOC_TONE } from "./tones";
import { DOC_WORD, KIND_WORD, useWords } from "./words";
import { clientLabel } from "./rows";

/** The documents on file for each client (samples, metadata only). */
export function DocumentsTab() {
  const say = useWords();
  const book = useBrokerBook();
  const today = book.today;
  const counts = useMemo(() => docCounts(book.documents, today),
    [book.documents, today]);
  const flagOf = (d: ClientDocument): DocFlag => docFlag(d, today);
  return (
    <FilterList<ClientDocument> title={say("docs.title")}
      lede={say("docs.lede")}
      meta={<span>{say("demo")} {say("docs.counted", { today,
        days: EXPIRY_WINDOW_DAYS })}</span>}
      summary={[
        { label: say("docs.onFile"), value: counts.total },
        { label: say("docs.expired"), value: counts.expired },
        { label: say("docs.soon"), value: counts.expiring },
      ]}
      rows={[...book.documents]} rowKey={(d) => d.id}
      searchText={(d) => `${clientLabel(book, d.clientId)} ${d.title} ` +
        KIND_WORD[d.kind]}
      searchPlaceholder={say("docs.search")}
      segments={[
        { id: "all", label: say("docs.all"), match: () => true },
        { id: "expired", label: say("docs.expired"),
          match: (d) => flagOf(d) === "expired" },
        { id: "soon", label: say("docs.soon"),
          match: (d) => flagOf(d) === "expiring" },
      ]}
      columns={[
        { key: "client", label: say("col.client"), render: (d) =>
          clientLabel(book, d.clientId) },
        { key: "doc", label: say("docs.document"), render: (d) => (
          <span>{KIND_WORD[d.kind]}<small> {d.title}</small></span>) },
        { key: "exp", label: say("docs.expires"), end: true, render: (d) => {
          const left = daysLeft(d, today);
          return left === null ? "-" : say(left === 1 ? "docs.left.one"
            : "docs.left", { date: d.expiresOn ?? "", n: left });
        } },
        { key: "flag", label: say("docs.status"), render: (d) => (
          <StatusPill tone={DOC_TONE[flagOf(d)]}>
            {DOC_WORD[flagOf(d)]}</StatusPill>) },
      ]}
      empty={say("docs.empty")}
    />
  );
}
