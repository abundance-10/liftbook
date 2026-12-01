'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const app=readFileSync(join(__dirname,'..','app.js'),'utf8');

function sliceFunction(signature){
  const begin=app.indexOf(signature);
  assert.notEqual(begin,-1,'Missing function: '+signature);
  const end=app.indexOf('\nfunction ',begin+signature.length);
  assert.ok(end>begin,'Cannot isolate '+signature);
  return app.slice(begin,end);
}
function sliceRegion(start,end){
  const from=app.indexOf(start),until=app.indexOf(end,from+start.length);
  assert.ok(from>=0&&until>from,'Missing source: '+start);
  return app.slice(from,until);
}
const machineFunctions=[
  'function branchesUsingNamedMachine(',
  'function machineDropdownLabel(',
  'function relatedMachineOptions(',
  'function sharedMachineOptions(',
  'function sameMachineForExercise(',
  'function machineWeightHistory(',
  'function lastMatchingMachineLog('
].map(signature=>signature==='function machineDropdownLabel('
  ?sliceRegion(signature,'const MACHINE_SUGGESTIONS=')
  :sliceFunction(signature)).join('\n');

function fixture(){
 const db={
 currentGymId:'courtyard',
 gyms:[
  {id:'courtyard',name:'Courtyard SS15'},
  {id:'yolo',name:'YOLO'},
  {id:'sunway',name:'Sunway Geo'}
 ],
 equipment:[
  {id:'localMatrix',gymId:'courtyard',exerciseId:'leg-press',name:'Matrix Leg Press Machine',unit:'kg'},
  {id:'yoloMatrix',gymId:'yolo',exerciseId:'leg-press',name:'  matrix   LEG PRESS machine ',unit:'kg'},
  {id:'sunwayMatrix',gymId:'sunway',exerciseId:'leg-press',name:'Matrix Leg Press Machine',unit:'kg'},
  {id:'defaultA',gymId:'courtyard',exerciseId:'leg-press',name:'Default machine',unit:'kg'},
  {id:'defaultB',gymId:'yolo',exerciseId:'leg-press',name:'Default machine',unit:'kg'},
  {id:'calfMatrix',gymId:'courtyard',exerciseId:'calf-raise',name:'Matrix Leg Press Machine',unit:'kg'},
  {id:'barA',gymId:'courtyard',exerciseId:'bench',name:'Bar',unit:'kg'},
  {id:'barB',gymId:'yolo',exerciseId:'bench',name:'Bar',unit:'kg'},
  {id:'otherNamed',gymId:'courtyard',exerciseId:'leg-press',name:'Matrix Leg Press XL',unit:'kg'}
 ],
 sessions:[
  {id:'early',gymId:'sunway',date:'2026-11-10',createdAt:'2026-11-10T11:00:00Z',day:3,
   logs:[{exId:'leg-press',equipId:'sunwayMatrix',sets:[{weightKg:150,reps:6}]}]},
  {id:'latest',gymId:'yolo',date:'2026-11-30',createdAt:'2026-11-30T12:00:00Z',day:3,
   logs:[{exId:'leg-press',equipId:'yoloMatrix',sets:[{weightKg:100,reps:6}]},
    {exId:'leg-press',equipId:'defaultB',sets:[{weightKg:200,reps:6}]},
    {exId:'bench',equipId:'barB',sets:[{weightKg:40,reps:6}]}]},
  {id:'calves',gymId:'courtyard',date:'2026-12-01',createdAt:'2026-12-01T12:00:00Z',day:3,
   logs:[{exId:'calf-raise',equipId:'calfMatrix',sets:[{weightKg:300,reps:10}]}]}
 ]
 };
 function compareSessions(a,b){
   return a.date.localeCompare(b.date)||String(a.createdAt||'').localeCompare(String(b.createdAt||''));
 }
 function lastLog(exId,equipId){
   let previous=null,winner=null;
   for(const session of db.sessions){
     const log=session.logs.find(item=>item.exId===exId&&item.equipId===equipId);
     if(log&&(!winner||compareSessions(session,winner)>0)){
       winner=session;previous={...log,sessionDate:session.date,sessionCreatedAt:session.createdAt,sessionDay:session.day};
     }
   }
   return previous;
 }
 function newerLog(a,b){
   return a.sessionDate>b.sessionDate || a.sessionDate===b.sessionDate
     && String(a.sessionCreatedAt||'')>String(b.sessionCreatedAt||'');
 }
 const getEquipList=(id,gym=db.currentGymId)=>db.equipment.filter(eq=>
   eq.exerciseId===id&&eq.gymId===gym&&!eq.archived);
 const sameStandardEquipment=(name,exId)=>exId==='bench'&&String(name||'').trim().toLowerCase()==='bar';
 const engine=new Function('db','getEquipList','sameStandardEquipment','lastLog','newerLog','compareSessions',
   sliceRegion('const normalizeMachine =','const sameStandardEquipment=')+'\n'
   +sliceRegion('const COMPATIBLE_STATIONS=','function machineNameSuggestions(')+'\n'
   +machineFunctions
   +'\nreturn {normalizeMachine,genericMachines,branchesUsingNamedMachine,machineDropdownLabel,relatedMachineOptions,sharedMachineOptions,sameMachineForExercise,machineWeightHistory,lastMatchingMachineLog};'
 )(db,getEquipList,sameStandardEquipment,lastLog,newerLog,compareSessions);
 return {db,engine,getEquipList};
}
test('saved branches appear beside a deduplicated local machine',()=>{
 const {db,engine}=fixture();
 const local=db.equipment.find(eq=>eq.id==='localMatrix');
 assert.equal(engine.machineDropdownLabel(local),'Matrix Leg Press Machine · Sunway Geo, YOLO');
 const shared=engine.sharedMachineOptions('leg-press','courtyard');
 assert.equal(shared.length,0,'Local duplicate is used for the single dropdown option');
 const start=app.indexOf('  const shared=sharedMachineOptions(ex.id);',app.indexOf('function exerciseCard('));
 const end=app.indexOf('  return '+String.fromCharCode(96)+'<article class="exercise-card"',start);
 assert.ok(end>start,'Cannot isolate Workout machine options');
 const options=app.slice(start,end);
 assert.match(options,/usedNames\.has\(normalized\)/);
 assert.match(options,/machineDropdownLabel\(m\)/);
 assert.match(options,/ownOptions\.concat\(extraOptions\)\.join\(''\)/);
 assert.doesNotMatch(options,/<optgroup/);
});
test('one saved gym is visible, unused equipment does not count',()=>{
 const {db,engine}=fixture();
 db.sessions=db.sessions.filter(s=>s.id!=='early');
 assert.equal(engine.machineDropdownLabel(db.equipment[0]),'Matrix Leg Press Machine · YOLO');
 db.sessions=db.sessions.filter(s=>s.id!=='latest');
 assert.equal(engine.machineDropdownLabel(db.equipment[0]),'Matrix Leg Press Machine');
});
test('latest matching record wins, not the heaviest',()=>{
 const {engine}=fixture();
 const last=engine.lastMatchingMachineLog('leg-press','localMatrix');
 assert.equal(last.sets[0].weightKg,100);
 assert.equal(last.sourceGym,'YOLO');
 const weights=engine.machineWeightHistory('leg-press','localMatrix').map(x=>x.weightKg);
 assert.deepEqual(weights,[100,150]);
});
test('Default machine is scoped to its gym',()=>{
 const {engine}=fixture();
 assert.equal(engine.lastMatchingMachineLog('leg-press','defaultA'),null);
 assert.equal(engine.lastMatchingMachineLog('leg-press','defaultB').sets[0].weightKg,200);
 assert.equal(engine.machineWeightHistory('leg-press','defaultA').length,0);
});
test('different machines and exercises cannot share weight history',()=>{
 const {engine}=fixture();
 assert.equal(engine.lastMatchingMachineLog('leg-press','otherNamed'),null);
 assert.equal(engine.machineWeightHistory('calf-raise','calfMatrix').length,1);
 assert.equal(engine.machineWeightHistory('calf-raise','calfMatrix')[0].weightKg,300);
 assert.equal(engine.machineWeightHistory('leg-press','localMatrix').length,2);
});
test('Leg Press machine can serve Calf Raise without sharing weights',()=>{
 const {db,engine}=fixture();
 db.equipment=db.equipment.filter(eq=>eq.id!=='calfMatrix');
 assert.ok(engine.relatedMachineOptions('calf-raise','courtyard').some(eq=>eq.id==='localMatrix'));
 assert.equal(engine.lastMatchingMachineLog('calf-raise','localMatrix'),null);
});
test('Bar matching across gyms remains functional',()=>{
 const {engine}=fixture();
 assert.equal(engine.lastMatchingMachineLog('bench','barA').sets[0].weightKg,40);
});
test('Default machine has no shared branch suffix',()=>{
 const {engine,db}=fixture();
 assert.equal(engine.machineDropdownLabel(db.equipment.find(eq=>eq.id==='defaultA')),'Default machine');
});


