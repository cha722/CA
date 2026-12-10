import {activityForm,wireActivityForm,resolveActivity,initialResult,recentActivityChoices} from './activity-picker.js';
import {trainingCard,completeDraft,applyVisibleEdits,freshExercise,newTrainingFrom,removeRecordedSet} from './training-ui.js';
import {clientCards,clientDashboard,wireExercisePicker,loginMessage,defaultTracking} from './coach-ui.js';
import {timetable} from './timetable.js';
import {trainingTrend} from './trends.js';
import {photos,uploadPhoto,removePhoto} from './photos.js';
import {occurrences} from './calendar.js';
import {DateTime,IANAZone} from 'luxon';
import {login,logout,identity,watch,save,book,finish} from './db.js';
import {performance,showSet,validSet,localDate,comparable} from './domain.js';
const root=document.querySelector('#app'),dialog=document.querySelector('dialog'),msg=document.querySelector('#notice');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const img=(pose,cls='')=>'<img class="coach-avatar '+cls+'" src="assets/'+pose+'.webp?v=27" alt="Coach Ahmed" decoding="async">';
const button=(text,action,id='',primary=false)=>'<button type="button" data-act="'+action+'" data-id="'+esc(id)+'" class="'+(primary?'primary':'')+'">'+esc(text)+'</button>';
const link=(name,path)=>'<a class="button" href="#'+esc(path)+'">'+esc(name)+'</a>';
const empty=(s)=>'<div class="quiet-empty">'+esc(s)+'</div>';
const box=(title,body)=>'<section class="panel stack"><h2>'+esc(title)+'</h2>'+body+'</section>';
const line=(title,sub,actions='')=>'<div class="item"><div><b>'+esc(title)+'</b><br><small>'+esc(sub)+'</small></div><div class="actions">'+actions+'</div></div>';
const field=(label,name,value='',type='text',extra='')=>'<label>'+esc(label)+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+extra+'></label>';
const options=(rows,current)=>rows.map(([v,t])=>'<option value="'+esc(v)+'" '+(v===current?'selected':'')+'>'+esc(t)+'</option>').join('');
const select=(label,name,rows,v='',extra='')=>'<label>'+esc(label)+'<select aria-label="'+esc(label)+'" name="'+name+'" '+extra+'>'+options(rows,v)+'</select></label>';
const enumRows=vals=>vals.map(v=>[v,v]);
const kinds=['clients','appointments','workouts','machines','exercises','measurements','notes','packages','tasks','programs','settings'];
const db=Object.fromEntries(kinds.map(k=>[k,[]]));
const names={home:'Overview',clients:'Clients',schedule:'Schedule',workouts:'Active workouts',history:'Workout history',catalog:'Exercise library',machines:'Gym machines',progress:'Progress & records',measurements:'Measurements',photos:'Progress photos',programs:'Programs',attendance:'Attendance',packages:'Session packages',notes:'Client notes',tasks:'Tasks',reports:'Reports',profile:'Coach profile'};
let calendarView='day';
let ready=false,allowed=false,problem='',stops=[],catalog=[],query='',day=localDate(),clientFilter='',from='',until='',formSubmit=null,notifyTimer,restEnd=0,revisionQueue=Promise.resolve(),writing=0,dirty=false;
const row=(kind,id)=>db[kind].find(r=>r.id===id), clientName=id=>row('clients',id)?.name||'Client';
const clientRows=()=>[['','Choose a client'],...db.clients.filter(c=>c.status!=='archived').map(c=>[c.id,c.name])];
const id=()=>crypto.randomUUID(),route=()=>location.hash.slice(1).split('/').map(part=>{try{return decodeURIComponent(part)}catch{return part}}),go=p=>{location.hash=p};
const movementList=()=>[...catalog,...db.exercises],settings=()=>row('settings','preferences')||{id:'preferences',name:'Coach Ahmed',start:'07:00',end:'22:00',unit:'kg',rest:90,theme:'light'};
function notify(text,pose=''){clearTimeout(notifyTimer);msg.innerHTML=(pose?img(pose,'celebrate'):'')+esc(text);notifyTimer=setTimeout(()=>msg.replaceChildren(),6000)}
function modal(title,html,onSubmit,submitLabel='Save'){
 dialog.innerHTML='<h2>'+esc(title)+'</h2><form>'+html+'<div class="error" role="alert"></div><div class="actions"><button class="primary">'+esc(submitLabel)+'</button>'+button('Close','close')+'</div></form>';formSubmit=onSubmit;if(!dialog.open)dialog.showModal();
}
dialog.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,b=f.querySelector('[type=submit],button.primary');if(b.disabled)return;b.disabled=true;const label=b.textContent;b.textContent='Saving…';f.querySelector('.error').textContent='';try{await formSubmit(Object.fromEntries(new FormData(f)));if(f.isConnected){dialog.close();render()}}catch(err){f.querySelector('.error').textContent=err.message}finally{b.disabled=false;b.textContent=label}});
function gated(){
 root.innerHTML='<main class="gate coach-login"><section class="login-identity">'+img('main')+'<div class="brand">COACH AHMED</div></section><div class="login-access"><h1>Coach sign-in</h1><form id="access">'+field('Coach password','password','','password','required autocomplete="current-password"')+'<button class="primary">Open workspace</button><div class="error" role="alert"></div></form></div></main>';

 root.querySelector('form').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button');if(b.disabled)return;b.disabled=true;b.textContent='Connecting…';try{await login(e.target.password.value)}catch(error){e.target.querySelector('.error').textContent=loginMessage(error)}finally{b.textContent='Open workspace';b.disabled=false}};
}
let pendingPaint=0;function refreshWorkspace(){if(pendingPaint)return;pendingPaint=requestAnimationFrame(()=>{pendingPaint=0;if(!allowed||!ready||writing||dirty||dialog.open||root.contains(document.activeElement?.closest('input,textarea,select')))return;const scroll=root.querySelector('.timetable-scroll'),saved=scroll?{top:scroll.scrollTop,left:scroll.scrollLeft}:null;render();if(saved){const next=root.querySelector('.timetable-scroll');if(next){next.scrollTop=saved.top;next.scrollLeft=saved.left;}}});}
identity(ok=>{allowed=ok;ready=false;problem='';stops.forEach(f=>f());stops=[];for(const k of kinds)db[k]=[];if(dialog.open)dialog.close();if(!ok){gated();return}loadCatalog();const seen=new Set();render();for(const k of kinds)stops.push(watch(k,rows=>{db[k]=rows;seen.add(k);ready=seen.size===kinds.length;if(ready)refreshWorkspace()},err=>{problem=err.code==='permission-denied'?'Firestore access denied. Publish the coach-only rules for this project.':err.message;render()}))});
let catalogRequest;
function loadCatalog(){
 if(catalogRequest)return catalogRequest;
 catalogRequest=fetch('./catalog.json?v=27').then(r=>{if(!r.ok)throw Error();return r.json()}).then(x=>{catalog=x;if(ready&&route()[0]==='catalog')refreshWorkspace()}).catch(()=>{catalogRequest=null;notify('Exercise catalog unavailable. Check your connection and retry.');});
 return catalogRequest;
}
async function saveRecord(kind,item,rev){const saved=await save(kind,item,rev);const index=db[kind].findIndex(x=>x.id===saved.id);if(index<0)db[kind].push(saved);else if((db[kind][index].rev||0)<=saved.rev)db[kind][index]=saved;return saved}
function formRecord(kind,data,fields,title,transform=x=>x){modal(title,fields,async values=>{const item=transform({...data,...values,id:data.id||id()});if(typeof item.name==='string'){item.name=item.name.trim();if(!item.name)throw Error('Enter a name.');}await saveRecord(kind,item,data.rev);notify('Saved')})}
function archiveRecord(kind,key,restore=false){if(!['notes','measurements'].includes(kind))throw Error('Unsupported record type.');const item=row(kind,key);if(!item)throw Error('Record unavailable.');const label=kind==='notes'?'note':'measurement';modal((restore?'Restore ':'Remove ')+label,'<p>'+esc(restore?'This entry will appear in the client profile again.':'This entry will be hidden from the profile and progress calculations. You can restore it from Removed entries.')+'</p>',async()=>{await saveRecord(kind,{...item,removedAt:restore?null:Date.now()},item.rev);notify(restore?'Entry restored':'Entry removed')},restore?'Restore':'Remove')}
function edit(kind,record={},preset=''){
 const d=record;const c=select('Client','client',clientRows(),d.client||preset,'required '+(d.id?'disabled':''));
 const name=field('Name','name',d.name,'text','required maxlength=140');
 const date=field('Date','date',d.date||localDate(),'date','required');
 const status=(values,v)=>select('Status','status',enumRows(values),v);
 const fields={
 clients:name+field('Training goal','goal',d.goal)+'<details class="advanced"><summary>Optional client details</summary>'+field('Phone (optional)','phone',d.phone,'tel')+status(['active','paused','archived'],d.status)+'</details>',
 exercises:name+field('Muscle group','group',d.group)+field('Equipment type','equipment',d.equipment),
 machines:name+field('Machine type','type',d.type)+field('Location or machine number','location',d.location)+status(['available','maintenance','archived'],d.status),
 measurements:c+date+'<input type="hidden" name="name" value="'+esc(d.name||'Body weight')+'">'+field('Body weight','value',d.value,'number','min="0.01" step="any" required')+select('Unit','unit',[['kg','Kilograms (kg)'],['lb','Pounds (lb)'],...((d.unit&&!['kg','lb'].includes(d.unit))?[[d.unit,d.unit]]:[])],d.unit||settings().unit),
 notes:c+date+field('Title','name',d.name||'Training note','text','required maxlength=140')+'<label>Note<textarea name="body" rows="4" required>'+esc(d.body)+'</textarea></label>',
 tasks:name+field('Due date','date',d.date||localDate(),'date','required')+status(['open','done'],d.status),
 packages:c+name+field('Purchased sessions','count',d.count,'number','min="1" step="1" required')+date+field('Expiry','expires',d.expires,'date'),
 programs:name+field('Objective','goal',d.goal)+field('Exercise names (one session, comma-separated)','plan',d.plan,'text','required')+select('Assigned client','client',[['','Unassigned'],...clientRows().slice(1)],d.client)
 };formRecord(kind,d,fields[kind],(d.id?'Edit ':'Add ')+({clients:'client',exercises:'exercise',machines:'machine',measurements:'body weight',notes:'note',tasks:'task',packages:'package',programs:'program'}[kind]));
}
function appointment(d={}){
 modal(d.id?'Edit appointment':'Book a session',select('Client','client',clientRows(),d.client||clientFilter,'required '+(d.id?'disabled':''))+field('Session title','name',d.name||'Personal training','text','required')+field('Date','date',d.date||day,'date','required')+field('Start','start',d.start||'09:00','time','required')+field('End','end',d.end||'10:00','time','required')+select('Status','status',enumRows(['scheduled','confirmed','completed','cancelled','no-show']),d.status)+(d.id?'':'<details class="advanced"><summary>Repeat this session</summary>'+select('Repeat','frequency',enumRows(['once','daily','weekly']))+field('Number of occurrences','count',1,'number','min="1" max="50" required')+'</details>'),async v=>{if(v.start>=v.end||v.start<settings().start||v.end>settings().end)throw Error('Choose an interval within working hours.');const {frequency,count,...values}=v;await book(occurrences({...d,...values,id:d.id||id()},frequency||'once',Number(count||1),d.timezone||settings().timezone||Intl.DateTimeFormat().resolvedOptions().timeZone));notify('Appointment saved')});
}
function inCalendar(date){const selected=DateTime.fromISO(day);if(calendarView==='agenda')return true;if(calendarView==='day')return date===day;return date>=selected.startOf(calendarView).toISODate()&&date<=selected.endOf(calendarView).toISODate()}
function bookingLines(rows){return rows.sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start)).map(a=>line(clientName(a.client),a.date+' · '+a.start+'–'+a.end+' · '+a.name+' · '+a.status,button('Edit','booking',a.id)+(['scheduled','confirmed'].includes(a.status)?button('Record','startBooking',a.id,true):''))).join('')||empty('No sessions scheduled.')}
function home(){
 const now=DateTime.now().setZone(settings().timezone||'local');
 const bookings=db.appointments.filter(a=>a.date===now.toISODate()).sort((a,b)=>a.start.localeCompare(b.start));
 const upcoming=a=>['confirmed','scheduled'].includes(a.status);
 const next=bookings.find(a=>upcoming(a)&&a.end>now.toFormat('HH:mm'));
 const drafts=db.workouts.filter(w=>w.status==='draft');
 const rosterClients=db.clients.filter(c=>c.status!=='archived').sort((a,b)=>(b.updated||0)-(a.updated||0));
 const nextDraft=next&&drafts.find(w=>w.appointment===next.id);
 const title=next?clientName(next.client):'Training overview';
 const context=next?(next.start<=now.toFormat('HH:mm')?'Current appointment':'Next appointment'):'';
 const primary=next?(nextDraft?link('Resume session','session/'+nextDraft.id):button('Start session','startBooking',next.id,true)):button('Record training','start','',true);
 const hero='<section class="day-lead"><div class="day-copy"><p class="day-date">'+esc(now.setLocale('en').toFormat('cccc, d LLLL'))+'</p>'+(context?'<p class="day-context">'+context+'</p>':'')+'<h1>'+esc(title)+'</h1>'+(next?'<p class="day-time">'+esc(next.start+' – '+next.end+' · '+next.name)+'</p>':'')+'<div class="actions">'+primary+(next?button('Record another client','start'):'')+button('Book session','booking')+'</div></div>'+img('welcome','day-avatar')+'</section>';
 const agenda=bookings.map(a=>'<article class="agenda-row"><div class="agenda-time"><strong>'+esc(a.start)+'</strong><small>'+esc(a.end)+'</small></div><div class="agenda-person"><a href="#client/'+esc(a.client)+'">'+esc(clientName(a.client))+'</a><small>'+esc(a.name)+' · '+esc(a.status)+'</small></div>'+'<div class="agenda-actions">'+(upcoming(a)?(drafts.find(w=>w.appointment===a.id)?link('Resume','session/'+drafts.find(w=>w.appointment===a.id).id):button('Start','startBooking',a.id,true)):'')+button('Edit','booking',a.id)+'</div></article>').join('');
 const schedule='<section class="panel day-agenda"><header><h2>Today’s schedule</h2>'+link('Full calendar','schedule')+'</header>'+(agenda||'<p class="agenda-empty">No appointments booked for today.</p>')+'</section>';
 const roster='<section class="panel day-roster"><header><h2>Client roster</h2>'+button('Add client','edit:clients')+'</header>'+(rosterClients.length?'<div class="roster-shortlist">'+clientCards(rosterClients.slice(0,3),'',esc,link)+'</div>':'')+link('View all clients ('+db.clients.length+')','clients')+'</section>';
 return hero+'<div class="day-columns">'+schedule+'<div class="day-side">'+(drafts.length?box('Unfinished workouts',workoutLines(drafts)):'')+roster+'</div></div>';
}
function workoutLines(ws){return ws.sort((a,b)=>b.date.localeCompare(a.date)||b.started-a.started).map(w=>line(w.name,clientName(w.client)+' · '+w.date,link(w.status==='draft'?'Resume':'View','session/'+w.id))).join('')||empty('No workouts here yet.','fitness')}
function simpleRows(kind,rows){return rows.filter(r=>!r.removedAt).map(r=>line(r.name,[r.client?clientName(r.client):'',r.date,r.value?r.value+' '+r.unit:'',r.body,r.goal,r.location,r.status,kind==='packages'?balance(r)+' sessions remaining':''].filter(Boolean).join(' · '),button('Edit','edit:'+kind,r.id)+(['notes','measurements'].includes(kind)?button('Remove','archive:'+kind,r.id):'')+(kind==='programs'?button('Record training','programStart',r.id):''))).join('')||empty('No entries yet.')}
function balance(p){
 const packs=db.packages.filter(x=>x.client===p.client).sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
 const left=new Map(packs.map(x=>[x.id,Number(x.count)]));
 for(const a of db.appointments.filter(a=>a.client===p.client&&a.status==='completed').sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start))){
 const pack=packs.find(x=>x.date<=a.date&&(!x.expires||a.date<=x.expires)&&left.get(x.id)>0);
 if(pack)left.set(pack.id,left.get(pack.id)-1);
 }
 return left.get(p.id);
}
let bindProfileChart;
function clientView(c){return clientDashboard({c,db,bindChart:bind=>{bindProfileChart=bind},esc,button,link,box,workoutLines,bookingLines,simpleRows,performance,showSet,comparable,trainingTrend,trendChart,unit:settings().unit==='lb'?'lb':'kg'})}
async function newWorkout(client,appointment='',program,initialEntry,keepInitial=false){
 if(!row('clients',client)||row('clients',client).status==='archived')throw Error('Choose an active or paused client.');
 const key=appointment?'booking-'+appointment:id(),existing=row('workouts',key);
 if(existing&&existing.status!=='discarded'){go('session/'+key);return}
 if(appointment){const ap=row('appointments',appointment);if(!ap||ap.client!==client||!['scheduled','confirmed'].includes(ap.status))throw Error('This appointment is not available for a new workout.');}
 if(!appointment&&!program&&!initialEntry){const draft=db.workouts.filter(w=>w.client===client&&w.status==='draft'&&!w.appointment).sort((a,b)=>b.started-a.started)[0];if(draft){go('session/'+draft.id);return;}}
 const entries=initialEntry?[keepInitial?initialEntry:freshExercise(initialEntry,id)]:[];if(program)await loadCatalog();if(program)for(const name of program.plan.split(',').map(n=>n.trim()).filter(Boolean)){const move=movementList().find(e=>e.name.toLowerCase()===name.toLowerCase());if(!move)throw Error('Exercise missing from library: '+name);entries.push(entryFor(move,'',defaultTracking(move),'total',settings().unit))}
 const w={id:key,client,appointment,name:program?.name||row('appointments',appointment)?.name||'Training session',date:row('appointments',appointment)?.date||DateTime.now().setZone(settings().timezone||'local').toISODate(),started:Date.now(),status:'draft',entries};const saved=await save('workouts',w,existing?.rev);const index=db.workouts.findIndex(x=>x.id===key);if(index<0)db.workouts.push(saved);else db.workouts[index]=saved;go('session/'+key);
}
function start(client='',program){modal('Record training',select('Client','client',clientRows(),client,'required')+'<p class="muted">If this client has an unfinished unscheduled workout, it will reopen automatically.</p>',v=>newWorkout(v.client,'',program),'Record training')}
const modes=[['weighted','Weighted reps'],['bodyweight','Bodyweight reps'],['assisted','Assisted reps'],['time','Duration (seconds)'],['distance','Distance (metres)']];
const newSet=()=>({id:id(),weight:'',reps:'',value:'',done:false,type:'working'});
function entryFor(move,machine,mode,basis,unit){return {id:id(),exercise:move.id,name:move.name,machine,machineName:row('machines',machine)?.name||'',mode,basis,unit,settings:'',notes:'',sets:[newSet(),newSet(),newSet()]}}
function addExercise(w,client=w?.client){
 if(!row('clients',client)||row('clients',client).status==='archived')throw Error('Choose an active or paused client.');
 if(w&&w.status!=='draft')throw Error('Open an active training session.');
 const moves=movementList(),machines=db.machines.filter(m=>m.status==='available');
 modal('Add exercise','<p class="activity-client-label">Recording for <strong>'+esc(clientName(client))+'</strong></p>'+activityForm(settings().unit,esc),async v=>{
  const a=resolveActivity(v,moves,machines);
  const entry=initialResult({...entryFor(a.move,a.machine,a.mode,a.basis,a.unit),activityKind:a.kind},v,validSet);
  const draft=w?row('workouts',w.id):db.workouts.filter(x=>x.client===client&&x.status==='draft').sort((x,y)=>y.started-x.started)[0];
  if(draft){if(draft.status!=='draft')throw Error('This workout is no longer open. Reopen the client profile.');await changeWorkout(draft.id,current=>current.entries.push(entry),false);go('session/'+draft.id);}
  else if(w)throw Error('Workout unavailable.');
  else await newWorkout(client,'',undefined,entry,true);
 },'Add exercise');
 wireActivityForm(dialog,moves,machines,esc,e=>performance(db.workouts,client,e,w?.id),recentActivityChoices(db.workouts,client));
}
function changeWorkout(key,mutate,redraw=true){
 writing++;const task=revisionQueue.then(async()=>{const old=row('workouts',key);if(!old)throw Error('Workout unavailable');const next=structuredClone(old);mutate(next);if(JSON.stringify(next)===JSON.stringify(old))return;const updated=await save('workouts',next,old.rev);const index=db.workouts.findIndex(r=>r.id===key);if(index>=0&&db.workouts[index].rev<=updated.rev)db.workouts[index]=updated;});
 revisionQueue=task.catch(()=>{});return task.finally(()=>{writing--;if(redraw&&!writing&&!dirty&&!dialog.open)render()});
}
function entryCard(e,w,i,editable){return trainingCard({e,w,i,editable,history:editable?performance(db.workouts,w.client,e,w.id):{history:[]},esc,button,line,showSet,options,enumRows})}
function session(w){if(!w)return empty('Workout not found.');const ed=w.status==='draft';return '<div class="session-heading"><div>'+link('‹ Client profile','client/'+w.client)+'<h1>'+esc(clientName(w.client))+'</h1><p class="tag">'+esc(w.name)+'</p><p class="muted">'+esc(w.date)+' · '+esc(ed?'In progress':w.status)+'</p></div><div class="session-count"><strong>'+w.entries.length+'</strong><span>'+ (w.entries.length===1?'exercise':'exercises')+'</span></div></div>'+(ed?'<p class="record-help">Enter each set as you train. Save session counts every set with complete values.</p>':'')+w.entries.map((e,i)=>entryCard(e,w,i,ed)).join('')+(ed&&!w.entries.length?'<section class="panel record-empty"><h2>What did the client do today?</h2><p>Choose an exercise or activity from the library to record the results.</p></section>':'')+(ed?'<div class="panel training-actions">'+button('Add exercise','addEntry','',true) +button('Save session','finish','',true)+'<details class="advanced"><summary>More session options</summary><div class="actions">'+button('Rest timer','timer')+'<output id="timer"></output>'+button('Discard draft','discard')+'</div></details></div>':'<div class="actions">'+button('Repeat workout','repeat')+button('Correct workout','correct')+'</div>')}
function reportRows(){return db.workouts.filter(w=>w.client===clientFilter&&w.status==='finished'&&(!from||w.date>=from)&&(!until||w.date<=until)).sort((a,b)=>a.date.localeCompare(b.date)).flatMap(w=>w.entries.flatMap(e=>e.sets.filter(s=>s.done&&validSet(s,e)).map(s=>({w,e,s}))))}
function trendChart(data){
 if(data.length<2)return '';
 const min=Math.min(...data.map(p=>p.value)),max=Math.max(...data.map(p=>p.value));
 const xy=data.map((p,i)=>[12+296*i/(data.length-1),62-48*(p.value-min)/(max-min||1)]);
 return '<svg viewBox="0 0 320 75" role="img" aria-label="Best working set in each session" style="width:100%;max-width:640px"><polyline fill="none" stroke="currentColor" stroke-width="2" points="'+xy.map(p=>p.join(',')).join(' ')+'"/>'+xy.map(([x,y],i)=>'<a href="#session/'+esc(data[i].workout)+'"><circle cx="'+x+'" cy="'+y+'" r="5" fill="#a5ba00"><title>'+esc(data[i].date+' · '+data[i].display)+'</title></circle></a>').join('')+'</svg><small>'+esc(data[0].date+' · '+data[0].display+' → '+data.at(-1).date+' · '+data.at(-1).display)+'</small>';
}
function analytics(report){
 const filters='<div class="grid noprint">'+select('Client','filterClient',clientRows(),clientFilter)+field('From','from',from,'date')+field('Until','until',until,'date')+'</div>';
 if(!clientFilter)return filters+empty('Choose a client to see their training history.','achievement');
 const data=reportRows(),history=data.map(({w,e,s})=>line(e.name, w.date+' · '+(e.machineName||e.basis)+' · '+showSet(s,e),link('View session','session/'+w.id))).join('');
 const groups=[];for(const {e} of data)if(!groups.some(x=>comparable(x,e)))groups.push(e);
 const range=db.workouts.filter(w=>(!from||w.date>=from)&&(!until||w.date<=until));
 const records=groups.map(e=>{const h=performance(range,clientFilter,e);if(!h.best)return '';return line(e.name+(e.machineName?' / '+e.machineName:''),showSet(h.best.set,h.best.entry)+' · '+h.best.workout.date,link('Source','session/'+h.best.workout.id))+trendChart(trainingTrend(range,clientFilter,e))}).join('');
 return filters+box(clientName(clientFilter),'<p>'+esc(from||'First session')+' to '+esc(until||'Latest session')+' · '+data.length+' completed sets</p>'+(report?'<div class="actions">'+button('Export CSV','csv')+button('Print / PDF','print')+'</div>':''))+box('Personal records',records||empty('No comparable working sets in this period.','achievement'))+box('Source sets',history||empty('No completed sets in this period.'));
}
function prefs(){const p=settings();modal('Workspace settings',select('Default weight unit','unit',enumRows(['kg','lb']),p.unit)+field('Working day starts','start',p.start,'time','required')+field('Working day ends','end',p.end,'time','required')+'<details class="advanced"><summary>Other preferences</summary>'+field('Calendar time zone','timezone',p.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone,'text','required')+field('Rest timer (seconds)','rest',p.rest,'number','min="1" max="3600" required')+select('Appearance','theme',enumRows(['dark','light']),p.theme)+'</details>',async v=>{if(!IANAZone.isValidZone(v.timezone))throw Error('Invalid IANA time zone.');if(v.start>=v.end)throw Error('End time must follow start time.');await save('settings',{...p,...v},p.rev)})}
let equipmentFilter='', muscleFilter='', libraryLimit=48;
function exerciseLibrary(){
 const moves=movementList(), term=query.trim().toLowerCase();
 const matches=moves.filter(m=>(!equipmentFilter||m.equipment===equipmentFilter)&&(!muscleFilter||m.group===muscleFilter)&&[m.name,m.group,m.equipment,m.category].join(' ').toLowerCase().includes(term));
 const choices=key=>[['','All'],...enumRows([...new Set(moves.map(m=>m[key]).filter(Boolean))].sort())];
 const custom=new Set(db.exercises.map(e=>e.id));
 const controls='<form class="library-controls" id="searchForm">'+field('Find an exercise','query',query,'search','placeholder="Exercise name"')+select('Equipment','libraryEquipment',choices('equipment'),equipmentFilter)+select('Muscle group','libraryMuscle',choices('group'),muscleFilter)+'<button class="primary">Search</button></form>';
 const cards=matches.slice(0,libraryLimit).map(m=>'<article class="library-card"><strong>'+esc(m.name)+'</strong><small>'+esc([m.group,m.equipment].filter(Boolean).join(' · '))+'</small>'+(custom.has(m.id)?button('Edit','edit:exercises',m.id):'')+'</article>').join('');
 return '<div class="actions">'+link('Gym machines','machines')+button('Create exercise','edit:exercises')+'</div>'+controls+'<section class="panel stack"><h2>'+matches.length+' exercises</h2>'+(cards?'<div class="library-grid">'+cards+'</div>':empty('No matching exercises. Adjust the filters or search term.'))+(matches.length>libraryLimit?button('Show more exercises','moreExercises'):'')+'</section>';
}
function render(){
 if(pendingPaint){cancelAnimationFrame(pendingPaint);pendingPaint=0;}if(!allowed)return;const [raw,sub]=route(),page=raw||'home',w=row('workouts',sub);
 if(['progress','reports','photos'].includes(page)&&sub&&!clientFilter)clientFilter=sub;
 document.body.classList.toggle('light',settings().theme==='light');
 const nav=[['home','Overview'],['schedule','Schedule'],['clients','Clients'],['catalog','Exercises & machines'],['profile','Coach']].map(([k,n])=>'<a href="#'+k+'" class="'+(k===page||(k==='clients'&&['client','session','progress','reports','photos'].includes(page))?'active':'')+'">'+n+'</a>').join('');
 const filterText='<form id="searchForm" class="row"><label>Search<input name="query" value="'+esc(query)+'" type="search"></label><button>Search</button></form>';
 let body='';
 if(problem)body=box('Workspace unavailable','<p>'+esc(problem)+'</p>'+button('Retry','reload'));
 else if(!ready)body=empty('Loading private workspace…','main')+'<div class="actions">'+button('Retry connection','reload')+'</div>';
 else if(page==='home')body=home();
 else if(page==='clients')body='<div class="client-toolbar">'+field('Search clients','clientSearch',query,'search','autocomplete="off"')+button('Add client','edit:clients','',true)+'</div><div id="client-list" class="client-list">'+clientCards(db.clients,query,esc,link)+'</div>';
 else if(page==='client')body=clientView(row('clients',sub));
 else if(page==='schedule')body='<div class="actions day-shortcuts">'+button('Previous','scheduleDay','-1')+button('Today','scheduleDay','today',true)+button('Next','scheduleDay','1')+'</div><div class="grid">'+select('View','calendarView',[['day','Day'],['week','Week'],['month','Month'],['agenda','List']],calendarView)+field('Schedule date','day',day,'date')+select('Filter client','filterClient',[['','All clients'],...clientRows().slice(1)],clientFilter)+'</div>'+button('Book session','booking','',true)+box(DateTime.fromISO(day).toFormat(calendarView==='month'?'MMMM yyyy':'cccc, d MMMM yyyy'),timetable({day,view:calendarView,rows:db.appointments,filterClient:clientFilter,start:settings().start,end:settings().end,today:DateTime.now().setZone(settings().timezone||'local').toISODate(),clientName,esc,button,list:bookingLines}));
 else if(page==='workouts'||page==='history')body=button('Record training','start','',true)+box(names[page],workoutLines(db.workouts.filter(w=>w.status===(page==='history'?'finished':'draft'))));
 else if(page==='session')body=session(w);
 else if(page==='catalog')body=exerciseLibrary();
 else if(page==='photos')body=select('Client','filterClient',clientRows(),clientFilter)+(clientFilter?box('Private progress photos','<p class="muted">Private uploads require an enabled Firebase Storage bucket on Blaze.</p><div class="actions">'+button('View photos','viewPhotos')+button('Upload photo','uploadPhoto')+'</div><div id="gallery" class="grid"></div>'):empty('Choose a client to view permitted photos.'));
 else if(page==='attendance')body=box('Attendance by client',db.clients.map(c=>{const a=db.appointments.filter(x=>x.client===c.id),att=a.filter(x=>x.status==='completed').length,miss=a.filter(x=>x.status==='no-show').length;return line(c.name,att+' attended · '+miss+' missed · '+(att+miss?Math.round(100*att/(att+miss))+'%':'No attendance yet'))}).join('')||empty('No attendance yet.'));
 else if(page==='progress'||page==='reports')body=analytics(page==='reports');
 else if(page==='machines')body='<div class="actions">'+link('Exercise library','catalog')+button('Add machine','edit:machines','',true)+'</div>'+filterText+box('Gym machines',simpleRows('machines',db.machines.filter(m=>[m.name,m.type,m.location].join(' ').toLowerCase().includes(query.toLowerCase()))));
 else if(['measurements','notes','tasks','packages','programs'].includes(page))body=button('Add '+({machines:'machine',measurements:'measurement',notes:'note',tasks:'task',packages:'package',programs:'program'}[page]),'edit:'+page,'',true)+box(names[page],simpleRows(page,db[page]));
 else if(page==='profile')body=box('Coach Ahmed',img('main','portrait')+'<p>Personal Training &amp; Performance</p><p>Working hours '+esc(settings().start)+'–'+esc(settings().end)+' · '+esc(settings().unit)+'</p><div class="actions">'+button('Preferences','prefs')+button('Lock workspace','logout')+'</div>')+'<details class="advanced"><summary>Other tools</summary><div class="actions">'+link('Programs','programs')+link('Tasks','tasks')+link('Attendance','attendance')+link('Session packages','packages')+link('All training history','history')+'</div></details>';
 else body=empty('Page not found.');
 root.innerHTML='<div class="layout"><aside class="side"><a class="brand" href="#home">'+img('main')+'COACH AHMED</a><nav>'+nav+'</nav></aside><main class="page"><header class="top"><div class="row">'+button('Menu','menu')+'<a class="brand mobile" href="#profile">'+img('main')+'COACH AHMED</a><small class="desktop">Personal Training &amp; Performance</small></div><div class="actions">'+button('Search','global')+'</div></header>'+(!['session','home','client'].includes(page)?'<h1 class="screen-title">'+esc(names[page]||'Client profile')+'</h1>':'')+'<div class="stack">'+body+'</div></main><div class="bottom">'+[['home','Overview'],['schedule','Schedule'],['clients','Clients'],['catalog','Exercises']].map(([k,n])=>'<a href="#'+k+'" '+(k===page||(k==='clients'&&['client','session','progress','reports','photos'].includes(page))?'aria-current="page"':'')+'>'+n+'</a>').join('')+'</div></div>';
 if(bindProfileChart){bindProfileChart(root.querySelector('[data-focus-activity]'));bindProfileChart=null;}
 root.querySelector('[data-act=menu]').classList.add('mobile');tick();
}
function alertView(){modal('Notifications',img('achievement','portrait')+db.tasks.filter(t=>t.status==='open'&&t.date<=localDate()).map(t=>line(t.name,'Task due '+t.date,link('Open','tasks'))).join('')+workoutLines(db.workouts.filter(w=>w.status==='draft')),async()=>{},'Done')}
function globalSearch(){modal('Search workspace',field('Search clients, exercises, machines or sessions','search','','search','autofocus')+'<div id="matches"></div>',async()=>{},'Done');const f=dialog.querySelector('input');const hits=[...db.clients.map(c=>[c.name,'client/'+c.id]),...db.workouts.map(w=>[w.name+' · '+clientName(w.client),'session/'+w.id]),...db.machines.map(m=>[m.name,'machines/'+encodeURIComponent(m.name)]),...db.programs.map(p=>[p.name,'programs']),...movementList().map(e=>[e.name,'catalog/'+encodeURIComponent(e.name)])].map(([n,p])=>[n,p,n.toLowerCase()]);f.oninput=()=>{const q=f.value.trim().toLowerCase();dialog.querySelector('#matches').innerHTML=q?hits.filter(([, ,key])=>key.includes(q)).slice(0,25).map(([n,p])=>line(n,'',link('Open',p))).join(''):''}}
function tick(){const out=document.querySelector('#timer');if(out&&restEnd)out.textContent=Math.max(0,Math.ceil((restEnd-Date.now())/1000))+' s'}
let timerInterval;
function startRestTimer(){
 restEnd=Date.now()+Number(settings().rest)*1000;
 clearInterval(timerInterval);
 timerInterval=setInterval(()=>{tick();if(Date.now()>=restEnd)clearInterval(timerInterval)},500);
 tick();
}
document.addEventListener('submit',e=>{if(e.target.id==='searchForm'){e.preventDefault();query=e.target.query.value;libraryLimit=48;render()}});
document.addEventListener('input',e=>{if(e.target.matches('[data-key]'))dirty=true;if(e.target.name==='clientSearch'){query=e.target.value;const list=document.querySelector('#client-list');if(list)list.innerHTML=clientCards(db.clients,query,esc,link)}});
document.addEventListener('change',async ev=>{const t=ev.target;if(dialog.contains(t)||!allowed)return;
 if(t.dataset.key){const key=t.dataset.key,i=Number(t.dataset.entry),j=Number(t.dataset.set),v=t.type==='checkbox'?t.checked:t.value,sessionId=route()[1];dirty=false;
 try{await changeWorkout(sessionId,w=>{const e=w.entries[i];if(j<0){e[key]=v;return}const s=e.sets[j];s[key]=v;if(s.done&&!validSet(s,e)){if(key==='done')throw Error('Enter valid set values before marking it complete.');s.done=false;}if(key==='done'&&v)startRestTimer()},false);}catch(err){if(key==='done')t.checked=false;notify(err.message+' — your entered values are still on screen.');}return}
 if(t.name==='libraryEquipment'||t.name==='libraryMuscle'){equipmentFilter=t.form.libraryEquipment.value;muscleFilter=t.form.libraryMuscle.value;query=t.form.query.value;libraryLimit=48;render();root.querySelector('[name='+t.name+']')?.focus();return}
 if(t.name==='calendarView')calendarView=t.value;else if(t.name==='filterClient')clientFilter=t.value;else if(t.name==='from')from=t.value;else if(t.name==='until')until=t.value;else if(t.name==='day'){if(t.value)day=t.value;}else return;render();
});
dialog.addEventListener('click',event=>{if(event.target.closest('a[href^="#"]'))dialog.close()});
document.addEventListener('click',async ev=>{const b=ev.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,key=b.dataset.id,[,sid]=route(),w=row('workouts',sid);
 try{
 if(a==='close'){dialog.close();return}if(a==='logout'){await logout();return}if(a==='reload'){location.reload();return}if(a==='menu'){root.querySelector('.side').classList.toggle('open');return}
 if(!allowed||!ready||b.disabled)return;
 if(['recordClient','clientAddExercise','recordActivity','startBooking','addSet','removeSet','copySets','finish','repeat'].includes(a))b.disabled=true;
 if(a.startsWith('archive:')||a.startsWith('restore:')){const [action,kind]=a.split(':');archiveRecord(kind,key,action==='restore');return}
 if(a.startsWith('edit:')){const k=a.slice(5);const r=row(k,key);if(key&&!r)throw Error('Record unavailable.');edit(k,r||{});return}
 if(a==='viewPhotos'){const client=clientFilter,gallery=document.querySelector('#gallery');gallery.textContent='Loading photos…';try{const items=await photos(client);if(!gallery.isConnected){items.forEach(x=>URL.revokeObjectURL(x.url));return}gallery.innerHTML=items.map(x=>'<figure><img style="max-width:100%" src="'+esc(x.url)+'" alt="Private progress photograph"><figcaption>'+esc(x.key.split('_').slice(0,2).join(' · '))+'</figcaption>'+button('Delete photo','deletePhoto',x.key)+'</figure>').join('')||'<p>No photos yet.</p>';gallery.querySelectorAll('img').forEach(i=>i.onload=()=>URL.revokeObjectURL(i.src))}catch{gallery.textContent='Private Storage is unavailable. Check the bucket, billing plan and access rules.'}}
 else if(a==='deletePhoto'&&confirm('Permanently delete this private photo?')){await removePhoto(clientFilter,key);render()}
 else if(a==='uploadPhoto'){const c=clientFilter;modal('Upload private photo',field('Photo date','date',localDate(),'date','required')+select('View','view',enumRows(['front','back','left','right']))+field('Photo','file','','file','required accept="image/jpeg,image/png,image/webp"')+'<label><input type="checkbox" required>Client permission obtained</label>',async v=>{await uploadPhoto(c,dialog.querySelector('[type=file]').files[0],v.date,v.view);notify('Private photo saved')})}
 else if(a==='moreExercises'){libraryLimit+=48;render();return}
 else if(a==='global'){await loadCatalog();if(allowed)globalSearch()}else if(a==='alerts')alertView();else if(a==='booking')appointment(row('appointments',key)||{date:route()[0]==='schedule'?day:DateTime.now().setZone(settings().timezone||'local').toISODate()});else if(a==='bookClient')appointment({client:key,date:DateTime.now().setZone(settings().timezone||'local').toISODate()});else if(a==='bookSlot'){const [date,start,end]=key.split('|');appointment({date,start,end,client:clientFilter})}else if(a==='openDay'){day=key;calendarView='day';render()}else if(a==='scheduleDay'){const unit=calendarView==='week'?'weeks':calendarView==='month'?'months':'days';day=key==='today'?DateTime.now().setZone(settings().timezone||'local').toISODate():DateTime.fromISO(day).plus({[unit]:Number(key)}).toISODate();render()}else if(a==='clientAddExercise'){await loadCatalog();if(allowed&&route()[0]==='client'&&route()[1]===key)addExercise(null,key)}else if(a==='recordClient'){const draft=db.workouts.filter(x=>x.client===key&&x.status==='draft').sort((x,y)=>y.started-x.started)[0];if(draft)go('session/'+draft.id);else await newWorkout(key)}else if(a==='recordActivity'){const [workoutId,entryId]=key.split('/'),source=row('workouts',workoutId),entry=source?.entries.find(e=>e.id===entryId);if(!source||source.status!=='finished'||!entry||row('clients',source.client)?.status==='archived')throw Error('Activity unavailable.');const draft=db.workouts.filter(x=>x.client===source.client&&x.status==='draft').sort((x,y)=>y.started-x.started)[0];if(draft){if(!draft.entries.some(e=>comparable(e,entry)))await changeWorkout(draft.id,n=>n.entries.push(freshExercise(entry,id)),false);go('session/'+draft.id)}else await newWorkout(source.client,'',undefined,entry)}else if(a==='start'){const draft=key&&db.workouts.filter(x=>x.client===key&&x.status==='draft'&&!x.appointment).sort((x,y)=>y.started-x.started)[0];if(draft)go('session/'+draft.id);else start(key)}else if(a==='startBooking'){const ap=row('appointments',key);if(!ap)throw Error('Appointment unavailable.');await newWorkout(ap.client,ap.id)}else if(a==='programStart'){const pr=row('programs',key);start(pr.client,pr)}else if(a==='clientMeasure')edit('measurements',{},key);else if(a==='clientNote')edit('notes',{},key);else if(a==='prefs')prefs();else if(a==='addEntry'){await loadCatalog();if(allowed&&route()[1]===w?.id)addExercise(row('workouts',w.id))}
 else if(a==='addSet')await changeWorkout(sid,n=>n.entries[key].sets.push(newSet()));
 else if(a==='removeSet'){const [i,j]=key.split('/').map(Number),set=w?.entries[i]?.sets[j];if(!set)throw Error('Set unavailable.');if((set.done||['weight','reps','value'].some(k=>set[k]!==''&&set[k]!=null))&&!confirm('Remove this set?'))return;await changeWorkout(sid,n=>{const sets=n.entries[i].sets;sets.splice(j,1);if(!sets.length)sets.push(newSet())})}
 else if(a==='copySets')await changeWorkout(sid,n=>{const e=n.entries[key],last=performance(db.workouts,n.client,e,n.id).last;if(!last)throw Error('Previous session unavailable.');if(e.sets.some(s=>s.done||s.weight!==''||s.reps!==''||s.value!=='')&&!confirm('Replace the current inputs?'))return;e.unit=last.entry.unit;e.sets=freshExercise(last.entry,id).sets;e.settings=last.entry.settings});
 else if(a==='removeEntry'&&confirm('Remove this exercise and its sets?'))await changeWorkout(sid,n=>n.entries.splice(Number(key),1));
 else if(a==='timer')startRestTimer();
 else if(a==='discard'&&confirm('Discard this workout draft?')){await changeWorkout(sid,n=>n.status='discarded');go('workouts')}
 else if(a==='finish'){
 const inputs=Array.from(root.querySelectorAll('[data-key]'),t=>({dataset:{...t.dataset},type:t.type,value:t.value,checked:t.checked}));
 await revisionQueue;const current=row('workouts',sid);if(!current||current.status!=='draft')throw Error('Training session is unavailable.');
 const completed=structuredClone(current);applyVisibleEdits(completed,inputs);const count=completeDraft(completed,validSet);
 modal('Save training session?','<p>'+count+' recorded sets will count toward '+esc(clientName(current.client))+'’s history.</p>',async()=>{await finish(completed);const index=db.workouts.findIndex(x=>x.id===sid);if(index>=0&&db.workouts[index].rev<=completed.rev)db.workouts[index]={...completed,status:'finished',rev:completed.rev+1};notify('Training session saved','achievement')},'Save session');
 }else if(a==='repeat'){const next=newTrainingFrom(w,id,DateTime.now().setZone(settings().timezone||'local').toISODate());const saved=await save('workouts',next);if(!row('workouts',saved.id))db.workouts.push(saved);go('session/'+next.id)}
 else if(a==='correctSet'){if(w?.status!=='finished')throw Error('Session unavailable.');const [i,j]=key.split('/').map(Number),entry=w.entries[i],set=entry?.sets[j];if(!set?.done)throw Error('Set unavailable.');const timed=['time','distance'].includes(entry.mode),body=entry.mode==='bodyweight';const fields=timed?field(entry.mode==='time'?'Seconds':'Metres','value',set.value,'number','required min="0.01" step="any"'):(body?'':field((entry.mode==='assisted'?'Assistance':'Weight')+' ('+entry.unit+')','weight',set.weight,'number','required min="0" step="any"'))+field('Repetitions','reps',set.reps,'number','required min="1" step="1"');modal('Edit '+entry.name+' · set '+(j+1),fields,async v=>changeWorkout(sid,n=>{if(n.status!=='finished')throw Error('Session changed.');const e=n.entries[i],s=e?.sets[j];if(s?.id!==set.id||e?.id!==entry.id)throw Error('Set changed. Reopen the session.');Object.assign(s,v);if(!validSet(s,e))throw Error('Enter valid values.');}), 'Save changes')}
 else if(a==='removeRecordedSet'){if(w?.status!=='finished')throw Error('Session unavailable.');const [i,j]=key.split('/').map(Number),entry=w.entries[i],set=entry?.sets[j];if(!set?.done)throw Error('Set unavailable.');modal('Remove recorded set?','<p>'+esc(entry.name+' · '+showSet(set,entry))+'</p><p>The client’s personal records and progress will be recalculated. The rest of the session remains unchanged.</p>',async()=>{await changeWorkout(sid,n=>removeRecordedSet(n,entry.id,set.id),false);notify('Set removed')},'Remove set')}
 else if(a==='correct'){modal('Correct completed set',select('Set','set',w.entries.flatMap((e,i)=>e.sets.map((s,j)=>s.done?[i+'/'+j,e.name+' · '+showSet(s,e)]:null).filter(Boolean)))+field('Corrected weight (weighted sets)','weight','','number','min="0" step="any"')+field('Corrected reps','reps','','number','min="1"')+field('Corrected seconds or metres','value','','number','min="0" step="any"')+field('Workout date','date',w.date,'date','required'),async v=>changeWorkout(sid,n=>{const [i,j]=v.set.split('/'),e=n.entries[i],s=e.sets[j];for(const k of ['weight','reps','value'])if(v[k]!=='')s[k]=v[k];if(!validSet(s,e))throw Error('Invalid corrected set.');n.date=v.date}))}
 else if(a==='print')print();else if(a==='csv'){const rows=[['Client','Date','Exercise','Machine','Performance'],...reportRows().map(({w,e,s})=>[clientName(w.client),w.date,e.name,e.machineName,showSet(s,e)])];const csv=rows.map(r=>r.map(x=>'"'+String(x).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));const el=document.createElement('a');el.href=url;el.download='Coach-Ahmed-'+clientName(clientFilter)+'-'+localDate()+'.csv';el.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 }catch(err){notify(err.message)}finally{if(['recordClient','clientAddExercise','recordActivity','startBooking','addSet','removeSet','copySets','finish','repeat'].includes(a))b.disabled=false}
});
function readRouteFilters(){equipmentFilter='';muscleFilter='';libraryLimit=48;const [p,q]=route();query=['catalog','machines'].includes(p)&&q?q:'';if(['progress','reports','photos'].includes(p)&&q){clientFilter=q;from='';until=''}else if(['schedule','progress','reports','photos'].includes(p)){clientFilter='';from='';until='';}}
readRouteFilters();
window.addEventListener('beforeunload',event=>{if(writing||dirty){event.preventDefault();event.returnValue='';}});
window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close();dirty=false;readRouteFilters();render()});
if('serviceWorker' in navigator && !(typeof EMULATOR_BUILD!=='undefined' && EMULATOR_BUILD))navigator.serviceWorker.register('./sw.js').catch(()=>{});
