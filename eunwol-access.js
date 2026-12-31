(() => {
  'use strict';
  const view=document.getElementById('view-eunwol');
  if (!view) return;
  const frame=view.querySelector('iframe');
  const panel=view.querySelector('dialog');
  const gate=view.querySelector('#eunwolGate');
  const dock=view.querySelector('.ew-dock');
  const dockButton=dock.querySelector('button');
  const topbar=document.querySelector('.topbar');
  const topHeight=()=>Math.ceil(topbar?.getBoundingClientRect().height||0);
  const title=panel.querySelector('h2');
  const generationBody=panel.querySelector('.ew-generation-body');
  const meter=generationBody.querySelector('.ew-generation-meter');
  const progress=meter.querySelector('progress');
  const progressLabel=meter.querySelector('.sr-generation-meter-label span');
  const progressNumber=meter.querySelector('strong');
  const progressTime=meter.querySelector('.sr-generation-eta');
  const status=panel.querySelector('[role=status]');
  const actions=panel.querySelector('.eunwol-actions');
  const savedStatus=document.getElementById('eunwolLibraryStatus');
  const savedList=document.getElementById('eunwolLibraryList');
  const savedButton=document.getElementById('eunwolLoadLibrary');
  const product='taekilso_eunwol_report';
  const name='은월의 귀인운 리포트';
  const price=6900;
  const route='eunwol';
  const pendingKey='taekilso_pending_eunwol_report';
  const endpoint='https://taekilso-api-jhqz3vlila-du.a.run.app/api/eunwol-report';
  const client=window.TaekilAccountReport;
  const checkout=window.TaekilCheckout;
  let selected=null;
  let latestEntry=null;
  let pendingPreview=null;
  let reopenOffer=false;
  let latestOffer=null,companion=null;
  const topics=['일을 잇는 인연','돈과 인연','가까운 인연'];
  function resumeOffer(){
    if(!latestOffer||!accountStore.current(latestOffer.token)||!selected||
      selected!==latestOffer.input||gate.hidden||view.dataset.reader!=='preview')return false;
    const age=Date.now()-latestOffer.at;
    if(age<0||age>=86400000){latestOffer=null;return false;}
    goTo(route);
    mount();
    requestAnimationFrame(toGate);
    return true;
  }
  let owner=accountStore.owner();
  let revision=0;
  let readyReport=null;
  let checkingReturn=false;
  let listVersion=0;
  let progressTimer=0;

  const visible=()=>view.classList.contains('visible');
  // A failed iframe navigation may put a browser-owned error page in the frame.
  // Do not access that document or consume a pending preview until our reader is ready.
  const reader=()=>frame.contentDocument===null?null:frame.contentWindow?.TaekilEunwolReader;
  let retryFrame=null;
  const send=(payload,token)=>client.request(endpoint,payload,token,payload.operation==='generate'?155000:undefined);
  const validId=id=>typeof id==='string'&&/^[0-9a-f]{64}$/.test(id);
  function button(label,fn,primary=false) {
    const element=document.createElement('button');
    element.type='button';
    element.className=primary?'btn btn-primary':'btn';
    element.textContent=label;
    element.onclick=fn;
    return element;
  }
  function scroll(top) {
    if(visible())window.scrollTo({top:Math.max(0,window.scrollY+frame.getBoundingClientRect().top+top-topHeight()),behavior:'instant'});
  }
  // The document scrolls in the parent. Keep the dock out of the tall reader iframe.
  function updateDock(){
    const mode=view.dataset.reader;
    const story=mode==='story', demo=mode==='demo';
    const target=story||demo?frame:gate;
    const {bottom,top}=target.getBoundingClientRect();
    const reached=story||demo?bottom<=window.innerHeight+220:top<=window.innerHeight-68;
    dock.hidden=!!retryFrame||!visible()||!['story','preview','demo'].includes(mode)||panel.open||reached;
  }
  function setMode(mode){
    view.dataset.reader=mode;
    if(mode!=='book'&&companion){companion.remove();companion=null;}
    if(mode!=='preview'){
      latestOffer=null;
      gate.hidden=true;
      gate.querySelector('.eunwol-actions').replaceChildren();
      gate.querySelector('[role=status]').replaceChildren();
      selected=null;
      reopenOffer=false;
    }
    dockButton.textContent=mode==='preview'?'전체 리포트 열기 · 결제 또는 쿠폰':'내 귀인운 무료 첫 장 읽기';
    window.TaekilReportCoupons.previewPrice(dockButton,mode==='preview'?price:null,'전체 열기 · {off} 할인 → {price}');
    setReaderViewport();
    updateDock();
  }
  function toGate(){
    if(!visible()||gate.hidden)return;
    const top=window.scrollY+gate.getBoundingClientRect().top-topHeight();
    window.scrollTo({top:Math.max(0,top),behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    gate.querySelector('h2').focus({preventScroll:true});
  }
  function startIntake(edit=false){
    const guided=window.TaekilGuidedEunwol;
    if(!guided){showToast('입력 화면을 불러오지 못했어요. 새로고침한 뒤 다시 시도해 주세요.');return;}
    if(!edit||!selected){guided.start();return;}
    const {ymd,cal,time,topic}=selected;
    const known=latestEntry&&['ymd','cal','time','topic'].every(key=>latestEntry.input[key]===selected[key]);
    guided.start({
      eunwolChoice:topic,
      eunwolClock:known?latestEntry.exactTime:time,
      eunwolProfile:known?latestEntry.profile:{
        y:+ymd.slice(0,4),m:+ymd.slice(4,6),d:+ymd.slice(6,8),calType:cal?'lunar':'solar',
        isLeap:cal===2,hourValue:time?'eunwol-exact':'unknown'
      }
    });
  }

  function openPreview({input,timeLabel},profile,exactTime){
    latestEntry={input,profile,exactTime};
    pendingPreview={input,timeLabel,name:profile.name};
    goTo(route);
    mount();
    if(!showPendingPreview())frame.loading='eager';
  }

  function showPendingPreview(){
    const target=reader();
    if(!pendingPreview||!visible()||!target)return false;
    const {input,timeLabel,name}=pendingPreview;
    pendingPreview=null;
    try{
      target.read(input,name,timeLabel);
      // This path only handles a fresh submission. Login restores the offer separately.
      if(view.dataset.reader==='preview')window.TaekilCampaign?.activity('preview_eunwol');
    }
    catch{showToast('무료 첫 장을 열지 못했어요. 입력을 다시 확인해 주세요.');}
    return true;
  }

  dockButton.onclick=()=>view.dataset.reader==='preview'?toGate():startIntake();
  // Safari may lay out the new iframe size a frame after the step transition.
  if('ResizeObserver' in window){
    const dockLayout=new ResizeObserver(()=>requestAnimationFrame(updateDock));
    dockLayout.observe(frame);
    dockLayout.observe(gate);
  }
  if('IntersectionObserver' in window){
    new IntersectionObserver(updateDock,{rootMargin:'0px 0px -68px 0px'}).observe(gate);
  }
  let tick=0;
  window.addEventListener('scroll',()=>{
    if(tick||!visible()||!['story','demo','preview'].includes(view.dataset.reader))return;
    tick=requestAnimationFrame(()=>{tick=0;updateDock();});
  },{passive:true});
  function resetPanel(heading) {
    revision++;
    clearInterval(progressTimer);
    meter.hidden=true;
    setReadingProgress(0);
    progressLabel.textContent='예상 진행률';
    progressTime.hidden=false;
    title.textContent=heading;
    status.textContent='';
    actions.replaceChildren();
    if(!panel.open)panel.showModal();
    updateDock();
    return revision;
  }
  function current(token,version) {
    return visible()&&accountStore.current(token)&&revision===version;
  }
  function display(data) {
    if(data.state!=='ready'||!validId(data.id))throw Error('열람할 리포트를 확인하지 못했어요.');
    const target=reader();
    if(target){
      target.open(data.report,data.expiresAtMs);
      if(!data.adminPreview){
        window.TaekilCampaign?.activity('read_eunwol');
        if(window.TaekilReportJourney){
          companion?.remove();
          companion=document.createElement('div');
          companion.className='ew-companion';
          frame.after(companion);
          window.TaekilReportJourney.paid(route,companion);
        }
      }
    }else readyReport=data;
    if(accountStore.getItem(pendingKey)===data.id)accountStore.removeItem(pendingKey);
    if(panel.open)panel.close();
  }
  const hasReading=data=>['ready','paid','generating'].includes(data?.state)&&validId(data.id);
  function setReadingProgress(percent){
    progress.value=percent;
    progressNumber.textContent=percent+'%';
  }
  async function openReading(data,token){
    if(!accountStore.current(token)||!visible()||!hasReading(data))return;
    if(data.state==='ready'){display(data);return;}
    accountStore.setItem(pendingKey,data.id);
    const version=resetPanel('은월의 귀인운 본편');
    const active=()=>current(token,version)&&panel.open;
    const showProgress=(serverStart)=>{
      clearInterval(progressTimer);
      const started=Math.min(Date.now(),Number.isFinite(serverStart)?serverStart:Date.now());
      const update=()=>{
        if(!active())return;
        const estimate=window.TaekilWriteEstimate('eunwol',Date.now()-started);
        setReadingProgress(Math.max(progress.value,estimate.percent));
        progressTime.textContent=estimate.text;
      };
      meter.hidden=false;
      title.textContent='은월이 본편을 쓰고 있어요';
      status.textContent='사주와 고른 고민을 바탕으로 열두 달의 인연을 풀고 있어요.';
      update();
      const clock=setInterval(()=>active()?update():clearInterval(clock),450);
      progressTimer=clock;
    };
    const retry=(message)=>{
      meter.hidden=true;
      title.textContent='은월의 귀인운 본편';
      status.textContent=message;
      actions.replaceChildren(button('본편 만들기',()=>void openReading({...data,state:'paid'},token),true));
    };
    try{
      let result=data;
      if(data.state==='paid'){
        status.textContent='본편 작성에 필요한 AI 동의를 확인하고 있어요.';
        const agreed=await window.TaekilPrivacy?.confirmAI(generationBody);
        if(!active())return;
        if(!agreed){
          if(!data.adminPreview)window.TaekilReportJourney?.event(route,'consent');
          retry('본편을 만들려면 AI 풀이 안내를 확인해 주세요. 리포트 이용 내역은 내 기록에 남아 있어요.');return;
        }
        showProgress();
        result=await send({operation:'generate',id:data.id},token);
      }
      if(active()&&result.state==='generating')showProgress(result.startedAtMs);
      const started=Date.now();
      while(active()&&result.state==='generating'&&Date.now()-started<165000){
        await new Promise(resolve=>setTimeout(resolve,3000));
        if(!active())return;
        result=await send({operation:'open',id:data.id},token);
      }
      if(!active())return;
      if(result.state==='ready'){
        clearInterval(progressTimer);
        title.textContent='은월의 리포트가 완성됐어요';
        progressLabel.textContent='작성 완료';
        progressTime.hidden=true;
        setReadingProgress(100);
        status.textContent='잠시 후 본편이 열려요.';
        await new Promise(resolve=>setTimeout(resolve,650));
        if(active())display(result);
      }else if(result.state==='paid') {
        retry('본편이 아직 완성되지 않았어요. 추가 결제 없이 다시 만들 수 있어요.');
      }else{
        meter.hidden=true;
        status.textContent=result.state==='expired'?client.expiryMessage:'본편 상태는 내 기록에서 다시 확인할 수 있어요.';
      }
    }catch(error){
      if(active())retry(error.message||'본편을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
    }finally{
      if(active())clearInterval(progressTimer);
    }
  }
  async function openSaved(id,token,version) {
    const data=await send({operation:'open',id},token);
    if(!current(token,version))return;
    if(hasReading(data))void openReading(data,token);
    else if(data.state==='expired')status.textContent=client.expiryMessage;
    else status.textContent='아직 열 수 없어요. 결제 승인 뒤 다시 확인해 주세요.';
  }
  function login(coupon) {
    reopenOffer=!!selected;
    if(panel.open)panel.close();
    if(selected)client.openOfferLogin(route,selected,coupon);
    else openAuthModal(coupon?'redeem':'payment','귀인운');
  }

  function helperNext(topic,helper){
    const cue=[
      '새 일의 소개를 부탁하기 전에, 내가 원하는 역할을 한 문장으로 어떻게 전할까요? 본편에서 안부를 건넬 시기와 그때 꺼낼 말을 살펴보세요.',
      '비용이 생기는 부탁이라면 얼마까지 내가 맡겠다고 말할까요? 본편에서 돈 이야기를 꺼낼 말과 책임을 나누는 기준을 짚어 보세요.',
      '친구의 부탁을 거절하고도 편하게 안부를 묻고 싶다면 어떤 말을 남길까요? 본편에서 내게 맞는 표현과 다시 안부를 건넬 시기를 살펴보세요.'
    ][topic];
    return (helper?'첫 장의 단서는 ‘'+helper+'’입니다. ':'')+(cue||'도움을 청할 때 내게 맞는 첫마디를 찾아보세요.');
  }

  function offer(input,{openCoupon=false,jump=false}={}) {
    if(view.dataset.reader!=='preview')return;
    selected=input;
    const version=++revision;
    const status=gate.querySelector('[role=status]');
    const actions=gate.querySelector('.eunwol-actions');
    const subject=topics[input.topic]||'귀인운';
    gate.querySelector('h2').textContent=subject+', 누구에게 먼저 손을 내밀까요?';
    dockButton.textContent=subject+' 보기 · '+price.toLocaleString('ko-KR')+'원';
    window.TaekilReportCoupons.previewPrice(dockButton,price,subject+' 보기 · 쿠폰가 {price}');
    const guide=gate.querySelector('.ew-next-reading');
    if(guide){
      const helper=frame.contentDocument?.querySelector('#preview:not([hidden]) .preview-leaf h2')?.textContent;
      guide.textContent=helperNext(input.topic,helper);
    }
    const folios=gate.querySelector('.ew-folios');
    if(!folios.children.length&&window.TaekilPurchaseFolios){
      const gallery=window.TaekilPurchaseFolios(route);
      folios.append(gallery);
    }
    gate.hidden=false;
    status.replaceChildren();
    actions.replaceChildren();
    requestAnimationFrame(updateDock);
    if(jump)requestAnimationFrame(toGate);
    const token=accountStore.snapshot();
    window.TaekilReportJourney?.watch(route,'end',guide);
    window.TaekilReportJourney?.watch(route,'price',gate.querySelector('.ew-price strong'));
    if(!token.owner){
      status.textContent='로그인 후에도 입력한 정보가 그대로 이어져요.';
      const benefit=window.TaekilReportJourney?.benefit(route);
      if(benefit)actions.append(benefit);
      actions.append(button('로그인 후 6,900원 결제하기',()=>{
        if(!current(token,version)||gate.hidden)return;
        window.TaekilCampaign?.activity('buy_eunwol');
        login(false);
      },true),
        button('로그인 후 쿠폰 사용',()=>login(true)));
      return;
    }
    const buy=button(subject+' · '+price.toLocaleString('ko-KR')+'원 결제하기',async()=>{
      if(!current(token,version)||gate.hidden||!checkout.requireOpen())return;
      try{
        await checkout.run(async()=>{
          window.TaekilCampaign?.activity('buy_eunwol');
          latestOffer={token,input,at:Date.now()};
          window.TaekilReportJourney?.remember(route);
          const loaded=await checkout.loadSdk();
          if(!current(token,version)||gate.hidden)return false;
          if(!loaded){
            window.TaekilCampaign?.activity('openError_eunwol');
            status.textContent='결제창에 연결하지 못했어요. 잠시 후 다시 눌러 주세요.';
            return false;
          }
          const prepare=async benefit=>{
            try{return await send({operation:'prepare',comparison:input,checkout:true,
              allowResume:true,expectedPrice:price,...benefit},token);}
            catch(error){
              if(current(token,version)&&!gate.hidden)window.TaekilReportJourney?.event(route,'error');
              throw error;
            }
          };
          const data=await client.withDiscount(price,prepare,()=>current(token,version)&&!gate.hidden,'은월의 귀인운');
          if(!data||!current(token,version)||gate.hidden)return false;
          switch(data.state){
            case 'ready':
            case 'paid':
            case 'generating': void openReading(data,token);return false;
            case 'resume': return client.showResume(status,data,pendingKey,price,route);
            case 'pending':
              if(validId(data.id))accountStore.setItem(pendingKey,data.id);
              status.textContent=client.pendingMessage(data);
              return false;
            case 'paused': status.textContent='신규 결제를 잠시 중단했어요.';return false;
            default: {
              const opened=client.pay(data,{name,price,pendingKey,metricTopic:route,returnPath:'/?eunwolReport=1#eunwol',memo:'은월 귀인운 리포트 1건'});
              if(!opened)status.textContent='결제창을 열지 못했어요. 다시 시도해 주세요.';
              return opened;
            }
          }
        });
      }catch(error){if(current(token,version))status.textContent=error.message;}
    },true);
    buy.dataset.checkoutAction='';
    const useCoupon=window.TaekilReportCouponUse.control(product,async(passId,passOwner)=>{
      if(!current(passOwner,version)||gate.hidden)return;
      const data=await send({operation:'coupon-open',comparison:input,passId,switchToPass:true},passOwner);
      if(current(passOwner,version)&&!gate.hidden)void openReading(data,passOwner);
    },{openUsed:()=>void library()});
    const paused=document.createElement('p');
    paused.dataset.checkoutPaused='';
    paused.textContent='현재 신규 결제를 잠시 중단했어요.';
    window.TaekilReportCoupons.previewPrice(buy,price,subject+' · {price} 결제하기');
    actions.append(buy,paused,checkout.statusNote(),useCoupon);
    useCoupon.addEventListener('toggle',()=>{
      if(useCoupon.open&&visible()&&!gate.hidden)useCoupon.scrollIntoView({block:'nearest',behavior:'instant'});
    });
    if(openCoupon)useCoupon.open=true;
    client.resumeCoupon(route,input,useCoupon);
    if(window.TaekilReportJourney?.returned(route))latestOffer={token,input,at:Date.now()};
  }

  async function library(before=null) {
    const token=accountStore.snapshot();
    const pending=token.owner?accountStore.getItem(pendingKey):null;
    const version=resetPanel('구매한 리포트 확인');
    if(!token.owner){
      actions.append(button('로그인',()=>{selected=null;login(false)},true));
      return;
    }
    status.textContent='저장한 리포트를 찾고 있어요.';
    const reopen=async id=>{
      try{await openSaved(id,token,version);}
      catch(error){if(current(token,version))status.textContent=error.message;}
    };
    if(validId(pending)&&!before){
      try {
        const data=await send({operation:'open',id:pending},token);
        if(!current(token,version))return;
        if(hasReading(data)){void openReading(data,token);return;}
        if(data.state==='expired')accountStore.removeItem(pendingKey);
        else actions.append(button('결제 승인 다시 확인',()=>void reopen(pending),true));
      }catch(error){
        if(!current(token,version))return;
        if(error.code==='REPORT_NOT_FOUND')accountStore.removeItem(pendingKey);
        else actions.append(button('결제 승인 다시 확인',()=>void reopen(pending),true));
      }
    }
    try{
      const data=await send({operation:'list',summaryOnly:true,...(before?{before}:{})},token);
      if(!current(token,version)||!panel.open)return;
      const fmt=new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeZone:'Asia/Seoul'});
      for(const report of data.reports||[]){
        if(!validId(report.id))continue;
        const row=button('은월의 귀인운 · '+fmt.format(report.createdAtMs),()=>void reopen(report.id));
        actions.append(row);
        const expiry=client.libraryExpiry(report.expiresAtMs);
        if(expiry)actions.append(expiry);
      }
      if(validId(data.next))actions.append(button('다음 리포트 보기',()=>void library(data.next)));
      status.textContent=data.reports?.length?'읽을 리포트를 골라 주세요.':
        validId(pending)?'승인 후 이곳에서 다시 확인할 수 있어요.':'저장된 은월 리포트가 아직 없어요.';
    }catch(error){if(current(token,version))status.textContent=error.message;}
  }

  async function loadSaved(before=null) {
    const token=accountStore.snapshot();
    if(!token.owner){openAuthModal();return;}
    const version=++listVersion;
    const currentList=()=>version===listVersion&&accountStore.current(token);
    savedButton.disabled=true;
    if(!before)savedList.replaceChildren();
    savedStatus.textContent='구매한 리포트를 불러오고 있어요.';
    try{
      const data=await send({operation:'list',summaryOnly:true,...(before?{before}:{})},token);
      if(!currentList())return;
      const fmt=new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeZone:'Asia/Seoul'});
      for(const report of data.reports||[]){
        if(!validId(report.id))continue;
        const row=document.createElement('article');
        row.className='eunwol-library-item';
        const copy=document.createElement('div');
        const added=document.createElement('strong');
        added.textContent=report.createdAtMs?fmt.format(report.createdAtMs):name;
        copy.append(added);
        const expiry=client.libraryExpiry(report.expiresAtMs);
        if(expiry)copy.append(expiry);
        const open=button('리포트 읽기',async()=>{
          open.disabled=true;
          try{
            const saved=await send({operation:'open',id:report.id},token);
            if(!accountStore.current(token)||!document.getElementById('view-history')?.classList.contains('visible'))return;
            if(hasReading(saved)){goTo(route);mount();void openReading(saved,token);}
            else savedStatus.textContent=saved.state==='expired'?client.expiryMessage:'저장된 리포트를 확인하지 못했어요.';
          }catch(error){if(accountStore.current(token))savedStatus.textContent=error.message;}
          finally{open.disabled=false;}
        });
        row.append(copy,open);
        savedList.append(row);
      }
      if(validId(data.next)){
        const more=button('더 보기',()=>{more.remove();void loadSaved(data.next);});
        savedList.append(more);
      }
      savedStatus.textContent=savedList.childElementCount?'발급된 귀인운 리포트를 다시 읽을 수 있어요.':'저장된 귀인운 리포트가 아직 없어요.';
    }catch(error){if(currentList())savedStatus.textContent=error.message;}
    finally{if(currentList())savedButton.disabled=false;}
  }

  function showHistory(){openReportHistory();void loadSaved();}

  async function returnFromCheckout() {
    const url=new URL(window.location.href);
    const token=accountStore.snapshot();
    if(checkingReturn||!visible()||!token.owner||!url.searchParams.has('eunwolReport'))return;
    checkingReturn=true;
    try {
      await library();
    } finally {
      checkingReturn=false;
    }
    if(!visible()||accountStore.owner()!==token.owner)return;
    if(!accountStore.current(token)){
      // The normal login initialization can invalidate an in-flight request
      // for the same account just as PayApp returns.
      void returnFromCheckout();
      return;
    }
    const updated=new URL(window.location.href);
    updated.searchParams.delete('eunwolReport');
    history.replaceState(null,'',updated);
  }
  let mounted=false;
  function mount() {
    if(chatReturn&&!document.getElementById('view-home').classList.contains('visible'))setChatReturn(null);
    if(mounted===visible())return;
    mounted=visible();
    if(!visible()){
      if(panel.open)panel.close();
      return;
    }
    const entryUrl=new URL(location.href);
    if(entryUrl.searchParams.get('eunwolIntake')==='1'){
      entryUrl.searchParams.delete('eunwolIntake');
      history.replaceState(null,'',entryUrl);
      startIntake();
      return;
    }
    if(!frame.getAttribute('src'))frame.src='/eunwol/?v=9';
    setReaderViewport();
    if(selected&&!gate.hidden)offer(selected);
    returnFromCheckout();
  }

  let chatReturn=null;
  const chatExit=document.getElementById('consultationExit');
  function setChatReturn(ticket){
    chatReturn=ticket;
    if(!chatExit)return;
    chatExit.textContent=ticket?'리포트로':'홈으로';
    chatExit.setAttribute('aria-label',ticket?'은월 리포트 읽던 쪽으로 돌아가기':'상담 화면에서 홈으로 돌아가기');
  }
  function returnToReading(){
    const saved=chatReturn;
    setChatReturn(null);
    if(!saved||!accountStore.current(saved.owner))return;
    if(document.getElementById('aiChatSetup').style.display==='block')document.getElementById('consultationExit').click();
    goTo(route);
    requestAnimationFrame(()=>{if(visible()&&accountStore.current(saved.owner))reader()?.resume(saved.page);});
  }
  chatExit?.addEventListener('click',()=>{
    if(chatReturn&&(!chatReturn.conversation||(chatReturn.conversation===window.__aiConversationId&&window.__aiConsultantId==='eunwol')))returnToReading();
    else if(chatReturn)setChatReturn(null);
  });
  async function ask(profile,question,page){
    if(!visible()||view.dataset.reader!=='book')return;
    const owner=accountStore.snapshot();
    if(!owner.owner){openAuthModal();return;}
    setChatReturn(null);
    goTo('home');
    const chat=document.getElementById('aiChatPanel');
    if(chat.style.display==='flex')document.getElementById('consultationExit').click();
    const ticket={owner,page,conversation:null};
    setChatReturn(ticket);
    try{
      showAiChatSetupStep({deferAgeConfirmation:true});
      fillAiChatDateSelects();
      const years=document.getElementById('aiChatYear');
      if(profile.y<1940&&!Array.from(years.options).some(opt=>opt.value===String(profile.y))){
        years.add(new Option(profile.y+'년',String(profile.y)));
      }
      for(const [field,value] of Object.entries({SavedProfile:'',Year:profile.y,Month:profile.m,Day:profile.d,
        CalType:'solar',Hour:profile.hourValue,Gender:'unknown',ProfileName:'나',Relation:'본인',CompareProfile:'',CompareProfile2:''})){
        const element=document.getElementById('aiChat'+field);
        if(element)element.value=String(value);
      }
      document.getElementById('aiChatLeap').checked=false;
      window.__freeReportSnapshot=undefined;
      window.dispatchEvent(new CustomEvent('taekilso:freeReportHandoff'));
      await startAiChat({source:'free-report',consultantId:'eunwol'});
      if(chatReturn!==ticket||!accountStore.current(owner))return;
      if(chat.style.display!=='flex'||window.__aiConsultantId!=='eunwol'){
        if(document.getElementById('view-home').classList.contains('visible'))returnToReading();
        return;
      }
      ticket.conversation=window.__aiConversationId;
      window.prepareAiQuestion?.(question);
    }catch{
      if(chatReturn===ticket&&accountStore.current(owner)){
        returnToReading();
        showToast('상담을 열지 못했어요. 잠시 뒤 다시 시도해 주세요.');
      }
    }
  }

  function setReaderViewport(){
    if(!visible())return;
    reader()?.viewport?.(Math.max(420,window.innerHeight-topHeight()));
    updateDock();
  }

  panel.querySelector('[data-eunwol-close]').onclick=()=>panel.close();
  panel.addEventListener('close',()=>{
    if(panel.open)return;
    clearInterval(progressTimer);
    revision++;updateDock();
    if(!gate.hidden&&selected&&visible())offer(selected);
  });
  savedButton.addEventListener('click',()=>void loadSaved());
  frame.addEventListener('load',()=>{
    if(!reader()){
      if(frame.getAttribute('src')&&frame.contentDocument?.URL!=='about:blank'){
        if(!retryFrame){
          retryFrame=button('은월의 귀인운 다시 불러오기',()=>{
            frame.loading='eager';
            frame.src='/eunwol/?v=9';
          },true);
          frame.before(retryFrame);
        }
        frame.style.display='none';
        dock.hidden=true;
      }
      return;
    }
    if(retryFrame){
      retryFrame.remove();
      retryFrame=null;
      frame.style.removeProperty('display');
    }
    setReaderViewport();
    if(readyReport&&visible()){
      const data=readyReport;
      readyReport=null;
      display(data);
    }
    if(showPendingPreview())return;
    const returned=visible()&&window.TaekilAccountAge.takeReturnedOffer(route);
    if(returned&&reader()){
      try{reader().read(returned);requestAnimationFrame(toGate);}
      catch{selected=null;}
    }
  });
  window.addEventListener('taekilso:authChanged',()=>{
    const next=accountStore.owner();
    if(next!==owner){
      listVersion++;
      savedButton.disabled=false;
      savedList.replaceChildren();
      savedStatus.textContent='나를 돕는 인연과 열두 달의 흐름';
    }
    if(owner&&next!==owner){
      setChatReturn(null);
      readyReport=null;
      latestOffer=null;
      if(companion){companion.remove();companion=null;}
      pendingPreview=null;
      latestEntry=null;
      reopenOffer=false;
      selected=null;
      if(panel.open)panel.close();
      reader()?.clear();
    }else if(next&&next!==owner&&selected&&!gate.hidden){
      offer(selected,{jump:reopenOffer});
      reopenOffer=false;
    }
    owner=next;
    returnFromCheckout();
  });
  window.addEventListener('pageshow',returnFromCheckout);
  window.addEventListener('resize',setReaderViewport);
  const viewChanges=new MutationObserver(mount);
  for(const element of [view,document.getElementById('view-home')])viewChanges.observe(element,{attributes:true,attributeFilter:['class']});
  window.TaekilEunwolAccess=Object.freeze({
    height(px){if(Number.isSafeInteger(px)&&px>0&&frame.style.height!==px+'px'){frame.style.height=px+'px';updateDock();}},
    profiles(){
      if(!accountStore.owner())return [];
      return getSajuVault().filter(profile=>profile.relation==='본인').flatMap(profile=>{
        const ymd=String(profile.y)+String(profile.m).padStart(2,'0')+String(profile.d).padStart(2,'0');
        if(!/^\d{8}$/.test(ymd))return [];
        return [{name:String(profile.name||'나').slice(0,20),ymd,hourValue:String(profile.hourValue??'unknown'),cal:profile.calType==='lunar'?(profile.isLeap?2:1):0}];
      });
    },
    scroll,offer,showHistory,setMode,ask,startIntake,openPreview,resumeOffer
  });
  mount();
})();
