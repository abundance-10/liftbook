'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const app=fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8');
const plan=fs.readFileSync(path.join(__dirname,'..','plan.js'),'utf8');

function region(start,end){
  const first=app.indexOf(start),last=app.indexOf(end,first+start.length);
  assert.ok(first>=0&&last>first,'Missing source region '+start);
  return app.slice(first,last);
}
const EXERCISES=new Function(region('const ORIGINAL_EXERCISES = [','const FEMALE_EXERCISES=[')+'return ORIGINAL_EXERCISES;')();
const dayIds=day=>EXERCISES.filter(ex=>ex.day===day).map(ex=>ex.id);

test('Day 1 leg curl immediately follows incline chest press',()=>{
 const ids=dayIds(1);
 assert.equal(ids.indexOf('leg-curl'),ids.indexOf('incline-db')+1);
});
test('Day 2 calf raise immediately follows cable lat pulldown',()=>{
 const ids=dayIds(2);
 assert.equal(ids.indexOf('calf-raise'),ids.indexOf('lat-pulldown')+1);
});
test('Day 3 barbell overhead press immediately follows leg press',()=>{
 const ids=dayIds(3);
 assert.equal(ids.indexOf('ohp'),ids.indexOf('leg-press')+1);
});
test('original planned set counts remain 14, 14 and 16',()=>{
 assert.deepEqual([1,2,3].map(day=>EXERCISES.filter(ex=>ex.day===day&&!ex.optional)
   .reduce((count,ex)=>count+ex.sets,0)),[14,14,16]);
});
test('History follows plan ordering without mutating saved session data',()=>{
 const source=region('function orderedSessionLogs(session){','function viewHistory(){');
 const sort=new Function('EXERCISES',source+'return orderedSessionLogs;')(EXERCISES);
 for(const day of [1,2,3]){
   const logs=dayIds(day).slice().reverse().map(exId=>({exId,sets:[{weightKg:50,reps:6}]}));
   const original=JSON.stringify(logs);
   assert.deepEqual(sort({day,logs}).map(log=>log.exId),dayIds(day));
   assert.equal(JSON.stringify(logs),original);
 }
 assert.match(app,/\$\{orderedSessionLogs\(s\)\.map\(log=>/);
});
test('Workout Plan page and generated PDF use the exact routine',()=>{
 const window={};
 new Function('window','ORIGINAL_EXERCISES','DAYS','esc',plan)(
   window,EXERCISES,[1,2,3],value=>String(value));
 const days=window.LiftbookPlan.days();
 for(const day of [1,2,3]){
   assert.deepEqual(days.find(item=>item.day===day).exercises.map(ex=>ex.id),dayIds(day));
 }
 const pdf=window.LiftbookPlan.createPdf();
 assert.ok(pdf.startsWith('%PDF-1.4\n'));
 assert.ok(pdf.includes('%%EOF'));
 for(const day of [1,2,3])assert.ok(pdf.includes('DAY '+day));
 assert.match(plan,/data-action="downloadPlanPdf"/);
 assert.match(app,/const provider=previewRoutine==='female'/);
 assert.match(app,/provider\.createPdf\(\)/);
});
test('All branches Machines groups alphabetically in shared plan order',()=>{
 const db={
   currentGymId:'courtyard',
   gyms:[
     {id:'yolo',name:'YOLO'},
     {id:'courtyard',name:'Courtyard SS15'},
     {id:'alam',name:'Alam Impian'}
   ],
   equipment:[
     {id:'x1',gymId:'yolo',exerciseId:'leg-press',name:'Matrix Leg Press Machine'},
     {id:'x2',gymId:'yolo',exerciseId:'leg-curl',name:'Default machine'},
     {id:'c1',gymId:'courtyard',exerciseId:'calf-raise',name:'Default machine'},
     {id:'c2',gymId:'courtyard',exerciseId:'bench',name:'Bar'},
     {id:'c3',gymId:'courtyard',exerciseId:'leg-curl',name:'Default machine'},
     {id:'c4',gymId:'courtyard',exerciseId:'lat-pulldown',name:'Default machine'},
     {id:'c5',gymId:'courtyard',exerciseId:'incline-db',name:'Dumbbell'},
     {id:'a1',gymId:'alam',exerciseId:'bench',name:'Bar'},
     {id:'y1',gymId:'yolo',exerciseId:'bench',name:'Bar'},
     {id:'y2',gymId:'yolo',exerciseId:'calf-raise',name:'Default machine'}
   ],
   sessions:[{id:'saved',gymId:'yolo',logs:[{equipId:'x1',exId:'leg-press',sets:[{weightKg:100,reps:6}]}]}]
 };
 const source=region('function renderEquipmentResults()','function viewEquipment(){');
 const render=new Function('db','machineSearch','allBranches','getEx','esc',
   'equipmentHasSavedWorkouts','normalizeMachine','lastLog','displayWeight','EXERCISES',
   source+'return renderEquipmentResults;');
 const markup=render(db,'',true,id=>EXERCISES.find(ex=>ex.id===id),
   String,id=>db.sessions.some(s=>s.logs.some(log=>log.equipId===id)),
   value=>String(value).toLowerCase(),()=>null,v=>v+' kg',EXERCISES)();
 const pos=str=>markup.indexOf(str);
 assert.ok(pos('<h2>Alam Impian</h2>')<pos('<h2>Courtyard SS15</h2>'));
 assert.ok(pos('<h2>Courtyard SS15</h2>')<pos('<h2>YOLO</h2>'));
 const courtyard=markup.split('<h2>Courtyard SS15</h2>')[1].split('<h2>YOLO</h2>')[0];
 assert.ok(courtyard.indexOf('<h3>Dumbbell Incline Chest Press</h3>')
   <courtyard.indexOf('<h3>Leg Curl</h3>'));
 assert.ok(courtyard.indexOf('<h3>Cable Lat Pulldown</h3>')
   <courtyard.indexOf('<h3>Calf Raise</h3>'));
 const yolo=markup.split('<h2>YOLO</h2>')[1];
 assert.ok(yolo.indexOf('<h3>Barbell Bench Press</h3>')
   <yolo.indexOf('<h3>Leg Curl</h3>'));
 assert.ok(yolo.indexOf('<h3>Leg Curl</h3>')
   <yolo.indexOf('<h3>Calf Raise</h3>'));
 assert.ok(yolo.indexOf('<h3>Calf Raise</h3>')
   <yolo.indexOf('<h3>Leg Press</h3>'));
});
