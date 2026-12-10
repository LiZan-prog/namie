import { STD } from '../config.js';
import { esc } from '../lib/dom.js';
import { S, save } from '../supabase.js';

export function meds() {
  const blk = (c, k, t, add) => { const o = S.cat[c]; return `<div class="sub" style="font-weight:600;margin:0 0 8px;color:var(--fg)">${t}</div>${o[k].map((m, i) => { const d = `data-c="${esc(c)}" data-k="${k}" data-i="${i}"`; return `<div class="mrow"><input data-f="n" ${d} value="${esc(m.n)}" placeholder="Medication name"><input data-f="s" ${d} value="${esc(m.s.join(', '))}" placeholder="Strengths, comma separated e.g. 10mg, 20mg"><button type="button" class="x" data-a="delmed" ${d} aria-label="Remove" style="color:var(--mut)">×</button></div>` }).join('')}<button type="button" class="btn sm" data-a="addmed" data-c="${esc(c)}" data-k="${k}">+ ${add}</button>` };
  return `<div class="top"><h2>Medications</h2></div><p class="sub" style="margin:-8px 0 18px">The medications and alternatives for each condition. Changes save automatically and feed the dropdowns when adding or dispensing.</p>` + STD.map(c => { S.cat[c] = S.cat[c] || { meds: [], alts: [] }; return `<div class="box sec"><h3>${esc(c)}</h3>${blk(c, 'meds', 'Medications', 'Add medication')}<div style="height:16px"></div>${blk(c, 'alts', 'Alternative medications', 'Add alternative')}</div>` }).join('');
}
