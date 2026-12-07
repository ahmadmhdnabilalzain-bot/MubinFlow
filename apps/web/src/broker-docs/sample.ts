import type {
  BrokerBook, BrokerClient, DocumentKind,
} from "@payroll/demo-data/broker/types";
import { licenceNumberOf } from "@payroll/demo-data/broker/extra-W4";
import type { Mark } from "../docread/types";

/**
 * The demo reader for the three sample papers a broker scans (session
 * W4). Pure: the book and the request in, the fields out, so the rules
 * test without a screen. The reader does NOT read an image: it returns
 * what the sample record says, with the mark and the basis the handler
 * sees. Every paper is FICTIONAL and drawn plainly as "SAMPLE".
 */
export type ScanKind = Extract<DocumentKind,
  "registration_card" | "emirates_id" | "licence">;

export const SCAN_KINDS: readonly ScanKind[] = ["registration_card",
  "emirates_id", "licence"];

export const SCAN_TITLE: Record<ScanKind, string> = {
  registration_card: "Vehicle registration card",
  emirates_id: "Emirates ID",
  licence: "Driving licence",
};

export interface SampleField {
  /** Stable key of the field within its kind. */
  key: string;
  label: string;
  /** What the reader found; empty when it found nothing. */
  value: string;
  mark: Mark;
  /** How it was found, in words (what was inferred is said). */
  basis: string;
}

export interface ScanRequest {
  kind: ScanKind;
  clientId: string;
  /** Required for a vehicle registration card. */
  vehicleId?: string | null;
}

export interface SampleReading {
  kind: ScanKind;
  clientId: string;
  vehicleId: string | null;
  title: string;
  fields: SampleField[];
}

const field = (key: string, label: string, value: string | undefined,
  mark: Mark, basis: string): SampleField => {
  const empty = value === undefined || value === "";
  return { key, label, value: empty ? "" : value,
    mark: empty ? "unsure" : mark,
    basis: empty ? "Not on the record: enter it from the paper" : basis };
};

/** Which scan kinds a client can have: a person for the ID and licence,
 * and a client with a vehicle for a registration card. */
export function scanKindsFor(book: BrokerBook,
  clientId: string): ScanKind[] {
  const c = book.clients.find((x) => x.id === clientId);
  if (!c) return [];
  const kinds: ScanKind[] = [];
  const cars = book.vehicles.filter((v) => v.ownerId === c.id);
  if (cars.length > 0) kinds.push("registration_card");
  if (c.kind === "individual") kinds.push("emirates_id", "licence");
  return kinds;
}

function emiratesId(c: BrokerClient): SampleField[] {
  return [
    field("holder", "Holder's name", c.name, "sure",
      "Printed on the card in the name line"),
    field("idNumber", "Emirates ID number", c.emiratesIdMasked, "check",
      "Masked on the sample: check the last digits against the paper"),
    field("dob", "Date of birth", c.dob, "sure",
      "Printed under the photo"),
    field("nationality", "Nationality", c.nationality, "check",
      "Written in capitals, so the reader was not fully sure"),
    field("expiry", "Expiry date", c.emiratesIdExpiry, "sure",
      "Printed in the expiry box"),
  ];
}

function licence(book: BrokerBook, c: BrokerClient): SampleField[] {
  const doc = book.documents.find((d) => d.clientId === c.id
    && d.kind === "licence");
  return [
    field("holder", "Holder's name", c.name, "sure",
      "Printed in the name line"),
    field("licenceNo", "Licence number", licenceNumberOf(c), "unsure",
      "The number is small on the sample: confirm each group"),
    field("class", "Class", "B", "check",
      "Read from the class line; confirm against the paper"),
    field("issued", "Issue date", doc?.issuedOn, "sure",
      "Printed beside the issue label"),
    field("expiry", "Expiry date", doc?.expiresOn, "sure",
      "Printed beside the expiry label"),
  ];
}

function registration(book: BrokerBook, c: BrokerClient,
  vehicleId: string): SampleField[] | null {
  const v = book.vehicles.find((x) => x.id === vehicleId
    && x.ownerId === c.id);
  if (!v) return null;
  return [
    field("plate", "Plate", v.plate, "sure",
      "Read from the plate line of the sample card"),
    field("makeModel", "Make and model", `${v.make} ${v.model}`, "sure",
      "Printed in the make line"),
    field("year", "Year", String(v.year), "sure",
      "Printed beside the make"),
    field("colour", "Colour", v.colour, "check",
      "Colour words are small on a photo: check against the car"),
    field("owner", "Registered owner", c.name, "check",
      "Matched to the client's name: check the spelling"),
    field("expiry", "Registration expiry", v.registrationExpiry, "sure",
      "Printed in the expiry box"),
  ];
}

/**
 * The reading for one sample paper, or null when the request names no
 * such client, no such vehicle of that client, or a kind the client
 * cannot have (a company has no Emirates ID).
 */
export function readSample(book: BrokerBook, req: ScanRequest)
  : SampleReading | null {
  const c = book.clients.find((x) => x.id === req.clientId);
  if (!c || !scanKindsFor(book, c.id).includes(req.kind)) return null;
  const base = { kind: req.kind, clientId: c.id,
    title: SCAN_TITLE[req.kind] };
  if (req.kind === "emirates_id") {
    return { ...base, vehicleId: null, fields: emiratesId(c) };
  }
  if (req.kind === "licence") {
    return { ...base, vehicleId: null, fields: licence(book, c) };
  }
  const fields = registration(book, c, req.vehicleId ?? "");
  if (fields === null || req.vehicleId === undefined) return null;
  return { ...base, vehicleId: req.vehicleId, fields };
}
