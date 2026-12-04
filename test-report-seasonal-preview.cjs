const {test}=require('node:test');
const assert=require('node:assert/strict');
const {build}=require('./report-preview-stories');
const catalog=require('./featured-report-core');

// Confirmed mid-month pillars, the principal hidden stem, and the two day
// masters' ten gods. The browser test additionally runs the full calendar.
const months={3:['癸卯','乙'],6:['丙午','丁'],8:['戊申','庚'],11:['辛亥','壬']};
const stems=['癸','乙','丙','丁','戊','庚','辛','壬','己'];
const master={
  庚:['伤官','正财','七杀','正官','偏印','比肩','劫财','食神','正印'],
  甲:['正印','劫财','食神','伤官','偏财','七杀','正官','偏印','正财']
};
const util={SHI_SHEN:Object.fromEntries(Object.entries(master).flatMap(([day,gods])=>
  stems.map((stem,i)=>[day+stem,gods[i]])))};
const Solar={fromYmdHms(year,month,date,hour){
  assert.deepEqual([year,date,hour],[2027,15,12]);
  return {getLunar:()=>({getEightChar:()=>({getYear:()=>'丁未',getYearHideGan:()=>['己'],
    getMonth:()=>months[month][0],getMonthHideGan:()=>[months[month][1]]})})};
}};
function readings(id,choice,day='庚申',known=false){
  const context={known,day,pillars:{day,month:'丙辰',hour:'丁亥'},
    readings:[{term:'편관',family:'trust',natal:'丙辰',location:'월간'}]};
  return build(catalog.forId(id),context,choice,Solar,util).filter(entry=>entry.month);
}
test('only four seasonal dates are exposed and month, stem and principal hidden-stem labels match the day master',()=>{
  const a=readings('mujin',0),b=readings('mujin',0,'甲子');
  assert.deepEqual(a.map(x=>[x.month,x.pair,x.stemTerm,x.branchTerm]),[
    [3,'癸卯','상관','정재'],[6,'丙午','편관','정관'],[8,'戊申','편인','비견'],[11,'辛亥','겁재','식신']]);
  assert.deepEqual(b.map(x=>[x.stemTerm,x.branchTerm]),[['정인','겁재'],['식신','상관'],['편재','편관'],['정관','편인']]);
  assert.deepEqual(a[2].relation,{slot:'day',natal:'庚申',type:'같은 지지'});
  assert.deepEqual(b[1].relation,{slot:'day',natal:'甲子',type:'충'});
  assert(a.every(x=>x.relation?.slot!=='hour'));
});
test('each selected concern has four different, topic-specific reflections while calculations stay stable',()=>{
  const seen=new Set();
  for(const id of ['seohwa','dogyeom','mujin','ijun']){
    const reading=catalog.forId(id),base=readings(id,0);
    for(let i=0;i<reading.stories.length;i++){
      const result=readings(id,i);
      assert.deepEqual(result.map(x=>x.pair),base.map(x=>x.pair));
      for(const entry of result){
        assert.ok(entry.evidence.includes(entry.stemTerm)&&entry.evidence.includes(entry.branchTerm));
        assert.ok(entry.question?.length>20);
      }
      const personalQuestions=new Set([...result,...readings(id,i,'甲子')].map(entry=>entry.question));
      assert.equal(personalQuestions.size,5);
      for(const question of personalQuestions){assert(!seen.has(question));seen.add(question);}
    }
    assert(readings(id,99).every(x=>!x.question));
  }
  assert.equal(seen.size,55);
  assert.deepEqual(build(catalog.forId('mujin'),{},0,Solar,util),[]);
});
