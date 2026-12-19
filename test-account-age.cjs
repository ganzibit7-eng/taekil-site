const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('account-age.js','utf8');
const tick = () => new Promise(setImmediate);
function fixture(records = new Map(), returning = false) {
  const state = {user:{uid:'google-1'}, failRead:false, failSave:false, writes:0, opens:0};
  const events={};
  const dialog={showModal(){state.opens++},close(){},addEventListener:(type,handler)=>events[type]=handler};
  const respond=value=>events.submit({preventDefault(){},submitter:{value}});
  const label = {}, checkbox = {closest:()=>label,focus(){}},nodes={accountAgeCheck:dialog,authAgeConfirmed:checkbox,authTitle:{},authError:{style:{}},authOverlay:{getClientRects:()=>[]},'view-plans':{},'view-tool':{},'view-relationship-report':{},'view-newyear':{}};
  const providers=[{},{}];
  const storage=new Map(returning?[['taekilso_returning_member','1']]:[]);const localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
  const auth = {get currentUser(){return state.user;},signOut:async()=>{state.user=null;}};
  const firebase = {auth:()=>auth,firestore:{FieldValue:{serverTimestamp:()=>1}}};
  const ref = uid => ({uid,get:async()=>{
    if(state.failRead)throw Object.assign(Error(), {code:state.failRead});
    return {exists:records.has(uid),data:()=>records.get(uid)};
  }});
  const db={collection:()=>({doc:uid=>({collection:()=>({doc:()=>ref(uid)})})}),runTransaction:async fn=>{
    if(state.failSave)throw Error();
    await fn({get:r=>r.get(),set:(r,data)=>{records.set(r.uid,data);state.writes++;}});
  }};
  const ctx={window:{firebase, addEventListener:(type,handler)=>events[type]=handler},firebase,db,localStorage,sessionStorage:localStorage,showToast(){},clearLocalKakaoSessionForBan(){},document:{getElementById:id=>nodes[id],querySelectorAll:()=>providers}};
  vm.runInNewContext(source,{...ctx,setTimeout,clearTimeout});
  const gate=ctx.window.TaekilAccountAge;
  return {gate,state,checkbox,providers,respond,events,login:async(intent)=>gate.connect(async()=>({user:state.user}),intent),
    check:()=>{checkbox.checked=true;checkbox.onchange();},ensure:()=>gate.ensure(state.user)};
}
test('signup providers require an explicit check before authentication; only the returned account is recorded',async()=>{
  const records=new Map(),f=fixture(records);
  assert.equal(f.gate.entry(),null);assert(f.providers.every(p=>p.disabled));
  f.check();const intent=f.gate.entry();assert.equal(intent,'signup');assert(f.providers.every(p=>!p.disabled));
  let resolvePopup;const provider=f.gate.connect(()=>new Promise(resolve=>resolvePopup=resolve),intent);
  const listener=f.ensure();await tick();assert.equal(records.size,0);
  resolvePopup({user:f.state.user});await provider;
  assert(await listener);assert.equal(f.state.writes,1);
  const fresh=fixture(records,true);assert.equal(fresh.gate.entry(),'login');
  assert(await fresh.ensure());assert.equal(fresh.checkbox.checked,false);assert.equal(fresh.state.writes,0);
});
test('both providers stay locked through verification, and going back from Kakao restores both',async()=>{
  const f=fixture(new Map(),true);
  assert.equal(f.gate.beginProvider('google'),'login');
  await f.login('login');
  assert(f.providers.every(button=>button.disabled));
  assert.equal(f.gate.beginProvider('kakao'),null);
  f.gate.endProvider('google');
  assert.equal(f.gate.beginProvider('kakao'),'login');
  assert.equal(f.gate.beginProvider('kakao'),null);
  f.events.pageshow({persisted:true});
  assert(f.providers.every(button=>!button.disabled));
});
test('existing-member login cannot register an unchecked new account',async()=>{
  const f=fixture(new Map(),true);await f.login(f.gate.entry());
  const waiting=f.ensure();await tick();assert.equal(f.state.opens,1);f.respond('cancel');
  assert.equal(await waiting,false);assert.equal(f.state.user,null);assert.equal(f.state.writes,0);
});
test('Kakao redirect intent is state-bound and consumed once; a cancelled Google popup cannot approve a later login',async()=>{
  const f=fixture();f.gate.rememberRedirect('a','signup');assert.equal(f.gate.takeRedirect('b'),'login');
  f.gate.rememberRedirect('a','signup');assert.equal(f.gate.takeRedirect('a'),'signup');assert.equal(f.gate.takeRedirect('a'),'login');
  await assert.rejects(f.gate.connect(async()=>{throw Error('cancel');},'signup'));
  const pending=f.ensure();await tick();f.respond('cancel');assert.equal(await pending,false);assert.equal(f.state.writes,0);
});
test('a Kakao callback can only restore an existing local screen for its own state',()=>{
  const f=fixture();
  f.gate.rememberRedirect('current','login','plans');
  assert.equal(f.gate.returnRoute('stale'),'');
  assert.equal(f.gate.returnRoute('current'),'plans');
  f.gate.takeRedirect('current');
  assert.equal(f.gate.returnRoute('current'),'');
  for (const route of ['newyear-example','newyear-personal']) {
    f.gate.rememberRedirect('annual','login',route);
    assert.equal(f.gate.returnRoute('wrong'),'');
    assert.equal(f.gate.returnRoute('annual'),route);
  }
  for (const route of ['unknown','https://example.invalid/']) {
    f.gate.rememberRedirect('test','login',route);
    assert.equal(f.gate.returnRoute('test'),'');
  }
});
test('a comparison returns only once to its own product after the matching login',()=>{
  const {gate}=fixture();
  gate.setLoginOffer({route:'relationship-report',comparison:{first:0,second:59}});
  gate.rememberRedirect('login-1','login','relationship-report');
  assert.equal(gate.returnRoute('wrong'),'');
  assert.equal(gate.takeReturnedOffer('relationship-report'),null);
  assert.equal(gate.returnRoute('login-1'),'relationship-report');
  assert.equal(gate.takeReturnedOffer('tool'),null);
  assert.equal(gate.takeReturnedOffer('relationship-report').first,0);
  gate.returnRoute('login-1');
  assert.equal(gate.takeReturnedOffer('relationship-report'),null);
  gate.setLoginOffer({route:'tool',comparison:{days:[]}});
  gate.open();
  gate.rememberRedirect('login-2','login','tool');
  gate.returnRoute('login-2');
  assert.equal(gate.takeReturnedOffer('tool'),null);
});
test('a failed record write or a switched identity never passes the account check',async()=>{
  const f=fixture();f.check();await f.login(f.gate.entry());f.state.failSave=true;
  assert.equal(await f.ensure(),false);assert.equal(f.state.writes,0);
  const g=fixture();g.check();await g.login(g.gate.entry());g.state.user={uid:'somebody-else'};g.gate.observe(g.state.user.uid);
  const pending=g.ensure();await tick();g.state.user={uid:'third'};g.gate.observe('third');assert.equal(await pending,false);assert.equal(g.state.writes,0);
});

