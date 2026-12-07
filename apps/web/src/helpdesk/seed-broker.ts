import { D0, D1, D2, D3, TARGETS, at, queue, survey, ticket, message,
  ART, L } from "./seed-kit";
import type { Article, Canned, Message, Queue, SlaPolicy, Ticket,
  Visit } from "./model";

/**
 * The insurance broker's service desk (broker edition, DB8): the same
 * shape as the bank's (four queues, two SLA policies, seventeen tickets
 * in every state, six articles, five canned replies, one visit) with a
 * broker's own work in it: policy servicing, renewals, certificates,
 * motor and medical claims, endorsements and premium invoices. Every
 * name is FICTIONAL (Sahra Demo Insurance Brokers, example addresses).
 * Ids, owners, times and states match the bank's, row for row, so the
 * counts and the pages behave the same; only the words are the
 * broker's. No Arabic is written (it is parked): the Arabic slot
 * repeats the English, as the project's fallback does.
 *
 * Built when first read (seed.ts `byWorkforce`), never at load.
 */
const E = (en: string) => L(en, en);

const POLICIES: readonly SlaPolicy[] = [
  { id: "sla-s1", name: E("Standard (working hours)"),
    calendar: "business",
    targets: TARGETS([60, 240], [120, 480], [240, 960], [480, 2400]) },
  { id: "sla-s2", name: E("Always on (every hour)"), calendar: "always",
    targets: TARGETS([30, 240], [60, 480], [240, 1440], [480, 4320]) },
];

const QUEUES: readonly Queue[] = [
  queue(1, "customer", E("Client service"),
    ["emp-011", "emp-012", "emp-013"], "round-robin", "sla-s1",
    ["policy", "renewal", "certificate", "invoice", "premium",
      "endorsement", "quote", "cover"]),
  queue(2, "customer", E("Claims desk"), ["emp-014", "emp-015"],
    "least-loaded", "sla-s2",
    ["claim", "accident", "garage", "hospital", "reimbursement",
      "pre-approval", "repair", "damage"]),
  queue(3, "staff", E("IT help"), ["emp-016", "emp-017"],
    "least-loaded", "sla-s1",
    ["laptop", "vpn", "printer", "email", "access", "software",
      "screen"]),
  queue(4, "staff", E("HR help"), ["emp-018", "emp-019"],
    "round-robin", "sla-s1",
    ["leave", "letter", "certificate", "contract", "visa", "payslip"]),
];

