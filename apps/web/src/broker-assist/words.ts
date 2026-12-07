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
} as const;

export const SUGGEST = {
  individual: ["Which hospitals in Sharjah are covered?",
    "What does my car policy cover?", "What do I owe?",
    "When does my policy renew?"],
  company: ["How many employees are covered?",
    "Which invoices are due?", "What does category B cover?"],
  staff: ["Which clients are overdue?", "Renewals due in 30 days",
    "Quotations waiting for clients", "What are today's tasks?"],
} as const;
