// Local reading. Use the same day stem, hidden stem and solar term convention as relationship-report-periods.
(function(root){
const stars={
 比肩:['비견','나란히 뛰는 동료','자기 몫을 끝까지 해내는 사람과 짝을 지으세요.','상대가 먼저 만든 초안을 보면 내 계획의 빈칸이 빨리 보입니다.','말없이 대신 끝내 주면 다음에도 그 몫이 남아요.','각자 한 장씩 써 와서 바꿔 읽을까요?','역할을 나누기','같은 일을 해 본 사람에게 걸린 시간을 물어보세요.'],
 劫财:['겁재','사람을 모으는 기획자','혼자 모으기 어려운 사람을 한자리에 불러 줄 이가 귀합니다.','판을 넓히는 힘은 좋지만 사람마다 기대하는 대가가 달라요.','소개 한 번과 계속 맡을 일을 섞지 마세요.','누구를 소개해 주실 수 있는지 먼저 알려 주실래요?','기여를 구분하기','둘이 함께 얻은 성과를 어떻게 나눌지 먼저 적으세요.'],
 食神:['식신','과정을 보여 주는 장인','손이 익을 때까지 곁에서 한 번 더 보여 줄 사람을 찾으세요.','완성품만 보면 중간에 들인 시간과 수고가 빠집니다.','익숙해졌다는 이유로 무료 부탁까지 떠안기 쉬워요.','처음부터 한 번만 천천히 보여 주실래요?','직접 해 보기','한 번에 하나씩 따라 해 보고 막히는 순서를 표시하세요.'],
 伤官:['상관','불편한 질문을 건네는 편집자','내 방식의 허점을 정확히 한 군데 짚는 말을 붙잡으세요.','다른 관점을 만나야 늘 하던 방식을 고칠 실마리가 생겨요.','공개된 자리에서 곧바로 반박하면 필요한 뒷말을 놓칩니다.','한 군데만 고친다면 어디부터 손대시겠어요?','다시 써 보기','초안을 고치기 전에 상대가 어디서 멈춰 읽었는지 물으세요.'],
 偏财:['편재','다른 길을 아는 연결자','늘 만나던 사람 밖에서 실제 일감을 연결해 줄 이를 찾으세요.','여러 선택지를 비교해야 제안의 값이 보입니다.','소개가 곧 보증이라고 믿고 비용부터 내지 마세요.','실제로 맡아 본 분과 직접 이야기해도 될까요?','소개받기','새 제안은 작게 한 번 시험할 방법부터 찾으세요.'],
 正财:['정재','정산에 밝은 실무자','쓰는 시간과 남는 돈을 함께 계산해 주는 사람을 곁에 두세요.','작은 비용을 빠짐없이 셀 때 오래 이어 갈 조건이 드러납니다.','친한 사이일수록 정산을 나중으로 미루기 쉬워요.','다시 할 때도 이 조건이면 괜찮을까요?','조건 맞추기','교통비와 준비 시간까지 넣어 한 번 더 계산하세요.'],
 七杀:['편관','급할 때 순서를 세우는 사람','당장 멈춰도 되는 일부터 골라 줄 이가 귀합니다.','마감이 가까울수록 중요한 일과 시끄러운 일이 뒤섞여요.','남의 급한 사정까지 내 마감으로 받지 마세요.','오늘 꼭 필요한 한 가지가 뭔가요?','순서 정하기','가장 늦춰도 되는 약속 하나를 골라 시간을 되찾으세요.'],
 正官:['정관','기준을 밝혀 주는 선배','누가 어떤 기준으로 결정하는지 아는 사람을 만나세요.','평가하는 사람이 실제로 보는 항목을 알아야 힘을 쓸 곳이 분명해져요.','권한이 없는 사람의 확답만 듣고 움직이지 마세요.','마지막에 누가 어떤 기준으로 확인하나요?','기준 확인하기','최종 결정권자와 승인 절차를 짧은 글로 받아 두세요.'],
 偏印:['편인','다르게 읽는 관찰자','남들이 넘긴 단서에 오래 눈을 두는 사람을 찾으세요.','익숙한 해석 밖의 예외 하나가 막힌 문제를 풉니다.','가능성만 모으다 시도할 때를 놓치지 마세요.','이 설명이 맞지 않았던 경우도 있었나요?','예외 찾기','반대 사례 하나를 구해 내 판단과 맞춰 보세요.'],
 正印:['정인','경험을 꺼내 주는 안내자','직접 겪은 일을 기록으로 남겨 둔 사람에게 먼저 물으세요.','한 번 실패하고 고친 과정에는 처음 듣는 조언보다 쓸 만한 단서가 많아요.','예전 성공담을 지금 조건에 그대로 옮기지 마세요.','그때 처음 계획에서 무엇을 바꾸셨어요?','기록 빌리기','지난번에 사용한 양식과 지금 요구하는 항목을 대조하세요.']
};
const scenes=[
 ['일과 진로','새 일을 제안받았을 때','소개한 사람이 내 이름을 누구에게 어떤 역할로 전했는지부터 확인하세요.','같이 일하자는 말에 설레도 첫날 내가 맡을 일 하나가 떠오르지 않으면 더 물어야 해요.','처음 한 달, 무엇을 완성하면 제 역할을 다한 걸까요?'],
 ['돈과 거래','함께 비용을 부담할 때','누가 먼저 내고 언제 정산할지 정하세요. 금액이 작을 때 합의하는 편이 더 쉽습니다.','수익을 반으로 나눠도 취소 비용을 한쪽이 다 떠안으면 같은 몫이 아니에요.','일이 취소되면 이미 쓴 비용은 어떻게 나눌까요?'],
 ['친구와 가까운 사이','가까운 사람이 고민을 꺼낼 때','얘기를 들어 달라는 건지 대신 나서 달라는 건지 구분하세요.','내가 먼저 해결하겠다고 나서면 다음에는 부탁을 받기도 전에 책임부터 느끼게 돼요.','오늘은 들어 주면 될까, 같이 방법을 찾아볼까?']
];
function readChart(ymd,cal,time,topic){
 if(!/^\d{8}$/.test(ymd))throw Error('생년월일을 숫자 여덟 자리로 입력해 주세요.');
 const y=+ymd.slice(0,4),m=+ymd.slice(4,6),d=+ymd.slice(6),[h,i]=(time||'12:00').split(':').map(Number);
 let date;
 try{
  if(y<1900||y>new Date().getFullYear()||!m||!d)throw Error();
  date=cal?Lunar.fromYmdHms(y,cal===2?-m:m,d,h,i,0).getSolar():Solar.fromYmdHms(y,m,d,h,i,0);
  if(!cal&&new Date(Date.UTC(y,m-1,d)).toISOString().slice(0,10).replaceAll('-','')!==ymd)throw Error();
 }catch{throw Error('달력과 생년월일을 확인해 주세요. 윤달은 해당하는 달에만 선택할 수 있어요.');}
 const limit=new Date();limit.setFullYear(limit.getFullYear()-14);
 if(+date.toYmd().replaceAll('-','')>limit.getFullYear()*10000+(limit.getMonth()+1)*100+limit.getDate())throw Error('만 14세 이상만 이용할 수 있어요.');
 // Korean civil time for solar boundaries, local date for the day and hour.
 const b=date.getLunar().getEightChar(), civil=date.nextHour(-1).getLunar().getEightChar();
 b.setSect(2);civil.setSect(2);
 if(!time){
  const [yy,mm,dd]=date.toYmd().split('-').map(Number);
  const start=Solar.fromYmd(yy,mm,dd).nextHour(-1).getLunar().getEightChar();
  const end=Solar.fromYmdHms(yy,mm,dd,23,59,59).nextHour(-1).getLunar().getEightChar();
  if(start.getMonth()!==end.getMonth())throw Error('절기가 바뀌는 날이라 월주가 달라져요. 출생 시각을 입력해 주세요.');
 }
 const day=b.getDayGan();
 const star=g=>stars[LunarUtil.SHI_SHEN[day+g]];
 const root=z=>star(LunarUtil.ZHI_HIDE_GAN[z][0]);
 // Local-only 天乙貴人 lookup by day stem (甲戊庚 / 乙己 / 丙丁 / 辛 / 壬癸).
 const pair={'甲':'丑未','戊':'丑未','庚':'丑未','乙':'子申','己':'子申','丙':'亥酉','丁':'亥酉','辛':'午寅','壬':'卯巳','癸':'卯巳'}[day];
 const terms=Solar.fromYmd(2027,6,1).getLunar().getJieQiTable();
 const months='小寒 立春 惊蛰 清明 立夏 芒种 小暑 立秋 白露 寒露 立冬 大雪'.split(' ').map((key,j)=>{
  const month=Solar.fromYmd(2027,j+1,15).getLunar().getEightChar().getMonth();
  return {month,match:pair.includes(month[1]),start:terms[key].nextHour(1).toYmd().slice(5).replace('-','.'),a:star(month[0]),z:root(month[1])};
 });
 return {pair,date:date.toYmd(),time,topic,chapters:[civil.getYear(),civil.getMonth(),b.getDay(),time?b.getTime():'미상'],a:star(civil.getMonthGan()),z:root(b.getDayZhi()),outer:root(civil.getMonthZhi()),later:time?star(b.getTimeGan()):star(civil.getYearGan()),months};
}

function checkEntryDate(profile,topic){
 if(typeof Solar==='undefined'||typeof Lunar==='undefined'||typeof LunarUtil==='undefined'){
  throw Error('풀이 계산을 불러오지 못했어요. 페이지를 새로고침해 주세요.');
 }
 const ymd=String(profile.y)+String(profile.m).padStart(2,'0')+String(profile.d).padStart(2,'0');
 const cal=profile.calType==='lunar'?(profile.isLeap?2:1):0;
 readChart(ymd,cal,'12:00',topic);
 return {ymd,cal,topic};
}
function prepareEntry(profile,topic,exactTime){
 const input=checkEntryDate(profile,topic);
 const hour=profile.hourValue;
 const birthTimes=root.TaekilBirthTime;
 const clock=minutes=>String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
 let time='';
 let label='';
 if(hour==='eunwol-exact'){
  if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(exactTime))throw Error('정확한 시각을 입력하거나 시간대를 선택해 주세요.');
  time=label=exactTime;
 }else if(hour&&hour!=='unknown'){
  const range=birthTimes.range(hour);
  if(!range&&!/^(?:[0-9]|1[0-9]|2[0-3])$/.test(hour))throw Error('출생 시간대를 다시 골라 주세요.');
  const from=range?.from??Number(hour)*60;
  const to=range?.to??from+59;
  const begin=readChart(input.ymd,input.cal,clock(from),topic);
  const end=readChart(input.ymd,input.cal,clock(to),topic);
  if(begin.chapters.slice(0,3).some((pillar,index)=>pillar!==end.chapters[index])){
   throw Error('선택한 시간대 안에서 사주 기둥이 바뀌어요. 정확한 시각을 입력해 주세요.');
  }
  time=clock((range?.pillarHour??Number(hour))*60);
  label=birthTimes.label(hour);
 }
 readChart(input.ymd,input.cal,time,topic);
 return {input:{...input,time},timeLabel:label};
}
root.TaekilEunwolChart=Object.freeze({readChart,scenes,checkEntryDate,prepareEntry});
})(globalThis);
