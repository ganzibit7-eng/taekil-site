/* Free examples are calculated locally from the same calendar library as the birth chart. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./wealth-interactions'));
  else root.TaekilReportPreviewStories=factory(root.TaekilWealthInteractions);
})(typeof globalThis==='object'?globalThis:this,function(interactions){
  'use strict';
  const signs={
    '比肩':['비견','peer','내 기준으로 고르는 힘'],'劫财':['겁재','peer','다른 사람과 몫을 나누는 힘'],
    '食神':['식신','expression','익숙한 재주를 꾸준히 쓰는 힘'],'伤官':['상관','expression','기존 방식에서 다른 가능성을 찾는 힘'],
    '正财':['정재','practical','꾸준히 쌓이는 가치를 살피는 힘'],'偏财':['편재','practical','새로운 기회를 알아보는 힘'],
    '正官':['정관','trust','책임과 약속을 지키는 힘'],'七杀':['편관','trust','압박 속에서 결단하는 힘'],
    '正印':['정인','support','익숙한 배움에서 힘을 얻는 결'],'偏印':['편인','support','남이 지나친 단서를 되짚는 결']
  };
  const topics={
    dogyeom:{
      question:'돈이 들어오는 길은 어디에서 열릴까요?',
      peer:['내 몫을 내가 정할 때','누군가와 함께 만드는 기회라면, 서로 같은 결과를 원해도 감당하려는 부담은 다를 수 있어요. 내 판단이 살아 있는 선택에서 손에 남는 몫이 더 또렷해지는 흐름이에요.'],
      expression:['잘해 온 일이 눈에 보일 때','재주가 있다는 사실과 그 재주에 값이 붙는 순간 사이에 한 단계가 있어요. 이미 해낸 일을 누군가 알아보고 다시 찾는 장면에 재물의 실마리가 보여요.'],
      practical:['기회를 내 몫으로 남길 때','들어올 돈의 크기보다 어떤 조건에서 내 몫이 되는지 알아차리는 쪽에 힘이 실려요. 한 번 크게 보이는 기회와 작아도 반복되는 기회를 나란히 놓으면 차이가 잘 보여요.'],
      trust:['맡은 일의 가치가 분명해질 때','책임이 늘어나는 것과 그만큼 인정받는 것은 별개의 흐름이에요. 책임질 범위와 그 대가를 함께 정할 수 있는 자리에서 재물의 연결고리가 더 잘 드러나요.'],
      support:['쌓아 둔 경험이 다시 쓰일 때','새 기회를 계속 찾기보다 이미 배운 것을 다른 곳에서 활용하는 과정에 무게가 실려요. 예전에 쉽게 해냈던 일을 지금도 필요로 하는 사람이 있는지 떠올려 보세요.']
    },
    seohwa:{
      question:'마음이 가까워졌다는 걸 어디에서 느낄까요?',
      peer:['내 속도를 존중받는 순간','즐거운 만남 뒤에도 나만 애쓰는 기분이 든다면, 호감의 크기보다 둘의 속도를 먼저 살펴봐요. 다음 만남을 누가 먼저 제안하는지보다 내 제안을 편하게 바꿀 수 있는지가 좋은 단서예요.'],
      expression:['한마디를 자연스럽게 주고받는 순간','마음속에서 답을 정리하기보다 말을 한 번 주고받으며 가까워지는 흐름이에요. 짧은 대화가 끝난 뒤에도 내 이야기를 다음에 다시 물어보는 사람이 유독 기억에 남을 수 있어요.'],
      practical:['작은 배려가 행동으로 돌아오는 순간','기분 좋은 말 한 번보다 지난번에 했던 말을 기억하고 행동에 옮길 때 신뢰가 붙는 쪽이에요. 약속을 미룬 횟수만 세기보다 그 뒤 누가 다시 시간을 잡았는지 떠올려 보세요.'],
      trust:['다음 약속을 믿을 수 있는 순간','연락이 잦아도 말과 행동이 어긋나면 가까워졌다는 감각이 약해질 수 있어요. 시간이 바뀌었을 때 이유를 알려 주고 새 약속을 잡는 태도에 더 큰 의미가 실려요.'],
      support:['설명을 다 하지 않아도 들어주는 순간','해결책을 곧장 받는 것보다 내 말의 맥락을 기억해 주는 사람에게 먼저 마음을 열기 쉬워요. 만난 뒤 마음이 편해졌던 대화와 더 설명하고 싶었던 대화를 구분해 보세요.']
    },
    ijun:{
      question:'그리운 마음을 연락으로 옮겨도 될까요?',
      peer:['먼저 내 뜻을 정리할 때','연락하고 싶은 밤이라도 다시 만나고 싶은지, 마지막 말을 바로잡고 싶은지는 다를 수 있어요. 상대의 반응을 예상하기 전에 내가 전하고 싶은 말이 한 문장으로 남는지 살펴봐요.'],
      expression:['말로 풀지 못했던 장면이 떠오를 때','긴 설명보다 그날 하지 못한 짧은 말 하나가 실마리가 되는 흐름이에요. 안부를 가장한 질문을 쓰게 된다면, 오늘 듣고 싶은 대답이 무엇인지 먼저 생각해 보세요.'],
      practical:['두 사람이 다시 할 수 있는 일이 보일 때','좋았던 기억보다 예전에 막혔던 행동을 이번에는 어떻게 바꿀지가 중요하게 읽혀요. 함께 시간을 내기 어려웠다면, 지금 정말 만날 자리가 생겼는지부터 떠올려 보세요.'],
      trust:['한 번 멈춘 이유를 존중할 때','다시 연락할 명분을 찾는 것보다 그때 정한 선이 지금도 유효한지 살피는 쪽에 무게가 실려요. 상대가 거리를 원했다면 그 의사를 지키는 것도 내 마음을 정리하는 선택이에요.'],
      support:['기억과 지금의 마음을 구분할 때','위로받았던 기억이 되살아나면 그 사람 자체가 더 그리운 것처럼 느껴질 수 있어요. 그때의 편안함과 지금 새로 하고 싶은 이야기를 구분하면 연락의 이유가 또렷해져요.']
    },
    mujin:{
      question:'일을 바꾼다면 무엇이 달라져야 할까요?',
      peer:['판단할 여지가 넓어질 때','직함이 같아도 매번 승인을 기다리는 자리와 스스로 순서를 정하는 자리는 다르게 느껴져요. 내가 내린 결정의 결과를 직접 볼 수 있는지 떠올리면 어울리는 역할을 좁힐 수 있어요.'],
      expression:['내 결과를 보여줄 기회가 생길 때','잘하는 일이 있어도 결과가 어디에 쓰였는지 볼 수 없다면 답답해질 수 있어요. 옮길 곳의 이름보다 내가 만든 결과를 누구에게 보여주고 어떤 반응을 받는지 살펴봐요.'],
      practical:['들인 힘이 성과로 남을 때','바쁘게 지낸 정도보다 무엇을 마쳤고 그 결과가 어떻게 남았는지가 중요하게 읽혀요. 새 역할을 고를 때 첫 달에 무엇을 완성하면 되는지 물어보면 두 자리의 차이가 드러나요.'],
      trust:['책임과 권한을 함께 맡을 때','일이 많아지는 것과 권한이 넓어지는 것은 달라요. 새 자리가 눈에 들어온다면, 문제가 생겼을 때 해결할 방법도 내가 정할 수 있는지 살펴보세요.'],
      support:['배운 것을 써 볼 자리가 생길 때','좋은 선배가 있는 것만큼 배운 일을 직접 해 볼 차례가 오는지도 중요해요. 새로 배운 방법을 작은 일에서 시험해 볼 수 있는 환경이 성장의 계기로 읽혀요.']
    }
  };
  const narratives={
    dogyeom:{
      opening:'같은 돈이라도 손에 들어오는 길은 달라요. 누군가는 이미 익힌 것을 한 번 더 써서 벌고, 누군가는 조건이 달라진 순간을 남보다 먼저 알아봐요. 도겸은 올해 어느 달이 좋은지 꼽기 전에, 내 명식에서 그 기회를 알아보는 방식부터 읽어요.',
      seasons:[
        '봄에는 아직 손에 쥔 것이 없는 두 제안을 떠올려 보세요. 하나는 익숙해서 결과를 짐작할 수 있고, 다른 하나는 처음 보지만 조건이 매력적이에요. 이때 무엇에 먼저 마음이 가는지가 봄 월운을 내 생활에 대입해 볼 실마리예요.',
        '초여름에는 제안이 들어오는 순간보다 그다음을 봐요. 한 번 얻은 기회가 다음에도 내 의지로 이어지는지, 상대가 다시 찾아야만 이어지는지에 따라 같은 수입도 성격이 달라져요.',
        '입추를 지난 8월에는 처음 들은 금액과 마지막에 남는 몫 사이를 들여다봐요. 한 가지를 더 얻으려다 이미 확보한 몫까지 흔드는 장면과, 잘하는 한 가지에 더 힘을 실어 주는 장면을 구분해서 읽을 때예요.',
        '입동을 지난 11월에는 올 한 해 눈여겨본 기회 중 다시 골라도 좋을 것을 떠올려 보세요. 우연히 금액이 컸던 한 번과, 작더라도 내 힘으로 되풀이할 수 있었던 한 번은 다음 해에 서로 다른 밑천이 돼요.'],
      closing:'수입이 생기는 때와 그 돈이 내 손에 머무는 때는 서로 다른 질문이에요. 본편의 열두 달 장부에서도 기회와 지출 주의가 같은 달에 함께 나타날 수 있어요. 그럴 때는 두 지표가 각각 내 원국의 어디에 닿았는지 읽어 보세요.'
    },
    seohwa:{
      opening:'호감이 생기는 순간과 이 사람을 믿어도 좋겠다고 느끼는 순간은 꼭 같지 않아요. 서화는 둘 사이의 마음을 짐작하기 앞서, 내가 어떤 말과 행동을 만났을 때 한 걸음 가까워지는지부터 읽어요.',
      seasons:[
        '봄의 장면은 짧은 만남이 끝난 직후예요. 즐거웠던 말을 곱씹는지, 내 말을 기억하고 다시 물어본 순간을 떠올리는지 살펴보세요. 같은 호감이어도 내 마음을 움직인 장면은 꽤 달라요.',
        '초여름에는 평소와 다른 하루를 떠올려 봐요. 만나기로 한 날 비가 와서 계획이 어긋났을 때, 새 장소를 먼저 찾는 사람도 있고 내가 괜찮은지 먼저 묻는 사람도 있어요. 나는 어느 쪽에서 편안함을 느낄까요?',
        '입추를 지난 8월에는 조금 가까워진 뒤의 간격을 읽어요. 매일 긴 이야기를 나누던 때보다 연락이 짧아졌어도, 서로 중요한 날을 챙기는 방식이 남아 있다면 내게 관계의 온도가 달라졌는지는 따로 볼 일이에요.',
        '11월의 장면은 겨울을 맞는 약속이에요. 당장 다음 주에 만나자는 말과 함께 해보고 싶은 일을 차분히 묻는 말 중 어느 쪽이 더 반갑게 들리는지 돌아보세요. 기대하는 관계의 모양이 거기 드러나요.'],
      closing:'관계의 흐름을 읽을 때는 새 사람에게 마음이 가는 때와 이미 가까운 사람에게 솔직해지는 때를 따로 봐요. 본편의 월별 풀이도 이 차이를 따라가요. 지금 떠오르는 사람이 있다면 어떤 장면에서 내 마음이 움직였는지 기억해 두세요.'
    },
    ijun:{
      opening:'다시 보고 싶다는 마음 안에는 여러 시간이 겹쳐 있어요. 그 사람과의 내일이 궁금한 마음도 있고, 그날 끝내 꺼내지 못한 말을 돌려주고 싶은 마음도 있어요. 이준은 연락 시기를 읽기 전에 내 쪽에서 무엇이 다시 움직였는지 먼저 짚어요.',
      seasons:[
        '봄에는 우연히 익숙한 장소를 지난 날을 생각해 봐요. 그 장소에 있던 예전의 내가 그리운지, 지금의 상대에게 새로 묻고 싶은 것이 있는지에 따라 같은 그리움도 향하는 곳이 달라져요.',
        '초여름에는 보내지 않고 남겨 둔 안부 한 줄을 떠올려 보세요. 답을 알고 싶은 질문이 담겼는지, 미안했던 일을 내 말로 전하고 싶은지 읽어 보면 연락 뒤에 기대하는 것이 조금 또렷해져요.',
        '8월에는 반가운 답이 한 번 돌아왔다고 가정해 봐요. 안부만 오간 것과 서로 지난 일을 새롭게 이야기할 자리가 생긴 것은 다른 변화예요. 답장의 빠르기보다 대화가 어디까지 이어졌는지에 주목해요.',
        '겨울을 맞는 11월에는 다시 만난다면 무엇을 다르게 하고 싶은지 한 장면만 골라 봐요. 그 장면을 바꿀 수 있는 사람이 나인지, 둘이 함께 뜻을 모아야 하는지 구분하면 기다리는 시간의 의미도 달라져요.'],
      closing:'예시에서 확인한 시기는 내 마음이 표현되거나 정리되는 결을 읽은 것이에요. 상대가 어떤 답을 줄지는 상대의 몫이에요. 본편에서는 연락을 건네는 편과 거리를 두는 편이 각각 내게 편안해지는 시기를 비교해요.'
    },
    mujin:{
      opening:'어떤 일이 맞느냐는 질문에는 직업 이름만으로 답하기 어려운 차이가 있어요. 같은 일을 맡아도 누가 순서를 정하는지, 내 결과를 누가 알아보는지에 따라 보람이 달라져요. 무진은 내 힘이 실제로 쓰이는 환경부터 읽어요.',
      seasons:[
        '봄에는 새 역할 두 개를 제안받는 장면을 떠올려 보세요. 하나는 해본 일을 더 깊게 맡고, 다른 하나는 내가 처음부터 방법을 정해요. 어느 설명을 들을 때 먼저 해보고 싶은 일이 떠오르는지가 단서예요.',
        '초여름에는 일이 손에 익은 뒤를 봐요. 맡은 몫을 잘 끝내면 다음 역할을 고를 수 있는 곳도 있고, 잘할수록 비슷한 일이 더 쌓이는 곳도 있어요. 겉으로는 둘 다 바쁘지만 얻는 경험은 달라요.',
        '8월에는 자리를 옮기는 장면을 조금 더 가까이서 봐요. 직함이 달라지는 일과 매일 결정하는 문제가 달라지는 일을 나란히 놓아 보세요. 내가 바라는 변화가 어느 쪽인지에 따라 매력적인 제안의 순서도 바뀌어요.',
        '겨울을 맞는 11월에는 지난 일 중 다시 맡아도 좋겠다는 것 하나를 골라 보세요. 결과를 인정받은 기쁨 때문인지, 하는 동안 방법을 익히는 일이 즐거웠기 때문인지 구분하면 다음 역할을 보는 눈이 더 선명해져요.'],
      closing:'이직을 고민할 때도 준비가 무르익는 때와 실제로 자리를 옮겨 보고 싶은 때를 따로 읽을 수 있어요. 본편은 내 원국과 각 달의 작용을 비교해, 두 흐름이 겹치는 때와 따로 오는 때를 짚어요.'
    }
  };
  // A question is selected from the visitor's stated concern and the actual
  // month stem's ten-god family. None of these are claims about past events.
  const questions={
    seohwa:[
      {peer:'답을 기다리는 동안 내 하루까지 멈추고 있나요? 연락의 간격을 내가 편한 쪽으로 말해 볼 수 있나요?',
        expression:'답을 먼저 받고 싶은 마음과 내 이야기를 들려주고 싶은 마음 중 오늘 더 큰 쪽은 어느 쪽인가요?',
        practical:'한 번 길게 온 답장과 다음 약속을 먼저 챙겨 주는 행동 중, 어느 쪽에서 정성이 더 느껴지나요?',
        trust:'몇 시에 연락할지만 미리 알 수 있다면 기다림이 편해질까요? 아니면 다른 약속이 필요한가요?',
        support:'한 줄이라도 지난 대화를 기억한 답이라면 마음이 놓이나요? 내가 기다리는 관심은 어떤 모양인가요?'},
      {peer:'다시 말을 꺼내기 전에 내가 바꿀 수 있는 행동과 상대에게 꼭 부탁할 일을 나눌 수 있나요?',
        expression:'다툼의 이유를 처음부터 설명하는 대신 그날 아쉬웠던 말 한마디부터 꺼내면 무엇을 고르고 싶나요?',
        practical:'화해한 뒤 비슷한 상황이 오면 두 사람이 각각 실제로 무엇을 다르게 해 볼 수 있을까요?',
        trust:'대화를 잠시 쉬기로 한다면 다시 이야기할 때를 정하는 것만으로도 안심이 될까요?',
        support:'내 설명을 끝까지 들어 주었으면 하나요, 상대가 어떻게 느꼈는지 내가 먼저 듣고 싶나요?'},
      {peer:'서운한 상황을 피하려고 늘 내가 편한 방식을 양보하는 부분이 있다면 무엇인가요?',
        expression:'서운함이 작을 때 꺼낼 수 있었던 한마디를 지금 내 말로 바꾸면 어떻게 들릴까요?',
        practical:'말로 듣는 위로와 반복해서 보이는 행동 가운데 쌓인 서운함을 조금 덜어 줄 것은 무엇인가요?',
        trust:'한 번의 실수보다 둘이 정한 약속이 흐려져 마음에 남은 것이라면 어느 약속부터 짚고 싶나요?',
        support:'해결책부터 듣는 것과 내 편에서 이야기를 들어 주는 것 중 지금 더 필요한 것은 무엇인가요?'}
    ],
    dogyeom:[
      {peer:'수입 기회가 둘이라면 내가 조건을 바꿀 수 있는 쪽은 어느 쪽인가요?',
        expression:'이미 잘하고 있는 일 가운데, 결과를 눈앞에 보여 주면 가치를 가장 쉽게 설명할 수 있는 것은 무엇인가요?',
        practical:'한 번 크게 보이는 기회와 다음에도 내 몫을 남길 수 있는 기회는 어디에서 갈리나요?',
        trust:'맡을 책임이 커지는 기회라면 그만큼의 보상이 어떤 조건에서 따라오는지 확인할 수 있나요?',
        support:'새 기회를 처음부터 찾는 일과 이미 쌓은 경험을 다른 곳에 써 보는 일 중 내 손에 가까운 쪽은 무엇인가요?'},
      {peer:'받을 시기가 달라질 때 나 혼자 감당하고 싶지 않은 몫은 어디까지인가요?',
        expression:'이미 마친 부분을 눈에 보이게 짚으면, 언제 어느 몫을 받는지 묻기가 조금 쉬워지나요?',
        practical:'받기로 한 전체 금액과 이달에 실제로 내가 쓸 수 있는 몫이 얼마나 다르게 느껴지나요?',
        trust:'늦어질 때 어느 날 다시 알려 달라고 정하면 내가 기다리는 기간이 분명해질까요?',
        support:'전에 조건을 듣고 마음이 놓였던 이유가 있었다면 이번에도 같은 설명이 필요한가요?'},
      {peer:'함께 부담할 때 똑같이 나누는 것과 각자가 정한 몫을 내는 것 중 어느 기준이 편한가요?',
        expression:'공동 지출을 제안한 이유와 내가 쓸 수 있는 범위를 한 자리에서 말할 수 있나요?',
        practical:'함께 누리는 혜택과 각자가 실제로 내는 몫이 어디에서 달라지나요?',
        trust:'다음번에도 같은 사람이 먼저 내야 하는지, 한 번의 약속으로 끝나는지 서로 같은 뜻인가요?',
        support:'서로 익숙한 방식이 다르다면 각자 편했던 사례 하나씩을 꺼내 볼 수 있나요?'}
    ],
    ijun:[
      {peer:'답이 오지 않아도 내가 전하고 싶은 마음은 무엇인가요? 상대가 거리를 원한다면 그대로 존중할 수 있나요?',
        expression:'안부 한 줄 뒤에 당장 듣고 싶은 답이 숨어 있다면 보내기 전에 어느 말을 덜고 싶나요?',
        practical:'다시 만나고 싶은 마음과 실제로 전보다 다르게 할 수 있는 일은 어느 지점에서 만나나요?',
        trust:'연락을 멈추기로 한 약속이 있다면 지금 지키는 쪽에서 마음을 정리할 수 있을까요?',
        support:'그리운 것이 그 사람이었는지, 힘든 날 내 이야기를 들어 주던 순간이었는지 떠올려 볼 수 있나요?'},
      {peer:'기다리기로 한 선택 속에서 상대의 답에 맡기고 싶지 않은 내 하루는 어떤 모습인가요?',
        expression:'지금은 보내지 않더라도 한 줄 적어 보았을 때 하고 싶은 말이 예전과 달라졌나요?',
        practical:'시간이 더 지나면 달라질 것과 이미 내가 바꿔 볼 수 있는 일을 구분할 수 있나요?',
        trust:'기다리는 동안 내 마음을 다시 살펴볼 때를 스스로 정하면 어떤 부담이 줄어들까요?',
        support:'좋았던 기억만 되풀이할 때와 그때의 나도 함께 이해할 때, 기다림이 어떻게 다르게 느껴지나요?'}
    ],
    mujin:[
      {peer:'일의 순서가 바뀔 때 내 판단으로 조정할 수 있는 범위는 어디까지였으면 하나요?',
        expression:'내가 만든 결과를 누가 써 보고, 그 반응으로 다시 고칠 자리가 있는 일을 원하나요?',
        practical:'무엇을 마치면 결과 하나가 내 손에 남았다고 느끼나요? 그런 일은 어떤 환경에서 가능할까요?',
        trust:'시작할 때 지켜야 할 기준과 그 안에서 내가 정할 방법이 함께 보이는 환경인가요?',
        support:'낯선 일을 맡을 때 먼저 배울 사람이 있는 것과 직접 시험할 여유 가운데 무엇이 더 필요한가요?'},
      {peer:'책임질 결과가 커진다면 어떤 결정만큼은 내 손으로 하고 싶은가요?',
        expression:'내 생각을 제안하는 데까지 맡고 싶은가요, 직접 검증하고 수정할 권한도 필요한가요?',
        practical:'새 역할에 필요한 시간과 수단까지 내가 정할 수 있는지 묻는다면 무엇부터 확인하고 싶나요?',
        trust:'결과를 설명해야 하는 사람과 마지막 결정을 내리는 사람이 다를 때 어떤 기준이 있어야 일하기 편한가요?',
        support:'새 책임을 혼자 배우는 자리와 경험 있는 사람에게 판단 과정을 물을 수 있는 자리는 어떻게 다를까요?'},
      {peer:'같은 결과라도 내가 내린 판단이 평가에 보이나요, 팀 전체의 숫자 안에 묻히나요?',
        expression:'완성한 결과 한 장을 보여 줄 때 내가 해결한 문제가 함께 보이나요?',
        practical:'겉으로 바빴던 일과 실제로 남은 성과를 가르는 기준 하나를 고른다면 무엇인가요?',
        trust:'시작 전에 들은 평가 조건과 일을 마친 뒤 돌아보는 기준이 같은지 어디에서 알 수 있나요?',
        support:'이번의 결과와 지난번보다 판단이 나아진 과정 중 무엇을 함께 인정받고 싶나요?'}
    ]
  };
  function natalRelation(context,pair){
    if(!interactions)return null;
    for(const slot of ['day','month','year','hour']){
      const natal=context.pillars[slot];
      if(!natal||(slot==='hour'&&!context.known))continue;
      const matches=interactions.between(slot,natal,'월운',pair);
      const relation=['충','육합','천간합'].find(type=>matches.some(value=>value.endsWith(' '+type)));
      if(relation||natal[1]===pair[1])return {natal,slot,type:relation||'같은 지지'};
    }
    return null;
  }
  function build(reading,context,choice,Solar,util){
    const topic=topics[reading?.id], basis=context?.readings?.[0], day=context?.pillars?.day?.[0];
    if(!topic||!topic[basis?.family]||!day||!Solar?.fromYmdHms||!util?.SHI_SHEN)return [];
    const cards=[];
    // Mid-month noon is away from the solar-term boundary. These are illustrative dates, never ranked months.
    function period(month,annual){
      const chart=Solar.fromYmdHms(2027,month,15,12,0,0).getLunar().getEightChar();
      const pair=annual?chart.getYear():chart.getMonth();
      const hidden=annual?chart.getYearHideGan():chart.getMonthHideGan();
      const top=signs[util.SHI_SHEN[day+pair[0]]],inner=signs[util.SHI_SHEN[day+hidden[0]]];
      return {pair,top,inner};
    }
    const year=period(3,true);
    const natalTheme=topic[basis.family][0],annualTheme=topic[year.top[1]][0];
    const narrative=narratives[reading.id];
    const second=context.readings[1]||context.supportingReadings?.[0];
    cards.push({label:'타고난 흐름',title:natalTheme,
      paragraphs:[narrative.opening,basis.natal+' 기둥의 '+basis.location+'에서 '+basis.term+'을 읽었어요. '+topic[basis.family][1],
        ...(second?['한 자리 더 볼게요. '+second.natal+' 기둥의 '+second.location+'에는 '+second.term+'도 있어요. 이쪽에 어울리는 장면은 ‘'+topic[second.family][0]+'’예요. '+topic[second.family][1]]:[])]});
    cards.push({label:'올해의 흐름',title:topic.question,
      paragraphs:[context.day+' 일주에서 입춘 이후의 '+year.pair+'년을 읽을 때는 '+year.top[0]+'부터 봐요. 쉽게 풀면 ‘'+year.top[2]+'’라는 뜻이에요. 지지의 중심에는 '+year.inner[0]+'도 있어서, 그 힘을 어디에 쓰는지까지 함께 살펴요.',
        basis.family===year.top[1]?'타고난 명식의 '+basis.location+'에서 읽은 '+basis.term+'도 비슷한 방향을 가리켜요. 그래서 올해는 ‘'+natalTheme+'’를 먼저 눈여겨봐요. 익숙한 방식이 힘을 얻을 때라서, 전혀 새로운 일보다 이미 해 오던 선택에서 변화가 먼저 보일 수 있어요.'
        :'평소의 단서는 '+basis.location+'의 '+basis.term+'에서 읽은 ‘'+natalTheme+'’예요. 올해는 여기에 ‘'+annualTheme+'’라는 주제가 더해져요. 평소 편하게 해 온 선택과 올해 유독 마음이 가는 선택이 왜 다른지 살펴볼 대목이에요.']});
    for(const [index,month] of [3,6,8,11].entries()){
      const {pair,top,inner}=period(month,false);
      const previous=index?period([3,6,8][index-1],false):year;
      const from=index?[3,6,8][index-1]+'월':'입춘 이후 한 해의 흐름';
      const transition=previous.top[1]===top[1]
        ? from+'에서 읽은 십성은 ‘'+previous.top[0]+'’입니다. 이번에도 같은 갈래의 기운이 들어와, 앞서 눈여겨본 성향이 이달의 선택에서도 이어져요.'
        : from+'에서는 '+previous.top[0]+'의 뜻을 따라 ‘'+topic[previous.top[1]][0]+'’에 주목했어요. 지금은 선택을 바라보는 기준이 달라지는 대목이에요.';
      let evidence='나를 나타내는 일간에 비춰 보면 이달의 윗글자에서 읽히는 십성은 ‘'+top[0]+'’입니다. ‘'+top[2]+'’라는 뜻이지요. 아랫글자의 중심에는 ‘'+inner[2]+'’에 해당하는 '+inner[0]+'도 있어요.';
      if(top[0]===inner[0])evidence='내 일간에서 보면 월의 윗글자도, 아랫글자 안에서 중심이 되는 기운도 모두 ‘'+top[0]+'’입니다. 겉과 속이 같은 쪽을 가리켜 ‘'+top[2]+'’라는 해석이 선명해져요.';
      else if(top[1]===inner[1])evidence='이달에 읽은 두 십성은 '+top[0]+'(윗글자), '+inner[0]+'(아랫글자의 중심)입니다. 둘은 같은 갈래지만, 첫 글자는 ‘'+top[2]+'’, 두 번째 글자는 ‘'+inner[2]+'’에 무게를 둬요.';
      cards.push({month,pair,stemTerm:top[0],branchTerm:inner[0],evidence,transition,relation:natalRelation(context,pair),
        question:reading.stories?.[choice]&&questions[reading.id][choice]?.[top[1]],label:'2027년 '+month+'월 15일 · '+pair+' 월운',title:topic[top[1]][0],
        paragraphs:[narrative.seasons[index],evidence+' '+transition,
          top[1]===basis.family?'첫 장에 나온 ‘'+basis.term+'’, 이번 달의 ‘'+top[0]+'’. 두 십성이 같은 갈래라 평소 내 선택에 힘이 실리기 쉬워요. '+topic[top[1]][1]:topic[top[1]][1]]});
    }
    const story=reading.stories?.[choice];
    if(story)cards.push({label:'선택한 고민 · 가상 상황 예시',title:story.label,
      paragraphs:[story.opening||story.situation,story.later||story.contrast,reading.name+'는 이 장면에서 ‘'+natalTheme+'’에 주목해요. 그 근거는 '+basis.natal+' 기둥의 '+basis.location+'에서 읽은 '+basis.term+'에 있어요.',narrative.closing]});
    return cards;
  }
  // Compare the same mid-month reference day in all twelve months. This is a
  // reading of a specific wealth theme, distinct from the paid composite score.
  function wealthMonth(context,choice,Solar,util){
    const stem=context.pillars.day[0];
    const themes=[
      {terms:['정재','편재'],label:'수입 기회',meaning:{정재:'반복해서 들어올 몫이 선명해지는 때예요. 이미 해 온 일에서 다시 대가를 받을 기회를 살펴보세요.',편재:'익숙한 수입원 밖의 제안이 눈에 들어오기 쉬워요. 그중 내 경험을 바로 써 볼 수 있는 곳을 먼저 살펴보세요.'}},
      {terms:['정재'],label:'받기로 한 몫',meaning:{정재:'받기로 한 몫과 실제로 손에 들어온 돈의 차이가 눈에 띄기 쉬워요. 미뤄 둔 대가를 다시 이야기하기에 어울리는 달로 읽어요.'}},
      {terms:['비견','겁재'],label:'함께 쓰는 돈',meaning:{비견:'함께 쓸 돈에서 각자의 기준이 드러나기 쉬워요. 내 몫으로 정할 수 있는 범위부터 이야기해 보세요.',겁재:'사람과 돈의 경계가 눈에 띄는 때예요. 함께 부담할 일이라면 내 쪽에서 먼저 감당할 몫이 어디까지인지 짚어 보세요.'}}
    ];
    const theme=themes[choice]||themes[0];
    const candidates=[];
    for(let month=1;month<=12;month++){
      const chart=Solar.fromYmdHms(2027,month,15,12,0,0).getLunar().getEightChar();
      const pair=chart.getMonth(),top=signs[util.SHI_SHEN[stem+pair[0]]][0];
      if(!theme.terms.includes(top))continue;
      const inner=signs[util.SHI_SHEN[stem+chart.getMonthHideGan()[0]]][0];
      candidates.push({month,pair,top,inner,echo:theme.terms.includes(inner)});
    }
    const pick=candidates.find(item=>item.echo)||candidates[0];
    if(!pick)return null;
    return {month:pick.month,pair:pick.pair,label:theme.label,meaning:theme.meaning[pick.top],matchedMonths:candidates.length,signalMonths:candidates.map(item=>item.month),
      reason:'내 일간 '+stem+'에서 보면 이달의 겉기운은 '+pick.top+', 바탕이 되는 기운은 '+pick.inner+'예요. '+(pick.echo?'두 자리에서 모두 '+theme.label+'의 단서가 보여 이 달을 골랐어요.':'이 달을 고른 근거는 겉기운에 있어요. 바탕에는 다른 성향도 함께 작용해요.'),
      fact:'내 일간 '+stem+' · 월간 '+pick.pair[0]+'의 '+pick.top+' · 월지 중심의 '+pick.inner,
      method:'열두 달의 15일을 기준으로, 내 일간에서 본 월의 윗글자가 '+theme.terms.join(' 또는 ')+'인 달을 찾았어요. 아랫글자에도 이 주제가 겹치는 달을 먼저, 조건이 같으면 앞선 달을 골랐어요.'};
  }
  function personalMonth(reading,context,choice,Solar,util,birth,profile,periods){
    if(!context?.pillars?.day||!Solar||!util)return null;
    if(reading.id==='dogyeom')return wealthMonth(context,choice,Solar,util);
    const groups=periods?.calc(Solar,util,context.pillars,birth,profile,reading.id,{monthlyOnly:true})?.highlights;
    if(!groups)return null;
    const concerns={seohwa:['open','change','change'],ijun:['open','change'],mujin:['open','pressure','open']};
    const key=concerns[reading.id]?.[choice]||'open';
    const group=groups.find(g=>g.key===key&&g.rows.length)||groups.find(g=>g.rows.length);
    if(!group)return null;
    const row=group.rows[0];
    const fact=row.assessment.axes[group.key].fact;
    const match=/^(\S+) (\S+)·월운[간지] (\S+) (\S+)$/u.exec(fact);
    const places={일지:'태어난 날의 아랫글자',일간:'태어난 날의 윗글자',월지:'태어난 달의 아랫글자',월간:'태어난 달의 윗글자',연지:'태어난 해의 아랫글자',연간:'태어난 해의 윗글자',시지:'태어난 시간의 아랫글자',시간:'태어난 시간의 윗글자',세운간:'올해의 윗글자',세운지:'올해의 아랫글자',대운간:'대운의 윗글자',대운지:'대운의 아랫글자'};
    const reason=match&&places[match[1]]?places[match[1]]+'('+match[2]+')와 이달의 글자('+match[3]+') 사이에 ‘'+match[4]+'’ 관계가 보여요.':
      '이달을 짚은 사주 단서는 ‘'+fact+'’예요.';
    const highlight=periods.explainHighlight?.(reading.id,group);
    return {month:row.month,pair:row.pair,label:group.label,meaning:highlight?.reading||row.reading,
      fact,reason,tie:highlight?.tie,
      method:'2027년 열두 달을 절기로 나눠 각 달에 더 길게 걸친 월운을 비교했어요. ‘'+group.label+'’의 단서가 가장 강한 달을 골랐고, 같은 강도라면 앞선 달을 보여드려요.'};
  }
  return {build,personalMonth};
});
