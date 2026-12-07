/**
 * The renewals page and the screens it links to. Every section a broker
 * module adds is prefixed `broker-` (the broker edition rule), so the
 * page is `#/broker-renewals`. The two links out are owned by W1 (client
 * 360, `broker-clients`) and W12b (quotation builder, `broker-quotes`);
 * until they land, these targets are not yet routes.
 */
export const RENEWALS_SECTION = "broker-renewals" as const;

export const clientHref = (clientId: string): string =>
  `#/broker-clients/${clientId}`;

export const renewQuoteHref = (policyId: string): string =>
  `#/broker-quotes/new?renew=${encodeURIComponent(policyId)}`;
