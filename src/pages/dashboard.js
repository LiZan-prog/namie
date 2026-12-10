import { STD } from '../config.js';
import { allMeds, condsOf, medNames, mline } from '../lib/catalog.js';
import { day, fmt, today } from '../lib/dates.js';
import { esc, opts } from '../lib/dom.js';
import { filtered, info, metrics, stActive, stEnd } from '../lib/status.js';
import { meds } from './medications.js';
import { S } from '../supabase.js';

export function medCell(p) { const st = (p.short || []).filter(stActive).map(s => `<div class='sub'>Short-term: ${esc(mline(s))} for ${esc(s.cond)}, until ${fmt(stEnd(s))}</div>`).join(''); const more = (p.more || []).map(m => `<div>${esc(mline(m))}</div>`).join(''); return (p.alt ? `${p.alt.split(' + ').map(a => `<div>${esc(a)}</div>`).join('')}<div class='sub'>${esc(p.reason)}</div>${more}` : p.med ? allMeds(p).map(m => `<div>${esc(mline(m))}${m.nx ? `<span class='sub'> · next ${fmt(m.nx)}</span>` : ''}</div>`).join('') : '<span class=sub>—</span>') + st }
export function dash() {
  const m = metrics(), rows = filtered();
  const conds = ['All conditions', ...new Set([...STD, ...S.pts.flatMap(condsOf)])];
  const meds = ['All medications', ...new Set([...STD.flatMap(c => ['meds', 'alts'].flatMap(k => ((S.cat[c] || {})[k] || []).map(m => (m.n || '').split(' ')[0]))), ...S.pts.flatMap(medNames)].filter(Boolean))];
  const sts = ['All statuses', 'Active medication', 'Overdue', 'Given today', 'Substituted', 'Due within 7 days', 'On track'];
  return `${S.toast ? `<div class="toast"><div><b>Due digest sent</b><div style="font-size:12px;opacity:.8">Summary of overdue and due-this-week patients sent to pharmacist@clinic.com (simulated).</div></div><button class="x" data-a="closeToast">×</button></div>` : ''}
 <div class="top"><h2>Dashboard</h2><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn sm" data-a="digest"${S.sending ? ' disabled' : ''}>${S.sending ? 'Sending…' : 'Send due email digest'}</button><button class="btn p" data-a="goAdd">+ Add patient</button></div></div>
 <div class="grid stats"><div class="box stat" data-a="stf" data-s="Active medication" style="cursor:pointer"><p>Active medication</p><b>${m.a}</b></div><div class="box stat" data-a="stf" data-s="Overdue" style="cursor:pointer"><p>Overdue</p><b>${m.o}</b></div><div class="box stat" data-a="stf" data-s="Due within 7 days" style="cursor:pointer"><p>Due this week</p><b>${m.w}</b></div><div class="box stat" data-a="stf" data-s="Given today" style="cursor:pointer"><p>Given today</p><b>${m.g}</b></div><div class="box stat"><p>Substitutions this month</p><b>${m.s}</b></div></div>
 <div class="grid filters"><input id="q" placeholder="Search by name, address or village" value="${esc(S.q)}"><select id="fc">${opts(conds, S.c)}</select><select id="fm">${opts(meds, S.m)}</select><select id="fs">${opts(sts, S.st)}</select></div>
 <div class="tw"><table class="rt rt-d"><thead><tr><th>Patient</th><th>Condition</th><th>Medication given</th><th>Last given</th><th>Next due</th><th>Status</th><th style="text-align:right">Action</th></tr></thead><tbody>
 ${rows.length ? rows.map(p => {
    const i = info(p); return `<tr><td><b>${esc(p.name)}</b><div class="sub">${esc(p.pid)}${p.sex ? ' · ' + esc(p.sex) : ''}${p.dob ? ' · ' + Math.floor((day(today()) - day(p.dob)) / 365.25) + ' yrs' : ''}</div></td><td>${condsOf(p).map(c => `<div>${esc(c)}</div>`).join('')}</td>
 <td>${medCell(p)}</td>
 <td>${fmt(p.last)}</td><td>${fmt(i.nd)}</td>
 <td>${i.t === 'ok' || i.t === 'none' ? `<span class="sub">${esc(i.l)}</span>` : `<span class="pill ${i.t === 'overdue' ? 'od' : ''}">${esc(i.l)}</span>`}</td>
 <td style="text-align:right"><button class="btn p sm" data-a="disp" data-id="${esc(p.id)}">Dispense</button></td></tr>`
  }).join('') : `<tr><td colspan="7" style="text-align:center;padding:32px;color:var(--mut)">No patients match the selected criteria.</td></tr>`}
 </tbody></table></div>`;
}
