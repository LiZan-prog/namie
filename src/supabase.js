// =====================================================================
// The ONLY file that talks to Supabase. Every database read/write in the
// app goes through a function exported from here, so if data looks wrong
// or a save fails, this is the one place to look.
// =====================================================================
import { createClient } from '@supabase/supabase-js';
import { CONDITIONS, DEFAULT_REFILL_DAYS } from './config.js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

// False when the two environment variables were not provided (see .env.example).
export const isConfigured = Boolean(url && key);
const db = isConfigured ? createClient(url, key) : null;

/**
 * Convert a Supabase result into data or throw an operation-specific error.
 * @param {{data: *, error: Object|null}} result - Supabase query result.
 * @param {string} what - Human-readable operation name.
 * @returns {*} Supabase result data.
 * @throws {Error} When Supabase returns an error.
 */
function check(result, what) {
  if (result.error) throw new Error(`${what}: ${result.error.message}`);
  return result.data;
}

/** Compare records by created_at so Supabase rows have a stable display order. */
const byCreated = (a, b) => String(a.created_at).localeCompare(String(b.created_at));

// ---------- sign in ----------
/**
 * Get the currently authenticated Supabase session.
 * @returns {Promise<Object|null>} Session object, or null when signed out.
 */
export async function getSession() {
  const { data } = await db.auth.getSession();
  return data.session;
}

/**
 * Subscribe to authentication state changes.
 * @param {(session: Object|null) => void} callback - Invoked after auth state changes.
 * @returns {void}
 */
export function onAuthChange(callback) {
  // setTimeout avoids calling the database from inside the auth callback (a known Supabase pitfall).
  db.auth.onAuthStateChange((_event, session) => setTimeout(() => callback(session), 0));
}

/**
 * Sign in a pharmacist with email and password.
 * @param {string} email - Supabase Auth email.
 * @param {string} password - Supabase Auth password.
 * @returns {Promise<void>}
 * @throws {Error} When Supabase rejects the credentials.
 */
export async function signIn(email, password) {
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
}

/** End the current Supabase Auth session. @returns {Promise<void>} */
export async function signOut() {
  await db.auth.signOut();
}

// ---------- patients ----------
const PATIENT_SELECT = '*, patient_medications(*), short_term_treatments(*)';

/**
 * Flatten nested Supabase relationships into the patient shape used by pages.
 * @param {Object} p - Raw patient row with nested medication and treatment arrays.
 * @returns {Object} Patient record with medications and shortTerm properties.
 */
function shape(p) {
  const { patient_medications, short_term_treatments, ...rest } = p;
  return {
    ...rest,
    extra_conditions: rest.extra_conditions || [],
    medications: [...(patient_medications || [])].sort(byCreated),
    shortTerm: [...(short_term_treatments || [])].sort(
      (a, b) => String(b.prescribed_on).localeCompare(String(a.prescribed_on)) || byCreated(b, a),
    ),
  };
}

/**
 * Load all patients with regular medications and short-term treatments.
 * @returns {Promise<Object[]>} Patients sorted by database creation time.
 */
export async function listPatients() {
  const rows = check(await db.from('patients').select(PATIENT_SELECT).order('created_at'), 'Loading patients');
  return rows.map(shape);
}

/**
 * Load one patient and all related records.
 * @param {string} id - Patient UUID.
 * @returns {Promise<Object|null>} Shaped patient, or null if absent.
 */
export async function getPatient(id) {
  const row = check(await db.from('patients').select(PATIENT_SELECT).eq('id', id).maybeSingle(), 'Loading patient');
  return row ? shape(row) : null;
}

// fields: name, phone, dob, sex, address, condition, extra_conditions, refill_every, last_given, alt_medication, alt_reason
// medications: [{ medication, strength, form, dose }]  (may be empty)
/**
 * Create a patient and optional initial medications and dispense record.
 *
 * If medication or dispense setup fails, the patient row is deleted so a
 * partial registration is not left behind.
 *
 * @param {Object} fields - Patient table fields.
 * @param {Object[]} medications - Initial regular medication rows.
 * @returns {Promise<Object>} Inserted patient row.
 */
export async function createPatient(fields, medications) {
  const patient = check(await db.from('patients').insert(fields).select().single(), 'Saving patient');
  try {
    if (medications.length) {
      check(
        await db.from('patient_medications').insert(medications.map((m) => ({
          ...m,
          patient_id: patient.id,
          next_refill: fields.last_given ? addDaysIso(fields.last_given, fields.refill_every) : null,
        }))),
        'Saving medication',
      );
    }
    if (fields.last_given) {
      const given = medications.map((m) => m.medication + (m.strength ? ' ' + m.strength : '')).join(' + ');
      check(
        await db.from('dispenses').insert({
          patient_id: patient.id,
          dispensed_on: fields.last_given,
          alternative: fields.alt_medication || '',
          medications_given: given,
        }),
        'Recording dispense',
      );
    }
  } catch (err) {
    await db.from('patients').delete().eq('id', patient.id); // do not leave a half-saved patient behind
    throw err;
  }
  return patient;
}

