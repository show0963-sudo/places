// 장비·성장: 입은 장비는 겉모습(무기·방패·투구·망토·장신구 빛)과 능력치에 모두 반영돼요
import { HEROES, SKILLS } from './data.js';

export const TIERS = [
  { id: 0, name: '일반', color: '#9AA0A6', hex: 0x9aa0a6, glow: 0, ash: 4 },
  { id: 1, name: '고급', color: '#34C759', hex: 0x34c759, glow: 0.10, ash: 10 },
  { id: 2, name: '희귀', color: '#2F8CFF', hex: 0x2f8cff, glow: 0.22, ash: 22 },
  { id: 3, name: '영웅', color: '#AF52DE', hex: 0xaf52de, glow: 0.38, ash: 45 },
  { id: 4, name: '전설', color: '#FF9F0A', hex: 0xff9f0a, glow: 0.6, ash: 90 },
];
export const SLOTS = [
  { id: 'weapon', name: '무기', icon: '⚔️' },
  { id: 'off', name: '보조', icon: '🛡️' },
  { id: 'head', name: '머리', icon: '⛑️' },
  { id: 'cape', name: '망토', icon: '🧣' },
  { id: 'charm', name: '장신구', icon: '💠' },
];
// 겉모습 부품: mesh는 KayKit 캐릭터·소품 파일 안의 이름
export const BASES = {
  weapon: [
    { id: 'w_sword', cls: 'sword', name: '기사 검', mesh: '1H_Sword', atk: 3 },
    { id: 'w_gsword', cls: 'sword', name: '양손 대검', mesh: '2H_Sword', atk: 4, spd: -4 },
    { id: 'w_bsword', cls: 'sword', name: '뼈 칼날', mesh: 'Skeleton_Blade', atk: 3, backB: 0.1 },
    { id: 'w_axe', cls: 'axe', name: '한손 도끼', mesh: '1H_Axe', atk: 3 },
    { id: 'w_gaxe', cls: 'axe', name: '양날 도끼', mesh: '2H_Axe', atk: 5, spd: -4 },
    { id: 'w_baxe', cls: 'axe', name: '뼈 도끼', mesh: 'Skeleton_Axe', atk: 4 },
    { id: 'w_staff', cls: 'staff', name: '마법 지팡이', mesh: '2H_Staff', atk: 3, elem: 0.05 },
    { id: 'w_wand', cls: 'staff', name: '짧은 막대', mesh: '1H_Wand', atk: 2, spd: 4 },
    { id: 'w_bstaff', cls: 'staff', name: '해골 지팡이', mesh: 'Skeleton_Staff', atk: 3, elem: 0.08 },
    { id: 'w_knife', cls: 'dagger', name: '단검', mesh: 'Knife', atk: 3 },
    { id: 'w_dagger', cls: 'dagger', name: '그림자 단도', mesh: 'dagger', atk: 3, backB: 0.1 },
    { id: 'w_cbow', cls: 'bow', name: '한손 석궁', mesh: '1H_Crossbow', atk: 3 },
    { id: 'w_gcbow', cls: 'bow', name: '큰 석궁', mesh: '2H_Crossbow', atk: 4, spd: -3 },
    { id: 'w_bcbow', cls: 'bow', name: '뼈 석궁', mesh: 'Skeleton_Crossbow', atk: 3, chainB: 0.02 },
  ],
  off: [
    { id: 'o_round', cls: 'shield', name: '둥근 방패', mesh: 'Round_Shield', def: 2 },
    { id: 'o_wood', cls: 'shield', name: '나무 방패', mesh: 'Barbarian_Round_Shield', def: 1, hp: 4 },
    { id: 'o_bsmall', cls: 'shield', name: '뼈 방패', mesh: 'Skeleton_Shield_Small_A', def: 2 },
    { id: 'o_blarge', cls: 'shield', name: '큰 뼈 방패', mesh: 'Skeleton_Shield_Large_A', def: 3, spd: -3 },
    { id: 'o_book', cls: 'book', name: '주문서', mesh: 'Spellbook_open', elem: 0.04, hp: 2 },
    { id: 'o_knife', cls: 'knife', name: '보조 단검', mesh: 'Knife_Offhand', atk: 1, backB: 0.05 },
  ],
  head: [
    { id: 'h_helm', name: '기사 투구', mesh: 'Knight_Helmet', def: 2, hp: 3 },
    { id: 'h_fur', name: '털모자', mesh: 'Barbarian_Hat', def: 1, hp: 6 },
    { id: 'h_hat', name: '마법사 모자', mesh: 'Mage_Hat', def: 1, elem: 0.04 },
  ],
  cape: [
    { id: 'c_knight', name: '기사 망토', mesh: 'Knight_Cape', hp: 5 },
    { id: 'c_barb', name: '털 망토', mesh: 'Barbarian_Cape', hp: 6, def: 1 },
    { id: 'c_mage', name: '별무늬 망토', mesh: 'Mage_Cape', hp: 3, spd: 3 },
    { id: 'c_rogue', name: '그림자 망토', mesh: 'Rogue_Cape', hp: 3, spd: 4 },
  ],
  charm: [
    { id: 'a_ember', name: '불씨 부적', gem: 0xff7a2a, elem: 0.08 },
    { id: 'a_tide', name: '물방울 반지', gem: 0x58b7e8, healB: 3, hp: 3 },
    { id: 'a_link', name: '연계 고리', gem: 0xffd23f, chainB: 0.03 },
    { id: 'a_shadow', name: '그믐 목걸이', gem: 0x8e7cff, backB: 0.15 },
    { id: 'a_wind', name: '바람 깃털', gem: 0x8fe3b0, spd: 6 },
  ],
};
export const ALL_BASES = Object.values(BASES).flat();
const baseOf = id => ALL_BASES.find(b => b.id === id);
const slotOf = id => Object.keys(BASES).find(k => BASES[k].some(b => b.id === id));
// 추가 옵션(희귀 이상)
const AFFIX = [
  { k: 'atk', v: [1, 2, 3, 4], t: v => `공격 +${v}` },
  { k: 'def', v: [1, 1, 2, 3], t: v => `방어 +${v}` },
  { k: 'hp', v: [4, 6, 9, 12], t: v => `체력 +${v}` },
  { k: 'spd', v: [3, 4, 6, 8], t: v => `속도 +${v}` },
  { k: 'elem', v: [0.04, 0.06, 0.09, 0.12], t: v => `원소 피해 +${Math.round(v * 100)}%` },
  { k: 'chainB', v: [0.01, 0.02, 0.03, 0.04], t: v => `연계 단계당 피해 +${Math.round(v * 100)}%p` },
  { k: 'backB', v: [0.05, 0.08, 0.12, 0.16], t: v => `등 뒤 피해 +${Math.round(v * 100)}%` },
  { k: 'healB', v: [1, 2, 3, 4], t: v => `회복량 +${v}` },
];
const PREFIX = ['', '단단한', '잿불', '달빛', '왕관의'];
const LEGEND = { weapon: '서약의', off: '불굴의', head: '왕관의', cape: '새벽의', charm: '별의' };
// 세트 장비: 같은 세트 2개·4개를 입으면 효과가 열리고, 세트 색으로 겉모습이 맞춰져요
export const SETS = {
  ember: { name: '잿불 서약', color: '#FF6A2A', hex: 0xff6a2a, two: { elem: 0.10 }, twoT: '원소 피해 +10%', four: { fireB: 0.3 }, fourT: '불 기술 피해 +30%' },
  tide:  { name: '밀물 수호', color: '#3FA9F5', hex: 0x3fa9f5, two: { hp: 10 }, twoT: '체력 +10', four: { regen: 4 }, fourT: '차례마다 체력 4 회복' },
  shade: { name: '그믐 걸음', color: '#8E7CFF', hex: 0x8e7cff, two: { backB: 0.15 }, twoT: '등 뒤 피해 +15%', four: { mov: 1 }, fourT: '이동 +1칸' },
  link:  { name: '별 사슬', color: '#FFD23F', hex: 0xffd23f, two: { chainB: 0.03 }, twoT: '연계 단계당 피해 +3%p', four: { startG: 300 }, fourT: '전투 시작 턴 게이지 +30%' },
};
// 영웅 전용 전설 무기: 그 영웅만 들 수 있고, 대표 기술이 달라져요. 들기만 해도 원소 빛이 둘러요
export const EXCL = {
  harin: { base: 'w_sword', name: '새벽맹세', fx: 'holy', hex: 0xffe08a, sk: { bash: { pushX: 1, pow: 3 } }, t: '방패 밀치기 밀치기 +1칸·위력 +3' },
  doyun: { base: 'w_gaxe', name: '산울림 도끼', fx: 'earth', hex: 0xd88b3a, sk: { hook: { range: 1 }, leap: { pow: 4 } }, t: '사슬 끌기 사거리 +1, 도약 강타 위력 +4' },
  isol:  { base: 'w_staff', name: '잿불 홀', fx: 'fire', hex: 0xff5a1f, sk: { fireball: { elemX: 1 }, chain: { pow: 3 } }, t: '화염구 원소 피해 +25%, 연쇄 번개 위력 +3' },
  seoha: { base: 'w_dagger', name: '그믐 송곳니', fx: 'shadow', hex: 0x9b6bff, sk: { stab: { pierce: 1 }, shadow: { cd: 1 } }, t: '찌르기 방어 절반 무시, 그림자 걸음 대기 −1' },
  garam: { base: 'w_cbow', name: '별사냥 석궁', fx: 'star', hex: 0x6fd6ff, sk: { shoot: { range: 1 }, markrain: { pow: 3 } }, t: '사격 사거리 +1, 표식 화살비 위력 +3' },
  nuri:  { base: 'w_wand', name: '물안개 가지', fx: 'water', hex: 0x4fc3f7, sk: { splash: { pow: 3 }, flood: { heal: 6 } }, t: '물줄기 위력 +3, 치유의 밀물 회복 +6' },
  taeo:  { base: 'w_axe', name: '해오름 도끼', fx: 'sun', hex: 0xffb020, sk: { shove: { pushX: 1 }, quake: { pow: 3 } }, t: '어깨 밀기 밀치기 +1칸, 지진 위력 +3' },
  haneul:{ base: 'w_sword', name: '뇌운 검', fx: 'storm', hex: 0x7fd8ff, sk: { jolt: { pow: 3 }, tempest: { range: 1 } }, t: '번개 베기 위력 +3, 폭풍 낙뢰 사거리 +1' },
  seran: { base: 'w_gsword', name: '별똥 대검', fx: 'moon', hex: 0xa88cff, sk: { gravslash: { pow: 3 }, gravwell: { cd: 1 } }, t: '중력 베기 위력 +3, 중력 우물 대기 −1' },
  seola: { base: 'w_gcbow', name: '만년설 석궁', fx: 'water', hex: 0xbfe8ff, sk: { frostshot: { pow: 3 }, shatter: { cd: 1 } }, t: '서리 화살 위력 +3, 얼음 깨뜨리기 대기 −1' },
  hangyeol:{ base: 'w_sword', name: '빙관 수호검', fx: 'water', hex: 0xd8f4ff, sk: { rimeblow: { pow: 3 }, icewall: { cd: 1 } }, t: '서리 망치 위력 +3, 얼음벽 대기 −1' },
  dasom: { base: 'w_axe', name: '심연 수정 곡괭이', fx: 'earth', hex: 0xb08cff, sk: { pickaxe: { pow: 3 }, crystal: { cd: 1 } }, t: '곡괭이 찍기 위력 +3, 빛 수정 심기 대기 −1' },
  saebyeok: { base: 'w_sword', name: '거꾸로 흐르는 모래검', fx: 'sun', hex: 0xf0c040, sk: { sandcut: { pow: 3 }, timestop: { cd: 1 } }, t: '모래 베기 위력 +3, 시간 멈춤 대기 −1' },
  yunseul: { base: 'w_gcbow', name: '별바다 작살포', fx: 'water', hex: 0x7fd0ff, sk: { harpoon: { pow: 3 }, anchordrop: { cd: 1 } }, t: '작살 쏘기 위력 +3, 닻 내리기 대기 −1' },
  goun: { base: 'w_gsword', name: '구름 고래 뼈 대검', fx: 'water', hex: 0x8ac8ff, sk: { tailsweep: { pow: 3 }, whalesong: { cd: 1 } }, t: '꼬리 쓸기 위력 +3, 고래 노래 대기 −1' },
  siu: { base: 'w_dagger', name: '거꾸로 도는 초침 단검', fx: 'moon', hex: 0xe8c060, sk: { secondhand: { pow: 3 }, rewindstab: { cd: 1 } }, t: '초침 찌르기 위력 +3, 되감기 베기 대기 −1' },
  bomi: { base: 'w_axe', name: '별씨 호미', fx: 'star', hex: 0xffe070, sk: { seedshot: { pow: 3 }, vinebloom: { cd: 1 } }, t: '별씨 뿌리기 위력 +3, 덩굴 퍼뜨리기 대기 −1' },
  sori: { base: 'w_dagger', name: '메아리 현 단검', fx: 'moon', hex: 0x8ad8ff, sk: { echostrum: { pow: 3 }, echostone: { cd: 1 } }, t: '메아리 퉁기기 위력 +3, 울림돌 세우기 대기 −1' },
  chorong: { base: 'w_staff', name: '천 개의 등불 장대', fx: 'fire', hex: 0xff8a3a, sk: { sparkthrow: { pow: 3 }, hanglantern: { cd: 1 } }, t: '불꽃 던지기 위력 +3, 등불 걸기 대기 −1' },
  yeoul: { base: 'w_gsword', name: '역류 물보라 대검', fx: 'water', hex: 0x8ae0ff, sk: { spraycleave: { pow: 3 }, raisefall: { cd: 1 } }, t: '물보라 가르기 위력 +3, 폭포 세우기 대기 −1' },
  solmoe: { base: 'w_axe', name: '거인 등 이끼 손도끼', fx: 'earth', hex: 0x8ac04a, sk: { stonechop: { pow: 3 }, raiseknoll: { cd: 1 } }, t: '돌 쪼개기 위력 +3, 숨 돌기 심기 대기 −1' },
  gaon: { base: 'w_wand', name: '태엽 은빛 지휘봉', fx: 'star', hex: 0xffd8f0, sk: { batonstrike: { pow: 3 }, windorgel: { cd: 1 } }, t: '지휘봉 찌르기 위력 +3, 태엽 감기 대기 −1' },
  narin: { base: 'w_knife', name: '별빛 곡예 단검', fx: 'star', hex: 0xff8ab8, sk: { knifetoss: { pow: 3 }, placetramp: { cd: 1 } }, t: '칼 저글링 위력 +3, 트램펄린 펼치기 대기 −1' },
  boseul: { base: 'w_staff', name: '단비 우산 지팡이', fx: 'water', hex: 0x6ab0f0, sk: { puddlesplash: { pow: 3 }, openumb: { cd: 1 } }, t: '물웅덩이 첨벙 위력 +3, 큰 우산 펼치기 대기 −1' },
  handeul: { base: 'w_baxe', name: '거인 놀이터 망치', fx: 'sun', hex: 0xffa040, sk: { sawslam: { pow: 3 }, lasso: { cd: 1 } }, t: '놀이터 망치 위력 +3, 줄넘기 올가미 대기 −1' },
  napul: { base: 'w_staff', name: '순풍 꽃잎 지팡이', fx: 'holy', hex: 0xff8ab8, sk: { petaldart: { pow: 3 }, launchballoon: { cd: 1 } }, t: '꽃잎 화살 위력 +3, 열기구 띄우기 대기 −1' },
  boram: { base: 'w_knife', name: '용 비늘 단검', fx: 'fire', hex: 0xffc830, sk: { coinflip: { pow: 3 }, scattergold: { cd: 1 } }, t: '금화 튕기기 위력 +3, 금화 뿌리기 대기 −1' },
  dalkom: { base: 'w_sword', name: '박하 사탕 검', fx: 'holy', hex: 0xff8ac8, sk: { candyswing: { pow: 3 }, candymachine: { cd: 1 } }, t: '지팡이 사탕 베기 위력 +3, 별사탕 기계 대기 −1' },
  yeoreum: { base: 'w_staff', name: '여왕벌 지팡이', fx: 'sun', hex: 0xffc830, sk: { stingbolt: { pow: 3 }, plantnectar: { cd: 1 } }, t: '벌침 화살 위력 +3, 꽃 피우기 대기 −1' },
  daol: { base: 'w_gaxe', name: '대장 북채', fx: 'sun', hex: 0xffd040, sk: { drumbash: { pow: 3 }, setdomino: { cd: 1 } }, t: '북채 내려치기 위력 +3, 도미노 세우기 대기 −1' },
  pogeun: { base: 'w_knife', name: '김 서린 조약돌 단검', fx: 'moon', hex: 0x5ad0d0, sk: { steampalm: { pow: 3 }, digspring: { cd: 1 } }, t: '김 서린 손바닥 위력 +3, 온천 파기 대기 −1' },
  haesol: { base: 'w_sword', name: '파도 무늬 모래검', fx: 'sun', hex: 0xffc84a, sk: { spadeswing: { pow: 3 }, buildcastle: { cd: 1 } }, t: '모래삽 휘두르기 위력 +3, 모래성 쌓기 대기 −1' },
  dallae: { base: 'w_staff', name: '달빛 떡메 지팡이', fx: 'moon', hex: 0xfff0a0, sk: { malletbonk: { pow: 3 }, placemortar: { cd: 1 } }, t: '떡메 콩 위력 +3, 떡방아 놓기 대기 −1' },
  mongsil: { base: 'w_staff', name: '구름 목동 지팡이', fx: 'sun', hex: 0xffffff, sk: { crookhook: { pow: 3 }, callsheep: { cd: 1 } }, t: '목동 지팡이 걸기 위력 +3, 양 부르기 대기 −1' },
  sodam: { base: 'w_axe', name: '불가마 흙도끼', fx: 'fire', hex: 0xffa040, sk: { clayslam: { pow: 3 }, placepot: { cd: 1 } }, t: '흙덩이 내려치기 위력 +3, 도자기 씌우기 대기 −1' },
  saerom: { base: 'w_knife', name: '박달나무 팽이채', fx: 'star', hex: 0xe8a030, sk: { topwhip: { pow: 3 }, placetop: { cd: 1 } }, t: '팽이채 휘두르기 위력 +3, 팽이 놓기 대기 −1' },
  yeonu: { base: 'w_staff', name: '연잎 이슬 지팡이', fx: 'moon', hex: 0x7ad8c8, sk: { pebbletoss: { pow: 3 }, dropstone: { cd: 1 } }, t: '조약돌 던지기 위력 +3, 물결 돌 놓기 대기 −1' },
  bangul: { base: 'w_sword', name: '뽀득 거품 방망이검', fx: 'sun', hex: 0x9ad8ff, sk: { washbat: { pow: 3 }, blowbubble: { cd: 1 } }, t: '빨래 방망이 위력 +3, 비눗방울 불기 대기 −1' },
  pureum: { base: 'w_baxe', name: '곧은 대쪽 큰도끼', fx: 'star', hex: 0x9ad870, sk: { bamboocleave: { pow: 3 }, windlane: { cd: 1 } }, t: '대쪽 가르기 위력 +3, 바람길 내기 대기 −1' },
  dahyang: { base: 'w_staff', name: '첫물 찻잎 지팡이', fx: 'moon', hex: 0x9ad870, sk: { leafdart: { pow: 3 }, teaplant: { cd: 1 } }, t: '찻잎 날리기 위력 +3, 차나무 심기 대기 −1' },
  eunsol: { base: 'w_knife', name: '단풍잎 잠자리채', fx: 'sun', hex: 0xe8603a, sk: { netswing: { pow: 3 }, reedperch: { cd: 1 } }, t: '잠자리채 휘두르기 위력 +3, 갈대 횃대 꽂기 대기 −1' },
  nunbit: { base: 'w_sword', name: '눈꽃 썰매 검', fx: 'star', hex: 0xbfe8ff, sk: { snowslash: { pow: 3 }, sledramp: { cd: 1 } }, t: '눈보라 베기 위력 +3, 썰매 출발대 놓기 대기 −1' },
  chansol: { base: 'w_axe', name: '얼음 깨는 큰도끼', fx: 'moon', hex: 0x8ad0ff, sk: { icechop: { pow: 3 }, drillhole: { cd: 1 } }, t: '얼음 깨기 도끼질 위력 +3, 얼음 구멍 뚫기 대기 −1' },
  kkotbi: { base: 'w_staff', name: '벚꽃 가지 지팡이', fx: 'sun', hex: 0xffb8d0, sk: { petalbolt: { pow: 3 }, plantcherry: { cd: 1 } }, t: '꽃잎 화살 위력 +3, 벚나무 심기 대기 −1' },
  bori: { base: 'w_knife', name: '원두막 수박칼', fx: 'star', hex: 0xe83a4a, sk: { melonknife: { pow: 3 }, plantmelon: { cd: 1 } }, t: '수박칼 썰기 위력 +3, 수박 굴려 놓기 대기 −1' },
  haechan: { base: 'w_axe', name: '청군 대장 큰도끼', fx: 'sun', hex: 0x2a6ae8, sk: { hurdlechop: { pow: 3 }, hangbak: { cd: 1 } }, t: '허들 넘어 찍기 위력 +3, 박 바구니 세우기 대기 −1' },
  dahong: { base: 'w_sword', name: '감나무 장대검', fx: 'moon', hex: 0xf07a20, sk: { polestab: { pow: 3 }, plantgam: { cd: 1 } }, t: '감 따는 장대 찌르기 위력 +3, 감나무 심기 대기 −1' },
  saebom: { base: 'w_staff', name: '빨간 우체통 지팡이', fx: 'star', hex: 0xd83a3a, sk: { stampbolt: { pow: 3 }, plantmail: { cd: 1 } }, t: '우표 쾅 위력 +3, 우체통 세우기 대기 −1' },
  bandal: { base: 'w_knife', name: '팥죽 젓는 주걱칼', fx: 'moon', hex: 0x8a2a2a, sk: { ladlecut: { pow: 3 }, hangpot: { cd: 1 } }, t: '주걱 휘두르기 위력 +3, 가마솥 걸기 대기 −1' },
  saenal: { base: 'w_axe', name: '연싸움 큰얼레도끼', fx: 'sun', hex: 0x3a7ad8, sk: { reelbash: { pow: 3 }, plantreel: { cd: 1 } }, t: '얼레 내려치기 위력 +3, 얼레 꽂기 대기 −1' },
  boreum: { base: 'w_sword', name: '대보름 불씨검', fx: 'moon', hex: 0xd85a2a, sk: { canswing: { pow: 3 }, hangcan: { cd: 1 } }, t: '깡통 휘두르기 위력 +3, 쥐불 깡통 매달기 대기 −1' },
  bombi: { base: 'w_staff', name: '단비 부르는 지팡이', fx: 'star', hex: 0x4a9a5a, sk: { seedrain: { pow: 3 }, callcloud: { cd: 1 } }, t: '볍씨 빗방울 위력 +3, 비구름 부르기 대기 −1' },
  dano: { base: 'w_knife', name: '창포 잎 단검', fx: 'sun', hex: 0xe85a8a, sk: { swingkick: { pow: 3 }, hangswing: { cd: 1 } }, t: '그네 발차기 위력 +3, 그네 매기 대기 −1' },
  gyeonu: { base: 'w_axe', name: '소몰이 큰도끼', fx: 'star', hex: 0x3a4aa8, sk: { hornbash: { pow: 3 }, callnest: { cd: 1 } }, t: '소뿔 들이받기 위력 +3, 까치 둥지 틀기 대기 −1' },
  dure: { base: 'w_sword', name: '상쇠 호미검', fx: 'sun', hex: 0x8a9a3a, sk: { hoeslash: { pow: 3 }, setdrum: { cd: 1 } }, t: '호미 베기 위력 +3, 풍물 북 놓기 대기 −1' },
  hangawi: { base: 'w_staff', name: '보름달 지팡이', fx: 'moon', hex: 0xd8a83a, sk: { moonbeam: { pow: 3 }, drawcircle: { cd: 1 } }, t: '보름달 빛살 위력 +3, 달맞이 원 그리기 대기 −1' },
  seori: { base: 'w_knife', name: '서리 국화 단검', fx: 'moon', hex: 0x8a6ac8, sk: { mumslash: { pow: 3 }, plantmum: { cd: 1 } }, t: '국화잎 베기 위력 +3, 서리 국화 심기 대기 −1' },
  beomuri: { base: 'w_axe', name: '김장 큰도끼', fx: 'fire', hex: 0xd83a3a, sk: { cabbagechop: { pow: 3 }, placetub: { cd: 1 } }, t: '통배추 쪼개기 위력 +3, 김장 대야 놓기 대기 −1' },
  cheotnun: { base: 'w_sword', name: '첫눈 선비검', fx: 'moon', hex: 0x8a9ab8, sk: { gatstrike: { pow: 3 }, rollsnow: { cd: 1 } }, t: '갓끈 휘날려 베기 위력 +3, 눈 더미 쌓기 대기 −1' },
  morak: { base: 'w_staff', name: '화롯가 부지깽이 지팡이', fx: 'fire', hex: 0xb86a3a, sk: { embertoss: { pow: 3 }, placeroast: { cd: 1 } }, t: '숯불 튀기기 위력 +3, 군고구마 통 놓기 대기 −1' },
  doryeong: { base: 'w_knife', name: '서당 붓끝 단검', fx: 'star', hex: 0x3a4a8a, sk: { brushslash: { pow: 3 }, placedesk: { cd: 1 } }, t: '붓끝 베기 위력 +3, 서안 펴기 대기 −1' },
  hangyeoul: { base: 'w_axe', name: '얼음 조각가 도끼', fx: 'water', hex: 0x2a6a9a, sk: { icecleave: { pow: 3 }, carvesculpt: { cd: 1 } }, t: '얼음 덩이 쪼개기 위력 +3, 얼음 조각상 세우기 대기 −1' },
  daegil: { base: 'w_sword', name: '대문 빗장검', fx: 'sun', hex: 0xc83a3a, sk: { latchstrike: { pow: 3 }, hanggate: { cd: 1 } }, t: '빗장 내리치기 위력 +3, 입춘첩 붙이기 대기 −1' },
  bomnae: { base: 'w_staff', name: '버들가지 지팡이', fx: 'water', hex: 0x5aa88a, sk: { brookshot: { pow: 3 }, openthaw: { cd: 1 } }, t: '시냇물 방울 위력 +3, 얼음 구멍 녹이기 대기 −1' },
  poljjak: { base: 'w_knife', name: '논두렁 풀잎 단검', fx: 'star', hex: 0x7aa83a, sk: { frogkick: { pow: 3 }, wakeburrow: { cd: 1 } }, t: '개구리 뒷발차기 위력 +3, 개구리 굴 깨우기 대기 −1' },
  naran: { base: 'w_axe', name: '해달 장대 도끼', fx: 'sun', hex: 0xd8a83a, sk: { sunaxe: { pow: 3 }, raisepole: { cd: 1 } }, t: '한낮 도끼질 위력 +3, 해달 장대 세우기 대기 −1' },
  malgeum: { base: 'w_sword', name: '버들잎 기사검', fx: 'sun', hex: 0x8ac8e8, sk: { clearslash: { pow: 3 }, cutpipe: { cd: 1 } }, t: '맑은 하늘 베기 위력 +3, 버들피리 꺾기 대기 −1' },
  ujeon: { base: 'w_staff', name: '차나무 가지 지팡이', fx: 'water', hex: 0x5aa86a, sk: { rainleaf: { pow: 3 }, plantsprout: { cd: 1 } }, t: '빗방울 찻잎 위력 +3, 차나무 싹 심기 대기 −1' },
  sobok: { base: 'w_knife', name: '이팝 꽃가지 단검', fx: 'star', hex: 0xf4f4ec, sk: { petalstab: { pow: 3 }, shakeipae: { cd: 1 } }, t: '꽃잎 찌르기 위력 +3, 이팝나무 흔들기 대기 −1' },
  dorikkae: { base: 'w_axe', name: '보리 타작 도끼', fx: 'sun', hex: 0xc8a04a, sk: { flailswing: { pow: 3 }, setmillstone: { cd: 1 } }, t: '도리깨질 위력 +3, 맷돌 놓기 대기 −1' },
  deulnyeok: { base: 'w_sword', name: '들녘 낫칼', fx: 'sun', hex: 0x6ab84a, sk: { reapslash: { pow: 3 }, plantsheaf: { cd: 1 } }, t: '보리 베기 위력 +3, 낫 꽂은 볏단 세우기 대기 −1' },
  memil: { base: 'w_axe', name: '달빛 메밀 도끼', fx: 'moon', hex: 0xe8e8f4, sk: { memilchop: { pow: 3 }, sowmemil: { cd: 1 } }, t: '메밀 낫 휘두르기 위력 +3, 메밀 씨 뿌리기 대기 −1' },
  songi: { base: 'w_knife', name: '포도 덩굴 낫칼', fx: 'earth', hex: 0x7a4a9a, sk: { grapeflick: { pow: 3 }, settrellis: { cd: 1 } }, t: '포도알 튕기기 위력 +3, 포도 시렁 세우기 대기 −1' },
  budeul: { base: 'w_staff', name: '부들 이삭 지팡이', fx: 'moon', hex: 0x8a6a3a, sk: { smokepuff: { pow: 3 }, lightcoil: { cd: 1 } }, t: '향 연기 훅 위력 +3, 모기향 피우기 대기 −1' },
  seondeul: { base: 'w_sword', name: '선들바람 이슬검', fx: 'moon', hex: 0xc8a86a, sk: { dewslash: { pow: 3 }, freecricket: { cd: 1 } }, t: '이슬 베기 위력 +3, 귀뚜라미 풀어 주기 대기 −1' },
  sinae: { base: 'w_axe', name: '계곡 너럭바위 도끼', fx: 'water', hex: 0x4ab8a8, sk: { valleychop: { pow: 3 }, setbench: { cd: 1 } }, t: '계곡물 도끼질 위력 +3, 평상 펴기 대기 −1' },
  maru: { base: 'w_knife', name: '처마 낙숫물 단검', fx: 'water', hex: 0x5a9ad8, sk: { dripknife: { pow: 3 }, seteave: { cd: 1 } }, t: '빗방울 찌르기 위력 +3, 처마 끝 받치기 대기 −1' },
  baragi: { base: 'w_staff', name: '해바라기 대 지팡이', fx: 'sun', hex: 0xf8c83a, sk: { seedburst: { pow: 3 }, growsunflower: { cd: 1 } }, t: '해바라기 씨 톡 위력 +3, 해바라기 심기 대기 −1' },
  eunha: { base: 'w_gcbow', name: '은하 혜성 석궁', fx: 'star', hex: 0xffc860, sk: { cometshot: { pow: 3 }, laybelt: { cd: 1 } }, t: '혜성 쏘기 위력 +3, 화물칸 깔기 대기 −1' },
  mulbit: { base: 'w_staff', name: '해구 산호 지팡이', fx: 'water', hex: 0xff8a8a, sk: { coralbolt: { pow: 3 }, plantcoral: { cd: 1 } }, t: '산호 빛살 위력 +3, 산호 심기 대기 −1' },
  haru: { base: 'w_sword', name: '정오의 해시계 검', fx: 'sun', hex: 0xffd060, sk: { noonslash: { pow: 3 }, plantdial: { cd: 1 } }, t: '정오 베기 위력 +3, 해시계 세우기 대기 −1' },
  bandi: { base: 'w_axe', name: '반딧불 사냥 도끼', fx: 'sun', hex: 0xc8ff6a, sk: { glowchop: { pow: 3 }, callflies: { cd: 1 } }, t: '반딧불 내려찍기 위력 +3, 반딧불 부르기 대기 −1' },
  haram: { base: 'w_sword', name: '물그림자 호수검', fx: 'water', hex: 0x8ad8ff, sk: { ripplecut: { pow: 3 }, lakemirror: { cd: 1 } }, t: '물결 베기 위력 +3, 호수 거울 펼치기 대기 −1' },
  doran: { base: 'w_staff', name: '꺼지지 않는 꿈 등불 지팡이', fx: 'moon', hex: 0xffd27a, sk: { dreamspark: { pow: 3 }, lightlamp: { cd: 1 } }, t: '꿈빛 방울 위력 +3, 꿈 등불 밝히기 대기 −1' },
  mirinae: { base: 'w_wand', name: '별자리 지휘봉', fx: 'star', hex: 0xffd870, sk: { meteorbolt: { pow: 3 }, placescope: { cd: 1 } }, t: '별똥 화살 위력 +3, 망원경 세우기 대기 −1' },
  hanbit: { base: 'w_gaxe', name: '극광 빙하 도끼', fx: 'star', hex: 0x7affc8, sk: { iceshatter: { pow: 3 }, laythinice: { cd: 1 } }, t: '빙하 쪼개기 위력 +3, 살얼음 깔기 대기 −1' },
  daon: { base: 'w_staff', name: '햇살 모은 유리 지팡이', fx: 'sun', hex: 0xfff0a0, sk: { glintshot: { pow: 3 }, raisemirage: { cd: 1 } }, t: '반짝 화살 위력 +3, 신기루 피우기 대기 −1' },
  saegil: { base: 'w_bcbow', name: '북극성 신호 쇠뇌', fx: 'water', hex: 0x9fe0ff, sk: { railshot: { pow: 3 }, railswitch: { cd: 1 } }, t: '신호탄 쇠뇌 위력 +3, 선로 전환기 대기 −1' },
  hanui: { base: 'w_knife', name: '천 겹 종이칼', fx: 'storm', hex: 0xff8a6a, sk: { fanslash: { pow: 3 }, foldcrane: { cd: 1 } }, t: '부채 바람 위력 +3, 종이학 접기 대기 −1' },
  danbi: { base: 'w_staff', name: '보름달 물뿌리개 지팡이', fx: 'moon', hex: 0xc8d8ff, sk: { dewdrop: { pow: 3 }, plantbloom: { cd: 1 } }, t: '이슬 방울 위력 +3, 달꽃 심기 대기 −1' },
  dodam: { base: 'w_axe', name: '별쇠 망치도끼', fx: 'fire', hex: 0xffa040, sk: { anvilblow: { pow: 3 }, castanvil: { cd: 1 } }, t: '모루 망치 위력 +3, 모루 놓기 대기 −1' },
  darae: { base: 'w_baxe', name: '거꾸로 가지 낫', fx: 'earth', hex: 0x8ad05a, sk: { vinewhip: { pow: 3 }, growfruit: { cd: 1 } }, t: '덩굴 채찍 위력 +3, 열매 맺기 대기 −1' },
  chaei: { base: 'w_wand', name: '일곱 빛 붓', fx: 'star', hex: 0xff7ac0, sk: { brushstroke: { pow: 3 }, palettedrop: { cd: 1 } }, t: '큰 붓질 위력 +3, 물감 쏟기 대기 −1' },
  narae: { base: 'w_staff', name: '새벽 연 얼레', fx: 'sun', hex: 0xff9ac0, sk: { kitecut: { pow: 3 }, skyanchor: { cd: 1 } }, t: '연줄 베기 위력 +3, 하늘 닻 대기 −1' },
  onyul: { base: 'w_staff', name: '잠든 별의 노', fx: 'moon', hex: 0x7ab0ff, sk: { starnet: { pow: 3 }, dreamstar: { cd: 1 } }, t: '별 그물 위력 +3, 별 띄우기 대기 −1' },
  ieum: { base: 'w_cbow', name: '별시계 태엽 석궁', fx: 'moon', hex: 0xb8a0ff, sk: { boltshot: { pow: 3 }, rewind: { cd: 1 } }, t: '태엽 볼트 위력 +3, 거꾸로 감기 대기 −1' },
  dana: { base: 'w_staff', name: '구름 서고 지팡이', fx: 'star', hex: 0x6ab8ff, sk: { inkbolt: { pow: 3 }, bookmark: { cd: 1 } }, t: '먹물 화살 위력 +3, 책갈피 대기 −1' },
  haedeun: { base: 'w_sword', name: '첫 햇살 장검', fx: 'sun', hex: 0xffd060, sk: { dawnslash: { pow: 3 }, sunflare: { cd: 1 } }, t: '여명 베기 위력 +3, 햇무리 대기 −1' },
  hwayun: { base: 'w_gaxe', name: '재의 왕좌 대도끼', fx: 'fire', hex: 0xff7a2a, sk: { emberaxe: { pow: 3 }, warbanner: { cd: 1 } }, t: '잿불 도끼 위력 +3, 왕좌 깃발 대기 −1' },
  yuri: { base: 'w_dagger', name: '만화경 쌍단검', fx: 'moon', hex: 0xc8b0ff, sk: { mirrorcut: { pow: 3 }, reflectstep: { cd: 1 } }, t: '거울 베기 위력 +3, 반사 걸음 대기 −1' },
  harang: { base: 'w_wand', name: '구름 바람개비 지팡이', fx: 'storm', hex: 0x9ff0d0, sk: { gust: { pow: 3 }, cyclone: { cd: 1 } }, t: '바람 부채 위력 +3, 회오리 정원 대기 −1' },
  raon:  { base: 'w_staff', name: '달시계 지팡이', fx: 'moon', hex: 0xb9a6ff, sk: { starbolt: { echo: 200 }, timewarp: { cd: 1 } }, t: '별똥 화살 쓰면 게이지 +20%, 시간 비틀기 대기 −1' },
};
export function makeExclusive(hid, ilv){ const e = EXCL[hid]; const it = makeItem(e.base, 4, ilv); it.ex = hid; it.aff.push(['atk', 2]); return it; }
export function setCount(gear){ const c = {}; for(const it of gear) if(it && it.set) c[it.set] = (c[it.set] || 0) + 1; return c; }
export function setBonus(gear){ const c = setCount(gear); const out = {}; const lines = [];
  for(const id in c){ const S = SETS[id]; if(!S) continue; if(c[id] >= 2){ for(const k in S.two) out[k] = (out[k] || 0) + S.two[k]; lines.push(`${S.name} 2: ${S.twoT}`); } if(c[id] >= 4){ for(const k in S.four) out[k] = (out[k] || 0) + S.four[k]; lines.push(`${S.name} 4: ${S.fourT}`); } }
  return { stats: out, lines, count: c }; }
