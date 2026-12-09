// 모서리 전술기 데이터: 문장·영웅·기술·적·전장
// 수치 기준: 체력 30~55, 공격 7~13, 피해 = (위력 + 공격) × 배율 − 방어
export const CRESTS = {
  sun:  { name: '해', icon: '☀️', color: '#FF9F0A', two: '근접 피해 +15%', four: '근접 피해 +30%, 반격 피해 2배' },
  moon: { name: '달', icon: '🌙', color: '#8E7CFF', two: '내가 건 상태 1턴 더', four: '상태 1턴 더 + 상태 걸린 적에게 피해 +20%' },
  star: { name: '별', icon: '⭐', color: '#32ADE6', two: '전투 시작 턴 게이지 +25%', four: '시작 게이지 +25% + 아군 행동마다 다른 아군 게이지 +5%' },
};

export const STATUS = {
  wet:    { name: '젖음', icon: '💧', color: '#32ADE6', desc: '번개에 기절, 서리에 얼어붙어요. 불이 붙지 않아요.' },
  burn:   { name: '화상', icon: '🔥', color: '#FF6B3D', desc: '내 차례마다 4 피해.' },
  oiled:  { name: '기름', icon: '🛢️', color: '#8A6A3A', desc: '불이 닿으면 터져요(12 피해).' },
  stun:   { name: '기절', icon: '💫', color: '#FFCC00', desc: '다음 차례를 건너뛰어요.' },
  frozen: { name: '빙결', icon: '🧊', color: '#7FD3FF', desc: '차례를 건너뛰고, 다음에 받는 피해 +50%.' },
  mark:   { name: '표식', icon: '🎯', color: '#FF3B6B', desc: '받는 피해 +30%. 그림자 걸음의 목표.' },
  guard:  { name: '수호', icon: '🛡️', color: '#007AFF', desc: '받는 피해 −40%, 근접 공격에 반격.' },
  haste:  { name: '가속', icon: '⚡', color: '#34C759', desc: '속도 +30%.' },
  slow:   { name: '둔화', icon: '🐌', color: '#8E8E93', desc: '속도 −30%.' },
  rage:   { name: '분노', icon: '💢', color: '#E0352B', desc: '공격 +30%.' },
};

// 칸 위의 지형 효과
export const SURF = {
  oil:   { name: '기름 웅덩이', color: 0x3a2a14, desc: '불이 닿으면 폭발' },
  water: { name: '물웅덩이', color: 0x3aa8e0, desc: '들어서면 젖음, 번개가 번짐' },
  fire:  { name: '불길', color: 0xff6a1f, desc: '들어서면 화상' },
  ice:   { name: '얼음', color: 0xbfeaff, desc: '들어서면 미끄러져 멈춤' },
};

