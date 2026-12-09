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
export function itemName(it){ const b = baseOf(it.base); return `${it.tier === 4 ? LEGEND[it.slot] : PREFIX[it.tier]} ${b.name}`.trim() + (it.up ? ` +${it.up}` : ''); }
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
export function itemLines(it){ return Object.entries(itemStats(it)).filter(([, v]) => v).map(([k, v]) => statLine(k, (k === 'elem' || k === 'chainB' || k === 'backB') ? Math.round(v * 100) / 100 : v).replace('+-', '−')); }
export function itemPower(it){ const s = itemStats(it); return Math.round((s.atk || 0) * 4 + (s.def || 0) * 4 + (s.hp || 0) + (s.spd || 0) * 1.2 + (s.elem || 0) * 60 + (s.chainB || 0) * 300 + (s.backB || 0) * 40 + (s.healB || 0) * 2); }
export const canWear = (h, it) => { const b = baseOf(it.base); if(it.slot === 'weapon') return b.cls === h.wclass; if(it.slot === 'off') return b.cls === h.oclass; return true; };
export const upCost = it => Math.round((it.up + 1) * 12 * (1 + it.tier * 0.6));
export const MAX_UP = 5;

// 처음 장비: 영웅 원래 모습 그대로
export const STARTER = {
  harin: ['w_sword', 'o_round', 'h_helm', 'c_knight'],
  doyun: ['w_gaxe', null, 'h_fur', 'c_barb'],
  isol: ['w_staff', null, 'h_hat', 'c_mage'],
  seoha: ['w_knife', 'o_knife', null, 'c_rogue'],
  garam: ['w_cbow', null, null, 'c_rogue'],
  nuri: ['w_wand', 'o_book', 'h_hat', 'c_mage'],
  taeo: ['w_axe', 'o_wood', 'h_fur', 'c_barb'],
  raon: ['w_staff', 'o_book', null, 'c_mage'],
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
// 기술 강화 점수: Lv 4마다 1점, 승급마다 1점. 기술마다 최대 3단계
export const SK_MAX = 3;
export const skillPoints = prog => Math.floor((prog.lv || 1) / 4) + ((prog.star || 1) - 1) - Object.values(prog.sk || {}).reduce((a, n) => a + (n - 1), 0);
export const skLvText = (s, n) => n >= 3 ? '위력·대기 턴 강화 완료' : n === 2 ? `다음: 대기 턴 −1` : `다음: ${s.heal ? '회복 +4' : s.pow !== undefined ? '위력 +2' : '대기 턴 −1'}`;
export function heroStats(h, prog, gear){
  const lv = prog.lv || 1; const k = 1 + ((prog.star || 1) - 1) * 0.1;
  const st = { hp: Math.round((h.hp + (lv - 1) * 4) * k), atk: Math.round((h.atk + Math.floor((lv - 1) * 0.8)) * k), def: Math.round((h.def + Math.floor((lv - 1) / 3)) * k), spd: h.spd + Math.floor((lv - 1) / 2) + ((prog.star || 1) - 1) * 2, mov: h.mov, elem: 0, chainB: 0, backB: 0, healB: 0 };
  for(const it of gear) if(it){ const s = itemStats(it); for(const k in s) st[k] = (st[k] || 0) + s[k]; }
  st.power = Math.round(st.hp + st.atk * 4 + st.def * 4 + st.spd * 0.6 + st.elem * 60 + st.chainB * 300 + st.backB * 40);
  return st;
}
export function heroSkills(h, prog){ return h.skills.filter((id, i) => skillOpen(prog, i)); }
// 전투에 넘길 보정값
export function battleMods(save){
  const m = {};
  for(const h of HEROES){
    const p = save.heroes[h.id]; if(!p) continue;
    const st = heroStats(h, p, gearOf(save, h.id));
    m[h.id] = { hp: st.hp - h.hp, atk: st.atk - h.atk, def: st.def - h.def, spd: st.spd - h.spd, mov: 0, elem: st.elem, chainB: st.chainB, backB: st.backB, healB: st.healB, skills: heroSkills(h, p), skLv: Object.assign({}, p.sk || {}), star: p.star || 1 };
  }
  return m;
}
export const gearOf = (save, hid) => SLOTS.map(s => { const uid = (save.heroes[hid].eq || {})[s.id]; return uid ? save.bag.find(i => i.uid === uid) : null; });

/* ---------- 보상 ---------- */
export function rollLoot(map, starsGot, firstClear, rng = Math.random){
  _rng = rng;
  const out = []; const n = 1 + (starsGot >= 2 ? 1 : 0) + (firstClear ? 1 : 0) + (map.boss ? 1 : 0);
  for(let i = 0; i < n; i++){
    const r = rng() * 100 + map.lv * 3 + starsGot * 4 + (map.boss ? 25 : 0);
    const tier = r > 128 ? 4 : r > 100 ? 3 : r > 72 ? 2 : r > 40 ? 1 : 0;
    const slot = pick(['weapon', 'weapon', 'off', 'head', 'cape', 'charm', 'charm']);
    out.push(makeItem(pick(BASES[slot]).id, tier, map.lv));
  }
  if(map.boss && firstClear && !out.some(i => i.tier === 4)) out[0] = makeItem(pick(BASES.weapon).id, 4, map.lv);
  _rng = Math.random;
  return out;
}
export { SKILLS };
