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
    return data;
  }

  function openOfferLogin(route, comparison, coupon = false) {
    const label=({'relationship-report':'두 사람 궁합',eunwol:'귀인운',tool:'택일'})[route];
    openAuthModal(coupon?'redeem':'payment',label);
    window.TaekilAccountAge.setLoginOffer({route,comparison,coupon});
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
  async function withDiscount(price,send,current) {
    const result=await send({nextReport:true,allowHeldPrice:true,canReplaceUnpaid:true});
    const held=result.state==='discount-held';
    if(!held&&result.state!=='next-discount')return result;
    if(!current())return null;
    const amount=held?(result.amount??1000):result.amount;
    if(![1000,2000].includes(amount)||result.price<=0||(held?(!result.heldOrderId||result.price!==price):result.price!==price-amount))throw Error('할인 금액을 확인하지 못했어요.');
    const money=n=>n.toLocaleString('ko-KR')+'원';
    const dialog=document.createElement('dialog');
    dialog.className='next-report-dialog';
    dialog.setAttribute('aria-label','리포트 할인 확인');
    dialog.innerHTML='<p>첫 구매 감사 쿠폰</p><h3 tabindex="-1" autofocus>1,000원 할인 적용</h3><div></div><small>계정당 한 번, 결제가 완료되면 사용돼요.</small><button type="button"></button><button type="button">나중에 결제하기</button>';
    if(amount===2000){
      dialog.querySelector('p').textContent='첫 가입 쿠폰';
      dialog.querySelector('h3').textContent='2,000원 할인 적용';
    }else if(result.discountPassId||held){
      dialog.querySelector('p').textContent=held?'리포트 할인쿠폰':'등록한 할인쿠폰';
      dialog.querySelector('small').textContent='결제가 완료되면 한 장이 사용돼요.';
    }
    if(held){
      dialog.querySelector('h3').textContent=money(amount)+' 할인 적용 대기 중';
      dialog.querySelector('div').textContent='이번 결제 금액 '+money(price);
      dialog.querySelector('small').textContent='할인 쿠폰은 다른 주문에 적용 중이에요. 기존 요청이 취소된 뒤 할인을 쓰시거나, 지금 정가로 결제할 수 있어요.';
    }else dialog.querySelector('div').textContent=money(price)+' → '+money(result.price);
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
    if(['checkout','resume'].includes(order.state)&&(held?((order.price??price)!==price||order.discount):(order.price!==price-amount||order.discount!==amount))){
      throw Error('결제 금액이 바뀌었어요. 다시 확인해 주세요.');
    }
    window.TaekilReportCoupons?.invalidate();
    return order;
  }

  function pay(data, { price, name, payAppName = name, pendingKey, returnFlag, returnPath, memo, metricTopic }) {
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
    } catch (error) {
      if(metricTopic)window.TaekilCampaign?.activity('openError_'+metricTopic);
      throw error;
    }
    if(metricTopic)window.TaekilCampaign?.activity('checkout_'+metricTopic);
    return true;
  }

  function showResume(status,data,pendingKey,purchasePrice,metricTopic){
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
      }catch(error){
        if(metricTopic)window.TaekilCampaign?.activity('openError_'+metricTopic);
        throw error;
      }
      if(metricTopic)window.TaekilCampaign?.activity('checkout_'+metricTopic);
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
      if(metricTopic)window.TaekilCampaign?.activity('checkout_'+metricTopic);
    });
    const note=purchasePrice ? '앞서 신청한 주문의 금액이 달라요. 금액을 확인해 주세요. ' : '';
    status.replaceChildren(document.createTextNode(note),link);
    return false;
  }
  function pendingMessage(data){
    if(data.waiting==='deposit') return '가상계좌 입금을 기다리고 있어요. 입금 후 내 기록을 다시 확인해 주세요.';
    if(data.waiting==='declined') return '페이앱에서 결제 요청을 접수하지 못했어요. 30초 뒤 다시 눌러 주세요.';
    return '아직 페이앱에서 결제창 주소를 확인하지 못했어요. 잠시 후 결제 상태를 다시 확인해 주세요. 이미 승인 알림을 받으셨다면 다시 결제하지 마세요.';
  }
  function revealReportStart(report){
    const heading=report.querySelector('h3');
    heading.tabIndex=-1;
    heading.focus({preventScroll:true});
    report.scrollIntoView({block:'start',behavior:'instant'});
  }

  window.TaekilAccountReport = {request,withDiscount,revealReportStart,openOfferLogin,resumeCoupon,pay,showResume,pendingMessage,retentionNotice,expiryMessage,expiryNote,libraryExpiry,adminLabel,canPreviewAsAdmin};
})();