test('temporary mobile read failure retains identity but cannot authorize until the server confirms',async()=>{
  const f=fixture(new Map([['google-1',{confirmed:true}]]),true);
  f.state.failRead='unavailable';
  assert.equal(await f.ensure(),false);
  assert.equal(f.state.user.uid,'google-1');
  assert.equal(f.gate.confirmed(),false);
  f.state.failRead=false;
  assert.equal(await f.ensure(),true);
  assert.equal(f.gate.confirmed(),true);
  assert.equal(f.state.writes,0);
});
test('a permission denial does not become a network retry',async()=>{
  const f=fixture();f.state.failRead='permission-denied';
  assert.equal(await f.ensure(),false);assert.equal(f.state.user,null);
});

test('unverified account on a returning device confirms once within the same sign-in',async()=>{
  const records=new Map(),f=fixture(records,true);
  await f.login(f.gate.entry());
  const first=f.ensure(),second=f.ensure();await tick();
  assert.equal(f.state.opens,1);assert.equal(f.state.writes,0);
  f.respond('confirm');assert(await first);assert(await second);
  assert.equal(f.state.writes,1);assert.equal(f.state.user.uid,'google-1');
  assert(await f.ensure());assert.equal(f.state.opens,1);
});
test('coupon choice stays with one comparison across popup or redirect sign-in',()=>{
  const {gate}=fixture();
  const offer={route:'relationship-report',comparison:{first:0,second:4},coupon:true};
  gate.setLoginOffer(offer);
  assert.equal(gate.takeCouponIntent('tool',offer.comparison),false);
  assert.equal(gate.takeCouponIntent(offer.route,{...offer.comparison}),false);
  assert.equal(gate.takeCouponIntent(offer.route,offer.comparison),true);
  assert.equal(gate.takeCouponIntent(offer.route,offer.comparison),false);
  gate.setLoginOffer(offer);
  gate.rememberRedirect('login-1','login',offer.route);
  assert.equal(gate.returnRoute('login-1'),offer.route);
  const saved=gate.takeReturnedOffer(offer.route);
  assert.equal(gate.takeCouponIntent(offer.route,saved),true);
  assert.equal(gate.takeCouponIntent(offer.route,saved),false);
  gate.setLoginOffer({...offer,coupon:false});
  assert.equal(gate.takeCouponIntent(offer.route,offer.comparison),false);
});
