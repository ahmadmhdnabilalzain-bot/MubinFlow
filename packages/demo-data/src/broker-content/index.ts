/**
 * The broker's content tables (broker edition, DB1 mechanism).
 *
 * One file per area under this folder; each calls
 * `registerContent("broker", key, table)` for the keys it owns. Add
 * one import line per area file below (append only, one line each):
 *
 *   import "./positions";
 *
 * Read a table in the module that owns the shipped one with
 * `content(key, shipped)` from "../workforce": it returns the active
 * workforce's table, else the shipped one. Tables that hold a tenant
 * word are built inside a function (tests/words-lazy.test.ts).
 */
import "./office-ops";
import "./learning";
import "./gov";
import "./messages";
import "./policies";
import "./safety";
import "./hiring";

export {};
import "./positions";
import "./expiry";
import "./erp";
import "./goals";
import "./appraisal";
import "./okr";
import "./learning";
import "./gov";
import "./messages";
import "./policies";
import "./safety";
import "./intel";
