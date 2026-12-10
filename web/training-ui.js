export function completeDraft(workout,validSet){
 let count=0;
 for(const entry of workout.entries){
  for(const set of entry.sets){
   const fields=entry.mode==='time'||entry.mode==='distance'?['value']:entry.mode==='bodyweight'?['reps']:['weight','reps'];
   const filled=fields.some(k=>set[k]!==''&&set[k]!==null&&set[k]!==undefined);
   if(!filled&&!set.done)continue;
   if(!validSet(set,entry))throw Error('Check '+entry.name+': enter all required values, or clear the unused set.');
   set.done=true;count++;
  }
 }
 if(!count)throw Error('Add an exercise and enter at least one set.');
 return count;
}
export function applyVisibleEdits(workout,inputs){
 for(const input of inputs){
  const entry=workout.entries[Number(input.dataset.entry)];
  if(!entry)continue;
  const index=Number(input.dataset.set),key=input.dataset.key;
  if(index<0){if(['settings','notes'].includes(key))entry[key]=input.value;continue;}
  const set=entry.sets[index];
  if(set&&['weight','reps','value','type','done'].includes(key))set[key]=input.type==='checkbox'?input.checked:input.value;
 }
}
export function trainingCard({e,w,i,editable,history,esc,button,line,showSet,options,enumRows}){
 const prev=history.last;
 const attr=(key,j)=>'data-entry="'+i+'" data-set="'+j+'" data-key="'+key+'"';
 const control=(key,j,value,label,type='number')=>'<label><span>'+esc(label)+'</span><input '+attr(key,j)+' type="'+type+'" value="'+esc(value)+'" '+(type==='number'?'min="0" step="'+(key==='reps'?'1':'any')+'" inputmode="'+(key==='reps'?'numeric':'decimal')+'" placeholder="0"':'')+'></label>';
 const timed=['time','distance'].includes(e.mode),body=e.mode==='bodyweight';
 const header='<div class="training-card-title"><div><small>'+((e.activityKind==='machine'||e.machine)?'Machine':'Exercise')+' '+(i+1)+'</small><h2>'+esc(e.name)+'</h2>'+(e.machineName&&e.machineName!==e.name?'<small>'+esc(e.machineName)+'</small>':'')+'</div></div>'+(editable?recordReference(history,e,esc):'');
 const rows=e.sets.map((s,j)=>{
  if(!editable)return s.done?line('Set '+(j+1),showSet(s,e)+' · '+s.type,w.status==='finished'?button('Edit set','correctSet',i+'/'+j)+button('Remove set','removeRecordedSet',i+'/'+j):''):'';
  const fields=timed?control('value',j,s.value,e.mode==='time'?'Seconds':'Metres'):
   (body?'':control('weight',j,s.weight,e.mode==='assisted'?'Assistance ('+e.unit+')':'Weight ('+e.unit+')'))+control('reps',j,s.reps,'Reps');
  const previous=prev?.entry.sets[j];
  const comparison=previous&&prev.sets.includes(previous)?'<small class="set-previous">Previous set '+(j+1)+' · '+esc(showSet(previous,prev.entry))+'</small>':'';
  return '<div class="training-set '+(timed||body?'single-value':'')+'"><span class="set-number">'+(j+1)+'</span>'+fields+'<label class="set-done"><span>Done</span><input '+attr('done',j)+' type="checkbox" '+(s.done?'checked':'')+'></label><button type="button" class="remove-set" data-act="removeSet" data-id="'+i+'/'+j+'" aria-label="Remove set '+(j+1)+'" title="Remove set">×</button>'+comparison+'</div>';
 }).join('');
 const extras=editable?'<div class="training-card-actions">'+button('Add set','addSet',i)+(prev?button('Reuse set layout','copySets',i):'')+'</div><details class="advanced"><summary>More exercise options</summary>'+e.sets.map((s,j)=>'<label>Set '+(j+1)+' type<select '+attr('type',j)+'>'+options(enumRows(['working','warm-up','drop','back-off','failure','AMRAP']),s.type)+'</select></label>').join('')+((e.settings||e.activityKind==='machine'||e.machine)?control('settings',-1,e.settings??'','Machine adjustments (optional)','text'):'')+control('notes',-1,e.notes,'Notes (optional)','text')+'</details><div class="exercise-remove">'+button('Remove exercise','removeEntry',i)+'</div>':'<small>'+esc([e.settings,e.notes].filter(Boolean).join(' · '))+'</small>';
 return '<section class="panel training-card">'+header+'<div class="training-sets">'+rows+'</div>'+extras+'</section>';
}

