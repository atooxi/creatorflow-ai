import { LANGUAGES, TITLE_STYLES, CATEGORIES, FORMATS, STATUSES } from "./generators.js";

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function requireText(value, field, { min = 2, max = 300 } = {}) {
  const v = typeof value === "string" ? value.trim() : "";
  if (v.length < min) throw new HttpError(400, `"${field}" is required (at least ${min} characters).`);
  if (v.length > max) throw new HttpError(400, `"${field}" must be at most ${max} characters.`);
  return v;
}

export function optionalText(value, field, { max = 2000 } = {}) {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value !== "string") throw new HttpError(400, `"${field}" must be text.`);
  const v = value.trim();
  if (v.length > max) throw new HttpError(400, `"${field}" must be at most ${max} characters.`);
  return v;
}

export function oneOf(value, allowed, field, fallback) {
  if (value === undefined || value === null || value === "") return fallback;
  if (!allowed.includes(value)) {
    throw new HttpError(400, `"${field}" must be one of: ${allowed.join(", ")}.`);
  }
  return value;
}

export const language = (v) => oneOf(v, LANGUAGES, "language", "en");
export const titleStyle = (v) => oneOf(v, [...TITLE_STYLES, "mixed"], "style", "curiosity");
export const category = (v) => oneOf(v, CATEGORIES, "category", "entertainment");
export const format = (v) => oneOf(v, FORMATS, "format", "shorts");
export const status = (v) => oneOf(v, STATUSES, "status", "idea");

export function count(value, fallback = 8) {
  if (value === undefined || value === null || value === "") return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 20) {
    throw new HttpError(400, '"count" must be an integer between 1 and 20.');
  }
  return n;
}
