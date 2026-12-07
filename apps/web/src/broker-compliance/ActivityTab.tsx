import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { FilterList, StatusPill } from "../ui/templates";
import { useWords } from "./words";
import { activityRows, clientLabel } from "./rows";
import { useBrokerBook } from "./data";
import type { ActivityRow } from "./model";
import { ROW_TONE } from "./tones";

/** The broker's activity: consent answers, documents and audit lines. */
export function ActivityTab() {
  const { state } = useDemo();
  const say = useWords();
  const book = useBrokerBook();
  const rows = useMemo(() => activityRows(book, state.brokerConsentAdded,
    state.auditAdded), [book, state.brokerConsentAdded, state.auditAdded]);
  return (
    <FilterList<ActivityRow> title={say("activity.title")}
      lede={say("activity.lede")} meta={<span>{say("demo")}</span>}
      rows={rows} rowKey={(r) => r.id}
      searchText={(r) => `${clientLabel(book, r.clientId)} ${r.what} ${r.who}`}
      searchPlaceholder={say("activity.search")}
      columns={[
        { key: "at", label: say("col.when"),
          render: (r) => r.at.replace("T", " ") },
        { key: "what", label: say("col.what"), render: (r) => (
          <span>{r.what} <StatusPill tone={ROW_TONE[r.kind]}>
            {say(`kind.${r.kind}`)}</StatusPill></span>) },
        { key: "client", label: say("col.client"), render: (r) =>
          clientLabel(book, r.clientId) },
        { key: "who", label: say("col.by"), render: (r) => r.who },
      ]}
      empty={say("activity.empty")}
    />
  );
}
