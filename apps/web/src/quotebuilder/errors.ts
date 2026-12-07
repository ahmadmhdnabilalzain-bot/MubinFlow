/** Every way the quotation builder refuses, as a stable code. */
export type QuoteBuilderErrorCode =
  | "BAD_RISK"
  | "BAD_TABLE"
  | "BAD_AMOUNT"
  | "BAD_DATE"
  | "INELIGIBLE"
  | "ADD_ON_NOT_OFFERED"
  | "WRONG_LINE"
  | "TOO_MANY_OPTIONS"
  | "DUPLICATE_OPTION"
  | "NO_SUCH_OPTION"
  | "NOT_EDITABLE"
  | "NOT_DRAFT"
  | "NOTHING_TO_ISSUE"
  | "NO_RECOMMENDED"
  | "NOT_OPEN"
  | "QUOTE_EXPIRED"
  | "NOT_YET_EXPIRED"
  | "CANNOT_REVISE";

export class QuoteBuilderError extends Error {
  readonly code: QuoteBuilderErrorCode;

  constructor(code: QuoteBuilderErrorCode, message: string) {
    super(message);
    this.name = "QuoteBuilderError";
    this.code = code;
  }
}
