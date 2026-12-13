'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

const cloud=fs.readFileSync(path.join(__dirname,'..','cloud-sync.js'),'utf8');
const app=fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8');
function extract(text,start,end){
  const a=text.indexOf(start);
  const b=text.indexOf(end,a+start.length);
  assert.ok(a>=0&&b>a,'Missing source: '+start);
  return text.slice(a,b);
}
const syncSource=extract(cloud,'  async function syncSharedCatalog(){','  async function setupAccount(){');
const copy=value=>JSON.parse(JSON.stringify(value));
const key=(type,id)=>type+'|'+id;
const unpack=str=>({type:str.split('|')[0],id:str.slice(str.indexOf('|')+1)});
const hash=value=>JSON.stringify(value);
const BASE_GYM={id:'gym1',name:'YOLO'};
const BASE_MACHINE={id:'default1',gymId:'gym1',exerciseId:'leg-press',name:'Default machine',unit:'kg',archived:false};

function workspace(){
  const remote=new Map([
    [key('gym','gym1'),copy(BASE_GYM)],
    [key('equipment','default1'),copy(BASE_MACHINE)]
  ]);
  let calls=0;
  function client(id,role,options={}){
    const db={
      gyms:copy(options.gyms||[{id:'placeholder-'+id,name:'My Gym'}]),
      equipment:copy(options.equipment||[{id:'auto-'+id,gymId:'placeholder-'+id,exerciseId:'leg-press',name:'Default machine'}]),
      sessions:copy(options.sessions||[]),drafts:copy(options.drafts||{})
    };
    const storage=new Map();
    const shadowKey='shared-workspace.'+id;
    let fail=false,afterWrite=null;
    const auth={user:{id}};
    const localStorage={
      getItem:k=>storage.has(k)?storage.get(k):null,
      setItem:(k,v)=>storage.set(k,v)
    };
    const readLocalCatalog=()=>{
      const result={};
      for(const g of db.gyms)result[key('gym',g.id)]=copy(g);
      for(const eq of db.equipment)result[key('equipment',eq.id)]=copy(eq);
      return result;
    };
    const readSharedShadow=()=>JSON.parse(storage.get(shadowKey)||'{}');
    const fetchSharedCatalog=async()=>[...remote].map(([k,payload])=>({
      record_type:unpack(k).type,record_id:unpack(k).id,payload:copy(payload)
    }));
    const sendCatalog=async entries=>{
      calls++;
      if(fail){fail=false;throw new Error('Network unavailable');}
      for(const entry of entries)remote.set(key(entry.type,entry.id),copy(entry.payload));
      if(afterWrite){const callback=afterWrite;afterWrite=null;callback(db);}
    };
    const window={liftbookApp:{applySharedCatalog:rows=>{
      const gyms=rows.filter(r=>r.record_type==='gym'&&!r.payload._deleted).map(r=>copy(r.payload));
      const equipment=rows.filter(r=>r.record_type==='equipment'&&!r.payload._deleted).map(r=>copy(r.payload));
      assert.ok(gyms.length,'Shared branches cannot disappear');
      db.gyms=gyms;db.equipment=equipment;
    }}};
    const sync=new Function(
      'auth','sharedWorkspace','fetchSharedCatalog','readLocalCatalog','readSharedShadow',
      'sendCatalog','localStorage','sharedShadowKey','compound','parseCompound','digest',
      'deletedDigest','sharedRole','window',
      syncSource+'\nreturn syncSharedCatalog;'
    )(auth,'workspace',fetchSharedCatalog,readLocalCatalog,readSharedShadow,sendCatalog,
      localStorage,()=>shadowKey,key,unpack,hash,'TOMBSTONE',role,window);
    return {
      db,sync,
      failNext:()=>{fail=true;},
      onWrite:fn=>{afterWrite=fn;},
      hasShadow:()=>storage.has(shadowKey),
      shadow:()=>readSharedShadow(),
      uploads:()=>calls
    };
  }
  return {remote,client};
}

