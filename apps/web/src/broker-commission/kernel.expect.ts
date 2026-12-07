/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "broker-commission.overview", "broker-commission.statements",
    "broker-commission.splits", "broker-commission.expected",
    "broker-commission.vat",
  ],
  sections: [
    "broker-commissions",
  ],
  reducers: [
    "broker-com-resolve", "broker-com-unresolve", "broker-com-sign",
    "broker-com-unsign", "broker-com-receive", "broker-com-unreceive",
  ],
  stateKeys: [
    "brokerComRes", "brokerComSign", "brokerComRecv",
  ],
  slices: 1,
};
