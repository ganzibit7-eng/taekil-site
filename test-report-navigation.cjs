const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(require.resolve('./seohwa-report.js'), 'utf8');
const reopen = source.match(/  async function reopen\(id,owner,status,reading\) \{[\s\S]*?\n  }/)[0];

test('saved Korean prose preserves dates, quotes, paragraph boundaries and a readable final block', () => {
  const layout = fs.readFileSync(require.resolve('./annual-reading-layout.js'),'utf8');
  const original = ('7월 15일의 3.5점 차이를 어떻게 읽을까요? 상대가 “다음 주에 다시 볼까요?”라고 말한 장면을 떠올려 보세요. ').repeat(5) + '이 말도 함께 읽어요.';
  for (const intl of [Intl, {}]) {
    const window = {};
    vm.runInNewContext(layout,{window,Intl:intl});
    const parts = Array.from(window.TaekilAnnualLayout.paragraphs(original+'\r\n\r\n다음 장의 첫 문단.'));
    assert.equal(parts.pop(),'다음 장의 첫 문단.');
    assert.equal(parts.join(' '),original);
    if (intl.Segmenter) {
      assert.ok(parts.length > 1);
      assert.ok(parts.at(-1).length >= 40);
    }
  }
});

function reportLibrary() {
  const owner = {owner:'fixture'}, status = {}, requests = [], displayed = [];
  const context = {
    accountStore:{current: token => token === owner, getItem: () => null},
    by: () => ({classList:{contains: () => true}}),
    setStatus: (node,text) => { node.text = text; },
    pendingKey: () => 'fixture-pending',
    request: (_advisor, payload) => new Promise((resolve, reject) => requests.push({payload,resolve,reject})),
    renderPurchased: record => displayed.push(record.id),
  };
  vm.runInNewContext('let libraryOpen=null;' + reopen, context);
  return {open: (id,advisor) => context.reopen(id,owner,status,advisor), requests, displayed, status};
}

test('reopening the same report while it is loading shares the pending lookup', async () => {
  const library = reportLibrary(), advisor = {name:'도겸'};
  const first = library.open('a',advisor);
  const second = library.open('a',advisor);
  assert.equal(library.requests.length,1);
  library.requests[0].resolve({id:'a',state:'ready'});
  await Promise.all([first,second]);
  assert.deepEqual(library.displayed,['a']);
});

test('a slow previous report or its error cannot replace the last selected report', async () => {
  for (const fails of [false,true]) {
    const library = reportLibrary();
    const first = library.open('a',{name:'도겸'});
    const last = library.open('b',{name:'서화'});
    library.requests[1].resolve({id:'b',state:'ready'});
    await last;
    const message = library.status.text;
    if (fails) library.requests[0].reject(Error('오래된 요청'));
    else library.requests[0].resolve({id:'a',state:'ready'});
    await first;
    assert.deepEqual(library.displayed,['b']);
    assert.equal(library.status.text,message);
  }
});

// The comparison must use the supplied reading only, without credentials or a network.
function annualComparison(component='comparison') {
  const window={};
  const document={createElement:tag=>({
    tag, children:[], attrs:{}, events:{}, dataset:{},
    append(...nodes){this.children.push(...nodes);},
    prepend(...nodes){this.children.unshift(...nodes);},
    replaceChildren(...nodes){this.children=nodes;},
    addEventListener(type,fn){this.events[type]=fn;},
    setAttribute(key,val){this.attrs[key]=val;}
  })};
  vm.runInNewContext(fs.readFileSync(require.resolve('./annual-reading-layout.js'),'utf8'),{window,document,Intl});
  return window.TaekilAnnualLayout[component];
}
test('annual index restores the reading quarter and keeps its marker when browsing other quarters',()=>{
  const calendar=annualComparison('calendar');
  const months=Array.from({length:12},(_,i)=>({month:12-i,theme:'먼저 / 나중'}));
  const read=[];
  const [ranges,list]=calendar(months,m=>read.push(m),11).children;
  const current=()=>list.children.map(row=>row.children[0]).filter(b=>b.attrs['aria-current']==='true').map(b=>b.dataset.newyearMonth);
  assert.deepEqual(list.children.map(row=>row.children[0].dataset.newyearMonth),['10','11','12']);
  assert.equal(ranges.children[3].attrs['aria-pressed'],'true');
  assert.deepEqual(current(),['11']);
  ranges.children[0].events.click();
  assert.deepEqual(current(),[]);
  ranges.children[3].events.click();
  assert.deepEqual(current(),['11']);
  list.children[2].children[0].events.click();
  assert.deepEqual(read,[12]);
  assert.deepEqual(current(),['12']);
  assert.equal(months[0].month,12);
  const fresh=calendar(months,()=>{}).children[1];
  assert.ok(fresh.children.every(row=>!row.children[0].attrs['aria-current']));
});
test('public month choices never introduce an unreleased month or a duplicate',()=>{
  const compare=annualComparison();
  const {report}=require('./content/newyear-example-1990.json');
  const months=[report.featured,...report.seasons];
  const pair=compare(months,{sample:true});
  const [controls,results]=pair.children.slice(-2);
  const [left,,right]=controls.children;
  assert.deepEqual(left.children.map(o=>o.value),['3','7','11']);
  assert.equal(right.value,'11');
  left.value='11';left.events.change();
  assert.equal(right.value,'3');
  assert.equal(results.children[0].children[1].textContent,months.find(m=>m.month===11).summary);
  assert.equal(results.children[0].children.at(-1).attrs['aria-controls'],'annual-example-month-11');
  assert.equal(compare([months[0],months[0]],{sample:true}),null);
});
test('paid comparisons link distinct months, keep their original actions and clear the topic on manual edits',()=>{
  const months=[1,4,8].map(month=>({month,theme:'주제 '+month,action:'실천 '+month}));
  const areas=[{title:'일',windows:[8,8,7,4].map(month=>({month,theme:'관심 '+month})),action:'분야 조언'}];
  let chosen;
  const pair=annualComparison()(months,{areas,go:m=>{chosen=m;}});
  const [topic,controls,results]=pair.children.slice(-3);
  const select=topic.children[0];
  select.selectedIndex=1;select.events.change();
  assert.equal(results.children[0].children[1].textContent,'실천 4');
  assert.equal(results.children[1].children[0].textContent,'관심 8');
  results.children[1].children.at(-1).events.click();
  assert.equal(chosen,8);
  assert.equal(results.children.at(-1).children[1].textContent,'분야 조언');
  controls.children[0].value='1';controls.children[0].events.change();
  assert.equal(select.selectedIndex,0);
  assert.equal(results.children.length,2);
  assert.equal(results.children[0].children[0].textContent,'주제 1');
});

test('a delayed example cannot push an already requested reading down the screen', () => {
  let callback;
  class IntersectionObserver {
    constructor(fn){callback=fn;}
    observe(){}
    disconnect(){}
  }
  const window={IntersectionObserver};
  vm.runInNewContext(fs.readFileSync(require.resolve('./report-pillar-guide.js'),'utf8'),{window,IntersectionObserver});
  const example={open:false};
  let readingVisible=false;
  window.TaekilReportGuide.openExampleWhenVisible(example,()=>!readingVisible);
  readingVisible=true;
  callback([{isIntersecting:true}]);
  assert.equal(example.open,false);
  window.TaekilReportGuide.openExampleWhenVisible(example);
  callback([{isIntersecting:true}]);
  assert.equal(example.open,true);
});
