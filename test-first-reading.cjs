const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const clock=require('./birth-time-range.js');

function render(time, pillars, day='甲寅'){
  const nodes=[];
  const document={
    createElement(tag){
      const item={tag,style:{},children:[],ownerDocument:document,
        append(...parts){this.children.push(...parts)},
        replaceChildren(...parts){this.children=parts},
        addEventListener(event,fn){this[event]=fn},
        querySelector(sel){return fields[sel]||null},
        setAttribute(k,v){this[k]=v}
      };
      nodes.push(item);
      return item;
    },
    getElementById(){return modal}
  };
  const fields=Object.fromEntries(['[data-insight-form]','.saju-insight-box','#sajuInsightResult','#insightHour','.saju-insight-result']
    .map(s=>[s,document.createElement('div')]));
  const modal=document.createElement('div');
  const window={addEventListener(){},TaekilBirthTime:clock,TaekilSeohwaReading:{
    timeSlots(date,hour){
      window.input=[date,hour];
      if(!pillars)throw Error('offline');
      return {pillars};
    }
  }};
  const ctx=vm.createContext({window,document,CHEONGAN:'갑을병정무기경신임계',JIJI:'자축인묘진사오미신유술해',
    CHEONGAN_HANJA:'甲乙丙丁戊己庚辛壬癸',JIJI_HANJA:'子丑寅卯辰巳午未申酉戌亥'});
  for(const script of ['report-pillar-guide.js','first-reading.js'])vm.runInContext(fs.readFileSync(script,'utf8'),ctx);
  fields['#insightHour'].value=time;
  const snapshot=Object.freeze({birthDate:'1993-02-02',day});
  assert.ok(window.TaekilFirstReading.mount({y:1993,m:1,d:11,calType:'lunar'},snapshot));
  assert.deepEqual(window.input,[snapshot.birthDate,time]);
  const get=cls=>nodes.find(n=>n.className===cls);
  return {
    labels:get('first-pillars').children.map(c=>c.children.at(-1).textContent),
    introduction:get('first-introduction').textContent,
    dayStem:get('first-day-stem').textContent,
    reasons:get('first-tabs').children.map(tab=>{
      tab.click();
      const reason=get('first-detail').children.at(-1);
      const read=n=>typeof n==='string'?n:n.textContent||n.children.map(read).join('');
      return read(reason);
    }),
    total:get('first-tones').children.reduce((sum,t)=>sum+Number(t.children[1].split(' ')[1]),0),
    topics:get('first-tabs').children.map(tab=>{tab.click();return get('first-detail').children[1].textContent})
  };
}

test('first reading uses resolved solar date and selected time, with four distinct topics',()=>{
  const result=render('range-6',{year:'壬申',month:'癸丑',day:'甲寅',hour:'庚午'});
  assert.deepEqual(result.labels,['임신','계축','갑인','경오']);
  assert.equal(result.total,8);
  assert.equal(new Set(result.topics).size,4);
});

test('first reading counts only chart entries confirmed by the existing calendar',()=>{
  assert.equal(render('unknown',{year:'壬申',month:'癸丑'}).total,6);
  assert.deepEqual(render('unknown',{day:'丙辰'},'丙辰').labels,['경계','경계','병진','모름']);
  assert.deepEqual(render('range-0',null).labels,['미확인','미확인','갑인','미확인']);
});

test('confirmed birth season changes the opening without changing the day or the subject',()=>{
  const data={year:'壬申',day:'甲寅',hour:'庚午'};
  const samples=['甲寅','丁巳','庚申','癸丑'].map(month=>render('range-6',{...data,month}));
  assert.equal(new Set(samples.map(r=>r.introduction)).size,4);
  for(const [i,reading] of samples.entries()){
    assert.equal(reading.dayStem,'甲');
    assert.equal(new Set(reading.reasons).size,4);
    for(const reason of reading.reasons){
      assert.match(reason,/일주 윗글자 갑\(甲\)/);
      assert.ok(reason.includes(['봄','여름','가을','겨울'][i]));
    }
  }
});

test('incomplete chart or unknown time does not manufacture a birth season',()=>{
  const fallback=render('unknown',null);
  for(const r of [
    render('unknown',{year:'壬申',day:'甲寅',month:'丁巳'}),
    render('range-4',{year:'壬申',day:'甲寅',hour:'戊辰'}),
    render('23',{year:'壬申',month:'癸丑',day:'甲寅'})
  ]){
    assert.equal(r.introduction,fallback.introduction);
    assert.doesNotMatch(r.reasons.join(''),/월주|undefined/);
  }
});
