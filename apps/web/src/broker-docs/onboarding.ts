import type {
  BrokerBook, BrokerClient, BrokerStage, IsoDate,
} from "@payroll/demo-data/broker/types";
import type { FiledReading, OnboardEntry } from "./state";
import type { ScanKind } from "./sample";

/**
 * Onboarding rules for a client whose opportunity has reached binding
 * (session W4). Pure: the book, the store and the demo's date in, the
 * checklist out. The product TRACKS what is on file and what is still
 * missing; it says nothing about what any authority requires.
 */
const ONBOARDING_STAGES: readonly BrokerStage[] = ["binding", "issued"];

export interface RequiredDoc {
  /** `kind:vehicleId` (the vehicle part is empty for a person's paper). */
  key: string;
  kind: ScanKind;
  vehicleId: string | null;
  label: string;
}

/** Clients whose opportunity is at binding or issued, by name. */
export function onboardingClients(book: BrokerBook): BrokerClient[] {
  const ids = new Set(book.opportunities
    .filter((o) => ONBOARDING_STAGES.includes(o.stage) && o.clientId)
    .map((o) => o.clientId as string));
  return book.clients.filter((c) => ids.has(c.id))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** The papers a client's cover needs, one line each. */
export function requiredDocs(book: BrokerBook, clientId: string)
  : RequiredDoc[] {
  const c = book.clients.find((x) => x.id === clientId);
  if (!c) return [];
  const cars = book.vehicles.filter((v) => v.ownerId === c.id);
  const out: RequiredDoc[] = [];
  if (c.kind === "individual") {
    out.push({ key: "emirates_id:", kind: "emirates_id", vehicleId: null,
      label: "Emirates ID" });
    if (cars.length > 0) {
      out.push({ key: "licence:", kind: "licence", vehicleId: null,
        label: "Driving licence" });
    }
  }
  for (const v of cars) {
    out.push({ key: `registration_card:${v.id}`,
      kind: "registration_card", vehicleId: v.id,
      label: `Registration card, ${v.plate}` });
  }
  return out;
}

/**
 * The papers already on file: a copy the book holds that has not
 * expired on the demo's date, or a reading the broker has filed.
 */
export function onFileKeys(book: BrokerBook, filed: readonly FiledReading[],
  clientId: string, today: IsoDate): Set<string> {
  const keys = new Set<string>();
  for (const d of book.documents) {
    if (d.clientId !== clientId) continue;
    if (d.expiresOn !== undefined && d.expiresOn < today) continue;
    if (d.kind !== "emirates_id" && d.kind !== "licence"
      && d.kind !== "registration_card") continue;
    keys.add(`${d.kind}:${d.vehicleId ?? ""}`);
  }
  for (const r of filed) {
    if (r.undone || r.clientId !== clientId) continue;
    keys.add(`${r.kind}:${r.vehicleId ?? ""}`);
  }
  return keys;
}

/** What is still missing for a client: required minus on file. */
export function missingDocs(book: BrokerBook,
  filed: readonly FiledReading[], clientId: string, today: IsoDate)
  : RequiredDoc[] {
  const on = onFileKeys(book, filed, clientId, today);
  return requiredDocs(book, clientId).filter((r) => !on.has(r.key));
}

/** The checklist's facts for one client, read from the log. */
export interface Checklist {
  intakeSent: boolean;
  welcomeSent: boolean;
  documentsRequested: number;
  missing: RequiredDoc[];
}

export function checklistOf(book: BrokerBook, filed: readonly FiledReading[],
  log: readonly OnboardEntry[], clientId: string, today: IsoDate)
  : Checklist {
  const mine = log.filter((e) => e.clientId === clientId);
  return {
    intakeSent: mine.some((e) => e.step === "intake"),
    welcomeSent: mine.some((e) => e.step === "welcome"),
    documentsRequested: mine.filter((e) => e.step === "document").length,
    missing: missingDocs(book, filed, clientId, today),
  };
}
