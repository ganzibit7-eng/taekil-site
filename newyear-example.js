/* Published passages are from one fictitious profile. */
(() => {
  'use strict';
  const view=document.getElementById('view-newyear');
  if(!view)return;
  function make(tag,text,cls){
    const element=document.createElement(tag);
    if(text)element.textContent=text;
    if(cls)element.className=cls;
    return element;
  }
  const dawn=document.getElementById('newyearExampleDawn');
  if(dawn){
    (view.querySelector('.annual-cover-scene') || view.querySelector('.newyear-heading')).prepend(dawn);
    dawn.hidden=false;
  }
  const section=make('section',null,'newyear-example annual-public-reading');
  const header=make('header',null,'annual-paper-heading');
  const title=make('h2','함께 쓰는 돈, 누가 결정할까요?');
  title.id='annual-example-title';
  title.tabIndex=-1;
  header.append(make('p','7월 풀이 발췌 · 무료 예시','annual-rubric'),title,
    make('p','가상 인물 · 양력 1990년 1월 1일생 · 출생시간 미상','annual-example-profile'));
  const body=make('div',null,'newyear-example-body');
  section.append(header,body);
  view.querySelector('.newyear-account').before(section);
  const trialEntry=view.querySelector('[data-year-trial-entry]');
  function addText(parent,text){
    for(const p of window.TaekilAnnualLayout.paragraphs(text))parent.append(make('p',p,'annual-reading-paragraph'));
  }
  function spread(label,title){
    const block=make('section',null,'annual-sample-spread');
    block.append(make('p',label,'annual-rubric'),make('h3',title));
    return block;
  }
  function paint(report,pillars){
    const chart=make('dl',null,'annual-example-pillars');
    chart.setAttribute('aria-label','가상 예시의 사주표');
    for(const [key,label] of [['year','연주'],['month','월주'],['day','일주'],['hour','시주']]){
      const pair=window.TaekilReportGuide.readGanZhi(pillars[key]);
      const col=make('div');
      col.append(make('dt',label),make('dd',pair?pair.name:'시간 모름'));
      if(pair)col.lastElementChild.append(make('small',pair.hanja));
      chart.append(col);
    }
    const overview=spread('한 해의 총평','올해 내 선택의 기준');
    addText(overview,report.overview);
    const m=report.featured;
    const featured=make('section',null,'annual-sample-spread annual-featured-reading');
    featured.setAttribute('aria-labelledby',title.id);
    addText(featured,m.reading);
    const action=make('aside',null,'annual-practice');
    action.append(make('strong','이달에 해볼 일'),make('p',m.action));
    const basis=make('details',null,'newyear-calculation-note');
    basis.append(make('summary','이 달을 이렇게 읽은 근거'));addText(basis,m.calculationNote);
    featured.append(action,basis);
    const year=spread('열두 달 목차','다른 달에는 무엇이 달라질까요?');
    year.append(window.TaekilAnnualLayout.calendar(report.months,null,m.month));
    const access=spread('전체 리포트','내 사주로 이어서 읽기');
    access.append(make('p','내 생년월일로 풀이한 한 해의 총평, 일·재물·관계·생활 네 분야와 1월부터 12월까지의 풀이를 한 권에 담아요.'));
    const trial=make('button',trialEntry.textContent,'newyear-account-link');
    trial.type='button';trial.hidden=trialEntry.hidden;
    const syncTrial=()=>{trial.hidden=trialEntry.hidden;trial.textContent=trialEntry.textContent;};
    new MutationObserver(syncTrial).observe(trialEntry,{childList:true,attributes:true,attributeFilter:['hidden']});
    trial.addEventListener('click',()=>trialEntry.click());access.append(trial);
    const ask=make('button','7월 풀이를 연우에게 묻기','directory-preview-action');
    ask.type='button';ask.setAttribute('data-home-consultation','');
    ask.dataset.openExampleQuestion='함께 여행이나 모임을 준비할 때 돈과 시간을 나누는 게 고민이에요. 제 사주를 바탕으로 어떤 기준으로 상의하면 좋을까요?';
    featured.append(ask);
    observeReading(overview.querySelector('.annual-reading-paragraph'),featured.querySelector('.annual-reading-paragraph'));
    body.replaceChildren(featured,chart,overview,year,window.TaekilPaidPageSample('newyear'),access);
  }
  let loaded=false,failed=false,pending=null,controller=null;
  async function readExample(signal){
    body.setAttribute('aria-busy','true');
    body.textContent='예시 리포트를 펼치고 있어요.';
    try{
      const embedded=document.getElementById('annualPublicExample')?.content.textContent;
      let example;
      if(embedded){
        example=JSON.parse(embedded);
      }else{
        const response=await fetch('/content/newyear-example-1990.json?v=annual-edition-1',{signal});
        if(!response.ok)throw Error();
        example=await response.json();
      }
      paint(example.report,example.pillars);loaded=true;
    }catch{
      failed=true;
      const retry=make('button','예시 다시 불러오기','newyear-account-link');
      retry.type='button';retry.addEventListener('click',load);
      body.replaceChildren(make('p','예시를 불러오지 못했어요.'),retry);
    }finally{body.removeAttribute('aria-busy');}
  }
  function load(){
    if(loaded)return Promise.resolve();
    if(pending)return pending;
    failed=false;
    controller=new AbortController();
    const timeout=setTimeout(()=>controller?.abort(),8000);
    pending=readExample(controller.signal).finally(()=>{
      clearTimeout(timeout);pending=null;controller=null;
    });
    return pending;
  }
  window.TaekilAnnualExampleReady=async()=>{
    if(loaded||failed||section.hidden)return;
    const reading=load();
    const current=controller;
    // Keep a late sample from moving the payment and coupon controls after a purchase jump.
    const timeout=setTimeout(()=>current?.abort(),1500);
    try{await reading;}finally{clearTimeout(timeout);}
  };
  function observeReading(...paragraphs){
    if(!('IntersectionObserver' in window))return;
    const visible=new Set();
    let dwell;
    function onScreen(){return visible.size>0&&!document.hidden&&!section.hidden&&view.classList.contains('visible');}
    function schedule(){
      clearTimeout(dwell);
      if(!onScreen())return;
      dwell=setTimeout(()=>{
        if(!onScreen()||!window.TaekilMetricsPreference?.enabled())return;
        window.TaekilCampaign?.activity('preview_newyear');
        observer.disconnect();
        document.removeEventListener('visibilitychange',schedule);
      },1000);
    }
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(entry.isIntersecting&&entry.intersectionRatio>=0.5)visible.add(entry.target);else visible.delete(entry.target);
      }
      schedule();
    },{threshold:0.5});
    for(const p of paragraphs)if(p)observer.observe(p);
    document.addEventListener('visibilitychange',schedule);
  }
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{
      if(!loaded&&!failed&&!section.hidden&&entries.some(entry=>entry.isIntersecting))void load();
    });observer.observe(header);
  }
  function sync(){
    section.hidden=view.classList.contains('has-report')||view.classList.contains('is-generating')||view.classList.contains('is-trial');
    if(!('IntersectionObserver' in window)&&view.classList.contains('visible')&&!section.hidden&&!failed)void load();
  }
  new MutationObserver(sync).observe(view,{attributes:true,attributeFilter:['class']});sync();
  document.addEventListener('click',event=>{
    const link=event.target.closest('[data-newyear-preview]');
    if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();if(!view.classList.contains('visible'))goTo('newyear');
    requestAnimationFrame(()=>{
      const target=section.hidden?view.querySelector('.newyear-account'):title;
      if(!section.hidden)void load();
      target.focus({preventScroll:true});target.scrollIntoView({block:'start',behavior:'instant'});
    });
  });
})();