test('Member first login imports shared catalog without uploading placeholders',async()=>{
  const w=workspace(),member=w.client('partner','member');
  await member.sync();
  assert.deepEqual(member.db.gyms,[BASE_GYM]);
  assert.deepEqual(member.db.equipment,[BASE_MACHINE]);
  assert.equal(member.uploads(),0);
  assert.equal(w.remote.size,2);
  assert.equal(member.hasShadow(),true);
});

test('Member can add equipment, owner sees it, and personal sessions stay separate',async()=>{
  const w=workspace();
  const owner=w.client('owner','owner',{gyms:[BASE_GYM],equipment:[BASE_MACHINE],
    sessions:[{id:'owner-private',logs:[{exId:'leg-press',sets:[{weightKg:100,reps:6}]}]}]});
  const partner=w.client('partner','member');
  await owner.sync();await partner.sync();
  const added={id:'member-machine',gymId:'gym1',exerciseId:'leg-press',
    name:'Matrix Leg Press Machine',unit:'kg',notes:'Seat 4',
    archived:false,explicitlyAdded:true};
  partner.db.equipment.push(copy(added));
  await partner.sync();
  assert.deepEqual(w.remote.get('equipment|member-machine'),added);
  assert.equal(partner.shadow()['equipment|member-machine'],hash(added));
  await owner.sync();
  assert.deepEqual(owner.db.equipment.find(eq=>eq.id===added.id),added);
  assert.equal(partner.db.sessions.length,0);
  assert.equal(owner.db.sessions.length,1);
  assert.equal(owner.db.sessions[0].id,'owner-private');
});

test('Both users can rename and edit the same shared equipment',async()=>{
  const w=workspace(),owner=w.client('owner','owner',{gyms:[BASE_GYM],equipment:[BASE_MACHINE]});
  const partner=w.client('partner','member');
  await owner.sync();await partner.sync();
  partner.db.equipment[0].notes='Seat height 4';
  await partner.sync();await owner.sync();
  assert.equal(owner.db.equipment[0].notes,'Seat height 4');
  owner.db.equipment[0].name='Default machine, updated';
  await owner.sync();await partner.sync();
  assert.equal(partner.db.equipment[0].name,'Default machine, updated');
});

test('Both users can add branches after their catalogs are initialized',async()=>{
  const w=workspace(),owner=w.client('owner','owner',{gyms:[BASE_GYM],equipment:[BASE_MACHINE]});
  const partner=w.client('partner','member');
  await owner.sync();await partner.sync();
  partner.db.gyms.push({id:'gym2',name:'Courtyard SS15'});
  await partner.sync();
  await owner.sync();
  assert.equal(owner.db.gyms.some(g=>g.id==='gym2'),true);
  owner.db.gyms.push({id:'gym3',name:'Sunway Geo'});
  await owner.sync();
  await partner.sync();
  assert.equal(partner.db.gyms.some(g=>g.id==='gym3'),true);
});

test('Failed upload keeps local machine and retries without corrupting its shadow',async()=>{
  const w=workspace(),member=w.client('partner','member');
  await member.sync();
  member.db.equipment.push({id:'retry',gymId:'gym1',exerciseId:'leg-press',
    name:'Retry Machine',explicitlyAdded:true});
  const before=copy(member.shadow());
  member.failNext();
  await assert.rejects(member.sync(),/Network unavailable/);
  assert.equal(w.remote.has('equipment|retry'),false);
  assert.deepEqual(member.shadow(),before);
  assert.equal(member.db.equipment.some(eq=>eq.id==='retry'),true);
  await member.sync();
  assert.equal(w.remote.has('equipment|retry'),true);
});

