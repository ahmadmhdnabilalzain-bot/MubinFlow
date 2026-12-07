/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "broker-claimdesk.board", "broker-claimdesk.inbox",
    "broker-claimdesk.settings",
  ],
  sections: [
    "broker-claimdesk",
  ],
  reducers: [
    "broker-claimdesk-dispatch", "broker-claimdesk-undispatch",
    "broker-claimdesk-followup", "broker-claimdesk-call",
    "broker-claimdesk-file", "broker-claimdesk-unfile",
    "broker-claimdesk-target", "broker-claimdesk-target-undo",
  ],
  stateKeys: [
    "bcdDispatches", "bcdSent", "bcdFollowUps", "bcdCalls", "bcdFiled",
    "bcdTargets",
    "bcdTargetLog", "bcdNext",
  ],
  slices: 1,
};
