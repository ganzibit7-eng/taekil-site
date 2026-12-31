/* Seasonal product and server-owned report. Existing checkout and quotas are reused. */
(() => {
  'use strict';
  const view=document.getElementById('view-newyear');
  if(!view)return;
  const status=view.querySelector('[data-year-status]'),content=view.querySelector('[data-year-content]');
  const account=view.querySelector('.newyear-account'),refresh=view.querySelector('[data-year-refresh]');
  const trialEntry=view.querySelector('[data-year-trial-entry]');
  const purchaseEntry=view.querySelector('[data-year-purchase-entry]');
  const offerLabel=purchaseEntry?.textContent;
  let revealPurchaseWhenReady=false,readingPublicExample=false;
  let trialOpen=false,purchaseVersion=null;
  let active=false,timer=0,version=0,pendingChat=false,pendingQuestion='',profiles=[],progressClock=0,progressStarted=0,progressView=null,completionTimer=0,draft=null,draftOwner=null,paymentPolls=0;
  let loadingVersion=null,generatingVersion=null;
  let lastStatusAt=0,shownReportKey=null;
  const price=9900, productName='2027 신년운세 리포트', pendingKey='taekilso_newyear_report_pending_v1';
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
  const button=(text,action,primary=false)=>{const b=el('button',text,'btn'+(primary?' btn-primary':''));b.type='button';b.addEventListener('click',action);return b;};
  const loggedIn=()=>!!((typeof getKakaoUser==='function'&&getKakaoUser())||(typeof firebaseAuthUser!=='undefined'&&firebaseAuthUser&&!firebaseAuthUser.isAnonymous));
  const owner=()=>typeof getCurrentUserKey==='function'?getCurrentUserKey():null;
  const trialTopics=['직업·사업','수입·자산','연애·결혼','가족·건강관리'];
  const landingUrl=new URL(location.href);
  const instagramCampaign=['/','/consultation/newyear/'].includes(landingUrl.pathname)&&
    landingUrl.searchParams.get('utm_campaign')?.trim()==='instagram_newyear_2027';
  if(instagramCampaign&&['','#newyear','#newyear-example'].includes(landingUrl.hash)&&
    !['code','error','annualOrder'].some(key=>landingUrl.searchParams.has(key))){
    landingUrl.hash='newyear-trial';
    history.replaceState(history.state,'',landingUrl);
  }
  const instagramEvent=field=>{if(instagramCampaign||instagramAdEntry)window.TaekilCampaign?.instagramAnnual?.(field);};
  async function request(operation,profile,extra={},action='newyear-report'){
    const accountToken=window.accountStore.snapshot();
    const actor=owner(),headers=await getAiRequestHeaders();
    if(actor!==owner()||!window.accountStore.current(accountToken))throw new Error('계정이 변경되었어요. 이용권을 다시 확인해 주세요.');
    const response=await fetch(AI_CHAT_URL,{method:'POST',headers,signal:AbortSignal.timeout(operation==='coupon-open'?40000:170000),body:JSON.stringify({action,operation,profile,...extra})});
    const data=await response.json();
    if(actor!==owner()||!window.accountStore.current(accountToken))throw new Error('계정이 변경되었어요. 이용권을 다시 확인해 주세요.');
    if(!response.ok){const error=new Error(data.message||'신년운세를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');error.code=data.error;throw error;}
    return data;
  }
  const dock=el('div',null,'annual-purchase-dock');
  const dockLabel='전체 리포트 열기 · '+price.toLocaleString('ko-KR')+'원';
  const dockButton=button(dockLabel,openPurchaseEntry,true);
  dockButton.dataset.previewPrice=price;
  dockButton.dataset.couponLabel='전체 열기 · {off} 할인 → {price}';
  dockButton.dataset.yearOpenOffer='';
  dock.append(dockButton);
  dock.hidden=true;view.append(dock);
  const reader=view.querySelector('.newyear-shell');
  const entryHeader=view.querySelector('.newyear-heading');
  const topBar=document.querySelector('.topbar');
  const mobileReader=window.matchMedia('(max-width: 600px)');
  let dockTarget=null,dockEligible=false,dockRaf=0;
  function scrollReaderToTop(){
    reader.scrollTop=0;
    window.scrollTo({top:0,left:0,behavior:'instant'});
  }
  function updateDockVisibility(){
    if(!dockEligible){dock.hidden=true;return;}
    const trialResult=trialOpen&&content.querySelector('.annual-trial-reading');
    const topEdge=Math.max(0,topBar?.getBoundingClientRect().bottom||0);
    const scrolled=view.classList.contains('annual-dock-layout')?reader.scrollTop:window.scrollY;
    const pastHeader=scrolled>=220&&(!entryHeader||entryHeader.getBoundingClientRect().bottom<=Math.max(topEdge,84));
    const viewport=window.visualViewport;
    const bottomEdge=viewport?viewport.offsetTop+viewport.height:window.innerHeight;
    // The sample pages can fill a whole screen before the checkout button.
    // Keep the shortcut until the actual action clears the bottom safe area.
    let bounds=dockTarget?.querySelector('.newyear-purchase-action')?.getBoundingClientRect();
    if(!bounds?.height)bounds=dockTarget?.querySelector('.checkout-connection button')?.getBoundingClientRect();
    if(!bounds?.height)bounds=dockTarget?.querySelector('.report-access-coupon')?.getBoundingClientRect();
    // The in-flow dock itself occupies 60px. Don't leave it covering an
    // action which fits once that row collapses on a short phone.
    const inset=dock.nodeType===1?Math.max(0,parseFloat(getComputedStyle(dock).paddingBottom)-7)||0:0;
    const paymentInReach=bounds&&bounds.height>0&&bounds.bottom<=bottomEdge-inset-4&&bounds.top>=topEdge;
    dock.hidden=Boolean(paymentInReach)||(!readingPublicExample&&!trialResult&&!pastHeader);
  }
  function syncReaderLayout(){
    const useDockLayout=active&&mobileReader.matches&&!view.classList.contains('annual-intake')&&
      (dockEligible||!!content.querySelector('.annual-trial-reading'));
    view.classList.toggle('annual-dock-layout',useDockLayout);
    if(useDockLayout){
      const topEdge=Math.max(0,topBar?.getBoundingClientRect().bottom||0);
      const viewportHeight=window.visualViewport?.height||window.innerHeight;
      view.style.setProperty('--annual-reader-top',topEdge+'px');
      view.style.setProperty('--annual-reader-height',Math.max(0,viewportHeight-topEdge)+'px');
    }
  }
  function scheduleDockUpdate(){
    if(dockRaf)return;
    dockRaf=requestAnimationFrame(()=>{dockRaf=0;updateDockVisibility();});
  }
  const dockObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.target===dockTarget)updateDockVisibility();
  },{rootMargin:'-72px 0px -120px'}):null;
  function annualOfferLabel(topic) {
    return ({
      '직업·사업':'내 일의 전환점 보기',
      '수입·자산':'내 열두 달 재물 흐름 보기',
      '연애·결혼':'내 인연이 깊어지는 시기 보기',
      '가족·건강관리':'내 한 해의 생활 리듬 보기'
    })[topic]||'내 열두 달 전체 보기';
  }
  function syncDock(){
    const trialResult=trialOpen&&!!content.querySelector('.annual-trial-reading');
    const target=content.querySelector('[data-annual-purchase-target]')||
      (trialResult?content.querySelector('.annual-trial-offer:not([hidden])'):null);
    const topic=trialResult?content.querySelector('.annual-trial-reading')?.dataset.offerTopic:'';
    const label=trialResult?annualOfferLabel(topic):'전체 리포트 열기';
    if(dockButton.dataset.annualLabel!==label){
      dockButton.dataset.annualLabel=label;
      dockButton.dataset.trial=String(!!trialResult);
      dockButton.textContent=trialResult?label+' · '+price.toLocaleString('ko-KR')+'원':dockLabel;
      dockButton.dataset.couponLabel=trialResult?label+' · 쿠폰가 {price}':'전체 열기 · {off} 할인 → {price}';
      window.TaekilReportCoupons?.previewPrice(dockButton,price,dockButton.dataset.couponLabel);
    }
    const guestEntrance=!trialOpen&&!loggedIn()&&!content.firstElementChild&&
      !view.matches('.has-report,.is-generating')&&!new URLSearchParams(location.search).has('annualOrder');
    const compactLanding=view.classList.contains('annual-trial-route');
    dockEligible=active&&!compactLanding&&!view.matches('.annual-intake,.annual-personal-checkout')&&(!!target||guestEntrance);
    view.classList.toggle('has-purchase-dock',dockEligible);
    syncReaderLayout();
    if(dockTarget!==target){
      dockObserver?.disconnect();dockTarget=target;
      if(target){dockObserver?.observe(target);dockButton.setAttribute('aria-controls',target.id);}
      else dockButton.removeAttribute('aria-controls');
    }
    updateDockVisibility();
  }
  // Re-evaluate when availability resolves without a scroll or when the button moves.
  new MutationObserver(scheduleDockUpdate).observe(document.documentElement,{
    attributes:true,attributeFilter:['data-checkout-open','data-checkout-paused','data-checkout-unknown']
  });
  new MutationObserver(syncDock).observe(content,{childList:true,subtree:true,attributes:true,attributeFilter:['data-annual-purchase-target','hidden']});
  reader.addEventListener('scroll',scheduleDockUpdate,{passive:true});
  window.addEventListener('scroll',()=>{if(active&&dockEligible)scheduleDockUpdate();},{passive:true});
  window.addEventListener('resize',syncDock,{passive:true});
  window.visualViewport?.addEventListener('resize',syncDock,{passive:true});
  if(topBar&&typeof ResizeObserver==='function')new ResizeObserver(syncDock).observe(topBar);

  const loginReturnKey='taekilso_annual_checkout_login';
  const payLoginKey='taekilso_annual_pay_login_v1';
  const trialLoginKey='taekilso_annual_trial_login';
  const libraryLoginKey='taekilso_annual_library_login_v1';
  const loginKeys=[loginReturnKey,payLoginKey,trialLoginKey,libraryLoginKey];
  const entryReading=view.querySelector('[data-annual-entry-reading]');
  const entryNext=entryReading.querySelector('[data-entry-next]');
  const entryKey='taekilso_annual_birth_entry_v1';
  let enteredProfile=null,enteredBy=null,enteredMode=null;
  let instagramTopic='';
  let instagramAdEntry=false;
  let continueInstagramTrial=false;
  const trialFocus={
    '직업·사업':'일에서 먼저 움직일지, 조건을 더 살필지',
    '수입·자산':'수입을 늘릴지, 새는 돈부터 줄일지',
    '연애·결혼':'마음을 먼저 전할지, 한 걸음 기다릴지',
    '가족·건강관리':'가족과의 약속과 내 휴식을 어떻게 조율할지'
  };
  function intakeMode(on){
    view.classList.toggle('annual-intake',on);syncDock();
  }
  function startAnnualEntry(resetStep=false,birthday=null){
    instagramTopic='';
    instagramAdEntry=false;
    window.TaekilGuidedAnnual?.start({resetStep,birthday});
  }
  function formatEntryBirth(profile){
    const cal=profile.calType==='lunar'?(profile.isLeap?'음력 윤달':'음력'):'양력';
    const hour=window.TaekilBirthTime?.label?window.TaekilBirthTime.label(profile.hourValue):(profile.hourValue&&profile.hourValue!=='unknown'?profile.hourValue:'출생시간 미상');
    return `${cal} ${profile.y}년 ${profile.m}월 ${profile.d}일 · ${hour}`;
  }
  function followUp(topic,star){
    // Use the same annual stem as the short reading. Never infer a trial month.
    const focus={
      // Topic-specific prompts stay within the selected chapter.
      '수입·자산':{
        상관:'한 달을 골라, 성과를 보여주고 보상을 제안할 때 무엇을 먼저 챙길지 짚어봐요.',
        식신:'다시 들어온 부탁이라면, 시간과 비용 중 어디서 내 몫을 지킬지 살펴봐요.',
        비견:'혼자 정할 비용과 함께 나눌 비용을 한 달의 흐름에 맞춰 살펴봐요.',
        겁재:'일을 함께 맡기 전에 내 몫을 어떻게 정할지 한 달의 흐름에서 짚어봐요.',
        편인:'처음부터 큰돈을 쓰기 전, 무엇부터 작게 시험할지 한 달의 흐름으로 살펴봐요.',
        정재:'정해진 수입 안에서 고정비와 새 지출 중 무엇부터 살필지 짚어봐요.',
        편재:'새 일을 맡을 때 들어올 돈과 먼저 나갈 비용을 나란히 짚어봐요.'
      },
      '직업·사업':{
        상관:'새 제안을 꺼내기 전, 내 방식의 장점을 어떻게 보여줄지 짚어봐요.',
        식신:'익숙해진 일을 더 키울지, 지금 맡은 일부터 마무리할지 살펴봐요.',
        정관:'역할이 커질 때 먼저 확인해야 할 책임과 조건을 짚어봐요.',
        편관:'일이 몰릴 때 직접 맡을 일과 미룰 일을 나눠봐요.'
      },
      '연애·결혼':{
        상관:'서운함을 먼저 말할지, 상대에게 바라는 한 가지를 부탁할지 살펴봐요.',
        식신:'가벼운 안부와 구체적인 약속 중 어떤 말이 더 자연스러울지 짚어봐요.',
        비견:'내 속도를 지키면서 상대에게 어디까지 맞춰줄지 살펴봐요.'
      },
      '가족·건강관리':{
        식신:'일정이 바빠져도 지켜야 할 생활 습관을 한 달의 흐름에서 짚어봐요.',
        상관:'가족에게 어떤 일을 맡겨야 내 시간이 생길지 살펴봐요.',
        편인:'잠들기 전까지 마음에 걸리는 일 중 무엇부터 덜어낼지 짚어봐요.'
      }
    };
    return focus[topic]?.[star]||'열두 달 중 한 달을 골라 '+trialFocus[topic]+' 짚어드려요.';
  }
  function syncEntryGuide(){
    let birthEl=entryReading.querySelector('.annual-entry-profile');
    let guideEl=entryReading.querySelector('.annual-entry-next-note');
    if(!enteredProfile){
      birthEl?.remove();guideEl?.remove();return;
    }
    if(!birthEl){
      birthEl=el('p',null,'annual-entry-profile');
      entryReading.querySelector('h2').after(birthEl);
    }
    birthEl.textContent=formatEntryBirth(enteredProfile);
    if(!guideEl){
      guideEl=el('p',null,'annual-entry-next-note');
      entryNext.before(guideEl);
    }
    const choosing=!loggedIn()&&!!entryReading.querySelector('.annual-quick-themes');
    guideEl.hidden=entryNext.hidden=choosing;
    if(choosing)return;
    if(instagramTopic){
      guideEl.replaceChildren(
        el('span',followUp(instagramTopic,entryReading.dataset.annualStar)),
        el('small',loggedIn()?'한 달 풀이는 계정당 1회 무료예요.':'첫 로그인 시 가입 · 계정당 1회 무료 · 결제 없음')
      );
      if(!loggedIn()&&(instagramCampaign||instagramAdEntry)){
        const benefit=el('small',null,'annual-signup-benefit');
        benefit.append(el('strong','첫 가입 혜택'),' 리포트 2,000원 할인');
        benefit.append(el('span','가입 후 대상 계정에 한 번 지급돼요.'));
        guideEl.append(benefit);
      }
      entryNext.textContent=loggedIn()?'내 한 달 무료 풀이 이어 읽기':'로그인하고 내 한 달 무료로 보기';
    }else if(loggedIn()){
      guideEl.textContent='계정당 1회 무료 체험이에요. 아래에서 보고 싶은 주제를 고르면 방금 입력한 생년월일로 한 달 풀이가 바로 이어져요.';
      entryNext.textContent='아래에서 주제 고르기';
    }else{
      guideEl.textContent='계정당 1회 무료 체험이에요. 간편 로그인과 연령 확인을 마치면 방금 입력한 생년월일로 내 사주 한 달 무료 풀이가 바로 이어져요.';
      entryNext.textContent='로그인하고 한 달 무료 풀이 받기';
    }
  }
  function clearEntry(){
    resetInstagramEntry();
    enteredProfile=null;enteredBy=null;enteredMode=null;entryReading.hidden=true;
    instagramTopic='';
    instagramAdEntry=false;
    continueInstagramTrial=false;
    view.classList.remove('has-entry-reading','annual-personal-checkout');
    entryReading.querySelector('h2').textContent='';entryReading.querySelector('p[data-entry-reading-copy]').textContent='';
    entryReading.querySelector('.annual-quick-themes')?.remove();
    entryReading.querySelector('.annual-entry-profile')?.remove();
    entryReading.querySelector('.annual-entry-next-note')?.remove();
    try{sessionStorage.removeItem(entryKey);}catch{}
  }
  function rememberEntry(loginKey=null){
    if(!enteredProfile)return;
    try{sessionStorage.setItem(entryKey,JSON.stringify({profile:enteredProfile,by:enteredBy,mode:enteredMode,loginKey,instagramTopic,instagramAdEntry,at:Date.now()}));}catch{}
  }
  function restoreEntry(loginKey=null,guest=false){
    try{
      const saved=JSON.parse(sessionStorage.getItem(entryKey)||'null');
      if(!saved)return;
      if(!Number.isFinite(saved.at)||Date.now()-saved.at>=900000||Date.now()<saved.at){clearEntry();return;}
      const memberEntry=saved.by&&saved.by===owner()&&loggedIn();
      const signedInFromEntry=loginKey&&loginKey===saved.loginKey&&!saved.by&&loggedIn();
      const guestEntry=guest&&!saved.by&&!loggedIn();
      if(memberEntry||signedInFromEntry||guestEntry){
        const birth=checkedBirth(saved.profile);
        enteredProfile=saved.profile;
        enteredBy=guestEntry?null:owner();
        enteredMode=saved.mode;
        instagramTopic=saved.mode==='trial'&&trialTopics.includes(saved.instagramTopic)?saved.instagramTopic:'';
        instagramAdEntry=!!instagramTopic&&saved.instagramAdEntry===true;
        if(signedInFromEntry)rememberEntry();
        if(loginKey)paintEntryReading(birth);
        return birth;
      }
    }catch{}
  }
  function checkedBirth(profile){
    const p=profile;
    if(!p||!p.y||!p.m||!p.d||p.y<1900||p.y>new Date().getFullYear())throw Error('생년월일을 연도부터 여덟 자리로 입력해 주세요.');
    const birth=resolveBirthDate(`${p.y}-${String(p.m).padStart(2,'0')}-${String(p.d).padStart(2,'0')}`,p.calType||'solar',!!p.isLeap);
    if(!birth||Number.isNaN(birth.getTime()))throw Error('달력 기준과 생년월일을 다시 확인해 주세요.');
    if(p.calType==='lunar'){
      try{
        const signed=p.isLeap?-Number(p.m):Number(p.m);
        const back=Lunar.fromYmd(Number(p.y),signed,Number(p.d)).getSolar().getLunar();
        if(back.getYear()!==Number(p.y)||back.getMonth()!==signed||back.getDay()!==Number(p.d))throw Error();
      }catch{throw Error('음력 날짜와 윤달 여부를 확인해 주세요.');}
    }else if(birth.getFullYear()!==Number(p.y)||birth.getMonth()+1!==Number(p.m)||birth.getDate()!==Number(p.d)){
      throw Error('존재하지 않는 날짜예요. 생년월일을 다시 확인해 주세요.');
    }
    return birth;
  }
  // A date without a birth time can span a change of solar term. Match the
  // server's KST civil day and UTC+8 lunar engine, and only use a common month.
  function previewNatalRelation(birth,stem){
    if(typeof Solar==='undefined'||typeof LunarUtil==='undefined')return null;
    const y=birth.getFullYear(),m=birth.getMonth(),d=birth.getDate();
    const previous=new Date(Date.UTC(y,m,d-1));
    try{
      const first=Solar.fromYmdHms(previous.getUTCFullYear(),previous.getUTCMonth()+1,previous.getUTCDate(),23,0,0).getLunar().getMonthInGanZhiExact();
      const last=Solar.fromYmdHms(y,m+1,d,22,59,59).getLunar().getMonthInGanZhiExact();
      if(first!==last)return null;
      return LunarUtil.SHI_SHEN[stem+first[0]]||null;
    }catch{return null;}
  }

  function previewByTopic(topic,natal,annual,day){
    // Birth-month tendencies and 2027 choices are separate from the trial's
    // server-selected month. Do not imply a month, rank, event or outcome here.
    const topics={
      '수입·자산':{
        title:'재물운',next:'내가 번 돈이 손에 남으려면, 어느 달을 눈여겨봐야 할까요?',
        questions:{
          상관:'내가 한 일에 제값을 받으려면, 어느 달을 눈여겨봐야 할까요?',
          식신:'익숙한 일을 새 수입으로 잇고 싶다면, 어느 달을 살펴볼까요?',
          편재:'새 일에 돈을 쓰기 전, 어느 달의 흐름부터 볼까요?',
          겁재:'다른 사람과 돈을 나눌 때, 어느 달을 더 살펴봐야 할까요?'
        },
        habits:{
          比肩:'돈 문제에선 내가 직접 값을 정할 수 있어야 마음이 편해요.',
          劫财:'함께 돈을 쓸 때 내 몫보다 더 부담하고도 말을 못 꺼내기 쉬워요.',
          食神:'한 번 해 본 일을 더 잘해서 다시 돈을 받는 데 강점이 있어요.',
          伤官:'다른 사람이 불편해하던 걸 손봐 줄 때 내 실력이 돈이 돼요.',
          正财:'한꺼번에 큰돈을 받는 일보다 정해진 날에 돈이 들어와야 계획을 잘 세워요.',
          偏财:'돈이 될 만한 일은 빨리 알아봐요. 여러 건에 조금씩 손대다 비용도 같이 커지기 쉬워요.',
          正官:'돈이 새기 쉬운 순간은 서로 생각한 일의 범위가 다를 때예요.',
          七杀:'급한 부탁을 받으면 내 시간에 값을 매기는 일부터 뒤로 미루기 쉬워요.',
          正印:'배워 둔 걸 누군가에게 설명해 주거나 대신 해 줄 때 수입의 실마리가 보여요.',
          偏印:'다들 그냥 지나치는 불편에서 돈이 될 만한 아이디어를 잘 찾아요.'
        },
        choices:{
          상관:'2027년엔 직접 고치기 전과 후를 보여주세요. “이렇게 바꾸면 매번 한 시간이 줄어요”라고 할 수 있는 일이 제값을 받기 좋아요.',
          식신:'올해는 두 번째 부탁에 주목하세요. 한 번 만들어 둔 걸 다시 쓸 수 있다면 같은 돈을 받아도 손에 더 남아요.',
          겁재:'올해 같이 벌자는 제안이 오면 비용을 누가 먼저 낼지부터 정하세요. 수익을 반씩 나눠도 준비 비용을 혼자 내면 계산이 달라져요.',
          비견:'올해는 상대가 부르는 값에 바로 맞추지 마세요. 그 금액에 어디까지 해 줄 수 있는지 먼저 말해 두세요.',
          정인:'올해는 새 수업을 결제하기 전에 이미 배운 걸로 작은 일 하나를 맡아보세요. 무엇을 더 배워야 할지도 그때 보여요.',
          편인:'올해는 아이디어에 돈부터 쓰지 마세요. 견본 하나를 보여주고 실제로 얼마를 내고 쓸지 물어보세요.',
          정관:'올해는 돈을 받기로 한 조건을 한 줄로 남기세요. 특히 나중에 추가된 일까지 처음 값에 묶이지 않게 하세요.',
          편관:'올해는 급한 일을 받아주기 전에 밀리는 일부터 세어 보세요. 더 받는 돈보다 포기하는 몫이 클 수 있어요.',
          정재:'올해는 매달 자동으로 빠지는 돈 한 가지부터 줄여보세요. 한 번 아낀 돈과 열두 번 남는 돈의 차이가 커요.',
          편재:'올해 새 수입원을 시험한다면 첫 주문이 들어올 때까지 장비 구입은 미루세요. 작은 규모로도 돈이 남는지부터 보세요.'
        }
      },
      '직업·사업':{
        title:'일과 진로',next:'내 일을 한 단계 더 키우려면 어느 달을 살펴볼까요?',
        questions:{
          편관:'책임이 늘기 전에, 어느 달에 내 일정을 점검할까요?',
          정관:'내 성과를 제대로 인정받으려면 어느 달을 눈여겨봐야 할까요?',
          상관:'새로운 방식을 제안하고 싶다면 어느 달을 살펴볼까요?',
          비견:'내가 주도할 일을 고른다면, 어느 달에 주목할까요?'
        },
        habits:{
          比肩:'일의 순서를 스스로 정할 때 실력이 잘 드러나요.',
          劫财:'여럿이 함께한 일에서 막상 내가 해낸 부분은 설명하지 않고 넘어가기 쉬워요.',
          食神:'말로 길게 설득하는 자리보다 직접 만든 걸 보여주는 자리에서 강해요.',
          伤官:'다들 당연하게 하는 일에서 굳이 두 번 할 필요 없는 절차를 잘 찾아내요.',
          正财:'매일 빠뜨리지 않고 해 온 일이 쌓일수록 신뢰를 얻는 쪽이에요.',
          偏财:'새로운 제안의 장점을 빨리 봐요. 그만큼 벌여 놓은 일을 끝낼 시간이 부족해지기 쉬워요.',
          正官:'어디까지 해내야 인정받는지 분명할 때 집중력이 좋아요.',
          七杀:'남들이 난감해하는 일에 먼저 손이 가요. 그러다 마무리까지 혼자 맡기 쉬워요.',
          正印:'좋은 선례를 보고 내 것으로 익힐 시간이 있을 때 성장 속도가 빨라요.',
          偏印:'정해진 답이 없는 문제에서 남들이 떠올리지 못한 방법을 시험하는 데 강해요.'
        },
        choices:{
          상관:'올해는 회의에서 문제부터 지적하면 좋은 생각도 묻히기 쉬워요. 내가 고친 예시 하나를 먼저 보여주세요.',
          식신:'올해는 결과물을 작게라도 끝내서 보여주세요. 뭘 더 준비할지 고민될 때 꺼내 보여줄 한 장이 긴 설명보다 힘이 있어요.',
          겁재:'올해 함께 일할 때는 누가 최종 설명을 맡을지 정해 두세요. 내 아이디어를 직접 설명할 기회를 놓치지 마세요.',
          비견:'올해 새 역할을 제안받으면 “제가 직접 결정해도 되는 건 어디까지인가요?”부터 물어보세요.',
          정인:'올해 자리를 옮길 생각이라면 첫 달에 누구에게 일을 배울지 물어보세요. 막혔을 때 물어볼 사람이 있는지가 중요해요.',
          편인:'올해는 새 방법을 작은 일에 먼저 써 보세요. 시간이나 실수가 얼마나 줄었는지 기록하면 다음 제안이 쉬워져요.',
          정관:'올해는 일을 시작하기 전에 평가 기준을 맞추세요. 속도를 기대하는 자리에 완성도만 높여 가면 애쓴 만큼 알아주기 어려워요.',
          편관:'올해 급한 일을 맡을 땐 “그럼 지금 하던 일 중 뭘 미룰까요?”를 같이 물으세요. 둘 다 제때 하겠다는 약속은 피하세요.',
          정재:'올해는 매번 반복되는 일도 기록에 남기세요. 지난달보다 줄인 시간이나 비용이 내 기여를 설명할 근거가 돼요.',
          편재:'올해 제안이 겹치면 다음 일로 연결될 한 건을 남기세요. 지금 일이 끝난 뒤 누구에게 무엇을 보여줄 수 있을지가 기준이에요.'
        }
      },
      '연애·결혼':{
        title:'인연과 관계',next:'마음을 전할지 조금 더 기다릴지, 어느 달을 살펴볼까요?',
        questions:{
          정관:'오래 갈 인연을 알아보려면, 어느 달을 눈여겨봐야 할까요?',
          정재:'서로의 일상을 맞춰 가려면 어느 달을 살펴볼까요?',
          편관:'관계의 속도를 조절하고 싶다면 어느 달을 살펴볼까요?',
          식신:'먼저 만남을 제안하고 싶다면 어느 달에 주목할까요?'
        },
        habits:{
          比肩:'좋아하는 사람이 생겨도 혼자 보내는 시간이 있어야 만남이 편안해요.',
          劫财:'처음부터 상대에게 일정을 다 맞춰 주면 마음이 깊어질수록 내가 먼저 지쳐요.',
          食神:'함께 밥을 먹을 때 말이 끊겨도 편한 사람에게 마음이 오래 가요.',
          伤官:'서운해도 몇 번은 넘기다가 막상 말할 때는 표현이 날카로워지기 쉬워요.',
          正财:'바쁜 날에도 시간을 조금씩 내주는 모습에서 애정을 느끼는 편이에요.',
          偏财:'마음이 움직이면 다음 만남부터 먼 계획까지 한꺼번에 그리고 싶어져요.',
          正官:'지나가듯 한 작은 약속까지 기억하고 지키는 사람에게 믿음이 가요.',
          七杀:'상대가 서두를 때 내 마음을 살필 틈도 없이 대답부터 하기 쉬워요.',
          正印:'힘들었다는 말을 꾸미지 않고 꺼낼 수 있는 사람에게 마음이 열려요.',
          偏印:'답장이 짧아지면 그 이유를 혼자 여러 가지로 짚어보는 편이에요.'
        },
        choices:{
          상관:'올해는 상대가 알아주길 기다리기보다 원하는 걸 짧게 말하세요. “답이 늦어질 땐 한마디만 남겨줘” 정도면 충분해요.',
          식신:'올해 마음에 드는 사람이 있다면 같이 해보고 싶은 일 하나를 가볍게 건네세요. 다음엔 상대도 제안을 보태는지 보세요.',
          겁재:'올해는 다른 사람의 연애 속도에 맞춰 결론을 서두르지 마세요. 둘이 편하게 만날 수 있는 횟수부터 이야기하세요.',
          비견:'올해는 상대가 원하는 걸 묻기 전에 내 의견도 하나 꺼내세요. 서로 다른 취향을 어떻게 맞추는지 볼 수 있어요.',
          정인:'올해는 내 얘기를 들은 뒤 판단을 미뤄주는 사람을 눈여겨보세요. 고마운 마음에 원치 않는 약속까지 잡을 필요는 없어요.',
          편인:'올해는 말뜻이 애매할 때 혼자 답을 정하지 마세요. “나중에 보자는 건 다음 주쯤일까?”처럼 한 번만 확인하세요.',
          정관:'올해는 약속이 어긋난 다음을 보세요. 미안하다는 말과 함께 다른 날짜를 먼저 내놓는지가 좋은 단서예요.',
          편관:'올해는 대답을 재촉받을 때 하루쯤 생각할 시간을 요청하세요. 내 속도를 존중해 주는지도 중요한 답이에요.',
          정재:'올해는 특별한 날보다 평범한 평일 저녁을 같이 보내보세요. 피곤한 날 서로 어떻게 배려하는지가 보여요.',
          편재:'올해는 늘 가던 곳을 벗어나 함께 해보고 싶던 일을 하나 골라보세요. 처음 가는 곳에서 서로의 의견을 어떻게 듣는지 살펴보세요.'
        }
      },
      '가족·건강관리':{
        title:'가족과 생활 리듬',next:'나를 위한 시간을 먼저 비워 둘 달은 언제일까요?',
        questions:{
          겁재:'가족과 역할을 다시 나눌 때, 어느 달에 주목할까요?',
          정재:'가족과 지출을 함께 점검하려면 어느 달을 살펴볼까요?',
          정인:'혼자 해 오던 일을 나누고 싶다면 어느 달을 살펴볼까요?',
          식신:'내 생활 리듬을 되찾으려면 어느 달을 눈여겨봐야 할까요?'
        },
        habits:{
          比肩:'가족과 잘 지내더라도 내 뜻대로 쓸 시간이 꼭 필요한 편이에요.',
          劫财:'한 번만 도와주겠다고 한 일이 어느새 내 고정 일정이 되기 쉬워요.',
          食神:'끼니를 편하게 챙길 여유가 하루 전체의 리듬에 큰 영향을 줘요.',
          伤官:'집안일이 불공평하다고 느끼면 참아 온 이야기까지 한꺼번에 꺼내기 쉬워요.',
          正财:'가족을 챙길 때도 시간과 비용이 미리 정해져 있어야 마음이 놓여요.',
          偏财:'사람을 만날 약속을 먼저 채우다 보면 정작 쉬는 날이 빠지기 쉬워요.',
          正官:'한 번 가족에게 약속하면 사정이 달라져도 끝까지 지키려는 편이에요.',
          七杀:'갑자기 챙길 일이 생기면 내 잠부터 줄여서 시간을 만들기 쉬워요.',
          正印:'누군가 내 얘기를 들어주면 혼자 고민하던 일도 정리가 잘돼요.',
          偏印:'잠들기 전까지 내일 할 일을 머릿속으로 되짚는 편이에요.'
        },
        choices:{
          상관:'올해는 가족에게 부탁할 때 고쳐야 할 점을 늘어놓지 마세요. “이번 주 장보기는 맡아줄래?”처럼 한 가지를 정확히 말하세요.',
          식신:'올해는 바쁜 날에도 지킬 수 있는 식사 시간 하나를 정하세요. 그 시간만큼은 다른 약속을 받지 않는 게 좋아요.',
          겁재:'올해 가족 일을 나눌 땐 언제까지 맡을지도 정하세요. 다음번에 누가 할지 정해야 내 쉴 시간이 남아요.',
          비견:'올해는 달력에 혼자 쉴 시간부터 표시하세요. 남은 시간에 약속을 넣어야 나중에 무리해서 취소할 일이 줄어요.',
          정인:'올해는 도움이 필요할 때 “좀 도와줘”에서 한 걸음 더 나가세요. 대신 맡아줬으면 하는 일과 시간을 콕 집어 말하세요.',
          편인:'올해는 생활 습관을 여럿 바꾸기보다 밤에 한 가지를 덜어내세요. 내일 할 일을 적어두고 오늘은 거기서 마치는 식이에요.',
          정관:'올해 집안일은 담당을 분명히 나누세요. 바쁜 주에 대신할 사람까지 정해 두면 같은 부탁을 매번 꺼내지 않아도 돼요.',
          편관:'올해 갑자기 일정이 겹치면 잠을 줄이기 전에 미뤄도 되는 약속 하나부터 고르세요.',
          정재:'올해는 가족과 정기적으로 나가는 돈을 함께 적어보세요. 각자 부담할 몫을 정하면 매번 눈치 볼 일이 줄어요.',
          편재:'올해는 외출이 겹친 주말에 반나절은 비워 두세요. 이동 시간까지 세어 보면 어떤 약속을 옮길지 보여요.'
        }
      }
    };
    const area=topics[topic];
    // Follow the annual report's inner/outer pattern. The main hidden stem of
    // the day branch remains available when the birth month is ambiguous.
    const inner=typeof LunarUtil!=='undefined'&&day
      ?LunarUtil.SHI_SHEN[day[0]+LunarUtil.ZHI_HIDE_GAN[day[1]]?.[0]]:null;
    const lens={'比肩':'비견','劫财':'겁재','食神':'식신','伤官':'상관','正财':'정재','偏财':'편재','正官':'정관','七杀':'편관','正印':'정인','偏印':'편인'}[inner];
    return {title:area.title,lead:area.habits[natal||inner],choice:area.choices[annual],next:area.questions[lens]||area.questions[annual]||area.next};
  }

  function quickOffer(topic){
    return '방금 읽은 '+topic+' 풀이에서 이어집니다. '+trialFocus[topic]+', 열두 달 중 궁금한 두 달을 골라 비교해 보세요.';
  }
  // A short, local reading does not use an account's one-time trial.
  function dateOnlyReading(birth,stem,copy,reading){
    const lead={
      比肩:'일을 맡기 전에 내가 결정할 수 있는 범위부터 물어보세요.',
      劫财:'함께 시작하는 일은 몫을 나누는 날부터 정해 두세요.',
      食神:'다시 부탁받은 일이 있다면, 그때의 방식을 적어 두세요.',
      伤官:'불편한 점을 발견했다면 고쳐 본 결과 하나를 먼저 보여주세요.',
      正财:'새 계획을 세울 때는 매달 지킬 수 있는 선부터 정하세요.',
      偏财:'제안이 여러 개라면 가장 작은 비용으로 시험할 것 하나를 고르세요.',
      正官:'누가 무엇을 보고 잘했다고 할지, 시작할 때 물어보세요.',
      七杀:'급한 일을 더 맡아야 한다면 무엇을 뒤로 미룰지도 함께 말하세요.',
      正印:'혼자 답을 찾기 전에 비슷한 일을 겪어 본 사람에게 초안을 보여주세요.',
      偏印:'남들이 지나치는 불편 하나를 골라 내 방식으로 직접 풀어보세요.'
    }[previewNatalRelation(birth,stem)];
    copy.replaceChildren();
    if(lead)copy.append(el('strong',lead,'annual-instagram-lead'));
    copy.append(el('span',reading));
    const prompts=el('div',null,'annual-quick-themes');
    prompts.setAttribute('role','group');
    prompts.setAttribute('aria-label','로그인 없이 주제별 짧은 풀이 보기');
    prompts.append(el('p','지금 가장 궁금한 일은 무엇인가요?'));
    for(const name of trialTopics){
      const choice=el('button',name);choice.type='button';
      choice.onclick=()=>{
        if(!active||!personalRoute||!enteredProfile||enteredMode!=='trial'||!prompts.isConnected)return;
        instagramTopic=name;
        instagramAdEntry=instagramCampaign;
        rememberEntry();
        paintEntryReading(birth);
        // Keep the visible offer in sync without replacing a pending order or reloading reviews.
        const intro=content.querySelector('.annual-purchase-intro');
        if(intro){
          intro.textContent=quickOffer(name);
          offerPassage(content.querySelector('.purchase-folios'),name);
        }
        entryReading.focus({preventScroll:true});
        scrollReaderToTop();
      };
      prompts.append(choice);
    }
    copy.after(prompts);
  }
  function paintEntryReading(birth){
    const day=dayGanjiIndex(birth);
    // The annual stem is 丁 after Lichun in 2027. Preserve the day stem's polarity.
    const [name,star,reading]={
      甲:['갑목','상관','평소 하던 방식에 내 의견을 보태는 해로 읽어요. 남들이 쓰던 답이 맞지 않는다면, 내가 고친 한 가지를 실제로 보여줄 때 말에 힘이 붙어요.'],
      乙:['을목','식신','손에 익은 일을 꾸준히 밖으로 내놓는 흐름이에요. 처음 한 번 눈길을 끈 일보다, 누군가 두 번째로 찾아준 일에 주목해 보세요.'],
      丙:['병화','겁재','누구와 힘을 합치고 어디서 내 몫을 나눌지가 올해의 질문이에요. 함께 시작하자는 제안에서는 내가 결정할 수 있는 범위부터 살펴보세요.'],
      丁:['정화','비견','내 기준을 세워야 선택이 쉬워지는 해로 읽어요. 비슷한 길을 가는 사람과 속도가 다를 때, 어떤 기준만큼은 지키고 싶은지가 선명해져요.'],
      戊:['무토','정인','새로 맡을 일을 앞두고 이미 배워 둔 것이 발판이 되는 흐름이에요. 처음부터 다시 준비하기 전에, 전에 받은 조언 중 지금 꺼내 쓸 만한 것을 떠올려 보세요.'],
      己:['기토','편인','남들은 지나친 단서를 내 방식으로 이해하는 데 힘이 실려요. 설명을 더 모으느라 결정이 늦어진다면, 떠올린 생각 하나를 작은 일에 먼저 적용해 보세요.'],
      庚:['경금','정관','역할과 기준이 분명할수록 실력을 드러내기 쉬운 해로 읽어요. 새 일을 맡는다면 무엇까지 해냈을 때 인정받는지 먼저 물어볼 만해요.'],
      辛:['신금','편관','요구가 몰렸을 때 어떤 책임부터 받아들일지가 중요해져요. 급하다는 말만 듣고 떠맡기 전에, 내게 실제로 주어지는 결정권을 함께 보세요.'],
      壬:['임수','정재','되풀이해서 손에 남는 몫에 눈이 가는 흐름이에요. 큰 제안 하나보다 다음 달에도 같은 조건으로 이어갈 수 있는 일이 더 중요한 단서가 돼요.'],
      癸:['계수','편재','익숙한 범위 밖에서 자원을 활용할 기회를 살피는 해로 읽어요. 제안의 크기보다 내가 잘 아는 것을 어디에 새로 쓸 수 있는지부터 보세요.']
    }[ganjiHanja(day)[0]];
    const heading=entryReading.querySelector('h2'),copy=entryReading.querySelector('p[data-entry-reading-copy]');
    entryReading.querySelector('.annual-quick-themes')?.remove();
    const simple=enteredProfile?.gender==='unknown'&&enteredProfile?.hourValue==='unknown';
    entryReading.classList.toggle('annual-instagram-result',!!instagramTopic||simple);
    entryReading.querySelector('[data-entry-edit]').textContent=instagramTopic||simple?'생년월일·주제 수정':'출생 정보 수정';
    entryReading.dataset.annualStar=star;
    if(instagramTopic){
      const relation=previewNatalRelation(birth,ganjiHanja(day)[0]);
      const preview=previewByTopic(instagramTopic,relation,star,ganjiHanja(day));
      heading.textContent=ganjiFull(day)+' 일주의 '+preview.title;
      copy.replaceChildren();
      if(preview.lead)copy.append(el('strong',preview.lead,'annual-instagram-lead'));
      copy.append(el('span',preview.choice),el('span',preview.next,'annual-instagram-advice'));
    }else if(simple&&!loggedIn()){
      heading.textContent=ganjiFull(day)+' 일주의 새해';
      dateOnlyReading(birth,ganjiHanja(day)[0],copy,reading);
    }else{
      heading.textContent=ganjiFull(day)+' 일주의 새해';
      copy.textContent=reading+' '+name+' 일간에서 보면 2027년 입춘 뒤의 정화(丁火)가 '+star+'에 해당하기 때문이에요.';
    }
    syncEntryGuide();
    view.classList.add('has-entry-reading');
    entryReading.hidden=false;
  }
  const paidIntakeKey='taekilso_annual_paid_intake_v1';
  let paidIntakeOwner=null,couponEntry=null;
  function setPaidIntake(value){
    paidIntakeOwner=value;
    try{
      if(value)sessionStorage.setItem(paidIntakeKey,value);
      else sessionStorage.removeItem(paidIntakeKey);
    }catch{}
  }
  function inPaidIntake(){
    if(!loggedIn()||!owner())return false;
    if(accountStore.current(couponEntry))return true;
    try{return (paidIntakeOwner||sessionStorage.getItem(paidIntakeKey))===owner();}
    catch{return paidIntakeOwner===owner();}
  }
  function startCouponEntry(){
    const token=accountStore.snapshot();
    if(!loggedIn()||!token.owner||!window.TaekilGuidedAnnual)return false;
    // The account status endpoint still checks the latest order. Do not let an
    // old payment return URL override the new coupon intake or its birth details.
    clearOrderReturn();
    couponEntry=token;
    intakeMode(false);
    openYear();
    startAnnualEntry(true);
    return true;
  }
  function mountInstagramEntry(){
    const marks={
      '직업·사업':'M4 7h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1ZM9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 11Q12 15 21 11M12 12v3',
      '수입·자산':'M14 7a6 2.6 0 1 1-12 0 6 2.6 0 1 1 12 0ZM2 7v9c0 1.7 3.3 2.8 7.1 2.5M2 11.5c0 1.6 3 2.6 6.6 2.6M14 7v1.6M22 15a5.5 5.5 0 1 1-11 0 5.5 5.5 0 1 1 11 0ZM16.5 13v4',
      '연애·결혼':'M12 20.5C10 18.7 2.5 14.1 2.5 8.8 2.5 3.6 9 2.1 12 7c3-4.9 9.5-3.4 9.5 1.8 0 5.3-7.5 9.9-9.5 11.7Z',
      '가족·건강관리':'M12 21v-6C12 9 7 7 2 7q0 9 10 9Zm0-8C12 5 17 3 22 3q0 10-10 10Z',
      date:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7.5 3v4m9-4v4M3 10h18M8 14h.1M12 14h.1M16 14h.1M8 17h.1M12 17h.1',
      arrow:'M3 12h17m-6-6 6 6-6 6'
    };
    function icon(key){
      const ns='http://www.w3.org/2000/svg';
      const svg=document.createElementNS(ns,'svg'),line=document.createElementNS(ns,'path');
      svg.setAttribute('viewBox','0 0 24 24');
      svg.setAttribute('aria-hidden','true');
      line.setAttribute('d',marks[key]);
      svg.append(line);
      return svg;
    }
    const page=el('section',null,'annual-instagram-page');
    page.setAttribute('aria-labelledby','annualInstagramTitle');
    const heading=el('header',null,'annual-instagram-heading');
    const title=el('h1','내 사주로 ');
    title.append(el('span','한 달 무료 풀이'));
    title.id='annualInstagramTitle';title.tabIndex=-1;
    heading.append(el('p','연우의 2027 신년운세','annual-instagram-rubric'),title);
    const form=el('form',null,'annual-instagram-intake');
    form.noValidate=true;
    const birth=el('input');
    birth.id='annualInstagramBirth';birth.type='text';birth.inputMode='numeric';birth.maxLength=10;
    birth.placeholder='예) 1993.02.02';birth.autocomplete='off';birth.required=true;birth.enterKeyHint='done';
    birth.setAttribute('aria-describedby','annualBirthHint');
    const dateLabel=el('label','생년월일');dateLabel.htmlFor=birth.id;
    const birthHint=el('span','숫자 8자리','annual-instagram-hint');birthHint.id='annualBirthHint';
    const dateHeader=el('div',null,'annual-instagram-date-header');dateHeader.append(dateLabel,birthHint);
    const calendar=el('select');calendar.setAttribute('aria-label','달력 기준');
    for(const [key,label] of [['solar','양력'],['lunar','음력'],['leap','음력 윤달']])calendar.add(new Option(label,key));
    const calendarWrap=el('div',null,'annual-instagram-calendar');calendarWrap.append(calendar);
    const birthRow=el('div',null,'annual-instagram-date');birthRow.append(icon('date'),birth,calendarWrap);
    const topics=el('fieldset',null,'annual-instagram-topics');
    const choices=el('div',null,'annual-instagram-choices');
    topics.append(el('legend','관심 주제 (선택)'),choices);
    for(const label of trialTopics){
      const choice=el('label');
      const radio=el('input');radio.type='radio';radio.name='annualInstagramTopic';radio.value=label;
      choice.append(radio,icon(label),el('span',label));choices.append(choice);
    }
    const error=el('p',null,'newyear-input-error');error.setAttribute('role','alert');error.id='annualInstagramError';
    const submit=el('button','내 풀이 먼저 보기','btn btn-primary');submit.type='submit';
    submit.append(icon('arrow'));
    form.append(dateHeader,birthRow,topics,error,submit,
      el('p','생년월일만으로 시작해요. 한 달 풀이는 로그인 후 계정당 한 번 무료예요.','annual-instagram-hint'));
    const detailed=el('button','태어난 시간까지 입력하기','annual-instagram-example annual-detailed-entry');
    detailed.type='button';
    detailed.addEventListener('click',()=>{
      const parsed=window.TaekilConsultationDraft.birth(birth.value);
      const birthday={topic:new FormData(form).get('annualInstagramTopic')||''};
      if(parsed.complete)Object.assign(birthday,{y:parsed.y,m:parsed.m,d:parsed.d,calType:calendar.value==='solar'?'solar':'lunar',isLeap:calendar.value==='leap'});
      window.TaekilAnnualReader.startPersonalTrial(birthday);
    });
    const example=el('a','신년운세 예시 둘러보기','annual-instagram-example');
    example.href='/#newyear-example';
    page.append(heading,form,detailed,example);reader.prepend(page);
    // Remove a digit with its separator so backspace cannot get stuck at a dot.
    birth.addEventListener('beforeinput',event=>{
      const pos=birth.selectionStart;
      if(!event.cancelable||event.isComposing||pos!==birth.selectionEnd)return;
      const back=event.inputType==='deleteContentBackward'&&pos>=2&&birth.value[pos-1]==='.';
      const forward=event.inputType==='deleteContentForward'&&birth.value[pos]==='.';
      if(!back&&!forward)return;
      event.preventDefault();
      birth.setRangeText('',back?pos-2:pos,back?pos:pos+2,'start');
      birth.dispatchEvent(new Event('input',{bubbles:true}));
    });
    birth.addEventListener('paste',event=>{
      const parts=event.clipboardData?.getData('text').normalize('NFKC').trim()
        .match(/^(\d{4})[.\s/년-]+(\d{1,2})[.\s/월-]+(\d{1,2})[일.]?$/);
      if(!parts)return;
      event.preventDefault();
      birth.value=parts[1]+'.'+parts[2].padStart(2,'0')+'.'+parts[3].padStart(2,'0');
      birth.dispatchEvent(new Event('input',{bubbles:true}));
    });
    birth.addEventListener('input',event=>{
      if(event.isComposing)return;
      const raw=birth.value,caret=birth.selectionStart;
      const formatted=window.TaekilConsultationDraft.birth(raw).text;
      if(formatted===raw)return;
      const before=window.TaekilConsultationDraft.birth(raw.slice(0,caret)).text.length;
      birth.value=formatted;
      birth.setSelectionRange(before,before);
    });
    function clearError(){
      error.textContent='';
      birth.removeAttribute('aria-invalid');
      birth.setAttribute('aria-describedby',birthHint.id);
      topics.removeAttribute('aria-describedby');
    }
    form.addEventListener('input',()=>{
      clearError();
      unfinishedBirth={actor:accountStore.snapshot(),at:Date.now()};
    });
    form.addEventListener('focusin',()=>instagramEvent('igAnnualStart'),{once:true});
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      clearError();
      if(!await window.TaekilPrivacy.requestAge())return;
      try{
        const date=window.TaekilConsultationDraft.birth(birth.value);
        if(!date.complete)throw Error('생년월일을 여덟 자리로 입력해 주세요.');
        const profile={name:'나',y:Number(date.y),m:Number(date.m),d:Number(date.d),calType:calendar.value==='solar'?'solar':'lunar',
          isLeap:calendar.value==='leap',hourValue:'unknown',gender:'unknown'};
        if(profile.calType==='solar'){
          const solar=new Date(profile.y,profile.m-1,profile.d);
          if(solar.getFullYear()!==profile.y||solar.getMonth()+1!==profile.m||solar.getDate()!==profile.d){
            throw Error('달력에 없는 날짜예요. 생년월일을 확인해 주세요.');
          }
        }
        const cutoff=new Date();cutoff.setFullYear(cutoff.getFullYear()-14);
        if(checkedBirth(profile)>cutoff)throw Error('만 14세 미만의 출생 정보는 입력할 수 없어요.');
        const topic=new FormData(form).get('annualInstagramTopic')||'';
        couponEntry=null;
        setPaidIntake(null);
        window.TaekilAnnualReader.open(profile,topic);
        instagramEvent('igAnnualPreview');
      }catch(err){
        error.textContent=err.message;
        birthRow.after(error);
        birth.setAttribute('aria-invalid','true');
        birth.setAttribute('aria-describedby',error.id);
        birth.focus();
      }
    });
    resetInstagramEntry=()=>{
      unfinishedBirth=null;
      form.reset();
      birth.enterKeyHint='done';
      clearError();
    };
    editInstagramEntry=()=>{
      clearError();
      if(enteredProfile){
        const {y,m,d,calType,isLeap}=enteredProfile;
        birth.value=y+'.'+String(m).padStart(2,'0')+'.'+String(d).padStart(2,'0');
        calendar.value=isLeap?'leap':calType;
        birth.enterKeyHint='done';
        for(const choice of choices.querySelectorAll('input'))choice.checked=choice.value===instagramTopic;
      }
      goTo('newyear-trial');
    };
    const countLanding=()=>{
      if(view.matches('.visible.annual-trial-route'))instagramEvent('igAnnualLanding');
    };
    new MutationObserver(countLanding).observe(view,{attributes:true,attributeFilter:['class']});
    window.addEventListener('DOMContentLoaded',countLanding,{once:true});
  }
  // Keep partial input in this form only. Never write it to the URL or history.
  let editInstagramEntry,resetInstagramEntry,unfinishedBirth=null;
  function resumeBirthForm(){
    return unfinishedBirth&&accountStore.current(unfinishedBirth.actor)&&
      Date.now()>=unfinishedBirth.at&&Date.now()-unfinishedBirth.at<900000;
  }
  mountInstagramEntry();
  window.TaekilAnnualReader={
    fromDaily({y,m,d,calType,isLeap}){
      window.TaekilCampaign?.activity('annualDaily');
      if(resumeMonth())return;
      resetInstagramEntry();
      view.querySelector('#annualInstagramBirth').value=[y,String(m).padStart(2,'0'),String(d).padStart(2,'0')].join('.');
      view.querySelector('.annual-instagram-calendar select').value=calType==='lunar'?(isLeap?'leap':'lunar'):'solar';
      goTo('newyear-trial');
    },
    inPaidIntake,
    checkBirth:checkedBirth,
    openPurchaseEntry,
    startCouponEntry,
    cancelCouponEntry(){couponEntry=null;},
    startQuickTrial(){
      rememberPlace();
      if(resumeMonth())return;
      if(loggedIn())return this.startPersonalTrial();
      couponEntry=null;
      setPaidIntake(null);
      view.classList.remove('annual-personal-checkout');
      if(!resumeBirthForm())resetInstagramEntry();
      goTo('newyear-trial');
    },
    startPersonalTrial(birthday=null){
      if(resumeMonth())return;
      view.classList.remove('annual-personal-checkout');
      couponEntry=null;
      setPaidIntake(null);
      readingPublicExample=false;
      startAnnualEntry(true,birthday);
    },
    open(profile,topic=''){
      const birth=checkedBirth(profile);
      continueInstagramTrial=false;
      enteredProfile=profile;enteredBy=loggedIn()?owner():null;
      enteredMode=accountStore.current(couponEntry)?'coupon':inPaidIntake()?'paid':'trial';
      instagramTopic=enteredMode==='trial'&&trialTopics.includes(topic)?topic:'';
      instagramAdEntry=!!instagramTopic&&(instagramCampaign||instagramAdEntry);
      rememberEntry();
      if(enteredMode!=='trial'){
        setPaidIntake(null);
        trialOpen=false;
        view.classList.remove('is-trial','has-entry-reading');
        view.classList.add('annual-personal-checkout');
        entryReading.hidden=true;
        intakeMode(false);
        goTo('newyear-personal');
        requestAnimationFrame(jumpToAccount);
        return;
      }
      view.classList.remove('annual-personal-checkout');
      paintEntryReading(birth);
      trialOpen=loggedIn();
      view.classList.toggle('is-trial',trialOpen);
      intakeMode(false);
      goTo('newyear-personal');
      requestAnimationFrame(()=>{
        if(!view.classList.contains('visible')||entryReading.hidden)return;
        entryReading.focus({preventScroll:true});
        scrollReaderToTop();
      });
    }
  };
  entryReading.querySelector('[data-entry-edit]').addEventListener('click',()=>{
    if(enteredProfile?.gender==='unknown'&&enteredProfile?.hourValue==='unknown'&&editInstagramEntry)editInstagramEntry();
    else startAnnualEntry(true,enteredProfile?{...enteredProfile,topic:instagramTopic}:null);
  });
  entryNext.addEventListener('click',()=>{
    if(instagramTopic&&loggedIn()){
      continueInstagramTrial=true;
      void openTrial();
      return;
    }
    if(trialOpen&&content.querySelector('#newyearTrialTopic,.annual-trial-reading')){
      const target=content.querySelector('.annual-trial-reading,h2')||account;
      reveal(target,target.querySelector?.('h2')||target,window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth');
      return;
    }
    if(content.querySelector('#newyearProfile')&&!trialOpen){selectProfile();jumpToAccount();return;}
    if(loggedIn())void openTrial();
    else signInFrom(trialLoginKey);
  });
  function signInFrom(key){
    if(enteredProfile&&!enteredBy)rememberEntry(key);
    try{
      for(const other of loginKeys)if(other!==key)sessionStorage.removeItem(other);
      sessionStorage.setItem(key,String(Date.now()));
    }catch{}
    const instagramTrial=key===trialLoginKey&&!!instagramTopic;
    openAuthModal(key===trialLoginKey?'trial':key===libraryLoginKey?'reports':key===loginReturnKey?'redeem':'payment','신년운세');
    if(instagramTrial){
      trialAuthNote.textContent='입력한 생일로 ‘'+instagramTopic+'’ 풀이를 이어가요. 처음 로그인하면 가입되며, 이미 무료 풀이를 받으셨다면 저장된 풀이가 열려요.';
      authOverlay.classList.add('annual-instagram-auth');
      authOverlay.toggleAttribute('data-instagram-annual-ad',instagramAdEntry);
      window.TaekilAccountAge.reuseGuestConfirmation?.();
    }
  }
  function signInForPurchase(){signInFrom(loginReturnKey);}
  const authOverlay=document.getElementById('authOverlay');
  const trialAuthNote=el('p',null,'annual-instagram-auth-note');
  authOverlay.querySelector('.auth-entry-copy').after(trialAuthNote);
  if(authOverlay)new MutationObserver(()=>{
    if(authOverlay.style.display==='none'){
      authOverlay.classList.remove('annual-instagram-auth');
      authOverlay.removeAttribute('data-instagram-annual-ad');
    }
    if(authOverlay.style.display!=='none'||loggedIn())return;
    try{for(const key of loginKeys)sessionStorage.removeItem(key);}catch{}
  }).observe(authOverlay,{attributes:true,attributeFilter:['style']});
  function awaitingAnnualReturn(){
    if(new URLSearchParams(location.search).has('annualOrder'))return true;
    try{
      return loginKeys.some(key=>{
        const time=Number(sessionStorage.getItem(key)),age=Date.now()-time;
        return time>0&&age>=0&&age<15*60*1000;
      });
    }catch{return false;}
  }
  function takeLoginReturn(key){
    if(!loggedIn())return false;
    try{
      const time=Number(sessionStorage.getItem(key));
      sessionStorage.removeItem(key);
      const age=Date.now()-time;
      const valid=time>0&&age>=0&&age<15*60*1000;
      if(valid){
        restoreEntry(key);
        if(key===trialLoginKey&&instagramTopic)continueInstagramTrial=true;
      }
      return valid;
    }catch{return false;}
  }
  function message(text){status.textContent=text;status.setAttribute('role','status');}
  function stopProgress(){
    clearInterval(progressClock);clearTimeout(completionTimer);
    progressClock=0;completionTimer=0;progressStarted=0;progressView=null;
    content.removeAttribute('aria-busy');view.classList.remove('is-generating');
  }
  function reveal(target,focus=target,behavior='instant'){
    const token=accountStore.snapshot(),generation=version;
    requestAnimationFrame(()=>{
      if(!active||generation!==version||!accountStore.current(token)||!target?.isConnected)return;
      if(focus.tabIndex<0&&!focus.hasAttribute('tabindex'))focus.tabIndex=-1;
      focus.focus({preventScroll:true});
      if(target.matches('.annual-trial-reading')){
        scrollReaderToTop();
      }else if(target.hasAttribute('data-annual-purchase-target')&&view.classList.contains('annual-dock-layout')){
        const top=reader.scrollTop+target.getBoundingClientRect().top-reader.getBoundingClientRect().top;
        reader.scrollTo({top,behavior:'instant'});
      }else target.scrollIntoView({block:'start',behavior});
    });
  }
  function setProgress(percent){
    progressView.bar.value=percent;
    progressView.number.textContent=percent+'%';
  }
  function updateProgress(){
    if(!active||!progressView?.bar.isConnected)return;
    const elapsed=Math.max(0,Date.now()-progressStarted);
    const estimate=window.TaekilWriteEstimate(progressView.kind,elapsed);
    setProgress(Math.max(progressView.bar.value,estimate.percent));
    progressView.eta.textContent=estimate.text;
  }
  function showProgress(startedAt,trial=false){
    const kind=trial?'newyearTrial':'newyear';
    const entering=!view.classList.contains('is-generating');view.classList.remove('has-report');view.classList.add('is-generating');
    progressStarted=Math.min(Date.now(),Number(startedAt)||progressStarted||Date.now());
    content.setAttribute('aria-busy','true');
    if(!progressView?.bar.isConnected){
      const box=el('section',null,'newyear-progress'),heading=el('h2',trial?'연우가 한 달 풀이를 쓰고 있어요':'연우가 신년운세를 쓰고 있어요');
      const meter=el('div',null,'sr-generation-meter'),row=el('div',null,'sr-generation-meter-label');
      const label=el('span','진행률'),number=el('strong','0%'),bar=el('progress'),eta=el('p',window.TaekilWriteEstimate(kind,0).text,'sr-generation-eta');
      number.setAttribute('aria-hidden','true');bar.max=100;bar.value=0;bar.setAttribute('aria-label','신년운세 작성 진행률');
      row.append(label,number);meter.append(row,bar,eta);
      box.append(el('span','2027 신년운세','newyear-progress-kicker'),heading,
        el('p',trial?'선택한 주제와 사주를 살펴보고, 눈여겨볼 한 달을 풀고 있어요.':'당신의 사주와 열두 달 흐름을 차례로 맞춰보고 있어요.','newyear-progress-description'),meter,
        el('p',trial?'완성되면 이 자리에서 내 한 달 풀이가 열려요.':'일·돈·관계·생활의 흐름 · 작성 후 내 기록에서 다시 열람','sr-generation-next'));
      progressView={kind,heading,label,number,bar,eta};
      content.replaceChildren(box);
      if(entering)reveal(view.querySelector('.newyear-workspace'));
    }
    updateProgress();
    if(!progressClock)progressClock=setInterval(updateProgress,450);
  }
  function finishProgress(data,trial=false){
    if(completionTimer)return;
    clearInterval(progressClock);progressClock=0;
    progressView.heading.textContent=trial?'한 달 풀이가 완성됐어요':'신년운세가 완성됐어요';
    progressView.label.textContent='작성 완료';
    progressView.eta.hidden=true;
    setProgress(100);
    const token=accountStore.snapshot(),panel=progressView;
    completionTimer=setTimeout(()=>{
      if(!active||panel!==progressView||!accountStore.current(token))return;
      if(trial)renderTrial(data,true);else showReport(data,true);
    },650);
  }
  function openYear(){goTo('newyear');}
  window.openNewyearConsultation=openYear;
  window.appendNewyearPassOffer=()=>{
    const box=el('div',null,'newyear-chat-offer');
    box.append(button('2027 신년운세 이용권 알아보기',openYear));
    document.getElementById('aiChatWindow')?.append(box);
  };
  async function purchase(afterLogin=false){
    const checkout=window.TaekilCheckout, client=window.TaekilAccountReport;
    if(!checkout?.requireOpen())return;
    if(!loggedIn()){
      window.TaekilCampaign?.activity('buy_newyear');
      signInFrom(payLoginKey);
      return;
    }
    const token=accountStore.snapshot();
    const host=content.querySelector('.newyear-purchase-action');
    return checkout.run(async()=>{
      if(!active||purchaseVersion===version||!accountStore.current(token)||!host)return false;
      if(afterLogin!==true)window.TaekilCampaign?.activity('buy_newyear');
      clearTimeout(timer);
      const attempt=++version;
      purchaseVersion=attempt;
      const current=()=>active&&version===attempt&&accountStore.current(token);
      const notice=el('div',null,'newyear-checkout-notice');
      notice.setAttribute('role','status');
      content.querySelector('.newyear-checkout-notice')?.remove();
      host.after(notice);
      notice.textContent='기존 구매 내역을 확인하고 있어요.';
      const prepare=async extra=>{
        try{return await request('prepare-purchase',null,extra);}
        catch(error){
          if(current())window.TaekilCampaign?.activity('annualOrderError');
          throw error;
        }
      };
      try{
        rememberOffer();
        let order=await prepare();
        if(!current())return false;
        if(order.state==='available'){
          notice.textContent='개인 풀이에 필요한 AI 이용 동의를 확인하고 있어요.';
          const agreed=await window.TaekilPrivacy.confirmAI(host);
          if(!current())return false;
          if(!agreed){
            window.TaekilCampaign?.activity('annualConsentExit');
            notice.textContent='결제 요청 전이에요. 개인 풀이에 필요한 AI 이용 안내를 확인한 뒤 같은 버튼으로 이어갈 수 있어요.';
            notice.tabIndex=-1;
            notice.focus({preventScroll:true});
            notice.scrollIntoView({block:'center',behavior:'instant'});
            return false;
          }
          notice.textContent='결제창을 준비하고 있어요.';
          order=await client.withDiscount(price,benefit=>prepare({checkout:true,expectedPrice:price,hostedCheckout:true,...benefit}),current,'2027 신년운세');
          if(!order){if(current())notice.textContent='할인 쿠폰은 사용하지 않았어요.';return false;}
          if(!current())return false;
        }
        if(order.state==='owned'){
          trialOpen=false;purchaseVersion=null;await load();if(active&&accountStore.current(token))jumpToAccount();
        }else if(order.state==='resume'){
          return client.showResume(notice,order,pendingKey,price,'newyear');
        }else if(order.state==='paused'){
          notice.textContent='신규 결제를 잠시 중단했어요.';
        }else if(order.state==='pending'){
          notice.replaceChildren(el('p',client.pendingMessage(order)),
            ...(host.closest('.annual-pending-methods')?[]:[button('결제 상태 다시 확인',()=>void openFullAccount())]),
            button('결제 문의하기',()=>goTo('support')));
        }else if(order.state==='checkout'){
          // Older servers return a newly reserved order for the existing SDK.
          if(!await checkout.loadSdk()){
            if(current()){
              notice.textContent='결제창을 연결하지 못했어요. 결제 버튼을 다시 누르면 기존 주문부터 확인해요.';
              window.TaekilCampaign?.activity('openError_newyear');
            }
            return false;
          }
          if(!current())return false;
          const opened=client.pay(order,{price,name:productName,pendingKey,metricTopic:'newyear',
            returnPath:'/?annualOrder='+encodeURIComponent(order.orderId)+'#newyear',memo:'2027 신년운세 · 계정에서 다시 읽기'});
          if(!opened)notice.textContent='결제창을 열지 못했어요. 결제 버튼을 다시 눌러 주문 상태를 확인해 주세요.';
          return opened;
        }else{
          window.TaekilCampaign?.activity('annualOrderError');
          notice.textContent='주문 상태를 확인하지 못했어요. 먼저 내 리포트에서 구매 내역을 확인해 주세요.';
        }
        return false;
      }catch(error){
        if(current())notice.textContent=error.message;
        return false;
      }finally{
        if(purchaseVersion===attempt)purchaseVersion=null;
      }
    });
  }
  function annualCoupon(){
    restoreEntry();
    const needsBirth=!enteredProfile||enteredBy!==owner();
    const control=window.TaekilReportCouponUse.control('taekilso_newyear_2027_report',async(passId,token)=>{
      if(!control.isConnected||!active||!window.accountStore.current(token))return;
      if(purchaseVersion===version)throw Error('결제 상태를 확인 중이에요. 잠시 뒤 다시 눌러 주세요.');
      // Invalidate any in-flight poll before asking for consent. A pending
      // response must never replace the form after the pass has been applied.
      clearTimeout(timer);
      const attempt=++version;
      purchaseVersion=attempt;
      const current=()=>version===attempt&&control.isConnected&&active&&window.accountStore.current(token);
      let completed=false;
      try{
        const agreed=await window.TaekilPrivacy.confirmAI(content);
        if(!current())return;
        if(!agreed)throw Error('AI 풀이 이용에 동의하면 신년운세를 열 수 있어요. 쿠폰은 내 계정에 보관돼요.');
        const result=await request('coupon-open',null,{passId,switchToPass:true});
        if(!current())return;
        if(result.state!=='owned')throw Error('쿠폰으로 신년운세를 열지 못했어요. 이용권을 다시 확인해 주세요.');
        completed=true;
        trialOpen=false;
        paymentPolls=0;
        clearOrderReturn();
        accountStore.removeItem(pendingKey);
      }finally{
        if(purchaseVersion===attempt)purchaseVersion=null;
        if(!completed&&current()&&content.querySelector('.annual-pending-methods')&&paymentPolls<12){
          timer=setTimeout(()=>load(true),5000);
        }
      }
      await load();
      if(active&&accountStore.current(token)&&content.querySelector('#newyearProfile,[data-paid-birth-entry]')){
        reveal(content.querySelector('h2'));
      }
    },{
      startEntry:needsBirth?startCouponEntry:undefined,
      openUsed:()=>void openFullAccount()
    });
    return control;
  }
  function purchaseButton(text, primary = false) {
    const action = button(text, purchase, primary);
    action.classList.add('newyear-purchase-action');
    action.setAttribute('data-checkout-action', '');
    return action;
  }
  function appendConfirmedBirth(target){
    if(enteredProfile&&enteredBy===owner()){
      target.append(el('p','입력한 출생 정보 · '+formatEntryBirth(enteredProfile),'annual-confirmed-birth'));
    }
  }
  const trialExamples={
    '연애·결혼':{
      interest:'인연의 흐름',question:'언제 먼저 만나자고 하고, 언제 답을 기다려 볼까요?',
      compare:'마음을 전하는 말과 상대의 답을 기다리는 법',
      comparison:'다음 만남을 먼저 제안하고 싶은 달과, 이미 잡은 약속을 편하게 조율하고 싶은 달을 골라 보세요. 그달의 풀이에서 어떤 말을 먼저 건네면 좋을지 살펴보세요.',
      area:'연애와 관계',excerpt:'자주 만나는데도 서운함이 남는다면 “이번 주엔 둘이 조용히 걷고 싶은데, 넌 어때?”처럼 원하는 장면을 하나 말해 보세요.'
    },
    '수입·자산':{
      interest:'재물 흐름',question:'어느 달엔 수입을 늘리고, 어느 달엔 지출부터 살필까요?',
      compare:'새 수입을 만들 기회와 미리 따져 볼 비용',
      comparison:'새 일을 시작하고 싶은 달과 큰 지출을 앞둔 달을 골라 보세요. 각 달에 수입을 늘릴 기회와 미리 살펴둘 비용을 비교할 수 있어요.',
      area:'재물',excerpt:'바깥에서 새 기회를 찾기 전에 지난달에 쓴 재료비나 이동비만 되돌아봐도, 계속 해도 되는 부탁과 조건을 바꿔야 하는 부탁이 갈릴 수 있어요.'
    },
    '직업·사업':{
      interest:'일과 진로',question:'언제 새 일을 제안하고, 언제 조건부터 조율할까요?',
      compare:'내가 먼저 제안할 일과 동료에게 확인할 조건',
      comparison:'새 역할을 제안받은 달과 일을 시작할 달을 골라 보세요. 각 달에 먼저 해 볼 일과, 동료와 맞춰 둘 조건을 비교할 수 있어요.',
      area:'일과 진로',excerpt:'지원서를 쓰거나 새 프로젝트를 제안한다면, 해온 일을 다 나열하기보다 내가 처음부터 끝까지 책임진 결과 하나를 먼저 보여주세요.'
    },
    '가족·건강관리':{
      interest:'생활 리듬',question:'가족과의 약속이 늘면 내 쉴 시간은 언제 남겨 둘까요?',
      compare:'가족과 맞출 일정과 나를 위해 비워 둘 시간',
      comparison:'가족 일정이 몰린 달과 여유를 두고 싶은 달을 골라 보세요. 약속을 조율하고 쉬는 시간을 남기는 방법을 두 달의 생활 리듬에서 찾아보세요.',
      area:'생활 리듬',excerpt:'약속을 더 넣기 전에 혼자 쉬거나 배우고 싶은 일에 한 시간을 먼저 비워 보세요.'
    }
  };
  const offerReaders=new WeakMap();
  function annualComparison(month,other,example){
    const when=month+'월과 '+(other?other+'월':'궁금한 한 달');
    return when+'을 나란히 읽고 '+(example?.compare||'먼저 할 일과 잠시 미뤄 둘 일')+'을 비교해 보세요.';
  }
  function annualCheckoutLabel(signedIn,topic){
    const interest=Object.hasOwn(trialExamples,topic)&&trialExamples[topic].interest;
    if(!interest)return signedIn?'열두 달 전체 풀이 결제하기':'로그인 후 결제하기';
    return signedIn?'내 '+interest+' · 본편 결제하기':interest+' · 로그인 후 결제하기';
  }
  // Keep only a short-lived reading position. The server still owns the text and access.
  const bookmarkKey='taekilso_annual_2027_bookmark';
  const homeBookmark=el('div',null,'annual-home-bookmark');
  homeBookmark.hidden=true;
  document.querySelector('#homeDirectory [data-home-opening]')?.after(homeBookmark);
  let resumeToken=null,lastTrialInterest=null;
  const validMonth=n=>Number.isInteger(n)&&n>=1&&n<=12;
  // A short-lived pointer only. The checkout state and amount always come from the server.
  function rememberOffer(){
    try{
      const mark=bookmark();
      if(!mark?.paid)saveBookmark({month:null,other:null,at:Date.now(),...mark,offerAt:Date.now()});
    }catch{} // Storage may be unavailable in an embedded browser.
  }
  function bookmark(includeOffer=false){
    if(!loggedIn()||!window.accountStore?.owner())return null;
    try{
      const mark=JSON.parse(accountStore.getItem(bookmarkKey));
      if(!mark)return null;
      const age=Date.now()-mark.at;
      const since=Date.now()-mark.offerAt;
      const recent=!mark.paid&&Number.isFinite(mark.offerAt)&&since>=0&&since<86400000;
      if(recent&&mark.month===null)return includeOffer?{month:null,other:null,offerAt:mark.offerAt}:null;
      if(mark.paid===true&&mark.month===null&&age>=0&&age<7*86400000)
        return {month:null,other:null,paid:true,at:mark.at};
      if(validMonth(mark.month)&&age>=0&&age<7*86400000)return {
        month:mark.month,other:validMonth(mark.other)&&mark.other!==mark.month?mark.other:null,
        at:mark.at,paid:mark.paid===true,...(recent?{offerAt:mark.offerAt}:{})
      };
    }catch{}
    accountStore.removeItem(bookmarkKey);
    return null;
  }
  function resumeMonth(){
    const mark=bookmark();
    if(!mark||mark.paid||awaitingAnnualReturn())return false;
    resumeToken=accountStore.snapshot();
    if(active&&personalRoute)enterAnnualView();
    else goTo('newyear-personal');
    return true;
  }
  function drawBookmark(){
    const mark=bookmark(true);
    const priorNote=homeBookmark.querySelector('small');
    if(priorNote)window.TaekilReportCoupons?.previewPrice(priorNote,null);
    homeBookmark.replaceChildren();
    homeBookmark.hidden=!mark||!!mark.paid;
    if(homeBookmark.hidden)return;
    const actor=accountStore.snapshot();
    const link=button('',()=>{
      if(!accountStore.current(actor)||!loggedIn())return drawBookmark();
      if(mark.offerAt){
        if(!bookmark(true)?.offerAt)return drawBookmark();
        window.TaekilCampaign?.activity('annualOfferResume');
        // Explicit return to the offer must never replay a login-to-pay intent.
        try{sessionStorage.removeItem(payLoginKey);}catch{}
        trialOpen=false;
        intakeMode(false);
        view.classList.add('annual-personal-checkout');
        openYear();
        jumpToAccount();
        return;
      }
      window.TaekilCampaign?.activity('annualResume');
      if(!resumeMonth())drawBookmark();
    });
    if(mark.offerAt){
      link.append(el('strong','연우의 신년운세'),el('small','구매 안내와 이용 상태 다시 보기'));
      homeBookmark.append(link);
      return;
    }
    const note=el('small','한 달 무료 풀이 다시 읽기');
    link.append(el('strong','연우의 신년운세 · '+mark.month+'월'),note);
    homeBookmark.append(link);
    window.TaekilReportCoupons?.previewPrice(note,price,'다시 읽기 · 전체 풀이 쿠폰가 {price}');
  }
  function saveBookmark(mark){
    if(!loggedIn()||!window.accountStore?.owner())return;
    if(mark)accountStore.setItem(bookmarkKey,JSON.stringify(mark));
    else accountStore.removeItem(bookmarkKey);
    drawBookmark();
  }
  // Count a stage only when its contents enter the reader. Releasing detached
  // nodes is important on account changes and repeated preview visits.
  const impressions=new Map();
  const exposure=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    for(const entry of entries){
      const target=entry.target,field=impressions.get(target);
      if(!field||!entry.isIntersecting||entry.intersectionRatio<.5||!active||!target.isConnected)continue;
      window.TaekilCampaign?.activity(field);
      exposure.unobserve(target);
      impressions.delete(target);
    }
  },{threshold:.5}):null;
  function trackVisible(target,field){
    if(!exposure||!target)return;
    impressions.set(target,field);
    exposure.observe(target);
  }
  new MutationObserver(()=>{
    for(const node of impressions.keys())if(!node.isConnected){
      exposure.unobserve(node);impressions.delete(node);
    }
  }).observe(content,{childList:true,subtree:true});
  // Reuse the published fictional passages. Only the selected topic changes,
  // never the month that the account has unlocked.
  let offerSelection=null;
  function bindOfferTopics(gallery,initial,onInterest){
    const passage=gallery.querySelector('.folio-passage');
    const note=gallery.querySelector('.purchase-folios-note');
    if(!passage||!note)return;
    // Only the fictional profile embedded on the public page is used here.
    // The original short quotations still work if the template is missing.
    let report;
    try{
      const embedded=document.getElementById('annualPublicExample')?.content.textContent;
      if(embedded)report=JSON.parse(embedded).report;
    }catch{}
    const rail=el('div',null,'annual-passage-topics');
    rail.setAttribute('role','group');
    rail.setAttribute('aria-label','윤슬의 예시에서 읽어 볼 주제');
    const focus=accountStore.snapshot();
    const labels=['3월','일','재물','관계','생활'];
    const topics=['',...trialTopics];
    const theme=el('p',null,'annual-passage-theme');
    const more=button('',()=>{
      if(!accountStore.current(focus)||!gallery.isConnected)return;
      const expand=more.getAttribute('aria-expanded')!=='true';
      more.setAttribute('aria-expanded',String(expand));
      more.textContent=expand?'예시 본문 접기':'예시 본문 더 읽기';
      passage.textContent=expand?state.full:state.quote;
    });
    more.classList.add('annual-passage-more');
    passage.id='annual-example-passage';
    more.setAttribute('aria-controls',passage.id);
    const state={report,rail,theme,more,spring:passage.textContent,onInterest};
    offerReaders.set(gallery,state);
    let counted=false;
    for(const [i,topic] of topics.entries()){
      const choice=button(labels[i],()=>{
        if(!accountStore.current(focus)||!gallery.isConnected||choice.getAttribute('aria-pressed')==='true')return;
        offerPassage(gallery,topic,false);
        offerSelection={focus,topic,initial};
        if(!counted){
          counted=true;
          window.TaekilCampaign?.activity('annualExcerpt');
        }
      });
      choice.value=topic;
      choice.setAttribute('aria-label',topic||'3월의 선택');
      rail.append(choice);
    }
    passage.setAttribute('aria-live','polite');
    passage.setAttribute('aria-atomic','true');
    passage.before(rail,theme);
    passage.after(more);
    const prior=offerSelection&&offerSelection.initial===initial&&accountStore.current(offerSelection.focus);
    offerPassage(gallery,prior?offerSelection.topic:initial,false);
  }
  function offerPassage(gallery,topic,interestChanged=true){
    if(!gallery||(topic!==''&&!Object.hasOwn(trialExamples,topic)))return;
    const example=trialExamples[topic];
    const passage=gallery.querySelector('.folio-passage'),note=gallery.querySelector('.purchase-folios-note');
    if(!passage||!note)return;
    const state=offerReaders.get(gallery);
    note.textContent='가상 인물 윤슬 · '+(example?example.area:'3월')+' 풀이 예시';
    passage.textContent=example?.excerpt||state?.spring||'';
    if(!state)return;
    const {report,rail,theme,more}=state;
    const chapter=example?report?.areas?.find(item=>item.title===example.area):report?.seasons?.find(item=>item.month===3);
    theme.textContent=chapter?.theme||'';
    theme.hidden=!theme.textContent;
    state.quote=passage.textContent;
    state.full=example?chapter?.reading:chapter?.reading&&chapter.reading+'\n\n'+state.quote;
    more.hidden=!state.full||state.full===state.quote;
    more.setAttribute('aria-expanded','false');
    more.textContent='예시 본문 더 읽기';
    for(const choice of rail.children)choice.setAttribute('aria-pressed',String(choice.value===topic));
    // Selecting an example never changes the reader's own birth topic.
    if(interestChanged){
      offerSelection=null;
      state.onInterest?.(topic);
    }
  }
  function trialCalendar(month,topic,action){
    const block=el('section',null,'annual-thread');
    const example=Object.hasOwn(trialExamples,topic)?trialExamples[topic]:null;
    const prompt=el('p',null,'thread-note');
    prompt.setAttribute('role','status');
    block.append(window.TaekilPaidPageSample.turn('newyear'),
      el('small','연우가 짚은 '+month+'월  ·  '+(example?topic:'한 달 풀이')));
    if(action)block.append(el('blockquote',action,'annual-thread-echo'));
    block.append(el('h3',example?.question||'다른 달에는 무엇부터 살펴볼까요?'));
    const months=el('div',null,'thread-months');
    months.setAttribute('role','group');
    months.setAttribute('aria-label','본편에서 비교할 달 고르기');
    const mark=bookmark();
    function select(n){
      const intro=block.parentElement?.querySelector('.annual-purchase-intro');
      if(intro)intro.textContent=annualComparison(month,n,example);
      for(const b of months.querySelectorAll('button:not(:disabled)'))
        b.setAttribute('aria-pressed',String(n===Number(b.value)));
      prompt.textContent=n?month+'월과 '+n+'월을 본편에서 나란히 읽을 수 있어요.':
        month+'월과 비교할 달을 하나 골라 보세요.';
    }
    const actor=accountStore.snapshot();
    for(let i=1;i<=12;i++){
      const b=button(i+'월',()=>{
        if(!accountStore.current(actor)||!block.isConnected)return;
        const n=b.getAttribute('aria-pressed')==='true'?null:i;
        select(n);
        saveBookmark({month,other:n,at:Date.now()});
        if(n)window.TaekilCampaign?.activity('annualCompare');
      });
      b.value=String(i);
      b.disabled=i===month;
      b.setAttribute('aria-label',i+'월'+(b.disabled?' 무료로 읽은 달':' 본편에서 비교할 달로 선택'));
      months.append(b);
    }
    select(mark?.month===month&&validMonth(mark.other)?mark.other:null);
    block.append(prompt,months,el('small',month+'월은 무료 · 나머지 열한 달과 두 달 비교는 유료 본편에서 읽을 수 있어요.','thread-key'));
    return block;
  }
  function purchaseChoices(headingTag,trialMonth=null,trialTopic=null,trialTitle=''){
    const example=trialMonth&&Object.hasOwn(trialExamples,trialTopic)?trialExamples[trialTopic]:null;
    const personal=!trialMonth&&personalRoute&&enteredMode==='trial'&&enteredProfile&&enteredBy===owner();
    const interest=example?trialTopic:personal&&trialTopics.includes(instagramTopic)?instagramTopic:'';
    const choices=el('section',null,'annual-purchase-choices report-access-folio');
    choices.id='annual-purchase-choices';
    choices.dataset.annualPurchaseTarget='';
    const heading=el(headingTag,example?'열두 달로 보는 내 '+example.interest:'나의 열두 달 이어 읽기');
    heading.id='annual-purchase-title';
    choices.setAttribute('aria-labelledby',heading.id);
    const length=el('p',null,'report-offer-length');
    length.append(el('strong','A4 기준 약 30쪽'),' · 한 해 총평과 열두 달 풀이');
    let summary='내 사주로 일과 돈, 관계와 생활을 짚고 마음에 걸리는 두 달을 나란히 비교해 보세요.';
    if(trialMonth){
      const mark=bookmark();
      const second=mark?.month===trialMonth&&validMonth(mark.other)&&mark.other!==trialMonth?mark.other:null;
      summary=annualComparison(trialMonth,second,example);
    }else if(personal)summary=interest?quickOffer(interest):'관심 있는 두 달을 골라, 내 사주에서 먼저 할 일과 미룰 일을 비교해요.';
    else if(readingPublicExample)summary='내 사주로 3월과 7월을 나란히 읽고, 언제 제안을 받아들일지 비교해요.';
    const introduction=el('p',summary,'annual-purchase-intro');
    const comparison=el('dl',null,'annual-offer-pair');
    const here=trialMonth?[trialMonth+'월 무료',trialTitle||(example?trialTopic:'내 사주로 읽은 한 달의 선택')]
      :readingPublicExample?['무료 예시','윤슬이 그림 값을 정한 3월부터 7월과 11월까지']
      :personal?['짧은 풀이',interest||'입력한 생년월일로 보는 올해의 흐름']:null;
    let currentReading;
    if(here){
      const line=(label,value)=>{const row=el('div');row.append(el('dt',label),value);comparison.append(row);};
      currentReading=el('dd',here[1]);
      line(here[0],currentReading);
      const full=el('dd');full.append(introduction);line('유료 본편',full);
      choices.append(heading,comparison,length);
    }else choices.append(heading,introduction,length);
    if(view.classList.contains('annual-personal-checkout'))appendConfirmedBirth(choices);
    const benefits=el('ul',null,'annual-offer-contents');
    for(const [label,description] of [
      ['일·돈·관계에서 꺼낼 말','내 사주에서 눈여겨볼 달을 따라, 새 역할을 맡거나 약속을 정할 때 어떻게 말하면 좋을지 읽어요.'],
      ['궁금한 두 달을 나란히',example?.comparison||'이직을 3월에 준비할지, 7월에 시작할지 고민된다면 두 달을 골라 보세요. 각 달에 먼저 해볼 일과 살펴볼 조건을 비교할 수 있어요.'],
      ['나에게 쓰는 엽서','열두 달 중 마음에 남은 달을 고르면 그달의 그림과 실천 문장이 펼쳐져요. 내 말로 다듬어 이 기기에 메모로 간직해 보세요.']
    ]){
      const item=el('li');
      item.append(el('strong',label),el('span',description));
      benefits.append(item);
    }
    const payment=el('p',null,'annual-choice-price');
    payment.append(el('strong',price.toLocaleString('ko-KR')+'원'),el('span','1회 결제 · 자동 갱신 없음'));
    window.TaekilReportCoupons?.previewPrice(payment.firstElementChild,price);
    const signedIn=loggedIn();
    const checkout=purchaseButton(annualCheckoutLabel(signedIn,interest),true);
    const gallery=window.TaekilPurchaseFolios('newyear');
    bindOfferTopics(gallery,interest,topic=>{
      if(!personal)return;
      currentReading.textContent=topic;
      checkout.textContent=annualCheckoutLabel(signedIn,topic);
    });
    const reviews=gallery.querySelector('report-reviews');
    const help=gallery.querySelector('.folio-help');
    choices.append(gallery);
    if(reviews){
      const board=el('div',null,'purchase-folios annual-review-rail');
      board.append(reviews);
      choices.append(board);
    }
    trackVisible(gallery.querySelector('ul'),'annualPages');
    trackVisible(payment,'annualPrice');
    const coupon=signedIn?annualCoupon():button('리포트 쿠폰 사용',signInForPurchase);
    coupon.classList.add('report-access-coupon');
    const steps=el('p',signedIn?'결제창에서 최종 금액 확인 후 승인해 주세요.':'로그인 후 결제창에서 최종 금액을 확인하세요.','annual-checkout-steps');
    steps.id='annual-checkout-steps';
    checkout.setAttribute('aria-describedby',steps.id);
    choices.append(payment,checkout,steps,pausedNotice());
    if(readingPublicExample){
      const links=el('div',null,'annual-access-links');
      const library=button('내 리포트 찾기',checkAnnualLibrary);
      library.classList.add('annual-check-library');
      links.append(coupon,library);
      choices.append(links);
    }else choices.append(coupon);
    choices.append(el('p','계정당 한 분 · 승인일부터 1년간 내 리포트에 보관','annual-keepsake'));
    if(!trialMonth&&!view.classList.contains('annual-personal-checkout'))
      choices.append(el('p','결제 후 생년월일을 확인해요. 출생 시간은 몰라도 돼요.','annual-keepsake'));
    if(help)choices.append(help);
    const details=el('details',null,'annual-inside');
    details.append(el('summary','내 리포트에서 할 수 있는 일'),benefits);
    choices.append(details);
    if(readingPublicExample){
      const trial=el('div',null,'annual-before-trial');
      const mark=bookmark();
      if(mark?.paid)trial.append(button('내 신년운세 확인하기',checkAnnualLibrary));
      else if(mark)trial.append(button('저장한 '+mark.month+'월 풀이 다시 읽기',()=>window.TaekilAnnualReader.startQuickTrial()));
      else trial.append(el('strong','내 사주로는 언제가 좋을까요?'),
        el('p',signedIn?'한 달 풀이는 계정당 한 번 무료예요. 이미 받았다면 저장된 풀이를 열어요.':'생일로 짧은 풀이를 먼저 보고, 로그인하면 내 한 달을 무료로 읽을 수 있어요. 계정당 한 번이에요.'),
        button(signedIn?'내 사주 한 달 무료 풀이':'내 생일로 먼저 보기',()=>window.TaekilAnnualReader.startQuickTrial()));
      choices.append(trial);
    }
    if(!signedIn)choices.append(el('p','쿠폰을 쓰거나 구매한 리포트를 다시 볼 때는 같은 계정으로 로그인해 주세요.','report-access-account'));
    return choices;
  }
  function pausedNotice() {
    const note = el('p', '신규 결제를 잠시 중단했습니다.', 'checkout-pause-note');
    note.setAttribute('data-checkout-paused', '');
    const wrap=document.createDocumentFragment();
    wrap.append(note,window.TaekilCheckout.statusNote());
    return wrap;
  }
  function clearOrderReturn(){
    const url=new URL(location.href);
    if(!url.searchParams.has('annualOrder'))return;
    url.searchParams.delete('annualOrder');
    history.replaceState(history.state,'',url);
  }
  function selectProfile(trial=false){
    view.classList.remove('has-report');
    stopProgress();content.style.minHeight='';content.replaceChildren();
    profiles=typeof getSajuVault==='function'?getSajuVault():[];
    try{
      const raw=JSON.parse(sessionStorage.getItem('taekilso_free_report_handoff_v1')||'null');
      const suggested=window.TaekilReportHandoff?.pending(raw,Date.now(),owner());
      if(suggested?.destination==='newyear')profiles=[{...suggested.profile,_fromFreeReport:true},...profiles];
    }catch(_){}
    restoreEntry();
    if(enteredProfile&&enteredBy===owner())profiles=[{...enteredProfile,_annualEntry:true},...profiles];
    content.append(el('h2',trial?'2027년, 내 사주에서 눈여겨볼 한 달':'어느 분의 한 해를 살펴볼까요?'),
      el('p',trial?'보고 싶은 주제를 고르면 연우가 내 사주를 바탕으로 한 달을 짚어줘요. 계정당 한 번 작성할 수 있어요.':'저장된 사주를 선택하거나 여기에서 생년월일을 직접 입력해 주세요. 계정당 한 분의 리포트로 보관되므로 작성 전에 정보를 확인해 주세요.','newyear-muted'));
    if(!trial)appendConfirmedBirth(content);
    const label=el('label','상담할 사주');label.htmlFor='newyearProfile';const select=el('select');select.id='newyearProfile';
    const fresh=el('option','+ 생년월일 직접 입력');fresh.value='new';select.append(fresh);
    profiles.forEach((p,i)=>{const o=el('option',`${p._annualEntry?'방금 입력한 사주':p._fromFreeReport?'무료 리포트에서 가져온 사주':p.name||'상담자'} · ${p.y}.${p.m}.${p.d} · ${p.calType==='lunar'?'음력':'양력'}${p.isLeap?' 윤달':''}`);o.value=String(i);select.append(o);});
    select.value=profiles.length?'0':'new';
    const form=el('div',null,'newyear-profile-form');
    const childPrivacy=el('p','만 14세 미만 아동 정보는 입력하지 마세요.','privacy-input-note');
    function field(title,input){const l=el('label',title);l.htmlFor=input.id;const wrap=el('div',null,'newyear-input-field');wrap.append(l,input);return wrap;}
    const name=el('input');name.type='text';name.id='newyearName';name.placeholder='이름 또는 호칭 (선택)';name.maxLength=20;name.autocomplete='off';
    const calendar=el('select');calendar.id='newyearCalendar';for(const [value,title]of [['solar','양력'],['lunar','음력']]){const o=el('option',title);o.value=value;calendar.append(o);}
    const dateGroup=el('div',null,'newyear-date-fields');
    function picker(id,title,start,end){const s=el('select');s.id=id;const first=el('option',title+' 선택');first.value='';s.append(first);for(let n=start;n<=end;n++){const o=el('option',n+title);o.value=String(n);s.append(o);}return s;}
    const year=picker('newyearYear','년',1900,new Date().getFullYear()),month=picker('newyearMonth','월',1,12),day=picker('newyearDay','일',1,31);
    dateGroup.append(field('출생연도',year),field('월',month),field('일',day));
    const leapLabel=el('label',null,'newyear-leap'),leap=el('input');leap.type='checkbox';leap.id='newyearLeap';leapLabel.append(leap,document.createTextNode('음력 윤달에 태어났어요'));leapLabel.hidden=true;
    const hour=el('select');hour.id='newyearHour';window.TaekilBirthTime.addOptions(hour);
    const gender=el('select');gender.id='newyearGender';for(const [value,title]of [['unknown','선택 안 함'],['female','여성'],['male','남성']]){const o=el('option',title);o.value=value;gender.append(o);}
    const extra=el('div',null,'newyear-extra-fields');extra.append(field('출생시간 (선택)',hour),field('성별 (선택)',gender));
    form.append(field('이름·호칭',name),field('달력 기준',calendar),dateGroup,leapLabel,extra,el('p','시간을 몰라도 리포트를 만들 수 있어요. 확인되지 않은 시주나 대운 시작 시점은 임의로 채우지 않습니다.','newyear-muted'));
    window.TaekilDateEntry?.mountParts(dateGroup,year,month,day,'신년 리포트 생년월일');
    if(!profiles[0]?._annualEntry&&draft&&draftOwner===owner()){select.value='new';name.value=draft.name||'';calendar.value=draft.calType||'solar';year.value=String(draft.y);month.value=String(draft.m);day.value=String(draft.d);leap.checked=!!draft.isLeap;hour.value=draft.hourValue||'unknown';gender.value=draft.gender||'unknown';}
    const topic=el('select');topic.id='newyearTrialTopic';
    for(const value of trialTopics){const option=el('option',value);option.value=value;topic.append(option);}
    const confirmedInstagram=trial&&instagramTopic&&profiles[0]?._annualEntry;
    if(confirmedInstagram)topic.value=instagramTopic;
    const confirmation=el('label',null,'newyear-confirm'),check=el('input'),confirmText=document.createTextNode(trial?'선택한 생년월일을 확인했어요.':'선택한 생년월일을 확인했습니다. 이 사주로 나만의 신년 리포트를 작성합니다.');check.type='checkbox';confirmation.append(check,confirmText);
    const error=el('p',null,'newyear-input-error');error.setAttribute('role','alert');
    const generate=button(trial?'내 한 달 풀이 받기':'연우의 2027 신년 리포트 작성하기',async()=>{
      if(generatingVersion===version||!check.checked)return;
      let profile;
      try{
        profile=select.value==='new'?{name:name.value.trim()||'나',y:Number(year.value),m:Number(month.value),d:Number(day.value),calType:calendar.value,isLeap:calendar.value==='lunar'&&leap.checked,hourValue:hour.value,gender:gender.value}:profiles[Number(select.value)];
        checkedBirth(profile);
      }catch(e){error.textContent=e.message;check.checked=false;generate.disabled=true;return;}
      const actor=owner(),accountToken=window.accountStore.snapshot(),requestVersion=++version;
      generatingVersion=requestVersion;generate.disabled=true;
      try {
        let consent;
        try{consent=await window.TaekilPrivacy?.confirmAI(content);}catch(_){consent=false;}
        if (!consent || !check.checked || actor!==owner() || !window.accountStore.current(accountToken) || requestVersion!==version || !active) {
          generate.disabled=!check.checked;return;
        }
        if(!trial&&select.value==='new'){draft={...profile};draftOwner=actor;}select.disabled=true;check.disabled=true;topic.disabled=true;
        if(trial){
          if(confirmedInstagram&&instagramAdEntry){
            try{sessionStorage.setItem('taekilso_ig_annual_trial_owner',actor);}catch{}
          }
          message('연우가 내 사주와 2027년 월운을 비교하고 있어요.');
          showProgress(Date.now(),true);
          const data=await request('generate',profile,{topic:topic.value},'newyear-trial');
          if(actor===owner()&&requestVersion===version&&active)await renderTrial(data);
          return;
        }
        message('선택한 사주로 신년 리포트를 작성하고 있습니다.');showProgress(Date.now());
        const data=await request('generate',profile);
        if(actor===owner()&&requestVersion===version&&active)render(data);
      }catch(e){
        if(actor!==owner()||requestVersion!==version||!active)return;
        if(trial){
          stopProgress();message(e.message);
          content.replaceChildren(trialRefresh(),exitTrial());reveal(status);
          return;
        }
        // A slow client connection must not hide a report already saved by the server.
        try{const data=await request('status');if(actor===owner()&&requestVersion===version&&active&&(data.status==='ready'||data.status==='pending')){render(data);return;}}catch(_){}
        if(actor!==owner()||requestVersion!==version||!active)return;
        stopProgress();selectProfile();message(e.message||'리포트를 마치지 못했어요. 다시 작성해 주세요. 추가 결제나 일반 질문 차감은 없습니다.');
      }finally{if(generatingVersion===requestVersion)generatingVersion=null;}
    },true);
    generate.disabled=true;
    check.addEventListener('change',()=>{
      generate.disabled=!check.checked;
      error.textContent='';
      if(check.checked)window.TaekilNextAction?.(generate);
    });
    function reset(){check.checked=false;generate.disabled=true;error.textContent='';form.hidden=select.value!=='new';leapLabel.hidden=calendar.value!=='lunar';if(calendar.value!=='lunar')leap.checked=false;}
    select.addEventListener('change',reset);form.addEventListener('input',reset);form.addEventListener('change',reset);reset();
    if(confirmedInstagram){
      check.checked=true;generate.disabled=false;
      confirmation.hidden=true;
      select.addEventListener('change',()=>{confirmation.hidden=false;},{once:true});
    }
    content.append(label,select,childPrivacy,form);
    if(trial)content.append(field('보고 싶은 주제',topic));
    content.append(confirmation,error,generate);
    if(trial)content.append(exitTrial());
    else content.append(el('p','리포트 작성은 일반 질문 횟수에서 차감하지 않습니다. 작성 후에는 같은 계정에서 다시 읽을 수 있어요.','newyear-muted'));
    if(confirmedInstagram&&continueInstagramTrial){
      continueInstagramTrial=false;
      const expected=version;
      queueMicrotask(()=>{if(active&&version===expected&&generate.isConnected)generate.click();});
    }
  }

  async function openFullAccount(showOwnership=false){
    intakeMode(false);
    const actor=accountStore.snapshot();
    if(purchaseVersion===version)return;
    trialOpen=false;clearTimeout(timer);++version;
    const pending=load();
    const expected=version;
    jumpToAccount();
    await pending;
    if(!active||version!==expected||!accountStore.current(actor))return;
    if(content.querySelector('.annual-report-cover'))return;
    if(showOwnership){revealLibraryStatus();return;}
    const target=content.querySelector('.newyear-progress,h2')||status;
    reveal(target);
  }
  // History stores only an opaque key. Coordinates live in this account's
  // current document and cannot restore a different account's trial.
  const places=new Map();
  let visit=0;
  const readingY=()=>view.classList.contains('annual-dock-layout')?reader.scrollTop:window.scrollY;
  function rememberPlace(offer=false){
    if(!active||(!readingPublicExample&&!content.querySelector('.annual-trial-reading')))return;
    const y=readingY();
    const target=content.querySelector('[data-annual-purchase-target]');
    if(offer&&(!target||target.getBoundingClientRect().top<=(topBar?.getBoundingClientRect().bottom||0)+16))return;
    const key=++visit;
    try{
      const state={...history.state,annualPlace:key};
      delete state.annualOffer;
      history.replaceState(state,'');
      places.set(key,{actor:accountStore.snapshot(),y,at:Date.now(),url:location.href});
      if(places.size>12)places.delete(places.keys().next().value);
      if(offer)history.pushState({...state,annualOffer:true},'');
    }catch{}
  }
  window.addEventListener('popstate',event=>{
    const mark=places.get(event.state?.annualPlace);
    if(!mark||mark.url!==location.href||Date.now()-mark.at>900000)return;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(!active||mark.url!==location.href||!accountStore.current(mark.actor)||
        (!readingPublicExample&&!content.querySelector('.annual-trial-reading')))return;
      if(event.state?.annualOffer){void revealPurchaseDestination();return;}
      const scroller=view.classList.contains('annual-dock-layout')?reader:window;
      scroller.scrollTo({top:mark.y,behavior:'instant'});
    }));
  });
  async function revealPurchaseDestination(){
    const choices=content.querySelector('[data-annual-purchase-target]');
    const target=choices||content.querySelector('.annual-report-cover,.annual-pending-methods,.newyear-progress')||account;
    const focus=target.querySelector('h1,h2,h3')||status;
    if(!choices){reveal(target,focus);return;}
    // On a short screen the first tap opens the sample. A second tap must
    // reach the price and payment action even if the text has been enlarged.
    const offerBox=choices.getBoundingClientRect();
    const topEdge=topBar?.getBoundingClientRect().bottom||0;
    const priceLine=choices.querySelector('.annual-choice-price');
    if(priceLine&&offerBox.top<=topEdge+12&&priceLine.getBoundingClientRect().top>topEdge+12){
      reveal(priceLine,priceLine);
      return;
    }
    const actor=accountStore.snapshot(),generation=version;
    await window.TaekilAnnualExampleReady?.();
    if(!active||generation!==version||!target.isConnected||!accountStore.current(actor))return;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    reveal(target,focus,reduced?'instant':'smooth');
  }
  function openPurchaseEntry(){
    if(!active)return;
    if(loadingVersion===version){revealPurchaseWhenReady=true;return;}
    if(content.querySelector('[data-annual-purchase-target]')){rememberPlace(true);void revealPurchaseDestination();return;}
    if(trialOpen){
      const offer=content.querySelector('.annual-trial-offer:not([hidden])');
      if(offer)reveal(offer,offer.querySelector('h3,button'));
      else void openFullAccount();
      return;
    }
    if(!content.firstElementChild){
      revealPurchaseWhenReady=true;
      message('리포트 이용 상태를 확인하고 있어요.');
      void load();
      return;
    }
    revealPurchaseDestination();
  }
  function exitTrial(){
    return button('신년운세 전체 보기',openFullAccount);
  }
  function trialRefresh(){return button('작성 상태 다시 확인',openTrial);}
  let trialBookLoad,trialBookAttempt=0;
  function loadTrialBook(){
    if(!trialBookLoad){
      // Browsers can cache a failed import for the life of the page.
      const edition='?v=season-dialogue-1'+(trialBookAttempt?'&retry='+trialBookAttempt:'');
      const context=window.TaekilAnnualTrialContext?Promise.resolve():import('/annual-trial-context.js'+edition);
      trialBookLoad=context.then(()=>import('/annual-trial-reader.js'+edition))
        .catch(()=>{trialBookLoad=null;trialBookAttempt++;});
    }
    return trialBookLoad;
  }
  async function trialChapters(r){
    let timeout;
    try{
      // Keep the saved reading and its purchase choices available on slow connections.
      await Promise.race([loadTrialBook(),new Promise(resolve=>{timeout=setTimeout(resolve,4500);})]);
      return window.TaekilAnnualTrialReader?.build(r)??null;
    }catch{return null;}
    finally{clearTimeout(timeout);}
  }
  function appendTrialReflection(article,topic){
    const prompts={
      '연애·결혼':[
        ['어떤 순간에 상대와 한결 가까워졌다고 느끼나요?',
          '오래 이야기를 나눈 저녁과 말없이 나란히 걸었던 오후를 떠올려 보세요. 어느 쪽에서 내 모습을 더 편하게 보여줄 수 있었나요?'],
        ['다음 만남에서 먼저 알려주고 싶은 내 취향은 무엇인가요?',
          '장소를 고른다면 “어디든 좋아요” 대신 “이번엔 천천히 이야기할 수 있는 곳이 좋아요”라고 말해볼 수 있어요. 내 마음에 맞는 표현 하나면 충분해요.']
      ],
      '수입·자산':[
        ['같은 10만 원이라면, 한 번 더 받는 것과 매달 나갈 돈을 줄이는 것 중 지금 더 반가운 쪽은 어디인가요?',
          '당장 마련하고 싶은 돈이 있다면 한 번 들어올 금액을, 매달 여유를 남기고 싶다면 다음 달에도 줄어들 비용을 기준으로 생각해 보세요.'],
        ['다시 내 돈을 써도 아깝지 않을 한 가지는 무엇인가요?',
          '최근 산 물건이나 다녀온 곳 중 하나를 골라 보세요. 자주 써서 좋았는지, 단 한 번이어도 오래 기억에 남아서 좋았는지에 따라 내게 가치 있는 지출의 기준이 달라져요.']
      ],
      '직업·사업':[
        ['다음 일에서도 기꺼이 한 번 더 맡고 싶은 과정은 무엇인가요?',
          '아이디어를 냈을 때, 엉킨 문제를 풀었을 때, 완성한 것을 누군가에게 설명했을 때를 나란히 떠올려 보세요. 성과가 크지 않았어도 다시 해보고 싶은 일이 실마리가 돼요.'],
        ['새 역할을 고를 수 있다면, 그 일을 하는 사람에게 무엇부터 묻고 싶나요?',
          '맡을 범위가 궁금하다면 “어디까지 직접 결정하세요?”가, 일하는 속도가 중요하다면 “보통 하루는 어떻게 흘러가요?”가 더 잘 맞는 질문이에요.']
      ],
      '가족·건강관리':[
        ['가까운 사람을 챙길 때 내가 편하게 이어갈 수 있는 방식은 무엇인가요?',
          '한 번 긴 시간을 내서 함께하는 일과 정해둔 요일에 짧게 안부를 나누는 일을 떠올려 보세요. 어느 쪽이 상대와 나 모두에게 편할까요?'],
        ['하루를 편안하게 마쳤던 날, 저녁의 마지막 한 시간은 어땠나요?',
          '혼자 조용히 지낼 때 마음이 놓였는지, 반가운 사람과 하루 이야기를 나눌 때 편해졌는지 떠올려 보세요. 편했던 장면 하나를 다음 주 저녁에도 남겨둘 수 있어요.']
      ]
    };
    if(!Object.hasOwn(prompts,topic))return;
    const section=el('section',null,'annual-trial-reflection');
    const title=el('h3','내 상황에 대입해 보기'),list=el('dl');
    title.id='annual-trial-reflection-title';section.setAttribute('aria-labelledby',title.id);
    for(const [question,guide] of prompts[topic])list.append(el('dt',question),el('dd',guide));
    section.append(title,list);article.append(section);
  }
  function trialArticle(r,chapters,month){
    const article=el('article',null,'annual-trial-reading');
    const header=el('header',null,'annual-trial-opening'),title=el('h2',r.title||'나의 한 달 풀이');
    title.id='annual-trial-title';article.setAttribute('aria-labelledby',title.id);
    if(r.topic)header.append(el('p',r.topic,'annual-rubric'));
    if(month)header.append(el('p',month+'월','annual-trial-month'));
    header.append(title);article.append(header);
    const period=r.period||{};
    const span=readingWindow(period);
    if(span)header.append(el('p',span,'annual-trial-window'));
    const namedPair=value=>{
      const pair=window.TaekilReportGuide?.readGanZhi(value);
      return pair?pair.name+'('+pair.hanja+')':value;
    };
    const facts=[r.pillars?.day&&'내 일주 '+namedPair(r.pillars.day),period.monthGanZhi&&'절기 월운 '+namedPair(period.monthGanZhi),r.evidence].filter(Boolean);
    if(facts.length||r.action){
      const notes=el('dl',null,'annual-trial-notes');
      if(facts.length)notes.append(el('dt','사주에서 본 근거'),el('dd',facts.join(' · ')));
      if(r.action)notes.append(el('dt','이달에 해볼 일'),el('dd',r.action));
      header.append(notes);
    }

    const film=window.TaekilReportArt('yeonwoo',true);
    film.classList.add('annual-trial-film');
    film.dataset.filmSrc='/assets/yeonwoo-reading.mp4';
    film.setAttribute('data-play-once','');
    film.querySelector('img').src='/assets/yeonwoo-reading.jpg';
    const intro=el('section',null,'annual-trial-intro');
    if(r.reading){
      const introTitle=el('h3',month?month+'월, 이렇게 읽었어요':'이달의 풀이');
      introTitle.id='annual-trial-intro-title';
      intro.setAttribute('aria-labelledby',introTitle.id);
      intro.append(introTitle);
      appendReading(intro,r.reading);
    }
    article.append(intro,film);
    const book=el('div');article.append(book);
    appendTrialReflection(article,r.topic);
    if(chapters===null&&r.pillars?.day&&period.monthGanZhi){
      const retry=el('button','상세 풀이 불러오기','annual-trial-retry');retry.type='button';
      const note=el('p','상세 풀이를 아직 불러오지 못했어요.','annual-trial-retry-note');
      note.setAttribute('role','status');book.append(note,retry);
      retry.addEventListener('click',async()=>{
        retry.disabled=true;note.textContent='상세 풀이를 펼치고 있어요.';
        const actor=accountStore.snapshot(),expected=version,next=await trialChapters(r);
        if(!article.isConnected||!active||!trialOpen||expected!==version||!accountStore.current(actor))return;
        if(next===null){retry.disabled=false;note.textContent='연결을 확인한 뒤 다시 눌러 주세요.';return;}
        if(!next.length){retry.remove();note.textContent='이 기록에는 위의 한 달 풀이가 저장돼 있어요.';return;}
        retry.remove();note.remove();
        appendTrialChapters(book,next);
        const start=article.querySelector('.annual-trial-case,.annual-trial-index');reveal(start,start.querySelector('h3'));
      });
    }else if(chapters?.length)appendTrialChapters(book,chapters);
    return article;
  }
  function trialIllustration(asset,description,caption,closing=false){
    const figure=el('figure',null,closing?'trial-panels trial-finale':'trial-panels');
    const art=el('img');
    art.loading='lazy';art.decoding='async';art.alt=description;
    art.addEventListener('error',()=>{art.remove();figure.classList.add('without-art');},{once:true});
    art.src='/assets/'+asset+'.webp';
    figure.append(art,el('figcaption',closing?caption:'“'+caption+'”'));
    return figure;
  }
  function appendTrialScene(page,scene){
    const {strip,choices}=scene;
    appendReading(page,scene.paragraphs[0]);
    if(strip){
      page.append(trialIllustration(strip.art,strip.alt,strip.line),el('p',strip.pause,'trial-crossroads'));
    }else page.append(window.TaekilAnnualLayout.seasonPlate());
    // Only the fictional scene changes. The saved reading and its dates stay in place.
    const paths=el('div',null,'trial-paths');
    const answers=el('div',null,'trial-outcomes');
    if(strip){
      paths.setAttribute('role','group');
      paths.setAttribute('aria-label','두 가지 결말 번갈아 읽기');
      answers.setAttribute('aria-live','polite');
      answers.setAttribute('aria-relevant','additions text');
      page.append(el('p','두 가지 결말을 번갈아 읽어보세요.','trial-path-guide'),paths);
    }
    page.append(answers);
    const guides=[];
    choices.forEach((choice,i)=>{
      const section=el('section',null,'annual-case-section');
      const heading=el('h4',choice.title);
      section.append(heading);
      if(strip){
        const turn=strip.turns[i];
        const control=el('button',turn.label);
        control.type='button';
        section.id='annual-trial-path-'+i;
        section.hidden=i!==0;
        control.setAttribute('aria-controls',section.id);
        control.setAttribute('aria-pressed',String(!section.hidden));
        control.addEventListener('click',()=>{
          for(const item of paths.children)item.setAttribute('aria-pressed',String(item===control));
          for(const item of answers.children)item.hidden=item!==section;
          guides.forEach((route,index)=>{route.hidden=index!==i;});
        });
        paths.append(control);
        section.prepend(el('blockquote','“'+turn.quote+'”'),el('p',turn.outcome,'trial-crossroads'));
      }
      for(const paragraph of choice.paragraphs)appendReading(section,paragraph);
      answers.append(section);
    });
    if(strip)page.append(trialIllustration(strip.end,strip.endAlt,strip.endLine,true));
    const insight=el('h4','연우가 짚은 두 시기','trial-path-reading');
    page.append(insight);
    // Keep older in-memory readers usable when the site is updated between visits.
    if(!strip||!scene.timeline){
      appendReading(page,scene.paragraphs[1]);
      appendReading(page,scene.closing);
      return;
    }
    const guide=el('div',null,'trial-season-guide');
    guide.id='annual-trial-seasons';
    guide.append(el('p',scene.timeline.boundary+' 기준 · 한국시간','trial-season-date'));
    for(const [i,turn] of strip.turns.entries()){
      const path=el('section',null,'trial-season-route');
      path.hidden=i!==0;
      const label=el('h5','‘'+turn.label+'’ 편');
      path.id='annual-trial-seasons-'+i;
      const button=paths.children[i];
      button.setAttribute('aria-controls',answers.children[i].id+' '+path.id);
      path.append(label);
      const list=el('dl');
      for(const period of scene.timeline.periods){
        const term=el('dt',period.label);
        term.append(el('span',period.basis));
        list.append(term,el('dd',period.prompts[i]));
      }
      path.append(list);
      guides.push(path);
      guide.append(path);
    }
    page.append(guide);
  }
  function appendTrialChapters(article,chapters){
    const index=el('nav',null,'annual-trial-index'),indexTitle=el('h3','이달의 목차');
    indexTitle.id='annual-trial-index-title';indexTitle.tabIndex=-1;
    index.setAttribute('aria-labelledby',indexTitle.id);
    const list=el('ol');
    index.append(indexTitle,list);
    article.append(index);
    function register(page,heading,chapter={}){
      const item=el('li'),jump=el('button');
      jump.type='button';jump.setAttribute('aria-controls',heading.id);
      if(chapter.starts){
        const timing=chapter.starts+(chapter.starts.endsWith('분')?' 무렵':'부터')+(chapter.selected?' · 첫 풀이의 시기':'');
        jump.append(el('span',timing,'trial-timing'));
      }
      jump.append(el('span',heading.textContent));
      jump.addEventListener('click',()=>{
        index.querySelector('[aria-current]')?.removeAttribute('aria-current');
        jump.setAttribute('aria-current','location');
        reveal(page,heading);
      });
      item.append(jump);list.append(item);
      const line=el('div',null,'trial-chapter-line');
      const number=String(list.children.length).padStart(2,'0');
      line.append(el('span',number+'  ·  '+(chapter.label||'나의 질문')));
      const back=el('button','목차');
      back.type='button';back.setAttribute('aria-controls',indexTitle.id);
      back.setAttribute('aria-label','이달의 목차로 돌아가기');
      back.addEventListener('click',()=>reveal(index,indexTitle));
      line.append(back);heading.before(line);
    }
    const scene=chapters.find(chapter=>chapter.type==='choice-case');
    if(scene){
      const page=el('section',null,'annual-trial-chapter annual-trial-case'),heading=el('h3',scene.title);
      heading.id='annual-trial-case-title';heading.tabIndex=-1;page.setAttribute('aria-labelledby',heading.id);
      page.append(heading);register(page,heading,scene);
      appendTrialScene(page,scene);article.append(page);
    }
    chapters.filter(chapter=>chapter!==scene).forEach((chapter,i)=>{
      const page=el('section',null,'annual-trial-chapter'),heading=el('h3',chapter.title);
      heading.id='annual-trial-chapter-'+(i+1);heading.tabIndex=-1;
      page.setAttribute('aria-labelledby',heading.id);
      page.append(heading);register(page,heading,chapter);
      for(const paragraph of chapter.paragraphs)appendReading(page,paragraph);
      if(chapter.basis){
        const note=el('details',null,'annual-trial-basis');
        note.append(el('summary','이렇게 읽은 근거'),el('p',chapter.basis));page.append(note);
      }
      article.append(page);
    });
    const reflection=article.parentElement.querySelector('.annual-trial-reflection');
    if(reflection)register(reflection,reflection.querySelector('h3'));
  }
  async function renderTrial(data,completed=false,previewFirst=false){
    if(data.access||data.paymentCheckRequired||['pending','review'].includes(data.paymentState))intakeMode(false);
    lastStatusAt=Date.now();
    clearTimeout(timer);
    if(data.status==='ready'&&data.result){
      if(!completed && progressView?.bar.isConnected){finishProgress(data,true);return;}
      // A returning member may be previewing a different birthday or topic.
      // Only replace the short reading with their saved month on explicit request.
      continueInstagramTrial=false;
      if(previewFirst&&instagramTopic&&!entryReading.hidden){
        const topic=trialTopics.includes(data.result.topic)?'‘'+data.result.topic+'’ ':'';
        entryReading.querySelector('.annual-entry-next-note').textContent=
          '이 계정은 무료 풀이를 이미 받으셨어요. 이전에 저장한 '+topic+'풀이를 다시 읽을 수 있어요.';
        entryNext.textContent='저장된 한 달 풀이 보기';
        message('');
        return;
      }
      const actor=accountStore.snapshot(),expected=version;
      const r=data.result;
      const chapters=await trialChapters(r);
      if(!active||!trialOpen||expected!==version||!accountStore.current(actor))return;
      try{
        if(owner()&&sessionStorage.getItem('taekilso_ig_annual_trial_owner')===owner()){
          instagramEvent('igAnnualTrial');
          sessionStorage.removeItem('taekilso_ig_annual_trial_owner');
        }
      }catch{}
      stopProgress();
      entryReading.hidden=true;
      view.classList.remove('has-entry-reading');
      message(completed?'나의 2027 신년운세 · 한 달 체험':'이 계정에 저장된 한 달 무료풀이');
      const month=Number(r.month);
      const selectedMonth=Number.isInteger(month)&&month>=1&&month<=12?month:null;
      const result=trialArticle(r,chapters,selectedMonth);
      if(trialTopics.includes(r.topic)){
        result.dataset.offerTopic=r.topic;
        lastTrialInterest={actor,topic:r.topic};
      }
      const offer=el('section',null,'annual-trial-offer');
      offer.id='annual-trial-offer';
      offer.hidden=true;
      content.replaceChildren(result,offer);
      trackVisible(result.querySelector('.annual-trial-opening h2'),'annualTrialRead');
      // This measures visibility of the last lines, not a claim that every page was read.
      const end=result.querySelector('.annual-trial-reflection dd:last-child')||
        result.querySelector('.annual-trial-chapter:last-of-type p:last-of-type');
      if(end)trackVisible(end,'annualTrialEnd');
      reveal(result,result.querySelector('h2'));
      void request('status').then(saved=>{
        if(!offer.isConnected||!accountStore.current(actor)||purchaseVersion===version)return;
        if(saved.access||saved.status==='ready'){
          markPurchased();
          offer.replaceChildren(button('내 신년운세 전체 열기',openFullAccount,true));
        }
        else if(saved.paymentCheckRequired||['pending','review'].includes(saved.paymentState)){
          offer.replaceChildren(button('결제 상태 확인하기',openFullAccount));
        }
        else {
          if(selectedMonth){
            const previous=bookmark();
            saveBookmark({month:selectedMonth,at:Date.now(),other:previous?.month===selectedMonth?previous.other:null,offerAt:previous?.offerAt});
            offer.append(trialCalendar(selectedMonth,r.topic,r.action));
          }
          offer.append(purchaseChoices('h3',selectedMonth,r.topic,r.title));
        }
        offer.hidden=false;
      }).catch(()=>{
        if(!offer.isConnected||!accountStore.current(actor))return;
        offer.replaceChildren(button('내 리포트 확인하기',openFullAccount));offer.hidden=false;
      });
      return;
    }
    if(data.status==='pending'){
      message('연우가 풀이를 작성하고 있어요.');
      showProgress(progressStarted||Date.now(),true);
      timer=setTimeout(()=>{if(active&&trialOpen)void openTrial(true);},4000);
      return;
    }
    stopProgress();
    if(data.status==='closed'||data.status==='monthly-limit'){
      message(data.status==='monthly-limit'?'이번 달 무료 체험 접수가 모두 찼어요. 다음 달에 다시 신청할 수 있어요.':'한 달 체험 접수가 마감됐어요.');
      content.replaceChildren(exitTrial());reveal(status);
      return;
    }
    saveBookmark(null);
    message('계정당 1회 무료 체험');
    selectProfile(true);
    if(entryReading.hidden)reveal(content.querySelector('h2'));
    else scrollReaderToTop();
  }
  async function openTrial(poll=false,previewFirst=false){
    readingPublicExample=false;
    intakeMode(false);
    if(!active||generatingVersion===version)return;
    revealPurchaseWhenReady=false;
    trialOpen=true;view.classList.add('is-trial');
    clearTimeout(timer);
    if(poll!==true){
      stopProgress();view.classList.remove('has-report');content.style.minHeight='';content.replaceChildren();
    }
    const token=++version;
    if(!loggedIn()){
      message('로그인하고 나의 한 달 풀이를 받아보세요.');
      content.replaceChildren(button('로그인하고 한 달 체험하기',()=>signInFrom(trialLoginKey),true),exitTrial());
      if(entryReading.hidden)reveal(status);
      return;
    }
    void loadTrialBook();
    if(poll!==true){message('한 달 체험 이용 상태를 확인하고 있어요.');if(entryReading.hidden)reveal(status);}
    try{
      const data=await request('status',null,{},'newyear-trial');
      if(active&&token===version)await renderTrial(data,false,previewFirst);
    }catch(e){
      if(active&&token===version){stopProgress();message(e.message);content.replaceChildren(trialRefresh(),exitTrial());reveal(status);}
    }
  }

  function appendReading(target,text){
    if(typeof text!=='string'||!text.trim())return;
    for(const paragraph of window.TaekilAnnualLayout.paragraphs(text))target.append(el('p',paragraph));
  }
  function appendFieldReading(target,reading){
    if(typeof reading!=='string'||!reading.trim())return;
    const paragraphs=window.TaekilAnnualLayout.paragraphs(reading);
    const firstAnalysis=paragraphs.findIndex(paragraph=>
      !/^(?:전통 명리에서|.{0,30}계산되어 있어요)/.test(paragraph)
    );
    const leadIndex=Math.max(0,firstAnalysis);
    const [first]=paragraphs.splice(leadIndex,1);
    if(!first)return;
    const sentence=first.match(/^.+?[.!?。](?=\s|$)/su)?.[0]||first;
    const lead=el('aside',null,'annual-field-lead');
    lead.append(el('strong','핵심 풀이'),el('p',sentence));
    target.append(lead);
    const rest=first.slice(sentence.length).trim();
    if(rest)paragraphs.splice(leadIndex,0,rest);
    for(const paragraph of paragraphs)target.append(el('p',paragraph));
  }
  function appendCalculationNote(target,text){
    if(!text)return;
    const note=el('details',null,'newyear-calculation-note');
    note.append(el('summary','이 풀이의 계산 근거'));
    appendReading(note,text);
    target.append(note);
  }
  function section(title,text){const s=el('section',null,'newyear-report-section report-sheet');s.append(el('h2',title));appendReading(s,text);return s;}
  function readingGuide(data){
    const {chart,chapter,comparison,explainer,readGanZhi}=window.TaekilReportGuide;
    const guide=el('div',null,'report-pillar-guide annual-report-guide');
    const pillars=data.calculation?.pillars;
    if(!pillars||!Object.values(pillars).some(pair=>readGanZhi(pair)))return null;
    const first=chart({pillars,hourKnown:!!data.profile?.hourValue&&data.profile.hourValue!=='unknown'});
    const second=chapter(2,'같은 2027년인데 풀이가 다른 이유','태어난 네 기둥을 ‘원국’, 해마다 바뀌는 글자를 ‘세운’, 달마다 바뀌는 글자를 ‘월운’이라고 해요. 연우는 먼저 내 사주에 있는 글자와 올해의 글자를 비교하고, 이어서 달이 바뀔 때 무엇을 눈여겨볼지 풀어드려요.');
    const day=readGanZhi(pillars.day);
    const annual=readGanZhi(data.calculation.annual?.ganZhi);
    if(day&&annual)second.append(comparison([
      ['나를 읽는 첫 글자',day.stem+'('+day.hanja[0]+')'],
      ['입춘부터 시작하는 올해의 세운',annual.name+'('+annual.hanja+')']
    ]));
    second.append(explainer('같은 2027년이라도 내 일간에 따라 짚어볼 주제가 달라져요. 월별 풀이를 읽을 때는 달력의 날짜도 함께 봐주세요. 예를 들어 2월 초라도 입춘 전이라면 사주에서는 아직 앞 해에 속해요.'));
    guide.append(first,second);
    return guide;
  }
  function focusReportHeading(heading){
    heading.focus({preventScroll:true});
    heading.scrollIntoView({block:'start',behavior:'instant'});
  }
  function monthTransition(segments){
    if(segments?.length!==2)return null;
    const before=window.TaekilReportGuide.readGanZhi(segments[0].monthGanZhi);
    const after=window.TaekilReportGuide.readGanZhi(segments[1].monthGanZhi);
    const date=segments[1].from?.match(/^(\d{4})-(\d{2})-(\d{2})[ T]/);
    if(!date||!before||!after||before.name===after.name)return null;
    const line=el('p',null,'annual-month-transition');
    const day=el('time',Number(date[2])+'월 '+Number(date[3])+'일');
    day.dateTime=date[0].trim().slice(0,10);
    line.append(day,' · '+before.name+'월에서 '+after.name+'월로');
    return line;
  }
  function readingWindow(period){
    const parts=value=>typeof value==='string'&&/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}:\d{2}(?::\d{2})?)/.exec(value);
    const from=parts(period?.from),end=parts(period?.untilExclusive);
    if(!from||!end)return '';
    const date=m=>Number(m[2])+'월 '+Number(m[3])+'일';
    return date(from)+' '+from[4]+'부터 '+(from[1]!==end[1]?end[1]+'년 ':'')+
      date(end)+' '+end[4]+' 직전까지 (한국시간)';
  }
  function sharedMonthAdvice(areas){
    const months=new Map(areas.map(area=>[area.title,area.windows?.[0]?.month]));
    const pairs=[
      ['직업·사업','수입·자산','새 일을 제안받으면 “기존 일 중 무엇을 내려놓을까요?”부터 물어보세요. 새로 받는 몫이 늘어도 두 일을 계속 떠안으면 시간당 대가는 줄어들어요.'],
      ['수입·자산','부동산·이사','이사를 준비한다면 돈이 들어올 날과 잔금을 내야 할 날을 달력에 함께 적으세요. 액수가 맞아도 며칠 차이로 손이 묶여요.'],
      ['연애·결혼','직업·사업','일정이 바뀔 때 먼저 지킬 약속을 하나 고르세요. 늦게 끝나는 날에도 함께할 수 있는 시간을 정해 두는 게 무리한 약속보다 오래가요.'],
      ['연애·결혼','부동산·이사','함께 살 곳을 고른다면 각자 가장 늦게 귀가하는 날을 기준으로 길을 걸어 보세요. 집을 보는 날엔 몰랐던 부담이 보여요.'],
      ['가족·건강관리','직업·사업','일을 더 맡기 전에 집에서 내 손이 꼭 필요한 시간을 먼저 비워 두세요. 그 시간이 자꾸 밀린다면 맡을 일의 범위를 줄여야 해요.'],
      ['가족·건강관리','수입·자산','가족을 위해 돈을 보탤 일이 있다면 이번 한 번인지 매달인지부터 정하세요. 처음에 말을 아끼면 다음 달에도 내 몫이 되기 쉬워요.'],
      ['연애·결혼','수입·자산','둘이 함께 돈을 쓴다면 한 사람만 무리해서 맞춘 적이 없는지 물어보세요. 다음에도 편히 낼 수 있는 액수가 두 사람에게 맞는 기준이에요.']
    ];
    for(const [a,b,advice] of pairs){
      const m=months.get(a);
      if(Number.isInteger(m)&&m>=1&&m<=12&&m===months.get(b))
        return a+(a==='가족·건강관리'?'와 ':'과 ')+b+' 두 분야에서 '+m+'월이 겹쳐요. '+advice;
    }
    return '';
  }

  function decisionGuide(guide,year,monthHeadings){
    const focus=section('분야별로 먼저 살펴볼 시기',year+'년 달력에서 각 분야와 맞닿는 전통적 풀이가 겹치는 구간을 골랐어요. 실제 사건이 일어날 날짜나 확률을 뜻하지 않아요.');
    if(guide.brief)focus.append(el('p','해당 분야의 십성을 먼저 보고, 확인된 원국과 월운에 합·충이나 같은 지지가 겹치는지도 반영했어요. 충은 조정할 일이 있는지 살펴볼 단서예요.'));
    const shared=sharedMonthAdvice(guide.areas);
    if(shared)focus.append(el('p',shared));
    for(const item of guide.areas){
      const detail=el('details',null,'newyear-calculation-note');
      const first=item.windows[0];
      detail.append(el('summary',item.title+(first?' · '+first.month+'월 먼저 보기':'')));
      const windows=el('ol',null,'newyear-focus-list');
      for(const part of item.windows){
        const row=el('li');
        row.append(el('strong',part.month+'월 · '+part.theme),el('p',[part.basis,...(part.links||[])].join(' · ')));
        const span=readingWindow(part);
        if(span)row.append(el('p',span,'annual-reading-window'));
        const jump=el('button',part.month+'월 본문 읽기','annual-month-reference');
        jump.type='button';
        jump.setAttribute('aria-controls','annual-report-month-'+part.month);
        jump.addEventListener('click',()=>{
          const heading=monthHeadings.get(part.month);
          if(heading)focusReportHeading(heading);
        });
        row.append(jump);
        windows.append(row);
      }
      if(windows.children.length)detail.append(windows);
      if(item.yearWindows?.length)detail.append(el('p','함께 볼 연도 · '+item.yearWindows.map(part=>part.year+'년 '+part.theme).join(' / '),'newyear-action'));
      detail.append(el('p',item.action,'newyear-action'));
      focus.append(detail);
    }
    const decade=section('앞으로 10년','입춘 이후 연간과 태어난 날을 비교해 해마다 점검할 주제를 정리했어요.');
    const groupSize=Math.max(1,Math.ceil(guide.years.length/3));
    for(let i=0;i<guide.years.length;i+=groupSize){
      const years=el('ol',null,'newyear-focus-list annual-decade-timeline');
      for(const item of guide.years.slice(i,i+groupSize)){
        const row=el('li');
        row.append(el('strong',item.year+'년 · '+item.theme),el('p',item.action),el('small',item.ganZhi+' · '+item.basis));
        years.append(row);
      }
      decade.append(years);
    }
    return {focus,decade};
  }
  // Only use the published reading. Drafting a letter never sends it or saves over a note.
  function annualLetter(months){
    const choices=months.filter(m=>Number.isInteger(m.month)&&m.month>=1&&m.month<=12&&typeof m.action==='string'&&m.action.trim())
      .sort((a,b)=>a.month-b.month);
    if(!choices.length)return null;
    const leaf=el('section',null,'annual-letter');
    const title=el('h2','나에게 쓰는 엽서');
    const label=el('label',null,'letter-recipient');
    const pick=el('select');
    pick.setAttribute('aria-label','엽서를 남길 달');
    for(const m of choices)pick.add(new Option(m.month+'월',String(m.month)));
    label.append('2027년 ',pick,'의 나에게');
    const art=el('img');
    art.alt='';art.loading='lazy';art.decoding='async';art.width=1024;art.height=512;
    art.addEventListener('error',()=>art.hidden=true,{once:true});
    const letter=el('div',null,'letter-lines');
    letter.setAttribute('aria-live','polite');
    letter.setAttribute('aria-atomic','true');
    const draft=button('실천 메모에 옮겨 쓰기',()=>{
      const memo=content.querySelector('.reading-report-note');
      const field=memo?.querySelector('textarea');
      if(!field)return;
      const entry='2027년 '+pick.value+'월의 나에게\n'+choices[pick.selectedIndex].action.trim();
      const next=field.value?field.value+'\n\n'+entry:entry;
      const status=memo.querySelector('[role="status"]');
      let message='이미 메모에 담긴 문장이에요.';
      if(!field.value.includes(entry)){
        if(next.length>field.maxLength)message='메모 공간이 부족해요. 기존 글을 줄인 뒤 다시 시도해 주세요.';
        else{
          field.value=next;
          message='초안에 담았어요. 다 쓴 뒤 ‘메모 저장’을 눌러 주세요.';
        }
      }
      if(status)status.textContent=message;
      memo.open=true;
      field.focus({preventScroll:true});
      field.setSelectionRange(field.value.length,field.value.length);
      field.scrollTop=field.scrollHeight;
      memo.scrollIntoView({block:'center',behavior:'instant'});
    });
    draft.className='letter-draft';
    function refresh(){
      const m=choices[pick.selectedIndex];
      const season=m.month<3||m.month===12?'winter':m.month<=5?'spring':m.month<=8?'summer':'fall';
      const [position,question]={
        spring:['top','시작하기 전의 나에게, 어떤 말이 가장 힘이 될까요?'],
        summer:['center','바쁜 날에도 나를 위해 비워 두고 싶은 한 시간은 언제인가요?'],
        fall:['bottom','지금까지 해낸 일 중 내 이름을 적어 두고 싶은 건 뭔가요?'],
        winter:['center','한 해가 지나도 잊고 싶지 않은 작은 약속은 뭔가요?']
      }[season];
      art.src=season==='winter'?'/assets/report-editorial-season.webp':'/assets/annual-postcards.webp';
      art.style.objectPosition=position;
      letter.replaceChildren(el('strong',m.month+'월에 해볼 일'),el('p',m.action.trim()),el('p',question,'letter-question'));
    }
    pick.addEventListener('change',refresh);
    refresh();
    leaf.append(title,label,art,letter,draft);
    return leaf;
  }

  function showReport(data,justCompleted=false){
    const key=reportKey(data);
    if(!data.adminPreview&&(!content.querySelector('.annual-report-cover')||shownReportKey!==key))window.TaekilCampaign?.activity('read_newyear');
    shownReportKey=key;
    stopProgress();view.classList.add('has-report');view.classList.remove('annual-personal-checkout');content.style.minHeight='';
    content.replaceChildren();
    content.classList.add('edition-book');
    const r=data.report;
    const profile=data.profile||{};
    const cover=el('header',null,'annual-report-cover edition-cover edition-cover-annual');
    const portrait=el('img');
    portrait.src='/assets/annual-book-cover-2027.jpg';
    portrait.alt='';
    portrait.decoding='async';
    const coverText=el('div',null,'annual-report-cover-text');
    const reportTitle=el('h1');
    reportTitle.append(el('span','2027','edition-cover-year'),' ',el('span','신년운세'));
    reportTitle.tabIndex=-1;
    const emblem=el('img',null,'edition-emblem');
    emblem.src='/assets/brand-emblem-transparent.png';
    emblem.alt='택일소';emblem.width=56;emblem.height=56;
    coverText.append(emblem,el('p',data.adminPreview?'연우 · 관리자용':'연우의 사주 리포트','annual-report-label'),reportTitle,
      el('strong',profile.name?profile.name+'님의 한 해':'나의 한 해'));
    const moonArc=el('div',null,'annual-moon-arc');
    moonArc.setAttribute('aria-hidden','true');
    for(let phase=0;phase<5;phase++)moonArc.append(el('span'));
    reportTitle.after(moonArc);
    const record=el('section',null,'annual-owner-record edition-paper report-guide-chapter');
    record.append(el('h2','이 리포트에 담긴 사주'));
    const birth=window.TaekilReportGuide.birthDate(profile);
    if(birth)record.append(birth);
    const clock=el('div',null,'annual-owner-time');
    clock.append(el('span','출생시간'),el('span',window.TaekilBirthTime.label(profile.hourValue)));
    record.append(clock);
    const expiry=window.TaekilAccountReport.expiryNote(data.expiresAtMs);
    if(expiry)record.append(expiry);
    cover.append(portrait,coverText);
    const introduction=readingGuide(data);
    const overview=section('한 해의 큰 흐름',r.overview);
    overview.classList.add('annual-report-overview','edition-summary');
    const opening=overview.querySelector('p');
    if(opening){
      const text=opening.textContent;
      const first=text.match(/^.+?[.!?。](?=\s|$)/su);
      if(first){
        const rest=text.slice(first[0].length).trim();
        if(rest)opening.after(el('p',rest));
        opening.replaceChildren(el('strong',first[0],'annual-report-lead'));
      }
    }
    const spreadArt=el('img',null,'annual-overview-landscape');
    spreadArt.src='/assets/annual-overview-dawn-2027.webp';spreadArt.alt='';
    spreadArt.width=1400;spreadArt.height=700;spreadArt.loading='lazy';spreadArt.decoding='async';
    (opening||overview.querySelector('h2')).after(spreadArt);
    const foundation=section('나의 사주와 2027년',r.foundation);
    foundation.append(window.TaekilReportArt('yeonwoo'));
    appendCalculationNote(foundation,r.calculationNotes?.foundation);
    const areas=el('section',null,'newyear-areas');
    const areaGrid=el('div',null,'annual-report-area-grid');
    const areaChapter=el('h2','분야별 풀이','annual-book-chapter-label');
    areas.append(areaChapter,areaGrid);
    r.areas.forEach((a,index)=>{
      const card=el('section',null,'newyear-report-section annual-report-area report-sheet');
      card.dataset.annualField=a.title;
      card.append(el('h3',a.title));
      appendFieldReading(card,a.reading);
      if(a.action){
        const action=el('aside',null,'annual-field-action');
        action.append(el('strong','실제로 해볼 일'),el('p',a.action));
        card.append(action);
      }
      appendCalculationNote(card,r.calculationNotes?.areas?.[index]);
      areaGrid.append(card);
    });
    const months=el('section',null,'newyear-months report-sheet');months.append(el('h2','열두 달, 나의 흐름'));
    const monthHeadings=new Map();
    const pair=window.TaekilAnnualLayout.comparison(r.months,{
      areas:data.decisionGuide?.areas||[],go:m=>focusReportHeading(monthHeadings.get(m))
    });
    if(pair){
      pair.classList.add('newyear-report-section','report-sheet');
      const mark=bookmark();
      if(!data.adminPreview&&validMonth(mark?.other)&&mark.other!==mark.month){
        const controls=pair.querySelectorAll('.pair-choices select');
        [mark.month,mark.other].forEach((m,index)=>{
          const control=controls[index];
          if(control?.querySelector('option[value="'+m+'"]')){
            control.value=String(m);
            control.dispatchEvent(new Event('change'));
          }
        });
      }
    }
    const guide=data.decisionGuide?decisionGuide(data.decisionGuide,data.year,monthHeadings):null;
    const opportunities=section('기회를 살리는 방법',r.opportunities);
    opportunities.classList.add('edition-opportunity');
    const cautions=section('조금 더 신중할 때',r.cautions);
    cautions.classList.add('edition-caution');
    const decisions=el('div',null,'annual-decision-spread');
    decisions.append(opportunities,cautions);
    const closing=section('연우가 전하는 말',r.closing);
    closing.classList.add('edition-colophon');
    const motif=window.TaekilReportGuide.dailyMotif({pair:data.calculation?.pillars?.day,theme:'newyear',heading:'h2'});
    const sections=[overview,foundation,areas,...(pair?[pair]:[]),months,...(guide?[guide.focus,guide.decade]:[]),opportunities,cautions,...(motif?[motif]:[]),closing];
    // Keep saved reading positions stable for reports opened before the comparison page.
    sections.filter(section=>section!==pair).forEach((section,position)=>{
      section.dataset.newyearSection=String(position);
    });
    const letter=annualLetter(r.months);
    if(letter)sections.splice(-1,0,letter);
    const guides=introduction?[...introduction.querySelectorAll('h2')].slice(1):[];
    const chapterHeadings=[overview.querySelector('h2'),...guides,...sections.slice(1).map(section=>section.querySelector('h2'))];
    const contents=window.TaekilReportGuide.documentIndex(chapterHeadings);
    contents.classList.add('newyear-report-contents');
    contents.id='annual-paid-contents';
    contents.setAttribute('aria-label','신년 리포트 목차');
    contents.querySelectorAll('li button').forEach((jump,index)=>{
      const heading=chapterHeadings[index];
      heading.id='annual-paid-chapter-'+(index+1);
      jump.setAttribute('aria-controls',heading.id);
      const section=heading.closest('[data-newyear-section]');
      if(section)jump.dataset.newyearJump=section.dataset.newyearSection;
    });
    const manuscript=el('article',null,'annual-manuscript');
    const chapterOrder=sections.slice(1).filter(chapter=>chapter!==cautions)
      .map(chapter=>chapter===opportunities?decisions:chapter);
    manuscript.append(contents,overview,...(introduction?[introduction]:[]),...chapterOrder);
    content.append(cover);
    window.TaekilPaidBrief?.append(content,data.decisionGuide?.brief,'올해 먼저 짚을 다섯 가지');
    content.append(record,manuscript);
    const monthIndex=el('nav',null,'newyear-month-index');
    monthIndex.setAttribute('aria-label','월별 풀이 바로가기');
    monthIndex.tabIndex=-1;
    function showCalendar(readingMonth){
      const choose=m=>focusReportHeading(monthHeadings.get(m));
      monthIndex.replaceChildren(window.TaekilAnnualLayout.calendar(r.months,choose,readingMonth));
    }
    showCalendar();
    const calendarLeaf=el('div',null,'annual-calendar-leaf');
    calendarLeaf.append(months.firstElementChild,monthIndex);
    months.append(calendarLeaf);
    const quarters=new Map();
    for(const m of [...r.months].sort((left,right)=>left.month-right.month)){
      const firstMonth=Math.floor((m.month-1)/3)*3+1;
      const quarterLabel=firstMonth+'월부터 '+(firstMonth+2)+'월까지';
      if(!quarters.has(firstMonth)){
        const quarter=el('section',null,'annual-report-quarter');
        quarter.setAttribute('aria-label',quarterLabel);
        quarters.set(firstMonth,quarter);
        months.append(quarter);
      }
      const quarter=quarters.get(firstMonth);
      const month=el('section',null,'annual-report-month');
      month.id='annual-report-month-'+m.month;
      month.dataset.reportMonth=String(m.month);
      const heading=el('h3',null,'annual-report-month-title');
      heading.tabIndex=-1;
      const theme=el('strong');
      const parts=String(m.theme||'이달의 흐름').split(/\s+\/\s+/);
      for(const line of parts)theme.append(el('span',line));
      heading.setAttribute('aria-label',m.month+'월 · '+parts.join(', '));
      heading.append(el('span',String(m.month).padStart(2,'0')+'월'),theme);
      month.dataset.season=['winter','winter','spring','spring','spring','summer','summer','summer','autumn','autumn','autumn','winter'][m.month-1];
      month.classList.add('annual-report-month-body');
      month.append(heading);
      const period=data.calculation?.months?.find(period=>period.month===m.month);
      const transition=monthTransition(period?.segments);
      const paragraphs=typeof m.reading==='string'?window.TaekilAnnualLayout.paragraphs(m.reading):[];
      const lead=paragraphs[0]?.match(/^.{1,115}?[.!?。](?=\s|$)/u)?.[0];
      if(lead){
        month.append(el('p',lead,'annual-month-lead'));
        const rest=paragraphs[0].slice(lead.length).trimStart();
        paragraphs.splice(0,1,...(rest?[rest]:[]));
      }
      for(const paragraph of paragraphs)month.append(el('p',paragraph));
      if(m.action){
        const practice=el('aside',null,'annual-practice');
        practice.append(el('strong','이달에 해볼 일'),el('p',m.action));
        month.append(practice);
      }
      quarter.append(month);
      monthHeadings.set(m.month,heading);
      const controls=el('div',null,'annual-month-controls');
      if(transition)controls.append(transition);
      appendCalculationNote(controls,m.calculationNote);
      const changeMonth=button('다른 달 보기',()=>{
        showCalendar(m.month);
        focusReportHeading(monthIndex);
      });
      changeMonth.setAttribute('aria-controls','annual-paid-month-index');
      controls.append(changeMonth);
      if(pair){
        const heading=pair.querySelector('h2');
        const compare=button('이달과 비교하기',()=>{
          const first=pair.querySelector('.pair-choices select');
          if(![...pair.querySelectorAll('.pair-choices select')].some(select=>Number(select.value)===m.month)){
            first.value=String(m.month);
            first.dispatchEvent(new Event('change'));
          }
          focusReportHeading(heading);
        });
        compare.classList.add('annual-pair-jump');
        compare.setAttribute('aria-controls',heading.id);
        controls.append(compare);
      }
      month.append(controls);
    }
    monthIndex.id='annual-paid-month-index';
    const calculation=el('details',null,'newyear-calculation');calculation.append(el('summary','계산 기준과 해석 범위'));
    const annualStart=data.calculation?.annual?.startsAt;
    if(annualStart)calculation.append(el('p',`사주에서는 입춘부터 한 해의 기준이 바뀌어요. 2027년 입춘은 ${annualStart}이고, 이때부터 정미(丁未), 그전까지는 병오(丙午)의 해로 봐요. 열두 달은 양력 순서로 보여드리며, 각 달에서 절기로 기준이 바뀌는 시점도 반영했어요.`));
    for(const limitation of data.calculation?.limitations||[])calculation.append(el('p',limitation));
    if(calculation.childElementCount>1)content.append(calculation);
    content.append(el('p','작성된 리포트는 이 계정에서 다시 읽을 수 있어요.','newyear-muted'));
    const askReport=(question='신년 리포트 내용을 제 상황에 어떻게 적용하면 좋을까요?')=>{
      pendingQuestion=question;
      pendingChat=true;
      const iso=typeof profile.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(profile.date);
      const [y,m,d]=iso?profile.date.split('-').map(Number):[profile.y,profile.m,profile.d];
      const reportProfile={...profile,name:profile.name||'나',relation:'본인',y,m,d,
        calType:iso?'solar':profile.calType||'solar',isLeap:!iso&&!!profile.isLeap,
        hourValue:profile.hourValue??'unknown',gender:profile.gender||'unknown'};
      const saved=(typeof getSajuVault==='function'?getSajuVault():[]).find(p=>
        Number(p.y)===Number(y)&&Number(p.m)===Number(m)&&Number(p.d)===Number(d)&&
        (p.calType||'solar')===reportProfile.calType&&(reportProfile.calType!=='lunar'||!!p.isLeap===reportProfile.isLeap)&&
        String(p.hourValue??'unknown')===String(reportProfile.hourValue)&&(p.gender||'unknown')===reportProfile.gender);
      goTo('home');showAiChatSetupStep();fillAiChatDateSelects();refreshAiProfileSelectors();
      const p=saved||reportProfile;
      const values={aiChatSavedProfile:saved?.id||'',aiChatProfileName:p.name,aiChatRelation:p.relation||'본인',aiChatYear:p.y,aiChatMonth:p.m,aiChatDay:p.d,aiChatCalType:p.calType||'solar',aiChatHour:p.hourValue||'unknown',aiChatGender:p.gender||'unknown',aiChatCompareProfile:'',aiChatCompareProfile2:''};
      for(const [id,value]of Object.entries(values)){const input=document.getElementById(id);if(input)input.value=String(value);}
      document.getElementById('aiChatLeap').checked=!!p.isLeap;startAiChat({source:'newyear-report'});
    };
    if(data.chatAccess??data.access){
      const followUp=button('연우에게 이어 묻기',()=>askReport());
      followUp.classList.add('annual-report-follow-up');
      content.append(followUp);
    }
    const bindReadingPosition=window.TaekilExperience?.report(content,{...data,access:data.chatAccess??data.access},askReport);
    const {sheet,numberSheets}=window.TaekilReportGuide;
    const paginate=(section,label)=>sheet(section,label,{measured:true});
    const chart=introduction?.firstElementChild;
    if(chart){
      chart.querySelector(':scope > h2')?.remove();
      chart.querySelector(':scope > .report-folio')?.remove();
      record.append(...chart.children);
      chart.remove();
    }
    sheet(record,'출생 정보와 사주표',{split:false});
    sheet(contents,'리포트 목차',{split:false});
    sheet(calendarLeaf,'월별 풀이 목차',{split:false});
    if(introduction)for(const page of [...introduction.children]){
      paginate(page,page.querySelector('h2')?.textContent||'사주표 읽기');
    }
    areaGrid.firstElementChild?.prepend(areaChapter);
    for(const area of [...areaGrid.children])paginate(area,area.querySelector('h3').textContent);
    for(const month of monthHeadings.values()){
      paginate(month.parentElement,month.firstElementChild.textContent+' 풀이');
    }
    for(const chapter of sections){
      if(chapter===areas||chapter===months)continue;
      if(chapter===letter){
        letter.querySelector('.letter-draft').hidden=!content.querySelector('.reading-report-note textarea');
        sheet(letter,'나에게 쓰는 엽서',{split:false});continue;
      }
      if(chapter===pair){sheet(pair,'두 달 나란히 읽기',{split:false});continue;}
      const leaves=paginate(chapter,chapter.querySelector('h2').textContent);
      if(chapter===closing)leaves.at(-1).classList.add('edition-colophon-art');
    }
    numberSheets(content);
    window.TaekilReportReview?.mount(content,'newyear',data);
    const savedMonth=bindReadingPosition?.();
    if(savedMonth)showCalendar(savedMonth);
    contents.tabIndex=-1;
    const backToContents=button('목차로 돌아가기',()=>focusReportHeading(contents));
    backToContents.classList.add('annual-report-back');
    backToContents.setAttribute('aria-controls',contents.id);
    content.append(backToContents);
    if(!data.adminPreview)content.append(companionReading());
    const token=accountStore.snapshot();
    requestAnimationFrame(()=>{
      if(!active||!cover.isConnected||!accountStore.current(token))return;
      const resume=content.querySelector('.annual-report-resume');
      if(resume&&!justCompleted&&!data.adminPreview){
        resume.click();
        return;
      }
      reportTitle.focus({preventScroll:true});
      scrollReaderToTop();
    });
  }
  function reportKey(data){return JSON.stringify([data.createdAt,data.expiresAtMs,data.access,data.chatAccess,data.adminPreview]);}
  function markPurchased(){
    window.TaekilAccountReport?.clearCheckoutReminder?.(pendingKey);
    const mark=bookmark();
    // A library shortcut is never proof of access. Opening it still verifies
    // this account's order on the server, including refund/expiry checks.
    if(!mark?.paid)saveBookmark({month:null,other:null,...mark,paid:true,at:Date.now()});
  }
  function companionReading(){
    const tail=el('nav',null,'annual-companion');
    tail.setAttribute('aria-label','함께 읽기');
    const tabs=el('div',null,'annual-interest-tabs');
    tabs.setAttribute('role','group');
    tabs.setAttribute('aria-label','다음으로 궁금한 주제');
    const choice=el('div',null,'annual-interest-choice');
    choice.setAttribute('aria-live','polite');
    const hint=el('small','');
    tail.append(el('strong','어떤 이야기를 더 읽어볼까요?'),tabs,choice,hint);
    const options=[
      ['일','career','지금 자리를 지킬까요, 더 넓은 곳으로 옮길까요?'],
      ['재물','wealth','바쁘게 벌어도 돈이 남지 않는다면 어디부터 살펴볼까요?'],
      ['연애','love','가까워질수록 마음을 전하기 어려운 이유는 뭘까요?'],
      ['도움','eunwol','혼자 감당하던 일, 누구에게 어떻게 도움을 청할까요?']
    ];
    function select(index){
      const [,id,question]=options[index];
      const report=window.TaekilReadings.reports.find(item=>item.id===id);
      for(const [i,tab] of [...tabs.children].entries())tab.setAttribute('aria-pressed',String(i===index));
      const link=button('',()=>{
        window.TaekilCampaign?.activity('annualCompanion');
        goTo(report.route);
      });
      link.append(el('small',report.guide+'의 '+report.title+' · 무료 미리보기'),el('span',question));
      choice.replaceChildren(link);
      window.TaekilReportCoupons?.previewPrice(hint,null);
      hint.textContent='';
      window.TaekilReportCoupons?.previewPrice(hint,report.price,'다음 리포트에 쓸 수 있는 {off} 할인 쿠폰이 있어요.');
    }
    // Never require recommendations for the paid report to open.
    if(!options.every(([,id])=>window.TaekilReadings?.reports?.some(item=>item.id===id)))return document.createDocumentFragment();
    options.forEach(([label],index)=>{
      const tab=el('button',label);
      tab.type='button';
      tab.addEventListener('click',()=>select(index));
      tabs.append(tab);
    });
    const topic=lastTrialInterest&&accountStore.current(lastTrialInterest.actor)?lastTrialInterest.topic:
      (enteredBy===owner()?instagramTopic:'');
    const initial=trialTopics.indexOf(topic);
    select(initial<0?1:initial);
    return tail;
  }
  function render(data,keepPlace=false){
    if(!data.adminPreview&&(data.access||data.status==='ready'))markPurchased();
    lastStatusAt=Date.now();
    clearTimeout(timer);
    if(purchaseEntry){
      let label=offerLabel;
      if(data.status==='ready'&&data.report)label='내 신년운세 읽기';
      else if(data.access)label=data.status==='pending'?'리포트 작성 상태 보기':'내 신년운세 작성하기';
      else if(data.paymentCheckRequired||['pending','review'].includes(data.paymentState)||(loggedIn()&&typeof isPremium==='function'&&isPremium()))label='결제 상태 확인하기';
      purchaseEntry.textContent=label;
    }
    if(data.paymentState==='pending'&&!data.access){
      stopProgress();
      message('아직 결제 완료가 확인되지 않았어요.');
      restoreEntry();
      const pending=content.querySelector('.annual-pending-methods');
      const birth=enteredProfile&&enteredBy===owner()?'입력한 출생 정보 · '+formatEntryBirth(enteredProfile):'';
      // Preserve the open coupon panel while polling but rebuild the control
      // after intake so it applies the pass instead of asking for birth again.
      if(!pending||(pending.querySelector('.annual-confirmed-birth')?.textContent||'')!==birth){
        const methods=el('section',null,'annual-pending-methods');
        appendConfirmedBirth(methods);
        const retry=purchaseButton('기존 결제창 다시 열기');
        methods.append(el('p','승인 알림을 받으셨나요? 다시 결제하지 말고 먼저 승인 상태를 확인해 주세요.','newyear-muted'),
          button('결제 상태 다시 확인',()=>load(true),true),
          el('p','결제 전에 창을 닫았다면 기존 주문의 금액과 할인을 확인한 뒤 이어가세요.','newyear-muted'),
          retry,annualCoupon());
        content.replaceChildren(methods);
      }
      if(paymentPolls++<12)timer=setTimeout(()=>load(true),5000);
      return;
    }
    paymentPolls=0;
    if(data.paymentState==='review'&&!data.access){
      stopProgress();
      message('신년운세 결제 내역을 확인할 필요가 있어요.');
      content.replaceChildren(button('1:1 문의하기',()=>goTo('support'),true));
      return;
    }
    if(data.status==='ready'&&data.report){
      message('2027 신년운세 리포트가 준비됐어요.');
      if(keepPlace&&content.querySelector('.annual-report-cover')&&shownReportKey===reportKey(data))return;
      if(progressView?.bar.isConnected)finishProgress(data);else showReport(data);
      return;
    }
    if(!data.access){
      stopProgress();view.classList.remove('has-report');content.style.minHeight='';
      if(['cancelled','expired'].includes(data.paymentState)&&bookmark()?.paid)saveBookmark(null);
      if(loggedIn()&&(data.paymentCheckRequired||(typeof isPremium==='function'&&isPremium()))){message('이용권 연결 상태를 확인해 주세요. 추가 결제부터 하실 필요는 없습니다.');content.replaceChildren(el('h2','구매하셨다면, 이용권을 다시 확인해 주세요.'),el('p','결제 직후에는 승인 기록이 계정에 연결되는 데 잠시 걸릴 수 있어요. 구매한 계정으로 로그인되어 있는지 확인해 주세요.','newyear-muted'),button('이용권 연결 다시 확인',load,true),button('문의하기',()=>goTo('support')));return;}
      message(data.paymentState==='cancelled'?'이 주문은 취소 또는 환불됐어요.'
        :data.paymentState==='expired'?window.TaekilAccountReport.expiryMessage:'내 2027 신년운세 리포트');
      content.replaceChildren(purchaseChoices('h2'));
      return;
    }
    if(data.status==='pending'){
      message('신년 리포트를 작성하고 있습니다.');showProgress(data.startedAt);
      timer=setTimeout(()=>{if(active)load();},5000);return;
    }
    stopProgress();
    message(data.status==='failed'?(data.adminPreview?'리포트를 마치지 못했어요. 다시 작성할 수 있어요.':
      '리포트를 마치지 못했어요. 같은 이용권으로 다시 작성할 수 있으며 추가 결제는 필요하지 않습니다.')
      :data.adminPreview?'관리자 계정을 확인했어요. 출생 정보를 선택하면 결제 없이 작성할 수 있어요.'
        :'이용권을 확인했습니다. 아래에서 사주를 확인하고 작성 버튼을 눌러 주세요.');
    restoreEntry();
    if(!enteredProfile && !draft && data.status!=='failed'){
      if(!content.querySelector('[data-paid-birth-entry]')){
        const enter=button('출생 정보 입력하기',()=>{
          setPaidIntake(owner());
          startAnnualEntry(true);
        },true);
        enter.dataset.paidBirthEntry='';
        content.replaceChildren(el('h2','어느 분의 신년운세를 볼까요?'),
          el('p','출생 정보를 입력한 뒤 마지막으로 확인하면 열두 달 풀이를 작성해요.','newyear-muted'),enter);
      }
      return;
    }
    if(!keepPlace||!content.querySelector('#newyearProfile'))selectProfile();
  }
  async function load(keepPlace=false){
    readingPublicExample=false;
    keepPlace=keepPlace===true;
    if(new URLSearchParams(location.search).has('annualOrder'))intakeMode(false);
    if(active&&takeLoginReturn(trialLoginKey))trialOpen=true;
    view.classList.toggle('is-trial',trialOpen);
    if(!active||purchaseVersion===version||loadingVersion===version||generatingVersion===version)return;
    if(trialOpen){
      if(completionTimer)return;
      if(progressView?.bar.isConnected)return openTrial(true);
      if(keepPlace&&content.querySelector('#newyearTrialTopic,.annual-trial-reading'))return;
      return openTrial();
    }
    const token=++version;
    loadingVersion=token;
    let statusAccount;
    clearTimeout(timer);
    try{
      if(typeof waitForAuthSettled==='function')await waitForAuthSettled(4000).catch(()=>{});
      if(token!==version||!active)return;
      refresh.hidden=!loggedIn();
      if(!loggedIn()){render({access:false,status:'none'});return;}
      if(takeLoginReturn(trialLoginKey))return openTrial();
      if(!keepPlace&&!view.classList.contains('is-generating'))message('나의 신년운세를 확인하고 있어요.');
      statusAccount=accountStore.snapshot();
      const orderId=new URL(location.href).searchParams.get('annualOrder');
      let data=orderId?await request('checkout-status',null,{orderId}):await request('status');
      if(token!==version||!active)return;
      if(orderId)window.TaekilCampaign?.annualReturn?.(data.paymentState);
      if(orderId&&data.paymentState!=='pending'){
        clearOrderReturn();
        if(data.paymentState==='missing')data=await request('status');
      }
      if(token===version&&active){
        const resumePayment=takeLoginReturn(payLoginKey);
        const resumeCoupon=takeLoginReturn(loginReturnKey);
        const resumeLibrary=takeLoginReturn(libraryLoginKey);
        if(resumePayment||resumeCoupon||resumeLibrary)intakeMode(false);
        if(resumePayment){
          window.TaekilCampaign?.activity('annualPayReturn');
          revealPurchaseWhenReady=true;
        }
        render(data,keepPlace);
        if(resumeLibrary)revealLibraryStatus();
        if(resumeCoupon){
          revealPurchaseWhenReady=false;
          if(content.querySelector('.report-coupon-use'))couponEntry=accountStore.snapshot();
          else if(!content.querySelector('.annual-report-cover'))reveal(content,content.querySelector('h2')||status);
        }
        if(couponEntry){
          if(accountStore.current(couponEntry)&&!content.querySelector('.annual-report-cover')){
            const coupon=content.querySelector('.report-coupon-use');
            if(coupon)coupon.open=true;
            reveal(coupon||content, coupon?.querySelector('summary')||content.querySelector('h1,h2')||status);
          }
          couponEntry=null;
        }
        const pay=resumePayment&&content.querySelector('[data-annual-purchase-target] .newyear-purchase-action');
        if(pay&&pay.getClientRects().length){
          revealPurchaseWhenReady=false;
          pay.scrollIntoView({block:'center',behavior:'instant'});
          pay.focus({preventScroll:true});
          void purchase(true);
        }
      }
    }
    catch(e){
      if(token!==version||!active)return;
      // The provider can publish its user before the account view finishes switching.
      // Recheck status for that same owner without consuming the pending payment action.
      if(statusAccount?.owner && statusAccount.owner===accountStore.owner() && !accountStore.current(statusAccount)){
        loadingVersion=null;
        void load(keepPlace);
        return;
      }
      if(keepPlace&&content.querySelector('#newyearProfile,.annual-report-cover')){
        message('연결 상태를 확인한 뒤 이용권을 다시 확인해 주세요.');return;
      }
      if(view.classList.contains('is-generating')){
        message('작성 상태를 다시 확인하고 있어요.');
        clearTimeout(timer);
        timer=setTimeout(load,5000);
        return;
      }
      message(e.message);content.replaceChildren(button('다시 확인하기',load));
    }finally{
      if(loadingVersion===token)loadingVersion=null;
      if(active&&token===version&&revealPurchaseWhenReady){
        revealPurchaseWhenReady=false;
        revealPurchaseDestination();
      }
    }
  }
  refresh.addEventListener('click',load);
  function jumpToAccount(){
    account.focus({preventScroll:true});
    account.scrollIntoView({block:'start',behavior:'instant'});
  }
  view.querySelector('[data-year-example-jump]').addEventListener('click',()=>goTo('newyear-example'));
  function revealLibraryStatus(){
    if(content.querySelector('.annual-report-cover'))return;
    const offer=content.querySelector('[data-annual-purchase-target]');
    if(!offer){reveal(account,status);return;}
    const note=el('p','이 계정에서 열 수 있는 2027 신년운세가 없어요. 결제하셨다면 구매한 계정인지 확인해 주세요.','annual-ownership-message');
    note.setAttribute('role','status');
    offer.querySelector('.annual-ownership-message')?.remove();
    offer.prepend(note);
    reveal(offer,note);
  }
  function checkAnnualLibrary(){
    if(!loggedIn()){signInFrom(libraryLoginKey);return;}
    void openFullAccount(true);
  }
  view.querySelector('[data-year-account-jump]').addEventListener('click',checkAnnualLibrary);
  purchaseEntry?.addEventListener('click',openPurchaseEntry);
  document.querySelectorAll('[data-year-account-entry]').forEach(entry=>{
    entry.addEventListener('click',()=>{intakeMode(false);openYear();jumpToAccount();});
  });
  document.querySelectorAll('[data-open-newyear]').forEach(b=>b.addEventListener('click',()=>goTo('newyear-example')));
  trialEntry?.addEventListener('click',()=>{
    window.TaekilAnnualReader.startQuickTrial();
  });
  function updateTrialEntry(){
    if(!trialEntry)return;
    trialEntry.hidden=false;
    trialEntry.dataset.guest=String(!loggedIn());
    const mark=bookmark();
    trialEntry.dataset.owned=String(!!mark?.paid);
    trialEntry.textContent=mark?.paid?'내 신년운세 확인하기':mark?'저장한 '+mark.month+'월 풀이 다시 읽기':'내 사주 한 달 무료 풀이';
  }
  updateTrialEntry();
  function showPublicExample(){
    updateTrialEntry();
    readingPublicExample=true;
    trialOpen=false;
    view.classList.remove('is-trial','has-report','annual-personal-checkout');
    intakeMode(false);
    refresh.hidden=true;
    message('');
    content.style.minHeight='';
    content.replaceChildren(purchaseChoices('h2'));
  }
  let publicRoute=false,personalRoute=false,trialRoute=false;
  async function resumePersonalEntry(){
    const generation=version;
    await waitForAuthSettled(4000).catch(()=>{});
    if(!active||!personalRoute||generation!==version)return;
    if(!awaitingAnnualReturn()){
      const birth=restoreEntry(null,true);
      if(birth){
        const trial=enteredMode==='trial';
        trialOpen=trial&&loggedIn();
        view.classList.toggle('is-trial',trialOpen);
        view.classList.toggle('annual-personal-checkout',!trial);
        if(trial)paintEntryReading(birth);
        else if(enteredMode==='coupon')couponEntry=accountStore.snapshot();
        if(trialOpen&&instagramTopic)return openTrial(false,true);
      }else if(!loggedIn()){
        message('');
        content.replaceChildren(el('h2','내 출생 정보를 다시 입력해 주세요.'),
          button('출생 정보 입력하기',()=>startAnnualEntry(true),true));
        return;
      }
    }
    void load();
  }
  function enterAnnualView(){
    const returning=awaitingAnnualReturn();
    if(resumeToken){
      const valid=personalRoute&&!returning&&accountStore.current(resumeToken)&&loggedIn();
      resumeToken=null;
      if(valid){
        entryReading.hidden=true;
        view.classList.remove('has-entry-reading','annual-personal-checkout');
        return void openTrial();
      }
    }
    if(trialRoute){
      if(unfinishedBirth&&!resumeBirthForm())resetInstagramEntry();
      intakeMode(false);
      trialOpen=false;
      view.classList.remove('is-trial');
      requestAnimationFrame(()=>{
        if(active&&trialRoute)document.getElementById('annualInstagramTitle').focus({preventScroll:true});
      });
      return;
    }
    if(publicRoute&&!returning){
      showPublicExample();
      requestAnimationFrame(()=>{
        if(!active||!readingPublicExample)return;
        window.TaekilFocusAnnualExample?.();
      });
      return;
    }
    if(personalRoute){
      intakeMode(false);
      if(returning)void load();
      else void resumePersonalEntry();
      return;
    }
    if(view.classList.contains('annual-intake')&&!returning){
      startAnnualEntry();
      return;
    }
    intakeMode(false);
    void load();
  }
  const observe=new MutationObserver(()=>{
    const next=view.classList.contains('visible');
    const nextPublicRoute=next&&view.classList.contains('annual-public-preview');
    const nextPersonalRoute=next&&view.classList.contains('annual-personal-route');
    const nextTrialRoute=next&&view.classList.contains('annual-trial-route');
    if(next===active&&nextPublicRoute===publicRoute&&nextPersonalRoute===personalRoute&&nextTrialRoute===trialRoute)return;
    const leavingPublicRoute=publicRoute&&!nextPublicRoute;
    active=next;
    publicRoute=nextPublicRoute;
    personalRoute=nextPersonalRoute;
    trialRoute=nextTrialRoute;
    ++version;revealPurchaseWhenReady=false;clearTimeout(timer);stopProgress();
    readingPublicExample=false;
    if(!active&&!['newyear','newyear-personal'].includes(routeAtLocation())){
      couponEntry=null;
      view.classList.remove('annual-personal-checkout');
    }
    if(!active||leavingPublicRoute)intakeMode(true);
    if(!active)drawBookmark();
    syncDock();
    if(active)enterAnnualView();
  });
  observe.observe(view,{attributes:true,attributeFilter:['class']});
  const panel=document.getElementById('aiChatPanel'),intro=document.getElementById('homeIntroOverlay');
  const chatViewObserver=new MutationObserver(()=>{
    if(panel.style.display==='flex'&&pendingChat){window.__newyearChatContext=true;pendingChat=false;window.prepareAiQuestion?.(pendingQuestion);pendingQuestion='';}
    if(intro.style.display!=='none'){window.__newyearChatContext=false;pendingChat=false;}
  });
  for(const element of [panel,intro])chatViewObserver.observe(element,{attributes:true,attributeFilter:['style']});
  document.getElementById('consultationExit')?.addEventListener('click',()=>{window.__newyearChatContext=false;pendingChat=false;});
  window.addEventListener('taekilso:freeReportHandoff',()=>{window.__newyearChatContext=false;pendingChat=false;});
  window.addEventListener('focus',()=>{
    if(!active||trialRoute||readingPublicExample||(personalRoute&&!content.firstElementChild)||content.querySelector('.newyear-checkout-notice'))return;
    const settled=!!content.querySelector('#newyearProfile,.annual-report-cover,.annual-trial-reading');
    if(settled&&Date.now()-lastStatusAt<30000)return;
    void load(settled);
  });
  let wasLoggedIn=loggedIn(),previousOwner=owner();
  function syncAuth(){
    drawBookmark();
    updateTrialEntry();
    const current=loggedIn();
    const currentOwner=owner();
    if(current===wasLoggedIn&&currentOwner===previousOwner)return;
    offerSelection=null;
    lastTrialInterest=null;
    places.clear();
    if(unfinishedBirth&&!resumeBirthForm())resetInstagramEntry();
    if(wasLoggedIn){couponEntry=null;setPaidIntake(null);clearEntry();if(!readingPublicExample)intakeMode(true);}
    wasLoggedIn=current;previousOwner=currentOwner;draft=null;draftOwner=null;
    if(enteredProfile)syncEntryGuide();
    ++version;stopProgress();view.classList.remove('has-report');
    if(purchaseEntry)purchaseEntry.textContent=offerLabel;
    content.replaceChildren();
    if(active&&readingPublicExample&&!awaitingAnnualReturn())showPublicExample();
    else if(active)enterAnnualView();
  }
  drawBookmark();
  window.addEventListener('taekilso:authChanged',syncAuth);
  window.addEventListener('pageshow',event=>{
    syncAuth();
    if(event.persisted&&active&&readingPublicExample)window.TaekilFocusAnnualExample?.();
    if(event.persisted && active && content.querySelector('.newyear-checkout-notice')){
      trialOpen=false;
      void load();
    }
  });
  // Existing payment verification remains authoritative. Only refresh the return screen.
  let returnChecks=0;
  async function checkLegacyReturn(){
    try{if(!sessionStorage.getItem('taekilso_newyear_return'))return;}catch(_){return;}
    if(returnChecks>=60)return;
    try{
      if(loggedIn()&&generatingVersion!==version){
        returnChecks++;
        const data=await request('status');
        if(data.access){sessionStorage.removeItem('taekilso_newyear_return');intakeMode(false);openYear();render(data);return;}
      }
    }catch(_){}
    setTimeout(checkLegacyReturn,5000);
  }
  void checkLegacyReturn();
  if(location.hash==='#newyear')openYear();
})();
