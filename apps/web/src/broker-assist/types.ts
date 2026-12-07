import type { Fils } from "@payroll/engine";
import type { Role } from "../demo/state";
import type { ClientScope } from "../broker-portal/scope";
import type { BrokerBook, Emirate, Specialty } from "./source";
import type { CompanyScope } from "./company-scope";
import type { StaffData } from "./staff-data";

/** Who is asking: the answer is built from this person's data only. */
export type Viewer =
  | { kind: "individual"; clientId: string }
  | { kind: "company"; companyId: string }
  | { kind: "staff"; role: Role };

/** A line of a reply: words, or an amount (drawn by <Money/>, so
 * "Hide amounts" masks it). */
export type Line =
  | { t: "text"; text: string }
  | { t: "money"; label: string; fils: Fils };

/** A next step: a page to open, or a question to ask. */
export type Button =
  | { label: string; href: string; fill?: Fill }
  | { label: string; ask: string };

/** Hand-offs a page reads when a button opens it (nothing is sent). */
export type Fill =
  | { kind: "network"; emirate?: Emirate | undefined;
    specialty?: Specialty | undefined }
  | { kind: "draft"; clientId: string; text: string };

/** What a short follow-up is waiting for. */
export interface Pending {
  intent: string;
  emirate?: Emirate | undefined;
  specialty?: Specialty | undefined;
  place?: Place | undefined;
}

export type Place = "hospital" | "clinic" | "pharmacy";

export interface Reply {
  /** The intent that answered (tests and the audit read it). */
  intent: string;
  lines: readonly Line[];
  /** What the answer was built from, one plain sentence. */
  used: string;
  buttons: readonly Button[];
  /** Set when the answer is a question waiting for its next word. */
  pending?: Pending | undefined;
}

/** Everything an answer may read: only the viewer's own records. */
export interface Ctx {
  viewer: Viewer;
  book: BrokerBook;
  today: string;
  /** An individual's own household (S1's client projection). */
  scope: ClientScope | null;
  /** A company contact's own company, counts only. */
  company: CompanyScope | null;
  /** A staff seat's figures, already shaped by the seat's rights. */
  staff: StaffData | null;
}

export const say = (text: string): Line => ({ t: "text", text });
export const money = (label: string, fils: Fils): Line =>
  ({ t: "money", label, fils });
