// 옷장 기준 자료: 종류, 소재별 관리법, 색, 일정 종류, 기온별 옷차림
// 따뜻함(w) 0~5: 0 아주 얇음 … 5 한겨울. 스타일: c 캐주얼, s 단정, f 격식, a 운동
window.CL_DATA = (function(){
  const CATS = [
    {k:'top', name:'상의', wash:2},
    {k:'bottom', name:'하의', wash:4},
    {k:'dress', name:'원피스', wash:2},
    {k:'outer', name:'겉옷', wash:15},
    {k:'shoes', name:'신발', wash:20},
    {k:'bag', name:'가방', wash:0},
    {k:'acc', name:'액세서리', wash:0}
  ];
  // [키, 이름, 분류, 따뜻함, 스타일, 영어 설명(기기 안 자동 분류용)]
  const SUBS = [
    ['sleeveless','민소매','top',0,'c a','a sleeveless tank top'],
    ['tee','반팔 티셔츠','top',1,'c a','a short sleeve t-shirt'],
    ['polo','피케 셔츠','top',1,'c s','a polo shirt'],
    ['longtee','긴팔 티셔츠','top',2,'c a','a long sleeve t-shirt'],
    ['shirt','셔츠','top',2,'s f c','a button-up dress shirt'],
    ['blouse','블라우스','top',2,'s f','a blouse'],
    ['sweat','맨투맨','top',3,'c','a crewneck sweatshirt'],
    ['hoodie','후드티','top',3,'c a','a hoodie'],
    ['knit','니트','top',3,'c s','a knit sweater'],
    ['turtle','터틀넥','top',4,'s c f','a turtleneck sweater'],
    ['sporttop','운동복 상의','top',1,'a','an athletic sports top'],
    ['jeans','청바지','bottom',2,'c s','blue denim jeans'],
    ['slacks','슬랙스','bottom',2,'s f','tailored slacks trousers'],
    ['cotton','면바지','bottom',2,'c s','chino cotton pants'],
    ['wide','와이드 팬츠','bottom',2,'c s','wide leg pants'],
    ['shorts','반바지','bottom',0,'c a','shorts'],
    ['skirt','치마','bottom',1,'c s f','a skirt'],
    ['longskirt','롱스커트','bottom',2,'c s f','a long maxi skirt'],
    ['jogger','트레이닝 바지','bottom',2,'a c','jogger sweatpants'],
    ['fleecepants','기모 바지','bottom',4,'c','fleece lined warm pants'],
    ['dress','원피스','dress',2,'c s f','a dress'],
    ['knitdress','니트 원피스','dress',3,'c s','a knit sweater dress'],
    ['cardigan','가디건','outer',1,'c s','a cardigan'],
    ['windbreaker','바람막이','outer',1,'a c','a windbreaker jacket'],
    ['jacket','자켓','outer',2,'s f c','a blazer jacket'],
    ['denimjk','청자켓','outer',2,'c','a denim jacket'],
    ['trench','트렌치코트','outer',2,'s c f','a trench coat'],
    ['lightdown','경량 패딩','outer',3,'c a','a lightweight puffer vest jacket'],
    ['coat','코트','outer',4,'s f c','a wool overcoat'],
    ['padding','패딩','outer',5,'c a','a heavy down puffer jacket'],
    ['sneakers','운동화','shoes',2,'c a','sneakers'],
    ['loafers','로퍼·구두','shoes',2,'s f','leather loafers dress shoes'],
    ['heels','힐','shoes',1,'f s','high heels'],
    ['boots','부츠','shoes',4,'c s','boots'],
    ['sandals','샌들','shoes',0,'c','sandals'],
    ['tote','토트백','bag',0,'s f c','a tote bag handbag'],
    ['cross','크로스백','bag',0,'c s','a crossbody bag'],
    ['backpack','백팩','bag',0,'c a','a backpack'],
    ['clutch','클러치','bag',0,'f','a small clutch purse'],
    ['watch','시계','acc',0,'s f c','a wrist watch'],
    ['necklace','목걸이','acc',0,'s f c','a necklace'],
    ['earring','귀걸이','acc',0,'s f c','earrings'],
    ['ring','반지·팔찌','acc',0,'s f c','a ring or bracelet'],
    ['cap','모자','acc',0,'c a','a baseball cap hat'],
    ['beanie','비니','acc',0,'c','a knit beanie'],
    ['scarf','목도리·스카프','acc',0,'c s f','a scarf'],
    ['gloves','장갑','acc',0,'c s','gloves'],
    ['sunglasses','선글라스','acc',0,'c s','sunglasses'],
    ['belt','벨트','acc',0,'s f c','a leather belt'],
    ['tie','넥타이','acc',0,'f s','a necktie']
  ].map(a=>({k:a[0],name:a[1],cat:a[2],w:a[3],st:a[4].split(' '),en:a[5]}));

  // 소재별 관리법 (세탁 주기 수는 "몇 번 입고 빨지": 0이면 분류 기본값)
  const MATS = [
    {k:'cotton',name:'면',wash:'30~40도 물세탁. 뒤집어서 세탁망에 넣고, 흰옷은 따로 빨아요.',dry:'그늘에 펴서 말려요. 건조기는 줄어들 수 있어 저온만.',iron:'중간 온도(150도 안팎), 살짝 젖었을 때 잘 펴져요.',store:'접거나 걸어도 돼요. 습기 없는 곳에.',tip:'목 늘어남을 막으려면 옷걸이를 아래에서 넣어요.'},
    {k:'wool',name:'울',every:5,wash:'찬물 손세탁이나 세탁기 울 코스, 중성세제. 비비거나 비틀지 않아요.',dry:'수건으로 눌러 물기를 빼고 평평하게 뉘어서 그늘 건조.',iron:'천을 대고 스팀만 살짝.',store:'걸면 어깨가 늘어나니 접어서, 방충제와 함께.',tip:'입은 뒤 하루 쉬게 두고 옷솔로 먼지를 털면 세탁 횟수를 줄일 수 있어요.'},
    {k:'cashmere',name:'캐시미어',every:6,wash:'드라이클리닝 권장. 집에서는 찬물에 중성세제로 조물조물 손세탁.',dry:'뉘어서 그늘 건조, 절대 걸지 않아요.',iron:'스팀만, 직접 누르지 않아요.',store:'접어서 통기되는 부직포 커버에, 방충제 필수.',tip:'보풀은 잡아 뜯지 말고 보풀 제거기로 살살.'},
    {k:'linen',name:'린넨',wash:'찬물~30도 손세탁이나 울 코스, 탈수는 짧게.',dry:'모양을 잡아 걸어서 그늘 건조.',iron:'젖었을 때 높은 온도로.',store:'걸어서 보관하면 구김이 덜해요.',tip:'자연스러운 구김은 린넨의 멋이에요.'},
    {k:'poly',name:'폴리에스터',wash:'30도 세탁기 일반 코스.',dry:'빨리 말라요. 건조기는 저온.',iron:'낮은 온도, 천을 대고.',store:'걸어서 보관.',tip:'정전기가 심하면 섬유유연제를 조금.'},
    {k:'denim',name:'데님',every:6,wash:'뒤집어서 찬물 세탁. 처음 몇 번은 물이 빠지니 단독으로.',dry:'뒤집은 채 걸어서 그늘 건조, 건조기는 피해요.',iron:'뒤집어서 중간 온도.',store:'접어서 보관.',tip:'자주 빨지 않을수록 색이 오래가요. 냄새는 바람에 걸어 두면 빠져요.'},
    {k:'leather',name:'가죽',every:0,wash:'물세탁은 안 돼요. 얼룩은 마른 천으로, 심하면 가죽 전문 세탁.',dry:'젖으면 그늘에서 자연 건조, 드라이어 금지.',iron:'다림질하지 않아요.',store:'통풍되는 천 커버에 걸어서. 비닐은 곰팡이가 생겨요.',tip:'3~6개월마다 가죽 크림을 얇게 발라요.'},
    {k:'suede',name:'스웨이드',every:0,wash:'물에 약해요. 전용 지우개와 솔로 결 방향대로.',dry:'젖으면 그늘에서 말린 뒤 솔로 결을 세워요.',iron:'하지 않아요.',store:'통풍되는 곳에.',tip:'처음 신기 전에 방수 스프레이를 뿌려 두면 비 오는 날 걱정이 줄어요.'},
    {k:'silk',name:'실크',wash:'드라이클리닝 권장. 집에서는 찬물 중성세제로 빠르게 손세탁.',dry:'수건으로 감싸 물기 빼고 그늘에. 햇빛에 색이 바래요.',iron:'가장 낮은 온도, 천을 대고 뒷면에서.',store:'걸어서, 향수·땀이 묻은 채 두지 않아요.',tip:'향수는 옷을 입기 전에 뿌리고 마른 뒤 입어요.'},
    {k:'down',name:'다운(패딩)',every:0,wash:'시즌 끝에 한 번. 다운 전용 중성세제로 30도 울 코스. 섬유유연제는 금지.',dry:'건조기 저온에 테니스공 두세 개를 넣어 털을 살려요.',iron:'하지 않아요.',store:'압축하지 말고 넉넉한 커버에 걸어서.',tip:'드라이클리닝은 털의 기름기를 빼서 보온이 줄 수 있어요.'},
    {k:'knitsyn',name:'니트(아크릴 등)',every:4,wash:'뒤집어서 세탁망, 울 코스 찬물.',dry:'평평하게 뉘어서.',iron:'스팀만.',store:'접어서.',tip:'보풀이 잘 생기니 가방끈 마찰을 줄여요.'},
    {k:'tech',name:'기능성 원단',every:1,wash:'찬물 세탁, 섬유유연제는 땀 배출 기능을 떨어뜨려요.',dry:'그늘 건조, 건조기는 피해요.',iron:'하지 않아요.',store:'걸어서.',tip:'땀 젖은 채로 두면 냄새가 배니 바로 빨아요.'},
    {k:'canvas',name:'캔버스·면 신발',every:0,wash:'솔에 중성세제를 묻혀 닦고 미지근한 물로 헹궈요.',dry:'신문지를 넣고 그늘에서 세워 말려요.',iron:'하지 않아요.',store:'통풍되는 곳에.',tip:'흰 운동화는 치약이나 베이킹소다로 밑창 때가 잘 빠져요.'},
    {k:'metal',name:'금속·주얼리',every:0,wash:'쓴 뒤 부드러운 천으로 닦아요. 물·향수·온천은 피해요.',dry:'물에 닿으면 바로 닦아 말려요.',iron:'해당 없음.',store:'하나씩 지퍼백에 넣어 공기를 빼면 변색이 줄어요.',tip:'은은 치약보다 전용 광택 천이 안전해요.'}
  ];
  const DEFAULT_MAT = {top:'cotton',bottom:'cotton',dress:'poly',outer:'poly',shoes:'canvas',bag:'leather',acc:'metal'};
  const SUB_MAT = {knit:'wool',turtle:'wool',jeans:'denim',denimjk:'denim',padding:'down',lightdown:'down',coat:'wool',loafers:'leather',boots:'leather',heels:'leather',sporttop:'tech',jogger:'tech',windbreaker:'poly',scarf:'wool',gloves:'wool',beanie:'knitsyn',knitdress:'knitsyn',cap:'cotton',tie:'silk',belt:'leather',blouse:'poly',slacks:'poly'};

  // 색: n 무채색(어디에나 어울림), e 흙빛(서로 잘 어울림), h 색상각
  const COLORS = [
    ['white','흰색','#F5F5F2','n'],['ivory','아이보리','#EDE6D6','n'],['beige','베이지','#D8C3A0','e'],['camel','카멜','#B0814A','e'],
    ['brown','브라운','#6B4A32','e'],['grey','회색','#9A9A9E','n'],['charcoal','차콜','#44454A','n'],['black','검정','#1C1C1E','n'],
    ['navy','네이비','#1F2C4C','n'],['denim','데님','#4A6A94','n'],['sky','하늘','#A9C8E8',210],['blue','파랑','#2F6BD8',222],
    ['khaki','카키','#6F6E45','e'],['green','초록','#3E7D4F',140],['mint','민트','#A8DCC8',160],['yellow','노랑','#F2C94C',48],
    ['orange','주황','#E8833A',25],['red','빨강','#C8332F',2],['burgundy','버건디','#6E1F2B',350],['pink','분홍','#F2B6C1',345],
    ['purple','보라','#7A5BA6',270],['lavender','라벤더','#C9B8E3',262],['pattern','무늬','#B9B9C0','p']
  ].map(a=>({k:a[0],name:a[1],hex:a[2],kind:typeof a[3]==='number'?'h':a[3],hue:typeof a[3]==='number'?a[3]:null}));

  // 일정 종류: 필요한 스타일, 추천 액세서리, 설명
  const OCC = [
    {k:'daily',name:'일상',st:['c'],acc:['cross','cap','watch'],note:'편하고 깔끔하게'},
    {k:'work',name:'출근',st:['s','c'],acc:['tote','watch','belt'],note:'단정하지만 움직이기 편하게'},
    {k:'meeting',name:'회의·발표',st:['s','f'],acc:['tote','watch','belt'],note:'신뢰감 있는 무채색 위주'},
    {k:'date',name:'데이트·약속',st:['s','c'],acc:['cross','necklace','earring','watch'],note:'포인트 하나로 산뜻하게'},
    {k:'formal',name:'결혼식·행사',st:['f','s'],acc:['clutch','necklace','earring','watch','tie'],note:'격식 있게, 흰색은 피해요'},
    {k:'interview',name:'면접',st:['f'],acc:['tote','watch','belt','tie'],note:'네이비·차콜·검정으로 깔끔하게'},
    {k:'perform',name:'공연·연주',st:['f','s'],acc:['watch','earring'],note:'검정 위주, 팔이 편한 옷'},
    {k:'sport',name:'운동',st:['a'],acc:['backpack','cap'],note:'땀 잘 마르는 기능성'},
    {k:'travel',name:'여행·나들이',st:['c','a'],acc:['backpack','cross','cap','sunglasses'],note:'오래 걸어도 편한 신발'},
    {k:'rest',name:'집·휴식',st:['c','a'],acc:[],note:'가장 편한 옷으로'}
  ];
  const OCC_WORDS = [
    [/면접/,'interview'],[/결혼|웨딩|돌잔치|장례|조문|행사|파티|시상/,'formal'],[/공연|연주|리허설|콘서트|레슨|합주|발표회/,'perform'],
    [/회의|미팅|발표|프레젠|PT|보고|고객/i,'meeting'],[/출근|업무|근무|사무실|회사|work/i,'work'],[/데이트|약속|모임|소개팅|저녁|식사|생일/,'date'],
    [/헬스|운동|요가|필라|러닝|등산|수영|테니스|골프|자전거|축구|농구|gym/i,'sport'],[/여행|나들이|캠핑|소풍|휴가|공항|비행/,'travel'],[/휴식|집콕|쉬는/,'rest']
  ];

  // 체감 기온별 필요한 따뜻함 [상의 최소, 최대], [겉옷 최소, 최대] 또는 null(필요 없음), opt 겉옷 있으면 좋음, 하의 [최소, 최대]
  const BANDS = [
    {min:28,label:'한여름',top:[0,1],outer:null,bottom:[0,1],tip:'민소매·반팔, 반바지나 얇은 치마'},
    {min:23,label:'더움',top:[1,2],outer:null,bottom:[0,2],tip:'반팔, 얇은 셔츠, 면바지'},
    {min:20,label:'따뜻함',top:[1,2],outer:[1,1],opt:true,bottom:[1,2],tip:'긴팔이나 반팔에 얇은 가디건'},
    {min:17,label:'선선함',top:[2,3],outer:[1,2],opt:true,bottom:[2,2],tip:'얇은 니트, 맨투맨, 가디건'},
    {min:12,label:'쌀쌀함',top:[2,3],outer:[2,2],bottom:[2,2],tip:'자켓, 가디건, 청바지'},
    {min:9,label:'추움',top:[2,3],outer:[2,3],bottom:[2,3],tip:'트렌치코트, 자켓에 니트'},
    {min:5,label:'꽤 추움',top:[3,4],outer:[3,4],bottom:[2,4],tip:'코트, 두꺼운 니트, 히트텍'},
    {min:-99,label:'한겨울',top:[3,4],outer:[4,5],bottom:[3,4],tip:'패딩, 목도리, 장갑, 기모'}
  ];

  // 나 알아보기: 스타일 성향 + 퍼스널 컬러 + 추위·더위
  const STYLES = {
    minimal:{name:'미니멀',desc:'군더더기 없는 선과 무채색. 적은 옷으로 오래 입는 타입이에요.',subs:['knit','shirt','slacks','wide','coat','loafers','tote','turtle','watch'],colors:['white','black','grey','charcoal','ivory','navy']},
    classic:{name:'클래식',desc:'셔츠, 자켓, 트렌치처럼 시간이 지나도 단정한 옷을 좋아해요.',subs:['shirt','blouse','jacket','trench','slacks','loafers','watch','belt','coat'],colors:['navy','beige','camel','white','burgundy','brown']},
    casual:{name:'캐주얼',desc:'티셔츠와 청바지처럼 편하고 산뜻한 차림이 잘 맞아요.',subs:['tee','sweat','jeans','cotton','denimjk','sneakers','cross','cap','longtee'],colors:['denim','white','grey','navy','sky','khaki']},
    street:{name:'스트릿',desc:'넉넉한 핏과 개성 있는 포인트로 나만의 분위기를 내요.',subs:['hoodie','jogger','wide','windbreaker','padding','sneakers','cap','backpack','beanie'],colors:['black','grey','khaki','red','blue','green']},
    feminine:{name:'페미닌',desc:'부드러운 선과 소재, 원피스와 치마로 분위기를 살려요.',subs:['blouse','skirt','longskirt','dress','knitdress','cardigan','heels','necklace','earring','clutch'],colors:['pink','ivory','lavender','sky','beige','burgundy']},
    sporty:{name:'스포티',desc:'움직이기 편한 기능성 옷과 운동화가 기본이에요.',subs:['sporttop','jogger','windbreaker','lightdown','sneakers','cap','backpack','tee','hoodie'],colors:['black','navy','grey','white','blue']},
    natural:{name:'내추럴',desc:'면·린넨 같은 자연 소재와 흙빛 색으로 편안하게 입어요.',subs:['cotton','cardigan','longskirt','knit','sandals','tote','wide','dress'],colors:['beige','ivory','khaki','brown','camel','green']}
  };
  const SEASONS = {
    spring:{name:'봄 웜',desc:'밝고 따뜻한 색이 얼굴을 화사하게 해요. 아이보리, 코랄, 밝은 베이지가 좋아요.',best:['ivory','beige','camel','yellow','orange','mint','pink','sky'],avoid:['black','charcoal','burgundy','purple']},
    summer:{name:'여름 쿨',desc:'부드럽고 차가운 파스텔이 잘 어울려요. 흰색, 하늘, 라벤더, 연한 회색이 좋아요.',best:['white','grey','sky','lavender','pink','navy','mint','denim'],avoid:['orange','camel','khaki','brown','yellow']},
    autumn:{name:'가을 웜',desc:'깊고 따뜻한 흙빛이 잘 받아요. 카멜, 카키, 브라운, 버건디가 좋아요.',best:['beige','camel','brown','khaki','burgundy','orange','green','ivory'],avoid:['lavender','pink','sky','white']},
    winter:{name:'겨울 쿨',desc:'선명한 대비가 또렷하게 살려 줘요. 검정, 새하얀 흰색, 네이비, 빨강이 좋아요.',best:['black','white','navy','charcoal','red','blue','burgundy','purple'],avoid:['beige','camel','orange','khaki','yellow','ivory']}
  };
  // 질문: 각 답은 점수 묶음. s:스타일, w:웜(+)/쿨(-), d:깊이(밝음- / 짙음+), se:계절 직접, cold:추위
  const QUIZ = [
    {sec:'style',q:'주말에 가장 자주 입는 차림은요?',a:[['깔끔한 니트와 슬랙스',{s:{minimal:2}}],['셔츠에 자켓',{s:{classic:2}}],['티셔츠와 청바지',{s:{casual:2}}],['후드와 넉넉한 바지',{s:{street:2}}],['원피스나 치마',{s:{feminine:2}}],['운동복이나 트레이닝복',{s:{sporty:2}}],['린넨·면 같은 편한 소재',{s:{natural:2}}]]},
    {sec:'style',q:'옷을 고를 때 가장 중요한 건요?',a:[['단순하고 깔끔한 것',{s:{minimal:2}}],['오래 입는 품질과 단정함',{s:{classic:2}}],['편하고 무난한 것',{s:{casual:1,sporty:1}}],['남들과 다른 개성',{s:{street:2}}],['부드러운 분위기',{s:{feminine:2}}],['자연스러운 소재',{s:{natural:2}}]]},
    {sec:'style',q:'끌리는 색 조합은요?',sw:true,a:[['무채색',{s:{minimal:2}},['black','grey','white']],['네이비와 베이지',{s:{classic:2}},['navy','beige','white']],['청과 흰색',{s:{casual:2}},['denim','white','sky']],['강한 포인트 색',{s:{street:2}},['black','red','blue']],['파스텔',{s:{feminine:2}},['pink','lavender','sky']],['흙빛',{s:{natural:2}},['beige','khaki','brown']]]},
    {sec:'style',q:'편한 핏은요?',a:[['몸에 딱 맞게',{s:{classic:1,minimal:1}}],['적당히 여유 있게',{s:{casual:1,natural:1}}],['넉넉하게',{s:{street:2}}],['몸선이 살게',{s:{feminine:2}}],['움직이기 편하게',{s:{sporty:2}}]]},
    {sec:'color',q:'손목 안쪽 핏줄은 어떤 색에 가까워요?',tip:'밝은 곳에서 손목 안쪽을 보면 돼요. 초록빛이면 웜, 파랑·보라빛이면 쿨일 가능성이 높아요.',a:[['초록빛',{w:2}],['파랑이나 보랏빛',{w:-2}],['잘 모르겠어요',{}]]},
    {sec:'color',q:'더 잘 어울리는 액세서리는요?',a:[['금색',{w:2}],['은색',{w:-2}],['둘 다 비슷해요',{}]]},
    {sec:'color',q:'햇볕에 타면 어떻게 되나요?',a:[['금방 구릿빛으로 타요',{w:1,d:1}],['빨갛게 익고 잘 안 타요',{w:-1,d:-1}],['비슷하게 조금 타요',{}]]},
    {sec:'color',q:'얼굴 아래에 대 봤을 때 더 화사한 쪽은요?',tip:'흰 종이와 아이보리(누런 종이)를 턱 아래에 대 보면 알 수 있어요.',sw:true,a:[['아이보리',{w:2},['ivory']],['새하얀 흰색',{w:-2},['white']],['잘 모르겠어요',{},[]]]},
    {sec:'color',q:'머리카락과 눈동자 색은요?',a:[['밝은 갈색',{d:-2}],['짙은 갈색',{d:0}],['검정에 가까워요',{d:2}]]},
    {sec:'color',q:'입었을 때 칭찬을 많이 받은 색은요?',sw:true,a:[['코랄·밝은 주황',{se:'spring'},['orange','pink','ivory']],['파스텔·라벤더',{se:'summer'},['lavender','sky','pink']],['카멜·카키·버건디',{se:'autumn'},['camel','khaki','burgundy']],['검정·흰색·원색',{se:'winter'},['black','white','red']],['잘 모르겠어요',{},[]]]},
    {sec:'body',q:'추위와 더위는 어떤가요?',tip:'답에 맞춰 체감 기온을 2도씩 조정해서 옷 두께를 골라요.',a:[['추위를 많이 타요',{cold:2}],['보통이에요',{cold:0}],['더위를 많이 타요',{cold:-2}]]}
  ];
  // 상품명·영수증 글자에서 종류·색·소재 알아내기 (앞에 있는 것이 우선)
  const SUB_WORDS = [[/니트\s*원피스|스웨터\s*드레스/,'knitdress'],[/청\s*자켓|데님\s*(자켓|재킷)|트러커/i,'denimjk'],[/경량|라이트\s*다운|패딩\s*조끼|베스트\s*패딩/,'lightdown'],[/트렌치/,'trench'],[/패딩|다운\s*(자켓|재킷|점퍼)|푸퍼|파카|puffer|down jacket/i,'padding'],[/코트|coat/i,'coat'],[/바람막이|윈드\s*브레이커|windbreaker/i,'windbreaker'],[/가디건|카디건|cardigan/i,'cardigan'],[/블레이저|자켓|재킷|jacket|blazer/i,'jacket'],
    [/터틀|폴라|turtle/i,'turtle'],[/맨투맨|스웨트\s*셔츠|sweatshirt/i,'sweat'],[/후드|후디|hood/i,'hoodie'],[/니트|스웨터|knit|sweater/i,'knit'],[/블라우스|blouse/i,'blouse'],[/피케|폴로|polo/i,'polo'],[/민소매|나시|슬리브리스|sleeveless|tank/i,'sleeveless'],[/긴팔|롱\s*슬리브|long\s*sleeve/i,'longtee'],[/티셔츠|반팔\s*티|t-?shirt/i,'tee'],[/셔츠|남방|shirt/i,'shirt'],[/반팔|반소매|tee/i,'tee'],
    [/원피스|드레스|dress/i,'dress'],[/청바지|데님\s*팬츠|jeans|denim pants/i,'jeans'],[/슬랙스|slacks|trousers/i,'slacks'],[/조거|트레이닝|스웨트\s*팬츠|jogger|sweatpants/i,'jogger'],[/기모\s*(팬츠|바지)/,'fleecepants'],[/와이드/,'wide'],[/치노|면\s*바지|코튼\s*팬츠|chino/i,'cotton'],[/반바지|쇼츠|하프\s*팬츠|shorts/i,'shorts'],[/롱\s*스커트|맥시|maxi/i,'longskirt'],[/스커트|치마|skirt/i,'skirt'],
    [/운동화|스니커즈|러닝화|sneaker|runner/i,'sneakers'],[/로퍼|구두|더비|옥스포드|loafer|derby/i,'loafers'],[/힐|펌프스|heel|pump/i,'heels'],[/부츠|첼시|boots?/i,'boots'],[/샌들|슬리퍼|sandal|slide/i,'sandals'],
    [/토트|tote/i,'tote'],[/크로스|숄더\s*백|메신저|cross/i,'cross'],[/백팩|배낭|backpack/i,'backpack'],[/클러치|clutch/i,'clutch'],
    [/시계|watch/i,'watch'],[/목걸이|네크리스|necklace/i,'necklace'],[/귀걸이|이어링|earring/i,'earring'],[/반지|팔찌|ring|bracelet/i,'ring'],[/비니|beanie/i,'beanie'],[/캡|모자|볼캡|버킷|cap|hat/i,'cap'],[/머플러|목도리|스카프|scarf|muffler/i,'scarf'],[/장갑|glove/i,'gloves'],[/선글라스|sunglass/i,'sunglasses'],[/벨트|belt/i,'belt'],[/넥타이|tie/i,'tie'],[/팬츠|바지|pants/i,'cotton'],[/티$/,'tee']];
  const COLOR_WORDS = [[/스카이|하늘|소라|sky/i,'sky'],[/차콜|charcoal/i,'charcoal'],[/네이비|곤색|navy/i,'navy'],[/인디고|데님|진청|중청|연청|denim|indigo/i,'denim'],[/블랙|검정|black/i,'black'],[/오프\s*화이트|아이보리|크림|ivory|cream|ecru/i,'ivory'],[/화이트|흰색|하양|white/i,'white'],[/베이지|오트밀|beige|oatmeal/i,'beige'],[/카멜|camel/i,'camel'],[/브라운|갈색|모카|초코|brown/i,'brown'],[/그레이|회색|멜란지|grey|gray/i,'grey'],[/카키|올리브|khaki|olive/i,'khaki'],[/민트|mint/i,'mint'],[/그린|초록|green/i,'green'],[/옐로|노랑|머스타드|yellow|mustard/i,'yellow'],[/오렌지|주황|코랄|orange|coral/i,'orange'],[/버건디|와인|burgundy|wine/i,'burgundy'],[/레드|빨강|red/i,'red'],[/핑크|분홍|pink/i,'pink'],[/라벤더|연보라|lavender/i,'lavender'],[/퍼플|보라|purple/i,'purple'],[/블루|파랑|blue/i,'blue'],[/스트라이프|체크|플라워|도트|패턴|stripe|check|floral/i,'pattern']];
  const MAT_WORDS = [[/캐시미어|cashmere/i,'cashmere'],[/울|wool|메리노/i,'wool'],[/린넨|리넨|linen/i,'linen'],[/실크|silk|새틴|satin/i,'silk'],[/스웨이드|suede/i,'suede'],[/가죽|레더|leather/i,'leather'],[/덕\s*다운|구스|다운|down/i,'down'],[/데님|denim/i,'denim'],[/기능성|드라이핏|쿨링|기모\s*트레이닝|나일론|nylon/i,'tech'],[/폴리|poly/i,'poly'],[/면|코튼|cotton/i,'cotton']];
  return {CATS,SUB_WORDS,COLOR_WORDS,MAT_WORDS,SUBS,MATS,DEFAULT_MAT,SUB_MAT,COLORS,OCC,OCC_WORDS,BANDS,STYLES,SEASONS,QUIZ};
})();
