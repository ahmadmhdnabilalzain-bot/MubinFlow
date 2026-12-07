/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: ["broker-client.access"],
  sections: ["client", "client-invite", "broker-access"],
  reducers: ["broker-invite-send", "broker-invite-open",
    "broker-invite-setup"],
  stateKeys: ["brokerInvites", "clientId"],
  slices: 1,
};
