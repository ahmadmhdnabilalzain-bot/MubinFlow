import type { Goal, Holding, Step, Who } from "./model";

/**
 * The words of the campaign screens (module `broker-campaigns`).
 * Arabic is parked by the owner, so the Arabic column repeats the
 * English (the project's fallback). Every screen says "Demo" where a
 * channel is simulated, and no line promises a result.
 */
export const EN = {
  label: "Campaigns",
  title: "Campaigns",
  lede: "Message leads and clients with a link to get quotes online, " +
    "then see who opened it, who started and who bought.",
  demo: "Demo: nothing was sent. Messages are logged on each person's " +
    "messages and nothing leaves the app.",
  newCampaign: "New campaign",
  empty: "No campaign yet. Start one with New campaign.",
  notYourSeat: "Campaigns are for the principal broker and the sales " +
    "team manager.",
  notFound: "No such campaign.",
  back: "Campaigns",
  colName: "Campaign",
  colSent: "Sent",
  colOpened: "Opened",
  colStarted: "Started",
  colQuotes: "Saw quotes",
  colBought: "Bought",
  colWon: "Premium won",
  segAll: "All",
  searchLabel: "Search campaigns",
  // The form.
  formTitle: "New campaign",
  formLede: "Choose who to write to and what to say. Nothing is sent " +
    "until you press Send.",
  fName: "Campaign name",
  fGoal: "Goal",
  fLine: "Line of cover",
  fChannel: "Channel",
  fMessage: "Message",
  fieldsHelp: "Merge fields: {first name}, {link} and {handler}. " +
    "{link} is each person's own quote link.",
  preview: "Preview",
  previewFor: "As sent to",
  audience: "Audience",
  fKinds: "Who",
  kindLead: "Leads",
  kindContact: "Contacts",
  kindClient: "Clients",
  fHolding: "Cover held",
  fWho: "People or companies",
  fRenewal: "Renews in",
  fEmirate: "Emirate",
  fOwner: "Owner",
  anyOption: "Any",
  matching: "match the filters",
  willSend: "will get the message",
  leftOut: "left out",
  leftOutWhy: "Marketing consent withdrawn. They are never messaged.",
  noOne: "Nobody matches. Change the filters.",
  send: "Send",
  sending: "Demo: nothing is sent",
  openLink: "Open link for social posts",
  copy: "Copy link",
  copied: "Link copied",
  linkShort: "Personal quote link",
  copyFor: "Copy {name}'s link",
  errName: "Give the campaign a name.",
  errBody: "Write a message.",
  errLink: "Add {link} so each person can open their quotes.",
  errField: "These merge fields are not known:",
  errNobody: "Choose an audience with at least one person.",
  readOnly: "This company is read-only. Nothing can be sent.",
  sentToast: "Campaign sent (Demo: nothing was sent)",
  // The results.
  resultsTitle: "Results",
  sentOn: "Sent on",
  conversion: "of the step before",
  of: "of",
  matched: "matched",
  won: "Premium won",
  wonNote: "From sales that came through this campaign's links.",
  commission: "Expected commission",
  people: "People",
  personalLinks: "Personal links",
  linkNote: "Each person's link is their own: it opens their quotes " +
    "and ties any sale to this campaign.",
  noPeople: "Nobody at this step yet.",
  followUp: "Follow up",
  followUpHelp: "Makes a task for each handler to call people who " +
    "started the form but did not buy.",
  followUpDone: "Follow-up tasks made",
  followUpNone: "Nobody started without buying.",
  followUpTasks: "Follow-up tasks",
  messages: "Messages",
  openedNote: "Counts come from the quote journey. A campaign sent " +
    "today shows only how many it was sent to.",
} as const;

export const GOAL_WORD: Record<Goal, string> = {
  "new-motor": "New motor",
  "new-health": "New health",
  renewals: "Renewals",
  "cross-sell-medical": "Cross-sell medical to motor clients",
  "company-fleet": "Company fleet",
  "company-group-medical": "Company group medical",
  "company-property": "Company property",
};

export const STEP_WORD: Record<Step, string> = {
  sent: "Sent", opened: "Opened", started: "Started the form",
  quotes: "Saw quotes", bought: "Bought",
};

export const HOLDING_WORD: Record<Holding, string> = {
  any: "Any", motor: "Holds motor cover", medical: "Holds medical cover",
  "no-motor": "Does not hold motor cover",
  "no-medical": "Does not hold medical cover",
};

export const WHO_WORD: Record<Who, string> = {
  any: "Any", people: "People", companies: "Companies",
};

export const LINE_WORD = {
  motor: "Motor", health: "Health", home: "Home",
  fleet: "Company fleet",
  "group-medical": "Company group medical",
  property: "Company property",
} as const;

export const CHANNEL_WORD = { whatsapp: "WhatsApp", email: "Email",
  sms: "SMS" } as const;

/** A starting message for each goal; the broker edits it. */
export const GOAL_BODY: Record<Goal, string> = {
  "new-motor": "Hello {first name}, you can get your car cover from " +
    "us. Get motor quotes in minutes: {link}",
  "new-health": "Hello {first name}, you can get your medical cover " +
    "from us. Get your quotes online: {link}",
  renewals: "Hello {first name}, your cover is due for renewal soon. " +
    "See your options here: {link}. For help, ask {handler}.",
  "cross-sell-medical": "Hello {first name}, you already trust us " +
    "with your car. You can get medical cover from us too. " +
    "Get quotes: {link}",
  "company-fleet": "Hello {first name}, does your company run " +
    "vehicles? Ask for fleet quotes: {link}",
  "company-group-medical": "Hello {first name}, you can get medical " +
    "cover for your team from us. Ask for group quotes: {link}",
  "company-property": "Hello {first name}, you can insure your " +
    "offices, shops, warehouses or factory with us. Ask for property " +
    "quotes: {link}",
};
