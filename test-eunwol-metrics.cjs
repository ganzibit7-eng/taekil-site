'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

// Exercise the real offer and checkout code with no network, SDK or production host.
function fixture({state='checkout',owner='test',failure,adminPreview=false,price=6900}={}){
  const events=[],handoffs=[],storage=new Map(),journey=[];
  const node=()=>{
    const selectors=new Map(),listeners=new Map(),attrs=new Set();
    return {
      dataset:{},children:[],classList:{contains:()=>false},
      append(...items){this.children.push(...items);},after(){},remove(){},showModal(){this.open=true;},close(){this.open=false;},
      replaceChildren(...items){this.children=items;},
      getBoundingClientRect:()=>({top:0,bottom:1000,height:0}),
      getAttribute:()=>null,hasAttribute:key=>attrs.has(key),
      setAttribute:key=>attrs.add(key),removeAttribute:key=>attrs.delete(key),
      addEventListener:(key,fn)=>listeners.set(key,fn),
      dispatch:key=>listeners.get(key)?.(),
      querySelector(selector){
        if(!selectors.has(selector))selectors.set(selector,node());
        return selectors.get(selector);
      }
    };
  };
  const document=Object.assign(node(),{
    documentElement:node(),createElement:node,createTextNode:text=>text,
    getElementById:id=>document.querySelector('#'+id),querySelectorAll:()=>[]
  });
  document.documentElement.setAttribute('data-checkout-open','');
  const view=document.getElementById('view-eunwol');
  view.classList.contains=key=>key==='visible';
  const frame=view.querySelector('iframe'),gate=view.querySelector('#eunwolGate');
  const actions=gate.querySelector('.eunwol-actions');
  const input={topic:0};
  const accountStore={owner:()=>owner,snapshot:()=>({owner}),current:token=>token.owner===owner,
    getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key)};
  const handoff=type=>{if(failure==='open')throw Error('Unavailable');handoffs.push(type);};
  const location={href:'https://example.invalid/#eunwol',origin:'https://example.invalid',assign:()=>handoff('resume')};
  const window=Object.assign(node(),{
    location,innerHeight:700,TaekilCampaign:{activity:field=>events.push(field)},
    TaekilReportCoupons:{previewPrice(){}},TaekilReportCouponUse:{control:node},
    TaekilAccountAge:{takeReturnedOffer:()=>null,takeCouponIntent:()=>false},
    TaekilPrivacy:{confirmAI:async()=>false},
    TaekilReportJourney:{
      watch:(id,key)=>journey.push([id,key]),event:(id,key)=>journey.push([id,key]),
      paid:id=>journey.push([id,'paid']),remember:id=>journey.push([id,'remember']),
      returned:()=>false,benefit:()=>null
    },
    PayApp:{setParam(){},setTarget(){},payrequest:()=>handoff('checkout')}
  });
  const context=vm.createContext({
    window,location,document,accountStore,URL,MutationObserver:class{observe(){}},
    PAYAPP_USERID:'test',PAYAPP_FEEDBACK_URL:'https://example.invalid/',
    requestAnimationFrame(){},clearInterval(){},goTo(){},showToast(){},
  });
  const run=file=>vm.runInContext(fs.readFileSync(__dirname+'/'+file,'utf8'),context);
  run('checkout-availability.js');
  if(failure==='sdk')window.TaekilCheckout.loadSdk=async()=>false;
  run('account-report-client.js');
  window.TaekilAccountReport.request=async()=>({
    id:'a'.repeat(64),state,adminPreview,name:'은월의 귀인운 리포트',price,resumeUrl:'https://payapp.kr/example'
  });
  if(failure==='prepare')window.TaekilAccountReport.request=async()=>{throw Error('Order offline');};
  run('eunwol-access.js');
  const access=window.TaekilEunwolAccess;
  const reader={
    read(value){
      if(failure==='read')throw Error('Invalid preview');
      access.setMode('preview');
      access.offer(value);
    },
    open(){access.setMode('book');},clear(){access.setMode('story');}
  };
  frame.contentWindow={TaekilEunwolReader:reader};
  return {
    events,handoffs,access,frame,actions,journey,
    preview:()=>access.openPreview({input},{name:'test'}),
    buy:()=>actions.children[0].onclick(),
    restore(){window.TaekilAccountAge.takeReturnedOffer=()=>input;frame.dispatch('load');},
    login(name='test'){owner=name;window.dispatch('taekilso:authChanged');},
    load(){frame.contentWindow={TaekilEunwolReader:reader};frame.dispatch('load');},
    resumeLink:()=>gate.querySelector('[role=status]').children.at(-1)
  };
}

