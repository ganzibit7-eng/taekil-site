// Render only a server-issued report. Never derive a purchase or request a new reading here.
(function(root){
  'use strict';
  function el(tag,text){
    const node=document.createElement(tag);
    if(text)node.textContent=text;
    return node;
  }
  function addRows(target,rows){
    const list=el('dl');
    for(const item of rows){
      if(!item?.label||!item.text)continue;
      const row=el('div'),detail=el('dd',item.text);
      if(item.basis)detail.append(el('small',item.basis));
      row.append(el('dt',item.label),detail);
      list.append(row);
    }
    target.append(list);
  }
  function append(target,brief,title){
    if(!brief?.rows?.length)return;
    const section=el('section');
    section.className='paid-brief';
    section.setAttribute('aria-label',title);
    section.append(el('h3',title));
    addRows(section,brief.rows);
    if(brief.note)section.append(el('aside',brief.note));
    if(brief.practice?.title&&brief.practice.rows?.length){
      const practice=el('details');
      practice.className='brief-practice';
      practice.append(el('summary',brief.practice.title));
      addRows(practice,brief.practice.rows);
      section.append(practice);
    }
    if(brief.history?.length){
      const detail=el('details');
      const years=brief.history;
      detail.append(el('summary',years.map(item=>item.label.slice(0,4)).join(' · ')+'년 돌아보기'),
        el('aside','매년 입춘 이후의 흐름으로 고른 질문이에요. 실제로 겪은 일과 맞는 부분만 확인해 보세요.'));
      addRows(detail,years);
      section.append(detail);
    }
    target.append(section);
    return section;
  }
  root.TaekilPaidBrief={append};
})(globalThis);
