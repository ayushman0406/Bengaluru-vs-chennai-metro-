/* Parsers that turn scraped text into figures. Each one returns null when it is not sure:
   an unparsed figure is recorded as unavailable, never coerced to 0. */

import { whenLabel } from './dates.js';

/** Scraped values more than this far from the curated baseline are stored as low confidence. */
export const TOLERANCE_PCT = 5;

/** Collapses whitespace (including non-breaking and thin spaces) and drops leftover [1]-style footnote markers. */
export function cleanText(text) {
  return String(text ?? '')
    .replace(/\[(?:\d+|[a-z]|note \d+|citation needed)\]/gi, '')
    .replace(/[\s   ]+/g, ' ')
    .trim();
}

/** "6.70 km (4.16 mi)" → 6.7. A bare number is accepted only when the column header already says km. */
export function parseKm(text, { unitless = false } = {}) {
  const t = cleanText(text).replace(/,/g, '');
  const withUnit = t.match(/(\d+(?:\.\d+)?)\s*(?:km|kilomet(?:re|er)s?)\b/i);
  if (withUnit) return Number(withUnit[1]);
  if (unitless && /^\d+(?:\.\d+)?$/.test(t)) return Number(t);
  return null;
}

/** "18" or "18 (12 underground)" → 18. Anything that looks like a length or money is rejected. */
export function parseCount(text) {
  const t = cleanText(text);
  if (/km|mi\b|₹|crore|cr\b|%/i.test(t)) return null;
  const m = t.match(/^(\d{1,4})(?:\s*\(.*\))?$/);
  return m ? Number(m[1]) : null;
}

const pad = (n) => String(n).padStart(2, '0');
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

/** "Sept" or "September" → 9; 0 for a word that is not a month. */
const monthNumber = (word) => (word.length < 3 ? 0 : MONTHS.findIndex((name) => name.startsWith(word.toLowerCase())) + 1);

function isoDate(y, m, d) {
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return `${y}-${pad(m)}-${pad(d)}`;
}

/** Indian-style day-first dates: "21/10/2026", "2/1/2024", "31.12.2021", "7 November 2024". */
export function parseDayFirstDate(text) {
  const t = cleanText(text);
  let m = t.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (m) return isoDate(Number(m[3]), Number(m[2]), Number(m[1]));
  m = t.match(/\b(\d{1,2})\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})\b/);
  if (m) {
    const month = monthNumber(m[2]);
    if (month) return isoDate(Number(m[3]), month, Number(m[1]));
  }
  return null;
}

/**
 * A date at the precision the source gives: "13 November 2026" → "2026-11-13", "September 2027" →
 * "2027-09", "2036" → "2036". The whole text has to be the date, so "mid-2027" and "Expected by
 * 15 August 2026" are null: neither says when anything opened.
 */
export function parseWhen(text) {
  const m = cleanText(text).match(/^(?:(?:(\d{1,2})\s+)?([A-Za-z]+)\.?,?\s+)?(\d{4})$/);
  if (!m) return null;
  const [, day, word, year] = m;
  if (!word) return year;
  const month = monthNumber(word);
  if (!month) return null;
  return day ? isoDate(Number(year), month, Number(day)) : `${year}-${pad(month)}`;
}

/** RFC 822 dates from RSS ("Sun, 01 Nov 2026 08:00:00 GMT") → "2026-11-01" in India Standard Time. */
export function parseRssDate(text) {
  const d = new Date(cleanText(text));
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

/* Delay words a headline can carry. Only the word is recorded: no figure is ever taken from news prose. */
const SIGNALS = [
  { signal: 'deadline', re: /\bdeadlines?\b/i },
  { signal: 'delay', re: /\b(?:delay(?:s|ed)?|postpone(?:s|d|ment)?|pushed (?:back|again)|slips?|slipped|behind schedule)\b/i },
];

/** The delay keyword that appears first in a headline, or null. */
export function newsSignal(title) {
  let best = null;
  for (const { signal, re } of SIGNALS) {
    const m = re.exec(title);
    if (m && (!best || m.index < best.index)) best = { signal, index: m.index };
  }
  return best?.signal ?? null;
}

/**
 * Compares a scraped figure with the curated baseline.
 *   high        within TOLERANCE_PCT of the baseline
 *   low         more than TOLERANCE_PCT apart: needs review, never trusted over the baseline
 *   unchecked   parsed, but the baseline has no figure to check it against
 *   unavailable nothing could be parsed
 */
export function crossCheck(value, baseline, tolerancePct = TOLERANCE_PCT) {
  if (value === null || value === undefined || Number.isNaN(value)) return { confidence: 'unavailable', diffPct: null };
  if (baseline === null || baseline === undefined) return { confidence: 'unchecked', diffPct: null };
  const diffPct = baseline === 0 ? (value === 0 ? 0 : Infinity) : (Math.abs(value - baseline) / Math.abs(baseline)) * 100;
  return { confidence: diffPct > tolerancePct ? 'low' : 'high', diffPct };
}

const figure = (value, unit) => (unit === 'km' ? `${value} km` : `${value} stations`);

/** The note stored beside a cross-checked figure, worded as the site shows it. */
export function checkNote({ value, baseline, confidence, diffPct, unit, reason }) {
  if (confidence === 'unavailable') return reason || 'no figure could be read';
  if (confidence === 'unchecked') return `${figure(value, unit)}, but the curated baseline has no figure to check it against — needs review`;
  const pct = Math.round(diffPct);
  if (confidence === 'low') return `${figure(value, unit)} disagrees with curated baseline ${baseline} by ${pct}% — needs review`;
  return `${figure(value, unit)} agrees with curated baseline ${baseline} (within ${TOLERANCE_PCT}%)`;
}

/** The same check for a date, at the precision both sides have: "2028" agrees with any month of 2028. */
export function crossCheckDate(when, baseline) {
  if (!when) return 'unavailable';
  if (!baseline) return 'unchecked';
  const precision = Math.min(when.length, baseline.length);
  return when.slice(0, precision) === baseline.slice(0, precision) ? 'high' : 'low';
}

export function dateNote({ when, baseline, confidence, reason }) {
  if (confidence === 'unavailable') return reason || 'no date could be read';
  if (confidence === 'unchecked') return `${whenLabel(when)}, but the curated baseline has no date to check it against — needs review`;
  if (confidence === 'low') return `${whenLabel(when)} differs from the curated baseline, ${whenLabel(baseline)} — needs review`;
  return `${whenLabel(when)} agrees with the curated baseline`;
}
