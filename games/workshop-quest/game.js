/* 작업실 탐험 — 턴제 로그라이트 RPG
   다섯 구역 스무 층. 계단을 내려갈 때마다 저장돼요. 재료로 작업대에서 영구 성장. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const cv = $('cv'); let ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1, TS = 48;
function resize(){ DPR = Math.min(devicePixelRatio || 1, window.AutoQ ? AutoQ.cap('workshop') : 2); W = innerWidth; H = innerHeight; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); TS = Math.round(clamp(W > H * 1.4 && H < 520 ? H / 8.5 : Math.min(W / 9.5, H / 15), 34, 64)); }
addEventListener('resize', resize);
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function rng(seed){ let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let R = Math.random;
const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
const pick = a => a[Math.floor(R() * a.length)];

/* ───────── 저장 ───────── */
const KEY = 'workshop.v1';
const DEF = () => ({mats:{wood:0, tile:0, paint:0, bolt:0, gear:0}, hub:{}, ach:{}, cleared:0, run:null, best:0, stats:{runs:0, kills:0, deepest:0, bosses:0, items:0, gold:0, wins:0}, set:{music:true, sfx:true, vib:true, pad:matchMedia('(pointer:coarse)').matches}});
let save; try{ save = Object.assign(DEF(), JSON.parse(localStorage.getItem(KEY) || '{}')); }catch(e){ save = DEF(); }
for(const k of ['mats', 'stats', 'set']) save[k] = Object.assign(DEF()[k], save[k]);
const persist = () => { try{ localStorage.setItem(KEY, JSON.stringify(save)); }catch(e){} };

/* ───────── 데이터 ───────── */
const MATS = {wood:{name:'목재', c:'#C98B4F'}, tile:{name:'타일', c:'#69A5FF'}, paint:{name:'페인트', c:'#FF7A9A'}, bolt:{name:'나사', c:'#8E939E'}, gear:{name:'톱니', c:'#FFB800'}};
const AREAS = [
  {name:'창고 입구', desc:'먼지와 녹슨 못이 굴러다녀요', floor:'#FFFFFF', alt:'#F6F7FA', wall:'#D9DCE4', mat:'bolt', foes:['dust', 'nail', 'moth'], boss:'dustking'},
  {name:'목공방', desc:'나무좀과 톱밥 유령이 살아요', floor:'#FFF9F1', alt:'#FBF1E2', wall:'#E7D3B8', mat:'wood', foes:['nail', 'worm', 'sawdust', 'fire', 'moth', 'lid', 'tape', 'shadow', 'mallet', 'laser', 'tacker', 'plumb', 'fogger', 'brace', 'reel', 'hone', 'ratchet', 'seesaw', 'bellows', 'cclamp', 'plate', 'suction', 'scaffold', 'gauge'], boss:'sawbot'},
  {name:'타일방', desc:'깨진 타일 조각이 몰려다녀요', floor:'#F5FAFF', alt:'#E8F2FE', wall:'#C9DCF2', mat:'tile', foes:['shard', 'worm', 'slime', 'spring', 'sawdust', 'mole', 'glue', 'shadow', 'piggy', 'swap', 'mirror', 'torch', 'grinder', 'claw', 'fogger', 'brace', 'tbox', 'reel', 'hone', 'dustpan', 'jack', 'cord', 'vial', 'roomba'], boss:'golem'},
  {name:'페인트실', desc:'물감 방울이 튀고 번져요', floor:'#FFF6F8', alt:'#FDE8EE', wall:'#F2CCD8', mat:'paint', foes:['drop', 'slime', 'oil', 'shard', 'robo', 'lid', 'mole', 'glue', 'magnet', 'roller', 'clockbot', 'piggy', 'mirror', 'torch', 'plumb', 'claw', 'sprayer', 'mender', 'mimic', 'dustpan', 'jack', 'bellows', 'plate', 'suction', 'scaffold', 'gauge'], boss:'octo'},
  {name:'다락 기계실', desc:'고장 난 기계들이 깨어나요', floor:'#F8F7FF', alt:'#EEEBFD', wall:'#D8D2F2', mat:'gear', foes:['robo', 'drop', 'oil', 'fire', 'spring', 'sawdust', 'spark', 'tape', 'magnet', 'roller', 'clockbot', 'swap', 'mallet', 'laser', 'tacker', 'grinder', 'sprayer', 'mender', 'tbox', 'mimic', 'ratchet', 'seesaw', 'cclamp', 'cord', 'vial', 'roomba'], boss:'mainbot'}
];
const FLOORS_PER = 4, TOTAL_FLOORS = AREAS.length * FLOORS_PER;
// 적: hp, atk, def, xp, 행동(chase/ranged/split/wander/fast/lunge/glue/pull), 색
const FOES = {
  dust:   {name:'먼지 뭉치', hp:6,  atk:3,  def:0, xp:2, ai:'chase', col:'#9A9DA5'},
  nail:   {name:'녹슨 못',   hp:9,  atk:4,  def:1, xp:3, ai:'chase', col:'#B5651D'},
  moth:   {name:'좀나방',    hp:5,  atk:3,  def:0, xp:3, ai:'fast',  col:'#C7B98E'},
  worm:   {name:'나무좀',    hp:14, atk:5,  def:1, xp:5, ai:'chase', col:'#A0703F'},
  sawdust:{name:'톱밥 유령', hp:10, atk:6,  def:0, xp:6, ai:'wander', col:'#E3C59A', ghost:true},
  shard:  {name:'타일 조각', hp:16, atk:7,  def:3, xp:7, ai:'chase', col:'#5B8DEF'},
  slime:  {name:'풀 덩어리', hp:22, atk:6,  def:1, xp:8, ai:'split', col:'#8FDDA5'},
  drop:   {name:'물감 방울', hp:14, atk:7,  def:1, xp:8, ai:'ranged', col:'#FF5A7A'},
  robo:   {name:'고장 청소기', hp:26, atk:9, def:4, xp:11, ai:'chase', col:'#6E7380'},
  spark:  {name:'불꽃 전선', hp:16, atk:11, def:2, xp:12, ai:'ranged', col:'#FF9500'},
  tape:   {name:'줄자 뱀',   hp:12, atk:6,  def:1, xp:7, ai:'lunge', col:'#FFC83D'},
  glue:   {name:'접착제 방울', hp:18, atk:5, def:1, xp:8, ai:'glue', col:'#F3E7C2'},
  magnet: {name:'자석 로봇', hp:20, atk:8, def:3, xp:10, ai:'pull', col:'#E8456B'},
  roller: {name:'페인트 롤러', hp:18, atk:8, def:2, xp:10, ai:'roll', col:'#FF7A9A'},
  shadow: {name:'따라쟁이 그림자', hp:16, atk:6, def:1, xp:9, ai:'copy', col:'#3A3550'},
  mole:   {name:'뿅 두더지', hp:15, atk:7, def:1, xp:9, ai:'burrow', col:'#9A6B4A'},
  fire:   {name:'폭죽 상자', hp:12, atk:9, def:1, xp:8, ai:'fuse', col:'#E0352B'},
  oil:    {name:'기름 깡통', hp:14, atk:4, def:2, xp:10, ai:'oiler', col:'#5B6B7A'},
  spring: {name:'용수철 인형', hp:15, atk:8, def:1, xp:9, ai:'spring', col:'#2FB5A0'},
  clockbot:{name:'자명종 로봇', hp:14, atk:5, def:1, xp:9, ai:'ring', col:'#E8A317'},
  piggy:  {name:'도망 저금통', hp:12, atk:2, def:1, xp:6, ai:'flee', col:'#FF9DB8'},
  swap:   {name:'뒤바뀜 요술 상자', hp:16, atk:6, def:1, xp:9, ai:'swap', col:'#8E5CE0'},
  sprayer:{name:'페인트 분무기', hp:17, atk:7, def:2, xp:10, ai:'cone', col:'#FF4F8B'},
  grinder:{name:'그라인더', hp:18, atk:7, def:2, xp:10, ai:'grind', col:'#3A8F6B'},
  claw:   {name:'동전 집게', hp:14, atk:4, def:1, xp:9, ai:'steal', col:'#F2B705'},
  mimic:{name:'미믹 공구함', hp:16, atk:8, def:1, xp:11, ai:'mimic', col:'#B5813C'},
  reel:{name:'낚싯줄 릴', hp:15, atk:6, def:1, xp:10, ai:'reel', col:'#1C7ED6'},
  tbox:{name:'타이머 상자', hp:10, atk:8, def:0, xp:10, ai:'tick', col:'#E0352B'},
  mender:{name:'수리 공구함', hp:16, atk:4, def:1, xp:10, ai:'mend', col:'#3FA34D'},
  hone:{name:'숫돌 로봇', hp:16, atk:4, def:1, xp:10, ai:'hone', col:'#6C7A89'},
  jack:{name:'잭 로봇', hp:16, atk:5, def:1, xp:10, ai:'jack', col:'#E8B931'},
  cord:{name:'연장선 로봇', hp:16, atk:6, def:1, xp:10, ai:'cord', col:'#F59F00'},
  vial:{name:'수평계 로봇', hp:18, atk:5, def:1, xp:10, ai:'vial', col:'#2B8A3E'},
  roomba:{name:'로봇 청소기', hp:18, atk:5, def:1, xp:10, ai:'roomba', col:'#1098AD'},
  gauge:{name:'압력계 로봇', hp:18, atk:5, def:1, xp:10, ai:'gauge', col:'#5C7CFA'},
  scaffold:{name:'비계 로봇', hp:18, atk:5, def:1, xp:10, ai:'scaffold', col:'#E67700'},
  suction:{name:'흡착판 로봇', hp:18, atk:5, def:1, xp:10, ai:'suction', col:'#7048E8'},
  plate:{name:'철판 로봇', hp:16, atk:4, def:1, xp:10, ai:'plate', col:'#868E96'},
  cclamp:{name:'C클램프 로봇', hp:16, atk:4, def:1, xp:10, ai:'grip', col:'#5C7CFA'},
  bellows:{name:'풀무 로봇', hp:16, atk:5, def:1, xp:10, ai:'bellows', col:'#A0522D'},
  seesaw:{name:'시소 로봇', hp:16, atk:5, def:1, xp:10, ai:'seesaw', col:'#2B8A3E'},
  ratchet:{name:'라쳇 렌치 로봇', hp:15, atk:4, def:1, xp:10, ai:'ratchet', col:'#C2410C'},
  dustpan:{name:'쓰레받기 로봇', hp:14, atk:5, def:1, xp:10, ai:'scoop', col:'#2FB5A0'},
  brace:{name:'버팀목 받침대', hp:18, atk:4, def:2, xp:10, ai:'brace', col:'#B5813C'},
  fogger:{name:'연기 깡통', hp:15, atk:5, def:1, xp:9, ai:'fog', col:'#8C93A8'},
  plumb:{name:'다림추 로봇', hp:17, atk:7, def:2, xp:10, ai:'plumb', col:'#B0563A'},
  tacker: {name:'타카 총', hp:17, atk:7, def:2, xp:10, ai:'tack', col:'#6A7A90'},
  torch:  {name:'용접 토치', hp:18, atk:7, def:2, xp:10, ai:'torch', col:'#FF8A1F'},
  laser:  {name:'레이저 수평기', hp:16, atk:8, def:1, xp:10, ai:'laser', col:'#E0352B'},
  mallet: {name:'고무망치 로봇', hp:20, atk:7, def:2, xp:10, ai:'smash', col:'#2F9BD6'},
  mirror: {name:'번쩍 손거울', hp:16, atk:6, def:1, xp:9, ai:'shine', col:'#9FB4C8'},
  lid:    {name:'냄비뚜껑 기사', hp:18, atk:7, def:2, xp:10, ai:'guard', col:'#8C98A8'},
  nest:   {name:'먼지 둥지', hp:16, atk:0, def:2, xp:9, ai:'nest', col:'#A88A64'},
  dustking:{name:'먼지 군주', hp:72, atk:7, def:2, xp:60, ai:'boss', col:'#7D808A', boss:true, size:1.9},
  sawbot: {name:'톱날 기계', hp:150, atk:12, def:4, xp:90, ai:'boss', col:'#B0712F', boss:true, size:1.9},
  golem:  {name:'타일 골렘', hp:230, atk:14, def:8, xp:130, ai:'boss', col:'#4A79D9', boss:true, size:2},
  octo:   {name:'페인트 문어', hp:280, atk:16, def:5, xp:170, ai:'boss', col:'#E8456B', boss:true, size:2},
  mainbot:{name:'작업 로봇 M', hp:420, atk:19, def:8, xp:260, ai:'boss', col:'#5E4FC9', boss:true, size:2.1}
};
const goo = new Map(); // 끈적이 칸 → 남은 턴
// 장비: 무기(atk), 옷(def)
const WEAPONS = [
  {name:'자', atk:1}, {name:'망치', atk:3}, {name:'끌', atk:4}, {name:'톱', atk:6}, {name:'장도리', atk:8}, {name:'전동 드릴', atk:10}, {name:'원형 톱', atk:13}, {name:'금빛 망치', atk:17}
];
const ARMORS = [
  {name:'앞치마', def:1}, {name:'목장갑', def:2}, {name:'작업 조끼', def:3}, {name:'안전모', def:5}, {name:'가죽 작업복', def:7}, {name:'방진복', def:9}, {name:'강철 작업복', def:12}
];
// 공구 상표: 무기와 옷의 상표가 같으면 한 벌 효과가 켜져요
const BRANDS = {
  wood:  {name:'목수', col:'#C98A4B', set:'공격할 때 20% 확률로 한 번 더 때려요'},
  spark: {name:'전기', col:'#2F9BFF', set:'때리면 옆에 붙은 다른 적도 찌릿 (피해 50%)'},
  paint: {name:'페인트', col:'#FF5A8A', set:'맞을 때 20% 확률로 피해를 흘려요'},
  iron:  {name:'철물', col:'#7A8294', set:'적을 쓰러뜨리면 체력 3 회복'}
};
const rollBrand = (ch) => R() < ch ? pick(Object.keys(BRANDS)) : null;
const setBrand = () => run && run.weapon.brand && run.weapon.brand === run.armor.brand ? run.weapon.brand : null;
let lastSet = null;
function checkSet(){ const b = setBrand(); if(b && b !== lastSet){ setTimeout(() => toast(`${BRANDS[b].name} 한 벌! ${BRANDS[b].set}`, true), 900); sfx('level'); grant('set'); fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.5, max:.5, c:BRANDS[b].col}); } lastSet = b; }
// 부적: 무기·옷 말고 하나 더 차는 작은 장신구. 2층부터 나와요
const WHET_N = 12, WHET_K = 1.4;
const SAND_MAX = 3, SAND_K = 1.15; // 사포 블록: 때릴 때마다 적 방어 1씩 갈기(적마다 최대 3), 다 간 적은 ×1.15
const VISE_P = .25, VISE_K = 1.3; // 바이스 집게: 때린 적을 25% 확률로 한 턴 묶고, 묶인 적은 ×1.3
const CHARMS = {
  magnet: {name:'자석 나사', desc:'주운 돈이 50% 늘어요', col:'#FF5A7A'},
  sponge: {name:'흡혈 스펀지', desc:'적을 쓰러뜨릴 때마다 체력 2 회복', col:'#34C759'},
  clock:  {name:'태엽 시계', desc:'회전 망치·돌진 대기 턴이 1 줄어요', col:'#5856D6'},
  lens:   {name:'돋보기 안경', desc:'시야가 2칸 넓어져요', col:'#00A6D6'},
  spring: {name:'용수철', desc:'대청소 게이지가 50% 빨리 차요', col:'#FF9500'},
  thorn:  {name:'압정 팔찌', desc:'붙어서 때린 적에게 압정이 되돌려 찔러요', col:'#8E5BE0'},
  compass:{name:'작업실 나침반', desc:'층에 들어서면 계단과 방 사건 자리가 지도에 보여요', col:'#00A39A'},
  plaster:{name:'반창고 뭉치', desc:'층마다 한 번, 쓰러질 피해를 받아도 체력 1로 버텨요', col:'#F2A96B'},
  piggy:  {name:'돼지 저금통', desc:'계단을 내려갈 때마다 가진 동전의 10%가 이자로 붙어요', col:'#FF8FB1'},
  spark:  {name:'튀는 전선', desc:'적을 쓰러뜨리면 3칸 안 가장 가까운 적에게 불꽃이 튀어요', col:'#FFB800'},
  slipper:{name:'살금 덧신', desc:'잠든 적은 2배, 아직 안 다친 적은 1.5배 피해로 기습해요', col:'#7A8CFF'},
  dice:   {name:'행운 주사위', desc:'치명타가 15% 더 자주 터지고, 터지면 2.4배 피해를 줘요', col:'#E0352B'},
  glove:  {name:'권투 장갑', desc:'때린 적을 한 칸 밀쳐요. 뒤가 벽이면 쾅! 60% 추가 피해', col:'#FF6B3D'},
  drill:  {name:'전동 드릴', desc:'때리면 바로 뒤 칸의 적도 꿰뚫어 60% 피해를 줘요', col:'#4A6FA5'},
  gear:   {name:'톱니 리듬', desc:'적을 쓰러뜨릴 때마다 톱니가 한 칸 돌아 피해 +20%(최대 3칸). 4턴 동안 못 쓰러뜨리면 멈춰요', col:'#C9A227'},
  batt:   {name:'보조 배터리', desc:'한 턴 쉴 때마다 1칸 충전(최대 3칸). 다음 공격이 칸마다 +50% 세게 들어가요', col:'#2FB86A'},
  level:  {name:'수평계', desc:'체력이 꽉 차 있으면 피해 +35%. 다치지 않고 싸우는 장인을 위한 부적', col:'#2FB86E'},
  tape:   {name:'노란 줄자', desc:'같은 적을 이어서 때릴수록 한 번에 +15%씩 세져요(최대 +60%). 다른 적을 때리면 처음부터', col:'#F5B800'},
  helmet: {name:'노란 안전모', desc:'층마다 처음 받는 피해 한 번을 완전히 막아요. 다음 층에서 다시 써요', col:'#F2A900'},
  whistle:{name:'현장 호루라기', desc:'8턴마다 호루라기가 삑! 둘레 3칸 적이 깜짝 놀라 한 턴 멈춰요', col:'#2FA36B'},
  skate:  {name:'롤러스케이트', desc:'같은 방향으로 3칸 이상 달려와 부딪혀 때리면 +50%, 6칸 이상이면 +80% 세게 들어가요', col:'#00B4D8'},
  alarm:  {name:'빨간 비상등', desc:'체력이 1/3 이하면 비상등이 켜져 피해 +60%. 켜진 채 쓰러뜨리면 체력 3 회복', col:'#E0352B'},
  thermos:{name:'따끈한 보온병', desc:'계단을 내려갈 때마다 따끈한 차 한 모금으로 체력 25%를 채워요. 위급할 때(1/3 이하) 마시면 35%', col:'#C0563A'},
  vise:   {name:'바이스 집게', desc:'때린 적을 25% 확률로 꽉 물어 한 턴 묶어요. 묶인 적은 30% 더 아프게 맞아요. 붙잡고 몰아치는 장인을 위한 부적', col:'#4A6FA5'},
  sand:   {name:'사포 블록', desc:'때릴 때마다 적의 방어를 1씩 갈아내요(적마다 최대 3). 방어가 다 갈린 적은 15% 더 아프게 맞아요. 단단한 적과 보스에게 좋아요', col:'#C99A5B'},
  belt:   {name:'공구 벨트', desc:'적을 쓰러뜨릴 때 30% 확률로 그 구역 재료를 하나 더 챙겨요. 장비 고치고 만드는 장인을 위한 부적', col:'#8A5A2B'},
  lube:   {name:'윤활 스프레이', desc:'맞을 때 12% 확률로 미끄러지듯 피해를 통째로 피해요. 피한 뒤 첫 공격은 +40% 반격. 매끄럽게 빠져나가는 장인을 위한 부적', col:'#3FA7A0'},
  knee:   {name:'무릎 보호대', desc:'둘레 8칸에 적이 2마리 이상 붙으면 받는 피해 -25%, 3마리 이상이면 -40%. 둘러싸여도 버티는 장인을 위한 부적', col:'#5A6B7D'},
  stud:   {name:'벽 탐지기', desc:'벽에 두 면 이상 붙어 구석에 몰린 적에게 35% 더 세게 들어가요. 적을 구석으로 몰아붙이는 장인의 부적', col:'#2E86AB'},
  lamp:   {name:'집게 작업등', desc:'둘레 2칸 안에 다른 적이 없는 외톨이 적에게 30% 더 세게 들어가요. 무리에서 떨어진 적을 하나씩 비춰 잡는 장인의 부적', col:'#E0A800'},
  radio: {name:'현장 라디오', desc:'층에 들어선 뒤 처음 30턴 동안 신나는 라디오가 흘러 모든 공격이 35% 더 세게 들어가요. 층마다 서둘러 치고 나가는 부적', col:'#E8590C'},
  holster: {name:'공구 홀스터', desc:'회전 망치나 돌진을 쓰고 나면 다음 공격 두 번이 40% 더 세게 들어가요. 기술을 쓰고 곧바로 몰아치는 장인의 부적', col:'#5F3DC4'},
  checklist: {name:'현장 점검표', desc:'이 층에서 적을 쓰러뜨릴 때마다 점검표에 한 칸씩 체크돼 피해 +5%(최대 8칸 +40%). 계단을 내려가면 새 점검표로 바뀌어요. 한 층을 싹 훑는 장인의 부적', col:'#1971C2'},
  ledger: {name:'외상 장부', desc:'나를 때린 적은 장부에 이름이 적혀요. 장부에 적힌 적에게는 45% 더 세게 들어가요. 받은 만큼 꼭 갚아 주는 장인의 부적', col:'#C92A2A'},
  purse: {name:'텅 빈 지갑', desc:'지갑이 가벼울수록 손이 날래요. 동전이 하나도 없으면 피해 +30%, 동전 15개마다 3%씩 줄어 150개면 0%. 버는 족족 쓰는 장인의 부적 · 두둑한 앞치마의 반대', col:'#495057'},
  apron: {name:'두둑한 앞치마', desc:'앞치마 주머니에 든 동전 15개마다 피해 +3%(최대 동전 150개 +30%). 동전을 쓰지 않고 모아 둘수록 손이 묵직해지는 장인의 부적', col:'#B08900'},
  cushion: {name:'등받이 방석', desc:'내가 벽에 두 면 이상 기대 선(구석이나 좁은 통로) 채로 때리면 30% 더 세게 들어가요. 등을 벽에 붙이고 버티는 장인의 부적 · 벽 탐지기의 반대', col:'#9C6644'},
  chalk: {name:'분필 표시', desc:'아직 한 대도 안 맞은(체력이 가득한) 적에게 첫 방이 40% 더 세게 들어가요. 새 적마다 분필로 표시해 두고 첫 못을 박는 장인의 부적 · 롱노즈 펜치의 반대', col:'#ADB5BD'},
  overtime: {name:'야근 도시락', desc:'층에 들어선 지 40턴이 지나면 든든한 야근 도시락 덕에 모든 공격이 30% 더 세져요. 천천히 꼼꼼히 정리하는 장인의 부적 · 현장 라디오(처음 30턴)의 반대', col:'#E8590C'},
  plane: {name:'마루 대패', desc:'사방 네 칸 모두 벽 없이 탁 트인 바닥에 선 적에게 30% 더 세게 들어가요. 넓은 마루 한가운데로 끌어내 대패질하는 장인의 부적 · 벽 탐지기의 반대', col:'#C08A4B'},
  horn: {name:'현장 확성기', desc:'내 둘레 2칸 안에 적이 둘 이상 몰려 있으면, 한 마리 더 늘 때마다 피해 +15%(최대 +45%). 우르르 몰려온 적을 한꺼번에 상대하는 장인의 부적', col:'#E8590C'},
  poise: {name:'저울 평형추', desc:'지금 남은 체력이 나보다 많거나 같은 적에게 40% 더 세게 들어가요. 덩치 큰 상대와 맞설 때 무게를 맞춰 주는 장인의 부적', col:'#6C7A89'},
  goggles: {name:'보안경', desc:'적에게 맞은 뒤 내 다음 한 방이 40% 더 세게 들어가요. 튄 파편에 한 번 맞고 나면 눈을 부릅뜨는 앙갚음의 부적', col:'#0CA678'},
  pliers: {name:'롱노즈 펜치', desc:'체력이 절반 아래로 남은 적에게 30% 더 세게 들어가요. 반쯤 풀린 나사를 끝까지 비틀어 빼는 장인의 부적', col:'#2E86C1'},
  crow:   {name:'쇠지렛대', desc:'보스에게 40%, 방어 3 이상인 단단한 적에게 20% 더 세게 들어가요. 큰 상대를 비틀어 여는 장인의 부적', col:'#C0392B'},
  socket: {name:'소켓 렌치 세트', desc:'바로 앞 공격과 다른 적을 때리면 소켓을 갈아 끼워 25% 더 세게 들어가요. 같은 적을 이어 때리면 그대로. 적 사이를 오가며 하나씩 조이는 장인의 부적 · 노란 줄자의 반대', col:'#0CA678'},
  stool:  {name:'작업 발판', desc:'한 칸도 움직이지 않고 턴마다 이어서 때릴수록 피해 +10%씩 쌓여요(최대 4겹 +40%). 움직이거나 한 턴 쉬면 처음부터. 자리 잡고 버티는 장인의 부적', col:'#E8590C'},
  lift:   {name:'화물 승강기 열쇠', desc:'깊이 내려갈수록 손에 힘이 붙어요. 2층부터 한 층마다 피해 +2%(21층에서 최대 +40%). 오래 버틸수록 든든해지는 부적', col:'#1C7ED6'},
  stamp:  {name:'마감 도장', desc:'이 층에 남은 적이 2마리 이하로 줄면 마감 도장을 쾅! 남은 적에게 40% 더 세게 들어가요. 층 정리를 깔끔하게 마무리하는 장인의 부적', col:'#C92A2A'},
  watch:  {name:'현장 초시계', desc:'공격 네 번째마다 초시계가 딸깍! 그 한 방이 80% 세게 들어가요. 적이 바뀌어도 이어서 세요', col:'#3A9BDC'},
  wallet: {name:'동전 방패 지갑', desc:'맞을 때 피해의 절반을 동전으로 대신 내요(피해 1당 동전 2). 동전이 모자라면 그만큼만 막아요', col:'#D9A400'},
};
function revealCompass(){
  const mark = (x, y, r) => { for(let yy = y - r; yy <= y + r; yy++) for(let xx = x - r; xx <= x + r; xx++) if(inMap(xx, yy)) seen[yy * mw + xx] = 1; };
  if(run.stairs) mark(run.stairs[0], run.stairs[1], 1);
  for(const it of items) if(it.k === 'ev') mark(it.x, it.y, 0);
  fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.5, max:.5, c:CHARMS.compass.col});
}
const BELT_P = .3; // 공구 벨트: 처치할 때 30% 확률로 재료 +1
const THERMOS_K = .25, THERMOS_LOW = .35; // 따끈한 보온병: 계단을 내려가면 체력 25%(1/3 이하면 35%)
const charmIs = id => run && run.charm === id;
const TAPE_K = .15, TAPE_MAX = 4; // 노란 줄자: 같은 적 연속 타격
const SK_N = 3, SK_FAR = 6, SK_K = 1.5, SK_K2 = 1.8; // 롤러스케이트: 같은 방향 3칸+ 달려와 부딪히면 ×1.5, 6칸+ ×1.8
const STUD_K = 1.35, STUD_WALLS = 2; // 벽 탐지기: 위·아래·왼쪽·오른쪽 중 벽이 2면 이상인 적에게 ×1.35
const CUSH_K = 1.3, CUSH_WALLS = 2; // 등받이 방석: 내 위·아래·왼쪽·오른쪽 중 벽이 2면 이상이면 ×1.3
function cushOn(){ return studWalls({x:run.x, y:run.y}) >= CUSH_WALLS; }
function studWalls(f){ let n = 0; for(const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if(!walk(f.x + dx, f.y + dy)) n++; return n; }
const MIMIC_K = 1.4, MIMIC_SPOT = 1.5; // 미믹 공구함: 바닥에 놓인 공구함인 척하다가 곁(8칸)에 오면 덜컥 예고 → 다음 턴 아직 곁이면 덥석(×1.4). 예고 중이나 숨은 채로 먼저 치면 ×1.5
const REEL_R = 4, REEL_CD = 3, REEL_K = .6; // 낚싯줄 릴: 같은 줄(가로·세로) 2~4칸에 막힘 없이 있으면 한 턴 줄 던짐 예고 → 다음 턴도 줄 위면 바로 곁으로 끌어당기고 살짝 아프게(×0.6)
function reelLine(f){ const dx = run.x - f.x, dy = run.y - f.y; if(dx && dy) return null; const d = Math.abs(dx) + Math.abs(dy); if(d < 2 || d > REEL_R) return null; const sx = Math.sign(dx), sy = Math.sign(dy); for(let i = 1; i < d; i++){ const x = f.x + sx * i, y = f.y + sy * i; if(!walk(x, y) || foeAt(x, y)) return null; } return [sx, sy]; }
const TB_R = 3, TB_N = 3, TB_R1 = 1, TB_K = 1.5, TB_FOE = 1; // 타이머 상자: 3칸 안에서 나를 보면 3턴 뒤 둘레 1칸 폭발(나 ×1.5, 다른 적 ×1)
const LAMP_K = 1.3, LAMP_R = 2; // 집게 작업등: 체비셰프 2칸 안에 다른 적이 없는 적 ×1.3(보스 포함)
function lampLone(f){ return !foes.some(o => o !== f && !o.dead && Math.max(Math.abs(o.x - f.x), Math.abs(o.y - f.y)) <= LAMP_R); }
const HOLS_N = 2, HOLS_K = 1.4; // 공구 홀스터: 회전 망치·돌진을 쓴 뒤 다음 공격 2번 ×1.4
const RADIO_T = 30, RADIO_K = 1.35; // 현장 라디오: 층 들어선 뒤 30턴 안 모든 공격 ×1.35
const CHK_K = .05, CHK_MAX = 8; // 현장 점검표: 이 층에서 쓰러뜨린 적(보스 빼고) 하나마다 피해 +5%, 최대 8칸(+40%), 층마다 새로
const SOCKET_K = .25; // 소켓 렌치 세트: 바로 앞 공격(추가타 제외)과 다른 적을 때리면 +25% — 노란 줄자(같은 적을 이어서)의 반대, 첫 공격·앞 적을 쓰러뜨린 뒤 새 적도 '다른 적'
const STOOL_K = .1, STOOL_MAX = 4; // 작업 발판: 같은 칸에서 바로 앞 턴에 이어 때리면 겹 +1(최대 4), 겹마다 +10% — 노란 줄자(같은 적)와 달리 '같은 자리', 롤러스케이트(달려와 때리기)의 반대
const LIFT_K = .02, LIFT_MAX = .4, LIFT_HIT = .1; function liftBonus(){ return Math.min(LIFT_MAX, LIFT_K * Math.max(0, (run.floor || 1) - 1)); } // 화물 승강기 열쇠: 2층부터 층마다 +2%(최대 +40%), +10% 넘으면(6층부터) 기록 — 층 안 시간을 보는 라디오·야근 도시락과 달리 '깊이'
const STAMP_N = 2, STAMP_K = 1.4; function stampOn(){ return foes.filter(f => !f.dead).length <= STAMP_N; } // 마감 도장: 층에 산 적이 2마리 이하면 ×1.4 — 무리를 볼수록 세지는 확성기의 반대
function purseBonus(){ return Math.max(0, APRON_MAX - Math.floor((run.gold || 0) / APRON_STEP) * APRON_K); } // 텅 빈 지갑: 동전 0개 +30%, 15개마다 -3%(앞치마 상수 재사용), +15% 넘으면 purseHits
const APRON_STEP = 15, APRON_K = .03, APRON_MAX = .3, APRON_HIT = .15; // 두둑한 앞치마: 가진 동전 15개마다 피해 +3%, 최대 +30%(동전 150), +15% 넘으면 apronHits
const POISE_K = 1.4; // 저울 평형추: 때리기 직전 적 남은 체력 ≥ 내 남은 체력이면 ×1.4(보스 포함)
const HORN_R = 2, HORN_K = .15, HORN_MAX = 3; // 현장 확성기: 내 둘레 체비셰프 2칸 안 산 적이 n마리면(2+) ×(1+.15×(n-1)), 최대 +45%
const OVT_T = 40, OVT_K = 1.3; // 야근 도시락: 층 들어선 뒤 40턴이 지나면(run.floorTurns ≥ 40) 모든 공격 ×1.3 — 현장 라디오의 반대
const PLANE_K = 1.3; // 마루 대패: 적 둘레 네 칸에 벽이 하나도 없으면(studWalls(f) === 0) ×1.3 — 벽 탐지기(구석)의 반대
const CHALK_K = 1.4; // 분필 표시: 체력이 가득한(f.hp ≥ f.max) 적을 때리면 ×1.4 — 롱노즈 펜치(약한 적)의 반대
function hornN(){ let n = 0; for(const o of foes) if(!o.dead && Math.max(Math.abs(o.x - run.x), Math.abs(o.y - run.y)) <= HORN_R) n++; return n; }
function poiseOn(f){ return !!f && f.hp >= (run.hp || 0); }
function apronBonus(){ return Math.min(APRON_MAX, Math.floor((run.gold || 0) / APRON_STEP) * APRON_K); }
const LEDGER_K = 1.45; // 외상 장부: 나를 때린 적(f.ledger)에게 ×1.45
const GOG_K = 1.4; // 보안경: 적에게 맞은 뒤 다음 한 방 ×1.4
const PLIERS_K = 1.3, PLIERS_HP = .5; // 롱노즈 펜치: 체력이 절반 이하인 적 ×1.3(보스 포함)
const CROW_BOSS = 1.4, CROW_HARD = 1.2, CROW_DEF = 3; // 쇠지렛대: 보스 ×1.4, 방어 3 이상 ×1.2
const WATCH_N = 4, WATCH_K = 1.8; // 현장 초시계: 공격 4번째마다 ×1.8
const LUBE_P = .12, LUBE_K = 1.4; // 윤활 스프레이: 맞을 때 12% 통째로 피하고, 다음 공격 +40%
const KNEE_K2 = .25, KNEE_K3 = .4; // 무릎 보호대: 둘레 8칸 적 2마리+ 피해 -25%, 3마리+ -40%
function kneeMob(){ let n = 0; for(const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){ const f = foeAt(run.x + dx, run.y + dy); if(f && !f.dead) n++; } return n; }
const WAL_COST = 2; // 동전 방패 지갑: 피해 절반까지, 피해 1당 동전 2
const ALARM_K = 1.6; const alarmOn = () => charmIs('alarm') && run.hp > 0 && run.hp <= maxHp() / 3; // 빨간 비상등: 체력 1/3 이하면 켜져요
const USABLES = {
  band:  {name:'반창고', desc:'체력을 12 회복해요'},
  coffee:{name:'커피', desc:'체력을 모두 회복해요'},
  glue:  {name:'순간접착제', desc:'주변 적을 3턴 동안 붙잡아요'},
  tape:  {name:'줄자', desc:'이 층 지도를 모두 보여 줘요'},
  bomb:  {name:'페인트 폭탄', desc:'주변 2칸 적에게 큰 피해'},
  whet:  {name:'숫돌', desc:'무기 공격력 +1 (영구)'},
  patch: {name:'덧댄 천', desc:'옷 방어력 +1 (영구)'}
};
const HUB = [
  {id:'hp',    name:'튼튼한 몸', desc:'최대 체력 +8', max:6, cost:l => l < 3 ? {bolt:6 + l * 6} : {bolt:6 + l * 6, wood:(l - 2) * 5}},
  {id:'atk',   name:'손힘',      desc:'공격 +1', max:6, cost:l => l < 2 ? {bolt:12 + l * 12} : {wood:l * 5, tile:(l - 1) * 4}},
  {id:'def',   name:'작업복 수선', desc:'방어 +1', max:6, cost:l => l < 2 ? {bolt:14 + l * 12} : {tile:l * 5, paint:(l - 1) * 4}},
  {id:'band',  name:'도시락',    desc:'반창고 1개 들고 출발', max:3, cost:l => ({bolt:8 + l * 8})},
  {id:'sight', name:'손전등',    desc:'시야 +1칸', max:2, cost:l => ({paint:10 + l * 10, gear:l * 6})},
  {id:'luck',  name:'행운 부적', desc:'좋은 물건이 더 자주', max:4, cost:l => ({gear:4 + l * 6, bolt:6})},
  {id:'xp',    name:'설명서',    desc:'경험치 +10%', max:4, cost:l => ({wood:8 + l * 6, paint:4 + l * 4})},
  {id:'start', name:'좋은 공구', desc:'더 좋은 무기로 출발', max:3, cost:l => ({gear:6 + l * 8, wood:10})}
];
const ACH = [
  {id:'first', name:'첫 걸음', desc:'탐험을 한 번 끝내요'},
  {id:'b0', name:'먼지 털기', desc:'먼지 군주 물리치기'},
  {id:'b1', name:'톱날 멈추기', desc:'톱날 기계 물리치기'},
  {id:'b2', name:'골렘 부수기', desc:'타일 골렘 물리치기'},
  {id:'b3', name:'문어 닦기', desc:'페인트 문어 물리치기'},
  {id:'b4', name:'작업실 완성', desc:'작업 로봇 M 물리치기'},
  {id:'deep25', name:'깊은 창고', desc:'25층까지 내려가기'},
  {id:'deep30', name:'바닥 없는 창고', desc:'30층까지 내려가기'},
  {id:'deepboss', name:'창고 지기 사냥꾼', desc:'깊은 창고의 창고 지기 물리치기'},
  {id:'lv10', name:'숙련공', desc:'한 판에서 레벨 10'},
  {id:'lv20', name:'장인', desc:'한 판에서 레벨 20'},
  {id:'kill100', name:'청소 시작', desc:'누적 100마리'},
  {id:'kill1000', name:'대청소', desc:'누적 1000마리'},
  {id:'gold', name:'금빛 망치', desc:'금빛 망치 줍기'},
  {id:'nopot', name:'맨몸 탐험', desc:'회복 아이템 없이 한 구역 깨기'},
  {id:'hub10', name:'작업대 단골', desc:'작업대 강화 10번'},
  {id:'hubmax', name:'완벽한 작업대', desc:'작업대 강화 모두 최대'},
  {id:'weekly', name:'이번 주의 탐험가', desc:'이번 주 탐험 완주'},
  {id:'rich', name:'재료 부자', desc:'한 판에서 재료 100개'},
  {id:'fast', name:'빠른 손', desc:'한 층을 60턴 안에 내려가기'},
  {id:'bomb3', name:'한 방에 셋', desc:'페인트 폭탄으로 3마리 한 번에'},
  {id:'spin4', name:'회오리 망치', desc:'회전 망치로 4마리 한 번에 때리기'},
  {id:'dash4', name:'멀리서 들이받기', desc:'3칸 넘게 달려가 적 들이받기'},
  {id:'ult5', name:'싹쓸이', desc:'대청소 한 번에 5마리 쓰러뜨리기'},
  {id:'bell3', name:'종지기', desc:'도전의 종 시험을 누적 3번 이겨요'},
  {id:'mimic', name:'뚜껑 닫기', desc:'공구함 미믹을 쓰러뜨려요'},
  {id:'set', name:'한 벌 맞춤', desc:'같은 상표의 무기와 옷을 함께 입어요'},
  {id:'charm', name:'첫 부적', desc:'부적을 처음 차요'},
  {id:'mods4', name:'별별 날', desc:'정전·마감 날·창고 대방출·조용한 밤을 모두 겪어요'},
  {id:'charm5', name:'부적 수집가', desc:'부적 다섯 가지를 모두 차 봐요'},
  {id:'dice40', name:'여섯 눈의 행운', desc:'행운 주사위를 지닌 채 치명타를 누적 40번 터뜨려요'},
  {id:'piggy150', name:'티끌 모아 태산', desc:'돼지 저금통 이자로 동전을 누적 150개 받아요'},
  {id:'forge5', name:'대장장이 손', desc:'불 지핀 화로에서 연장을 누적 5번 단련해요'},
  {id:'wet30', name:'물에 빠진 생쥐', desc:'스프링클러에 젖은 적을 누적 30번 때려요'},
  {id:'vac4', name:'한 번에 싹', desc:'업소용 청소기 한 번으로 동전 더미 4개 이상을 빨아들여요'},
  {id:'air8', name:'바람 한 번에 휙', desc:'에어 컴프레서를 누적 8번 틀어요'},
  {id:'epoxy8', name:'굳혀 버려', desc:'에폭시 통을 누적 8번 써요'},
  {id:'gen8', name:'전기 켜짐', desc:'휴대용 발전기를 누적 8번 돌려요'},
  {id:'genChain', name:'다섯 고리 번개', desc:'휴대용 발전기 한 번에 번개가 적 5마리를 이어 맞혀요'},
  {id:'press8', name:'꾸욱 눌러', desc:'유압 프레스를 누적 8번 내려요'},
  {id:'hoist8', name:'끌어올려 쿵', desc:'체인 호이스트를 누적 8번 써요'},
  {id:'tarp8', name:'방수포 장인', desc:'방수포를 누적 8번 덮어써요'},
  {id:'tarpBig', name:'든든한 지붕', desc:'방수포로 한 번에 피해를 5 넘게 줄여요'},
  {id:'hush8', name:'조용한 현장', desc:'백색소음기를 누적 8번 틀어요'},
  {id:'hushBig', name:'다 같이 낮잠', desc:'백색소음기 한 번으로 적을 3마리 넘게 재워요'},
  {id:'ktimer8', name:'띠리링 요리사', desc:'주방 타이머를 누적 8번 맞춰 놓아요'},
  {id:'ktimerBig', name:'다 같이 띠리링', desc:'주방 타이머 한 번에 적 3마리 넘게 휘말리게 해요'},
  {id:'tipjar8', name:'팁이 쏠쏠', desc:'팁 통을 누적 8번 챙겨요'},
  {id:'towel8', name:'땀 닦고 또 한 판', desc:'땀 닦는 수건을 누적 8번 챙겨요'},
  {id:'towelFull', name:'수건 흠뻑', desc:'수건 하나로 적 5마리를 모두 쓰러뜨려 땀을 다 닦아요'},
  {id:'cell8', name:'건전지 수집가', desc:'충전 건전지를 누적 8번 챙겨요'},
  {id:'cellFull', name:'방전 끝까지', desc:'건전지 하나로 적 5마리를 모두 쓰러뜨려 기술 대기를 다 줄여요'},
  {id:'basket8', name:'바구니 단골', desc:'재료 바구니를 누적 8번 챙겨요'},
  {id:'basketFull', name:'바구니 가득', desc:'바구니 하나로 적 5마리를 모두 쓰러뜨려 재료를 꽉 채워요'},
  {id:'order8', name:'의뢰 단골', desc:'작업 지시서를 누적 8번 받아요'},
  {id:'orderDone10', name:'마감 지키는 일꾼', desc:'작업 지시서를 12턴 안에 누적 10번 끝내요'},
  {id:'loupe8', name:'꼼꼼한 눈', desc:'확대경을 누적 8번 챙겨요'},
  {id:'loupeKill20', name:'틈새 정조준', desc:'확대경으로 터뜨린 치명타로 적을 누적 20마리 쓰러뜨려요'},
  {id:'tipjarFull', name:'팁 통 가득', desc:'팁 통 하나로 적 6마리를 모두 쓰러뜨려 팁을 다 받아요'},
  {id:'awl8', name:'콕콕 송곳', desc:'송곳을 누적 8번 챙겨요'},
  {id:'awlBig', name:'한 점 뚫기', desc:'송곳으로 방어 4 넘는 적의 방어를 뚫고 때려요'},
  {id:'pylon8', name:'출입 통제 현장', desc:'안전 고깔을 누적 8번 세워요'},
  {id:'pylonBig', name:'고깔 앞 줄 서기', desc:'안전 고깔 한 번(8턴)에 적을 3번 넘게 걸려 넘어뜨려요'},
  {id:'pack8', name:'따끈한 현장', desc:'찜질 팩을 누적 8번 붙여요'},
  {id:'packBig', name:'뜨끈하게 풀렸어요', desc:'찜질 팩 하나로 체력을 15 넘게 채워요'},
  {id:'blueprint8', name:'도면 수집가', desc:'설계 도면을 누적 8번 펼쳐요'},
  {id:'blueprintFull', name:'도면대로 완성', desc:'설계 도면 한 장의 두 배 경험치 6번을 한 층 안에서 모두 써요'},
  {id:'file8', name:'무뎌져라', desc:'평줄을 누적 8번 써요'},
  {id:'fileBig', name:'한꺼번에 무디게', desc:'평줄 한 번에 적 3마리 이상의 날을 무디게 해요'},
  {id:'marker8', name:'형광펜 줄긋기', desc:'형광 마커를 누적 8번 써요'},
  {id:'markerBig', name:'모두 밑줄', desc:'형광 마커 한 번에 적 3마리 이상에 표시해요'},
  {id:'sander8', name:'사포질 장인', desc:'벨트 샌더를 누적 8번 써요'},
  {id:'sanderBare', name:'맨살 드러내기', desc:'벨트 샌더 한 번에 적 3마리 이상의 방어를 0으로 갈아요'},
  {id:'lathe8', name:'선반 돌리기', desc:'목선반을 누적 8번 써요'},
  {id:'latheBig', name:'한 바퀴 휘감기', desc:'목선반 휘감기 한 번에 곁의 적 3마리 이상을 함께 맞혀요'},
  {id:'miter8', name:'비스듬히 자르기', desc:'각도 절단기를 누적 8번 써요'},
  {id:'miterBig', name:'X자 한 방', desc:'각도 절단기 한 번에 적 3마리 이상을 베어요'},
  {id:'ringsaw8', name:'톱날이 돈다', desc:'원형 톱 레일을 누적 8번 써요'},
  {id:'ringsawBig', name:'바깥 고리 청소', desc:'원형 톱 레일 한 번에 적 4마리 이상을 베어요'},
  {id:'hoistBoss', name:'보스도 번쩍', desc:'체인 호이스트로 보스를 들어 올렸다 떨어뜨려요'},
  {id:'pressBig', name:'한꺼번에 납작', desc:'유압 프레스 한 번에 적 3마리 이상을 눌러요'},
  {id:'emag8', name:'철커덕', desc:'대형 전자석을 누적 8번 켜요'},
  {id:'emagBig', name:'몽땅 이리 와', desc:'대형 전자석 한 번에 적 5마리 이상을 끌어당겨요'},
  {id:'epoxyBig', name:'한꺼번에 꽁꽁', desc:'에폭시 통 한 번에 적 4마리 이상을 굳혀요'},
  {id:'nail8', name:'탕탕탕탕', desc:'못 박는 기계를 누적 8번 써요'},
  {id:'nailBig', name:'사방으로 꽝', desc:'못 박는 기계 한 번에 적 3마리 이상을 맞혀요'},
  {id:'airBig', name:'벽에 쾅쾅쾅', desc:'에어 컴프레서 한 번에 적 3마리 이상을 벽에 부딪쳐요'},
  {id:'scale8', name:'공평한 작업실', desc:'재료 저울을 누적 8번 써요'},
  {id:'scaleBig', name:'큰 저울질', desc:'재료 저울 한 번에 재료 6개 이상을 옮겨요'},
  {id:'brk40', name:'벽은 문일 뿐', desc:'착암기로 벽을 누적 40칸 뚫어요'},
  {id:'brkHit', name:'관통 공사', desc:'착암기 한 번으로 적 2마리 이상을 함께 때려요'},
  {id:'flood8', name:'불 켜고 일하기', desc:'투광 작업등을 누적 8번 켜요'},
  {id:'floodBig', name:'다 일어나!', desc:'투광 작업등 한 번으로 잠든 적 5마리 이상을 깨워요'},
  {id:'vac30', name:'먼지 한 톨 없이', desc:'업소용 청소기로 동전 더미를 누적 30개 빨아들여요'},
  {id:'sprinkBig', name:'한여름 물놀이', desc:'스프링클러 한 번으로 적 6마리 이상을 적셔요'},
  {id:'fanSlam15', name:'강풍 주의', desc:'대형 선풍기로 날린 적을 벽에 누적 15번 쿵 부딪혀요'},
  {id:'fanBig', name:'태풍의 눈', desc:'대형 선풍기 한 번으로 적 4마리 이상을 날려요'},
  {id:'domino3', name:'와르르 도미노', desc:'도미노 한 줄로 적 3마리 이상을 한꺼번에 맞혀요'},
  {id:'domino20', name:'도미노 설계자', desc:'도미노로 적을 누적 20번 맞혀요'},
  {id:'lock5', name:'자물쇠 장인', desc:'잠긴 공구 상자를 누적 5번 열어요'},
  {id:'lockFast', name:'번개 같은 열쇠', desc:'자물쇠를 깨운 뒤 30턴 안에 공구 상자를 열어요'},
  {id:'forgeRisk', name:'아슬아슬한 담금질', desc:'화로에서 단련한 뒤 체력이 20% 이하로 남아요'},
  {id:'drill30', name:'드르륵 드르륵', desc:'전동 드릴로 뒤에 선 적을 누적 30번 꿰뚫어요'},
  {id:'level40', name:'수평 잡기', desc:'수평계를 차고 체력이 꽉 찬 채로 누적 40번 때려요'},
  {id:'levelBoss', name:'흔들림 없는 장인', desc:'수평계를 차고 체력이 꽉 찬 채로 보스를 쓰러뜨려요'},
  {id:'batt20', name:'충전 완료', desc:'보조 배터리로 충전한 공격을 누적 20번 해요'},
  {id:'alarm25', name:'위기의 장인', desc:'빨간 비상등이 켜진 채 누적 25번 때려요'},
  {id:'alarmBoss', name:'벼랑 끝 역전', desc:'빨간 비상등이 켜진 채 보스를 쓰러뜨려요'},
  {id:'thermos100', name:'한 모금의 여유', desc:'따끈한 보온병으로 체력을 누적 100 채워요'},
  {id:'thermosSave', name:'마지막 한 모금', desc:'체력 1/3 이하로 계단을 내려가 보온병으로 버텨요'},
  {id:'vise30', name:'꽉 물었다', desc:'바이스 집게로 적을 누적 30번 묶어요'},
  {id:'viseHit40', name:'꼼짝 마!', desc:'바이스 집게로 묶인 적을 누적 40번 때려요'},
  {id:'sand40', name:'슥삭슥삭', desc:'사포 블록으로 적의 방어를 누적 40번 갈아내요'},
  {id:'sandKill20', name:'매끈하게 마무리', desc:'사포로 간 적을 누적 20마리 쓰러뜨려요'},
  {id:'belt30', name:'벨트가 묵직해', desc:'공구 벨트로 재료를 누적 30개 더 챙겨요'},
  {id:'beltRun', name:'한 판 공구 수집가', desc:'한 판에 공구 벨트로 재료를 15개 더 챙겨요'},
  {id:'lube30', name:'미끌미끌', desc:'윤활 스프레이로 공격을 누적 30번 피해요'},
  {id:'stud40', name:'구석 몰이', desc:'벽 탐지기로 구석에 몰린 적을 누적 40번 때려요'},
  {id:'studKill20', name:'막다른 골목', desc:'벽 탐지기로 구석에 몰린 적을 누적 20마리 쓰러뜨려요'},
  {id:'radio40', name:'아침 방송', desc:'현장 라디오가 켜진 채 누적 40번 때려요'},
  {id:'radioKill20', name:'신청곡 완료', desc:'현장 라디오가 켜진 채 적을 누적 20마리 쓰러뜨려요'},
  {id:'holster40', name:'뽑자마자 한 방', desc:'공구 홀스터가 켜진 채 누적 40번 때려요'},
  {id:'holsterKill20', name:'연장 바꿔 들기', desc:'공구 홀스터 한 방으로 적을 누적 20마리 쓰러뜨려요'},
  {id:'checklist40', name:'점검 완료', desc:'현장 점검표 8칸이 꽉 찬 채 누적 40번 때려요'},
  {id:'checklistKill20', name:'꼼꼼한 마무리', desc:'현장 점검표 8칸이 꽉 찬 채 적을 누적 20마리 쓰러뜨려요'},
  {id:'purse40', name:'가벼운 주머니', desc:'텅 빈 지갑으로 +15% 넘게 실어 누적 40번 때려요'},
  {id:'purseKill20', name:'빈손의 마무리', desc:'텅 빈 지갑으로 +15% 넘게 실어 적을 누적 20마리 쓰러뜨려요'},
  {id:'stamp40', name:'쾅! 마감', desc:'마감 도장으로 남은 적을 누적 40번 때려요'},
  {id:'stampKill20', name:'오늘 작업 끝', desc:'마감 도장으로 남은 적을 누적 20마리 쓰러뜨려요'},
  {id:'lift40', name:'깊은 층의 손힘', desc:'화물 승강기 열쇠로 +10% 넘게 실어 누적 40번 때려요'},
  {id:'liftKill20', name:'지하 작업반장', desc:'화물 승강기 열쇠로 +10% 넘게 실어 적을 누적 20마리 쓰러뜨려요'},
  {id:'stool40', name:'발판 위의 장인', desc:'작업 발판을 쌓아 누적 40번 때려요'},
  {id:'stoolKill20', name:'자리를 지켜요', desc:'작업 발판을 3겹 넘게 쌓은 채 적을 누적 20마리 쓰러뜨려요'},
  {id:'socket40', name:'갈아 끼우기 달인', desc:'소켓 렌치 세트로 적을 바꿔 가며 누적 40번 때려요'},
  {id:'socketKill20', name:'한 바퀴 조이기', desc:'소켓을 갈아 끼운 한 방으로 적을 누적 20마리 쓰러뜨려요'},
  {id:'apron40', name:'묵직한 주머니', desc:'두둑한 앞치마로 +15% 넘게 실어 누적 40번 때려요'},
  {id:'apronKill20', name:'동전 무게로 마무리', desc:'두둑한 앞치마로 +15% 넘게 실어 적을 누적 20마리 쓰러뜨려요'},
  {id:'cushion40', name:'벽에 기대어', desc:'등받이 방석으로 벽에 기댄 채 누적 40번 때려요'},
  {id:'cushionKill20', name:'등 뒤는 든든', desc:'등받이 방석을 실은 한 방으로 적을 누적 20마리 쓰러뜨려요'},
  {id:'chalk40', name:'첫 못질', desc:'분필 표시로 성한 적에게 첫 방을 누적 40번 넣어요'},
  {id:'overtime40', name:'든든한 야근', desc:'야근 도시락을 먹은 뒤 적을 누적 40번 때려요'},
  {id:'overtimeKill20', name:'막차 전에 끝내기', desc:'야근 도시락을 실은 공격으로 적을 누적 20마리 쓰러뜨려요'},
  {id:'plane40', name:'탁 트인 마루', desc:'마루 대패로 트인 바닥의 적을 누적 40번 때려요'},
  {id:'planeKill20', name:'대팻밥 날리기', desc:'마루 대패를 실은 공격으로 적을 누적 20마리 쓰러뜨려요'},
  {id:'chalkKill20', name:'한 번에 표시 끝', desc:'분필 표시를 실은 첫 방으로 적을 누적 20마리 쓰러뜨려요'},
  {id:'horn40', name:'우르르 맞이', desc:'현장 확성기로 적이 몰렸을 때 누적 40번 때려요'},
  {id:'hornKill20', name:'몰려온 손님 정리', desc:'현장 확성기를 실은 한 방으로 적을 누적 20마리 쓰러뜨려요'},
  {id:'poise40', name:'무게 맞추기', desc:'저울 평형추로 체력이 나보다 많은 적을 누적 40번 때려요'},
  {id:'poiseKill20', name:'체급을 넘어서', desc:'저울 평형추를 실은 한 방으로 적을 누적 20마리 쓰러뜨려요'},
  {id:'ledger40', name:'외상값 받으러 왔어요', desc:'외상 장부에 적힌 적을 누적 40번 때려요'},
  {id:'ledgerKill20', name:'장부 정리', desc:'외상 장부에 적힌 적을 누적 20마리 쓰러뜨려요'},
  {id:'goggles30', name:'부릅뜬 눈', desc:'보안경으로 맞은 뒤 되받아치기를 누적 30번 해요'},
  {id:'gogglesKill15', name:'파편 값은 치렀어', desc:'보안경 되받아치기 한 방으로 적을 누적 15마리 쓰러뜨려요'},
  {id:'pliers40', name:'끝까지 비틀기', desc:'롱노즈 펜치로 체력이 절반 아래인 적을 누적 40번 때려요'},
  {id:'pliersKill20', name:'마무리 장인', desc:'롱노즈 펜치로 다친 적을 누적 20마리 쓰러뜨려요'},
  {id:'crow40', name:'비틀어 열기', desc:'쇠지렛대로 보스나 단단한 적을 누적 40번 때려요'},
  {id:'lamp40', name:'외톨이 비추기', desc:'집게 작업등으로 외톨이 적을 누적 40번 때려요'},
  {id:'lampKill20', name:'하나씩 차근차근', desc:'집게 작업등으로 외톨이 적을 누적 20마리 쓰러뜨려요'},
  {id:'crowBoss', name:'지렛대의 원리', desc:'쇠지렛대를 차고 보스를 쓰러뜨려요'},
  {id:'watch40', name:'딸깍 리듬', desc:'현장 초시계의 네 번째 한 방을 누적 40번 넣어요'},
  {id:'watchKill20', name:'정시 마감', desc:'현장 초시계의 네 번째 한 방으로 적을 누적 20마리 쓰러뜨려요'},
  {id:'lubeCounter20', name:'미끄러지며 한 방', desc:'윤활 스프레이로 피한 뒤 반격을 누적 20번 넣어요'},
  {id:'knee60', name:'버티는 무릎', desc:'무릎 보호대로 피해를 누적 60 막아요'},
  {id:'kneeMob', name:'포위도 문제없어', desc:'적 3마리 이상에게 둘러싸인 채 무릎 보호대로 15번 버텨요'},
  {id:'wallet60', name:'돈으로 막는 장인', desc:'동전 방패 지갑으로 피해를 누적 60 막아요'},
  {id:'walletBig', name:'큰돈 방패', desc:'동전 방패 지갑으로 한 번에 피해 6 이상을 막아요'},
  {id:'battFull', name:'완충 한 방', desc:'배터리 3칸을 가득 채운 공격으로 적을 쓰러뜨려요'},
  {id:'drill2', name:'한 줄 꿰뚫기', desc:'전동 드릴 한 번에 앞뒤 두 적을 함께 쓰러뜨려요'},
  {id:'gear15', name:'맞물린 톱니', desc:'톱니 리듬이 3칸 다 돈 채로 적을 15번 더 쓰러뜨려요'},
  {id:'slam15', name:'코너로 몰아붙이기', desc:'권투 장갑으로 적을 벽에 15번 쾅 부딪혀요'},
  {id:'tape30', name:'눈금 읽기', desc:'노란 줄자로 이어 때린 공격을 누적 30번 해요'},
  {id:'tapeMax', name:'끝까지 잰 줄자', desc:'노란 줄자를 +60%까지 늘린 일격으로 적을 쓰러뜨려요'},
  {id:'skate25', name:'씽씽 돌진', desc:'롤러스케이트로 달려와 부딪혀 누적 25번 때려요'},
  {id:'skate6', name:'전속력', desc:'롤러스케이트로 6칸 이상 달려와 부딪혀 때려요'},
  {id:'whistle40', name:'현장 반장', desc:'현장 호루라기로 적을 누적 40번 멈춰 세워요'},
  {id:'whistle3', name:'모두 주목!', desc:'호루라기 한 번에 적 3마리 이상을 멈춰 세워요'},
  {id:'helmet10', name:'안전 제일', desc:'노란 안전모로 피해를 누적 10번 막아요'},
  {id:'helmetBig', name:'단단한 머리', desc:'노란 안전모로 한 번에 8 이상의 피해를 막아요'},
  {id:'charmAll', name:'부적 상자 완성', desc:'부적 여덟 가지를 모두 차 봐요'},
  {id:'thorn10', name:'따끔한 손님', desc:'압정 팔찌로 적을 누적 10마리 쓰러뜨려요'},
  {id:'plaster3', name:'한 번만 더', desc:'반창고 뭉치로 쓰러질 뻔한 순간을 누적 3번 버텨요'},
  {id:'well5', name:'소원 다섯 번', desc:'소원 우물에 누적 5번 동전을 던져요'},
  {id:'sigdodge', name:'필살기 읽기', desc:'보스 필살기를 맞지 않고 3번 넘겨요'},
  {id:'shop1', name:'고양이 손님', desc:'떠돌이 고양이 상점에서 처음 사요'},
  {id:'shop10', name:'단골 손님', desc:'고양이 상점에서 누적 10번 사요'},
  {id:'magnet5', name:'끌려가지 않아', desc:'자석 로봇이 끌어당길 때 5번 줄에서 비켜요'},
  {id:'magnetK', name:'자력 해제', desc:'자석 로봇을 누적 10마리 쓰러뜨려요'},
  {id:'gacha10', name:'뽑기 단골', desc:'캡슐 뽑기를 누적 10번 돌려요'},
  {id:'gachaJack', name:'대박 캡슐', desc:'캡슐 뽑기에서 장비 캡슐을 뽑아요'},
  {id:'anvil5', name:'떠돌이 대장장이', desc:'떠돌이 모루에서 장비를 누적 5번 두드려요'},
  {id:'bounty5', name:'현상금 사냥꾼', desc:'현상수배된 적을 제때 누적 5마리 잡아요'},
  {id:'bountyFast', name:'번개 체포', desc:'수배서를 뜯고 12턴 안에 수배범을 잡아요'},
  {id:'shadow5', name:'그림자 몰이', desc:'벽에 막힌 따라쟁이 그림자를 누적 5마리 쓰러뜨려요'},
  {id:'ambush20', name:'발소리 없이', desc:'살금 덧신 기습 한 방으로 적을 누적 20마리 쓰러뜨려요'},
  {id:'whet40', name:'날 선 연장', desc:'숫돌로 간 날로 누적 40번 때려요'},
  {id:'fire8', name:'불꽃 연출가', desc:'폭죽 상자 폭발로 다른 적을 누적 8마리 쓰러뜨려요'},
  {id:'fire2', name:'불꽃놀이', desc:'폭죽 상자 한 번의 폭발로 적 둘을 함께 쓰러뜨려요'},
  {id:'clock10', name:'멈춘 시간의 사냥꾼', desc:'괘종시계로 멈춘 적을 10마리 쓰러뜨려요'},
  {id:'guard100', name:'돌의 가호', desc:'수호 석상의 가호로 피해를 누적 100 막아요'},
  {id:'spark10', name:'찌릿찌릿', desc:'튀는 전선 불꽃으로 적을 누적 10마리 쓰러뜨려요'},
  {id:'tmap5', name:'보물 사냥꾼', desc:'보물 지도의 붉은 X에서 보물을 누적 5번 파내요'},
  {id:'rollDodge8', name:'비켜 서기', desc:'페인트 롤러의 돌진을 누적 8번 피해요'},
  {id:'rollDizzy', name:'어지러울 때 한 방', desc:'벽에 부딪혀 어지러운 페인트 롤러를 물리쳐요'},
  {id:'bonk10', name:'두더지 잡기 명수', desc:'뿅 두더지가 솟은 바로 그 턴에 누적 10번 때려요'},
  {id:'nest5', name:'둥지 털이', desc:'먼지 둥지를 누적 5개 부숴요'},
  {id:'oil8', name:'기름 잠그기', desc:'기름 깡통을 누적 8개 쓰러뜨려요'},
  {id:'oilQuick5', name:'한 방울도 못 줘', desc:'한 번도 기름칠을 못 한 기름 깡통을 누적 5개 쓰러뜨려요'},
  {id:'spring10', name:'용수철 피하기', desc:'용수철 인형이 뛰어내린 빨간 칸에서 누적 10번 비켜나요'},
  {id:'springDizzy5', name:'어질어질 틈', desc:'헛디뎌 어지러운 용수철 인형을 누적 5개 쓰러뜨려요'},
  {id:'lidOpen15', name:'빈틈 노리기', desc:'냄비뚜껑 기사가 뚜껑을 든 틈에 누적 15번 때려요'},
  {id:'clockQuiet8', name:'알람 끄기', desc:'자명종 로봇이 울리기 전에 누적 8대 쓰러뜨려요'},
  {id:'swapper10', name:'요술 상자 수집가', desc:'뒤바뀜 요술 상자를 누적 10개 부숴요'},
  {id:'swapStop8', name:'속임수 간파', desc:'뒤바뀜 요술 상자가 자리를 바꾸기 직전(?!)에 누적 8번 부숴요'},
  {id:'plumb10', name:'추 내리기', desc:'다림추 로봇을 누적 10대 부숴요'},
  {id:'plumbDodge10', name:'예측 빗나감', desc:'다림추가 내 자리와 내가 가던 앞 칸에 떨어질 때 둘 다 비켜 누적 10번 피해요'},
  {id:'brace10', name:'버팀목 걷어차기', desc:'버팀목 받침대를 누적 10개 부숴요'},
  {id:'braceNone10', name:'받칠 틈도 없이', desc:'버팀목 받침대가 한 번도 막기 전에 누적 10개 부숴요'},
  {id:'mimic10', name:'공구함 열어 보기', desc:'미믹 공구함을 누적 10개 부숴요'},
  {id:'mimicSpot10', name:'수상한 상자', desc:'미믹 공구함이 덥석 물기 전에 먼저 때려 누적 10번 정체를 밝혀요'},
  {id:'reel10', name:'줄 끊기', desc:'낚싯줄 릴을 누적 10개 부숴요'},
  {id:'reelDodge10', name:'안 낚여요', desc:'낚싯줄 릴이 줄을 감을 때 줄 밖으로 비켜 누적 10번 피해요'},
  {id:'tbox10', name:'타이머 해체반', desc:'타이머 상자를 터지기 전에 누적 10개 부숴요'},
  {id:'tboxDodge10', name:'펑! 한 발 밖', desc:'타이머 상자가 터질 때 한 번도 안 맞고 누적 10번 비켜요'},
  {id:'mender10', name:'공구함 압수', desc:'수리 공구함을 누적 10개 부숴요'},
  {id:'hone10', name:'숫돌 깨기', desc:'숫돌 로봇을 누적 10대 부숴요'},
  {id:'honeNone10', name:'날 세우기 전에', desc:'숫돌 로봇이 한 번도 날을 갈아 주기 전에 누적 10대 부숴요'},
  {id:'jack10', name:'잭 내리기', desc:'잭 로봇을 누적 10대 부숴요'},
  {id:'jackDrop10', name:'쉬지 않는 망치', desc:'두 칸 넘게 올라간 잭 로봇을 때려 누적 10번 끌어내려요'},
  {id:'cord10', name:'코드 뽑기', desc:'연장선 로봇을 누적 10대 부숴요'},
  {id:'cordHit15', name:'팽팽한 줄 끝', desc:'줄이 팽팽하게 당겨진 연장선 로봇을 누적 15번 때려요'},
  {id:'gauge10', name:'바늘 고치기', desc:'압력계 로봇을 누적 10대 부숴요'},
  {id:'gaugeHit15', name:'기세 등등', desc:'내 체력이 70% 넘게 남았을 때 겁먹은 압력계 로봇을 누적 15번 때려요'},
  {id:'roomba10', name:'청소기 수거', desc:'로봇 청소기를 누적 10대 부숴요'},
  {id:'roombaHit15', name:'구석으로 몰아', desc:'벽에 두 면 넘게 막힌 칸(구석·좁은 통로)에 낀 로봇 청소기를 누적 15번 때려요'},
  {id:'scaffold10', name:'비계 철거', desc:'비계 로봇을 누적 10대 부숴요'},
  {id:'scaffoldHit15', name:'혼자 선 비계', desc:'곁(둘레 8칸)에 다른 적이 하나도 없는 비계 로봇을 누적 15번 때려요'},
  {id:'suction10', name:'뽁! 떼어 내기', desc:'흡착판 로봇을 누적 10대 부숴요'},
  {id:'vial10', name:'수평 맞추기 끝', desc:'수평계 로봇을 누적 10대 부숴요'},
  {id:'vialHit15', name:'나란히 서서 한 방', desc:'수평계 로봇과 가로로 나란히 서서(같은 줄) 누적 15번 때려요'},
  {id:'suctionHit15', name:'벽에서 떼어 놓고', desc:'벽에서 떨어진(곁에 벽이 하나도 없는) 흡착판 로봇을 누적 15번 때려요'},
  {id:'plate10', name:'철판 벗기기', desc:'철판 로봇을 누적 10대 부숴요'},
  {id:'plateHit15', name:'떨어진 틈으로', desc:'철판이 떨어진 철판 로봇을 누적 15번 때려요'},
  {id:'cclamp10', name:'클램프 풀기 장인', desc:'C클램프 로봇을 누적 10대 부숴요'},
  {id:'gripFree15', name:'나사 반대로', desc:'C클램프 로봇에게 물린 채 때려 누적 15번 풀려나요'},
  {id:'bellows10', name:'풀무 바람 빼기', desc:'풀무 로봇을 누적 10대 부숴요'},
  {id:'bellowsPop15', name:'부풀 때 푹', desc:'바람을 들이켜 부푼 풀무 로봇을 때려 누적 15번 바람을 빼요'},
  {id:'seesaw10', name:'시소 멈추기', desc:'시소 로봇을 누적 10대 부숴요'},
  {id:'seesawOpen20', name:'기울 때를 노려', desc:'공격 자세로 기운(방어 0) 시소 로봇을 누적 20번 때려요'},
  {id:'ratchet10', name:'톱니 풀기', desc:'라쳇 렌치 로봇을 누적 10대 부숴요'},
  {id:'ratchetReset10', name:'찰칵 끊기', desc:'라쳇 렌치가 두 번 넘게 조였을 때 물러나 톱니를 누적 10번 풀어요'},
  {id:'dustpan10', name:'쓰레받기 비우기', desc:'쓰레받기 로봇을 누적 10대 부숴요'},
  {id:'panNone10', name:'쓸어 담기 전에', desc:'쓰레받기 로봇이 한 번도 부스러기를 쓸어 담기 전에 누적 10대 부숴요'},
  {id:'mendNone10', name:'고칠 틈도 없이', desc:'수리 공구함을 한 번도 고치기 전에 누적 10개 부숴요'},
  {id:'fogger10', name:'환기 완료', desc:'연기 깡통을 누적 10개 부숴요'},
  {id:'fogClear10', name:'연기 걷어 내기', desc:'연기에 휩싸인 채 연기 깡통을 부숴 시야를 되찾기 누적 10번'},
  {id:'sprayer10', name:'분무기 잠그기', desc:'페인트 분무기를 누적 10대 부숴요'},
  {id:'coneDodge10', name:'물감 안 묻히기', desc:'페인트 분무기가 부채꼴로 물감을 뿜을 때 옆으로 비켜 누적 10번 피해요'},
  {id:'grinder10', name:'불티 끄기', desc:'그라인더를 누적 10대 부숴요'},
  {id:'grindDodge10', name:'바짝 붙거나 멀리', desc:'그라인더가 2칸 둘레로 불티를 튀길 때 바로 옆이나 3칸 밖으로 비켜 누적 10번 피해요'},
  {id:'tacker10', name:'타카 압수', desc:'타카 총을 누적 10대 부숴요'},
  {id:'tackDodge10', name:'엑스 자 비켜 서기', desc:'타카 총이 대각선으로 철심을 쏠 때 가로·세로 칸으로 비켜 누적 10번 피해요'},
  {id:'torch10', name:'불꽃 끄기 전문가', desc:'용접 토치를 누적 10대 부숴요'},
  {id:'torchDodge10', name:'십자 불꽃 피하기', desc:'용접 토치가 십자 불꽃을 뿜을 때 대각선으로 비켜 누적 10번 피해요'},
  {id:'laser10', name:'수평 맞추기 끝', desc:'레이저 수평기를 누적 10대 부숴요'},
  {id:'laserDodge10', name:'빨간 줄 넘기', desc:'레이저 수평기가 빨간 줄을 긋고 쏠 때 줄에서 비켜 누적 10번 피해요'},
  {id:'mallet10', name:'망치 압수', desc:'고무망치 로봇을 누적 10대 부숴요'},
  {id:'mirror10', name:'거울 정리', desc:'번쩍 손거울을 누적 10개 치워요'},
  {id:'mirrorDull15', name:'흐린 틈 노리기', desc:'번쩍 손거울이 흐릴 때 누적 15번 때려요'},
  {id:'malletDodge10', name:'헛방 유도', desc:'고무망치 로봇이 망치를 들었을 때 비켜서 누적 10번 헛치게 해요'},
  {id:'claw10', name:'집게 압수', desc:'동전 집게를 누적 10대 붙잡아요'},
  {id:'clawBack10', name:'내 동전 돌려줘', desc:'동전 집게가 훔쳐 간 동전을 누적 10번 되찾아요'},
  {id:'piggy10', name:'저금통 사냥꾼', desc:'도망 저금통을 누적 10마리 붙잡아요'},
  {id:'pigLast', name:'아슬아슬 붙잡기', desc:'사라지기 2턴 전 도망 저금통을 붙잡아요'},
  {id:'clockbot12', name:'늦잠 지킴이', desc:'자명종 로봇을 누적 12대 쓰러뜨려요'},
  {id:'lid10', name:'뚜껑 따기', desc:'냄비뚜껑 기사를 누적 10개 쓰러뜨려요'}
];

/* ───────── 소리 ───────── */
let actx = null, out = null, musicG = null, verb = null;
function audio(){ if(actx) return actx; try{
  actx = new (window.AudioContext || window.webkitAudioContext)();
  // 마스터: 압축기(소리 뭉침) + 작은 방 울림
  const comp = actx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .18; comp.connect(actx.destination);
  out = actx.createGain(); out.gain.value = .9; out.connect(comp);
  const n = Math.floor(actx.sampleRate * 1.1), ir = actx.createBuffer(2, n, actx.sampleRate);
  for(let c = 0; c < 2; c++){ const d = ir.getChannelData(c); for(let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
  const cv = actx.createConvolver(); cv.buffer = ir; verb = actx.createGain(); verb.gain.value = .22; verb.connect(cv).connect(comp);
  musicG = actx.createGain(); musicG.gain.value = save.set.music ? .45 : 0; musicG.connect(out); const mv = actx.createGain(); mv.gain.value = .5; musicG.connect(mv).connect(verb);
}catch(e){} return actx; }
function tone(f, d, type, v, dest, when, slide, wet){
  const a = audio(); if(!a) return; if(dest !== musicG && !save.set.sfx) return;
  const t = when || a.currentTime, o = a.createOscillator(), g = a.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if(slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v || .05, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(dest || out); if(wet && verb && dest !== musicG){ const w = a.createGain(); w.gain.value = wet; g.connect(w).connect(verb); }
  o.start(t); o.stop(t + d + .05);
}
let noiseBuf = null;
// 거르는 소음: type lowpass/bandpass/highpass, f → f2 로 훑기
function noise(d, v, f, type, f2, when, q, dest){
  const a = audio(); if(!a || (dest !== musicG && !save.set.sfx)) return;
  if(!noiseBuf){ const n = a.sampleRate * 2; noiseBuf = a.createBuffer(1, n, a.sampleRate); const x = noiseBuf.getChannelData(0); for(let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; }
  const t = when || a.currentTime, s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
  s.buffer = noiseBuf; fl.type = type || 'lowpass'; fl.frequency.setValueAtTime(f || 1200, t); if(f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d); fl.Q.value = q || 1;
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v || .1, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  s.connect(fl).connect(g).connect(dest || out); if(verb && dest !== musicG){ const w = a.createGain(); w.gain.value = .35; g.connect(w).connect(verb); }
  s.start(t, Math.random() * 1.5); s.stop(t + d + .05);
}
const thump = (f, d, v, when) => tone(f, d, 'sine', v, null, when, Math.max(30, f * .32));
const whoosh = (d, v, up, when) => noise(d, v, up ? 300 : 2600, 'bandpass', up ? 2600 : 300, when, 1.6);
function sfx(n){
  if(!audio()) return;
  const t = actx.currentTime, r = 1 + (Math.random() - .5) * .12;
  switch(n){
    case 'step': noise(.035, .025, 900 * r, 'bandpass', 500, null, 2); tone(140 * r, .03, 'triangle', .012); break;
    case 'hit': noise(.05, .16, 3200 * r, 'bandpass', 900, null, 1.2); thump(170 * r, .12, .16); tone(420 * r, .05, 'square', .018, null, null, 180); break;
    case 'crit': noise(.08, .2, 5000, 'bandpass', 1200, null, 1); thump(150, .2, .22); tone(1240 * r, .35, 'square', .014, null, t + .01, 1180, .5); tone(1870 * r, .3, 'sine', .02, null, t + .01, null, .5); whoosh(.18, .07, false); break;
    case 'hurt': thump(120, .18, .2); noise(.12, .1, 700, 'lowpass', 200); tone(220, .16, 'sawtooth', .03, null, null, 90); break;
    case 'kill': noise(.25, .12, 1800, 'bandpass', 400, null, .8); thump(110, .22, .14); [784, 1175].forEach((f, i) => tone(f * r, .14, 'triangle', .035, null, t + .04 + i * .05, null, .4)); break;
    case 'pick': tone(988, .07, 'sine', .04, null, null, null, .4); tone(1319, .12, 'sine', .035, null, t + .05, null, .5); break;
    case 'gold': tone(1568, .06, 'triangle', .03, null, null, null, .3); tone(2093, .12, 'sine', .025, null, t + .04, null, .5); break;
    case 'heal': [523, 659, 784, 1047].forEach((f, i) => tone(f, .3, 'sine', .035, null, t + i * .05, null, .6)); noise(.4, .03, 3000, 'highpass', 6000); break;
    case 'level': [392, 523, 659, 784, 1047].forEach((f, i) => { tone(f, .3, 'triangle', .04, null, t + i * .07, null, .6); tone(f * 2, .25, 'sine', .015, null, t + i * .07 + .01, null, .6); }); noise(.7, .04, 2000, 'highpass', 8000, t + .3); break;
    case 'stairs': [784, 659, 523, 392].forEach((f, i) => { tone(f, .2, 'triangle', .035, null, t + i * .07, null, .5); noise(.04, .04, 1200, 'bandpass', 600, t + i * .07, 2); }); break;
    case 'boss': thump(70, 1.2, .3); noise(1, .14, 1400, 'lowpass', 120); [98, 147, 196].forEach(f => tone(f, 1.4, 'sawtooth', .022, null, t + .02, f * .97, .7)); tone(49, 1.6, 'triangle', .1, null, t, 41); break;
    case 'bomb': thump(90, .5, .3); noise(.6, .22, 2200, 'lowpass', 90); noise(.2, .08, 4000, 'highpass', 1500); break;
    case 'whirl': whoosh(.32, .14, true); whoosh(.3, .1, false, t + .12); thump(130, .14, .12, t + .05); break;
    case 'dash': whoosh(.22, .16, true); tone(300, .2, 'sine', .03, null, null, 900); break;
    case 'ult': noise(.5, .1, 400, 'bandpass', 5000, null, 2); [523, 784, 1047].forEach((f, i) => tone(f, .9, 'triangle', .03, null, t + .3 + i * .03, null, .8)); thump(80, .7, .3, t + .32); noise(.9, .18, 3000, 'lowpass', 150, t + .32); break;
    case 'warn': tone(880, .07, 'square', .018); tone(880, .07, 'square', .018, null, t + .12); break;
    case 'win': [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { tone(f, .6, 'triangle', .045, null, t + i * .1, null, .7); tone(f / 2, .6, 'sine', .03, null, t + i * .1); }); break;
    case 'lose': [392, 330, 262, 196].forEach((f, i) => tone(f, .5, 'triangle', .045, null, t + i * .16, null, .6)); thump(80, .8, .2, t + .64); break;
    case 'ui': tone(740, .04, 'sine', .028); tone(1110, .05, 'sine', .016, null, t + .025); break;
    case 'bump': thump(110, .08, .1); noise(.04, .05, 600, 'lowpass'); break;
    case 'shoot': whoosh(.16, .07, false); tone(900, .12, 'sine', .025, null, null, 300); break;
  }
}
const vib = ms => { if(save.set.vib && navigator.vibrate) try{ navigator.vibrate(ms); }catch(e){} };
const Music = {
  t:null, next:0, step:0, mode:0,
  start(){ if(!audio() || this.t) return; this.next = actx.currentTime + .1; this.t = setInterval(() => this.tick(), 60); },
  tick(){
    const progs = [[[0, 3, 7], [5, 8, 12], [3, 7, 10], [7, 10, 14]], [[0, 3, 7], [8, 12, 15], [5, 8, 12], [7, 11, 14]]];
    const prog = progs[boss ? 1 : 0], spb = boss ? .22 : .32;
    while(this.next < actx.currentTime + .25){
      const s = this.step, ch = prog[Math.floor(s / 8) % 4], b = s % 8, f = n => 440 * Math.pow(2, (n - 69) / 12), root = 45 + (areaIdx() % 3) * 2;
      if(b === 0) ch.forEach(n => tone(f(root + 12 + n), spb * 7.5, 'sine', .012, musicG, this.next));
      if(b % 4 === 0 || (boss && b % 2 === 0)) tone(f(root + ch[0] - 12), spb * 2, 'triangle', .05, musicG, this.next);
      if([0, 3, 5, 6].includes(b)) tone(f(root + 24 + ch[(b + Math.floor(s / 8)) % 3]), spb * .9, boss ? 'square' : 'sine', boss ? .008 : .014, musicG, this.next);
      const T0 = this.next; // 부드러운 북: 큰북·찰랑
      if(b === 0 || b === 4 || (boss && b === 6)){ tone(boss ? 70 : 62, .22, 'sine', boss ? .1 : .07, musicG, T0, 38); }
      if(b % 2 === 1) noise(.035, boss ? .028 : .016, 7000, 'highpass', null, T0, 1, musicG);
      if(boss && b === 4) noise(.12, .05, 1800, 'bandpass', 700, T0, 1.2, musicG);
      this.step++; this.next += spb;
    }
  }
};
const applyAudio = () => { if(musicG) musicG.gain.value = save.set.music ? .45 : 0; };

/* ───────── 런 상태 ───────── */
let state = 'menu', run = null, map = null, mw = 0, mh = 0, seen = null, vis = null, foes = [], items = [], fx = [], texts = [], boss = null;
let anim = 0, turnLock = false, cam = {x:0, y:0}, bossIntro = null;
const areaIdx = () => run ? Math.min(AREAS.length - 1, Math.floor((run.floor - 1) / FLOORS_PER)) : 0;
const area = () => AREAS[areaIdx()];
const DEEP_BOSS_EVERY = 5; // 깊은 창고는 5층마다 '창고 지기'가 지켜요
const isBossFloor = f => f <= TOTAL_FLOORS ? f % FLOORS_PER === 0 : (f - TOTAL_FLOORS) % DEEP_BOSS_EVERY === 0;
const deepBossNo = f => f > TOTAL_FLOORS ? (f - TOTAL_FLOORS) / DEEP_BOSS_EVERY : 0;

function hubLv(id){ return save.hub[id] || 0; }
function newRun(startArea, weekly){
  const seed = weekly ? weeklySeed() : Math.floor(Math.random() * 1e9);
  const startW = Math.min(WEAPONS.length - 1, hubLv('start'));
  run = {seed, weekly:!!weekly, floor:startArea * FLOORS_PER + 1, startArea, lv:1 + startArea * 3, xp:0, kills:0, gold:0, turns:0, floorTurns:0,
    baseHp:36 + hubLv('hp') * 8 + startArea * 18, baseAtk:3 + hubLv('atk') + startArea * 2, baseDef:hubLv('def') + startArea,
    hp:0, weapon:{...WEAPONS[startW], plus:0}, armor:{...ARMORS[Math.min(startArea, 2)], plus:0}, bag:[], mats:{wood:0, tile:0, paint:0, bolt:0, gear:0},
    usedHeal:false, areaHeal:false, sight:4 + hubLv('sight'), bombKills:0, bossesThisRun:0, x:0, y:0};
  run.hp = maxHp();
  for(let i = 0; i < hubLv('band'); i++) run.bag.push({k:'band'});
  if(startArea > 0) run.bag.push({k:'coffee'});
  save.stats.runs++;
  buildFloor();
}
function weeklySeed(){ const wk = window.GameRank ? GameRank.weekKey() : '0'; let h = 7; for(const c of wk) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }
function maxHp(){ return run.baseHp + (run.lv - 1) * 4 + (run.bonusHp || 0); }
function atk(){ return run.baseAtk + run.weapon.atk + run.weapon.plus + (run.bonusAtk || 0) + (run.wellAtk || 0); }
function def(){ return run.baseDef + run.armor.def + run.armor.plus + (run.bonusDef || 0); }
function xpNeed(){ return Math.floor(6 + run.lv * 5 + Math.pow(run.lv, 1.6) * 1.5); }

/* ───────── 지도 만들기 ───────── */
// 층 분위기: 3층부터 가끔 층 전체에 특별한 일이 생겨요
const FLOOR_MODS = {
  dark:  {name:'정전', ic:'🕯️', desc:'불이 나갔어요. 시야가 좁지만 금화가 1.6배'},
  rush:  {name:'마감 날', ic:'⏰', desc:'일꾼 로봇이 잔뜩! 경험치 1.3배'},
  sale:  {name:'창고 대방출', ic:'📦', desc:'바닥에 물건이 훨씬 많아요'},
  quiet: {name:'조용한 밤', ic:'🌙', desc:'모두 잠들었어요. 살금살금 지나가요'}
};
const modIs = id => run && run.mod === id;
function buildFloor(){
  R = rng(run.seed * 131 + run.floor * 7919);
  const bossF = isBossFloor(run.floor);
  mw = bossF ? 21 : 40; mh = bossF ? 19 : 30;
  map = new Uint8Array(mw * mh); // 0 벽 1 바닥 2 계단
  seen = new Uint8Array(mw * mh); vis = new Uint8Array(mw * mh);
  foes = []; items = []; fx = []; texts = []; boss = null;
  run.mod = (!bossF && run.floor >= 3 && R() < .38) ? pick(Object.keys(FLOOR_MODS)) : null;
  const rooms = [];
  if(bossF){
    rooms.push({x:2, y:2, w:mw - 4, h:mh - 4});
    carve(rooms[0]);
    // 기둥
    for(const [px, py] of [[6, 6], [mw - 7, 6], [6, mh - 7], [mw - 7, mh - 7]]) map[py * mw + px] = 0;
  } else {
    for(let t = 0; t < 120 && rooms.length < 9; t++){
      const w = ri(5, 10), h = ri(4, 8), x = ri(1, mw - w - 2), y = ri(1, mh - h - 2);
      if(rooms.some(r => x < r.x + r.w + 1 && x + w + 1 > r.x && y < r.y + r.h + 1 && y + h + 1 > r.y)) continue;
      rooms.push({x, y, w, h});
    }
    rooms.forEach(carve);
    // 방 잇기: 가까운 순서대로
    const order = rooms.slice().sort((a, b) => (a.x + a.y * .5) - (b.x + b.y * .5));
    for(let i = 1; i < order.length; i++) corridor(center(order[i - 1]), center(order[i]));
    // 고리 한두 개
    for(let i = 0; i < 2; i++) corridor(center(pick(rooms)), center(pick(rooms)));
  }
  const first = rooms[0];
  run.x = first.x + 1 + Math.floor(R() * (first.w - 2)); run.y = first.y + 1 + Math.floor(R() * (first.h - 2));
  if(bossF){ run.x = Math.floor(mw / 2); run.y = mh - 4; }
  // 계단
  if(!bossF){
    let far = rooms[0], fd = 0;
    for(const r of rooms){ const c = center(r), d = Math.abs(c[0] - run.x) + Math.abs(c[1] - run.y); if(d > fd){ fd = d; far = r; } }
    const [sx, sy] = center(far); map[sy * mw + sx] = 2; run.stairs = [sx, sy];
  } else run.stairs = null;
  // 적
  const ai = areaIdx(), deep = Math.max(0, run.floor - TOTAL_FLOORS); // 20층 이후는 깊은 창고
  const scale = 1 + (run.floor - 1) * .09 + deep * .06;
  if(bossF){
    const dn = deepBossNo(run.floor), wk = 1 + (run.weekly ? .1 : 0);
    if(dn){
      // 창고 지기: 앞 보스들의 모습으로 돌아가며 나오고, 힘은 마지막 보스보다 조금씩 세져요
      const order = ['sawbot', 'golem', 'octo', 'mainbot'], kind = order[(dn - 1) % order.length], M = FOES.mainbot;
      const pw = (1 + (1 + (TOTAL_FLOORS - 1) * .09 - 1) * .5) * (1 + .12 * dn) * wk;
      boss = spawnFoe(kind, Math.floor(mw / 2), 5, 1);
      boss.hp = boss.max = Math.round(M.hp * pw); boss.atk = Math.round(M.atk * (1 + (pw - 1) * .8)); boss.def = Math.round(M.def * (1 + (pw - 1) * .6)); boss.xp = Math.round(M.xp * (1 + (pw - 1) * .5));
      boss.name = '창고 지기 ' + FOES[kind].name; boss.deep = true;
      toast(`${boss.name}${J(FOES[kind].name, '이', '가').slice(-1)} 지키고 있어요`, true); sfx('boss'); bossIntro = {t:0, max:2.6, sub:'깊은 창고를 지키는 그림자'};
    } else {
      const kind = area().boss;
      boss = spawnFoe(kind, Math.floor(mw / 2), 5, (1 + (scale - 1) * .5) * wk);
      toast(`${J(FOES[kind].name, '이', '가')} 지키고 있어요`, true); sfx('boss'); bossIntro = {t:0, max:2.6, sub:area().name + '의 주인'};
    }
  } else {
    const n = Math.round((6 + Math.floor(run.floor * .8) + Math.floor(deep * .5)) * (modIs('rush') ? 1.5 : 1));
    for(let i = 0; i < n; i++){
      const r = pick(rooms.slice(1)); if(!r) break;
      const x = r.x + ri(0, r.w - 1), y = r.y + ri(0, r.h - 1);
      if(map[y * mw + x] !== 1 || foeAt(x, y)) continue;
      const pool = deep > 0 ? AREAS[ri(2, 4)].foes : area().foes;
      const f = spawnFoe(pick(pool), x, y, scale);
      f.sleep = modIs('quiet') || R() < .45;
    }
    // 먼지 둥지: 2층부터 가끔, 가만히 있으면서 네 턴마다 먼지 뭉치를 낳아요
    if(run.floor >= 2 && !deep && R() < .45){ const nn = run.floor >= 8 ? 2 : 1;
      for(let i = 0, tries = 0; i < nn && tries < 30; tries++){ const r = pick(rooms.slice(1)); if(!r) break; const x = r.x + ri(0, r.w - 1), y = r.y + ri(0, r.h - 1);
        if(map[y * mw + x] !== 1 || foeAt(x, y) || itemAt(x, y)) continue; const f = spawnFoe('nest', x, y, scale); f.cd = 2 + i; f.kids = 0; i++; } }
    // 물건
    const ni = 5 + ri(0, 3) + (modIs('sale') ? 6 : 0);
    for(let i = 0; i < ni; i++){ const r = pick(rooms), x = r.x + ri(0, r.w - 1), y = r.y + ri(0, r.h - 1); if(map[y * mw + x] === 1 && !itemAt(x, y)) items.push(rollItem(x, y)); }
    for(let i = 0; i < 4; i++){ const r = pick(rooms), x = r.x + ri(0, r.w - 1), y = r.y + ri(0, r.h - 1); if(map[y * mw + x] === 1 && !itemAt(x, y)) items.push({x, y, k:'gold', v:Math.round((ri(3, 8) + run.floor) * (modIs('dark') ? 1.6 : 1))}); }
    // 방 사건: 커피 머신, 수상한 공구함, 도전의 종 (2층부터 한 층에 하나쯤)
    if(run.floor >= 3 && R() < .32){ for(let k = 0; k < 20; k++){ const r = pick(rooms.slice(1)); if(!r) break; const x = r.x + ri(1, Math.max(1, r.w - 2)), y = r.y + ri(1, Math.max(1, r.h - 2)); if(map[y * mw + x] === 1 && !itemAt(x, y) && !foeAt(x, y)){ items.push({x, y, k:'ev', ev:'shop'}); break; } } }
    if(run.floor >= 2 && R() < .65){ const ev = pick(['machine', 'toolbox', 'bell', 'well', 'anvil', 'gacha', 'tmap', 'bounty', 'statue', 'clock', 'whet', 'forge', 'lock', 'domino', 'fan', 'sprink', 'vac', 'flood', 'breaker', 'scale', 'air', 'nailgun', 'epoxy', 'emag', 'gen', 'press', 'hoist', 'ringsaw', 'miter', 'sander', 'lathe', 'marker', 'file', 'blueprint', 'tarp', 'pack', 'hush', 'pylon', 'awl', 'tipjar', 'ktimer', 'towel', 'cell', 'basket', 'order', 'loupe']); for(let k = 0; k < 20; k++){ const r = pick(rooms.slice(1)); if(!r) break; const x = r.x + ri(1, Math.max(1, r.w - 2)), y = r.y + ri(1, Math.max(1, r.h - 2)); if(map[y * mw + x] === 1 && !itemAt(x, y) && !foeAt(x, y)){ items.push({x, y, k:'ev', ev}); break; } } }
  }
  run.floorTurns = 0; run.ktm = null; run.chkN = 0; run.stuck = 0; run.gripF = null; run.wellAtk = 0; run.guardT = 0; run.freezeT = 0; run.plasterUsed = false; run.helmetUsed = false; run.lockBox = null; goo.clear();
  if(run.mod){ const m = FLOOR_MODS[run.mod]; setTimeout(() => toast(`${m.ic} ${run.floor}층 ${m.name} · ${m.desc}`, true), 900); save.stats.mods = save.stats.mods || {}; save.stats.mods[run.mod] = 1; save.stats.modFloors = (save.stats.modFloors || 0) + 1; if(Object.keys(save.stats.mods).length >= 4) grant('mods4'); }
  if(charmIs('compass')) revealCompass();
  computeVis();
  cam.x = run.x; cam.y = run.y;
  R = Math.random; // 전투 난수는 그때그때
  updateHud(); persistRun();
}
function carve(r){ for(let y = r.y; y < r.y + r.h; y++) for(let x = r.x; x < r.x + r.w; x++) map[y * mw + x] = 1; }
function center(r){ return [r.x + Math.floor(r.w / 2), r.y + Math.floor(r.h / 2)]; }
function corridor([x1, y1], [x2, y2]){
  let x = x1, y = y1; const horizFirst = R() < .5;
  const stepX = () => { while(x !== x2){ x += Math.sign(x2 - x); if(!map[y * mw + x]) map[y * mw + x] = 1; } };
  const stepY = () => { while(y !== y2){ y += Math.sign(y2 - y); if(!map[y * mw + x]) map[y * mw + x] = 1; } };
  if(horizFirst){ stepX(); stepY(); } else { stepY(); stepX(); }
}
function spawnFoe(kind, x, y, scale){
  const d = FOES[kind];
  const f = {kind, x, y, rx:x, ry:y, hp:Math.round(d.hp * scale), atk:Math.round(d.atk * (1 + (scale - 1) * .8)), def:Math.round(d.def * (1 + (scale - 1) * .6)), xp:Math.round(d.xp * (1 + (scale - 1) * .5)),
    ai:d.ai, col:d.col, name:d.name, boss:!!d.boss, size:d.size || 1, ghost:!!d.ghost, cd:0, held:0, sleep:false, flash:0, phase:0, tele:null};
  if(kind === 'mimic') f.disg = true;
  f.max = f.hp; foes.push(f); return f;
}
function rollItem(x, y){
  const luck = hubLv('luck'), r = R(), fl = run.floor;
  if(r < .32) return {x, y, k:'band'};
  if(r < .40) return {x, y, k:'coffee'};
  if(r < .48) return {x, y, k:pick(['glue', 'tape', 'bomb'])};
  if(r < .55) return {x, y, k:pick(['whet', 'patch'])};
  if(fl >= 2 && r < .61){ const id = pick(Object.keys(CHARMS)); return {x, y, k:'charm', it:{charm:id, name:CHARMS[id].name}}; }
  const tier = clamp(Math.floor(fl / 3) + (R() < .2 + luck * .06 ? 1 : 0) - (R() < .3 ? 1 : 0), 0, 99);
  const br = fl >= 2 ? rollBrand(.3) : null;
  if(r < .78) { const w = WEAPONS[clamp(tier, 0, WEAPONS.length - 1)]; return {x, y, k:'weapon', it:{...w, plus:R() < .25 + luck * .05 ? ri(1, 2) : 0, brand:br}}; }
  const a = ARMORS[clamp(tier, 0, ARMORS.length - 1)]; return {x, y, k:'armor', it:{...a, plus:R() < .25 + luck * .05 ? ri(1, 2) : 0, brand:br}};
}
const J = (w, a, b) => { w = String(w); const c = w.charCodeAt(w.length - 1); const has = c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 > 0 : '013678'.includes(w.slice(-1)); return w + (has ? a : b); };
const inMap = (x, y) => x >= 0 && y >= 0 && x < mw && y < mh;
const walk = (x, y) => inMap(x, y) && map[y * mw + x] > 0;
const foeAt = (x, y) => foes.find(f => !f.dead && (f.boss ? Math.abs(f.x - x) <= 0 && Math.abs(f.y - y) <= 0 || bossCovers(f, x, y) : f.x === x && f.y === y));
function bossCovers(f, x, y){ return f.boss && x >= f.x && x <= f.x + 1 && y >= f.y && y <= f.y + 1; } // 보스는 2×2
const itemAt = (x, y) => items.find(i => i.x === x && i.y === y);

/* 시야: 둘레 칸까지 직선을 그어 벽에 막히면 멈춰요 */
function computeVis(){
  vis.fill(0);
  const r0 = run.sight + (isBossFloor(run.floor) ? 6 : 0) + (charmIs('lens') ? 2 : 0) - (modIs('dark') ? 1 : 0), r = run.fogT > 0 ? Math.max(2, r0 - FOG_R) : r0; // 연기 깡통: 연기 속이면 시야 -3
  for(let a = 0; a < 360; a += 2){
    const dx = Math.cos(a * Math.PI / 180), dy = Math.sin(a * Math.PI / 180);
    let x = run.x + .5, y = run.y + .5;
    for(let i = 0; i <= r; i++){
      const tx = Math.floor(x), ty = Math.floor(y);
      if(!inMap(tx, ty)) break;
      vis[ty * mw + tx] = 1; seen[ty * mw + tx] = 1;
      if(!map[ty * mw + tx]) break;
      x += dx; y += dy;
    }
  }
}

/* ───────── 턴 ───────── */
function playerAct(dx, dy){
  if(state !== 'play' || turnLock || bossIntro) return;
  if(dashArmed){ doDash(dx, dy); return; }
  if(dx === 0 && dy === 0){ run.lastMv = null; if(charmIs('batt') && (run.batN || 0) < BATT_MAX){ run.batN = (run.batN || 0) + 1; texts.push({x:run.x + .5, y:run.y - .7, v:'🔋 ' + run.batN + '/' + BATT_MAX, t:.7, c:CHARMS.batt.col}); fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.3, max:.3, c:CHARMS.batt.col}); sfx('ui'); } endTurn(); log('한 턴 쉬었어요'); return; }
  const nx = run.x + dx, ny = run.y + dy;
  if(dx) run.face = dx;
  const f = foeAt(nx, ny);
  if(f){ const lm = run.lastMv; run.skGo = charmIs('skate') && lm && lm[0] === dx && lm[1] === dy && (run.skN || 0) >= SK_N ? run.skN : 0; run.lastMv = null; attack(f); run.skGo = 0; run.skN = 0; endTurn(); return; }
  if(!walk(nx, ny)){ sfx('bump'); bumpT = .12; bumpDir = [dx, dy]; return; }
  if(run.gripF){ const g = run.gripF; if(g.dead || Math.max(Math.abs(g.x - run.x), Math.abs(g.y - run.y)) > 1) run.gripF = null; else { bumpT = .12; bumpDir = [dx, dy]; sfx('bump'); save.stats.gripHeld = (save.stats.gripHeld || 0) + 1; texts.push({x:run.x + .5, y:run.y - .6, v:'🗜️ 꽉 물려 못 움직여요', t:.8, c:'#5C7CFA'}); fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.3, max:.3, c:'#5C7CFA'}); log('C클램프에 물려 한 걸음도 못 뗐어요 · 때리면 풀려요'); endTurn(); return; } }
  if(run.stuck > 0){ run.stuck--; goo.delete(run.y * mw + run.x); bumpT = .12; bumpDir = [dx, dy]; sfx('bump'); fx.push({ring:true, x:run.x + .5, y:run.y + .7, t:.3, max:.3, c:'#E8D9A8'}); log('끈적이에서 발을 떼어냈어요'); endTurn(); return; }
  { const lm = run.lastMv; run.skN = lm && lm[0] === dx && lm[1] === dy ? (run.skN || 0) + 1 : 1; }
  run.x = nx; run.y = ny; heroWalk = .22; sfx('step'); tut.moves++; run.lastMv = [dx, dy];
  if(goo.has(ny * mw + nx)){ run.stuck = 1; toast('끈적이를 밟았어요. 한 턴 묶여요'); }
  const it = itemAt(nx, ny); if(it) pickUp(it);
  endTurn();
}
let bumpT = 0, bumpDir = [0, 0], shake = 0;
const EPOXY_R = 2, EPOXY_T = 3, EPOXY_G = 10; // 에폭시 통: 둘레 2칸(체비셰프) 비보스 적을 3턴 굳혀요. 아무도 없으면 동전 10
const NAIL_LEN = 8; // 못 박는 기계: 네 방향으로 벽까지(최대 8칸) 못을 쏴 줄의 적마다 피해
const LATHE_N = 6, LATHE_K = .5; // 목선반: 다음 공격 6번이 내 곁(체비셰프 1)의 다른 적도 50% 피해로 휘감아요(보스 포함)
const TARP_N = 3, TARP_K = .5, TARP_BIG = 5; // 방수포: 주운 뒤 받는 피해 3번을 절반(최소 1)씩 줄여요
const SS_DEF = 4, SS_ATK = 1.6; // 시소 로봇: 턴마다 방어 자세(방어 +4)와 공격 자세(방어 0, 공격 ×1.6)를 번갈아요 — 공격 자세일 때 때리면 잘 들어가요
const JK_MAX = 4; // 잭 로봇: 안 맞은 턴마다 방어 +1(최대 4), 맞으면 0
const BP_N = 6; // 설계 도면: 주운 뒤 보스 빼고 적 6마리를 쓰러뜨릴 때까지 얻는 경험치 두 배
const FILE_R = 4, FILE_K = .4; // 평줄: 체비셰프 4칸 안 적(보스 포함)의 공격력을 40% 깎아요(최소 1, 한 번만)
const MARK_R = 4, MARK_K = 1.3; // 형광 마커: 체비셰프 4칸 안 적(보스 포함)에 형광 표시 · 표시된 적은 쓰러질 때까지 내 공격 ×1.3
const SANDER_R = 3; // 벨트 샌더: 체비셰프 3칸 안 적의 방어를 모두 갈아 0으로 만들고 3+층 피해(보스 포함)
const MITER_LEN = 6; // 각도 절단기: 네 대각선으로 벽까지(최대 6칸) 톱날이 지나가며 줄 위 적마다 피해 6+층×1.5
const RSAW_IN = 2, RSAW_OUT = 4; // 원형 톱 레일: 체비셰프 2~4칸 고리 위 적만 베어요(바로 옆은 안전), 피해 9+층×2
const HOIST_R = 6; // 체인 호이스트: 6칸 안에서 체력이 가장 많은 적(보스 포함) 하나를 들어 올렸다 떨어뜨려 큰 피해(10+층×2.5) + 한 턴 묶음
const PRESS_R = 2, PRESS_DEF = 1; // 유압 프레스: 둘레 2칸 적(보스 포함)을 꾸욱 눌러 피해, 방어가 남은 적은 방어 -1(0까지)
const GEN_R = 6, GEN_HOP = 3, GEN_N = 5; // 휴대용 발전기: 6칸 안 가장 가까운 적부터 번개가 3칸 안 다음 적으로 최대 5마리까지 튀어요
const EMAG_R = 5, EMAG_PULL = 3; // 대형 전자석: 5칸 안 비보스 적을 내 쪽으로 3칸까지 끌어당기고 한 턴 어질
const AIR_R = 3, AIR_PUSH = 2; // 에어 컴프레서: 3칸 안 적을 바깥으로 2칸 날려요. 벽에 부딪히면 피해 + 한 턴 어질
const SCALE_BONUS = .5, SCALE_G = 12; // 재료 저울: 가장 많은 재료 절반 차이를 가장 적은 재료로 옮기고 50% 더, 고르면 동전 12
const BRK_N = 7; // 착암기: 걸어온 방향으로 BRK_N칸 곧게 벽을 뚫고, 그 줄의 적을 때려요
const FLOOD_G = 4; // 투광 작업등: 층 전체를 밝히고, 깨운 적마다 동전 +4
const VAC_B = 3; // 업소용 청소기: 더미마다 동전 +3
const SPR_R = 4, SPR_T = 8, SPR_K = 1.4; // 스프링클러: 둘레 4칸 적이 8턴 동안 흠뻑 젖어 받는 피해 ×1.4
function wetDrops(x, y, sz){ const tt = performance.now() / 1000; ctx.fillStyle = '#3AA0FF'; for(let i = 0; i < 3; i++){ const ph = (tt * 1.3 + i / 3) % 1, dx = (i - 1) * sz * .22, dy = -sz * .42 + ph * sz * .5; ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.moveTo(x + dx, y + dy - sz * .07); ctx.quadraticCurveTo(x + dx + sz * .05, y + dy, x + dx, y + dy + sz * .03); ctx.quadraticCurveTo(x + dx - sz * .05, y + dy, x + dx, y + dy - sz * .07); ctx.fill(); } ctx.globalAlpha = 1; }
const FAN_R = 3, FAN_PUSH = 3; // 대형 선풍기: 둘레 3칸, 최대 3칸 날림
const DOMINO_LEN = 8;
const GEAR_K = .2, GEAR_T = 4, FORGE_COST = .25, FORGE_PLUS = 2;
function attack(f, mult = 1, pierce = false){
  if(f.ai === 'burrow' && f.under !== false){ texts.push({x:f.x + .5, y:f.y - .2, v:'땅속이에요', t:.7, c:'#8A6A4A'}); fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.2, max:.2, c:'#8A6A4A'}); sfx('ui'); return; }
  if(f.ai === 'guard'){ if(lidUp(f)){ mult *= LID_BLOCK; save.stats.lidBlock = (save.stats.lidBlock || 0) + 1; texts.push({x:f.x + .5, y:f.y - .45, v:'팅! 막았어요', t:.8, c:'#8C98A8'}); sfx('ui'); }
    else { mult *= LID_OPEN; save.stats.lidOpen = (save.stats.lidOpen || 0) + 1; if(save.stats.lidOpen >= 15) grant('lidOpen15'); texts.push({x:f.x + .5, y:f.y - .45, v:'빈틈!', t:.8, c:'#FFB800'}); fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.25, max:.25, c:'#FFB800'}); } }
  if(f.ai === 'cord' && cordTaut(f) && !attack.extra){ mult *= CORD_OPEN; save.stats.cordHit = (save.stats.cordHit || 0) + 1; if(save.stats.cordHit >= 15) grant('cordHit15'); texts.push({x:f.x + .5, y:f.y - .45, v:'팽팽! 휘청', t:.8, c:'#F59F00'}); fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.22, max:.22, c:'#FFD43B'}); }
  if(f.ai === 'vial' && !attack.extra){ if(f.y === run.y){ mult *= VIAL_OPEN; save.stats.vialHit = (save.stats.vialHit || 0) + 1; if(save.stats.vialHit >= 15) grant('vialHit15'); texts.push({x:f.x + .5, y:f.y - .45, v:'수평! 기포가 흔들려요', t:.8, c:'#FFB800'}); } else { mult *= VIAL_K; save.stats.vialBlock = (save.stats.vialBlock || 0) + 1; texts.push({x:f.x + .5, y:f.y - .45, v:'기울었어요 · 잘 안 들어가요', t:.8, c:'#2B8A3E'}); } }
  if(f.ai === 'gauge' && !attack.extra){ if(gaugeHigh()){ mult *= GAU_OPEN; save.stats.gaugeHit = (save.stats.gaugeHit || 0) + 1; if(save.stats.gaugeHit >= 15) grant('gaugeHit15'); texts.push({x:f.x + .5, y:f.y - .45, v:'바늘이 덜덜 · 겁먹었어요', t:.8, c:'#364FC7'}); } else { mult *= GAU_K; save.stats.gaugeBlock = (save.stats.gaugeBlock || 0) + 1; texts.push({x:f.x + .5, y:f.y - .45, v:'압력이 낮아요 · 기세등등', t:.8, c:'#868E96'}); } }
  if(f.ai === 'roomba' && !attack.extra){ if(studWalls(f) >= RMB_W){ mult *= RMB_OPEN; save.stats.roombaHit = (save.stats.roombaHit || 0) + 1; if(save.stats.roombaHit >= 15) grant('roombaHit15'); texts.push({x:f.x + .5, y:f.y - .45, v:'구석에 꼈어요 · 삐빅!', t:.8, c:'#FFB800'}); } else { mult *= RMB_K; save.stats.roombaBlock = (save.stats.roombaBlock || 0) + 1; texts.push({x:f.x + .5, y:f.y - .45, v:'휙 비켜 가요', t:.8, c:'#1098AD'}); } }
  if(f.ai === 'scaffold' && !attack.extra){ if(!scfMates(f)){ mult *= SCF_OPEN; save.stats.scaffoldHit = (save.stats.scaffoldHit || 0) + 1; if(save.stats.scaffoldHit >= 15) grant('scaffoldHit15'); texts.push({x:f.x + .5, y:f.y - .45, v:'혼자예요 · 흔들흔들!', t:.8, c:'#FFB800'}); } else { mult *= SCF_K; save.stats.scaffoldBlock = (save.stats.scaffoldBlock || 0) + 1; texts.push({x:f.x + .5, y:f.y - .45, v:'서로 받쳐 버텨요', t:.8, c:'#E67700'}); } }
  if(f.ai === 'suction' && !attack.extra){ if(studWalls(f) > 0){ mult *= SUC_K; save.stats.suctionBlock = (save.stats.suctionBlock || 0) + 1; texts.push({x:f.x + .5, y:f.y - .45, v:'착! 벽에 붙어 버텨요', t:.8, c:'#7048E8'}); } else { mult *= SUC_OPEN; save.stats.suctionHit = (save.stats.suctionHit || 0) + 1; if(save.stats.suctionHit >= 15) grant('suctionHit15'); texts.push({x:f.x + .5, y:f.y - .45, v:'뽁! 붙을 데가 없어요', t:.8, c:'#FFB800'}); } }
  if(f.ai === 'plate'){ if(!(f.plOff > 0)){ mult *= PLATE_K; f.plOff = PLATE_CD; save.stats.plateBreak = (save.stats.plateBreak || 0) + 1; texts.push({x:f.x + .5, y:f.y - .45, v:'탕! 철판이 떨어졌어요', t:.8, c:'#868E96'}); fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.22, max:.22, c:'#ADB5BD'}); } else if(!attack.extra){ mult *= PLATE_OPEN; save.stats.plateHit = (save.stats.plateHit || 0) + 1; if(save.stats.plateHit >= 15) grant('plateHit15'); texts.push({x:f.x + .5, y:f.y - .45, v:'맨몸!', t:.7, c:'#FFB800'}); } }
  if(f.ai === 'grip' && run.gripF === f && !attack.extra){ run.gripF = null; f.gripCd = GRIP_CD; save.stats.gripFree = (save.stats.gripFree || 0) + 1; if(save.stats.gripFree >= 15) grant('gripFree15'); texts.push({x:run.x + .5, y:run.y - .6, v:'끼익~ 풀려났어요', t:.8, c:'#5C7CFA'}); }
  if(f.ai === 'bellows' && f.bwC && !attack.extra){ f.bwC = 0; save.stats.bellowsPop = (save.stats.bellowsPop || 0) + 1; if(save.stats.bellowsPop >= 15) grant('bellowsPop15'); texts.push({x:f.x + .5, y:f.y - .45, v:'피식~ 바람 빠짐', t:.8, c:'#A0522D'}); }
  if(f.ai === 'seesaw' && f.ssDef0 != null && !f.ssUp && !attack.extra){ save.stats.seesawOpen = (save.stats.seesawOpen || 0) + 1; if(save.stats.seesawOpen >= 20) grant('seesawOpen20'); texts.push({x:f.x + .5, y:f.y - .45, v:'기운 틈!', t:.7, c:'#E03131'}); }
  if(f.ai === 'mimic' && (f.disg || f.mmT > 0)){ mult *= MIMIC_SPOT; f.disg = false; f.mmT = 0; save.stats.mimicSpot = (save.stats.mimicSpot || 0) + 1; if(save.stats.mimicSpot >= 10) grant('mimicSpot10'); texts.push({x:f.x + .5, y:f.y - .45, v:'정체 발각!', t:.8, c:'#FFB800'}); fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.25, max:.25, c:'#FFB800'}); }
  if(f.ai === 'spring' && f.dizzy > 0){ mult *= SPRING_HIT; texts.push({x:f.x + .5, y:f.y - .45, v:'어질 틈!', t:.8, c:'#FFB800'}); }
  if(f.ai === 'burrow' && f.upT === 3){ mult *= 2; save.stats.moleBonk = (save.stats.moleBonk || 0) + 1; if(save.stats.moleBonk >= 10) grant('bonk10'); texts.push({x:f.x + .5, y:f.y - .45, v:'딱 맞췄어요!', t:.8, c:'#C98A5A'}); }
  const lucky = charmIs('dice'), lpOn = run.lpN > 0 && !attack.extra, crit = lpOn || Math.random() < .1 + hubLv('luck') * .02 + (lucky ? .15 : 0);
  if(lpOn){ run.lpN--; save.stats.loupeHits = (save.stats.loupeHits || 0) + 1; texts.push({x:f.x + .5, y:f.y - 1.05, v:'🔎 틈새!', t:.6, c:'#F08C00'}); }
  const awlOn = run.awlN > 0 && !attack.extra, awlDef = f.def || 0;
  let dmg = Math.max(1, Math.round((atk() + ri(0, 2) - (pierce || awlOn ? 0 : f.def)) * mult));
  if(awlOn){ run.awlN--; save.stats.awlHits = (save.stats.awlHits || 0) + 1; if(awlDef >= AWL_BIG) grant('awlBig'); texts.push({x:f.x + .5, y:f.y - .7, v:awlDef > 0 ? `콕! 방어 ${awlDef} 뚫음` : '콕!', t:.7, c:'#5C7CFA'}); fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.22, max:.22, c:'#5C7CFA'}); if(!run.awlN) texts.push({x:run.x + .5, y:run.y - .6, v:'송곳을 다 썼어요', t:.8, c:'#5C7CFA'}); }
  if(crit) dmg = Math.round(dmg * (lucky ? 2.4 : 1.8));
  if(crit && lucky){ save.stats.diceCrits = (save.stats.diceCrits || 0) + 1; if(save.stats.diceCrits >= 40) grant('dice40'); texts.push({x:f.x + .5, y:f.y - .45, v:'주사위 6!', t:.8, c:CHARMS.dice.col}); fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.3, max:.3, c:CHARMS.dice.col}); }
  if(run.sharpN > 0 && !attack.extra){ dmg = Math.round(dmg * WHET_K); run.sharpN--; save.stats.whetHits = (save.stats.whetHits || 0) + 1; if(save.stats.whetHits >= 40) grant('whet40'); fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.22, max:.22, c:'#9FD8FF'}); if(!run.sharpN){ log('숫돌로 간 날이 무뎌졌어요'); toast('🪨 날이 무뎌졌어요'); } }
  if(charmIs('gear') && run.gearN > 0) dmg = Math.round(dmg * (1 + GEAR_K * run.gearN));
  let battFull = false; if(charmIs('batt') && run.batN > 0 && !attack.extra){ battFull = run.batN >= BATT_MAX; dmg = Math.round(dmg * (1 + BATT_K * run.batN)); texts.push({x:f.x + .5, y:f.y - .45, v:battFull ? '완충 방전!' : '방전 ×' + run.batN, t:.8, c:CHARMS.batt.col}); fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.3, max:.3, c:CHARMS.batt.col}); run.batN = 0; save.stats.battHits = (save.stats.battHits || 0) + 1; if(save.stats.battHits >= 20) grant('batt20'); }
  if(run.skGo && !attack.extra){ const far = run.skGo >= SK_FAR; dmg = Math.round(dmg * (far ? SK_K2 : SK_K)); save.stats.skateHits = (save.stats.skateHits || 0) + 1; if(save.stats.skateHits >= 25) grant('skate25'); if(far){ save.stats.skateFar = (save.stats.skateFar || 0) + 1; grant('skate6'); } texts.push({x:f.x + .5, y:f.y - .7, v:(far ? '전속력 ' : '돌진 ') + run.skGo + '칸!', t:.8, c:CHARMS.skate.col}); fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.3, max:.3, c:CHARMS.skate.col}); shake = Math.max(shake || 0, far ? .25 : .12); }
  if(alarmOn() && !attack.extra){ dmg = Math.round(dmg * ALARM_K); save.stats.alarmHits = (save.stats.alarmHits || 0) + 1; if(save.stats.alarmHits >= 25) grant('alarm25'); fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.22, max:.22, c:CHARMS.alarm.col}); }
  if(charmIs('tape') && !attack.extra){ if(run.tapeF === f) run.tapeN = Math.min(TAPE_MAX, (run.tapeN || 0) + 1); else { run.tapeF = f; run.tapeN = 0; }
    if(run.tapeN > 0){ dmg = Math.round(dmg * (1 + TAPE_K * run.tapeN)); save.stats.tapeHits = (save.stats.tapeHits || 0) + 1; if(save.stats.tapeHits >= 30) grant('tape30'); texts.push({x:f.x + .5, y:f.y - .7, v:'줄자 +' + Math.round(TAPE_K * run.tapeN * 100) + '%', t:.7, c:CHARMS.tape.col}); } }
  if(f.wet > 0){ dmg = Math.round(dmg * SPR_K); save.stats.wetHits = (save.stats.wetHits || 0) + 1; if(save.stats.wetHits >= 30) grant('wet30'); if(!attack.extra) texts.push({x:f.x + .5, y:f.y - .7, v:'철벅!', t:.6, c:'#3AA0FF'}); }
  if(charmIs('level') && run.hp >= maxHp()){ dmg = Math.round(dmg * LEVEL_K); save.stats.levelHits = (save.stats.levelHits || 0) + 1; if(save.stats.levelHits >= 40) grant('level40'); fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.2, max:.2, c:CHARMS.level.col}); }
  let sneak = 0; if(charmIs('slipper') && !f.boss && (f.sleep || f.hp >= f.max)){ sneak = f.sleep ? 2 : 1.5; dmg = Math.round(dmg * sneak);
    texts.push({x:f.x + .5, y:f.y - .45, v:f.sleep ? '살금 기습!' : '기습!', t:.8, c:CHARMS.slipper.col}); fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.3, max:.3, c:CHARMS.slipper.col});
    save.stats.ambush = (save.stats.ambush || 0) + 1; if(f.hp - dmg <= 0){ save.stats.ambushKills = (save.stats.ambushKills || 0) + 1; if(save.stats.ambushKills >= 20) grant('ambush20'); } }
  const sandOn = charmIs('sand') && !attack.extra;
  if(sandOn && f.sanded > 0 && f.def <= 0){ dmg = Math.round(dmg * SAND_K); save.stats.sandSmooth = (save.stats.sandSmooth || 0) + 1; }
  if(run.lubeGo && charmIs('lube') && !attack.extra){ run.lubeGo = false; dmg = Math.round(dmg * LUBE_K); save.stats.lubeCounter = (save.stats.lubeCounter || 0) + 1; if(save.stats.lubeCounter >= 20) grant('lubeCounter20'); texts.push({x:f.x + .5, y:f.y - .45, v:'미끄럼 반격!', t:.8, c:CHARMS.lube.col}); fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.22, max:.22, c:CHARMS.lube.col}); }
  let watchGo = false; if(charmIs('watch') && !attack.extra){ run.watchN = ((run.watchN || 0) + 1) % WATCH_N; if(run.watchN === 0){ watchGo = true; dmg = Math.round(dmg * WATCH_K); save.stats.watchHits = (save.stats.watchHits || 0) + 1; if(save.stats.watchHits >= 40) grant('watch40'); texts.push({x:f.x + .5, y:f.y - .7, v:'⏱ 딸깍!', t:.8, c:CHARMS.watch.col}); fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.3, max:.3, c:CHARMS.watch.col}); } else if(run.watchN === WATCH_N - 1) texts.push({x:run.x + .5, y:run.y - .7, v:'⏱ 다음!', t:.6, c:CHARMS.watch.col}); }
  let studGo = false; if(charmIs('stud') && !f.boss && studWalls(f) >= STUD_WALLS){ studGo = true; dmg = Math.round(dmg * STUD_K); save.stats.studHits = (save.stats.studHits || 0) + 1; if(save.stats.studHits >= 40) grant('stud40'); if(!attack.extra) texts.push({x:f.x + .5, y:f.y - .7, v:'📡 구석!', t:.6, c:CHARMS.stud.col}); }
  let lampGo = false; if(charmIs('lamp') && lampLone(f)){ lampGo = true; dmg = Math.round(dmg * LAMP_K); save.stats.lampHits = (save.stats.lampHits || 0) + 1; if(save.stats.lampHits >= 40) grant('lamp40'); if(!attack.extra) texts.push({x:f.x + .5, y:f.y - .7, v:'💡 외톨이!', t:.6, c:CHARMS.lamp.col}); }
  let radioGo = false; if(charmIs('radio') && (run.floorTurns || 0) < RADIO_T){ radioGo = true; dmg = Math.round(dmg * RADIO_K); save.stats.radioHits = (save.stats.radioHits || 0) + 1; if(save.stats.radioHits >= 40) grant('radio40'); if(!attack.extra) texts.push({x:f.x + .5, y:f.y - .45, v:'📻 ' + (RADIO_T - (run.floorTurns || 0)), t:.6, c:CHARMS.radio.col}); }
  if(f.marked && !f.dead){ dmg = Math.round(dmg * MARK_K); f.markHit = 1; save.stats.markHits = (save.stats.markHits || 0) + 1; }
  let holsGo = false; if(charmIs('holster') && run.holsN > 0 && !attack.extra){ run.holsN--; holsGo = true; dmg = Math.round(dmg * HOLS_K); save.stats.holsterHits = (save.stats.holsterHits || 0) + 1; if(save.stats.holsterHits >= 40) grant('holster40'); texts.push({x:f.x + .5, y:f.y - .45, v:'🧰 홀스터!' + (run.holsN ? ' ' + run.holsN : ''), t:.6, c:CHARMS.holster.col}); }
  let chkFull = false; if(charmIs('checklist') && run.chkN > 0 && !attack.extra){ dmg = Math.round(dmg * (1 + CHK_K * run.chkN)); if(run.chkN >= CHK_MAX){ chkFull = true; save.stats.checklistHits = (save.stats.checklistHits || 0) + 1; if(save.stats.checklistHits >= 40) grant('checklist40'); } }
  let cushGo = false; if(charmIs('cushion') && !attack.extra && cushOn()){ cushGo = true; dmg = Math.round(dmg * CUSH_K); save.stats.cushionHits = (save.stats.cushionHits || 0) + 1; if(save.stats.cushionHits >= 40) grant('cushion40'); texts.push({x:f.x + .5, y:f.y - .7, v:'🪑 등받이!', t:.7, c:CHARMS.cushion.col}); }
  let ovtGo = false; if(charmIs('overtime') && !attack.extra && (run.floorTurns || 0) >= OVT_T){ ovtGo = true; dmg = Math.round(dmg * OVT_K); save.stats.overtimeHits = (save.stats.overtimeHits || 0) + 1; if(save.stats.overtimeHits >= 40) grant('overtime40'); }
  let planeGo = false; if(charmIs('plane') && !attack.extra && studWalls(f) === 0){ planeGo = true; dmg = Math.round(dmg * PLANE_K); save.stats.planeHits = (save.stats.planeHits || 0) + 1; if(save.stats.planeHits >= 40) grant('plane40'); texts.push({x:f.x + .5, y:f.y - .95, v:'🪚 탁 트인 마루!', t:.7, c:CHARMS.plane.col}); }
  let chalkGo = false; if(charmIs('chalk') && !attack.extra && f.hp >= f.max){ chalkGo = true; dmg = Math.round(dmg * CHALK_K); save.stats.chalkHits = (save.stats.chalkHits || 0) + 1; if(save.stats.chalkHits >= 40) grant('chalk40'); texts.push({x:f.x + .5, y:f.y - .75, v:'✏️ 첫 못질!', t:.7, c:CHARMS.chalk.col}); }
  let hornGo = false; if(charmIs('horn') && !attack.extra){ const hn = Math.min(HORN_MAX, hornN() - 1); if(hn > 0){ hornGo = true; dmg = Math.round(dmg * (1 + HORN_K * hn)); save.stats.hornHits = (save.stats.hornHits || 0) + 1; if(save.stats.hornHits >= 40) grant('horn40'); texts.push({x:f.x + .5, y:f.y - .7, v:`📣 확성기 +${Math.round(HORN_K * hn * 100)}%`, t:.7, c:CHARMS.horn.col}); } }
  let poiseGo = false; if(charmIs('poise') && !attack.extra && poiseOn(f)){ poiseGo = true; dmg = Math.round(dmg * POISE_K); save.stats.poiseHits = (save.stats.poiseHits || 0) + 1; if(save.stats.poiseHits >= 40) grant('poise40'); texts.push({x:f.x + .5, y:f.y - .7, v:'⚖️ 평형추!', t:.7, c:CHARMS.poise.col}); }
  let socketGo = false; if(charmIs('socket') && !attack.extra){ if(run.skF !== f){ if(run.skF !== undefined){ dmg = Math.round(dmg * (1 + SOCKET_K)); socketGo = true; save.stats.socketHits = (save.stats.socketHits || 0) + 1; if(save.stats.socketHits >= 40) grant('socket40'); texts.push({x:f.x + .5, y:f.y - .9, v:'🔧 소켓 교체', t:.7, c:CHARMS.socket.col}); } run.skF = f; } }
  let stoolGo = false; if(charmIs('stool') && !attack.extra){ const same = run.stX === run.x && run.stY === run.y && run.stT === run.turns - 1; run.stN = same ? Math.min(STOOL_MAX, (run.stN || 0) + 1) : 0; run.stX = run.x; run.stY = run.y; run.stT = run.turns; if(run.stN > 0){ dmg = Math.round(dmg * (1 + STOOL_K * run.stN)); stoolGo = run.stN >= 3; save.stats.stoolHits = (save.stats.stoolHits || 0) + 1; if(save.stats.stoolHits >= 40) grant('stool40'); texts.push({x:f.x + .5, y:f.y - .9, v:`🪜 ×${run.stN}`, t:.7, c:CHARMS.stool.col}); } }
  let liftGo = false; if(charmIs('lift') && !attack.extra){ const lb = liftBonus(); if(lb > 0){ dmg = Math.round(dmg * (1 + lb)); if(lb >= LIFT_HIT){ liftGo = true; save.stats.liftHits = (save.stats.liftHits || 0) + 1; if(save.stats.liftHits >= 40) grant('lift40'); texts.push({x:f.x + .5, y:f.y - .9, v:`🛗 +${Math.round(lb * 100)}%`, t:.7, c:CHARMS.lift.col}); } } }
  let stampGo = false; if(charmIs('stamp') && !attack.extra && stampOn()){ stampGo = true; dmg = Math.round(dmg * STAMP_K); save.stats.stampHits = (save.stats.stampHits || 0) + 1; if(save.stats.stampHits >= 40) grant('stamp40'); texts.push({x:f.x + .5, y:f.y - .9, v:'📮 마감!', t:.7, c:CHARMS.stamp.col}); }
  let purseGo = false; if(charmIs('purse') && !attack.extra){ const pb = purseBonus(); if(pb > 0){ dmg = Math.round(dmg * (1 + pb)); if(pb >= APRON_HIT){ purseGo = true; save.stats.purseHits = (save.stats.purseHits || 0) + 1; if(save.stats.purseHits >= 40) grant('purse40'); } } }
  let apronGo = false; if(charmIs('apron') && !attack.extra){ const ab = apronBonus(); if(ab > 0){ dmg = Math.round(dmg * (1 + ab)); if(ab >= APRON_HIT){ apronGo = true; save.stats.apronHits = (save.stats.apronHits || 0) + 1; if(save.stats.apronHits >= 40) grant('apron40'); } } }
  let ledgerGo = false; if(charmIs('ledger') && f.ledger && !attack.extra){ ledgerGo = true; dmg = Math.round(dmg * LEDGER_K); save.stats.ledgerHits = (save.stats.ledgerHits || 0) + 1; if(save.stats.ledgerHits >= 40) grant('ledger40'); texts.push({x:f.x + .5, y:f.y - .8, v:'외상값!', t:.7, c:CHARMS.ledger.col}); }
  let gogGo = false; if(run.gogArm && charmIs('goggles') && !attack.extra){ run.gogArm = false; gogGo = true; dmg = Math.round(dmg * GOG_K); save.stats.gogHits = (save.stats.gogHits || 0) + 1; if(save.stats.gogHits >= 30) grant('goggles30'); texts.push({x:f.x + .5, y:f.y - .45, v:'🥽 되받아!', t:.6, c:CHARMS.goggles.col}); }
  let pliersGo = false; if(charmIs('pliers') && f.hp <= f.max * PLIERS_HP){ pliersGo = true; dmg = Math.round(dmg * PLIERS_K); save.stats.pliersHits = (save.stats.pliersHits || 0) + 1; if(save.stats.pliersHits >= 40) grant('pliers40'); if(!attack.extra) texts.push({x:f.x + .5, y:f.y - .45, v:'비틀기!', t:.6, c:CHARMS.pliers.col}); }
  let crowGo = false; if(charmIs('crow') && (f.boss || f.def >= CROW_DEF)){ crowGo = true; dmg = Math.round(dmg * (f.boss ? CROW_BOSS : CROW_HARD)); save.stats.awlHits = (save.stats.awlHits || 0) + 1; if(f.boss) save.stats.crowBoss = (save.stats.crowBoss || 0) + 1; if(save.stats.awlHits >= 40) grant('crow40'); if(!attack.extra && !run.crowTold){ run.crowTold = true; texts.push({x:f.x + .5, y:f.y - .7, v:'🔧 지렛대!', t:.7, c:CHARMS.crow.col}); } }
  const viseWas = charmIs('vise') && !attack.extra && f.held > 0;
  if(viseWas){ dmg = Math.round(dmg * VISE_K); save.stats.viseHits = (save.stats.viseHits || 0) + 1; if(save.stats.viseHits >= 40) grant('viseHit40'); }
  if(f.ai === 'shine'){ if(f.shine){ const back = Math.max(1, Math.round(dmg * MIRR_BACK)); save.stats.mirrorBack = (save.stats.mirrorBack || 0) + 1; texts.push({x:f.x + .5, y:f.y - .7, v:'반사! -' + back, t:.8, c:'#5A7A98'}); fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.3, max:.3, c:'#CFE3F5'}); hurt(back, f.name); }
    else { dmg = Math.round(dmg * MIRR_DULL); save.stats.mirrorDull = (save.stats.mirrorDull || 0) + 1; if(save.stats.mirrorDull >= 15) grant('mirrorDull15'); if(!attack.extra) texts.push({x:f.x + .5, y:f.y - .7, v:'흐린 틈!', t:.7, c:'#FFB800'}); } }
  if(!run.ultLock) run.ult = Math.min(ULT_NEED, (run.ult || 0) + 4);
  { const brc = braceOf(f); if(brc){ dmg = Math.max(1, Math.round(dmg * (1 - BRACE_K))); brc.blocked = (brc.blocked || 0) + 1; brc.zap = .3; save.stats.braceBlocks = (save.stats.braceBlocks || 0) + 1; if(!attack.extra) texts.push({x:f.x + .5, y:f.y - .9, v:'버팀목!', t:.6, c:'#B5813C'}); if(!save.stats.braceSeen){ save.stats.braceSeen = 1; toast('버팀목 받침대가 둘레 2칸의 적을 받쳐 받는 피해를 40% 줄여요 · 받침대부터 부숴요', true); } } }
  f.hp -= dmg; f.flash = .15; f.sleep = false;
  if(charmIs('vise') && !attack.extra && !f.boss && f.hp > 0 && !viseWas && !(f.held > 0) && Math.random() < VISE_P){ f.held = 1; save.stats.viseHolds = (save.stats.viseHolds || 0) + 1; if(save.stats.viseHolds >= 30) grant('vise30'); texts.push({x:f.x + .5, y:f.y - .7, v:'🗜 꽉!', t:.7, c:CHARMS.vise.col}); }
  if(sandOn){ if(f.hp > 0 && f.def > 0 && (f.sanded || 0) < SAND_MAX){ f.def--; f.sanded = (f.sanded || 0) + 1; save.stats.sandGrind = (save.stats.sandGrind || 0) + 1; if(save.stats.sandGrind >= 40) grant('sand40'); texts.push({x:f.x + .5, y:f.y - .9, v:'슥삭 방어 -1', t:.7, c:CHARMS.sand.col}); fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.2, max:.2, c:CHARMS.sand.col}); }
    else if(f.hp <= 0 && f.sanded > 0){ save.stats.sandKills = (save.stats.sandKills || 0) + 1; if(save.stats.sandKills >= 20) grant('sandKill20'); } }
  if(crowGo && f.hp <= 0 && f.boss) grant('crowBoss');
  if(radioGo && f.hp <= 0){ save.stats.radioKills = (save.stats.radioKills || 0) + 1; if(save.stats.radioKills >= 20) grant('radioKill20'); }
  if(holsGo && f.hp <= 0){ save.stats.holsterKills = (save.stats.holsterKills || 0) + 1; if(save.stats.holsterKills >= 20) grant('holsterKill20'); }
  if(chkFull && f.hp <= 0){ save.stats.checklistKills = (save.stats.checklistKills || 0) + 1; if(save.stats.checklistKills >= 20) grant('checklistKill20'); }
  if(cushGo && f.hp <= 0){ save.stats.cushionKills = (save.stats.cushionKills || 0) + 1; if(save.stats.cushionKills >= 20) grant('cushionKill20'); }
  if(ovtGo && f.hp <= 0){ save.stats.overtimeKills = (save.stats.overtimeKills || 0) + 1; if(save.stats.overtimeKills >= 20) grant('overtimeKill20'); }
  if(socketGo && f.hp <= 0){ save.stats.socketKills = (save.stats.socketKills || 0) + 1; if(save.stats.socketKills >= 20) grant('socketKill20'); }
  if(lpOn && f.hp <= 0){ save.stats.loupeKills = (save.stats.loupeKills || 0) + 1; if(save.stats.loupeKills >= 20) grant('loupeKill20'); }
  if(stoolGo && f.hp <= 0){ save.stats.stoolKills = (save.stats.stoolKills || 0) + 1; if(save.stats.stoolKills >= 20) grant('stoolKill20'); }
  if(liftGo && f.hp <= 0){ save.stats.liftKills = (save.stats.liftKills || 0) + 1; if(save.stats.liftKills >= 20) grant('liftKill20'); }
  if(stampGo && f.hp <= 0){ save.stats.stampKills = (save.stats.stampKills || 0) + 1; if(save.stats.stampKills >= 20) grant('stampKill20'); }
  if(planeGo && f.hp <= 0){ save.stats.planeKills = (save.stats.planeKills || 0) + 1; if(save.stats.planeKills >= 20) grant('planeKill20'); }
  if(chalkGo && f.hp <= 0){ save.stats.chalkKills = (save.stats.chalkKills || 0) + 1; if(save.stats.chalkKills >= 20) grant('chalkKill20'); }
  if(hornGo && f.hp <= 0){ save.stats.hornKills = (save.stats.hornKills || 0) + 1; if(save.stats.hornKills >= 20) grant('hornKill20'); }
  if(poiseGo && f.hp <= 0){ save.stats.poiseKills = (save.stats.poiseKills || 0) + 1; if(save.stats.poiseKills >= 20) grant('poiseKill20'); }
  if(purseGo && f.hp <= 0){ save.stats.purseKills = (save.stats.purseKills || 0) + 1; if(save.stats.purseKills >= 20) grant('purseKill20'); }
  if(apronGo && f.hp <= 0){ save.stats.apronKills = (save.stats.apronKills || 0) + 1; if(save.stats.apronKills >= 20) grant('apronKill20'); }
  if(ledgerGo && f.hp <= 0){ save.stats.ledgerKills = (save.stats.ledgerKills || 0) + 1; if(save.stats.ledgerKills >= 20) grant('ledgerKill20'); }
  if(gogGo && f.hp <= 0){ save.stats.gogKills = (save.stats.gogKills || 0) + 1; if(save.stats.gogKills >= 15) grant('gogglesKill15'); }
  if(pliersGo && f.hp <= 0){ save.stats.pliersKills = (save.stats.pliersKills || 0) + 1; if(save.stats.pliersKills >= 20) grant('pliersKill20'); }
  if(lampGo && f.hp <= 0){ save.stats.lampKills = (save.stats.lampKills || 0) + 1; if(save.stats.lampKills >= 20) grant('lampKill20'); }
  if(studGo && f.hp <= 0){ save.stats.studKills = (save.stats.studKills || 0) + 1; if(save.stats.studKills >= 20) grant('studKill20'); }
  if(watchGo && f.hp <= 0){ save.stats.watchKills = (save.stats.watchKills || 0) + 1; if(save.stats.watchKills >= 20) grant('watchKill20'); }
  if(battFull && f.hp <= 0){ save.stats.battKills = (save.stats.battKills || 0) + 1; grant('battFull'); }
  texts.push({x:f.x + (f.boss ? 1 : .5), y:f.y, v:dmg, t:.8, c:crit ? '#FF9500' : '#0058BA', big:crit});
  sfx(crit ? 'crit' : 'hit'); vib(crit ? 25 : 10);
  lungeT = .12; heroAtk = .3; lungeDir = [Math.sign(f.x - run.x), Math.sign(f.y - run.y)];
  { const cx = f.x + (f.boss ? 1 : .5), cy = f.y + (f.boss ? 1 : .5), ang = Math.atan2(cy - run.y - .5, cx - run.x - .5);
    fx.push({slash:true, x:cx, y:cy, ang, t:.22, max:.22, c:crit ? '#FFB020' : '#7FB6FF', big:crit || mult > 1.2, flip:Math.random() < .5});
    fx.push({star:true, x:cx + (Math.random() - .5) * .3, y:cy - .1 + (Math.random() - .5) * .3, t:.18, max:.18, c:crit ? '#FFD23F' : '#FFFFFF', s:crit ? 1.3 : .85});
    for(let i = 0; i < (crit ? 8 : 4); i++){ const a = ang + (Math.random() - .5) * 1.4, sp = 2 + Math.random() * 3; fx.push({x:cx, y:cy, vx:Math.cos(a) * sp, vy:Math.sin(a) * sp, t:.35, c:crit ? '#FFD23F' : '#FFFFFF', r:2 + Math.random() * 2}); } }
  if(f.hp <= 0) killFoe(f);
  if(!attack.extra && charmIs('drill')){ const gx = Math.sign(f.x - run.x), gy = Math.sign(f.y - run.y), b = (gx || gy) ? foes.find(o => !o.dead && o !== f && !o.boss && o.x === f.x + gx && o.y === f.y + gy && !(o.ai === 'burrow' && o.under !== false)) : null; // 전동 드릴: 바로 뒤 칸 적도 꿰뚫어요
    if(b){ const d4 = Math.max(1, Math.round(dmg * DRILL_K)); b.hp -= d4; b.flash = .2; b.sleep = false; texts.push({x:b.x + .5, y:b.y - .3, v:'드르륵 ' + d4, t:.8, c:CHARMS.drill.col});
      for(let i = 0; i < 6; i++){ const k = i / 5; fx.push({x:f.x + .5 + gx * k, y:f.y + .5 + gy * k, vx:(Math.random() - .5) * 1.5, vy:(Math.random() - .5) * 1.5, t:.35, c:i % 2 ? '#8A93A0' : CHARMS.drill.col, r:2.5}); }
      save.stats.drillHits = (save.stats.drillHits || 0) + 1; if(save.stats.drillHits >= 30) grant('drill30');
      if(b.hp <= 0){ killFoe(b); if(f.dead || f.hp <= 0){ save.stats.drillDouble = (save.stats.drillDouble || 0) + 1; grant('drill2'); texts.push({x:f.x + .5, y:f.y - .8, v:'한 줄 꿰뚫기!', t:1, c:CHARMS.drill.col, big:true}); } } } }
  if(!f.dead && !f.boss && !attack.extra && charmIs('glove')){ const gx = Math.sign(f.x - run.x), gy = Math.sign(f.y - run.y), tx = f.x + gx, ty = f.y + gy;
    if(gx || gy){ if(!walk(tx, ty)){ const d3 = Math.max(1, Math.round(dmg * .6)); f.hp -= d3; f.flash = .2; shake = Math.max(shake, .2); texts.push({x:f.x + .5, y:f.y - .55, v:'쾅! ' + d3, t:.8, c:CHARMS.glove.col}); fx.push({ring:true, x:tx + .5 - gx * .5, y:ty + .5 - gy * .5, t:.3, max:.3, c:CHARMS.glove.col});
        save.stats.wallSlams = (save.stats.wallSlams || 0) + 1; if(save.stats.wallSlams >= 15) grant('slam15'); if(f.hp <= 0) killFoe(f); }
      else if(!foes.some(o => !o.dead && o !== f && o.x === tx && o.y === ty) && !(tx === run.x && ty === run.y)){ f.x = tx; f.y = ty; if(f.tele) f.tele = null; } } }
  if(!f.dead && !attack.extra && setBrand() === 'wood' && Math.random() < .2){ attack.extra = true; texts.push({x:f.x + .5, y:f.y - .3, v:'한 번 더!', t:.7, c:BRANDS.wood.col}); attack(f, mult * .8, pierce); attack.extra = false; }
  if(run.latheN > 0 && !attack.extra){ run.latheN--; let lh = 0, lk = 0; const d4 = Math.max(1, Math.round(dmg * LATHE_K));
    for(const o of foes.slice()){ if(o === f || o.dead || Math.max(Math.abs(o.x - run.x), Math.abs(o.y - run.y)) !== 1) continue; o.hp -= d4; o.flash = .15; o.sleep = false; lh++; texts.push({x:o.x + .5, y:o.y, v:'휘익 ' + d4, t:.8, c:'#A0662E'}); fx.push({ring:true, x:o.x + .5, y:o.y + .5, t:.25, max:.25, c:'#C98A4B'}); if(o.hp <= 0){ lk++; killFoe(o); } }
    if(lh){ save.stats.latheHits = (save.stats.latheHits || 0) + lh; save.stats.latheKills = (save.stats.latheKills || 0) + lk; if(lh >= 3) grant('latheBig'); fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.3, max:.3, c:'#C98A4B'}); }
    if(!run.latheN){ log('목선반 휘감기가 끝났어요'); toast('🪵 휘감기가 끝났어요'); } }
  if(!attack.extra && setBrand() === 'spark'){ const o = foes.find(o => o !== f && !o.dead && !o.boss && Math.abs(o.x - f.x) + Math.abs(o.y - f.y) === 1); if(o){ const d2 = Math.max(1, Math.round(dmg * .5)); o.hp -= d2; o.flash = .15; o.sleep = false; texts.push({x:o.x + .5, y:o.y, v:d2, t:.8, c:BRANDS.spark.col}); fx.push({ring:true, x:o.x + .5, y:o.y + .5, t:.25, max:.25, c:BRANDS.spark.col}); if(o.hp <= 0) killFoe(o); } }
}
let lungeT = 0, lungeDir = [0, 0], heroAtk = 0, heroWalk = 0, corpses = [], heroR = null;

/* ───────── 기술: 턴마다 줄어드는 재사용 대기 ───────── */
const SPIN_CD = 6, DASH_CD = 8, ULT_NEED = 100;
let dashArmed = false;
function skillReady(k){ return state === 'play' && !turnLock && !((run.cd || {})[k] > 0); }
function useSpin(){
  if(!skillReady('spin')){ if(state === 'play') toast(`회전 망치는 ${run.cd.spin}턴 뒤에 써요`); return; }
  const hit = new Set();
  for(const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){ const f = foeAt(run.x + dx, run.y + dy); if(f && !f.dead) hit.add(f); }
  if(!hit.size){ toast('둘레에 적이 없어요'); return; }
  tut.spin = 1;
  run.cd = run.cd || {}; run.cd.spin = SPIN_CD - (charmIs('clock') ? 1 : 0);
  for(const f of hit) if(!f.dead) attack(f, .9);
  if(charmIs('holster')){ run.holsN = HOLS_N; texts.push({x:run.x + .5, y:run.y - 1, v:'🧰 다음 두 방 +40%', t:.8, c:CHARMS.holster.col}); }
  if(hit.size >= 4) grant('spin4');
  spinFx = .35; fx.push({whirl:true, x:run.x + .5, y:run.y + .5, t:.45, max:.45}); shake = Math.max(shake, .25); sfx('whirl'); vib(25);
  log(`회전 망치로 ${hit.size}마리를 때렸어요`); endTurn();
}
function armDash(){
  if(!skillReady('dash')){ if(state === 'play') toast(`돌진은 ${run.cd.dash}턴 뒤에 써요`); return; }
  dashArmed = !dashArmed; $('skDash').classList.toggle('armed', dashArmed);
  if(dashArmed) toast('돌진할 방향을 눌러요');
}
function doDash(dx, dy){
  dashArmed = false; $('skDash').classList.remove('armed');
  if(!dx && !dy) return;
  run.cd = run.cd || {}; run.cd.dash = DASH_CD - (charmIs('clock') ? 1 : 0); run.face = dx || run.face;
  let moved = 0, hitF = null; const sx0 = run.x, sy0 = run.y;
  for(let i = 0; i < 4; i++){
    const nx = run.x + dx, ny = run.y + dy, f = foeAt(nx, ny);
    if(f){ hitF = f; break; }
    if(!walk(nx, ny)) break;
    run.x = nx; run.y = ny; moved++;
    const it = itemAt(nx, ny); if(it) pickUp(it);
  }
  sfx('dash'); const holsArm = charmIs('holster');
  if(moved) fx.push({streak:true, x:sx0 + .5, y:sy0 + .5, tx:run.x + .5, ty:run.y + .5, t:.4, max:.4, face:run.face});
  if(hitF){
    if(moved >= 3) grant('dash4');
    attack(hitF, 1.6 + moved * .2, true);
    if(!hitF.dead && !hitF.boss){ const bx = hitF.x + dx, by = hitF.y + dy; if(walk(bx, by) && !foeAt(bx, by) && !(bx === run.x && by === run.y)){ hitF.x = bx; hitF.y = by; } hitF.held = Math.max(hitF.held || 0, 1); }
    shake = Math.max(shake, .3); sfx('crit'); vib(30);
    log(`돌진! ${moved}칸 달려가 들이받았어요`);
  } else { sfx('step'); log(moved ? `${moved}칸 돌진했어요` : '막혀서 움직이지 못했어요'); }
  if(holsArm && (moved || hitF)){ run.holsN = HOLS_N; texts.push({x:run.x + .5, y:run.y - 1, v:'🧰 다음 두 방 +40%', t:.8, c:CHARMS.holster.col}); }
  endTurn();
}
function useUlt(){
  if(state !== 'play' || turnLock) return;
  if((run.ult || 0) < ULT_NEED){ toast(`대청소 게이지 ${Math.floor(run.ult || 0)}%`); return; }
  const targets = foes.filter(f => !f.dead && vis[f.y * mw + f.x]);
  if(!targets.length){ toast('보이는 적이 없어요'); return; }
  run.ult = 0; run.ultLock = true;
  for(const f of targets) if(!f.dead) attack(f, f.boss ? 1.6 : 2.4, true);
  if(targets.filter(f => f.dead).length >= 5) grant('ult5');
  run.ultLock = false;
  ultFx = .6; fx.push({sweep:true, t:.7, max:.7}); shake = .6; sfx('ult'); vib([40, 30, 80]); toast('대청소!', true);
  log(`대청소로 보이는 적 ${targets.length}마리를 쓸었어요`); endTurn();
}
let spinFx = 0, ultFx = 0;
const skPrev = {};
function skillHud(){
  if(!run) return;
  const cd = run.cd || {};
  const set = (id, k, n, cls) => { const el = $(id); if(!el) return; el.style.setProperty(id === 'skUlt' ? '--u' : '--k', k.toFixed(3)); const c = el.querySelector('.cdn'); if(c) c.textContent = n || '';
    if(id !== 'skUlt') el.classList.toggle('cooling', k > 0); if(cls) for(const x in cls) el.classList.toggle(x, cls[x]); };
  const pop = id => { const el = $(id); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); };
  for(const [id, k, max] of [['skSpin', 'spin', SPIN_CD], ['skDash', 'dash', DASH_CD]]){ const v = cd[k] || 0; if(skPrev[k] > 0 && v === 0) pop(id); skPrev[k] = v; set(id, v / max, v ? v + '' : ''); }
  const u = Math.min(1, (run.ult || 0) / ULT_NEED); if(skPrev.u < 1 && u >= 1) pop('skUlt'); skPrev.u = u; set('skUlt', u, '', {ready:u >= 1});
}
function killFoe(f){
  tut.kill = 1;
  if(!f.boss) corpses.push({k:f.kind, x:f.rx, y:f.ry, face:f.face || 1, size:f.size || 1, t:0});
  f.dead = true; run.kills++; save.stats.kills++;
  tipjarPay(f); towelWipe(f); cellCharge(f); basketFill(f); orderKill(f);
  if(f.marked && f.markHit){ save.stats.markKills = (save.stats.markKills || 0) + 1; }
  if(f.wet > 0){ save.stats.wetKills = (save.stats.wetKills || 0) + 1; }
  if(charmIs('gear')){ const was = run.gearN || 0; if(was >= 3){ save.stats.gearKills = (save.stats.gearKills || 0) + 1; if(save.stats.gearKills >= 15) grant('gear15'); }
    run.gearN = Math.min(3, was + 1); run.gearT = GEAR_T; if(run.gearN > was) texts.push({x:run.x + .5, y:run.y - .8, v:'⚙️ ×' + run.gearN, t:.7, c:CHARMS.gear.col}); if(run.gearN === 3 && was === 2){ save.stats.gearMax = (save.stats.gearMax || 0) + 1; fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.35, max:.35, c:CHARMS.gear.col}); } }
  if(run.lockBox && !run.lockBox.open && !f.boss){ const lb = run.lockBox; lb.n++; texts.push({x:lb.x + .5, y:lb.y - .5, v:'🔒 ' + lb.n + '/' + lb.need, t:.8, c:'#B8860B'});
    if(lb.n >= lb.need){ lb.open = 1; lb.openAt = run.floorTurns || 0; sfx('level'); for(let i = 0; i < 3; i++) fx.push({ring:true, x:lb.x + .5, y:lb.y + .5, t:.35 + i * .2, max:.35 + i * .2, c:'#FFD23F'}); toast('🔓 철컥! 공구 상자가 열렸어요 · 가서 꺼내 와요', true); } }
  if(f.boss && charmIs('level') && run.hp >= maxHp()) grant('levelBoss');
  if(run.skF === f) run.skF = null;
  if(run.tapeF === f){ if(charmIs('tape') && run.tapeN >= TAPE_MAX){ grant('tapeMax'); save.stats.tapeKills = (save.stats.tapeKills || 0) + 1; } run.tapeF = null; run.tapeN = 0; }
  if(alarmOn()){ if(f.boss) grant('alarmBoss'); save.stats.alarmKills = (save.stats.alarmKills || 0) + 1; run.hp = Math.min(maxHp(), run.hp + 3); texts.push({x:run.x + .5, y:run.y - .6, v:'🚨 +3', t:.7, c:'#34C759'}); }
  if(run.freezeT > 0 && !f.boss){ save.stats.clockKills = (save.stats.clockKills || 0) + 1; if(save.stats.clockKills >= 10) grant('clock10'); texts.push({x:f.x + .5, y:f.y - .9, v:'멈춘 틈에!', t:.8, c:'#2F80ED'}); }
  if(charmIs('checklist') && !f.boss && (run.chkN || 0) < CHK_MAX){ run.chkN = (run.chkN || 0) + 1; save.stats.checklistTicks = (save.stats.checklistTicks || 0) + 1; texts.push({x:run.x + .5, y:run.y - .95, v:'📋 ' + run.chkN + '/' + CHK_MAX + (run.chkN >= CHK_MAX ? ' 완료!' : ''), t:.8, c:CHARMS.checklist.col}); }
  if(charmIs('sponge') && run.hp < maxHp()){ run.hp = Math.min(maxHp(), run.hp + 2); texts.push({x:run.x + .5, y:run.y - .6, v:'+2', t:.7, c:'#34C759'}); }
  if(charmIs('spark') && !run.sparking){ let best = null, bd = 99; for(const o of foes){ if(o.dead || o === f) continue; const d = Math.max(Math.abs(o.x - f.x), Math.abs(o.y - f.y)); if(d <= 3 && d < bd){ bd = d; best = o; } }
    if(best){ const d = Math.max(2, Math.round(atkOf(run.weapon) * .6)); best.hp -= d; best.flash = .15; best.sleep = false; texts.push({x:best.x + (best.boss ? 1 : .5), y:best.y - .2, v:'찌릿 ' + d, t:.8, c:CHARMS.spark.col});
      const ax = f.x + .5, ay = f.y + .5, bx = best.x + (best.boss ? 1 : .5), by = best.y + (best.boss ? 1 : .5); for(let i = 0; i <= 14; i++){ const k = i / 14; fx.push({x:ax + (bx - ax) * k + (Math.random() - .5) * .3, y:ay + (by - ay) * k + (Math.random() - .5) * .3, vx:0, vy:0, t:.55, c:i % 2 ? '#FFE27A' : '#FFB800', r:7}); }
      fx.push({ring:true, x:bx, y:by, t:.3, max:.3, c:'#FFB800'}); save.stats.sparks = (save.stats.sparks || 0) + 1;
      if(best.hp <= 0){ run.sparking = true; killFoe(best); run.sparking = false; save.stats.sparkKills = (save.stats.sparkKills || 0) + 1; if(save.stats.sparkKills >= 10) grant('spark10'); } } }
  if(setBrand() === 'iron' && run.hp < maxHp()){ run.hp = Math.min(maxHp(), run.hp + 3); texts.push({x:run.x + .5, y:run.y - .3, v:'+3', t:.7, c:'#34C759'}); }
  if(f.kind === 'nest'){ save.stats.nests = (save.stats.nests || 0) + 1; if(save.stats.nests >= 5) grant('nest5'); for(const o of foes) if(o.mom === f && !o.dead){ o.mom = null; } }
  if(f.kind === 'fire'){ save.stats.fires = (save.stats.fires || 0) + 1; if(!f.blasted && f.fuseT > 0){ save.stats.fireDefuse = (save.stats.fireDefuse || 0) + 1; texts.push({x:f.x + .5, y:f.y - .6, v:'불 껐어요', t:.8, c:'#5AC8FA'}); } }
  if(f.kind === 'oil'){ save.stats.oilers = (save.stats.oilers || 0) + 1; if(save.stats.oilers >= 8) grant('oil8'); if(!f.oiled){ save.stats.oilQuick = (save.stats.oilQuick || 0) + 1; if(save.stats.oilQuick >= 5) grant('oilQuick5'); texts.push({x:f.x + .5, y:f.y - .6, v:'기름 잠갔어요', t:.8, c:'#5B6B7A'}); } }
  if(f.kind === 'mirror'){ save.stats.mirrors = (save.stats.mirrors || 0) + 1; if(save.stats.mirrors >= 10) grant('mirror10'); }
  if(f.kind === 'plumb'){ save.stats.plumbs = (save.stats.plumbs || 0) + 1; if(save.stats.plumbs >= 10) grant('plumb10'); if(f.plT > 0){ save.stats.plumbStop = (save.stats.plumbStop || 0) + 1; texts.push({x:f.x + .5, y:f.y - .6, v:'추 멈춤!', t:.8, c:'#B0563A'}); } }
  if(f.kind === 'brace'){ save.stats.braces = (save.stats.braces || 0) + 1; if(save.stats.braces >= 10) grant('brace10'); if(!f.blocked){ save.stats.braceNone = (save.stats.braceNone || 0) + 1; if(save.stats.braceNone >= 10) grant('braceNone10'); } }
  if(f.kind === 'mimic'){ save.stats.mimics = (save.stats.mimics || 0) + 1; if(save.stats.mimics >= 10) grant('mimic10'); }
  if(f.kind === 'reel'){ save.stats.reels = (save.stats.reels || 0) + 1; if(f.rlT > 0){ save.stats.reelCut = (save.stats.reelCut || 0) + 1; texts.push({x:f.x + .5, y:f.y - .6, v:'줄 끊김!', t:.8, c:'#2F9E44'}); } if(save.stats.reels >= 10) grant('reel10'); }
  if(f.kind === 'tbox' && !f.blown){ save.stats.tboxes = (save.stats.tboxes || 0) + 1; if(f.tbN > 0){ save.stats.tboxDefuse = (save.stats.tboxDefuse || 0) + 1; texts.push({x:f.x + .5, y:f.y - .6, v:'해체!', t:.8, c:'#2F9E44'}); } if(save.stats.tboxes >= 10) grant('tbox10'); }
  if(f.kind === 'hone'){ save.stats.hones = (save.stats.hones || 0) + 1; if(save.stats.hones >= 10) grant('hone10'); if(!f.honedN){ save.stats.honeNone = (save.stats.honeNone || 0) + 1; if(save.stats.honeNone >= 10) grant('honeNone10'); } }
  if(f.honed && f.kind !== 'hone'){ save.stats.honeDefuse = (save.stats.honeDefuse || 0) + 1; }
  if(f.kind === 'cord'){ save.stats.cords = (save.stats.cords || 0) + 1; if(save.stats.cords >= 10) grant('cord10'); }
  if(f.kind === 'vial'){ save.stats.vials = (save.stats.vials || 0) + 1; if(save.stats.vials >= 10) grant('vial10'); }
  if(f.kind === 'gauge'){ save.stats.gauges = (save.stats.gauges || 0) + 1; if(save.stats.gauges >= 10) grant('gauge10'); }
  if(f.kind === 'roomba'){ save.stats.roombas = (save.stats.roombas || 0) + 1; if(save.stats.roombas >= 10) grant('roomba10'); }
  if(f.kind === 'scaffold'){ save.stats.scaffolds = (save.stats.scaffolds || 0) + 1; if(save.stats.scaffolds >= 10) grant('scaffold10'); }
  if(f.kind === 'suction'){ save.stats.suctions = (save.stats.suctions || 0) + 1; if(save.stats.suctions >= 10) grant('suction10'); }
  if(f.kind === 'plate'){ save.stats.plates = (save.stats.plates || 0) + 1; if(save.stats.plates >= 10) grant('plate10'); }
  if(f.kind === 'cclamp'){ save.stats.cclamps = (save.stats.cclamps || 0) + 1; if(save.stats.cclamps >= 10) grant('cclamp10'); if(run.gripF === f) run.gripF = null; }
  if(f.kind === 'bellows'){ save.stats.bellows = (save.stats.bellows || 0) + 1; if(save.stats.bellows >= 10) grant('bellows10'); }
  if(f.kind === 'seesaw'){ save.stats.seesaws = (save.stats.seesaws || 0) + 1; if(save.stats.seesaws >= 10) grant('seesaw10'); }
  if(f.kind === 'jack'){ save.stats.jacks = (save.stats.jacks || 0) + 1; if(save.stats.jacks >= 10) grant('jack10'); if((f.jkN || 0) >= JK_MAX) save.stats.jackTop = (save.stats.jackTop || 0) + 1; }
  if(f.kind === 'ratchet'){ save.stats.ratchets = (save.stats.ratchets || 0) + 1; if(save.stats.ratchets >= 10) grant('ratchet10'); if((f.rtN || 0) >= RT_MAX){ save.stats.ratchetTop = (save.stats.ratchetTop || 0) + 1; } }
  if(f.kind === 'dustpan'){ save.stats.dustpans = (save.stats.dustpans || 0) + 1; if(save.stats.dustpans >= 10) grant('dustpan10'); if(!f.panN){ save.stats.panNone = (save.stats.panNone || 0) + 1; if(save.stats.panNone >= 10) grant('panNone10'); } else { save.stats.panBig = (save.stats.panBig || 0) + 1; texts.push({x:f.x + .5, y:f.y - .6, v:'와르르 쏟아짐!', t:.8, c:'#2FB5A0'}); } }
  else if(!f.boss) panScoop(f);
  if(f.kind === 'mender'){ save.stats.menders = (save.stats.menders || 0) + 1; if(save.stats.menders >= 10) grant('mender10'); if(!f.healed){ save.stats.mendNone = (save.stats.mendNone || 0) + 1; if(save.stats.mendNone >= 10) grant('mendNone10'); } }
  if(f.kind === 'fogger'){ save.stats.foggers = (save.stats.foggers || 0) + 1; if(save.stats.foggers >= 10) grant('fogger10'); if(run.fogT > 0 && run.fogBy === f){ run.fogT = 0; save.stats.fogClear = (save.stats.fogClear || 0) + 1; if(save.stats.fogClear >= 10) grant('fogClear10'); texts.push({x:f.x + .5, y:f.y - .6, v:'연기 걷힘!', t:.8, c:'#6E7690'}); computeVis(); } }
  if(f.kind === 'sprayer'){ save.stats.sprayers = (save.stats.sprayers || 0) + 1; if(save.stats.sprayers >= 10) grant('sprayer10'); if(f.cnT > 0){ save.stats.coneStop = (save.stats.coneStop || 0) + 1; texts.push({x:f.x + .5, y:f.y - .6, v:'분무 멈춤!', t:.8, c:'#FF4F8B'}); } }
  if(f.kind === 'grinder'){ save.stats.grinders = (save.stats.grinders || 0) + 1; if(save.stats.grinders >= 10) grant('grinder10'); if(f.grT > 0){ save.stats.grindStop = (save.stats.grindStop || 0) + 1; texts.push({x:f.x + .5, y:f.y - .6, v:'불티 멈춤!', t:.8, c:'#3A8F6B'}); } }
  if(f.kind === 'tacker'){ save.stats.tackers = (save.stats.tackers || 0) + 1; if(save.stats.tackers >= 10) grant('tacker10'); if(f.tkT > 0){ save.stats.tackStop = (save.stats.tackStop || 0) + 1; texts.push({x:f.x + .5, y:f.y - .6, v:'철심 멈춤!', t:.8, c:'#6A7A90'}); } }
  if(f.kind === 'torch'){ save.stats.torches = (save.stats.torches || 0) + 1; if(save.stats.torches >= 10) grant('torch10'); if(f.tchT > 0){ save.stats.torchStop = (save.stats.torchStop || 0) + 1; texts.push({x:f.x + .5, y:f.y - .6, v:'불 꺼짐!', t:.8, c:'#FF8A1F'}); } }
  if(f.kind === 'laser'){ save.stats.lasers = (save.stats.lasers || 0) + 1; if(save.stats.lasers >= 10) grant('laser10'); if(f.lzT > 0){ save.stats.laserStop = (save.stats.laserStop || 0) + 1; texts.push({x:f.x + .5, y:f.y - .6, v:'전원 뚝!', t:.8, c:'#E0352B'}); } }
  if(f.kind === 'mallet'){ save.stats.mallets = (save.stats.mallets || 0) + 1; if(save.stats.mallets >= 10) grant('mallet10'); if(f.windT > 0){ save.stats.malletStop = (save.stats.malletStop || 0) + 1; texts.push({x:f.x + .5, y:f.y - .6, v:'망치 내려놔!', t:.8, c:'#2F9BD6'}); } }
  if(f.kind === 'swap'){ save.stats.swappers = (save.stats.swappers || 0) + 1; if(save.stats.swappers >= 10) grant('swapper10'); if(f.swapT > 0){ save.stats.swapStop = (save.stats.swapStop || 0) + 1; if(save.stats.swapStop >= 8) grant('swapStop8'); texts.push({x:f.x + .5, y:f.y - .6, v:'요술 끝!', t:.8, c:'#8E5CE0'}); } }
  if(f.kind === 'claw'){ save.stats.claws = (save.stats.claws || 0) + 1; if(save.stats.claws >= 10) grant('claw10'); if(f.loot > 0){ const g = Math.ceil(f.loot * CLAW_BACK); run.gold += g; save.stats.gold += g; save.stats.clawBack = (save.stats.clawBack || 0) + 1; save.stats.clawBackGold = (save.stats.clawBackGold || 0) + g; if(save.stats.clawBack >= 10) grant('clawBack10'); texts.push({x:f.x + .5, y:f.y - .6, v:'되찾았다! +' + g, t:1, c:'#E8A317', big:true}); for(let i = 0; i < 10; i++){ const a = -Math.PI * Math.random(); fx.push({x:f.x + .5, y:f.y + .5, vx:Math.cos(a) * 2.4, vy:Math.sin(a) * 2.4, t:.6, c:'#FFD23F', r:3}); } f.loot = 0; } }
  if(f.kind === 'piggy'){ const g = PIG_GOLD + run.floor * 3; run.gold += g; save.stats.gold += g; save.stats.piggies = (save.stats.piggies || 0) + 1; save.stats.pigGold = (save.stats.pigGold || 0) + g; if(save.stats.piggies >= 10) grant('piggy10'); if((f.seenT || 0) >= PIG_T - 2) grant('pigLast');
    texts.push({x:f.x + .5, y:f.y - .6, v:'동전 +' + g, t:1, c:'#E8A317'}); for(let i = 0; i < 10; i++){ const a = -Math.PI * Math.random(); fx.push({x:f.x + .5, y:f.y + .5, vx:Math.cos(a) * 2.4, vy:Math.sin(a) * 2.4, t:.6, c:'#FFD23F', r:3}); } sfx('gold'); }
  if(f.kind === 'clockbot'){ save.stats.clockbots = (save.stats.clockbots || 0) + 1; if(save.stats.clockbots >= 12) grant('clockbot12'); if(!f.rang){ save.stats.clockQuiet = (save.stats.clockQuiet || 0) + 1; if(save.stats.clockQuiet >= 8) grant('clockQuiet8'); texts.push({x:f.x + .5, y:f.y - .7, v:'쉿, 꺼졌어요', t:.8, c:'#34C759'}); } }
  if(f.kind === 'spring'){ save.stats.springs = (save.stats.springs || 0) + 1; if(f.dizzy > 0){ save.stats.springDizzyK = (save.stats.springDizzyK || 0) + 1; if(save.stats.springDizzyK >= 5) grant('springDizzy5'); } }
  if(f.kind === 'lid'){ save.stats.lids = (save.stats.lids || 0) + 1; if(save.stats.lids >= 10) grant('lid10'); }
  if(f.kind === 'mole') save.stats.moles = (save.stats.moles || 0) + 1;
  if(f.kind === 'shadow'){ save.stats.shadows = (save.stats.shadows || 0) + 1; if(f.blocked){ save.stats.shadowPin = (save.stats.shadowPin || 0) + 1; if(save.stats.shadowPin >= 5) grant('shadow5'); } }
  if(f.kind === 'roller'){ save.stats.rollers = (save.stats.rollers || 0) + 1; if(f.dizzy){ save.stats.rollDizzyK = (save.stats.rollDizzyK || 0) + 1; grant('rollDizzy'); } }
  if(f.kind === 'magnet'){ save.stats.magnetKills = (save.stats.magnetKills || 0) + 1; if(save.stats.magnetKills >= 10) grant('magnetK'); }
  if(f.bounty && run.bounty && run.bounty.f === f){ const left = BOUNTY_T - ((run.floorTurns || 0) - run.bounty.t), ok = left >= 0, g = Math.round((30 + run.floor * 6) * (ok ? 1 : .4)); run.bounty = null;
    run.gold += g; save.stats.gold += g; if(ok && !itemAt(f.x, f.y)) items.push(bestLoot(f.x, f.y)); sfx('gold'); shake = Math.max(shake, .3);
    for(let i = 0; i < 3; i++) fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.35 + i * .15, max:.35 + i * .15, c:i % 2 ? '#E0352B' : '#FFD23F'});
    toast(ok ? `📜 수배범을 잡았어요! 현상금 동전 ${g}개 + 반짝이는 장비 (${left}턴 남기고)` : `📜 늦었지만 잡았어요 · 현상금 절반도 안 되는 동전 ${g}개`, true);
    if(ok){ save.stats.bounties = (save.stats.bounties || 0) + 1; if(save.stats.bounties >= 5) grant('bounty5'); if(left >= BOUNTY_T - 12) grant('bountyFast'); } }
  if(f.mimic){ grant('mimic'); const l = bestLoot(f.x, f.y); if(!itemAt(f.x, f.y)) items.push(l); }
  if(f.bell && run.bell){ run.bell.left--; if(run.bell.left <= 0){ const b = run.bell; run.bell = null; const l = bestLoot(b.x, b.y); items.push(l); items.push({x:b.x, y:b.y + (walk(b.x, b.y + 1) && !itemAt(b.x, b.y + 1) ? 1 : 0), k:'gold', v:20 + run.floor * 3}); save.stats.bells = (save.stats.bells || 0) + 1; if(save.stats.bells >= 3) grant('bell3'); toast('종의 시험을 이겼어요 · 금빛 상자가 열렸어요', true); sfx('gold'); for(let i = 0; i < 4; i++) fx.push({ring:true, x:b.x + .5, y:b.y + .5, t:.4 + i * .15, max:.4 + i * .15, c:i % 2 ? '#FFD23F' : '#FFFFFF'}); } }
  if(!run.ultLock) run.ult = Math.min(ULT_NEED, (run.ult || 0) + (f.boss ? 30 : 6) * (charmIs('spring') ? 1.5 : 1));
  sfx('kill');
  if(f.boss){ shake = Math.max(shake, .8); fx.push({sweep:true, t:.7, max:.7}); for(let i = 0; i < 4; i++) fx.push({ring:true, x:f.x + 1, y:f.y + 1, t:.4 + i * .15, max:.4 + i * .15, c:i % 2 ? '#FFD23F' : '#FFFFFF'}); }
  for(let i = 0; i < (f.boss ? 9 : 4); i++){ const a = Math.random() * TAU; fx.push({puff:true, x:f.x + .5 + (f.boss ? .5 : 0) + Math.cos(a) * .2, y:f.y + .5 + (f.boss ? .5 : 0) + Math.sin(a) * .15, vx:Math.cos(a) * .9, vy:Math.sin(a) * .6 - .4, t:.55 + Math.random() * .2, max:.7, r:.22 + Math.random() * .14}); }
  for(let i = 0; i < (f.boss ? 40 : 10); i++){ const a = Math.random() * TAU, s = Math.random() * 3 + 1; fx.push({x:f.x + .5 + (f.boss ? .5 : 0), y:f.y + .5 + (f.boss ? .5 : 0), vx:Math.cos(a) * s, vy:Math.sin(a) * s, t:.6 + Math.random() * .3, c:f.col, r:3 + Math.random() * 4}); }
  { let xp = Math.round(f.xp * (1 + hubLv('xp') * .1) * (modIs('rush') ? 1.3 : 1));
    if(run.bpN > 0 && !f.boss){ run.bpN--; save.stats.blueprintKills = (save.stats.blueprintKills || 0) + 1; save.stats.blueprintXp = (save.stats.blueprintXp || 0) + xp; texts.push({x:f.x + .5, y:f.y - .9, v:'📘 경험치 ×2', t:.8, c:'#1971C2'}); xp *= 2;
      if(!run.bpN){ if(run.bpFloor === run.floor) grant('blueprintFull'); log('설계 도면을 다 썼어요'); } }
    gainXp(xp); }
  // 재료와 돈
  const am = area().mat, deep = run.floor > TOTAL_FLOORS;
  if(Math.random() < .55 || f.boss){ const n = f.boss ? 12 + areaIdx() * 4 : 1 + (Math.random() < .3 ? 1 : 0); const m = deep ? pick(Object.keys(MATS)) : am; run.mats[m] += n; log(`${MATS[m].name} ${n}개를 얻었어요`); }
  if(Math.random() < .12) run.mats.bolt++;
  if(charmIs('belt') && !f.boss && Math.random() < BELT_P){ const m = deep ? pick(Object.keys(MATS)) : am; run.mats[m]++; run.beltN = (run.beltN || 0) + 1; save.stats.beltMats = (save.stats.beltMats || 0) + 1; if(save.stats.beltMats >= 30) grant('belt30'); if(run.beltN >= 15) grant('beltRun'); texts.push({x:f.x + .5, y:f.y - .9, v:`🧰 +1 ${MATS[m].name}`, t:.8, c:CHARMS.belt.col}); }
  if(Math.random() < .25){ const it = rollItem(f.x, f.y); if(!itemAt(f.x, f.y) && walk(f.x, f.y)) items.push(it); }
  if(f.ai === 'split' && !f.small){ for(const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){ const x = f.x + dx, y = f.y + dy; if(walk(x, y) && !foeAt(x, y) && !(x === run.x && y === run.y)){ const s = spawnFoe('slime', x, y, 1 + (run.floor - 1) * .05); s.hp = s.max = Math.round(f.max * .35); s.small = true; s.size = .7; if(foes.filter(o => o.small && !o.dead).length > 12) break; } } }
  if(f.boss){
    boss = null; save.stats.bosses++; run.bossesThisRun++;
    const ai = areaIdx();
    sfx('win'); shake = .6; vib([40, 30, 80]);
    if(f.deep){
      grant('deepboss');
      const sx = Math.floor(mw / 2), sy = 4; map[sy * mw + sx] = 2; run.stairs = [sx, sy];
      const t = Math.floor(run.floor / 3);
      items.push({x:sx - 2, y:sy + 2, k:'weapon', it:{...WEAPONS[clamp(t, 0, WEAPONS.length - 1)], plus:2, brand:rollBrand(1)}});
      items.push({x:sx + 2, y:sy + 2, k:'armor', it:{...ARMORS[clamp(t, 0, ARMORS.length - 1)], plus:2, brand:items[items.length - 1].it.brand}});
      items.push({x:sx, y:sy + 3, k:'coffee'});
      toast(`${J(f.name, '을', '를')} 물리쳤어요. 더 깊이 내려가요`, true);
      run.areaHeal = false; persist(); return;
    }
    grant('b' + ai);
    if(!run.areaHeal) grant('nopot');
    if(ai + 1 > save.cleared) save.cleared = ai + 1;
    // 계단과 상자
    const sx = Math.floor(mw / 2), sy = 4; map[sy * mw + sx] = 2; run.stairs = [sx, sy];
    items.push({x:sx - 2, y:sy + 2, k:'weapon', it:{...WEAPONS[clamp(ai + 3, 0, WEAPONS.length - 1)], plus:1, brand:rollBrand(1)}});
    items.push({x:sx + 2, y:sy + 2, k:'armor', it:{...ARMORS[clamp(ai + 2, 0, ARMORS.length - 1)], plus:1, brand:items[items.length - 1].it.brand}});
    items.push({x:sx, y:sy + 3, k:'coffee'});
    if(ai === AREAS.length - 1){ toast('작업실을 되찾았어요. 더 깊은 창고로 이어져요', true); save.stats.wins++; if(run.weekly) grant('weekly'); }
    else toast(`${J(AREAS[ai].name, '을', '를')} 되찾았어요. 계단이 열렸어요`, true);
    run.areaHeal = false;
    persist();
  }
}
function freeAround(x, y){ const out = []; for(const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]){ const nx = x + dx, ny = y + dy; if(walk(nx, ny) && !foeAt(nx, ny) && !(nx === run.x && ny === run.y)) out.push([nx, ny]); } return out; }
function bestLoot(x, y){ const tier = clamp(Math.floor(run.floor / 3) + 1, 0, 99); return R() < .5 ? {x, y, k:'weapon', it:{...WEAPONS[clamp(tier, 0, WEAPONS.length - 1)], plus:2, brand:rollBrand(.5)}} : {x, y, k:'armor', it:{...ARMORS[clamp(tier, 0, ARMORS.length - 1)], plus:2, brand:rollBrand(.5)}}; }
function roomEvent(it){
  const x = it.x, y = it.y, scale = 1 + (run.floor - 1) * .09;
  if(it.ev === 'shop'){ setTimeout(() => { if(run && run.x === it.x && run.y === it.y) openShop(it); }, 200); return; }
  if(it.ev === 'well'){ // 소원 우물: 동전을 던지면 작은 행운이 와요. 한 번만
    const cost = 15 + run.floor * 2;
    if(run.gold < cost){ if(!it.told){ it.told = true; toast(`소원 우물 · 동전 ${cost}개가 있으면 소원을 빌 수 있어요`); } return; }
    items.splice(items.indexOf(it), 1); run.gold -= cost; sfx('gold');
    for(let i = 0; i < 3; i++) fx.push({ring:true, x:x + .5, y:y + .55, t:.35 + i * .2, max:.35 + i * .2, c:'#5AC8FA'});
    const r = Math.random(); let msg;
    if(r < .38){ heal(maxHp()); msg = '맑은 물이 솟아요 · 체력을 모두 채웠어요'; }
    else if(r < .68){ run.wellAtk = 3 + Math.floor(run.floor / 4); msg = `우물이 반짝여요 · 이 층에서 공격 +${run.wellAtk}`; }
    else if(r < .9){ const back = cost * 2; run.gold += back; msg = `동전이 튀어 올라요 · ${back}개를 돌려받았어요`; for(let i = 0; i < 10; i++){ const a = Math.random() * TAU; fx.push({x:x + .5, y:y + .4, vx:Math.cos(a) * 2, vy:-2 - Math.random() * 2, t:.7, c:'#FFD23F', r:3}); } }
    else { run.weapon.plus++; msg = `${run.weapon.name}이(가) 우물빛을 머금었어요 · 무기 +1`; }
    toast('🪙 ' + msg, true); log('소원 우물에 동전을 던졌어요');
    save.stats.wells = (save.stats.wells || 0) + 1; if(save.stats.wells >= 5) grant('well5'); persist(); updateHud(); return; }
  if(it.ev === 'gacha'){ // 캡슐 뽑기: 동전을 넣고 손잡이를 돌려요. 세 번까지
    const cost = 10 + run.floor * 2; if(it.left == null) it.left = 3;
    if(run.gold < cost){ if(!it.told){ it.told = true; toast(`캡슐 뽑기 · 동전 ${cost}개로 한 번 돌릴 수 있어요 (세 번까지)`); } return; }
    run.gold -= cost; it.left--; it.spin = 1; sfx('gold'); const cols = ['#FF6B8A', '#5AC8FA', '#FFD23F', '#7ED957'], c = pick(cols);
    for(let i = 0; i < 10; i++){ const a = Math.random() * TAU; fx.push({x:x + .5, y:y + .3, vx:Math.cos(a) * 2.2, vy:Math.sin(a) * 2.2 - 1, t:.6, c:i % 2 ? c : '#FFFFFF', r:3}); }
    const sp = freeAround(x, y)[0] || [x, y], r = Math.random(); let msg;
    if(r < .12){ const l = bestLoot(sp[0], sp[1]); items.push(l); msg = '대박! 반짝이는 장비 캡슐이에요'; save.stats.gachaJack = (save.stats.gachaJack || 0) + 1; grant('gachaJack'); shake = Math.max(shake, .35); fx.push({ring:true, x:x + .5, y:y + .5, t:.5, max:.5, c:'#FFD23F'}); }
    else if(r < .42){ items.push({x:sp[0], y:sp[1], k:'coffee'}); msg = '커피 캡슐이 굴러 나왔어요'; }
    else if(r < .75){ const m = pick(Object.keys(MATS)), n = 3 + Math.floor(run.floor / 5); run.mats[m] += n; msg = `${MATS[m].name} ${n}개가 든 캡슐이에요`; }
    else if(r < .9){ const back = Math.round(cost * 1.8); run.gold += back; msg = `동전 캡슐 · ${back}개가 쏟아져요`; }
    else { heal(5); msg = '꽝! 사탕 하나 · 체력 +5'; }
    toast('🎰 ' + msg + (it.left > 0 ? ` (남은 횟수 ${it.left})` : ''), true); log('캡슐 뽑기를 돌렸어요');
    if(it.left <= 0) items.splice(items.indexOf(it), 1);
    save.stats.gacha = (save.stats.gacha || 0) + 1; if(save.stats.gacha >= 10) grant('gacha10'); persist(); updateHud(); return; }
  if(it.ev === 'tmap'){ // 보물 지도: 주우면 이 층 어딘가에 붉은 X가 그려져요. 그 자리를 밟으면 보물을 파내요
    items.splice(items.indexOf(it), 1); let best = null;
    const mh2 = Math.floor(map.length / mw); for(let k = 0; k < 400; k++){ const tx = Math.floor(Math.random() * mw), ty = Math.floor(Math.random() * mh2); const d = Math.abs(tx - x) + Math.abs(ty - y);
      if(map[ty * mw + tx] !== 1 || itemAt(tx, ty) || foeAt(tx, ty) || (run.stairs && tx === run.stairs[0] && ty === run.stairs[1])) continue; if(!best || d > best[2]) best = [tx, ty, d]; if(d >= 10) break; }
    if(!best){ run.gold += 10 + run.floor * 2; toast('🗺️ 지도가 낡아 알아볼 수 없어요 · 대신 끼워 둔 동전을 챙겼어요'); updateHud(); return; }
    items.push({x:best[0], y:best[1], k:'ev', ev:'dig'}); for(let yy = best[1] - 1; yy <= best[1] + 1; yy++) for(let xx = best[0] - 1; xx <= best[0] + 1; xx++) if(inMap(xx, yy)) seen[yy * mw + xx] = 1;
    const dirs = (best[1] < y ? '위' : best[1] > y ? '아래' : '') + (best[0] < x ? '왼' : best[0] > x ? '오른' : '');
    sfx('gold'); toast(`🗺️ 보물 지도 · ${dirs ? dirs + '쪽 ' : ''}${best[2]}칸쯤에 붉은 X가 있어요. 밟으면 파내요`, true); log('보물 지도를 펼쳤어요');
    run.tmapAt = run.floorTurns || 0; persist(); return; }
  if(it.ev === 'dig'){ // 붉은 X: 삽으로 파면 상자가 나와요. 지도를 펴고 빨리 오면 보너스
    items.splice(items.indexOf(it), 1); const g = 20 + run.floor * 4, quick = (run.floorTurns || 0) - (run.tmapAt || 0) <= 25;
    run.gold += g; save.stats.gold += g; const sp = freeAround(x, y)[0] || [x, y]; let msg = `동전 ${g}개`;
    if(quick || Math.random() < .5){ items.push(bestLoot(sp[0], sp[1])); msg += ' + 반짝이는 장비'; }
    else { const m = pick(Object.keys(MATS)), n = 4 + Math.floor(run.floor / 4); run.mats[m] += n; msg += ` + ${MATS[m].name} ${n}개`; }
    sfx('gold'); shake = Math.max(shake, .3); fx.push({ring:true, x:x + .5, y:y + .5, t:.45, max:.45, c:'#FFD23F'});
    for(let i = 0; i < 14; i++){ const a = -Math.PI * Math.random(); fx.push({x:x + .5, y:y + .5, vx:Math.cos(a) * 2.6, vy:Math.sin(a) * 2.6, t:.7, c:i % 3 ? '#B5884F' : '#FFD23F', r:3}); }
    toast(`⛏️ 보물을 파냈어요! ${msg}${quick ? ' (빠른 탐험 보너스)' : ''}`, true); log('붉은 X 자리에서 보물을 파냈어요');
    save.stats.treasures = (save.stats.treasures || 0) + 1; if(save.stats.treasures >= 5) grant('tmap5'); persist(); updateHud(); return; }
  if(it.ev === 'breaker'){ // 착암기: 방금 걸어온 방향으로 최대 BRK_N칸 벽을 뚫어 길을 내고, 그 줄에 선 적에게 쾅 피해
    items.splice(items.indexOf(it), 1); const [dx, dy] = run.lastMv || [1, 0], mh2 = Math.floor(map.length / mw), dmg = Math.round(atk() * 1.5 + run.floor * 2); let dug = 0, hitN = 0;
    for(let i = 1; i <= BRK_N; i++){ const nx = x + dx * i, ny = y + dy * i; if(nx <= 0 || ny <= 0 || nx >= mw - 1 || ny >= mh2 - 1) break;
      if(map[ny * mw + nx] === 0){ map[ny * mw + nx] = 1; dug++; for(let k = 0; k < 4; k++) fx.push({x:nx + .5, y:ny + .5, vx:(Math.random() - .5) * 3, vy:(Math.random() - .5) * 3, t:.5, c:k % 2 ? '#8E939E' : '#C9A877', r:3}); }
      seen[ny * mw + nx] = 1; const f = foeAt(nx, ny); if(f && !f.dead){ f.hp -= dmg; f.flash = .2; f.sleep = false; hitN++; texts.push({x:f.x + .5, y:f.y - .2, v:'쾅 ' + dmg, t:.8, c:'#C8781E'}); if(f.hp <= 0) killFoe(f); } }
    sfx('hit'); shake = Math.max(shake, .25 + dug * .02); fx.push({ring:true, x:x + .5, y:y + .5, t:.35, max:.35, c:'#C9A877'});
    save.stats.breakers = (save.stats.breakers || 0) + 1; save.stats.brkWalls = (save.stats.brkWalls || 0) + dug; save.stats.brkHits = (save.stats.brkHits || 0) + hitN; if(save.stats.brkWalls >= 40) grant('brk40'); if(hitN >= 2) grant('brkHit');
    toast(`🛠️ 착암기 · 드드드득! ${dug ? `벽 ${dug}칸을 뚫어 길을 냈어요` : '앞이 이미 뚫려 있었어요'}${hitN ? ` · 적 ${hitN}마리에게 ${dmg} 피해` : ''}`, true); log(`착암기로 벽 ${dug}칸을 뚫었어요`); computeVis(); persist(); updateHud(); return; }
  if(it.ev === 'epoxy'){ // 에폭시 통: 둘레 2칸 적이 끈적한 수지에 3턴 동안 굳어 꼼짝 못 해요
    items.splice(items.indexOf(it), 1); let n = 0;
    for(const f of foes){ if(f.dead || f.boss) continue; if(Math.max(Math.abs(f.x - run.x), Math.abs(f.y - run.y)) > EPOXY_R) continue; f.held = Math.max(f.held || 0, EPOXY_T); f.sleep = false; f.flash = .2; n++; texts.push({x:f.x + .5, y:f.y - .2, v:'굳음!', t:.9, c:'#C98A2B'}); fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.35, max:.35, c:'#E8B04A'}); }
    save.stats.epoxies = (save.stats.epoxies || 0) + 1; save.stats.epoxyFoes = (save.stats.epoxyFoes || 0) + n; if(save.stats.epoxies >= 8) grant('epoxy8'); if(n >= 4) grant('epoxyBig');
    if(!n) run.gold += EPOXY_G; sfx(n ? 'ui' : 'gold'); fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.45, max:.45, c:'#E8B04A'});
    toast(n ? `🍯 에폭시 통 · 적 ${n}마리가 ${EPOXY_T}턴 동안 굳었어요` : `🍯 에폭시 통 · 둘레에 적이 없어 남은 통을 팔았어요 (동전 +${EPOXY_G})`, true); log(n ? `에폭시로 적 ${n}마리를 굳혔어요` : '에폭시 통을 동전으로 바꿨어요'); persist(); updateHud(); return; }
  if(it.ev === 'nailgun'){ // 못 박는 기계: 위·아래·왼쪽·오른쪽으로 벽까지 못을 쏴요. 줄 위 적마다 피해(뒤에 선 적도 맞아요)
    items.splice(items.indexOf(it), 1); const dmg = Math.round(5 + run.floor * 1.5); let hitN = 0, killN = 0;
    for(const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){ let len = 0;
      for(let i = 1; i <= NAIL_LEN; i++){ const nx = run.x + dx * i, ny = run.y + dy * i; if(!walk(nx, ny)) break; len = i; const f = foeAt(nx, ny);
        if(f && !f.dead){ f.hp -= dmg; f.flash = .2; f.sleep = false; hitN++; texts.push({x:f.x + .5, y:f.y - .2, v:'탕 ' + dmg, t:.8, c:'#7A8A99'}); if(f.hp <= 0){ killN++; killFoe(f); } } }
      for(let i = 0; i < 5; i++) fx.push({x:run.x + .5, y:run.y + .5, vx:dx * (6 + i * 2), vy:dy * (6 + i * 2), t:Math.max(.08, len / (6 + i * 2)), c:i % 2 ? '#C9D3DD' : '#7A8A99', r:2}); }
    save.stats.nailguns = (save.stats.nailguns || 0) + 1; save.stats.nailHits = (save.stats.nailHits || 0) + hitN; save.stats.nailKills = (save.stats.nailKills || 0) + killN; if(save.stats.nailguns >= 8) grant('nail8'); if(hitN >= 3) grant('nailBig');
    sfx('hit'); shake = Math.max(shake, .18); fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.35, max:.35, c:'#9AA8B6'});
    toast(`🔩 못 박는 기계 · 탕탕탕탕! ${hitN ? `적 ${hitN}번 맞혀 ${dmg}씩 피해${killN ? ` · ${killN}마리 쓰러뜨림` : ''}` : '네 방향 모두 빗나갔어요'}`, true); log(`못 박는 기계로 적 ${hitN}번 맞혔어요`); persist(); updateHud(); return; }
  if(it.ev === 'lathe'){ // 목선반: 다음 공격 몇 번이 곁의 다른 적까지 휘감아 쳐요
    items.splice(items.indexOf(it), 1); run.latheN = (run.latheN || 0) + LATHE_N; sfx('gold'); shake = Math.max(shake, .1);
    for(let i = 0; i < 14; i++){ const a = i / 14 * TAU; fx.push({x:run.x + .5, y:run.y + .5, vx:Math.cos(a) * 5, vy:Math.sin(a) * 5, t:.35, c:i % 2 ? '#E7C28B' : '#A0662E', r:2}); }
    fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.4, max:.4, c:'#C98A4B'});
    save.stats.lathes = (save.stats.lathes || 0) + 1; if(save.stats.lathes >= 8) grant('lathe8');
    toast(`🪵 목선반 · 위이잉! 다음 공격 ${run.latheN}번이 곁의 다른 적도 ${Math.round(LATHE_K * 100)}% 피해로 휘감아요`, true); log('목선반을 돌렸어요 · 휘감기 준비'); persist(); updateHud(); return; }
  if(it.ev === 'hush'){ // 백색소음기: 둘레 5칸 비보스 적이 3턴 동안 깊이 잠들어요(맞으면 깨요)
    items.splice(items.indexOf(it), 1); let n = 0;
    for(const f of foes){ if(f.dead || f.boss || Math.max(Math.abs(f.x - run.x), Math.abs(f.y - run.y)) > HUSH_R) continue; f.sleep = true; f.hushT = HUSH_T; n++; texts.push({x:f.x + .5, y:f.y - .55, v:'zZ', t:.9, c:'#748FFC'}); fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.35, max:.35, c:'#748FFC'}); }
    for(let i = 0; i < 3; i++) fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.4 + i * .15, max:.4 + i * .15, c:'#BAC8FF'});
    save.stats.hushes = (save.stats.hushes || 0) + 1; save.stats.hushSleeps = (save.stats.hushSleeps || 0) + n; if(save.stats.hushes >= 8) grant('hush8'); if(n >= 3) grant('hushBig');
    sfx(n ? 'heal' : 'ui');
    toast(`📻 백색소음기 · 쉬이… ${n ? `둘레 적 ${n}마리가 ${HUSH_T}턴 동안 깊이 잠들었어요(맞으면 깨요)` : '둘레에 재울 적이 없었어요'}`, true); log(n ? `백색소음기로 적 ${n}마리를 재웠어요` : '백색소음기가 조용히 돌았어요'); persist(); updateHud(); return; }
  if(it.ev === 'ktimer'){ // 주방 타이머: 그 자리에 놓으면 KT_T턴 뒤 띠리링! 타이머 둘레 2칸 적에게 피해
    items.splice(items.indexOf(it), 1); run.ktm = {x:it.x, y:it.y, t:KT_T}; sfx('ui');
    fx.push({ring:true, x:it.x + .5, y:it.y + .5, t:.4, max:.4, c:'#12B886'});
    save.stats.ktimers = (save.stats.ktimers || 0) + 1; if(save.stats.ktimers >= 8) grant('ktimer8');
    toast(`⏲️ 주방 타이머 · ${KT_T}턴 뒤 이 자리에서 띠리링! 타이머 둘레 2칸 적에게 ${ktDmg()} 피해 · 적을 이쪽으로 꾀어 와요`, true); log('주방 타이머를 맞춰 놓았어요'); persist(); updateHud(); return; }
  if(it.ev === 'order'){ // 작업 지시서: 12턴 안에 적 3마리를 쓰러뜨리면 동전과 그 구역 재료를 받아요. 늦으면 아무것도 없어요
    items.splice(items.indexOf(it), 1); run.ordT = ORD_T + 1; run.ordN = 0; sfx('ui');
    fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.4, max:.4, c:'#364FC7'});
    save.stats.orders = (save.stats.orders || 0) + 1; if(save.stats.orders >= 8) grant('order8');
    toast(`📋 작업 지시서 · ${ORD_T}턴 안에 적 ${ORD_K}마리 쓰러뜨리기`, true); log('작업 지시서를 받았어요'); persist(); updateHud(); return; }
  if(it.ev === 'basket'){ // 재료 바구니: 다음에 쓰러뜨리는 적 5마리(보스 빼고)마다 그 구역 재료가 1개씩 꼭 더 나와요
    items.splice(items.indexOf(it), 1); run.basketN = (run.basketN || 0) + BASKET_N; sfx('ui');
    fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.4, max:.4, c:'#A47148'});
    save.stats.baskets = (save.stats.baskets || 0) + 1; if(save.stats.baskets >= 8) grant('basket8');
    toast(`🪣 재료 바구니 · 다음에 쓰러뜨리는 적 ${run.basketN}마리마다 재료 +1`, true); log('재료 바구니를 챙겼어요'); persist(); updateHud(); return; }
  if(it.ev === 'cell'){ // 충전 건전지: 다음에 쓰러뜨리는 적 5마리마다 회전 망치·돌진 대기 1턴씩 줄어요
    items.splice(items.indexOf(it), 1); run.cellN = (run.cellN || 0) + CELL_N; sfx('ui');
    fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.4, max:.4, c:'#F59F00'});
    save.stats.cells = (save.stats.cells || 0) + 1; if(save.stats.cells >= 8) grant('cell8');
    toast(`🔋 충전 건전지 · 다음에 쓰러뜨리는 적 ${run.cellN}마리마다 회전 망치·돌진 대기 -1턴`, true); log('충전 건전지를 챙겼어요'); persist(); updateHud(); return; }
  if(it.ev === 'towel'){ // 땀 닦는 수건: 다음에 쓰러뜨리는 적 5마리마다 체력 3+층
    items.splice(items.indexOf(it), 1); run.towelN = (run.towelN || 0) + TOWEL_N; sfx('heal');
    fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.4, max:.4, c:'#0CA678'});
    save.stats.towels = (save.stats.towels || 0) + 1; if(save.stats.towels >= 8) grant('towel8');
    toast(`🧺 땀 닦는 수건 · 다음에 쓰러뜨리는 적 ${run.towelN}마리마다 땀을 닦고 체력 +${TOWEL_H0 + run.floor}`, true); log('땀 닦는 수건을 챙겼어요'); persist(); updateHud(); return; }
  if(it.ev === 'tipjar'){ // 팁 통: 다음에 쓰러뜨리는 적 6마리마다 동전 4+층
    items.splice(items.indexOf(it), 1); run.tipN = (run.tipN || 0) + TIP_N; sfx('gold');
    fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.4, max:.4, c:'#F59F00'});
    save.stats.tipjars = (save.stats.tipjars || 0) + 1; if(save.stats.tipjars >= 8) grant('tipjar8');
    toast(`🪙 팁 통 · 다음에 쓰러뜨리는 적 ${run.tipN}마리마다 동전 ${TIP_G0 + run.floor}개씩 팁을 받아요`, true); log('팁 통을 챙겼어요'); persist(); updateHud(); return; }
  if(it.ev === 'loupe'){ // 확대경: 다음 공격 4번이 적의 틈을 찾아 반드시 치명타로 들어가요
    items.splice(items.indexOf(it), 1); run.lpN = (run.lpN || 0) + LOUPE_N; sfx('ui');
    fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.4, max:.4, c:'#F08C00'});
    save.stats.loupes = (save.stats.loupes || 0) + 1; if(save.stats.loupes >= 8) grant('loupe8');
    toast(`🔎 확대경 · 다음 공격 ${run.lpN}번이 틈을 찾아 반드시 치명타!`, true); log('확대경을 챙겼어요'); persist(); updateHud(); return; }
  if(it.ev === 'awl'){ // 송곳: 다음 공격 5번이 적 방어를 뚫어요
    items.splice(items.indexOf(it), 1); run.awlN = (run.awlN || 0) + AWL_N; sfx('ui');
    fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.4, max:.4, c:'#5C7CFA'});
    save.stats.awls = (save.stats.awls || 0) + 1; if(save.stats.awls >= 8) grant('awl8');
    toast(`🪛 송곳 · 다음 공격 ${run.awlN}번이 적의 방어를 콕 뚫어요(방어 무시)`, true); log('송곳을 챙겼어요'); persist(); updateHud(); return; }
  if(it.ev === 'pylon'){ // 안전 고깔: 8턴 동안 내 곁으로 새로 다가온 적이 고깔에 걸려 피해를 받고 한 턴 어질해요
    items.splice(items.indexOf(it), 1); run.pylonT = (run.pylonT || 0) + PYLON_T; run.pylonN = 0; sfx('ui');
    for(const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) fx.push({x:run.x + .5, y:run.y + .5, vx:dx * 4, vy:dy * 4, t:.3, c:'#FF6B00', r:3});
    fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.4, max:.4, c:'#FF922B'});
    save.stats.pylons = (save.stats.pylons || 0) + 1; if(save.stats.pylons >= 8) grant('pylon8');
    toast(`🚧 안전 고깔 · ${run.pylonT}턴 동안 곁으로 다가오는 적이 고깔에 걸려 넘어져요(피해 ${pylonDmg()} + 한 턴 어질)`, true); log('안전 고깔을 둘러 세웠어요'); persist(); updateHud(); return; }
  if(it.ev === 'pack'){ // 찜질 팩: 10턴 동안 턴마다 체력 +2
    items.splice(items.indexOf(it), 1); run.packT = (run.packT || 0) + PACK_T; run.packSum = 0; sfx('heal');
    for(let i = 0; i < 8; i++) fx.push({x:run.x + .3 + Math.random() * .4, y:run.y + .5, vx:(Math.random() - .5) * 1.5, vy:-2.5 - Math.random() * 2, t:.6, c:i % 2 ? '#FFC9A8' : '#FF922B', r:2});
    fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.45, max:.45, c:'#FF922B'});
    save.stats.packs = (save.stats.packs || 0) + 1; if(save.stats.packs >= 8) grant('pack8');
    toast(`♨️ 찜질 팩 · 뜨끈! ${run.packT}턴 동안 턴마다 체력 +${PACK_H}`, true); log('찜질 팩을 붙였어요 · 턴마다 체력 회복'); persist(); updateHud(); return; }
  if(it.ev === 'tarp'){ // 방수포: 다음에 받는 피해 3번을 절반으로
    items.splice(items.indexOf(it), 1); run.tarpN = (run.tarpN || 0) + TARP_N; sfx('gold');
    for(let i = 0; i < 10; i++){ const a = i / 10 * TAU; fx.push({x:run.x + .5, y:run.y + .5, vx:Math.cos(a) * 4, vy:Math.sin(a) * 4, t:.4, c:i % 2 ? '#74C0FC' : '#1864AB', r:2}); }
    fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.45, max:.45, c:'#1C7ED6'});
    save.stats.tarps = (save.stats.tarps || 0) + 1; if(save.stats.tarps >= 8) grant('tarp8');
    toast(`⛺ 방수포 · 펄럭! 다음에 받는 피해 ${run.tarpN}번을 절반으로 줄여요`, true); log('방수포를 덮어썼어요 · 피해 절반'); persist(); updateHud(); return; }
  if(it.ev === 'blueprint'){ // 설계 도면: 다음 적 6마리(보스 빼고)를 쓰러뜨릴 때 경험치 두 배
    items.splice(items.indexOf(it), 1); run.bpN = (run.bpN || 0) + BP_N; run.bpFloor = run.floor; sfx('gold');
    for(let i = 0; i < 10; i++){ const a = i / 10 * TAU; fx.push({x:run.x + .5, y:run.y + .5, vx:Math.cos(a) * 5, vy:Math.sin(a) * 5, t:.4, c:i % 2 ? '#A5D8FF' : '#1971C2', r:2}); }
    fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.45, max:.45, c:'#4DABF7'});
    save.stats.blueprints = (save.stats.blueprints || 0) + 1; if(save.stats.blueprints >= 8) grant('blueprint8');
    toast(`📘 설계 도면 · 촤르륵! 다음 적 ${run.bpN}마리를 쓰러뜨리면 경험치 두 배`, true); log('설계 도면을 펼쳤어요 · 경험치 두 배'); persist(); updateHud(); return; }
  if(it.ev === 'file'){ // 평줄: 둘레 4칸 안 적의 날을 갈아 무디게, 공격력 40% 깎기
    items.splice(items.indexOf(it), 1); let n = 0;
    for(const f of foes){ if(f.dead || f.filed || Math.max(Math.abs(f.x - run.x), Math.abs(f.y - run.y)) > FILE_R) continue; f.filed = 1; f.atk0 = f.atk; f.atk = Math.max(1, Math.round(f.atk * (1 - FILE_K))); n++; f.flash = .2; f.sleep = false; texts.push({x:f.x + .5, y:f.y - .55, v:'무뎌짐 ' + f.atk0 + '→' + f.atk, t:.9, c:'#868E96'}); fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.35, max:.35, c:'#ADB5BD'}); }
    for(let i = 0; i < 12; i++){ const a = i / 12 * TAU; fx.push({x:run.x + .5, y:run.y + .5, vx:Math.cos(a) * 6, vy:Math.sin(a) * 6, t:.4, c:i % 2 ? '#DEE2E6' : '#868E96', r:2}); }
    fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.45, max:.45, c:'#868E96'});
    save.stats.files = (save.stats.files || 0) + 1; save.stats.fileTags = (save.stats.fileTags || 0) + n; if(save.stats.files >= 8) grant('file8'); if(n >= 3) grant('fileBig');
    sfx(n ? 'gold' : 'ui'); shake = Math.max(shake, .06);
    toast(`🪚 평줄 · 스윽스윽! ${n ? `둘레 적 ${n}마리의 날을 갈아 공격력 -${Math.round(FILE_K * 100)}%` : '둘레에 무디게 할 적이 없었어요'}`, true); log(n ? `평줄로 적 ${n}마리를 무디게 했어요` : '평줄이 헛갈렸어요'); persist(); updateHud(); return; }
  if(it.ev === 'marker'){ // 형광 마커: 둘레 4칸 안 적에 형광 표시, 쓰러질 때까지 30% 더 아프게
    items.splice(items.indexOf(it), 1); let n = 0;
    for(const f of foes){ if(f.dead || Math.max(Math.abs(f.x - run.x), Math.abs(f.y - run.y)) > MARK_R) continue; if(!f.marked) n++; f.marked = 1; f.flash = .2; f.sleep = false; texts.push({x:f.x + .5, y:f.y - .55, v:'표시!', t:.8, c:'#74B816'}); fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.35, max:.35, c:'#C0EB75'}); }
    for(let i = 0; i < 12; i++){ const a = i / 12 * TAU; fx.push({x:run.x + .5, y:run.y + .5, vx:Math.cos(a) * 6, vy:Math.sin(a) * 6, t:.4, c:i % 2 ? '#D8F5A2' : '#94D82D', r:2}); }
    fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.45, max:.45, c:'#94D82D'});
    save.stats.markers = (save.stats.markers || 0) + 1; save.stats.markTags = (save.stats.markTags || 0) + n; if(save.stats.markers >= 8) grant('marker8'); if(n >= 3) grant('markerBig');
    sfx(n ? 'gold' : 'ui'); shake = Math.max(shake, .06);
    toast(`🖍️ 형광 마커 · 쓱쓱! ${n ? `둘레 적 ${n}마리에 표시 · 쓰러질 때까지 내 공격 +${Math.round((MARK_K - 1) * 100)}%` : '둘레에 표시할 적이 없었어요'}`, true); log(n ? `형광 마커로 적 ${n}마리에 표시했어요` : '형광 마커가 헛그었어요'); persist(); updateHud(); return; }
  if(it.ev === 'sander'){ // 벨트 샌더: 둘레 3칸 안 적의 방어를 몽땅 갈아 0으로, 살짝 긁는 피해도 줘요
    items.splice(items.indexOf(it), 1); const dmg = Math.round(3 + run.floor); let hitN = 0, strip = 0, bare = 0, killN = 0;
    for(const f of foes.slice()){ if(f.dead || Math.max(Math.abs(f.x - run.x), Math.abs(f.y - run.y)) > SANDER_R) continue; hitN++; f.sleep = false; f.flash = .2;
      if(f.def > 0){ strip += f.def; bare++; f.def = 0; f.sanded = Math.max(f.sanded || 0, 1); texts.push({x:f.x + .5, y:f.y - .55, v:'방어 0!', t:.8, c:'#B5813C'}); }
      f.hp -= dmg; texts.push({x:f.x + .5, y:f.y - .2, v:'사각 ' + dmg, t:.8, c:'#8A5A24'}); if(f.hp <= 0){ killN++; killFoe(f); } }
    for(let i = 0; i < 18; i++){ const a = Math.random() * TAU, sp = 3 + Math.random() * 5; fx.push({x:run.x + .5, y:run.y + .5, vx:Math.cos(a) * sp, vy:Math.sin(a) * sp, t:.45, c:i % 2 ? '#E7C28B' : '#B5813C', r:2}); }
    fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.45, max:.45, c:'#B5813C'});
    save.stats.sanders = (save.stats.sanders || 0) + 1; save.stats.sanderHits = (save.stats.sanderHits || 0) + hitN; save.stats.sanderStrip = (save.stats.sanderStrip || 0) + strip; if(save.stats.sanders >= 8) grant('sander8'); if(bare >= 3) grant('sanderBare');
    sfx(hitN ? 'hit' : 'ui'); shake = Math.max(shake, hitN ? .15 : .05);
    toast(`🪚 벨트 샌더 · 사각사각! ${hitN ? `둘레 적 ${hitN}마리에게 ${dmg} 피해${bare ? ` · ${bare}마리 방어 0(${strip} 깎음)` : ''}${killN ? ` · ${killN}마리 쓰러뜨림` : ''}` : '둘레에 적이 없었어요'}`, true); log(hitN ? `벨트 샌더로 적 ${hitN}마리 방어를 갈았어요` : '벨트 샌더가 헛돌았어요'); persist(); updateHud(); return; }
  if(it.ev === 'miter'){ // 각도 절단기: 네 대각선(X자)으로 벽까지 톱날이 지나가요. 못 박는 기계(+자)와 반대예요
    items.splice(items.indexOf(it), 1); const dmg = Math.round(6 + run.floor * 1.5); let hitN = 0, killN = 0;
    for(const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]){ let len = 0;
      for(let i = 1; i <= MITER_LEN; i++){ const nx = run.x + dx * i, ny = run.y + dy * i; if(!walk(nx, ny)) break; len = i; const f = foeAt(nx, ny);
        if(f && !f.dead){ f.hp -= dmg; f.flash = .2; f.sleep = false; hitN++; texts.push({x:f.x + .5, y:f.y - .2, v:'슥 ' + dmg, t:.8, c:'#C0392B'}); if(f.hp <= 0){ killN++; killFoe(f); } } }
      for(let i = 0; i < 5; i++) fx.push({x:run.x + .5, y:run.y + .5, vx:dx * (5 + i * 2), vy:dy * (5 + i * 2), t:Math.max(.08, len / (5 + i * 2)), c:i % 2 ? '#C9D3DD' : '#C0392B', r:2}); }
    save.stats.miters = (save.stats.miters || 0) + 1; save.stats.miterHits = (save.stats.miterHits || 0) + hitN; save.stats.miterKills = (save.stats.miterKills || 0) + killN; if(save.stats.miters >= 8) grant('miter8'); if(hitN >= 3) grant('miterBig');
    sfx(hitN ? 'hit' : 'ui'); shake = Math.max(shake, hitN ? .18 : .05);
    toast(`📐 각도 절단기 · 슥삭! ${hitN ? `대각선 위 적 ${hitN}마리에게 ${dmg} 피해${killN ? ` · ${killN}마리 쓰러뜨림` : ''}` : '대각선 위에 적이 없었어요'}`, true); log(hitN ? `각도 절단기로 적 ${hitN}마리 베었어요` : '각도 절단기가 헛돌았어요'); persist(); updateHud(); return; }
  if(it.ev === 'ringsaw'){ // 원형 톱 레일: 내 둘레 2~4칸 고리를 톱날이 한 바퀴 돌며 그 위 적을 모두 베어요. 바로 옆 적은 안 닿아요
    items.splice(items.indexOf(it), 1); const dmg = Math.round(9 + run.floor * 2); let hitN = 0, killN = 0;
    for(const f of foes.slice()){ if(f.dead) continue; const d = Math.max(Math.abs(f.x - run.x), Math.abs(f.y - run.y)); if(d < RSAW_IN || d > RSAW_OUT) continue; f.hp -= dmg; f.flash = .2; f.sleep = false; hitN++; texts.push({x:f.x + .5, y:f.y - .2, v:'위잉 ' + dmg, t:.8, c:'#D14B2E'}); if(f.hp <= 0){ killN++; killFoe(f); } }
    for(let i = 0; i < 16; i++){ const a = i / 16 * TAU, r = 3; fx.push({x:run.x + .5 + Math.cos(a) * r, y:run.y + .5 + Math.sin(a) * r, vx:-Math.sin(a) * 6, vy:Math.cos(a) * 6, t:.3, c:i % 2 ? '#D14B2E' : '#C9D3DD', r:2.5}); }
    save.stats.ringsaws = (save.stats.ringsaws || 0) + 1; save.stats.ringsawHits = (save.stats.ringsawHits || 0) + hitN; save.stats.ringsawKills = (save.stats.ringsawKills || 0) + killN; if(save.stats.ringsaws >= 8) grant('ringsaw8'); if(hitN >= 4) grant('ringsawBig');
    sfx(hitN ? 'hit' : 'ui'); shake = Math.max(shake, hitN ? .2 : .05); fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.4, max:.4, c:'#D14B2E'});
    toast(`🪚 원형 톱 레일 · 위이잉! ${hitN ? `2~4칸 고리의 적 ${hitN}마리에게 ${dmg} 피해${killN ? ` · ${killN}마리 쓰러뜨림` : ''}` : '고리 위에 적이 없었어요'}`, true); log(hitN ? `원형 톱 레일로 적 ${hitN}마리 베었어요` : '원형 톱 레일이 헛돌았어요'); persist(); updateHud(); return; }
  if(it.ev === 'hoist'){ // 체인 호이스트: 6칸 안 가장 튼튼한 적 하나를 번쩍 들어 쿵!
    items.splice(items.indexOf(it), 1); const dmg = Math.round(10 + run.floor * 2.5); let tg = null;
    for(const f of foes){ if(f.dead || Math.max(Math.abs(f.x - run.x), Math.abs(f.y - run.y)) > HOIST_R) continue; if(!tg || f.hp > tg.hp) tg = f; }
    save.stats.hoists = (save.stats.hoists || 0) + 1; if(save.stats.hoists >= 8) grant('hoist8');
    if(tg){ const hp0 = tg.hp; tg.sleep = false; tg.flash = .25; tg.hp -= dmg; texts.push({x:tg.x + .5, y:tg.y - .5, v:'번쩍… 쿵! ' + dmg, t:1, c:'#C7772B', big:true}); for(let i = 0; i < 8; i++) fx.push({x:tg.x + .5, y:tg.y + .4, vx:(Math.random() - .5) * 4, vy:-1 - Math.random() * 3, t:.4, c:i % 2 ? '#8C6A3F' : '#C9D3DD', r:3});
      save.stats.hoistDmg = (save.stats.hoistDmg || 0) + Math.min(dmg, Math.max(0, hp0)); if(tg.boss) grant('hoistBoss');
      if(tg.hp <= 0){ save.stats.hoistKills = (save.stats.hoistKills || 0) + 1; killFoe(tg); } else if(!tg.boss) tg.held = Math.max(tg.held || 0, 1); }
    sfx(tg ? 'hit' : 'ui'); shake = Math.max(shake, tg ? .28 : .05); fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.35, max:.35, c:'#C7772B'});
    toast(tg ? `⛓️ 체인 호이스트 · ${tg.boss ? '보스' : '가장 튼튼한 적'}을 번쩍 들어 쿵! ${dmg} 피해${tg.dead || tg.hp <= 0 ? ' · 쓰러뜨림' : (tg.boss ? '' : ' · 한 턴 묶임')}` : '⛓️ 체인 호이스트 · 6칸 안에 들어 올릴 적이 없었어요', true); log(tg ? `체인 호이스트로 적에게 ${dmg} 피해` : '체인 호이스트가 헛돌았어요'); persist(); updateHud(); return; }
  if(it.ev === 'press'){ // 유압 프레스: 쿵! 둘레 2칸 적을 모두 눌러 피해(8+층×2), 방어가 남은 적은 납작해져 방어 -1
    items.splice(items.indexOf(it), 1); const dmg = Math.round(8 + run.floor * 2); let hitN = 0, killN = 0, crushN = 0;
    for(const f of foes.slice()){ if(f.dead || Math.max(Math.abs(f.x - run.x), Math.abs(f.y - run.y)) > PRESS_R) continue;
      hitN++; f.sleep = false; f.flash = .2; if(f.def > 0){ f.def = Math.max(0, f.def - PRESS_DEF); crushN++; } f.hp -= dmg; texts.push({x:f.x + .5, y:f.y - .2, v:'쿵 ' + dmg, t:.8, c:'#5B6B7F'}); fx.push({x:f.x + .5, y:f.y + .1, vx:0, vy:6, t:.2, c:'#8C9AAD', r:4}); if(f.hp <= 0){ killN++; killFoe(f); } }
    save.stats.presses = (save.stats.presses || 0) + 1; save.stats.pressHits = (save.stats.pressHits || 0) + hitN; save.stats.pressCrush = (save.stats.pressCrush || 0) + crushN; if(save.stats.presses >= 8) grant('press8'); if(hitN >= 3) grant('pressBig');
    sfx(hitN ? 'hit' : 'ui'); shake = Math.max(shake, hitN ? .25 : .06); fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.4, max:.4, c:'#5B6B7F'});
    toast(hitN ? `🗜️ 유압 프레스 · 쿵! 적 ${hitN}마리에게 ${dmg}씩 피해${crushN ? ` · ${crushN}마리 방어 -1` : ''}${killN ? ` · ${killN}마리 쓰러뜨림` : ''}` : '🗜️ 유압 프레스 · 둘레 2칸에 눌릴 적이 없었어요', true); log(`유압 프레스로 적 ${hitN}마리를 눌렀어요`); persist(); updateHud(); return; }
  if(it.ev === 'gen'){ // 휴대용 발전기: 부르릉! 가장 가까운 적에게 번개, 3칸 안 다음 적으로 튀며 최대 5마리
    items.splice(items.indexOf(it), 1); const dmg = Math.round(6 + run.floor * 1.5), cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)); const hitList = []; let cur = {x:run.x, y:run.y}, range = GEN_R, killN = 0;
    for(let n = 0; n < GEN_N; n++){ let best = null, bd = 99; for(const f of foes){ if(f.dead || hitList.includes(f)) continue; const d = cheb(f, cur); if(d <= range && d < bd){ bd = d; best = f; } } if(!best) break;
      hitList.push(best); fx.push({shot:true, x:cur.x + .5, y:cur.y + .5, tx:best.x + .5, ty:best.y + .5, t:.35, max:.35, c:'#FFD23F'}); best.hp -= dmg; best.flash = .2; best.sleep = false; texts.push({x:best.x + .5, y:best.y - .2, v:'⚡' + dmg, t:.8, c:'#E8A317'});
      if(best.hp <= 0){ killN++; killFoe(best); } cur = {x:best.x, y:best.y}; range = GEN_HOP; }
    const hitN = hitList.length; save.stats.gens = (save.stats.gens || 0) + 1; save.stats.genHits = (save.stats.genHits || 0) + hitN; save.stats.genKills = (save.stats.genKills || 0) + killN; if(save.stats.gens >= 8) grant('gen8'); if(hitN >= GEN_N) grant('genChain');
    sfx(hitN ? 'crit' : 'ui'); shake = Math.max(shake, hitN ? .2 : .05); fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.4, max:.4, c:'#FFD23F'});
    toast(hitN ? `⚡ 휴대용 발전기 · 번개가 적 ${hitN}마리를 이어 맞혀 ${dmg}씩 피해${killN ? ` · ${killN}마리 쓰러뜨림` : ''}` : '⚡ 휴대용 발전기 · 6칸 안에 번개 맞을 적이 없었어요', true); log(`발전기 번개가 적 ${hitN}마리를 맞혔어요`); persist(); updateHud(); return; }
  if(it.ev === 'emag'){ // 대형 전자석: 둘레 5칸 적을 내 쪽으로 3칸까지 철커덕 끌어당기고 한 턴 어질하게 해요 (에어 컴프레서의 반대)
    items.splice(items.indexOf(it), 1); let pulled = 0;
    const near = foes.filter(f => !f.dead && !f.boss && Math.max(Math.abs(f.x - run.x), Math.abs(f.y - run.y)) <= EMAG_R).sort((a, b) => Math.max(Math.abs(a.x - run.x), Math.abs(a.y - run.y)) - Math.max(Math.abs(b.x - run.x), Math.abs(b.y - run.y)));
    for(const f of near){ let moved = 0;
      for(let i = 0; i < EMAG_PULL; i++){ const dx = Math.sign(run.x - f.x), dy = Math.sign(run.y - f.y); if(Math.max(Math.abs(run.x - f.x), Math.abs(run.y - f.y)) <= 1) break; const nx = f.x + dx, ny = f.y + dy; if(walk(nx, ny) && !foeAt(nx, ny) && !(nx === run.x && ny === run.y)){ f.x = nx; f.y = ny; moved++; } else break; }
      f.sleep = false; if(moved){ pulled++; f.held = Math.max(f.held || 0, 1); f.flash = .2; texts.push({x:f.x + .5, y:f.y - .2, v:'철커덕!', t:.8, c:'#7A8CA8'}); } }
    save.stats.emags = (save.stats.emags || 0) + 1; save.stats.emagPull = (save.stats.emagPull || 0) + pulled; if(save.stats.emags >= 8) grant('emag8'); if(pulled >= 5) grant('emagBig');
    sfx(pulled ? 'hit' : 'ui'); shake = Math.max(shake, pulled ? .18 : .05); fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.45, max:.45, c:'#7A8CA8'}); for(let i = 0; i < 14; i++){ const a = i / 14 * TAU; fx.push({x:run.x + .5 + Math.cos(a) * 3, y:run.y + .5 + Math.sin(a) * 3, vx:-Math.cos(a) * 5, vy:-Math.sin(a) * 5, t:.5, c:'#C9D3E3', r:2.5}); }
    computeVis(); toast(pulled ? `🧲 대형 전자석 · 철커덕! 적 ${pulled}마리를 끌어당겨 한 턴 어질하게 했어요` : '🧲 대형 전자석 · 둘레 5칸에 끌려올 적이 없었어요', true); log(pulled ? `전자석으로 적 ${pulled}마리를 끌어당겼어요` : '전자석이 헛돌았어요'); return; }
  if(it.ev === 'air'){ // 에어 컴프레서: 둘레 3칸 적을 바깥으로 2칸 날려요. 벽·다른 적에 막히면 쾅! 피해 + 한 턴 어질
    items.splice(items.indexOf(it), 1); const dmg = Math.round(4 + run.floor * 1.5); let pushed = 0, slam = 0;
    const near = foes.filter(f => !f.dead && !f.boss && Math.max(Math.abs(f.x - run.x), Math.abs(f.y - run.y)) <= AIR_R).sort((a, b) => Math.max(Math.abs(b.x - run.x), Math.abs(b.y - run.y)) - Math.max(Math.abs(a.x - run.x), Math.abs(a.y - run.y)));
    for(const f of near){ const dx = Math.sign(f.x - run.x), dy = Math.sign(f.y - run.y); let moved = 0, hitWall = false;
      for(let i = 0; i < AIR_PUSH; i++){ const nx = f.x + dx, ny = f.y + dy; if(walk(nx, ny) && !foeAt(nx, ny) && !(nx === run.x && ny === run.y)){ f.x = nx; f.y = ny; moved++; } else { hitWall = true; break; } }
      f.sleep = false; if(moved) pushed++;
      if(hitWall){ slam++; f.hp -= dmg; f.flash = .2; f.held = Math.max(f.held || 0, 1); texts.push({x:f.x + .5, y:f.y - .2, v:'쾅 ' + dmg, t:.8, c:'#4FA3D9'}); if(f.hp <= 0) killFoe(f); } }
    save.stats.airs = (save.stats.airs || 0) + 1; save.stats.airPush = (save.stats.airPush || 0) + pushed; save.stats.airSlam = (save.stats.airSlam || 0) + slam; if(save.stats.airs >= 8) grant('air8'); if(slam >= 3) grant('airBig');
    sfx('hit'); shake = Math.max(shake, .2); fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.45, max:.45, c:'#8FD0F5'}); for(let i = 0; i < 14; i++){ const a = i / 14 * TAU; fx.push({x:run.x + .5, y:run.y + .5, vx:Math.cos(a) * 4, vy:Math.sin(a) * 4, t:.5, c:'#CFEAFB', r:2.5}); }
    toast(`💨 에어 컴프레서 · 슈우욱! ${near.length ? `적 ${near.length}마리를 날렸어요${slam ? ` · ${slam}마리가 벽에 쾅 (${dmg} 피해)` : ''}` : '둘레에 적이 없어 먼지만 날렸어요'}`, true); log(`에어 컴프레서로 적 ${near.length}마리를 날렸어요`); computeVis(); persist(); updateHud(); return; }
  if(it.ev === 'scale'){ // 재료 저울: 가장 많은 재료와 가장 적은 재료의 차이 절반을 옮기고, 옮긴 만큼의 반을 덤으로 얹어요
    items.splice(items.indexOf(it), 1); const ks = Object.keys(MATS); let hi = ks[0], lo = ks[0]; for(const m of ks){ if(run.mats[m] > run.mats[hi]) hi = m; if(run.mats[m] < run.mats[lo]) lo = m; }
    const k = Math.floor((run.mats[hi] - run.mats[lo]) / 2); save.stats.scales = (save.stats.scales || 0) + 1; if(save.stats.scales >= 8) grant('scale8');
    sfx('gold'); fx.push({ring:true, x:x + .5, y:y + .5, t:.4, max:.4, c:'#D4A63A'});
    if(k < 1){ run.gold += SCALE_G; save.stats.gold += SCALE_G; toast(`⚖️ 재료 저울 · 이미 고르게 모았네요! 대신 동전 ${SCALE_G}개`, true); log('재료 저울이 딱 맞았어요'); persist(); updateHud(); return; }
    const add = k + Math.ceil(k * SCALE_BONUS); run.mats[hi] -= k; run.mats[lo] += add; save.stats.scaleMats = (save.stats.scaleMats || 0) + add; if(k >= 6) grant('scaleBig');
    for(let i = 0; i < 10; i++){ const a = Math.random() * TAU; fx.push({x:x + .5, y:y + .5, vx:Math.cos(a) * 2, vy:Math.sin(a) * 2 - 1, t:.6, c:i % 2 ? MATS[lo].c : MATS[hi].c, r:3}); }
    toast(`⚖️ 재료 저울 · ${MATS[hi].name} ${k}개를 덜어 ${MATS[lo].name} ${add}개로 바꿨어요`, true); log(`재료 저울로 ${MATS[lo].name} ${add}개를 얻었어요`); persist(); updateHud(); return; }
  if(it.ev === 'flood'){ // 투광 작업등: 층 전체 지도를 밝혀요. 대신 잠든 적이 모두 깨어나고, 깨운 적마다 동전 +FLOOD_G
    items.splice(items.indexOf(it), 1); seen.fill(1); let n = 0;
    for(const f of foes){ if(f.dead || !f.sleep) continue; f.sleep = false; n++; texts.push({x:f.x + .5, y:f.y - .5, v:'!', t:.9, c:'#FFB800'}); }
    const g = n * FLOOD_G; if(g){ run.gold += g; save.stats.gold += g; }
    for(let i = 0; i < 3; i++) fx.push({ring:true, x:x + .5, y:y + .5, t:.35 + i * .2, max:.35 + i * .2, c:'#FFD23F'}); sfx('ui'); shake = Math.max(shake, .12);
    save.stats.floods = (save.stats.floods || 0) + 1; save.stats.floodWake = (save.stats.floodWake || 0) + n; if(save.stats.floods >= 8) grant('flood8'); if(n >= 5) grant('floodBig');
    toast(`💡 투광 작업등 · 층 전체가 환해졌어요!${n ? ` 잠든 적 ${n}마리가 깼어요 · 동전 +${g}` : ' 잠든 적은 없었어요'}`, true); log(`작업등을 켰어요${n ? ` · 적 ${n}마리가 깨어남` : ''}`); computeVis(); persist(); updateHud(); return; }
  if(it.ev === 'vac'){ // 업소용 청소기: 층에 흩어진 동전 더미를 모두 빨아들여요. 더미마다 먼지 보너스 +VAC_B
    items.splice(items.indexOf(it), 1); const piles = items.filter(o => o.k === 'gold'); let g = 0;
    for(const o of piles){ if(charmIs('magnet') && !o.mag){ o.v = Math.round(o.v * 1.5); o.mag = 1; } g += o.v + VAC_B; items.splice(items.indexOf(o), 1); fx.push({x:o.x + .5, y:o.y + .5, vx:(x - o.x) * 1.2, vy:(y - o.y) * 1.2, t:.6, c:'#FFD23F', r:3}); }
    run.gold += g; save.stats.gold += g; for(let i = 0; i < 2; i++) fx.push({ring:true, x:x + .5, y:y + .5, t:.35 + i * .2, max:.35 + i * .2, c:'#9AA3B5'}); sfx(piles.length ? 'gold' : 'whirl'); shake = Math.max(shake, .15);
    save.stats.vacuums = (save.stats.vacuums || 0) + 1; save.stats.vacPiles = (save.stats.vacPiles || 0) + piles.length; if(save.stats.vacPiles >= 30) grant('vac30'); if(piles.length >= 4) grant('vac4');
    toast(`🌀 업소용 청소기 · 위이잉! ${piles.length ? `동전 더미 ${piles.length}개를 빨아들였어요 · 동전 +${g}` : '이 층엔 빨아들일 동전이 없었어요'}`, true); log(`청소기를 돌렸어요${piles.length ? ` · 동전 +${g}` : ''}`); persist(); updateHud(); return; }
  if(it.ev === 'sprink'){ // 스프링클러: 칙칙! 둘레 SPR_R칸 적이 SPR_T턴 동안 흠뻑 젖어 받는 피해가 1.4배
    items.splice(items.indexOf(it), 1); let n = 0;
    for(const f of foes){ if(f.dead || Math.max(Math.abs(f.x - x), Math.abs(f.y - y)) > SPR_R) continue; f.wet = SPR_T; n++; fx.push({x:f.x + .5, y:f.y + .2, vx:0, vy:-1.2, t:.5, c:'#3AA0FF', r:3}); }
    for(let i = 0; i < 18; i++){ const a = Math.random() * TAU, v = 1.5 + Math.random() * 2.5; fx.push({x:x + .5, y:y + .5, vx:Math.cos(a) * v, vy:Math.sin(a) * v, t:.6, c:i % 2 ? '#3AA0FF' : '#BFE3FF', r:3}); }
    for(let i = 0; i < 2; i++) fx.push({ring:true, x:x + .5, y:y + .5, t:.3 + i * .2, max:.3 + i * .2, c:'#3AA0FF'}); sfx('whirl');
    save.stats.sprinks = (save.stats.sprinks || 0) + 1; if(n >= 6) grant('sprinkBig');
    toast(`💦 스프링클러 · 칙칙! ${n ? `적 ${n}마리가 흠뻑 젖었어요 · ${SPR_T}턴 동안 피해 ×${SPR_K}` : '젖은 적이 없어요'}`, true); log(`스프링클러를 틀었어요${n ? ` · 적 ${n}마리 젖음` : ''}`); persist(); updateHud(); return; }
  if(it.ev === 'fan'){ // 대형 선풍기: 둘레 FAN_R칸 적을 바깥으로 최대 3칸 날려요. 벽이나 다른 적에 부딪히면 쿵 피해
    items.splice(items.indexOf(it), 1); const dmg = Math.round(atk() * 1.2 + run.floor * 2); let n = 0, slam = 0;
    const list = foes.filter(f => !f.dead && !f.boss && Math.max(Math.abs(f.x - x), Math.abs(f.y - y)) <= FAN_R).sort((a, b) => (Math.abs(b.x - x) + Math.abs(b.y - y)) - (Math.abs(a.x - x) + Math.abs(a.y - y)));
    for(const f of list){ const dx = Math.sign(f.x - x) || (Math.random() < .5 ? -1 : 1), dy = Math.sign(f.y - y); let st = 0;
      while(st < FAN_PUSH){ const nx = f.x + dx, ny = f.y + dy; if(!walk(nx, ny) || foeAt(nx, ny) || (nx === run.x && ny === run.y)) break; f.x = nx; f.y = ny; st++; }
      n++; f.sleep = false; fx.push({x:f.x + .5, y:f.y + .5, vx:dx * 2, vy:dy * 2, t:.4, c:'#9FD8FF', r:4});
      if(st < FAN_PUSH){ const d = dmg; f.hp -= d; f.flash = .2; slam++; texts.push({x:f.x + .5, y:f.y - .2, v:'쿵 ' + d, t:.8, c:'#3A8FC8'}); if(f.hp <= 0) killFoe(f); } }
    for(let i = 0; i < 3; i++) fx.push({ring:true, x:x + .5, y:y + .5, t:.25 + i * .15, max:.25 + i * .15, c:'#9FD8FF'}); sfx('whirl'); shake = Math.max(shake, .2 + slam * .05);
    if(slam){ save.stats.fanSlams = (save.stats.fanSlams || 0) + slam; if(save.stats.fanSlams >= 15) grant('fanSlam15'); } if(n >= 4) grant('fanBig');
    toast(`🌀 대형 선풍기 · 휘잉! ${n ? `적 ${n}마리를 날렸어요${slam ? ` · ${slam}마리 쿵` : ''}` : '날릴 적이 없었어요'}`, true); log(`선풍기를 켰어요${n ? ` · 적 ${n}마리 날림` : ''}`); save.stats.fans = (save.stats.fans || 0) + 1; computeVis(); persist(); updateHud(); return; }
  if(it.ev === 'domino'){ // 도미노 줄: 밟고 지나간 방향으로 8칸 와르르 쓰러지며 그 줄의 적을 모두 때려요
    const mv = run.lastMv || [run.face || 1, 0]; items.splice(items.indexOf(it), 1); const dmg = Math.round(atk() * 1.6 + run.floor * 2); let n = 0, k = 1;
    for(; k <= DOMINO_LEN; k++){ const cx = x + mv[0] * k, cy = y + mv[1] * k; if(!walk(cx, cy)) break;
      fx.push({ring:true, x:cx + .5, y:cy + .5, t:.15 + k * .07, max:.15 + k * .07, c:'#E0352B'}); fx.push({x:cx + .5, y:cy + .6, vx:mv[0] * 1.5, vy:-1, t:.3 + k * .05, c:'#2A2C33', r:4});
      const f = foeAt(cx, cy); if(f && !f.dead){ const d = f.boss ? Math.round(dmg * .5) : dmg; f.hp -= d; f.flash = .2; f.sleep = false; texts.push({x:f.x + .5, y:f.y - .2, v:d, t:.8, c:'#E0352B'}); n++; if(f.hp <= 0) killFoe(f); } }
    sfx('whirl'); shake = Math.max(shake, .25 + n * .05);
    if(n){ save.stats.dominoHits = (save.stats.dominoHits || 0) + n; if(save.stats.dominoHits >= 20) grant('domino20'); if(n >= 3) grant('domino3'); }
    toast(`도미노가 ${k - 1}칸 와르르! ${n ? `적 ${n}마리를 맞혔어요` : '아무도 없었어요'}`, true); log(`도미노를 밀었어요${n ? ` · 적 ${n}마리 명중` : ''}`); save.stats.dominos = (save.stats.dominos || 0) + 1; persist(); updateHud(); return; }
  if(it.ev === 'clock'){ // 낡은 괘종시계: 태엽을 감으면 이 층의 적이 4턴 동안 멈춰요(보스는 빼고)
    items.splice(items.indexOf(it), 1); run.freezeT = CLOCK_T; sfx('gold'); shake = Math.max(shake, .25);
    for(let i = 0; i < 4; i++) fx.push({ring:true, x:x + .5, y:y + .5, t:.3 + i * .2, max:.3 + i * .2, c:'#5AA9FF'});
    const n = foes.filter(f => !f.dead && !f.boss).length;
    toast(`🕰️ 낡은 괘종시계 · 째깍! ${n ? `적 ${n}마리가 ${CLOCK_T}턴 동안 멈췄어요` : '멈출 적이 없지만 시간이 느려졌어요'}`, true); log('괘종시계 태엽을 감았어요 · 시간이 멈춰요');
    save.stats.clocks = (save.stats.clocks || 0) + 1; persist(); updateHud(); return; }
  if(it.ev === 'forge'){ // 불 지핀 화로: 최대 체력 25%를 땀으로 바쳐 지금 든 연장을 +2 단련해요(체력이 모자라면 못 써요)
    const cost = Math.max(2, Math.ceil(maxHp() * FORGE_COST));
    if(run.hp <= cost){ if(!it.warned){ it.warned = 1; toast(`🔥 불 지핀 화로 · 체력이 ${cost + 1} 넘어야 연장을 달굴 수 있어요`, true); } return; }
    items.splice(items.indexOf(it), 1); run.hp -= cost; run.weapon.plus = (run.weapon.plus || 0) + FORGE_PLUS; sfx('crit'); shake = Math.max(shake, .3);
    texts.push({x:x + .5, y:y - .2, v:'-' + cost, t:.8, c:'#E0352B'}); texts.push({x:x + .5, y:y - .7, v:'공격 +' + FORGE_PLUS, t:1, c:'#FF9500', big:true});
    for(let i = 0; i < 16; i++){ const a = -Math.PI * (.1 + Math.random() * .8); fx.push({x:x + .5, y:y + .4, vx:Math.cos(a) * 4, vy:Math.sin(a) * 4, t:.6, c:['#FF9500', '#FFD23F', '#E0352B'][i % 3], r:2.4}); }
    toast(`🔥 불 지핀 화로 · 땅! 땅! ${J(run.weapon.name, '이', '가')} 단련되어 공격 +${FORGE_PLUS} (체력 -${cost})`, true); log(`화로에서 ${J(run.weapon.name, '을', '를')} 달궈 두드렸어요`);
    save.stats.forges = (save.stats.forges || 0) + 1; if(save.stats.forges >= 5) grant('forge5'); if(run.hp <= Math.ceil(maxHp() * .2)) grant('forgeRisk'); persist(); updateHud(); return; }
  if(it.ev === 'whet'){ // 숫돌: 연장을 갈면 다음 공격 12번이 40% 더 아파요(층을 내려가도 이어져요)
    items.splice(items.indexOf(it), 1); run.sharpN = (run.sharpN || 0) + WHET_N; sfx('gold'); shake = Math.max(shake, .15);
    for(let i = 0; i < 10; i++){ const a = -Math.PI * (.2 + Math.random() * .6); fx.push({x:x + .5, y:y + .4, vx:Math.cos(a) * 3, vy:Math.sin(a) * 3, t:.5, c:i % 2 ? '#FFD23F' : '#FFFFFF', r:2}); }
    toast(`🪨 숫돌 · 쓱싹쓱싹! 다음 공격 ${run.sharpN}번이 ${Math.round((WHET_K - 1) * 100)}% 더 아파요`, true); log('숫돌에 연장을 갈았어요 · 날이 섰어요');
    save.stats.whets = (save.stats.whets || 0) + 1; persist(); updateHud(); return; }
  if(it.ev === 'lock'){ // 잠긴 공구 상자: 손대면 자물쇠가 깨어나요. 이 층 적을 5마리 더 쓰러뜨리면 철컥 열려요
    if(!it.armed){ const live = foes.filter(f => !f.dead && !f.boss && !f.mom).length; it.armed = 1; it.n = 0; it.need = Math.min(LOCK_N, live); it.t0 = run.floorTurns || 0; run.lockBox = it; sfx('ui');
      for(let i = 0; i < 2; i++) fx.push({ring:true, x:x + .5, y:y + .5, t:.35 + i * .2, max:.35 + i * .2, c:'#E8B931'});
      if(it.need <= 0) it.open = 1; else { toast(`🔒 잠긴 공구 상자 · 이 층 적 ${it.need}마리를 쓰러뜨리면 열려요`, true); log('자물쇠가 째깍 소리를 내요'); if(!save.stats.lockSeen){ save.stats.lockSeen = 1; persist(); } return; } }
    if(!it.open){ if(!it.told2){ it.told2 = 1; toast(`🔒 아직 잠겨 있어요 · ${it.n}/${it.need}`); } return; }
    items.splice(items.indexOf(it), 1); if(run.lockBox === it) run.lockBox = null; const g = 20 + run.floor * 5, sp = freeAround(x, y)[0] || [x, y];
    items.push(bestLoot(sp[0], sp[1])); run.gold += g; sfx('gold'); shake = Math.max(shake, .2);
    for(let i = 0; i < 14; i++){ const a = Math.random() * TAU; fx.push({x:x + .5, y:y + .4, vx:Math.cos(a) * 3, vy:Math.sin(a) * 3 - 1, t:.6, c:i % 2 ? '#FFD23F' : '#FFFFFF', r:2.4}); }
    texts.push({x:x + .5, y:y - .6, v:'+' + g, t:1, c:'#E8B931', big:true});
    toast(`🔓 공구 상자를 열었어요 · 반짝이는 장비와 동전 ${g}개`, true); log('잠긴 공구 상자에서 장비를 꺼냈어요');
    save.stats.lockOpen = (save.stats.lockOpen || 0) + 1; if(save.stats.lockOpen >= 5) grant('lock5'); if((it.openAt || 0) - it.t0 <= LOCK_FAST){ save.stats.lockFast = (save.stats.lockFast || 0) + 1; grant('lockFast'); }
    persist(); updateHud(); return; }
  if(it.ev === 'statue'){ // 수호 석상: 손을 얹으면 20턴 동안 받는 피해가 절반
    items.splice(items.indexOf(it), 1); run.guardT = GUARD_T; sfx('gold');
    for(let i = 0; i < 3; i++) fx.push({ring:true, x:x + .5, y:y + .5, t:.35 + i * .18, max:.35 + i * .18, c:'#E8B931'});
    toast(`🗿 수호 석상 · ${GUARD_T}턴 동안 받는 피해가 절반이 돼요`, true); log('수호 석상에 손을 얹었어요 · 돌의 가호');
    save.stats.statues = (save.stats.statues || 0) + 1; persist(); updateHud(); return; }
  if(it.ev === 'bounty'){ // 현상금 게시판: 이 층의 적 하나에 수배 딱지. 40턴 안에 잡으면 두둑한 현상금
    const cand = foes.filter(f => !f.dead && !f.boss && !f.mom); if(!cand.length){ if(!it.told){ it.told = true; toast('📜 현상금 게시판 · 오늘은 수배할 녀석이 없대요'); } return; }
    items.splice(items.indexOf(it), 1); const tgt = cand.sort((a, b) => (Math.abs(b.x - x) + Math.abs(b.y - y)) - (Math.abs(a.x - x) + Math.abs(a.y - y)))[Math.floor(Math.random() * Math.min(3, cand.length))];
    tgt.bounty = true; tgt.max = Math.round((tgt.max || tgt.hp) * 1.4); tgt.hp = tgt.max; tgt.sleep = false; run.bounty = {t:run.floorTurns || 0, f:tgt};
    for(let yy = tgt.y - 1; yy <= tgt.y + 1; yy++) for(let xx = tgt.x - 1; xx <= tgt.x + 1; xx++) if(inMap(xx, yy)) seen[yy * mw + xx] = 1;
    const dirs = (tgt.y < y ? '위' : tgt.y > y ? '아래' : '') + (tgt.x < x ? '왼' : tgt.x > x ? '오른' : '');
    sfx('gold'); toast(`📜 현상수배! ${tgt.name || FOES[tgt.kind].name} · ${dirs ? dirs + '쪽에 있어요, ' : ''}${BOUNTY_T}턴 안에 잡으면 현상금`, true); log('현상금 게시판에서 수배서를 뜯었어요');
    persist(); return; }
  if(it.ev === 'anvil'){ // 떠돌이 모루: 가장 많은 재료 5개로 무기와 옷을 함께 +1
    const m = Object.keys(run.mats).sort((a, b) => run.mats[b] - run.mats[a])[0], need = 5;
    if(!m || run.mats[m] < need){ if(!it.told){ it.told = true; toast(`떠돌이 모루 · 같은 재료 ${need}개가 있으면 무기와 옷을 함께 두드려 줘요`); } return; }
    items.splice(items.indexOf(it), 1); run.mats[m] -= need; run.weapon.plus = (run.weapon.plus || 0) + 1; run.armor.plus = (run.armor.plus || 0) + 1;
    sfx('hit'); shake = Math.max(shake, .3); for(let i = 0; i < 14; i++){ const a = -Math.PI * Math.random(); fx.push({x:x + .5, y:y + .3, vx:Math.cos(a) * 3, vy:Math.sin(a) * 3, t:.6, c:i % 2 ? '#FFB800' : '#FF6A3D', r:3}); }
    fx.push({ring:true, x:x + .5, y:y + .5, t:.4, max:.4, c:'#FFB800'});
    toast(`🔨 땅! 땅! ${MATS[m].name} ${need}개로 무기 +1, 옷 +1`, true); log('떠돌이 모루에서 장비를 두드렸어요');
    save.stats.anvils = (save.stats.anvils || 0) + 1; if(save.stats.anvils >= 5) grant('anvil5'); persist(); updateHud(); return; }
  items.splice(items.indexOf(it), 1);
  if(it.ev === 'machine'){ heal(Math.ceil(maxHp() * .6)); toast('커피 머신이 따뜻한 커피를 내렸어요 · 체력 60% 회복'); log('커피 머신에서 커피를 마셨어요'); for(let i = 0; i < 6; i++) fx.push({puff:true, x:x + .5, y:y + .2, vx:(Math.random() - .5) * .4, vy:-.8 - Math.random() * .5, t:.9, max:.9, r:.18}); return; }
  if(it.ev === 'toolbox'){
    if(Math.random() < .62){ const l = bestLoot(x, y); items.push(l); sfx('gold'); toast('공구함에서 좋은 연장이 나왔어요'); for(let i = 0; i < 12; i++){ const a = Math.random() * TAU; fx.push({x:x + .5, y:y + .5, vx:Math.cos(a) * 2.5, vy:Math.sin(a) * 2.5, t:.6, c:'#FFD23F', r:3}); } pickUp(l); }
    else { const sp = freeAround(x, y)[0] || [x, y]; const pool = area().foes; const f = spawnFoe(pool[pool.length - 1], sp[0], sp[1], scale * 1.5); f.name = '공구함 미믹'; f.mimic = true; f.col = '#E0352B'; shake = Math.max(shake, .4); sfx('boss'); toast('앗, 공구함이 물었어요! 공구함 미믹이에요', true); log('공구함이 미믹이었어요'); attackMimicBite(); }
    return; }
  if(it.ev === 'bell'){
    const spots = freeAround(x, y).slice(0, 3 + Math.floor(run.floor / 6)), pool = area().foes; run.bell = {x, y, left:spots.length};
    for(const [fx0, fy0] of spots){ const f = spawnFoe(pick(pool), fx0, fy0, scale * 1.1); f.bell = true; }
    sfx('boss'); shake = Math.max(shake, .3); toast(`도전의 종이 울렸어요 · ${spots.length}마리를 모두 이기면 금빛 상자`, true); log('도전의 종을 울렸어요');
    for(let i = 0; i < 3; i++) fx.push({ring:true, x:x + .5, y:y + .5, t:.4 + i * .18, max:.4 + i * .18, c:'#FFD23F'});
    if(!spots.length){ run.bell = null; }
    return; }
}
// 떠돌이 고양이 상점: 모은 동전으로 물건을 사요. 동전은 점수에도 들어가니 고민해서 써요
const SHOP_BASE = {band:18, coffee:46, bomb:30, glue:22, tape:14, whet:55, patch:55, gear:95, charm:70};
function shopOffers(){
  const kinds = ['band', 'coffee', 'bomb', 'glue', 'tape', 'whet', 'patch', 'gear', 'charm'].sort(() => Math.random() - .5);
  const pickK = ['band'].concat(kinds.filter(k => k !== 'band')).slice(0, 4); pickK.sort(() => Math.random() - .5);
  const mul = 1 + run.floor * .06;
  return pickK.map(k => {
    let item;
    if(k === 'gear'){ item = bestLoot(0, 0); if(itemPower(item) <= (item.k === 'weapon' ? atkOf(run.weapon) : defOf(run.armor))){ item.it = {...item.it, plus:(item.it.plus || 0) + Math.max(1, (item.k === 'weapon' ? atkOf(run.weapon) : defOf(run.armor)) - itemPower(item) + 1)}; } }
    else if(k === 'charm'){ const id = pick(Object.keys(CHARMS).filter(c => c !== run.charm)); item = {k:'charm', it:{charm:id, name:CHARMS[id].name}}; }
    else item = {k};
    return {item, price:Math.round(SHOP_BASE[k] * mul * (.9 + Math.random() * .2)), sold:false};
  });
}
function offerDesc(o){ const it = o.item; if(it.k === 'weapon') return `공격 ${atkOf(it.it)} (지금 ${atkOf(run.weapon)})` + (it.it.brand ? ` · ${BRANDS[it.it.brand].name} 상표` : ''); if(it.k === 'armor') return `방어 ${defOf(it.it)} (지금 ${defOf(run.armor)})` + (it.it.brand ? ` · ${BRANDS[it.it.brand].name} 상표` : ''); if(it.k === 'charm') return CHARMS[it.it.charm].desc; return USABLES[it.k].desc; }
let shopAt = null;
function openShop(ev){
  if(state !== 'play') return;
  if(!ev.offers){ ev.offers = shopOffers(); log('떠돌이 고양이 상인을 만났어요'); }
  shopAt = ev; state = 'shop'; sfx('gold'); renderShop(); showScreen('scrShop', true);
}
function renderShop(){
  const ev = shopAt; $('shopCoins').textContent = run.gold; const box = $('shopCards'); box.innerHTML = '';
  ev.offers.forEach(o => {
    const b = document.createElement('button'); b.className = 'card shop-card' + (o.sold ? ' sold' : ''); const poor = run.gold < o.price;
    b.disabled = o.sold || poor;
    b.innerHTML = `<div class="ic"><canvas width="92" height="92"></canvas></div><div class="sc-main"><b>${itemName(o.item)}</b><span>${offerDesc(o)}</span></div><div class="price${poor && !o.sold ? ' poor' : ''}">${o.sold ? '팔렸어요' : '<i class="coin-dot"></i>' + o.price}</div>`;
    const c = b.querySelector('canvas'), g = c.getContext('2d'), keep = ctx; ctx = g; g.setTransform(2, 0, 0, 2, 0, 0); try{ drawItem(o.item, 23, 25, 46); }catch(e){} ctx = keep;
    b.onclick = () => buyOffer(o);
    box.appendChild(b);
  });
  $('shopNote').textContent = ev.offers.every(o => o.sold) ? '다 팔렸어요. 고양이가 다음 층으로 떠날 채비를 해요' : '동전은 점수에도 들어가요. 꼭 필요한 것만 골라요';
}
function buyOffer(o){
  if(o.sold || run.gold < o.price) return;
  const it = o.item, usable = !it.it || it.k === 'charm';
  if(usable && run.bag.length >= 12){ toast('가방이 가득 찼어요'); return; }
  run.gold -= o.price; o.sold = true; sfx('pick'); vib(15);
  if(it.k === 'weapon' || it.k === 'armor'){ const tmp = {x:run.x, y:run.y, k:it.k, it:it.it}; items.push(tmp); pickUp(tmp); }
  else { run.bag.push(it.it ? {k:it.k, it:it.it} : {k:it.k}); log(`${J(itemName(it), '을', '를')} 샀어요`); }
  save.stats.shopBuys = (save.stats.shopBuys || 0) + 1; grant('shop1'); if(save.stats.shopBuys >= 10) grant('shop10');
  texts.push({x:run.x + .5, y:run.y, v:'-' + o.price, t:.8, c:'#E39A00'});
  persist(); updateHud(); renderShop();
}
function closeShop(){ $('scrShop').classList.remove('on'); if(state === 'shop') state = 'play'; if(shopAt && shopAt.offers.every(o => o.sold)){ const i = items.indexOf(shopAt); if(i >= 0) items.splice(i, 1); for(let k = 0; k < 8; k++){ const a = Math.random() * TAU; fx.push({x:shopAt.x + .5, y:shopAt.y + .5, vx:Math.cos(a) * 2, vy:Math.sin(a) * 2, t:.5, c:'#FFD23F', r:3}); } } shopAt = null; updateHud(); }
function attackMimicBite(){ const dmg = Math.max(1, Math.round(maxHp() * .12)); run.hp = Math.max(1, run.hp - dmg); texts.push({x:run.x + .5, y:run.y, v:'-' + dmg, t:.8, c:'#E0352B'}); sfx('hurt'); }
function gainXp(n){
  run.xp += n;
  while(run.xp >= xpNeed()){ run.xp -= xpNeed(); run.lv++; pendingLv++; }
}
let pendingLv = 0;
function pickUp(it){
  if(it.k === 'ev'){ roomEvent(it); return; }
  tut.loot = 1;
  if(it.k === 'gold' && charmIs('magnet') && !it.mag){ it.v = Math.round(it.v * 1.5); it.mag = 1; }
  if(it.k === 'gold'){ run.gold += it.v; save.stats.gold += it.v; items.splice(items.indexOf(it), 1); sfx('gold'); texts.push({x:it.x + .5, y:it.y, v:'+' + it.v, t:.7, c:'#E39A00'}); return; }
  if((it.k === 'weapon' && itemPower(it) <= atkOf(run.weapon)) || (it.k === 'armor' && itemPower(it) <= defOf(run.armor))){
    items.splice(items.indexOf(it), 1); const n = 1 + (it.it.plus || 0); run.mats.bolt += n; sfx('gold');
    texts.push({x:it.x + .5, y:it.y, v:'볼트 +' + n, t:.8, c:'#6E7380'}); log(`${J(itemName(it), '은', '는')} 지금 것보다 약해서 분해했어요 (볼트 ${n})`); updateHud(); return;
  }
  if(run.bag.length >= 12){ log('가방이 가득 찼어요'); return; }
  items.splice(items.indexOf(it), 1);
  run.bag.push(it.it ? {k:it.k, it:it.it} : {k:it.k});
  save.stats.items++;
  sfx('pick');
  const nm = itemName(run.bag[run.bag.length - 1]);
  if(it.k === 'weapon' && itemPower(it) > atkOf(run.weapon)){ run.bag.pop(); run.bag.push({k:'weapon', it:run.weapon}); run.weapon = it.it; log(`${J(nm, '을', '를')} 바로 들었어요`); checkSet(); toast(`${nm} · 공격 ${atkOf(it.it)}`); }
  else if(it.k === 'armor' && itemPower(it) > defOf(run.armor)){ run.bag.pop(); run.bag.push({k:'armor', it:run.armor}); run.armor = it.it; log(`${J(nm, '을', '를')} 바로 입었어요`); checkSet(); toast(`${nm} · 방어 ${defOf(it.it)}`); }
  else log(`${J(nm, '을', '를')} 주웠어요`);
  if(it.k === 'weapon' && it.it.name === '금빛 망치') grant('gold');
  updateHud();
}
const atkOf = w => w.atk + (w.plus || 0), defOf = a => a.def + (a.plus || 0);
const itemPower = it => it.k === 'weapon' ? atkOf(it.it) : it.k === 'armor' ? defOf(it.it) : 0;
const itemName = it => it.it ? (it.it.brand ? BRANDS[it.it.brand].name + '의 ' : '') + it.it.name + (it.it.plus ? ' +' + it.it.plus : '') : USABLES[it.k].name;

const HUSH_R = 5, HUSH_T = 3; // 백색소음기: 둘레 5칸(체비셰프) 비보스 적을 재우고 3턴 동안은 나를 봐도 안 깨요(맞으면 깨요)
const PACK_T = 10, PACK_H = 2, PACK_BIG = 15; // 찜질 팩: 10턴 동안 턴마다 체력 +2(다쳤을 때만), 한 팩으로 15 넘게 채우면 packBig
const KT_T = 6, KT_R = 2, KT_D0 = 10; // 주방 타이머: 놓은 칸에서 6턴 뒤 터져 둘레 2칸(체비셰프) 적에게 10+층×2 피해 — 바로 터지는 유압 프레스와 달리 시간차로 적을 꾀어 와요
function ktDmg(){ return KT_D0 + run.floor * 2; }
function ktTick(){ const k = run.ktm; if(!k) return; k.t--; if(k.t > 0) return; run.ktm = null; const d = ktDmg(); let n = 0; sfx('level'); shake = Math.max(shake, .2);
  for(let i = 0; i < 3; i++) fx.push({ring:true, x:k.x + .5, y:k.y + .5, t:.3 + i * .15, max:.3 + i * .15, c:'#12B886'});
  for(const f of foes){ if(f.dead || Math.max(Math.abs(f.x - k.x), Math.abs(f.y - k.y)) > KT_R) continue; f.hp -= d; f.flash = .2; n++; texts.push({x:f.x + (f.boss ? 1 : .5), y:f.y - .2, v:'띠리링 ' + d, t:.8, c:'#12B886'}); if(f.hp <= 0) killFoe(f); }
  save.stats.ktimerHits = (save.stats.ktimerHits || 0) + n; if(n >= 3) grant('ktimerBig'); texts.push({x:k.x + .5, y:k.y - .5, v:n ? `띠리링! 적 ${n}마리` : '띠리링… 아무도 없었어요', t:1, c:'#12B886'}); log(n ? `주방 타이머가 울려 적 ${n}마리가 휘말렸어요` : '주방 타이머가 울렸지만 둘레에 적이 없었어요'); }
const TIP_N = 6, TIP_G0 = 4; // 팁 통: 다음에 쓰러뜨리는 적 6마리마다 동전 4+층 — 동전을 바로 주는 이벤트(소원 우물·청소기)와 달리 싸워서 받는 팁
const ORD_T = 12, ORD_K = 3, ORD_G = 10, ORD_M = 2; // 작업 지시서: 받은 뒤 12턴 안에 적 3마리(보스 포함)를 쓰러뜨리면 동전 10+층×3, 그 구역 재료 2(깊은 층은 아무 재료) — 바구니·수건처럼 '다음 N마리'가 아니라 시간 안에 끝내는 첫 이벤트
function orderKill(f){ if(!(run.ordT > 0)) return; run.ordN = (run.ordN || 0) + 1; texts.push({x:run.x + .5, y:run.y - 1.6, v:`📋 ${run.ordN}/${ORD_K}`, t:.7, c:'#364FC7'}); if(run.ordN < ORD_K) return;
  const g = ORD_G + run.floor * 3; run.gold += g; save.stats.gold += g; const m = run.floor > TOTAL_FLOORS ? pick(Object.keys(MATS)) : area().mat; run.mats[m] = (run.mats[m] || 0) + ORD_M; run.ordT = 0;
  save.stats.orderDone = (save.stats.orderDone || 0) + 1; if(save.stats.orderDone >= 10) grant('orderDone10'); texts.push({x:run.x + .5, y:run.y - 1.95, v:`마감 완료! +${g} · ${MATS[m].name} +${ORD_M}`, t:1, c:'#364FC7'}); log(`작업 지시서를 끝냈어요 · 동전 ${g}, ${MATS[m].name} ${ORD_M}`); sfx('gold'); }
function orderTick(){ if(!(run.ordT > 0)) return; run.ordT--; if(run.ordT > 0) return; save.stats.orderLate = (save.stats.orderLate || 0) + 1; texts.push({x:run.x + .5, y:run.y - 1.6, v:'📋 마감을 놓쳤어요', t:.9, c:'#868E96'}); log('작업 지시서 마감을 놓쳤어요'); }
const BASKET_N = 5; // 재료 바구니: 다음에 쓰러뜨리는 적 5마리(보스 빼고)마다 재료 +1(깊은 층은 아무 재료) — 팁 통(동전)·수건(체력)·건전지(기술 대기)의 재료판, 공구 벨트 부적(30% 확률)과 달리 꼭
function basketFill(f){ if(!(run.basketN > 0) || f.boss) return; run.basketN--; const m = run.floor > TOTAL_FLOORS ? pick(Object.keys(MATS)) : area().mat; run.mats[m] = (run.mats[m] || 0) + 1; save.stats.basketKills = (save.stats.basketKills || 0) + 1; texts.push({x:run.x + .5, y:run.y - 1.45, v:`🪣 +1 ${MATS[m].name}`, t:.8, c:'#8B5E3C'}); if(!run.basketN){ grant('basketFull'); texts.push({x:run.x + .5, y:run.y - 1.8, v:'바구니가 꽉 찼어요', t:.8, c:'#8B5E3C'}); } }
const CELL_N = 5; // 충전 건전지: 다음에 쓰러뜨리는 적 5마리마다 회전 망치·돌진 대기가 1턴씩 줄어요 — 팁 통(동전)·수건(체력)의 기술판, 태엽 시계 부적과 겹쳐도 돼요
function cellCharge(f){ if(!(run.cellN > 0)) return; run.cellN--; run.cd = run.cd || {}; let cut = 0; for(const k of ['spin', 'dash']) if(run.cd[k] > 0){ run.cd[k]--; cut++; } save.stats.cellKills = (save.stats.cellKills || 0) + 1; save.stats.cellTurns = (save.stats.cellTurns || 0) + cut; texts.push({x:run.x + .5, y:run.y - 1.1, v:cut ? `🔋 대기 -${cut}` : '🔋 충전!', t:.8, c:'#E67700'}); if(!run.cellN){ grant('cellFull'); texts.push({x:run.x + .5, y:run.y - .75, v:'건전지가 다 닳았어요', t:.8, c:'#E67700'}); } }
const TOWEL_N = 5, TOWEL_H0 = 3; // 땀 닦는 수건: 다음에 쓰러뜨리는 적 5마리마다 체력 3+층 — 바로 채우는 찜질 팩과 달리 싸워서 채워요(팁 통의 체력판)
function towelWipe(f){ if(!(run.towelN > 0)) return; const h = TOWEL_H0 + run.floor, before = run.hp; run.towelN--; if(run.hp > 0) run.hp = Math.min(maxHp(), run.hp + h); const g = run.hp - before; save.stats.towelKills = (save.stats.towelKills || 0) + 1; save.stats.towelHeal = (save.stats.towelHeal || 0) + g; texts.push({x:run.x + .5, y:run.y - .95, v:g ? `🧺 +${g}` : '🧺 개운!', t:.8, c:'#0CA678'}); if(!run.towelN){ grant('towelFull'); texts.push({x:run.x + .5, y:run.y - .6, v:'수건이 흠뻑 젖었어요', t:.8, c:'#0CA678'}); } }
function tipjarPay(f){ if(!(run.tipN > 0)) return; const g = TIP_G0 + run.floor; run.tipN--; run.gold += g; save.stats.gold += g; save.stats.tipKills = (save.stats.tipKills || 0) + 1; save.stats.tipCoins = (save.stats.tipCoins || 0) + g; texts.push({x:f.x + .5, y:f.y - .95, v:`팁 +${g}`, t:.8, c:'#E67700'}); if(!run.tipN){ grant('tipjarFull'); texts.push({x:run.x + .5, y:run.y - .6, v:'팁 통이 비었어요', t:.8, c:'#E67700'}); } }
const LOUPE_N = 4; // 확대경: 다음 공격 4번(덤 공격 빼고)이 반드시 치명타 — 송곳(방어 무시)·숫돌(+40%)과 달리 치명타 배율(1.8, 주사위면 2.4)을 꺼내 써요
const AWL_N = 5, AWL_BIG = 4; // 송곳: 다음 공격 5번(덤 공격 빼고)이 적 방어를 무시, 방어 4 넘는 적을 뚫으면 awlBig — 두꺼운 방어 적(시소·잭·뚜껑)에게 좋음(쇠지렛대 부적은 % 보너스, 이건 방어 무시)
const PYLON_T = 8, PYLON_D0 = 4, PYLON_BIG = 3; // 안전 고깔: 8턴 동안 적 차례에 내 곁(체비셰프 1)으로 새로 들어온 적이 피해(4+층) + 한 턴 어질(held), 한 번에 3번 넘게 걸리면 pylonBig — 다가오는 적을 맞받는 함정
function pylonDmg(){ return PYLON_D0 + (run.floor || 1); }
function pylonTrip(f){ if(f.dead) return; const d = pylonDmg(); f.hp -= d; f.flash = .2; f.held = Math.max(f.held || 0, 1); run.pylonN = (run.pylonN || 0) + 1; save.stats.pylonTrips = (save.stats.pylonTrips || 0) + 1; if(run.pylonN >= PYLON_BIG) grant('pylonBig');
  texts.push({x:f.x + .5, y:f.y - .3, v:'🚧 꽈당 ' + d, t:.8, c:'#E8590C'}); fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.3, max:.3, c:'#FF922B'}); sfx('hit'); if(f.hp <= 0) killFoe(f); }
function packTick(){ if(!(run.packT > 0)) return; run.packT--; const mh = maxHp(); if(run.hp > 0 && run.hp < mh){ const before = run.hp; run.hp = Math.min(mh, run.hp + PACK_H); const g = run.hp - before; run.packSum = (run.packSum || 0) + g; save.stats.packHeal = (save.stats.packHeal || 0) + g; texts.push({x:run.x + .5, y:run.y - .3, v:'♨️ +' + g, t:.6, c:'#E8590C'}); if(run.packSum >= PACK_BIG) grant('packBig'); } if(!run.packT) log('찜질 팩이 식었어요'); }
function endTurn(){
  run.turns++; run.floorTurns++; packTick(); orderTick();
  if(run.gearT > 0){ run.gearT--; if(!run.gearT && run.gearN){ run.gearN = 0; texts.push({x:run.x + .5, y:run.y - .6, v:'톱니 멈춤', t:.7, c:'#8A8F99'}); } }
  if(run.fogT > 0){ run.fogT--; if(!run.fogT){ texts.push({x:run.x + .5, y:run.y - .6, v:'연기가 걷혔어요', t:.8, c:'#6E7690'}); computeVis(); } }
  if(run.guardT > 0){ run.guardT--; if(!run.guardT) log('돌의 가호가 사라졌어요'); }
  if(run.cd) for(const k in run.cd) if(run.cd[k] > 0) run.cd[k]--;
  if(charmIs('whistle')){ run.whN = (run.whN || 0) + 1; if(run.whN >= WH_N){ run.whN = 0; let n = 0; for(const f of foes){ if(f.dead || f.boss || f.sleep) continue; if(Math.max(Math.abs(f.x - run.x), Math.abs(f.y - run.y)) > WH_R) continue; f.held = Math.max(f.held || 0, 1); f.whAt = run.turns; n++; texts.push({x:f.x + .5, y:f.y - .4, v:'!?', t:.7, c:CHARMS.whistle.col}); }
    for(let i = 0; i < 2; i++) fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.3 + i * .15, max:.3 + i * .15, c:CHARMS.whistle.col}); sfx('ui'); texts.push({x:run.x + .5, y:run.y - .7, v:'삑!', t:.7, c:CHARMS.whistle.col});
    if(n){ save.stats.whistleStuns = (save.stats.whistleStuns || 0) + n; if(save.stats.whistleStuns >= 40) grant('whistle40'); if(n >= 3) grant('whistle3'); } } }
  if(run.turns % 5 === 0 && run.hp < maxHp()) run.hp++;
  // 적 차례
  const pyOn = run.pylonT > 0, near = f => Math.max(Math.abs(f.x - run.x), Math.abs(f.y - run.y)) <= 1;
  for(const f of foes){ if(f.dead) continue; if(run.freezeT > 0 && !f.boss) continue; const was = pyOn && near(f); foeTurn(f); if(state !== 'play') return; if(pyOn && !was && !f.dead && near(f)) pylonTrip(f); }
  ktTick(); if(state !== 'play') return;
  if(run.pylonT > 0){ run.pylonT--; if(!run.pylonT) texts.push({x:run.x + .5, y:run.y - .6, v:'고깔을 거뒀어요', t:.8, c:'#E8590C'}); }
  if(run.freezeT > 0){ run.freezeT--; if(!run.freezeT){ log('째깍… 시간이 다시 흘러요'); toast('🕰️ 시간이 다시 흘러요'); } }
  foes = foes.filter(f => !f.dead);
  for(const [k, v] of goo){ if(v <= 1) goo.delete(k); else goo.set(k, v - 1); }
  computeVis();
  // 계단 위
  const onStairs = map[run.y * mw + run.x] === 2;
  $('stairBtn').hidden = !onStairs;
  if(pendingLv > 0){ pendingLv--; openLevel(); }
  updateHud();
}
function fireBlast(f){
  if(f.dead) return; const cx = f.x, cy = f.y; f.hp = 0; f.blasted = true; killFoe(f);
  shake = Math.max(shake, .35); sfx('crit'); fx.push({ring:true, x:cx + .5, y:cy + .5, t:.45, max:.45, c:'#FF9500'}); fx.push({ring:true, x:cx + .5, y:cy + .5, t:.3, max:.3, c:'#FFD23F'});
  for(let i = 0; i < 18; i++){ const a = Math.random() * TAU, sp = 2 + Math.random() * 3; fx.push({x:cx + .5, y:cy + .5, vx:Math.cos(a) * sp, vy:Math.sin(a) * sp, t:.6, c:['#E0352B', '#FFD23F', '#FF9500', '#5AC8FA'][i % 4], r:3}); }
  if(Math.abs(run.x - cx) <= 1 && Math.abs(run.y - cy) <= 1) hurt(Math.max(2, Math.round(f.atk * 1.6) - def()), f.name);
  let n = 0; const d2 = 18 + run.floor * 3;
  for(const o of foes){ if(o.dead || o === f || Math.abs(o.x - cx) > 1 || Math.abs(o.y - cy) > 1) continue; o.hp -= d2; o.flash = .2; texts.push({x:o.x + .5, y:o.y, v:d2, t:.8, c:'#FF9500'}); if(o.hp <= 0){ killFoe(o); n++; } }
  if(n){ save.stats.fireKills = (save.stats.fireKills || 0) + n; if(save.stats.fireKills >= 8) grant('fire8'); if(n >= 2) grant('fire2'); texts.push({x:cx + .5, y:cy - .6, v:n >= 2 ? '불꽃놀이!' : '펑!', t:1, c:'#FF9500', big:n >= 2}); }
  log(n ? `폭죽 상자가 터져 적 ${n}마리를 휩쓸었어요` : '폭죽 상자가 펑 터졌어요'); updateHud();
}
function foeTurn(f){
  if(f.wet > 0) f.wet--;
  if(f.held > 0){ f.held--; return; }
  if(f.rage > 0) f.rage--;
  const dx = run.x - f.x, dy = run.y - f.y, dist = Math.abs(dx) + Math.abs(dy);
  const seesMe = vis[f.y * mw + f.x] || dist <= 2;
  if(f.sleep){ if(f.hushT > 0){ f.hushT--; return; } if(seesMe && Math.random() < .5) f.sleep = false; else return; }
  if(f.boss){ bossTurn(f); return; }
  if(f.ai === 'lunge' && lungeTurn(f, dx, dy, dist, seesMe)) return;
  if(f.ai === 'pull' && pullTurn(f, dx, dy, dist, seesMe)) return;
  if(f.ai === 'roll' && rollTurn(f, dx, dy, dist, seesMe)) return;
  if(f.ai === 'spring' && springTurn(f, dx, dy, dist, seesMe)) return;
  if(f.ai === 'guard') guardTick(f, seesMe);
  if(f.ai === 'ring'){ // 자명종 로봇: 나를 보면 째깍째깍 숫자가 줄고, 0이 되면 따르릉! 둘레 적을 깨우고 화나게 해요
    if(f.tick == null) f.tick = RING_T;
    if(seesMe || f.tick < RING_T){ f.tick--; if(f.tick <= 0){ ringAlarm(f); f.tick = RING_T + 1; return; } if(f.tick <= 2) texts.push({x:f.x + .5, y:f.y - .55, v:'째깍 ' + f.tick, t:.6, c:'#E0352B'});
      if(!save.stats.ringSeen){ save.stats.ringSeen = 1; toast('자명종 로봇의 숫자가 0이 되면 따르릉! 둘레 적이 깨어나 화가 나요 · 울리기 전에 쓰러뜨려요', true); persist(); } }
  }
  if(f.ai === 'shine'){ // 번쩍 손거울: 매 턴 번쩍↔흐림이 바뀌고, 움직임은 보통 추격
    f.shine = !f.shine;
    if(seesMe && !save.stats.mirrorSeen){ save.stats.mirrorSeen = 1; toast('번쩍 손거울은 한 턴씩 번쩍이고 흐려져요 · 번쩍일 때 때리면 피해 절반이 되돌아와요. 흐릴 때 쳐요', true); persist(); }
  }
  if(f.ai === 'plumb'){ // 다림추 로봇: 나를 보면(5칸 안) 내 자리와 내가 가던 쪽 앞 칸에 추를 겨눠요 → 다음 턴 그 두 칸에 쿵
    if(f.plT > 0){ f.plT = 0; f.cd = PLB_CD; f.zap = .4; sfx('crit'); shake = Math.max(shake, .14);
      const on = f.plCells.some(([x, y]) => x === run.x && y === run.y);
      for(const [x, y] of f.plCells) for(let i = 0; i < 5; i++){ const a = Math.random() * TAU; fx.push({x:x + .5, y:y + .5, vx:Math.cos(a) * 2, vy:Math.sin(a) * 2 - .5, t:.35, c:i % 2 ? '#B0563A' : '#E8C08A', r:2.5}); }
      if(on){ hurt(Math.max(1, Math.round((f.atk + ri(0, 2)) * PLB_K) - def()), f.name); save.stats.plumbHits = (save.stats.plumbHits || 0) + 1; texts.push({x:run.x + .5, y:run.y - .6, v:'쿵! 다림추', t:.8, c:'#B0563A'}); if(state !== 'play') return; log('다림추에 맞았어요'); }
      else if(Math.max(Math.abs(run.x - f.x), Math.abs(run.y - f.y)) <= 6){ save.stats.plumbDodge = (save.stats.plumbDodge || 0) + 1; if(save.stats.plumbDodge >= 10) grant('plumbDodge10'); texts.push({x:run.x + .5, y:run.y - .6, v:'추 빗나감', t:.8, c:'#B0563A'}); }
      return; }
    if(f.cd > 0) f.cd--;
    if(seesMe && !(f.cd > 0) && Math.max(Math.abs(dx), Math.abs(dy)) <= 5){ f.plCells = plbCells(); f.plT = 1; sfx('ui'); texts.push({x:f.x + .5, y:f.y - .6, v:'똑…', t:.9, c:'#B0563A'});
      if(!save.stats.plumbSeen){ save.stats.plumbSeen = 1; toast('다림추 로봇이 내 자리와 내가 가던 앞 칸을 겨누면 다음 턴 두 칸에 추가 떨어져요 · 옆으로 꺾거나 뒤로 물러나요', true); persist(); } return; }
  }
  if(f.ai === 'brace'){ // 버팀목 받침대: 동료 곁에서 피해를 받쳐 주고, 바로 곁이면 부딪혀요 · 나와 2칸 넘게 떨어져 있으면 다가와요
    if(dist === 1){ foeHit(f); return; }
    if(seesMe && dist > 2){ stepFoe(f); return; } if(!seesMe) wander(f); return; }
  if(f.ai === 'mimic'){ // 미믹 공구함: 공구함인 척 → 곁에 오면 덜컥 예고 → 다음 턴도 곁이면 덥석. 정체가 드러난 뒤엔 쫓아와 부딪혀요
    const near = Math.max(Math.abs(dx), Math.abs(dy));
    if(f.mmT > 0){ f.mmT = 0; f.disg = false;
      if(near <= 1){ f.lunge = .15; f.ldir = [Math.sign(dx), Math.sign(dy)]; f.zap = .4; sfx('crit'); shake = Math.max(shake, .2); save.stats.mimicBites = (save.stats.mimicBites || 0) + 1; texts.push({x:run.x + .5, y:run.y - .6, v:'덥석!', t:.8, c:'#B5813C'}); hurt(Math.max(1, Math.round((f.atk + ri(0, 2)) * MIMIC_K) - def()), f.name); if(state === 'play') log('미믹 공구함에게 물렸어요'); return; }
      save.stats.mimicDodge = (save.stats.mimicDodge || 0) + 1; texts.push({x:run.x + .5, y:run.y - .6, v:'헛물!', t:.8, c:'#2F9E44'}); sfx('bump'); return; }
    if(f.disg){ if(near <= 1){ f.mmT = 1; f.zap = .3; sfx('ui'); texts.push({x:f.x + .5, y:f.y - .6, v:'덜컥…', t:.8, c:'#B5813C'});
        if(!save.stats.mimicSeen){ save.stats.mimicSeen = 1; toast('공구함이 덜컥거려요! 미믹 공구함이에요 · 다음 턴 곁에 있으면 물리니 먼저 때리거나(×1.5) 한 칸 물러나요', true); persist(); } } return; }
    if(dist === 1){ foeHit(f); return; }
    if(seesMe) stepFoe(f); else wander(f); return; }
  if(f.ai === 'reel'){ // 낚싯줄 릴: 같은 줄 2~4칸에서 줄 던짐 예고 → 다음 턴 아직 줄 위면 곁으로 끌어당겨요. 바로 곁이면 부딪혀요
    if(f.rlT > 0){ f.rlT = 0; f.cd = REEL_CD; const ln = reelLine(f);
      if(ln){ const ox = run.x, oy = run.y; run.x = f.x + ln[0]; run.y = f.y + ln[1]; heroWalk = .22; f.zap = .4; sfx('crit'); const pulled = Math.abs(ox - run.x) + Math.abs(oy - run.y);
        save.stats.reelPulls = (save.stats.reelPulls || 0) + 1; texts.push({x:run.x + .5, y:run.y - .6, v:`낚였어요! ${pulled}칸`, t:.9, c:'#1C7ED6'}); fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.35, max:.35, c:'#1C7ED6'});
        hurt(Math.max(1, Math.round((f.atk + ri(0, 2)) * REEL_K) - def()), f.name); if(state !== 'play') return; if(goo.has(run.y * mw + run.x)) run.stuck = 1; log(`낚싯줄 릴에 ${pulled}칸 끌려갔어요`); computeVis(); return; }
      if(Math.max(Math.abs(run.x - f.x), Math.abs(run.y - f.y)) <= REEL_R + 1){ save.stats.reelDodge = (save.stats.reelDodge || 0) + 1; if(save.stats.reelDodge >= 10) grant('reelDodge10'); texts.push({x:run.x + .5, y:run.y - .6, v:'줄 밖으로!', t:.8, c:'#2F9E44'}); }
      sfx('bump'); return; }
    if(f.cd > 0) f.cd--;
    if(dist === 1){ foeHit(f); return; }
    if(seesMe && f.cd <= 0 && reelLine(f)){ f.rlT = 1; f.zap = .3; sfx('ui'); texts.push({x:f.x + .5, y:f.y - .6, v:'휙…', t:.8, c:'#1C7ED6'});
      if(!save.stats.reelSeen){ save.stats.reelSeen = 1; toast('낚싯줄 릴이 같은 줄에서 줄을 던졌어요! 다음 턴 아직 줄 위면 바로 곁으로 끌려가요 · 옆 줄로 비켜요', true); persist(); } return; }
    if(seesMe) stepFoe(f); else wander(f); return; }
  if(f.ai === 'tick'){ // 타이머 상자: 3칸 안에서 나를 보면 3턴 카운트다운 → 둘레 1칸(8칸) 펑! 다른 적도 다쳐요. 움직이지 않아요
    if(f.tbN > 0){ f.tbN--; sfx('ui'); texts.push({x:f.x + .5, y:f.y - .6, v:f.tbN > 0 ? String(f.tbN) : '펑!', t:.6, c:'#E0352B'});
      if(f.tbN <= 0){ const near = Math.max(Math.abs(run.x - f.x), Math.abs(run.y - f.y)) <= TB_R1; sfx('bomb'); shake = Math.max(shake, .5);
        for(let yy = -1; yy <= 1; yy++) for(let xx = -1; xx <= 1; xx++) fx.push({ring:true, x:f.x + xx + .5, y:f.y + yy + .5, t:.35, max:.35, c:'#E0352B'});
        for(const o of foes.slice()){ if(o === f || o.dead || Math.max(Math.abs(o.x - f.x), Math.abs(o.y - f.y)) > TB_R1) continue; const dmg = Math.round(f.atk * TB_FOE); o.hp -= dmg; o.flash = .2; save.stats.tboxFoeHits = (save.stats.tboxFoeHits || 0) + 1; texts.push({x:o.x + .5, y:o.y - .2, v:'펑 ' + dmg, t:.8, c:'#E0352B'}); if(o.hp <= 0) killFoe(o); }
        if(near){ save.stats.tboxHits = (save.stats.tboxHits || 0) + 1; hurt(Math.round(f.atk * TB_K), f); }
        else if(f.tbNear){ save.stats.tboxDodge = (save.stats.tboxDodge || 0) + 1; if(save.stats.tboxDodge >= 10) grant('tboxDodge10'); texts.push({x:run.x + .5, y:run.y - .6, v:'펑! 비켰어요', t:.8, c:'#2F9E44'}); }
        f.blown = true; f.hp = 0; killFoe(f); }
      return; }
    if(seesMe && dist <= TB_R){ f.tbN = TB_N; f.tbNear = true; f.zap = .3; sfx('ui'); texts.push({x:f.x + .5, y:f.y - .6, v:'째깍 ' + TB_N, t:.8, c:'#E0352B'});
      if(!save.stats.tboxSeen){ save.stats.tboxSeen = 1; toast('타이머 상자가 째깍째깍! 3턴 뒤 둘레 1칸이 펑 터져요 · 먼저 부수거나 멀리 비켜요, 곁의 적도 함께 다쳐요', true); persist(); } }
    return; }
  if(f.ai === 'cord'){ // 연장선 로봇: 처음 선 자리(콘센트)에 줄이 꽂혀 있어 거기서 CORD_R칸(체비셰프) 넘게는 못 가요 · 곁이면 세게 때리지만, 줄이 팽팽한 끝자리에서 맞으면 휘청(피해 ×CORD_OPEN) — 줄 끝으로 꾀어내 때려요
    if(f.hx == null){ f.hx = f.x; f.hy = f.y; }
    if(seesMe && dist <= 4 && !save.stats.cordSeen){ save.stats.cordSeen = 1; toast('연장선 로봇은 콘센트에서 3칸까지만 따라와요 · 줄이 팽팽한 끝자리에서 때리면 휘청해 더 크게 다쳐요', true); persist(); }
    if(dist === 1){ foeHit(f); return; } const ox0 = f.x, oy0 = f.y; if(seesMe) stepFoe(f); else wander(f);
    if(Math.max(Math.abs(f.x - f.hx), Math.abs(f.y - f.hy)) > CORD_R){ f.x = ox0; f.y = oy0; save.stats.cordTug = (save.stats.cordTug || 0) + 1; if(seesMe) texts.push({x:f.x + .5, y:f.y - .6, v:'줄이 팽팽!', t:.7, c:'#F59F00'}); }
    return; }
  if(f.ai === 'vial'){ // 수평계 로봇: 가로로 나란히(같은 줄) 서서 때리면 받는 피해 ×VIAL_OPEN, 위·아래·비스듬히에서 때리면 ×VIAL_K — 같은 줄로 돌아 들어가 때려요
    if(seesMe && dist <= 3 && !save.stats.vialSeen){ save.stats.vialSeen = 1; toast('수평계 로봇은 위아래나 비스듬히 때리면 잘 안 다쳐요 · 가로로 나란히(같은 줄) 서서 때리면 기포가 흔들려 크게 다쳐요', true); persist(); }
    if(dist === 1){ foeHit(f); return; } if(seesMe){ stepFoe(f); return; } wander(f); return; }
  if(f.ai === 'gauge'){ // 압력계 로봇: 내 체력이 70% 넘게 남아 있으면 바늘이 높아 겁먹고 받는 피해 ×GAU_OPEN, 다쳐서 70% 아래면 기세등등 ×GAU_K — 자리·방향이 아니라 내 체력을 읽는 첫 적
    if(seesMe && dist <= 3 && !save.stats.gaugeSeen){ save.stats.gaugeSeen = 1; toast('압력계 로봇은 내 체력을 읽어요 · 체력이 70% 넘게 남아 있을 때 때리면 겁먹어 크게 다치고, 다쳐 있으면 기세등등해 잘 안 다쳐요', true); persist(); }
    if(dist === 1){ foeHit(f); return; } if(seesMe){ stepFoe(f); return; } wander(f); return; }
  if(f.ai === 'roomba'){ // 로봇 청소기: 벽에 두 면 넘게 막힌 칸(구석·좁은 통로)에 끼면 받는 피해 ×RMB_OPEN, 넓은 칸에선 ×RMB_K — 흡착판 로봇(벽 곁이면 단단)의 반대, 구석으로 몰아 때려요
    if(seesMe && dist <= 3 && !save.stats.roombaSeen){ save.stats.roombaSeen = 1; toast('로봇 청소기는 넓은 바닥에선 휙휙 비켜 잘 안 다쳐요 · 벽에 두 면 넘게 막힌 구석이나 좁은 통로에 꼈을 때 때리면 크게 다쳐요', true); persist(); }
    if(dist === 1){ foeHit(f); return; } if(seesMe){ stepFoe(f); return; } wander(f); return; }
  if(f.ai === 'scaffold'){ // 비계 로봇: 곁(둘레 8칸)에 다른 적이 붙어 있으면 서로 받쳐 받는 피해 ×SCF_K, 혼자 떨어져 있으면 ×SCF_OPEN — 무리에서 떼어 내 때려요
    if(seesMe && dist <= 3 && !save.stats.scaffoldSeen){ save.stats.scaffoldSeen = 1; toast('비계 로봇은 곁에 다른 적이 붙어 있으면 서로 받쳐 잘 안 다쳐요 · 혼자 떨어졌을 때 때리면 흔들려 크게 다쳐요', true); persist(); }
    if(dist === 1){ foeHit(f); return; } if(seesMe){ stepFoe(f); return; } wander(f); return; }
  if(f.ai === 'suction'){ // 흡착판 로봇: 곁(위아래좌우)에 벽이 하나라도 있으면 흡착판으로 붙어 받는 피해 ×SUC_K, 벽이 하나도 없는 탁 트인 칸에서는 ×SUC_OPEN — 넓은 데로 꾀어내 때려요
    if(seesMe && dist <= 3 && !save.stats.suctionSeen){ save.stats.suctionSeen = 1; toast('흡착판 로봇은 벽에 붙어 있으면 잘 안 다쳐요 · 곁에 벽이 없는 넓은 칸으로 꾀어내 때리면 뽁! 크게 다쳐요', true); persist(); }
    if(dist === 1){ foeHit(f); return; } if(seesMe){ stepFoe(f); return; } wander(f); return; }
  if(f.ai === 'plate'){ // 철판 로봇: 철판을 낀 동안 받는 피해가 10%로 줄어요 · 한 대 맞으면 철판이 떨어져 다음 내 차례 한 번은 맨몸(피해 ×1.3), 그 뒤 다시 끼워요 — 두 번 연달아 때려요
    if(f.plOff > 0){ f.plOff--; if(!f.plOff) texts.push({x:f.x + .5, y:f.y - .6, v:'철컥, 철판을 다시 끼웠어요', t:.8, c:'#868E96'}); }
    if(seesMe && dist <= 3 && !save.stats.plateSeen){ save.stats.plateSeen = 1; toast('철판 로봇은 철판을 낀 동안 거의 안 다쳐요 · 한 대 때려 철판을 떨어뜨리고, 바로 다음 차례에 한 번 더 때려요', true); persist(); }
    if(dist === 1){ foeHit(f); return; } if(seesMe){ stepFoe(f); return; } wander(f); return; }
  if(f.ai === 'grip'){ // C클램프 로봇: 곁이면 나를 꽉 물어(run.gripF) 그 뒤로는 걸어서 못 떠나요 — 클램프를 한 대 때리면 풀려요 · 물고 있는 동안은 보통처럼 때려요
    if(f.gripCd > 0) f.gripCd--;
    if(dist === 1){ if(run.gripF !== f && !run.gripF && !(f.gripCd > 0)){ run.gripF = f; f.lunge = .15; f.ldir = [Math.sign(dx), Math.sign(dy)]; sfx('hit'); shake = Math.max(shake, .12); save.stats.gripBites = (save.stats.gripBites || 0) + 1; texts.push({x:run.x + .5, y:run.y - .7, v:'철컥! 물렸어요', t:.8, c:'#5C7CFA'}); log(`${J(f.name, '이', '가')} 철컥! 나를 꽉 물었어요 · 때려야 풀려요`);
        if(!save.stats.cclampSeen){ save.stats.cclampSeen = 1; toast('C클램프 로봇이 철컥 물면 걸어서 떠날 수 없어요 · 클램프를 한 대 때리면 끼익 풀려요', true); persist(); } return; }
      foeHit(f); return; }
    if(seesMe){ stepFoe(f); return; } wander(f); return; }
  if(f.ai === 'bellows'){ // 풀무 로봇: 곁이면 한 턴 바람을 들이켜 부풀고(f.bwC), 다음 턴에도 곁이면 훅! 나를 BW_PUSH칸 밀어내요 · 벽·적에 막힌 칸마다 쾅 피해 · 부풀 때 때리면 바람이 빠져요
    if(f.bwC){ f.bwC = 0; f.lunge = .15; f.ldir = [Math.sign(dx), Math.sign(dy)];
      if(dist === 1){ const dir = [Math.sign(dx), Math.sign(dy)]; let moved = 0, slam = 0; for(let i = 0; i < BW_PUSH; i++){ const nx = run.x + dir[0], ny = run.y + dir[1]; if(walk(nx, ny) && !foeAt(nx, ny)){ run.x = nx; run.y = ny; moved++; } else slam++; }
        fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.35, max:.35, c:'#E9C46A'}); for(let i = 0; i < 8; i++) fx.push({x:f.x + .5, y:f.y + .5, vx:dir[0] * 4 + (Math.random() - .5) * 2, vy:dir[1] * 4 + (Math.random() - .5) * 2, t:.4, c:i % 2 ? '#E9C46A' : '#FFFFFF', r:2.5}); sfx('whirl');
        save.stats.bellowsPush = (save.stats.bellowsPush || 0) + 1;
        if(slam){ shake = Math.max(shake, .3); save.stats.bellowsSlam = (save.stats.bellowsSlam || 0) + 1; log(`${J(f.name, '이', '가')} 훅! 불어 벽에 쾅 부딪혔어요`); hurt(Math.max(1, Math.round(f.atk * BW_SLAM * slam) + ri(0, 1) - def()), f.name); }
        else { texts.push({x:run.x + .5, y:run.y - .3, v:'훅! 밀려났어요', t:.8, c:'#A0522D'}); log(`${J(f.name, '이', '가')} 훅! 바람을 불어 ${moved}칸 밀어냈어요`); }
        if(state === 'play' && moved){ const it = itemAt(run.x, run.y); if(it) pickUp(it); if(goo.has(run.y * mw + run.x)) run.stuck = 1; } }
      return; }
    if(dist === 1){ f.bwC = 1; texts.push({x:f.x + .5, y:f.y - .7, v:'흐읍… 부푸는 중', t:.8, c:'#A0522D'}); if(!save.stats.bellowsSeen){ save.stats.bellowsSeen = 1; toast('풀무 로봇이 바람을 들이켜 부풀어요 · 다음 턴에 훅! 불어 2칸 밀어내고, 뒤가 벽이나 적이면 쾅 다쳐요 · 부풀었을 때 때리면 바람이 빠져요', true); persist(); } return; }
    if(seesMe){ stepFoe(f); return; } wander(f); return; }
  if(f.ai === 'seesaw'){ // 시소 로봇: 턴마다 방어 자세(방어 +SS_DEF) ↔ 공격 자세(방어 0, 공격 ×SS_ATK)를 번갈아요, 곁이면 부딪혀요
    if(f.ssDef0 == null){ f.ssDef0 = f.def; f.ssAtk0 = f.atk; }
    f.ssUp = !f.ssUp; f.def = f.ssUp ? f.ssDef0 + SS_DEF : 0; f.atk = f.ssUp ? f.ssAtk0 : Math.round(f.ssAtk0 * SS_ATK);
    if(seesMe) texts.push({x:f.x + .5, y:f.y - .7, v:f.ssUp ? '덜컹 · 방어 자세' : '덜컹 · 공격 자세', t:.6, c:f.ssUp ? '#1C7ED6' : '#E03131'});
    if(seesMe && !save.stats.seesawSeen){ save.stats.seesawSeen = 1; toast('시소 로봇은 턴마다 방어 자세(파랑)와 공격 자세(빨강)를 번갈아요 · 빨간 공격 자세일 때 방어가 0이니 그때 때려요', true); persist(); }
    if(dist === 1){ foeHit(f); return; } if(seesMe){ stepFoe(f); return; } wander(f); return; }
  if(f.ai === 'jack'){ // 잭 로봇: 안 맞은 턴마다 끼익 올라가 방어 +1(최대 JK_MAX) · 한 대라도 맞으면 쿵 내려가 0부터, 곁이면 부딪혀요
    const n0 = f.jkN || 0, hit = f.jkHp != null && f.hp < f.jkHp; let n;
    if(hit){ n = 0; if(n0 >= 2){ save.stats.jackDrop = (save.stats.jackDrop || 0) + 1; if(save.stats.jackDrop >= 10) grant('jackDrop10'); texts.push({x:f.x + .5, y:f.y - .7, v:'쿵! 잭 내려감', t:.7, c:'#6C7A89'}); } }
    else { n = Math.min(JK_MAX, n0 + 1); if(n > n0 && seesMe) texts.push({x:f.x + .5, y:f.y - .7, v:'끼익 방어 +' + n, t:.6, c:'#B8860B'}); }
    f.def = Math.max(0, f.def - n0 + n); f.jkN = n; f.jkHp = f.hp;
    if(seesMe && !save.stats.jackSeen){ save.stats.jackSeen = 1; toast('잭 로봇은 안 맞은 턴마다 끼익 올라가 단단해져요(최대 방어 +4) · 쉬지 말고 때려 내려 두어요', true); persist(); }
    if(dist === 1){ foeHit(f); return; } if(seesMe){ stepFoe(f); return; } wander(f); return; }
  if(f.ai === 'ratchet'){ // 라쳇 렌치 로봇: 곁에서 연달아 때릴수록 찰칵찰칵 조여 공격 +RT_ADD씩(최대 RT_MAX번) · 곁을 벗어나면 톱니가 풀려 0부터
    if(dist === 1){ const n = f.rtN || 0, a0 = f.atk; f.atk = a0 + n * RT_ADD; foeHit(f); f.atk = a0; f.rtN = Math.min(RT_MAX, n + 1); if(n > 0) texts.push({x:f.x + .5, y:f.y - .7, v:`찰칵 +${n * RT_ADD}`, t:.7, c:'#C2410C'});
      if(!save.stats.ratchetSeen){ save.stats.ratchetSeen = 1; toast('라쳇 렌치 로봇은 곁에서 때릴 때마다 찰칵 조여 더 세져요 · 한 칸 물러나면 톱니가 풀려요', true); persist(); } return; }
    if((f.rtN || 0) >= 2){ save.stats.ratchetReset = (save.stats.ratchetReset || 0) + 1; if(save.stats.ratchetReset >= 10) grant('ratchetReset10'); texts.push({x:f.x + .5, y:f.y - .7, v:'톱니 풀림', t:.7, c:'#6C7A89'}); }
    f.rtN = 0; if(seesMe){ stepFoe(f); return; } wander(f); return; }
  if(f.ai === 'scoop'){ // 쓰레받기 로봇: 곁의 적이 쓰러지면 부스러기를 쓸어 담아 커지고(panScoop), 바로 곁이면 부딪혀요 · 평소엔 천천히(2턴에 1칸) 다가와요
    if(dist === 1){ foeHit(f); return; }
    f.panStep = !f.panStep; if(!f.panStep) return;
    if(seesMe){ stepFoe(f); return; } wander(f); return; }
  if(f.ai === 'hone'){ // 숫돌 로봇: 3턴마다 4칸 안 날이 안 선 적 하나(가장 가까운)를 갈아 다음 몸통 공격 ×1.5, 바로 곁이면 부딪혀요
    if(f.cd > 0) f.cd--;
    if(dist === 1){ foeHit(f); return; }
    if(!(f.cd > 0)){ let tg = null, td = 99; for(const o of foes){ if(o === f || o.dead || o.boss || o.honed || o.ai === 'hone') continue; const d = Math.max(Math.abs(o.x - f.x), Math.abs(o.y - f.y)); if(d <= HONE_R && d < td){ td = d; tg = o; } }
      if(tg){ tg.honed = 1; f.cd = HONE_CD; f.honedN = (f.honedN || 0) + 1; f.zap = .4; save.stats.honeBuffs = (save.stats.honeBuffs || 0) + 1; sfx('ui');
        texts.push({x:tg.x + .5, y:tg.y - .5, v:'날 섬! ×1.5', t:.9, c:'#6C7A89'}); for(let i = 0; i < 6; i++){ const k = i / 5; fx.push({x:f.x + .5 + (tg.x - f.x) * k, y:f.y + .5 + (tg.y - f.y) * k, vx:0, vy:-.5, t:.4, c:i % 2 ? '#FFD23F' : '#C9D3DD', r:2.5}); }
        if(!save.stats.honeSeen){ save.stats.honeSeen = 1; toast('숫돌 로봇이 둘레 적의 날을 갈아 줬어요 · 날 선 적(노란 불꽃)의 다음 몸통 공격은 1.5배예요. 숫돌 로봇부터 부수거나 날 선 적을 먼저 처리해요', true); persist(); } return; } }
    if(seesMe){ stepFoe(f); return; } wander(f); return; }
  if(f.ai === 'mend'){ // 수리 공구함: 4칸 안 다친 적을 2턴마다 고쳐 주고, 바로 곁이면 부딪혀요
    if(f.cd > 0) f.cd--;
    if(dist === 1){ foeHit(f); return; }
    if(!(f.cd > 0)){ let tg = null, tk = 1; for(const o of foes){ if(o === f || o.dead || o.boss || o.hp >= o.max || Math.max(Math.abs(o.x - f.x), Math.abs(o.y - f.y)) > MEND_R) continue; const k = o.hp / o.max; if(k < tk){ tk = k; tg = o; } }
      if(tg){ const h = Math.min(MEND_HP, tg.max - tg.hp); tg.hp += h; f.cd = MEND_CD; f.healed = (f.healed || 0) + h; f.zap = .4; save.stats.mendHeals = (save.stats.mendHeals || 0) + h; sfx('ui');
        texts.push({x:tg.x + .5, y:tg.y - .5, v:'+' + h + ' 수리', t:.9, c:'#3FA34D'}); for(let i = 0; i < 6; i++){ const k = i / 5; fx.push({x:f.x + .5 + (tg.x - f.x) * k, y:f.y + .5 + (tg.y - f.y) * k, vx:0, vy:-.5, t:.4, c:'#7FD68A', r:2.5}); }
        if(!save.stats.mendSeen){ save.stats.mendSeen = 1; toast('수리 공구함이 둘레 4칸의 다친 적을 2턴마다 고쳐 줘요 · 먼저 부수면 싸움이 쉬워져요', true); persist(); } return; } }
    if(seesMe){ stepFoe(f); return; } wander(f); return; }
  if(f.ai === 'fog'){ // 연기 깡통: 3칸 안에서 나를 보면 칙! 연기를 뿜어 4턴 동안 내 시야를 3칸 줄여요. 그 뒤엔 다가와 부딪혀요
    if(f.cd > 0) f.cd--;
    if(seesMe && !(f.cd > 0) && !(run.fogT > 0) && Math.max(Math.abs(dx), Math.abs(dy)) <= FOG_NEAR){ f.cd = FOG_CD; run.fogT = FOG_T; run.fogBy = f; f.zap = .4; save.stats.fogHits = (save.stats.fogHits || 0) + 1; sfx('bump');
      for(let i = 0; i < 16; i++){ const a = Math.random() * TAU, sp = 1 + Math.random() * 2.5; fx.push({x:f.x + .5, y:f.y + .3, vx:Math.cos(a) * sp + (run.x - f.x) * .8, vy:Math.sin(a) * sp + (run.y - f.y) * .8, t:.7, c:i % 2 ? '#9AA1B5' : '#C9CEDB', r:5}); }
      texts.push({x:run.x + .5, y:run.y - .6, v:'콜록! 연기', t:.9, c:'#6E7690'}); log(`${J(f.name, '이', '가')} 연기를 뿜어 ${FOG_T}턴 동안 시야가 좁아져요. 깡통을 부수면 걷혀요`); computeVis();
      if(!save.stats.fogSeen){ save.stats.fogSeen = 1; toast('연기 깡통이 연기를 뿜으면 4턴 동안 시야가 좁아져요 · 깡통을 부수면 바로 걷혀요', true); persist(); } return; }
    if(dist === 1){ foeHit(f); return; }
    if(seesMe){ stepFoe(f); return; } wander(f); return; }
  if(f.ai === 'cone'){ // 페인트 분무기: 가까우면(3칸 안) 내 쪽으로 한 턴 부채꼴 예고 → 다음 턴 앞 1칸·2~3칸째 폭 3칸에 물감. 옆으로 빠지거나 뒤로 돌아가면 안전해요
    if(f.cnT > 0){ f.cnT = 0; f.cd = CONE_CD; f.zap = .4; sfx('crit'); shake = Math.max(shake, .1);
      const on = f.cnCells.some(([x, y]) => x === run.x && y === run.y);
      for(const [x, y] of f.cnCells) fx.push({x:x + .5, y:y + .5, vx:(x - f.x) * 1.2, vy:(y - f.y) * 1.2 - .4, t:.45, c:Math.random() < .5 ? '#FF4F8B' : '#FFB3CC', r:3});
      if(on){ hurt(Math.max(1, Math.round((f.atk + ri(0, 2)) * CONE_K) - def()), f.name); save.stats.coneHits = (save.stats.coneHits || 0) + 1; texts.push({x:run.x + .5, y:run.y - .6, v:'물감 범벅!', t:.8, c:'#FF4F8B'}); if(state !== 'play') return; log('페인트 분무기 물감에 맞았어요'); }
      else if(Math.max(Math.abs(run.x - f.x), Math.abs(run.y - f.y)) <= 4){ save.stats.coneDodge = (save.stats.coneDodge || 0) + 1; if(save.stats.coneDodge >= 10) grant('coneDodge10'); texts.push({x:run.x + .5, y:run.y - .6, v:'물감 비켰다', t:.8, c:'#FF4F8B'}); }
      return; }
    if(f.cd > 0) f.cd--;
    if(seesMe && !(f.cd > 0) && Math.max(Math.abs(dx), Math.abs(dy)) <= 3){ f.cnCells = coneCells(f, dx, dy); if(f.cnCells.length){ f.cnT = 1; sfx('ui'); texts.push({x:f.x + .5, y:f.y - .6, v:'칙…', t:.9, c:'#FF4F8B'});
      if(!save.stats.coneSeen){ save.stats.coneSeen = 1; toast('페인트 분무기가 내 쪽으로 분홍 부채꼴을 그리면 다음 턴 그 칸에 물감을 뿜어요 · 부채꼴 옆으로 빠지거나 분무기 뒤로 돌아가요', true); persist(); } return; } }
  }
  if(f.ai === 'grind'){ // 그라인더: 가까우면(3칸 안) 한 턴 고리 예고 → 다음 턴 자기 둘레 딱 2칸 거리 고리에 불티. 바로 옆이나 3칸 밖은 안전해요
    if(f.grT > 0){ f.grT = 0; f.cd = GRD_CD; f.zap = .4; sfx('crit'); shake = Math.max(shake, .12);
      const on = f.grCells.some(([x, y]) => x === run.x && y === run.y);
      for(const [x, y] of f.grCells) fx.push({x:x + .5, y:y + .5, vx:(x - f.x) * 1.5, vy:(y - f.y) * 1.5 - .5, t:.4, c:Math.random() < .5 ? '#FFD23F' : '#FF8A1F', r:2.5});
      if(on){ hurt(Math.max(1, Math.round((f.atk + ri(0, 2)) * GRD_K) - def()), f.name); save.stats.grindHits = (save.stats.grindHits || 0) + 1; texts.push({x:run.x + .5, y:run.y - .6, v:'불티 따가워!', t:.8, c:'#3A8F6B'}); if(state !== 'play') return; log('그라인더 불티에 맞았어요'); }
      else if(Math.max(Math.abs(run.x - f.x), Math.abs(run.y - f.y)) <= 4){ save.stats.grindDodge = (save.stats.grindDodge || 0) + 1; if(save.stats.grindDodge >= 10) grant('grindDodge10'); texts.push({x:run.x + .5, y:run.y - .6, v:'불티 비켰다', t:.8, c:'#3A8F6B'}); }
      return; }
    if(f.cd > 0) f.cd--;
    if(seesMe && !(f.cd > 0) && Math.max(Math.abs(dx), Math.abs(dy)) <= 3){ f.grCells = grdCells(f); f.grT = 1; sfx('ui'); texts.push({x:f.x + .5, y:f.y - .6, v:'위잉…', t:.9, c:'#3A8F6B'});
      if(!save.stats.grindSeen){ save.stats.grindSeen = 1; toast('그라인더가 둘레에 고리를 그리면 다음 턴 딱 2칸 거리에 불티가 튀어요 · 바로 옆에 붙거나 3칸 밖으로 비켜요', true); persist(); } return; }
  }
  if(f.ai === 'tack'){ // 타카 총: 가까우면(3칸 안) 한 턴 엑스 자 예고 → 다음 턴 대각선 네 방향 2칸 철심. 가로·세로 칸은 안전해요
    if(f.tkT > 0){ f.tkT = 0; f.cd = TAK_CD; f.zap = .4; sfx('hit'); shake = Math.max(shake, .1);
      const on = f.tkCells.some(([x, y]) => x === run.x && y === run.y);
      for(const [x, y] of f.tkCells) for(let k = 0; k < 2; k++) fx.push({x:x + .5, y:y + .5, vx:(Math.random() - .5) * 2, vy:(Math.random() - .5) * 2, t:.4, c:k ? '#C9D3E0' : '#6A7A90', r:2.5});
      if(on){ hurt(Math.max(1, Math.round((f.atk + ri(0, 2)) * TAK_K) - def()), f.name); save.stats.tackHits = (save.stats.tackHits || 0) + 1; texts.push({x:run.x + .5, y:run.y - .6, v:'따끔!', t:.8, c:'#6A7A90'}); if(state !== 'play') return; log('타카 총의 철심에 맞았어요'); }
      else if(Math.max(Math.abs(run.x - f.x), Math.abs(run.y - f.y)) <= 3){ save.stats.tackDodge = (save.stats.tackDodge || 0) + 1; if(save.stats.tackDodge >= 10) grant('tackDodge10'); texts.push({x:run.x + .5, y:run.y - .6, v:'철심 비켰다', t:.8, c:'#6A7A90'}); }
      return; }
    if(f.cd > 0) f.cd--;
    if(seesMe && !(f.cd > 0) && Math.max(Math.abs(dx), Math.abs(dy)) <= 3){ f.tkCells = takCells(f); f.tkT = 1; sfx('ui'); texts.push({x:f.x + .5, y:f.y - .6, v:'철컥…', t:.9, c:'#6A7A90'});
      if(!save.stats.tackSeen){ save.stats.tackSeen = 1; toast('타카 총이 엑스 자를 그리면 다음 턴 대각선 2칸에 철심이 나가요 · 가로·세로 칸으로 비켜요', true); persist(); } return; }
  }
  if(f.ai === 'torch'){ // 용접 토치: 가까우면(3칸 안) 한 턴 십자 예고 → 다음 턴 가로·세로 2칸 불꽃. 대각선은 안전해요
    if(f.tchT > 0){ f.tchT = 0; f.cd = TCH_CD; f.zap = .4; sfx('crit'); shake = Math.max(shake, .12);
      const on = f.tchCells.some(([x, y]) => x === run.x && y === run.y);
      for(const [x, y] of f.tchCells) for(let k = 0; k < 2; k++) fx.push({x:x + .5, y:y + .5, vx:(Math.random() - .5) * 2, vy:-Math.random() * 2, t:.45, c:k ? '#FFD23F' : '#FF8A1F', r:3});
      if(on){ hurt(Math.max(1, Math.round((f.atk + ri(0, 2)) * TCH_K) - def()), f.name); save.stats.torchHits = (save.stats.torchHits || 0) + 1; texts.push({x:run.x + .5, y:run.y - .6, v:'앗 뜨거!', t:.8, c:'#FF8A1F'}); if(state !== 'play') return; log('용접 토치의 불꽃에 데었어요'); }
      else if(Math.max(Math.abs(run.x - f.x), Math.abs(run.y - f.y)) <= 3){ save.stats.torchDodge = (save.stats.torchDodge || 0) + 1; if(save.stats.torchDodge >= 10) grant('torchDodge10'); texts.push({x:run.x + .5, y:run.y - .6, v:'휴, 비켰다', t:.8, c:'#FF8A1F'}); }
      return; }
    if(f.cd > 0) f.cd--;
    if(seesMe && !(f.cd > 0) && Math.max(Math.abs(dx), Math.abs(dy)) <= 3){ f.tchCells = tchCells(f); f.tchT = 1; sfx('ui'); texts.push({x:f.x + .5, y:f.y - .6, v:'치익…', t:.9, c:'#FF8A1F'});
      if(!save.stats.torchSeen){ save.stats.torchSeen = 1; toast('용접 토치가 십자 모양을 그리면 다음 턴 가로·세로 2칸에 불꽃이 나가요 · 대각선 칸으로 비켜요', true); persist(); } return; }
    if(dist === 1){ foeHit(f); return; }
    if(!seesMe){ wander(f); return; } stepFoe(f); return;
  }
  if(f.ai === 'laser'){ // 레이저 수평기: 나와 같은 줄(가로·세로)에 가까워지면 빨간 줄을 긋고(한 턴 예고), 다음 턴 그 줄 끝까지 레이저를 쏴요
    if(f.lzT > 0){ f.lzT = 0; f.cd = LZ_CD; f.zap = .35; sfx('crit'); shake = Math.max(shake, .15);
      const [a, b] = f.lzSpan, h = f.lzAxis === 'h', on = h ? run.y === f.y && run.x >= a && run.x <= b : run.x === f.x && run.y >= a && run.y <= b;
      if(on){ hurt(Math.max(1, Math.round((f.atk + ri(0, 2)) * LZ_K) - def()), f.name); save.stats.laserHits = (save.stats.laserHits || 0) + 1; texts.push({x:run.x + .5, y:run.y - .6, v:'지지직!', t:.8, c:'#E0352B'}); if(state !== 'play') return; log('레이저에 맞았어요'); }
      else { const off = h ? Math.abs(run.y - f.y) : Math.abs(run.x - f.x), inside = h ? run.x >= a - 1 && run.x <= b + 1 : run.y >= a - 1 && run.y <= b + 1;
        if(off <= 2 && inside){ save.stats.laserDodge = (save.stats.laserDodge || 0) + 1; if(save.stats.laserDodge >= 10) grant('laserDodge10'); texts.push({x:run.x + .5, y:run.y - .6, v:'휙! 비켰다', t:.8, c:'#E0352B'}); } }
      return; }
    if(f.cd > 0) f.cd--;
    if(seesMe && !(f.cd > 0) && dist >= 2 && (Math.abs(dx) <= 1 || Math.abs(dy) <= 1)){ f.lzAxis = Math.abs(dy) <= Math.abs(dx) ? 'h' : 'v'; f.lzSpan = lzSpan(f, f.lzAxis); f.lzT = 1; sfx('ui'); texts.push({x:f.x + .5, y:f.y - .6, v:'삐빅!', t:.9, c:'#E0352B'});
      if(!save.stats.laserSeen){ save.stats.laserSeen = 1; toast('레이저 수평기가 빨간 줄을 그으면 다음 턴 그 줄 끝까지 레이저가 나가요 · 줄에서 한 칸만 비켜요', true); persist(); } return; }
    if(dist === 1){ foeHit(f); return; }
    if(!seesMe){ wander(f); return; } stepFoe(f); return;
  }
  if(f.ai === 'smash'){ // 고무망치 로봇: 옆에 오면 망치를 번쩍(한 턴 예고), 다음 턴 아직 옆이면 쾅! 날려 보내요. 비켜서면 헛치고 한 턴 휘청
    if(f.windT > 0){ f.windT = 0; f.cd = MAL_CD;
      if(dist === 1){ const ddx = Math.sign(dx), ddy = Math.sign(dy); f.lunge = .18; f.ldir = [ddx, ddy]; sfx('crit'); shake = Math.max(shake, .3);
        hurt(Math.max(1, Math.round((f.atk + ri(0, 2)) * MAL_K) - def()), f.name); if(state !== 'play') return;
        let moved = 0, slam = false; for(let i = 0; i < MAL_PUSH; i++){ const nx = run.x + ddx, ny = run.y + ddy; if(walk(nx, ny) && !foeAt(nx, ny)){ run.x = nx; run.y = ny; moved++; } else { slam = true; break; } }
        save.stats.malletHits = (save.stats.malletHits || 0) + 1; texts.push({x:run.x + .5, y:run.y - .6, v:slam ? '쾅! 쿵' : '쾅!', t:.9, c:'#2F9BD6', big:slam}); fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.35, max:.35, c:'#2F9BD6'});
        if(slam){ hurt(Math.max(1, Math.round(f.atk * MAL_SLAM)), f.name); if(state !== 'play') return; }
        if(goo.has(run.y * mw + run.x)) run.stuck = 1; log(moved ? `고무망치에 맞아 ${moved}칸 날아갔어요` : '고무망치에 맞아 벽에 쿵 부딪혔어요'); computeVis(); return; }
      f.held = 1; save.stats.malletDodge = (save.stats.malletDodge || 0) + 1; if(save.stats.malletDodge >= 10) grant('malletDodge10'); sfx('bump');
      texts.push({x:f.x + .5, y:f.y - .55, v:'헛방! 휘청', t:.9, c:'#2F9BD6'}); fx.push({ring:true, x:f.x + .5, y:f.y + .7, t:.3, max:.3, c:'#9ED4F2'}); log('고무망치가 바닥을 쳤어요 · 한 턴 휘청해요'); return; }
    if(f.cd > 0) f.cd--;
    if(dist === 1){ if(!(f.cd > 0)){ f.windT = 1; sfx('ui'); texts.push({x:f.x + .5, y:f.y - .6, v:'망치 번쩍!', t:.9, c:'#2F9BD6'});
        if(!save.stats.malletSeen){ save.stats.malletSeen = 1; toast('고무망치 로봇이 망치를 들면 다음 턴 쾅! 2칸 날려요 · 옆에서 비켜서면 헛치고 휘청해요', true); persist(); } return; }
      foeHit(f); return; }
    if(!seesMe){ wander(f); return; } stepFoe(f); return;
  }
  if(f.ai === 'swap'){ // 뒤바뀜 요술 상자: 거리를 두고 다니다 보라 '?!'로 한 턴 예고, 다음 턴 나와 자리를 휙 바꾸고 한 턴 어질어질
    if(f.swapT > 0){ f.swapT = 0; if(seesMe && dist >= 2 && !f.dead){ const ox = f.x, oy = f.y; f.x = run.x; f.y = run.y; run.x = ox; run.y = oy; f.rx = f.x; f.ry = f.y; f.held = Math.max(f.held || 0, 1); f.swapped = true; f.cd = SWAP_CD;
        save.stats.swaps = (save.stats.swaps || 0) + 1; sfx('whirl'); shake = Math.max(shake, .2); for(const [px, py] of [[ox, oy], [f.x, f.y]]) fx.push({ring:true, x:px + .5, y:py + .5, t:.35, max:.35, c:'#8E5CE0'});
        texts.push({x:f.x + .5, y:f.y - .55, v:'뒤바뀜! 어질', t:.9, c:'#8E5CE0'}); log('요술 상자와 자리가 뒤바뀌었어요'); computeVis(); return; } f.cd = 2; }
    if(dist === 1){ foeHit(f); return; }
    if(!seesMe){ wander(f); return; }
    f.cd = (f.cd ?? 2) - 1;
    if(f.cd <= 0 && dist >= SWAP_MIN && dist <= SWAP_MAX){ f.swapT = 1; sfx('ui'); texts.push({x:f.x + .5, y:f.y - .55, v:'?!', t:.9, c:'#8E5CE0'}); fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.3, max:.3, c:'#B48CFF'});
      if(!save.stats.swapSeen){ save.stats.swapSeen = 1; toast('요술 상자가 보라빛으로 떨면 다음 턴 나와 자리를 바꿔요 · 그 전에 쓰러뜨리거나, 바뀐 뒤 어질어질할 때 때려요', true); persist(); } return; }
    if(dist < SWAP_MIN){ let best = null, bd = dist; for(const [mx, my] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){ const nx = f.x + mx, ny = f.y + my; if(!walk(nx, ny) || foeAt(nx, ny) || (nx === run.x && ny === run.y)) continue; const d = Math.abs(run.x - nx) + Math.abs(run.y - ny); if(d > bd){ bd = d; best = [nx, ny]; } } if(best){ f.x = best[0]; f.y = best[1]; } return; }
    if(dist > SWAP_MAX) stepFoe(f); return;
  }
  if(f.ai === 'steal'){ // 동전 집게: 다가와 옆에서 동전을 집어 가고, 그다음엔 계속 달아나요(붙잡으면 1.5배로 되찾아요)
    if(f.loot > 0){ texts.push({x:f.x + .5, y:f.y - .55, v:'💰' + f.loot, t:.6, c:'#E8A317'}); let best = null, bd = dist; for(const [mx, my] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){ const nx = f.x + mx, ny = f.y + my; if(!walk(nx, ny) || foeAt(nx, ny) || (nx === run.x && ny === run.y)) continue; const d = Math.abs(run.x - nx) + Math.abs(run.y - ny); if(d > bd){ bd = d; best = [nx, ny]; } }
      if(best){ f.face = Math.sign(best[0] - f.x) || f.face; f.x = best[0]; f.y = best[1]; } return; }
    f.cd = Math.max(0, (f.cd || 0) - 1);
    if(seesMe && !save.stats.clawSeen){ save.stats.clawSeen = 1; toast('동전 집게가 옆에 오면 동전을 집어 달아나요 · 붙잡으면 1.5배로 되찾아요', true); persist(); }
    if(dist === 1 && f.cd <= 0 && run.gold > 0){ const g = Math.min(run.gold, CLAW_G + run.floor * CLAW_FL); run.gold -= g; f.loot = g; f.cd = CLAW_CD; save.stats.clawSteals = (save.stats.clawSteals || 0) + 1; save.stats.clawGold = (save.stats.clawGold || 0) + g; sfx('bump');
      texts.push({x:run.x + .5, y:run.y - .6, v:'집게! 동전 -' + g, t:.9, c:'#E8A317'}); fx.push({shot:true, x:run.x + .5, y:run.y + .5, tx:f.x + .5, ty:f.y + .5, t:.3, max:.3, c:'#FFD23F'}); log(`${J(f.name, '이', '가')} 동전 ${g}개를 집어 달아나요. 붙잡으면 되찾아요`); updateHud(); return; }
    if(dist === 1){ foeHit(f); return; }
    if(seesMe){ stepFoe(f); return; } wander(f); return; }
  if(f.ai === 'flee'){ // 도망 저금통: 나를 보면 멀어지는 쪽으로 달아나고, 본 지 PIG_T턴이 지나면 쏙 사라져요
    if(!seesMe && !f.seenT){ wander(f); return; }
    f.seenT = (f.seenT || 0) + 1; if(!save.stats.pigSeen){ save.stats.pigSeen = 1; toast(`도망 저금통이 달아나요 · ${PIG_T}턴 안에 붙잡으면 동전이 우르르! 구석으로 몰아 보세요`, true); persist(); }
    if(f.seenT >= PIG_T){ f.dead = true; f.escaped = true; save.stats.pigEscape = (save.stats.pigEscape || 0) + 1; texts.push({x:f.x + .5, y:f.y - .4, v:'쏙!', t:.8, c:'#FF7AA2'}); fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.35, max:.35, c:'#FF9DB8'}); log('도망 저금통이 벽 틈으로 쏙 사라졌어요'); return; }
    if(PIG_T - f.seenT <= 3) texts.push({x:f.x + .5, y:f.y - .55, v:'도망 ' + (PIG_T - f.seenT), t:.6, c:'#FF7AA2'});
    let best = null, bd = dist; for(const [mx, my] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){ const nx = f.x + mx, ny = f.y + my; if(!walk(nx, ny) || foeAt(nx, ny) || (nx === run.x && ny === run.y)) continue; const d = Math.abs(run.x - nx) + Math.abs(run.y - ny); if(d > bd){ bd = d; best = [nx, ny]; } }
    if(best){ f.face = Math.sign(best[0] - f.x) || f.face; f.x = best[0]; f.y = best[1]; } return; }
  if(f.ai === 'fuse'){ // 폭죽 상자: 느릿느릿 다가와 옆에 오면 심지에 불이 붙고 2턴 뒤 펑! 둘레 8칸 모두(다른 적도) 다쳐요
    if(f.fuseT > 0){ f.fuseT--; if(f.fuseT <= 0) fireBlast(f); return; }
    if(dist <= 1 || (Math.abs(dx) <= 1 && Math.abs(dy) <= 1)){ f.fuseT = 2; sfx('ui'); texts.push({x:f.x + .5, y:f.y - .4, v:'치익…', t:.8, c:'#E0352B'}); fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.35, max:.35, c:'#FF9500'});
      if(!save.stats.fireSeen){ save.stats.fireSeen = 1; toast('폭죽 상자에 불이 붙었어요 · 2턴 뒤 둘레 한 칸이 펑! 떨어지거나 적을 옆에 몰아 두세요', true); persist(); } return; }
    f.slow = !f.slow; if(f.slow) return; if(!seesMe){ wander(f); return; } stepFoe(f); return;
  }
  if(f.ai === 'oiler'){ // 기름 깡통: 두세 칸 거리를 두고 다니며 세 턴마다 둘레 3칸 안 다친 적을 기름칠해 30% 고쳐요
    if(dist === 1){ foeHit(f); return; }
    if(!seesMe && dist > 8){ wander(f); return; }
    f.cd--; if(f.cd <= 0){ let best = null, bk = 1; for(const o of foes){ if(o.dead || o === f || o.boss || o.hp >= o.max || Math.max(Math.abs(o.x - f.x), Math.abs(o.y - f.y)) > OIL_R) continue; const k = o.hp / o.max; if(k < bk){ bk = k; best = o; } }
      if(best){ const h = Math.max(2, Math.ceil(best.max * OIL_K)); best.hp = Math.min(best.max, best.hp + h); f.cd = OIL_CD; f.oiled = true; save.stats.oilHeals = (save.stats.oilHeals || 0) + 1; sfx('ui');
        texts.push({x:best.x + .5, y:best.y - .4, v:'+' + h, t:.8, c:'#34C759'}); fx.push({ring:true, x:best.x + .5, y:best.y + .5, t:.35, max:.35, c:'#F2C14E'});
        const ax = f.x + .5, ay = f.y + .5, bx = best.x + .5, by = best.y + .5; for(let i = 0; i <= 8; i++){ const k = i / 8; fx.push({x:ax + (bx - ax) * k, y:ay + (by - ay) * k - Math.sin(k * Math.PI) * .6, vx:0, vy:.3, t:.45, c:'#F2C14E', r:2.5}); }
        if(!save.stats.oilSeen){ save.stats.oilSeen = 1; toast('기름 깡통이 다친 적을 고쳐요 · 먼저 쫓아가 쓰러뜨려요', true); persist(); } return; } }
    if(dist <= 2){ let bx = f.x, by = f.y, bd = dist; for(const [mx, my] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){ const nx = f.x + mx, ny = f.y + my; if(!walk(nx, ny) || foeAt(nx, ny) || (nx === run.x && ny === run.y)) continue; const d = Math.abs(run.x - nx) + Math.abs(run.y - ny); if(d > bd){ bd = d; bx = nx; by = ny; } } f.x = bx; f.y = by; return; }
    if(dist > 4) stepFoe(f); return;
  }
  if(f.ai === 'nest'){ // 움직이지 않아요. 가까이 오면 네 턴마다 먼지 뭉치를 하나 낳아요(한 번에 셋까지)
    if(dist > 9 && !seesMe) return;
    f.cd--; if(f.cd > 0) return; f.cd = 4;
    const alive = foes.filter(o => !o.dead && o.mom === f).length; if(alive >= 3) return;
    const sp = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([ax, ay]) => [f.x + ax, f.y + ay]).filter(([x, y]) => walk(x, y) && !foeAt(x, y) && !(x === run.x && y === run.y));
    if(!sp.length) return; const [x, y] = pick(sp); const d = spawnFoe('dust', x, y, 1 + (run.floor - 1) * .05); d.mom = f; d.xp = 1; d.rx = f.x; d.ry = f.y;
    fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.35, max:.35, c:'#C9A878'}); for(let i = 0; i < 6; i++){ const a = Math.random() * TAU; fx.push({x:f.x + .5, y:f.y + .5, vx:Math.cos(a) * 2, vy:Math.sin(a) * 2, t:.5, c:'#B9AE9E', r:3}); }
    if(!save.stats.nestSeen){ save.stats.nestSeen = 1; toast('먼지 둥지가 먼지 뭉치를 낳아요 · 둥지를 먼저 부숴요', true); persist(); }
    return;
  }
  if(f.ai === 'burrow'){ // 뿅 두더지: 땅속으로 다가와 옆에서 뿅 솟아요. 솟은 바로 그 턴에 때리면 두 배, 두 턴 뒤 다시 숨어요
    if(f.under !== false){ f.under = true;
      if(dist === 1){ f.under = false; f.upT = 3; f.pop = .3; sfx('ui'); fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.3, max:.3, c:'#C98A5A'}); for(let i = 0; i < 6; i++){ const a = Math.random() * TAU; fx.push({x:f.x + .5, y:f.y + .6, vx:Math.cos(a) * 2, vy:-1.5 - Math.random() * 2, t:.5, c:'#B08A62', r:3}); }
        texts.push({x:f.x + .5, y:f.y - .3, v:'뿅!', t:.7, c:'#C98A5A'}); if(!save.stats.moleSeen){ save.stats.moleSeen = 1; toast('뿅 두더지가 솟았어요 · 솟은 바로 그 턴에 때리면 두 배 피해예요', true); persist(); } return; }
      if(!seesMe && dist > 8){ wander(f); return; } stepFoe(f); return; }
    f.upT--; if(f.upT <= 0){ f.under = true; fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.25, max:.25, c:'#8A6A4A'}); texts.push({x:f.x + .5, y:f.y - .3, v:'쏙', t:.6, c:'#8A6A4A'}); return; }
    if(dist === 1){ foeHit(f); return; } return;
  }
  if(f.ai === 'copy'){ // 따라쟁이 그림자: 내가 움직인 방향으로 똑같이 한 칸 움직여요. 벽에 막히면 그 자리에 멈춰요
    if(dist === 1){ foeHit(f); return; }
    const mv = run.lastMv; f.blocked = false; if(!mv || !seesMe) return;
    const nx = f.x + mv[0], ny = f.y + mv[1];
    if(walk(nx, ny) && !foeAt(nx, ny) && !(nx === run.x && ny === run.y)){ f.x = nx; f.y = ny; }
    else { f.blocked = true; f.bonk = .25; fx.push({ring:true, x:f.x + .5 + mv[0] * .4, y:f.y + .5 + mv[1] * .4, t:.25, max:.25, c:'#8F86C9'}); }
    if(!save.stats.shadowSeen){ save.stats.shadowSeen = 1; toast('따라쟁이 그림자는 내가 움직인 방향으로 똑같이 움직여요 · 벽에 몰아붙여 거리를 좁혀요', true); persist(); }
    return;
  }
  if(f.ai === 'glue'){ // 느릿느릿: 두 턴에 한 번 움직이고, 떠난 칸에 끈적이를 남겨요
    f.slow = !f.slow; if(f.slow && dist > 1) return;
    const ox = f.x, oy = f.y;
    if(!seesMe) wander(f); else stepFoe(f);
    if(f.x !== ox || f.y !== oy) goo.set(oy * mw + ox, 9);
    return;
  }
  if(f.ai === 'fast' || (f.ai === 'wander' && Math.random() < .5)) { if(stepFoe(f) === 'attacked') return; }
  if(f.ai === 'ranged' && seesMe && dist <= 5 && dist > 1 && (dx === 0 || dy === 0) && clearLine(f.x, f.y, run.x, run.y)){
    if(f.cd <= 0){ f.cd = 2; shoot(f); return; }
  }
  f.cd = Math.max(0, f.cd - 1);
  if(!seesMe && f.ai !== 'chase'){ wander(f); return; }
  if(!seesMe){ if(Math.random() < .4) wander(f); return; }
  stepFoe(f);
}
// 냄비뚜껑 기사: 두 턴은 뚜껑으로 막고(피해 ×0.25), 한 턴은 뚜껑을 들어 올려요(그때 맞으면 ×1.4)
const LID_BLOCK = .25, LID_OPEN = 1.4;
const CORD_R = 3, CORD_OPEN = 1.4; // 연장선 로봇: 콘센트(처음 자리)에서 3칸까지만 움직이고, 줄 끝(딱 3칸)에서 맞으면 피해 ×1.4
function cordTaut(f){ return f.hx != null && Math.max(Math.abs(f.x - f.hx), Math.abs(f.y - f.hy)) >= CORD_R; }
const VIAL_K = .4, VIAL_OPEN = 1.35; // 수평계 로봇: 같은 줄(가로로 나란히)에서 때리면 ×1.35, 아니면 ×0.4
const GAU_K = .4, GAU_OPEN = 1.35, GAU_P = .7; // 압력계 로봇: 내 체력 70% 넘으면 ×1.35, 아니면 ×0.4
function gaugeHigh(){ return run.hp > maxHp() * GAU_P; }
const RMB_K = .4, RMB_OPEN = 1.35, RMB_W = 2; // 로봇 청소기: 위아래·양옆 벽(못 가는 칸)이 2면 넘게면 ×1.35, 아니면 ×0.4
const SCF_K = .4, SCF_OPEN = 1.35; // 비계 로봇: 둘레 8칸에 다른 적이 있으면 ×0.4, 혼자면 ×1.35
function scfMates(f){ let n = 0; for(const o of foes) if(o !== f && !o.dead && Math.max(Math.abs(o.x - f.x), Math.abs(o.y - f.y)) === 1) n++; return n; }
const SUC_K = .4, SUC_OPEN = 1.35; // 흡착판 로봇: 곁 벽이 하나라도 있으면 피해 ×0.4, 벽이 하나도 없으면 ×1.35
const PLATE_K = .1, PLATE_CD = 2, PLATE_OPEN = 1.3; // 철판 로봇: 철판 낀 채 맞으면 피해 ×0.1·철판이 떨어짐(2 = 적 차례 두 번 뒤 다시 낌 → 내 다음 차례 한 번이 맨몸 ×1.3)
function lidUp(f){ return (f.gc || 0) % 3 !== 2; }
function guardTick(f, seesMe){
  f.gc = (f.gc || 0) + 1;
  if(!lidUp(f)) texts.push({x:f.x + .5, y:f.y - .6, v:'뚜껑 들썩!', t:.7, c:'#FFB800'});
  if(seesMe && !save.stats.lidSeen){ save.stats.lidSeen = 1; toast('냄비뚜껑 기사는 뚜껑을 들 때(노란 !) 때려요 · 막을 땐 거의 안 아파요', true); persist(); }
}
// 줄자 뱀: 같은 줄 2칸 안이면 한 턴 예고 뒤 줄자를 쭉 뻗어요
// 용수철 인형: 2~3칸 앞에서 움츠렸다가(빨간 칸) 다음 턴 그 칸으로 쿵 뛰어내려요. 비켜나면 헛디뎌 두 턴 어지러워요(맞으면 ×1.5)
const SPRING_R = 3, SPRING_CD = 3, SPRING_K = 1.5, SPRING_DIZZY = 2, SPRING_HIT = 1.5;
function springTurn(f, dx, dy, dist, seesMe){
  if(f.dizzy > 0){ f.dizzy--; return true; }
  if(f.tele && f.tele.type === 'spring'){
    const [tx, ty] = f.tele.cells[0]; f.tele = null; f.cd = SPRING_CD; f.pop = .35; sfx('whirl');
    fx.push({ring:true, x:tx + .5, y:ty + .5, t:.35, max:.35, c:f.col}); for(let i = 0; i < 6; i++){ const a = Math.random() * TAU; fx.push({x:tx + .5, y:ty + .6, vx:Math.cos(a) * 2.2, vy:Math.sin(a) * 1.4, t:.45, c:'#BFC4CC', r:3}); }
    if(run.x === tx && run.y === ty){
      let bx = f.x, by = f.y, bd = 99; for(const [mx, my] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){ const nx = tx + mx, ny = ty + my; if(!walk(nx, ny) || (foeAt(nx, ny) && foeAt(nx, ny) !== f)) continue; const d = Math.abs(nx - f.x) + Math.abs(ny - f.y); if(d < bd){ bd = d; bx = nx; by = ny; } }
      f.x = bx; f.y = by; shake = Math.max(shake, .3); texts.push({x:tx + .5, y:ty - .5, v:'쿵!', t:.8, c:f.col, big:true});
      hurt(Math.max(2, Math.round(f.atk * SPRING_K) + ri(0, 1) - def()), f.name); return true;
    }
    if(walk(tx, ty) && !foeAt(tx, ty)){ f.x = tx; f.y = ty; }
    f.dizzy = SPRING_DIZZY; save.stats.springDodge = (save.stats.springDodge || 0) + 1; if(save.stats.springDodge >= 10) grant('spring10');
    texts.push({x:f.x + .5, y:f.y - .5, v:'헛디뎠어요!', t:.9, c:'#FFB800'}); log(`${J(f.name, '이', '가')} 헛디뎌 어지러워요. 지금 때려요`); return true;
  }
  f.cd = Math.max(0, (f.cd || 0) - 1);
  if(dist === 1){ foeHit(f); return true; }
  const ch = Math.max(Math.abs(dx), Math.abs(dy));
  if(seesMe && f.cd <= 0 && ch >= 2 && ch <= SPRING_R){
    f.tele = {type:'spring', dir:[Math.sign(dx), Math.sign(dy)], cells:[[run.x, run.y]]}; f.face = Math.sign(dx) || f.face; sfx('warn');
    log(`${J(f.name, '이', '가')} 몸을 움츠려요. 빨간 칸에서 비켜요`);
    if(!save.stats.springSeen){ save.stats.springSeen = 1; toast('용수철 인형이 빨간 칸으로 뛰어내려요 · 비켜나면 어지러워해요', true); persist(); }
    return true;
  }
  return false;
}
function lungeTurn(f, dx, dy, dist, seesMe){
  if(f.tele){
    const t = f.tele; f.tele = null; f.cd = 3; f.lunge = .2; f.ldir = t.dir;
    const end = t.cells[t.cells.length - 1] || [f.x + t.dir[0], f.y + t.dir[1]];
    fx.push({shot:true, x:f.x + .5, y:f.y + .5, tx:end[0] + .5, ty:end[1] + .5, t:.3, max:.3, c:f.col});
    sfx('whirl');
    if(t.cells.some(([x, y]) => x === run.x && y === run.y)) hurt(Math.max(2, Math.round(f.atk * 1.4) + ri(0, 1) - def()), f.name);
    return true;
  }
  f.cd = Math.max(0, (f.cd || 0) - 1);
  if(seesMe && f.cd <= 0 && dist <= 2 && (dx === 0 || dy === 0)){
    const dir = [Math.sign(dx), Math.sign(dy)], cells = [];
    for(let i = 1; i <= 2; i++){ const x = f.x + dir[0] * i, y = f.y + dir[1] * i; if(!walk(x, y)) break; cells.push([x, y]); }
    if(cells.length){ f.tele = {type:'lunge', dir, cells}; f.face = dir[0] || f.face; sfx('warn'); log(`${J(f.name, '이', '가')} 줄자를 감고 있어요. 줄에서 비켜요`); return true; }
  }
  return false;
}
// 페인트 롤러: 같은 줄 2~5칸이면 한 턴 예고하고, 다음 턴 그 줄을 끝까지 굴러가요. 벽에 부딪히면 두 턴 어지러워요
function rollTurn(f, dx, dy, dist, seesMe){
  if(f.tele){
    const t = f.tele; f.tele = null; f.cd = 3; f.lunge = .2; f.ldir = t.dir; f.rollFx = .4;
    let hitMe = false, n = 0;
    for(const [x, y] of t.cells){ if(x === run.x && y === run.y){ hitMe = true; break; } if(foeAt(x, y)) break; f.x = x; f.y = y; n++; }
    fx.push({shot:true, x:f.rx + .5, y:f.ry + .5, tx:f.x + .5, ty:f.y + .5, t:.3, max:.3, c:f.col}); sfx('whirl');
    if(hitMe){ shake = Math.max(shake, .3); hurt(Math.max(2, Math.round(f.atk * 1.5) + ri(0, 1) - def()), f.name); log(`${J(f.name, '이', '가')} 쭉 굴러와 덮쳤어요`); }
    else { save.stats.rollDodge = (save.stats.rollDodge || 0) + 1; if(save.stats.rollDodge >= 8) grant('rollDodge8'); texts.push({x:run.x + .5, y:run.y, v:'휙 피했어요!', t:.9, c:'#34C759'});
      const nx = f.x + t.dir[0], ny = f.y + t.dir[1]; if(!walk(nx, ny)){ f.held = 2; f.dizzy = 1; shake = Math.max(shake, .2); sfx('bump'); texts.push({x:f.x + .5, y:f.y - .2, v:'쾅! 어지러워요', t:1, c:'#FFB800'}); for(let i = 0; i < 8; i++){ const a = Math.random() * TAU; fx.push({x:f.x + .5 + t.dir[0] * .4, y:f.y + .5 + t.dir[1] * .4, vx:Math.cos(a) * 2.4, vy:Math.sin(a) * 2.4, t:.5, c:i % 2 ? '#FF7A9A' : '#FFD23F', r:3}); } } }
    persist(); return true;
  }
  if(f.dizzy && !(f.held > 0)) f.dizzy = 0;
  f.cd = Math.max(0, (f.cd || 0) - 1);
  if(seesMe && f.cd <= 0 && dist >= 2 && dist <= 5 && (dx === 0 || dy === 0) && clearLine(f.x, f.y, run.x, run.y)){
    const dir = [Math.sign(dx), Math.sign(dy)], cells = [];
    for(let i = 1; i <= 8; i++){ const x = f.x + dir[0] * i, y = f.y + dir[1] * i; if(!walk(x, y)) break; cells.push([x, y]); }
    f.tele = {type:'roll', dir, cells}; f.face = dir[0] || f.face; sfx('warn');
    log(`${J(f.name, '이', '가')} 몸을 웅크렸어요. 빨간 줄에서 비켜요`);
    if(!save.stats.rollSeen){ save.stats.rollSeen = 1; toast('페인트 롤러! 빨간 줄을 끝까지 굴러가요. 옆으로 비키면 벽에 부딪혀 어지러워해요', true); persist(); }
    return true;
  }
  return false;
}
// 자석 로봇: 같은 줄 2~5칸이면 한 턴 자석을 켜고, 다음 턴 그 줄에 있으면 바로 앞까지 끌어당겨 때려요
const BW_PUSH = 2, BW_SLAM = 1.4; // 풀무 로봇: 2칸 밀기, 막힌 칸마다 공격 ×1.4
const GRIP_CD = 2; // C클램프 로봇: 풀려난 뒤 2턴 동안은 다시 물지 않아요
function pullTurn(f, dx, dy, dist, seesMe){
  if(f.tele){
    const t = f.tele; f.tele = null; f.cd = 3; f.lunge = .2; f.ldir = t.dir; f.pullFx = .45;
    const ex = run.x - f.x, ey = run.y - f.y, inLine = (ex === 0 || ey === 0) && Math.sign(ex) === t.dir[0] && Math.sign(ey) === t.dir[1] && Math.abs(ex) + Math.abs(ey) <= 6 && clearLine(f.x, f.y, run.x, run.y);
    fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.4, max:.4, c:f.col});
    if(inLine){
      const ox = run.x, oy = run.y; run.x = f.x + t.dir[0]; run.y = f.y + t.dir[1];
      fx.push({shot:true, x:ox + .5, y:oy + .5, tx:run.x + .5, ty:run.y + .5, t:.35, max:.35, c:'#5B8DEF'});
      for(let i = 0; i < 6; i++) fx.push({x:ox + .5, y:oy + .5, vx:(f.x - ox) * 1.6 + (Math.random() - .5) * 2, vy:(f.y - oy) * 1.6 + (Math.random() - .5) * 2, t:.35, c:i % 2 ? '#E8456B' : '#5B8DEF', r:2.5});
      sfx('whirl'); shake = Math.max(shake, .3);
      log(`${J(f.name, '이', '가')} 철컥! 앞으로 끌어당겼어요`);
      hurt(Math.max(2, Math.round(f.atk * 1.2) + ri(0, 1) - def()), f.name);
      save.stats.magnetPulled = (save.stats.magnetPulled || 0) + 1;
      if(state === 'play'){ const it = itemAt(run.x, run.y); if(it) pickUp(it); if(goo.has(run.y * mw + run.x)) run.stuck = 1; }
    } else {
      sfx('bump'); texts.push({x:run.x + .5, y:run.y, v:'안 끌려갔어요!', t:1, c:'#34C759'});
      save.stats.magnetDodge = (save.stats.magnetDodge || 0) + 1; if(save.stats.magnetDodge >= 5) grant('magnet5'); persist();
    }
    return true;
  }
  f.cd = Math.max(0, (f.cd || 0) - 1);
  if(seesMe && f.cd <= 0 && dist >= 2 && dist <= 5 && (dx === 0 || dy === 0) && clearLine(f.x, f.y, run.x, run.y)){
    const dir = [Math.sign(dx), Math.sign(dy)], cells = [];
    for(let i = 1; i <= 6; i++){ const x = f.x + dir[0] * i, y = f.y + dir[1] * i; if(!walk(x, y)) break; cells.push([x, y]); }
    f.tele = {type:'pull', dir, cells}; f.face = dir[0] || f.face; sfx('warn');
    log(`${J(f.name, '이', '가')} 자석을 켰어요. 줄에서 옆으로 비켜요`);
    if(!save.stats.magnetSeen){ save.stats.magnetSeen = 1; toast('자석 로봇! 빨간 줄에 서 있으면 끌려가요. 옆 칸으로 비켜요', true); persist(); }
    return true;
  }
  return false;
}
function stepFoe(f){
  const dx = run.x - f.x, dy = run.y - f.y;
  if(Math.abs(dx) + Math.abs(dy) === 1){ foeHit(f); return 'attacked'; }
  const opts = [];
  if(dx) opts.push([Math.sign(dx), 0]); if(dy) opts.push([0, Math.sign(dy)]);
  if(Math.abs(dy) > Math.abs(dx)) opts.reverse();
  opts.push([Math.sign(dy) || 1, 0], [0, Math.sign(dx) || 1]);
  for(const [mx, my] of opts){
    const nx = f.x + mx, ny = f.y + my;
    if((f.ghost ? inMap(nx, ny) && (walk(nx, ny) || Math.random() < .4) : walk(nx, ny)) && !foeAt(nx, ny) && !(nx === run.x && ny === run.y)){ f.x = nx; f.y = ny; return 'moved'; }
  }
}
function wander(f){ const [mx, my] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]); const nx = f.x + mx, ny = f.y + my; if(walk(nx, ny) && !foeAt(nx, ny) && !(nx === run.x && ny === run.y)){ f.x = nx; f.y = ny; } }
function clearLine(x1, y1, x2, y2){ const sx = Math.sign(x2 - x1), sy = Math.sign(y2 - y1); let x = x1 + sx, y = y1 + sy; while(x !== x2 || y !== y2){ if(!walk(x, y) || foeAt(x, y)) return false; x += sx; y += sy; } return true; }
function shoot(f){
  sfx('shoot');
  fx.push({shot:true, x:f.x + .5, y:f.y + .5, tx:run.x + .5, ty:run.y + .5, t:.25, max:.25, c:f.col});
  hurt(Math.max(1, Math.round(f.atk * .8) + ri(0, 1) - def()), f.name);
}
function foeHit(f){ if(f.filed){ save.stats.fileBlunts = (save.stats.fileBlunts || 0) + 1; } if(charmIs('ledger') && !f.ledger){ f.ledger = 1; save.stats.ledgerTags = (save.stats.ledgerTags || 0) + 1; texts.push({x:f.x + .5, y:f.y - .55, v:'장부에 적음 ✎', t:.8, c:CHARMS.ledger.col}); } f.lunge = .12; f.ldir = [Math.sign(run.x - f.x), Math.sign(run.y - f.y)]; const hk = f.honed ? HONE_K : 1; if(f.honed){ f.honed = 0; save.stats.honeHits = (save.stats.honeHits || 0) + 1; texts.push({x:run.x + .5, y:run.y - .8, v:'날 선 일격!', t:.8, c:'#6C7A89'}); } hurt(Math.max(1, Math.round((f.atk + ri(0, 2)) * (f.rage > 0 ? RING_RAGE_K : 1) * hk) - def()), f.name);
  if(charmIs('thorn') && state === 'play' && !f.dead){ const d = 3 + Math.floor(run.floor / 2); f.hp -= d; f.flash = .15; texts.push({x:f.x + (f.boss ? 1 : .5), y:f.y - .2, v:'따끔 ' + d, t:.8, c:CHARMS.thorn.col}); fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.25, max:.25, c:CHARMS.thorn.col});
    if(f.hp <= 0){ killFoe(f); save.stats.thornKills = (save.stats.thornKills || 0) + 1; if(save.stats.thornKills >= 10) grant('thorn10'); } } }
const GUARD_T = 20, CLOCK_T = 4;
const WH_N = 8, WH_R = 3; // 현장 호루라기: 8턴마다 둘레 3칸 적 한 턴 멈춤
const MIRR_BACK = .5, MIRR_DULL = 1.3; // 번쩍 손거울: 한 턴씩 번쩍·흐림이 바뀌어요. 번쩍일 때 때리면 피해 절반이 나에게 되돌아오고, 흐릴 때 때리면 1.3배
const RT_ADD = 2, RT_MAX = 4; // 라쳇 렌치 로봇: 곁에서 연달아 칠 때마다 공격 +2(최대 4번 조여 +8), 곁을 벗어나면 풀림
const PLB_CD = 3, PLB_K = 1.4; // 다림추 로봇: 한 턴 예고 → 다음 턴 내 자리 + 가던 방향 앞 칸에 추 1.4배
function plbCells(){ const c = [[run.x, run.y]], lm = run.lastMv; if(lm && walk(run.x + lm[0], run.y + lm[1])) c.push([run.x + lm[0], run.y + lm[1]]); return c; }
const BRACE_R = 2, BRACE_K = .4; // 버팀목 받침대: 체비셰프 2칸 안 다른 적(보스 포함)이 받는 피해 -40%(최소 1)
function braceOf(f){ return foes.find(o => o !== f && !o.dead && o.kind === 'brace' && Math.max(Math.abs(o.x - f.x), Math.abs(o.y - f.y)) <= BRACE_R) || null; }
const PAN_R = 3, PAN_HP = 5, PAN_ATK = 1, PAN_MAX = 4; // 쓰레받기 로봇: 3칸 안에서 다른 적(보스 빼고)이 쓰러질 때마다 최대·지금 체력 +5, 공격 +1 (최대 4번)
function panScoop(dead){ for(const o of foes){ if(o === dead || o.dead || o.kind !== 'dustpan' || (o.panN || 0) >= PAN_MAX) continue; if(Math.max(Math.abs(o.x - dead.x), Math.abs(o.y - dead.y)) > PAN_R) continue;
    o.panN = (o.panN || 0) + 1; o.max += PAN_HP; o.hp += PAN_HP; o.atk += PAN_ATK; o.zap = .4; o.sleep = false; save.stats.panScoops = (save.stats.panScoops || 0) + 1;
    texts.push({x:o.x + .5, y:o.y - .55, v:'쓱싹 +' + PAN_HP + ' (' + o.panN + '/' + PAN_MAX + ')', t:.9, c:'#2FB5A0'}); for(let i = 0; i < 6; i++){ const k = i / 5; fx.push({x:dead.x + .5 + (o.x - dead.x) * k, y:dead.y + .5 + (o.y - dead.y) * k, vx:0, vy:-.3, t:.45, c:i % 2 ? '#A88A64' : '#C7B98E', r:2.5}); }
    if(!save.stats.dustpanSeen){ save.stats.dustpanSeen = 1; toast('쓰레받기 로봇이 부스러기를 쓸어 담아 커졌어요 · 3칸 안 처치마다 체력 +5·공격 +1, 먼저 부숴요', true); persist(); } } }
const HONE_R = 4, HONE_CD = 3, HONE_K = 1.5; // 숫돌 로봇: 3턴마다 4칸 안 다른 적(보스 빼고) 하나의 날을 갈아, 그 적의 다음 몸통 공격 ×1.5
const MEND_R = 4, MEND_HP = 4, MEND_CD = 2; // 수리 공구함: 4칸 안에서 가장 많이 다친 적(보스 빼고)을 2턴마다 4씩 고쳐요
const FOG_T = 4, FOG_R = 3, FOG_NEAR = 3, FOG_CD = 7; // 연기 깡통: 3칸 안에서 나를 보면 칙! 4턴 동안 내 시야 -3(최소 2), 7턴마다
const CONE_CD = 3, CONE_K = 1.3; // 페인트 분무기: 한 턴 부채꼴 예고 → 다음 턴 내 쪽 앞 1칸 + 2·3칸째 폭 3칸(벽 뒤는 안 닿아요) 물감 1.3배
function coneCells(f, dx, dy){ const hz = Math.abs(dx) >= Math.abs(dy), ux = hz ? Math.sign(dx) || 1 : 0, uy = hz ? 0 : Math.sign(dy) || 1, px = uy ? 1 : 0, py = ux ? 1 : 0, out = [];
  for(let d = 1; d <= 3; d++){ const cx = f.x + ux * d, cy = f.y + uy * d; if(!walk(cx, cy)) break; for(const w of (d === 1 ? [0] : [-1, 0, 1])){ const x = cx + px * w, y = cy + py * w; if(walk(x, y)) out.push([x, y]); } }
  return out; }
const GRD_CD = 3, GRD_K = 1.3; // 그라인더: 한 턴 고리 예고 → 다음 턴 체비셰프 거리 딱 2칸(벽이 아닌 칸) 불티 1.3배
function grdCells(f){ const out = []; for(let dy = -2; dy <= 2; dy++) for(let dx = -2; dx <= 2; dx++){ if(Math.max(Math.abs(dx), Math.abs(dy)) !== 2) continue; const x = f.x + dx, y = f.y + dy; if(walk(x, y)) out.push([x, y]); } return out; }
const TAK_CD = 3, TAK_K = 1.3, TAK_R = 2; // 타카 총: 한 턴 엑스 자 예고 → 다음 턴 대각선 2칸(벽 전) 철심 1.3배
function takCells(f){ const out = []; for(const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) for(let i = 1; i <= TAK_R; i++){ const x = f.x + dx * i, y = f.y + dy * i; if(!walk(x, y)) break; out.push([x, y]); } return out; }
const TCH_CD = 3, TCH_K = 1.3, TCH_R = 2; // 용접 토치: 한 턴 십자 예고 → 다음 턴 자기 둘레 가로·세로 2칸(벽 전) 불꽃 1.3배
function tchCells(f){ const out = []; for(const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for(let i = 1; i <= TCH_R; i++){ const x = f.x + dx * i, y = f.y + dy * i; if(!walk(x, y)) break; out.push([x, y]); } return out; }
const LZ_CD = 3, LZ_K = 1.4, LZ_MAX = 9; // 레이저 수평기: 한 턴 빨간 줄 예고 → 다음 턴 가로·세로 줄 끝(벽 전, 최대 9칸)까지 1.4배 레이저
function lzSpan(f, ax){ const h = ax === 'h'; let a = h ? f.x : f.y, b = a;
  for(let i = 1; i <= LZ_MAX; i++){ const x = h ? f.x - i : f.x, y = h ? f.y : f.y - i; if(!walk(x, y)) break; a = h ? x : y; }
  for(let i = 1; i <= LZ_MAX; i++){ const x = h ? f.x + i : f.x, y = h ? f.y : f.y + i; if(!walk(x, y)) break; b = h ? x : y; }
  return [a, b]; }
const MAL_CD = 3, MAL_K = 1.3, MAL_PUSH = 2, MAL_SLAM = .6; // 고무망치 로봇: 옆에서 한 턴 망치를 들고, 다음 턴 그대로 옆이면 1.3배로 쾅! 2칸 날려 벽·적에 부딪히면 0.6배 더
const SWAP_CD = 5, SWAP_MIN = 3, SWAP_MAX = 7; // 뒤바뀜 요술 상자: 5턴마다, 3~7칸 거리에서 한 턴 예고 뒤 나와 자리를 바꿔요
const CLAW_G = 8, CLAW_FL = 2, CLAW_BACK = 1.5, CLAW_CD = 2; // 동전 집게: 옆에 오면 동전 8+층×2개를 집어 달아나요, 붙잡으면 1.5배로 되찾아요
const PIG_T = 10, PIG_GOLD = 14; // 도망 저금통: 나를 본 지 10턴이면 사라져요, 잡으면 동전 14+층×3
const RING_T = 5, RING_R = 6, RING_RAGE = 3, RING_RAGE_K = 1.3; // 자명종 로봇: 5턴 째깍, 6칸 안 적 깨우고 3턴 화남(공격 ×1.3)
function ringAlarm(f){
  f.rang = true; let n = 0; sfx('warn'); shake = Math.max(shake, .25);
  for(const o of foes){ if(o.dead || o.boss || o === f || Math.max(Math.abs(o.x - f.x), Math.abs(o.y - f.y)) > RING_R) continue; o.sleep = false; o.rage = RING_RAGE; n++; texts.push({x:o.x + .5, y:o.y - .5, v:'화났어요!', t:.8, c:'#E0352B'}); }
  for(let i = 0; i < 3; i++) fx.push({ring:true, x:f.x + .5, y:f.y + .5, t:.3 + i * .12, max:.3 + i * .12, c:'#E8A317'});
  texts.push({x:f.x + .5, y:f.y - .7, v:'따르릉!', t:1, c:'#E8A317', big:true}); save.stats.ringRings = (save.stats.ringRings || 0) + 1;
  log(n ? `자명종이 울려 적 ${n}마리가 깨어나 화가 났어요` : '자명종이 따르릉 울렸어요');
}
const LOCK_N = 5, LOCK_FAST = 30; // 잠긴 공구 상자: 적 5마리 쓰러뜨리면 열림, 30턴 안이면 빠른 열기
const BATT_MAX = 3, BATT_K = .5; // 보조 배터리: 쉬면 1칸, 최대 3칸, 칸마다 +50%
const DRILL_K = .6, LEVEL_K = 1.35; // 수평계: 체력 꽉 찼을 때 피해 ×1.35
const OIL_R = 3, OIL_K = .3, OIL_CD = 3; // 기름 깡통: 3칸 안, 30% 고침, 3턴마다
function hurt(d, who){
  if(setBrand() === 'paint' && Math.random() < .2){ texts.push({x:run.x + .5, y:run.y, v:'흘림!', t:.8, c:BRANDS.paint.col}); fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.3, max:.3, c:BRANDS.paint.col}); sfx('ui'); return; }
  if(d > 0 && charmIs('helmet') && !run.helmetUsed){ run.helmetUsed = true; save.stats.helmetBlocks = (save.stats.helmetBlocks || 0) + 1; if(save.stats.helmetBlocks >= 10) grant('helmet10'); if(d >= 8) grant('helmetBig');
    texts.push({x:run.x + .5, y:run.y - .5, v:'안전모 팅! -' + d, t:1, c:CHARMS.helmet.col}); fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.4, max:.4, c:CHARMS.helmet.col}); sfx('ui'); log('노란 안전모가 피해를 막았어요 · 이번 층엔 더 없어요'); return; }
  if(d > 0 && charmIs('lube') && Math.random() < LUBE_P){ run.lubeGo = true; save.stats.lubeDodge = (save.stats.lubeDodge || 0) + 1; if(save.stats.lubeDodge >= 30) grant('lube30');
    texts.push({x:run.x + .5, y:run.y - .6, v:'미끌! 피했어요', t:.9, c:CHARMS.lube.col}); fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.35, max:.35, c:CHARMS.lube.col}); sfx('ui'); return; }
  if(d > 0 && run.tarpN > 0){ const cut = Math.max(1, Math.round(d * TARP_K)); d = Math.max(0, d - cut); run.tarpN--; save.stats.tarpHits = (save.stats.tarpHits || 0) + 1; save.stats.tarpBlock = (save.stats.tarpBlock || 0) + cut; if(cut >= TARP_BIG) grant('tarpBig');
    texts.push({x:run.x + .5, y:run.y - .7, v:'⛺ 방수포 -' + cut, t:.9, c:'#1C7ED6'}); fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.35, max:.35, c:'#4DABF7'}); if(!run.tarpN) log('방수포가 다 해졌어요'); if(!d) return; }
  if(d > 1 && charmIs('knee')){ const n = kneeMob(); if(n >= 2){ const cut = Math.max(1, Math.round(d * (n >= 3 ? KNEE_K3 : KNEE_K2))); d -= cut; save.stats.kneeBlock = (save.stats.kneeBlock || 0) + cut; if(save.stats.kneeBlock >= 60) grant('knee60'); if(n >= 3){ save.stats.kneeMob = (save.stats.kneeMob || 0) + 1; if(save.stats.kneeMob >= 15) grant('kneeMob'); }
    texts.push({x:run.x + .5, y:run.y - .85, v:`🦵 -${cut}`, t:.9, c:CHARMS.knee.col}); fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.3, max:.3, c:CHARMS.knee.col}); } }
  if(d > 1 && charmIs('wallet') && run.gold >= WAL_COST){ const cut = Math.min(Math.floor(d / 2), Math.floor(run.gold / WAL_COST)); if(cut > 0){ d -= cut; run.gold -= cut * WAL_COST; save.stats.walletBlock = (save.stats.walletBlock || 0) + cut; save.stats.walletGold = (save.stats.walletGold || 0) + cut * WAL_COST; if(save.stats.walletBlock >= 60) grant('wallet60'); if(cut >= 6) grant('walletBig');
    texts.push({x:run.x + .5, y:run.y - .75, v:`💰 -${cut * WAL_COST} 막음 ${cut}`, t:.9, c:CHARMS.wallet.col}); fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.3, max:.3, c:CHARMS.wallet.col}); sfx('gold'); } }
  if(run.hp - d <= 0 && run.hp > 1 && charmIs('plaster') && !run.plasterUsed){ run.plasterUsed = true; d = run.hp - 1; save.stats.plasterSaves = (save.stats.plasterSaves || 0) + 1; if(save.stats.plasterSaves >= 3) grant('plaster3');
    texts.push({x:run.x + .5, y:run.y - .5, v:'반창고!', t:1.1, c:CHARMS.plaster.col}); fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.5, max:.5, c:CHARMS.plaster.col}); log('반창고 뭉치 덕분에 체력 1로 버텼어요 · 이번 층엔 더 없어요'); }
  if(run.guardT > 0 && d > 1){ const bl = Math.floor(d / 2); d -= bl; save.stats.guardBlock = (save.stats.guardBlock || 0) + bl; if(save.stats.guardBlock >= 100) grant('guard100');
    texts.push({x:run.x + .5, y:run.y - .45, v:'가호 -' + bl, t:.9, c:'#C99A12'}); fx.push({ring:true, x:run.x + .5, y:run.y + .5, t:.3, max:.3, c:'#E8B931'}); }
  run.hp -= d; shake = Math.max(shake, .2); hurtFlash = .25;
  if(d > 0 && charmIs('goggles') && !run.gogArm){ run.gogArm = true; texts.push({x:run.x + .5, y:run.y - 1, v:'🥽 다음 한 방 +40%', t:.8, c:CHARMS.goggles.col}); }
  texts.push({x:run.x + .5, y:run.y, v:d, t:.8, c:'#E0352B'});
  sfx('hurt'); vib(30);
  if(run.hp <= 0){ run.hp = 0; die(who); }
}
let hurtFlash = 0;
function drawGoo(ox, oy, t){
  for(const [k, v] of goo){
    const x = k % mw, y = (k / mw) | 0; if(!vis[k]) continue;
    const cx = ox + (x + .5) * TS, cy = oy + (y + .55) * TS, a = Math.min(1, v / 4);
    ctx.fillStyle = `rgba(232,214,160,${.55 * a})`; ctx.beginPath();
    for(let i = 0; i < 10; i++){ const an = i / 10 * TAU, r = TS * (.34 + hash2(x + i, y, 3) * .1); ctx.lineTo(cx + Math.cos(an) * r, cy + Math.sin(an) * r * .6); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${.6 * a})`; ctx.beginPath(); ctx.ellipse(cx - TS * .1, cy - TS * .06, TS * .08, TS * .04, -.3, 0, TAU); ctx.fill();
    ctx.fillStyle = `rgba(200,178,120,${.5 * a})`; for(let i = 0; i < 3; i++){ const bx = cx + (hash2(x, y, i) - .5) * TS * .5, by = cy + (hash2(y, x, i) - .5) * TS * .25, br = TS * (.03 + .02 * Math.sin(t * 3 + i + x)); ctx.beginPath(); ctx.arc(bx, by, Math.max(1, br), 0, TAU); ctx.fill(); }
  }
}
// 보스 필살기: 두 턴 동안 예고해요. 피할 길이 늘 있어요
function bossSig(f, k){
  const W = (x, y) => walk(x, y) && !bossCovers(f, x, y), cells = [], R = 7, px = run.x, py = run.y;
  const box = fn => { for(let y = py - R; y <= py + R; y++) for(let x = px - R; x <= px + R; x++) if(W(x, y) && fn(x, y)) cells.push([x, y]); };
  if(k === 0){ box((x, y) => (x + y + px + py) % 2 === 0 && Math.abs(x - px) + Math.abs(y - py) <= 6); return {name:'먼지 폭풍', tip:'바둑판 칸을 한 칸 비켜요', cells, mul:1.3}; }
  if(k === 1){ const cx = f.x + .5, cy = f.y + .5; for(let y = f.y - 6; y <= f.y + 7; y++) for(let x = f.x - 6; x <= f.x + 7; x++){ const d = Math.max(Math.abs(x - cx), Math.abs(y - cy)); if(W(x, y) && d >= 2 && d <= 4.5) cells.push([x, y]); } return {name:'톱날 회전', tip:'보스 바로 옆이나 멀리 떨어져요', cells, mul:1.5}; }
  if(k === 2){ box((x, y) => (x === px && y === py) || Math.random() < .45); return {name:'타일 낙하', tip:'빨간 칸이 없는 곳으로 가요', cells, mul:1.5}; }
  if(k === 3){ const a = Math.random() * TAU, sx = Math.round(px + Math.cos(a) * 2), sy = Math.round(py + Math.sin(a) * 2), safe = [];
    for(let y = sy - 1; y <= sy + 1; y++) for(let x = sx - 1; x <= sx + 1; x++) if(walk(x, y)) safe.push([x, y]);
    if(!safe.length) safe.push([px, py]);
    for(let y = 0; y < mh; y++) for(let x = 0; x < mw; x++) if(W(x, y) && !safe.some(([a2, b2]) => a2 === x && b2 === y)) cells.push([x, y]);
    return {name:'물감 홍수', tip:'초록 칸으로 피해요', cells, safe, mul:1.6}; }
  if(k === 4){ for(let y = 0; y < mh; y++) for(let x = 0; x < mw; x++) if(W(x, y) && ((y - py + 99) % 3 === 0 || (x - px + 99) % 3 === 0)) cells.push([x, y]); return {name:'과부하 레이저', tip:'선 사이 빈칸으로 가요', cells, mul:1.6}; }
  return null;
}
function bossTurn(f){
  // 2×2 보스. 예고한 공격을 다음 턴에 실행해요
  const cx = f.x + .5, cy = f.y + .5, dx = run.x - cx, dy = run.y - cy, dist = Math.max(Math.abs(dx), Math.abs(dy));
  const hpR = f.hp / f.max; if(hpR < .5 && !f.phase){ f.phase = 1; toast(`${J(f.name, '이', '가')} 화가 났어요`, true); sfx('boss'); shake = .6; for(let i = 0; i < 3; i++) fx.push({ring:true, x:f.x + 1, y:f.y + 1, t:.5 + i * .15, max:.5 + i * .15, c:'#E0352B'}); fx.push({star:true, x:f.x + 1, y:f.y + .6, t:.4, max:.4, c:'#FF5A4A', s:2.2}); }
  if(f.tele){
    if(f.tele.wait > 0){ f.tele.wait--; return; }
    const t = f.tele; f.tele = null;
    if(t.type === 'sig'){ // 필살기
      shake = .7; sfx('bomb'); for(const [x, y] of t.cells) if(Math.random() < .35) fx.push({ring:true, x:x + .5, y:y + .5, t:.4, max:.4, c:f.col});
      fx.push({ring:true, x:f.x + 1, y:f.y + 1, t:.6, max:.6, c:'#FFD23F'});
      if(t.cells.some(([x, y]) => x === run.x && y === run.y)) hurt(Math.max(3, Math.round(f.atk * t.mul) - def()), f.name);
      else { save.stats.sigDodge = (save.stats.sigDodge || 0) + 1; texts.push({x:run.x + .5, y:run.y, v:'완벽히 피했어요!', t:1.1, c:'#34C759'}); sfx('gold'); if(save.stats.sigDodge >= 3) grant('sigdodge'); persist(); }
      return;
    }
    if(t.type === 'slam'){ shake = .5; sfx('bomb'); for(const [x, y] of t.cells) fx.push({ring:true, x:x + .5, y:y + .5, t:.35, max:.35, c:f.col}); if(t.cells.some(([x, y]) => x === run.x && y === run.y)) hurt(Math.max(2, Math.round(f.atk * 1.4) - def()), f.name); }
    if(t.type === 'charge'){ // 한 줄로 돌진
      let steps = 0; const [mx, my] = t.dir;
      while(steps < 8){ const nx = f.x + mx, ny = f.y + my; if(!walk(nx, ny) || !walk(nx + 1, ny) || !walk(nx, ny + 1) || !walk(nx + 1, ny + 1)) break; f.x = nx; f.y = ny; steps++; if(bossCovers(f, run.x, run.y)){ hurt(Math.max(2, Math.round(f.atk * 1.6) - def()), f.name); const px = run.x + mx, py = run.y + my; if(walk(px, py) && !foeAt(px, py)){ run.x = px; run.y = py; } break; } }
      shake = .4; sfx('hit');
    }
    if(t.type === 'spray'){ for(const [x, y] of t.cells){ fx.push({ring:true, x:x + .5, y:y + .5, t:.3, max:.3, c:f.col}); } if(t.cells.some(([x, y]) => x === run.x && y === run.y)) hurt(Math.max(2, Math.round(f.atk * 1.2) - def()), f.name); }
    return;
  }
  f.cd--;
  const adj = run.x >= f.x - 1 && run.x <= f.x + 2 && run.y >= f.y - 1 && run.y <= f.y + 2 && !bossCovers(f, run.x, run.y);
  const kindIdx = ['dustking', 'sawbot', 'golem', 'octo', 'mainbot'].indexOf(f.kind);
  if(f.cd <= 0 && f.phase && (f.sigN = (f.sigN || 0) + 1) % 2 === 1){ // 화난 뒤 두 번에 한 번은 필살기
    f.cd = 4; const sig = bossSig(f, kindIdx);
    if(sig){ f.tele = Object.assign({type:'sig', wait:1}, sig); sfx('boss'); shake = Math.max(shake, .4); toast(`${sig.name} · ${sig.tip}`, true); log(`${f.name}의 필살기 ${sig.name}! 두 턴 뒤에 터져요`); fx.push({star:true, x:f.x + 1, y:f.y + .6, t:.5, max:.5, c:f.col, s:2.4}); return; }
  }
  if(f.cd <= 0){
    f.cd = f.phase ? 3 : 4;
    const pat = (f.pat = ((f.pat || 0) + 1)) % 3;
    const minions = foes.filter(o => !o.dead && !o.boss).length;
    if((kindIdx === 0 || (kindIdx === 4 && pat === 0)) && minions >= 5){ f.cd = 2; }
    else if(kindIdx === 0 || (kindIdx === 4 && pat === 0)){ // 소환
      const n = Math.min(5 - minions, f.phase ? 3 : 2), kinds = kindIdx === 4 ? ['robo', 'spark'] : ['dust', 'moth'];
      for(let i = 0; i < n; i++){ const x = f.x + ri(-2, 3), y = f.y + ri(-2, 3); if(walk(x, y) && !foeAt(x, y) && !(x === run.x && y === run.y)) spawnFoe(pick(kinds), x, y, 1 + (run.floor - 1) * .09); }
      log(`${J(f.name, '이', '가')} 부하를 불렀어요`); return;
    }
    if(kindIdx === 1 || (kindIdx === 4 && pat === 1)){ // 돌진 예고
      const dir = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy) || 1];
      const cells = []; for(let i = 1; i <= 8; i++) for(const [ox, oy] of [[0, 0], [1, 0], [0, 1], [1, 1]]){ const x = f.x + ox + dir[0] * i, y = f.y + oy + dir[1] * i; if(walk(x, y)) cells.push([x, y]); }
      f.tele = {type:'charge', dir, cells}; sfx('warn'); log(`${J(f.name, '이', '가')} 돌진하려 해요. 옆으로 피해요`); return;
    }
    if(kindIdx === 2 || (kindIdx === 4 && pat === 2)){ // 내려찍기 (주변 2칸)
      const cells = []; for(let y = f.y - 2; y <= f.y + 3; y++) for(let x = f.x - 2; x <= f.x + 3; x++) if(walk(x, y) && !bossCovers(f, x, y)) cells.push([x, y]);
      f.tele = {type:'slam', cells}; sfx('warn'); log(`${J(f.name, '이', '가')} 바닥을 내려찍으려 해요. 멀리 떨어져요`); return;
    }
    if(kindIdx === 3){ // 십자 물감
      const cells = []; for(let i = -9; i <= 9; i++) for(const o of [0, 1]){ if(walk(f.x + i, f.y + o)) cells.push([f.x + i, f.y + o]); if(walk(f.x + o, f.y + i)) cells.push([f.x + o, f.y + i]); }
      if(f.phase) for(let i = -6; i <= 6; i++){ if(walk(f.x + i, f.y + i)) cells.push([f.x + i, f.y + i]); if(walk(f.x + 1 + i, f.y - i)) cells.push([f.x + 1 + i, f.y - i]); }
      f.tele = {type:'spray', cells}; log(`${J(f.name, '이', '가')} 물감을 뿜으려 해요. 줄에서 벗어나요`); return;
    }
  }
  if(adj){ f.lunge = .15; f.ldir = [Math.sign(dx), Math.sign(dy)]; hurt(Math.max(1, f.atk + ri(0, 3) - def()), f.name); return; }
  // 다가가기
  const mx = Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
  for(const [ox, oy] of [mx, [mx[1], mx[0]]]){
    const nx = f.x + ox, ny = f.y + oy;
    if(walk(nx, ny) && walk(nx + 1, ny) && walk(nx, ny + 1) && walk(nx + 1, ny + 1) && !bossCoversAt(nx, ny, run.x, run.y)){ f.x = nx; f.y = ny; return; }
  }
}
function bossCoversAt(bx, by, x, y){ return x >= bx && x <= bx + 1 && y >= by && y <= by + 1; }

/* ───────── 아이템 ───────── */
function useItem(i){
  const it = run.bag[i]; if(!it) return;
  if(it.k === 'charm'){ const old = run.charm; run.charm = it.it.charm; if(old) run.bag[i] = {k:'charm', it:{charm:old, name:CHARMS[old].name}}; else run.bag.splice(i, 1); log(`${J(CHARMS[run.charm].name, '을', '를')} 찼어요`); sfx('pick'); grant('charm'); save.stats.charms = save.stats.charms || {}; save.stats.charms[run.charm] = 1; if(Object.keys(save.stats.charms).length >= 5) grant('charm5'); if(Object.keys(save.stats.charms).length >= 8) grant('charmAll'); if(run.charm === 'compass') revealCompass(); computeVis(); updateHud(); return; }
  if(it.k === 'weapon'){ const old = run.weapon; run.weapon = it.it; run.bag[i] = {k:'weapon', it:old}; log(`${J(itemName({it:run.weapon}), '을', '를')} 들었어요`); sfx('pick'); checkSet(); }
  else if(it.k === 'armor'){ const old = run.armor; run.armor = it.it; run.bag[i] = {k:'armor', it:old}; log(`${J(itemName({it:run.armor}), '을', '를')} 입었어요`); sfx('pick'); checkSet(); }
  else {
    run.bag.splice(i, 1);
    if(it.k === 'band'){ heal(12 + Math.floor(run.floor / 2)); }
    else if(it.k === 'coffee'){ heal(9999); }
    else if(it.k === 'glue'){ let n = 0; for(const f of foes) if(!f.dead && Math.abs(f.x - run.x) <= 3 && Math.abs(f.y - run.y) <= 3){ f.held = 3; n++; } log(n ? `${n}마리를 붙잡았어요` : '주변에 적이 없어요'); sfx('ui'); }
    else if(it.k === 'tape'){ seen.fill(1); log('지도를 모두 그렸어요'); sfx('pick'); }
    else if(it.k === 'bomb'){
      let n = 0; sfx('bomb'); shake = .5;
      for(let y = run.y - 2; y <= run.y + 2; y++) for(let x = run.x - 2; x <= run.x + 2; x++) fx.push({ring:true, x:x + .5, y:y + .5, t:.35, max:.35, c:'#FF5A7A'});
      for(const f of foes.slice()) if(!f.dead && (Math.abs(f.x - run.x) <= 2 && Math.abs(f.y - run.y) <= 2 || (f.boss && Math.abs(f.x + .5 - run.x) <= 2.5 && Math.abs(f.y + .5 - run.y) <= 2.5))){ const d = 12 + run.floor * 2; f.hp -= d; f.flash = .2; texts.push({x:f.x + .5, y:f.y, v:d, t:.8, c:'#FF5A7A', big:true}); if(f.hp <= 0){ killFoe(f); n++; } }
      if(n >= 3) grant('bomb3');
    }
    else if(it.k === 'whet'){ run.weapon.plus = (run.weapon.plus || 0) + 1; log(`${J(run.weapon.name, '이', '가')} 더 날카로워졌어요`); sfx('pick'); }
    else if(it.k === 'patch'){ run.armor.plus = (run.armor.plus || 0) + 1; log(`${J(run.armor.name, '이', '가')} 더 튼튼해졌어요`); sfx('pick'); }
    if(['band', 'coffee'].includes(it.k)){ run.usedHeal = true; run.areaHeal = true; }
    endTurn();
  }
  updateHud();
}
function heal(n){ const before = run.hp; run.hp = Math.min(maxHp(), run.hp + n); texts.push({x:run.x + .5, y:run.y, v:'+' + (run.hp - before), t:.8, c:'#248A3D'}); sfx('heal'); }
function quickHeal(){ if(state !== 'play') return; const i = run.bag.findIndex(b => b.k === 'band'); const j = i >= 0 ? i : run.bag.findIndex(b => b.k === 'coffee'); if(j < 0){ toast('회복할 물건이 없어요'); return; } useItem(j); }

/* ───────── 계단 ───────── */
function descend(){
  if(state !== 'play' || map[run.y * mw + run.x] !== 2) return;
  if(run.floorTurns <= 60) grant('fast');
  if(tutActive()) tutFinish();
  run.floor++; sfx('stairs');
  if(run.floor > save.stats.deepest) save.stats.deepest = run.floor;
  if(run.floor >= 25) grant('deep25'); if(run.floor >= 30) grant('deep30');
  const ai = areaIdx();
  if(((run.floor - 1) % FLOORS_PER === 0 && run.floor <= TOTAL_FLOORS) || run.floor === TOTAL_FLOORS + 1) showAreaCard();
  else toast(`${run.floor}층`);
  if(charmIs('thermos') && run.hp < maxHp()){ const low = run.hp <= maxHp() / 3, before = run.hp; run.hp = Math.min(maxHp(), run.hp + Math.max(1, Math.round(maxHp() * (low ? THERMOS_LOW : THERMOS_K)))); const got = run.hp - before; save.stats.thermosHeal = (save.stats.thermosHeal || 0) + got; save.stats.thermosSips = (save.stats.thermosSips || 0) + 1; if(save.stats.thermosHeal >= 100) grant('thermos100'); if(low) grant('thermosSave'); sfx('heal'); setTimeout(() => { texts.push({x:run.x + .5, y:run.y - .6, v:`☕ +${got}`, t:1, c:CHARMS.thermos.col, big:low}); }, 400); log(`보온병 한 모금 · 체력 +${got}`); }
  if(charmIs('piggy') && run.gold > 0){ const add = Math.min(30 + run.floor * 2, Math.max(1, Math.floor(run.gold * .1))); run.gold += add; save.stats.piggyGold = (save.stats.piggyGold || 0) + add; if(save.stats.piggyGold >= 150) grant('piggy150'); setTimeout(() => { texts.push({x:run.x + .5, y:run.y - .6, v:'저금통 +' + add, t:1.2, c:'#FF8FB1'}); for(let i = 0; i < 10; i++){ const a = -Math.PI * Math.random(); fx.push({x:run.x + .5, y:run.y + .2, vx:Math.cos(a) * 2, vy:Math.sin(a) * 2.6, t:.7, c:i % 2 ? '#FFD23F' : '#FF8FB1', r:3}); } sfx('gold'); updateHud(); }, 450); log(`돼지 저금통에서 이자 ${add}동전이 나왔어요`); }
  buildFloor();
  $('stairBtn').hidden = true;
  stairFade = 1;
}
let stairFade = 0;
function persistRun(){ if(!run) return; save.run = {...run, fogBy:undefined, gripF:undefined, skF:undefined, x:undefined, y:undefined}; persist(); }

/* ───────── 레벨업 ───────── */
function openLevel(){
  state = 'level'; sfx('level');
  const opts = [
    {k:'hp', t:'체력 단련', d:'최대 체력 +10, 체력 회복'},
    {k:'atk', t:'손힘', d:'공격 +2'},
    {k:'def', t:'단단한 몸', d:'방어 +1'},
    {k:'sight', t:'밝은 눈', d:'시야 +1칸'},
    {k:'heal', t:'잠깐 휴식', d:'체력 모두 회복, 반창고 1개'}
  ].sort(() => Math.random() - .5).slice(0, 3);
  $('lvEyebrow').textContent = '레벨 ' + run.lv;
  const box = $('lvCards'); box.innerHTML = '';
  opts.forEach(o => {
    const b = document.createElement('button'); b.className = 'card';
    b.innerHTML = `<div class="ic">${ICON[o.k] || ICON.hp}</div><div><b>${o.t}</b><span>${o.d}</span></div>`;
    b.onclick = () => {
      if(o.k === 'hp'){ run.bonusHp = (run.bonusHp || 0) + 10; run.hp = maxHp(); }
      if(o.k === 'atk') run.bonusAtk = (run.bonusAtk || 0) + 2;
      if(o.k === 'def') run.bonusDef = (run.bonusDef || 0) + 1;
      if(o.k === 'sight') run.sight++;
      if(o.k === 'heal'){ run.hp = maxHp(); run.bag.length < 12 && run.bag.push({k:'band'}); }
      run.hp = Math.min(maxHp(), run.hp + 4);
      $('scrLevel').classList.remove('on'); state = 'play'; sfx('ui'); computeVis(); updateHud();
      if(pendingLv > 0){ pendingLv--; openLevel(); }
    };
    box.appendChild(b);
  });
  if(run.lv >= 10) grant('lv10'); if(run.lv >= 20) grant('lv20');
  showScreen('scrLevel', true);
}
const ICON = {
  hp:'<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.3-8.8-8.5C2 8.5 4 5.2 7.2 5.2c1.9 0 3.3 1 4.8 2.8 1.5-1.8 2.9-2.8 4.8-2.8 3.2 0 5.2 3.3 4 6.3C19 15.7 12 20 12 20z" fill="currentColor"/></svg>',
  atk:'<svg viewBox="0 0 24 24"><path d="M14 4l6 6-3 3-6-6zM11 7L4 20l3 0 7-10" fill="currentColor"/></svg>',
  def:'<svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" fill="currentColor"/></svg>',
  sight:'<svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>',
  heal:'<svg viewBox="0 0 24 24"><rect x="4" y="9" width="16" height="7" rx="3.5" fill="currentColor"/><path d="M12 10.5v4M10 12.5h4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>'
};

/* ───────── 끝 ───────── */
let earned = null;
function runScore(){ return run.floor * 1000 + run.kills * 25 + run.gold * 3 + run.bossesThisRun * 3000 + run.lv * 100 - run.startArea * 2500; }
function die(who){
  state = 'end'; sfx('lose'); vib([60, 40, 120]);
  finish(`${who}에게 쓰러졌어요`);
}
function finish(title, quit){
  unlocks = [];
  const score = Math.max(0, runScore());
  for(const k in run.mats) save.mats[k] += run.mats[k];
  const totalM = Object.values(run.mats).reduce((a, b) => a + b, 0);
  if(totalM >= 100) grant('rich');
  if(save.stats.kills >= 100) grant('kill100'); if(save.stats.kills >= 1000) grant('kill1000');
  grant('first');
  const prevBest = save.best || 0;
  if(score > save.best) save.best = score;
  const r = run; save.run = null; persist();
  setHud(false);
  $('endEyebrow').textContent = r.weekly ? '이번 주 탐험' : score >= save.best ? '새 최고 기록' : '탐험 끝';
  $('endTitle').textContent = quit ? '탐험을 그만뒀어요' : title;
  $('rFloor').textContent = r.floor; $('rKills').textContent = r.kills; $('rLv').textContent = r.lv;
  $('rScore').textContent = score.toLocaleString();
  if(window.ResultKit && !r.weekly) ResultKit.show($('rScore'), score, prevBest);
  $('rMats').innerHTML = Object.keys(MATS).filter(k => r.mats[k]).map(k => `<span><i style="background:${MATS[k].c}"></i>${MATS[k].name} +${r.mats[k]}</span>`).join('') || '<span>재료 없음</span>';
  $('rUnlocks').innerHTML = unlocks.map(t => `<div>${t}</div>`).join('');
  const detail = {f:r.floor, k:r.kills, lv:r.lv, s:r.startArea};
  if(window.GameRank && score > 0) GameRank.renderSubmit($('rankSubmit'), {entries:r.weekly ? [{board:'week:' + GameRank.weekKey(), score, detail}] : [{board:'best', score, detail}, {board:'deep', score:r.floor * 100 + Math.min(99, r.lv), detail}], label:`${r.floor}층 · 점수 ${score.toLocaleString()}`});
  else $('rankSubmit').innerHTML = '';
  lastRunCfg = {startArea:r.startArea, weekly:r.weekly};
  showScreen('scrEnd', true);
}
let lastRunCfg = {startArea:0, weekly:false};
let unlocks = [];
function grant(id){ if(save.ach[id]) return; save.ach[id] = Date.now(); const a = ACH.find(x => x.id === id); unlocks.push('업적: ' + a.name); toast('업적: ' + a.name); persist(); }

/* ───────── 그리기 ───────── */
/* ───────── 구운 그림 (3D로 만들어 비스듬한 위에서 찍은 그림, art/atlas.webp) ───────── */
const ART = {img:null, map:null, ok:false, white:{}};
(() => { const im = new Image(); im.decoding = 'async'; im.src = 'art/atlas.webp';
  fetch('art/art.json').then(r => r.json()).then(j => { ART.map = j; im.decode ? im.decode().then(() => { ART.img = im; ART.ok = true; }).catch(() => {}) : (im.onload = () => { ART.img = im; ART.ok = true; }); }).catch(() => {}); })();
// 한 칸 그림 그리기: 바닥점(gx, gy)을 (x, y)에 맞추고, 1칸 = u 픽셀
let SQ = [1, 1]; // 찌그러짐(가로, 세로): 발밑 기준으로 눌리고 늘어나요
function spr(name, x, y, u, flip, white){
  const m = ART.map && ART.map[name]; if(!m) return false;
  const [sx, sy, w, h, gx, gy, ppu] = m, k = u / ppu;
  let src = ART.img, ox = sx, oy = sy;
  if(white){ src = whiteOf(name, m); ox = 0; oy = 0; }
  ctx.save(); ctx.translate(x, y); if(SQ[0] !== 1 || SQ[1] !== 1) ctx.scale(SQ[0], SQ[1]); if(flip) ctx.scale(-1, 1);
  ctx.drawImage(src, ox, oy, w, h, -gx * k, -gy * k, w * k, h * k);
  ctx.restore(); return true;
}
function whiteOf(name, m){
  if(ART.white[name]) return ART.white[name];
  const c = document.createElement('canvas'); c.width = m[2]; c.height = m[3]; const g = c.getContext('2d');
  g.drawImage(ART.img, m[0], m[1], m[2], m[3], 0, 0, m[2], m[3]); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(0, 0, m[2], m[3]);
  return ART.white[name] = c;
}
// 구역마다 바닥·벽 무늬 (처음 한 번 그려 두고 재사용)
const TEX = {};
function hash2(x, y, s){ let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
function areaTex(ai, ts){
  const key = ai + ':' + ts; if(TEX[key]) return TEX[key];
  const A = AREAS[ai % AREAS.length], N = 4, out = {floor:[], top:null, front:null};
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * DPR); c.height = Math.ceil(h * DPR); const g = c.getContext('2d'); g.scale(DPR, DPR); return [c, g]; };
  for(let v = 0; v < N; v++){
    const [c, g] = mk(ts, ts); const r = rng(ai * 97 + v * 13 + 1);
    g.fillStyle = v % 2 ? A.alt : A.floor; g.fillRect(0, 0, ts, ts);
    if(ai === 0){ // 콘크리트: 점박이와 이음매
      for(let i = 0; i < 14; i++){ g.fillStyle = `rgba(120,124,135,${.03 + r() * .05})`; g.beginPath(); g.arc(r() * ts, r() * ts, .5 + r() * 1.2, 0, TAU); g.fill(); }
      g.strokeStyle = 'rgba(120,124,135,.10)'; g.lineWidth = 1; g.strokeRect(.5, .5, ts - 1, ts - 1);
      if(v === 3 && r() < .5){ g.strokeStyle = 'rgba(110,115,128,.14)'; g.beginPath(); g.moveTo(ts * .2, ts * .3); g.lineTo(ts * .45, ts * .5); g.lineTo(ts * .4, ts * .8); g.stroke(); }
    } else if(ai === 1){ // 마루: 널빤지 세 줄과 나뭇결
      const pw = ts / 3;
      for(let p = 0; p < 3; p++){ g.fillStyle = `hsl(${30 + r() * 6},${48 + r() * 10}%,${88 - r() * 6}%)`; g.fillRect(p * pw, 0, pw, ts);
        g.strokeStyle = 'rgba(150,100,50,.12)'; for(let l = 0; l < 3; l++){ g.beginPath(); const x0 = p * pw + pw * (.2 + l * .3); g.moveTo(x0, 0); g.bezierCurveTo(x0 + 2, ts * .3, x0 - 2, ts * .6, x0 + 1, ts); g.stroke(); }
        g.fillStyle = 'rgba(120,75,35,.22)'; g.fillRect(p * pw, 0, 1, ts); const cut = r() * ts; g.fillRect(p * pw, cut, pw, 1); }
      if(v === 2){ g.fillStyle = 'rgba(120,75,35,.25)'; g.beginPath(); g.ellipse(ts * .55, ts * .4, 2.4, 1.6, 0, 0, TAU); g.fill(); }
    } else if(ai === 2){ // 타일: 네 장과 줄눈, 윤기
      const q = ts / 2; for(let a = 0; a < 2; a++) for(let b = 0; b < 2; b++){ const gr = g.createLinearGradient(a * q, b * q, a * q + q, b * q + q); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(1, (a + b + v) % 2 ? '#E2EEFD' : '#EDF4FE'); g.fillStyle = gr; g.fillRect(a * q + 1, b * q + 1, q - 2, q - 2); }
      g.fillStyle = 'rgba(105,165,255,.28)'; g.fillRect(0, q - 1, ts, 2); g.fillRect(q - 1, 0, 2, ts); g.fillRect(0, 0, ts, 1); g.fillRect(0, 0, 1, ts);
      if(v === 1){ g.fillStyle = 'rgba(91,141,239,.35)'; g.fillRect(q * .35, q * .35, q * .3, q * .3); }
    } else if(ai === 3){ // 페인트실: 깔개 위 물감 자국
      g.strokeStyle = 'rgba(232,69,107,.045)'; g.lineWidth = 1; for(let i = 0; i < ts; i += 5){ g.beginPath(); g.moveTo(i, 0); g.lineTo(i, ts); g.stroke(); }
      const cols = ['#FF5A7A', '#5AC8FA', '#FFCC00', '#34C759', '#AF52DE'];
      if(v >= 2) for(let i = 0; i < v - 1; i++){ g.fillStyle = cols[Math.floor(r() * cols.length)]; g.globalAlpha = .28; const x = r() * ts, y = r() * ts, s = 2 + r() * 5; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); for(let j = 0; j < 4; j++){ g.beginPath(); g.arc(x + (r() - .5) * s * 3, y + (r() - .5) * s * 3, s * .25, 0, TAU); g.fill(); } g.globalAlpha = 1; }
    } else { // 기계실: 줄무늬 철판과 나사
      g.fillStyle = 'rgba(94,79,201,.035)'; for(let i = -ts; i < ts; i += 7){ g.save(); g.translate(i, 0); g.rotate(.6); g.fillRect(0, 0, 2, ts * 2); g.restore(); }
      g.strokeStyle = 'rgba(94,79,201,.12)'; g.strokeRect(1.5, 1.5, ts - 3, ts - 3); g.fillStyle = 'rgba(94,79,201,.3)'; for(const [a, b] of [[4, 4], [ts - 4, 4], [4, ts - 4], [ts - 4, ts - 4]]){ g.beginPath(); g.arc(a, b, 1.3, 0, TAU); g.fill(); }
    }
    out.floor.push(c);
  }
  // 벽 윗면
  { const [c, g] = mk(ts, ts); const gr = g.createLinearGradient(0, 0, ts, ts); gr.addColorStop(0, shade(A.wall, 4)); gr.addColorStop(1, shade(A.wall, -8)); g.fillStyle = gr; g.fillRect(0, 0, ts, ts);
    const r = rng(ai * 7 + 3); for(let i = 0; i < 10; i++){ g.fillStyle = `rgba(255,255,255,${.06 + r() * .08})`; g.fillRect(r() * ts, r() * ts, 1 + r() * 2, 1 + r() * 2); }
    g.fillStyle = 'rgba(255,255,255,.28)'; rr2(g, 3, 3, ts - 6, ts - 6, ts * .12); g.fill(); g.fillStyle = gr; rr2(g, 4.5, 5, ts - 9, ts - 9, ts * .1); g.fill();
    out.top = c; }
  // 벽 앞면 (구역마다 다른 마감)
  { const fh = ts * WALL_H; const [c, g] = mk(ts, fh); const gr = g.createLinearGradient(0, 0, 0, fh); gr.addColorStop(0, shade(A.wall, -18)); gr.addColorStop(1, shade(A.wall, -34)); g.fillStyle = gr; g.fillRect(0, 0, ts, fh);
    g.strokeStyle = 'rgba(0,0,0,.10)'; g.lineWidth = 1;
    if(ai === 1){ for(let y = fh / 3; y < fh; y += fh / 3){ g.beginPath(); g.moveTo(0, y); g.lineTo(ts, y); g.stroke(); } }
    else if(ai === 2){ for(let y = fh / 2; y < fh; y += fh / 2){ g.beginPath(); g.moveTo(0, y); g.lineTo(ts, y); g.stroke(); } g.beginPath(); g.moveTo(ts / 2, 0); g.lineTo(ts / 2, fh); g.stroke(); }
    else if(ai === 0){ g.beginPath(); g.moveTo(0, fh * .5); g.lineTo(ts, fh * .5); g.stroke(); g.beginPath(); g.moveTo(ts * .5, 0); g.lineTo(ts * .5, fh * .5); g.moveTo(ts * .2, fh * .5); g.lineTo(ts * .2, fh); g.moveTo(ts * .8, fh * .5); g.lineTo(ts * .8, fh); g.stroke(); }
    else if(ai === 3){ g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(0, fh * .62, ts, fh * .12); }
    else { g.fillStyle = 'rgba(255,255,255,.25)'; for(let x = 4; x < ts; x += 8) g.fillRect(x, fh * .25, 3, fh * .5); }
    g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(0, 0, ts, 1.5); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, fh - 2, ts, 2);
    out.front = c; }
  return TEX[key] = out;
}
function rr2(g, x, y, w, h, r){ g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function shade(hex, p){ const n = parseInt(hex.slice(1), 16); const f = v => Math.max(0, Math.min(255, Math.round(v + (p > 0 ? (255 - v) * p / 100 : v * p / 100)))); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join(''); }
const WALL_H = .55;
// 벽 칸 중 바닥과 닿은 곳 일부는 소품(통·상자·궤짝)으로 바꿔요
const PROP_BY_AREA = [['barrel', 'crates', 'box', 'rubble'], ['crates', 'table', 'barrel', 'box'], ['box', 'chest', 'barrel', 'crates'], ['barrel', 'table', 'box', 'lantern'], ['chest', 'crates', 'lantern', 'barrel']];
function propAt(x, y){
  if(!ART.ok || !run) return null;
  if(y + 1 >= mh || !map[(y + 1) * mw + x]) return null; // 아래가 바닥이어야 보여요
  const h = hash2(x, y, run.floor + (run.seed || 0)); if(h > .16) return null;
  const list = PROP_BY_AREA[areaIdx()];
  return list[Math.floor(hash2(y, x, 7) * list.length)];
}
function rr(x, y, w, h, r){ ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function drawHero(x, y, s, face, t){
  if(ART.ok){
    let n;
    if(heroAtk > 0) n = 'hero_atk_' + Math.min(3, Math.floor((1 - heroAtk / .3) * 4));
    else if(hurtFlash > .1) n = 'hero_hit_0';
    else if(heroWalk > 0) n = 'hero_walk_' + (Math.floor(t * 12) % 4);
    else n = 'hero_idle_' + (Math.floor(t * 4) % 4);
    if(spr(n, x, y + s * .22, s * 1.32, face < 0)) return;
  }
  ctx.save(); ctx.translate(x, y); if(face < 0) ctx.scale(-1, 1);
  const b = Math.sin(t * 6) * s * .02;
  ctx.fillStyle = 'rgba(0,0,0,.1)'; ctx.beginPath(); ctx.ellipse(0, s * .36, s * .3, s * .09, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#007AFF'; rr(-s * .24, -s * .02 + b, s * .48, s * .36, s * .1); ctx.fill(); // 작업복
  ctx.fillStyle = '#FFD9B8'; ctx.beginPath(); ctx.arc(0, -s * .16 + b, s * .2, 0, TAU); ctx.fill(); // 얼굴
  ctx.fillStyle = '#FFB800'; ctx.beginPath(); ctx.arc(0, -s * .22 + b, s * .22, Math.PI, 0); ctx.fill(); ctx.fillRect(-s * .26, -s * .23 + b, s * .52, s * .05); // 안전모
  ctx.fillStyle = '#171719'; ctx.beginPath(); ctx.arc(s * .07, -s * .13 + b, s * .03, 0, TAU); ctx.arc(-s * .06, -s * .13 + b, s * .03, 0, TAU); ctx.fill();
  // 공구
  ctx.save(); ctx.translate(s * .26, s * .08 + b); ctx.rotate(-.5 - lungeT * 6);
  ctx.fillStyle = '#8A5A2B'; ctx.fillRect(-s * .025, -s * .2, s * .05, s * .3);
  ctx.fillStyle = run && run.weapon.name === '금빛 망치' ? '#FFB800' : '#6E7380'; rr(-s * .1, -s * .26, s * .2, s * .09, s * .02); ctx.fill();
  ctx.restore();
  ctx.restore();
}
// 현상수배 딱지: 머리 위 빨간 표적 + 남은 턴
const BOUNTY_T = 40;
function drawFoe(f, x, y, s, t){
  if(f.filed && !f.dead){ ctx.save(); ctx.strokeStyle = 'rgba(134,142,150,.9)'; ctx.lineWidth = Math.max(1.5, s * .04); ctx.lineCap = 'round'; for(let i = 0; i < 3; i++){ const xx = x - s * .34 + i * s * .07; ctx.beginPath(); ctx.moveTo(xx, y - s * .42); ctx.lineTo(xx + s * .05, y - s * .3); ctx.stroke(); } ctx.restore(); }
  if(f.ledger && !f.dead && charmIs('ledger')){ ctx.save(); ctx.fillStyle = '#FFF5F5'; ctx.strokeStyle = '#C92A2A'; ctx.lineWidth = Math.max(1.5, s * .04); const bx = x + s * .2, by = y - s * .42, bw = s * .26, bh = s * .2; ctx.fillRect(bx, by, bw, bh); ctx.strokeRect(bx, by, bw, bh); ctx.beginPath(); ctx.moveTo(bx + bw * .2, by + bh * .4); ctx.lineTo(bx + bw * .8, by + bh * .4); ctx.moveTo(bx + bw * .2, by + bh * .7); ctx.lineTo(bx + bw * .65, by + bh * .7); ctx.stroke(); ctx.restore(); }
  if(f.honed && !f.dead){ ctx.save(); ctx.fillStyle = '#FFD23F'; for(let i = 0; i < 3; i++){ const a = t * 4 + i * TAU / 3; ctx.globalAlpha = .6 + .3 * Math.sin(t * 9 + i); ctx.beginPath(); ctx.arc(x + Math.cos(a) * s * .42, y - s * .1 + Math.sin(a) * s * .18, Math.max(1.5, s * .035), 0, TAU); ctx.fill(); } ctx.restore(); }
  if(f.marked && !f.dead){ ctx.save(); ctx.fillStyle = `rgba(169,227,75,${.32 + .1 * Math.sin(t * 5)})`; ctx.beginPath(); ctx.ellipse(x, y + s * .3, s * .42, s * .12, -.08, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(116,184,22,.9)'; ctx.lineWidth = Math.max(2, s * .06); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - s * .32, y - s * .48); ctx.lineTo(x + s * .32, y - s * .52); ctx.stroke(); ctx.restore(); }
  if(f.kind === 'brace' && !f.dead){ ctx.save(); ctx.strokeStyle = f.zap > 0 ? 'rgba(232,160,60,.9)' : 'rgba(181,129,60,.55)'; ctx.lineWidth = Math.max(1.5, s * .04); ctx.setLineDash([s * .1, s * .08]); for(const o of foes){ if(o === f || o.dead || Math.max(Math.abs(o.x - f.x), Math.abs(o.y - f.y)) > BRACE_R) continue; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (o.x - f.x) * s, y + (o.y - f.y) * s); ctx.stroke(); } ctx.setLineDash([]); ctx.restore(); }
  if(f.kind === 'reel' && !f.dead && f.rlT > 0){ ctx.save(); const tx = x + (run.x - f.x) * s, ty = y + (run.y - f.y) * s; ctx.strokeStyle = 'rgba(28,126,214,.8)'; ctx.lineWidth = Math.max(1.5, s * .04); ctx.setLineDash([s * .12, s * .08]); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx, ty); ctx.stroke(); ctx.setLineDash([]); ctx.strokeStyle = 'rgba(28,126,214,.9)'; ctx.lineWidth = Math.max(2, s * .05); ctx.beginPath(); ctx.arc(tx, ty - s * .05, s * .14, Math.PI * .1, Math.PI * 1.1); ctx.stroke(); ctx.restore(); }
  if(f.kind === 'tbox' && !f.dead && f.tbN > 0){ ctx.save(); const hot = f.tbN <= 1; for(let yy = -1; yy <= 1; yy++) for(let xx = -1; xx <= 1; xx++){ if(!xx && !yy) continue; const x0 = x + (xx - .5) * s, y0 = y + (yy - .5) * s; ctx.fillStyle = `rgba(224,53,43,${(hot ? .2 : .1) + .08 * Math.sin(t * (hot ? 18 : 8))})`; ctx.fillRect(x0, y0, s, s); } ctx.restore(); }
  if(f.kind === 'plumb' && !f.dead && (f.plT > 0 || f.zap > 0) && f.plCells){ const z = f.zap > 0; ctx.save();
    for(const [cx, cy] of f.plCells){ const x0 = x + (cx - f.x - .5) * s, y0 = y + (cy - f.y - .5) * s; ctx.fillStyle = z ? 'rgba(232,140,80,.5)' : `rgba(176,86,58,${.14 + .08 * Math.sin(t * 12)})`; ctx.fillRect(x0, y0, s, s);
      if(!z){ ctx.strokeStyle = 'rgba(140,60,40,.85)'; ctx.lineWidth = Math.max(1.5, s * .04); ctx.beginPath(); ctx.moveTo(x0 + s / 2, y0 + s * .18); ctx.lineTo(x0 + s / 2, y0 + s * .5); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x0 + s * .38, y0 + s * .5); ctx.lineTo(x0 + s * .62, y0 + s * .5); ctx.lineTo(x0 + s / 2, y0 + s * .8); ctx.closePath(); ctx.stroke(); } }
    ctx.restore(); }
  if(f.kind === 'sprayer' && !f.dead && (f.cnT > 0 || f.zap > 0) && f.cnCells){ const z = f.zap > 0; ctx.save();
    for(const [cx, cy] of f.cnCells){ const x0 = x + (cx - f.x - .5) * s, y0 = y + (cy - f.y - .5) * s; ctx.fillStyle = z ? 'rgba(255,79,139,.45)' : `rgba(255,79,139,${.12 + .08 * Math.sin(t * 12)})`; ctx.fillRect(x0, y0, s, s);
      if(!z){ ctx.fillStyle = 'rgba(220,40,110,.7)'; for(let i = 0; i < 3; i++){ ctx.beginPath(); ctx.arc(x0 + s * (.3 + .2 * i), y0 + s * (.35 + .15 * (i % 2)), s * .05, 0, TAU); ctx.fill(); } } }
    ctx.restore(); }
  if(f.kind === 'grinder' && !f.dead && (f.grT > 0 || f.zap > 0) && f.grCells){ const z = f.zap > 0; ctx.save();
    for(const [cx, cy] of f.grCells){ const x0 = x + (cx - f.x - .5) * s, y0 = y + (cy - f.y - .5) * s; ctx.fillStyle = z ? 'rgba(255,170,40,.45)' : `rgba(58,143,107,${.12 + .08 * Math.sin(t * 12)})`; ctx.fillRect(x0, y0, s, s);
      if(!z){ ctx.strokeStyle = 'rgba(40,110,80,.8)'; ctx.lineWidth = Math.max(1.5, s * .04); ctx.beginPath(); ctx.arc(x0 + s / 2, y0 + s / 2, s * .22, 0, TAU); ctx.stroke(); } }
    ctx.restore(); }
  if(f.kind === 'tacker' && !f.dead && (f.tkT > 0 || f.zap > 0) && f.tkCells){ const z = f.zap > 0; ctx.save();
    for(const [cx, cy] of f.tkCells){ const x0 = x + (cx - f.x - .5) * s, y0 = y + (cy - f.y - .5) * s; ctx.fillStyle = z ? 'rgba(106,122,144,.45)' : `rgba(106,122,144,${.12 + .08 * Math.sin(t * 12)})`; ctx.fillRect(x0, y0, s, s);
      if(!z){ ctx.strokeStyle = 'rgba(70,85,110,.8)'; ctx.lineWidth = Math.max(1.5, s * .04); ctx.beginPath(); ctx.moveTo(x0 + s * .3, y0 + s * .3); ctx.lineTo(x0 + s * .7, y0 + s * .7); ctx.moveTo(x0 + s * .7, y0 + s * .3); ctx.lineTo(x0 + s * .3, y0 + s * .7); ctx.stroke(); } }
    ctx.restore(); }
  if(f.kind === 'torch' && !f.dead && (f.tchT > 0 || f.zap > 0) && f.tchCells){ const z = f.zap > 0; ctx.save();
    for(const [cx, cy] of f.tchCells){ const x0 = x + (cx - f.x - .5) * s, y0 = y + (cy - f.y - .5) * s; ctx.fillStyle = z ? 'rgba(255,138,31,.45)' : `rgba(255,138,31,${.12 + .08 * Math.sin(t * 12)})`; ctx.fillRect(x0, y0, s, s);
      if(!z){ ctx.strokeStyle = 'rgba(230,110,20,.75)'; ctx.lineWidth = Math.max(1.5, s * .04); ctx.setLineDash([s * .15, s * .1]); ctx.strokeRect(x0 + 2, y0 + 2, s - 4, s - 4); ctx.setLineDash([]); } }
    ctx.restore(); }
  if(f.kind === 'laser' && !f.dead && (f.lzT > 0 || f.zap > 0) && f.lzSpan){ const [a, b] = f.lzSpan, h = f.lzAxis === 'h', z = f.zap > 0; ctx.save();
    const x0 = h ? x + (a - f.x - .5) * s : x - s * .5, y0 = h ? y - s * .5 : y + (a - f.y - .5) * s, w = h ? (b - a + 1) * s : s, hh = h ? s : (b - a + 1) * s;
    ctx.fillStyle = z ? 'rgba(255,59,48,.28)' : `rgba(255,59,48,${.1 + .06 * Math.sin(t * 12)})`; ctx.fillRect(x0, y0, w, hh);
    ctx.strokeStyle = z ? 'rgba(255,40,30,.95)' : 'rgba(224,53,43,.7)'; ctx.lineWidth = z ? Math.max(3, s * .12) : Math.max(1.5, s * .04); if(!z) ctx.setLineDash([s * .18, s * .12]);
    ctx.beginPath(); if(h){ ctx.moveTo(x0, y); ctx.lineTo(x0 + w, y); } else { ctx.moveTo(x, y0); ctx.lineTo(x, y0 + hh); } ctx.stroke(); ctx.setLineDash([]); ctx.restore(); }
  if(f.zap > 0) f.zap -= 1 / 60;
  drawFoe0(f, x, y, s, t);
  if(run && run.freezeT > 0 && !f.boss && !f.dead){ const sz = s * (f.size || 1); ctx.save(); ctx.globalAlpha = .28; ctx.fillStyle = '#7FC2FF'; ctx.beginPath(); ctx.ellipse(x, y - sz * .2, sz * .42, sz * .44, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = .95; const cy = y - sz * .62, R = s * .13; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - s * .24, cy, R, 0, TAU); ctx.fill(); ctx.strokeStyle = '#2F80ED'; ctx.lineWidth = Math.max(1.5, s * .03); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - s * .24, cy); ctx.lineTo(x - s * .24, cy - R * .7); ctx.moveTo(x - s * .24, cy); ctx.lineTo(x - s * .24 + R * .5, cy); ctx.stroke(); ctx.restore(); }
  if(!f.bounty || !run || !run.bounty || run.bounty.f !== f) return;
  const left = BOUNTY_T - ((run.floorTurns || 0) - run.bounty.t), sz = s * (f.size || 1), cy = y - sz * .62 - Math.sin(t * 3) * 2, R = s * .17;
  ctx.save(); ctx.fillStyle = left >= 0 ? '#E0352B' : '#8A8F99'; ctx.beginPath(); ctx.arc(x, cy, R, 0, TAU); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.5, s * .03); ctx.beginPath(); ctx.arc(x, cy, R * .62, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - R * 1.15, cy); ctx.lineTo(x + R * 1.15, cy); ctx.moveTo(x, cy - R * 1.15); ctx.lineTo(x, cy + R * 1.15); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = Math.max(1, s * .02); ctx.stroke();
  ctx.fillStyle = left >= 0 ? '#E0352B' : '#8A8F99'; ctx.font = `800 ${s * .2}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(left >= 0 ? String(left) : '늦음', x + R * 2.2, cy + s * .07);
  ctx.restore();
}
function drawFoe0(f, x, y, s, t){
  const k = f.kind, sz = s * f.size;
  if(ART.ok && ART.map['foes_' + k + '_0']){
    const big = f.boss, fr = Math.floor(t * (k === 'moth' || k === 'spark' ? 8 : 3) + (f.x || 0)) % 2;
    const sc = big ? s * f.size / 2 * 1.05 : s * (f.size || 1) * 1.25;
    if(f.ghost) ctx.globalAlpha = .82;
    const ph = Math.sin(t * 5 + (f.x || 0)), hop = Math.abs(ph) * s * .03;
    // 통통: 땅에 닿을 때 눌리고 뜰 때 늘어나요 · 맞으면 납작 · 공격 예고 중엔 부풀며 떨어요
    let qx = 1 + (1 - Math.abs(ph)) * .06 - Math.abs(ph) * .03, qy = 2 - qx;
    const moving = Math.abs(f.x - f.rx) + Math.abs(f.y - f.ry); if(moving > .05){ qx = .9; qy = 1.12; }
    if(f.flash > 0){ const k2 = f.flash / .15; qx = 1 + .22 * k2; qy = 1 - .2 * k2; }
    let jx = 0; if(f.tele){ const w = .5 + .5 * Math.sin(t * 30); qx = 1.08 + w * .04; qy = 1.08 - w * .04; jx = Math.sin(t * 60) * s * .02; }
    SQ = big ? [1 + (qx - 1) * .5, 1 + (qy - 1) * .5] : [qx, qy];
    spr('foes_' + k + '_' + fr, x + jx, y + (big ? sz * .42 : sz * .3) - hop, sc, (f.face || 0) < 0, f.flash > 0);
    SQ = [1, 1];
    ctx.globalAlpha = 1;
    if(f.sleep){ ctx.fillStyle = '#6E7380'; ctx.font = `800 ${s * .26}px Pretendard Variable, sans-serif`; ctx.fillText('z', x + sz * .25, y - sz * .38 - Math.sin(t * 2) * 3); }
    if(f.wet > 0) wetDrops(x, y, sz);
    if(f.held > 0){ ctx.strokeStyle = '#FFB800'; ctx.lineWidth = 3; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.ellipse(x, y + sz * .28, sz * .42, sz * .2, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
    return;
  }
  ctx.save(); ctx.translate(x, y); if(ART.ok && (k === 'tape' || k === 'glue' || k === 'magnet' || k === 'roller')) ctx.scale(1.35, 1.35); if(k === 'mole') ctx.scale(1.4, 1.4); if(k === 'nest') ctx.scale(1.6, 1.6);
  ctx.fillStyle = 'rgba(0,0,0,.1)'; ctx.beginPath(); ctx.ellipse(0, sz * .36, sz * .32, sz * .09, 0, 0, TAU); ctx.fill();
  if(f.ghost) ctx.globalAlpha = .75;
  const col = f.flash > 0 ? '#FFFFFF' : f.col, wob = Math.sin(t * 5 + f.x) * sz * .03;
  ctx.fillStyle = col; ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 2;
  switch(k){
    case 'dust': case 'dustking': ctx.beginPath(); for(let i = 0; i < 12; i++){ const a = i / 12 * TAU, r = sz * (.3 + (i % 2) * .06); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r + wob); } ctx.closePath(); ctx.fill(); break;
    case 'nail': ctx.fillRect(-sz * .06, -sz * .3, sz * .12, sz * .55); rr(-sz * .2, -sz * .36, sz * .4, sz * .1, 3); ctx.fill(); break;
    case 'moth': ctx.beginPath(); ctx.ellipse(-sz * .16, wob, sz * .18, sz * .12, -.4, 0, TAU); ctx.ellipse(sz * .16, wob, sz * .18, sz * .12, .4, 0, TAU); ctx.fill(); ctx.fillStyle = '#7D6B4A'; ctx.fillRect(-sz * .04, -sz * .15, sz * .08, sz * .3); break;
    case 'worm': for(let i = 0; i < 4; i++){ ctx.beginPath(); ctx.arc(-sz * .24 + i * sz * .16, Math.sin(t * 6 + i) * sz * .04, sz * .12, 0, TAU); ctx.fill(); } break;
    case 'sawdust': ctx.beginPath(); ctx.arc(0, -sz * .05 + wob, sz * .26, Math.PI, 0); ctx.lineTo(sz * .26, sz * .25); for(let i = 0; i < 4; i++) ctx.lineTo(sz * (.26 - (i + .5) * .13), sz * (.25 - (i % 2 ? 0 : .08))); ctx.lineTo(-sz * .26, sz * .25); ctx.closePath(); ctx.fill(); break;
    case 'shard': case 'golem': ctx.beginPath(); ctx.moveTo(-sz * .3, -sz * .2); ctx.lineTo(sz * .1, -sz * .32); ctx.lineTo(sz * .32, sz * .05); ctx.lineTo(sz * .05, sz * .3); ctx.lineTo(-sz * .28, sz * .18); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.moveTo(-sz * .1, -sz * .2); ctx.lineTo(sz * .05, 0); ctx.lineTo(-sz * .05, sz * .2); ctx.stroke(); break;
    case 'slime': ctx.beginPath(); ctx.moveTo(-sz * .32, sz * .25); ctx.quadraticCurveTo(-sz * .32, -sz * .3 + wob, 0, -sz * .3 + wob); ctx.quadraticCurveTo(sz * .32, -sz * .3 + wob, sz * .32, sz * .25); ctx.closePath(); ctx.fill(); break;
    case 'drop': case 'octo': ctx.beginPath(); ctx.moveTo(0, -sz * .34); ctx.quadraticCurveTo(sz * .3, 0, sz * .22, sz * .18); ctx.arc(0, sz * .1, sz * .24, .3, Math.PI - .3); ctx.quadraticCurveTo(-sz * .3, 0, 0, -sz * .34); ctx.fill();
      if(k === 'octo') for(let i = 0; i < 5; i++){ ctx.beginPath(); ctx.moveTo(-sz * .2 + i * sz * .1, sz * .25); ctx.quadraticCurveTo(-sz * .25 + i * sz * .12, sz * .42 + Math.sin(t * 4 + i) * sz * .05, -sz * .18 + i * sz * .1, sz * .45); ctx.lineWidth = sz * .05; ctx.strokeStyle = col; ctx.stroke(); } break;
    case 'robo': case 'sawbot': case 'mainbot': rr(-sz * .3, -sz * .22, sz * .6, sz * .44, sz * .12); ctx.fill(); ctx.fillStyle = '#171719'; rr(-sz * .2, -sz * .12, sz * .4, sz * .14, sz * .05); ctx.fill(); ctx.fillStyle = k === 'sawbot' ? '#FFB800' : '#FF5A4E'; ctx.beginPath(); ctx.arc(-sz * .08, -sz * .05, sz * .035, 0, TAU); ctx.arc(sz * .08, -sz * .05, sz * .035, 0, TAU); ctx.fill();
      if(k === 'sawbot'){ ctx.save(); ctx.translate(sz * .32, 0); ctx.rotate(t * 8); ctx.fillStyle = '#C9CDD6'; ctx.beginPath(); for(let i = 0; i < 16; i++){ const a = i / 16 * TAU, r = sz * (i % 2 ? .12 : .16); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.fill(); ctx.restore(); }
      if(k === 'mainbot'){ ctx.fillStyle = '#FFB800'; ctx.fillRect(-sz * .02, -sz * .38, sz * .04, sz * .16); ctx.beginPath(); ctx.arc(0, -sz * .4, sz * .05, 0, TAU); ctx.fill(); } break;
    case 'spark': ctx.strokeStyle = col; ctx.lineWidth = sz * .1; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-sz * .3, sz * .2); ctx.quadraticCurveTo(0, -sz * .4, sz * .3, sz * .2); ctx.stroke(); ctx.fillStyle = '#FFE066'; ctx.beginPath(); ctx.arc(sz * .3, sz * .2, sz * .08 + Math.sin(t * 20) * sz * .03, 0, TAU); ctx.fill(); break;
    case 'tape': { // 노란 줄자 몸통 + 눈금 혀
      const ext = f.tele ? .45 + Math.sin(t * 24) * .05 : f.lunge > 0 ? 1.2 : .18 + Math.sin(t * 3 + (f.x || 0)) * .04;
      const dv = f.tele ? f.tele.dir : f.lunge > 0 && f.ldir ? f.ldir : [(f.face || 1) < 0 ? -1 : 1, 0]; ctx.save(); ctx.rotate(Math.atan2(dv[1], dv[0]));
      ctx.fillStyle = f.flash > 0 ? '#fff' : '#E9EDF2'; rr(sz * .14, -sz * .05, sz * ext, sz * .1, sz * .02); ctx.fill();
      ctx.fillStyle = '#FFE58A'; rr(sz * .14, -sz * .045, sz * ext, sz * .09, sz * .02); ctx.fill();
      ctx.strokeStyle = '#6E5A20'; ctx.lineWidth = 1; let tk = 0; for(let d = sz * .2; d < sz * (.14 + ext); d += sz * .06, tk++){ ctx.beginPath(); ctx.moveTo(d, -sz * .045); ctx.lineTo(d, tk % 2 ? -sz * .01 : sz * .01); ctx.stroke(); }
      ctx.fillStyle = '#6E7380'; ctx.fillRect(sz * (.12 + ext), -sz * .07, sz * .04, sz * .14);
      ctx.restore();
      ctx.fillStyle = col; rr(-sz * .28, -sz * .26 + wob, sz * .5, sz * .5, sz * .14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2B2B30'; rr(-sz * .32, -sz * .02 + wob, sz * .1, sz * .2, sz * .03); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.arc(-sz * .03, sz * .02 + wob, sz * .14, 0, TAU); ctx.fill();
      ctx.fillStyle = '#B88A10'; ctx.beginPath(); ctx.arc(-sz * .03, sz * .02 + wob, sz * .06, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.5)'; rr(-sz * .22, -sz * .22 + wob, sz * .3, sz * .07, sz * .03); ctx.fill(); break; }
    case 'glue': { // 반투명 크림색 방울 + 주황 뚜껑, 끈적한 실
      const sq = 1 + Math.sin(t * 2.5 + (f.x || 0)) * .06;
      ctx.save(); ctx.scale(sq, 2 - sq);
      ctx.beginPath(); ctx.moveTo(-sz * .34, sz * .26); ctx.quadraticCurveTo(-sz * .36, -sz * .2, 0, -sz * .26); ctx.quadraticCurveTo(sz * .36, -sz * .2, sz * .34, sz * .26); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#FF9500'; rr(-sz * .06, -sz * .4, sz * .12, sz * .14, sz * .03); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-sz * .02, -sz * .46, sz * .04, sz * .07);
      ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(-sz * .14, -sz * .12, sz * .06, sz * .1, -.4, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(214,190,130,.9)'; ctx.lineWidth = sz * .035; ctx.lineCap = 'round';
      for(let i = 0; i < 3; i++){ const bx = -sz * .22 + i * sz * .22, l = sz * (.08 + .06 * (.5 + .5 * Math.sin(t * 2 + i * 2))); ctx.beginPath(); ctx.moveTo(bx, sz * .25); ctx.lineTo(bx, sz * .25 + l); ctx.stroke(); ctx.fillStyle = 'rgba(214,190,130,.9)'; ctx.beginPath(); ctx.arc(bx, sz * .25 + l, sz * .03, 0, TAU); ctx.fill(); }
      break; }
    case 'claw': { // 동전 집게: 노란 크레인 몸 + 집게 두 갈래(동전을 쥐면 금빛 동전이 보여요)
      ctx.save(); ctx.translate(0, wob); const op = f.loot > 0 ? .05 : .18 + Math.sin(t * 6) * .06;
      ctx.fillStyle = '#5B6270'; ctx.fillRect(-sz * .03, -sz * .42, sz * .06, sz * .16);
      ctx.fillStyle = col; ctx.strokeStyle = '#9A7300'; ctx.lineWidth = sz * .03; rr(-sz * .22, -sz * .28, sz * .44, sz * .26, sz * .06); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2A2C33'; ctx.beginPath(); ctx.arc(-sz * .08, -sz * .15, sz * .035, 0, TAU); ctx.arc(sz * .08, -sz * .15, sz * .035, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#6E7380'; ctx.lineWidth = sz * .05; ctx.lineCap = 'round'; for(const sd of [-1, 1]){ ctx.beginPath(); ctx.moveTo(sd * sz * .1, -sz * .02); ctx.quadraticCurveTo(sd * sz * (.22 + op), sz * .12, sd * sz * (.06 + op * .5), sz * .28); ctx.stroke(); }
      if(f.loot > 0){ ctx.fillStyle = '#FFD23F'; ctx.strokeStyle = '#B8860B'; ctx.lineWidth = sz * .02; ctx.beginPath(); ctx.arc(0, sz * .2, sz * .09, 0, TAU); ctx.fill(); ctx.stroke(); }
      ctx.restore(); break; }
    case 'piggy': { // 도망 저금통: 분홍 돼지 몸 + 동전 구멍 + 짧은 다리, 사라지기 직전엔 깜빡
      const left = PIG_T - (f.seenT || 0), bl = left <= 3 && Math.sin(t * 20) > 0; ctx.save(); ctx.translate(0, wob); if(bl) ctx.globalAlpha = .55;
      ctx.fillStyle = '#E87A9A'; for(const sd of [-1, 1]) for(const fz of [-1, 1]) ctx.fillRect(sd * sz * .14 - sz * .03, sz * .12 + (fz > 0 ? 0 : -sz * .02), sz * .06, sz * .12);
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, sz * .3, sz * .22, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-sz * .14, -sz * .16); ctx.lineTo(-sz * .08, -sz * .3); ctx.lineTo(-sz * .02, -sz * .18); ctx.fill();
      ctx.fillStyle = '#E87A9A'; ctx.beginPath(); ctx.ellipse(sz * .28, sz * .02, sz * .07, sz * .06, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#2A2C33'; ctx.fillRect(-sz * .07, -sz * .2, sz * .14, sz * .03); ctx.beginPath(); ctx.arc(sz * .14, -sz * .05, sz * .03, 0, TAU); ctx.fill();
      ctx.restore(); break; }
    case 'plumb': { // 다림추 로봇: 적갈색 몸통 + 매달린 놋쇠 추(예고 중엔 크게 흔들려요)
      ctx.save(); ctx.translate(0, wob); const on = f.plT > 0, sw = Math.sin(t * (on ? 14 : 3)) * (on ? .5 : .2);
      ctx.fillStyle = '#B0563A'; ctx.beginPath(); ctx.roundRect(-sz * .22, -sz * .2, sz * .44, sz * .24, sz * .08); ctx.fill(); ctx.fillStyle = '#7A3A24'; ctx.fillRect(-sz * .26, -sz * .26, sz * .52, sz * .06);
      ctx.save(); ctx.translate(0, sz * .04); ctx.rotate(sw); ctx.strokeStyle = '#4A3A2A'; ctx.lineWidth = Math.max(1, sz * .02); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, sz * .18); ctx.stroke(); ctx.fillStyle = on ? '#FFD23F' : '#D4A84A'; ctx.beginPath(); ctx.moveTo(-sz * .07, sz * .18); ctx.lineTo(sz * .07, sz * .18); ctx.lineTo(0, sz * .32); ctx.closePath(); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-sz * .08, -sz * .09, sz * .035, 0, TAU); ctx.arc(sz * .08, -sz * .09, sz * .035, 0, TAU); ctx.fill(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-sz * .07, -sz * .09, sz * .017, 0, TAU); ctx.arc(sz * .09, -sz * .09, sz * .017, 0, TAU); ctx.fill();
      ctx.restore(); break; }
    case 'brace': { // 버팀목 받침대: 나무 A자 받침 + 가로대, 막을 땐 주황으로 번쩍
      ctx.save(); ctx.translate(0, wob); ctx.strokeStyle = f.zap > 0 ? '#E8A03C' : '#8A5A24'; ctx.lineWidth = sz * .08; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-sz * .2, sz * .2); ctx.lineTo(0, -sz * .24); ctx.lineTo(sz * .2, sz * .2); ctx.stroke();
      ctx.strokeStyle = '#B5813C'; ctx.lineWidth = sz * .06; ctx.beginPath(); ctx.moveTo(-sz * .13, sz * .04); ctx.lineTo(sz * .13, sz * .04); ctx.stroke(); ctx.fillStyle = '#2A1A0A'; ctx.beginPath(); ctx.arc(-sz * .06, -sz * .06, sz * .025, 0, TAU); ctx.arc(sz * .06, -sz * .06, sz * .025, 0, TAU); ctx.fill();
      ctx.restore(); break; }
    case 'mimic': { // 미믹 공구함: 숨으면 평범한 갈색 공구함, 예고 땐 덜컥 떨고, 드러나면 뚜껑이 열려 이빨과 눈
      const shk = f.mmT > 0 ? Math.sin(t * 40) * sz * .03 : 0, open = !f.disg && !(f.mmT > 0) ? .5 + .15 * Math.sin(t * 6) : f.mmT > 0 ? .15 : 0; ctx.save(); ctx.translate(shk, f.disg ? 0 : wob);
      ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.ellipse(0, sz * .24, sz * .26, sz * .06, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#B5813C'; ctx.fillRect(-sz * .24, -sz * .04, sz * .48, sz * .26); ctx.strokeStyle = '#7A5223'; ctx.lineWidth = sz * .03; ctx.strokeRect(-sz * .24, -sz * .04, sz * .48, sz * .26);
      if(open > 0){ ctx.fillStyle = '#5A1A1A'; ctx.fillRect(-sz * .22, -sz * .06 - open * sz * .16, sz * .44, open * sz * .16 + sz * .04); ctx.fillStyle = '#FFFFFF'; for(let i = 0; i < 5; i++){ const xx = -sz * .19 + i * sz * .095; ctx.beginPath(); ctx.moveTo(xx, -sz * .04); ctx.lineTo(xx + sz * .04, -sz * .04); ctx.lineTo(xx + sz * .02, -sz * .1); ctx.fill(); } }
      ctx.save(); ctx.translate(0, -sz * .04); ctx.rotate(-open * .9); ctx.fillStyle = '#C9934E'; ctx.fillRect(-sz * .26, -sz * .1, sz * .52, sz * .1); ctx.strokeStyle = '#7A5223'; ctx.strokeRect(-sz * .26, -sz * .1, sz * .52, sz * .1); ctx.fillStyle = '#495057'; ctx.fillRect(-sz * .08, -sz * .16, sz * .16, sz * .05); ctx.restore();
      ctx.fillStyle = '#F2B705'; ctx.fillRect(-sz * .04, -sz * .02, sz * .08, sz * .07);
      if(!f.disg){ ctx.fillStyle = '#FFD43B'; ctx.beginPath(); ctx.arc(-sz * .09, sz * .08, sz * .035, 0, Math.PI * 2); ctx.arc(sz * .09, sz * .08, sz * .035, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#2A1A0A'; ctx.beginPath(); ctx.arc(-sz * .09, sz * .08, sz * .015, 0, Math.PI * 2); ctx.arc(sz * .09, sz * .08, sz * .015, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore(); break; }
    case 'reel': { // 낚싯줄 릴: 파란 얼레 + 손잡이 + 짧은 낚싯대
      ctx.save(); ctx.translate(0, wob); ctx.strokeStyle = '#495057'; ctx.lineWidth = sz * .035; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-sz * .05, sz * .1); ctx.lineTo(sz * .26, -sz * .26); ctx.stroke();
      ctx.fillStyle = '#1C7ED6'; ctx.beginPath(); ctx.arc(-sz * .06, sz * .02, sz * .17, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#0B4F8A'; ctx.lineWidth = sz * .03; ctx.stroke();
      ctx.fillStyle = '#D0EBFF'; ctx.beginPath(); ctx.arc(-sz * .06, sz * .02, sz * .07, 0, Math.PI * 2); ctx.fill(); const a = t * (f.rlT > 0 ? 12 : 2); ctx.strokeStyle = '#F2B705'; ctx.lineWidth = sz * .04; ctx.beginPath(); ctx.moveTo(-sz * .06, sz * .02); ctx.lineTo(-sz * .06 + Math.cos(a) * sz * .15, sz * .02 + Math.sin(a) * sz * .15); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-sz * .1, -sz * .02, sz * .03, 0, Math.PI * 2); ctx.arc(-sz * .01, -sz * .02, sz * .03, 0, Math.PI * 2); ctx.fill();
      ctx.restore(); break; }
    case 'tbox': { // 타이머 상자: 빨간 상자 + 검은 숫자판(카운트다운) + 전선
      ctx.save(); ctx.translate(0, f.tbN > 0 ? Math.sin(t * 30) * sz * .015 : 0); ctx.fillStyle = '#E0352B'; ctx.beginPath(); ctx.roundRect(-sz * .24, -sz * .16, sz * .48, sz * .34, sz * .04); ctx.fill(); ctx.strokeStyle = '#8C1F18'; ctx.lineWidth = sz * .03; ctx.stroke();
      ctx.fillStyle = '#1B1B1F'; ctx.fillRect(-sz * .15, -sz * .1, sz * .3, sz * .14); ctx.fillStyle = f.tbN > 0 ? (f.tbN <= 1 && Math.sin(t * 18) > 0 ? '#FFFFFF' : '#FF4D4D') : '#5A5A62'; ctx.font = `800 ${Math.round(sz * .12)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(f.tbN > 0 ? '0:0' + f.tbN : '-:--', 0, -sz * .03);
      ctx.strokeStyle = '#F2B705'; ctx.lineWidth = sz * .025; ctx.beginPath(); ctx.moveTo(-sz * .2, sz * .1); ctx.quadraticCurveTo(-sz * .3, -sz * .25, -sz * .05, -sz * .22); ctx.stroke(); ctx.strokeStyle = '#2E86C1'; ctx.beginPath(); ctx.moveTo(sz * .2, sz * .1); ctx.quadraticCurveTo(sz * .3, -sz * .25, sz * .05, -sz * .22); ctx.stroke();
      ctx.restore(); break; }
    case 'cord': { // 연장선 로봇: 콘센트(처음 자리)까지 이어진 노란 줄 + 주황 플러그 몸통(두 핀) + 두 눈 · 팽팽하면 줄이 곧고 빨개져요
      if(f.hx != null){ const tx = (f.hx - (f.rx ?? f.x)) * s, ty = (f.hy - (f.ry ?? f.y)) * s, taut = cordTaut(f); ctx.save(); ctx.strokeStyle = taut ? '#F03E3E' : '#FAB005'; ctx.lineWidth = Math.max(2, sz * .05); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, sz * .15); if(taut) ctx.lineTo(tx, ty); else ctx.quadraticCurveTo(tx / 2, ty / 2 + sz * .35, tx, ty); ctx.stroke();
        ctx.fillStyle = '#F1F3F5'; ctx.strokeStyle = '#ADB5BD'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(tx - sz * .13, ty - sz * .13, sz * .26, sz * .26, sz * .05); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#495057'; ctx.beginPath(); ctx.arc(tx - sz * .05, ty, sz * .025, 0, TAU); ctx.arc(tx + sz * .05, ty, sz * .025, 0, TAU); ctx.fill(); ctx.restore(); }
      ctx.save(); ctx.translate(0, wob); ctx.fillStyle = '#ADB5BD'; ctx.fillRect(-sz * .1, -sz * .36, sz * .05, sz * .12); ctx.fillRect(sz * .05, -sz * .36, sz * .05, sz * .12); ctx.fillStyle = '#F59F00'; ctx.beginPath(); ctx.roundRect(-sz * .22, -sz * .24, sz * .44, sz * .42, sz * .1); ctx.fill(); ctx.strokeStyle = '#D9480F'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-sz * .08, -sz * .05, sz * .045, 0, TAU); ctx.arc(sz * .08, -sz * .05, sz * .045, 0, TAU); ctx.fill(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-sz * .08, -sz * .05, sz * .022, 0, TAU); ctx.arc(sz * .08, -sz * .05, sz * .022, 0, TAU); ctx.fill();
      if(cordTaut(f)){ ctx.fillStyle = '#F03E3E'; ctx.font = `800 ${Math.round(sz * .16)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('팽팽', 0, -sz * .42); }
      ctx.restore(); break; }
    case 'vial': { // 수평계 로봇: 초록 가로 막대 몸 + 가운데 노란 기포 창(같은 줄이면 기포가 가운데, 아니면 한쪽으로 쏠림) + 눈
      ctx.save(); ctx.translate(0, wob); const lv = f.y === run.y, tt = performance.now() / 1000;
      ctx.fillStyle = lv ? '#40C057' : '#2B8A3E'; ctx.beginPath(); ctx.roundRect(-sz * .32, -sz * .14, sz * .64, sz * .28, sz * .08); ctx.fill(); ctx.fillStyle = '#212529'; ctx.fillRect(-sz * .3, sz * .12, sz * .08, sz * .12); ctx.fillRect(sz * .22, sz * .12, sz * .08, sz * .12);
      ctx.fillStyle = '#FFF9DB'; ctx.beginPath(); ctx.roundRect(-sz * .16, -sz * .08, sz * .32, sz * .13, sz * .06); ctx.fill(); ctx.strokeStyle = '#495057'; ctx.lineWidth = Math.max(1, sz * .015); ctx.beginPath(); ctx.moveTo(-sz * .04, -sz * .08); ctx.lineTo(-sz * .04, sz * .05); ctx.moveTo(sz * .04, -sz * .08); ctx.lineTo(sz * .04, sz * .05); ctx.stroke();
      const bx = lv ? Math.sin(tt * 8) * sz * .01 : (run.y < f.y ? -1 : 1) * sz * .1; ctx.fillStyle = '#FCC419'; ctx.beginPath(); ctx.ellipse(bx, -sz * .015, sz * .035, sz * .028, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-sz * .22, -sz * .02, sz * .04, 0, TAU); ctx.arc(sz * .22, -sz * .02, sz * .04, 0, TAU); ctx.fill(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-sz * .22, -sz * .02, sz * .02, 0, TAU); ctx.arc(sz * .22, -sz * .02, sz * .02, 0, TAU); ctx.fill();
      if(lv){ ctx.fillStyle = '#F08C00'; ctx.font = `800 ${Math.round(sz * .14)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('수평', 0, -sz * .26); }
      ctx.restore(); break; }
    case 'gauge': { // 압력계 로봇: 남색 둥근 계기판 + 눈금 + 바늘(내 체력 비율), 높으면 바늘이 덜덜 떨고 땀방울
      ctx.save(); ctx.translate(0, wob); const hi = gaugeHigh(), tt = performance.now() / 1000, k = Math.max(0, Math.min(1, run.hp / maxHp()));
      ctx.fillStyle = '#5C7CFA'; ctx.fillRect(-sz * .06, sz * .18, sz * .12, sz * .14); ctx.beginPath(); ctx.arc(0, 0, sz * .28, 0, TAU); ctx.fill();
      ctx.fillStyle = '#F8F9FA'; ctx.beginPath(); ctx.arc(0, 0, sz * .21, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#ADB5BD'; ctx.lineWidth = Math.max(1, sz * .015); for(let i = 0; i <= 6; i++){ const a = Math.PI * (.85 + 1.3 * i / 6); ctx.beginPath(); ctx.moveTo(Math.cos(a) * sz * .15, Math.sin(a) * sz * .15); ctx.lineTo(Math.cos(a) * sz * .19, Math.sin(a) * sz * .19); ctx.stroke(); }
      ctx.strokeStyle = '#FA5252'; ctx.lineWidth = Math.max(1, sz * .02); ctx.beginPath(); ctx.arc(0, 0, sz * .17, Math.PI * (.85 + 1.3 * GAU_P), Math.PI * 2.15); ctx.stroke();
      const a = Math.PI * (.85 + 1.3 * k) + (hi ? Math.sin(tt * 30) * .08 : 0); ctx.strokeStyle = '#212529'; ctx.lineWidth = Math.max(2, sz * .03); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * sz * .17, Math.sin(a) * sz * .17); ctx.stroke();
      ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.arc(0, 0, sz * .03, 0, TAU); ctx.fill();
      if(hi){ ctx.fillStyle = '#74C0FC'; ctx.beginPath(); ctx.arc(sz * .26, -sz * .2 + ((tt * .8) % 1) * sz * .08, sz * .04, 0, TAU); ctx.fill(); }
      ctx.restore(); break; }
    case 'roomba': { // 로봇 청소기: 청록 둥근 몸 + 범퍼 + 빙글 솔, 구석에 끼면(벽 2면 넘게) 빨간 '삐빅' 표시
      ctx.save(); ctx.translate(0, wob); const stuck = studWalls(f) >= RMB_W, tt = performance.now() / 1000;
      ctx.fillStyle = '#1098AD'; ctx.beginPath(); ctx.arc(0, 0, sz * .3, 0, TAU); ctx.fill(); ctx.strokeStyle = '#0B7285'; ctx.lineWidth = Math.max(2, sz * .04); ctx.beginPath(); ctx.arc(0, 0, sz * .3, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      ctx.fillStyle = '#E3FAFC'; ctx.beginPath(); ctx.arc(0, 0, sz * .13, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#495057'; ctx.lineWidth = Math.max(1, sz * .02); for(let k = 0; k < 3; k++){ const a = tt * (stuck ? 3 : 9) + k * TAU / 3; ctx.beginPath(); ctx.moveTo(-sz * .2, sz * .2); ctx.lineTo(-sz * .2 + Math.cos(a) * sz * .1, sz * .2 + Math.sin(a) * sz * .1); ctx.stroke(); }
      ctx.fillStyle = stuck ? '#FA5252' : '#51CF66'; ctx.beginPath(); ctx.arc(0, -sz * .19, sz * .035, 0, TAU); ctx.fill();
      if(stuck){ ctx.fillStyle = '#E03131'; ctx.font = `800 ${Math.round(sz * .14)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('삐빅', 0, -sz * .38); }
      ctx.restore(); break; }
    case 'scaffold': { // 비계 로봇: 주황 쇠파이프 사다리꼴 틀 + 가로 발판 + 눈(곁에 동료가 있으면 그쪽으로 이음 막대, 혼자면 기우뚱 + '흔들')
      ctx.save(); ctx.translate(0, wob); const mt = []; for(const o of foes) if(o !== f && !o.dead && Math.max(Math.abs(o.x - f.x), Math.abs(o.y - f.y)) === 1) mt.push([o.x - f.x, o.y - f.y]); const tt = performance.now() / 1000;
      for(const [dx, dy] of mt){ ctx.strokeStyle = '#FFA94D'; ctx.lineWidth = Math.max(2, sz * .035); ctx.beginPath(); ctx.moveTo(dx * sz * .2, dy * sz * .2); ctx.lineTo(dx * sz * .46, dy * sz * .46); ctx.stroke(); }
      if(!mt.length) ctx.rotate(Math.sin(tt * 6) * .12);
      ctx.strokeStyle = mt.length ? '#D9480F' : '#E67700'; ctx.lineWidth = Math.max(2, sz * .045); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-sz * .2, sz * .26); ctx.lineTo(-sz * .14, -sz * .24); ctx.moveTo(sz * .2, sz * .26); ctx.lineTo(sz * .14, -sz * .24); ctx.moveTo(-sz * .2, sz * .26); ctx.lineTo(sz * .14, -sz * .24); ctx.stroke();
      ctx.fillStyle = '#868E96'; ctx.fillRect(-sz * .2, -sz * .28, sz * .4, sz * .08); ctx.fillRect(-sz * .2, sz * .02, sz * .4, sz * .06);
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-sz * .07, -sz * .12, sz * .045, 0, TAU); ctx.arc(sz * .07, -sz * .12, sz * .045, 0, TAU); ctx.fill(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-sz * .07, -sz * .12, sz * .022, 0, TAU); ctx.arc(sz * .07, -sz * .12, sz * .022, 0, TAU); ctx.fill();
      if(!mt.length){ ctx.fillStyle = '#F08C00'; ctx.font = `800 ${Math.round(sz * .14)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('흔들', 0, -sz * .36); }
      ctx.lineCap = 'butt'; ctx.restore(); break; }
    case 'suction': { // 흡착판 로봇: 보라 둥근 몸 + 눈 + 곁 벽 쪽으로 뻗은 흡착판(붙으면 진하게, 떨어지면 금빛 '뽁')
      ctx.save(); ctx.translate(0, wob); const wl = []; for(const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if(!walk(f.x + dx, f.y + dy)) wl.push([dx, dy]);
      for(const [dx, dy] of wl){ ctx.strokeStyle = '#5F3DC4'; ctx.lineWidth = Math.max(2, sz * .04); ctx.beginPath(); ctx.moveTo(dx * sz * .18, dy * sz * .18); ctx.lineTo(dx * sz * .36, dy * sz * .36); ctx.stroke(); ctx.fillStyle = '#9775FA'; ctx.beginPath(); ctx.ellipse(dx * sz * .4, dy * sz * .4, dy ? sz * .1 : sz * .04, dx ? sz * .1 : sz * .04, 0, 0, TAU); ctx.fill(); }
      ctx.fillStyle = wl.length ? '#7048E8' : '#B197FC'; ctx.beginPath(); ctx.arc(0, 0, sz * .22, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(-sz * .07, -sz * .08, sz * .07, 0, TAU); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-sz * .08, -sz * .02, sz * .045, 0, TAU); ctx.arc(sz * .08, -sz * .02, sz * .045, 0, TAU); ctx.fill(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-sz * .08, -sz * .02, sz * .022, 0, TAU); ctx.arc(sz * .08, -sz * .02, sz * .022, 0, TAU); ctx.fill();
      if(!wl.length){ ctx.fillStyle = '#F08C00'; ctx.font = `800 ${Math.round(sz * .16)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('뽁', 0, -sz * .32); }
      ctx.restore(); break; }
    case 'plate': { // 철판 로봇: 회색 네모 몸통 + 앞에 낀 리벳 철판(떨어지면 몸통에 금빛 틈) + 두 눈
      ctx.save(); ctx.translate(0, wob); const on = !(f.plOff > 0); ctx.fillStyle = '#495057'; ctx.beginPath(); ctx.roundRect(-sz * .22, -sz * .22, sz * .44, sz * .44, sz * .06); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-sz * .08, -sz * .1, sz * .04, 0, TAU); ctx.arc(sz * .08, -sz * .1, sz * .04, 0, TAU); ctx.fill(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-sz * .08, -sz * .1, sz * .02, 0, TAU); ctx.arc(sz * .08, -sz * .1, sz * .02, 0, TAU); ctx.fill();
      if(on){ ctx.fillStyle = '#CED4DA'; ctx.strokeStyle = '#868E96'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(-sz * .26, -sz * .02, sz * .52, sz * .28, sz * .04); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#868E96'; for(const [rx, ry] of [[-.2, .03], [.2, .03], [-.2, .2], [.2, .2]]){ ctx.beginPath(); ctx.arc(sz * rx, sz * ry, sz * .025, 0, TAU); ctx.fill(); } }
      else { ctx.strokeStyle = '#FFB800'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-sz * .12, sz * .04); ctx.lineTo(-sz * .02, sz * .14); ctx.lineTo(sz * .04, sz * .06); ctx.lineTo(sz * .13, sz * .16); ctx.stroke(); ctx.fillStyle = '#FFB800'; ctx.font = `800 ${Math.round(sz * .16)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('맨몸', 0, -sz * .32); }
      ctx.restore(); break; }
    case 'cclamp': { // C클램프 로봇: 파란 C자 몸통 + 나사 손잡이(물면 조여 돌아감) + 두 눈
      ctx.save(); ctx.translate(0, wob); const bite = run.gripF === f, tt = performance.now() / 1000; ctx.strokeStyle = '#4263EB'; ctx.lineWidth = sz * .1; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, sz * .22, Math.PI * .3, Math.PI * 1.7); ctx.stroke();
      ctx.fillStyle = '#ADB5BD'; ctx.fillRect(sz * .12, -sz * .22, sz * .05, bite ? sz * .3 : sz * .2); ctx.fillStyle = '#495057'; ctx.save(); ctx.translate(sz * .145, -sz * .26); ctx.rotate(bite ? tt * 6 : 0); ctx.fillRect(-sz * .1, -sz * .02, sz * .2, sz * .04); ctx.restore();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-sz * .1, -sz * .02, sz * .04, 0, TAU); ctx.arc(-sz * .01, -sz * .02, sz * .04, 0, TAU); ctx.fill(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-sz * .1, -sz * .02, sz * .02, 0, TAU); ctx.arc(-sz * .01, -sz * .02, sz * .02, 0, TAU); ctx.fill();
      if(bite){ ctx.fillStyle = '#5C7CFA'; ctx.font = `800 ${Math.round(sz * .16)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('꽉', 0, -sz * .34); }
      ctx.restore(); break; }
    case 'bellows': { // 풀무 로봇: 갈색 가죽 주머니(부풀면 커짐) + 나무 손잡이 둘 + 앞 쇠 주둥이 + 두 눈
      ctx.save(); ctx.translate(0, wob); const k = f.bwC ? 1.25 + Math.sin(performance.now() / 120) * .04 : 1; ctx.fillStyle = '#8D6E63'; ctx.fillRect(-sz * .3, -sz * .26, sz * .08, sz * .2); ctx.fillRect(sz * .22, -sz * .26, sz * .08, sz * .2);
      ctx.fillStyle = f.bwC ? '#C0703A' : '#A0522D'; ctx.beginPath(); ctx.ellipse(0, 0, sz * .26 * k, sz * .18 * k, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1.2; for(let i = -1; i <= 1; i++){ ctx.beginPath(); ctx.moveTo(i * sz * .08 * k, -sz * .16 * k); ctx.lineTo(i * sz * .08 * k, sz * .16 * k); ctx.stroke(); }
      ctx.fillStyle = '#868E96'; ctx.beginPath(); ctx.moveTo(-sz * .05, sz * .16 * k); ctx.lineTo(sz * .05, sz * .16 * k); ctx.lineTo(sz * .02, sz * .3); ctx.lineTo(-sz * .02, sz * .3); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-sz * .07, -sz * .02, sz * .035, 0, TAU); ctx.arc(sz * .07, -sz * .02, sz * .035, 0, TAU); ctx.fill(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-sz * .07, -sz * .02, sz * .017, 0, TAU); ctx.arc(sz * .07, -sz * .02, sz * .017, 0, TAU); ctx.fill();
      if(f.bwC){ ctx.fillStyle = '#E9C46A'; ctx.font = `800 ${Math.round(sz * .16)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('흐읍', 0, -sz * .32); }
      ctx.restore(); break; }
    case 'seesaw': { // 시소 로봇: 초록 받침 + 기운 판(방어 자세 왼쪽 위·파랑 방패, 공격 자세 오른쪽 위·빨강 망치) + 두 눈
      ctx.save(); ctx.translate(0, wob); const up = !!f.ssUp, ang = (up ? -1 : 1) * .32; ctx.fillStyle = '#2B8A3E'; ctx.beginPath(); ctx.moveTo(-sz * .12, sz * .2); ctx.lineTo(sz * .12, sz * .2); ctx.lineTo(0, -sz * .02); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.translate(0, -sz * .02); ctx.rotate(ang); ctx.fillStyle = '#8D6E63'; ctx.fillRect(-sz * .32, -sz * .04, sz * .64, sz * .07);
      ctx.fillStyle = up ? '#1C7ED6' : '#E03131'; ctx.beginPath(); if(up){ ctx.moveTo(-sz * .3, -sz * .06); ctx.lineTo(-sz * .18, -sz * .06); ctx.lineTo(-sz * .18, -sz * .16); ctx.quadraticCurveTo(-sz * .24, -sz * .22, -sz * .3, -sz * .16); } else { ctx.rect(sz * .2, -sz * .2, sz * .1, sz * .14); } ctx.fill(); ctx.restore();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-sz * .05, sz * .1, sz * .03, 0, TAU); ctx.arc(sz * .05, sz * .1, sz * .03, 0, TAU); ctx.fill(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-sz * .05, sz * .1, sz * .015, 0, TAU); ctx.arc(sz * .05, sz * .1, sz * .015, 0, TAU); ctx.fill();
      ctx.restore(); break; }
    case 'jack': { // 잭 로봇: 노란 마름모 잭(올라갈수록 키가 커짐) + 위 받침판 + 두 눈, 옆에 칸 4개
      ctx.save(); ctx.translate(0, wob); const jn = f.jkN || 0, hgt = sz * (.12 + jn * .035); ctx.fillStyle = '#4B5563'; ctx.fillRect(-sz * .24, sz * .16, sz * .48, sz * .06);
      ctx.strokeStyle = '#E8B931'; ctx.lineWidth = sz * .05; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(0, sz * .16); ctx.lineTo(-sz * .18, sz * .16 - hgt); ctx.lineTo(0, sz * .16 - hgt * 2); ctx.lineTo(sz * .18, sz * .16 - hgt); ctx.closePath(); ctx.stroke();
      ctx.strokeStyle = '#6B7280'; ctx.lineWidth = sz * .025; ctx.beginPath(); ctx.moveTo(-sz * .18, sz * .16 - hgt); ctx.lineTo(sz * .18, sz * .16 - hgt); ctx.stroke();
      const ty = sz * .16 - hgt * 2; ctx.fillStyle = '#B8860B'; ctx.fillRect(-sz * .2, ty - sz * .06, sz * .4, sz * .06);
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-sz * .07, sz * .16 - hgt, sz * .035, 0, TAU); ctx.arc(sz * .07, sz * .16 - hgt, sz * .035, 0, TAU); ctx.fill(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-sz * .07, sz * .16 - hgt, sz * .017, 0, TAU); ctx.arc(sz * .07, sz * .16 - hgt, sz * .017, 0, TAU); ctx.fill();
      for(let i = 0; i < JK_MAX; i++){ ctx.fillStyle = i < jn ? '#E8B931' : 'rgba(0,0,0,.15)'; ctx.fillRect(sz * .27, sz * .14 - i * sz * .07, sz * .07, sz * .05); }
      ctx.restore(); break; }
    case 'ratchet': { // 라쳇 렌치 로봇: 주황 몸통 + 렌치 머리(톱니) + 두 눈, 조인 만큼 머리 위 톱니 칸이 차요
      ctx.save(); ctx.translate(0, wob); const rn = f.rtN || 0; ctx.fillStyle = '#C2410C'; ctx.beginPath(); ctx.roundRect(-sz * .2, -sz * .04, sz * .4, sz * .26, sz * .06); ctx.fill();
      ctx.strokeStyle = '#7C2D12'; ctx.lineWidth = sz * .06; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sz * .14, -sz * .02); ctx.lineTo(sz * .3, -sz * .22); ctx.stroke();
      ctx.fillStyle = '#9CA3AF'; ctx.beginPath(); ctx.arc(sz * .32, -sz * .25, sz * .09, 0, TAU); ctx.fill(); ctx.fillStyle = '#4B5563'; for(let i = 0; i < 8; i++){ const a = i / 8 * TAU + (rn * .4); ctx.beginPath(); ctx.arc(sz * .32 + Math.cos(a) * sz * .09, -sz * .25 + Math.sin(a) * sz * .09, sz * .022, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-sz * .08, sz * .07, sz * .035, 0, TAU); ctx.arc(sz * .06, sz * .07, sz * .035, 0, TAU); ctx.fill(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-sz * .07, sz * .07, sz * .017, 0, TAU); ctx.arc(sz * .07, sz * .07, sz * .017, 0, TAU); ctx.fill();
      for(let i = 0; i < RT_MAX; i++){ ctx.fillStyle = i < rn ? '#F97316' : 'rgba(0,0,0,.15)'; ctx.fillRect(-sz * .2 + i * sz * .1, -sz * .16, sz * .08, sz * .06); }
      ctx.restore(); break; }
    case 'dustpan': { // 쓰레받기 로봇: 청록 쓰레받기 + 손잡이 + 두 눈, 담은 만큼 위에 부스러기 더미
      ctx.save(); ctx.translate(0, wob); const pn = f.panN || 0, gk = 1 + pn * .06; ctx.scale(gk, gk);
      ctx.strokeStyle = '#1E7F70'; ctx.lineWidth = sz * .05; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sz * .16, -sz * .02); ctx.lineTo(sz * .3, -sz * .3); ctx.stroke();
      ctx.fillStyle = '#2FB5A0'; ctx.beginPath(); ctx.moveTo(-sz * .26, sz * .2); ctx.lineTo(sz * .26, sz * .2); ctx.lineTo(sz * .2, -sz * .08); ctx.lineTo(-sz * .2, -sz * .08); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#1E7F70'; ctx.fillRect(-sz * .26, sz * .16, sz * .52, sz * .04);
      if(pn > 0){ ctx.fillStyle = '#A88A64'; for(let i = 0; i < pn * 2; i++){ ctx.beginPath(); ctx.arc(-sz * .14 + (i % 4) * sz * .09, -sz * .1 - Math.floor(i / 4) * sz * .06, sz * .04, 0, TAU); ctx.fill(); } }
      if(f.zap > 0){ ctx.fillStyle = '#C7B98E'; for(let i = 0; i < 4; i++){ ctx.beginPath(); ctx.arc(-sz * .3 + i * sz * .05, sz * .18 - i * sz * .02, sz * .02, 0, TAU); ctx.fill(); } }
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-sz * .08, sz * .06, sz * .035, 0, TAU); ctx.arc(sz * .08, sz * .06, sz * .035, 0, TAU); ctx.fill(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-sz * .07, sz * .06, sz * .017, 0, TAU); ctx.arc(sz * .09, sz * .06, sz * .017, 0, TAU); ctx.fill();
      ctx.restore(); break; }
    case 'hone': { // 숫돌 로봇: 회색 몸통 위 숫돌 받침 + 두 눈, 갈 땐 노란 불꽃
      ctx.save(); ctx.translate(0, wob); ctx.fillStyle = '#6C7A89'; ctx.beginPath(); ctx.roundRect(-sz * .2, -sz * .06, sz * .4, sz * .26, sz * .05); ctx.fill();
      ctx.fillStyle = '#B08D57'; ctx.beginPath(); ctx.roundRect(-sz * .24, -sz * .18, sz * .48, sz * .1, sz * .03); ctx.fill(); ctx.strokeStyle = '#8A6A3A'; ctx.lineWidth = sz * .015; for(let i = -2; i <= 2; i++){ ctx.beginPath(); ctx.moveTo(i * sz * .08, -sz * .17); ctx.lineTo(i * sz * .08 + sz * .03, -sz * .09); ctx.stroke(); }
      if(f.zap > 0){ ctx.fillStyle = '#FFD23F'; for(let i = 0; i < 4; i++){ const a = -Math.PI / 2 + (i - 1.5) * .5; ctx.beginPath(); ctx.arc(Math.cos(a) * sz * .32, -sz * .14 + Math.sin(a) * sz * .2, sz * .025, 0, TAU); ctx.fill(); } }
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-sz * .08, sz * .06, sz * .035, 0, TAU); ctx.arc(sz * .08, sz * .06, sz * .035, 0, TAU); ctx.fill(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-sz * .07, sz * .06, sz * .017, 0, TAU); ctx.arc(sz * .09, sz * .06, sz * .017, 0, TAU); ctx.fill();
      ctx.restore(); break; }
    case 'mender': { // 수리 공구함: 초록 상자 + 손잡이 + 흰 십자, 고칠 땐 렌치가 반짝
      ctx.save(); ctx.translate(0, wob); ctx.strokeStyle = '#2A6E34'; ctx.lineWidth = sz * .04; ctx.beginPath(); ctx.moveTo(-sz * .08, -sz * .14); ctx.lineTo(-sz * .08, -sz * .22); ctx.lineTo(sz * .08, -sz * .22); ctx.lineTo(sz * .08, -sz * .14); ctx.stroke();
      ctx.fillStyle = '#3FA34D'; ctx.beginPath(); ctx.roundRect(-sz * .22, -sz * .14, sz * .44, sz * .32, sz * .05); ctx.fill(); ctx.fillStyle = '#2A6E34'; ctx.fillRect(-sz * .22, -sz * .03, sz * .44, sz * .03);
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-sz * .03, -sz * .1, sz * .06, sz * .16); ctx.fillRect(-sz * .08, -sz * .05, sz * .16, sz * .06);
      if(f.zap > 0){ ctx.strokeStyle = '#C9D3DD'; ctx.lineWidth = sz * .05; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sz * .2, -sz * .24); ctx.lineTo(sz * .32, -sz * .36); ctx.stroke(); }
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-sz * .1, sz * .1, sz * .03, 0, TAU); ctx.arc(sz * .1, sz * .1, sz * .03, 0, TAU); ctx.fill(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-sz * .09, sz * .1, sz * .015, 0, TAU); ctx.arc(sz * .11, sz * .1, sz * .015, 0, TAU); ctx.fill();
      ctx.restore(); break; }
    case 'fogger': { // 연기 깡통: 회색 깡통 + 빨간 꼭지 + 위로 피어오르는 연기
      ctx.save(); ctx.translate(0, wob); ctx.fillStyle = '#8C93A8'; ctx.beginPath(); ctx.roundRect(-sz * .17, -sz * .16, sz * .34, sz * .34, sz * .06); ctx.fill(); ctx.fillStyle = '#6E7690'; ctx.fillRect(-sz * .17, -sz * .04, sz * .34, sz * .05);
      ctx.fillStyle = '#E0352B'; ctx.fillRect(-sz * .05, -sz * .25, sz * .1, sz * .09); ctx.fillStyle = 'rgba(201,206,219,.8)'; for(let i = 0; i < 3; i++){ const k = (t * .8 + i / 3) % 1; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.arc(Math.sin(k * 6 + i) * sz * .06, -sz * (.3 + k * .25), sz * (.05 + k * .06), 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-sz * .07, sz * .08, sz * .035, 0, TAU); ctx.arc(sz * .07, sz * .08, sz * .035, 0, TAU); ctx.fill(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-sz * .06, sz * .08, sz * .017, 0, TAU); ctx.arc(sz * .08, sz * .08, sz * .017, 0, TAU); ctx.fill();
      ctx.restore(); break; }
    case 'sprayer': { // 페인트 분무기: 분홍 통 + 손잡이 + 노즐, 예고 중엔 노즐에서 물감 방울
      ctx.save(); ctx.translate(0, wob); const on = f.cnT > 0;
      ctx.fillStyle = '#FF4F8B'; ctx.beginPath(); ctx.roundRect(-sz * .2, -sz * .14, sz * .3, sz * .3, sz * .07); ctx.fill(); ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-sz * .2, -sz * .02, sz * .3, sz * .05);
      ctx.fillStyle = '#5A6070'; ctx.fillRect(-sz * .1, -sz * .26, sz * .1, sz * .12); ctx.fillRect(0, -sz * .26, sz * .2, sz * .05); ctx.fillStyle = on ? '#FF2D55' : '#3A3F4A'; ctx.beginPath(); ctx.arc(sz * .22, -sz * .235, sz * .035, 0, TAU); ctx.fill();
      if(on){ ctx.fillStyle = '#FF7AA8'; for(let i = 0; i < 3; i++){ const k = (t * 3 + i / 3) % 1; ctx.beginPath(); ctx.arc(sz * (.26 + k * .18), -sz * .235 + (i - 1) * k * sz * .12, sz * .03, 0, TAU); ctx.fill(); } }
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-sz * .1, sz * .06, sz * .035, 0, TAU); ctx.arc(0, sz * .06, sz * .035, 0, TAU); ctx.fill(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-sz * .09, sz * .06, sz * .017, 0, TAU); ctx.arc(sz * .01, sz * .06, sz * .017, 0, TAU); ctx.fill();
      ctx.restore(); break; }
    case 'grinder': { // 그라인더: 초록 몸통 + 둥근 연마 원판(예고 중엔 빨리 돌며 불티)
      ctx.save(); ctx.translate(0, wob); const on = f.grT > 0, sp = t * (on ? 30 : 6);
      ctx.fillStyle = '#3A8F6B'; ctx.beginPath(); ctx.roundRect(-sz * .26, -sz * .12, sz * .36, sz * .2, sz * .08); ctx.fill(); ctx.fillStyle = '#2A2F3A'; ctx.fillRect(-sz * .32, -sz * .06, sz * .08, sz * .08);
      ctx.fillStyle = '#B9C2CC'; ctx.beginPath(); ctx.arc(sz * .18, -sz * .02, sz * .17, 0, TAU); ctx.fill(); ctx.strokeStyle = '#6A7480'; ctx.lineWidth = Math.max(1, sz * .025); for(let i = 0; i < 4; i++){ const a = sp + i * Math.PI / 2; ctx.beginPath(); ctx.moveTo(sz * .18, -sz * .02); ctx.lineTo(sz * .18 + Math.cos(a) * sz * .16, -sz * .02 + Math.sin(a) * sz * .16); ctx.stroke(); }
      if(on){ ctx.fillStyle = '#FFD23F'; for(let i = 0; i < 4; i++){ const a = sp * .7 + i * 1.6; ctx.beginPath(); ctx.arc(sz * .18 + Math.cos(a) * sz * .26, -sz * .02 + Math.sin(a) * sz * .26, sz * .025, 0, TAU); ctx.fill(); } }
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-sz * .14, -sz * .04, sz * .035, 0, TAU); ctx.arc(-sz * .04, -sz * .04, sz * .035, 0, TAU); ctx.fill(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-sz * .13, -sz * .04, sz * .017, 0, TAU); ctx.arc(-sz * .03, -sz * .04, sz * .017, 0, TAU); ctx.fill();
      ctx.restore(); break; }
    case 'tacker': { // 타카 총: 회청색 몸통 + 손잡이 + 앞쪽 철심 탄창, 예고 중엔 총구가 빨갛게
      ctx.save(); ctx.translate(0, wob); const on = f.tkT > 0;
      ctx.fillStyle = '#6A7A90'; ctx.beginPath(); ctx.roundRect(-sz * .26, -sz * .2, sz * .5, sz * .22, sz * .06); ctx.fill();
      ctx.fillStyle = '#3A4558'; ctx.save(); ctx.rotate(.25); ctx.fillRect(-sz * .2, -sz * .02, sz * .11, sz * .3); ctx.restore();
      ctx.fillStyle = '#C9D3E0'; ctx.fillRect(-sz * .2, -sz * .26, sz * .36, sz * .06); ctx.fillStyle = on ? '#FF3B30' : '#2A3242'; ctx.fillRect(sz * .22, -sz * .15, sz * .07, sz * .12);
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-sz * .08, -sz * .1, sz * .04, 0, TAU); ctx.arc(sz * .04, -sz * .1, sz * .04, 0, TAU); ctx.fill(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-sz * .07, -sz * .1, sz * .02, 0, TAU); ctx.arc(sz * .05, -sz * .1, sz * .02, 0, TAU); ctx.fill();
      ctx.restore(); break; }
    case 'torch': { // 용접 토치: 회색 가스통 + 주황 손잡이 + 끝의 파란 불꽃(예고 중엔 크게 일렁)
      ctx.save(); ctx.translate(0, wob); const on = f.tchT > 0;
      ctx.fillStyle = '#7A808C'; ctx.beginPath(); ctx.roundRect(-sz * .14, -sz * .2, sz * .28, sz * .44, sz * .1); ctx.fill(); ctx.fillStyle = '#5A606B'; ctx.fillRect(-sz * .06, -sz * .27, sz * .12, sz * .08);
      ctx.fillStyle = '#FF8A1F'; ctx.save(); ctx.rotate(-.6); ctx.fillRect(-sz * .04, -sz * .42, sz * .08, sz * .2); ctx.restore();
      const fl = (on ? 1.8 : 1) * (1 + .15 * Math.sin(t * 20)); ctx.fillStyle = on ? '#FF8A1F' : '#5AC8FA'; ctx.beginPath(); ctx.ellipse(sz * .24, -sz * .38, sz * .05 * fl, sz * .1 * fl, .9, 0, TAU); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-sz * .05, -sz * .05, sz * .04, 0, TAU); ctx.arc(sz * .05, -sz * .05, sz * .04, 0, TAU); ctx.fill(); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-sz * .05, -sz * .05, sz * .02, 0, TAU); ctx.arc(sz * .05, -sz * .05, sz * .02, 0, TAU); ctx.fill();
      ctx.restore(); break; }
    case 'laser': { // 레이저 수평기: 노란 몸통 + 가운데 기포 수평관 + 빨간 렌즈, 예고 중엔 렌즈가 깜빡
      ctx.save(); ctx.translate(0, wob); const on = f.lzT > 0;
      ctx.fillStyle = '#3A3D45'; ctx.fillRect(-sz * .2, sz * .14, sz * .08, sz * .12); ctx.fillRect(sz * .12, sz * .14, sz * .08, sz * .12);
      ctx.fillStyle = '#FFC233'; ctx.beginPath(); ctx.roundRect(-sz * .3, -sz * .16, sz * .6, sz * .32, sz * .07); ctx.fill();
      ctx.fillStyle = '#E8FFF0'; ctx.beginPath(); ctx.roundRect(-sz * .16, -sz * .07, sz * .32, sz * .1, sz * .05); ctx.fill(); ctx.fillStyle = '#34C759'; ctx.beginPath(); ctx.arc(Math.sin(t * 2) * sz * .06, -sz * .02, sz * .035, 0, TAU); ctx.fill();
      ctx.fillStyle = on && Math.sin(t * 25) > 0 ? '#FF3B30' : '#B0201A'; ctx.beginPath(); ctx.arc(sz * .3, 0, sz * .07, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(-sz * .3, 0, sz * .07, 0, TAU); ctx.fill();
      ctx.restore(); break; }
    case 'mirror': { // 번쩍 손거울: 손잡이 + 둥근 거울, 번쩍일 땐 반짝이 빛줄기
      ctx.save(); ctx.translate(0, wob); const sh = !!f.shine;
      ctx.fillStyle = '#B98A55'; ctx.fillRect(-sz * .04, sz * .06, sz * .08, sz * .22);
      ctx.fillStyle = '#7C8A99'; ctx.beginPath(); ctx.arc(0, -sz * .08, sz * .24, 0, TAU); ctx.fill();
      ctx.fillStyle = sh ? '#EAF6FF' : '#A9B4BF'; ctx.beginPath(); ctx.arc(0, -sz * .08, sz * .19, 0, TAU); ctx.fill();
      ctx.fillStyle = sh ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.ellipse(-sz * .07, -sz * .14, sz * .05, sz * .09, -.6, 0, TAU); ctx.fill();
      ctx.fillStyle = '#2A2C33'; ctx.fillRect(-sz * .08, -sz * .07, sz * .04, sz * .04); ctx.fillRect(sz * .05, -sz * .07, sz * .04, sz * .04);
      if(sh){ ctx.strokeStyle = 'rgba(255,214,90,.9)'; ctx.lineWidth = Math.max(1.5, sz * .03); for(let i = 0; i < 6; i++){ const a = i / 6 * TAU + t * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * sz * .28, -sz * .08 + Math.sin(a) * sz * .28); ctx.lineTo(Math.cos(a) * sz * .38, -sz * .08 + Math.sin(a) * sz * .38); ctx.stroke(); } }
      ctx.restore(); break; }
    case 'mallet': { // 고무망치 로봇: 하늘색 몸 + 고무망치, 예고 중엔 망치를 머리 위로
      ctx.save(); ctx.translate(0, wob); const up = f.windT > 0;
      ctx.fillStyle = '#1F6F9E'; ctx.fillRect(-sz * .2, sz * .14, sz * .1, sz * .12); ctx.fillRect(sz * .1, sz * .14, sz * .1, sz * .12);
      ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-sz * .25, -sz * .2, sz * .5, sz * .38, sz * .08); ctx.fill();
      ctx.fillStyle = '#E6F4FC'; ctx.fillRect(-sz * .17, -sz * .12, sz * .34, sz * .12); ctx.fillStyle = '#2A2C33'; ctx.fillRect(-sz * .11, -sz * .09, sz * .06, sz * .06); ctx.fillRect(sz * .05, -sz * .09, sz * .06, sz * .06);
      ctx.save(); ctx.translate(sz * .24, -sz * .02); ctx.rotate(up ? -.35 + Math.sin(t * 30) * .08 : 1.9);
      ctx.fillStyle = '#C98B4F'; ctx.fillRect(-sz * .025, -sz * .34, sz * .05, sz * .34); ctx.fillStyle = up ? '#E0352B' : '#3A3D45'; ctx.beginPath(); ctx.roundRect(-sz * .12, -sz * .44, sz * .24, sz * .12, sz * .04); ctx.fill(); ctx.restore();
      if(up){ ctx.font = `900 ${sz * .26}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#E0352B'; ctx.fillText('!', -sz * .02, -sz * .3); }
      ctx.restore(); break; }
    case 'swap': { // 뒤바뀜 요술 상자: 보라 상자 + 노란 물음표, 예고 중엔 떨며 ?!
      const sh = f.swapT > 0 ? Math.sin(t * 40) * sz * .03 : 0; ctx.save(); ctx.translate(sh, wob);
      ctx.fillStyle = '#6B3FB8'; ctx.fillRect(-sz * .26, -sz * .2, sz * .52, sz * .44); ctx.fillStyle = col; ctx.fillRect(-sz * .29, -sz * .3, sz * .58, sz * .14);
      ctx.fillStyle = '#FFD23F'; ctx.fillRect(-sz * .04, -sz * .3, sz * .08, sz * .54); ctx.font = `900 ${sz * .3}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#FFE38A'; ctx.fillText(f.swapT > 0 ? '!' : '?', sz * .14, sz * .14);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-sz * .14, sz * .02, sz * .05, 0, TAU); ctx.fill(); ctx.fillStyle = '#2A2C33'; ctx.beginPath(); ctx.arc(-sz * .13, sz * .03, sz * .025, 0, TAU); ctx.fill();
      ctx.restore(); break; }
    case 'clockbot': { // 자명종 로봇: 노란 시계 몸 + 종 두 개 + 남은 숫자
      const sh = f.tick <= 2 ? Math.sin(t * 40) * sz * .02 : 0; ctx.save(); ctx.translate(sh, wob);
      ctx.fillStyle = '#B9822A'; for(const sd of [-1, 1]){ ctx.beginPath(); ctx.arc(sd * sz * .17, -sz * .24, sz * .1, Math.PI, 0); ctx.fill(); }
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, sz * .27, 0, TAU); ctx.fill(); ctx.fillStyle = '#FFFDF5'; ctx.beginPath(); ctx.arc(0, 0, sz * .2, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#2A2C33'; ctx.lineWidth = Math.max(1.5, sz * .03); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -sz * .13); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(t * 3) * sz * .1, Math.sin(t * 3) * sz * .1); ctx.stroke();
      ctx.strokeStyle = '#6E7380'; ctx.beginPath(); ctx.moveTo(-sz * .18, sz * .22); ctx.lineTo(-sz * .24, sz * .32); ctx.moveTo(sz * .18, sz * .22); ctx.lineTo(sz * .24, sz * .32); ctx.stroke();
      if(f.tick != null && f.tick < RING_T){ ctx.fillStyle = f.tick <= 2 ? '#E0352B' : '#B9822A'; ctx.font = `900 ${sz * .2}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(Math.max(0, f.tick), 0, -sz * .48); ctx.textBaseline = 'alphabetic'; }
      ctx.restore(); break; }
    case 'spring': { // 용수철 인형: 은색 용수철 위 청록 머리, 움츠리면 납작, 어지러우면 별
      const coil = f.tele ? .55 : f.pop > 0 ? 1.35 : 1 + Math.sin(t * 6 + (f.x || 0)) * .08; if(f.pop > 0) f.pop -= 1 / 60;
      const sh = f.tele ? Math.sin(t * 50) * sz * .015 : 0, top = sz * .28 - sz * .3 * coil;
      ctx.strokeStyle = '#9AA1AB'; ctx.lineWidth = Math.max(2, sz * .045); ctx.lineCap = 'round'; ctx.beginPath();
      for(let i = 0; i <= 16; i++){ const k = i / 16, yy = sz * .28 + (top - sz * .28) * k; ctx.lineTo(sh + Math.sin(k * Math.PI * 6) * sz * .14, yy); } ctx.stroke();
      ctx.fillStyle = '#6E7380'; rr(-sz * .2, sz * .24, sz * .4, sz * .08, sz * .03); ctx.fill();
      ctx.fillStyle = f.flash > 0 ? '#FFFFFF' : f.col; ctx.beginPath(); ctx.arc(sh, top - sz * .12, sz * .18, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sh - sz * .06, top - sz * .14, sz * .045, 0, TAU); ctx.arc(sh + sz * .06, top - sz * .14, sz * .045, 0, TAU); ctx.fill();
      ctx.fillStyle = '#1E2A33'; if(f.dizzy > 0){ ctx.font = `900 ${sz * .09}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('×', sh - sz * .06, top - sz * .14); ctx.fillText('×', sh + sz * .06, top - sz * .14); ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#FFB800'; for(let i = 0; i < 3; i++){ const a = t * 4 + i * 2.1; ctx.beginPath(); ctx.arc(Math.cos(a) * sz * .22, top - sz * .36 + Math.sin(a) * sz * .06, sz * .04, 0, TAU); ctx.fill(); } }
      else { ctx.beginPath(); ctx.arc(sh - sz * .06, top - sz * .13, sz * .02, 0, TAU); ctx.arc(sh + sz * .06, top - sz * .13, sz * .02, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#E8456B'; ctx.beginPath(); ctx.arc(sh, top - sz * .32, sz * .04, 0, TAU); ctx.fill();
      break; }
    case 'lid': { // 냄비뚜껑 기사: 회색 냄비 몸통 + 둥근 뚜껑 방패(막을 땐 앞, 들면 머리 위로 + 노란 !)
      const up = !lidUp(f);
      ctx.fillStyle = f.flash > 0 ? '#FFFFFF' : '#6E7A8A'; rr(-sz * .22, -sz * .14 + wob, sz * .44, sz * .38, sz * .08); ctx.fill(); ctx.strokeStyle = '#3E4A55'; ctx.lineWidth = Math.max(1.2, sz * .03); ctx.stroke();
      ctx.fillStyle = '#3E4A55'; rr(-sz * .32, -sz * .08 + wob, sz * .1, sz * .05, sz * .02); ctx.fill(); rr(sz * .22, -sz * .08 + wob, sz * .1, sz * .05, sz * .02); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-sz * .07, sz * .02 + wob, sz * .045, 0, TAU); ctx.arc(sz * .07, sz * .02 + wob, sz * .045, 0, TAU); ctx.fill();
      ctx.fillStyle = '#1E2A33'; ctx.beginPath(); ctx.arc(-sz * .07, sz * .03 + wob, sz * .02, 0, TAU); ctx.arc(sz * .07, sz * .03 + wob, sz * .02, 0, TAU); ctx.fill();
      const ly = up ? -sz * .42 + Math.sin(t * 8) * sz * .02 : sz * .04, lx = up ? 0 : (f.face || 1) * sz * .12;
      ctx.save(); ctx.translate(lx, ly + wob); ctx.globalAlpha = up ? .9 : 1;
      const g = ctx.createLinearGradient(0, -sz * .2, 0, sz * .2); g.addColorStop(0, '#E9EEF4'); g.addColorStop(1, f.col); ctx.fillStyle = g;
      ctx.beginPath(); if(up) ctx.ellipse(0, 0, sz * .3, sz * .1, 0, 0, TAU); else ctx.ellipse(0, 0, sz * .2, sz * .3, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#5B6573'; ctx.lineWidth = Math.max(1.2, sz * .035); ctx.stroke();
      ctx.fillStyle = '#3E4A55'; ctx.beginPath(); if(up) ctx.arc(0, -sz * .1, sz * .05, 0, TAU); else ctx.arc(0, 0, sz * .05, 0, TAU); ctx.fill(); ctx.restore();
      if(up){ ctx.fillStyle = '#FFB800'; ctx.font = `900 ${sz * .24}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('!', 0, -sz * .58 + wob); }
      break; }
    case 'oil': { // 기름 깡통: 회색 깡통 + 빨간 띠 + 긴 주둥이, 기름칠 직전엔 주둥이 끝에 노란 방울
      ctx.fillStyle = f.flash > 0 ? '#FFFFFF' : '#7A8A99'; rr(-sz * .24, -sz * .2 + wob, sz * .48, sz * .44, sz * .06); ctx.fill(); ctx.strokeStyle = '#3E4A55'; ctx.lineWidth = Math.max(1.2, sz * .03); ctx.stroke();
      ctx.fillStyle = '#E0352B'; ctx.fillRect(-sz * .24, -sz * .02 + wob, sz * .48, sz * .1);
      ctx.strokeStyle = '#3E4A55'; ctx.lineWidth = Math.max(2, sz * .05); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sz * .12, -sz * .2 + wob); ctx.lineTo(sz * .38, -sz * .42 + wob); ctx.stroke();
      ctx.beginPath(); ctx.arc(-sz * .04, -sz * .26 + wob, sz * .1, Math.PI, 0); ctx.stroke();
      if(f.cd <= 1){ ctx.fillStyle = '#F2C14E'; ctx.beginPath(); ctx.arc(sz * .4, -sz * .36 + wob + Math.abs(Math.sin(t * 6)) * sz * .06, sz * .06, 0, TAU); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,.45)'; rr(-sz * .19, -sz * .16 + wob, sz * .06, sz * .3, sz * .03); ctx.fill(); break; }
    case 'nest': { // 엮은 지푸라기 둥지 + 안에 먼지 뭉치 셋, 낳기 직전엔 들썩
      const pul = f.cd === 1 ? Math.abs(Math.sin(t * 12)) * .08 : 0; ctx.save(); ctx.scale(1 + pul, 1 - pul * .6);
      ctx.fillStyle = f.flash > 0 ? '#FFFFFF' : '#A88A64'; ctx.beginPath(); ctx.ellipse(0, sz * .14, sz * .42, sz * .22, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#7A5E3C'; ctx.lineWidth = Math.max(1.2, sz * .03);
      for(let i = 0; i < 7; i++){ const a = -.2 + i * .45; ctx.beginPath(); ctx.ellipse(0, sz * .14, sz * (.42 - (i % 2) * .05), sz * (.2 - (i % 3) * .03), a * .15, Math.PI * (.05 + i * .01), Math.PI * (.95 - i * .01)); ctx.stroke(); }
      for(let i = 0; i < 3; i++){ const bx = (i - 1) * sz * .17, by = -sz * .02 - (i === 1 ? sz * .06 : 0) + Math.sin(t * 4 + i) * sz * .02; ctx.fillStyle = '#9A9DA5'; ctx.beginPath(); for(let j = 0; j < 10; j++){ const a = j / 10 * TAU, r = sz * (.1 + (j % 2) * .025); ctx.lineTo(bx + Math.cos(a) * r, by + Math.sin(a) * r); } ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx - sz * .03, by - sz * .01, sz * .025, 0, TAU); ctx.arc(bx + sz * .03, by - sz * .01, sz * .025, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = '#7A5E3C'; ctx.beginPath(); ctx.ellipse(0, sz * .1, sz * .42, sz * .12, 0, 0, Math.PI); ctx.stroke(); ctx.restore();
      if(f.cd === 1){ ctx.fillStyle = '#E0352B'; ctx.font = `800 ${sz * .26}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('!', 0, -sz * .3); }
      break; }
    case 'fire': { // 폭죽 상자: 빨간 상자 + 노란 띠 + 심지, 불붙으면 불꽃과 남은 턴
      const lit = f.fuseT > 0, sh = lit ? Math.sin(t * 40) * sz * .02 : 0; ctx.translate(sh, 0);
      ctx.fillStyle = f.flash > 0 ? '#fff' : '#E0352B'; rr(-sz * .26, -sz * .2 + wob, sz * .52, sz * .46, sz * .06); ctx.fill(); ctx.fillStyle = '#FFD23F'; ctx.fillRect(-sz * .26, -sz * .02 + wob, sz * .52, sz * .08);
      ctx.fillStyle = '#FFFFFF'; ctx.font = `900 ${sz * .16}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('★', 0, sz * .2 + wob);
      ctx.strokeStyle = '#5A3A20'; ctx.lineWidth = sz * .035; ctx.beginPath(); ctx.moveTo(0, -sz * .2 + wob); ctx.quadraticCurveTo(sz * .1, -sz * .32 + wob, sz * .04, -sz * .4 + wob); ctx.stroke();
      if(lit){ const fl = .5 + Math.random() * .5; ctx.fillStyle = '#FFD23F'; ctx.beginPath(); ctx.arc(sz * .04, -sz * .42 + wob, sz * .06 * (1 + fl), 0, TAU); ctx.fill(); ctx.fillStyle = '#FF5A1F'; ctx.beginPath(); ctx.arc(sz * .04, -sz * .42 + wob, sz * .035, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(224,53,43,.55)'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.strokeRect(-s * 1.5 + s * .5 - s * .5, -s * 1.5 + s * .5 - s * .5, s * 3, s * 3); ctx.setLineDash([]);
        ctx.fillStyle = '#E0352B'; ctx.font = `900 ${sz * .3}px Pretendard Variable, sans-serif`; ctx.fillText(String(f.fuseT), 0, -sz * .55); }
      break; }
    case 'mole': { // 뿅 두더지: 숨으면 흙더미만 꿈틀, 솟으면 갈색 몸 + 분홍 코 + 안전모
      if(f.under !== false){ ctx.fillStyle = '#B08A62'; ctx.beginPath(); ctx.ellipse(0, sz * .22, sz * .34, sz * .16, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#8A6A4A'; for(let i = 0; i < 4; i++){ ctx.beginPath(); ctx.arc(-sz * .2 + i * sz * .13, sz * .14 + Math.sin(t * 7 + i) * sz * .03, sz * .045, 0, TAU); ctx.fill(); } break; }
      const pp = f.pop > 0 ? f.pop : 0; if(f.pop > 0) f.pop -= 1 / 60; ctx.save(); ctx.translate(0, pp * sz * .5);
      ctx.fillStyle = '#B08A62'; ctx.beginPath(); ctx.ellipse(0, sz * .28, sz * .34, sz * .1, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = f.flash > 0 ? '#fff' : '#9A6B4A'; ctx.beginPath(); ctx.ellipse(0, sz * .02 + wob, sz * .22, sz * .28, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#FFB0C0'; ctx.beginPath(); ctx.arc(0, sz * .02 + wob, sz * .06, 0, TAU); ctx.fill(); ctx.fillStyle = '#2B2440'; ctx.beginPath(); ctx.arc(-sz * .09, -sz * .07 + wob, sz * .03, 0, TAU); ctx.arc(sz * .09, -sz * .07 + wob, sz * .03, 0, TAU); ctx.fill();
      ctx.fillStyle = '#FFC83D'; ctx.beginPath(); ctx.arc(0, -sz * .18 + wob, sz * .17, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#FFF6C8'; ctx.beginPath(); ctx.arc(0, -sz * .27 + wob, sz * .04, 0, TAU); ctx.fill();
      ctx.fillStyle = '#F2E2D0'; ctx.fillRect(-sz * .2, sz * .12 + wob, sz * .1, sz * .06); ctx.fillRect(sz * .1, sz * .12 + wob, sz * .1, sz * .06); ctx.restore();
      if(f.upT === 3){ ctx.fillStyle = '#C98A5A'; ctx.font = `800 ${sz * .22}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('지금!', 0, -sz * .5); }
      break; }
    case 'shadow': { // 따라쟁이 그림자: 반투명 보랏빛 실루엣 + 안전모 윤곽, 막히면 찌그러져요
      const sq = f.bonk > 0 ? 1 - f.bonk : 0; if(f.bonk > 0) f.bonk -= 1 / 60; ctx.save(); ctx.globalAlpha = .82; ctx.scale(1 + sq * .25, 1 - sq * .2);
      ctx.fillStyle = f.flash > 0 ? '#fff' : '#3A3550'; ctx.beginPath(); ctx.ellipse(0, sz * .06 + wob, sz * .22, sz * .28, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -sz * .26 + wob, sz * .17, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(180,170,255,.8)'; ctx.lineWidth = Math.max(1.5, sz * .03);
      ctx.beginPath(); ctx.arc(0, -sz * .3 + wob, sz * .19, Math.PI, 0); ctx.lineTo(sz * .24, -sz * .3 + wob); ctx.moveTo(-sz * .24, -sz * .3 + wob); ctx.lineTo(-sz * .19, -sz * .3 + wob); ctx.stroke();
      ctx.fillStyle = '#E8E4FF'; ctx.beginPath(); ctx.arc(-sz * .06, -sz * .24 + wob, sz * .03, 0, TAU); ctx.arc(sz * .06, -sz * .24 + wob, sz * .03, 0, TAU); ctx.fill(); ctx.restore();
      if(f.blocked){ ctx.fillStyle = '#8F86C9'; ctx.font = `800 ${sz * .2}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('쿵', sz * .3, -sz * .4); }
      break; }
    case 'roller': { // 분홍 페인트 롤러: 굴림통 + 손잡이, 예고 중엔 빙글, 어지러우면 별
      const spin = f.tele ? t * 18 : f.rollFx > 0 ? t * 30 : 0; if(f.rollFx > 0) f.rollFx -= 1 / 60;
      ctx.fillStyle = f.flash > 0 ? '#fff' : '#FF7A9A'; rr(-sz * .32, -sz * .14 + wob, sz * .64, sz * .34, sz * .15); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.beginPath(); rr(-sz * .32, -sz * .14 + wob, sz * .64, sz * .34, sz * .15); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = sz * .05; for(let i = -3; i <= 3; i++){ const xx = ((i * sz * .16 + spin * sz * .05) % (sz * .7)); ctx.beginPath(); ctx.moveTo(xx, -sz * .16 + wob); ctx.lineTo(xx - sz * .1, sz * .22 + wob); ctx.stroke(); } ctx.restore();
      ctx.fillStyle = '#E04E74'; ctx.fillRect(-sz * .34, -sz * .02 + wob, sz * .06, sz * .1); ctx.fillRect(sz * .28, -sz * .02 + wob, sz * .06, sz * .1);
      ctx.strokeStyle = '#8E939E'; ctx.lineWidth = Math.max(2, sz * .05); ctx.beginPath(); ctx.moveTo(sz * .31, sz * .03 + wob); ctx.lineTo(sz * .42, -sz * .26 + wob); ctx.lineTo(sz * .1, -sz * .34 + wob); ctx.stroke(); ctx.fillStyle = '#5E4FC9'; rr(sz * .02, -sz * .42 + wob, sz * .16, sz * .1, sz * .04); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-sz * .1, sz * .02 + wob, sz * .055, 0, TAU); ctx.arc(sz * .06, sz * .02 + wob, sz * .055, 0, TAU); ctx.fill(); ctx.fillStyle = '#171719';
      if(f.dizzy){ ctx.font = `900 ${sz * .1}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('×', -sz * .1, sz * .02 + wob); ctx.fillText('×', sz * .06, sz * .02 + wob); ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#FFB800'; for(let i = 0; i < 3; i++){ const a = t * 4 + i * 2.1; ctx.beginPath(); ctx.arc(Math.cos(a) * sz * .22, -sz * .3 + Math.sin(a) * sz * .06, sz * .04, 0, TAU); ctx.fill(); } }
      else { ctx.beginPath(); ctx.arc(-sz * .09, sz * .03 + wob, sz * .028, 0, TAU); ctx.arc(sz * .07, sz * .03 + wob, sz * .028, 0, TAU); ctx.fill(); }
      break; }
    case 'magnet': { // 둥근 은색 로봇 몸 + 머리 위 빨강·파랑 말굽 자석, 켜지면 자기장 고리
      const on = f.tele ? 1 : f.pullFx > 0 ? f.pullFx / .45 : 0;
      if(on){ ctx.save(); ctx.strokeStyle = `rgba(91,141,239,${.25 + .35 * on})`; ctx.lineWidth = 2; for(let i = 0; i < 3; i++){ const ph = (t * 2 + i / 3) % 1; ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.arc(0, -sz * .32, sz * (.16 + ph * .4), 0, TAU); ctx.stroke(); } ctx.restore(); }
      ctx.fillStyle = f.flash > 0 ? '#fff' : '#C9CDD6'; rr(-sz * .28, -sz * .18 + wob, sz * .56, sz * .44, sz * .14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2B2B30'; rr(-sz * .2, -sz * .1 + wob, sz * .4, sz * .16, sz * .06); ctx.fill();
      ctx.fillStyle = on ? '#5BE0FF' : '#FFD23F'; ctx.beginPath(); ctx.arc(-sz * .08, -sz * .02 + wob, sz * .035, 0, TAU); ctx.arc(sz * .08, -sz * .02 + wob, sz * .035, 0, TAU); ctx.fill();
      ctx.fillStyle = '#6E7380'; ctx.fillRect(-sz * .18, sz * .22, sz * .1, sz * .08); ctx.fillRect(sz * .08, sz * .22, sz * .1, sz * .08);
      ctx.save(); ctx.translate(0, -sz * .3 + wob - on * sz * .03 * Math.sin(t * 40)); ctx.lineCap = 'butt'; ctx.lineWidth = sz * .11;
      ctx.strokeStyle = f.flash > 0 ? '#fff' : col; ctx.beginPath(); ctx.arc(0, 0, sz * .15, Math.PI, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#E9EDF2'; ctx.beginPath(); ctx.moveTo(-sz * .15, 0); ctx.lineTo(-sz * .15, sz * .07); ctx.moveTo(sz * .15, 0); ctx.lineTo(sz * .15, sz * .07); ctx.stroke();
      ctx.fillStyle = '#5B8DEF'; ctx.fillRect(sz * .095, sz * .05, sz * .11, sz * .05); ctx.fillStyle = col; ctx.fillRect(-sz * .205, sz * .05, sz * .11, sz * .05);
      ctx.restore(); break; }
    default: ctx.beginPath(); ctx.arc(0, 0, sz * .3, 0, TAU); ctx.fill();
  }
  // 눈 (공통)
  if(!['robo', 'sawbot', 'mainbot', 'nail', 'spark', 'magnet', 'nest', 'roller', 'shadow', 'mole'].includes(k)){ ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-sz * .08, -sz * .04 + wob, sz * .06, 0, TAU); ctx.arc(sz * .08, -sz * .04 + wob, sz * .06, 0, TAU); ctx.fill(); ctx.fillStyle = '#171719'; ctx.beginPath(); ctx.arc(-sz * .07, -sz * .03 + wob, sz * .03, 0, TAU); ctx.arc(sz * .09, -sz * .03 + wob, sz * .03, 0, TAU); ctx.fill(); }
  if(f.sleep){ ctx.fillStyle = '#9A9DA5'; ctx.font = `700 ${sz * .22}px Pretendard Variable, sans-serif`; ctx.fillText('z', sz * .2, -sz * .3); }
  if(f.wet > 0) wetDrops(0, 0, sz);
  if(f.held > 0){ ctx.strokeStyle = '#FFB800'; ctx.lineWidth = 3; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.arc(0, 0, sz * .4, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
  ctx.globalAlpha = 1;
  ctx.restore();
}
function drawItem(it, x, y, s){
  if(it.it && it.it.brand){ ctx.save(); ctx.fillStyle = BRANDS[it.it.brand].col; ctx.globalAlpha = .9; ctx.beginPath(); ctx.arc(x + s * .3, y - s * .3, s * .08, 0, TAU); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, s * .02); ctx.stroke(); ctx.restore(); }
  ctx.save(); ctx.translate(x, y);
  const k = it.k;
  if(k === 'gold'){ ctx.fillStyle = '#FFB800'; ctx.beginPath(); ctx.arc(0, 0, s * .14, 0, TAU); ctx.fill(); ctx.fillStyle = '#FFE38A'; ctx.beginPath(); ctx.arc(-s * .03, -s * .03, s * .06, 0, TAU); ctx.fill(); }
  else if(k === 'charm'){ const c = CHARMS[it.it.charm].col; ctx.strokeStyle = '#B0B4BE'; ctx.lineWidth = s * .03; ctx.beginPath(); ctx.arc(0, -s * .12, s * .12, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, -s * .2); ctx.lineTo(s * .17, -s * .02); ctx.lineTo(0, s * .22); ctx.lineTo(-s * .17, -s * .02); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.moveTo(0, -s * .14); ctx.lineTo(s * .08, -s * .03); ctx.lineTo(0, s * .02); ctx.lineTo(-s * .06, -s * .04); ctx.closePath(); ctx.fill(); }
  else if(k === 'band'){ ctx.rotate(-.5); ctx.fillStyle = '#F5C9A5'; rr(-s * .26, -s * .09, s * .52, s * .18, s * .09); ctx.fill(); ctx.fillStyle = '#E8A87C'; ctx.fillRect(-s * .08, -s * .09, s * .16, s * .18); }
  else if(k === 'coffee'){ ctx.fillStyle = '#8A5A2B'; rr(-s * .16, -s * .18, s * .28, s * .34, s * .05); ctx.fill(); ctx.strokeStyle = '#8A5A2B'; ctx.lineWidth = s * .05; ctx.beginPath(); ctx.arc(s * .14, 0, s * .08, -1.4, 1.4); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(-s * .16, -s * .06, s * .28, s * .06); }
  else if(k === 'glue'){ ctx.fillStyle = '#FFB800'; rr(-s * .1, -s * .2, s * .2, s * .34, s * .05); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-s * .04, -s * .28, s * .08, s * .1); }
  else if(k === 'tape'){ ctx.fillStyle = '#FFD45C'; ctx.beginPath(); ctx.arc(0, 0, s * .2, 0, TAU); ctx.fill(); ctx.fillStyle = '#6E7380'; ctx.beginPath(); ctx.arc(0, 0, s * .08, 0, TAU); ctx.fill(); ctx.fillStyle = '#FFD45C'; ctx.fillRect(s * .1, s * .1, s * .2, s * .06); }
  else if(k === 'bomb'){ ctx.fillStyle = '#FF5A7A'; ctx.beginPath(); ctx.arc(0, s * .03, s * .18, 0, TAU); ctx.fill(); ctx.fillStyle = '#6E7380'; ctx.fillRect(-s * .06, -s * .2, s * .12, s * .08); }
  else if(k === 'ev' && it.ev === 'machine'){ // 커피 머신
    ctx.fillStyle = '#4A4F5C'; rr(-s * .22, -s * .3, s * .44, s * .52, s * .06); ctx.fill(); ctx.fillStyle = '#6E7380'; rr(-s * .16, -s * .24, s * .32, s * .12, s * .03); ctx.fill(); ctx.fillStyle = '#FF9500'; ctx.beginPath(); ctx.arc(s * .1, -s * .18, s * .03, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; rr(-s * .08, s * .02, s * .16, s * .14, s * .03); ctx.fill(); ctx.fillStyle = '#8A5A2B'; ctx.fillRect(-s * .06, s * .04, s * .12, s * .04);
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2; for(let i = -1; i <= 1; i += 2){ ctx.beginPath(); const tt = performance.now() / 400 + i; ctx.moveTo(i * s * .04, -s * .02); ctx.quadraticCurveTo(i * s * .04 + Math.sin(tt) * s * .06, -s * .2, i * s * .02, -s * .36); ctx.stroke(); } }
  else if(k === 'ev' && it.ev === 'toolbox'){ // 수상한 공구함: 가끔 덜컹
    const jig = Math.sin(performance.now() / 90) > .93 ? Math.sin(performance.now() / 20) * s * .03 : 0; ctx.translate(jig, 0);
    ctx.fillStyle = '#E0352B'; rr(-s * .26, -s * .1, s * .52, s * .3, s * .05); ctx.fill(); ctx.fillStyle = '#B5241B'; rr(-s * .26, -s * .14, s * .52, s * .1, s * .04); ctx.fill();
    ctx.strokeStyle = '#3A3F4B'; ctx.lineWidth = s * .05; ctx.beginPath(); ctx.moveTo(-s * .1, -s * .14); ctx.lineTo(-s * .1, -s * .24); ctx.lineTo(s * .1, -s * .24); ctx.lineTo(s * .1, -s * .14); ctx.stroke();
    ctx.fillStyle = '#FFD45C'; ctx.fillRect(-s * .04, -s * .06, s * .08, s * .07); ctx.fillStyle = '#fff'; ctx.font = `800 ${s * .22}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('?', 0, -s * .3); }
  else if(k === 'ev' && it.ev === 'shop'){ // 떠돌이 고양이 상인: 줄무늬 차양 아래 고양이
    const tt = performance.now() / 1000, bob = Math.sin(tt * 2.2) * s * .015;
    ctx.fillStyle = '#C98B4F'; rr(-s * .34, s * .02, s * .68, s * .2, s * .04); ctx.fill(); ctx.fillStyle = '#A8723D'; ctx.fillRect(-s * .3, s * .2, s * .05, s * .1); ctx.fillRect(s * .25, s * .2, s * .05, s * .1);
    ctx.fillStyle = '#8A5A2B'; ctx.fillRect(-s * .32, -s * .4, s * .04, s * .44); ctx.fillRect(s * .28, -s * .4, s * .04, s * .44);
    for(let i = 0; i < 5; i++){ ctx.fillStyle = i % 2 ? '#FFFFFF' : '#FF5A7A'; ctx.beginPath(); const x0 = -s * .36 + i * s * .144; ctx.moveTo(x0, -s * .44); ctx.lineTo(x0 + s * .144, -s * .44); ctx.lineTo(x0 + s * .144, -s * .32); ctx.quadraticCurveTo(x0 + s * .072, -s * .26, x0, -s * .32); ctx.closePath(); ctx.fill(); }
    ctx.translate(0, bob); ctx.fillStyle = '#FFB547'; ctx.beginPath(); ctx.ellipse(0, -s * .08, s * .15, s * .13, 0, 0, TAU); ctx.fill();
    for(const sx of [-1, 1]){ ctx.beginPath(); ctx.moveTo(sx * s * .13, -s * .14); ctx.lineTo(sx * s * .15, -s * .27); ctx.lineTo(sx * s * .04, -s * .19); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#3A2A1A'; for(const sx of [-1, 1]){ ctx.beginPath(); ctx.arc(sx * s * .055, -s * .09, s * .022, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#FF8FA8'; ctx.beginPath(); ctx.arc(0, -s * .05, s * .016, 0, TAU); ctx.fill();
    ctx.fillStyle = '#FFB800'; ctx.beginPath(); ctx.arc(s * .19, s * .0, s * .05, 0, TAU); ctx.fill(); ctx.fillStyle = '#FFE38A'; ctx.beginPath(); ctx.arc(s * .18, -s * .01, s * .02, 0, TAU); ctx.fill(); }
  else if(k === 'ev' && it.ev === 'gacha'){ // 캡슐 뽑기: 빨간 받침 + 유리 돔 안 캡슐 + 손잡이
    const tt = performance.now() / 1000; if(it.spin) it.spin = Math.max(0, it.spin - .025); const sh = it.spin ? Math.sin(tt * 40) * s * .02 * it.spin : 0;
    ctx.save(); ctx.translate(sh, s * .06); ctx.scale(1.55, 1.55);
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.ellipse(0, s * .25, s * .24, s * .05, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#E74C3C'; ctx.beginPath(); ctx.arc(0, -s * .38, s * .04, 0, TAU); ctx.fill(); ctx.fillStyle = '#C0392B'; rr(-s * .22, -s * .02, s * .44, s * .26, s * .05); ctx.fill(); ctx.fillStyle = '#E74C3C'; rr(-s * .22, -s * .02, s * .44, s * .07, s * .04); ctx.fill();
    ctx.fillStyle = '#2B2F3A'; rr(-s * .07, s * .12, s * .14, s * .08, s * .02); ctx.fill();
    ctx.fillStyle = 'rgba(170,215,245,.7)'; ctx.beginPath(); ctx.arc(0, -s * .17, s * .2, 0, TAU); ctx.fill();
    const cc = ['#FF6B8A', '#5AC8FA', '#FFD23F', '#7ED957', '#B388FF']; for(let i = 0; i < 7; i++){ const a = i * 2.1 + (it.spin ? tt * 8 : 0), rr0 = (i % 3) * s * .05 + s * .03; ctx.fillStyle = cc[i % 5]; ctx.beginPath(); ctx.arc(Math.cos(a) * rr0, -s * .12 + Math.sin(a) * rr0 * .6 - (i > 3 ? s * .06 : 0), s * .045, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = '#5E93C2'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, -s * .17, s * .2, 0, TAU); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-s * .06, -s * .24, s * .07, 3.4, 4.4); ctx.stroke();
    ctx.save(); ctx.translate(s * .12, s * .09); ctx.rotate(it.spin ? (1 - it.spin) * TAU : 0); ctx.fillStyle = '#FFD23F'; ctx.fillRect(-s * .06, -s * .015, s * .12, s * .03); ctx.beginPath(); ctx.arc(0, 0, s * .03, 0, TAU); ctx.fill(); ctx.restore();
    { ctx.fillStyle = '#fff'; ctx.font = `800 ${Math.round(s * .14)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('×' + (it.left ?? 3), -s * .12, s * .16); }
    ctx.restore(); }
  else if(k === 'ev' && it.ev === 'tmap'){ // 보물 지도: 둘둘 만 양피지 + 붉은 X, 살랑살랑
    const tt = performance.now() / 1000; ctx.save(); ctx.scale(1.4, 1.4); ctx.rotate(Math.sin(tt * 2) * .06);
    ctx.fillStyle = '#F3DFB0'; ctx.fillRect(-s * .26, -s * .2, s * .52, s * .36); ctx.strokeStyle = '#B5884F'; ctx.lineWidth = s * .02; ctx.strokeRect(-s * .26, -s * .2, s * .52, s * .36);
    ctx.fillStyle = '#D9BE85'; for(const sx of [-1, 1]){ ctx.beginPath(); ctx.ellipse(sx * s * .27, -s * .02, s * .05, s * .2, 0, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = 'rgba(120,80,40,.6)'; ctx.setLineDash([s * .03, s * .03]); ctx.beginPath(); ctx.moveTo(-s * .18, s * .08); ctx.quadraticCurveTo(-s * .05, -s * .14, s * .1, -s * .02); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#E0352B'; ctx.lineWidth = s * .045; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(s * .07, -s * .08); ctx.lineTo(s * .17, s * .03); ctx.moveTo(s * .17, -s * .08); ctx.lineTo(s * .07, s * .03); ctx.stroke(); ctx.restore(); }
  else if(k === 'ev' && it.ev === 'dig'){ // 붉은 X: 바닥에 칠한 표시 + 반짝임
    const tt = performance.now() / 1000, p = 1.3 + Math.sin(tt * 4) * .1; ctx.fillStyle = 'rgba(181,136,79,.35)'; ctx.beginPath(); ctx.ellipse(0, s * .1, s * .4, s * .2, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#E0352B'; ctx.lineWidth = s * .11; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-s * .2 * p, -s * .1 * p); ctx.lineTo(s * .2 * p, s * .22 * p); ctx.moveTo(s * .2 * p, -s * .1 * p); ctx.lineTo(-s * .2 * p, s * .22 * p); ctx.stroke();
    if((tt * 1.1) % 1 < .3){ ctx.fillStyle = '#FFD23F'; ctx.beginPath(); ctx.arc(s * .22, -s * .2, s * .04, 0, TAU); ctx.fill(); } }
  else if(k === 'ev' && it.ev === 'fan'){ // 대형 선풍기: 받침대 + 도는 날개 넷 + 바람 줄
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(159,216,255,.22)'; ctx.beginPath(); ctx.ellipse(0, s * .28, s * .36, s * .1, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8E939E'; ctx.fillRect(-s * .03, -s * .05, s * .06, s * .32); rr(-s * .16, s * .24, s * .32, s * .07, s * .03); ctx.fill();
    ctx.save(); ctx.translate(0, -s * .14); ctx.strokeStyle = '#5A6372'; ctx.lineWidth = s * .03; ctx.beginPath(); ctx.arc(0, 0, s * .25, 0, TAU); ctx.stroke(); ctx.rotate(tt * 6);
    for(let i = 0; i < 4; i++){ ctx.rotate(Math.PI / 2); ctx.fillStyle = '#5AA9FF'; ctx.beginPath(); ctx.ellipse(s * .12, 0, s * .11, s * .05, 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(0, 0, s * .04, 0, TAU); ctx.fill(); ctx.restore();
    ctx.strokeStyle = 'rgba(90,169,255,.5)'; ctx.lineWidth = s * .025; for(let i = 0; i < 2; i++){ const o = ((tt * .8 + i * .5) % 1) * s * .2; ctx.beginPath(); ctx.moveTo(s * .3 + o, -s * .22 + i * s * .14); ctx.lineTo(s * .42 + o, -s * .22 + i * s * .14); ctx.stroke(); } }
  else if(k === 'ev' && it.ev === 'breaker'){ // 착암기: 노란 몸통 + 손잡이 + 아래로 떨리는 정 + 튀는 돌가루
    const tt = performance.now() / 1000, j = Math.sin(tt * 40) * s * .015; ctx.fillStyle = 'rgba(201,168,119,.3)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .3, s * .08, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#3A3F4B'; ctx.lineWidth = s * .05; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-s * .2, -s * .3 + j); ctx.lineTo(s * .2, -s * .3 + j); ctx.stroke();
    ctx.fillStyle = '#FFC233'; rr(-s * .11, -s * .28 + j, s * .22, s * .32, s * .05); ctx.fill(); ctx.fillStyle = '#3A3F4B'; ctx.fillRect(-s * .11, -s * .12 + j, s * .22, s * .04);
    ctx.fillStyle = '#9AA0AA'; ctx.fillRect(-s * .03, s * .04 + j, s * .06, s * .2); ctx.beginPath(); ctx.moveTo(-s * .03, s * .24 + j); ctx.lineTo(s * .03, s * .24 + j); ctx.lineTo(0, s * .3 + j); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#C9A877'; for(let i = 0; i < 3; i++){ const o = (tt * 2 + i / 3) % 1; ctx.globalAlpha = 1 - o; ctx.beginPath(); ctx.arc((i - 1) * s * .12 * (1 + o), s * .28 - o * s * .12, s * .025, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  else if(k === 'ev' && it.ev === 'gen'){ // 휴대용 발전기: 노란 몸통 + 손잡이 + 튀는 불꽃
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(255,210,63,.22)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .3, s * .08, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#3A3F48'; ctx.lineWidth = s * .04; ctx.beginPath(); ctx.moveTo(-s * .2, -s * .12); ctx.lineTo(-s * .2, -s * .24); ctx.lineTo(s * .2, -s * .24); ctx.lineTo(s * .2, -s * .12); ctx.stroke();
    ctx.fillStyle = '#F2B705'; rr(-s * .26, -s * .12, s * .52, s * .36, s * .05); ctx.fill(); ctx.fillStyle = '#3A3F48'; rr(-s * .18, -s * .04, s * .2, s * .2, s * .03); ctx.fill(); ctx.fillStyle = '#C9D3DD'; ctx.beginPath(); ctx.arc(s * .13, s * .06, s * .06, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = s * .03; for(let i = 0; i < 2; i++){ const a = tt * 3 + i * Math.PI, r0 = s * .32; ctx.globalAlpha = .5 + .5 * Math.sin(tt * 9 + i); ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, -s * .1 + Math.sin(a) * r0 * .5); ctx.lineTo(Math.cos(a) * r0 * 1.2 + s * .04, -s * .1 + Math.sin(a) * r0 * .5 - s * .05); ctx.lineTo(Math.cos(a) * r0 * 1.3, -s * .1 + Math.sin(a) * r0 * .5 + s * .02); ctx.stroke(); } ctx.globalAlpha = 1; }
  else if(k === 'ev' && it.ev === 'lathe'){ // 목선반: 받침 + 양쪽 고정대 + 도는 나무 막대
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(160,102,46,.22)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .34, s * .08, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#5A6573'; rr(-s * .34, s * .14, s * .68, s * .1, s * .03); ctx.fill(); rr(-s * .32, -s * .14, s * .1, s * .3, s * .03); ctx.fill(); rr(s * .22, -s * .1, s * .1, s * .26, s * .03); ctx.fill();
    const w = Math.sin(tt * 14); ctx.fillStyle = '#C98A4B'; ctx.beginPath(); ctx.moveTo(-s * .22, -s * .08); ctx.quadraticCurveTo(0, -s * .14 - w * s * .02, s * .22, -s * .06); ctx.lineTo(s * .22, s * .04); ctx.quadraticCurveTo(0, s * .1 + w * s * .02, -s * .22, s * .06); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8A5424'; ctx.lineWidth = s * .02; for(let i = 0; i < 4; i++){ const x = -s * .18 + ((i * .1 + tt * 1.5) % .4) * s; ctx.beginPath(); ctx.moveTo(x, -s * .1); ctx.lineTo(x, s * .08); ctx.stroke(); }
    ctx.fillStyle = '#E7C28B'; for(let i = 0; i < 3; i++){ const o = (tt * 1.8 + i / 3) % 1; ctx.globalAlpha = 1 - o; ctx.beginPath(); ctx.arc(s * (.05 + o * .2), s * (.1 + o * .12), s * .025, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  else if(k === 'ev' && it.ev === 'hush'){ // 백색소음기: 남색 둥근 상자 + 스피커 망 + 떠오르는 zZ
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(76,110,245,.16)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .26, s * .08, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#5C7CFA'; ctx.beginPath(); ctx.roundRect(-s * .22, -s * .16, s * .44, s * .4, s * .12); ctx.fill(); ctx.fillStyle = '#DBE4FF'; ctx.beginPath(); ctx.arc(0, s * .04, s * .12, 0, TAU); ctx.fill();
    ctx.fillStyle = '#5C7CFA'; for(const [dx, dy] of [[-.05, 0], [.05, 0], [0, -.05], [0, .05], [0, 0]]){ ctx.beginPath(); ctx.arc(s * dx, s * (.04 + dy), s * .018, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#748FFC'; ctx.font = `800 ${s * .16}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('z', s * .18, -s * .24 - Math.sin(tt * 2) * s * .03); ctx.font = `800 ${s * .12}px Pretendard Variable, sans-serif`; ctx.fillText('z', s * .28, -s * .36 - Math.sin(tt * 2 + 1) * s * .03); }
  else if(k === 'ev' && it.ev === 'ktimer'){ // 주방 타이머: 초록 동그란 타이머 + 손잡이 + 눈금
    const tt = performance.now() / 1000, b = Math.sin(tt * 3) * s * .015; ctx.fillStyle = 'rgba(18,184,134,.16)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .28, s * .08, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#20C997'; ctx.strokeStyle = '#087F5B'; ctx.lineWidth = s * .03; ctx.beginPath(); ctx.arc(0, b, s * .22, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(0, b, s * .15, 0, TAU); ctx.fill();
    ctx.fillStyle = '#087F5B'; ctx.fillRect(-s * .05, -s * .3 + b, s * .1, s * .08); ctx.strokeStyle = '#E03131'; ctx.lineWidth = s * .03; ctx.beginPath(); ctx.moveTo(0, b); ctx.lineTo(Math.cos(tt * 2) * s * .11, b + Math.sin(tt * 2) * s * .11); ctx.stroke(); }
  else if(k === 'ev' && it.ev === 'order'){ // 작업 지시서: 남색 클립보드 + 흰 종이 줄 + 빨간 마감 도장이 깜빡여요
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(54,79,199,.16)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .26, s * .07, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#364FC7'; ctx.fillRect(-s * .2, -s * .26, s * .4, s * .52); ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-s * .16, -s * .18, s * .32, s * .4);
    ctx.fillStyle = '#ADB5BD'; ctx.fillRect(-s * .08, -s * .3, s * .16, s * .08); ctx.strokeStyle = '#91A7FF'; ctx.lineWidth = s * .02; for(const y of [-.08, 0, .08]){ ctx.beginPath(); ctx.moveTo(-s * .11, s * y); ctx.lineTo(s * .11, s * y); ctx.stroke(); }
    ctx.globalAlpha = .6 + .4 * Math.sin(tt * 5); ctx.strokeStyle = '#E03131'; ctx.lineWidth = s * .03; ctx.beginPath(); ctx.arc(s * .07, s * .13, s * .07, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
  }
  else if(k === 'ev' && it.ev === 'basket'){ // 재료 바구니: 갈색 엮은 바구니 + 손잡이 + 안에 나무토막·타일 조각이 살짝 들썩여요
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(139,94,60,.18)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .3, s * .08, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#8B5E3C'; ctx.lineWidth = s * .04; ctx.beginPath(); ctx.arc(0, -s * .02, s * .2, Math.PI, 0); ctx.stroke();
    const b = Math.sin(tt * 4) * s * .02; ctx.fillStyle = '#E9C46A'; ctx.fillRect(-s * .14, -s * .06 + b, s * .1, s * .1); ctx.fillStyle = '#74C0FC'; ctx.fillRect(s * .02, -s * .04 - b, s * .1, s * .08);
    ctx.fillStyle = '#C08552'; ctx.strokeStyle = '#8B5E3C'; ctx.lineWidth = s * .02; ctx.beginPath(); ctx.moveTo(-s * .24, 0); ctx.lineTo(s * .24, 0); ctx.lineTo(s * .18, s * .26); ctx.lineTo(-s * .18, s * .26); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(92,61,46,.6)'; ctx.lineWidth = s * .015; for(const y of [.08, .16]){ ctx.beginPath(); ctx.moveTo(-s * .22, s * y); ctx.lineTo(s * .22, s * y); ctx.stroke(); } for(const x of [-.1, 0, .1]){ ctx.beginPath(); ctx.moveTo(s * x, 0); ctx.lineTo(s * x * .8, s * .26); ctx.stroke(); }
  }
  else if(k === 'ev' && it.ev === 'cell'){ // 충전 건전지: 주황 몸 + 검은 꼭지 + 번개 표시, 빛이 깜빡여요
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(245,159,0,.18)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .26, s * .08, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#343A40'; ctx.beginPath(); ctx.roundRect(-s * .07, -s * .3, s * .14, s * .07, s * .02); ctx.fill();
    ctx.fillStyle = '#FFD43B'; ctx.strokeStyle = '#E67700'; ctx.lineWidth = s * .025; ctx.beginPath(); ctx.roundRect(-s * .15, -s * .24, s * .3, s * .5, s * .05); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#F59F00'; ctx.fillRect(-s * .15, s * .1, s * .3, s * .16);
    ctx.globalAlpha = .7 + .3 * Math.sin(tt * 6); ctx.fillStyle = '#E8590C'; ctx.beginPath(); ctx.moveTo(s * .03, -s * .17); ctx.lineTo(-s * .07, s * .01); ctx.lineTo(0, s * .01); ctx.lineTo(-s * .03, s * .15); ctx.lineTo(s * .08, -s * .04); ctx.lineTo(s * .01, -s * .04); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  }
  else if(k === 'ev' && it.ev === 'towel'){ // 땀 닦는 수건: 접힌 초록 수건 두 장 + 줄무늬 + 김
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(12,166,120,.16)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .3, s * .08, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#C3FAE8'; ctx.strokeStyle = '#0CA678'; ctx.lineWidth = s * .025; ctx.beginPath(); ctx.roundRect(-s * .26, s * .04, s * .52, s * .2, s * .06); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E6FCF5'; ctx.beginPath(); ctx.roundRect(-s * .22, -s * .14, s * .44, s * .19, s * .06); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#20C997'; ctx.fillRect(-s * .22, -s * .07, s * .44, s * .035); ctx.fillRect(-s * .26, s * .11, s * .52, s * .035);
    ctx.strokeStyle = 'rgba(12,166,120,.45)'; ctx.lineWidth = s * .02; for(let i = -1; i <= 1; i++){ const o = (tt * .6 + i * .33) % 1; ctx.globalAlpha = 1 - o; ctx.beginPath(); ctx.moveTo(i * s * .1, -s * .18 - o * s * .2); ctx.quadraticCurveTo(i * s * .1 + s * .04, -s * .24 - o * s * .2, i * s * .1, -s * .3 - o * s * .2); ctx.stroke(); } ctx.globalAlpha = 1; }
  else if(k === 'ev' && it.ev === 'tipjar'){ // 팁 통: 유리병 + 금빛 동전 + 'TIP' 띠, 동전이 살짝 튀어요
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(245,159,0,.16)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .26, s * .08, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(208,235,255,.55)'; ctx.strokeStyle = 'rgba(116,143,252,.8)'; ctx.lineWidth = s * .025; ctx.beginPath(); ctx.roundRect(-s * .18, -s * .2, s * .36, s * .48, s * .08); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#868E96'; ctx.fillRect(-s * .14, -s * .27, s * .28, s * .08);
    ctx.fillStyle = '#FAB005'; for(const [cx, cy] of [[-.07, .2], [.06, .18], [0, .1], [-.05, .04]]){ ctx.beginPath(); ctx.ellipse(cx * s, cy * s, s * .06, s * .03, 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#E67700'; ctx.fillRect(-s * .18, -s * .08, s * .36, s * .09); ctx.fillStyle = '#FFFFFF'; ctx.font = `800 ${Math.round(s * .08)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('TIP', 0, -s * .035); ctx.textBaseline = 'alphabetic';
    const hop = Math.abs(Math.sin(tt * 3)) * s * .12; ctx.fillStyle = '#FFD43B'; ctx.beginPath(); ctx.ellipse(s * .02, -s * .32 - hop, s * .055, s * .055, 0, 0, TAU); ctx.fill(); }
  else if(k === 'ev' && it.ev === 'loupe'){ // 확대경: 금테 동그란 렌즈 + 나무 손잡이 + 반짝임
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(240,140,0,.16)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .28, s * .07, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.rotate(-.6); ctx.fillStyle = '#8B5E3C'; ctx.beginPath(); ctx.roundRect(-s * .045, s * .08, s * .09, s * .26, s * .04); ctx.fill(); ctx.restore();
    ctx.fillStyle = 'rgba(208,235,255,.75)'; ctx.beginPath(); ctx.arc(-s * .04, -s * .06, s * .17, 0, TAU); ctx.fill(); ctx.strokeStyle = '#F08C00'; ctx.lineWidth = s * .04; ctx.stroke();
    ctx.globalAlpha = .5 + .5 * Math.sin(tt * 4); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-s * .09, -s * .11, s * .04, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  else if(k === 'ev' && it.ev === 'awl'){ // 송곳: 남색 손잡이 + 뾰족한 쇠침
    const tt = performance.now() / 1000, b = Math.sin(tt * 3) * s * .015; ctx.fillStyle = 'rgba(92,124,250,.16)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .3, s * .08, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(0, b); ctx.rotate(.5); ctx.fillStyle = '#3B5BDB'; ctx.beginPath(); ctx.roundRect(-s * .08, -s * .34, s * .16, s * .3, s * .07); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(-s * .045, -s * .3, s * .025, s * .22);
    ctx.fillStyle = '#ADB5BD'; ctx.fillRect(-s * .06, -s * .06, s * .12, s * .05); ctx.fillStyle = '#CED4DA'; ctx.beginPath(); ctx.moveTo(-s * .025, -s * .01); ctx.lineTo(s * .025, -s * .01); ctx.lineTo(0, s * .32); ctx.closePath(); ctx.fill(); ctx.restore(); }
  else if(k === 'ev' && it.ev === 'pylon'){ // 안전 고깔: 주황 원뿔 + 흰 띠 두 줄 + 검은 받침
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(232,89,12,.16)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .28, s * .08, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#343A40'; ctx.beginPath(); ctx.roundRect(-s * .26, s * .18, s * .52, s * .08, s * .03); ctx.fill();
    const b = Math.sin(tt * 3) * s * .01; ctx.fillStyle = '#FF6B00'; ctx.beginPath(); ctx.moveTo(-s * .04, -s * .32 + b); ctx.lineTo(s * .04, -s * .32 + b); ctx.lineTo(s * .19, s * .18); ctx.lineTo(-s * .19, s * .18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#F8F9FA'; for(const [y0, y1] of [[-.16, -.08], [0, .08]]){ const w0 = .04 + (y0 + .32) / .5 * .15, w1 = .04 + (y1 + .32) / .5 * .15; ctx.beginPath(); ctx.moveTo(-s * w0, s * y0 + b); ctx.lineTo(s * w0, s * y0 + b); ctx.lineTo(s * w1, s * y1 + b); ctx.lineTo(-s * w1, s * y1 + b); ctx.closePath(); ctx.fill(); } }
  else if(k === 'ev' && it.ev === 'pack'){ // 찜질 팩: 주황 팩 + 물결 무늬 + 올라가는 김
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(232,89,12,.18)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .28, s * .08, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#FF922B'; ctx.beginPath(); ctx.roundRect(-s * .24, -s * .14, s * .48, s * .38, s * .08); ctx.fill();
    ctx.strokeStyle = '#FFE8CC'; ctx.lineWidth = s * .025; for(const y of [-s * .02, s * .1]){ ctx.beginPath(); ctx.moveTo(-s * .17, y); ctx.quadraticCurveTo(-s * .08, y - s * .05, 0, y); ctx.quadraticCurveTo(s * .08, y + s * .05, s * .17, y); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(173,181,189,.8)'; ctx.lineWidth = s * .02; for(const x of [-s * .1, 0, s * .1]){ const o = Math.sin(tt * 3 + x * 20) * s * .03; ctx.beginPath(); ctx.moveTo(x, -s * .2); ctx.quadraticCurveTo(x + o, -s * .28, x, -s * .36); ctx.stroke(); } }
  else if(k === 'ev' && it.ev === 'tarp'){ // 방수포: 파란 천이 접힌 꾸러미 + 모서리 고리 + 펄럭이는 끝
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(28,126,214,.2)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .3, s * .08, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1C7ED6'; ctx.beginPath(); ctx.moveTo(-s * .28, s * .16); ctx.lineTo(-s * .2, -s * .16); ctx.lineTo(s * .24, -s * .2); ctx.quadraticCurveTo(s * .3 + Math.sin(tt * 6) * s * .04, -s * .02, s * .28, s * .16); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#A5D8FF'; ctx.lineWidth = s * .02; ctx.beginPath(); ctx.moveTo(-s * .22, s * .02); ctx.lineTo(s * .26, -s * .02); ctx.moveTo(-s * .2, -s * .08); ctx.lineTo(s * .25, -s * .11); ctx.stroke();
    ctx.strokeStyle = '#CED4DA'; ctx.lineWidth = s * .025; for(const [x, y] of [[-s * .2, -s * .16], [s * .24, -s * .2]]){ ctx.beginPath(); ctx.arc(x, y, s * .035, 0, TAU); ctx.stroke(); } }
  else if(k === 'ev' && it.ev === 'blueprint'){ // 설계 도면: 파란 종이 두루마리 + 흰 선 도면
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(25,113,194,.2)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .3, s * .08, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(0, Math.sin(tt * 3) * s * .03); ctx.fillStyle = '#1C7ED6'; rr(-s * .26, -s * .2, s * .52, s * .4, s * .03); ctx.fill(); ctx.fillStyle = '#E7F5FF'; ctx.beginPath(); ctx.arc(-s * .26, 0, s * .06, 0, TAU); ctx.arc(s * .26, 0, s * .06, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = s * .018; ctx.strokeRect(-s * .17, -s * .12, s * .22, s * .16); ctx.beginPath(); ctx.moveTo(s * .08, -s * .12); ctx.lineTo(s * .18, -s * .12); ctx.moveTo(s * .08, -s * .04); ctx.lineTo(s * .18, -s * .04); ctx.moveTo(-s * .17, s * .1); ctx.lineTo(s * .18, s * .1); ctx.stroke(); ctx.restore(); }
  else if(k === 'ev' && it.ev === 'file'){ // 평줄: 회색 줄날 + 나무 손잡이 + 쇳가루
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(134,142,150,.22)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .3, s * .08, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.rotate(-.7 + Math.sin(tt * 5) * .08); ctx.fillStyle = '#ADB5BD'; rr(-s * .06, -s * .36, s * .12, s * .46, s * .03); ctx.fill(); ctx.strokeStyle = '#495057'; ctx.lineWidth = s * .015; for(let i = 0; i < 8; i++){ const y = -s * .32 + i * s * .05; ctx.beginPath(); ctx.moveTo(-s * .06, y); ctx.lineTo(s * .06, y + s * .03); ctx.stroke(); }
    ctx.fillStyle = '#A0662E'; rr(-s * .07, s * .1, s * .14, s * .2, s * .05); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#868E96'; for(let i = 0; i < 3; i++){ const o = (tt * 1.6 + i / 3) % 1; ctx.globalAlpha = 1 - o; ctx.beginPath(); ctx.arc(s * (.12 + o * .14), s * (.12 + o * .1), s * .02, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  else if(k === 'ev' && it.ev === 'marker'){ // 형광 마커: 연두 몸통 + 뚜껑 + 형광 줄
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(148,216,45,.22)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .3, s * .08, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = `rgba(192,235,117,${.5 + .2 * Math.sin(tt * 4)})`; rr(-s * .34, s * .12, s * .5 * (.6 + .4 * ((tt * .8) % 1)), s * .08, s * .04); ctx.fill();
    ctx.save(); ctx.rotate(-.6); ctx.fillStyle = '#94D82D'; rr(-s * .08, -s * .3, s * .16, s * .44, s * .05); ctx.fill(); ctx.fillStyle = '#5C940D'; rr(-s * .085, -s * .34, s * .17, s * .12, s * .04); ctx.fill(); ctx.fillStyle = '#E9FAC8'; rr(-s * .05, -s * .18, s * .04, s * .26, s * .02); ctx.fill(); ctx.fillStyle = '#3A3F48'; ctx.beginPath(); ctx.moveTo(-s * .05, s * .14); ctx.lineTo(s * .05, s * .14); ctx.lineTo(s * .02, s * .22); ctx.lineTo(-s * .03, s * .22); ctx.closePath(); ctx.fill(); ctx.restore(); }
  else if(k === 'ev' && it.ev === 'sander'){ // 벨트 샌더: 갈색 몸통 + 도는 사포 띠 + 손잡이
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(181,129,60,.22)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .34, s * .08, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#E7C28B'; rr(-s * .3, s * .02, s * .6, s * .2, s * .1); ctx.fill(); ctx.strokeStyle = '#8A5A24'; ctx.lineWidth = s * .03; ctx.stroke();
    ctx.strokeStyle = 'rgba(138,90,36,.7)'; ctx.lineWidth = s * .02; for(let i = 0; i < 6; i++){ const x = -s * .26 + ((i * .1 + tt * .6) % .6) * s; ctx.beginPath(); ctx.moveTo(x, s * .05); ctx.lineTo(x + s * .04, s * .19); ctx.stroke(); }
    ctx.fillStyle = '#B5813C'; rr(-s * .22, -s * .16, s * .44, s * .18, s * .05); ctx.fill(); ctx.strokeStyle = '#3A3F48'; ctx.lineWidth = s * .05; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-s * .12, -s * .16); ctx.lineTo(-s * .06, -s * .3); ctx.lineTo(s * .16, -s * .3); ctx.stroke(); }
  else if(k === 'ev' && it.ev === 'miter'){ // 각도 절단기: 회색 받침 + 비스듬한 팔 + 빨간 톱날
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(192,57,43,.2)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .32, s * .08, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7A8A99'; rr(-s * .3, s * .12, s * .6, s * .12, s * .03); ctx.fill(); ctx.strokeStyle = '#3A3F48'; ctx.lineWidth = s * .05; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-s * .2, s * .12); ctx.lineTo(s * .05, -s * .2); ctx.stroke();
    ctx.save(); ctx.translate(s * .08, -s * .04); ctx.rotate(tt * 6); ctx.fillStyle = '#C0392B'; ctx.beginPath(); for(let i = 0; i < 14; i++){ const a = i / 14 * TAU, r = i % 2 ? s * .1 : s * .15; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.fillStyle = '#C9D3DD'; ctx.beginPath(); ctx.arc(0, 0, s * .04, 0, TAU); ctx.fill(); ctx.restore();
    ctx.strokeStyle = 'rgba(192,57,43,.55)'; ctx.lineWidth = s * .025; ctx.setLineDash([s * .05, s * .05]); ctx.beginPath(); ctx.moveTo(-s * .38, -s * .38); ctx.lineTo(s * .38, s * .38); ctx.moveTo(s * .38, -s * .38); ctx.lineTo(-s * .38, s * .38); ctx.stroke(); ctx.setLineDash([]); }
  else if(k === 'ev' && it.ev === 'ringsaw'){ // 원형 톱 레일: 둥근 레일 + 도는 빨간 톱날
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(209,75,46,.2)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .32, s * .08, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#8A93A0'; ctx.lineWidth = s * .04; ctx.beginPath(); ctx.arc(0, 0, s * .27, 0, TAU); ctx.stroke();
    ctx.save(); ctx.rotate(tt * 5); ctx.fillStyle = '#D14B2E'; ctx.beginPath(); for(let i = 0; i < 16; i++){ const a = i / 16 * TAU, r = i % 2 ? s * .12 : s * .17; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.fillStyle = '#C9D3DD'; ctx.beginPath(); ctx.arc(0, 0, s * .05, 0, TAU); ctx.fill(); ctx.restore(); }
  else if(k === 'ev' && it.ev === 'hoist'){ // 체인 호이스트: 위 가로대 + 늘어진 체인 + 흔들리는 갈고리
    const tt = performance.now() / 1000, sw = Math.sin(tt * 2.2) * s * .05; ctx.fillStyle = 'rgba(199,119,43,.22)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .3, s * .08, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#F2B705'; rr(-s * .32, -s * .38, s * .64, s * .08, s * .02); ctx.fill(); ctx.fillStyle = '#3A3F48'; ctx.fillRect(-s * .3, -s * .36, s * .6, s * .02); ctx.fillStyle = '#C7772B'; rr(-s * .1, -s * .3, s * .2, s * .12, s * .03); ctx.fill();
    ctx.strokeStyle = '#8A93A0'; ctx.lineWidth = s * .035; for(let i = 0; i < 5; i++){ const y0 = -s * .17 + i * s * .07, x0 = sw * (i / 5); ctx.beginPath(); ctx.ellipse(x0, y0, s * (i % 2 ? .02 : .035), s * .035, 0, 0, TAU); ctx.stroke(); }
    ctx.strokeStyle = '#3A3F48'; ctx.lineWidth = s * .05; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(sw + s * .02, s * .2, s * .07, Math.PI * 1.1, Math.PI * .4, true); ctx.stroke(); }
  else if(k === 'ev' && it.ev === 'press'){ // 유압 프레스: 회색 기둥 둘 + 오르내리는 누름판 + 바닥 받침
    const tt = performance.now() / 1000, p = (Math.sin(tt * 2.4) + 1) / 2 * s * .1; ctx.fillStyle = 'rgba(91,107,127,.22)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .32, s * .08, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#5B6B7F'; ctx.fillRect(-s * .28, -s * .32, s * .07, s * .58); ctx.fillRect(s * .21, -s * .32, s * .07, s * .58); rr(-s * .3, -s * .36, s * .6, s * .08, s * .02); ctx.fill(); rr(-s * .3, s * .2, s * .6, s * .08, s * .02); ctx.fill();
    ctx.fillStyle = '#C9D3DD'; ctx.fillRect(-s * .03, -s * .28, s * .06, s * .1 + p); ctx.fillStyle = '#E25C3B'; rr(-s * .2, -s * .18 + p, s * .4, s * .08, s * .02); ctx.fill(); ctx.fillStyle = '#F2B705'; ctx.fillRect(-s * .2, -s * .12 + p, s * .4, s * .02); }
  else if(k === 'ev' && it.ev === 'emag'){ // 대형 전자석: 빨간 U자 자석 + 감긴 구리 코일 + 끌려오는 쇳가루
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(122,140,168,.22)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .3, s * .08, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#D0352B'; ctx.lineWidth = s * .12; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.arc(0, -s * .02, s * .16, Math.PI, 0, true); ctx.stroke();
    ctx.fillStyle = '#C9D3E3'; ctx.fillRect(-s * .22, -s * .02, s * .12, s * .14); ctx.fillRect(s * .1, -s * .02, s * .12, s * .14);
    ctx.strokeStyle = '#C07A30'; ctx.lineWidth = s * .025; for(let i = 0; i < 4; i++){ const a = Math.PI + (i + .5) / 4 * Math.PI; ctx.beginPath(); ctx.arc(Math.cos(a) * s * .16, -s * .02 + Math.sin(a) * s * .16, s * .07, a - Math.PI / 2 - .5, a - Math.PI / 2 + .5); ctx.stroke(); }
    ctx.fillStyle = '#4A5568'; for(let i = 0; i < 5; i++){ const o = (tt * 1.2 + i / 5) % 1, a = i * 1.3; ctx.globalAlpha = o; ctx.beginPath(); ctx.arc(Math.cos(a) * s * .38 * (1 - o), s * .1 + Math.sin(a) * s * .2 * (1 - o), s * .02, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  else if(k === 'ev' && it.ev === 'epoxy'){ // 에폭시 통: 호박색 통 + 흘러내리는 수지 방울
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(232,176,74,.25)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .3, s * .08, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#B9C3CC'; rr(-s * .18, -s * .16, s * .36, s * .44, s * .06); ctx.fill(); ctx.fillStyle = '#E8B04A'; rr(-s * .18, -s * .02, s * .36, s * .16, s * .02); ctx.fill();
    ctx.fillStyle = '#7A5A1A'; ctx.font = `800 ${Math.round(s * .1)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('EPOXY', 0, s * .06);
    ctx.fillStyle = '#8B95A0'; ctx.fillRect(-s * .2, -s * .2, s * .4, s * .06);
    const d = (tt * .6) % 1; ctx.fillStyle = '#E8B04A'; ctx.beginPath(); ctx.ellipse(s * .12, -s * .14 + d * s * .3, s * .035, s * .05 + d * s * .02, 0, 0, TAU); ctx.fill(); }
  else if(k === 'ev' && it.ev === 'nailgun'){ // 못 박는 기계: 회색 상자 + 네 방향 총구 + 위에 못 탄창
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(122,138,153,.22)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .3, s * .08, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7A8A99'; rr(-s * .2, -s * .12, s * .4, s * .36, s * .08); ctx.fill(); ctx.fillStyle = '#4E5B67';
    ctx.fillRect(-s * .32, s * .02, s * .12, s * .08); ctx.fillRect(s * .2, s * .02, s * .12, s * .08); ctx.fillRect(-s * .04, s * .24, s * .08, s * .08);
    ctx.fillStyle = '#E0352B'; ctx.beginPath(); ctx.arc(0, s * .06, s * .06, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#C9D3DD'; ctx.lineWidth = s * .03; ctx.lineCap = 'round'; for(let i = 0; i < 4; i++){ const xx = -s * .12 + i * s * .08, b = Math.sin(tt * 6 + i) * s * .015; ctx.beginPath(); ctx.moveTo(xx, -s * .3 + b); ctx.lineTo(xx, -s * .14 + b); ctx.stroke(); } }
  else if(k === 'ev' && it.ev === 'air'){ // 에어 컴프레서: 하늘색 탱크 + 압력계 + 노즐에서 나오는 바람 줄
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(79,163,217,.22)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .3, s * .08, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#4FA3D9'; rr(-s * .26, -s * .08, s * .4, s * .34, s * .1); ctx.fill(); ctx.fillStyle = '#2F6F99'; ctx.fillRect(-s * .22, s * .24, s * .08, s * .06); ctx.fillRect(s * .02, s * .24, s * .08, s * .06);
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-s * .06, -s * .16, s * .09, 0, TAU); ctx.fill(); ctx.strokeStyle = '#2F6F99'; ctx.lineWidth = s * .02; ctx.stroke(); ctx.strokeStyle = '#E0352B'; ctx.beginPath(); ctx.moveTo(-s * .06, -s * .16); ctx.lineTo(-s * .06 + Math.cos(tt * 3) * s * .07, -s * .16 + Math.sin(tt * 3) * s * .07); ctx.stroke();
    ctx.strokeStyle = '#2F6F99'; ctx.lineWidth = s * .035; ctx.beginPath(); ctx.moveTo(s * .14, s * .05); ctx.quadraticCurveTo(s * .3, s * .02, s * .3, -s * .12); ctx.stroke();
    ctx.strokeStyle = 'rgba(143,208,245,.85)'; ctx.lineWidth = s * .025; ctx.lineCap = 'round'; for(let i = 0; i < 3; i++){ const ph = (tt * 1.8 + i / 3) % 1; ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.moveTo(s * (.3 + ph * .1) - s * .06, -s * (.18 + ph * .14) + i * s * .04); ctx.lineTo(s * (.3 + ph * .1) + s * .06, -s * (.18 + ph * .14) + i * s * .04); ctx.stroke(); } ctx.globalAlpha = 1; }
  else if(k === 'ev' && it.ev === 'scale'){ // 재료 저울: 놋쇠 기둥 + 흔들리는 가로대 + 접시 둘(나무·타일 색)
    const tt = performance.now() / 1000, a = Math.sin(tt * 1.6) * .18; ctx.fillStyle = 'rgba(212,166,58,.25)'; ctx.beginPath(); ctx.ellipse(0, s * .3, s * .3, s * .08, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#B8862B'; ctx.fillRect(-s * .025, -s * .26, s * .05, s * .52); rr(-s * .14, s * .24, s * .28, s * .06, s * .03); ctx.fill();
    ctx.save(); ctx.translate(0, -s * .24); ctx.rotate(a); ctx.strokeStyle = '#D4A63A'; ctx.lineWidth = s * .04; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-s * .3, 0); ctx.lineTo(s * .3, 0); ctx.stroke();
    for(const [sx, c] of [[-1, '#C98B4F'], [1, '#69A5FF']]){ ctx.save(); ctx.translate(sx * s * .28, 0); ctx.rotate(-a); ctx.strokeStyle = 'rgba(120,90,30,.7)'; ctx.lineWidth = s * .015; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-s * .09, s * .2); ctx.moveTo(0, 0); ctx.lineTo(s * .09, s * .2); ctx.stroke();
      ctx.fillStyle = '#D4A63A'; ctx.beginPath(); ctx.ellipse(0, s * .21, s * .11, s * .035, 0, 0, TAU); ctx.fill(); ctx.fillStyle = c; ctx.fillRect(-s * .04, s * .13, s * .08, s * .07); ctx.restore(); }
    ctx.restore(); ctx.fillStyle = '#FFE08A'; ctx.beginPath(); ctx.arc(0, -s * .24, s * .04, 0, TAU); ctx.fill(); }
  else if(k === 'ev' && it.ev === 'flood'){ // 투광 작업등: 세발 받침 + 노란 등 + 깜빡이는 빛줄기
    const tt = performance.now() / 1000; ctx.fillStyle = `rgba(255,210,63,${.18 + .08 * Math.sin(tt * 3)})`; ctx.beginPath(); ctx.moveTo(s * .02, -s * .12); ctx.lineTo(s * .42, s * .3); ctx.lineTo(-s * .2, s * .3); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4A5160'; ctx.lineWidth = s * .035; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -s * .05); ctx.lineTo(-s * .16, s * .26); ctx.moveTo(0, -s * .05); ctx.lineTo(s * .14, s * .26); ctx.moveTo(0, -s * .05); ctx.lineTo(0, s * .28); ctx.stroke();
    ctx.fillStyle = '#3A3F4B'; rr(-s * .17, -s * .3, s * .3, s * .2, s * .04); ctx.fill(); ctx.fillStyle = '#FFE38A'; rr(-s * .13, -s * .26, s * .22, s * .12, s * .03); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = s * .015; for(let i = 0; i < 3; i++){ ctx.beginPath(); ctx.moveTo(-s * .09 + i * s * .07, -s * .26); ctx.lineTo(-s * .09 + i * s * .07, -s * .14); ctx.stroke(); } }
  else if(k === 'ev' && it.ev === 'vac'){ // 업소용 청소기: 회색 몸통 + 바퀴 + 호스 + 빨려 드는 먼지
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(154,163,181,.22)'; ctx.beginPath(); ctx.ellipse(0, s * .26, s * .34, s * .1, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#9AA3B5'; rr(-s * .2, -s * .12, s * .3, s * .34, s * .08); ctx.fill(); ctx.fillStyle = '#E0352B'; rr(-s * .16, -s * .08, s * .22, s * .07, s * .03); ctx.fill();
    ctx.fillStyle = '#4A5160'; ctx.beginPath(); ctx.arc(-s * .12, s * .23, s * .05, 0, TAU); ctx.arc(s * .04, s * .23, s * .05, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#4A5160'; ctx.lineWidth = s * .04; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(s * .1, -s * .02); ctx.quadraticCurveTo(s * .34, -s * .1, s * .3, s * .18); ctx.stroke(); ctx.fillStyle = '#4A5160'; rr(s * .22, s * .16, s * .16, s * .05, s * .02); ctx.fill();
    ctx.fillStyle = '#C9B48A'; for(let i = 0; i < 4; i++){ const ph = (tt * 1.2 + i / 4) % 1, a = i * 1.9; ctx.globalAlpha = ph; ctx.beginPath(); ctx.arc(s * .3 + Math.cos(a) * s * .25 * (1 - ph), s * .18 + Math.sin(a) * s * .15 * (1 - ph), s * .025, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  else if(k === 'ev' && it.ev === 'sprink'){ // 스프링클러: 바닥 꼭지 + 도는 물줄기
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(58,160,255,.2)'; ctx.beginPath(); ctx.ellipse(0, s * .22, s * .38, s * .12, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#6E7685'; rr(-s * .05, -s * .02, s * .1, s * .26, s * .02); ctx.fill(); ctx.fillStyle = '#3AA0FF'; ctx.beginPath(); ctx.arc(0, -s * .05, s * .08, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(58,160,255,.75)'; ctx.lineWidth = s * .03; ctx.lineCap = 'round'; for(let i = 0; i < 3; i++){ const a = tt * 3 + i * TAU / 3; ctx.beginPath(); ctx.moveTo(0, -s * .05); ctx.quadraticCurveTo(Math.cos(a) * s * .2, -s * .3, Math.cos(a) * s * .32, -s * .05 + Math.sin(a) * s * .06); ctx.stroke(); }
    ctx.fillStyle = '#BFE3FF'; for(let i = 0; i < 4; i++){ const ph = (tt * 1.5 + i / 4) % 1, a = i * 1.7; ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.arc(Math.cos(a) * s * .3 * ph, -s * .2 + ph * s * .35, s * .025, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  else if(k === 'ev' && it.ev === 'domino'){ // 도미노 줄: 비스듬히 선 검은 도미노 넷 + 흰 점, 살짝 흔들
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(224,53,43,.12)'; ctx.beginPath(); ctx.ellipse(0, s * .28, s * .38, s * .1, 0, 0, TAU); ctx.fill();
    for(let i = 0; i < 4; i++){ const bx = -s * .27 + i * s * .18; ctx.save(); ctx.translate(bx, s * .26); ctx.rotate(.12 + Math.sin(tt * 3 + i * .7) * .05); ctx.fillStyle = '#2A2C33'; rr(-s * .055, -s * .4, s * .11, s * .4, s * .025); ctx.fill(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-s * .04, -s * .2); ctx.lineTo(s * .04, -s * .2); ctx.stroke(); ctx.fillStyle = '#FFFFFF'; for(const dy of [-.31, -.1]){ ctx.beginPath(); ctx.arc(0, s * dy, s * .018, 0, TAU); ctx.fill(); } ctx.restore(); }
    ctx.fillStyle = '#E0352B'; ctx.font = `900 ${s * .2}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('→', 0, -s * .3 + Math.sin(tt * 4) * s * .03); }
  else if(k === 'ev' && it.ev === 'clock'){ // 낡은 괘종시계: 나무 몸통 + 흔들리는 추 + 시계판
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(90,169,255,' + (.16 + Math.sin(tt * 2) * .06) + ')'; ctx.beginPath(); ctx.ellipse(0, s * .26, s * .3, s * .1, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7A4E2A'; rr(-s * .17, -s * .42, s * .34, s * .7, s * .05); ctx.fill(); ctx.fillStyle = '#9A6838'; rr(-s * .13, -s * .05, s * .26, s * .28, s * .03); ctx.fill();
    ctx.fillStyle = '#5A3A20'; ctx.beginPath(); ctx.moveTo(-s * .2, -s * .4); ctx.quadraticCurveTo(0, -s * .56, s * .2, -s * .4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#FFF8E8'; ctx.beginPath(); ctx.arc(0, -s * .24, s * .12, 0, TAU); ctx.fill(); ctx.strokeStyle = '#C9A04A'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = '#3A2A1A'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, -s * .24); ctx.lineTo(Math.sin(tt) * s * .08, -s * .24 - Math.cos(tt) * s * .08); ctx.moveTo(0, -s * .24); ctx.lineTo(s * .06, -s * .22); ctx.stroke();
    const sw = Math.sin(tt * 3.2) * .45; ctx.save(); ctx.translate(0, -s * .04); ctx.rotate(sw); ctx.strokeStyle = '#C9A04A'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, s * .19); ctx.stroke(); ctx.fillStyle = '#E8B931'; ctx.beginPath(); ctx.arc(0, s * .2, s * .045, 0, TAU); ctx.fill(); ctx.restore(); }
  else if(k === 'ev' && it.ev === 'forge'){ // 불 지핀 화로: 벽돌 아궁이 + 일렁이는 불 + 모루 위 망치
    const tt = performance.now() / 1000, fl = .8 + Math.sin(tt * 9) * .12 + Math.sin(tt * 23) * .06;
    ctx.fillStyle = 'rgba(255,149,0,' + (.18 + Math.sin(tt * 4) * .06) + ')'; ctx.beginPath(); ctx.ellipse(0, s * .2, s * .4, s * .14, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#9C4A2E'; rr(-s * .3, -s * .18, s * .6, s * .42, s * .06); ctx.fill(); ctx.strokeStyle = '#7A3520'; ctx.lineWidth = 1.2; for(const yy of [-.04, .1]){ ctx.beginPath(); ctx.moveTo(-s * .3, s * yy); ctx.lineTo(s * .3, s * yy); ctx.stroke(); }
    ctx.fillStyle = '#2A1410'; ctx.beginPath(); ctx.arc(0, s * .12, s * .15, Math.PI, 0); ctx.lineTo(s * .15, s * .2); ctx.lineTo(-s * .15, s * .2); ctx.fill();
    ctx.fillStyle = '#FF9500'; ctx.beginPath(); ctx.moveTo(-s * .11, s * .2); ctx.quadraticCurveTo(-s * .08, s * .02 * fl, 0, -s * .08 * fl); ctx.quadraticCurveTo(s * .08, s * .02 * fl, s * .11, s * .2); ctx.fill();
    ctx.fillStyle = '#FFD23F'; ctx.beginPath(); ctx.moveTo(-s * .05, s * .2); ctx.quadraticCurveTo(-s * .03, s * .1, 0, s * .02 * fl); ctx.quadraticCurveTo(s * .03, s * .1, s * .05, s * .2); ctx.fill();
    ctx.fillStyle = '#5A5F6A'; rr(-s * .2, -s * .3, s * .4, s * .1, s * .03); ctx.fill(); ctx.save(); ctx.translate(s * .12, -s * .36); ctx.rotate(-.5 + Math.sin(tt * 3) * .15); ctx.fillStyle = '#8A5A2B'; ctx.fillRect(-s * .02, 0, s * .04, s * .16); ctx.fillStyle = '#C9CED6'; rr(-s * .08, -s * .04, s * .16, s * .07, s * .02); ctx.fill(); ctx.restore();
    if((tt * 2) % 1 < .3){ ctx.fillStyle = '#FFD23F'; ctx.beginPath(); ctx.arc(-s * .1, -s * .34 - ((tt * 2) % 1) * s * .2, s * .025, 0, TAU); ctx.fill(); } }
  else if(k === 'ev' && it.ev === 'whet'){ // 숫돌: 나무 받침 위 회색 숫돌 + 물방울 + 반짝임
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(159,216,255,' + (.16 + Math.sin(tt * 2.2) * .06) + ')'; ctx.beginPath(); ctx.ellipse(0, s * .22, s * .34, s * .12, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8A5A2B'; rr(-s * .3, s * .02, s * .6, s * .16, s * .03); ctx.fill(); ctx.fillStyle = '#6B4420'; ctx.fillRect(-s * .26, s * .16, s * .06, s * .1); ctx.fillRect(s * .2, s * .16, s * .06, s * .1);
    ctx.fillStyle = '#7D8794'; rr(-s * .24, -s * .12, s * .48, s * .15, s * .04); ctx.fill(); ctx.fillStyle = '#A3ADBA'; rr(-s * .22, -s * .12, s * .44, s * .05, s * .02); ctx.fill();
    ctx.save(); ctx.translate(Math.sin(tt * 3) * s * .12, -s * .17); ctx.rotate(-.35); ctx.fillStyle = '#E6EBF2'; ctx.beginPath(); ctx.moveTo(-s * .2, 0); ctx.lineTo(s * .12, -s * .04); ctx.lineTo(s * .16, 0); ctx.lineTo(-s * .2, s * .03); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#8A5A2B'; ctx.fillRect(-s * .3, -s * .015, s * .11, s * .05); ctx.restore();
    if((tt * 1.6) % 1 < .35){ ctx.fillStyle = '#FFD23F'; ctx.beginPath(); ctx.arc(s * .2, -s * .22, s * .035, 0, TAU); ctx.fill(); } }
  else if(k === 'ev' && it.ev === 'lock'){ // 잠긴 공구 상자: 빨간 철제 상자 + 금빛 자물쇠, 열리면 뚜껑이 들리고 빛이 새요
    const tt = performance.now() / 1000; ctx.fillStyle = it.open ? 'rgba(255,210,63,' + (.3 + Math.sin(tt * 5) * .1) + ')' : 'rgba(30,30,50,.12)'; ctx.beginPath(); ctx.ellipse(0, s * .22, s * .36, s * .12, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#C8372D'; rr(-s * .28, -s * .06, s * .56, s * .28, s * .04); ctx.fill(); ctx.fillStyle = '#A02A22'; ctx.fillRect(-s * .28, s * .06, s * .56, s * .03);
    ctx.save(); if(it.open){ ctx.translate(-s * .28, -s * .06); ctx.rotate(-.55); ctx.translate(s * .28, s * .06); }
    ctx.fillStyle = '#E04A3E'; rr(-s * .3, -s * .16, s * .6, s * .11, s * .04); ctx.fill(); ctx.fillStyle = '#5A5F6A'; rr(-s * .1, -s * .22, s * .2, s * .06, s * .03); ctx.fill(); ctx.restore();
    if(it.open){ ctx.fillStyle = 'rgba(255,230,120,.85)'; ctx.beginPath(); ctx.moveTo(-s * .24, -s * .06); ctx.lineTo(s * .26, -s * .06); ctx.lineTo(s * .36, -s * .42); ctx.lineTo(-s * .12, -s * .46); ctx.closePath(); ctx.globalAlpha = .35 + Math.sin(tt * 4) * .1; ctx.fill(); ctx.globalAlpha = 1; }
    else { const sw = it.armed ? Math.sin(tt * 6) * .12 : 0; ctx.save(); ctx.translate(0, s * .02); ctx.rotate(sw); ctx.strokeStyle = '#A37A0C'; ctx.lineWidth = s * .035; ctx.beginPath(); ctx.arc(0, -s * .02, s * .065, Math.PI, 0); ctx.stroke(); ctx.fillStyle = '#E8B931'; rr(-s * .09, -s * .02, s * .18, s * .14, s * .03); ctx.fill(); ctx.fillStyle = '#5A3E06'; ctx.beginPath(); ctx.arc(0, s * .04, s * .022, 0, TAU); ctx.fill(); ctx.restore();
      if(it.armed){ ctx.fillStyle = '#B8860B'; ctx.font = `800 ${Math.round(s * .2)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(it.n + '/' + it.need, 0, -s * .36); } } }
  else if(k === 'ev' && it.ev === 'statue'){ // 수호 석상: 돌 받침 + 방패 든 기사 흉상, 금빛 숨결
    const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(232,185,49,' + (.18 + Math.sin(tt * 2.4) * .08) + ')'; ctx.beginPath(); ctx.ellipse(0, s * .2, s * .36, s * .14, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8E95A3'; rr(-s * .24, s * .06, s * .48, s * .16, s * .03); ctx.fill(); ctx.fillStyle = '#A9B0BD'; rr(-s * .2, -s * .02, s * .4, s * .1, s * .03); ctx.fill();
    ctx.fillStyle = '#B9C0CC'; ctx.beginPath(); ctx.moveTo(-s * .15, 0); ctx.quadraticCurveTo(-s * .17, -s * .2, 0, -s * .22); ctx.quadraticCurveTo(s * .17, -s * .2, s * .15, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#C9CFD9'; ctx.beginPath(); ctx.arc(0, -s * .3, s * .1, 0, TAU); ctx.fill(); ctx.fillStyle = '#6E7584'; ctx.fillRect(-s * .07, -s * .32, s * .14, s * .025);
    ctx.fillStyle = '#E8B931'; ctx.beginPath(); ctx.moveTo(-s * .09, -s * .16); ctx.lineTo(s * .09, -s * .16); ctx.lineTo(s * .09, -s * .06); ctx.quadraticCurveTo(0, s * .02, -s * .09, -s * .06); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#A37A0C'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#FFF3C2'; const sp = (tt * .8) % 1; ctx.globalAlpha = 1 - sp; ctx.beginPath(); ctx.arc(s * .2 * Math.sin(tt * 3), -s * .3 - sp * s * .3, s * .025, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  else if(k === 'ev' && it.ev === 'bounty'){ // 현상금 게시판: 나무 판 + 핀으로 꽂은 수배서
    const tt = performance.now() / 1000; ctx.fillStyle = '#8A5A2B'; ctx.fillRect(-s * .2, -s * .02, s * .05, s * .3); ctx.fillRect(s * .15, -s * .02, s * .05, s * .3);
    ctx.fillStyle = '#B5884F'; rr(-s * .32, -s * .38, s * .64, s * .42, s * .04); ctx.fill(); ctx.strokeStyle = '#7A522A'; ctx.lineWidth = 2; ctx.stroke();
    ctx.save(); ctx.rotate(Math.sin(tt * 2) * .04); ctx.fillStyle = '#FFF6E0'; rr(-s * .17, -s * .34, s * .34, s * .34, s * .02); ctx.fill();
    ctx.fillStyle = '#E0352B'; ctx.font = `800 ${s * .11}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('수배', 0, -s * .23);
    ctx.fillStyle = '#3A3550'; ctx.beginPath(); ctx.arc(0, -s * .13, s * .055, 0, TAU); ctx.fill(); ctx.fillRect(-s * .08, -s * .08, s * .16, s * .05); ctx.restore();
    ctx.fillStyle = '#E0352B'; ctx.beginPath(); ctx.arc(0, -s * .35, s * .03, 0, TAU); ctx.fill(); }
  else if(k === 'ev' && it.ev === 'anvil'){ // 떠돌이 모루: 검은 쇠 모루 + 나무 받침 + 망치, 가끔 불똥
    const tt = performance.now() / 1000;
    ctx.fillStyle = '#8A5A2B'; ctx.fillRect(-s * .14, s * .02, s * .28, s * .2); ctx.fillStyle = '#6B4420'; ctx.fillRect(-s * .18, s * .18, s * .36, s * .06);
    ctx.fillStyle = '#3A3F4B'; ctx.beginPath(); ctx.moveTo(-s * .32, -s * .12); ctx.lineTo(s * .22, -s * .12); ctx.quadraticCurveTo(s * .36, -s * .1, s * .38, -s * .02); ctx.lineTo(s * .1, -s * .02); ctx.lineTo(s * .08, s * .04); ctx.lineTo(-s * .12, s * .04); ctx.lineTo(-s * .16, -s * .02); ctx.lineTo(-s * .3, -s * .04); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-s * .3, -s * .12, s * .5, s * .025);
    ctx.save(); ctx.translate(s * .12, -s * .2); ctx.rotate(-.6 + Math.sin(tt * 2) * .08); ctx.fillStyle = '#A0703F'; ctx.fillRect(-s * .02, -s * .2, s * .04, s * .22); ctx.fillStyle = '#6E7380'; ctx.fillRect(-s * .08, -s * .26, s * .16, s * .08); ctx.restore();
    if((tt * 1.3) % 1 < .25){ ctx.fillStyle = '#FFB800'; for(let i = 0; i < 3; i++){ ctx.beginPath(); ctx.arc(-s * .05 + i * s * .06, -s * .18 - ((tt * 1.3) % 1) * s * .4 - i * s * .03, s * .018, 0, TAU); ctx.fill(); } } }
  else if(k === 'ev' && it.ev === 'well'){ // 소원 우물: 돌 테두리 + 반짝이는 물 + 작은 지붕
    const tt = performance.now() / 1000;
    ctx.fillStyle = '#9AA1AE'; ctx.beginPath(); ctx.ellipse(0, s * .08, s * .3, s * .17, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7C8391'; for(let i = 0; i < 8; i++){ const a = i / 8 * TAU; ctx.beginPath(); ctx.ellipse(Math.cos(a) * s * .25, s * .08 + Math.sin(a) * s * .13, s * .07, s * .045, 0, 0, TAU); ctx.fill(); }
    const g = ctx.createRadialGradient(0, s * .06, 1, 0, s * .08, s * .2); g.addColorStop(0, '#BFF0FF'); g.addColorStop(1, '#2F9BFF'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, s * .07, s * .2, s * .1, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.5; const rp = (tt * .8) % 1; ctx.globalAlpha = 1 - rp; ctx.beginPath(); ctx.ellipse(0, s * .07, s * .18 * rp, s * .09 * rp, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = '#8A5A2B'; ctx.fillRect(-s * .26, -s * .34, s * .04, s * .4); ctx.fillRect(s * .22, -s * .34, s * .04, s * .4);
    ctx.fillStyle = '#C0392B'; ctx.beginPath(); ctx.moveTo(-s * .34, -s * .3); ctx.lineTo(0, -s * .48); ctx.lineTo(s * .34, -s * .3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#FFD23F'; ctx.beginPath(); ctx.arc(s * .02, -s * .02 + Math.sin(tt * 3) * s * .02, s * .04, 0, TAU); ctx.fill(); }
  else if(k === 'ev' && it.ev === 'bell'){ // 도전의 종
    const sw = Math.sin(performance.now() / 500) * .15; ctx.strokeStyle = '#8A5A2B'; ctx.lineWidth = s * .05; ctx.beginPath(); ctx.moveTo(-s * .22, s * .22); ctx.lineTo(-s * .22, -s * .32); ctx.lineTo(s * .22, -s * .32); ctx.lineTo(s * .22, s * .22); ctx.stroke();
    ctx.save(); ctx.translate(0, -s * .3); ctx.rotate(sw); const g = ctx.createLinearGradient(-s * .15, 0, s * .15, 0); g.addColorStop(0, '#E39A00'); g.addColorStop(.5, '#FFE38A'); g.addColorStop(1, '#C98400'); ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-s * .06, s * .03); ctx.quadraticCurveTo(-s * .14, s * .1, -s * .16, s * .3); ctx.lineTo(s * .16, s * .3); ctx.quadraticCurveTo(s * .14, s * .1, s * .06, s * .03); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#8A5A00'; ctx.beginPath(); ctx.arc(0, s * .32, s * .04, 0, TAU); ctx.fill(); ctx.restore(); }
  else if(k === 'whet'){ ctx.fillStyle = '#9AA0AA'; rr(-s * .24, -s * .08, s * .48, s * .16, s * .04); ctx.fill(); }
  else if(k === 'patch'){ ctx.fillStyle = '#69A5FF'; rr(-s * .18, -s * .18, s * .36, s * .36, s * .06); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.setLineDash([3, 3]); ctx.lineWidth = 2; rr(-s * .13, -s * .13, s * .26, s * .26, s * .04); ctx.stroke(); ctx.setLineDash([]); }
  else if(k === 'weapon'){ ctx.rotate(-.7); ctx.fillStyle = '#8A5A2B'; ctx.fillRect(-s * .03, -s * .1, s * .06, s * .36); ctx.fillStyle = it.it && it.it.name === '금빛 망치' ? '#FFB800' : '#6E7380'; rr(-s * .14, -s * .2, s * .28, s * .12, s * .03); ctx.fill(); }
  else if(k === 'armor'){ ctx.fillStyle = '#5B8DEF'; ctx.beginPath(); ctx.moveTo(-s * .2, -s * .18); ctx.lineTo(-s * .06, -s * .2); ctx.lineTo(0, -s * .12); ctx.lineTo(s * .06, -s * .2); ctx.lineTo(s * .2, -s * .18); ctx.lineTo(s * .18, s * .2); ctx.lineTo(-s * .18, s * .2); ctx.closePath(); ctx.fill(); }
  if(it.it && it.it.plus){ ctx.restore(); ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#248A3D'; ctx.font = `800 ${s * .2}px Pretendard Variable, sans-serif`; ctx.fillText('+' + it.it.plus, s * .14, -s * .14); }
  ctx.restore();
}
function drawKtm(ox, oy){ if(!run.ktm) return;  const k = run.ktm, cx = ox + (k.x + .5) * TS, cy = oy + (k.y + .5) * TS; ctx.save(); ctx.globalAlpha = .18 + (k.t <= 1 ? .12 * Math.sin(performance.now() / 80) : 0); ctx.fillStyle = '#12B886'; ctx.fillRect(ox + (k.x - KT_R) * TS, oy + (k.y - KT_R) * TS, TS * (KT_R * 2 + 1), TS * (KT_R * 2 + 1)); ctx.globalAlpha = 1; ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#087F5B'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, TS * .24, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = k.t <= 1 ? '#E03131' : '#087F5B'; ctx.font = `800 ${Math.round(TS * .26)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(k.t, cx, cy + 1); ctx.textBaseline = 'alphabetic'; ctx.restore(); }
function drawWorldFlat(dt, t, ox, oy, x0, y0, x1, y1, A){
  // 바닥과 벽
  for(let y = y0; y < y1; y++) for(let x = x0; x < x1; x++){
    const i = y * mw + x; if(!seen[i]) continue;
    const px = ox + x * TS, py = oy + y * TS, m = map[i];
    if(m){
      ctx.fillStyle = (x + y) % 2 ? A.floor : A.alt; ctx.fillRect(px, py, TS + .5, TS + .5);
      if(m === 2){ ctx.fillStyle = '#007AFF'; for(let k = 0; k < 4; k++){ ctx.globalAlpha = .25 + k * .2; ctx.fillRect(px + TS * .15, py + TS * (.18 + k * .17), TS * .7 - k * TS * .12, TS * .12); } ctx.globalAlpha = 1; }
    } else {
      // 바닥과 닿은 벽만 그려요
      let edge = false; for(const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]){ const nx = x + dx, ny = y + dy; if(inMap(nx, ny) && map[ny * mw + nx]){ edge = true; break; } }
      if(edge){ ctx.fillStyle = A.wall; rr(px + 1, py + 1, TS - 2, TS - 2, TS * .18); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.55)'; rr(px + 3, py + 3, TS - 6, TS * .3, TS * .12); ctx.fill(); }
    }
    if(!vis[i]){ ctx.fillStyle = 'rgba(233,234,239,.62)'; ctx.fillRect(px, py, TS + .5, TS + .5); }
  }
  drawGoo(ox, oy, t);
  // 보스 예고
  for(const f of foes) if(f.tele && f.tele.safe) for(const [x, y] of f.tele.safe){ const px = ox + x * TS, py = oy + y * TS; ctx.fillStyle = `rgba(52,199,89,${.28 + Math.sin(t * 8) * .1})`; ctx.fillRect(px + 2, py + 2, TS - 4, TS - 4); ctx.strokeStyle = 'rgba(52,199,89,.9)'; ctx.lineWidth = 2.5; ctx.strokeRect(px + 3, py + 3, TS - 6, TS - 6); }
  for(const f of foes) if(f.tele){ const a = (f.tele.type === 'sig' ? .3 : .22) + Math.sin(t * (f.tele.wait ? 6 : 14)) * .1;
    for(const [x, y] of f.tele.cells){ const px = ox + x * TS, py = oy + y * TS; ctx.fillStyle = `rgba(224,53,43,${a})`; ctx.fillRect(px + 2, py + 2, TS - 4, TS - 4);
      ctx.save(); ctx.beginPath(); ctx.rect(px + 2, py + 2, TS - 4, TS - 4); ctx.clip(); ctx.strokeStyle = 'rgba(224,53,43,.35)'; ctx.lineWidth = TS * .12; const off = (t * TS * .8) % (TS * .5);
      for(let d = -TS; d < TS * 2; d += TS * .5){ ctx.beginPath(); ctx.moveTo(px + d + off, py); ctx.lineTo(px + d + off - TS, py + TS); ctx.stroke(); } ctx.restore();
      ctx.strokeStyle = 'rgba(224,53,43,.85)'; ctx.lineWidth = 2; ctx.strokeRect(px + 3, py + 3, TS - 6, TS - 6); }
    const c0 = f.tele.cells[Math.floor(f.tele.cells.length / 2)]; if(c0){ const px = ox + (c0[0] + .5) * TS, py = oy + (c0[1] + .5) * TS - TS * (.1 + Math.abs(Math.sin(t * 6)) * .12); ctx.fillStyle = '#E0352B'; ctx.beginPath(); ctx.arc(px, py, TS * .2, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `900 ${TS * .28}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', px, py + 1); ctx.textBaseline = 'alphabetic'; } }
  // 물건
  drawKtm(ox, oy);
  for(const it of items){ if(!vis[it.y * mw + it.x] && !seen[it.y * mw + it.x]) continue; if(!vis[it.y * mw + it.x]) ctx.globalAlpha = .5; drawItem(it, ox + (it.x + .5) * TS, oy + (it.y + .5) * TS + Math.sin(t * 3 + it.x) * 2, TS); ctx.globalAlpha = 1; }
  // 적 (보간)
  for(const f of foes){
    f.rx += (f.x - f.rx) * Math.min(1, dt * 16); f.ry += (f.y - f.ry) * Math.min(1, dt * 16); f.flash = Math.max(0, f.flash - dt); if(f.pullFx > 0) f.pullFx -= dt;
    const tx = Math.round(f.rx), ty = Math.round(f.ry);
    if(!f.boss && !vis[ty * mw + tx]) continue;
    let lx = 0, ly = 0; if(f.lunge > 0){ f.lunge -= dt; lx = f.ldir[0] * TS * .25 * (f.lunge / .12); ly = f.ldir[1] * TS * .25 * (f.lunge / .12); }
    const cx = ox + (f.rx + (f.boss ? 1 : .5)) * TS + lx, cy = oy + (f.ry + (f.boss ? 1 : .5)) * TS + ly;
    drawFoe(f, cx, cy, TS, t);
    if(!f.boss && f.hp < f.max){ ctx.fillStyle = 'rgba(112,115,124,.3)'; ctx.fillRect(cx - TS * .3, cy - TS * .45, TS * .6, 4); ctx.fillStyle = '#E0352B'; ctx.fillRect(cx - TS * .3, cy - TS * .45, TS * .6 * f.hp / f.max, 4); }
  }
  let px = ox + (run.x + .5) * TS, py = oy + (run.y + .5) * TS;
  if(lungeT > 0){ lungeT -= dt; px += lungeDir[0] * TS * .3 * (lungeT / .12); py += lungeDir[1] * TS * .3 * (lungeT / .12); }
  if(bumpT > 0){ bumpT -= dt; px += bumpDir[0] * TS * .1; py += bumpDir[1] * TS * .1; }
  drawHero(px, py, TS, run.face || 1, t);
}
// 입체 화면: 바닥 → 벽 그늘 → 줄마다 (벽·소품 → 물건 → 적·일꾼) 순서로 그려 앞뒤가 맞아요
function drawWorld(dt, t, ox, oy, x0, y0, x1, y1, A){
  const ai = areaIdx(), tx = areaTex(ai, TS), WH = TS * WALL_H;
  const isWall = (x, y) => !inMap(x, y) || !map[y * mw + x];
  y1 = Math.min(mh, y1 + 1);
  // 바닥
  for(let y = y0; y < y1; y++) for(let x = x0; x < x1; x++){
    const i = y * mw + x; if(!seen[i] || !map[i]) continue;
    const px = ox + x * TS, py = oy + y * TS;
    { const hv = hash2(x, y, run.floor); ctx.drawImage(tx.floor[hv < .14 ? 2 + (hv < .07 ? 1 : 0) : (x + y) % 2], px, py, TS + .5, TS + .5); }
    if(map[i] === 2){ // 계단: 아래로 내려가는 칸
      for(let k = 0; k < 4; k++){ const sh = k / 4; ctx.fillStyle = `rgb(${Math.round(225 - sh * 150)},${Math.round(235 - sh * 140)},${Math.round(255 - sh * 90)})`; rr(px + TS * (.1 + k * .05), py + TS * (.12 + k * .19), TS * (.8 - k * .1), TS * .2, 3); ctx.fill(); }
      const gl = ctx.createRadialGradient(px + TS / 2, py + TS / 2, 2, px + TS / 2, py + TS / 2, TS * .8); gl.addColorStop(0, `rgba(0,122,255,${.25 + Math.sin(t * 3) * .1})`); gl.addColorStop(1, 'rgba(0,122,255,0)'); ctx.fillStyle = gl; ctx.fillRect(px - TS * .3, py - TS * .3, TS * 1.6, TS * 1.6);
    }
    // 벽 아래·옆 그늘 (앰비언트 오클루전)
    if(isWall(x, y - 1)){ const g = ctx.createLinearGradient(0, py, 0, py + TS * .45); g.addColorStop(0, 'rgba(40,35,60,.20)'); g.addColorStop(1, 'rgba(40,35,60,0)'); ctx.fillStyle = g; ctx.fillRect(px, py, TS + .5, TS * .45); }
    if(isWall(x - 1, y)){ const g = ctx.createLinearGradient(px, 0, px + TS * .22, 0); g.addColorStop(0, 'rgba(40,35,60,.10)'); g.addColorStop(1, 'rgba(40,35,60,0)'); ctx.fillStyle = g; ctx.fillRect(px, py, TS * .22, TS + .5); }
    if(isWall(x + 1, y)){ const g = ctx.createLinearGradient(px + TS, 0, px + TS * .78, 0); g.addColorStop(0, 'rgba(40,35,60,.10)'); g.addColorStop(1, 'rgba(40,35,60,0)'); ctx.fillStyle = g; ctx.fillRect(px + TS * .78, py, TS * .22, TS + .5); }
  }
  drawGoo(ox, oy, t);
  // 보스 예고
  for(const f of foes) if(f.tele && f.tele.safe) for(const [x, y] of f.tele.safe){ ctx.fillStyle = `rgba(52,199,89,${.35 + Math.sin(t * 8) * .1})`; ctx.fillRect(ox + x * TS + 2, oy + y * TS + 2, TS - 4, TS - 4); ctx.strokeStyle = 'rgba(30,150,60,.95)'; ctx.lineWidth = 3; ctx.strokeRect(ox + x * TS + 4, oy + y * TS + 4, TS - 8, TS - 8); }
  for(const f of foes) if(f.tele){ const a = .25 + Math.sin(t * 10) * .12; ctx.fillStyle = `rgba(224,53,43,${a})`; for(const [x, y] of f.tele.cells) ctx.fillRect(ox + x * TS + 2, oy + y * TS + 2, TS - 4, TS - 4); }
  // 그릴 것 모으기
  const rows = new Map(); const put = (ry, o) => { const k = Math.floor(ry); if(!rows.has(k)) rows.set(k, []); rows.get(k).push(o); };
  drawKtm(ox, oy);
  for(const it of items){ const i = it.y * mw + it.x; if(!seen[i]) continue; put(it.y, {z:1, f:() => { if(!vis[i]) ctx.globalAlpha = .5; const cx = ox + (it.x + .5) * TS, cy = oy + (it.y + .5) * TS; ctx.fillStyle = 'rgba(40,35,60,.14)'; ctx.beginPath(); ctx.ellipse(cx, cy + TS * .22, TS * .2, TS * .07, 0, 0, TAU); ctx.fill(); drawItem(it, cx, cy - TS * .05 + Math.sin(t * 3 + it.x) * 2, TS); ctx.globalAlpha = 1; }}); }
  for(const f of foes){
    f.rx += (f.x - f.rx) * Math.min(1, dt * 16); f.ry += (f.y - f.ry) * Math.min(1, dt * 16); f.flash = Math.max(0, f.flash - dt); if(f.pullFx > 0) f.pullFx -= dt;
    if(Math.abs(run.x - f.x) > .5) f.face = run.x < f.x ? -1 : 1;
    const tx2 = Math.round(f.rx), ty2 = Math.round(f.ry);
    if(!f.boss && !vis[ty2 * mw + tx2]) continue;
    let lx = 0, ly = 0; if(f.lunge > 0){ f.lunge -= dt; lx = f.ldir[0] * TS * .25 * (f.lunge / .12); ly = f.ldir[1] * TS * .25 * (f.lunge / .12); }
    const cx = ox + (f.rx + (f.boss ? 1 : .5)) * TS + lx, cy = oy + (f.ry + (f.boss ? 1 : .5)) * TS + ly;
    put(f.ry + (f.boss ? 1.4 : .4), {z:2, f:() => {
      drawFoe(f, cx, cy, TS, t);
      if(!f.boss && f.hp < f.max){ const bw = TS * .6, by = cy - TS * .62; ctx.fillStyle = 'rgba(255,255,255,.85)'; rr(cx - bw / 2 - 2, by - 2, bw + 4, 8, 4); ctx.fill(); ctx.fillStyle = '#E0352B'; rr(cx - bw / 2, by, bw * f.hp / f.max, 4, 2); ctx.fill(); }
    }});
  }
  // 주인공: 칸 사이를 부드럽게 미끄러지며 살짝 뛰어요(멀리 순간이동하면 바로 옮겨요)
  if(!heroR || Math.abs(heroR.x - run.x) + Math.abs(heroR.y - run.y) > 4) heroR = {x:run.x, y:run.y};
  heroR.x += (run.x - heroR.x) * Math.min(1, dt * 18); heroR.y += (run.y - heroR.y) * Math.min(1, dt * 18);
  const mv = Math.min(1, Math.abs(run.x - heroR.x) + Math.abs(run.y - heroR.y));
  let hx = ox + (heroR.x + .5) * TS, hy = oy + (heroR.y + .5) * TS - Math.sin(mv * Math.PI) * TS * .12;
  if(lungeT > 0){ lungeT -= dt; hx += lungeDir[0] * TS * .3 * (lungeT / .12); hy += lungeDir[1] * TS * .3 * (lungeT / .12); }
  if(bumpT > 0){ bumpT -= dt; hx += bumpDir[0] * TS * .1; hy += bumpDir[1] * TS * .1; }
  heroAtk = Math.max(0, heroAtk - dt); heroWalk = Math.max(0, heroWalk - dt);
  const hq = heroWalk > .14 ? [.92, 1.1] : heroWalk > .02 && mv < .15 ? [1.08, .93] : hurtFlash > .1 ? [1.12, .9] : [1, 1];
  put(heroR.y + .45, {z:3, f:() => { SQ = hq; drawHero(hx, hy, TS, run.face || 1, t); SQ = [1, 1];
    if(run.guardT > 0){ const k = run.guardT <= 3 ? (Math.sin(t * 12) > 0 ? .55 : .2) : .55; ctx.save(); ctx.globalAlpha = k; ctx.strokeStyle = '#E8B931'; ctx.lineWidth = 2.2; ctx.setLineDash([6, 4]); ctx.lineDashOffset = -t * 18; ctx.beginPath(); ctx.ellipse(hx, hy + TS * .05, TS * .5, TS * .46, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = .9; ctx.fillStyle = '#E8B931'; ctx.font = `800 ${Math.round(TS * .2)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('가호 ' + run.guardT, hx, hy - TS * .8); ctx.restore(); }
    if(charmIs('level')){ const full = run.hp >= maxHp(); ctx.save(); ctx.globalAlpha = full ? 1 : .35; ctx.fillStyle = full ? CHARMS.level.col : '#8E939E'; rr(hx - TS * .26, hy - TS * .62, TS * .52, TS * .12, TS * .06); ctx.fill(); ctx.fillStyle = '#E8FFF0'; ctx.beginPath(); ctx.arc(hx + (full ? 0 : TS * .14), hy - TS * .56, TS * .04, 0, TAU); ctx.fill(); ctx.restore(); }
    if(run.gearN > 0 && charmIs('gear')){ ctx.save(); ctx.fillStyle = CHARMS.gear.col; ctx.font = `800 ${Math.round(TS * .18)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('⚙️' + run.gearN + ' · ' + run.gearT, hx + TS * .62, hy - TS * .45); ctx.restore(); }
    if(charmIs('alarm')){ const on = alarmOn(); ctx.save(); const bx = hx, by = hy - TS * .62; if(on){ const g = ctx.createRadialGradient(bx, by, 0, bx, by, TS * .5); g.addColorStop(0, `rgba(255,60,48,${.35 + .25 * Math.sin(t * 12)})`); g.addColorStop(1, 'rgba(255,60,48,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, TS * .5, 0, TAU); ctx.fill(); } ctx.fillStyle = '#5B6573'; rr(bx - TS * .1, by + TS * .04, TS * .2, TS * .06, TS * .02); ctx.fill(); ctx.fillStyle = on ? (Math.sin(t * 12) > 0 ? '#FF3B30' : '#FF8A80') : '#B9BEC7'; ctx.beginPath(); ctx.arc(bx, by + TS * .04, TS * .09, Math.PI, 0); ctx.fill(); ctx.restore(); }
    if(charmIs('skate') && run.lastMv && (run.skN || 0) >= 1){ const ok = run.skN >= SK_N; ctx.save(); ctx.fillStyle = ok ? CHARMS.skate.col : 'rgba(0,180,216,.5)'; ctx.font = `800 ${Math.round(TS * .18)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('🛼 ' + run.skN, hx - TS * .42, hy - TS * .5); ctx.restore(); }
    if(charmIs('whistle')){ const left = WH_N - (run.whN || 0); ctx.save(); ctx.fillStyle = left <= 1 ? CHARMS.whistle.col : 'rgba(47,163,107,.6)'; ctx.font = `800 ${Math.round(TS * .18)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('📯 ' + left, hx + TS * .42, hy - TS * .5); ctx.restore(); }
    if(charmIs('helmet') && !run.helmetUsed){ ctx.save(); ctx.fillStyle = CHARMS.helmet.col; ctx.beginPath(); ctx.arc(hx, hy - TS * .5, TS * .17, Math.PI, 0); ctx.fill(); ctx.fillRect(hx - TS * .22, hy - TS * .51, TS * .44, TS * .05); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(hx - TS * .02, hy - TS * .66, TS * .04, TS * .14); ctx.restore(); }
    if(charmIs('batt')){ const n = run.batN || 0; ctx.save(); const bx = hx - TS * .2, by = hy - TS * .66, bw = TS * .4, bh = TS * .14; ctx.fillStyle = 'rgba(255,255,255,.85)'; rr(bx, by, bw, bh, TS * .03); ctx.fill(); ctx.strokeStyle = CHARMS.batt.col; ctx.lineWidth = 1.6; ctx.stroke(); ctx.fillStyle = CHARMS.batt.col; ctx.fillRect(bx + bw, by + bh * .3, TS * .03, bh * .4);
      for(let i = 0; i < BATT_MAX; i++){ ctx.globalAlpha = i < n ? (n >= BATT_MAX ? .7 + .3 * Math.sin(t * 10) : 1) : .15; ctx.fillRect(bx + 2 + i * (bw - 4) / BATT_MAX, by + 2, (bw - 4) / BATT_MAX - 2, bh - 4); } ctx.restore(); }
    if(run.towelN > 0){ ctx.save(); ctx.fillStyle = '#0CA678'; ctx.font = `800 ${Math.round(TS * .18)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('🧺 ' + run.towelN, hx - TS * .62, hy + TS * .78); ctx.restore(); }
    if(run.cellN > 0){ ctx.save(); ctx.fillStyle = '#E67700'; ctx.font = `800 ${Math.round(TS * .18)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('🔋 ' + run.cellN, hx + TS * .62, hy + TS * .78); ctx.restore(); }
    if(run.ordT > 0){ ctx.save(); ctx.fillStyle = run.ordT <= 3 ? '#E03131' : '#364FC7'; ctx.font = `800 ${Math.round(TS * .18)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`📋 ${run.ordN || 0}/${ORD_K} · ${run.ordT}턴`, hx, hy - TS * .78); ctx.restore(); }
    if(run.basketN > 0){ ctx.save(); ctx.fillStyle = '#8B5E3C'; ctx.font = `800 ${Math.round(TS * .18)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('🪣 ' + run.basketN, hx, hy + TS * .78); ctx.restore(); }
    if(run.tipN > 0){ ctx.save(); ctx.fillStyle = '#E67700'; ctx.font = `800 ${Math.round(TS * .18)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('🪙 ' + run.tipN, hx - TS * .62, hy - TS * .45); ctx.restore(); }
    if(run.lpN > 0){ ctx.save(); ctx.fillStyle = '#F08C00'; ctx.font = `800 ${Math.round(TS * .18)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('🔎 ' + run.lpN, hx - TS * .62, hy + TS * .3); ctx.restore(); }
    if(run.awlN > 0){ ctx.save(); ctx.fillStyle = '#4263EB'; ctx.font = `800 ${Math.round(TS * .18)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('🪛 ' + run.awlN, hx + TS * .62, hy - TS * .45); ctx.restore(); }
    if(run.pylonT > 0){ ctx.save(); ctx.fillStyle = '#E8590C'; ctx.font = `800 ${Math.round(TS * .18)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('🚧 고깔 ' + run.pylonT + '턴', hx, hy + TS * .78); ctx.restore(); }
    if(run.packT > 0){ ctx.save(); ctx.fillStyle = '#D9480F'; ctx.font = `800 ${Math.round(TS * .18)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('♨️ ' + run.packT + '턴', hx - TS * .62, hy - TS * .45); ctx.restore(); }
    if(run.tarpN > 0){ ctx.save(); ctx.fillStyle = '#1864AB'; ctx.font = `800 ${Math.round(TS * .18)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('⛺ 방수포 ' + run.tarpN, hx + TS * .62, hy - TS * .45); ctx.restore(); }
    if(run.bpN > 0){ ctx.save(); ctx.fillStyle = '#1971C2'; ctx.font = `800 ${Math.round(TS * .18)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('📘 도면 ' + run.bpN, hx - TS * .62, hy - TS * .45); ctx.restore(); }
    if(run.latheN > 0){ ctx.save(); ctx.fillStyle = '#A0662E'; ctx.font = `800 ${Math.round(TS * .18)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('🪵 휘감기 ' + run.latheN, hx + TS * .62, hy - TS * .45); ctx.restore(); }
    if(run.sharpN > 0){ ctx.save(); ctx.fillStyle = '#3A8FC8'; ctx.font = `800 ${Math.round(TS * .18)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('🪨 날 ' + run.sharpN, hx - TS * .62, hy - TS * .45); ctx.restore(); }
    if(run.freezeT > 0){ ctx.save(); ctx.fillStyle = '#2F80ED'; ctx.font = `800 ${Math.round(TS * .2)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('🕰️ 멈춤 ' + run.freezeT, hx, hy - TS * (run.guardT > 0 ? 1.02 : .8)); ctx.restore(); } }});
  // 쓰러진 적: 납작하게 눌렸다가 하얗게 번쩍이며 사라져요
  for(const c of corpses){ c.t += dt; const k = c.t / .32; if(k >= 1) continue;
    const cx = ox + (c.x + .5) * TS, cy = oy + (c.y + .5) * TS;
    put(c.y + .4, {z:2, f:() => { const sc = TS * c.size * 1.25; ctx.globalAlpha = 1 - k * k; SQ = [1 + k * .5, Math.max(.05, 1 - k * .9)]; spr('foes_' + c.k + '_0', cx, cy + TS * c.size * .3, sc, c.face < 0, k < .5); SQ = [1, 1]; ctx.globalAlpha = 1; }}); }
  corpses = corpses.filter(c => c.t < .32);
  // 줄마다: 벽(그 줄) → 그 줄의 물건·적·일꾼
  for(let y = y0; y < y1; y++){
    for(let x = x0; x < x1; x++){
      const i = y * mw + x; if(!seen[i] || map[i]) continue;
      let edge = false; for(const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]){ const nx = x + dx, ny = y + dy; if(inMap(nx, ny) && map[ny * mw + nx]){ edge = true; break; } }
      if(!edge) continue;
      const px = ox + x * TS, py = oy + y * TS, fog = !vis[i] && !(y + 1 < mh && vis[i + mw]);
      const pr = propAt(x, y);
      if(pr){ // 소품: 바닥을 깔고 그 위에 통·상자
        ctx.drawImage(tx.floor[0], px, py, TS + .5, TS + .5);
        const g = ctx.createLinearGradient(0, py, 0, py + TS); g.addColorStop(0, 'rgba(40,35,60,.22)'); g.addColorStop(1, 'rgba(40,35,60,.04)'); ctx.fillStyle = g; ctx.fillRect(px, py, TS + .5, TS + .5);
        spr('props_' + pr + '_0', px + TS / 2, py + TS * .78, TS * .95, hash2(x, y, 3) < .5);
        if(pr === 'lantern'){ const gl = ctx.createRadialGradient(px + TS / 2, py + TS * .2, 2, px + TS / 2, py + TS * .2, TS * 1.6); gl.addColorStop(0, `rgba(255,200,90,${.28 + Math.sin(t * 7 + x) * .04})`); gl.addColorStop(1, 'rgba(255,200,90,0)'); ctx.fillStyle = gl; ctx.fillRect(px - TS * 1.2, py - TS * 1.4, TS * 3.4, TS * 3.2); }
      } else {
        const below = y + 1 < mh && map[i + mw], above = y > 0 && map[i - mw];
        const wh = above ? WH * .35 : WH; // 아래쪽 경계 벽은 낮은 턱으로 (일꾼이 가려지지 않게)
        if(below) ctx.drawImage(tx.front, px, py + TS - wh, TS + .5, wh);
        ctx.drawImage(tx.top, px, py - wh + (above ? 0 : 0), TS + .5, TS + .5 - (below ? 0 : 0));
        // 바닥과 닿은 모서리에 또렷한 선
        ctx.strokeStyle = 'rgba(50,42,72,.28)'; ctx.lineWidth = 1.5; ctx.beginPath();
        const ty = py - wh;
        if(above){ ctx.moveTo(px, ty + .75); ctx.lineTo(px + TS, ty + .75); }
        if(below){ ctx.moveTo(px, ty + TS - .75); ctx.lineTo(px + TS, ty + TS - .75); }
        if(x > 0 && map[i - 1]){ ctx.moveTo(px + .75, ty); ctx.lineTo(px + .75, ty + TS); }
        if(x + 1 < mw && map[i + 1]){ ctx.moveTo(px + TS - .75, ty); ctx.lineTo(px + TS - .75, ty + TS); }
        ctx.stroke();
      }
      if(fog){ ctx.fillStyle = 'rgba(233,234,239,.55)'; ctx.fillRect(px, py - (pr ? 0 : (y > 0 && map[i - mw] ? WH * .35 : WH)), TS + .5, TS + .5); }
    }
    // 시야 밖 바닥 안개 (이 줄)
    for(let x = x0; x < x1; x++){ const i = y * mw + x; if(seen[i] && map[i] && !vis[i]){ ctx.fillStyle = 'rgba(233,234,239,.6)'; ctx.fillRect(ox + x * TS, oy + y * TS, TS + .5, TS + .5); } }
    const list = rows.get(y); if(list){ list.sort((a, b) => a.z - b.z); for(const o of list) o.f(); }
  }
  // 따뜻한 작업등: 일꾼 주변은 밝게, 먼 곳은 살짝 어둡게
  const MD = mood(), fl = flicker(t, MD.flick), [dr, dg, db] = MD.dark, [lr, lgr, lb] = MD.lamp;
  const lg = ctx.createRadialGradient(hx, hy, TS * 1.2, hx, hy, Math.max(W, H) * .75);
  lg.addColorStop(0, 'rgba(255,236,200,0)'); lg.addColorStop(.55, `rgba(${dr},${dg},${db},${.06 + (1 - fl) * .1})`); lg.addColorStop(1, `rgba(${dr},${dg},${db},${.22 + (1 - fl) * .2})`);
  ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
  if(modIs('dark')){ const dk = ctx.createRadialGradient(hx, hy, TS * 1.6, hx, hy, TS * 6.5); dk.addColorStop(0, 'rgba(20,22,40,0)'); dk.addColorStop(1, 'rgba(20,22,40,.55)'); ctx.fillStyle = dk; ctx.fillRect(0, 0, W, H); }
  if(modIs('quiet')){ ctx.fillStyle = 'rgba(60,70,140,.08)'; ctx.fillRect(0, 0, W, H); }
  const warm = ctx.createRadialGradient(hx, hy, 0, hx, hy, TS * 3); warm.addColorStop(0, `rgba(${lr},${lgr},${lb},${.16 * fl})`); warm.addColorStop(1, `rgba(${lr},${lgr},${lb},0)`);
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = warm; ctx.fillRect(hx - TS * 3, hy - TS * 3, TS * 6, TS * 6); ctx.globalCompositeOperation = 'source-over';
}
let lastT = 0;
// 타격 연출: 초승달 궤적, 별빛, 회오리, 잔상, 대청소 물결, 먼지 구름
function crescent(cx, cy, r, a0, a1, w, col, glow){
  ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = glow; ctx.fillStyle = col;
  ctx.beginPath(); ctx.arc(cx, cy, r, a0, a1); const n = 14; for(let i = n; i >= 0; i--){ const a = a0 + (a1 - a0) * i / n, ww = w * Math.sin(Math.PI * i / n); ctx.lineTo(cx + Math.cos(a) * (r - ww), cy + Math.sin(a) * (r - ww) * 1); } ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(cx, cy, r, a0 + (a1 - a0) * .25, a1); for(let i = 10; i >= 0; i--){ const a = a0 + (a1 - a0) * (.25 + .75 * i / 10), ww = w * .35 * Math.sin(Math.PI * i / 10); ctx.lineTo(cx + Math.cos(a) * (r - ww), cy + Math.sin(a) * (r - ww)); } ctx.closePath(); ctx.fill();
  ctx.restore();
}
function star4(x, y, L, col, rot){
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, L); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.35, col); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.globalAlpha *= .7; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, L, 0, TAU); ctx.fill(); ctx.globalAlpha /= .7;
  ctx.fillStyle = '#fff'; for(let i = 0; i < 4; i++){ const l = i % 2 ? L * .6 : L; ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, -l); ctx.lineTo(L * .08, 0); ctx.lineTo(0, L * .14); ctx.lineTo(-L * .08, 0); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
function drawFx2(e, ox, oy, dt, t){
  const k = 1 - Math.max(0, e.t) / e.max, X = ox + e.x * TS, Y = oy + e.y * TS;
  if(e.slash){
    const span = e.big ? 2.6 : 2.0, sweep = Math.min(1, k / .6), a0 = e.ang - span / 2 - .6, dir = e.flip ? -1 : 1;
    const from = dir > 0 ? a0 : a0 + span, to = from + dir * span * (1 - Math.pow(1 - sweep, 3));
    ctx.globalAlpha = k < .6 ? 1 : 1 - (k - .6) / .4;
    crescent(X - Math.cos(e.ang) * TS * .25, Y - Math.sin(e.ang) * TS * .25, TS * (e.big ? .72 : .58), Math.min(from, to), Math.max(from, to), TS * (e.big ? .2 : .15), e.c, 14);
    ctx.globalAlpha = 1;
  } else if(e.star){
    ctx.globalAlpha = k < .3 ? 1 : 1 - (k - .3) / .7; star4(X, Y, TS * .55 * e.s * (k < .3 ? .4 + k * 2 : 1), e.c, k * .6); ctx.globalAlpha = 1;
  } else if(e.whirl){
    ctx.globalAlpha = k < .5 ? 1 : 1 - (k - .5) / .5;
    for(let i = 0; i < 3; i++){ const a = k * 9 + i * TAU / 3; crescent(X, Y + TS * .1, TS * (1.15 + k * .35), a, a + 1.5, TS * .22, '#5AA2FF', 16); }
    ctx.globalAlpha = 1;
    if(Math.random() < .6) fx.push({x:e.x + (Math.random() - .5) * 2.4, y:e.y + .3 + (Math.random() - .5) * 1.4, vx:(Math.random() - .5), vy:-.6, t:.4, c:'rgba(210,200,180,.8)', r:3});
  } else if(e.streak){
    const n = 5; for(let i = 0; i < n; i++){ const q = i / (n - 1), gx = e.x + (e.tx - e.x) * q, gy = e.y + (e.ty - e.y) * q;
      ctx.globalAlpha = (1 - k) * (.12 + q * .3); drawHero(ox + gx * TS, oy + gy * TS, TS, e.face || 1, t); }
    ctx.globalAlpha = (1 - k) * .7; ctx.strokeStyle = '#5AA2FF'; ctx.lineWidth = TS * .16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(X, Y + TS * .1); ctx.lineTo(ox + e.tx * TS, oy + e.ty * TS + TS * .1); ctx.stroke(); ctx.lineCap = 'butt'; ctx.globalAlpha = 1;
  } else if(e.sweep){
    // 화면을 가로지르는 빛 물결 + 반짝이
    const x = -W * .3 + k * W * 1.6, g = ctx.createLinearGradient(x - 220, 0, x + 60, 0);
    g.addColorStop(0, 'rgba(255,214,90,0)'); g.addColorStop(.75, `rgba(255,226,140,${.55 * (1 - k * .5)})`); g.addColorStop(.92, `rgba(255,255,255,${.85 * (1 - k * .5)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 260, 0); ctx.lineTo(x + 60, 0); ctx.lineTo(x - 40, H); ctx.lineTo(x - 360, H); ctx.fill(); ctx.restore();
    for(let i = 0; i < 4; i++){ const sy = Math.random() * H; ctx.globalAlpha = .9; star4(x - 60 - Math.random() * 160, sy, 6 + Math.random() * 10, '#FFE27A', Math.random()); } ctx.globalAlpha = 1;
  } else if(e.puff){
    e.x += e.vx * dt; e.y += e.vy * dt; e.vx *= .92; e.vy *= .92;
    ctx.globalAlpha = (1 - k) * .75; ctx.fillStyle = '#F4F1EA'; ctx.beginPath(); ctx.arc(X, Y, TS * e.r * (1 + k * 1.2), 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(200,192,180,.5)'; ctx.beginPath(); ctx.arc(X + TS * .05, Y + TS * .06, TS * e.r * .8 * (1 + k), 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  }
}
// 작업등 아래 떠다니는 먼지
// 구역마다 다른 공기: 떠다니는 것·작업등 색·깜빡임
const MOOD = [
  {kind:'dust', lamp:[255, 214, 140], dark:[50, 45, 80], flick:.03},
  {kind:'shaving', lamp:[255, 190, 110], dark:[70, 45, 30], flick:.04},
  {kind:'glint', lamp:[200, 228, 255], dark:[30, 50, 90], flick:.02},
  {kind:'bubble', lamp:[255, 196, 220], dark:[80, 40, 70], flick:.03},
  {kind:'spark', lamp:[205, 190, 255], dark:[40, 30, 90], flick:.12},
  {kind:'ash', lamp:[230, 200, 170], dark:[25, 22, 35], flick:.16},
];
const mood = () => !run ? MOOD[0] : run.floor > TOTAL_FLOORS ? MOOD[5] : MOOD[areaIdx()];
function flicker(t, f){ return 1 - f * (Math.sin(t * 13) * .5 + .5) * (Math.sin(t * 2.3) > .6 ? 1 : .25) - (f > .1 && Math.sin(t * 1.7) > .97 ? .35 : 0); }
let areaCard = null;
function showAreaCard(){ if(!run) return; const deep = run.floor > TOTAL_FLOORS, ai = areaIdx(); areaCard = {t:0, n:deep ? '깊은 창고' : AREAS[ai].name, d:deep ? '끝없이 이어지는 층이에요' : AREAS[ai].desc, k:deep ? `${run.floor}층` : `구역 ${ai + 1}/${AREAS.length}`}; }
function drawAreaCard(dt){
  if(!areaCard) return; areaCard.t += dt; const t = areaCard.t, D = 2.6; if(t > D){ areaCard = null; return; }
  const a = Math.min(1, t / .35, (D - t) / .5), y = H * .6 - (1 - Math.min(1, t / .35)) * 18, w = Math.min(W - 40, 340), h = 92, x = (W - w) / 2;
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(20,22,32,.18)'; ctx.beginPath(); ctx.roundRect(x + 2, y + 6, w, h, 22); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.88)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 22); ctx.fill();
  const [r, g, b] = mood().lamp; ctx.fillStyle = `rgb(${r * .55 | 0},${g * .55 | 0},${b * .7 | 0})`; ctx.fillRect(x + 22, y + h - 16, (w - 44) * Math.min(1, t / 1.2), 3);
  ctx.textAlign = 'center'; ctx.fillStyle = '#007AFF'; ctx.font = '700 12px Pretendard Variable, Pretendard, sans-serif'; ctx.fillText(areaCard.k, W / 2, y + 24);
  ctx.fillStyle = '#17171A'; ctx.font = '800 22px Pretendard Variable, Pretendard, sans-serif'; ctx.fillText(areaCard.n, W / 2, y + 50);
  ctx.fillStyle = 'rgba(23,23,26,.6)'; ctx.font = '500 13px Pretendard Variable, Pretendard, sans-serif'; ctx.fillText(areaCard.d, W / 2, y + 70);
  ctx.restore();
}
const motes = Array.from({length:34}, (_, i) => ({x:Math.random(), y:Math.random(), s:.5 + Math.random() * 1.6, p:Math.random() * 9}));
function drawMotes(t, hx, hy){
  const M = mood(), k = M.kind;
  ctx.save(); ctx.globalCompositeOperation = k === 'shaving' || k === 'ash' ? 'source-over' : 'lighter';
  for(const m of motes){
    const fall = k === 'shaving' || k === 'ash', rise = k === 'bubble' ? 1.6 : fall ? -1.1 : 1;
    const x = ((m.x * W + Math.sin(t * .3 + m.p) * 30 + t * 6 * m.s) % W + W) % W, y = ((m.y * H - t * 8 * m.s * rise) % H + H) % H;
    const d = Math.hypot(x - hx, y - hy) / (TS * 4), a = Math.max(0, 1 - d) * .55 + .08;
    if(k === 'shaving'){ ctx.save(); ctx.translate(x, y); ctx.rotate(t * (1 + m.s) + m.p); ctx.strokeStyle = `rgba(196,140,80,${.35 + a * .5})`; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, 2 + m.s * 1.6, 0, Math.PI * 1.3); ctx.stroke(); ctx.restore(); }
    else if(k === 'glint'){ const tw = Math.max(0, Math.sin(t * 3 + m.p * 4)); if(tw < .3) continue; const L = (2 + m.s * 2) * tw; ctx.strokeStyle = `rgba(210,235,255,${a * tw + .1})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x - L, y); ctx.lineTo(x + L, y); ctx.moveTo(x, y - L); ctx.lineTo(x, y + L); ctx.stroke(); }
    else if(k === 'bubble'){ const c = ['255,120,170', '90,210,200', '255,210,90', '150,140,255'][(m.p * 10 | 0) % 4], r = 2 + m.s * 2.2; ctx.strokeStyle = `rgba(${c},${.25 + a * .5})`; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); ctx.fillStyle = `rgba(255,255,255,${.2 + a * .4})`; ctx.beginPath(); ctx.arc(x - r * .35, y - r * .35, r * .3, 0, TAU); ctx.fill(); }
    else if(k === 'spark'){ const ph = (t * .7 + m.p) % 3; if(ph > .25){ ctx.fillStyle = `rgba(190,180,255,${a * .5})`; ctx.beginPath(); ctx.arc(x, y, m.s, 0, TAU); ctx.fill(); continue; } const e = ph / .25; ctx.strokeStyle = `rgba(255,240,170,${(1 - e) * .9})`; ctx.lineWidth = 1.5; for(let j = 0; j < 4; j++){ const an = m.p * 7 + j * 1.6, r0 = e * 10, r1 = r0 + 5; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); ctx.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); ctx.stroke(); } }
    else if(k === 'ash'){ ctx.fillStyle = `rgba(90,88,100,${.18 + a * .3})`; ctx.fillRect(x, y, 1.5 + m.s, 1.5 + m.s); }
    else { ctx.fillStyle = `rgba(255,230,180,${a})`; ctx.beginPath(); ctx.arc(x, y, m.s * 1.3, 0, TAU); ctx.fill(); }
  }
  ctx.restore();
}
function draw(dt, t){
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const A = area();
  ctx.fillStyle = '#E9EAEF'; ctx.fillRect(0, 0, W, H);
  if(!run || !map) return;
  // 카메라
  let ctx2 = run.x, cty = run.y;
  if(bossIntro && boss){ bossIntro.t += dt; const k = bossIntro.t / bossIntro.max; if(k < .78){ ctx2 = boss.x + .5; cty = boss.y + .5; } if(bossIntro.t >= bossIntro.max) bossIntro = null; }
  cam.x += (ctx2 - cam.x) * Math.min(1, dt * (bossIntro ? 4 : 12)); cam.y += (cty - cam.y) * Math.min(1, dt * (bossIntro ? 4 : 12));
  let sx = 0, sy = 0; if(shake > 0){ sx = (Math.random() - .5) * shake * 16; sy = (Math.random() - .5) * shake * 16; shake = Math.max(0, shake - dt * 2); }
  const ox = W / 2 - (cam.x + .5) * TS + sx, oy = camCY() - (cam.y + .5) * TS + sy;
  const x0 = Math.max(0, Math.floor(-ox / TS) - 1), y0 = Math.max(0, Math.floor(-oy / TS) - 1), x1 = Math.min(mw, Math.ceil((W - ox) / TS) + 1), y1 = Math.min(mh, Math.ceil((H - oy) / TS) + 1);
  { // 바깥 빈 곳: 설계도 모눈종이
    const g0 = TS, sx0 = ((ox % g0) + g0) % g0, sy0 = ((oy % g0) + g0) % g0;
    ctx.strokeStyle = 'rgba(0,122,255,.06)'; ctx.lineWidth = 1; ctx.beginPath();
    for(let x = sx0; x < W; x += g0){ ctx.moveTo(x, 0); ctx.lineTo(x, H); } for(let y = sy0; y < H; y += g0){ ctx.moveTo(0, y); ctx.lineTo(W, y); } ctx.stroke();
    const g4 = TS * 4, sx4 = ((ox % g4) + g4) % g4, sy4 = ((oy % g4) + g4) % g4;
    ctx.strokeStyle = 'rgba(0,122,255,.1)'; ctx.beginPath();
    for(let x = sx4; x < W; x += g4){ ctx.moveTo(x, 0); ctx.lineTo(x, H); } for(let y = sy4; y < H; y += g4){ ctx.moveTo(0, y); ctx.lineTo(W, y); } ctx.stroke(); }
  if(ART.ok) drawWorld(dt, t, ox, oy, x0, y0, x1, y1, A);
  else drawWorldFlat(dt, t, ox, oy, x0, y0, x1, y1, A);
  drawStairGuide(ox, oy, t);
  let px = ox + (run.x + .5) * TS, py = oy + (run.y + .5) * TS;
  if(ART.ok) drawMotes(t, px, py);
  if(spinFx > 0){ spinFx -= dt; const k = spinFx / .35; ctx.strokeStyle = `rgba(0,122,255,${k * .5})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(px, py + TS * .3, TS * (1.8 - k * .7), TS * (1.8 - k * .7) * .5, 0, 0, TAU); ctx.stroke(); }
  if(dashArmed){ ctx.strokeStyle = 'rgba(0,122,255,.55)'; ctx.setLineDash([6, 6]); ctx.lineWidth = 3; ctx.strokeRect(px - TS * 4.5, py - TS * .5, TS * 9, TS); ctx.strokeRect(px - TS * .5, py - TS * 4.5, TS, TS * 9); ctx.setLineDash([]); }
  if(ultFx > 0){ ultFx -= dt; ctx.fillStyle = `rgba(255,236,170,${ultFx * .22})`; ctx.fillRect(0, 0, W, H); }
  drawAreaCard(dt);
  // 효과
  for(const e of fx){
    e.t -= dt;
    if(e.slash || e.star || e.whirl || e.streak || e.sweep || e.puff){ drawFx2(e, ox, oy, dt, t); continue; }
    if(e.shot){ const k = 1 - e.t / e.max; ctx.fillStyle = e.c; ctx.beginPath(); ctx.arc(ox + (e.x + (e.tx - e.x) * k) * TS, oy + (e.y + (e.ty - e.y) * k) * TS, TS * .1, 0, TAU); ctx.fill(); }
    else if(e.ring){ ctx.strokeStyle = e.c; ctx.globalAlpha = Math.max(0, e.t / e.max); ctx.lineWidth = 3; rr(ox + (e.x - .45) * TS, oy + (e.y - .45) * TS, TS * .9, TS * .9, TS * .2); ctx.stroke(); ctx.globalAlpha = 1; }
    else { e.x += e.vx * dt; e.y += e.vy * dt; e.vx *= .9; e.vy *= .9; ctx.globalAlpha = Math.min(1, e.t * 2); ctx.fillStyle = e.c; ctx.beginPath(); ctx.arc(ox + e.x * TS, oy + e.y * TS, e.r, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  }
  fx = fx.filter(e => e.t > 0);
  ctx.textAlign = 'center';
  for(const tx of texts){ tx.t -= dt; tx.y -= dt * .8; ctx.globalAlpha = Math.min(1, tx.t * 2.5); ctx.font = `800 ${tx.big ? 20 : 15}px Pretendard Variable, sans-serif`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.strokeText(tx.v, ox + tx.x * TS, oy + tx.y * TS); ctx.fillStyle = tx.c; ctx.fillText(tx.v, ox + tx.x * TS, oy + tx.y * TS); }
  ctx.globalAlpha = 1; texts = texts.filter(x => x.t > 0);
  // 보스 체력
  if(boss){
    const w = Math.min(W - 40, 420), bx = (W - w) / 2, by = H - (save.set.pad ? 214 : 80);
    ctx.fillStyle = 'rgba(255,255,255,.8)'; rr(bx - 10, by - 26, w + 20, 44, 14); ctx.fill();
    ctx.fillStyle = '#171719'; ctx.font = '700 13px Pretendard Variable, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(boss.name + (boss.phase ? ' · 분노' : ''), bx, by - 8);
    ctx.fillStyle = 'rgba(112,115,124,.2)'; rr(bx, by, w, 9, 4.5); ctx.fill();
    ctx.fillStyle = '#E0352B'; rr(bx, by, Math.max(9, w * boss.hp / boss.max), 9, 4.5); ctx.fill();
  }
  // 미니맵
  const mmS = Math.max(2, Math.floor(Math.min(110 / mw, 80 / mh))), mmX = W - mw * mmS - 14, mmY = 150;
  ctx.fillStyle = 'rgba(255,255,255,.7)'; rr(mmX - 6, mmY - 6, mw * mmS + 12, mh * mmS + 12, 10); ctx.fill();
  for(let y = 0; y < mh; y++) for(let x = 0; x < mw; x++){ const i = y * mw + x; if(!seen[i] || !map[i]) continue; ctx.fillStyle = map[i] === 2 ? '#007AFF' : vis[i] ? '#C9CDD6' : '#E1E3E8'; ctx.fillRect(mmX + x * mmS, mmY + y * mmS, mmS, mmS); }
  ctx.fillStyle = '#FF9500'; ctx.fillRect(mmX + run.x * mmS - 1, mmY + run.y * mmS - 1, mmS + 2, mmS + 2);
  if(bossIntro && boss){ const k = bossIntro.t / bossIntro.max, bh = Math.min(1, k * 5, (1 - k) * 5) * H * .1;
    ctx.fillStyle = '#16141F'; ctx.fillRect(0, 0, W, bh); ctx.fillRect(0, H - bh, W, bh);
    const a = k < .2 ? (k - .08) / .12 : k > .8 ? (1 - k) / .2 : 1; if(a > 0){ ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, a)); ctx.textAlign = 'center';
      const y = H * .7, sc = k < .2 ? 1.15 - (k / .2) * .15 : 1; ctx.translate(W / 2, y); ctx.scale(sc, sc);
      ctx.fillStyle = '#E0352B'; ctx.font = '800 13px Pretendard Variable, sans-serif'; ctx.fillText('보 스', 0, -44);
      ctx.font = `900 ${Math.min(52, W * .09)}px Pretendard Variable, sans-serif`; ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.strokeText(boss.name, 0, 0); ctx.fillStyle = '#171719'; ctx.fillText(boss.name, 0, 0);
      const lw = Math.min(380, W * .6) * Math.min(1, k * 4); const lg = ctx.createLinearGradient(-lw / 2, 0, lw / 2, 0); lg.addColorStop(0, 'rgba(224,53,43,0)'); lg.addColorStop(.5, '#E0352B'); lg.addColorStop(1, 'rgba(224,53,43,0)'); ctx.fillStyle = lg; ctx.fillRect(-lw / 2, 14, lw, 3);
      ctx.font = '600 15px Pretendard Variable, sans-serif'; ctx.fillStyle = 'rgba(46,47,51,.9)'; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 4; ctx.strokeText(bossIntro.sub, 0, 40); ctx.fillText(bossIntro.sub, 0, 40); ctx.restore(); } }
  // 피격 붉은 테
  if(hurtFlash > 0){ hurtFlash -= dt; ctx.fillStyle = `rgba(224,53,43,${hurtFlash * .6})`; ctx.fillRect(0, 0, W, H); }
  if(stairFade > 0){ stairFade -= dt * 1.6; ctx.fillStyle = `rgba(242,242,247,${Math.max(0, stairFade)})`; ctx.fillRect(0, 0, W, H); }
}
// 첫 화면 배경: 작은 데모 던전
let demo = null;
function drawDemo(dt, t){
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#EEF0F5'; ctx.fillRect(0, 0, W, H);
  const s = Math.min(64, W / 7), cols = Math.ceil(W / s) + 1, rows = Math.ceil(H * .62 / s);
  for(let y = 0; y < rows; y++) for(let x = 0; x < cols; x++){
    const wall = y === 0 || (x + y * 3) % 11 === 0;
    const px = x * s - (t * 10 % s), py = y * s + 40;
    if(ART.ok){ const tx = areaTex(1, Math.round(s)); ctx.drawImage(tx.floor[(x + y) % 2], px, py, s + .5, s + .5); if(wall){ ctx.drawImage(tx.front, px, py + s - s * WALL_H, s + .5, s * WALL_H); ctx.drawImage(tx.top, px, py - s * WALL_H, s + .5, s + .5); } }
    else if(wall){ ctx.fillStyle = '#D9DCE4'; rr(px + 1, py + 1, s - 2, s - 2, s * .18); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.55)'; rr(px + 3, py + 3, s - 6, s * .3, s * .12); ctx.fill(); }
    else { ctx.fillStyle = (x + y) % 2 ? '#FFFFFF' : '#F6F7FA'; ctx.fillRect(px, py, s + .5, s + .5); }
  }
  const cy = 40 + s * 2.5;
  drawHero(W / 2, cy, s * (ART.ok ? 1.05 : 1.4), 1, t);
  const kinds = ['dust', 'nail', 'moth', 'slime', 'drop', 'robo'];
  kinds.forEach((k, i) => { const a = t * .4 + i / kinds.length * TAU; drawFoe({kind:k, size:1, col:FOES[k].col, flash:0, x:i, sleep:false, held:0}, W / 2 + Math.cos(a) * s * 2.6, cy + Math.sin(a) * s * 1.2, s, t); });
  drawItem({k:'weapon', it:{name:'금빛 망치'}}, W / 2 - s * 1.2, cy + s * 1.5, s);
  drawItem({k:'coffee'}, W / 2 + s * 1.3, cy + s * 1.4, s);
}

/* ───────── HUD ───────── */
function setHud(on){ $('hud').hidden = !on; $('controls').hidden = !on; document.querySelector('.pad').style.display = save.set.pad ? '' : 'none'; }
function updateHud(){
  if(!run) return;
  $('lv').textContent = 'Lv ' + run.lv;
  $('xpb').style.width = Math.min(100, run.xp / xpNeed() * 100) + '%';
  $('hpb').style.width = (run.hp / maxHp() * 100) + '%';
  $('hpTxt').textContent = run.hp + '/' + maxHp();
  $('floorTxt').textContent = run.floor > TOTAL_FLOORS ? `깊은 ${run.floor}층` : `${area().name} ${run.floor}층`;
  $('statline').innerHTML = `<span>공격 <b>${atk()}</b></span><span>방어 <b>${def()}</b></span><span>${run.weapon.name}${run.weapon.plus ? ' +' + run.weapon.plus : ''}</span><span>동전 <b>${run.gold}</b></span><span>처치 <b>${run.kills}</b></span>`;
  const bands = run.bag.filter(b => b.k === 'band').length, cof = run.bag.filter(b => b.k === 'coffee').length;
  $('quickTxt').textContent = bands ? `반창고 ${bands}` : cof ? `커피 ${cof}` : '회복 없음';
  $('stairBtn').hidden = !(map && map[run.y * mw + run.x] === 2);
  skillHud();
  updateGoal();
}
/* ───────── 지금 목표 · 첫 층 따라 하기 ───────── */
let tut = {moves:0, kill:0, loot:0, spin:0, on:0};
function tutActive(){ return tut.on && run && run.floor === 1 && !save.tutV; }
function anyVisible(list){ return list.some(o => !o.dead && vis[o.y * mw + o.x]); }
function stairsSeen(){ return run.stairs && seen[run.stairs[1] * mw + run.stairs[0]]; }
function tutCurrent(){
  if(!tutActive()) return null;
  if(tut.moves < 3) return {n:1, t:'화살표·WASD(폰은 십자 패드)로 한 칸씩 움직여요. 내가 한 번 움직이면 적도 한 번 움직여요.'};
  const adj = foes.some(f => !f.dead && Math.max(Math.abs(f.x - run.x), Math.abs(f.y - run.y)) === 1);
  if(!tut.kill && anyVisible(foes)) return {n:2, t:'적이 보여요. 적이 있는 칸으로 걸어 들어가면 망치로 때려요. 위 빨간 막대가 내 체력이에요.'};
  if(tut.kill && !tut.spin && adj && skillReady('spin')) return {n:3, t:'적이 옆에 붙었어요. Q(회전 망치)는 둘레 8칸을 한꺼번에 쳐요. 숫자가 0이 되면 다시 써요.'};
  if(!tut.loot && anyVisible(items)) return {n:4, t:'바닥의 물건 위로 걸어가면 주워요. 더 센 공구는 바로 손에 들고, 약한 건 재료로 분해돼요.'};
  if(stairsSeen()) return {n:5, t:'파란 계단이 이 층의 출구예요. 계단 위에 서서 내려가기(Enter)를 눌러요.'};
  if(tut.moves < 40) return {n:0, t:'어두운 곳으로 걸어가면 지도가 밝혀져요. 오른쪽 위 작은 지도에서 파란 점이 계단이에요.'};
  return null;
}
function tutFinish(){
  save.tutV = 1; tut.on = 0; persist();
  setTimeout(() => toast(`첫 층 통과! ${FLOORS_PER}층마다 구역 보스가 있어요. 쓰러져도 모은 재료는 남아 작업대에서 영구 강화해요`, true), 500);
}
// 세로 폰은 위에 정보 칸이 많아 주인공을 조금 아래에 둬요
const camCY = () => H > W * 1.2 ? H * .56 : H * .46;
function updateGoal(){
  const g = $('goal'); if(!g || !run || !map) return;
  const bf = isBossFloor(run.floor), deep = run.floor > TOTAL_FLOORS;
  let main, sub;
  if(bf && boss) main = `${boss.name} 물리치기`;
  else if(stairsSeen()){ const d = Math.abs(run.stairs[0] - run.x) + Math.abs(run.stairs[1] - run.y); main = d ? `파란 계단으로 · ${d}칸` : '계단 위예요 · 내려가기(Enter)'; }
  else main = '파란 계단 찾기';
  if(deep){ const k = DEEP_BOSS_EVERY - ((run.floor - TOTAL_FLOORS - 1) % DEEP_BOSS_EVERY) - 1; sub = bf ? '깊은 창고 · 창고 지기 층' : `깊은 창고 · 창고 지기까지 ${k}층`; }
  else { const k = FLOORS_PER - ((run.floor - 1) % FLOORS_PER) - 1; sub = `${areaIdx() + 1}/${AREAS.length} ${area().name} · ` + (bf ? '보스 층' : `보스까지 ${k}층`); }
  if(run.mod) sub = `${FLOOR_MODS[run.mod].ic} ${FLOOR_MODS[run.mod].name} · ` + sub;
  $('goalTxt').textContent = main; $('goalSub').textContent = sub;
  $('goalDots').innerHTML = deep ? '' : Array.from({length:FLOORS_PER}, (_, i) => { const f = areaIdx() * FLOORS_PER + i + 1; return `<i class="${f < run.floor ? 'ok' : f === run.floor ? 'now' : ''}${i === FLOORS_PER - 1 ? ' bs' : ''}"></i>`; }).join('');
  const c = tutCurrent(), co = $('coach');
  co.hidden = !c; document.body.classList.toggle('coaching', !!c);
  document.querySelector('.pad')?.classList.toggle('tut-glow', !!c && c.n === 1);
  if(c){ $('coachTxt').textContent = c.t; $('coachStep').textContent = c.n ? `따라 하기 ${c.n}/5` : '따라 하기'; }
}
$('coachSkip').onclick = () => { save.tutV = 1; tut.on = 0; persist(); updateGoal(); };
// 계단 쪽을 가리키는 화살표(화면 밖이면 가장자리에)
function drawStairGuide(ox, oy, t){
  if(!stairsSeen() || (isBossFloor(run.floor) && boss)) return;
  const [sx, sy] = run.stairs, cx = ox + (sx + .5) * TS, cy = oy + (sy + .5) * TS;
  const pulse = .5 + .5 * Math.sin(t * 4);
  ctx.strokeStyle = `rgba(0,122,255,${.35 + pulse * .4})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(cx, cy + TS * .1, TS * (.55 + pulse * .12), TS * (.36 + pulse * .08), 0, 0, TAU); ctx.stroke();
  const m = 46, inView = cx > m && cx < W - m && cy > 150 && cy < H - (save.set.pad ? 230 : 90);
  if(inView) return;
  const hx = W / 2, hy = camCY(), a = Math.atan2(cy - hy, cx - hx);
  const ex = clamp(hx + Math.cos(a) * W, m, W - m), ey = clamp(hy + Math.sin(a) * H, 160, H - (save.set.pad ? 240 : 100));
  ctx.save(); ctx.translate(ex, ey); ctx.rotate(a);
  ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.beginPath(); ctx.arc(0, 0, 19, 0, TAU); ctx.fill();
  ctx.fillStyle = '#007AFF'; ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-6, -8); ctx.lineTo(-2, 0); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function log(t){ const el = $('log'); const d = document.createElement('div'); d.textContent = t; el.prepend(d); while(el.children.length > 4) el.lastChild.remove(); setTimeout(() => d.remove(), 4000); }
let toastTimer = null;
function toast(msg, big){ const t = $('toast'); t.textContent = msg; t.classList.toggle('big', !!big); t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), big ? 2800 : 1800); }

/* ───────── 가방 ───────── */
let bagSel = -1;
function openBag(){ if(state !== 'play') return; state = 'bag'; bagSel = -1; renderBag(); showScreen('scrBag', true); }
function renderBag(){
  $('bagCount').textContent = run.bag.length + '/12';
  { const sb = setBrand(), wb = run.weapon.brand, ab = run.armor.brand, tag = b => b ? `<i class="brand" style="--bc:${BRANDS[b].col}">${BRANDS[b].name}</i>` : '';
    $('equip').innerHTML = `<div class="eq"><small>무기</small><b>${itemName({it:run.weapon})}</b>${tag(wb)} · 공격 ${atkOf(run.weapon)}</div><div class="eq"><small>옷</small><b>${itemName({it:run.armor})}</b>${tag(ab)} · 방어 ${defOf(run.armor)}</div><div class="eq"><small>부적</small><b>${run.charm ? CHARMS[run.charm].name : '없음'}</b>${run.charm ? ' · ' + CHARMS[run.charm].desc : ' · 2층부터 주울 수 있어요'}</div>`
      + (sb ? `<div class="setline on" style="--bc:${BRANDS[sb].col}">${BRANDS[sb].name} 한 벌 · ${BRANDS[sb].set}</div>` : (wb || ab) ? `<div class="setline">${BRANDS[wb || ab].name} 상표를 ${wb ? '옷' : '무기'}에도 맞추면: ${BRANDS[wb || ab].set}</div>` : `<div class="setline">무기와 옷의 상표를 맞추면 한 벌 효과가 켜져요</div>`); }
  const box = $('bag'); box.innerHTML = '';
  for(let i = 0; i < 12; i++){
    const it = run.bag[i]; const b = document.createElement('button');
    b.className = 'slotb' + (it ? '' : ' empty') + (i === bagSel ? ' sel' : '');
    if(it){
      b.innerHTML = '<canvas width="96" height="96"></canvas>' + ((it.k === 'weapon' && atkOf(it.it) > atkOf(run.weapon)) || (it.k === 'armor' && defOf(it.it) > defOf(run.armor)) ? '<span class="up">좋음</span>' : '');
      const c2 = b.querySelector('canvas'), keep = ctx; ctx = c2.getContext('2d'); drawItem(it, 48, 48, 96); ctx = keep;
      b.onclick = () => { bagSel = i; sfx('ui'); renderBag(); };
    }
    box.appendChild(b);
  }
  const d = $('itemDetail');
  const it = run.bag[bagSel];
  if(!it){ d.innerHTML = '<p>물건을 누르면 설명과 쓰기 단추가 나와요.</p>'; return; }
  let desc = '', act = '쓰기';
  if(it.k === 'weapon'){ desc = `공격 ${atkOf(it.it)} (지금 ${atkOf(run.weapon)})`; act = '들기'; }
  else if(it.k === 'armor'){ desc = `방어 ${defOf(it.it)} (지금 ${defOf(run.armor)})`; act = '입기'; }
  else if(it.k === 'charm'){ desc = CHARMS[it.it.charm].desc + (run.charm ? ` (지금: ${CHARMS[run.charm].name})` : ''); act = '차기'; }
  else desc = USABLES[it.k].desc;
  d.innerHTML = `<b>${itemName(it)}</b><p>${desc}</p><div class="menu-row"><button class="btn primary" id="useBtn">${act}</button><button class="btn ghost" id="dropBtn">버리기</button></div>`;
  $('useBtn').onclick = () => { const k = it.k; useItem(bagSel); if(['weapon', 'armor', 'charm'].includes(k)){ renderBag(); } else closeBag(); };
  $('dropBtn').onclick = () => { run.bag.splice(bagSel, 1); bagSel = -1; sfx('ui'); renderBag(); updateHud(); };
}
function closeBag(){ $('scrBag').classList.remove('on'); if(state === 'bag') state = 'play'; updateHud(); }
$('bagBtn').onclick = openBag; $('bagClose').onclick = closeBag;
$('quickBtn').onclick = quickHeal; $('stairBtn').onclick = descend;
$('skSpin').onclick = useSpin; $('skDash').onclick = armDash; $('skUlt').onclick = useUlt;

/* ───────── 입력 ───────── */
let holdT = null;
document.querySelectorAll('.pb').forEach(b => {
  const go = () => { const [dx, dy] = b.dataset.d.split(',').map(Number); playerAct(dx, dy); };
  b.addEventListener('pointerdown', e => { e.preventDefault(); audio(); go(); clearInterval(holdT); holdT = setInterval(go, 170); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => clearInterval(holdT)));
});
let sw = null;
cv.addEventListener('pointerdown', e => { if(state !== 'play') return; audio(); sw = {x:e.clientX, y:e.clientY, t:performance.now()}; });
cv.addEventListener('pointerup', e => {
  if(!sw || state !== 'play') return;
  const dx = e.clientX - sw.x, dy = e.clientY - sw.y, d = Math.hypot(dx, dy);
  if(d > 24){ if(Math.abs(dx) > Math.abs(dy)) playerAct(Math.sign(dx), 0); else playerAct(0, Math.sign(dy)); }
  else if(performance.now() - sw.t < 250){
    // 탭: 내 주변 칸을 누르면 그쪽으로
    const ox = W / 2 - (cam.x + .5) * TS, oy = camCY() - (cam.y + .5) * TS;
    const tx = Math.floor((e.clientX - ox) / TS), ty = Math.floor((e.clientY - oy) / TS);
    const ddx = tx - run.x, ddy = ty - run.y;
    if(Math.abs(ddx) + Math.abs(ddy) >= 1){ if(Math.abs(ddx) > Math.abs(ddy)) playerAct(Math.sign(ddx), 0); else playerAct(0, Math.sign(ddy)); }
  }
  sw = null;
});
addEventListener('keydown', e => {
  if(state === 'play'){
    const d = {ArrowUp:[0, -1], KeyW:[0, -1], ArrowDown:[0, 1], KeyS:[0, 1], ArrowLeft:[-1, 0], KeyA:[-1, 0], ArrowRight:[1, 0], KeyD:[1, 0], Space:[0, 0], Period:[0, 0]}[e.code];
    if(d){ e.preventDefault(); playerAct(d[0], d[1]); }
    if(e.code === 'KeyI' || e.code === 'KeyB') openBag();
    if(e.code === 'KeyH') quickHeal();
    if(e.code === 'KeyQ') useSpin();
    if(e.code === 'KeyF') armDash();
    if(e.code === 'KeyR') useUlt();
    if(e.code === 'Enter' || e.code === 'KeyE') descend();
    if(e.code === 'Escape' || e.code === 'KeyP') openMenu();
  } else if(state === 'bag' && (e.code === 'Escape' || e.code === 'KeyI' || e.code === 'KeyB')) closeBag();
  else if(state === 'level' && /^Digit[1-3]$/.test(e.code)){ const b = $('lvCards').children[+e.code.slice(5) - 1]; if(b) b.click(); }
  else if(state === 'menu2' && e.code === 'Escape') resume();
});

/* ───────── 화면 ───────── */
const SCREENS = ['scrTitle', 'scrStart', 'scrHub', 'scrBag', 'scrShop', 'scrMenu', 'scrLevel', 'scrEnd', 'scrRank', 'scrRecords', 'scrSettings'];
function showScreen(id, overlay){
  if(!overlay) SCREENS.forEach(s => $(s).classList.remove('on'));
  $(id).classList.add('on');
  ({scrTitle:renderTitle, scrStart:renderStart, scrHub:renderHub, scrRank:renderRank, scrRecords:renderRecords, scrSettings:renderSettings})[id]?.();
}
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { audio(); sfx('ui'); if(state !== 'play') state = 'menu'; showScreen(b.dataset.go); }));
function matsHTML(m){ return Object.keys(MATS).map(k => `<span class="mat"><i style="background:${MATS[k].c}"></i><b>${m[k] || 0}</b></span>`).join(''); }
function renderTitle(){
  $('matChip').innerHTML = matsHTML(save.mats);
  $('contBtn').hidden = !save.run;
  if(save.run) $('contBtn').textContent = `이어서 탐험하기 · ${save.run.floor}층`;
  $('newBtn').className = save.run ? 'btn ghost' : 'btn primary big';
}
$('contBtn').onclick = () => { audio(); run = {...save.run}; R = Math.random; buildFloorKeep(); startPlay(); };
function buildFloorKeep(){ const keep = {hp:run.hp}; buildFloor(); run.hp = keep.hp; updateHud(); }
$('newBtn').onclick = () => { audio(); sfx('ui'); if(save.cleared > 0) showScreen('scrStart'); else { newRun(0); startPlay(); } };
$('weeklyBtn').onclick = () => { audio(); sfx('ui'); newRun(0, true); startPlay(); toast('이번 주 탐험: 모두가 같은 지도예요', true); };
function renderStart(){
  const box = $('areaList'); box.innerHTML = '';
  AREAS.forEach((a, i) => {
    const ok = i <= save.cleared && i < AREAS.length, b = document.createElement('button');
    b.className = 'area' + (ok ? '' : ' locked');
    b.innerHTML = `<div class="sw" style="background:linear-gradient(135deg,${a.floor},${a.wall})"></div><div><b>${i + 1}. ${a.name}</b><span>${ok ? a.desc : '앞 구역 보스를 물리치면 열려요'}</span></div>${ok && i > 0 ? `<em>${i * FLOORS_PER + 1}층부터</em>` : ''}`;
    b.onclick = () => { if(!ok){ sfx('bump'); return; } sfx('ui'); newRun(i); startPlay(); };
    box.appendChild(b);
  });
}
function startPlay(){
  state = 'play'; SCREENS.forEach(s => $(s).classList.remove('on')); setHud(true); updateHud();
  if(save.set.music) Music.start();
  if(run.floor === 1 || (run.floor - 1) % FLOORS_PER === 0) showAreaCard();
  if(run.floor === 1 && !save.tutV && !run.weekly){ tut = {moves:0, kill:0, loot:0, spin:0, on:1}; }
  else if(run.floor % FLOORS_PER === 1 && run.floor <= TOTAL_FLOORS) setTimeout(() => toast(`${area().name}: 층마다 파란 계단을 찾아 내려가요. ${FLOORS_PER}층에 보스가 있어요`, true), 400);
  updateGoal();
}
function openMenu(){ if(state !== 'play') return; state = 'menu2'; if(window.PauseKit) $('menuGoals').innerHTML = PauseKit.goals(ACH, save.ach); $('menuInfo').textContent = `${run.floor}층 · 레벨 ${run.lv} · 처치 ${run.kills} · 점수 ${Math.max(0, runScore()).toLocaleString()}`; showScreen('scrMenu', true); }
function resume(){ $('scrMenu').classList.remove('on'); state = 'play'; }
$('menuBtn').onclick = openMenu; $('resumeBtn').onclick = resume;
$('saveQuitBtn').onclick = () => { persistRun(); save.run.hp = run.hp; persist(); state = 'menu'; setHud(false); showScreen('scrTitle'); };
let giveArm = 0;
$('giveUpBtn').onclick = () => { if(Date.now() - giveArm > 2500){ giveArm = Date.now(); $('giveUpBtn').textContent = '한 번 더 누르면 포기해요'; setTimeout(() => $('giveUpBtn').textContent = '탐험 포기하기', 2500); return; } $('scrMenu').classList.remove('on'); state = 'end'; finish('', true); };
$('againBtn').onclick = () => { if(lastRunCfg.weekly) newRun(0, true); else newRun(Math.min(lastRunCfg.startArea, save.cleared)); startPlay(); };
$('shopClose').onclick = () => { sfx('ui'); closeShop(); };
$('shopLeave').onclick = () => { sfx('ui'); closeShop(); };
$('toHubBtn').onclick = () => { state = 'menu'; showScreen('scrHub'); };
$('toTitleBtn').onclick = () => { state = 'menu'; showScreen('scrTitle'); };
function renderHub(){
  $('mats').innerHTML = Object.keys(MATS).map(k => `<div><i style="background:${MATS[k].c}"></i>${MATS[k].name} <b>${save.mats[k]}</b></div>`).join('');
  const box = $('hubList'); box.innerHTML = '';
  for(const h of HUB){
    const l = hubLv(h.id), maxed = l >= h.max, cost = h.cost(l), can = !maxed && Object.keys(cost).every(k => save.mats[k] >= cost[k]);
    const d = document.createElement('div'); d.className = 'shop';
    d.innerHTML = `<div class="tx"><b>${h.name}</b><span>${h.desc}</span><div class="pips">${Array.from({length:h.max}, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</div></div>
      <button class="buy" ${can ? '' : 'disabled'}>${maxed ? '최대' : Object.keys(cost).filter(k => cost[k]).map(k => `${MATS[k].name} ${cost[k]}`).join('<br>')}</button>`;
    d.querySelector('.buy').onclick = () => { if(!can) return; for(const k in cost) save.mats[k] -= cost[k]; save.hub[h.id] = l + 1; save.hubBuys = (save.hubBuys || 0) + 1; if(save.hubBuys >= 10) grant('hub10'); if(HUB.every(x => hubLv(x.id) >= x.max)) grant('hubmax'); persist(); sfx('level'); renderHub(); };
    box.appendChild(d);
  }
}
function renderRank(){
  if(!window.GameRank){ $('rankBoard').innerHTML = '<p class="desc">랭킹을 불러오지 못했어요.</p>'; return; }
  GameRank.renderBoard($('rankBoard'), {boards:[{id:'week:' + GameRank.weekKey(), label:'이번 주 탐험'}, {id:'best', label:'최고 점수'}, {id:'deep', label:'가장 깊이'}],
    fmt:r => { const d = r.detail || {}; return {score:r.score >= 1000 || d.f === undefined ? Number(r.score).toLocaleString() : d.f + '층', sub:[d.f && d.f + '층', d.lv && 'Lv ' + d.lv, d.k !== undefined && d.k + '마리'].filter(Boolean).join(' · ')}; }});
}
function renderRecords(){
  const s = save.stats;
  $('recStats').innerHTML = [[s.runs, '탐험'], [s.deepest + '층', '가장 깊이'], [s.kills.toLocaleString(), '물리친 적'], [s.bosses, '보스']].map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('');
  $('achCount').textContent = `${ACH.filter(a => save.ach[a.id]).length}/${ACH.length}`;
  const ck = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>', lk = '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10.5V8a4 4 0 018 0v2.5" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  $('achList').innerHTML = ACH.map(a => `<div class="ach${save.ach[a.id] ? ' done' : ''}"><div class="m">${save.ach[a.id] ? ck : lk}</div><div><b>${a.name}</b><span>${a.desc}</span></div></div>`).join('');
}
function renderSettings(){
  for(const [id, k] of [['setMusic', 'music'], ['setSfx', 'sfx'], ['setVib', 'vib'], ['setPad', 'pad']]){
    const el = $(id); el.checked = !!save.set[k];
    el.onchange = () => { save.set[k] = el.checked; persist(); applyAudio(); if(k === 'music' && el.checked) Music.start(); sfx('ui'); };
  }
}
let resetArm = 0;
$('resetBtn').onclick = () => { if(Date.now() - resetArm > 3000){ resetArm = Date.now(); $('resetBtn').textContent = '한 번 더 누르면 지워져요'; setTimeout(() => $('resetBtn').textContent = '기록 모두 지우기', 3000); return; } const set = save.set; save = DEF(); save.set = set; persist(); $('resetBtn').textContent = '지웠어요'; };

/* ───────── 루프 ───────── */
let last = performance.now();
function loop(now){
  document.documentElement.classList.toggle('nr-hide', ['play','bag','level'].includes(state));
  if(window.AutoQ) AutoQ.frame('workshop', now - last, resize);
  const dt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000;
  if(run && map && state !== 'menu') draw(dt, t); else drawDemo(dt, t);
  requestAnimationFrame(loop);
}
addEventListener('pointerdown', () => { audio(); if(actx && actx.state === 'suspended') actx.resume(); if(save.set.music) Music.start(); }, {once:true});
resize(); showScreen('scrTitle');
if(window.GameRank) GameRank.init('workshop').then(r => { if(!r) return; showScreen('scrRank'); if(r.error) toast(r.error); else toast(`랭킹에 올렸어요${r.rank ? ' · ' + r.rank + '위' : ''}`); });
requestAnimationFrame(loop);
window.__wq = {computeVis, foeHit, get vis(){ return vis; }, hurt, killFoe, attack, buildFloorKeep, spawnFoe, endTurn, get seen(){ return seen; }, openShop, buyOffer, get shopAt(){ return shopAt; }, get state(){ return state; }, get run(){ return run; }, get foes(){ return foes; }, get map(){ return map; }, get mw(){ return mw; }, bounty(){ return run.bounty; }, get items(){ return items; }, act:playerAct, descend, sfx, goo, Music, get save(){ return save; },
  tp:() => { if(run.stairs){ run.x = run.stairs[0]; run.y = run.stairs[1]; computeVis(); updateHud(); } }, god:() => { run.baseHp = 9999; run.hp = 9999; run.baseAtk = 999; }, newRun, startPlay, spawnFoe, walk};
})();
