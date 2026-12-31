const assert=require('node:assert/strict');
const A=require('./admin-analytics-core.js');
const ms=s=>Date.parse(s);
assert.equal(A.dateKey(ms('2026-11-09T15:00:00Z')),'2026-11-10');
assert.equal(A.dateKey(ms('2026-11-09T14:59:59Z')),'2026-11-09');
assert.deepEqual(A.keys('2026-11-01',3),['2026-10-30','2026-10-31','2026-11-01']);
assert.deepEqual(A.reportPeriod('2024-02-28','2024-03-01','2024-03-01'),{
 start:'2024-02-28',end:'2024-03-01',length:3,priorStart:'2024-02-25',priorEnd:'2024-02-27'
});
const seoulDay=A.dateKey(ms('2026-12-31T15:00:00Z'));
assert.deepEqual(A.reportPeriod(seoulDay,seoulDay,seoulDay),{
 start:'2027-01-01',end:'2027-01-01',length:1,priorStart:'2026-12-31',priorEnd:'2026-12-31'
});
assert.equal(A.reportPeriod('2024-01-01','2024-06-28','2024-12-31').length,180);
for(const [start,end] of [['','2024-03-04'],['2024-03-04',''],['2024-02-30','2024-03-01'],
 ['2024-03-02','2024-03-01'],['2024-03-04','2025-01-01'],['2024-01-01','2024-06-29']]){
 assert.ok(A.reportPeriod(start,end,'2024-12-31').error,JSON.stringify([start,end]));
}
assert.equal(A.orderTime({pay_date:'20261110000100',createdAt:ms('2026-11-09T00:00:00Z')}),ms('2026-11-09T15:01:00Z'));
const data={orders:[
 {status:'paid',product:'ai_question_pack_5',amount:1900,createdAt:{toMillis:()=>ms('2026-11-09T15:00:00Z')}},
 {status:'pending',product:'taekilso_premium_30days',amount:8900,createdAt:ms('2026-11-10T00:00:00Z')},
 {status:'paid',product:'taekilso_premium_30days',amount:8900,pay_date:'20261109235959'},
 {status:'paid',product:'other',amount:100,createdAt:ms('2026-11-10T00:00:00Z')},
 {status:'refunded',amount:8900,createdAt:ms('2026-11-10T00:00:00Z')},
 {status:'paid',amount:1900}
],visits:[{id:'2026-11-09',count:50},{id:'2026-11-10',count:10}],funnel:[{id:'2026-11-10',signups:2,firstAiAnswers:4}],traffic:[{id:'2026-11-10',search:6,direct:4}],seo:[{date:'2026-11-10',slug:'wealth',visits:3,purchases:1}]};
const r=A.aggregate(data,'2026-11-10','2026-11-10');
assert.equal(r.revenue,2000);assert.equal(r.paid,2);assert.equal(r.aov,1000);assert.equal(r.visits,10);assert.equal(r.signups,2);assert.equal(r.series.length,1);assert.equal(r.series[0].revenue,2000);assert.equal(r.products.find(x=>x.id==='other').count,1);assert.equal(r.seo[0].purchases,1);assert.equal(r.events.find(x=>x.name==='첫 AI 답변').value,4);
const empty=A.aggregate({...data,orders:[]},'2026-11-08','2026-11-08');assert.equal(empty.aov,null);assert.equal(empty.visits,0);assert.equal(empty.series.length,1);
assert.equal(A.change(10,0),null);assert.equal(A.change(15,10),50);assert.equal(A.change(0,10),-100);
assert.deepEqual(A.baseline({purchases:13,revenue:33200}),{count:0,revenue:0});assert.deepEqual(A.baseline({purchases:14,revenue:35100}),{count:1,revenue:1900});assert.equal(A.baseline({purchases:12,revenue:33200}),null);
assert.equal(A.number(-1),0);assert.equal(A.number('oops'),0);
console.log('PASS: KST boundaries, date ranges, actual payment dates, paid-only totals, product reconciliation, unknown products, empty periods, average order amount, independent events, period comparisons and test-payment baseline.');

