import { CONDITIONS } from '../config.js';
import { addCatalogRow, deleteCatalogRow, listCatalog, updateCatalogRow } from '../supabase.js';
import { esc, notify, reportError, showLoadError } from '../lib/dom.js';

/**
 * Render medication-catalog editing for each configured chronic condition.
 *
 * Catalog changes save when a field loses focus and are reloaded after a row is
 * added or removed.
 *
 * @param {HTMLElement} view - Page container managed by src/main.js.
 * @returns {Promise<void>} Resolves after catalog data is loaded and rendered.
 */
export async function render(view) {
  let catalog = {};

  /**
   * Render a medication or alternative-medication section.
   * @param {string} condition - Chronic condition name.
   * @param {'medication'|'alternative'} kind - Catalog row kind.
   * @param {string} title - Section heading.
   * @param {string} addLabel - Label for the add button.
   * @returns {string} Section HTML.
   */
  function block(condition, kind, title, addLabel) {
    const list = (catalog[condition] || {})[kind === 'medication' ? 'meds' : 'alts'] || [];
    return `<div class="sub" style="font-weight:600;margin:0 0 8px;color:var(--fg)">${title}</div>
      ${list.map((m) => `<div class="mrow" data-row="${esc(m.id)}">
        <input data-field="name" value="${esc(m.name)}" placeholder="Medication name" aria-label="Medication name">
        <input data-field="strengths" value="${esc(m.strengths.join(', '))}" placeholder="Strengths, comma separated e.g. 10mg, 20mg" aria-label="Strengths">
        <button type="button" class="x" data-delete="${esc(m.id)}" aria-label="Remove" style="color:var(--mut)">×</button></div>`).join('')}
      <button type="button" class="btn sm" data-add="${kind}" data-cond="${esc(condition)}">+ ${addLabel}</button>`;
  }

  /** Render the complete medication catalog page. @returns {void} */
  function draw() {
    view.innerHTML = `<div class="top"><h2>Medications</h2></div>
      <p class="sub" style="margin:-8px 0 18px">The medications and alternatives for each condition. Changes save automatically and feed the dropdowns when adding or dispensing.</p>
      ${CONDITIONS.map((condition) => `<div class="box sec"><h3>${esc(condition)}</h3>
        ${block(condition, 'medication', 'Medications', 'Add medication')}
        <div style="height:16px"></div>
        ${block(condition, 'alternative', 'Alternative medications', 'Add alternative')}</div>`).join('')}`;
  }

  /** Reload catalog data and redraw the page. @returns {Promise<void>} */
  async function reload() {
    catalog = await listCatalog();
    draw();
  }

  // Save a row when either of its fields is changed.
  view.addEventListener('change', async (e) => {
    const row = e.target.closest('[data-row]');
    if (!row) return;
    const name = row.querySelector('[data-field="name"]').value.trim();
    const strengths = row.querySelector('[data-field="strengths"]').value
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);
    try {
      await updateCatalogRow(row.dataset.row, { name, strengths });
      notify('Saved');
    } catch (err) {
      reportError(err);
    }
  });

  view.addEventListener('click', async (e) => {
    const add = e.target.closest('[data-add]');
    const del = e.target.closest('[data-delete]');
    try {
      if (add) {
        await addCatalogRow(add.dataset.cond, add.dataset.add);
        await reload();
      } else if (del) {
        await deleteCatalogRow(del.dataset.delete);
        await reload();
      }
    } catch (err) {
      reportError(err);
    }
  });

  try {
    await reload();
  } catch (err) {
    showLoadError(view, err);
  }
}