export function freshExercise(entry,id){
 return {...entry,id:id(),sets:Array.from({length:Math.max(1,entry.sets.length)},(_,i)=>({id:id(),weight:'',reps:'',value:'',done:false,type:entry.sets[i]?.type||'working'}))};
}
export function newTrainingFrom(source,id,date){
 return {...source,id:id(),rev:0,appointment:'',date,started:Date.now(),ended:null,status:'draft',entries:source.entries.map(e=>freshExercise(e,id))};
}

export function recordSnapshot(history,entry){
 const mode=entry.mode,weighted=mode==='weighted'||mode==='assisted',unit=entry.unit==='lb'?'lb':'kg';
 const value=(s,e)=>weighted?Number(s.weight)*(e.unit===unit?1:e.unit==='lb'?0.45359237:2.20462262185):mode==='bodyweight'?Number(s.reps):Number(s.value);
 const fmt=n=>Number(n.toFixed(2)).toString();
 const display=(s,e)=>fmt(value(s,e))+(weighted?' '+unit+' × '+s.reps+' reps':mode==='bodyweight'?' reps':mode==='time'?' sec':' m');
 const label={weighted:'Heaviest weight lifted',assisted:'Lowest assistance',bodyweight:'Most repetitions',time:'Longest duration',distance:'Farthest distance'}[mode]||'Personal best';
 let best=null;
 for(const row of history.history||[])for(const set of row.sets){
  const v=value(set,row.entry);
  if(!Number.isFinite(v))continue;
  const diff=best?v-best.value:0;
  if(!best||(mode==='assisted'?diff<-.000001:diff>.000001)||(Math.abs(diff)<.000001&&Number(set.reps)>Number(best.set.reps)))best={value:v,set,row};
 }
 const last=history.last;
 return {label,best:best?display(best.set,best.row.entry):'',date:best?.row.workout.date||'',warmup:best?.set.type==='warm-up',previous:last?last.sets.map(s=>display(s,last.entry)):[],previousDate:last?.workout.date||''};
}
export function recordReference(history,entry,esc){
 const r=recordSnapshot(history,entry);
 if(!r.best)return '<div class="record-reference empty-reference"><strong>No previous record</strong><small>This is the first recorded performance for this activity and tracking method.</small></div>';
 return '<div class="record-reference"><div class="record-reference-best"><small>ALL-TIME PERSONAL BEST</small><span>'+esc(r.label)+'</span><strong>'+esc(r.best)+'</strong><small>'+esc(r.date+(r.warmup?' · Warm-up':''))+'</small></div><div class="record-reference-last"><small>PREVIOUS SESSION · '+esc(r.previousDate)+'</small><div class="record-previous-sets">'+r.previous.map(x=>'<span>'+esc(x)+'</span>').join('')+'</div></div></div>';
}

// Keep finished sessions valid; remove just the selected completed set.
export function removeRecordedSet(workout,entryId,setId){
 if(workout.status!=='finished')throw Error('Only completed sessions can be corrected.');
 const entry=workout.entries.find(e=>e.id===entryId),set=entry?.sets.find(s=>s.id===setId);
 if(!set?.done)throw Error('Set unavailable.');
 if(workout.entries.reduce((n,e)=>n+e.sets.filter(s=>s.done).length,0)<=1)throw Error('The final recorded set cannot be removed. Edit it instead.');
 entry.sets=entry.sets.filter(s=>s.id!==setId);
 if(!entry.sets.some(s=>s.done))workout.entries=workout.entries.filter(e=>e.id!==entryId);
}
