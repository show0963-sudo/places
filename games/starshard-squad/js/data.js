// 별조각 원정대 데이터: 영웅, 적, 섬, 축복, 대장간, 업적
export const HEROES = {
  knight: {
    id: 'knight', name: '기사', model: 'Knight', color: '#4C8DFF', price: 0,
    desc: '튼튼한 방패와 한손검. 처음 하는 분께 좋아요.',
    passive: '받는 피해 15% 줄어요',
    ult: { name: '별빛 보루', desc: '둘레의 적을 크게 밀쳐 기절시키고, 5초 동안 받는 피해가 60% 줄어요.' },
    skill: { name: '방패 돌진', cd: 6, desc: '앞으로 돌진해 부딪힌 적을 기절시켜요. 돌진하는 동안 다치지 않아요.' },
    hp: 120, atk: 11, spd: 6.2, range: 2.7, arc: 125, rate: 1.0, armor: 0.15,
    hide: ['2H_Sword'],
    combo: [
      { anim: '1H_Melee_Attack_Slice_Diagonal', t: 0.42, hit: 0.17, mult: 1.0 },
      { anim: '1H_Melee_Attack_Slice_Horizontal', t: 0.42, hit: 0.17, mult: 1.0 },
      { anim: '1H_Melee_Attack_Chop', t: 0.55, hit: 0.25, mult: 1.7, push: 1.6 },
    ],
  },
  barbarian: {
    id: 'barbarian', name: '바바리안', model: 'Barbarian', color: '#FF7A45', price: 150,
    desc: '커다란 도끼로 넓게 휘둘러요. 느리지만 한 방이 커요.',
    passive: '체력이 적을수록 공격력이 최대 40% 올라요',
    ult: { name: '대지 가르기', desc: '앞으로 다섯 번 땅을 내리찍어 길게 갈라요.' },
    skill: { name: '회오리 도끼', cd: 8, desc: '2.6초 동안 빙글빙글 돌며 주변을 계속 베어요.' },
    hp: 145, atk: 19, spd: 5.9, range: 3.1, arc: 170, rate: 0.85, armor: 0,
    hide: ['1H_Axe_Offhand', 'Barbarian_Round_Shield', '1H_Axe', 'Mug'],
    combo: [
      { anim: '2H_Melee_Attack_Slice', t: 0.62, hit: 0.28, mult: 1.0 },
      { anim: '2H_Melee_Attack_Chop', t: 0.7, hit: 0.34, mult: 1.45, push: 2.2 },
    ],
  },
  mage: {
    id: 'mage', name: '마법사', model: 'Mage', color: '#A06BFF', price: 250,
    desc: '멀리서 별빛 탄을 쏴요. 체력은 낮지만 안전하게 싸워요.',
    passive: '기술 재사용 시간이 20% 짧아요',
    ult: { name: '별비', desc: '적들 위로 별똥별 일곱 개를 쏟아부어요.' },
    skill: { name: '별똥별', cd: 7, desc: '적이 많은 곳에 커다란 별똥별을 떨어뜨려요.' },
    hp: 92, atk: 12, spd: 6.0, range: 14, arc: 0, rate: 1.0, armor: 0, ranged: true,
    hide: ['1H_Wand', 'Spellbook_open'],
    combo: [
      { anim: 'Spellcast_Shoot', t: 0.4, hit: 0.16, mult: 1.0 },
    ],
  },
  rogue: {
    id: 'rogue', name: '도적', model: 'Rogue', color: '#2FBF71', price: 350,
    desc: '단검 두 자루로 빠르게 베고, 세 번째마다 단검을 던져요.',
    passive: '치명타 확률 15%가 더해져요. 구르기가 빨라요',
    ult: { name: '그림자 난무', desc: '가까운 적 여섯을 순간이동하며 반드시 치명타로 베어요.' },
    skill: { name: '연막 질주', cd: 5, desc: '연막을 터뜨리고 질주해요. 잠깐 보이지 않고, 다음 공격은 반드시 치명타예요.' },
    hp: 100, atk: 8, spd: 6.8, range: 2.4, arc: 140, rate: 1.25, armor: 0, crit: 0.15, dodgeCd: 0.55,
    hide: ['1H_Crossbow', '2H_Crossbow', 'Throwable'],
    combo: [
      { anim: 'Dualwield_Melee_Attack_Slice', t: 0.32, hit: 0.13, mult: 1.0 },
      { anim: 'Dualwield_Melee_Attack_Stab', t: 0.32, hit: 0.13, mult: 1.0 },
      { anim: 'Throw', t: 0.42, hit: 0.18, mult: 1.0, throw: 3 },
    ],
  },
  hunter: {
    id: 'hunter', name: '사냥꾼', model: 'Rogue', color: '#E0A33A', price: 450, tint: 0xFFB45C,
    desc: '쇠뇌로 멀리서 화살을 쏴요. 세 번째 화살은 세 갈래로 퍼지고, 덫으로 적을 묶어요.',
    passive: '화살이 적을 한 번 꿰뚫어요',
    ult: { name: '화살비', desc: '적들 위로 화살 소나기를 여덟 번 쏟아부어요.' },
    skill: { name: '올가미 덫', cd: 7, desc: '덫을 던져 터지면 둘레 적을 1.6초 묶고 피해를 줘요.' },
    hp: 98, atk: 10, spd: 6.4, range: 15, arc: 0, rate: 1.15, armor: 0, ranged: true,
    hide: ['Knife_Offhand', 'Knife', '2H_Crossbow', 'Throwable'],
    combo: [
      { anim: '1H_Ranged_Shoot', t: 0.36, hit: 0.14, mult: 1.0 },
      { anim: '1H_Ranged_Shoot', t: 0.36, hit: 0.14, mult: 1.0 },
      { anim: '1H_Ranged_Shoot', t: 0.42, hit: 0.16, mult: 0.9, spread: 3 },
    ],
  },
};
export const HERO_ORDER = ['knight', 'barbarian', 'mage', 'rogue', 'hunter'];

