'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('./newyear-consultation.js'),'utf8');

function session(){
  const db=new Map(),metrics=[],routes=[];
  let now=2e12,id='one';
  const accountStore={
    owner:()=>id,snapshot:()=>id,current:actor=>!!id&&actor===id,
    getItem:k=>db.get(id+k)||null,setItem:(k,v)=>db.set(id+k,v),removeItem:k=>db.delete(id+k)
  };
  const api=vm.runInNewContext(source.slice(source.indexOf('const bookmarkKey='),source.indexOf('  // Count a stage only'))+
    ';({bookmark,rememberOffer,saveBookmark,drawBookmark,homeBookmark,raw:()=>accountStore.getItem(bookmarkKey)})',{
      accountStore,window:{accountStore,TaekilCampaign:{activity:key=>metrics.push(key)}},Date:{now:()=>now},
      loggedIn:()=>!!id,document:{querySelector:()=>null},el:()=>({querySelector:()=>null,replaceChildren(){this.link=null;},append(child){this.link=child;}}),
      button:(_,click)=>({click,append(){}}),intakeMode:()=>{},view:{classList:{add(){}}},openYear:()=>routes.push('annual'),jumpToAccount(){},
      trialOpen:false,payLoginKey:'test',sessionStorage:{removeItem(){}},price:9900
    });
  return {...api,metrics,routes,accountStore,advance:t=>now+=t,login:k=>id=k};
}
test('annual return only reopens the account view, saves no profile or order, and expires in one day',()=>{
  const s=session();
  s.rememberOffer();
  assert.equal(s.bookmark(),null);
  assert.ok(s.bookmark(true).offerAt);
  assert.deepEqual(Object.keys(JSON.parse(s.raw())).sort(),['at','month','offerAt','other']);
  const link=s.homeBookmark.link;
  link.click();
  assert.deepEqual(s.routes,['annual']);
  assert.deepEqual(s.metrics,['annualOfferResume']);
  s.login('two');link.click();
  assert.equal(s.homeBookmark.hidden,true);
  assert.equal(s.raw(),null);
  s.login('one');s.advance(86400000);
  link.click();
  assert.equal(s.bookmark(true),null);
  assert.equal(s.routes.length,1);
});
test('annual trial bookmark outlasts the checkout reminder, respects paid access and tolerates storage denial',()=>{
  const s=session();
  s.saveBookmark({month:2,other:10,at:2e12});
  s.rememberOffer();
  assert.ok(s.bookmark(true).offerAt);
  s.advance(86400000);
  assert.equal(s.bookmark(true).offerAt,undefined);
  assert.equal(s.bookmark().other,10);
  s.saveBookmark({...s.bookmark(),paid:true});
  s.rememberOffer();
  assert.equal(s.bookmark(true).paid,true);
  assert.equal(s.homeBookmark.hidden,true);
  s.login(null);s.rememberOffer();
  assert.equal(s.raw(),null);
  s.login('three');s.accountStore.setItem=()=>{throw Error('blocked');};
  assert.doesNotThrow(s.rememberOffer);
});
