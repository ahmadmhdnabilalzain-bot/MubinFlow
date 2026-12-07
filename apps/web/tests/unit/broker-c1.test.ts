import { describe, expect, it } from "vitest";
import { fils } from "@payroll/engine";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { clientView, hasOverdue, hasPaid, inviteReady } from
  "../../src/broker-client/scope";
import { withReceipts } from "../../src/broker-premiums/overlay";
import { BKPREM_INITIAL, reduceBkPrem, type BkPrem, type BkPremAction,
  type Stamp } from "../../src/broker-premiums/state";
import { booksOf, premiumStateOf } from "../../src/broker-premiums/world";
import { payActions } from "../../src/broker-portal/pay";
import { certificateReady, portalScope, withStoryClaims,
  type StoryClaim } from
  "../../src/broker-portal/scope";
import { accountErrors, clientBlockers, clientSubmit, newCase, setAccount,
  setRequest, addPhoto, readReport } from
  "../../src/broker-motorclaims/flow";
import { PHOTO_ANGLES } from "../../src/motorclaims";
import { claimablePolicies } from "../../src/broker-motorclaims/source";
import { storyClaims, storyMedicalClaims } from
  "../../src/broker-claimdesk/story";
import { medicalClaimRows } from "../../src/broker-medical-claims/source";
import { BROKER_PORTAL_INITIAL, reduceBrokerPortal } from
  "../../src/broker-portal/state";
import { INITIAL, type DemoState } from "../../src/demo/state";

const book = buildBrokerBook();
const stamp: Stamp = { by: "Client app", role: "gm", on: book.today };
const apply = (s: BkPrem, a: BkPremAction): BkPrem =>
  reduceBkPrem({ bkPrem: s }, a).bkPrem;
const NONE: BkPrem = BKPREM_INITIAL.bkPrem;

/** The demo client: a paid motor premium and one open medical one. */
const OWN = "cli-053";
const DUE = "inv-0090";
const scope = (b = book) => portalScope(clientView(b, OWN), b)!;
const inv = (b = book) => scope(b).invoices.find((i) => i.id === DUE)!;

describe("client payment: the premium store action", () => {
  const pay = (s: BkPrem, n: number | null, amount = 100_00n): BkPrem =>
    apply(s, { type: "bkprem-client-pay", invoiceId: DUE,
      amount: fils(amount), instalmentN: n, method: "card",
      url: "https://pay.demo.example/l/001-00090", stamp });

  it("makes a link and pays it at once, as one receipt", () => {
    const s = pay(NONE, null);
    expect(s.links).toHaveLength(1);
    expect(s.links[0]).toMatchObject({ invoiceId: DUE, paidOn: book.today,
      method: "card", instalmentN: null });
    expect(booksOf(book, s).receipts).toHaveLength(1);
  });

  it("pays the link the back office already sent, not a second one", () => {
    const sent = apply(NONE, { type: "bkprem-link-new", invoiceId: DUE,
      amount: fils(100_00n), instalmentN: null,
      url: "https://pay.demo.example/l/001", stamp });
    const s = pay(sent, null);
    expect(s.links).toHaveLength(1);
    expect(s.links[0]?.paidOn).toBe(book.today);
  });

  it("ignores a second payment of the same invoice and a zero amount", () => {
    const once = pay(NONE, null);
    expect(pay(once, null)).toBe(once);
    expect(pay(NONE, null, 0n)).toBe(NONE);
  });
});

describe("withReceipts: the book after the story's payments", () => {
  it("is the data set itself while nothing has been paid", () => {
    expect(withReceipts(book, NONE)).toBe(book);
  });

  it("marks a whole payment paid, in the client's view and the books", () => {
    const due = inv().dueFils;
    const s = apply(NONE, { type: "bkprem-client-pay", invoiceId: DUE,
      amount: due, instalmentN: null, method: "card", url: "u", stamp });
    const after = withReceipts(book, s);
    expect(inv(after).paid).toBe(true);
    expect(inv(after).dueFils).toBe(0n);
    expect(scope(after).payments.some((p) => p.invoiceNo ===
      inv().invoiceNo)).toBe(true);
    const b = booksOf(book, s);
    const v = b.invoices.find((x) => x.inv.id === DUE)!;
    expect(premiumStateOf(b, v, s)).toBe("paid");
    expect(after.invoices.find((i) => i.id === DUE)?.status).toBe("paid");
  });

  it("a first instalment makes the invoice part-paid with a plan", () => {
    const sc = scope();
    const [plan, first] = payActions(sc, { type: "portal-pay",
      invoiceId: DUE, amountFils: inv().dueFils, method: "instalment" },
    stamp, 0);
    expect(plan?.type).toBe("bkprem-plan-new");
    const s = [plan!, first!].reduce(apply2, NONE);
    const after = withReceipts(book, s);
    const i = inv(after);
    expect(i.paid).toBe(false);
    expect(i.paidFils).toBeGreaterThan(0n);
    expect(i.dueFils + i.paidFils).toBe(i.totalFils);
    expect(i.instalments).toHaveLength(3);
    expect(i.instalments[0]?.paid).toBe(true);
    expect(i.instalments[1]?.paid).toBe(false);
    expect(after.invoices.find((x) => x.id === DUE)?.status)
      .toBe("part-paid");
  });
});

