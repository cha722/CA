import test from 'node:test';
import assert from 'node:assert/strict';
import {occurrences} from '../web/calendar.js';
test('weekly recurrence keeps wall clock time across DST',()=>{const rows=occurrences({id:'1',date:'2026-03-01',start:'08:10',end:'09:05'},'weekly',3,'America/New_York');assert.deepEqual(rows.map(r=>r.date),['2026-03-01','2026-03-08','2026-03-15']);assert.equal(rows[1].startAt-rows[0].startAt,167*3600000);assert.ok(rows.every(r=>r.endAt-r.startAt===55*60000));assert.equal(new Set(rows.map(r=>r.id)).size,3)});

import {timetable} from '../web/timetable.js';
test('cancelled appointment leaves its slot available without covering the booking control',()=>{const out=timetable({day:'2026-12-10',today:'2026-12-10',view:'day',rows:[{id:'cancelled',client:'a',name:'Session',date:'2026-12-10',start:'09:00',end:'10:00',status:'cancelled'}],start:'09:00',end:'11:00',clientName:x=>x,esc:String,button:()=>'',list:rows=>rows.map(r=>r.id).join(',')});assert.match(out,/2026-12-10\|09:00\|10:00/);assert.match(out,/Cancelled &amp; missed sessions \(1\)/);assert.doesNotMatch(out,/class="calendar-event cancelled"/);});
