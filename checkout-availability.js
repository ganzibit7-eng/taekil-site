(() => {
  'use strict';

  const root = document.documentElement;
  const pausedMessage = '신규 결제를 잠시 중단했습니다.';

  let database, unsubscribe, checkTimer;
  const checkText = '구매 가능 여부를 확인하고 있어요.';
  const retryText = '구매 가능 여부를 확인하지 못했어요.';

  function state(value) {
    if (value === 'checking') {
      if (checkTimer == null) checkTimer = window.setTimeout?.(() => state('unknown'), 10000);
    } else {
      window.clearTimeout?.(checkTimer);
      checkTimer = null;
    }
    for (const name of ['open','paused','unknown']) {
      root.toggleAttribute('data-checkout-' + name, value === name);
    }
  }

  function watch(db) {
    database = db;
    unsubscribe?.();
    window.clearTimeout?.(checkTimer);
    checkTimer = null;
    state('checking');
    unsubscribe = db.collection('siteSettings').doc('checkout').onSnapshot(
      {includeMetadataChanges:true},
      snapshot => {
        const enabled = snapshot.data()?.enabled;
        state(snapshot.metadata.fromCache ? (globalThis.navigator?.onLine === false ? 'unknown' : 'checking')
          : enabled === true ? 'open' : enabled === false ? 'paused' : 'unknown');
      },
      () => state('unknown')
    );
  }

  function statusNote() {
    const note=document.createElement('div');
    note.className='checkout-connection';
    note.innerHTML='<span role="status">'+checkText+'</span><span role="status">'+retryText+'</span><button type="button">다시 확인</button>';
    note.querySelector('button').addEventListener('click',retry);
    return note;
  }
  function retry() {
    if(database)watch(database);
    else location.reload();
  }
  function requireOpen() {
    if (root.hasAttribute('data-checkout-open')) return true;
    showToast(root.hasAttribute('data-checkout-paused') ? pausedMessage :
      root.hasAttribute('data-checkout-unknown') ? retryText : checkText);
    return false;
  }

  let busy = false, handedOff = false, leftPage = false;
  const lockedButtons = new Set();

  function unlock() {
    busy = false;
    handedOff = false;
    leftPage = false;
    for (const button of lockedButtons) button.disabled = false;
    lockedButtons.clear();
    root.removeAttribute('data-checkout-busy');
  }

  let applyingCoupon=false;
  async function runCoupon(apply){
    // A payment window may have closed without pageshow (embedded browsers).
    // Server checks the previous order even after the client lock is released.
    if(applyingCoupon || (busy&&!handedOff))throw new Error('결제 요청을 확인하고 있어요. 잠시 뒤 쿠폰 사용을 다시 눌러 주세요.');
    if(handedOff)unlock();
    applyingCoupon=true;
    try{return await apply();}
    finally{applyingCoupon=false;}
  }

  async function run(start) {
    if(applyingCoupon){showToast('쿠폰 사용을 확인하고 있어요.');return;}
    if (busy || !requireOpen()) return;
    busy = true;
    root.setAttribute('data-checkout-busy', '');
    for (const button of document.querySelectorAll('button[data-checkout-action]:not(:disabled)')) {
      lockedButtons.add(button);
      button.disabled = true;
    }
    handedOff = false;
    try {
      handedOff = await start() === true;
    } finally {
      if (!handedOff) unlock();
    }
  }

  window.addEventListener('pageshow', event => {
    if (handedOff && (event.persisted || leftPage)) unlock();
  });
  window.addEventListener('pagehide',()=>{if(busy)leftPage=true;});
  document.addEventListener?.('visibilitychange',()=>{
    if(document.hidden && busy)leftPage=true;
    if(!document.hidden && leftPage && handedOff)unlock();
  });
  let sdkPromise;
  async function loadSdk() {
    if (!requireOpen()) return false;
    if (window.PayApp) return true;
    if (!sdkPromise) sdkPromise = new Promise(resolve => {
      const script = document.createElement('script');
      const finish = ok => { clearTimeout(timer); script.onload = script.onerror = null; if (!ok) script.remove(); resolve(ok); };
      const timer = setTimeout(() => finish(false), 12000);
      script.onload = () => finish(Boolean(window.PayApp));
      script.onerror = () => finish(false);
      script.src = 'https://lite.payapp.kr/public/api/v2/payapp-lite.js';
      document.head.append(script);
    });
    if (!await sdkPromise) { sdkPromise = null; showToast('결제 연결을 준비하지 못했어요. 다시 시도해주세요.'); return false; }
    return requireOpen();
  }
  window.TaekilCheckout = { watch, requireOpen, run, runCoupon, loadSdk, statusNote, retry };
})();
