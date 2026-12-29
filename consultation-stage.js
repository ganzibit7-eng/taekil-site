// Keep profile entry and conversation inside one consultation stage.
(() => {
  const home=document.getElementById('view-home');
  const setup=document.getElementById('aiChatSetup');
  const panel=document.getElementById('aiChatPanel');
  const intro=document.getElementById('homeIntroOverlay');
  const exit=document.getElementById('consultationExit');
  if(!home||!setup||!panel||!intro||!exit)return;
  const profileLine = document.getElementById('aiChatCurrentProfile');
  const log = document.getElementById('aiChatWindow');
  const compare = setup.querySelector('.consultation-compare');
  const compareLabel = compare?.querySelector('summary span');
  const savedProfile = document.getElementById('aiChatSavedProfile');
  const compareFields = ['aiChatCompareProfile', 'aiChatCompareProfile2'].map(id => document.getElementById(id));
  const input = document.getElementById('aiChatInput');
  const send = document.getElementById('aiChatSendBtn');
  const personas = window.TaekilConsultationPersonas;
  const chatStage = panel.closest('.ai-chat-stage');
  const avatar = chatStage.querySelector('.ai-chat-avatar-mini img');
  const chatName = chatStage.querySelector('.ai-chat-name-block strong');
  const specialty = document.createElement('small');
  chatName.after(specialty);
  const starters = document.getElementById('aiChatQuickActions');
  const starterChoices = starters.querySelector('.consultation-starter-choices');
  const moreStarters = starterChoices.querySelector('.consultation-more-questions');
  const defaultStarters = starterChoices.querySelectorAll(':scope > button');
  const specialistStarters = Array.from({length:defaultStarters.length}, (_, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.hidden = true;
    button.addEventListener('click', () => {
      const question = personas.get(window.__aiConsultantId).questions?.[index]?.[1];
      if (question) window.prepareAiQuestion(question);
    });
    moreStarters.before(button);
    return button;
  });
  starters.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (document.activeElement === button) starters.querySelector('summary').focus({preventScroll:true});
    starters.open = false;
  });
  let displayedConsultant = '';

  function syncChatPersona() {
    const persona = personas.get(panel.style.display === 'flex' ? window.__aiConsultantId : undefined);
    if (persona.id === displayedConsultant) return;
    displayedConsultant = persona.id;
    chatName.textContent = persona.name;
    chatStage.style.setProperty('--consultant-name', JSON.stringify(persona.name));
    avatar.src = persona.portrait;
    avatar.alt = persona.name;
    specialty.textContent = persona.specialty;
    const isSpecialist = persona.id !== 'yeonwoo';
    specialty.hidden = !isSpecialist;
    if (isSpecialist) {
      chatStage.dataset.chatConsultant = persona.id;
    } else {
      delete chatStage.dataset.chatConsultant;
    }
    input.placeholder = persona.name + '에게 물어보세요';
    input.setAttribute('aria-label', persona.name + '에게 보낼 질문');
    defaultStarters.forEach(button => { button.hidden = isSpecialist; });
    specialistStarters.forEach((button, index) => {
      button.textContent = persona.questions?.[index]?.[0] || '';
      button.hidden = !button.textContent;
    });
  }
  let suggestedQuestion = '';
  const composer = input?.closest('.ai-chat-inputrow');
  const composeMeta = document.createElement('div');
  composeMeta.className = 'consultation-compose-meta';
  const composeCount = document.createElement('span');
  const composeHint = document.createElement('span');
  composeHint.className = 'consultation-compose-hint';
  composeHint.textContent = 'Shift + Enter로 줄바꿈';
  composeMeta.append(composeCount, composeHint);
  composer?.after(composeMeta);
  input?.addEventListener('keydown', event => {
    // Committing a Korean syllable with Enter must not send an unfinished question.
    if (event.key === 'Enter' && (event.isComposing || event.keyCode === 229)) event.stopImmediatePropagation();
  }, true);

  function resizeComposer() {
    composeCount.textContent = `${input?.value.length || 0} / ${input?.maxLength || 500}`;
    if (!input?.offsetWidth) return;
    input.style.height = 'auto';
    const desired = input.scrollHeight;
    input.style.height = Math.min(112, Math.max(44, desired)) + 'px';
    input.style.overflowY = desired > 112 ? 'auto' : 'hidden';
  }
  input?.addEventListener('input', resizeComposer);

  window.resetAiComposer = () => {
    suggestedQuestion = '';
    if (input) input.value = '';
    if (send) send.disabled = false;
    starters.open = false;
    moreStarters.open = false;
    starters.style.display = '';
    document.querySelector('.ai-chat-stage')?.classList.remove('ai-chat-thinking');
    resizeComposer();
  };

  window.prepareAiQuestion = text => {
    if (!input || send?.disabled) return;
    if (input.value.trim() && input.value !== suggestedQuestion) {
      input.focus();
      showToast('작성 중인 질문이 있어요. 입력창에서 이어서 적어주세요.');
      return;
    }
    suggestedQuestion = text;
    input.value = text;
    input.dispatchEvent(new Event('input', {bubbles:true}));
    input.focus();
    input.setSelectionRange(text.length, text.length);
  };
  document.querySelectorAll('[data-open-basic-report]').forEach(button => {
    button.addEventListener('click', () => {
      window.TaekilCampaign?.activity('homeBasicStart');
      openSajuInsight('profile');
    });
  });

  if (location.pathname === '/' && new URLSearchParams(location.search).get('start') === 'basic' && !location.hash) {
    const openBasic = () => {
      if (!location.hash) document.querySelector('[data-open-basic-report]')?.click();
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', openBasic, {once: true});
    else openBasic();
  }

  function updateProfileLine() {
    if (!profileLine) return;
    const profile = panel.style.display === 'flex' ? window.__aiChatProfile : null;
    const visible = Boolean(profile?.y && profile?.m && profile?.d);
    profileLine.hidden = !visible;
    if (!visible) {
      profileLine.textContent = '';
      return;
    }
    const calendar = profile.calType === 'lunar' ? (profile.isLeap ? '음력 윤달' : '음력') : '양력';
    const hour = window.TaekilBirthTime?.range(profile.hourValue)?.label ||
      (profile.hourValue == null || profile.hourValue === 'unknown' || profile.hourValue === ''
      ? '시간 모름' : String(profile.hourValue).padStart(2, '0') + '시대');
    const count = (window.__aiChatSubjects || []).length - 1;
    const parts = [profile.name || '나', `${calendar} ${profile.y}.${String(profile.m).padStart(2, '0')}.${String(profile.d).padStart(2, '0')}`, hour];
    if (count > 0) parts.push(`비교 ${count}명`);
    const line = parts.join(' · ');
    if (profileLine.textContent !== line) profileLine.textContent = line;
  }

  function updateCompareLabel() {
    if (!compareLabel) return;
    const count = new Set(compareFields.map(field => field?.value).filter(id => id && id !== savedProfile?.value)).size;
    compareLabel.textContent = count ? `${count}명 선택` : '선택';
  }
  compareFields.forEach(field => field?.addEventListener('change', updateCompareLabel));
  savedProfile?.addEventListener('change', updateCompareLabel);
  let opened=false,returnY=0,frame=0,returnTrigger=null;
  const viewport=window.visualViewport;
  function size(){
    frame=0;if(!opened)return;
    const height=viewport?.height||window.innerHeight;
    const offset=viewport?.offsetTop||0;
    const nav=document.querySelector('.topbar');
    const navHeight=nav?Math.min(nav.getBoundingClientRect().height,88):0;
    document.documentElement.style.setProperty('--consult-height',height+'px');
    document.documentElement.style.setProperty('--consult-offset',offset+'px');
    document.documentElement.style.setProperty('--consult-nav',navHeight+'px');
  }
  function resize(){if(!frame)frame=requestAnimationFrame(size);}
  function sync(){
    syncChatPersona();
    updateProfileLine();
    updateCompareLabel();
    resizeComposer();
    const next=home.classList.contains('visible')&&(setup.style.display==='block'||panel.style.display==='flex');
    if(next===opened){if(next)resize();return;}
    opened=next;
    document.documentElement.classList.toggle('consultation-open',opened);
    document.body.classList.toggle('consultation-open',opened);
    if(opened){
      size();window.scrollTo({top:0,left:0,behavior:'instant'});
      if (returnTrigger?.id !== 'guidedDraftResume') window.TaekilPreviewFunnel?.consultationOpened();
      if (returnTrigger?.hasAttribute('data-home-consultation')) {
        setup.querySelector('.consultation-setup-heading h2')?.focus({preventScroll:true});
      }
    }
    else{
      const input=document.getElementById('aiChatInput');if(document.activeElement===input)input.blur();
      ['--consult-height','--consult-offset','--consult-nav'].forEach(key=>document.documentElement.style.removeProperty(key));
      if(home.classList.contains('visible'))window.scrollTo({top:returnY,left:0,behavior:'instant'});
    }
  }
  function close(){
    setup.style.display='none';panel.style.display='none';intro.style.display='block';
    sync();
    const defaultTrigger = document.documentElement.dataset.homeLayout === 'directory'
      ? document.querySelector('.directory-character') : document.getElementById('homeStartChatBtn');
    const trigger = returnTrigger?.getClientRects().length ? returnTrigger : defaultTrigger;
    trigger?.focus({preventScroll:true});
    returnTrigger = null;
  }
  document.addEventListener('click',event=>{
    const trigger=event.target.closest('#homeStartChatBtn,.brand-story-start,[data-home-consultation]');
    if(trigger&&!opened){returnY=home.classList.contains('visible')?window.scrollY:0;returnTrigger=trigger;}
    if(opened&&event.target.closest('.topbar .brand'))close();
  },true);
  exit.addEventListener('click',close);
  new MutationObserver(sync).observe(home,{attributes:true,attributeFilter:['class']});
  const observer=new MutationObserver(sync);
  [setup,panel].forEach(element=>observer.observe(element,{attributes:true,attributeFilter:['style']}));
  if (log) new MutationObserver(() => {
    updateProfileLine();
    resizeComposer();
  }).observe(log, {childList:true});
  window.addEventListener('resize',resize,{passive:true});
  window.addEventListener('resize',resizeComposer,{passive:true});
  viewport?.addEventListener('resize',resize,{passive:true});
  viewport?.addEventListener('scroll',resize,{passive:true});
  sync();
})();