const apply2 = (s: BkPrem, a: BkPremAction): BkPrem => apply(s, a);

describe("payActions: only the client's own invoices", () => {
  const act = (id: string, method: "card" | "wallet" | "instalment") =>
    payActions(scope(), { type: "portal-pay", invoiceId: id,
      amountFils: fils(1n), method }, stamp, 4);

  it("a whole payment is one action for the full balance", () => {
    const [a, ...rest] = act(DUE, "wallet");
    expect(rest).toEqual([]);
    expect(a).toMatchObject({ type: "bkprem-client-pay", invoiceId: DUE,
      amount: inv().dueFils, instalmentN: null, method: "wallet" });
  });

  it("an invoice that is not theirs, or is paid, does nothing", () => {
    const other = book.invoices.find((i) => i.clientId !== OWN
      && i.status === "overdue")!;
    expect(act(other.id, "card")).toEqual([]);
    expect(act("inv-0084", "card")).toEqual([]);
    expect(act("nonsense", "instalment")).toEqual([]);
  });

  it("instalments: a plan of three, then the first instalment", () => {
    const [plan, first] = act(DUE, "instalment");
    expect(plan).toMatchObject({ type: "bkprem-plan-new", n: 3 });
    expect(first).toMatchObject({ type: "bkprem-client-pay",
      instalmentN: 1, method: "instalment" });
  });
});

describe("Send app invite follows payment", () => {
  const omar = book.clients.find((c) => c.name === "Omar Aziz")!;
  /** The demo client before the first premium was paid. */
  const NEXT = "inv-0084";
  const unpaid = { ...book, payments: book.payments.filter((p) =>
    p.invoiceId !== NEXT), invoices: book.invoices.map((i) => i.id === NEXT
    ? { ...i, status: "invoiced" as const } : i) };
  const total = book.invoices.find((i) => i.id === NEXT)!.totalFils;
  const pay = (n: number | null, amount: bigint): BkPrem =>
    apply(n === null ? NONE : apply(NONE, { type: "bkprem-plan-new",
      invoiceId: NEXT, n: 3, firstDue: book.today, stamp }),
    { type: "bkprem-client-pay", invoiceId: NEXT, amount: fils(amount),
      instalmentN: n, method: n === null ? "card" : "instalment",
      url: "u", stamp });

  it("is not offered to a client with nothing paid", () => {
    expect(hasPaid(book, omar.id)).toBe(false);
    expect(hasPaid(unpaid, OWN)).toBe(false);
  });

  it("is offered once the premium is paid in full", () => {
    expect(hasPaid(withReceipts(unpaid, pay(null, total)), OWN)).toBe(true);
  });

  it("is offered after the first instalment of a plan", () => {
    expect(hasPaid(withReceipts(unpaid, pay(1, total / 3n)), OWN))
      .toBe(true);
  });

  it("is not offered after a part payment with no plan", () => {
    expect(hasPaid(withReceipts(unpaid, pay(null, total / 3n)), OWN))
      .toBe(false);
  });
});

describe("the client's own motor claim", () => {
  const sc = scope();
  const pol = claimablePolicies(book as never).find((p) =>
    p.clientId === OWN)!;
  const fresh = () => newCase("mc-1", "MC-0001", pol.id);
  const found = { date: book.today, reportNumber: "R-1", plate: "A 1",
    fault: "green" } as const;
  const ready = () => {
    let c = fresh();
    c = setAccount(c, { what: "Hit from behind at a junction",
      on: book.today, place: "Sheikh Zayed Road" }, book.today).next;
    c = readReport(c, found).next;
    for (const a of PHOTO_ANGLES) c = addPhoto(c, a).next;
    return setRequest(c, "repair").next;
  };

  it("needs what happened, the report, six photos and a request", () => {
    expect(clientBlockers(fresh())).toEqual(["Say what happened",
      "Read the sample police report", "6 photos still missing",
      "Say what you need"]);
    expect(clientBlockers(ready())).toEqual([]);
  });

  it("checks the account of the accident", () => {
    expect(accountErrors({ what: "x", on: "", place: " " }, book.today))
      .toHaveLength(3);
    expect(accountErrors({ what: "A long enough account", on: "2999-01-01",
      place: "Dubai" }, book.today)).toEqual(["The date cannot be in the "
      + "future"]);
    expect(() => setAccount(fresh(), { what: "", on: "", place: "" },
      book.today)).toThrow();
  });

  it("submitting makes a submitted claim for the handler, not routed", () => {
    const s = clientSubmit(ready(), book.today, "Client");
    expect(s.step).toBe("submitted");
    expect(s.next).toMatchObject({ submittedOn: book.today, route: null,
      fromClient: true });
    expect(s.next.outbox[0]?.text).toContain("Your handler checks it today");
    expect(() => clientSubmit(fresh(), book.today, "Client")).toThrow();
  });

  it("shows on the client's list as submitted, and on the desk", () => {
    const done = clientSubmit(ready(), book.today, "Client").next;
    const story = { [done.id]: done, draft: { ...fresh(), id: "mc-2",
      submittedOn: null } };
    const mine = withStoryClaims(sc, story);
    const c = mine.claims.find((x) => x.id === done.id)!;
    expect(c).toMatchObject({ status: "submitted", kind: "motor",
      policyId: pol.id });
    expect(mine.claims.some((x) => x.id === "mc-2")).toBe(false);
    const desk = storyClaims(book as never, story);
    expect(desk).toHaveLength(1);
    expect(desk[0]).toMatchObject({ status: "submitted", kind: "motor",
      claimNo: "MC-0001" });
  });

  it("never lists a claim on someone else's policy", () => {
    const theirs = claimablePolicies(book as never).find((p) =>
      p.clientId !== OWN && !sc.policies.some((q) => q.id === p.id))!;
    const x: StoryClaim = { id: "mc-9", claimNo: "MC-0009",
      policyId: theirs.id, submittedOn: book.today, route: null };
    expect(withStoryClaims(sc, { "mc-9": x })).toBe(sc);
  });
});

