/* Liftbook: local-first iPhone PWA. No network requests or analytics. */
'use strict';

const KEY = 'liftbook.local.v1';
const DAYS = [1, 2, 3];
const EXERCISES = [
  // Day 1, from the user's v28 routine
  { id:'bench', day:1, name:'Barbell Bench Press', sets:2, min:4, max:6, rir:'1–2', rest:240, kind:'Barbell' },
  { id:'leg-extension', day:1, name:'Leg Extension', sets:2, min:4, max:6, rir:'0–1', rest:120, kind:'Machine' },
  { id:'incline-db', day:1, name:'Dumbbell Incline Chest Press', sets:2, min:4, max:6, rir:'1–2', rest:180, kind:'Dumbbell' },
  { id:'overhead-triceps', day:1, name:'Dumbbell Overhead Triceps Extension', sets:2, min:8, max:10, rir:'0–1', rest:120, kind:'Dumbbell' },
  { id:'rope-pushdown', day:1, name:'Rope Triceps Pushdown', sets:2, min:8, max:10, rir:'0–1', rest:120, kind:'Cable' },
  { id:'leg-curl', day:1, name:'Leg Curl', sets:2, min:4, max:6, rir:'0–1', rest:120, kind:'Machine' },
  { id:'cable-lateral', day:1, name:'Cable Low Lateral Raise', sets:2, min:6, max:8, rir:'0–1', rest:120, kind:'Cable' },
  // Day 2
  { id:'bent-row', day:2, name:'Barbell Bent-Over Row', sets:2, min:4, max:6, rir:'1–2', rest:240, kind:'Barbell' },
  { id:'lat-pulldown', day:2, name:'Cable Lat Pulldown', sets:2, min:4, max:6, rir:'0–1', rest:180, kind:'Cable' },
  { id:'cable-row', day:2, name:'Cable Row (to Abs)', sets:2, min:4, max:6, rir:'0–1', rest:180, kind:'Cable' },
  { id:'pull-up-optional', day:2, name:'Pull-Ups (Optional Challenge)', sets:1, min:0, max:0, rir:'0', rest:0, kind:'Bodyweight', optional:true },
  { id:'db-curl', day:2, name:'Dumbbell Curl', sets:2, min:8, max:10, rir:'0–1', rest:120, kind:'Dumbbell' },
  { id:'hammer-curl', day:2, name:'Hammer Curl', sets:2, min:8, max:10, rir:'0–1', rest:120, kind:'Dumbbell' },
  { id:'hanging-raise', day:2, name:'Hanging Leg Raise', sets:2, min:12, max:15, rir:'0–1', rest:90, kind:'Bodyweight' },
  { id:'calf-raise', day:2, name:'Calf Raise', sets:2, min:8, max:10, rir:'0–1', rest:90, kind:'Machine' },
  // Day 3
  { id:'leg-press', day:3, name:'Leg Press', sets:2, min:4, max:6, rir:'0–1', rest:240, kind:'Machine' },
  { id:'rdl', day:3, name:'Romanian Deadlift', sets:2, min:4, max:6, rir:'1–2', rest:240, kind:'Barbell' },
  { id:'ohp', day:3, name:'Barbell Overhead Press', sets:2, min:4, max:6, rir:'1–2', rest:240, kind:'Barbell' },
  { id:'leg-extension', day:3, name:'Leg Extension', sets:2, min:4, max:6, rir:'0–1', rest:120, kind:'Machine' },
  { id:'db-lateral', day:3, name:'Dumbbell Lateral Raise', sets:2, min:6, max:8, rir:'0–1', rest:120, kind:'Dumbbell' },
  { id:'leg-curl', day:3, name:'Leg Curl', sets:2, min:4, max:6, rir:'0–1', rest:120, kind:'Machine' },
  { id:'reverse-pec', day:3, name:'Reverse Pec Deck', sets:2, min:6, max:8, rir:'0–1', rest:120, kind:'Machine' },
  { id:'calf-raise', day:3, name:'Calf Raise', sets:2, min:8, max:10, rir:'0–1', rest:90, kind:'Machine' }
];
const UNIQUE_EXERCISES = [...new Map(EXERCISES.map(ex => [ex.id, ex])).values()];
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
const inputWeight = (value,storedUnit,targetUnit) => value === '' || value == null ? '' : fromKg(toKg(value,storedUnit),targetUnit);
const convertPreview = (value,unit) => {
  if(value === '' || value == null || !Number.isFinite(+value) || +value < 0) return unit === 'lb' ? '→ kg' : '→ lb';
  const kg=toKg(value,unit);
  return unit === 'lb' ? `${+(kg).toFixed(2)} kg` : `${+(kg*2.2046226218).toFixed(2)} lb`;
};
const timestr = sec => !sec ? 'Optional' : sec % 60 === 0 ? `${sec/60} min rest` : `${sec} sec rest`;
const getEx = id => UNIQUE_EXERCISES.find(x => x.id === id);
function initialDB(){
  const gymId=uid();
  return {schema:1, gyms:[{id:gymId,name:'My Gym'}], currentGymId:gymId, equipment:[],sessions:[],drafts:{},settings:{unit:'kg'},day:1};
}
function loadDB(){
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY));
    if(parsed && parsed.schema===1 && Array.isArray(parsed.gyms) && parsed.gyms.length && Array.isArray(parsed.sessions) && Array.isArray(parsed.equipment)) {
      parsed.settings = parsed.settings || {unit:'kg'};
      parsed.settings.unit = parsed.settings.unit === 'lb' ? 'lb' : 'kg';
      for(const equipment of parsed.equipment) if(equipment.unit !== 'kg' && equipment.unit !== 'lb') equipment.unit=parsed.settings.unit;
      parsed.drafts = parsed.drafts && typeof parsed.drafts==='object' ? parsed.drafts : {};
      parsed.day = DAYS.includes(parsed.day) ? parsed.day : 1;
      if(!parsed.gyms.some(g=>g.id===parsed.currentGymId)) parsed.currentGymId = parsed.gyms[0].id;
      return parsed;
    }
  } catch(e) { console.warn('Could not load data',e); }
  return initialDB();
}
let db=loadDB();
let tab='workout';
let toastTimeout;
let machineSearch='';
let workoutSearch='';
let allBranches=false;
const ALL_BRANCHES='__all_branches__';
let historyBranchSelection=ALL_BRANCHES;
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
function gym(){return db.gyms.find(g=>g.id===db.currentGymId)||db.gyms[0];}
function gymSwitch(){const selection=tab==='history'?historyBranchSelection:allBranches?ALL_BRANCHES:db.currentGymId;return `<div class="branch-switch"><svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6M8 9h1m6 0h1"/></svg><select id="gymSelect" aria-label="Current gym branch"><option value="${ALL_BRANCHES}" ${selection===ALL_BRANCHES?'selected':''}>All branches</option>${db.gyms.map(g=>`<option value="${esc(g.id)}" ${selection===g.id?'selected':''}>${esc(g.name)}</option>`).join('')}</select><button class="btn small add" data-action="addGym" aria-label="Add gym branch">+ Branch</button></div>`;}
function getEquipList(exId,gymId=db.currentGymId){return db.equipment.filter(x=>x.exerciseId===exId && x.gymId===gymId && !x.archived);}
function ensureEquip(ex){let items=getEquipList(ex.id);if(!items.length){const x={id:uid(),gymId:db.currentGymId,exerciseId:ex.id,name:ex.kind==='Bodyweight'?'Bodyweight':ex.kind==='Barbell'?'Bar / rack':ex.kind==='Dumbbell'?'Dumbbell rack':'Default machine',unit:db.settings.unit,notes:'',archived:false};db.equipment.push(x);saveDB();items=[x];}return items;}
function lastLog(exId,equipId){let winner=null,winnerSession=null;for(const s of db.sessions){const log=s.logs.find(x=>x.exId===exId && x.equipId===equipId);if(log&&(!winnerSession||compareSessions(s,winnerSession)>0)){winner={...log,sessionDate:s.date,sessionDay:s.day,sessionCreatedAt:s.createdAt};winnerSession=s;}}return winner;}
const normalizeMachine = name => String(name||'').trim().replace(/\s+/g,' ').toLowerCase();
const genericMachines = new Set(['default machine','default equipment','bar / rack','dumbbell rack','bodyweight']);
function lastMatchingMachineLog(exId,equipId){
  const selected=db.equipment.find(e=>e.id===equipId);
  if(!selected)return null;
  const own=lastLog(exId,equipId);
  let best=own ? {...own,isMatch:false,source:selected} : null;
  const name=normalizeMachine(selected.name);
  if(!name||genericMachines.has(name))return best;
  for(const candidate of db.equipment){
    if(candidate.id===equipId||candidate.gymId===selected.gymId||candidate.exerciseId!==exId||candidate.archived||normalizeMachine(candidate.name)!==name)continue;
    const previous=lastLog(exId,candidate.id);
    if(previous&&(!best||newerLog(previous,best)))best={...previous,isMatch:true,source:candidate,sourceGym:db.gyms.find(g=>g.id===candidate.gymId)?.name||'Other branch'};
  }
  return best;
}
function draftKey(){return db.currentGymId + '|' + db.day;}
function getDraft(){const key=draftKey();if(!db.drafts[key]) db.drafts[key]={createdAt:new Date().toISOString(),entries:{}};return db.drafts[key];}
function preparedSets(ex,equipId){const previous=lastMatchingMachineLog(ex.id,equipId);const unit=equipmentUnit(db.equipment.find(eq=>eq.id===equipId));return Array.from({length:ex.sets},(_,i)=>({weight:previous?.sets?.[i]?.weightKg==null?'':fromKg(previous.sets[i].weightKg,unit),reps:''}));}
function getDraftEntry(ex){const d=getDraft();const equipments=ensureEquip(ex);let entry=d.entries[ex.id];if(!entry || !equipments.some(x=>x.id===entry.equipId)) {
  entry={equipId:equipments[0].id,sets:preparedSets(ex,equipments[0].id)};d.entries[ex.id]=entry;saveDB();
}
return entry;
}
function getSetCount(){return EXERCISES.filter(e=>!e.optional).reduce((n,ex)=>n+ex.sets,0);}
function completedInDraft(){if(allBranches)return 0;const draft=getDraft();return EXERCISES.filter(ex=>ex.day===db.day && !ex.optional).reduce((n,ex)=>n+(draft.entries[ex.id]?.sets||[]).filter(s=>s.reps!=='' && Number.isFinite(+s.reps) && +s.reps>0).length,0);}
function otherBranchHistory(exId){
  const results=[];
  for(const branch of db.gyms){
    if(branch.id === db.currentGymId) continue;
    const machines=db.equipment.filter(eq=>eq.exerciseId===exId && eq.gymId===branch.id && !eq.archived);
    const candidates=machines.map(eq=>({equipment:eq,log:lastLog(exId,eq.id)})).filter(x=>x.log);
    candidates.sort((a,b)=>b.log.sessionDate.localeCompare(a.log.sessionDate)||b.log.sessionCreatedAt.localeCompare(a.log.sessionCreatedAt));
    if(!candidates.length) continue;
    const latest=candidates[0];
    const first=latest.log.sets.find(set=>set.reps > 0);
    if(first) results.push(`${branch.name}: ${displayWeight(first.weightKg,latest.equipment)} × ${first.reps} (Day ${latest.log.sessionDay}, ${latest.equipment.name})`);
  }
  return results;
}
function exerciseCard(ex,idx){
  const entry=getDraftEntry(ex);
  const machines=getEquipList(ex.id);
  const equipment=db.equipment.find(m=>m.id===entry.equipId);
  const unit=equipmentUnit(equipment);
  const prev=lastMatchingMachineLog(ex.id,entry.equipId);
  const prevFirst=prev?.sets?.[0];
  const ready=!ex.optional && prevFirst && prevFirst.reps >= ex.max && ex.max>0;
  const logged=entry.sets.filter(s=>Number(s.reps)>0).length;
  const machineInfo=prev ? `${prev.isMatch?'Matching '+prev.sourceGym+' machine':'Last on this machine'} · Day ${prev.sessionDay} · ${prettyDate(prev.sessionDate)} · ${prev.sets.map(set=>set.reps?`${displayWeight(set.weightKg,equipment)} × ${set.reps}`:'').filter(Boolean).join(' / ')}` : 'No history for this gym / machine yet';
  const otherGyms=otherBranchHistory(ex.id);
  const options=machines.map(m=>`<option value="${esc(m.id)}" ${m.id===entry.equipId?'selected':''}>${esc(m.name)}</option>`).join('');
  return `<article class="exercise-card ${logged===ex.sets?'done':''}" data-ex-card="${esc(ex.id)}">
    <div class="ex-title-row"><span class="ex-num">${ex.optional?'+':String(idx+1).padStart(2,'0')}</span><div class="grow"><div class="exercise-title">${esc(ex.name)}</div><div class="exercise-meta">${ex.optional?'1 OPTIONAL SET · MAX CLEAN REPS':`${ex.sets} SETS · ${ex.min}–${ex.max} REPS`} · ${ex.rir} RIR · ${timestr(ex.rest)}</div></div>${logged===ex.sets?'<span class="tag">Logged</span>':''}</div>
    <div class="ex-fields"><div><label for="equipment-${esc(ex.id)}" class="label">${ex.kind==='Machine'||ex.kind==='Cable'?'Machine / station':'Equipment'}</label><select class="equip-select" data-equip="${esc(ex.id)}" id="equipment-${esc(ex.id)}">${options}</select></div><button class="btn small" data-action="addMachine" data-exid="${esc(ex.id)}">+ New</button></div>
    <div class="machine-caption"><strong>${esc(machineInfo)}</strong></div>${equipment?.notes?`<div class="machine-notes">${esc(equipment.notes)}</div>`:""}${otherGyms.length?`<div class="other-branches"><strong>Other branches (machines may differ)</strong>${otherGyms.map(value=>`<div>${esc(value)}</div>`).join("")}</div>`:""}
    <div class="set-table"><div class="set-head"><span>Set</span><span>kg</span><span>lb</span><span>Reps</span></div>
    ${entry.sets.map((s,i)=>`<div class="set-line ${+s.reps>0?'complete':''}" data-set-row="${i}"><span class="set-n">${i+1}</span><input type="number" inputmode="decimal" min="0" step="any" aria-label="${esc(ex.name)} set ${i+1} kilograms" placeholder="kg" data-set-input="weight" data-unit="kg" data-exid="${esc(ex.id)}" data-i="${i}" value="${esc(inputWeight(s.weight,unit,'kg'))}"><input type="number" inputmode="decimal" min="0" step="any" aria-label="${esc(ex.name)} set ${i+1} pounds" placeholder="lb" data-set-input="weight" data-unit="lb" data-exid="${esc(ex.id)}" data-i="${i}" value="${esc(inputWeight(s.weight,unit,'lb'))}"><input type="number" inputmode="numeric" min="0" max="99" step="1" aria-label="${esc(ex.name)} set ${i+1} repetitions" placeholder="${esc(prev?.sets?.[i]?.reps || "—")}" title="Previous reps are hints. Enter reps after this set." data-set-input="reps" data-exid="${esc(ex.id)}" data-i="${i}" value="${esc(s.reps)}"></div>`).join('')}</div>
    <div class="ex-footer"><span class="prior">${prev?`Last: ${prev.sets.map(s=>s.reps?`${displayWeight(s.weightKg,equipment)} × ${s.reps}`:'').filter(Boolean).join(', ')}`:'New equipment history'}</span>${ready?'<span class="ready">↑ First set reached rep target</span>':''}</div>
  </article>`;
}