// 적: hp, 피해, 속도, 반지름, 공격 사거리, 보상
export const ENEMIES = {
  minion: { model: 'Skeleton_Minion', name: '꼬마 해골', hp: 30, dmg: 9, spd: 3.6, r: 0.7, reach: 1.7, cd: 1.3, wind: 0.45, coin: 2, score: 10, weapon: 'Skeleton_Blade', eye: 0x7FD4FF },
  warrior: { model: 'Skeleton_Warrior', name: '방패 해골', hp: 70, dmg: 15, spd: 2.7, r: 0.85, reach: 2.2, cd: 1.9, wind: 0.75, coin: 4, score: 25, weapon: 'Skeleton_Axe', shield: 'Skeleton_Shield_Large_A', eye: 0xFFB13B, guard: true },
  rogue: { model: 'Skeleton_Rogue', name: '쇠뇌 해골', hp: 34, dmg: 10, spd: 4.0, r: 0.7, reach: 10, cd: 2.3, wind: 0.7, coin: 3, score: 20, weapon: 'Skeleton_Crossbow', eye: 0x7CFF9B, ranged: 'bolt' },
  mage: { model: 'Skeleton_Mage', name: '주문 해골', hp: 40, dmg: 11, spd: 3.0, r: 0.7, reach: 11, cd: 2.8, wind: 0.8, coin: 4, score: 25, weapon: 'Skeleton_Staff', eye: 0xE07CFF, ranged: 'orb' },
  bomber: { model: 'Skeleton_Minion', name: '폭탄 해골', hp: 26, dmg: 22, spd: 4.7, r: 0.7, reach: 2.3, cd: 1, wind: 1.05, coin: 3, score: 20, weapon: null, eye: 0xFF5A3D, tint: 0xFFD2B0, bomb: true },
  priest: { model: 'Skeleton_Mage', name: '등불 사제 해골', hp: 46, dmg: 6, spd: 2.6, r: 0.7, reach: 9, cd: 4.2, wind: 1.1, coin: 5, score: 35, weapon: 'Skeleton_Staff', eye: 0x8CFF6A, tint: 0xE4FFD8, priest: true },
};

