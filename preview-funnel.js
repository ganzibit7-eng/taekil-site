(() => {
  const send = window.TaekilCampaign?.activity;
  if (!send || !['taekilso.com', 'www.taekilso.com'].includes(location.hostname)) return;

  window.TaekilPreviewFunnel = {
    consultationOpened() { send('consultationOpens'); }
  };
  // Only the sample answers on the consultation landing, including expanded answers.
  const excerpts = document.querySelectorAll('#homeBrandStory .ui-consultation-preview :is(.ui-real-lead, .ui-real-answer) > p');
  if (!excerpts.length || !('IntersectionObserver' in window)) return;
  const visibleExcerpts = new Set();
  const timers = new Map();
  const visible = excerpt => !document.hidden && !excerpt.closest('[hidden], details:not([open])') &&
    window.TaekilMetricsPreference?.enabled() === true;
  let viewed = false;
  function scheduleView(excerpt) {
    if (viewed) return;
    if (!visibleExcerpts.has(excerpt) || !visible(excerpt)) {
      clearTimeout(timers.get(excerpt));
      timers.delete(excerpt);
    } else if (!timers.has(excerpt)) {
      // Scrolling the next paragraph into view must not reset this one's timer.
      timers.set(excerpt, setTimeout(() => {
        timers.delete(excerpt);
        if (viewed || !visible(excerpt) || !excerpt.getClientRects().length) return;
        viewed = true;
        observer.disconnect();
        document.removeEventListener('visibilitychange', refresh);
        for (const timer of timers.values()) clearTimeout(timer);
        timers.clear();
        send('exampleReads');
      }, 1000));
    }
  }
  function refresh() { visibleExcerpts.forEach(scheduleView); }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting && entry.intersectionRatio >= 0.5) visibleExcerpts.add(entry.target);
      else visibleExcerpts.delete(entry.target);
      scheduleView(entry.target);
    }
  }, { threshold: 0.5 });
  for (const excerpt of excerpts) observer.observe(excerpt);
  document.addEventListener('visibilitychange', refresh);
})();