const TICKETS: readonly Ticket[] = [
  ticket({ n: 1, subject: "Policy certificate not showing online",
    body: "I cannot see my motor policy certificate in the app.",
    queueId: "q-s1", at: at(D0, 8, 10), status: "new", priority: "normal",
    requesterName: "Hassan Al Rumaithi",
    requesterEmail: "hassan@marsa-fresh-demo.example",
    category: "Certificates", routedBy: "word:certificate|default" }),
  ticket({ n: 2, subject: "Accident last night: need a claim number",
    body: "Urgent: our delivery van was hit last night and nobody has " +
      "given us a claim number.",
    queueId: "q-s2", at: at(D0, 7, 30), status: "open", priority: "urgent",
    assignee: "emp-014", channel: "email", requesterName: "Salma Al Neyadi",
    requesterEmail: "salma@noor-dental-demo.example",
    category: "Motor claim", firstResponseAt: null, autoLevel: 1,
    routedBy: "word:claim|word:urgent" }),
  ticket({ n: 3, subject: "Garage asks for a repair approval letter",
    body: "The garage needs a letter from the insurer before it starts " +
      "the repair on our car.",
    queueId: "q-s1", at: at(D1, 10, 0), status: "open", priority: "high",
    assignee: "emp-012", requesterName: "Omar Al Mazrouei",
    requesterEmail: "omar@dune-logistics-demo.example", channel: "web",
    category: "Motor claim", firstResponseAt: at(D1, 10, 40),
    autoLevel: 2, routedBy: "word:repair|word:cannot" }),
  ticket({ n: 4, subject: "Badge printer fault, Al Ain office",
    body: "The staff badge printer at the Al Ain office stopped working.",
    queueId: "q-s1", at: at(D1, 14, 0), status: "pending",
    priority: "high", assignee: "emp-013", channel: "manual",
    requesterName: "Layla Demo", requesterEmail: "layla@sahra-demo.example",
    category: "Office equipment", firstResponseAt: at(D1, 14, 30),
    pauses: [{ from: at(D1, 15, 0), to: null }], visitId: "visit-s1",
    routedBy: "word:printer|word:failed" }),
  ticket({ n: 5, subject: "Please update our company address",
    body: "We moved to a new office. Please update the address on the " +
      "policy schedule.",
    queueId: "q-s1", at: at(D2, 9, 0), status: "resolved",
    assignee: "emp-011", priority: "low", requesterName: "Tariq Demo",
    requesterEmail: "tariq@falcon-crest-demo.example",
    category: "Policy details", firstResponseAt: at(D2, 11, 0),
    resolvedAt: at(D2, 15, 0) }),
  ticket({ n: 6, subject: "Copy of my policy schedule",
    body: "We would like a copy of the schedule for our fleet policy.",
    queueId: "q-s1", at: at(D3, 9, 30), status: "closed",
    assignee: "emp-012", priority: "normal", requesterName: "Noor Demo",
    requesterEmail: "noor@saffron-bay-demo.example",
    category: "Policy documents", firstResponseAt: at(D3, 10, 30),
    resolvedAt: at(D3, 14, 0), closedAt: at(D2, 9, 0),
    survey: survey(at(D2, 9, 0), 5, "Quick and clear.", "emp-012") }),
  ticket({ n: 7, subject: "Cannot reset my password",
    body: "The reset link in the client app does not arrive.",
    queueId: "q-s2", at: at(D3, 12, 0), status: "closed",
    assignee: "emp-015", priority: "high", channel: "web",
    requesterName: "Reem Demo",
    requesterEmail: "reem@marsa-fresh-demo.example",
    category: "Sign in", firstResponseAt: at(D3, 12, 20),
    resolvedAt: at(D3, 16, 0), closedAt: at(D2, 9, 0),
    survey: survey(at(D2, 9, 0), 4, "", "emp-015") }),
  ticket({ n: 8, subject: "Premium on my invoice is unclear",
    body: "I do not understand the premium charged on last month's " +
      "invoice.",
    queueId: "q-s1", at: at(D3, 15, 0), status: "closed",
    assignee: "emp-011", priority: "normal", requesterName: "Faris Demo",
    requesterEmail: "faris@noor-dental-demo.example", category: "Premiums",
    firstResponseAt: at(D2, 11, 0), resolvedAt: at(D2, 12, 0),
    closedAt: at(D2, 13, 0), survey: survey(at(D2, 13, 0), 2,
      "It took too long.", "emp-011"), autoLevel: 2 }),
  ticket({ n: 9, subject: "Laptop screen flickers", kind: "staff",
    channel: "staff", body: "My laptop screen flickers when it is warm.",
    queueId: "q-s3", at: at(D0, 8, 20), status: "open", priority: "normal",
    assignee: "emp-016", employeeId: "emp-013", category: "Hardware",
    requesterName: "Ahmed Demo", firstResponseAt: at(D0, 8, 50),
    routedBy: "word:laptop|default" }),
  ticket({ n: 10, subject: "VPN does not connect from home", kind: "staff",
    channel: "staff", body: "I cannot connect to the VPN since Sunday.",
    queueId: "q-s3", at: at(D1, 16, 30), status: "new", priority: "high",
    employeeId: "emp-012", category: "Access", requesterName: "Sara Demo",
    routedBy: "word:vpn|word:cannot" }),
  ticket({ n: 11, subject: "Employment letter for a landlord",
    kind: "staff", channel: "staff",
    body: "I need an employment letter for a tenancy contract.",
    queueId: "q-s4", at: at(D1, 9, 15), status: "pending", priority: "low",
    assignee: "emp-018", employeeId: "emp-014", category: "Letters",
    requesterName: "Khalid Demo", firstResponseAt: at(D1, 11, 0),
    pauses: [{ from: at(D1, 11, 0), to: null }],
    routedBy: "word:letter|default" }),
  ticket({ n: 12, subject: "Check my leave balance", kind: "staff",
    channel: "staff", body: "Please check my annual leave balance.",
    queueId: "q-s4", at: at(D3, 10, 0), status: "closed", priority: "low",
    assignee: "emp-019", employeeId: "emp-015", category: "Leave",
    requesterName: "Mona Demo", firstResponseAt: at(D3, 10, 40),
    resolvedAt: at(D3, 11, 0), closedAt: at(D2, 9, 0),
    survey: survey(at(D2, 9, 0), null, "", "") }),
  ticket({ n: 13, subject: "Install a PDF editor", kind: "staff",
    channel: "staff", body: "I need a PDF editor for policy schedules.",
    queueId: "q-s3", at: at(D2, 13, 0), status: "resolved",
    priority: "low", assignee: "emp-017", employeeId: "emp-016",
    category: "Software", firstResponseAt: at(D2, 13, 45),
    resolvedAt: at(D1, 10, 0), routedBy: "word:software|default" }),
  ticket({ n: 14, subject: "Add a new car to our fleet policy",
    body: "How do I add a new van to the fleet cover for our company?",
    queueId: "q-s1", at: at(D0, 8, 45), status: "new", priority: "normal",
    requesterName: "Dana Demo",
    requesterEmail: "dana@dune-logistics-demo.example", channel: "web",
    category: "Endorsements", routedBy: "word:policy|default" }),
  ticket({ n: 15, subject: "Complaint: premium charged twice on our policy",
    body: "A monthly premium was charged twice and nobody has answered " +
      "our first message. This is urgent for our finance team.",
    queueId: "q-s1", at: at(D2, 10, 0), status: "open", priority: "urgent",
    assignee: "emp-012", requesterName: "Mariam Demo",
    requesterEmail: "mariam@marsa-fresh-demo.example",
    category: "Complaint", firstResponseAt: at(D2, 15, 30), autoLevel: 3,
    escalatedTo: "emp-011", escalationReason: "Second contact from the " +
      "same client; the premium refund needs a lead.",
    routedBy: "word:premium|word:urgent" }),
  ticket({ n: 16, subject: "Request: letter confirming our cover",
    body: "Please send a letter confirming that our company holds " +
      "motor cover with you, for a tender.", queueId: "q-s1",
    at: at(D0, 8, 30), status: "open", priority: "normal",
    assignee: "emp-013", channel: "web", requesterName: "Yousef Demo",
    requesterEmail: "yousef@falcon-crest-demo.example",
    category: "Service request", firstResponseAt: at(D0, 8, 55),
    routedBy: "word:cover|default" }),
  ticket({ n: 17, subject: "Access to the claims register", kind: "staff",
    channel: "staff", body: "I need read access to the claims " +
      "register for my new role.", queueId: "q-s3", at: at(D1, 11, 0),
    status: "open", priority: "normal", assignee: "emp-017",
    employeeId: "emp-014", category: "Access", requesterName: "Khalid Demo",
    firstResponseAt: at(D1, 12, 0), routedBy: "word:access|default" }),
];

