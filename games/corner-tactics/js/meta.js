// 모서리 전술기 바깥 화면: 저장, 세계 지도, 원정대(편성·장비·3D 미리보기), 보상, 업적, 랭킹
import { E, THREE, makeUnit, play, updateGlints, gearObject } from './engine.js';
import { HEROES, MAPS, ACTS, SKILLS, CRESTS, DUOS, ENEMIES, rangeText } from './data.js';
import { ENEMY_CH, foeAt } from './battle.js';
import * as G from './gear.js';
import { sfx } from './audio.js';
import { buildWorld, hideWorld, selectNode, updateWorld, nodeScreen, W } from './world.js';

const $ = id => document.getElementById(id);
const fmt = n => Math.round(n || 0).toLocaleString('ko-KR');
const SAVE_K = 'corner.save.v1';
const START_HEROES = ['harin', 'isol', 'seoha', 'garam'];

/* ---------- 저장 ---------- */
export const save = load();
function load(){
  let raw = {}; try{ raw = JSON.parse(localStorage.getItem(SAVE_K) || '{}'); }catch(e){}
  const s = Object.assign({ party: START_HEROES.slice(), stars: {} }, raw);
  s.v = 2; s.best = s.best || {}; s.heroes = s.heroes || {}; s.bag = s.bag || []; s.ash = s.ash || 0;
  s.unlocked = s.unlocked || START_HEROES.slice(); s.ach = s.ach || {};
  s.stats = Object.assign({ wins: 0, battles: 0, booms: 0, maxChain: 0, shock: 0, freeze: 0, push: 0, back: 0, swap: 0, flawless: 0, items: 0, fast: 0, leaders: {}, tier: 0, maxUp: 0, duo: 0 }, s.stats || {});
  for(const h of HEROES){
    if(s.heroes[h.id]) continue;
    s.heroes[h.id] = { lv: 1, xp: 0, eq: {} };
    G.STARTER[h.id].forEach((b, i) => { if(!b) return; const it = G.makeItem(b, 0, 1); s.bag.push(it); s.heroes[h.id].eq[G.SLOTS[i].id] = it.uid; });
  }
  s.stone = s.stone || 0;
  for(const h of HEROES){ const p = s.heroes[h.id]; p.star = p.star || 1; p.br = p.br || {}; if(p.sk){ delete p.sk; } for(const sid in p.br){ const out = []; for(const bid of p.br[sid]){ if(!SKILLS[sid] || !G.branchOpts(SKILLS[sid], out.length).some(o => o.id === bid)) break; out.push(bid); } p.br[sid] = out; } if(p.lv > G.lvCap(p.star)){ p.star = Math.min(G.STAR_MAX, Math.ceil(p.lv / 5)); } }
  s.foes = s.foes || {}; MAPS.forEach(m => { if(!(s.stars[m.id] || [])[0]) return; (m.rows || []).join('').split('').forEach(ch => { const e = foeAt(m, ch); if(e && !s.foes[e]) s.foes[e] = { k: 0 }; }); });
  s.party = s.party.filter(id => s.unlocked.includes(id)).slice(0, 4); if(!s.party.length) s.party = START_HEROES.slice();
  return s;
}
export const persist = () => { try{ localStorage.setItem(SAVE_K, JSON.stringify(save)); }catch(e){} };
persist();
export const actStars = act => MAPS.filter(m => m.act === act).reduce((a, m) => a + (save.stars[m.id] || []).filter(Boolean).length, 0);
export const actMax = act => MAPS.filter(m => m.act === act).length * 3;
export const totalStars = () => Object.values(save.stars).reduce((a, s) => a + s.filter(Boolean).length, 0);
export const mapOpen = i => i === 0 || !!(save.stars[MAPS[i - 1].id] || [])[0];
export const heroLv = id => save.heroes[id].lv;
export function gearVisual(hid){ return G.gearOf(save, hid).map(it => it && { slot: it.slot, mesh: G.itemBase(it).mesh, gem: G.itemBase(it).gem, tier: it.tier, up: it.up, set: it.set, ex: it.ex }); }
export const battleMods = () => G.battleMods(save);

