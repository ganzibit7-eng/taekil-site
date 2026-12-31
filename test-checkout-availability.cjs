const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

const app = fs.readFileSync('index.html', 'utf8');
const client = fs.readFileSync('checkout-availability.js', 'utf8');
const annual = fs.readFileSync('newyear-consultation.js','utf8').match(/async function purchase\([^)]*\)\{[\s\S]*?\n  \}/)[0];

test('a warm checkout that loses its server snapshot regains the retry action', () => {
  const attributes = new Set(), timers = new Map();
  let timerId = 0, receive;
  const context = vm.createContext({
    window: {
      addEventListener() {},
      setTimeout(cb) {timers.set(++timerId, cb); return timerId;},
      clearTimeout(id) {timers.delete(id);}
    },
    document: {documentElement: {
      toggleAttribute(key, value) {if(value)attributes.add(key);else attributes.delete(key);},
      hasAttribute(key) {return attributes.has(key);}
    }}
  });
  vm.runInContext(client, context);
  context.window.TaekilCheckout.watch({collection:()=>({doc:()=>({
    onSnapshot(_options, next) {receive=next; return ()=>{};}
  })})});
  const snapshot = fromCache => receive({data:()=>({enabled:true}), metadata:{fromCache}});
  snapshot(false);
  assert(attributes.has('data-checkout-open'));
  assert.equal(timers.size, 0);
  snapshot(true);
  snapshot(true);
  assert.equal(timers.size, 1);
  assert(!attributes.has('data-checkout-open'));
  [...timers.values()][0]();
  assert(attributes.has('data-checkout-unknown'));
  snapshot(false);
  assert(attributes.has('data-checkout-open'));
});

test('checkout opens only on an explicit server setting and closes again without a reload', async () => {
  const attributes = new Set();
  const documentElement = {
    toggleAttribute(name, enabled) {
      if (enabled) attributes.add(name);
      else attributes.delete(name);
    },
    removeAttribute: (name) => attributes.delete(name),
    hasAttribute: (name) => attributes.has(name)
  };
  const toast = [];
  const context = vm.createContext({ window: {addEventListener() {}}, document: { documentElement }, showToast: (message) => toast.push(message) });
  vm.runInContext(client, context);
  const checkout = context.window.TaekilCheckout;

  let receive;
  let fail;
  checkout.watch({
    collection(name) {
      assert.equal(name, 'siteSettings');
      return { doc(id) {
        assert.equal(id, 'checkout');
        return { onSnapshot(options, onNext, onError) {
          assert.equal(options.includeMetadataChanges, true);
          receive = onNext;
          fail = onError;
        } };
      } };
    }
  });
  const publish = (data, fromCache = false) => receive({ data: () => data, metadata: { fromCache } });

  assert.equal(checkout.requireOpen(), false);
  for (const value of [undefined, {}, { enabled: 'true' }, { enabled: false }]) {
    publish(value);
    assert.equal(checkout.requireOpen(), false);
  }
  assert.equal(attributes.has('data-checkout-paused'),true);
  publish({},false);
  assert.equal(attributes.has('data-checkout-unknown'),true);
  assert.equal(attributes.has('data-checkout-paused'),false);
  publish({ enabled: true }, true);
  assert.equal(attributes.has('data-checkout-paused'),false);
  assert.equal(checkout.requireOpen(), false);
  publish({ enabled: true });
  assert.equal(checkout.requireOpen(), true);
  publish({ enabled: false });
  assert.equal(checkout.requireOpen(), false);

  for (const source of [annual,app.match(/async function purchaseQuestionPack\([^]*?\n}/)?.[0]]) {
    assert(source, 'Missing payment entry point');
    // Authentication, order writes, and PayApp are intentionally absent in this VM.
    await vm.runInContext(`(${source})('ai_question_pack_5')`, context);
    assert.match(toast.at(-1), /신규 결제를 잠시 중단/);
  }

  publish({ enabled: true });
  fail();
  assert.equal(checkout.requireOpen(), false);
});

