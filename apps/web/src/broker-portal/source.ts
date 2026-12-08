/**
 * The only file of this module that imports the broker data set (the
 * boundaries test lists it). Everything else reads through here.
 */
import { addDays, diffDays }
  from "@payroll/demo-data/broker/dates";
import { FACILITY_DETAIL, NETWORK_GARAGES, PHARMACIES, SPECIALTIES }
  from "@payroll/demo-data/broker/extra-w15b";
import { IN_FORCE }
  from "@payroll/demo-data/broker/types";
import type { NetworkGarage, Settlement, Specialty }
  from "@payroll/demo-data/broker/extra-w15b";
import type { AddOnKind, BrokerBook, BrokerLine, Channel, ClaimKind,
  CoverLine, HomeDetails,
  ClaimState, DocumentKind, Emirate, InvoiceKind, MedicalPlan,
  MotorPolicyTerms, MotorRating, NetworkTier, PaymentMethod, PolicyKind,
  PolicyStatus, Vehicle, VehicleClass }
  from "@payroll/demo-data/broker/types";

export { FACILITY_DETAIL, IN_FORCE, NETWORK_GARAGES, PHARMACIES, SPECIALTIES,
  addDays, diffDays };
export type { AddOnKind, BrokerBook, BrokerLine, Channel, ClaimKind,
  CoverLine, HomeDetails,
  ClaimState, DocumentKind, Emirate, InvoiceKind, MedicalPlan,
  MotorPolicyTerms, MotorRating, NetworkGarage, NetworkTier, PaymentMethod,
  PolicyKind, PolicyStatus, Settlement, Specialty, Vehicle, VehicleClass };
