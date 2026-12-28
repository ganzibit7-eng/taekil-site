(() => {
  'use strict';
  function element(tag, text, className) {
    const item = document.createElement(tag);
    if (text) item.textContent = text;
    if (className) item.className = className;
    return item;
  }

  function control(product, usePass, {startEntry,openUsed} = {}) {
    const panel = element('details', '', 'report-coupon-use');
    const body = element('div', '', 'report-coupon-body');
    const entry = element('label', '쿠폰 번호', 'report-coupon-entry');
    const input = element('input');
    input.type = 'text';
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.maxLength = 100;
    window.TaekilReportCoupons.enableGiftPaste(input);
    input.placeholder = '번호 또는 선물 메시지 붙여넣기';
    entry.append(input);
    const register = element('button', '내 계정에 등록', 'btn');
    const apply = element('button', startEntry ? '출생 정보 입력하기' : '이 리포트에 쿠폰 1장 사용', 'btn btn-primary');
    register.type = apply.type = 'button';
    const usage = element('p', '결제창을 여셨다면 닫고, 가상계좌에는 입금하지 마세요. 같은 주문이 뒤늦게 승인되면 사용한 쿠폰은 자동으로 돌아와요.', 'report-coupon-status');
    const message = element('p', '', 'report-coupon-status');
    message.setAttribute('role', 'status');
    body.append(entry, register, message, usage, apply);
    panel.append(element('summary', '리포트 쿠폰 사용'), body);
    let pass = null;
    let busy = false;
    const owner = accountStore.snapshot();
    const current = () => panel.isConnected && accountStore.current(owner);
    function present(next) {
      pass = next;
      usage.hidden = !pass || !!startEntry;
      apply.hidden = !pass;
      entry.hidden = register.hidden = !!pass;
    }
    function revealAction() {
      if(current() && panel.open) window.TaekilNextAction?.(pass ? apply : input, panel);
    }
    async function run(task) {
      if (busy || !current()) return;
      busy = true;
      register.disabled = apply.disabled = input.disabled = true;
      try {
        await task();
      } catch (error) {
        if(current()){
          if(error.code==='REPORT_COUPON_UNAVAILABLE')present(null);
          if(panel.open)window.TaekilNextAction?.(message, panel);
          message.textContent=['AbortError','TimeoutError','TypeError'].includes(error.name)
            ? '연결이 끊겼어요. 내 리포트를 먼저 확인해 주세요. 같은 정보로 다시 누르면 기존 내역부터 확인해요.'
            : error.message || '쿠폰을 확인하지 못했어요. 다시 시도해 주세요.';
        }
      } finally {
        busy = false;
        register.disabled = apply.disabled = input.disabled = false;
      }
    }
    present(null);
    panel.addEventListener('toggle', () => {
      if (!panel.open) return;
      void run(async () => {
        message.textContent = '이 리포트에 쓸 수 있는 쿠폰을 찾고 있어요.';
        window.TaekilReportCoupons.invalidate();
        const available = await window.TaekilReportCoupons.available(product, owner);
        if (!current()) return;
        present(available);
        if (available) message.textContent = startEntry
          ? '등록한 쿠폰이 있어요. 풀이할 생년월일을 먼저 입력해 주세요.'
          : '등록된 쿠폰이 있어요. 아래 버튼을 누르면 1장을 사용해요.';
        else message.textContent = '번호나 선물 메시지를 붙여넣어 내 계정에 등록해 주세요.';
        revealAction();
      });
    });
    register.addEventListener('click', () => {
      const code = input.value.trim();
      if (!code) { input.focus(); return; }
      void run(async () => {
        const result = await window.TaekilReportCoupons.redeem(code, owner);
        if (!current()) return;
        input.value = '';
        if(result.pass.product==='taekilso_report_discount_1000'){
          message.textContent=result.pass.state==='used'?'결제에 이미 사용한 할인쿠폰이에요.':
            result.alreadyRedeemed?'이미 등록한 할인쿠폰이에요. 프로필에서 확인해 주세요.':'1,000원 할인쿠폰을 등록했어요. 새로 결제할 때 최종 금액을 확인해 주세요.';
          if(panel.open)window.TaekilNextAction?.(message,panel);
          return;
        }
        if (result.pass.product !== product) {
          if(panel.open)window.TaekilNextAction?.(message, panel);
          message.textContent = (window.TaekilReportCoupons.productName(result.pass.product)||'다른 리포트')+' 쿠폰이에요. 내 프로필에서 해당 리포트를 확인해 주세요.';
          return;
        }
        present(result.pass.state === 'available' ? result.pass : null);
        if (pass) {
          message.textContent = startEntry
            ? '쿠폰을 등록했어요. 풀이할 생년월일을 입력해 주세요.'
            : '등록했어요. 아래 버튼을 누르면 이 리포트에 쿠폰 1장을 사용해요.';
          if(startEntry)startEntry();
          else revealAction();
        } else {
          message.textContent = '이미 사용한 쿠폰이에요. 내 기록에서 리포트를 확인해 주세요.';
          if (result.pass.state === 'used') openUsed?.();
        }
      });
    });
    input.addEventListener('input', () => {
      if(input.value.trim())window.TaekilNextAction?.(register,body);
    });
    input.addEventListener('keydown', event => {
      if (event.key === 'Enter') { event.preventDefault(); register.click(); }
    });
    apply.addEventListener('click', () => {
      if (!pass || !current()) return;
      if (startEntry) { startEntry(); return; }
      void run(async () => {
        message.textContent = '리포트 열람 권한을 확인하고 있어요.';
        window.TaekilReportCoupons.invalidate();
        try {
          const applyOnce=()=>usePass(pass.couponId, owner);
          if(window.TaekilCheckout?.runCoupon)await window.TaekilCheckout.runCoupon(applyOnce);
          else await applyOnce();
        } finally {
          window.TaekilReportCoupons.invalidate();
        }
      });
    });
    return panel;
  }
  window.TaekilReportCouponUse = { control };
})();