test('a failed reader navigation does not touch a foreign document or count a missing preview',()=>{
  const f=fixture();
  f.frame.contentWindow={get TaekilEunwolReader(){throw Error('inaccessible');}};
  f.frame.contentDocument=null;
  f.frame.getAttribute=()=>'/eunwol/?v=9';
  f.frame.style={removeProperty(key){delete this[key];}};
  let retry;
  f.frame.before=node=>{retry=node;node.remove=()=>{retry=null;};};
  f.preview();
  f.frame.dispatch('load');
  assert.deepEqual(f.events,[]);
  assert.equal(f.frame.style.display,'none');
  retry.onclick();
  f.frame.contentDocument={querySelector:()=>null};
  f.load();
  assert.equal(retry,null);
  assert.equal(f.frame.style.display,undefined);
  assert.deepEqual(f.events,['preview_eunwol']);
});

test('only a successfully displayed personal preview counts, including a slow iframe',()=>{
  const f=fixture({owner:null});
  f.access.setMode('demo');
  f.restore();
  assert.deepEqual(f.events,[]);
  f.frame.contentWindow=null;
  f.preview();
  assert.deepEqual(f.events,[]);
  f.load();
  f.login();
  f.load();
  assert.deepEqual(f.events,['preview_eunwol']);
  const failed=fixture({failure:'read'});
  failed.preview();
  assert.deepEqual(failed.events,[]);
});

test('checkout and resume record a single handoff, while SDK and payment errors only record failure',async()=>{
  for(const state of ['checkout','resume']){
    for(const failure of [null,'open','sdk']){
      const f=fixture({state,failure});
      f.preview();
      await f.buy();
      assert.deepEqual(f.handoffs,failure?[]:[state]);
      assert.deepEqual(f.events,['preview_eunwol','buy_eunwol',failure?'openError_eunwol':'checkout_eunwol']);
    }
  }
});

test('the shared checkout lock rejects double taps before another purchase or handoff is counted',async()=>{
  const f=fixture();
  f.preview();
  await Promise.all([f.buy(),f.buy()]);
  assert.deepEqual(f.handoffs,['checkout']);
  assert.deepEqual(f.events,['preview_eunwol','buy_eunwol','checkout_eunwol']);
});

test('an earlier order at a different price only counts on confirmed link selection',async()=>{
  const f=fixture({state:'resume',price:4900});
  f.preview();
  await f.buy();
  assert.deepEqual(f.events,['preview_eunwol','buy_eunwol']);
  f.resumeLink().dispatch('click');
  assert.deepEqual(f.events,['preview_eunwol','buy_eunwol','checkout_eunwol']);
});

test('Eunwol return opens the same offer without paying or leaking another account’s preview',async()=>{
  const f=fixture({failure:'prepare'});
  f.preview();
  assert.equal(f.access.resumeOffer(),false);
  await f.buy();
  assert.deepEqual(f.journey,[['eunwol','end'],['eunwol','price'],['eunwol','remember'],['eunwol','error']]);
  assert.equal(f.access.resumeOffer(),true);
  assert.equal(f.events.filter(field=>field==='buy_eunwol').length,1);
  assert.deepEqual(f.handoffs,[]);
  f.login('second');
  assert.equal(f.access.resumeOffer(),false);
});

test('Eunwol consent decline is separate from payment errors and a completed reading',async()=>{
  const f=fixture({state:'paid'});
  f.preview();
  await f.buy();
  assert.deepEqual(f.journey.at(-1),['eunwol','consent']);
  assert.deepEqual(f.handoffs,[]);
  assert.ok(!f.events.includes('read_eunwol'));
});

test('already owned reports count only after the book renders, excluding administrator previews',async()=>{
  for(const state of ['pending','paused','ready']){
    const f=fixture({state});
    f.preview();
    f.frame.contentWindow=null;
    await f.buy();
    assert.deepEqual(f.events,['preview_eunwol','buy_eunwol']);
    f.load();
    f.load();
    assert.deepEqual(f.events.slice(2),state==='ready'?['read_eunwol']:[]);
    assert.equal(f.journey.filter(([,step])=>step==='paid').length,state==='ready'?1:0);
    assert.deepEqual(f.handoffs,[]);
  }
  const admin=fixture({state:'ready',adminPreview:true});
  admin.preview();
  await admin.buy();
  assert(!admin.events.includes('read_eunwol'));
  assert.ok(!admin.journey.some(([,step])=>step==='paid'));
});