// 섬 5곳. 방 구성: battle, battle, fork, elite, boss
export const ISLANDS = [
  { id: 'meadow', name: '햇살 들판', sub: '바람개비가 도는 첫 번째 섬', sky: [0xBFE6FF, 0xF4FBFF], fog: 0xDFF1FF, ground: 'hex_grass', tint: 0x8FD46A, outer: 0x7CC45C, pack: 'hex',
    mix: { minion: 6, warrior: 1, rogue: 1 }, boss: 'bonecaptain', music: 0 },
  { id: 'river', name: '물빛 강가', sub: '물레방아와 연꽃이 있는 섬', sky: [0xA8E4F0, 0xF1FFFC], fog: 0xD5F3F3, ground: 'hex_grass', tint: 0x86D69A, outer: 0x74C88C, pack: 'hex', water: true,
    mix: { minion: 4, warrior: 2, rogue: 3, bomber: 2 }, boss: 'archer', music: 1 },
  { id: 'pumpkin', name: '호박 언덕', sub: '노란 단풍과 오래된 비석의 섬', sky: [0xFFD9A8, 0xFFF6E8], fog: 0xFFE9CC, ground: 'hex_grass', tint: 0xEDBB72, outer: 0xD99A55, pack: 'hal',
    mix: { minion: 4, warrior: 2, rogue: 1, mage: 3, bomber: 2, priest: 1 }, boss: 'witch', music: 2 },
  { id: 'peak', name: '구름 산길', sub: '바위와 구름 사이 높은 섬', sky: [0xC9D6FF, 0xF7F8FF], fog: 0xE4E9FF, ground: 'hex_road_A', tint: 0xC9CAD8, outer: 0x9CCB80, pack: 'hex', rocky: true,
    mix: { minion: 3, warrior: 3, rogue: 2, mage: 2, bomber: 2, priest: 1 }, boss: 'giant', music: 3 },
  { id: 'castle', name: '별빛 성', sub: '별조각을 훔친 해골왕의 성', sky: [0xC7B8FF, 0xFFF0FA], fog: 0xEADFFF, ground: 'floor', tint: 0xFFFFFF, pack: 'dun',
    mix: { minion: 3, warrior: 3, rogue: 2, mage: 3, bomber: 2, priest: 2 }, boss: 'king', music: 4 },
];
export const ROOM_PLAN = ['battle', 'battle', 'fork', 'elite', 'boss'];

// 보스: 기본 모델, 크기, 체력, 기술 목록
export const BOSSES = {
  bonecaptain: { name: '뼈다귀 대장', model: 'Skeleton_Warrior', weapon: 'Skeleton_Axe', shield: 'Skeleton_Shield_Small_A', scale: 2.2, hp: 900, dmg: 18, spd: 3.2, color: 0xFFB13B,
    moves: ['slam', 'spin', 'charge', 'summon'], p2: ['slam', 'bonecross', 'spin', 'charge', 'summon', 'quake', 'bonecross'], sig: { bonecross: '뼈 십자 베기' } },
  archer: { name: '물안개 쇠뇌수', model: 'Skeleton_Rogue', weapon: 'Skeleton_Crossbow', scale: 2.1, hp: 1100, dmg: 15, spd: 4.2, color: 0x5FE0C8,
    moves: ['fan', 'dash', 'volley', 'fan'], p2: ['fan', 'snipe', 'dash', 'volley', 'ring', 'summon', 'snipe'], sig: { snipe: '안개 저격' } },
  witch: { name: '호박 등불 마녀', model: 'Skeleton_Mage', weapon: 'Skeleton_Staff', scale: 2.2, hp: 1300, dmg: 16, spd: 3.0, color: 0xFF8A2B,
    moves: ['ring', 'rain', 'blink', 'summon'], p2: ['ring', 'pumpkins', 'rain', 'blink', 'spiral', 'summon', 'pumpkins'], sig: { pumpkins: '호박등 폭죽' } },
  giant: { name: '바위 거인 해골', model: 'Skeleton_Minion', weapon: 'Skeleton_Blade', scale: 2.8, hp: 1700, dmg: 22, spd: 2.8, color: 0x9AA7C7,
    moves: ['slam', 'rain', 'quake', 'charge'], p2: ['slam', 'rockfall', 'rain', 'quake', 'charge', 'spin', 'rockfall'], sig: { rockfall: '산사태' } },
  king: { name: '별 도둑 해골왕', model: 'Skeleton_Mage', weapon: 'Skeleton_Staff', shield: 'Skeleton_Shield_Large_A', scale: 2.5, hp: 2400, dmg: 20, spd: 3.4, color: 0xB48CFF, crown: true,
    moves: ['ring', 'slam', 'fan', 'rain', 'summon'], p2: ['spiral', 'starjudge', 'quake', 'blink', 'volley', 'rain', 'starjudge', 'summon', 'charge'], sig: { starjudge: '별조각 심판' } },
};

