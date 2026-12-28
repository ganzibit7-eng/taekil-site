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
 const instagramSignup='taekilso_ig_annual_signup_at';
 const instagramStages=new Set(['igAnnualLanding','igAnnualStart','igAnnualPreview','igAnnualLogin','igAnnualSignup','igAnnualTrial']);
 function instagramAnnual(field){
   if(instagramStages.has(field))void emit({kind:'funnel',field});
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
 const reportTopics = ['love','wealth','reunion','career','newyear','date','relationship'];
 const allowedActions = new Set([
   'annualDaily','annualTrialRead','annualCompare','annualPages','annualPrice','annualResume','annualCompanion',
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
     try{
       if(provider.closest('.annual-instagram-auth[data-instagram-annual-ad]')){
         sessionStorage.setItem(instagramSignup,String(Date.now()));
         instagramAnnual('igAnnualLogin');
       }else sessionStorage.removeItem(instagramSignup);
     }catch(_){}
   }
 },true);
 window.addEventListener('taekilso:signupCreated',()=>{
   try{
     const age=Date.now()-Number(sessionStorage.getItem(instagramSignup));
     sessionStorage.removeItem(instagramSignup);
     if(age>=0&&age<15*60000)instagramAnnual('igAnnualSignup');
   }catch(_){}
 });
 async function activity(field){
  if(!['taekilso.com','www.taekilso.com'].includes(location.hostname)||!enabled()||!allowedActions.has(field))return;
  await firebaseAuthSettled;
  if(!canRecordVisitorAnalytics())return;
  const event={kind:'activity',field,eventId:randomId()};
  for(let i=0;i<2&&enabled();i++){
   try{const r=await post(event,null);if(!r || r.status<500)return;}catch(_){}
  }
 }
 window.TaekilCampaign={analytics:()=>enabled()?{seoSlug:typeof getSeoAttribution==='function'?getSeoAttribution()?.slug||'':''}:{disabled:true},emit,activity,instagramAnnual};
 // Observe route entry, including direct links and back/forward restoration.
 // A transport retry reuses the original event ID inside activity().
 const reportViews={
   'view-topic-love':'love','view-topic-wealth':'wealth','view-topic-reunion':'reunion',
   'view-topic-career':'career','view-newyear':'newyear','view-moving':'date','view-relationship-report':'relationship'
 };
 let activeReport=null;
 function observeReportEntry(restored=false){
   const id=document.querySelector('.view.visible')?.id;
   const topic=reportViews[id]||null;
   const returningFromCheckout=topic==='newyear'&&new URL(location.href).searchParams.has('annualOrder');
   if(topic&&!returningFromCheckout&&(topic!==activeReport||restored))activity('visitReport_'+topic);
   activeReport=topic;
 }
 const reportEntryObserver=new MutationObserver(()=>observeReportEntry());
 for(const id of Object.keys(reportViews)){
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
