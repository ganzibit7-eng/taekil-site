'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
function load(file, window={}) {
  vm.runInNewContext(fs.readFileSync(file,'utf8'),{window, document:{}});
  return window;
}
test('a stale preview discount cannot silently resume or open at a different price',async()=>{
  let refreshed=0;
  const {withDiscount}=load('account-report-client.js',{
    TaekilReportCoupons:{visibleSaving:price=>price===9900?2000:0,invalidate:()=>refreshed++}
  }).TaekilAccountReport;
  for(const state of ['checkout','resume']){
    for(const price of [9900,8900,undefined]){
      await assert.rejects(withDiscount(9900,async()=>({state,price}),()=>true),/금액을 다시 확인/);
    }
    const valid={state,price:7900,discount:2000};
    assert.equal(await withDiscount(9900,async()=>valid,()=>true),valid);
    assert.equal(await withDiscount(9900,async()=>valid,()=>false),null);
    const noDiscount={state,price:8800};
    assert.equal(await withDiscount(8800,async()=>noDiscount,()=>true),noDiscount);
  }
  assert.equal(refreshed,6);
  const ready={state:'ready'};
  assert.equal(await withDiscount(9900,async()=>ready,()=>true),ready);
});
test('estimates stay below completion and never promise a countdown',()=>{
  const estimate=load('report-write-estimate.js').TaekilWriteEstimate;
  for(const kind of ['dogyeom','seohwa','ijun','mujin','newyear','newyearTrial','eunwol']){
    let last=0;
    for(const elapsed of [0,2000,40000,120000,600000]){
      const {percent,text}=estimate(kind,elapsed);
      assert.ok(percent>=last&&percent<100);
      assert.doesNotMatch(text,/\d+\s*초/);
      last=percent;
    }
    assert.match(estimate(kind,600000).text,/길어지고/);
  }
});
