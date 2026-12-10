import { allMeds, condsOf, medNames } from './catalog.js';
import { day, iso, today } from './dates.js';
import { S } from '../supabase.js';

export const stActive = s => day(today()) <= day(s.d) + Number(s.days) - 1;
export const stEnd = s => iso(new Date((day(s.d) + Number(s.days) - 1) * 864e5));
export function info(p) {
  if (!p.last) return { nd: '', diff: 9999, t: 'none', l: 'No medication given' };
  const nxs = allMeds(p).map(m => m.nx).filter(Boolean).sort(), due = nxs.length ? day(nxs[0]) : day(p.last) + Number(p.every), diff = due - day(today());
  const nd = iso(new Date(due * 864e5)); let t, l;
  if (diff < 0) { t = 'overdue'; l = 'Overdue by ' + (-diff) + (diff == -1 ? ' day' : ' days') }
  else if (p.alt) { t = 'sub'; l = 'Substituted' }
  else if (diff <= 7) { t = 'soon'; l = diff == 0 ? 'Due today' : 'Due in ' + diff + (diff == 1 ? ' day' : ' days') }
  else { t = 'ok'; l = 'On track' }
  return { nd, diff, t, l };
}
export function filtered() {
  return S.pts.filter(p => {
    const i = info(p);
    if (S.q && ![p.name, p.addr, p.village].some(x => String(x || '').toLowerCase().includes(S.q.toLowerCase()))) return false;
    if (S.c !== 'All conditions' && !condsOf(p).includes(S.c)) return false;
    if (S.m !== 'All medications' && !medNames(p).includes(S.m)) return false;
    if (S.st === 'Overdue' && i.t !== 'overdue') return false;
    if (S.st === 'Substituted' && !p.alt) return false; if (S.st === 'Active medication' && !p.med) return false; if (S.st === 'Given today' && !(p.hist || []).some(h => h.d === today())) return false;
    if (S.st === 'Due within 7 days' && !(i.diff >= 0 && i.diff <= 7)) return false;
    if (S.st === 'On track' && i.t !== 'ok') return false;
    return true;
  }).sort((a, b) => info(a).diff - info(b).diff);
}
export function metrics() {
  const t = today(), mo = t.slice(0, 7); let o = 0, w = 0, g = 0, s = 0;
  S.pts.forEach(p => { const i = info(p); if (i.diff < 0) o++; else if (i.diff <= 7) w++; if (p.last === t) g++; (p.hist || []).forEach(h => { if (h.alt && h.d.slice(0, 7) === mo) s++ }) });
  return { o, w, g, s, a: S.pts.filter(p => p.med).length };
}
