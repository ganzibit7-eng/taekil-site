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
  class ReadingReveal extends HTMLElement {
    connectedCallback() {
      if (this.classList.contains('in-view') || reduced.matches || !window.IntersectionObserver) return;
      this.observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        if (!reduced.matches) this.classList.add('in-view');
        this.observer.disconnect();
      });
      this.observer.observe(this);
    }
    disconnectedCallback() { this.observer?.disconnect(); }
  }
  customElements.define('reading-reveal', ReadingReveal);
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