assert.equal(r.reportInstrumented,false);
const reportData=A.aggregate({...data,funnel:[{id:'2026-11-10',freeReportViews:12,freeReportCompleted:8,reportCtaClicks:5,reportQuestionClicks:3,reportSignupStarts:3,reportSignups:2,reportFirstQuestions:1}]},'2026-11-10','2026-11-10');
assert.equal(reportData.reportInstrumented,true);assert.deepEqual(reportData.reportEvents.map(x=>x.value),[12,8,5,3,3,2,1]);assert.equal(reportData.revenue,r.revenue);
console.log('PASS: dedicated report steps preserve existing payment totals and distinguish absent instrumentation.');
const days=A.aggregate({...data,funnel:[
 {date:'2026-11-18',previewViews:8,previewStarts:3,previewSignups:2,signups:9},
 {date:'2026-11-19',consultationOpens:5,signups:2}
]},'2026-11-18','2026-11-19').dailyActivities;
assert.deepEqual(days,[{date:'2026-11-19',reads:0,starts:5,signups:2},{date:'2026-11-18',reads:null,starts:null,signups:9}]);
for(const state of [8,32,9,64,70,71]){
 assert.equal(A.settledPaid({status:'paid',pay_state:state}),false);
 assert.equal(A.settledPaid({status:'paid',pay_state:4,lastPayState:state}),false);
}
for(const patch of [{status:'cancelled'},{status:'refunded'},{status:'partially_refunded'},{refundedAmount:100},{cancelledAtMs:1},{entitlementRevokedAtMs:1}])assert.equal(A.settledPaid({status:'paid',pay_state:4,...patch}),false);
assert.equal(A.settledPaid({status:'paid',pay_state:4,lastPayState:4}),true);
const attributed=A.aggregate({...data,orders:[{status:'paid',pay_state:4,amount:1900,createdAt:ms('2026-11-10T00:00:00Z'),attribution:{source:'naver',medium:'cpc',campaign:'winter'}},{status:'partially_refunded',pay_state:4,amount:8900,refundedAmount:100,createdAt:ms('2026-11-10T00:00:00Z'),attribution:{source:'naver',medium:'cpc',campaign:'winter'}}]},'2026-11-10','2026-11-10');
assert.deepEqual(attributed.campaigns,[]);assert.equal(attributed.revenue,1900);
const campaignRows=[{date:'2026-11-09',campaign:'winter',count:100},{date:'2026-11-10',campaign:'winter',count:4},{date:'2026-11-11',campaign:'winter',count:3},{date:'2026-11-10',campaign:'other',count:2}];
assert.deepEqual(A.aggregate({...data,campaignVisits:campaignRows},'2026-11-10','2026-11-11').campaigns,[{campaign:'winter',count:7},{campaign:'other',count:2}]);

const created=ms('2026-11-01T12:00:00Z'),approved=ms('2026-11-18T01:00:00Z');
assert.equal(A.orderTime({paidAtMs:approved,createdAt:created}),approved);
assert.equal(A.orderTime({paidAt:{toMillis:()=>approved},pay_date:'20261101120000'}),approved);
assert.equal(A.orderTime({pay_date:'20260231010000',createdAtMs:created}),created);
const delayed=A.aggregate({...data,orders:[{status:'paid',pay_state:4,amount:1900,product:'ai_question_pack_5',paidAtMs:approved,createdAt:created}]},'2026-11-18','2026-11-18');
assert.equal(delayed.paid,1);assert.equal(delayed.revenue,1900);assert.equal(delayed.series[0].orders,1);
console.log('PASS: server-approved payment time, delayed approvals and invalid calendar dates use the correct reporting day.');

const example=A.aggregate({...data,funnel:[{date:'2026-11-10',card_wealth:5,preview_wealth:3,buy_wealth:2,read_wealth:4}],orders:[{status:'paid',product:'taekilso_dogyeom_story_report',amount:8900,paidAtMs:ms('2026-11-10T01:00:00Z')}]},'2026-11-10','2026-11-10');
const wealth=example.productActivity.find(row=>row.name.includes('도겸'));
assert.deepEqual([wealth.cards,wealth.previews,wealth.buy,wealth.orders,wealth.read],[5,3,2,1,4]);

const baseline=require('./admin-payment-baseline.js');
const today='2026-11-23';
const todayTime=ms('2026-11-23T11:35:49+09:00');
const order={status:'paid',pay_state:4,product:'taekilso_date_report',amount:3900,
  paidAtMs:todayTime,createdAtMs:todayTime-12000,uid:'private-account',attribution:{campaign:'private-link'}};
