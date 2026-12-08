/**
 * The fixed sentences of a customer's answers (the words file for
 * me-cover.ts). British spelling; no promise; no medical advice.
 */
export const A = {
  addCar: "To add a car, message your handler with the plate, the year " +
    "and the registration card, and the date you want cover to start. " +
    "Your handler asks the insurer for the change; your premium may " +
    "change.",
  renewHow: "Your account handler will contact you before the end " +
    "date to go through your renewal. To make it quick, have your " +
    "Emirates ID, your registration card (for a car) and any change " +
    "ready, such as a new car or a new family member.",
  noSpouse: (name: string): string =>
    `No spouse is listed on ${name}. To add one, message your handler.`,
  noChild: (name: string): string =>
    `No child is listed on ${name}. To add one, message your handler.`,
  listed: (who: string, how: string, name: string): string =>
    `${who} is listed as ${how} on ${name}.`,
  members: (name: string): string => `Members on ${name}:`,
  deductible: "Deductible",
  coPay: (pct: string): string =>
    `Co-pay on outpatient visits: ${pct}.`,
  excess: "Excess on a claim",
  atFault: "It applies when you are at fault.",
  always: "It applies on every claim.",
  nothing: "You have nothing to pay right now.",
  ends: (name: string, when: string): string =>
    `${name} ends on ${when}.`,
  title: (name: string, insurer: string): string =>
    `${name}, with ${insurer}:`,
  nobody: "Nobody is listed on your medical policy.",
} as const;

/** How a member is described in "X is listed as ... on ...". */
export const RELATION: Record<string, string> = {
  "policy holder": "the policy holder", spouse: "your spouse",
  child: "your child" };
