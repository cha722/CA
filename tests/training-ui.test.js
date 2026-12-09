import test from 'node:test';
import assert from 'node:assert/strict';
import {completeDraft,applyVisibleEdits} from '../web/training-ui.js';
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
