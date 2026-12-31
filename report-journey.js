// Offer helpers are optional. Reading, coupons and checkout do not depend on them.
(() => {
  'use strict';
  const store=window.accountStore;
  const key='taekilso_recent_offer_v1', intentKey='taekilso_offer_signin_v1';
  const day=86400000;
  // Source folio -> reader-selected follow-up questions and existing catalog entries.
  const paths={
    seohwa:[['둘의 대화','pair'],['도울 사람','eunwol'],['올해의 흐름','year']],
    dogyeom:[['일과 보상','career'],['동업과 협력','eunwol'],['개업 준비','opening']],
    mujin:[['수입과 지출','wealth'],['나의 조력자','eunwol'],['독립 준비','opening']],
    ijun:[['대화 방식','pair'],['연애 습관','love'],['올해의 흐름','year']],
    eunwol:[['일과 사람','career'],['둘의 관계','pair'],['돈과 약속','wealth']],
    relationship:[['연애 습관','love'],['중요한 날','dates'],['올해의 흐름','year']],
    moving:[['이사와 돈','wealth'],['가족과 조율','pair'],['다른 일정','dates']],
    opening:[['가게와 돈','wealth'],['동업과 협력','eunwol'],['일하는 방식','career']],
    date:[['두 사람','pair'],['이사 일정','move'],['개업 준비','opening']]
  };
  function node(tag,className,copy){
    const el=document.createElement(tag);
    el.className=className;
    if(tag==='button')el.type='button';
    if(copy)el.textContent=copy;
    return el;
  }
  function event(id,stage){
    if(Object.hasOwn(paths,id))window.TaekilCampaign?.activity('journey_'+stage+'_'+id);
  }
  // Only count a real, visible page section. A rerender of the same node is not a second exposure.
  const watching=new Map(),seen=new WeakMap();
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    for(const entry of entries){
      const item=watching.get(entry.target);
      if(!item||!entry.target.isConnected||!entry.isIntersecting||entry.intersectionRatio<.5||document.hidden)continue;
      for(const [field,[id,stage]] of item){
        if(!seen.has(entry.target))seen.set(entry.target,new Set());
        seen.get(entry.target).add(field);
        event(id,stage);
      }
      observer.unobserve(entry.target);
      watching.delete(entry.target);
    }
  },{threshold:.5}):null;
  function watch(id,stage,target){
    if(!observer||!target||!Object.hasOwn(paths,id))return;
    const field=id+'_'+stage;
    if(seen.get(target)?.has(field))return;
    if(!watching.has(target))watching.set(target,new Map());
    watching.get(target).set(field,[id,stage]);
    observer.observe(target);
  }
  const auth=()=>!!store?.owner();
  function benefit(id){
    const line=node('p','journey-benefit');
    line.dataset.readerOffer=id;
    line.append(node('strong','','첫 가입 시 리포트 2,000원 할인'),node('span','','대상 계정에 한 번 지급돼요. 결제 전에 적용 금액을 확인하세요.'));
    line.hidden=auth();
    return line;
  }
  const recent=(item,ttl)=>item&&Object.hasOwn(paths,item.id)&&Number.isSafeInteger(item.at)&&
    Date.now()>=item.at&&Date.now()-item.at<ttl;
  function loginIntent(id){
    try{
      sessionStorage.removeItem(intentKey);
      if(Object.hasOwn(paths,id)&&!auth())sessionStorage.setItem(intentKey,JSON.stringify({id,at:Date.now()}));
    }catch{}
  }
  function returned(id){
    try{
      if(!auth())return false;
      const intent=JSON.parse(sessionStorage.getItem(intentKey));
      if(!intent||intent.id!==id)return false;
      sessionStorage.removeItem(intentKey);
      if(!recent(intent,600000))return false;
      remember(id);
      event(id,'login');
      return true;
    }catch{return false;}
  }
  function marker(){
    try{
      if(!auth())return null;
      const value=JSON.parse(store.getItem(key));
      if(recent(value,day))return value;
      if(value)store.removeItem(key);
    }catch{}
    return null;
  }
  function remember(id){
    if(!auth()||!Object.hasOwn(paths,id))return;
    store.setItem(key,JSON.stringify({id,at:Date.now()}));
    refresh();
  }
  function resume(id){
    if(id==='relationship')return window.TaekilRelationshipResume?.();
    if(id==='eunwol')return window.TaekilEunwolAccess?.resumeOffer?.();
    if(['date','moving','opening'].includes(id))return window.TaekilDateReport?.resume?.(id);
    return window.TaekilSeohwaReport?.resumeOffer?.(id);
  }
  let row,timer;
  function refresh(){
    document.querySelectorAll('.journey-benefit').forEach(line=>{line.hidden=auth();});
    clearTimeout(timer);
    row?.remove();
    const home=document.querySelector('#view-home.visible #homeDirectory [data-home-opening]');
    const saved=marker(),catalog=window.TaekilReadings;
    if(!home||!saved||!catalog)return;
    const report=catalog.reports.find(item=>catalog.folios[item.id]===saved.id);
    if(!report)return;
    const actor=store.snapshot();
    const valid=()=>store.current(actor)&&marker()?.at===saved.at&&marker()?.id===saved.id;
    row=node('aside','journey-return');
    const link=node('button','journey-reopen');
    link.append(node('strong','',report.title),node('span','','보던 리포트 다시 보기'));
    link.onclick=()=>{
      if(!valid())return refresh();
      event(saved.id,'resume');
      // Never reconstruct a birth profile or start checkout from a saved marker.
      if(!resume(saved.id))goTo(report.route);
    };
    const close=node('button','journey-dismiss','×');
    close.setAttribute('aria-label','보던 리포트 안내 닫기');
    close.onclick=()=>{if(valid())store.removeItem(key);refresh();};
    row.append(link,close);
    home.after(row);
    timer=setTimeout(refresh,Math.max(1,saved.at+day-Date.now()+1));
  }
  function paid(id,container){
    if(!Object.hasOwn(paths,id)||!container)return;
    if(marker()?.id===id){store.removeItem(key);refresh();}
    const catalog=window.TaekilReadings;
    if(!catalog)return;
    const options=paths[id].map(([label,ref])=>[label,catalog.reports.find(item=>item.id===ref)]).filter(pair=>pair[1]);
    if(!options.length)return;
    container.querySelector('.journey-next')?.remove();
    const nav=node('nav','journey-next');
    nav.dataset.readerOffer=id;
    nav.setAttribute('aria-label','함께 읽는 리포트');
    const tabs=node('div','journey-tabs');
    tabs.setAttribute('role','group');
    tabs.setAttribute('aria-label','다음 관심사');
    const link=node('button','journey-read');
    const message=node('span','journey-suggestion');
    message.setAttribute('aria-live','polite');
    link.append(message);
    function select(index){
      const item=options[index][1];
      [...tabs.children].forEach((tab,i)=>tab.setAttribute('aria-pressed',String(index===i)));
      const author=['pair','dates'].includes(item.id)?'':item.guide+'의 ';
      message.replaceChildren(node('small','',author+item.title+' · 무료 미리보기'),node('span','',item.question));
      link.onclick=()=>{
        event(id,'next');
        if(container.closest('dialog'))window.TaekilSeohwaReport?.closeReader?.();
        goTo(item.route);
      };
    }
    options.forEach(([label],i)=>{
      const tab=node('button','journey-tab',label);
      tab.onclick=()=>select(i);
      tabs.append(tab);
    });
    select(0);
    nav.append(node('strong','journey-heading','이어서 궁금한 이야기'),tabs,link);
    container.append(nav);
  }
  window.TaekilReportJourney={benefit,watch,event,loginIntent,returned,remember,paid};
  const home=document.getElementById('view-home');
  if(home)new MutationObserver(refresh).observe(home,{attributes:true,attributeFilter:['class']});
  if(observer)new MutationObserver(records=>{
    if(!watching.size||!records.some(change=>change.removedNodes.length))return;
    for(const target of watching.keys())if(!target.isConnected){
      observer.unobserve(target);watching.delete(target);
    }
  }).observe(document.body,{childList:true,subtree:true});
  window.addEventListener('taekilso:authChanged',refresh);
  window.addEventListener('pageshow',refresh);
  window.addEventListener('storage',e=>{if(auth()&&e.key===store.key(key))refresh();});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)return;
    refresh();
    for(const target of watching.keys()){observer.unobserve(target);observer.observe(target);}
  });
  document.addEventListener('DOMContentLoaded',refresh,{once:true});
})();
