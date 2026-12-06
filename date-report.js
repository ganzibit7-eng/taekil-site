(() => {
  'use strict';

  const endpoint = 'https://taekilso-api-jhqz3vlila-du.a.run.app/api/date-report';
  const pendingKey = 'taekilso_pending_date_report';
  const library = document.getElementById('dateReportList');
  const libraryStatus = document.getElementById('dateReportLibraryStatus');
  const libraryButton = document.getElementById('dateReportLoadLibrary');
  const checkout = window.TaekilCheckout;
  const client = window.TaekilAccountReport;
  const decision = window.TaekilReportDecision;
  const dateFormat = new Intl.DateTimeFormat('ko-KR',{dateStyle:'full',timeZone:'UTC'});
  let requestId = 0;
  let libraryOwner = accountStore.owner();
  let displayedOffer=null;

  function node(tag,text,className) {
    const element = document.createElement(tag);
    element.textContent = text || '';
    if (className) element.className = className;
    return element;
  }

  function dayLabel(day) {
    return dateFormat.format(new Date(day + 'T00:00:00Z'));
  }

  function action(text,handler,className = 'btn') {
    const button = node('button',text,className);
    button.type = 'button';
    button.addEventListener('click',handler);
    return button;
  }

  const request = (payload, token) => client.request(endpoint, payload, token);

  function reportCard({report,expiresAtMs}, example = false) {
    const box = node('article','','date-report-result report-sheet report-reading-shell');
    const title = node('h3',report.event + ' 후보일 정밀 비교');
    box.append(node('p',example?'공개 예시 · 가상의 '+report.event+' 후보':'내 리포트 · 정밀 택일','report-folio'),title);
    box.dataset.edition=example?'example':'personal';
    const expiry=client.expiryNote(expiresAtMs);
    if(expiry)box.append(expiry);
    const dayHeadings=new Map();
    const compare=decisionCard(report,dayHeadings);
    box.append(compare);
    const dates = node('ol','','date-report-ranked');
    let rank = 0;
    let previous;
    report.candidates.forEach((candidate,index) => {
      if (candidate.points !== previous) rank = index + 1;
      previous = candidate.points;
      const analysis=decision.dateReading(report.event,candidate);
      const row = node('li');
      const head=node('div','','date-report-day-head');
      const dayHeading=node('h5',rank + '위 · ' + dayLabel(candidate.day));
      dayHeading.tabIndex=-1;
      dayHeadings.set(candidate.day,dayHeading);
      head.append(dayHeading,node('span',candidate.points + '점','date-report-score'));
      const cues=node('ul','','date-report-cues');
      for(const person of analysis.people) cues.append(node('li',person.label+' '+person.relation));
      if(candidate.eventWeight) cues.append(node('li','일정 유형 가점'));
      if(candidate.folkWeight) cues.append(node('li','손없는 날'));
      const details=node('details','','date-report-day-basis');
      const interpretation=node('div','','date-report-interpretation');
      details.append(node('summary','점수 계산 근거'));
      for(const person of analysis.people){
        interpretation.append(node('p',person.label+' · '+person.interpretation));
      }
      interpretation.append(node('p',analysis.eventNote), node('p',analysis.folkNote));
      const original=node('ul','','date-report-breakdown');
      const signed=value=>value>0?'+'+value:String(value);
      for(const person of analysis.people) original.append(node('li',person.label+' 오행 '+signed(person.weight)));
      original.append(node('li','일정 유형 '+signed(candidate.eventWeight)),node('li','민속 기준 '+signed(candidate.folkWeight)));
      details.append(original);
      if(analysis.action) interpretation.append(node('p',analysis.action,'date-report-next-step'));
      row.append(head,node('p',`${candidate.ganji}(${candidate.hanja}) · ${candidate.element} 기운 · 음력 ${candidate.lunarDay}일`),cues,
        node('p',analysis.main,'date-report-day-reading'),interpretation,details);
      dates.append(row);
    });
    box.append(node('h4','후보일별 풀이'),dates);
    const checklist = node('ul','','date-report-checklist');
    for (const entry of report.checklist) checklist.append(node('li',entry));
    box.append(node('h4','날짜를 확정하기 전에'),checklist,
      node('p','두 사람을 선택하면 각자의 기운 점수를 평균해요. 여기에 행사·민속 가점과 작은 순위 보정을 더해 100점으로 표시해요. '+report.note,'date-report-method'));
    const top=report.candidates[0];
    const motif=window.TaekilReportGuide.dailyMotif({element:top?.element,source:top&&dayLabel(top.day)+' 후보일',theme:'date',heading:'h4'});
    if(motif)box.append(motif);
    const index=window.TaekilReportGuide.documentIndex([...box.querySelectorAll(':scope > h4, :scope > section > h4')],{
      '후보일별 풀이':'날짜마다 누구에게 어떤 점이 유리한지 순위와 함께 살펴봐요.',
      '날짜를 확정하기 전에':'가장 높은 점수를 받은 날과 실제 일정이 맞는지 확인해요.'
    });
    compare.after(index);
    return box;
  }

  function decisionCard(report,dayHeadings) {
    const box = node('section','','date-report-decision');
    const [first,second]=report.candidates;
    if (!second) {
      box.append(node('p',report.summary));
      return box;
    }

    const summary=node('p',report.summary);
    box.append(node('h4','가장 높은 후보와 비교하기'),summary);
    const controls=node('label','','date-report-compare-control');
    const select=node('select');
    for(const candidate of report.candidates.slice(1)){
      const option=node('option',dayLabel(candidate.day));
      option.value=candidate.day;
      select.append(option);
    }
    controls.append(node('span','비교할 후보일'),select);
    if(report.candidates.length>2)box.append(controls);
    const results=node('div','','date-report-compare-results');
    results.setAttribute('aria-live','polite');
    box.append(results);

    function update() {
      const alternative=report.candidates.find(candidate=>candidate.day===select.value) || second;
      const {factors,baseDifference,difference}=decision.dateComparison([first,alternative]);
      const pair=[first,alternative];
      const sameYear=first.day.slice(0,4)===alternative.day.slice(0,4);
      function shortDate(candidate) {
        const [year,month,day]=candidate.day.split('-').map(Number);
        return (sameYear?'':year+'년 ')+month+'월 '+day+'일';
      }
      summary.textContent=alternative===second?report.summary:
        dayLabel(first.day)+'을 기준으로 선택한 '+shortDate(alternative)+'의 결과를 함께 살펴봐요.';
      const table=node('table','','date-report-pair');
      table.setAttribute('aria-label','선택한 두 후보의 점수와 오행 비교');
      const header=table.createTHead().insertRow();
      const label=node('th','후보일');
      label.scope='col';
      header.append(label);
      for(const candidate of pair){
        const column=node('th');
        column.scope='col';
        column.textContent=shortDate(candidate);
        header.append(column);
      }
      const body=table.createTBody();
      function addRow(label,values) {
        const row=body.insertRow(), heading=node('th',label);
        heading.scope='row';
        row.append(heading);
        for(const value of values)row.append(node('td',value??'기록 없음'));
      }
      addRow('비교 점수',pair.map(candidate=>candidate.points+'점'));
      for(const person of first.people){
        addRow(person.label+' 오행',pair.map(candidate=>candidate.people.find(item=>item.label===person.label)?.relation));
      }
      addRow('행사 가점',pair.map(candidate=>candidate.eventWeight>0?'반영':'없음'));
      addRow('손없는 날 가점',pair.map(candidate=>candidate.folkWeight>0?'반영':'없음'));
      const jumps=node('div','','date-report-day-jumps');
      for(const candidate of pair){
        const jump=action(shortDate(candidate)+' 풀이',()=>{
          const heading=dayHeadings.get(candidate.day);
          if(!heading)return;
          heading.focus({preventScroll:true});
          heading.scrollIntoView({block:'start'});
        },'date-report-text-button');
        jump.setAttribute('aria-label',dayLabel(candidate.day)+' 풀이로 이동');
        jumps.append(jump);
      }
      const reason=node('p',difference===0
        ? '두 후보의 표시 점수가 같아요. 날짜를 확정하기 전에 실제 일정을 비교해 보세요.'
        : !factors.length
          ? `표시 점수 ${difference}점 차이예요. 오행·행사·손없는 날 반영값은 같고, 작은 순위 보정과 반올림에서 차이가 났어요.`
          : `표시 점수 ${difference}점 차이예요. 두 날짜에 다르게 반영된 기준을 아래에서 확인해 보세요.`);
      results.replaceChildren(table,reason,jumps);
      if(!factors.length)return;
      const list=node('ul','','date-report-factor-list');
      const weight=value=>value>0?'+'+value:String(value);
      for(const {label,firstWeight,secondWeight} of factors){
        list.append(node('li',label+' · 기준 후보 '+weight(firstWeight)+' / 비교 후보 '+weight(secondWeight)));
      }
      results.append(list,node('p','항목별 반영값은 100점으로 환산하기 전 수치예요.','date-report-method'));
      if(difference>0&&baseDifference<=0)results.append(node('p','세 기준의 합만 보면 기준 후보가 앞서지 않아요. 이 경우 표시 순위보다 실제 일정이 맞는 날을 먼저 살펴보세요.'));
    }
    select.addEventListener('change',update);
    update();
    return box;
  }

  function exampleDisclosure(sample) {
    const detail = node('details','','date-report-example');
    const content = node('div');
    const status = node('p');
    status.setAttribute('role','status');
    detail.append(node('summary','가상의 후보 3개로 만든 정밀 택일 예시'),status,content);
    detail.addEventListener('toggle',async () => {
      if (!detail.open || detail.dataset.loaded) return;
      detail.dataset.loaded='loading';
      status.textContent='예시를 불러오고 있어요.';
      try {
        let report=sample;
        if(!report){
          const res=await fetch('/content/date-report-example.json');
          if (!res.ok) throw new Error('EXAMPLE_UNAVAILABLE');
          report=await res.json();
        }
        content.replaceChildren(reportCard({report},true));
        status.textContent='가상의 '+report.event+' 후보 세 날에 정밀 택일 계산식을 적용했어요.';
        detail.dataset.loaded='yes';
      } catch (_) {
        status.textContent='예시를 불러오지 못했어요. 접었다가 다시 열어 주세요.';
        delete detail.dataset.loaded;
      }
    });
    return detail;
  }

  function offerExample(event) {
    const host=node('div','','date-offer-example');
    if(event==='결혼식'){
      host.append(window.TaekilPaidPageSample('date'),exampleDisclosure());
      return host;
    }
    async function load(){
      host.textContent='행사에 맞는 예시를 불러오고 있어요.';
      try{
        const res=await fetch('/content/date-event-examples.json');
        if(!res.ok)throw Error();
        const sample=(await res.json())[event];
        host.replaceChildren(window.TaekilPaidPageSample('date',sample),exampleDisclosure(sample));
      }catch(_){
        host.replaceChildren(action('택일 예시 다시 보기',load));
      }
    }
    void load();
    return host;
  }

  function offer(comparison,recordPreview=true) {
    const adminPreview=client.canPreviewAsAdmin();
    const card = node('section','','date-report-offer');
    card.append(node('span','후보일 '+comparison.days.length+'개','payment-eyebrow'),
      node('h3',adminPreview?'정밀 택일 · 관리자용':'정밀 택일 1건권 · 3,900원'),
      node('p','무료 비교에서는 첫 두 날짜의 점수를 봤어요. 정밀 리포트에서는 선택한 '+comparison.event+' 후보 '+comparison.days.length+'개의 순위와 날짜별 이유를 '+(comparison.partner?'두 사람':'본인')+'의 사주에 비춰 읽을 수 있어요.'),
      node('p',adminPreview?'결제 없이 정밀 비교를 열 수 있어요.':client.retentionNotice,'report-expiry-note'));
    const confirmation = node('ul','','date-report-selection');
    for (const day of comparison.days) confirmation.append(node('li',dayLabel(day)));
    card.append(confirmation);
    const status = node('p');
    status.setAttribute('role','status');
    const paused = node('p','신규 결제를 잠시 중단했어요. 정밀 택일이 포함된 기존 이용권 보유자는 아래에서 정밀 비교를 열 수 있어요.');
    paused.setAttribute('data-checkout-paused','');

    async function submit(purchase,asAdmin=false,passId=null) {
      if (!card.isConnected || !card.closest('#view-tool.visible')) return false;
      const token = accountStore.snapshot();
      if (!token.owner) {
        client.openOfferLogin('tool',comparison);
        status.textContent = '로그인한 뒤 아래 버튼을 다시 눌러 주세요.';
        return false;
      }
      const data = await request(passId?{operation:'coupon-open',passId,comparison}:asAdmin?{operation:'admin-open',comparison}:
        {operation:'prepare',comparison,checkout:purchase,allowResume:true},token);
      if (!accountStore.current(token) || !card.isConnected || !card.closest('#view-tool.visible')) return false;
      if (data.state === 'ready') {
        if(!data.adminPreview)window.TaekilCampaign?.activity('read_date');
        card.replaceChildren(reportCard(data),node('p','내 기록에 저장했어요.'));
        return false;
      }
      if(asAdmin)throw Error('관리자 리포트를 열지 못했어요.');
      if(passId)throw Error('쿠폰으로 정밀 택일을 열지 못했어요. 내 기록을 확인해 주세요.');
      if (data.state === 'paused') {
        status.textContent = '신규 구매가 중단 중이에요. 무료 결과는 위에서 계속 볼 수 있어요.';
        return false;
      }
      if (data.state === 'available') {
        status.textContent = '이 후보들의 정밀 리포트를 한 건 구매할 수 있어요.';
        return false;
      }
      if (data.state === 'pending') {
        status.textContent = client.pendingMessage(data);
        accountStore.setItem(pendingKey,data.id);
        return false;
      }
      if(data.state==='resume') {
        return client.showResume(status,data,pendingKey,purchase ? 3900 : undefined,'date');
      }
      const opened=client.pay(data,{price:3900,name:'정밀 택일 1건권',pendingKey,
        metricTopic:'date',returnFlag:'dateReport',memo:'선택한 후보일 2~5개 정밀 비교 리포트 1건'});
      if (!opened) status.textContent='결제 정보를 확인하지 못했어요. 다시 시도해 주세요.';
      return opened;
    }

    const included = action(adminPreview?client.adminLabel:'기존 이용권으로 열기',async () => {
      if(included.disabled)return;
      included.disabled = true;
      try { await submit(false,adminPreview); }
      catch(error) { status.textContent = error.message; }
      finally { included.disabled = false; }
    });
    const buy = action('3,900원 · 정밀 비교 구매',async () => {
      window.TaekilCampaign?.activity('buy_date');
      if (!accountStore.owner()) { client.openOfferLogin('tool',comparison); return; }
      try {
        await checkout.run(async () => {
          if (!await checkout.loadSdk()) {
            status.textContent='결제창에 연결하지 못했어요. 이 버튼을 눌러 다시 시도해 주세요.';
            return false;
          }
          return submit(true);
        });
      } catch(error) { status.textContent = error.message; }
    },'btn btn-primary');
    buy.setAttribute('data-checkout-action','');
    if(recordPreview)window.TaekilCampaign?.activity('preview_date');
    if(!adminPreview)card.append(paused,checkout.statusNote());
    if(!adminPreview)card.append(buy);
    card.append(included);
    if(!adminPreview && accountStore.owner())card.append(window.TaekilReportCouponUse.control('taekilso_date_report',passId=>submit(false,false,passId)));
    const example=offerExample(comparison.event);
    const back=action('내 후보일의 정밀 비교로 돌아가기',()=>{
      const heading=card.querySelector('h3');
      heading.tabIndex=-1;
      heading.focus({preventScroll:true});
      heading.scrollIntoView({block:'start',behavior:'instant'});
    },'date-report-text-button');
    card.append(status,example,back);
    displayedOffer={card,comparison};
    return card;
  }

  function libraryItem(record,open = false) {
    const detail = node('details');
    const summary = node('summary',record.report.event+' · '+dayLabel(record.report.candidates[0].day)+' 외 '+
      (record.report.candidates.length-1)+'개'+(record.adminPreview?' · 관리자용':''));
    const expiry=client.libraryExpiry(record.expiresAtMs);
    if(expiry)summary.append(expiry);
    detail.append(summary);
    detail.addEventListener('toggle',()=>{
      if(!detail.open || !detail.isConnected)return;
      if(record.expiresAtMs && record.expiresAtMs<=Date.now()){
        detail.querySelector('.date-report-result')?.remove();
        if(!detail.querySelector('.date-library-expired'))detail.append(node('p',client.expiryMessage,'date-library-expired'));
        return;
      }
      if(!detail.querySelector('.date-report-result'))detail.append(reportCard(record));
      if(!record.adminPreview)window.TaekilCampaign?.activity('read_date');
    });
    detail.open = open;
    return detail;
  }

  async function loadLibrary(before = null) {
    const token = accountStore.snapshot();
    if (!token.owner) { openAuthModal(); return; }
    const current = ++requestId;
    libraryButton.disabled = true;
    libraryStatus.textContent = '저장한 택일 리포트를 불러오고 있어요.';
    try {
      const pending = accountStore.getItem(pendingKey);
      const {reports,next} = await request({operation:'list',before},token);
      if (!accountStore.current(token) || current !== requestId) return;
      const items = reports.map(record=>libraryItem(record,record.id===pending));
      if (before) {
        library.querySelector('.date-report-more')?.remove();
        library.append(...items);
      } else library.replaceChildren(...items);
      if (next) library.append(action('이전 리포트 더 보기',event=>{
        event.currentTarget.disabled = true;
        const button = event.currentTarget;
        void loadLibrary(next).finally(()=>{button.disabled=false;});
      },'btn date-report-more'));
      if (reports.some(record=>record.id===pending)) {
        accountStore.removeItem(pendingKey);
        libraryStatus.textContent = '정밀 택일 리포트를 내 기록에 저장했어요.';
      } else if (pending && !before) {
        const record = await request({operation:'open',id:pending,allowResume:true},token);
        if (!accountStore.current(token) || current !== requestId) return;
        if (record.state==='ready') library.prepend(libraryItem(record,true));
        if(record.state==='resume'){client.showResume(libraryStatus,record,pendingKey,undefined,'date');return;}
        libraryStatus.textContent = record.state === 'pending'
          ? client.pendingMessage(record)
          : record.state === 'ready' ? '정밀 택일 리포트를 내 기록에 저장했어요.'
            : record.state === 'expired' ? client.expiryMessage : '이전 결제는 취소되었거나 환불됐어요.';
        if (record.state !== 'pending') accountStore.removeItem(pendingKey);
      } else {
        libraryStatus.textContent = reports.length ? '최근 저장 순서로 표시해요.' : '저장한 정밀 택일 리포트가 아직 없어요.';
      }
    } catch(error) {
      if (accountStore.current(token) && current === requestId) libraryStatus.textContent = error.message;
    } finally {
      if (current === requestId) libraryButton.disabled = false;
    }
  }

  libraryButton.addEventListener('click',()=>loadLibrary());
  window.addEventListener('taekilso:authChanged',() => {
    const owner = accountStore.owner();
    if (owner === libraryOwner) return;
    if (libraryOwner) {
      const comparison = document.querySelector('.tool-exact-results');
      if (comparison) {
        comparison.replaceChildren();
        comparison.hidden = true;
      }
      displayedOffer=null;
    }else if(owner && displayedOffer?.card.isConnected){
      const previous=displayedOffer;
      previous.card.replaceWith(offer(previous.comparison,false));
    }
    libraryOwner = owner;
    requestId++;
    library.replaceChildren();
    libraryStatus.textContent = '저장한 후보일과 날짜별 비교';
    libraryButton.disabled = false;
    if (owner) finishCheckout();
  });
  function finishCheckout() {
    const url = new URL(location.href);
    if (!url.searchParams.has('dateReport') || !accountStore.owner()) return;
    url.searchParams.delete('dateReport');
    history.replaceState(null,'',url);
    openReportHistory();
    void loadLibrary();
    document.getElementById('dateReportLibraryTitle').scrollIntoView({block:'start',behavior:'instant'});
  }
  window.addEventListener('DOMContentLoaded',finishCheckout,{once:true});
  const planExample=document.querySelector('[data-date-report-example]');
  if (planExample) {
    const example=exampleDisclosure();
    planExample.append(window.TaekilPaidPageSample('date'),example);
    window.TaekilReportGuide.openExampleWhenVisible(example);
  }
  window.TaekilDateReport = {offer};
})();