const S = (o) => o; // 기술 정의 표시용
export const SKILLS = {
  // 공용
  move:   S({ id: 'move', name: '이동', icon: '👣' }),
  wait:   S({ id: 'wait', name: '대기', icon: '⏳' }),
  // 기사 하린
  slash:  S({ id: 'slash', name: '베기', icon: '⚔️', range: [1, 1], target: 'enemy', pow: 2, anim: '1H_Melee_Attack_Slice_Diagonal', desc: '붙은 적 하나를 베요.' }),
  bash:   S({ id: 'bash', name: '방패 밀치기', icon: '🛡️', range: [1, 1], target: 'enemy', pow: 0, push: 2, cd: 2, anim: 'Block_Attack', desc: '2칸 밀쳐요. 부딪히면 둘 다 6 피해, 불·물·낭떠러지로 밀 수 있어요.' }),
  guardup:S({ id: 'guardup', name: '수호 태세', icon: '🏰', range: [0, 0], target: 'self', cd: 3, status: { guard: 2 }, taunt: 2, anim: 'Block', desc: '받는 피해 −40%, 근접 반격. 주변 2칸 적이 나를 노려요.' }),
  // 바바리안 도윤
  chop:   S({ id: 'chop', name: '내려찍기', icon: '🪓', range: [1, 1], target: 'enemy', pow: 4, anim: '2H_Melee_Attack_Chop', desc: '붙은 적 하나를 세게 찍어요.' }),
  whirl:  S({ id: 'whirl', name: '회오리', icon: '🌀', range: [0, 0], target: 'self', aoe: 'ring1', pow: 1, cd: 3, anim: '2H_Melee_Attack_Spin', desc: '둘레 6칸 모두 베고 1칸씩 밀어내요.', push: 1 }),
  leap:   S({ id: 'leap', name: '도약 강타', icon: '💥', range: [2, 3], target: 'hex', aoe: 1, pow: 3, cd: 3, anim: '1H_Melee_Attack_Jump_Chop', jump: true, desc: '빈 칸으로 뛰어들어 주변을 내려쳐요. 얼음을 깨요.', el: 'quake' }),
  // 마법사 이솔
  ember:  S({ id: 'ember', name: '불씨', icon: '🔥', range: [1, 4], target: 'enemy', pow: 1, el: 'fire', anim: 'Spellcast_Shoot', proj: 'fire', desc: '불을 붙여요. 기름 묻은 적은 터져요.' }),
  fireball:S({ id: 'fireball', name: '화염구', icon: '☄️', range: [2, 4], target: 'hex', aoe: 1, pow: 4, el: 'fire', cd: 3, anim: 'Spellcast_Long', proj: 'fireball', desc: '반경 1칸 폭발. 칸에 불이 남고 기름은 연쇄 폭발.' }),
  chain:  S({ id: 'chain', name: '연쇄 번개', icon: '⚡', range: [1, 4], target: 'enemy', pow: 3, el: 'bolt', cd: 2, anim: 'Spellcast_Raise', proj: 'bolt', desc: '젖은 적을 따라 튀어요. 젖은 적과 물웅덩이 위 적은 기절.' }),
  // 도적 서하
  stab:   S({ id: 'stab', name: '찌르기', icon: '🗡️', range: [1, 1], target: 'enemy', pow: 2, anim: 'Dualwield_Melee_Attack_Stab', desc: '등 뒤에서 찌르면 피해 +50%.' }),
  oiljar: S({ id: 'oiljar', name: '기름 단지', icon: '🛢️', range: [1, 3], target: 'hex', aoe: 1, pow: 0, el: 'oil', cd: 2, anim: 'Throw', proj: 'jar', desc: '반경 1칸에 기름. 불이 닿으면 폭발해요.' }),
  shadow: S({ id: 'shadow', name: '그림자 걸음', icon: '🌑', range: [1, 6], target: 'enemy', pow: 5, cd: 3, needMark: true, anim: 'Dualwield_Melee_Attack_Slice', blink: true, desc: '표식 걸린 적 등 뒤로 순간이동해 베요(등 뒤 보너스).' }),
  // 사냥꾼 가람
  shoot:  S({ id: 'shoot', name: '사격', icon: '🏹', range: [2, 5], target: 'enemy', pow: 1, anim: '1H_Ranged_Shoot', proj: 'arrow', desc: '언덕 위에서 사거리 +1, 피해 +20%.' }),
  markshot:S({ id: 'markshot', name: '표식 화살', icon: '🎯', range: [2, 5], target: 'enemy', pow: 0, status: { mark: 2 }, cd: 2, anim: '1H_Ranged_Shoot', proj: 'arrow', desc: '표식: 받는 피해 +30%. 다음 아군 공격이 연계로 이어져요.' }),
  signal: S({ id: 'signal', name: '가속 신호', icon: '📯', range: [1, 6], target: 'ally', cd: 3, gauge: 450, status: { haste: 2 }, anim: 'Cheer', desc: '아군 하나의 턴 게이지 +45%와 가속. 바로 다음 차례로 끌어와요.' }),
  // 물의 사제 누리
  splash: S({ id: 'splash', name: '물줄기', icon: '💧', range: [1, 4], target: 'any', pow: 0, el: 'water', anim: 'Spellcast_Shoot', proj: 'water', desc: '젖게 하고 불을 꺼요. 칸에 물웅덩이.', dmgEnemyOnly: true }),
  rain:   S({ id: 'rain', name: '치유의 비', icon: '🌧️', range: [0, 3], target: 'hex', aoe: 1, heal: 12, el: 'water', cd: 3, anim: 'Spellcast_Summon', desc: '반경 1칸 아군 12 회복, 화상 제거. 적도 젖어요.' }),
  frost:  S({ id: 'frost', name: '서리', icon: '❄️', range: [1, 4], target: 'enemy', pow: 2, el: 'frost', cd: 2, anim: 'Spellcast_Shoot', proj: 'frost', desc: '젖은 적은 얼어붙고(차례 건너뜀), 물웅덩이는 얼음이 돼요.' }),
  // 적
  e_hit:  S({ id: 'e_hit', name: '녹슨 칼', icon: '⚔️', range: [1, 1], target: 'enemy', pow: 1, anim: '1H_Melee_Attack_Chop' }),
  e_shield:S({ id: 'e_shield', name: '방패 찍기', icon: '🛡️', range: [1, 1], target: 'enemy', pow: 0, push: 1, anim: 'Block_Attack' }),
  e_bolt: S({ id: 'e_bolt', name: '뼈 화살', icon: '🏹', range: [2, 5], target: 'enemy', pow: 1, anim: '1H_Ranged_Shoot', proj: 'arrow' }),
  e_fire: S({ id: 'e_fire', name: '저주 불꽃', icon: '🔥', range: [1, 4], target: 'enemy', pow: 1, el: 'fire', anim: 'Spellcast_Shoot', proj: 'fire' }),
  e_raise:S({ id: 'e_raise', name: '되살리기', icon: '💀', range: [0, 0], target: 'self', cd: 4, raise: true, anim: 'Spellcast_Summon' }),
  e_cleave:S({ id: 'e_cleave', name: '대검 휩쓸기', icon: '🌀', range: [0, 0], target: 'self', aoe: 'ring1', pow: 3, cd: 2, push: 1, anim: '2H_Melee_Attack_Spin' }),
  e_slam: S({ id: 'e_slam', name: '땅 울리기', icon: '💥', range: [2, 4], target: 'hex', aoe: 1, pow: 4, cd: 3, anim: '1H_Melee_Attack_Jump_Chop', jump: true }),
};

