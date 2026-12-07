/** What this module adds, read by kernel-registry.test.ts. */
export default {
  reducers: ["portal-claim-start", "portal-pay-link-open", "portal-pay",
    "portal-document-download", "portal-message-send"],
  stateKeys: ["brokerPortalLog", "brokerPortalClaims"],
  slices: 1,
};
