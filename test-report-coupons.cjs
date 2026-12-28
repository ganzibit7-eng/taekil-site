const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const src = fs.readFileSync(require.resolve('./report-coupons.js'),'utf8');
test('the home signup offer is an informational notice with two dismissal choices',()=>{
  const page=require('./render-home.cjs')();
  const notice=page.match(/<aside id="welcomeOffer"[^>]*>([\s\S]*?)<\/aside>/)[1];
  assert.deepEqual([...notice.matchAll(/<button[^>]*>([^<]+)<\/button>/g)].map(m=>m[1]),['오늘은 그만 보기','닫기']);
  assert.doesNotMatch(notice,/<a\b|onclick=|welcome-join/);
  assert.doesNotMatch(src,/welcome-join/);
  assert.match(page,/id="bottomProfileTab"/);
});
const product = 'taekilso_dogyeom_story_report';
const now = Date.now();
const pass = (id,expiresAtMs) => ({product, state:'available', couponId:id, expiresAtMs});
function client(reply, uid = 'member', context = {}) {
  let owner = uid, generation = 0;
  const calls = [];
  const store = {
    snapshot:() => ({owner,generation}),
    current:token => token.owner === owner && token.generation === generation
  };
  const window = {accountStore:store};
  vm.runInNewContext(src,{
    window, document:{readyState:'loading', addEventListener() {}}, ...context,
    getAiRequestHeaders:async () => ({Authorization:'Bearer fixture'}),
    AI_CHAT_URL:'https://api.example/api/ai-chat', AbortSignal, Event,
    async fetch(url, options) {
      const q = JSON.parse(options.body);
      assert.equal(url,'https://api.example/api/report-coupons');
      assert.equal(options.cache,'no-store');
      calls.push(q);
      const data = await reply(q);
      return {ok:data.ok, status:data.ok ? 200 : 409, json:async () => data};
    }
  });
  return {api:window.TaekilReportCoupons, calls, store, change(next) { owner = next; generation++; }};
}
test('visible previews share one read-only quote, ignore held benefits and reset on account changes',async()=>{
  let init, intersect,frame,offer={state:'available',amount:2000};
  const prices=[9900,8900,7900,6900,5900].map(price=>({
    textContent:'정가',isConnected:true,dataset:{previewPrice:String(price),couponLabel:'{off} 할인 → {price}'}
  }));
  const {api,calls,change}=client(async()=>({ok:true,passes:[],nextReport:offer}),'first',{
    document:{readyState:'loading',addEventListener(_,f){init=f;},getElementById(){return null;},querySelectorAll(){return prices;}},
    IntersectionObserver:class{constructor(fn){intersect=fn;} observe(){}},
    requestAnimationFrame(fn){frame=fn;return 1;}
  });
  init();
  const flush=async()=>{frame();await new Promise(resolve=>setImmediate(resolve));};
  intersect(prices.map(target=>({target,isIntersecting:true})));
  await flush();
  assert.deepEqual(calls,[{action:'wallet',nextReport:true}]);
  assert.deepEqual(prices.map(p=>p.textContent),['7,900','6,900','5,900','4,900','3,900'].map(n=>'2,000원 할인 → '+n+'원'));
  for(const state of ['none','reserved','used','review','unavailable']){
    offer={state,amount:2000};api.invalidate();await flush();
    assert.ok(prices.every(p=>p.textContent==='정가'));
  }
  offer={state:'available',amount:1000};api.invalidate();await flush();
  assert.equal(prices[0].textContent,'1,000원 할인 → 8,900원');
  const count=calls.length;
  change(null);api.invalidate();await flush();
  assert.equal(calls.length,count);
  assert.ok(prices.every(p=>p.textContent==='정가'));
});
test('wallet chooses the first expiring matching available pass, shares one read and refreshes after use',async () => {
  const passes = [pass('later',now+50000),pass('first',now+20000),pass('expired',now-1),
    {...pass('used',now+10000), state:'used'}, {...pass('other',now+9000), product:'taekilso_date_report'}];
  const {api,calls} = client(async () => ({ok:true, passes}));
  const results = await Promise.all([api.available(product),api.available(product)]);
  assert.equal(results[0].couponId,'first');
  assert.equal(results[1].couponId,'first');
  assert.equal(calls.length,1);
  api.invalidate();
  assert.equal((await api.available(product)).couponId,'first');
  assert.equal(calls.length,2);
});
test('client validates and normalizes codes before sending, registers against the session, invalidates its wallet',async () => {
  const {api,calls} = client(async q => q.action === 'wallet' ? {ok:true,passes:[]} : {ok:true, pass:pass('ok',now+30000)});
  await api.available(product);
  await assert.rejects(api.redeem('invalid'), /32자리/);
  await api.redeem('abcd-abcd abcd-abcd-abcd-abcd-abcd-abcd');
  assert.deepEqual(calls[1], {action:'redeem',code:'ABCD'.repeat(8)});
  await api.redeem('k7rm-3xdh-9wqf-6ptc');
  assert.deepEqual(calls[2], {action:'redeem',code:'K7RM3XDH9WQF6PTC'});
  await api.available(product);
  assert.equal(calls.length,4);
});
test('stale-account wallet responses and stale registration snapshots are discarded', async () => {
  let release;
  const first = new Promise(resolve => {release = resolve;});
  let old = true;
  const {api,store,change,calls} = client(async () => {
    if (old) await first;
    return {ok:true, passes:[pass(old ? 'old' : 'new',now+40000)]};
  });
  const token = store.snapshot();
  const pending = api.available(product,token);
  await new Promise(resolve => setImmediate(resolve));
  change('other');
  old = false;
  release();
  await assert.rejects(pending,/로그인/);
  await assert.rejects(api.redeem('ABCD'.repeat(8),token),/로그인/);
  assert.equal((await api.available(product)).couponId,'new');
  assert.equal(calls.length,2);
});
test('guests cannot resolve or register a coupon, rejection does not poison future wallet reads',async () => {
  let fail = true;
  const {api,calls,change} = client(async () => {
    if (fail) throw Error('connection');
    return {ok:true,passes:[]};
  },null);
  assert.equal(await api.available(product),null);
  await assert.rejects(api.redeem('ABCD'.repeat(8)),/로그인/);
  assert.equal(calls.length,0);
  change('member');
  await assert.rejects(api.available(product),/서버 응답/);
  fail = false;
  assert.equal(await api.available(product),null);
  assert.equal(calls.length,2);
});
test('pasting a complete gift extracts a single valid coupon without registering it', () => {
  const {api,calls}=client();
  const input=new EventTarget();
  api.enableGiftPaste(input);
  const code=Array(8).fill('ABCD').join('-');
  function paste(text) {
    const event=new Event('paste',{cancelable:true});
    event.clipboardData={getData:()=>text};
    input.dispatchEvent(event);
    return event.defaultPrevented;
  }
  assert(paste('[택일소 리포트 선물권]\r\n쿠폰 번호: '+code.toLowerCase()+'\r\n등록 기한: 내일'));
  assert.equal(input.value,code);
  for (const value of [code,'쿠폰 번호: 짧음','쿠폰 번호: '+code+'\n쿠폰 번호: '+code]) {
    assert.equal(paste(value),false);
  }
  assert.equal(calls.length,0);
});
