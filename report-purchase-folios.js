/* Actual paid reader pages captured with fictional birth information. */
(() => {
  'use strict';

  function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function enlarge(src, label) {
    const dialog = node('dialog', null, 'purchase-folio-dialog');
    dialog.setAttribute('aria-label', label + ' 확대 보기 · 가상 사주 예시');
    const header = node('header');
    const close = node('button', '닫기');
    close.type = 'button';
    close.autofocus = true;
    close.addEventListener('click', () => dialog.close());
    header.append(close);
    const preview = node('img');
    preview.src = src;
    preview.alt = label + ' · 가상 사주로 작성된 유료 리포트 예시';
    dialog.append(header, preview);
    dialog.addEventListener('close', () => dialog.remove(), {once:true});
    document.body.append(dialog);
    dialog.showModal();
  }

  window.TaekilPurchaseFolios = (report) => {
    const gallery = node('section', null, 'purchase-folios');
    gallery.setAttribute('aria-label', '유료 리포트 지면 미리보기');
    gallery.append(
      node('p', '유료 리포트 지면 미리보기', 'purchase-folios-title'),
      node('p', '가상 사주로 작성한 예시예요. 사진을 누르면 크게 볼 수 있어요.', 'purchase-folios-note')
    );
    const pages = node('ul');
    const fourth = report === 'newyear' ? '연우가 전하는 말' : '마지막 페이지';
    const sample = ['date', 'moving', 'opening'].includes(report) ? '후보일 풀이' :
      report === 'relationship' ? '두 사람 풀이' : report === 'newyear' ? '한 해의 총평' : '월별 풀이';
    for (const [key, label] of [['cover','표지'], ['toc','목차'], ['reading',sample], ['closing',fourth]]) {
      const src = '/assets/purchase-folios/' + report + '-' + key;
      const item = node('li');
      const button = node('button');
      button.type = 'button';
      button.setAttribute('aria-label', label + ' 확대 보기');
      const frame = node('span', null, 'purchase-folio-thumb');
      const image = node('img');
      image.src = src + '-thumb.webp';
      image.alt = '';
      image.loading = 'lazy';
      image.decoding = 'async';
      frame.append(image);
      button.append(frame);
      button.addEventListener('click', () => enlarge(src + '.webp', label));
      item.append(button);
      pages.append(item);
    }
    gallery.append(pages);
    return gallery;
  };
})();
