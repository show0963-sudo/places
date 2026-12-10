/* 점화 궤도 — 게임 데이터 (로켓·연료·미사일·강화·스테이지·적·업적) */
'use strict';

// 연료: 연소 방식이 가속·최고 속도·부스트·열에 영향을 줘요
const FUELS = [
  {id:'liquid', name:'액체 연료', short:'액체', col:'#FF9A3C', col2:'#FFE2A8', body:'#F4F6FA', trim:'#FF7A2F',
    acc:1, vmax:1, boostAcc:1.7, boostV:1.45, cap:100, drain:30, regen:20, heat:22, cool:34,
    desc:'케로신과 액체 산소. 추력을 고르게 조절해요. 부스트 중에는 주포 연사가 30% 빨라져요.',
    tag:'균형 · 연사 부스트', unlock:{cost:0}},
  {id:'methane', name:'메탄 연료', short:'메탄', col:'#4FB8FF', col2:'#D6F1FF', body:'#E9EEF5', trim:'#2F7DFF',
    acc:.85, vmax:1.12, boostAcc:1.55, boostV:1.5, cap:140, drain:24, regen:28, heat:0, cool:40,
    desc:'깨끗하게 타서 열이 쌓이지 않아요. 최고 속도와 부스트 시간이 길지만, 가속이 느려 관성이 커요. 부스트 중 스치기 판정이 넓어지고 과연소가 두 배로 차요.',
    tag:'최고 속도 · 무과열', unlock:{cost:400, need:0}},
  {id:'hybrid', name:'하이브리드', short:'하이브리드', col:'#C26BFF', col2:'#F1DDFF', body:'#F2EEF8', trim:'#8E4BFF',
    acc:1.22, vmax:1, boostAcc:1.8, boostV:1.4, cap:100, drain:26, regen:22, heat:44, cool:30,
    desc:'고체 연료에 액체 산화제를 뿌려 폭발적으로 점화해요. 부스트를 켜는 순간 무적 점화 돌진으로 적을 들이받아요. 대신 열이 빨리 차요.',
    tag:'점화 돌진 · 높은 가속', unlock:{cost:900, need:1}},
  {id:'solid', name:'고체 연료', short:'고체', col:'#FF5A3C', col2:'#FFE07A', body:'#F7F1EA', trim:'#E0352B',
    acc:1.35, vmax:1.18, decel:.42, boostAcc:1, boostV:1, cap:2, drain:0, regen:0, heat:0, cool:0,
    desc:'한번 불붙으면 끌 수 없어요. 추력이 가장 세지만 잘 멈추지 못해요. 부스트 대신 "단 분리"로 순간 돌진하고, 떨어진 부스터가 터져 탄을 지워요.',
    tag:'단 분리 · 최강 추력', unlock:{cost:1600, need:3}},
];
// 크기: 질량·판정·장갑·미사일 장착 칸
const SIZES = [
  {id:'s', name:'소형', short:'소', acc:2300, vmax:335, r:4.5, armor:3, slots:1, fire:.075, dmg:.85, scale:.82, bombs:2,
    desc:'가볍고 판정이 작아요. 방향을 바로 바꿔요. 미사일 1칸.', unlock:{cost:350}},
  {id:'m', name:'중형', short:'중', acc:1600, vmax:295, r:6, armor:4, slots:2, fire:.09, dmg:1, scale:1, bombs:2,
    desc:'무난한 기체. 미사일 2칸.', unlock:{cost:0}},
  {id:'l', name:'대형', short:'대', acc:1050, vmax:250, r:8, armor:6, slots:3, fire:.1, dmg:1.3, scale:1.24, bombs:3,
    desc:'무겁고 관성이 커서 미리 움직여야 해요. 장갑이 두껍고 미사일 3칸.', unlock:{cost:700}},
];

// 미사일: 장착 칸마다 하나. 격납고에서 레벨 1~5, 비행 중 M 부품으로 +2까지
const MISSILES = [
  {id:'homing', name:'유도 미사일', col:'#FF9A3C', cost:0, desc:'가까운 적을 쫓아가요.', lvTxt:lv => `${1 + Math.ceil(lv / 2)}발 · 피해 ${3 + lv}`},
  {id:'cluster', name:'산탄 로켓', col:'#FFC83C', cost:300, desc:'날아가다 작은 탄 여러 개로 흩어져요.', lvTxt:lv => `파편 ${5 + lv}개`},
  {id:'pierce', name:'관통 어뢰', col:'#4FB8FF', cost:450, desc:'빠르게 곧장 날아가 줄지은 적을 모두 꿰뚫어요.', lvTxt:lv => `피해 ${6 + lv * 2} · 관통`},
  {id:'napalm', name:'화염 탄두', col:'#FF5A3C', cost:600, desc:'적이 모인 곳에 불바다를 깔아요.', lvTxt:lv => `불 ${(2.2 + lv * .2).toFixed(1)}초`},
  {id:'emp', name:'번개 EMP', col:'#7BE0FF', cost:800, desc:'적 사이를 번개로 이어 치고, 맞은 자리 둘레의 탄을 지워요.', lvTxt:lv => `연쇄 ${2 + lv}번`},
  {id:'orbit', name:'궤도 드론', col:'#7CE08A', cost:1000, desc:'기체 둘레를 돌며 탄을 막고 함께 쏴요.', lvTxt:lv => `드론 ${Math.min(4, 1 + Math.floor(lv / 2))}대`},
];
const MIS_UP = [0, 120, 260, 450, 700]; // 레벨 2~5로 올리는 값 (index = 지금 레벨)

