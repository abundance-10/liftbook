/* Liftbook cloud sync: local-first, authenticated, per-record merging.
   Only publishable credentials appear in this public client. */
(function () {
  'use strict';
  const API = 'https://ezkajlxtbsadyitkapqn.supabase.co';
  const PUBLIC_KEY = 'sb_publishable_MVAt72wMQAfYupM1Hy2fMg_sZZJ8VqH';
  const AUTH_STORE = 'liftbook.auth.v1';
  const RECOVERY_REDIRECT = 'https://abundance-10.github.io/liftbook/';
  const SHADOW_PREFIX = 'liftbook.cloud.shadow.v1.';
  const TOMBSTONE = {_deleted:true};
  const TYPES = ['gym','equipment','session','draft'];
  let auth = readAuth();
  let active = false;
  let inFlight = false;
  let runAgain = false;
  let applying = false;
  let timer = null;
  let syncDeferred = false;
  let catalogRenderPending = false;
  let lastSuccess = '';
  let lastError = '';
  let sessionNotice = '';
  let sessionEmailHint = '';
  let resetRequestOpen = false;
  let resetNotice = '';
  let sharedWorkspace=null, sharedRole=null, ownerInviteCode='', accessReady=false;
  let accountChecking=!!auth;
  const SHARED_SHADOW_PREFIX='liftbook.shared.shadow.v2.';
  const MEMBERSHIP_CACHE_PREFIX='liftbook.workspace.member.v1.';
  const ACTIVITY_PAGE_SIZE=25;
  let activityRows=[],activityHasMore=false,activityLoading=false;
  let activityFetchedAt=0,activityError='',activityNode=null;
  let activityWorkspace=null,activityUser=null,activityRequest=0;

  // Read Supabase's short-lived recovery token, then remove it from the URL.
  // Keep recovery tokens in memory, never in local storage or workout backups.
  function readRecoveryRedirect() {
    if (!window.location.hash.startsWith('#')) return null;
    const parameters = new URLSearchParams(window.location.hash.slice(1));
    const isRecovery = parameters.get('type') === 'recovery';
    const expiredLink = parameters.get('error_code') === 'otp_expired';
    if (!isRecovery && !expiredLink) return null;
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    const token = isRecovery ? parameters.get('access_token') : null;
    return token
      ? {token, email:'', validating:true, error:''}
      : {token:null, email:'', validating:false, error:'Reset link expired or invalid. Request another email.'};
  }
  let recovery = readRecoveryRedirect();

  function readAuth() {
    try {
      const val=JSON.parse(localStorage.getItem(AUTH_STORE));
      return val && val.user && val.user.id && val.refresh_token ? val : null;
    } catch (_) { return null; }
  }
  function storeAuth(value) {
    auth=value;
    if(value)localStorage.setItem(AUTH_STORE,JSON.stringify(value));
    else{
      localStorage.removeItem(AUTH_STORE);
      accessReady=false;sharedWorkspace=null;sharedRole=null;ownerInviteCode='';
      catalogRenderPending=false;
      activityRows=[];activityHasMore=false;activityLoading=false;
      activityFetchedAt=0;activityError='';activityNode=null;
      activityWorkspace=null;activityUser=null;activityRequest++;
      window.liftbookApp?.lockPersonalRecords?.();
    }
  }
  function errorString(error) {
    return error && error.message ? error.message : 'Connection failed';
  }
  function invalidRefreshToken(error) {
    return /invalid refresh token|refresh token not found|refresh token already used|refresh token has expired/i.test(errorString(error));
  }
  function safeText(text) {
    return String(text == null ? '' : text).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  // Recovery requests must use the emailed token, not any saved login.
  async function recoveryApi(path, method, body, token) {
    let response;
    try {
      response=await fetch(API+path,{
        method,cache:'no-store',
        headers:{apikey:PUBLIC_KEY,'Content-Type':'application/json',Authorization:'Bearer '+token},
        body:body===undefined?undefined:JSON.stringify(body)
      });
    } catch (_) { throw new Error('Network unavailable. Try again online.'); }
    const data=await response.json().catch(()=>null);
    if(!response.ok)throw new Error(data?.message||data?.msg||data?.error_description||'Reset link expired or invalid.');
    return data;
  }
  async function callApi(path, method, body, bearer, retry) {
    if (bearer !== false && auth && Date.now() > (auth.expires_at_ms || 0)-90000 && path !== '/auth/v1/token?grant_type=refresh_token') {
      await refreshAuth();
    }
    const headers={apikey:PUBLIC_KEY, 'Content-Type':'application/json'};
    if (bearer !== false && auth) headers.Authorization='Bearer '+auth.access_token;
    if (path.startsWith('/rest/') && method === 'POST') headers.Prefer='resolution=merge-duplicates,return=minimal';
    let response;
    try {
      response=await fetch(API+path,{method:method||'GET',headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});
    } catch (e) { throw new Error('Network unavailable. Local records remain saved.'); }
    const raw=await response.text();
    let parsed;
    try { parsed=raw ? JSON.parse(raw) : null; } catch (_) { parsed=null; }
    if (!response.ok) {
      if (response.status===401 && bearer!==false && retry!==false && auth) {
        await refreshAuth();
        return callApi(path,method,body,bearer,false);
      }
      throw new Error((parsed && (parsed.msg||parsed.message||parsed.error_description||parsed.error))||('Request failed: '+response.status));
    }
    return parsed;
  }
  async function refreshAuth() {
    if (!auth || !auth.refresh_token) throw new Error('Sign in to enable syncing.');
    const prev=auth;
    let result;
    try {
      result=await callApi('/auth/v1/token?grant_type=refresh_token','POST',{refresh_token:prev.refresh_token},false,false);
    } catch(error) {
      if (!invalidRefreshToken(error)) throw error;
      // A different browser tab may already have rotated the token.
      const latest=readAuth();
      if(latest && latest.user.id===prev.user.id && latest.refresh_token!==prev.refresh_token){
        auth=latest;
        return;
      }
      sessionEmailHint=prev.user.email||'';
      sessionNotice='Cloud Sync session expired. Sign in again to resume syncing. Local workouts remain saved.';
      storeAuth(null);
      render();
      throw new Error('Cloud Sync session expired. Sign in again.');
    }
    if (!result || !result.access_token) {
      sessionEmailHint=prev.user.email||'';
      sessionNotice='Cloud Sync session expired. Sign in again to resume syncing. Local workouts remain saved.';
      storeAuth(null);
      render();
      throw new Error('Cloud Sync session expired. Sign in again.');
    }
    acceptAuth(result);
  }
  function acceptAuth(result) {
    const user=result.user || auth && auth.user;
    if (!result.access_token || !result.refresh_token || !user || !user.id) throw new Error('Authentication was incomplete');
    storeAuth({access_token:result.access_token,refresh_token:result.refresh_token,user:{id:user.id,email:user.email||''},expires_at_ms:Date.now()+((result.expires_in||3600)*1000)});
    sessionNotice='';
    sessionEmailHint='';
  }
  function shadowKey() { return SHADOW_PREFIX+auth.user.id; }
  function readShadow() {
    try { return JSON.parse(localStorage.getItem(shadowKey())) || {}; } catch (_) { return {}; }
  }
  function saveShadow(shadow) {
    localStorage.setItem(shadowKey(),JSON.stringify(shadow));
  }
  function sorted(value) {
    if (Array.isArray(value)) return value.map(sorted);
    if (value && typeof value==='object') {
      const out={};
      for (const key of Object.keys(value).sort()) out[key]=sorted(value[key]);
      return out;
    }
    return value;
  }
  function digest(value) {
    const str=JSON.stringify(sorted(value));
    let hash=2166136261;
    for (let i=0;i<str.length;i++) { hash^=str.charCodeAt(i); hash=Math.imul(hash,16777619); }
    return (hash>>>0).toString(16)+':'+str.length;
  }
  const deletedDigest=digest(TOMBSTONE);
  function compound(type,id) { return type+'|'+id; }
  function parseCompound(key) {
    const i=key.indexOf('|');
    return {type:key.slice(0,i),id:key.slice(i+1)};
  }
  function records() {
    // Strictly personal data. Shared gyms and equipment use a separate catalog.
    const map={};
    for(const s of db.sessions)if(s?.id)map[compound('session',s.id)]=s;
    for(const key of Object.keys(db.drafts))
      if(key&&db.drafts[key])map[compound('draft',key)]=db.drafts[key];
    return map;
  }
  function applyRecord(type,id,payload) {
    if (type==='draft') {
      if (payload._deleted) delete db.drafts[id];
      else db.drafts[id]=payload;
      return;
    }
    const array=type==='gym'?db.gyms:type==='equipment'?db.equipment:db.sessions;
    const index=array.findIndex(x=>x.id===id);
    if (payload._deleted) { if(index!==-1) array.splice(index,1); }
    else if (index===-1) array.push(payload);
    else array[index]=payload;
  }
  function looksUnmodified() {
    return db.sessions.length===0 && db.gyms.length===1 && db.gyms[0].name==='My Gym'
      && db.equipment.every(e=>!e.notes && ['Default machine','Default equipment','Dumbbell rack','Bar / rack','Bodyweight'].includes(e.name))
      && Object.values(db.drafts).every(d=>Object.values(d.entries||{}).every(e=>(e.sets||[]).every(set=>set.reps===''||!set.reps)));
  }
  async function remoteRecords() {
    const all=[];
    let offset=0;
    for(;;) {
      const rows=await callApi('/rest/v1/liftbook_records?select=record_type,record_id,payload,updated_at&record_type=in.(session,draft)&order=updated_at.asc&limit=500&offset='+offset,'GET');
      if(!Array.isArray(rows))throw new Error('Invalid cloud response');
      all.push.apply(all,rows);
      if(rows.length<500)break;
      offset+=rows.length;
      if(offset>50000)throw new Error('Too many cloud records');
    }
    return all;
  }
  async function sendRecords(entries) {
    for(let i=0;i<entries.length;i+=50) {
      const part=entries.slice(i,i+50).map(entry=>({
        user_id:auth.user.id,
        record_type:entry.type,record_id:entry.id,payload:entry.payload,
        updated_at:new Date().toISOString()
      }));
      await callApi('/rest/v1/liftbook_records?on_conflict=user_id,record_type,record_id','POST',part);
    }
  }

  function sharedShadowKey(){return SHARED_SHADOW_PREFIX+sharedWorkspace+'.'+auth.user.id;}
  function readSharedShadow(){
    try{return JSON.parse(localStorage.getItem(sharedShadowKey()))||{};}
    catch(e){return {};}
  }
  function readLocalCatalog(){
    const map={};
    for(const g of db.gyms)if(g?.id)map[compound('gym',g.id)]=g;
    for(const e of db.equipment)if(e?.id)map[compound('equipment',e.id)]=e;
    return map;
  }
  async function fetchSharedCatalog(){
    const all=[];let offset=0;
    for(;;){
      const rows=await callApi('/rest/v1/liftbook_shared_catalog?select=record_type,record_id,payload,updated_at&workspace_id=eq.'
        +encodeURIComponent(sharedWorkspace)+'&order=updated_at.asc&limit=500&offset='+offset,'GET');
      if(!Array.isArray(rows))throw new Error('Shared gym catalog unavailable.');
      all.push(...rows);
      if(rows.length<500)break;
      offset+=rows.length;
      if(offset>50000)throw new Error('Shared catalog too large.');
    }
    return all;
  }
  async function sendCatalog(rows){
    for(let i=0;i<rows.length;i+=50){
      const batch=rows.slice(i,i+50).map(({type,id,payload})=>({
        workspace_id:sharedWorkspace,record_type:type,record_id:id,payload,updated_at:new Date().toISOString()
      }));
      await callApi('/rest/v1/liftbook_shared_catalog?on_conflict=workspace_id,record_type,record_id','POST',batch);
    }
  }
  async function syncSharedCatalog(){
    if(!auth||!sharedWorkspace)return;
    const currentId=auth.user.id;
    const rows=await fetchSharedCatalog();
    if(!auth||auth.user.id!==currentId)return;
    const remote={};
    for(const r of rows)if(['gym','equipment'].includes(r.record_type)&&r.payload&&r.record_id)
      remote[compound(r.record_type,r.record_id)]=r.payload;
    const local=readLocalCatalog();
    const previous=readSharedShadow();
    // First-time members must load the canonical catalog, not upload
    // automatically generated local placeholder machines.
    const catalogInitialized=localStorage.getItem(sharedShadowKey())!==null;
    const merged={...remote},writes=[];
    for(const key of new Set([...Object.keys(remote),...Object.keys(local),...Object.keys(previous)])){
      const base=previous[key];
      const localExists=Object.hasOwn(local,key),remoteExists=Object.hasOwn(remote,key);
      const locallyChanged=base!==undefined
        &&(localExists?digest(local[key])!==base:base!==deletedDigest);
      const {type,id}=parseCompound(key);
      if(locallyChanged){
        const payload=localExists?local[key]:TOMBSTONE;
        if(!remoteExists||digest(remote[key])!==digest(payload))writes.push({type,id,payload});
        merged[key]=payload;
      }else if(!remoteExists&&localExists&&base===undefined
        &&(catalogInitialized||sharedRole==='owner')){
        // Once a catalog has been loaded, all members can create equipment
        // and branches. Owners also preserve pre-migration local additions.
        merged[key]=local[key];writes.push({type,id,payload:local[key]});
      }else if(!remoteExists)delete merged[key];
    }
    if(writes.length)await sendCatalog(writes);
    if(!auth||auth.user.id!==currentId)return;
    // A user might add or edit equipment while the upload is in flight.
    // Show those unsent edits locally, but keep the cloud shadow unchanged.
    // The next sync then uploads them instead of silently losing them.
    const displayed={...merged};
    const latest=readLocalCatalog();
    for(const key of new Set([...Object.keys(local),...Object.keys(latest)])){
      const wasPresent=Object.hasOwn(local,key),isPresent=Object.hasOwn(latest,key);
      if(wasPresent===isPresent&&(!wasPresent||digest(local[key])===digest(latest[key])))continue;
      if(isPresent)displayed[key]=latest[key];
      else delete displayed[key];
    }
    const records=Object.entries(displayed).map(([key,payload])=>({
      record_type:parseCompound(key).type,record_id:parseCompound(key).id,payload
    }));
    const catalogChanged=window.liftbookApp.applySharedCatalog(records);
    if(catalogChanged&&accessReady){
      if(hasFocusedEditor())catalogRenderPending=true;
      else {
        catalogRenderPending=false;
        render();
      }
    }
    const next={};
    for(const [key,payload] of Object.entries(merged))next[key]=digest(payload);
    // Retain deletion markers to distinguish deletion from new records.
    for(const key of Object.keys(previous))if(!Object.hasOwn(next,key))next[key]=deletedDigest;
    localStorage.setItem(sharedShadowKey(),JSON.stringify(next));
  }
  async function setupAccount(){
    if(!auth)return;
    const userId=auth.user.id;
    const membership=await callApi('/rest/v1/liftbook_shared_members?select=workspace_id,role&limit=1','GET');
    if(!auth||auth.user.id!==userId)return;
    const member=Array.isArray(membership)?membership[0]:null;
    sharedWorkspace=member?.workspace_id||null;
    sharedRole=member?.role||null;
    accessReady=false;
    window.liftbookApp.activateAccount(userId,sharedRole==='owner');
    if(!sharedWorkspace){
      localStorage.removeItem(MEMBERSHIP_CACHE_PREFIX+accountId);
      accountChecking=false;tab='settings';render();return;
    }
    if(sharedRole==='owner'){
      const result=await callApi('/rest/v1/liftbook_shared_workspaces?select=invite_code&id=eq.'
        +encodeURIComponent(sharedWorkspace)+'&limit=1','GET');
      ownerInviteCode=Array.isArray(result)?result[0]?.invite_code||'':'';
    }else ownerInviteCode='';
    await syncSharedCatalog();
    if(!auth||auth.user.id!==userId)return;
    accessReady=true;
    localStorage.setItem(MEMBERSHIP_CACHE_PREFIX+accountId,JSON.stringify({
      workspace_id:sharedWorkspace,role:sharedRole
    }));
    accountChecking=false;
    render();
  }

  function resumeOfflineAccount(){
    if(!auth)return false;
    try{
      const saved=JSON.parse(localStorage.getItem(MEMBERSHIP_CACHE_PREFIX+auth.user.id));
      const personal=localStorage.getItem('liftbook.account.v2.'+auth.user.id);
      if(!saved?.workspace_id||!personal)return false;
      window.liftbookApp.activateAccount(auth.user.id,saved.role==='owner');
      if(!db.gyms.some(g=>!g.hidden))return false;
      sharedWorkspace=saved.workspace_id;
      sharedRole=saved.role;
      ownerInviteCode='';
      accessReady=true;
      accountChecking=false;
      render();
      return true;
    }catch(error){return false;}
  }

  function sharedActivityDescription(event){
    const before=event.before_values||{},after=event.after_values||{};
    const current=event.action==='removed'?before:after;
    const label=current.name||before.name||after.name||(event.record_type==='gym'?'Branch':'Machine');
    const actor=!event.actor_id?'System':event.actor_id===auth?.user?.id?'You':'Other member';
    const kind=event.record_type==='gym'?'branch':'machine';
    const verbs={added:'added',edited:'edited',renamed:'renamed',
      archived:'archived',restored:'restored',removed:'removed'};
    const summary=actor+' '+(verbs[event.action]||'changed')+' '+kind;
    const details=[];
    const branch=id=>db.gyms.find(g=>g.id===id)?.name||'Unknown branch';
    if(before.name&&after.name&&before.name!==after.name)
      details.push('Name: '+before.name+' → '+after.name);
    if(before.unit!=null&&after.unit!=null&&before.unit!==after.unit)
      details.push('Unit: '+before.unit+' → '+after.unit);
    if(before.gymId&&after.gymId&&before.gymId!==after.gymId)
      details.push('Moved: '+branch(before.gymId)+' → '+branch(after.gymId));
    else if(current.gymId)details.push('Branch: '+branch(current.gymId));
    if(event.action!=='added'&&event.action!=='removed'&&before.notes!==after.notes)
      details.push('Machine notes updated');
    if(before.hidden!==after.hidden&&event.action!=='added')
      details.push(after.hidden===true?'Branch hidden':'Branch shown');
    if(before.exerciseId&&after.exerciseId&&before.exerciseId!==after.exerciseId)
      details.push('Exercise assignment changed');
    return {summary,label,details};
  }
  function sharedActivityEntry(event){
    const info=sharedActivityDescription(event);
    const changed=new Date(event.changed_at);
    const timestamp=Number.isNaN(changed.getTime())?'Date unavailable':
      changed.toLocaleString(undefined,{year:'numeric',month:'short',
        day:'numeric',hour:'numeric',minute:'2-digit'});
    return '<article class="shared-activity-item">'
      +'<div class="shared-activity-main"><strong>'+safeText(info.summary)+'</strong>'
      +'<time datetime="'+safeText(event.changed_at)+'">'+safeText(timestamp)+'</time></div>'
      +'<div class="shared-activity-name">'+safeText(info.label)+'</div>'
      +(info.details.length?'<div class="shared-activity-detail">'+safeText(info.details.join(' · '))+'</div>':'')
      +'</article>';
  }
  function showSharedActivityList(){
    const list=document.querySelector('#sharedActivityList');
    if(!list)return;
    const more=document.querySelector('#sharedActivityOlder');
    if(more){
      more.hidden=!activityHasMore||activityLoading;
      more.disabled=activityLoading;
    }
    if(activityRows.length)list.innerHTML=activityRows.map(sharedActivityEntry).join('')
      +(activityLoading?'<p class="muted tiny">Loading changes...</p>':'')
      +(activityError?'<p class="warning">'+safeText(activityError)+'</p>':'');
    else if(activityLoading)list.innerHTML='<p class="muted tiny">Loading shared changes...</p>';
    else if(activityError)list.innerHTML='<p class="warning">'+safeText(activityError)+'</p>';
    else list.innerHTML='<p class="muted tiny">No shared changes recorded yet.</p>';
  }
  async function fetchSharedActivity(reset=true){
    if(!auth||!accessReady||!sharedWorkspace||activityLoading)return;
    if(!navigator.onLine){
      activityError='Offline. Connect to refresh shared changes.';
      showSharedActivityList();
      return;
    }
    const userId=auth.user.id,workspace=sharedWorkspace,request=++activityRequest;
    const offset=reset?0:activityRows.length;
    activityLoading=true;
    activityError='';
    showSharedActivityList();
    try{
      const items=await callApi('/rest/v1/liftbook_shared_activity?select=id,actor_id,record_type,record_id,action,before_values,after_values,changed_at'
        +'&workspace_id=eq.'+encodeURIComponent(workspace)
        +'&order=changed_at.desc,id.desc&limit='+(ACTIVITY_PAGE_SIZE+1)
        +'&offset='+offset,'GET');
      if(!Array.isArray(items))throw new Error('Shared changes are unavailable.');
      if(!auth||auth.user.id!==userId||sharedWorkspace!==workspace||activityRequest!==request)return;
      const page=items.slice(0,ACTIVITY_PAGE_SIZE);
      activityRows=reset?page:activityRows.concat(page.filter(row=>!activityRows.some(existing=>existing.id===row.id)));
      activityHasMore=items.length>ACTIVITY_PAGE_SIZE;
      activityFetchedAt=Date.now();
    }catch(error){
      if(activityRequest===request)activityError=errorString(error);
      activityFetchedAt=Date.now();
    }finally{
      if(activityRequest===request){
        activityLoading=false;
        showSharedActivityList();
      }
    }
  }
  function refreshSharedActivityPanel(){
    const node=document.querySelector('#sharedActivityList');
    if(!node||!auth||!accessReady||!sharedWorkspace)return;
    if(activityWorkspace!==sharedWorkspace||activityUser!==auth.user.id){
      activityWorkspace=sharedWorkspace;activityUser=auth.user.id;
      activityRows=[];activityHasMore=false;activityFetchedAt=0;
      activityNode=null;activityRequest++;
    }
    if(node!==activityNode){
      activityNode=node;
      showSharedActivityList();
      fetchSharedActivity(true);
    }else if(!activityLoading&&Date.now()-activityFetchedAt>30000)
      fetchSharedActivity(true);
  }
  function hasFocusedEditor() {
    const element=document.activeElement;
    return !!(element?.isConnected && element.matches?.('input, textarea, select, [contenteditable="true"]'));
  }
  function schedule() {
    if (!auth || !accessReady || applying || recovery || resetRequestOpen) return;
    if (timer) clearTimeout(timer);
    timer=setTimeout(()=>{timer=null;syncNow();},1400);
  }
  async function syncNow() {
    if (recovery || resetRequestOpen) return;
    if (!auth || !navigator.onLine || !accessReady) { setStatus(); return; }
    if (hasFocusedEditor()) { syncDeferred=true; setStatus(); return; }
    if (inFlight) { runAgain=true; return; }
    syncDeferred=false;
    inFlight=true;
    setStatus();
    try {
      const originalUser=auth.user.id;
      await syncSharedCatalog();
      const remote=await remoteRecords();
      if(!auth||auth.user.id!==originalUser)return;
      // The user may start typing while the network request is running.
      // Retry later instead of rebuilding the page or replacing draft inputs.
      if (hasFocusedEditor()) { syncDeferred=true; return; }
      const prior=readShadow();
      const remoteMap={};
      for (const row of remote) {
        if(['session','draft'].includes(row.record_type)&&typeof row.record_id==='string'&&row.payload)
          remoteMap[compound(row.record_type,row.record_id)]=row.payload;
      }
      // Fresh installations should not upload placeholder "My Gym" records.
      const fresh=false; // Existing personal drafts are never discarded.
      let dirty=false;
      if(fresh) {
        db.gyms=[];db.equipment=[];db.sessions=[];db.drafts={};
        dirty=true;
      }
      const local=records();
      const mergedShadow=Object.assign({},prior);
      const writes=[];
      const keys=new Set([...Object.keys(local),...Object.keys(remoteMap),...Object.keys(prior)]);
      for(const key of keys) {
        const meta=parseCompound(key);
        // Legacy gym/equipment shadow entries must never become tombstones.
        if(!['session','draft'].includes(meta.type))continue;
        const hasLocal=Object.prototype.hasOwnProperty.call(local,key);
        const hasRemote=Object.prototype.hasOwnProperty.call(remoteMap,key);
        const remotePayload=remoteMap[key];
        const base=prior[key];
        const localHash=hasLocal?digest(local[key]):null;
        const localModified=base!==undefined && (hasLocal?localHash!==base:base!==deletedDigest);
        if(localModified) {
          const payload=hasLocal?local[key]:TOMBSTONE;
          if(!hasRemote||digest(remotePayload)!==digest(payload))writes.push({type:meta.type,id:meta.id,payload});
          else mergedShadow[key]=digest(payload);
        } else if (hasRemote) {
          const nextDigest=digest(remotePayload);
          if(!hasLocal || localHash!==nextDigest) {
            applyRecord(meta.type,meta.id,remotePayload);
            dirty=true;
          }
          mergedShadow[key]=nextDigest;
        } else if(hasLocal) {
          writes.push({type:meta.type,id:meta.id,payload:local[key]});
        }
      }
      if(!db.gyms.length)throw new Error('Shared gym catalog is empty.');
      if(!db.gyms.some(g=>g.id===db.currentGymId)) {
        db.currentGymId=db.gyms[0].id;
        dirty=true;
      }
      if(dirty){
        applying=true;
        try { saveDB(); render(); } finally { applying=false; }
      }
      if(writes.length){
        await sendRecords(writes);
        for(const row of writes) mergedShadow[compound(row.type,row.id)]=digest(row.payload);
      }
      saveShadow(mergedShadow);
      lastSuccess=new Date().toISOString();
      lastError='';
      if(runAgain){runAgain=false;setTimeout(syncNow,0);}
    } catch(e){
      lastError=errorString(e);
      console.warn('Liftbook cloud sync:',e);
    } finally {
      inFlight=false;
      setStatus();
    }
  }
  function statusPanel() {
    if(recovery){
      let body;
      if(recovery.error){
        body='<p class="warning">'+safeText(recovery.error)+'</p>'
          +'<button class="btn primary" data-cloud="forgotPassword">Request a new link</button>';
      }else if(recovery.validating){
        body='<p>Checking your password reset link...</p>';
      }else{
        body='<p>Set a new password for <strong>'+safeText(recovery.email)+'</strong>.</p>'
          +'<form id="cloudSetPasswordForm">'
          +'<label class="label" for="cloudNewPassword">New password</label>'
          +'<input id="cloudNewPassword" type="password" minlength="8" required autocomplete="new-password" placeholder="At least 8 characters">'
          +'<label class="label" for="cloudConfirmPassword">Confirm new password</label>'
          +'<input id="cloudConfirmPassword" type="password" minlength="8" required autocomplete="new-password" placeholder="Repeat new password">'
          +'<div class="card-actions"><button class="btn primary" type="submit">Update password</button></div></form>';
      }
      return '<section class="panel sync-panel" id="cloudPanel"><h2>Reset Cloud Sync password</h2>'
        +body+'<div id="cloudMsg" role="status"></div></section>';
    }
    if(resetRequestOpen){
      return '<section class="panel sync-panel" id="cloudPanel"><h2>Forgot password</h2>'
        +'<p>Enter your Liftbook Cloud Sync email address.</p>'
        +'<form id="cloudResetRequestForm">'
        +'<label class="label" for="cloudResetEmail">Email</label>'
        +'<input id="cloudResetEmail" type="email" required autocomplete="email" value="'+safeText(auth?.user?.email||'')+'" placeholder="you@example.com">'
        +'<div class="card-actions"><button class="btn primary" type="submit">Send reset link</button>'
        +'<button class="btn" type="button" data-cloud="backToLogin">Back</button></div></form>'
        +(resetNotice?'<p class="note">'+safeText(resetNotice)+'</p>':'')
        +'<div id="cloudMsg" role="status"></div></section>';
    }
    if(!auth){
      return '<section class="panel sync-panel" id="cloudPanel"><h2>Cloud Sync</h2>'
        +'<p>Use the same email on your PC and iPhone.</p>'
        +'<form id="cloudLoginForm">'
        +'<label class="label" for="cloudEmail">Email</label><input id="cloudEmail" type="email" required autocomplete="username" value="'+safeText(sessionEmailHint)+'" placeholder="you@example.com">'
        +'<label class="label" for="cloudPassword">Password</label><input id="cloudPassword" type="password" minlength="6" required autocomplete="current-password" placeholder="At least 6 characters">'
        +'<div class="card-actions"><button class="btn primary" name="mode" value="login" type="submit">Sign in</button>'
        +'<button class="btn" name="mode" value="signup" type="submit">Create Liftbook login</button></div></form>'
        +'<div class="card-actions"><button class="btn" data-cloud="forgotPassword">Forgot password?</button></div>'
        +(sessionNotice?'<p class="note">'+safeText(sessionNotice)+'</p>':'')
        +(resetNotice?'<p class="note">'+safeText(resetNotice)+'</p>':'')
        +'<p class="note">Signup may require email confirmation. Never share your password.</p>'
        +'<div id="cloudMsg" role="status"></div></section>';
    }
    if(!accessReady){
      if(accountChecking)return '<section class="panel sync-panel" id="cloudPanel"><h2>Checking Liftbook account</h2><p>Loading your workspace...</p></section>';
      return '<section class="panel sync-panel" id="cloudPanel"><h2>Join shared gyms</h2>'
        +'<p>Signed in as <strong>'+safeText(auth.user.email)+'</strong>.</p>'
        +'<p>Enter the invitation code from your training partner.</p>'
        +'<form id="joinSharedGymsForm">'
        +'<label for="sharedInviteCode">Invitation code</label>'
        +'<input id="sharedInviteCode" required minlength="32" maxlength="32" autocapitalize="off" autocomplete="off" placeholder="Paste your 32-character code">'
        +'<div class="card-actions"><button class="btn primary" type="submit">Join shared gyms</button></div></form>'
        +'<button class="btn" data-cloud="logout">Sign out</button><div id="cloudMsg" role="status"></div></section>';
    }
    const state=!navigator.onLine?'Offline, saving on device':syncDeferred?'Sync waiting until you finish typing':inFlight?'Syncing':lastError?'Sync problem: '+lastError:lastSuccess?'Synced '+new Date(lastSuccess).toLocaleTimeString():'Ready to sync';
    return '<section class="panel sync-panel" id="cloudPanel"><h2>Cloud Sync</h2>'
      +'<p><strong>'+safeText(auth.user.email)+'</strong></p>'
      +'<div class="sync-state">'+safeText(state)+'</div>'
      +(sharedRole==='owner'&&ownerInviteCode
        ?'<div class="shared-invite"><label for="ownerInviteCode">Invitation code for training partner</label>'
          +'<input id="ownerInviteCode" type="text" readonly value="'+safeText(ownerInviteCode)+'">'
          +'<button class="btn small" data-cloud="copyInvite">Copy invitation code</button>'
          +'<p class="note">Share this privately. It grants access to your gym and machine catalog only.</p></div>'
        :'')
      +'<div class="card-actions"><button class="btn primary" data-cloud="sync">Sync now</button>'
      +'<button class="btn" data-cloud="logout">Sign out</button>'
      +'<button class="btn" data-cloud="forgotPassword">Reset password</button></div>'
      +(resetNotice?'<p class="note">'+safeText(resetNotice)+'</p>':'')
      +'<p class="note">Gym branches and machines are shared with invited members. '
      +'Your workouts, draft sets, weights, and history remain private.</p>'
      +'<div id="cloudMsg" role="status"></div></section>';
  }
  function setStatus() {
    if (typeof tab!=='undefined' && tab==='settings') {
      const root=document.querySelector('#view');
      if(root) {
        const panel=root.querySelector('#cloudPanel');
        if(panel && panel.contains(document.activeElement)) {
          // Never replace a sign-in, password or email field while typing.
          const state=panel.querySelector('.sync-state');
          if(state)state.textContent=syncDeferred?'Sync waiting until you finish typing':inFlight?'Syncing':lastError?'Sync problem: '+lastError:lastSuccess?'Synced '+new Date(lastSuccess).toLocaleTimeString():'Ready to sync';
        } else if(panel) panel.outerHTML=statusPanel();
        else {
          const first=root.querySelector('.panel');
          if(first) first.insertAdjacentHTML('beforebegin',statusPanel());
        }
      }
    }
    const chip=document.querySelector('#cloudStatusInline');
    if(chip) {
      chip.textContent=!auth?'Cloud sync off':!navigator.onLine?'Offline':syncDeferred?'Sync pending':lastError?'Sync issue':inFlight?'Syncing':'Cloud sync on';
    }
    // The normal 30-second sync also refreshes changes when More is open.
    if(typeof tab!=='undefined'&&tab==='settings'&&accessReady
      &&document.querySelector('#sharedActivityList'))refreshSharedActivityPanel();
  }
  function renderStatus() {
    setStatus();
    if(typeof tab!=='undefined' && tab==='workout') {
      const overview=document.querySelector('.session-overview');
      if(overview && !document.querySelector('#cloudStatusInline')){
        overview.insertAdjacentHTML('afterend','<div class="cloud-inline" id="cloudStatusInline"></div>');
        setStatus();
      }
    }
  }
  async function doLogin(mode,email,password) {
    const submit=document.querySelector('#cloudLoginForm button[type=submit]');
    if(submit)submit.disabled=true;
    try {
      if(mode==='signup') {
        const url='/auth/v1/signup?redirect_to='+encodeURIComponent('https://abundance-10.github.io/liftbook/');
        const result=await callApi(url,'POST',{email,password},false,false);
        if(result && result.access_token){ acceptAuth(result);accountChecking=true;await setupAccount();if(accessReady)await syncNow();render(); }
        else setMessage('Check your email to confirm the account. Then sign in here.');
      } else {
        const result=await callApi('/auth/v1/token?grant_type=password','POST',{email,password},false,false);
        acceptAuth(result);
        accountChecking=true;
        await setupAccount();
        if(accessReady)await syncNow();
        render();
      }
    } catch(e) { accountChecking=false;setMessage(errorString(e));lastError=errorString(e); }
    finally {const button=document.querySelector('#cloudLoginForm button[type=submit]');if(button)button.disabled=false;if(auth)setStatus();}
  }
  function setMessage(message) {
    const box=document.querySelector('#cloudMsg');
    if(box)box.textContent=message;
  }
  async function validateRecoveryLink() {
    if(!recovery?.token)return;
    try{
      const user=await recoveryApi('/auth/v1/user','GET',undefined,recovery.token);
      if(!user?.id||!user?.email)throw new Error('Invalid recovery session');
      recovery.email=user.email;
      recovery.validating=false;
    }catch(error){
      recovery={token:null,email:'',validating:false,error:'Reset link expired or invalid. Request another email.'};
    }
    setStatus();
  }
  async function requestPasswordReset(email) {
    const button=document.querySelector('#cloudResetRequestForm button[type=submit]');
    if(button)button.disabled=true;
    try{
      await callApi('/auth/v1/recover?redirect_to='+encodeURIComponent(RECOVERY_REDIRECT),'POST',{email},false,false);
      resetNotice='If that email has a Liftbook account, a reset link will arrive shortly. Check spam too.';
      setStatus();
    }catch(error){setMessage(errorString(error));}
    finally{
      const current=document.querySelector('#cloudResetRequestForm button[type=submit]');
      if(current)current.disabled=false;
    }
  }
  async function updateRecoveryPassword(password) {
    const button=document.querySelector('#cloudSetPasswordForm button[type=submit]');
    if(button)button.disabled=true;
    try{
      await recoveryApi('/auth/v1/user','PUT',{password},recovery.token);
      recovery=null;
      resetRequestOpen=false;
      resetNotice='Password updated. Sign in with your new password.';
      // Do not automatically change accounts or merge local workout records.
      render();
    }catch(error){setMessage(errorString(error));}
    finally{
      const current=document.querySelector('#cloudSetPasswordForm button[type=submit]');
      if(current)current.disabled=false;
    }
  }
  document.addEventListener('submit',event=>{
    if(event.target.id==='joinSharedGymsForm'){
      event.preventDefault();
      if(!auth)return;
      const code=document.querySelector('#sharedInviteCode')?.value.trim().toLowerCase();
      const button=event.target.querySelector('button[type="submit"]');
      if(button)button.disabled=true;
      (async()=>{
        try{
          await callApi('/rest/v1/rpc/liftbook_join_workspace','POST',{p_invite_code:code});
          accountChecking=true;
          await setupAccount();
          if(accessReady)await syncNow();
          render();
        }catch(error){accountChecking=false;setMessage(errorString(error));}
        finally{const current=document.querySelector('#joinSharedGymsForm button[type="submit"]');if(current)current.disabled=false;}
      })();
      return;
    }
    if(event.target.id==='cloudResetRequestForm'){
      event.preventDefault();
      requestPasswordReset(document.querySelector('#cloudResetEmail').value.trim());
      return;
    }
    if(event.target.id==='cloudSetPasswordForm'){
      event.preventDefault();
      if(!recovery?.token||recovery.validating)return;
      const password=document.querySelector('#cloudNewPassword').value;
      const confirm=document.querySelector('#cloudConfirmPassword').value;
      if(password.length<8){setMessage('Use at least 8 characters.');return;}
      if(password!==confirm){setMessage('Passwords do not match.');return;}
      updateRecoveryPassword(password);
      return;
    }
    if(event.target.id!=='cloudLoginForm')return;
    event.preventDefault();
    const mode=event.submitter && event.submitter.value==='signup'?'signup':'login';
    doLogin(mode,document.querySelector('#cloudEmail').value.trim(),document.querySelector('#cloudPassword').value);
  });
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-cloud]');
    if(!button)return;
    const action=button.dataset.cloud;
    if(action==='forgotPassword'){
      recovery=null;
      resetRequestOpen=true;
      resetNotice='';
      tab='settings';
      render();
      return;
    }
    if(action==='backToLogin'){
      resetRequestOpen=false;
      resetNotice='';
      render();
      return;
    }
    if(action==='refreshActivity'){fetchSharedActivity(true);return;}
    if(action==='olderActivity'){fetchSharedActivity(false);return;}
    if(action==='copyInvite'){
      if(ownerInviteCode&&navigator.clipboard?.writeText)
        navigator.clipboard.writeText(ownerInviteCode).then(()=>setMessage('Code copied.')).catch(()=>setMessage('Select the code above to copy it.'));
      return;
    }
    if(action==='sync'){syncNow();return;}
    if(action==='logout'){
      if(!confirm('Sign out of cloud sync? Local workouts will remain on this device.'))return;
      const token=auth&&auth.access_token;
      // Account-specific records remain stored but are inaccessible while signed out.
      storeAuth(null);sessionNotice='';sessionEmailHint='';lastError='';lastSuccess='';accountChecking=false;tab='settings';render();
      if(token)fetch(API+'/auth/v1/logout',{method:'POST',headers:{apikey:PUBLIC_KEY,Authorization:'Bearer '+token}}).catch(()=>{});
    }
  });
  document.addEventListener('focusout',()=>{
    if(!syncDeferred&&!catalogRenderPending)return;
    setTimeout(()=>{
      if(hasFocusedEditor())return;
      if(catalogRenderPending&&auth&&accessReady){
        catalogRenderPending=false;
        render();
      }
      if(syncDeferred){
        syncDeferred=false;
        syncNow();
      }
    },250);
  });
  window.addEventListener('liftbook:data-saved',schedule);
  window.addEventListener('online',()=>{setStatus();syncNow();});
  window.addEventListener('offline',setStatus);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncNow();});
  setInterval(()=>{if(auth&&!recovery&&!resetRequestOpen&&!document.hidden)syncNow();},30000);
  window.liftbookCloud={
    renderStatus,syncNow,
    canAccessPersonal:()=>!!auth&&accessReady,
    isSharedWorkspace:()=>!!auth&&!!sharedWorkspace,
    ownerAccess:()=>sharedRole==='owner'
  };
  if(recovery){
    tab='settings';
    render(true);
    if(recovery.token)validateRecoveryLink();
  }else if(auth){
    accountChecking=true;
    (async()=>{
      try{
        const user=await callApi('/auth/v1/user','GET');
        if(!user?.id||user.id!==auth?.user?.id)throw new Error('Session needs renewal. Sign in again.');
        await setupAccount();
        if(accessReady)await syncNow();
      }catch(error){
        lastError=errorString(error);
        accountChecking=false;
        const offline=(!navigator.onLine||/network unavailable/i.test(lastError))
          &&resumeOfflineAccount();
        if(!offline){tab='settings';render();}
      }
    })();
  }else{
    tab='settings';
    render(true);
  }
})();