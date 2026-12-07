import type { AddOnCode, CoverType, MotorUse, QuoteStatus }
  from "../quotebuilder";

/**
 * The module's plain words (English; Arabic is parked by the owner, so
 * the screens fall back to these). One place, so a word never differs
 * between a list, a page and the PDF.
 */
export const ADD_ON_WORD: Record<AddOnCode, string> = {
  agency_repair: "Agency repair", roadside_help: "Roadside help",
  replacement_car: "Replacement car",
  personal_accident: "Personal accident (driver and passengers)",
  gcc_cover: "GCC cover", off_road: "Off-road cover" };

export const addOnWord = (c: AddOnCode): string => ADD_ON_WORD[c];

export const STATUS_WORD: Record<QuoteStatus, string> = {
  draft: "Draft", issued: "Issued", shared: "Shared with the client",
  accepted: "Accepted", expired: "Expired", declined: "Declined" };

export const COVER_WORD: Record<CoverType, string> = {
  comprehensive: "Comprehensive", third_party: "Third party" };

export const USE_WORD: Record<MotorUse, string> = {
  private: "Private", business: "Business", hire: "Hire" };

export const CLASS_WORD: Record<string, string> = {
  sedan: "Saloon", suv: "SUV", luxury: "Luxury or sports",
  pickup: "Pickup", van: "Van" };

export const EMIRATE_WORD: Record<string, string> = {
  dubai: "Dubai", abu_dhabi: "Abu Dhabi", sharjah: "Sharjah" };

export const CHANNEL_WORD: Record<string, string> = {
  email: "Email", whatsapp: "WhatsApp", phone: "Phone",
  in_person: "In person", portal: "Client app" };

export const DEMO_PANEL = "Demo: quotes come from the sample insurer " +
  "panel.";
export const DEMO_SEND = "Demo: sharing is simulated; nothing is sent.";
