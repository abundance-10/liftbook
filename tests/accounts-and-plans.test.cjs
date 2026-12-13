'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const app=fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8');
const cloud=fs.readFileSync(path.join(__dirname,'..','cloud-sync.js'),'utf8');
const male=fs.readFileSync(path.join(__dirname,'..','plan.js'),'utf8');
const female=fs.readFileSync(path.join(__dirname,'..','female-plan.js'),'utf8');

function between(source,start,end){
 const a=source.indexOf(start),b=source.indexOf(end,a+start.length);
 assert.ok(a>=0&&b>a,'Missing source block '+start);
 return source.slice(a,b);
}
const {ORIGINAL_EXERCISES,FEMALE_EXERCISES}=new Function(
 between(app,'const ORIGINAL_EXERCISES = [','const $ =')+
 'return {ORIGINAL_EXERCISES,FEMALE_EXERCISES};'
)();

test('Each account plan has its own 3-day training routine',()=>{
 const sets=items=>[1,2,3].map(day=>items.filter(x=>x.day===day&&!x.optional).reduce((n,x)=>n+x.sets,0));
 assert.deepEqual(sets(ORIGINAL_EXERCISES),[14,14,16]);
 assert.deepEqual(sets(FEMALE_EXERCISES),[14,12,14]);
 assert.equal(FEMALE_EXERCISES.filter(x=>x.optional).length,1);
 assert.equal(FEMALE_EXERCISES.find(x=>x.id==='hip-thrust').day,1);
 assert.equal(FEMALE_EXERCISES.find(x=>x.id==='goblet-squat-bench').day,1);
 assert.equal(FEMALE_EXERCISES.find(x=>x.id==='leg-curl').day,3);
});
test('Male and female previews and PDF exports use distinct source arrays',()=>{
 const w1={},w2={};
 const run=new Function('window','ORIGINAL_EXERCISES','FEMALE_EXERCISES','DAYS','esc',male);
 const runHer=new Function('window','ORIGINAL_EXERCISES','FEMALE_EXERCISES','DAYS','esc',female);
 run(w1,ORIGINAL_EXERCISES,FEMALE_EXERCISES,[1,2,3],String);
 runHer(w2,ORIGINAL_EXERCISES,FEMALE_EXERCISES,[1,2,3],String);
 for(const [plan,items] of [[w1.LiftbookPlan,ORIGINAL_EXERCISES],[w2.LiftbookFemalePlan,FEMALE_EXERCISES]]){
   const days=plan.days();
   for(const day of [1,2,3])
     assert.deepEqual(days.find(x=>x.day===day).exercises.map(x=>x.id),items.filter(x=>x.day===day).map(x=>x.id));
   const pdf=plan.createPdf();
   assert.match(pdf,/^%PDF-1\.4/);
   assert.ok(pdf.includes('%%EOF'));
 }
 assert.equal(w2.LiftbookFemalePlan.profile[0][1],'30yo Female');
 assert.equal(w1.LiftbookPlan.profile[0][1],'32yo Male');
 assert.match(w2.LiftbookFemalePlan.render(),/40 working sets/);
});
test('The actual UI hides personal tabs when signed out',()=>{
 const renderCode=between(app,'function render(resetScroll=false){','function modal(inner){');
 const view={innerHTML:''};
 const document={querySelectorAll:()=>[]};
 const window={liftbookCloud:{canAccessPersonal:()=>false,renderStatus:()=>{}},
   LiftbookPlan:{render:()=>'<div>PUBLIC ORIGINAL PLAN</div>'},
   LiftbookFemalePlan:{render:()=>'<div>PUBLIC FEMALE PLAN</div>'},
   scrollTo:()=>{}};
 function build(tab,previewRoutine='original'){
   return new Function('tab','previewRoutine','window','document','$',
     'hideUnusedPlaceholderGyms','normalizeStandardEquipmentNames','saveDB',
     'viewWorkout','viewHistory','viewEquipment','viewSettings',
     renderCode+'\nreturn render;'
   )(tab,previewRoutine,window,document,()=>view,()=>false,()=>false,()=>{},
     ()=>{throw Error('Personal workout rendered while logged out');},
     ()=>{throw Error('Personal history rendered while logged out');},
     ()=>{throw Error('Shared catalog rendered while logged out');},
     ()=>{throw Error('Private settings rendered while logged out');});
 }
 for(const tab of ['workout','history','equipment']){
   build(tab)();
   assert.match(view.innerHTML,/Sign in to Liftbook/);
 }
 build('settings')();
 assert.match(view.innerHTML,/id="cloudPanel"/);
 build('plan')();
 assert.match(view.innerHTML,/PUBLIC ORIGINAL PLAN/);
 build('plan','female')();
 assert.match(view.innerHTML,/PUBLIC FEMALE PLAN/);
});
test('Personal cloud replication excludes shared gyms and machines',()=>{
 const recordsSource=between(cloud,'  function records() {','  function applyRecord(');
 const db={
  gyms:[{id:'shared-gym'}],equipment:[{id:'shared-eq'}],
  sessions:[{id:'personal-session'}],
  drafts:{'gym|1':{entries:{}}}
 };
 const records=new Function('db','compound',recordsSource+'\nreturn records;')(
   db,(type,id)=>type+'|'+id);
 assert.deepEqual(Object.keys(records()).sort(),['draft|gym|1','session|personal-session']);
 assert.match(cloud,/record_type=in\.\(session,draft\)/);
 assert.match(cloud,/liftbook_shared_catalog/);
 assert.match(cloud,/liftbook_shared_members/);
});
test('Switching accounts isolates locally stored records',()=>{
 const accountSource=between(app,'function activateAccount(id,isOwner){','let tab=');
 const stored=new Map([['liftbook.local.v1',JSON.stringify({sessions:[{id:'original'}],settings:{routine:'original'}})]]);
 const localStorage={
  getItem:key=>stored.get(key)||null,
  setItem:(key,value)=>stored.set(key,value)
 };
 const expandedHistorySessions={clear:()=>{}},expandedWorkoutHistory={clear:()=>{}};
 const harness=new Function('localStorage','expandedHistorySessions','expandedWorkoutHistory',accountSource.replace(
   'function applySharedCatalog(rows){','function applySharedCatalog(rows){')+
   '\nreturn {activateAccount,lockPersonalRecords,current:()=>({KEY,db,activeUserId,activeRoutine})};'
 );
 // Reproduce account storage dependencies without copying any real user data.
 const scoped='let KEY="liftbook.local.v1",activeUserId=null,activeRoutine="original",previewRoutine="original",db={};'
  +'let allBranches=false,historyBranchSelection="",workoutSearch="",machineSearch="";'
  +'const LEGACY_KEY="liftbook.local.v1",ACCOUNT_KEY_PREFIX="liftbook.account.v2.",ALL_BRANCHES="all";'
  +'function initialDB(){return {sessions:[],gyms:[],equipment:[],drafts:{},settings:{routine:"female"}};}'
  +'function loadDB(){return JSON.parse(localStorage.getItem(KEY)||"null")||initialDB();}'
  +'function chooseRoutine(name){activeRoutine=name;}'
  +accountSource
  +'\nreturn {activateAccount,lockPersonalRecords,current:()=>({KEY,db,activeUserId,activeRoutine})};';
 const manager=new Function('localStorage','expandedHistorySessions','expandedWorkoutHistory','saveDB',scoped)(
    localStorage,expandedHistorySessions,expandedWorkoutHistory,()=>{});
 manager.activateAccount('owner',true);
 assert.equal(manager.current().db.sessions[0].id,'original');
 assert.equal(manager.current().activeRoutine,'original');
 manager.activateAccount('member',false);
 assert.equal(manager.current().db.sessions.length,0);
 assert.equal(manager.current().activeRoutine,'female');
 assert.notEqual(manager.current().KEY,'liftbook.account.v2.owner');
 manager.lockPersonalRecords();
 assert.equal(manager.current().activeUserId,null);
 manager.activateAccount('owner',true);
 assert.equal(manager.current().db.sessions[0].id,'original');
 assert.ok(stored.has('liftbook.local.v1'),'Old account backup retained');
});
test('Only workspace members can access private tabs',()=>{
 assert.match(cloud,/canAccessPersonal:\(\)=>!!auth&&accessReady/);
 assert.match(cloud,/joinSharedGymsForm/);
 assert.match(cloud,/liftbook_join_workspace/);
 assert.match(cloud,/storeAuth\(null\)/);
 assert.match(cloud,/tab='settings';[\s\S]*?render\(true\)/);
});


