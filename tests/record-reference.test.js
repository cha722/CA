import test from 'node:test';
import assert from 'node:assert/strict';
import {recordSnapshot} from '../web/training-ui.js';
import {performance} from '../web/domain.js';
const entry={mode:'weighted',unit:'kg'};
const row=(date,weight,reps,unit='kg',type='working')=>({entry:{...entry,unit},workout:{date},sets:[{weight,reps,type}]});
test('record uses all completed historical sets not only the latest, with units normalized',()=>{const history=[row('2026-01-01',100,8),row('2026-01-02',200,10,'lb'),row('2026-01-03',80,12)];const r=recordSnapshot({history,last:history.at(-1)},entry);assert.equal(r.best,'100 kg × 8 reps');assert.equal(r.date,'2026-01-01');assert.deepEqual(r.previous,['80 kg × 12 reps']);});
test('record tracks repetitions, duration and lowest assistance separately',()=>{const h=[{entry:{mode:'assisted',unit:'kg'},workout:{date:'2026-01-01'},sets:[{weight:30,reps:8},{weight:15,reps:5}]}];assert.equal(recordSnapshot({history:h,last:h[0]},{mode:'assisted',unit:'kg'}).best,'15 kg × 5 reps');assert.equal(recordSnapshot({history:[]},entry).best,'');});

test('highest machine weight ignores other clients, machines, drafts and invalid sets',()=>{const e={exercise:'machine:1',machine:'1',mode:'weighted',basis:'total',unit:'kg'};const w=(id,client,date,weight,extra={},status='finished')=>({id,client,date,started:1,status,entries:[{...e,...extra,sets:[{weight,reps:8,done:true,type:'working'},{weight:999,reps:0,done:true}]}]});const sessions=[w('a','c','2026-01-01',100),w('b','c','2026-01-02',80),w('c','other','2026-01-03',300),w('d','c','2026-01-04',200,{machine:'2'}),w('e','c','2026-01-05',400,{},'draft'),w('f','c','2026-01-06',150,{basis:'per hand'})];const h=performance(sessions,'c',e);const r=recordSnapshot(h,e);assert.equal(r.best,'100 kg × 8 reps');assert.deepEqual(r.previous,['80 kg × 8 reps']);});
