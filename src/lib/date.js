
export const iso=d=>d.toISOString().slice(0,10);
export const day=s=>Date.UTC(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10))/864e5;
export const today=()=>{const n=new Date();return iso(new Date(Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())))};
export const ago=n=>iso(new Date((day(today())-n)*864e5));
export const fmt=s=>s?new Date(s+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):'—';
export const toDays=(n,u)=>{n=Number(n);return n>0?n*({days:1,weeks:7,months:30}[u]||1):0};
export const durTxt=m=>m.dur?m.dur+' '+((m.unit||'days').replace(/s$/,m.dur==1?'':'s')):'';
export const age=d=>d?Math.floor((day(today())-day(d))/365.25):null;
