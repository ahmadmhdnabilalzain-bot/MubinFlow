import { useLocale } from "../i18n/LocaleProvider";

/**
 * The words of the broker start screen. Arabic is parked by the owner
 * (broker edition): an Arabic reader gets the English line, the
 * project's existing fallback, so no Arabic is authored here.
 */
export const EN = {
  "title": "{company}",
  "lede": "Choose who you are to see the app as they see it.",
<<<<<<< HEAD
  "demo": "Demo: one set of data; each seat sees what its role allows.",
  "door.customer": "I am a customer",
=======
  "demo": "Demo: all three see the same live data.",
  "door.customer": "I am a client",
>>>>>>> origin/claude/broker-int
  "door.customer.line": "Individuals and families: cars and health cover.",
  "door.company": "I am a company",
  "door.company.line": "A company insuring its staff and its cars.",
  "door.brokerage": "I work at the brokerage",
  "door.brokerage.line": "The broker's team: sales, claims and money.",
  "back": "Back",
  "customer.title": "Who are you?",
  "customer.lede": "Pick a person to open their dashboard.",
  "visitor.lede": "No policy yet? Start a quote online.",
  "soon": "Coming next",
  "company.title": "Which company?",
  "company.lede": "Pick a company contact to open the company dashboard.",
  "company.sees": "Sees the whole company: staff cover and fleet.",
  "company.note": "Demo: roles are not narrowed yet. Both contacts of " +
    "a company see all of its pages.",
  "brokerage.title": "Who works at the brokerage?",
  "brokerage.lede": "Pick a seat. Each one sees a different dashboard.",
  "brokerage.more": "More sign-in options",
  "signInAs": "Sign in as",
  "switch": "Switch view",
} as const;

export type StartKey = keyof typeof EN;

export const sayStart = (_lang: "en" | "ar") =>
  (k: StartKey, vars?: Record<string, string | number>): string =>
    EN[k].replace(/\{(\w+)\}/g, (all, n: string) =>
      vars?.[n] === undefined ? all : String(vars[n]));

export const useStart = () => sayStart(useLocale().lang);
