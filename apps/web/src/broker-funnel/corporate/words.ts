/**
 * The words of the public corporate quote pages (English only: Arabic
 * is parked for the broker edition). No price, no promised date, no
 * claim about any authority; integrations are simulated and say so.
 */
export const W = {
  "fleet.title": "Get a quotation for your company vehicles",
  "fleet.lede": "Tell us about your fleet. A broker prepares the " +
    "quotation and shares it with you; nothing here is a price.",
  "gm.title": "Get a quotation for your staff medical cover",
  "gm.lede": "Tell us about your staff. A broker prepares the " +
    "quotation and shares it with you; nothing here is a price.",
  "sample": ", SAMPLE - fictional",
  "demo": "Demo: files are read with a simulated reader and nothing is " +
    "sent outside this demo.",
  "company": "Your company",
  "co.name": "Company name",
  "co.licence": "Trade licence",
  "co.licenceSample": "Use a sample trade licence",
  "co.licenceRead": "Or upload your trade licence to read it",
  "co.licenceFile": "Trade licence file (a sample is enough)",
  "co.contact": "Contact name",
  "co.email": "Email",
  "co.phone": "Phone",
  "co.emirate": "Emirate",
  "vehicles": "Your vehicles",
  "vehicles.help": "Download the sample list, fill in one row per " +
    "vehicle, then upload it.",
  "census": "Your staff census",
  "census.help": "Download the sample census, fill in one row per " +
    "employee and dependant, then upload it.",
  "template": "Download the sample template",
  "upload": "Upload your file",
  "useSample": "Use the sample file",
  "read": "Read from the file",
  "problems": "These rows could not be read",
  "cover": "Current cover",
  "insurer": "Current insurer",
  "insurer.none": "No cover at the moment",
  "renewal": "Renewal date",
  "tier": "Wanted network",
  "tier.premier": "Premier network",
  "tier.standard": "Standard network",
  "tier.essential": "Essential network",
  "send": "Send the request",
  "need": "Please complete: {what}.",
  "needFile": "a vehicle list that can be read",
  "needCensus": "a census that can be read",
  "done.title": "Your request is with us",
  "done.text": "Your broker prepares the quotation and shares it with " +
    "your company contact in the client app. You can accept it there.",
  "done.ref": "Reference: {ref}",
  "done.request": "Request {n}",
  "again": "Send another request",
  "notFound": "This request page is not available.",
  "col.make": "Make", "col.model": "Model", "col.year": "Year",
  "col.value": "Value", "col.plate": "Plate",
  "fig.vehicles": "Vehicles", "fig.value": "Total value",
  "fig.members": "Members", "fig.employees": "Employees",
  "fig.dependants": "Dependants", "fig.ages": "By age band",
  "fig.gender": "By gender", "fig.category": "By category",
} as const;

export type WKey = keyof typeof W;

export const say = (k: WKey, vars?: Record<string, string>): string =>
  W[k].replace(/\{(\w+)\}/g, (all, n: string) => vars?.[n] ?? all);
