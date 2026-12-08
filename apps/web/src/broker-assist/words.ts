/**
 * Every fixed sentence of the chat assistant, in one place. British
 * spelling; no promise ("covered" only as the data says, always
 * "subject to the policy terms and the insurer"); no medical advice;
 * no authority or real company named.
 */
export const W = {
  demo: "Demo assistant: answers come from this demo's data; the live " +
    "product uses an AI model.",
  ask: "Ask",
  title: "Ask the assistant",
  placeholder: "Type a question",
  send: "Send",
  close: "Close",
  empty: "Ask about your cover, claims or payments.",
  terms: "Subject to the policy terms and the insurer.",
  noMedical: "I cannot give medical advice. Your network lists the " +
    "places you can see a doctor.",
  onlyOwn: "I can only see your own policies, so I cannot answer that.",
  onlyCompany: "I can only see your company's own records.",
  noDetail: "Medical claim details stay private: I can give counts only.",
  noRight: "Your seat does not open that. Ask the principal broker or " +
    "the back office.",
  notAbout: "I cannot help with that. Here is what I can answer:",
  careKind: "Which kind of care are you looking for?",
  emirateAsk: "Which emirate?",
  showAll: "Show all on the network page",
  anotherEmirate: "Try another emirate",
  anyCare: "Show all",
  healthQuote: "Get a health quote",
  openCover: "Open my cover",
  messageHandler: "Message my handler",
  noMedicalPolicy: "I cannot see a current medical policy on your " +
    "account. A health quote shows what is on offer.",
  onlyYou: "I can only answer for you, the signed-in client, so I " +
    "cannot answer about another client.",
  onlyCo: "I can only answer for the signed-in company, so I cannot " +
    "answer for another company.",
} as const;

/** Network sentences, built from the page's own words. */
export const N = {
  none: (what: string, e: string, care: string, net: string): string =>
    `I found no ${what} in ${e}${care} in your ${net}.`,
  found: (n: number, what: string, e: string, care: string,
    net: string): string => `${n} ${what} in ${e}${care} in your ${net}:`,
  more: (n: number): string => `And ${n} more on the network page.`,
  also: (e: string, names: string): string =>
    `Also on your network in ${e}: ${names}.`,
} as const;

export const SUGGEST = {
  network: "Which hospitals in Sharjah are covered?",
  car: "What does my car policy cover?",
  medical: "What does my medical policy cover?",
  owe: "What do I owe?",
  renew: "When does my policy renew?",
  headcount: "How many employees are covered?",
  groupNetwork: "Which hospitals in Sharjah does our group cover?",
  invoices: "Which invoices are due?",
  fleet: "When does our fleet policy renew?",
  staff: ["Which clients are overdue?", "Renewals due in 30 days",
    "Quotations waiting for clients", "What are today's tasks?"],
} as const;
