(() => {
  'use strict';
  const field = id => document.getElementById(id);
  const endpoint = 'https://taekilso-api-jhqz3vlila-du.a.run.app/api/relationship-report';
  const price = 7900;
  const checkout = window.TaekilCheckout;
  const client = window.TaekilAccountReport;
  const decision = window.TaekilReportDecision;
  const pendingKey = 'taekilso_pending_relationship_report';
  const view = field('view-relationship-report');
  const entry = field('relationshipEntry');
  const form = field('relationshipReportForm');
  const formTitle = form.querySelector('h2');
  const formStep = form.querySelector('.relationship-form-step');
  const formSubmit = form.querySelector('[type="submit"]');
  const formBack = form.querySelector('[data-relationship-back]');
  const entryNote = form.querySelector('[data-relationship-entry-note]');
  const screens = [...form.querySelectorAll('[data-relationship-screen]')];
  const entryTitles = ['내 생년월일을 알려주세요','상대방의 생년월일을 알려주세요','두 분의 정보를 확인해 주세요'];
  const review = field('relationshipReview');
  const output = field('relationshipReportOutput');
  const formError = field('relationshipFormError');
  const purchaseStatus = field('relationshipPurchaseStatus');
  const example = field('relationshipExample');
  const samplePage = window.TaekilPaidPageSample('relationship');
  example.before(samplePage);
  const library = field('relationshipLibraryList');
  const libraryStatus = field('relationshipLibraryStatus');
  const libraryButton = field('relationshipLoadLibrary');
  const buyButton = field('buyRelationshipReport');
  const paymentCopy = buyButton.closest('[data-relationship-payment-copy]');
  const purchaseFolios=window.TaekilPurchaseFolios('relationship');
  const offerPrice=el('p','','relationship-journey-price');
  offerPrice.append(el('strong','7,900원'),el('span','1회 결제 · 자동 갱신 없음'));
  paymentCopy.querySelector('[data-checkout-paused]').before(purchaseFolios,offerPrice);
  window.TaekilReportCoupons.previewPrice(buyButton,null);
  window.TaekilReportCoupons.previewPrice(offerPrice.firstElementChild,price);
  const showOffer=()=>{
    offerPrice.tabIndex=-1;
    offerPrice.focus({preventScroll:true});
    offerPrice.scrollIntoView({block:'center',behavior:'instant'});
  };
  let returnPoint=null;
  function rememberPair(){
    returnPoint={comparison,token:accountStore.snapshot(),at:Date.now()};
  }
  window.TaekilRelationshipResume=()=>{
    if(!returnPoint||!comparison||comparison!==returnPoint.comparison||review.hidden||paymentCopy.hidden||
      !accountStore.current(returnPoint.token)||Date.now()-returnPoint.at>=86400000)return false;
    goTo('relationship-report');
    showOffer();
    return true;
  };
  const adminButton = el('button',client.adminLabel,'btn btn-primary');
  adminButton.type='button';
  const people = ['Mine','Partner'].map(role => ({
    birth:field('relationship'+role+'Date'),
    calendar:field('relationship'+role+'Calendar'),
    leap:field('relationship'+role+'Leap')
  }));
  let comparison = null;
  let entryStep = 0;
  let owner = accountStore.owner();
  let listVersion = 0;

  function el(tag,text,className) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function label(person) {
    return `${person.day}(${person.hanja}) · ${person.stem} / ${person.branch}`;
  }

  function entries(title, items) {
    const section = el('section');
    section.append(el('h4',title));
    const list = el('dl');
    for(const item of items) list.append(el('dt',item.title),el('dd',item.detail));
    section.append(list);
    return section;
  }

  function readingLink(text,heading,className='relationship-copy'){
    const button=el('button',text,className);
    button.type='button';
    button.addEventListener('click',()=>{
      heading.tabIndex=-1;
      heading.focus({preventScroll:true});
      heading.scrollIntoView({block:'start',behavior:'instant'});
    });
    return button;
  }

  function indexRow(list,heading,links){
    const row=el('li');
    const button=readingLink('',heading,'relationship-index-link');
    button.append(el('span',String(list.children.length+1).padStart(2,'0')),el('span',heading.textContent));
    button.addEventListener('click',()=>{
      list.querySelector('[aria-current]')?.removeAttribute('aria-current');
      button.setAttribute('aria-current','location');
    });
    links.push([button,heading]);
    row.append(button);
    list.append(row);
  }

  function chapterGuide(report,picker,links) {
    const section=el('section','','relationship-chapters');
    const title=el('h4','상황별로 읽는 두 사람의 관계');
    const list=el('ol','','relationship-topic-index');
    picker.append(title,el('p','두 사람의 일주를 바탕으로 풀어낸 '+report.chapters.length+'가지 장면이에요. 지금 마음에 걸리는 일부터 골라보세요.'),list);
    for(const chapter of report.chapters){
      const panel=el('section','','relationship-chapter');
      const heading=el('h5',chapter.title);
      heading.tabIndex=-1;
      indexRow(list,heading,links);
      panel.append(heading,el('p',chapter.scene),el('p',chapter.reading));
      const dialogue=el('div','','relationship-dialogue');
      let opening;
      for (const [speaker,line] of [['본인',chapter.first],['상대방',chapter.second]]) {
        const quote=el('blockquote'), text=el('p',line);
        quote.append(el('b',speaker),text);
        dialogue.append(quote);
        if (!opening) opening=text;
      }
      const controls=el('div','','relationship-copy-controls');
      controls.append(...copyControl(opening,chapter.first));
      dialogue.append(controls);
      const action=el('p','','relationship-next-step');
      action.append(el('strong','함께 해볼 일'),document.createTextNode(' '+chapter.action));
      panel.append(dialogue,action);
      const basis=report.evidence[chapter.basis];
      if (basis) {
        const reason=el('details','','relationship-scene-basis');
        reason.append(el('summary','풀이 근거 보기'),el('p',basis.title+' · '+basis.detail));
        panel.append(reason);
      }
      panel.append(readingLink('다른 장면 고르기',title,'relationship-copy relationship-return'));
      section.append(panel);
    }
    return section;
  }

  function copyControl(quote,line) {
    const button=el('button','내가 건넬 말 복사','relationship-copy');
    button.type='button';
    const status=el('span','','relationship-copy-status');
    status.setAttribute('role','status');
    button.addEventListener('click',async()=>{
      status.textContent='';
      try {
        await navigator.clipboard.writeText(line);
        status.textContent='복사했어요.';
      } catch (_) {
        const selection=window.getSelection();
        if (!selection) { status.textContent='본인의 말을 길게 눌러 복사해 주세요.'; return; }
        const range=document.createRange();
        range.selectNodeContents(quote);
        selection.removeAllRanges();
        selection.addRange(range);
        status.textContent='본인의 말을 선택했어요. 복사를 눌러 주세요.';
      }
    });
    return [button,status];
  }

  function pillarComparison(report) {
    const section=el('section','','relationship-pillar-comparison');
    section.append(el('h4','두 사람의 풀이 기준'));
    const pair=el('table','','relationship-pair-table');
    pair.setAttribute('aria-label','두 사람의 일주와 오행');
    const head=pair.createTHead().insertRow();
    for(const label of ['비교 기준','본인','상대방']){
      const th=el('th',label);th.scope='col';head.append(th);
    }
    const body=pair.createTBody();
    const fields=[
      ['태어난 날',person=>person.day+' ('+person.hanja+')'],
      ['의견을 꺼낼 때',person=>person.stem+' 기운'],
      ['일상에서 맞추는 속도',person=>person.branch+' 기운']
    ];
    for(const [label,value] of fields){
      const row=body.insertRow(),th=el('th',label);
      th.scope='row';row.append(th);
      for(const person of report.people)row.append(el('td',value(person)));
    }
    section.append(pair);
    const summary=el('ul');
    for(const basis of report.evidence)summary.append(el('li',basis.title+' · '+basis.relation));
    section.append(summary,el('p','두 분이 태어난 날의 위 글자(일간)와 아래 글자(일지)를 나누어 비교했어요.'));
    return section;
  }

  function reportCard(report,expiresAtMs,example = false) {
    const card = el('article','','relationship-reading report-sheet report-reading-shell');
    card.dataset.edition=example?'example':'personal';
    card.append(el('p',example?'공개 예시 · 가상의 두 사람':'내 리포트 · 두 사람 관계','report-folio'),el('h3','두 사람 관계 리포트'));
    const expiry=client.expiryNote(expiresAtMs);
    if(expiry)card.append(expiry);
    const links=[];
    if(!example)window.TaekilPaidBrief?.append(card,report.brief,'두 사람이 먼저 맞춰 볼 것');
    const intro=el('div','','relationship-first-page');
    const conversationTitle=el('h4','지금 꺼내고 싶은 말');
    const conversations=el('ol','','relationship-topic-index');
    intro.append(el('p',report.summary,'relationship-summary'));
    if(report.conversations.length)intro.append(conversationTitle,conversations);
    const comparison=pillarComparison(report);
    card.append(intro,comparison,entries('잘 맞는 점',report.strengths),entries('자주 엇갈릴 수 있는 상황',report.friction));
    if(report.chapters?.length){
      const picker=el('section','','relationship-situations');
      card.append(picker,chapterGuide(report,picker,links));
      intro.append(readingLink('상황별 풀이 '+report.chapters.length+'가지 보기',picker.querySelector('h4')));
    }
    const practice = el('section');
    const practiceTitle=el('h4','실제로 써볼 대화');
    practice.append(practiceTitle);
    card.append(practice);
    report.conversations.forEach((conversation,index) => {
      const scene = el('div','','relationship-dialogue');
      const heading=el('h5',conversation.title);
      scene.append(heading);
      indexRow(conversations,heading,links);
      const guide=decision.conversationGuide(report,index);
      if (guide) scene.append(el('p',guide.useWhen,'relationship-use-when'));
      let openingLine;
      for(const [speaker,line] of [['본인',conversation.first],['상대방',conversation.second]]) {
        const quote = el('blockquote');
        const text=el('p',line);
        quote.append(el('b',speaker),text);
        scene.append(quote);
        if (!openingLine) openingLine=text;
      }
      if (guide) {
        const agreement=el('p','','relationship-agreement');
        agreement.append(el('strong','대화 끝에 정할 것'),document.createTextNode(' '+guide.agree));
        scene.append(agreement);
        if (guide.basis) {
          const reason=el('details','','relationship-scene-basis');
          reason.append(el('summary','이 대화의 사주 근거'),el('p',guide.basis.title+' · '+guide.basis.detail));
          scene.append(reason);
        }
      }
      const controls=el('div','','relationship-copy-controls');
      controls.append(...copyControl(openingLine,conversation.first));
      scene.append(controls);
      const page=index===0?practice:el('section');
      if(index>0)card.append(page);
      page.className='relationship-practice';
      page.append(scene);
      if(index===report.conversations.length-1)page.append(el('p',report.nextStep,'relationship-next-step'));
      page.append(readingLink('다른 대화 고르기',conversationTitle,'relationship-copy relationship-return'));
    });
    if(!report.conversations.length)practice.append(el('p',report.nextStep,'relationship-next-step'));
    const evidence = el('details');
    evidence.append(el('summary','풀이에 사용한 계산 근거'),
      el('p','본인 '+label(report.people[0])+' · 상대방 '+label(report.people[1]),'relationship-pillars'),
      entries('두 사람의 오행 비교',report.evidence.map(item=>({...item,detail:item.relation+' · '+item.detail}))),
      el('p',report.note,'relationship-method'));
    if(report.routine?.length){
      const routine=entries('4주 동안 함께 해볼 일',report.routine);
      card.append(routine);
      if(!example&&report.routine.length===4){
        const next=el('section','','relationship-practice');
        const remaining=el('dl');
        remaining.append(...[...routine.querySelector('dl').children].slice(4));
        next.append(el('h5','함께 해본 뒤 돌아보기'),remaining);
        card.append(next);
      }
    }
    const motif=window.TaekilReportGuide.dailyMotif({pair:report.people[0].hanja,theme:'relationship',heading:'h4'});
    if(motif)card.append(motif);
    card.append(evidence);
    const chapters=[...card.querySelectorAll(':scope > section > h4')];
    const index=window.TaekilReportGuide.documentIndex(chapters,{
      '잘 맞는 점':'두 사람이 편안함을 느끼는 행동과 그 이유를 읽어요.',
      '자주 엇갈릴 수 있는 상황':'같은 말이 다르게 들리는 순간을 살펴봐요.',
      '상황별로 읽는 두 사람의 관계':'연락과 약속 등 일상의 장면을 두 사람의 입장에서 풀어요.',
      '실제로 써볼 대화':'먼저 건넬 말과 그다음에 함께 정할 일을 읽어요.',
      '4주 동안 함께 해볼 일':'한 주씩 두 사람이 실천해 볼 일을 정리해요.'
    });
    intro.after(index);
    const contents=index.querySelector('h3');
    for(const link of card.querySelectorAll('.relationship-return')){
      const back=el('div','','relationship-return-links');
      link.replaceWith(back);
      back.append(link,readingLink('목차로',contents));
    }
    if (!example) {
      card.append(consultationButton('본인 ' + label(report.people[0]) + ' · 상대방 ' + label(report.people[1])));
      window.TaekilReportGuide.bindComparisonBook(card,'relationship','relationship-report-couple.webp');
      index.querySelectorAll('li button').forEach((button,i)=>links.push([button,chapters[i]]));
      for(const [button,heading] of links){
        const number=heading.closest('.edition-leaf')?.querySelector(':scope > .edition-page-number')?.textContent;
        if(number)button.append(el('small',Number(number)+'쪽','edition-index-page'));
      }
    }
    return card;
  }

  function consultationButton(pillars, profile) {
    const button = el('button','이 결과로 AI 상담하기','relationship-copy');
    button.type = 'button';
    button.addEventListener('click', () =>
      window.TaekilGuidedConsultation.fromRelationship(button, pillars, profile));
    return button;
  }

  example.addEventListener('toggle', async () => {
    if (!example.open || example.dataset.loaded) return;
    example.dataset.loaded='loading';
    const status=field('relationshipExampleStatus');
    status.textContent='가상 사주 예시를 불러오고 있어요.';
    try {
      const response=await fetch('/content/relationship-report-example.json');
      if (!response.ok) throw new Error('예시를 불러오지 못했어요.');
      const data=await response.json();
      status.textContent='가상의 두 사람에게 같은 계산 방식을 적용한 예시예요.';
      field('relationshipExampleBody').replaceChildren(reportCard(data,undefined,true),readingStart('내 두 사람의 리포트 보기'));
      example.dataset.loaded='yes';
    } catch (_) {
      status.textContent='예시를 불러오지 못했어요. 접었다가 다시 열어 주세요.';
      delete example.dataset.loaded;
    }
  });

  // Expanding the example above a personal result can move it down by an entire book.
  window.TaekilReportGuide.openExampleWhenVisible(example,()=>review.hidden&&!output.childElementCount);
  const sampleTitle=samplePage.querySelector('h3');
  sampleTitle.tabIndex=-1;
  sampleTitle.classList.add('paid-edition-jump-target');
  const sampleJump=el('button','가상 풀이 예시 보기','relationship-copy');
  sampleJump.type='button';
  sampleJump.addEventListener('click',()=>{
    sampleTitle.focus({preventScroll:true});
    sampleTitle.scrollIntoView({block:'start'});
  });
  const links=el('div','','relationship-copy-controls');
  field('relationshipPillars').after(links);
  const edit=el('button','입력한 정보 수정','relationship-copy');
  edit.type='button';
  edit.addEventListener('click',()=>openEntry(0));
  links.append(sampleJump,edit);
  function readingStart(label){
    const jump=el('button',label,'btn btn-primary');
    jump.type='button';
    jump.addEventListener('click',()=>{
      if(!comparison){openEntry(entryStep);return;}
      if(jump===dockJump&&!paymentCopy.hidden){showOffer();return;}
      const heading=field('relationshipReviewTitle');
      heading.focus({preventScroll:true});
      heading.scrollIntoView({block:'start'});
    });
    return jump;
  }
  const freeLabel='기본 궁합 무료 보기';
  const formJump=readingStart(freeLabel);
  const dock=view.querySelector('[data-relationship-dock]');
  const dockJump=readingStart(freeLabel);
  view.querySelector('[data-relationship-hero-actions]').prepend(formJump);
  dock.append(dockJump);
  const storyJump=view.querySelector('.serial-action');
  function setReadingLabel(label) {
    window.TaekilReportCoupons.previewPrice(dockJump,null);
    formJump.textContent=dockJump.textContent=label;
    if(storyJump)storyJump.textContent=label;
  }
  view.querySelector('[data-relationship-example-jump]').addEventListener('click',()=>{
    example.open=true;
    const heading=example.querySelector('summary');
    heading.focus({preventScroll:true});
    example.scrollIntoView({block:'start'});
  });
  if('IntersectionObserver' in window){
    const inView=new Set();
    const observer=new IntersectionObserver(entries=>{
      for(const {target,isIntersecting} of entries){
        if(isIntersecting)inView.add(target);
        else inView.delete(target);
      }
      dock.hidden=output.childElementCount>0||entry.open||
        [...inView].some(node=>node!==review||paymentCopy.hidden);
    },{rootMargin:'-70px 0px -70px'});
    for(const target of [review,output,formJump,storyJump,offerPrice,buyButton,purchaseStatus])if(target)observer.observe(target);
  }

  function resetPreview() {
    comparison=null;
    returnPoint=null;
    setReadingLabel(freeLabel);
    review.querySelector('.report-coupon-use')?.remove();
    review.querySelector('.relationship-consultation')?.remove();
    field('relationshipPillars').textContent='';
    review.querySelector('.relationship-free-reading')?.remove();
    review.hidden=true;
    adminButton.remove();
    paymentCopy.hidden=false;
    output.replaceChildren();
    purchaseStatus.textContent='';
    formError.textContent='';
  }

  // Only the two day-cycle indices leave this form. Raw dates stay in the tab.
  function dayIndex({birth,calendar,leap}) {
    const parsed=window.TaekilDateEntry.parse(birth.value);
    if (!parsed) return null;
    const date=resolveBirthDate(parsed.iso,calendar.value,leap.checked);
    const korea=new Date(Date.now()+9*3600000);
    const year=korea.getUTCFullYear()-14, month=korea.getUTCMonth();
    const cutoff=new Date(year,month,Math.min(korea.getUTCDate(),new Date(year,month+1,0).getDate()));
    return !date || date > cutoff ? null : dayGanjiIndex(date);
  }

  for (const person of people) {
    person.calendar.addEventListener('change',() => {
      person.leap.closest('label').hidden = person.calendar.value !== 'lunar';
      if (person.calendar.value !== 'lunar') person.leap.checked=false;
    });
  }
  function showEntryStep(step) {
    // Only resume at a step if all earlier answers are still present and valid.
    const missing=people.slice(0,step).findIndex(person=>dayIndex(person)==null);
    if(missing!==-1)step=missing;
    entryStep=step;
    for (const [index,screen] of screens.entries()) screen.hidden=index!==step;
    const confirm=step===screens.length-1;
    formStep.textContent=(confirm?'입력 확인':step===0?'본인':'상대방')+' · '+(step+1)+' / '+screens.length;
    formTitle.textContent=entryTitles[step];
    formSubmit.textContent=confirm?'무료로 일주 확인하기':'다음';
    formBack.hidden=step===0;
    entryNote.textContent=confirm?'태어난 날의 일주만 확인해요. 두 분의 출생시간은 필요하지 않아요.'
      :'만 14세 미만 아동의 정보는 입력하지 마세요.';
    if(confirm){
      const summaries=form.querySelectorAll('[data-relationship-confirm]');
      for(const [index,person] of people.entries()){
        const date=window.TaekilDateEntry.parse(person.birth.value).iso.replaceAll('-','.');
        const calendar=person.calendar.value==='solar'?'양력':person.leap.checked?'음력 윤달':'음력';
        summaries[index].textContent=calendar+' '+date;
      }
    }
    formError.textContent='';
    formTitle.focus({preventScroll:true});
    entry.scrollTop=0;
  }
  function openEntry(step){
    if(!entry.open)entry.showModal();
    showEntryStep(step);
  }
  form.querySelector('[data-relationship-close]').addEventListener('click',()=>entry.close());
  formBack.addEventListener('click',()=>showEntryStep(entryStep-1));
  form.addEventListener('input',()=>{formError.textContent='';});
  new MutationObserver(()=>{
    if(entry.open&&!view.classList.contains('visible'))entry.close();
  }).observe(view,{attributes:true,attributeFilter:['class']});
  form.addEventListener('submit', event => {
    event.preventDefault();
    const last=entryStep===screens.length-1;
    if(last){
      const days=people.map(dayIndex);
      const invalid=days.indexOf(null);
      if(invalid!==-1){showEntryStep(invalid);return;}
      const mine=people[0];
      entry.close();
      resetPreview();
      showComparison(...days,true,{date:window.TaekilDateEntry.parse(mine.birth.value).iso,
        calType:mine.calendar.value,isLeap:mine.leap.checked});
    }else if(dayIndex(people[entryStep])==null){
      formError.textContent='생년월일과 양력·음력 선택을 확인해 주세요. 만 14세 미만 아동의 정보는 사용할 수 없어요.';
      people[entryStep].birth.focus();
    }else showEntryStep(entryStep+1);
  });

  const guestCoupon=el('button','로그인 후 쿠폰 사용','btn report-guest-coupon');
  guestCoupon.type='button';
  guestCoupon.addEventListener('click',()=>{
    if(comparison&&!accountStore.owner())client.openOfferLogin('relationship-report',comparison,true);
  });
  function relationshipNext(a,b){
    let next;
    if(a===b)next='서로 같은 뜻으로 들었다고 생각한 약속이 어긋났다면, 어디서부터 다시 맞출까요?';
    else if(GENERATES[a]===b)next='내가 먼저 제안한 일이 늘 내 몫으로 남는다면, 상대에게 어떻게 나눠 달라고 말할까요?';
    else if(GENERATES[b]===a)next='상대가 먼저 챙겨 준 약속이라면, 이번에는 내가 어떤 일을 맡겠다고 말할까요?';
    else next='한 사람은 오늘 정하고 싶고 한 사람은 더 생각하고 싶다면, 다음 대화는 어떻게 약속할까요?';
    return next+' 두 사람의 일주를 바탕으로 먼저 꺼낼 말과 4주 동안 함께 연습할 방법을 읽어요.';
  }

  function relationshipFocus(a,b){
    if(a===b)return '같은 마음, 다른 약속';
    if(GENERATES[a]===b)return '내가 먼저 건넬 말';
    if(GENERATES[b]===a)return '상대의 마음에 답하는 법';
    return '대화의 속도를 맞추는 법';
  }

  function freeReading(first,second) {
    const section=el('section','','relationship-free-reading');
    const a=ohaengOf(first), b=ohaengOf(second);
    const shared=a===b, forward=GENERATES[a]===b, back=GENERATES[b]===a;
    const label=shared?'같은 오행':forward||back?'상생':'상극';
    const cue=shared
      ? '처음부터 말이 잘 통하더라도 중요한 약속까지 “알아서 하겠지” 하고 넘기지는 마세요. 같은 “오늘 안에”도 퇴근 전인지 잠들기 전인지 다를 수 있어요.'
      : forward||back
        ? (forward?'본인의 '+a+' 기운이 상대방의 '+b:'상대방의 '+b+' 기운이 본인의 '+a)+' 기운을 북돋는다고 봐요. 한 분이 가고 싶은 곳을 말하면 다른 분이 날짜를 잡아 보세요. 다만 약속을 끝까지 챙기는 일이 늘 한쪽 몫이 되지 않도록 다음엔 순서를 바꾸는 게 좋아요.'
        : '서로 놓친 부분을 짚어 주기 좋은 조합이에요. 다만 한 분이 망설일 때 재촉하면 대화가 끊기기 쉬워요. “오늘은 날짜만 정하고 장소는 더 생각해 볼까?”처럼 결정할 일을 줄여 보세요.';
    section.append(el('h3','두 사람의 일간 · '+label),
      el('p','태어난 날의 첫 글자를 보면 본인은 '+a+', 상대방은 '+b+' 기운이에요. '+cue));
    const practice=window.TaekilStoryPractice?.('couple');
    if(practice)section.append(practice);
    return section;
  }

  function showComparison(first,second,recordPreview,profile,source=comparison) {
    review.querySelector('.report-coupon-use')?.remove();
    comparison=source && source.first===first && source.second===second ? source : {first,second};
    guestCoupon.remove();
    setReadingLabel('두 사람의 풀이 다시 보기');
    const journey=window.TaekilReportJourney;
    const adminPreview=client.canPreviewAsAdmin();
    if(recordPreview&&!adminPreview)window.TaekilCampaign?.activity('preview_relationship');
    const pillars=field('relationshipPillars');
    const summary=`본인 ${ganjiFull(first)} · 상대방 ${ganjiFull(second)}`;
    pillars.textContent=summary;
    const consult=consultationButton(summary,profile);
    consult.classList.add('relationship-consultation');
    const previous=review.querySelector('.relationship-consultation');
    if(previous)previous.replaceWith(consult);
    else pillars.after(consult);
    review.querySelector('.relationship-free-reading')?.remove();
    pillars.after(freeReading(first,second));
    const a=ohaengOf(first),b=ohaengOf(second);
    const continuation=paymentCopy.querySelector('p:first-of-type');
    continuation.textContent=relationshipNext(a,b);
    paymentCopy.querySelector('.relationship-journey-focus')?.remove();
    const focus=el('h3',relationshipFocus(a,b),'relationship-journey-focus');
    continuation.before(focus);
    paymentCopy.querySelector('[data-pair-benefit]')?.remove();
    paymentCopy.hidden=adminPreview;
    if(!adminPreview){
      const benefit=!accountStore.owner()&&journey?.benefit('relationship');
      if(benefit){
        benefit.dataset.pairBenefit='';
        offerPrice.before(benefit);
      }
      buyButton.textContent=accountStore.owner()?'두 사람 궁합 결제하기':'로그인 후 궁합 결제하기';
      dockJump.textContent='우리의 궁합 본편 보기 · 7,900원';
      window.TaekilReportCoupons.previewPrice(dockJump,price,'궁합 본편 보기 · 쿠폰가 {price}');
      journey?.watch('relationship','end',continuation);
      journey?.watch('relationship','price',offerPrice);
    }
    purchaseFolios.hidden=adminPreview;
    if(adminPreview)paymentCopy.after(adminButton);
    else adminButton.remove();
    if(!adminPreview && accountStore.owner()){
      const selected=comparison;
      paymentCopy.after(window.TaekilReportCouponUse.control('taekilso_relationship_report',async(passId,token)=>{
        const current=()=>selected===comparison&&view.classList.contains('visible')&&accountStore.current(token);
        if(!current())return;
        const data=await client.request(endpoint,{operation:'coupon-open',passId,comparison:selected,switchToPass:true},token);
        if(!current())return;
        if(data.state!=='ready')throw Error('쿠폰으로 관계 리포트를 열지 못했어요. 내 기록을 확인해 주세요.');
        review.querySelector('.report-coupon-use')?.remove();
        displaySaved(data);
      }));
      client.resumeCoupon('relationship-report',comparison,review.querySelector('.report-coupon-use'));
    }else if(!adminPreview){
      paymentCopy.after(guestCoupon);
    }
    if(recordPreview||review.hidden)example.open=false;
    review.hidden=false;
    if(!recordPreview&&!adminPreview&&accountStore.owner()&&journey?.returned('relationship')){
      rememberPair();
      requestAnimationFrame(()=>{
        if(view.classList.contains('visible')&&!paymentCopy.hidden)showOffer();
      });
    }
    if(recordPreview){
      const heading=field('relationshipReviewTitle');
      heading.focus({preventScroll:true});
      heading.scrollIntoView({block:'start',behavior:'instant'});
    }
  }

  function paidRelationship(report,data){
    if(data.adminPreview)return;
    window.TaekilCampaign?.activity('read_relationship');
    window.TaekilReportJourney?.paid('relationship',report);
  }
  function displaySaved(data) {
    returnPoint=null;
    setReadingLabel('두 사람의 풀이 다시 보기');
    dock.hidden=true;
    if(data.id&&accountStore.getItem(pendingKey)===data.id)accountStore.removeItem(pendingKey);
    purchaseStatus.replaceChildren();
    example.open=false;
    paymentCopy.hidden=true;
    purchaseFolios.hidden=true;
    review.querySelector('.report-coupon-use')?.remove();
    const report=reportCard(data.report,data.expiresAtMs);
    window.TaekilReportReview?.mount(report,'relationship',data);
    output.replaceChildren(report);
    paidRelationship(report,data);
    client.revealReportStart(report);
    purchaseStatus.textContent='내 기록에 저장된 리포트를 열었어요.';
  }

  adminButton.addEventListener('click',async()=>{
    const selected=comparison, token=accountStore.snapshot();
    const current=()=>selected===comparison&&view.classList.contains('visible')&&accountStore.current(token);
    if(!selected||!token.owner||!current()||adminButton.disabled)return;
    adminButton.disabled=true;
    try{
      const data=await client.request(endpoint,{operation:'admin-open',comparison:selected},token);
      if(!current())return;
      if(!data.adminPreview||data.state!=='ready')throw Error('관리자 리포트를 열지 못했어요.');
      displaySaved(data);
    }catch(error){if(current())purchaseStatus.textContent=error.message;}
    finally{adminButton.disabled=false;}
  });

  buyButton.addEventListener('click',async () => {
    const journey=window.TaekilReportJourney;
    const token=accountStore.snapshot();
    const selected=comparison;
    if (!selected || !view.classList.contains('visible') || !checkout.requireOpen()) return;
    if (!token.owner) {
      window.TaekilCampaign?.activity('buy_relationship');
      client.openOfferLogin('relationship-report',selected);
      purchaseStatus.textContent='로그인하면 이 두 사람의 비교 결과에서 결제할 수 있어요.';
      return;
    }
    try {
      await checkout.run(async () => {
        window.TaekilCampaign?.activity('buy_relationship');
        rememberPair();
        journey?.remember('relationship');
        if (!await checkout.loadSdk()) {
          if(!accountStore.current(token)||comparison!==selected||!view.classList.contains('visible'))return false;
          window.TaekilCampaign?.activity('openError_relationship');
          purchaseStatus.textContent='결제창에 연결하지 못했어요. 이 버튼을 눌러 다시 시도해 주세요.';
          return false;
        }
        if (!accountStore.current(token) || comparison !== selected || !view.classList.contains('visible')) return false;
        const data=await client.withDiscount(price,benefit=>client.request(endpoint,{operation:'prepare',comparison:selected,checkout:true,allowResume:true,expectedPrice:price,...benefit},token),
          ()=>accountStore.current(token)&&comparison===selected&&view.classList.contains('visible'),'두 사람 궁합');
        if(!data){purchaseStatus.textContent='할인 쿠폰은 사용하지 않았어요.';return false;}
        if (!accountStore.current(token) || comparison !== selected || !view.classList.contains('visible')) return false;
        if (data.state==='ready') {
          displaySaved(data);
        } else if (data.state==='resume') {
          return client.showResume(purchaseStatus,data,pendingKey,price,'relationship');
        } else if (data.state==='pending') {
          accountStore.setItem(pendingKey,data.id);
          purchaseStatus.textContent=client.pendingMessage(data);
        } else if (data.state==='paused') {
          purchaseStatus.textContent='신규 결제를 잠시 중단했어요.';
        }
        if (data.state !== 'checkout') {
          if (!['ready','pending','paused'].includes(data.state)){
            journey?.event('relationship','error');
            purchaseStatus.textContent='결제 정보를 확인하지 못했어요. 다시 시도해 주세요.';
          }
          return false;
        }
        const opened=client.pay(data,{price,name:'두 사람 관계 리포트',pendingKey,
          metricTopic:'relationship',returnFlag:'relationshipReport',memo:'두 사람의 일주 비교 리포트 1건'});
        if (!opened) purchaseStatus.textContent='결제 정보를 확인하지 못했어요. 다시 시도해 주세요.';
        return opened;
      });
    } catch (error) {
      if (accountStore.current(token)&&comparison===selected&&view.classList.contains('visible')){
        journey?.event('relationship','error');
        purchaseStatus.textContent=error.message;
      }
    }
  });

  function libraryItem({id,report,days,createdAtMs,expiresAtMs,adminPreview},open = false) {
    const row=el('details');
    const date=new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeZone:'Asia/Seoul'}).format(createdAtMs);
    const labels=days || report.people.map(person=>person.day);
    const summary=el('summary',date+' · '+labels.join(' · ')+(adminPreview?' · 관리자용':''));
    const expiry=client.libraryExpiry(expiresAtMs);
    if(expiry)summary.append(expiry);
    row.append(summary);
    const token=accountStore.snapshot();
    let busy=false;
    row.addEventListener('toggle',async function renderWhenOpened(){
      if (!row.open || busy) return;
      busy=true;
      const status=el('p','본문을 불러오고 있어요.');
      status.setAttribute('role','status');
      row.querySelector('[role="status"]')?.remove();
      row.append(status);
      try {
        const result=report ? {state:'ready',id,report,expiresAtMs,adminPreview} : await client.request(endpoint,{operation:'open',id},token);
        if(!row.isConnected || !accountStore.current(token)) return;
        if(result.state==='expired'){status.textContent=client.expiryMessage;return;}
        if(result.state!=='ready') throw new Error('현재 열람할 수 없는 리포트예요. 목록을 다시 확인해 주세요.');
        const reportView=reportCard(result.report,result.expiresAtMs);
        window.TaekilReportReview?.mount(reportView,'relationship',result);
        status.replaceWith(reportView);
        paidRelationship(reportView,result);
        if(open&&row.open&&row.closest('#view-history.visible'))client.revealReportStart(reportView);
        row.removeEventListener('toggle',renderWhenOpened);
      } catch(error) {
        if(accountStore.current(token)) status.textContent=error.message+' 접었다가 다시 열면 재시도해요.';
      } finally {busy=false;}
    });
    row.open=open;
    return row;
  }

  async function loadLibrary(before = null) {
    const token=accountStore.snapshot();
    if (!token.owner) { openAuthModal(); return; }
    const version=++listVersion;
    const current=()=>accountStore.current(token)&&version===listVersion;
    libraryButton.disabled=true;
    libraryStatus.textContent='저장한 관계 리포트를 불러오고 있어요.';
    try {
      const pending=accountStore.getItem(pendingKey);
      const {reports,next}=await client.request(endpoint,{operation:'list',before,summaryOnly:true},token);
      if (!current()) return;
      const rows=reports.map(record=>libraryItem(record,record.id===pending));
      if (!before) library.replaceChildren();
      library.querySelector('.relationship-more')?.remove();
      library.append(...rows);
      if (next) {
        const more=el('button','이전 리포트 더 보기','btn relationship-more');
        more.type='button';
        more.addEventListener('click',async()=>{more.disabled=true; try {await loadLibrary(next);} finally {more.disabled=false;}});
        library.append(more);
      }
      libraryStatus.textContent=reports.length?'최근 발급한 리포트부터 볼 수 있어요.':'저장한 관계 리포트가 아직 없어요.';
      if (pending && !before) {
        if (reports.some(row=>row.id===pending)) {
          accountStore.removeItem(pendingKey);
          libraryStatus.textContent='관계 리포트를 내 기록에 저장했어요.';
        } else {
          const record=await client.request(endpoint,{operation:'open',id:pending,allowResume:true},token);
          if (!current()) return;
          if (record.state==='ready') library.prepend(libraryItem(record,true));
          if(record.state==='resume'){client.showResume(libraryStatus,record,pendingKey,undefined,'relationship');return;}
          libraryStatus.textContent=record.state==='pending'?client.pendingMessage(record)
            :record.state==='ready'?'관계 리포트를 내 기록에 저장했어요.'
              :record.state==='expired'?client.expiryMessage:'이전 결제는 취소되었거나 환불됐어요.';
          if (record.state!=='pending') accountStore.removeItem(pendingKey);
        }
      }
    } catch (error) {
      if (current()) libraryStatus.textContent=error.message;
    } finally {
      if (current()) libraryButton.disabled=false;
    }
  }

  function finishCheckout() {
    const url=new URL(location.href);
    if (!accountStore.owner() || !url.searchParams.has('relationshipReport')) return;
    url.searchParams.delete('relationshipReport');
    history.replaceState(null,'',url);
    openReportHistory();
    void loadLibrary();
    field('relationshipLibraryTitle').scrollIntoView({block:'start',behavior:'instant'});
  }

  document.querySelector('.relationship-insight-link').addEventListener('click',event=>{
    event.preventDefault();
    closeSajuInsight();
    goTo('relationship-report');
  });
  libraryButton.addEventListener('click',()=>loadLibrary());
  window.addEventListener('DOMContentLoaded',()=>{
    finishCheckout();
    const saved=window.TaekilAccountAge.takeReturnedOffer('relationship-report');
    if (!view.classList.contains('visible') || !saved ||
        ![saved.first,saved.second].every(index=>Number.isInteger(index)&&index>=0&&index<60)) return;
    showComparison(saved.first,saved.second,false,null,saved);
    review.scrollIntoView({block:'center',behavior:'instant'});
  },{once:true});
  window.addEventListener('taekilso:authChanged',() => {
    const next=accountStore.owner();
    if (next===owner) return;
    if (owner) {
      if(entry.open)entry.close();
      form.reset();
      entryStep=0;
      form.querySelectorAll('[data-relationship-confirm]').forEach(node=>{node.textContent='';});
      people.forEach(person=>{person.leap.closest('label').hidden=true;});
      resetPreview();
    }else if(next && comparison){
      showComparison(comparison.first,comparison.second,false);
      purchaseStatus.textContent='입력한 두 사람을 확인했어요. 결제하거나 리포트 쿠폰을 사용할 수 있어요.';
    }
    owner=next;
    listVersion++;
    library.replaceChildren();
    libraryButton.disabled=false;
    libraryStatus.textContent='구매한 관계 리포트를 여기서 다시 읽을 수 있어요.';
    finishCheckout();
  });
})();