test('Offline access needs a saved authenticated account and workspace',()=>{
 const source=between(cloud,'  function resumeOfflineAccount(){','  function hasFocusedEditor() {');
 function run(auth,cache){
   const entries=new Map(Object.entries(cache));
   const localStorage={getItem:key=>entries.get(key)||null};
   const db={gyms:[{id:'shared',name:'YOLO'}]};
   let activations=0,renders=0;
   const window={liftbookApp:{activateAccount:()=>{activations++;}}};
   const factory=new Function('auth','localStorage','window','db','render',
     'const MEMBERSHIP_CACHE_PREFIX="liftbook.workspace.member.v1.";\n'
       +'let sharedWorkspace=null,sharedRole=null,ownerInviteCode="",accessReady=false,accountChecking=true;\n'
       +source+'\nreturn {run:resumeOfflineAccount,state:()=>({sharedWorkspace,accessReady,activations:unused})};');
   // Tests use the real function body with independent state.
   const runtime=new Function('auth','localStorage','window','db','render',
     'const MEMBERSHIP_CACHE_PREFIX="liftbook.workspace.member.v1.";\n'
      +'let sharedWorkspace=null,sharedRole=null,ownerInviteCode="",accessReady=false,accountChecking=true;\n'
      +source+'\nreturn {resumeOfflineAccount,state:()=>({sharedWorkspace,accessReady})};'
   )(auth,localStorage,window,db,()=>{renders++;});
   return {allowed:runtime.resumeOfflineAccount(),...runtime.state(),activations,renders};
 }
 const accountId='member';
 const data={
   ['liftbook.workspace.member.v1.'+accountId]:JSON.stringify({workspace_id:'workspace',role:'member'}),
   ['liftbook.account.v2.'+accountId]:JSON.stringify({sessions:[],gyms:[{id:'shared'}]})
 };
 assert.equal(run(null,data).allowed,false);
 assert.equal(run({user:{id:accountId}},{}).allowed,false);
 const accepted=run({user:{id:accountId}},data);
 assert.equal(accepted.allowed,true);
 assert.equal(accepted.accessReady,true);
 assert.equal(accepted.sharedWorkspace,'workspace');
 assert.equal(accepted.activations,1);
 assert.equal(accepted.renders,1);
});