// 영웅: model은 KayKit 캐릭터, hide는 숨길 부품, tint는 색 바꾸기
export const HEROES = [
  { id: 'harin', name: '하린', cls: '기사', crest: 'sun', role: '방패', model: 'Knight', hide: ['2H_Sword'], icon: '🛡️',
    hp: 48, atk: 9, def: 6, spd: 92, mov: 3, skills: ['slash', 'bash', 'guardup'],
    lead: { name: '흔들리지 않는 문', desc: '해 문장 아군 방어 +2', crest: 'sun', def: 2 },
    bio: '국경 성문의 마지막 문지기. 밀치기로 판을 짜요.' },
  { id: 'doyun', name: '도윤', cls: '바바리안', crest: 'sun', role: '돌격', model: 'Barbarian', hide: ['1H_Axe_Offhand', 'Barbarian_Round_Shield', '1H_Axe', 'Mug'], icon: '🪓',
    hp: 54, atk: 12, def: 3, spd: 88, mov: 3, skills: ['chop', 'whirl', 'leap'],
    lead: { name: '함성', desc: '아군 전원 공격 +1', all: true, atk: 1 },
    bio: '도끼 하나로 산을 넘어온 나무꾼. 둘러싸이면 더 강해요.' },
  { id: 'isol', name: '이솔', cls: '불의 마법사', crest: 'moon', role: '원소', model: 'Mage', hide: ['2H_Staff', 'Spellbook_open'], icon: '🔥',
    hp: 30, atk: 12, def: 2, spd: 104, mov: 2, skills: ['ember', 'fireball', 'chain'],
    lead: { name: '불씨 학파', desc: '달 문장 아군 원소 피해 +15%', crest: 'moon', elem: 0.15 },
    bio: '불과 번개를 다루는 견습 마법사. 기름과 물을 보면 눈이 빛나요.' },
  { id: 'seoha', name: '서하', cls: '도적', crest: 'moon', role: '암살', model: 'Rogue', hide: ['1H_Crossbow', '2H_Crossbow', 'Throwable'], icon: '🗡️',
    hp: 34, atk: 11, def: 2, spd: 122, mov: 4, skills: ['stab', 'oiljar', 'shadow'],
    lead: { name: '밤의 발걸음', desc: '아군 전원 이동 +1', all: true, mov: 1 },
    bio: '등 뒤를 노리는 그림자. 기름 단지로 판을 깔아요.' },
  { id: 'garam', name: '가람', cls: '사냥꾼', crest: 'star', role: '지원 사격', model: 'Rogue', hide: ['Knife', 'Knife_Offhand', '2H_Crossbow', 'Throwable'], icon: '🏹', tint: 0xa8d69a,
    hp: 32, atk: 10, def: 2, spd: 110, mov: 3, skills: ['shoot', 'markshot', 'signal'],
    lead: { name: '사냥의 신호', desc: '별 문장 아군 속도 +10', crest: 'star', spd: 10 },
    bio: '표식과 신호로 팀의 차례를 당겨요.' },
  { id: 'nuri', name: '누리', cls: '물의 사제', crest: 'star', role: '회복', model: 'Mage', hide: ['1H_Wand', 'Spellbook_open'], icon: '💧', tint: 0xbfe2ff,
    hp: 36, atk: 8, def: 3, spd: 98, mov: 3, skills: ['splash', 'rain', 'frost'],
    lead: { name: '맑은 샘', desc: '아군 전원 차례마다 체력 2 회복', all: true, regen: 2 },
    bio: '물로 치유하고, 젖은 적을 얼려 멈춰요.' },
];

