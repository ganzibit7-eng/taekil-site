'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require.resolve('./account-report-client.js'),'utf8');
const {createStore}=require('./account-session-core.js');
const annual='taekilso_newyear_report_pending_v1';
function fixture(){
  let now=500,uid='u1',row=null,checkout=0,history=0,route,until,active=true,thrown=false;
  const events={},storage=()=>{
    const m=new Map();
    return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),m};
  };
  const local=storage(),session=storage();
  const store=createStore(local,session,()=>uid);
  const home={classList:{contains:()=>active}};
  const document={
    getElementById:id=>id==='view-home'?home:id==='homeDirectory'?{prepend:r=>row=r}:null,
    createElement:()=>({children:[],append(...nodes){this.children.push(...nodes)},remove(){row=null},setAttribute(){}}),
    querySelector:s=>({focus(){},scrollIntoView(){},click(){route=s}}),
    addEventListener:(name,fn)=>events[name]=fn
  };
  const window={
    accountStore:store,addEventListener:document.addEventListener,TaekilCheckout:{requireOpen:()=>true},
    PayApp:{setParam(){},setTarget(){},payrequest(){if(thrown)throw Error('offline');checkout++}},
    location:{assign(){checkout++}}
  };
  const ctx={URL,window,document,accountStore:store,sessionStorage:session,
    MutationObserver:class{constructor(fn){events.view=fn}observe(){}},
    PAYAPP_USERID:'test',PAYAPP_FEEDBACK_URL:'test',location:{origin:'https://example.org'},
    clearTimeout(){until=null},setTimeout(fn){until=fn;return 1},Date:class extends Date{static now(){return now}},
    openReportHistory(){history++},getAiRequestHeaders:async()=>({Authorization:'test'}),
    AbortSignal,fetch:async()=>({ok:true,json:async()=>({state:'ready',id:'stored-id'})})
  };
  vm.runInNewContext(src,ctx);
  const client=window.TaekilAccountReport;
  const pay=(pendingKey=annual)=>client.pay({price:1000,name:'title',state:'checkout',id:'stored-id',orderId:'order-id'},{name:'title',price:1000,pendingKey});
  return {client,pay,session,events,store,get row(){return row},get totals(){return [checkout,history,route]},
    login(id){uid=id;store.invalidate();events['taekilso:authChanged']()},
    timeout(){now+=1800001;until()},leave(){active=false;events.view()},fail(){thrown=true}};
}

test('recent checkout uses only an existing library action, never opens another payment',()=>{
  for(const [key,target] of [
    [annual,'[data-year-account-entry]'],['taekilso_pending_eunwol_report','#eunwolLoadLibrary'],
    ['taekilso_pending_relationship_report','#relationshipLoadLibrary'],
    ['taekilso_pending_date_report','#dateReportLoadLibrary'],
    ['seohwa-pending-report-v1','#loadSeohwaReports'],
    ...['dogyeom','ijun','mujin'].map(id=>['featured-pending-report-v1-'+id,'#loadSeohwaReports'])
  ]){
    const f=fixture();assert.equal(f.row,null);
    assert.equal(f.pay(key),true);
    const saved=JSON.parse([...f.session.m.values()][0]);
    assert.deepEqual(Object.keys(saved),['key','until']);
    f.events.pagehide();assert.equal(f.row,null);
    f.events.pageshow();assert.deepEqual(f.totals,[1,0,undefined]);
    f.row.children[0].onclick();
    assert.deepEqual(f.totals,[1,1,'#historyReportsPanel '+target]);
    f.leave();assert.equal(f.row,null);
  }
});
test('reminder expires or dismisses without deleting any pending order',()=>{
  for(const action of [f=>f.timeout(),f=>f.row.children[1].onclick(),f=>f.client.clearCheckoutReminder(annual)]){
    const f=fixture();f.pay();action(f);f.events.pageshow();
    assert.equal(f.row,null);assert.equal(f.session.m.size,0);assert.equal(f.store.getItem(annual),'stored-id');
  }
});
test('owner switch and sign out clear reminders and stale controls',()=>{
  for(const who of ['u2',null]){
    const f=fixture();f.pay();const old=f.row.children[0];
    f.login(who);old.onclick();assert.equal(f.row,null);assert.equal(f.session.m.size,0);
    assert.deepEqual(f.totals,[1,0,undefined]);f.login('u1');assert.equal(f.row,null);
  }
});
test('SDK failure, lost storage and unrecognized checkout keys do not create a reminder',()=>{
  const f=fixture();f.fail();assert.throws(()=>f.pay(),/offline/);assert.equal(f.row,null);
  const g=fixture();g.pay('foreign');assert.equal(g.row,null);
  g.session.setItem=()=>{throw Error('private mode')};assert.ok(g.pay());assert.equal(g.row,null);
});
test('explicit resume can show a shortcut until the server confirms that report',async()=>{
  const f=fixture();
  const resumed=f.client.showResume({},{resumeUrl:'https://payapp.kr/test',price:1000,id:'stored-id'},'seohwa-pending-report-v1',1000);
  assert.equal(resumed,true);assert.ok(f.row);
  await f.client.request('/api/seohwa-report',{operation:'open',id:'stored-id'},f.store.snapshot());
  assert.equal(f.row,null);assert.deepEqual(f.totals,[1,0,undefined]);
});
