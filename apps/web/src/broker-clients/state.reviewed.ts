/** Module-level state this module holds, and why it is safe. */
export default {
  "src/broker-clients/source.ts": "the broker data set, built once from " +
    "the package (pure, fixed seeds); never from the story",
} as Record<string, string>;