export const statLine = (k, v) => (AFFIX.find(a => a.k === k) || { t: x => `${k} +${x}` }).t(v);

let _rng = Math.random;
const pick = a => a[Math.floor(_rng() * a.length)];
let NID = Date.now() % 100000;
export function makeItem(baseId, tier, ilv = 1){
  const b = baseOf(baseId); const slot = slotOf(baseId);
  const it = { uid: 'i' + (NID++).toString(36) + Math.floor(_rng() * 1e4).toString(36), base: baseId, slot, tier, ilv, up: 0, aff: [] };
  const n = [0, 0, 1, 2, 3][tier];
  const pool = AFFIX.slice(); for(let i = 0; i < n; i++){ const a = pool.splice(Math.floor(_rng() * pool.length), 1)[0]; it.aff.push([a.k, a.v[Math.min(3, tier - 1 + (ilv >= 6 ? 1 : 0))] || a.v[0]]); }
  return it;
}
export function itemName(it){ const b = baseOf(it.base); if(it.ex && EXCL[it.ex]) return EXCL[it.ex].name + (it.up ? ` +${it.up}` : ''); if(it.set && SETS[it.set]) return `${SETS[it.set].name} ${b.name}` + (it.up ? ` +${it.up}` : ''); return `${it.tier === 4 ? LEGEND[it.slot] : PREFIX[it.tier]} ${b.name}`.trim() + (it.up ? ` +${it.up}` : ''); }
export function itemBase(it){ return baseOf(it.base); }
// 기본 능력치(티어·레벨·강화 반영)
export function itemStats(it){
  const b = baseOf(it.base); const out = {};
  const mul = (1 + it.tier * 0.35 + (it.ilv - 1) * 0.12) * (1 + it.up * 0.12);
  for(const k of ['atk', 'def', 'hp', 'spd', 'elem', 'chainB', 'backB', 'healB']){
    if(b[k] === undefined) continue;
    const v = b[k] < 0 ? b[k] : (k === 'elem' || k === 'chainB' || k === 'backB') ? b[k] * mul : Math.round(b[k] * mul);
    out[k] = (out[k] || 0) + v;
  }
  for(const [k, v] of it.aff) out[k] = (out[k] || 0) + v;
  return out;
}
export function itemLines(it){ const L = Object.entries(itemStats(it)).filter(([, v]) => v).map(([k, v]) => statLine(k, (k === 'elem' || k === 'chainB' || k === 'backB') ? Math.round(v * 100) / 100 : v).replace('+-', '−')); if(it.ex && EXCL[it.ex]) L.push(`전용: ${EXCL[it.ex].t}`); if(it.set && SETS[it.set]){ const S = SETS[it.set]; L.push(`세트 2: ${S.twoT}`, `세트 4: ${S.fourT}`); } return L; }
export function itemPower(it){ const s = itemStats(it); return Math.round((s.atk || 0) * 4 + (s.def || 0) * 4 + (s.hp || 0) + (s.spd || 0) * 1.2 + (s.elem || 0) * 60 + (s.chainB || 0) * 300 + (s.backB || 0) * 40 + (s.healB || 0) * 2) + (it.ex ? 40 : 0) + (it.set ? 10 : 0); }
export const canWear = (h, it) => { const b = baseOf(it.base); if(it.ex && it.ex !== h.id) return false; if(it.slot === 'weapon') return b.cls === h.wclass; if(it.slot === 'off') return b.cls === h.oclass; return true; };
export const upCost = it => Math.round((it.up + 1) * 12 * (1 + it.tier * 0.6));
export const MAX_UP = 5;

