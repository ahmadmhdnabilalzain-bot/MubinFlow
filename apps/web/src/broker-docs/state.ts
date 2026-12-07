import type { Channel, IsoDate } from "@payroll/demo-data/broker/types";
import type { Role } from "../demo/state";
import type { Mark } from "../docread/types";
import type { ScanKind } from "./sample";

/**
 * The broker's document store and onboarding log (session W4). One
 * slice in the demo store, append-only like the other slices: a
 * confirmed reading is filed with who (their role) and the demo's date,
 * and an undo marks it undone (the line stays). The onboarding log
 * records each simulated send; nothing is sent to anyone.
 */
export interface FiledField {
  key: string;
  label: string;
  value: string;
  mark: Mark;
  /** True when the handler changed the reader's value. */
  corrected: boolean;
}

export interface FiledReading {
  id: number;
  kind: ScanKind;
  clientId: string;
  vehicleId: string | null;
  fields: FiledField[];
  role: Role;
  on: IsoDate;
  undone: boolean;
}

export type OnboardStep = "intake" | "welcome" | "document";

export interface OnboardEntry {
  id: number;
  clientId: string;
  step: OnboardStep;
  /** The paper asked for, for a "document" step. */
  docKind: ScanKind | null;
  vehicleId: string | null;
  channel: Channel;
  /** The simulated receipt the send returned. */
  ref: string;
  role: Role;
  on: IsoDate;
}

export interface BrokerDocsSlice {
  brokerFiled: FiledReading[];
  brokerNextFiled: number;
  brokerOnboard: OnboardEntry[];
  brokerNextOnboard: number;
}

export type BrokerDocsAction =
  | { type: "broker-docs-file";
    reading: Omit<FiledReading, "id" | "undone"> }
  | { type: "broker-docs-file-undo"; id: number }
  | { type: "broker-docs-onboard";
    entry: Omit<OnboardEntry, "id"> };

export const BROKER_DOCS_INITIAL: BrokerDocsSlice = { brokerFiled: [],
  brokerNextFiled: 1, brokerOnboard: [], brokerNextOnboard: 1 };

export function reduceBrokerDocs<S extends BrokerDocsSlice>(s: S,
  a: BrokerDocsAction): S {
  if (a.type === "broker-docs-file") {
    return { ...s, brokerNextFiled: s.brokerNextFiled + 1,
      brokerFiled: [{ ...a.reading, id: s.brokerNextFiled, undone: false },
        ...s.brokerFiled] };
  }
  if (a.type === "broker-docs-file-undo") {
    return { ...s, brokerFiled: s.brokerFiled.map((r) =>
      r.id === a.id ? { ...r, undone: true } : r) };
  }
  return { ...s, brokerNextOnboard: s.brokerNextOnboard + 1,
    brokerOnboard: [{ ...a.entry, id: s.brokerNextOnboard },
      ...s.brokerOnboard] };
}