test('In-flight additions survive the sync and upload on the next pass',async()=>{
  const w=workspace(),member=w.client('partner','member');
  await member.sync();
  member.db.equipment.push({id:'first',gymId:'gym1',exerciseId:'leg-press',
    name:'First New Machine',explicitlyAdded:true});
  member.onWrite(db=>db.equipment.push({id:'second',gymId:'gym1',exerciseId:'leg-press',
    name:'Second New Machine',explicitlyAdded:true}));
  await member.sync();
  assert.equal(member.db.equipment.some(eq=>eq.id==='second'),true);
  assert.equal(w.remote.has('equipment|second'),false);
  assert.equal('equipment|second' in member.shadow(),false);
  await member.sync();
  assert.equal(w.remote.has('equipment|second'),true);
});

test('First-time owner keeps existing unpublished equipment',async()=>{
  const w=workspace(),owner=w.client('owner','owner',{
    gyms:[BASE_GYM],
    equipment:[BASE_MACHINE,{id:'existing-owner',gymId:'gym1',
      exerciseId:'leg-press',name:'Legacy Machine',explicitlyAdded:true}]
  });
  await owner.sync();
  assert.equal(w.remote.has('equipment|existing-owner'),true);
  assert.equal(owner.db.equipment.some(eq=>eq.id==='existing-owner'),true);
});

test('Explicit machine additions show immediately, not unrelated auto-created profiles',()=>{
  const exercises=new Function(extract(app,'const ORIGINAL_EXERCISES = [','const FEMALE_EXERCISES=[')+'return ORIGINAL_EXERCISES;')();
  const renderSource=extract(app,'function renderEquipmentResults()','function viewEquipment(){');
  const db={
    currentGymId:'gym1',
    gyms:[BASE_GYM],
    equipment:[
      {id:'auto',gymId:'gym1',exerciseId:'leg-press',name:'Ghost Auto Machine'},
      {id:'added',gymId:'gym1',exerciseId:'leg-press',name:'Manually Added Machine',explicitlyAdded:true},
      BASE_MACHINE
    ]
  };
  const render=new Function('db','machineSearch','allBranches','getEx','esc','equipmentHasSavedWorkouts',
    'normalizeMachine','lastLog','displayWeight','EXERCISES',
    renderSource+'\nreturn renderEquipmentResults;'
  )(db,'',false,id=>exercises.find(ex=>ex.id===id),String,()=>false,
    value=>String(value||'').toLowerCase(),()=>null,()=>'',exercises);
  const markup=render();
  assert.ok(markup.includes('Manually Added Machine'));
  assert.ok(markup.includes('Default machine'));
  assert.ok(!markup.includes('Ghost Auto Machine'));
  assert.match(app,/explicitlyAdded:true/);
  assert.match(app,/old\.explicitlyAdded=true/);
});

test('A received shared update signals rendering without changing private history',()=>{
  const src=extract(app,'function applySharedCatalog(rows){','let tab=');
  const db={currentGymId:'gym1',
    gyms:[BASE_GYM],equipment:[BASE_MACHINE],
    sessions:[{id:'owner-only',logs:[]}],drafts:{'gym1|1':{entries:{}}}};
  let saves=0;
  const apply=new Function('db','saveDB',src+'\nreturn applySharedCatalog;')(db,()=>{saves++;});
  const newMachine={id:'partner-machine',gymId:'gym1',exerciseId:'leg-press',
    name:'Machine Added by Partner',explicitlyAdded:true};
  const updates=[
    {record_type:'gym',payload:BASE_GYM},
    {record_type:'equipment',payload:BASE_MACHINE},
    {record_type:'equipment',payload:newMachine}
  ];
  assert.equal(apply(updates),true);
  assert.equal(db.equipment.some(eq=>eq.id==='partner-machine'),true);
  assert.equal(saves,1);
  assert.equal(db.sessions[0].id,'owner-only');
  assert.equal(apply(updates),false);
  assert.equal(saves,1);
});

test('Cloud updates refresh without interrupting active form inputs',()=>{
  assert.match(cloud,/const catalogChanged=window\.liftbookApp\.applySharedCatalog\(records\)/);
  assert.match(cloud,/if\(catalogChanged&&accessReady\)/);
  assert.match(cloud,/if\(hasFocusedEditor\(\)\)catalogRenderPending=true/);
  assert.match(cloud,/if\(catalogRenderPending&&auth&&accessReady\)/);
});