// 처음 장비: 영웅 원래 모습 그대로
export const STARTER = {
  harin: ['w_sword', 'o_round', 'h_helm', 'c_knight'],
  doyun: ['w_gaxe', null, 'h_fur', 'c_barb'],
  isol: ['w_staff', null, 'h_hat', 'c_mage'],
  seoha: ['w_knife', 'o_knife', null, 'c_rogue'],
  garam: ['w_cbow', null, null, 'c_rogue'],
  nuri: ['w_wand', 'o_book', null, 'c_mage'],
  taeo: ['w_axe', 'o_wood', 'h_fur', 'c_barb'],
  raon: ['w_staff', 'o_book', null, 'c_mage'],
  haneul: ['w_sword', 'o_knife', 'h_helm', 'c_knight'],
  seran: ['w_gsword', null, 'h_helm', 'c_mage'],
  seola: ['w_gcbow', null, null, 'c_rogue'],
  hangyeol: ['w_sword', 'o_round', 'h_fur', 'c_barb'],
  dasom: ['w_axe', 'o_wood', null, 'c_rogue'],
  harang: ['w_wand', 'o_book', null, 'c_mage'],
  saebyeok: ['w_sword', 'o_wood', null, 'c_barb'],
  yunseul: ['w_gcbow', 'o_knife', null, 'c_knight'],
  yuri: ['w_dagger', 'o_knife', null, 'c_mage'],
  hwayun: ['w_gaxe', null, null, 'c_barb'],
  haedeun: ['w_sword', 'o_round', null, 'c_rogue'],
  dana: ['w_staff', 'o_book', null, 'c_mage'],
  ieum: ['w_cbow', null, null, 'c_rogue'],
  onyul: ['w_staff', 'o_book', null, 'c_mage'],
  narae: ['w_staff', null, null, 'c_knight'],
  chaei: ['w_wand', null, null, 'c_rogue'],
  darae: ['w_baxe', null, null, 'c_barb'],
  dodam: ['w_axe', 'o_wood', null, 'c_knight'],
  danbi: ['w_staff', null, null, 'c_mage'],
  hanui: ['w_knife', null, null, 'c_rogue'],
  saegil: ['w_bcbow', null, null, 'c_barb'],
  goun: ['w_gsword', null, null, 'c_knight'],
  siu: ['w_dagger', null, null, 'c_rogue'],
  bomi: ['w_axe', null, null, 'c_barb'],
  sori: ['w_dagger', null, null, 'c_rogue'],
  chorong: ['w_staff', null, null, 'c_knight'],
  daon: ['w_staff', null, null, 'c_mage'],
  hanbit: ['w_gaxe', null, null, 'c_barb'],
  mirinae: ['w_wand', null, null, 'c_knight'],
  doran: ['w_staff', null, null, 'c_mage'],
  haram: ['w_sword', null, null, 'c_rogue'],
  bandi: ['w_axe', null, null, 'c_barb'],
  haru: ['w_sword', null, null, 'c_knight'],
  mulbit: ['w_staff', null, null, 'c_mage'],
  eunha: ['w_gcbow', null, null, 'c_rogue'],
  yeoul: ['w_gsword', null, null, 'c_knight'],
  solmoe: ['w_axe', null, null, 'c_rogue'],
  gaon: ['w_wand', null, null, 'c_mage'],
  narin: ['w_knife', null, null, 'c_rogue'],
  boseul: ['w_staff', null, null, 'c_knight'],
  handeul: ['w_baxe', null, null, 'c_barb'],
  napul: ['w_staff', null, null, 'c_mage'],
  boram: ['w_knife', null, null, 'c_rogue'],
  dalkom: ['w_sword', null, null, 'c_knight'],
  yeoreum: ['w_staff', null, null, 'c_mage'],
  daol: ['w_gaxe', null, null, 'c_barb'],
  pogeun: ['w_knife', null, null, 'c_rogue'],
  haesol: ['w_sword', null, null, 'c_knight'],
  dallae: ['w_staff', null, null, 'c_mage'],
  mongsil: ['w_staff', null, null, 'c_knight'],
  sodam: ['w_axe', null, null, 'c_barb'],
  saerom: ['w_knife', null, null, 'c_rogue'],
  yeonu: ['w_staff', null, null, 'c_mage'],
  bangul: ['w_sword', null, null, 'c_knight'],
  pureum: ['w_baxe', null, null, 'c_barb'],
  dahyang: ['w_staff', null, null, 'c_mage'],
  eunsol: ['w_knife', null, null, 'c_rogue'],
  nunbit: ['w_sword', null, null, 'c_knight'],
  chansol: ['w_axe', null, null, 'c_barb'],
  kkotbi: ['w_staff', null, null, 'c_mage'],
  bori: ['w_knife', null, null, 'c_rogue'],
  haechan: ['w_axe', null, null, 'c_barb'],
  dahong: ['w_sword', null, null, 'c_knight'],
  saebom: ['w_staff', null, null, 'c_mage'],
  bandal: ['w_knife', null, null, 'c_rogue'],
  saenal: ['w_axe', null, null, 'c_barb'],
  boreum: ['w_sword', null, null, 'c_knight'],
  bombi: ['w_staff', null, null, 'c_mage'],
  dano: ['w_knife', null, null, 'c_rogue'],
  gyeonu: ['w_axe', null, null, 'c_barb'],
  dure: ['w_sword', null, null, 'c_knight'],
  hangawi: ['w_staff', null, null, 'c_mage'],
  seori: ['w_knife', null, null, 'c_rogue'],
  beomuri: ['w_axe', null, null, 'c_barb'],
  cheotnun: ['w_sword', null, null, 'c_knight'],
  morak: ['w_staff', null, null, 'c_mage'],
  doryeong: ['w_knife', null, null, 'c_rogue'],
  hangyeoul: ['w_axe', null, null, 'c_barb'],
  daegil: ['w_sword', null, null, 'c_knight'],
  bomnae: ['w_staff', null, null, 'c_mage'],
  poljjak: ['w_knife', null, null, 'c_rogue'],
  naran: ['w_axe', null, null, 'c_barb'],
  malgeum: ['w_sword', null, null, 'c_knight'],
  ujeon: ['w_staff', null, null, 'c_mage'],
  sobok: ['w_knife', null, null, 'c_rogue'],
  dorikkae: ['w_axe', null, null, 'c_barb'],
  deulnyeok: ['w_sword', null, null, 'c_knight'],
  baragi: ['w_staff', null, null, 'c_mage'],
  maru: ['w_knife', null, null, 'c_rogue'],
  sinae: ['w_axe', null, null, 'c_barb'],
  seondeul: ['w_sword', null, null, 'c_knight'],
  budeul: ['w_staff', null, null, 'c_mage'],
  songi: ['w_knife', null, null, 'c_rogue'],
  memil: ['w_axe', null, null, 'c_barb'],
};

