import { CONDITIONS } from '../config.js';

/** Remove duplicate and blank condition names while preserving display capitalization.
 * @param {Array<*>} values - Condition names.
 * @returns {string[]} Unique condition names.
 */
export function uniqueConditions(values) {
  const conditions = new Map();
  values.forEach((value) => {
    const condition = String(value || '').trim();
    const key = condition.toLowerCase();
    if (condition && !conditions.has(key)) conditions.set(key, condition);
  });
  return [...conditions.values()];
}

/** Return a patient's primary and additional conditions in display order. */
export function patientConditions(patient) {
  const values = Array.isArray(patient?.conditions) && patient.conditions.length
    ? patient.conditions
    : [patient?.condition];

  return uniqueConditions(values);
}

/** Return whether a patient includes the supplied condition. */
export function hasCondition(patient, condition) {
  return patientConditions(patient).includes(condition);
}

/** Return whether a patient has at least one condition outside the configured list. */
export function hasOtherCondition(patient) {
  return patientConditions(patient).some((condition) => !CONDITIONS.includes(condition));
}