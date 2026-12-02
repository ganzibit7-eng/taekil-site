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
    view.querySelector('.newyear-heading').prepend(dawn);
    dawn.hidden=false;
  }
  const section=make('section',null,'newyear-example annual-public-reading');
  const header=make('header',null,'annual-paper-heading');
  const title=make('h2','한 달 먼저 읽기');
  title.tabIndex=-1;
  header.append(make('p','2027 신년운세 · 무료 예시','annual-rubric'),title,
    make('p','양력 1990년 1월 1일생 · 출생시간 미상','annual-example-profile'),
    make('p','가상 인물 한 명의 실제 리포트에서 올해의 총평과 7월 풀이를 골랐어요.'));
  const body=make('div',null,'newyear-example-body');
  section.append(header,body);
  view.querySelector('.newyear-account').before(section);
  const trialEntry=view.querySelector('[data-year-trial-entry]');
  const accountJump=view.querySelector('[data-year-account-jump]');
  function addText(parent,text){
    for(const p of window.TaekilAnnualLayout.paragraphs(text))parent.append(make('p',p));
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
    const featured=spread('월별 풀이 · '+m.month+'월',m.theme);
    addText(featured,m.reading);
    const action=make('aside',null,'annual-practice');
    action.append(make('strong','이달에 해볼 일'),make('p',m.action));
    const basis=make('details',null,'newyear-calculation-note');
    basis.append(make('summary','이 달을 이렇게 읽은 근거'));addText(basis,m.calculationNote);
    featured.append(action,basis);
    const year=spread('열두 달 목차','다른 달에는 무엇이 달라질까요?');
    year.append(window.TaekilAnnualLayout.calendar(report.months,null,m.month));
    const full=make('button','내 신년운세 전체 보기 · 6,900원','btn btn-primary');
    full.type='button';full.addEventListener('click',()=>accountJump.click());
    const access=spread('전체 리포트','내 사주로 이어서 읽기');
    access.append(make('p','내 생년월일로 풀이한 한 해의 총평, 일·재물·관계·생활 네 분야와 1월부터 12월까지의 풀이를 한 권에 담아요.'),
      make('p','결제 승인일부터 1년간 내 기록에서 다시 읽을 수 있어요.','annual-example-profile'),full);
    const trial=make('button',trialEntry.textContent,'newyear-account-link');
    trial.type='button';trial.hidden=trialEntry.hidden;
    const syncTrial=()=>{trial.hidden=trialEntry.hidden;trial.textContent=trialEntry.textContent;};
    new MutationObserver(syncTrial).observe(trialEntry,{childList:true,attributes:true,attributeFilter:['hidden']});
    trial.addEventListener('click',()=>trialEntry.click());access.append(trial);
    const ask=make('button','7월 풀이를 연우에게 묻기','directory-preview-action');
    ask.type='button';ask.setAttribute('data-home-consultation','');
    ask.dataset.openExampleQuestion='함께 여행이나 모임을 준비할 때 돈과 시간을 나누는 게 고민이에요. 제 사주를 바탕으로 어떤 기준으로 상의하면 좋을까요?';
    featured.append(ask);
    body.replaceChildren(chart,overview,featured,year,window.TaekilPaidPageSample('newyear'),access);
  }
  let loaded=false,loading=false,seen=false;
  async function load(){
    if(loaded||loading)return;
    loading=true;body.setAttribute('aria-busy','true');
    body.textContent='예시 리포트를 펼치고 있어요.';
    try{
      const response=await fetch('/content/newyear-example-1990.json?v=annual-edition-1');
      if(!response.ok)throw Error();
      const {report,pillars}=await response.json();paint(report,pillars);loaded=true;
      if(seen&&view.classList.contains('visible')&&!section.hidden)record();
    }catch{
      const retry=make('button','예시 다시 불러오기','newyear-account-link');
      retry.type='button';retry.addEventListener('click',load);
      body.replaceChildren(make('p','예시를 불러오지 못했어요.'),retry);
    }finally{loading=false;body.removeAttribute('aria-busy');}
  }
  let recorded=false;
  function record(){if(!recorded){recorded=true;window.TaekilCampaign?.activity('preview_newyear');}}
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{
      seen=entries.some(entry=>entry.isIntersecting);
      if(!seen||section.hidden)return;
      if(loaded)record();else void load();
    });observer.observe(header);
  }
  function sync(){
    section.hidden=view.classList.contains('has-report')||view.classList.contains('is-generating')||view.classList.contains('is-trial');
    if(!('IntersectionObserver' in window)&&view.classList.contains('visible')&&!section.hidden)void load();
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
