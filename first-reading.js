/* First reading uses the free solar date snapshot. The optional hour stays in this dialog. */
(() => {
  'use strict';
  const modal=document.getElementById('sajuInsightModal');
  const find=selector=>modal.querySelector(selector);
  const form=find('[data-insight-form]'), box=find('.saju-insight-box'), result=find('#sajuInsightResult');
  const hour=find('#insightHour'), error=find('.first-error');
  const fields=['Year','Month','Day'].map(part=>find('#insight'+part));
  const clock=window.TaekilBirthTime;
  clock.addOptions(hour);
  const elements=['목','화','토','금','수'];
  const colors=['#266248','#ae452e','#926027','#6d6270','#385889'];
  const theme=[
   ['곧게 자라는','큰 나무','방향이 보이면 첫발을 먼저 떼는 편이에요. 다만 함께 가는 사람도 같은 곳을 보는지 확인하는 일은 종종 뒤로 밀려요.'],
   ['틈을 찾아 뻗는','덩굴','길이 막혔을 때 다른 길을 잘 찾아요. 다만 여러 사람의 사정에 맞추다 보면 정작 내 뜻이 희미해질 때가 있어요.'],
   ['멀리까지 비추는','햇살','좋은 생각이 떠오르면 곧바로 사람들과 나누고 싶어져요. 반응이 늦어도 생각의 가치까지 낮춰 보진 마세요.'],
   ['곁을 밝혀 주는','등불','여럿이 있는 자리에서도 말이 줄어든 한 사람을 먼저 알아차려요. 상대의 기분까지 내 책임으로 여기면 쉽게 지쳐요.'],
   ['중심을 지키는','큰 산','예상 밖의 일이 생길수록 우선 자리를 지키는 쪽이에요. 그만큼 한 번 세운 계획을 접는 데는 시간이 걸려요.'],
   ['천천히 가꾸는','들판','처음 받은 일을 오래 쓸 수 있게 다듬는 데 능해요. 누군가의 빈자리까지 계속 메우면 내 일을 놓치기 쉬워요.'],
   ['단단하게 벼린','무쇠','결정이 미뤄지면 먼저 기준을 세우고 결론을 내요. 그 기준을 설명하기 전에 결론부터 꺼내면 말이 차갑게 들리기도 해요.'],
   ['섬세하게 빛나는','보석','다른 사람이 지나친 작은 차이를 잘 알아봐요. 마무리 직전에도 아쉬운 점이 보여서 손을 떼기 어렵곤 해요.'],
   ['먼 길을 찾아가는','큰물','사람과 정보가 어디로 모이는지 넓게 보는 편이에요. 여러 길을 동시에 열어 두면 첫 결정을 미루기 쉬워요.'],
   ['조용히 스며드는','단비','바로 대답하기보다 흩어진 단서를 모아 속뜻을 읽어요. 충분히 생각해도 상대는 그 과정을 몰라 답답할 수 있어요.']
  ];
  // Use only the month branch already confirmed by timeSlots. Never infer it
  // from a Gregorian month or from the date on the input form.
  const seasons=[
    ['봄에 새 가지를 뻗는 모습','인묘진'],['여름에 기운이 밖으로 드러나는 모습','사오미'],
    ['가을에 열매를 거두고 추리는 모습','신유술'],['겨울에 힘을 모으는 모습','해자축']
  ];
  const openings={
    갑:[
      '할 일이 여럿 보이면 일단 시작부터 하는 쪽이에요. 제일 먼저 키울 일 하나를 정해야 나머지 일에 힘을 빼앗기지 않아요.',
      '방향이 정해지면 주변 사람까지 이끌고 싶어져요. 혼자 앞서가기 전에 어디까지 함께할지 먼저 물어보세요.',
      '새 일을 맡을 때 무엇을 포기해야 할지부터 보여요. 처음 세운 목표를 지키려다 더 나은 방법까지 놓치지 마세요.',
      '남들이 첫발을 뗄 때 이미 혼자 순서를 짜 둔 편이에요. 그동안 머릿속으로 그린 계획을 꺼내면 함께할 사람도 보일 거예요.'
    ],
    을:[
      '새로운 사람과 일 사이에서 연결할 거리를 빨리 찾아요. 소개해 준 일의 뒤처리까지 혼자 떠맡지 마세요.',
      '사람들 반응을 보며 말이나 계획을 그 자리에서 잘 바꿔요. 호응을 얻으려다 처음 원했던 조건을 놓치기 쉬워요.',
      '막힌 길을 오래 붙들기보다 가능한 길을 다시 골라요. 양보할 것과 지킬 것을 미리 적어야 내 몫이 남아요.',
      '바로 부탁하는 대신 상대가 받아들일 만한 때를 기다려요. 기다리는 동안에도 내게 필요한 게 뭔지는 알려 두세요.'
    ],
    병:[
      '새 아이디어를 사람들 앞에서 말로 풀어 갈 때 더 선명해져요. 반응이 좋을수록 어디까지 약속했는지 다시 짚어 보세요.',
      '분위기가 달아오르면 가장 먼저 주도권을 잡아요. 답을 기다리는 사람에게도 자기 생각을 말할 시간을 남겨 주세요.',
      '사람들이 긴 설명에 지칠 때 요점을 짚어 주는 힘이 있어요. 결론을 말한 뒤에는 누가 무엇을 맡을지도 정해 보세요.',
      '다들 조용히 눈치를 볼 때 먼저 의견을 내는 쪽이에요. 반응이 더뎌도 말한 내용을 서둘러 거둬들일 필요는 없어요.'
    ],
    정:[
      '막 시작하는 사람이 어디서 막혔는지 먼저 짚어 줘요. 방법을 알려준 뒤에는 직접 해 볼 틈도 남겨 주세요.',
      '함께한 사람들의 표정이 바뀌면 금세 알아차려요. 자리의 분위기를 끝까지 혼자 감당하면 정작 내가 지쳐요.',
      '일이 끝나 갈수록 남들이 놓친 작은 불편을 잘 찾아요. 마지막 손질을 부탁받으면 끝낼 시간도 같이 정하세요.',
      '여럿이 있을 때보다 둘이 마주 앉았을 때 상대의 마음을 잘 읽어요. 들은 고민을 전부 내 숙제로 가져오지는 마세요.'
    ],
    무:[
      '계획이 자꾸 커질 때 현실적으로 가능한 선을 먼저 그어요. 바꾸기 어려운 조건 하나만 정하면 나머지는 훨씬 가벼워져요.',
      '일이 급해지면 사람들은 정리를 맡길 곳부터 찾아요. 내가 직접 나서야 할 일과 함께 나눌 일을 처음부터 구분하세요.',
      '벌여 둔 일을 끝낼 때 내 기준이 또렷해져요. 맡은 사람이 따로 있는 일이라면 마무리까지 대신하지 마세요.',
      '상황이 불투명하면 오래 지켜 온 방식을 먼저 살펴요. 새 방법이 궁금할 때는 한 가지 일에만 작게 시험해 보세요.'
    ],
    기:[
      '거친 아이디어를 받아 당장 해 볼 수 있는 순서로 다듬는 데 능해요. 처음 제안한 사람의 역할도 남겨 두세요.',
      '바쁜 자리에서 비어 있는 역할을 먼저 메워요. 한 번 도운 일이 매번 내 차례가 되지 않게 이번 범위를 말해 두세요.',
      '이미 끝낸 일에서도 다음에 다시 쓸 방법을 찾아내요. 기록을 남길 때에는 자주 쓰는 절차부터 추려 보세요.',
      '아무도 재촉하지 않아도 다음에 필요한 걸 미리 챙겨요. 아직 정해지지 않은 일까지 준비하면 정작 쉴 틈이 줄어요.'
    ],
    경:[
      '새 일을 시작할 때 필요한 조건부터 빠르게 가려내요. 막 나온 의견에는 다듬어 볼 기회도 한 번 주세요.',
      '의견이 부딪치면 미뤄 온 결정을 직접 내리는 편이에요. 기준을 먼저 밝혀야 결론을 듣는 사람도 납득해요.',
      '해야 할 일과 그만둘 일을 가르는 판단이 빨라요. 함께한 사람이 들인 수고까지 지나치지 않도록 먼저 짚어 주세요.',
      '겉으로 조용한 사이에도 머릿속에서 선택지를 하나씩 지워요. 혼자 결정하기 전에 남은 두 가지를 함께 펼쳐 보세요.'
    ],
    신:[
      '막 나온 제안에서도 가다듬으면 달라질 부분이 보여요. 고칠 점을 전하기 전에 살리고 싶은 부분을 먼저 말하세요.',
      '남들 앞에 결과물을 내놓을 때 작은 차이까지 신경 써요. 보여 줄 시간이 가까워질수록 꼭 고칠 한 곳에 집중하세요.',
      '비슷한 두 선택지 사이에서 오래 쓸 만한 쪽을 잘 골라요. 이미 충분한 조건을 갖췄다면 비교를 멈춰도 좋아요.',
      '말을 꺼내기 전에 어색한 표현부터 몇 번씩 고쳐요. 답장이 늦어질 것 같으면 언제까지 답할지 먼저 전하세요.'
    ],
    임:[
      '서로 다른 사람의 이야기를 듣다 보면 새 길이 보여요. 흥미로운 갈래가 여럿이어도 첫 시도는 하나면 충분해요.',
      '사람과 정보가 몰리는 곳에서 기회를 빨리 찾아요. 그 자리의 열기가 가신 뒤에도 해 보고 싶은 일인지 살펴보세요.',
      '많은 자료를 한데 놓으면 반복되는 흐름부터 눈에 들어와요. 결정을 앞뒀다면 더 알아볼 조건을 하나만 남기세요.',
      '당장 고르는 일보다 그 뒤에 이어질 여러 길을 먼저 그려요. 더 알아볼수록 결정이 늦어진다면 답을 낼 날부터 정하세요.'
    ],
    계:[
      '무심코 들은 한마디에서 상대가 원하는 다음 단계를 잘 짚어요. 도와주기 전에 내 짐작이 맞는지 물어보세요.',
      '주변이 들뜰수록 조용해진 사람의 표정이 눈에 들어와요. 그 표정만으로 이유까지 정해 버리지는 마세요.',
      '흩어진 말 속에서 앞뒤가 다른 대목을 금세 찾아요. 혼자 뜻을 붙이기 전에 그 부분만 짧게 되물어 보세요.',
      '대화가 끝나고 혼자 있을 때야 말의 의미가 선명해져요. 그 자리에서 답이 어렵다면 다시 이야기할 때를 약속하세요.'
    ]
  };
  const topicReasons={
    목:['시작할 때 드러나는 추진력','새 일을 구체화하는 방식','먼저 나서서 돕는 습관','앞으로 해 볼 일에 쓰는 돈'],
    화:['감정이 표현되는 속도','사람 앞에서 설명하는 힘','호감을 주고받는 속도','기분에 따라 늘어나는 씀씀이'],
    토:['익숙한 순서를 지키는 힘','마무리를 맡는 습관','약속을 지키려는 마음','익숙한 비용을 유지하는 습관'],
    금:['선택의 기준을 세우는 힘','조건을 비교하고 점검하는 일','조언을 전하는 말투','품질을 따져 보는 습관'],
    수:['생각을 모으는 시간','정보를 살펴보는 습관','말에 담긴 뜻을 읽는 방식','구매 전 정보를 비교하는 습관']
  };
  const topics=[
   [
   ['출발선에서 보이는 장점','막연한 얘기가 길어지면 먼저 초안을 꺼내는 쪽이에요. 눈앞에 고칠 것이 생겨야 생각도 또렷해지거든요.','시작하기 전에 끝낼 기준도 한 줄 적어 두세요.'],
   ['새 일을 맡았을 때','처음부터 절차가 정해진 일보다, 무엇부터 할지 직접 정할 때 강점이 보여요. 진행 상황을 늦게 알리면 막판 수정이 커져요.','첫 초안이 절반쯤 됐을 때 한 번 보여 주세요.'],
   ['도와주고 싶은 마음이 앞설 때','가까운 사람이 고민을 꺼내면 해결할 길부터 찾게 돼요. 상대는 아직 이야기를 다 하지 못했을 수 있어요.','“지금은 들어줄까, 같이 방법을 찾을까?”라고 물어보세요.'],
   ['새로운 시작에 쓰는 돈','새로 배우기로 마음먹으면 장비부터 갖추고 싶어져요. 실제로 쓸 시간은 나중에 계산하기 쉽지요.','첫 수업을 마친 뒤 꼭 필요했던 물건만 사세요.']
   ],[
   ['마음을 움직이는 표현력','기쁜 일이 있으면 표정과 목소리에 먼저 드러나요. 이 생생함이 사람을 모으지만, 서운한 날엔 마음보다 말이 앞서기도 해요.','감정이 큰 날에는 답장을 한 번 소리 내 읽어 보세요.'],
   ['설명할 때 살아나는 감각','복잡한 이야기를 상대가 아는 장면에 빗대어 풀 때 실력이 드러나요. 준비한 내용을 다 말하려다 핵심이 흐려질 수 있어요.','발표가 끝난 뒤 남길 문장을 먼저 정하세요.'],
   ['표현의 속도가 다를 때','마음을 표현한 만큼 답이 빨리 오길 기대해요. 조용한 상대의 배려는 말보다 행동에 담겨 있을 수 있어요.','지난 약속을 상대가 어떻게 지켰는지 떠올려 보세요.'],
   ['기분 좋은 날의 지출','반가운 사람을 만나면 내가 먼저 계산해야 마음이 편해져요. 이런 자리가 잦아지면 부담도 뒤늦게 따라와요.','약속을 잡을 때 식사와 차를 나누어 맡아 보세요.']
   ],[
   ['오래 이어 가는 힘','반복하는 일에 나만의 순서를 만드는 편이에요. 일정 하나만 바뀌어도 그동안 쌓은 흐름이 흔들린 듯 느낄 수 있어요.','일정이 바뀌어도 지킬 작은 습관 하나를 고르세요.'],
   ['일이 내게 몰리는 이유','마무리가 꼼꼼해서 정리와 수습까지 맡기 쉬워요. 매번 조용히 해결하면 주변은 수고가 얼마나 큰지 몰라요.','추가로 맡은 일과 필요한 시간을 함께 알리세요.'],
   ['편한 사이일수록 필요한 말','부탁을 거절하기보다 조금 무리해서라도 해 주려 해요. 서운함은 상대가 그 수고를 당연하게 여길 때 쌓여요.','할 수 있는 범위를 먼저 말한 뒤 약속하세요.'],
   ['익숙해서 남겨 둔 비용','이미 쓰던 것을 바꾸는 번거로움 때문에 안 쓰는 비용도 오래 유지하기 쉬워요.','최근 두 달간 한 번도 쓰지 않은 구독을 찾아보세요.']
   ],[
   ['고르는 데 힘이 실려요','무엇을 더할지보다 무엇을 덜어낼지 빨리 알아봐요. 아직 생각을 모을 때부터 평가하면 좋은 가능성도 일찍 접게 돼요.','아이디어를 모으는 시간과 고르는 시간을 나누세요.'],
   ['기준을 세우는 일','결과물을 검토할 때 놓친 조건을 잘 찾아내요. 마감 직전의 지적은 맞는 말이어도 상대가 받아들이기 어려워요.','처음 일을 나눌 때 확인할 기준 세 가지를 건네세요.'],
   ['맞는 말이 멀게 들릴 때','친한 사이일수록 돌려 말하지 않는 편이에요. 상대가 애쓴 부분을 먼저 말해 주면 같은 조언도 다르게 들려요.','고칠 점 앞에 잘된 부분 한 가지를 구체적으로 짚어 주세요.'],
   ['품질과 가격 사이','자주 쓸 물건에는 좋은 값을 치르는 편이에요. 다만 사양을 비교하다 보면 쓰지 않을 기능까지 사게 돼요.','평소 쓰는 기능 세 가지만 놓고 다시 비교하세요.']
   ],[
   ['혼자 정리하는 시간','대화가 끝난 뒤에야 말과 표정의 연결이 또렷해지는 편이에요. 생각을 다 마칠 때까지 기다리면 답할 때를 놓쳐요.','결론이 늦어지면 답을 줄 시간부터 알려 주세요.'],
   ['자료가 충분해지는 순간','서로 다른 자료에서 공통점을 찾는 데 능해요. 더 찾아볼 게 남았다는 생각에 정작 결론은 늦어지기 쉬워요.','조사를 멈출 조건을 먼저 정해 두세요.'],
   ['눈치와 확인의 차이','짧은 답장의 말투까지 오래 곱씹어요. 상대에게 물어보기 전에 혼자 뜻을 정하면 오해도 길어져요.','“내가 이렇게 이해했는데 맞아?”라고 짧게 물어보세요.'],
   ['비교하다 놓치는 기준','후기를 꼼꼼히 볼수록 처음 사려던 이유보다 다른 사람의 사용법에 마음이 갈 수 있어요.','후기를 보기 전에 내가 쓸 장면부터 적어 두세요.']
   ]];
  let opener;
  function edit(){
    form.hidden=false;
    box.setAttribute('aria-labelledby','firstReadingTitle');
    box.scrollTop=0;
    find('#firstReadingTitle').focus({preventScroll:true});
  }
  function open(type){
    const profile=type==='profile';
    opener=document.activeElement;
    error.textContent='';
    hour.value='unknown';
    for(const part of form.querySelectorAll('.first-hero,.first-label,.first-clock,.first-help,.first-free'))part.hidden=!profile;
    box.setAttribute('aria-labelledby',profile?'firstReadingTitle':'sajuInsightTitle');
    form.querySelector('.form-submit').textContent=profile?'내 사주 무료로 펼치기':'무료 결과 보기';
    if(profile){
      // Start with an empty form. The caller reapplies only explicitly locked dates.
      setCalType('insightCalType','solar');
      find('#insightLeap').checked=false;
      fields.forEach(node=>{node.value='';node.removeAttribute('aria-invalid')});
      fields[1].dispatchEvent(new Event('change'));
      requestAnimationFrame(()=>{if(modal.classList.contains('show')&&!form.hidden)edit()});
    }
  }
  function close(){
    hour.value='unknown';
    const quick=find('.date-quick-entry');
    if(quick){quick.open=false;quick.querySelector('input').value=''}
    if(modal.dataset.type==='profile'){
      result.replaceChildren();
      if(opener?.isConnected)opener.focus({preventScroll:true});
    }
  }
  function validate(){
    error.textContent='';
    const quick=find('.date-quick-entry[open]');
    if(quick){quick.querySelector('button').click();if(quick.open)return false}
    const empty=fields.find(f=>!f.value);
    if(empty){
      error.textContent=fields[2].options.length===1?'선택한 달에는 윤달이 없어요. 윤달 표시를 확인해 주세요.':'생년월일을 모두 선택해 주세요.';
      empty.setAttribute('aria-invalid','true');
      empty.focus();
      return false;
    }
    const cal=getCalType('insightCalType');
    const birth=resolveBirthDate(fields.map(f=>f.value).join('-'),cal,cal==='lunar'&&find('#insightLeap').checked);
    if(!birth){error.textContent='입력한 날짜와 달력 기준을 다시 확인해 주세요.';return false}
    const [y,m,d]=getKstDateKey().split('-').map(Number);
    if(birth>new Date(y-14,m-1,d)){
      error.textContent='만 14세 이상 본인의 생년월일로 이용해 주세요.';
      return false;
    }
    box.scrollTop=0;
    return true;
  }
  form.addEventListener('change',event=>{
    if(modal.dataset.type!=='profile')return;
    error.textContent='';
    event.target.removeAttribute('aria-invalid');
    const quick=find('.date-quick-entry');
    if(quick&&event.isTrusted&&(fields.includes(event.target)||event.target.id==='insightLock'))quick.open=false;
  });
  modal.addEventListener('keydown',event=>{
    if(modal.dataset.type!=='profile'||!modal.classList.contains('show'))return;
    if(event.key==='Escape'&&!event.defaultPrevented){event.preventDefault();closeSajuInsight()}
    if(event.key!=='Tab')return;
    const items=[...box.querySelectorAll('a[href],summary,input,select,button')].filter(n=>!n.disabled&&n.getClientRects().length);
    const start=items[0],end=items.at(-1);
    if(start&&event.shiftKey&&document.activeElement===start){event.preventDefault();end.focus()}
    else if(start&&!event.shiftKey&&document.activeElement===end){event.preventDefault();start.focus()}
  });
  window.addEventListener('taekilso:authChanged',()=>{
    if(modal.dataset.type==='profile'&&modal.classList.contains('show')&&!result.hasChildNodes()&&form.hidden&&find('[data-insight-preparation]').hidden)closeSajuInsight();
  });
  const node=(tag,cls,text)=>{
    const item=document.createElement(tag);
    if(cls)item.className=cls;
    if(text!==undefined)item.textContent=text;
    return item;
  };
  const button=(text,cls)=>{const b=node('button',cls,text);b.type='button';return b};
  function mount(profile,snapshot){
    const paper=find('.saju-insight-result');
    if(!paper||!snapshot||!window.TaekilReportGuide)return false;
    const parse=window.TaekilReportGuide.readGanZhi;
    const day=parse(snapshot.day);
    if(!day)return false;
    const stem=CHEONGAN.indexOf(day.stem);
    const range=clock.range(hour.value);
    const known=hour.value!=='unknown';
    let chart;
    // Reuse the Korean civil-time range calculation, including ambiguous solar terms.
    try{
      chart=window.TaekilSeohwaReading.timeSlots(snapshot.birthDate,hour.value,window.Solar,window.LunarUtil).pillars;
    }catch{
      chart=null;
    }
    const pillars={...chart,day:snapshot.day};
    const header=node('header','first-crest');
    const kicker=node('div','first-kicker');
    kicker.append(node('span','first-chop',snapshot.day),node('span','',day.name+'일주'));
    const [first,name,lead]=theme[stem];
    const month=parse(pillars.month);
    const complete=known&&parse(pillars.hour)&&parse(pillars.year)&&month&&chart.day===snapshot.day;
    const season=complete?seasons.findIndex(([,branches])=>branches.includes(month.branch)):-1;
    const introduction=season<0?lead:openings[day.stem][season];
    const title=node('h2');
    title.id='firstResultTitle';
    title.append(first,document.createElement('br'),name+', '+day.stem+day.stemElement);
    const meta=node('div','first-meta');
    const date=[profile.y,profile.m,profile.d].map(v=>String(v).padStart(2,'0')).join('. ');
    const label=profile.calType==='solar'?'양력':profile.isLeap?'음력 윤달':'음력';
    const change=button('수정','no-print');
    change.setAttribute('aria-label','생년월일과 출생시간 수정');
    change.addEventListener('click',()=>{result.replaceChildren();edit()});
    meta.append(node('span','',label+' '+date+(known?' · '+(range?.name||clock.label(hour.value)):'')),change);
    header.append(kicker,title,meta);
    const body=node('div','first-text');
    const grid=node('div','first-pillars'),totals=elements.map(()=>0);
    for(const [key,label] of [['year','연주'],['month','월주'],['day','일주'],['hour','시주']]){
      const pillar=parse(pillars[key]),col=node('div','first-pillar');
      col.append(node('span','first-tag',label));
      for(const [i,part] of ['stemElement','branchElement'].entries()){
        const line=node('b','',pillar?pillar.hanja[i]:'–');
        if(pillar){
          const energy=elements.indexOf(pillar[part]);
          line.style.color=colors[energy];totals[energy]++;
          if(i===0&&key==='day')line.className='first-day-stem';
        }
        col.append(line);
      }
      col.append(node('small','',pillar?.name||(key==='hour'&&!known?'모름':chart?'경계':'미확인')));
      grid.append(col);
    }
    const tones=node('div','first-tones');
    tones.setAttribute('aria-label','오행 분포');
    elements.forEach((name,i)=>{
      const item=node('span'),dot=node('i');dot.style.background=colors[i];
      item.append(dot,name+' '+totals[i]);tones.append(item);
    });
    body.append(node('p','first-introduction',introduction),node('h3','first-sub','나의 사주 원국'),grid,tones);
    if(!chart)body.append(node('p','first-note','만세력을 불러오지 못해 일주만 표시했어요. 연결을 확인한 뒤 다시 열어 주세요.'));
    else if(!pillars.year||!pillars.month)body.append(node('p','first-note','절기가 바뀌는 시각에 따라 달라지는 기둥은 비워 두었어요.'));
    else if(!known)body.append(node('p','first-note','시간을 몰라 시주를 비우고, 확인한 세 기둥만 세었어요.'));
    else if(!pillars.hour)body.append(node('p','first-note','선택한 시간 안에서 시주가 달라져 확정된 글자만 세었어요.'));
    const tabs=node('div','first-tabs');
    tabs.setAttribute('role','group');tabs.setAttribute('aria-label','관심사별 풀이');
    const copy=node('section','first-detail');
    copy.id='firstDetail';copy.setAttribute('aria-live','polite');
    const buttons=['기질','일','관계','금전'].map((name,i)=>{
      const tab=button(name);
      tab.setAttribute('aria-controls',copy.id);
      tab.addEventListener('click',()=>select(i));tabs.append(tab);return tab;
    });
    function select(i){
      buttons.forEach((tab,j)=>tab.setAttribute('aria-pressed',String(i===j)));
      const [heading,text,tip]=topics[elements.indexOf(day.stemElement)][i];
      const step=node('div','first-step');
      step.append(node('b','','한 가지 제안'),node('span','',tip));
      const reason=node('details','first-reason');
      const explanation=node('p');
      const reference=node('strong','',day.stem+'('+day.hanja[0]+')');
      explanation.append('일주 윗글자 ',reference,'에 담긴 '+day.stemElement+'의 기운을 ‘'+topicReasons[day.stemElement][i]+'’에 빗대어 읽었어요.');
      reason.append(node('summary','','왜 이렇게 읽었나요?'),explanation);
      if(season>=0){
        reason.append(node('p','','첫 문장에는 월주 아랫글자 '+month.branch+'('+month.hanja[1]+')에서 읽은 계절도 담았어요. '+seasons[season][0]+'을 떠올려 보세요.'));
      }
      copy.replaceChildren(node('h3','',heading),node('p','',text),step,reason);
    }
    select(0);
    const guide=node('details','first-notes');
    guide.append(node('summary','','내 사주표 읽는 법'),
      node('p','','연주·월주·일주·시주는 차례로 태어난 해·달·날·시간을 뜻해요. 나를 나타내는 일주의 윗글자 '+day.stem+'('+snapshot.day[0]+')을 일간이라고 해요.'),
      node('p','','위아래 두 글자가 한 기둥을 이뤄요. 오행은 표에 보이는 글자만 세었어요. 숫자가 크다고 더 좋은 건 아니에요.'));
    const extra=node('details','first-notes first-original');
    extra.append(node('summary','','오늘의 흐름과 강점 더 읽기'));
    const cta=paper.querySelector('.sir-cta'),paid=paper.querySelector('.sir-deep');
    for(const part of [...paper.children])if(part!==cta&&part!==paid)extra.append(part);
    body.append(tabs,copy,guide,extra,node('div','first-mark','택일소'));
    paper.replaceChildren(header,body);
    if(paid)paper.append(paid);
    if(cta){
      const link=cta.querySelector('button');
      if(link){link.textContent='내 좋은 날짜까지 찾아보기';cta.replaceChildren(link)}
      paper.append(cta);
    }
    form.hidden=true;
    box.setAttribute('aria-labelledby',title.id);
    box.scrollTop=0;
    return true;
  }
  window.TaekilFirstReading={open,close,validate,mount};
})();
