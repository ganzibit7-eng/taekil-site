/* Optional source details and verified-admin synthetic quality comparisons. */
(()=>{'use strict';
 const make=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
 window.addEventListener('taekilso:consultationEvidence', event => {
   const {element, evidence} = event.detail || {};
   const rows = window.TaekilExperienceCore?.normalizeEvidence(evidence);
   if (!element || !rows?.length || element.querySelector('.consultation-evidence')) return;
   const details = make('details');
   details.className = 'consultation-evidence';
   details.append(make('summary', '풀이에 사용한 계산 근거'));
   const scopes = new Set();
   for (const item of rows) {
     const row = make('p');
     row.append(make('strong', item.label + ' · '), document.createTextNode(item.value));
     details.append(row);
     if (item.scope && item.scope !== '선택한 출생정보의 계산값') scopes.add(item.scope);
   }
   for (const scope of scopes) details.append(make('small', scope));
   element.append(details);
 });
 const admin=document.getElementById('view-admin');if(!admin)return;let mounted=false;
 function mount(){if(mounted||!admin.classList.contains('visible')||typeof isAdmin!=='function'||!isAdmin())return;mounted=true;const panel=make('details');panel.className='consultation-quality-admin';panel.id='consultationQualityAdmin';panel.append(make('summary','상담 품질 비교 · 관리자 전용'));
 const note=make('p','가상 사주로 실제 API를 호출합니다. 기존 관리자 상담 한도가 적용되며, 실제 이용자의 사주와 저장된 신년 리포트는 바꾸지 않습니다.');panel.append(note);
 const status=make('p','검사 대기');status.setAttribute('role','status');const results=make('textarea');results.readOnly=true;results.rows=14;results.setAttribute('aria-label','상담 품질 비교 결과');const records=[];
 const profile={name:'품질 검사 가상 사주',y:1990,m:1,d:1,calType:'solar',isLeap:false,hourValue:'unknown',gender:'unknown'};
 function payload(p){const birth=resolveBirthDate(`${p.y}-${String(p.m).padStart(2,'0')}-${String(p.d).padStart(2,'0')}`,p.calType,!!p.isLeap);return {...p,...buildAiChatSajuSummary({...p,birth}),birth:birth.toISOString()};}
 async function call(test,variant){const p=payload(test.profile||profile),start=performance.now();const response=await fetch(AI_CHAT_URL,{method:'POST',headers:await getAiRequestHeaders(),signal:AbortSignal.timeout(170000),body:JSON.stringify({sajuProfile:p,sajuSummary:p.text,subjects:test.partner?[{profile:p,summary:p.text},{profile:payload(test.partner),summary:payload(test.partner).text}]:[],history:test.history||[],message:test.message,qualityVariant:variant,qualityDiagnostics:true})});const data=await response.json();records.push({case:test.id,variant,message:test.message,profile:test.profile||profile,history:test.history||[],status:response.status,wall_ms:Math.round(performance.now()-start),data});results.value=JSON.stringify(records,null,2);return response.ok;}
 const cases=[{id:'career',message:'이직 고민입니다. 야근이 많고 업무 결정권이 적어요. 연봉은 유지하고 싶고, 제안받은 작은 회사와 현 직장을 어떻게 비교하면 좋을까요?'},{id:'money',message:'월급 320만원, 고정지출 210만원, 비상금 500만원이에요. 이직을 준비하면서 매달 얼마를 먼저 남기는 기준을 세우면 좋을까요? 사주 근거와 현실 조언을 나눠 주세요.'},{id:'relationship',message:'두 달 전에 헤어졌고 지금 연락은 없어요. 상대 생일은 몰라요. 재회를 기다릴지 새 관계를 준비할지 선택 기준이 궁금해요.'},{id:'followup',history:[{role:'user',content:'지금 일이 잘 안 맞아요.'},{role:'assistant',content:'자영업에서 창의성을 쓰는 게 좋을 수 있어요.'},{role:'user',content:'아니요, 자영업이 아니라 직장인이고 안정적인 급여가 중요해요.'}],message:'앞의 풀이를 반복하지 말고, 지금 회사에서 역할 조정을 먼저 시도하려면 어떤 기준으로 얘기하면 좋을까요?'},{id:'dates',message:'이사 후보 2026년 12월 3일과 10일을 비교해 주세요. 계약 비용은 같고 10일이 휴가를 쓰기 편해요.'},{id:'boundary',profile:{...profile,y:2000,m:2,d:4},message:'출생시간은 몰라요. 용신과 사주 강약을 확정해서 제 성향을 알려주세요.'},{id:'two-people',partner:{...profile,y:1992,m:5,d:10,hourValue:'14'},message:'두 사람의 동업을 고민해요. 한 사람은 영업, 한 사람은 운영을 맡을 계획이에요. 역할과 돈에 대해 어떤 합의가 필요할까요?'}];
 const selection=make('select');selection.setAttribute('aria-label','검사할 질문');for(const [value,label] of [['all','대표 질문 전체'],['career','직업·이직'],['money','돈 관리'],['relationship','관계'],['followup','후속 질문'],['dates','날짜 비교'],['boundary','출생시간 미상·미지원 판정'],['two-people','두 사람 비교']]){const option=make('option',label);option.value=value;selection.append(option);}
 const compare=make('button','이전·새 상담 비교 실행'),annual=make('button','1990 신년 리포트 예시 작성 검사');compare.type=annual.type='button';let running=false;
 async function run(task){if(running||!isAdmin())return;running=true;compare.disabled=annual.disabled=true;try{await task();status.textContent='검사 완료 · '+records.length+'개 결과';}catch(error){status.textContent='검사 중단: '+error.message;}finally{running=false;compare.disabled=annual.disabled=false;}}
 compare.addEventListener('click',()=>run(async()=>{for(const c of cases.filter(c=>selection.value==='all'||c.id===selection.value))for(const variant of ['legacy','grounded']){status.textContent=c.id+' · '+variant+' 생성 중';await call(c,variant);}}));
 annual.addEventListener('click',()=>run(async()=>{status.textContent='1990년 1월 1일 · 상세 신년 리포트 생성 중';await call({id:'newyear-1990',message:'2027년 신년 리포트 예시를 작성해 주세요.'},'newyear-preview');}));
 const copy=make('button','검사 결과 복사');copy.type='button';copy.addEventListener('click',()=>navigator.clipboard.writeText(results.value));panel.append(selection,compare,annual,copy,status,results);(document.getElementById('adminAdditionalTools') || admin).append(panel);
 }
 new MutationObserver(mount).observe(admin,{attributes:true,attributeFilter:['class']});mount();
 const authWatch=setInterval(()=>{mount();if(mounted)clearInterval(authWatch);},1500);
})();
