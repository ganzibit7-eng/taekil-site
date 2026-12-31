const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const C=require('./campaign-attribution-core');
test('only a campaign label from this visit is read',()=>{
 const campaign=query=>C.campaignFromUrl('https://taekilso.com/?'+query);
 assert.equal(campaign('utm_campaign=겨울 상담&utm_content=private&email=test@example.com'),'겨울 상담');
 assert.equal(campaign('n_campaign=cmp-a001-01-00000012345'),'cmp-a001-01-00000012345');
 for(const q of ['','utm_source=naver','utm_campaign=user@example.com','utm_campaign=010-1234-5678','n_keyword=private'])assert.equal(campaign(q),'');
});
test('orders and client rules accept no campaign fields',()=>{
 assert.doesNotMatch(fs.readFileSync('src/home/checkout.js','utf8'),/attribution|utm_campaign/);
 const rules=fs.readFileSync('firebase/firestore.rules','utf8').split('match /paymentOrders/')[1].split('match /inquiries/')[0];
 assert.doesNotMatch(rules,/attribution|campaign/);
});
test('browser telemetry cannot write confirmed payment or first-answer events and contains no direct database mutations',()=>{
 const source=fs.readFileSync('campaign-attribution.js','utf8');assert(!/\.collection\(/.test(source));assert(source.includes("['purchases','firstAiAnswers','freeLimitExhausted']"));assert(source.includes('await firebaseAuthSettled'));assert(source.includes('canRecordVisitorAnalytics()'));assert(!source.includes('sajuProfile'));
});

test('report visits count each entry and browser restoration, skip order returns and respect opt-out',async()=>{
 const vm=require('node:vm'),{webcrypto}=require('node:crypto');
 const events=[],clicks=new Map(),windowEvents=new Map();
 let visible='view-newyear',enabled=true,allowed=true,change,currentUser=null;
 const location=new URL('https://taekilso.com/?utm_campaign=newyear#newyear');
 const context={location,URL,crypto:webcrypto,localStorage:{removeItem(){}},sessionStorage:new Map(),
   window:{TaekilCampaignCore:C,TaekilMetricsPreference:{enabled:()=>enabled},addEventListener:(type,cb)=>windowEvents.set(type,cb)},
   canRecordVisitorAnalytics:()=>allowed,firebaseAuthSettled:Promise.resolve(),firebase:{auth:()=>({currentUser})},
   getSeoAttribution:()=>null,detectTrafficSource:()=>({channel:'direct'}),getKstDateKey:()=>'2026-12-04',
   recordVisit:null,recordTrafficSource:null,bumpStat:null,bumpDailyFunnel:null,bumpDailySeoLanding:null,AI_CHAT_URL:'https://fixture.invalid/api/ai-chat',
   fetch:async(_,options)=>{
     const event=JSON.parse(options.body);
     if(event.kind==='activity'){
       assert.equal(options.headers.Authorization,undefined);
       assert.equal(options.credentials,'omit');
       assert.equal(options.referrerPolicy,'no-referrer');
       assert.deepEqual(Object.keys(event).sort(),['eventId','field','kind']);
     }
     events.push(event);return {ok:true,status:200};
   },
   document:{getElementById:id=>({id}),querySelector:()=>visible?{id:visible}:null,addEventListener:(type,cb)=>clicks.set(type,cb)},
   MutationObserver:class{constructor(cb){change=cb;}observe(){}}
 };
 vm.runInNewContext(fs.readFileSync('campaign-attribution.js','utf8'),context);
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 const entries=topic=>events.filter(e=>e.field==='visitReport_'+(topic||'newyear')).length;
 await flush();assert.equal(entries(),1);
 change();await flush();assert.equal(entries(),1);
 visible='view-home';change();
 clicks.get('click')({target:{closest:s=>s.includes('data-story-topic')?{dataset:{storyTopic:'wealth'}}:null}});
 visible='view-topic-wealth';change();await flush();assert.equal(entries('wealth'),1);
 assert(!events.some(e=>e.field==='card_wealth'));
 visible='view-newyear';change();await flush();assert.equal(entries(),2);
 windowEvents.get('pageshow')({persisted:true});await flush();assert.equal(entries(),3);
 assert.equal(new Set(events.filter(e=>e.field==='visitReport_newyear').map(e=>e.eventId)).size,3);
 visible='view-home';change();location.search='?annualOrder=test';visible='view-newyear';change();await flush();assert.equal(entries(),3);
 visible='view-home';change();location.search='?eunwolReport=1';visible='view-eunwol';change();await flush();assert.equal(entries('eunwol'),0);
 location.search='';change();await flush();assert.equal(entries('eunwol'),0);
 visible='view-home';change();visible='view-eunwol';change();change();await flush();assert.equal(entries('eunwol'),1);
 currentUser={uid:'member',isAnonymous:false,getIdToken:async()=>'test-token'};
 const {activity}=context.window.TaekilCampaign;
 for(const name of ['tool','moving','opening']){
   visible='view-'+name;change();change();await flush();
   const id=name==='tool'?'date':name;
   assert.equal(events.filter(item=>item.field==='journey_visit_'+id).length,1);
 }
 const fields=['annualTrialEnd','annualPayReturn','annualOrderError','annualConsentExit','annualOfferResume','annualExcerpt',
   'preview_eunwol','buy_eunwol','checkout_eunwol','openError_eunwol','read_eunwol',
   'journey_price_seohwa','journey_pages_eunwol','journey_excerpt_ijun','journey_login_mujin',
   'journey_next_dogyeom','journey_error_relationship','journey_resume_date','journey_consent_eunwol',
   'journey_preview_opening','journey_checkout_moving','journey_openError_date'];
 const start=events.length;
 for(const field of [...fields,'moonExcerpt','annualPaid','purchases','paid_eunwol','unexpected','journey_paid_moving','journey_consent_opening','journey_buy_seohwa'])await activity(field);
 assert.deepEqual(events.slice(start).map(e=>e.field),fields);
 allowed=false;await activity('annualTrialEnd');await activity('read_eunwol');allowed=true;
 visible='view-home';change();enabled=false;location.search='';visible='view-newyear';change();await flush();assert.equal(entries(),3);
 for(const field of fields)await activity(field);
 assert.deepEqual(events.slice(start).map(e=>e.field),fields);
});
