(() => {
  'use strict';

  const phases = [
    {key:'contract', name:'계약', fit:{
      supportive:'계약 조건과 인도일이 합의돼 있다면, 그날을 서명 후보로 두고 이후 실제 준비 시간을 따져보세요.',
      adjust:'조건이 아직 어긋나 있다면 서명 전에 임대료 적용일과 인도 상태를 문서로 합의해 두세요.',
      mixed:'동업자와 날짜에 대한 풀이가 갈려요. 한 사람만 계약을 서두르지 않도록 비용 분담과 변경 조건을 먼저 합의하세요.'
    }, checks:[
      '계약일과 실제로 공간을 인도받는 날을 구분해 두세요.',
      '임대료가 시작되는 날과 공사 가능한 기간을 나란히 확인해요.',
      '동업이라면 서명 전에 비용 부담과 의사결정 범위를 정리해요.'
    ]},
    {key:'soft', name:'가오픈', fit:{
      supportive:'오행이 고르게 맞는 후보에서 운영을 작게 시험해 볼 수 있어요. 정식 개업 전에 고칠 항목은 한두 가지로 좁혀보세요.',
      adjust:'제한된 시간이나 인원으로 가오픈할 수 있는지 살펴보세요. 문제가 생겼을 때 곧바로 멈추고 손볼 수 있는 규모면 충분해요.',
      mixed:'가오픈을 함께한다면 누가 손님을 맞고 누가 운영 문제를 기록할지 나눠두세요. 두 사람이 같은 속도로 준비할 필요는 없어요.'
    }, checks:[
      '결제·취소·환불을 손님 입장에서 한 번씩 연습해요.',
      '첫날에는 메뉴나 주문량을 줄여 어디서 대기가 생기는지 살펴요.',
      '직원이나 지인에게 안내, 주문, 문의 응대 중 무엇이 헷갈렸는지 물어봐요.'
    ]},
    {key:'launch', name:'정식 개업', fit:{
      supportive:'신고와 가오픈 점검이 끝나는 일정이라면 정식 개업 후보로 검토해 보세요. 가오픈에서 발견한 불편을 고칠 시간이 남는지도 살펴요.',
      adjust:'이날만 가능하다면 처음 운영할 시간과 규모에 여유를 두세요. 다른 후보도 가능하다면 두 날의 오행 근거와 준비 시간을 함께 비교해 보세요.',
      mixed:'두 사람의 결과가 엇갈리는 만큼, 정식 개업 당일 필수 역할을 누가 맡을 수 있는지 정한 뒤 다른 후보와 비교해 보세요.'
    }, checks:[
      '업종과 지역에 맞는 등록·신고 진행 상태를 확인해요.',
      '영업시간, 예약 가능 여부, 찾아오는 길을 지도와 공지에 같은 내용으로 올려요.',
      '급하게 소모품이 떨어지거나 결제가 멈췄을 때의 대안을 정해요.'
    ]}
  ];
  const formatter = new Intl.DateTimeFormat('ko-KR',{dateStyle:'full',timeZone:'UTC'});
  const label = day => formatter.format(new Date(day+'T00:00:00Z'));
  const difference = (first,second) =>
    (Date.parse(second+'T00:00:00Z') - Date.parse(first+'T00:00:00Z')) / 86400000;
  function el(tag,text,cls) {
    const node = document.createElement(tag);
    if(text) node.textContent = text;
    if(cls) node.className = cls;
    return node;
  }

  for(const button of document.querySelectorAll('[data-opening-compare]')){
    button.addEventListener('click',()=>goTo('tool','개업'));
  }
  document.querySelector('[data-opening-example-jump]')?.addEventListener('click',()=>{
    const excerpt = document.getElementById('opening-excerpt-title');
    excerpt.scrollIntoView({block:'start'});
  });

  function peopleBasis(candidate) {
    const people = candidate.people || [];
    return people.map(person=>person.label+' '+person.relation).join(' · ');
  }

  function highlights(report) {
    const section = el('section','','opening-highlights');
    const [first] = report.candidates;
    if(!first) return section;
    const tied = report.candidates.filter(candidate=>candidate.points===first.points);
    section.append(el('p','개업 후보일 요약','opening-kicker'),
      el('h4',tied.length>1 ? '같은 점수의 후보가 '+tied.length+'개예요' : label(first.day)+'부터 살펴봐요'));
    const metrics = el('dl','','opening-metrics');
    for(const [term,value] of [
      ['비교한 날짜',report.candidates.length+'개'],
      ['이날의 일진',first.ganji+' · '+first.element+' 기운'],
      ['비교 점수',first.points+'점']
    ]){
      const metric = el('div');
      metric.append(el('dt',term),el('dd',value));
      metrics.append(metric);
    }
    section.append(metrics);
    const bonuses = [
      first.eventWeight>0 ? '개업 유형 가점' : '',
      first.folkWeight>0 ? '손없는 날 가점' : ''
    ].filter(Boolean);
    if(tied.length>1) section.append(el('p',tied.map(date=>label(date.day)).join(', ')+'의 표시 점수가 같아요. 오행 근거와 실제 준비 기간을 비교해 보세요.'));
    else {
      const relation = peopleBasis(first);
      if(relation) section.append(el('p','이날의 오행 관계는 '+relation+'이에요. '+(bonuses.length ? bonuses.join('과 ')+'이 반영됐어요.' : '개업 유형과 손없는 날의 가점은 없어요.')));
    }
    const ranking = el('ol','','opening-ranking');
    ranking.setAttribute('aria-label','개업 후보일 비교 점수');
    for(const candidate of report.candidates){
      const row = el('li');
      const score = el('strong',candidate.points+'점');
      const bar = el('span','','opening-score-bar');
      bar.setAttribute('aria-hidden','true');
      bar.style.setProperty('--candidate-width',Math.min(100,Math.max(0,candidate.points))+'%');
      row.append(el('span',candidate.day.slice(0,4)===first.day.slice(0,4) ? shortDate(candidate.day) : candidate.day),score,bar);
      ranking.append(row);
    }
    section.append(ranking);
    return section;
  }

  function shortDate(day) {
    const [,month,date] = day.split('-').map(Number);
    return month+'월 '+date+'일';
  }

  function alternatives(report) {
    const section = el('section','','opening-alternative');
    const [first,second] = report.candidates;
    section.append(el('h4','첫 후보를 쓰기 어려울 때'));
    if(!second) return section;
    const days = difference(first.day,second.day);
    const timing = days>0 ? days+'일 더 준비할 수 있는 날이에요.' : Math.abs(days)+'일 앞당겨야 하는 날이에요.';
    const people = peopleBasis(second);
    const base = peopleBasis(first);
    const scene = el('img','','opening-alternative-photo');
    scene.src = '/assets/giyun-opening-threshold.webp';
    scene.alt = '';
    scene.width = 1080;
    scene.height = 608;
    scene.loading = 'lazy';
    scene.decoding = 'async';
    section.append(el('p',label(second.day)+'은 '+second.points+'점으로 비교됐어요. 첫 후보와 견주면 '+timing),
      el('p',first.points===second.points ? '두 날의 표시 점수는 같아요. 점수표에서 각 날짜에 더해진 기준을 비교해 보세요.'
        : people && people===base ? '두 날의 오행 관계는 모두 '+base+'으로 같아요. '+(first.points-second.points)+'점 차이가 달력의 가점에서 비롯됐는지 비교표를 살펴본 뒤, 두 날 중 준비를 마칠 수 있는 날을 고르세요.'
        : '첫 후보의 오행 관계는 '+base+'이고, 대체 후보는 '+people+'이에요. 날짜를 바꿀 때 이 차이와 실제 준비일을 함께 살펴보세요.'),scene);
    return section;
  }

  function stageAdvice(phase,candidate) {
    const weights = (candidate.people || []).map(person=>person.weight);
    const adjusts = weights.some(weight=>weight<0);
    const supports = weights.some(weight=>weight>0);
    if(adjusts && supports) return phase.fit.mixed;
    if(adjusts) return phase.fit.adjust;
    if(supports) return phase.fit.supportive;
    return phase.checks[0];
  }

  function planner(report,example) {
    const block = el('section','','opening-planner');
    const dates = [...report.candidates].sort((a,b)=>a.day.localeCompare(b.day));
    const byDate = new Map(dates.map(candidate=>[candidate.day,candidate]));
    const owner = window.accountStore.snapshot();
    const key = 'taekilso_opening_schedule_v1_'+dates.map(candidate=>candidate.day).join('_');
    let previous = {};
    if(example) previous = Object.fromEntries(phases.map((phase,index)=>[phase.key,dates[index]?.day]));
    else if(owner.owner){
      try { previous = JSON.parse(window.accountStore.getItem(key) || '{}') || {}; } catch (_) { /* Selection is optional. */ }
    }

    block.append(el('p','나의 개업 일정표','opening-kicker'),el('h4','개업까지, 세 번의 결정'),
      el('p','비교한 날짜를 각 단계에 배치해 준비 기간을 계산해요. 표시 점수는 모든 단계에서 같은 개업 택일 점수예요.'));
    const timeline = el('ol','','opening-timeline');
    const status = el('p','','opening-sequence');
    status.setAttribute('role','status');
    const selects = phases.map((phase,index)=>{
      const row = el('li');
      const marker = el('span',String(index+1),'opening-phase-index');
      marker.setAttribute('aria-hidden','true');
      const choices = el('label',phase.name,'opening-phase-label');
      const select = el('select');
      select.add(new Option('후보일 고르기',''));
      for(const {day} of dates) select.add(new Option(label(day),day));
      select.value = byDate.has(previous[phase.key]) ? previous[phase.key] : '';
      choices.append(select);
      const note = el('p','','opening-phase-note');
      const guide = el('details','','opening-phase-checks');
      guide.append(el('summary',phase.name+' 전에 확인할 것'));
      const list = el('ul');
      for(const check of phase.checks) list.append(el('li',check));
      guide.append(list);
      row.append(marker,choices,note,guide);
      timeline.append(row);
      select.addEventListener('change',()=>update(true));
      return {phase,select,note};
    });
    block.append(timeline,status);

    function update(save) {
      const selected = Object.fromEntries(selects.map(({phase,select})=>[phase.key,select.value]));
      const scheduled = selects.filter(({select})=>select.value);
      for(const {phase,select,note} of selects){
        const candidate = byDate.get(select.value);
        note.hidden = !candidate;
        if(candidate) {
          const facts = [candidate.ganji+'일',peopleBasis(candidate), '개업 기준 '+candidate.points+'점'].filter(Boolean);
          note.replaceChildren(el('strong',facts.join(' · ')),el('span',stageAdvice(phase,candidate)));
        }
      }
      const spans = scheduled.slice(1).map(({phase,select},i)=>{
        const left = scheduled[i];
        return {from:left.phase.name,to:phase.name,days:difference(left.select.value,select.value)};
      });
      const reversed = spans.find(span=>span.days<0);
      if(reversed) status.textContent = reversed.to+' 날짜가 '+reversed.from+'보다 앞서요. 날짜의 순서를 확인해 보세요.';
      else if(spans.length) {
        const intervals = spans.map(({from,to,days})=>from+' → '+to+' '+(days ? days+'일 간격' : '같은 날')).join(' · ');
        status.textContent = intervals+(spans.some(span=>span.days===0) ? '. 같은 날에 잡은 단계는 각각 시작할 시간과 그 사이에 마칠 일을 정해 보세요.' : '');
      }
      else status.textContent = '후보일을 두 곳 이상 배치하면 준비 기간을 확인할 수 있어요.';
      if(save && !example && owner.owner && window.accountStore.current(owner)){
        window.accountStore.setItem(key,JSON.stringify(selected));
      }
    }
    update(false);
    if(!example) block.append(el('small','날짜 배치는 이 기기에서 같은 계정으로 다시 볼 수 있어요.','opening-save-note'));
    return block;
  }

  function attach(report,example,box) {
    const banner = el('figure','','opening-report-plate');
    const image = el('img');
    image.src = '/assets/giyun-opening-ledger.webp';
    image.alt = '';
    image.width = 1280;
    image.height = 720;
    image.loading = 'lazy';
    image.decoding = 'async';
    banner.append(image);
    box.append(banner,highlights(report));
    return {plan:planner(report,example), alternative:alternatives(report)};
  }

  window.TaekilOpeningReport = {attach};
})();