assert.equal(baseline.isProductionOrder(order),true);
assert.equal(baseline.isProductionOrder({...order,isTest:true}),false);
assert.equal(baseline.isProductionOrder({...order,createdAtMs:baseline.cutoff-1}),false);
assert.equal(baseline.isProductionOrder({createdAt:{toMillis:()=>todayTime}}),true);
const orderDoc={id:'paid',data:()=>order};
const oldDoc={id:'legacy',data:()=>({status:'paid',createdAt:{toMillis:()=>created}})};
const merged=A.mergeOrderSnapshots([{docs:[oldDoc]},{docs:[orderDoc]},{docs:[orderDoc]}],1000);
assert.deepEqual(merged,{docs:[oldDoc,orderDoc],capped:false});
assert.deepEqual(A.mergeOrderSnapshots([{docs:[orderDoc,oldDoc]}],1),{docs:[orderDoc],capped:true});
const withDetails=A.aggregate({...data,orders:[
  ...merged.docs.map(doc=>doc.data()),
  {...order,status:'refunded',refundedAmount:3900},
  {...order,status:'pending'}
],traffic:[
  {date:today,total:15,search:8,naver:8,direct:7},
  {date:'2026-11-22',total:3,google:3,search:3}
]},today,today);
assert.deepEqual([withDetails.paid,withDetails.revenue],[1,3900]);
assert.deepEqual(withDetails.transactions,[{product:'정밀 택일',amount:3900,time:todayTime,status:'승인 완료'}]);
assert.equal(withDetails.trafficTotal,15);
assert.deepEqual(withDetails.trafficChannels,[{name:'네이버',value:8},{name:'직접 방문',value:7}]);
assert.deepEqual(A.trafficBreakdown([{search:9,google:4,sns:3}]).channels,[
  {name:'Google',value:4},{name:'검색 · 세부 정보 없음',value:5},{name:'SNS · 세부 정보 없음',value:3}
]);
console.log('PASS: recent report orders with numeric timestamps are included once, and transaction and traffic breakdowns contain no account identifiers.');

const sampleDay='2026-12-04';
const sampleTime=ms(sampleDay+'T00:20:00+09:00');
const sampleOrder={product:'taekilso_seohwa_story_report',status:'paid',pay_state:4,amount:5900,paidAtMs:sampleTime};
const reportStages=A.aggregate({...data,funnel:[
  {id:sampleDay,preview_love:19,firstPage_love:15,buy_love:8,checkout_love:6,read_love:2,preview_newyear:7},
  {id:'2026-12-03',firstPage_love:30}
],orders:[sampleOrder,{...sampleOrder,isTest:true},{...sampleOrder,refundedAmount:5900},
  {...sampleOrder,amount:0},{...sampleOrder,status:'cancelled'},{...sampleOrder,paidAtMs:sampleTime-3600000}]},sampleDay,sampleDay).productActivity;
assert.equal(reportStages.length,8);
assert.deepEqual(reportStages.map(row=>row.topic).sort(),['career','date','eunwol','love','newyear','relationship','reunion','wealth']);
assert.deepEqual(reportStages.find(r=>r.topic==='love').totals,{seen:15,clicks:8,handoffs:6,approved:1});
assert.equal(reportStages.find(r=>r.topic==='newyear').totals.seen,7);
assert.deepEqual(reportStages.find(r=>r.topic==='love').stages,[{date:sampleDay,seen:15,clicks:8,handoffs:6,approved:1}]);
assert.equal(wealth.totals.seen,null);