// 엔진·기체 강화 (영구)
const UPGRADES = [
  {id:'nozzle', name:'노즐 확장', ic:'🔥', desc:'추력 +8% (가속이 빨라져 관성이 줄어요)', max:5},
  {id:'pump', name:'터보펌프', ic:'⚙️', desc:'부스트 연료 재충전 +15%', max:5},
  {id:'tank', name:'연료 탱크', ic:'🛢️', desc:'부스트 용량 +15% (고체는 2·4레벨에 단 +1)', max:5},
  {id:'cool', name:'냉각 재킷', ic:'❄️', desc:'부스트 열 -12%', max:5},
  {id:'armor', name:'장갑판', ic:'🛡️', desc:'1·3·5레벨마다 장갑 +1', max:5},
  {id:'gun', name:'주포 개량', ic:'🎯', desc:'주포 피해 +10%', max:5},
  {id:'burn', name:'과연소 코일', ic:'⚡', desc:'과연소 게이지가 12% 빨리 차요', max:5},
  {id:'magnet', name:'부품 자석', ic:'🧲', desc:'부품을 끌어오는 거리 +25%', max:5},
];
const UP_COST = [80, 170, 300, 480, 720];

// 적
const ENEMIES = {
  drone:  {name:'정찰 드론', hp:3, r:13, score:100, parts:1},
  swoop:  {name:'곡예기', hp:4, r:14, score:140, parts:1},
  fighter:{name:'요격기', hp:10, r:17, score:300, parts:2},
  turret: {name:'포대', hp:14, r:18, score:320, parts:2, ground:true},
  bomber: {name:'폭격기', hp:46, r:32, score:1200, parts:6},
  mine:   {name:'부유 기뢰', hp:7, r:14, score:200, parts:1},
  laser:  {name:'광선 포함', hp:24, r:19, score:600, parts:3},
  carrier:{name:'모함', hp:80, r:36, score:2000, parts:8},
  shield: {name:'방패기', hp:18, r:17, score:500, parts:3},
  splitter:{name:'분열기', hp:14, r:16, score:420, parts:2},
};

// 스테이지 (길이 초, 등장 적, 새 적, 중간 보스, 보스)
const STAGES = [
  {name:'구름 속 상승', sub:'1구역', alt:[0, 12], dur:120, scroll:70, pool:['drone', 'swoop', 'fighter', 'turret'], mid:'bomber', boss:0, dens:.8,
    story:'바닷가 발사대에서 점화! 비구름을 뚫고 올라가요.'},
  {name:'성층권', sub:'2구역', alt:[12, 50], dur:135, scroll:80, pool:['drone', 'swoop', 'fighter', 'bomber', 'mine'], mid:'carrier', boss:1, dens:.95,
    story:'구름이 발아래로. 제트 기류 위에 비행정 함대가 버티고 있어요.'},
  {name:'카르만 라인', sub:'3구역', alt:[50, 100], dur:145, scroll:85, pool:['swoop', 'fighter', 'turret', 'mine', 'laser'], mid:'bomber', boss:2, dens:1.05,
    story:'하늘과 우주의 경계, 고도 100km. 지구의 푸른 테두리와 오로라가 보여요.'},
  {name:'인공위성 궤도', sub:'4구역', alt:[100, 420], dur:150, scroll:90, pool:['drone', 'fighter', 'mine', 'laser', 'shield'], mid:'carrier', boss:3, dens:1.15,
    story:'지구를 도는 위성과 우주 쓰레기 사이로. 궤도 요새가 길을 막아요.'},
  {name:'달 궤도', sub:'5구역', alt:[420, 384400], dur:155, scroll:90, pool:['fighter', 'turret', 'laser', 'shield', 'splitter'], mid:'bomber', boss:4, dens:1.25,
    story:'38만 km를 날아 달 곁으로. 달 뒤편에서 거미 전차가 깨어났어요.'},
  {name:'붉은 별 둘레', sub:'6구역', alt:null, dur:160, scroll:95, pool:['swoop', 'fighter', 'mine', 'laser', 'shield', 'splitter'], mid:'carrier', boss:5, dens:1.35,
    story:'4.2광년 너머 이웃 별. 별빛을 가린 방패 핵을 부숴요.'},
];
const BOSSES = [
  {name:'구름 고래 요새', hp:620, r:70},
  {name:'폭풍 비행정', hp:900, r:74},
  {name:'오로라 날개', hp:1150, r:80},
  {name:'궤도 고리 요새', hp:1450, r:84},
  {name:'월면 거미 전차', hp:1750, r:82},
  {name:'붉은 별 방패 핵', hp:2300, r:88},
];

