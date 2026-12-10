import { STD } from '../config.js';
import { condsOf } from '../lib/catalog.js';
import { age } from '../lib/dates.js';
import { esc, opts } from '../lib/dom.js';
import { detail } from './patient-detail.js';
import { S } from '../supabase.js';

export function plist() {
  if (S.view) { const p = S.pts.find(x => x.id === S.view); if (p) return detail(p); S.view = null }
  const q = S.pq.toLowerCase(), rows = S.pts.filter(p => [p.name, p.pid, p.addr, p.village].some(x => String(x || '').toLowerCase().includes(q)) && (S.pc === 'All conditions' || (S.pc === 'Other' ? condsOf(p).some(c => !STD.includes(c)) : condsOf(p).includes(S.pc))));
  const cl = [...STD, 'Other'];
  const card = (c, l) => `<button type="button" class="box cc ${S.pc === c ? 'on' : ''}" data-a="pcf" data-c="${esc(c)}"><span>${esc(l)}</span><b>${c === 'All conditions' ? S.pts.length : c === 'Other' ? S.pts.filter(p => condsOf(p).some(x => !STD.includes(x))).length : S.pts.filter(p => condsOf(p).includes(c)).length}</b></button>`;
  return `<div class="top"><h2>Patients</h2><button class="btn p" data-a="goAdd">+ Add patient</button></div>
 <div class="grid stats" style="margin-bottom:18px">${card('All conditions', 'All patients')}${cl.map(c => card(c, c)).join('')}</div>
 <div class="grid filters"><input id="pq" placeholder="Search by name, ID, address or village" value="${esc(S.pq)}"><select id="pc">${opts(['All conditions', ...cl], S.pc)}</select></div>
 <div class="tw"><table class="rt rt-p"><thead><tr><th>Patient</th><th>Sex</th><th>Age</th><th>Phone</th><th>Condition</th><th style="text-align:right">Details</th></tr></thead><tbody>
 ${rows.length ? rows.map(p => `<tr><td><b>${esc(p.name)}</b><div class="sub">${esc(p.pid)}</div></td><td>${esc(p.sex) || '—'}</td><td>${p.dob ? age(p.dob) : '—'}</td><td>${esc(p.phone) || '—'}</td><td>${condsOf(p).map(c => `<div>${esc(c)}</div>`).join('')}</td><td style="text-align:right"><button class="btn sm" data-a="viewp" data-id="${esc(p.id)}">View</button></td></tr>`).join('') : `<tr><td colspan="6" style="text-align:center;padding:32px;color:var(--mut)">No patients found.</td></tr>`}
 </tbody></table></div>`;
}
