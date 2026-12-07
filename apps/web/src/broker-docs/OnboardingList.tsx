import { useDemo } from "../demo/state";
import { FilterList } from "../ui/templates";
import { checklistOf, onboardingClients } from "./onboarding";
import { useBrokerBook } from "./useBrokerBook";
import { DEMO_SENDER_STATEMENT } from "./port";
import { WHY_MISSING } from "./words";
import s from "./broker-docs.module.css";

/**
 * `#/broker-docs/onboarding`: every client whose opportunity has reached
 * binding or issued, with how far the checklist has got. A row opens the
 * client's checklist.
 */
export function OnboardingList() {
  const book = useBrokerBook();
  const { state } = useDemo();
  const rows = onboardingClients(book).map((c) => ({ client: c,
    list: checklistOf(book, state.brokerFiled, state.brokerOnboard, c.id,
      book.today) }));
  return (
    <div className={s.page}>
      <FilterList title="New client onboarding"
        lede={`${DEMO_SENDER_STATEMENT} ${WHY_MISSING}`}
        rows={rows} rowKey={(r) => r.client.id} summary={[]}
        searchText={(r) => r.client.name}
        rowHref={(r) => `#/broker-docs/onboarding/${r.client.id}`}
        columns={[
          { key: "n", label: "Client", render: (r) => (
            <span className={s.cell}>{r.client.name}
              <small>{r.client.kind === "company" ? "Company"
                : "Individual"}</small></span>) },
          { key: "i", label: "Intake sent", render: (r) =>
            r.list.intakeSent ? "Sent" : "Not yet" },
          { key: "w", label: "Welcome pack", render: (r) =>
            r.list.welcomeSent ? "Sent" : "Not yet" },
          { key: "m", label: "Still missing", end: true, render: (r) =>
            `${r.list.missing.length}` },
        ]}
        empty="No client is at binding yet." />
    </div>
  );
}
