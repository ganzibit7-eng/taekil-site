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
  header.append(make('p','봄엔 대답을 망설였어요. 겨울에 같은 제안이 왔을 때는 어땠을까요?','annual-offer-intro'),links);
  section.setAttribute('aria-labelledby',title.id);
  const body=make('div',null,'newyear-example-body');
  const invitationCut=make('figure',null,'annual-first-cut');
  const artist=make('img');
  // WebKit can fetch a lazy image again instead of reusing its preload.
  artist.loading=location.hash==='#newyear-example'?'eager':'lazy';
  artist.src='/assets/annual-invitation.webp';
  artist.width=1080;artist.height=608;artist.decoding='async';
  artist.alt='봄볕이 드는 작업실에서 직접 그린 한옥 엽서를 들고 고개를 든 작가';
  artist.addEventListener('error',()=>invitationCut.replaceWith(exampleFilm('dawn')),{once:true});
  invitationCut.append(artist,make('figcaption','“이번 토요일, 네 그림도 장터에 놓아 볼래?”'));
  header.querySelector('.annual-example-profile').after(invitationCut);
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
    11:['clock','“매달 빼 둘 한 시간, 이제 얼마인지 알겠다.”']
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
      image.alt='';image.width=1016;image.height=502;image.loading='lazy';image.decoding='async';
      image.src='/assets/story-'+beat[0]+'.webp';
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
      addText(block,'세 장면의 주인공은 같은 사람이에요. 이제 각 달의 절기를 기준으로, 결정하기 전에 던질 질문이 어떻게 달라졌는지 볼게요.');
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
    return block;
  }
  // A continuous prologue before the paginated interpretation. The three direct
  // month links still land on the detailed readings, including for deep links.
  const monthReturns=new WeakMap();
  function postcardStory(comparison,headings){
    const beats={
      3:['spring','첫 손님','두 장 사면 얼마예요?','엽서 한 장 값은 정해 뒀다. 그런데 두 장은?','친구가 돌아오려면 아직 십 분. 연필 끝이 가격표 위에서 멈췄다.','내가 정해도 되는 걸까?','경칩을 지나며 이 사람에게 생긴 질문은 ‘어떤 일을 맡을까’에서 ‘어디까지 내가 정할까’로 바뀌어요.'],
      7:['summer','비가 그칠 때까지','다음엔 두 배로 찍어 볼까?','친구가 꺼낸 건 지난달에 다 팔린 엽서였다.','가방 속엔 아직 보여 주지 못한 한옥 지붕 스케치가 있었다.','난 이번엔 이 지붕에 색을 입혀 보고 싶어.','소서 무렵에는 같이하는 일을 늘리기 전에 혼자 쓰고 싶은 시간을 말해 두는 게 중요해져요.'],
      11:['fall','열 장의 무게','매달 열 장씩 맡겨 주실래요?','첫 손님 앞에서 대답을 망설이던 봄이 생각났다.','이번에는 대답하기 전에 봉투를 꺼냈다. 열 장을 다 포장하고 시계를 보니 한 시간이 흘러 있었다.','포장 시간까지 넣어서 알려 드릴게요.','입동 뒤에는 한 번 할 수 있는 일과 매달 이어갈 수 있는 일을 나눠 봐요. 봄에 망설였던 가격을 이제 스스로 정할 수 있어요.']
    };
    const story=make('section',null,'postcard-story');
    story.setAttribute('aria-label','엽서 한 장의 계절 · 가상 인물 이야기');
    const start=make('header');
    const title=make('h3','엽서 한 장의 계절');
    title.id='annual-postcard-story';title.tabIndex=-1;
    start.append(make('span','연우의 세 달 이야기'),title,make('p','토요일 아침, 친구의 가판대 한쪽에 내 엽서 열 장을 펼쳤다.'));
    story.append(start);
    for(const point of comparison.rows){
      const m=point.month;
      if(!beats[m]||!headings.has(m))continue;
      const [season,name,question,note,aside,answer,reading]=beats[m];
      const part=make('section',null,'annual-case-section');
      part.dataset.season=season;
      const heading=make('h4',name);
      heading.id='postcard-'+season;
      heading.tabIndex=-1;
      const label=make('span',m+'월 · '+point.term,'story-season');
      heading.prepend(label);
      const picture=make('figure',null,'postcard-cut postcard-'+season);
      const print=make('img');
      print.width=1024;print.height=1536;print.alt='';print.loading='lazy';print.decoding='async';
      print.src='/assets/annual-postcards.webp';
      print.addEventListener('error',()=>picture.remove(),{once:true});
      picture.append(print);
      const portrait=make('img',null,'story-portrait');
      portrait.width=504;portrait.height=1016;portrait.alt='';portrait.loading='lazy';portrait.decoding='async';
      portrait.src='/assets/episode-'+season+'.webp';
      portrait.addEventListener('error',()=>portrait.remove(),{once:true});
      const link=make('button',m+'월 풀이 읽기','episode-link');
      link.type='button';
      link.setAttribute('aria-controls',headings.get(m).id);
      link.addEventListener('click',()=>focusSection(headings.get(m)));
      const voice=make('footer');
      voice.append(make('strong','연우의 풀이'),make('p',reading,'annual-reading-paragraph'),link);
      part.append(heading,picture,make('blockquote',question,'episode-balloon'),make('p',note,'episode-note'),
        make('p',aside,'episode-narration'),portrait,make('blockquote',answer,'episode-balloon episode-answer'),voice);
      story.append(part);
      const chapter=headings.get(m).parentElement;
      const back=make('button',m+'월 이야기로 돌아가기','episode-link episode-back');
      back.type='button';back.setAttribute('aria-controls',heading.id);
      back.dataset.storyTarget=heading.id;
      back.dataset.storyLabel=back.textContent;
      back.addEventListener('click',()=>focusSection(document.getElementById(back.getAttribute('aria-controls'))));
      monthReturns.set(headings.get(m),back);
      chapter.append(back);
    }
    return story;
  }
  function focusSection(target,fromPair=false){
    if(!target)return;
    const back=monthReturns.get(target);
    if(back){
      back.setAttribute('aria-controls',fromPair?'annual-example-pair':back.dataset.storyTarget);
      back.textContent=fromPair?'두 달 비교로 돌아가기':back.dataset.storyLabel;
    }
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
    let story;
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
      story=postcardStory(report.seasonComparison,headings);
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
    if(story){
      const invitation=make('div',null,'postcard-invitation');
      const tryMonth=make('a',null,'annual-personal-entry');
      tryMonth.href=personal.href;
      tryMonth.addEventListener('click',startPersonalFlow);
      bindTrialLabel(tryMonth);
      invitation.append(make('p','내가 먼저 나설 달은 언제일까요?'),tryMonth);
      const ending=make('section',null,'postcard-winter');
      const finalTitle=make('h4','가격표 뒷면에 적은 말');
      ending.append(make('span','마지막 장면 · 겨울 아침','story-season'),finalTitle,
        make('p','친구에게서 또 문자가 왔다.','winter-voice'),
        make('blockquote','“이번 토요일에도 같이 나갈래?”'),
        exampleFilm('dawn'),
        make('p','수첩을 펼치자 봄에 쓰던 가격표가 툭 떨어졌다. 두 장 값도 정하지 못해 연필만 굴리던 날의 것이었다.'),
        make('p','뒷면에 이번 주에 그릴 수 있는 엽서 수와 포장할 시간을 적었다. 토요일 아침 한 칸은 비워 두었다.'),
        make('blockquote','“응. 열 장 가져갈게. 오전엔 그림을 그리고 싶어. 점심에 만나자.”','winter-answer'),
        make('p','답장을 보내고, 그리다 만 기와지붕 위에 첫눈을 얹었다.','winter-last'));
      story.append(ending);
      const pair=window.TaekilAnnualLayout.comparison(months,{sample:true,go:m=>focusSection(headings.get(m),true)});
      if(pair){
        pair.querySelector('h4').id='annual-example-pair';
        story.append(pair);
      }
      story.append(invitation);
      const toc=sections.find(item=>item.matches('.annual-example-toc'));
      if(toc){
        const target=toc.querySelector('h3');
        target.id='annual-example-index';target.tabIndex=-1;
        const skip=make('button','풀이 목차로 바로 가기','episode-link');
        skip.type='button';skip.setAttribute('aria-controls',target.id);
        skip.addEventListener('click',()=>focusSection(target));
        story.querySelector('header').append(skip);
      }
    }
    body.replaceChildren(...(story?[story]:[]),...sections,access);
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
