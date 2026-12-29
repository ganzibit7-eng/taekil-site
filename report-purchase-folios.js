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
    if(examples[report])gallery.append(node('blockquote',examples[report],'folio-passage'));
    gallery.append(readerHelp(),reviews);
    return gallery;
  };
})();