export const ENEMIES = {
  minion:  { name: '해골 졸개', model: 'Skeleton_Minion', hp: 26, atk: 10, def: 1, spd: 92, mov: 3, skills: ['e_hit'], icon: '💀', weapon: 'Skeleton_Blade' },
  shield:  { name: '해골 방패병', model: 'Skeleton_Warrior', hp: 38, atk: 9, def: 4, spd: 80, mov: 2, skills: ['e_shield', 'e_hit'], icon: '🛡️', front: 0.5, weapon: 'Skeleton_Axe', shieldItem: 'Skeleton_Shield_Large_A' },
  archer:  { name: '해골 석궁수', model: 'Skeleton_Rogue', hp: 22, atk: 10, def: 1, spd: 102, mov: 3, skills: ['e_bolt'], icon: '🏹', ranged: true, weapon: 'Skeleton_Crossbow' },
  caster:  { name: '해골 술사', model: 'Skeleton_Mage', hp: 26, atk: 10, def: 1, spd: 98, mov: 2, skills: ['e_fire', 'e_raise'], icon: '🧙', ranged: true, weapon: 'Skeleton_Staff' },
  warden:  { name: '잿빛 수문장', model: 'Skeleton_Warrior', hp: 150, atk: 13, def: 4, spd: 90, mov: 3, skills: ['e_cleave', 'e_slam', 'e_hit'], icon: '👑', boss: true, scale: 1.6, front: 0.3, weapon: 'Skeleton_Axe', shieldItem: 'Skeleton_Shield_Small_A' },
};

// 전장 지도: 홀수 줄이 반 칸 밀린 육각 격자
// . 풀밭  h 언덕  w 얕은 물  W 깊은 물(못 감)  f 숲(원거리 피해 −25%)  r 바위(못 감)  o 기름  b 기름통(터짐)  = 길
// A 아군 자리  m 졸개  s 방패병  x 석궁수  c 술사  B 보스
export const MAPS = [
  { id: 'a1-1', act: 1, name: '잿빛 국경 · 첫 순찰', goal: '해골 순찰대를 모두 쓰러뜨리기',
    stars: ['승리', '아군 전원 생존', '8라운드 안에'], roundLimit: 8,
    tip: '언덕은 사거리 +1. 물웅덩이 위 적에게 번개를 쏘면 기절해요.',
    rows: [
      'WWw....fff..',
      'Ww..A...f...',
      'w..A..h..m..',
      '...A.hh.....',
      '..A..h..b.x.',
      'w.....oo..m.',
      'ww..r.oo....',
      'Www....s..c.',
      'WWww..f.....',
    ] },
  { id: 'a1-2', act: 1, name: '잿빛 국경 · 기름 창고', goal: '창고를 지키는 해골을 쓰러뜨리기',
    stars: ['승리', '기름 폭발로 3마리 이상', '7라운드 안에'], roundLimit: 7,
    tip: '기름통과 기름 웅덩이에 불을 붙이면 연쇄 폭발해요.',
    rows: [
      '..ff....hh..',
      '.A....b..x..',
      'A..oob...m..',
      '.A.ooo.r....',
      'A...o..s.m..',
      '..w...b..x..',
      '.www....c...',
      '..w..ff.....',
    ] },
  { id: 'a1-3', act: 1, name: '잿빛 국경 · 수문장', goal: '잿빛 수문장 쓰러뜨리기',
    stars: ['승리', '아군 전원 생존', '연계 4단 이상'], roundLimit: 10,
    tip: '수문장은 정면 피해 −70%. 밀치기와 그림자 걸음으로 등을 노려요.',
    rows: [
      'rr..h...h..rr',
      'r..A.......mr',
      '..A..ww..o...',
      '...A.wwW.oB..',
      '..A..ww..o...',
      'r.........mr',
      'rr..h..c..h.rr',
    ] },
];
