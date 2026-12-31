/* Aggregate only. No question, date of birth, name, full URL or referrer query is sent. */
(()=>{
 'use strict';
 const SESSION='taekilso_metrics_session_v1';
 const campaign=window.TaekilCampaignCore.campaignFromUrl(location.href);
 const enabled=()=>window.TaekilMetricsPreference?.enabled()===true;
 function randomId(){
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
 }
 function sessionId(){
  try{
   const saved=sessionStorage.getItem(SESSION);
   if(/^[a-f0-9]{32}$/.test(saved||''))return saved;
   const id=randomId();sessionStorage.setItem(SESSION,id);return id;
  }catch(_){return randomId();}
 }
 try{localStorage.removeItem('taekilso_campaign_v1');sessionStorage.removeItem('taekilso_preview_funnel_v1');}catch(_){}
 const sent=new Set(),pending=new Set();
 // Tab-only flags; no identity, order key, URL or amount is retained.
 const moonKey='taekilso_moon_a_entry',payKey='taekilso_moon_a_checkout';
 const moonEvents={igAnnualLanding:'moonLanding',igAnnualStart:'moonStart',
   igAnnualPreview:'moonPreview',igAnnualLogin:'moonLogin',igAnnualTrial:'moonTrial',
   igAnnualSignup:'moonSignup',buy_newyear:'moonBuy',checkout_newyear:'moonCheckout'};
 const counted=new Set();
 function clearMoon(){sessionStorage.removeItem(moonKey);sessionStorage.removeItem(payKey);}
 function recent(key){
   const time=Number(sessionStorage.getItem(key)),age=Date.now()-time;
   return time>0&&age>=0&&age<2*3600000;
 }
 try{
   const url=new URL(location.href),q=url.searchParams;
   if(!enabled()||['utm_campaign','utm_source','utm_medium','utm_content','n_campaign'].some(key=>q.has(key))){
     clearMoon();
     if(enabled()&&['/','/consultation/newyear/'].includes(url.pathname)&&
        ['','#newyear','#newyear-example','#newyear-trial'].includes(url.hash)&&
        !['annualOrder','code','error','n_campaign'].some(k=>q.has(k))&&
        campaign==='instagram_newyear_2027'&&q.get('utm_source')==='instagram'&&
        q.get('utm_medium')==='paid_social'&&q.get('utm_content')==='moon_a')
       sessionStorage.setItem(moonKey,String(Date.now()));
   }
 }catch(_){}
 function moonStage(field){
   try{
     if(!enabled()||!recent(moonKey))return;
     const stage=moonEvents[field];
     if(!stage)return;
     if(stage==='moonCheckout')sessionStorage.setItem(payKey,String(Date.now()));
     if(counted.has(stage))return;
     counted.add(stage);
     if(stage==='moonSignup'||stage==='moonTrial')void emit({kind:'funnel',field:stage});
     else void activity(stage);
   }catch(_){}
 }
 function annualReturn(state){
   try{
     if(state==='pending')return;
     const paid=state==='paid'&&enabled()&&recent(moonKey)&&recent(payKey);
     sessionStorage.removeItem(payKey);
     if(paid)void activity('moonPaidView');
   }catch(_){}
 }
 const instagramSignup='taekilso_ig_annual_signup_at';
 const instagramStages=new Set(['igAnnualLanding','igAnnualStart','igAnnualPreview','igAnnualLogin','igAnnualSignup','igAnnualTrial']);
 function instagramAnnual(field){
   if(instagramStages.has(field)){moonStage(field);void emit({kind:'funnel',field});}
 }
 async function post(event,actor){
  const headers={'Content-Type':'application/json'};
  if(actor&&!actor.isAnonymous)headers.Authorization='Bearer '+await actor.getIdToken();
  if(!enabled())return null;
  return fetch(AI_CHAT_URL.replace(/\/ai-chat$/,'/admin-report'),{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',headers,body:JSON.stringify(event),keepalive:true});
 }
 async function emit(event){
  if(!['taekilso.com','www.taekilso.com'].includes(location.hostname))return;
  await firebaseAuthSettled;if(typeof canRecordVisitorAnalytics!=='function'||!canRecordVisitorAnalytics())return;
  const actor=firebase.auth().currentUser,key=getKstDateKey()+'|'+(actor?.uid||'guest')+'|'+JSON.stringify(event);
  if(sent.has(key)||pending.has(key))return;pending.add(key);
  try{
   const session=event.field==='signups'||event.field==='reportSignups'?randomId():sessionId();
   const response=await post({session,...event},actor);if(!response)return;
   if(response.ok)sent.add(key);else console.warn('방문 집계가 지연되었습니다.',response.status);
  }catch(_){console.warn('방문 집계가 지연되었습니다.');}finally{pending.delete(key);}
 }
 const cardTopics = ["love","wealth","career","wedding","first-date","reunion","marriage","career-start","side-job","saving","career-growth","study-routine","exam-planning","major-choice","new-learning","first-home","family-boundaries","work-rest","friendships","move-planning","opening-plan","contract-prep","yeonwoo","newyear"];
 const reportTopics = ['love','wealth','reunion','career','newyear','date','relationship','eunwol'];
 const personalReaders=['seohwa','dogyeom','mujin','ijun','eunwol'];
 const dateReaders=['date','moving','opening'];
 const offerFields=[
  ...[...personalReaders,'relationship',...dateReaders].flatMap(id=>
    ['end','pages','price','excerpt','login','resume','error','next'].map(stage=>'journey_'+stage+'_'+id)),
  ...personalReaders.map(id=>'journey_consent_'+id),
  ...dateReaders.flatMap(id=>['visit','preview','buy','read','checkout','openError'].map(stage=>'journey_'+stage+'_'+id))
 ];
 const allowedActions = new Set([
   ...offerFields,
   'moonLanding','moonStart','moonPreview','moonLogin','moonBuy','moonCheckout','moonPaidView',
   'annualDaily','annualTrialRead','annualCompare','annualPages','annualPrice','annualResume','annualCompanion',
   'annualTrialEnd','annualPayReturn','annualOrderError','annualConsentExit','annualOfferResume','annualExcerpt',
   ...['love','wealth','reunion','career'].map(topic=>'firstPage_'+topic),
   'exampleReads','consultationOpens','homeBasicStart','basicResult','loginStart',
   ...cardTopics.map(topic=>'card_'+topic),
   ...reportTopics.map(topic=>'visitReport_'+topic),
   ...reportTopics.flatMap(topic=>['preview','buy','checkout','openError','read'].map(stage=>stage+'_'+topic))
 ]);
 document.addEventListener('click',event=>{
   const card=event.target.closest?.('#homeDirectory [data-story-topic]');
   if(card&&!reportTopics.includes(card.dataset.storyTopic))activity('card_'+card.dataset.storyTopic);
   const provider=event.target.closest?.('#authOverlay button[data-provider]:not(:disabled)');
   if(provider){
     activity('loginStart');
     moonStage('igAnnualLogin');
     try{
       if(provider.closest('.annual-instagram-auth[data-instagram-annual-ad]')){
         sessionStorage.setItem(instagramSignup,String(Date.now()));
         instagramAnnual('igAnnualLogin');
       }else sessionStorage.removeItem(instagramSignup);
     }catch(_){}
   }
 },true);
 window.addEventListener('taekilso:signupCreated',()=>{
   moonStage('igAnnualSignup');
   try{
     const age=Date.now()-Number(sessionStorage.getItem(instagramSignup));
     sessionStorage.removeItem(instagramSignup);
     if(age>=0&&age<15*60000)instagramAnnual('igAnnualSignup');
   }catch(_){}
 });
 async function activity(field){
  if(field==='buy_newyear'||field==='checkout_newyear')moonStage(field);
  if(!['taekilso.com','www.taekilso.com'].includes(location.hostname)||!enabled()||!allowedActions.has(field))return;
  await firebaseAuthSettled;
  if(!canRecordVisitorAnalytics())return;
  const event={kind:'activity',field,eventId:randomId()};
  for(let i=0;i<2&&enabled();i++){
   try{const r=await post(event,null);if(!r || r.status<500)return;}catch(_){}
  }
 }
 window.TaekilCampaign={analytics:()=>enabled()?{seoSlug:typeof getSeoAttribution==='function'?getSeoAttribution()?.slug||'':''}:{disabled:true},emit,activity,instagramAnnual,annualReturn};
 // Observe route entry, including direct links and back/forward restoration.
 // A transport retry reuses the original event ID inside activity().
 const reportViews={
   'view-topic-love':'love','view-topic-wealth':'wealth','view-topic-reunion':'reunion',
   'view-topic-career':'career','view-newyear':'newyear','view-moving':'date','view-relationship-report':'relationship',
   'view-eunwol':'eunwol'
 };
 // Keep the original public visit counter intact. These private entrance
 // counts name the page visited, not the eventual date chosen on the form.
 const dateViews={'view-tool':'date','view-opening':'opening','view-moving':'moving'};
 let activeReport=null,activeDateView=null;
 function observeReportEntry(restored=false){
   const id=document.querySelector('.view.visible')?.id;
   const topic=reportViews[id]||null;
   const returnFlag=topic==='newyear'?'annualOrder':topic==='eunwol'?'eunwolReport':null;
   const returningFromCheckout=returnFlag&&new URL(location.href).searchParams.has(returnFlag);
   if(topic&&!returningFromCheckout&&(topic!==activeReport||restored))activity('visitReport_'+topic);
   const datePage=dateViews[id]||null;
   if(datePage&&(datePage!==activeDateView||restored))activity('journey_visit_'+datePage);
   activeDateView=datePage;
   activeReport=topic;
 }
 const reportEntryObserver=new MutationObserver(()=>observeReportEntry());
 for(const id of Object.keys({...reportViews,...dateViews})){
   const view=document.getElementById(id);
   if(view)reportEntryObserver.observe(view,{attributes:true,attributeFilter:['class']});
 }
 window.addEventListener('pageshow',event=>{if(event.persisted)observeReportEntry(true);});
 observeReportEntry();
 recordVisit=()=>emit({kind:'visit',channel:detectTrafficSource().channel,...(campaign?{campaign}:{})});
 recordTrafficSource=()=>{}; // Included atomically with the visit; never count twice.
 bumpStat=field=>{if(field==='visits')recordVisit();else if(field==='signups')emit({kind:'funnel',field});};
 bumpDailyFunnel=field=>{if(!['purchases','firstAiAnswers','freeLimitExhausted'].includes(field))emit({kind:'funnel',field});};
 bumpDailySeoLanding=(field,slug)=>{if(['visits','signups'].includes(field)&&TAEKILSO_SEO_GUIDE_SLUGS.has(slug))emit({kind:'seo',field,slug});};
 // Register after auth restoration even if the original script started earlier.
 Promise.resolve(firebaseAuthSettled).then(()=>{recordVisit();const a=getSeoAttribution();if(a)bumpDailySeoLanding('visits',a.slug);});
})();
