/** Module-level state in this folder, read by module-state.test.ts. */
export default {
  "src/broker-client/viewer.ts": "the broker's book and each client's " +
    "scope, built from fixed seeds (pure, never changed); a loader cache. " +
    "A client made by the public journey has a scope keyed by how many " +
    "journeys the story holds, so a later purchase is read afresh",
} as Record<string, string>;
