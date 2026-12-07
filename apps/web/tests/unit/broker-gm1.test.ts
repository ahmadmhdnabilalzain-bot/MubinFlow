import { describe, expect, it } from "vitest";
import { fils } from "@payroll/engine";
import { addAction, leaveAction } from
  "../../src/broker-group-medical/build";
import { censusOf } from "../../src/broker-group-medical/census";
import { workOut } from "../../src/broker-group-medical/endorse";
import { changesThisMonth } from "../../src/broker-group-medical/history";
import { invoiceAction, invoiceOf } from
  "../../src/broker-group-medical/invoice";
import { book, companyOf } from "../../src/broker-group-medical/source";
import {
  BROKER_GM_INITIAL, reduceBrokerGm, type BrokerGmSlice, type GmStamp,
} from "../../src/broker-group-medical/state";
import { premiumsDue } from "../../src/home/broker/model";
import { brokerPostings } from "../../src/broker-premiums/postings";
import {
  BKPREM_INITIAL, reduceBkPrem, type BkPrem,
} from "../../src/broker-premiums/state";
import { booksOf, premiumStateOf } from
  "../../src/broker-premiums/world";
import { withReceipts } from "../../src/broker-premiums/overlay";

const STAMP: GmStamp = { by: "emp-x", role: "gm", on: "2026-10-27" };
const c1 = companyOf("cli-001")!;
const input = { name: "Dana Demo-Karam", relation: "employee" as const,
  gender: "female" as const, dob: "1992-03-04",
  emiratesId: "784-1992-1234567-1", emirate: "Dubai" as const,
  visaExpiry: "2027-06-01", joinedOn: "2026-11-01" };

/** Raise one endorsement and take it to the charge, as the page does. */
function raise(kind: "join" | "leave"): { gm: BrokerGmSlice; own: BkPrem } {
  let gm: BrokerGmSlice = { ...BROKER_GM_INITIAL };
  if (kind === "join") {
    gm = reduceBrokerGm(gm, addAction(c1, input, 1, STAMP));
  } else {
    const row = censusOf(c1.client.id, gm)[0]!;
    gm = reduceBrokerGm(gm, leaveAction(c1, row, "2026-11-01", STAMP));
  }
  const e = gm.gmEndorsements[0]!;
  const own = reduceBkPrem(BKPREM_INITIAL, invoiceAction(e, STAMP)).bkPrem;
  return { gm, own };
}

describe("pro-rata in whole fils", () => {
  it("is exact and half up, for a charge and its opposite credit", () => {
    const up = workOut(fils(120000n), 100, 365);
    expect(up.proRataFils).toBe(32877n);
    expect(up.vatFils).toBe(1644n);
    expect(up.totalFils).toBe(up.proRataFils + up.vatFils);
    const down = workOut(fils(-120000n), 100, 365);
    expect(down.totalFils).toBe(-up.totalFils);
  });
});

