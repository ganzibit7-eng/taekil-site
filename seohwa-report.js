(() => {
  'use strict';
  const catalog=window.TaekilFeaturedReports, client=window.TaekilAccountReport, checkout=window.TaekilCheckout;
  const defaultReading=catalog.forId('seohwa');
  const topicContent=window.TaekilReportTopics;
  const endpoint='https://taekilso-api-jhqz3vlila-du.a.run.app/api/';
  const pendingKey=reading=>reading===defaultReading?'seohwa-pending-report-v1':'featured-pending-report-v1-'+reading.id;
  const restoreKey='taekilso_resume_seohwa_report_v1';
  const by=id=>document.getElementById(id);
  const dialog=by('seohwaReportDialog'), body=by('seohwaReportBody');
  const toolbar=dialog.querySelector('.sr-toolbar');
  const tocControl=by('jumpSeohwaReportToc');
  let contentsMenu=null;
  let clearChapterQuestions=null,dismissQuestionDrawer=null;
  let stopReadingPosition=null;
  let updateReadingShortcut=null;
  let checkoutVisibility=null;
  const writingVisual=by('seohwaWritingVisual');
  let writingFilm=writingVisual.querySelector('video');
  const progress=by('seohwaReportProgress');
  const library=by('seohwaReportList'), libraryStatus=by('seohwaLibraryStatus');
  const returnView=by('view-seohwa-report'), returnHost=by('seohwaReturnHost');
  const returnStatus=by('seohwaReturnStatus'), returnRetry=by('seohwaReturnRetry'), returnAuth=by('seohwaReturnAuth');
  const returnLink=by('seohwaReturnLink');
  let active, loadingLibrary=0, accountOwner=accountStore.owner(), waitingLogin=false;
  let returnAttempt=null;
  let libraryOpen=null;
  let progressTimer=0, statusTimer=0, previewTimer=0;
  const previewWaitMs=5000;
  let editionAssets, editionAttempt=0;
  const won=new Intl.NumberFormat('ko-KR');
  const withName=reading=>reading.name+(reading===defaultReading?'와':'과');
  const freeReadingQuestions={
    seohwa:'나는 어떤 순간에 마음을 열까요?',
    dogyeom:'나는 어떤 재물 기회를 잘 알아볼까요?',
    ijun:'나는 지난 인연을 어떻게 돌아볼까요?',
    mujin:'어떤 환경에서 내 강점이 드러날까요?'
  };
  const reportGuides={
    seohwa:{
      chart:'연애 풀이를 시작하는 내 사주표',
      title:'사랑받는다고 느끼는 순간은 저마다 달라요',
      intro:'서화는 내 사주에서 마음을 표현하는 방식과 마음이 놓이는 조건을 살펴봐요. 같은 늦은 답장에도 약속이 바뀌어서 서운한 사람과 내 마음을 알아주지 않아 서운한 사람이 있지요.',
      lenses:{peer:'내 마음을 정리하는 방식',expression:'마음을 전하는 방식',practical:'행동에서 느끼는 애정',trust:'약속에서 얻는 안심',support:'마음을 열게 하는 대화'},
      prompts:{peer:'내가 잠깐 생각할 시간을 받으면, 어떤 말을 더 편하게 할 수 있나요?',expression:'서운한 일을 그 자리에서 말했을 때와 나중에 말했을 때, 어떤 차이가 있었나요?',practical:'상대의 말과 행동 중 무엇이 달라졌을 때 마음이 놓였나요?',trust:'함께 정한 약속 중 다시 지켜졌을 때 유난히 안심됐던 일이 있나요?',support:'조언을 들었을 때와 내 말을 끝까지 들어줬을 때, 어느 순간에 마음이 더 열렸나요?'}
    },
    dogyeom:{
      chart:'재물운을 읽는 내 사주표',
      title:'돈을 버는 힘과 남기는 힘을 나눠 봐요',
      intro:'도겸은 내 사주에서 어떤 일을 할 때 보상으로 이어지기 쉬운지, 돈을 관리할 때 어디에 힘을 쓰는지 살펴봐요. 같은 금액을 벌어도 시간이나 먼저 내는 비용이 다르면 내 손에 남는 몫은 달라져요.',
      lenses:{peer:'돈의 조건을 정하는 방식',expression:'내 결과물에 값을 붙이는 힘',practical:'실제로 남는 몫을 보는 감각',trust:'정한 대가를 꾸준히 받는 기준',support:'쌓아온 경험을 돈으로 잇는 방식'},
      prompts:{peer:'내가 스스로 단가나 조건을 정했던 일은 어떤 점이 달랐나요?',expression:'내가 한 일 중 결과물 자체에 값을 지불한 사람이 있었나요?',practical:'최근 수입 중 시간과 비용까지 빼고도 다시 해보고 싶은 일은 무엇인가요?',trust:'같은 일을 반복해도 정산 조건이 분명할 때와 그렇지 않을 때 내 몫은 어떻게 달랐나요?',support:'새로 배우거나 준비물을 사지 않아도 지금 있는 경험으로 대가를 받을 수 있는 일은 무엇인가요?'}
    },
    ijun:{
      chart:'재회 풀이를 시작하는 내 사주표',
      title:'그 사람을 그리워할 때, 무엇이 먼저 떠오르나요?',
      intro:'이준은 헤어짐을 받아들이는 방식과 마음을 다시 꺼내고 싶어지는 순간을 내 사주에서 읽어요. 요즘 그 사람과 하고 싶은 말이 예전에도 미처 끝내지 못했던 말인지부터 살펴보면, 재회 풀이의 맥락이 더 잘 보여요.',
      lenses:{peer:'관계를 되돌아보는 나만의 시간',expression:'미처 전하지 못한 마음',practical:'기억에 남은 일상의 배려',trust:'다시 마주할 지난 약속',support:'이별의 이유를 받아들이는 방식'},
      prompts:{peer:'혼자 시간을 보내며 내린 결론 중 상대의 이야기를 더 들어보고 싶은 부분은 무엇인가요?',expression:'지금 건넬 말을 안부, 사과, 다시 대화하자는 제안 중 하나로 줄인다면 무엇이 남나요?',practical:'그 사람이 그리울 때 함께했던 일상 중 어떤 장면이 먼저 떠오르나요?',trust:'다정했던 기억이 떠오를 때도 그대로 마음에 걸리는 지난 약속이 있나요?',support:'이별 뒤 실제로 들은 말과 내가 짐작한 이유를 나눠보면 무엇이 남나요?'}
    },
    mujin:{
      chart:'직업운을 읽는 내 사주표',
      title:'직함보다 내가 잘하는 장면부터 찾아요',
      intro:'무진은 내 사주에서 판단하는 방식과 결과를 내기 쉬운 환경을 살펴봐요. 같은 직무라도 일을 정하는 사람이 누구인지, 피드백을 언제 받는지에 따라 내 강점이 드러나는 순간이 달라져요.',
      lenses:{peer:'내가 직접 판단할 수 있는 범위',expression:'아이디어를 결과로 만드는 힘',practical:'계획을 실제 일로 옮기는 방식',trust:'책임과 평가가 맞물리는 조건',support:'경험과 도움을 얻는 환경'},
      prompts:{peer:'일의 순서를 내가 정할 수 있을 때 가장 빨리 풀었던 문제는 무엇이었나요?',expression:'막연한 요구를 눈에 보이는 결과로 바꿨을 때, 누구의 반응이 다음 일을 더 낫게 했나요?',practical:'최근 일을 현실적인 계획으로 바꿨을 때 시간, 예산, 사람 중 무엇부터 정했나요?',trust:'책임의 경계와 평가 기준이 분명했을 때 평소보다 잘해낸 일은 무엇인가요?',support:'일이 막혔을 때 좋은 사례를 참고하거나 질문할 사람이 있어서 풀렸던 적이 있나요?'}
    }
  };
  function request(reading,payload,owner,timeout){
    if(reading===defaultReading)return client.request(endpoint+'seohwa-report',payload,owner,timeout);
    return client.request(endpoint+'featured-report',{...payload,...(reading&&{consultantId:reading.id})},owner,timeout);
  }
  function displayTitle(reading){
    dialog.setAttribute('aria-label',reading.title);
    toolbar.querySelector('span').textContent=reading.title;
    dialog.dataset.advisor=reading.id;
  }
  function checkoutPath(reading,orderId){
    const query=reading===defaultReading?new URLSearchParams({seohwaReport:'1'}):new URLSearchParams({featuredReport:reading.id});
    if(orderId)query.set(reading===defaultReading?'seohwaOrder':'reportOrder',orderId);
    return '/?'+query+'#seohwa-report';
  }
  function readingAtReturn(url){
    return catalog.forId(url.searchParams.get('featuredReport'))||defaultReading;
  }
  function el(tag,text,cls) {
    const node=document.createElement(tag);
    if(text!=null)node.textContent=text;
    if(cls)node.className=cls;
    return node;
  }
  function button(text,cls,fn) {
    const node=el('button',text,cls);
    node.type='button';
    node.addEventListener('click',fn);
    return node;
  }
  function clearGenerationTimers() {
    clearInterval(progressTimer);
    clearTimeout(statusTimer);
    clearTimeout(previewTimer);
  }
  function pauseWritingFilm() {
    writingFilm.hidden=true;
    writingFilm.pause();
  }
  function prepareWritingVisual(reading){
    writingVisual.hidden=false;
    pauseWritingFilm();
    writingFilm=writingVisual.querySelector('video[data-advisor="'+reading.id+'"]');
    for(const poster of writingVisual.querySelectorAll('img[data-advisor]'))poster.hidden=poster.dataset.advisor!==reading.id;
    pauseWritingFilm();
    if(writingFilm.currentTime>0)writingFilm.currentTime=0;
    return writingVisual;
  }
  function close() {
    clearChapterQuestions?.();
    stopReadingPosition?.();
    libraryOpen=null;
    clearGenerationTimers();
    pauseWritingFilm();
    setContentsMenu(null);
    if(dialog.open)dialog.close();
    active=null;
    body.replaceChildren();
  }
  by('closeSeohwaReport').addEventListener('click',close);
  tocControl.addEventListener('click',jumpToContents);
  dialog.addEventListener('cancel',event=>{
    event.preventDefault();
    if(!dismissQuestionDrawer?.())close();
  });
  dialog.addEventListener('scroll',()=>{
    progress.value=dialog.scrollTop/Math.max(1,dialog.scrollHeight-dialog.clientHeight);
  },{passive:true});

  function paper(chapter,index,reading,openingLine) {
    const page=el('article',null,'sr-paper report-sheet');
    page.id='seohwa-report-chapter-'+index;
    const h=el('h3',chapter.title);
    h.tabIndex=-1;
    const folio=reading?String(index+1).padStart(2,'0')+' / 06':'제'+(index+1)+'장';
    page.append(el('p',folio,'sr-page-label report-folio'),h);
    if(chapter.highlight&&chapter.highlight!==openingLine)page.append(el('p',chapter.highlight,'sr-highlight'));
    if(chapter.sections)for(const section of chapter.sections){
      page.append(el('h4',section.title));
      for(const text of section.text.split('\n'))page.append(el(section.quote?'blockquote':'p',text));
    }
    else for(const paragraph of chapter.paragraphs||[]){
      if(paragraph===openingLine)continue;
      for(const text of window.TaekilAnnualLayout?.paragraphs(paragraph)||[paragraph])page.append(el('p',text));
    }
    const basis=Array.isArray(chapter.basis)?chapter.basis[0]:chapter.basis;
    if(basis){
      const details=el('details',null,'sr-evidence');
      details.append(el('summary',reading?.id==='dogyeom'?'이 해석의 사주 근거 보기':'이 장에 사용한 사주 근거'),el('p',window.TaekilReportGuide.basisLine?.(basis)||[basis.natal,basis.location,basis.term].filter(Boolean).join(' · ')),
        el('p',basis.meaning));
      page.append(details);
    }
    return page;
  }

  function header(reading,choice,day,known,paidYear,profile) {
    const head=el('header',null,'sr-cover');
    const image=el('img');
    image.src='/'+window.TaekilConsultationPersonas.get(reading.id).portrait; image.alt='';
    image.width=640; image.height=800;
    head.append(image);
    const title=el('div',null,'sr-cover-text');
    const heading=el('h2',paidYear?(topicPresentation[reading.id]?.title||(Number.isInteger(paidYear)?paidYear+'년 나의 재물운':reading.title)):reading.title);
    heading.tabIndex=-1;
    const dayPillar=window.TaekilReportGuide.readGanZhi(day);
    const metadata=[!paidYear&&reading.stories[choice]?.label,day&&(dayPillar?dayPillar.name+'('+day+')':day)+' 일주',known===false&&'출생시간 미상'].filter(Boolean);
    title.append(el('p',paidYear?reading.title:'무료 첫 장','sr-kicker'),heading,
      el('p',metadata.join(' · '),'sr-cover-metadata'));
    const birth=window.TaekilReportGuide.birthDate(profile);
    if(birth)title.append(birth);
    if(!paidYear){
      const navigation=el('nav',null,'sr-cover-nav sr-free-questions');
      navigation.setAttribute('aria-label','궁금한 질문부터 읽기');
      title.append(navigation);
    }
    if(paidYear){
      head.classList.add('edition-cover','edition-cover-advisor');
      image.src='/assets/report-editorial-'+reading.id+'.webp';
      image.width=768;image.height=512;
      const emblem=el('img',null,'edition-advisor-emblem');
      emblem.src='/assets/brand-emblem-transparent.png';
      emblem.alt='택일소';emblem.width=52;emblem.height=52;
      title.prepend(emblem);
    }
    head.append(title);
    return head;
  }
  function setContentsMenu(menu){
    checkoutVisibility?.disconnect();
    checkoutVisibility=null;
    contentsMenu?.remove();
    contentsMenu=menu;
    tocControl.hidden=!menu;
    if(menu && !body.contains(menu)){
      body.querySelector('.sr-pages,.sr-reader-paid').prepend(menu);
    }
  }
  function jumpToContents(){
    updateReadingShortcut?.();
    const heading=contentsMenu?.querySelector('h3');
    heading?.focus({preventScroll:true});
    heading?.scrollIntoView({block:'start',behavior:'instant'});
  }
  function jumpToChapter(index){
    const heading=by('seohwa-report-chapter-'+index)?.querySelector('h3');
    const folded=heading?.closest('.sr-paid-first');if(folded)folded.open=true;
    heading?.focus({preventScroll:true});
    heading?.scrollIntoView({block:'start',behavior:'instant'});
  }
  function trackPaidPosition(id,reading,owner,menu,contents){
    if(!owner?.owner||!id)return;
    const key='taekilso_paid_chapter_v1_'+reading.id+'_'+id;
    const anchors=[...contents.querySelectorAll('.sr-paper[id],.sr-wealth-month-detail .sr-period-entry[id]')].reverse();
    // Continuation sheets have no id. Keep the saved link on their parent chapter.
    const spans=anchors.map(start=>{
      let end=start;
      while(end.nextElementSibling?.matches('.sr-paper.edition-leaf-continuation'))end=end.nextElementSibling;
      return {start,end};
    });
    let last=accountStore.getItem(key),frame=0;
    function refresh(){
      const saved=anchors.find(anchor=>anchor.id===last);
      if(!saved)return;
      const previous=menu.querySelector('.sr-resume-reading');
      if(previous?.getAttribute('aria-controls')===last)return;
      const month=/^(?:wealth|topic)-month-(\d+)$/.exec(saved.id);
      const index=Number(saved.id.split('-').at(-1));
      const resume=button((month?month[1]+'월 풀이':(index+1)+'장')+' 이어 읽기','sr-resume-reading',()=>{
        if(month){if(!openReportMonth(Number(month[1])))jumpPeriod(saved.id);}
        else jumpToChapter(index);
      });
      resume.setAttribute('aria-controls',saved.id);
      previous?.remove();
      menu.querySelector('h3').after(resume);
      for(const link of menu.querySelectorAll('.sr-month-index button,.sr-jump[aria-controls]')){
        if(link.getAttribute('aria-controls')===last)link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      }
    }
    refresh();
    function record(){
      frame=0;
      if(!contents.isConnected||!dialog.open||!accountStore.current(owner))return;
      const line=toolbar.getBoundingClientRect().bottom+Math.min(128,dialog.clientHeight/4);
      const anchor=spans.find(({start,end})=>{
        const rect=start.getBoundingClientRect();
        return rect.top<=line&&(end===start?rect:end.getBoundingClientRect()).bottom>line;
      })?.start;
      if(anchor&&last!==anchor.id){last=anchor.id;accountStore.setItem(key,last);}
    }
    function schedule(){if(!frame)frame=requestAnimationFrame(record);}
    dialog.addEventListener('scroll',schedule,{passive:true});
    // Update only when opening the index so it cannot shift the page being read.
    updateReadingShortcut=()=>{
      if(frame)cancelAnimationFrame(frame);
      record();
      refresh();
    };
    stopReadingPosition=()=>{
      updateReadingShortcut=null;
      if(frame)cancelAnimationFrame(frame);
      record();
      dialog.removeEventListener('scroll',schedule);stopReadingPosition=null;
    };
  }
  function introGuide(reading,context,first){
    const {chart,chapter,comparison,explainer,readGanZhi}=window.TaekilReportGuide;
    const guide=el('div',null,'report-pillar-guide sr-report-guide');
    const topic=reportGuides[reading.id];
    const firstChapter=chart({pillars:context.pillars,hourKnown:context.known,title:topic.chart,heading:'h3'});
    const second=chapter(2,topic.title,topic.intro,'h3');
    const basis=Array.isArray(first.basis)?first.basis[0]:first.basis;
    const pillar=readGanZhi(basis?.natal);
    const label={연:'연주',월:'월주',일:'일주',시:'시주'}[basis?.location?.[0]];
    if(label&&pillar&&basis.term){
      const lens=topic.lenses[basis.family];
      second.append(el('p','일간과 다른 글자 사이의 관계를 읽는 이름이 ‘십성’이에요. 이 리포트에서 먼저 살펴본 기둥과 그 풀이에 쓰인 이름을 아래에 표시했어요.'),
        comparison([
          ['본문에서 먼저 살펴볼 기둥',label+' · '+pillar.name+'('+pillar.hanja+')'],
          [basis.term,lens||'일간과의 관계를 읽는 이름']
        ]));
    }
    const prompt=topic.prompts[basis?.family];
    if(prompt)second.append(explainer(prompt));
    guide.append(firstChapter,second);
    return guide;
  }
  function profileBirthDay(profile){
    if(!profile)return null;
    const date=resolveBirthDate([profile.y,String(profile.m).padStart(2,'0'),String(profile.d).padStart(2,'0')].join('-'),profile.calType,profile.isLeap);
    return date?[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-'):null;
  }
  function purchasedContext(reading,report){
    const known=report.known??(report.profile?.hourValue?report.profile.hourValue!=='unknown':undefined);
    if(report.pillars?.day&&(!report.day||report.pillars.day===report.day))return {known,pillars:report.pillars};
    try{
      const birth=profileBirthDay(report.profile);
      if(birth&&window.Solar&&window.LunarUtil){
        const context=reading.timeSlots(birth,report.profile.hourValue,window.Solar,window.LunarUtil);
        if(!report.day||context.day===report.day)return context;
      }
    }catch{}
    return {known,pillars:report.calendar?.pillars??{day:report.day}};
  }

  function lockIcon() {
    const namespace='http://www.w3.org/2000/svg';
    const icon=document.createElementNS(namespace,'svg');
    icon.setAttribute('class','sr-lock');
    icon.setAttribute('role','img');
    icon.setAttribute('aria-label','잠긴 장');
    icon.setAttribute('viewBox','0 0 20 20');
    const shape=document.createElementNS(namespace,'path');
    shape.setAttribute('d','M6.5 8V6a3.5 3.5 0 1 1 7 0v2M5 8h10a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Zm5 4v2');
    icon.append(shape);
    return icon;
  }

  const previewQuestions={
      dogyeom:[
        ['지난해와 비교해 올해 돈이 들어오는 길은 어떻게 달라질까요?','상반기와 하반기에는 각각 어느 달에 기회가 두드러질까요?'],
        ['돈을 벌 기회가 보이는 달에 지출도 함께 늘기 쉬울까요?','열두 달 중 내 손에 남는 몫을 더 잘 챙길 때는 언제일까요?'],
        ['내 사주에서 재물 기회가 두드러지는 세 달은 언제일까요?','같은 기회라도 그 세 달에 돈이 들어오는 길은 어떻게 다를까요?'],
        ['돈이 들어와도 빠져나가기 쉬운 세 달은 언제일까요?','그 무렵 내 몫을 지키려면 어떤 부담부터 살펴야 할까요?'],
        ['앞으로 3년 안에 재물 흐름이 달라지는 해는 언제일까요?','5년과 10년으로 넓혀 보면 새로 눈여겨볼 해는 언제일까요?']
      ],
      seohwa:[
        ['올해 새 사람에게 끌리는 마음은 어디에서 시작될까요?','이미 가까운 사이에서는 무엇이 달라질까요?'],
        ['먼저 마음을 표현하기 편한 달은 언제일까요?','관계의 속도를 맞추는 편이 자연스러운 달은 언제일까요?'],
        ['나는 상대의 어떤 말이나 행동에서 마음을 열까요?','내 속도를 지키면서도 가까워질 수 있는 관계는 어떤 모습일까요?'],
        ['관계를 한 걸음 더 가까이 가져가기 좋은 시기는 언제일까요?','서로 기대하는 것이 엇갈리기 쉬운 때는 언제일까요?'],
        ['앞으로 몇 년 사이 인연을 대하는 내 기준은 언제 달라질까요?','10년을 놓고 보면 관계에 더 마음을 쓰는 해는 언제일까요?']
      ],
      ijun:[
        ['올해는 지나간 인연의 어떤 대목을 다시 돌아보게 될까요?','새로운 관계로 눈을 돌리는 흐름은 어떻게 다를까요?'],
        ['안부를 먼저 건네고 싶은 마음이 두드러지는 달은 언제일까요?','대화를 서두르기보다 내 마음을 정리하기 좋은 달은 언제일까요?'],
        ['지난 관계에서 내가 가장 아쉽게 여길 만한 것은 무엇일까요?','다음 관계에서는 어떤 점이 있어야 마음이 놓일까요?'],
        ['내 쪽에서 먼저 말을 건넬 준비가 되는 시기는 언제일까요?','기다릴 때와 다가갈 때의 차이는 내 사주 어디에서 읽힐까요?'],
        ['향후 3년 안에 인연을 바라보는 내 마음은 어떻게 움직일까요?','5년과 10년으로 넓혀 보면 관계를 선택하는 기준은 언제 달라질까요?']
      ],
      mujin:[
        ['지난해와 비교해 올해 일에서 눈에 띄는 변화는 무엇일까요?','내가 맡는 역할과 책임은 어느 쪽으로 움직일까요?'],
        ['올해 내 실력을 보여주기 좋은 달은 언제일까요?','새 역할을 익히는 데 힘이 실리는 달은 언제일까요?'],
        ['어떤 업무 환경에서 내 판단과 강점이 잘 드러날까요?','하는 일을 유지할 때와 역할을 바꿀 때 무엇을 비교하면 좋을까요?'],
        ['이직이나 역할 확대의 흐름이 두드러지는 시기는 언제일까요?','변화를 서두르기 전에 조건을 더 살펴볼 때는 언제일까요?'],
        ['앞으로 3년 중 일의 방향이 달라지기 쉬운 해는 언제일까요?','5년과 10년으로 넓혀 보면 내 성장의 변곡점은 어디일까요?']
      ]
  };
  function toc(reading,first,locked,comparisonHeading) {
    const currentChapters=topicContent?.topics[reading.id]?.chapters||(reading.id==='dogyeom'?reading.chapters:null);
    const list=el('nav',null,'sr-toc');
    list.setAttribute('aria-label','리포트 목차');
    list.id='wealthReportToc';
    const heading=el('h3','리포트 목차');
    heading.tabIndex=-1;
    list.append(heading);
    if(locked)list.append(el('p','첫 장에 이어, 전체 리포트에서는 다음 다섯 장을 읽을 수 있어요.','sr-index-note'));
    const rows=el('ol');
    for(const [index,title] of [first.title,...reading.chapters].entries()){
      const row=el('li');
      if(locked&&index>0){
        const chapter=el('div');
        chapter.append(el('strong',String(index+1).padStart(2,'0')+' · '+title));
        const questions=currentChapters?.[index-1]===title&&previewQuestions[reading.id]?.[index-1];
        if(questions){
          const questionList=el('ul',null,'sr-preview-questions');
          for(const question of questions)questionList.append(el('li',question));
          chapter.append(questionList);
        }else if(reading.guide?.[index-1])chapter.append(el('small',reading.guide[index-1]));
        row.className='sr-locked-row';
        row.append(lockIcon(),chapter);
      }else{
        row.append(button(String(index+1).padStart(2,'0')+' · '+title,'sr-jump',()=>jumpToChapter(index)));
        if(locked)row.append(el('small','무료 공개 · '+first.highlight));
      }
      rows.append(row);
    }
    list.append(rows);
    if(comparisonHeading){
      comparisonHeading.id='sr-choice-comparison';
      list.append(button(reading.id==='dogyeom'?'나의 재테크 비교':'세 가지 선택 비교','sr-jump sr-choice-shortcut',()=>{
        comparisonHeading.focus({preventScroll:true});
        comparisonHeading.scrollIntoView({block:'start',behavior:'instant'});
      }));
    }
    return list;
  }
  function show(nodes,{preserve=false,menu=null}={}) {
    stopReadingPosition?.();
    clearChapterQuestions?.();
    const scroll=preserve?dialog.scrollTop:0;
    body.replaceChildren(...nodes);
    setContentsMenu(menu);
    if(!dialog.open)dialog.showModal();
    dialog.scrollTo({top:scroll,behavior:'instant'});
    progress.value=dialog.scrollTop/Math.max(1,dialog.scrollHeight-dialog.clientHeight);
  }
  function setStatus(node,message){
    node.textContent=message;
  }

  function loadEditionAssets(){
    if(!editionAssets){
      // A failed dynamic import can be cached by URL for the rest of the tab.
      const retry=editionAttempt?'&attempt='+editionAttempt:'';
      editionAttempt++;
      editionAssets=Promise.allSettled([
        window.TaekilAdvisorTeaserEdition||import('/advisor-teaser-edition.js?v=personal-guidance-v3'+retry),
        window.TaekilReportPreviewStories||import('/report-preview-stories.js?v=reading-calendar'+retry)
      ]).then(()=>{
        if(!window.TaekilAdvisorTeaserEdition||!window.TaekilReportPreviewStories)editionAssets=null;
      });
    }
    return editionAssets;
  }

  function previewJump(link,heading,section=heading){
    link.href='#'+heading.id;
    link.addEventListener('click',event=>{
      event.preventDefault();
      heading.focus({preventScroll:true});
      section.scrollIntoView({block:'start',behavior:'instant'});
    });
    return link;
  }
  function relationReading(month){
    if(!month.relation)return '';
    const {natal,slot,type}=month.relation, guide=window.TaekilReportGuide;
    const birth=guide.readGanZhi(natal), period=guide.readGanZhi(month.pair);
    if(!birth||!period)return '';
    const position={day:'태어난 날',month:'태어난 달',year:'태어난 해',hour:'태어난 시간'}[slot];
    if(type==='같은 지지')return position+'의 아랫글자 '+birth.branch+'('+natal[1]+')가 이달에도 보여요. 그래서 이달의 새 기운 속에 내게 익숙한 성향도 함께 나타나는 때로 읽어요.';
    if(type==='천간합')return position+'의 윗글자 '+birth.stem+'('+natal[0]+')와 이달의 '+period.stem+'('+month.pair[0]+')는 ‘천간합’을 이뤄요. 따로 쓰던 두 힘을 한 가지 선택에 모으기 쉬운 때라는 해석이에요.';
    const pair=position+'의 아랫글자 '+birth.branch+'('+natal[1]+')와 이달의 '+period.branch+'('+month.pair[1]+')';
    return type==='충'?pair+'는 ‘충’으로 만나요. 평소의 반응과 새 조건 사이에서 어느 쪽을 택할지 더 또렷이 느끼는 때로 읽어요.':pair+'는 ‘육합’을 이뤄요. 평소의 방식이 이달의 조건과 맞닿을 때 움직임이 자연스러워지는 결로 읽어요.';
  }
  function previewMonths(data){
    const cards=window.TaekilReportPreviewStories?.build(data.reading,data.context,data.choice,window.Solar,window.LunarUtil);
    const months=cards?.filter(card=>[3,6,8,11].includes(card.month));
    if(!months?.length)return null;
    const section=el('section',null,'sr-edition-months');
    section.append(el('h3','공개 예시 · 계절별로 읽는 네 달'));
    const index=el('nav',null,'sr-preview-month-index');
    index.setAttribute('aria-label','사계절 월별 풀이 차례');
    index.append(el('h4','계절별 공개 예시'),el('p','모두에게 같은 3·6·8·11월을 공개해요. 아래 풀이는 각 달 15일의 기운을 내 사주에 대입해 읽었어요.'));
    const seasons={3:'봄',6:'여름',8:'가을',11:'겨울'};
    for(const month of months){
      const passage=el('section',null,'sr-edition-month');
      const monthPillar=window.TaekilReportGuide.readGanZhi(month.pair);
      const label=monthPillar?seasons[month.month]+' · 2027년 '+month.month+'월 15일 · '+monthPillar.name+'('+month.pair+') 월운':month.label;
      const heading=el('h4',month.title);
      heading.id='sr-preview-month-'+month.month;
      heading.tabIndex=-1;
      passage.append(el('p',label,'sr-edition-label'),heading,el('p',month.paragraphs.at(-1)));
      const relation=relationReading(month);
      const evidence=el('details',null,'sr-evidence');
      evidence.append(el('summary','이달의 사주 근거'),el('p',(monthPillar?.name||month.pair)+' 월운 · 월간 '+month.stemTerm+' · 월지 중심 '+month.branchTerm));
      if(relation)evidence.append(el('p',relation,'sr-month-relation'));
      passage.append(evidence);
      if(month.question){
        const prompt=el('aside',null,'sr-month-concern');
        prompt.append(el('strong',data.reading.stories[data.choice].label),el('p',month.question));
        passage.append(prompt);
      }
      section.append(passage);
      const jump=el('a',null,'sr-preview-month-link');
      const facts=el('span',null,'sr-preview-month-facts');
      facts.append(el('strong',month.month+'월'),el('span',[monthPillar?.name,month.stemTerm].filter(Boolean).join(' · ')));
      jump.append(facts,el('span',month.title,'sr-preview-month-title'));
      index.append(previewJump(jump,heading,passage));
    }
    return {index,section};
  }

  const previewNext={
    dogyeom: [
      ['지금 받는 돈의 출처를 반복 수입과 한 번 들어온 수입으로 나눠 적어 보세요.','수입을 넓힐 달과 번 돈을 남기기 좋은 달은 같을까요?'],
      ['받기로 한 금액과 실제 입금일을 한 줄에 적어 보세요. 비어 있는 날짜부터 확인할 수 있어요.','받을 돈이 생기는 달과 실제로 내 몫이 남는 달을 비교해 보세요.'],
      ['함께 쓰는 돈이라면 총액과 내가 낼 몫을 분리해 적어 보세요.','공동 부담을 먼저 정할 달과 수입 기회를 살필 달은 어떻게 다를까요?']
    ],
    seohwa:[
      ['지난번에 마음이 놓였던 연락을 떠올려 보세요. 자주 연락이 와서였나요, 다음 연락이 언제일지 알아서였나요?','먼저 약속을 제안할 달과 서로의 기대를 맞출 달을 비교해 보세요.'],
      ['다음 대화에서 사과하고 싶은 일과 꼭 설명하고 싶은 일을 한 가지씩 골라 보세요. 둘 다 말해도 괜찮아요.','가까워질 계기가 생기는 때와 속도를 조절할 때는 어떻게 다를까요?'],
      ['‘또 그랬잖아’라는 말이 떠오르면 가장 최근의 일만 남겨 보세요. 그날 바랐던 행동 하나를 덧붙여도 좋아요.','내가 편안해지는 때와 선을 다시 정하고 싶어지는 때를 비교해 보세요.']
    ],
    ijun:[
      ['보내고 싶은 말을 적고, 안부를 전하려는 건지 답을 받고 싶은 건지 구분해 보세요.','대화를 다시 생각해 볼 달과 내 기준을 먼저 정할 달을 비교해 보세요.'],
      ['답을 기다리는 동안에도 지키고 싶은 내 일정을 한 가지 정해 보세요.','지난 인연에서 필요한 변화와 새 관계에 눈을 돌리는 시기를 함께 읽어 보세요.']
    ],
    mujin:[
      ['일이 잘 풀렸던 하루를 떠올려, 어떤 일과 환경 덕분이었는지 따로 적어 보세요.','지금 자리에서 역할을 넓힐 달과 다른 환경을 알아볼 달을 비교해 보세요.'],
      ['지금 자리와 새 자리에서 직접 결정할 수 있는 일을 하나씩 써 보세요.','기회가 눈에 띄는 때와 새 역할의 조건을 다시 확인할 때를 함께 읽어 보세요.'],
      ['최근 만든 결과 중 새 자리에서도 써 볼 수 있는 사례를 하나 골라 보세요.','준비한 경험을 보여줄 달과 배우는 데 시간을 쓸 달을 비교해 보세요.']
    ]
  };
  // Tie the free reading to a chapter that exists in this year's full edition.
  const previewRoutes={
    mujin:[
      {chapter:4,question:'내가 가장 집중했던 날, 어떤 조건이 갖춰져 있었을까요?',benefit:'내 강점이 드러나는 업무 환경을 지금 팀과 옮길 팀에 각각 대입해 봐요.'},
      {chapter:5,question:'더 큰 역할을 제안받으면 언제, 무엇부터 확인할까요?',benefit:'이직이나 승진을 살펴볼 시기와 그때 새로 맡을 역할의 조건을 짚어요.'},
      {chapter:3,question:'언제 내 성과를 꺼내 이야기하면 좋을까요?',benefit:'열두 달의 직업운을 따라 그동안 한 일을 정리할 때와 먼저 제안할 때를 살펴봐요.'}
    ],
    ijun:[
      {chapter:5,question:'다시 대화를 생각할 때, 내 쪽에서 달라진 건 뭘까요?',benefit:'올해 관계를 돌아볼 세 시기를 읽고, 마음이 앞설 때 지키고 싶은 기준을 살펴봐요.'},
      {chapter:4,question:'지난 인연을 떠올리는 때와 새 만남에 마음이 가는 때는 어떻게 다를까요?',benefit:'지난 관계에서 여전히 소중한 것과 앞으로의 관계에서 바라는 것을 나란히 짚어요.'}
    ],
    dogyeom:[
      {chapter:4,question:'다음 제안을 눈여겨볼 달은 언제일까요?',benefit:'열두 달 중 수입 기회가 두드러지는 세 달을 골라, 내 강점을 어디에 쓸지 살펴봐요.'},
      {chapter:3,question:'수입 기회와 지출 부담이 같은 달에 겹칠까요?',benefit:'열두 달의 기회와 지출 신호를 나란히 놓고, 일을 맡기 전에 살펴볼 조건을 읽어요.'},
      {chapter:5,question:'함께 쓰는 돈, 언제 더 꼼꼼히 챙길까요?',benefit:'지출을 점검할 세 달과 그때 놓치기 쉬운 비용을 살펴봐요.'}
    ],
    seohwa:[
      {chapter:4,question:'답장이 늦어도 마음이 놓이는 사람에게는 어떤 공통점이 있을까요?',benefit:'내가 편안함을 느끼는 상대의 특징과 애정을 주고받는 방식을 살펴봐요.'},
      {chapter:5,question:'먼저 다가갈 때와 잠시 쉬어 갈 때를 어떻게 구분할까요?',benefit:'관계를 한 걸음 진전시킬 시기와 서로의 속도를 살펴야 할 시기를 비교해요.'},
      {chapter:3,question:'쌓아 둔 마음을 꺼내기 전에, 어느 달에 특히 신경 쓰면 좋을까요?',benefit:'1월부터 12월까지 가까운 사이에서 달마다 살펴볼 점을 짚어요.'}
    ]
  };
  function personalMonthSection(data){
    const pick=window.TaekilReportPreviewStories?.personalMonth?.(data.reading,data.context,data.choice,
      window.Solar,window.LunarUtil,profileBirthDay(data.profile),data.profile,window.TaekilRelationshipPeriods);
    if(!pick)return null;
    const section=el('section',null,'sr-personal-month');
    const title=el('h4',pick.month+'월 · '+pick.label);
    title.tabIndex=-1;title.id='sr-personal-month';
    const basis=el('details',null,'sr-evidence');
    const pair=window.TaekilReportGuide.readGanZhi(pick.pair);
    basis.append(el('summary','이달을 고른 기준'),el('p',pick.reason),el('p',pick.method),
      el('p',pair.name+'('+pick.pair+') 월운 · '+pick.fact));
    section.append(el('p','내 사주에서 눈여겨볼 달 · 2027년','sr-edition-label'),title);
    // The calendar is an index of the calculated selection, not a score.
    const calendar=el('div',null,'sr-year-strip');
    calendar.setAttribute('aria-hidden','true');
    for(let month=1;month<=12;month++){
      const mark=el('span',String(month));
      if(month===pick.month)mark.className='sr-year-focus';
      else if(pick.signalMonths?.includes(month))mark.className='sr-year-match';
      calendar.append(mark);
    }
    section.append(calendar);
    if(pick.matchedMonths){
      const count=el('p',null,'sr-preview-signal-count');
      count.append(el('strong','12개월 중 '+pick.matchedMonths+'개월'),el('span',pick.signalMonths?.length?pick.signalMonths.map(m=>m+'월').join(' · ')+'에 '+pick.label+'의 단서가 보여요.':pick.label+'의 단서가 보인 달'));
      section.append(count);
    }
    section.append(el('p',pick.meaning),basis);
    if(pick.tie)basis.append(el('p',pick.tie));
    const notes=previewNext[data.reading.id];
    if(notes){
      const [action,question]=notes[data.choice]||notes[0];
      const next=el('dl',null,'sr-preview-next');
      next.append(el('dt','지금 해볼 일'),el('dd',action));
      if(!previewRoutes[data.reading.id]?.[data.choice])next.append(el('dt','전체 리포트에서 이어 읽기'),el('dd',question));
      section.append(next);
    }
    return {section,month:pick.month,label:pick.label,link:previewJump(el('a',pick.month+'월 · '+pick.label+' 살펴보기'),title,section)};
  }
  function previewEdition(host,opening,data,coverNav){
    const edition=window.TaekilAdvisorTeaserEdition?.build(data.reading.topic,{...data.context,choice:data.choice});
    if(edition){
      if(edition.focus)opening.prepend(el('p',edition.focus,'sr-preview-focus'));
      const lead=el('header',null,'sr-edition-lead');
      lead.append(el('p',data.reading.label+' 읽을거리','sr-edition-label'),el('h3',edition.headline),el('p',edition.lead));
      host.append(lead);
      const index=el('nav',null,'sr-editorial-index');
      index.setAttribute('aria-label','이 글의 차례');
      index.append(el('h4','이 글의 차례'));
      const links=el('ul');
      index.append(links);
      host.append(index);
      for(const [i,chapter] of edition.chapters.entries()){
        const example=chapter.label==='가상 사례';
        const passage=el(example?'aside':'section',null,example?'sr-edition-passage sr-edition-example':'sr-edition-passage');
        const heading=el('h4',chapter.title);
        heading.id='sr-preview-essay-'+(i+1);heading.tabIndex=-1;
        passage.append(el('p',chapter.label,'sr-edition-label'),heading);
        for(const paragraph of chapter.paragraphs)passage.append(el('p',paragraph));
        host.append(passage);
        const item=el('li');
        item.append(previewJump(el('a',example?chapter.label+' · '+chapter.title:chapter.title),heading,passage));
        links.append(item);
        if(i===2){
          const photo=el('img',null,'sr-edition-plate');
          photo.src='/assets/report-editorial-'+data.reading.id+'.webp';
          photo.alt='';photo.loading='lazy';photo.decoding='async';photo.width=960;photo.height=640;
          photo.addEventListener('error',()=>photo.remove(),{once:true});
          host.append(photo);
        }
      }
      if(edition.closing)host.append(el('p',edition.closing,'sr-edition-closing'));
    }
    const months=previewMonths(data);
    if(months){
      opening.after(months.index);
      host.append(months.section);
    }
    const personal=personalMonthSection(data);
    if(personal){
      opening.before(personal.section);
      coverNav.prepend(personal.link);
      const heading=opening.closest('.sr-pages')?.querySelector('.sr-recommended-next .sr-edition-label');
      if(heading)heading.prepend(personal.month+'월 풀이 · ');
    }
    host.hidden=!host.childElementCount;
    return personal;
  }

  // Connect the selected concern to the same month that was actually printed.
  // These questions are reading prompts, never predictions about a second month.
  function nextChapterCue(id,choice,pick){
    if(!Number.isInteger(pick?.month)||pick.month<1||pick.month>12||!pick.label)return '';
    const cues={
      seohwa:['답장 속도 말고도 어떤 행동에서 마음이 놓이는지 살펴보세요.','먼저 다가가고 싶을 때, 상대의 속도까지 살피려면 어떤 신호를 봐야 할까요?','서운함이 쌓이기 전에 말할 때와 한 번 더 듣는 편이 나을 때를 비교해 보세요.'],
      dogyeom:['수입을 더 늘리고 싶다면, 다음 제안을 받을 때 어떤 강점을 내세울지 살펴보세요.','받을 돈과 먼저 나갈 비용을 월별로 비교해 보세요. 어느 쪽이 먼저 움직일까요?','함께 내는 돈이라면 어디까지가 내 몫일까요? 비용을 다시 확인할 시기를 짚어 보세요.'],
      mujin:['집중이 잘됐던 날을 떠올리며 내 강점을 살려 준 업무 환경을 찾아보세요.','이직 제안이 온다면, 업무 범위와 결정권 중 어떤 조건부터 물어볼까요?','성과를 보여 줄 때와 실력을 더 쌓을 때를 달마다 비교해 보세요.'],
      ijun:['다시 대화를 바란다면, 내 마음이 급할 때 한발 물러설 기준부터 확인해 보세요.','지난 인연에서 놓기 어려운 것과 앞으로 꼭 지키고 싶은 관계의 조건을 나눠 보세요.']
    }[id];
    const cue=cues?.[choice];
    return cue?pick.month+'월에 짚은 ‘'+pick.label+'’에서 이어가요. '+cue:'';
  }

  // Read the first chapter's existing evidence. Never infer a missing pillar or concern.
  function readingAdvice(id,first,choice){
    const basis=Array.isArray(first?.basis)?first.basis[0]:first?.basis;
    if(!basis?.term||!Number.isInteger(choice))return null;
    const topics={
      seohwa:{
        concerns:['답장이 늦어 마음이 쓰인다면','다툰 뒤 첫마디가 어렵다면','묵혀 둔 서운함을 꺼낸다면'],
        peer:['먼저 내가 원하는 답부터 정해 보세요.','“오늘은 내 얘기만 들어 줄래?” 하고 대화의 목적부터 알려 주세요. 조언이 필요할 때는 따로 부탁해도 돼요.'],
        expression:['말을 더 다듬다 정작 하고 싶은 말을 빼놓기 쉬워요.','다 적고 나서 마지막 줄을 맨 앞으로 옮겨 보세요. “사실은 나도 네가 보고 싶었어”처럼 가장 늦게 적은 말이 본심에 가까울 때가 있어요.'],
        practical:['상대가 알아차릴 수 있는 작은 부탁 하나가 잘 맞아요.','“다음에는 약속이 바뀌면 출발 전에 알려 줄래?”처럼 둘 다 지켰는지 알 수 있는 부탁을 해 보세요.'],
        trust:['두 사람이 같은 뜻으로 쓰는 말부터 확인하세요.','“나중에 얘기하자”가 오늘 저녁인지 주말인지 서로 다르게 듣기 쉬워요. 둘 다 편한 때를 정하면 기다리는 쪽도 덜 지쳐요.'],
        support:['혼자 짐작한 이유가 마음에 걸리는지 살펴보세요.','“내가 이렇게 이해했는데 맞아?”라고 한 번 물어보세요. 대답을 듣기 전에 상대의 이유까지 대신 설명하면 오해를 풀 틈이 줄어요.']
      },
      dogyeom:{
        concerns:['수입을 더 늘리고 싶다면','정산이 자꾸 늦어진다면','여럿이 돈을 보탠다면'],
        peer:['누가 금액을 바꿀 수 있는지부터 짚으세요.','“처음 정한 금액을 넘기기 전에 서로 확인할까요?” 이 말을 미리 해 두면 나중에 차액을 혼자 떠안을 일이 줄어요.'],
        expression:['말로만 정한 일의 끝을 눈에 보이게 남겨 두세요.','가령 결과물을 건네는 일이라면 시안 한 장과 완성본 한 장은 들인 시간이 다르죠. 어느 단계에서 얼마를 주고받는지 써 두세요.'],
        practical:['통장에 실제로 남는 액수부터 보세요.','지난번과 같은 금액이라도 내가 먼저 낼 돈이 늘면 사정이 달라져요. 다음 입금 전까지 내 통장에서 빠질 돈을 먼저 빼 보세요.'],
        trust:['돈을 주고받는 기준이 한쪽에만 유리한지 보세요.','“확인이 끝나면”이라는 말에는 기한이 없어요. 누가 언제까지 확인할지 한 줄만 더 남겨도 돈 얘기를 두 번 꺼낼 일이 줄어요.'],
        support:['지난번에 시간과 돈이 가장 많이 든 대목부터 펼쳐 보세요.','지난 내역에서 예상 밖으로 두 번 낸 비용에 표시하세요. 다음에도 생길 비용이라면 처음 금액을 정할 때부터 포함하는 편이 나아요.']
      },
      mujin:{
        concerns:['새 일터가 나와 맞을지 보려면','책임이 커지는 자리를 제안받았다면','내 실력을 제대로 평가받고 싶다면'],
        peer:['혼자 결정해도 되는 일의 범위를 확인하세요.','“일정이 겹치면 우선순위는 누가 바꾸나요?” 이 답을 들으면 내 판단을 어디까지 믿고 맡기는 자리인지 보여요.'],
        expression:['내가 만든 결과를 누가 직접 보는지 물어보세요.','지난 일 한 건을 골라 내가 손대기 전과 뒤를 나란히 보여 주세요. 과정이 긴 일일수록 달라진 점 한 가지가 기억에 남아요.'],
        practical:['평범한 하루에 어떤 일을 가장 오래 하는지 보세요.','“지난주에 이 일을 맡은 분은 어디에 시간을 가장 많이 쓰셨나요?” 답에 나온 일이 내가 더 잘하고 싶은 일인지 따져 보세요.'],
        trust:['일이 잘됐다는 판단을 누가 내리는지부터 물으세요.','“첫 석 달 뒤 무엇을 해내면 잘한 건가요?” 일을 맡기는 사람과 평가하는 사람의 답이 다르면 시작 전에 맞춰 두세요.'],
        support:['막혔을 때 누구에게 배울 수 있는지가 중요해요.','처음 맡은 일을 누가 언제 봐 주는지 물어보세요. 실제로 고쳐 본 사례까지 들을 수 있다면 혼자 헤맬 시간을 가늠하기 쉬워요.']
      },
      ijun:{
        concerns:['연락하고 싶은 마음이 커졌다면','조금 더 기다리기로 했다면'],
        peer:['내 일상을 어디까지 미루고 있는지 먼저 보세요.','답을 기다리느라 비워 둔 날이 있다면 내 약속을 잡으세요. 상대가 연락을 원치 않는다고 했다면 그 뜻을 지켜 주세요.'],
        expression:['보내고 싶은 말과 듣고 싶은 답을 따로 써 보세요.','사과를 쓰고도 마음속으로는 재회를 약속받고 싶다면 일단 글을 접어 두세요. 상대가 답하지 않아도 그 사과가 유효한지 살펴보세요.'],
        practical:['그 사람과 함께한 일상 중 무엇이 가장 그리운지 짚어 보세요.','자주 걷던 길을 떠올려 보세요. 그 길에서 즐거웠던 일과 돌아와서 되풀이한 다툼까지 함께 놓고 봐야 다시 만날 조건이 보여요.'],
        trust:['지난 약속 중 끝내 지키기 어려웠던 것부터 돌아보세요.','예전에 자주 어긋난 약속 하나를 고르세요. 지금도 지키기 어렵다면 다시 만나겠다는 다짐만으로 풀리기 힘든 문제예요.'],
        support:['헤어진 이유 중 내가 혼자 결론 내린 부분을 살펴보세요.','마지막 대화에서 직접 들은 말만 적어 보세요. 빈칸을 상대의 그리움으로 채우면 기다릴 이유가 자꾸 늘어나요.']
      }
    };
    const topic=topics[id],lead=topic?.concerns?.[choice],pair=topic?.[basis.family];
    if(!lead||!Array.isArray(pair)||pair.length!==2||basis.family==='concerns')return null;
    return {lead:lead+' '+pair[0],practice:pair[1]};
  }

  function previewFirst(data){
    const {first,reading}=data;
    const {readGanZhi}=window.TaekilReportGuide;
    if(reading.id==='dogyeom'){
      // Only the locally calculated, plain-character source is formatted here.
      const pronounce=text=>text.replace(/[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]?|[子丑寅卯辰巳午未申酉戌亥]/gu,value=>{
        const name=readGanZhi(value)?.name||CHEONGAN[CHEONGAN_HANJA.indexOf(value)]||JIJI[JIJI_HANJA.indexOf(value)];
        return name?name+'('+value+')':value;
      });
      return {...first,sections:first.sections.map(part=>({...part,title:pronounce(part.title),text:pronounce(part.text)}))};
    }
    // Keep the same application of the selected concern in both editions.
    return first;
  }

  const offerSubjects={
    seohwa:['맞는 인연','관계의 속도','대화의 시기'],
    dogyeom:['수입 기회','내게 남는 돈','함께 쓰는 돈'],
    ijun:['연락의 시기','인연의 방향'],
    mujin:['내 일의 강점','이직의 조건','성과의 시기']
  };
  // Keep just the most recent offer in this document. The home link alone
  // carries no birth data and can never initiate payment or grant access.
  let recentPreview=null;
  function rememberOffer(data){
    if(!data.owner.owner||!accountStore.current(data.owner))return;
    recentPreview={data,at:Date.now()};
    window.TaekilReportJourney?.remember(data.reading.id);
  }
  function resumeOffer(id){
    const data=recentPreview?.data;
    if(!data||data.reading.id!==id||!accountStore.current(data.owner)||dialog.open||
      !data.host.closest('.view')?.classList.contains('visible'))return false;
    const age=Date.now()-recentPreview.at;
    if(age<0||age>=86400000){recentPreview=null;return false;}
    active=data;
    drawPreview(data);
    const methods=body.querySelector('.sr-access-methods');
    methods.focus({preventScroll:true});
    methods.scrollIntoView({block:'center',behavior:'instant'});
    return true;
  }
  function drawPreview(data) {
    const {first,context,choice,reading}=data;
    displayTitle(reading);
    const layout=el('div',null,'sr-wealth-preview sr-reader'), contents=el('div',null,'sr-pages'), gate=el('section',null,'sr-gate');
    const status=el('p',null,'sr-status');
    status.setAttribute('role','status');
    const adminPreview=client.canPreviewAsAdmin();
    const subject=offerSubjects[reading.id]?.[choice]||reading.label;
    const payLabel=(accountStore.owner()?subject+' · ':'로그인 후 ')+won.format(reading.PRICE)+'원 결제하기';
    const pay=button(adminPreview?client.adminLabel:payLabel,'sr-primary',
      ()=>adminPreview?openAsAdmin(data,status,pay):buy(data,status));
    if(!adminPreview)pay.dataset.checkoutAction='';
    const paused=el('p','현재 전체 리포트 구매를 잠시 중단했어요.','sr-payment-note');
    paused.dataset.checkoutPaused='';
    const paymentNote=el('p',null,'sr-payment-note report-offer-price');
    paymentNote.dataset.checkoutAction='';
    paymentNote.append(el('strong',won.format(reading.PRICE)+'원'),el('span',client.retentionNotice+' · 자동 갱신 없음'));
    const benefits=el('ul',null,'sr-benefits');
    const route=previewRoutes[reading.id]?.[choice];
    const chapterTitles=topicContent?.topics[reading.id]?.chapters||reading.chapters;
    const recommended=route&&chapterTitles?.[route.chapter-2];
    const topicBenefit={
      seohwa:['관계를 움직일 때','새 인연을 만나기 좋은 때와 가까운 사이에서 마음을 표현할 때를 내 월운으로 살펴봐요.'],
      dogyeom:['돈이 들어올 달과 지출을 점검할 달','내 12개월 안에서 기회 점수와 지출 점검 점수를 따로 비교하고, 둘이 겹치는 달에는 어떤 조건을 살펴볼지 읽어요.'],
      ijun:['연락과 기다림의 시기','먼저 말을 걸 때와 기다릴 때를 비교하고, 다시 만났을 때 되풀이하기 쉬운 대화를 짚어요.'],
      mujin:['남을 때와 옮길 때','지금 자리에서 살릴 강점과 이직을 검토할 달을 함께 보고, 새 역할에서 확인할 조건을 짚어요.']
    };
    const followUp={
      seohwa:'“서운하다고 말하면 다툴까 봐 망설여져요. 어떻게 꺼낼까요?”',
      dogyeom:'“일이 늘어도 남는 돈이 적어요. 어떤 조건부터 바꿀까요?”',
      ijun:'“그리움 때문에 같은 문제를 넘기고 있진 않을까요?”',
      mujin:'“역할은 커지는데 결정권은 그대로예요. 무엇을 먼저 물어볼까요?”'
    }[reading.id];
    const overview={
      mujin:'올해의 직업운 총평부터 향후 10년의 직업운',
      dogyeom:'올해 총평부터 앞으로 10년의 재물 흐름',
      seohwa:'올해 총평부터 앞으로 10년의 인연운',
      ijun:'올해의 인연운 총평부터 향후 10년의 관계 흐름'
    }[reading.id];
    for(const [title,description] of [
      recommended?[route.chapter+'장 · '+recommended,route.benefit]:topicBenefit[reading.id],
      ['개인 풀이 총 6장',overview?overview+'까지 읽고, 고른 고민에 맞춰 다음에 해 볼 말과 판단 기준을 확인해요.':'무료 첫 장과 함께 사주표 읽기 안내 2장까지 내 기록에서 다시 읽을 수 있어요.'],
      [withName(reading)+' 채팅 상담 3회','질문 예시 · '+followUp]
    ]){
      const benefit=el('li');
      benefit.append(el('strong',title),el('span',description));
      benefits.append(benefit);
    }
    const length=el('p',null,'report-offer-length');
    length.append(el('strong','A4 기준 약 '+(reading.id==='dogyeom'?35:30)+'쪽'),
      ' · 표지와 목차 포함, 개인 풀이에 따라 달라요.');
    const bridge=el('p',reading.stories[choice]?.label||reading.title,'sr-offer-interest');
    const freeLine=first.highlight||first.title;
    gate.append(window.TaekilPaidPageSample.turn(reading.topic,''),bridge);
    if(freeLine)gate.append(el('blockquote',freeLine,'sr-offer-echo'));
    gate.append(el('h3',subject+'부터 이어 읽기'),length,benefits);
    if(!adminPreview)gate.append(window.TaekilPurchaseFolios(reading.id));
    const methods=el('section',null,'sr-access-methods');
    methods.tabIndex=-1;
    const methodTitle=adminPreview?'관리자 열람':'결제 또는 쿠폰 사용';
    methods.setAttribute('aria-label',methodTitle);
    methods.append(el('h4',methodTitle));
    if(!adminPreview){
      if(!accountStore.owner()){
        const benefit=window.TaekilReportJourney?.benefit(reading.id);
        if(benefit)methods.append(benefit);
      }
      methods.append(paymentNote);
    }
    methods.append(pay,status);
    gate.append(methods);
    if(!adminPreview)methods.append(paused,checkout.statusNote());
    if(!adminPreview&&!accountStore.owner()){
      methods.querySelector('h4').after(el('p','로그인해도 첫 장은 그대로예요. 결제창에서 금액을 확인한 뒤 승인해 주세요.','sr-account-hint'));
    }
    if(!adminPreview && accountStore.owner()){
      methods.append(window.TaekilReportCouponUse.control('taekilso_'+reading.id+'_story_report',async(passId,owner)=>{
        const samePreview=()=>active===data&&accountStore.current(owner)&&data.host.closest('.view')?.classList.contains('visible');
        if(!samePreview()||!dialog.open)return;
        dialog.close();
        let agreed=false;
        try { agreed=await window.TaekilPrivacy.confirmAI(data.host); }
        finally { if(samePreview()&&!dialog.open)dialog.showModal(); }
        if(!samePreview())return;
        if(!agreed){
          window.TaekilReportJourney?.event(reading.id,'consent');
          throw Error('AI 풀이 이용에 동의하면 리포트를 열 수 있어요. 쿠폰은 내 계정에 보관돼요.');
        }
        const result=await request(reading,{operation:'coupon-open',passId,switchToPass:true,comparison:{profile:data.profile,choice:data.choice}},owner);
        if(!samePreview()||!dialog.open)return;
        if(!result.id||!['paid','generating','ready'].includes(result.state))throw Error('쿠폰으로 리포트를 열지 못했어요. 내 기록을 확인해 주세요.');
        if(accountStore.getItem(pendingKey(reading))===result.id)accountStore.removeItem(pendingKey(reading));
        await renderPurchased({...result,couponAccess:true},data.host,owner,true,reading);
      }));
    }else if(!adminPreview){
      methods.append(button('로그인하고 리포트 쿠폰 사용','sr-secondary',()=>signInForReport(data,'coupon')));
    }
    const cover=header(reading,choice,context.day,context.known,undefined,data.profile);
    const chapter=paper(previewFirst(data),0,reading);
    const coverNav=cover.querySelector('.sr-free-questions');
    const firstHeading=chapter.querySelector('h3');
    firstHeading.id='sr-free-opening-heading';
    coverNav.append(previewJump(el('a',freeReadingQuestions[reading.id]),firstHeading));
    const opening=el('div',null,'sr-preview-opening');
    const film=window.TaekilReportArt(reading.id,true);
    film.dataset.playOnce='';
    film.dataset.filmSrc='/assets/reading-'+reading.id+'.mp4?v=reading-first';
    opening.append(film);
    const firstPassage=chapter.querySelector('h4 + :is(p,blockquote), h3 ~ p:not([class])');
    (firstPassage||chapter.querySelector('.sr-highlight')||firstHeading).after(opening);
    const advice=readingAdvice(reading.id,first,choice);
    if(advice)opening.before(el('p',advice.lead));
    const panel=window.TaekilPaidPageSample?.advisorPanel?.(reading.id,choice);
    if(panel){
      opening.before(panel);
      const follow=window.TaekilSerialPreview?.(reading.topic,choice);
      if(follow)panel.after(follow);
    }
    const initialGuide=introGuide(reading,context,first);
    const chart=initialGuide.firstElementChild;
    const guide=el('details',null,'sr-evidence sr-wealth-origin');
    guide.append(el('summary','내 사주표를 풀이에 쓰는 법'),initialGuide.lastElementChild);
    chart.classList.add('sr-preview-chart');chart.append(guide);
    const edition=el('div',null,'sr-edition');edition.hidden=true;
    const sample=window.TaekilPaidPageSample?.(reading.id);
    if(sample&&reading.id==='dogyeom'){
      const scale=el('p','100점 척도로 비교한 가상 인물의 월별 흐름이에요.','sr-sample-scale');
      sample.querySelector('.paid-page-rows').before(scale);
    }
    const tocTopic=topicContent?.topics[reading.id];
    const menu=toc(tocTopic?{...reading,chapters:tocTopic.chapters}:reading,first,true);
    const note=chapter.querySelector('.serial-afterword');
    if(note){
      const toMenu=button('전체 리포트 목차 보기','serial-next',()=>{
        menu.tabIndex=-1;
        menu.focus({preventScroll:true});
        menu.scrollIntoView({block:'start',behavior:'instant'});
      });
      note.append(toMenu);
    }
    function showMethods(){
      methods.focus({preventScroll:true});
      methods.scrollIntoView({block:'center',behavior:'instant'});
    }
    if(recommended&&!adminPreview){
      const next=el('aside',null,'sr-recommended-next sr-'+reading.topic+'-next');
      next.append(el('p','이어서 읽을 제'+route.chapter+'장','sr-edition-label'),
        el('h4',route.question),el('p',route.benefit),
        button('전체 6장과 상담 3회 · '+won.format(reading.PRICE)+'원 보기','sr-secondary',showMethods));
      chapter.append(next);
    }
    contents.append(chapter,chart,edition);
    if(sample)contents.append(sample);
    contents.append(menu,gate);
    const quick=el('div',null,'sr-wealth-quick');
    const jump=button(adminPreview?'관리자 열람으로 이동':subject+' 보기 · '+won.format(reading.PRICE)+'원','sr-primary',showMethods);
    if(!adminPreview){
      const coupons=window.TaekilReportCoupons;
      coupons.previewPrice(paymentNote.firstElementChild,reading.PRICE);
      coupons.previewPrice(pay,reading.PRICE,subject+' · {price} 결제하기');
      coupons.previewPrice(jump,reading.PRICE,subject+' 보기 · 쿠폰가 {price}');
      const next=chapter.querySelector('.sr-recommended-next button');
      if(next)coupons.previewPrice(next,reading.PRICE,'전체 6장과 상담 3회 · {price}');
    }
    quick.append(jump);
    layout.append(contents);
    show([cover,layout,quick],{menu});
    if(!adminPreview){
      window.TaekilReportJourney?.watch(reading.id,'end',bridge);
      window.TaekilReportJourney?.watch(reading.id,'price',paymentNote.firstElementChild);
    }
    void loadEditionAssets().then(()=>{
      if(active!==data||!dialog.open||!edition.isConnected)return;
      // A restored checkout can be visible before the pages above it finish loading.
      // Preserve its position only while the reader is still looking at it.
      const before=methods.getBoundingClientRect();
      const anchored=before.bottom>0&&before.top<dialog.clientHeight;
      const personal=previewEdition(edition,opening,data,coverNav);
      const cue=recommended&&nextChapterCue(reading.id,choice,personal);
      if(cue)benefits.querySelector('li:first-child span').textContent=cue;
      if(personal)bridge.textContent='첫 장에서 짚은 '+personal.month+'월 · '+personal.label;
      if(anchored)dialog.scrollTop+=methods.getBoundingClientRect().top-before.top;
    }).catch(()=>{edition.hidden=true;});
    if(typeof IntersectionObserver==='function'){
      checkoutVisibility=new IntersectionObserver(([entry])=>{
        if(body.contains(quick))quick.hidden=entry.isIntersecting;
      },{root:dialog,rootMargin:'0px 0px -70px'});
      checkoutVisibility.observe(methods);
    }
    // A background tab can finish the timer before the visitor sees the result.
    const recordVisiblePage=()=>{
      if(document.hidden||data.firstPageSeen||active!==data||!dialog.open||!body.contains(cover))return;
      data.firstPageSeen=true;
      window.TaekilCampaign?.activity('firstPage_'+reading.topic);
    };
    requestAnimationFrame(recordVisiblePage);
    if(document.hidden)document.addEventListener('visibilitychange',recordVisiblePage,{once:true});
  }

  function openPreview({profile,choice,auth,topic='love',resumeCheckout=false}) {
    const reading=catalog.forTopic(topic);
    if(!reading)return;
    const day=profileBirthDay(profile);
    if(!day)return;
    const today=new Date(Date.now()+9*3600000);
    const cutoff=new Date(Date.UTC(today.getUTCFullYear()-14,today.getUTCMonth(),today.getUTCDate()));
    if(day>cutoff.toISOString().slice(0,10))throw Error('만 14세 미만의 출생 정보는 사용할 수 없어요.');
    const context=reading.timeSlots(day,profile.hourValue,window.Solar,window.LunarUtil);
    const isTopic=topicContent?.topics[reading.id];
    const data={reading,profile,choice,auth,context,first:isTopic?topicContent.first(reading,context,choice):reading.first(context,choice),host:by('aiChatSetup'),owner:accountStore.snapshot()};
    active=data;
    if(resumeCheckout&&data.owner.owner){
      data.firstPageSeen=true;
      drawPreview(data);
      focusCheckoutAfterLogin(resumeCheckout);
      if(resumeCheckout!=='coupon'&&!client.canPreviewAsAdmin()){
        window.TaekilReportJourney?.event(reading.id,'login');
        rememberOffer(data);
      }
      return;
    }
    window.TaekilCampaign?.activity('preview_'+reading.topic);
    preparePreview(data);
  }
  function finishPreview(data){
    if(active!==data||!data.previewPending)return;
    if(!dialog.open||!data.host.closest('.view')?.classList.contains('visible')||!accountStore.current(data.owner)){
      close();
      return;
    }
    clearGenerationTimers();
    pauseWritingFilm();
    data.previewPending=false;
    drawPreview(data);
    body.querySelector('.sr-cover h2').focus({preventScroll:true});
  }
  function preparePreview(data){
    clearGenerationTimers();
    void loadEditionAssets();
    data.previewPending=true;
    displayTitle(data.reading);
    const panel=el('section',null,'sr-generation sr-preview-generation');
    const copy=el('div',null,'sr-generation-copy');
    const title=el('h2','무료 첫 장을 준비하고 있어요');
    title.tabIndex=-1;
    const bar=el('progress');
    bar.max=previewWaitMs;
    bar.value=0;
    bar.className='sr-preview-progress';
    bar.setAttribute('aria-label','무료 미리보기 준비 진행률');
    copy.append(title,el('p','입력한 출생 정보에 맞춰 사주표와 첫 풀이를 준비해요.','sr-status'),bar);
    panel.append(prepareWritingVisual(data.reading),copy);
    show([panel]);
    title.focus({preventScroll:true});
    writingFilm.hidden=false;
    const start=performance.now();
    progressTimer=setInterval(()=>{
      if(active!==data||!dialog.open||!data.host.closest('.view')?.classList.contains('visible')){
        if(active===data)close();
        return;
      }
      bar.value=Math.min(previewWaitMs,performance.now()-start);
    },150);
    previewTimer=setTimeout(()=>finishPreview(data),previewWaitMs);
  }
  async function openAsAdmin(data,status,trigger) {
    if(trigger.disabled)return;
    const owner=accountStore.snapshot();
    const current=()=>active===data&&accountStore.current(owner)&&dialog.open;
    trigger.disabled=true;
    setStatus(status,'관리자 계정과 저장된 리포트를 확인하고 있어요.');
    try{
      const result=await request(data.reading,{operation:'admin-open',
        comparison:{profile:data.profile,choice:data.choice}},owner);
      if(!current())return;
      if(!result.adminPreview||!['paid','generating','ready'].includes(result.state))throw Error('관리자 리포트를 열지 못했어요.');
      await renderPurchased(result,data.host,owner,true,data.reading);
    }catch(error){if(current())setStatus(status,error.message);}
    finally{trigger.disabled=false;}
  }
  function signInForReport(data,method='1'){
    try {sessionStorage.setItem(restoreKey,method);} catch {}
    waitingLogin=method;dialog.close();
    const label=({seohwa:'연애운',dogyeom:'재물운',mujin:'직업·이직운',ijun:'재회운'})[data.reading.id];
    if(!data.auth(method==='coupon'?'redeem':'payment',label)){
      waitingLogin=false;
      try{sessionStorage.removeItem(restoreKey);}catch{}
      restoreGuestCheckout();showToast('출생 정보 임시 저장을 확인해 주세요.');
    }
  }
  function restoreGuestCheckout(){
    if(dialog.open||!active||active.owner.owner||!accountStore.current(active.owner)||!active.host.closest('.view')?.classList.contains('visible'))return;
    const methods=body.querySelector('.sr-access-methods');
    if(!methods)return;
    dialog.showModal();
    methods.focus({preventScroll:true});
    methods.scrollIntoView({block:'center',behavior:'instant'});
  }
  async function buy(data,status) {
    const {reading}=data;
    if(!checkout.requireOpen())return;
    window.TaekilCampaign?.activity('buy_'+reading.topic);
    const owner=accountStore.snapshot();
    if(!owner.owner){signInForReport(data);return;}
    await checkout.run(async()=>{
      const sameUser=()=>active===data&&accountStore.current(owner)&&data.host.closest('.view')?.classList.contains('visible');
      const current=()=>sameUser()&&dialog.open;
      if(!current())return false;
      rememberOffer(data);
      const prepare=async params=>{
        try{return await request(reading,{operation:'prepare',comparison:{profile:data.profile,choice:data.choice},allowResume:true,...params},owner);}
        catch(error){
          if(current())window.TaekilReportJourney?.event(reading.id,'error');
          throw error;
        }
      };
      let closedForConsent=false;
      try {
        setStatus(status,'저장된 리포트와 결제 상태를 확인하고 있어요.');
        const result=await prepare();
        if(!current()) return false;
        if(result.id && ['paid','generating','ready'].includes(result.state)){
          await renderPurchased(result,data.host,owner,false,reading);return false;
        }
        if(result.state==='paused'){setStatus(status,'신규 결제를 잠시 중단했어요.');return false;}
        dialog.close();
        closedForConsent=true;
        const agreed=await window.TaekilPrivacy.confirmAI(data.host);
        if(!sameUser())return false;
        dialog.showModal();
        closedForConsent=false;
        if(!agreed){
          window.TaekilReportJourney?.event(reading.id,'consent');
          setStatus(status,'결제 전이에요. AI 풀이 안내를 확인한 뒤 같은 버튼으로 이어갈 수 있어요.');
          status.tabIndex=-1;status.focus({preventScroll:true});
          status.scrollIntoView({block:'center',behavior:'instant'});
          return false;
        }
        setStatus(status,'페이앱 결제창에 연결하고 있어요.');
        if(!await checkout.loadSdk()){
          if(current()){
            window.TaekilCampaign?.activity('openError_'+reading.topic);
            setStatus(status,'결제창에 연결하지 못했어요. 잠시 후 다시 눌러 주세요.');
          }
          return false;
        }
        if(!current())return false;
        const order=await client.withDiscount(reading.PRICE,benefit=>prepare({checkout:true,expectedPrice:reading.PRICE,...benefit}),current,reading.title);
        if(!order){if(current())setStatus(status,'할인 쿠폰은 사용하지 않았어요.');return false;}
        if(!current())return false;
        if(order.id && ['paid','generating','ready'].includes(order.state)){await renderPurchased(order,data.host,owner,false,reading);return false;}
        if(order.state==='resume')return client.showResume(status,order,pendingKey(reading),reading.PRICE,reading.topic);
        if(order.state==='pending'){
          accountStore.setItem(pendingKey(reading),order.id);
          // Keep the exact preview and its coupon control available even if
          // PayApp has not yet supplied a resumable link.
          setStatus(status,client.pendingMessage(order));
          status.append(el('br'),button('결제 상태 다시 확인','sr-secondary',()=>checkout.run(async()=>{
            if(!current()||accountStore.getItem(pendingKey(reading))!==order.id)return false;
            close();
            goTo('seohwa-report');
            history.replaceState(history.state,'',checkoutPath(reading));
            return false;
          })));
          const coupon=body.querySelector('.sr-access-methods .report-coupon-use');
          if(coupon){
            coupon.open=true;
            coupon.scrollIntoView({block:'center',behavior:'instant'});
          }
          return false;
        }
        if(order.state==='paused'){setStatus(status,'신규 결제를 잠시 중단했어요.');return false;}
        const returnPath=checkoutPath(reading,order.orderId);
        const opened=client.pay(order,{price:reading.PRICE,name:reading.NAME,payAppName:reading.paymentName,metricTopic:reading.topic,
          pendingKey:pendingKey(reading),returnPath,memo:reading.title+' 및 후속 상담 3회'});
        if(!opened)setStatus(status,'결제창을 열지 못했어요. 결제 상태를 다시 확인해 주세요.');
        return opened;
      }catch(error){
        if(sameUser()&&closedForConsent)dialog.showModal();
        if(current())setStatus(status,error.message);
        return false;
      }
    });
  }
  const wealthTimingLabels={income:'수입을 넓혀보기 좋은 구간',margin:'번 돈을 남기기 좋은 구간',risk:'내 몫이 줄기 쉬운 구간'};
  const wealthTerms = {
    비견:'다른 사람과 대등하게 협력하면서도 내 몫은 스스로 정하려는 힘을 뜻해요.',
    겁재:'한정된 몫을 두고 다른 사람과 경쟁하거나, 함께 얻은 것을 나누는 관계를 뜻해요.',
    식신:'익힌 솜씨를 꾸준히 발휘해 수입의 바탕을 만드는 힘을 뜻해요.',
    상관:'새로운 표현이나 아이디어로 이미 가진 재능의 쓰임을 넓히는 힘을 뜻해요.',
    편재:'여러 경로에서 들어오고 나가며 규모가 달라지는 재물을 가리켜요.',
    정재:'일정하게 들어와 차근차근 관리할 수 있는 몫을 가리켜요.',
    편관:'부담이나 예상 밖의 제약을 만났을 때 결단을 내리는 힘을 뜻해요.',
    정관:'돈을 다룰 때에도 약속과 규칙을 지키고 책임을 맡는 성향을 뜻해요.',
    편인:'익숙한 일을 다른 각도에서 살피고 배운 것을 새롭게 응용하는 힘을 뜻해요.',
    정인:'차근차근 쌓은 배움이나 주변의 도움처럼, 내 활동을 뒷받침하는 바탕을 뜻해요.'
  };
  function wealthGlossary(report) {
    const found = new Set();
    const addTerm = term => {
      if (Object.hasOwn(wealthTerms, term)) found.add(term);
    };
    for (const chapter of [report.first, ...report.body]) {
      for (const item of [].concat(chapter.basis || [])) addTerm(item?.term);
    }
    const { rows, ranking } = report.calendar;
    const highlightedMonths = new Set([ranking.opportunity[0], ranking.expense[0]]);
    for (const row of rows) {
      if (!highlightedMonths.has(row.month)) continue;
      addTerm(row.term);
      if (typeof row.basis === 'string') {
        for (const term of row.basis.split('·')) addTerm(term.trim());
      }
    }
    if(!found.size)return null;
    const panel=el('details',null,'sr-evidence sr-wealth-glossary');
    const list=el('dl');
    for(const term of found)list.append(el('dt',term),el('dd',wealthTerms[term]));
    panel.append(el('summary','이 풀이에 나온 사주 용어'),list);
    return panel;
  }

  function wealthJudgment(judgment) {
    const article=el('section',null,'sr-wealth-judgment');
    article.append(el('h4','도겸이 먼저 짚은 재물 흐름'),el('p',judgment.route.title,'sr-wealth-route'),el('p',judgment.route.description));
    const routeBasis=el('details',null,'sr-evidence');
    routeBasis.append(el('summary','재물 흐름을 읽은 근거'),el('p',judgment.route.basis));
    article.append(routeBasis);
    for(const item of judgment.timing){
      const card=el('section',null,'sr-wealth-timing');
      const basis=el('details',null,'sr-evidence');
      basis.append(el('summary','이 시기를 고른 근거'),el('p',item.ganZhi+' 월운 · '+item.basis),
        el('p',item.from+'부터 '+item.untilExclusive+' 직전까지'));
      card.append(el('h5',wealthTimingLabels[item.kind]),el('p',item.title,'sr-wealth-window'),el('p',item.talk),el('p',item.action),basis);
      article.append(card);
    }
    article.append(el('p','시기는 명식과 2027년 절기를 대조한 전통 명리 해석이에요.','sr-wealth-caption'));
    return article;
  }

  function wealthRanking(calendar){
    const section=el('section',null,'sr-wealth-ranking');
    const byMonth=new Map(calendar.rows.map(row=>[row.month,row]));
    const {opportunity,expense}=calendar.ranking;
    const opportunities=new Set(opportunity),expenses=new Set(expense);
    const highlight=opportunity[0]||1;
    const title=el('h3');
    title.append(el('span',String(calendar.year),'sr-wealth-year-digits'),document.createTextNode('년 월별 재물운'));
    title.id='wealthCalendarHeading';
    title.tabIndex=-1;
    const method=el('details',null,'sr-evidence');
    method.append(el('summary','월별 점수를 읽는 법'),
      el('p','기회 점수는 사주에 나타난 수입·보상과 돈을 남기는 흐름을 더하고, 지출 점검 신호를 덜어 계산해요. 지출 점검 점수는 따로 매겨요. 두 점수 모두 이 사람의 열두 달을 비교하는 명리 해석 지표예요. 실제로 돈이 들어올 확률이나 투자 수익률과는 달라요.'),
      el('p','수입 신호에는 월간 재성 +7, 지지 주기운의 재성 +4, 식상과 재성의 동반 +5를 반영해요. 원국 재성과 월간 식상이 연결되거나 원국의 주된 재물 성향과 같은 월간 재성이 오면 각각 +3, 원국 월지·일지와 충이 있으면 −2예요. 보유 신호는 월간·지지 정재 +8·+4, 월간 식신·정관 +3·+2, 충 또는 월간 비겁 −3이에요. 주의 신호는 월간 겁재·비견·편관 +6·+4·+3, 지지 비겁 +3, 충 +4, 재성과 비겁의 동반 +3이에요.'),
      el('p','같은 점수는 같은 순위로 표시하고, 상위 세 달을 뽑을 때 점수가 같으면 앞선 달부터 보여드려요.'));
    const chart=el('div',null,'sr-wealth-chart sr-wealth-graph');
    chart.setAttribute('role','group');
    chart.setAttribute('aria-label','월별 재물 기회와 지출 주의 지표');
    const scale=el('div',null,'sr-wealth-scale');
    scale.setAttribute('aria-hidden','true');
    for(const value of ['100','75','50','25','0'])scale.append(el('span',value));
    const plot=el('div',null,'sr-wealth-plot');
    const svgNamespace='http://www.w3.org/2000/svg';
    const series=document.createElementNS(svgNamespace,'svg');
    series.classList.add('sr-wealth-series');
    series.setAttribute('viewBox','0 0 1200 100');
    series.setAttribute('preserveAspectRatio','none');
    series.setAttribute('aria-hidden','true');
    const line=document.createElementNS(svgNamespace,'polyline');
    line.setAttribute('points',calendar.rows.map((row,index)=>((index+.5)*100)+','+(100-row.score)).join(' '));
    line.setAttribute('vector-effect','non-scaling-stroke');
    series.append(line);
    plot.append(series);
    chart.append(scale,plot);
    const buttons=calendar.rows.map(row=>{
      const bar=el('button',null,'sr-wealth-bar');
      bar.type='button';
      bar.dataset.month=row.month;
      bar.dataset.signal=opportunities.has(row.month)&&expenses.has(row.month)?'both':
        opportunities.has(row.month)?'opportunity':expenses.has(row.month)?'expense':'normal';
      bar.setAttribute('aria-label',row.month+'월, 기회 '+row.score+'점, 지출 주의 '+row.expenseScore+'점');
      bar.setAttribute('aria-controls','wealth-month-'+row.month);
      const track=el('span',null,'sr-wealth-track'), marker=el('span',null,'sr-wealth-marker');
      marker.style.bottom=row.score+'%';
      track.setAttribute('aria-hidden','true');
      bar.append(track,el('span',String(row.month)));
      const caution=el('span',null,'sr-wealth-risk-fill');
      caution.style.height=row.expenseScore+'%';
      track.append(caution,marker);
      plot.append(bar);
      bar.addEventListener('click',()=>selectMonth(row.month));
      return bar;
    });
    const leaders=el('div',null,'sr-wealth-leaders');
    for(const [label,months,scores] of [['재물 기회',opportunity,'score'],['지출 점검',expense,'expenseScore']]){
      if(!months.length)continue;
      const card=el('section',null,'sr-wealth-leader');
      card.dataset.signal=scores==='score'?'opportunity':'expense';
      const list=el('ol');
      for(const month of months){
        const row=byMonth.get(month), entry=el('li');
        const button=el('button',row.month+'월 · '+row[scores]+'점');
        button.type='button';
        button.addEventListener('click',()=>selectMonth(month));
        entry.append(button);
        list.append(entry);
      }
      card.append(el('h6',label+' TOP '+months.length),list);
      leaders.append(card);
    }
    const monthLabel=el('label','월 선택','sr-wealth-role sr-wealth-month-select');
    const monthSelect=el('select');
    for(const row of calendar.rows){
      const option=el('option',row.month+'월');
      option.value=row.month;
      monthSelect.append(option);
    }
    monthLabel.append(monthSelect);
    monthSelect.addEventListener('change',()=>selectMonth(Number(monthSelect.value)));
    const detail=el('div',null,'sr-wealth-month-detail');
    detail.id='wealthMonthDetail';
    const selectedScore=el('p',null,'sr-wealth-selected');
    const roleLabel=el('label','상황에 맞춰 보기','sr-wealth-role');
    const role=el('select');
    for(const [value,label] of [['employee','직장·월급'],['business','사업·부업'],['investor','투자자금 관리']]){
      const option=el('option',label);
      option.value=value;
      role.append(option);
    }
    roleLabel.append(role);
    const neutral=el('option','선택해 주세요');neutral.value='';role.prepend(neutral);role.value='';
    const action=el('p',null,'sr-wealth-role-action');
    let selected;
    function selectMonth(month,jump=true){
      selected=byMonth.get(month);
      monthSelect.value=String(month);
      buttons.forEach(bar=>bar.setAttribute('aria-pressed',String(Number(bar.dataset.month)===month)));
      selectedScore.replaceChildren(el('strong',month+'월'),el('span','기회 '+selected.score+'점','sr-selected-opportunity'),
        el('span','지출 점검 '+selected.expenseScore+'점','sr-selected-expense'));
      action.textContent=selected.roles[role.value]||'';
      if(jump)jumpPeriod('wealth-month-'+month);
    }
    for(const selected of calendar.rows){
      const month=selected.month;
      const item=el('section',null,'sr-period-entry');
      item.id='wealth-month-'+month;
      const basis=el('details',null,'sr-evidence');
      basis.append(el('summary','이 달을 읽은 사주 근거'),
        el('p',selected.ganZhi+' 월운 · '+selected.basis),
        el('p',selected.segments?'한국시간 · 각 구간은 종료 시각 직전까지예요.':selected.from+'부터 '+selected.untilExclusive+' 직전까지 (한국시간)'));
      if(selected.relations?.length)basis.append(el('p','원국과의 관계 · '+selected.relations.join(' / ')));
      if(selected.segments?.some(s=>s.groups))basis.append(el('p','월 점수는 가장 긴 절기 구간의 원국·월운 비교값이에요. 대운과 세운의 작용은 별도 풀이에 반영해요. 동점은 같은 순위이며 세 달을 고를 때는 앞선 달부터 표시해요.'));
      for(const segment of selected.segments||[])basis.append(el('p',segment.from+' ~ '+segment.untilExclusive+' · '+segment.yearGanZhi+' 세운 · '+segment.monthGanZhi+' 월운'+(segment.groups?' · 기회 '+segment.score+' / 주의 '+segment.expenseScore+' · '+segment.basis+(segment.groups.length?' · '+segment.groups.join(' / '):''):'')));
      if(selected.components){
        const {income,retention,risk}=selected.components;
        basis.append(el('p','택일소가 달을 비교하기 위해 정한 해석 지표예요. 수익 확률이나 검증된 명리 점수가 아니에요. 기회 = 49 + 2 × 수입 신호('+income+') + 보유 신호('+retention+') − 주의 신호('+risk+'). 지출 점검 = 18 + 6 × 주의 신호. 각 지표는 0~100 범위로 표시해요.'));
        basis.append(el('p',selected.natalLink.length?'월간의 십성이 원국의 '+selected.natalLink.join('·')+'에도 있어 익숙한 성향이 드러나는 달로 읽어요.':'확인된 원국에서 이 달의 월간과 같은 십성은 보이지 않아, 평소와 다른 흐름으로 읽어요.'));
      }
      item.append(el('h6',month+'월 재물운 · 기회 '+selected.rank+'위'),
        el('p','기회 '+selected.score+'점 · 지출 점검 '+selected.expenseScore+'점','sr-wealth-detail-score'),
        el('p',selected.ganZhi+' 월운 · '+selected.basis,'sr-wealth-month-basis'),
        ...(selected.relations?.length?[el('p',selected.relations.join(' / '),'sr-wealth-month-relations')]:[]),
        el('p',selected.description),...(selected.comparison?[el('p',selected.comparison)]:[]),el('p',selected.caution),el('p',selected.action),basis);
      detail.append(item);
    }
    role.addEventListener('change',()=>{action.textContent=selected.roles[role.value]||'';});
    selectMonth(highlight,false);
    const shareStatus=el('span',null,'sr-wealth-share-status');
    shareStatus.setAttribute('role','status');
    const share=button('한 줄 요약 복사','sr-wealth-share',async()=>{
      const text='도겸이 읽은 '+calendar.year+'년 재물운 · '+selected.month+'월, '+selected.label;
      try{
        await navigator.clipboard.writeText(text);
        shareStatus.textContent='요약을 복사했어요.';
      }catch{
        shareStatus.textContent='복사하지 못했어요. '+text;
      }
    });
    const legend=el('div',null,'sr-wealth-legend');
    legend.append(el('span','재물 기회','sr-legend-opportunity'),el('span','지출 점검','sr-legend-expense'));
    const extra=el('details',null,'sr-evidence sr-wealth-tools');
    extra.append(el('summary','상황별 참고와 점수 계산 기준'),roleLabel,action,method);
    section.classList.add('sr-wealth-monthly');
    section.append(title,legend,chart,selectedScore,leaders,monthLabel,extra);
    if(navigator.clipboard?.writeText)section.append(share,shareStatus);
    section.append(detail);
    return section;
  }

  function wealthTimeline(calendar,kind){
    const opportunity=kind==='opportunity';
    const title=opportunity?'재물 기회가 열리는 세 구간':'신중하게 볼 세 구간';
    const panel=el('section',null,'sr-wealth-timeline sr-wealth-judgment');
    const list=el('ol');
    const segments=calendar.rows.flatMap(row=>row.segments||[]);
    panel.append(el('h4',title),el('p','순위는 양력 달 기준이에요. 아래 기간은 각 달의 대표 월운이 이어지는 구간이에요.'));
    for(const [index,month] of calendar.ranking[kind].entries()){
      const row=calendar.rows.find(item=>item.month===month);
      if(!row)continue;
      const own=row.segments?.find(segment=>segment.monthGanZhi===row.ganZhi);
      const start=own&&segments.find(segment=>segment.monthGanZhi===row.ganZhi);
      const end=own&&segments.findLast(segment=>segment.monthGanZhi===row.ganZhi);
      const item=el('li',null,'sr-wealth-timing');
      item.dataset.kind=kind;
      item.append(el('p',String(index+1)+'위 · 양력 '+month+'월','sr-period-rank'));
      if(start&&end){
        const readable=stamp=>Number(stamp.slice(5,7))+'월 '+Number(stamp.slice(8,10))+'일';
        const boundary=(stamp,first)=>stamp===segments[first?0:segments.length-1][first?'from':'untilExclusive'];
        const clippedStart=boundary(start.from,true),clippedEnd=boundary(end.untilExclusive,false);
        const endLabel=clippedEnd?'연말까지':readable(end.untilExclusive)+' 절입 전';
        item.append(el('h5',(clippedStart?'연초':readable(start.from))+'부터 '+endLabel));
        const times=el('details',null,'sr-evidence');
        times.append(el('summary','정확한 구간 보기'),el('p',start.from+'부터 '+end.untilExclusive+' 직전까지'));
        if(clippedStart||clippedEnd)times.append(el('p','리포트가 다루는 '+calendar.year+'년 안의 구간을 표시했어요.'));
        item.append(times);
      }else item.append(el('h5',month+'월 · '+row.ganZhi+' 월운'));
      const firstDetails=item.querySelector('details');
      const explanation=[el('p',row.ganZhi+' 월운 · '+row.basis,'sr-wealth-month-basis'),
        el('p',opportunity?row.description:row.caution)];
      if(firstDetails)firstDetails.before(...explanation);
      else item.append(...explanation);
      list.append(item);
    }
    panel.append(list);
    return panel;
  }

  function wealthOutlook(outlook,calendar){
    const section=el('section',null,'sr-wealth-outlook');
    if(calendar.version>=6){
      section.append(el('h4',calendar.daewoon?'대운 · 여러 해에 걸친 배경':'10년 세운 전망'));
      if(!calendar.daewoon)section.append(el('p','확정할 수 있는 대운 구간이 없어 해마다 달라지는 세운만 읽었어요.'));
      if(calendar.cycleRule?.direction)section.append(el('p',calendar.cycleRule.yearStem+' 연간('+calendar.cycleRule.polarity+')과 입력 성별 기준 '+calendar.cycleRule.direction+'이에요.'));
      if(calendar.daewoon?.age){
        const {years,months,days,hours}=calendar.daewoon.age;
        section.append(el('p','절입 간격을 환산한 첫 대운은 출생 후 '+years+'년 '+months+'개월 '+days+'일 '+hours+'시간, '+calendar.daewoon.start+'부터예요. 입력 시각과 택일소 기산법 기준이에요.'));
      }
      const cycleDetails=el('details',null,'sr-evidence');
      cycleDetails.append(el('summary','대운 기산과 전체 구간'));
      for(const c of calendar.daewoon?.cycles||[])cycleDetails.append(el('h5',(c.from?c.from.slice(0,16)+'부터 '+c.until.slice(0,16)+' 직전까지':c.startYear+'~'+c.endYear+'년')+' · '+c.ganZhi+' 대운'),el('p',c.basis),el('small',c.relations.join(' / ')||'원국과 직접 맞물리는 두 글자 관계가 없어요.'));
      if(calendar.daewoon?.cycles.length)section.append(cycleDetails);
    }
    const years=el('div',null,'sr-year-picker');
    years.setAttribute('role','group');
    years.setAttribute('aria-label','재물운 연도 선택');
    const selectedYear=el('div',null,'sr-year-selected');
    selectedYear.id='wealthYearDetail';
    const long=outlook.horizons.at(-1);
    const chooseYear=(year,selected)=>{
      for(const btn of years.querySelectorAll('button'))btn.setAttribute('aria-pressed',String(btn===selected));
      jumpPeriod('wealth-year-'+year.year);
    };
    function renderYear(year){
      const item=el('section',null,'sr-wealth-year');
      item.append(el('h6',year.year+'년 · '+year.label),el('p',year.talk),el('p',year.caution),
        el('small',year.ganZhi+' 세운 · '+year.basis));
      if(year.relations?.length)item.append(el('p',year.relations.join(' / ')));
      if(year.cycles?.length>1)for(const c of year.cycles)item.append(el('p',c.from.slice(0,16)+'부터 '+c.ganZhi+' 대운 · '+(c.relations.join(' / ')||'직접적인 두 글자 관계 없음')));
      if(year.cycle)item.append(el('small',year.cycle.ganZhi+' 대운과 함께 읽어요. '+year.cycle.relations.join(' / ')));
      if(year.cycles?.some(c=>c.groups?.length))for(const c of year.cycles){
        if(c.groups?.length)item.append(el('small',c.ganZhi+' 대운과 함께 모이는 글자 · '+c.groups.join(' / ')));
      }
      return item;
    }
    for(const year of outlook.years){
      const signals=[];
      if(year.year===long?.opportunity)signals.push('기회');
      if(year.year===long?.expense)signals.push('주의');
      if(calendar.daewoon?.cycles?.some(c=>c.from?.startsWith(String(year.year)+'-')))signals.push('대운 전환');
      const btn=button(String(year.year),'sr-year-choice',()=>chooseYear(year,btn));
      const item=renderYear(year);
      item.id='wealth-year-'+year.year;
      btn.setAttribute('aria-controls',item.id);
      if(signals.length)btn.append(el('small',signals.join(' · ')));
      years.append(btn);
      selectedYear.append(item);
    }
    const horizons=el('dl',null,'sr-wealth-horizons');
    for(const row of outlook.horizons){
      const pair=el('div');
      pair.append(el('dt',outlook.years[0].year+'~'+outlook.years[row.size-1].year+'년'),el('dd','기회 '+row.opportunity+'년 · '+outlook.years.find(y=>y.year===row.opportunity).basis+' / 지출 점검 '+row.expense+'년 · '+outlook.years.find(y=>y.year===row.expense).basis));
      const prev=outlook.horizons[outlook.horizons.indexOf(row)-1];
      if(prev?.opportunity===row.opportunity)pair.append(el('dd','새로 포함된 '+(outlook.years[0].year+prev.size)+'~'+outlook.years[row.size-1].year+'년에도 이 해의 기회 지표를 넘는 해가 없어요. 동점이면 앞선 해를 표시해요.'));
      horizons.append(pair);
    }
    section.append(el('h4','앞으로 10년, 돈이 움직이는 시기'),
      el('p','해마다 바뀌는 세운을 내 사주와 맞춰 본 흐름이에요. 같은 해에 기회와 지출 점검 신호가 함께 올 수도 있어요.'),
      horizons,years,selectedYear);
    return section;
  }

  function calendarArticle(calendar) {
    const article=el('section',null,'sr-wealth-calendar');
    article.append(el('h4',calendar.year+'년 재물 달력'),el('p','달마다 가장 긴 절기 구간을 기준으로, 돈을 벌고 지키는 데 살펴볼 점을 정리했어요.'));
    const spring=calendar.rows[1]?.segments?.find(segment=>segment.yearGanZhi==='丁未');
    if(spring)article.append(el('p','1월 1일부터 입춘 전까지는 병오년, '+spring.from+'부터는 정미년으로 계산해요. 한 양력 달 안에서도 월운이 바뀌며 월별 지표는 가장 긴 구간을 대표해요.'));
    const chart=el('dl',null,'sr-wealth-pillars');
    for(const [key,label] of [['year','연주'],['month','월주'],['day','일주'],['hour','시주']]){
      const pair=el('div');
      pair.append(el('dt',label),el('dd',calendar.pillars?.[key]||'미확인'));
      chart.append(pair);
    }
    article.append(chart);
    if(!calendar.judgment){
      const focuses=el('div',null,'sr-wealth-focuses');
      for(const item of calendar.focuses){
        const focus=el('section');
        focus.append(el('h5',item.title),el('p',item.reason),el('p',item.action),el('p',item.check));
        focuses.append(focus);
      }
      article.append(el('h4','특히 눈여겨볼 시기'),focuses);
    }
    const months=el('details',null,'sr-evidence');
    months.open=!calendar.ranking;
    months.append(el('summary','열두 달 장부 한눈에 보기'));
    const list=el('dl',null,'sr-wealth-months');
    for(const row of calendar.rows){
      const group=el('div'), description=el('dd');
      const score=Number.isInteger(row.score)?' · 기회 '+row.score+'점 · 지출 점검 '+row.expenseScore+'점':'';
      description.append(el('strong',row.label),el('p',row.action),el('small',row.ganZhi+' · '+row.term+score+(row.clash?' · 변화가 잦을 때 조건 재확인':'')));
      group.append(el('dt',row.month+'월'),description);
      list.append(group);
    }
    months.append(list);
    article.append(months);
    return article;
  }

  const topicPresentation={
    seohwa:{title:'2027년 나의 연애운',map:'내 관계를 읽는 세 가지 단서',recap:'인연을 볼 때 기억할 세 가지',
      steps:[['서운함의 뿌리',0],['편안해지는 조건',1],['마음을 전할 때',3]]},
    ijun:{title:'다시 이어갈 관계를 읽는 법',map:'재회를 고민할 때 살펴볼 순서',recap:'다시 연락하기 전에 읽을 세 가지',
      steps:[['내 마음 읽기',0],['지난 관계 살피기',1],['다음 선택 정하기',4]]},
    mujin:{title:'나에게 맞는 일과 환경',map:'내 일에 맞는 조건 세 가지',recap:'다음 자리를 고를 때 기억할 세 가지',
      steps:[['일할 때의 강점',0],['실력을 보이기 좋은 팀',1],['책임과 권한',2]]}
  };
  const newSteps={
    seohwa:[['올해 인연의 변화',0],['내게 어울리는 인연',2],['관계 발전과 주의 시기',3]],
    ijun:[['올해 인연의 변화',0],['지난 인연과 새 인연',2],['선택을 돌아볼 시기',3]],
    mujin:[['올해 직업운의 변화',0],['강점이 드러나는 일터',2],['역할이 바뀌는 흐름',3]]
  };
  function jumpPeriod(id){
    const heading=by(id)?.querySelector('h4,h5,h6');
    if(!heading)return;
    heading.tabIndex=-1;
    heading.focus({preventScroll:true});
    heading.scrollIntoView({block:'start',behavior:'instant'});
  }
  function openReportMonth(month){
    const bar=body.querySelector('[data-period-month="'+month+'"],.sr-wealth-plot [data-month="'+month+'"]');
    if(!bar)return false;
    bar.click();return true;
  }
  function reportChoices(comparison,hasCalendar){
    const panel=el('section',null,'report-sheet sr-choice-panel');
    const heading=el('h3',comparison.title);
    heading.tabIndex=-1;
    panel.append(el('p',comparison.year?'선택지 비교 · '+comparison.year+'년':'선택지 비교','report-folio'),heading);
    if(comparison.first){
      const lead=el('p',null,'sr-choice-lead');
      lead.append(el('span','먼저 살펴볼 선택'),el('strong',comparison.first));
      panel.append(lead);
    }else{
      panel.append(el('p','한 가지를 먼저 권할 만큼 단서가 뚜렷하지 않아요. 내 상황과 가까운 선택부터 비교해요.','sr-choice-note'));
    }
    const cards=el('div',null,'sr-choice-cards');
    for(const choice of comparison.choices){
      const card=el('article',null,'sr-choice-card');
      if(choice.title===comparison.first)card.classList.add('sr-choice-first');
      card.append(el('h4',choice.title),el('p',choice.fit));
      if(choice.natal)card.append(el('p','내 사주에서 읽은 점 · '+choice.natal.meaning,'sr-choice-trait'));
      const details=el('details',null,'sr-choice-evidence');
      details.append(el('summary','원국·월운 근거 보기'));
      if(choice.natal)details.append(el('p','원국 · '+choice.natal.fact));
      for(const [kind,label,copy,timing] of [
        ['good','살펴보기 좋은 때',choice.goodText,choice.good],
        ['caution','신중히 볼 때',choice.cautionText,choice.caution]
      ]){
        const box=el('div',null,'sr-choice-timing');
        box.dataset.timing=kind;
        const title=el('p',label,'sr-choice-timing-label');
        box.append(title);
        if(timing){
          const date=el('strong',timing.month+'월');
          const range=window.TaekilTopicMonthly?.periodLabels(timing.row);
          title.append(date);
          if(range)box.append(el('small',range.calendar));
          box.append(el('p',timing.reason+'을 읽어요. '+copy));
          if(hasCalendar){
            const link=button(timing.month+'월 풀이','sr-choice-month-link',()=>openReportMonth(timing.month));
            box.append(link);
          }
          details.append(el('p',timing.month+'월 · '+timing.facts.join(' / ')));
        }else{
          box.append(el('p','이 선택에서 두드러지는 월운 단서가 약해요.'));
        }
        card.append(box);
      }
      if(details.children.length>1)card.append(details);
      cards.append(card);
    }
    panel.append(cards);
    if(comparison.note)panel.append(el('p',comparison.note,'sr-choice-note'));
    return {panel,heading};
  }
  function reportOverview(periods,reading){
    const overview=el('section',null,'sr-summary sr-topic-summary');
    overview.append(el('h3','올해 눈여겨볼 달'));
    const moments=el('dl',null,'sr-summary-moments');
    for(const group of periods.highlights){
      const {label,rows}=group;
      const box=el('div');
      const months=el('dd',null,'sr-ranked-months');
      box.append(el('dt',label),months);
      for(const [index,row] of rows.entries()){
        const go=button(row.month+'월','sr-ranked-month',()=>openReportMonth(row.month));
        go.setAttribute('aria-label',label+' '+(index+1)+'번째 · '+row.month+'월 풀이');
        months.append(go);
      }
      if(!rows.length)months.textContent='두드러진 달이 없어요';
      const explanation=window.TaekilRelationshipPeriods.explainHighlight?.(reading.id,group);
      if(explanation){
        const first=rows[0];
        box.append(el('dd',first.month+'월 · '+first.reading));
        const basis=el('details',null,'sr-evidence');
        basis.append(el('summary',rows.length>1?'다른 달과 비교한 근거':'이 달을 짚은 근거'),el('p',explanation.basis));
        if(explanation.comparison)basis.append(el('p',explanation.comparison));
        if(explanation.tie)basis.append(el('p',explanation.tie));
        const note=el('dd');note.append(basis);box.append(note);
      }
      moments.append(box);
    }
    overview.append(moments);
    const approach=periods.highlights.find(group=>group.key==='open')?.rows[0];
    const check=periods.highlights.find(group=>group.key==='change')?.rows[0];
    if(approach&&check){
      const sideBySide={
        seohwa:['내가 먼저 잡아보고 싶은 약속','가까워지기 전에 서로 정할 연락 방식'],
        ijun:['다시 대화하기 전에 확인할 변화','답이 없을 때에도 내가 지킬 연락의 기준'],
        mujin:['결과로 보여줄 수 있는 내 일','조건을 비교할 때 확인할 결정권과 업무 범위']
      };
      const [first,second]=sideBySide[reading.id];
      const line=approach.month===check.month
        ? approach.month+'월은 두 흐름이 겹쳐요. ‘'+first+'’부터 적고, ‘'+second+'’도 따로 적어 보세요.'
        : approach.month+'월에는 ‘'+first+'’부터 적고, '+check.month+'월에는 ‘'+second+'’도 적어 보세요.';
      overview.append(el('h4','두 시기를 나란히 보면'),el('p',line,'sr-month-comparison-note'));
    }
    return overview;
  }
  function relationshipEvidence(row){
    const group=el('div');
    group.append(el('p',row.pair+' · 천간 '+row.top+' · 지지 주기운 '+row.hidden,'sr-wealth-month-basis'),el('p',row.reading+'으로 읽어요.'));
    if(row.links.length||row.groups.length)group.append(el('p',[...row.links,...row.groups].join(' / ')));
    else group.append(el('p','이 구간에는 확인된 원국과 직접 맞물리는 합·충 관계가 없어요.'));
    return group;
  }
  function relationshipReading(row,reading){
    const article=el('div',null,'sr-topic-reading');
    const labels={
      seohwa:['새 인연과 관계 발전','관계에서 달라지는 점'],
      ijun:['지난 인연과 다음 인연','관계를 다시 돌아볼 점'],
      mujin:['취업·이직·승진의 흐름','역할과 환경에서 살필 점']
    }[reading.id];
    article.append(el('p',row.insight.signal,'sr-topic-reading-lead'),el('p',row.insight.basis));
    const list=el('dl');
    for(const [index,key] of ['opportunity','caution'].entries()){
      const group=el('div');
      group.append(el('dt',labels[index]),el('dd',row.insight[key]));
      list.append(group);
    }
    article.append(list);
    return article;
  }
  function relationshipMonths(periods,reading,pillars){
    const career=reading.id==='mujin';
    const readingsByMonth=window.TaekilTopicMonthly?.create(periods.calendar,pillars,reading.id);
    const section=el('section',null,'sr-wealth-ranking sr-topic-calendar');
    const graph=el('div',null,'sr-wealth-chart');
    graph.setAttribute('role','group');
    graph.setAttribute('aria-label',career?'월별 직업운과 역할 변화':'월별 인연과 관계 변화');
    const legend=el('div',null,'sr-wealth-legend');
    legend.append(el('span',periods.highlights[0].label,'sr-legend-opportunity'),el('span',career?'이직·역할 변화':'관계 변화','sr-legend-expense'));
    const detail=el('div',null,'sr-wealth-month-detail');
    detail.id='relationshipMonthDetail';
    const lens=el('label','관계 상황에 맞춰 보기','sr-wealth-role');
    const picker=el('select');
    const readings=[
      ['선택 안 함','합은 이어지는 접점을, 충·형·파·해는 속도나 기대가 달라지는 지점을 살펴보는 단서예요.'],
      ['새 인연을 찾는 중','인연의 접점이 눈에 띄는 구간에서는 내가 어떤 대화에 흥미를 느끼는지 살펴보세요.'],
      ['관심 있는 사람이 있어요','표현의 흐름이 보이는 구간에는 상대가 부담 없이 답할 수 있는 대화부터 생각해 보세요.'],
      ['연애 중이에요','관계 변화가 눈에 띄는 구간에는 가까워지는 속도에 서로 다른 기대가 있는지 살펴보세요.'],
      ['기혼·장기 관계예요','약속과 기준이 눈에 띄는 구간에는 반복해서 맞춰 온 두 사람의 생활 리듬을 돌아보세요.'],
      ['이별 후예요','관계 변화가 눈에 띄는 구간에는 지난 관계에서 유지하고 싶은 것과 달라졌으면 하는 점을 가려보세요.']
    ];
    for(const [index,[label]] of readings.entries()){
      const option=el('option',label);option.value=String(index);picker.append(option);
    }
    lens.append(picker);
    const perspective=el('p',null,'sr-topic-perspective');
    function showPerspective(){
      const selected=Number(picker.value);
      perspective.hidden=selected===0;
      perspective.textContent=readings[selected][1];
    }
    picker.addEventListener('change',showPerspective);
    const scale=Math.max(1,...periods.calendar.flatMap(row=>[row.assessment.axes.open.score,row.assessment.axes.change.score]));
    function renderMonth(row){
      const activeCard=readingsByMonth?.[row.month-1];
      const item=el('section',null,'sr-period-entry');
      item.id='topic-month-'+row.month;
      const exact=el('details',null,'sr-evidence');
      exact.append(el('summary','이 해석의 사주 근거 보기'));
      exact.append(el('p',row.pair+' 월운 · 월간 '+row.top+' · 월지의 중심 십성 '+row.hidden));
      if(activeCard){
        const used=el('ul',null,'sr-topic-used');
        used.append(el('li','핵심 · '+activeCard.evidence.main));
        for(const group of activeCard.evidence.supporting)used.append(el('li','보조 · '+group.join(' / ')));
        if(activeCard.evidence.other.length)used.append(el('li','추가 단서 · '+activeCard.evidence.other.join(' / ')));
        exact.append(used);
      }
      exact.append(el('p','대표 월운 '+row.solarFrom+'부터 '+row.solarUntil+' 직전까지'));
      exact.append(el('p','적용한 세운 · '+row.annual));
      for(const cycle of row.cycles)exact.append(el('p',cycle.pair+' 대운 · '+cycle.from+'부터 '+cycle.until+' 직전까지'));
      for(const cycle of row.cycles){
        const basis=[...cycle.natalLinks,...cycle.annualLinks];
        if(basis.length)exact.append(el('p',cycle.pair+' 대운의 배경 · '+basis.join(' / ')));
      }
      if(!row.cycles.length)exact.append(el('p','대운 전환 시점을 확인할 수 없어 원국과 세운·월운으로 읽었어요.'));
      for(const {key,label,rows} of periods.highlights){
        const index=rows.indexOf(row);
        if(index!==-1)exact.append(el('p',label+' '+(index+1)+'번째 · '+row.assessment.axes[key].fact));
      }
      for(const span of row.spans)exact.append(el('p',span.from+'부터 '+span.until+' 직전까지 · '+span.annual+' 세운 · '+span.pair+' 월운'));
      exact.append(el('p','택일소는 자평 명리의 일간·월령을 바탕으로 일지에 닿는 운과 월주의 여건을 살펴요. 시주는 보조로 보고, 형·파·해는 택일소 계산 기준의 참고 단서로 표시해요. 합만으로 오행이 바뀌었다고 풀이하지 않아요.'));
      const cardReading=activeCard?el('div',null,'sr-topic-reading'):relationshipEvidence(row);
      if(activeCard){
        cardReading.append(el('h5',activeCard.title,'sr-topic-reading-lead'),el('p',activeCard.reading,'sr-topic-answer'));
        const list=el('dl');
        for(const [title,copy] of [['왜 이 달이 중요한가요?',activeCard.lead],['다른 달과의 차이',activeCard.contrast]]){
          if(!copy)continue;
          const group=el('div');
          group.append(el('dt',title),el('dd',copy));
          list.append(group);
        }
        cardReading.append(list);
      }
      item.append(el('h4',row.from.slice(0,4)+'년 '+row.month+'월'),cardReading);
      const tags=periods.highlights.filter(h=>h.rows.includes(row)).map(h=>h.label+' '+(h.rows.indexOf(row)+1)+'위');
      if(tags.length)cardReading.prepend(el('p',tags.join(' · '),'sr-wealth-month-basis'));
      const dates=window.TaekilTopicMonthly?.periodLabels(row);
      if(dates){
        const periods=el('dl',null,'sr-topic-periods');
        for(const [title,copy] of [['대표 절기 월운 · '+row.pair,dates.solar],[row.month+'월에 해당하는 기간',dates.calendar]]){
          const group=el('div');
          group.append(el('dt',title),el('dd',copy));
          periods.append(group);
        }
        item.append(periods);
      }
      for(const span of row.spans.filter(s=>s.start!==row.start)){
        item.append(el('p','앞 구간 · '+span.until.slice(5,10).replace('-','.')+' '+span.until.slice(11,19)+' 절입 전에는 '+span.annual+'년 '+span.pair+'월이에요. 이때는 '+span.reading+'에 무게를 둬요.','sr-topic-perspective'));
      }
      item.append(exact);
      return item;
    }
    const monthNav=el('label','월별 풀이 바로가기','sr-wealth-role sr-paid-month-nav');
    const monthSelect=el('select'),placeholder=el('option','달 선택');
    placeholder.value='';monthSelect.append(placeholder);monthNav.append(monthSelect);
    function openMonth(month){
      monthSelect.value=String(month);
      for(const bar of graph.querySelectorAll('[data-period-month]'))bar.setAttribute('aria-pressed',String(Number(bar.dataset.periodMonth)===month));
      jumpPeriod('topic-month-'+month);
    }
    monthSelect.addEventListener('change',()=>{if(monthSelect.value)openMonth(Number(monthSelect.value));});
    for(const row of periods.calendar){
      const item=renderMonth(row);
      detail.append(item);
      const option=el('option',row.month+'월');option.value=String(row.month);monthSelect.append(option);
      const bar=button('','sr-wealth-bar',()=>openMonth(row.month));
      bar.setAttribute('aria-pressed','false');
      bar.dataset.signal='normal';
      bar.dataset.periodMonth=String(row.month);
      const {open,change}=row.assessment.axes;
      bar.setAttribute('aria-label',row.month+'월, '+periods.highlights[0].label+' 지표 '+open.score+', 변화 지표 '+change.score);
      bar.setAttribute('aria-controls',item.id);
      const track=el('span',null,'sr-wealth-track');
      track.setAttribute('aria-hidden','true');
      for(const [cls,count] of [['sr-wealth-fill',open.score],['sr-wealth-risk-fill',change.score]]){
        const fill=el('span',null,cls);fill.style.height=(100*count/scale)+'%';track.append(fill);
      }
      bar.append(track,el('span',row.month+'월'));
      graph.append(bar);
    }
    showPerspective();
    const heading=el('h3',career?'2027년 월별 직업운':reading.id==='ijun'?'2027년 월별 재회·인연운':'2027년 월별 인연 흐름');
    heading.id='relationshipMonthsHeading';heading.tabIndex=-1;
    section.append(heading,el('p','각 달에서 가장 긴 절기 구간의 풀이예요. 막대는 '+(career?'월주와 직업 관련 십성':'일지와 가까운 관계')+'을 중심으로 본 주제별 중요도예요. 동점은 앞선 달부터 보여줘요.'),legend,graph,monthNav,detail);
    if(reading.id==='seohwa')detail.before(lens,perspective);
    if(reading.id==='ijun')section.append(el('p','상대가 연락을 원하지 않는다고 밝혔다면 그 의사를 존중해 주세요.','sr-topic-perspective'));
    return section;
  }
  function relationshipTimeline(periods,reading){
    const career=reading.id==='mujin';
    const panel=el('section',null,'sr-wealth-timeline sr-topic-timeline');
    panel.append(el('h4',career?'직업 변화와 성장에 주목할 구간':'인연과 관계 변화에 주목할 구간'));
    const list=el('ol');
    const already=new Set();
    for(const [label,items] of [[career?'성장 단서':'인연의 접점',periods.opportunity],[career?'역할 변화':'관계 변화',periods.attention]]){
      for(const row of items){
        if(already.has(row.month))continue;
        already.add(row.month);
        const opening=periods.opportunity.includes(row),attention=periods.attention.includes(row);
        const item=el('li',null,'sr-wealth-timing');
        const labelText=opening&&attention?(career?'성장 단서 · 역할 변화':'인연의 접점 · 관계 변화'):label;
        const short=t=>t.slice(5,10).replace('-','.');
        const evidence=el('details',null,'sr-evidence');
        evidence.append(el('summary','절기 전체와 양력 표시 구간'),el('p','절기 월운 · '+row.solarFrom+'부터 '+row.solarUntil+' 직전까지'),el('p','양력 그래프 · '+row.from+'부터 '+row.until+' 직전까지'));
        const proof=periods.currentRanking?[opening&&row.assessment.axes.open.fact,attention&&row.assessment.axes.change.fact].filter(Boolean).join(' / '):row.insight.basis;
        item.append(el('p',labelText,'sr-period-rank'),el('h5',short(row.solarFrom)+' – '+short(row.solarUntil)+' · '+row.pair+' 월운'),el('p',proof),evidence);
        list.append(item);
      }
    }
    if(list.childElementCount)panel.append(el('p',periods.currentRanking?'본문에서 살펴본 대표 월운의 전체 절기 구간이에요.':'이 장은 발급 당시 본문에서 고른 시기예요. 첫 화면에서는 질문별로 주목할 달도 살펴볼 수 있어요.'),list);
    else panel.append(el('p','강조할 합이나 변화 관계가 확인된 달이 없어요.'));
    return panel;
  }
  function relationshipYears(periods,reading){
    const panel=el('section',null,'sr-wealth-outlook sr-topic-timeline');
    panel.append(el('h4',reading.id==='mujin'?'2027~2036년 직업운':'2027~2036년 인연 흐름'));
    const horizons=el('dl',null,'sr-summary-moments');
    for(const range of periods.horizons){
      const box=el('div');
      const describeYears=(label,years)=>years.length?label+' '+years.join('·')+'년':'';
      box.append(el('dt',range.length+'년 · '+range.from+'~'+range.through),
        el('dd',[describeYears('접점',range.opportunity),describeYears('변화',range.attention),describeYears('대운 전환',range.transitions)].filter(Boolean).join(' / ')));
      horizons.append(box);
    }
    const choices=el('div',null,'sr-year-picker');
    choices.setAttribute('role','group');
    choices.setAttribute('aria-label','연도별 풀이 바로가기');
    const detail=el('div',null,'sr-year-selected');
    detail.id='relationshipYearDetail';
    function renderYear(row){
      const year=el('div',null,'sr-wealth-year');
      year.append(el('h5',row.year+'년 · '+row.pair+' 세운'),relationshipReading(row,reading));
      for(const cycle of row.cycles)year.append(el('p',(cycle.transition?cycle.transition.slice(0,7).replace('-','년 ')+'월 무렵부터 ':'')+cycle.pair+' 대운'+(cycle.links.length?' · '+cycle.links.join(' / '):'')));
      if(!row.cycles.length)year.append(el('small','대운 시점이 확인되지 않아 입춘 기준 세운으로 읽어요.'));
      if(row.cycles.some(c=>c.transition))year.append(el('small','전환 월은 입력한 출생시간과 택일소의 기산 방식에 따른 추정이에요.'));
      return year;
    }
    for(const row of periods.years){
      const year=renderYear(row);
      year.id='topic-year-'+row.year;
      detail.append(year);
      const buttonEl=button(String(row.year),'sr-year-choice',()=>jumpPeriod(year.id));
      const labels=[];
      if(row.affinity)labels.push(reading.id==='mujin'?'성장':'접점');
      if(row.adjustment)labels.push('변화');
      if(row.cycles.some(c=>c.transition))labels.push('대운 전환');
      if(labels.length)buttonEl.append(el('small',labels.join(' · ')));
      buttonEl.setAttribute('aria-controls',year.id);
      choices.append(buttonEl);
    }
    panel.append(horizons,choices,detail);
    return panel;
  }

  function assetTiming(card,isCaution){
    const item=el('article',null,'sr-asset-card');
    const timing=card.timing;
    const label=el('p',null,'sr-asset-month');
    label.append(el('span',isCaution?'특히 신중할 때':'조건을 살펴보기 좋은 때'),el('strong',timing.month+'월'));
    item.append(el('h5',card.label),label);
    if(card.natalMeaning)item.append(el('p','내 사주에서 읽은 점 · '+card.natalMeaning,'sr-asset-trait'));
    item.append(el('p',timing.month+'월에는 '+timing.meaning+'을 살펴봐요.'),el('p',card.action));
    const details=el('details',null,'sr-evidence');
    details.append(el('summary','사주 근거와 절기 구간'),el('p','원국 · '+card.natalFact),el('p','월운 · '+timing.fact));
    if(timing.from&&timing.untilExclusive)details.append(el('p',timing.from+'부터 '+timing.untilExclusive+' 직전까지'));
    item.append(details,button(timing.month+'월 풀이 보기','sr-choice-month-link',()=>{
      body.querySelector('.sr-wealth-bar[data-month="'+timing.month+'"]')?.click();
    }));
    return item;
  }
  function assetReading(guide){
    const section=el('section',null,'sr-asset-reading report-sheet');
    const heading=el('h3','나의 재테크 비교');
    heading.tabIndex=-1;
    section.append(el('p',guide.year?'재물을 굴리는 방식 · '+guide.year+'년':'재물을 굴리는 방식','report-folio'),heading,
      el('p','원국에서 읽은 단서 · '+guide.basis,'sr-asset-basis'));
    for(const [key,title] of [['consider','먼저 살펴볼 방식'],['avoid','특히 피할 행동']]){
      const cards=guide[key]||[];
      if(!cards.length)continue;
      const group=el('section',null,'sr-asset-group');
      group.dataset.kind=key;
      const row=el('div',null,'sr-asset-quick');
      for(const card of cards)row.append(assetTiming(card,key==='avoid'));
      group.append(el('h4',title+' '+cards.length+'가지'),row);
      section.append(group);
    }
    if(guide.priority)section.append(el('p',guide.priority,'sr-asset-priority'));
    const comparison=el('details',null,'sr-asset-comparison');
    comparison.append(el('summary','재테크 방식 '+guide.assets.length+'가지 비교'));
    const list=el('dl');
    for(const asset of guide.assets){
      const item=el('div');
      item.append(el('dt',asset.label),el('dd',asset.reading));
      list.append(item);
    }
    comparison.append(list);
    section.append(comparison,el('p','이 시기는 내 판단 습관과 자금 조건을 돌아보는 전통 명리 풀이예요. 실제 투자에는 생활비와 손실 감당 범위를 먼저 살펴봐요.','sr-asset-basis'));
    return {panel:section,heading};
  }

  function drawPurchased(result,host,owner,reading) {
    if(!result.adminPreview)window.TaekilCampaign?.activity('read_'+reading.topic);
    const {report}=result;
    displayTitle(reading);
    const now={id:result.id,host,owner,reading};active=now;
    const contents=el('div',null,'sr-reader sr-reader-paid sr-bound-reader'), book=el('div',null,'sr-book');
    const balance=el('p',Number.isInteger(result.questionsLeft)?reading.name+' 상담 '+result.questionsLeft+'회 남음':withName(reading)+' 후속 상담','sr-balance');
    const paidWealth=reading.id==='dogyeom'&&report.calendar?.rows?.length&&report.calendar?.ranking?.opportunity?.length&&report.calendar?.ranking?.expense?.length;
    const openingLine=report.body.find(chapter=>chapter?.highlight)?.highlight||report.first.highlight;
    const front=[];
    const topic=topicPresentation[reading.id];
    const natal=purchasedContext(reading,report);
    const guide=introGuide(reading,natal,report.first);
    const natalChart=guide.firstElementChild;
    let periods,pillars,choiceSection,monthlyReading;
    if(topic){
      const supportsCalendar=reading.id==='seohwa'||report.topicVersion>=2;
      pillars=natal.pillars;
      let comparison;
      try{
        const calculated=window.TaekilRelationshipPeriods?.calc(window.Solar,window.LunarUtil,pillars,profileBirthDay(report.profile),report.profile,reading.id,{legacyRanking:!(report.topicVersion>=3),rankVersion:report.topicVersion>=4?8:7});
        if(supportsCalendar)periods=calculated;
        if(calculated){
          const chart=topicContent.natal(pillars,window.LunarUtil);
          comparison=window.TaekilReportChoices?.compare(reading.id,calculated.calendar,chart);
        }
      }catch(error){console.warn('SEOHWA_PERIODS_UNAVAILABLE',error.name);}
      if(periods)front.push(reportOverview(periods,reading));
      if(comparison)choiceSection=reportChoices(comparison,!!periods);
      if(periods)monthlyReading=relationshipMonths(periods,reading,pillars);
    }
    if(paidWealth){
      const {year,ranking,rows,outlook,daewoon}=report.calendar;
      const summary=el('section',null,'sr-summary');
      summary.append(el('h3','올해 재물운 한눈에 보기'));
      const highlights=el('dl',null,'sr-summary-moments');
      const cycle=daewoon?.cycles?.find(c=>c.from?.startsWith(String(year)+'-'));
      const change=rows.find(row=>row.month===ranking.expense[0]);
      const opportunity=rows.find(row=>row.month===ranking.opportunity[0]);
      const listed=[
        ['재물 기회',ranking.opportunity[0]+'월',opportunity?.label||opportunity?.basis],
        ['지출 주의',ranking.expense[0]+'월',change?.caution||change?.basis],
      ];
      if(cycle)listed.push(['대운 전환',cycle.from.slice(0,10),cycle.ganZhi+' 대운']);
      else if(outlook?.horizons?.length){
        const keyYear=outlook.horizons.at(-1).opportunity;
        if(keyYear)listed.push(['장기 재물 기회',keyYear+'년',outlook.years.find(y=>y.year===keyYear)?.basis]);
      }
      for(const [label,date,basis] of listed){
        const column=el('div');
        const value=el('dd',null,'sr-summary-date');
        if(['재물 기회','지출 주의'].includes(label))value.append(button(date,'sr-ranked-month',()=>openReportMonth(parseInt(date,10))));
        else value.textContent=date;
        column.append(el('dt',label),value);
        if(basis)column.append(el('dd',basis));
        highlights.append(column);
      }
      summary.append(highlights);
      if(opportunity&&rows.length===12&&rows.every(row=>Number.isFinite(row.score))){
        const score=Math.max(...rows.map(row=>row.score));
        const first=rows.filter(row=>row.score===score);
        if(opportunity.score===score&&first.length<rows.length){
          const rank=first.length>1?'공동 1위':'1위';
          const note=el('p',null,'sr-month-comparison-note');
          note.append(document.createTextNode(year+'년 내 달력에서 '),el('strong',opportunity.month+'월은 재물 기회 점수 '+rank),
            document.createTextNode('예요. '+score+'점은 이 열두 달을 비교한 명리 지표예요.'));
          summary.append(note);
        }
      }
      if(opportunity && opportunity.month===change?.month)
        summary.append(el('p',opportunity.month+'월은 두 항목에 함께 나와요. 수입을 만들 여지와 그 과정에서 내가 부담할 비용을 따로 읽었기 때문이에요. 제안이 있다면 받을 몫과 먼저 내야 할 몫을 나란히 보세요.'));
      else if(opportunity&&change)
        summary.append(el('p',opportunity.month+'월에는 새로 생긴 제안의 대가와 지급일을, '+change.month+'월에는 한 번 내는 비용과 매달 나가는 비용을 나누어 적어 보세요. 수입이 늘어나는 때와 손에 남는 때를 비교하기 쉬워져요.'));
      if(report.calendar.natal){
        const natal=el('details',null,'sr-evidence');
        natal.append(el('summary','내 재물운을 읽은 원국 근거'));
        for(const pillar of report.calendar.natal)natal.append(el('p',pillar.position+' · 겉 '+pillar.visible+' · 지장간 '+pillar.hidden.join('·')));
        if(report.calendar.internal?.length)natal.append(el('p','원국 안에서 맞물리는 글자 · '+report.calendar.internal.join(' / ')));
        if(!report.calendar.pillars?.hour&&report.known===false)natal.append(el('p','출생시간 미상으로 시주를 제외했어요.'));
        if(report.calendar.pillars&&(!report.calendar.pillars.month||!report.calendar.pillars.year))natal.append(el('p','출생 시각에 따라 달라지는 기둥은 제외했어요.'));
        summary.append(natal);
      }
      const glossary=wealthGlossary(report);
      if(glossary)summary.append(glossary);
      front.push(summary);
      if(report.calendar.assetGuide)choiceSection=assetReading(report.calendar.assetGuide);
      monthlyReading=wealthRanking(report.calendar);
    }
    const opening=el('section',null,'sr-paid-opening');
    if(openingLine)opening.append(el('h3',reading.name+(reading.id==='seohwa'?'가':'이')+' 먼저 짚은 한 문장'),el('p',openingLine,'sr-paid-conclusion'));
    opening.append(balance);
    contents.append(opening);
    window.TaekilPaidBrief?.append(contents,report.brief,'내 고민에서 먼저 볼 것');
    contents.append(...front,natalChart,book);
    for(const [index,chapter] of [report.first,...report.body].entries()){
      const page=paper(chapter,index,reading,openingLine);
      const evidence=page.querySelector('.sr-evidence');
      const addReading=node=>evidence?evidence.before(node):page.append(node);
      if(index===1){
        const advice=readingAdvice(reading.id,report.first,report.choice);
        if(advice)addReading(el('p',advice.practice));
        addReading(window.TaekilReportArt(reading.id));
      }
      if(index===0&&!paidWealth&&report.calendar?.judgment){
        const highlight=page.querySelector('.sr-highlight')||page.querySelector('h3');
        const judgment=wealthJudgment(report.calendar.judgment);
        if(report.calendar.ranking)highlight.after(wealthRanking(report.calendar),judgment);
        else highlight.after(judgment);
      }
      if(index===1&&report.calendar?.version>=6&&report.calendar.prior&&report.calendar.outlook?.years?.length&&report.calendar.rows?.length===12){
        const c=report.calendar,annual=c.outlook.years[0],summary=el('details',null,'sr-evidence');
        summary.append(el('summary','올해를 읽는 세 가지 단서'),el('h5','입춘을 지나 달라지는 기운'),
          el('p',c.prior.ganZhi+'년의 '+c.prior.basis+'에서 '+annual.ganZhi+'년의 '+annual.basis+'로 바뀌어요.'),
          el('h5','정미년과 내 원국의 관계'),el('p',annual.relations.join(' / ')||'정미와 직접 짝을 이루는 두 글자 관계는 확인되지 않아요. 십성의 변화에 무게를 두었어요.'),
          el('h5','반년씩 나눠 본 재물 기회'));
        for(const start of [0,6]){
          const best=c.rows.slice(start,start+6).reduce((a,b)=>a.score>=b.score?a:b);
          summary.append(el('p',(start?'하반기':'상반기')+'에서 기회 지표가 가장 높은 '+best.month+'월 · '+best.ganZhi+' · '+best.basis));
        }
        addReading(summary);
      }
      if(index===2){
        if(monthlyReading)addReading(monthlyReading);
        if(report.calendar?.rows?.length)addReading(calendarArticle(report.calendar));
      }
      if(paidWealth&&(index===3||index===4))addReading(wealthTimeline(report.calendar,index===3?'opportunity':'expense'));
      if(choiceSection&&index===(paidWealth?4:3))addReading(choiceSection.panel);
      if(index===5&&report.calendar?.outlook?.years?.length&&report.calendar.outlook.horizons?.length)addReading(wealthOutlook(report.calendar.outlook,report.calendar));
      if(index===5&&paidWealth&&report.calendar.outlook?.years?.length){
        const c=report.calendar,year=c.outlook.years[0],cycles=c.daewoon?.cycles||[];
        const active=cycles.find(v=>v.ganZhi===year.cycles?.[0]?.ganZhi),next=active&&cycles[cycles.indexOf(active)+1];
        const opportunity=c.rows[c.ranking.opportunity[0]-1],risk=c.rows[c.ranking.expense[0]-1];
        const recap=el('section',null,'sr-wealth-outlook sr-wealth-recap'),list=el('ol');
        const items=[report.first.highlight,opportunity.month+'월 · '+opportunity.basis+' — '+opportunity.label,
          risk.month+'월 · '+risk.basis+' — '+risk.caution,
          active&&next?.from?active.ganZhi+' 대운의 '+active.basis+'에서 '+next.from.slice(0,10)+' 이후 '+next.ganZhi+' 대운의 '+next.basis+'로 달라져요.':'대운 전환 시점은 미확인이에요. 확인한 세운으로 흐름을 읽었어요.',chapter.highlight];
        const labels=['타고난 재물 구조','올해의 재물 기회','신중함이 필요한 달','대운의 변화','10년 장기 흐름'];
        for(const [i,text] of items.entries()){
          const item=el('li');
          item.append(el('strong',labels[i]),el('p',text));
          list.append(item);
        }
        recap.append(el('h4','내 재물운에서 기억할 다섯 가지'),list);page.append(recap);
      }
      if(periods&&index===(report.topicVersion>=2?4:3))addReading(relationshipTimeline(periods,reading));
      if(periods&&index===5)addReading(relationshipYears(periods,reading));
      if(topic&&index===5){
        const recap=el('section',null,'sr-topic-recap');
        const list=el('ol');
        for(const [label,i] of report.topicVersion>=2?newSteps[reading.id]:topic.steps){
          const takeaway=report.body[i]?.highlight;
          if(!takeaway||takeaway===openingLine)continue;
          const item=el('li');
          item.append(el('strong',label),el('p',takeaway));
          list.append(item);
        }
        if(list.children.length){recap.append(el('h4','다 읽고 돌아볼 대목'),list);page.append(recap);}
      }
      if(index===0){
        const explanation=el('details',null,'sr-evidence sr-wealth-origin');
        explanation.append(el('summary','이 주제를 사주로 읽는 법'),guide.lastElementChild);
        page.append(explanation);
      }
      if(index===0){
        const first=el('details',null,'sr-paid-first');
        first.append(el('summary','첫 장 다시 읽기 · '+chapter.title),page);natalChart.append(first);
      }else {
        book.append(page);
        const monthDetail=page.querySelector('.sr-wealth-month-detail');
        if(monthDetail)book.append(monthDetail);
      }
    }
    const motif=window.TaekilReportGuide.dailyMotif({pair:natal.pillars?.day,theme:reading.topic});
    if(motif)contents.append(motif);
    contents.append(window.TaekilReportGuide.backCover(reading.id));
    const menu=toc({...reading,chapters:report.body.map(chapter=>chapter.title)},report.first,false,choiceSection?.heading);
    opening.after(menu);
    const cover=header(reading,report.choice,report.day||natal.pillars?.day,natal.known,paidWealth?report.calendar.year:true,report.profile);
    if(result.adminPreview)cover.querySelector('.sr-kicker').textContent+=' · 관리자용';
    const expiry=client.expiryNote(result.expiresAtMs);
    if(expiry)cover.querySelector('.sr-cover-text').append(expiry);
    show([cover,contents],{menu});
    bindPaidBook(contents,book,menu);
    bindChapterQuestions(result,reading,owner,contents);
    window.TaekilReportReview?.mount(body,reading.id,result);
    if(!result.adminPreview){
      if(recentPreview?.data.reading.id===reading.id)recentPreview=null;
      window.TaekilReportJourney?.paid(reading.id,body);
    }
    const title=cover.querySelector('h2');
    title.tabIndex=-1;
    title.focus({preventScroll:true});
    trackPaidPosition(result.id,reading,owner,menu,contents);
  }

  function appendMonthIndex(book,menu){
    const months=[];
    for(const page of book.querySelectorAll('.sr-wealth-month-detail > .sr-period-entry[id]')){
      const match=/^(?:wealth|topic)-month-([1-9]|1[0-2])$/.exec(page.id);
      if(!match)continue;
      const month=Number(match[1]);
      const number=Number(page.querySelector(':scope > .edition-page-number')?.textContent);
      const link=button(month+'월','sr-month-jump',()=>{
        if(!openReportMonth(month))jumpPeriod(page.id);
      });
      link.setAttribute('aria-controls',page.id);
      link.setAttribute('aria-label',month+'월 풀이'+(number?', '+number+'쪽':''));
      months.push(link);
    }
    if(!months.length)return;
    const index=el('div',null,'sr-month-index');
    index.setAttribute('role','group');
    index.setAttribute('aria-label','월별 풀이 바로가기');
    index.append(el('span','월별 풀이 바로가기','sr-month-index-title'),...months);
    menu.insertBefore(index,menu.querySelector(':scope > .edition-page-number'));
  }

  function bindPaidBook(contents,book,menu){
    const guide=window.TaekilReportGuide;
    const front=contents.querySelectorAll(':scope > :is(.sr-paid-opening,.sr-summary,.sr-toc,.report-guide-chapter,.report-personal-motif)');
    for(const section of front){
      const heading=section.querySelector('h3,h4');
      guide.sheet(section,heading?.textContent||'읽기 안내',{split:false});
    }
    for(const chapter of book.querySelectorAll(':scope > .sr-paper')){
      guide.sheet(chapter,chapter.querySelector('h3').textContent,{measured:true});
    }
    for(const month of book.querySelectorAll('.sr-wealth-month-detail > .sr-period-entry')){
      guide.sheet(month,month.querySelector('h4,h5,h6').textContent,{split:false});
    }
    guide.numberSheets(contents);
    appendMonthIndex(book,menu);
    const entries=contents.querySelectorAll('.sr-paper[id]');
    for(const [index,link] of [...menu.querySelectorAll('.sr-jump')].entries()){
      const target=link.matches('.sr-choice-shortcut')?contents.querySelector('#sr-choice-comparison'):entries[index];
      const page=target?.closest('.edition-leaf');
      const number=page?.querySelector(':scope > .edition-page-number')?.textContent;
      if(!number)continue;
      link.setAttribute('aria-controls',target.id);
      link.append(el('small',Number(number)+'쪽','edition-index-page'));
    }
  }

  async function renderPurchased(result,host,owner,autoGenerate,reading) {
    if(!accountStore.current(owner))return;
    clearGenerationTimers();
    if(result.state==='ready'){drawPurchased(result,host,owner,reading);return;}
    displayTitle(reading);
    const state={id:result.id,host,owner,reading};active=state;
    const stillCurrent=()=>active===state&&accountStore.current(owner);
    const panel=el('section',null,'sr-generation');
    const content=el('div',null,'sr-generation-copy');
    const heading=el('h2','리포트를 준비하고 있어요');
    const message=el('p',result.adminPreview?'관리자 계정을 확인했어요.':result.couponAccess||result.source==='coupon'?'리포트 이용권을 확인했어요.':'결제를 확인했어요.','sr-status');
    message.setAttribute('role','status');
    const meter=el('div',null,'sr-generation-meter');
    meter.hidden=true;
    const meterLine=el('div',null,'sr-generation-meter-label');
    const meterLabel=el('span','진행률');
    const eta=el('p',window.TaekilWriteEstimate(reading.id,0).text,'sr-generation-eta');
    const number=el('strong','0%');
    number.setAttribute('aria-hidden','true');
    const bar=el('progress');
    bar.max=100;bar.value=0;
    bar.setAttribute('aria-label','리포트 작성 진행률');
    meterLine.append(meterLabel,number);
    meter.append(meterLine,bar,eta);
    const after=el('p','개인 풀이 6장 · 읽기 안내 2장 · '+withName(reading)+' 채팅 상담 3회','sr-generation-next');
    const action=button('전체 리포트 만들기','sr-secondary sr-generation-action',generate);
    action.hidden=autoGenerate||result.state==='generating';
    content.append(heading,message,meter,after,action);
    panel.append(prepareWritingVisual(reading),content);
    show([panel]);
    if(autoGenerate&&result.state==='paid')void generate();
    if(result.state==='generating')watchCompletion(result.startedAtMs);

    function setProgress(percent) {
      if(!stillCurrent())return;
      meter.hidden=false;
      bar.value=percent;
      number.textContent=percent+'%';
    }
    function startProgress(startedAt=Date.now()) {
      clearInterval(progressTimer);
      writingFilm.hidden=false;
      heading.textContent=reading.name+(reading===defaultReading?'가':'이')+' 본편을 쓰고 있어요';
      setStatus(message,'고른 고민을 바탕으로 사주 풀이를 엮고 있어요.');
      eta.hidden=false;
      const initial=Math.min(Date.now(),Number.isFinite(startedAt)?startedAt:Date.now());
      const update=()=>{
        if(!stillCurrent()){clearInterval(progressTimer);return;}
        const elapsed=Date.now()-initial;
        const estimate=window.TaekilWriteEstimate(reading.id,elapsed);
        setProgress(Math.max(bar.value,estimate.percent));
        eta.textContent=estimate.text;
      };
      update();
      progressTimer=setInterval(update,450);
      return initial;
    }
    function showReady(ready) {
      clearGenerationTimers();
      pauseWritingFilm();
      heading.textContent='리포트가 완성됐어요';
      action.hidden=true;
      meterLabel.textContent='리포트 작성 완료';
      eta.hidden=true;
      bar.setAttribute('aria-label','리포트 작성 완료');
      setProgress(100);
      setStatus(message,'잠시 후 본편이 열려요.');
      setTimeout(()=>{if(stillCurrent())drawPurchased(ready,host,owner,reading);},650);
    }
    function offerRetry(text) {
      clearGenerationTimers();
      pauseWritingFilm();
      meter.hidden=true;
      heading.textContent='리포트를 이어서 준비할 수 있어요';
      setStatus(message,text);
      action.textContent='작성 상태 다시 확인';
      action.hidden=false;
    }
    function watchCompletion(startedAt) {
      const initial=startProgress(startedAt);
      const poll=async()=>{
        if(!stillCurrent())return;
        try{
          const latest=await request(reading,{operation:'open',id:state.id},owner);
          if(!stillCurrent())return;
          if(latest.state==='ready'){showReady(latest);return;}
          if(latest.state!=='generating'||Date.now()-initial>155000){
            offerRetry(latest.state==='paid'?'본편 작성이 아직 끝나지 않았어요. 작성 상태를 다시 확인해 주세요.':'내 기록에서 리포트 상태를 다시 확인해 주세요.');
            return;
          }
        }catch{}
        if(!stillCurrent())return;
        if(Date.now()-initial<=155000)statusTimer=setTimeout(poll,5500);
        else offerRetry('작성 상태를 바로 확인하지 못했어요. 잠시 뒤 다시 확인해 주세요.');
      };
      statusTimer=setTimeout(poll,5500);
    }

    async function generate(){
      if(action.disabled||!stillCurrent())return;
      clearTimeout(statusTimer);
      action.disabled=true;
      action.hidden=true;
      let hiddenForConsent=false;
      let loading=false;
      try{
        const latest=await request(reading,{operation:'open',id:state.id},owner);
        if(!stillCurrent())return;
        if(latest.state==='ready'){showReady(latest);return;}
        if(latest.state==='generating'){watchCompletion(latest.startedAtMs);return;}
        if(latest.state!=='paid')throw Error('현재 열람할 수 없는 리포트예요. 내 기록에서 결제 상태를 확인해 주세요.');
        dialog.close();
        hiddenForConsent=true;
        const agreed=await window.TaekilPrivacy.confirmAI(host);
        if(!stillCurrent()||!host.closest('.view')?.classList.contains('visible')){if(active===state)active=null;return;}
        dialog.showModal();
        hiddenForConsent=false;
        if(!agreed){
          if(!result.adminPreview)window.TaekilReportJourney?.event(reading.id,'consent');
          offerRetry('AI 이용에 동의하면 전체 리포트를 만들 수 있어요. 저장한 리포트는 내 기록에서 다시 열 수 있어요.');
          action.textContent='동의하고 작성 시작하기';
          return;
        }
        loading=true;
        bar.value=0;
        startProgress();
        const generated=await request(reading,{operation:'generate',id:state.id},owner,150000);
        if(stillCurrent()){
          if(generated.state==='ready')showReady(generated);
          else if(generated.state==='generating')watchCompletion(generated.startedAtMs);
          else offerRetry('작성 상태를 다시 확인해 주세요.');
        }
      }catch(error){
        if(stillCurrent()){
          if(hiddenForConsent&&host.closest('.view')?.classList.contains('visible'))dialog.showModal();
          offerRetry(loading&&['TimeoutError','AbortError'].includes(error.name)?'작성 상태를 바로 확인하지 못했어요. 잠시 뒤 이 화면이나 내 기록에서 다시 확인해 주세요.':error.message);
        }
      }finally{action.disabled=false;}
    }
  }

  function bindChapterQuestions(result,reading,owner,contents){
    const {report}=result;
    if(!(result.questionsLeft>0&&report.profile))return;
    const chapters=[report.first,...report.body];
    const pick=el('select');
    pick.setAttribute('aria-label','질문할 장');
    chapters.forEach((chapter,i)=>pick.add(new Option((i+1)+'장 · '+chapter.title,String(i))));
    const drawer=el('div',null,'sr-question-drawer');
    drawer.setAttribute('role','group');
    drawer.setAttribute('aria-label','리포트 질문 준비');
    drawer.id='sr-chapter-question';
    drawer.hidden=true;
    function hide(restore=false){
      drawer.hidden=true;
      toggle.setAttribute('aria-expanded','false');
      if(restore)toggle.focus({preventScroll:true});
    }
    const toggle=button('질문','sr-question-toggle',()=>{
      if(!drawer.hidden){hide();return;}
      const edge=toolbar.getBoundingClientRect().bottom+Math.min(dialog.clientHeight/4,128);
      const current=[...contents.querySelectorAll('.sr-paper[id]')].reverse()
        .find(node=>node.getClientRects().length&&node.getBoundingClientRect().top<=edge);
      pick.value=current?.id.split('-').at(-1)||'0';
      drawer.hidden=false;
      toggle.setAttribute('aria-expanded','true');
    });
    toggle.setAttribute('aria-controls',drawer.id);
    toggle.setAttribute('aria-expanded','false');
    const ask=button(reading.name+'에게 묻기','sr-ask',()=>{
      const index=Number(pick.value);
      if(chapters[index])followup(result,chapters[index],index-1,owner,reading);
    });
    drawer.append(el('p','리포트 전용 질문 '+result.questionsLeft+'회 남음 · 전송할 때 차감돼요.'),pick,ask);
    const end=el('div',null,'sr-last-question');
    const final=chapters[chapters.length-1];
    end.append(el('p','리포트 전용 질문 '+result.questionsLeft+'회 남음 · 전송 전 수정할 수 있어요.'),
      button('마지막 장을 '+reading.name+'에게 물어보기','sr-secondary',()=>{
        if(accountStore.current(owner))followup(result,final,chapters.length-2,owner,reading);
      }));
    body.append(end);
    tocControl.after(toggle,drawer);
    const dismiss=event=>{
      if(!drawer.hidden&&!toggle.contains(event.target)&&!drawer.contains(event.target))hide();
    };
    const events=new AbortController(),options={signal:events.signal};
    dialog.addEventListener('click',dismiss,options);
    dialog.addEventListener('focusin',dismiss,options);
    dialog.addEventListener('pointerdown',dismiss,options);
    clearChapterQuestions=()=>{
      events.abort();
      drawer.remove();
      toggle.remove();
      clearChapterQuestions=dismissQuestionDrawer=null;
    };
    dismissQuestionDrawer=()=>{if(drawer.hidden)return false;hide(true);return true;};
  }

  async function followup(result,chapter,index,owner,reading) {
    if(!accountStore.current(owner))return;
    close();
    goTo('home');
    if(by('aiChatPanel').style.display==='flex')by('consultationExit').click();
    fillAiChatDateSelects();
    const {profile}=result.report;
    for(const [id,value] of Object.entries({Year:profile.y,Month:profile.m,Day:profile.d,CalType:profile.calType,
      Hour:profile.hourValue,Gender:profile.gender,ProfileName:'나',Relation:'본인',CompareProfile:'',CompareProfile2:''})){
      by('aiChat'+id).value=value;
    }
    by('aiChatLeap').checked=profile.isLeap;
    await startAiChat({source:'free-report',paidReport:true,consultantId:reading.id});
    if(!accountStore.current(owner)||window.__aiConsultantId!==reading.id||by('aiChatPanel').style.display!=='flex')return;
    window.__seohwaReportSession={owner,id:result.id,chapter:index,conversationId:window.__aiConversationId,reading};
    window.TaekilSeohwaReport.setBalance(result.questionsLeft);
    const takeaway=chapter.highlight||chapter.title;
    prepareAiQuestion('리포트에서 “'+takeaway+'”라고 읽었어요. 제 상황에서 먼저 할 일과 미뤄도 되는 일을 하나씩 짚어 주세요.');
  }

  async function reopen(id,owner,status,reading) {
    if(libraryOpen?.id===id&&libraryOpen.reading===reading&&accountStore.current(libraryOpen.owner))return;
    const attempt={id,reading,owner};
    libraryOpen=attempt;
    const visible=()=>libraryOpen===attempt&&accountStore.current(owner)&&by('view-history').classList.contains('visible')&&
      by('historyReportsPanel').classList.contains('active');
    setStatus(status,reading.name+' 리포트를 불러오고 있어요.');
    try{
      const result=await request(reading,{operation:'open',id,allowResume:true},owner);
      if(!visible())return;
      if(result.state==='resume'){client.showResume(status,result,pendingKey(reading),undefined,reading.topic);return;}
      if(result.state==='pending'){setStatus(status,client.pendingMessage(result));return;}
      if(result.state==='expired'){setStatus(status,client.expiryMessage);return;}
      if(!['paid','ready','generating'].includes(result.state)) throw Error('현재 열 수 있는 리포트가 아니에요. 결제 상태를 확인해 주세요.');
      if(accountStore.getItem(pendingKey(reading))===id)accountStore.removeItem(pendingKey(reading));
      setStatus(status,result.adminPreview?'관리자 리포트를 열었어요.':'결제한 리포트를 열었어요.');
      await renderPurchased(result,by('seohwaLibrary'),owner,false,reading);
    }catch(error){if(visible())setStatus(status,error.message);}
    finally{if(libraryOpen===attempt)libraryOpen=null;}
  }
  async function list() {
    const owner=accountStore.snapshot();
    if(!owner.owner){openAuthModal();return;}
    libraryOpen=null;
    const version=++loadingLibrary, trigger=by('loadSeohwaReports');
    trigger.disabled=true;
    const current=()=>accountStore.current(owner)&&version===loadingLibrary;
    setStatus(libraryStatus,'구매한 리포트를 불러오고 있어요.');
    try{
      const {reports}=await request(null,{operation:'list'},owner);
      if(!current())return;
      const rows=reports.map(record=>{
        const date=new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeZone:'Asia/Seoul'}).format(record.createdAtMs);
        const reading=catalog.forId(record.consultantId);
        const row=button(reading.name+' · '+(reading.stories[record.choice]?.label||reading.label)+' · '+date+(record.adminPreview?' · 관리자용':''),
          'sr-library-button',()=>reopen(record.id,owner,libraryStatus,reading));
        const expiry=client.libraryExpiry(record.expiresAtMs);
        if(expiry)row.append(expiry);
        return row;
      });
      for(const reading of catalog.all){
        const pending=accountStore.getItem(pendingKey(reading));
        if(pending&&!reports.some(item=>item.id===pending&&item.consultantId===reading.id))rows.unshift(button(reading.title+' 결제 상태 확인','sr-library-button',()=>reopen(pending,owner,libraryStatus,reading)));
      }
      library.replaceChildren(...rows);
      setStatus(libraryStatus,reports.length?'최근 리포트부터 표시해요.':'저장한 리포트가 아직 없어요.');
    }catch(error){if(current())setStatus(libraryStatus,error.message);}
    finally{if(current())trigger.disabled=false;}
  }
  async function checkCheckoutReturn() {
    if(!returnView.classList.contains('visible'))return;
    if(active?.host===returnHost&&accountStore.current(active.owner))return;
    const owner=accountStore.snapshot();
    if(returnAttempt&&accountStore.current(returnAttempt.owner))return;
    returnAuth.hidden=true;
    returnRetry.hidden=true;
    const url=new URL(location.href);
    const reading=readingAtReturn(url);
    by('seohwaReturnName').textContent=reading.title;
    returnLink.href='#topic-'+reading.topic;
    returnLink.textContent=reading.name+' 이야기로 돌아가기';
    if(!owner.owner){
      if(firebaseReady&&!firebaseAuthReady)return;
      setStatus(returnStatus,'결제하신 계정으로 로그인하면 리포트 준비를 이어갈 수 있어요.');
      returnAuth.hidden=false;
      return;
    }
    const orderId=url.searchParams.get(reading===defaultReading?'seohwaOrder':'reportOrder');
    const pending=accountStore.getItem(pendingKey(reading));
    const payload=orderId?{operation:'checkout-status',orderId}:{operation:'open',id:pending,allowResume:true};
    if(!orderId&&!pending){
      setStatus(returnStatus,'이 결제 주소에서 주문을 찾지 못했어요. 이미 구매한 리포트는 내 기록에서 열 수 있어요.');
      return;
    }
    const attempt={owner};
    returnAttempt=attempt;
    const current=()=>returnAttempt===attempt&&accountStore.current(owner)&&returnView.classList.contains('visible');
    const started=Date.now();
    setStatus(returnStatus,'페이앱의 결제 결과를 확인하고 있어요. 확인되면 이 화면에서 리포트가 시작돼요.');
    try{
      while(current()){
        const result=await request(reading,payload,owner);
        if(!current())return;
        if(['paid','generating','ready'].includes(result.state)){
          if(orderId&&accountStore.getItem(pendingKey(reading))===result.id)accountStore.removeItem(pendingKey(reading));
          setStatus(returnStatus,result.state==='ready'?'완성된 리포트를 다시 열 수 있어요.':'결제가 확인됐어요. 리포트 준비를 이어갈 수 있어요.');
          returnRetry.textContent='리포트 다시 열기';
          await renderPurchased(result,returnHost,owner,true,reading);
          return;
        }
        if(['cancelled','refunded','partially_refunded','superseded'].includes(result.state)){
          setStatus(returnStatus,'이 주문으로 열람할 수 있는 리포트가 없어요. 페이앱의 결제 내역을 확인해 주세요.');
          return;
        }
        if(result.state==='expired'){
          setStatus(returnStatus,client.expiryMessage);
          return;
        }
        if(result.state!=='pending'&&result.state!=='resume')throw new Error('결제 상태를 확인하지 못했어요.');
        if(result.waiting==='deposit'){
          setStatus(returnStatus,'가상계좌 입금 확인을 기다리고 있어요. 입금이 확인되면 이 화면에서 리포트가 열려요.');
          break;
        }
        if(Date.now()-started>=30000){
          setStatus(returnStatus,'승인 결과가 아직 도착하지 않았어요. 결제 알림을 받았다면 다시 결제하지 마세요. 상태를 다시 조회하거나 내 리포트에서 확인해 주세요.');
          break;
        }
        await new Promise(resolve=>setTimeout(resolve,2500));
      }
    }catch(error){
      if(current())setStatus(returnStatus,error.message||'결제 상태를 확인하지 못했어요.');
    }finally{
      if(current())returnRetry.hidden=false;
      if(returnAttempt===attempt)returnAttempt=null;
    }
  }
  // Older PayApp receipts pointed to the archive. Normalize before the router starts.
  const returnUrl=new URL(location.href);
  if((returnUrl.searchParams.get('seohwaReport')==='1'||catalog.forId(returnUrl.searchParams.get('featuredReport')))&&(!returnUrl.hash||returnUrl.hash==='#history')){
    returnUrl.hash='seohwa-report';
    history.replaceState(history.state,'',returnUrl);
  }
  by('loadSeohwaReports').addEventListener('click',()=>list());
  returnRetry.addEventListener('click',()=>{
    returnRetry.textContent='결제 상태 다시 확인';
    void checkCheckoutReturn();
  });
  returnAuth.addEventListener('click',()=>openAuthModal('reports'));
  returnLink.addEventListener('click',event=>{
    event.preventDefault();
    goTo(returnLink.hash.slice(1));
  });
  window.addEventListener('DOMContentLoaded',()=>{
    void checkCheckoutReturn();
    if(firebaseReady&&!firebaseAuthReady)void firebaseAuthSettled.then(checkCheckoutReturn);
  },{once:true});
  new MutationObserver(()=>{
    if(returnView.classList.contains('visible'))void checkCheckoutReturn();
    else {
      returnAttempt=null;
      if(active?.host===returnHost)close();
      const url=new URL(location.href);
      if(url.hash!=='#seohwa-report'&&(url.searchParams.get('seohwaReport')==='1'||url.searchParams.has('featuredReport'))){
        url.searchParams.delete('seohwaReport');
        url.searchParams.delete('seohwaOrder');
        url.searchParams.delete('featuredReport');
        url.searchParams.delete('reportOrder');
        history.replaceState(history.state,'',url);
      }
    }
  }).observe(returnView,{attributes:true,attributeFilter:['class']});
  window.addEventListener('taekilso:authChanged',()=>{
    const next=accountStore.owner();
    if(next===accountOwner){void checkCheckoutReturn();return;}
    accountOwner=next;
    recentPreview=null;
    returnAttempt=null;
    if(active&&!accountStore.current(active.owner))close();
    window.__seohwaReportSession=null;
    loadingLibrary++; library.replaceChildren(); by('loadSeohwaReports').disabled=false;
    libraryStatus.textContent='구매한 리포트를 여기서 다시 읽을 수 있어요.';
    void checkCheckoutReturn();
  });

  function session() {
    const locked=window.__seohwaReportSession;
    return locked && locked.conversationId===window.__aiConversationId && window.__aiConsultantId===locked.reading.id &&
      accountStore.current(locked.owner) ? locked : null;
  }
  function setBalance(count) {
    const linked=session();
    if(linked)by('aiChatStatus').textContent=linked.reading.name+' 리포트 상담 '+count+'회 남음';
  }
  function showChatAccess(reading,message){
    if(!reading||by('aiChatWindow').querySelector('[data-report-chat-access]'))return;
    const note=appendAiChatMessage('system-note',message||reading.name+'에게는 해당 리포트에 포함된 채팅 상담 3회를 사용할 수 있어요.');
    note.dataset.reportChatAccess='';
    const links=el('div',null,'sr-chat-access');
    links.append(button('리포트 첫 장 보기','sr-secondary',()=>goTo('topic-'+reading.topic)),
      button('구매한 리포트 보기','sr-secondary',openReportHistory));
    note.append(links);
  }
  function recordScope() {
    const linked=session();
    if(!linked)return {};
    return linked.reading===defaultReading?{seohwaReportId:linked.id,seohwaChapter:linked.chapter}:
      {featuredReportId:linked.id,featuredReportChapter:linked.chapter};
  }
  function restoreScope(record,owner) {
    const reading=catalog.forId(record.consultantId);
    const legacy=reading===defaultReading;
    const id=legacy?record.seohwaReportId:record.featuredReportId;
    window.__seohwaReportSession=reading&&/^[a-f0-9]{64}$/.test(id)
      ? {owner,reading,id,chapter:legacy?record.seohwaChapter:record.featuredReportChapter,conversationId:record.id}:null;
  }
  async function showRestoredBalance() {
    const linked=session();
    if(!linked){showChatAccess(catalog.forId(window.__aiConsultantId));return;}
    const status=by('aiChatStatus');
    status.textContent=linked.reading.name+' 리포트 상담 · 남은 횟수 확인 중';
    try{
      const data=await request(linked.reading,{operation:'open',id:linked.id},linked.owner);
      if(session()===linked&&Number.isInteger(data.questionsLeft)&&status.textContent.endsWith('확인 중'))setBalance(data.questionsLeft);
    }catch{
      if(session()===linked&&status.textContent.endsWith('확인 중')){
        status.textContent=linked.reading.name+' 리포트 상담 · 내 기록에서 이용 상태 확인';
        showChatAccess(linked.reading,'내 기록에서 구매한 리포트의 이용 상태를 확인해 주세요.');
      }
    }
  }
  function shouldResume() {
    let resume=waitingLogin;
    waitingLogin=false;
    try{
      resume=resume||sessionStorage.getItem(restoreKey);
      if(resume)sessionStorage.removeItem(restoreKey);
    }catch{}
    return resume==='coupon'?'coupon':resume==='1';
  }
  function focusCheckoutAfterLogin(method) {
    if(!dialog.open||!active?.owner.owner||!accountStore.current(active.owner))return;
    if(active.previewPending)return;
    const status=body.querySelector('.sr-gate .sr-status');
    const methods=body.querySelector('.sr-access-methods');
    if(!methods||!status)return;
    const coupon=methods.querySelector('.report-coupon-use');
    if(method==='coupon'&&coupon){
      coupon.open=true;
      coupon.querySelector('summary').focus({preventScroll:true});
      coupon.scrollIntoView({block:'center',behavior:'instant'});
      return;
    }
    setStatus(status,'로그인됐어요. 결제하거나 리포트 쿠폰을 사용할 수 있어요.');
    methods.focus({preventScroll:true});
    methods.scrollIntoView({block:'center',behavior:'instant'});
  }
  window.TaekilSeohwaReport={openPreview,resumeOffer,closeReader:close,session,setBalance,recordScope,restoreScope,showChatAccess,showRestoredBalance,shouldResume,restoreGuestCheckout};
})();
