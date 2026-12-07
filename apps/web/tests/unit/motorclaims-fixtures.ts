import { fils, parseAed } from "@payroll/engine";
import type {
  AccidentFacts, MotorPolicyTerms,
} from "../../src/motorclaims";

export const TERMS: MotorPolicyTerms = {
  repairType: "network-garage",
  excess: parseAed("500"),
  excessAppliesWhenNotAtFault: false,
  replacementCar: true,
  roadsideHelp: false,
  cashSettlementAllowed: true,
  insurerAgreementNeededFirst: true,
  depreciation: [
    { fromAgeYears: 3, rateBps: 2000 },
    { fromAgeYears: 0, rateBps: 1000 },
    { fromAgeYears: 6, rateBps: 3000 },
  ],
  insuredValue: parseAed("100000"),
  startDate: "2026-01-01",
  endDate: "2026-12-31",
  premium: parseAed("3650"),
};

export const FACTS: AccidentFacts = {
  date: "2026-06-10",
  reportNumber: "R-1",
  plate: "A 12345",
  fault: "red",
  photos: {},
  financed: false,
};

export const withTerms = (p: Partial<MotorPolicyTerms>): MotorPolicyTerms =>
  ({ ...TERMS, ...p });
export const withFacts = (p: Partial<AccidentFacts>): AccidentFacts =>
  ({ ...FACTS, ...p });
export { fils };
