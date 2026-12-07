/**
 * The renewals page and the screens it links to. Every section a broker
 * module adds is prefixed `broker-` (the broker edition rule), so the
 * page is `#/broker/renewals`. The two links out go to W1 (client 360,
 * `#/broker/clients/<id>`) and W12b (quotation builder,
 * `#/broker/quotes/new?renew=<policy>`).
 */
export const RENEWALS_SECTION = "broker-renewals" as const;

export const clientHref = (clientId: string): string =>
  `#/broker/clients/${clientId}`;

export const renewQuoteHref = (policyId: string): string =>
  `#/broker/quotes/new?renew=${encodeURIComponent(policyId)}`;

/** Where the bell and To-do rows open: the renewals page. */
export const RENEWALS_HREF = "#/broker/renewals";