// Progressive presentation of the existing fields; calculation and saving remain in startAiChat.
(() => {
  const setup = document.getElementById('aiChatSetup');
  const scroll = setup?.querySelector('.consultation-profile-scroll');
  const heading = scroll?.querySelector('.consultation-setup-heading');
  const submit = setup?.querySelector(':scope > button');
  if (!scroll || !heading || !submit) return;
  const personas = window.TaekilConsultationPersonas;
  const field = id => document.getElementById('aiChat' + id);
  const saved = field('SavedProfile');
  const steps = [
    ['성별을 알려주시겠어요?', '반가워요. 당신의 이야기를 들려주세요.'],
    ['언제 태어나셨나요?', '당신의 사주가 시작된 날을 알려주세요.'],
    ['태어난 시간도 아시나요?', '모르셔도 괜찮아요. 아는 정보부터 살펴볼게요.'],
    ['어떻게 불러드릴까요?', '대화하는 동안 불러드릴 이름이에요.'],
    ['마음에 남은 고민이 있나요?', '선택 사항이에요. 천천히 들려주셔도 좋아요.'],
    ['상담을 시작할 준비가 됐어요.', '상담에 사용할 사주를 확인해 주세요.']
  ];
  const panes = steps.map((_, i) => {
    const pane = document.createElement('section');
    pane.className = 'consultation-entry-step';
    pane.dataset.step = String(i);
    scroll.append(pane);
    return pane;
  });
  const move = (node, index) => { if (node) panes[index].append(node); };
  move(scroll.querySelector('.ai-chat-profile-picker'), 0);
  move(scroll.querySelector('.ai-chat-profile-fields'), 3);
  move(field('Gender').parentElement, 0);
  const genderChoices = document.createElement('div');
  genderChoices.className = 'consultation-gender-choices';
  genderChoices.setAttribute('role','group'); genderChoices.setAttribute('aria-label','성별 선택');
  for (const option of field('Gender').options) {
    const choice = document.createElement('button'); choice.type = 'button';
    choice.textContent = option.textContent; choice.dataset.value = option.value;
    choice.addEventListener('click', async () => {
      if(selectedTopic==='newyear'&&!await window.TaekilPrivacy?.requestAge())return;
      field('Gender').value = option.value;
      field('Gender').dispatchEvent(new Event('change',{bubbles:true}));
      syncChoices();
      render(1, true);
    });
    genderChoices.append(choice);
  }
  field('Gender').parentElement.append(genderChoices);
  field('Gender').hidden = true;
  field('Gender').previousElementSibling.hidden = true;
  const eunwolConcerns = ['일과 진로','돈과 거래','친구와 가까운 사이'];
  const eunwolChoices = document.createElement('div');
  eunwolChoices.className = 'consultation-gender-choices eunwol-concern-choices';
  eunwolChoices.setAttribute('role','group');
  eunwolChoices.setAttribute('aria-label','궁금한 인연');
  eunwolChoices.hidden = true;
  eunwolChoices.append(...eunwolConcerns.map((label,index)=>{
    const choice=document.createElement('button');
    choice.type='button';choice.textContent=label;
    choice.addEventListener('click',()=>{
      reportChoice=index;
      render(1,true);
    });
    return choice;
  }));
  panes[0].append(eunwolChoices);
  function isEunwolEntry() { return reportMode&&selectedTopic==='eunwol'; }
  function syncChoices() {
    const eunwol=isEunwolEntry();
    field('Gender').parentElement.hidden=eunwol;
    field('Relation').hidden=eunwol;
    eunwolChoices.hidden=!eunwol;
    [...eunwolChoices.children].forEach((choice,index)=>choice.setAttribute('aria-pressed',String(index===reportChoice)));
    const ownProfiles=eunwol&&member()?new Set(getSajuVault().filter(profile=>profile.relation==='본인').map(profile=>profile.id)):null;
    for(const option of saved.options){
      const restricted=Boolean(option.value&&ownProfiles&&!ownProfiles.has(option.value));
      option.hidden=option.disabled=restricted;
    }
    for (const choice of genderChoices.children) choice.setAttribute('aria-pressed',String(choice.dataset.value === field('Gender').value));
    scroll.querySelector('.ai-chat-profile-picker').hidden = !member() || !Array.from(saved.options).some(option=>option.value&&!option.disabled);
    const compare = scroll.querySelector('.consultation-compare');
    if (compare) compare.hidden = eunwol || !member() || saved.options.length < 2;
  }
  new MutationObserver(syncChoices).observe(saved,{childList:true});
  move(scroll.querySelector('.ai-chat-setup-row'), 1);
  move(scroll.querySelector('.consultation-lunar-option'), 1);
  const birthInput = document.createElement('input');
  birthInput.id = 'consultationEntryBirth'; birthInput.type = 'text'; birthInput.inputMode = 'numeric';
  birthInput.autocomplete = 'bday'; birthInput.placeholder = 'YYYY.MM.DD'; birthInput.maxLength = 10;
  birthInput.setAttribute('aria-label','생년월일 8자리'); birthInput.setAttribute('aria-describedby','consultationBirthHint');
  const birthHint = document.createElement('p'); birthHint.id = 'consultationBirthHint'; birthHint.className = 'entry-field-hint';
  birthInput.enterKeyHint='next';
  const hintText='숫자 8자리로 입력하세요. 예) 19900101';
  const hintLine=document.createElement('span');
  hintLine.textContent=hintText;
  birthHint.append(hintLine,document.createElement('br'),'만 14세 미만 아동 정보는 입력하지 마세요.');
  const birthLine = document.createElement('div'); birthLine.className = 'entry-birth-line';
  const calendar = document.createElement('div'); calendar.className = 'entry-calendar-choices';
  calendar.setAttribute('role','group'); calendar.setAttribute('aria-label','달력 종류');
  for (const [value, label] of [['solar','양력'],['lunar','음력']]) {
    const btn = document.createElement('button'); btn.type = 'button'; btn.textContent = label; btn.dataset.value = value;
    btn.addEventListener('click', () => { field('CalType').value = value; field('CalType').dispatchEvent(new Event('change',{bubbles:true})); syncCalendar(); });
    calendar.append(btn);
  }
  birthLine.append(birthInput,calendar);
  panes[1].prepend(birthLine,birthHint);
  panes[1].querySelector('.ai-chat-setup-row').hidden = true;
  function syncCalendar() {
    for (const btn of calendar.children) btn.setAttribute('aria-pressed',String(btn.dataset.value === field('CalType').value));
  }
  function birthFromFields() {
    birthInput.value = field('Year').value && field('Month').value && field('Day').value
      ? `${field('Year').value}.${field('Month').value.padStart(2,'0')}.${field('Day').value.padStart(2,'0')}` : '';
  }
  // Accept a complete Korean or ISO date without silently changing the calendar.
  birthInput.addEventListener('paste',event=>{
    const text=event.clipboardData?.getData('text')?.trim();
    const parts=text?.match(/^(\d{4})\s*[년.\/-]\s*(\d{1,2})\s*[월.\/-]\s*(\d{1,2})\s*[일.]?$/);
    if(!parts)return;
    event.preventDefault();
    birthInput.value=parts[1]+parts[2].padStart(2,'0')+parts[3].padStart(2,'0');
    birthInput.dispatchEvent(new Event('input',{bubbles:true}));
  });
  birthInput.addEventListener('input', () => {
    const parsed = core.birth(birthInput.value);
    const digitsBefore=birthInput.value.slice(0,birthInput.selectionStart).replace(/\D/g,'').length;
    const caret=digitsBefore+(digitsBefore>4?1:0)+(digitsBefore>6?1:0);
    birthInput.value = parsed.text;
    birthInput.setSelectionRange(caret,caret);
    allowEunwolYear(parsed.y);
    field('Year').value = parsed.y; field('Month').value = parsed.m; field('Day').value = parsed.d;
    error.textContent = ''; birthInput.removeAttribute('aria-invalid');
    next.disabled = !parsed.complete;
    const count=parsed.text.replace(/\D/g,'').length;
    hintLine.textContent=!count?hintText:parsed.complete?'생일과 양력·음력 선택을 확인하세요.':
      count<4?'태어난 해를 네 자리로 입력하세요.':count<6?'월을 두 자리로 입력하세요. 예) 2월은 02':'일을 두 자리로 입력하세요. 예) 3일은 03';
  });
  birthInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') { event.preventDefault(); if (validateDate()) render(2,true); }
  });
  move(field('Hour').parentElement, 2);
  move(scroll.querySelector('.ai-chat-profile-note'), 2);
  const unknownTime = document.createElement('button'); unknownTime.type = 'button'; unknownTime.className = 'entry-time-unknown'; unknownTime.textContent = '시간 모름';
  unknownTime.addEventListener('click', () => { field('Hour').value = 'unknown'; field('Hour').dispatchEvent(new Event('change',{bubbles:true})); render(3,true); });
  field('Hour').parentElement.classList.add('entry-time-line');
  field('Hour').parentElement.append(unknownTime);
  const eunwolTimeLabel=document.createElement('label');
  eunwolTimeLabel.className='eunwol-exact-time';
  eunwolTimeLabel.hidden=true;
  eunwolTimeLabel.textContent='정확한 시각';
  const eunwolTime=document.createElement('input');
  eunwolTime.type='time';
  eunwolTime.setAttribute('aria-label','정확한 출생 시각');
  eunwolTimeLabel.append(eunwolTime);
  field('Hour').parentElement.append(eunwolTimeLabel);
  field('Hour').addEventListener('change',()=>syncEunwolTime());
  function syncEunwolTime(){
    eunwolTimeLabel.hidden=!(isEunwolEntry()&&field('Hour').value==='eunwol-exact');
  }
  field('Hour').previousElementSibling.textContent = '출생시간 · 한국 시간';
  scroll.querySelector('.ai-chat-birth-extra')?.remove();
  const review = document.createElement('dl');
  review.className = 'consultation-entry-review';
  panes[5].append(review);
  move(scroll.querySelector('.consultation-compare'), 5);
  const question = document.createElement('textarea');
  question.id = 'consultationEntryQuestion'; question.maxLength = 200;
  question.rows = 4; question.setAttribute('aria-label', '지금의 고민 (선택)');
  question.placeholder = '예: 이직을 고민하고 있어요. 지금 직장과 새로운 기회 사이에서 어떤 점을 살펴보면 좋을까요?';
  const childPrivacy = document.createElement('p');
  childPrivacy.id = 'consultationQuestionPrivacy';
  childPrivacy.className = 'privacy-input-note';
  childPrivacy.textContent = '만 14세 미만 아동 정보는 입력하지 마세요.';
  question.setAttribute('aria-describedby', childPrivacy.id);
  const count = document.createElement('p'); count.className = 'consultation-entry-count';
  const draftNote = document.createElement('p'); draftNote.className = 'consultation-entry-draft-note';
  draftNote.textContent = '로그인 전 입력 내용은 이 탭에 최대 30분간 보관돼요.';
  const signupNote = document.createElement('p'); signupNote.className = 'entry-signup-note';
  signupNote.textContent = 'Google·카카오로 가입하면 첫 질문 3개를 무료로 이용할 수 있어요.';
  panes[4].append(question, childPrivacy, count);
  const concernChoices = document.createElement('div');
  concernChoices.className = 'consultation-concern-choices';
  concernChoices.setAttribute('role','group'); concernChoices.setAttribute('aria-label','고민 작성 예시');
  const examples = [
    ['연애·관계', '관계에서 비슷한 어려움이 반복돼요. 제 상황을 돌아보고 어떤 소통부터 바꿔보면 좋을까요?'],
    ['직업·진로', '지금 하는 일을 계속할지 새로운 방향을 찾을지 고민이에요. 어떤 기준으로 비교하면 좋을까요?'],
    ['돈·생활', '돈이 잘 모이지 않아 고민이에요. 제 소비와 저축 습관에서 무엇부터 점검하면 좋을까요?']
  ];
  function syncConcernChoices() {
    for (const choice of concernChoices.children) {
      choice.setAttribute('aria-pressed', String(question.value === choice.value));
    }
  }
  function renderConcernChoices() {
    const choices = personas.forTopic(selectedTopic).questions || examples;
    concernChoices.replaceChildren(...choices.map(([label, text]) => {
      const choice = document.createElement('button');
      choice.type = 'button';
      choice.textContent = label;
      choice.value = text;
      choice.addEventListener('click', () => {
        if (question.value.trim() && !suggestedConcerns.has(question.value)) {
          showToast('작성 중인 고민이 있어요. 입력창에서 이어서 적어 주세요.');
          question.focus({preventScroll:true});
          return;
        }
        question.value = text;
        question.dispatchEvent(new Event('input', {bubbles:true}));
      });
      return choice;
    }));
    syncConcernChoices();
  }
  const concernHint = document.createElement('p'); concernHint.className = 'entry-field-hint';
  panes[4].prepend(concernChoices,concernHint);
  panes[5].append(signupNote,draftNote);
  const restoreQuestion = document.createElement('button');
  restoreQuestion.type = 'button';
  restoreQuestion.className = 'entry-previous-question';
  restoreQuestion.textContent = '이전 질문 가져오기';
  restoreQuestion.hidden = true;
  restoreQuestion.addEventListener('click', () => {
    question.value = previousQuestion;
    previousQuestion = '';
    question.dispatchEvent(new Event('input', {bubbles:true}));
    if (step === 5) {
      updateReview();
      heading.querySelector('h2').focus({preventScroll:true});
    } else {
      question.focus({preventScroll:true});
    }
  });
  function syncPreviousQuestion() {
    restoreQuestion.hidden = selectedTopic==='love' || !previousQuestion || previousQuestion === question.value.trim();
  }
  const progress = document.createElement('p');
  progress.className = 'consultation-entry-progress';
  heading.prepend(progress);
  heading.querySelector('h2').tabIndex = -1;
  const error = document.createElement('p');
  error.className = 'consultation-entry-error';
  error.setAttribute('role', 'alert');
  scroll.append(error);
  const actions = document.createElement('div');
  actions.className = 'consultation-entry-actions';
  const button = (label, className, action) => {
    const el = document.createElement('button');
    el.type = 'button'; el.textContent = label; el.className = className;
    el.addEventListener('click', action);
    actions.append(el); return el;
  };
  let step = 0;
  const back = button('이전', 'entry-back', () => render(step - 1, true));
  const next = button('다음', 'entry-next', async () => {
    if (step===0&&selectedTopic==='newyear'&&!await window.TaekilPrivacy?.requestAge())return;
    if (step === 1 && !validateDate()) return;
    if (step === 2 && isEunwolEntry() && field('Hour').value==='eunwol-exact' && !eunwolTime.value) {
      error.textContent='정확한 시각을 입력하거나 시간대를 선택해 주세요.';
      eunwolTime.focus({preventScroll:true});
      return;
    }
    render(step + 1, true);
  });
  actions.append(submit);
  setup.append(actions);
  setup.classList.add('consultation-guided-entry');
  const stage = setup.closest('.ai-chat-stage');
  const entryNav = document.createElement('div'); entryNav.className = 'consultation-entry-nav';
  const entryBack = document.createElement('button'); entryBack.type = 'button'; entryBack.setAttribute('aria-label','이전 단계 또는 홈으로');
  entryBack.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true"><path d="m14 5-7 7 7 7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  entryBack.addEventListener('click', () => { if(step) render(step-1,true); else document.getElementById('consultationExit').click(); });
  const entryTitle = document.createElement('span'); entryTitle.textContent = '연우와의 첫 대화';
  const entryCount = document.createElement('span'); entryCount.className = 'entry-nav-count';
  const entryIdentity = document.createElement('div'); entryIdentity.className = 'entry-nav-identity';
  entryIdentity.append(entryTitle,entryCount);
  const pause = document.createElement('button'); pause.type = 'button'; pause.className = 'entry-pause';
  pause.textContent = '나중에 이어하기';
  entryNav.append(entryBack,entryIdentity,pause); stage.append(entryNav);
  const resumeCard = document.getElementById('guidedDraftResume');
  const resumeProgress = resumeCard.querySelector('[data-guided-draft-progress]');
  if (document.documentElement.dataset.homeLayout === 'consultation') {
    document.querySelector('#homeIntroOverlay .home-conversion-bubble').after(resumeCard);
  }
  let selectedTopic = '', reportChoice = 0, reportMode=false;
  const reportCatalog=window.TaekilFeaturedReports;
  const annualReport={title:'2027 신년운세',stories:[]};
  const eunwolReport={title:'은월의 귀인운',stories:eunwolConcerns.map(label=>({label}))};
  const entryReport=topic=>topic==='newyear'?annualReport:topic==='eunwol'?eunwolReport:reportCatalog.forTopic(topic);
  const currentReport=()=>reportMode?entryReport(selectedTopic):null;
  const draftReport=draft=>(draft.reportMode??draft.topic==='love')?entryReport(draft.topic):null;
  let previousQuestion = '';
  const topics = new Map();
  function showTopic(topic) {
    selectedTopic = core.normalizeTopic(topic);
    const card = topics.get(selectedTopic);
    entryTitle.textContent = currentReport()?.title||card?.title||'연우와의 첫 대화';
    const exact=field('Hour').querySelector('option[value="eunwol-exact"]');
    if(isEunwolEntry()&&!exact){
      field('Hour').add(new Option('정확한 시각 입력','eunwol-exact'),field('Hour').querySelector('optgroup'));
    }else if(!isEunwolEntry()&&exact){
      if(exact.selected)field('Hour').value='unknown';
      exact.remove();
    }
    if(!isEunwolEntry())field('Year').querySelectorAll('[data-eunwol-year]').forEach(option=>option.remove());
    if (card || selectedTopic==='newyear' || isEunwolEntry()) {
      setup.dataset.entryTopic = selectedTopic;
    } else {
      delete setup.dataset.entryTopic;
    }
  }

  function entryProfile() {
    return {y:+field('Year').value,m:+field('Month').value,d:+field('Day').value,calType:field('CalType').value,
      isLeap:field('CalType').value==='lunar'&&field('Leap').checked,hourValue:field('Hour').value,gender:field('Gender').value};
  }
  function allowEunwolYear(value){
    const year=Number(value);
    if(!isEunwolEntry()||year<1900||year>=1940||!Number.isInteger(year))return;
    const years=field('Year');
    if(!Array.from(years.options).some(option=>Number(option.value)===year)){
      const option=new Option(year+'년',String(year));
      option.dataset.eunwolYear='';
      years.add(option,years.options[1]);
    }
  }
  function validateDate() {
    const y = +field('Year').value, m = +field('Month').value, d = +field('Day').value;
    if (!y || !m || !d) {
      const years = [...field('Year').options].map(option => Number(option.value)).filter(Boolean);
      const parsed=core.birth(birthInput.value);
      error.textContent=!parsed.complete?'생년월일을 숫자 8자리로 입력해 주세요.':
        !y?`출생 연도는 ${Math.min(...years)}~${Math.max(...years)}년 사이로 입력해 주세요.`:
        !m?'태어난 월은 01부터 12까지 입력해 주세요.':'해당 월에 있는 날짜인지 확인해 주세요.';
      birthInput.setAttribute('aria-invalid','true');
      birthInput.focus({preventScroll:true});
      return false;
    }
    if(isEunwolEntry()){
      try{
        if(!window.TaekilEunwolChart)throw Error('풀이 계산을 불러오지 못했어요. 페이지를 새로고침해 주세요.');
        window.TaekilEunwolChart.checkEntryDate(entryProfile(),reportChoice);
        error.textContent='';
        birthInput.removeAttribute('aria-invalid');
        return true;
      }catch(e){
        error.textContent=e.message;
        birthInput.setAttribute('aria-invalid','true');
        birthInput.focus({preventScroll:true});
        return false;
      }
    }
    const date = resolveBirthDate(`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`, field('CalType').value, field('CalType').value === 'lunar' && field('Leap').checked);
    error.textContent = date ? '' : '달력에 없는 날짜예요. 생일과 달력 종류를 확인해 주세요.';
    birthInput.setAttribute('aria-invalid',String(!date));
    return !!date;
  }
  function updateReview() {
    const selected = id => field(id).selectedOptions[0]?.textContent || '선택 안 함';
    const entries = [
      ['상담할 분', (field('ProfileName').value.trim() || '나') + ' · ' + selected('Relation')],
      ['성별', selected('Gender')],
      ['생일', `${field('Year').value}.${field('Month').value}.${field('Day').value} · ${selected('CalType')}${field('CalType').value === 'lunar' && field('Leap').checked ? ' 윤달' : ''}`],
      ['출생시간', isEunwolEntry()&&field('Hour').value==='eunwol-exact'?eunwolTime.value:selected('Hour')]
    ];
    if(isEunwolEntry())entries.splice(1,1);
    if (currentReport()) {
      const choice=currentReport().stories[reportChoice];
      if(choice)entries.push(['고른 고민',choice.label]);
    } else if (question.value.trim()) entries.push(['첫 질문', question.value.trim()]);
    review.replaceChildren();
    entries.forEach(([label, value]) => {
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = label; dd.textContent = value; review.append(dt, dd);
    });
  }
  function updateHandoff() {
    const signedIn = Boolean(member());
    const report = currentReport();
    signupNote.hidden = signedIn || report;
    draftNote.hidden = signedIn || report;
    submit.textContent = report?'무료 첫 장 읽기':signedIn ? personas.forTopic(selectedTopic).name + ' 상담 시작하기' : '로그인하고 상담 이어가기';
    if (selectedTopic==='newyear' && report) {
      const paid=window.TaekilAnnualReader?.inPaidIntake();
      submit.textContent=paid?'입력한 정보로 작성 준비':'내 한 달 풀이로 이어가기';
      if(step===5)heading.querySelector('p:not(.consultation-entry-progress)').textContent=paid
        ? '입력한 사주를 확인하면 전체 신년운세 작성으로 이어져요.'
        : signedIn?'입력한 사주로 눈여겨볼 한 달을 살펴봐요.':'로그인 후 계정당 한 번, 한 달 풀이가 무료예요.';
      return;
    }
    if (step === 5) {
      heading.querySelector('p:not(.consultation-entry-progress)').textContent = report?'고른 상황과 사주를 바탕으로 리포트 첫 장을 로그인 없이 무료로 읽을 수 있어요.':signedIn
        ? steps[5][1] : '로그인하면 입력한 사주와 질문으로 이어갈 수 있어요.';
    }
  }
  function render(index, focus = false) {
    const report=currentReport();
    if(report&&index===4)index=step===5?3:5;
    step = Math.max(0, Math.min(steps.length - 1, index));
    const consultant = personas.forTopic(selectedTopic).name;
    const position=step===5&&report?5:step+1;
    const total=report?5:steps.length;
    panes.forEach((pane, i) => { pane.hidden = i !== step; });
    progress.textContent = `${position} / ${total} · ${consultant} ${report?'리포트':'상담'} 준비`;
    syncChoices();
    syncCalendar();
    entryCount.textContent = `${position} / ${total}`;
    setup.dataset.entryStep = String(step);
    heading.querySelector('h2').textContent = isEunwolEntry()&&step===0?'어떤 인연이 궁금하세요?':report&&step===5?'입력한 정보가 맞나요?':step === 4 && selectedTopic
      ? '이 질문으로 시작할까요?' : steps[step][0];
    heading.querySelector('p:not(.consultation-entry-progress)').textContent = step === 0 && selectedTopic
      ? consultant + (report?' 리포트에 사용할 사주 정보를 알려주세요.':' 상담에 사용할 사주 정보를 알려주세요.') : steps[step][1];
    syncEunwolTime();
    if (step === 4) renderConcernChoices();
    concernHint.textContent = '예시를 골라 내 상황을 덧붙이거나 직접 작성해 보세요.';
    back.hidden = step === 0;
    next.hidden = step === 5;
    next.disabled = step === 1 && !core.birth(birthInput.value).complete;
    if(step===1)hintLine.textContent=next.disabled?hintText:'생일과 양력·음력 선택을 확인하세요.';
    submit.hidden = step !== 5;
    updateHandoff();
    error.textContent = '';
    count.textContent = `${question.value.length} / 200`;
    if (step === 5) updateReview();
    if (step === 4) question.before(restoreQuestion);
    if (step === 5 && !report) review.after(restoreQuestion);
    syncPreviousQuestion();
    scroll.scrollTop = 0;
    if (focus) {
      document.activeElement?.blur();
      heading.querySelector('h2').focus({preventScroll:true});
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches && scroll.animate) {
        scroll.getAnimations().forEach(animation => animation.cancel());
        scroll.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:240,easing:'ease-out'});
      }
    }
    if (focus) persist();
  }
  saved.addEventListener('change', () => {
    if(isEunwolEntry()&&saved.value){
      const profile=getSajuVault().find(candidate=>candidate.id===saved.value&&candidate.relation==='본인');
      if(!profile){saved.value='';loadAiSavedProfile('');}
      else{allowEunwolYear(profile.y);field('Year').value=String(profile.y);}
      birthFromFields();
      render(0);
      return;
    }
    birthFromFields();
    if (saved.value && validateDate()) render(5, true);
    else render(0);
  });
  // Keep external report/profile handoffs intact; reset only on a new visible entry.
  let visible = false;
  let requestedEntry = null;
  const core = window.TaekilConsultationDraft;
  document.addEventListener('click', event => {
    if (event.target.closest('#homeStartChatBtn,.brand-story-start,[data-directory-chat-start]')) requestedEntry = { topic: '' };
  }, true);
  async function startTopic(button, key, storyQuestion, report=false, fromResult=null) {
    if (!await window.TaekilPrivacy?.requestAge()) return;
    if (fromResult && !button.closest('.view.visible')) return;
    if (storyQuestion && document.getElementById('aiChatPanel').style.display === 'flex') {
      document.getElementById('consultationExit').click();
    }
    requestedEntry = { topic: key, storyQuestion, report, fromResult };
    if (!document.getElementById('view-home').classList.contains('visible')) goTo('home');
    handleHomeChatStart(button);
    if (visible && setup.style.display === 'block') applyRequestedEntry();
  }
  const dateTopics = {'결혼식':'wedding','이사':'move-planning','개업':'opening-plan','계약체결':'contract-prep'};
  window.TaekilGuidedConsultation = {
    fromDates(button,event,candidates,profile){
      const dates = candidates.slice(0,3).map(({day,points,ganji})=>[day,points+'점',ganji].filter(Boolean).join(' '));
      if(!dates.length)return;
      const question = '택일소에서 비교한 '+event+' 후보일이에요. '+dates.join(' / ')+'. 계산 결과를 바탕으로 날짜별 차이와 일정 확정 전에 확인할 점을 알려주세요.';
      return startTopic(button,dateTopics[event]||'',question,false,{profile});
    },
    fromRelationship(button,comparison,profile){
      const question = '두 사람 관계 리포트에서 '+comparison+'로 봤어요. 서로의 말이 다르게 들릴 때 어떤 질문으로 이야기를 시작하면 좋을까요?';
      return startTopic(button,'',question,false,{profile});
    }
  };
  for (const button of document.querySelectorAll('[data-consultation-topic][data-consultation-question]')) {
    const key = core.normalizeTopic(button.dataset.consultationTopic);
    if (!key) continue;
    const consultant = personas.forTopic(key);
    const title = button.querySelector(':is(.directory-character-copy, .directory-card-copy) > strong')?.textContent || consultant.specialty;
    topics.set(key, { title: consultant.name + ' · ' + title, question: button.dataset.consultationQuestion });
    if (!button.hasAttribute('data-story-topic')) button.addEventListener('click', () => startTopic(button, key));
  }
  for (const button of document.querySelectorAll('#homeDirectory [data-consultation-example]')) {
    const key = core.normalizeTopic(button.dataset.consultationExample);
    if (topics.has(key)) button.addEventListener('click', () => {
      if(reportCatalog.forTopic(key))goTo('topic-'+key);
      else startTopic(button, key);
    });
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-open-example-question]');
    if (!button) return;
    suggestedConcerns.add(button.dataset.openExampleQuestion);
    startTopic(button, '', button.dataset.openExampleQuestion);
  });
  for (const button of document.querySelectorAll('[data-story-start]')) {
    const key = core.normalizeTopic(button.dataset.storyStart);
    if (topics.has(key)) button.addEventListener('click', () => startTopic(button, key, button.dataset.storyQuestion,Boolean(reportCatalog.forTopic(key))));
  }
  const suggestedConcerns = new Set(examples.map(([, text]) => text));
  for (const choice of document.querySelectorAll('input[data-story-question]')) {
    suggestedConcerns.add(choice.dataset.storyQuestion);
  }
  for (const [key, topic] of topics) {
    suggestedConcerns.add(topic.question);
    for (const [, text] of personas.forTopic(key).questions || []) suggestedConcerns.add(text);
  }
  let annualInterest='';
  function applyRequestedEntry() {
    if (!requestedEntry) return;
    const { topic, storyQuestion, report, resetStep, fromResult, eunwolProfile, eunwolChoice, eunwolClock, birthday } = requestedEntry;
    requestedEntry = null;
    if(topic==='eunwol'&&report){
      reportMode=true;
      reportChoice=eunwolChoice??0;
      saved.value='';loadAiSavedProfile('');field('ProfileName').value='';
      field('CompareProfile').value='';
      field('CompareProfile2').value='';
      question.value='';previousQuestion='';awaitingAuth=false;
      showTopic(topic);
      if(eunwolProfile){
        allowEunwolYear(eunwolProfile.y);
        for(const [fieldName,value] of Object.entries({
          Year:eunwolProfile.y,Month:eunwolProfile.m,Day:eunwolProfile.d,CalType:eunwolProfile.calType,
          Hour:eunwolProfile.hourValue||'unknown',ProfileName:eunwolProfile.name||''
        }))field(fieldName).value=String(value);
        field('Leap').checked=Boolean(eunwolProfile.isLeap);
      }
      eunwolTime.value=eunwolClock||'';
      birthFromFields();
      render(eunwolProfile?1:0,true);
      return;
    }
    if((topic==='newyear')!==(selectedTopic==='newyear')){
      step=0;saved.value='';loadAiSavedProfile('');birthFromFields();
      previousQuestion='';question.value='';awaitingAuth=false;
    }else if(resetStep){
      step=0;
    }
    annualInterest=topic==='newyear'?birthday?.topic||'':'';
    if(topic==='newyear'&&birthday?.y){
      saved.value='';loadAiSavedProfile('');
      allowEunwolYear(birthday.y);
      field('Year').value=String(Number(birthday.y));
      field('Month').value=String(Number(birthday.m));
      field('Day').value=String(Number(birthday.d));
      field('CalType').value=birthday.calType;
      field('Leap').checked=birthday.isLeap;
      if(birthday.hourValue)field('Hour').value=birthday.hourValue;
      if(birthday.gender)field('Gender').value=birthday.gender;
      if(birthday.name)field('ProfileName').value=birthday.name;
      birthFromFields();
    }
    reportMode=Boolean(report);
    if(reportMode)reportChoice=Math.max(0,[...document.querySelectorAll('input[name="story-choice-'+topic+'"]')].findIndex(option=>option.dataset.storyQuestion===storyQuestion));
    const questionText = storyQuestion || topics.get(topic)?.question || '';
    const changedAdvisor = personas.forTopic(topic).id !== personas.forTopic(selectedTopic).id;
    if (fromResult) {
      if(question.value.trim() && question.value!==questionText && !suggestedConcerns.has(question.value)){
        previousQuestion=question.value.trim();
      }
      question.value=questionText;
      awaitingAuth=false;
      step=0;
      saved.value='';
      loadAiSavedProfile('');
      field('CompareProfile').value='';
      field('CompareProfile2').value='';
      const profile=fromResult.profile;
      const birth=profile && core.birth(profile.date);
      if(birth?.complete){
        field('Year').value=birth.y;
        field('Month').value=birth.m;
        field('Day').value=birth.d;
        field('CalType').value=profile.calType;
        field('Leap').checked=profile.isLeap===true;
      }
      birthFromFields();
      if(birth?.complete && validateDate())step=5;
    } else if (changedAdvisor) {
      const outgoing = question.value.trim();
      if (outgoing && outgoing !== questionText && (!previousQuestion || !suggestedConcerns.has(outgoing))) {
        previousQuestion = outgoing;
      }
      question.value = questionText;
    } else if (!question.value.trim() || (storyQuestion && suggestedConcerns.has(question.value))) {
      question.value = questionText;
    }
    showTopic(topic);
    render(step);
    persist();
  }
  new MutationObserver(() => {
    const nextVisible = setup.style.display === 'block';
    if (nextVisible && !visible) {
      const draft = read();
      if (!restore(draft)) {
        question.value = '';
        previousQuestion = '';
        reportMode=false;
        showTopic('');
        render(0);
      }
      if (requestedEntry) applyRequestedEntry();
      else if (draft?.paused) persist();
    }
    visible = nextVisible;
    refreshResumeCard();
  }).observe(setup, {attributes:true, attributeFilter:['style']});
  const key = 'taekilso_consultation_entry_v1';
  let resumeTimer = 0;
  let focusResume = false;
  let awaitingAuth = false;
  let lastOwner = owner();
  const authOverlay = document.getElementById('authOverlay');
  new MutationObserver(() => {
    if (!awaitingAuth || member() || authOverlay.style.display !== 'none') return;
    awaitingAuth = false;
    try{localStorage.removeItem('taekilso_pending_chat_start');}catch{}
    if(window.TaekilSeohwaReport?.shouldResume())window.TaekilSeohwaReport.restoreGuestCheckout();
    persist();
  }).observe(authOverlay, {attributes:true,attributeFilter:['style']});
  function member() {
    return typeof firebaseAuthUser !== 'undefined' && firebaseAuthUser && !firebaseAuthUser.isAnonymous ? firebaseAuthUser : null;
  }
  function owner() { return member()?.uid || ''; }
  function persist(paused = false) {
    const values = {};
    core.fields.forEach(id => { values[id] = field(id).value; });
    try {
      const selections = Object.fromEntries(['SavedProfile','CompareProfile','CompareProfile2'].map(id => [id, owner() ? field(id).value : '']));
      sessionStorage.setItem(key, JSON.stringify({version:1,at:Date.now(),owner:owner(),awaitingAuth,paused,step,values,selections,leap:field('Leap').checked,question:question.value,previousQuestion,birthText:birthInput.value,topic:selectedTopic,reportMode,reportChoice,...(isEunwolEntry()?{eunwolTime:eunwolTime.value}:{})}));
      return true;
    } catch (_) { return false; }
  }
  function read() {
    try {
      const draft = core.read(sessionStorage.getItem(key), Date.now(), owner());
      if (!draft && (typeof firebaseAuthReady === 'undefined' || firebaseAuthReady)) sessionStorage.removeItem(key);
      return draft;
    } catch (_) { return null; }
  }
  window.TaekilGuidedAnnual={
    start(options={}){
      requestedEntry={topic:'newyear',report:true,resetStep:Boolean(options?.resetStep),birthday:options?.birthday};
      if(document.getElementById('aiChatPanel').style.display==='flex')document.getElementById('consultationExit').click();
      goTo('home',undefined,{skipHistory:true});
      showAiChatSetupStep({deferAgeConfirmation:true});
      if(visible&&setup.style.display==='block')applyRequestedEntry();
    }
  };

  window.TaekilGuidedEunwol={
    start(options={}){
      if(document.getElementById('aiChatPanel').style.display==='flex')leaveReportStage();
      requestedEntry={topic:'eunwol',report:true,...options};
      goTo('home',undefined,{skipHistory:true});
      showAiChatSetupStep({deferAgeConfirmation:true});
      if(visible&&setup.style.display==='block')applyRequestedEntry();
    }
  };

  function refreshResumeCard() {
    clearTimeout(resumeTimer);
    const draft = firebaseReady && !firebaseAuthReady ? null : read();
    const available = draft?.paused && setup.style.display !== 'block';
    resumeCard.hidden = !available;
    const report=available&&draftReport(draft);
    resumeProgress.textContent = available
      ? [personas.forTopic(draft.topic).name + (report?' 리포트':' 상담'),
        (report?Math.min(5,draft.step+1):draft.step+1) + ' / ' + (report?5:steps.length) + '단계'].join(' · ')
      : '';
    if (!available) return;
    resumeTimer = setTimeout(refreshResumeCard, Math.max(1, draft.at + core.ttl - Date.now() + 1));
    if (focusResume) {
      focusResume = false;
      requestAnimationFrame(() => {
        if (!resumeCard.getClientRects().length) return;
        resumeCard.focus({preventScroll:true});
        resumeCard.scrollIntoView({block:'nearest',behavior:'instant'});
      });
    }
  }
  let reportNavigating=false;
  function leaveReportStage(){
    reportNavigating=true;
    try{document.getElementById('consultationExit').click();}
    finally{reportNavigating=false;}
  }
  document.getElementById('consultationExit').addEventListener('click',()=>{
    if(!reportNavigating&&selectedTopic==='newyear'&&document.getElementById('view-home').classList.contains('visible')){
      window.TaekilAnnualReader?.cancelCouponEntry();
      goTo('home');
    }
    if(!reportNavigating&&isEunwolEntry()&&document.getElementById('view-home').classList.contains('visible'))goTo('eunwol');
  });
  window.addEventListener('popstate',()=>{
    if(isEunwolEntry()&&setup.style.display==='block'&&routeAtLocation()!=='eunwol')leaveReportStage();
    if(selectedTopic==='newyear'&&setup.style.display==='block'&&!['newyear','newyear-personal'].includes(routeAtLocation())){
      window.TaekilAnnualReader?.cancelCouponEntry();
      leaveReportStage();
    }
  });
  pause.addEventListener('click', () => {
    if (!persist(true)) {
      error.textContent = '이 탭에 입력을 보관할 수 없어요. 브라우저 저장 공간 설정을 확인해 주세요.';
      error.scrollIntoView({block:'nearest',behavior:'instant'});
      return;
    }
    focusResume = true;
    if(isEunwolEntry()){
      leaveReportStage();
      goTo('home');
    }else document.getElementById('consultationExit').click();
    refreshResumeCard();
  });
  resumeCard.addEventListener('click', () => {
    const draft = read();
    if (!draft?.paused) {
      refreshResumeCard();
      return;
    }
    requestedEntry = null;
    showAiChatSetupStep();
  });
  function restore(draft = read()) {
    if (!draft) return false;
    fillAiChatDateSelects();
    ['SavedProfile','CompareProfile','CompareProfile2'].forEach(id => { field(id).value = draft.selections[id]; });
    reportMode=Boolean(draftReport(draft));
    showTopic(draft.topic);
    allowEunwolYear(draft.values.Year);
    core.fields.forEach(id => { field(id).value = draft.values[id]; });
    eunwolTime.value=draft.eunwolTime||'';
    field('Leap').checked = draft.leap; question.value = draft.question; previousQuestion = draft.previousQuestion;
    reportChoice=draft.reportChoice??draft.seohwaChoice??0;
    birthFromFields(); if (draft.birthText) birthInput.value = draft.birthText;
    awaitingAuth = draft.awaitingAuth;
    render(reportMode&&draft.step===4?5:draft.step);
    return true;
  }
  setup.addEventListener('input', () => {
    count.textContent = `${question.value.length} / 200`;
    syncConcernChoices();
    syncPreviousQuestion();
    persist();
  });
  setup.addEventListener('change', () => persist());
  function authForHandoff(purpose='chat',product='') {
      awaitingAuth = true;
      if (!persist()) { error.textContent = '입력을 보관하지 못했어요. 브라우저의 저장 공간 설정을 확인해 주세요.'; return false; }
      try { localStorage.setItem('taekilso_pending_chat_start', '1'); } catch {}
      openAuthModal(purpose,product);
      return true;
  }
  async function startConversation() {
    if (!member()) { authForHandoff(); return; }
    const actor = member();
    submit.disabled = pause.disabled = true;
    try {
      if (typeof checkMemberAccess === 'function' && !await checkMemberAccess(actor, {strict:true})) return;
      if (member()?.uid !== actor.uid) return;
      // Manual handoff prepares a draft question; never charge or call Claude on navigation.
      await startAiChat({source:'free-report', consultantId:personas.forTopic(selectedTopic).id});
      if (document.getElementById('aiChatPanel').style.display !== 'flex') return;
      const input = document.getElementById('aiChatInput');
      input.value = question.value.trim(); input.dispatchEvent(new Event('input', {bubbles:true}));
      window.__pendingCategoryQuestion = '';
      sessionStorage.removeItem(key); awaitingAuth = false; previousQuestion = '';
    } catch (_) {
      error.textContent = '상담 연결을 확인하지 못했어요. 입력 내용은 유지됩니다. 잠시 후 다시 시도해 주세요.';
    } finally { submit.disabled = pause.disabled = false; }
  }
  async function submitEntry(resumeCheckout=false) {
    if (!validateDate()) { render(1, true); validateDate(); return; }
    if(isEunwolEntry()){
      const profile={...entryProfile(),name:field('ProfileName').value.trim()};
      let prepared;
      try{
        prepared=window.TaekilEunwolChart.prepareEntry(profile,reportChoice,eunwolTime.value);
      }catch(e){
        render(2,true);
        error.textContent=e.message||'출생 시각을 확인해 주세요.';
        return;
      }
      try{sessionStorage.removeItem(key);}catch{}
      leaveReportStage();
      window.TaekilEunwolAccess.openPreview(prepared,profile,eunwolTime.value);
      return;
    }
    if(currentReport()&&(selectedTopic==='newyear'||window.TaekilSeohwaReport)){
      const profile=entryProfile();
      if(selectedTopic==='newyear'){
        try{
          profile.name=field('ProfileName').value.trim()||'나';
          window.TaekilAnnualReader.checkBirth(profile);
          try{sessionStorage.removeItem(key);}catch{}
          leaveReportStage();
          window.TaekilAnnualReader.open(profile,annualInterest);
          annualInterest='';
        }catch(e){error.textContent=e.message||'신년운세를 열지 못했어요.';}
        return;
      }
      try{window.TaekilSeohwaReport.openPreview({profile,topic:selectedTopic,choice:reportChoice,
        auth:authForHandoff,resumeCheckout});}
      catch(e){error.textContent=e.message||'리포트를 열지 못했어요. 잠시 뒤 다시 시도해 주세요.';}
      return;
    }
    await startConversation();
  }
  submit.addEventListener('click',event=>{
    event.preventDefault();event.stopImmediatePropagation();
    void submitEntry();
  },true);
  window.resumeGuidedConsultation = () => {
    const draft = read();
    if (!draft?.awaitingAuth || !member()) return false;
    goTo('home'); showAiChatSetupStep(); restore();
    awaitingAuth = false; render(5); persist();
    closeAuthModal();
    try { localStorage.removeItem('taekilso_pending_chat_start'); } catch {}
    const resume=currentReport()&&window.TaekilSeohwaReport?.shouldResume();
    if(resume)void submitEntry(resume);
    return true;
  };
  window.addEventListener('taekilso:authChanged', () => {
    const changed = lastOwner !== owner(); lastOwner = owner();
    if (!window.resumeGuidedConsultation()) {
      read();
      if (changed) {
        const activeReport=(selectedTopic==='newyear'||isEunwolEntry())&&setup.style.display==='block'?selectedTopic:'';
        eunwolTime.value='';
        question.value = ''; previousQuestion = ''; birthInput.value = ''; awaitingAuth = false;
        reportMode=Boolean(activeReport);
        showTopic(activeReport);
        if(activeReport){
          refreshAiProfileSelectors();
          saved.value='';loadAiSavedProfile('');birthFromFields();
          render(0);
        }
        syncPreviousQuestion();
      }
      updateHandoff();
    }
    syncChoices();
    refreshResumeCard();
  });
  window.addEventListener('pageshow', refreshResumeCard);
  window.addEventListener('focus', refreshResumeCard);
  render(0);
  refreshResumeCard();
  firebaseAuthSettled.then(() => {
    window.resumeGuidedConsultation();
    refreshResumeCard();
  });
})();
