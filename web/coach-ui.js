export function clientCards(clients,query,esc,link){
 const q=query.trim().toLowerCase(),items=clients.filter(c=>c.name.toLowerCase().includes(q)).sort((a,b)=>a.name.localeCompare(b.name));
 return items.length?items.map(c=>'<a class="client-card" href="#client/'+esc(c.id)+'"><span class="client-initial">'+esc(c.name.trim().split(/\s+/).slice(0,2).map(x=>x[0]?.toUpperCase()||'').join(''))+'</span><span class="client-info"><strong>'+esc(c.name)+'</strong><small>'+esc(c.goal||'Personal training')+'</small></span><span class="client-status '+(c.status==='archived'?'inactive':'')+'">'+esc(c.status==='archived'?'Archived':c.status==='paused'?'Paused':'Active')+'</span><span aria-hidden="true" class="client-arrow">›</span></a>').join(''):'<p class="quiet-empty">'+(q?'No clients match your search.':'Add your first client to get started.')+'</p>';
}
export function clientDashboard({c,db,esc,button,link,box,workoutLines,bookingLines,simpleRows,performance,showSet,comparable,trainingTrend,trendChart,unit}){
 if(!c)return '<p>Client not found.</p>';
 const sessions=db.workouts.filter(w=>w.client===c.id&&w.status==='finished').sort((a,b)=>b.date.localeCompare(a.date)||b.started-a.started);
 const drafts=db.workouts.filter(w=>w.client===c.id&&w.status==='draft');
 const weights=db.measurements.filter(m=>m.client===c.id&&['kg','lb'].includes(m.unit)&&/^(body\s*weight|weight)$/i.test((m.name||'Body weight').trim())&&Number.isFinite(Number(m.value))&&Number(m.value)>0).sort((a,b)=>a.date.localeCompare(b.date));
 const convert=m=>Number(m.value)*(m.unit===unit?1:unit==='kg'?0.45359237:2.20462262);
 const fmt=n=>Number(n.toFixed(1)).toString();
 const last=weights.at(-1),first=weights[0],delta=last&&first?convert(last)-convert(first):0;
 const records=activityProgress(sessions,c.id,performance,comparable,unit);
 const metrics=[['Sessions completed',sessions.length],['Exercises & activities',new Set(records.map(r=>r.entry.exercise)).size],['Improved exercises',new Set(records.filter(r=>r.improved).map(r=>r.entry.exercise)).size],['Latest session',sessions[0]?.date||'Not recorded']];
 const weightChart=weights.length>1?(()=>{const values=weights.map(convert),lo=Math.min(...values),hi=Math.max(...values),points=values.map((v,i)=>[12+296*i/(values.length-1),67-53*(v-lo)/(hi-lo||1)]);return '<svg viewBox="0 0 320 82" class="weight-chart" role="img" aria-label="Body weight over time"><polyline fill="none" stroke="#987900" stroke-width="2.5" points="'+points.map(p=>p.join(',')).join(' ')+'"/>'+points.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="3" fill="#b19800"/>').join('')+'</svg><small>'+esc(first.date+' · '+fmt(convert(first))+' '+unit)+' → '+esc(last.date+' · '+fmt(convert(last))+' '+unit)+'</small>'})():'<p class="muted">Record body weight on two dates to see a trend.</p>';
 const header='<div class="profile-heading"><div>'+link('‹ All clients','clients')+'<h1>'+esc(c.name)+'</h1><p class="muted">'+esc(c.goal||'Personal training')+'</p></div>'+button('Edit profile','edit:clients',c.id)+'</div><div class="profile-actions">'+(c.status==='archived'?'':button(drafts.length?'Continue training':'Record training','recordClient',c.id,true)+button('Book session','bookClient',c.id))+button('Add note','clientNote',c.id)+'</div>';
 const progress=box('Training overview', '<div class="profile-metrics">'+metrics.map(([k,v])=>'<div class="metric"><small>'+esc(k)+'</small><strong>'+esc(v)+'</strong></div>').join('')+'</div>');
 const lifts=box('Exercise & activity progress',records.length?'<p class="muted">Compare the same exercise, machine and tracking method across completed sessions.</p><div class="activity-grid">'+records.map(r=>activityCard(r,esc,link,trendChart,trainingTrend(sessions,c.id,r.entry))).join('')+'</div>'+link('Detailed training history','progress/'+c.id):'<p class="muted">Record a training session to track weights lifted, repetitions, duration or distance for each activity.</p>');
 const others='<details class="advanced"><summary>Appointments &amp; attendance</summary>'+bookingLines(db.appointments.filter(a=>a.client===c.id))+'</details><details class="advanced"><summary>Notes</summary>'+simpleRows('notes',db.notes.filter(n=>n.client===c.id))+'</details><details class="advanced"><summary>More client information</summary><div class="actions">'+link('Progress photos','photos/'+c.id)+link('Reports','reports/'+c.id)+'</div>'+simpleRows('packages',db.packages.filter(p=>p.client===c.id))+simpleRows('measurements',db.measurements.filter(m=>m.client===c.id&&!weights.includes(m)))+'</details>';
 return header+progress+(drafts.length?box('Training in progress',workoutLines(drafts)):'')+lifts+box('Recent training',workoutLines(sessions.slice(0,8)))+'<details class="advanced optional-body"><summary>Body weight (optional)</summary>'+button('Log body weight','clientMeasure',c.id)+(last?'<p>Latest body weight: <strong>'+esc(fmt(convert(last))+' '+unit)+'</strong></p>':'')+weightChart+simpleRows('measurements',weights.slice(-5).reverse())+'</details>'+others;
}

export function activityProgress(sessions,client,performance,comparable,unit='kg'){
 const records=[];
 const seen=[];
 const fmt=n=>Number(n.toFixed(2)).toString();
 const load=(s,e)=>Number(s.weight)*(e.unit===unit?1:unit==='kg'?0.45359237:2.20462262);
 for(const w of sessions)for(const entry of w.entries){
  if(seen.some(e=>comparable(e,entry)))continue;
  seen.push(entry);
  const h=performance(sessions,client,entry);
  if(!h.best)continue;
  const dates=new Map();
  for(const row of h.history){
   const sets=row.sets.filter(s=>s.type!=='warm-up');
   if(!sets.length)continue;
   const day=dates.get(row.workout.id)||{workout:row.workout,sets:[]};
   day.sets.push(...sets.map(set=>({set,entry:row.entry})));
   dates.set(row.workout.id,day);
  }
  const points=[...dates.values()].sort((a,b)=>a.workout.date.localeCompare(b.workout.date)||a.workout.started-b.workout.started);
  const mode=entry.mode,weighted=mode==='weighted'||mode==='assisted';
  const value=x=>weighted?load(x.set,x.entry):mode==='bodyweight'?Number(x.set.reps):Number(x.set.value);
  const bestOf=p=>p.sets.reduce((a,x)=>{if(!a)return x;const d=value(x)-value(a);return (mode==='assisted'?d<0:d>0)||(d===0&&Number(x.set.reps)>Number(a.set.reps))?x:a},null);
  const first=bestOf(points[0]),latest=bestOf(points.at(-1)),best=bestOf({sets:points.flatMap(p=>p.sets)});
  const metric=weighted?unit:mode==='bodyweight'?'reps':mode==='time'?'sec':'m';
  const display=x=>fmt(value(x))+' '+metric+(weighted?' × '+x.set.reps+' reps':'');
  const delta=value(latest)-value(first);
  const equalLoad=weighted&&Math.abs(delta)<0.0001;
  const repsDelta=equalLoad?Number(latest.set.reps)-Number(first.set.reps):0;
  const multi=points.length>1;
  const improved=multi&&(mode==='assisted'?delta<-.0001:mode==='time'?false:delta>.0001||equalLoad&&repsDelta>0);
  const change=!multi?'First recorded session':equalLoad&&repsDelta!==0?(repsDelta>0?'+':'')+repsDelta+' reps at the same load':Math.abs(delta)<.0001?'No change':(delta>0?'+':'')+fmt(delta)+' '+metric+(mode==='assisted'?' assistance':'');
  records.push({entry,first:display(first),latest:display(latest),best:display(best),firstDate:points[0].workout.date,latestDate:points.at(-1).workout.date,count:points.length,change,improved,mode,multi});
 }
 return records;
}
function activityCard(r,esc,link,chart,trend){
 const category={weighted:'Weight lifted',assisted:'Assistance',bodyweight:'Repetitions',time:'Duration',distance:'Distance'}[r.mode]||'Performance';
 return '<article class="activity-card"><div class="activity-title"><div><strong>'+esc(r.entry.name)+'</strong><small>'+esc([category,r.entry.machineName,r.mode==='weighted'||r.mode==='assisted'?r.entry.basis:''].filter(Boolean).join(' · '))+'</small></div><span class="activity-count">'+r.count+' session'+(r.count===1?'':'s')+'</span></div><div class="activity-values"><div><small>First session</small><b>'+esc(r.first)+'</b></div><div><small>Latest session</small><b>'+esc(r.latest)+'</b></div><div><small>Personal best'+(r.mode==='time'?' (longest)':'')+'</small><b>'+esc(r.best)+'</b></div></div><p class="activity-change '+(r.improved?'improved':'')+'">'+esc(r.change)+'</p>'+chart(trend)+'</article>';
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
