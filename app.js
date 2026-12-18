/* Liftbook: local-first iPhone PWA. No network requests or analytics. */
'use strict';

const LEGACY_KEY='liftbook.local.v1';
const ACCOUNT_KEY_PREFIX='liftbook.account.v2.';
let KEY=LEGACY_KEY;
const DAYS = [1, 2, 3];
const ORIGINAL_EXERCISES = [
  // Day 1, from the user's v28 routine
  { id:'bench', day:1, name:'Barbell Bench Press', sets:2, min:4, max:6, rir:'1–2', rest:240, kind:'Barbell' },
  { id:'leg-extension', day:1, name:'Leg Extension', sets:2, min:4, max:6, rir:'0–1', rest:120, kind:'Machine' },
  { id:'incline-smith', day:1, name:'Smith Machine Barbell Incline Chest Press', sets:2, min:4, max:6, rir:'1–2', rest:180, kind:'Machine' },
  { id:'leg-curl', day:1, name:'Leg Curl', sets:2, min:4, max:6, rir:'0–1', rest:120, kind:'Machine' },
  { id:'overhead-triceps', day:1, name:'Dumbbell Overhead Triceps Extension', sets:2, min:8, max:10, rir:'0–1', rest:120, kind:'Dumbbell' },
  { id:'rope-pushdown', day:1, name:'Rope Triceps Pushdown', sets:2, min:8, max:10, rir:'0–1', rest:120, kind:'Cable' },
  { id:'cable-lateral', day:1, name:'Cable Low Lateral Raise', sets:2, min:6, max:8, rir:'0–1', rest:120, kind:'Cable' },
  // Day 2
  { id:'bent-row', day:2, name:'Barbell Bent-Over Row', sets:2, min:4, max:6, rir:'1–2', rest:240, kind:'Barbell' },
  { id:'hanging-raise', day:2, name:'Hanging Leg Raise', sets:2, min:12, max:15, rir:'0–1', rest:90, kind:'Bodyweight' },
  { id:'lat-pulldown', day:2, name:'Cable Lat Pulldown', sets:2, min:4, max:6, rir:'0–1', rest:180, kind:'Cable' },
  { id:'calf-raise', day:2, name:'Calf Raise', sets:2, min:8, max:10, rir:'0–1', rest:90, kind:'Machine' },
  { id:'cable-row', day:2, name:'Cable Row (to Abs)', sets:2, min:4, max:6, rir:'0–1', rest:180, kind:'Cable' },
  { id:'db-curl', day:2, name:'Dumbbell Curl', sets:2, min:8, max:10, rir:'0–1', rest:120, kind:'Dumbbell' },
  { id:'hammer-curl', day:2, name:'Hammer Curl', sets:2, min:8, max:10, rir:'0–1', rest:120, kind:'Dumbbell' },
  { id:'pull-up-optional', day:2, name:'Pull-Ups (30-Rep Challenge)', sets:1, min:0, max:0, rir:'0', rest:0, kind:'Bodyweight', optional:true },
  // Day 3
  { id:'leg-press', day:3, name:'Leg Press', sets:2, min:4, max:6, rir:'0–1', rest:240, kind:'Machine' },
  { id:'ohp', day:3, name:'Barbell Overhead Press', sets:2, min:4, max:6, rir:'1–2', rest:240, kind:'Barbell' },
  { id:'rdl', day:3, name:'Romanian Deadlift', sets:2, min:4, max:6, rir:'1–2', rest:240, kind:'Barbell' },
  { id:'leg-extension', day:3, name:'Leg Extension', sets:2, min:4, max:6, rir:'0–1', rest:120, kind:'Machine' },
  { id:'db-lateral', day:3, name:'Dumbbell Lateral Raise', sets:2, min:6, max:8, rir:'0–1', rest:120, kind:'Dumbbell' },
  { id:'leg-curl', day:3, name:'Leg Curl', sets:2, min:4, max:6, rir:'0–1', rest:120, kind:'Machine' },
  { id:'reverse-pec', day:3, name:'Reverse Pec Deck', sets:2, min:6, max:8, rir:'0–1', rest:120, kind:'Machine' },
  { id:'calf-raise', day:3, name:'Calf Raise', sets:2, min:8, max:10, rir:'0–1', rest:90, kind:'Machine' }
];

const FEMALE_EXERCISES=[
  {id:'machine-chest',day:1,name:'Machine Chest Press',sets:2,min:6,max:8,rir:'3',rest:180,kind:'Machine'},
  {id:'hip-thrust',day:1,name:'Hip Thrust / Glute Bridge Machine',sets:2,min:6,max:8,rir:'3',rest:180,kind:'Machine'},
  {id:'incline-db',day:1,name:'Dumbbell Incline Chest Press',sets:2,min:6,max:8,rir:'3',rest:180,kind:'Dumbbell'},
  {id:'goblet-squat-bench',day:1,name:'Goblet Squat to Bench',sets:2,min:6,max:8,rir:'3',rest:180,kind:'Dumbbell'},
  {id:'overhead-triceps',day:1,name:'Dumbbell Overhead Triceps Extension',sets:2,min:6,max:8,rir:'3',rest:120,kind:'Dumbbell'},
  {id:'pallof-press',day:1,name:'Cable Pallof Press',sets:2,min:6,max:8,rir:'3',rest:90,kind:'Cable',perSide:true},
  {id:'rope-pushdown',day:1,name:'Rope Cable Triceps Pushdown',sets:2,min:6,max:8,rir:'3',rest:120,kind:'Cable'},
  {id:'wide-grip-cable-row',day:2,name:'Wide-Grip Cable Row',sets:2,min:6,max:8,rir:'3',rest:180,kind:'Cable'},
  {id:'calf-raise',day:2,name:'Calf Raise',sets:2,min:6,max:8,rir:'3',rest:90,kind:'Machine'},
  {id:'lat-pulldown',day:2,name:'Cable Lat Pulldown',sets:2,min:6,max:8,rir:'3',rest:180,kind:'Cable'},
  {id:'cable-row',day:2,name:'Cable Row to Abs',sets:2,min:6,max:8,rir:'3',rest:180,kind:'Cable'},
  {id:'db-curl',day:2,name:'Dumbbell Curl',sets:2,min:6,max:8,rir:'3',rest:120,kind:'Dumbbell'},
  {id:'assisted-pull-up',day:2,name:'Assisted Pull-Up',sets:1,min:6,max:8,rir:'3',rest:0,kind:'Machine',optional:true,assisted:true},
  {id:'hammer-curl',day:2,name:'Hammer Curl',sets:2,min:6,max:8,rir:'3',rest:120,kind:'Dumbbell'},
  {id:'leg-press',day:3,name:'Leg Press',sets:2,min:6,max:8,rir:'3',rest:180,kind:'Machine'},
  {id:'db-shoulder-press',day:3,name:'Dumbbell Shoulder Press',sets:2,min:6,max:8,rir:'3',rest:180,kind:'Dumbbell'},
  {id:'rdl',day:3,name:'Romanian Deadlift',sets:2,min:6,max:8,rir:'3',rest:180,kind:'Barbell'},
  {id:'db-lateral',day:3,name:'Dumbbell Lateral Raise',sets:2,min:6,max:8,rir:'3',rest:120,kind:'Dumbbell'},
  {id:'leg-extension',day:3,name:'Leg Extension',sets:2,min:6,max:8,rir:'3',rest:120,kind:'Machine'},
  {id:'reverse-pec',day:3,name:'Reverse Pec Deck',sets:2,min:6,max:8,rir:'3',rest:120,kind:'Machine'},
  {id:'leg-curl',day:3,name:'Leg Curl',sets:2,min:6,max:8,rir:'3',rest:120,kind:'Machine'}
];
// Retired female exercise identities remain available for history and backups.
const LEGACY_FEMALE_EXERCISES=[
  {id:'squat-variation',day:1,name:'Any Squat Variation',sets:2,min:8,max:10,rir:'1–2',rest:180,kind:'Machine'}
];
let EXERCISES=ORIGINAL_EXERCISES;
let UNIQUE_EXERCISES=[...new Map(EXERCISES.map(ex=>[ex.id,ex])).values()];
let activeUserId=null;
let activeRoutine='original';
let previewRoutine='original';
function chooseRoutine(name){
  activeRoutine=name==='female'?'female':'original';
  EXERCISES=activeRoutine==='female'?FEMALE_EXERCISES:ORIGINAL_EXERCISES;
  UNIQUE_EXERCISES=[...new Map(EXERCISES.map(ex=>[ex.id,ex])).values()];
  previewRoutine=activeRoutine;
}

const $ = (selector) => document.querySelector(selector);
const uid = () => (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const today = () => {const d = new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
const prettyDate = (s) => {const d = new Date(`${s}T12:00:00`);return Number.isNaN(+d)?s:d.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});};
const fromKg = (v, unit=db.settings.unit) => v == null ? '' : (unit === 'lb' ? +(v*2.2046226218).toFixed(2) : +(+v).toFixed(2)).toString();
const toKg = (v, unit=db.settings.unit) => v === '' || v == null || !Number.isFinite(+v) ? null : +(unit === 'lb' ? +v/2.2046226218 : +v).toFixed(6);
const fmtKg = (v, unit=db.settings.unit) => v == null ? 'BW' : `${fromKg(v,unit)} ${unit}`;
const equipmentUnit = (eq) => eq?.unit === 'lb' ? 'lb' : eq?.unit === 'kg' ? 'kg' : db.settings.unit;
const displayWeight = (weightKg,eq) => fmtKg(weightKg,equipmentUnit(eq));
const inputWeight = (value,storedUnit,targetUnit) => value === '' || value == null ? '' : Number(fromKg(toKg(value,storedUnit),targetUnit)).toFixed(2);
const convertPreview = (value,unit) => {
  if(value === '' || value == null || !Number.isFinite(+value) || +value < 0) return unit === 'lb' ? '→ kg' : '→ lb';
  const kg=toKg(value,unit);
  return unit === 'lb' ? `${+(kg).toFixed(2)} kg` : `${+(kg*2.2046226218).toFixed(2)} lb`;
};
const timestr = sec => !sec ? 'Optional' : sec % 60 === 0 ? `${sec/60} min rest` : `${sec} sec rest`;
const getEx = id => UNIQUE_EXERCISES.find(x => x.id === id)
  || ORIGINAL_EXERCISES.find(x=>x.id===id)
  || FEMALE_EXERCISES.find(x=>x.id===id)
  || LEGACY_FEMALE_EXERCISES.find(x=>x.id===id);
function initialDB(){
  const gymId=uid();
  return {schema:1, gyms:[{id:gymId,name:'My Gym'}], currentGymId:gymId, equipment:[],sessions:[],drafts:{},settings:{unit:'kg'},day:1};
}
const STANDARD_EQUIPMENT_NAMES={Barbell:'Bar',Dumbbell:'Dumbbell'};
const oldStandardNames=new Set(['bar / rack','dumbbell rack','bar / dumbbell']);
function standardNameForExercise(exId){
  return STANDARD_EQUIPMENT_NAMES[getEx(exId)?.kind]||null;
}
function standardizedEquipmentName(name,exId){
  const normalized=String(name||'').trim().replace(/\s+/g,' ').toLowerCase();
  return oldStandardNames.has(normalized) ? standardNameForExercise(exId)||name : name;
}
function normalizeStandardEquipmentNames(){
  let changed=false;
  for(const equipment of db.equipment){
    if(!standardNameForExercise(equipment.exerciseId))continue;
    const standard=standardizedEquipmentName(equipment.name,equipment.exerciseId);
    if(standard!==equipment.name){equipment.name=standard;changed=true;}
  }
  return changed;
}
function loadDB(){
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY));
    if(parsed && parsed.schema===1 && Array.isArray(parsed.gyms) && parsed.gyms.length && Array.isArray(parsed.sessions) && Array.isArray(parsed.equipment)) {
      parsed.settings = parsed.settings || {unit:'kg'};
      parsed.settings.unit = parsed.settings.unit === 'lb' ? 'lb' : 'kg';
      for(const equipment of parsed.equipment){
        if(equipment.unit !== 'kg' && equipment.unit !== 'lb') equipment.unit=parsed.settings.unit;
        const ex=getEx(equipment.exerciseId);
        if(ex && ['Barbell','Dumbbell'].includes(ex.kind))equipment.name=standardizedEquipmentName(equipment.name,equipment.exerciseId);
      }
      parsed.drafts = parsed.drafts && typeof parsed.drafts==='object' ? parsed.drafts : {};
      parsed.day = DAYS.includes(parsed.day) ? parsed.day : 1;
      if(!parsed.gyms.some(g=>g.id===parsed.currentGymId)) parsed.currentGymId = parsed.gyms[0].id;
      return parsed;
    }
  } catch(e) { console.warn('Could not load data',e); }
  return initialDB();
}
let db=loadDB();

function activateAccount(id,isOwner){
  if(!id)return;
  const next=ACCOUNT_KEY_PREFIX+id;
  if(activeUserId===id&&KEY===next)return;
  // Preserve the original local data under its old key forever.
  if(isOwner&&!localStorage.getItem(next)&&localStorage.getItem(LEGACY_KEY))
    localStorage.setItem(next,localStorage.getItem(LEGACY_KEY));
  KEY=next;
  activeUserId=id;
  db=loadDB();
  chooseRoutine(isOwner?'original':(db.settings?.routine||'female'));
  db.settings.routine=activeRoutine;
  allBranches=false;
  historyBranchSelection=ALL_BRANCHES;
  expandedHistorySessions.clear();
  expandedWorkoutHistory.clear();
  workoutSearch='';
  machineSearch='';
}
function lockPersonalRecords(){
  activeUserId=null;
  KEY=ACCOUNT_KEY_PREFIX+'signed-out';
  db=initialDB();
  chooseRoutine('original');
  allBranches=false;
  historyBranchSelection=ALL_BRANCHES;
  previewRoutine='original';
}
function applySharedCatalog(rows){
  const gyms=rows.filter(r=>r.record_type==='gym'&&!r.payload?._deleted).map(r=>r.payload);
  const equipment=rows.filter(r=>r.record_type==='equipment'&&!r.payload?._deleted).map(r=>r.payload);
  if(!gyms.length)throw Error('Shared gym catalog contains no branches.');
  const changed=JSON.stringify(db.gyms)!==JSON.stringify(gyms)
    ||JSON.stringify(db.equipment)!==JSON.stringify(equipment);
  db.gyms=gyms;
  db.equipment=equipment;
  if(!db.gyms.some(g=>g.id===db.currentGymId&&!g.hidden))
    db.currentGymId=db.gyms.find(g=>!g.hidden)?.id||db.gyms[0].id;
  if(changed)saveDB();
  return changed;
}

