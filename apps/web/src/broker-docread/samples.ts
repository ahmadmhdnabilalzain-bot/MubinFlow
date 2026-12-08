import { toCsv } from "../lib/csv";
import { toXlsx } from "../lib/xlsx";
import type { DocKind } from "./kinds";
import { KIND_TITLE } from "./kinds";
import { textPdf } from "./source";
import { zipFiles, type ZipIn } from "./zip-write";

/**
 * The SAMPLE pack. Every paper is drawn plainly, carries "SAMPLE -
 * fictional" and uses invented people and companies. Some are made
 * to trip a check, so the notes can be shown on a real upload. The
 * dates are set against the demo's today, Tuesday 27 October 2026.
 */
export interface SampleDoc {
  id: string;
  kind: DocKind;
  /** What the presenter says it shows. */
  title: string;
  /** Which note it brings out, in a line (empty for a clean paper). */
  shows: string;
  /** The lines the paper prints. */
  lines: readonly string[];
}

const MARK = "SAMPLE - fictional. Not a real document.";

const paper = (id: string, kind: DocKind, title: string, shows: string,
  rows: readonly string[]): SampleDoc => ({ id, kind, title, shows,
  lines: [`${KIND_TITLE[kind].toUpperCase()} (SAMPLE)`, MARK, ...rows] });

