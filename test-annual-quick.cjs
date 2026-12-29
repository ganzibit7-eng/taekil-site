'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const src=fs.readFileSync(require.resolve('./newyear-consultation.js'),'utf8').replace(/\r/g,'');
const report=require('./content/newyear-example-1990.json').report;
function snippet(start,end) {
  const i=src.indexOf(start),j=src.indexOf(end,i+1);
  assert.ok(i>=0&&j>i);
  return src.slice(i,j);
}
const short=snippet('function dateOnlyReading','function paintEntryReading');
const categories=['직업·사업','수입·자산','연애·결혼','가족·건강관리'];

test('annual offer uses the actual fictional reading for each topic, not an invented month',()=>{
  const pick=vm.runInNewContext(snippet('const trialExamples=', '  // Keep only a short-lived')+snippet('function offerPassage','function trialCalendar')+';offerPassage');
  for(const [i,topic] of categories.entries()){
    const passage={},note={};
    pick({querySelector:k=>k==='.folio-passage'?passage:note},topic);
    assert.ok(report.areas[i].reading.includes(passage.textContent));
    assert.ok(note.textContent.includes('가상 인물'));
    assert.ok(note.textContent.includes(report.areas[i].title));
  }
});

test('date-only reading remains local, including the solar term boundary without a known birth hour',()=>{
  function element(tag,text,cls){
    return {tag,text,cls,children:[],append(...parts){this.children.push(...parts)},setAttribute(){},
      replaceChildren(){this.children=[]},after(node){this.afterNode=node}};
  }
  const leads=new Set();
  for(const relation of [null,'比肩','劫财','食神','伤官','正财','偏财','正官','七杀','正印','偏印']){
    const copy=element('p');
    const paint=vm.runInNewContext('('+short+')',{previewNatalRelation:()=>relation,el:element,trialTopics:categories});
    paint(new Date(1993,1,2),'甲',copy,'기본 풀이');
    assert.equal(copy.children.at(-1).text,'기본 풀이');
    assert.equal(copy.children.length,relation?2:1);
    if(relation)leads.add(copy.children[0].text);
    const choices=copy.afterNode.children.filter(n=>n.tag==='button');
    assert.deepEqual(choices.map(n=>n.text),categories);
  }
  assert.equal(leads.size,10);
});