let tab='workout';
let toastTimeout;
let machineSearch='';
let workoutSearch='';
let allBranches=false;
const ALL_BRANCHES='__all_branches__';
let historyBranchSelection=ALL_BRANCHES;
const HISTORY_OPEN_KEY='liftbook.history.open.v1';
function loadExpandedHistory(){
  try{
    const ids=JSON.parse(localStorage.getItem(HISTORY_OPEN_KEY)||'[]');
    return new Set(Array.isArray(ids)?ids.filter(id=>typeof id==='string'):[]);
  }catch(error){return new Set();}
}
const expandedHistorySessions=loadExpandedHistory();
function saveExpandedHistory(){
  try{localStorage.setItem(HISTORY_OPEN_KEY,JSON.stringify([...expandedHistorySessions]));}
  catch(error){console.warn('Could not save History view state',error);}
}
const WORKOUT_HISTORY_OPEN_KEY='liftbook.workout.history.open.v1';
function loadExpandedWorkoutHistory(){
  try{
    const ids=JSON.parse(localStorage.getItem(WORKOUT_HISTORY_OPEN_KEY)||'[]');
    return new Set(Array.isArray(ids)?ids.filter(id=>typeof id==='string'&&getEx(id)):[]);
  }catch(error){return new Set();}
}
const expandedWorkoutHistory=loadExpandedWorkoutHistory();
function saveExpandedWorkoutHistory(){
  try{localStorage.setItem(WORKOUT_HISTORY_OPEN_KEY,JSON.stringify([...expandedWorkoutHistory]));}
  catch(error){console.warn('Could not save Workout history view state',error);}
}
let workoutDate=today();
let workoutDateCustomized=false;
function validWorkoutDate(date) {
 const parts=/^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
 if(!parts||date>today())return false;
 const actual=new Date(Number(parts[1]),Number(parts[2])-1,Number(parts[3]));
 return actual.getFullYear()===Number(parts[1])&&actual.getMonth()+1===Number(parts[2])&&actual.getDate()===Number(parts[3]);
}
const compareSessions=(a,b)=>String(a.date||'').localeCompare(String(b.date||'')) || String(a.createdAt||'').localeCompare(String(b.createdAt||''));
const newerLog=(a,b)=>a.sessionDate===b.sessionDate?a.sessionCreatedAt>b.sessionCreatedAt:a.sessionDate>b.sessionDate;
function saveDB(){try{localStorage.setItem(KEY,JSON.stringify(db));window.dispatchEvent(new Event('liftbook:data-saved'));return true;}catch(err){console.error(err);toast('Storage unavailable. Export a backup.');return false;}}
function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>el.classList.remove('show'),3000);}
// Hide auto-created placeholder branches without deleting their drafts.
// The hidden branch can be restored through More > Preserved branches.
function visibleGyms(){return db.gyms.filter(g=>!g.hidden);}
function editedSetsForGym(gymId){
  return Object.entries(db.drafts).filter(([key])=>key.startsWith(gymId+'|'))
    .reduce((count,[,draft])=>count+Object.values(draft.entries||{}).reduce((sub,entry)=>
      sub+(entry.sets||[]).filter(set=>
        set.changedByUser===true||set.acknowledged===true||set.weightEdited===true
        ||set.repsEdited===true||set.done===true
      ).length,0),0);
}
function unusedPlaceholderGym(gym){
  return gym.name.trim().toLowerCase()==='my gym'
    && !gym.keepVisible
    && db.gyms.some(other=>other.id!==gym.id&&!other.hidden)
    && !db.sessions.some(session=>session.gymId===gym.id)
    && db.equipment.filter(eq=>eq.gymId===gym.id).every(eq=>
      !eq.notes && !eq.archived && genericMachines.has(normalizeMachine(eq.name))
    );
}
function hideUnusedPlaceholderGyms(){
  let changed=false;
  for(const branch of db.gyms){
    if(!branch.hidden&&unusedPlaceholderGym(branch)){
      branch.hidden=true;
      changed=true;
    }
  }
  if(db.gyms.find(g=>g.id===db.currentGymId)?.hidden){
    const available=visibleGyms()[0];
    if(available){db.currentGymId=available.id;changed=true;}
  }
  if(db.gyms.find(g=>g.id===historyBranchSelection)?.hidden){
    historyBranchSelection=ALL_BRANCHES;
  }
  return changed;
}
function gym(){return db.gyms.find(g=>g.id===db.currentGymId&&!g.hidden)||visibleGyms()[0]||db.gyms[0];}
function gymSwitch(){const selection=tab==='history'?historyBranchSelection:allBranches?ALL_BRANCHES:db.currentGymId;return `<div class="branch-switch"><svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6M8 9h1m6 0h1"/></svg><select id="gymSelect" aria-label="Current gym branch"><option value="${ALL_BRANCHES}" ${selection===ALL_BRANCHES?'selected':''}>All branches</option>${visibleGyms().slice().sort((a,b)=>a.name.localeCompare(b.name)).map(g=>`<option value="${esc(g.id)}" ${selection===g.id?'selected':''}>${esc(g.name)}</option>`).join('')}</select><button class="btn small add" data-action="addGym" aria-label="Add gym branch">+ Branch</button></div>`;}
function getEquipList(exId,gymId=db.currentGymId){return db.equipment.filter(x=>x.exerciseId===exId && x.gymId===gymId && !x.archived);}
function ensureEquip(ex){let items=getEquipList(ex.id);if(!items.length){const x={id:uid(),gymId:db.currentGymId,exerciseId:ex.id,name:ex.kind==='Bodyweight'?'Bodyweight':standardNameForExercise(ex.id)||'Default machine',unit:db.settings.unit,notes:'',archived:false};db.equipment.push(x);saveDB();items=[x];}return items;}
function lastLog(exId,equipId){let winner=null,winnerSession=null;for(const s of db.sessions){const log=s.logs.find(x=>x.exId===exId && x.equipId===equipId);if(log&&(!winnerSession||compareSessions(s,winnerSession)>0)){winner={...log,sessionDate:s.date,sessionDay:s.day,sessionCreatedAt:s.createdAt};winnerSession=s;}}return winner;}
const normalizeMachine = name => String(name||'').trim().replace(/\s+/g,' ').toLowerCase();
const genericMachines = new Set(['default machine','default equipment','bar / rack','dumbbell rack','bar / dumbbell','bar','dumbbell','bodyweight']);
const sameStandardEquipment=(name,exId)=>{
  const expected=standardNameForExercise(exId);
  if(!expected)return false;
  const normalized=normalizeMachine(name);
  return normalized===normalizeMachine(expected)||oldStandardNames.has(normalized);
};
function branchesUsingNamedMachine(exId,name){
  const normalized=normalizeMachine(name);
  if(!normalized||genericMachines.has(normalized))return [];
  const related=db.equipment.filter(eq=>
    eq.exerciseId===exId&&normalizeMachine(eq.name)===normalized
  );
  // Branch badges reflect workouts actually saved, not profile creation.
  const ids=new Set(related.filter(eq=>eq.everLogged===true).map(eq=>eq.gymId));
  const relatedIds=new Set(related.map(eq=>eq.id));
  for(const session of db.sessions){
    if(session.logs?.some(log=>log.exId===exId&&relatedIds.has(log.equipId)))
      ids.add(session.gymId);
  }
  return db.gyms.filter(gym=>ids.has(gym.id))
    .map(gym=>gym.name).sort((a,b)=>a.localeCompare(b));
}
function machineDropdownLabel(equipment){
  const branches=branchesUsingNamedMachine(equipment.exerciseId,equipment.name);
  // List all saved matching branches, even when only one exists.
  // Flat dropdowns deduplicate local/shared profiles by machine name.
  return equipment.name+(branches.length?' · '+branches.join(', '):'');
}
const MACHINE_SUGGESTIONS={
  'incline-smith':['Smith Machine'],
  'leg-curl':['Matrix Leg Curl Machine','Matrix Seated Leg Curl Machine','Matrix Prone Leg Curl Machine','Matrix Versa Seated Leg Curl','Technogym Seated Leg Curl Machine','Technogym Prone Leg Curl Machine','Life Fitness Seated Leg Curl Machine','Hammer Strength Leg Curl Machine'],
  'leg-press':['Matrix Leg Press Machine','Matrix Seated Leg Press Machine','Technogym Leg Press Machine','Life Fitness Leg Press Machine','45 Degree Leg Press Machine'],
  'calf-raise':['Matrix Leg Press Machine','Matrix Calf Raise Machine','Seated Calf Raise Machine','Standing Calf Raise Machine','Technogym Calf Raise Machine'],
  'leg-extension':['Matrix Leg Extension Machine','Technogym Leg Extension Machine','Life Fitness Leg Extension Machine'],
  'reverse-pec':['Matrix Rear Delt Machine','Matrix Reverse Pec Deck','Technogym Reverse Pec Deck'],
  'lat-pulldown':['Matrix Lat Pulldown Machine','Technogym Lat Pulldown Machine','Life Fitness Lat Pulldown Machine'],
  'cable-row':['Matrix Seated Cable Row','Technogym Seated Cable Row','Life Fitness Seated Row'],
  'rope-pushdown':['Matrix Cable Station','Technogym Cable Station','Life Fitness Cable Station'],
  'cable-lateral':['Matrix Cable Station','Technogym Cable Station','Life Fitness Cable Station'],
  'pallof-press':['Matrix Cable Station','Technogym Cable Station','Life Fitness Cable Station'],
  'wide-grip-cable-row':['Matrix Seated Cable Row','Technogym Seated Cable Row','Life Fitness Seated Row'],
  'assisted-pull-up':['Assisted Pull-Up Machine','Matrix Assisted Chin/Dip','Technogym Assisted Pull-Up']
};
const COMPATIBLE_STATIONS={'leg-press':['calf-raise'],'calf-raise':['leg-press']};
function machineNameSuggestions(exId,gymId=db.currentGymId){
  const compatible=COMPATIBLE_STATIONS[exId]||[];
  const existing=db.equipment.filter(eq=>
    !eq.archived && (eq.exerciseId===exId
      || (eq.gymId===gymId&&compatible.includes(eq.exerciseId)))
  ).map(eq=>eq.name).filter(name=>!genericMachines.has(normalizeMachine(name)));
  const used=new Set();
  return [...existing,...(MACHINE_SUGGESTIONS[exId]||[])].filter(name=>{
    const normalized=normalizeMachine(name);
    if(!normalized||used.has(normalized))return false;
    used.add(normalized);return true;
  });
}
function machineSuggestionOptions(exId,gymId=db.currentGymId){
  return machineNameSuggestions(exId,gymId).map(name=>`<option value="${esc(name)}">${esc(name)}</option>`).join('');
}
function relatedMachineOptions(exId,gymId=db.currentGymId){
  const compatible=COMPATIBLE_STATIONS[exId]||[];
  if(!compatible.length)return [];
  const used=new Set(getEquipList(exId,gymId).map(eq=>normalizeMachine(eq.name)));
  return db.equipment.filter(eq=>
    eq.gymId===gymId && compatible.includes(eq.exerciseId) && !eq.archived
    && !genericMachines.has(normalizeMachine(eq.name))
  ).filter(eq=>{
    const name=normalizeMachine(eq.name);
    if(used.has(name))return false;
    used.add(name);
    return true;
  });
}
function sharedMachineOptions(exId,gymId=db.currentGymId){
  const seen=new Set(getEquipList(exId,gymId).map(eq=>normalizeMachine(eq.name)));
  const loggedEquipment=new Set();
  for(const session of db.sessions){
    for(const log of session.logs||[]){
      const eq=db.equipment.find(item=>item.id===log.equipId);
      if(log.exId===exId&&eq?.gymId===session.gymId)loggedEquipment.add(eq.id);
    }
  }
  const candidates=db.equipment.filter(eq=>
    eq.exerciseId===exId && eq.gymId!==gymId && !eq.archived
    && (loggedEquipment.has(eq.id)||eq.everLogged===true)
    && !genericMachines.has(normalizeMachine(eq.name))
  ).sort((a,b)=>a.name.localeCompare(b.name));
  return candidates.filter(eq=>{
    const name=normalizeMachine(eq.name);
    if(seen.has(name))return false;
    seen.add(name);
    return true;
  });
}
function sameMachineForExercise(exId,selected,candidate){
  if(!selected||!candidate||selected.exerciseId!==exId||candidate.exerciseId!==exId)return false;
  if(candidate.id===selected.id)return true;
  const name=normalizeMachine(selected.name);
  const candidateName=normalizeMachine(candidate.name);
  if(!name)return false;
  const defaultMachine=name==='default machine'||name==='default equipment';
  const standard=sameStandardEquipment(name,exId);
  if(genericMachines.has(name)&&!defaultMachine&&!standard)return false;
  if(defaultMachine&&candidate.gymId!==selected.gymId)return false;
  return standard?sameStandardEquipment(candidateName,exId):candidateName===name;
}
function machineWeightHistory(exId,equipId){
  const selected=db.equipment.find(eq=>eq.id===equipId&&eq.exerciseId===exId);
  if(!selected)return [];
  const matchingIds=new Set(db.equipment.filter(eq=>sameMachineForExercise(exId,selected,eq)).map(eq=>eq.id));
  return db.sessions.flatMap(session=>(session.logs||[]).filter(log=>log.exId===exId&&matchingIds.has(log.equipId))
    .map(log=>{
      const weights=(log.sets||[]).map(set=>set.weightKg).filter(value=>typeof value==='number'&&Number.isFinite(value)&&value>=0);
      return weights.length?{session,log,weightKg:Math.max(...weights)}:null;
    }).filter(Boolean)
  ).sort((a,b)=>compareSessions(b.session,a.session));
}
// Each session is measured against the earlier matching sessions only.
// A later personal record cannot retrospectively recolor an old workout.
function weightProgress(weightKg,earlier){
  if(weightKg==null||!Number.isFinite(weightKg))return {status:'none',kind:'untracked',weightKg,deltaKg:null,streak:0};
  if(!earlier.length)return {status:'none',kind:'baseline',weightKg,deltaKg:null,streak:1};
  const priorKg=earlier[0].weightKg;
  const deltaKg=weightKg-priorKg;
  const tolerance=0.0001;
  const priorHigh=Math.max(...earlier.map(item=>item.weightKg));
  const priorLow=Math.min(...earlier.map(item=>item.weightKg));
  let streak=1;
  for(const item of earlier){
    if(Math.abs(item.weightKg-weightKg)>tolerance)break;
    streak++;
  }
  if(deltaKg>tolerance){
    return {status:'green',kind:weightKg>priorHigh+tolerance?'new-high':'increase',weightKg,deltaKg,streak:1};
  }
  if(deltaKg< -tolerance){
    return {status:'red',kind:weightKg<priorLow-tolerance?'new-low':'decrease',weightKg,deltaKg,streak:1};
  }
  return {status:'yellow',kind:streak>=3?'plateau':'unchanged',weightKg,deltaKg:0,streak};
}
function weightProgressText(trend,equipment){
  if(!trend||trend.kind==='untracked')return 'No comparable weight';
  if(trend.kind==='baseline')return 'First record';
  const titles={
    'new-high':'New high','increase':'Increase',
    'new-low':'New low','decrease':'Decrease',
    plateau:'Plateau','unchanged':'Unchanged'
  };
  const diff=Math.abs(trend.deltaKg);
  const delta=diff<0.0001?'':(trend.deltaKg>0?'+':'−')+displayWeight(diff,equipment);
  return titles[trend.kind]+(delta?' · '+delta+' vs previous':'')+(trend.kind==='plateau'?' · '+trend.streak+' sessions':'');
}
function savedLogProgress(session,log){
  const ex=getEx(log.exId);
  if(!ex||fixedZeroWeight(ex)||ex.assisted)return null;
  const history=machineWeightHistory(log.exId,log.equipId);
  const index=history.findIndex(item=>item.session.id===session.id&&item.log.equipId===log.equipId);
  if(index<0)return null;
  return weightProgress(history[index].weightKg,history.slice(index+1));
}
function historyProgressBadge(session,log,equipment){
  const trend=savedLogProgress(session,log);
  if(!trend)return '';
  const weight=displayWeight(trend.weightKg,equipment);
  return '<span class="weight-trend-badge weight-status-'+trend.status+'">'
    +esc(weight+' · '+weightProgressText(trend,equipment))+'</span>';
}
function historyTrendSummary(session){
  const counts={green:0,red:0,yellow:0};
  let highs=0,lows=0,plateaus=0;
  for(const log of session.logs||[]){
    const trend=savedLogProgress(session,log);
    if(!trend)continue;
    if(counts[trend.status]!==undefined)counts[trend.status]++;
    if(trend.kind==='new-high')highs++;
    if(trend.kind==='new-low')lows++;
    if(trend.kind==='plateau')plateaus++;
  }
  if(!counts.green&&!counts.red&&!counts.yellow)return '';
  return '<span class="history-trend-summary">'
    +(counts.green?'<span class="weight-status-green">↑ '+counts.green+'</span>':'')
    +(counts.red?'<span class="weight-status-red">↓ '+counts.red+'</span>':'')
    +(counts.yellow?'<span class="weight-status-yellow">= '+counts.yellow+'</span>':'')
    +(highs?'<span class="history-record-count">New highs: '+highs+'</span>':'')
    +(lows?'<span class="history-record-count">New lows: '+lows+'</span>':'')
    +(plateaus?'<span class="history-record-count">Plateaus: '+plateaus+'</span>':'')
    +'</span>';
}
function bestWeightBefore(history){
  if(!history.length)return null;
  return history.reduce((best,item)=>item.weightKg>best.weightKg?item:best,history[0]);
}
function bestWeightTrend(weightKg,reference){
  if(weightKg==null||!Number.isFinite(weightKg))return {status:'none',kind:'untracked',weightKg,deltaKg:null};
  if(!reference)return {status:'none',kind:'baseline',weightKg,deltaKg:null};
  const deltaKg=weightKg-reference.weightKg;
  if(deltaKg>0.0001)return {status:'green',kind:'new-high',weightKg,deltaKg};
  if(deltaKg< -0.0001)return {status:'red',kind:'below-best',weightKg,deltaKg};
  return {status:'yellow',kind:'matched-best',weightKg,deltaKg:0};
}
function bestWeightTrendText(trend,equipment){
  if(!trend||trend.kind==='untracked')return 'Edit or confirm a set to compare';
  if(trend.kind==='baseline')return 'First recorded weight';
  if(trend.kind==='matched-best')return 'Matched best';
  const difference=displayWeight(Math.abs(trend.deltaKg),equipment);
  return trend.kind==='new-high'?'New high · +'+difference:'Below best · −'+difference;
}
function weightBenchmark(ex,entry,equipment){
  if(fixedZeroWeight(ex))return {history:[],olderKg:null,lastKg:null,currentKg:null,olderDate:'',lastDate:'',lastTrend:null,currentTrend:null,lastStatus:'none',currentStatus:'none',bestBeforeLast:null,bestBeforeCurrent:null,lastBestTrend:null,currentBestTrend:null};
  const history=machineWeightHistory(ex.id,entry.equipId);
  const last=history[0],older=history[1];
  const lastTrend=last?weightProgress(last.weightKg,history.slice(1)):null;
  const bestBeforeLast=bestWeightBefore(history.slice(1));
  const bestBeforeCurrent=bestWeightBefore(history);
  // Suggestions do not qualify as achievements until edited or confirmed.
  const currentWeights=entry.sets.filter(set=>
    set.changedByUser===true||set.weightEdited===true||set.repsEdited===true
      ||set.acknowledged===true||set.done===true||isLoggedSet(set)
  ).map(set=>set.weight===''||set.weight==null?null:toKg(set.weight,equipmentUnit(equipment)))
    .filter(weight=>weight!=null&&Number.isFinite(weight)&&weight>=0);
  const currentKg=currentWeights.length?Math.max(...currentWeights):null;
  const currentTrend=currentKg==null?null:weightProgress(currentKg,history);
  return {
    history,olderKg:older?.weightKg??null,lastKg:last?.weightKg??null,currentKg,
    olderDate:older?.session.date||'',lastDate:last?.session.date||'',
    lastTrend,currentTrend,lastStatus:lastTrend?.status||'none',currentStatus:currentTrend?.status||'none',
    bestBeforeLast,bestBeforeCurrent,
    lastBestTrend:last?bestWeightTrend(last.weightKg,bestBeforeLast):null,
    currentBestTrend:currentKg==null?null:bestWeightTrend(currentKg,bestBeforeCurrent)
  };
}
function weightComparisonCard(title,weightKg,referenceKg,date,referenceDate,trend,equipment,live,mode='session'){
  const status=trend?.status||'none';
  const value=weightKg==null?'—':displayWeight(weightKg,equipment);
  const previous=referenceKg==null?'No earlier saved weight':displayWeight(referenceKg,equipment);
  const previousDate=referenceDate?prettyDate(referenceDate):'';
  const label=weightKg==null
    ?(live?'Edit or confirm a set to compare':'No saved session yet')
    :(mode==='best'?bestWeightTrendText(trend,equipment):weightProgressText(trend,equipment));
  const referenceLabel=mode==='best'?'Previous best':live?'Last workout':'Last-last';
  return '<section class="weight-comparison-card weight-status-'+status+'">'
    +'<div class="weight-comparison-title">'+esc(title)
    +'<span class="'+(live?'weight-live-label':'weight-saved-label')+'">'+(live?'LIVE':'SAVED')+'</span></div>'
    +'<div class="weight-comparison-main"><strong class="weight-comparison-value">'+esc(value)+'</strong>'
    +'<span class="weight-comparison-date">'+esc(date?prettyDate(date):(live?'Unsaved workout':'No date'))+'</span></div>'
    +'<div class="weight-comparison-reference">'+esc(referenceLabel)+': <strong>'+esc(previous)+'</strong>'
    +(previousDate?' · '+esc(previousDate):'')+'</div>'
    +'<div class="weight-comparison-result">'+esc(label)+(live&&weightKg!=null?' · Not saved':'')+'</div>'
    +'</section>';
}
function weightBenchmarkContents(benchmark,equipment){
  return '<div class="weight-comparison-grid">'
    +weightComparisonCard('Last vs last-last',benchmark.lastKg,benchmark.olderKg,benchmark.lastDate,benchmark.olderDate,benchmark.lastTrend,equipment,false)
    +weightComparisonCard('Current vs last',benchmark.currentKg,benchmark.lastKg,'',benchmark.lastDate,benchmark.currentTrend,equipment,true)
    +weightComparisonCard('Last vs best',benchmark.lastKg,benchmark.bestBeforeLast?.weightKg??null,benchmark.lastDate,benchmark.bestBeforeLast?.session.date||'',benchmark.lastBestTrend,equipment,false,'best')
    +weightComparisonCard('Current vs best',benchmark.currentKg,benchmark.bestBeforeCurrent?.weightKg??null,'',benchmark.bestBeforeCurrent?.session.date||'',benchmark.currentBestTrend,equipment,true,'best')
    +'</div>';
}
function weightBenchmarkMarkup(ex,entry,equipment){
  if(fixedZeroWeight(ex)||ex.assisted)return '';
  const benchmark=weightBenchmark(ex,entry,equipment);
  return '<div class="weight-benchmark" data-weight-benchmark="'+esc(ex.id)+'" aria-live="polite">'
    +weightBenchmarkContents(benchmark,equipment)+'</div>';
}
function lastMatchingMachineLog(exId,equipId){
  const selected=db.equipment.find(e=>e.id===equipId && e.exerciseId===exId);
  if(!selected)return null;
  const own=lastLog(exId,equipId);
  let best=own ? {...own,isMatch:false,source:selected} : null;
  const name=normalizeMachine(selected.name);
  if(!name)return best;
  const defaultMachine=name==='default machine'||name==='default equipment';
  const standard=sameStandardEquipment(name,exId);
  // Default machines share history only within their own gym and exercise.
  // Named machines share history only when the entire machine name matches.
  // Keep existing Bar/Dumbbell matching behavior for standard equipment.
  if(genericMachines.has(name)&&!defaultMachine&&!standard)return best;
  for(const candidate of db.equipment){
    if(candidate.id===equipId||!sameMachineForExercise(exId,selected,candidate))continue;
    const previous=lastLog(exId,candidate.id);
    if(previous&&(!best||newerLog(previous,best))){
      best={...previous,isMatch:true,source:candidate,sourceGym:db.gyms.find(g=>g.id===candidate.gymId)?.name||'Other branch'};
    }
  }
  return best;
}
function fillEmptyNamedMachineDrafts(equipment){
  const match=lastMatchingMachineLog(equipment.exerciseId,equipment.id);
  if(!match?.sets?.length||match.sets[0].weightKg==null)return;
  const value=fromKg(match.sets[0].weightKg,equipmentUnit(equipment));
  for(const draft of Object.values(db.drafts)){
    const entry=draft.entries?.[equipment.exerciseId];
    if(entry?.equipId!==equipment.id||!entry.sets?.length)continue;
    const first=entry.sets[0];
    if(first.weightEdited===true||first.repsEdited===true||first.done===true)continue;
    first.weight=value;
    first.baselineWeight=value;
    for(const set of entry.sets.slice(1)){
      if(set.weightAuto!==false&&set.weightEdited!==true&&set.repsEdited!==true&&set.done!==true){
        set.weight=value;
        set.baselineWeight=value;
        set.weightAuto=true;
      }
    }
  }
}
function draftKey(){return db.currentGymId + '|' + db.day;}
function getDraft(){const key=draftKey();if(!db.drafts[key]) db.drafts[key]={createdAt:new Date().toISOString(),entries:{}};return db.drafts[key];}
const FIXED_ZERO_WEIGHT_EXERCISES=new Set(['pull-up-optional','hanging-raise']);
function fixedZeroWeight(ex){return FIXED_ZERO_WEIGHT_EXERCISES.has(ex?.id);}
function preparedSets(ex,equipId){
  const previous=lastMatchingMachineLog(ex.id,equipId);
  const unit=equipmentUnit(db.equipment.find(eq=>eq.id===equipId));
  const firstWeight=fixedZeroWeight(ex)?'0':previous?.sets?.[0]?.weightKg==null?'':fromKg(previous.sets[0].weightKg,unit);
  return Array.from({length:ex.sets},(_,i)=>({
    weight:firstWeight,
    reps:ex.optional?'':String(ex.max),
    repsInitialized:true,
    baselineWeight:firstWeight,
    baselineReps:ex.optional?'':String(ex.max),
    acknowledged:false,
    changedByUser:false,
    done:false,
    weightAuto:i>0
  }));
}
function sameDraftValue(a,b){
  if(a===''||a==null)return b===''||b==null;
  if(b===''||b==null)return false;
  return Number.isFinite(Number(a))&&Number.isFinite(Number(b))
    ? Math.abs(Number(a)-Number(b))<0.00001 : String(a)===String(b);
}
function isLoggedSet(set){
  if(!set || set.reps==='' || !Number.isInteger(+set.reps) || +set.reps<=0)return false;
  return set.acknowledged===true || (set.changedByUser===true
    && (!sameDraftValue(set.weight,set.baselineWeight)
    || !sameDraftValue(set.reps,set.baselineReps)));
}
function isValidReps(value){
  return value==='' || (Number.isInteger(+value)&&+value>=0&&+value<=99);
}
function getDraftEntry(ex){const d=getDraft();const equipments=ensureEquip(ex);let entry=d.entries[ex.id];
const preferred=equipments.find(eq=>!genericMachines.has(normalizeMachine(eq.name)))||equipments.find(eq=>sameStandardEquipment(eq.name,ex.id))||equipments[0];
if(!entry || !equipments.some(x=>x.id===entry.equipId)) {
  entry={equipId:preferred.id,sets:preparedSets(ex,preferred.id)};d.entries[ex.id]=entry;saveDB();
}
// Keep the selected Default machine instead of silently switching profiles.
let changed=false;
const suggested=preparedSets(ex,entry.equipId);
for(let i=0;i<entry.sets.length;i++){
  const set=entry.sets[i];
  if(set.repsInitialized!==true){
    if(!ex.optional && (set.reps===''||set.reps==null)){
      set.reps=String(ex.max);
      set.done=false;
    }
    set.repsInitialized=true;
    changed=true;
  }
  if(set.acknowledged===undefined && set.changedByUser===undefined){
    set.baselineWeight=set.weight??'';
    set.baselineReps=set.reps??'';
    set.acknowledged=false;
    set.changedByUser=false;
    changed=true;
  }
  if(set.baselineWeight===undefined){
    set.baselineWeight=set.weightEdited===true
      ? (suggested[i]?.weight??'')
      : (set.weight??suggested[i]?.weight??'');
    changed=true;
  }
  if(set.baselineReps===undefined){
    set.baselineReps=ex.optional?'':String(ex.max);
    changed=true;
  }
  // Adopt the latest matching machine's weight only for untouched suggestions.
  // Never auto-confirm a set or overwrite manually entered workout values.
  if(!fixedZeroWeight(ex)
    && set.weightEdited!==true && set.repsEdited!==true
    && set.changedByUser!==true && set.acknowledged!==true && set.done!==true
    && sameDraftValue(set.weight,set.baselineWeight)
    && !sameDraftValue(set.weight,suggested[i].weight)){
    set.weight=suggested[i].weight;
    set.baselineWeight=suggested[i].weight;
    changed=true;
  }
  if(ex.rir==='3' && !ex.optional
    && set.weightEdited!==true && set.repsEdited!==true
    && set.changedByUser!==true && set.acknowledged!==true && set.done!==true
    && sameDraftValue(set.reps,set.baselineReps) && !sameDraftValue(set.reps,suggested[i].reps)){
    set.reps=suggested[i].reps;
    set.baselineReps=suggested[i].reps;
    changed=true;
  }
  if(fixedZeroWeight(ex) && (!sameDraftValue(set.weight,'0') || !sameDraftValue(set.baselineWeight,'0'))){
    set.weight='0';
    set.baselineWeight='0';
    set.weightEdited=false;
    changed=true;
  }
}
if(changed)saveDB();
if(sameStandardEquipment(equipments.find(eq=>eq.id===entry.equipId)?.name,ex.id)){
  const first=entry.sets?.[0];
  if(first && (first.weight===''||first.weight==null) && first.weightEdited!==true && first.repsEdited!==true && first.done!==true){
    fillEmptyNamedMachineDrafts(equipments.find(eq=>eq.id===entry.equipId));
  }
}
return entry;
}
function getSetCount(){return EXERCISES.filter(e=>!e.optional).reduce((n,ex)=>n+ex.sets,0);}
function completedInDraft(){if(allBranches)return 0;const draft=getDraft();return EXERCISES.filter(ex=>ex.day===db.day && !ex.optional).reduce((n,ex)=>n+(draft.entries[ex.id]?.sets||[]).filter(isLoggedSet).length,0);}
function hasChangedSets(){
  if(allBranches)return false;
  const draft=db.drafts[draftKey()];
  return EXERCISES.some(ex=>ex.day===db.day && draft?.entries?.[ex.id]?.sets?.some(isLoggedSet));
}
function exerciseHistory(exId){
  const entries=[];
  for(const session of db.sessions){
    for(const log of session.logs||[]){
      if(log.exId!==exId)continue;
      const equipment=db.equipment.find(item=>item.id===log.equipId);
      const branch=db.gyms.find(item=>item.id===session.gymId);
      entries.push({session,log,equipment,branch});
    }
  }
  entries.sort((a,b)=>compareSessions(b.session,a.session));
  return entries;
}
function exerciseHistoryMarkup(exId){
  const history=exerciseHistory(exId);
  return `<details class="other-branches exercise-history" data-ex-history="${esc(exId)}" ${expandedWorkoutHistory.has(exId)?'open':''}><summary>History</summary>
    ${!history.length?'<div class="exercise-history-empty">No saved workouts for this exercise yet.</div>':''}
    ${history.map(({session,log,equipment,branch})=>`<div class="exercise-history-row">
      <strong>${esc(branch?.name||'Unknown gym')} · ${esc(prettyDate(session.date))} · Day ${session.day}</strong>
      <span class="exercise-history-machine">${esc(equipment?.name||'Equipment')}</span>${historyProgressBadge(session,log,equipment)}
      <div class="exercise-history-sets">${log.sets.map((set,i)=>`Set ${i+1}: ${esc(displayWeight(set.weightKg,equipment))} × ${set.reps} reps`).join(' · ')}</div>
    </div>`).join('')}
  </details>`;
}
function workoutWeightControl(ex,set,index,unit,targetUnit){
  const fixed=fixedZeroWeight(ex);
  return `<div class="weight-stepper reps-stepper ${fixed?'fixed-weight':''}"><input type="number" inputmode="decimal" min="0" step="0.25" aria-label="${esc(ex.name)} set ${index+1} ${targetUnit==='kg'?'kilograms':'pounds'}" placeholder="${targetUnit}" data-set-input="weight" data-unit="${targetUnit}" data-exid="${esc(ex.id)}" data-i="${index}" value="${fixed?'0.00':esc(inputWeight(set.weight,unit,targetUnit))}" ${fixed?'readonly title="Bodyweight: always 0.00"':''}>${fixed?'':`<div class="weight-arrows reps-arrows"><button type="button" data-action="stepWeight" data-unit="${targetUnit}" data-dir="1" data-exid="${esc(ex.id)}" data-i="${index}" aria-label="Increase ${esc(ex.name)} set ${index+1} ${targetUnit} by 0.25">▲</button><button type="button" data-action="stepWeight" data-unit="${targetUnit}" data-dir="-1" data-exid="${esc(ex.id)}" data-i="${index}" aria-label="Decrease ${esc(ex.name)} set ${index+1} ${targetUnit} by 0.25">▼</button></div>`}</div>`;
}
function exerciseCard(ex,idx){
  const entry=getDraftEntry(ex);
  const machines=getEquipList(ex.id);
  const equipment=db.equipment.find(m=>m.id===entry.equipId);
  const unit=equipmentUnit(equipment);
  const prev=lastMatchingMachineLog(ex.id,entry.equipId);
  const prevFirst=prev?.sets?.[0];
  const ready=!ex.optional && prevFirst && ex.max>0 && (ex.rir==='3'
    ? prev.sets.length>=ex.sets&&prev.sets.slice(0,ex.sets).every(set=>set.reps>=ex.max)
    : prevFirst.reps>=ex.max);
  const readySets=entry.sets.filter(isLoggedSet).length;
  const machineInfo=prev ? `${prev.isMatch?'Matching '+prev.sourceGym+' machine':'Last on this machine'} · Day ${prev.sessionDay} · ${prettyDate(prev.sessionDate)} · ${prev.sets.map(set=>set.reps?`${displayWeight(set.weightKg,equipment)} × ${set.reps}`:'').filter(Boolean).join(' / ')}` : 'No history for this gym / machine yet';
  const allHistory=exerciseHistoryMarkup(ex.id);
  const shared=sharedMachineOptions(ex.id);
  const related=relatedMachineOptions(ex.id);
  // Show one ungrouped list. A name is selectable once, regardless of origin.
  const usedNames=new Set();
  const ownOptions=machines.map(m=>{
    usedNames.add(normalizeMachine(m.name));
    return `<option value="${esc(m.id)}" ${m.id===entry.equipId?'selected':''}>${esc(machineDropdownLabel(m))}</option>`;
  });
  const extraOptions=[...related.map(eq=>({eq,prefix:'related:'})),...shared.map(eq=>({eq,prefix:'shared:'}))]
    .filter(({eq})=>{
      const normalized=normalizeMachine(eq.name);
      if(usedNames.has(normalized))return false;
      usedNames.add(normalized);
      return true;
    })
    .sort((a,b)=>a.eq.name.localeCompare(b.eq.name))
    .map(({eq,prefix})=>
      `<option value="${prefix+esc(eq.id)}">${esc(prefix==='shared:'?machineDropdownLabel(eq):eq.name)}</option>`
    );
  const options=ownOptions.concat(extraOptions).join('');
  return `<article class="exercise-card" data-ex-card="${esc(ex.id)}">
    <div class="ex-title-row"><span class="ex-num">${ex.optional?'+':String(idx+1).padStart(2,'0')}</span><div class="grow"><div class="exercise-title">${esc(ex.name)}</div><div class="exercise-meta">${ex.optional?(ex.assisted?'1 OPTIONAL SET · 6–8 REPS':'1 OPTIONAL SET · MAX CLEAN REPS'):`${ex.sets} SETS · ${ex.min}–${ex.max} REPS${ex.perSide?' PER SIDE':''}`} · ${ex.rir} RIR · ${timestr(ex.rest)}</div></div></div>
    ${ex.perSide?'<p class="note">Each set includes both sides. Enter reps per side, using the same load. Rest after both sides.</p>':''}
    ${ex.assisted?'<p class="note">Enter assistance weight, not bodyweight lifted. Use enough assistance for 6–8 controlled reps.</p>':''}
    ${ex.id==='db-shoulder-press'?'<p class="note">Use a bench with back support. Press with controlled technique.</p>':''}
    <div class="ex-fields"><div><label for="equipment-${esc(ex.id)}" class="label">${ex.kind==='Machine'||ex.kind==='Cable'?'Machine / station':'Equipment'}</label><select class="equip-select" data-equip="${esc(ex.id)}" id="equipment-${esc(ex.id)}">${options}</select></div><div class="workout-machine-actions"><button type="button" class="btn small" data-action="manageWorkoutMachine" data-exid="${esc(ex.id)}">Edit</button><button type="button" class="btn small" data-action="addMachine" data-exid="${esc(ex.id)}">+ New</button></div></div>
    <div class="machine-caption"><strong>${esc(machineInfo)}</strong></div>${equipment?.notes?`<div class="machine-notes">${esc(equipment.notes)}</div>`:""}${weightBenchmarkMarkup(ex,entry,equipment)}${allHistory}
    <div class="set-table"><div class="set-head"><span>Set</span><span>kg</span><span>${ex.perSide?'Reps/side':'Reps'}</span><span>lb</span></div>
    ${entry.sets.map((set,i)=>{const benchmark=weightBenchmark(ex,entry,equipment);const kg=set.weight===''||set.weight==null?null:toKg(set.weight,unit);const status=(!ex.assisted&&(set.changedByUser||set.weightEdited||set.repsEdited||set.acknowledged||set.done||isLoggedSet(set)))?weightProgress(kg,benchmark.history).status:'none';return `<div class="set-line ${isLoggedSet(set)?'complete':''} weight-status-${status}" data-set-row="${i}"><button type="button" class="set-n set-confirm ${isLoggedSet(set)?'confirmed':''}" data-action="confirmSet" data-exid="${esc(ex.id)}" data-i="${i}" aria-pressed="${isLoggedSet(set)}" aria-label="${isLoggedSet(set)?'Unconfirm':'Confirm'} ${esc(ex.name)} set ${i+1}" title="Tap to confirm this set">${i+1}</button>${workoutWeightControl(ex,set,i,unit,'kg')}<div class="reps-stepper"><input type="number" inputmode="numeric" min="0" max="99" step="1" aria-label="${esc(ex.name)} set ${i+1} repetitions" placeholder="${ex.optional?'Reps':ex.max}" data-set-input="reps" data-exid="${esc(ex.id)}" data-i="${i}" value="${esc(set.reps)}"><div class="reps-arrows"><button type="button" data-action="stepReps" data-dir="1" data-exid="${esc(ex.id)}" data-i="${i}" aria-label="Increase repetitions for ${esc(ex.name)} set ${i+1}">▲</button><button type="button" data-action="stepReps" data-dir="-1" data-exid="${esc(ex.id)}" data-i="${i}" aria-label="Decrease repetitions for ${esc(ex.name)} set ${i+1}">▼</button></div></div>${workoutWeightControl(ex,set,i,unit,'lb')}</div>`;}).join('')}</div>
    <div class="ex-footer"><span class="prior">${prev?`Last: ${prev.sets.map(s=>s.reps?`${displayWeight(s.weightKg,equipment)} × ${s.reps}`:'').filter(Boolean).join(', ')}`:'New equipment history'}</span>${ready?(ex.rir==='3'?'<span class="ready">Both sets reached rep target. Check technique and RIR.</span>':'<span class="ready">↑ First set reached rep target</span>'):''}</div>
  </article>`;
}

