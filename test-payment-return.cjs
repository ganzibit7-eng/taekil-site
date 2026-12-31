'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { readFileSync } = require('node:fs');

const source = readFileSync('src/home/checkout.js', 'utf8');
const paymentReturn = source.slice(source.indexOf('function readPendingPayment()'), source.indexOf('async function checkPremiumOnServer'));
const creditStatus = source.slice(source.indexOf('async function getQuestionCreditsFromServer'), source.indexOf('async function payPremium()'));

function fixture(options = {}) {
  const pending = { orderId:'fixture-order', product:'ai_question_pack_5', paymentUid:'owner', createdAt:Date.now() };
  let stored = JSON.stringify(pending), owner = options.owner ?? null;
  let order = { uid:'owner', product:pending.product, status:'paid', entitlementGranted:true, ...options.order };
  let balance = options.credits ?? 5;
  const calls = [], notices = [], timers = [], authEvents = {}, documentEvents = {}, events = [];
  const nodes = { aiChatPanel:{ style:{display:'flex'} }, aiChatStatus:{textContent:''}, aiChatSendBtn:{disabled:false} };
  const window = {
    __aiConversationId:'fixture-chat', location:{href:'https://example.test/?premium=1#home'},
    history:{state:{example:true}, replaceState(state, _unused, url){this.state=state; window.location.href=url.href;}},
    addEventListener(name, handler){authEvents[name] = handler;}, dispatchEvent(event){events.push(event);}
  };
  const context = vm.createContext({
    window, URL, console, document:{ addEventListener(name, handler){documentEvents[name] = handler;},getElementById:id=>nodes[id] },
    localStorage:{ getItem:()=>stored, removeItem:()=>{stored=null;} }, sessionStorage:{removeItem(){}},
    accountStore:{ snapshot:()=>({owner}), owner:()=>owner, current:token=>token.owner===owner },
    db:{ collection:name=>({doc:id=>({async get(){
      calls.push([name,id]);
      if (name==='users' && balance===null) throw new Error('Temporary network error');
      return {exists:true, data:()=>name==='users'?{aiQuestionCredits:balance,aiFreeUsed:options.used}:order};
    }})})},
    AI_QUESTION_PACKS:{ai_question_pack_5:{count:5}}, showToast:message=>notices.push(message),
    trackSeoConversion(){}, trackAiFunnel(){}, restoreKakaoUserState(){}, updateAuthNav(){},
    waitForAuthSettled:async()=>{}, CustomEvent:class {constructor(type, init){Object.assign(this,{type,...init});}},
    getPendingPaidAiQuestion:()=>options.pendingQuestion ? 'fixture' : '',
    restoreActiveAiConversation:()=>{calls.push('restore');return true;},
    resumePendingPaidAiQuestion:()=>calls.push('resume'), restoreAlgorithmicFollowupsAfterPurchase:()=>calls.push('followups'),
    setTimeout:(callback, ms)=>timers.push([callback,ms]), isPremium:()=>false, isAdmin:()=>false,
    updateAiChatStatus:(_used,_limit,_isPremium,result)=>{nodes.aiChatStatus.textContent=`질문권 ${result.questionCreditsLeft}개 남음`;}
  });
  vm.runInContext(creditStatus+paymentReturn, context);
  return { context, window, notices, calls, timers, events, nodes, documentEvents, authEvents,
    setOwner(next){owner=next;}, setCredits(next){balance=next;}, setStatus(next){order={...order,status:next};}, stored:()=>stored };
}

test('return waits for the owning account and confirms from its real balance after delayed login', async () => {
  const f = fixture({pendingQuestion:true,credits:4});
  f.documentEvents.DOMContentLoaded();
  await new Promise(setImmediate);
  assert.equal(f.window.location.href,'https://example.test/#home');
  assert.deepEqual(f.calls,[]);
  f.setOwner('different-account');
  await f.authEvents['taekilso:authChanged']();
  assert.deepEqual(f.calls,[]);
  f.setOwner('owner');
  await f.authEvents['taekilso:authChanged']();
  assert.deepEqual(f.calls,[['paymentOrders','fixture-order'],['users','owner'],'restore']);
  assert.match(f.notices.at(-1), /현재 4개 남아/);
  assert.equal(f.events[0].detail.credits,4);
  assert.equal(f.stored(),null);
  f.timers.find(([,ms])=>ms===700)[0]();
  assert.equal(f.calls.at(-1),'resume');
});

test('refunded and review-required orders cannot resume or show a successful grant', async () => {
  for (const [order,message,clear] of [[{status:'refunded'},/취소 또는 환불/,true],
    [{entitlementGranted:false},/지급은 확인이 필요/,false]]) {
    const f=fixture({owner:'owner',order,pendingQuestion:true});
    await f.context.confirmReturnedPayment();
    assert.match(f.notices.at(-1),message);
    assert.deepEqual(f.calls,[['paymentOrders','fixture-order']]);
    assert.deepEqual(f.events,[]);
    assert.equal(f.stored()===null,clear);
  }
});

test('confirmation retries pending state, deduplicates overlapping checks, and does not resume with zero balance', async () => {
  const f=fixture({owner:'owner',order:{status:'pending'},credits:0,pendingQuestion:true});
  const waiting=f.context.confirmReturnedPayment();
  await f.context.confirmReturnedPayment();
  assert.deepEqual(f.calls,[['paymentOrders','fixture-order']]);
  await new Promise(setImmediate);
  f.setStatus('paid');
  f.timers.shift()[0]();
  await waiting;
  assert.match(f.notices.at(-1),/현재 0개 남아/);
  f.timers.find(([,ms])=>ms===700)[0]();
  assert(!f.calls.includes('resume'));
});

