const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const read=f=>fs.readFileSync(f,'utf8');
const html=read('index.html');

test('home ranks all five existing covers together, keeps ties, never ranks incomplete results',async()=>{
  const fragment=read('src/home/home.fragment');
  const names=Array.from(fragment.matchAll(/cover-visit-count" data-report-visit-count="(\w+)"/g),m=>m[1]);
  assert.equal(names.length,5);
  assert(fragment.indexOf('daily-opening')>fragment.lastIndexOf('cover-visit-count'));
  const cards=names.map(key=>{
    const link={dataset:{},label:key,getAttribute(){return this.label},setAttribute(k,v){this.label=v}};
    return {dataset:{reportVisitCount:key},closest:()=>link,removeAttribute(){},replaceChildren(...nodes){this.textContent=nodes.map(n=>n.textContent).join(' ');}};
  });
  let refresh,now=0,counts;
  const document={createElement(){return {}},addEventListener(_,fn){refresh=fn},querySelectorAll(selector){return selector.startsWith('#homeDirectory')?cards:[]}};
  const src=read('consultation-stories.js').split('  const stories =')[0]+read('consultation-stories.js').match(/  function make\([^]*?\n  }/)[0]+'})();';
  vm.runInNewContext(src,{document,window:{TaekilConsultationPersonas:{}},AI_CHAT_URL:'/api/ai-chat',
    Date:{now:()=>now},fetch:async()=>({ok:true,json:()=>counts})});
  const visit=async values=>{
    now+=31000;
    counts=Object.fromEntries(values.map((n,i)=>[names[i],n]));
    refresh();
    await new Promise(resolve=>setImmediate(resolve));
  };
  await visit([32,40,40,10,22]);
  assert.deepEqual(cards.map(x=>x.textContent),['인기 3위','인기 1위','인기 1위','인기 5위','인기 4위']);
  assert.deepEqual(cards.map(x=>x.dataset.rank),['3','1','1','5','4']);
  await visit([5,4,3,2,1]);
  assert.deepEqual(cards.map(x=>x.textContent),[1,2,3,4,5].map(i=>'인기 '+i+'위'));
  await visit([30,50,20,10]);
  assert(cards.every(card=>card.hidden&&card.dataset.rank===undefined&&card.textContent===''&&card.closest().label===card.dataset.reportVisitCount));
});
