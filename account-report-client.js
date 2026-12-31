(() => {
  'use strict';
  const checkout = window.TaekilCheckout;
  const retentionNotice = '결제 승인일부터 1년간 열람·보관';
  const expiryMessage = '리포트의 1년 보관 기간이 끝났어요.';
  const adminLabel = '관리자용 전체 리포트 열기';
  function canPreviewAsAdmin() {
    return typeof isAdmin==='function'&&isAdmin()&&firebaseAuthUser?.emailVerified===true&&
      firebaseAuthUser.providerData?.some(provider=>provider.providerId==='google.com')===true;
  }
  const koreaDateTime = new Intl.DateTimeFormat('ko-KR',{
    dateStyle:'long',timeStyle:'short',timeZone:'Asia/Seoul'
  });
  const koreaDate = new Intl.DateTimeFormat('ko-KR',{dateStyle:'long',timeZone:'Asia/Seoul'});
  function libraryExpiry(expiresAtMs) {
    if(!Number.isSafeInteger(expiresAtMs)||expiresAtMs<=0)return null;
    const note=document.createElement('span');
    note.className='history-report-expiry';
    const time=document.createElement('time');
    time.dateTime=new Date(expiresAtMs).toISOString();
    time.textContent=koreaDate.format(expiresAtMs);
    note.append('열람 기한 ',time);
    return note;
  }
  function expiryNote(expiresAtMs) {
    if(!Number.isSafeInteger(expiresAtMs)||expiresAtMs<=0)return null;
    const note=document.createElement('p');
    note.className='report-expiry-note';
    const time=document.createElement('time');
    time.dateTime=new Date(expiresAtMs).toISOString();
    time.textContent=koreaDateTime.format(expiresAtMs);
    note.append('열람 기한 ',time,' (한국시간)');
    return note;
  }

  // A trip to PayApp is not proof of purchase. Keep only a short-lived shortcut
  // in this tab. The existing library always checks access on the server.
  const destinations=new Map([
    ['taekilso_newyear_report_pending_v1',['신년운세','[data-year-account-entry]']],
    ['seohwa-pending-report-v1',['연애운','#loadSeohwaReports']],
    ['featured-pending-report-v1-dogyeom',['재물운','#loadSeohwaReports']],
    ['featured-pending-report-v1-ijun',['재회운','#loadSeohwaReports']],
    ['featured-pending-report-v1-mujin',['직업·이직운','#loadSeohwaReports']],
    ['taekilso_pending_eunwol_report',['귀인운','#eunwolLoadLibrary']],
    ['taekilso_pending_relationship_report',['두 사람 궁합','#relationshipLoadLibrary']],
    ['taekilso_pending_date_report',['정밀 택일','#dateReportLoadLibrary']]
  ]);
  const reminderLifetime=30*60*1000;
  let reminderNode,reminderTimer,previousScope;
  function reminderScope(){
    return window.accountStore?.owner()?accountStore.key('taekilso_checkout_return_v1'):null;
  }
  function rememberCheckout(key){
    if(!destinations.has(key))return;
    try{
      const scope=reminderScope();
      if(!scope)return;
      sessionStorage.setItem(scope,JSON.stringify({key,until:Date.now()+reminderLifetime}));
      refreshReminder();
    }catch{} // Storage can be unavailable in a private browser.
  }
  function recentCheckout(){
    const scope=reminderScope();
    if(!scope)return;
    try{
      const item=JSON.parse(sessionStorage.getItem(scope)||'null');
      if(!item)return;
      const left=item.until-Date.now();
      if(destinations.has(item.key)&&Number.isSafeInteger(item.until)&&left>0&&left<=reminderLifetime&&accountStore.getItem(item.key))return item;
      sessionStorage.removeItem(scope);
    }catch{}
  }
  function clearCheckoutReminder(key){
    if(recentCheckout()?.key!==key)return;
    try{sessionStorage.removeItem(reminderScope());}catch{}
    removeReminder();
  }
  function removeReminder(){
    clearTimeout(reminderTimer);
    reminderNode?.remove();
    reminderNode=null;
  }
  function refreshReminder(){
    removeReminder();
    const scope=reminderScope();
    if(previousScope&&previousScope!==scope){
      try{sessionStorage.removeItem(previousScope);}catch{}
    }
    previousScope=scope;
    if(!scope||document.hidden)return;
    const item=recentCheckout();
    if(!item)return;
    reminderTimer=setTimeout(refreshReminder,item.until-Date.now()+1);
    const home=document.getElementById('homeDirectory');
    if(!home||!document.getElementById('view-home')?.classList.contains('visible'))return;
    const token=accountStore.snapshot();
    const [title,selector]=destinations.get(item.key);
    const row=document.createElement('aside');
    row.className='report-return-reminder';
    const check=document.createElement('button'),close=document.createElement('button');
    check.type=close.type='button';
    const caption=document.createElement('span'),label=document.createElement('strong');
    caption.textContent='승인 알림을 받았다면 다시 결제하지 마세요.';
    label.textContent=title+' 구매 내역 확인 ›';
    check.append(caption,label);
    close.textContent='×';
    close.setAttribute('aria-label','결제 안내 닫기');
    const current=()=>row===reminderNode&&accountStore.current(token)&&recentCheckout()?.until===item.until;
    close.onclick=()=>{if(current())clearCheckoutReminder(item.key);else refreshReminder();};
    check.onclick=()=>{
      if(!current())return refreshReminder();
      openReportHistory();
      const load=document.querySelector('#historyReportsPanel '+selector);
      if(!load||!accountStore.current(token))return;
      load.focus({preventScroll:true});
      if(!load.disabled)load.click();
      // Use the annual reader's existing account-only layout so a lazily
      // rendered public sample cannot move the status thousands of pixels.
      if(load.hasAttribute?.('data-year-account-entry')){
        document.getElementById('view-newyear')?.classList.add('annual-personal-checkout');
      }
      // Let the router reset the outgoing view first. Annual opens a separate
      // account page, while the other checks stay inside the history panel.
      window.requestAnimationFrame?.(()=>{
        if(!accountStore.current(token))return;
        if(load.closest('#view-history.visible #historyReportsPanel.active')){
          load.scrollIntoView({block:'center',behavior:'instant'});
        }else if(load.hasAttribute('data-year-account-entry')){
          const annual=document.querySelector('#view-newyear.visible .newyear-account');
          if(annual&&!annual.querySelector('.annual-report-cover'))annual.scrollIntoView({block:'start',behavior:'instant'});
        }
      });
    };
    row.append(check,close);
    reminderNode=row;
    home.prepend(row);
  }
  if(window.accountStore&&typeof document.getElementById==='function'){
    const home=document.getElementById('view-home');
    if(home){
      new MutationObserver(refreshReminder).observe(home,{attributes:true,attributeFilter:['class']});
      for(const name of ['pageshow','taekilso:authChanged'])window.addEventListener(name,refreshReminder);
      window.addEventListener('pagehide',removeReminder);
      document.addEventListener('visibilitychange',refreshReminder);
      refreshReminder();
    }
  }

  async function request(endpoint, payload, token, timeout = 15000) {
    const headers = await getAiRequestHeaders();
    if (!accountStore.current(token) || !headers.Authorization) {
      throw new Error('로그인한 계정을 확인한 뒤 다시 시도해 주세요.');
    }
    if(payload.operation==='coupon-open')timeout=Math.max(timeout,40000);
    const res = await fetch(endpoint,{
      method:'POST', headers, body:JSON.stringify(payload), signal:AbortSignal.timeout(timeout)
    });
    const data = await res.json();
    if (!res.ok) throw Object.assign(new Error(data.message || '리포트를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.'),{code:data.error});
    if(data?.id&&accountStore.current(token)&&['ready','paid','generating','owned','cancelled','expired','refunded','partially_refunded','superseded'].includes(data.state)){
      const item=recentCheckout();
      if(item&&accountStore.getItem(item.key)===data.id)clearCheckoutReminder(item.key);
    }
    return data;
  }

  function openOfferLogin(route, comparison, coupon = false, purchase = true) {
    const label=({'relationship-report':'두 사람 궁합',eunwol:'귀인운',tool:'택일'})[route];
    openAuthModal(coupon?'redeem':'payment',label);
    window.TaekilAccountAge.setLoginOffer({route,comparison,coupon});
    const id=route==='tool'?(comparison?.event==='이사'?'moving':comparison?.event==='개업'?'opening':'date')
      :route==='relationship-report'?'relationship':route;
    window.TaekilReportJourney?.loginIntent(!coupon&&purchase?id:null);
  }

  function resumeCoupon(route, comparison, panel) {
    if (!window.TaekilAccountAge.takeCouponIntent(route, comparison)) return;
    const token = accountStore.snapshot();
    requestAnimationFrame(() => {
      if (!panel?.isConnected || !panel.closest('.view.visible') || !accountStore.current(token)) return;
      panel.open = true;
      panel.querySelector('summary')?.focus({preventScroll:true});
      panel.scrollIntoView({block:'start',behavior:'instant'});
    });
  }

  // A quote never creates an order. Recheck the amount and owner before reserving it.
  async function withDiscount(price,send,current,product='리포트') {
    const coupons=window.TaekilReportCoupons;
    const saving=coupons?.visibleSaving?.(price)||0;
    const result=await send({nextReport:true,allowHeldPrice:true,canReplaceUnpaid:true});
    if(!current())return null;
    const held=result.state==='discount-held';
    if(!held&&result.state!=='next-discount'){
      // Another tab may have spent the advertised benefit during this request.
      if(['resume','checkout'].includes(result.state)&&saving&&result.price!==price-saving){
        coupons?.invalidate();
        throw Error('쿠폰 사용 상태가 바뀌었어요. 결제창을 열기 전에 현재 금액을 다시 확인해 주세요.');
      }
      return result;
    }
    const amount=held?(result.amount??1000):result.amount;
    if(!Number.isSafeInteger(price)||!Number.isSafeInteger(result.price)||![1000,2000].includes(amount)||result.price<=0||(held?(!result.heldOrderId||result.price!==price):result.price!==price-amount))throw Error('할인 금액을 확인하지 못했어요.');
    const money=n=>n.toLocaleString('ko-KR')+'원';
    const dialog=document.createElement('dialog');
    dialog.className='next-report-dialog';
    dialog.setAttribute('aria-label','리포트 할인 확인');
    dialog.innerHTML='<p>첫 구매 감사 쿠폰</p><h3 tabindex="-1" autofocus>1,000원 할인 적용</h3>'+
      '<div class="order-breakdown"><dl><dt class="order-book"></dt><dd class="order-list"></dd>'+
      '<dt class="order-discount"></dt><dd class="order-saving"></dd>'+
      '<dt>최종 결제 금액</dt><dd class="order-total"></dd></dl></div>'+
      '<small>계정당 한 번, 결제가 완료되면 사용돼요.</small>'+
      '<button type="button"></button><button type="button">나중에 결제하기</button>';
    dialog.querySelector('.order-book').textContent=product;
    dialog.querySelector('.order-list').textContent=money(price);
    dialog.querySelector('.order-discount').textContent=held?'이번 주문 할인 미적용':'쿠폰 할인';
    dialog.querySelector('.order-saving').textContent=held?'0원':'−'+money(amount);
    dialog.querySelector('.order-total').textContent=money(result.price);
    if(amount===2000){
      dialog.querySelector('p').textContent='첫 가입 쿠폰';
      dialog.querySelector('h3').textContent='2,000원 할인 적용';
    }else if(result.discountPassId||held){
      dialog.querySelector('p').textContent=held?'리포트 할인쿠폰':'등록한 할인쿠폰';
      dialog.querySelector('small').textContent='결제가 완료되면 한 장이 사용돼요.';
    }
    if(held){
      dialog.querySelector('h3').textContent=money(amount)+' 할인 적용 대기 중';
      dialog.querySelector('small').textContent='할인 쿠폰은 다른 주문에 적용 중이에요. 기존 요청이 취소된 뒤 할인을 쓰시거나, 지금 정가로 결제할 수 있어요.';
    }
    const [yes,no]=dialog.querySelectorAll('button');
    yes.textContent=(held?'정가 ':'')+money(result.price)+' 결제창으로';
    if(result.replaceUnpaidId){
      dialog.querySelector('small').textContent='기존 미결제 요청을 취소하고 할인을 적용해요. 이미 결제하거나 입금하셨다면 진행하지 마세요.';
      yes.textContent='요청 취소 후 '+money(result.price)+' 결제창으로';
      no.textContent='기존 요청 유지';
    }
    document.body.append(dialog);
    const leave=()=>dialog.close();
    let ok;
    try{
      ok=await new Promise(resolve=>{
        dialog.onclose=()=>resolve(dialog.returnValue==='apply');
        no.onclick=leave; yes.onclick=()=>dialog.close('apply');
        window.addEventListener('hashchange',leave);
        dialog.showModal();
      });
    } finally {
      window.removeEventListener('hashchange',leave);
      dialog.remove();
    }
    if(!ok||!current())return null;
    const order=await send(held
      ? {nextReport:true,allowHeldPrice:true,heldOrderId:result.heldOrderId,confirmedPrice:price}
      : {nextReport:true,discountConfirmed:amount,...(result.discountPassId&&{discountPassId:result.discountPassId}),
         ...(result.replaceUnpaidId&&{canReplaceUnpaid:true,replaceUnpaidId:result.replaceUnpaidId})});
    if(!current())return null;
    if(['checkout','resume'].includes(order.state)&&(held?((order.price??price)!==price||order.discount):(order.price!==price-amount||order.discount!==amount))){
      throw Error('결제 금액이 바뀌었어요. 다시 확인해 주세요.');
    }
    coupons?.invalidate();
    window.dispatchEvent?.(new Event('taekilso:walletChanged'));
    return order;
  }

  function recordHandoff(metricTopic,journeyId,stage){
    if(metricTopic)window.TaekilCampaign?.activity(stage+'_'+metricTopic);
    // Older library orders don't carry the event. Do not guess the sub-product.
    if(metricTopic==='date'&&['date','moving','opening'].includes(journeyId))
      window.TaekilReportJourney?.event(journeyId,stage);
  }

  function pay(data, { price, name, payAppName = name, pendingKey, returnFlag, returnPath, memo, metricTopic, journeyId }) {
    if([1000,2000].includes(data.discount) && price>data.discount)price-=data.discount;
    if (data.state !== 'checkout' || data.price !== price || data.name !== name ||
        !checkout.requireOpen() || !window.PayApp) return false;
    accountStore.setItem(pendingKey,data.id);
    window.PayApp.setParam({
      userid:PAYAPP_USERID,shopname:'택일소',goodname:payAppName,price:String(price),
      recvphone:'01000000000',smsuse:'n',checkretry:'y',redirectpay:'1',
      returnurl:location.origin+(returnPath || '/?'+returnFlag+'=1#history'),
      feedbackurl:PAYAPP_FEEDBACK_URL,var1:data.orderId,memo
    });
    window.PayApp.setTarget('_self');
    try {
      window.PayApp.payrequest();
      rememberCheckout(pendingKey);
    } catch (error) {
      recordHandoff(metricTopic,journeyId,'openError');
      throw error;
    }
    recordHandoff(metricTopic,journeyId,'checkout');
    return true;
  }

  function showResume(status,data,pendingKey,purchasePrice,metricTopic,journeyId){
    const url=new URL(data.resumeUrl);
    if(url.protocol!=='https:' || !['payapp.kr','www.payapp.kr','lite.payapp.kr'].includes(url.hostname) ||
        url.username || url.password || url.port) throw new Error('결제 주소를 확인하지 못했어요. 잠시 후 다시 확인해 주세요.');
    const owner=accountStore.snapshot();
    const orderPrice=data.price ?? purchasePrice;
    if(data.price!=null && (!Number.isSafeInteger(data.price)||data.price<=0))throw new Error('결제 금액을 확인하지 못했어요.');
    if(purchasePrice>0 && (purchasePrice===orderPrice||[1000,2000].includes(data.discount)&&purchasePrice-data.discount===orderPrice)){
      if(!accountStore.current(owner)||!checkout.requireOpen())return false;
      accountStore.setItem(pendingKey,data.id);
      status.textContent='';
      try{
        window.location.assign(url.href);
        rememberCheckout(pendingKey);
      }catch(error){
        recordHandoff(metricTopic,journeyId,'openError');
        throw error;
      }
      recordHandoff(metricTopic,journeyId,'checkout');
      return true;
    }
    const link=document.createElement('a');
    link.href=url.href;
    link.className='btn';
    link.textContent=orderPrice ? orderPrice.toLocaleString('ko-KR')+'원 결제하기' : '결제하기';
    link.rel='noreferrer';
    link.target='_self';
    link.addEventListener('click',event=>{
      if(!accountStore.current(owner) || !checkout.requireOpen()){event.preventDefault();return;}
      accountStore.setItem(pendingKey,data.id);
      rememberCheckout(pendingKey);
      recordHandoff(metricTopic,journeyId,'checkout');
    });
    const note=purchasePrice ? '앞서 신청한 주문의 금액이 달라요. 금액을 확인해 주세요. ' : '';
    status.replaceChildren(document.createTextNode(note),link);
    return false;
  }
  function pendingMessage(data){
    if(data.waiting==='deposit') return '가상계좌 입금을 기다리고 있어요. 입금 후 내 기록을 다시 확인해 주세요.';
    if(data.waiting==='declined') return '페이앱에서 결제 요청을 접수하지 못했어요. 30초 뒤 다시 눌러 주세요.';
    return '결제 상태를 확인하고 있어요. 승인 알림을 받았다면 다시 결제하지 마세요. 내 리포트에서 구매 내역을 다시 확인해 주세요.';
  }
  function revealReportStart(report){
    const heading=report.querySelector('h3');
    heading.tabIndex=-1;
    heading.focus({preventScroll:true});
    report.scrollIntoView({block:'start',behavior:'instant'});
  }

  window.TaekilAccountReport = {request,withDiscount,revealReportStart,openOfferLogin,resumeCoupon,pay,showResume,clearCheckoutReminder,pendingMessage,retentionNotice,expiryMessage,expiryNote,libraryExpiry,adminLabel,canPreviewAsAdmin};
})();
