const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {createStore}=require('./account-session-core.js');
const catalog=require('./reading-salon-core.js');

function setup(){
  const memory=()=>{
    const entries=new Map();
    return {getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,v),removeItem:k=>entries.delete(k)};
  };
  const sessionStorage=memory(),local=memory(),events=[],routes=[],listeners={};
  let owner=null,now=1000000000,row,callback;
  const accountStore=createStore(local,sessionStorage,()=>owner);
  const anchor={after(node){row=node;}};
  function createElement(){
    return {dataset:{},children:[],isConnected:true,
      setAttribute(k,v){this[k]=v;},append(...children){this.children.push(...children);},
      remove(){if(row===this)row=null;},replaceChildren(...children){this.children=children;},
      closest(){return null;},querySelector(){return null;}};
  }
  const window={accountStore,TaekilReadings:catalog,TaekilCampaign:{activity(name){events.push(name);}},
    addEventListener(name,fn){listeners[name]=fn;}};
  const document={body:{},createElement,querySelector:()=>anchor,querySelectorAll:()=>[],
    getElementById:()=>null,addEventListener(){}};
  const context={window,document,sessionStorage,Date:{now:()=>now},setTimeout(){},clearTimeout(){},
    MutationObserver:class{observe(){}},goTo:r=>routes.push(r),
    IntersectionObserver:class{constructor(fn){callback=fn;}observe(){}unobserve(){}}};
  vm.runInNewContext(fs.readFileSync(require.resolve('./report-journey.js'),'utf8'),context);
  return {api:window.TaekilReportJourney,accountStore,events,routes,sessionStorage,element:createElement,
    user(uid){owner=uid;listeners['taekilso:authChanged']();},tick(ms){now+=ms;listeners.pageshow();},
    row:()=>row,expose(target,ratio,hidden=false){document.hidden=hidden;callback([{target,isIntersecting:true,intersectionRatio:ratio}]);}};
}

test('login intent belongs to one product for ten minutes and contains no input data',()=>{
  const t=setup(),k='taekilso_offer_signin_v1';
  t.api.loginIntent('unknown');
  assert.equal(t.sessionStorage.getItem(k),null);
  t.api.loginIntent('eunwol');
  assert.deepEqual(JSON.parse(t.sessionStorage.getItem(k)),{id:'eunwol',at:1000000000});
  assert.equal(t.api.returned('eunwol'),false);
  t.user('a');
  assert.equal(t.api.returned('ijun'),false);
  assert.equal(t.api.returned('eunwol'),true);
  assert.equal(t.api.returned('eunwol'),false);
  t.user(null);
  t.api.loginIntent('seohwa');
  t.tick(600000);t.user('b');
  assert.equal(t.api.returned('seohwa'),false);
  assert.deepEqual(t.events,['journey_login_eunwol']);
  assert.equal(t.row(),null);
});

test('recent offer is scoped, dismissible, cleared by reading and expires after a day',()=>{
  const t=setup();
  t.api.remember('dogyeom');assert.ok(!t.row());
  t.user('a'); t.api.remember('dogyeom');
  const old=t.row().children[0];
  assert.deepEqual(JSON.parse(t.accountStore.getItem('taekilso_recent_offer_v1')),{id:'dogyeom',at:1000000000});
  t.user('b');old.onclick();assert.ok(!t.row());assert.deepEqual(t.events,[]);
  t.user('a');t.row().children[0].onclick();
  assert.deepEqual(t.routes,['topic-wealth']);assert.deepEqual(t.events,['journey_resume_dogyeom']);
  t.row().children[1].onclick();assert.ok(!t.row());
  t.api.remember('ijun');t.api.paid('ijun',t.element());assert.ok(!t.row());
  t.api.remember('moving');t.tick(86400000);assert.ok(!t.row());
});

test('only visible exposures count, once per node, product and stage',()=>{
  const t=setup(),el=t.element();
  t.api.watch('opening','price',el);t.api.watch('opening','price',el);
  t.expose(el,.49);t.expose(el,1,true);assert.deepEqual(t.events,[]);
  t.expose(el,.5);t.api.watch('opening','price',el);t.expose(el,.8);
  t.api.watch('moving','price',el);t.expose(el,.8);
  assert.deepEqual(t.events,['journey_price_opening','journey_price_moving']);
});

test('all nine endings offer three different public routes, without starting checkout',()=>{
  for(const source of Object.values(catalog.folios).filter(id=>id!=='newyear')){
    const t=setup(),container=t.element();
    t.api.paid(source,container);
    const [,tabs,link]=container.children[0].children;
    assert.equal(tabs.children.length,3);
    assert.deepEqual(t.events,[]);
    for(const tab of tabs.children){
      tab.onclick();assert.equal(tab['aria-pressed'],'true');link.onclick();
    }
    assert.equal(new Set(t.routes).size,3);
    assert.ok(t.routes.every(route=>catalog.reports.some(r=>r.route===route&&catalog.folios[r.id]!==source)));
    assert.deepEqual(t.events,Array(3).fill('journey_next_'+source));
  }
});
