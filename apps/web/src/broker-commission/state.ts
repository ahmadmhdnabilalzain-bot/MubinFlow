import type { Resolution, ResolutionKind, Stamp } from "./model";

/**
 * Broker commission, what the back office decides (module
 * `broker-commission`): each exception on an insurer's statement is
 * resolved one step at a time, and a statement is signed off once none
 * is left open. Append-only like the rest of the store: every step
 * names who, their role and the demo's date, and every step has an
 * undo. Nothing is paid or sent from here: the messages to insurers
 * are drafts in the Demo.
 */
export interface BrokerComSlice {
  /** Exception id to how it was resolved. */
  brokerComRes: Record<string, Resolution>;
  /** Statement id to who signed it off. */
  brokerComSign: Record<string, Stamp>;
  /** Statement id to who marked its money as received. */
  brokerComRecv: Record<string, Stamp>;
}

export type BrokerComAction =
  | { type: "broker-com-resolve"; statementId: string; id: string;
    policyNo: string; kind: ResolutionKind; stamp: Stamp }
  | { type: "broker-com-unresolve"; statementId: string; id: string;
    policyNo: string }
  | { type: "broker-com-sign"; statementId: string; stamp: Stamp }
  | { type: "broker-com-unsign"; statementId: string }
  | { type: "broker-com-receive"; statementId: string; stamp: Stamp }
  | { type: "broker-com-unreceive"; statementId: string };

export const BROKER_COM_INITIAL: BrokerComSlice = { brokerComRes: {},
  brokerComSign: {}, brokerComRecv: {} };

export function reduceBrokerCom<S extends BrokerComSlice>(s: S,
  a: BrokerComAction): S {
  switch (a.type) {
    case "broker-com-resolve":
      return s.brokerComSign[a.statementId] !== undefined ? s
        : { ...s, brokerComRes: { ...s.brokerComRes,
          [a.id]: { ...a.stamp, kind: a.kind } } };
    case "broker-com-unresolve": {
      if (s.brokerComSign[a.statementId] !== undefined) return s;
      const { [a.id]: _gone, ...rest } = s.brokerComRes;
      return { ...s, brokerComRes: rest };
    }
    case "broker-com-sign":
      return s.brokerComSign[a.statementId] !== undefined ? s
        : { ...s, brokerComSign: { ...s.brokerComSign,
          [a.statementId]: a.stamp } };
    case "broker-com-unsign": {
      // Money already marked received keeps its sign-off.
      if (s.brokerComRecv[a.statementId] !== undefined) return s;
      const { [a.statementId]: _gone, ...rest } = s.brokerComSign;
      return { ...s, brokerComSign: rest };
    }
    case "broker-com-receive":
      // Only a signed-off statement can be marked received, once.
      return s.brokerComSign[a.statementId] === undefined ||
        s.brokerComRecv[a.statementId] !== undefined ? s
        : { ...s, brokerComRecv: { ...s.brokerComRecv,
          [a.statementId]: a.stamp } };
    case "broker-com-unreceive": {
      const { [a.statementId]: _gone, ...rest } = s.brokerComRecv;
      return { ...s, brokerComRecv: rest };
    }
  }
}