// 축복 (r: 0 일반, 1 희귀, 2 전설). max: 최대 겹치기
export const BLESSINGS = [
  { id: 'atk', fam: 'blade', name: '날카로운 칼날', r: 0, max: 5, icon: '⚔️', desc: '공격력 +15%' },
  { id: 'rate', fam: 'blade', name: '빠른 손', r: 0, max: 5, icon: '🖐️', desc: '공격 속도 +12%' },
  { id: 'hp', fam: 'guard', name: '튼튼한 몸', r: 0, max: 5, icon: '❤️', desc: '최대 체력 +20, 체력 20 회복' },
  { id: 'spd', fam: 'wind', name: '바람 신발', r: 0, max: 3, icon: '👟', desc: '이동 속도 +10%' },
  { id: 'crit', fam: 'blade', name: '행운의 별', r: 0, max: 5, icon: '⭐', desc: '치명타 확률 +8%' },
  { id: 'critd', fam: 'blade', name: '깊은 상처', r: 1, max: 3, icon: '💥', desc: '치명타 피해 +35%' },
  { id: 'leech', fam: 'guard', name: '흡혈 이빨', r: 1, max: 3, icon: '🦷', desc: '적을 쓰러뜨리면 체력 1 회복 (겹칠 때마다 +1)' },
  { id: 'thorns', fam: 'guard', name: '가시 갑옷', r: 0, max: 3, icon: '🌵', desc: '맞으면 주변 적에게 15 피해 (겹칠 때마다 +15)' },
  { id: 'chain', fam: 'elem', name: '번개 고리', r: 1, max: 3, icon: '⚡', desc: '세 번째 공격마다 번개가 적 3명에게 튀어요 (피해 18)' },
  { id: 'fireroll', fam: 'elem', name: '불꽃 발자국', r: 1, max: 2, icon: '🔥', desc: '구르면 지나간 자리에 불길이 남아요' },
  { id: 'frost', fam: 'elem', name: '얼음 결정', r: 1, max: 3, icon: '❄️', desc: '공격이 12% 확률로 적을 1초 얼려요' },
  { id: 'poison', fam: 'elem', name: '독 바른 날', r: 0, max: 3, icon: '🧪', desc: '공격한 적이 3초 동안 독 피해를 입어요' },
  { id: 'orbit', fam: 'star', name: '도는 별', r: 1, max: 4, icon: '🌟', desc: '별 2개가 주위를 돌며 적을 때려요 (겹칠 때마다 +1개)' },
  { id: 'spark', fam: 'elem', name: '별 부스러기', r: 0, max: 3, icon: '✨', desc: '공격할 때 20% 확률로 작은 별탄이 나가요' },
  { id: 'magnet', fam: 'wind', name: '자석 주머니', r: 0, max: 2, icon: '🧲', desc: '줍는 거리 +60%' },
  { id: 'greed', fam: 'wind', name: '동전 행운', r: 0, max: 3, icon: '🪙', desc: '동전 +30%' },
  { id: 'cdr', fam: 'star', name: '재빠른 기술', r: 1, max: 3, icon: '⏱️', desc: '기술 재사용 시간 -15%' },
  { id: 'shield', fam: 'guard', name: '아침 보호막', r: 1, max: 1, icon: '🛡️', desc: '방마다 처음 한 번 피해를 막아요' },
  { id: 'revive', fam: 'guard', name: '두 번째 기회', r: 2, max: 1, icon: '🕊️', desc: '쓰러지면 한 번 체력 50%로 일어나요' },
  { id: 'reach', fam: 'blade', name: '거인의 팔', r: 0, max: 3, icon: '💪', desc: '공격 범위 +18%' },
  { id: 'boom', fam: 'elem', name: '터지는 해골', r: 1, max: 2, icon: '💣', desc: '적이 쓰러질 때 25% 확률로 터져 주변에 피해' },
  { id: 'rollhit', fam: 'wind', name: '구르기 충격파', r: 1, max: 2, icon: '🌀', desc: '구르기가 끝날 때 주변을 밀쳐 내요 (피해 20)' },
  { id: 'rage', fam: 'blade', name: '끓는 분노', r: 1, max: 2, icon: '😤', desc: '체력 50% 이하일 때 공격력 +30%' },
  { id: 'heal', fam: 'guard', name: '별빛 휴식', r: 0, max: 3, icon: '🌙', desc: '방을 깰 때마다 체력 12% 회복' },
  { id: 'dust', fam: 'wind', name: '별가루 수집가', r: 0, max: 3, icon: '💎', desc: '얻는 별가루 +20%' },
  { id: 'exec', fam: 'blade', name: '마무리 일격', r: 1, max: 2, icon: '🗡️', desc: '체력 30% 이하인 적에게 피해 +45%' },
  { id: 'flow', fam: 'blade', name: '연속 베기', r: 1, max: 2, icon: '🎵', desc: '연속으로 맞힐수록 피해가 올라요 (최대 +35%)' },
  { id: 'spirit', fam: 'star', name: '수호 정령', r: 2, max: 2, icon: '👻', desc: '3초마다 정령이 가까운 적에게 탄을 쏴요' },
  { id: 'heroup', fam: 'star', name: '영웅의 비기', r: 2, max: 2, icon: '👑', desc: '기술이 강해져요 (영웅마다 달라요)' },
  { id: 'giantkill', fam: 'star', name: '거인 사냥꾼', r: 2, max: 1, icon: '🏹', desc: '보스·정예에게 주는 피해 +35%' },
  { id: 'dodgecd', fam: 'wind', name: '날쌘 몸놀림', r: 0, max: 3, icon: '🐇', desc: '구르기 재사용 -20%' },
  { id: 'armor', fam: 'guard', name: '두꺼운 망토', r: 0, max: 3, icon: '🧥', desc: '받는 피해 -8%' },
  { id: 'meteor', fam: 'star', name: '유성 부름', r: 2, max: 1, icon: '☄️', desc: '적을 15명 쓰러뜨릴 때마다 유성이 떨어져요' },
  { id: 'echo', fam: 'blade', name: '메아리 베기', r: 1, max: 2, icon: '🔁', desc: '근접 공격이 20% 확률로 한 번 더 울려요 (피해 60%, 겹칠 때마다 +20%)' },
  { id: 'nova', fam: 'elem', name: '서리 폭발', r: 1, max: 2, icon: '🧊', desc: '얼어 있던 적이 쓰러지면 주변 적을 얼려요' },
  { id: 'tail', fam: 'wind', name: '순풍', r: 0, max: 2, icon: '🍃', desc: '방에 들어서면 6초 동안 이동 +25% (겹칠 때마다 +2초)' },
  { id: 'brace', fam: 'guard', name: '버팀목', r: 1, max: 1, icon: '🪵', desc: '방마다 한 번, 체력이 30% 아래로 떨어지면 30% 회복' },
];
// 축복 갈래: 서로 다른 축복을 3개·5개 모으면 세트 효과가 켜져요
export const FAMILIES = {
  blade: { name: '칼날', icon: '⚔️', col: '#FF5A5F', t3: '공격력 +10%', t5: '치명타 피해 +50%' },
  elem:  { name: '원소', icon: '🔮', col: '#AF52DE', t3: '독 피해 ×1.6, 얼음 확률 +8%', t5: '쓰러진 적의 독이 주변 적에게 옮아요' },
  guard: { name: '수호', icon: '🛡️', col: '#34C759', t3: '받는 피해 -10%', t5: '방마다 보호막 1번 + 최대 체력 +30' },
  wind:  { name: '바람', icon: '🌪️', col: '#2F9BFF', t3: '이동 +8%, 구르기 재사용 -15%', t5: '구르기 뒤 1.5초 공격 속도 +40%' },
  star:  { name: '별빛', icon: '✨', col: '#FFB800', t3: '기술 재사용 -10%', t5: '도는 별 +2개' },
};
export const HEROUP_DESC = {
  knight: '돌진 거리 +40%, 끝에서 충격파',
  barbarian: '회오리 시간 +1.2초, 적을 끌어당겨요',
  mage: '별똥별이 3개 떨어져요',
  rogue: '연막 자리에 독 구름이 남아요',
};

