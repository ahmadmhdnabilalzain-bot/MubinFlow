/**
 * The papers a broker asks for, and the fields read from each. One
 * table: the reader, the checks, the screen and the sample pack all
 * take their names from here, so a paper added here appears everywhere.
 */
export type DocKind =
  | "emirates_id" | "licence" | "registration_card" | "test_certificate"
  | "trade_licence" | "passport_visa" | "salary_certificate" | "census"
  | "vehicle_list" | "title_deed" | "tenancy_contract"
  | "asset_schedule" | "civil_defence";

export interface FieldDef {
  key: string;
  label: string;
  /** Printed labels the reader accepts for this field. */
  labels: readonly string[];
  /** A field the paper normally carries; a missing one is asked for. */
  required: boolean;
}

const f = (key: string, label: string, labels: readonly string[],
  required = true): FieldDef => ({ key, label, labels, required });

export const KIND_TITLE: Record<DocKind, string> = {
  emirates_id: "Emirates ID",
  licence: "Driving licence",
  registration_card: "Vehicle registration card",
  test_certificate: "Test certificate",
  trade_licence: "Trade licence",
  passport_visa: "Passport and visa",
  salary_certificate: "Salary certificate",
  census: "Census sheet",
  vehicle_list: "Vehicle list",
  title_deed: "Title deed",
  tenancy_contract: "Tenancy contract",
  asset_schedule: "Location and asset schedule",
  civil_defence: "Civil defence certificate",
};

export const KINDS = Object.keys(KIND_TITLE) as DocKind[];

/** The papers a person or a household uploads to their own file. */
export const CLIENT_KINDS: readonly DocKind[] = ["emirates_id", "licence",
  "registration_card", "test_certificate", "passport_visa",
  "salary_certificate"];

/** What the client app offers on its own Documents page. */
export const PORTAL_KINDS: readonly DocKind[] = CLIENT_KINDS.filter(
  (k) => k !== "salary_certificate");

/** The papers a home buyer uploads: a deed for an owner, a tenancy
 * contract for a tenant. */
export const HOME_KINDS: readonly DocKind[] = ["title_deed",
  "tenancy_contract"];

/** The papers a company uploads to its file. */
export const COMPANY_KINDS: readonly DocKind[] = ["trade_licence", "census",
  "vehicle_list", "registration_card", "test_certificate", "asset_schedule",
  "civil_defence"];

/** The papers a motor claim needs on the file. */
export const CLAIM_KINDS: readonly DocKind[] = ["registration_card",
  "licence", "emirates_id"];

/** Spreadsheets are read by rows, not by printed labels. */
export const SHEET_KINDS: readonly DocKind[] = ["census", "vehicle_list",
  "asset_schedule"];
export const isSheetKind = (k: DocKind): boolean => SHEET_KINDS.includes(k);