function workoutMatches(ex,query) {
  const term=query.trim().toLowerCase();
  if(!term)return true;
  if(ex.name.toLowerCase().includes(term))return true;
  return db.equipment.some(eq=>
    eq.exerciseId===ex.id && !eq.archived
    && (`${eq.name} ${eq.notes||''} ${db.gyms.find(g=>g.id===eq.gymId)?.name||''}`).toLowerCase().includes(term)
  );
}
function allBranchesExerciseCard(ex,idx) {
  const equipment=db.equipment.filter(eq=>eq.exerciseId===ex.id&&!eq.archived&&!db.gyms.find(g=>g.id===eq.gymId)?.hidden);
  const rows=equipment.map(eq=>{
    const branch=db.gyms.find(g=>g.id===eq.gymId)?.name||'Unknown branch';
    const last=lastLog(ex.id,eq.id);
    const summary=last?last.sets.map(set=>set.reps?`${displayWeight(set.weightKg,eq)} × ${set.reps} reps`:'').filter(Boolean).join(' / '):'No saved sets';
    return `<div class="all-branch-row"><div><strong>${esc(branch)}</strong><span>${esc(eq.name)}</span></div><div class="all-branch-load">${esc(summary)}</div></div>`;
  });
  return `<article class="exercise-card all-branch-card">
    <div class="ex-title-row"><span class="ex-num">${ex.optional?'+':String(idx+1).padStart(2,'0')}</span>
      <div class="grow"><div class="exercise-title">${esc(ex.name)}</div>
      <div class="exercise-meta">${ex.optional?(ex.assisted?'1 OPTIONAL SET · 6–8 REPS':'OPTIONAL'):`${ex.sets} SETS · ${ex.min}–${ex.max} REPS${ex.perSide?' PER SIDE':''}`} · ${ex.rir} RIR</div></div>
    </div>
    <div class="all-branch-records">${rows.length?rows.join(''):'<div class="machine-caption">No equipment added for this exercise.</div>'}</div>${exerciseHistoryMarkup(ex.id)}
  </article>`;
}
function renderWorkoutResults() {
  const matched=EXERCISES.filter(ex=>ex.day===db.day).map((ex,idx)=>({ex,idx})).filter(item=>workoutMatches(item.ex,workoutSearch));
  if(!matched.length)return '<div class="empty"><strong>No matching exercises or machines</strong>Try another search term.</div>';
  return matched.map(({ex,idx})=>allBranches?allBranchesExerciseCard(ex,idx):exerciseCard(ex,idx)).join('');
}
function viewWorkout(){
  if(!workoutDateCustomized)workoutDate=today();
  const dayExercises=EXERCISES.filter(ex=>ex.day===db.day);
  const total=dayExercises.filter(x=>!x.optional).reduce((sum,x)=>sum+x.sets,0);
  const completed=allBranches?0:completedInDraft();
  return `<div class="workout-page">
  ${gymSwitch()}
  <div class="day-picker">${DAYS.map(d=>{const c=EXERCISES.filter(x=>x.day===d&&!x.optional).reduce((sum,x)=>sum+x.sets,0);return `<button class="day-btn ${db.day===d?'selected':''}" data-action="day" data-day="${d}"><strong>Day ${d}</strong><small>${c} sets</small></button>`;}).join('')}</div>
  <div class="session-overview" aria-label="Current session overview"><strong>Day ${db.day}</strong><span class="session-date" title="Workout date">${prettyDate(workoutDate)}</span><span class="session-exercises">${dayExercises.filter(x=>!x.optional).length} exercises</span><span class="summary-chip" id="completeChip">${allBranches?'View only':`${completed} / ${total} ready`}</span><span class="cloud-inline" id="cloudStatusInline">Sync status</span></div>
  <div class="workout-tools">
    ${allBranches?'':`<label class="workout-date-inline" for="workoutDate"><span>Date</span><input id="workoutDate" type="date" max="${today()}" value="${esc(workoutDate)}" aria-label="Workout date"></label>`}
    <input class="text-input" id="workoutSearch" type="search" autocomplete="off" placeholder="Search exercises" aria-label="Search exercises or machines" value="${esc(workoutSearch)}">
  </div>
  ${allBranches?'':'<p class="workout-set-hint">Previous weights and max reps are suggestions. Change a value or tap its set number to confirm.</p>'}
  ${allBranches?'<p class="all-branch-notice">Viewing machine records from every gym. Select one branch to log a workout.</p>':''}
  <div id="exerciseList">${renderWorkoutResults()}</div>
  ${allBranches?'':`<div class="form-actions"><button class="btn" data-action="clearDraft">Clear entries</button><button class="btn primary" data-action="saveSession" ${hasChangedSets()?'':'disabled'}>Save workout</button></div>`}
  <p class="note">${allBranches?'Read-only comparison. Select a branch to enter weights and save workouts.':'Weights are tracked per machine. Your draft saves automatically. Saving confirms your recorded sets.'}</p></div>`;
}
// Display saved workout logs in their current plan order.
 // Preserve the original stored sessions and every recorded set.