// 대장간 (영구 강화). cost: 레벨마다 비용
export const FORGE = [
  { id: 'hp', name: '체력 단련', icon: '❤️', desc: '최대 체력 +8', max: 5, cost: [40, 70, 110, 160, 220] },
  { id: 'atk', name: '날 갈기', icon: '⚔️', desc: '공격력 +6%', max: 5, cost: [50, 90, 140, 200, 280] },
  { id: 'spd', name: '가벼운 발', icon: '👟', desc: '이동 속도 +4%', max: 3, cost: [60, 120, 200] },
  { id: 'crit', name: '행운 부적', icon: '⭐', desc: '치명타 확률 +3%', max: 3, cost: [60, 120, 200] },
  { id: 'coin', name: '여행 지갑', icon: '🪙', desc: '시작 동전 +30', max: 3, cost: [40, 80, 130] },
  { id: 'reroll', name: '다시 뽑기 주사위', icon: '🎲', desc: '판마다 축복 다시 뽑기 +1', max: 3, cost: [80, 150, 240] },
  { id: 'revive', name: '두 번째 심장', icon: '🕊️', desc: '판마다 한 번 부활', max: 1, cost: [400] },
  { id: 'dust', name: '별가루 주머니', icon: '💎', desc: '별가루 +10%', max: 3, cost: [100, 180, 280] },
  { id: 'choice', name: '넓은 시야', icon: '🔭', desc: '축복 고를 때 카드 1장 더', max: 1, cost: [500] },
];