/* ---------- 업적 ---------- */
const S_ = () => save.stats;
export const ACH = [
  { id: 'win1', n: '첫 승리', d: '전투에서 처음 이기기', ok: () => S_().wins >= 1 },
  { id: 'clear3', n: '창고 정리', d: '기름 창고 이기기', ok: () => !!(save.stars['a1-3'] || [])[0] },
  { id: 'clear6', n: '얼음 길', d: '얼어붙은 수로 이기기', ok: () => !!(save.stars['a1-6'] || [])[0] },
  { id: 'act1', n: '잿빛 국경 돌파', d: '수문장을 쓰러뜨리고 1막 끝내기', ok: () => !!(save.stars['a1-9'] || [])[0] },
  { id: 'star10', n: '별 열 개', d: '별 10개 모으기', ok: () => totalStars() >= 10 },
  { id: 'star20', n: '별 스무 개', d: '별 20개 모으기', ok: () => totalStars() >= 20 },
  { id: 'star27', n: '완벽한 국경', d: '1막 별 27개 모두 모으기', ok: () => actStars(1) >= 27 },
  { id: 'act2', n: '모래 군주 격파', d: '2막 보스 모래 군주 쓰러뜨리기', ok: () => !!(save.stars['a2-7'] || [])[0] },
  { id: 'act2star', n: '사막의 별', d: '2막 별 21개 모두 모으기', ok: () => actStars(2) >= 21 },
  { id: 'sigdodge', n: '붉은 칸 읽기', d: '보스 필살기를 아무도 맞지 않게 피하기', ok: () => (S_().dodge || 0) >= 1 },
  { id: 'phase2', n: '분노를 꺾다', d: '2단계가 된 보스 다섯 모두 쓰러뜨리기', ok: () => ['a1-9', 'a2-7', 'a3-7', 'a4-7', 'a5-7'].every(id => (save.stars[id] || []).some(Boolean)) },
  { id: 'storm', n: '폭풍을 타고', d: '모래 폭풍이 부는 전장 이기기', ok: () => S_().stormWin >= 1 },
  { id: 'duos2', n: '찰떡 호흡', d: '합동 효과 둘을 켜고 이기기', ok: () => S_().duos2 >= 1 },
  { id: 'eight', n: '여덟 영웅', d: '영웅 여덟 모두 합류', ok: () => save.unlocked.length >= 8 },
  { id: 'nine', n: '아홉 번째 칼', d: '번개 검사 하늘 합류', ok: () => save.unlocked.includes('haneul') },
  { id: 'act3', n: '여왕의 몰락', d: '3막 보스 가라앉은 여왕 쓰러뜨리기', ok: () => !!(save.stars['a3-7'] || [])[0] },
  { id: 'act3star', n: '왕도의 별', d: '3막 별 21개 모두 모으기', ok: () => actStars(3) >= 21 },
  { id: 'ten', n: '열 번째 별', d: '중력 대검사 세란 합류', ok: () => save.unlocked.includes('seran') },
  { id: 'act4', n: '성좌의 끝', d: '4막 보스 첨탑의 성좌왕 쓰러뜨리기', ok: () => !!(save.stars['a4-7'] || [])[0] },
  { id: 'act4star', n: '첨탑의 별', d: '4막 별 21개 모두 모으기', ok: () => actStars(4) >= 21 },
  { id: 'starlit', n: '별빛 사냥꾼', d: '별빛 칸의 힘으로 30번 공격', ok: () => (S_().starHit || 0) >= 30 },
  { id: 'vortex', n: '한데 모아', d: '끌어오거나 빨아들인 적을 부딪혀 쓰러뜨리기', ok: () => (S_().gravKill || 0) >= 1 },
  { id: 'eleven', n: '설산의 화살', d: '서리 저격수 설아 합류', ok: () => save.unlocked.includes('seola') },
  { id: 'act5', n: '칼데라의 끝', d: '5막 보스 잿불 군주 쓰러뜨리기', ok: () => !!(save.stars['a5-7'] || [])[0] },
  { id: 'act5star', n: '화산의 별', d: '5막 별 21개 모두 모으기', ok: () => actStars(5) >= 21 },
  { id: 'twelve', n: '빙벽의 맹세', d: '빙벽 수호자 한결 합류', ok: () => save.unlocked.includes('hangyeol') },
  { id: 'act6', n: '왕관을 녹이다', d: '6막 보스 서리 왕관의 여왕 쓰러뜨리기', ok: () => !!(save.stars['a6-7'] || [])[0] },
  { id: 'act6star', n: '설원의 별', d: '6막 별 21개 모두 모으기', ok: () => actStars(6) >= 21 },
  { id: 'wallcrash', n: '얼음벽 장인', d: '얼음벽에 적을 10번 밀어 부딪히기', ok: () => (S_().wallHit || 0) >= 10 },
  { id: 'snowuse', n: '눈보라를 부리다', d: '눈보라로 적을 10번 맞히기', ok: () => (S_().snowHit || 0) >= 10 },
  { id: 'thirteen', n: '갱도의 등불', d: '수정 광부 다솜 합류', ok: () => save.unlocked.includes('dasom') },
  { id: 'act7', n: '심연을 잠재우다', d: '7막 보스 잠든 심연의 왕 쓰러뜨리기', ok: () => !!(save.stars['a7-7'] || [])[0] },
  { id: 'act7star', n: '심연의 별', d: '7막 별 21개 모두 모으기', ok: () => actStars(7) >= 21 },
  { id: 'crystaluse', n: '빛을 심는 손', d: '빛 수정을 10번 심기', ok: () => (S_().crystals || 0) >= 10 },
  { id: 'litstrike', n: '수정빛 일격', d: '수정빛 상태로 30번 공격하기', ok: () => (S_().litHit || 0) >= 30 },
  { id: 'fourteen', n: '바람개비 정원사', d: '바람 정원사 하랑 합류', ok: () => save.unlocked.includes('harang') },
  { id: 'act8', n: '하늘을 되찾다', d: '8막 보스 하늘 정원의 군주 쓰러뜨리기', ok: () => !!(save.stars['a8-7'] || [])[0] },
  { id: 'act8star', n: '구름 위의 별', d: '8막 별 21개 모두 모으기', ok: () => actStars(8) >= 21 },
  { id: 'skydrop', n: '구름 끝 너머로', d: '적을 30번 추락시키기', ok: () => (S_().fallHit || 0) >= 30 },
  { id: 'cloudtrap', n: '사라진 다리', d: '사라지는 구름으로 적 5번 떨어뜨리기', ok: () => (S_().cloudFall || 0) >= 5 },
  { id: 'fifteen', n: '새벽의 모래시계', d: '모래시계 검객 새벽 합류', ok: () => save.unlocked.includes('saebyeok') },
  { id: 'act9', n: '시간을 되찾다', d: '9막 보스 모래시계 왕 쓰러뜨리기', ok: () => !!(save.stars['a9-7'] || [])[0] },
  { id: 'act9star', n: '사막의 별', d: '9막 별 21개 모두 모으기', ok: () => actStars(9) >= 21 },
  { id: 'quicktime', n: '빨라진 발걸음', d: '빠른 시간 칸에서 40번 가속하기', ok: () => (S_().timeFast || 0) >= 40 },
  { id: 'flipper', n: '모래시계 장인', d: '모래시계를 20번 뒤집히게 하기', ok: () => (S_().timeFlip || 0) >= 20 },
  { id: 'sixteen', n: '마지막 등대지기', d: '등대 작살잡이 윤슬 합류', ok: () => save.unlocked.includes('yunseul') },
  { id: 'act10', n: '별바다의 닻을 올리다', d: '10막 보스 별바다 선장 쓰러뜨리기', ok: () => !!(save.stars['a10-7'] || [])[0] },
  { id: 'act10star', n: '항구의 별', d: '10막 별 21개 모두 모으기', ok: () => actStars(10) >= 21 },
  { id: 'beamer', n: '등대 불빛 아래', d: '등대 빛줄기로 적을 30번 맞히기', ok: () => (S_().beamHit || 0) >= 30 },
  { id: 'seventeen', n: '거울 속 무희', d: '거울 무희 유리 합류', ok: () => save.unlocked.includes('yuri') },
  { id: 'act11', n: '깨진 거울', d: '11막 보스 거울 숲의 여왕 쓰러뜨리기', ok: () => !!(save.stars['a11-7'] || [])[0] },
  { id: 'act11star', n: '거울 속의 별', d: '11막 별 21개 모두 모으기', ok: () => actStars(11) >= 21 },
  { id: 'reflector', n: '되받아치기', d: '거울 칸에서 원거리 공격을 20번 반사하기', ok: () => (S_().reflect || 0) >= 20 },
  { id: 'mirrorwalk', n: '거울 건너기', d: '거울로 30번 자리 옮기기', ok: () => (S_().mirrorMove || 0) >= 30 },
  { id: 'eighteen', n: '꺼지지 않는 깃발', d: '잿불 기수 화윤 합류', ok: () => save.unlocked.includes('hwayun') },
  { id: 'act12', n: '왕좌가 식다', d: '12막 보스 잿빛 왕 쓰러뜨리기', ok: () => !!(save.stars['a12-7'] || [])[0] },
  { id: 'act12star', n: '재 속의 별', d: '12막 별 21개 모두 모으기', ok: () => actStars(12) >= 21 },
  { id: 'shelter', n: '왕좌의 그늘', d: '불씨 비가 내릴 때 그늘에서 30번 버티기', ok: () => (S_().shelter || 0) >= 30 },
  { id: 'nineteen', n: '밤의 끝', d: '여명 기사 해든 합류', ok: () => save.unlocked.includes('haedeun') },
  { id: 'act13', n: '해가 뜨다', d: '13막 보스 황혼의 공작 쓰러뜨리기', ok: () => !!(save.stars['a13-7'] || [])[0] },
  { id: 'act13star', n: '새벽별', d: '13막 별 21개 모두 모으기', ok: () => actStars(13) >= 21 },
  { id: 'twentytwo', n: '별을 건지는 노', d: '꿈 뱃사공 온율 합류', ok: () => save.unlocked.includes('onyul') },
  { id: 'act16', n: '꿈에서 깨다', d: '16막 보스 꿈 삼키는 자 쓰러뜨리기', ok: () => !!(save.stars['a16-7'] || [])[0] },
  { id: 'act16star', n: '바다의 별자리', d: '16막 별 21개 모두 모으기', ok: () => actStars(16) >= 21 },
  { id: 'dreamwake', n: '별 깨우기', d: '잠든 별을 20번 깨우기', ok: () => (S_().dreamWake || 0) >= 20 },
  { id: 'twentythree', n: '바람을 읽는 연', d: '하늘 연지기 나래 합류', ok: () => save.unlocked.includes('narae') },
  { id: 'act17', n: '하늘이 맑아지다', d: '17막 보스 깨어난 하늘지기 쓰러뜨리기', ok: () => !!(save.stars['a17-7'] || [])[0] },
  { id: 'act17star', n: '분홍 하늘의 별', d: '17막 별 21개 모두 모으기', ok: () => actStars(17) >= 21 },
  { id: 'threadhit', n: '팽팽한 실', d: '하늘 실로 적을 30번 맞히기', ok: () => (S_().threadHit || 0) >= 30 },
  { id: 'threadline', n: '하늘 베틀', d: '하늘 실을 20번 잇기', ok: () => (S_().threadLine || 0) >= 20 },
  { id: 'twentyfour', n: '일곱 빛 붓', d: '무지개 화가 채이 합류', ok: () => save.unlocked.includes('chaei') },
  { id: 'act18', n: '색을 되찾다', d: '18막 보스 빛깔 군주 쓰러뜨리기', ok: () => !!(save.stars['a18-7'] || [])[0] },
  { id: 'act18star', n: '협곡의 무지개', d: '18막 별 21개 모두 모으기', ok: () => actStars(18) >= 21 },
  { id: 'colorhit', n: '색 맞추기', d: '같은 색 공격 40번', ok: () => (S_().colorHit || 0) >= 40 },
  { id: 'twentyfive', n: '거꾸로 가지 낫', d: '거꾸로 숲지기 다래 합류', ok: () => save.unlocked.includes('darae') },
  { id: 'act19', n: '숲을 바로 세우다', d: '19막 보스 뒤집힌 고목왕 쓰러뜨리기', ok: () => !!(save.stars['a19-7'] || [])[0] },
  { id: 'act19star', n: '거꾸로 과수원', d: '19막 별 21개 모두 모으기', ok: () => actStars(19) >= 21 },
  { id: 'fruithit', n: '열매 폭격', d: '떨어지는 열매로 적 40번 맞히기', ok: () => (S_().fruitHit || 0) >= 40 },
  { id: 'fruiteat', n: '단물 가득', d: '떨어진 열매로 아군 30번 회복', ok: () => (S_().fruitEat || 0) >= 30 },
  { id: 'twentysix', n: '별쇠 망치도끼', d: '별빛 대장장이 도담 합류', ok: () => save.unlocked.includes('dodam') },
  { id: 'act20', n: '화덕을 식히다', d: '20막 보스 별망치 대장장이 쓰러뜨리기', ok: () => !!(save.stars['a20-7'] || [])[0] },
  { id: 'act20star', n: '별빛 대장간 장인', d: '20막 별 21개 모두 모으기', ok: () => actStars(20) >= 21 },
  { id: 'forgehit', n: '불꽃 튀는 모루', d: '모루 폭발로 적 40번 맞히기', ok: () => (S_().forgeHit || 0) >= 40 },
  { id: 'twentyseven', n: '보름달 물뿌리개', d: '달빛 정원사 단비 합류', ok: () => save.unlocked.includes('danbi') },
  { id: 'act21', n: '밤의 정원을 열다', d: '21막 보스 달꽃 여왕 쓰러뜨리기', ok: () => !!(save.stars['a21-7'] || [])[0] },
  { id: 'act21star', n: '달빛 온실 정원사', d: '21막 별 21개 모두 모으기', ok: () => actStars(21) >= 21 },
  { id: 'twentyeight', n: '천 번 접은 바람', d: '종이 바람 접기꾼 하늬 합류', ok: () => save.unlocked.includes('hanui') },
  { id: 'act22', n: '바람을 접다', d: '22막 보스 종이 바람 장군 쓰러뜨리기', ok: () => !!(save.stars['a22-7'] || [])[0] },
  { id: 'act22star', n: '종이 바람 마을 접기 명인', d: '22막 별 21개 모두 모으기', ok: () => actStars(22) >= 21 },
  { id: 'papercut', n: '종이에 베이다', d: '종이학 착지 바람으로 적 40번 맞히기', ok: () => (S_().paperCut || 0) >= 40 },
  { id: 'twentynine', n: '정시 출발', d: '얼음 기차 차장 새길 합류', ok: () => save.unlocked.includes('saegil') },
  { id: 'act23', n: '종착역', d: '23막 보스 얼음 기관사 쓰러뜨리기', ok: () => !!(save.stars['a23-7'] || [])[0] },
  { id: 'act23star', n: '얼음 기차역 역장', d: '23막 별 21개 모두 모으기', ok: () => actStars(23) >= 21 },
  { id: 'thirty', n: '구름 위의 노래', d: '구름 고래지기 고운 합류', ok: () => save.unlocked.includes('goun') },
  { id: 'act24', n: '고래와 친구', d: '24막 보스 구름 폭군 쓰러뜨리기', ok: () => !!(save.stars['a24-7'] || [])[0] },
  { id: 'act24star', n: '구름 고래 등 지기', d: '24막 별 21개 모두 모으기', ok: () => actStars(24) >= 21 },
  { id: 'spouthit', n: '물보라 대작전', d: '물기둥으로 적 40번 맞히거나 밀어내기', ok: () => ((S_().spoutHit || 0) + (S_().spoutPush || 0)) >= 40 },
  { id: 'spoutride', n: '물기둥 타기', d: '아군이 물기둥으로 30번 회복', ok: () => (S_().spoutRide || 0) >= 30 },
  { id: 'thirtyone', n: '멈춘 시간의 손님', d: '멈춘 시계지기 시우 합류', ok: () => save.unlocked.includes('siu') },
  { id: 'act25', n: '시계가 다시 가요', d: '25막 보스 멈춘 시간의 왕 쓰러뜨리기', ok: () => !!(save.stars['a25-7'] || [])[0] },
  { id: 'act25star', n: '시간이 멈춘 성 지기', d: '25막 별 21개 모두 모으기', ok: () => actStars(25) >= 21 },
  { id: 'rewindhit', n: '시간 역류', d: '되감기로 적 40번 맞히기', ok: () => (S_().rewindHit || 0) >= 40 },
  { id: 'clockhold', n: '멈춘 시계 지키기', d: '종이 울릴 때 석상 위 아군이 20번 버티기', ok: () => (S_().clockHold || 0) >= 20 },
  { id: 'thirtytwo', n: '별을 심는 사람', d: '별 들판 농부 보미 합류', ok: () => save.unlocked.includes('bomi') },
  { id: 'act26', n: '풍년의 밤', d: '26막 보스 거두는 왕 쓰러뜨리기', ok: () => !!(save.stars['a26-7'] || [])[0] },
  { id: 'act26star', n: '별 들판 지기', d: '26막 별 21개 모두 모으기', ok: () => actStars(26) >= 21 },
  { id: 'harvesthit', n: '별 수확꾼', d: '별 수확으로 적 40번 맞히기', ok: () => (S_().harvestHit || 0) >= 40 },
  { id: 'vineheal', n: '덩굴 쉼터', d: '아군이 별 덩굴 위에서 40번 회복', ok: () => (S_().vineHeal || 0) >= 40 },
  { id: 'thirtythree', n: '동굴의 노래꾼', d: '동굴 음유시인 소리 합류', ok: () => save.unlocked.includes('sori') },
  { id: 'act27', n: '마지막 소절', d: '27막 보스 동굴의 지휘자 쓰러뜨리기', ok: () => !!(save.stars['a27-7'] || [])[0] },
  { id: 'act27star', n: '메아리 수집가', d: '27막 별 21개 모두 모으기', ok: () => actStars(27) >= 21 },
  { id: 'echohit', n: '되울림', d: '메아리로 적 40번 맞히기', ok: () => (S_().echoHit || 0) >= 40 },
  { id: 'songhit', n: '동굴 합창단', d: '동굴의 노래로 적 30번 묶기', ok: () => (S_().songHit || 0) >= 30 },
  { id: 'thirtyfour', n: '등불을 든 곡예사', d: '등불 축제 곡예사 초롱 합류', ok: () => save.unlocked.includes('chorong') },
  { id: 'act28', n: '축제의 끝', d: '28막 보스 가면 축제의 왕 쓰러뜨리기', ok: () => !!(save.stars['a28-7'] || [])[0] },
  { id: 'act28star', n: '등불 거리 지기', d: '28막 별 21개 모두 모으기', ok: () => actStars(28) >= 21 },
  { id: 'fireworkhit', n: '밤하늘 불꽃', d: '풍등 불꽃으로 적 40번 맞히기', ok: () => (S_().fireworkHit || 0) >= 40 },
  { id: 'lanternget', n: '등불 나르미', d: '아군이 등불을 30번 들기', ok: () => (S_().lanternGet || 0) >= 30 },
  { id: 'thirtyfive', n: '아른거리는 술사', d: '신기루 술사 다온 합류', ok: () => save.unlocked.includes('daon') },
  { id: 'act29', n: '신기루 너머', d: '29막 보스 신기루의 군주 쓰러뜨리기', ok: () => !!(save.stars['a29-7'] || [])[0] },
  { id: 'act29star', n: '유리 사막 지기', d: '29막 별 21개 모두 모으기', ok: () => actStars(29) >= 21 },
  { id: 'glarehit', n: '한낮의 햇빛', d: '눈부심으로 적 40번 맞히기', ok: () => (S_().glareHit || 0) >= 40 },
  { id: 'miragedodge', n: '잡히지 않는 그림자', d: '아군이 신기루로 공격을 20번 흘려보내기', ok: () => (S_().mirageDodge || 0) >= 20 },
  { id: 'thirtysix', n: '오로라를 오르는 이', d: '극광 등반가 한빛 합류', ok: () => save.unlocked.includes('hanbit') },
  { id: 'act30', n: '빙하 꼭대기', d: '30막 보스 극광의 거신 쓰러뜨리기', ok: () => !!(save.stars['a30-7'] || [])[0] },
  { id: 'act30star', n: '오로라 지기', d: '30막 별 21개 모두 모으기', ok: () => actStars(30) >= 21 },
  { id: 'plunge', n: '풍덩!', d: '얇은 얼음을 깨 적 40번 빠뜨리기', ok: () => (S_().plunge || 0) >= 40 },
  { id: 'aurorahit', n: '극광의 심판', d: '오로라로 적 20번 빠뜨리기', ok: () => (S_().auroraHit || 0) >= 20 },
  { id: 'thirtyseven', n: '별을 세는 사람', d: '유성 천문가 미리내 합류', ok: () => save.unlocked.includes('mirinae') },
  { id: 'act31', n: '혜성 너머', d: '31막 보스 혜성의 왕 쓰러뜨리기', ok: () => !!(save.stars['a31-7'] || [])[0] },
  { id: 'act31star', n: '천문대 지기', d: '31막 별 21개 모두 모으기', ok: () => actStars(31) >= 21 },
  { id: 'meteorhit', n: '유성우', d: '유성으로 적 40번 맞히기', ok: () => (S_().meteorHit || 0) >= 40 },
  { id: 'thirtyeight', n: '등불을 켜는 사람', d: '꿈 등불지기 도란 합류', ok: () => save.unlocked.includes('doran') },
  { id: 'act32', n: '꿈에서 깨어나', d: '32막 보스 꿈의 등대지기 쓰러뜨리기', ok: () => !!(save.stars['a32-7'] || [])[0] },
  { id: 'act32star', n: '등대 섬 지기', d: '32막 별 21개 모두 모으기', ok: () => actStars(32) >= 21 },
  { id: 'dreamhit', n: '깊은 잠', d: '꿈 물결로 적 40번 맞히기', ok: () => (S_().dreamHit || 0) >= 40 },
  { id: 'thirtynine', n: '호수의 검객', d: '호수 검객 하람 합류', ok: () => save.unlocked.includes('haram') },
  { id: 'act33', n: '바로 선 성', d: '33막 보스 물그림자 성주 쓰러뜨리기', ok: () => !!(save.stars['a33-7'] || [])[0] },
  { id: 'act33star', n: '호수 성의 주인', d: '33막 별 21개 모두 모으기', ok: () => actStars(33) >= 21 },
  { id: 'lakehit', n: '물속의 칼날', d: '물그림자로 적 40번 맞히기', ok: () => (S_().lakeHit || 0) >= 40 },
  { id: 'lakeguard', n: '물그림자 방패', d: '물그림자로 아군 30번 지키기', ok: () => (S_().lakeGuard || 0) >= 30 },
  { id: 'forty', n: '반딧불을 모으는 사람', d: '반딧불 사냥꾼 반디 합류', ok: () => save.unlocked.includes('bandi') },
  { id: 'act34', n: '늪을 밝히다', d: '34막 보스 도깨비불 늪지기 쓰러뜨리기', ok: () => !!(save.stars['a34-7'] || [])[0] },
  { id: 'act34star', n: '반딧불 늪의 주인', d: '34막 별 21개 모두 모으기', ok: () => actStars(34) >= 21 },
  { id: 'flyhit', n: '반딧불 침', d: '반딧불로 적 40번 쏘기', ok: () => (S_().flyHit || 0) >= 40 },
  { id: 'flyrest', n: '반딧불 아래 쉼', d: '반딧불 떼 위에서 30번 쉬기', ok: () => (S_().flyRest || 0) >= 30 },
  { id: 'fortyone', n: '정오를 지키는 사람', d: '해시계 기사 하루 합류', ok: () => save.unlocked.includes('haru') },
  { id: 'act35', n: '시계를 다시 맞추다', d: '35막 보스 정오의 군주 쓰러뜨리기', ok: () => !!(save.stars['a35-7'] || [])[0] },
  { id: 'act35star', n: '구름 정원의 주인', d: '35막 별 21개 모두 모으기', ok: () => actStars(35) >= 21 },
  { id: 'dialhit', n: '그림자 바늘', d: '해시계 그림자로 적 40번 맞히기', ok: () => (S_().dialHit || 0) >= 40 },
  { id: 'fortytwo', n: '해구의 등불', d: '산호 등불지기 물빛 합류', ok: () => save.unlocked.includes('mulbit') },
  { id: 'act36', n: '해구에 빛을', d: '36막 보스 해구의 등대왕 쓰러뜨리기', ok: () => !!(save.stars['a36-7'] || [])[0] },
  { id: 'act36star', n: '산호 해구의 주인', d: '36막 별 21개 모두 모으기', ok: () => actStars(36) >= 21 },
  { id: 'coralhit', n: '산호 불빛', d: '산호 등불로 적 40번 맞히기', ok: () => (S_().coralHit || 0) >= 40 },
  { id: 'fortythree', n: '밤기차 차장', d: '은하 기차 차장 은하 합류', ok: () => save.unlocked.includes('eunha') },
  { id: 'act37', n: '밤기차를 멈추다', d: '37막 보스 은하 기관장 쓰러뜨리기', ok: () => !!(save.stars['a37-7'] || [])[0] },
  { id: 'act37star', n: '별빛 사막의 주인', d: '37막 별 21개 모두 모으기', ok: () => actStars(37) >= 21 },
  { id: 'belthit', n: '화물 배달', d: '화물칸으로 적 40번 실어 나르기', ok: () => (S_().beltHit || 0) >= 40 },
  { id: 'fortyfour', n: '폭포를 거스르는 검', d: '폭포 검사 여울 합류', ok: () => save.unlocked.includes('yeoul') },
  { id: 'act38', n: '물길을 되돌리다', d: '38막 보스 역류의 폭포왕 쓰러뜨리기', ok: () => !!(save.stars['a38-7'] || [])[0] },
  { id: 'act38star', n: '거꾸로 폭포의 주인', d: '38막 별 21개 모두 모으기', ok: () => actStars(38) >= 21 },
  { id: 'sprayhit', n: '물보라 밀치기', d: '물보라로 적 40번 밀어내기', ok: () => (S_().sprayHit || 0) >= 40 },
  { id: 'sprayheal', n: '폭포 아래 쉼', d: '폭포 위에서 30번 회복하기', ok: () => (S_().sprayHeal || 0) >= 30 },
  { id: 'fortyfive', n: '거인의 정원사', d: '정원사 솔뫼 합류', ok: () => save.unlocked.includes('solmoe') },
  { id: 'act39', n: '거인의 꿈을 지나', d: '39막 보스 거인의 꿈지기 쓰러뜨리기', ok: () => !!(save.stars['a39-7'] || [])[0] },
  { id: 'act39star', n: '잠든 거인의 친구', d: '39막 별 21개 모두 모으기', ok: () => actStars(39) >= 21 },
  { id: 'knolltoss', n: '돌기 튕기기', d: '거인의 숨으로 적 40번 튕겨 내기', ok: () => (S_().knollToss || 0) >= 40 },
  { id: 'knollrise', n: '거인 어깨 위', d: '솟는 돌기 위에서 30번 수호 받기', ok: () => (S_().knollRise || 0) >= 30 },
  { id: 'fortysix', n: '다시 울리는 지휘봉', d: '오르골 지휘자 가온 합류', ok: () => save.unlocked.includes('gaon') },
  { id: 'act40', n: '멈춘 음악을 깨우다', d: '40막 보스 태엽 오르골 왕 쓰러뜨리기', ok: () => !!(save.stars['a40-7'] || [])[0] },
  { id: 'act40star', n: '오르골 마을의 악장', d: '40막 별 21개 모두 모으기', ok: () => actStars(40) >= 21 },
  { id: 'orgelhit', n: '태엽 소나타', d: '오르골 연주로 적 40번 맞히기', ok: () => (S_().orgelHit || 0) >= 40 },
  { id: 'windup', n: '부지런한 태엽', d: '오르골 태엽 30번 감기', ok: () => (S_().windUp || 0) >= 30 },
  { id: 'fortyseven', n: '별빛 곡예단', d: '곡예사 나린 합류', ok: () => save.unlocked.includes('narin') },
  { id: 'act41', n: '별빛을 풀어 주다', d: '41막 보스 별빛 서커스 단장 쓰러뜨리기', ok: () => !!(save.stars['a41-7'] || [])[0] },
  { id: 'act41star', n: '큰 천막의 주인공', d: '41막 별 21개 모두 모으기', ok: () => actStars(41) >= 21 },
  { id: 'leaphit', n: '공중제비 착지', d: '트램펄린 착지로 적 40번 맞히기', ok: () => (S_().leapHit || 0) >= 40 },
  { id: 'leapride', n: '하늘을 나는 동료', d: '트램펄린으로 30번 날아오르기', ok: () => (S_().leapRide || 0) >= 30 },
  { id: 'fortyeight', n: '우산 숲의 비지기', d: '비지기 보슬 합류', ok: () => save.unlocked.includes('boseul') },
  { id: 'act42', n: '비 그친 숲', d: '42막 보스 먹구름 우산왕 쓰러뜨리기', ok: () => !!(save.stars['a42-7'] || [])[0] },
  { id: 'act42star', n: '무지개 뜬 우산 숲', d: '42막 별 21개 모두 모으기', ok: () => actStars(42) >= 21 },
  { id: 'rainhit', n: '적에게만 소나기', d: '소나기로 적 40번 맞히기', ok: () => (S_().rainHit || 0) >= 40 },
  { id: 'rainshelter', n: '같이 쓰는 우산', d: '우산 밑에서 소나기 30번 피하기', ok: () => (S_().rainShelter || 0) >= 30 },
  { id: 'fortynine', n: '놀이터 친구', d: '놀이터 지기 한들 합류', ok: () => save.unlocked.includes('handeul') },
  { id: 'act43', n: '해가 지는 놀이터', d: '43막 보스 노을 놀이터 관리인 쓰러뜨리기', ok: () => !!(save.stars['a43-7'] || [])[0] },
  { id: 'act43star', n: '놀이터 대장', d: '43막 별 21개 모두 모으기', ok: () => actStars(43) >= 21 },
  { id: 'sawhit', n: '시소 쿵쿵', d: '시소로 적 30번 튕겨 내기', ok: () => (S_().sawHit || 0) >= 30 },
  { id: 'sawride', n: '무거운 쪽', d: '시소 아군 끝에서 20번 쿵 하기', ok: () => (S_().sawRide || 0) >= 20 },
  { id: 'fifty', n: '열기구 조종사', d: '열기구 조종사 나풀 합류', ok: () => save.unlocked.includes('napul') },
  { id: 'act44', n: '열린 하늘길', d: '44막 보스 꽃잎 하늘 선장 쓰러뜨리기', ok: () => !!(save.stars['a44-7'] || [])[0] },
  { id: 'act44star', n: '꽃잎 하늘의 주인', d: '44막 별 21개 모두 모으기', ok: () => actStars(44) >= 21 },
  { id: 'baghit', n: '정확한 투하', d: '모래주머니로 적 40번 맞히기', ok: () => (S_().bagHit || 0) >= 40 },
  { id: 'baggift', n: '하늘 보급', d: '열기구 보급 상자 30번 받기', ok: () => (S_().bagGift || 0) >= 30 },
  { id: 'fiftyone', n: '보물 사냥꾼', d: '보물 사냥꾼 보람 합류', ok: () => save.unlocked.includes('boram') },
  { id: 'fiftytwo', n: '과자 공장 제과장', d: '제과장 달콤 합류', ok: () => save.unlocked.includes('dalkom') },
  { id: 'act46', n: '설탕은 모두의 것', d: '46막 보스 설탕 남작 쓰러뜨리기', ok: () => !!(save.stars['a46-7'] || [])[0] },
  { id: 'act46star', n: '별사탕 공장장', d: '46막 별 21개 모두 모으기', ok: () => actStars(46) >= 21 },
  { id: 'rushhit', n: '달콤한 폭발', d: '슈거 러시로 적 40번 맞히기', ok: () => (S_().rushHit || 0) >= 40 },
  { id: 'sugarget', n: '별사탕 수집가', d: '별사탕 60개 모으기', ok: () => (S_().sugarGet || 0) >= 60 },
  { id: 'fiftythree', n: '꿀벌 왕국 양봉가', d: '양봉가 여름 합류', ok: () => save.unlocked.includes('yeoreum') },
  { id: 'act47', n: '벌집 성 되찾기', d: '47막 보스 말벌 여왕 쓰러뜨리기', ok: () => !!(save.stars['a47-7'] || [])[0] },
  { id: 'act47star', n: '꿀벌 왕국의 은인', d: '47막 별 21개 모두 모으기', ok: () => actStars(47) >= 21 },
  { id: 'beehit', n: '윙윙 대작전', d: '벌 떼로 적 40번 쏘기', ok: () => (S_().beeHit || 0) >= 40 },
  { id: 'deliver', n: '꽃가루 배달부', d: '꽃가루 30번 배달하기', ok: () => (S_().deliver || 0) >= 30 },
  { id: 'fiftyfour', n: '다락 병정 대장', d: '병정 대장 다올 합류', ok: () => save.unlocked.includes('daol') },
  { id: 'act48', n: '행진 끝', d: '48막 보스 양철 원수 쓰러뜨리기', ok: () => !!(save.stars['a48-7'] || [])[0] },
  { id: 'act48star', n: '다락의 주인', d: '48막 별 21개 모두 모으기', ok: () => actStars(48) >= 21 },
  { id: 'domhit', n: '와르르', d: '도미노로 적 40번 깔기', ok: () => (S_().domHit || 0) >= 40 },
  { id: 'topple', n: '첫 번째 도미노', d: '도미노 줄 20번 밀어 넘기기', ok: () => (S_().topple || 0) >= 20 },
  { id: 'fiftyfive', n: '온천 지기', d: '온천 골짜기 지기 포근 합류', ok: () => save.unlocked.includes('pogeun') },
  { id: 'act49', n: '눈사태 끝', d: '49막 보스 설산 대장 쓰러뜨리기', ok: () => !!(save.stars['a49-7'] || [])[0] },
  { id: 'act49star', n: '골짜기의 주인', d: '49막 별 21개 모두 모으기', ok: () => actStars(49) >= 21 },
  { id: 'soak', n: '뜨끈하다', d: '온천에서 60번 몸 녹이기', ok: () => (S_().soak || 0) >= 60 },
  { id: 'springhit', n: '온천 기운', d: '온천 위에서 30번 공격하기', ok: () => (S_().springHit || 0) >= 30 },
  { id: 'fiftysix', n: '모래성 기사', d: '모래성 기사 해솔 합류', ok: () => save.unlocked.includes('haesol') },
  { id: 'act50', n: '집게 끝', d: '50막 보스 왕게 대장 쓰러뜨리기', ok: () => !!(save.stars['a50-7'] || [])[0] },
  { id: 'act50star', n: '바닷가의 주인', d: '50막 별 21개 모두 모으기', ok: () => actStars(50) >= 21 },
  { id: 'shellhit', n: '조개 포격', d: '조개 포탄 40번 맞히기', ok: () => (S_().shellHit || 0) >= 40 },
  { id: 'claim', n: '깃발 수집가', d: '모래성 20번 차지하기', ok: () => (S_().claim || 0) >= 20 },
  { id: 'fiftyseven', n: '달토끼', d: '달토끼 떡방아지기 달래 합류', ok: () => save.unlocked.includes('dallae') },
  { id: 'act51', n: '떡 지키기', d: '51막 보스 떡 뺏는 호랑이 대장 쓰러뜨리기', ok: () => !!(save.stars['a51-7'] || [])[0] },
  { id: 'act51star', n: '언덕의 주인', d: '51막 별 21개 모두 모으기', ok: () => actStars(51) >= 21 },
  { id: 'feast', n: '떡잔치 단골', d: '떡방아 잔치 20번 열기', ok: () => (S_().feast || 0) >= 20 },
  { id: 'sticky', n: '찰떡궁합', d: '적 30번 찰떡에 붙이기', ok: () => (S_().sticky || 0) >= 30 },
  { id: 'fiftyeight', n: '구름 목동', d: '구름 목장 목동 몽실 합류', ok: () => save.unlocked.includes('mongsil') },
  { id: 'act52', n: '양 떼 지킴이', d: '52막 보스 회색 늑대 두목 쓰러뜨리기', ok: () => !!(save.stars['a52-7'] || [])[0] },
  { id: 'act52star', n: '목장의 주인', d: '52막 별 21개 모두 모으기', ok: () => actStars(52) >= 21 },
  { id: 'pen', n: '양 몰이꾼', d: '양 20마리 우리에 몰아넣기', ok: () => (S_().pen || 0) >= 20 },
  { id: 'fiftynine', n: '가마 마을 도공', d: '가마 마을 도공 소담 합류', ok: () => save.unlocked.includes('sodam') },
  { id: 'act53', n: '가마 불 끄기', d: '53막 보스 불가마 장인 쓰러뜨리기', ok: () => !!(save.stars['a53-7'] || [])[0] },
  { id: 'act53star', n: '가마 마을의 명장', d: '53막 별 21개 모두 모으기', ok: () => actStars(53) >= 21 },
  { id: 'potbreak', n: '와장창', d: '도자기 30개 깨기', ok: () => (S_().potBreak || 0) >= 30 },
  { id: 'shardhit', n: '조각 세례', d: '도자기 조각으로 적 40번 맞히기', ok: () => (S_().shardHit || 0) >= 40 },
  { id: 'sixty', n: '장날 팽이꾼', d: '장날 마당 팽이꾼 새롬 합류', ok: () => save.unlocked.includes('saerom') },
  { id: 'act54', n: '장날의 승자', d: '54막 보스 팽이 대장 쓰러뜨리기', ok: () => !!(save.stars['a54-7'] || [])[0] },
  { id: 'act54star', n: '팽이치기 명수', d: '54막 별 21개 모두 모으기', ok: () => actStars(54) >= 21 },
  { id: 'tophit', n: '쌩쌩 팽이', d: '팽이로 적 30번 박치기', ok: () => (S_().topHit || 0) >= 30 },
  { id: 'topspin', n: '채찍질 장인', d: '팽이 50번 채찍질하기', ok: () => (S_().topSpin || 0) >= 50 },
  { id: 'sixtyone', n: '연못지기', d: '연못지기 연우 합류', ok: () => save.unlocked.includes('yeonu') },
  { id: 'act55', n: '잉어 잡기', d: '55막 보스 잉어 대왕 쓰러뜨리기', ok: () => !!(save.stars['a55-7'] || [])[0] },
  { id: 'act55star', n: '연못의 주인', d: '55막 별 21개 모두 모으기', ok: () => actStars(55) >= 21 },
  { id: 'ripplehit', n: '잔물결 큰물결', d: '물결로 적 40번 맞히기', ok: () => (S_().rippleHit || 0) >= 40 },
  { id: 'rippleride', n: '물결 타기', d: '아군이 물결 30번 타기', ok: () => (S_().rippleRide || 0) >= 30 },
  { id: 'sixtytwo', n: '빨래터 지기', d: '빨래터 지기 방울 합류', ok: () => save.unlocked.includes('bangul') },
  { id: 'act56', n: '뽀송한 빨래', d: '56막 보스 빨래 방망이 대장 쓰러뜨리기', ok: () => !!(save.stars['a56-7'] || [])[0] },
  { id: 'act56star', n: '빨래터의 주인', d: '56막 별 21개 모두 모으기', ok: () => actStars(56) >= 21 },
  { id: 'bubhit', n: '톡톡 방울', d: '비눗방울로 적 40번 맞히기', ok: () => (S_().bubHit || 0) >= 40 },
  { id: 'bubpop', n: '거품 장인', d: '비눗방울 25번 적에게 터뜨리기', ok: () => (S_().bubPop || 0) >= 25 },
  { id: 'sixtythree', n: '대숲 지기', d: '대숲 지기 푸름 합류', ok: () => save.unlocked.includes('pureum') },
  { id: 'act57', n: '바람 잠재우기', d: '57막 보스 바람 도사 쓰러뜨리기', ok: () => !!(save.stars['a57-7'] || [])[0] },
  { id: 'act57star', n: '대숲의 주인', d: '57막 별 21개 모두 모으기', ok: () => actStars(57) >= 21 },
  { id: 'gustcrash', n: '쾅 대나무', d: '바람으로 적 30번 부딪히게 하기', ok: () => (S_().gustCrash || 0) >= 30 },
  { id: 'gustride', n: '뒷바람', d: '아군이 바람 40번 타기', ok: () => (S_().gustRide || 0) >= 40 },
  { id: 'sixtyfour', n: '찻잎지기', d: '찻잎지기 다향 합류', ok: () => save.unlocked.includes('dahyang') },
  { id: 'act58', n: '허수아비 쓰러뜨리기', d: '58막 보스 허수아비 대감 쓰러뜨리기', ok: () => !!(save.stars['a58-7'] || [])[0] },
  { id: 'act58star', n: '녹차 밭 주인', d: '58막 별 21개 모두 모으기', ok: () => actStars(58) >= 21 },
  { id: 'teabrew', n: '햇차 장인', d: '햇차 20번 우리기', ok: () => (S_().teaBrew || 0) >= 20 },
  { id: 'teapick', n: '찻잎 한 바구니', d: '찻잎 60장 따기', ok: () => (S_().teaPick || 0) >= 60 },
  { id: 'sixtyfive', n: '잠자리 동무', d: '잠자리 동무 은솔 합류', ok: () => save.unlocked.includes('eunsol') },
  { id: 'act59', n: '멧돼지 달래기', d: '59막 보스 멧돼지 대장 쓰러뜨리기', ok: () => !!(save.stars['a59-7'] || [])[0] },
  { id: 'act59star', n: '단풍 들판 주인', d: '59막 별 21개 모두 모으기', ok: () => actStars(59) >= 21 },
  { id: 'draghit', n: '빨간 화살', d: '고추잠자리로 적 40번 맞히기', ok: () => (S_().dragHit || 0) >= 40 },
  { id: 'dragdash', n: '잠자리 비행단', d: '고추잠자리 25번 돌진시키기', ok: () => (S_().dragDash || 0) >= 25 },
  { id: 'sixtysix', n: '눈썰매 대장', d: '눈썰매 대장 눈빛 합류', ok: () => save.unlocked.includes('nunbit') },
  { id: 'act60', n: '눈사람 녹이기', d: '60막 보스 눈사람 대왕 쓰러뜨리기', ok: () => !!(save.stars['a60-7'] || [])[0] },
  { id: 'act60star', n: '눈썰매 언덕 주인', d: '60막 별 21개 모두 모으기', ok: () => actStars(60) >= 21 },
  { id: 'sledhit', n: '쾅 썰매', d: '눈썰매로 적 30번 들이받기', ok: () => (S_().sledHit || 0) >= 30 },
  { id: 'sledride', n: '씽씽 썰매꾼', d: '아군이 썰매 40번 타기', ok: () => (S_().sledRide || 0) >= 40 },
  { id: 'sixtyseven', n: '얼음 낚시꾼', d: '얼음 낚시꾼 찬솔 합류', ok: () => save.unlocked.includes('chansol') },
  { id: 'act61', n: '대왕 낚기', d: '61막 보스 바다코끼리 대왕 쓰러뜨리기', ok: () => !!(save.stars['a61-7'] || [])[0] },
  { id: 'act61star', n: '얼음 호수 주인', d: '61막 별 21개 모두 모으기', ok: () => actStars(61) >= 21 },
  { id: 'fishhit', n: '월척 장인', d: '월척으로 적 30번 때리기', ok: () => (S_().fishHit || 0) >= 30 },
  { id: 'sixtyeight', n: '벚꽃 강둑 지기', d: '벚꽃 강둑 지기 꽃비 합류', ok: () => save.unlocked.includes('kkotbi') },
  { id: 'act62', n: '메기 잡기', d: '62막 보스 메기 대왕 쓰러뜨리기', ok: () => !!(save.stars['a62-7'] || [])[0] },
  { id: 'act62star', n: '벚꽃 강둑 주인', d: '62막 별 21개 모두 모으기', ok: () => actStars(62) >= 21 },
  { id: 'sakhit', n: '꽃잎 폭풍', d: '벚꽃잎으로 적 40번 때리기', ok: () => (S_().sakHit || 0) >= 40 },
  { id: 'sakride', n: '꽃길만 걷기', d: '아군이 꽃잎 길 40번 밟기', ok: () => (S_().sakRide || 0) >= 40 },
  { id: 'sixtynine', n: '원두막 수박 지기', d: '원두막 수박 지기 보리 합류', ok: () => save.unlocked.includes('bori') },
  { id: 'act63', n: '부엉이 재우기', d: '63막 보스 부엉이 대감 쓰러뜨리기', ok: () => !!(save.stars['a63-7'] || [])[0] },
  { id: 'act63star', n: '수박밭 주인', d: '63막 별 21개 모두 모으기', ok: () => actStars(63) >= 21 },
  { id: 'seedhit', n: '퉤퉤 명사수', d: '수박씨로 적 50번 맞히기', ok: () => (S_().seedHit || 0) >= 50 },
  { id: 'melonsplit', n: '수박 쩍', d: '수박 25통 쪼개기', ok: () => (S_().melonSplit || 0) >= 25 },
  { id: 'seventy', n: '청군 대장', d: '운동회 청군 대장 해찬 합류', ok: () => save.unlocked.includes('haechan') },
  { id: 'act64', n: '금메달은 우리 것', d: '64막 보스 금메달 곰 대장 쓰러뜨리기', ok: () => !!(save.stars['a64-7'] || [])[0] },
  { id: 'act64star', n: '운동회 종합 우승', d: '64막 별 21개 모두 모으기', ok: () => actStars(64) >= 21 },
  { id: 'bakhit', n: '펑 펑 펑', d: '박 터뜨리기로 적 50번 맞히기', ok: () => (S_().bakHit || 0) >= 50 },
  { id: 'bakpop', n: '박 터뜨리기 명수', d: '박 25개 터뜨리기', ok: () => (S_().bakPop || 0) >= 25 },
  { id: 'seventyone', n: '감나무 집 기사', d: '감나무 집 기사 다홍 합류', ok: () => save.unlocked.includes('dahong') },
  { id: 'act65', n: '도깨비 쫓기', d: '65막 보스 서리 도깨비 대장 쓰러뜨리기', ok: () => !!(save.stars['a65-7'] || [])[0] },
  { id: 'act65star', n: '까치밥 지킴이', d: '65막 별 21개 모두 모으기', ok: () => actStars(65) >= 21 },
  { id: 'gamhit', n: '홍시 철퍼덕', d: '홍시로 적 50번 맞히기', ok: () => (S_().gamHit || 0) >= 50 },
  { id: 'gameat', n: '달콤한 홍시', d: '아군이 홍시 30번 받아먹기', ok: () => (S_().gamEat || 0) >= 30 },
  { id: 'seventytwo', n: '언덕 우체국 집배원', d: '언덕 우체국 집배원 새봄 합류', ok: () => save.unlocked.includes('saebom') },
  { id: 'act66', n: '설인 달래기', d: '66막 보스 설인 대장 쓰러뜨리기', ok: () => !!(save.stars['a66-7'] || [])[0] },
  { id: 'act66star', n: '첫눈 우편 배달 완료', d: '66막 별 21개 모두 모으기', ok: () => actStars(66) >= 21 },
  { id: 'mailhit', n: '통통 튕기는 편지', d: '편지로 적 60번 맞히기', ok: () => (S_().mailHit || 0) >= 60 },
  { id: 'mailsend', n: '부지런한 집배원', d: '우체통에서 편지 25번 보내기', ok: () => (S_().mailSend || 0) >= 25 },
  { id: 'seventythree', n: '동짓날 부엌 막내', d: '동짓날 부엌 막내 반달 합류', ok: () => save.unlocked.includes('bandal') },
  { id: 'act67', n: '긴 밤 끝내기', d: '67막 보스 긴긴밤 대왕 쓰러뜨리기', ok: () => !!(save.stars['a67-7'] || [])[0] },
  { id: 'act67star', n: '팥죽 한 그릇 더', d: '67막 별 21개 모두 모으기', ok: () => actStars(67) >= 21 },
  { id: 'pathit', n: '귀신 쫓는 팥죽', d: '팥죽으로 적 60번 맞히기', ok: () => (S_().patHit || 0) >= 60 },
  { id: 'patwarm', n: '따끈한 한 그릇', d: '아군이 팥죽으로 40번 회복하기', ok: () => (S_().patWarm || 0) >= 40 },
  { id: 'seventyfour', n: '설날 아침 연싸움꾼', d: '설날 아침 연싸움꾼 새날 합류', ok: () => save.unlocked.includes('saenal') },
  { id: 'act68', n: '얼음 강 건너기', d: '68막 보스 얼음 이무기 쓰러뜨리기', ok: () => !!(save.stars['a68-7'] || [])[0] },
  { id: 'act68star', n: '하늘 높이 방패연', d: '68막 별 21개 모두 모으기', ok: () => actStars(68) >= 21 },
  { id: 'yeonhit', n: '연싸움 장원', d: '방패연으로 적 60번 맞히기', ok: () => (S_().yeonHit || 0) >= 60 },
  { id: 'yeonride', n: '연 따라 달리기', d: '아군이 방패연 바람으로 40번 빨라지기', ok: () => (S_().yeonRide || 0) >= 40 },
  { id: 'seventyfive', n: '대보름 들판 불지기', d: '대보름 들판 불지기 보름 합류', ok: () => save.unlocked.includes('boreum') },
  { id: 'act69', n: '달집 태우기', d: '69막 보스 쇠 먹는 불가사리 쓰러뜨리기', ok: () => !!(save.stars['a69-7'] || [])[0] },
  { id: 'act69star', n: '한 해 소원 빌기', d: '69막 별 21개 모두 모으기', ok: () => actStars(69) >= 21 },
  { id: 'jbhit', n: '쥐불 장원', d: '쥐불 바퀴로 적 60번 맞히기', ok: () => (S_().jbHit || 0) >= 60 },
  { id: 'jbwarm', n: '불 곁의 온기', d: '아군이 쥐불 곁에서 40번 보호막 얻기', ok: () => (S_().jbWarm || 0) >= 40 },
  { id: 'seventysix', n: '모내기 논 비구름지기', d: '모내기 논 비구름지기 봄비 합류', ok: () => save.unlocked.includes('bombi') },
  { id: 'act70', n: '모 지키기', d: '70막 보스 왜가리 대장 쓰러뜨리기', ok: () => !!(save.stars['a70-7'] || [])[0] },
  { id: 'act70star', n: '풍년 예감', d: '70막 별 21개 모두 모으기', ok: () => actStars(70) >= 21 },
  { id: 'bmhit', n: '흠뻑 젖은 장난꾸러기', d: '봄비로 적 60번 맞히기', ok: () => (S_().bmHit || 0) >= 60 },
  { id: 'bmheal', n: '단비 한 모금', d: '아군이 봄비로 40번 회복하기', ok: () => (S_().bmHeal || 0) >= 40 },
  { id: 'seventyseven', n: '창포 마을 그네 장원', d: '창포 마을 그네 장원 단오 합류', ok: () => save.unlocked.includes('dano') },
  { id: 'act71', n: '단오 장원', d: '71막 보스 창포 못 두꺼비 왕 쓰러뜨리기', ok: () => !!(save.stars['a71-7'] || [])[0] },
  { id: 'act71star', n: '창포물 머리 감기', d: '71막 별 21개 모두 모으기', ok: () => actStars(71) >= 21 },
  { id: 'swhit', n: '하늘 높이 발차기', d: '그네로 적 60번 맞히기', ok: () => (S_().swHit || 0) >= 60 },
  { id: 'swride', n: '그네 타는 날', d: '아군이 그네를 40번 굴러 빨라지기', ok: () => (S_().swRide || 0) >= 40 },
  { id: 'seventyeight', n: '은하수 강가 소몰이', d: '은하수 강가 소몰이 견우 합류', ok: () => save.unlocked.includes('gyeonu') },
  { id: 'act72', n: '오작교 지키기', d: '72막 보스 은하수 큰 뱀장어 쓰러뜨리기', ok: () => !!(save.stars['a72-7'] || [])[0] },
  { id: 'act72star', n: '일 년 만의 만남', d: '72막 별 21개 모두 모으기', ok: () => actStars(72) >= 21 },
  { id: 'okhit', n: '까치 떼 대장', d: '까치로 적 60번 물어 오기', ok: () => (S_().okHit || 0) >= 60 },
  { id: 'okguard', n: '둥지 지킴이', d: '아군이 둥지 곁에서 40번 보호막 얻기', ok: () => (S_().okGuard || 0) >= 40 },
  { id: 'seventynine', n: '백중 잔치 상쇠', d: '백중 잔치 상쇠 두레 합류', ok: () => save.unlocked.includes('dure') },
  { id: 'act73', n: '잔치 마당 지키기', d: '73막 보스 논두렁 황소 도깨비 쓰러뜨리기', ok: () => !!(save.stars['a73-7'] || [])[0] },
  { id: 'act73star', n: '풍년 잔치', d: '73막 별 21개 모두 모으기', ok: () => actStars(73) >= 21 },
  { id: 'pmhit', n: '둥둥 장단', d: '풍물 북으로 적 80번 울리기', ok: () => (S_().pmHit || 0) >= 80 },
  { id: 'pmheal', n: '신명 나는 일꾼', d: '아군이 북 곁에서 40번 회복하기', ok: () => (S_().pmHeal || 0) >= 40 },
  { id: 'eighty', n: '보름달 언덕 앞소리꾼', d: '보름달 언덕 앞소리꾼 한가위 합류', ok: () => save.unlocked.includes('hangawi') },
  { id: 'act74', n: '보름달 지키기', d: '74막 보스 보름달 꼬리 여우 쓰러뜨리기', ok: () => !!(save.stars['a74-7'] || [])[0] },
  { id: 'act74star', n: '더도 말고 덜도 말고', d: '74막 별 21개 모두 모으기', ok: () => actStars(74) >= 21 },
  { id: 'gghit', n: '빙글빙글 강강술래', d: '강강술래로 적 80번 돌리기', ok: () => (S_().ggHit || 0) >= 80 },
  { id: 'ggdance', n: '손에 손 잡고', d: '아군이 원 곁에서 40번 빨라지기', ok: () => (S_().ggDance || 0) >= 40 },
  { id: 'eightyone', n: '국화 정원 지기', d: '국화 정원 지기 서리 합류', ok: () => save.unlocked.includes('seori') },
  { id: 'act75', n: '국화 지키기', d: '75막 보스 서리뿔 사슴 왕 쓰러뜨리기', ok: () => !!(save.stars['a75-7'] || [])[0] },
  { id: 'act75star', n: '오상고절', d: '75막 별 21개 모두 모으기', ok: () => actStars(75) >= 21 },
  { id: 'gkhit', n: '꽁꽁 서리', d: '국화 서리로 적 100번 얼리기', ok: () => (S_().gkHit || 0) >= 100 },
  { id: 'gkguard', n: '서리 갑옷', d: '아군이 서리 안에서 60번 보호막 얻기', ok: () => (S_().gkGuard || 0) >= 60 },
  { id: 'eightytwo', n: '장독대 김장 일꾼', d: '장독대 김장 일꾼 버무리 합류', ok: () => save.unlocked.includes('beomuri') },
  { id: 'act76', n: '장독대 지키기', d: '76막 보스 통배추 거인 쓰러뜨리기', ok: () => !!(save.stars['a76-7'] || [])[0] },
  { id: 'act76star', n: '겨우내 든든', d: '76막 별 21개 모두 모으기', ok: () => actStars(76) >= 21 },
  { id: 'kjhit', n: '화끈한 양념', d: '김장 양념으로 적 100번 맞히기', ok: () => (S_().kjHit || 0) >= 100 },
  { id: 'kjchain', n: '네 사람 품앗이', d: '양념 줄을 네 명까지 잇기', ok: () => (S_().kjChain || 0) >= 4 },
  { id: 'eightythree', n: '기와 골목 선비', d: '기와 골목 선비 첫눈 합류', ok: () => save.unlocked.includes('cheotnun') },
  { id: 'act77', n: '골목 지키기', d: '77막 보스 눈 호랑이 쓰러뜨리기', ok: () => !!(save.stars['a77-7'] || [])[0] },
  { id: 'act77star', n: '첫눈 소원', d: '77막 별 21개 모두 모으기', ok: () => actStars(77) >= 21 },
  { id: 'sbhit', n: '데굴데굴 눈덩이', d: '눈덩이로 적 80번 덮치기', ok: () => (S_().sbHit || 0) >= 80 },
  { id: 'sbroll', n: '눈 더미 지킴이', d: '아군이 눈 더미 곁에서 60번 눈덩이 굴리기', ok: () => (S_().sbRoll || 0) >= 60 },
  { id: 'eightyfour', n: '장터 군고구마 장수', d: '장터 군고구마 장수 모락 합류', ok: () => save.unlocked.includes('morak') },
  { id: 'act78', n: '장터 지키기', d: '78막 보스 눈 멧돼지 대장 쓰러뜨리기', ok: () => !!(save.stars['a78-7'] || [])[0] },
  { id: 'act78star', n: '따끈한 장터', d: '78막 별 21개 모두 모으기', ok: () => actStars(78) >= 21 },
  { id: 'grhit', n: '호호 뜨거운 김', d: '군고구마 김으로 적 80번 지지기', ok: () => (S_().grHit || 0) >= 80 },
  { id: 'grheal', n: '나눠 먹는 군고구마', d: '군고구마로 아군 60번 회복', ok: () => (S_().grHeal || 0) >= 60 },
  { id: 'eightyfive', n: '서당 글방 도령', d: '서당 글방 도령 도령 합류', ok: () => save.unlocked.includes('doryeong') },
  { id: 'act79', n: '서당 지키기', d: '79막 보스 먹물 도깨비 쓰러뜨리기', ok: () => !!(save.stars['a79-7'] || [])[0] },
  { id: 'act79star', n: '책걸이', d: '79막 별 21개 모두 모으기', ok: () => actStars(79) >= 21 },
  { id: 'cjhit', n: '하늘 천 따 지', d: '천자문으로 적 80번 혼내기', ok: () => (S_().cjHit || 0) >= 80 },
  { id: 'cjread', n: '글 읽는 소리', d: '서안에서 천자문 60글자 읽기', ok: () => (S_().cjRead || 0) >= 60 },
  { id: 'eightysix', n: '강가 얼음 조각가', d: '강가 얼음 조각가 한겨울 합류', ok: () => save.unlocked.includes('hangyeoul') },
  { id: 'act80', n: '얼음 축제 지키기', d: '80막 보스 고드름 거북 쓰러뜨리기', ok: () => !!(save.stars['a80-7'] || [])[0] },
  { id: 'act80star', n: '반짝이는 얼음 강', d: '80막 별 21개 모두 모으기', ok: () => actStars(80) >= 21 },
  { id: 'jghit', n: '와장창 얼음 조각', d: '얼음 조각으로 적 80번 맞히기', ok: () => (S_().jgHit || 0) >= 80 },
  { id: 'jgcarve', n: '솜씨 좋은 조각가', d: '얼음 조각상 60번 깎기', ok: () => (S_().jgCarve || 0) >= 60 },
  { id: 'eightyseven', n: '한옥 대문 지기', d: '한옥 대문 지기 대길 합류', ok: () => save.unlocked.includes('daegil') },
  { id: 'act81', n: '대문 지키기', d: '81막 보스 심술 해태 쓰러뜨리기', ok: () => !!(save.stars['a81-7'] || [])[0] },
  { id: 'act81star', n: '건양다경', d: '81막 별 21개 모두 모으기', ok: () => actStars(81) >= 21 },
  { id: 'mnhit', n: '따끔한 봄 복', d: '입춘 복으로 적 80번 혼내기', ok: () => (S_().mnHit || 0) >= 80 },
  { id: 'mnguard', n: '복 받은 친구', d: '입춘 복으로 아군 60번 지키기', ok: () => (S_().mnGuard || 0) >= 60 },
  { id: 'eightyeight', n: '개울가 얼음 녹이는 아이', d: '개울가 얼음 녹이는 아이 봄내 합류', ok: () => save.unlocked.includes('bomnae') },
  { id: 'act82', n: '개울 지키기', d: '82막 보스 개울 수달 대장 쓰러뜨리기', ok: () => !!(save.stars['a82-7'] || [])[0] },
  { id: 'act82star', n: '졸졸 봄 개울', d: '82막 별 21개 모두 모으기', ok: () => actStars(82) >= 21 },
  { id: 'gshit', n: '콸콸 개울물', d: '봄 개울로 적 80번 적시기', ok: () => (S_().gsHit || 0) >= 80 },
  { id: 'gsclean', n: '말끔히 씻은 손', d: '봄 개울로 아군 60번 씻기기', ok: () => (S_().gsClean || 0) >= 60 },
  { id: 'eightynine', n: '논두렁 개구리 깨우는 아이', d: '논두렁 개구리 깨우는 아이 폴짝 합류', ok: () => save.unlocked.includes('poljjak') },
  { id: 'act83', n: '논두렁 지키기', d: '83막 보스 논 물뱀 대장 쓰러뜨리기', ok: () => !!(save.stars['a83-7'] || [])[0] },
  { id: 'act83star', n: '개굴개굴 봄 논', d: '83막 별 21개 모두 모으기', ok: () => actStars(83) >= 21 },
  { id: 'gchit', n: '폴짝 개구리', d: '개구리로 적 80번 맞히기', ok: () => (S_().gcHit || 0) >= 80 },
  { id: 'gcleap', n: '겨울잠 끝', d: '개구리 60번 뛰어나가기', ok: () => (S_().gcLeap || 0) >= 60 },
  { id: 'ninety', n: '해와 달 장대 세우는 아이', d: '해와 달 장대 세우는 아이 나란 합류', ok: () => save.unlocked.includes('naran') },
  { id: 'act84', n: '마당 지키기', d: '84막 보스 해 삼킨 불개 쓰러뜨리기', ok: () => !!(save.stars['a84-7'] || [])[0] },
  { id: 'act84star', n: '낮밤 나란히', d: '84막 별 21개 모두 모으기', ok: () => actStars(84) >= 21 },
  { id: 'cbhit', n: '해 뜨고 달 지고', d: '해와 달로 적 80번 비추기', ok: () => (S_().cbHit || 0) >= 80 },
  { id: 'cbheal', n: '포근한 달빛', d: '달빛으로 아군 60번 감싸기', ok: () => (S_().cbHeal || 0) >= 60 },
  { id: 'ninetyone', n: '버들피리 부는 들판 기사', d: '버들피리 부는 들판 기사 맑음 합류', ok: () => save.unlocked.includes('malgeum') },
  { id: 'act85', n: '들판 지키기', d: '85막 보스 황사 도깨비 쓰러뜨리기', ok: () => !!(save.stars['a85-7'] || [])[0] },
  { id: 'act85star', n: '맑은 하늘 들판', d: '85막 별 21개 모두 모으기', ok: () => actStars(85) >= 21 },
  { id: 'cmhit', n: '삘릴리 쿵', d: '버들피리로 적 80번 맞히기', ok: () => (S_().cmHit || 0) >= 80 },
  { id: 'cmhaste', n: '봄바람 발걸음', d: '버들피리로 아군 60번 빠르게', ok: () => (S_().cmHaste || 0) >= 60 },
  { id: 'ninetytwo', n: '첫물 차 따는 아이', d: '첫물 차 따는 아이 우전 합류', ok: () => save.unlocked.includes('ujeon') },
  { id: 'act86', n: '차밭 지키기', d: '86막 보스 안개 이무기 쓰러뜨리기', ok: () => !!(save.stars['a86-7'] || [])[0] },
  { id: 'act86star', n: '단비 내린 차밭', d: '86막 별 21개 모두 모으기', ok: () => actStars(86) >= 21 },
  { id: 'gwhit', n: '또르르 빗방울', d: '봄비 찻잎으로 적 80번 적시기', ok: () => (S_().gwHit || 0) >= 80 },
  { id: 'gwgrow', n: '쑥쑥 차밭', d: '차나무 싹 40번 돋우기', ok: () => (S_().gwGrow || 0) >= 40 },
  { id: 'ninetythree', n: '이팝꽃 고갯길 지기', d: '이팝꽃 고갯길 지기 소복 합류', ok: () => save.unlocked.includes('sobok') },
  { id: 'act87', n: '고갯길 지키기', d: '87막 보스 고갯길 산적 두목 쓰러뜨리기', ok: () => !!(save.stars['a87-7'] || [])[0] },
  { id: 'act87star', n: '소복소복 이팝꽃', d: '87막 별 21개 모두 모으기', ok: () => actStars(87) >= 21 },
  { id: 'iphit', n: '꽃잎 회초리', d: '이팝꽃으로 적 80번 때리기', ok: () => (S_().ipHit || 0) >= 80 },
  { id: 'ipguard', n: '꽃잎 이불', d: '이팝꽃으로 아군 100번 감싸기', ok: () => (S_().ipGuard || 0) >= 100 },
  { id: 'ninetyfour', n: '보리 타작하는 방앗간 장사', d: '보리 타작하는 방앗간 장사 도리깨 합류', ok: () => save.unlocked.includes('dorikkae') },
  { id: 'act88', n: '방앗간 지키기', d: '88막 보스 맷돌 거인 쓰러뜨리기', ok: () => !!(save.stars['a88-7'] || [])[0] },
  { id: 'act88star', n: '누런 보리 물결', d: '88막 별 21개 모두 모으기', ok: () => actStars(88) >= 21 },
  { id: 'smhit', n: '드르륵 맷돌', d: '맷돌로 적 80번 갈기', ok: () => (S_().smHit || 0) >= 80 },
  { id: 'smheal', n: '구수한 보리밥', d: '보리밥으로 아군 60번 회복', ok: () => (S_().smHeal || 0) >= 60 },
  { id: 'ninetyfive', n: '들녘 기사', d: '보리 베고 모 심는 들녘 기사 합류', ok: () => save.unlocked.includes('deulnyeok') },
  { id: 'act89', n: '들녘 지키기', d: '89막 보스 허수아비 왕 쓰러뜨리기', ok: () => !!(save.stars['a89-7'] || [])[0] },
  { id: 'act89star', n: '모내기 끝', d: '89막 별 21개 모두 모으기', ok: () => actStars(89) >= 21 },
  { id: 'mjhit', n: '쓱싹 낫질', d: '낫으로 적 60번 베기', ok: () => (S_().mjHit || 0) >= 60 },
  { id: 'mjfeast', n: '논두렁 새참', d: '낫으로 쓰러뜨려 아군 40번 기운 차리기', ok: () => (S_().mjFeast || 0) >= 40 },
  { id: 'ninetysix', n: '해바라기 아이', d: '해를 따라 도는 해바라기 아이 합류', ok: () => save.unlocked.includes('baragi') },
  { id: 'act90', n: '언덕의 물 지키기', d: '90막 보스 가뭄 도마뱀 쓰러뜨리기', ok: () => !!(save.stars['a90-7'] || [])[0] },
  { id: 'act90star', n: '가장 긴 낮', d: '90막 별 21개 모두 모으기', ok: () => actStars(90) >= 21 },
  { id: 'hjhit', n: '톡톡 해바라기 씨', d: '해바라기 씨로 적 80번 맞히기', ok: () => (S_().hjHit || 0) >= 80 },
  { id: 'hjseed', n: '여문 씨앗', d: '해바라기 씨앗 60알 여물게 하기', ok: () => (S_().hjSeed || 0) >= 60 },
  { id: 'ninetyseven', n: '처마 밑 아이', d: '처마 밑 낙숫물 세는 아이 합류', ok: () => save.unlocked.includes('maru') },
  { id: 'act91', n: '안마당 지키기', d: '91막 보스 장마 두꺼비 쓰러뜨리기', ok: () => !!(save.stars['a91-7'] || [])[0] },
  { id: 'act91star', n: '장마 끝', d: '91막 별 21개 모두 모으기', ok: () => actStars(91) >= 21 },
  { id: 'nshit', n: '똑똑 낙숫물', d: '낙숫물로 적 80번 맞히기', ok: () => (S_().nsHit || 0) >= 80 },
  { id: 'nsdrill', n: '댓돌 뚫기', d: '네 방울째 낙숫물 20번 떨어뜨리기', ok: () => (S_().nsDrill || 0) >= 20 },
  { id: 'ninetyeight', n: '계곡 평상 지기', d: '계곡 평상 지기 합류', ok: () => save.unlocked.includes('sinae') },
  { id: 'act92', n: '시원한 계곡', d: '92막 보스 무더위 도깨비 쓰러뜨리기', ok: () => !!(save.stars['a92-7'] || [])[0] },
  { id: 'act92star', n: '더위 끝', d: '92막 별 21개 모두 모으기', ok: () => actStars(92) >= 21 },
  { id: 'pshit', n: '통통 물수제비', d: '물수제비로 적 120번 맞히기', ok: () => (S_().psHit || 0) >= 120 },
  { id: 'pslong', n: '물수제비 명인', d: '세 번 넘게 튕겨 적 20번 기절시키기', ok: () => (S_().psLong || 0) >= 20 },
  { id: 'ninetynine', n: '툇마루 기사', d: '툇마루 귀뚜라미 기사 합류', ok: () => save.unlocked.includes('seondeul') },
  { id: 'act93', n: '가을밤 등불', d: '93막 보스 밤나방 대왕 쓰러뜨리기', ok: () => !!(save.stars['a93-7'] || [])[0] },
  { id: 'act93star', n: '가을 문턱', d: '93막 별 21개 모두 모으기', ok: () => actStars(93) >= 21 },
  { id: 'crhit', n: '귀뚤귀뚤', d: '귀뚜라미 울음으로 적 120번 맞히기', ok: () => (S_().crHit || 0) >= 120 },
  { id: 'crchorus', n: '풀벌레 합창', d: '울음이 겹친 적 40번 맞히기', ok: () => (S_().crChorus || 0) >= 40 },
  { id: 'act96', n: '메밀꽃 필 무렵', d: '96막 보스 떠돌이 나귀 장수 쓰러뜨리기', ok: () => !!(save.stars['a96-7'] || [])[0] },
  { id: 'act96star', n: '공평한 저울', d: '96막 별 21개 모두 모으기', ok: () => actStars(96) >= 21 },
  { id: 'mwhit', n: '달빛 꽃잎', d: '메밀꽃 꽃잎으로 적 120번 맞히기', ok: () => (S_().mwHit || 0) >= 120 },
  { id: 'act95', n: '신 포도는 없다', d: '95막 보스 신 포도 여우 쓰러뜨리기', ok: () => !!(save.stars['a95-7'] || [])[0] },
  { id: 'act95star', n: '이슬 털기', d: '95막 별 21개 모두 모으기', ok: () => actStars(95) >= 21 },
  { id: 'bnhit', n: '꽁꽁 덩굴손', d: '포도 덩굴로 적 120번 감기', ok: () => (S_().bnHit || 0) >= 120 },
  { id: 'hundred', n: '모깃불 아이', d: '모깃불 피우는 마당 지기 합류(영웅 100명!)', ok: () => save.unlocked.includes('budeul') },
  { id: 'act94', n: '모기 입 비뚤어지다', d: '94막 보스 모기 여왕 쓰러뜨리기', ok: () => !!(save.stars['a94-7'] || [])[0] },
  { id: 'act94star', n: '늦여름 끝', d: '94막 별 21개 모두 모으기', ok: () => actStars(94) >= 21 },
  { id: 'mghit', n: '매캐한 연기', d: '모기향 연기로 적 120번 맞히기', ok: () => (S_().mgHit || 0) >= 120 },
  { id: 'act45', n: '용은 계속 잠들고', d: '45막 보스 보물 창고 지기 쓰러뜨리기', ok: () => !!(save.stars['a45-7'] || [])[0] },
  { id: 'act45star', n: '용의 보물 주인', d: '45막 별 21개 모두 모으기', ok: () => actStars(45) >= 21 },
  { id: 'breathhit', n: '욕심의 대가', d: '용의 숨결로 적 40번 맞히기', ok: () => (S_().breathHit || 0) >= 40 },
  { id: 'goldgrab', n: '금화 줍기', d: '금화 더미 위에서 30번 힘 얻기', ok: () => (S_().goldGrab || 0) >= 30 },
  { id: 'beltride', n: '별빛 승객', d: '화물칸에 30번 타기', ok: () => (S_().beltRide || 0) >= 30 },
  { id: 'coralpull', n: '빛으로 낚기', d: '산호 등불로 적 30번 끌어오기', ok: () => (S_().coralPull || 0) >= 30 },
  { id: 'dialride', n: '해 따라 걷기', d: '해시계 그림자 위에서 30번 빨라지기', ok: () => (S_().dialRide || 0) >= 30 },
  { id: 'lamptake', n: '등불 사냥꾼', d: '꿈 등불 30개 밝히기', ok: () => (S_().lampTake || 0) >= 30 },
  { id: 'trainhit', n: '다음 역은 기절', d: '얼음 기차로 적 40번 맞히기', ok: () => (S_().trainHit || 0) >= 40 },
  { id: 'trainride', n: '기차 바람', d: '선로 곁에서 기차 바람으로 30번 가속', ok: () => (S_().trainRide || 0) >= 30 },
  { id: 'cranefly', n: '종이학 여행자', d: '아군이 종이학을 타고 30번 날기', ok: () => (S_().craneFly || 0) >= 30 },
  { id: 'pollen', n: '꽃가루 투성이', d: '꽃가루 표식 40번 붙이기', ok: () => (S_().pollen || 0) >= 40 },
  { id: 'moonheal', n: '달꽃 이슬', d: '피어난 달꽃으로 아군 30번 회복', ok: () => (S_().moonHeal || 0) >= 30 },
  { id: 'temper', n: '담금질 30번', d: '모루를 밟아 아군 30번 담금질', ok: () => (S_().temper || 0) >= 30 },
  { id: 'dyed', n: '물감투성이', d: '물감 칸을 밟아 색을 30번 바꾸기', ok: () => (S_().dyed || 0) >= 30 },
  { id: 'dreamsleep', n: '잘 자요', d: '잠든 별로 적을 30번 재우기', ok: () => (S_().dreamSleep || 0) >= 30 },
  { id: 'twentyone', n: '태엽을 감는 손', d: '태엽 정비공 이음 합류', ok: () => save.unlocked.includes('ieum') },
  { id: 'act15', n: '자정을 넘어', d: '15막 보스 별시계 관리인 쓰러뜨리기', ok: () => !!(save.stars['a15-7'] || [])[0] },
  { id: 'act15star', n: '별의 초침', d: '15막 별 21개 모두 모으기', ok: () => actStars(15) >= 21 },
  { id: 'gearmove', n: '태엽 감기', d: '톱니바퀴에 실려 30번 돌기', ok: () => (S_().gearMove || 0) >= 30 },
  { id: 'geardizzy', n: '어질어질', d: '톱니바퀴로 적을 20번 어지럽히기', ok: () => (S_().gearDizzy || 0) >= 20 },
  { id: 'twenty', n: '구름 위 서고', d: '구름 사서 다나 합류', ok: () => save.unlocked.includes('dana') },
  { id: 'act14', n: '마지막 장', d: '14막 보스 대서고지기 쓰러뜨리기', ok: () => !!(save.stars['a14-7'] || [])[0] },
  { id: 'act14star', n: '별빛 장서', d: '14막 별 21개 모두 모으기', ok: () => actStars(14) >= 21 },
  { id: 'pages', n: '주문 수집가', d: '펼친 책에서 주문 페이지 30장 얻기', ok: () => (S_().pages || 0) >= 30 },
  { id: 'shuffle', n: '넘어가는 책장', d: '서가 뒤섞임을 10번 겪기', ok: () => (S_().shuffle || 0) >= 10 },
  { id: 'dawnlit', n: '아침 햇살', d: '새벽빛을 50번 받기', ok: () => (S_().dawnLit || 0) >= 50 },
  { id: 'veilbreak', n: '그림자 걷기', d: '그림자 속 적의 수호를 20번 걷어 내기', ok: () => (S_().veilBreak || 0) >= 20 },
  { id: 'emberer', n: '불씨 몰이꾼', d: '불씨 비로 적을 20번 맞히기', ok: () => (S_().emberHit || 0) >= 20 },
  { id: 'drowner', n: '깊은 바다로', d: '적을 바다에 20번 빠뜨리기', ok: () => (S_().drown || 0) >= 20 },
  { id: 'eruptuse', n: '화산을 부리다', d: '분화로 적을 10번 맞히기', ok: () => (S_().eruptHit || 0) >= 10 },
  { id: 'tide', n: '밀물 위에서', d: '밀물이 차오르는 전장 5번 이기기', ok: () => (S_().tideWin || 0) >= 5 },
  { id: 'star3', n: '숙련 등급', d: '영웅 하나를 ★3으로 승급', ok: () => HEROES.some(h => (save.heroes[h.id].star || 1) >= 3) },
  { id: 'boom1', n: '불씨 하나', d: '기름 폭발로 적 쓰러뜨리기', ok: () => S_().booms >= 1 },
  { id: 'boom30', n: '폭파 전문가', d: '폭발로 적 30마리 쓰러뜨리기', ok: () => S_().booms >= 30 },
  { id: 'boom3', n: '한 번에 셋', d: '한 전투에서 폭발로 3마리 이상', ok: () => S_().boomBest >= 3 },
  { id: 'chain3', n: '연계 시작', d: '연계 3단 잇기', ok: () => S_().maxChain >= 3 },
  { id: 'chain5', n: '연계 장인', d: '연계 5단 잇기', ok: () => S_().maxChain >= 5 },
  { id: 'chain7', n: '끝없는 연계', d: '연계 7단 잇기', ok: () => S_().maxChain >= 7 },
  { id: 'shock10', n: '번개 낚시', d: '물 감전 10번', ok: () => S_().shock >= 10 },
  { id: 'freeze10', n: '한겨울', d: '적을 10번 얼리기', ok: () => S_().freeze >= 10 },
  { id: 'push30', n: '밀어내기', d: '적을 30번 밀치거나 끌어오기', ok: () => S_().push >= 30 },
  { id: 'back30', n: '그림자', d: '등 뒤 공격 30번', ok: () => S_().back >= 30 },
  { id: 'swap10', n: '바꿔치기 달인', d: '자리 바꾸기 10번', ok: () => S_().swap >= 10 },
  { id: 'lv5', n: '성장', d: '영웅 하나 레벨 5', ok: () => HEROES.some(h => heroLv(h.id) >= 5) },
  { id: 'lv10', n: '베테랑', d: '영웅 하나 레벨 10', ok: () => HEROES.some(h => heroLv(h.id) >= 10) },
  { id: 'lvall5', n: '모두 함께', d: '영웅 여섯 모두 레벨 5', ok: () => HEROES.every(h => heroLv(h.id) >= 5) },
  { id: 'six', n: '원정대 완성', d: '영웅 여섯 모두 합류', ok: () => save.unlocked.length >= 6 },
  { id: 'star2', n: '첫 승급', d: '영웅 하나를 ★2로 승급', ok: () => HEROES.some(h => (save.heroes[h.id].star || 1) >= 2) },
  { id: 'star2all', n: '정예 원정대', d: '영웅 넷을 ★2로 승급', ok: () => HEROES.filter(h => (save.heroes[h.id].star || 1) >= 2).length >= 4 },
  { id: 'skill3', n: '기술 연마', d: '기술 하나의 갈래를 꽃 단계까지 뻗기', ok: () => HEROES.some(h => Object.values(save.heroes[h.id].br || {}).some(b => b.length >= 3)) },
  { id: 'ult', n: '필살기', d: '필살기를 처음 배우기', ok: () => HEROES.some(h => (save.heroes[h.id].star || 1) >= 2) && S_().wins >= 1 },
  { id: 'rare', n: '푸른 빛', d: '희귀 장비 얻기', ok: () => S_().tier >= 2 },
  { id: 'epic', n: '보랏빛', d: '영웅 장비 얻기', ok: () => S_().tier >= 3 },
  { id: 'legend', n: '전설의 시작', d: '전설 장비 얻기', ok: () => S_().tier >= 4 },
  { id: 'up5', n: '대장장이', d: '장비를 +5까지 강화', ok: () => S_().maxUp >= 5 },
  { id: 'items50', n: '창고지기', d: '장비 50개 얻기', ok: () => S_().items >= 50 },
  { id: 'flaw5', n: '아무도 쓰러지지 않게', d: '전원 생존 승리 5번', ok: () => S_().flawless >= 5 },
  { id: 'fast', n: '번개 작전', d: '4라운드 안에 이기기', ok: () => S_().fast >= 1 },
  { id: 'duo', n: '두 문장', d: '문장 시너지 둘을 켜고 이기기', ok: () => S_().duo >= 1 },
  { id: 'leaders', n: '모두의 깃발', d: '여섯 영웅을 모두 리더로 세워 이기기', ok: () => Object.keys(S_().leaders).length >= 6 },
];
export function checkAch(){
  const got = [];
  for(const a of ACH) if(!save.ach[a.id] && a.ok()){ save.ach[a.id] = Date.now(); got.push(a); }
  if(got.length) persist();
  return got;
}