export const FIELDS: Record<Exclude<DocKind, "census" | "vehicle_list" |
  "asset_schedule">, readonly FieldDef[]> = {
  emirates_id: [
    f("holder", "Name", ["name", "full name"]),
    f("idNumber", "ID number", ["id number", "emirates id number"]),
    f("nationality", "Nationality", ["nationality"]),
    f("dob", "Date of birth", ["date of birth", "dob"]),
    f("expires", "Expiry date", ["expiry date", "expiry", "expires on"]),
  ],
  licence: [
    f("holder", "Name", ["name", "full name"]),
    f("licenceNumber", "Licence number", ["licence number",
      "license number", "licence no"]),
    f("issued", "Issue date", ["issue date", "issued on", "issued"]),
    f("expires", "Expiry date", ["expiry date", "expiry", "expires on"]),
    f("country", "Country of issue", ["country of issue", "country"]),
    f("dob", "Date of birth", ["date of birth", "dob"], false),
  ],
  registration_card: [
    f("owner", "Owner", ["owner", "owner name"]),
    f("plate", "Plate number", ["plate number", "plate", "plate no"]),
    f("emirate", "Emirate", ["emirate", "plate emirate"]),
    f("make", "Make", ["make"]),
    f("model", "Model", ["model"]),
    f("year", "Year", ["year", "model year"]),
    f("colour", "Colour", ["colour", "color"]),
    f("chassis", "Chassis number", ["chassis number", "chassis no",
      "chassis", "vin"]),
    f("expires", "Registration expiry", ["registration expiry",
      "expiry date", "expires on"]),
    f("insurer", "Insurer", ["insurer", "insurance company"], false),
  ],
  test_certificate: [
    f("chassis", "Chassis number", ["chassis number", "chassis no",
      "chassis", "vin"]),
    f("testDate", "Test date", ["test date", "date of test"]),
    f("result", "Result", ["result", "test result"]),
    f("plate", "Plate number", ["plate number", "plate"], false),
  ],
  trade_licence: [
    f("company", "Company", ["company", "company name", "business name"]),
    f("licenceNumber", "Licence number", ["licence number",
      "license number", "licence no"]),
    f("activities", "Activities", ["activities", "activity"]),
    f("expires", "Expiry date", ["expiry date", "expiry", "expires on"]),
  ],
  civil_defence: [
    f("company", "Company", ["company", "company name", "business name"]),
    f("location", "Location", ["location", "premises", "site"]),
    f("number", "Certificate number", ["certificate number",
      "certificate no"]),
    f("expires", "Expiry date", ["expiry date", "expiry", "expires on"]),
  ],
  passport_visa: [
    f("holder", "Name", ["name", "full name", "surname and given names"]),
    f("number", "Passport number", ["passport number", "passport no"]),
    f("expires", "Passport expiry", ["passport expiry", "expiry date",
      "date of expiry"]),
    f("visaEmirate", "Visa emirate", ["visa emirate", "issued in"]),
    f("visaExpires", "Visa expiry", ["visa expiry", "visa expires"],
      false),
  ],
  title_deed: [
    f("owner", "Owner", ["owner", "owner name"]),
    f("titleNumber", "Title deed number", ["title deed number",
      "deed number", "title number"]),
    f("address", "Property", ["property", "address", "property address"]),
    f("emirate", "Emirate", ["emirate"]),
    f("area", "Area", ["area", "area (square metres)", "size"]),
    f("built", "Year built", ["year built", "built"], false),
  ],
  tenancy_contract: [
    f("tenant", "Tenant", ["tenant", "tenant name"]),
    f("landlord", "Landlord", ["landlord", "landlord name"]),
    f("contractNumber", "Contract number", ["contract number",
      "tenancy contract number"]),
    f("address", "Property", ["property", "address", "property address"]),
    f("emirate", "Emirate", ["emirate"]),
    f("area", "Area", ["area", "area (square metres)", "size"]),
    f("starts", "Starts", ["starts", "start date", "from"]),
    f("expires", "Ends", ["ends", "end date", "expiry date", "to"]),
  ],
  salary_certificate: [
    f("holder", "Employee", ["employee", "name", "employee name"]),
    f("employer", "Employer", ["employer", "company"]),
    f("salaryBand", "Salary band", ["salary band", "monthly salary band"]),
  ],
};

export const fieldsOf = (k: DocKind): readonly FieldDef[] =>
  isSheetKind(k) ? [] : FIELDS[k as keyof typeof FIELDS];

/** Words in a paper's heading that say what it is (for a wrong pick). */
export const HEADINGS: ReadonlyArray<readonly [DocKind, RegExp]> = [
  ["emirates_id", /\bemirates id\b/i],
  ["licence", /\bdriving licen[cs]e\b/i],
  ["registration_card", /\bvehicle registration\b/i],
  ["test_certificate", /\btest certificate\b/i],
  ["trade_licence", /\btrade licen[cs]e\b/i],
  ["passport_visa", /\bpassport\b/i],
  ["salary_certificate", /\bsalary certificate\b/i],
  ["title_deed", /\btitle deed\b/i],
  ["tenancy_contract", /\btenancy contract\b/i],
  ["civil_defence", /\bcivil defen[cs]e certificate\b/i],
];