// 업적
const ACH = [
  {id:'first', name:'첫 점화', desc:'첫 비행을 떠나요'},
  {id:'s0', name:'구름을 뚫고', desc:'1구역 구름 속 상승을 지나요'},
  {id:'s1', name:'제트 기류 위', desc:'2구역 성층권을 지나요'},
  {id:'s2', name:'우주의 경계', desc:'3구역 카르만 라인을 지나요'},
  {id:'s3', name:'궤도 진입', desc:'4구역 인공위성 궤도를 지나요'},
  {id:'s4', name:'달의 곁', desc:'5구역 달 궤도를 지나요'},
  {id:'s5', name:'이웃 별에 닿다', desc:'6구역 붉은 별 둘레를 지나요'},
  {id:'noHit', name:'흠집 하나 없이', desc:'한 번도 안 맞고 구역을 지나요'},
  {id:'bossNoHit', name:'완벽한 회피', desc:'보스와 싸우는 동안 한 번도 안 맞아요'},
  {id:'graze100', name:'아슬아슬', desc:'한 판에 탄 100개를 스쳐요'},
  {id:'graze2k', name:'스치기 장인', desc:'모두 합쳐 탄 2,000개를 스쳐요'},
  {id:'kill500', name:'편대 격추', desc:'적 500대를 떨어뜨려요'},
  {id:'kill3k', name:'하늘의 주인', desc:'적 3,000대를 떨어뜨려요'},
  {id:'combo50', name:'연쇄 50', desc:'연쇄 50을 이어요'},
  {id:'combo150', name:'끊이지 않는 불꽃', desc:'연쇄 150을 이어요'},
  {id:'fuels', name:'연료 감별사', desc:'연료 네 가지로 모두 비행해요'},
  {id:'sizes', name:'소·중·대', desc:'크기 세 가지로 모두 비행해요'},
  {id:'misAll', name:'무기고', desc:'미사일 여섯 종을 모두 가져요'},
  {id:'misMax', name:'최종 탄두', desc:'미사일 하나를 5레벨로 올려요'},
  {id:'upAll', name:'정비 반장', desc:'엔진·기체 강화를 모두 1레벨 이상 올려요'},
  {id:'up5', name:'완전 정비', desc:'강화 하나를 5레벨로 올려요'},
  {id:'over10', name:'과연소', desc:'과연소를 10번 써요'},
  {id:'bomb20', name:'폭탄 한 방', desc:'폭탄 한 번으로 적 8대를 떨어뜨려요'},
  {id:'ram30', name:'점화 돌진', desc:'하이브리드 돌진으로 적 30대를 들이받아요'},
  {id:'sep20', name:'단 분리', desc:'고체 연료 부스터 폭발로 적 20대를 떨어뜨려요'},
  {id:'boost300', name:'애프터버너', desc:'부스트를 모두 합쳐 300초 켜요'},
  {id:'heat', name:'과열 주의', desc:'과열을 한 번 겪어요'},
  {id:'power5', name:'최대 화력', desc:'주포를 5단계까지 올려요'},
  {id:'parts5k', name:'부품 수집가', desc:'부품을 모두 합쳐 5,000개 모아요'},
  {id:'endless3', name:'무한 궤도 3분', desc:'무한 궤도에서 3분 버텨요'},
  {id:'endlessBoss', name:'끝없는 보스', desc:'무한 궤도에서 보스 2대를 쓰러뜨려요'},
  {id:'score100k', name:'10만 점', desc:'한 판에 100,000점을 넘겨요'},
  {id:'score400k', name:'40만 점', desc:'한 판에 400,000점을 넘겨요'},
  {id:'emp', name:'전류 폭주', desc:'EMP 한 번으로 탄 20개를 지워요'},
  {id:'drone', name:'방패 드론', desc:'궤도 드론으로 탄 50개를 막아요'},
  {id:'small', name:'작은 거인', desc:'소형 기체로 보스를 쓰러뜨려요'},
];
