import './styles.css';
import { altBlk, setMode } from './components/dispense-modal.js';
import { render } from './components/layout.js';
import { CONDS, OTH, blankM } from './config.js';
import { allMeds, condsOf, mline, tgt, uncovered } from './lib/catalog.js';
import { day, iso, toDays, today } from './lib/dates.js';
import { $, EYE } from './lib/dom.js';
import { S, blank, save, saveCat } from './supabase.js';

document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
  if (a === 'pw') { const i = b.parentNode.querySelector('input'), show = i.type === 'password'; i.type = show ? 'text' : 'password'; b.innerHTML = show ? EYEOFF : EYE; b.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); return }
  if (a === 'addAlt') { $('#arows').insertAdjacentHTML('beforeend', altBlk(Date.now(), true)); return }
  if (a === 'rmAlt') { b.closest('.ablk').remove(); return }
  if (a === 'editMed' || a === 'cancelEditMed') { const i = b.dataset.i, pn = $('#em' + i), w = b.parentNode, eb = w.querySelector('[data-a=editMed]'), cb = w.querySelector('[data-a=cancelEditMed]'), opening = a === 'editMed' && pn.classList.contains('hide'); if (a === 'cancelEditMed') pn.querySelectorAll('input,select').forEach(e => { if (e.tagName === 'SELECT') [...e.options].forEach(o => { o.selected = o.defaultSelected }); else e.value = e.defaultValue }); pn.classList.toggle('hide', !opening); eb.textContent = opening ? 'Save' : 'Edit'; eb.classList.toggle('p', opening); cb.classList.toggle('hide', !opening); return }
  if (a === 'goDash') { S.tab = 'dash' } else if (a === 'goAdd') { S.tab = 'add' } else if (a === 'goPts') { S.tab = 'pts'; S.view = null; S.addMed = false; S.addCondP = false } else if (a === 'viewp') { S.tab = 'pts'; S.view = b.dataset.id; S.addMed = false; S.addCondP = false } else if (a === 'backp') { S.view = null; S.addMed = false; S.addCondP = false } else if (a === 'addCondP') { S.addCondP = true; S.nc = { cond: '', custom: '' } } else if (a === 'cancelCond') { S.addCondP = false } else if (a === 'delcond') { const p = S.pts.find(x => x.id === S.view); if (p && p.extra) { p.extra.splice(+b.dataset.i, 1); save() } } else if (a === 'pcf') { S.pc = b.dataset.c } else if (a === 'goMeds') { S.tab = 'meds' } else if (a === 'addmed') { S.cat[b.dataset.c][b.dataset.k].push({ n: '', s: [] }); saveCat() } else if (a === 'delmed') { S.cat[b.dataset.c][b.dataset.k].splice(+b.dataset.i, 1); saveCat() } else if (a === 'delnote') { const p = S.pts.find(x => x.id === S.view); if (p && p.notes) { p.notes.splice(+b.dataset.i, 1); save() } } else if (a === 'out') { S.auth = false }
  else if (a === 'stf') { S.st = b.dataset.s }
  else if (a === 'closeToast') { S.toast = false }
  else if (a === 'showMed') { S.form.showMed = true }
  else if (a === 'hideMed') { S.form.showMed = false }
  else if (a === 'addCond') { const u = CONDS.find(c => c !== S.form.cond && !S.form.extra.some(r => r.cond === c)) || OTH; S.form.extra.push({ cond: u, custom: '' }) }
  else if (a === 'delCond') { S.form.extra.splice(+b.dataset.i, 1) }
  else if (a === 'addMore') { S.form.more.push(blankM()) }
  else if (a === 'delMore') { S.form.more.splice(+b.dataset.i, 1) }
  else if (a === 'addMed') { S.addMed = true; S.nm = blankM() }
  else if (a === 'cancelMed') { S.addMed = false }
  else if (a === 'delmore') { const p = S.pts.find(x => x.id === S.view); if (p && p.more) { p.more.splice(+b.dataset.i, 1); save() } }
  else if (a === 'delst') { const p = S.pts.find(x => x.id === S.view); if (p && p.short) { p.short.splice(+b.dataset.i, 1); save() } }
  else if (a === 'digest') { S.sending = true; render(); setTimeout(() => { S.sending = false; S.toast = true; render(); setTimeout(() => { S.toast = false; render() }, 5000) }, 900); return }
  else if (a === 'disp') { S.disp = S.pts.find(p => p.id === b.dataset.id); S.dispErr = '' }
  else if (a === 'closeDisp') { S.disp = null; S.dispErr = '' }
  render();
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') { S.q = t.value; render() }
  else if (t.id === 'pq') { S.pq = t.value; render() }
  else if (t.id === 'ncother') { S.nc.custom = t.value }
  else if (t.closest('#af,#mf') && t.name && t.type !== 'checkbox') { const g = tgt(t.name); if (g) g[0][g[1]] = t.value; else if (t.closest('#af')) S.form[t.name] = t.value }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'pc') { S.pc = t.value; render() } else if (t.id === 'fc') { S.c = t.value; render() } else if (t.id === 'fm') { S.m = t.value; render() } else if (t.id === 'fs') { S.st = t.value; render() }
  else if (t.id === 'ncsel') { S.nc.cond = t.value; render() }
  else if (t.name === 'mode' && t.closest('#df')) { setMode(t.value) }
  else if (t.id === 'da') { const d = $('#dalt'); d.classList.toggle('hide', !t.checked); d.querySelectorAll('.asel').forEach(x => x.required = t.checked); d.querySelectorAll('.aoth').forEach(x => x.required = t.checked && !x.classList.contains('hide')); d.querySelector('input[name=reason]').required = t.checked }
  else if (t.classList && t.classList.contains('asel')) { const o = t.parentNode.querySelector('.aoth'); o.classList.toggle('hide', t.value !== OTH); o.required = t.value === OTH }
  else if (t.id === 'dst') { const d = $('#dstf'); d.classList.toggle('hide', !t.checked); d.querySelectorAll('[data-r]').forEach(e => e.required = t.checked) }
  else if (t.closest('#af,#mf') && tgt(t.name)) { const g = tgt(t.name); g[0][g[1]] = t.value; if (g[1] === 'med') g[0].str = ''; if (t.tagName === 'SELECT') render() }
  else if (t.closest('#af') && t.name === 'isAlt') { S.form.isAlt = t.checked; render() }
  else if (t.closest('#af') && t.name === 'cond') { S.form.cond = t.value; S.form.med = ''; S.form.str = ''; S.form.alt = ''; S.form.more.forEach(r => { r.med = ''; r.str = '' }); render() }
  else if (t.closest('#af') && (t.name === 'med' || t.name === 'str' || t.name === 'alt')) { S.form[t.name] = t.value; if (t.name === 'med') S.form.str = ''; render() }
  else if (t.dataset && t.dataset.f) { const m = S.cat[t.dataset.c][t.dataset.k][+t.dataset.i]; if (t.dataset.f === 'n') m.n = t.value.trim(); else m.s = t.value.split(',').map(x => x.trim()).filter(Boolean); saveCat() }
});
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target;
  if (f.id === 'lf') { S.auth = true; S.tab = 'dash' }
  else if (f.id === 'af') {
    const x = S.form, pid = 'ID ' + String(Math.max(0, ...S.pts.map(p => parseInt(String(p.pid).replace(/\D/g, '')) || 0)) + 1).padStart(4, '0'), alt = x.showMed && x.isAlt ? (x.alt === OTH ? x.altOther : x.alt).trim() : '', last = x.showMed ? (x.last || today()) : '';
    S.pts = [{ id: String(Date.now()), pid, name: x.name.trim(), phone: x.phone, dob: x.dob, sex: x.sex, addr: x.addr.trim(), village: (x.village || '').trim(), cond: x.cond === 'Other (specify)' ? x.custom.trim() : x.cond, extra: [...new Set(x.extra.map(r => r.cond === OTH ? (r.custom || '').trim() : r.cond).filter(Boolean))].filter(c => c !== (x.cond === OTH ? x.custom.trim() : x.cond)), med: x.showMed ? (x.med === OTH ? x.medOther : x.med).trim() : '', str: x.showMed ? (x.str === OTH ? x.strOther : x.str).trim() : '', form: x.form, dose: x.showMed ? (x.dose || 'Standard dosage') : '', every: Number(x.every) || 30, last, alt, reason: alt ? x.reason.trim() : '', hist: last ? [{ d: last, alt }] : [], more: x.showMed ? x.more.map(r => ({ med: (r.med === OTH ? r.medOther : r.med).trim(), str: (r.str === OTH ? r.strOther : r.str).trim(), form: r.form, dose: (r.dose || '').trim() || 'Standard dosage' })) : [], short: [] }, ...S.pts];
    S.form = blank(); S.tab = 'dash'; save();
  } else if (f.id === 'mf') { const p = S.pts.find(x => x.id === S.view), o = S.nm; if (p) { (p.more = p.more || []).push({ med: (o.med === OTH ? o.medOther : o.med).trim(), str: (o.str === OTH ? o.strOther : o.str).trim(), form: o.form, dose: (o.dose || '').trim() || 'Standard dosage' }); S.addMed = false; save() } }
  else if (f.id === 'sf') { const p = S.pts.find(x => x.id === S.view), v = new FormData(f); if (p) { (p.short = p.short || []).unshift({ id: String(Date.now()), d: v.get('d'), med: String(v.get('med')).trim(), str: String(v.get('str')).trim(), form: v.get('form'), dose: String(v.get('dose')).trim() || 'Standard dosage', cond: String(v.get('cond')).trim(), days: Number(v.get('days')) || 5 }); save() } }
  else if (f.id === 'cf') { const p = S.pts.find(x => x.id === S.view), n = (S.nc.cond === OTH ? S.nc.custom : S.nc.cond).trim(); if (p && n && !condsOf(p).includes(n)) { (p.extra = p.extra || []).push(n) } S.addCondP = false; save() }
  else if (f.id === 'nf') { const p = S.pts.find(x => x.id === S.view), t = f.elements.t.value.trim(); if (p && t) { (p.notes = p.notes || []).unshift({ d: today(), t }); save() } }
  else if (f.id === 'df') {
    const p = S.disp, v = new FormData(f), mode = v.get('mode') || 'cur';
    if (mode === 'cur') {
      const u = uncovered(p), nm = u.map((c, i) => ({ med: String(v.get('cm' + i + '_med') || '').trim(), str: String(v.get('cm' + i + '_str') || '').trim(), form: v.get('cm' + i + '_form'), dose: String(v.get('cm' + i + '_dose') || '').trim() || 'Standard dosage', dur: Number(v.get('cm' + i + '_dur')) || 0, unit: v.get('cm' + i + '_unit') || 'days' })).filter(x => x.med);
      if (p.med) allMeds(p).forEach((m, j) => { if (v.get('em' + j + '_dose') === null) return; const t = j ? p.more[j - 1] : p; const nn = String(v.get('em' + j + '_med') || '').trim(); if (nn) t.med = nn; t.str = String(v.get('em' + j + '_str') || '').trim(); t.form = v.get('em' + j + '_form') || t.form; t.dose = String(v.get('em' + j + '_dose')).trim() || 'Standard dosage'; t.dur = Number(v.get('em' + j + '_dur')) || 0; t.unit = v.get('em' + j + '_unit') || 'days' });
      if (!p.med && !u.length) { p.med = String(v.get('nmed')).trim(); p.str = String(v.get('nstr')).trim(); p.form = v.get('nform'); p.dose = String(v.get('ndose')).trim() || 'Standard dosage'; p.dur = Number(v.get('ndur')) || 0; p.unit = v.get('nunit') || 'days'; p.every = toDays(p.dur, p.unit) || 30 }
      else if (!p.med) { if (!nm.length) { S.dispErr = 'Select a medication for at least one condition.'; render(); return } const f0 = nm.shift(); p.med = f0.med; p.str = f0.str; p.form = f0.form; p.dose = f0.dose; p.dur = f0.dur; p.unit = f0.unit; p.every = p.every || 30; p.more = nm }
      else if (nm.length) { p.more = [...(p.more || []), ...nm] }
      const ds = allMeds(p).map(m => toDays(m.dur, m.unit)).filter(Boolean); if (ds.length) p.every = Math.min(...ds);
      p.last = v.get('d'); p.alt = ''; p.altMeds = []; p.reason = '';
      const nxi = v.get('nxi') || 'auto', nxd = v.get('nxd'), addD = n => iso(new Date((day(p.last) + n) * 864e5)), shared = nxi === 'custom' ? (nxd || '') : nxi === 'auto' ? '' : addD(Number(nxi));
      allMeds(p).forEach((m, j) => { const own = v.get('nx' + j), aut = p.every || 30; (j ? p.more[j - 1] : p).nx = own || shared || addD(aut) });
      const nxl = allMeds(p).map(m => m.nx).filter(Boolean).sort(); if (nxl.length) p.every = Math.max(1, day(nxl[0]) - day(p.last));
      p.nxWhy = String(v.get('nxr') || '').trim();
      (p.hist = p.hist || []).push({ d: p.last, alt: '', why: p.nxWhy, rx: allMeds(p).map(m => ({ m: mline(m), dose: m.dose, nx: m.nx })) });
    } else if (mode === 'alt') {
      const am = [...f.querySelectorAll('.ablk')].map(r => { const g = k => String(r.querySelector("[name$='_" + k + "']").value || '').trim(); return { med: g('med'), str: g('str'), form: g('form'), dose: g('dose') || 'Standard dosage', dur: Number(g('dur')) || 0, unit: g('unit') || 'days' } }).filter(x => x.med);
      if (!am.length) return;
      p.altMeds = am; p.alt = am.map(mline).join(' + '); p.reason = String(v.get('reason')).trim();
      const ds = am.map(m => toDays(m.dur, m.unit)).filter(Boolean); if (ds.length) p.every = Math.min(...ds);
      p.last = v.get('d');[p, ...(p.more || [])].forEach(t => { t.nx = '' }); (p.hist = p.hist || []).push({ d: p.last, alt: p.alt, why: p.reason });
    } else {
      (p.short = p.short || []).unshift({ id: String(Date.now()), d: v.get('d'), med: String(v.get('stmed')).trim(), str: String(v.get('ststr')).trim(), form: v.get('stform'), dose: String(v.get('stdose')).trim() || 'Standard dosage', cond: String(v.get('stcond')).trim(), days: Number(v.get('stdays')) || 5 });
    }
    S.disp = null; S.dispErr = ''; save();
  }
  render();
});
render();