function orderedSessionLogs(session){
  const indices=new Map(EXERCISES.filter(ex=>ex.day===session.day).map((ex,i)=>[ex.id,i]));
  return session.logs.slice().sort((a,b)=>
    (indices.get(a.exId)??Number.MAX_SAFE_INTEGER)-(indices.get(b.exId)??Number.MAX_SAFE_INTEGER)
  );
}
function viewHistory(){
 const filtered=db.sessions.filter(s=>historyBranchSelection===ALL_BRANCHES || s.gymId===historyBranchSelection).slice().sort((a,b)=>compareSessions(b,a));
 const totalSets=filtered.reduce((n,s)=>n+s.logs.reduce((m,l)=>m+l.sets.length,0),0);
 return `${gymSwitch()}
 <div class="tile-grid"><div class="tile"><div class="value">${filtered.length}</div><div class="unit">Workouts</div></div><div class="tile"><div class="value">${totalSets}</div><div class="unit">Sets logged</div></div><div class="tile"><div class="value">${new Set(filtered.map(s=>s.date)).size}</div><div class="unit">Training days</div></div></div>
 <div class="section-bar"><h2>Saved workouts</h2></div>
 ${filtered.length?filtered.map(s=>{const expanded=expandedHistorySessions.has(s.id);return `<article class="history-item" data-history-card="${esc(s.id)}"><div class="history-item-header"><div class="history-item-meta"><button type="button" class="history-title-toggle" data-action="viewSession" data-session="${esc(s.id)}" aria-expanded="${expanded}" aria-controls="history-detail-${esc(s.id)}"><strong>${historyBranchSelection===ALL_BRANCHES?esc(db.gyms.find(g=>g.id===s.gymId)?.name||'Unknown branch')+' · ':''}Day ${s.day} · ${prettyDate(s.date)}</strong><span class="muted tiny">${s.logs.length} exercises · ${s.logs.reduce((n,x)=>n+x.sets.length,0)} sets</span>${historyTrendSummary(s)}</button></div><div class="history-card-actions"><button type="button" class="btn small" data-history-view-button data-action="viewSession" data-session="${esc(s.id)}" aria-expanded="${expanded}" aria-controls="history-detail-${esc(s.id)}">${expanded?'Hide':'View'}</button><button type="button" class="btn small primary" data-action="editSession" data-session="${esc(s.id)}">Edit</button><button type="button" class="btn small danger" data-action="deleteSession" data-session="${esc(s.id)}">Delete</button></div></div><div class="history-detail" id="history-detail-${esc(s.id)}" ${expanded?'':'hidden'}>${orderedSessionLogs(s).map(log=>{const ex=getEx(log.exId);const machine=db.equipment.find(m=>m.id===log.equipId);return `<div class="history-ex"><strong>${esc(ex?.name||log.exId)}</strong>${historyProgressBadge(s,log,machine)}<div>${esc(machine?.name||'Equipment')} · ${log.sets.map((set,i)=>`Set ${i+1}: ${displayWeight(set.weightKg,machine)} × ${set.reps}${set.rir!=null && set.rir!==''?` · ${esc(set.rir)} RIR`:''}`).join(' | ')}</div></div>`;}).join('')}</div></article>`;}).join(''):'<div class="empty"><strong>No workouts here yet</strong>Save a workout to start tracking this branch.</div>'}
 <p class="note">Choose All branches to see every saved workout together.</p>`;
}