/* ---------- 전투 뒤 보상 ---------- */
export function battleScore(B, map){
  const alive = B.units.filter(u => u.side === 'ally' && u.alive).length; const st = B.stars().filter(Boolean).length;
  return Math.round(map.lv * 100 + st * 150 + Math.max(0, map.roundLimit - B.round) * 40 + B.maxChain * 50 + B.boomKills * 30 + alive * 25);
}
export function afterBattle(B, mapIdx){
  const map = MAPS[mapIdx]; const win = B.over === 'win';
  const st = B.stars(); const prev = save.stars[map.id] || [false, false, false];
  const first = win && !prev[0];
  save.stars[map.id] = prev.map((x, i) => x || st[i]);
  const S = save.stats; S.battles++;
  S.booms += B.boomKills; S.boomBest = Math.max(S.boomBest || 0, B.boomKills); S.maxChain = Math.max(S.maxChain, B.maxChain);
  for(const k of ['shock', 'freeze', 'push', 'back', 'swap']) S[k] += B.stat[k] || 0; S.dodge = (S.dodge || 0) + (B.stat.dodge || 0); S.starHit = (S.starHit || 0) + (B.stat.starHit || 0); S.gravKill = (S.gravKill || 0) + (B.stat.gravKill || 0); S.eruptHit = (S.eruptHit || 0) + (B.stat.eruptHit || 0); S.wallHit = (S.wallHit || 0) + (B.stat.wallHit || 0); S.snowHit = (S.snowHit || 0) + (B.stat.snowHit || 0); S.crystals = (S.crystals || 0) + (B.stat.crystals || 0); S.litHit = (S.litHit || 0) + (B.stat.litHit || 0); S.fallHit = (S.fallHit || 0) + (B.stat.fallHit || 0); S.beamHit = (S.beamHit || 0) + (B.stat.beamHit || 0); S.drown = (S.drown || 0) + (B.stat.drown || 0); S.reflect = (S.reflect || 0) + (B.stat.reflect || 0); S.shelter = (S.shelter || 0) + (B.stat.shelter || 0); S.emberHit = (S.emberHit || 0) + (B.stat.emberHit || 0); S.dawnLit = (S.dawnLit || 0) + (B.stat.dawnLit || 0); S.threadHit = (S.threadHit || 0) + (B.stat.threadHit || 0); S.colorHit = (S.colorHit || 0) + (B.stat.colorHit || 0); S.dyed = (S.dyed || 0) + (B.stat.dyed || 0); S.fruitHit = (S.fruitHit || 0) + (B.stat.fruitHit || 0); S.fruitEat = (S.fruitEat || 0) + (B.stat.fruitEat || 0); S.forgeHit = (S.forgeHit || 0) + (B.stat.forgeHit || 0); S.temper = (S.temper || 0) + (B.stat.temper || 0); S.pollen = (S.pollen || 0) + (B.stat.pollen || 0); S.moonHeal = (S.moonHeal || 0) + (B.stat.moonHeal || 0); S.paperCut = (S.paperCut || 0) + (B.stat.paperCut || 0); S.craneFly = (S.craneFly || 0) + (B.stat.craneFly || 0); S.trainHit = (S.trainHit || 0) + (B.stat.trainHit || 0); S.trainRide = (S.trainRide || 0) + (B.stat.trainRide || 0); S.spoutHit = (S.spoutHit || 0) + (B.stat.spoutHit || 0); S.spoutPush = (S.spoutPush || 0) + (B.stat.spoutPush || 0); S.spoutRide = (S.spoutRide || 0) + (B.stat.spoutRide || 0); S.rewindHit = (S.rewindHit || 0) + (B.stat.rewindHit || 0); S.rewindAlly = (S.rewindAlly || 0) + (B.stat.rewindAlly || 0); S.clockHold = (S.clockHold || 0) + (B.stat.clockHold || 0); S.harvestHit = (S.harvestHit || 0) + (B.stat.harvestHit || 0); S.vineHeal = (S.vineHeal || 0) + (B.stat.vineHeal || 0); S.echoHit = (S.echoHit || 0) + (B.stat.echoHit || 0); S.songHit = (S.songHit || 0) + (B.stat.songHit || 0); S.fireworkHit = (S.fireworkHit || 0) + (B.stat.fireworkHit || 0); S.lanternGet = (S.lanternGet || 0) + (B.stat.lanternGet || 0); S.glareHit = (S.glareHit || 0) + (B.stat.glareHit || 0); S.plunge = (S.plunge || 0) + (B.stat.plunge || 0); S.meteorHit = (S.meteorHit || 0) + (B.stat.meteorHit || 0); S.dreamHit = (S.dreamHit || 0) + (B.stat.dreamHit || 0); S.lampTake = (S.lampTake || 0) + (B.stat.lampTake || 0); S.lakeHit = (S.lakeHit || 0) + (B.stat.lakeHit || 0); S.lakeGuard = (S.lakeGuard || 0) + (B.stat.lakeGuard || 0); S.flyHit = (S.flyHit || 0) + (B.stat.flyHit || 0); S.flyRest = (S.flyRest || 0) + (B.stat.flyRest || 0); S.dialHit = (S.dialHit || 0) + (B.stat.dialHit || 0); S.dialRide = (S.dialRide || 0) + (B.stat.dialRide || 0); S.coralHit = (S.coralHit || 0) + (B.stat.coralHit || 0); S.coralPull = (S.coralPull || 0) + (B.stat.coralPull || 0); S.coralGuard = (S.coralGuard || 0) + (B.stat.coralGuard || 0); S.beltHit = (S.beltHit || 0) + (B.stat.beltHit || 0); S.beltRide = (S.beltRide || 0) + (B.stat.beltRide || 0); S.knollToss = (S.knollToss || 0) + (B.stat.knollToss || 0); S.orgelHit = (S.orgelHit || 0) + (B.stat.orgelHit || 0); S.leapHit = (S.leapHit || 0) + (B.stat.leapHit || 0); S.leapRide = (S.leapRide || 0) + (B.stat.leapRide || 0); S.rainHit = (S.rainHit || 0) + (B.stat.rainHit || 0); S.rainShelter = (S.rainShelter || 0) + (B.stat.rainShelter || 0); S.sawHit = (S.sawHit || 0) + (B.stat.sawHit || 0); S.sawRide = (S.sawRide || 0) + (B.stat.sawRide || 0); S.bagHit = (S.bagHit || 0) + (B.stat.bagHit || 0); S.bagGift = (S.bagGift || 0) + (B.stat.bagGift || 0); S.breathHit = (S.breathHit || 0) + (B.stat.breathHit || 0); S.goldGrab = (S.goldGrab || 0) + (B.stat.goldGrab || 0); S.rushHit = (S.rushHit || 0) + (B.stat.rushHit || 0); S.sugarGet = (S.sugarGet || 0) + (B.stat.sugarGet || 0); S.beeHit = (S.beeHit || 0) + (B.stat.beeHit || 0); S.deliver = (S.deliver || 0) + (B.stat.deliver || 0); S.domHit = (S.domHit || 0) + (B.stat.domHit || 0); S.topple = (S.topple || 0) + (B.stat.topple || 0); S.soak = (S.soak || 0) + (B.stat.soak || 0); S.springHit = (S.springHit || 0) + (B.stat.springHit || 0); S.shellHit = (S.shellHit || 0) + (B.stat.shellHit || 0); S.claim = (S.claim || 0) + (B.stat.claim || 0); S.feast = (S.feast || 0) + (B.stat.feast || 0); S.sticky = (S.sticky || 0) + (B.stat.sticky || 0); S.pen = (S.pen || 0) + (B.stat.pen || 0); S.potBreak = (S.potBreak || 0) + (B.stat.potBreak || 0); S.shardHit = (S.shardHit || 0) + (B.stat.shardHit || 0); S.topHit = (S.topHit || 0) + (B.stat.topHit || 0); S.topSpin = (S.topSpin || 0) + (B.stat.topSpin || 0); S.rippleHit = (S.rippleHit || 0) + (B.stat.rippleHit || 0); S.rippleRide = (S.rippleRide || 0) + (B.stat.rippleRide || 0); S.bubHit = (S.bubHit || 0) + (B.stat.bubHit || 0); S.bubPop = (S.bubPop || 0) + (B.stat.bubPop || 0); S.gustCrash = (S.gustCrash || 0) + (B.stat.gustCrash || 0); S.gustRide = (S.gustRide || 0) + (B.stat.gustRide || 0); S.teaBrew = (S.teaBrew || 0) + (B.stat.teaBrew || 0); S.teaPick = (S.teaPick || 0) + (B.stat.teaPick || 0); S.dragHit = (S.dragHit || 0) + (B.stat.dragHit || 0); S.dragDash = (S.dragDash || 0) + (B.stat.dragDash || 0); S.sledHit = (S.sledHit || 0) + (B.stat.sledHit || 0); S.sledRide = (S.sledRide || 0) + (B.stat.sledRide || 0); S.fishHit = (S.fishHit || 0) + (B.stat.fishHit || 0); S.sakHit = (S.sakHit || 0) + (B.stat.sakHit || 0); S.sakRide = (S.sakRide || 0) + (B.stat.sakRide || 0); S.seedHit = (S.seedHit || 0) + (B.stat.seedHit || 0); S.melonSplit = (S.melonSplit || 0) + (B.stat.melonSplit || 0); S.bakHit = (S.bakHit || 0) + (B.stat.bakHit || 0); S.bakPop = (S.bakPop || 0) + (B.stat.bakPop || 0); S.gamHit = (S.gamHit || 0) + (B.stat.gamHit || 0); S.gamEat = (S.gamEat || 0) + (B.stat.gamEat || 0); S.mailHit = (S.mailHit || 0) + (B.stat.mailHit || 0); S.mailSend = (S.mailSend || 0) + (B.stat.mailSend || 0); S.patHit = (S.patHit || 0) + (B.stat.patHit || 0); S.patWarm = (S.patWarm || 0) + (B.stat.patWarm || 0); S.yeonHit = (S.yeonHit || 0) + (B.stat.yeonHit || 0); S.yeonRide = (S.yeonRide || 0) + (B.stat.yeonRide || 0); S.jbHit = (S.jbHit || 0) + (B.stat.jbHit || 0); S.jbWarm = (S.jbWarm || 0) + (B.stat.jbWarm || 0); S.bmHit = (S.bmHit || 0) + (B.stat.bmHit || 0); S.bmHeal = (S.bmHeal || 0) + (B.stat.bmHeal || 0); S.swHit = (S.swHit || 0) + (B.stat.swHit || 0); S.swRide = (S.swRide || 0) + (B.stat.swRide || 0); S.okHit = (S.okHit || 0) + (B.stat.okHit || 0); S.pmHit = (S.pmHit || 0) + (B.stat.pmHit || 0); S.pmHeal = (S.pmHeal || 0) + (B.stat.pmHeal || 0); S.ggHit = (S.ggHit || 0) + (B.stat.ggHit || 0); S.ggDance = (S.ggDance || 0) + (B.stat.ggDance || 0); S.gkHit = (S.gkHit || 0) + (B.stat.gkHit || 0); S.gkGuard = (S.gkGuard || 0) + (B.stat.gkGuard || 0); S.kjHit = (S.kjHit || 0) + (B.stat.kjHit || 0); S.kjChain = Math.max(S.kjChain || 0, B.stat.kjChain || 0); S.sbHit = (S.sbHit || 0) + (B.stat.sbHit || 0); S.sbRoll = (S.sbRoll || 0) + (B.stat.sbRoll || 0); S.grHit = (S.grHit || 0) + (B.stat.grHit || 0); S.grHeal = (S.grHeal || 0) + (B.stat.grHeal || 0); S.cjHit = (S.cjHit || 0) + (B.stat.cjHit || 0); S.cjRead = (S.cjRead || 0) + (B.stat.cjRead || 0); S.jgHit = (S.jgHit || 0) + (B.stat.jgHit || 0); S.jgCarve = (S.jgCarve || 0) + (B.stat.jgCarve || 0); S.mnHit = (S.mnHit || 0) + (B.stat.mnHit || 0); S.mnGuard = (S.mnGuard || 0) + (B.stat.mnGuard || 0); S.gsHit = (S.gsHit || 0) + (B.stat.gsHit || 0); S.gsClean = (S.gsClean || 0) + (B.stat.gsClean || 0); S.gcHit = (S.gcHit || 0) + (B.stat.gcHit || 0); S.gcLeap = (S.gcLeap || 0) + (B.stat.gcLeap || 0); S.cbHit = (S.cbHit || 0) + (B.stat.cbHit || 0); S.cbHeal = (S.cbHeal || 0) + (B.stat.cbHeal || 0); S.cmHit = (S.cmHit || 0) + (B.stat.cmHit || 0); S.cmHaste = (S.cmHaste || 0) + (B.stat.cmHaste || 0); S.gwHit = (S.gwHit || 0) + (B.stat.gwHit || 0); S.gwGrow = (S.gwGrow || 0) + (B.stat.gwGrow || 0); S.ipHit = (S.ipHit || 0) + (B.stat.ipHit || 0); S.ipGuard = (S.ipGuard || 0) + (B.stat.ipGuard || 0); S.smHit = (S.smHit || 0) + (B.stat.smHit || 0); S.smHeal = (S.smHeal || 0) + (B.stat.smHeal || 0); S.mjHit = (S.mjHit || 0) + (B.stat.mjHit || 0); S.mjFeast = (S.mjFeast || 0) + (B.stat.mjFeast || 0); S.hjHit = (S.hjHit || 0) + (B.stat.hjHit || 0); S.hjSeed = (S.hjSeed || 0) + (B.stat.hjSeed || 0); S.nsHit = (S.nsHit || 0) + (B.stat.nsHit || 0); S.nsDrill = (S.nsDrill || 0) + (B.stat.nsDrill || 0); S.psHit = (S.psHit || 0) + (B.stat.psHit || 0); S.psLong = (S.psLong || 0) + (B.stat.psLong || 0); S.crHit = (S.crHit || 0) + (B.stat.crHit || 0); S.crChorus = (S.crChorus || 0) + (B.stat.crChorus || 0); S.mgHit = (S.mgHit || 0) + (B.stat.mgHit || 0); S.bnHit = (S.bnHit || 0) + (B.stat.bnHit || 0); S.mwHit = (S.mwHit || 0) + (B.stat.mwHit || 0); S.okGuard = (S.okGuard || 0) + (B.stat.okGuard || 0); S.windUp = (S.windUp || 0) + (B.stat.windUp || 0); S.knollRise = (S.knollRise || 0) + (B.stat.knollRise || 0); S.sprayHit = (S.sprayHit || 0) + (B.stat.sprayHit || 0); S.sprayHeal = (S.sprayHeal || 0) + (B.stat.sprayHeal || 0); S.auroraHit = (S.auroraHit || 0) + (B.stat.auroraHit || 0); S.mirageDodge = (S.mirageDodge || 0) + (B.stat.mirageDodge || 0); S.vineHit = (S.vineHit || 0) + (B.stat.vineHit || 0); S.threadLine = (S.threadLine || 0) + (B.stat.threadLine || 0); S.veilBreak = (S.veilBreak || 0) + (B.stat.veilBreak || 0); S.pages = (S.pages || 0) + (B.stat.pages || 0); S.gearMove = (S.gearMove || 0) + (B.stat.gearMove || 0); S.dreamWake = (S.dreamWake || 0) + (B.stat.dreamWake || 0); S.dreamSleep = (S.dreamSleep || 0) + (B.stat.dreamSleep || 0); S.gearDizzy = (S.gearDizzy || 0) + (B.stat.gearDizzy || 0); S.shuffle = (S.shuffle || 0) + (B.stat.shuffle || 0); S.mirrorMove = (S.mirrorMove || 0) + (B.stat.mirrorMove || 0); S.cloudFall = (S.cloudFall || 0) + (B.stat.cloudFall || 0); S.timeFast = (S.timeFast || 0) + (B.stat.timeFast || 0); S.timeFlip = (S.timeFlip || 0) + (B.stat.timeFlip || 0);
  save.rally = save.rally || {}; if(map.boss){ if(win) delete save.rally[map.id]; else save.rally[map.id] = Math.min(3, (save.rally[map.id] || 0) + 1); }
  const out = { win, first, stars: st, xp: [], loot: [], ash: 0, score: 0, best: save.best[map.id] || 0, join: null };
  const party = B.units.filter(u => u.side === 'ally');
  for(const u of B.units){ if(u.side !== 'enemy' || !ENEMIES[u.id]) continue; const f = save.foes[u.id] || (save.foes[u.id] = { k: 0 }); if(!u.alive) f.k++; }
  if(win){
    S.wins++; if(party.every(u => u.alive)) S.flawless++; if(B.round <= 4) S.fast++;
    if(Object.values(B.crests).filter(Boolean).length >= 2) S.duo++;
    if(Object.keys(B.duos || {}).length >= 2) S.duos2 = (S.duos2 || 0) + 1;
    if(map.wind !== undefined) S.stormWin = (S.stormWin || 0) + 1;
    if(map.tide) S.tideWin = (S.tideWin || 0) + 1;
    if(party[0]) S.leaders[party[0].id] = 1;
    out.score = battleScore(B, map); save.best[map.id] = Math.max(out.best, out.score);
  }
  // 경험치: 이기면 전부, 지면 1/3. 같이 안 간 영웅도 절반
  const base = Math.round((50 + map.lv * 22) * (win ? 1 : 0.35) * (1 + st.filter(Boolean).length * 0.1));
  for(const h of HEROES){
    if(!save.unlocked.includes(h.id)) continue;
    const went = party.some(u => u.id === h.id); const gain = went ? base : Math.round(base * 0.5);
    const p = save.heroes[h.id]; const lv0 = p.lv; p.xp += gain;
    const cap = G.lvCap(p.star);
    while(p.lv < cap && p.xp >= G.xpNeed(p.lv)){ p.xp -= G.xpNeed(p.lv); p.lv++; }
    if(p.lv >= cap) p.xp = Math.min(p.xp, G.xpNeed(p.lv));
    const g = G.SKILL_GATE[1].lv;
    out.xp.push({ id: h.id, went, gain, lv0, lv: p.lv, capped: p.lv >= cap && p.star < G.STAR_MAX, skill: lv0 < g && p.lv >= g ? h.skills[1] : null });
  }
  if(win){
    out.loot = G.rollLoot(map, st.filter(Boolean).length, first, Math.random, { party: party.map(u => u.id), owned: save.bag.filter(i => i.ex).map(i => i.ex) });
    for(const it of out.loot){ save.bag.push(it); S.items++; S.tier = Math.max(S.tier, it.tier); }
    out.ash = 10 + map.lv * 4 + (first ? 20 : 0); save.ash += out.ash;
    out.stone = 1 + (st.every(Boolean) ? 1 : 0) + (first ? 1 : 0) + (map.boss && first ? 3 : 0); save.stone += out.stone;
    if(first && map.reward && map.reward.hero && !save.unlocked.includes(map.reward.hero)){ save.unlocked.push(map.reward.hero); out.join = map.reward.hero; const jp = save.heroes[map.reward.hero]; const avg = Math.round(party.reduce((x, u) => x + save.heroes[u.id].lv, 0) / Math.max(1, party.length)); jp.lv = Math.max(jp.lv, avg - 1); jp.xp = 0; jp.star = Math.max(jp.star || 1, Math.ceil(jp.lv / 5)); }
  }
  persist();
  out.ach = checkAch();
  return out;
}
export function rankEntries(map, out){
  const total = Object.values(save.best).reduce((a, b) => a + b, 0);
  const wk = window.GameRank ? GameRank.weekKey() : '';
  return [
    { board: 'score', score: total, detail: { stars: totalStars(), map: map.id } },
    { board: 'week-' + wk, score: out.score, detail: { map: map.id, stars: out.stars.filter(Boolean).length } },
    { board: 'chain', score: save.stats.maxChain, detail: { map: map.id } },
  ];
}