export const SAMPLE_PAPERS: readonly SampleDoc[] = [
  paper("eid-ok", "emirates_id", "Emirates ID, in date", "", [
    "Name: Layla Demo Rahman", "ID number: 784-1990-5550001-1",
    "Nationality: Egyptian", "Date of birth: 12 May 1990",
    "Expiry date: 14 August 2028"]),
  paper("eid-expired", "emirates_id", "Emirates ID, EXPIRED",
    "Expired on 3 March 2026", [
      "Name: Omar Demo Haddad", "ID number: 784-1985-5550002-2",
      "Nationality: Jordanian", "Date of birth: 3 June 1985",
      "Expiry date: 3 March 2026"]),
  paper("eid-soon", "emirates_id", "Emirates ID, ending soon",
    "Expires in 20 days", [
      "Name: Sana Demo Qureshi", "ID number: 784-1992-5550003-3",
      "Nationality: Pakistani", "Date of birth: 9 September 1992",
      "Expiry date: 16 November 2026"]),
  paper("licence-ok", "licence", "Driving licence, held for years", "", [
    "Name: Layla Demo Rahman", "Licence number: DEMO-DL-100201",
    "Issue date: 4 March 2017", "Expiry date: 3 March 2027",
    "Country of issue: United Arab Emirates",
    "Date of birth: 12 May 1990"]),
  paper("licence-new", "licence", "Driving licence, issued 6 months ago",
    "New driver, and under 25", [
      "Name: Yousef Demo Nasser", "Licence number: DEMO-DL-100202",
      "Issue date: 27 April 2026", "Expiry date: 26 April 2036",
      "Country of issue: United Arab Emirates",
      "Date of birth: 2 February 2003"]),
  paper("reg-ok", "registration_card", "Registration card, matching",
    "", [
      "Owner: Layla Demo Rahman", "Plate number: 48213",
      "Emirate: Dubai", "Make: Toyota", "Model: Corolla", "Year: 2021",
      "Colour: White", "Chassis number: MDEM4821900000417",
      "Registration expiry: 30 June 2027",
      "Insurer: Najma Demo Insurance"]),
  paper("test-ok", "test_certificate", "Test certificate, matching", "", [
    "Chassis number: MDEM4821900000417", "Plate number: 48213",
    "Test date: 12 June 2026", "Result: Pass"]),
  paper("reg-mismatch", "registration_card",
    "Registration card, chassis differs from its test certificate",
    "Chassis differs from the test certificate", [
      "Owner: Omar Demo Haddad", "Plate number: 77120",
      "Emirate: Abu Dhabi", "Make: Nissan", "Model: Patrol",
      "Year: 2019", "Colour: Silver",
      "Chassis number: MDEM7712000001122",
      "Registration expiry: 15 January 2027"]),
  paper("test-mismatch", "test_certificate",
    "Test certificate for the card above", "Chassis differs", [
      "Chassis number: MDEM7712000001123", "Plate number: 77120",
      "Test date: 5 January 2026", "Result: Pass"]),
  paper("trade-ok", "trade_licence", "Trade licence, ends within the year",
    "Ends within the policy year", [
      "Company: Najma Demo Trading LLC",
      "Licence number: DEMO-TL-204815",
      "Activities: General trading; fleet transport",
      "Expiry date: 14 September 2027"]),
  paper("civil-ok", "civil_defence", "Civil defence certificate, in date",
    "", ["Company: Najma Demo Trading LLC",
      "Location: Warehouse 12, Industrial Area 12",
      "Certificate number: DEMO-CD-70412",
      "Expiry date: 14 June 2027"]),
  paper("civil-expired", "civil_defence",
    "Civil defence certificate, EXPIRED", "Expired on 12 September 2026", [
      "Company: Najma Demo Trading LLC",
      "Location: Warehouse 12, Industrial Area 12",
      "Certificate number: DEMO-CD-70099",
      "Expiry date: 12 September 2026"]),
  paper("passport-ok", "passport_visa", "Passport and visa", "", [
    "Name: Sana Demo Qureshi", "Passport number: DEMO0123456",
    "Passport expiry: 21 January 2031", "Visa emirate: Dubai",
    "Visa expiry: 18 February 2028"]),
  paper("deed-ok", "title_deed", "Title deed, matching the sample home",
    "", [
      "Owner: Layla Demo Rahman", "Title deed number: DEMO-TD-60418",
      "Property: Villa 14, Demo Palms Community, Dubai",
      "Emirate: Dubai", "Area: 320 square metres", "Year built: 2017"]),
  paper("deed-other-name", "title_deed",
    "Title deed, owner differs from the buyer",
    "Owner differs from the name on the form", [
      "Owner: Hamad Demo Suleiman", "Title deed number: DEMO-TD-60772",
      "Property: Villa 3, Demo Meadows Community, Dubai",
      "Emirate: Dubai", "Area: 300 square metres",
      "Year built: 2015"]),
  paper("tenancy-ok", "tenancy_contract", "Tenancy contract, in date",
    "", [
      "Tenant: Layla Demo Rahman", "Landlord: Najla Demo Properties LLC",
      "Contract number: DEMO-TC-90311",
      "Property: Apartment 1204, Demo Gardens Tower, Dubai",
      "Emirate: Dubai", "Area: 110 square metres",
      "Starts: 15 March 2026", "Ends: 14 March 2027"]),
  paper("tenancy-expired", "tenancy_contract",
    "Tenancy contract, EXPIRED", "Ended on 31 August 2026", [
      "Tenant: Omar Demo Haddad", "Landlord: Najla Demo Properties LLC",
      "Contract number: DEMO-TC-90312",
      "Property: Apartment 305, Demo Corniche Residence, Sharjah",
      "Emirate: Sharjah", "Area: 95 square metres",
      "Starts: 1 September 2025", "Ends: 31 August 2026"]),
  paper("tenancy-size", "tenancy_contract",
    "Tenancy contract, size differs from the form",
    "Size differs from the home on the form", [
      "Tenant: Layla Demo Rahman", "Landlord: Najla Demo Properties LLC",
      "Contract number: DEMO-TC-90313",
      "Property: Apartment 2210, Demo Marina Heights, Dubai",
      "Emirate: Dubai", "Area: 160 square metres",
      "Starts: 1 June 2026", "Ends: 31 May 2027"]),
  paper("salary-ok", "salary_certificate", "Salary certificate", "", [
    "Employee: Sana Demo Qureshi",
    "Employer: Najma Demo Logistics LLC",
    "Salary band: Band B, AED 4,000 to 12,000 a month"]),
];

export interface SampleSheet { id: string; kind: DocKind; title: string;
  shows: string; header: readonly string[];
  rows: readonly (readonly string[])[] }

