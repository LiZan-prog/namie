import { addDays, dayNum, iso, today } from './date.js';

/**
 * Calculate refill due date, sorting distance, status kind, and display label.
 * Patients who have never received medication use diff 9999.
 * @param {Object} p - Patient record with refill fields.
 * @returns {{nextDue: string, diff: number, kind: string, label: string}}
 */
export function dueInfo(p) {
  if (!p.last_given) return { nextDue: '', diff: 9999, kind: 'none', label: 'No medication given' };
  const due = dayNum(p.last_given) + Number(p.refill_every);
  const diff = due - dayNum(today());
  const nextDue = iso(new Date(due * 864e5));
  if (diff < 0) return { nextDue, diff, kind: 'overdue', label: `Overdue by ${-diff} ${diff === -1 ? 'day' : 'days'}` };
  if (p.alt_medication) return { nextDue, diff, kind: 'sub', label: 'Substituted' };
  if (diff <= 7) return { nextDue, diff, kind: 'soon', label: diff === 0 ? 'Due today' : `Due in ${diff} ${diff === 1 ? 'day' : 'days'}` };
  return { nextDue, diff, kind: 'ok', label: 'On track' };
}

/** Return all chronic conditions, with the primary condition first. */
export const conditionsOf = (p) => [p.condition, ...(p.extra_conditions || [])].filter(Boolean);

/** Format a medication record as name, strength, and lowercase form. @param {Object} m - Medication record. @returns {string} */
export const medLine = (m) => [m.medication, m.strength, (m.form || '').toLowerCase()].filter(Boolean).join(' ');

/** Calculate the inclusive final short-term treatment date. @param {Object} s - Treatment record. @returns {string} */
export const shortTermEnd = (s) => addDays(s.prescribed_on, Number(s.days) - 1);
/** Determine whether a short-term treatment is active today. @param {Object} s - Treatment record. @returns {boolean} */
export const shortTermActive = (s) => dayNum(today()) <= dayNum(s.prescribed_on) + Number(s.days) - 1;

/** Extract the first word of a medication name. @param {string} name - Medication name. @returns {string} */
const first = (name) => String(name || '').split(' ')[0];

/** Extract first words from regular, substitute, and short-term drug names. @param {Object} p - Patient record. @returns {string[]} */
export const medNames = (p) =>
  [
    ...p.medications.map((m) => first(m.medication)),
    first(p.alt_medication),
    ...p.shortTerm.map((s) => first(s.medication)),
  ].filter(Boolean);
