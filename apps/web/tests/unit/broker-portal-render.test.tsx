import {
  cleanup, fireEvent, render, screen, within,
} from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import {
  DEMO_HOUSEHOLD_ID, MyCover, MyNetwork, PortalClaims, PortalDocuments,
  PortalHome, PortalMessages, PortalPayments, scopeFor,
} from "../../src/broker-portal";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();
vi.setConfig({ testTimeout: 30_000 });
afterEach(cleanup);

const book = buildBrokerBook();
const scope = scopeFor(book, DEMO_HOUSEHOLD_ID)!;

function Seat(p: { hide?: boolean; children: ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "sign-in", role: "employee", meId: null,
      seatGrants: [], readOnly: false } as never);
    if (p.hide === true) dispatch({ type: "toggle-amounts" });
    setReady(true);
  }, [dispatch, p.hide]);
  return ready ? <>{p.children}</> : null;
}

function show(page: ReactNode, hide = false) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider><Seat hide={hide}>{page}</Seat></ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

const PAGES: { name: string; heading: RegExp; node: () => ReactNode }[] = [
  { name: "home", heading: /^Welcome,/,
    node: () => <PortalHome scope={scope} /> },
  { name: "cover", heading: /^My cover$/,
    node: () => <MyCover scope={scope} book={book} /> },
  { name: "network", heading: /^My network$/,
    node: () => <MyNetwork scope={scope} book={book} /> },
  { name: "claims", heading: /^Claims$/,
    node: () => <PortalClaims scope={scope} /> },
  { name: "payments", heading: /^Payments$/,
    node: () => <PortalPayments scope={scope} /> },
  { name: "documents", heading: /^Documents$/,
    node: () => <PortalDocuments scope={scope} /> },
  { name: "messages", heading: /^Messages$/,
    node: () => <PortalMessages scope={scope} /> },
];

describe("client portal pages render", () => {
  for (const pg of PAGES) {
    it(`${pg.name}: heading, no leaked broker words`, async () => {
      const { container } = show(<>{pg.node()}</>);
      expect(await screen.findByRole("heading", { level: 1,
        name: pg.heading })).toBeTruthy();
      const text = container.textContent ?? "";
      expect(text).not.toMatch(/commission|brokerage|producer|approved/i);
      expect(text).not.toMatch(/payroll|salary/i);
      for (const c of book.clients) {
        if (!scope.people.some((x) => x.id === c.id)) {
          expect(text.includes(c.name)).toBe(false);
        }
      }
    });
  }

  it("payments: shows a real figure, masked by Hide amounts", async () => {
    const open = scope.invoices.find((i) => !i.paid)!;
    const a = show(<PortalPayments scope={scope} />);
    await screen.findByRole("heading", { level: 1, name: /^Payments$/ });
    expect(a.container.textContent).toMatch(/AED/);
    expect(a.container.textContent).toContain(open.invoiceNo);
    expect(a.container.textContent).toMatch(/\d{1,3}(,\d{3})*\.\d\d/);
    cleanup();
    const b = show(<PortalPayments scope={scope} />, true);
    await screen.findByRole("heading", { level: 1, name: /^Payments$/ });
    expect(b.container.textContent).not.toMatch(/\d{1,3}(,\d{3})*\.\d\d/);
  });

  it("cover: SAMPLE terms and a SAMPLE card per insured", async () => {
    const { container } = show(<MyCover scope={scope} book={book} />);
    await screen.findByRole("heading", { level: 1, name: /^My cover$/ });
    expect(container.textContent).toMatch(/SAMPLE - fictional/);
    expect(screen.getAllByTestId("insurance-card").length)
      .toBeGreaterThan(0);
  });

  it("claims: a motor claim shows a placeholder until W13a", async () => {
    show(<PortalClaims scope={scope} />);
    fireEvent.click(await screen.findByRole("button",
      { name: "Motor accident" }));
    expect(screen.getByText(/motor claim form/i)).toBeTruthy();
  });

  it("claims: a medical claim needs a bill, then is sent", async () => {
    const seen: string[] = [];
    show(<PortalClaims scope={scope}
      onAction={(a) => seen.push(a.type)} />);
    fireEvent.click(await screen.findByRole("button",
      { name: "Medical bill" }));
    fireEvent.click(screen.getByRole("button", { name: "Send claim" }));
    expect(screen.getByRole("alert").textContent).toMatch(/amount/i);
    fireEvent.change(screen.getByLabelText(/Amount on the bill/),
      { target: { value: "450" } });
    fireEvent.click(screen.getByRole("button", { name: "Send claim" }));
    expect(screen.getByRole("alert").textContent).toMatch(/Attach/);
    fireEvent.click(screen.getByLabelText(/Attach the bill/));
    fireEvent.click(screen.getByRole("button", { name: "Send claim" }));
    expect(seen).toEqual(["portal-claim-start"]);
    expect(screen.getAllByText("Medical reimbursement").length)
      .toBeGreaterThan(0);
  });

  it("payments: paying by link records the demo payment", async () => {
    const seen: string[] = [];
    show(<PortalPayments scope={scope}
      onAction={(a) => seen.push(a.type)} />);
    await screen.findByRole("heading", { level: 1, name: /^Payments$/ });
    const first = screen.getAllByRole("button", { name: "Pay by link" })[0]!;
    fireEvent.click(first);
    expect(screen.getByText(/card, wallet or instalments/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Card" }));
    // CP1: a review comes first; nothing is recorded until confirmed.
    expect(seen).toEqual(["portal-pay-link-open"]);
    fireEvent.click(screen.getByRole("button", { name: "Confirm payment" }));
    expect(seen).toEqual(["portal-pay-link-open", "portal-pay"]);
  });

  it("messages: a sent message joins the conversation", async () => {
    show(<PortalMessages scope={scope} />);
    await screen.findByRole("heading", { level: 1, name: /^Messages$/ });
    fireEvent.change(screen.getByLabelText(/Write to your account/),
      { target: { value: "Please send my certificate" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    const chat = screen.getByText(/Please send my certificate/);
    expect(within(chat.parentElement as HTMLElement)).toBeTruthy();
  });
});
