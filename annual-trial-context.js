(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TaekilAnnualTrialContext = factory();
})(globalThis, function () {
  'use strict';

  // The published campaign uses the same 2027 KST boundaries as the server's
  // newyear-calculation.js (lunar-javascript 1.7.5). Keep the public calendar
  // local so reopening a saved trial needs neither a CDN nor a generation call.
  const changes = [
    ['01-05T23:09:58', '소한', '辛丑'],
    ['02-04T10:46:18', '입춘', '壬寅'],
    ['03-06T04:39:33', '경칩', '癸卯'],
    ['04-05T09:17:31', '청명', '甲辰'],
    ['05-06T02:25:12', '입하', '乙巳'],
    ['06-06T06:25:48', '망종', '丙午'],
    ['07-07T16:37:03', '소서', '丁未'],
    ['08-08T02:26:46', '입추', '戊申'],
    ['09-08T05:28:28', '백로', '己酉'],
    ['10-08T21:17:06', '한로', '庚戌'],
    ['11-08T00:38:35', '입동', '辛亥'],
    ['12-07T17:37:41', '대설', '壬子']
  ];
  const stems = '甲乙丙丁戊己庚辛壬癸', branches = '子丑寅卯辰巳午未申酉戌亥';
  const stemNames = '갑을병정무기경신임계', branchNames = '자축인묘진사오미신유술해';
  const mainStems = '癸己甲乙戊丙丁己庚辛戊壬';
  const elements = '목화토금수';
  const tenGods = [
    ['비견','겁재'], ['식신','상관'], ['편재','정재'], ['편관','정관'], ['편인','정인']
  ];

  function relation(day, other) {
    const a = stems.indexOf(day), b = stems.indexOf(other);
    const phase = (Math.floor(b / 2) - Math.floor(a / 2) + 5) % 5;
    return tenGods[phase][(a + b) % 2];
  }
  function readPair(ganZhi) {
    if (typeof ganZhi !== 'string' || ganZhi.length !== 2) return null;
    const [stem,branch] = ganZhi;
    const a = stems.indexOf(stem), b = branches.indexOf(branch);
    if (a < 0 || b < 0 || a % 2 !== b % 2) return null;
    const stemName = stemNames[a], branchName = branchNames[b];
    return {ganZhi,stem,branch,name:stemName + branchName,stemName,branchName,stemElement:elements[Math.floor(a / 2)]};
  }
  function contactsFor(pillars, monthBranch) {
    const out = [];
    for (const [slot, {branch:natalBranch}] of Object.entries(pillars)) {
      const i = branches.indexOf(natalBranch), j = branches.indexOf(monthBranch);
      // 子丑, 寅亥, 卯戌, 辰酉, 巳申, 午未; opposite branches are six apart.
      let kind;
      if (i === j) kind = '같은 지지';
      else if ((i + j) % 12 === 1) kind = '육합';
      else if (Math.abs(i - j) === 6) kind = '충';
      if (kind) out.push({slot,kind,natalBranch,monthBranch});
    }
    return out;
  }
  function segment(from, untilExclusive, term, pair, yearGanZhi, pillars) {
    const parsed = readPair(pair), day = pillars.day.stem;
    const mainQi = mainStems[branches.indexOf(parsed.branch)];
    return {...parsed,from,untilExclusive,term,monthGanZhi:pair,yearGanZhi,yearStemRelation:relation(day,yearGanZhi[0]),
      relation:relation(day,parsed.stem),mainQi,mainQiRelation:relation(day,mainQi),
      contacts:contactsFor(pillars,parsed.branch),selected:false};
  }
  function matchesTimestamp(raw, expected) {
    if (typeof raw !== 'string') return false;
    const match = raw.match(/^(\d{4}-\d\d-\d\d)[ T](\d\d:\d\d)(:\d\d)?(?: KST|\+09:00)?$/);
    if (!match) return false;
    // Some historical display records use minute precision.
    return (match[1] + 'T' + match[2] + (match[3] || '')) === expected.slice(0, match[3] ? 19 : 16);
  }
  function monthStart(year, month) {
    return year + '-' + String(month).padStart(2, '0') + '-01T00:00:00+09:00';
  }
  function build(result) {
    const month = result?.month, saved = result?.period;
    if (!Number.isInteger(month) || month < 1 || month > 12 || !saved ||
        (result.year !== undefined && result.year !== 2027) || !result.pillars || !readPair(result.pillars.day)) return null;
    const dayStem = result.pillars.day[0], pillars = {};
    for (const slot of ['year','month','day','hour']) {
      if (!result.pillars[slot]) continue;
      const pair = readPair(result.pillars[slot]);
      if (!pair) return null;
      pillars[slot] = {...pair,relation:relation(dayStem,pair.stem)};
    }
    const [boundary, term, nextPair] = changes[month - 1];
    const transition = '2027-' + boundary + '+09:00';
    const previousPair = month === 1 ? '庚子' : changes[month - 2][2];
    const end = month === 12 ? monthStart(2028, 1) : monthStart(2027, month + 1);
    const periods = [
      segment(monthStart(2027, month),transition,null,previousPair,month <= 2 ? '丙午' : '丁未',pillars),
      segment(transition,end,term,nextPair,month === 1 ? '丙午' : '丁未',pillars)
    ];
    const selectedIndex = periods.findIndex(p => p.monthGanZhi === saved.monthGanZhi && p.yearGanZhi === saved.yearGanZhi &&
      matchesTimestamp(saved.from,p.from) && matchesTimestamp(saved.untilExclusive,p.untilExclusive));
    // If a saved edition used different rules, display its original text.
    if (selectedIndex < 0) return null;
    const selected = periods[selectedIndex];
    selected.selected = true;
    let evidenceSource = null;
    if (result.evidence === selected.relation) evidenceSource = '월간';
    else if (result.evidence === selected.mainQiRelation) evidenceSource = '월지 본기';
    return {year:2027,month,topic:result.topic,pillars,hasHour:!!pillars.hour,dayStem,
      dayStemName:pillars.day.stemName,dayElement:pillars.day.stemElement,periods,selectedIndex,
      evidence:evidenceSource ? result.evidence : null,evidenceSource};
  }
  return {build};
});
