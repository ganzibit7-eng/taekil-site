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
  const weekdayFormat = new Intl.DateTimeFormat('ko-KR',{weekday:'long',timeZone:'UTC'});
  const shortDayFormat = new Intl.DateTimeFormat('ko-KR',{month:'long',day:'numeric',weekday:'short',timeZone:'UTC'});
  let requestId = 0;
  let libraryOwner = accountStore.owner();
  let displayedOffer=null;
  let returnPoint=null;
  const journeyId=event=>event==='이사'?'moving':event==='개업'?'opening':'date';
  // Keep the existing comparison in this document only. Never store birthdays, dates or scores.
  function rememberComparison(comparison,token){
    returnPoint={comparison,token,at:Date.now()};
  }
  function resume(id){
    if(!returnPoint||journeyId(returnPoint.comparison.event)!==id||
      !accountStore.current(returnPoint.token)||Date.now()-returnPoint.at>=86400000)return false;
    const {comparison}=returnPoint;
    goTo('tool',comparison.event);
    return window.TaekilDateReport.restore?.(comparison)===true;
  }
  function dateRead(result,record) {
    if(record.adminPreview)return;
    const id=journeyId(record.report.event);
    if(returnPoint?.comparison.event===record.report.event)returnPoint=null;
    window.TaekilCampaign?.activity('read_date');
    window.TaekilReportJourney?.event(id,'read');
    window.TaekilReportJourney?.paid(id,result);
  }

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

  function shortDay(day) {
    return shortDayFormat.format(new Date(day + 'T00:00:00Z'));
  }

  function movingPreview(candidates, comparison, points) {
    const section = node('section','','moving-free-reading');
    section.append(node('h3','무엇이 달랐나요?'));
    const sameYear = comparison.days[0].slice(0,4) === comparison.days[1].slice(0,4);
    const labels = comparison.days.slice(0,2).map(day => sameYear ? shortDay(day) : dayLabel(day));
    const people = comparison.partner ? [['본인',comparison.mine],['상대방',comparison.partner]] : [['본인',comparison.mine]];
    const hasFolk = candidate => Boolean(candidate.lunarInfo?.isSonEomneun);
    const hasEvent = candidate => EVENT_FAVORS['이사'].includes(candidate.ohaeng);
    function relation(element, candidate) {
      const dayElement = candidate.ohaeng;
      if (element === dayElement) return '같은 오행';
      if (GENERATES[element] === dayElement || GENERATES[dayElement] === element) return '상생';
      return '상극';
    }
    for (const [label, element] of people) {
      const [first, second] = candidates.map(candidate => relation(element, candidate));
      section.append(node('p',`${label}의 오행은 ${element}이에요. 첫 날짜와는 ${first}, 둘째 날짜와는 ${second}의 관계예요.`));
    }
    if (hasFolk(candidates[0]) !== hasFolk(candidates[1])) {
      const day = labels[candidates.findIndex(hasFolk)];
      section.append(node('p',`두 후보 중 손없는 날 가점이 붙은 날은 ${day}이에요.`));
    }
    if (hasEvent(candidates[0]) !== hasEvent(candidates[1])) {
      const day = labels[candidates.findIndex(hasEvent)];
      section.append(node('p',`${day}에는 이사 유형에서 보는 토·금 기운 가점이 반영됐어요.`));
    }
    const [first, second] = points;
    section.append(node('p',first === second
      ? '두 날짜의 표시 점수가 같아요. 열쇠를 먼저 받고 짐차가 도착할 수 있는 날을 권해요. 열쇠를 받자마자 짐을 들여야 하는 일정은 조금만 늦어져도 부담이 커져요.'
      : `${labels[first > second ? 0 : 1]} 후보가 표시 점수에서 ${Math.abs(first-second)}점 앞서요. 두 날 모두 입주할 수 있다면 이날을 먼저 권해요. 다만 잔금이 늦어져 짐차가 기다려야 한다면 다른 날에 여유가 있는지 먼저 물어보세요.`,
      'moving-free-verdict'));
    return section;
  }

  function movingSchedule(candidate,baseline) {
    const {day,people,folkWeight}=candidate;
    if(candidate.points===baseline.points&&day!==baseline.day)return '두 날짜가 동점이면 짐을 빼는 집과 들어가는 집에서 각각 예약 가능한 시간을 받아 보세요. 출발이 조금 늦어져도 두 번째 예약을 지킬 수 있는 날을 고르세요.';
    if(people.length===2&&people.some(p=>p.weight<0)&&people.some(p=>p.weight>0))return '두 분의 결과가 갈리는 날이에요. “짐을 다 빼기 전에 열쇠를 받으러 가야 한다면 누가 먼저 움직일 수 있어요?” 이 질문에 답이 없으면 다른 날짜도 열어 두세요.';
    if(folkWeight>0&&baseline.folkWeight===0)return '손없는 날을 택하려면 두 날짜에 같은 조건으로 견적을 받아 보세요. 대기료까지 더한 값이 크게 다르면 점수만 보고 서두르지 마세요.';
    const weekday = new Date(day + 'T00:00:00Z').getUTCDay();
    return weekday === 0 || weekday === 6
      ? '주말 후보예요. 당일 잔금 처리와 열쇠 인도가 가능한지 관리사무소·중개인에게 먼저 확인해 보세요.'
      : '평일 후보예요. 잔금 이체와 열쇠 인도 예정 시각을 받아 짐차 예약 시간과 비교해 보세요.';
  }

  function movingDateReading(candidate, baseline) {
    const reading = decision.movingCandidateReading(candidate,baseline);
    const edition = node('div','','moving-date-reading');
    const basis = node('section');
    basis.append(node('h6','내 사주와 맞물리는 부분'));
    for (const line of reading.main) basis.append(node('p',line));
    const weights = node('section');
    weights.append(node('h6','이 날짜에 더해진 기준'),node('p',reading.eventNote),node('p',reading.folkNote));
    if (candidate.day !== baseline.day) {
      weights.append(node('p',`${dayLabel(baseline.day)}과 비교했어요. ${reading.comparison}`,'moving-date-contrast'));
    }
    edition.append(basis,weights,node('p',movingSchedule(candidate,baseline),'date-report-next-step'));
    return edition;
  }

  function movingBackup(candidates) {
    const chapter = node('section','','moving-backup');
    const [first,second] = candidates;
    chapter.append(node('h4','첫 후보가 어려울 때'));
    const firstDay = dayLabel(first.day) + ' 후보';
    const nextDay = second && dayLabel(second.day) + ' 후보';
    const lead = !second ? `${firstDay}의 열쇠 인도와 짐차 일정을 함께 확인해 보세요.`
      : first.points === second.points
        ? `${firstDay}와 ${nextDay}는 표시 점수가 같아요. 열쇠를 먼저 받을 수 있고 양쪽 집의 반출·반입 시간이 맞는 날을 우선 검토하세요.`
        : `${firstDay}가 사주와 택일 기준을 합산했을 때 가장 높아요. 이 날에 잔금과 열쇠 인도를 맞출 수 없다면 ${nextDay}의 실제 일정을 확인해 보세요.`;
    chapter.append(node('p',lead));
    const checks = [
      ['잔금이 미뤄질 때','은행·중개인에게 당일 처리 가능한 시각을 확인하고, 열쇠 인도가 늦어지는 경우 짐을 어디서 기다리게 할지 정해요.'],
      ['두 집의 예약 시간이 맞지 않을 때','두 집의 엘리베이터와 주차 예약을 따로 확인하세요. 반출과 이동을 마친 뒤 반입 시간을 맞출 수 있으면 짐차 시각만 조정해요. 도착이 너무 이르면 대기 장소와 추가 요금을 물어보세요.'],
      ['예약을 확정하기 전','이삿짐 업체에 날짜 변경 가능 시점과 추가 비용이 적용되는 조건을 확인해요. 후보일의 점수가 비슷할수록 실제 일정 차이가 선택에 더 도움이 됩니다.']
    ];
    const list = node('dl');
    for (const [title,detail] of checks) list.append(node('dt',title),node('dd',detail));
    chapter.append(list);
    return chapter;
  }

  function movingSummary(report, example) {
    const section = node('section','','moving-report-summary');
    const heading = node('h4','이삿날 결정에 필요한 한 장');
    const content = node('div','','moving-summary-content');
    const list = node('ul');
    for (const candidate of report.candidates) {
      const cues = candidate.people.map(person => person.label+' '+person.relation);
      if (candidate.eventWeight > 0) cues.push('이사 오행 가점');
      if (candidate.folkWeight > 0) cues.push('손없는 날');
      const line = dayLabel(candidate.day)+' · '+candidate.points+'점 · '+cues.join(' · ');
      list.append(node('li',line));
    }
    const checklist = [
      '잔금 이체와 열쇠를 받을 시간을 확인해요.',
      '두 집의 엘리베이터 예약과 짐차 주차 시간을 대조해요.',
      '짐차 출발·도착 시간을 적고, 앞 일정이 밀렸을 때의 대안을 확인해요.'
    ];
    const tasks = node('ol');
    for (const check of checklist) tasks.append(node('li',check));
    const note = '점수는 일간 오행·일진과 일정 유형·민속 기준을 비교한 참고값이에요.';
    content.append(node('h5','비교한 후보일'),list,node('h5','예약 전에 확인할 순서'),tasks,node('p',note));
    const planner = node('details','','moving-planner');
    const cards = node('div','','moving-planner-cards');
    const fields = ['잔금·열쇠 인도','엘리베이터·짐차 주차','짐차 출발·도착'];
    for (const candidate of report.candidates) {
      const card = node('fieldset');
      card.append(node('legend', dayLabel(candidate.day)));
      for (const field of fields) {
        const label = node('label',field);
        const input = node('input');
        input.type='text';
        input.maxLength=60;
        input.autocomplete='off';
        input.placeholder='예 오후 1시';
        label.append(input);
        card.append(label);
      }
      cards.append(card);
    }
    planner.append(node('summary','후보일별 실제 일정 적어보기'),
      node('p','메모는 이 화면에서만 볼 수 있어요. 내 계정과 복사본, PDF에는 담지 않아요.'),cards);
    const actions=node('div','','moving-summary-actions');
    const preview = type => window.TaekilDatePlan.preview(type,report.event,report.candidates.map(c=>c.day),{example});
    actions.append(action('날짜와 준비 목록 복사',()=>preview('copy'),'date-report-text-button'),
      action('인쇄 · PDF 저장',()=>preview('print'),'date-report-text-button'));
    section.append(heading,content,planner,actions);
    return section;
  }

  function moveToReading(heading) {
    if(!heading)return;
    heading.tabIndex=-1;
    heading.focus({preventScroll:true});
    heading.scrollIntoView({block:'start',behavior:'instant'});
  }

  function reportCard({report,expiresAtMs}, example = false) {
    const box = node('article','','date-report-result report-sheet report-reading-shell');
    const moving = report.event === '이사';
    const opening = report.event === '개업';
    if (opening) box.classList.add('opening-report-edition');
    if (moving) box.classList.add('moving-report-edition');
    const title = node('h3',moving ? '담원의 이사 날짜 비교' : opening ? '기윤의 개업 준비 리포트' : report.event + ' 후보일 정밀 비교');
    box.append(node('p',example?'공개 예시 · 가상의 '+report.event+' 후보':'내 리포트 · 정밀 택일','report-folio'),title);
    if (moving || opening) box.append(node('p',`후보일 ${report.candidates.length}개 · ${report.withPartner ? '두 사람' : '본인'}의 일간 오행 기준`,moving?'moving-report-scope':'opening-report-scope'));
    box.dataset.edition=example?'example':'personal';
    if(!example)window.TaekilPaidBrief?.append(box,report.brief,'날짜를 정하기 전, 다섯 가지');
    const expiry=client.expiryNote(expiresAtMs);
    if(expiry)box.append(expiry);
    if (moving) {
      const cover = node('figure','','moving-report-cover');
      const image = node('img');
      image.src='/assets/moving-date-courtyard.webp';
      image.width=960;
      image.height=540;
      image.alt='';
      image.loading='lazy';
      image.decoding='async';
      cover.append(image);
      box.append(cover);
    }
    const openingSections=opening ? window.TaekilOpeningReport.attach(report,example,box) : null;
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
      if (moving) interpretation.append(movingDateReading(candidate, report.candidates[index===0 ? 1 : 0] || candidate));
      else {
        for(const person of analysis.people){
          interpretation.append(node('p',person.label+' · '+person.interpretation));
        }
        interpretation.append(node('p',analysis.eventNote), node('p',analysis.folkNote));
        if(analysis.action) interpretation.append(node('p',analysis.action,'date-report-next-step'));
      }
      const original=node('ul','','date-report-breakdown');
      const signed=value=>value>0?'+'+value:String(value);
      for(const person of analysis.people) original.append(node('li',person.label+' 오행 '+signed(person.weight)));
      original.append(node('li','일정 유형 '+signed(candidate.eventWeight)),node('li','민속 기준 '+signed(candidate.folkWeight)));
      details.append(original);
      const lunarDay = candidate.lunarDay ? ' · 음력 '+candidate.lunarDay+'일' : '';
      row.append(head,node('p',`${candidate.ganji}(${candidate.hanja}) · ${candidate.element} 기운${lunarDay}`,'date-report-day-meta'),cues);
      if (!moving) row.append(node('p',analysis.main,'date-report-day-reading'));
      row.append(interpretation,details);
      if (opening) row.append(window.TaekilOpeningReport.dayPassage(candidate,index,report.candidates[0]));
      dates.append(row);
    });
    box.append(node('h4','후보일별 풀이'),dates);
    if(openingSections)box.append(openingSections.alternative,openingSections.plan);
    const checklist = node('ul','','date-report-checklist');
    for (const entry of report.checklist) checklist.append(node('li',entry));
    const method = node('p','두 사람을 선택하면 각자의 기운 점수를 평균해요. 여기에 행사·민속 가점과 작은 순위 보정을 더해 100점으로 표시해요. '+report.note,'date-report-method');
    if (moving) {
      box.append(movingBackup(report.candidates),movingSummary(report,example));
      const basis = node('details','','date-report-day-basis');
      basis.append(node('summary','계산 기준과 풀이 범위'),method);
      box.append(basis);
    } else {
      box.append(node('h4','날짜를 확정하기 전에'),checklist);
      if (opening) {
        const handoff = node('div','','opening-handoff');
        handoff.append(node('h5','첫 영업 전에 한 번만 실제로 따라 해 볼 것'),
          node('p','손님이 들어올 때부터 나갈 때까지 주문·결제·문의 중 우리 방식으로 확인할 일을 하나 정해요. 가오픈 날에 직접 해본 뒤, 가장 오래 걸린 단계에 정식 개업 전 시간을 따로 배정해 보세요.'),
          node('p',report.withPartner ? '동업자와 날짜를 공유할 때는 각자 맡는 일과 함께 있어야 하는 시각을 적어두세요. 날짜에 대한 해석이 달랐던 부분도 함께 다시 볼 수 있어요.' :
            '혼자 준비한다면 같은 날에 인수·공지·손님 응대를 모두 넣지 않았는지 봐요. 당일 반드시 해야 하는 일 옆에 미리 마쳐도 되는 일을 한 가지씩 적어보세요.'));
        box.append(handoff);
        const basis = node('details','','date-report-day-basis');
        basis.append(node('summary','계산 기준과 풀이 범위'),method);
        box.append(basis);
      } else box.append(method);
    }
    const top=report.candidates[0];
    const motif=window.TaekilReportGuide.dailyMotif({element:top?.element,source:top&&dayLabel(top.day)+' 후보일',theme:'date',heading:'h4'});
    if(motif && !moving && !opening)box.append(motif);
    const chapters=[...box.querySelectorAll(':scope > h4, :scope > section > h4')];
    const index=window.TaekilReportGuide.documentIndex(chapters,{
      '개업까지, 세 번의 결정':'후보에 계약·가오픈·정식 개업을 배치하고 준비 기간을 살펴봐요.',
      '두 날짜 나란히 보기':report.candidates.length>2
        ? '1순위가 어려울 때 다른 두 날의 점수와 일정 차이를 비교해요.'
        : '두 날의 점수를 가른 오행과 가점을 나란히 확인해요.',
      '후보일별 풀이':'날짜마다 누구에게 어떤 점이 유리한지 순위와 함께 살펴봐요.',
      '첫 후보가 어려울 때':'잔금이나 업체 예약이 맞지 않을 때의 대안을 살펴봐요.',
      '첫 후보를 쓰기 어려울 때':'다음 후보의 오행과 실제 준비일 차이를 비교해요.',
      '이삿날 결정에 필요한 한 장':'가족과 공유할 후보일과 예약 전 확인 순서를 모았어요.',
      '날짜를 확정하기 전에':'가장 높은 점수를 받은 날과 실제 일정이 맞는지 확인해요.'
    });
    if(opening)box.querySelector('.opening-highlights').after(index);
    else compare.after(index);
    for(const row of dates.children){
      const nav=node('div','','date-reading-return');
      if(compare.querySelector('h4'))nav.append(action('두 날짜 비교로',()=>moveToReading(compare.querySelector('h4')),'date-report-text-button'));
      nav.append(action('목차로',()=>moveToReading(index.querySelector('h3')),'date-report-text-button'));
      row.append(nav);
    }
    if (!example) {
      const calendar = action('후보일을 캘린더에 담기', () =>
        window.TaekilDatePlan.preview('calendar',report.event,report.candidates.map(c=>c.day)),
        'btn btn-primary date-plan-calendar');
      const consult = node('button','이 후보일로 AI 상담하기','date-report-text-button date-plan-consult');
      consult.type = 'button';
      consult.addEventListener('click', () =>
        window.TaekilGuidedConsultation.fromDates(consult, report.event, report.candidates));
      box.append(calendar,consult);
      window.TaekilReportGuide.bindComparisonBook(box,opening?'opening':moving?'moving':'date',
        opening?'giyun-opening-ledger.webp':moving?'moving-date-courtyard.webp':
          report.event==='계약체결'?'topic-contract-prep-scene.webp':'sodam-date-comparison.jpg');
      index.querySelectorAll('li button').forEach((link,i)=>{
        const number=chapters[i]?.closest('.edition-leaf')?.querySelector(':scope > .edition-page-number')?.textContent;
        if(number)link.append(node('small',Number(number)+'쪽','edition-index-page'));
      });
    }
    return box;
  }

  function decisionCard(report,dayHeadings) {
    const box = node('section','','date-report-decision');
    const candidates=report.candidates;
    if (candidates.length<2) {
      box.append(node('p',report.summary));
      return box;
    }

    const summary=node('p',report.summary);
    box.append(node('h4','두 날짜 나란히 보기'),summary);
    const controls=node('label','','date-report-compare-control');
    const select=node('select');
    // Include every pair once, in report order. Keep the original values for the top pick.
    const multiYear=candidates.some(c=>c.day.slice(0,4)!==candidates[0].day.slice(0,4));
    const shortDay=c=>c.day.slice(multiYear?0:5).replaceAll('-','.');
    const pairs=new Map();
    for(const [i,a] of candidates.entries()){
      for(const b of candidates.slice(i+1)){
        const option=node('option',shortDay(a)+'  ·  '+shortDay(b));
        option.value=i===0?b.day:a.day+'/'+b.day;
        pairs.set(option.value,[a,b]);
        select.append(option);
      }
    }
    controls.append(node('span','비교할 두 날짜'),select);
    if(pairs.size>1)box.append(controls);
    const initial=pairs.values().next().value;
    const results=node('div','','date-report-compare-results');
    results.setAttribute('aria-live','polite');
    box.append(results);

    function update() {
      const pair=pairs.get(select.value)||initial;
      const {first,second:alternative,factors,baseDifference,difference}=decision.dateComparison(pair);
      const sameYear=first.day.slice(0,4)===alternative.day.slice(0,4);
      function shortDate(candidate) {
        const [year,month,day]=candidate.day.split('-').map(Number);
        return (sameYear?'':year+'년 ')+month+'월 '+day+'일';
      }
      const gap=Math.abs(Date.parse(first.day)-Date.parse(alternative.day))/86400000;
      const practical={
        '이사':'잔금 처리와 열쇠 인도, 짐차 예약까지 같은 날에 가능한지 확인해 보세요.',
        '개업':'두 날 중 어느 쪽이 가오픈 뒤 손볼 시간을 충분히 남겨 주는지 살펴보세요.',
        '결혼식':'예식장 예약과 양가의 이동 일정을 두 날짜에 맞춰 보세요.',
        '계약체결':'서류 검토와 상대방의 서명 일정을 두 날짜에 맞춰 보세요.'
      };
      const interval=shortDate(alternative)+'을 고르면 '+shortDate(first)+'보다 '+gap+'일 '+(alternative.day>first.day?'늦어져요.':'빨라져요.');
      summary.textContent=pair===initial?report.summary:interval;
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
        column.append(node('span',weekdayFormat.format(new Date(candidate.day+'T00:00:00Z')),'date-pair-weekday'));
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
      if (report.event === '이사') {
        addRow('음력 날짜',pair.map(candidate=>candidate.lunarDay ? '음력 '+candidate.lunarDay+'일' : '확인 불가'));
      }
      const jumps=node('div','','date-report-day-jumps');
      for(const candidate of pair){
        const jump=action(shortDate(candidate)+' 풀이',()=>moveToReading(dayHeadings.get(candidate.day)),'date-report-text-button');
        jump.setAttribute('aria-label',dayLabel(candidate.day)+' 풀이로 이동');
        jumps.append(jump);
      }
      const gapText=summary.textContent.includes(difference+'점 차이')?'':'표시 점수 '+difference+'점 차이예요. ';
      const reason=node('p',difference===0
        ? '두 후보의 표시 점수가 같아요. 날짜를 확정하기 전에 실제 일정을 비교해 보세요.'
        : !factors.length
          ? gapText+'오행·행사·손없는 날 반영값은 같고, 작은 순위 보정과 반올림에서 차이가 났어요.'
          : gapText+'두 날짜에 다르게 반영된 기준을 아래에서 확인해 보세요.');
      const span=node('p',pair===initial?interval:practical[report.event]||'두 날짜의 점수와 실제 준비 일정을 함께 살펴보세요.','date-pair-gap');
      results.replaceChildren(table,span,reason,jumps);
      if(!factors.length)return;
      const list=node('ul','','date-report-factor-list');
      const weight=value=>value>0?'+'+value:String(value);
      for(const {label,firstWeight,secondWeight} of factors){
        list.append(node('li',label+' · '+shortDay(first)+' '+weight(firstWeight)+' / '+shortDay(alternative)+' '+weight(secondWeight)));
      }
      results.append(list,node('p','항목별 반영값은 100점으로 환산하기 전 수치예요.','date-report-method'));
      if(difference>0&&baseDifference<=0)results.append(node('p','세 기준의 합만 보면 기준 후보가 앞서지 않아요. 이 경우 표시 순위보다 실제 일정이 맞는 날을 먼저 살펴보세요.'));
    }
    select.addEventListener('change',update);
    update();
    return box;
  }

  function exampleDisclosure(sample, event = sample?.event) {
    const detail = node('details','','date-report-example');
    const content = node('div');
    const status = node('p');
    status.setAttribute('role','status');
    detail.append(node('summary',event==='이사'?'담원의 이사 리포트 전체 예시':event==='개업'?'기윤의 개업 준비 리포트 예시':'가상의 후보 3개로 만든 정밀 택일 예시'),status,content);
    detail.addEventListener('toggle',async () => {
      if (!detail.open || detail.dataset.loaded) return;
      detail.dataset.loaded='loading';
      status.textContent='예시를 불러오고 있어요.';
      try {
        let report=sample;
        if(!report){
          const res=await fetch(event ? '/content/date-event-examples.json' : '/content/date-report-example.json');
          if (!res.ok) throw new Error('EXAMPLE_UNAVAILABLE');
          const examples=await res.json();
          report=event ? examples[event] : examples;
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

  function comparisonNext(comparison,points){
    const {days,event,partner}=comparison;
    const date=days[0].slice(0,4)===days[1].slice(0,4)?shortDay:dayLabel;
    const pair=date(days[0])+' · '+date(days[1]);
    const scored=points?.length===2&&points.every(Number.isFinite);
    let scope=pair+' 두 날을 먼저 비교했어요.';
    if(scored){
      const lead=points[0]>points[1]?0:1;
      const gap=Math.abs(points[0]-points[1]);
      scope=gap?date(days[lead])+'의 점수가 '+date(days[1-lead])+'보다 '+gap+'점 높아요.'
        :pair+' 두 날 모두 '+points[0]+'점으로 같아요.';
    }
    if(days.length>2)scope+=' 남은 '+(days.length-2)+'개 후보도 본편에서 함께 비교해요.';
    const cue={
      '이사':'승강기 예약이 어렵다면 어느 날로 옮길까요? 날짜별 가점의 이유와 대안, 이사업체에 확인할 말까지 짚어요.',
      '개업':'가오픈 일정을 먼저 잡아도 될까요? 후보별 순위와 근거를 읽고, 계약부터 첫 주문까지 준비할 시간을 가늠해 보세요.',
      '결혼식':'원하는 예식장에 한 날짜만 남았다면 무엇을 확인할까요?',
      '계약체결':'서명할 날을 정하기 전에 어떤 조건부터 확인할까요?'
    }[event];
    if(event==='이사'||event==='개업')return scope+' '+cue;
    return scope+' '+(cue||'날짜를 확정하기 전에 무엇부터 확인할까요?')+' '+(partner?'두 사람':'본인')+'의 사주에 비춰 '+event+' 후보별 순위와 이유를 읽고, 미리 물어볼 말도 챙겨 가세요.';
  }

  function offer(comparison,recordPreview=true,points) {
    const id=journeyId(comparison.event);
    const journey=window.TaekilReportJourney;
    const theme=({
      '결혼식':['예식일','예식 날짜 비교','예식장과 하객 일정을 함께 맞추려면'],
      '계약체결':['계약일','계약 날짜 비교','서명과 지급 일정을 맞추려면'],
      '이사':['이삿날','이사 날짜 비교','이삿날에 잔금과 열쇠 인도가 겹친다면'],
      '개업':['개업일','개업 준비','첫 영업 전에 시험할 시간이 있으려면']
    })[comparison.event]||['후보일','정밀 택일','두 날짜에서 정할 일'];
    const [dayName,subject,prompt]=theme;
    const adminPreview=client.canPreviewAsAdmin();
    const moving=comparison.event==='이사';
    const opening=comparison.event==='개업';
    const card = node('section','','date-report-offer');
    if(opening)card.classList.add('opening-report-offer');
    card.append(window.TaekilPaidPageSample.turn(opening?'opening':moving?'moving':'date',''));
    const heading=node('h3',prompt,'date-offer-heading');
    const next=node('p',comparisonNext(comparison,points),'date-offer-next');
    const byline=(moving?'담원의 ':opening?'기윤의 ':'정밀 택일 · ')+subject;
    card.append(node('span',byline+(adminPreview?' · 관리자용':''),'payment-eyebrow'),heading,next);
    if(adminPreview)card.append(node('p','결제 없이 정밀 비교를 열 수 있어요.','report-expiry-note'));
    const length=node('p','','report-offer-length');
    const standardPages=opening?9:moving?7:6;
    length.append(node('strong','A4 기준 약 '+(standardPages+comparison.days.length)+'쪽'),
      ' · 후보일 '+comparison.days.length+'개, 표지와 목차 포함');
    card.append(length);
    const confirmation = node('ul','','date-report-selection');
    for (const day of comparison.days) confirmation.append(node('li',dayLabel(day)));
    card.append(confirmation);
    if(!adminPreview){
      card.append(window.TaekilPurchaseFolios(id));
      journey?.watch(id,'end',next);
    }
    const status = node('p');
    status.setAttribute('role','status');
    const paused = node('p','신규 결제를 잠시 중단했어요. 정밀 택일이 포함된 기존 이용권 보유자는 아래에서 정밀 비교를 열 수 있어요.');
    paused.setAttribute('data-checkout-paused','');

    async function submit(purchase,asAdmin=false,passId=null) {
      if (!card.isConnected || !card.closest('#view-tool.visible')) return false;
      const token = accountStore.snapshot();
      if (!token.owner) {
        client.openOfferLogin('tool',comparison,false,false);
        status.textContent = '로그인한 뒤 아래 버튼을 다시 눌러 주세요.';
        return false;
      }
      const prepare=benefit=>request(passId?{operation:'coupon-open',passId,comparison,switchToPass:true}:asAdmin?{operation:'admin-open',comparison}:
        {operation:'prepare',comparison,checkout:purchase,expectedPrice:5900,allowResume:true,...benefit},token);
      const data=purchase&&!asAdmin&&!passId?await client.withDiscount(5900,prepare,()=>accountStore.current(token)&&card.isConnected&&card.closest('#view-tool.visible'),opening?'개업 준비':moving?'이사 날짜 비교':'정밀 택일'):await prepare({});
      if(!data){status.textContent='할인 쿠폰은 사용하지 않았어요.';return false;}
      if (!accountStore.current(token) || !card.isConnected || !card.closest('#view-tool.visible')) return false;
      if (data.state === 'ready') {
        if(data.id&&accountStore.getItem(pendingKey)===data.id)accountStore.removeItem(pendingKey);
        const result=reportCard(data);
        window.TaekilReportReview?.mount(result,'date',data);
        card.replaceChildren(result,node('p','내 기록에 저장했어요.'));
        dateRead(result,data);
        client.revealReportStart(result);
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
        return client.showResume(status,data,pendingKey,purchase ? 5900 : undefined,'date',id);
      }
      if(data.state!=='checkout'){
        if(purchase)journey?.event(id,'error');
        status.textContent='주문 상태를 확인하지 못했어요. 내 기록에서 구매 내역을 확인해 주세요.';
        return false;
      }
      const opened=client.pay(data,{price:5900,name:'정밀 택일 1건권',pendingKey,
        metricTopic:'date',journeyId:id,returnFlag:'dateReport',memo:'선택한 후보일 2~5개 정밀 비교 리포트 1건'});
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
    const buy = action((accountStore.owner()?'':'로그인 후 ')+subject+' 결제하기',async () => {
      if(!card.closest('#view-tool.visible')||!checkout.requireOpen())return;
      const token=accountStore.snapshot();
      if(!token.owner){
        window.TaekilCampaign?.activity('buy_date');
        journey?.event(id,'buy');
        client.openOfferLogin('tool',comparison);
        return;
      }
      try {
        await checkout.run(async () => {
          window.TaekilCampaign?.activity('buy_date');
          journey?.event(id,'buy');
          rememberComparison(comparison,token);
          journey?.remember(id);
          const loaded=await checkout.loadSdk();
          if(!accountStore.current(token)||!card.closest('#view-tool.visible'))return false;
          if (!loaded) {
            window.TaekilCampaign?.activity('openError_date');
            journey?.event(id,'openError');
            status.textContent='결제창에 연결하지 못했어요. 이 버튼을 눌러 다시 시도해 주세요.';
            return false;
          }
          return submit(true);
        });
      } catch(error) {
        if(accountStore.current(token)&&card.closest('#view-tool.visible')){
          journey?.event(id,'error');
          status.textContent=error.message;
        }
      }
    },opening?'sr-primary':'btn btn-primary');
    buy.setAttribute('data-checkout-action','');
    if(recordPreview&&!adminPreview){
      window.TaekilCampaign?.activity('preview_date');
      journey?.event(id,'preview');
    }
    const methods=opening?node('section','','sr-access-methods'):card;
    if(opening){
      const gate=node('section','','sr-gate opening-report-gate');
      gate.append(node('h3','전체 리포트로 이어 읽기'));
      if(adminPreview)methods.append(node('h4','관리자 열람'));
      gate.append(methods);
      card.append(gate);
    }
    const price=node('p','','date-journey-price');
    if(!adminPreview){
      const benefit=!accountStore.owner()&&journey?.benefit(id);
      if(benefit)methods.append(benefit);
      price.append(node('strong','5,900원'),node('span','1회 결제 · 자동 갱신 없음'));
      window.TaekilReportCoupons.previewPrice(price.firstElementChild,5900);
      methods.append(price,paused,checkout.statusNote(),buy,node('p',client.retentionNotice,'report-expiry-note'));
      journey?.watch(id,'price',price);
    }
    if(!opening) methods.append(included);
    if(!adminPreview && accountStore.owner()){
      const coupon=window.TaekilReportCouponUse.control('taekilso_date_report',passId=>submit(false,false,passId));
      methods.append(coupon);
      client.resumeCoupon('tool',comparison,coupon);
    }else if(!adminPreview){
      methods.append(action('로그인 후 쿠폰 사용',()=>client.openOfferLogin('tool',comparison,true),opening?'sr-secondary':'btn report-guest-coupon'));
    }
    if(opening) methods.append(included);
    methods.append(status);
    if(!recordPreview&&!adminPreview&&accountStore.owner()&&journey?.returned(id)){
      rememberComparison(comparison,accountStore.snapshot());
      requestAnimationFrame(()=>{
        if(card.closest('#view-tool.visible'))price.scrollIntoView({block:'center',behavior:'instant'});
      });
    }
    const example=offerExample(comparison.event);
    const back=action('내 후보일의 정밀 비교로 돌아가기',()=>{
      const heading=card.querySelector('h3');
      heading.tabIndex=-1;
      heading.focus({preventScroll:true});
      heading.scrollIntoView({block:'start',behavior:'instant'});
    },'date-report-text-button');
    card.append(example,back);
    if(!adminPreview&&window.IntersectionObserver){
      const quick=node('div','','opening-quick opening-offer-quick date-journey-dock');
      quick.hidden=true;
      const label=dayName+' 본편 보기';
      quick.append(action(label+' · 5,900원',()=>window.TaekilOpeningReport.jump(price,'center'),'sr-primary'));
      window.TaekilReportCoupons.previewPrice(quick.firstElementChild,5900,label+' · 쿠폰가 {price}');
      card.append(quick);
      const seen=new Set();
      const observer=new IntersectionObserver(entries=>{
        if(!quick.isConnected){observer.disconnect();return;}
        for(const entry of entries)entry.isIntersecting?seen.add(entry.target):seen.delete(entry.target);
        quick.hidden=!seen.has(card.closest('.tool-exact-results'))||seen.has(price)||seen.has(buy)||seen.has(included)||seen.has(status);
      },{rootMargin:'-74px 0px -84px'});
      requestAnimationFrame(()=>{
        const results=card.closest('.tool-exact-results');
        if(quick.isConnected&&results)for(const element of [results,price,buy,included,status])observer.observe(element);
      });
    }
    displayedOffer={card,comparison,points};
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
      if(!detail.querySelector('.date-report-result')){
        const result=reportCard(record);
        window.TaekilReportReview?.mount(result,'date',record);
        detail.append(result);
        dateRead(result,record);
        if(open&&detail.closest('#view-history.visible'))client.revealReportStart(result);
      }
      else if(!record.adminPreview){
        window.TaekilCampaign?.activity('read_date');
        window.TaekilReportJourney?.event(journeyId(record.report.event),'read');
      }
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
      returnPoint=null;
    }else if(owner && displayedOffer?.card.isConnected){
      const previous=displayedOffer;
      previous.card.replaceWith(offer(previous.comparison,false,previous.points));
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
  const movingExample=document.querySelector('[data-moving-report-example]');
  if (movingExample) movingExample.append(exampleDisclosure(null,'이사'));
  const openingExample=document.querySelector('[data-opening-report-example]');
  if(openingExample)openingExample.append(exampleDisclosure(null,'개업'));
  window.TaekilDateReport = {offer,movingPreview,resume};
})();
