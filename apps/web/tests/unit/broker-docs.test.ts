import { describe, expect, it } from "vitest";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import type {
  BrokerBook, BrokerClient,
} from "@payroll/demo-data/broker/types";
import type { AuditAddition } from "../../src/demo/audit-state";
import type { AuditCtx } from "../../src/kernel/define";
import { BROKER_TODAY } from "@payroll/demo-data/broker/types";
import { licenceNumberOf } from "@payroll/demo-data/broker/extra-w4";
import { AREAS } from "../../src/broker-docs/areas";
import { brokerDocsAudit } from "../../src/broker-docs/audit";
import { demoSender } from "../../src/broker-docs/port";
import {
  checklistOf, missingDocs, onboardingClients, requiredDocs,
} from "../../src/broker-docs/onboarding";
import { readSample, scanKindsFor } from "../../src/broker-docs/sample";
import {
  BROKER_DOCS_INITIAL, type BrokerDocsSlice, reduceBrokerDocs,
} from "../../src/broker-docs/state";
import mod from "../../src/broker-docs/module";
import expectation from "../../src/broker-docs/kernel.expect";

const book: BrokerBook = buildBrokerBook();
const owned = (kind: "individual" | "company") => {
  const found = book.clients.find((c) => c.kind === kind
    && book.vehicles.some((v) => v.ownerId === c.id));
  if (found === undefined) throw new Error(`no ${kind} with a vehicle`);
  return found;
};
const person = owned("individual");
const car = book.vehicles.find((v) => v.ownerId === person.id)!;

describe("sample reader", () => {
  it("reads a registration card from the owner's own vehicle", () => {
    const r = readSample(book, { kind: "registration_card",
      clientId: person.id, vehicleId: car.id });
    expect(r).not.toBeNull();
    expect(r!.fields.map((f) => f.key)).toEqual(["plate", "makeModel",
      "year", "colour", "owner", "expiry"]);
    expect(r!.fields.find((f) => f.key === "plate")!.value).toBe(car.plate);
    expect(r!.fields.find((f) => f.key === "colour")!.mark).toBe("check");
  });

  it("refuses a vehicle that belongs to somebody else", () => {
    const other = book.vehicles.find((v) => v.ownerId !== person.id)!;
    expect(readSample(book, { kind: "registration_card",
      clientId: person.id, vehicleId: other.id })).toBeNull();
    expect(readSample(book, { kind: "registration_card",
      clientId: person.id, vehicleId: null })).toBeNull();
  });

  it("never gives a company an Emirates ID or licence", () => {
    const co = owned("company");
    expect(scanKindsFor(book, co.id)).toEqual(["registration_card"]);
    expect(readSample(book, { kind: "emirates_id", clientId: co.id }))
      .toBeNull();
    expect(readSample(book, { kind: "licence", clientId: co.id })).toBeNull();
  });

  it("reads the Emirates ID and licence of a person", () => {
    const eid = readSample(book, { kind: "emirates_id",
      clientId: person.id })!;
    expect(eid.fields.map((f) => f.key)).toEqual(["holder", "idNumber",
      "dob", "nationality", "expiry"]);
    const lic = readSample(book, { kind: "licence", clientId: person.id })!;
    expect(lic.fields.find((f) => f.key === "licenceNo")!.value)
      .toBe(licenceNumberOf(person));
    expect(lic.fields.find((f) => f.key === "licenceNo")!.mark)
      .toBe("unsure");
  });

  it("marks a missing value empty and unsure, with the reason", () => {
    const { emiratesIdMasked: _masked, ...rest } = person;
    const blank = rest as BrokerClient;
    const fake = { ...book, clients: book.clients.map((c) =>
      c.id === person.id ? blank : c) };
    const f = readSample(fake, { kind: "emirates_id", clientId: person.id })!
      .fields.find((x) => x.key === "idNumber")!;
    expect(f.value).toBe("");
    expect(f.mark).toBe("unsure");
    expect(f.basis).toMatch(/Not on the record/);
  });

  it("is deterministic: the same book reads the same way", () => {
    const a = readSample(book, { kind: "emirates_id", clientId: person.id });
    const b = readSample(buildBrokerBook(), { kind: "emirates_id",
      clientId: person.id });
    expect(a).toEqual(b);
  });
});