const rollout='2026-12-31',before='2026-12-30',after='2027-01-01';
const midnight=ms(rollout+'T00:00:00+09:00');
const annualOrder={...sampleOrder,product:'taekilso_newyear_2027_report',amount:9900,paidAtMs:midnight};
const eunwolOrder={...sampleOrder,product:'taekilso_eunwol_report',paidAtMs:midnight-1};
const reportDataSource={...data,orders:[
  eunwolOrder,{...eunwolOrder,paidAtMs:midnight+1},annualOrder,
  {...annualOrder,isTest:true},{...annualOrder,amount:0},{...annualOrder,refundedAmount:1},
  {...annualOrder,cancelledAtMs:midnight+100},{...annualOrder,paidAtMs:midnight+86400000}
],funnel:[
  {id:before,annualTrialRead:21,annualTrialEnd:32,preview_eunwol:12,visitReport_eunwol:1,moonStart:1},
  {id:rollout,annualTrialRead:12,annualTrialEnd:7,annualPrice:14,annualPayReturn:3,annualOrderError:4,
    annualConsentExit:2,annualOfferResume:1,annualExcerpt:10,annualPages:8,annualCompare:7,annualCompanion:3,
    annualDaily:5,annualResume:1,visitReport_newyear:45,preview_newyear:16,buy_newyear:6,checkout_newyear:5,
    openError_newyear:2,read_newyear:9,igAnnualLanding:100,igAnnualStart:50,igAnnualPreview:42,igAnnualLogin:24,
    igAnnualSignup:15,igAnnualTrial:11,moonLanding:14,moonStart:12,moonPreview:11,moonLogin:6,moonSignup:3,moonTrial:2,
    moonBuy:4,moonCheckout:2,moonPaidView:3,visitReport_eunwol:42,preview_eunwol:27,buy_eunwol:10,
    checkout_eunwol:6,openError_eunwol:4,read_eunwol:11},
  {date:after,moonPaidView:20,annualTrialEnd:9,igAnnualLogin:30,preview_eunwol:100}
]};
const historical=A.aggregate(reportDataSource,before,before);
const earlyEunwol=historical.productActivity.find(row=>row.topic==='eunwol');
assert.deepEqual(earlyEunwol.totals,{seen:null,clicks:null,handoffs:null,approved:1});
assert.deepEqual([earlyEunwol.visits,earlyEunwol.openError,earlyEunwol.read],[null,null,null]);
assert.equal(historical.annual.events.annualTrialRead,21);
for(const key of A.additionalAnnualFields)assert.equal(historical.annual.events[key],null,key);
assert.equal(historical.annual.instagram.Login,null);
const daily=A.aggregate(reportDataSource,rollout,rollout);
const eunwol=daily.productActivity.find(row=>row.topic==='eunwol');
assert.deepEqual(eunwol.totals,{seen:27,clicks:10,handoffs:6,approved:1});
assert.deepEqual([eunwol.cards,eunwol.visits,eunwol.previews,eunwol.buy,eunwol.checkout,eunwol.openError,eunwol.read],[null,42,27,10,6,4,11]);
assert.deepEqual(daily.products.find(row=>row.id===eunwolOrder.product),
  {id:eunwolOrder.product,name:'은월 · 귀인운',count:1,revenue:5900});
assert.equal(daily.products.some(row=>row.id==='other'),false);
assert.equal(daily.annual.approved,1);
assert.deepEqual(daily.annual.events,{
  annualTrialRead:12,annualTrialEnd:7,annualPrice:14,annualPayReturn:3,annualOrderError:4,
  annualConsentExit:2,annualOfferResume:1,annualExcerpt:10,annualPages:8,annualCompare:7,annualCompanion:3,
  annualDaily:5,annualResume:1,visitReport_newyear:45,preview_newyear:16,buy_newyear:6,checkout_newyear:5,
  openError_newyear:2,read_newyear:9
});
assert.deepEqual(daily.annual.instagram,{Landing:100,Start:50,Preview:42,Login:24,Signup:15,Trial:11});
assert.deepEqual(daily.annual.moon,{Landing:14,Start:12,Preview:11,Login:6,Signup:3,Trial:2,Buy:4,Checkout:2,PaidView:3});
assert.deepEqual(daily.annual.moonDaily,[{date:rollout,...daily.annual.moon}]);
const mixed=A.aggregate(reportDataSource,before,rollout);
assert.equal(mixed.annual.events.annualTrialRead,33);
assert.equal(mixed.annual.events.annualTrialEnd,7);
assert.equal(mixed.productActivity.find(row=>row.topic==='eunwol').totals.seen,27);
assert.equal(mixed.productActivity.find(row=>row.topic==='eunwol').visits,42);
assert.deepEqual(mixed.annual.moonDaily.map(row=>row.date),[rollout,before]);
assert.equal(mixed.annual.moonDaily[1].PaidView,null);
const noActions=A.aggregate({...reportDataSource,funnel:[]},after,after);
for(const key of A.additionalAnnualFields)assert.equal(noActions.annual.events[key],0,key);
assert.equal(noActions.annual.approved,1);
assert.equal(noActions.annual.moon.PaidView,0);
assert.equal(noActions.annual.instagram.Login,0);
assert.deepEqual(noActions.productActivity.find(row=>row.topic==='eunwol').totals,{seen:0,clicks:0,handoffs:0,approved:0});
console.log('PASS: annual actions, ad activity, confirmed orders and Eunwol product history use independent KST counts and rollout boundaries.');

const topics={seohwa:'love',dogyeom:'wealth',mujin:'career',ijun:'reunion',eunwol:'eunwol',relationship:'relationship'};
const split=['date','moving','opening'];
const detailIds=[...Object.keys(topics),...split];
const actions={date:rollout,preview_newyear:5000,annualPrice:1000,buy_newyear:3000,
  preview_date:120,visitReport_date:999,buy_date:91,checkout_date:89,openError_date:2,read_date:95};
