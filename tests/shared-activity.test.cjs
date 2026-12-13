'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const app=fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8');
const cloud=fs.readFileSync(path.join(__dirname,'..','cloud-sync.js'),'utf8');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');

function handlers(userId='owner'){
 const start=cloud.indexOf('  function sharedActivityDescription(event){');
 const end=cloud.indexOf('  function showSharedActivityList(){',start);
 assert.ok(start>=0&&end>start,'Shared activity formatting code missing');
 const slice=cloud.slice(start,end);
 const escape=value=>String(value==null?'':value).replace(/[&<>"']/g,ch=>
   ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 return new Function('auth','db','safeText',slice+
   '\nreturn {sharedActivityDescription,sharedActivityEntry};')(
   {user:{id:userId}},
   {gyms:[{id:'yolo',name:'YOLO'},{id:'court',name:'Courtyard SS15'}]},
   escape
 );
}
const event={
 id:1,
 actor_id:'partner',record_type:'equipment',record_id:'legpress-1',
 action:'renamed',
 before_values:{name:'Matrix Leg Press',unit:'kg',gymId:'yolo',notes:'old'},
 after_values:{name:'Matrix Leg Press XL',unit:'lb',gymId:'yolo',notes:'new'},
 changed_at:'2026-12-01T12:30:00Z'
};
test('Shared changes section appears before Danger zone',()=>{
 const start=app.indexOf('function viewSettings(){');
 const end=app.indexOf('function render(',start);
 const view=app.slice(start,end);
 const changes=view.indexOf('id="sharedActivityPanel"');
 const danger=view.indexOf('<h2>Danger zone</h2>');
 assert.ok(changes>=0&&danger>changes);
 assert.match(view,/data-cloud="refreshActivity"/);
 assert.match(view,/data-cloud="olderActivity"/);
 assert.match(view,/No shared changes recorded yet|Loading recent changes/);
 assert.match(view,/Shared gyms and machines remain unchanged/);
});
test('Audit identifies account, equipment and precisely changed details',()=>{
 const {sharedActivityDescription}=handlers();
 const result=sharedActivityDescription(event);
 assert.equal(result.summary,'Other member renamed machine');
 assert.equal(result.label,'Matrix Leg Press XL');
 assert.ok(result.details.includes('Name: Matrix Leg Press → Matrix Leg Press XL'));
 assert.ok(result.details.includes('Unit: kg → lb'));
 assert.ok(result.details.includes('Branch: YOLO'));
 assert.ok(result.details.includes('Machine notes updated'));
});
test('Current user is identified as You',()=>{
 const eventByOwner={...event,actor_id:'owner',record_type:'gym',action:'added',
   before_values:{},after_values:{name:'New Gym'},changed_at:'2026-12-02T00:00:00Z'};
 const result=handlers().sharedActivityDescription(eventByOwner);
 assert.equal(result.summary,'You added branch');
 assert.equal(result.label,'New Gym');
});
test('Audit entries safely escape machine names and timestamp',()=>{
 const malicious={...event,after_values:{name:'<script>alert("bad")</script>',gymId:'court'},
   before_values:{name:'Matrix Leg Press',gymId:'court'}};
 const result=handlers().sharedActivityEntry(malicious);
 assert.ok(result.includes('&lt;script&gt;'));
 assert.ok(!result.includes('<script>'));
 assert.ok(result.includes('Courtyard SS15'));
 assert.ok(result.includes('<time datetime="2026-12-01T12:30:00Z">'));
});
test('The client fetches only membership-protected activity rows',()=>{
 assert.match(cloud,/liftbook_shared_activity\?select=id,actor_id,record_type,record_id,action,before_values,after_values,changed_at/);
 assert.match(cloud,/workspace_id=eq\./);
 assert.match(cloud,/order=changed_at\.desc,id\.desc/);
 assert.match(cloud,/const ACTIVITY_PAGE_SIZE=25/);
 assert.match(cloud,/activityRows\.concat\(page\.filter/);
 assert.match(cloud,/if\(!auth\|\|!accessReady\|\|!sharedWorkspace\|\|activityLoading\)return/);
 assert.match(cloud,/action==='refreshActivity'/);
 assert.match(cloud,/action==='olderActivity'/);
});
test('Logged-out view has no shared activity section',()=>{
 const source=app.slice(app.indexOf('function render(resetScroll=false){'),
   app.indexOf('function modal(inner){'));
 assert.ok(source.includes("const allowed=window.liftbookCloud?.canAccessPersonal?.()===true"));
 assert.ok(source.includes("view.innerHTML=allowed?viewSettings():"));
 assert.match(html,/cloud-sync\.js\?v=[0-9a-z]+/);
});
