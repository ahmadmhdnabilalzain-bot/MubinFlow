import { describe, expect, it } from "vitest";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { fils } from "@payroll/engine";
import { invoicesOfScope, scopeOf } from "../../src/broker-clients/model";

import { NO_PREM, booksOf, premiumStateOf } from "../../src/broker-premiums/world";

const book = buildBrokerBook();
const own = { ...NO_PREM, endorsed: [
  { id: "inv-own-001", endorsementId: "e1", clientId: "cli-001",
    policyId: "pol-cli-001-gm", issuedOn: "2026-10-27", netFils: fils(62132n),
    vatFils: fils(3107n), totalFils: fils(65239n), by: "gm" },
  { id: "inv-own-002", endorsementId: "e2", clientId: "cli-001",
    policyId: "pol-cli-001-gm", issuedOn: "2026-10-27",
    netFils: fils(-119978n), vatFils: fils(-5999n),
    totalFils: fils(-125977n), by: "gm" }] };

describe("Client 360 invoice list reads the premium book", () => {
  const scope = new Set(scopeOf(book,
    book.clients.find((c) => c.id === "cli-001")!).map((c) => c.id));

  it("shows the raised charge and credit, same as the premium book", () => {
    const before = invoicesOfScope(booksOf(book, NO_PREM), scope);
    const books = booksOf(book, own);
    const mine = invoicesOfScope(books, scope);
    const theirs = books.invoices.filter((v) =>
      v.inv.clientId === "cli-001");
    expect(mine.length).toBe(before.length + 2);
    expect(mine.map((v) => v.inv.invoiceNo))
      .toEqual(theirs.map((v) => v.inv.invoiceNo));
    expect(mine.map((v) => v.inv.invoiceNo)).toContain("CN-2026-00129");
  });

  it("a credit note reads credited and is never owed", () => {
    const books = booksOf(book, own);
    const cn = invoicesOfScope(books, scope).find((v) =>
      v.inv.id === "inv-own-002")!;
    expect(premiumStateOf(books, cn, own)).toBe("credited");
    expect(cn.owed).toBe(0n);
  });

  it("does not double-count payments", () => {
    const a = booksOf(book, NO_PREM);
    const b = booksOf(book, own);
    const paid = (x: typeof a): bigint => invoicesOfScope(x, scope)
      .filter((v) => v.inv.endorsementId === undefined)
      .reduce((n, v) => n + v.paid, 0n);
    expect(paid(b)).toBe(paid(a));
  });
});
