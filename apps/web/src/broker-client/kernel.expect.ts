/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: ["broker-client.access"],
  sections: ["client", "client-invite", "broker-access"],
  reducers: ["broker-invite-send", "broker-invite-open",
    "broker-invite-ready", "broker-invite-signed-in"],
  stateKeys: ["brokerInvites", "clientId", "contactId"],
  slices: 1,
};
