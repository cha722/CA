import {DateTime,IANAZone} from 'luxon';
export function occurrences(booking,freq,count,zone){
 if(!IANAZone.isValidZone(zone))throw Error('Choose a valid IANA time zone.');
 if(!Number.isInteger(count)||count<1||count>50)throw Error('Choose 1 to 50 occurrences.');
 const number=freq==='once'?1:count, result=[], series=number>1?crypto.randomUUID():booking.series||'';
 for(let i=0;i<number;i++){
  const day=DateTime.fromISO(booking.date,{zone}).plus({days:i*(freq==='weekly'?7:1)}).toISODate();
  const at=t=>{const value=DateTime.fromISO(day+'T'+t,{zone});if(!value.isValid||value.toFormat('HH:mm')!==t)throw Error('This local time does not exist on '+day);return value.toMillis()};
  result.push({...booking,id:i?crypto.randomUUID():booking.id,date:day,timezone:zone,startAt:at(booking.start),endAt:at(booking.end),series});
 }
 return result;
}
