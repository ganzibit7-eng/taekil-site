'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {reports,free,folios,chatTerms,chatQuestions,find,weekKeys,sanitizeShelf}=require('./reading-salon-core');
const {createStore}=require('./account-session-core');
const catalog=[...reports,...free];
const home=fs.readFileSync('src/home/home.fragment','utf8');
const terms=fs.readFileSync('src/home/account-and-tools.fragment','utf8');

test('reading directory: all destinations and artwork exist, IDs are unique',()=>{
  const routes=new Set(reports.map(x=>x.route));
  assert.equal(routes.size,10);
  assert.equal(free.length,7);
  assert.equal(new Set(catalog.map(x=>x.id)).size,catalog.length);
  for(const item of catalog){
    assert.ok(item.title&&item.question&&item.terms);
    assert.ok(fs.existsSync(item.image),item.image);
  }
  const chatIds=[...home.split('aria-labelledby="directoryChatTitle"').at(-1).matchAll(/data-story-topic="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(chatIds.length,18);
  assert.deepEqual([...new Set(chatIds)].sort(),Object.keys(chatTerms).sort());
  assert.deepEqual(Object.keys(chatQuestions).sort(),Object.keys(chatTerms).sort());
  assert.equal(new Set(Object.values(chatQuestions)).size,chatIds.length);
});
test('comparison distinguishes purchase terms and free services',()=>{
  const prices={year:9900,eunwol:6900,love:8900,wealth:9900,career:8900,reunion:8900,pair:7900,dates:5900,opening:5900,move:5900};
  assert.deepEqual(Object.fromEntries(reports.map(x=>[x.id,x.price])),prices);
  for(const book of reports){
    assert.ok(book.best&&book.full&&book.preview);
    assert.ok(terms.includes(book.price.toLocaleString('ko-KR')+'원'));
    assert.equal(/3회/.test(book.note||''),['love','wealth','career','reunion'].includes(book.id));
  }
  assert.ok(free.every(x=>!x.price));
});
test('all report comparisons use only existing public sample thumbnails',()=>{
  for(const book of reports)for(const key of ['cover','toc','reading','closing']){
    const src='assets/purchase-folios/'+folios[book.id]+'-'+key+'-thumb.webp';
    assert.ok(fs.statSync(src).size>0,src);
  }
});
test('search accepts Korean initials, punctuation and multiple terms; unknown input reveals no records',()=>{
  const first=(q,kind)=>find(catalog,q,kind)[0]?.id;
  assert.equal(first('ㄷㄱ'),'wealth');
  assert.equal(first('ㅅㅎ'),'love');
  assert.equal(first('도겸 수입'),'wealth');
  assert.equal(first('직업·이직운'),'career');
  assert.equal(first('이사 담원'),'move');
  assert.equal(first('은월','free'),undefined);
  assert.equal(first('무료운세','free'),'trial');
  assert.equal(first('19930202'),undefined);
  assert.equal(find(catalog,'','report').length,10);
  assert.equal(find(catalog,'','chat').length,0);
});
test('initials do not match accidental word joins or sentences in advice',()=>{
  const rows=[...catalog,{title:'결혼을 앞두고',terms:'모두가 예시',question:'기도가 필요해요',guide:'정은',id:'extra'}];
  assert.deepEqual(find(rows,'ㄷㄱ').map(x=>x.id),['wealth']);
  assert.ok(find(rows,'ㄱㅇㅇ').some(x=>x.id==='eunwol'));
  assert.ok(find(rows,'수입 ㄷㄱ').some(x=>x.id==='wealth'));
});
test('reading shelf strips unknown services, invalid section positions, search terms and birth data',()=>{
  const bad={ids:['year','trial','unknown','year','pair','love',null],marks:{year:8,trial:1,other:2,pair:3.6,love:-1},birth:19930202,query:'질문'};
  assert.deepEqual(sanitizeShelf(bad,catalog),{ids:['year','trial','pair','love'],marks:{year:8}});
  for(const raw of [null,true,'abc',{}])assert.deepEqual(sanitizeShelf(raw,catalog),{ids:[],marks:{}});
  assert.deepEqual(sanitizeShelf(['year','love'],catalog).ids,['year','love']);
  assert.deepEqual(sanitizeShelf({ids:['year'],marks:{year:100}},catalog).marks,{});
});
test('reading shelf separates guests and two signed-in accounts in the existing browser store',()=>{
  function memory(){
    const data=new Map();
    return {getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  }
  const key='taekilso_reading_pins_v1';
  let uid=null;
  const store=createStore(memory(),memory(),()=>uid);
  store.setItem(key,'trial');
  uid='test-a';assert.equal(store.getItem(key),null);store.setItem(key,'love');
  uid='test-b';assert.equal(store.getItem(key),null);store.setItem(key,'wealth');
  store.removeOwner([key],'test-a');assert.equal(store.getItem(key),'wealth');
  uid='test-a';assert.equal(store.getItem(key),null);
  uid=null;assert.equal(store.getItem(key),'trial');
  store.clearGuest([key]);assert.equal(store.getItem(key),null);
});
test('almanac uses civil dates across year, leap day and non-leap February',()=>{
  assert.deepEqual(weekKeys('2026-12-27'),['2026-12-27','2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02']);
  assert.equal(weekKeys('2028-02-28')[1],'2028-02-29');
  assert.equal(weekKeys('2027-02-28')[1],'2027-03-01');
  assert.deepEqual(weekKeys('2027-02-29'),[]);
  assert.deepEqual(weekKeys('no date'),[]);
});
test('the initial HTML uses the final home layout before account scripts run',()=>{
  const html=require('./render-home.cjs')();
  const head=html.slice(0,html.indexOf('</head>'));
  for(const file of ['site-menu.css','reading-salon.css']){
    assert.ok(head.includes(file+'?v='));
    assert.equal(html.split(file+'?v=').length,2);
  }
  assert.match(html,/<div class="home-directory salon-home" id="homeDirectory">/);
  assert.ok(html.indexOf('id="homeDirectory"')<html.indexOf('src="account-session-core.js'));
});
test('the home uses the shared reader column and cover dots on every screen',()=>{
  const script=fs.readFileSync('reading-salon.js','utf8');
  const styles=fs.readFileSync('reading-salon.css','utf8');
  assert.doesNotMatch(script+styles,/salon-(?:desktop-nav|hero-nav|slide|jump)\b/);
  assert.doesNotMatch(styles,/--reader-width\s*:/);
  assert.match(fs.readFileSync('home-layout.js','utf8'),/const interval\s*=\s*7000;/);
});
test('search and bookmarks live only in the full menu, leaving the reader slot in the toolbar',()=>{
  const script=fs.readFileSync('reading-salon.js','utf8');
  assert.match(script,/topMenu\.append\(searchBtn,savedBtn\)/);
  assert.match(script,/\.before\(readerSlot\);/);
  assert.doesNotMatch(script,/salon-trigger/);
});
test('directory stays local, does not import checkout code or construct HTML from search input',()=>{
  for(const name of ['reading-salon.js','reading-compass.js','reading-salon-core.js']){
    assert.doesNotMatch(fs.readFileSync(name,'utf8'),/\bfetch\s*\(|\binnerHTML\s*=|document\.write\(|\.pay\(|\.collection\(|sendBeacon\(/);
  }
});