/** Update editable patient fields. @param {string} id - Patient UUID. @param {Object} fields - Fields to update. @returns {Promise<void>} */
export async function updatePatient(id, fields) {
  check(await db.from('patients').update(fields).eq('id', id), 'Updating patient');
}

/**
 * Replace a patient's additional chronic conditions.
 * @param {string} id - Patient UUID.
 * @param {string[]} list - Additional condition names.
 * @returns {Promise<void>}
 */
export async function setExtraConditions(id, list) {
  check(await db.from('patients').update({ extra_conditions: list }).eq('id', id), 'Saving conditions');
}

/** Delete a patient and cascade its related records. @param {string} id - Patient UUID. @returns {Promise<void>} */
export async function deletePatient(id) {
  check(await db.from('patients').delete().eq('id', id), 'Deleting patient');
}

// ---------- regular medication ----------
/** Add regular medication to a patient. @param {string} patientId - Patient UUID. @param {Object} med - Medication fields. @returns {Promise<void>} */
export async function addMedication(patientId, med) {
  check(await db.from('patient_medications').insert({ ...med, patient_id: patientId }), 'Saving medication');
}

/** Remove a regular medication row. @param {string} id - Medication UUID. @returns {Promise<void>} */
export async function removeMedication(id) {
  check(await db.from('patient_medications').delete().eq('id', id), 'Removing medication');
}

/** Add days to an ISO date (YYYY-MM-DD) in local time. */
function addDaysIso(iso, n) {
  const d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + n);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** Whole days from one ISO date to another. */
function daysBetween(a, b) {
  return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);
}

// ---------- dispensing ----------
/**
 * Load dispense history for a patient newest first.
 * @param {string} patientId - Patient UUID.
 * @returns {Promise<Object[]>} Dispense rows.
 */
export async function listDispenses(patientId) {
  return check(
    await db.from('dispenses').select('*').eq('patient_id', patientId)
      .order('dispensed_on', { ascending: false }).order('created_at', { ascending: false }),
    'Loading dispense history',
  );
}

/**
 * Count substitute dispenses from an inclusive ISO date.
 * @param {string} isoDate - YYYY-MM-DD start date.
 * @returns {Promise<number>} Number of substitute records.
 */
export async function countSubstitutionsSince(isoDate) {
  const { count, error } = await db.from('dispenses')
    .select('id', { count: 'exact', head: true })
    .gte('dispensed_on', isoDate)
    .neq('alternative', '');
  if (error) throw new Error(`Counting substitutions: ${error.message}`);
  return count || 0;
}

/**
 * Get patient IDs that had at least one substitute dispense from an inclusive date.
 * @param {string} isoDate - YYYY-MM-DD start date.
 * @returns {Promise<string[]>} Unique patient IDs.
 */
export async function listSubstitutionPatientIdsSince(isoDate) {
  const rows = check(
    await db.from('dispenses')
      .select('patient_id')
      .gte('dispensed_on', isoDate)
      .neq('alternative', ''),
    'Loading substitutions',
  );
  return [...new Set(rows.map((row) => row.patient_id))];
}

// opts: { date, newMedications, refillEvery, alternative, reason, shortTerm }
//  - newMedications: [{ medication, strength, form, dose }] chosen in the window for conditions
//    that have no medication on file yet (may be empty when the patient already has medication)
//  - refillEvery is only used when the patient has no medication yet
//  - alternative is '' when no substitute was given
//  - shortTerm is optional: { medication, strength, form, dose, condition, days }
/**
 * Record a dispense and update the patient's refill state.
 * @param {Object} patient - Patient record with medications.
 * @param {Object} opts - Dispense options.
 * @returns {Promise<void>}
 */