test('Female v8 uses the approved order, 6–8 reps and three RIR',()=>{
 const ids=[
  ['machine-chest','hip-thrust','incline-db','goblet-squat-bench','overhead-triceps','pallof-press','rope-pushdown'],
  ['wide-grip-cable-row','calf-raise','lat-pulldown','cable-row','db-curl','assisted-pull-up','hammer-curl'],
  ['leg-press','db-shoulder-press','rdl','db-lateral','leg-extension','reverse-pec','leg-curl']
 ];
 assert.deepEqual([1,2,3].map(day=>FEMALE_EXERCISES.filter(x=>x.day===day).map(x=>x.id)),ids);
 assert.ok(FEMALE_EXERCISES.every(ex=>ex.min===6&&ex.max===8&&ex.rir==='3'&&ex.sets===(ex.optional?1:2)));
 assert.ok(FEMALE_EXERCISES.every(ex=>!/\b(?:DB|Classic|Seated)\b/i.test(ex.name)));
 const pallof=FEMALE_EXERCISES.find(ex=>ex.id==='pallof-press');
 assert.equal(pallof.perSide,true);
 assert.equal(pallof.rest,90);
 const assist=FEMALE_EXERCISES.find(ex=>ex.id==='assisted-pull-up');
 assert.equal(assist.optional,true);
 assert.equal(assist.assisted,true);
 assert.equal(assist.kind,'Machine');
 assert.ok(ORIGINAL_EXERCISES.some(ex=>ex.id==='ohp'&&ex.kind==='Barbell'));
 assert.ok(!FEMALE_EXERCISES.some(ex=>['ohp','cable-lateral','bent-row','pull-up-optional','squat-variation'].includes(ex.id)));
 const scope=between(app,'const ORIGINAL_EXERCISES = [','const $ =');
 const lookup=between(app,'const getEx =','function initialDB(){');
 const find=new Function(scope+lookup+'chooseRoutine("female");return getEx;')();
 assert.equal(find('squat-variation').name,'Any Squat Variation');
 assert.equal(find('ohp').name,'Barbell Overhead Press');
 assert.equal(find('cable-lateral').name,'Cable Low Lateral Raise');
 assert.equal(find('db-shoulder-press').name,'Dumbbell Shoulder Press');
 const w={};new Function('window','FEMALE_EXERCISES','DAYS','esc',female)(w,FEMALE_EXERCISES,[1,2,3],String);
 assert.equal(w.LiftbookFemalePlan.version,'female-v8');
 assert.match(w.LiftbookFemalePlan.render(),/2 sets x 6-8 reps per side/);
 assert.match(w.LiftbookFemalePlan.render(),/1 optional set x 6-8 reps/);
 assert.ok(!w.LiftbookFemalePlan.createPdf().includes('(44 sets)'));
});
