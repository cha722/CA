import test from 'node:test';
import assert from 'node:assert/strict';
import {completeDraft,applyVisibleEdits,freshExercise,newTrainingFrom,removeRecordedSet} from '../web/training-ui.js';
import {validSet} from '../web/domain.js';
const set=(values={})=>({weight:'',reps:'',value:'',done:false,type:'working',...values});
const entry=(name,mode,sets)=>({name,mode,sets});
test('filled sets save without checking a box; blank rows remain unused',()=>{
 const w={entries:[entry('Bench press','weighted',[set({weight:'50',reps:'8'}),set()]),entry('Push-ups','bodyweight',[set({reps:'15'})]),entry('Plank','time',[set({value:'45'})])]};
 assert.equal(completeDraft(w,validSet),3);
 assert.equal(w.entries[0].sets[0].done,true);
 assert.equal(w.entries[0].sets[1].done,false);
});
test('incomplete sets are rejected rather than silently lost',()=>{
 const w={entries:[entry('Bench press','weighted',[set({weight:'50'})])]};
 assert.throws(()=>completeDraft(w,validSet),/Bench press/);
});
test('the last visible input is captured before final save',()=>{
 const w={entries:[entry('Bench press','weighted',[set({weight:'50'})])]};
 applyVisibleEdits(w,[{dataset:{entry:'0',set:'0',key:'reps'},type:'number',value:'8'}]);
 assert.equal(completeDraft(w,validSet),1);
 assert.equal(w.entries[0].sets[0].reps,'8');
});

test('reusing a previous exercise never pre-enters historical results',()=>{let n=0;const id=()=>String(++n);const previous={id:'old',client:'a',appointment:'booking',status:'finished',entries:[{name:'Bench',mode:'weighted',sets:[set({weight:'80',reps:'8',done:true})]}]};const next=newTrainingFrom(previous,id,'2026-12-10');assert.equal(next.status,'draft');assert.equal(next.appointment,'');assert.equal(next.entries[0].sets[0].weight,'');assert.equal(next.entries[0].sets[0].reps,'');assert.equal(next.entries[0].sets[0].done,false);assert.equal(previous.entries[0].sets[0].weight,'80');assert.throws(()=>completeDraft(next,validSet),/at least one set/);});

test('remove recorded set retains remaining session and refuses removal of last result',()=>{const w={status:'finished',entries:[{id:'a',sets:[{id:'1',done:true},{id:'2',done:true}]},{id:'b',sets:[{id:'3',done:true}]}]};removeRecordedSet(w,'a','1');assert.equal(w.entries[0].sets.length,1);removeRecordedSet(w,'a','2');assert.equal(w.entries.length,1);assert.throws(()=>removeRecordedSet(w,'b','3'),/final recorded set/);assert.equal(w.entries[0].sets.length,1);});