test('New users reach invitation entry without a membership error',async()=>{
 const source=extract(cloud,'  async function setupAccount(){','  function resumeOfflineAccount(){');
 const userId='new-partner';
 const storage=new Map([['liftbook.workspace.member.v1.'+userId,'stale workspace']]);
 const localStorage={
   getItem:k=>storage.get(k)||null,
   setItem:(k,v)=>storage.set(k,v),
   removeItem:k=>storage.delete(k)
 };
 const calls=[];
 const api=async url=>{
   calls.push(url);
   if(url.includes('/liftbook_shared_members?'))return [];
   throw Error('Unexpected endpoint '+url);
 };
 const window={liftbookApp:{activateAccount:(id,isOwner)=>calls.push(['activate',id,isOwner])}};
 let renders=0;
 const implementation=new Function(
   'auth','callApi','window','localStorage','syncSharedCatalog','render',
   'const MEMBERSHIP_CACHE_PREFIX="liftbook.workspace.member.v1.";\n'
   +'let sharedWorkspace=null,sharedRole=null,accessReady=false,ownerInviteCode="",accountChecking=true,tab="workout";\n'
   +source+'\nreturn {setupAccount,state:()=>({sharedWorkspace,accessReady,accountChecking,tab})};'
 )({user:{id:userId}},api,window,localStorage,async()=>{throw Error('Should not sync yet');},()=>renders++);
 await implementation.setupAccount();
 assert.equal(implementation.state().accessReady,false);
 assert.equal(implementation.state().accountChecking,false);
 assert.equal(implementation.state().tab,'settings');
 assert.equal(storage.has('liftbook.workspace.member.v1.'+userId),false);
 assert.equal(renders,1);
 assert.deepEqual(calls.at(-1),['activate','new-partner',false]);
});

test('Linked partner and owner store account-specific memberships correctly',async()=>{
 const source=extract(cloud,'  async function setupAccount(){','  function resumeOfflineAccount(){');
 for(const role of ['member','owner']){
   const userId='test-'+role;
   const storage=new Map();
   const localStorage={
     getItem:k=>storage.get(k)||null,
     setItem:(k,v)=>storage.set(k,v),
     removeItem:k=>storage.delete(k)
   };
   const calls=[];
   const api=async url=>{
     calls.push(url);
     if(url.includes('/liftbook_shared_members?'))
       return [{workspace_id:'workspace-1',role}];
     if(url.includes('/liftbook_shared_workspaces?'))
       return [{invite_code:'testing-invitation'}];
     throw Error('Unexpected endpoint '+url);
   };
   const window={liftbookApp:{activateAccount:(id,isOwner)=>calls.push(['activate',id,isOwner])}};
   let syncs=0,renders=0;
   const implementation=new Function(
     'auth','callApi','window','localStorage','syncSharedCatalog','render',
     'const MEMBERSHIP_CACHE_PREFIX="liftbook.workspace.member.v1.";\n'
     +'let sharedWorkspace=null,sharedRole=null,accessReady=false,ownerInviteCode="",accountChecking=true,tab="workout";\n'
     +source+'\nreturn {setupAccount,state:()=>({sharedWorkspace,sharedRole,accessReady,accountChecking,ownerInviteCode})};'
   )({user:{id:userId}},api,window,localStorage,async()=>{syncs++;},()=>renders++);
   await implementation.setupAccount();
   const state=implementation.state();
   assert.equal(state.accessReady,true);
   assert.equal(state.accountChecking,false);
   assert.equal(state.sharedWorkspace,'workspace-1');
   assert.equal(state.sharedRole,role);
   assert.equal(renders,1);
   assert.equal(syncs,1);
   assert.deepEqual(JSON.parse(storage.get('liftbook.workspace.member.v1.'+userId)),{
     workspace_id:'workspace-1',role
   });
   assert.equal(state.ownerInviteCode,role==='owner'?'testing-invitation':'');
 }
});
