import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { FilterList, StatusPill } from "../ui/templates";
import { ACTIVITY_LEDE, DEMO_LINE } from "./words";
import { activityRows, clientLabel } from "./rows";
import { useBrokerBook } from "./data";
import type { ActivityRow } from "./model";
import { ROW_TONE } from "./tones";

/** The broker's activity: consent answers, documents and audit lines. */
export function ActivityTab() {
  const { state } = useDemo();
  const book = useBrokerBook();
  const rows = useMemo(() => activityRows(book, state.brokerConsentAdded,
    state.auditAdded), [book, state.brokerConsentAdded, state.auditAdded]);
  return (
    <FilterList<ActivityRow> title="Activity" lede={ACTIVITY_LEDE}
      meta={<span>{DEMO_LINE}</span>}
      rows={rows} rowKey={(r) => r.id}
      searchText={(r) => `${clientLabel(book, r.clientId)} ${r.what} ${r.who}`}
      searchPlaceholder="Search the activity"
      columns={[
        { key: "at", label: "When", render: (r) => r.at.replace("T", " ") },
        { key: "what", label: "What", render: (r) => (
          <span>{r.what} <StatusPill tone={ROW_TONE[r.kind]}>
            {r.kind === "consent" ? "Consent" : r.kind === "document"
              ? "Document" : "Audit"}</StatusPill></span>) },
        { key: "client", label: "Client", render: (r) =>
          clientLabel(book, r.clientId) },
        { key: "who", label: "By", render: (r) => r.who },
      ]}
      empty="Nothing has been recorded for broker records yet."
    />
  );
}