test('pack and annual report share one lock through handoff, restoring on failure and browser back', async () => {
  const root = new Set(['data-checkout-open']);
  const button = {disabled: false};
  const events = {};
  const context = vm.createContext({
    document: {
      querySelectorAll: () => [button],
      documentElement: {
        hasAttribute: key => root.has(key), setAttribute: key => root.add(key),
        removeAttribute: key => root.delete(key)
      }
    },
    window: {addEventListener: (name, callback) => { events[name] = callback; }}
  });
  vm.runInContext(client, context);
  vm.runInContext(app.match(/async function purchaseQuestionPack\([^]*?\n}/)[0], context);
  vm.runInContext(annual,context);
  let calls = 0, annualCalls=0, reminders=0, finish;
  Object.assign(context,{
    loggedIn:()=>true,active:true,accountStore:{snapshot:()=>({}),current:()=>true},
    version:0,purchaseVersion:null,trialOpen:false,timer:0,clearTimeout(){},jumpToAccount(){},rememberOffer(){reminders++;},
    el:()=>({setAttribute(){}}),content:{querySelector:s=>s==='.newyear-purchase-action'?{after(){}}:null},load:async()=>{},message:()=>{},
    request:async()=>{annualCalls++;return {state:'owned'};}
  });
  context.startQuestionPackCheckout = () => { calls++; return new Promise(resolve => {finish = resolve;}); };
  const first = context.purchaseQuestionPack('ai_question_pack_5');
  assert.equal(button.disabled, true);
  await context.purchaseQuestionPack('ai_question_pack_5');
  await context.purchase();
  assert.equal(calls, 1);
  assert.equal(annualCalls,0);
  finish(true);
  await first;
  await context.purchase();
  assert.equal(annualCalls,0);
  assert.equal(reminders,0);
  events.pageshow({persisted: true});
  assert.equal(button.disabled, false);
  context.request=async()=>{throw new Error('test payment unavailable');};
  await context.purchase();
  assert.equal(button.disabled, false);
  context.request=async()=>{annualCalls++;return {state:'owned'};};
  await context.purchase();
  assert.equal(button.disabled, false);
  assert.equal(annualCalls,1);
  const metrics=[],intents=[];
  context.window.TaekilCampaign={activity:field=>metrics.push(field)};
  context.payLoginKey='qa-payment-intent';
  context.signInFrom=key=>intents.push(key);
  context.loggedIn=()=>false;
  await context.purchase();
  assert.deepEqual(intents,['qa-payment-intent']);
  assert.equal(annualCalls,1);
  context.loggedIn=()=>true;
  await context.purchase(true);
  assert.equal(annualCalls,2);
  assert.equal(reminders,3); // failed preparation, fresh attempt, returned sign-in
  assert.deepEqual(metrics,['buy_newyear']);
});