const journeyOrders=[annualOrder];
for(const [i,id] of detailIds.entries()){
  const n=i+1;
  for(const stage of ['end','price','pages','excerpt','resume','login','error','next','consent'])
    actions['journey_'+stage+'_'+id]=n;
  if(split.includes(id)){
    for(const stage of ['visit','preview','buy','checkout','openError','read'])actions['journey_'+stage+'_'+id]=n;
  }else{
    const topic=topics[id];
    for(const field of ['visitReport','buy','checkout','openError','read'])actions[field+'_'+topic]=n;
    if(i<4)actions['firstPage_'+topic]=n;
    actions['preview_'+topic]=i<4?n*10:n;
    const product=i<4?'taekilso_'+id+'_story_report':'taekilso_'+id+'_report';
    journeyOrders.push({...annualOrder,product},{...annualOrder,product,isTest:true},{...annualOrder,product,amount:0});
  }
}
const dateOrder={...annualOrder,product:'taekilso_date_report'};
journeyOrders.push(dateOrder,dateOrder,{...dateOrder,refundedAmount:1},{...dateOrder,paidAtMs:midnight+86400000});
const journeySource={...data,orders:journeyOrders,funnel:[
  {id:before,journey_end_seohwa:55,journey_buy_date:60,journey_preview_opening:75,buy_date:4,firstPage_love:8},
  actions,{id:after,journey_price_seohwa:99,buy_date:50,journey_checkout_moving:66}
]};
const journeyResult=A.aggregate(journeySource,rollout,rollout);
const {summary,reports,dateApproved}=journeyResult.journeys;
assert.deepEqual(reports.map(row=>row.id),detailIds);
assert.equal(dateApproved,2);
assert.equal(summary.approved,8);
assert.equal(journeyResult.annual.approved,1);
assert.deepEqual(summary.events,{
  preview:141,buy:112,checkout:110,read:116,openError:23,
  request:100,visit:45,end:45,price:45,pages:45,excerpt:45,resume:45,login:45,error:45,next:45,
  consent:10,eunwolConsent:5
});
for(const [i,row] of reports.entries()){
  const n=i+1;
  assert.equal(row.shared,split.includes(row.id));
  assert.equal(row.approved,row.shared?null:1,row.id);
  assert.equal(row.events.request,i<4?n*10:undefined,row.id);
  assert.equal(row.events.consent,i<5?n:undefined,row.id);
  for(const key of ['visit','preview','buy','checkout','openError','read','end','price','pages','excerpt','resume','login','error','next']){
    assert.equal(row.events[key],n,row.id+' '+key);
  }
}
const priorJourneys=A.aggregate(journeySource,before,before).journeys;
assert.equal(priorJourneys.summary.events.price,null);
assert.equal(priorJourneys.summary.events.buy,4);
assert.equal(priorJourneys.reports[0].events.preview,8);
assert.equal(priorJourneys.reports[4].events.preview,null);
for(const row of priorJourneys.reports.filter(r=>r.shared))assert.ok(Object.values(row.events).every(value=>value===null));
const partialJourneys=A.aggregate(journeySource,before,rollout).journeys;
assert.equal(partialJourneys.summary.events.end,45);
assert.equal(partialJourneys.summary.events.buy,116);
assert.equal(partialJourneys.reports.find(row=>row.id==='date').events.buy,7);
assert.equal(partialJourneys.reports.find(row=>row.id==='opening').events.preview,9);
assert.ok(Object.values(noActions.journeys.summary.events).every(value=>value===0));
assert.ok(noActions.journeys.reports.every(row=>Object.values(row.events).every(value=>value===0)));
const dateSignals={visit:12,preview:11,end:10,price:9,pages:8,excerpt:7,resume:6,login:5,buy:4,checkout:3,openError:2,error:1,read:14,next:13};
const onlyMoving=A.aggregate({...data,funnel:[{id:rollout,
  ...Object.fromEntries(Object.entries(dateSignals).map(([key,n])=>['journey_'+key+'_moving',n]))
}]},rollout,rollout).journeys;
assert.deepEqual(onlyMoving.reports.find(row=>row.id==='moving').events,dateSignals);
assert.equal(onlyMoving.reports.find(row=>row.id==='opening').events.price,0);
assert.equal(onlyMoving.summary.events.price,9);
assert.equal(onlyMoving.summary.events.checkout,0); // The shared counter is authoritative, even when split records arrived first.
console.log('PASS: nine report journeys separate free requests, previews, consent and event-specific flows without duplicating the shared date ledger.');