// 업적 32개
export const ACH = [
  { id: 'first', name: '첫 발걸음', desc: '해골을 처음 쓰러뜨려요' },
  { id: 'k100', name: '뼈 줍는 사람', desc: '해골 누적 100마리' },
  { id: 'k1000', name: '뼈 산', desc: '해골 누적 1,000마리' },
  { id: 'k5000', name: '해골의 악몽', desc: '해골 누적 5,000마리' },
  { id: 'i1', name: '들판의 바람', desc: '햇살 들판 보스를 물리쳐요' },
  { id: 'i2', name: '강을 건너', desc: '물빛 강가 보스를 물리쳐요' },
  { id: 'i3', name: '호박 등불 끄기', desc: '호박 언덕 보스를 물리쳐요' },
  { id: 'i4', name: '구름 위로', desc: '구름 산길 보스를 물리쳐요' },
  { id: 'clear', name: '별조각 되찾기', desc: '별빛 성의 해골왕을 물리쳐요' },
  { id: 'hard', name: '진짜 원정대', desc: '어려움으로 원정을 끝내요' },
  { id: 'h_knight', name: '기사의 맹세', desc: '기사로 원정을 끝내요' },
  { id: 'h_barbarian', name: '도끼의 노래', desc: '바바리안으로 원정을 끝내요' },
  { id: 'h_mage', name: '별을 부르는 자', desc: '마법사로 원정을 끝내요' },
  { id: 'h_rogue', name: '그림자 발걸음', desc: '도적으로 원정을 끝내요' },
  { id: 'nohit', name: '털끝 하나', desc: '한 번도 맞지 않고 전투 방을 깨요' },
  { id: 'nohitboss', name: '완벽한 춤', desc: '한 번도 맞지 않고 보스를 물리쳐요' },
  { id: 'sigdodge', name: '필살기 읽기', desc: '보스 필살기를 맞지 않고 5번 넘겨요' },
  { id: 'combo30', name: '멈추지 않는 칼', desc: '연속 30번 맞혀요' },
  { id: 'crit500', name: '급소 전문가', desc: '치명타 누적 500번' },
  { id: 'rich', name: '두둑한 주머니', desc: '한 판에 동전 600개를 모아요' },
  { id: 'bless15', name: '축복 가득', desc: '한 판에 축복 15개를 받아요' },
  { id: 'legend', name: '전설과 만남', desc: '전설 축복을 받아요' },
  { id: 'revived', name: '다시 일어나', desc: '부활해서 계속 싸워요' },
  { id: 'elite50', name: '정예 사냥꾼', desc: '정예 해골 누적 50마리' },
  { id: 'barrel', name: '통 부수기 장인', desc: '나무통·상자 누적 60개' },
  { id: 'dodge', name: '아슬아슬', desc: '탄을 구르기로 누적 100번 피해요' },
  { id: 'skill', name: '기술 연마', desc: '기술 누적 300번' },
  { id: 'forge', name: '대장간 단골', desc: '대장간 강화 10번' },
  { id: 'allhero', name: '원정대 완성', desc: '영웅을 모두 모아요' },
  { id: 'snare4', name: '한 그물 가득', desc: '사냥꾼의 덫 하나로 적 넷을 묶어요' },
  { id: 'cursed', name: '저주를 이겨 낸 자', desc: '운명의 제단 저주를 짊어진 채 보스를 쓰러뜨려요' },
  { id: 'affix4', name: '정예 사냥 도감', desc: '질주·가시·분열·분노 정예를 모두 쓰러뜨려요' },
  { id: 'tower10', name: '탑 10층', desc: '끝없는 탑 10층에 올라요' },
  { id: 'tower25', name: '탑 25층', desc: '끝없는 탑 25층에 올라요' },
  { id: 'fast', name: '번개 원정', desc: '35분 안에 원정을 끝내요' },
  { id: 'dust2000', name: '별가루 부자', desc: '별가루 누적 2,000' },
  { id: 'chainboom', name: '펑 연쇄', desc: '폭탄 해골 한 번의 폭발로 해골 3마리를 쓰러뜨려요' },
  { id: 'priest20', name: '등불 끄기', desc: '등불 사제 해골 누적 20마리' },
  { id: 'set3', name: '첫 조합', desc: '한 갈래 축복 3개를 모아 세트 효과를 켜요' },
  { id: 'set5', name: '완성된 조합', desc: '한 갈래 축복 5개를 모아 최고 세트 효과를 켜요' },
  { id: 'daily1', name: '오늘의 원정대', desc: '오늘의 원정을 끝까지 마쳐요' },
  { id: 'daily7', name: '매일 떠나는 원정', desc: '서로 다른 7일 동안 오늘의 원정을 마쳐요' },
  { id: 'dailynohit', name: '오늘은 완벽하게', desc: '한 번도 맞지 않고 오늘의 원정을 마쳐요' },
  { id: 'trial', name: '모래시계 시련', desc: '갈림길의 모래시계 시련을 시간 안에 이겨요' },
  { id: 'trialfast', name: '모래가 남았어요', desc: '모래시계 시련을 절반 넘는 시간을 남기고 이겨요' },
];

export const TIPS = [
  '구르는 동안에는 다치지 않아요. 빨간 표시가 보이면 굴러요.',
  '방패 해골은 앞을 막아요. 뒤로 돌아가거나 기절시켜 때려요.',
  '나무통과 상자를 부수면 동전이 나와요.',
  '보스는 체력이 절반이 되면 더 사나워져요.',
  '갈림길에서 상점을 고르면 동전으로 축복과 회복을 살 수 있어요.',
  '별가루는 판이 끝나면 쌓여요. 캠프 대장간에서 영구 강화를 사요.',
  '정예 해골은 금빛으로 빛나요. 쓰러뜨리면 동전을 많이 줘요.',
  '폭탄 해골은 무리 한가운데에서 쓰러뜨리면 주변 해골까지 날려 버려요.',
  '등불 사제 해골은 동료를 고쳐 줘요. 먼저 쓰러뜨려요.',
];
