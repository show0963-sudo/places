/* 캠핑 방 데이터: 캠핑 방식, 짐 목록, 실제 판매 장비, 텐트 구성, 업적.
   가격은 판매처 화면에서 확인한 값이에요(확인 날짜 at). 바뀌었을 수 있으니 살 때 판매처에서 다시 보세요. */
window.CAMP_DATA = (function(){
  const KM_CO = 'https://www.kolonmall.com/Brands/coleman/List/133010060000', KM_KV = 'https://www.kolonmall.com/Brand/kovea';

  /* 캠핑 방식. studio = 누크 OS 3D 스튜디오의 텐트 구성 시안(주소 끝 #이름) */
  const STYLES = {
    solo:   {n:'솔로 백패킹', s:'1~2인, 메고 걷는 가벼운 짐', studio:'camp-solo', img:'img/camp-solo.jpg', people:1, ground:'deck',
             gear:['montana','mipu','airadapt','lumiere']},
    auto:   {n:'커플 오토캠핑', s:'2인, 돔 텐트 + 타프 거실', studio:'camp-couple', img:'img/camp-couple.jpg', people:2, ground:'gravel',
             gear:['touringlx','recta34','roll90','fieldcap','fieldcap','comfortlux','family2in1','stand4','bg600','comex36','firedisc']},
    family: {n:'가족 투룸', s:'4인, 침실과 거실이 한 텐트', studio:'camp-family', img:'img/camp-family.jpg', people:4, ground:'grass',
             gear:['tough2','roll90','fieldcap','fieldcap','fieldcap','fieldcap','comfortlux','comfortlux','family2in1','family2in1','stand4','bg600','bg600','dongnam60','firedisc']},
    car:    {n:'차박 도킹', s:'차 안에서 자고 쉘터는 거실', studio:'camp-car', img:'img/camp-car.jpg', people:2, ground:'gravel',
             gear:['carside','roll90','fieldcap','fieldcap','bg600','comex36']}
  };

  /* 사이트 바닥: 팩 고르기 */
  const GROUNDS = {
    deck:  {n:'데크', peg:'데크팩(데크 틈에 끼우는 고정구)이나 로프 고리가 필요해요. 일반 팩은 박히지 않아요.'},
    gravel:{n:'파쇄석', peg:'25~30cm 단조팩이 잘 버텨요. 기본 동봉 알루미늄 팩은 휘기 쉬워요.'},
    grass: {n:'잔디', peg:'기본 팩도 잘 박혀요. 비 온 뒤에는 긴 팩으로 바꾸고, 그라운드시트는 텐트 바닥보다 작게 까세요.'},
    sand:  {n:'모래·해변', peg:'모래팩(넓은 팩)이나 모래주머니에 묶는 방식이 필요해요.'}
  };

  /* 짐 목록: [id, 이름, 묶음, 방식(b 백패킹 a 오토 f 가족 c 차박), 계절(s 봄 u 여름 f 가을 w 겨울, 빈칸=사계절), 꼭(1), 바닥(선택)] */
  const PACK = [
    ['tent','텐트 본체·플라이·폴','shelter','bafc','',1],
    ['peg','팩·망치','shelter','afc','',1],
    ['pegb','팩(가벼운 것)','shelter','b','',1],
    ['pegdeck','데크팩','shelter','bafc','',1,'deck'],
    ['pegsand','모래팩','shelter','bafc','',1,'sand'],
    ['sheet','그라운드시트','shelter','baf','',0],
    ['tarp','타프와 폴','shelter','af','',0],
    ['rope','여분 스트링·스토퍼','shelter','bafc','',0],
    ['dock','도킹 쉘터','shelter','c','',1],
    ['flat','차박 평탄화 매트·쿠션','shelter','c','',1],
    ['shade','창문 암막·방충망','shelter','c','',0],
    ['mat','매트','sleep','baf','',1],
    ['bag','침낭','sleep','bafc','',1],
    ['pillow','베개','sleep','bafc','',0],
    ['emat','전기 매트·담요','sleep','afc','w',0],
    ['hotpack','핫팩','sleep','bafc','w',0],
    ['chair','체어','living','bafc','',1],
    ['table','테이블','living','bafc','',1],
    ['rug','러그','living','af','',0],
    ['rack','선반·수납 박스','living','af','',0],
    ['burner','버너','kitchen','bafc','',1],
    ['gas','연료(가스) 여분','kitchen','bafc','',1],
    ['pot','코펠·냄비·팬','kitchen','bafc','',1],
    ['cutlery','수저·컵·접시','kitchen','bafc','',1],
    ['cooler','아이스박스·아이스팩','kitchen','afc','',1],
    ['water','물통·식수','kitchen','bafc','',1],
    ['wash','설거지 도구·세제','kitchen','afc','',0],
    ['towel','키친타월·물티슈','kitchen','bafc','',0],
    ['lantern','메인 랜턴','light','bafc','',1],
    ['head','헤드랜턴','light','bafc','',1],
    ['power','보조배터리·충전선','light','bafc','',1],
    ['reel','전기 릴선(전기 사이트)','light','afc','',0],
    ['fire','화로대','fire','afc','',0],
    ['wood','장작·착화제·라이터','fire','afc','',0],
    ['glove','장작 장갑·집게','fire','afc','',0],
    ['bucket','불 끄는 물통','fire','afc','',0],
    ['aid','구급약·밴드','safety','bafc','',1],
    ['bug','벌레 기피제·모기향','safety','bafc','suf',0],
    ['co','일산화탄소 경보기(난방할 때)','safety','afc','w',1],
    ['trash','쓰레기봉투','safety','bafc','',1],
    ['tissue','휴지','safety','bafc','',1],
    ['clothes','여벌 옷·양말','clothes','bafc','',1],
    ['rain','방수 재킷','clothes','bafc','',0],
    ['light','경량 패딩','clothes','bafc','sfw',0],
    ['down','두꺼운 패딩·방한화','clothes','bafc','w',1],
    ['hat','모자·선크림','clothes','bafc','u',0],
    ['slipper','슬리퍼','clothes','afc','',0]
  ];
  const PACK_CATS = {shelter:'쉘터', sleep:'잠자리', living:'거실', kitchen:'주방', light:'조명·전기', fire:'불', safety:'안전·위생', clothes:'옷'};

  /* 실제 판매 장비 (3D 스튜디오와 같은 목록). p=원, 텐트·타프는 w×d×h m */
  const GEAR = {
    touringlx: {cat:'tent', kind:'dome', n:'콜맨 투어링 돔 LX 내추럴 카모', p:224000, w:2.1, d:3.0, h:1.2, cap:2, src:'코오롱몰', url:KM_CO, at:'2026-12-08'},
    hubdome:   {cat:'tent', kind:'dome', n:'코베아 베이스 허브돔 2P', p:227950, w:2.2, d:1.5, h:1.15, cap:2, src:'코오롱몰', url:KM_KV, at:'2026-12-08'},
    notos270:  {cat:'tent', kind:'dome', n:'콜맨 웨더마스터 노토스 돔 270', p:742400, w:2.7, d:2.7, h:1.75, cap:4, src:'코오롱몰', url:KM_CO, at:'2026-12-08'},
    montana:   {cat:'tent', kind:'backpack', n:'코베아 몬타나 N 2인용 백패킹 텐트', p:324000, w:2.1, d:1.3, h:1.05, cap:2, src:'코오롱몰', url:KM_KV, at:'2026-12-08'},
    tough2:    {cat:'tent', kind:'tworoom', n:'콜맨 터프 스크린 2룸 하우스 (올리브/샌드)', p:679200, w:3.4, d:5.6, h:2.0, cap:4, src:'코오롱몰', url:KM_CO, at:'2026-12-08'},
    tough2ldx: {cat:'tent', kind:'tworoom', n:'콜맨 터프 스크린 2룸 하우스/LDX 플러스', p:904000, w:3.4, d:5.6, h:2.0, cap:4, src:'코오롱몰', url:'https://www.kolonmall.com/Product/K1758012588469019NO01', at:'2026-12-08'},
    ghostrace: {cat:'tent', kind:'tunnel', n:'코베아 고스트 레이스 터널형 거실 텐트 풀세트', p:920000, w:3.2, d:6.4, h:2.0, cap:4, src:'코오롱몰', url:KM_KV, at:'2026-12-08'},
    carside:   {cat:'tent', kind:'carside', n:'콜맨 카 사이드 텐트/3025', p:448800, w:3.0, d:2.6, h:2.0, cap:2, src:'코오롱몰', url:KM_CO, at:'2026-12-08'},
    carm2:     {cat:'tent', kind:'carside', n:'코베아 투어링 카 쉘터 M2', p:290030, w:2.6, d:2.8, h:1.9, cap:2, src:'코오롱몰', url:KM_KV, at:'2026-12-08'},
    recta34:   {cat:'tarp', n:'캠핑지구 블랙코팅 렉타 타프 300×400', p:79000, w:4, d:3, src:'SSG', url:'https://www.ssg.com/item/itemView.ssg?itemId=1000549124338', at:'2026-12-08'},
    fieldcap:  {cat:'chair', n:'코베아 필드 캡틴 체어 L 블랙', p:72750, src:'코오롱몰', url:KM_KV, at:'2026-12-08'},
    airadapt:  {cat:'chair', n:'코베아 에어 어댑트 체어 경량 접이식', p:47530, src:'코오롱몰', url:KM_KV, at:'2026-12-08'},
    recliner:  {cat:'chair', n:'코베아 리클라이너 그라운드 체어', p:38000, src:'코오롱몰', url:KM_KV, at:'2026-12-08'},
    roll90:    {cat:'table', n:'콜맨 내추럴 모자이크 롤 테이블 90 플러스', p:135200, src:'코오롱몰', url:KM_CO, at:'2026-12-08'},
    bbq3way:   {cat:'table', n:'콜맨 3웨이 BBQ 테이블 세트', p:129600, src:'코오롱몰', url:KM_CO, at:'2026-12-08'},
    comfortlux:{cat:'mat', n:'코베아 컴포트 럭스 더블 자충 매트', p:207000, src:'코오롱몰', url:'https://www.kolonmall.com/Product/K1717571395271052NO01', at:'2026-12-08'},
    campmat260:{cat:'mat', n:'코베아 캠프매트 260 KS8MA0104', p:65000, src:'SSG', url:'https://www.ssg.com/item/itemView.ssg?itemId=1000034440811', at:'2026-11-30'},
    mipu:      {cat:'bag', n:'코베아 마이푸 침낭 (머미형)', p:63050, src:'코오롱몰', url:KM_KV, at:'2026-12-08'},
    family2in1:{cat:'bag', n:'콜맨 패밀리 2 IN 1 C10 그레이지 침낭', p:124000, src:'코오롱몰', url:KM_CO, at:'2026-12-08'},
    bg600:     {cat:'light', n:'콜맨 배터리가드 LED 랜턴 600 블랙', p:35200, src:'코오롱몰', url:KM_CO, at:'2026-12-08'},
    lumiere:   {cat:'light', n:'콜맨 루미에르 글로브 인디고라벨', p:23200, src:'코오롱몰', url:KM_CO, at:'2026-12-08'},
    stand4:    {cat:'light', n:'콜맨 랜턴 스탠드 4', p:55200, src:'코오롱몰', url:KM_CO, at:'2026-12-08'},
    comex36:   {cat:'cooler', n:'코멕스 하드쿨러백 36L', p:53460, src:'SSG', url:'https://m.ssg.com/item/itemView.ssg?itemId=1000819020195', at:'2026-12-08'},
    dongnam60: {cat:'cooler', n:'동남보온 바퀴 달린 아이스박스 60L', p:153640, src:'SSG', url:'https://www.ssg.com/item/itemView.ssg?itemId=1000027991999', at:'2026-12-08'},
    firedisc:  {cat:'fire', n:'콜맨 파이어 디스크 맥스', p:124800, src:'코오롱몰', url:KM_CO, at:'2026-12-08'}
  };
  const GEAR_CATS = {tent:'텐트·쉘터', tarp:'타프', chair:'체어', table:'테이블', mat:'매트', bag:'침낭', light:'조명', cooler:'쿨러', fire:'화로대'};
  /* 짐 목록 항목을 채워 주는 장비 묶음 */
  const GEAR_FILLS = {tent:['tent','dock'], tarp:['tarp'], chair:['chair'], table:['table'], mat:['mat'], bag:['bag'], light:['lantern'], cooler:['cooler'], fire:['fire']};
  /* 3D 스튜디오 가구 종류 → 장비 묶음(누크 OS에서 캠핑 구역에 놓은 것도 가진 것으로 봐요) */
  const ZONE_KIND = {tent:'tent', tarp:'tarp', cchair:'chair', ctable:'table', cmat:'mat', sbag:'bag', lantern:'light', lstand:'light', cooler:'cooler', firepit:'fire'};

  const KIND_N = {dome:'돔', backpack:'백패킹', tworoom:'투룸', tunnel:'터널', carside:'차박 쉘터'};

  /* 업적: [id, 이름, 설명] */
  const BADGES = [
    ['first','첫 캠핑','캠핑 기록을 처음 남겼어요'],
    ['n5','다섯 밤','모두 합쳐 5박을 했어요'],
    ['n20','스무 밤','모두 합쳐 20박을 했어요'],
    ['n50','쉰 밤','모두 합쳐 50박을 했어요'],
    ['winter','겨울 캠퍼','12~2월에 캠핑했어요'],
    ['seasons','사계절','봄·여름·가을·겨울 모두 캠핑했어요'],
    ['styles','여러 방식','캠핑 방식 세 가지 이상을 해 봤어요'],
    ['places5','다섯 곳','서로 다른 다섯 곳에서 캠핑했어요'],
    ['packed','완벽한 짐','꼭 챙길 짐을 하나도 빠짐없이 챙겼어요'],
    ['streak3','석 달 연속','석 달 연속으로 매달 캠핑했어요'],
    ['star5','별 다섯 밤','별점 5점을 준 캠핑이 있어요'],
    ['crew','함께 가요','네 명 이상이 함께 캠핑했어요']
  ];

  return {STYLES, GROUNDS, PACK, PACK_CATS, GEAR, GEAR_CATS, GEAR_FILLS, ZONE_KIND, KIND_N, BADGES};
})();
