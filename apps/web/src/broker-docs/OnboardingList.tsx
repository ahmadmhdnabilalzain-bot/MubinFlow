import { useDemo } from "../demo/state";
import { FilterList } from "../ui/templates";
import { checklistOf, onboardingClients } from "./onboarding";
import { useBrokerBook } from "./useBrokerBook";
import { DEMO_SENDER_STATEMENT } from "./port";
import { KIND_WORD, ONBOARD_COL, ONBOARD_TITLE, SENT_WORD,
  WHY_MISSING } from "./words";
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
      <FilterList title={ONBOARD_TITLE}
        lede={`${DEMO_SENDER_STATEMENT} ${WHY_MISSING}`}
        rows={rows} rowKey={(r) => r.client.id} summary={[]}
        searchText={(r) => r.client.name}
        rowHref={(r) => `#/broker-docs/onboarding/${r.client.id}`}
        columns={[
          { key: "n", label: ONBOARD_COL.client, render: (r) => (
            <span className={s.cell}>{r.client.name}
              <small>{KIND_WORD[r.client.kind]}</small></span>) },
          { key: "i", label: ONBOARD_COL.intake, render: (r) =>
            r.list.intakeSent ? SENT_WORD.yes : SENT_WORD.no },
          { key: "w", label: ONBOARD_COL.welcome, render: (r) =>
            r.list.welcomeSent ? SENT_WORD.yes : SENT_WORD.no },
          { key: "m", label: ONBOARD_COL.missing, end: true, render: (r) =>
            `${r.list.missing.length}` },
        ]}
        empty="No client is at binding yet." />
    </div>
  );
}
