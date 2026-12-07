/**
 * Supplement for the quotation builder (session W12b): the rating
 * inputs the F0b tables do not carry. SAMPLE figures, fictional and
 * deterministic, plain numbers (the web adapter turns them into fils
 * with the engine). Each insurer differs a little so the panel reads
 * as a panel. Imported by its own path:
 * `@payroll/demo-data/broker/extra-W12b`.
 */

export interface MotorExtras {
  /** Factors in basis points (10000 = x1.00). */
  useBp: { private: number; business: number; hire: number };
  /** Emirate factors by stored key; a missing emirate is x1.00. */
  emirateBp: Readonly<Record<string, number>>;
  /** Oldest vehicle in years this insurer rates. */
  maxVehicleAge: number;
  /** Vehicle age from N years old up: factor. */
  vehicleAgeBp: readonly { fromYears: number; factorBp: number }[];
  /** Extra excess in whole dirhams for a driver under 25. */
  youngDriverExtraExcessAed: number;
}

const AGE_STEPS = [
  { fromYears: 5, factorBp: 9800 }, { fromYears: 8, factorBp: 9500 },
] as const;

export const MOTOR_EXTRAS: Readonly<Record<string, MotorExtras>> = {
  "ins-najma": { useBp: { private: 10000, business: 11000, hire: 13000 },
    emirateBp: { dubai: 10000, abu_dhabi: 9800, sharjah: 9500 },
    maxVehicleAge: 15, vehicleAgeBp: AGE_STEPS,
    youngDriverExtraExcessAed: 500 },
  "ins-wahat": { useBp: { private: 10000, business: 10800, hire: 12500 },
    emirateBp: { dubai: 10200, abu_dhabi: 10000, sharjah: 9600 },
    maxVehicleAge: 12, vehicleAgeBp: AGE_STEPS,
    youngDriverExtraExcessAed: 750 },
  "ins-sadaf": { useBp: { private: 10000, business: 11500, hire: 14000 },
    emirateBp: { dubai: 10000, abu_dhabi: 9900, sharjah: 9400 },
    maxVehicleAge: 10, vehicleAgeBp: AGE_STEPS,
    youngDriverExtraExcessAed: 500 },
  "ins-ofuq": { useBp: { private: 10000, business: 10500, hire: 12000 },
    emirateBp: { dubai: 9900, abu_dhabi: 9700, sharjah: 9300 },
    maxVehicleAge: 8, vehicleAgeBp: AGE_STEPS,
    youngDriverExtraExcessAed: 1000 },
  "ins-mizan": { useBp: { private: 10000, business: 11200, hire: 13500 },
    emirateBp: { dubai: 10100, abu_dhabi: 10000, sharjah: 9500 },
    maxVehicleAge: 12, vehicleAgeBp: AGE_STEPS,
    youngDriverExtraExcessAed: 500 },
};

export interface MedicalExtras {
  /** Emirate factors by stored key (basis points). */
  emirateBp: Readonly<Record<string, number>>;
  /** A group plan: fewest members and the discount tiers. */
  groupMinMembers: number;
  groupDiscounts: readonly { minMembers: number; discountBp: number }[];
}

export const MEDICAL_EXTRAS: MedicalExtras = {
  emirateBp: { dubai: 10000, abu_dhabi: 9800, sharjah: 9200 },
  groupMinMembers: 5,
  groupDiscounts: [
    { minMembers: 5, discountBp: 500 }, { minMembers: 20, discountBp: 1000 },
    { minMembers: 50, discountBp: 1500 },
  ],
};
