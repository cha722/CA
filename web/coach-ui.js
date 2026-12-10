
const clientUI=new Map();
const icon=(name)=>{const paths={training:'<path d="M6 5v14M18 5v14M3 9v6M21 9v6M6 12h12"/>',activities:'<path d="M3 12h4l3-7 4 14 3-7h4"/>',progress:'<path d="m3 17 6-6 4 4 8-9M15 6h6v6"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',history:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2"/>'};return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(paths[name]||paths.activities)+'</svg>'};
const dateFormat=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const shortDate=d=>{const date=new Date(d+'T00:00:00Z');return Number.isFinite(date.getTime())?dateFormat.format(date):'Not recorded'};
const categoryName=m=>({weighted:'Weight lifted',assisted:'Assistance',bodyweight:'Repetitions',time:'Duration',distance:'Distance'}[m]||'Performance');
const recordKey=r=>JSON.stringify([r.entry.exercise,r.entry.machine,r.mode,r.entry.basis]);
function profileChart(r,esc){
 const pts=r.trend,unit=r.metric;
 if(pts.length<2)return '<div class="profile-chart-empty">'+icon('progress')+'<strong>First performance recorded</strong><small>Record this activity again to compare results over time.</small></div>';
 const vals=pts.map(p=>p.value),min=Math.min(...vals),max=Math.max(...vals),pad=Math.max((max-min)*.15,Math.abs(max)*.035,.1),lo=Math.max(0,min-pad),hi=max+pad;
 const x=i=>60+i/(pts.length-1)*540,y=v=>144-(v-lo)/(hi-lo)*112,coords=pts.map((p,i)=>x(i)+','+y(p.value)),fmt=v=>Number(v.toFixed(2)).toString();
 const marks=[lo,(lo+hi)/2,hi].map(v=>'<line x1="60" x2="600" y1="'+y(v)+'" y2="'+y(v)+'" stroke="currentColor" opacity=".14"/><text x="53" y="'+(y(v)+4)+'" text-anchor="end">'+esc(fmt(v))+'</text>').join('');
 return '<div class="profile-chart-wrap"><small>'+esc(categoryName(r.mode)+' ('+unit+') · Best '+(r.working?'working':'warm-up')+' set per session')+'</small><svg class="profile-trend" viewBox="0 0 620 180" role="img" aria-label="'+esc(r.entry.name+' performance over '+pts.length+' sessions')+'">'+marks+'<path d="M'+coords.join(' L')+' L600,144 L60,144 Z" fill="#e1c326" opacity=".12"/><polyline points="'+coords.join(' ')+'" fill="none" stroke="#a38c00" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'+pts.map((p,i)=>'<circle cx="'+x(i)+'" cy="'+y(p.value)+'" r="4" fill="#a38c00" stroke="white" stroke-width="1.5"><title>'+esc(shortDate(p.date)+' · '+p.display)+'</title></circle>').join('')+'<text x="60" y="168">'+esc(shortDate(pts[0].date))+'</text><text x="600" y="168" text-anchor="end">'+esc(shortDate(pts.at(-1).date))+'</text></svg></div>';
}
function focusResult(r,esc){
 return '<div class="focus-result"><div class="focus-values"><div><small>First result</small><b>'+esc(r.first)+'</b></div><div><small>Latest result</small><b>'+esc(r.latest)+'</b></div><div><small>Change</small><b class="'+(r.improved?'gain':'')+'">'+esc(r.change)+'</b></div></div>'+profileChart(r,esc)+'</div>';
}
function progressFocus(records,state,esc){
 if(!records.length)return '';
 const focus=Math.max(0,records.findIndex(r=>recordKey(r)===state.focus));
 return '<section class="panel client-focus"><div class="client-section-heading"><div><span class="profile-eyebrow">PERFORMANCE</span><h2>Progress over time</h2></div><label class="focus-select">Activity<select data-focus-activity aria-label="Progress activity">'+records.map((r,i)=>'<option value="'+esc(recordKey(r))+'" '+(i===focus?'selected':'')+'>'+esc(r.entry.name+' · '+categoryName(r.mode)+(r.entry.machineName&&r.entry.machineName!==r.entry.name?' / '+r.entry.machineName:'')+(['weighted','assisted'].includes(r.mode)?' / '+(r.entry.basis||'total'):''))+'</option>').join('')+'</select></label></div>'+focusResult(records[focus],esc)+'</section>';
}
function profileTabs(state,sessionCount,esc){
 return '<div class="client-tabs" role="tablist" aria-label="Client sections">'+[['progress','Progress','progress'],['history','Sessions ('+sessionCount+')','history'],['details','Client details','user']].map(([k,n,i])=>'<button type="button" role="tab" data-client-tab="'+k+'" id="client-tab-'+k+'" aria-controls="client-pane-'+k+'" aria-selected="'+(state.tab===k)+'">'+icon(i)+esc(n)+'</button>').join('')+'</div>';
}
export function clientCards(clients,query,esc,link){
 const q=query.trim().toLowerCase(),items=clients.filter(c=>c.name.toLowerCase().includes(q)).sort((a,b)=>a.name.localeCompare(b.name));
 return items.length?items.map(c=>'<a class="client-card" href="#client/'+esc(c.id)+'"><span class="client-initial">'+esc(c.name.trim().split(/\s+/).slice(0,2).map(x=>x[0]?.toUpperCase()||'').join(''))+'</span><span class="client-info"><strong>'+esc(c.name)+'</strong><small>'+esc(c.goal||'Personal training')+'</small></span><span class="client-status '+(c.status==='archived'?'inactive':'')+'">'+esc(c.status==='archived'?'Archived':c.status==='paused'?'Paused':'Active')+'</span><span aria-hidden="true" class="client-arrow">›</span></a>').join(''):'<p class="quiet-empty">'+(q?'No clients match your search.':'Add your first client to get started.')+'</p>';
}
export function clientDashboard({c,db,esc,button,link,box,workoutLines,bookingLines,simpleRows,performance,showSet,comparable,trainingTrend,trendChart,unit,bindChart}){
 if(!c)return '<p>Client not found.</p>';
 const sessions=db.workouts.filter(w=>w.client===c.id&&w.status==='finished').sort((a,b)=>b.date.localeCompare(a.date)||b.started-a.started);
 const drafts=db.workouts.filter(w=>w.client===c.id&&w.status==='draft');
 const weights=db.measurements.filter(m=>!m.removedAt&&m.client===c.id&&['kg','lb'].includes(m.unit)&&/^(body\s*weight|weight)$/i.test((m.name||'Body weight').trim())&&Number.isFinite(Number(m.value))&&Number(m.value)>0).sort((a,b)=>a.date.localeCompare(b.date));
 const convert=m=>Number(m.value)*(m.unit===unit?1:unit==='kg'?0.45359237:2.20462262);
 const fmt=n=>Number(n.toFixed(1)).toString();
 const last=weights.at(-1),first=weights[0];
 const records=activityProgress(sessions,c.id,performance,comparable,unit).sort((a,b)=>b.latestDate.localeCompare(a.latestDate)||a.entry.name.localeCompare(b.entry.name));
 const state={tab:'progress',focus:'',search:'',mode:'',...clientUI.get(c.id)}; const metrics=[['training','Completed sessions',sessions.length],['activities','Activities tracked',new Set(records.map(r=>r.entry.exercise)).size],['progress','Activities improved',new Set(records.filter(r=>r.improved).map(r=>r.entry.exercise)).size],['calendar','Last session',sessions.length?shortDate(sessions[0].date):'Not recorded']];
 const weightChart=weights.length>1?(()=>{const values=weights.map(convert),lo=Math.min(...values),hi=Math.max(...values),points=values.map((v,i)=>[12+296*i/(values.length-1),67-53*(v-lo)/(hi-lo||1)]);return '<svg viewBox="0 0 320 82" class="weight-chart" role="img" aria-label="Body weight over time"><polyline fill="none" stroke="#987900" stroke-width="2.5" points="'+points.map(p=>p.join(',')).join(' ')+'"/>'+points.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="3" fill="#b19800"/>').join('')+'</svg><small>'+esc(first.date+' · '+fmt(convert(first))+' '+unit)+' → '+esc(last.date+' · '+fmt(convert(last))+' '+unit)+'</small>'})():'<p class="muted">Record body weight on two dates to see a trend.</p>';
 const initials=c.name.trim().split(/\s+/).slice(0,2).map(n=>n[0]?.toUpperCase()||'').join(''),status=c.status==='archived'?'Archived':c.status==='paused'?'Paused':'Active';
 const header='<a href="#clients" class="profile-back">‹ All clients</a><section class="client-hero"><div class="client-hero-id"><div class="client-hero-avatar">'+esc(initials)+'</div><div class="client-hero-copy"><div class="profile-eyebrow">CLIENT PROFILE <span class="profile-status">'+esc(status)+'</span></div><h1>'+esc(c.name)+'</h1><p>'+esc(c.goal||'Personal training')+'</p></div></div><div class="client-hero-actions">'+(c.status==='archived'?'':button(drafts.length?'Continue training':'Record training','recordClient',c.id,true) +button('Add exercise','clientAddExercise',c.id)+button('Book session','bookClient',c.id))+'</div></section>';
 const progress='<div class="client-stat-grid">'+metrics.map(([i,k,v])=>'<div class="client-stat"><span class="client-stat-icon">'+icon(i)+'</span><div><small>'+esc(k)+'</small><strong>'+esc(v)+'</strong></div></div>').join('')+'</div>';
 const latestNote=db.notes.filter(n=>!n.removedAt&&n.client===c.id).slice().sort((a,b)=>b.date.localeCompare(a.date)||(b.updated||0)-(a.updated||0))[0];
 const quick='<section class="panel client-quick-panel"><div class="client-section-heading"><div><h2>Quick actions</h2><small>Everything for '+esc(c.name.split(/\s+/)[0])+' in one place</small></div></div><div class="client-quick-grid"><div><small>Body weight</small><strong>'+esc(last?fmt(convert(last))+' '+unit:'Not recorded')+'</strong>'+(c.status==='archived'?'':button('Track body weight','clientMeasure',c.id))+'</div><div><small>Latest note</small><strong>'+esc(latestNote?.name||'No notes yet')+'</strong>'+(latestNote?'<small class="quick-note-preview">'+esc(latestNote.body)+'</small>':'')+(c.status==='archived'?'':button('Write a note','clientNote',c.id))+(latestNote?button('Edit latest note','edit:notes',latestNote.id):'')+'</div><div><small>Client information</small><strong>'+esc(status)+'</strong>'+button('Edit details','edit:clients',c.id)+'</div></div></section>';
 const lifts=box('Exercise & activity progress',records.length?'<div class="activity-toolbar"><label>Find an activity<input type="search" data-activity-search placeholder="Search exercise or machine" autocomplete="off" value="'+esc(state.search)+'"></label><label>Show<select data-activity-mode aria-label="Filter activities"><option value="">All activities</option><option value="weighted">Weight lifted</option><option value="bodyweight">Repetitions</option><option value="assisted">Assisted exercises</option><option value="time">Duration</option><option value="distance">Distance</option></select></label></div><p class="muted" data-activity-count aria-live="polite">'+records.length+' activities · All completed sessions</p><div class="activity-grid">'+records.map(r=>activityCard(r,esc,link,()=>'',[],button,c.status!=='archived')).join('')+'</div><p data-activity-empty hidden>No matching activities.</p>' :'<p class="muted">Record a training session to track weights lifted, repetitions, duration or distance for each activity.</p>');
 const others='<details class="advanced"><summary>Appointments &amp; attendance</summary>'+bookingLines(db.appointments.filter(a=>a.client===c.id))+'</details><details class="advanced"><summary>More client information</summary><div class="actions">'+link('Progress photos','photos/'+c.id)+link('Reports','reports/'+c.id)+'</div>'+simpleRows('packages',db.packages.filter(p=>p.client===c.id))+simpleRows('measurements',db.measurements.filter(m=>m.client===c.id&&!weights.includes(m)))+'</details>';
 const history=box('Training history ('+sessions.length+')',sessions.length?sessions.map(w=>'<details class="session-history"><summary><strong>'+esc(w.date)+'</strong><span>'+esc(w.name)+' · '+w.entries.filter(e=>e.sets.some(s=>s.done)).length+' activities</span></summary>'+w.entries.filter(e=>e.sets.some(s=>s.done)).map(e=>'<div class="history-entry"><strong>'+esc(e.name)+'</strong><small>'+esc(e.sets.filter(s=>s.done).map(s=>showSet(s,e)+(s.type==='warm-up'?' (warm-up)':'')).join(' · '))+'</small></div>').join('')+link('View full session','session/'+w.id)+'</details>').join(''):'<p class="muted">No completed training sessions yet.</p>');
 const removed=[...db.notes.filter(r=>r.client===c.id&&r.removedAt).map(r=>['notes',r]),...db.measurements.filter(r=>r.client===c.id&&r.removedAt).map(r=>['measurements',r])];
 const recovery=removed.length?'<details class="advanced"><summary>Removed entries ('+removed.length+')</summary>'+removed.map(([kind,r])=>'<div class="item"><div><strong>'+esc(r.name)+'</strong><br><small>'+esc([r.date,r.body,r.value&&r.value+' '+r.unit].filter(Boolean).join(' · '))+'</small></div>'+button('Restore','restore:'+kind,r.id)+'</div>').join('')+'</details>':'';
 const details=box('Client information','<div class="client-detail-grid"><div><small>Training goal</small><strong>'+esc(c.goal||'Not specified')+'</strong></div><div><small>Status</small><strong>'+esc(status)+'</strong></div>'+(c.phone?'<div><small>Phone</small><strong>'+esc(c.phone)+'</strong></div>':'')+'</div>'+button('Edit profile','edit:clients',c.id))+box('Notes',(c.status==='archived'?'':button('Add note','clientNote',c.id))+simpleRows('notes',db.notes.filter(n=>n.client===c.id)))+'<details class="advanced optional-body"><summary>Body weight (optional)</summary>'+(c.status==='archived'?'':button('Log body weight','clientMeasure',c.id))+(last?'<p>Latest body weight: <strong>'+esc(fmt(convert(last))+' '+unit)+'</strong></p>':'')+weightChart+simpleRows('measurements',weights.slice(-5).reverse())+'</details>'+others+recovery;
 if(bindChart)bindChart(select=>{
  const profile=document.querySelector('[data-client-profile]');const filter=profile?.querySelector('select[data-activity-mode]');if(filter){filter.value=state.mode;filterActivities(filter.closest('.panel'));}
  if(!select)return;
  select.onchange=()=>{
   const selected=records[select.selectedIndex];
   clientUI.set(c.id,{...state,...clientUI.get(c.id),focus:recordKey(selected)});
   select.closest('.client-focus').querySelector('.focus-result').outerHTML=focusResult(selected,esc);
  };
 });
 const pane=(key,html)=>'<section role="tabpanel" id="client-pane-'+key+'" aria-labelledby="client-tab-'+key+'" class="client-pane" data-client-pane="'+key+'" '+(state.tab===key?'':'hidden')+'>'+html+'</section>';
 return '<div class="client-workspace" data-client-profile="'+esc(c.id)+'">'+header+profileTabs(state,sessions.length,esc)+pane('progress',progress+(drafts.length?box('Training in progress',workoutLines(drafts)):'')+quick+lifts+progressFocus(records,state,esc))+pane('history',history+link('Detailed training history','progress/'+c.id))+pane('details',details)+'</div>';
}

export function activityProgress(sessions,client,performance,comparable,unit='kg'){
 const records=[];
 const groups=new Map();
 const fmt=n=>Number(n.toFixed(2)).toString();
 const load=(s,e)=>Number(s.weight)*(e.unit===unit?1:unit==='kg'?0.45359237:2.20462262);
 for(const w of sessions){
  if(w.client!==client||w.status!=='finished')continue;
  for(const entry of w.entries){
   const key=recordKey(entry.mode?{entry,mode:entry.mode}:{entry,mode:''});
   let group=groups.get(key);
   if(!group){group={entry,workouts:new Map()};groups.set(key,group);}
   group.workouts.set(w.id,w);
  }
 }
 for(const {entry,workouts} of groups.values()){
  const h=performance([...workouts.values()],client,entry);
  if(!h.history.length)continue;
  const dates=new Map();
  const allDates=new Map();
  for(const row of h.history){
   const allDay=allDates.get(row.workout.id)||{workout:row.workout,sets:[]};
   allDay.sets.push(...row.sets.map(set=>({set,entry:row.entry})));allDates.set(row.workout.id,allDay);
   const sets=row.sets.filter(s=>s.type!=='warm-up');
   if(!sets.length)continue;
   const day=dates.get(row.workout.id)||{workout:row.workout,sets:[]};
   day.sets.push(...sets.map(set=>({set,entry:row.entry})));
   dates.set(row.workout.id,day);
  }
  const ordered=m=>[...m.values()].sort((a,b)=>a.workout.date.localeCompare(b.workout.date)||a.workout.started-b.workout.started);
  const allPoints=ordered(allDates),points=dates.size?ordered(dates):allPoints;
  const mode=entry.mode,weighted=mode==='weighted'||mode==='assisted';
  const value=x=>weighted?load(x.set,x.entry):mode==='bodyweight'?Number(x.set.reps):Number(x.set.value);
  const bestOf=p=>p.sets.reduce((a,x)=>{if(!a)return x;const d=value(x)-value(a);return (mode==='assisted'?d<0:d>0)||(d===0&&Number(x.set.reps)>Number(a.set.reps))?x:a},null);
  const first=bestOf(points[0]),latest=bestOf(points.at(-1)),best=bestOf({sets:points.flatMap(p=>p.sets)});
  const highest=bestOf({sets:allPoints.flatMap(p=>p.sets)});
  const highestSession=allPoints.find(p=>p.sets.includes(highest));
  const metric=weighted?unit:mode==='bodyweight'?'reps':mode==='time'?'sec':'m';
  const display=x=>fmt(value(x))+' '+metric+(weighted?' × '+x.set.reps+' reps':'');
  const delta=value(latest)-value(first);
  const equalLoad=weighted&&Math.abs(delta)<0.0001;
  const repsDelta=equalLoad?Number(latest.set.reps)-Number(first.set.reps):0;
  const multi=points.length>1;
  const improved=multi&&(mode==='assisted'?delta<-.0001:mode==='time'?false:delta>.0001||equalLoad&&repsDelta>0);
  const change=!multi?'First recorded session':equalLoad&&repsDelta!==0?(repsDelta>0?'+':'')+repsDelta+' reps at the same load':Math.abs(delta)<.0001?'No change':(delta>0?'+':'')+fmt(delta)+' '+metric+(mode==='assisted'?' assistance':'');
  records.push({entry,first:display(first),latest:display(latest),best:display(best),firstDate:points[0].workout.date,latestDate:points.at(-1).workout.date,count:allPoints.length,change,improved,mode,multi,highest:display(highest),highestDate:highestSession.workout.date,highestWorkout:highestSession.workout.id,sourceEntry:highest.entry.id||'',highestWarmup:highest.set.type==='warm-up',history:allPoints.map(p=>({date:p.workout.date,id:p.workout.id,sets:p.sets.map(x=>({result:display(x),type:x.set.type}))})),working:dates.size>0,metric,trend:points.map(p=>{const x=bestOf(p);return {date:p.workout.date,value:value(x),display:display(x)}})});
 }
 return records;
}
function activityCard(r,esc,link,chart,trend,button,canRecord){
 const category={weighted:'Weight lifted',assisted:'Assistance',bodyweight:'Repetitions',time:'Duration',distance:'Distance'}[r.mode]||'Performance';
 const recordLabel={weighted:'Heaviest weight lifted',assisted:'Lowest assistance',bodyweight:'Most repetitions',time:'Longest duration',distance:'Farthest distance'}[r.mode]||'Best recorded performance';
 const descriptor=[category,r.entry.machineName&&r.entry.machineName!==r.entry.name?r.entry.machineName:'',r.mode==='weighted'||r.mode==='assisted'?r.entry.basis:''].filter(Boolean).join(' · ');
 return '<article class="activity-card" data-activity-mode="'+esc(r.mode)+'" data-activity-name="'+esc(r.entry.name+' '+descriptor)+'"><div class="activity-title"><div><strong>'+esc(r.entry.name)+'</strong><small>'+esc(descriptor)+'</small></div><span class="activity-count">'+r.count+' session'+(r.count===1?'':'s')+'</span></div><div class="activity-record"><small>'+esc(recordLabel)+'</small><strong>'+esc(r.highest)+'</strong><div><small>'+esc(r.highestDate+(r.highestWarmup?' · Warm-up':'') )+'</small>'+link('View record','session/'+r.highestWorkout)+'</div></div><div class="activity-values"><div><small>Latest result</small><b>'+esc(r.latest)+'</b></div><div><small>First result</small><b>'+esc(r.first)+'</b></div></div><p class="activity-change '+(r.improved?'improved':'')+'">'+esc(r.change)+'</p>'+chart(trend)+(canRecord&&r.sourceEntry?'<div class="activity-quick">'+button('Record this exercise','recordActivity',r.highestWorkout+'/'+r.sourceEntry)+'</div>':'')+'<details class="activity-history"><summary>All results ('+r.count+' sessions)</summary>'+r.history.slice().reverse().map(h=>'<div class="activity-history-row"><div><strong>'+esc(h.date)+'</strong>'+link('Open session','session/'+h.id)+'</div><div class="activity-set-chips">'+h.sets.map((x,i)=>'<span><small>Set '+(i+1)+(x.type==='warm-up'?' · Warm-up':'')+'</small><b>'+esc(x.result)+'</b></span>').join('')+'</div></div>').join('')+'</details></article>';
}
export function filterActivities(root){
 const search=root.querySelector('[data-activity-search]'),mode=root.querySelector('select[data-activity-mode]');
 if(!search||!mode)return;
 const q=search.value.trim().toLowerCase(),cards=[...root.querySelectorAll('.activity-card')];
 let visible=0;
 for(const card of cards){card.hidden=!(card.dataset.activityName.toLowerCase().includes(q)&&(!mode.value||card.dataset.activityMode===mode.value));if(!card.hidden)visible++;}
 root.querySelector('[data-activity-count]').textContent=visible+' of '+cards.length+' activities · All completed sessions';
 root.querySelector('[data-activity-empty]').hidden=visible!==0;
}
if(typeof document!=='undefined'){
 const onFilter=e=>{if(!e.target.matches('[data-activity-search],select[data-activity-mode]'))return;const root=e.target.closest('[data-client-profile]'),panel=e.target.closest('.panel');if(root){const id=root.dataset.clientProfile;clientUI.set(id,{tab:'progress',...clientUI.get(id),search:panel.querySelector('[data-activity-search]').value,mode:panel.querySelector('[data-activity-mode]').value});}filterActivities(panel);};
 document.addEventListener('input',onFilter);document.addEventListener('change',onFilter);
 window.addEventListener('hashchange',()=>{const [page,raw]=location.hash.slice(1).split('/');if(page==='client'&&raw){let id=raw;try{id=decodeURIComponent(raw)}catch{}const state=clientUI.get(id)||{};clientUI.set(id,{...state,tab:'progress',search:'',mode:''});}});
 document.addEventListener('click',e=>{const b=e.target.closest('[data-client-tab]');if(!b)return;const root=b.closest('[data-client-profile]'),tab=b.dataset.clientTab,state=clientUI.get(root.dataset.clientProfile)||{};clientUI.set(root.dataset.clientProfile,{...state,tab});root.querySelectorAll('[data-client-tab]').forEach(x=>x.setAttribute('aria-selected',String(x===b)));root.querySelectorAll('[data-client-pane]').forEach(x=>x.hidden=x.dataset.clientPane!==tab);});
}
export function wireExercisePicker(dialog,moves,machines,esc){
 const input=dialog.querySelector('[name=move]'),results=dialog.querySelector('#exercise-results'),equipment=dialog.querySelector('[name=equipmentFilter]'),machineSearch=dialog.querySelector('[name=machineSearch]'),machine=dialog.querySelector('[name=machine]');
 if(!input||!results)return;
 const draw=()=>{const q=input.value.trim().toLowerCase(),filter=equipment?.value||'';const found=moves.filter(m=>(!filter||m.equipment===filter)&&[m.name,m.group,m.equipment,m.category].join(' ').toLowerCase().includes(q));results.innerHTML='<small class="muted">'+found.length+' matching exercises'+(found.length>24?' · showing 24':'')+'</small>'+found.slice(0,24).map(m=>'<button type="button" class="exercise-option" data-pick="'+esc(m.name)+'"><strong>'+esc(m.name)+'</strong><small>'+esc([m.group,m.equipment].filter(Boolean).join(' · '))+'</small></button>').join('');};
 input.addEventListener('input',()=>{const picked=moves.find(m=>m.name.toLowerCase()===input.value.trim().toLowerCase());if(picked){const mode=dialog.querySelector('[name=mode]');if(mode)mode.value=defaultTracking(picked);}draw()});equipment?.addEventListener('change',draw);results.addEventListener('click',ev=>{const b=ev.target.closest('[data-pick]');if(!b)return;input.value=b.dataset.pick;const picked=moves.find(m=>m.name===b.dataset.pick),mode=dialog.querySelector('[name=mode]');if(picked&&mode){mode.value=defaultTracking(picked);}draw()});
 if(machineSearch&&machine)machineSearch.addEventListener('input',()=>{const q=machineSearch.value.trim().toLowerCase(),selected=machine.value;machine.innerHTML='<option value="">No specific machine</option>'+machines.filter(m=>[m.name,m.type,m.location].join(' ').toLowerCase().includes(q)||m.id===selected).map(m=>'<option value="'+esc(m.id)+'">'+esc(m.name)+'</option>').join('');machine.value=selected});
 draw();
}

export function loginMessage(error){
 const code=String(error?.code||'');
 if(['auth/invalid-api-key','auth/app-not-authorized','auth/unauthorized-domain','auth/requests-from-referer-blocked'].includes(code)||/API_KEY_HTTP_REFERRER_BLOCKED|API_KEY_SERVICE_BLOCKED|API key not valid/i.test(error?.message||''))return 'Connection blocked by Firebase configuration. Ask the administrator to check API key restrictions and authorized domains.';
 if(code==='auth/network-request-failed')return 'Network unavailable. Check the internet connection and try again.';
 if(code==='auth/too-many-requests')return 'Too many login attempts. Try again later.';
 if(code==='auth/operation-not-allowed')return 'Password sign-in is not enabled. Ask the administrator to check Firebase Authentication.';
 return 'Unable to sign in. Check the coach password and try again.';
}
export function defaultTracking(move){
 const name=String(move?.name||'').toLowerCase(),category=String(move?.category||'').toLowerCase(),equipment=String(move?.equipment||'').toLowerCase();
 if(/assisted/.test(name))return 'assisted';
 if(/plank|wall sit|dead hang|isometric|hold\b/.test(name)||category==='stretching'||category==='cardio')return 'time';
 return equipment==='body only'?'bodyweight':'weighted';
}
