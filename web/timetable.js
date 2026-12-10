export function timetable({day,view,rows,start,end,today,clientName,esc,button,list,filterClient=''}){
 const shift=(d,n)=>{const x=new Date(d+'T00:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
 const monday=d=>shift(d,-((new Date(d+'T00:00:00Z').getUTCDay()+6)%7));
 const label=(d,opts)=>new Date(d+'T00:00:00Z').toLocaleDateString('en-GB',{...opts,timeZone:'UTC'});
 const mins=t=>{const [h,m]=t.split(':').map(Number);return h*60+m};
 const clock=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
 const statuses=['scheduled','confirmed','completed','cancelled','no-show'];
 const status=a=>statuses.includes(a.status)?a.status:'scheduled';
 const booked=a=>!['cancelled','no-show'].includes(a.status);
 const sorted=rows.slice().sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
 if(view==='agenda')return list(sorted.filter(a=>!filterClient||a.client===filterClient));
 if(view==='month'){
  const dates=Array.from({length:42},(_,i)=>shift(monday(day.slice(0,7)+'-01'),i));
  return '<div class="month-calendar">'+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(x=>'<small>'+x+'</small>').join('')+dates.map(d=>{
   const items=sorted.filter(a=>a.date===d&&(!filterClient||a.client===filterClient)),count=items.filter(booked).length;
   return '<button type="button" class="month-date '+(d===today?'is-today ':'')+(d.slice(0,7)!==day.slice(0,7)?'outside':'')+'" data-act="openDay" data-id="'+d+'" aria-label="'+esc(label(d,{dateStyle:'full'})+', '+count+' sessions')+'"><b>'+Number(d.slice(-2))+'</b><small>'+(count?count+' session'+(count===1?'':'s'):'')+'</small>'+items.slice(0,2).map(a=>'<span class="month-event '+status(a)+'">'+esc(clientName(a.client))+'</span>').join('')+'</button>';
  }).join('')+'</div>';
 }
 const dates=view==='week'?Array.from({length:7},(_,i)=>shift(monday(day),i)):[day];
 const period=sorted.filter(a=>dates.includes(a.date));
 const relevant=period.filter(booked),inactive=period.filter(a=>!booked(a)&&(!filterClient||a.client===filterClient));
 const lo=Math.max(0,Math.floor(Math.min(mins(start),...relevant.map(a=>mins(a.start)))/30)*30);
 const hi=Math.min(1440,Math.ceil(Math.max(mins(end),...relevant.map(a=>mins(a.end)))/30)*30);
 const slots=Array.from({length:(hi-lo)/30},(_,i)=>lo+i*30),height=(hi-lo)*2;
 const legend='<div class="calendar-legend">'+statuses.map((s,i)=>'<span><i class="'+s+'"></i>'+['Booked','Confirmed','Completed','Cancelled','No-show'][i]+'</span>').join('')+'</div>';
 const columns=dates.map(d=>{
  const items=relevant.filter(a=>a.date===d),lanes=[];
  const events=items.map(a=>{const from=mins(a.start),to=Math.max(mins(a.end),from+30);let lane=lanes.findIndex(x=>x<=from);if(lane<0)lane=lanes.length;lanes[lane]=to;return {a,from,to,lane}});
  return '<div class="calendar-day" style="height:'+height+'px">'+slots.map(m=>{
   const top=(m-lo)*2;
   if(m<mins(start)||m+30>mins(end)||items.some(a=>booked(a)&&mins(a.start)<m+30&&m<mins(a.end)))return '<div class="calendar-slot" style="top:'+top+'px"></div>';
   const next=Math.min(mins(end),m+60,...items.filter(a=>booked(a)&&mins(a.start)>=m).map(a=>mins(a.start)));
   return '<button type="button" class="calendar-slot free-slot" style="top:'+top+'px" data-act="bookSlot" data-id="'+d+'|'+clock(m)+'|'+clock(next)+'" aria-label="Book '+d+' at '+clock(m)+'">+ Book</button>';
  }).join('')+events.map(({a,from,to,lane})=>'<article class="calendar-event '+status(a)+'" style="top:'+((from-lo)*2)+'px;height:'+(Math.min(hi-from,to-from)*2)+'px;left:calc('+(lane*100/lanes.length)+'% + 3px);width:calc('+(100/lanes.length)+'% - 6px)"><button type="button" class="event-edit" data-act="booking" data-id="'+esc(a.id)+'"><strong>'+esc(filterClient&&a.client!==filterClient?'Busy':clientName(a.client))+'</strong><small>'+esc(a.start+' – '+a.end)+'</small><span>'+esc(filterClient&&a.client!==filterClient?'Other client':a.name)+'</span></button>'+((!filterClient||a.client===filterClient)&&['scheduled','confirmed'].includes(a.status)?button('Record','startBooking',a.id):'')+'</article>').join('')+'</div>';
 }).join('');
 return legend+'<p class="calendar-hint">Tap a free time to book, or a session to edit.</p><div class="timetable-scroll" tabindex="0" aria-label="Schedule timetable"><div class="timetable '+view+'" style="--days:'+dates.length+'"><div class="calendar-head"><div>Time</div>'+dates.map(d=>'<button type="button" class="calendar-day-head '+(d===today?'is-today':'')+'" data-act="openDay" data-id="'+d+'">'+esc(label(d,{weekday:'short',day:'numeric',month:'short'}))+'</button>').join('')+'</div><div class="calendar-body"><div class="calendar-hours" style="height:'+height+'px">'+slots.map(m=>'<span style="top:'+((m-lo)*2)+'px">'+clock(m)+'</span>').join('')+'</div>'+columns+'</div></div></div>'+(inactive.length?'<details class="advanced cancelled-sessions"><summary>Cancelled &amp; missed sessions ('+inactive.length+')</summary>'+list(inactive)+'</details>':'');
}
