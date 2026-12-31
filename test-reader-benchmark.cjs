'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');

function renderQuote(data){
  const fields={}, yes={}, no={}, requests=[];
  const dialog={
    setAttribute(){},querySelectorAll:()=>[yes,no],querySelector:selector=>fields[selector]??={},
    close(result){this.returnValue=result;this.onclose()},remove(){},showModal(){no.onclick()}
  };
  const ctx={window:{addEventListener(){},removeEventListener(){}},document:{body:{append(){}},createElement:()=>dialog}};
  vm.runInNewContext(fs.readFileSync(require.resolve('./account-report-client.js'),'utf8'),ctx);
  const response=ctx.window.TaekilAccountReport.withDiscount(9900,async req=>{
    requests.push(req);return data;
  },()=>true,'2027 신년운세');
  return {response,fields,yes,requests};
}

test('discount confirmation shows the selected report and real payable price, dismissing places no order',async()=>{
  for(const amount of [1000,2000]){
    const price=9900-amount;
    const {response,fields,yes,requests}=renderQuote({state:'next-discount',amount,price});
    assert.equal(await response,null);
    assert.equal(fields['.order-book'].textContent,'2027 신년운세');
    assert.equal(fields['.order-list'].textContent,'9,900원');
    assert.equal(fields['.order-saving'].textContent,'−'+amount.toLocaleString('ko-KR')+'원');
    assert.equal(fields['.order-total'].textContent,price.toLocaleString('ko-KR')+'원');
    assert.ok(yes.textContent.includes(fields['.order-total'].textContent));
    assert.equal(requests.length,1);
    assert.equal(requests[0].discountConfirmed,undefined);
  }
});

test('held coupon is never displayed as savings on another order',async()=>{
  const {response,fields,yes}=renderQuote({state:'discount-held',amount:2000,heldOrderId:'other',price:9900});
  await response;
  assert.equal(fields['.order-saving'].textContent,'0원');
  assert.equal(fields['.order-total'].textContent,'9,900원');
  assert.match(yes.textContent,/정가 9,900원/);
});

test('malformed quotes fail before rendering any payable amount',async()=>{
  for(const price of ['7900',null,7900.1,9900,0]){
    const {response,fields}=renderQuote({state:'next-discount',amount:2000,price});
    await assert.rejects(response,/할인 금액/);
    assert.deepEqual(fields,{});
  }
});

test('all ten report galleries show one distinct illustration in text and four noninteractive pages',()=>{
  const ctx={window:{},document:{
    createTextNode:text=>({textContent:text}),
    createElement:tag=>({tag,children:[],dataset:{},attrs:{},setAttribute(k,v){this.attrs[k]=v;},getAttribute(k){return this.attrs[k];},append(...nodes){this.children.push(...nodes)}})
  }};
  vm.runInNewContext(fs.readFileSync(require.resolve('./report-purchase-folios.js'),'utf8'),ctx);
  const passages=new Set();
  for(const key of ['newyear','seohwa','dogyeom','mujin','ijun','eunwol','relationship','moving','opening','date']){
    const gallery=ctx.window.TaekilPurchaseFolios(key);
    const all=parent=>[parent,...(parent.children||[]).flatMap(all)];
    const group=tag=>all(gallery).filter(n=>n.tag===tag);
    assert.equal(group('blockquote').length,1);
    const passage=group('blockquote')[0].textContent;
    if(key==='newyear')assert.equal(passage,require('./content/newyear-example-1990.json').report.seasons[0].action);
    passages.add(passage);
    assert.equal(group('report-reviews')[0].dataset.topic,key);
    if(key!=='newyear'){
      const buttons=group('button');
      assert.ok(buttons.every(b=>b.type==='button'));
      const tabs=buttons.filter(b=>b.className==='journey-tab'),toggle=buttons.find(b=>b.className==='journey-more');
      assert.equal(tabs.length,3);
      const snippets=new Set();
      for(const tab of tabs){
        tab.onclick();
        const short=group('blockquote')[0].textContent;
        snippets.add(short);
        toggle.onclick();
        assert.ok(group('blockquote')[0].textContent.startsWith(short+'\n\n'));
        toggle.onclick();
        assert.equal(group('blockquote')[0].textContent,short);
      }
      assert.equal(snippets.size,3);
    }
    const pages=group('ul')[0].children;
    assert.equal(pages.length,4);
    for(const page of pages){
      const frame=page.children[0];
      assert.equal(frame.tag,'span');
      assert.equal(frame.children[0].tag,'img');
      assert.ok(frame.children[0].src.startsWith('/assets/purchase-folios/'+key+'-'));
    }
    assert.equal(group('details')[0].children.at(-1).href,'mailto:contact@taekilso.com');
  }
  assert.equal(passages.size,10);
});
