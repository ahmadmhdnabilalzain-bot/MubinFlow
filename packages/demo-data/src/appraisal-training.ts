import { content } from "./workforce";

/**
 * The courses a person may ask for in a self review, and the list the
 * seed draws its training wishes from. Its own file (a data file is
 * imported by its own path, never added to the barrel). The broker
 * has its own words (broker-content/appraisal.ts); every other
 * workforce reads this list unchanged.
 */
const SHIPPED_TRAINING = ["Excel for reporting", "Customer conversations",
  "Risk and controls refresher", "Leading a small team",
  "Presenting to managers"];

export const apprTrainingChoices = (): readonly string[] =>
  content("apprTraining", SHIPPED_TRAINING);