describe("Raise the charge reaches the premium book", () => {
  it("makes one invoice for the pro-rata net plus 5% VAT", () => {
    const { gm, own } = raise("join");
    const e = gm.gmEndorsements[0]!;
    expect(own.endorsed).toHaveLength(1);
    const books = booksOf(book(), own);
    const v = books.invoices.find((x) => x.inv.endorsementId === e.id)!;
    expect(v.inv.kind).toBe("endorsement");
    expect(v.inv.netFils).toBe(e.proRataFils);
    expect(v.inv.vatFils).toBe(e.vatFils);
    expect(v.inv.totalFils).toBe(e.totalFils);
    expect(v.inv.totalFils).toBe(v.inv.netFils + v.inv.vatFils);
    expect(v.inv.invoiceNo).toMatch(/^INV-2026-\d{5}$/);
    expect(v.owed).toBe(e.totalFils);
    expect(premiumStateOf(books, v, own)).toBe("invoiced");
    expect(invoiceOf(own, e.id)?.no).toBe(v.inv.invoiceNo);
  });

  it("numbers continue the data set's last invoice", () => {
    const { own } = raise("join");
    const last = Math.max(...book().invoices.map((i) =>
      Number(/(\d+)$/.exec(i.invoiceNo)![1])));
    expect(booksOf(book(), own).invoices.at(-1)!.inv.invoiceNo)
      .toBe(`INV-2026-${String(last + 1).padStart(5, "0")}`);
  });

  it("Premiums due moves by exactly the invoice total", () => {
    const { gm, own } = raise("join");
    const before = premiumsDue(booksOf(book(), BKPREM_INITIAL.bkPrem));
    const after = premiumsDue(booksOf(book(), own));
    expect(after.invoices).toBe(before.invoices + 1);
    expect(after.fils - before.fils).toBe(gm.gmEndorsements[0]!.totalFils);
  });

  it("a leaver's refund is a credit note, never collected", () => {
    const { gm, own } = raise("leave");
    const e = gm.gmEndorsements[0]!;
    expect(e.totalFils < 0n).toBe(true);
    const books = booksOf(book(), own);
    const v = books.invoices.find((x) => x.inv.endorsementId === e.id)!;
    expect(v.credit).toBe(true);
    expect(v.inv.invoiceNo).toMatch(/^CN-2026-\d{5}$/);
    expect(v.inv.totalFils).toBe(e.totalFils);
    expect(v.owed).toBe(0n);
    expect(premiumStateOf(books, v, own)).toBe("credited");
    const before = premiumsDue(booksOf(book(), BKPREM_INITIAL.bkPrem));
    expect(premiumsDue(books).fils).toBe(before.fils);
    expect(invoiceOf(own, e.id)?.credit).toBe(true);
  });

  it("raising it twice makes one invoice", () => {
    const { gm, own } = raise("join");
    const again = reduceBkPrem({ bkPrem: own },
      invoiceAction(gm.gmEndorsements[0]!, STAMP)).bkPrem;
    expect(again.endorsed).toHaveLength(1);
  });

  it("posts a balanced journal: Dr 1310, Cr 2010 and 2310", () => {
    const { gm, own } = raise("join");
    const e = gm.gmEndorsements[0]!;
    const j = brokerPostings(booksOf(book(), own)).find((p) =>
      p.id === "broker:prem:issue:inv-own-001")!;
    const sum = (k: "debit" | "credit"): bigint =>
      j.lines.reduce((n, l) => n + l[k], 0n);
    expect(sum("debit")).toBe(sum("credit"));
    const line = (a: string) => j.lines.find((l) => l.account === a)!;
    expect(line("1310").debit).toBe(e.totalFils);
    expect(line("2010").credit).toBe(e.proRataFils);
    expect(line("2310").credit).toBe(e.vatFils);
  });

  it("posts a leaver's credit with the sides swapped", () => {
    const { gm, own } = raise("leave");
    const e = gm.gmEndorsements[0]!;
    const j = brokerPostings(booksOf(book(), own)).find((p) =>
      p.id === "broker:prem:endorse-credit:inv-own-001")!;
    const line = (a: string) => j.lines.find((l) => l.account === a)!;
    expect(line("1310").credit).toBe(-e.totalFils);
    expect(line("2010").debit).toBe(-e.proRataFils);
    expect(line("2310").debit).toBe(-e.vatFils);
  });

  it("the client's app and Client 360 see the invoice", () => {
    const { own } = raise("join");
    expect(withReceipts(book(), own).invoices.length)
      .toBe(book().invoices.length + 1);
  });
});

describe("the group medical page", () => {
  it("counts the endorsement in this month's changes", () => {
    const { gm } = raise("join");
    const base = changesThisMonth({ ...BROKER_GM_INITIAL }, "cli-001",
      "2026-11-15");
    expect(changesThisMonth(gm, "cli-001", "2026-11-15")).toBe(base + 1);
  });

  it("cannot undo once the charge is in the accounts", () => {
    let { gm } = raise("join");
    const id = gm.gmEndorsements[0]!.id;
    for (const to of ["sent-to-insurer", "confirmed", "invoiced"] as const) {
      gm = reduceBrokerGm(gm, { type: "broker-gm-advance", id, to,
        step: STAMP });
    }
    gm = reduceBrokerGm(gm, { type: "broker-gm-undo", id });
    expect(gm.gmEndorsements[0]!.undone).toBe(false);
  });
});

