(() => {
  const params = new URLSearchParams(location.search);
  const naverAd = params.get('nclid') || (params.get('n_media') && params.get('n_ad')) ||
    (params.get('utm_source')?.toLowerCase() === 'naver' && params.get('utm_medium')?.toLowerCase() === 'cpc');
  const landing = params.get('landing');
  const adKeyword = (params.get('n_keyword') || params.get('utm_term') || '').replace(/\s+/g,'');
  const annualKeyword = /^(?:2027(?:년)?)?(?:신년운세|새해운세)$/.test(adKeyword);
  const isReturn = ['premium','annualOrder','code','state','error'].some(key => params.has(key));
  if (location.pathname === '/' && !isReturn && !params.has('seo_landing') &&
      (landing === 'newyear' || (!landing && naverAd && annualKeyword))) {
    document.documentElement.dataset.landingRoute = 'newyear';
  }
  const consultationLanding = document.documentElement.dataset.shareRoute === 'home' ||
    params.get('landing') === 'yeonwoo' ||
    params.has('seo_landing') || location.hash === '#ai-chat' || naverAd;
  document.documentElement.dataset.homeLayout = consultationLanding ? 'consultation' : 'directory';
  // Give the first visible illustration a head start without downloading other views.
  if (document.head && !isReturn && location.hash==='#newyear-example') {
    const art=document.createElement('link');
    art.rel='preload';
    art.as='image';
    art.href='/assets/annual-invitation.webp';
    art.fetchPriority='high';
    document.head.append(art);
  }
  if (location.hash === '#admin') {
    document.documentElement.dataset.openingAdmin = '';
    document.addEventListener('DOMContentLoaded', () => {
      delete document.documentElement.dataset.openingAdmin;
    }, {once:true});
  }

  // Keep the first directory paint in its final position while the router loads.
  if (!consultationLanding && location.pathname === '/' && !location.hash && !params.size) {
    document.documentElement.dataset.initialDirectory = '';
    document.addEventListener('DOMContentLoaded', () => { delete document.documentElement.dataset.initialDirectory; });
  }

  function setupDailyFortune() {
    const modal = document.getElementById('fortuneModal');
    const scroll = modal.querySelector('.daily-scroll');
    const birth = modal.querySelector('.daily-birth');
    const result = document.getElementById('fortuneResult');
    const dialog = modal.querySelector('.fortune-box');
    const header = modal.querySelector('.daily-reading-header');
    const title = document.getElementById('dailyFortuneTitle');
    // Preserve yesterday's reading while it is being read. Recalculate only on request.
    document.addEventListener('taekilso:almanacChanged', () => {
      const date = result.querySelector('[data-reading-date]');
      if (!modal.classList.contains('show') || !date || date.dateTime === getKstDateKey()) return;
      if (modal.querySelector('.daily-refresh')) return;
      const refresh = document.createElement('button');
      refresh.type = 'button';
      refresh.className = 'daily-refresh';
      refresh.textContent = '날이 바뀌었어요 · 오늘 운세 다시 보기';
      refresh.addEventListener('click', () => birth.querySelector('.form-submit').click());
      result.before(refresh);
    });
    let opener;
    let requestedArea;
    const opening = document.querySelector('.daily-opening');
    opening?.querySelector('[data-home-day-open]')?.addEventListener('click', () => {
      const selected = opening.querySelector('[data-day-topic][aria-pressed="true"]');
      requestedArea = selected.dataset.dayTopic;
      openFortuneModal();
    });
    function reset() {
      birth.hidden = header.hidden = false;
      dialog.setAttribute('aria-labelledby',title.id);
      scroll.scrollTop = 0;
    }
    function showArea(area) {
      requestedArea = area;
      result.querySelectorAll('.daily-areas dt').forEach(term => {
        const current = term.dataset.area === area;
        term.querySelector('button').setAttribute('aria-pressed',String(current));
        term.nextElementSibling.hidden = !current;
      });
    }
    result.addEventListener('click', event => {
      if (event.target.closest('[data-daily-edit]')) {
        result.replaceChildren();
        reset();
        title.focus({preventScroll:true});
        return;
      }
      const area = event.target.closest('.daily-areas dt button');
      if (area) showArea(area.parentElement.dataset.area);
    });
    new MutationObserver(() => {
      if (!modal.classList.contains('show')) {
        requestedArea = undefined;
        if (opener?.isConnected && modal.contains(document.activeElement)) opener.focus({preventScroll:true});
        return;
      }
      opener = document.activeElement;
      reset();
      title.focus({preventScroll:true});
    }).observe(modal,{attributes:true,attributeFilter:['class']});
    new MutationObserver(() => {
      modal.querySelector('.daily-refresh')?.remove();
      if (!modal.classList.contains('show')) return;
      if (!result.firstElementChild) { reset(); return; }
      const date = result.querySelector('[data-reading-date]');
      if (!date) return;
      date.dateTime = getKstDateKey();
      const {today,ganji} = almanacDay(date.dateTime);
      date.textContent = today.toLocaleDateString('ko-KR',{month:'long',day:'numeric',weekday:'long'}) + ' · ' + ganji + '일';
      showArea(requestedArea || 'work');
      const calendar = modal.querySelector('#fortuneCalType [aria-pressed="true"]')?.textContent.trim() || '';
      const parts = ['Year','Month','Day'].map(key => document.getElementById('fortune'+key).value.padStart(2,'0'));
      const leap = calendar === '음력' && document.getElementById('fortuneLeap').checked;
      result.querySelector('[data-daily-birth-label]').textContent = calendar + (leap ? ' 윤달 ' : ' ') + parts.join('. ');
      birth.hidden = header.hidden = true;
      const headline = result.querySelector('.daily-headline');
      dialog.setAttribute('aria-labelledby',headline.id);
      scroll.scrollTop = 0;
      headline.focus({preventScroll:true});
    }).observe(result,{childList:true});
    modal.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.preventDefault(); closeFortuneModal(); return; }
      if (event.key !== 'Tab') return;
      const items = [...modal.querySelectorAll('button,summary,select,input,a[href]')].filter(el => !el.disabled && el.getClientRects().length);
      if (!items.length) return;
      if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items.at(-1).focus(); }
      if (!event.shiftKey && document.activeElement === items.at(-1)) { event.preventDefault(); items[0].focus(); }
    });
  }

  // Use the same Korean civil date and day pillar in the home and the seven-day view.
  function almanacDay(key) {
    const today = new Date(key + 'T12:00:00');
    const idx = dayGanjiIndex(today);
    return {key, today, ganji:ganjiName(idx), element:ohaengOf(idx)};
  }
  function paintDailyTopic(card, stem, topic) {
    // A missing reading bundle must not interrupt the rest of the home page.
    const note = typeof DAILY_HOME_NOTES !== 'undefined' && DAILY_HOME_NOTES[stem]?.[topic];
    if (!note) {
      card.querySelector('.daily-topics').hidden = true;
      return;
    }
    const [first, second, tip] = note;
    card.querySelector('[data-home-day-reading]').replaceChildren(first, document.createElement('br'), second);
    card.querySelector('[data-home-day-tip]').textContent = tip;
    card.querySelectorAll('[data-day-topic]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.dayTopic === topic));
    });
  }
  function setupDailyTopics() {
    const card = document.querySelector('.daily-opening');
    if (!card) return;
    card.querySelectorAll('[data-day-topic]').forEach(button => {
      button.addEventListener('click', () => {
        if (button.getAttribute('aria-pressed') === 'true') return;
        const {ganji} = almanacDay(getKstDateKey());
        paintDailyTopic(card, ganji[0], button.dataset.dayTopic);
      });
    });
  }
  let midnightTimer;
  function refreshAlmanac() {
    clearTimeout(midnightTimer);
    const {key,today,ganji,element} = almanacDay(getKstDateKey());
    const date = document.querySelector('[data-home-almanac-date]');
    if (date) {
      const changed = date.dateTime !== key;
      date.dateTime = key;
      date.textContent = today.toLocaleDateString('ko-KR', {month:'long', day:'numeric', weekday:'long'});
      if (changed) {
        const card = date.closest('.daily-opening');
        const symbol = {목:'나무', 화:'불', 토:'흙', 금:'쇠', 수:'물'}[element];
        card.querySelector('[data-home-day-pillar]').textContent = ganji + '일';
        card.querySelector('[data-home-day-element]').textContent = symbol + '의 기운';
        const selected = card.querySelector('[data-day-topic][aria-pressed="true"]');
        paintDailyTopic(card, ganji[0], selected.dataset.dayTopic);
        document.dispatchEvent(new Event('taekilso:almanacChanged'));
      }
      const nextDay = Date.parse(key + 'T00:00:00+09:00') + 86400000;
      if (!document.hidden) midnightTimer = setTimeout(refreshAlmanac, Math.max(1000, nextDay - Date.now() + 100));
    }
  }

  function setUpCovers(shelf) {
    const covers = Array.from(shelf.querySelectorAll('.cover-volume'));
    const positions = shelf.nextElementSibling;
    let selected = -1;
    const hero = shelf.closest('.directory-hero');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const interval = 7000;
    let timer;
    let onScreen = false;
    let holding = false;
    let paused = false;
    function showCover(index, animate = true) {
      shelf.scrollTo({
        left: covers[index].offsetLeft - covers[0].offsetLeft,
        behavior: animate && !motion.matches ? 'smooth' : 'instant'
      });
    }
    function schedule() {
      clearTimeout(timer);
      if (covers.length < 2 || paused || holding || !onScreen || document.hidden || motion.matches || hero.querySelector(':focus-visible') || document.querySelector('dialog[open]')) return;
      timer = setTimeout(() => {
        const rect = shelf.getBoundingClientRect();
        const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
        if (shelf.contains(hit)) {
          const next = (selected + 1) % covers.length;
          showCover(next, next !== 0);
        }
        schedule();
      }, interval);
    }
    const controls = covers.map((cover, index) => {
      const name = cover.dataset.coverTopic;
      const jump = () => { showCover(index); schedule(); };
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', name + ' 표지 보기');
      button.setAttribute('aria-controls', shelf.id);
      button.addEventListener('click', jump);
      positions.append(button);
      return button;
    });
    function sync() {
      const origin = covers[0].offsetLeft;
      const distance = cover => Math.abs(cover.offsetLeft - origin - shelf.scrollLeft);
      const index = covers.reduce((best, cover, i) => distance(cover) < distance(covers[best]) ? i : best, 0);
      if (selected === index) return;
      selected = index;
      covers.forEach((cover, i) => {
        cover.classList.toggle('is-front', i === index);
        controls[i].setAttribute('aria-pressed', String(i === index));
      });
      document.dispatchEvent(new Event('taekilso:coverChanged'));
    }
    positions.hidden = false;
    shelf.addEventListener('scroll', () => { sync(); schedule(); }, {passive:true});
    if ('IntersectionObserver' in window && covers.length > 1) {
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'cover-rotation-toggle';
      toggle.setAttribute('aria-controls', shelf.id);
      function updateToggle() {
        toggle.hidden = motion.matches;
        toggle.textContent = paused ? '▶' : 'Ⅱ';
        toggle.setAttribute('aria-label', paused ? '표지 자동 넘김 시작' : '표지 자동 넘김 일시정지');
      }
      toggle.addEventListener('click', () => {
        paused = !paused;
        updateToggle();
        schedule();
      });
      positions.after(toggle);
      updateToggle();
      new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting && entry.intersectionRatio >= .5;
        schedule();
      }, {threshold:[0,.5]}).observe(shelf);
      hero.addEventListener('pointerdown', () => { holding = true; schedule(); });
      const release = () => { if (holding) { holding = false; schedule(); } };
      window.addEventListener('pointerup', release);
      window.addEventListener('pointercancel', release);
      hero.addEventListener('focusin', schedule);
      hero.addEventListener('focusout', () => queueMicrotask(schedule));
      document.addEventListener('visibilitychange', () => { holding = false; schedule(); });
      // Allow a full reading interval again after returning from a menu or reader.
      document.addEventListener('close',schedule,true);
      motion.addEventListener('change', () => { updateToggle(); schedule(); });
    }
    if ('ResizeObserver' in window) new ResizeObserver(sync).observe(shelf);
    sync();
  }

  function buildTopicIndex(groups) {
    const home = document.getElementById('homeDirectory');
    const index = document.getElementById('view-topics');
    const shortcuts = index.querySelector('.topic-index-shortcuts');
    index.querySelector('[data-topic-index-yeonwoo]')?.addEventListener('click', async () => {
      if (!await window.TaekilPrivacy?.requestAge()) return;
      goTo('home');
      document.getElementById('homeStartChatBtn').click();
    });
    for (const group of groups) {
      const title = group.querySelector('h2');
      const shortcut = document.createElement('button');
      shortcut.type = 'button';
      shortcut.textContent = title.textContent;
      shortcut.addEventListener('click', () => {
        title.focus({ preventScroll: true });
        title.scrollIntoView({ block: 'start', behavior: 'instant' });
      });
      shortcuts.append(shortcut);

      const list = group.querySelector('ul');
      for (const card of home.querySelectorAll(group.dataset.topicGroup)) {
        const item = document.createElement('li');
        const label = document.createElement('strong');
        const target = document.createElement(card.localName);
        const copy = card.querySelector(':is(.directory-character-copy,.directory-card-copy,.directory-feature-copy)');
        label.textContent = copy?.querySelector('strong').textContent || card.textContent.trim();
        if (card.localName === 'a') {
          target.href = card.getAttribute('href');
          if (card.hasAttribute('data-newyear-preview')) target.setAttribute('data-newyear-preview', '');
          if (card.hasAttribute('data-open-date-comparison')) {
            target.addEventListener('click', event => {
              if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              card.click();
            });
          }
        } else {
          target.type = 'button';
          target.addEventListener('click', () => card.click());
        }
        target.append(label);
        const description = copy?.querySelector('small');
        if (description) {
          const detail = document.createElement('span');
          detail.textContent = description.textContent;
          target.append(detail);
        }
        item.append(target);
        list.append(item);
      }
    }
    new MutationObserver(() => {
      if (index.classList.contains('visible')) document.getElementById('topicIndexTitle').focus({ preventScroll: true });
    }).observe(index, { attributes:true, attributeFilter:['class'] });
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('fortuneModal')) {
      window.TaekilAlmanacDay = almanacDay;
      setupDailyTopics();
      refreshAlmanac();
      window.addEventListener('pageshow', refreshAlmanac);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) clearTimeout(midnightTimer);
        else refreshAlmanac();
      });
      setupDailyFortune();
    }
    const topicGroups = document.querySelectorAll('#view-topics [data-topic-group]');
    if (topicGroups.length) buildTopicIndex(topicGroups);
    if (consultationLanding) {
      const faq = document.getElementById('homeFaqFold');
      if (faq) {
        const target = faq.querySelector('[data-home-faq-list]');
        const source = document.getElementById('faqViewList');
        if (target && source) {
          target.replaceChildren(...Array.from(source.children, item => item.cloneNode(true)));
          target.querySelectorAll('.reveal').forEach(item => item.classList.remove('reveal'));
        }
        faq.open = true;
      }
      if (location.hash === '#uiDemoTitle') {
        // Let initial view routing finish before jumping into the existing story.
        setTimeout(() => document.getElementById('uiDemoTitle')?.scrollIntoView({block:'start', behavior:'instant'}), 0);
      }
      return;
    }
    const shelf = document.getElementById('directoryCoverShelf');
    if (shelf) setUpCovers(shelf);
    for (const link of document.querySelectorAll('#homeDirectory [data-banner-topic="wedding"]')) {
      link.addEventListener('click', event => {
        const title = document.getElementById('directoryWeddingExampleTitle');
        if (!title || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        goTo('wedding');
        requestAnimationFrame(() => {
          title.focus({preventScroll:true});
          title.scrollIntoView({block:'start'});
        });
      });
    }
    const recent = document.getElementById('directoryRecent');
    if (recent && recent.querySelector && window.accountStore) {
      const store = window.accountStore;
      const dismissedKey = 'taekilso_home_recent_hidden_through_v1';
      const button = recent.querySelector('[data-home-consultation]');
      const dismiss = recent.querySelector('.directory-recent-dismiss');
      const question = recent.querySelector('[data-recent-question]');
      const advisor = recent.querySelector('[data-recent-advisor]');
      let selected = null;
      let dismissedThisPage = null;
      let loadedOwner = null;
      const refresh = () => {
        const owner = store.owner();
        const records = owner ? getAiConversationStore() : [];
        const latest = records.filter(rec => rec?.id && Array.isArray(rec.messages) && rec.messages.some(message => message?.role === 'assistant'))
          .sort((a,b) => Number(b.updatedAtMs || 0) - Number(a.updatedAtMs || 0))[0];
        const updatedAt = Number(latest?.updatedAtMs) || 0;
        const hiddenThrough = Math.max(Number(store.getItem(dismissedKey) ?? -1) || 0,
          store.current(dismissedThisPage?.account) ? dismissedThisPage.updatedAt : -1);
        recent.hidden = !latest || updatedAt <= hiddenThrough;
        selected = recent.hidden ? null : {id:latest.id, account:store.snapshot(), updatedAt};
        const prompt = selected && (latest.messages.findLast(message => message?.role === 'user')?.content || latest.title);
        question.textContent = String(prompt || '').slice(0,120);
        advisor.textContent = selected ? (window.TaekilConsultationPersonas?.get(latest.consultantId).name || '연우') + ' 상담' : '';
        if (owner !== loadedOwner) {
          loadedOwner = owner;
          if (owner) syncAiConversationHistoryFromCloud().then(refresh);
        }
      };
      button.addEventListener('click', () => {
        if (selected && store.current(selected.account)) resumeAiConversation(selected.id);
      });
      dismiss?.addEventListener('click', () => {
        if (!selected || !store.current(selected.account)) return;
        dismissedThisPage = selected;
        store.setItem(dismissedKey, String(selected.updatedAt));
        refresh();
        document.getElementById('directoryTopicsTitle')?.focus({preventScroll:true});
      });
      window.addEventListener('taekilso:authChanged', refresh);
      window.addEventListener('taekilso:aiQuestionAccepted', () => queueMicrotask(refresh));
      window.addEventListener('storage', event => {
        if (event.key === null || event.key === store.key(AI_CONVERSATION_KEY) || event.key === store.key(dismissedKey)) refresh();
      });
      new MutationObserver(refresh).observe(document.getElementById('view-home'), {attributes:true, attributeFilter:['class']});
      refresh();
    }
    for (const rail of document.querySelectorAll('#homeDirectory :is(.directory-cards,.free-shelf,.directory-characters,.directory-features)')) {
      let frame = 0;
      let current = null;
      const controls = document.createElement('div');
      controls.className = 'directory-rail-controls';
      const title = rail.getAttribute('aria-label') || document.getElementById(rail.getAttribute('aria-labelledby'))?.textContent
        || rail.closest('section')?.querySelector('h2,h3')?.textContent || '';
      const arrows = [-1, 1].map(direction => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = direction < 0 ? '‹' : '›';
        button.setAttribute('aria-label', title + (direction < 0 ? ' 이전 카드' : ' 다음 카드'));
        button.addEventListener('click', () => {
          const start = rail.firstElementChild.getBoundingClientRect().left;
          const max = rail.scrollWidth - rail.clientWidth;
          const stops = [...rail.children].map(card => Math.min(max, card.getBoundingClientRect().left - start));
          const target = direction < 0 ? stops.reverse().find(x => x < rail.scrollLeft - 2)
            : stops.find(x => x > rail.scrollLeft + 2);
          if (target === undefined) return;
          rail.scrollTo({left: target,
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
        });
        controls.append(button);
        return button;
      });
      rail.after(controls);
      const markCurrentCard = () => {
        frame = 0;
        let next = null;
        if (rail.clientWidth && rail.scrollWidth - rail.clientWidth > 1) {
          if (rail.scrollLeft <= 1) {
            next = rail.firstElementChild;
          } else if (rail.scrollWidth - rail.clientWidth - rail.scrollLeft <= 2) {
            next = rail.lastElementChild;
          } else {
            const bounds = rail.getBoundingClientRect();
            const center = (bounds.left + bounds.right) / 2;
            let nearest = Infinity;
            for (const card of rail.children) {
              const box = card.getBoundingClientRect();
              const distance = Math.abs((box.left + box.right) / 2 - center);
              if (distance < nearest) {
                nearest = distance;
                next = card;
              }
            }
          }
        }
        controls.hidden = !next;
        arrows[0].disabled = rail.scrollLeft <= 2;
        arrows[1].disabled = rail.scrollWidth - rail.clientWidth - rail.scrollLeft <= 2;
        if (next === current) return;
        current?.removeAttribute('data-rail-current');
        next?.setAttribute('data-rail-current', '');
        current = next;
      };
      const schedule = () => {
        if (!frame) frame = requestAnimationFrame(markCurrentCard);
      };
      rail.addEventListener('scroll', schedule, { passive: true });
      if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(rail);
      else window.addEventListener('resize', schedule, { passive: true });
      schedule();
    }
  });
})();