/* ---------- 영웅 성장: 레벨 · 등급(★) · 기술 ---------- */
// 등급마다 최고 레벨이 있어요. 최고 레벨에서 승급하면 다음 등급으로.
export const STAR_MAX = 6;
export const STAR_COL = ['#9AA0A6', '#34C759', '#2F8CFF', '#AF52DE', '#FF9F0A', '#FF3B30'];
export const STAR_NAME = ['견습', '정예', '숙련', '영웅', '전설', '신화'];
export const lvCap = star => star * 5;
export const LV_CAP = lvCap(STAR_MAX);
export const xpNeed = lv => Math.round(50 + lv * lv * 11);
export const promoteCost = star => ({ ash: star * 60, stone: star * 3 });
// 기술 3개: 기본기(처음), 기술(Lv 2), 필살기(★2 승급)
export const SKILL_GATE = [{ lv: 1 }, { lv: 2 }, { star: 2 }];
export const gateText = (g) => g.star ? `★${g.star} 승급 때 풀림` : `Lv ${g.lv}에 풀림`;
export const skillOpen = (prog, i) => { const g = SKILL_GATE[i]; return g.star ? (prog.star || 1) >= g.star : (prog.lv || 1) >= g.lv; };
// 기술 갈래: 기술마다 뿌리 → 줄기 → 꽃 3단계, 단계마다 길 하나를 골라요 (Lv 4마다, 승급마다 1점)
export const BR_TIERS = ['뿌리', '줄기', '꽃'];
export const SK_MAX = 3;
export function branchOpts(s, tier){
  const o = [];
  const dmg = s.pow !== undefined && !s.heal;
  if(tier === 0){
    if(s.heal) o.push({ id: 'pow', name: '깊은 샘', icon: '💧', d: '회복 +6', m: { heal: 6 } });
    else if(dmg) o.push({ id: 'pow', name: '날 세우기', icon: '🗡️', d: '위력 +3', m: { pow: 3 } });
    if(s.target !== 'self' && (s.range[1] >= 2 || s.target === 'ally')) o.push({ id: 'range', name: '멀리 뻗기', icon: '🎯', d: '사거리 +1칸', m: { range: 1 } });
    const st = s.status && Object.keys(s.status).length;
    if(st) o.push({ id: 'ext', name: '오래 남기', icon: '⏳', d: '거는 상태 +1턴', m: { ext: 1 } });
    else if(s.swap) o.push({ id: 'ext', name: '깊은 표식', icon: '⏳', d: '바꾼 적 표식 +1턴', m: { ext: 1 } });
    else if(s.plant) o.push({ id: 'ext', name: '굵은 수정', icon: '💎', d: '빛 수정 +1라운드', m: { ext: 1 } });
    else if(s.wall) o.push({ id: 'ext', name: '두꺼운 얼음', icon: '🧊', d: '얼음벽 +1라운드', m: { ext: 1 } });
    else if(s.aurora) o.push({ id: 'ext', name: '긴 오로라', icon: '🌌', d: '수호 +1턴', m: { ext: 1 } });
    if(s.push || s.pull || s.vortex) o.push({ id: 'pushX', name: s.pull || s.vortex ? '더 세게 끌기' : '더 세게 밀기', icon: '💨', d: (s.pull || s.vortex ? '끌기' : '밀치기') + ' +1칸', m: { pushX: 1 } });
    if((s.gauge && s.gauge < 1000) || s.gaugeAll) o.push({ id: 'gaugeX', name: '북소리', icon: '🥁', d: '주는 턴 게이지 +15%', m: { gaugeX: 150 } });
    if(dmg && ['fire', 'bolt', 'frost', 'quake'].includes(s.el)) o.push({ id: 'elemX', name: '원소 심화', icon: '✨', d: '원소 피해 +25%', m: { elemX: 1 } });
  } else if(tier === 1){
    if(s.cd) o.push({ id: 'cd', name: '숨 고르기', icon: '🔁', d: '대기 턴 −1', m: { cd: 1 } });
    o.push({ id: 'echo', name: '메아리', icon: '〰️', d: '쓰고 나면 내 턴 게이지 +20%', m: { echo: 200 } });
    if(dmg) o.push({ id: 'pierce', name: '꿰뚫기', icon: '📌', d: '방어·방패 절반 무시', m: { pierce: 1 } });
    else if(s.heal) o.push({ id: 'ward', name: '보호막', icon: '🛡️', d: '회복한 아군 수호 1턴', m: { ward: 1 } });
  } else {
    if(dmg){ o.push({ id: 'chainX', name: '연계 불씨', icon: '🔗', d: '맞히면 연계 +1단 더', m: { chainX: 1 } }); o.push({ id: 'leech', name: '생명 흡수', icon: '❤️', d: '준 피해 30% 회복', m: { leech: 0.3 } }); }
    o.push({ id: 'haste', name: '바람 타기', icon: '🌬️', d: '쓰고 나면 내가 가속 1턴', m: { haste: 1 } });
    if(!dmg) o.push({ id: 'rally', name: '함성', icon: '📣', d: '주변 2칸 아군 턴 게이지 +10%', m: { rally: 100 } });
  }
  return o.slice(0, 3);
}
const brOf = (prog, sid) => ((prog.br || {})[sid]) || [];
export const branchPicked = brOf;
export const skillPoints = prog => Math.floor((prog.lv || 1) / 4) + ((prog.star || 1) - 1) - Object.values(prog.br || {}).reduce((a, b) => a + b.length, 0);
export const RESPEC_ASH = 30;
// 고른 갈래를 하나의 보정값으로
export function skillMod(prog, sid){
  const s = SKILLS[sid]; const m = {};
  brOf(prog, sid).forEach((bid, t) => { const op = branchOpts(s, t).find(x => x.id === bid); if(op) for(const k in op.m) m[k] = (m[k] || 0) + op.m[k]; });
  return m;
}
export const brText = (prog, sid) => brOf(prog, sid).map((bid, t) => (branchOpts(SKILLS[sid], t).find(x => x.id === bid) || {}).name).filter(Boolean).join(' → ');
export function heroStats(h, prog, gear){
  const lv = prog.lv || 1; const k = 1 + ((prog.star || 1) - 1) * 0.1;
  const st = { hp: Math.round((h.hp + (lv - 1) * 4) * k), atk: Math.round((h.atk + Math.floor((lv - 1) * 0.8)) * k), def: Math.round((h.def + Math.floor((lv - 1) / 3)) * k), spd: h.spd + Math.floor((lv - 1) / 2) + ((prog.star || 1) - 1) * 2, mov: h.mov, elem: 0, chainB: 0, backB: 0, healB: 0 };
  for(const it of gear) if(it){ const s = itemStats(it); for(const k in s) st[k] = (st[k] || 0) + s[k]; }
  const sb = setBonus(gear).stats; for(const k in sb) st[k] = (st[k] || 0) + sb[k];
  st.power = Math.round(st.hp + st.atk * 4 + st.def * 4 + st.spd * 0.6 + st.elem * 60 + st.chainB * 300 + st.backB * 40);
  return st;
}
export function heroSkills(h, prog){ return h.skills.filter((id, i) => skillOpen(prog, i)); }
// 전투에 넘길 보정값
export function battleMods(save){
  const m = {};
  for(const h of HEROES){
    const p = save.heroes[h.id]; if(!p) continue;
    const gear = gearOf(save, h.id); const st = heroStats(h, p, gear);
    const mods = {}; for(const sid of h.skills){ mods[sid] = skillMod(p, sid); }
    for(const it of gear) if(it && it.ex === h.id) for(const sid in EXCL[h.id].sk){ const em = EXCL[h.id].sk[sid]; mods[sid] = mods[sid] || {}; for(const k in em) mods[sid][k] = (mods[sid][k] || 0) + em[k]; }
    m[h.id] = { hp: st.hp - h.hp, atk: st.atk - h.atk, def: st.def - h.def, spd: st.spd - h.spd, elem: st.elem, chainB: st.chainB, backB: st.backB, healB: st.healB, skills: heroSkills(h, p), skMod: mods, star: p.star || 1, mov: st.mov - h.mov, regen: st.regen || 0, fireB: st.fireB || 0, startG: st.startG || 0 };
  }
  return m;
}
export const gearOf = (save, hid) => SLOTS.map(s => { const uid = (save.heroes[hid].eq || {})[s.id]; return uid ? save.bag.find(i => i.uid === uid) : null; });

