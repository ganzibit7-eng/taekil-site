const test = require('node:test');
const assert = require('node:assert/strict');
const {build} = require('./annual-trial-context.js');

// Shapes and KST timestamps follow the saved trial from the 2027 API.
const july = {year:2027,month:7,topic:'연애·결혼',pillars:{year:'甲戌',month:'庚午',day:'壬申',hour:'乙巳'},
  evidence:'정재',period:{from:'2027-07-07 16:37:03 KST',untilExclusive:'2027-08-01 00:00:00 KST',monthGanZhi:'丁未',yearGanZhi:'丁未'}};

test('a saved July result gains both monthly positions without changing its selected window', () => {
  const original = structuredClone(july);
  const data = build(july);
  assert.deepEqual(july,original);
  assert.equal(data.selectedIndex,1);
  assert.equal(data.pillars.day.name,'임신');
  assert.equal(data.pillars.month.relation,'편인');
  assert.deepEqual(data.periods.map(p => [p.monthGanZhi,p.relation,p.term,p.selected]),[
    ['丙午','편재',null,false],['丁未','정재','소서',true]
  ]);
  assert.equal(data.periods[0].untilExclusive,'2027-07-07T16:37:03+09:00');
  assert.equal(data.periods[0].untilExclusive,data.periods[1].from);
  assert.equal(data.periods[1].mainQiRelation,'정관');
  assert.equal(data.evidenceSource,'월간');
  assert.ok(data.periods[1].contacts.some(c => c.slot === 'month' && c.kind === '육합'));
  assert.equal(build({...july,evidence:'정관'}).evidenceSource,'월지 본기');
  assert.equal(build({...july,evidence:'편재'}).evidence,null);
});

test('January and early February keep the preceding solar year until the exact February boundary', () => {
  const jan = build({...july,month:1,period:{
    from:'2027-01-01T00:00',untilExclusive:'2027-01-05T23:09',monthGanZhi:'庚子',yearGanZhi:'丙午'
  }});
  assert.equal(jan.selectedIndex,0);
  assert.equal(jan.periods[1].from,'2027-01-05T23:09:58+09:00');
  assert.deepEqual(jan.periods.map(p => p.yearGanZhi),['丙午','丙午']);
  assert.deepEqual(jan.periods.map(p => p.yearStemRelation),['편재','편재']);
  const feb = build({year:2027,month:2,topic:'수입·자산',pillars:{day:'庚子'},evidence:'식신',period:{
    from:'2027-02-04 10:46:18 KST',untilExclusive:'2027-03-01 00:00:00 KST',monthGanZhi:'壬寅',yearGanZhi:'丁未'
  }});
  assert.deepEqual(feb.periods.map(p => p.yearGanZhi),['丙午','丁未']);
  assert.deepEqual(feb.periods.map(p => p.yearStemRelation),['편관','정관']);
  assert.equal(feb.hasHour,false);
  assert.deepEqual(Object.keys(feb.pillars),['day']);
  assert.deepEqual(feb.periods[0].contacts,[{slot:'day',kind:'육합',natalBranch:'子',monthBranch:'丑'}]);
});

test('incomplete or conflicting saved data cannot lead to an invented extension', () => {
  for (const overrides of [
    {year:2028}, {month:13}, {pillars:{}}, {pillars:{day:'甲丑'}}, {period:null},
    {period:{...july.period,yearGanZhi:'丙午'}}, {period:{...july.period,monthGanZhi:'丙午'}},
    {period:{...july.period,from:'2027-07-07 16:37:02 KST'}}, {period:{...july.period,untilExclusive:'2027-08-02T00:00'}}
  ]) assert.equal(build({...july,...overrides}),null);
});
