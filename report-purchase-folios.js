/* Actual paid reader pages captured with fictional birth information. */
(() => {
  'use strict';

  function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  // Short editorial examples are illustrations, never inferred customer facts.
  const examples={
    newyear:'새 일을 받아들이기 전에 “첫 결과물은 언제, 누구와 확인하면 될까요?”라고 물어보세요. 답을 들은 뒤 혼자 결정할 일 하나도 함께 정해 두면 역할이 선명해져요.',
    seohwa:'서운할 때마다 “괜찮아”라고 말하면 상대는 그 말을 믿어요. 오늘은 기다렸던 연락이 무엇이었는지 한 가지만 말해 보세요.',
    dogyeom:'이번 달엔 주문이 늘어도 통장이 조용할 수 있어요. 새 주문을 받기 전에 지난달 일한 돈이 언제 들어오는지부터 짚어 보세요.',
    mujin:'새 직함보다 누가 최종 결정을 내리는지 물어보세요. 책임만 늘고 결정권은 그대로라면 지금의 답답함도 따라갑니다.',
    ijun:'안부를 전하고 싶은 마음과 대답을 받아야 편해지는 마음을 구분해 보세요. 답이 없어도 멈출 수 있을 때까지는 기다리세요.',
    eunwol:'도움은 뜻밖에도 “그 조건은 다시 물어보세요”라는 말로 올 수 있어요. 소개해 줄 사람보다 계약서를 같이 읽어 줄 사람을 찾아보세요.',
    relationship:'한 사람은 그 자리에서 풀고 싶고, 다른 사람은 생각할 시간이 필요해요. 대화를 멈출 땐 다시 이야기할 시간부터 정해 두세요.',
    moving:'두 날 중 잔금과 열쇠 인도가 겹치는 날이 있네요. 그날 이사하려면 짐을 싣기 전에 열쇠를 몇 시에 받을 수 있는지 확인하세요.',
    opening:'첫 손님을 받기 전날까지 공사가 이어진다면, 가오픈을 하루 늦춰 첫 주문부터 환불까지 직접 해보세요.',
    date:'두 후보가 비슷하다면 양쪽 가족의 이동 시간을 나란히 적어보세요. 예식 전날 숙박이 필요한 쪽에서 차이가 납니다.'
  };
  // These scenes belong to the public sample. Switching tabs never changes the reader's input.
  const scenes={
    seohwa:[
      ['표현','괜찮다는 말 뒤에 남은 것',examples.seohwa,'“늦을 때는 먼저 한 줄만 남겨 줬으면 좋겠어.” 이 말을 들은 뒤 상대가 다음 약속에서 어떻게 달라지는지 보세요.'],
      ['설렘','내가 먼저 약속을 잡지 않는 날','이번에는 만나고 싶은 마음까지만 전해 보세요. 날짜와 장소까지 매번 혼자 정하면 상대의 마음을 읽을 틈이 없어요.','“지난번에 얘기한 전시, 같이 보고 싶어요.” 상대도 마음이 있다면 어떤 식으로 시간을 내는지 그다음 대화에서 확인할 수 있어요.'],
      ['거리','답을 재촉하고 싶어지는 저녁','답장이 늦은 저녁에 둘 사이의 결론까지 내리기 쉬워요. 오늘 확인해야 할 일이 약속인지, 상대의 마음인지 먼저 나눠 보세요.','내일 만날 시간만 급하다면 시간부터 물으세요. 연락이 뜸해 아쉬웠다는 이야기는 서로 여유 있을 때 꺼내도 늦지 않아요.']
    ],
    dogyeom:[
      ['수입','일은 늘었는데 돈은 왜 그대로일까요?',examples.dogyeom,'달력에 납품일과 입금일을 따로 표시하세요. 그 사이에 재료비가 두 번 나간다면, 다음 거래에서 가장 먼저 맞출 조건은 정산 날짜예요.'],
      ['지출','작은 구독료가 남기는 흔적','바쁜 달에 시간을 아끼려고 시작한 서비스가 한가한 달에도 그대로 빠져나가고 있어요.','지난달 자동 결제 내역에 마지막으로 쓴 날을 적어 보세요. 한 번도 쓰지 않은 항목부터 정리하면 일상은 그대로 두고 고정비를 줄일 수 있어요.'],
      ['협업','함께 번 돈을 나누기 전에','일을 소개한 사람과 끝까지 맡은 사람이 달라요. 수입을 나누는 얘기부터 하면 뒤늦게 들어온 수정 요청이 애매해져요.','가격을 정하기 전에 누가 마지막 수정에 답할지, 재료비는 누가 먼저 낼지까지 종이에 적어 두세요.']
    ],
    mujin:[
      ['제안','새 명함에 적히지 않는 조건',examples.mujin,'“일정과 예산이 부딪히면 제가 어디까지 정할 수 있나요?” 이 질문에 돌아오는 답이 새 자리의 실제 권한을 보여 줘요.'],
      ['이직','마음이 떠난 이유부터 짚어 보세요','일이 싫어진 건지, 매일 바뀌는 지시에 지친 건지 나눠 보세요. 둘은 다음 면접에서 물어야 할 게 달라요.','맡은 일 자체는 좋았다면 최근에 팀의 계획이 바뀐 사례를 물어보세요. 변경 이유와 새 기준을 어떻게 공유하는지 살펴보면 돼요.'],
      ['평가','보이지 않던 일을 꺼낼 차례','뒤에서 수습한 일은 잘 끝날수록 티가 안 나요. 이번 평가에는 문제가 커지기 전에 바꾼 일 하나를 적어 가세요.','작업 순서를 바꾸기 전과 후의 마감 시간을 나란히 보여주세요. 다음에 맡고 싶은 일도 그 경험에 이어서 말할 수 있어요.']
    ],
    ijun:[
      ['안부','보내기 직전, 한 번만 멈춰요',examples.ijun,'상대가 연락을 원치 않는다고 했다면 그 뜻을 지켜 주세요. 전하지 못한 말은 내일 다시 읽을 수 있게 메모로 남겨도 충분해요.'],
      ['답장','반가운 답장이 온 뒤','오랜만의 “잘 지내?”에 쌓인 이야기를 다 꺼내고 싶어져요. 상대가 실제로 물은 말부터 천천히 답해 보세요.','서로 다시 이야기할 뜻이 있는지 확인하기 전에는 만날 날짜를 정하거나 지난 관계의 결론을 묻지 않아도 돼요.'],
      ['다시 만남','그리움이 잦아든 뒤에도 남을 약속','두 사람이 다시 만나기로 했다면 같은 장면에서 무엇을 다르게 할지 정해 보세요.','예전에 바쁜 주말마다 다퉜다면 다음 주말의 일정부터 함께 맞춰 보세요. 지킬 수 있는 약속인지 작은 일에서 먼저 드러나요.']
    ],
    eunwol:[
      ['알아보기','한 번 더 묻는 사람이 눈에 띄어요',examples.eunwol,'좋은 말이 오가는 자리에서 빠진 조건을 조용히 짚어 준 사람을 떠올려 보세요. 지금 막힌 대목을 먼저 보여 줄 만한 사람이에요.'],
      ['부탁','도와달라는 말을 한 뼘 줄여요','막연히 조언을 구하면 상대도 어디서부터 손을 대야 할지 몰라요. 선택지를 두 개만 보여 주세요.','“두 일정 중 어디에서 준비가 가장 늦어질까요?” 경험이 많은 사람일수록 이렇게 좁혀 둔 질문에 구체적인 답을 줄 수 있어요.'],
      ['보답','인연이 한 번으로 그치지 않으려면','도움을 받은 직후에는 고맙다고 말하고, 일이 정리된 뒤에는 무엇이 달라졌는지 알려 주세요.','“말씀해 주신 순서대로 준비해서 첫 미팅을 잘 마쳤어요.” 짧은 소식 하나가 다음 대화를 여는 계기가 돼요.']
    ],
    relationship:[
      ['대화','풀고 싶은 시간부터 달라요',examples.relationship,'“산책하고 아홉 시에 다시 얘기할게.” 이 한마디가 한쪽에는 생각할 여유를, 다른 한쪽에는 대화가 이어질 거라는 안심을 줘요.'],
      ['약속','누구에게는 여백, 누구에게는 불안','한 사람은 주말 아침에 갈 곳을 정하길 즐기고, 다른 사람은 금요일까지 계획이 없으면 마음이 급해져요.','만날 시간과 장소 한 곳만 미리 정하고 그다음 일정은 비워 보세요. 상대에게 맞추느라 매번 한쪽이 참을 필요가 줄어요.'],
      ['화해','같은 사과에 반응이 다른 이유','한 사람은 미안하다는 말을 먼저 듣고 싶고 다른 사람은 다음에 바뀔 행동부터 알고 싶어 해요.','“기다리게 해서 미안해. 다음엔 출발할 때 바로 연락할게.” 두 가지를 함께 말하면 사과의 뜻이 더 또렷해져요.']
    ],
    moving:[
      ['열쇠','짐이 먼저 도착하면 곤란한 날',examples.moving,'새집에 들어갈 수 있는 시각에서 청소와 짐 내릴 시간을 거꾸로 세면, 차를 세워 두고 기다릴 가능성이 큰 후보가 보여요.'],
      ['동선','엘리베이터 예약표를 먼저 펼쳐요','오전에 짐을 뺄 수 있어도 새집 화물 승강기가 늦은 오후에만 비면 그 사이가 문제예요.','출발지와 도착지 관리실에 이용 가능 시간을 따로 확인하고, 그 사이에 이동과 식사를 넣어 보세요.'],
      ['여유','이사 다음 날의 일정까지 보세요','두 날 모두 짐을 옮길 수 있다면 다음 날 아침에 꼭 해야 할 일을 놓고 비교하세요.','출근이 이른 날에는 상자를 풀기 전에 잠자리와 출근 준비부터 해야 해요. 짐 정리를 도와줄 사람이 오는 시간도 같이 보세요.']
    ],
    opening:[
      ['가오픈','문을 열기 전에 마지막으로 해볼 일',examples.opening,'지인을 한 명만 손님으로 초대해 보세요. 주문을 바꾸고 다시 결제하는 동안 누가 어디에서 기다리는지 눈에 들어올 거예요.'],
      ['준비','간판이 달려도 기다려야 하는 것','주요 재료가 처음 도착하는 날과 첫 손님을 받는 날이 겹쳐요. 납품이 늦어졌을 때 대체할 수 있는 메뉴를 골라 두세요.','포장재가 맞지 않거나 수량이 부족할 때 다시 받는 시간까지 넣어 보면 실제로 준비가 끝나는 날이 달라져요.'],
      ['첫 영업','한꺼번에 손님이 몰릴 때','첫날 예약을 받기 전에 한 팀이 들어와서 나갈 때까지 직접 시간을 재 보세요.','자리를 치우고 다음 손님을 맞을 준비까지 마쳤을 때가 한 팀의 끝이에요. 그 시간을 보고 예약 간격을 다시 잡으세요.']
    ],
    date:[
      ['후보 비교','달력에서 비슷해 보이는 두 날',examples.date,'오전 예식이라면 첫 기차로 도착할 수 있는 날인지 확인하세요. 한쪽 가족만 전날부터 움직여야 한다면 준비 부담이 한결 또렷해져요.'],
      ['약속','도장 찍기 전에 남겨 둘 시간','계약 후보일이 금요일 늦은 오후라면 서류를 고칠 일이 생겼을 때 다시 만날 수 있는 날을 함께 확인하세요.','담당자가 자리를 비우는 시간과 준비할 서류가 나오는 시간을 적어보면 어느 쪽이 덜 빠듯한지 알 수 있어요.'],
      ['대안','첫 번째 후보를 놓쳤다면','다른 날짜부터 찾기 전에 바꿀 수 없는 조건을 하나 골라 보세요. 모두가 올 수 있는 날인지, 꼭 써야 할 장소인지에 따라 남는 후보가 달라져요.','장소가 먼저라면 같은 주의 다른 시간대를, 사람이 먼저라면 같은 시간대의 다른 장소를 확인해 보세요.']
    ]
  };
  let passageIndex=0;
  function addScenes(gallery,id,pages){
    const entries=scenes[id];
    if(!entries)return;
    gallery.dataset.readerOffer=id;
    const tabs=node('div',null,'journey-tabs');
    tabs.setAttribute('role','group');
    tabs.setAttribute('aria-label','가상 인물의 풀이 예시 선택');
    const leaf=node('div',null,'journey-leaf');
    leaf.id='folio-leaf-'+(++passageIndex);
    leaf.setAttribute('aria-live','polite');
    leaf.setAttribute('aria-atomic','true');
    const title=node('strong'),passage=node('blockquote',null,'folio-passage');
    leaf.append(title,passage);
    const more=node('button',null,'journey-more');
    more.type='button';
    more.setAttribute('aria-controls',leaf.id);
    let first=true,selected=0;
    function interacted(){
      if(!first||!gallery.isConnected)return;
      first=false;
      window.TaekilReportJourney?.event(id,'excerpt');
    }
    function show(index,expanded=false){
      selected=index;
      [...tabs.children].forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===index)));
      const [,headline,opening,ending]=entries[index];
      title.textContent=headline;
      passage.textContent=expanded?opening+'\n\n'+ending:opening;
      more.textContent=expanded?'예시 접기':'풀이 예시 더 읽기';
      more.setAttribute('aria-expanded',String(expanded));
    }
    entries.forEach(([label],i)=>{
      const tab=node('button',label,'journey-tab');
      tab.type='button';
      tab.setAttribute('aria-controls',leaf.id);
      tab.onclick=()=>{if(selected!==i){interacted();show(i);}};
      tabs.append(tab);
    });
    more.onclick=()=>{interacted();show(selected,more.getAttribute('aria-expanded')!=='true');};
    show(0);
    gallery.append(tabs,leaf,more);
    window.TaekilReportJourney?.watch(id,'pages',pages);
  }
  function readerHelp(){
    const help=node('details',null,'folio-help');
    help.append(node('summary','쿠폰 사용과 결제 후 이용 안내'));
    for(const [title,copy] of [
      ['할인쿠폰','사용할 수 있는 할인쿠폰은 결제 전에 한 장만 적용돼요. 최종 금액을 확인하세요.'],
      ['리포트 이용권','받은 리포트 쿠폰은 해당 상품의 쿠폰 사용 메뉴에서 열 수 있어요. 할인쿠폰과 달라요.'],
      ['다시 읽기','결제한 계정으로 로그인해 내 리포트에서 확인하세요. 결제 승인일부터 1년간 열람할 수 있어요.'],
      ['결제 오류·환불','승인 알림을 받았다면 다시 결제하지 마세요. 풀이 제공이 시작되면 환불이 제한될 수 있어요.']
    ]){
      const row=node('p');row.append(node('strong',title),document.createTextNode(copy));help.append(row);
    }
    const contact=node('a','이메일로 결제 문의하기');
    contact.href='mailto:contact@taekilso.com';
    help.append(contact);
    return help;
  }

  window.TaekilPurchaseFolios = (report) => {
    const gallery = node('section', null, 'purchase-folios');
    gallery.setAttribute('aria-label', '유료 리포트 지면 미리보기');
    gallery.append(
      node('p', '유료 리포트 지면 미리보기', 'purchase-folios-title'),
      node('p', report==='newyear'?'가상 인물의 지면과 3월 풀이 발췌':'가상 인물로 보는 지면과 풀이 예시', 'purchase-folios-note')
    );
    const pages = node('ul');
    const fourth = report === 'newyear' ? '연우가 전하는 말' : '마지막 페이지';
    const sample = ['date', 'moving', 'opening'].includes(report) ? '후보일 풀이' :
      report === 'relationship' ? '두 사람 풀이' : report === 'newyear' ? '한 해의 총평' : '월별 풀이';
    for (const [key, label] of [['cover','표지'], ['toc','목차'], ['reading',sample], ['closing',fourth]]) {
      const src = '/assets/purchase-folios/' + report + '-' + key;
      const item = node('li');
      const frame = node('span', null, 'purchase-folio-thumb');
      const image = node('img');
      image.alt = label;
      image.loading = 'lazy';
      image.src = src + '-thumb.webp?v=' + (report==='newyear'?'annual-location-1':report==='relationship'?'scene-reading-1':'reader-type-2');
      image.decoding = 'async';
      frame.append(image);
      item.append(frame);
      pages.append(item);
    }
    const reviews=node('report-reviews');
    reviews.dataset.topic=report;
    reviews.setAttribute('aria-label','이 리포트의 이용 후기');
    reviews.setAttribute('role','region');
    gallery.append(pages);
    if(report==='newyear')gallery.append(node('blockquote',examples[report],'folio-passage'));
    else addScenes(gallery,report,pages);
    gallery.append(readerHelp(),reviews);
    return gallery;
  };
})();
