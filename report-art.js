/* Reading plates are optional decoration. The first frame is also the fallback. */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  class ReadingFrame extends HTMLElement {
    connectedCallback() {
      if (CSS.supports('animation-timeline: view()') || !window.IntersectionObserver) return;
      this.observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        this.classList.add('in-view');
        this.observer.disconnect();
      }, {threshold:0.15});
      this.observer.observe(this);
    }
    disconnectedCallback() { this.observer?.disconnect(); }
  }
  customElements.define('reading-frame', ReadingFrame);
  if (window.IntersectionObserver) {
    const headings = [
      ':is(.sr-paper,.sr-edition-month,.sr-personal-month,.sr-paid-opening) > :is(h3,h4)',
      ':is(.annual-sample-spread,.annual-sample-month) > :is(h2,h3,h4)',
      '.annual-trial-chapter > h3',
      '.annual-manuscript :is(.report-sheet > h2,.annual-report-month-title,.annual-report-area > h3)',
      '.relationship-reading :is(.relationship-chapters > h4,.relationship-chapter > h5)',
      '.date-report-result :is(.moving-report-cover,h4,.date-report-day-head h5)',
      '#sajuInsightResult :is(.sir-title,h3,h4)'
    ].join(',');
    const pending = new Set();
    const seen = new WeakSet();
    const observer = new IntersectionObserver(entries => {
      for (const {target,isIntersecting} of entries) {
        if (!isIntersecting) continue;
        seen.add(target);
        observer.unobserve(target);
        pending.delete(target);
        if (!reduced.matches) target.classList.add('report-reveal-once');
      }
    },{threshold:.15});
    function observe(part) {
      if (seen.has(part) || pending.has(part)) return;
      pending.add(part);
      observer.observe(part);
    }
    function scan(root) {
      if (root.matches(headings)) observe(root);
      root.querySelectorAll(headings).forEach(observe);
    }
    const updates = new MutationObserver(records => {
      for (const {addedNodes} of records) {
        for (const part of addedNodes) if (part.nodeType === 1 && part.isConnected) scan(part);
      }
      for (const part of pending) {
        if (part.isConnected) continue;
        pending.delete(part);
        observer.unobserve(part);
      }
    });
    document.querySelectorAll('#seohwaReportBody,#view-newyear,#view-relationship-report,#relationshipLibraryList,#view-moving,#view-tool,#dateReportList,#plansDate,#sajuInsightResult').forEach(root => {
      scan(root);
      updates.observe(root,{childList:true,subtree:true});
    });
  }
  class ReadingFilm extends HTMLElement {
    connectedCallback() {
      const poster = this.querySelector('img');
      if (!poster || !window.IntersectionObserver) return;
      let visible = false;
      let video;
      const update = () => {
        if (!visible || document.hidden || reduced.matches || navigator.connection?.saveData) {
          video?.pause();
          return;
        }
        if (!video) {
          video = document.createElement('video');
          video.muted = true;
          video.loop = true;
          video.playsInline = true;
          video.setAttribute('aria-hidden', 'true');
          video.addEventListener('playing', () => video.classList.add('playing'));
          video.addEventListener('error', () => video.classList.remove('playing'));
          video.src = poster.src.replace(/\.webp$/, '.mp4');
          poster.after(video);
        }
        video.play().catch(() => {});
      };
      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        update();
      });
      observer.observe(this);
      document.addEventListener('visibilitychange', update);
      reduced.addEventListener('change', update);
      this.cleanup = () => {
        observer.disconnect();
        document.removeEventListener('visibilitychange', update);
        reduced.removeEventListener('change', update);
        if (video) {
          video.pause();
          video.removeAttribute('src');
          video.load();
          video.remove();
        }
      };
    }
    disconnectedCallback() { this.cleanup?.(); }
  }
  customElements.define('reading-film', ReadingFilm);
  window.TaekilReportArt = (advisor, motion = false) => {
    const plate = document.createElement(motion ? 'reading-film' : 'figure');
    plate.className = 'reading-art';
    plate.setAttribute('aria-hidden', 'true');
    const poster = document.createElement('img');
    poster.src = '/assets/reading-' + advisor + (motion ? '.webp' : '-plate.webp');
    poster.alt = '';
    poster.loading = 'lazy';
    poster.decoding = 'async';
    const frame = document.createElement('reading-frame');
    frame.append(poster);
    plate.append(frame);
    return plate;
  };
})();
