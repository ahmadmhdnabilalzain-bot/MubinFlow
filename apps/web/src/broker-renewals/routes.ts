/**
 * The renewals page and the screens it links to. The broker shell owns
 * the `broker` route section; this module adds the page `#/broker/renewals`
 * through `pages.tsx`. The two links out go to W1 (client 360,
 * `#/broker/clients/<id>`) and W12b (quotation builder,
 * `#/broker/quotes/new?renew=<policy>`).
 */

export const clientHref = (clientId: string): string =>
  `#/broker/clients/${clientId}`;

export const renewQuoteHref = (policyId: string): string =>
  `#/broker/quotes/new?renew=${encodeURIComponent(policyId)}`;

/** Where the bell and To-do rows open: the renewals page. */
export const RENEWALS_HREF = "#/broker/renewals";