/* ---------- 보상 ---------- */
export function rollLoot(map, starsGot, firstClear, rng = Math.random, ctx = {}){
  _rng = rng;
  const out = []; const n = 1 + (starsGot >= 2 ? 1 : 0) + (firstClear ? 1 : 0) + (map.boss ? 1 : 0);
  for(let i = 0; i < n; i++){
    const r = rng() * 100 + map.lv * 3 + starsGot * 4 + (map.boss ? 25 : 0);
    const tier = r > 128 ? 4 : r > 100 ? 3 : r > 72 ? 2 : r > 40 ? 1 : 0;
    const slot = pick(['weapon', 'weapon', 'off', 'head', 'cape', 'charm', 'charm']);
    const it = makeItem(pick(BASES[slot]).id, tier, map.lv);
    if(tier >= 2 && map.lv >= 3 && rng() < (tier >= 4 ? 0.25 : 0.35)) it.set = pick(Object.keys(SETS));
    out.push(it);
  }
  if(map.boss && firstClear && !out.some(i => i.tier === 4)) out[0] = makeItem(pick(BASES.weapon).id, 4, map.lv);
  // 전용 무기: 보스 첫 승리면 꼭, 전설이 나오면 가끔 — 원정대 중 아직 없는 영웅 것
  const need = (ctx.party || []).filter(id => EXCL[id] && !(ctx.owned || []).includes(id));
  if(need.length){
    const li = out.findIndex(i => i.tier === 4 && !i.set);
    if((map.boss && firstClear) || (li >= 0 && rng() < 0.35)){ const ex = makeExclusive(pick(need), map.lv); if(li >= 0) out[li] = ex; else out.push(ex); }
  }
  _rng = Math.random;
  return out;
}
export { SKILLS };
