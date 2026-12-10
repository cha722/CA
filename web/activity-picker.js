import {recordReference,recordSnapshot} from './training-ui.js';
import {defaultTracking} from './coach-ui.js';
const machineEquipment=m=>/^(machine|cable)$/i.test(m.equipment||'');
const normalize=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
export function activityChoices(moves,machines,kind,recent=[]){
 const custom=recent.filter(e=>typeof e.exercise==='string'&&e.exercise.startsWith('custom:'+kind+':')).map(e=>({id:e.exercise,name:e.name,equipment:kind==='machine'?'machine':'body only',previousCustom:true}));
 if(kind==='machine')return [...machines.map(m=>({id:'machine:'+m.id,name:m.name,group:m.type||'',equipment:'machine',machineId:m.id,registered:true})),...moves.filter(machineEquipment),...custom];
 return [...moves.filter(m=>!machineEquipment(m)),...custom];
}
export function activityForm(unit,esc){
 return '<div class="activity-picker"><fieldset class="activity-kind"><legend>What did the client do?</legend><label><input type="radio" name="activityKind" value="movement" checked><span><b>Exercise / movement</b><small>Free weights or bodyweight</small></span></label><label><input type="radio" name="activityKind" value="machine"><span><b>Machine</b><small>Choose a gym machine</small></span></label></fieldset><label><span id="activity-search-label">Find exercise</span><input name="move" type="search" required autocomplete="off" placeholder="Search by name"></label><input type="hidden" name="selectedActivity"><div id="exercise-results" class="exercise-results"></div><p class="selected-activity" id="selected-activity" hidden></p><div id="activity-record-reference" aria-live="polite" hidden></div><div class="activity-measurement"><label>Track performance by<select name="mode" aria-label="Track performance by"><option value="weighted">Weight + repetitions</option><option value="bodyweight">Repetitions (no weight)</option><option value="assisted">Assistance + repetitions</option><option value="time">Duration (seconds)</option><option value="distance">Distance (metres)</option></select></label><label id="activity-unit">Unit<select name="unit"><option value="kg" '+(unit==='kg'?'selected':'')+'>Kilograms (kg)</option><option value="lb" '+(unit==='lb'?'selected':'')+'>Pounds (lb)</option></select></label></div><div class="initial-set"><strong>First set <small>(optional now)</small></strong><div class="activity-measurement"><label id="initial-weight">Weight<input name="initialWeight" type="number" min="0" step="any" inputmode="decimal" placeholder="0"></label><label id="initial-reps">Repetitions<input name="initialReps" type="number" min="1" step="1" inputmode="numeric" placeholder="0"></label><label id="initial-value" hidden><span>Seconds</span><input name="initialValue" type="number" min="0.01" step="any" inputmode="decimal"></label></div><small>You can enter the results here or after adding the activity.</small></div><details class="advanced"><summary>Optional load convention</summary><label>Load is measured<select name="basis"><option value="total">Total</option><option value="per hand">Per hand</option><option value="per side">Per side</option></select></label></details></div>';
}
export function wireActivityForm(dialog,moves,machines,esc,getHistory=()=>({history:[]}),recent=[]){
 const find=n=>dialog.querySelector(n),input=find('[name=move]'),results=find('#exercise-results'),selected=find('[name=selectedActivity]'),summary=find('#selected-activity'),mode=find('[name=mode]'),kind=()=>find('[name=activityKind]:checked').value;
 const choicesByKind=Object.fromEntries(['movement','machine'].map(k=>[k,activityChoices(moves,machines,k,recent).map(m=>({...m,searchKey:normalize([m.name,m.group,m.equipment].join(' ')),nameKey:normalize(m.name)})).sort((a,b)=>Number(!!b.registered)-Number(!!a.registered)||a.name.localeCompare(b.name))]));
 const historyCache=new Map(),defaultUnit=find('[name=unit]').value;const recentKeys=new Map(recent.map((e,i)=>[JSON.stringify([e.exercise,e.machine||'']),i]));
 const historyFor=entry=>{const key=JSON.stringify([entry.exercise,entry.machine,entry.mode,entry.basis]);if(!historyCache.has(key))historyCache.set(key,getHistory(entry));return historyCache.get(key);};
 const reference=()=>{const panel=find('#activity-record-reference');if(!selected.value){panel.hidden=true;return;}try{const a=resolveActivity(Object.fromEntries(new FormData(dialog.querySelector('form'))),moves,machines);const entry={exercise:a.move.id,machine:a.machine,mode:a.mode,basis:a.basis,unit:a.unit};const others=otherWeightRecords(entry,historyFor);panel.innerHTML=recordReference(historyFor(entry),entry,esc)+(others.length?'<div class="other-weight-records"><small>OTHER RECORDED LOAD METHODS</small>'+others.map(r=>'<div><span>'+esc(r.basis)+'</span><strong>'+esc(r.best)+'</strong></div>').join('')+'</div>':'');panel.hidden=false;}catch{panel.hidden=true;}};
 const preview=m=>{if(!recentKeys.has(JSON.stringify([m.id,m.machineId||''])))return '';const p=preferredTracking(m,kind(),recent,defaultUnit),e={exercise:m.id,machine:m.machineId||'',...p};const r=recordSnapshot(historyFor(e),e);return r.best?'<span class="picker-record"><small>'+esc(r.label)+'</small><strong>'+esc(r.best)+'</strong></span>':'';};
 const showFields=()=>{const weighted=['weighted','assisted'].includes(mode.value),timed=['time','distance'].includes(mode.value);for(const [id,visible] of [['activity-unit',weighted],['initial-weight',weighted],['initial-reps',!timed],['initial-value',timed]]){const el=find('#'+id);el.hidden=!visible;el.querySelector('input,select').disabled=!visible;}find('#initial-weight').firstChild.textContent=mode.value==='assisted'?'Assistance':'Weight';find('#initial-value span').textContent=mode.value==='time'?'Seconds':'Metres';reference();};
 const choose=m=>{selected.value=m.id;input.value=m.name;summary.hidden=false;summary.textContent='Selected: '+m.name;const pref=preferredTracking(m,kind(),recent,defaultUnit);mode.value=pref.mode;find('[name=basis]').value=pref.basis;find('[name=unit]').value=pref.unit;showFields();};
 const draw=()=>{const q=normalize(input.value),choices=choicesByKind[kind()],matched=choices.filter(m=>m.searchKey.includes(q)),found=[...matched].sort((a,b)=>{const rank=m=>recentKeys.get(JSON.stringify([m.id,m.machineId||'']));return Number(!!b.registered)-Number(!!a.registered)||Number(b.nameKey.startsWith(q))-Number(a.nameKey.startsWith(q))||(rank(a)??99999)-(rank(b)??99999)||a.name.localeCompare(b.name)});results.innerHTML='<small class="muted">'+found.length+' matching '+(kind()==='machine'?'machines':'exercises')+'</small>'+found.slice(0,30).map(m=>'<button type="button" class="exercise-option '+(selected.value===m.id?'selected':'')+'" data-choice="'+esc(m.id)+'" data-pick="'+esc(m.name)+'"><strong>'+esc(m.name)+'</strong><small>'+esc([m.registered?'Your gym machine':[m.group,m.equipment].filter(Boolean).join(' · '),recentKeys.has(JSON.stringify([m.id,m.machineId||'']))?'Previously used':''].filter(Boolean).join(' · '))+'</small>'+preview(m)+'</button>').join('')+(q&&!found.some(m=>normalize(m.name)===q)?'<button type="button" class="exercise-option custom-choice" data-custom><strong>Use “'+esc(input.value.trim())+'”</strong><small>Add an activity not listed in the library</small></button>':'');};
 input.addEventListener('input',()=>{selected.value='';summary.hidden=true;reference();draw()});
 results.addEventListener('click',ev=>{const b=ev.target.closest('[data-choice],[data-custom]');if(!b)return;if(b.hasAttribute('data-custom')){const name=input.value.trim();choose({id:'custom:'+kind()+':'+normalize(name),name,equipment:kind()==='machine'?'machine':'body only'});}else{const m=choicesByKind[kind()].find(m=>m.id===b.dataset.choice);if(m)choose(m);}draw()});
 dialog.querySelectorAll('[name=activityKind]').forEach(r=>r.addEventListener('change',()=>{input.value='';selected.value='';summary.hidden=true;find('#activity-search-label').textContent=kind()==='machine'?'Find machine':'Find exercise';mode.value=kind()==='machine'?'weighted':'bodyweight';mode.querySelector('option[value=bodyweight]').disabled=kind()==='machine';showFields();draw()}));
 mode.addEventListener('change',showFields);find('[name=unit]').addEventListener('change',reference);find('[name=basis]').addEventListener('change',reference);mode.value='bodyweight';showFields();draw();
}
export function resolveActivity(values,moves,machines){
 const kind=values.activityKind==='machine'?'machine':'movement',name=String(values.move||'').trim();
 if(!name||name.length>140)throw Error('Choose an activity or enter a name of up to 140 characters.');
 const choices=activityChoices(moves,machines,kind);
 const choice=choices.find(m=>m.id===values.selectedActivity&&normalize(m.name)===normalize(name))||choices.find(m=>normalize(m.name)===normalize(name));
 const customId='custom:'+kind+':'+normalize(name);
 if(!choice&&values.selectedActivity!==customId)throw Error('Choose a result or select the custom activity.');
 const move=choice||{id:customId,name,equipment:kind==='machine'?'machine':'body only'};
 const mode=values.mode;
 if(!['weighted','bodyweight','assisted','time','distance'].includes(mode)||kind==='machine'&&mode==='bodyweight')throw Error('Choose a valid performance measurement.');
 return {move,machine:move.machineId||'',mode,basis:values.basis||'total',unit:values.unit==='lb'?'lb':'kg',kind};
}
export function initialResult(entry,values,validSet){
 const fields=entry.mode==='time'||entry.mode==='distance'?{value:values.initialValue||''}:entry.mode==='bodyweight'?{reps:values.initialReps||''}:{weight:values.initialWeight||'',reps:values.initialReps||''};
 if(!Object.values(fields).some(v=>v!==''))return entry;
 const set={...entry.sets[0],...fields};
 if(!validSet(set,entry))throw Error('Complete the first set or leave its fields blank.');
 entry.sets[0]=set;return entry;
}