function renderEquipmentResults() {
  const term=machineSearch.trim().toLowerCase();
  // Standard equipment stays visible; named profiles appear after logging.
  const visibleStandardNames=new Set(['default machine','default equipment','bodyweight','bar','dumbbell','bar / rack','dumbbell rack','bar / dumbbell']);
  const filtered=db.equipment.filter(eq=>
    (allBranches || eq.gymId===db.currentGymId)
    && !db.gyms.find(g=>g.id===eq.gymId)?.hidden
    && (visibleStandardNames.has(normalizeMachine(eq.name))||eq.explicitlyAdded===true
      ||eq.everLogged===true||equipmentHasSavedWorkouts(eq.id))
    && (`${getEx(eq.exerciseId)?.name||''} ${eq.name} ${eq.notes||''} ${db.gyms.find(g=>g.id===eq.gymId)?.name||''} ${eq.archived?'archived':''}`).toLowerCase().includes(term)
  );
  // Consistent Day 1 to Day 3 exercise sequence for every branch.
  // Repeated exercises share one machine group at their first occurrence.
  const planOrder=new Map();
  EXERCISES.forEach((ex,index)=>{if(!planOrder.has(ex.id))planOrder.set(ex.id,index);});
  const branchNames=new Map(db.gyms.map(g=>[g.id,g.name]));
  const sorted=filtered.slice().sort((a,b)=>{
    const branchOrder=allBranches
      ?(branchNames.get(a.gymId)||'').localeCompare(branchNames.get(b.gymId)||'')
      :0;
    if(branchOrder)return branchOrder;
    const order=(planOrder.get(a.exerciseId)??Number.MAX_SAFE_INTEGER)
      -(planOrder.get(b.exerciseId)??Number.MAX_SAFE_INTEGER);
    if(order)return order;
    const standardA=visibleStandardNames.has(normalizeMachine(a.name));
    const standardB=visibleStandardNames.has(normalizeMachine(b.name));
    if(standardA!==standardB)return standardA?-1:1;
    return a.name.localeCompare(b.name)||a.id.localeCompare(b.id);
  });
  const groupKeys=[...new Set(sorted.map(eq=>allBranches?eq.gymId+'|'+eq.exerciseId:eq.exerciseId))];
  if(!groupKeys.length)return '<div class="empty"><strong>No matching equipment</strong>Try another search, or add equipment under a branch.</div>';
  let previousBranch=null;
  return groupKeys.map(group=>{
    const first=sorted.find(eq=>(allBranches?eq.gymId+'|'+eq.exerciseId:eq.exerciseId)===group);
    const groupEquipment=sorted.filter(eq=>(allBranches?eq.gymId+'|'+eq.exerciseId:eq.exerciseId)===group);
    const branch=branchNames.get(first.gymId)||'Unknown branch';
    const heading=getEx(first.exerciseId)?.name||first.exerciseId;
    const branchHeading=allBranches&&previousBranch!==first.gymId
      ?'<div class="section-bar machines-branch-heading"><h2>'+esc(branch)+'</h2></div>':'';
    previousBranch=first.gymId;
    return `${branchHeading}<div class="panel"><h3>${esc(heading)}</h3>${groupEquipment.map(eq=>{
      const last=lastLog(eq.exerciseId,eq.id);
      const details=last?last.sets.filter(set=>set.reps).map(set=>`${displayWeight(set.weightKg,eq)} × ${set.reps}`).join(', '):'No personal logs yet';
      return `<div class="eq-item"><div class="row between"><div class="grow"><strong>${esc(eq.name)}</strong> ${eq.archived?'<span class="equipment-archived-label">Archived</span>':''}<div class="description">${eq.notes?esc(eq.notes):'No machine settings saved'}</div><div class="tiny muted">Last: ${esc(details)}</div></div><div class="equipment-list-actions"><button type="button" class="btn small" data-action="editMachine" data-eqid="${esc(eq.id)}">Edit</button><button type="button" class="btn small" data-action="archiveMachine" data-eqid="${esc(eq.id)}">${eq.archived?'Restore':'Archive'}</button><button type="button" class="btn small danger" data-action="deleteMachine" data-eqid="${esc(eq.id)}">Delete</button></div></div></div>`;
    }).join('')}</div>`;
  }).join('');
}
function viewEquipment(){
  return `${gymSwitch()}
   <div class="panel"><h2>Gym branches</h2>${visibleGyms().slice().sort((a,b)=>a.name.localeCompare(b.name)).map(g=>`<div class="settings-row"><div><strong>${esc(g.name)}</strong><small>${db.sessions.filter(s=>s.gymId===g.id).length} saved workouts</small></div><button class="btn small" data-action="renameGym" data-gymid="${esc(g.id)}">Rename</button></div>`).join('')}<div class="card-actions"><button class="btn" data-action="addGym">+ Add branch</button></div></div>
   <div class="section-bar"><h2>${allBranches?'Machines across all branches':'Machines at '+esc(gym().name)}</h2>${allBranches?'':`<button class="btn small primary" data-action="addMachine">+ Add equipment</button>`}</div>
   <input class="text-input" id="machineSearch" type="search" autocomplete="off" aria-label="Search exercises or machines" placeholder="Search exercise or machine" value="${esc(machineSearch)}">
   ${allBranches?'<p class="all-branch-notice">Select a specific branch to add equipment.</p>':''}
   <div id="equipmentResults">${renderEquipmentResults()}</div>
   <p class="note">Branches are alphabetical. Exercises follow the same Day 1 to Day 3 plan sequence across all gyms. Manually added machines appear immediately; automatically suggested machines appear after their first saved workout.</p>`;
}
function viewSettings(){
  const hiddenBranches=db.gyms.filter(g=>g.hidden);
  const preserved=hiddenBranches.length
    ?'<div class="panel"><h2>Preserved branches</h2>'
      +'<p>Unused placeholder branches are hidden, not deleted. Their draft weights remain available.</p>'
      +hiddenBranches.map(g=>'<div class="settings-row"><div><strong>'+esc(g.name)+'</strong>'
        +'<small>'+editedSetsForGym(g.id)+' edited draft sets preserved · '
        +db.sessions.filter(s=>s.gymId===g.id).length+' saved workouts</small></div>'
        +'<button class="btn small" data-action="restoreHiddenGym" data-gymid="'+esc(g.id)+'">Restore</button></div>').join('')
      +'</div>' : '';
  return `
    <section class="panel sync-panel" id="cloudPanel"><h2>Cloud Sync</h2><p>Loading account controls...</p></section>
    ${preserved}
    <div class="panel"><h2>Units</h2><div class="settings-row"><div><strong>Default unit for new equipment</strong><small>Each machine has its own kg/lb unit.</small></div><select id="unitSelect" class="inline-select"><option value="kg" ${db.settings.unit==='kg'?'selected':''}>kg</option><option value="lb" ${db.settings.unit==='lb'?'selected':''}>lb</option></select></div><p>Set the weight unit for each machine. Barbell weights may vary by gym.</p></div>
    <div class="panel"><h2>Backup & restore</h2><p>Save your records outside Safari. Restore them anytime.</p><div class="card-actions"><button class="btn primary" data-action="export">Export backup</button><button class="btn" data-action="import">Import backup</button></div><div class="warning">iPhone browser storage can be cleared. Export backups regularly. Sign in under Cloud Sync to synchronize devices.</div></div>
    <div class="panel"><h2>About your plan</h2><div class="stat-row"><span>Working sets per week</span><span class="value">${getSetCount()} + 1 optional</span></div><div class="stat-row"><span>Workout days</span><span class="value">3</span></div><div class="stat-row"><span>Routine source</span><span class="value">${activeRoutine==='female'?'Female Beginner v8':'Your v28 PDF'}</span></div><p>Personal weights and session history are private. Branches and machines belong to your shared workspace.</p><button class="btn small" data-action="help">Install on iPhone</button></div>
    <div class="panel shared-activity-panel" id="sharedActivityPanel">
      <div class="row between shared-activity-header">
        <h2>Shared changes</h2>
        <button type="button" class="btn small" data-cloud="refreshActivity">Refresh</button>
      </div>
      <p class="note">Branch and equipment changes by shared members. New changes are recorded from now onward. Personal workout weights stay private.</p>
      <div id="sharedActivityList" role="status" aria-live="polite"><p class="muted tiny">Loading recent changes...</p></div>
      <div class="card-actions"><button type="button" class="btn small" id="sharedActivityOlder" data-cloud="olderActivity" hidden>Show older changes</button></div>
    </div>
    <div class="panel"><h2>Danger zone</h2><p>Erase this account's local workouts and drafts. Shared gyms and machines remain unchanged.</p><button class="btn danger" data-action="clearAll">Erase personal data</button></div>`;
}

