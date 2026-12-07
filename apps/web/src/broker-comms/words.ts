/**
 * The words of the broker client-communications screens (module
 * `broker-comms`). Arabic is parked by the owner, so there is no
 * Arabic catalogue for these: the Arabic column repeats the English
 * (the project's fallback), and every screen says "Demo" where a
 * channel is simulated.
 */
export const EN = {
  inboxLabel: "Client messages",
  inboxTitle: "Client messages",
  inboxLede: "Every call, text, email and WhatsApp chat with a client, " +
    "in one timeline per client.",
  inboxEmpty: "No client has messages yet.",
  colClient: "Client",
  colLast: "Last contact",
  colWhen: "When",
  colCount: "Messages",
  clientTitle: "Conversation",
  clientLede: "Calls, texts, emails and WhatsApp chats with this client, " +
    "newest first.",
  notFound: "No such client in this company.",
  demo: "Demo: messages are simulated. Nothing is sent to a client.",
  backInbox: "Client messages",
  templatesLink: "Message templates",
  templatesLabel: "Message templates",
  templatesTitle: "Message templates",
  templatesLede: "Standard messages for renewals, documents and claims. " +
    "Placeholders are filled from the client's record when a message " +
    "is sent.",
  templateUse: "Used for",
  templateText: "Text",
  sendTitle: "Send a message",
  sendTemplate: "Start from a template",
  sendFree: "Write your own",
  sendChannel: "Channel",
  sendBody: "Message",
  sendButton: "Send (simulated)",
  logCall: "Log a call",
  sendMissing: "This template needs a policy or claim on this client's " +
    "record. Write your own message instead.",
  sendDone: "Recorded as sent. Demo: nothing was sent.",
  logDone: "Call logged. Demo: nothing was sent.",
  readOnly: "You can read this conversation but not send from it.",
  consentTitle: "Call recording consent",
  consentGiven: "Given",
  consentWithdrawn: "Withdrawn",
  consentNone: "Never asked",
  consentAt: "Recorded on",
  consentRule: "A call is recorded only while consent is given.",
  kindLabel: "This message is",
  kindService: "A service message",
  kindMarketing: "Marketing or a promotion",
  blockedMarketing: "Not sent. The client withdrew marketing consent " +
    "on {when}. Marketing goes on no channel. A service message " +
    "still can.",
  blockedChannel: "Not sent. The client withdrew consent for {channel} " +
    "on {when}. Choose another channel.",
  channelOff: "{channel} (consent withdrawn)",
  recordLabel: "Record this call",
  recordOn: "Recorded: the client gave consent to record calls.",
  recordWithdrawn: "Not recorded: the client withdrew call recording " +
    "consent on {when}.",
  recordNone: "Not recorded: call recording consent was never asked.",
  channelsNone: "No channel has been closed for this client.",
  timelineTitle: "Timeline",
  timelineEmpty: "No messages with this client yet.",
  toClient: "To client",
  fromClient: "From client",
  recorded: "Recorded",
  notRecorded: "Not recorded",
  simulatedTag: "Demo: nothing was sent",
  quoteShared: "Quotation shared",
  quoteAccepted: "Quotation accepted",
  renewalReminder: "Renewal reminder",
  minutes: "min",
  channelLabel: "Channel",
  all: "All",
  handlerLine: "Your account handler",
  docsPerson: "a copy of your Emirates ID and your driving licence",
  docsCompany: "your trade licence and current staff list",
  pageNotOn: "Client messages",
  forbidden: "This page is for the broker's sales and account team.",
} as const;

export type WordKey = keyof typeof EN;
