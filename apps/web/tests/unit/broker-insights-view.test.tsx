import { PACKS, resolvePack } from "@payroll/tenant";
import { cleanup, fireEvent, render, screen, waitFor }
  from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { BrokerInsightsView }
  from "../../src/broker-insights/BrokerInsightsView";
import { AREAS } from "../../src/broker-insights/areas";
import type { Role } from "../../src/demo/state";
import { DemoProvider } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { roleAllows } from "../../src/nav/registry";
import { setTenantConfig } from "../../src/tenant/tenant";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";

/**
 * The broker's book and scores page: the seats that may open it see the
 * figures, every other seat is refused (a security check for the rule),
 * and a bank company has no such area at all.
 */
const proto = HTMLDialogElement.prototype;
proto.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
proto.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute("open");
};

const use = (id: string): void => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error("pack");
  setTenantConfig(r.config);
};

const show = (role: Role, hide = false) => render(
  <LocaleProvider><DemoProvider source={source}><ToastProvider>
    <As role={role} hide={hide}><BrokerInsightsView rest={[]} /></As>
  </ToastProvider></DemoProvider></LocaleProvider>);

beforeEach(() => use("sahra"));
afterEach(() => { cleanup(); setTenantConfig(null); });

describe("who may open Book and scores", () => {
  const area = AREAS[0]!;
  it("the principal broker and the sales manager may", () => {
    expect(roleAllows(area, "gm")).toBe(true);
    expect(roleAllows(area, "manager")).toBe(true);
  });

  it("the producer, HR and IT seats may not", () => {
    for (const r of ["employee", "hr", "it"] as const) {
      expect([r, roleAllows(area, r)]).toEqual([r, false]);
    }
  });

  it("a refused seat sees the refusal, not a figure", async () => {
    for (const r of ["employee", "it"] as const) {
      show(r);
      await waitFor(() => expect(screen.getByText(
        "You cannot open this page.")).toBeTruthy());
      expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
      cleanup();
    }
  });
});

describe("the page", () => {
  it("shows the heading, the tiles and a table of the book", async () => {
    show("gm");
    await waitFor(() => expect(screen.getByRole("heading", { level: 1,
      name: "Book and scores" })).toBeTruthy());
    expect(screen.getByText("In-force premium")).toBeTruthy();
    expect(screen.getAllByTestId("bi-row").length).toBeGreaterThan(12);
    expect(screen.getAllByRole("button", { name: /In-force premium/ })
      .length).toBeGreaterThan(0);
  });

  it("each view opens and shows its rows", async () => {
    show("manager");
    await waitFor(() => expect(screen.getByRole("radio",
      { name: "Lead scores" })).toBeTruthy());
    for (const name of ["Insurers", "Retention", "Cash flow",
      "Lead scores", "Renewal risk", "Cross-sell"]) {
      fireEvent.click(screen.getByRole("radio", { name }));
      await waitFor(() => expect(screen.getByRole("region", { name }))
        .toBeTruthy());
      expect(screen.getAllByTestId("bi-row").length).toBeGreaterThan(0);
    }
  });

  it("Hide amounts masks the money on the page", async () => {
    const open = show("gm");
    await waitFor(() => expect(screen.getByText("In-force premium"))
      .toBeTruthy());
    expect(document.body.textContent).toMatch(/AED\s?[\d,]+/);
    open.unmount();
    show("gm", true);
    await waitFor(() => expect(screen.getByText("In-force premium"))
      .toBeTruthy());
    expect(document.body.textContent).not.toMatch(/AED\s?[\d,]+/);
  });
});
