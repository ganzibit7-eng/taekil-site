const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');

const source = readFileSync(__dirname + '/preview-funnel.js', 'utf8');
const now = Date.parse('2026-11-15T00:00:00Z');
const settle = () => new Promise(resolve => setImmediate(resolve));

function fixture({ storage = new Map(), send, hostname = 'taekilso.com' } = {}) {
  let time = now;
  let intersect;
  let timerId = 0;
  const events = [];
  const timers = new Map();
  const listeners = new Map();
  const excerpts = Array.from({ length: 3 }, () => ({
    hidden:false, closed:false, rendered:true,
    closest(selector){return this.hidden || this.closed && selector.includes('details:not([open])') ? this : null;},
    getClientRects(){return this.rendered ? [{}] : [];}
  }));
  const window = {
    TaekilMetricsPreference: { enabled:()=>true }, TaekilCampaign: { activity: async field => {
      events.push(field);
      return send ? send(field) : 'RECORDED';
    }},
    addEventListener: (name, fn) => listeners.set(name, fn),
    IntersectionObserver: true,
  };
  const document = {
    hidden: false,
    querySelectorAll: selector => {
      assert.equal(selector,'#homeBrandStory .ui-consultation-preview :is(.ui-real-lead, .ui-real-answer) > p');
      return excerpts;
    },
    addEventListener: (name, fn) => listeners.set(name, fn),
    removeEventListener: name => listeners.delete(name),
  };
  class FakeDate extends Date {
    static now() { return time; }
  }
  runInNewContext(source, {
    window, document, location: { hostname }, Date: FakeDate,
    getKstDateKey: (date = new Date(time)) => new Date(+date + 9 * 3600000).toISOString().slice(0,10),
    sessionStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    IntersectionObserver: class {
      constructor(callback) { intersect = callback; }
      observe() {}
      disconnect() { intersect = () => {}; }
    },
    setTimeout: (fn,ms) => { timers.set(++timerId, {fn,at:time+ms}); return timerId; },
    clearTimeout: id => timers.delete(id),
  });
  return {
    window, document, events, storage, excerpts,
    intersect: (ratio,index=0) => intersect([{ target:excerpts[index], isIntersecting: ratio > 0, intersectionRatio: ratio }]),
    dispatch: event => listeners.get(event)?.(),
    tick: (ms=1000) => {
      time += ms;
      for(const [id,{fn,at}] of timers) if(at<=time) { timers.delete(id); fn(); }
    },
  };
}

test('home renders the sample excerpts and expandable answer paragraphs being observed',()=>{
 const html=require('./render-home.cjs')();
 const preview=html.split('id="homeBrandStory"')[1];
 const section=preview.split('class="block ui-consultation-preview"')[1].split('</section>')[0];
 for(const cls of ['ui-real-lead','ui-real-answer']){
   assert.match(section,new RegExp('<div class="'+cls+'">(?:<h3[^>]*>[^<]+</h3>)?<p>[^<]+'));
 }
});

test('half a paragraph for one uninterrupted second counts even as other paragraphs move',()=>{
 const f=fixture();
 f.intersect(.5);
 f.tick(999);
 f.intersect(.9,1);
 assert.deepEqual(f.events,[]);
 f.tick(1);
 assert.deepEqual(f.events,['exampleReads']);
 f.tick();
 assert.deepEqual(f.events,['exampleReads']);
});

test('closed, unrendered and opted-out samples do not count',()=>{
 const f=fixture();
 f.excerpts[0].closed=true;
 f.intersect(1);
 f.intersect(1,1);
 f.excerpts[1].rendered=false;
 f.tick();
 f.intersect(1,2);
 f.window.TaekilMetricsPreference.enabled=()=>false;
 f.tick();
 f.intersect(0,2);
 f.intersect(1,2);
 f.window.TaekilMetricsPreference.enabled=()=>true;
 f.tick();
 assert.deepEqual(f.events,[]);
});

test('backgrounding the tab starts a new one-second window on return',()=>{
 const f=fixture();
 f.intersect(.8);
 f.tick(800);
 f.document.hidden=true;
 f.dispatch('visibilitychange');
 f.document.hidden=false;
 f.dispatch('visibilitychange');
 f.tick(999);
 assert.deepEqual(f.events,[]);
 f.tick(1);
 assert.deepEqual(f.events,['exampleReads']);
});

test('brief and hidden visits do not count, and a confirmed view is sent once', async () => {
  const f = fixture();
  f.intersect(.55);
  f.intersect(.25);
  f.tick();
  assert.deepEqual(f.events,[]);
  f.document.hidden = true;
  f.intersect(.9);
  f.tick();
  assert.deepEqual(f.events,[]);
  f.document.hidden = false;
  f.dispatch('visibilitychange');
  f.tick();
  await settle();
  f.intersect(0);
  f.intersect(.9);
  f.tick();
  assert.deepEqual(f.events,['exampleReads']);
});

test('switching to another example can qualify without counting hidden panels', async () => {
  const f = fixture();
  f.intersect(.8);
  f.excerpts[0].hidden = true;
  f.tick();
  assert.deepEqual(f.events,[]);
  f.intersect(.9,1);
  f.tick();
  await settle();
  f.intersect(.9,2);
  f.tick();
  assert.deepEqual(f.events,['exampleReads']);
});

test('opening a consultation without reading counts independently and signup emits no preview event',()=>{
 const f=fixture();
 f.window.TaekilPreviewFunnel.consultationOpened();
 f.dispatch('taekilso:signupCreated');
 f.window.TaekilPreviewFunnel.consultationOpened();
 assert.deepEqual(f.events,['consultationOpens','consultationOpens']);
 assert.equal(f.storage.size,0);
});
test('nonproduction hosts do not collect views',()=>{
 assert.equal(fixture({hostname:'localhost'}).window.TaekilPreviewFunnel,undefined);
});
