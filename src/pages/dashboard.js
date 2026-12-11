/**
 * Refill dashboard page.
 *
 * Loads all patients, medication catalog entries, and the monthly substitution
 * count; derives refill metrics and a sortable/filterable result table; and
 * provides the Dispense action used to record a new dispense.
 *
 * @module pages/dashboard
 */

import { CONDITIONS, STATUSES } from '../config.js';
import { countSubstitutionsSince, listCatalog, listPatients, listSubstitutionPatientIdsSince } from '../supabase.js';
import { openDispenseModal } from '../components/dispense-modal.js';
import { catalogMedNames } from '../lib/catalog.js';
import { fmt, today, ageFrom } from '../lib/date.js';
import { $, esc, opts, showLoadError } from '../lib/dom.js';
import { conditionsOf, dueInfo, medLine, medNames, shortTermActive, shortTermEnd } from '../lib/status.js';

/**
 * Render the refill dashboard inside a page container.
 *
 * The dashboard maintains search, condition, medication, and status state in
 * memory for the lifetime of the rendered view. Database data is reloaded after
 * a successful dispense before the table and metrics are redrawn.
 *
 * @param {HTMLElement} view - Container managed by src/main.js.
 * @returns {Promise<void>} Resolves after initial data loading and rendering.
 */
