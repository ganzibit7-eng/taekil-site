(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.TaekilAnalytics=factory();})(typeof window!=='undefined'?window:this,function(){
  'use strict';
  const products={taekilso_premium_30days:'프리미엄 30일',taekilso_newyear_2027_report:'2027 신년운세',ai_question_pack_5:'질문권 5개',ai_question_pack_10:'질문권 10개'};
  const reportProducts = {
    love:['taekilso_seohwa_story_report','서화 · 연애'],
    wealth:['taekilso_dogyeom_story_report','도겸 · 재물'],
    reunion:['taekilso_ijun_story_report','이준 · 재회'],
    career:['taekilso_mujin_story_report','무진 · 직업'],
    newyear:['taekilso_newyear_2027_report','연우 · 신년'],
    eunwol:['taekilso_eunwol_report','은월 · 귀인운'],
    date:['taekilso_date_report','정밀 택일'],
    relationship:['taekilso_relationship_report','두 사람 관계']
  };
  const additionalTrackingStart='2026-12-31'; // KST, partial first day. Order history is independent.
  const additionalAnnualFields=['annualTrialEnd','annualPayReturn','annualOrderError','annualConsentExit','annualOfferResume','annualExcerpt'];
  const adSteps=['Landing','Start','Preview','Login','Signup','Trial'];
  const moonSteps=[...adSteps,'Buy','Checkout','PaidView'];
  const journeyTopics={seohwa:'love',dogyeom:'wealth',mujin:'career',ijun:'reunion',eunwol:'eunwol',
    relationship:'relationship',date:'date',moving:'date',opening:'date'};
  const journeyNames={relationship:'두 사람 궁합',date:'정밀 택일',moving:'담원 · 이사 날짜 비교',opening:'기윤 · 개업 준비'};
  const journeyFields=['end','price','pages','excerpt','resume','login','error','next'];
  const dateFields=['visit','preview','buy','read','checkout','openError'];
  for (const [id,name] of Object.values(reportProducts)) products[id] ??= name;
  const number=v=>Number.isFinite(Number(v))&&Number(v)>0?Number(v):0;
  function settledPaid(o){
    if(!o||o.status!=='paid'||number(o.refundedAmount)||o.cancelledAtMs||o.entitlementRevokedAtMs)return false;
    if(o.pay_state!=null&&Number(o.pay_state)!==4)return false;
    if(o.lastPayState!=null&&![0,1,4,10].includes(Number(o.lastPayState)))return false;
    return true;
  }
  const dateKey=ms=>new Date(ms+9*3600000).toISOString().slice(0,10);
  function millis(v){if(v&&typeof v.toMillis==='function')return v.toMillis();if(v&&v.seconds)return v.seconds*1000;if(typeof v==='number')return v;if(typeof v==='string'){const n=Date.parse(v);return Number.isFinite(n)?n:0;}return 0;}
  function orderTime(o){
    const approved=millis(o.paidAtMs)||millis(o.paidAt);
    if(approved)return approved;
    const raw=String(o.pay_date||'').replace(/\D/g,'');
    if(raw.length===14){const y=+raw.slice(0,4),m=+raw.slice(4,6),d=+raw.slice(6,8),h=+raw.slice(8,10),mi=+raw.slice(10,12),se=+raw.slice(12,14);if(y>=2020&&m>=1&&m<=12&&d>=1&&d<=31&&h<24&&mi<60&&se<60){const value=Date.UTC(y,m-1,d,h-9,mi,se);if(new Date(value+9*3600000).toISOString().slice(0,10)===`${raw.slice(0,4)}-${raw.slice(4,6)}-${raw.slice(6,8)}`)return value;}}
    return millis(o.createdAtMs)||millis(o.createdAt);
  }
  function keys(end,days){const t=Date.parse(end+'T00:00:00+09:00');return Array.from({length:days},(_,i)=>dateKey(t-(days-1-i)*86400000));}
  function reportPeriod(start,end,today){
    const valid=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
    if(!valid(start)||!valid(end))return {error:'시작일과 종료일을 모두 입력해 주세요.'};
    if(start>end)return {error:'종료일은 시작일과 같거나 더 늦어야 해요.'};
    if(end>today)return {error:'오늘까지의 날짜를 선택해 주세요.'};
    const length=(Date.parse(end)-Date.parse(start))/86400000+1;
    if(length>180)return {error:'한 번에 최대 180일까지 조회할 수 있어요.'};
    const priorEnd=keys(start,2)[0];
    return {start,end,length,priorEnd,priorStart:keys(priorEnd,length)[0]};
  }
  function mergeOrderSnapshots(snapshots,limit){
    const documents=new Map();
    for(const {docs} of snapshots){
      for(const doc of docs.slice(0,limit))documents.set(doc.id,doc);
    }
    return {docs:[...documents.values()],capped:snapshots.some(({docs})=>docs.length>limit)};
  }
  function trafficBreakdown(rows){
    const categories=[
      ['검색','search',[['Google','google'],['네이버','naver'],['기타 검색','otherSearch']]],
      ['SNS','sns',[['Threads','threads'],['Instagram','instagram'],['Facebook','facebook'],['카카오','kakao'],['기타 SNS','otherSns']]],
      ['직접 방문','direct',[]],
      ['기타','other',[]]
    ];
    const totalOf=key=>rows.reduce((total,row)=>total+number(row[key]),0);
    const groups=categories.map(([name,key])=>({name,value:totalOf(key)}));
    const channels=categories.flatMap(([name,key,sources])=>{
      const count=totalOf(key);
      if(!sources.length)return [{name,value:count}];
      const named=sources.map(([label,field])=>({name:label,value:totalOf(field)}));
      const remaining=count-named.reduce((total,source)=>total+source.value,0);
      return remaining>0?[...named,{name:name+' · 세부 정보 없음',value:remaining}]:named;
    }).filter(row=>row.value>0);
    return {groups,channels,total:totalOf('total')||groups.reduce((total,row)=>total+row.value,0)};
  }
  function annualActivity(rows,start,end,report){
    const day=row=>row.date||row.id;
    const current=rows.filter(row=>day(row)>=start&&day(row)<=end);
    function count(field){
      const added=additionalAnnualFields.includes(field);
      // Older counters were introduced at different times. Only show a historical
      // zero when the field was observed by that date or is known to be deployed.
      if(end<additionalTrackingStart&&(added||!current.some(row=>Object.hasOwn(row,field))))return null;
      return current.reduce((total,row)=>total+(added&&day(row)<additionalTrackingStart?0:number(row[field])),0);
    }
    const fields=['annualDaily','annualResume','annualTrialRead','annualCompare','annualPages','annualPrice','annualCompanion',...additionalAnnualFields];
    const events=Object.fromEntries(fields.map(field=>[field,count(field)]));
    const instagram=Object.fromEntries(adSteps.map(step=>[step,count('igAnnual'+step)]));
    const moon=Object.fromEntries(moonSteps.map(step=>[step,count('moon'+step)]));
    const moonDaily=current.filter(row=>moonSteps.some(step=>number(row['moon'+step])>0))
      .sort((a,b)=>day(b).localeCompare(day(a)))
      .map(row=>({date:day(row),...Object.fromEntries(moonSteps.map(step=>{
        const field='moon'+step;
        return [step,day(row)<additionalTrackingStart&&!Object.hasOwn(row,field)?null:number(row[field])];
      }))}));
    const {seen,clicks,handoffs,approved}=report.totals;
    return {events:{...events,visitReport_newyear:count('visitReport_newyear'),preview_newyear:seen,
      buy_newyear:clicks,checkout_newyear:handoffs,openError_newyear:count('openError_newyear'),read_newyear:count('read_newyear')},
      approved,instagram,moon,moonDaily};
  }
  function reportJourneys(rows,start,end,products){
    const current=rows.filter(row=>(row.date||row.id)>=start&&(row.date||row.id)<=end);
    const recent=current.filter(row=>(row.date||row.id)>=additionalTrackingStart);
    const count=(id,stage)=>end<additionalTrackingStart?null:
      recent.reduce((sum,row)=>sum+number(row['journey_'+stage+'_'+id]),0);
    const sum=values=>values.every(n=>n==null)?null:values.reduce((total,n)=>total+(n||0),0);
    const ledger=products.filter(row=>row.topic!=='newyear');
    const byTopic=Object.fromEntries(ledger.map(row=>[row.topic,row]));
    function existing(row){
      const {seen,clicks,handoffs}=row.totals;
      return {preview:seen,buy:clicks,checkout:handoffs,openError:clicks==null?null:row.openError,read:clicks==null?null:row.read};
    }
    const reports=Object.entries(journeyTopics).map(([id,topic])=>{
      const product=byTopic[topic],shared=topic==='date';
      const events=Object.fromEntries(journeyFields.map(stage=>[stage,count(id,stage)]));
      if(shared){
        for(const stage of dateFields)events[stage]=count(id,stage);
      }else{
        Object.assign(events,existing(product));
        events.visit=end<additionalTrackingStart&&!current.some(row=>Object.hasOwn(row,'visitReport_'+topic))?null:product.visits;
        if(id!=='relationship'){
          events.consent=count(id,'consent');
          if(id!=='eunwol')events.request=events.buy==null?null:product.previews;
        }
      }
      return {id,name:journeyNames[id]||product.name,shared,events,approved:shared?null:product.totals.approved};
    });
    // A single date product backs all three experiences. Older checkouts may only
    // have the shared counter. Never add the split counters to the shared one.
    const base=ledger.map(existing);
    const events=Object.fromEntries(Object.keys(base[0]).map(key=>[key,sum(base.map(row=>row[key]))]));
    for(const stage of [...journeyFields,'visit','request']){
      events[stage]=sum(reports.map(row=>row.events[stage]));
    }
    events.consent=sum(reports.filter(row=>row.id!=='eunwol').map(row=>row.events.consent));
    events.eunwolConsent=reports.find(row=>row.id==='eunwol').events.consent;
    const summary={id:'all',name:'9종 합계',events,approved:sum(ledger.map(row=>row.totals.approved))};
    return {summary,reports,dateApproved:byTopic.date.totals.approved};
  }
  function aggregate(data,start,end){
    const inRange=k=>k>=start&&k<=end;
    const sum=(rows,key)=>rows.filter(r=>inRange(r.date||r.id)).reduce((n,r)=>n+number(r[key]),0);
    const paid=data.orders.filter(o=>settledPaid(o)&&orderTime(o)&&inRange(dateKey(orderTime(o))));
    const campaignMap=new Map();
    for (const row of data.campaignVisits || []) {
      if (!inRange(row.date)) continue;
      campaignMap.set(row.campaign,(campaignMap.get(row.campaign) || 0) + number(row.count));
    }
    const campaigns = Array.from(campaignMap, ([campaign,count]) => ({campaign,count}))
      .sort((a,b) => b.count - a.count || a.campaign.localeCompare(b.campaign,'ko'));
    const revenue=paid.reduce((n,o)=>n+number(o.amount),0);
    const productRows=Object.keys(products).map(id=>({id,name:products[id],count:paid.filter(o=>o.product===id).length,revenue:paid.filter(o=>o.product===id).reduce((n,o)=>n+number(o.amount),0)}));
    const unknown=paid.filter(o=>!products[o.product]);if(unknown.length)productRows.push({id:'other',name:'기타 상품',count:unknown.length,revenue:unknown.reduce((n,o)=>n+number(o.amount),0)});
    const {groups:traffic,channels:trafficChannels,total:trafficTotal}=trafficBreakdown(data.traffic.filter(row=>inRange(row.date||row.id)));
    const transactions=paid.map(o=>({product:products[o.product]||'기타 상품',amount:number(o.amount),time:orderTime(o),
      status:o.entitlementReviewRequired===true?'승인 · 지급 확인 필요':'승인 완료'})).sort((a,b)=>b.time-a.time);
    const events=['fortuneResults','aiCtaClicks','signups','firstAiAnswers','freeLimitExhausted','purchases'].map((key,i)=>({name:['오늘 운세 결과','연우 CTA 클릭','신규 가입 이벤트','첫 AI 답변','무료 3회 소진','결제 완료 이벤트'][i],value:sum(data.funnel,key)}));
    const reportFields=['freeReportViews','freeReportCompleted','reportCtaClicks','reportQuestionClicks','reportSignupStarts','reportSignups','reportFirstQuestions'];
    const reportEvents=reportFields.map((key,i)=>({name:['무료 기본 결과 확인','결과 하단 도달','연우 CTA 선택','추천 질문 선택','리포트에서 로그인 시작','리포트 유입 신규 가입','이어진 첫 상담 성공'][i],value:sum(data.funnel,key)}));
    const reportInstrumented=data.funnel.some(r=>inRange(r.date||r.id)&&reportFields.some(k=>Object.prototype.hasOwnProperty.call(r,k)));
    const dailyActivities=keys(end,Math.round((Date.parse(end)-Date.parse(start))/86400000)+1).reverse().map(date=>{
      const rows=data.funnel.filter(r=>(r.date||r.id)===date);
      return {date, reads:date<'2026-11-19'?null:sum(rows,'exampleReads'), starts:date<'2026-11-19'?null:sum(rows,'consultationOpens'), signups:sum(rows,'signups')};
    });
    const seoMap=new Map();data.seo.filter(r=>inRange(r.date)).forEach(r=>{const id=String(r.slug||'미분류');const row=seoMap.get(id)||{name:id,visits:0,signups:0,answers:0,purchases:0};row.visits+=number(r.visits);row.signups+=number(r.signups);row.answers+=number(r.firstAiAnswers);row.purchases+=number(r.purchases);seoMap.set(id,row);});
    const days=Math.round((Date.parse(end)-Date.parse(start))/86400000)+1;
    const series=keys(end,days).map(date=>({date,visits:sum(data.visits.filter(r=>(r.date||r.id)===date),'count'),revenue:paid.filter(o=>dateKey(orderTime(o))===date).reduce((n,o)=>n+number(o.amount),0),orders:paid.filter(o=>dateKey(orderTime(o))===date).length}));
    const funnelByDay=new Map(data.funnel.map(row=>[row.date||row.id,row]));
    const productActivity=Object.entries(reportProducts).map(([topic,[id,name]])=>{
      const trackingStart=topic==='eunwol'?additionalTrackingStart:'2026-11-22';
      const actions=topic==='eunwol'?data.funnel.filter(row=>(row.date||row.id)>=trackingStart):data.funnel;
      const count=field=>topic==='eunwol'&&(field==='card'||end<trackingStart)?null:sum(actions,field+'_'+topic);
      const character=['love','wealth','reunion','career'].includes(topic);
      const previewStart=character?'2026-11-29':trackingStart;
      const previewField=(character?'firstPage_':'preview_')+topic;
      const outcomes={pending:0,cancelled:0,refunded:0};
      for(const order of data.orders){
        const created=millis(order.createdAtMs)||millis(order.createdAt);
        if(!created||!inRange(dateKey(created))||order.product!==id||order.isTest===true)continue;
        if(number(order.refundedAmount)||['refunded','partially_refunded'].includes(order.status))outcomes.refunded++;
        else if(order.status==='cancelled'||order.cancelledAtMs)outcomes.cancelled++;
        else if(order.status==='pending')outcomes.pending++;
      }
      const approvals=new Map();
      for(const order of paid){
        if(order.product!==id || order.isTest===true || !number(order.amount))continue;
        const day=dateKey(orderTime(order));
        approvals.set(day,(approvals.get(day)||0)+1);
      }
      const stages=series.map(({date})=>{
        const row=funnelByDay.get(date)||{};
        return {date,seen:date<previewStart?null:number(row[previewField]),
          clicks:date<trackingStart?null:number(row['buy_'+topic]),
          handoffs:date<trackingStart?null:number(row['checkout_'+topic]),approved:approvals.get(date)||0};
      });
      const total=key=>stages.every(day=>day[key]===null)?null:stages.reduce((n,day)=>n+(day[key]||0),0);
      const totals={seen:total('seen'),clicks:total('clicks'),handoffs:total('handoffs'),approved:total('approved')};
      return {name,topic,stages,totals,outcomes,cards:count('card'),visits:count('visitReport'),previews:count('preview'),buy:count('buy'),checkout:count('checkout'),openError:count('openError'),read:count('read'),orders:paid.filter(o=>o.product===id).length};
    });
    const cards=Object.entries({"love": "서화의 연애·관계 리포트", "wealth": "도겸의 재물운 리포트", "career": "무진의 직업·이직 리포트", "wedding": "소담의 결혼·택일 상담", "first-date": "하린의 새로운 만남 상담", "reunion": "이준의 재회운 리포트", "marriage": "연서의 결혼을 앞두고 상담", "career-start": "해온의 취업·진로 상담", "side-job": "태율의 창업·부업 상담", "saving": "다온의 소비·저축 상담", "career-growth": "시현의 승진·역할 변화 상담", "study-routine": "여울의 공부 습관 상담", "exam-planning": "서진의 시험·자격증 상담", "major-choice": "윤슬의 전공·진학 상담", "new-learning": "지안의 새 기술 배우기 상담", "first-home": "모은의 독립·첫 살림 상담", "family-boundaries": "이솔의 가족과 거리 상담", "work-rest": "유현의 일과 쉼 상담", "friendships": "소율의 친구·모임 상담", "move-planning": "담원의 이사 준비 상담", "opening-plan": "기윤의 개업 계획 상담", "contract-prep": "정온의 계약 전 점검 상담", "yeonwoo": "연우의 AI 사주 상담", "newyear": "2027 신년 리포트"}).map(([key,name])=>({name,value:sum(data.funnel,'card_'+key)})).filter(x=>x.value);
    const basic={start:sum(data.funnel,'homeBasicStart'),result:sum(data.funnel,'basicResult'),login:sum(data.funnel,'loginStart')};
    const annual=annualActivity(data.funnel,start,end,productActivity.find(row=>row.topic==='newyear'));
    const journeys=reportJourneys(data.funnel,start,end,productActivity);
    return {basic,cards,productActivity,annual,journeys,visits:sum(data.visits,'count'),signups:sum(data.funnel,'signups'),paid:paid.length,revenue,aov:paid.length?Math.round(revenue/paid.length):null,products:productRows,transactions,campaigns,traffic,trafficChannels,trafficTotal,events,reportEvents,reportInstrumented,dailyActivities,series,seo:[...seoMap.values()].sort((a,b)=>b.purchases-a.purchases||b.visits-a.visits)};
  }
  function change(current,previous){return previous>0?Math.round((current-previous)/previous*1000)/10:null;}
  function baseline(counters){const count=number(counters.purchases),revenue=number(counters.revenue);return count>=13&&revenue>=33200?{count:count-13,revenue:revenue-33200}:null;}
  return {products,number,settledPaid,dateKey,millis,orderTime,keys,reportPeriod,aggregate,change,baseline,mergeOrderSnapshots,trafficBreakdown,additionalAnnualFields};
});
