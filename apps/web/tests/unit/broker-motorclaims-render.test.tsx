import { cleanup, configure, fireEvent, render, screen, waitFor, within }
  from "@testing-library/react";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { useEffect, useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { todayOf } from "../../src/clock/model";
import { ReimburseClaim }
  from "../../src/broker-motorclaims/reimburse/ReimburseClaim";
import { motorCase, type LoadedIn }
  from "../../src/broker-motorclaims/reimburse/case";
import { ClaimPage } from "../../src/broker-motorclaims/ClaimPage";
import { baseCase, link } from "../../src/broker-motorclaims/source";
import { TotalLossClaim }
  from "../../src/broker-motorclaims/total-loss/TotalLossClaim";
import { figures } from "../../src/broker-motorclaims/total-loss/settle";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { formatMoney } from "../../src/i18n/format";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { REIMBURSEMENT_DOCS } from "../../src/motorclaims";
import { ToastProvider } from "../../src/ui/Toast";
import { useFreshStory } from "../helpers/story";

useFreshStory();
configure({ asyncUtilTimeout: 8000 });
afterEach(cleanup);

const book = buildBrokerBook();
const source = buildDemoSource();
/** The demo clock, as the screens read it. */
const TODAY = todayOf(source.at({}));
const SLOW = 30000;

/** The claim page's own loaded value, built by W13a's source file. */
const loadedOf = (claimId: string): LoadedIn => {
  const claim = book.claims.find((c) => c.id === claimId)!;
  const linked = link(book, claim.policyId, claim)!;
  return { linked, c: { id: claim.id, claimNo: claim.claimNo,
    report: null } };
};
/** Claims on the garage route: the data set holds no cash or total loss
 * state for them, so these two screens open at the start. */
const motor = book.claims.filter((c) => c.kind === "motor"
  && c.motor?.route === "garage");
const cashOk = (id: string): boolean =>
  loadedOf(id).linked.terms.cashSettlementAllowed;
/** A motor claim whose policy allows cash settlement, and one that
 * does not. */
const CASH = loadedOf(motor.find((c) => cashOk(c.id))!.id);
const NO_CASH = loadedOf(motor.find((c) => !cashOk(c.id))!.id);
const CLAIM = loadedOf(motor[0]!.id);
const kOf = (l: LoadedIn) => motorCase(l, TODAY);

function As(p: { role: Role; hide?: boolean; children: React.ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "sign-in", role: p.role, meId: null } as never);
    if (p.hide === true) dispatch({ type: "toggle-amounts" });
    setReady(true);
  }, [dispatch, p.role, p.hide]);
  return ready ? <>{p.children}</> : null;
}

const show = (ui: React.ReactNode, role: Role = "gm", hide = false) =>
  render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider><As role={role} hide={hide}>{ui}</As></ToastProvider>
      </DemoProvider>
    </LocaleProvider>);

const text = (): string => document.body.textContent ?? "";
const press = (name: RegExp | string) =>
  fireEvent.click(screen.getByRole("button", { name }));

