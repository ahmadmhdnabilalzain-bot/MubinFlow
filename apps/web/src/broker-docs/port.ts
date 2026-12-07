import type { Channel } from "@payroll/demo-data/broker/types";
import type { OnboardStep } from "./state";

/**
 * The one port for what an onboarding step sends (intake questionnaire,
 * welcome pack, document request). The browser build has the Demo
 * connector only: nothing leaves the product, the receipt is made up,
 * and every screen says so.
 */
export interface OnboardingSender {
  readonly id: string;
  readonly kind: "demo" | "service";
  /** Shown on screen beside every send. */
  readonly statement: string;
  send(req: { step: OnboardStep; channel: Channel; seq: number }):
    { ref: string };
}

export const DEMO_SENDER_STATEMENT = "Demo: messages are simulated; " +
  "nothing is sent to the client.";

const CHANNEL_WORD: Record<Channel, string> = { call: "CAL", sms: "SMS",
  email: "EML", whatsapp: "WAP" };

export const demoSender: OnboardingSender = {
  id: "demo",
  kind: "demo",
  statement: DEMO_SENDER_STATEMENT,
  send: (req) => ({
    ref: `BD-${CHANNEL_WORD[req.channel]}-${String(req.seq).padStart(4,
      "0")}`,
  }),
};
