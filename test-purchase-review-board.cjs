'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const read=file=>fs.readFileSync(require.resolve('./'+file),'utf8');
class Stub extends EventTarget {
  constructor(tag){super();this.tag=tag;this.children=[];this.dataset={};this.attrs={};this.isConnected=true;}
  setAttribute(k,v){this.attrs[k]=v}
  hasAttribute(k){return k in this.attrs}
  removeAttribute(k){delete this.attrs[k]}
  append(...items){this.children.push(...items)}
  prepend(...items){this.children.unshift(...items)}
  replaceChildren(...items){this.children=items}
  get childElementCount(){return this.children.length}
  querySelector(selector){
    const [first,...rest]=selector.split(' ');
    const match=this.children.find(x=>x.tag===first);
    return rest.length?match.querySelector(rest.join(' ')):match;
  }
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function fixture(){
  const seen=[],options={};
  let Board,timeout;
  const context={
    window:{},document:{getElementById:()=>null,createElement:t=>new Stub(t),createTextNode:t=>({textContent:t})},
    customElements:{define(name,b){Board=b}},EventTarget,HTMLElement:Stub,
    setTimeout:fn=>{timeout=fn;return 1},clearTimeout:()=>{},
    db:{collection:name=>({doc:id=>({
      collection:key=>({orderBy:(field,order)=>({limit:n=>({get:async arg=>{
        seen.push([name,id,key,field,order,n,arg.source]);
        if(options.error)throw Error('offline');
        if(options.slow)await options.slow;
        const docs=(options.ids||['active','wrong','removed']).map(id=>({id,data:()=>({at:null})}));
        return {docs,size:docs.length};
      }})})}),
      get:async arg=>{
        seen.push([name,id,arg.source]);
        if(id==='removed')throw Object.assign(Error('withdrawn'),{code:'permission-denied'});
        return {data:()=>({topic:id==='wrong'?'other':options.topic,rating:4,alias:'가••',text:'가상 검증용 문장'})};
      }
    })})}
  };
  // Isolate the observer and data path from scrolling/animation APIs.
  const source=read('report-review.js');
  vm.runInNewContext(source.slice(0,source.indexOf('function readingRail('))+
    'function readingRail(w,l){l.className="review-slides";return {measure(){}}}\n'+
    source.slice(source.indexOf('function slide(')),context);
  vm.runInNewContext(read('report-purchase-folios.js'),context);
  return {options,seen,expire:()=>timeout(),build(topic){
    const gallery=context.window.TaekilPurchaseFolios(topic);
    const board=new Board();
    board.dataset.topic=gallery.querySelector('report-reviews').dataset.topic;
    options.topic=topic;
    board.connectedCallback();
    return board;
  }};
}
test('purchase pages request only their own published board and render non-link reviews',async()=>{
  for(const topic of ['newyear','seohwa','dogyeom','mujin','ijun','eunwol','relationship','moving','opening','date']){
    const {build,seen}=fixture(),board=build(topic);
    assert.ok(board.hasAttribute('data-pending'));
    await flush();
    assert.deepEqual(seen[0],['reviewBoards',topic,'notices','at','desc',4,'server']);
    assert.ok(seen.slice(1).every(r=>r[0]==='reviewCopies'&&r[2]==='server'));
    const list=board.querySelector('div');
    assert.equal(list.childElementCount,1);
    assert.equal(list.children[0].tag,'article');
    assert.equal(list.children[0].href,undefined);
    board.disconnectedCallback();
  }
});
test('empty and withdrawn reviews leave no placeholder or unrelated review',async()=>{
  const {build,options}=fixture();options.ids=['removed','wrong'];
  const board=build('opening');await flush();
  assert.equal(board.childElementCount,0);
  assert.equal(board.hasAttribute('data-ready'),false);
  assert.equal(board.hasAttribute('data-pending'),false);
});
test('offline board retries and slow reads cannot replace new results',async()=>{
  const {build,options,expire}=fixture();options.error=true;
  const board=build('newyear');await flush();
  assert.ok(board.hasAttribute('data-unavailable'));
  options.error=false;
  let resume;options.slow=new Promise(resolve=>resume=resolve);
  board.querySelector('button').dispatchEvent(new Event('click'));
  assert.ok(board.hasAttribute('data-pending'));
  expire();
  assert.ok(board.hasAttribute('data-unavailable'));
  options.slow=null;
  board.querySelector('button').dispatchEvent(new Event('click'));
  await flush();
  const rows=board.querySelector('div');assert.equal(rows.childElementCount,1);
  resume();await flush();
  assert.equal(board.querySelector('div'),rows);
  assert.ok(!board.hasAttribute('data-unavailable'));
});