describe("the cash reimbursement screen", () => {
  it("opens with its heading, the claim and the demo line", async () => {
    show(<ReimburseClaim loaded={CLAIM} />);
    const k = kOf(CLAIM);
    await waitFor(() => expect(screen.getByRole("heading", { level: 2,
      name: "Cash reimbursement" })).toBeTruthy());
    expect(text()).toContain(k.claimNo);
    expect(screen.queryAllByRole("heading", { level: 1 })).toHaveLength(0);
    expect(text()).toContain("Demo: the claims desk");
    expect(text()).toContain(k.policyNo);
    expect(text()).toContain(formatMoney(k.claimed!, "en"));
    expect(text()).not.toMatch(/approved/i);
  }, SLOW);

  it("names its state and who acts next; the insurer answers apart",
    async () => {
      show(<ReimburseClaim loaded={CASH} />);
      await waitFor(() => expect(document.querySelector(
        "[data-reimb-state]")?.textContent).toBe("Documents needed"));
      expect(document.querySelector("[data-reimb-next]")?.textContent)
        .toBe("The claims officer collects the missing documents.");
      const k = kOf(CASH);
      if (k.terms.insurerAgreementNeededFirst) {
        press("Yes, the insurer agreed first");
      }
      for (let i = 0; i < 6; i++) {
        fireEvent.click(screen.getAllByRole("button",
          { name: "Mark received" })[0]!);
      }
      await waitFor(() => expect(document.querySelector(
        "[data-reimb-state]")?.textContent).toBe("Documents complete"));
      fireEvent.click(document.querySelector("[data-reimb-submit]")!);
      await waitFor(() => expect(document.querySelector(
        "[data-reimb-state]")?.textContent).toBe("Packet sent"));
      expect(document.querySelector("[data-reimb-next]")?.textContent)
        .toContain("Waiting for the insurer");
      press("Insurer declined");
      await waitFor(() => expect(document.querySelector(
        "[data-reimb-state]")?.textContent).toBe("Declined"));
      expect(document.querySelector("[data-reimb-reply]")?.textContent)
        .toMatch(/^Declined on /);
    }, SLOW);

  it("blocks submit until every document is in, then sends", async () => {
    show(<ReimburseClaim loaded={CASH} />);
    const k = kOf(CASH);
    // Answer the agreement question when the policy asks it.
    const submit = (): HTMLButtonElement => document.querySelector(
      "[data-reimb-submit]") as HTMLButtonElement;
    await waitFor(() => expect(submit()).not.toBeNull());
    expect(submit().disabled).toBe(true);
    expect(text()).toContain("6 of 6 documents still missing");
    if (k.terms.insurerAgreementNeededFirst) {
      press("Yes, the insurer agreed first");
    }
    for (let i = 0; i < REIMBURSEMENT_DOCS.length; i++) {
      expect(submit().disabled).toBe(true);
      fireEvent.click(screen.getAllByRole("button",
        { name: "Mark received" })[0]!);
    }
    await waitFor(() => expect(submit().disabled).toBe(false));
    expect(text()).toContain("All 6 documents are in");
    fireEvent.click(submit());
    await waitFor(() => expect(document.querySelector("[data-reimb-ref]")
      ?.textContent).toMatch(/Tracking reference: PKT-\d{4}-01/));
    expect(text()).toContain(`Packet sent to ${k.insurerName}`);
    press("Take back the submission");
    await waitFor(() => expect(submit()).not.toBeNull());
    expect(document.querySelector("[data-reimb-ref]")).toBeNull();
  }, SLOW);

  it("a claim the policy cannot pay in cash says why", async () => {
    show(<ReimburseClaim loaded={NO_CASH} />);
    await waitFor(() => expect(document.querySelector(
      "[data-reimb-reason]")?.textContent).toBe(
      "The policy does not allow cash settlement."));
    expect(text()).toContain("Not eligible");
    const b = document.querySelector("[data-reimb-submit]") as
      HTMLButtonElement;
    expect(b.disabled).toBe(true);
  }, SLOW);

  it("Hide amounts masks the claimed amount", async () => {
    const k = kOf(CLAIM);
    show(<ReimburseClaim loaded={CLAIM} />, "gm", true);
    await waitFor(() => expect(screen.getByRole("heading",
      { level: 2, name: "Cash reimbursement" })).toBeTruthy());
    expect(text()).not.toContain(formatMoney(k.claimed!, "en"));
    expect(text()).not.toMatch(/\d,\d{3}\.\d{2}/);
  }, SLOW);

  it("the IT seat can read but not change", async () => {
    show(<ReimburseClaim loaded={CLAIM} />, "it");
    await waitFor(() => expect(text()).toContain(
      "This seat can read the claim but not change it."));
    for (const b of screen.getAllByRole("button", {
      name: /Mark received/ })) {
      expect((b as HTMLButtonElement).disabled).toBe(true);
    }
  }, SLOW);

});

