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
  const title=make('h2','한 사람의 2027년을 읽어볼까요');
  title.id='annual-example-title';
  title.tabIndex=-1;
  header.append(make('p','2027 신년운세 · 무료 예시','annual-rubric'),title,
    make('p','가상 인물 · 양력 1990년 1월 1일생 · 출생시간 미상','annual-example-profile'));
  section.setAttribute('aria-labelledby',title.id);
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
  function pillarChart(pillars){
    const chart=make('dl',null,'annual-example-pillars');
    chart.setAttribute('aria-label','가상 예시의 사주표');
    for(const [key,label] of [['year','연주'],['month','월주'],['day','일주'],['hour','시주']]){
      const pair=window.TaekilReportGuide.readGanZhi(pillars[key]);
      const col=make('div');
      col.append(make('dt',label),make('dd',pair?pair.name:'시간 모름'));
      if(pair)col.lastElementChild.append(make('small',pair.hanja));
      chart.append(col);
    }
    return chart;
  }
  function monthReading(month,featured){
    const block=make('section',null,'annual-sample-month'+(featured?' annual-featured-reading':''));
    const heading=make('h4',month.theme);
    heading.id='annual-example-month-'+month.month;
    heading.tabIndex=-1;
    block.setAttribute('aria-labelledby',heading.id);
    block.append(make('p',month.month+'월','annual-month-label'),heading);
    addText(block,month.reading);
    const action=make('aside',null,'annual-practice');
    action.append(make('strong','이달에 해볼 일'),make('p',month.action));
    const basis=make('details',null,'newyear-calculation-note');
    basis.append(make('summary',month.month+'월을 이렇게 읽은 근거'));addText(basis,month.basis||month.calculationNote);
    block.append(action,basis);
    if(featured){
      const ask=make('button',month.month+'월 풀이를 연우에게 묻기','directory-preview-action');
      ask.type='button';ask.setAttribute('data-home-consultation','');
      ask.dataset.openExampleQuestion=month.month+'월 예시에서 읽은 “'+month.theme+'” 흐름은 제 사주에서는 어떻게 나타나나요?';
      block.append(ask);
    }
    return block;
  }
  function monthIndex(months,readings){
    const list=make('ol',null,'annual-sample-index');
    for(const month of months){
      const row=make('li');
      const target=readings.get(month.month);
      const name=make('span',month.month+'월','annual-index-month');
      const item=make(target?'button':'div');
      item.append(name,make('span',month.theme));
      if(target){
        item.type='button';
        item.setAttribute('aria-controls',target.id);
        item.setAttribute('aria-label',month.month+'월 '+month.theme+' 풀이로 이동');
        item.addEventListener('click',()=>{
          target.focus({preventScroll:true});
          target.scrollIntoView({block:'start'});
        });
      }
      row.append(item);list.append(row);
    }
    return list;
  }
  function paint(report,pillars){
    title.textContent=report.headline||'한 사람의 2027년을 읽어볼까요';
    const intro=make('div',null,'annual-sample-intro');
    if(report.intro)addText(intro,report.intro);
    const overview=spread('한 해의 총평',report.overviewTitle||'올해 내 선택의 기준');
    overview.append(pillarChart(pillars));
    addText(overview,report.overview);
    const sections=[overview];
    if(report.areas?.length){
      const areas=spread('분야별 풀이','일과 돈, 관계와 생활');
      for(const area of report.areas){
        const part=make('section',null,'annual-sample-area');
        part.append(make('p',area.title,'annual-rubric'),make('h4',area.theme));
        addText(part,area.reading);
        areas.append(part);
      }
      sections.push(areas);
    }
    const months=[...(report.seasons||[]),report.featured].sort((a,b)=>a.month-b.month);
    const details=spread('월별 상세 풀이',months.map(m=>m.month+'월').join(' · ')+'의 흐름');
    const headings=new Map();
    for(const month of months){
      const block=monthReading(month,month===report.featured);
      headings.set(month.month,block.querySelector('h4'));
      details.append(block);
    }
    const year=spread('열두 달 목차','올해의 흐름을 한 달씩');
    year.append(monthIndex(report.months,headings));
    sections.push(year,details);
    if(!report.seasons?.length)sections.push(window.TaekilPaidPageSample('newyear'));
    const access=spread('전체 리포트','내 사주로 이어서 읽기');
    access.append(make('p','내 생년월일로 풀이한 한 해의 총평, 일·재물·관계·생활 네 분야와 1월부터 12월까지의 풀이를 한 권에 담아요.'));
    if(trialEntry){
      const trial=make('button',trialEntry.textContent,'newyear-account-link');
      trial.type='button';
      const syncTrial=()=>{trial.hidden=trialEntry.hidden;trial.textContent=trialEntry.textContent;};
      syncTrial();
      new MutationObserver(syncTrial).observe(trialEntry,{childList:true,attributes:true,attributeFilter:['hidden']});
      trial.addEventListener('click',()=>trialEntry.click());access.append(trial);
    }
    if(intro.childElementCount)header.append(intro);
    body.replaceChildren(...sections,access);
    observeReading(...section.querySelectorAll('.annual-reading-paragraph:not(details p)'));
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
        const response=await fetch('/content/newyear-example-1990.json?v=annual-edition-dec04',{signal});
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
