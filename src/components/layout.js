import { modal } from './dispense-modal.js';
import { DL } from '../config.js';
import { $ } from '../lib/dom.js';
import { addForm } from '../pages/add-patient.js';
import { dash } from '../pages/dashboard.js';
import { login } from '../pages/login.js';
import { meds } from '../pages/medications.js';
import { plist } from '../pages/patients.js';
import { S } from '../supabase.js';

export function render() {
  const focus = document.activeElement && document.activeElement.id, pos = document.activeElement && document.activeElement.selectionStart;
  if (!S.auth) { $('#app').innerHTML = login(); return }
  $('#app').innerHTML = `<header><h1 style="font-size:18px;font-weight:700">Kashiba Mini Hospital</h1><nav><button class="${S.tab === 'dash' ? 'on' : ''}" data-a="goDash">Dashboard</button><button class="${S.tab === 'pts' || S.tab === 'add' ? 'on' : ''}" data-a="goPts">Patients</button><button class="${S.tab === 'meds' ? 'on' : ''}" data-a="goMeds">Medications</button><button data-a="out">Log out</button></nav></header><main>${S.tab === 'dash' ? dash() : S.tab === 'pts' ? plist() : S.tab === 'meds' ? meds() : addForm()}</main>${modal()}${DL}`;
  if (focus === 'q' || focus === 'pq') { const e = $('#' + focus); e.focus(); try { e.setSelectionRange(pos, pos) } catch (x) { } }
}
