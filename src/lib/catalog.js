// Helpers for the medication catalog: { [condition]: { meds: [{id,name,strengths}], alts: [...] } }
// Most helpers accept ONE condition (a string) or SEVERAL (an array), because a patient can have
// more than one chronic condition. Results from several conditions are merged without repeats.
const first = (name) => String(name || '').split(' ')[0];
/** Normalize one condition or an array of conditions into an array. @param {string|string[]} c - Condition value(s). @returns {string[]} */
const asList = (c) => (Array.isArray(c) ? c : [c]);
/** Remove duplicate values in insertion order. @param {Array} list - Values to de-duplicate. @returns {Array} */
const uniq = (list) => [...new Set(list)];

/** Return named regular medications for one or more conditions. */
export const medsFor = (catalog, conditions) =>
  asList(conditions).flatMap((c) => (catalog[c] || {}).meds || []).filter((m) => m.name);

/** Return unique medication names for one or more conditions. */
export const medNamesFor = (catalog, conditions) => uniq(medsFor(catalog, conditions).map((m) => m.name));

/** Return unique strengths configured for a medication and set of conditions. */
export const strengthsFor = (catalog, conditions, medName) =>
  uniq(medsFor(catalog, conditions).filter((m) => m.name === medName).flatMap((m) => m.strengths));

/** Build dropdown labels for alternatives, including configured strengths. @param {Object} catalog - Medication catalog. @param {string|string[]} conditions - Conditions to include. @returns {string[]} */
export const altLabels = (catalog, conditions) =>
  uniq(
    asList(conditions).flatMap((c) =>
      ((catalog[c] || {}).alts || [])
        .filter((a) => a.name)
        .flatMap((a) => (a.strengths.length ? a.strengths.map((s) => `${a.name} ${s}`) : [a.name]))),
  );

/** Return conditions whose catalog lists the supplied medication. @param {Object} catalog - Medication catalog. @param {string[]} conditions - Conditions to inspect. @param {string} medName - Medication name. @returns {string[]} */
export const conditionsFor = (catalog, conditions, medName) =>
  conditions.filter((c) => ((catalog[c] || {}).meds || []).some((m) => m.name === medName));

/** Return first words of every regular and alternative catalog drug for dashboard filtering.
 * @param {Object} catalog - Medication catalog grouped by condition.
 * @returns {string[]} Unique, non-empty first words.
 */
export function catalogMedNames(catalog) {
  return Object.values(catalog).flatMap((c) => [...c.meds, ...c.alts].map((m) => first(m.name))).filter(Boolean);
}
