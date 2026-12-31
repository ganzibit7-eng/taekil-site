(() => {
  const view = document.getElementById('view-tool');
  const form = document.getElementById('toolFormAnchor');
  if (!view || !form) return;

  const modeGroup = form.querySelector('.tool-date-mode');
  const modes = [...modeGroup.querySelectorAll('[data-date-mode]')];
  const dates = form.querySelector('.tool-exact-dates');
  const output = form.querySelector('.tool-exact-output');
  const error = output.querySelector('.tool-exact-error');
  const results = output.querySelector('.tool-exact-results');
  const title = dates.querySelector('h2');
  const dateFields = ['exactDateFirst', 'exactDateSecond'].map(id => document.getElementById(id));
  const extras = document.getElementById('exactDateExtras');
  const addDate = document.getElementById('addExactDate');
  const dateFormat = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'full' });
  const field = id => document.getElementById(id);
  const eventType = () => form.querySelector('.event-opt.active').dataset.val;
  const fixed = form.querySelector('.tool-fixed-date');
  const booked = field('fixedEventDate');
  const prep = field('fixedEventPlan');
  const fixedError = fixed?.querySelector('.tool-exact-error');
  const topics = {
    '결혼식': {
      advice: '예식장 예약이 안 되거나 양가가 모이기 힘든 날은 제외해 보세요.',
      check: ['예식장 예약', '양가 일정', '하객 이동'],
      tasks: ['예식장에 예약 확정 시각과 변경 기한을 묻기', '양가 도착 시각과 사진 촬영 순서 맞추기', '하객 교통편과 주차 안내 보내기']
    },
    '이사': {
      advice: '잔금 이체 후 짐차가 도착하기 전에 열쇠를 받기 어려운 날은 제외해 보세요.',
      check: ['잔금·열쇠 인도', '짐차 예약', '엘리베이터'],
      tasks: ['잔금 이체와 열쇠 인도 시각 맞추기', '짐차 출발과 새집 도착 사이에 여유 두기', '양쪽 집의 엘리베이터와 주차 공간 예약하기']
    },
    '개업': {
      advice: '점포를 인도받고 주문부터 결제까지 시험할 여유가 없는 날은 제외해 보세요.',
      check: ['공사·인도', '영업 준비', '인력 일정'],
      tasks: ['공사 마감과 매장 인도일 확인하기', '첫 주문부터 결제와 취소까지 직접 시험하기', '첫날 함께할 사람과 각자 맡을 일 정하기']
    },
    '계약체결': {
      advice: '최종 문서를 확인하기 어렵거나 서명할 사람이 모일 수 없는 날은 제외해 보세요.',
      check: ['초안 검토', '서명 일정', '대금 이체'],
      tasks: ['조건과 금액을 최종 문서와 대조하기', '서명할 사람과 서류 준비 시각 맞추기', '이체 일정과 사본 보관 방법 확인하기']
    }
  };
  const dayKey = date => [String(date.getFullYear()).padStart(4,'0'), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
  const activeDialog = () => document.querySelector('dialog.date-export-preview');
  const dateAction = (text, handler, style='date-report-text-button') => {
    const button = item('button',text,style);
    button.type = 'button';
    button.addEventListener('click',handler);
    return button;
  };

  // Calendar descriptions are built only from our event checklist. Fold UTF-8 lines for mobile readers.
  function downloadCalendar(summary, day, tasks) {
    const next = parseDate(day);
    next.setDate(next.getDate()+1);
    const stamp = new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z');
    const iso = day.replace(/-/g,'');
    const encoder = new TextEncoder();
    const fold = line => {
      let size=0, result='';
      for (const ch of line) {
        const width=encoder.encode(ch).length;
        if (size+width>75) { result+='\r\n '; size=1; }
        size+=width;
        result+=ch;
      }
      return result;
    };
    const lines = [
      'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Taekilso//Dates//KO','BEGIN:VEVENT',
      'UID:'+Date.now()+'@taekilso','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+iso,
      'DTEND;VALUE=DATE:'+dayKey(next).replace(/-/g,''),'SUMMARY:'+summary,
      ...(tasks.length ? ['DESCRIPTION:'+tasks.join('\\n')] : []),
      'END:VEVENT','END:VCALENDAR',''
    ];
    const file = new Blob([lines.map(fold).join('\r\n')],{type:'text/calendar;charset=utf-8'});
    const a = item('a');
    a.href=URL.createObjectURL(file);
    a.download=summary+'_'+iso+'.ics';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }

  function preview(type, event, days, {confirmed=false, example=false}={}) {
    if (!Object.hasOwn(topics,event) || !days.length || days.some(day=>!parseDate(day))) return;
    if (activeDialog()) return;
    const calendar=type==='calendar', print=type==='print';
    const sharing=type==='share' && typeof navigator.share==='function';
    const dialog=item('dialog','','date-export-preview');
    const heading=item('h2',calendar?'캘린더에 담을 내용':print?'인쇄할 내용':'함께 나눌 내용');
    heading.id='dateExportTitle';
    dialog.setAttribute('aria-labelledby',heading.id);
    const select=item('select');
    if (calendar && days.length>1) {
      const label=item('label','일정에 담을 후보일');
      days.forEach(day=>select.add(new Option(dateFormat.format(parseDate(day)),day)));
      label.append(select);
      dialog.append(label);
    }
    dialog.prepend(heading);
    const summary=(example?'가상 예시 · ':'')+event+(confirmed?' 일정':' 후보일');
    const excerpt=item('div','','date-export-text');
    const check=item('input');
    check.type='checkbox';
    check.checked=true;
    const include=item('label');
    include.append(check,'준비 목록 포함');
    const selected=()=>calendar?[select.value||days[0]]:days;
    const tasks=()=>check.checked?topics[event].tasks.map((task,i)=>(i+1)+'. '+task):[];
    const refresh=()=>{
      excerpt.textContent=[summary,...selected().map(day=>dateFormat.format(parseDate(day))),...(check.checked?['',...tasks()]:[])].join('\n');
    };
    select.addEventListener('change',refresh);
    check.addEventListener('change',refresh);
    refresh();
    const status=item('p',calendar?'이 기기에 일정 파일을 내려받아요. 열어서 저장할 캘린더를 고르세요.':'위 내용만 담아요. 생년월일과 직접 쓴 메모는 포함하지 않아요.');
    status.setAttribute('role','status');
    const actions=item('div','','date-export-actions');
    const close=()=>dialog.close();
    const confirm=dateAction(calendar?'일정 파일 받기':print?'인쇄 · PDF':sharing?'공유하기':'복사하기',async()=>{
      confirm.disabled=true;
      try {
        if (calendar) downloadCalendar(summary,selected()[0],tasks());
        else if (print) {
          document.querySelector('.moving-print-sheet')?.remove();
          const sheet=item('section',excerpt.textContent,'moving-print-sheet');
          document.body.append(sheet);
          dialog.close();
          window.addEventListener('afterprint',()=>sheet.remove(),{once:true});
          window.print();
          return;
        }
        else if (sharing) await navigator.share({title:summary,text:excerpt.textContent});
        else {
          await navigator.clipboard.writeText(excerpt.textContent);
          showToast('날짜와 선택한 내용을 복사했어요.');
        }
        close();
      } catch (error) {
        if (error.name!=='AbortError') status.textContent='이 기기에서 열 수 없어요. 위 내용을 길게 눌러 복사해 주세요.';
      } finally {confirm.disabled=false;}
    },'btn btn-primary');
    actions.append(dateAction('취소',close),confirm);
    dialog.append(excerpt,include,status,actions);
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    document.body.append(dialog);
    dialog.showModal();
  }

  function clearPrep() {
    if (!fixed) return;
    prep.replaceChildren();
    prep.hidden=true;
    fixedError.textContent='';
    booked.removeAttribute('aria-invalid');
  }

  function exportActions(day, event, confirmed=false) {
    const actions=item('div','','tool-exact-card-actions');
    for (const [name,mode] of [['캘린더 추가','calendar'],['날짜 공유','share']]) {
      const button=dateAction(name,()=>preview(mode,event,[day],{confirmed}));
      button.setAttribute('aria-label',dateFormat.format(parseDate(day))+' '+name);
      actions.append(button);
    }
    return actions;
  }

  booked?.addEventListener('input',clearPrep);
  booked?.addEventListener('change',()=>{
    clearPrep();
    const direct=fixed.querySelector('.date-quick-entry');
    if (direct) direct.open=false;
  });
  window.addEventListener('DOMContentLoaded',()=>window.TaekilDateEntry?.mountNative(booked,'확정한 날짜'),{once:true});
  field('checkEventPlan')?.addEventListener('click',()=>{
    clearPrep();
    const direct=fixed.querySelector('.date-quick-entry[open]');
    if (direct) {
      direct.querySelector('button').click();
      if (direct.open) return;
    }
    const event=eventType(), day=booked.value;
    if (!booked.validity.valid || !parseDate(day)) {
      fixedError.textContent='확정한 날짜를 확인해 주세요.';
      booked.setAttribute('aria-invalid','true');
      booked.focus();
      return;
    }
    const title=item('h3',dateFormat.format(parseDate(day))+' · '+event);
    title.tabIndex=-1;
    const list=item('div','','date-prep-checks');
    for (const task of topics[event].tasks) {
      const label=item('label');
      const check=item('input');
      check.type='checkbox';
      label.append(check,item('span',task));
      list.append(label);
    }
    prep.append(title,list,item('p','확인 표시는 이 화면에만 남아요. 내 계정에 저장되지 않아요.'),exportActions(day,event,true));
    prep.hidden=false;
    title.focus({preventScroll:true});
    prep.scrollIntoView({block:'nearest',behavior:'instant'});
  });

  // Keep availability local to this result. Never alter the saju score or the paid report request.
  function shortlist(candidates, event, excluded = new Map(), onChange) {
    const panel=item('section','','date-shortlist');
    const records=candidates.map(c=>({day:dayKey(c.date),date:c.date,points:to100(c.score),source:c})).sort((a,b)=>b.points-a.points);
    const summary=item('p','','date-plan-choice');
    summary.setAttribute('role','status');
    const {advice,check}=topics[event];
    panel.append(item('h3','내 일정에 맞춰 보기'),summary,item('p',advice));
    const details=item('details');
    const label=item('summary');
    details.append(label,item('p','여기서 고른 조건은 내 일정에만 반영해요. 원래 택일 점수와 리포트 신청 목록은 그대로예요.'));
    records.forEach(({day,date,points})=>{
      const row=item('div','','date-plan-row');
      const name=dateFormat.format(date);
      const select=item('select');
      select.setAttribute('aria-label',name+' 일정 조건');
      select.add(new Option('후보에 포함',''));
      for (const reason of [...check,'그 밖의 일정']) select.add(new Option(reason+' · 제외',reason));
      select.value=excluded.get(day)||'';
      select.addEventListener('change',()=>{
        if (select.value) excluded.set(day,select.value);
        else excluded.delete(day);
        row.classList.toggle('date-set-aside',excluded.has(day));
        update();
      });
      row.classList.toggle('date-set-aside',excluded.has(day));
      row.append(item('span',name+' · '+points+'점'),select);
      details.append(row);
    });
    function update() {
      const available=records.filter(({day})=>!excluded.has(day));
      const count=records.length-available.length;
      const [first,second]=available;
      const name=entry=>dateFormat.format(entry.date);
      const entries=first?[['우선일',first]]:[];
      if (second) entries.push([second.points===first.points?'동점 후보':'대안일',second]);
      summary.replaceChildren();
      for (const [key,value] of entries) {
        const line=item('span');
        line.append(item('strong',key),name(value));
        summary.append(line);
      }
      if (!entries.length) summary.textContent='모두 제외했어요. 일정을 조율한 날은 ‘후보에 포함’으로 되돌려 주세요.';
      label.textContent=count?'제외한 날 '+count+'개 · 이유 보기와 복원':'예약과 일정이 맞지 않는 날 제외하기';
      onChange?.(available.map(entry=>entry.source));
    }
    update();
    panel.append(details);
    return panel;
  }

  const rangeExcluded=new Map();
  let rangeSource;
  let eligible=[];
  function mountRange(host,candidates,event) {
    if (rangeSource!==window.__chronological) {
      rangeSource=window.__chronological;
      rangeExcluded.clear();
    }
    const compare=field('compareRecommendedDates');
    host.append(shortlist(candidates,event,rangeExcluded,available=>{
      eligible=available;
      compare.hidden=available.length<2;
      compare.textContent='내 일정에 맞는 두 날짜 비교하기';
    }));
  }
  window.TaekilDatePlan = {preview,mountRange,dayKey};
  let owner=window.accountStore?.owner();
  window.addEventListener('taekilso:authChanged',()=>{
    const next=window.accountStore?.owner();
    if (next===owner) return;
    activeDialog()?.close();
    if (owner) {
      clearPrep();
      if (booked) booked.value='';
    }
    eligible=[];
    rangeSource=null;
    rangeExcluded.clear();
    owner=next;
  });

  function resetComparison() {
    error.textContent = '';
    [...dateFields, ...extras.querySelectorAll('input[type="date"]')].forEach(input => input.removeAttribute('aria-invalid'));
    results.hidden = true;
    results.replaceChildren();
  }

  function setMode(mode) {
    const comparing = mode === 'exact';
    const isFixed = mode === 'fixed';
    view.dataset.comparisonMode = mode;
    modes.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.dateMode === mode)));
    dates.hidden = !comparing;
    output.hidden = !comparing;
    if (fixed) fixed.hidden = !isFixed;
    if (isFixed) fixed.querySelector('h3').textContent = eventType()+' 준비 목록';
    if (comparing) title.textContent = eventType() === '결혼식' ? '예식 후보일 비교' : eventType() + ' 후보일 비교';
    resetComparison();
  }

  function parseDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(value + 'T00:00:00');
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
  }

  function birthElement(prefix) {
    const scope = prefix === 'birth' ? 'birth' : 'partner';
    const date = resolveBirthDate(field(prefix + 'Date').value, getCalType(scope + 'CalType'), field(scope + 'Leap').checked);
    return date ? ohaengOf(dayGanjiIndex(date)) : null;
  }

  function stop(text, input) {
    error.textContent = text;
    input?.focus();
  }

  function item(tag, text, className) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function dateInterval(comparison) {
    const [early,late]=comparison.days.slice(0,2).sort();
    const gap=(Date.parse(late+'T00:00:00Z')-Date.parse(early+'T00:00:00Z'))/86400000;
    const format=new Intl.DateTimeFormat('ko-KR',{month:'long',day:'numeric',...(early.slice(0,4)!==late.slice(0,4)&&{year:'numeric'})});
    const [first,last]=[early,late].map(day=>format.format(parseDate(day)));
    const moving=comparison.event==='이사';
    const section=item('section','','date-free-interval');
    section.append(item('h3',first+' → '+last+' · '+gap+'일 차이'));
    const cue=moving
      ? gap===1?'두 날 중 하루만 늦어져도 짐을 맡겨야 할 수 있어요. 기존 집을 비우는 시각과 새집 열쇠를 받는 시각을 비교해 보세요.'
        :'늦은 날을 택하면 지금 집에서 '+gap+'일 더 지낼 수 있나요? 기존 집을 비우는 날부터 새집에 들어가는 날까지 짐을 둘 곳도 확인해 보세요.'
      : gap===1?'두 날 사이에 온전히 비는 날이 없어요. 장비나 결제 단말기를 손봐야 한다면 첫날은 시험 운영에만 쓰세요. 다음 날 정식 개업까지 미리 공지하는 건 말리고 싶어요.'
        :'앞 날짜에 가오픈하고 뒤 날짜에 정식으로 문을 연다면, 그 사이에 '+(gap-1)+'일이 있어요. 이 중 하루는 주문부터 결제까지 손님처럼 다시 해 보세요. 첫날 발견한 문제가 그대로라면 정식 개업을 서두르지 않는 게 좋아요.';
    section.append(item('p',cue));
    const practice=window.TaekilStoryPractice?.(moving?'move':'bakery',{first,last});
    if(practice)section.append(practice);
    return section;
  }

  function render(candidates, comparison, recordPreview = true, profile) {
    const moving = comparison.event === '이사';
    const heading = item('h2', moving ? '내 이사 날짜 두 개 비교' : '후보일 비교 결과');
    heading.id = 'toolExactResultTitle';
    heading.tabIndex = -1;
    const points = candidates.map(candidate => to100(candidate.score));
    const [first, second] = points;
    const summary = first === second
      ? '두 후보의 표시 점수가 같아요.'
      : `${first > second ? '첫 번째' : '두 번째'} 후보일이 택일 기준에서 ${Math.abs(first - second)}점 높아요.`;
    const cards = item('div', '', 'tool-exact-cards');
    candidates.forEach((candidate, index) => {
      const card = item('article', '', 'tool-exact-card');
      const caption = item('h3', dateFormat.format(candidate.date));
      const score = item('strong', points[index] + '점', 'tool-exact-score');
      const reasons = item('ul');
      for (const reason of candidate.reasons) reasons.append(item('li', reason));
      if (!candidate.reasons.length) reasons.append(item('li', '기본 비교 기준에서 두드러지는 항목이 없어요.'));
      if (!candidate.lunarInfo) reasons.append(item('li', '음력 달력 정보를 확인할 수 없어 손없는 날 가점은 빠졌어요.'));
      card.append(caption, score, item('p', `${candidate.ganji}(${candidate.ganjiHanja}) · ${candidate.ohaeng} 기운`), reasons);
      card.append(exportActions(dayKey(candidate.date),comparison.event));
      cards.append(card);
    });
    const practical = comparison.event === '결혼식'
      ? '예식장 예약과 하객 일정도 함께 살펴보세요.' : '실제로 가능한 시간과 준비 일정도 함께 살펴보세요.';
    const comparisonNote = moving
      ? window.TaekilDateReport.movingPreview(candidates, comparison, points)
      : item('p', summary + ' ' + practical, 'tool-exact-note');
    const consult = item('button', '이 후보일로 AI 상담하기', 'btn');
    consult.type = 'button';
    const compared = candidates.map(({ganji}, index) => ({day:comparison.days[index],points:points[index],ganji}));
    consult.addEventListener('click', () =>
      window.TaekilGuidedConsultation.fromDates(consult, comparison.event, compared, profile));
    results.replaceChildren(
      heading,
      item('p', (comparison.partner ? '두 사람의 생년월일을 함께 반영했어요.' : '입력한 한 분의 생년월일을 반영했어요.') +
        (comparison.days.length>2?' 후보 '+comparison.days.length+'개 중 처음 입력한 두 날짜를 무료로 비교해요.':'')),
      cards,
      shortlist(candidates,comparison.event),
      comparisonNote,
      ...(moving||comparison.event==='개업'?[dateInterval(comparison)]:[]),
      consult,
      window.TaekilDateReport.offer(comparison, recordPreview, points)
    );
    results.hidden = false;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  field('compareExactDates').addEventListener('click', () => {
    resetComparison();
    const active = [...dateFields, ...[...extras.querySelectorAll('input[type="date"]')].filter(input => input.value)];
    const selected = active.map(input => parseDate(input.value));
    const invalid = selected.indexOf(null);
    if (invalid !== -1) {
      active[invalid].setAttribute('aria-invalid', 'true');
      return stop('비교할 후보일을 확인해 주세요. 처음 두 날짜는 꼭 입력해 주세요.', active[invalid]);
    }
    const duplicate = active.findIndex((input,index) => active.findIndex(other=>other.value===input.value)!==index);
    if (duplicate !== -1) {
      active[duplicate].setAttribute('aria-invalid', 'true');
      return stop('서로 다른 날짜를 골라 주세요.', active[duplicate]);
    }
    const mine = birthElement('birth');
    if (!mine) return stop('본인의 생년월일을 확인해 주세요.', field('birthYear'));
    const withPartner = field('coupleToggle').checked;
    const partner = withPartner ? birthElement('partnerBirth') : null;
    if (withPartner && !partner) return stop('상대방 생년월일을 확인해 주세요.', field('partnerYear'));
    const comparison = { event:eventType(), days:active.map(input=>input.value), mine, partner };
    const profile = {date:field('birthDate').value,calType:getCalType('birthCalType'),isLeap:field('birthLeap').checked};
    render(selected.slice(0,2).map(date => buildTaekilCandidate(date, comparison.event, mine, partner)), comparison, true, profile);
  });

  let nextDateId = 0;
  addDate.addEventListener('click', () => {
    if (extras.childElementCount >= 3) return;
    const wrap = item('div','','field date-report-extra');
    const label = item('label','추가 후보일');
    const input = item('input');
    input.type = 'date';
    input.id = 'exactDateExtra' + ++nextDateId;
    label.htmlFor = input.id;
    const remove = item('button','삭제','date-report-text-button');
    remove.type = 'button';
    remove.setAttribute('aria-label','추가 후보일 삭제');
    remove.addEventListener('click', () => {
      wrap.remove();
      addDate.hidden = false;
      addDate.focus();
      resetComparison();
    });
    wrap.append(label,input,remove);
    extras.append(wrap);
    window.TaekilDateEntry?.mountNative(input,'추가 후보일');
    addDate.hidden = extras.childElementCount === 3;
    input.focus();
    resetComparison();
  });

  modes.forEach(button => button.addEventListener('click', () => {
    setMode(button.dataset.dateMode);
    modeGroup.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }));
  const eventCards = [...view.querySelectorAll('[data-tool-event]')];
  const eventPicker = field('eventPicker');
  function syncEventCards() {
    const selected = eventPicker.querySelector('.event-opt.active')?.dataset.val;
    for (const card of eventCards) card.setAttribute('aria-pressed', String(card.dataset.toolEvent === selected));
  }
  new MutationObserver(syncEventCards).observe(eventPicker, { attributes:true, subtree:true, attributeFilter:['aria-pressed'] });
  for (const chip of view.querySelectorAll('.filter-chip')) {
    new MutationObserver(() => {
      chip.setAttribute('aria-pressed', String(chip.classList.contains('active')));
    }).observe(chip, { attributes:true, attributeFilter:['class'] });
  }
  form.addEventListener('taekilso:toolEventChanged', () => {
    clearPrep();
    if (view.dataset.comparisonMode === 'fixed') setMode('fixed');
    if (view.dataset.comparisonMode === 'exact') setMode('exact');
  });
  function invalidateEditedDates(event) {
    if (!event.target.matches('input, select') || event.target.closest('.tool-exact-output, #results, .tool-fixed-date')) return;
    if (view.dataset.comparisonMode === 'exact') resetComparison();
    else field('results').style.display = 'none';
  }
  form.addEventListener('input', invalidateEditedDates);
  form.addEventListener('change', invalidateEditedDates);
  field('compareRecommendedDates').addEventListener('click',()=>{
    const candidates=(rangeSource===window.__chronological ? eligible : window.__visibleResultCandidates||[]).slice(0,2);
    if(candidates.length<2)return;
    setMode('exact');
    extras.replaceChildren();
    addDate.hidden=false;
    candidates.forEach(({date},i)=>{
      dateFields[i].value=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
      dateFields[i].dispatchEvent(new Event('change',{bubbles:true}));
    });
    field('compareExactDates').click();
  });
  document.querySelectorAll('[data-range-event]').forEach(link=>{
    link.addEventListener('click',()=>{
      goTo('tool',link.dataset.rangeEvent);
      setMode('range');
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        if(!view.classList.contains('visible')||view.dataset.comparisonMode!=='range')return;
        form.scrollIntoView({block:'start',behavior:'instant'});
        modeGroup.querySelector('[data-date-mode="range"]')?.focus({preventScroll:true});
      }));
    });
  });
  function openExactComparison(link) {
    setMode('exact');
    if (link.hasAttribute('data-direct-date-comparison')) {
      modeGroup.scrollIntoView({ block: 'center', behavior: 'instant' });
      modeGroup.querySelector('[data-date-mode="exact"]')?.focus({ preventScroll: true });
      return;
    }
    title.focus({ preventScroll: true });
  }
  document.querySelectorAll('[data-open-date-comparison]').forEach(link => {
    link.addEventListener('click', () => openExactComparison(link));
  });
  function restore(saved){
    if (!view.classList.contains('visible') || !saved || !Array.isArray(saved.days) ||
        saved.days.length < 2 || saved.days.length > 5 || !saved.days.every(parseDate) ||
        !CHEONGAN_OHAENG.includes(saved.mine) || (saved.partner !== null && !CHEONGAN_OHAENG.includes(saved.partner)) ||
        ![...form.querySelectorAll('.event-opt')].some(option => option.dataset.val === saved.event)) return false;
    selectToolEvent(saved.event);
    setMode('exact');
    extras.replaceChildren();
    addDate.hidden=false;
    for (let i = 2; i < saved.days.length; i++) addDate.click();
    [...dateFields, ...extras.querySelectorAll('input[type="date"]')].forEach((input, i) => {
      input.value = saved.days[i];
      input.dispatchEvent(new Event('change', {bubbles:true}));
    });
    render(saved.days.slice(0, 2).map(day => buildTaekilCandidate(parseDate(day), saved.event, saved.mine, saved.partner)), saved, false);
    results.querySelector('.date-report-offer').scrollIntoView({block:'start',behavior:'instant'});
    return true;
  }
  window.TaekilDateReport.restore=restore;
  window.addEventListener('DOMContentLoaded', () => {
    restore(window.TaekilAccountAge.takeReturnedOffer('tool'));
  }, {once:true});
  new MutationObserver(() => {
    if (!view.classList.contains('visible') && view.dataset.comparisonMode !== 'range') setMode('range');
  }).observe(view, { attributes: true, attributeFilter: ['class'] });
})();
