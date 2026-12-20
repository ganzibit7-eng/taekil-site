/* Reading plates are optional decoration. The first frame is also the fallback. */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const annualReader = document.querySelector('#view-newyear .newyear-shell');
  const annualFrames = new Set();
  let annualFrameRequest = 0;
  function scheduleAnnualPan() {
    if (annualFrameRequest || reduced.matches || !annualFrames.size || document.hidden) return;
    annualFrameRequest = requestAnimationFrame(() => {
      annualFrameRequest = 0;
      if (reduced.matches) return;
      const reader = annualReader.getBoundingClientRect();
      const viewport = window.visualViewport;
      const top = Math.max(viewport?.offsetTop || 0, reader.top);
      const bottom = Math.min(viewport ? viewport.offsetTop + viewport.height : innerHeight, reader.bottom);
      if (bottom <= top) return;
      const positions = [...annualFrames].map(frame => {
        const bounds = frame.parentElement.getBoundingClientRect();
        const progress = (bottom - bounds.top) / (bottom - top + bounds.height);
        return [frame, Math.min(1, Math.max(0, progress))];
      });
      for (const [frame, progress] of positions) frame.style.setProperty('--annual-pan-y', ((progress - .5) * 8).toFixed(2) + '%');
    });
  }
  const annualObserver = annualReader && window.IntersectionObserver ? new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (isIntersecting && target.isConnected) annualFrames.add(target);
      else annualFrames.delete(target);
    }
    scheduleAnnualPan();
  }) : null;
  if (annualObserver) {
    annualReader.addEventListener('scroll', scheduleAnnualPan, {passive:true});
    window.addEventListener('scroll', scheduleAnnualPan, {passive:true});
    window.addEventListener('resize', scheduleAnnualPan, {passive:true});
    reduced.addEventListener('change', scheduleAnnualPan);
  }
  class ReadingFrame extends HTMLElement {
    connectedCallback() {
      if (annualObserver && annualReader.contains(this)) {
        this.classList.add('annual-scroll-frame');
        annualObserver.observe(this);
        return;
      }
      if (CSS.supports('animation-timeline: view()') || !window.IntersectionObserver) return;
      this.observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        this.classList.add('in-view');
        this.observer.disconnect();
      }, {threshold:0.15});
      this.observer.observe(this);
    }
    disconnectedCallback() {
      this.observer?.disconnect();
      if (this.classList.contains('annual-scroll-frame')) {
        annualObserver?.unobserve(this);
        annualFrames.delete(this);
      }
    }
  }
  customElements.define('reading-frame', ReadingFrame);
  if (window.IntersectionObserver) {
    const headings = [
      ':is(.sr-paper,.sr-edition-month,.sr-personal-month,.sr-paid-opening) > :is(h3,h4)',
      '.annual-public-reading :is(.annual-paper-heading > h2,.annual-example-toc > h3,.annual-case-section > h4)',
      ':is(.annual-sample-spread,.annual-sample-month) > :is(h2,h3,h4)',
      '.annual-trial-chapter > h3',
      '.annual-manuscript :is(.report-sheet > h2,.annual-report-month-title,.annual-report-area > h3)',
      '.relationship-reading :is(.relationship-chapters > h4,.relationship-chapter > h5)',
      '#view-opening :is(.opening-editorial,.opening-next) > h2, #view-opening .opening-excerpt h2',
      '.date-report-result :is(.moving-report-cover,h4,.date-report-day-head h5)',
      '#sajuInsightResult :is(.sir-title,h3,h4)'
    ].join(',');
    const prose = [
      '.annual-public-reading :is(.annual-reading-paragraph,.annual-month-lead,.annual-offer-intro,.annual-season-voice blockquote,.annual-season-table,.annual-access-sheet > p:not([class]))',
      '.annual-manuscript .edition-leaf > p:not([class])',
      ':is(.annual-field-lead,.annual-field-action,.annual-practice,.annual-trial-intro,.annual-trial-chapter) > p:not(.annual-rubric)',
      ':is(.sr-paper,.sr-edition-passage,.sr-period-entry,.sr-free-reading) > :is(p,blockquote):not(.report-folio,.edition-continuation-label)',
      '.sr-paid-conclusion',
      '.postcard-story :is(.story-portrait,.episode-balloon,.episode-note,.episode-narration,.winter-proof,.postcard-letter,footer),.story-panel > .story-portrait,.story-coda,.story-panel > :is(figcaption,blockquote,p,.story-insert),.annual-case-section > :is(.postcard-cut,.story-line,.postcard-beat),.reading-scene-title',
      '.relationship-reading :is(.relationship-summary,.relationship-chapter > p,.relationship-dialogue blockquote p)',
      '.date-report-result :is(.date-report-day-reading,.date-report-interpretation p,.opening-day-passage p)'
    ].join(',');
    const reading = headings + ',' + prose;
    const pending = new Set();
    const seen = new WeakSet();
    const observer = new IntersectionObserver(entries => {
      for (const {target,isIntersecting} of entries) {
        if (!isIntersecting) continue;
        seen.add(target);
        observer.unobserve(target);
        pending.delete(target);
        if (!reduced.matches) target.classList.add(target.matches(prose) ? 'report-prose-reveal-once' : 'report-reveal-once');
      }
    },{threshold:.15});
    function observe(part) {
      if (seen.has(part) || pending.has(part)) return;
      pending.add(part);
      observer.observe(part);
    }
    function scan(root) {
      if (root.matches(reading)) observe(root);
      root.querySelectorAll(reading).forEach(observe);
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
    document.querySelectorAll('#seohwaReportBody,#view-newyear,#view-relationship-report,#relationshipLibraryList,#view-moving,#view-opening,#view-tool,#dateReportList,#plansDate,#sajuInsightResult').forEach(root => {
      scan(root);
      updates.observe(root,{childList:true,subtree:true});
    });
  }
  class ReadingFilm extends HTMLElement {
    connectedCallback() {
      const poster = this.querySelector('img');
      if (!poster || !window.IntersectionObserver) return;
      const playOnce = this.hasAttribute('data-play-once');
      const visibleThreshold = playOnce ? 0.5 : 0;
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
          video.loop = !playOnce;
          video.playsInline = true;
          video.setAttribute('aria-hidden', 'true');
          video.addEventListener('playing', () => video.classList.add('playing'));
          video.addEventListener('error', () => video.classList.remove('playing'));
          video.src = this.dataset.filmSrc || poster.src.replace(/\.webp$/, '.mp4');
          poster.after(video);
        }
        if (!video.loop && video.ended) return;
        video.play().catch(() => {});
      };
      const observer = new IntersectionObserver(entries => {
        const entry = entries[entries.length - 1];
        visible = entry.isIntersecting && entry.intersectionRatio >= visibleThreshold;
        update();
      }, {threshold:visibleThreshold});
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
    poster.alt = '';
    poster.loading = 'lazy';
    poster.src = '/assets/reading-' + advisor + (motion ? '.webp' : '-plate.webp');
    poster.decoding = 'async';
    const frame = document.createElement('reading-frame');
    frame.append(poster);
    plate.append(frame);
    return plate;
  };
})();
