(() => {
  'use strict';
  const discountProduct='taekilso_report_discount_1000';
  const products = {
    [discountProduct]:['리포트 1,000원 할인', '#plans', 'plans'],
    taekilso_seohwa_story_report: ['서화의 연애·관계 리포트', '/consultation/love/', 'topic-love'],
    taekilso_dogyeom_story_report: ['도겸의 재물운 리포트', '/consultation/wealth/', 'topic-wealth'],
    taekilso_ijun_story_report: ['이준의 재회운 리포트', '/consultation/reunion/', 'topic-reunion'],
    taekilso_mujin_story_report: ['무진의 직업·이직 리포트', '/consultation/career/', 'topic-career'],
    taekilso_newyear_2027_report: ['2027 신년운세 리포트', '/consultation/newyear/'],
    taekilso_relationship_report: ['두 사람 관계 리포트', '#relationship-report', 'relationship-report'],
    taekilso_eunwol_report: ['은월의 귀인운 리포트', '#eunwol', 'eunwol'],
    taekilso_date_report: ['정밀 택일 리포트', '#tool', 'tool']
  };
  const states = {issued:'미등록', redeemed:'등록 완료', revoked:'회수', expired:'기한 만료'};
  const giftDetails = {
    taekilso_seohwa_story_report:'연애할 때 마음을 표현하는 방식과 관계의 월별 흐름을 읽어요. 서화와의 채팅 상담 3회가 포함돼요.',
    taekilso_dogyeom_story_report:'돈이 들어오는 흐름과 손에 남기기 좋은 시기를 월별로 살펴봐요. 도겸과의 채팅 상담 3회가 포함돼요.',
    taekilso_ijun_story_report:'다시 연락할 때 살펴볼 점과 두 사람 사이의 거리를 내 사주로 읽어요. 이준과의 채팅 상담 3회가 포함돼요.',
    taekilso_mujin_story_report:'내게 맞는 일의 조건과 이직을 고민할 시기를 살펴봐요. 무진과의 채팅 상담 3회가 포함돼요.',
    taekilso_newyear_2027_report:'내 사주로 2027년의 큰 흐름과 열두 달의 운세를 읽는 신년 리포트예요.',
    taekilso_relationship_report:'두 사람의 일주를 비교해 잘 맞는 점, 자주 엇갈리는 상황과 써볼 만한 대화 방법을 읽어요.',
    taekilso_eunwol_report:'천을귀인과 열두 달의 인연, 도움을 청할 때 건넬 말을 내 사주로 읽어요.',
    taekilso_date_report:'이사·결혼 등 중요한 일정의 후보일 2~5개를 비교해 날짜별 순위와 풀이 근거를 확인해요.'
  };
  const deadlineFormat = new Intl.DateTimeFormat('ko-KR',{
    timeZone:'Asia/Seoul', year:'numeric', month:'long', day:'numeric',
    hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23'
  });
  function deadline(value) {
    return value == null ? '등록 기한 없음' : deadlineFormat.format(value) + '까지 (한국시간)';
  }
  function useGuide(product) {
    if (product === 'taekilso_newyear_2027_report') return '풀이할 사주를 입력한 뒤 등록한 쿠폰을 사용해 주세요.';
    if (product === 'taekilso_relationship_report') return '두 사람의 생년월일을 입력하고 ‘리포트 쿠폰 사용’을 선택해 주세요.';
    if (product === 'taekilso_date_report') return '일정과 후보일을 골라 비교한 뒤 ‘리포트 쿠폰 사용’을 선택해 주세요.';
    return '무료 첫 장을 읽고 ‘리포트 쿠폰 사용’을 선택하면 개인별 본편을 열 수 있어요.';
  }
  function giftText(coupon, number) {
    const {product,expiresAtMs} = coupon;
    if(product===discountProduct)return [
      '[택일소 리포트 1,000원 할인쿠폰]', '쿠폰 번호: '+number, '등록 기한: '+deadline(expiresAtMs),
      'https://taekilso.com/#profile','로그인 후 쿠폰함에 이 메시지를 붙여넣으세요.',
      '등록일부터 1년 동안 새 유료 리포트 주문에 한 번 쓸 수 있어요. 결제마다 한 장씩 자동 적용돼요.',
      '이용권이나 다른 할인과 중복되지 않아요. 이미 열린 결제창에는 적용되지 않아요.'
    ].join('\n');
    return [
      '[택일소 리포트 선물권]', products[product][0]+' 1편', giftDetails[product], '',
      '쿠폰 번호: '+number, '등록 기한: '+deadline(expiresAtMs),
      '이용 기간: 쿠폰을 등록한 날부터 1년', '',
      '선물 등록하기', 'https://taekilso.com/#profile',
      '받으실 계정으로 로그인한 뒤, 프로필의 ‘쿠폰함’에 이 메시지를 그대로 붙여넣으세요.', '',
      '등록 후 이용 방법', '해당 이용권 옆의 ‘리포트 시작’을 눌러 주세요.',
      useGuide(product), '', '쿠폰 한 장은 먼저 등록한 계정에서 한 번 사용할 수 있어요.'
    ].join('\n');
  }
  function enableGiftPaste(input) {
    input.addEventListener('paste', event => {
      const value = event.clipboardData?.getData('text/plain') || '';
      const rows = value.split(/\r?\n/).filter(row => /^\s*쿠폰 번호\s*[:：]/.test(row));
      if (rows.length !== 1) return;
      const number = rows[0].replace(/^\s*쿠폰 번호\s*[:：]\s*/, '').trim();
      try {
        const raw = normalize(number);
        event.preventDefault();
        input.value = raw.match(/.{4}/g).join('-');
        input.dispatchEvent(new Event('input',{bubbles:true}));
      } catch (_) { /* Keep normal paste and validation for unrecognized messages. */ }
    });
  }
  const byId = id => document.getElementById(id);
  const store = window.accountStore;
  const day = new Intl.DateTimeFormat('ko-KR', {year:'numeric', month:'long', day:'numeric', timeZone:'Asia/Seoul'});
  const signInMessage = '로그인한 계정을 확인한 뒤 다시 시도해 주세요.';
  let cache = null;
  let issueIntent = null;
  let visibleOwner = store.snapshot();
  let profileOpen = false;
  let adminOpen = false;
  let adminRequest = 0;
  let profileRequest = 0;
  let uncertainCouponId = null;

  function normalize(code) {
    const value = String(code || '').toUpperCase().replace(/[\s-]/g, '');
    if (!/^(?:[0-9A-HJKMNP-TV-Z]{16}){1,2}$/.test(value)) throw new Error('쿠폰 번호 16자리 또는 기존 번호 32자리를 확인해 주세요.');
    return value;
  }
  async function request(payload, token) {
    if (!token?.owner || !store.current(token)) throw new Error(signInMessage);
    const headers = await getAiRequestHeaders();
    if (!headers.Authorization || !store.current(token)) throw new Error(signInMessage);
    let response, data;
    try {
      response = await fetch(AI_CHAT_URL.replace(/\/ai-chat$/, '/report-coupons'), {
        method:'POST', headers, body:JSON.stringify(payload), credentials:'omit',
        referrerPolicy:'no-referrer', cache:'no-store', signal:AbortSignal.timeout(20000)
      });
      data = await response.json();
    } catch (_) {
      throw new Error('서버 응답을 확인하지 못했어요. 잠시 후 다시 시도해 주세요.');
    }
    if (!store.current(token)) throw new Error(signInMessage);
    if (!response.ok || !data.ok) {
      const code = data.code || data.error;
      const messages = {
        MEMBER_NOT_FOUND:'현재 가입된 회원을 찾을 수 없어요. 회원 목록을 새로 확인해 주세요.',
        GRANT_CONFLICT:'다른 지급 요청과 겹쳤어요. 쿠폰 지급 내역을 확인해 주세요.',
        COUPON_UNAVAILABLE:'이미 등록됐거나 사용할 수 없는 쿠폰이에요. 번호와 등록 기한을 확인해 주세요.',
        COUPON_ALREADY_ISSUED:'이미 발급된 요청이에요. 목록에서 방금 발급을 요청한 쿠폰을 확인하고, 번호를 받지 못했다면 회수한 뒤 다시 발급해 주세요.',
        COUPON_NOT_REVOCABLE:'이 쿠폰은 이미 등록됐거나 기한이 끝나 회수할 수 없어요.'
      };
      const fallback = response.status === 429 ? '요청이 많아요. 잠시 후 다시 시도해 주세요.'
        : response.status === 403 ? '이 계정의 이용 권한을 확인해 주세요.'
        : response.status === 401 ? signInMessage : '쿠폰을 처리하지 못했어요. 잠시 후 다시 확인해 주세요.';
      const error = new Error(messages[code] || fallback);
      error.code = code;
      if(payload.action==='release-next-report'&&data.message)error.message=data.message;
      throw error;
    }
    return data;
  }
  function invalidate() {
    cache = null;
    clearTimeoutForCode();
    refreshPrices();
  }
  function wallet(token) {
    if (!token?.owner || !store.current(token)) return Promise.resolve({passes:[]});
    if (cache && store.current(cache.token) && cache.until > Date.now()) return cache.promise;
    const next = {token, until:Date.now() + 30000};
    next.promise = request({action:'wallet',nextReport:true}, token).catch(error => {
      if (cache === next) cache=null;
      throw error;
    });
    cache = next;
    return next.promise;
  }
  function isAvailable(pass) {
    return pass.state === 'available' && pass.expiresAtMs > Date.now() && Object.hasOwn(products, pass.product);
  }
  async function available(product, token = store.snapshot()) {
    if (product===discountProduct || !Object.hasOwn(products, product) || !token.owner) return null;
    const {passes} = await wallet(token);
    if (!store.current(token)) throw new Error(signInMessage);
    return passes.filter(pass => pass.product === product && isAvailable(pass)).sort((a,b) => a.expiresAtMs - b.expiresAtMs)[0] || null;
  }
  async function redeem(code, token = store.snapshot()) {
    const data = await request({action:'redeem', code:normalize(code)}, token);
    invalidate();
    window.dispatchEvent?.(new Event('taekilso:walletChanged'));
    return data;
  }
  function focusRedeem() {
    goTo('profile');
    if(store.owner())byId('couponNumber').focus();
    else document.querySelector('[data-profile-login="coupon"]').focus();
  }
  function mountMemberGrant(panel, recipientUid, recipientLabel) {
    const token = store.snapshot();
    const select = node('select');
    select.setAttribute('aria-label','지급할 이용권 또는 할인쿠폰');
    select.add(new Option('쿠폰을 선택하세요',''));
    for (const [key,[name]] of Object.entries(products)) select.add(new Option(name,key));
    const result = node('p');
    result.setAttribute('role','status');
    const send = action('쿠폰 1장 지급', async () => {
      if (!store.current(token) || !isAdmin() || !select.value || send.disabled) return;
      const product = select.value;
      if (!window.confirm(recipientLabel+' 회원에게 '+products[product][0]+' 쿠폰 1장을 지급할까요?')) return;
      select.disabled = send.disabled = true;
      const intentKey = JSON.stringify(['couponGrant',token.owner,recipientUid,product]);
      try {
        let requestId = sessionStorage.getItem(intentKey);
        if (!requestId) {
          requestId = crypto.randomUUID();
          sessionStorage.setItem(intentKey,requestId);
        }
        result.textContent = '지급하고 있어요.';
        await request({action:'grant',recipientUid,product,requestId},token);
        sessionStorage.removeItem(intentKey);
        invalidate();
        result.textContent = products[product][0]+' 쿠폰 1장이 회원 프로필에 등록됐어요.';
        select.value = '';
        if (adminCurrent(token)) void showAdminList(token);
      } catch (error) {
        if (store.current(token)) result.textContent = error.message;
      } finally {
        select.disabled = false;
        send.disabled = !select.value;
      }
    });
    send.disabled = true;
    select.addEventListener('change', () => {send.disabled = !select.value;result.textContent = '';});
    panel.append(node('p','지급하면 회원 프로필에 바로 등록되며, 지급일부터 1년간 사용할 수 있어요.'),select,send,result);
  }
  // Display only. Never request an order, reserve a coupon or change expectedPrice here.
  const prices=new WeakMap(), inView=new Set();
  let priceObserver, priceFrame=0, codeTimer=0;
  function clearTimeoutForCode(){
    if(codeTimer)clearTimeout(codeTimer);
    codeTimer=0;
  }
  const won=n=>n.toLocaleString('ko-KR')+'원';
  function previewPrice(item,price,label) {
    if(!price){
      priceObserver?.unobserve(item);
      inView.delete(item);
      prices.delete(item);
      delete item.dataset.previewPrice;
      delete item.dataset.couponLabel;
      return item;
    }
    const previous=prices.get(item);
    const original=previous?.price===price&&previous.label===label?previous.original:item.textContent;
    prices.set(item,{price,original,label});
    if(!priceObserver){
      item.dataset.previewPrice=price;
      if(label)item.dataset.couponLabel=label;
    }else priceObserver.observe(item);
    if(inView.has(item))refreshPrices();
    return item;
  }
  function visibleSaving(price){
    for(const item of inView){
      const entry=prices.get(item);
      if(entry?.price===price&&item.isConnected&&entry.saving>0&&item.getClientRects().length)return entry.saving;
    }
    return 0;
  }
  function paintPrice(item,offer) {
    const {price,original,label}=prices.get(item);
    const amount=offer?.amount;
    const pass=offer?.discountPassId;
    const valid=!pass||offer.codes?.some(c=>c.couponId===pass&&c.expiresAtMs>Date.now());
    const discounted=offer?.state==='available'&&valid&&[1000,2000].includes(amount)&&amount<price;
    prices.get(item).saving=discounted?amount:0;
    if(label){
      const text=discounted?label.replace('{price}',won(price-amount)).replace('{off}',won(amount)):original;
      if(item.textContent!==text)item.textContent=text;
      // Home cards have an explicit accessible name, which would otherwise retain the old amount.
      if(item.dataset.shelfTitle){
        const link=item.closest('a');
        const name=item.dataset.shelfTitle+' · '+text;
        if(link&&link.getAttribute('aria-label')!==name)link.setAttribute('aria-label',name);
      }
      return;
    }
    const note=discounted?(amount===2000?'첫 가입 쿠폰':pass?'등록 쿠폰':'첫 구매 감사 쿠폰')+' '+won(amount)+' 할인'
      :offer?.state==='reserved'?'쿠폰이 미결제 주문에 적용 중이에요':'';
    if(!note){
      if(item.dataset.couponNote){delete item.dataset.couponNote;item.textContent=original;}
      return;
    }
    if(item.dataset.couponNote===note)return;
    item.dataset.couponNote=note;
    item.replaceChildren(node('small',note,'preview-coupon-note'));
    if(discounted)item.append(node('del',won(price),'preview-list-price'),' ',won(price-amount));
    else item.append(original);
  }
  function refreshPrices(){
    if(!inView.size||priceFrame)return;
    priceFrame=requestAnimationFrame(()=>{
      priceFrame=0;
      const token=store.snapshot();
      for(const item of inView){
        if(!item.isConnected)inView.delete(item);
        else if(!token.owner||!cache||!store.current(cache.token))paintPrice(item,null);
      }
      if(!token.owner||!inView.size||document.hidden)return;
      const promise=wallet(token);
      promise.then(({nextReport})=>{
        if(!store.current(token)||cache?.promise!==promise)return;
        for(const item of inView)paintPrice(item,nextReport);
        clearTimeoutForCode();
        if(nextReport?.state==='available'&&nextReport.discountPassId){
          const code=nextReport.codes?.find(c=>c.couponId===nextReport.discountPassId);
          const left=code?.expiresAtMs-Date.now();
          if(left>0&&left<2147483000)codeTimer=setTimeout(invalidate,left+50);
        }
      }).catch(()=>{
        if(store.current(token)&&!cache)for(const item of inView)paintPrice(item,null);
      });
    });
  }
  function watchPrices(){
    if(typeof IntersectionObserver!=='function')return;
    priceObserver=new IntersectionObserver(entries=>{
      for(const {target,isIntersecting} of entries){
        if(!prices.has(target))continue;
        if(isIntersecting&&target.isConnected)inView.add(target);
        else {inView.delete(target);paintPrice(target,null);}
      }
      refreshPrices();
    },{rootMargin:'500px 0px'});
    for(const item of document.querySelectorAll('[data-preview-price]')){
      previewPrice(item,Number(item.dataset.previewPrice),item.dataset.couponLabel);
    }
  }
  window.TaekilReportCoupons = Object.freeze({available, redeem, invalidate, previewPrice, visibleSaving, focusRedeem, enableGiftPaste, mountMemberGrant, productName:key=>products[key]?.[0]});

  function node(tag, label, className) {
    const el = document.createElement(tag);
    if (label) el.textContent = label;
    if (className) el.className = className;
    return el;
  }
  function message(id, value) { byId(id).textContent = value; }
  function setBusy(form, busy) {
    form.setAttribute('aria-busy', String(busy));
    for (const el of form.elements) el.disabled = busy;
  }
  function action(label, fn) {
    const button = node('button', label, 'coupon-action');
    button.type = 'button';
    button.addEventListener('click', fn);
    return button;
  }
  function linkToReport(product) {
    const [name, path, route] = products[product];
    const link = node('a', '리포트 시작', 'coupon-action');
    link.href = path;
    link.setAttribute('aria-label', name + ' 시작');
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (product === 'taekilso_newyear_2027_report') {
        if (!window.TaekilAnnualReader?.startCouponEntry()) return;
      } else {
        goTo(route);
      }
      event.preventDefault();
    });
    return link;
  }
  function appendDiscount(target,offer,token,current) {
    byId('walletPast').textContent=offer?.state==='used'||offer?.automatic==='used'?'첫 구매 감사 쿠폰은 이미 사용했어요.':'';
    if(!offer||offer.state==='none'||offer.state==='used')return;
    if(!['available','reserved','used'].includes(offer.state)){
      target.append(node('p','할인 쿠폰 내역을 확인하지 못했어요.'),action('다시 확인',()=>showWallet(token)));
      return;
    }
    const code=!!offer.discountPassId;
    const row=node('section','','report-next-benefit');
    const reserved=offer.state==='reserved';
    const label=reserved?'적용 중':'자동 적용';
    const welcome=offer.amount===2000;
    row.append(node('strong',welcome?'리포트 2,000원 할인':'리포트 1,000원 할인'),node('em',label));
    const active=offer.codes?.find(c=>c.couponId===offer.discountPassId);
    row.append(node('small',welcome?'첫 가입 쿠폰':active?day.format(active.expiresAtMs)+'까지':code?'등록 할인쿠폰':'첫 구매 감사 쿠폰'));
    if(reserved){
      const item=products[offer.product]?.[0]||'리포트';
      const info=node('p',item+' 결제에 적용 중이에요.');
      info.setAttribute('role','status');
      row.append(info);
      if(offer.releasable){
        const undo=action('미결제 요청 취소',async()=>{
          if(undo.disabled||!current())return;
          if(!back.hidden){
            undo.disabled=true;back.hidden=true;
            try{
              await request({action:'release-next-report',orderId:offer.orderId},token);
              if(current())await showWallet(token);
            }catch(error){
              if(current()){
                info.textContent=error.message;
                undo.textContent='미결제 요청 취소';
                undo.disabled=false;
              }
            }
          }else{
            info.textContent='기존 결제창을 닫으셨나요? 미결제 요청을 취소하면 다른 리포트에 할인을 쓸 수 있어요.';
            undo.textContent='취소 확정';back.hidden=false;
          }
        });
        const back=action('돌아가기',()=>{undo.textContent='미결제 요청 취소';back.hidden=true;info.textContent=item+' 결제에 적용 중이에요.';});
        back.hidden=true;
        const controls=node('div','','wallet-choices');
        controls.append(undo,back);
        row.append(controls);
      }else row.append(node('p','기존 결제가 취소되면 할인이 다시 열려요. 리포트 무료 이용권은 지금도 해당 리포트에서 사용할 수 있어요.'));
    }
    target.append(row);
    const rest=offer.codes?.filter(item=>item!==active)||[];
    const thanks=(code||welcome)&&offer.automatic==='available';
    const queued=rest.length+Number(thanks);
    if(queued){
      const list=node('details','','wallet-queue');
      list.append(node('summary','다음 할인쿠폰 '+queued+'장'));
      for(const item of rest)list.append(node('p','1,000원 할인 · '+day.format(item.expiresAtMs)+'까지'));
      if(thanks)list.append(node('p','첫 구매 감사 쿠폰 · 1,000원 할인'));
      target.append(list);
    }
  }
  async function showWallet(token, redeemed = null) {
    const target = byId('couponWallet');
    const sequence = ++profileRequest;
    const current = () => profileOpen && store.current(token) && sequence === profileRequest;
    try {
      const result=await request({action:'wallet',nextReport:true},token);
      const passes = result.passes.filter(isAvailable).sort((a,b) => a.expiresAtMs - b.expiresAtMs);
      if (!current()) return;
      target.replaceChildren();
      appendDiscount(target,result.nextReport,token,current);
      if (redeemed && !passes.some(p=>p.couponId===redeemed.couponId)) {
        window.TaekilNextAction?.(byId('couponRedeemStatus'));
      }
      if (!passes.length)return;
      // Keep the nearest expiry and a newly registered pass in sight.
      const added = passes.findIndex(p=>p.couponId===redeemed?.couponId);
      if (added>1) passes.splice(1,0,passes.splice(added,1)[0]);
      const more = node('details','','wallet-queue wallet-passes');
      if (passes.length>2) more.append(node('summary','이용권 '+(passes.length-2)+'장 더 보기'));
      for (const [index,pass] of passes.entries()) {
        const row = node('div', '', 'coupon-row');
        const item = node('div');
        item.append(node('strong', products[pass.product][0].replace(/ 리포트$/,'')+' 이용권'), node('small', day.format(pass.expiresAtMs) + '까지'));
        const start = linkToReport(pass.product);
        row.append(item, start);
        (index<2 ? target : more).append(row);
        if (redeemed && pass.couponId === redeemed.couponId) window.TaekilNextAction?.(start,row);
      }
      if (passes.length>2) target.append(more);
    } catch (error) {
      if (current()) target.replaceChildren(node('p','등록된 쿠폰을 불러오지 못했어요.'), action('다시 확인', () => showWallet(token)));
    }
  }
  async function submitRedeem(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (form.getAttribute('aria-busy') === 'true') return;
    const token = store.snapshot();
    if (!token.owner) {
      message('couponRedeemStatus','로그인 후 이 계정에 쿠폰을 등록할 수 있어요.');
      if (typeof openAuthModal === 'function') openAuthModal('coupon');
      return;
    }
    setBusy(form,true);
    const status = byId('couponRedeemStatus');
    status.textContent = '쿠폰을 확인하고 있어요.';
    try {
      const {pass, alreadyRedeemed} = await redeem(byId('couponNumber').value, token);
      if (!store.current(token)) return;
      byId('couponNumber').value = '';
      if(pass.product===discountProduct){
        status.textContent=pass.state==='used'?'결제에 이미 사용한 할인쿠폰이에요.':
          alreadyRedeemed?'이미 등록한 할인쿠폰이에요.':'1,000원 할인쿠폰을 등록했어요.';
      } else if (pass.state === 'used') {
        status.replaceChildren(document.createTextNode('이미 리포트에 사용한 쿠폰이에요. '), action('내 리포트 보기', openReportHistory));
      } else {
        status.textContent = alreadyRedeemed?'이미 등록한 이용권이에요.':'등록했어요. 아래에서 리포트를 시작하세요.';
      }
      if(pass.state==='used')window.TaekilNextAction?.(status.querySelector('button'),status);
      await showWallet(token,pass.state==='available'?pass:null);
    } catch (error) {
      if (store.current(token)) {
        status.textContent = error.message;
        window.TaekilNextAction?.(status);
      }
    } finally {
      if (store.current(token)) setBusy(form,false);
    }
  }
  function clearIssued() {
    byId('couponIssuedNumber').value = '';
    byId('couponGiftText').value = '';
    byId('couponGiftPreview').open = false;
    byId('couponGiftTitle').textContent = '';
    byId('couponGiftDeadline').textContent = '';
    byId('couponIssued').hidden = true;
  }
  function adminCurrent(token) {
    return adminOpen && store.current(token) && token.owner && typeof isAdmin === 'function' && isAdmin();
  }
  async function revoke(coupon, button) {
    const token = store.snapshot();
    if (!adminCurrent(token) || button.disabled || !window.confirm('끝번호 ' + coupon.hint + '인 미등록 쿠폰을 회수할까요?')) return;
    button.disabled = true;
    try {
      await request({action:'revoke', couponId:coupon.couponId},token);
      if (!adminCurrent(token)) return;
      if (byId('couponIssued').dataset.id === coupon.couponId) clearIssued();
      message('couponAdminStatus', '쿠폰을 회수했어요.');
      await showAdminList(token);
    } catch (error) {
      if (adminCurrent(token)) {
        message('couponAdminStatus', error.message);
        await showAdminList(token);
      }
    }
  }
  async function showAdminList(token, cursor = null) {
    if (!adminCurrent(token)) return;
    const sequence = ++adminRequest;
    const target = byId('couponAdminList');
    try {
      const {coupons, nextCursor} = await request(cursor ? {action:'list', cursor} : {action:'list'},token);
      if (!adminCurrent(token) || sequence !== adminRequest) return;
      if (cursor) target.querySelector('[data-more]')?.remove();
      else target.replaceChildren();
      if (!cursor && !coupons.length) target.append(node('p','아직 발급한 쿠폰이 없어요.'));
      for (const coupon of coupons) {
        const row = node('div', '', 'coupon-row');
        const item = node('div');
        const detail = (coupon.directGrant ? '회원 직접 지급' : '끝번호 ' + coupon.hint) + ' · ' + day.format(coupon.issuedAtMs) + ' 발급'
          + (coupon.expiresAtMs ? ' · ' + day.format(coupon.expiresAtMs) + '까지 등록' : '');
        item.append(node('strong', products[coupon.product]?.[0] || '리포트 쿠폰'), node('small',detail));
        if (coupon.couponId === uncertainCouponId) item.append(node('small','방금 발급을 요청한 쿠폰'));
        row.append(item, node('span',states[coupon.status] || '상태 확인', 'coupon-state'));
        if (coupon.status === 'issued') row.append(action('회수', e => revoke(coupon,e.currentTarget)));
        target.append(row);
      }
      if (nextCursor) {
        const more = action('이전 발급 내역 더 보기',event => {
          event.currentTarget.disabled = true;
          showAdminList(token,nextCursor);
        });
        more.dataset.more = 'true';
        target.append(more);
      }
    } catch (error) {
      if (!adminCurrent(token) || sequence !== adminRequest) return;
      if (cursor && target.querySelector('[data-more]')) {
        target.querySelector('[data-more]').disabled = false;
        message('couponAdminStatus',error.message);
      } else target.replaceChildren(node('p',error.message));
    }
  }
  async function issue(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const token = store.snapshot();
    if (!adminCurrent(token) || form.getAttribute('aria-busy') === 'true') return;
    const product = byId('couponProduct').value;
    const validDays = Number(byId('couponValidity').value);
    if (!issueIntent || issueIntent.product !== product || issueIntent.validDays !== validDays) {
      issueIntent = {action:'issue', product, validDays, requestId:crypto.randomUUID()};
    }
    setBusy(form,true);
    clearIssued();
    message('couponAdminStatus', '쿠폰을 발급하고 있어요.');
    try {
      const {code,coupon} = await request(issueIntent,token);
      if (!store.current(token)) return;
      issueIntent = null;
      uncertainCouponId = null;
      if (!adminCurrent(token)) return;
      const number = normalize(code).match(/.{4}/g).join('-');
      byId('couponIssuedNumber').value = number;
      byId('couponGiftTitle').textContent = products[coupon.product][0]+(coupon.product===discountProduct?'쿠폰':' 선물권');
      byId('couponGiftDeadline').textContent = '등록 기한 · '+deadline(coupon.expiresAtMs);
      byId('couponGiftText').value = giftText(coupon,number);
      byId('couponIssued').dataset.id = coupon.couponId;
      byId('couponIssued').hidden = false;
      message('couponAdminStatus', products[product][0] + ' 쿠폰 1장을 발급했어요.');
      await showAdminList(token);
    } catch (error) {
      if (store.current(token) && issueIntent) {
        uncertainCouponId = issueIntent.requestId;
        if (error.code === 'COUPON_ALREADY_ISSUED') issueIntent = null;
      }
      if (adminCurrent(token)) {
        message('couponAdminStatus',error.message);
        await showAdminList(token);
      }
    } finally {
      if (store.current(token)) setBusy(form,false);
    }
  }
  async function copyIssued(fullGift) {
    const token = store.snapshot();
    const field = byId(fullGift ? 'couponGiftText' : 'couponIssuedNumber');
    if (!adminCurrent(token) || byId('couponIssued').hidden || !field.value) return;
    try {
      await navigator.clipboard.writeText(field.value);
      if (adminCurrent(token)) message('couponAdminStatus',fullGift ? '선물 안내를 복사했어요. 받는 분과의 대화에 붙여넣어 주세요.' : '쿠폰 번호를 복사했어요.');
    } catch (_) {
      if (!adminCurrent(token)) return;
      if (fullGift) byId('couponGiftPreview').open = true;
      field.focus();
      field.select();
      message('couponAdminStatus','문구를 선택했어요. 길게 눌러 복사하거나 복사 단축키를 사용해 주세요.');
    }
  }
  function syncViews() {
    const token = store.snapshot();
    const changed = !store.current(visibleOwner);
    if (changed) {
      visibleOwner = token;
      invalidate();
      issueIntent = null;
      uncertainCouponId = null;
      byId('couponNumber').value = '';
      byId('couponWallet').replaceChildren();
      byId('walletPast').textContent='';
      for(const item of document.querySelectorAll('#view-profile details[open]'))item.open=false;
      message('couponRedeemStatus','');
      setBusy(byId('couponRedeemForm'),false);
      setBusy(byId('couponIssueForm'),false);
    }
    const view=byId('view-profile');
    if(view.classList.contains('pf-signed-in')!==!!token.owner)view.classList.toggle('pf-signed-in',!!token.owner);
    const profile = view.classList.contains('visible') && !!token.owner;
    if(profile && sessionStorage.getItem('taekilso_profile_login_next')){
      const next=sessionStorage.getItem('taekilso_profile_login_next');
      sessionStorage.removeItem('taekilso_profile_login_next');
      requestAnimationFrame(()=>{
        if(!view.classList.contains('visible')||!store.current(token))return;
        if(next==='reports')openReportHistory();
        if(next==='coupon')byId('couponNumber').focus();
      });
    }
    if (profile && (!profileOpen || changed)) {
      profileOpen = true;
      invalidate();
      showWallet(token);
    } else profileOpen = profile;
    const admin = !!token.owner && typeof isAdmin === 'function' && isAdmin() &&
      byId('view-admin').classList.contains('visible') && byId('adminFoldCoupons').classList.contains('open');
    if (changed || (adminOpen && !admin)) {
      clearIssued();
      message('couponAdminStatus','');
      byId('couponAdminList').replaceChildren();
    }
    if (admin && (!adminOpen || changed)) {
      adminOpen = true;
      showAdminList(token);
    } else adminOpen = admin;
  }
  function welcomeOffer() {
    const banner=byId('welcomeOffer'), home=byId('view-home');
    if(!banner||!home)return;
    const key='taekilso_signup_coupon_day';
    const today=()=>new Date(Date.now()+9*3600000).toISOString().slice(0,10);
    let closed=false, ready=false, timer=0;
    const eligible=()=>{
      if(!ready||closed||document.hidden||!home.classList.contains('visible'))return false;
      if(typeof firebaseAuthUser!=='undefined'&&firebaseAuthUser&&!firebaseAuthUser.isAnonymous)return false;
      if(store?.owner?.())return false;
      // A guided intake can leave the home view mounted and visible.
      if(document.documentElement.matches('.site-menu-open,.consultation-open,.salon-open'))return false;
      if(document.querySelector('dialog[open],#fortuneModal.show'))return false;
      if(document.querySelector('#authOverlay')?.getClientRects().length)return false;
      try{if(localStorage.getItem(key)===today())return false;}catch{}
      return true;
    };
    const hide=()=>{
      clearTimeout(timer);
      timer=0;
      banner.hidden=true;
    };
    const lake=document.querySelector('#view-home .daily-opening');
    const dock=()=>{
      if(!lake||banner.hidden||banner.classList.contains('welcome-docked'))return;
      const a=lake.getBoundingClientRect(), b=banner.getBoundingClientRect();
      if(!b.height||a.bottom<b.top-8||a.top>b.bottom+8)return;
      // Move once, in flow, so the coupon follows the page as the reader scrolls.
      banner.classList.add('welcome-docked');
      if(a.top>100)lake.before(banner);
      else lake.after(banner);
    };
    let queued=false;
    const nudge=()=>{
      if(queued||banner.hidden||banner.classList.contains('welcome-docked'))return;
      queued=true;
      requestAnimationFrame(()=>{queued=false;dock();});
    };
    window.addEventListener('scroll',nudge,{passive:true});
    window.addEventListener('resize',nudge,{passive:true});
    if(lake&&window.ResizeObserver)new ResizeObserver(nudge).observe(lake);
    const schedule=()=>{
      if(!eligible()){hide();return;}
      if(banner.hidden&&!timer)timer=setTimeout(()=>{
        timer=0;
        if(eligible()){banner.hidden=false;dock();}
      },800);
    };
    function dismiss(day){
      closed=true;
      hide();
      if(day)try{localStorage.setItem(key,today());}catch{}
    }
    banner.querySelector('.welcome-close').onclick=()=>dismiss(false);
    banner.querySelector('.welcome-today').onclick=()=>dismiss(true);
    document.addEventListener('keydown',e=>{if(!banner.hidden&&e.key==='Escape')dismiss(false);});
    const observer=new MutationObserver(schedule);
    observer.observe(home,{attributes:true,attributeFilter:['class']});
    for(const id of ['authOverlay','fortuneModal']){
      const overlay=byId(id);
      if(overlay)observer.observe(overlay,{attributes:true,attributeFilter:['style','class','hidden']});
    }
    observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
    observer.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
    for(const event of ['taekilso:authChanged','pageshow','focus','storage'])window.addEventListener(event,schedule);
    document.addEventListener('visibilitychange',schedule);
    window.addEventListener('pagehide',hide);
    document.addEventListener('close',schedule,true);
    // A slow auth restore must not block a public notice. Recheck on late sign-in.
    function start(){
      clearTimeout(fallback);
      ready=true;
      schedule();
    }
    const fallback=setTimeout(start,1800);
    if(typeof firebaseAuthSettled!=='undefined')firebaseAuthSettled.then(start,start);
  }
  function init() {
    welcomeOffer();
    watchPrices();
    if (!byId('couponIssueForm') || !byId('couponRedeemForm')) return;
    const clearIntent=()=>sessionStorage.removeItem('taekilso_profile_login_next');
    for(const btn of document.querySelectorAll('[data-profile-login]'))btn.addEventListener('click',()=>{
      sessionStorage.setItem('taekilso_profile_login_next',btn.dataset.profileLogin);
      openAuthModal(btn.dataset.profileLogin);
    });
    const overlay=byId('authOverlay');
    overlay.querySelector('.auth-close')?.addEventListener('click',clearIntent);
    overlay.addEventListener('click',e=>{if(e.target===overlay)clearIntent();});
    document.addEventListener('keydown',e=>{if(e.key==='Escape' && overlay.style.display==='flex')clearIntent();},true);
    window.addEventListener('hashchange',()=>{if(!byId('view-profile').classList.contains('visible'))clearIntent();});
    byId('couponProduct').add(new Option('쿠폰을 선택하세요',''));
    for (const [code,[label]] of Object.entries(products)) byId('couponProduct').add(new Option(label,code));
    byId('couponRedeemForm').addEventListener('submit',submitRedeem);
    byId('couponIssueForm').addEventListener('submit',issue);
    const number=byId('couponNumber');
    enableGiftPaste(number);
    number.addEventListener('input',()=>{
      if(number.value.trim())window.TaekilNextAction?.(number.form.querySelector('[type="submit"]'),number.form);
    });
    byId('couponCopyGift').addEventListener('click',()=>copyIssued(true));
    byId('couponCopy').addEventListener('click',()=>copyIssued(false));
    byId('couponDone').addEventListener('click',clearIssued);
    byId('couponRefresh').addEventListener('click',() => showAdminList(store.snapshot()));
    const observer = new MutationObserver(syncViews);
    for (const id of ['view-profile','view-admin','adminFoldCoupons']) observer.observe(byId(id),{attributes:true,attributeFilter:['class']});
    window.addEventListener('taekilso:authChanged',()=>{syncViews();refreshPrices();});
    window.addEventListener('taekilso:signupCreated',()=>{
      invalidate();
      if(profileOpen&&store.owner())showWallet(store.snapshot());
    });
    const refreshOnReturn=()=>{
      invalidate();
      if(profileOpen && store.owner())showWallet(store.snapshot());
    };
    window.addEventListener('pageshow',event=>{if(event.persisted)refreshOnReturn();});
    // Only a wake-up signal crosses tabs. Prices and ownership always come from the current account.
    if(typeof BroadcastChannel==='function'){
      try{
        const channel=new BroadcastChannel('taekilso-coupon-refresh');
        channel.onmessage=e=>{if(e.data==='changed'&&!document.hidden)refreshOnReturn();};
        window.addEventListener('taekilso:walletChanged',()=>channel.postMessage('changed'));
      }catch{}
    }
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshOnReturn();});
    window.addEventListener('pagehide', () => { clearIssued(); byId('couponNumber').value = ''; });
    syncViews();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();
