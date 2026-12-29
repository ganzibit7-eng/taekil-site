'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=require('./render-home.cjs')();
const read=name=>fs.readFileSync(require.resolve('./'+name),'utf8').replace(/\r\n/g,'\n');
function extract(text,name){
  const start=text.indexOf('function '+name+'(');
  assert.ok(start>=0);
  const indent=text.slice(text.lastIndexOf('\n',start)+1,start);
  return text.slice(start,text.indexOf('\n'+indent+'}',start)+indent.length+2);
}
test('the signup offer stays inside the directory, away from guided input',()=>{
  const home=html.indexOf('id="homeDirectory"');
  const offer=html.indexOf('id="welcomeOffer"');
  assert.ok(home>0&&offer>home&&offer<html.indexOf('id="directoryFeaturedTitle"'));
  assert.equal(html.match(/id="welcomeOffer"/g).length,1);
  assert.doesNotMatch(read('report-coupons.css'),/#welcomeOffer\s*\{[^}]*position:\s*fixed/);
});
test('empty daily input does not enter the calendar, including after reopening',()=>{
  const ids={},context={document:{getElementById:id=>ids[id]},Event:class{},applyLockedBirthTo(){},fillYmdSelects(){},getCalType:()=>'solar'};
  for(const id of ['Year','Month','Day','Modal','Leap','DateError','Result']){
    ids['fortune'+id]={value:'1',options:[{}],addEventListener(){},removeAttribute(){},dispatchEvent(){},setAttribute(){},focus(){},classList:{add(){}}};
  }
  const code=read('src/home/consultation.js');
  for(const fn of ['fillFortuneDateSelects','openFortuneModal','calculateTodayFortune'])vm.runInNewContext(extract(code,fn),context);
  context.openFortuneModal();
  context.calculateTodayFortune();
  assert.match(ids.fortuneDateError.textContent,/생년월일/);
  assert.equal(ids.fortuneResult.innerHTML,'');
  let checked;
  context.resolveBirthDate=iso=>{checked=iso;return null};
  ids.fortuneYear.value='1990';ids.fortuneMonth.value='1';ids.fortuneDay.value='1';
  context.calculateTodayFortune();
  assert.equal(checked,'1990-01-01');
  context.openFortuneModal();
  assert.equal(ids.fortuneDay.value,'');
});
test('contextual login clears old purchase and coupon messages on generic reopen',()=>{
  const copy={innerHTML:'default',dataset:{}},nodes={authOverlay:{querySelector:()=>copy,style:{}},authTitle:{},authSetupNotice:{style:{}},authError:{style:{}}};
  const ctx={document:{getElementById:id=>nodes[id]},window:{TaekilAccountAge:{open(){}}},firebaseReady:true};
  vm.runInNewContext(extract(read('src/home/checkout.js'),'openAuthModal'),ctx);
  ctx.openAuthModal('payment','신년운세');
  assert.match(nodes.authTitle.textContent,/신년운세 결제/);
  ctx.openAuthModal('coupon');
  assert.match(nodes.authTitle.textContent,/쿠폰/);
  ctx.openAuthModal();
  assert.equal(nodes.authTitle.textContent,'간편 로그인');
  assert.equal(copy.innerHTML,'default');
});
test('short reading follow-up uses the calculated annual relation and never names an invented month',()=>{
  const ctx={trialFocus:{'수입·자산':'수입과 지출을'}};
  vm.runInNewContext(extract(read('newyear-consultation.js'),'followUp'),ctx);
  const values=['상관','식신','편인','정인'].map(star=>ctx.followUp('수입·자산',star));
  assert.equal(new Set(values).size,4);
  for(const line of values)assert.doesNotMatch(line,/undefined|[0-9]+월/);
});
