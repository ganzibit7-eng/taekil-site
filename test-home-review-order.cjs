'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const source=fs.readFileSync(require.resolve('./report-review.js'),'utf8');
const helpers=source.slice(source.indexOf('function homeReviewQueue'),source.indexOf('class ReviewBoard'));
function setup(pivot,keys){
 const storage=new Map();
 const {homeReviewQueue,rotateHomeFirst}=Function('firebase','sessionStorage',helpers+';return {homeReviewQueue,rotateHomeFirst}')(
   {firestore:{FieldPath:{documentId:()=>'id'}}},{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)});
 const notices={
   doc:()=>({id:pivot}),
   orderBy(field){
     assert.equal(field,'id');
     let items=keys;
     return {
       startAt(k){items=items.filter(id=>id>=k);return this;},
       startAfter(doc){items=items.filter(id=>id>doc.id);return this;},
       endBefore(k){items=items.filter(id=>id<k);return this;},
       limit(n){assert(n<=9);items=items.slice(0,n);return this;},
       async get(){return {size:items.length,docs:items.map(id=>({id}))};}
     };
   }
 };
 const next=homeReviewQueue();
 return {next:()=>next(notices),rotateHomeFirst};
}
test('home rotates around an inclusive random pivot, with no missing or duplicate public keys',async()=>{
 for(const size of [0,1,2,3,4,8,9,10,18,23,100]){
   const keys=Array.from({length:size},(_,i)=>String(i).padStart(3,'0'));
   for(const pivot of ['','001','005','010','999']){
     const {next}=setup(pivot,keys);
     const seen=[];
     for(let i=0;i<=size+1;i++){
       const batch=await next();
       assert(batch.docs.length<=3);
       seen.push(...batch.docs.map(d=>d.id));
       batch.consume();
       if(batch.finished)break;
       assert(i<size+1);
     }
     assert.deepEqual(seen.sort(),keys);
   }
 }
});
test('reload avoids repeating the first visible review when there is another choice',()=>{
 const {rotateHomeFirst}=setup('0',[]);
 const rows=[{id:'a'},{id:'b'}];
 rotateHomeFirst([]);
 rotateHomeFirst(rows.slice(0,1));
 rotateHomeFirst(rows);
 assert.deepEqual(rows.map(r=>r.id),['b','a']);
});
test('public reviews link to product previews without expanding or starting a purchase',()=>{
  const map=source.slice(source.indexOf('const previewRoutes='),source.indexOf('function refs('));
  const routes=Function(map+';return previewRoutes')();
  assert.deepEqual(routes,{
    newyear:'newyear-example',seohwa:'topic-love',dogyeom:'topic-wealth',ijun:'topic-reunion',
    mujin:'topic-career',relationship:'relationship-report',moving:'moving',opening:'opening',date:'tool',eunwol:'eunwol'
  });
  const slide=source.slice(source.indexOf('function slide('),source.indexOf('function homeReviewQueue('));
  assert.ok(slide.includes("row.href='/#'+previewRoutes[data.topic]"));
  assert.doesNotMatch(slide,/전문 읽기|is-expanded|payment|checkout/);
  assert.ok(source.includes("if(moved&&event.detail)"));
});