const RAW: readonly Message[] = [
  ...TICKETS.map((t) => message(Number(t.id.slice(4)), "customer", "",
    t.createdAt, t.body)),
  message(2, "system", "", at(D0, 7, 30), "", "assigned", "emp-014"),
  message(2, "system", "", at(D0, 8, 30), "", "auto1"),
  message(3, "reply", "emp-012", at(D1, 10, 40),
    "Thank you. We have asked the insurer for the repair letter."),
  message(3, "note", "emp-012", at(D1, 11, 0),
    "Insurer needs the garage's estimate before it can issue the letter."),
  message(3, "system", "", at(D1, 17, 0), "", "auto2"),
  message(4, "reply", "emp-013", at(D1, 14, 30),
    "We are arranging a visit to the office."),
  message(4, "customer", "", at(D1, 14, 50),
    "The office is open until 17:00 and the printer is in the back " +
      "office."),
  message(5, "reply", "emp-011", at(D2, 11, 0),
    "Thanks. Could you send the new address in writing on letterhead?"),
  message(5, "customer", "", at(D2, 12, 0), "Sent by e-mail just now."),
  message(5, "reply", "emp-011", at(D2, 15, 0),
    "The address on the policy is updated. This is resolved."),
  message(6, "reply", "emp-012", at(D3, 10, 30),
    "We have asked the insurer for the schedule. It will be e-mailed."),
  message(6, "reply", "emp-012", at(D3, 14, 0),
    "The policy schedule has been e-mailed to you."),
  message(9, "reply", "emp-016", at(D0, 8, 50),
    "Thanks. Please bring the laptop to the IT desk on the 2nd floor."),
  message(11, "reply", "emp-018", at(D1, 11, 0),
    "Who is the letter addressed to? We will wait for your answer."),
  message(15, "reply", "emp-012", at(D2, 15, 30),
    "We are sorry. We are checking the invoice for the second charge."),
  message(15, "customer", "", at(D1, 9, 0),
    "Still no answer. Please call us today."),
  message(15, "note", "emp-012", at(D1, 9, 20),
    "Premium refund above my limit: asked the queue lead to decide."),
  message(15, "system", "", at(D2, 17, 0), "", "auto2"),
  message(15, "system", "", at(D1, 17, 0), "", "auto3"),
  message(15, "system", "emp-012", at(D1, 9, 30), "", "escalated",
    "emp-011"),
  message(16, "reply", "emp-013", at(D0, 8, 55),
    "Thank you. The letter is prepared for sign-off by the principal " +
      "broker."),
  message(17, "reply", "emp-017", at(D1, 12, 0),
    "Your manager's sign off is needed before access is given."),
];

const MESSAGES: readonly Message[] = RAW.map((m, i) => ({
  ...m, id: `msg-s${String(i + 1)}` }));