/**
 * The two sheets use the column names the company quote request reads
 * too (name, relation, gender, date_of_birth, category, employee_name;
 * make, model, year, value_aed, plate), so a sample works on both.
 */
export const SAMPLE_SHEETS: readonly SampleSheet[] = [
  { id: "census", kind: "census", title: "Census sheet, one date of " +
    "birth missing", shows: "One member has no date of birth",
  header: ["name", "relation", "gender", "date_of_birth", "category",
    "employee_name"],
  rows: [["Sana Demo Qureshi", "employee", "female", "1992-09-09", "A", ""],
    ["Hamza Demo Qureshi", "spouse", "male", "1990-03-21", "A",
      "Sana Demo Qureshi"],
    ["Mira Demo Qureshi", "child", "female", "2018-07-05", "A",
      "Sana Demo Qureshi"],
    ["Nadim Demo Farouk", "employee", "male", "", "B", ""],
    ["Rania Demo Aziz", "employee", "female", "1988-11-30", "B", ""]] },
  { id: "vehicles", kind: "vehicle_list", title: "Vehicle list, one " +
    "chassis number missing", shows: "One vehicle has no chassis number",
  header: ["make", "model", "year", "value_aed", "plate", "chassis"],
  rows: [["Toyota", "Hiace", "2022", "84500", "DX A 4821",
    "MDEM4821900000501"],
  ["Toyota", "Hiace", "2022", "84500", "DX A 4822", "MDEM4821900000502"],
  ["Nissan", "Urvan", "2020", "72000", "DX B 5100", ""]] },
  { id: "assets", kind: "asset_schedule", title: "Location and asset " +
    "schedule, one sum insured missing", shows: "One location has no " +
    "sum insured",
  header: ["location", "emirate", "building_type", "construction",
    "building_aed", "contents_aed", "stock_aed", "machinery_aed"],
  rows: [["Warehouse 12", "Sharjah", "warehouse", "steel-panel", "0",
    "250000", "5200000", "0"],
  ["Showroom, Al Quoz", "Dubai", "shop-unit", "concrete", "0", "400000",
    "900000", "0"],
  ["Warehouse 14", "Sharjah", "warehouse", "mixed", "", "", "", ""]] },
];

const PAGE_TOP = 62;

/** One paper as a one-page text PDF. */
export function samplePdf(d: SampleDoc): Uint8Array {
  const [title, ...rest] = d.lines;
  return textPdf([[
    { x: 50, y: PAGE_TOP, size: 18, text: title!, bold: true },
    { x: 50, y: PAGE_TOP + 24, size: 12, text: rest[0]!, bold: true },
    ...rest.slice(1).map((text, i) => ({ x: 50, y: 130 + i * 20,
      size: 11, text })),
    { x: 50, y: 700, size: 14, text: "SAMPLE - fictional", bold: true },
  ]]);
}

export const sampleCsv = (s: SampleSheet): Uint8Array =>
  new TextEncoder().encode(toCsv([s.header, ...s.rows]));

export const sampleXlsx = (s: SampleSheet): Uint8Array =>
  toXlsx([{ name: s.title.slice(0, 30), header: s.header, rows: s.rows }]);

export interface PackFile { name: string; bytes: Uint8Array }

/** Every sample as files, the pictures made by the caller's drawer. */
export async function samplePack(png: (d: SampleDoc) => Promise<Uint8Array>)
  : Promise<PackFile[]> {
  const out: PackFile[] = [];
  for (const d of SAMPLE_PAPERS) {
    out.push({ name: `${d.id}.pdf`, bytes: samplePdf(d) });
    out.push({ name: `${d.id}.png`, bytes: await png(d) });
  }
  for (const s of SAMPLE_SHEETS) {
    out.push({ name: `${s.id}.csv`, bytes: sampleCsv(s) });
    out.push({ name: `${s.id}.xlsx`, bytes: sampleXlsx(s) });
  }
  return out;
}


export const packZip = (files: readonly ZipIn[]): Uint8Array =>
  zipFiles(files);