describe("the total loss screen", () => {
  it("shows every step of the payout with the figures", async () => {
    const k = kOf(CLAIM);
    const f = figures(k, TODAY);
    show(<TotalLossClaim loaded={CLAIM} />);
    await waitFor(() => expect(screen.getByRole("heading", { level: 2,
      name: "Total loss" })).toBeTruthy());
    expect(screen.queryAllByRole("heading", { level: 1 })).toHaveLength(0);
    const steps = document.querySelector("[data-tl-steps]")!;
    const rows = within(steps as HTMLElement).getAllByRole("listitem");
    expect(rows.map((r) => r.getAttribute("data-key"))).toEqual([
      "insured-value", "depreciation", "excess", "payout"]);
    expect(rows[3]!.textContent).toContain(formatMoney(f.payout.payout,
      "en"));
    expect(text()).toContain("Why this figure");
    expect(text()).toContain("rounded half up");
  }, SLOW);

  it("Hide amounts masks the payout and the unused premium", async () => {
    const k = kOf(CLAIM);
    const f = figures(k, TODAY);
    show(<TotalLossClaim loaded={CLAIM} />, "gm", true);
    await waitFor(() => expect(document.querySelector("[data-tl-steps]"))
      .not.toBeNull());
    expect(text()).not.toContain(formatMoney(f.payout.payout, "en"));
    expect(text()).not.toContain(formatMoney(f.unused.amount, "en"));
    expect(text()).not.toMatch(/\d,\d{3}\.\d{2}/);
  }, SLOW);

  it("blocks settle until answered and done, then makes the lead",
    async () => {
      const k = kOf(CLAIM);
      show(<TotalLossClaim loaded={CLAIM} />);
      const settle = (): HTMLButtonElement => document.querySelector(
        "[data-tl-settle]") as HTMLButtonElement;
      await waitFor(() => expect(settle()).not.toBeNull());
      expect(settle().disabled).toBe(true);
      expect(text()).toContain("Is the vehicle financed?");
      press("Financed");
      expect(settle().disabled).toBe(true);
      expect(text()).toContain("Finance company clearance letter");
      expect(text()).toContain("Spare keys handed over");
      for (let i = 0; i < 3; i++) {
        expect(settle().disabled).toBe(true);
        fireEvent.click(screen.getAllByRole("button",
          { name: "Mark done" })[0]!);
      }
      await waitFor(() => expect(settle().disabled).toBe(false));
      press("Transfer to the replacement policy");
      fireEvent.click(settle());
      await waitFor(() => expect(document.querySelector("[data-tl-lead]")
        ?.textContent).toContain(k.client.name));
      expect(text()).toContain("High priority");
      expect(text()).toContain("Insure the replacement for");
      expect(document.querySelector(`a[href="#/broker/clients/${
        k.client.id}"]`)).not.toBeNull();
      expect(document.querySelector("[data-tl-state]")?.textContent)
        .toBe("Settled");
      press("Close the claim");
      await waitFor(() => expect(document.querySelector(
        "[data-tl-state]")?.textContent).toBe("Closed"));
      expect(document.querySelector("[data-tl-closed]")?.textContent)
        .toMatch(/^Closed /);
      expect(screen.queryByRole("button",
        { name: "Take back the settlement" })).toBeNull();
    }, SLOW);

  it("opens at valuation with the next step named", async () => {
    show(<TotalLossClaim loaded={CLAIM} />);
    await waitFor(() => expect(document.querySelector("[data-tl-state]")
      ?.textContent).toBe("Valuation"));
    expect(document.querySelector("[data-tl-next]")?.textContent)
      .toContain("claims officer");
    press("Financed");
    await waitFor(() => expect(document.querySelector("[data-tl-state]")
      ?.textContent).toBe("Checklist"));
  }, SLOW);

  it("not financed needs two items, not three", async () => {
    show(<TotalLossClaim loaded={CLAIM} />);
    await waitFor(() => expect(screen.getByRole("button",
      { name: "Not financed" })).toBeTruthy());
    press("Not financed");
    expect(text()).not.toContain("Finance company clearance letter");
    expect(screen.getAllByRole("button", { name: "Mark done" }))
      .toHaveLength(2);
  }, SLOW);

  it("the unused premium shows the days and the refund choice",
    async () => {
      show(<TotalLossClaim loaded={CLAIM} />);
      const k = kOf(CLAIM);
      const f = figures(k, TODAY);
      await waitFor(() => expect(document.querySelector("[data-tl-days]")
        ?.textContent).toBe(`${f.unused.unusedDays} of ${
        f.unused.totalDays} days unused`));
      expect(screen.getByRole("button", { name: "Refund to the client" }))
        .toBeTruthy();
    }, SLOW);

});

