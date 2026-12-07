import type { Fils } from "@payroll/engine";

/**
 * The simulated payment-link provider: ONE interface, ONE Demo
 * connector. It never contacts anyone: a link is a fictional address
 * that leads nowhere and "paying" it is a button in this demo.
 */
export const PROVIDER_NAME = "Demo: payment links";
export const PROVIDER_METHODS = "card, wallet or instalments";

export type LinkMethod = "card" | "wallet" | "instalment";
export const LINK_METHODS: readonly LinkMethod[] =
  ["card", "wallet", "instalment"];

export interface LinkRequest {
  /** The sequence number of the link in this story (1, 2, ...). */
  n: number;
  invoiceNo: string;
  amount: Fils;
}

export interface LinkOffer {
  url: string;
  amount: Fils;
  methods: readonly LinkMethod[];
}

/** The one interface every provider (here, only the Demo) speaks. */
export interface PaymentLinkProvider {
  readonly name: string;
  create(r: LinkRequest): LinkOffer;
}

export const demoProvider: PaymentLinkProvider = {
  name: PROVIDER_NAME,
  create: (r) => ({
    url: `https://pay.demo.example/l/${String(r.n).padStart(3, "0")}-${
      r.invoiceNo.slice(-5)}`,
    amount: r.amount, methods: LINK_METHODS,
  }),
};
