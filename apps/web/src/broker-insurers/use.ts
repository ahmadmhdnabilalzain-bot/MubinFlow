import { useMemo } from "react";
import { useBooks } from "../broker-premiums/hooks";
import { useDemo } from "../demo/state";
import { useMakerChecker } from "../demo/makerChecker";
import { useToast } from "../ui/Toast";
import { releaseRule } from "./access";
import { accountsOf, openLinesOf, remitLines, remittanceFrom,
  type InsurerAccount, type Remittance, type RemitLine } from "./model";

/** What every page reads: the lines, the accounts, the remittances. */
export function useRemit(): { lines: readonly RemitLine[];
  accounts: InsurerAccount[]; list: readonly Remittance[] } {
  const { state } = useDemo();
  const books = useBooks();
  const lines = useMemo(() => remitLines(books), [books]);
  const list = state.bkRemit.list;
  const accounts = useMemo(() => accountsOf(lines, list), [lines, list]);
  return { lines, accounts, list };
}

/** The steps a seat may take on remittances, each with its undo. */
export function useRemitSteps() {
  const { state, dispatch } = useDemo();
  const mc = useMakerChecker();
  const toast = useToast();
  const stamp = { by: mc.makerId, role: state.role, on: mc.today };
  const prepare = (lines: readonly RemitLine[], insurerId: string,
    month: string): void => {
    dispatch({ type: "bkremit-prepare", insurerId, month,
      figures: remittanceFrom(lines), stamp });
    toast.show("Remittance prepared. It waits for the principal broker. " +
      "Nothing was paid: this is the Demo");
  };
  const release = (r: Remittance): void => {
    dispatch({ type: "bkremit-release", id: r.id, stamp });
    toast.show("Released. The journal is in the ledger. Nothing was paid:" +
      " this is the Demo", () => dispatch({ type: "bkremit-unrelease",
      id: r.id }));
  };
  const rule = (r: Remittance) => releaseRule(state, mc.makerId,
    r.preparedBy, r.releasedBy !== null);
  return { can: !state.readOnly, prepare, release, rule,
    unprepare: (r: Remittance) => dispatch({ type: "bkremit-unprepare",
      id: r.id }),
    unrelease: (r: Remittance) => dispatch({ type: "bkremit-unrelease",
      id: r.id }),
    openLines: openLinesOf };
}
