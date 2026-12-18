(() => {
  'use strict';
  const list = document.getElementById('adminShortcutList');
  const edit = document.getElementById('adminShortcutEdit');
  const panel = document.getElementById('adminShortcutPrefs');
  if (!list || !edit || !panel) return;

  const shortcuts = Array.from(list.querySelectorAll('button[data-shortcut-key]'));
  const options = panel.querySelector('.admin-shortcut-options');
  const checks = new Map();
  const storageKey = 'taekilso_admin_pinned_shortcuts_v1';
  const saveNote = document.getElementById('adminShortcutSaveNote');
  const normalNote = saveNote.textContent;

  for (const shortcut of shortcuts) {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    const text = document.createElement('span');
    text.textContent = shortcut.textContent.trim();
    label.append(input, text);
    options.append(label);
    checks.set(shortcut.dataset.shortcutKey, input);
  }

  const more = document.getElementById('adminShortcutMore');
  const primary = new Set(['members','coupons','support','payments','reports','traffic']);
  const additional = document.getElementById('adminAdditionalTools');
  const supplemental = new Set(['overview','funnel','traffic','seo','restrictions']);
  list.addEventListener('click', event => {
    if (supplemental.has(event.target.closest('button')?.dataset.shortcutKey)) additional.open = true;
  }, true);
  function showShortcuts(expanded) {
    let secondaryCount = 0;
    for (const shortcut of shortcuts) {
      const secondary = !primary.has(shortcut.dataset.shortcutKey) && !shortcut.hasAttribute('data-pinned');
      if (secondary) secondaryCount++;
      shortcut.hidden = secondary && !expanded;
    }
    more.hidden = secondaryCount === 0;
    more.setAttribute('aria-expanded', String(expanded && secondaryCount > 0));
    more.textContent = expanded ? '기본 메뉴만 보기' : '전체 메뉴 보기 (' + shortcuts.length + ')';
  }
  more.addEventListener('click', () => showShortcuts(more.getAttribute('aria-expanded') !== 'true'));

  function render(pinned) {
    const first = [];
    const rest = [];
    for (const shortcut of shortcuts) {
      const key = shortcut.dataset.shortcutKey;
      const selected = pinned.has(key);
      checks.get(key).checked = selected;
      shortcut.toggleAttribute('data-pinned', selected);
      if (selected) shortcut.setAttribute('aria-description', '상단 고정');
      else shortcut.removeAttribute('aria-description');
      (selected ? first : rest).push(shortcut);
    }
    const ordered = first.concat(rest);
    if (ordered.some((item, index) => item !== list.children[index])) {
      const focused = list.contains(document.activeElement) ? document.activeElement : null;
      list.append(...ordered);
      focused?.focus({preventScroll:true});
    }
    showShortcuts(more.getAttribute('aria-expanded') === 'true');
  }

  function restore() {
    let keys;
    try { keys = JSON.parse(localStorage.getItem(storageKey)); } catch {}
    render(new Set(Array.isArray(keys) ? keys : []));
  }
  options.addEventListener('change', () => {
    const keys = Array.from(checks.keys()).filter(key => checks.get(key).checked);
    render(new Set(keys));
    try {
      localStorage.setItem(storageKey, JSON.stringify(keys));
      saveNote.textContent = normalNote;
    } catch {
      saveNote.textContent = '브라우저 저장이 제한되어 이번 화면에만 적용했어요.';
    }
  });
  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) restore();
  });
  edit.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    edit.setAttribute('aria-expanded', String(!panel.hidden));
    edit.textContent = panel.hidden ? '고정 메뉴 설정' : '설정 닫기';
  });
  restore();
  edit.hidden = false;
})();