export async function render(view) {
  const s = { patients: [], catalog: {}, subs: 0, substitutedIds: [], q: '', cond: 'All conditions', med: 'All medications', status: 'All statuses', metric: 'all' };

  /** Load patients, medication catalog, and substitutions in parallel. @returns {Promise<void>} */
  async function load() {
    const monthStart = today().slice(0, 7) + '-01';
    const [patients, catalog, subs, substitutedIds] = await Promise.all([
      listPatients(),
      listCatalog(),
      countSubstitutionsSince(monthStart),
      listSubstitutionPatientIdsSince(monthStart),
    ]);
    s.patients = patients;
    s.catalog = catalog;
    s.subs = subs;
    s.substitutedIds = substitutedIds;
  }

  /** Calculate dashboard summary counts. @returns {{overdue: number, week: number, given: number}} */
  function metrics() {
    const t = today();
    let overdue = 0, week = 0, given = 0;
    s.patients.forEach((p) => {
      const i = dueInfo(p);
      if (i.diff < 0) overdue++;
      else if (i.diff <= 7) week++;
      if (p.last_given === t) given++;
    });
    return { overdue, week, given };
  }

  /** Filter and sort patients by current dashboard criteria. @returns {Object[]} */
  function filtered() {
    return s.patients
      .filter((p) => {
        const i = dueInfo(p);
        if (s.metric === 'overdue' && i.diff >= 0) return false;
        if (s.metric === 'week' && !(i.diff >= 0 && i.diff <= 7)) return false;
        if (s.metric === 'given' && p.last_given !== today()) return false;
        if (s.metric === 'substituted' && !s.substitutedIds.includes(p.id)) return false;
        if (s.q && !p.name.toLowerCase().includes(s.q.toLowerCase())) return false;
        if (s.cond !== 'All conditions' && !conditionsOf(p).includes(s.cond)) return false;
        if (s.med !== 'All medications' && !medNames(p).includes(s.med)) return false;
        if (s.status === 'Overdue' && i.kind !== 'overdue') return false;
        if (s.status === 'Substituted' && !p.alt_medication) return false;
        if (s.status === 'Due within 7 days' && !(i.diff >= 0 && i.diff <= 7)) return false;
        if (s.status === 'On track' && i.kind !== 'ok') return false;
        return true;
      })
      .sort((a, b) => dueInfo(a).diff - dueInfo(b).diff);
  }

  /** Build the escaped medication cell for a patient table row. @param {Object} p - Patient record. @returns {string} */
  function medCell(p) {
    const lines = p.alt_medication
      ? `<div>${esc(p.alt_medication)}</div>
         <div class="sub">${esc(p.alt_reason)}</div>${p.medications.slice(1).map((m) => `<div>${esc(medLine(m))}</div>`).join('')}`
      : p.medications.length
        ? p.medications.map((m) => `<div>${esc(medLine(m))}</div>`).join('')
        : '<span class="sub">—</span>';
    const short = p.shortTerm.filter(shortTermActive)
      .map((t) => `<div class="sub">Short-term: ${esc(medLine(t))} for ${esc(t.condition)}, until ${fmt(shortTermEnd(t))}</div>`).join('');
    return lines + short;
  }

  /** Redraw only the dashboard result table. @returns {void} */
  function drawResults() {
    const rows = filtered();
    $('#results', view).innerHTML = `
    <div class="tw">
      <table class="rt rt-d">
        <thead>
          <tr>
            <th>Patient</th>
            <th>Condition</th>
            <th>Medication given</th>
            <th>Last given</th>
            <th>Next due</th>
            <th>Status</th>
            <th style="text-align:right">Action</th>
          </tr>
        </thead>
      <tbody>
      ${rows.length ? rows.map((p) => {
        const i = dueInfo(p);
        const age = ageFrom(p.dob);
        return `<tr>
                  <td>
                    <b>
                    <a class="lnk" href="#/patients/${esc(p.id)}">${esc(p.name)}</a>
                    </b>
                    <div class="sub"
                    >${esc(p.pid)}${p.sex ? ' · ' + esc(p.sex) : ''}${age !== null ? ' · ' + age + ' yrs' : ''}</div></td>
          <td>${conditionsOf(p).map((c) => `<div>${esc(c)}</div>`).join('')}</td><td>${medCell(p)}</td><td>${fmt(p.last_given)}</td><td>${fmt(i.nextDue)}</td>
          <td>${i.kind === 'ok' || i.kind === 'none' ? `<span class="sub">${esc(i.label)}</span>` : `<span class="pill ${i.kind === 'overdue' ? 'od' : ''}">${esc(i.label)}</span>`}</td>
          <td style="text-align:right"><button class="btn p sm" data-dispense="${esc(p.id)}">Dispense</button></td></tr>`;
      }).join('') : `<tr><td colspan="7" style="text-align:center;padding:32px;color:var(--mut)">${s.patients.length ? 'No patients match the selected criteria.' : 'No patients yet. Use “+ Add patient” to register the first one.'}</td></tr>`}
      </tbody></table></div>`;
  }

  /** Render dashboard metrics, filters, and result table. @returns {void} */
  function draw() {
    const m = metrics();
    const conds = ['All conditions', ...new Set([...CONDITIONS, ...s.patients.flatMap(conditionsOf)])];
    const meds = ['All medications', ...new Set([...catalogMedNames(s.catalog), ...s.patients.flatMap(medNames)])];
    view.innerHTML = `
      <div class="top"><h2>Dashboard</h2><a class="btn p" href="#/patients/new">+ Add patient</a></div>
      <div class="grid stats">
        <button type="button" class="box stat${s.metric === 'overdue' ? ' on' : ''}" data-metric="overdue" aria-pressed="${s.metric === 'overdue'}"><p>Overdue</p><b>${m.overdue}</b></button>
        <button type="button" class="box stat${s.metric === 'week' ? ' on' : ''}" data-metric="week" aria-pressed="${s.metric === 'week'}"><p>Due this week</p><b>${m.week}</b></button>
        <button type="button" class="box stat${s.metric === 'given' ? ' on' : ''}" data-metric="given" aria-pressed="${s.metric === 'given'}"><p>Given today</p><b>${m.given}</b></button>
        <button type="button" class="box stat${s.metric === 'substituted' ? ' on' : ''}" data-metric="substituted" aria-pressed="${s.metric === 'substituted'}"><p>Substitutions this month</p><b>${s.subs}</b></button>
      </div>
      <div class="grid filters">
        <input id="q" placeholder="Search by patient name" value="${esc(s.q)}">
        <select id="fc">${opts(conds, s.cond)}</select>
        <select id="fm">${opts(meds, s.med)}</select>
        <select id="fs">${opts(STATUSES, s.status)}</select>
      </div>
      <div id="results"></div>`;
    drawResults();
  }

  view.addEventListener('input', (e) => {
    if (e.target.id === 'q') { s.q = e.target.value; drawResults(); }
  });
  view.addEventListener('change', (e) => {
    const map = { fc: 'cond', fm: 'med', fs: 'status' };
    if (map[e.target.id]) { s[map[e.target.id]] = e.target.value; drawResults(); }
  });
  view.addEventListener('click', (e) => {
    const metric = e.target.closest('[data-metric]');
    if (metric) {
      s.metric = s.metric === metric.dataset.metric ? 'all' : metric.dataset.metric;
      s.q = '';
      s.cond = 'All conditions';
      s.med = 'All medications';
      s.status = 'All statuses';
      draw();
      return;
    }
    const btn = e.target.closest('[data-dispense]');
    if (!btn) return;
    const patient = s.patients.find((p) => p.id === btn.dataset.dispense);
    if (patient) openDispenseModal({ host: view, patient, catalog: s.catalog, onDone: async () => { await load(); draw(); } });
  });

  try {
    await load();
    draw();
  } catch (err) {
    showLoadError(view, err);
  }
}
