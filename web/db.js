import {initializeApp} from 'firebase/app';
import {initializeAuth,indexedDBLocalPersistence,browserLocalPersistence,browserSessionPersistence,connectAuthEmulator,signInWithEmailAndPassword,signOut,onAuthStateChanged} from 'firebase/auth';
import {getFirestore,connectFirestoreEmulator,doc,collection,onSnapshot,runTransaction} from 'firebase/firestore';
import {UID,email,config,overlap} from './domain.js';
const app=initializeApp(typeof EMULATOR_BUILD!=="undefined" && EMULATOR_BUILD ? {...config, projectId:"demo-coach"} : config), auth=initializeAuth(app,{persistence:[indexedDBLocalPersistence,browserLocalPersistence,browserSessionPersistence]}), db=getFirestore(app);
if(typeof EMULATOR_BUILD!=="undefined" && EMULATOR_BUILD){
 connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
 connectFirestoreEmulator(db,'127.0.0.1',8180);
}
export const login=password=>signInWithEmailAndPassword(auth,email,password);
export const logout=()=>signOut(auth);
export const identity=fn=>onAuthStateChanged(auth,user=>fn(user?.uid===UID));
const root=['coaches',UID];
const ref=(kind,id)=>doc(db,...root,kind,id);
export function watch(kind,fn,fail){return onSnapshot(collection(db,...root,kind),s=>fn(s.docs.map(d=>({...d.data(),id:d.id}))),fail)}
export async function save(kind,row,revision=0){
 const target=ref(kind,row.id);
 await runTransaction(db,async tx=>{
  const old=await tx.get(target);
  if((old.data()?.rev||0)!==revision)throw Error('This record changed on another device. Reopen it before editing.');
  tx.set(target,{...row,rev:revision+1,updated:Date.now()});
 });
 return {...row,rev:revision+1};
}
export async function book(rows){
 await runTransaction(db,async tx=>{
  const oldRows=await Promise.all(rows.map(r=>tx.get(ref('appointments',r.id))));
  const days=[...new Set([...rows.map(r=>r.date),...oldRows.map(d=>d.data()?.date).filter(Boolean)])];
  const locks=await Promise.all(days.map(d=>tx.get(ref('calendarDays',d))));
  const ids=new Set(rows.map(r=>r.id));
  const slots=new Map(days.map((d,i)=>[d,(locks[i].data()?.slots||[]).filter(s=>!ids.has(s.id))]));
  rows.forEach((r,i)=>{
   if((oldRows[i].data()?.rev||0)!==(r.rev||0))throw Error('Appointment changed on another device.');
   if(!['cancelled','no-show'].includes(r.status)){
    const bucket=slots.get(r.date);
    if(overlap(bucket,r.start,r.end,r.id))throw Error('Time conflict on '+r.date+' at '+r.start);
    bucket.push({id:r.id,start:r.start,end:r.end});
   }
  });
  for(const [date,values] of slots)tx.set(ref('calendarDays',date),{slots:values});
  for(const r of rows)tx.set(ref('appointments',r.id),{...r,rev:(r.rev||0)+1,updated:Date.now()});
 });
}
export async function finish(w){
 await runTransaction(db,async tx=>{
  const target=ref('workouts',w.id),old=(await tx.get(target)).data();
  if(old?.status==='finished')return;
  if(!old||old.rev!==w.rev)throw Error('Workout has changed. Reopen the draft.');
  if(w.appointment){
   const a=ref('appointments',w.appointment),booking=(await tx.get(a)).data();
   if(!booking||booking.client!==w.client||['cancelled','no-show'].includes(booking.status))throw Error('Linked appointment has changed.');
   tx.update(a,{status:'completed',rev:booking.rev+1});
  }
  tx.update(target,{entries:w.entries,status:'finished',ended:Date.now(),rev:w.rev+1});
 });
}
