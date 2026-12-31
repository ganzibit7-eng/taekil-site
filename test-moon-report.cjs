const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const core=require('./campaign-attribution-core');
const url='https://taekilso.com/?utm_source=instagram&utm_medium=paid_social&utm_campaign=instagram_newyear_2027&utm_content=moon_a#newyear-trial';
const flush=()=>new Promise(r=>setImmediate(r));
function fixture(){
 const events=[],store=new Map(),sessionStorage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k),removeItem:k=>store.delete(k)};
 let active=true;
 function page(href){
  const listeners={};const window={TaekilCampaignCore:core,TaekilMetricsPreference:{enabled:()=>active},addEventListener:(name,cb)=>{listeners[name]=cb}};
  vm.runInNewContext(fs.readFileSync('campaign-attribution.js','utf8'),{
   window,location:new URL(href),URL,sessionStorage,localStorage:{removeItem(){}},crypto:require('node:crypto').webcrypto,
   firebaseAuthSettled:Promise.resolve(),firebase:{auth:()=>({currentUser:null})},canRecordVisitorAnalytics:()=>active,
   AI_CHAT_URL:'https://fixture.invalid/ai-chat',getKstDateKey:()=> '2026-12-31',getSeoAttribution:()=>null,
   detectTrafficSource:()=>({channel:'instagram'}),recordVisit:null,recordTrafficSource:null,bumpStat:null,bumpDailyFunnel:null,bumpDailySeoLanding:null,
   document:{querySelector:()=>null,addEventListener(){},getElementById:()=>null},MutationObserver:class{observe(){}},
   fetch:async(_,o)=>{events.push(JSON.parse(o.body));return {ok:true,status:200}}
  });return {...window.TaekilCampaign,signup:()=>listeners['taekilso:signupCreated']()};
 }
 return {page,events,store,off:()=>{active=false}};
}
test('moon A stages and one anonymous paid return after checkout',async()=>{
 const {page,events}=fixture(),c=page(url);
 for(const stage of ['Landing','Landing','Start','Preview','Login','Trial'])c.instagramAnnual('igAnnual'+stage);
 c.signup();c.signup();c.annualReturn('paid');await c.activity('buy_newyear');await c.activity('checkout_newyear');
 const back=page('https://taekilso.com/?annualOrder=example#newyear');
 back.annualReturn('pending');back.annualReturn('paid');back.annualReturn('paid');await flush();
 const rows=events.filter(e=>e.field?.startsWith('moon'));
 assert.deepEqual(rows.map(e=>e.field).sort(),['moonLanding','moonStart','moonPreview','moonLogin','moonSignup','moonTrial','moonBuy','moonCheckout','moonPaidView'].sort());
 assert.deepEqual(Object.keys(rows.find(e=>e.field==='moonPaidView')).sort(),['eventId','field','kind']);
});
test('no paid view for other ads, cancelled orders, disabled metrics, expired tab or replacement campaign',async()=>{
 for(const mode of ['other','cancelled','disabled','expired','replacement','review','missing']){
  const f=fixture(),c=f.page(mode==='other'?url.replace('moon_a','sheep_c'):url);
  await c.activity('checkout_newyear');
  if(mode==='disabled')f.off();
  if(mode==='expired')f.store.set('taekilso_moon_a_entry','10');
  if(mode==='replacement')f.page('https://taekilso.com/?utm_campaign=other');
  if(['review','missing','cancelled'].includes(mode))c.annualReturn(mode);
  c.annualReturn('paid');await flush();
  assert(!f.events.some(e=>e.field==='moonPaidView'),mode);
 }
});