describe("certificates and the invite read the real premium state", () => {
  it("a certificate waits for payment, in full or the first instalment",
    () => {
      expect(certificateReady(scope(), "pol-076")).toBe(true);
      expect(certificateReady(scope(), "pol-082")).toBe(false);
      const s0 = apply(NONE, { type: "bkprem-client-pay", invoiceId: DUE,
        amount: inv().dueFils, instalmentN: null, method: "card",
        url: "u", stamp });
      expect(certificateReady(scope(withReceipts(book, s0)), "pol-082"))
        .toBe(true);
      const acts = payActions(scope(), { type: "portal-pay",
        invoiceId: DUE, amountFils: inv().dueFils, method: "instalment" },
      stamp, 0);
      const s1 = acts.reduce(apply2, NONE);
      expect(certificateReady(scope(withReceipts(book, s1)), "pol-082"))
        .toBe(true);
    });

  it("an overdue premium means the household is not invite-ready", () => {
    expect(hasOverdue(book, OWN)).toBe(true);
    expect(inviteReady(book, OWN)).toBe(false);
    const s = apply(NONE, { type: "bkprem-client-pay", invoiceId: DUE,
      amount: inv().dueFils, instalmentN: null, method: "card", url: "u",
      stamp });
    expect(inviteReady(withReceipts(book, s), OWN)).toBe(true);
  });
});

describe("the client's medical claim is kept in the story", () => {
  const medPol = scope().policies.find((p) => p.line === "medical")!;
  const sent = (s: DemoState): DemoState => reduceBrokerPortal(s, {
    type: "portal-claim-start", policyId: medPol.id, person: "Faisal",
    amountFils: fils(125_050n), treatedOn: book.today,
    filedOn: book.today });
  const after = sent({ ...INITIAL, ...BROKER_PORTAL_INITIAL });

  it("is stored with a number, and logged without the amount", () => {
    expect(after.brokerPortalClaims).toHaveLength(1);
    expect(after.brokerPortalClaims[0]).toMatchObject({
      claimNo: "CLM-APP-0001", policyId: medPol.id });
    expect(JSON.stringify(after.brokerPortalLog)).not.toContain("125050");
    expect(sent(after).brokerPortalClaims[1]?.claimNo)
      .toBe("CLM-APP-0002");
  });

  it("shows on the client's list, the medical list and the desk", () => {
    const mine = withStoryClaims(scope(), {}, after.brokerPortalClaims);
    expect(mine.claims[0]).toMatchObject({ status: "submitted",
      kind: "medical_reimbursement", claimedFils: 125_050n });
    const extra = storyMedicalClaims(book as never,
      after.brokerPortalClaims);
    expect(extra[0]).toMatchObject({ status: "submitted",
      claimNo: "CLM-APP-0001" });
    const rows = medicalClaimRows(book as never, extra);
    expect(rows.some((r) => r.claimNo === "CLM-APP-0001"
      && r.status === "submitted")).toBe(true);
    expect(rows.length).toBe(medicalClaimRows(book as never).length + 1);
  });

  it("is not added for someone else's policy", () => {
    const other = book.policies.find((p) => p.kind.startsWith("medical")
      && p.clientId !== OWN && !scope().policies.some((q) =>
        q.id === p.id))!;
    const x = { ...after.brokerPortalClaims[0]!, policyId: other.id };
    expect(withStoryClaims(scope(), {}, [x])).toStrictEqual(scope());
  });
});