describe("onboarding rules", () => {
  it("lists only clients at binding or issued, by name", () => {
    const list = onboardingClients(book);
    const ids = new Set(book.opportunities
      .filter((o) => o.stage === "binding" || o.stage === "issued")
      .map((o) => o.clientId));
    expect(list.every((c) => ids.has(c.id))).toBe(true);
    const names = list.map((c) => c.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  it("asks for the Emirates ID, the licence and each car's card", () => {
    const keys = requiredDocs(book, person.id).map((r) => r.key);
    expect(keys).toContain("emirates_id:");
    expect(keys).toContain("licence:");
    expect(keys).toContain(`registration_card:${car.id}`);
  });

  it("counts an expired paper as missing and a filed one as on file", () => {
    const eid = book.documents.find((d) => d.clientId === person.id
      && d.kind === "emirates_id");
    const expiredBook: BrokerBook = { ...book, documents:
      book.documents.map((d) => d.id === eid?.id
        ? { ...d, expiresOn: "2020-01-01" } : d) };
    expect(missingDocs(expiredBook, [], person.id, BROKER_TODAY)
      .map((r) => r.key)).toContain("emirates_id:");
    const filed = [{ id: 1, kind: "emirates_id" as const,
      clientId: person.id, vehicleId: null, fields: [], role: "employee" as
        const, on: BROKER_TODAY, undone: false }];
    expect(missingDocs(expiredBook, filed, person.id, BROKER_TODAY)
      .map((r) => r.key)).not.toContain("emirates_id:");
    const undone = filed.map((r) => ({ ...r, undone: true }));
    expect(missingDocs(expiredBook, undone, person.id, BROKER_TODAY)
      .map((r) => r.key)).toContain("emirates_id:");
  });

  it("builds the checklist from the log", () => {
    const log = [{ id: 1, clientId: person.id, step: "intake" as const,
      docKind: null, vehicleId: null, channel: "sms" as const,
      ref: "BD-SMS-0001", role: "employee" as const, on: BROKER_TODAY }];
    const c = checklistOf(book, [], log, person.id, BROKER_TODAY);
    expect(c.intakeSent).toBe(true);
    expect(c.welcomeSent).toBe(false);
    expect(c.documentsRequested).toBe(0);
  });
});

describe("store and log", () => {
  const start: BrokerDocsSlice = { ...BROKER_DOCS_INITIAL };
  const reading = { kind: "emirates_id" as const, clientId: person.id,
    vehicleId: null, fields: [], role: "employee" as const,
    on: BROKER_TODAY };

  it("files a reading with an id and takes it back without deleting it",
    () => {
      const one = reduceBrokerDocs(start, { type: "broker-docs-file",
        reading });
      expect(one.brokerFiled).toHaveLength(1);
      expect(one.brokerFiled[0]!.id).toBe(1);
      const two = reduceBrokerDocs(one, { type: "broker-docs-file-undo",
        id: 1 });
      expect(two.brokerFiled).toHaveLength(1);
      expect(two.brokerFiled[0]!.undone).toBe(true);
    });

  it("appends each onboarding send with its own id", () => {
    const one = reduceBrokerDocs(start, { type: "broker-docs-onboard",
      entry: { clientId: person.id, step: "intake", docKind: null,
        vehicleId: null, channel: "sms", ref: "BD-SMS-0001",
        role: "employee", on: BROKER_TODAY } });
    expect(one.brokerOnboard[0]!.id).toBe(1);
    expect(one.brokerNextOnboard).toBe(2);
  });
});

describe("port, audit and gates", () => {
  it("the Demo sender says it is simulated and makes a receipt", () => {
    expect(demoSender.kind).toBe("demo");
    expect(demoSender.statement).toMatch(/simulated/);
    expect(demoSender.send({ step: "intake", channel: "sms", seq: 7 }).ref)
      .toBe("BD-SMS-0007");
  });

  it("audit lines carry no client name, number or contact", () => {
    const make = (action: string, area: AuditAddition["area"],
      subject: AuditAddition["subject"], summary: string): AuditAddition =>
      ({ action, area, actorId: "x", on: "d", subject, summary });
    const ctx = { who: "Ali", make } as unknown as AuditCtx;
    const line = brokerDocsAudit({ type: "broker-docs-file-undo", id: 3 },
      ctx);
    expect(line).not.toBeNull();
    expect(line!.area).toBe("people");
    expect(line!.summary).not.toContain(person.name);
  });

  it("is the broker sector only, and no bank or insurer seat", () => {
    expect(mod.sectors).toEqual(["broker"]);
    for (const a of AREAS) {
      expect(a.roles).toEqual(["gm", "manager", "employee"]);
      expect(a.roles).not.toContain("hr");
      expect(a.roles).not.toContain("it");
    }
  });

  it("states what its areas and sections add", () => {
    expect(expectation.areas).toEqual(AREAS.map((a) => a.id));
    expect(expectation.sections).toEqual(["broker-docs"]);
  });
});
