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
  const header=make('header',null,'annual-paper-heading');
  const title=make('h2','같은 제안도, 어느 달에 받느냐에 따라 달라질까요?');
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
  header.append(make('p','봄에 맡은 일, 여름에 나눈 약속, 겨울에 정한 보상. 세 달의 이야기를 골라 읽어 보세요.','annual-offer-intro'),links);
  section.setAttribute('aria-labelledby',title.id);
  const body=make('div',null,'newyear-example-body');
  header.querySelector('.annual-example-profile').after(exampleFilm('dawn'));
  section.append(header,body);
  view.querySelector('.newyear-account').before(section);
  function exampleFilm(scene){
    const film=window.TaekilReportArt('annual-example-'+scene,true);
    film.dataset.playOnce='';
    return film;
  }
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
  // Keep the scene and the spoken line together when dividing the reading into sheets.
  const endings={
    3:['key','“내가 자리를 비우면, 두 장 값은 네가 정해 줘.”'],
    7:['paint','“난 오늘 이 지붕을 다 그릴 때가 제일 좋았어.”'],
    11:['clock','“다 접고 나니 한 시간이네. 다음 달엔 이 시간도 값에 넣자.”']
  };
  function monthReading(month,featured){
    const block=make('section',null,'annual-sample-month'+(featured?' annual-featured-reading':''));
    const heading=make('h4',month.theme);
    heading.id='annual-example-month-'+month.month;
    heading.tabIndex=-1;
    block.setAttribute('aria-labelledby',heading.id);
    block.append(make('p',month.month+'월','annual-month-label'),heading);
    if(month.summary)block.append(make('p',month.summary,'annual-month-lead'));
    const beat=endings[month.month];
    if(beat){
      const scene=make('figure',null,'story-coda');
      const image=make('img');
      image.src='/assets/story-'+beat[0]+'.webp';
      image.alt='';image.width=1016;image.height=502;image.loading='lazy';image.decoding='async';
      image.addEventListener('error',()=>image.remove(),{once:true});
      scene.append(image,make('figcaption',beat[1]));
      block.append(scene);
    }
    addText(block,month.reading);
    const action=make('aside',null,'annual-practice');
    action.append(make('strong','이달에 해볼 일'),make('p',month.action));
    const basis=make('details',null,'newyear-calculation-note');
    basis.append(make('summary',month.month+'월을 이렇게 읽은 근거'));addText(basis,month.basis||month.calculationNote);
    block.append(action,basis);
    if(featured)block.append(exampleFilm('moonlight'));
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
      block.append(exampleFilm('blossom'));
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
    if(comparison.reading)addText(block,comparison.reading);
    const scenes={
      3:['spring','“두 장 사면 얼마예요?”'],
      7:['summer','“우리가 좋아하는 일이 서로 달랐네.”'],
      11:['fall','“봉투를 접는 시간도 계산에 넣었나요?”']
    };
    for(const scene of comparison.scenes||[]){
      const part=make('section',null,'annual-case-section');
      part.append(make('h4',scene.title));
      const cut=scenes[parseInt(scene.title,10)];
      if(cut){
        const picture=make('figure',null,'postcard-cut postcard-'+cut[0]);
        const print=make('img');
        print.src='/assets/annual-postcards.webp';
        print.width=1024;print.height=1536;print.alt='';print.loading='lazy';print.decoding='async';
        print.addEventListener('error',()=>picture.remove(),{once:true});
        picture.append(print);
        part.append(picture,make('blockquote',cut[1],'story-line'));
      }
      addText(part,cut&&scene.reading.startsWith(cut[1])?scene.reading.slice(cut[1].length).trim():scene.reading);
      block.append(part);
    }
    return block;
  }
  function focusSection(target){
    if(!target)return;
    target.focus({preventScroll:true});
    const label=target.previousElementSibling;
    const start=label?.classList.contains('annual-month-label')?label:target;
    start.scrollIntoView({block:'start',behavior:'instant'});
  }
  function exampleToc(items){
    const nav=make('nav',null,'annual-example-toc');
    nav.setAttribute('aria-label','무료 예시 목차');
    nav.append(make('h3','무료 예시 목차'));
    const list=make('ol');
    for(const [index,{label,target}] of items.entries()){
      const item=make('button',null,'annual-toc-link');
      const order=make('span',String(index+1).padStart(2,'0'),'edition-index-order');
      order.setAttribute('aria-hidden','true');
      item.append(order,make('span',label,'edition-index-label'));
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
  function exampleMonths(months,headings,currentMonth){
    const opening=currentMonth===undefined;
    const navigation=make('nav',null,opening?'annual-opening-months':'annual-inline-months');
    navigation.setAttribute('aria-label',opening?'무료 예시 월별 풀이':'다른 달의 무료 풀이');
    const list=make('ul');
    const captions={3:'역할 고르기',7:'내 뜻 전하기',11:'보상 정하기'};
    for(const month of months){
      const target=headings.get(month.month);
      const item=make('li');
      const monthLabel=month.month+'월';
      if(month.month===currentMonth){
        const current=make('span',monthLabel);
        current.setAttribute('aria-current','true');
        item.append(current);
      }else{
        const jump=make('button',opening?null:monthLabel);
        jump.type='button';
        jump.setAttribute('aria-controls',target.id);
        if(opening)jump.append(make('span',monthLabel+' 풀이 읽기'),make('strong',captions[month.month]||month.theme));
        jump.addEventListener('click',()=>focusSection(target));
        item.append(jump);
      }
      list.append(item);
    }
    navigation.append(list);
    return navigation;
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
    title.textContent=report.headline||'같은 제안도, 어느 달에 받느냐에 따라 달라질까요?';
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
    header.querySelector('.annual-opening-months')?.remove();
    links.before(exampleMonths(months,headings));
    for(const month of months){
      const heading=headings.get(month.month);
      const summary=heading.parentElement.querySelector('.annual-month-lead');
      (summary||heading).after(exampleMonths(months,headings,month.month));
    }
    if(report.seasonComparison?.rows.every(point=>headings.has(point.month))){
      const seasonBlock=seasonComparison(report.seasonComparison,headings,report.intro);
      const seasonHeading=seasonBlock.querySelector('h3');
      if(seasonHeading){
        seasonHeading.id='annual-example-spread-season';
        seasonHeading.tabIndex=-1;
        tocItems.unshift({label:'세 달의 절기',target:seasonHeading});
      }
      seasonBlock.append(window.TaekilPaidPageSample.scene('newyear'));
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
    access.append(make('p','여기서 읽은 3·7·11월은 예시 속 한 사람에게 눈여겨볼 달이에요. 내 사주로도 어떻게 읽히는지 궁금하다면, 한 달 풀이부터 확인해 보세요.'));
    const purchaseLink=make('button','내 열두 달 전체 풀이 · 6,900원','annual-personal-entry annual-personal-entry-bottom');
    purchaseLink.type='button';
    purchaseLink.addEventListener('click',()=>window.TaekilAnnualReader.openPurchaseEntry());
    const bottomTrial=make('a','내 사주 한 달 무료 풀이','annual-personal-entry annual-personal-entry-bottom');
    bottomTrial.href='/consultation/newyear/';
    bottomTrial.addEventListener('click',startPersonalFlow);
    bindTrialLabel(bottomTrial);
    bottomTrial.className='annual-trial-secondary';
    if(report.seasons?.length)access.append(window.TaekilPaidPageSample.lockedSpread('newyear'));
    access.classList.add('annual-access-sheet');
    const actions=make('div',null,'annual-reading-actions');
    actions.append(purchaseLink,bottomTrial);
    access.append(actions);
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
        const response=await fetch('/content/newyear-example-1990.json?v=editorial-dec14',{signal});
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
