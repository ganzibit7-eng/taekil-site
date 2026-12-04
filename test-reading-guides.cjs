const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const calendar = read('src/home/saju-calendar.js').split('function scoreDate')[0];

test('Every date on the 2027 moving calendar matches the Korean lunar day used by the calculator', () => {
  const lunarInfo = vm.runInNewContext('Array.prototype.findLast = undefined;\n' + calendar + '\ngetLunarInfo', {renderTodayGanji() {}});
  const page = read('son-eomneun-nal-2027/index.html');
  const published = [...page.matchAll(/<li( data-weekend)?><time datetime="(2027-[\d-]+)">[^<]+<span>[^<]+<\/span><\/time><small>음력 \d+\.(\d+)<\/small>/g)];
  const dangi = new Intl.DateTimeFormat('ko-KR-u-ca-dangi', {day:'numeric', timeZone:'UTC'});
  const expected = [];
  for (let i = 1; i <= 365; i++) {
    const date = new Date(2027, 0, i, 12);
    const utc = new Date(Date.UTC(2027, 0, i, 12));
    const day = Number(dangi.formatToParts(utc).find(p => p.type === 'day').value);
    const result = lunarInfo(date);
    assert.equal(result.lunarDay, day, utc.toISOString());
    assert.equal(result.isSonEomneun, [9,10,19,20,29,30].includes(day));
    if (result.isSonEomneun) expected.push([utc.toISOString().slice(0,10), day, [0,6].includes(utc.getUTCDay())]);
  }
  assert.deepEqual(published.map(([,weekend,date,day])=>[date,Number(day),Boolean(weekend)]), expected);
  assert.equal(expected.length,68);
  assert.equal(expected.filter(row=>row[2]).length,17);
});

test('All twelve branches have a defined chart element, including 戌 and 亥', () => {
  const context = {window:{}, renderTodayGanji() {}};
  vm.runInNewContext(calendar + '\n' + read('report-pillar-guide.js'), context);
  const readPillar = context.window.TaekilReportGuide.readGanZhi;
  const elements = Array.from('子丑寅卯辰巳午未申酉戌亥', branch => readPillar('甲'+branch).branchElement);
  assert.equal(elements.join(''), '수토목목토화화토금금토수');
});

test('paid chapter evidence reads saved stem and hidden stem positions in Korean', () => {
  const context = {window:{},renderTodayGanji() {}};
  vm.runInNewContext(calendar + '\n' + read('report-pillar-guide.js'),context);
  const {basisLine} = context.window.TaekilReportGuide;
  assert.match(basisLine({natal:'丙辰',location:'월간',term:'편관'}), /태어난 달.*병진\(丙辰\).*윗글자 병\(丙\).*편관/);
  assert.match(basisLine({natal:'丙辰',location:'월지 지장간 戊',term:'편인'}), /아랫글자에 담긴 무\(戊\).*편인/);
  assert.equal(basisLine({location:'이전 기록의 근거'}),'이전 기록의 근거');
  assert.equal(basisLine(null),'');
});