function workoutMatches(ex,query) {
  const term=query.trim().toLowerCase();
  if(!term)return true;
  if(ex.name.toLowerCase().includes(term))return true;
  return db.equipment.some(eq=>
    eq.exerciseId===ex.id && !eq.archived && (allBranches || eq.gymId===db.currentGymId)
    && (`${eq.name} ${eq.notes||''} ${db.gyms.find(g=>g.id===eq.gymId)?.name||''}`).toLowerCase().includes(term)
  );
}
function allBranchesExerciseCard(ex,idx) {
  const equipment=db.equipment.filter(eq=>eq.exerciseId===ex.id&&!eq.archived);
  const rows=equipment.map(eq=>{
    const branch=db.gyms.find(g=>g.id===eq.gymId)?.name||'Unknown branch';
    const last=lastLog(ex.id,eq.id);
    const summary=last?last.sets.map(set=>set.reps?`${displayWeight(set.weightKg,eq)} × ${set.reps} reps`:'').filter(Boolean).join(' / '):'No saved sets';
    return `<div class="all-branch-row"><div><strong>${esc(branch)}</strong><span>${esc(eq.name)}</span></div><div class="all-branch-load">${esc(summary)}</div></div>`;
  });
  return `<article class="exercise-card all-branch-card">
    <div class="ex-title-row"><span class="ex-num">${ex.optional?'+':String(idx+1).padStart(2,'0')}</span>
      <div class="grow"><div class="exercise-title">${esc(ex.name)}</div>
      <div class="exercise-meta">${ex.optional?'OPTIONAL':`${ex.sets} SETS · ${ex.min}–${ex.max} REPS`} · ${ex.rir} RIR</div></div>
    </div>
    <div class="all-branch-records">${rows.length?rows.join(''):'<div class="machine-caption">No equipment added for this exercise.</div>'}</div>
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
  return `<div class="hero"><div><span class="kicker">Workout log</span><h1>Build your record.</h1><p class="subtitle">Different branches. Separate machine histories.</p></div></div>
  ${gymSwitch()}
  <div class="day-picker">${DAYS.map(d=>{const c=EXERCISES.filter(x=>x.day===d&&!x.optional).reduce((sum,x)=>sum+x.sets,0);return `<button class="day-btn ${db.day===d?'selected':''}" data-action="day" data-day="${d}"><strong>Day ${d}</strong><small>${c} sets</small></button>`;}).join('')}</div>
  <div class="session-overview"><div><strong>Day ${db.day} · ${allBranches?'All branches':esc(gym().name)}</strong><div class="muted tiny">${prettyDate(workoutDate)} · ${dayExercises.filter(x=>!x.optional).length} exercises</div></div><span class="summary-chip" id="completeChip">${allBranches?'View only':`${completed} / ${total} sets`}</span></div>
  ${allBranches?'':`<div class="workout-date-row"><label for="workoutDate">Workout date</label><input id="workoutDate" type="date" max="${today()}" value="${esc(workoutDate)}" aria-label="Workout date"></div>`}
  <div class="workout-pdf-access"><button type="button" class="plan-link" data-action="viewPlan">View workout PDF</button><a href="./workout-plan.pdf?v=28" download="Liftbook_Workout_Plan_v28.pdf">Download PDF</a></div>
  <input class="text-input" id="workoutSearch" type="search" autocomplete="off" placeholder="Search exercise or machine" aria-label="Search exercises or machines" value="${esc(workoutSearch)}">
  ${allBranches?'<p class="all-branch-notice">Viewing machine records from every gym. Select one branch to log a workout.</p>':''}
  <div id="exerciseList">${renderWorkoutResults()}</div>
  ${allBranches?'':`<div class="form-actions"><button class="btn" data-action="clearDraft">Clear entries</button><button class="btn primary" data-action="saveSession">Save workout</button></div>`}
  <p class="note">${allBranches?'Read-only comparison. Select a branch to enter weights and save workouts.':'Weights are tracked per machine. Enter repetitions to complete sets. Your draft saves automatically.'}</p>`;
}
function viewHistory(){
 const filtered=db.sessions.filter(s=>historyBranchSelection===ALL_BRANCHES || s.gymId===historyBranchSelection).slice().sort((a,b)=>compareSessions(b,a));
 const totalSets=filtered.reduce((n,s)=>n+s.logs.reduce((m,l)=>m+l.sets.length,0),0);
 return `<div class="hero"><div><span class="kicker">Training history</span><h1>Your progress.</h1><p class="subtitle">Review previous loads across your gym branches.</p></div></div>${gymSwitch()}
 <div class="tile-grid"><div class="tile"><div class="value">${filtered.length}</div><div class="unit">Workouts</div></div><div class="tile"><div class="value">${totalSets}</div><div class="unit">Sets logged</div></div><div class="tile"><div class="value">${new Set(filtered.map(s=>s.date)).size}</div><div class="unit">Training days</div></div></div>
 <div class="section-bar"><h2>Saved workouts</h2></div>
 ${filtered.length?filtered.map(s=>`<details class="history-item"><summary><div class="row between"><div><strong>${historyBranchSelection===ALL_BRANCHES?esc(db.gyms.find(g=>g.id===s.gymId)?.name||'Unknown branch')+' · ':''}Day ${s.day} · ${prettyDate(s.date)}</strong><div class="muted tiny">${s.logs.length} exercises · ${s.logs.reduce((n,x)=>n+x.sets.length,0)} sets</div></div><span class="tag">View</span></div></summary><div class="history-detail">${s.logs.map(log=>{const ex=getEx(log.exId);const machine=db.equipment.find(m=>m.id===log.equipId);return `<div class="history-ex"><strong>${esc(ex?.name||log.exId)}</strong><div>${esc(machine?.name||'Equipment')} · ${log.sets.map((set,i)=>`Set ${i+1}: ${displayWeight(set.weightKg,machine)} × ${set.reps}${set.rir!=null && set.rir!==''?` · ${esc(set.rir)} RIR`:''}`).join(' | ')}</div></div>`;}).join('')}<div class="card-actions"><button class="btn small danger" data-action="deleteSession" data-session="${esc(s.id)}">Delete this workout</button></div></div></details>`).join(''):'<div class="empty"><strong>No workouts here yet</strong>Save a workout to start tracking this branch.</div>'}
 <p class="note">Choose All branches to see every saved workout together.</p>`;
}

function renderEquipmentResults() {
  const term=machineSearch.trim().toLowerCase();
  const filtered=db.equipment.filter(eq=>
    (allBranches || eq.gymId===db.currentGymId) && !eq.archived
    && (`${getEx(eq.exerciseId)?.name||''} ${eq.name} ${eq.notes||''} ${db.gyms.find(g=>g.id===eq.gymId)?.name||''}`).toLowerCase().includes(term)
  );
  const groupKeys=[...new Set(filtered.map(eq=>allBranches?eq.gymId+'|'+eq.exerciseId:eq.exerciseId))];
  if(!groupKeys.length)return '<div class="empty"><strong>No matching equipment</strong>Try another search, or add equipment under a branch.</div>';
  return groupKeys.map(group=>{
    const first=filtered.find(eq=>(allBranches?eq.gymId+'|'+eq.exerciseId:eq.exerciseId)===group);
    const groupEquipment=filtered.filter(eq=>(allBranches?eq.gymId+'|'+eq.exerciseId:eq.exerciseId)===group);
    const branch=db.gyms.find(g=>g.id===first.gymId)?.name||'Unknown branch';
    const heading=allBranches?branch+' · '+(getEx(first.exerciseId)?.name||first.exerciseId):(getEx(first.exerciseId)?.name||first.exerciseId);
    return `<div class="panel"><h3>${esc(heading)}</h3>${groupEquipment.map(eq=>{
      const last=lastLog(eq.exerciseId,eq.id);
      const details=last?last.sets.filter(set=>set.reps).map(set=>`${displayWeight(set.weightKg,eq)} × ${set.reps}`).join(', '):'No logs yet';
      return `<div class="eq-item"><div class="row between"><div class="grow"><strong>${esc(eq.name)}</strong><div class="description">${eq.notes?esc(eq.notes):'No machine settings saved'}</div><div class="tiny muted">Last: ${esc(details)}</div></div><button class="btn small" data-action="editMachine" data-eqid="${esc(eq.id)}">Edit</button></div></div>`;
    }).join('')}</div>`;
  }).join('');
}
function viewEquipment(){
  return `<div class="hero"><div><span class="kicker">Equipment profiles</span><h1>Every machine counts.</h1><p class="subtitle">Keep different resistance systems separate.</p></div></div>${gymSwitch()}
   <div class="panel"><h2>Gym branches</h2>${db.gyms.map(g=>`<div class="settings-row"><div><strong>${esc(g.name)}</strong><small>${db.sessions.filter(s=>s.gymId===g.id).length} saved workouts</small></div><button class="btn small" data-action="renameGym" data-gymid="${esc(g.id)}">Rename</button></div>`).join('')}<div class="card-actions"><button class="btn" data-action="addGym">+ Add branch</button></div></div>
   <div class="section-bar"><h2>${allBranches?'Machines across all branches':'Machines at '+esc(gym().name)}</h2>${allBranches?'':`<button class="btn small primary" data-action="addMachine">+ Add equipment</button>`}</div>
   <input class="text-input" id="machineSearch" type="search" autocomplete="off" aria-label="Search exercises or machines" placeholder="Search exercise or machine" value="${esc(machineSearch)}">
   ${allBranches?'<p class="all-branch-notice">Select a specific branch to add equipment.</p>':''}
   <div id="equipmentResults">${renderEquipmentResults()}</div>
   <p class="note">Use the same specific machine name across branches to reuse previous loads. Reps appear as hints.</p>`;
}
function viewSettings(){
  return `<div class="hero"><div><span class="kicker">Preferences & backup</span><h1>Keep control.</h1><p class="subtitle">Workout records remain locally available with optional cloud sync.</p></div></div>
    <section class="panel sync-panel" id="cloudPanel"><h2>Cloud Sync</h2><p>Loading account controls...</p></section>
    <div class="panel"><h2>Units</h2><div class="settings-row"><div><strong>Default unit for new equipment</strong><small>Each machine has its own kg/lb unit.</small></div><select id="unitSelect" class="inline-select"><option value="kg" ${db.settings.unit==='kg'?'selected':''}>kg</option><option value="lb" ${db.settings.unit==='lb'?'selected':''}>lb</option></select></div><p>Set the weight unit for each machine. Barbell weights may vary by gym.</p></div>
    <div class="panel"><h2>Backup & restore</h2><p>Save your records outside Safari. Restore them anytime.</p><div class="card-actions"><button class="btn primary" data-action="export">Export backup</button><button class="btn" data-action="import">Import backup</button></div><div class="warning">iPhone browser storage can be cleared. Export backups regularly. Sign in under Cloud Sync to synchronize devices.</div></div>
    <section class="panel program-pdf-panel"><h2>Workout Plan PDF</h2>
      <p>Version 28 | 3 days | 44 weekly working sets.</p>
      <div class="card-actions">
        <button type="button" class="btn primary" data-action="viewPlan" aria-label="View workout plan inside Liftbook">View in Liftbook</button>
        <a class="btn" href="./workout-plan.pdf?v=28" download="Liftbook_Workout_Plan_v28.pdf" aria-label="Download workout plan PDF">Download PDF</a>
      </div>
      <p class="note">Keep this PDF separately. Future routine changes will update the app and downloadable plan together.</p>
    </section>
    <div class="panel"><h2>About your plan</h2><div class="stat-row"><span>Working sets per week</span><span class="value">${getSetCount()} + 1 optional</span></div><div class="stat-row"><span>Workout days</span><span class="value">3</span></div><div class="stat-row"><span>Routine source</span><span class="value">Your v28 PDF</span></div><p>Your plan includes rep ranges, RIR targets, and rest times. These defaults don't change when you log a session.</p><button class="btn small" data-action="help">Install on iPhone</button></div>
    <div class="panel"><h2>Danger zone</h2><p>Delete all branches, machines, and history from this device.</p><button class="btn danger" data-action="clearAll">Erase all data</button></div>`;
}

let planViewerMode='pdf';
const PLAN_PDF_URL='./workout-plan.pdf?v=28';
const PLAN_DOWNLOAD_NAME='Liftbook_Workout_Plan_v28.pdf';
function planRestLabel(seconds) {
  return seconds ? (seconds%60===0 ? seconds/60+' min' : seconds+' sec') : 'As needed';
}
function planReadableContent() {
  return DAYS.map(day=>{
    const items=EXERCISES.filter(ex=>ex.day===day);
    return '<section class="plan-day-block"><h3>Day '+day+'</h3>'
      +'<div class="plan-day-items">'
      +items.map(ex=>'<div class="plan-exercise-row"><strong>'+esc(ex.name)+'</strong>'
        +'<span>'+esc(ex.optional?'1 optional set · max clean reps':ex.sets+' sets × '+ex.min+'–'+ex.max+' reps')
        +' · '+esc(ex.rir)+' RIR · Rest: '+esc(planRestLabel(ex.rest))+'</span></div>').join('')
      +'</div></section>';
  }).join('')+'<p class="note">The PDF view includes weekly muscle coverage and execution notes.</p>';
}
function renderPlanViewer() {
  const root=$('#planViewerRoot');
  if(!root)return;
  root.innerHTML=`<section class="plan-viewer-shell" role="dialog" aria-modal="true" aria-labelledby="planViewerTitle">
    <div class="plan-viewer-top">
      <button class="plan-back" type="button" data-action="closePlan" aria-label="Close workout plan">← Back</button>
      <div class="plan-viewer-title"><strong id="planViewerTitle">Workout Plan</strong><small>Version 28</small></div>
      <a class="btn small plan-download" href="${PLAN_PDF_URL}" download="${PLAN_DOWNLOAD_NAME}">Download PDF</a>
    </div>
    <div class="plan-viewer-modes" aria-label="Plan display format">
      <button class="plan-mode ${planViewerMode==='pdf'?'selected':''}" type="button" data-action="planPdf" aria-pressed="${planViewerMode==='pdf'}">PDF view</button>
      <button class="plan-mode ${planViewerMode==='text'?'selected':''}" type="button" data-action="planText" aria-pressed="${planViewerMode==='text'}">Readable view</button>
    </div>
    <div class="plan-viewer-body">
    ${planViewerMode==='pdf'
      ? '<iframe class="plan-pdf-frame" title="Workout plan version 28 PDF" src="'+PLAN_PDF_URL+'#view=FitH" loading="eager"></iframe><p class="plan-reader-hint">If PDF pages do not scroll on iPhone, choose Readable view.</p>'
      : '<div class="plan-readable">'+planReadableContent()+'</div>'}
    </div>
  </section>`;
}
function openPlanViewer() {
  planViewerMode='pdf';
  document.body.classList.add('plan-viewer-open');
  renderPlanViewer();
  $('#planViewerRoot')?.querySelector('[data-action="closePlan"]')?.focus();
}
function closePlanViewer() {
  const root=$('#planViewerRoot');
  if(root)root.innerHTML='';
  document.body.classList.remove('plan-viewer-open');
  const button=document.querySelector('[data-action="viewPlan"]');
  if(button)button.focus();
}

function render(resetScroll=false){
  const view=$('#view');
  view.innerHTML=tab==='workout'?viewWorkout():tab==='history'?viewHistory():tab==='equipment'?viewEquipment():viewSettings();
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
function machineModal(exId=null, eqId=null){
  const old=db.equipment.find(e=>e.id===eqId);
  const ex=old?.exerciseId||exId||UNIQUE_EXERCISES[0].id;
  modal(`<form id="machineForm" data-edit-id="${esc(eqId||'')}"><h2>${old?'Edit equipment':'Add equipment'}</h2><p>Each machine gets its own load history.</p><label for="machineEx">Exercise</label><select id="machineEx" ${old?'disabled':''}>${UNIQUE_EXERCISES.map(x=>`<option value="${esc(x.id)}" ${x.id===ex?'selected':''}>${esc(x.name)}</option>`).join('')}</select><label for="machineName">Machine or equipment name</label><input id="machineName" required maxlength="100" placeholder="e.g. Matrix Leg Press #2" value="${esc(old?.name||'')}"><label for="machineUnit">Weight unit shown on equipment</label><select id="machineUnit"><option value="kg" ${equipmentUnit(old)==='kg'?'selected':''}>kg</option><option value="lb" ${equipmentUnit(old)==='lb'?'selected':''}>lb</option></select><label for="machineNotes">Settings / identifying notes</label><textarea id="machineNotes" maxlength="600" rows="3" placeholder="e.g. Blue machine, seat setting 4, 20 kg bar">${esc(old?.notes||'')}</textarea>${old?`<div class="row between" style="margin-top:14px"><span class="tiny muted">Archive profile to hide it from workouts.</span><button type="button" class="btn small danger" data-action="archiveMachine" data-eqid="${esc(old.id)}">Archive</button></div>`:''}${modalActions(old?'Save changes':'Add equipment')}</form>`);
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
  if(field==='reps'&&value!==''&&(+value<0||+value>99||!Number.isInteger(+value)))return;
  if(field==='weight'){
    const enteredUnit=target.dataset.unit;
    if(!['kg','lb'].includes(enteredUnit)||(value!==''&&(!Number.isFinite(+value)||+value<0||+value>100000)))return;
    const storedUnit=equipmentUnit(db.equipment.find(eq=>eq.id===entry.equipId));
    const kg=toKg(value,enteredUnit);
    entry.sets[i].weight=value===''?'':fromKg(kg,storedUnit);
    const otherUnit=enteredUnit==='kg'?'lb':'kg';
    const other=target.closest('.set-line')?.querySelector('[data-set-input="weight"][data-unit="'+otherUnit+'"]');
    if(other)other.value=value===''?'':fromKg(kg,otherUnit);
  }else entry.sets[i].reps=value;
  saveDB();
  const line=target.closest('.set-line');
  line?.classList.toggle('complete',Number(entry.sets[i].reps)>0);
  const completed=completedInDraft();
  const total=EXERCISES.filter(x=>x.day===db.day&&!x.optional).reduce((n,x)=>n+x.sets,0);
  const chip=$('#completeChip');
  if(chip)chip.textContent=`${completed} / ${total} sets`;
}
function switchEquipment(exId, equipId){const ex=getEx(exId);const machines=getEquipList(exId);if(!ex||!machines.some(x=>x.id===equipId))return;const entry=getDraftEntry(ex);if(entry.equipId===equipId)return;if(entry.sets.some(s=>Number(s.reps)>0)&&!confirm('Switching equipment clears the current entries for this exercise. Continue?')){render();return;}entry.equipId=equipId;entry.sets=preparedSets(ex,equipId);saveDB();render();}
function saveSession(){if(allBranches){toast('Select a branch before logging workouts.');return;}if(!validWorkoutDate(workoutDate)){toast('Choose a valid workout date, not in the future.');return;}const draft=getDraft();const logs=[];for(const ex of EXERCISES.filter(x=>x.day===db.day)){const entry=draft.entries[ex.id];if(!entry)continue;const sets=entry.sets.filter(s=>s.reps!==''&&Number.isInteger(+s.reps)&&+s.reps>0).map(s=>({weightKg:toKg(s.weight,equipmentUnit(db.equipment.find(eq=>eq.id===entry.equipId))),reps:+s.reps}));if(sets.length)logs.push({exId:ex.id,equipId:entry.equipId,sets});}
  if(!logs.length){toast('Enter reps for at least one set.');return;}
  const planned=EXERCISES.filter(x=>x.day===db.day&&!x.optional).reduce((s,x)=>s+x.sets,0);
  const completed=logs.filter(x=>x.exId!=='pull-up-optional').reduce((s,x)=>s+x.sets.length,0);
  if(completed<planned&&!confirm(`Only ${completed} of ${planned} planned sets are logged. Save this partial workout?`))return;
  db.sessions.push({id:uid(),gymId:db.currentGymId,day:db.day,date:workoutDate,createdAt:new Date().toISOString(),logs});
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
  if(event.target.id==='modalBackdrop'){closeModal();return;}
  const button=event.target.closest('[data-action]');if(!button)return;
  const a=button.dataset.action;
  if(a==='day'){db.day=Number(button.dataset.day);saveDB();render(true);}
  else if(a==='addGym')addGymModal();
  else if(a==='renameGym')addGymModal(button.dataset.gymid);
  else if(a==='addMachine'){if(allBranches){toast('Select a branch to add equipment.');return;}machineModal(button.dataset.exid);}
  else if(a==='editMachine')machineModal(null,button.dataset.eqid);
  else if(a==='closeModal')closeModal();
  else if(a==='help')showHelp();
  else if(a==='viewPlan')openPlanViewer();
  else if(a==='closePlan')closePlanViewer();
  else if(a==='planPdf'){planViewerMode='pdf';renderPlanViewer();}
  else if(a==='planText'){planViewerMode='text';renderPlanViewer();}
  else if(a==='clearDraft'){if(allBranches)return;if(confirm('Clear entered reps and weights for this day?')){delete db.drafts[draftKey()];saveDB();render();toast('Draft cleared.');}}
  else if(a==='saveSession')saveSession();
  else if(a==='export')exportData();
  else if(a==='import')$('#importFile').click();
  else if(a==='deleteSession'){if(confirm('Delete this workout permanently?')){db.sessions=db.sessions.filter(x=>x.id!==button.dataset.session);saveDB();render();toast('Workout deleted.');}}
  else if(a==='archiveMachine'){const eq=db.equipment.find(x=>x.id===button.dataset.eqid);if(eq&&confirm('Archive this machine? Its history remains saved.')){eq.archived=true;const remaining=getEquipList(eq.exerciseId,eq.gymId);if(!remaining.length){const ex=getEx(eq.exerciseId);db.equipment.push({id:uid(),gymId:eq.gymId,exerciseId:eq.exerciseId,name:ex.kind==='Machine'?'Default machine':'Default equipment',unit:db.settings.unit,notes:'',archived:false});}saveDB();closeModal();render();}}
  else if(a==='clearAll'){const answer=prompt('Type DELETE to permanently erase local workout data');if(answer==='DELETE'){db=initialDB();saveDB();tab='workout';render(true);toast('All local records erased.');}}
}
function handleChange(event){const target=event.target;if(target.id==='workoutDate'){if(validWorkoutDate(target.value)){workoutDate=target.value;workoutDateCustomized=workoutDate!==today();render();}else{target.value=workoutDate;toast('Choose a valid workout date, not in the future.');}return;}if(target.id==='gymSelect'){if(tab==='history'){if(target.value===ALL_BRANCHES||db.gyms.some(g=>g.id===target.value))historyBranchSelection=target.value;}else if(target.value===ALL_BRANCHES){allBranches=true;}else if(db.gyms.some(g=>g.id===target.value)){allBranches=false;db.currentGymId=target.value;saveDB();}render();return;}if(target.id==='unitSelect'){const next=target.value;if(next!== 'kg' && next !== 'lb')return; db.settings.unit=next;saveDB();render();return;}
 if(target.dataset.equip){switchEquipment(target.dataset.equip,target.value);return;}
 if(target.dataset.setInput)updateSetInput(target);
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
function handleSubmit(event){const form=event.target;if(form.id==='gymForm'){event.preventDefault();const val=$('#gymName').value.trim();if(!val)return;const old=db.gyms.find(g=>g.id===form.dataset.editId);if(old)old.name=val;else{const x={id:uid(),name:val};db.gyms.push(x);db.currentGymId=x.id;allBranches=false;}saveDB();closeModal();render();toast(old?'Branch renamed.':'Gym branch created.');}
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
    }else{
      const x={id:uid(),gymId:db.currentGymId,exerciseId:exId,name,notes,unit,archived:false};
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
document.addEventListener('keydown',event=>{if(event.key==='Escape' && document.body.classList.contains('plan-viewer-open'))closePlanViewer();});
document.addEventListener('change',handleChange);
document.addEventListener('input',handleInput);
document.addEventListener('submit',handleSubmit);
$('#importFile').addEventListener('change',async event=>{const file=event.target.files?.[0];if(!file)return;try{if(file.size>20*1024*1024)throw new Error('Backup too large');const input=JSON.parse(await file.text());const valid=validateBackup(input);if(!confirm(`Replace local data with this backup containing ${valid.sessions.length} workouts?`))return;db=valid;saveDB();tab='workout';render(true);toast('Backup imported.');}catch(err){toast(`Import failed: ${err.message}`);}finally{event.target.value='';}});
window.addEventListener('storage',e=>{if(e.key===KEY){db=loadDB();render();}});
render();
if('serviceWorker'in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(err=>console.warn('Offline install unavailable',err)));}