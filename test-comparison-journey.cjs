'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const read=name=>require('node:fs').readFileSync(require.resolve('./'+name+'.js'),'utf8').replace(/\r/g,'');
const dates=read('date-report');
const pair=read('relationship-report');

function get(source,name,scope){
  const start=source.indexOf('  function '+name+'(');
  const end=source.indexOf('\n  }',start)+4;
  assert.ok(start>=0&&end>start);
  return vm.runInNewContext('('+source.slice(start,end)+')',scope);
}

test('date copy uses only the two free scores, keeps ties and does not guess missing scores',()=>{
  const next=get(dates,'comparisonNext',{shortDay:d=>d.slice(5),dayLabel:d=>d});
  const days=['2027-05-15','2027-05-29','2027-06-03'];
  for(const event of ['결혼식','계약체결','개업','이사']){
    const offer={days,event};
    assert.match(next(offer,[65,73]),/^05-29의 점수가 05-15보다 8점/);
    assert.match(next(offer,[73,65]),/^05-15의 점수가 05-29보다 8점/);
    assert.match(next(offer,[65,65]),/모두 65점/);
    for(const points of [null,[],[65],[65,NaN],[65,66,80]]){
      assert.doesNotMatch(next(offer,points),/06-03|\d점|[1-5]위/);
    }
  }
});

test('date offer resume is only valid for the same service, account and day-long window',()=>{
  const calls=[];
  let now=0;
  const scope={Date:{now:()=>now},goTo:(...args)=>calls.push(args),accountStore:{current:t=>t==='mine'},
    window:{TaekilDateReport:{restore:c=>!!c}}};
  const start=dates.indexOf('let returnPoint=null;');
  const end=dates.indexOf('function dateRead(',start);
  assert.ok(start>0&&end>start);
  const {rememberComparison,resume}=vm.runInNewContext(dates.slice(start,end)+';({rememberComparison,resume})',scope);
  for(const [event,id] of [['결혼식','date'],['계약체결','date'],['이사','moving'],['개업','opening']]){
    rememberComparison({event},'previous');
    assert.equal(resume(id),false);
    rememberComparison({event},'mine');
    assert.equal(resume(id==='date'?'moving':'date'),false);
    assert.equal(resume(id),true);
    assert.deepEqual(calls.pop(),['tool',event]);
    now+=86400000;
    assert.equal(resume(id),false);
  }
  assert.equal(calls.length,0);
});

test('pair offer headings preserve same, forward, reverse and conflict directions',()=>{
  const focus=get(pair,'relationshipFocus',{GENERATES:{목:'화',화:'토'}});
  const all=[focus('목','목'),focus('목','화'),focus('화','목'),focus('목','토')];
  assert.equal(new Set(all).size,4);
  assert.match(all[1],/내가 먼저/);
  assert.match(all[2],/상대/);
});
