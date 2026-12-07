import type { Answers } from "./model";

/**
 * The simple health declaration: fictional yes/no questions. Any "yes"
 * means the insurer looks at the application first, so the policy is
 * "With the insurer for review" and is not issued at once. A person
 * cannot go on until every question is answered.
 */
export interface Question {
  id: string;
  text: string;
}

export const QUESTIONS: readonly Question[] = [
  { id: "treated", text: "In the last 12 months, has anyone to be " +
    "covered stayed in hospital or been treated for a condition that " +
    "is still being treated?" },
  { id: "regular", text: "Does anyone to be covered take medicines " +
    "every day for a long-term condition?" },
  { id: "pregnant", text: "Is anyone to be covered pregnant now, or " +
    "expecting to be within the next 12 months?" },
  { id: "planned", text: "Is anyone to be covered waiting for an " +
    "operation, a scan or a test?" },
  { id: "declined", text: "Has any health cover for anyone to be " +
    "covered ever been refused, or offered only with extra terms?" },
];

/** True when every question has an answer. */
export const complete = (a: Answers): boolean =>
  QUESTIONS.every((q) => a[q.id] === "yes" || a[q.id] === "no");

/** True when any answer is "yes": the insurer looks first. */
export const needsReview = (a: Answers): boolean =>
  QUESTIONS.some((q) => a[q.id] === "yes");
