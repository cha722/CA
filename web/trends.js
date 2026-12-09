import {performance,showSet} from './domain.js';
export function trainingTrend(workouts,client,entry){
 const {history}=performance(workouts,client,entry),points=[];
 for(const {workout} of history){
  if(points.some(p=>p.workout===workout.id))continue;
  const best=performance([workout],client,entry).best;
  if(best)points.push({workout:workout.id,date:workout.date,value:best.value,display:showSet(best.set,best.entry)});
 }
 return points;
}
