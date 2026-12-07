import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { useMakerChecker } from "../demo/makerChecker";
import { useToast } from "../ui/Toast";
import { checkAll, RESOLUTION_WORD, type BrokerException,
  type ResolutionKind, type StatementCheck } from "./model";
import { maySign } from "./access";
import { brokerBook } from "./source";

/** What every page of the module reads: the book and the checks. */
export function useChecks() {
  const { state } = useDemo();
  const book = brokerBook();
  const checks = useMemo(() => checkAll(book, state.brokerComRes),
    [book, state.brokerComRes]);
  return { state, book, checks };
}

/** The steps a seat may take on a statement, each with its undo. */
export function useSteps() {
  const { state, dispatch } = useDemo();
  const mc = useMakerChecker();
  const toast = useToast();
  const stamp = { by: mc.makerId, role: state.role, on: mc.today };
  const signed = (c: StatementCheck): boolean =>
    state.brokerComSign[c.statement.id] !== undefined;
  const can = !state.readOnly;
  const resolve = (c: StatementCheck, e: BrokerException,
    kind: ResolutionKind): void => {
    dispatch({ type: "broker-com-resolve", statementId: c.statement.id,
      id: e.id, policyNo: e.policyNo, kind, stamp });
    toast.show(`${RESOLUTION_WORD[kind]}: ${e.policyNo}`, () => dispatch({
      type: "broker-com-unresolve", statementId: c.statement.id, id: e.id,
      policyNo: e.policyNo }));
  };
  const unresolve = (c: StatementCheck, e: BrokerException): void =>
    dispatch({ type: "broker-com-unresolve",
      statementId: c.statement.id, id: e.id, policyNo: e.policyNo });
  const sign = (c: StatementCheck): void => {
    dispatch({ type: "broker-com-sign", statementId: c.statement.id,
      stamp });
    toast.show("Signed off. Nothing was paid or sent: this is the Demo",
      () => dispatch({ type: "broker-com-unsign",
        statementId: c.statement.id }));
  };
  const unsign = (c: StatementCheck): void =>
    dispatch({ type: "broker-com-unsign", statementId: c.statement.id });
  const received = (c: StatementCheck): boolean =>
    state.brokerComRecv[c.statement.id] !== undefined;
  const receive = (c: StatementCheck): void => {
    dispatch({ type: "broker-com-receive", statementId: c.statement.id,
      stamp });
    toast.show("Marked as received. The journal is in the ledger. " +
      "Nothing was paid or sent: this is the Demo", () => dispatch({
      type: "broker-com-unreceive", statementId: c.statement.id }));
  };
  const unreceive = (c: StatementCheck): void =>
    dispatch({ type: "broker-com-unreceive", statementId: c.statement.id });
  return { can, canSign: can && maySign(state), signed, resolve,
    unresolve, sign, unsign, received, receive, unreceive };
}
