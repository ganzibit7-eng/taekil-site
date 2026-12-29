'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const read=file=>fs.readFileSync(require.resolve('./'+file),'utf8').replace(/\r/g,'');

function helper(file,name,scope={}){
  const source=read(file+'.js');
  const start=source.indexOf('  function '+name+'(');
  const end=source.indexOf('\n  }',start);
  assert.ok(start>=0&&end>start,name);
  return vm.runInNewContext('('+source.slice(start,end+4)+')',scope);
}

test('advisor offer uses only the month and theme shown, across all concerns',()=>{
  const next=helper('seohwa-report','nextChapterCue');
  const prompts=new Set();
  for(const [id,count] of Object.entries({seohwa:3,dogyeom:3,mujin:3,ijun:2})){
    for(let choice=0;choice<count;choice++){
      for(const month of [2,8,11]){
        const text=next(id,choice,{month,label:'테스트 단서'});
        assert.deepEqual(text.match(/\d+월/g),[month+'월']);
        assert.ok(text.includes('테스트 단서'));
        prompts.add(text);
      }
    }
    for(const pick of [null,{month:13,label:'단서'},{month:3},{label:'단서'}]){
      assert.equal(next(id,0,pick),'');
    }
    assert.equal(next(id,count,{month:3,label:'단서'}),'');
  }
  assert.equal(prompts.size,33);
});

test('date offer carries forward the two free dates without disclosing rank or another date',()=>{
  const next=helper('date-report','comparisonNext',{shortDay:d=>d.slice(5),dayLabel:d=>d});
  const days=['2027-03-25','2027-03-28','2027-05-29'];
  for(const [event,topic] of Object.entries({'이사':'승강기','개업':'가오픈','결혼식':'예식장','계약체결':'서명'})){
    const text=next({event,days});
    for(const word of ['03-25','03-28','남은 1개',topic])assert.ok(text.includes(word));
    assert.doesNotMatch(text,/05-29|[0-9]위/);
    const across=next({event,days:['2027-12-28','2028-01-02']});
    assert.match(across,/2027-12-28 · 2028-01-02/);
    assert.doesNotMatch(across,/남은/);
  }
  assert.match(next({event:'결혼식',days,partner:{}}),/두 사람/);
});

test('pair offer respects the four free readings and their direction',()=>{
  const next=helper('relationship-report','relationshipNext',{GENERATES:{목:'화',화:'토'}});
  const prompts=[next('목','목'),next('목','화'),next('화','목'),next('목','토')];
  assert.equal(new Set(prompts).size,4);
  assert.match(prompts[1],/내가 먼저/);
  assert.match(prompts[2],/상대가 먼저/);
});

test('Eunwol carries the free helper into all three topics and retains the single gallery review',()=>{
  const next=helper('eunwol-access','helperNext');
  const prompts=[0,1,2].map(topic=>next(topic,'나의 단서'));
  assert.equal(new Set(prompts).size,3);
  for(const text of prompts)assert.match(text,/나의 단서/);
  assert.doesNotMatch(next(1,''),/첫 장의 단서|undefined/);
  assert.doesNotMatch(read('src/home/eunwol.fragment'),/report-reviews/);
  assert.match(read('eunwol-access.js'),/!folios.children.length&&window.TaekilPurchaseFolios/);
  assert.doesNotMatch(read('eunwol-access.js'),/querySelector\('report-reviews'\)\?\.remove\(\)/);
  assert.equal(read('report-purchase-folios.js').split("node('report-reviews')").length-1,1);
});
