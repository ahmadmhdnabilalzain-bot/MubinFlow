import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { clientView } from "../../src/broker-client/scope";
import { withReceipts } from "../../src/broker-premiums/overlay";
import { BKPREM_INITIAL, reduceBkPrem, type BkPrem, type BkPremAction,
  type Stamp } from "../../src/broker-premiums/state";
import { booksOf } from "../../src/broker-premiums/world";
import { planRows, payActions } from "../../src/broker-portal/pay";
import { PortalClaims, PortalPayments, scopeFor,
  type PortalAction } from "../../src/broker-portal";
import { portalScope } from "../../src/broker-portal/scope";
import { claimOptions } from "../../src/broker-portal/pages/PortalClaims";
import { receiptDoc, receiptNo } from "../../src/broker-portal/docs";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();
vi.setConfig({ testTimeout: 30_000 });
afterEach(cleanup);

const book = buildBrokerBook();
const stamp: Stamp = { by: "Client app", role: "gm", on: book.today };
const NONE: BkPrem = BKPREM_INITIAL.bkPrem;
const OWN = "cli-053";
const DUE = "inv-0090";
const apply = (s: BkPrem, a: BkPremAction): BkPrem =>
  reduceBkPrem({ bkPrem: s }, a).bkPrem;

const scopeAt = (s: BkPrem) => {
  const b = withReceipts(book, s);
  return portalScope(clientView(b, OWN), b)!;
};
const inv = (s: BkPrem) => scopeAt(s).invoices.find((i) => i.id === DUE)!;

/** The client pays through the app: the actions the app would send. */
const clientPays = (s: BkPrem, method: "card" | "wallet" | "instalment",
  links = 0): BkPrem =>
  payActions(scopeAt(s), { type: "portal-pay", invoiceId: DUE,
    amountFils: inv(s).dueFils, method }, stamp, links).reduce(apply, s);

/** Paid + owed = total on the client's page AND on the staff books. */
function expectAddsUp(s: BkPrem): void {
  const i = inv(s);
  expect(i.paidFils + i.dueFils).toBe(i.totalFils);
  const row = booksOf(book, s).invoices.find((v) => v.inv.id === DUE)!;
  expect(row.paid + row.owed).toBe(row.inv.totalFils);
  expect(row.paid).toBe(i.paidFils);
  expect(row.owed).toBe(i.dueFils);
  if (i.instalments.length > 0) {
    const paidRows = i.instalments.filter((x) => x.paid)
      .reduce((n, x) => n + x.amountFils, 0n);
    const owedRows = i.instalments.filter((x) => !x.paid)
      .reduce((n, x) => n + x.amountFils, 0n);
    expect(paidRows).toBe(i.paidFils);
    expect(owedRows).toBe(i.dueFils);
  }
}

describe("CP1: the plan, the paid total and what is owed always add up", () => {
  it("showing the plan pays nothing and records nothing", () => {
    const i = inv(NONE);
    const rows = planRows(i, book.today);
    expect(rows).toHaveLength(3);
    expect(rows.every((r) => !r.paid)).toBe(true);
    expect(rows.reduce((n, r) => n + r.amountFils, 0n)).toBe(i.dueFils);
    expect(inv(NONE).paidFils).toBe(0n);
    expectAddsUp(NONE);
  });

  it("one instalment, then the next, then the last", () => {
    const total = inv(NONE).totalFils;
    let s = clientPays(NONE, "instalment");
    expectAddsUp(s);
    expect(inv(s).instalments.map((x) => x.paid))
      .toEqual([true, false, false]);
    s = clientPays(s, "instalment", 1);
    expectAddsUp(s);
    expect(inv(s).instalments.map((x) => x.paid))
      .toEqual([true, true, false]);
    s = clientPays(s, "instalment", 2);
    expectAddsUp(s);
    expect(inv(s).paid).toBe(true);
    expect(inv(s).paidFils).toBe(total);
    expect(inv(s).dueFils).toBe(0n);
  });

  it("the whole balance after one instalment settles to the fil", () => {
    const s = clientPays(clientPays(NONE, "instalment"), "card", 1);
    expectAddsUp(s);
    expect(inv(s).dueFils).toBe(0n);
  });

  it("paying the same step twice never pays twice", () => {
    const once = clientPays(NONE, "card");
    const twice = clientPays(once, "card", 1);
    expectAddsUp(twice);
    expect(inv(twice).paidFils).toBe(inv(NONE).totalFils);
  });

  it("the staff past-due figure follows what the client paid", () => {
    const before = booksOf(book, NONE).pastDue
      .find((r) => r.invoiceId === DUE)?.owed ?? 0n;
    const s = clientPays(NONE, "instalment");
    const after = booksOf(book, s).pastDue
      .find((r) => r.invoiceId === DUE)?.owed ?? 0n;
    expect(after).toBeLessThan(before);
    expect(after).toBe(inv(s).dueFils - booksOf(book, s).invoices
      .find((v) => v.inv.id === DUE)!.plan!.instalments
      .filter((x) => !x.paid && x.dueOn >= book.today)
      .reduce((n, x) => n + x.amountFils, 0n));
  });
});

