import { FORMS, OTHER } from '../config.js';
import { medNamesFor, strengthsFor } from '../lib/catalog.js';
import { opts, toggle } from '../lib/dom.js';

// A block of fields for ONE medication: Medication + Strength dropdowns (from the catalog,
// with an "Other (specify)" choice), Form, and Dose. Used when adding a patient, adding a
// medication to a patient, and dispensing to a patient who has no medication for a condition yet.
//
//   conditions - one condition or a list of them; the dropdown shows their medications together
//   optional   - true: the Medication field may be left empty ("Not dispensing now") and
//                read() then returns null
//
// Returns { el, read }. Put "el" in the page; call read() on submit to get the values.
export function createMedicationPicker(catalog, conditions, { optional = false } = {}) {
  const el = document.createElement('div');
  const names = medNamesFor(catalog, conditions);
  el.innerHTML = `
    <div class="two">
      <div><label>Medication</label>
        <select data-f="med"${optional ? '' : ' required'}><option value="">${optional ? 'Not dispensing now' : 'Select'}</option>${opts([...names, OTHER], '')}</select>
        <input data-f="medOther" class="hide" placeholder="Specify medication" style="margin-top:8px"></div>
      <div><label>Strength</label>
        <select data-f="str"></select>
        <input data-f="strOther" class="hide" placeholder="Specify strength" style="margin-top:8px"></div>
    </div>
    <div class="two">
      <div><label>Form</label><select data-f="form">${opts(FORMS, 'Tablet')}</select></div>
      <div><label>Dose and frequency</label><input data-f="dose" placeholder="e.g. 1 tablet twice daily"></div>
    </div>`;

  /** Get a field by data-f key. @param {string} name - Field key. @returns {HTMLElement|null} */
  const f = (name) => el.querySelector(`[data-f="${name}"]`);

  /** Populate strength choices for the selected medication. @returns {void} */
  function fillStrengths() {
    const list = strengthsFor(catalog, conditions, f('med').value);
    f('str').innerHTML = `<option value="">Not specified</option>${opts([...list, OTHER], '')}`;
    syncOther();
  }

  /** Synchronize custom-medication and custom-strength input visibility. @returns {void} */
  function syncOther() {
    const medOther = f('med').value === OTHER;
    const strOther = f('str').value === OTHER;
    toggle(f('medOther'), medOther);
    f('medOther').required = medOther;
    toggle(f('strOther'), strOther);
    f('strOther').required = strOther;
  }

  el.addEventListener('change', (e) => {
    if (e.target === f('med')) fillStrengths();
    else syncOther();
  });
  fillStrengths();

  /**
   * Read the current picker values.
   * @returns {Object|null} Medication fields, or null for an empty optional picker.
   */
  function read() {
    if (optional && !f('med').value) return null;
    const med = f('med').value === OTHER ? f('medOther').value : f('med').value;
    const str = f('str').value === OTHER ? f('strOther').value : f('str').value;
    return {
      medication: med.trim(),
      strength: str.trim(),
      form: f('form').value,
      dose: f('dose').value.trim() || 'Standard dosage',
    };
  }

  return { el, read };
}
