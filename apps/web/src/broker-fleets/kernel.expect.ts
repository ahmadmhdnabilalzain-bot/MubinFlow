/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: ["broker-fleets.list"],
  sections: ["broker-fleets"],
  itemKinds: [],
  fixKinds: [],
  reducers: ["broker-fleet-renew", "broker-fleet-renew-undo"],
  audits: ["broker-fleet-renew", "broker-fleet-renew-undo"],
  stateKeys: ["brokerFleetRenewals"],
  slices: 1,
};
