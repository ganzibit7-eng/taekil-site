/* Public catalogue only. No birth information, account records or checkout state. */
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TaekilReadings = api;
})(globalThis, () => {
  'use strict';
  const annual = {
    id:'year', route:'newyear-example', title:'2027 신년운세', guide:'연우', image:'assets/yeonwoo-moonlight.jpg',
    question:'올해 언제 힘을 싣고, 언제 쉬어 갈까요?', terms:'새해 신년 연간 월별 일 년 운세 한해 열두달 총운',
    preview:'가상 인물의 세 달과 내 사주 한 달', full:'일·돈·관계·생활, 열두 달과 향후 10년의 흐름', price:9900,
    best:'한 해 전체의 흐름을 먼저 보고 싶을 때', note:'내 한 달 풀이는 로그인 후 계정당 한 번 무료예요.'
  };
  const benefactor = {
    id:'eunwol', route:'eunwol', title:'귀인운', guide:'은월', image:'eunwol/eunwol-reading.webp',
    question:'도움이 되는 사람을 어떻게 알아볼까요?', terms:'귀인 사람 인간관계 조언 도움 인맥 협업 소개 동료',
    preview:'내 사주로 읽는 첫 장', full:'내게 필요한 도움의 모습과 관계에서 지켜야 할 선', price:6900,
    best:'누구에게 어떤 부탁을 건넬지 고민할 때', note:'은월과의 채팅은 일반 상담 횟수나 질문권을 사용해요.'
  };
  const topics = [
    ['love','연애·관계운','서화','assets/home-scene-seohwa.jpg','가까워질수록 왜 같은 말에 서운할까요?',
      '사랑 연인 연애운 애정 인연 만남 마음 썸 연락 결혼 관계','마음을 표현하는 방식, 관계가 깊어질 때와 말이 엇갈릴 때','상대 생일 없이 내 연애 방식을 알고 싶을 때'],
    ['wealth','재물운','도겸','assets/home-scene-dogyeom.jpg','바쁜 만큼 내 통장에도 돈이 남을까요?',
      '재물 돈 금전운 자산 지출 수입 소비 저축 사업 월급 부업','수입 기회와 지출이 갈리는 달, 돈이 새는 습관','어떤 일에 힘을 쏟아야 내 몫이 남을지 궁금할 때'],
    ['career','직업·이직운','무진','assets/home-reading-mujin.webp','지금 자리를 지킬까요, 옮겨 볼까요?',
      '직업운 직장 일 이직운 전직 퇴사 취업 진로 승진 연봉 적성','강점이 드러나는 환경과 이직 조건을 살필 시기','일을 바꿀지, 일하는 방식을 바꿀지 고민할 때'],
    ['reunion','재회운','이준','assets/consultant-ijun-choice-contact.webp','다시 안부를 묻기 전에 무엇을 볼까요?',
      '이별 재회 연락 옛연인 다시 전남친 전여친 헤어진 연애','연락을 고민하는 시기와 다시 관계를 이어갈 조건','헤어진 뒤 연락을 할지, 더 거리를 둘지 고민할 때']
  ].map(([id,title,guide,image,question,terms,full,best]) => ({
    id, route:'topic-'+id, title, guide, image, question, terms, full, best,
    price:id==='wealth'?9900:8900, preview:'내 사주로 읽는 첫 장', note:'전체 6장에 '+guide+' 후속 채팅 3회가 포함돼요.'
  }));
  const pair = {
    id:'pair',route:'relationship-report',title:'두 사람 궁합',guide:'두 사람 관계 리포트',image:'assets/relationship-report-couple.webp',
    question:'두 사람이 자꾸 어긋나는 순간은 언제일까요?',terms:'관계 연애 결혼 부부 친구 커플 애인 대화 상대 연인 궁합',
    preview:'두 사람의 일주 비교',full:'서로 잘 맞는 점과 대화 예시, 4주 실천 방법',price:7900,
    best:'두 사람의 생년월일을 알고, 서로의 차이가 궁금할 때'
  };
  const dates = [
    ['move','moving','이사 날짜 비교','담원','assets/moving-date-courtyard.webp','이삿날이 두 개라면 어떤 날을 고를까요?',
      '이사 이삿날 입주 잔금 집 손없는날','후보일별 근거, 대안과 가족에게 공유할 일정','입주와 이삿짐 일정까지 맞춰야 할 때'],
    ['opening','opening','개업 준비','기윤','assets/consultant-giyun-choice-before-opening.webp','계약부터 첫 영업까지 며칠이 필요할까요?',
      '개업 창업 영업 매장 가오픈 사업','계약·가오픈·정식 개업 날짜와 준비 간격','개업 준비 순서와 동업자의 일정까지 살필 때'],
    ['dates','tool','정밀 택일','후보일 비교','assets/sodam-date-comparison.jpg','같은 주말인데 점수가 왜 다를까요?',
      '결혼 결혼식 웨딩 예식 계약 문서 택일 개업 이사 손없는날','후보 2~5개의 근거와 차이, 대체 후보 비교','결혼·이사·개업·계약 후보를 나란히 놓고 싶을 때']
  ].map(([id,route,title,guide,image,question,terms,full,best]) => ({
    id,route,title,guide,image,question,terms:terms+' 날짜 날 택일',full,best,price:5900,preview:'두 날짜 기본 비교'
  }));
  const reports = [annual,benefactor,...topics,pair,...dates].map(x=>({...x,kind:'report'}));
  const folios={year:'newyear',eunwol:'eunwol',love:'seohwa',wealth:'dogyeom',career:'mujin',
    reunion:'ijun',pair:'relationship',move:'moving',opening:'opening',dates:'date'};
  const free = [
    ['today','오늘의 운세','오늘 내 사주에 맞는 행동 한 가지','오늘 일진 하루 데일리 행운','assets/home-scene-daily.jpg'],
    ['week','일진 달력','오늘부터 일주일의 일진과 오행','주간 달력 이번주 다음주 일주일 내일 오행','assets/moonlit-almanac.webp'],
    ['trial','내 사주 한 달 무료 풀이','생년월일과 관심 주제로 먼저 읽는 2027년','신년 연우 새해 월별 체험 한달 무료운세','assets/annual-overview-dawn-2027.webp'],
    ['basic','내 사주 첫 풀이','생년월일로 보는 오행과 성향','기본 사주 일주 만세력 성격 기질 오행','assets/home-scene-basic.jpg'],
    ['romance','나의 연애 성향','가까워질 때 드러나는 나의 표현 방식','연애 애정 성격 사랑 인연','assets/free-love-knot.jpg'],
    ['calendar','좋은 날짜 찾기','결혼·이사·개업·계약의 기본 택일','택일 결혼 이사 개업 계약 손없는날 일정','assets/free-date-sphere.jpg'],
    ['dream','꿈해몽','꿈에 나온 장면과 소재로 찾아보기','해몽 꿈 태몽 길몽 악몽','assets/dream-moon-thumb.webp']
  ].map(([id,title,question,terms,image])=>({id,title,question,terms,image,kind:'free'}));

  // An alias points to an existing destination rather than an invented search result.
  const chatTerms = {
    'first-date':'소개팅 썸 연애 인연', wedding:'결혼식 예식 결혼 날짜 웨딩', marriage:'부부 결혼 준비 신혼',
    'career-start':'취업 면접 직업 진로', 'side-job':'창업 부업 직장 사업 수입', saving:'돈 지출 금전 재물',
    'career-growth':'직장 일 이직 승진 회사', 'study-routine':'공부 루틴 학습', 'exam-planning':'시험 학업 공부 수험',
    'major-choice':'입시 학교 학업 대학', 'new-learning':'이직 공부 취미 배움', 'first-home':'자취 이사 집',
    'family-boundaries':'부모 가족 관계', 'work-rest':'직장 휴식 번아웃 생활', friendships:'인간관계 관계 모임 우정',
    'move-planning':'이사 입주 택일', 'opening-plan':'개업 창업 사업 택일', 'contract-prep':'계약 서류 문서 택일'
  };
  const chatQuestions={
    'first-date':'첫 만남 뒤에 내가 먼저 연락해도 될까요?',
    wedding:'두 예식일 중 무엇을 기준으로 고를까요?',
    marriage:'결혼 전에 어떤 얘기부터 나눠야 할까요?',
    'career-start':'첫 직장, 배울 곳과 오래 다닐 곳 중 어디가 맞을까요?',
    'side-job':'본업을 지키면서 부업을 시작해도 될까요?',
    saving:'월급이 들어와도 남는 돈이 적은 이유가 뭘까요?',
    'career-growth':'새 직책을 제안받았을 때 무엇부터 확인할까요?',
    'study-routine':'계획은 잘 짜는데 왜 며칠을 못 갈까요?',
    'exam-planning':'시험 직전, 복습과 실전 중 어디에 시간을 쓸까요?',
    'major-choice':'잘하는 것과 좋아하는 게 다르면 전공을 어떻게 고를까요?',
    'new-learning':'배우고 싶은 게 많다면 어디서 시작할까요?',
    'first-home':'독립할 준비가 됐는지 어떻게 알까요?',
    'family-boundaries':'가족의 부탁을 거절하기 어려우면 어떻게 말할까요?',
    'work-rest':'퇴근해도 일 생각이 날 때 어떻게 쉴까요?',
    friendships:'친구에게 서운한 마음을 먼저 꺼내도 될까요?',
    'move-planning':'잔금일과 입주일이 다르면 어느 날을 볼까요?',
    'opening-plan':'가오픈을 먼저 할지 바로 문을 열지 고민돼요.',
    'contract-prep':'구두 약속 중 무엇을 계약서에 남겨야 할까요?'
  };
  const initials='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const fold = str => String(str||'').normalize('NFC').toLowerCase().replace(/[^가-힣ㄱ-ㅎa-z0-9]/g,'');
  const first = str => str.replace(/[가-힣]/g,c=>initials[Math.floor((c.charCodeAt(0)-44032)/588)]);
  function find(items,query,kind='all') {
    const parts=String(query||'').trim().split(/\s+/).map(fold).filter(Boolean);
    const matches=[];
    for(const item of items) {
      if(kind!=='all' && kind!==item.kind)continue;
      const keys=[item.title,item.guide,item.terms,item.question].map(fold);
      let score=0;
      for(const part of parts){
        // Initials identify a name, a title or a keyword. Never span word boundaries in prose.
        const initialSearch=/^[ㄱ-ㅎ]+$/.test(part);
        const fields=initialSearch?
          [first(keys[0]),first(keys[1]),...String(item.terms||'').split(/\s+/).map(x=>first(fold(x)))]:keys;
        const index=fields.findIndex((x,i)=>initialSearch&&i>=2?x.startsWith(part):x.includes(part));
        if(index===-1){score=-1;break;}
        score+=(4-Math.min(index,3))*3+(fields[index]===part?6:fields[index].startsWith(part)?2:0);
      }
      if(score>=0)matches.push({item,score});
    }
    const ordered=matches.sort((a,b)=>b.score-a.score).map(x=>x.item);
    if(parts.length===1&&/^[ㄱ-ㅎ]{2,}$/.test(parts[0])){
      const exact=ordered.filter(item=>[item.guide,item.title].some(name=>first(fold(name))===parts[0]));
      if(exact.length)return exact;
    }
    return ordered;
  }
  function cleanIds(input,items){
    if(!Array.isArray(input))return [];
    const allowed=new Set(items.map(item=>item.id));
    return [...new Set(input.filter(id=>allowed.has(id)))];
  }
  const weekKeys = start => {
    const day=Date.parse(start+'T00:00:00Z');
    if(!Number.isFinite(day)||new Date(day).toISOString().slice(0,10)!==start)return [];
    return Array.from({length:7},(_,i)=>new Date(day+i*86400000).toISOString().slice(0,10));
  };
  // Only allow known directory IDs and public preview indices. Never persist heading text.
  function sanitizeShelf(data,items){
    const ids=cleanIds(Array.isArray(data)?data:data?.ids,items);
    const marks={};
    for(const id of ids){
      const n=data?.marks?.[id];
      if(reports.some(r=>r.id===id)&&Number.isInteger(n)&&n>=0&&n<100)marks[id]=n;
    }
    return {ids,marks};
  }
  return {reports,free,folios,chatTerms,chatQuestions,find,cleanIds,weekKeys,sanitizeShelf};
});
