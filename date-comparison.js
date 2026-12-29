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

  function resetComparison() {
    error.textContent = '';
    [...dateFields, ...extras.querySelectorAll('input[type="date"]')].forEach(input => input.removeAttribute('aria-invalid'));
    results.hidden = true;
    results.replaceChildren();
  }

  function setMode(mode) {
    const comparing = mode === 'exact';
    view.dataset.comparisonMode = mode;
    modes.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.dateMode === mode)));
    dates.hidden = !comparing;
    output.hidden = !comparing;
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
      const actions = item('div','','tool-exact-card-actions');
      for (const [name, handler] of [['캘린더 추가',buildIcs],['날짜 공유',shareResult]]) {
        const button=item('button',name,'date-report-text-button');
        button.type='button';
        button.setAttribute('aria-label',dateFormat.format(candidate.date)+' '+name);
        button.addEventListener('click',()=>handler(candidate,comparison.event));
        actions.append(button);
      }
      card.append(actions);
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
      comparisonNote,
      ...(moving||comparison.event==='개업'?[dateInterval(comparison)]:[]),
      consult,
      window.TaekilDateReport.offer(comparison, recordPreview)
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
    if (view.dataset.comparisonMode === 'exact') setMode('exact');
  });
  function invalidateEditedDates(event) {
    if (!event.target.matches('input, select') || event.target.closest('.tool-exact-output, #results')) return;
    if (view.dataset.comparisonMode === 'exact') resetComparison();
    else field('results').style.display = 'none';
  }
  form.addEventListener('input', invalidateEditedDates);
  form.addEventListener('change', invalidateEditedDates);
  field('compareRecommendedDates').addEventListener('click',()=>{
    const candidates=(window.__visibleResultCandidates||[]).slice(0,2);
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
  window.addEventListener('DOMContentLoaded', () => {
    const saved = window.TaekilAccountAge.takeReturnedOffer('tool');
    if (!view.classList.contains('visible') || !saved || !Array.isArray(saved.days) ||
        saved.days.length < 2 || saved.days.length > 5 || !saved.days.every(parseDate) ||
        !CHEONGAN_OHAENG.includes(saved.mine) || (saved.partner !== null && !CHEONGAN_OHAENG.includes(saved.partner)) ||
        ![...form.querySelectorAll('.event-opt')].some(option => option.dataset.val === saved.event)) return;
    selectToolEvent(saved.event);
    setMode('exact');
    for (let i = 2; i < saved.days.length; i++) addDate.click();
    [...dateFields, ...extras.querySelectorAll('input[type="date"]')].forEach((input, i) => {
      input.value = saved.days[i];
      input.dispatchEvent(new Event('change', {bubbles:true}));
    });
    render(saved.days.slice(0, 2).map(day => buildTaekilCandidate(parseDate(day), saved.event, saved.mine, saved.partner)), saved, false);
    results.querySelector('.date-report-offer').scrollIntoView({block:'start',behavior:'instant'});
  }, {once:true});
  new MutationObserver(() => {
    if (!view.classList.contains('visible') && view.dataset.comparisonMode === 'exact') setMode('range');
  }).observe(view, { attributes: true, attributeFilter: ['class'] });
})();