export function recentActivityChoices(workouts,client){
 const latest=new Map(),ordered=workouts.filter(w=>w.client===client&&w.status==='finished').slice().sort((a,b)=>b.date.localeCompare(a.date)||b.started-a.started);
 for(const w of ordered)for(const e of w.entries){if(!e.sets.some(s=>s.done))continue;const key=JSON.stringify([e.exercise,e.machine||'']);if(!latest.has(key))latest.set(key,e);}
 return [...latest.values()];
}
export function preferredTracking(choice,kind,recent,unit){
 const prev=recent.find(e=>e.exercise===choice.id&&(e.machine||'')===(choice.machineId||''));
 const defaultMode=defaultTracking(choice);
 const mode=prev&&!(kind==='machine'&&prev.mode==='bodyweight')?prev.mode:kind==='machine'?(defaultMode==='assisted'?'assisted':defaultMode==='time'?'time':'weighted'):defaultMode;
 return {mode,basis:prev?.basis||'total',unit:prev?.unit||unit};
}

export function otherWeightRecords(entry,getHistory){
 return ['total','per hand','per side'].filter(basis=>entry.mode!=='weighted'||entry.basis!==basis).map(basis=>{
  const e={...entry,mode:'weighted',basis};
  return {basis,...recordSnapshot(getHistory(e),e)};
 }).filter(r=>r.best);
}
