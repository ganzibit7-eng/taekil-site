/* Published passages are from one fictitious profile. */
(() => {
  'use strict';
  const view=document.getElementById('view-newyear');
  if(!view)return;
  const trialEntry=view.querySelector('[data-year-trial-entry]');
  function make(tag,text,cls){
    const element=document.createElement(tag);
    if(text)element.textContent=text;
    if(cls)element.className=cls;
    return element;
  }
  const section=make('section',null,'newyear-example annual-public-reading');
  const cover=make('header',null,'annual-report-cover edition-cover edition-cover-annual');
  const coverImage=make('img');
  coverImage.src='/assets/annual-book-cover-2027.jpg';coverImage.alt='';coverImage.decoding='async';
  const coverText=make('div',null,'annual-report-cover-text');
  const mark=make('img',null,'edition-emblem');
  mark.src='/assets/brand-emblem-transparent.png';mark.alt='택일소';mark.width=54;mark.height=54;
  const coverTitle=make('h2');
  coverTitle.append(make('span','2027','edition-cover-year'),' ',make('span','신년운세'));
  coverText.append(mark,make('p','연우의 사주 리포트','annual-report-label'),coverTitle,make('strong','무료 예시'));
  cover.append(coverImage,coverText);
  const header=make('header',null,'annual-paper-heading');
  const title=make('h2','한 사람의 2027년을 읽어볼까요');
  title.id='annual-example-title';
  title.tabIndex=-1;
  header.append(make('p','2027 신년운세 · 무료 예시','annual-rubric'),title,
    make('p','가상 인물 · 양력 1990년 1월 1일생 · 출생시간 미상','annual-example-profile'));
  function startPersonalFlow(event){
    if(event&&(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey))return;
    event?.preventDefault();
    if(trialEntry?.hidden&&window.TaekilAnnualReader?.openPurchaseEntry)window.TaekilAnnualReader.openPurchaseEntry();
    else if(window.TaekilAnnualReader?.startPersonalTrial)window.TaekilAnnualReader.startPersonalTrial();
    else if(trialEntry)trialEntry.click();
    else goTo('newyear');
  }
  function bindTrialLabel(control,fallback){
    const syncLabel=()=>{
      if(!trialEntry)return;
      if(fallback){
        control.hidden=false;
        control.textContent=trialEntry.hidden?fallback:trialEntry.textContent;
      }else{
        control.hidden=trialEntry.hidden;
        control.textContent=trialEntry.textContent;
      }
    };
    syncLabel();
    if(trialEntry)new MutationObserver(syncLabel).observe(trialEntry,{childList:true,attributes:true,attributeFilter:['hidden']});
  }
  const links=make('div',null,'annual-public-links');
  const personal=make('a','내 사주 한 달 무료 풀이','annual-personal-entry');
  personal.href='/consultation/newyear/';
  personal.addEventListener('click',startPersonalFlow);
  bindTrialLabel(personal,'내 열두 달 풀이와 가격 보기');
  const owned=make('button','구매한 리포트 보기');
  owned.type='button';
  owned.addEventListener('click',()=>view.querySelector('[data-year-account-jump]').click());
  links.append(personal,owned);
  header.append(make('p','아래에서는 한 사람의 세 달을 무료로 읽어요. 내 전체 리포트에서는 같은 고민이 봄과 가을에 어떻게 달라지는지, 내 생년월일로 열두 달을 나란히 살펴볼 수 있어요.','annual-offer-intro'),links);
  section.setAttribute('aria-labelledby',title.id);
  const body=make('div',null,'newyear-example-body');
  header.append(window.TaekilReportArt('yeonwoo',true));
  section.append(cover,header,body);
  view.querySelector('.newyear-account').before(section);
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
  function seasonComparison(comparison,headings,intro){
    const block=spread('세 달의 절기',comparison.title);
    if(comparison.opening){
      addText(block,comparison.opening);
      block.append(window.TaekilAnnualLayout.seasonPlate());
    }
    const table=make('table',null,'annual-season-table');
    table.setAttribute('role','table');
    table.append(make('caption','절기를 지나며 달라지는 질문'));
    const head=table.createTHead();
    head.setAttribute('role','rowgroup');
    const labels=head.insertRow();
    labels.setAttribute('role','row');
    for(const text of ['날짜','절기 전','절기 뒤']){
      const label=make('th',text);
      label.scope='col';
      label.setAttribute('role','columnheader');
      labels.append(label);
    }
    const body=table.createTBody();
    body.setAttribute('role','rowgroup');
    for(const point of comparison.rows){
      const row=body.insertRow();
      row.setAttribute('role','row');
      const date=make('th');
      date.scope='row';
      date.setAttribute('role','rowheader');
      const button=make('button');
      button.type='button';
      button.setAttribute('aria-label',point.month+'월 '+point.term+'의 전체 풀이 읽기');
      button.append(make('span',point.month+'월 '+point.day+'일'),make('strong',point.term));
      button.addEventListener('click',()=>focusSection(headings.get(point.month)));
      date.append(button);
      row.append(date);
      for(const [label,reading] of [['절기 전',point.before],['절기 뒤',point.after]]){
        const cell=make('td');
        cell.setAttribute('role','cell');
        const visibleLabel=make('span',label,'annual-season-cell-label');
        visibleLabel.setAttribute('aria-hidden','true');
        cell.append(visibleLabel,reading);
        row.append(cell);
      }
    }
    block.append(table);
    if(intro){
      const voice=make('figure',null,'annual-season-voice');
      const quote=make('blockquote');
      const words=make('p');
      const sentences=intro.split(/(?<=[.!?])\s+/);
      sentences.forEach((sentence,index)=>{
        if(index)words.append(' ');
        words.append(index===Math.min(1,sentences.length-1)?make('strong',sentence):sentence);
      });
      quote.append(words);
      voice.append(make('figcaption','연우의 풀이'),quote);
      block.append(voice);
    }
    addText(block,comparison.reading);
    for(const scene of comparison.scenes||[]){
      const part=make('section',null,'annual-case-section');
      part.append(make('h4',scene.title));
      addText(part,scene.reading);
      block.append(part);
    }
    return block;
  }
  function focusSection(target){
    if(!target)return;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  }
  function exampleToc(items){
    const nav=make('nav',null,'annual-example-toc');
    nav.setAttribute('aria-label','무료 예시 목차');
    nav.append(make('h3','무료 예시 목차'));
    const list=make('ol');
    for(const {label,target} of items){
      const item=make('button',label,'annual-toc-link');
      item.type='button';
      item.setAttribute('aria-controls',target.id);
      item.addEventListener('click',()=>focusSection(target));
      const row=make('li');
      row.append(item);
      list.append(row);
    }
    nav.append(list);
    return nav;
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
        item.addEventListener('click',()=>focusSection(target));
      }
      row.append(item);list.append(row);
    }
    return list;
  }
  function paint(report,pillars){
    title.textContent=report.headline||'한 사람의 2027년을 읽어볼까요';
    const tocItems=[];
    const markSpread=(block,id,label)=>{
      const heading=block.querySelector('h3');
      if(heading){heading.id=id;heading.tabIndex=-1;tocItems.push({label,target:heading});}
      return block;
    };
    const overview=markSpread(spread('한 해의 총평',report.overviewTitle||'올해 내 선택의 기준'),'annual-example-spread-overview','한 해 총평');
    overview.append(pillarChart(pillars));
    addText(overview,report.overview);
    const sections=[overview];
    if(report.areas?.length){
      const areas=markSpread(spread('분야별 풀이','일과 돈, 관계와 생활'),'annual-example-spread-areas','분야별 풀이');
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
    if(report.seasonComparison?.rows.every(point=>headings.has(point.month))){
      const seasonBlock=seasonComparison(report.seasonComparison,headings,report.intro);
      const seasonHeading=seasonBlock.querySelector('h3');
      if(seasonHeading){
        seasonHeading.id='annual-example-spread-season';
        seasonHeading.tabIndex=-1;
        tocItems.unshift({label:'세 달의 절기',target:seasonHeading});
      }
      sections.unshift(seasonBlock);
    }else if(report.intro){
      const intro=make('div',null,'annual-sample-intro');
      addText(intro,report.intro);
      header.append(intro);
    }
    const year=markSpread(spread('열두 달 목차','올해의 흐름을 한 달씩'),'annual-example-spread-year','열두 달 목차');
    year.append(monthIndex(report.months,headings));
    markSpread(details,'annual-example-spread-months','월별 상세 풀이');
    sections.push(year,details);
    if(tocItems.length>1)sections.unshift(exampleToc(tocItems));
    if(!report.seasons?.length)sections.push(window.TaekilPaidPageSample('newyear'));
    const access=spread('전체 리포트','내 사주로 이어서 읽기');
    access.append(make('p','앞에서 읽은 세 달은 같은 사람의 사주에서도 선택할 때와 기다릴 때가 달라지는 예시예요. 내 리포트를 열면 한 해 총평에 이어 일·재물·관계·생활을 읽고, 궁금한 달을 골라 다시 펼쳐볼 수 있어요.'));
    const purchaseLink=make('button','내 열두 달 전체 풀이 · 6,900원','annual-personal-entry annual-personal-entry-bottom');
    purchaseLink.type='button';
    purchaseLink.addEventListener('click',()=>window.TaekilAnnualReader.openPurchaseEntry());
    const bottomTrial=make('a','내 사주 한 달 무료 풀이','annual-personal-entry annual-personal-entry-bottom');
    bottomTrial.href='/consultation/newyear/';
    bottomTrial.addEventListener('click',startPersonalFlow);
    bindTrialLabel(bottomTrial);
    bottomTrial.className='annual-trial-secondary';
    if(report.seasons?.length)access.append(window.TaekilPaidPageSample.lockedSpread('newyear'));
    access.append(purchaseLink,bottomTrial);
    body.replaceChildren(...sections,access);
    const {sheet,numberSheets}=window.TaekilReportGuide;
    sheet(header,'무료 예시',{split:false});
    details.classList.add('edition-leaf-group');
    const monthPages=[...details.querySelectorAll(':scope > .annual-sample-month')];
    if(monthPages.length)monthPages[0].prepend(...details.querySelectorAll(':scope > p,:scope > h3'));
    for(const month of monthPages){
      sheet(month,month.querySelector('.annual-month-label').textContent+' 풀이');
    }
    for(const page of sections){
      if(page===details)continue;
      const heading=page.querySelector('h3');
      sheet(page,heading?.textContent||'무료 예시',{split:page!==year&&!page.matches('nav')});
    }
    sheet(access,'내 사주로 이어서 읽기',{split:false});
    numberSheets(section);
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
        const response=await fetch('/content/newyear-example-1990.json?v=season-cases-dec04',{signal});
        if(!response.ok)throw Error();
        example=await response.json();
      }
      paint(example.report,example.pillars);loaded=true;
      if(view.classList.contains('visible')&&view.classList.contains('annual-public-preview')&&window.scrollY<40){
        window.scrollTo({top:0,left:0,behavior:'instant'});
      }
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
    const hideForEntry=view.classList.contains('has-entry-reading')&&!view.classList.contains('annual-public-preview');
    section.hidden=view.matches('.has-report,.is-generating,.is-trial,.annual-personal-route,.annual-personal-checkout')||hideForEntry;
    if(!('IntersectionObserver' in window)&&view.classList.contains('visible')&&!section.hidden&&!failed)void load();
  }
  new MutationObserver(sync).observe(view,{attributes:true,attributeFilter:['class']});sync();
  window.TaekilFocusAnnualExample=()=>{
    if(!view.classList.contains('visible')||view.classList.contains('annual-intake'))return;
    sync();
    if(section.hidden)return;
    void load();
    title.focus({preventScroll:true});
    view.querySelector('.newyear-shell').scrollTop=0;
    document.scrollingElement.scrollTop=0;
  };
  // WebKit restores nested scrolling areas after a history traversal has rendered.
  window.addEventListener('popstate',()=>{
    if(location.hash!=='#newyear-example')return;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(location.hash==='#newyear-example'&&document.activeElement===title)window.TaekilFocusAnnualExample();
    }));
  });
  document.addEventListener('click',event=>{
    const link=event.target.closest('[data-newyear-preview]');
    if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    goTo('newyear-example');
    if(view.classList.contains('annual-public-preview'))window.TaekilFocusAnnualExample();
  });
})();
