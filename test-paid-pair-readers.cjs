const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const decision = require('./report-decision-core');
const dates = require('./content/date-report-example.json');
const relationship = require('./content/relationship-report-example.json');

// Exercise the same small DOM-building functions used by the sample and saved-report readers.
function readFunction(file, name) {
  const source = fs.readFileSync(require.resolve(file), 'utf8');
  const start = source.indexOf('  function ' + name + '(');
  assert.notEqual(start, -1);
  return source.slice(start, source.indexOf('\n  }', start) + 4);
}
function element(tag, text = '', className) {
  return {
    tag, className, textContent:text, children:[], events:{},
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children=nodes; },
    addEventListener(name, action) { this.events[name]=action; },
    setAttribute(name, value) { this[name]=value; },
    appendTag(name) { const child=element(name); this.append(child); return child; },
    createTHead() { return this.appendTag('thead'); },
    createTBody() { return this.appendTag('tbody'); },
    insertRow() { return this.appendTag('tr'); }
  };
}
function find(root, test) {
  if (test(root)) return root;
  for (const child of root.children) { const match = find(child, test); if (match) return match; }
}
const env = {
  decision, node:element, el:element, dayLabel:v=>v,
  weekdayFormat:new Intl.DateTimeFormat('ko-KR',{weekday:'long',timeZone:'UTC'}),
  action(text,handler,className) {const button=element('button',text,className);button.events.click=handler;return button;}
};
vm.runInNewContext(readFunction('./date-report','moveToReading') + readFunction('./date-report','decisionCard') + readFunction('./relationship-report','pillarComparison'),env);
const rows = table=>find(table,n=>n.tag==='tbody').children.map(r=>r.children.map(c=>c.textContent));

test('picking a different date refreshes compared factors, jump destination and the comparison summary', () => {
  const selected = [];
  const headings = new Map(dates.candidates.map(c=>[c.day,{focus(){},scrollIntoView(){selected.push(c.day);}}]));
  const view = env.decisionCard(dates,headings);
  const result = ()=>find(view,n=>n.className==='date-report-compare-results');
  assert.deepEqual(rows(result())[0],['비교 점수','93점','80점']);
  const select = find(view,n=>n.tag==='select');
  select.value = dates.candidates[2].day;
  select.events.change();
  assert.deepEqual(rows(result()).slice(0,3), [
    ['비교 점수','93점','32점'],['본인 오행','상생','상생'],['상대방 오행','같은 기운','상극']
  ]);
  assert.match(view.children[1].textContent,/5월 29일/);
  assert.doesNotMatch(view.children[1].textContent,/13점/);
  find(result(),n=>n.className==='date-report-day-jumps').children[1].events.click();
  assert.deepEqual(selected,[dates.candidates[2].day]);
});

test('any two available dates can be compared when the leading date is unavailable', () => {
  const candidates=[...dates.candidates,...['2028-02-29','2028-03-01'].map(day=>({...dates.candidates[2],day}))];
  const view=env.decisionCard({...dates,candidates},new Map());
  const select=find(view,n=>n.tag==='select');
  assert.equal(select.children.length,10);
  assert.equal(new Set(select.children.map(option=>option.value)).size,10);
  for(const option of select.children){
    select.value=option.value;
    select.events.change();
    const [first,second]=option.value.includes('/')?option.value.split('/'):[candidates[0].day,option.value];
    const actions=find(view,n=>n.className==='date-report-day-jumps');
    assert.deepEqual(actions.children.map(b=>b['aria-label']),[first+' 풀이로 이동',second+' 풀이로 이동']);
    assert.deepEqual(rows(view)[0].slice(1),[first,second].map(d=>candidates.find(c=>c.day===d).points+'점'));
  }
  assert.match(view.children[1].textContent,/3월 1일을 고르면 2월 29일보다 1일 늦어져요/);
});

test('one-person tied cross-year comparisons distinguish the dates without adding a partner', () => {
  const candidates=['2027-01-03','2028-01-03'].map(day=>({...dates.candidates[0],day,people:[dates.candidates[0].people[0]]}));
  const view=env.decisionCard({...dates,candidates,summary:'두 후보의 점수가 같아요.'},new Map());
  const result=find(view,n=>n.className==='date-report-compare-results');
  assert.deepEqual(rows(result).map(row=>row[0]),['비교 점수','본인 오행','행사 가점','손없는 날 가점']);
  assert.deepEqual(find(view,n=>n.className==='date-report-day-jumps').children.map(b=>b.textContent),['2027년 1월 3일 풀이','2028년 1월 3일 풀이']);
  assert.ok(find(view,n=>n.textContent.includes('표시 점수가 같아요')));
});

test('relationship rows keep each person’s stem, branch and day pillar in the same named column', () => {
  for (const people of [relationship.people, [...relationship.people].reverse()]) {
    const view = env.pillarComparison({...relationship,people});
    assert.deepEqual(rows(view),[
      ['태어난 날',...people.map(p=>p.day+' ('+p.hanja+')')],
      ['의견을 꺼낼 때',...people.map(p=>p.stem+' 기운')],
      ['일상에서 맞추는 속도',...people.map(p=>p.branch+' 기운')]
    ]);
  }
});
