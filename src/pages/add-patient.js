import { extraConds, moreRows } from '../components/medication-picker.js';
import { CONDS, FORMS, OTH } from '../config.js';
import { altLabels, formConds } from '../lib/catalog.js';
import { today } from '../lib/dates.js';
import { esc, opts } from '../lib/dom.js';
import { S } from '../supabase.js';

export function addForm() {
  const f = S.form;
  const fcs = formConds(f), cats = fcs.map(c => S.cat[c] || { meds: [], alts: [] }), ml = [...new Set(cats.flatMap(c => c.meds).filter(m => m.n).map(m => m.n))], sl = [...new Set(cats.flatMap(c => c.meds).filter(m => m.n === f.med).flatMap(m => m.s))], al = [...new Set(fcs.flatMap(c => altLabels(c)))];
  const sel = (nm, list, v, oth, ph) => `<select name="${nm}" required><option value="">Select</option>${opts([...list, OTH], v)}</select>${v === OTH ? `<input name="${nm}Other" required placeholder="${ph}" style="margin-top:8px" value="${esc(oth)}">` : ''}`;
  const medSel = sel('med', ml, f.med, f.medOther, 'Specify medication'), strSel = sel('str', sl, f.str, f.strOther, 'Specify strength'), altSel = sel('alt', al, f.alt, f.altOther, 'Specify alternative');
  return `<div class="form"><h2 class="title" style="margin-bottom:20px">Add patient</h2><form id="af">
 <div class="box sec"><h3>Patient details</h3><div class="two"><div><label>Full name</label><input name="name" required placeholder="e.g. John Banda" value="${esc(f.name)}"></div></div>
 <div class="two" style="margin:0"><div><label>Phone number</label><input name="phone" type="tel" placeholder="e.g. +260 97 000 0000" value="${esc(f.phone)}"></div><div><label>Condition</label><select name="cond">${opts(CONDS, f.cond)}</select>${f.cond === 'Other (specify)' ? `<input name="custom" required placeholder="Specify condition" style="margin-top:8px" value="${esc(f.custom)}">` : ''}${extraConds(f)}</div></div><div class="two" style="margin:14px 0 0"><div><label>Date of birth</label><input name="dob" type="date" required max="${today()}" value="${esc(f.dob)}"></div><div><label>Sex</label><select name="sex" required><option value="">Select</option>${opts(['Female', 'Male'], f.sex)}</select></div></div><div style="margin-top:14px"><label>Address</label><input name="addr" required placeholder="e.g. House number, street, area, town" value="${esc(f.addr)}"></div><div style="margin-top:14px"><label>Village</label><input name="village" placeholder="e.g. Kashiba" value="${esc(f.village)}"></div></div>
 ${!f.showMed ? `<div class="box sec"><h3>Medication <span class="sub" style="font-weight:400">(optional)</span></h3><p class="sub" style="margin:0 0 12px">Leave this out to register the patient now and dispense later.</p><button type="button" class="btn sm" data-a="showMed">Dispense medication</button></div>` : `<div class="box sec"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px"><h3 style="margin:0">Medication</h3><button type="button" class="btn sm" data-a="hideMed">Remove</button></div><div class="two"><div><label>Medication</label>${medSel}</div><div><label>Strength</label>${strSel}</div></div>
 <div class="two"><div><label>Form</label><select name="form">${opts(FORMS, f.form)}</select></div><div><label>Dose and frequency</label><input name="dose" placeholder="e.g. 1 tablet twice daily" value="${esc(f.dose)}"></div></div>
 ${moreRows(f)}
 <div class="two"><div><label>Refill every (days)</label><input name="every" type="number" min="1" value="${esc(f.every)}"></div><div><label>Date last given</label><input name="last" type="date" value="${esc(f.last)}"></div></div>
 <label class="chk"><input type="checkbox" name="isAlt" ${f.isAlt ? 'checked' : ''}>Alternative medication given instead</label>
 ${f.isAlt ? `<div class="two" style="margin:14px 0 0"><div><label>Alternative given</label>${altSel}</div><div><label>Reason</label><input name="reason" required placeholder="e.g. Out of stock" value="${esc(f.reason)}"></div></div>` : ''}</div>`}
 <div class="acts"><button type="button" class="btn" data-a="goDash">Cancel</button><button class="btn p">Save patient</button></div></form></div>`;
}