function render(resetScroll=false){
  // Never discard placeholder data. Hiding must persist across Cloud Sync.
  const hidden=hideUnusedPlaceholderGyms();
  const normalized=normalizeStandardEquipmentNames();
  if(hidden||normalized)saveDB();
  const view=$('#view');
  const allowed=window.liftbookCloud?.canAccessPersonal?.()===true;
  const planUI=()=>{
    const provider=previewRoutine==='female'?window.LiftbookFemalePlan:window.LiftbookPlan;
    const nav='<div class="plan-preview-switch"><button type="button" class="btn small '+(previewRoutine==='original'?'primary':'')+'" data-action="previewRoutine" data-routine="original">Original plan</button><button type="button" class="btn small '+(previewRoutine==='female'?'primary':'')+'" data-action="previewRoutine" data-routine="female">Female beginner</button></div>';
    return nav+(provider?provider.render():'<div class="panel">Workout Plan loading...</div>');
  };
  if(tab==='settings'){
    view.innerHTML=allowed?viewSettings():'<section class="panel sync-panel" id="cloudPanel"><h2>Liftbook account</h2><p>Sign in or create an account to record workouts.</p></section>'
      +(allowed?'':'<div class="panel"><h2>Workout Plan</h2><p>Workout plans remain accessible without signing in.</p><button class="btn" data-action="openPlan">View workout plans</button></div>');
  }else if(tab==='plan')view.innerHTML=planUI();
  else if(!allowed)view.innerHTML='<section class="panel"><h2>Sign in to Liftbook</h2><p>Workouts, History, and Branches and Machines require your account.</p><button class="btn primary" data-action="openSignIn">Open sign-in</button></section>';
  else view.innerHTML=tab==='workout'?viewWorkout():tab==='history'?viewHistory():viewEquipment();
  document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab);b.setAttribute('aria-current',b.dataset.tab===tab?'page':'false');});
  if(resetScroll)window.scrollTo(0,0);
  if(window.liftbookCloud)window.liftbookCloud.renderStatus();
}
function modal(inner){$('#modalRoot').innerHTML=`<div class="modal-backdrop" id="modalBackdrop"><div class="modal" role="dialog" aria-modal="true">${inner}</div></div>`;const focus=$('#modalRoot input');if(focus)setTimeout(()=>focus.focus(),80);}
function closeModal(){$('#modalRoot').innerHTML='';}
function modalActions(label='Save'){return `<div class="modal-actions"><button class="btn" data-action="closeModal" type="button">Cancel</button><button class="btn primary" type="submit">${label}</button></div>`;}
function addGymModal(gymId=null){
  const old=db.gyms.find(g=>g.id===gymId);
  modal(`<form id="gymForm" data-edit-id="${esc(gymId||'')}"><h2>${old?'Rename gym':'Add gym branch'}</h2><p>Each branch gets its own equipment profiles.</p><label for="gymName">Branch name</label><input id="gymName" name="gymName" required maxlength="80" autocomplete="off" placeholder="e.g. Fitness First · KLCC" value="${esc(old?.name||'')}">${modalActions(old?'Save name':'Create branch')}</form>`);
}
function equipmentHasSavedWorkouts(eqId){
  return db.sessions.some(session=>session.logs?.some(log=>log.equipId===eqId));
}
function equipmentHasChangedDraft(eqId){
  return Object.values(db.drafts).some(draft=>Object.values(draft.entries||{}).some(entry=>
    entry?.equipId===eqId&&entry.sets?.some(set=>
      isLoggedSet(set)||set.weightEdited===true||set.repsEdited===true
    )
  ));
}
function clearEquipmentDrafts(eqId){
  for(const draft of Object.values(db.drafts)){
    for(const [exId,entry] of Object.entries(draft.entries||{})){
      if(entry?.equipId===eqId)delete draft.entries[exId];
    }
  }
}
function manageMachineProfile(eqId,action,returnToHistory=false){
  const equipment=db.equipment.find(eq=>eq.id===eqId);
  if(!equipment||!['archive','delete'].includes(action))return false;
  if(action==='delete'&&window.liftbookCloud?.isSharedWorkspace?.()){
    toast('Shared equipment cannot be deleted. Archive it instead.');
    return false;
  }
  if(action==='delete'&&equipmentHasSavedWorkouts(eqId)){
    toast('This machine has saved workouts. Archive it instead.');
    return false;
  }
  if((action==='delete'||!equipment.archived)&&equipmentHasChangedDraft(eqId)){
    toast('Save or clear unfinished workout entries first.');
    return false;
  }
  const deleting=action==='delete';
  const restoring=equipment.archived&&!deleting;
  const message=deleting
    ? 'Permanently delete '+equipment.name+'? This cannot be undone.'
    : restoring?'Restore '+equipment.name+' to workouts?'
      :'Archive '+equipment.name+'? Saved workout history stays available.';
  if(!confirm(message))return false;
  if(deleting){
    clearEquipmentDrafts(eqId);
    db.equipment=db.equipment.filter(eq=>eq.id!==eqId);
  }else{
    equipment.archived=!equipment.archived;
    if(equipment.archived)clearEquipmentDrafts(eqId);
  }
  saveDB();
  if(returnToHistory&&editingSession)renderSessionEditor();
  else{closeModal();render();}
  toast(deleting?'Machine deleted.':restoring?'Machine restored.':'Machine archived. History retained.');
  return true;
}
function manageHistoryMachine(index,action){
  if(!editingSession||!Number.isInteger(index)||!editingSession.logs[index])return;
  try{captureSessionEditor();}
  catch(error){toast(error.message);return;}
  manageMachineProfile(editingSession.logs[index].equipId,action,true);
}
function machineModal(exId=null, eqId=null){
  const old=db.equipment.find(e=>e.id===eqId);
  const ex=old?.exerciseId||exId||UNIQUE_EXERCISES[0].id;
  const choices=UNIQUE_EXERCISES.some(item=>item.id===ex)?UNIQUE_EXERCISES
    :[...UNIQUE_EXERCISES,getEx(ex)].filter(Boolean);
  modal(`<form id="machineForm" data-edit-id="${esc(eqId||'')}"><h2>${old?'Edit equipment':'Add equipment'}</h2><p>Named machines appear across branches. Each branch keeps its own workout records.</p><label for="machineEx">Exercise</label><select id="machineEx" ${old?'disabled':''}>${choices.map(x=>`<option value="${esc(x.id)}" ${x.id===ex?'selected':''}>${esc(x.name)}</option>`).join('')}</select><label for="machineNameSuggestionsSelect">Suggested machine names</label><select id="machineNameSuggestionsSelect" aria-label="Choose a suggested machine name"><option value="">Choose a machine or type your own</option>${machineSuggestionOptions(ex)}</select><label for="machineName">Machine or equipment name</label><input id="machineName" list="machineNameSuggestionsList" required maxlength="100" placeholder="e.g. Matrix Leg Press Machine" value="${esc(old?.name||'')}"><datalist id="machineNameSuggestionsList">${machineNameSuggestions(ex).map(name=>`<option value="${esc(name)}"></option>`).join('')}</datalist><p class="note">One physical machine can serve multiple exercises. Weights stay separate per exercise.</p><label for="machineUnit">Weight unit shown on equipment</label><select id="machineUnit"><option value="kg" ${equipmentUnit(old)==='kg'?'selected':''}>kg</option><option value="lb" ${equipmentUnit(old)==='lb'?'selected':''}>lb</option></select><label for="machineNotes">Settings / identifying notes</label><textarea id="machineNotes" maxlength="600" rows="3" placeholder="e.g. Blue machine, seat setting 4, 20 kg bar">${esc(old?.notes||'')}</textarea>${old?`<div class="machine-management-panel"><p class="tiny muted">Archiving keeps history. Delete requires no saved workout references.</p><div class="machine-management-actions"><button type="button" class="btn small" data-action="archiveMachine" data-eqid="${esc(old.id)}">${old.archived?'Restore':'Archive'}</button><button type="button" class="btn small danger" data-action="deleteMachine" data-eqid="${esc(old.id)}">Delete</button></div></div>`:''}${modalActions(old?'Save changes':'Add equipment')}</form>`);
}

let editingSession=null;
let editingMachineNames={};
function openSessionEditor(sessionId){
  const original=db.sessions.find(session=>session.id===sessionId);
  if(!original)return;
  editingSession={
    id:original.id,gymId:original.gymId,date:original.date,day:original.day,
    logs:original.logs.map(log=>({...log,sets:log.sets.map(set=>({...set}))})),
    pendingEquipment:[]
  };
  editingMachineNames={};
  renderSessionEditor();
}
function renderSessionEditor(){
  if(!editingSession)return;
  const session=editingSession;
  // This is a working copy, not the saved historical session.
  session.logs=orderedSessionLogs(session);
  const branch=db.gyms.find(g=>g.id===session.gymId)?.name||'Unknown branch';
  const choices=EXERCISES.filter(ex=>ex.day===session.day&&!session.logs.some(log=>log.exId===ex.id)&&db.equipment.some(eq=>eq.gymId===session.gymId&&eq.exerciseId===ex.id));
  modal(`<form id="editSessionForm">
    <h2>Edit saved workout</h2><p class="history-edit-note">Changes stay private until saved. Renaming a machine updates its name in every workout.</p>
    <div class="history-edit-info"><label for="editSessionDate">Workout date</label><input id="editSessionDate" type="date" required max="${today()}" value="${esc(session.date)}">
    <label for="editSessionDay">Workout day</label><select id="editSessionDay">${DAYS.map(day=>`<option value="${day}" ${day===session.day?'selected':''}>Day ${day}</option>`).join('')}</select>
    <div class="history-edit-branch">Branch: <strong>${esc(branch)}</strong></div></div>
    <p class="history-edit-note">Changing the day changes its label only. Recorded exercises remain intact.</p>
    ${session.logs.map((log,index)=>{
      const ex=getEx(log.exId);
      const equipment=db.equipment.find(eq=>eq.id===log.equipId)
        ||session.pendingEquipment.find(eq=>eq.id===log.equipId);
      const unit=equipmentUnit(equipment);
      const matches=db.equipment.filter(eq=>eq.gymId===session.gymId&&eq.exerciseId===log.exId)
        .concat(session.pendingEquipment.filter(eq=>eq.exerciseId===log.exId));
      if(!matches.some(eq=>eq.id===log.equipId))matches.unshift({id:log.equipId,name:equipment?.name||'Missing equipment'});
      const seenNames=new Set(matches.map(eq=>normalizeMachine(eq.name)));
      const related=relatedMachineOptions(log.exId,session.gymId).filter(eq=>{
        const normalized=normalizeMachine(eq.name);
        if(seenNames.has(normalized))return false;
        seenNames.add(normalized);return true;
      });
      const shared=sharedMachineOptions(log.exId,session.gymId).filter(eq=>{
        const normalized=normalizeMachine(eq.name);
        if(seenNames.has(normalized))return false;
        seenNames.add(normalized);return true;
      });
      return `<section class="history-edit-log" data-edit-log="${index}">
        <div class="history-edit-log-title"><h3>${esc(ex?.name||log.exId)}</h3><button type="button" class="btn small danger" data-action="removeHistoryExercise" data-log="${index}">Remove exercise</button></div>
        <label>Equipment used</label><select data-edit-equipment="${index}"><optgroup label="This branch">${matches.map(eq=>`<option value="${esc(eq.id)}" ${eq.id===log.equipId?'selected':''}>${esc(eq.name)}${eq.archived?' · Archived':''}</option>`).join('')}</optgroup>${related.length?`<optgroup label="Same machine used for another exercise">${related.map(eq=>`<option value="related:${esc(eq.id)}">${esc(eq.name)} · ${esc(getEx(eq.exerciseId)?.name||'Other exercise')}</option>`).join('')}</optgroup>`:''}${shared.length?`<optgroup label="Shared from other branches">${shared.map(eq=>`<option value="shared:${esc(eq.id)}">${esc(machineDropdownLabel(eq))}</option>`).join('')}</optgroup>`:''}</select>
        ${equipment && db.equipment.some(eq=>eq.id===equipment.id)?`<div class="history-machine-actions"><button type="button" class="btn small" data-action="editHistoryMachine" data-log="${index}">Edit name</button><button type="button" class="btn small" data-action="archiveHistoryMachine" data-log="${index}">${equipment.archived?'Restore machine':'Archive machine'}</button><button type="button" class="btn small danger" data-action="deleteHistoryMachine" data-log="${index}">Delete machine</button></div>`:''}
        ${equipment?`<label>Suggested machine names</label><select data-edit-name-suggestion="${index}" aria-label="Suggested names for ${esc(ex?.name||log.exId)}"><option value="">Choose a machine or type your own</option>${machineSuggestionOptions(log.exId,session.gymId)}</select><label>Machine / equipment name</label><input type="text" list="historyMachineSuggestions-${index}" maxlength="100" data-edit-name="${index}" value="${esc(editingMachineNames[equipment.id]??equipment.name)}"><datalist id="historyMachineSuggestions-${index}">${machineNameSuggestions(log.exId,session.gymId).map(name=>`<option value="${esc(name)}"></option>`).join('')}</datalist>`:''}
        <div class="history-edit-set-head"><span>Set</span><span>Weight (${unit})</span><span>Reps</span><span></span></div>
        ${log.sets.map((set,j)=>`<div class="history-edit-set" data-edit-set="${j}"><span>${j+1}</span><input type="number" min="0" max="100000" step="any" inputmode="decimal" data-edit-weight="${j}" value="${esc(fromKg(set.weightKg,unit))}" aria-label="Set ${j+1} weight in ${unit}"><input type="number" min="0" max="999" step="1" inputmode="numeric" data-edit-reps="${j}" value="${esc(set.reps)}" aria-label="Set ${j+1} repetitions"><button type="button" class="btn small history-edit-remove" data-action="removeHistorySet" data-log="${index}" data-set="${j}" ${log.sets.length===1?'disabled':''} aria-label="Remove set ${j+1}">×</button></div>`).join('')}
        <button type="button" class="btn small" data-action="addHistorySet" data-log="${index}">+ Add set</button>
      </section>`;
    }).join('')}
    ${choices.length?`<div class="history-edit-add"><label for="editSessionAddEx">Add recorded exercise</label><div class="row"><select id="editSessionAddEx">${choices.map(ex=>`<option value="${esc(ex.id)}">${esc(ex.name)}</option>`).join('')}</select><button type="button" class="btn small" data-action="addHistoryExercise">+ Add</button></div></div>`:''}
    <div class="modal-actions"><button type="button" class="btn" data-action="closeModal">Cancel</button><button class="btn primary" type="submit">Save changes</button></div>
  </form>`);
}
function captureSessionEditor(){
  const form=$('#editSessionForm');
  if(!editingSession||!form)return;
  editingSession.date=form.querySelector('#editSessionDate').value;
  editingSession.day=Number(form.querySelector('#editSessionDay').value);
  editingSession.logs.forEach((log,index)=>{
    const section=form.querySelector('[data-edit-log="'+index+'"]');
    if(!section)throw Error('Missing exercise editor');
    const eq=db.equipment.find(e=>e.id===log.equipId)
      ||editingSession.pendingEquipment.find(e=>e.id===log.equipId);
    const unit=equipmentUnit(eq);
    const nameInput=section.querySelector('[data-edit-name]');
    if(eq&&nameInput)editingMachineNames[eq.id]=nameInput.value;
    log.sets.forEach((set,j)=>{
      const row=section.querySelector('[data-edit-set="'+j+'"]');
      if(!row)throw Error('Missing set editor');
      const weightText=row.querySelector('[data-edit-weight]').value;
      const repsText=row.querySelector('[data-edit-reps]').value;
      if(weightText!==''&&(!Number.isFinite(+weightText)||+weightText<0||+weightText>100000))throw Error('Weights must be between 0 and 100000');
      if(repsText===''||!Number.isInteger(+repsText)||+repsText<0||+repsText>999)throw Error('Enter valid repetitions for every set');
      set.weightKg=weightText===''?null:toKg(weightText,unit);
      set.reps=Number(repsText);
    });
  });
}
function switchSessionEquipment(index,selection){
  if(!editingSession||!Number.isInteger(index)||!editingSession.logs[index])return;
  const log=editingSession.logs[index];
  const shared=selection.startsWith('shared:');
  const related=selection.startsWith('related:');
  const source=shared?sharedMachineOptions(log.exId,editingSession.gymId).find(eq=>eq.id===selection.slice(7))
    :related?relatedMachineOptions(log.exId,editingSession.gymId).find(eq=>eq.id===selection.slice(8)):null;
  let match=(shared||related)?null:db.equipment.find(eq=>
    eq.id===selection&&eq.gymId===editingSession.gymId&&eq.exerciseId===log.exId
  )||editingSession.pendingEquipment.find(eq=>eq.id===selection&&eq.exerciseId===log.exId);
  if((shared||related)&&!source){toast('Machine is no longer available.');renderSessionEditor();return;}
  if(!(shared||related)&&!match){toast('Choose equipment from this branch.');renderSessionEditor();return;}
  try{captureSessionEditor();}catch(err){toast(err.message);renderSessionEditor();return;}
  if(source){
    const name=normalizeMachine(source.name);
    match=db.equipment.find(eq=>
      eq.gymId===editingSession.gymId&&eq.exerciseId===log.exId&&normalizeMachine(eq.name)===name
    )||editingSession.pendingEquipment.find(eq=>
      eq.exerciseId===log.exId&&normalizeMachine(eq.name)===name
    );
    if(!match){
      match={
        id:uid(),gymId:editingSession.gymId,exerciseId:log.exId,
        name:source.name,unit:equipmentUnit(source),notes:source.notes||'',archived:false
      };
      editingSession.pendingEquipment.push(match);
    }
  }
  // The historical weights remain in kilograms during profile changes.
  log.equipId=match.id;
  renderSessionEditor();
}
function changeSessionSets(action,index,setIndex){
  if(!editingSession||!Number.isInteger(index)||!editingSession.logs[index])return;
  try{captureSessionEditor();}catch(err){toast(err.message);return;}
  const log=editingSession.logs[index];
  if(action==='addHistorySet'){
    const prior=log.sets[log.sets.length-1];
    if(log.sets.length>=30){toast('Maximum 30 sets per exercise.');return;}
    log.sets.push({weightKg:prior?.weightKg??null,reps:getEx(log.exId)?.max||1});
  }else if(action==='removeHistorySet'){
    if(log.sets.length<=1||!Number.isInteger(setIndex)||setIndex<0||setIndex>=log.sets.length)return;
    log.sets.splice(setIndex,1);
  }else if(action==='removeHistoryExercise'){
    editingSession.logs.splice(index,1);
  }
  renderSessionEditor();
}
function addSessionExercise(){
  if(!editingSession)return;
  const exId=$('#editSessionAddEx')?.value;
  try{captureSessionEditor();}catch(err){toast(err.message);return;}
  const ex=EXERCISES.find(ex=>ex.id===exId&&ex.day===editingSession.day);
  const eq=db.equipment.find(eq=>eq.gymId===editingSession.gymId&&eq.exerciseId===exId);
  if(!ex||!eq||editingSession.logs.some(log=>log.exId===exId)){toast('Choose an available exercise.');return;}
  editingSession.logs.push({exId,equipId:eq.id,sets:[{weightKg:null,reps:ex.max||1}]});
  renderSessionEditor();
}
function saveEditedSession(){
  if(!editingSession)return;
  try{captureSessionEditor();}catch(err){toast(err.message);return;}
  const pending=editingSession;
  if(!validWorkoutDate(pending.date)){toast('Choose a valid workout date.');return;}
  if(!DAYS.includes(pending.day)){toast('Choose a valid workout day.');return;}
  if(!pending.logs.length||pending.logs.some(log=>!log.sets.length)){toast('Keep at least one recorded exercise.');return;}
  const original=db.sessions.find(session=>session.id===pending.id);
  if(!original){toast('Workout no longer exists.');closeModal();editingSession=null;return;}
  const newNames=new Map();
  for(const log of pending.logs){
    const eq=db.equipment.find(item=>item.id===log.equipId)
      ||pending.pendingEquipment.find(item=>item.id===log.equipId);
    if(!eq||eq.gymId!==pending.gymId||eq.exerciseId!==log.exId){
      toast('Equipment does not match this branch or exercise.');return;
    }
    if(log.sets.some(set=>!Number.isInteger(set.reps)||set.reps<0||set.reps>999||!(set.weightKg==null||(Number.isFinite(set.weightKg)&&set.weightKg>=0)))){toast('Fix invalid weights or reps.');return;}
    if(eq){
      const name=String(editingMachineNames[eq.id]??eq.name).trim();
      if(!name||name.length>100){toast('Enter a valid machine name.');return;}
      if(newNames.has(eq.id)&&newNames.get(eq.id)!==name){toast('Use one name per equipment profile.');return;}
      newNames.set(eq.id,name);
    }
  }
  const referenced=pending.pendingEquipment.filter(eq=>pending.logs.some(log=>log.equipId===eq.id));
  db.equipment.push(...referenced);
  original.date=pending.date;
  original.day=pending.day;
  original.logs=pending.logs.map(log=>({...log,sets:log.sets.map(set=>({...set}))}));
  for(const log of original.logs){
    const eq=db.equipment.find(item=>item.id===log.equipId);
    if(eq)eq.everLogged=true;
  }
  for(const [id,name] of newNames){
    const equipment=db.equipment.find(item=>item.id===id);
    if(equipment){equipment.name=name;fillEmptyNamedMachineDrafts(equipment);}
  }
  saveDB();
  editingSession=null;
  editingMachineNames={};
  closeModal();
  render();
  toast('Workout changes saved.');
}