test('a purchase tap opens the same PayApp order once, but reading history or a changed price needs a choice', () => {
  const visits=[], links=[], saved=[],metrics=[];
  const context=vm.createContext({
    URL,Intl,
    window:{TaekilCheckout:{requireOpen:()=>true},TaekilCampaign:{activity:field=>metrics.push(field)},location:{assign:url=>visits.push(url)}},
    accountStore:{snapshot:()=>({owner:'member'}),current:()=>true,setItem:(...pair)=>saved.push(pair)},
    document:{createTextNode:value=>value,createElement:()=>({addEventListener(name,cb){this[name]=cb;}})}
  });
  vm.runInContext(fs.readFileSync('account-report-client.js','utf8'),context);
  const open=context.window.TaekilAccountReport.showResume;
  const status={replaceChildren:(note,link)=>links.push(link)};
  const order={id:'fixture',resumeUrl:'https://payapp.kr/example'};
  assert.equal(open(status,order,'pending',5900,'newyear'),true);
  assert.deepEqual(visits,[order.resumeUrl]);
  assert.deepEqual(metrics,['checkout_newyear']);
  assert.deepEqual(saved,[['pending','fixture']]);
  assert.equal(open(status,{...order,price:8900},'pending',5900,'newyear'),false);
  assert.match(links.at(-1).textContent,/8,900원/);
  assert.deepEqual(metrics,['checkout_newyear']);
  links.at(-1).click({});
  assert.deepEqual(metrics,['checkout_newyear','checkout_newyear']);
  assert.equal(open(status,order,'pending'),false);
  assert.equal(visits.length,1);
  assert.throws(()=>open(status,{...order,resumeUrl:'https://example.org/'},'pending',5900));
  context.window.location.assign=()=>{throw Error('navigation failed');};
  assert.throws(()=>open(status,order,'pending',5900,'newyear'));
  assert.equal(metrics.at(-1),'openError_newyear');
});
test('an explicit pass can take over a closed checkout without browser lifecycle events, never an in-flight request',async()=>{
 const attributes=new Set(['data-checkout-open']),button={disabled:false};
 const context=vm.createContext({
   document:{querySelectorAll:()=>[button],documentElement:{
     hasAttribute:key=>attributes.has(key),setAttribute:key=>attributes.add(key),removeAttribute:key=>attributes.delete(key)
   }},window:{addEventListener(){}},showToast(){}
 });
 vm.runInContext(client,context);
 const checkout=context.window.TaekilCheckout;
 let finish;
 const pending=checkout.run(()=>new Promise(resolve=>{finish=resolve;}));
 await assert.rejects(checkout.runCoupon(()=>assert.fail('early switch')),/결제 요청/);
 finish(true);
 await pending;
 assert(button.disabled);
 let apply;
 const using=checkout.runCoupon(()=>new Promise(resolve=>{apply=resolve;}));
 assert(!button.disabled);
 await checkout.run(()=>assert.fail('opened payment while applying pass'));
 await assert.rejects(checkout.runCoupon(()=>assert.fail('second pass')),/결제 요청/);
 apply('used');
 assert.equal(await using,'used');
 await assert.rejects(checkout.runCoupon(async()=>{throw Error('interrupted')}),/interrupted/);
 assert.equal(await checkout.runCoupon(async()=>'retry'),'retry');
 let count=0;
 await checkout.run(()=>{count++;return false;});
 assert.equal(count,1);
});
test('a held discount needs explicit list price confirmation, never a silent price change',async()=>{
 const yes={},no={},div={},message={},dialog={
   setAttribute(){},querySelectorAll:()=>[yes,no],querySelector:sel=>sel==='div'?div:message,
   close(value){this.returnValue=value;this.onclose();},remove(){},showModal(){(this.confirm?yes:no).onclick();}
 };
 const context=vm.createContext({window:{addEventListener(){},removeEventListener(){}},
   document:{body:{append(){}},createElement:()=>dialog}});
 vm.runInContext(fs.readFileSync('account-report-client.js','utf8'),context);
 const quote=async(confirm,finalPrice)=>{
   dialog.confirm=confirm;
   const requests=[];
   const order=await context.window.TaekilAccountReport.withDiscount(6900,async payload=>{
     requests.push(payload);
     if(requests.length===1)return {state:'discount-held',price:6900,heldOrderId:'original'};
     return {state:'checkout',price:finalPrice};
   },()=>true);
   return {requests,order};
 };
 const cancelled=await quote(false);
 assert.equal(cancelled.requests.length,1);
 assert.equal(cancelled.order,null);
 assert.match(yes.textContent,/정가 6,900원/);
 const accepted=await quote(true,6900);
 assert.equal(accepted.requests[1].heldOrderId,'original');
 assert.equal(accepted.requests[1].confirmedPrice,6900);
 await assert.rejects(quote(true,7900),/결제 금액/);
});
test('replacement of a pending order requires confirmation of the voucher and final price',async()=>{
 const yes={},no={},fields={},dialog={
   setAttribute(){},querySelectorAll:()=>[yes,no],querySelector:s=>fields[s]??={},
   close(value){this.returnValue=value;this.onclose();},remove(){},showModal(){(this.confirm?yes:no).onclick();}
 };
 const context=vm.createContext({window:{addEventListener(){},removeEventListener(){}},
   document:{body:{append(){}},createElement:()=>dialog}});
 vm.runInContext(fs.readFileSync('account-report-client.js','utf8'),context);
 const prepare=async(confirm,price)=>{
   dialog.confirm=confirm;
   const sent=[];
   const result=await context.window.TaekilAccountReport.withDiscount(9900,async payload=>{
     sent.push(payload);
     if(sent.length===1)return {state:'next-discount',amount:1000,price:8900,discountPassId:'voucher',replaceUnpaidId:'unpaid'};
     return {state:'checkout',price,discount:1000};
   },()=>true);
   return {result,sent};
 };
 const denied=await prepare(false);
 assert.equal(denied.result,null);
 assert.equal(denied.sent.length,1);
 assert.match(fields.small.textContent,/미결제 요청을 취소/);
 assert.match(yes.textContent,/8,900원/);
 const {sent}=await prepare(true,8900);
 assert.equal(sent[1].discountPassId,'voucher');
 assert.equal(sent[1].replaceUnpaidId,'unpaid');
 assert.equal(sent[1].discountConfirmed,1000);
 assert.ok(sent.every(s=>s.canReplaceUnpaid));
 await assert.rejects(prepare(true,9900),/결제 금액/);
});
test('welcome coupon requires a matching discounted quote before PayApp and preserves 1000 won offers',async()=>{
 const yes={},no={},fields={},dialog={
   setAttribute(){},querySelectorAll:()=>[yes,no],querySelector:s=>fields[s]??={},
   close(value){this.returnValue=value;this.onclose();},remove(){},showModal(){yes.onclick();}
 };
 let charged;
 const PayApp={setParam(p){charged=p.price},setTarget(){},payrequest(){}};
 const context=vm.createContext({window:{addEventListener(){},removeEventListener(){},PayApp,TaekilCheckout:{requireOpen:()=>true}},PayApp,
   document:{body:{append(){}},createElement:()=>dialog},accountStore:{setItem(){}},
   PAYAPP_USERID:'test',PAYAPP_FEEDBACK_URL:'test',location:{origin:'https://example.invalid'}});
 vm.runInContext(fs.readFileSync('account-report-client.js','utf8'),context);
 const client=context.window.TaekilAccountReport;
 const confirm=(price,amount,final)=>client.withDiscount(price,async p=>{
   if(!p.discountConfirmed)return {state:'next-discount',amount,price:price-amount};
   assert.equal(p.discountConfirmed,amount);
   return {state:'checkout',price:final,discount:amount,name:'test'};
 },()=>true);
 for(const price of [5900,6900,7900,8900,9900]){
   const order=await confirm(price,2000,price-2000);
   assert.equal(fields.p.textContent,'첫 가입 쿠폰');
   assert.equal(yes.textContent,(price-2000).toLocaleString('ko-KR')+'원 결제창으로');
   assert.ok(client.pay(order,{price,name:'test'}));
   assert.equal(charged,String(price-2000));
 }
 await assert.rejects(confirm(9900,3000,6900),/할인 금액/);
 await assert.rejects(confirm(9900,2000,8900),/결제 금액/);
});