test('unused My Gym is hidden without deleting unsaved edited sets',()=>{
 const db={
  gyms:[{id:'my',name:'My Gym'},{id:'courtyard',name:'Courtyard SS15'}],
  currentGymId:'my',
  equipment:[
    {id:'default',gymId:'my',name:'Default machine',notes:'',archived:false},
    {id:'bar',gymId:'my',name:'Bar',notes:'',archived:false}
  ],
  sessions:[],
  drafts:{
    'my|3':{entries:{
      'leg-curl':{equipId:'default',sets:[
        {weight:'45',reps:'6',changedByUser:true,weightEdited:true},
        {weight:'45',reps:'6',changedByUser:true,weightEdited:true}
      ]},
      'rdl':{equipId:'bar',sets:[
        {weight:'26.25',reps:'6',changedByUser:true,weightEdited:true}
      ]}
    }}
  }
 };
 const normalizeMachine=s=>String(s||'').trim().toLowerCase();
 const genericMachines=new Set(['default machine','default equipment','bodyweight','bar','dumbbell']);
 const source=sliceRegion('function visibleGyms(){','function gymSwitch(){');
 const controls=new Function('db','normalizeMachine','genericMachines','ALL_BRANCHES',
   "let historyBranchSelection='my';\n"+source+'\nreturn {visibleGyms,editedSetsForGym,hideUnusedPlaceholderGyms};'
 )(db,normalizeMachine,genericMachines,'__all_branches__');
 const draftBefore=JSON.stringify(db.drafts);
 assert.equal(controls.editedSetsForGym('my'),3);
 assert.equal(controls.hideUnusedPlaceholderGyms(),true);
 assert.equal(controls.visibleGyms().length,1);
 assert.equal(db.currentGymId,'courtyard');
 assert.equal(db.equipment.length,2);
 assert.equal(JSON.stringify(db.drafts),draftBefore);
 assert.equal(controls.hideUnusedPlaceholderGyms(),false);
 db.gyms[0].hidden=false;
 db.gyms[0].keepVisible=true;
 assert.equal(controls.hideUnusedPlaceholderGyms(),false);
 assert.equal(controls.visibleGyms().length,2);
});


test('A second account sees used shared machines but never private loads',()=>{
 const {db,engine}=fixture();
 // The second user's personal sessions contain no first-user workouts.
 db.sessions=[];
 db.equipment.find(eq=>eq.id==='yoloMatrix').everLogged=true;
 db.equipment.find(eq=>eq.id==='sunwayMatrix').everLogged=true;
 const local=db.equipment.find(eq=>eq.id==='localMatrix');
 assert.equal(engine.machineDropdownLabel(local),'Matrix Leg Press Machine · Sunway Geo, YOLO');
 assert.deepEqual(engine.machineWeightHistory('leg-press','localMatrix'),[]);
 assert.equal(engine.lastMatchingMachineLog('leg-press','localMatrix'),null);
 db.equipment=db.equipment.filter(eq=>eq.id!=='localMatrix');
 assert.ok(engine.sharedMachineOptions('leg-press','courtyard').some(eq=>eq.id==='yoloMatrix'||eq.id==='sunwayMatrix'));
 assert.match(app,/eq\.everLogged===true\|\|equipmentHasSavedWorkouts\(eq\.id\)/);
});
