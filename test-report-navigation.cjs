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