export async function recordDispense(patient, opts) {
  let meds = patient.medications;
  const firstTime = meds.length === 0;
  const added = opts.newMedications || [];
  if (firstTime && !added.length) throw new Error('Select a medication for at least one condition.');

  // Shared next-refill date: the one chosen in the window, or the usual interval.
  const every = (firstTime && opts.refillEvery) || patient.refill_every || DEFAULT_REFILL_DAYS;
  const sharedNext = opts.nextRefill || addDaysIso(opts.date, every);
  const own = new Map(
    (opts.medicationRefills || []).filter((r) => r.nextRefill).map((r) => [r.medicationId, r.nextRefill]),
  );
  const nextFor = (m) => own.get(m.id) || sharedNext;

  if (added.length) {
    const rows = check(
      await db.from('patient_medications')
        .insert(added.map((m) => ({ ...m, patient_id: patient.id, next_refill: sharedNext })))
        .select(),
      'Saving medication',
    );
    meds = [...meds, ...[...rows].sort(byCreated)];
  }

  // Existing medications get their own next-refill date.
  await Promise.all(patient.medications.map(async (m) => {
    check(
      await db.from('patient_medications').update({ next_refill: nextFor(m) }).eq('id', m.id),
      'Updating refill date',
    );
  }));

  const given = meds.map((m) => m.medication + (m.strength ? ' ' + m.strength : '')).join(' + ');
  check(
    await db.from('dispenses').insert({
      patient_id: patient.id,
      dispensed_on: opts.date,
      alternative: opts.alternative || '',
      medications_given: given,
      medications_detail: meds.map((m) => ({
        medication: m.medication,
        strength: m.strength || '',
        dose: m.dose || '',
        next_refill: nextFor(m),
      })),
    }),
    'Recording dispense',
  );

  // The patient's overall due date follows the earliest medication date.
  const earliest = meds.map(nextFor).sort()[0];
  const patch = {
    last_given: opts.date,
    alt_medication: opts.alternative || '',
    alt_reason: opts.alternative ? opts.reason || '' : '',
    refill_every: Math.max(1, daysBetween(opts.date, earliest)),
  };
  check(await db.from('patients').update(patch).eq('id', patient.id), 'Updating patient');
  if (opts.shortTerm) await addShortTerm(patient.id, { ...opts.shortTerm, prescribed_on: opts.date });
}

// ---------- short-term treatments ----------
// t: { prescribed_on, medication, strength, form, dose, condition, days }
/** Add a short-term treatment. @param {string} patientId - Patient UUID. @param {Object} t - Treatment fields. @returns {Promise<void>} */
export async function addShortTerm(patientId, t) {
  check(await db.from('short_term_treatments').insert({ ...t, patient_id: patientId }), 'Saving short-term treatment');
}

/** Remove a short-term treatment. @param {string} id - Treatment UUID. @returns {Promise<void>} */
export async function removeShortTerm(id) {
  check(await db.from('short_term_treatments').delete().eq('id', id), 'Removing short-term treatment');
}

// ---------- pharmacist notes ----------
/** Load newest-first pharmacist notes for a patient. @param {string} patientId - Patient UUID. @returns {Promise<Object[]>} */
export async function listNotes(patientId) {
  return check(
    await db.from('notes').select('*').eq('patient_id', patientId).order('created_at', { ascending: false }),
    'Loading notes',
  );
}

/** Add a pharmacist note. @param {string} patientId - Patient UUID. @param {string} body - Note text. @returns {Promise<void>} */
export async function addNote(patientId, body) {
  check(await db.from('notes').insert({ patient_id: patientId, body }), 'Saving note');
}

/** Remove a pharmacist note. @param {string} id - Note UUID. @returns {Promise<void>} */
export async function removeNote(id) {
  check(await db.from('notes').delete().eq('id', id), 'Removing note');
}

// ---------- medication catalog (the Medications page) ----------
/**
 * Load the medication catalog grouped by condition.
 * @returns {Promise<Object<string, {meds: Object[], alts: Object[]}>>}
 */
export async function listCatalog() {
  const rows = check(await db.from('medication_catalog').select('*').order('sort_order'), 'Loading medication list');
  const catalog = {};
  CONDITIONS.forEach((c) => { catalog[c] = { meds: [], alts: [] }; });
  rows.forEach((r) => {
    if (!catalog[r.condition]) catalog[r.condition] = { meds: [], alts: [] };
    const entry = { id: r.id, name: r.name, strengths: r.strengths || [] };
    (r.kind === 'medication' ? catalog[r.condition].meds : catalog[r.condition].alts).push(entry);
  });
  return catalog;
}

/** Add a blank catalog row for editing. @param {string} condition - Condition name. @param {'medication'|'alternative'} kind - Catalog row kind. @returns {Promise<void>} */
export async function addCatalogRow(condition, kind) {
  check(await db.from('medication_catalog').insert({ condition, kind, name: '', strengths: [] }), 'Adding medication');
}

/** Update a catalog row name and strength list. @param {string} id - Catalog UUID. @param {{name: string, strengths: string[]}} values - Updated values. @returns {Promise<void>} */
export async function updateCatalogRow(id, { name, strengths }) {
  check(await db.from('medication_catalog').update({ name, strengths }).eq('id', id), 'Saving medication');
}

/** Delete a medication catalog row. @param {string} id - Catalog UUID. @returns {Promise<void>} */
export async function deleteCatalogRow(id) {
  check(await db.from('medication_catalog').delete().eq('id', id), 'Removing medication');
}
