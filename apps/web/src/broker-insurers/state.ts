import type { Role } from "../demo/state";
import type { Remittance } from "./model";

/**
 * Premium remittance steps taken in the demo (module `broker-insurers`):
 * the back office prepares a remittance, the principal broker releases
 * it. One slice, append only. A prepared remittance can be taken back
 * until it is released; a release can be taken back too (its journal is
 * then removed). Nothing is paid anywhere: the payment file is a Demo.
 */
export interface RemitStamp {
  by: string;
  role: Role;
  /** ISO day: the demo's today. */
  on: string;
}

export interface BkRemit {
  list: Remittance[];
}

export interface BkRemitSlice {
  bkRemit: BkRemit;
}

type Figures = Pick<Remittance, "lineIds" | "collected" | "commission" |
  "vat" | "net">;

export type BkRemitAction =
  | { type: "bkremit-prepare"; insurerId: string; month: string;
    figures: Figures; stamp: RemitStamp }
  | { type: "bkremit-release"; id: string; stamp: RemitStamp }
  | { type: "bkremit-unprepare"; id: string }
  | { type: "bkremit-unrelease"; id: string };

export const BKREMIT_INITIAL: BkRemitSlice = { bkRemit: { list: [] } };

export function reduceBkRemit<S extends BkRemitSlice>(s: S,
  a: BkRemitAction): S {
  const list = s.bkRemit.list;
  const put = (next: Remittance[]): S => ({ ...s,
    bkRemit: { list: next } });
  switch (a.type) {
    case "bkremit-prepare": {
      const used = new Set(list.filter((r) => r.insurerId === a.insurerId)
        .flatMap((r) => r.lineIds));
      if (a.figures.lineIds.length === 0 ||
        a.figures.lineIds.some((id) => used.has(id))) return s;
      const n = list.length + 1;
      return put([...list, { id: `rm-${String(n).padStart(3, "0")}`,
        no: `REM-${String(n).padStart(3, "0")}`, insurerId: a.insurerId,
        month: a.month, ...a.figures, preparedBy: a.stamp.by,
        preparedOn: a.stamp.on, releasedBy: null, releasedOn: null }]);
    }
    case "bkremit-release":
      return put(list.map((r) => r.id === a.id && r.releasedBy === null
        ? { ...r, releasedBy: a.stamp.by, releasedOn: a.stamp.on } : r));
    case "bkremit-unprepare":
      return put(list.filter((r) => r.id !== a.id ||
        r.releasedBy !== null));
    case "bkremit-unrelease":
      return put(list.map((r) => r.id === a.id
        ? { ...r, releasedBy: null, releasedOn: null } : r));
  }
}