function Seat(p: { children: ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "sign-in", role: "employee", meId: null,
      seatGrants: [], readOnly: false } as never);
    setReady(true);
  }, [dispatch]);
  return ready ? <>{p.children}</> : null;
}
const show = (page: ReactNode) => render(
  <LocaleProvider><DemoProvider source={source}>
    <ToastProvider><Seat>{page}</Seat></ToastProvider>
  </DemoProvider></LocaleProvider>);

describe("CP1: the confirm step", () => {
  const sc = scopeFor(book, "hh-006")!;
  const open = async (seen: PortalAction[]) => {
    show(<PortalPayments scope={sc} onAction={(a) => seen.push(a)} />);
    await screen.findByRole("heading", { level: 1, name: /^Payments$/ });
    fireEvent.click(screen.getAllByRole("button",
      { name: "Pay by link" })[0]!);
  };

  it("card and wallet review first; nothing is recorded until confirmed",
    async () => {
      const seen: PortalAction[] = [];
      await open(seen);
      fireEvent.click(screen.getByRole("button", { name: "Wallet" }));
      expect(screen.getByText("Review your payment")).toBeTruthy();
      expect(screen.getByText("Demo: nothing is charged.")).toBeTruthy();
      expect(seen.map((a) => a.type)).toEqual(["portal-pay-link-open"]);
      fireEvent.click(screen.getByRole("button", { name: "Back" }));
      expect(seen.map((a) => a.type)).toEqual(["portal-pay-link-open"]);
      fireEvent.click(screen.getByRole("button", { name: "Wallet" }));
      fireEvent.click(screen.getByRole("button",
        { name: "Confirm payment" }));
      expect(seen.map((a) => a.type))
        .toEqual(["portal-pay-link-open", "portal-pay"]);
      expect(screen.getAllByText(/Your payment is recorded in this demo/)
        .length).toBeGreaterThan(0);
    });

  it("choosing instalments shows the plan and pays nothing", async () => {
    const seen: PortalAction[] = [];
    await open(seen);
    fireEvent.click(screen.getByRole("button", { name: "Instalments" }));
    expect(screen.getByText(/Nothing is paid yet/)).toBeTruthy();
    expect(screen.getAllByText("Not paid yet")).toHaveLength(3);
    expect(seen.map((a) => a.type)).toEqual(["portal-pay-link-open"]);
    fireEvent.click(screen.getByRole("button",
      { name: "Pay instalment 1" }));
    expect(screen.getByText("Review your payment")).toBeTruthy();
    expect(seen.map((a) => a.type)).toEqual(["portal-pay-link-open"]);
    fireEvent.click(screen.getByRole("button",
      { name: "Confirm payment" }));
    expect(seen.at(-1)).toMatchObject({ type: "portal-pay",
      method: "instalment" });
  });

  it("every paid row has a receipt, marked sample", () => {
    const s = clientPays(NONE, "card");
    const p = scopeAt(s).payments[0]!;
    expect(receiptNo(p)).toMatch(/^RC-/);
    expect(receiptNo(p)).toBe(booksOf(book, s).receipts[0]!.no);
    const doc = receiptDoc(p, scopeAt(s));
    expect(doc.subtitle).toBe("SAMPLE - fictional");
    expect(JSON.stringify(doc, (_k, v: unknown) =>
      typeof v === "bigint" ? String(v) : v)).not.toMatch(/commission/i);
  });
});

describe("CP1: the medical bill button", () => {
  const byName = (n: string) => {
    const c = book.clients.find((x) => x.name === n)!;
    const h = book.households.find((x) => x.headId === c.id
      || x.memberIds?.includes(c.id));
    return portalScope(clientView(book, h?.headId ?? c.id), book)!;
  };

  it("a motor-only client is offered motor only", () => {
    const sc = byName("Nadia Aziz");
    expect(sc.policies.some((p) => p.line === "medical")).toBe(false);
    expect(claimOptions(sc)).toEqual(["motor"]);
  });

  it("a client with live medical cover is offered both", () => {
    expect(claimOptions(scopeFor(book, "hh-006")!))
      .toEqual(["motor", "medical"]);
  });

  it("the page hides the button for a motor-only client", async () => {
    show(<PortalClaims scope={byName("Nadia Aziz")} />);
    await screen.findByRole("heading", { level: 1, name: /^Claims$/ });
    expect(screen.queryByRole("button", { name: "Medical bill" })).toBeNull();
    expect(screen.queryByRole("radio", { name: "Medical bill" })).toBeNull();
    expect(screen.queryByText("Medical bill")).toBeNull();
  });
});