/** A claim the data set says is already past the start. */
const seeded = (l: LoadedIn, claim: object): LoadedIn => ({ ...l,
  linked: { ...l.linked, claim: { ...l.linked.claim!, ...claim } } });

describe("claims the data set already describes", () => {
  it("a reimbursement at packet sent opens there, with its reference",
    async () => {
      const l = seeded(CASH, { status: "packet-sent", handler: "AH-01",
        history: [{ status: "packet-sent", at: "2026-10-20T09:30" }],
        motor: { packetRef: "PKT-7777-01", documents: [
          "police-report", "tax-invoices", "proof-of-payment",
          "before-after-photos", "iban-certificate"].map((kind) =>
          ({ kind, present: true })) } });
      show(<ReimburseClaim loaded={l} />);
      await waitFor(() => expect(document.querySelector(
        "[data-reimb-state]")?.textContent).toBe("Packet sent"));
      expect(document.querySelector("[data-reimb-ref]")?.textContent)
        .toContain("PKT-7777-01");
      press("Insurer paid");
      await waitFor(() => expect(document.querySelector(
        "[data-reimb-state]")?.textContent).toBe("Paid"));
      // The seed was kept: the packet reference is still on the page.
      expect(document.querySelector("[data-reimb-ref]")?.textContent)
        .toContain("PKT-7777-01");
    }, SLOW);

  it("a settled total loss shows the recorded payout and the lead",
    async () => {
      const l = seeded(CLAIM, { status: "settled", handler: "AH-02",
        history: [{ status: "settled", at: "2026-10-10T10:00" }],
        motor: { documents: [{ kind: "spare-keys", present: true }],
          payout: { insuredValueFils: 10000000n, depreciationBps: 2000n,
            depreciationFils: 2000000n, excessFils: 50000n,
            payoutFils: 7950000n } } });
      show(<TotalLossClaim loaded={l} />);
      await waitFor(() => expect(document.querySelector("[data-tl-state]")
        ?.textContent).toBe("Settled"));
      const rows = document.querySelectorAll("[data-tl-steps] li");
      expect(rows[3]!.textContent).toContain(formatMoney(7950000n as never,
        "en"));
      expect(rows[1]!.textContent).toContain("20%");
      expect(document.querySelector("[data-tl-lead]")?.textContent)
        .toContain(CLAIM.linked.client.name);
    }, SLOW);
});

describe("mounted by the broker motor claim page (W13a)", () => {
  /** Puts the claim on a route, as the intake form's submit would. */
  function Routed(p: { route: "reimbursement" | "total-loss" }) {
    const { dispatch } = useDemo();
    const [ready, setReady] = useState(false);
    useEffect(() => {
      const claim = book.claims.find((c) => c.id === CLAIM.c.id)!;
      const real = baseCase(link(book, claim.policyId, claim)!)!;
      dispatch({ type: "brokermc-step", step: "submitted", what: "x",
        next: { ...real, route: p.route, routeReason: "Test route",
          submittedOn: TODAY } } as never);
      setReady(true);
    }, [dispatch, p.route]);
    return ready ? <ClaimPage id={CLAIM.c.id} /> : null;
  }

  it.each([
    ["reimbursement", "Cash reimbursement"],
    ["total-loss", "Total loss"],
  ] as const)("the %s route shows its screen, not the placeholder",
    async (route, heading) => {
      show(<Routed route={route} />);
      const k = kOf(CLAIM);
      await waitFor(() => expect(screen.getByRole("heading", { level: 2,
        name: heading })).toBeTruthy());
      expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
      expect(text()).toContain(k.claimNo);
      expect(text()).not.toContain("built in a separate step");
    }, SLOW);
});
