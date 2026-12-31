'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('./newyear-consultation.js'),'utf8');
const example=require('./content/newyear-example-1990.json');
const topics=['직업·사업','수입·자산','연애·결혼','가족·건강관리'];
const helpers=source.slice(source.indexOf('const trialExamples='),source.indexOf('  // Keep only a short-lived'));
const preview=source.slice(source.indexOf('let offerSelection='),source.indexOf('function trialCalendar'));

test('annual checkout keeps the real topic and only compares the selected months',()=>{
  const {trialExamples,annualCheckoutLabel,annualComparison}=vm.runInNewContext(
    helpers+';({trialExamples,annualCheckoutLabel,annualComparison})');
  const labels=new Set();
  for(const topic of topics){
    const entry=trialExamples[topic];
    const member=annualCheckoutLabel(true,topic),guest=annualCheckoutLabel(false,topic);
    labels.add(member);
    assert.ok(member.includes(entry.interest)&&member.includes('결제'));
    assert.ok(guest.includes(entry.interest)&&guest.includes('로그인 후 결제'));
    assert.deepEqual(annualComparison(10,null,entry).match(/\d+월/g),['10월']);
    assert.deepEqual(annualComparison(10,2,entry).match(/\d+월/g),['10월','2월']);
  }
  assert.equal(labels.size,topics.length);
  assert.equal(annualCheckoutLabel(true,'constructor'),'열두 달 전체 풀이 결제하기');
});

test('fictional passages expand to published copy without changing the purchase topic or tracking the reader',()=>{
  const events=[],interests=[];
  const el=(_,textContent)=>({
    textContent,children:[],attributes:new Map(),classList:{add(){}},
    setAttribute(k,v){this.attributes.set(k,v)},getAttribute(k){return this.attributes.get(k)},
    append(item){this.children.push(item)},before(rail,theme){this.rail=rail;this.theme=theme},after(more){this.more=more}
  });
  const passage=el('blockquote',example.report.seasons[0].action),note=el('p');
  const gallery={isConnected:true,querySelector:key=>key==='.folio-passage'?passage:note};
  const env={trialTopics:topics,el,button:(text,click)=>Object.assign(el('button',text),{click}),
    window:{TaekilCampaign:{activity:(...args)=>events.push(args)}},
    accountStore:{current:()=>true,snapshot:()=>({})},
    document:{getElementById:id=>id==='annualPublicExample'?{content:{textContent:JSON.stringify(example)}}:null}};
  const {bindOfferTopics,offerPassage}=vm.runInNewContext(helpers+preview+';({bindOfferTopics,offerPassage})',env);
  bindOfferTopics(gallery,topics[1],topic=>interests.push(topic));
  const {rail,more,theme}=passage;
  rail.children[2].click();
  more.click();
  assert.equal(passage.textContent,example.report.areas[1].reading);
  assert.equal(events.length,0);
  for(const [index,chapter] of [example.report.seasons[0],...example.report.areas].entries()){
    rail.children[index].click();
    assert.match(note.textContent,/가상 인물 윤슬/);
    assert.equal(theme.textContent,chapter.theme);
    assert.equal(more.getAttribute('aria-expanded'),'false');
    const short=passage.textContent;
    more.click();
    assert.equal(passage.textContent,index?chapter.reading:chapter.reading+'\n\n'+chapter.action);
    more.click();
    assert.equal(passage.textContent,short);
  }
  assert.deepEqual(interests,[]);
  offerPassage(gallery,topics[2]);
  assert.deepEqual(interests,[topics[2]]);
  assert.equal(rail.children[3].getAttribute('aria-pressed'),'true');
  assert.deepEqual(events,[['annualExcerpt']]);
});
