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
 const last=prev?prev.sets.map(s=>showSet(s,prev.entry)).join(' · '):'First time recording this exercise';
 const header='<div class="training-card-title"><div><small>'+((e.activityKind==='machine'||e.machine)?'Machine':'Exercise')+' '+(i+1)+'</small><h2>'+esc(e.name)+'</h2>'+(e.machineName&&e.machineName!==e.name?'<small>'+esc(e.machineName)+'</small>':'')+'</div>'+(history.best?'<div class="training-best"><small>Personal best</small><strong>'+esc(showSet(history.best.set,history.best.entry))+'</strong></div>':'')+'</div><p class="training-last"><strong>Previous session:</strong> '+esc(last)+'</p>';
 const rows=e.sets.map((s,j)=>{
  if(!editable)return s.done?line('Set '+(j+1),showSet(s,e)+' · '+s.type):'';
  const fields=timed?control('value',j,s.value,e.mode==='time'?'Seconds':'Metres'):
   (body?'':control('weight',j,s.weight,e.mode==='assisted'?'Assistance ('+e.unit+')':'Weight ('+e.unit+')'))+control('reps',j,s.reps,'Reps');
  return '<div class="training-set '+(timed||body?'single-value':'')+'"><span class="set-number">'+(j+1)+'</span>'+fields+'<label class="set-done"><span>Done</span><input '+attr('done',j)+' type="checkbox" '+(s.done?'checked':'')+'></label><button type="button" class="remove-set" data-act="removeSet" data-id="'+i+'/'+j+'" aria-label="Remove set '+(j+1)+'" title="Remove set">×</button></div>';
 }).join('');
 const extras=editable?'<div class="training-card-actions">'+button('Add set','addSet',i)+(prev?button('Reuse set layout','copySets',i):'')+'</div><details class="advanced"><summary>More exercise options</summary>'+e.sets.map((s,j)=>'<label>Set '+(j+1)+' type<select '+attr('type',j)+'>'+options(enumRows(['working','warm-up','drop','back-off','failure','AMRAP']),s.type)+'</select></label>').join('')+(e.settings?control('settings',-1,e.settings,'Existing machine adjustments','text'):'')+control('notes',-1,e.notes,'Notes (optional)','text')+button('Remove exercise','removeEntry',i)+'</details>':'<small>'+esc([e.settings,e.notes].filter(Boolean).join(' · '))+'</small>';
 return '<section class="panel training-card">'+header+'<div class="training-sets">'+rows+'</div>'+extras+'</section>';
}

export function freshExercise(entry,id){
 return {...entry,id:id(),sets:Array.from({length:Math.max(1,entry.sets.length)},(_,i)=>({id:id(),weight:'',reps:'',value:'',done:false,type:entry.sets[i]?.type||'working'}))};
}
export function newTrainingFrom(source,id,date){
 return {...source,id:id(),rev:0,appointment:'',date,started:Date.now(),ended:null,status:'draft',entries:source.entries.map(e=>freshExercise(e,id))};
}
