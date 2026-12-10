import { OTH } from '../config.js';
import { S } from '../supabase.js';

export const altLabels = c => ((S.cat[c] || {}).alts || []).filter(a => a.n).flatMap(a => a.s.length ? a.s.map(s => a.n + ' ' + s) : [a.n]);
export const allMeds = p => p.med ? [{ med: p.med, str: p.str, form: p.form, dose: p.dose, dur: p.dur, unit: p.unit, nx: p.nx }, ...(p.more || [])] : [];
export const altList = p => [...new Set(condsOf(p).flatMap(c => altLabels(c)))];
export const mline = m => [m.med, m.str, (m.form || '').toLowerCase()].filter(Boolean).join(' ');
export const condsOf = p => [p.cond, ...(p.extra || [])].filter(Boolean);
export const formConds = f => [f.cond, ...f.extra.map(r => r.cond)].filter(c => c && c !== OTH);
export const medNames = p => [...allMeds(p).map(m => m.med.split(' ')[0]), ...(p.alt || '').split(' + ').map(x => x.split(' ')[0]), ...(p.short || []).map(s => s.med.split(' ')[0])].filter(Boolean);
export function tgt(n) { let m; if (m = n.match(/^x(\d+)_(.+)$/)) return S.form.extra[+m[1]] ? [S.form.extra[+m[1]], m[2]] : null; if (m = n.match(/^m(\d+)_(.+)$/)) return S.form.more[+m[1]] ? [S.form.more[+m[1]], m[2]] : null; if (m = n.match(/^nm_(.+)$/)) return [S.nm, m[1]]; return null }
export const condFor = (p, m) => condsOf(p).filter(c => ((S.cat[c] || {}).meds || []).some(x => x.n === m.med));
export const uncovered = p => { const ms = allMeds(p); return condsOf(p).filter(c => !ms.some(m => condFor(p, m).includes(c))) };
