/* Read-only administrator reporting. No payment, member or entitlement writes. */
(function(){
  'use strict';
  const A=window.TaekilAnalytics,root=document.getElementById('adminAnalytics');if(!A||!root)return;
  const fmt=n=>n==null?'—':Number(n).toLocaleString('ko-KR');
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const approvalTime=new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Seoul'});
  let data=null,busy=false,request=0,active=false,days=1,metric='visits',asOf=0;
  let reloadAfterRequest=false;
  let activeRead=null,pendingWindow=null,baselineData=null,customPeriod=null;
  const today=()=>A.dateKey(Date.now());
  let yesterday=false;
  function period(){
    if(customPeriod)return customPeriod;
    const now=today(),end=yesterday?A.keys(now,2)[0]:now;
    return A.reportPeriod(A.keys(end,days)[0],end,now);
  }
  const covers=(snapshot,range)=>snapshot && snapshot.first<=range.priorStart && snapshot.end>=range.end;
  function syncPaymentTotals(){
    const paid=baselineData?.ok.orders?baselineData.orders.filter(A.settledPaid):null;
    const values={statPurchases:paid?fmt(paid.length):'—',statRevenue:paid?fmt(paid.reduce((n,o)=>n+A.number(o.amount),0))+'원':'—',statPurchasesPremium:paid?fmt(paid.filter(o=>o.product==='taekilso_premium_30days').length):'—',statPurchasesNewyear:paid?fmt(paid.filter(o=>o.product==='taekilso_newyear_2027_report').length):'—',statPurchasesQuestionPacks:paid?fmt(paid.filter(o=>/^ai_question_pack_/.test(o.product)).length):'—'};
    values.funnelPurchase=paid?fmt(paid.filter(o=>A.dateKey(A.orderTime(o))===A.dateKey(Date.now())).length):'—';values.funnelPurchaseRate='주문 기준';
    if(A.dateKey(Date.now())<='2026-11-11'){values.seoPurchases=paid?.length===0?'0':'—';values.seoPurchaseRate='초기화 당일 구분 불가';}
    for(const [id,value]of Object.entries(values)){const e=document.getElementById(id);if(e&&e.textContent!==value)e.textContent=value;}
    if(A.dateKey(Date.now())<='2026-11-11')document.querySelectorAll('#adminSeoLandingRows b').forEach(e=>{if(e.textContent!=='테스트 제외 구분 불가')e.textContent='테스트 제외 구분 불가';});
  }
  const totalsWatch=new MutationObserver(syncPaymentTotals);
  for(const id of ['statPurchases','statRevenue','statPurchasesPremium','statPurchasesQuestionPacks','funnelPurchase','funnelPurchaseRate','seoPurchases','seoPurchaseRate']){const e=document.getElementById(id);if(e)totalsWatch.observe(e,{childList:true,characterData:true,subtree:true});}
  const seoRows=document.getElementById('adminSeoLandingRows');if(seoRows)totalsWatch.observe(seoRows,{childList:true,characterData:true,subtree:true});
  const allowed=()=>typeof isAdmin==='function'&&isAdmin()&&typeof db!=='undefined'&&db&&document.getElementById('view-admin').classList.contains('visible');
  const shortcuts=document.getElementById('adminShortcutList');
  const returnButton=document.getElementById('adminReturnToShortcuts');
  let lastShortcut=null;
  shortcuts.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(button)lastShortcut=button;
  });
  new IntersectionObserver(([entry])=>{
    returnButton.hidden=!(allowed() && entry.boundingClientRect.height>0 &&
      !entry.isIntersecting && entry.boundingClientRect.bottom<=entry.rootBounds?.top);
  },{rootMargin:'-84px 0px 0px 0px'}).observe(shortcuts);
  returnButton.addEventListener('click',()=>{
    if(!allowed())return;
    const target=lastShortcut||shortcuts.querySelector('button');
    target.focus({preventScroll:true});
    shortcuts.scrollIntoView({block:'start',behavior:'instant'});
    if(target.getBoundingClientRect().bottom>window.innerHeight)target.scrollIntoView({block:'center',behavior:'instant'});
  });
  window.toggleAdminTrafficSources=()=>{
    if(!allowed())return;
    const card=document.getElementById('adminTrafficSourceCard');
    const details=document.getElementById('trafficSourceDetails');
    const open=card.getAttribute('aria-expanded')!=='true';
    card.setAttribute('aria-expanded',String(open));
    details.style.display=open?'block':'none';
  };
  const delta=(n,p)=>{const v=A.change(n,p);return v==null?(p===0&&n>0?'이전 기간 기록 0':'비교 기준 없음'):(v>0?'+':'')+v+'% · 이전 동기간 대비';};
  root.innerHTML=`<div class="aa-heading"><div><h2>기간별 운영 분석</h2></div><button type="button" class="aa-btn" data-aa-refresh>새로고침</button></div><div class="aa-toolbar"><div class="aa-period" role="group" aria-label="통계 기간"><button type="button" data-aa-days="1" aria-pressed="true">오늘</button><button type="button" data-aa-yesterday aria-pressed="false">어제</button>${[[7,'최근 7일'],[30,'최근 30일']].map(([v,t])=>`<button type="button" data-aa-days="${v}" aria-pressed="${v===1}">${t}</button>`).join('')}<button type="button" data-aa-custom aria-controls="aaDateRange" aria-pressed="false" aria-expanded="false">날짜 지정</button></div><button type="button" class="aa-btn" data-aa-export disabled>일별 CSV 내보내기</button></div><form id="aaDateRange" class="aa-date-range" hidden novalidate><label><span>시작일</span><input type="date" name="start" required></label><label><span>종료일</span><input type="date" name="end" required></label><button type="submit" class="aa-btn">기간 적용</button><p class="aa-date-error" role="alert"></p></form><p class="aa-status" role="status" aria-live="polite" id="aaStatus">관리자 인증 후 통계를 불러옵니다.</p><div id="aaReport"></div>`;
  function status(text){root.querySelector('#aaStatus').textContent=text;}
  const ratio=(n,d)=>d>0?(100*n/d).toLocaleString('ko-KR',{maximumFractionDigits:1})+'%':'—';
  function bars(rows){const max=Math.max(...rows.map(r=>r.value),1);return rows.map(r=>`<div class="aa-bar-row"><span>${esc(r.name)}</span><strong>${fmt(r.value)}</strong><div class="aa-track"><i style="width:${Math.min(100,r.value/max*100)}%"></i></div></div>`).join('');}
  function table(headers,rows,empty){return `<div class="aa-table-wrap"><table><thead><tr>${headers.map(t=>`<th scope="col">${esc(t)}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.map(row=>`<tr>${row.map((x,i)=>i===0?`<th scope="row">${esc(x)}</th>`:`<td>${esc(x)}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${headers.length}" class="aa-empty">${esc(empty)}</td></tr>`}</tbody></table></div>`;}
  const needsEntitlementReview=row=>row.status==='승인 · 지급 확인 필요';
  function paymentDetails(rows,available){
    const products=[...new Set(rows.map(row=>row.product))].sort((a,b)=>a.localeCompare(b,'ko'));
    return `<section class="aa-panel" id="aaPaymentDetails" aria-labelledby="aaPaymentTitle"><h3 id="aaPaymentTitle" tabindex="-1">결제 상세</h3>
      <p>선택한 기간의 승인 내역이에요. 취소·환불·테스트 주문은 제외해요.</p>
      ${!available?'<p class="aa-empty">결제 상세를 불러오지 못했어요. 새로고침으로 다시 확인해 주세요.</p>':!rows.length?'<p class="aa-empty">선택한 기간에 승인된 결제가 없어요.</p>':`
        <div class="aa-payment-filters">
          <label class="aa-payment-product"><span>상품</span><select data-aa-product><option value="">전체 상품</option>${products.map(name=>`<option value="${esc(name)}">${esc(name)}</option>`).join('')}</select></label>
          <label class="aa-payment-review"><input type="checkbox" data-aa-review><span>지급 확인 필요만 보기</span></label>
        </div>
        <p class="aa-payment-summary" role="status"></p><div data-aa-order-table></div>
        <nav class="aa-payment-pages" aria-label="승인 내역 페이지" hidden><button type="button" class="aa-btn" data-aa-previous>이전</button><span></span><button type="button" class="aa-btn" data-aa-next>다음</button></nav>`}</section>`;
  }
  function bindPaymentDetails(rows,previous){
    const panel=root.querySelector('#aaPaymentDetails');
    const product=panel.querySelector('[data-aa-product]');
    if(!product)return;
    const review=panel.querySelector('[data-aa-review]');
    const pages=panel.querySelector('.aa-payment-pages');
    const back=pages.querySelector('[data-aa-previous]'),next=pages.querySelector('[data-aa-next]');
    const pageSize=25;
    let page=Number(previous?.dataset.page)||0;
    product.value=previous?.querySelector('[data-aa-product]')?.value||'';
    if(product.selectedIndex<0)product.selectedIndex=0;
    review.checked=previous?.querySelector('[data-aa-review]')?.checked||false;
    function update(){
      const matches=rows.filter(row=>(!product.value||row.product===product.value)&&(!review.checked||needsEntitlementReview(row)));
      const pageCount=Math.ceil(matches.length/pageSize);
      page=Math.max(0,Math.min(page,pageCount-1));
      panel.dataset.page=String(page);
      const amount=matches.reduce((sum,row)=>sum+row.amount,0);
      panel.querySelector('.aa-payment-summary').textContent=`승인 ${fmt(matches.length)}건 · 주문 금액 ${fmt(amount)}원${data?.capped?' · 조회된 기록 기준':''}`;
      const start=page*pageSize;
      const items=matches.slice(start,start+pageSize).map(row=>[row.product,approvalTime.format(row.time),row.status,fmt(row.amount)+'원']);
      panel.querySelector('[data-aa-order-table]').innerHTML=table(['상품','승인 시각 (한국시간)','상태','결제 금액'],items,'선택한 조건에 맞는 승인 내역이 없어요.');
      pages.hidden=pageCount<=1;
      pages.querySelector('span').textContent=`${page+1} / ${pageCount}쪽`;
      back.disabled=page===0;
      next.disabled=page+1>=pageCount;
    }
    panel.querySelector('.aa-payment-filters').addEventListener('change',()=>{page=0;update();});
    back.addEventListener('click',()=>{page--;update();});
    next.addEventListener('click',()=>{page++;update();});
    update();
  }
  const stageKeys=['seen','clicks','handoffs','approved'];
  const stageLabels=['미리보기 열람','구매 버튼 클릭','결제창 이동','결제 완료'];
  const stageValue=(row,key)=>fmt(data.ok[key==='approved'?'orders':'funnel']?row[key]:null);
  let selectedReport='newyear', jumpToStages=false, jumpToPayment=false;
  let selectedJourney='all';
  function journeyPanel({summary,reports}){
    return `<section class="aa-journey" aria-labelledby="aaJourneyTitle">
      <header><h4 id="aaJourneyTitle">신년운세 외 9종 · 전체 경로</h4>
        <label>리포트 선택 <select data-aa-journey-product aria-controls="aaJourneyDetail">
          ${[summary,...reports].map(row=>`<option value="${row.id}"${row.id===selectedJourney?' selected':''}>${esc(row.name)}</option>`).join('')}
        </select></label>
      </header>
      <div id="aaJourneyDetail"></div>
    </section>`;
  }
  function bindJourney({summary,reports,dateApproved},expanded){
    const picker=root.querySelector('[data-aa-journey-product]');
    const panel=root.querySelector('#aaJourneyDetail');
    function update(open){
      const row=reports.find(item=>item.id===picker.value)||summary;
      const {id,events,shared}=row,all=id==='all',allNew=shared||id==='eunwol';
      const count=key=>data.ok.funnel&&events[key]!=null?fmt(events[key])+'회':'—';
      const approved=!data.ok.orders?'조회 실패':data.capped?'일부 조회':fmt(shared?dateApproved:row.approved)+'건';
      const groups=[
        ['무료 풀이',[
          ['visit',shared?'해당 메뉴 방문':'리포트 방문'],['request',all?'첫 장 요청 · 상담사 4종':'첫 장 요청'],
          ['preview','무료 풀이 열람'],['end','끝부분 노출'],['resume','홈에서 보던 리포트 다시 보기']
        ]],
        ['구매 검토',[
          ['pages','본편 지면 노출'],['excerpt','예시 선택·펼치기'],['price','가격 노출'],
          ['buy','구매 버튼 선택'],['login','로그인 후 구매로 복귀'],
          ...(id==='eunwol'?[]:[['consent',all?'AI 동의 보류 · 상담사 4종':'AI 동의 보류']])
        ]],
        ['결제와 열람',[
          ['error','주문 준비 실패'],['openError','결제창 연결 오류'],['checkout','결제창 이동'],
          id==='eunwol'?['consent','본편 작성 AI 동의 보류']:['eunwolConsent','은월 본편 작성 AI 동의 보류'],
          ['read','본편 열람'],['next','추천 리포트로 이동']
        ]]
      ];
      const added=key=>!allNew&&!['visit','request','preview','buy','openError','checkout','read'].includes(key);
      panel.innerHTML=`<dl class="aa-journey-summary" aria-label="${esc(row.name)} 요약">
        <div><dt>무료 풀이 열람</dt><dd>${count('preview')}</dd></div>
        <div><dt>가격 노출</dt><dd>${count('price')}</dd></div>
        <div><dt>결제창 이동</dt><dd>${count('checkout')}</dd></div>
        <div><dt>${shared?'택일 3종 통합 승인':'유료 승인 · 주문 원장'}</dt><dd>${approved}</dd></div>
      </dl>
      ${shared?'<p>정밀 택일·이사·개업은 하나의 상품으로 결제돼 승인 건수는 세 종류를 합쳐 표시해요.</p>':''}
      ${data.capped?'<p>주문 조회 한도에 도달해 승인 합계를 생략했어요.</p>':''}
      ${!data.ok.funnel?'<p class="aa-empty">행동 기록을 불러오지 못했어요. 새로고침해 주세요.</p>':`
        <details data-aa-journey${open?' open':''}><summary>${esc(row.name)} · 단계별 행동과 오류</summary>
          <div class="aa-journey-groups">${groups.map(([label,fields])=>`
            <section><h5>${label}</h5><dl>${fields.filter(([key])=>Object.hasOwn(events,key)).map(([key,title])=>`
              <div><dt>${title}${added(key)?'<sup>*</sup>':''}</dt><dd>${count(key)}</dd></div>`).join('')}
            </dl></section>`).join('')}
          </div>
          ${all||shared?'<p>택일 3종의 방문은 들어온 메뉴로, 풀이와 구매는 입력한 행사로 나눠요. 이전 주문을 다시 결제할 때는 세부 유형을 알 수 없어 전체 기록과 세부 합계가 다를 수 있어요.</p>':''}
          ${all?'<p>상담사 4종은 서화·도겸·무진·이준이에요. 은월은 본편 작성 전 동의 보류를 따로 세요.</p>':''}
          <p>끝부분·지면·가격은 각각 절반 이상 보일 때 집계해요. 반복 이용과 쿠폰 열람도 포함돼 단계 차이로 이탈 인원을 알 수 없어요. 승인은 테스트·취소·환불을 제외한 유료 주문만 세요.</p>
          <p>${allNew?'행동은':'<b>*</b> 표시한 행동은'} 2026년 12월 31일 적용 시점부터 집계해요. 첫날은 일부 시간만 포함해요. 수집 전은 —, 기록이 없으면 0회로 표시해요.</p>
        </details>`}`;
    }
    picker.addEventListener('change',()=>{
      if(!allowed())return;
      selectedJourney=picker.value;
      update(true);
    });
    update(expanded);
  }
  function reportStages(rows,start,end,journeys){
    rows=rows.map(row=>row.topic==='date'?{...row,name:'정밀 택일 · 3종 통합'}:row);
    const ranked=[...rows].sort((a,b)=>(b.totals.seen||0)-(a.totals.seen||0));
    return `<section class="aa-panel aa-stages" aria-labelledby="aaStagesTitle"><h3 id="aaStagesTitle" tabindex="-1">리포트 구매 흐름</h3>
      <p>${start} ~ ${end} · 한국시간</p>
      ${journeyPanel(journeys)}
      <h4 class="aa-product-heading">상품별 비교 · 신년운세 포함</h4>
      <div class="aa-stage-list">${ranked.map(row=>`<article><h4><button type="button" class="aa-stage-link" data-aa-open-stage="${esc(row.topic)}" aria-controls="aaStageDays" aria-label="${esc(row.name)} 일별 기록 보기">${esc(row.name)} <small>일별 보기</small></button></h4><dl>${stageKeys.map((key,i)=>`<div><dt>${stageLabels[i]}</dt><dd>${stageValue(row.totals,key)}</dd></div>`).join('')}</dl></article>`).join('')}</div>
      <p class="aa-stage-note">앞의 세 단계는 행동 횟수, 결제 완료는 승인된 주문 수예요. 재시도와 다른 날의 결제가 포함돼 각 단계의 차이로 정확한 이탈 인원을 알 수는 없어요.</p>
      ${!data.ok.funnel||!data.ok.orders?'<p>조회에 실패한 항목은 —로 표시합니다. 새로고침하면 다시 확인할 수 있어요.</p>':''}
      ${data.capped?'<p>주문 조회 한도에 도달해 결제 완료는 일부만 집계됐어요.</p>':''}
      <details class="aa-stage-days" id="aaStageDays"><summary>상품별 일별 기록</summary><label>리포트 선택 <select data-aa-stage-product>${rows.map(row=>`<option value="${row.topic}"${row.topic===selectedReport?' selected':''}>${esc(row.name)}</option>`).join('')}</select></label><div data-aa-stage-days></div></details>
      <details><summary>어떤 행동을 집계하나요?</summary>
      <p>서화·도겸·이준·무진과 은월은 내 무료 첫 장이 표시될 때, 신년운세는 무료 예시 문단이 절반 이상 1초간 보일 때, 정밀 택일과 두 사람 관계는 무료 비교 결과가 열릴 때 셉니다.</p>
      <p>은월은 2026년 12월 31일 적용 시점부터 행동을 집계해요. 가상 예시와 로그인 후 첫 장 복원은 제외하며, 구매 버튼은 로그인 후 선택한 횟수예요. 이전 승인 주문도 원장에 있으면 표시해요.</p>
      <p>구매 버튼은 금액을 확인하고 결제를 선택한 횟수예요. 결제창 이동은 페이앱을 호출하거나 결제 주소로 이동한 횟수예요. 결제 완료는 주문 원장에서 확인하며 쿠폰 열람, 테스트, 취소·환불 주문은 제외해요.</p>
      <p>신년운세는 12월 4일 집계 변경 전까지 페이앱 결제 주소로 바로 이동한 횟수가 빠져 있어요. 이 기간에는 결제 완료가 결제창 이동보다 많을 수 있어요.</p>
      <p>행동 기록은 11월 22일, 네 상담사의 실제 첫 장 열람은 11월 29일부터 집계해요. 수집 전 기간은 —로 표시하고, 기간이 걸치면 수집된 날짜만 합산해요. 12월 6일 변경부터 신년운세의 비회원 구매 클릭과 보관함에서 다시 연 결제창 이동도 포함해요.</p></details></section>`;
  }
  function bindStageDays(rows,expanded){
    const detail=root.querySelector('.aa-stage-days'),select=detail.querySelector('select');
    function update(){
      if(!detail.open)return;
      const row=rows.find(row=>row.topic===select.value);
      const outcomes=row.outcomes;
      const note=data.ok.orders
        ?`이 기간에 생성한 주문의 현재 상태 · 승인 대기 ${fmt(outcomes.pending)}건 · 취소 ${fmt(outcomes.cancelled)}건 · 환불 ${fmt(outcomes.refunded)}건`
        :'주문 상태를 불러오지 못했어요.';
      detail.querySelector('[data-aa-stage-days]').innerHTML='<p>'+esc(note)+'</p>'+table(['날짜',...stageLabels],row.stages.slice().reverse().map(day=>[day.date,...stageKeys.map(key=>stageValue(day,key))]),'기록이 없어요.');
    }
    root.querySelector('.aa-stage-list').addEventListener('click',event=>{
      const link=event.target.closest('[data-aa-open-stage]');
      if(!link||!allowed())return;
      selectedReport=select.value=link.dataset.aaOpenStage;
      detail.open=true;update();
      detail.scrollIntoView({block:'start'});
      detail.querySelector('summary').focus({preventScroll:true});
    });
    select.addEventListener('change',()=>{selectedReport=select.value;update();});
    detail.addEventListener('toggle',update);
    detail.open=expanded;
    if(expanded)update();
  }
  function goToStages(){
    const target=root.querySelector('#aaStagesTitle');
    if(!target){jumpToStages=true;return;}
    jumpToStages=false;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  }
  document.querySelector('[data-aa-report-stages]')?.addEventListener('click',()=>{if(allowed())goToStages();});
  function dailyActivities(rows,available){
    return `<section class="aa-panel" aria-labelledby="aaActivityTitle"><h3 id="aaActivityTitle">미리보기·상담·가입 일별 건수</h3>
      <p>한국시간 기준으로 세 항목을 따로 집계해요. 상담 시작은 상담 화면을 연 횟수, 신규 가입은 새 회원 가입 건수예요. 미리보기와 상담 시작은 2026년 11월 19일부터 집계했어요.</p>
      <p>12월 31일 변경 후에는 홈의 상담사 소개에서 답변 예시 문단이 절반 이상 1초간 보이면 미리보기로 세요. 페이지를 불러올 때마다 한 번만 기록해요. 신년운세 예시는 제외해요.</p>
      ${available?table(['날짜','미리보기','상담 시작','신규 가입'],rows.map(r=>[r.date,fmt(r.reads),fmt(r.starts),fmt(r.signups)]),'일별 기록이 없습니다.'):'<p class="aa-empty">일별 기록을 불러오지 못했습니다.</p>'}</section>`;
  }
  let expandedDuringLoad=[];
  const isExpanded=selector=>root.querySelector(selector)?.open??expandedDuringLoad.includes(selector);
  function annualPanel({events,approved},start,end){
    const count=key=>data.ok.funnel&&events[key]!=null?fmt(events[key])+'회':'—';
    const approval=!data.ok.orders?'조회 실패':data.capped?'일부 조회':fmt(approved)+'건';
    const groups=[
      ['진입과 무료 풀이',[
        ['visitReport_newyear','신년운세 방문'],['annualDaily','오늘의 운세에서 이동'],
        ['annualResume','홈에서 이어 읽기'],['preview_newyear','무료 예시 열람'],
        ['annualTrialRead','한 달 풀이 첫 화면 노출'],['annualTrialEnd','한 달 풀이 끝부분 노출']
      ]],
      ['본편 살펴보기',[
        ['annualCompare','비교할 달 선택'],['annualPages','본편 지면 노출'],
        ['annualExcerpt','예시 주제 선택'],['annualPrice','가격 노출'],
        ['annualOfferResume','저장한 구매 안내 이어 보기'],['buy_newyear','구매 버튼 선택']
      ]],
      ['결제와 열람',[
        ['annualPayReturn','로그인 후 구매로 복귀'],['annualConsentExit','AI 이용 동의 보류'],
        ['annualOrderError','주문 준비 실패'],['openError_newyear','결제창 연결 오류'],
        ['checkout_newyear','결제창 이동'],['read_newyear','본편 열람'],['annualCompanion','다른 리포트로 이동']
      ]]
    ];
    return `<section class="aa-panel aa-annual" aria-labelledby="aaAnnualTitle">
      <h3 id="aaAnnualTitle">2027 신년운세 · 전체 경로</h3>
      <p>${start} ~ ${end} · 한국시간</p>
      <dl class="aa-annual-summary">
        <div><dt>한 달 풀이 첫 화면</dt><dd>${count('annualTrialRead')}</dd></div>
        <div><dt>가격 노출</dt><dd>${count('annualPrice')}</dd></div>
        <div><dt>결제창 이동</dt><dd>${count('checkout_newyear')}</dd></div>
        <div><dt>유료 승인 · 주문 원장</dt><dd>${approval}</dd></div>
      </dl>
      <p>승인은 전체 경로의 유료 주문 중 테스트·취소·환불을 제외한 건수예요. 광고별로 구분하지 않아요.</p>
      ${data.capped?'<p>주문 조회 한도에 도달해 승인 합계를 생략했어요.</p>':''}
      ${!data.ok.funnel?'<p class="aa-empty">행동 기록을 불러오지 못했어요. 새로고침해 주세요.</p>':`
        <details data-aa-annual${isExpanded('[data-aa-annual]')?' open':''}><summary>무료 풀이부터 결제까지 · 단계별 행동과 오류</summary>
          <p>다시 열거나 여러 번 선택한 기록도 포함해요. 단계를 건너뛸 수 있어 건수 차이로 이탈 인원을 알 수 없어요.</p>
          <div class="aa-annual-groups">${groups.map(([label,fields])=>`
            <section><h4>${label}</h4><dl>${fields.map(([key,title])=>`
              <div><dt>${title}${A.additionalAnnualFields.includes(key)?'<sup>*</sup>':''}</dt><dd>${count(key)}</dd></div>`).join('')}
            </dl></section>`).join('')}
          </div>
          <p>한 달 풀이의 제목과 끝부분, 본편 지면과 가격은 각각 화면에 절반 이상 보일 때 집계해요. 끝부분 노출만으로 완독 여부를 알 수 없어요. 본편 열람에는 쿠폰 이용과 다시 읽기도 포함돼요.</p>
          <p><b>*</b> 2026년 12월 31일 적용 시점부터 기록해요. 첫날은 일부 시간만 포함해요. 수집 전이거나 수집 여부를 확인할 수 없으면 —, 수집 중 기록이 없으면 0회로 표시해요.</p>
        </details>`}
    </section>`;
  }
  function annualAds({instagram,moon,moonDaily}){
    const intro=[
      ['Landing','광고 도착'],['Start','입력 시작'],['Preview','짧은 풀이 확인'],
      ['Login','로그인 시도'],['Signup','신규 가입 완료'],['Trial','한 달 풀이 완료']
    ];
    const payment=[['Buy','구매 버튼 선택'],['Checkout','결제창 이동'],['PaidView','승인 확인 후 복귀']];
    const active=Object.values(instagram).some(n=>n>0)||moonDaily.length>0;
    const tracked=Object.values(instagram).some(n=>n!=null)||Object.values(moon).some(n=>n!=null);
    return `<section class="aa-panel aa-annual" aria-labelledby="aaMoonTitle">
      <h3 id="aaMoonTitle">신년운세 · 인스타그램 광고</h3>
      ${!data.ok.funnel?'<p class="aa-empty">광고 통계를 불러오지 못했어요. 새로고침해 주세요.</p>':
        !tracked?'<p>이 기간의 광고 집계 시작 여부를 확인할 수 없어요.</p>':
        !active?'<p>선택한 기간에 기록된 광고 활동이 없어요.</p>':`
        <p>전체 광고에 ‘황금빛 달’도 포함돼요. 두 열을 합산하지 마세요. 각 단계는 독립적으로 집계하고, 수집 여부를 확인할 수 없으면 —로 표시해요.</p>
        ${table(['행동','전체 광고','황금빛 달'],intro.map(([key,label])=>[label,fmt(instagram[key]),fmt(moon[key])]),'기록 없음')}
        <h4>황금빛 달 · 결제 관련 행동</h4>
        <p>같은 탭에서 광고(moon_a) 유입 후 2시간까지 집계해요. 기존 회원도 포함돼요.</p>
        ${table(['행동','횟수'],payment.map(([key,label])=>[label,fmt(moon[key])]),'기록 없음')}
        <p>복귀는 결제창에서 돌아와 승인을 확인한 화면 수예요. 돌아오지 않거나 통계를 거부하면 누락될 수 있고 이후 환불을 차감하지 않아요. 실제 유료 승인 건수는 전체 경로에서 확인하세요.</p>
        ${moonDaily.length?`<details data-moon-days${isExpanded('[data-moon-days]')?' open':''}><summary>황금빛 달 · 활동이 있는 날 비교</summary>
          ${table(['날짜','도착','가입','결제창','복귀'],moonDaily.map(day=>[day.date,...['Landing','Signup','Checkout','PaidView'].map(key=>fmt(day[key]))]),'기록 없음')}
        </details>`:''}`}
    </section>`;
  }
  function chart(series){
    const key=metric,max=Math.max(...series.map(r=>r[key]),1),w=880,h=170,p=14,step=(w-p*2)/Math.max(series.length-1,1);
    const points=series.map((r,i)=>[p+i*step,h-p-r[key]/max*(h-p*2)]);const line=points.map(x=>x.join(',')).join(' ');
    return `<div class="aa-chart"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${metric==='visits'?'방문':'주문 저장 금액'} 일별 추이. 아래 표에서 정확한 값을 확인할 수 있습니다."><line x1="${p}" y1="${h-p}" x2="${w-p}" y2="${h-p}" stroke="#514b48"/><polyline points="${line}" fill="none" stroke="#C6AA76" stroke-width="2.5" vector-effect="non-scaling-stroke"/>${points.length===1?`<circle cx="${points[0][0]}" cy="${points[0][1]}" r="4" fill="#C6AA76"/>`:''}</svg><div class="aa-chart-axis"><span>${series[0].date}</span><span>최대 ${fmt(Math.max(...series.map(r=>r[key])))}${metric==='revenue'?'원':'회'}</span><span>${series.at(-1).date}</span></div></div>`;
  }
  function render(){
    if(!data||!allowed())return;
    if(!covers(data,period())){applyPeriod();return;}
    syncPaymentTotals();
    const {start,end,priorStart,priorEnd}=period(),r=A.aggregate(data,start,end),p=A.aggregate(data,priorStart,priorEnd);
    const expandedDays=isExpanded('.aa-stage-days'),expandedJourney=isExpanded('[data-aa-journey]');
    const previous=root.querySelector('#aaPaymentDetails');
    const expandedBreakdown=isExpanded('.aa-breakdown');
    const paidOK=data.ok.orders,visitsOK=data.ok.visits,funnelOK=data.ok.funnel;
    r.events=r.events.filter(x=>x.name!=='결제 완료 이벤트');r.events.push({name:'테스트 제외 완료 주문',value:r.paid});
    if(start<='2026-11-11')r.seo.forEach(row=>{row.purchases=null;});
    const partial=data.capped?' · 주문 조회 한도에 도달해 일부만 집계됐어요':'';
    status(`${start} — ${end} · 한국시간(KST) · 조회 ${new Date(asOf).toLocaleTimeString('ko-KR',{timeZone:'Asia/Seoul'})}${partial}${data.errors.length?' · 조회 실패: '+data.errors.join(', ')+' (새로고침으로 재시도)':''}`);
    const kpi=(label,value,note)=>`<article class="aa-kpi"><h3>${label}</h3><strong>${value}</strong><p>${esc(note)}</p></article>`;
    const reviewCount=paidOK?r.transactions.filter(needsEntitlementReview).length:0;
    const reviewNotice=reviewCount?`<button type="button" class="aa-review-jump" data-aa-review-jump><span>이용권 지급 확인 필요</span><strong>${fmt(reviewCount)}건</strong></button>`:'';
    const b=baselineData?.ok.orders?{revenue:baselineData.orders.filter(A.settledPaid).reduce((n,o)=>n+A.number(o.amount),0),count:baselineData.orders.filter(A.settledPaid).length}:null;
    const correction=b?`테스트 주문 제외 후 조회된 누적 결제 <b>${fmt(b.revenue)}원 · ${fmt(b.count)}건</b>`:baselineData?'주문 기록을 불러오지 못했습니다.':'최근 주문 집계는 오늘 보기에서 확인할 수 있어요.';
    root.querySelector('#aaReport').innerHTML=`<div class="aa-kpis">${kpi('방문 기록',visitsOK?fmt(r.visits):'—',visitsOK?delta(r.visits,p.visits)+' · 방문 집계 기준':'방문 기록 조회 실패')}${kpi('신규 가입 이벤트',funnelOK?fmt(r.signups):'—',funnelOK?delta(r.signups,p.signups):'행동 기록 조회 실패')}${kpi('완료 주문 저장 금액',paidOK?fmt(r.revenue)+'원':'—',paidOK?'주문에 저장된 금액 · 테스트 제외 · 실제 매출 대조 필요'+(data.capped?' · 부분 집계':''):'주문 원장 조회 실패')}${kpi('완료 주문 / 평균 주문금액',paidOK?fmt(r.paid)+'건':'—',paidOK?'완료 주문당 '+(r.aov==null?'계산할 주문 없음':fmt(r.aov)+'원'):'주문 원장 조회 실패')}</div>
    ${reviewNotice}
    ${annualPanel(r.annual,start,end)}
    ${annualAds(r.annual)}
    ${reportStages(r.productActivity,start,end,r.journeys)}
    ${paymentDetails(r.transactions,paidOK)}
    <details class="aa-breakdown"${expandedBreakdown?' open':''}><summary>일별 추이와 유입 상세</summary>
    <aside class="aa-baseline"><span class="aa-eyebrow">테스트 매출 구분</span><p>${correction}</p><small>운영자가 테스트로 확인한 2026년 11월 11일 01:36:26 이전 생성 주문을 제외했습니다.</small></aside>
    <section class="aa-panel"><div class="aa-panel-head"><div><h3>일별 흐름</h3></div><div class="aa-period" role="group" aria-label="추이 지표"><button type="button" data-aa-metric="visits" aria-pressed="${metric==='visits'}">방문</button><button type="button" data-aa-metric="revenue" aria-pressed="${metric==='revenue'}">주문 저장 금액</button></div></div>${data.ok[metric==='visits'?'visits':'orders']?chart(r.series):'<p class="aa-empty">이 지표를 불러오지 못했습니다.</p>'}<details class="aa-daily"><summary>일별 수치 표 보기</summary>${table(['날짜','방문 기록','완료 주문','주문 저장 금액'],r.series.slice().reverse().map(x=>[x.date,visitsOK?fmt(x.visits):'—',paidOK?fmt(x.orders):'—',paidOK?fmt(x.revenue)+'원':'—']),'해당 기간 기록이 없습니다.')}</details></section>
    <div class="aa-two"><section class="aa-panel"><h3>상품별 결제</h3><p>결제 완료 주문 기준 · 테스트 제외</p>${paidOK?table(['상품','주문','금액'],r.products.map(x=>[x.name,fmt(x.count)+'건',fmt(x.revenue)+'원']),'완료된 주문이 없습니다.'):'<p class="aa-empty">주문 원장을 불러오지 못했습니다.</p>'}</section><section class="aa-panel"><h3>유입 경로 상세</h3><p>${data.ok.traffic?'선택한 기간의 유입 합계 '+fmt(r.trafficTotal)+'건':'검색·SNS·직접 방문 유입'}</p>${data.ok.traffic?table(['경로','유입','비중'],r.trafficChannels.map(row=>[row.name,fmt(row.value)+'건',ratio(row.value,r.trafficTotal)]),'선택한 기간에 집계된 유입이 없어요.'):'<p class="aa-empty">유입 기록을 불러오지 못했습니다.</p>'}</section></div>
    <section class="aa-panel"><h3>광고 캠페인별 방문</h3><p>선택한 기간에 캠페인 링크로 처음 방문한 탭을 한국시간 기준 하루 한 번 집계합니다.</p>${data.ok.campaignVisits?table(['캠페인','방문 수'],r.campaigns.map(row=>[row.campaign,fmt(row.count)+'회']),'선택한 기간에 집계된 캠페인 방문이 없습니다.'):'<p class="aa-empty">캠페인 방문 수를 불러오지 못했습니다.</p>'}</section>
    ${dailyActivities(r.dailyActivities,funnelOK)}
    <section class="aa-panel"><h3>무료 사주와 상품 이용</h3><p>11월 22일 적용 이후의 독립 건수예요. 로그인 시도에는 기존 회원도 포함돼요. 주문은 승인 후 취소·환불되지 않은 건만 셉니다. 결제창 연결 오류는 카드 승인 거절과 구분합니다.</p>
    ${funnelOK?bars([{name:'무료 사주 시작',value:r.basic.start},{name:'무료 결과 열람',value:r.basic.result},{name:'로그인·가입 시도',value:r.basic.login}]):'행동 집계를 불러오지 못했어요.'}
    <details><summary>리포트 진입과 추가 행동</summary>
    <p>네 상담사의 첫 장 요청은 준비 화면이 열릴 때 셉니다. 신년운세 진입은 12월 4일부터 광고·공유 링크도 포함해요. 이 표의 정밀 택일 방문은 기존 집계 기준에 따라 이사 메뉴 방문만 포함해요. 세 메뉴의 방문은 리포트 구매 흐름에서 확인할 수 있어요.</p>
    ${funnelOK?table(['상품','예전 카드·진입','페이지 방문','첫 장 요청','결제창 연결 오류','본편 열람'],r.productActivity.map(x=>[x.name,fmt(x.cards),fmt(x.visits),['love','wealth','reunion','career'].includes(x.topic)?fmt(x.previews):'—',fmt(x.openError),fmt(x.read)]),'기록이 없어요.'):'행동 집계를 불러오지 못했어요.'}</details>
    <details><summary>상담사별 카드 선택과 신년운세 진입</summary>${funnelOK&&r.cards.length?bars(r.cards):'표시할 기록이 없어요.'}</details></section>
    <section class="aa-panel"><h3>상담과 구매로 이어지는 주요 행동</h3><p>각 항목은 기간 내 독립적인 이벤트 건수입니다. 같은 이용자의 순서나 이동을 추적한 전환율이 아니며, 항목 간 차이를 이탈률로 해석하지 않습니다.</p>${funnelOK?bars(r.events):'<p class="aa-empty">행동 기록을 불러오지 못했습니다.</p>'}</section>
    <section class="aa-panel"><h3>무료 기본 리포트에서 연우로</h3><p>이 경로에서 발생한 단계별 기록입니다. 같은 브라우저의 결과 흐름당 각 단계는 한 번만 기록합니다. 가입은 신규 계정만, 첫 상담은 해당 흐름에서 실제 답변을 받은 첫 질문만 셉니다. 기기 간 이용자 추적이나 동일 기간 코호트 전환율은 아닙니다.</p>${!funnelOK?'<p class="aa-empty">행동 기록을 불러오지 못했습니다.</p>':r.reportInstrumented?bars(r.reportEvents):'<p class="aa-empty">선택 기간에 무료 리포트 전환 기록이 없습니다. 신규 집계 필드 수집은 관련 화면과 Firestore 규칙을 함께 적용한 뒤 시작됩니다.</p>'}</section>
    <section class="aa-panel"><h3>검색 가이드 성과</h3><p>가이드에서 상담으로 이어진 기록 · 결제 이벤트, 주문 원장과 집계 기준이 다를 수 있습니다.</p>${data.ok.seo?table(['가이드','상담 유입','가입','첫 답변','결제 이벤트'],r.seo.slice(0,20).map(x=>['/'+x.name+'/',fmt(x.visits),fmt(x.signups),fmt(x.answers),fmt(x.purchases)]),'선택한 기간에 검색 가이드 유입 기록이 없습니다.'):'<p class="aa-empty">검색 가이드 기록을 불러오지 못했습니다.</p>'}${data.seoCapped?'<p>검색 가이드 조회 한도(요청당 2,000건)에 도달해 일부 기록만 집계했어요.</p>':''}</section>
    <details class="aa-definitions"><summary>집계 기준과 데이터 범위</summary><p>기록이 없는 날짜는 조회가 성공하면 0으로 표시해요. 비교 기간은 ${priorStart} ~ ${priorEnd}예요. 날짜는 한국시간 자정을 기준으로 나눠요.</p><p>결제는 승인 기록을 기준으로 집계해요. 과거 주문에 승인 시각이 없으면 저장된 결제일이나 주문 생성일을 사용해요. 부분환불도 주문 금액 합계에서 제외하며 수수료는 반영되지 않아요.</p><p>주문은 생성일과 승인일 등 조회 기준별로 최대 1,000건을 읽고 중복을 제거해요. 검색 가이드는 요청당 최대 2,000건까지 집계해요. CSV에는 선택 기간의 일별 합계를 담아요.</p></details></details>`;
    expandedDuringLoad=[];
    bindJourney(r.journeys,expandedJourney);
    bindStageDays(r.productActivity,expandedDays);
    if(jumpToStages)goToStages();
    const paymentPanel=root.querySelector('#aaPaymentDetails');
    paymentPanel.dataset.period=start+'/'+end;
    bindPaymentDetails(r.transactions,previous?.dataset.period===paymentPanel.dataset.period?previous:null);
    root.querySelector('[data-aa-review-jump]')?.addEventListener('click',()=>{
      const filter=paymentPanel.querySelector('[data-aa-review]');
      if(!allowed()||!filter)return;
      paymentPanel.querySelector('[data-aa-product]').value='';
      filter.checked=true;
      filter.dispatchEvent(new Event('change',{bubbles:true}));
      scrollToPayment(paymentPanel);
    });
    if(jumpToPayment){
      jumpToPayment=false;
      scrollToPayment(paymentPanel);
    }
    root.querySelector('[data-aa-export]').disabled=!(visitsOK||paidOK);
  }
  function scrollToPayment(panel){
    const title=panel.querySelector('#aaPaymentTitle');
    title.focus({preventScroll:true});
    title.scrollIntoView({block:'start'});
  }
  window.addEventListener('taekilso:paymentSummaryChanged',()=>{
    if(!allowed())return;
    if(busy)reloadAfterRequest=true;else load();
  });
  document.querySelector('[data-aa-overview]').addEventListener('click',()=>{
    if (!allowed()) return;
    root.focus({preventScroll:true});
    root.scrollIntoView({block:'start'});
  });
  document.querySelector('[data-aa-payment-details]').addEventListener('click',()=>{
    if(!allowed())return;
    jumpToPayment=true;
    root.querySelector('[data-aa-days="1"]').click();
  });
  async function load(reuseOrders=false){
    if(!allowed()||busy)return;busy=true;const token=++request;const button=root.querySelector('[data-aa-refresh]');button.disabled=true;
    const range=period(),currentDay=today(),recentFirst=A.keys(currentDay,180)[0];
    status(range.start+' — '+range.end+' · 기록을 불러오는 중입니다…');
    const historical=range.priorStart<recentFirst;
    const first=range.priorStart,end=range.end;
    pendingWindow={first,end};
    const controller=new AbortController();
    activeRead=controller;
    const reads=window.TaekilStatReads.create(firebaseConfig.projectId,firebaseAuthUser,controller.signal);
    const daily=name=>reads.daily(name,first,end);
    // Recent periods share the same order ledger. Refresh and account changes always fetch it again.
    const cachedOrders=reuseOrders&&!historical&&baselineData?.ok.orders&&!baselineData.capped&&
      A.dateKey(baselineData.ordersAt)===currentDay&&Date.now()-baselineData.ordersAt<60000 ? baselineData : null;
    async function seoWindow(from,to,token){
      const response=await fetch('https://taekilso-api-jhqz3vlila-du.a.run.app/api/admin-report?start='+from+'&end='+to,{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:controller.signal});
      if(!response.ok)throw Object.assign(new Error('REPORT_UNAVAILABLE'),{code:response.status===401||response.status===403?'permission-denied':'unavailable'});
      const body=await response.json();if(!Array.isArray(body.rows)||body.rows.length>2000)throw new Error('INVALID_REPORT');
      return {docs:body.rows.map(row=>({id:row.date+'__'+row.slug,data:()=>row})),capped:!!body.capped};
    };
    async function seoReport(){
      const token=await firebaseAuthUser.getIdToken();
      if(range.length<=90)return seoWindow(first,end,token);
      const parts=await Promise.all([seoWindow(first,range.priorEnd,token),seoWindow(range.start,end,token)]);
      return {docs:parts.flatMap(part=>part.docs),capped:parts.some(part=>part.capped)};
    }
    const jobs=[['visits','방문',()=>daily('dailyVisits')],['funnel','행동',()=>daily('dailyFunnel')],['traffic','유입',()=>daily('dailyTrafficSources')],['campaignVisits','광고 캠페인',()=>daily('dailyCampaignVisits')],['seo','검색 가이드',seoReport]];
    if(!cachedOrders)jobs.push(['orders','주문',()=>historical?reads.periodOrders(first,end):reads.orders(recentFirst)]);
    try{
      let completed=0;
      const results=await Promise.allSettled(jobs.map(([, ,run])=>new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Object.assign(new Error('REPORT_TIMEOUT'),{code:'unavailable'})),25000);
        Promise.resolve().then(run).then(resolve,reject).finally(()=>clearTimeout(timer));
      }).finally(()=>{
        completed++;
        if(token===request&&allowed()&&completed<jobs.length)status(period().start+' — '+period().end+' · 통계를 확인하고 있어요. '+completed+' / '+jobs.length);
      })));
      if(token!==request||!allowed())return;
      const next={first,end,ok:{},errors:[],orders:[],visits:[],funnel:[],traffic:[],campaignVisits:[],seo:[]};
      results.forEach((result,i)=>{const [key,label]=jobs[i];next.ok[key]=result.status==='fulfilled';if(result.status==='rejected'){const reason={'permission-denied':'조회 권한 확인 필요','failed-precondition':'조회 인덱스 확인 필요','unavailable':'연결 상태 확인 필요'}[result.reason?.code]||'조회 오류';next.errors.push(label+' · '+reason);return;}const snap=result.value;next[key]=snap.docs.map(doc=>({...doc.data(),id:doc.id}));if(key==='seo')next.seoCapped=!!snap.capped;if(key==='orders')next.capped=!!snap.capped;});
      if(cachedOrders){next.orders=cachedOrders.orders;next.ok.orders=true;}
      else next.orders=next.orders.filter(window.TaekilPaymentBaseline.isProductionOrder);
      next.ordersAt=cachedOrders?cachedOrders.ordersAt:Date.now();next.asOf=next.ordersAt;if(!historical)baselineData=next;data=next;asOf=next.asOf;render();
    }catch(e){if(token===request&&allowed())status('통계를 불러오지 못했습니다. 새로고침으로 다시 시도해 주세요.');}
    finally{
      controller.abort();
      if(token===request){
        activeRead=null;pendingWindow=null;busy=false;button.disabled=false;
        if(reloadAfterRequest){reloadAfterRequest=false;load();}
      }
    }
  }
  const dateForm=root.querySelector('#aaDateRange');
  const customButton=root.querySelector('[data-aa-custom]');
  function setDateForm(open){
    dateForm.hidden=!open;
    customButton.setAttribute('aria-expanded',String(open));
    dateForm.querySelector('[role=alert]').textContent='';
    if(open){
      const {start,end}=period();
      dateForm.elements.start.value=start;
      dateForm.elements.end.value=end;
      dateForm.elements.start.max=dateForm.elements.end.max=today();
      dateForm.elements.start.focus({preventScroll:true});
    }
  }
  function syncPeriodControls(){
    setDateForm(false);
    root.querySelector('[data-aa-yesterday]').setAttribute('aria-pressed',String(yesterday&&!customPeriod));
    customButton.setAttribute('aria-pressed',String(!!customPeriod));
    root.querySelectorAll('[data-aa-days]').forEach(b=>b.setAttribute('aria-pressed',String(!customPeriod&&!yesterday&&Number(b.dataset.aaDays)===days)));
  }
  function resetPeriod(){
    expandedDuringLoad=[];
    selectedJourney='all';
    days=1;yesterday=false;customPeriod=null;syncPeriodControls();
  }
  function applyPeriod(){
    syncPeriodControls();
    const range=period();
    if(busy&&!covers(pendingWindow,range)){
      activeRead?.abort();++request;activeRead=null;pendingWindow=null;busy=false;reloadAfterRequest=false;
      root.querySelector('[data-aa-refresh]').disabled=false;
    }
    const cached=[data,baselineData].find(candidate=>covers(candidate,range));
    if(cached){data=cached;asOf=cached.asOf;render();return;}
    data=null;
    expandedDuringLoad=['[data-aa-annual]','[data-aa-journey]','[data-moon-days]','.aa-stage-days','.aa-breakdown'].filter(isExpanded);
    root.querySelector('#aaReport').replaceChildren();
    root.querySelector('[data-aa-export]').disabled=true;
    load(true);
  }
  dateForm.addEventListener('submit',event=>{
    event.preventDefault();
    if(!allowed())return;
    const selected=A.reportPeriod(dateForm.elements.start.value,dateForm.elements.end.value,today());
    if(selected.error){dateForm.querySelector('[role=alert]').textContent=selected.error;return;}
    yesterday=false;customPeriod=selected;applyPeriod();customButton.focus({preventScroll:true});
  });
  root.addEventListener('click',event=>{
    const btn=event.target.closest('button');if(!btn||!allowed())return;
    if(btn.hasAttribute('data-aa-refresh'))load();
    if(btn===customButton)setDateForm(dateForm.hidden);
    if(btn.hasAttribute('data-aa-yesterday')){days=1;yesterday=true;customPeriod=null;applyPeriod();}
    if(btn.dataset.aaDays){yesterday=false;days=Number(btn.dataset.aaDays);customPeriod=null;applyPeriod();}
    if(btn.dataset.aaMetric){metric=btn.dataset.aaMetric;render();}
    if(btn.hasAttribute('data-aa-export')&&data){
      if(!covers(data,period())){applyPeriod();return;}
      const {start,end}=period(),r=A.aggregate(data,start,end),safe=v=>`"${String(v).replace(/"/g,'""')}"`;
      const csv='\uFEFF'+[['날짜(KST)','방문 기록','완료 주문(테스트 제외)','주문 저장 금액(실제 매출 대조 필요)'],...r.series.map(x=>[x.date,data.ok.visits?x.visits:'조회 실패',data.ok.orders?x.orders:'조회 실패',data.ok.orders?x.revenue:'조회 실패'])].map(row=>row.map(safe).join(',')).join('\r\n');
      const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=`taekilso-analytics-${start}-${end}${data.capped?'-partial':''}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }
  });
  const entryMessage=document.getElementById('adminEntryMessage');
  const retryEntry=document.getElementById('adminEntryRetry');
  let entryTimer=null;
  function updateEntry(visible){
    clearTimeout(entryTimer);
    if(!visible||allowed())return;
    const restoring=typeof firebaseAuthReady==='undefined'||!firebaseAuthReady;
    const pending=!restoring&&hasAdminIdentity();
    entryMessage.textContent=restoring?'관리자 로그인 상태를 확인하고 있어요.':pending?'로그인 상태예요. 회원 정보를 열기 위해 계정을 확인하고 있어요.':'관리자 계정으로 로그인해야 볼 수 있어요.';
    retryEntry.hidden=!restoring&&!pending;
    if(restoring)entryTimer=setTimeout(()=>{
      entryMessage.textContent='로그인 연결이 늦어지고 있어요. 다시 연결해 주세요.';
    },8000);
  }
  async function reconnect(){
    if(!hasAdminIdentity()||isAdmin()||retryEntry.disabled)return;
    retryEntry.disabled=true;
    try { await checkMemberAccess(firebaseAuthUser); updateAuthNav(); }
    finally { retryEntry.disabled=false; sync(); }
  }
  retryEntry.addEventListener('click',()=>hasAdminIdentity()?reconnect():location.reload());
  function sync(){
    const adminVisible=document.getElementById('view-admin').classList.contains('visible');
    document.body.classList.toggle('admin-exclusive-mode',adminVisible);
    document.documentElement.classList.toggle('admin-exclusive-mode',adminVisible);
    if(typeof window.syncAdminExclusiveMode==='function')window.syncAdminExclusiveMode();
    const visible=!!allowed(),content=document.getElementById('adminContent');
    if(!visible){returnButton.hidden=true;lastShortcut=null;jumpToStages=false;jumpToPayment=false;}
    // A direct #admin load can finish routing before the saved login is restored.
    // Re-render the existing admin view after its navigation reflects the settled login.
    if(visible&&(content.style.display==='none'||!window.accountStore.current(window.__adminViewToken))&&typeof renderAdmin==='function')renderAdmin();
    if(adminVisible&&content.style.display!=='none'&&typeof isAdmin==='function'&&!isAdmin()&&typeof renderAdmin==='function')renderAdmin();
    updateEntry(adminVisible);
    root.hidden=!visible;if(visible&&!active){active=true;resetPeriod();load();}if(!visible&&active){activeRead?.abort();activeRead=null;active=false;busy=false;reloadAfterRequest=false;++request;pendingWindow=null;baselineData=null;data=null;root.querySelector('#aaReport').replaceChildren();root.querySelector('[data-aa-export]').disabled=true;}
  }
  new MutationObserver(sync).observe(document.getElementById('view-admin'),{attributes:true,attributeFilter:['class','style']});
  new MutationObserver(sync).observe(document.getElementById('adminContent'),{attributes:true,attributeFilter:['style']});
  const nav=document.getElementById('authNavBtn');if(nav)new MutationObserver(sync).observe(nav,{childList:true,subtree:true});
  let analyticsOwner=window.accountStore?.owner();
  window.addEventListener('taekilso:authChanged',event=>{if(analyticsOwner!==event.detail?.owner){analyticsOwner=event.detail?.owner;activeRead?.abort();activeRead=null;active=false;busy=false;reloadAfterRequest=false;++request;pendingWindow=null;baselineData=null;data=null;root.querySelector('#aaReport').replaceChildren();}sync();});
  function resume(){
    const alreadyActive=active;
    sync();
    if(document.getElementById('view-admin').classList.contains('visible'))reconnect();
    if(alreadyActive&&allowed()&&(!covers(data,period())||data?.errors.length||Date.now()-asOf>300000))load();
  }
  window.addEventListener('pageshow',resume);
  window.addEventListener('online',resume);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)resume();});
  sync();
})();