function showHelp(){modal(`<h2>Install Liftbook on iPhone</h2><p>After hosting these files on an HTTPS website, open its link in Safari.</p><div class="help-step"><span class="stepnum">1</span><span>Open the hosted app in <strong>Safari</strong> on your iPhone.</span></div><div class="help-step"><span class="stepnum">2</span><span>Tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>.</span></div><div class="help-step"><span class="stepnum">3</span><span>Open <strong>Liftbook</strong> from your Home Screen. It works offline after installation.</span></div><div class="help-step"><span class="stepnum">4</span><span>Create a gym branch, then identify each machine. Your logged weights stay separate.</span></div><div class="warning">Records stay in local browser storage. Export backups regularly. Hosting is required for installation.</div><button class="btn full" data-action="closeModal">Close</button>`);}
function updateSetInput(target){
  const exId=target.dataset.exid;
  const i=Number(target.dataset.i);
  const field=target.dataset.setInput;
  const ex=getEx(exId);
  if(!ex||!['weight','reps'].includes(field)||!(i>=0&&i<ex.sets))return;
  const entry=getDraftEntry(ex);
  const value=target.value;
  if(field==='weight'&&fixedZeroWeight(ex)){
    target.value='0.00';
    return;
  }
  if(field==='reps'&&!isValidReps(value))return;
  const current=entry.sets[i];
  if(field==='weight'){
    const enteredUnit=target.dataset.unit;
    if(!['kg','lb'].includes(enteredUnit)||(value!==''&&(!Number.isFinite(+value)||+value<0||+value>100000)))return;
    const storedUnit=equipmentUnit(db.equipment.find(eq=>eq.id===entry.equipId));
    const kg=toKg(value,enteredUnit);
    current.weight=value===''?'':fromKg(kg,storedUnit);
    if(i>0)current.weightAuto=false;
    const row=target.closest('.set-line');
    const otherUnit=enteredUnit==='kg'?'lb':'kg';
    const other=row?.querySelector('[data-set-input="weight"][data-unit="'+otherUnit+'"]');
    if(other)other.value=value===''?'':inputWeight(current.weight,storedUnit,otherUnit);
    if(i===0){
      for(let j=1;j<entry.sets.length;j++){
        const following=entry.sets[j];
        if(following.weightAuto===false)continue;
        if(following.weightAuto!==true && following.weight!=='' && following.weight!==entry.sets[0].weight)continue;
        following.weightAuto=true;
        following.weight=current.weight;
        following.weightEdited=!sameDraftValue(following.weight,following.baselineWeight);
        following.changedByUser=true;
        const otherRow=target.closest('[data-ex-card]')?.querySelector('[data-set-row="'+j+'"]');
        for(const u of ['kg','lb']){
          const input=otherRow?.querySelector('[data-set-input="weight"][data-unit="'+u+'"]');
          if(input)input.value=inputWeight(current.weight,storedUnit,u);
        }
      }
    }
  }else current.reps=value;
  current.changedByUser=true;
  if(field==='weight')current.weightEdited=!sameDraftValue(current.weight,current.baselineWeight);
  else current.repsEdited=!sameDraftValue(current.reps,current.baselineReps);
  saveDB();
  refreshSetUI(ex);
}
function refreshSetUI(ex){
  const entry=getDraftEntry(ex);
  const card=$('[data-ex-card="'+ex.id+'"]');
  const equipment=db.equipment.find(eq=>eq.id===entry.equipId);
  const benchmark=weightBenchmark(ex,entry,equipment);
  const statusNode=card?.querySelector('[data-weight-benchmark]');
  if(statusNode){
    statusNode.className='weight-benchmark';
    statusNode.innerHTML=weightBenchmarkContents(benchmark,equipment);
  }
  entry.sets.forEach((set,i)=>{
    const row=card?.querySelector('[data-set-row="'+i+'"]');
    const completed=isLoggedSet(set);
    const unit=equipmentUnit(equipment);
    const kg=set.weight===''||set.weight==null?null:toKg(set.weight,unit);
    const weightStatus=(set.changedByUser||set.weightEdited||set.repsEdited||set.acknowledged||set.done||isLoggedSet(set))
      ?weightProgress(kg,benchmark.history).status:'none';
    if(row){
      row.classList.toggle('complete',completed);
      for(const color of ['red','yellow','green'])row.classList.toggle('weight-status-'+color,color===weightStatus);
    }
    const button=row?.querySelector('[data-action="confirmSet"]');
    if(button){
      button.classList.toggle('confirmed',completed);
      button.setAttribute('aria-pressed',String(completed));
      button.setAttribute('aria-label',(completed?'Unconfirm':'Confirm')+' '+ex.name+' set '+(i+1));
    }
  });
  const total=EXERCISES.filter(x=>x.day===db.day&&!x.optional).reduce((n,x)=>n+x.sets,0);
  const chip=$('#completeChip');
  if(chip)chip.textContent=completedInDraft()+' / '+total+' ready';
  const save=$('[data-action="saveSession"]');
  if(save)save.disabled=!hasChangedSets();
}
function changeWeight(exId,i,unit,delta){
  const ex=getEx(exId);
  if(!ex||fixedZeroWeight(ex)||!Number.isInteger(i)||i<0||i>=ex.sets||!['kg','lb'].includes(unit)||![-1,1].includes(delta))return;
  const input=$('[data-ex-card="'+exId+'"] [data-set-row="'+i+'"] [data-set-input="weight"][data-unit="'+unit+'"]');
  if(!input)return;
  const previous=input.value===''?0:Number(input.value);
  if(!Number.isFinite(previous))return;
  const result=Math.min(100000,Math.max(0,Math.round((previous+delta*0.25)*100)/100));
  if(result===previous && input.value!=='')return;
  input.value=result.toFixed(2);
  updateSetInput(input);
}
function changeReps(exId,i,delta){
  const ex=getEx(exId);
  if(!ex||!Number.isInteger(i)||i<0||i>=ex.sets||![-1,1].includes(delta))return;
  const set=getDraftEntry(ex).sets[i];
  const current=set.reps===''?0:+set.reps;
  if(!Number.isFinite(current))return;
  set.reps=String(Math.min(99,Math.max(0,current+delta)));
  set.changedByUser=true;
  set.repsEdited=!sameDraftValue(set.reps,set.baselineReps);
  const input=$('[data-ex-card="'+exId+'"] [data-set-row="'+i+'"] [data-set-input="reps"]');
  if(input)input.value=set.reps;
  saveDB();
  refreshSetUI(ex);
}
function confirmDraftSet(exId,index){
  const ex=getEx(exId);
  if(!ex||!Number.isInteger(index)||index<0||index>=ex.sets)return;
  const set=getDraftEntry(ex).sets[index];
  if(set.reps===''||!Number.isInteger(+set.reps)||+set.reps<=0){
    toast('Enter repetitions before confirming this set.');
    return;
  }
  const wasConfirmed=isLoggedSet(set);
  set.acknowledged=!wasConfirmed;
  if(wasConfirmed)set.changedByUser=false;
  saveDB();
  refreshSetUI(ex);
}
function switchEquipment(exId,selection){
  const ex=getEx(exId);
  if(!ex||allBranches)return;
  const shared=selection.startsWith('shared:');
  const related=selection.startsWith('related:');
  const source=shared ? sharedMachineOptions(exId).find(eq=>eq.id===selection.slice(7))
    : related ? relatedMachineOptions(exId).find(eq=>eq.id===selection.slice(8)) : null;
  if((shared||related)&&!source)return;
  const own=getEquipList(exId);
  let target=(shared||related)
    ? own.find(eq=>normalizeMachine(eq.name)===normalizeMachine(source.name))
    : own.find(eq=>eq.id===selection);
  if(!(shared||related)&&!target)return;
  const entry=getDraftEntry(ex);
  if(target&&entry.equipId===target.id)return;
  const previousEquipment=db.equipment.find(eq=>eq.id===entry.equipId);
  const changedByUser=entry.sets.some(set=>
    isLoggedSet(set)||set.weightEdited===true||set.repsEdited===true
    ||set.changedByUser===true||set.acknowledged===true||set.done===true
  );
  // A related exercise can use this same physical machine.
  // Keep any entered sets; never copy the other exercise's training history.
  const reuseStation=shared||related;
  if(!reuseStation&&changedByUser
    &&!confirm('Different equipment uses separate loads. Replace entered sets?')){
    render();
    return;
  }
  if(!target){
    target={
      id:uid(),gymId:db.currentGymId,exerciseId:exId,
      name:source.name,unit:equipmentUnit(source),
      notes:source.notes||'',archived:false
    };
    db.equipment.push(target);
  }
  if(reuseStation&&changedByUser){
    const previousUnit=equipmentUnit(previousEquipment);
    const targetUnit=equipmentUnit(target);
    if(previousUnit!==targetUnit){
      for(const set of entry.sets){
        for(const field of ['weight','baselineWeight']){
          if(set[field]!==''&&set[field]!=null&&Number.isFinite(+set[field]))
            set[field]=fromKg(toKg(set[field],previousUnit),targetUnit);
        }
      }
    }
  }else{
    entry.sets=preparedSets(ex,target.id);
  }
  entry.equipId=target.id;
  entry.equipmentManuallySelected=true;
  saveDB();
  render();
}
function saveSession(){if(allBranches){toast('Select a branch before logging workouts.');return;}if(!validWorkoutDate(workoutDate)){toast('Choose a valid workout date, not in the future.');return;}if(!hasChangedSets()){toast('Change a weight or rep count before saving.');return;}const draft=getDraft();const logs=[];for(const ex of EXERCISES.filter(x=>x.day===db.day)){const entry=draft.entries[ex.id];if(!entry)continue;const sets=entry.sets.filter(isLoggedSet).map(s=>({weightKg:fixedZeroWeight(ex)?0:toKg(s.weight,equipmentUnit(db.equipment.find(eq=>eq.id===entry.equipId))),reps:+s.reps}));if(sets.length)logs.push({exId:ex.id,equipId:entry.equipId,sets});}
  if(!logs.length){toast('Enter reps for at least one set.');return;}
  const planned=EXERCISES.filter(x=>x.day===db.day&&!x.optional).reduce((s,x)=>s+x.sets,0);
  const completed=logs.filter(x=>!getEx(x.exId)?.optional).reduce((s,x)=>s+x.sets.length,0);
  if(completed<planned&&!confirm(`Only ${completed} of ${planned} planned sets are logged. Save this partial workout?`))return;
  db.sessions.push({id:uid(),gymId:db.currentGymId,day:db.day,date:workoutDate,createdAt:new Date().toISOString(),logs});
  for(const log of logs){
    const eq=db.equipment.find(item=>item.id===log.equipId);
    if(eq)eq.everLogged=true;
  }
   workoutDate=today();workoutDateCustomized=false;
  delete db.drafts[draftKey()];saveDB();historyBranchSelection=ALL_BRANCHES;tab='history';render(true);toast('Workout saved to this device.');
}
function exportData(){const data={app:'Liftbook',exportedAt:new Date().toISOString(),...db};const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const link=document.createElement('a');const url=URL.createObjectURL(blob);link.href=url;link.download=`liftbook-backup-${today()}.json`;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),12000);toast('Backup ready. Save it in Files.');}
function validateBackup(raw){
  if(!raw||raw.schema!==1||!Array.isArray(raw.gyms)||!raw.gyms.length||!Array.isArray(raw.equipment)||!Array.isArray(raw.sessions)||raw.gyms.length>1000||raw.equipment.length>20000||raw.sessions.length>100000)throw new Error('Unsupported Liftbook backup');
  const gymIds=new Set(raw.gyms.map(x=>x?.id));if(raw.gyms.some(g=>typeof g?.id!=='string'||typeof g?.name!=='string'||g.name.length>160))throw new Error('Invalid gym information');
  if(raw.equipment.some(x=>!gymIds.has(x?.gymId)||typeof x.id!=='string'||typeof x.name!=='string'||!getEx(x.exerciseId)||x.name.length>180))throw new Error('Invalid equipment information');
  if(raw.sessions.some(s=>!gymIds.has(s?.gymId)||!Array.isArray(s.logs)||!DAYS.includes(s.day)||typeof s.createdAt!=='string'||s.logs.some(log=>!getEx(log.exId)||!Array.isArray(log.sets)||log.sets.some(set=>!(Number.isInteger(set.reps)&&set.reps>=0&&set.reps<=999)||!(set.weightKg==null||(typeof set.weightKg==='number'&&Number.isFinite(set.weightKg)&&set.weightKg>=0))))))throw new Error('Invalid workout history');
  const clean={schema:1,gyms:raw.gyms,equipment:raw.equipment,sessions:raw.sessions,drafts:{},settings:{unit:raw.settings?.unit==='lb'?'lb':'kg'},day:DAYS.includes(raw.day)?raw.day:1,currentGymId:gymIds.has(raw.currentGymId)?raw.currentGymId:raw.gyms[0].id};
  return clean;
}
function handleClick(event){
  const nav=event.target.closest('[data-tab]');if(nav){const nextTab=nav.dataset.tab;if(nextTab==='history')historyBranchSelection=ALL_BRANCHES;tab=nextTab;machineSearch='';render(true);return;}
  if(event.target.id==='helpBtn'){showHelp();return;}
  if(event.target.id==='modalBackdrop'){editingSession=null;editingMachineNames={};closeModal();return;}
  const button=event.target.closest('[data-action]');if(!button)return;
  const a=button.dataset.action;
  if(a==='openPlan'){tab='plan';render(true);return;}
  if(a==='openSignIn'){tab='settings';render(true);return;}
  if(a==='previewRoutine'){previewRoutine=button.dataset.routine==='female'?'female':'original';render();return;}
  if(a==='day'){db.day=Number(button.dataset.day);saveDB();render(true);}
  else if(a==='addGym')addGymModal();
  else if(a==='renameGym')addGymModal(button.dataset.gymid);
  else if(a==='restoreHiddenGym'){
    const branch=db.gyms.find(g=>g.id===button.dataset.gymid&&g.hidden);
    if(!branch)return;
    branch.hidden=false;
    branch.keepVisible=true;
    saveDB();
    render();
    toast('Branch restored. Drafts are unchanged.');
  }
  else if(a==='addMachine'){if(allBranches){toast('Select a branch to add equipment.');return;}machineModal(button.dataset.exid);}
  else if(a==='editMachine')machineModal(null,button.dataset.eqid);
  else if(a==='manageWorkoutMachine'){
    const ex=getEx(button.dataset.exid);
    if(ex&&!allBranches)machineModal(null,getDraftEntry(ex).equipId);
  }
  else if(a==='archiveMachine')manageMachineProfile(button.dataset.eqid,'archive');
  else if(a==='deleteMachine')manageMachineProfile(button.dataset.eqid,'delete');
  else if(a==='editHistoryMachine'){
    const section=button.closest('[data-edit-log]');
    const nameInput=section?.querySelector('[data-edit-name]');
    if(nameInput){nameInput.focus();nameInput.select();}
  }
  else if(a==='archiveHistoryMachine')manageHistoryMachine(Number(button.dataset.log),'archive');
  else if(a==='deleteHistoryMachine')manageHistoryMachine(Number(button.dataset.log),'delete');
  else if(a==='viewSession'){
    const card=button.closest('.history-item');
    const detail=card?.querySelector('.history-detail');
    if(detail){
      detail.hidden=!detail.hidden;
      const expanded=!detail.hidden;
      card.querySelectorAll('[data-action="viewSession"]').forEach(control=>{
        control.setAttribute('aria-expanded',String(expanded));
        if(control.hasAttribute('data-history-view-button'))control.textContent=expanded?'Hide':'View';
      });
      if(expanded)expandedHistorySessions.add(button.dataset.session);
      else expandedHistorySessions.delete(button.dataset.session);
      saveExpandedHistory();
    }
  }
  else if(a==='editSession')openSessionEditor(button.dataset.session);
  else if(a==='addHistorySet'||a==='removeHistorySet'||a==='removeHistoryExercise')changeSessionSets(a,Number(button.dataset.log),Number(button.dataset.set));
  else if(a==='addHistoryExercise')addSessionExercise();
  else if(a==='closeModal'){editingSession=null;editingMachineNames={};closeModal();}
  else if(a==='help')showHelp();
  else if(a==='stepReps')changeReps(button.dataset.exid,Number(button.dataset.i),Number(button.dataset.dir));
  else if(a==='stepWeight')changeWeight(button.dataset.exid,Number(button.dataset.i),button.dataset.unit,Number(button.dataset.dir));
  else if(a==='confirmSet')confirmDraftSet(button.dataset.exid,Number(button.dataset.i));
  else if(a==='clearDraft'){if(allBranches)return;if(confirm('Clear entered reps and weights for this day?')){delete db.drafts[draftKey()];saveDB();render();toast('Draft cleared.');}}
  else if(a==='saveSession')saveSession();
  else if(a==='export')exportData();
  else if(a==='downloadPlanPdf'){
    if(!window.LiftbookPlan?.createPdf){toast('Workout Plan is unavailable.');return;}
    try {
      // Generate from the same EXERCISES list as Workout and History.
      const provider=previewRoutine==='female'?window.LiftbookFemalePlan:window.LiftbookPlan;
      const content=provider.createPdf();
      const url=URL.createObjectURL(new Blob([content],{type:'application/pdf'}));
      const link=document.createElement('a');
      link.href=url;
      link.download=previewRoutine==='female'?'Liftbook_Female_Beginner_v7.pdf':'Liftbook_Training_Program_v28.pdf';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),15000);
    } catch(error) {
      console.error('Workout Plan PDF export failed',error);
      toast('Could not generate the Workout Plan PDF.');
    }
  }
  else if(a==='import')$('#importFile').click();
  else if(a==='deleteSession'){if(confirm('Delete this workout permanently?')){db.sessions=db.sessions.filter(x=>x.id!==button.dataset.session);expandedHistorySessions.delete(button.dataset.session);saveExpandedHistory();saveDB();render();toast('Workout deleted.');}}
  else if(a==='clearAll'){
    const answer=prompt('Type DELETE to erase your personal workouts and drafts. Shared gyms and machines remain.');
    if(answer==='DELETE'){
      db.sessions=[];db.drafts={};
      expandedHistorySessions.clear();saveExpandedHistory();
      expandedWorkoutHistory.clear();saveExpandedWorkoutHistory();
      saveDB();tab='workout';render(true);toast('Personal records cleared. Shared gyms preserved.');
    }
  }
}
function handleChange(event){const target=event.target;
 if(target.id==='machineNameSuggestionsSelect'){
   if(target.value){const name=$('#machineName');if(name)name.value=target.value;}
   return;
 }
 if(target.id==='machineEx'){
   const picker=$('#machineNameSuggestionsSelect');
   const list=$('#machineNameSuggestionsList');
   if(picker)picker.innerHTML='<option value="">Choose a machine or type your own</option>'+machineSuggestionOptions(target.value);
   if(list)list.innerHTML=machineNameSuggestions(target.value).map(name=>'<option value="'+esc(name)+'"></option>').join('');
   return;
 }
 if(target.dataset.editNameSuggestion!==undefined){
   if(target.value){
     const name=target.closest('[data-edit-log]')?.querySelector('[data-edit-name]');
     if(name)name.value=target.value;
   }
   return;
 }
 if(target.dataset.editEquipment!==undefined){switchSessionEquipment(Number(target.dataset.editEquipment),target.value);return;}if(target.id==='editSessionDay'&&editingSession){try{captureSessionEditor();renderSessionEditor();}catch(err){toast(err.message);}return;}if(target.id==='workoutDate'){if(validWorkoutDate(target.value)){workoutDate=target.value;workoutDateCustomized=workoutDate!==today();render();}else{target.value=workoutDate;toast('Choose a valid workout date, not in the future.');}return;}if(target.id==='gymSelect'){if(tab==='history'){if(target.value===ALL_BRANCHES||db.gyms.some(g=>g.id===target.value))historyBranchSelection=target.value;}else if(target.value===ALL_BRANCHES){allBranches=true;}else if(db.gyms.some(g=>g.id===target.value)){allBranches=false;db.currentGymId=target.value;saveDB();}render();return;}if(target.id==='unitSelect'){const next=target.value;if(next!== 'kg' && next !== 'lb')return; db.settings.unit=next;saveDB();render();return;}
 if(target.dataset.equip){switchEquipment(target.dataset.equip,target.value);return;}
 if(target.dataset.setInput){
   updateSetInput(target);
   if(target.dataset.setInput==='weight'&&target.value!==''&&Number.isFinite(+target.value)&&+target.value>=0)target.value=(+target.value).toFixed(2);
 }
}
function handleInput(event){
  const target=event.target;
  if(target.dataset.setInput){updateSetInput(target);return;}
  if(target.id==='machineSearch'){
    machineSearch=target.value;
    const results=$('#equipmentResults');
    if(results)results.innerHTML=renderEquipmentResults();
    return;
  }
  if(target.id==='workoutSearch'){
    workoutSearch=target.value;
    const results=$('#exerciseList');
    if(results)results.innerHTML=renderWorkoutResults();
  }
}
function handleWorkoutHistoryToggle(event){
  const details=event.target;
  if(!details?.matches?.('details.exercise-history[data-ex-history]') || !details.isConnected)return;
  const exId=details.dataset.exHistory;
  if(!getEx(exId) || details.open===expandedWorkoutHistory.has(exId))return;
  if(details.open)expandedWorkoutHistory.add(exId);
  else expandedWorkoutHistory.delete(exId);
  saveExpandedWorkoutHistory();
}
function handleSubmit(event){const form=event.target;if(form.id==='editSessionForm'){event.preventDefault();saveEditedSession();return;}if(form.id==='gymForm'){event.preventDefault();const val=$('#gymName').value.trim();if(!val)return;const old=db.gyms.find(g=>g.id===form.dataset.editId);if(old)old.name=val;else{const x={id:uid(),name:val};db.gyms.push(x);db.currentGymId=x.id;allBranches=false;}saveDB();closeModal();render();toast(old?'Branch renamed.':'Gym branch created.');}
 else if(form.id==='machineForm'){
    event.preventDefault();
    const name=$('#machineName').value.trim();
    const notes=$('#machineNotes').value.trim();
    const exId=$('#machineEx').value;
    const unit=$('#machineUnit').value;
    if(!name||!getEx(exId)||!['kg','lb'].includes(unit))return;
    const old=db.equipment.find(x=>x.id===form.dataset.editId);
    if(old){
      const oldUnit=equipmentUnit(old);
      if(oldUnit!==unit){
        for(const draft of Object.values(db.drafts)){
          const entry=draft.entries?.[old.exerciseId];
          if(entry?.equipId!==old.id)continue;
          for(const set of entry.sets){
            if(set.weight!==''&&Number.isFinite(+set.weight)) set.weight=fromKg(toKg(set.weight,oldUnit),unit);
          }
        }
      }
      old.name=name;old.notes=notes;old.unit=unit;
      old.explicitlyAdded=true;
      fillEmptyNamedMachineDrafts(old);
    }else{
      const x={id:uid(),gymId:db.currentGymId,exerciseId:exId,name,notes,unit,archived:false,explicitlyAdded:true};
      db.equipment.push(x);
      if(tab==='workout'&&EXERCISES.some(x=>x.id===exId&&x.day===db.day)){
        const draft=getDraft();
        draft.entries[exId]={equipId:x.id,sets:preparedSets(getEx(exId),x.id)};
      }
    }
    saveDB();closeModal();render();toast(old?'Equipment updated.':'Equipment added.');
  }
}
document.addEventListener('click',handleClick);
document.addEventListener('toggle',handleWorkoutHistoryToggle,true);
document.addEventListener('change',handleChange);
document.addEventListener('input',handleInput);
document.addEventListener('submit',handleSubmit);
$('#importFile').addEventListener('change',async event=>{const file=event.target.files?.[0];if(!file)return;try{if(file.size>20*1024*1024)throw new Error('Backup too large');const input=JSON.parse(await file.text());const valid=validateBackup(input);if(!confirm(`Replace local data with this backup containing ${valid.sessions.length} workouts?`))return;const sharedGyms=db.gyms,sharedMachines=db.equipment;
    db=valid;db.gyms=sharedGyms;db.equipment=sharedMachines;
    db.currentGymId=db.gyms.find(g=>g.id===valid.currentGymId)?.id||db.gyms[0]?.id;
    expandedHistorySessions.clear();saveExpandedHistory();expandedWorkoutHistory.clear();saveExpandedWorkoutHistory();saveDB();tab='workout';render(true);toast('Backup imported.');}catch(err){toast(`Import failed: ${err.message}`);}finally{event.target.value='';}});
window.addEventListener('storage',e=>{
  if(e.key===KEY){db=loadDB();render();}
  else if(e.key===HISTORY_OPEN_KEY){
    expandedHistorySessions.clear();
    for(const id of loadExpandedHistory())expandedHistorySessions.add(id);
    if(tab==='history')render();
  }
  else if(e.key===WORKOUT_HISTORY_OPEN_KEY){
    expandedWorkoutHistory.clear();
    for(const id of loadExpandedWorkoutHistory())expandedWorkoutHistory.add(id);
    if(tab==='workout')render();
  }
});
window.liftbookApp={activateAccount,lockPersonalRecords,applySharedCatalog,render};
render();
if('serviceWorker'in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(err=>console.warn('Offline install unavailable',err)));}