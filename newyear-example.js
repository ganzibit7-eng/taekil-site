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
  header.append(make('p','2027 신년운세 · 연우의 무료 예시','annual-rubric'),title,
    make('p','가상 인물 윤슬 · 양력 1990. 1. 1. · 생시 미상','annual-example-profile'));
  function startPersonalFlow(event){
    if(event&&(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey))return;
    event?.preventDefault();
    if(trialEntry?.dataset.owned==='true')view.querySelector('[data-year-account-jump]').click();
    else if(trialEntry?.hidden&&window.TaekilAnnualReader?.openPurchaseEntry)window.TaekilAnnualReader.openPurchaseEntry();
    else if(window.TaekilAnnualReader?.startQuickTrial)window.TaekilAnnualReader.startQuickTrial();
    else if(window.TaekilAnnualReader?.startPersonalTrial)window.TaekilAnnualReader.startPersonalTrial();
    else if(trialEntry)trialEntry.click();
    else goTo('newyear');
  }
  function bindTrialLabel(control,fallback){
    const guidance=fallback?make('span','로그인 후 계정당 한 번 무료예요.','annual-trial-terms'):null;
    if(guidance)control.after(guidance);
    const syncLabel=()=>{
      if(!trialEntry)return;
      if(fallback){
        control.hidden=false;
        control.textContent=trialEntry.hidden?fallback:trialEntry.textContent;
        guidance.hidden=trialEntry.hidden||!control.textContent.includes('무료');
        if(!guidance.hidden&&trialEntry.dataset.guest==='true'&&window.TaekilAnnualReader?.startQuickTrial){
          control.textContent='내 생일로 먼저 보기';
          guidance.textContent='짧은 풀이 먼저 · 로그인 후 한 달 무료 1회';
        }else if(!guidance.hidden)guidance.textContent='계정당 1회 · 이미 받았다면 저장된 풀이가 열려요.';
      }else{
        control.hidden=trialEntry.hidden;
        control.textContent=trialEntry.textContent;
      }
    };
    syncLabel();
    if(trialEntry)new MutationObserver(syncLabel).observe(trialEntry,{childList:true,attributes:true,attributeFilter:['hidden','data-guest','data-owned']});
  }
  const links=make('div',null,'annual-public-links');
  const personal=make('a','내 사주 한 달 무료 풀이','annual-personal-entry');
  personal.href='/#newyear-trial';
  personal.addEventListener('click',startPersonalFlow);
  links.append(personal);
  bindTrialLabel(personal,'내 열두 달 풀이와 가격 보기');
  const opening=make('p',null,'annual-offer-intro');
  opening.append(make('strong','연우'),document.createTextNode('장터에 나가 보세요. 다만 그림 값은 누가 정할지, 친구와 먼저 얘기해 두세요.'));
  header.append(opening,links);
  section.setAttribute('aria-labelledby',title.id);
  const body=make('div',null,'newyear-example-body');
  const invitationCut=make('figure',null,'annual-first-cut');
  const artist=make('img');
  // WebKit can fetch a lazy image again instead of reusing its preload.
  artist.loading=location.hash==='#newyear-example'?'eager':'lazy';
  artist.src='/assets/annual-invitation.webp';
  artist.width=1080;artist.height=608;artist.decoding='async';
  artist.alt='봄볕이 드는 작업실에서 직접 그린 한옥 엽서를 들고 고개를 든 작가';
  artist.addEventListener('error',()=>{
    // The first episode and its resume shortcut must survive a failed poster download.
    invitationCut.classList.add('without-poster');
    artist.remove();
  },{once:true});
  const illustration=make('label');
  illustration.append(artist);
  invitationCut.append(illustration,make('figcaption','“이번 토요일, 네 그림도 장터에 놓아 볼래?”'));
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
    3:{art:'key',alt:'친구가 가판대의 잔돈 통 열쇠를 건네는 순간',
      scene:'첫 손님이 두 장 값을 물었을 땐 친구부터 찾았다. 이제 잔돈 통 열쇠는 내 손에 있다.',
      line:'“내 그림 값은 내가, 같이 만든 묶음 값은 둘이 정하자.”',
      next:'summer',teaser:'그림에 이름을 적지 않은 게 마음에 걸렸다. 그러던 어느 여름날, 나를 찾는 쪽지 한 장이 왔다.',label:'7월 이야기 이어 읽기'},
    7:{art:'paint',alt:'친구가 손님을 맞는 동안 기와지붕을 채색하는 작가',
      scene:'친구는 잘 팔리는 엽서를 두 배로 찍자고 했다. 내 가방엔 몇 주째 밑그림만 그려 둔 한옥이 있었다.',
      line:'“난 오늘 이 지붕에 색을 입힐 때가 제일 좋았어.”',
      next:'fall',teaser:'넉 달 뒤, 빛바랜 엽서를 든 손님이 찾아왔다. “제 얼굴, 혹시 기억하세요?”',label:'11월 이야기 이어 읽기'},
    11:{art:'clock',alt:'포장한 엽서와 봉투 곁에 놓인 시계',
      scene:'책방에서 매달 엽서 열 장을 부탁했다. 대답하기 전에 시계를 보고 첫 봉투를 접었다. 마지막 매듭을 묶으니 꼭 한 시간.',
      line:'“열 장을 약속하면 매달 이 저녁도 함께 내주는 거구나.”',
      next:'winter',teaser:'첫눈이 내린 아침, 수첩에서 봄의 가격표가 떨어졌다. 뒷면에 아직 연필 자국이 남아 있었다.',label:'겨울의 마지막 장면 읽기'}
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
      image.alt=beat.alt;image.width=1016;image.height=502;image.loading='lazy';image.decoding='async';
      image.src='/assets/story-'+beat.art+'.webp';
      image.addEventListener('error',()=>image.remove(),{once:true});
      const caption=make('figcaption');
      caption.append(make('span',beat.scene,'month-story-lead'),make('span',beat.line,'month-story-line'));
      scene.append(image,caption);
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
  // The visitor can try both replies. Only this fictional story changes.
  function addSpringReply(story,letterLine,invitationTitle,marginNote){
    // A fictional dialogue choice is meaningful even if the reader resumes at the winter scene.
    const replyKey='taekilso_postcard_2027_reply';
    let savedReply;
    try{savedReply=sessionStorage.getItem(replyKey);}catch{}
    const choices=[
      {id:'letter',text:'한 장도 안 팔리면?',question:'내가 새 일을 시작한다면, 어느 달을 눈여겨볼까요?',reply:'그럼 저녁에 서로 한 장씩 써 주자. 우리 손편지 써 본 지 오래됐잖아.',
       spring:'한 장도 안 팔리면 어쩌나 했는데, 첫 손님부터 두 장이라니.',
       summer:'그날 엽서는 다 팔렸다. 서로에게 쓸 한 장도 남지 않았다.',
       fall:'열 장을 맡기고도 한 장을 남기려면 얼마나 걸릴까. 저녁까지 시간을 달라고 했다. 집에 돌아와 첫 봉투를 접었다. 열 번째 매듭을 묶기까지 꼭 한 시간.',
       echo:'한 장도 안 팔릴까 봐 걱정했지. 그날 못 쓴 편지를 이제야 보내.'},
      {id:'pencil',text:'값은 얼마로 적지?',question:'내가 한 일이 수입으로 이어질 때, 무엇을 먼저 살펴볼까요?',reply:'일단 한 장 값만 생각해 와. 가격표랑 연필은 내가 가져갈게.',
       spring:'친구가 가져온 가격표엔 한 장 값만 적어 뒀다. 두 장은?',
       summer:'이젠 두 장 값도 적어 둔다. 그런데 두 배로 찍자니, 이번엔 다른 걱정이 앞섰다.',
       fall:'한 장 값은 바로 말할 수 있었다. 그런데 포장하는 시간은? 저녁까지 답을 미뤄 두고 직접 봉투를 접었다. 열 번째 매듭을 묶기까지 꼭 한 시간.',
       echo:'네가 꾹 눌러 쓴 첫 가격표 기억나? 종이를 뒤집어도 연필 자국이 만져져.'}
    ];
    const scene=make('div',null,'postcard-reply');
    const prompt=make('p','친구에게 어떤 답장을 보낼까요?');
    prompt.id='postcard-prompt';
    const options=make('div',null,'reply-options');
    options.setAttribute('role','group');
    options.setAttribute('aria-labelledby',prompt.id);
    const response=make('div',null,'reply-response');
    response.id='postcard-friend-response';
    response.setAttribute('role','status');
    response.setAttribute('aria-atomic','true');
    const art=make('figure',null,'reply-detail');
    const hands=make('img');
    hands.alt='작가가 두 손으로 가만히 들어 본 봄날의 한옥 엽서';
    hands.width=1080;hands.height=608;hands.decoding='async';hands.loading='lazy';
    hands.addEventListener('error',()=>art.remove(),{once:true});
    art.hidden=true;
    art.append(hands);
    for(const choice of choices){
      const button=make('button',choice.text);
      button.setAttribute('aria-controls',response.id);
      button.type='button';
      button.setAttribute('aria-pressed','false');
      function choose(){
        if(button.getAttribute('aria-pressed')==='true')return;
        for(const item of options.children)item.setAttribute('aria-pressed',String(item===button));
        if(!hands.hasAttribute('src')&&!invitationCut.classList.contains('without-poster'))hands.src=artist.src;
        art.hidden=invitationCut.classList.contains('without-poster');
        response.replaceChildren(make('span','친구의 답장'),make('blockquote','“'+choice.reply+'”'));
        for(const season of ['spring','summer','fall']){
          const narration=story.querySelector('[data-season="'+season+'"] '+(season==='fall'?'.episode-turn':'.episode-note'));
          if(narration)narration.textContent=choice[season];
        }
        letterLine.textContent=choice.echo;
        marginNote.textContent=choice.id==='letter'?'한 장은 팔지 말 것.':'포장 한 시간도 값에 넣기.';
        invitationTitle.textContent=choice.question;
      }
      button.addEventListener('click',()=>{
        choose();
        try{sessionStorage.setItem(replyKey,choice.id);}catch{}
      });
      options.append(button);
      if(savedReply===choice.id)choose();
    }
    scene.append(prompt,options,response,art);
    story.querySelector('header h3').after(scene);
  }
  // One recurring prop, seen first by the artist and then by the bookseller.
  function mountainClue(season,words){
    const insert=make('div',null,'mountain-clue');
    if(season==='summer'){
      const sketch=document.createElementNS('http://www.w3.org/2000/svg','svg');
      sketch.setAttribute('viewBox','0 0 196 55');
      sketch.setAttribute('aria-hidden','true');
      for(const d of [
        'M5 41l15 -7 5 2 9 -8 6 1 9 -8 3 2 7 -4 6 4 8 -4 6 -7 4 1 5 -6 3 1 4 -5 4 2 8 10 7 4 5 5 5 -1 8 7 5 1 3 3 9 -5 6 1 5 -3 5 4 13 2 11 8',
        'M39 31l9 -4 9 2 11 -5 6 -1 8 -9m-3 11 12 -13 -6 11 -1 5m14 -19 9 13 8 3 9 10m-16 -9 6 6 2 5',
        'M16 47q28 -12 44 -9l20 4 12 -5 5 1 5 -3 5 2 5 -1 12 5 13 -2 4 1 10 -4 12 5 21 4M49 50q25 -8 38 -5t29 -1l14 4'
      ]){
        const line=document.createElementNS(sketch.namespaceURI,'path');
        line.setAttribute('d',d);line.setAttribute('pathLength','1');
        sketch.append(line);
      }
      insert.append(sketch);
    }else if(season==='fall'){
      const print=make('img',null,'mountain-detail mountain-detail-print');
      print.src='/assets/annual-autumn-mountain-print.webp';
      print.alt='노을빛 산 그림 엽서와 그 아래 놓인 봉투';
      print.loading='lazy';
      print.decoding='async';
      insert.append(print);
    }else{
      const panel=make('span',null,'mountain-detail');
      panel.setAttribute('role','img');
      panel.setAttribute('aria-label','첫 손님이 고른 산 그림');
      insert.append(panel);
    }
    insert.append(make('strong',words,'beat-pause'));
    return insert;
  }

  function postcardStory(comparison,headings){
    const beats={
      3:{
        season:'spring',name:'첫 손님',question:'두 장 사면 얼마예요?',
        scene:'장터에서 손님이 꽃 그림과 산 그림을 한 장씩 골라 내민다.',
        note:'한 장 값은 적어 두었다. 두 장은?',
        aside:'친구가 돌아오려면 아직 십 분. 값을 깎아 드려도 될까. 연필 끝이 가격표 위에서 멈췄다.',
        portrait:'꽃 엽서와 연필을 손에 든 채 옆을 돌아보는 작가',
        answer:'두 장이면 오백 원 빼 드릴게요.',
        time:'그날, 점심 무렵',detail:'두 사람의 손 사이로 건너가는 작은 열쇠',
        turn:'손님이 산 그림만 따로 싸 달라고 했다. 봉투를 건네자 딱 한 번 엽서를 뒤집어 보곤 고개를 갸웃했다.',
        line:'“다음엔 내가 자리를 비워도 네 그림 값은 네가 정해.”',
        result:'친구가 잔돈 통 열쇠를 내 손에 쥐여 줬다. 그날 밤, 아침에 찍어 둔 가판대 사진을 손가락으로 한 장씩 확대해 봤다.',
        pause:'열 장 어디에도 내 이름이 없었다.',
        reading:'손님이 물은 건 두 장 값인데, 이 사람이 망설인 건 누가 정하느냐였어요. 경칩을 지난 3월, 이분에게 필요한 건 한마디예요. “친구야, 손님이 두 장을 고르면 얼마까지 내가 정해도 될까?”'
      },
      7:{
        season:'summer',name:'비가 그칠 때까지',question:'다음엔 두 배로 찍어 볼까?',
        scene:'비 내리는 찻집에서 친구가 탁자 위의 엽서들을 가리킨다.',
        note:'지난번에 다 팔린 그림이었다.',
        aside:'고개를 끄덕이려다 가방을 열었다. 몇 주째 연필 선만 남아 있는 한옥 지붕이 보였다.',
        portrait:'빗방울 맺힌 창가에서 턱을 괴고 생각에 잠긴 작가',
        answer:'난 이번엔 이 지붕에 색을 입혀 보고 싶어.',
        time:'다음 토요일, 오전 열 시',detail:'엽서 위 기와지붕에 색을 더하는 작가의 붓끝',
        turn:'“넌 장터에서 언제 시간이 제일 빨리 가?” 친구가 잠깐 생각하더니 웃었다. “난 손님이 누구한테 줄 건지 얘기해 줄 때.”',
        line:'“그럼 내가 손님 맞을게. 넌 여기서 그려.”',
        result:'기와 한 줄을 다 칠하자 친구가 접힌 쪽지를 내밀었다. 봉우리 하나가 유난히 삐뚤었다. 봄에 내가 잘못 그린 자리까지 똑같았다.',
        pause:'“이 그림 그린 분을 찾습니다.”',
        after:'쪽지 뒷면에 적힌 번호로 전화를 걸었다. “저, 산 그림 그린 사람인데요.” 수화기 너머에서 누군가 종을 딸랑 울렸다. “드디어 찾았네요.”',
        reading:'둘이 좋아하는 순간이 달라서 한 사람은 손님을 만나고, 한 사람은 그림을 마쳤어요. 소서 무렵엔 함께할 일을 늘리기 전에 각자 남겨 두고 싶은 시간부터 물어보세요.'
      },
      11:{
        season:'fall',name:'열 장의 무게',question:'매달 열 장씩 맡겨 주실래요?',
        scene:'단풍 아래에서 산 그림 한 장을 봉투에 담는 손',
        note:'딸랑. 문을 미니 여름날 전화로 들은 종소리가 났다. 작은 책방 계산대 너머에서 봄의 첫 손님이 빛바랜 엽서를 꺼냈다.',
        aside:'“다들 이 산 그림은 어디서 사냐고 물어요. 이름이 없어서 제가 따라 그려 봤는데… 어떻게 알아보셨어요?”',
        portrait:'끈으로 묶은 엽서 한 묶음을 품에 안고 웃는 작가',
        answer:'그 봉우리요. 저도 거기서 삐끗했거든요.',
        time:'그날 밤, 마지막 봉투',detail:'엽서 묶음과 책상 위 시계',
        turn:'열 장씩 맡아 달라는 말에 저녁까지 시간을 달라고 했다. 집에 오자마자 시계를 보고 봉투를 접었다. 열 번째 매듭을 묶기까지 꼬박 한 시간.',
        line:'“매달 첫 금요일에 열 장씩 가져갈게요.”',
        result:'달력에 납품 날짜를 동그라미 쳤다. 그 전날 저녁엔 작게 적었다. ‘포장 한 시간.’',
        pause:'그리고 엽서 열 장을 모두 뒤집었다.',
        after:'첫 장에 이름을 쓸 땐 손이 떨렸다. 열 번째는 단숨에 썼다. 삐뚤게 그린 봉우리는 그대로 뒀다.',
        reading:'입동을 지나 돌아온 제안에는 ‘매달’이라는 말이 붙었어요. 제가 이분이라면 포장 한 시간도 엽서 값에 넣겠어요. 그림 열 장은 팔았는데 매달 저녁 한 시간을 공짜로 내주긴 아깝잖아요.'
      }
    };
    const story=make('section',null,'postcard-story');
    story.setAttribute('aria-label','엽서 한 장의 계절 · 가상 인물 이야기');
    const start=make('header');
    const title=make('h3','엽서 한 장의 계절');
    title.id='annual-postcard-story';title.tabIndex=-1;
    const byline=make('div',null,'story-byline');
    byline.append(make('span','윤슬의 3월 · 7월 · 11월 무료 예시'));
    start.append(byline,title,make('p','토요일 아침, 친구의 가판대 한쪽에 내 엽서 열 장을 펼쳤다. 친구는 내가 그린 산 그림을 가리켰다. “이건 얼마에 팔 거야, 윤슬아?”'));
    story.append(start);
    for(const point of comparison.rows){
      const m=point.month;
      if(!beats[m]||!headings.has(m))continue;
      const script=beats[m];
      const {season,name,question,note,aside,answer,reading}=script;
      const part=make('section',null,'annual-case-section');
      part.dataset.season=season;
      const heading=make('h4',name);
      heading.id='postcard-'+season;
      heading.tabIndex=-1;
      const label=make('span',({3:1,7:2,11:3})[m]+'화 · '+m+'월 '+point.term,'story-season');
      heading.prepend(label);
      const picture=make('figure',null,'postcard-cut postcard-'+season);
      const print=make('img');
      print.width=1024;print.height=1536;print.alt=script.scene;print.loading='lazy';print.decoding='async';
      print.src='/assets/annual-postcards.webp';
      print.addEventListener('error',()=>picture.remove(),{once:true});
      picture.append(print);
      const portrait=make('img',null,'story-portrait');
      portrait.width=504;portrait.height=1016;portrait.alt=script.portrait;portrait.loading='lazy';portrait.decoding='async';
      portrait.src='/assets/episode-'+season+'.webp';
      portrait.addEventListener('error',()=>portrait.remove(),{once:true});
      const link=make('button',m+'월 풀이 읽기','episode-link');
      link.type='button';
      link.setAttribute('aria-controls',headings.get(m).id);
      link.addEventListener('click',()=>focusSection(headings.get(m)));
      const voice=make('footer');
      voice.append(make('strong','연우의 풀이'),make('p',reading,'annual-reading-paragraph'),link);
      // Echo a detail from the wider illustration in the corresponding monthly reading.
      const beat=make('figure',null,'postcard-beat');
      const frame=make('div',null,'beat-frame');
      const detail=make('img');
      detail.width=1016;detail.height=502;detail.loading='lazy';detail.decoding='async';
      detail.alt=script.detail;
      detail.src='/assets/story-'+endings[m].art+'.webp';
      detail.addEventListener('error',()=>frame.remove(),{once:true});
      frame.append(detail);
      const caption=make('figcaption');
      caption.append(make('blockquote',script.line),make('p',script.result));
      caption.append(mountainClue(season,script.pause));
      if(script.after)caption.append(make('p',script.after));
      beat.append(make('span',script.time,'beat-time'),frame,caption);
      part.append(heading,picture,make('blockquote',question,'episode-balloon'),make('p',note,'episode-note'),
        make('p',aside,'episode-narration'),portrait,make('blockquote',answer,'episode-balloon episode-answer'),
        make('p',script.turn,'episode-narration episode-turn'),beat,voice);
      story.append(part);
      const chapter=headings.get(m).parentElement;
      const back=make('button',m+'월 웹툰 · '+name,'episode-link episode-back');
      back.type='button';back.setAttribute('aria-controls',heading.id);
      back.dataset.storyTarget=heading.id;
      back.dataset.storyLabel=back.textContent;
      back.addEventListener('click',()=>focusSection(document.getElementById(back.getAttribute('aria-controls'))));
      monthReturns.set(headings.get(m),back);
      (chapter.querySelector('.story-coda figcaption')||chapter).append(back);
      const ending=endings[m],next=make('div',null,'month-next-story');
      const resume=make('button',ending.label,'episode-link');
      resume.type='button';resume.setAttribute('aria-controls','postcard-'+ending.next);
      resume.addEventListener('click',()=>focusSection(document.getElementById('postcard-'+ending.next)));
      next.append(make('p',ending.teaser),resume);
      chapter.append(next);
    }
    return story;
  }
  // A voluntary shortcut only. Always enter the report at the top.
  function bindStoryCover(story){
    if(!invitationCut.isConnected||!story)return;
    const chapters=['annual-postcard-story','postcard-summer','postcard-fall','postcard-winter']
      .map(id=>story.querySelector('#'+id));
    if(!chapters[0])return;
    const key='taekilso_postcard_2027_scene';
    const jump=make('button',null,'annual-comic-start');
    jump.type='button';jump.id='annual-open-episode';
    const labels=['연우의 3월 예시 읽기','7월 이야기 이어 읽기','11월 이야기 이어 읽기','겨울 편지 이어 읽기'];
    let position=0;
    try{
      const id=sessionStorage.getItem(key);
      position=Math.max(0,chapters.findIndex(node=>node&&node.id===id));
    }catch{}
    function update(){
      const target=chapters[position];
      jump.textContent=labels[position];
      jump.setAttribute('aria-controls',target.id);
      jump.setAttribute('aria-label',labels[position]+' · '+target.textContent);
    }
    update();
    jump.addEventListener('click',()=>focusSection(chapters[position]));
    links.querySelector('.annual-comic-start')?.remove();
    links.append(jump);
    illustration.htmlFor=jump.id;
    window.addEventListener('taekilso:authChanged',()=>{
      position=0;update();
      try{sessionStorage.removeItem(key);}catch{}
    });
    if(!window.IntersectionObserver)return;
    // An episode heading must pass through the reading area. A scroll to checkout is not a read.
    let timer;
    const observer=new IntersectionObserver(entries=>{
      const match=entries.find(e=>e.isIntersecting);
      if(!match)return;
      clearTimeout(timer);
      timer=setTimeout(()=>{
        const rect=match.target.getBoundingClientRect();
        const index=chapters.indexOf(match.target);
        if(index===position||!match.target.isConnected||!rect.height||rect.bottom<58||
           rect.top>innerHeight-96||document.hidden||!view.classList.contains('annual-public-preview'))return;
        position=index;
        update();
        try{sessionStorage.setItem(key,chapters[position].id);}catch{}
      },550);
    },{rootMargin:'-58px 0px -96px 0px'});
    for(const chapter of chapters)if(chapter)observer.observe(chapter);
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
    const start=label?.matches('.annual-month-label,.story-season,.story-byline')?label:target;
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
    if(tocItems.length>1){
      const index=exampleToc(tocItems);
      index.append(exampleMonths(months,headings));
      sections.unshift(index);
    }
    if(!report.seasons?.length)sections.push(window.TaekilPaidPageSample('newyear'));
    const access=spread('전체 리포트','내 사주로 이어서 읽기');
    access.append(make('p','윤슬은 봄에 그림 값을 정하고, 겨울을 앞두고는 자기 시간의 값을 정했어요. 내게도 선택의 기준이 달라지는 달이 있을까요?'));
    const purchaseLink=make('button','','annual-personal-entry annual-personal-entry-bottom');
    bindTrialLabel(purchaseLink);
    purchaseLink.type='button';
    purchaseLink.addEventListener('click',startPersonalFlow);
    if(story){
      const ribbon=make('figure',null,'annual-story-thread');
      ribbon.append(make('figcaption','윤슬의 세 달  ·  가상 인물 예시'));
      const strip=make('div');
      const scenes={3:'내 그림 값',7:'하고 싶은 일',11:'지킬 약속'};
      for(const m of months){
        const beat=endings[m.month];
        if(!beat)continue;
        const cell=make('div');
        const art=make('img');
        art.src='/assets/story-'+beat.art+'.webp';
        art.alt=beat.alt;art.loading='lazy';art.decoding='async';
        cell.append(art,make('b',m.month+'월'),make('span',scenes[m.month]));
        strip.append(cell);
      }
      ribbon.append(strip);
      access.append(ribbon,make('p','내 리포트에서는 열두 달 중 두 달을 고르면, 같은 고민에도 어떤 행동을 먼저 할지 나란히 읽을 수 있어요.'));
    }
    access.classList.add('annual-access-sheet');
    const actions=make('div',null,'annual-reading-actions');
    actions.append(purchaseLink);
    access.append(actions);
    if(story){
      const invitation=make('div',null,'postcard-invitation');
      const tryMonth=make('a',null,'annual-personal-entry');
      tryMonth.href=personal.href;
      tryMonth.addEventListener('click',startPersonalFlow);
      bindTrialLabel(tryMonth);
      const invitationTitle=make('p','내가 먼저 나설 달은 언제일까요?');
      invitation.append(invitationTitle,
        make('p','궁금한 주제를 고르면 연우가 내 사주에서 한 달을 짚고, 그달에 해볼 일까지 알려드려요.','invitation-guide'),
        tryMonth,make('small','로그인 후 계정당 한 번 무료로 작성해요.'));
      const ending=make('section',null,'postcard-winter');
      const finalTitle=make('h4','가격표 뒷면에 적은 말');
      const tag=make('figure',null,'winter-tag');
      const marginNote=make('strong','토요일 오전은 비워 두기.');
      tag.append(make('span','토요일 장터'),make('span','책방에 보낼 열 장'),make('span','그리고 나를 위한 한 장'),marginNote);
      finalTitle.id='postcard-winter';finalTitle.tabIndex=-1;
      ending.append(make('span','마지막 장면 · 겨울 아침','story-season'),finalTitle,
        make('p','친구에게서 또 문자가 왔다.','winter-voice'),
        make('blockquote','“이번 토요일에도 같이 나갈래?”'),
        exampleFilm('dawn'),
        make('p','수첩을 펼치자 봄에 쓰던 가격표가 툭 떨어졌다. 두 장 값도 정하지 못해 연필만 굴리던 날의 것이었다.'),
        make('p','종이를 뒤집었다. 이번엔 친구에게 묻지 않고 썼다.'),tag,
        make('blockquote','“응. 열 장 가져갈게. 오전엔 그림을 그리고 싶어. 점심에 만나자.”','winter-answer'),
        make('p','여름에 칠한 기와지붕에 흰 물감을 얹었다. 이번엔 엽서를 뒤집지 않았다. 처마 밑에 작게 두 글자를 썼다.'));
      const proof=make('figure',null,'winter-proof');
      const roof=make('img');
      roof.src='/assets/reading-yeonwoo-plate.webp';
      roof.loading='lazy';roof.decoding='async';
      roof.width=1080;roof.height=720;
      roof.alt='달이 걸린 파란 하늘 아래 겹겹이 이어진 기와지붕';
      roof.addEventListener('error',()=>proof.remove(),{once:true});
      const print=make('div',null,'winter-roof');
      print.append(roof,make('span','윤슬','winter-sign'));
      proof.append(print,make('figcaption','열한 번째 엽서  ·  첫눈'));
      ending.append(proof,make('p','마침 책방에서 짧은 녹음이 도착했다.','winter-voice'),
        make('blockquote','“여기 윤슬 작가님 그림 있나요?”'),
        make('p','“네, 여기 있어요.” 딸랑. 그날 밤, 내 이름이 들리는 대목만 열 번도 더 돌려 들었다.','winter-last'));
      const letter=make('aside',null,'postcard-letter');
      letter.setAttribute('aria-label','작가가 봄의 자신에게 쓴 엽서');
      const stamp=make('img');
      stamp.src='/assets/episode-spring.webp';stamp.width=504;stamp.height=1016;
      stamp.loading='lazy';stamp.decoding='async';stamp.alt='';
      stamp.addEventListener('error',()=>stamp.remove(),{once:true});
      const letterLine=make('p','이제는 산을 그려 보이지 않아도 돼. 네 이름을 대고 그림을 찾는 손님이 있대.');
      addSpringReply(story,letterLine,invitationTitle,marginNote);
      letter.append(stamp,make('strong','삼월의 나에게'),
        make('p','네가 오늘 따로 싸 준 산 그림, 작은 책방 계산대에 잘 있어.'),
        letterLine,
        make('p','이번엔 열한 장을 찍었어. 마지막 한 장은 너한테 보내려고.'),
        make('small','첫눈이 내린 아침에'));
      ending.append(letter);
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
        const skip=make('button','풀이 목차','episode-link');
        skip.type='button';skip.setAttribute('aria-controls',target.id);
        skip.addEventListener('click',()=>focusSection(target));
        story.querySelector('.story-byline').append(skip);
      }
    }
    body.replaceChildren(...(story?[story]:[]),...sections,access);
    bindStoryCover(story);
    const {sheet,numberSheets}=window.TaekilReportGuide;
    sheet(header,'무료 예시',{split:false});
    details.classList.add('edition-leaf-group');
    const monthPages=[...details.querySelectorAll(':scope > .annual-sample-month')];
    if(monthPages.length)monthPages[0].prepend(...details.querySelectorAll(':scope > p,:scope > h3'));
    for(const month of monthPages){
      const label=month.querySelector('.annual-month-label');
      const name=label.textContent+' 풀이';
      const panel=month.querySelector('.story-coda');
      if(!panel||!panel.nextElementSibling){sheet(month,name);continue;}
      // Bind the month title and scene, then keep the interpretation together.
      // Text is never clipped, including at larger system font sizes.
      const reading=make('section',null,'annual-sample-month month-reading-leaf');
      reading.setAttribute('aria-label',name+' · 가상 인물');
      const voice=make('h4','연우의 '+name);
      reading.append(voice);
      while(panel.nextElementSibling)reading.append(panel.nextElementSibling);
      label.append(make('small','가상 인물의 풀이'));
      month.classList.add('month-story-leaf');
      month.after(reading);
      sheet(month,name,{split:false});
      sheet(reading,name,{split:false});
      const film=reading.querySelector('.reading-art');
      if(film){
        // The featured film, practice and chat prompt form one final spread.
        const extra=make('section',null,'annual-sample-month month-practice-leaf');
        extra.setAttribute('aria-label',name+' · 이달에 해볼 일');
        extra.append(film,reading.querySelector('.annual-practice'));
        for(const item of reading.querySelectorAll('.directory-preview-action,.month-next-story'))extra.append(item);
        reading.after(extra);
        sheet(extra,name,{split:false});
      }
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
        const response=await fetch('/content/newyear-example-1990.json?v=personal-guidance-v2',{signal});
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
  window.addEventListener('popstate',event=>{
    if(location.hash!=='#newyear-example'||event.state?.annualPlace)return;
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