test('the free quota and question packs are displayed separately from one account snapshot',async()=>{
  for(const [used,credits,want] of [[2,4,'일반 상담 · 무료 1회 남음 · 질문권 4개'],[3,0,'일반 상담 · 무료 0회 남음']]){
    const f=fixture({owner:'owner',used,credits});
    await f.context.refreshQuestionCreditUI('owner');
    assert.equal(f.nodes.aiChatStatus.textContent,want);
  }
});

test('a restored chat shows its current server balance without overwriting a newer response', async () => {
  const f=fixture({owner:'owner'});
  await f.context.refreshQuestionCreditUI('owner');
  assert.equal(f.nodes.aiChatStatus.textContent,'질문권 5개 남음');
  f.setCredits(4);
  const pending=f.context.refreshQuestionCreditUI('owner');
  f.nodes.aiChatStatus.textContent='질문권 3개 남음';
  await pending;
  assert.equal(f.nodes.aiChatStatus.textContent,'질문권 3개 남음');
});

test('resuming a cached payment page checks the order once even if connectivity returns at the same time', async () => {
  const f = fixture();
  f.documentEvents.DOMContentLoaded();
  await new Promise(setImmediate);
  f.context.document.hidden = true;
  f.setOwner('owner');
  await f.authEvents.online();
  assert.deepEqual(f.calls, []);
  f.context.document.hidden = false;
  f.authEvents.pageshow({persisted:true});
  f.documentEvents.visibilitychange();
  await f.authEvents.online();
  await new Promise(setImmediate);
  assert.deepEqual(f.calls, [['paymentOrders','fixture-order'],['users','owner'],'restore']);
  assert.equal(f.events.length, 1);
});

function packFixture() {
  const calls = [], timers = new Map();
  const button = {disabled:false}, flags = new Set(['data-checkout-open']);
  let owner = 'buyer', finishWrite, stored = JSON.stringify({orderId:'another-order'});
  const context = vm.createContext({
    window:{addEventListener(){}},document:{
      querySelectorAll:()=>button.disabled ? [] : [button],
      documentElement:{hasAttribute:key=>flags.has(key),setAttribute:key=>flags.add(key),removeAttribute:key=>flags.delete(key)}
    },
    accountStore:{owner:()=>owner,snapshot:()=>({owner}),current:token=>token.owner===owner},
    AI_QUESTION_PACKS:{pack:{price:1900,goodname:'질문권 5개',count:5}},PAYAPP_USERID:'test',
    PAYAPP_FEEDBACK_URL:'https://example.test/callback',PAYAPP_RETURN_URL:'https://example.test/',
    getKakaoUser:()=>true,ensureFirestorePaymentAuth:async()=>({uid:owner}),
    saveCurrentAiConversation:()=>{calls.push('backup');return new Promise(()=>{});},
    trackAiFunnel(){},getPendingPaidAiQuestion(){},console:{warn(){},error(){}},showToast:msg=>calls.push(msg),
    db:{collection:()=>({doc:()=>({set:()=>new Promise(resolve=>{calls.push('write');finishWrite=resolve;})})})},
    firebase:{firestore:{FieldValue:{serverTimestamp:()=>0}}},
    PayApp:{setParam(){}, setTarget(){}, payrequest(){calls.push('pay');}},
    localStorage:{setItem(_key,value){stored=value;},getItem:()=>stored,removeItem:()=>{stored=null;}},
    setTimeout(fn,ms){timers.set(ms,fn);return ms;},clearTimeout(ms){timers.delete(ms);}
  });
  context.window.PayApp=context.PayApp;
  vm.runInContext(readFileSync('checkout-availability.js','utf8'),context);
  vm.runInContext(source.slice(source.indexOf('let unsubmittedPackOrder'),source.indexOf('async function getQuestionCreditsFromServer'))+
    source.slice(source.indexOf('function readPendingPayment()'),source.indexOf('async function readPaymentConfirmation')),context);
  return {calls, timers, button, checkout:()=>context.startQuestionPackCheckout('pack'),
    click:()=>context.window.TaekilCheckout.run(()=>context.startQuestionPackCheckout('pack')),ack:()=>finishWrite(),
    setOwner:value=>{owner=value;}, pending:()=>JSON.parse(stored)};
}

test('a delayed chat backup does not block checkout and the order must be acknowledged before handoff', async () => {
  const f=packFixture(), result=f.checkout();
  await new Promise(setImmediate);
  assert.deepEqual(f.calls,['backup','write']);
  f.ack();
  assert.equal(await result,true);
  assert.equal(f.calls.filter(item=>item==='pay').length,1);
  assert.equal(f.pending().paymentUid,'buyer');
  assert.equal(f.timers.size,0);
});

test('a late order acknowledgement cannot open payment after timeout or an account switch', async () => {
  for (const change of ['timeout','switch']) {
    const f=packFixture(), result=f.click();
    await new Promise(setImmediate);
    assert.equal(f.button.disabled,true);
    if(change==='timeout')f.timers.get(15000)();
    else f.setOwner('other');
    f.ack();
    await result;
    assert.equal(f.button.disabled,false);
    assert(!f.calls.includes('pay'));
    assert.equal(f.pending().orderId,'another-order');
  }
});

test('a same-account timeout retry reuses the in-flight order and hands off only once', async () => {
  const f=packFixture(), first=f.checkout();
  await new Promise(setImmediate);
  f.timers.get(15000)();
  await first;
  const retry=f.checkout();
  await new Promise(setImmediate);
  assert.equal(f.calls.filter(item=>item==='write').length,1);
  f.ack();
  assert.equal(await retry,true);
  assert.equal(f.calls.filter(item=>item==='pay').length,1);
});