const CANNED: readonly Canned[] = [
  { id: "can-s1", queueId: null, title: E("We are looking into it"),
    text: E("Thank you for getting in touch. We are looking into this " +
      "and will come back to you soon.") },
  { id: "can-s2", queueId: null, title: E("Please send a photo"),
    text: E("Could you send a photo or a short description of what " +
      "happened? It helps us place your request with the insurer " +
      "faster.") },
  { id: "can-s3", queueId: null, title: E("Closing note"),
    text: E("We believe this is now resolved. If it is not, reply to " +
      "this message and we will open it again.") },
  { id: "can-s4", queueId: "q-s4", title: E("Letter needs a sign-off"),
    text: E("Your request needs a sign-off from your manager first. We " +
      "will carry on as soon as it is given.") },
  { id: "can-s5", queueId: "q-s1", title: E("Office visit booked"),
    text: E("We have booked a visit to the office. Our engineer will " +
      "contact the office lead on the day.") },
];

const ARTICLES: readonly Article[] = [
  ART(1, "Reset your client app password",
    "Reset your client app password",
    "Choose Forgot password on the sign-in page. Enter your user name " +
      "and follow the link sent to your registered address. If no link " +
      "arrives within ten minutes, check the spam folder, then contact " +
      "us.",
    "Choose Forgot password on the sign-in page. Enter your user name " +
      "and follow the link sent to your registered address. If no link " +
      "arrives within ten minutes, check the spam folder, then contact " +
      "us.",
    ["password", "login", "reset", "locked", "online"], "customers",
    42, 6, 310),
  ART(2, "Report a motor accident", "Report a motor accident",
    "Call us from the scene if you can, then open a claim in the app " +
      "with photos of the cars and the police report number you were " +
      "given. We place the claim with your insurer and tell you which " +
      "garages you can use.",
    "Call us from the scene if you can, then open a claim in the app " +
      "with photos of the cars and the police report number you were " +
      "given. We place the claim with your insurer and tell you which " +
      "garages you can use.",
    ["claim", "accident", "garage", "repair", "damage"], "customers",
    31, 3, 198),
  ART(3, "Download your policy certificate",
    "Download your policy certificate",
    "Open My cover, choose the policy, then Download certificate. " +
      "Certificates for every current policy are listed. If one is " +
      "missing, tell us the policy number.",
    "Open My cover, choose the policy, then Download certificate. " +
      "Certificates for every current policy are listed. If one is " +
      "missing, tell us the policy number.",
    ["certificate", "download", "policy", "renewal"], "customers", 27, 5,
    254),
  ART(4, "Connect to the office VPN from home",
    "Connect to the office VPN from home",
    "Open the VPN app, choose the office profile and sign in with your " +
      "work account. If it fails, restart the app, check your internet " +
      "and then raise an IT request with the error shown.",
    "Open the VPN app, choose the office profile and sign in with your " +
      "work account. If it fails, restart the app, check your internet " +
      "and then raise an IT request with the error shown.",
    ["vpn", "remote", "connect", "home", "access"], "staff", 18, 2, 96),
  ART(5, "Ask for an employment letter", "Ask for an employment letter",
    "Raise an HR request, say who the letter is for and what it must " +
      "state. HR prepares it for sign-off and tells you when it is " +
      "ready. Allow working days, not hours.",
    "Raise an HR request, say who the letter is for and what it must " +
      "state. HR prepares it for sign-off and tells you when it is " +
      "ready. Allow working days, not hours.",
    ["letter", "employment", "certificate"], "staff", 22, 1, 121),
  ART(6, "Set up work e-mail on your phone",
    "Set up work e-mail on your phone",
    "Install the mail app, add a work account and accept the device " +
      "settings when asked. Do not forward work e-mail to a personal " +
      "account.",
    "Install the mail app, add a work account and accept the device " +
      "settings when asked. Do not forward work e-mail to a personal " +
      "account.",
    ["email", "mail", "phone", "mobile", "setup"], "staff", 14, 4, 88),
];

const VISITS: readonly Visit[] = [
  { id: "visit-s1", ticketId: "tk-s4", site: "Al Ain office, back office",
    from: "2026-10-28", to: "2026-10-29",
    note: "Staff badge printer. The office is open until 17:00.",
    state: "requested", assignee: null, by: "emp-013",
    at: at(D1, 14, 40) },
];

export interface BrokerHelpdesk {
  policies: readonly SlaPolicy[];
  queues: readonly Queue[];
  tickets: readonly Ticket[];
  messages: readonly Message[];
  canned: readonly Canned[];
  articles: readonly Article[];
  visits: readonly Visit[];
}

let built: BrokerHelpdesk | undefined;

/** The broker's service desk, built once on first read. */
export function brokerHelpdesk(): BrokerHelpdesk {
  built ??= { policies: POLICIES, queues: QUEUES, tickets: TICKETS,
    messages: MESSAGES, canned: CANNED, articles: ARTICLES,
    visits: VISITS };
  return built;
}