/* ---------- 세계 지도 ---------- */
let selMap = 0, selAct = 1, cb = {};
const actOpen = id => id === 1 || (ACTS.find(a => a.id === id).open && !!(save.stars[MAPS.filter(m => m.act === id - 1).slice(-1)[0].id] || [])[0]);
export function initMeta(callbacks){ cb = callbacks; }
export function openWorld(focusIdx){
  if(focusIdx !== undefined) selMap = focusIdx; else { selMap = 0; MAPS.forEach((m, i) => { if(mapOpen(i)) selMap = i; }); }
  selAct = MAPS[selMap].act; hideAll(); $('world').hidden = false; renderWorld();
}
function hideAll(){ for(const id of ['title', 'world', 'team', 'result']) $(id).hidden = true; closeModal(); stopPreview(); if(W.group){ hideWorld(); builtAct = 0; } }
let builtAct = 0, builtSig = '';
const ACT_ART = {
  1: { river: 'M0,30 C18,36 22,50 30,58 S40,90 52,92 S70,74 100,80', name: '잿빛 국경', next: '다음 지역 · 타는 모래길 →' },
  2: { river: 'M0,88 C20,84 34,92 50,86 S78,70 100,74', name: '타는 모래길', next: '다음 지역 · 가라앉은 왕도 →' },
  3: { river: 'M0,60 C14,58 22,40 34,36 S52,58 64,56 S84,30 100,34', name: '가라앉은 왕도', next: '다음 지역 · 별의 첨탑 →' },
  4: { river: 'M0,84 C16,80 26,64 38,62 S58,78 70,70 S86,40 100,28', name: '별의 첨탑', next: '다음 지역 · 잿불 화산 →' },
  5: { river: 'M0,40 C18,46 26,70 40,72 S60,50 72,54 S88,80 100,76', name: '잿불 화산', next: '다음 지역 · 서리 왕관 →' },
  6: { river: 'M0,66 C14,60 24,44 36,46 S56,74 68,66 S86,34 100,24', name: '서리 왕관', next: '다음 지역 · 잠든 심연 →' },
  7: { river: 'M0,30 C16,40 22,66 36,70 S54,40 66,44 S84,78 100,70', name: '잠든 심연', next: '다음 지역 · 하늘 정원 →' },
  8: { river: 'M0,50 C14,30 26,30 38,52 S58,80 70,60 S86,20 100,22', name: '하늘 정원', next: '다음 지역 · 시간의 사막 →' },
  9: { river: 'M0,70 C16,76 26,52 38,50 S58,74 70,72 S86,44 100,40', name: '시간의 사막', next: '다음 지역 · 별바다 항구 →' },
  10: { river: 'M0,36 C14,30 26,56 40,60 S58,30 70,34 S86,66 100,62', name: '별바다 항구', next: '다음 지역 · 거울 숲 →' },
  11: { river: 'M0,58 C16,40 28,40 40,56 S60,76 72,58 S88,34 100,40', name: '거울 숲', next: '다음 지역 · 잿빛 왕좌 →' },
  12: { river: 'M0,40 C14,52 26,72 40,66 S58,36 70,40 S86,72 100,64', name: '잿빛 왕좌', next: '다음 지역 · 새벽의 문 →' },
  13: { river: 'M0,62 C16,56 26,34 40,36 S60,66 72,62 S88,30 100,26', name: '새벽의 문', next: '다음 지역 · 구름 위 도서관 →' },
  14: { river: 'M0,30 C16,44 28,66 40,62 S60,34 72,38 S88,70 100,66', name: '구름 위 도서관', next: '다음 지역 · 별의 시계탑 →' },
  15: { river: 'M0,50 C14,30 28,30 40,48 S60,72 72,56 S88,30 100,36', name: '별의 시계탑', next: '다음 지역 · 잠든 별의 바다 →' },
  16: { river: 'M0,60 C16,72 28,50 40,46 S60,70 72,66 S88,40 100,44', name: '잠든 별의 바다', next: '다음 지역 · 깨어난 하늘 →' },
  17: { river: 'M0,40 C14,24 30,30 42,44 S62,66 74,58 S90,36 100,40', name: '깨어난 하늘', next: '다음 지역 · 무지개 협곡 →' },
  18: { river: 'M0,56 C12,40 26,64 40,52 S60,30 72,46 S88,64 100,50', name: '무지개 협곡', next: '다음 지역 · 거꾸로 숲 →' },
  19: { river: 'M0,44 C16,60 28,34 44,48 S64,68 76,52 S92,34 100,46', name: '거꾸로 숲', next: '다음 지역 · 별빛 대장간 →' },
  20: { river: 'M0,52 C14,36 28,60 42,50 S62,30 74,44 S90,62 100,52', name: '별빛 대장간', next: '다음 지역 · 달빛 온실 →' },
  21: { river: 'M0,46 C14,62 30,40 44,46 S62,64 76,54 S90,38 100,48', name: '달빛 온실', next: '다음 지역 · 종이 바람 마을 →' },
  22: { river: 'M0,50 C16,38 30,58 46,48 S64,36 78,50 S92,60 100,46', name: '종이 바람 마을', next: '다음 지역 · 얼음 기차역 →' },
  23: { river: 'M0,48 C14,40 30,56 44,50 S62,40 76,48 S90,56 100,50', name: '얼음 기차역', next: '다음 지역 · 구름 고래 등 →' },
  24: { river: 'M0,44 C16,58 30,38 46,46 S64,60 78,48 S92,38 100,46', name: '구름 고래 등', next: '다음 지역 · 시간이 멈춘 성 →' },
  25: { river: 'M0,52 C14,40 30,58 46,50 S62,38 78,50 S92,58 100,48', name: '시간이 멈춘 성', next: '다음 지역 · 별이 자라는 들판 →' },
  26: { river: 'M0,46 C16,56 32,40 48,48 S66,58 80,46 S94,40 100,48', name: '별이 자라는 들판', next: '다음 지역 · 노래하는 동굴 →' },
  27: { river: 'M0,50 C14,62 30,42 46,50 S64,62 78,48 S92,40 100,50', name: '노래하는 동굴', next: '다음 지역 · 등불 축제 거리 →' },
  28: { river: 'M0,48 C16,36 30,58 46,48 S62,36 78,52 S92,60 100,46', name: '등불 축제 거리', next: '다음 지역 · 유리 사막의 신기루 →' },
  29: { river: 'M0,52 C16,40 30,60 46,50 S64,38 78,50 S92,58 100,48', name: '유리 사막의 신기루', next: '다음 지역 · 오로라 빙하 정상 →' },
  30: { river: 'M0,46 C14,58 32,36 48,48 S66,60 80,44 S94,38 100,50', name: '오로라 빙하 정상', next: '다음 지역 · 유성우 천문대 →' },
  31: { river: 'M0,50 C18,38 30,60 50,46 S68,36 82,52 S94,56 100,44', name: '유성우 천문대', next: '다음 지역 · 꿈꾸는 등대 섬 →' },
  32: { river: 'M0,48 C14,60 30,38 48,50 S66,62 80,46 S94,40 100,52', name: '꿈꾸는 등대 섬', next: '다음 지역 · 거울 호수의 성 →' },
  33: { river: 'M0,52 C16,40 32,62 50,50 S68,38 84,54 S95,58 100,46', name: '거울 호수의 성', next: '다음 지역 · 반딧불 늪 →' },
  34: { river: 'M0,46 C12,58 28,40 46,54 S64,64 78,48 S92,42 100,54', name: '반딧불 늪', next: '다음 지역 · 구름 정원의 시계 →' },
  35: { river: 'M0,50 C14,38 30,58 48,46 S66,36 80,52 S94,56 100,44', name: '구름 정원의 시계', next: '다음 지역 · 산호 등대 해구 →' },
  36: { river: 'M0,54 C14,42 30,62 48,50 S66,40 80,56 S94,60 100,48', name: '산호 등대 해구', next: '다음 지역 · 별빛 사막 기차 →' },
  37: { river: 'M0,48 C16,60 30,40 48,52 S66,62 80,46 S94,40 100,52', name: '별빛 사막 기차', next: '다음 지역 · 거꾸로 흐르는 폭포 →' },
  38: { river: 'M0,50 C12,62 30,38 50,50 S70,62 84,44 S96,40 100,50', name: '거꾸로 흐르는 폭포', next: '다음 지역 · 잠든 거인의 정원 →' },
  39: { river: 'M0,48 C14,36 28,60 48,50 S72,38 86,56 S96,58 100,48', name: '잠든 거인의 정원', next: '다음 지역 · 빛바랜 오르골 마을 →' },
  40: { river: 'M0,52 C16,40 30,62 50,48 S70,36 84,54 S96,60 100,50', name: '빛바랜 오르골 마을', next: '다음 지역 · 별빛 서커스 천막 →' },
  41: { river: 'M0,46 C14,60 30,36 50,50 S70,62 86,42 S96,40 100,50', name: '별빛 서커스 천막', next: '다음 지역 · 비 내리는 우산 숲 →' },
  42: { river: 'M0,54 C18,40 32,60 50,46 S68,38 84,56 S96,52 100,48', name: '비 내리는 우산 숲', next: '다음 지역 · 노을 진 거인 놀이터 →' },
  43: { river: 'M0,48 C16,62 32,38 50,52 S70,60 86,44 S96,46 100,52', name: '노을 진 거인 놀이터', next: '다음 지역 · 꽃잎 열기구 하늘길 →' },
  44: { river: 'M0,50 C18,36 34,60 50,46 S68,34 84,52 S96,58 100,50', name: '꽃잎 열기구 하늘길', next: '다음 지역 · 잠든 용의 보물 창고 →' },
  45: { river: 'M0,52 C16,64 32,40 50,54 S70,62 86,46 S96,44 100,50', name: '잠든 용의 보물 창고', next: '다음 지역 · 별사탕 과자 공장 →' },
  46: { river: 'M0,48 C14,60 30,38 48,52 S68,64 84,48 S96,42 100,52', name: '별사탕 과자 공장', next: '다음 지역 · 꿀벌 왕국의 벌집 성 →' },
  47: { river: 'M0,50 C18,62 30,40 50,50 S70,60 84,46 S96,46 100,52', name: '꿀벌 왕국의 벌집 성', next: '다음 지역 · 태엽 장난감 병정의 다락 →' },
  48: { river: 'M0,54 C16,60 32,44 50,52 S68,58 84,48 S96,46 100,50', name: '태엽 장난감 병정의 다락', next: '다음 지역 · 김 오르는 온천 골짜기 →' },
  49: { river: 'M0,48 C14,40 30,58 48,50 S70,40 86,52 S96,56 100,50', name: '김 오르는 온천 골짜기', next: '다음 지역 · 모래성 바닷가 →' },
  50: { river: 'M0,56 C18,50 34,60 52,52 S72,44 88,54 S97,52 100,50', name: '모래성 바닷가', next: '다음 지역 · 달토끼 떡방아 언덕 →' },
  51: { river: 'M0,50 C16,56 32,42 50,48 S70,58 86,46 S96,48 100,50', name: '달토끼 떡방아 언덕', next: '다음 지역 · 구름 양털 목장 →' },
  52: { river: 'M0,52 C18,46 34,58 52,50 S70,44 86,54 S96,52 100,50', name: '구름 양털 목장', next: '다음 지역 · 도자기 가마 마을 →' },
  53: { river: 'M0,48 C16,56 36,44 52,52 S74,58 88,48 S96,50 100,52', name: '도자기 가마 마을', next: '다음 지역 · 팽이 도는 장날 마당 →' },
  54: { river: 'M0,50 C14,44 32,56 50,48 S72,42 86,52 S96,50 100,48', name: '팽이 도는 장날 마당', next: '다음 지역 · 연꽃 징검다리 연못 →' },
  55: { river: 'M0,54 C16,48 34,58 50,50 S70,44 84,52 S96,54 100,50', name: '연꽃 징검다리 연못', next: '다음 지역 · 비눗방울 빨래터 →' },
  56: { river: 'M0,50 C16,56 34,46 50,52 S70,58 86,50 S96,48 100,52', name: '비눗방울 빨래터', next: '다음 지역 · 대숲 바람 소리 길 →' },
  57: { river: 'M0,48 C18,54 34,44 52,50 S72,56 86,48 S96,50 100,50', name: '대숲 바람 소리 길', next: '다음 지역 · 계단식 녹차 밭 →' },
  58: { river: 'M0,52 C16,46 32,56 50,50 S70,44 86,52 S96,50 100,48', name: '계단식 녹차 밭', next: '다음 지역 · 고추잠자리 단풍 들판 →' },
  59: { river: 'M0,46 C20,52 36,42 54,48 S74,56 88,48 S96,46 100,50', name: '고추잠자리 단풍 들판', next: '다음 지역 · 눈썰매 타는 언덕 →' },
  60: { river: 'M0,50 C18,44 36,54 52,48 S72,42 88,50 S96,52 100,48', name: '눈썰매 타는 언덕', next: '다음 지역 · 얼음 낚시 호수 →' },
  61: { river: 'M0,48 C20,56 36,46 52,52 S72,46 88,52 S96,50 100,50', name: '얼음 낚시 호수', next: '다음 지역 · 벚꽃 흩날리는 강둑 →' },
  62: { river: 'M0,52 C18,46 34,56 52,50 S70,44 86,52 S96,48 100,50', name: '벚꽃 흩날리는 강둑', next: '다음 지역 · 여름밤 수박 원두막 →' },
  63: { river: 'M0,50 C20,44 36,54 52,48 S72,54 88,46 S96,50 100,50', name: '여름밤 수박 원두막', next: '다음 지역 · 가을 운동회 운동장 →' },
  64: { river: 'M0,50 C18,56 34,44 50,50 S70,44 86,54 S96,50 100,50', name: '가을 운동회 운동장', next: '다음 지역 · 감나무 마을 까치밥 →' },
  65: { river: 'M0,50 C16,44 32,56 50,50 S68,44 84,54 S96,48 100,50', name: '감나무 마을 까치밥', next: '다음 지역 · 눈 내리는 우체국 언덕 →' },
  66: { river: 'M0,50 C18,46 30,56 48,50 S66,44 82,54 S94,50 100,50', name: '눈 내리는 우체국 언덕', next: '다음 지역 · 동지 팥죽 끓는 부엌 →' },
  67: { river: 'M0,50 C14,56 30,44 48,50 S66,56 82,46 S94,50 100,50', name: '동지 팥죽 끓는 부엌', next: '다음 지역 · 설날 연날리기 강둑 →' },
  68: { river: 'M0,48 C16,40 32,58 50,48 S70,40 84,54 S96,48 100,50', name: '설날 연날리기 강둑', next: '다음 지역 · 정월 대보름 쥐불놀이 들판 →' },
  69: { river: 'M0,52 C18,44 34,58 52,50 S72,42 86,52 S96,50 100,48', name: '정월 대보름 쥐불놀이 들판', next: '다음 지역 · 봄비 내리는 모내기 논 →' },
  70: { river: 'M0,50 C12,58 28,42 46,52 S68,58 82,46 S94,52 100,50', name: '봄비 내리는 모내기 논', next: '다음 지역 · 단오 그네 뛰는 창포 마을 →' },
  71: { river: 'M0,46 C14,54 30,40 48,50 S68,56 84,44 S96,50 100,52', name: '단오 그네 뛰는 창포 마을', next: '다음 지역 · 칠석 오작교 은하수 강 →' },
  72: { river: 'M0,48 C16,56 32,40 50,50 S70,58 86,44 S96,50 100,48', name: '칠석 오작교 은하수 강', next: '다음 지역 · 백중 호미씻이 잔치 마당 →' },
  73: { river: 'M0,52 C14,44 30,58 48,50 S68,42 84,54 S96,48 100,52', name: '백중 호미씻이 잔치 마당', next: '다음 지역 · 추석 보름달 강강술래 언덕 →' },
  74: { river: 'M0,50 C18,40 34,58 50,48 S72,40 86,52 S96,46 100,50', name: '추석 보름달 강강술래 언덕', next: '다음 지역 · 상강 서리 내린 국화 정원 →' },
  75: { river: 'M0,46 C16,54 30,42 48,52 S70,44 84,50 S96,56 100,46', name: '상강 서리 내린 국화 정원', next: '다음 지역 · 입동 김장하는 장독대 →' },
  76: { river: 'M0,50 C14,58 32,42 50,52 S68,58 84,46 S96,52 100,50', name: '입동 김장하는 장독대', next: '다음 지역 · 소설 첫눈 오는 기와 골목 →' },
  77: { river: 'M0,48 C18,56 34,44 50,50 S70,56 86,46 S96,50 100,48', name: '소설 첫눈 오는 기와 골목', next: '다음 지역 · 대설 군고구마 익는 장터 →' },
  78: { river: 'M0,50 C16,44 34,56 52,48 S72,42 88,52 S96,48 100,50', name: '대설 군고구마 익는 장터', next: '다음 지역 · 소한 글 읽는 서당 →' },
  79: { river: 'M0,46 C20,52 36,42 52,50 S74,56 88,46 S96,48 100,46', name: '소한 글 읽는 서당', next: '다음 지역 · 대한 얼음 축제 열린 강가 →' },
  80: { river: 'M0,50 C18,44 36,54 52,48 S72,42 88,50 S96,52 100,50', name: '대한 얼음 축제 열린 강가', next: '다음 지역 · 입춘 대길 붙이는 한옥 대문 →' },
  81: { river: 'M0,48 C18,54 34,44 52,50 S72,56 88,46 S96,50 100,48', name: '입춘 대길 붙이는 한옥 대문', next: '다음 지역 · 우수 얼음 풀리는 개울 →' },
  82: { river: 'M0,46 C16,54 34,42 50,50 S70,58 86,46 S96,48 100,46', name: '우수 얼음 풀리는 개울', next: '다음 지역 · 경칩 개구리 깨는 논두렁 →' },
  83: { river: 'M0,50 C14,44 30,56 48,48 S68,42 84,52 S96,50 100,48', name: '경칩 개구리 깨는 논두렁', next: '다음 지역 · 춘분 해와 달이 반반인 마당 →' },
  84: { river: 'M0,48 C18,40 32,56 50,48 S66,40 82,50 S96,46 100,48', name: '춘분 해와 달이 반반인 마당', next: '다음 지역 · 청명 버들피리 부는 들판 →' },
  85: { river: 'M0,44 C16,52 30,40 48,50 S68,56 84,44 S96,48 100,46', name: '청명 버들피리 부는 들판', next: '다음 지역 · 곡우 봄비 머금은 차밭 →' },
  86: { river: 'M0,52 C16,44 32,54 50,46 S68,52 84,44 S96,48 100,46', name: '곡우 봄비 머금은 차밭', next: '다음 지역 · 입하 이팝꽃 흐드러진 고갯길 →' },
  87: { river: 'M0,46 C14,54 30,42 46,52 S64,58 80,46 S94,48 100,50', name: '입하 이팝꽃 흐드러진 고갯길', next: '다음 지역 · 소만 보리 익는 물레방앗간 →' },
  88: { river: 'M0,48 C16,56 32,44 50,50 S66,56 82,46 S96,50 100,48', name: '소만 보리 익는 물레방앗간', next: '다음 지역 · 망종 모내기 한창인 들녘 →' },
  89: { river: 'M0,50 C18,42 34,54 50,46 S70,40 86,50 S96,48 100,48', name: '망종 모내기 한창인 들녘', next: '다음 지역 · 하지 가장 긴 낮의 해바라기 언덕 →' },
  90: { river: 'M0,48 C16,40 32,52 50,44 S70,38 86,48 S96,46 100,46', name: '하지 가장 긴 낮의 해바라기 언덕', next: '다음 지역 · 소서 장맛비 쏟아지는 처마 밑 →' },
  91: { river: 'M0,50 C14,56 30,44 48,50 S66,58 82,48 S96,50 100,48', name: '소서 장맛비 쏟아지는 처마 밑', next: '다음 지역 · 대서 무더위 피하는 계곡 평상 →' },
  92: { river: 'M0,46 C16,54 32,42 50,50 S68,56 84,46 S96,48 100,50', name: '대서 무더위 피하는 계곡 평상', next: '다음 지역 · 입추 첫 귀뚜라미 우는 툇마루 →' },
  93: { river: 'M0,50 C16,42 32,54 50,46 S68,42 84,50 S96,48 100,48', name: '입추 첫 귀뚜라미 우는 툇마루', next: '다음 지역 · 처서 모기 입 비뚤어지는 마당 →' },
  94: { river: 'M0,48 C14,40 30,52 48,44 S66,52 82,42 S96,46 100,46', name: '처서 모기 입 비뚤어지는 마당', next: '다음 지역 · 백로 이슬 맺힌 포도밭 →' },
  95: { river: 'M0,44 C16,52 30,40 48,48 S68,40 84,50 S96,44 100,44', name: '백로 이슬 맺힌 포도밭', next: '다음 지역 · 추분 낮과 밤이 같은 메밀꽃 들판 →' },
  96: { river: 'M0,50 C14,42 28,54 46,46 S64,40 80,50 S94,46 100,44', name: '추분 낮과 밤이 같은 메밀꽃 들판', next: '다음 지역 · 한로 국화 향 그윽한 장독대 (곧 열려요)' },
};
function renderWorld(){
  const AM = MAPS.map((m, i) => ({ m, i })).filter(o => o.m.act === selAct); const art = ACT_ART[selAct] || ACT_ART[1];
  const pts = AM.map(o => [o.m.x, o.m.y]);
  const seg = AM.slice(1).map((o, k) => { const m = o.m; const a = AM[k].m; const done = !!(save.stars[a.id] || [])[0]; return `<line x1="${a.x}" y1="${a.y}" x2="${m.x}" y2="${m.y}" class="${done ? 'done' : ''}"/>`; }).join('');
  const nodes = AM.map(({ m, i }) => {
    const st = save.stars[m.id] || [false, false, false]; const open = mapOpen(i);
    return `<button class="node ${open ? '' : 'lock'} ${st[0] ? 'clear' : ''} ${m.boss ? 'boss' : ''} ${i === selMap ? 'on' : ''}" data-i="${i}">
      <span class="pin">${m.boss ? '👑' : open ? m.id.split('-')[1] : '🔒'}</span><span class="nst">${st.map(x => x ? '★' : '☆').join('')}</span></button>`;
  }).join('');
  $('world').innerHTML = `
    <div class="w-top glass">
      <div class="w-acts">${ACTS.map(a => { const op = actOpen(a.id); return `<button class="act ${op ? 'open' : 'lock'} ${a.id === selAct ? 'on' : ''}" data-act="${a.id}" style="--c:${a.color}" title="${a.desc}"><b>${a.name}</b><small>${op ? `별 ${actStars(a.id)}/${actMax(a.id)}` : a.open ? '🔒 앞 막 보스를 이기면 열려요' : '🔒 곧 열려요'}</small></button>`; }).join('')}</div>
      <div class="w-res"><span title="잿가루: 장비 강화·승급에 써요">💠 ${fmt(save.ash)}</span><span title="문장석: 영웅 승급에 써요">🔶 ${fmt(save.stone)}</span><button class="chip" id="wTeam">🛡️ 원정대</button><button class="chip" id="wDex">📖 도감</button><button class="chip" id="wAch">🏅 업적 ${Object.keys(save.ach).length}/${ACH.length}</button><button class="chip" id="wRank">🏆 랭킹</button></div>
    </div>
    <div class="w-body">
      <div class="w-map act${selAct}">
        <div class="w-name">${art.name}</div>
        <div class="w-next">${art.next}<small>${actOpen(selAct + 1) ? '열렸어요' : '곧 열려요'}</small></div>
      </div>
      <div class="w-side glass" id="wSide"></div>
    </div>
    <div class="w-labels">${nodes}</div>`;
  const sig = selAct + ':' + AM.map(o => nodeState(o.i)).join('');
  if(builtAct !== selAct || builtSig !== sig){ buildWorld(selAct, AM.map(o => ({ x: o.m.x, y: o.m.y, boss: o.m.boss, state: nodeState(o.i) })), art); builtAct = selAct; builtSig = sig; }
  selectNode(AM.findIndex(o => o.i === selMap)); W.idx = AM.map(o => o.i);
  $('world').querySelectorAll('.node').forEach(b => b.onclick = () => { const i = +b.dataset.i; if(!mapOpen(i)){ sfx.click(); toast('앞 전장을 이기면 열려요'); return; } selMap = i; sfx.click(); renderWorld(); });
  { const wa = $('world').querySelector('.w-acts'), on = wa && wa.querySelector('.act.on'); if(on && wa.scrollWidth > wa.clientWidth) wa.scrollLeft = Math.max(0, on.offsetLeft - wa.offsetLeft - (wa.clientWidth - on.offsetWidth) / 2); }
  $('world').querySelectorAll('.act').forEach(b => b.onclick = () => { const id = +b.dataset.act; if(!actOpen(id)){ sfx.click(); toast(ACTS.find(a => a.id === id).open ? '앞 막의 보스를 이기면 열려요' : '곧 열려요. 꾸준히 업데이트할게요'); return; } selAct = id; const list = MAPS.map((m, i) => ({ m, i })).filter(o => o.m.act === id && mapOpen(o.i)); selMap = list.length ? list[list.length - 1].i : MAPS.findIndex(m => m.act === id); sfx.click(); renderWorld(); });
  $('wTeam').onclick = () => { sfx.click(); openTeam(); };
  if(!window.__hwEsc){ window.__hwEsc = 1; addEventListener('keydown', e => { if(e.key === 'Escape' && winOpen && !$('team').hidden){ winOpen = false; renderTeam(); } }); }
  $('wAch').onclick = () => { sfx.click(); openAch(); };
  $('wDex').onclick = () => { sfx.click(); openCodex(); };
  $('wRank').onclick = () => { sfx.click(); openRank(); };
  renderSide();
}
const nodeState = i => !mapOpen(i) ? 'lock' : (save.stars[MAPS[i].id] || [])[0] ? 'clear' : 'open';
export function stepWorld(dt){
  if($('world').hidden || !W.group) return;
  const narrow = innerWidth <= 980; updateWorld(dt, narrow ? 0 : 340 + 28, narrow ? 0.42 : 0);
  $('world').querySelectorAll('.node').forEach((b, k) => { const p = nodeScreen(k); if(p) b.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -100%)`; });
}
const DECO = (() => { // 지도 장식: 언덕·숲·초소 (그림은 전부 CSS 도형)
  const items = [[8, 30, 't'], [11, 36, 't'], [20, 82, 't'], [33, 40, 'm'], [40, 30, 'm'], [44, 84, 't'], [52, 30, 't'], [62, 82, 't'], [70, 26, 'm'], [74, 80, 't'], [86, 66, 'm'], [96, 50, 't'], [30, 20, 't'], [60, 52, 'h'], [16, 50, 'h'], [88, 12, 'c']];
  return items.map(([x, y, k]) => `<i class="dc ${k}" style="left:${x}%;top:${y}%"></i>`).join('');
})();
function renderSide(){
  const m = MAPS[selMap]; const st = save.stars[m.id] || [false, false, false];
  const avg = Math.round(save.party.reduce((a, id) => a + heroLv(id), 0) / Math.max(1, save.party.length));
  const join = m.reward && m.reward.hero && !save.unlocked.includes(m.reward.hero) ? HEROES.find(h => h.id === m.reward.hero) : null;
  $('wSide').innerHTML = `
    <small class="kicker">${m.act}막 ${m.id.split('-')[1]}번째 전장${m.boss ? ' · 보스' : ''}${m.wind !== undefined ? ' · 🌬️ 모래 폭풍' : ''}</small>
    <h2>${m.name.split(' · ')[1]}</h2>
    <p class="story">${m.story}</p>
    <div class="goal">🎯 ${m.goal}</div>
    <div class="lvline"><span>적 레벨 ${m.lv}</span><span class="${avg + 1 < m.lv ? 'warn' : ''}">원정대 평균 Lv ${avg}</span></div>
    <ul class="sgoals">${m.stars.map((s, i) => `<li class="${st[i] ? 'on' : ''}">${st[i] ? '★' : '☆'} ${s}</li>`).join('')}</ul>
    <div class="rew"><b>보상</b><span>경험치 ${50 + m.lv * 22}+</span><span>💠 ${10 + m.lv * 4}${st[0] ? '' : ' (+20 첫 승리)'}</span><span>장비 ${1 + (st[0] ? 0 : 1)}~${3 + (m.boss ? 1 : 0)}개</span><span>🔶 1~${st[0] ? 2 : 3 + (m.boss ? 3 : 0)}</span>${join ? `<span class="join">${join.icon} ${join.name} 합류</span>` : ''}</div>
    <div class="tipline">💡 ${m.tip}</div>
    <div class="pmini">${save.party.map((id, i) => { const h = HEROES.find(x => x.id === id); return `<span style="--cc:${CRESTS[h.crest].color}">${i === 0 ? '<em>리더</em>' : ''}${porImg(id)}<b>${h.name}</b><small>Lv ${heroLv(id)} ${'★'.repeat(save.heroes[id].star || 1)}</small></span>`; }).join('')}</div>
    <div class="w-btns"><button class="btn" id="wParty">원정대 · 장비</button><button class="btn primary big" id="wGo">출정</button></div>`;
  $('wParty').onclick = () => { sfx.click(); openTeam(); };
  $('wGo').onclick = () => { sfx.skill(); hideAll(); cb.startBattle(selMap); };
}

/* ---------- 원정대: 편성 + 장비 + 3D 미리보기 ---------- */
let selHero = null, selSlot = 'weapon', selItem = null, winOpen = false, winTab = 'gear';
export function openTeam(hid){
  hideAll(); $('team').hidden = false;
  selHero = hid || selHero || save.party[0]; selItem = null; winOpen = !!hid;
  renderTeam(); startPreview();
}
function renderTeam(){
  const P = save.party; const h = HEROES.find(x => x.id === selHero); const p = save.heroes[h.id];
  const st = G.heroStats(h, p, G.gearOf(save, h.id)); const sks = G.heroSkills(h, p);
  const cnt = {}; P.forEach(id => { const x = HEROES.find(y => y.id === id); cnt[x.crest] = (cnt[x.crest] || 0) + 1; });
  const L = HEROES.find(x => x.id === P[0]);
  const joinAt = id => { const m = MAPS.find(m => m.reward && m.reward.hero === id); return m ? `${m.act}막 ${m.name.split(' · ')[1]} 승리 후 합류` : ''; };
  $('team').innerHTML = `
    <div class="t-head glass"><button class="chip" id="tBack">← 세계 지도</button><b>원정대</b><button class="chip" id="tDex">📖 적 도감</button><span class="w-res"><span>💠 ${fmt(save.ash)}</span><span>🔶 ${fmt(save.stone)}</span></span></div>
    <div class="t-body">
      <div class="t-list glass">
        <div class="ph"><b>편성</b><small>4명까지 · 맨 앞이 리더. 얼굴을 누르면 영웅 창이 열려요.</small></div>
        <div class="party-row">${[0, 1, 2, 3].map(i => { const x = HEROES.find(y => y.id === P[i]); return x ? `<button class="pslot" data-i="${i}" style="--cc:${CRESTS[x.crest].color};--sc:${G.STAR_COL[(save.heroes[x.id].star || 1) - 1]}">${i === 0 ? '<em>리더</em>' : ''}${porImg(x.id, false, 'big')}<b>${x.name}</b><small class="ps-meta"><i>${'★'.repeat(save.heroes[x.id].star || 1)}</i> Lv ${heroLv(x.id)}</small></button>` : '<div class="pslot empty">빈 자리</div>'; }).join('')}</div>
        <div class="ph ph2"><b>영웅</b><small>${save.unlocked.length}/${HEROES.length} 합류 · 얼굴을 누르면 장비·스킬 창, 버튼으로 편성</small></div>
        <div class="hgrid">${HEROES.map(x => { const own = save.unlocked.includes(x.id); const i = P.indexOf(x.id); const C = CRESTS[x.crest]; const hp = save.heroes[x.id]; const st = hp.star || 1;
          return `<div class="hcard hrow ${x.id === selHero ? 'sel' : ''} ${own ? '' : 'lock'} ${i >= 0 ? 'inp' : ''}" data-id="${x.id}" style="--cc:${C.color};--sc:${G.STAR_COL[st - 1]}">
            <div class="hc-face">${porImg(x.id, false, 'card')}${own ? '' : '<i class="hc-lock">🔒</i>'}${i >= 0 ? `<em class="hc-no">${i === 0 ? '리더' : i + 1}</em>` : ''}<span class="hc-crest">${C.icon}</span></div>
            <b>${x.name}</b><small class="hc-cls">${x.cls}</small>
            ${own ? `<span class="hc-meta"><i class="stars">${'★'.repeat(st)}</i> Lv ${heroLv(x.id)}</span><button class="chip ${i >= 0 ? 'on' : ''}" data-tog="${x.id}">${i === 0 ? '리더' : i > 0 ? '빼기' : '편성'}</button>` : `<small class="hc-join">${joinAt(x.id)}</small>`}
          </div>`; }).join('')}</div>
        <div class="synergy">${Object.entries(CRESTS).map(([k, C]) => { const n = cnt[k] || 0; const lv = n >= 4 ? 4 : n >= 2 ? 2 : 0; return `<div class="syn ${lv ? 'on' : ''}" style="--c:${C.color}"><b>${C.icon} ${C.name} ${n}/2</b><small>${lv ? (lv === 4 ? C.four : C.two) : C.two}</small></div>`; }).join('')}</div>
        <div class="leader-info">${L ? `리더 효과 · ${L.lead.name}: ${L.lead.desc}` : '리더를 골라 주세요'}</div>
        ${(() => { const av = DUOS.filter(d => d.pair.every(x => save.unlocked.includes(x))); const on = av.filter(d => d.pair.every(x => P.includes(x))); return av.length ? `<details class="duos-d"><summary>🤝 합동 효과 <b>${on.length}</b>개 켜짐 <small>· 알고 있는 ${av.length}개 보기</small></summary><div class="duos">${av.map(d => { const o = d.pair.every(x => P.includes(x)); return `<span class="duo ${o ? 'on' : ''}" title="${d.desc}">${d.pair.map(x => HEROES.find(h => h.id === x).icon).join('')} <b>${d.name}</b> <small>${d.desc}</small></span>`; }).join('')}</div></details>${on.length ? `<div class="duo-on">${on.map(d => `<span class="duo on">${d.pair.map(x => HEROES.find(h => h.id === x).icon).join('')} <b>${d.name}</b> <small>${d.desc}</small></span>`).join('')}</div>` : ''}` : '<small class="sp">영웅이 늘면 두 영웅이 함께 갈 때 켜지는 합동 효과가 생겨요</small>'; })()}
      </div>
    </div>
    ${winOpen ? `<div class="hwin" id="hwin"><div class="hw-dim" id="hwDim"></div>
      <div class="hw-panel glass" style="--cc:${CRESTS[h.crest].color}">
        <div class="hw-head"><button class="chip" id="hwPrev" title="이전 영웅">‹</button><span class="hw-face">${porImg(h.id, false, 'card')}</span><div class="hw-tt"><b>${h.icon} ${h.name}</b><small>${h.cls} · ${h.role}</small></div>${hwPartyBtns(h)}<button class="chip" id="hwNext" title="다음 영웅">›</button><button class="chip hw-x" id="hwClose" title="닫기">✕</button></div>
        <div class="hw-body">
          <div class="t-pv">
            <canvas id="pv"></canvas>
            <div class="pv-grade" style="--sc:${G.STAR_COL[p.star - 1]}"><span class="gstars">${'★'.repeat(p.star)}<i>${'★'.repeat(G.STAR_MAX - p.star)}</i></span><b>${G.STAR_NAME[p.star - 1]} 등급</b><small>최고 Lv ${G.lvCap(p.star)}</small>${promoteBtn(p)}</div>
            <div class="pv-lv"><span>Lv ${p.lv}${p.lv >= G.lvCap(p.star) ? ' (최고)' : ''}</span><div class="bar"><i style="width:${Math.min(100, p.xp / G.xpNeed(p.lv) * 100)}%"></i></div><small>${fmt(p.xp)} / ${fmt(G.xpNeed(p.lv))}</small></div>
            <div class="pv-stats"><span>체력 <b>${st.hp}</b></span><span>공격 <b>${st.atk}</b></span><span>방어 <b>${st.def}</b></span><span>속도 <b>${st.spd}</b></span><span>이동 <b>${st.mov}</b></span>${st.elem ? `<span>원소 <b>+${Math.round(st.elem * 100)}%</b></span>` : ''}${st.chainB ? `<span>연계 <b>+${Math.round(st.chainB * 100)}%p</b></span>` : ''}${st.backB ? `<span>등 뒤 <b>+${Math.round(st.backB * 100)}%</b></span>` : ''}${st.healB ? `<span>회복 <b>+${st.healB}</b></span>` : ''}<span class="pw">전투력 <b>${fmt(st.power)}</b></span></div>
          </div>
          <div class="hw-side">
            <div class="hw-tabs">${[['gear', '🛡️ 장비'], ['skill', '✨ 스킬'], ['info', '📜 정보']].map(([k, n]) => `<button class="hw-tab ${winTab === k ? 'on' : ''}" data-tab="${k}">${n}${k === 'skill' && G.skillPoints(p) > 0 ? ` <em>${G.skillPoints(p)}</em>` : ''}</button>`).join('')}</div>
            <div class="hw-pane t-gear" ${winTab === 'gear' ? '' : 'hidden'}>${setRow(h)}
        <div class="slots">${G.SLOTS.map(s => { const it = G.gearOf(save, h.id)[G.SLOTS.indexOf(s)]; const T = it ? G.TIERS[it.tier] : null;
          return `<button class="slot ${selSlot === s.id ? 'on' : ''}" data-s="${s.id}" style="--t:${T ? T.color : '#C7C7CC'}"><span class="si">${it ? icoImg(it, s.icon) : `<i class="si-e">${s.icon}</i>`}</span><div><small>${s.name}</small><b>${it ? G.itemName(it) : '비어 있음'}</b></div></button>`; }).join('')}</div>
        <div id="itemBox" class="itembox"></div>
        <div class="bag-h"><b>가방 · ${G.SLOTS.find(s => s.id === selSlot).name}</b><small>입을 수 있는 장비만 보여요</small></div>
        <div class="bag">${bagFor(h).map(it => { const T = G.TIERS[it.tier]; const who = wornBy(it.uid);
          return `<button class="bi ${selItem === it.uid ? 'on' : ''} ${it.ex ? 'ex' : ''}" data-u="${it.uid}" style="--t:${T.color}${it.set ? `;--set:${G.SETS[it.set].color}` : ''}">${icoImg(it)}<span class="bt"><b>${G.itemName(it)}</b><small>${T.name}${it.set ? ` · <span class="setn">${G.SETS[it.set].name}</span>` : ''}${it.ex ? ' · <span class="exn">전용</span>' : ''} · 전투력 ${G.itemPower(it)}${who ? ` · ${HEROES.find(x => x.id === who).name} 착용` : ''}</small></span></button>`; }).join('') || '<div class="empty">이 칸에 맞는 장비가 없어요. 전투에서 얻어요.</div>'}</div>
            </div>
            <div class="hw-pane" ${winTab === 'skill' ? '' : 'hidden'}><div class="pv-sk2">${h.skills.map((id, i) => skillCard(h, p, id, i)).join('')}<div class="sp">갈래 점수 <b>${G.skillPoints(p)}</b> · Lv 4마다, 승급마다 1점${Object.keys(p.br).some(k => p.br[k].length) ? ` <button class="chip" id="respec">갈래 되돌리기 💠${G.RESPEC_ASH}</button>` : ''}</div></div></div>
            <div class="hw-pane hw-info" ${winTab === 'info' ? '' : 'hidden'}>${heroInfo(h)}</div>
          </div>
        </div>
      </div></div>` : ''}
`;
  $('tBack').onclick = () => { sfx.click(); openWorld(); };
  $('tDex').onclick = () => { sfx.click(); openCodex(); };
  const openWin = id => { if(selHero !== id){ selHero = id; selItem = null; } winOpen = true; sfx.click(); renderTeam(); refreshPreview(); };
  $('team').querySelectorAll('.pslot[data-i]').forEach(b => b.onclick = () => openWin(P[+b.dataset.i]));
  $('team').querySelectorAll('.hrow').forEach(r => r.onclick = e => {
    const id = r.dataset.id; if(!save.unlocked.includes(id)){ toast(joinAt(id)); return; }
    if(e.target.dataset.tog){ togParty(id); sfx.click(); renderTeam(); return; }
    openWin(id);
  });
  if(winOpen){
    const own = HEROES.filter(x => save.unlocked.includes(x.id)).map(x => x.id);
    const step = d => { const i = own.indexOf(selHero); selHero = own[(i + d + own.length) % own.length]; selItem = null; sfx.click(); renderTeam(); refreshPreview(); };
    $('hwPrev').onclick = () => step(-1); $('hwNext').onclick = () => step(1);
    $('hwClose').onclick = $('hwDim').onclick = () => { winOpen = false; sfx.click(); renderTeam(); };
    $('team').querySelectorAll('.hw-tab').forEach(b => b.onclick = () => { winTab = b.dataset.tab; sfx.click(); renderTeam(); });
    if($('hwLead')) $('hwLead').onclick = () => { const i = P.indexOf(h.id); P.splice(i, 1); P.unshift(h.id); persist(); sfx.click(); toast(`${h.name}이(가) 리더가 됐어요`); renderTeam(); };
    if($('hwTog')) $('hwTog').onclick = () => { togParty(h.id); sfx.click(); renderTeam(); };
  }
  if($('respec')) $('respec').onclick = () => { if(save.ash < G.RESPEC_ASH){ toast(`잿가루 ${G.RESPEC_ASH - save.ash}이(가) 모자라요`); return; } save.ash -= G.RESPEC_ASH; p.br = {}; persist(); sfx.click(); toast('갈래 점수를 모두 돌려받았어요. 새 길을 골라 보세요'); renderTeam(); };
  $('team').querySelectorAll('[data-br]').forEach(b => b.onclick = () => { const [sid, t, bid] = b.dataset.br.split(':'); const cur = p.br[sid] || []; if(+t !== cur.length) return; if(G.skillPoints(p) <= 0){ toast('갈래 점수가 없어요. Lv 4마다, 승급마다 1점 받아요'); return; } p.br[sid] = cur.concat(bid); persist(); sfx.bless(); checkAch().forEach(achToast); renderTeam(); if(pv.ch){ play(pv.ch, 'Spellcast_Raise', { loop: false }); pv.cheerT = 1.2; } });
  if($('promote')) $('promote').onclick = () => doPromote(h, p);
  $('team').querySelectorAll('.slot').forEach(b => b.onclick = () => { selSlot = b.dataset.s; selItem = (save.heroes[selHero].eq || {})[selSlot] || null; sfx.click(); renderTeam(); });
  $('team').querySelectorAll('.bi').forEach(b => b.onclick = () => { selItem = b.dataset.u; sfx.click(); renderTeam(); });
  renderItemBox(h);
  if(pv.r) pv.r.domElement !== $('pv') && attachPreviewCanvas();
}
function togParty(id){ const P = save.party; const i = P.indexOf(id); if(i >= 0){ if(P.length > 1) P.splice(i, 1); else toast('한 명은 꼭 있어야 해요'); } else if(P.length < 4) P.push(id); else toast('4명까지 갈 수 있어요. 한 명을 빼 주세요'); persist(); }
function hwPartyBtns(h){
  const i = save.party.indexOf(h.id);
  return `<span class="hw-pb">${i > 0 ? '<button class="chip" id="hwLead">👑 리더로</button>' : i === 0 ? '<span class="chip on">👑 리더</span>' : ''}<button class="chip ${i >= 0 ? 'on' : ''}" id="hwTog">${i >= 0 ? '편성에서 빼기' : '편성하기'}</button></span>`;
}
function heroInfo(h){
  const C = CRESTS[h.crest]; const duos = DUOS.filter(d => d.pair.includes(h.id));
  const m = MAPS.find(m => m.reward && m.reward.hero === h.id);
  return `<p class="pv-bio">${h.bio}</p>
    <div class="hi-row"><b>리더 효과 · ${h.lead.name}</b><small>${h.lead.desc}</small></div>
    <div class="hi-row" style="--c:${C.color}"><b>${C.icon} 문장 · ${C.name}</b><small>2명: ${C.two}<br>4명: ${C.four}</small></div>
    ${duos.length ? `<div class="hi-row"><b>🤝 합동 효과</b>${duos.map(d => `<small>${d.pair.map(x => HEROES.find(y => y.id === x).icon).join('')} <b>${d.name}</b> · ${d.desc}${d.pair.every(x => save.unlocked.includes(x)) ? '' : ' (짝 영웅 아직 없음)'}</small>`).join('')}</div>` : ''}
    ${m ? `<div class="hi-row"><b>합류</b><small>${m.act}막 ${m.name}</small></div>` : ''}`;
}
function setRow(h){
  const gear = G.gearOf(save, h.id); const c = G.setCount(gear); const ex = gear.find(it => it && it.ex === h.id);
  const sets = Object.keys(c).map(id => { const S = G.SETS[id]; const n = c[id]; return `<span class="setb ${n >= 2 ? 'on' : ''}" style="--set:${S.color}"><b>${S.name} ${n}/4</b><small>${n >= 2 ? '✓' : '·'} 2: ${S.twoT} &nbsp;${n >= 4 ? '✓' : '·'} 4: ${S.fourT}</small></span>`; }).join('');
  const e = G.EXCL[h.id]; const exs = `<span class="setb ex ${ex ? 'on' : ''}" style="--set:#${e.hex.toString(16).padStart(6, '0')}"><b>전용 · ${e.name}</b><small>${ex ? '✓ ' : '보스 첫 승리·전설 장비로 얻어요 · '}${e.t}</small></span>`;
  return `<div class="setrow">${sets}${exs}</div>`;
}
function skillCard(h, p, id, i){
  const sk = SKILLS[id]; const open = G.skillOpen(p, i); const pick = G.branchPicked(p, id); const pts = G.skillPoints(p);
  const tree = open ? `<div class="brtree">${G.BR_TIERS.map((tn, t) => { const opts = G.branchOpts(sk, t); const chosen = pick[t]; const avail = t === pick.length;
    return `<div class="brrow ${chosen ? 'done' : avail ? 'next' : 'far'}"><span class="brt">${tn}</span>${opts.map(o => `<button class="brc ${chosen === o.id ? 'on' : ''} ${chosen && chosen !== o.id ? 'off' : ''}" ${avail && pts > 0 ? `data-br="${id}:${t}:${o.id}"` : 'disabled'} title="${o.d}"><i>${o.icon}</i><b>${o.name}</b><small>${o.d}</small></button>`).join('')}</div>`; }).join('')}</div>` : '';
  return `<div class="skc ${open ? '' : 'lock'} ${sk.ult ? 'ult' : ''}" title="${sk.desc}"><span class="si">${sk.icon}</span><div><b>${sk.name} <small>${['기본기', '기술', '필살기'][i]} · ${rangeText(sk)}${sk.cd ? ` · 대기 ${sk.cd}턴` : ''}</small></b><small>${open ? sk.desc : G.gateText(G.SKILL_GATE[i])}</small>${tree}</div></div>`;
}
function promoteBtn(p){
  if(p.star >= G.STAR_MAX) return '<span class="maxst">최고 등급</span>';
  const c = G.promoteCost(p.star); const ready = p.lv >= G.lvCap(p.star);
  return `<button class="btn ${ready ? 'primary' : ''}" id="promote" ${ready ? '' : 'disabled'} title="${ready ? '' : `Lv ${G.lvCap(p.star)}이 되면 승급할 수 있어요`}">★${p.star + 1} 승급 · 💠${c.ash} 🔶${c.stone}</button>`;
}
function doPromote(h, p){
  const c = G.promoteCost(p.star);
  if(p.lv < G.lvCap(p.star)){ toast(`Lv ${G.lvCap(p.star)}이 되면 승급할 수 있어요`); return; }
  if(save.ash < c.ash || save.stone < c.stone){ toast(`${save.ash < c.ash ? `잿가루 ${c.ash - save.ash}` : ''}${save.ash < c.ash && save.stone < c.stone ? ', ' : ''}${save.stone < c.stone ? `문장석 ${c.stone - save.stone}` : ''}이(가) 모자라요`); return; }
  save.ash -= c.ash; save.stone -= c.stone; p.star++; persist();
  sfx.legend ? sfx.legend() : sfx.clear();
  const ult = p.star === 2 ? SKILLS[h.skills[2]] : null;
  toast(`${h.name} ★${p.star} ${G.STAR_NAME[p.star - 1]} 등급!${ult ? ` 필살기 ${ult.name}을 배웠어요` : ''} 최고 레벨 ${G.lvCap(p.star)}`);
  checkAch().forEach(achToast); renderTeam(); refreshPreview(true); promoFx();
}
function promoFx(){ const e = document.createElement('div'); e.className = 'promo-fx'; $('team').querySelector('.t-pv').appendChild(e); setTimeout(() => e.remove(), 1600); }
const wornBy = uid => Object.keys(save.heroes).find(id => Object.values(save.heroes[id].eq || {}).includes(uid));
function bagFor(h){ return save.bag.filter(it => it.slot === selSlot && G.canWear(h, it)).sort((a, b) => b.tier - a.tier || G.itemPower(b) - G.itemPower(a)); }
function renderItemBox(h){
  const it = save.bag.find(i => i.uid === selItem); const box = $('itemBox'); if(!box) return;
  if(!it){ box.innerHTML = '<div class="empty">장비를 고르면 자세히 보여요</div>'; return; }
  const T = G.TIERS[it.tier]; const who = wornBy(it.uid); const mine = who === h.id;
  const cur = G.gearOf(save, h.id)[G.SLOTS.findIndex(s => s.id === it.slot)];
  const diff = cur && cur.uid !== it.uid ? G.itemPower(it) - G.itemPower(cur) : 0;
  const cost = G.upCost(it);
  box.innerHTML = `<div class="ib" style="--t:${T.color}"><div class="ib-top">${icoImg(it)}<div><b>${G.itemName(it)}</b><small>${T.name} · 아이템 레벨 ${it.ilv}${diff ? ` · <span class="${diff > 0 ? 'up' : 'down'}">${diff > 0 ? '▲' : '▼'} ${Math.abs(diff)}</span>` : ''}</small></div></div>
    <ul>${G.itemLines(it).map(l => `<li>${l}</li>`).join('')}</ul>
    <div class="ib-btns">${mine ? '<button class="btn" id="ibOff">벗기</button>' : '<button class="btn primary" id="ibOn">입기</button>'}
    <button class="btn" id="ibUp" ${it.up >= G.MAX_UP ? 'disabled' : ''}>${it.up >= G.MAX_UP ? '강화 끝' : `강화 💠${cost}`}</button>
    ${who ? '' : `<button class="btn ghost" id="ibSalv">분해 💠${T.ash + it.up * 6}</button>`}</div></div>`;
  if($('ibOn')) $('ibOn').onclick = () => { if(who) delete save.heroes[who].eq[it.slot]; save.heroes[h.id].eq[it.slot] = it.uid; persist(); sfx.coin(); renderTeam(); refreshPreview(true); };
  if($('ibOff')) $('ibOff').onclick = () => { delete save.heroes[h.id].eq[it.slot]; persist(); sfx.click(); renderTeam(); refreshPreview(); };
  $('ibUp').onclick = () => { if(it.up >= G.MAX_UP) return; if(save.ash < cost){ toast(`잿가루가 ${cost - save.ash} 모자라요`); return; } save.ash -= cost; it.up++; save.stats.maxUp = Math.max(save.stats.maxUp, it.up); persist(); sfx.bless(); const got = checkAch(); got.forEach(a => achToast(a)); renderTeam(); if(wornBy(it.uid)) refreshPreview(true); };
  if($('ibSalv')) $('ibSalv').onclick = () => { save.ash += T.ash + it.up * 6; save.bag = save.bag.filter(x => x.uid !== it.uid); selItem = null; persist(); sfx.coin(); renderTeam(); };
}

/* 3D 미리보기: 따로 작은 렌더러로 영웅이 입은 그대로 보여 줘요 */
const pv = { r: null, scene: null, cam: null, ch: null, on: false, yaw: 0.5, drag: null };
function startPreview(){
  pv.on = true;
  if(!pv.r){
    pv.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: /rec=1/.test(location.search) });
    pv.r.setPixelRatio(Math.min(2, devicePixelRatio)); pv.r.outputColorSpace = THREE.SRGBColorSpace; pv.r.toneMapping = THREE.ACESFilmicToneMapping; pv.r.shadowMap.enabled = true;
    pv.scene = new THREE.Scene(); pv.cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    pv.scene.add(new THREE.HemisphereLight(0xfff1e0, 0x6b5a4a, 1.6));
    const k = new THREE.DirectionalLight(0xffd7a8, 2.6); k.position.set(3, 6, 4); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); pv.scene.add(k);
    const rim = new THREE.DirectionalLight(0x9cc8ff, 1.8); rim.position.set(-4, 3, -4); pv.scene.add(rim);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.45, 0.25, 6), new THREE.MeshStandardMaterial({ color: 0xa7c486, roughness: 0.9 }));
    base.position.y = -0.125; base.receiveShadow = true; pv.scene.add(base);
    const rimB = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.6, 0.18, 6), new THREE.MeshStandardMaterial({ color: 0x7a5a3f, roughness: 0.8 })); rimB.position.y = -0.3; pv.scene.add(rimB);
    // 무대: 위에서 비추는 조명, 금테, 문장 색 바닥 빛 고리, 뒤 배경 빛, 떠오르는 빛 알갱이
    const spot = new THREE.SpotLight(0xfff2dc, 28, 12, 0.5, 0.6, 1.4); spot.position.set(0.6, 6, 2.2); spot.target.position.set(0, 0.8, 0); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); pv.scene.add(spot, spot.target);
    const trim = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.035, 6, 6), new THREE.MeshStandardMaterial({ color: 0xe8c070, metalness: 0.8, roughness: 0.3, emissive: 0x6a4a10, emissiveIntensity: 0.3 })); trim.rotation.x = Math.PI / 2; trim.rotation.z = Math.PI / 6; trim.position.y = 0.005; pv.scene.add(trim);
    pv.glow = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.15, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending })); pv.glow.rotation.x = -Math.PI / 2; pv.glow.position.y = 0.012; pv.scene.add(pv.glow);
    const bc = document.createElement('canvas'); bc.width = bc.height = 128; const bg = bc.getContext('2d'); const gr = bg.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(.5, 'rgba(255,255,255,.25)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); bg.fillStyle = gr; bg.fillRect(0, 0, 128, 128);
    pv.btex = new THREE.CanvasTexture(bc);
    pv.back = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ map: pv.btex, color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false })); pv.back.position.set(0, 1.4, -1.6); pv.scene.add(pv.back);
    pv.motes = []; for(let i = 0; i < 16; i++){ const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: pv.btex, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); sp.userData = { a: Math.random() * 6.28, r: 0.7 + Math.random() * 0.6, o: Math.random() }; sp.scale.setScalar(0.12); pv.scene.add(sp); pv.motes.push(sp); }
  }
  attachPreviewCanvas(); refreshPreview();
}
function attachPreviewCanvas(){
  const c = $('pv'); if(!c || !pv.r) return;
  c.replaceWith(pv.r.domElement); pv.r.domElement.id = 'pv';
  const el = pv.r.domElement;
  el.onpointerdown = e => { pv.drag = { x: e.clientX, yaw: pv.yaw }; el.setPointerCapture(e.pointerId); };
  el.onpointermove = e => { if(pv.drag) pv.yaw = pv.drag.yaw - (e.clientX - pv.drag.x) * 0.012; };
  el.onpointerup = () => pv.drag = null;
}
function refreshPreview(cheer){
  if(!pv.r) return;
  if(pv.ch){ pv.scene.remove(pv.ch.obj); pv.ch = null; }
  const h = HEROES.find(x => x.id === selHero);
  pv.ch = makeUnit(h.model, { tint: h.tint, look: h.look, gear: gearVisual(h.id), outline: 0x1c2340 });
  pv.ch.ring.visible = false; pv.ch.disc.visible = false;
  pv.scene.add(pv.ch.obj); play(pv.ch, 'Idle');
  { const cc = new THREE.Color(CRESTS[h.crest].color); pv.glow && pv.glow.material.color.copy(cc); pv.back && pv.back.material.color.copy(cc).lerp(new THREE.Color(0xffffff), 0.35); if(pv.motes) for(const m of pv.motes) m.material.color.copy(cc).lerp(new THREE.Color(0xffffff), 0.3); }
  if(cheer){ play(pv.ch, 'Cheer', { loop: false }); pv.cheerT = 1.6; }
}
function stopPreview(){ pv.on = false; }
export function stepPreview(dt, t){
  if(!pv.on || !pv.r || !pv.ch || $('team').hidden) return;
  const el = pv.r.domElement; const w = el.clientWidth, h = el.clientHeight; if(!w || !h) return;
  if(el.width !== Math.round(w * pv.r.getPixelRatio()) || el.height !== Math.round(h * pv.r.getPixelRatio())){ pv.r.setSize(w, h, false); pv.cam.aspect = w / h; pv.cam.updateProjectionMatrix(); }
  if(pv.cheerT > 0){ pv.cheerT -= dt; if(pv.cheerT <= 0) play(pv.ch, 'Idle'); }
  if(!pv.drag) pv.yaw += dt * 0.35;
  pv.ch.mixer.update(dt); pv.ch.obj.rotation.y = pv.yaw;
  const d = 6.2; pv.cam.position.set(0, 2.3, d); pv.cam.lookAt(0, 1.05, 0);
  if(pv.glow){ pv.glow.material.opacity = 0.35 + Math.sin(t * 2.2) * 0.12; pv.glow.rotation.z = t * 0.3; }
  if(pv.motes) for(const m of pv.motes){ const u = m.userData; const k = (t * 0.22 + u.o) % 1; m.position.set(Math.cos(u.a + t * 0.4) * u.r, k * 2.6, Math.sin(u.a + t * 0.4) * u.r * 0.7); m.material.opacity = Math.sin(k * Math.PI) * 0.8; }
  updateGlints(t);
  pv.r.render(pv.scene, pv.cam);
}

/* ---------- 얼굴 초상: 입은 장비 그대로 3D로 찍어 둬요 ---------- */
const por = { r: null, scene: null, cam: null, cache: new Map() };
export function portrait(id, enemy){
  const h = enemy ? ENEMIES[id] : HEROES.find(x => x.id === id); if(!h || !E.models[h.model]) return '';
  const gear = enemy ? null : gearVisual(id);
  const sig = id + (enemy ? ':e' : ':' + JSON.stringify(gear) + (save.heroes[id].star || 1));
  if(por.cache.has(sig)) return por.cache.get(sig);
  if(!por.r){
    por.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); por.r.setSize(192, 192, false); por.r.setPixelRatio(1);
    por.r.outputColorSpace = THREE.SRGBColorSpace; por.r.toneMapping = THREE.ACESFilmicToneMapping;
    por.scene = new THREE.Scene(); por.cam = new THREE.PerspectiveCamera(24, 1, 0.1, 20);
    por.scene.add(new THREE.HemisphereLight(0xfff1e0, 0x6b5a4a, 1.7));
    const k = new THREE.DirectionalLight(0xffd7a8, 2.8); k.position.set(2.5, 3, 4); por.scene.add(k);
    const rim = new THREE.DirectionalLight(0x9cc8ff, 2.2); rim.position.set(-3, 2.5, -2); por.scene.add(rim);
  }
  const ch = makeUnit(h.model, { kit: enemy ? h.kit : null, hide: (h.hide || []).concat(enemy && h.boss && h.model === 'Skeleton_Mage' ? ['Skeleton_Mage_Hat'] : []), tint: h.tint, look: h.look, gear, weapon: enemy ? h.weapon : null, shield: enemy ? h.shieldItem : null, outline: enemy ? 0x2a1418 : 0x1c2340 });
  ch.ring.visible = false; ch.disc.visible = false;
  por.scene.add(ch.obj); play(ch, 'Idle'); ch.mixer.update(0.6); ch.obj.rotation.y = 0.35; ch.obj.updateMatrixWorld(true);
  const head = ch.model.getObjectByName('head'); const hp = new THREE.Vector3(0, 1.5, 0); if(head) head.getWorldPosition(hp);
  const top = hp.y + (enemy ? 0.75 : 1.05), bot = hp.y - 0.55; // 모든 영웅 같은 틀(모자 높이까지)로 찍어 크기를 맞춰요
  const cy = (top + bot) / 2, d = (top - bot) * 0.56 / Math.tan(12 * Math.PI / 180);
  por.cam.position.set(hp.x + d * 0.12, cy + 0.08, hp.z + d); por.cam.lookAt(hp.x, cy, hp.z);
  por.r.render(por.scene, por.cam);
  const url = por.r.domElement.toDataURL('image/png');
  por.scene.remove(ch.obj);
  por.cache.set(sig, url); return url;
}
/* 장비 아이콘: 실제로 입는 3D 부품을 그대로 찍어요(티어·세트·전용 색까지) */
const ico = { r: null, cache: new Map() };
const itemVis = it => { const B = G.itemBase(it); return { slot: it.slot, mesh: B.mesh, gem: B.gem, tier: it.tier, up: it.up || 0, set: it.set, ex: it.ex }; };
export function itemIcon(it){
  if(!it) return ''; const v = itemVis(it); const sig = JSON.stringify(v); if(ico.cache.has(sig)) return ico.cache.get(sig);
  if(!ico.r){
    ico.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); ico.r.setSize(128, 128, false); ico.r.setPixelRatio(1);
    ico.r.outputColorSpace = THREE.SRGBColorSpace; ico.r.toneMapping = THREE.ACESFilmicToneMapping;
    ico.scene = new THREE.Scene(); ico.cam = new THREE.PerspectiveCamera(20, 1, 0.1, 50);
    ico.scene.add(new THREE.HemisphereLight(0xfff4e6, 0x5a4f46, 1.8)); const k = new THREE.DirectionalLight(0xffe2bf, 2.6); k.position.set(2, 3, 4); ico.scene.add(k);
    const rim = new THREE.DirectionalLight(0xa8ccff, 1.8); rim.position.set(-3, 1, -2); ico.scene.add(rim);
  }
  const obj = gearObject(v); if(!obj) return '';
  const g = new THREE.Group(); g.add(obj); obj.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(obj); const sz = box.getSize(new THREE.Vector3());
  // 가장 긴 쪽이 대각선이 되게 눕혀요(무기), 망토·투구는 정면 살짝 돌려서
  if(v.slot === 'weapon' || (v.slot === 'off' && sz.y > sz.x * 1.6)){
    if(sz.z > sz.y && sz.z > sz.x) obj.rotation.x = Math.PI / 2; else if(sz.x > sz.y) obj.rotation.z = Math.PI / 2;
    g.rotation.z = -Math.PI / 4; g.rotation.y = 0.35;
  } else if(v.slot !== 'charm'){ g.rotation.y = v.slot === 'cape' ? Math.PI + 0.5 : 0.5; g.rotation.x = 0.15; }
  else { g.rotation.y = 0.6; g.rotation.x = 0.3; }
  g.updateMatrixWorld(true); box = new THREE.Box3().setFromObject(g); const c = box.getCenter(new THREE.Vector3()); g.position.sub(c);
  const r = box.getSize(new THREE.Vector3()).length() / 2;
  ico.cam.position.set(0, 0, r / Math.tan(10 * Math.PI / 180) * 0.92); ico.cam.lookAt(0, 0, 0);
  ico.scene.add(g); ico.r.render(ico.scene, ico.cam); const url = ico.r.domElement.toDataURL('image/png'); ico.scene.remove(g);
  ico.cache.set(sig, url); return url;
}
export const icoImg = (it, fallback = '') => { const u = itemIcon(it); return u ? `<img class="ico" src="${u}" alt="">` : fallback; };
export const porImg = (id, enemy, cls = '') => { const u = portrait(id, enemy); return u ? `<img class="por ${cls}" src="${u}" alt="">` : (enemy ? ENEMIES[id].icon : HEROES.find(x => x.id === id).icon); };

/* ---------- 업적 · 랭킹 · 알림 ---------- */
export function openModal(html){ $('modal').innerHTML = `<div class="m-card glass">${html}</div>`; $('modal').hidden = false; $('modal').onclick = e => { if(e.target === $('modal')) closeModal(); }; }
export function closeModal(){ $('modal').hidden = true; $('modal').innerHTML = ''; }
/* ---------- 적 도감 ---------- */
const FOE_ACT = (() => { const o = {}; MAPS.forEach(m => (m.rows || []).join('').split('').forEach(ch => { const e = foeAt(m, ch); if(e && !o[e]) o[e] = m.act; })); return o; })();
export function openCodex(){
  sfx.page ? sfx.page() : sfx.click();
  const ids = Object.keys(ENEMIES).filter(id => FOE_ACT[id]).sort((a, b) => FOE_ACT[a] - FOE_ACT[b] || (ENEMIES[a].boss ? 1 : 0) - (ENEMIES[b].boss ? 1 : 0));
  const seen = ids.filter(id => save.foes[id]).length;
  const card = id => { const e = ENEMIES[id], f = save.foes[id], a = ACTS.find(x => x.id === FOE_ACT[id]);
    if(!f) return `<div class="cx unseen ${e.boss ? 'boss' : ''}">${porImg(id, true)}<b>???</b><small class="cx-act">${a ? a.name.split('·')[0].trim() : ''}</small><small>아직 만나지 않았어요</small></div>`;
    const sk = (e.skills || []).map(s => SKILLS[s]).filter(Boolean).map(s => `${s.icon}${s.name}`).join(' · ');
    return `<div class="cx ${e.boss ? 'boss' : ''}" title="${e.phase ? '2단계: ' + e.phase.name + ' — ' + e.phase.sig : ''}">${porImg(id, true)}<b>${e.boss ? '👑 ' : ''}${e.name}</b><small class="cx-act">${a ? a.name.split('·')[0].trim() : ''}</small><span class="cx-st">❤️${e.hp} ⚔️${e.atk} 🛡️${e.def} 👣${e.mov}</span><small>${sk}</small>${e.phase ? `<small>✨ 2단계 「${e.phase.sig}」</small>` : ''}<small>쓰러뜨림 ${fmt(f.k)}</small></div>`; };
  openModal(`<h2>📖 적 도감 <small style="font-size:13px;color:var(--txt-3)">만난 적 ${seen}/${ids.length} · 막마다 새 적이 나와요</small></h2><div class="codex">${ids.map(card).join('')}</div><div class="foot"><button class="btn primary" id="mClose">닫기</button></div>`);
  $('mClose').onclick = closeModal;
}
function openAch(){
  const n = Object.keys(save.ach).length;
  openModal(`<h2>🏅 업적 ${n}/${ACH.length}</h2><div class="achs">${ACH.map(a => `<div class="ach ${save.ach[a.id] ? 'on' : ''}"><span>${save.ach[a.id] ? '🏅' : '🔒'}</span><div><b>${a.n}</b><small>${a.d}</small></div></div>`).join('')}</div><div class="foot"><button class="btn primary" id="mClose">닫기</button></div>`);
  $('mClose').onclick = closeModal;
}
function openRank(){
  openModal(`<h2>🏆 랭킹</h2><p class="lead">전투를 이기면 결과 화면에서 기록을 올릴 수 있어요.</p><div id="rankBoard"></div><div class="foot"><button class="btn primary" id="mClose">닫기</button></div>`);
  $('mClose').onclick = closeModal;
  if(!window.GameRank){ $('rankBoard').innerHTML = '<div class="gr-empty">랭킹을 불러오지 못했어요</div>'; return; }
  GameRank.renderBoard($('rankBoard'), { boards: [{ id: 'score', label: '원정 점수' }, { id: 'week-' + GameRank.weekKey(), label: '이번 주 한 판' }, { id: 'chain', label: '최고 연계' }],
    fmt: row => { const d = row.detail || {}; return { score: row.board === 'chain' ? `${row.score}단` : fmt(row.score), sub: [d.stars !== undefined ? `별 ${d.stars}` : '', d.map ? MAPS.find(m => m.id === d.map)?.name.split(' · ')[1] || '' : ''].filter(Boolean).join(' · ') }; } });
}
let toastT = null;
export function toast(t){ const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, 1900); }
export function achToast(a){ const e = document.createElement('div'); e.className = 'achpop glass'; e.innerHTML = `<span>🏅</span><div><small>업적 달성</small><b>${a.n}</b></div>`; document.body.appendChild(e); sfx.ach && sfx.ach(); setTimeout(() => e.classList.add('out'), 2600); setTimeout(() => e.remove(), 3200); }
