/* Actual paid reader pages captured with fictional birth information. */
(() => {
  'use strict';

  function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  window.TaekilPurchaseFolios = (report) => {
    const gallery = node('section', null, 'purchase-folios');
    gallery.setAttribute('aria-label', '유료 리포트 지면 미리보기');
    gallery.append(
      node('p', '유료 리포트 지면 미리보기', 'purchase-folios-title'),
      node('p', '가상 사주로 작성한 예시예요.', 'purchase-folios-note')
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
    gallery.append(pages,reviews);
    return gallery;
  };
})();
