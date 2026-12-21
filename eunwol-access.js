(() => {
  'use strict';
  const view=document.getElementById('view-eunwol');
  if (!view) return;
  const frame=view.querySelector('iframe');
  const panel=view.querySelector('dialog');
  const title=panel.querySelector('h2');
  const status=panel.querySelector('[role=status]');
  const actions=panel.querySelector('.eunwol-actions');
  const savedStatus=document.getElementById('eunwolLibraryStatus');
  const savedList=document.getElementById('eunwolLibraryList');
  const savedButton=document.getElementById('eunwolLoadLibrary');
  const product='taekilso_eunwol_report';
  const name='은월의 귀인운 리포트';
  const price=5900;
  const route='eunwol';
  const pendingKey='taekilso_pending_eunwol_report';
  const endpoint='https://taekilso-api-jhqz3vlila-du.a.run.app/api/eunwol-report';
  const client=window.TaekilAccountReport;
  const checkout=window.TaekilCheckout;
  let selected=null;
  let reopenOffer=false;
  let owner=accountStore.owner();
  let revision=0;
  let readyReport=null;
  let checkingReturn=false;
  let listVersion=0;

  const visible=()=>view.classList.contains('visible');
  const reader=()=>frame.contentWindow?.TaekilEunwolReader;
  const send=(payload,token)=>client.request(endpoint,payload,token);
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
    if(visible())window.scrollTo({top:Math.max(0,window.scrollY+frame.getBoundingClientRect().top+top-76),behavior:'instant'});
  }
  function resetPanel(heading) {
    revision++;
    title.textContent=heading;
    status.textContent='';
    actions.replaceChildren();
    if(!panel.open)panel.showModal();
    return revision;
  }
  function current(token,version) {
    return visible()&&accountStore.current(token)&&revision===version;
  }
  function display(data) {
    if(data.state!=='ready'||!validId(data.id))throw Error('열람할 리포트를 확인하지 못했어요.');
    const target=reader();
    if(target)target.open(data.report,data.expiresAtMs);
    else readyReport=data;
    if(accountStore.getItem(pendingKey)===data.id)accountStore.removeItem(pendingKey);
    if(panel.open)panel.close();
  }
  async function openSaved(id,token,version) {
    const data=await send({operation:'open',id},token);
    if(!current(token,version))return;
    if(data.state==='ready')display(data);
    else if(data.state==='expired')status.textContent=client.expiryMessage;
    else status.textContent='아직 열 수 없어요. 결제 승인 뒤 다시 확인해 주세요.';
  }
  function login(coupon) {
    reopenOffer=!!selected;
    if(panel.open)panel.close();
    if(selected)client.openOfferLogin(route,selected,coupon);
    else openAuthModal();
  }

  function offer(input,{openCoupon=false}={}) {
    if(!visible())return;
    selected=input;
    const version=resetPanel(name);
    const token=accountStore.snapshot();
    if(!token.owner){
      status.textContent='로그인하면 결제하거나 등록한 쿠폰으로 이어 읽을 수 있어요.';
      actions.append(button('로그인하고 이어 읽기',()=>login(false),true),
        button('로그인하고 쿠폰 사용',()=>login(true)));
      return;
    }
    const buy=button(price.toLocaleString('ko-KR')+'원 결제하기',async()=>{
      if(!current(token,version)||!panel.open||!checkout.requireOpen())return;
      try{
        await checkout.run(async()=>{
          if(!await checkout.loadSdk()||!current(token,version)||!panel.open)return false;
          const data=await client.withDiscount(price,benefit=>send({operation:'prepare',comparison:input,checkout:true,
            allowResume:true,expectedPrice:price,...benefit},token),()=>current(token,version)&&panel.open);
          if(!data||!current(token,version)||!panel.open)return false;
          switch(data.state){
            case 'ready': display(data);return false;
            case 'resume': return client.showResume(status,data,pendingKey,price);
            case 'pending':
              if(validId(data.id))accountStore.setItem(pendingKey,data.id);
              status.textContent=client.pendingMessage(data);
              return false;
            case 'paused': status.textContent='신규 결제를 잠시 중단했어요.';return false;
            default: {
              const opened=client.pay(data,{name,price,pendingKey,returnPath:'/?eunwolReport=1#eunwol',memo:'은월 귀인운 리포트 1건'});
              if(!opened)status.textContent='결제창을 열지 못했어요. 다시 시도해 주세요.';
              return opened;
            }
          }
        });
      }catch(error){if(current(token,version))status.textContent=error.message;}
    },true);
    buy.dataset.checkoutAction='';
    const useCoupon=window.TaekilReportCouponUse.control(product,async(passId,passOwner)=>{
      if(!current(passOwner,version)||!panel.open)return;
      const data=await send({operation:'coupon-open',comparison:input,passId,switchToPass:true},passOwner);
      if(current(passOwner,version)&&panel.open)display(data);
    },{openUsed:()=>void library()});
    const note=document.createElement('p');
    note.textContent='결제 승인일부터 1년간 열람';
    actions.append(note,buy,useCoupon);
    if(openCoupon)useCoupon.open=true;
    client.resumeCoupon(route,input,useCoupon);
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
        if(data.state==='ready'){display(data);return;}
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
            if(saved.state==='ready'){goTo(route);mount();display(saved);}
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
  function mount() {
    if(!visible()){
      if(panel.open)panel.close();
      return;
    }
    if(!frame.getAttribute('src'))frame.src='/eunwol/index.html?v=2';
    setReaderViewport();
    returnFromCheckout();
  }

  function setReaderViewport(){
    if(visible())reader()?.viewport?.(Math.max(420,window.innerHeight-132));
  }

  panel.querySelector('[data-eunwol-close]').onclick=()=>panel.close();
  panel.addEventListener('close',()=>{if(!panel.open)revision++;});
  savedButton.addEventListener('click',()=>void loadSaved());
  frame.addEventListener('load',()=>{
    setReaderViewport();
    if(readyReport&&visible()){
      const data=readyReport;
      readyReport=null;
      display(data);
    }
    const returned=visible()&&window.TaekilAccountAge.takeReturnedOffer(route);
    if(returned&&reader()){
      try{reader().read(returned);offer(returned);}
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
      readyReport=null;
      reopenOffer=false;
      selected=null;
      if(panel.open)panel.close();
      reader()?.clear();
    }else if(next&&!owner&&reopenOffer&&selected&&visible()){
      reopenOffer=false;
      offer(selected);
    }
    owner=next;
    returnFromCheckout();
  });
  window.addEventListener('pageshow',returnFromCheckout);
  window.addEventListener('resize',setReaderViewport);
  new MutationObserver(mount).observe(view,{attributes:true,attributeFilter:['class']});
  window.TaekilEunwolAccess=Object.freeze({
    height(px){if(Number.isSafeInteger(px)&&px>0&&frame.style.height!==px+'px')frame.style.height=px+'px';},
    profiles(){
      if(!accountStore.owner())return [];
      return getSajuVault().filter(profile=>profile.relation==='본인').flatMap(profile=>{
        const ymd=String(profile.y)+String(profile.m).padStart(2,'0')+String(profile.d).padStart(2,'0');
        if(!/^\d{8}$/.test(ymd))return [];
        return [{name:String(profile.name||'나').slice(0,20),ymd,cal:profile.calType==='lunar'?(profile.isLeap?2:1):0}];
      });
    },
    scroll,offer,showHistory
  });
  mount();
})();
