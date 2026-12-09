export const UID='YLJDBp1UooQ9A3GAlczvI7SQB8V2';
export const config={apiKey:'AIzaSyA3wNEmxdxEzhIYlUBRNndOr41RsY9yCRw',authDomain:'coach-ahmed-fcecf.firebaseapp.com',projectId:'coach-ahmed-fcecf',storageBucket:'coach-ahmed-fcecf.firebasestorage.app',messagingSenderId:'629534727405',appId:'1:629534727405:web:0735abbad5e52ead6980e4'};
export const email='coachahmed@gymoyifdsc3567w883ewy.com';
export function comparable(a,b){return ['exercise','machine','mode','basis'].every(k=>a[k]===b[k])}
export function norm(s,e){return Number(s.weight)*(e.unit==='lb'?0.45359237:1)}
export function validSet(s,e){return e.mode==='time'||e.mode==='distance'?Number.isFinite(Number(s.value))&&Number(s.value)>0:Number.isInteger(Number(s.reps))&&Number(s.reps)>0&&(e.mode==='bodyweight'||(s.weight!==''&&s.weight!==null&&s.weight!==undefined&&Number.isFinite(Number(s.weight))&&Number(s.weight)>=0))}
export function performance(workouts,client,entry,omit=''){
 const sessions=workouts.filter(w=>w.client===client&&w.status==='finished'&&w.id!==omit).sort((a,b)=>a.date.localeCompare(b.date)||a.started-b.started);
 const history=sessions.flatMap(w=>w.entries.filter(e=>comparable(e,entry)).map(e=>({workout:w,entry:e,sets:e.sets.filter(s=>s.done&&validSet(s,e))}))).filter(h=>h.sets.length);
 let best=null;
 for(const h of history)for(const s of h.sets){
  if(s.type==='warm-up')continue;
  const value=['time','distance'].includes(entry.mode)?Number(s.value):entry.mode==='bodyweight'?Number(s.reps):norm(s,h.entry);
  if(!best||(entry.mode==='assisted'?value<best.value:value>best.value)||(Math.abs(value-best.value)<0.000001&&Number(s.reps)>Number(best.set.reps)))best={...h,set:s,value};
 }
 return {history,best,last:history.at(-1)};
}
export function overlap(slots,start,end,omit){return slots.some(s=>s.id!==omit&&s.start<end&&start<s.end)}
export function localDate(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
export function showSet(s,e){if(e.mode==='time')return s.value+' sec';if(e.mode==='distance')return s.value+' m';if(e.mode==='bodyweight')return s.reps+' reps';return s.weight+' '+e.unit+' × '+s.reps}
