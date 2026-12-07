/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: ["broker-fleets.list"],
  sections: ["broker-fleets"],
  itemKinds: [],
  fixKinds: [],
  reducers: ["broker-fleet-renew", "broker-fleet-renew-undo",
    "broker-fleet-endorse", "broker-fleet-advance",
    "broker-fleet-endorse-undo"],
  audits: ["broker-fleet-renew", "broker-fleet-renew-undo",
    "broker-fleet-endorse", "broker-fleet-advance",
    "broker-fleet-endorse-undo"],
  stateKeys: ["brokerFleetRenewals", "brokerFleetEndorsements",
    "nextFleetEndorsement"],
  slices: 1,
};
