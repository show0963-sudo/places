// 별조각 원정대: 전투, 영웅, 해골, 보스, 원정 흐름
import { E, THREE, initRenderer, loadAssets, makeCharacter, play, clipLen, flash, unflash, buildArena, Particles, Telegraphs, Floaters, screenToGround, worldToScreen, resize } from './engine.js';
import { HEROES, HERO_ORDER, ENEMIES, ISLANDS, ROOM_PLAN, BOSSES, BLESSINGS, FAMILIES, HEROUP_DESC, FORGE, ACH, TIPS } from './data.js';
import { initAudio, sfx, playMusic, setMusic, setSfx } from './audio.js';
import { UI, openModal, closeModal, toast, banner } from './ui.js';
import * as FX from './fx.js';

const $ = id => document.getElementById(id);
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const angDiff = (a, b) => { let d = (a - b) % TAU; if(d > Math.PI) d -= TAU; if(d < -Math.PI) d += TAU; return d; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

/* ---------- 저장 ---------- */
const SAVE_KEY = 'starshard.save.v1';
const defSave = () => ({ dust: 0, totalDust: 0, heroes: { knight: true }, hero: 'knight', forge: {}, ach: {}, stats: { kills: 0, elites: 0, barrels: 0, crits: 0, dodges: 0, skills: 0, forgeBuys: 0, runs: 0, sigDodge: 0 },
  best: { score: 0, tower: 0, island: 0, time: 0 }, cleared: { normal: false, hard: false }, unlocked: { tower: false }, settings: { music: true, sfx: true, low: null, shake: true, hints: true } });
let save = defSave();
try{ const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if(s) save = Object.assign(defSave(), s, { stats: Object.assign(defSave().stats, s.stats || {}), settings: Object.assign(defSave().settings, s.settings || {}), best: Object.assign(defSave().best, s.best || {}) }); }catch(e){}
export function persist(){ try{ localStorage.setItem(SAVE_KEY, JSON.stringify(save)); }catch(e){} }
export const G = { save, mode: 'loading', run: null, persist };

/* ---------- 입력 ---------- */
const input = { keys: new Set(), stick: { x: 0, z: 0, on: false }, atk: false, atkPress: false, atkRelease: false, dodge: false, skill: false, ult: false, aim: { on: false, dx: 0, dz: 0, len: 0 }, skillAim: null, mouse: null, mouseAim: false, touch: false };
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
input.touch = isTouch;

/* ---------- 상태 ---------- */
let P = null;              // 플레이어
let enemies = [], projs = [], hazards = [], pickups = [], lines = [], orbiters = [], timers = [];
let arena = null, parts = null, tele = null, floaters = null, portal = null, spirit = null, campChars = [];
let ambient = null, slashFlip = false, camFocus = null;
let hitstop = 0, slowmo = 0, clock = new THREE.Clock(), elapsed = 0;
let waveQueue = [], waveCd = 0, roomActive = false, roomCleared = false, bossRef = null;

/* ---------- 계산 ---------- */
function bl(id){ return G.run ? (G.run.bless[id] || 0) : 0; }
// 갈래별 서로 다른 축복 수, 세트 단계(0·3·5)
export function famCount(f, bless){ const b = bless || (G.run ? G.run.bless : {}); return BLESSINGS.filter(x => x.fam === f && b[x.id]).length; }
function setLv(f){ const n = famCount(f); return n >= 5 ? 5 : n >= 3 ? 3 : 0; }
function fg(id){ return save.forge[id] || 0; }
function recompute(){
  const r = G.run, h = HEROES[r.hero], st = r.stats || (r.stats = {});
  st.maxHp = Math.round(h.hp + fg('hp') * 8 + bl('hp') * 20 + (r.bonusHp || 0) + (setLv('guard') >= 5 ? 30 : 0));
  st.atk = h.atk * (1 + fg('atk') * 0.06 + bl('atk') * 0.15) * (setLv('blade') ? 1.1 : 1);
  st.rate = h.rate * (1 + bl('rate') * 0.12);
  st.spd = h.spd * (1 + fg('spd') * 0.04 + bl('spd') * 0.1 + (setLv('wind') ? 0.08 : 0));
  st.crit = (h.crit || 0.05) + fg('crit') * 0.03 + bl('crit') * 0.08;
  st.critD = 1.7 + bl('critd') * 0.35 + (setLv('blade') >= 5 ? 0.5 : 0);
  st.range = h.range * (1 + bl('reach') * 0.18);
  st.armor = Math.min(0.6, (h.armor || 0) + bl('armor') * 0.08 + (setLv('guard') ? 0.1 : 0));
  st.cdr = (r.hero === 'mage' ? 0.2 : 0) + bl('cdr') * 0.15 + (setLv('star') ? 0.1 : 0);
  st.dodgeCd = (h.dodgeCd || 0.85) * (1 - bl('dodgecd') * 0.2) * (setLv('wind') ? 0.85 : 1);
  st.magnet = 3.2 * (1 + bl('magnet') * 0.6);
  st.greed = 1 + bl('greed') * 0.3;
  if(P){ P.maxHp = st.maxHp; P.hp = Math.min(P.hp, P.maxHp); }
}

/* ---------- 업적 ---------- */
export function unlock(id){
  if(save.ach[id]) return; const a = ACH.find(x => x.id === id); if(!a) return;
  save.ach[id] = Date.now(); persist(); sfx.ach(); toast(`🏅 업적: ${a.name}`);
}
function statAdd(k, n = 1){
  save.stats[k] = (save.stats[k] || 0) + n; const v = save.stats[k];
  if(k === 'kills'){ if(v >= 1) unlock('first'); if(v >= 100) unlock('k100'); if(v >= 1000) unlock('k1000'); if(v >= 5000) unlock('k5000'); }
  if(k === 'elites' && v >= 50) unlock('elite50');
  if(k === 'priests' && v >= 20) unlock('priest20');
  if(k === 'barrels' && v >= 60) unlock('barrel');
  if(k === 'crits' && v >= 500) unlock('crit500');
  if(k === 'dodges' && v >= 100) unlock('dodge');
  if(k === 'skills' && v >= 300) unlock('skill');
  if(k === 'forgeBuys' && v >= 10) unlock('forge');
}

/* ---------- 플레이어 ---------- */
function makePlayer(heroId){
  const h = HEROES[heroId];
  const ch = makeCharacter(h.model, { hide: h.hide || [], tint: h.tint || null });
  E.scene.add(ch.obj);
  const p = { ch, hero: h, x: 0, z: 0, vx: 0, vz: 0, face: Math.PI, r: 0.6, hp: 1, maxHp: 1, state: 'idle', t: 0,
    combo: 0, comboT: 0, atkT: 0, atkHitDone: false, dodgeT: 0, dodgeCd: 0, skillCd: 0, skillT: 0, iframe: 0, invis: 0, nextCrit: false,
    hitCombo: 0, hitComboT: 0, atkCount: 0, shieldUp: false, dead: false, kx: 0, kz: 0, fireT: 0, whirlT: 0, ult: 0, ultLock: 0, guardT: 0, charge: 0, holdT: 0 };
  play(ch, 'Idle');
  return p;
}
function aimDir(range){
  // 마우스 조준 (PC)
  if(input.mouseAim && input.mouse){ const g = screenToGround(input.mouse.x, input.mouse.y); if(g){ const dx = g.x - P.x, dz = g.z - P.z; if(Math.hypot(dx, dz) > 0.3) return Math.atan2(dx, dz); } }
  // 가장 가까운 적 (움직이는 쪽 우선)
  let best = null, bs = 1e9; const mv = moveVec(); const mvA = Math.hypot(mv.x, mv.z) > 0.2 ? Math.atan2(mv.x, mv.z) : P.face;
  for(const e of enemies){ if(e.dead || e.state === 'spawn') continue; const d = dist(P, e); if(d > range) continue;
    const s = d + Math.abs(angDiff(Math.atan2(e.x - P.x, e.z - P.z), mvA)) * 2.2; if(s < bs){ bs = s; best = e; } }
  // 부술 상자는 바라보는 쪽(앞 60도)에 있을 때만 겨냥해요
  if(!best) for(const o of arena.obstacles){ if(!o.breakable || o.dead) continue; const d = dist(P, o); if(d < 3.2 && d < bs && Math.abs(angDiff(Math.atan2(o.x - P.x, o.z - P.z), mvA)) < 1.05){ bs = d; best = o; } }
  return best ? Math.atan2(best.x - P.x, best.z - P.z) : mvA;
}
function moveVec(){
  let x = 0, z = 0; const k = input.keys;
  if(k.has('KeyW') || k.has('ArrowUp')) z -= 1; if(k.has('KeyS') || k.has('ArrowDown')) z += 1;
  if(k.has('KeyA') || k.has('ArrowLeft')) x -= 1; if(k.has('KeyD') || k.has('ArrowRight')) x += 1;
  if(input.stick.on){ x = input.stick.x; z = input.stick.z; }
  const l = Math.hypot(x, z); if(l > 1){ x /= l; z /= l; }
  return { x, z };
}
function updatePlayer(dt){
  const p = P, st = G.run.stats, h = p.hero;
  if(p.dead){ p.ch.mixer.update(dt); return; }
  p.iframe = Math.max(0, p.iframe - dt); p.invis = Math.max(0, p.invis - dt); p.dodgeCd = Math.max(0, p.dodgeCd - dt); p.skillCd = Math.max(0, p.skillCd - dt); if(p.surgeT > 0) p.surgeT -= dt;
  if(p.hushT > 0){ p.hushT -= dt; if(Math.random() < dt * 8) parts.emit(p.x, 2.6, p.z, { n: 1, color: [0x8E8EF0, 0xC8C8FF], speed: 0.6, up: 1.2, life: 0.5 }); }
  p.comboT -= dt; if(p.comboT <= 0) p.combo = 0;
  p.hitComboT -= dt; if(p.hitComboT <= 0 && p.hitCombo){ p.hitCombo = 0; UI.combo(0); }
  const mv = moveVec(), moving = Math.hypot(mv.x, mv.z) > 0.15;
  if(p.hookPull){ const h = p.hookPull; h.t += dt / 0.22; const k = Math.min(1, h.t), q = 1 - (1 - k) * (1 - k); p.x = h.fx + (h.tx - h.fx) * q; p.z = h.fz + (h.tz - h.fz) * q; if(Math.random() < 0.6) parts.emit(p.x, 1, p.z, { n: 1, color: 0x3DD6C9, speed: 0.5, up: 0.2, life: 0.3, grav: 0 }); if(k >= 1){ p.hookPull = null; collideWorld(p); } }
  if(p.counterT > 0){ p.counterT -= dt; if(Math.random() < dt * 18) parts.emit(p.x + (Math.random() - .5) * 1.1, 0.4 + Math.random() * 1.4, p.z + (Math.random() - .5) * 1.1, { n: 1, color: [0xFF8A5C, 0xFFD27A], speed: 0.6, up: 1.2, life: 0.4 }); }
  if(bl('momentum')){ const was = (p.runT || 0) >= MOM_T; p.runT = moving ? (p.runT || 0) + dt : 0; const now = p.runT >= MOM_T; if(now && !was) FX.shock(p.x, p.z, 1.4, 0x4CD9A0, { dur: 0.25 });
    if(now && Math.random() < dt * 16) parts.emit(p.x - Math.sin(p.face || 0) * 0.6, 0.25, p.z - Math.cos(p.face || 0) * 0.6, { n: 1, color: [0x4CD9A0, 0xC8FFE6], speed: 0.4, up: 0.3, life: 0.35, grav: 0 }); }
  if(bl('poise')){ const was = (p.stillT || 0) >= POISE_T; p.stillT = moving || p.state === 'dodge' ? 0 : (p.stillT || 0) + dt; const now = p.stillT >= POISE_T;
    if(now && !was){ FX.shock(p.x, p.z, 1.6, 0xFFD23F, { dur: 0.3 }); }
    if(now && Math.random() < dt * 14){ const a = Math.random() * Math.PI * 2; parts.emit(p.x + Math.cos(a) * 0.9, 0.12, p.z + Math.sin(a) * 0.9, { n: 1, color: [0xFFD23F, 0xFFF3B0], speed: 0.1, up: 0.4, life: 0.45, grav: 0 }); } }
  if(bl('bone') && p.bones > 0 && Math.random() < dt * 10 * p.bones){ const a = performance.now() / 300 + Math.floor(Math.random() * p.bones) * Math.PI * 2 / p.bones; parts.emit(p.x + Math.cos(a) * 1.3, 1.1, p.z + Math.sin(a) * 1.3, { n: 1, color: [0xF4EEDF, 0xFFFFFF], speed: 0.2, up: 0.3, life: 0.35, size: 1.4 }); }
  if(bl('static')){ const was = p.static || 0; p.static = Math.min(1, was + Math.hypot(p.vx || 0, p.vz || 0) * dt / 16); if(was < 1 && p.static >= 1){ floaters.add(p.x, 2.6, p.z, '찌릿!', 'info'); sfx.zap(); }
    if(p.static >= 1 && Math.random() < dt * 16) parts.emit(p.x + (Math.random() - .5) * 1.2, 0.3 + Math.random() * 1.6, p.z + (Math.random() - .5) * 1.2, { n: 1, color: [0x9CE6FF, 0xFFFFFF, 0xFFE27A], speed: 3, up: 0.5, life: 0.18, grav: 0 }); }
  if(bl('mark')){ p.markCd = (p.markCd ?? 1.5) - dt; // 사냥 표식: 몇 초마다 가장 가까운 적에게 금빛 표식
    if(p.markCd <= 0 && !enemies.some(e => e.marked && !e.dead)){ let best = null, bd = MARK_R; for(const e of enemies){ if(e.dead || e.state === 'spawn') continue; const d = Math.hypot(e.x - p.x, e.z - p.z); if(d < bd){ bd = d; best = e; } }
      if(best){ best.marked = true; p.markCd = MARK_CD - 1.5 * (bl('mark') - 1); FX.shock(best.x, best.z, 1.6, 0xFFD23F, { dur: 0.3 }); parts.emit(best.x, 2.4, best.z, { n: 10, color: [0xFFD23F, 0xFFFFFF], speed: 3, up: 2, life: 0.45 }); } else p.markCd = 0.5; } }
  if(p.dashBuff > 0){ p.dashBuff -= dt; if(Math.random() < dt * 22) parts.emit(p.x + (Math.random() - .5) * 1.1, 0.3 + Math.random() * 1.4, p.z + (Math.random() - .5) * 1.1, { n: 1, color: [0xBFF5E0, 0xFFFFFF], speed: 2.5, up: 0.4, life: 0.3 }); }
  if(p.cloverT > 0){ p.cloverT -= dt; if(Math.random() < dt * 14) parts.emit(p.x + (Math.random() - .5) * 1.2, 0.4 + Math.random() * 1.6, p.z + (Math.random() - .5) * 1.2, { n: 1, color: [0x7BE495, 0xC8F7D0], speed: 0.5, up: 1.5, life: 0.6 }); }
  if(p.huntT > 0){ p.huntT -= dt; if(p.huntT <= 0) p.hunt = 0; else if(Math.random() < dt * 4 * p.hunt) parts.emit(p.x + (Math.random() - .5) * 1, 0.3 + Math.random() * 1.4, p.z + (Math.random() - .5) * 1, { n: 1, color: [0xFF5A5F, 0xFFB0A8], speed: 1, up: 1.5, life: 0.4 }); }
  if(p.webT > 0) p.webT -= dt;
  let speed = st.spd * (p.tailT > 0 ? 1.25 : 1) * (1 + 0.04 * (p.hunt || 0)) * (p.webT > 0 ? 0.45 : 1); if(p.tailT > 0){ p.tailT -= dt; if(Math.random() < 0.3) parts.emit(p.x, 0.3, p.z, { n: 1, color: [0xBFF5C8, 0x8FE3A8], speed: 1.5, up: 1, life: 0.5 }); }
  // 입력 처리
  p.ultLock = Math.max(0, p.ultLock - dt); p.guardT = Math.max(0, p.guardT - dt);
  const free = p.state === 'idle' || p.state === 'move';
  if(input.ult && (p.ult || 0) >= 100 && !(p.hushT > 0) && p.state !== 'dodge' && p.state !== 'skill'){ startUlt(); }
  else if(input.dodge && p.dodgeCd <= 0 && p.state !== 'dodge' && p.state !== 'skill'){ startDodge(mv); }
  else if(input.skill && p.skillCd <= 0 && !(p.hushT > 0) && p.state !== 'dodge' && p.state !== 'skill'){ startSkill(); }
  else if(input.atkPress && (free || (p.state === 'attack' && p.atkT <= 0.06))){ startAttack(); }
  // 길게 누르면 차지: 링이 다 차면 손을 뗄 때 강한 공격
  if(input.atk) p.holdT += dt;
  if(input.atk && p.holdT > 0.28 && (free || p.state === 'charge')){
    if(p.state !== 'charge'){ p.state = 'charge'; p.charge = 0; play(p.ch, 'Idle', { fade: 0.1 }); }
    const before = p.charge; p.charge = Math.min(1, p.charge + dt / 0.65);
    if(Math.random() < 0.35) parts.emit(p.x, 0.2, p.z, { n: 1, color: p.charge >= 1 ? 0xFFE27A : 0xFFFFFF, speed: 2, up: 1.6, life: 0.4 });
    if(before < 1 && p.charge >= 1){ sfx.magic(); parts.emit(p.x, 1, p.z, { n: 14, color: [0xFFE27A, 0xFFFFFF], speed: 4, up: 2, life: 0.4 }); }
  }
  if(input.atkRelease || (!input.atk && p.state === 'charge')){
    if(p.state === 'charge'){ if(p.charge >= 1) startHeavy(); else p.state = 'idle'; }
    p.holdT = 0; p.charge = 0;
  }
  input.dodge = false; input.skill = false; input.ult = false; input.atkPress = false; input.atkRelease = false; input.skillAim = null;

  if(p.windT > 0) p.windT -= dt;
  if(p.state === 'attack'){
    p.atkT -= dt * st.rate * ((p.windT || 0) > 0 ? 1.4 : 1); const c = p.curAtk;
    if(!p.atkHitDone && (c.t - p.atkT) >= c.hit){ p.atkHitDone = true; doAttackHit(c); }
    speed *= 0.35;
    if(p.atkT <= 0){ p.state = 'idle'; }
  } else if(p.state === 'dodge'){
    p.dodgeT -= dt; const s = 15;
    p.vx = Math.sin(p.face) * s; p.vz = Math.cos(p.face) * s;
    if(bl('fireroll')){ p.fireT -= dt; if(p.fireT <= 0){ p.fireT = 0.07; addHazard(p.x, p.z, 1.2, 2.4, 10 + 8 * bl('fireroll'), 'fire', 'p'); } }
    if(p.dodgeT <= 0){ p.state = 'idle'; p.vx *= 0.2; p.vz *= 0.2; if(setLv('wind') >= 5){ p.windT = 1.5; parts.emit(p.x, 0.8, p.z, { n: 10, color: 0x9AD7FF, speed: 4, up: 1.5 }); }
      if(bl('rollhit')){ areaHit(p.x, p.z, 3.2, 20 * bl('rollhit') + st.atk * 0.5, { push: 3, color: 0x9AD7FF }); parts.emit(p.x, 0.3, p.z, { n: 16, color: 0xCFE9FF, speed: 7, up: 1 }); } }
  } else if(p.state === 'skill'){
    updateSkill(dt);
  }
  if(p.state === 'charge'){ speed *= 0.45; p.face = lerpAngle(p.face, aimDir(p.hero.ranged ? 16 : 8), 1 - Math.pow(0.001, dt)); }
  if(p.state === 'idle' || p.state === 'move' || p.state === 'attack' || p.state === 'charge' || (p.state === 'skill' && p.skillMove)){
    const k = p.state === 'skill' ? 0.75 : 1;
    p.vx = mv.x * speed * k; p.vz = mv.z * speed * k;
    if(moving && p.state !== 'attack' && p.state !== 'charge' && !(p.state === 'skill' && p.skillLockFace)) p.face = lerpAngle(p.face, Math.atan2(mv.x, mv.z), 1 - Math.pow(0.0001, dt));
    if(p.state === 'idle' || p.state === 'move'){
      const ns = moving ? 'move' : 'idle';
      if(ns !== p.state || !p.ch.cur || p.animLock <= 0){ p.state = ns; }
      play(p.ch, moving ? 'Running_A' : 'Idle', { speed: moving ? clamp(speed / 6, 0.8, 1.4) : 1 });
    }
  }
  // 넉백
  p.x += (p.vx + p.kx) * dt; p.z += (p.vz + p.kz) * dt; p.kx *= Math.pow(0.002, dt); p.kz *= Math.pow(0.002, dt);
  collideWorld(p);
  p.ch.obj.position.set(p.x, 0, p.z); p.ch.obj.rotation.y = p.face;
  p.ch.mixer.update(dt);
  if(p.ch.flashT > 0){ p.ch.flashT -= dt; if(p.ch.flashT <= 0) unflash(p.ch); }
  // 투명(연막)
  const op = p.invis > 0 ? 0.35 : 1;
  if(p._op !== op){ p._op = op; p.ch.mats.forEach(m => { m.transparent = op < 1; m.opacity = op; }); }
  updateAimFx(p);
  // 줍기
  for(const it of pickups){ const d = dist(p, it); if(d < st.magnet || it.magnet){ it.magnet = true; } }
}
function lerpAngle(a, b, t){ return a + angDiff(b, a) * t; }

function startAttack(){
  const p = P, h = p.hero;
  const c = h.combo[p.combo % h.combo.length]; p.combo = (p.combo + 1) % h.combo.length; p.comboT = 0.9;
  p.face = aimDir(h.ranged ? 16 : 7);
  p.curAtk = c; p.atkT = c.t; p.atkHitDone = false; p.state = 'attack';
  play(p.ch, c.anim, { loop: false, restart: true, speed: G.run.stats.rate * (clipLen(c.anim) / c.t) * 0.9, fade: 0.06 });
  if(h.id === 'barbarian') sfx.heavy(); else if(h.id === 'mage') sfx.magic(); else if(h.id === 'hunter') sfx.shoot(); else sfx.swing();
}
function doAttackHit(c){
  const p = P, st = G.run.stats, h = p.hero;
  p.atkCount++;
  // 질풍 일격: 구른 직후 첫 공격이 세져요
  if(p.dashBuff > 0 && !c.heavy){ const lv = bl('dashstrike'); p.dashBuff = 0; c = { ...c, mult: (c.mult || 1) * (1.1 + 0.4 * lv) };
    const fx0 = p.x + Math.sin(p.face) * 1.6, fz0 = p.z + Math.cos(p.face) * 1.6; FX.shock(fx0, fz0, 1.6, 0xBFF5E0, { dur: 0.3 });
    for(let i = 1; i <= 4; i++) parts.emit(p.x + Math.sin(p.face) * i * 0.8, 1.0, p.z + Math.cos(p.face) * i * 0.8, { n: 3, color: [0xBFF5E0, 0xFFFFFF], speed: 3, up: 0.6, life: 0.3 });
    floaters.add(p.x, 2.6, p.z, '질풍!', 'crit'); statAdd('dashStrikes'); if((save.stats.dashStrikes || 0) >= 25) unlock('dash25'); }
  // 되받아치기: 맞은 뒤 2.5초 안의 첫 공격이 크게 들어가고 둘레를 밀쳐요
  if(p.counterT > 0){ const lv = bl('counter'); p.counterT = 0; c = { ...c, mult: (c.mult || 1) * (1.4 + 0.4 * lv) };
    FX.shock(p.x, p.z, 2.6, 0xFF8A5C, { dur: 0.35 }); areaHit(p.x, p.z, 2.6, Math.round(st.atk * 0.4 * lv), { noProc: true, push: 3 });
    floaters.add(p.x, 2.8, p.z, '되받아치기!', 'crit'); statAdd('counters'); if((save.stats.counters || 0) >= 20) unlock('counter20'); }
  // 정전기: 움직여 모은 전기가 가득 차면 이번 공격이 번개로 튀어요
  if(p.static >= 1 && bl('static')){ const lv = bl('static'); p.static = 0; const n = chainLightning(p.x, p.z, 2 + lv, Math.round(12 + st.atk * (0.7 + 0.35 * lv)));
    FX.shock(p.x, p.z, 1.4, 0x9CE6FF, { dur: 0.25 }); if(n){ statAdd('staticZaps', n); if((save.stats.staticZaps || 0) >= 40) unlock('static40'); floaters.add(p.x, 2.8, p.z, '정전기 ×' + n, 'crit'); } }
  const third = p.atkCount % 3 === 0;
  if(c.heavy){ heavyHit(); }
  else if(h.id === 'hunter'){
    const n = c.spread || 1;
    for(let i = 0; i < n; i++) shoot(p.x, p.z, p.face + (i - (n - 1) / 2) * 0.2, { team: 'p', speed: 26, dmg: st.atk * c.mult, r: 0.4, kind: 'arrow', life: 0.65, pierce: 1 + (bl('heroup') ? 1 : 0) });
    if(n > 1) parts.emit(p.x + Math.sin(p.face), 1.1, p.z + Math.cos(p.face), { n: 6, color: [0xFFE27A, 0xFFFFFF], speed: 4, up: 1, life: 0.3 });
  } else if(h.ranged){
    shoot(p.x, p.z, p.face, { team: 'p', speed: 22, dmg: st.atk * c.mult, r: 0.45, kind: 'bolt', life: 0.8, pierce: bl('heroup') ? 1 : 0 });
  } else if(c.throw){
    for(let i = 0; i < c.throw; i++) shoot(p.x, p.z, p.face + (i - (c.throw - 1) / 2) * 0.22, { team: 'p', speed: 20, dmg: st.atk * 0.9, r: 0.4, kind: 'dagger', life: 0.55, pierce: 1 });
    sfx.shoot();
  } else {
    const hitAny = meleeArc(p.x, p.z, p.face, st.range, h.arc, st.atk * c.mult, { push: c.push || 0.9 });
    // 칼자국 효과
    slashFx(p.x, p.z, p.face, st.range, h.arc, h.id === 'barbarian' ? 0xFFC59A : 0xD6ECFF);
    if(hitAny && c.mult > 1.3){ hitstop = 0.06; shake(0.25); }
    if(bl('echo') && Math.random() < 0.2 * bl('echo')){ const f0 = p.face, mult = 0.4 + 0.2 * bl('echo'); later(0.22, () => { if(p.dead) return; meleeArc(p.x, p.z, f0, st.range * 1.1, h.arc, st.atk * c.mult * mult, { push: 0.5 }); slashFx(p.x, p.z, f0, st.range * 1.1, h.arc, 0xB49CFF); sfx.swing(); }); }
  }
  if(bl('spark') && Math.random() < 0.2 * bl('spark') + 0.0){ shoot(p.x, p.z, p.face + (Math.random() - 0.5) * 0.4, { team: 'p', speed: 16, dmg: st.atk * 0.6, r: 0.35, kind: 'star', life: 0.9 }); }
  if(bl('chain') && third){ chainLightning(p.x, p.z, 3 + bl('chain') - 1, 18 * bl('chain') + st.atk * 0.5); }
}
function meleeArc(x, z, face, range, arc, dmg, opt = {}){
  let any = false; const half = arc / 2 * Math.PI / 180;
  for(const e of enemies){
    if(e.dead || e.state === 'spawn') continue; const d = Math.hypot(e.x - x, e.z - z);
    if(d > range + e.r) continue; const a = Math.atan2(e.x - x, e.z - z);
    if(arc < 360 && Math.abs(angDiff(a, face)) > half && d > e.r + 0.6) continue;
    damageEnemy(e, dmg, { fx: x, fz: z, push: opt.push, stun: opt.stun, melee: true }); any = true;
  }
  for(const o of arena.obstacles){ if(!o.breakable || o.dead) continue; const d = Math.hypot(o.x - x, o.z - z); if(d > range + o.r) continue; const a = Math.atan2(o.x - x, o.z - z); if(Math.abs(angDiff(a, face)) > half && d > 1.2) continue; breakObstacle(o); }
  return any;
}
function areaHit(x, z, r, dmg, opt = {}){
  for(const e of enemies){ if(e.dead || e.state === 'spawn') continue; if(Math.hypot(e.x - x, e.z - z) <= r + e.r) damageEnemy(e, dmg, { fx: x, fz: z, push: opt.push || 1, noProc: opt.noProc, stun: opt.stun, burn: opt.burn }); }
  for(const o of arena.obstacles){ if(o.breakable && !o.dead && Math.hypot(o.x - x, o.z - z) <= r + o.r) breakObstacle(o); }
}

function startDodge(mv){
  const p = P; const moving = Math.hypot(mv.x, mv.z) > 0.15;
  if(moving) p.face = Math.atan2(mv.x, mv.z);
  p.state = 'dodge'; p.dodgeT = 0.32; p.iframe = 0.38; p.dodgeCd = G.run.stats.dodgeCd;
  play(p.ch, 'Dodge_Forward', { loop: false, restart: true, speed: clipLen('Dodge_Forward') / 0.36, fade: 0.05 });
  sfx.roll(); parts.emit(p.x, 0.2, p.z, { n: 8, color: 0xE8E3D6, speed: 2, up: 1.2, life: 0.5 });
  if(bl('dashstrike')) p.dashBuff = 1.6 + 0.32;
  if(bl('gust')){ const gx = p.x, gz = p.z, lv = bl('gust'), R = 2.4 + lv * 0.4, dmg = G.run.stats.atk * (0.5 + 0.35 * lv);
    later(0.15, () => { if(!G.run || p.dead) return; FX.shock(gx, gz, R, 0xBFF5E0, { dur: 0.4 }); parts.emit(gx, 0.6, gz, { n: 18, color: [0xBFF5E0, 0xFFFFFF], speed: 6, up: 2.5, life: 0.5 });
      let n = 0; for(const e of enemies){ if(e.dead || e.state === 'spawn') continue; if(Math.hypot(e.x - gx, e.z - gz) <= R + e.r){ damageEnemy(e, dmg, { fx: gx, fz: gz, push: 2.2, noProc: true }); n++; } }
      if(n){ statAdd('gustHits', n); if(save.stats.gustHits >= 30) unlock('gust30'); } }); }
}

/* ---------- 차지 공격 ---------- */
function startHeavy(){
  const p = P, h = p.hero, c = h.combo[h.combo.length - 1];
  p.face = aimDir(h.ranged ? 16 : 8);
  p.curAtk = Object.assign({}, c, { t: Math.max(0.5, c.t), hit: Math.min(c.hit + 0.04, 0.3), heavy: true });
  p.atkT = p.curAtk.t; p.atkHitDone = false; p.state = 'attack'; p.combo = 0;
  play(p.ch, c.anim, { loop: false, restart: true, speed: clipLen(c.anim) / p.curAtk.t, fade: 0.05 });
  sfx.heavy();
}
function heavyHit(){
  const p = P, st = G.run.stats, h = p.hero;
  if(h.id === 'hunter'){
    for(let i = 0; i < 7; i++) shoot(p.x, p.z, p.face + (i - 3) * 0.09, { team: 'p', speed: 30, dmg: st.atk * 1.7, r: 0.5, kind: 'arrow', life: 0.7, pierce: 3, big: true });
    sfx.shoot(); ringFx(p.x, p.z, 2, 0xFFD27A); shake(0.15);
  } else if(h.ranged){
    shoot(p.x, p.z, p.face, { team: 'p', speed: 24, dmg: st.atk * 3.2, r: 0.9, kind: 'star', life: 1.1, pierce: 99 });
    const pr = projs[projs.length - 1]; if(pr) pr.mesh.scale.setScalar(0.75);
    sfx.magic(); ringFx(p.x, p.z, 2.2, 0xB49CFF);
  } else if(h.id === 'rogue'){
    for(let i = 0; i < 7; i++) shoot(p.x, p.z, p.face + (i - 3) * 0.16, { team: 'p', speed: 22, dmg: st.atk * 1.5, r: 0.45, kind: 'dagger', life: 0.6, pierce: 2 });
    sfx.shoot();
  } else {
    const range = st.range * 1.45, arc = h.id === 'barbarian' ? 360 : 220;
    const hitAny = meleeArc(p.x, p.z, p.face, range, arc, st.atk * 2.8, { push: 3, stun: 0.6 });
    slashFx(p.x, p.z, p.face, range, Math.min(arc, 300), 0xFFE27A);
    ringFx(p.x, p.z, range, h.id === 'barbarian' ? 0xFFB07A : 0x9CC8FF);
    parts.emit(p.x, 0.4, p.z, { n: 22, color: [0xFFE27A, 0xFFFFFF, 0xE8DCC8], speed: 8, up: 2, life: 0.5 });
    FX.scorch(p.x + Math.sin(p.face) * 1.6, p.z + Math.cos(p.face) * 1.6, range * 0.7);
    if(hitAny){ hitstop = 0.09; shake(0.4); sfx.boom(); }
  }
}

/* ---------- 필살기: 때리면 차오르는 게이지 ---------- */
function startUlt(){
  const p = P, h = p.hero, st = G.run.stats;
  p.ult = 0; p.ultLock = 2.6; p.iframe = Math.max(p.iframe, 1.2); p.state = 'idle'; p.charge = 0;
  banner(h.ult ? h.ult.name : '필살기', '', 1.0); sfx.legend(); hitstop = 0.08; shake(0.35);
  statAdd('skills');
  if(h.id === 'knight'){
    play(p.ch, 'Cheer', { loop: false, restart: true, speed: 1.4 });
    [0, 0.12, 0.24].forEach((t, i) => later(t, () => { ringFx(p.x, p.z, 3 + i * 2, 0xFFD23F); }));
    FX.pillar(p.x, p.z, 2.4, 9, 0xFFD23F, { dur: 0.9 }); FX.burst(p.x, 1.4, p.z, 0xFFE27A, 6, 0.35);
    areaHit(p.x, p.z, 6.5, st.atk * 3, { push: 4, stun: 2.2, noUlt: true });
    p.guardT = 5; floaters.add(p.x, 2.8, p.z, '보루 5초', 'info');
    parts.emit(p.x, 1, p.z, { n: 50, color: [0xFFE27A, 0x9CC8FF, 0xFFFFFF], speed: 9, up: 4, life: 1 });
    sfx.boom();
  } else if(h.id === 'barbarian'){
    p.face = aimDir(12); const fx = p.x, fz = p.z, f = p.face;
    play(p.ch, '2H_Melee_Attack_Chop', { loop: false, restart: true, speed: 1.2 });
    for(let i = 0; i < 5; i++) later(0.12 + i * 0.11, () => {
      const d = 2.2 + i * 2.4, x = fx + Math.sin(f) * d, z = fz + Math.cos(f) * d;
      areaHit(x, z, 2.8, st.atk * 3.4, { push: 3, stun: 0.8, noUlt: true });
      ringFx(x, z, 2.8, 0xFFB07A); FX.scorch(x, z, 2.6); FX.burst(x, 0.8, z, 0xFFB07A, 3.2, 0.2); parts.emit(x, 0.3, z, { n: 18, color: [0xC9B79C, 0xFFB07A, 0xE8DCC8], speed: 7, up: 5, life: 0.7, size: 1.4 });
      shake(0.25); sfx.boom();
    });
  } else if(h.id === 'mage'){
    play(p.ch, 'Spellcast_Summon', { loop: false, restart: true });
    meteorTargets(7).forEach((t, i) => later(i * 0.14, () => {
      tele.circle(t.x, t.z, 4, 0.5, { color: 0xFFD23F, onDone: () => meteorHit(t.x, t.z) });
      dropFx(t.x, t.z, 0.5, 0xFFE27A);
    }));
  } else if(h.id === 'rogue'){
    p.invis = 1.8;
    const list = enemies.filter(e => !e.dead && e.state !== 'spawn' && dist(e, p) < 14).sort((a, b) => dist(a, p) - dist(b, p)).slice(0, 6);
    list.forEach((e, i) => later(0.08 + i * 0.12, () => {
      if(e.dead) return;
      const a = Math.atan2(e.x - p.x, e.z - p.z);
      parts.emit(p.x, 0.8, p.z, { n: 10, color: [0x5B5F6B, 0xA9B0BC], speed: 3, up: 1, life: 0.4 }); FX.glow(p.x, 1, p.z, 0x8A6BFF, 2.4, 0.3);
      p.x = e.x - Math.sin(a) * (e.r + 0.9); p.z = e.z - Math.cos(a) * (e.r + 0.9); p.face = a;
      p.nextCrit = true; damageEnemy(e, st.atk * 3.2, { fx: p.x, fz: p.z, push: 1.5, stun: 0.6, noUlt: true, melee: true });
      slashFx(p.x, p.z, a, 2.6, 160, 0xCFEFFF); play(p.ch, i % 2 ? 'Dualwield_Melee_Attack_Stab' : 'Dualwield_Melee_Attack_Slice', { loop: false, restart: true, speed: 1.8 });
      sfx.swing(); hitstop = 0.04;
    }));
    if(!list.length) floaters.add(p.x, 2.6, p.z, '근처에 적이 없어요', 'info');
  } else if(h.id === 'hunter'){
    play(p.ch, '1H_Ranged_Shoot', { loop: false, restart: true, speed: 0.8 });
    for(let i = 0; i < 8; i++) later(0.15 + i * 0.16, () => { const t = meteorTargets(1)[0]; if(!t) return; tele.circle(t.x, t.z, 2.8, 0.3, { color: 0xFFB13B, onDone: () => arrowRain(t.x, t.z, 2.8, st.atk * 2.6) }); });
  }
}
function arrowRain(x, z, r, dmg){
  areaHit(x, z, r, dmg, { push: 0.8, stun: 0.3, noUlt: true });
  for(let k = 0; k < 7; k++){ const a = Math.random() * Math.PI * 2, d = Math.random() * r * 0.8; FX.pillar(x + Math.sin(a) * d, z + Math.cos(a) * d, 0.12, 4, 0xFFE2A8, { dur: 0.25 }); }
  parts.emit(x, 0.3, z, { n: 14, color: [0xC9B79C, 0xFFE2A8, 0xFFFFFF], speed: 5, up: 3, life: 0.5 }); ringFx(x, z, r, 0xFFB13B); shake(0.12); sfx.shoot();
}

/* ---------- 조준 표시: 터치로 기술 단추를 끌 때 바닥에 보여요 ---------- */
let aimFx = null;
function makeAimFx(){
  const g = new THREE.Group();
  const m = (o) => new THREE.MeshBasicMaterial(Object.assign({ color: 0x4C8DFF, transparent: true, opacity: 0.35, depthWrite: false, fog: false }, o));
  const bar = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), m());
  const head = new THREE.Mesh(new THREE.CircleGeometry(1, 3).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), m({ opacity: 0.6 }));
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), m({ opacity: 0.22 }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2), m({ opacity: 0.85 }));
  const reach = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 64).rotateX(-Math.PI / 2), m({ opacity: 0.3, color: 0xFFFFFF }));
  g.add(bar, head, disc, ring, reach); g.renderOrder = 3; g.visible = false; E.scene.add(g);
  return { g, bar, head, disc, ring, reach };
}
function updateAimFx(p){
  const a = input.aim;
  if(!aimFx) aimFx = makeAimFx();
  const show = a.on && a.len > 14 && !p.dead;
  aimFx.g.visible = show; if(!show) return;
  const id = p.hero.id, ang = Math.atan2(a.dx, a.dz), cool = p.skillCd > 0;
  [aimFx.bar, aimFx.head, aimFx.disc, aimFx.ring].forEach(o => o.material.color.setHex(cool ? 0x9A9DA5 : 0x4C8DFF));
  aimFx.g.position.set(p.x, 0.08, p.z);
  const line = id === 'knight' || id === 'rogue';
  aimFx.bar.visible = aimFx.head.visible = line; aimFx.disc.visible = aimFx.ring.visible = !line; aimFx.reach.visible = id === 'mage' || id === 'hunter';
  if(line){
    const len = id === 'knight' ? 21 * 0.36 * (bl('heroup') ? 1.4 : 1) : 26 * 0.24;
    aimFx.bar.scale.set(1.4, 1, len); aimFx.bar.rotation.y = ang;
    aimFx.head.scale.setScalar(0.9); aimFx.head.position.set(Math.sin(ang) * len, 0, Math.cos(ang) * len); aimFx.head.rotation.y = ang;
  } else if(id === 'mage' || id === 'hunter'){
    const d = aimDist(a.len); const r = id === 'hunter' ? 3.2 * (bl('heroup') ? 1.3 : 1) : 4;
    aimFx.disc.scale.setScalar(r); aimFx.ring.scale.setScalar(r);
    aimFx.disc.position.set(Math.sin(ang) * d, 0, Math.cos(ang) * d); aimFx.ring.position.copy(aimFx.disc.position);
    aimFx.reach.scale.setScalar(14);
  } else {
    const r = 3.2 * (1 + bl('reach') * 0.18); aimFx.disc.scale.setScalar(r); aimFx.ring.scale.setScalar(r); aimFx.disc.position.set(0, 0, 0); aimFx.ring.position.set(0, 0, 0);
  }
}
const aimDist = len => clamp(len / 80 * 14, 3, 14);

/* ---------- 영웅 기술 ---------- */
function startSkill(){
  const p = P, h = p.hero, st = G.run.stats, up = bl('heroup');
  p.skillCd = h.skill.cd * (1 - st.cdr); statAdd('skills'); G.run.skills++;
  if(bl('surge')){ p.surgeT = SURGE_T; statAdd('surges'); floaters.add(p.x, 3.2, p.z, '🌠 여운', 'info'); }
  sfx.skill(); p.state = 'skill'; p.skillMove = false; p.skillLockFace = false;
  const aim = input.skillAim;
  if(h.id === 'knight'){
    p.face = aim ? aim.ang : aimDir(9); p.skillT = 0.36 * (up ? 1.4 : 1); p.iframe = p.skillT + 0.1; p.skillHit = new Set();
    play(p.ch, 'Block', { loop: true, restart: true, fade: 0.05 });
  } else if(h.id === 'barbarian'){
    p.skillT = 2.6 + (up ? 1.2 : 0); p.skillMove = true; p.skillLockFace = true; p.whirlT = 0;
    play(p.ch, '2H_Melee_Attack_Spinning', { loop: true, restart: true, speed: 1.3 });
  } else if(h.id === 'mage'){
    p.skillT = 0.55; play(p.ch, 'Spellcast_Summon', { loop: false, restart: true, speed: clipLen('Spellcast_Summon') / 0.7 });
    let targets = meteorTargets(up ? 3 : 1);
    let pt = null;
    if(aim) pt = { x: p.x + Math.sin(aim.ang) * aim.d, z: p.z + Math.cos(aim.ang) * aim.d };
    else if(input.mouseAim && input.mouse && !input.touch){ const g = screenToGround(input.mouse.x, input.mouse.y); if(g) pt = { x: g.x, z: g.z }; }
    if(pt){ const dd = Math.hypot(pt.x - p.x, pt.z - p.z), mx = 14; if(dd > mx){ pt.x = p.x + (pt.x - p.x) / dd * mx; pt.z = p.z + (pt.z - p.z) / dd * mx; } targets = [pt, ...targets.slice(1)]; }
    targets.forEach((t, i) => later(i * 0.18, () => {
      tele.circle(t.x, t.z, 4, 0.65, { color: 0x7A5CFF, onDone: () => meteorHit(t.x, t.z) });
      dropFx(t.x, t.z, 0.65, 0xB49CFF);
    }));
  } else if(h.id === 'rogue'){
    const mv = moveVec(); const a = aim ? aim.ang : input.mouseAim && !input.touch ? aimDir(12) : Math.hypot(mv.x, mv.z) > 0.2 ? Math.atan2(mv.x, mv.z) : p.face;
    p.face = a; p.skillT = 0.24; p.iframe = 0.5; p.invis = 1.6; p.nextCrit = true;
    parts.emit(p.x, 0.6, p.z, { n: 30, color: [0xC9CED8, 0xE7EAF0, 0xA9B0BC], speed: 4, up: 2, life: 0.9, size: 2.2, grav: -1 });
    if(up) addHazard(p.x, p.z, 3, 3.2, st.atk * 0.9, 'poison', 'p');
    play(p.ch, 'Dodge_Forward', { loop: false, restart: true, speed: 1.6 });
    enemies.forEach(e => { if(e.state === 'wind' && !e.boss){ e.state = 'cool'; e.t = 0.6; } });
  } else if(h.id === 'hunter'){
    p.skillT = 0.4; play(p.ch, 'Throw', { loop: false, restart: true, speed: clipLen('Throw') / 0.45 });
    let pt = null;
    if(aim) pt = { x: p.x + Math.sin(aim.ang) * aim.d, z: p.z + Math.cos(aim.ang) * aim.d };
    else if(input.mouseAim && input.mouse && !input.touch){ const g = screenToGround(input.mouse.x, input.mouse.y); if(g) pt = { x: g.x, z: g.z }; }
    if(!pt) pt = meteorTargets(1)[0];
    { const dd = Math.hypot(pt.x - p.x, pt.z - p.z), mx = 14; if(dd > mx){ pt.x = p.x + (pt.x - p.x) / dd * mx; pt.z = p.z + (pt.z - p.z) / dd * mx; } }
    const R = 3.2 * (up ? 1.3 : 1), spots = up ? [pt, { x: pt.x + 3, z: pt.z + 1.5 }] : [pt];
    spots.forEach((t, i) => later(i * 0.2, () => { tele.circle(t.x, t.z, R, 0.45, { color: 0x8A5A2B, onDone: () => snareHit(t.x, t.z, R) }); dropFx(t.x, t.z, 0.45, 0xC9A27A); }));
  }
}
function snareHit(x, z, r){
  const st = G.run.stats; let n = 0;
  for(const e of enemies){ if(e.dead || e.state === 'spawn') continue; if(Math.hypot(e.x - x, e.z - z) <= r + e.r){ damageEnemy(e, st.atk * 1.8, { fx: x, fz: z, push: 0, stun: e.boss ? 0.4 : 1.6 }); if(!e.boss){ e.vx = e.vz = 0; } n++; } }
  ringFx(x, z, r, 0xC9A27A); FX.shock(x, z, r, 0xE8C79C, { dur: 0.4 }); parts.emit(x, 0.4, z, { n: 20, color: [0x8A5A2B, 0xC9A27A, 0xFFE2A8], speed: 6, up: 2, life: 0.6 }); sfx.boom(); shake(0.2);
  if(n >= 4){ save.stats.snare4 = (save.stats.snare4 || 0) + 1; unlock('snare4'); }
}
function updateSkill(dt){
  const p = P, h = p.hero, st = G.run.stats, up = bl('heroup');
  p.skillT -= dt;
  if(h.id === 'knight'){
    const s = 21; p.vx = Math.sin(p.face) * s; p.vz = Math.cos(p.face) * s;
    for(const e of enemies){ if(e.dead || p.skillHit.has(e) || e.state === 'spawn') continue; if(dist(p, e) < 1.6 + e.r){ p.skillHit.add(e); damageEnemy(e, st.atk * 2.2, { fx: p.x, fz: p.z, push: 4, stun: 1.3 }); shake(0.2); } }
    for(const o of arena.obstacles) if(o.breakable && !o.dead && dist(p, o) < 1.8) breakObstacle(o);
    parts.emit(p.x, 0.3, p.z, { n: 2, color: 0xBFD9FF, speed: 1, up: 1, life: 0.4 }); if(Math.random() < 0.5) FX.glow(p.x, 1, p.z, 0x6FA8FF, 2.2, 0.25);
    if(p.skillT <= 0){ p.state = 'idle'; p.vx = p.vz = 0; if(up){ areaHit(p.x, p.z, 3.6, st.atk * 1.6, { push: 3, stun: 0.8 }); ringFx(p.x, p.z, 3.6, 0x9CC8FF); shake(0.3); sfx.boom(); } }
  } else if(h.id === 'barbarian'){
    p.whirlT -= dt; p.face += dt * 14;
    if(p.whirlT <= 0){ p.whirlT = 0.24; sfx.swing(); FX.slash(p.x, p.z, p.face, 3.2 * (1 + bl('reach') * 0.18), 300, 0xFFC59A, { tilt: 0.12, dur: 0.24 });
      areaHit(p.x, p.z, 3.2 * (1 + bl('reach') * 0.18), st.atk * 0.55, { push: 0.6 });
      parts.emit(p.x, 0.8, p.z, { n: 6, color: 0xFFD2A8, speed: 7, up: 0.5, life: 0.3 });
      if(up) enemies.forEach(e => { if(!e.dead && !e.boss && dist(p, e) < 7){ const d = dist(p, e) || 1; e.kx -= (e.x - p.x) / d * 4; e.kz -= (e.z - p.z) / d * 4; } });
    }
    if(p.skillT <= 0) p.state = 'idle';
  } else if(h.id === 'mage' || h.id === 'hunter'){
    p.vx = p.vz = 0; if(p.skillT <= 0) p.state = 'idle';
  } else if(h.id === 'rogue'){
    const s = 26; p.vx = Math.sin(p.face) * s; p.vz = Math.cos(p.face) * s;
    if(p.skillT <= 0){ p.state = 'idle'; p.vx = p.vz = 0; }
  }
}
function meteorTargets(n){
  const out = []; const alive = enemies.filter(e => !e.dead && e.state !== 'spawn');
  if(!alive.length){ const a = aimDir(10); out.push({ x: P.x + Math.sin(a) * 6, z: P.z + Math.cos(a) * 6 }); }
  else {
    let best = alive[0], bc = -1;
    for(const e of alive){ const c = alive.filter(o => dist(o, e) < 4).length - dist(e, P) * 0.02; if(c > bc){ bc = c; best = e; } }
    out.push({ x: best.x, z: best.z });
    const rest = alive.filter(e => e !== best).sort((a, b) => dist(a, P) - dist(b, P));
    for(let i = 0; out.length < n && i < rest.length; i++) if(out.every(o => dist(o, rest[i]) > 3.5)) out.push({ x: rest[i].x, z: rest[i].z });
  }
  while(out.length < n){ const a = Math.random() * TAU; out.push({ x: P.x + Math.cos(a) * 6, z: P.z + Math.sin(a) * 6 }); }
  return out;
}
function meteorHit(x, z){
  areaHit(x, z, 4, G.run.stats.atk * 5, { push: 3, burn: 3 });
  parts.emit(x, 0.5, z, { n: 40, color: [0xFFE27A, 0xB49CFF, 0xFFFFFF, 0xFF9EDB], speed: 10, up: 6, life: 0.9, size: 1.6 });
  ringFx(x, z, 4, 0xB49CFF); FX.pillar(x, z, 2.2, 7, 0xB49CFF, { dur: 0.5 }); FX.burst(x, 1.2, z, 0xFFE27A, 5, 0.25); FX.scorch(x, z, 3.2); shake(0.45); hitstop = 0.05; sfx.boom();
}

/* ---------- 적 ---------- */
function scaleFor(){
  const r = G.run;
  if(r.diff === 'tower'){ const f = r.floor; return { hp: 1 + f * 0.2 + Math.pow(f, 1.35) * 0.04, dmg: 1 + f * 0.07 }; }
  const hard = r.diff === 'hard';
  return { hp: (1 + r.island * 0.42 + r.room * 0.06) * (hard ? 1.6 : 1), dmg: (1 + r.island * 0.17) * (hard ? 1.4 : 1) };
}
// 정예 특성: 2섬(탑 5층)부터 정예마다 하나씩 붙어요. 머리 위 이름표와 고리 색으로 알려 줘요
const AFFIX = {
  swift: { name: '질주', ic: '💨', col: 0x5AC8FA, css: '#2B9BD8', tip: '질주 정예는 빠르게 달려와요. 구르기를 아껴 두세요' },
  thorns: { name: '가시', ic: '🌵', col: 0xFF9500, css: '#E07B00', tip: '가시 정예를 가까이서 때리면 가시가 튀어요. 기술이나 원거리로 상대해요' },
  split: { name: '분열', ic: '🧬', col: 0x34C759, css: '#1E9E46', tip: '분열 정예는 쓰러지면 둘로 갈라져요' },
  frenzy: { name: '분노', ic: '🔥', col: 0xFF3B30, css: '#D92D22', tip: '분노 정예는 체력이 절반 아래면 빨라져요. 한 번에 몰아쳐요' }
};
function affixTag(a){
  const c = document.createElement('canvas'); c.width = 256; c.height = 72; const g = c.getContext('2d');
  g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.roundRect(4, 8, 248, 56, 28); g.fill();
  g.lineWidth = 5; g.strokeStyle = a.css; g.stroke();
  g.fillStyle = a.css; g.font = '700 34px Pretendard, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(a.ic + ' ' + a.name, 128, 38);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })); sp.scale.set(2.7, 0.76, 1); sp.position.y = 2.9; sp.renderOrder = 6; return sp;
}
function rollAffix(){
  const r = G.run; if(!r) return null;
  if(r.diff === 'tower' ? r.floor < 4 : r.island < 1) return null;
  const k = Object.keys(AFFIX); return k[Math.floor(Math.random() * k.length)];
}
function spawnEnemy(type, x, z, { elite = false, affix } = {}){
  const d = ENEMIES[type], sc = scaleFor();
  const ch = makeCharacter(d.model, { weapon: d.weapon, shield: d.shield, eye: elite ? 0xFFD23F : d.eye, tint: elite ? 0xFFF1C2 : d.tint || null });
  const props = addFoeProps(ch, d);
  const s = elite ? 1.35 : 1; ch.obj.scale.setScalar(s);
  E.scene.add(ch.obj);
  const e = { ch, def: d, type, x, z, vx: 0, vz: 0, kx: 0, kz: 0, face: Math.atan2(P.x - x, P.z - z), r: d.r * s, hp: d.hp * sc.hp * (elite ? 3.2 : 1), maxHp: 0, dmg: d.dmg * sc.dmg * (elite ? 1.35 : 1),
    spd: d.spd * (elite ? 1.08 : 1) * (0.92 + Math.random() * 0.16) * (curse('haste') ? 1.25 : 1), state: 'spawn', t: 1.0, cd: 0.6 + Math.random(), elite, poison: 0, poisonDps: 0, burn: 0, freeze: 0, stun: 0, hitBy: new Map(), strafe: Math.random() < 0.5 ? 1 : -1, ward: 0, props };
  e.maxHp = e.hp;
  firstMeet(type);
  play(ch, 'Spawn_Ground_Skeletons', { loop: false, speed: clipLen('Spawn_Ground_Skeletons') / 1.0 });
  parts.emit(x, 0.2, z, { n: 14, color: [0xC9B79C, 0xE8DCC8], speed: 3, up: 3, life: 0.7 });
  if(elite){ const ring = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.25, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xFFC83D, transparent: true, opacity: 0.7, depthWrite: false })); ring.position.y = 0.05; ch.obj.add(ring); e.ring = ring; }
  if(elite && affix === undefined) affix = rollAffix();
  if(elite && affix && AFFIX[affix]){
    const a = AFFIX[affix]; e.affix = affix; e.ring.material.color.setHex(a.col);
    e.tag = affixTag(a); e.tag.scale.multiplyScalar(1 / s); e.tag.position.y = 2.9 / s; ch.obj.add(e.tag);
    if(affix === 'swift'){ e.spd *= 1.4; e.cdK = 1.25; }
    if(!save.seenAffix) save.seenAffix = {};
    if(!save.seenAffix[affix]){ save.seenAffix[affix] = 1; persist(); later(1.1, () => toast(a.ic + ' ' + a.tip)); }
  }
  sfx.spawn();
  enemies.push(e); return e;
}
// 새 적 소품: 폭탄 해골은 등에 둥근 폭탄과 불붙는 심지, 사제는 머리 위 초록 등불
function addFoeProps(ch, d){
  const o = {};
  if(d.bomb){
    const bomb = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 14), new THREE.MeshStandardMaterial({ color: 0x2A2A33, roughness: 0.35, metalness: 0.3 }));
    bomb.position.set(0, 1.1, -0.45); ch.obj.add(bomb);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 6, 20), new THREE.MeshStandardMaterial({ color: 0xFFB13B, roughness: 0.4 })); band.rotation.x = Math.PI / 2; bomb.add(band);
    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 6), new THREE.MeshStandardMaterial({ color: 0x8A6A4A })); fuse.position.set(0, 0.6, 0); bomb.add(fuse);
    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xFFD23F })); spark.position.set(0, 0.8, 0); bomb.add(spark);
    o.bomb = bomb; o.spark = spark;
  }
  if(d.priest){
    const lamp = new THREE.Group();
    const glass = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshStandardMaterial({ color: 0xC8FFB0, emissive: 0x6CFF4A, emissiveIntensity: 1.6, transparent: true, opacity: 0.9 }));
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.42, 24), new THREE.MeshBasicMaterial({ color: 0x8CFF6A, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }));
    lamp.add(glass, halo); lamp.position.set(0, 2.35, 0); ch.obj.add(lamp); o.lamp = lamp; o.glass = glass;
  }
  const ward = new THREE.Mesh(new THREE.SphereGeometry(1.05, 20, 14), new THREE.MeshBasicMaterial({ color: 0x8CFF6A, transparent: true, opacity: 0.16, depthWrite: false }));
  ward.position.y = 1; ward.visible = false; ch.obj.add(ward); o.ward = ward;
  return o;
}
const THIEF_STEAL = 15, THIEF_T = 9, THIEF_BACK = 2; // 동전 도둑: 15개 훔쳐 9초 달아나요, 잡으면 두 배
const FOE_INTRO = { bull: '🎯 과녁 해골: 멈춰 서서 "과녁 안으로!" 외치며 제 둘레에 분홍 띠(가운데가 빈 도넛)를 그려요. 2.2초 뒤 그 띠 안에 서 있으면 피하고, 띠 안쪽 빈 곳(너무 가까움)이나 띠 바깥(16 안)이면 맞아요 · 손짓 해골과 달리 바짝 붙어도 안 돼요', vane: '🧭 풍향계 해골: 멈춰 서서 "바람 따라!" 외치며 내 발밑에 노란 화살을 그려요. 2.2초 뒤 그 화살이 가리키는 쪽으로 달리고 있으면 바람을 타고 피해요 · 서 있거나 다른 쪽으로 달리면(구르기도) 맞아요', ferry: '⛴️ 건너편 해골: 멈춰 서서 "건너가!" 외치며 아레나 가운데를 가르는 선을 긋고 제 쪽 절반을 청록으로 칠해요. 2.4초 뒤 그 절반 위에 있으면 맞아요 · 가운데 선 너머 반대쪽 절반으로 건너가면 피해요', huddle: '🫂 외톨이 해골: 멈춰 서서 "혼자는 싫어!" 외치며 내 발밑에 보라 고리를 걸어요. 2.2초 뒤 다른 해골 곁(가까이)에 붙어 있으면 무리에 섞여 숨어요 · 혼자 떨어져 있으면 맞아요', brave: '🔥 맞불 해골: 멈춰 서서 내 발밑에 빨간 고리를 걸고 "덤벼!" 외쳐요. 1.8초 뒤 그 해골 쪽으로 달려들고 있으면 버텨요 · 서 있거나 물러나거나 옆으로 비키면 맞아요', tide: '🌊 밀물 해골: 멈춰 서서 아레나 가운데에 넓은 파란 물을 깔아요. 2.4초 뒤 밀물이 차오를 때 물 위에 있으면 한 번 맞아요 · 가장자리 마른 땅으로 피해요', hungry: '🍖 배고픈 해골: 멈춰 서서 "배고파!" 하고 외치면 내 발밑에 주황 고리가 생겨요. 3초 안에 아무 적이나 하나 쓰러뜨려 주면 배불러 잠잠해지고, 못 하면 한 번 맞아요 · 약한 적부터 노려요', peeker: '🙈 숨바꼭질 해골: 멈춰 서서 나에게 분홍 눈길을 그어요. 2.4초 뒤 눈길이 쏘아질 때 다른 적이 그 사이를 가리고 있으면 안전해요 · 다른 해골 뒤로 숨어요', signpost: '🪧 이정표 해골: 멈춰 서서 내 곁 어딘가에 주황 표지를 꽂아요. 2.4초 안에 그 표지 안으로 달려가 닿아야 해요 · 못 닿으면 한 대 맞아요', circler: '🌀 맴돌이 해골: 멈춰 서서 나를 중심 삼은 청록 고리로 묶어요. 2.4초 안에 해골 둘레를 빙 돌아(90° 넘게) 고리를 풀어야 해요 · 가만히 있거나 곧장 다가가고 물러서기만 하면 맞아요', shade: '🏮 그늘 해골: 멈춰 서서 앞쪽으로 커다란 등불을 들어 올려요. 2.2초 뒤 번쩍 비추면 둘레가 다 환해져 아파요 · 해골 등 뒤에 드리운 보라 그늘(5 안, 뒤쪽 120°)로 돌아 들어가 숨어요', gauntlet: '🧤 도전 해골: 장갑을 던지듯 내 발밑에 붉은 고리를 걸어요. 2초 뒤 "덤벼라!" 외칠 때 그 해골 쪽을 마주 보고 있어야(앞 70° 안) 버텨요 · 등을 돌리면 맞아요. 석화 해골의 반대(때리면 저절로 해골 쪽을 봐요)', cymbal: '🥁 심벌즈 해골: 내 발밑에 파란 고리를 걸고 점점 조여요. 고리가 다 조여 챙! 하고 부딪히는 그 순간 구르고 있어야 피해요 · 너무 일찍 구르면 소용없어요', beckon: '🫴 손짓 해골: 멈춰 서서 제 둘레에 금빛 원을 그리고 손짓해요. 2.2초 뒤 그 원 밖에 있으면 아파요 · 멀리 피하지 말고 오히려 해골 곁으로 뛰어들어요', gorgon: '🗿 석화 해골: 내 발밑에 회녹색 눈 고리를 걸어요. 2초 뒤 번쩍 노려볼 때 내가 그 해골 쪽을 보고 있으면(앞 70° 안) 굳어 아파요 · 고리가 붙으면 해골에게 등을 돌리고 걸어요(때리면 저절로 해골 쪽을 봐요)', truce: '🏳️ 휴전 해골: 흰 깃발을 들고 내 발밑에 빨간 휴전 고리를 걸어요. 2.2초 동안 어떤 해골이든 한 대라도 때리면 휴전을 깬 벌로 맞아요 · 고리가 붙으면 공격을 멈추고 피하기만 해요', warden: '👁️ 감시 해골: 내 발밑에 파란 눈 고리를 걸어요. 2초 동안 지켜보는 사이 1.5 넘게 움직이면(구르기 포함) 번쩍 맞아요 · 고리가 붙으면 그 자리에 꼼짝 말고 서 있어요', shackler: '⛓️ 족쇄 해골: 내 발목에 회색 족쇄를 채워요. 2.4초 동안 구르면 사슬이 홱 당겨져 아파요 · 족쇄가 풀릴 때까지 구르지 말고 걸어서 피해요', hexer: '🟣 저주 해골: 내 발밑에 보라 저주 고리를 걸어요. 3초 안에 그 해골을 한 대라도 때리면 저주가 풀리고, 못 때리면 크게 터져요 · 고리가 붙으면 바로 달려가 때려요', goader: '🪢 채찍 해골: 내 발밑에 주황 채찍 고리를 걸어요. 2.4초 동안 0.45초 넘게 멈춰 서면 채찍이 내리쳐요 · 고리가 붙으면 쉬지 말고 계속 움직여요(구르기도 돼요)', noose: '⭕ 올가미 해골: 내 자리에 붉은 고리를 씌우고 1초 뒤부터 고리를 가운데로 조여요. 고리가 지나가는 자리에 있으면 맞으니, 예고가 뜨면 곧장 고리 밖으로 뛰쳐나가요(구르기로 넘어도 돼요)', raker: '🌾 갈퀴 해골: 내 자리를 지나는 연두 줄 셋을 나란히 긋고 땅을 긁어요. 곧바로 줄 사이를 한 번 더 긁으니, 첫 줄은 사이 틈에 서서 피하고 두 번째엔 첫 줄 자리로 옮겨요', toller: '🔔 종지기 해골: 큰 금빛 원을 그리고 종을 울리면 원 안 전체에 종소리가 퍼져요. 원이 넓어 달아나기 어려우니, 내 둘레에 생긴 초록 고요 원 셋 중 하나로 들어가 숨어요', anchor: '⚓ 닻 해골: 내 자리에 남색 동그라미를 그리고 닻을 던져요. 닻이 박히면 해골 쪽으로 사슬이 끌려오니, 닻을 피할 땐 해골 쪽이 아니라 옆으로 비켜요', lobber: '🪨 투석 해골: 노란 동그라미 셋을 내 자리와 내가 달려가는 앞쪽에 차례로 그려요. 돌은 순서대로 떨어지니 달리던 방향을 확 꺾거나 멈췄다 옆으로 비켜요', javelin: '🔱 투창 해골: 하늘색 긴 띠를 따라 창을 던져요. 창은 띠 끝에 꽂히고 1초 뒤 그 자리가 둥글게 터져요. 띠 밖으로 비킨 뒤 꽂힌 자리에서도 멀어져요', roller: '🪨 바위 굴림 해골: 도끼로 큰 바위를 내 쪽으로 쳐서 굴려 보내요. 갈색 긴 띠가 보이면 띠 밖으로 옆으로 비켜요. 맞으면 아프고 뒤로 밀려나요', wisp: '🔵 도깨비불 해골: 지팡이 끝에 하늘색 도깨비불을 띄워 4초 동안 나를 느릿느릿 쫓게 해요. 닿으면 아파요. 계속 달려 따돌리거나 구르기로 뚫고 지나가면 터져 사라져요', fissure: '🪓 균열 해골: 도끼로 땅을 찍으면 해골 앞에서부터 내 쪽으로 땅이 차례로 터져 나가요. 멀리 있을수록 늦게 터지니, 줄 옆으로 비켜요', gale: '💨 돌풍 해골: 지팡이 앞으로 넓은 하늘색 띠를 그리면 곧 그 띠를 따라 돌풍이 불어 나를 멀리 날려 보내요. 띠가 넓으니 옆으로 크게 비켜요. 뒤에 함정이나 다른 해골이 있으면 더 위험해요',  tempest: '🌀 폭풍눈 해골: 둘레에 커다란 청록 원과 작은 초록 원을 그리면 곧 큰 원 안을 폭풍이 휩쓸어요. 멀리 달아나기엔 넓으니 오히려 해골 바로 곁 초록 원(폭풍의 눈)으로 파고들어요', ringblade: '⚙️ 칼날 고리 해골: 몸 둘레로 뼈 칼날 셋이 늘 돌아요. 하늘색 원을 그리면 칼날 고리가 크게 펼쳐졌다 돌아오니 원 밖으로 물러났다가, 고리가 다시 줄어들 때 파고들어요', fanbow: '🏹 부채 화살 해골: 거리를 두고 초록 줄 다섯 개를 부채꼴로 그린 뒤 화살 다섯 발을 한꺼번에 쏴요. 줄 사이 틈에 서거나, 옆으로 크게 돌아 부채 밖으로 나가요', crosser: '✝️ 십자 칼날 해골: 제자리에서 보라 + 모양 칼날을 휘두르고, 곧바로 비스듬한 X 모양으로 한 번 더 휘둘러요. 두 칼날 사이 틈으로 비키거나 멀리 떨어지세요', flamer: '🔥 불길 해골: 주황 줄로 길을 그린 뒤 그 줄을 따라 쏜살같이 돌진하며 불길 자국을 남겨요. 줄에서 옆으로 비키고, 3초 동안 남는 불길 자국은 밟지 말아요', pinball: '🔵 핀볼 해골: 하늘색 줄로 겨눈 뒤 구슬을 쏴요. 구슬은 아레나 벽에 세 번까지 튕겨 다시 날아오니, 벽 쪽에 붙어 서지 말고 튕기는 길을 보고 비켜요', beacon: '🗼 등대 해골: 가까이 와서 노란 줄을 그린 뒤 긴 빛줄기를 반 바퀴 휘둘러요. 줄 반대쪽으로 돌아 들어가거나, 빛이 지나갈 때 구르기로 넘어요', comet: '☄️ 별똥 해골: 멀리서 노란 원을 그린 뒤 내 자리에 별똥 세 개를 차례로 떨어뜨려요. 노란 원이 생기면 계속 움직여 피해요', ripple: '🪓 땅울림 해골: 가까이 다가와 주황 원을 그린 뒤 도끼로 땅을 쿵! 찍어요. 둘레로 퍼지는 충격파 고리에 닿으면 아파요. 고리가 지나갈 때 구르거나 원 밖으로 멀리 물러나요', leech: '🩸 흡혈 사슬 해골: 붉은 원을 그린 뒤 나에게 빨간 사슬을 이어요. 사슬이 이어진 3초 동안 조금씩 체력을 빨아 자기를 고쳐요. 구르거나 9 넘게 멀리 달아나면 사슬이 끊겨요', vortex: '🌪️ 회오리 해골: 내 자리에 청록 원을 그리고 3초 동안 회오리를 일으켜 나를 가운데로 끌어당겨요. 가운데 소용돌이에 닿으면 아파요. 바깥쪽으로 걸어 버티거나, 구르는 동안은 끌려가지 않아요. 해골을 쓰러뜨리면 회오리가 멎어요', hush: '🔇 침묵 해골: 내 발밑에 남보라 원을 그려요. 1초쯤 뒤 원 안에 있으면 3초 동안 기술과 필살기를 못 써요. 원이 보이면 바로 걸어 나가거나 굴러요', aimer: '🎯 조준 해골: 멀리서 빨간 줄로 나를 따라 겨누다가, 줄이 멈추면 곧 아주 빠른 화살을 쏴요. 줄이 멈춘 순간 옆으로 비키거나 굴러요', mirage: '🪞 환영 해골: 분홍 원을 그린 뒤 자기 모습 둘을 더 만들고 셋이 자리를 섞어요. 진짜만 분홍 구슬을 쏘고, 환영은 한 대에 사라져요. 진짜를 쓰러뜨리면 환영도 함께 사라져요', jailer: '⛓️ 감옥 해골: 주황 원을 그리고 내 둘레에 4초 동안 창살 감옥을 세워요. 창살에 부딪히면 아프고 튕겨 나와요. 구르기로 빠져나가거나, 해골을 쓰러뜨리면 창살이 무너져요', warper: '🌀 순간이동 해골: 거리를 두고 돌다 내 등 뒤에 보라 원을 그려요. 0.8초 뒤 그 자리로 순간이동해 내리치니 원 밖으로 비켜요. 원을 그리는 동안 쓰러뜨리면 주문이 끊겨요', pylon: '⚡ 번개 기둥 해골: 노란 원을 그리고 번개 기둥을 세운 뒤, 기둥과 자기 사이에 번개 줄을 이은 채 내 둘레를 돌아요. 줄에 닿으면 찌릿! 구르기로 넘거나, 해골을 쓰러뜨려 전원을 끊어요', splitter: '🦴 쪼개지는 뼈 해골: 쓰러뜨리면 보라빛으로 갈라져 작은 뼈 조각 해골 둘이 튀어나와요. 4초 안에 둘 다 쓰러뜨리면 깔끔!', thief: '🪙 동전 도둑 해골: 재빨리 다가와 동전을 훔쳐 달아나요. 금빛 반짝이를 흘리며 도망칠 때 9초 안에 쓰러뜨리면 훔친 동전을 두 배로 되찾아요', frost: '❄️ 서리 고리 해골: 멀찍이 돌다 하늘색 원을 그리고 둥글게 퍼지는 서리 고리를 쏴요. 고리에 맞으면 잠깐 느려져요. 고리가 닿는 순간 구르면 뚫고 지나가요', raiser: '💀 뼈 일으키는 해골: 멀찍이 돌며 하늘색 원을 그리고 꼬마 해골 둘을 불러내요. 부른 해골을 쓰러뜨리면 불려 나온 해골도 함께 무너져요', miner: '💣 지뢰 해골: 멀찍이 돌며 발밑에 뼈 지뢰를 깔아요. 지뢰를 밟으면 빨간 원이 생기니 0.5초 안에 빠져나가요. 해골을 먼저 쓰러뜨리면 지뢰가 더 늘지 않아요', boomer: '🪃 부메랑 해골: 파란 띠를 따라 부메랑을 던져요. 부메랑은 갔다가 해골에게 되돌아오니 두 번 피해요. 별빛 거울로 되돌리면 던진 해골이 맞아요', drummer: '🥁 북 치는 해골: 뒤에 숨어 빨간 원을 그리며 북을 쳐요. 원 안 해골들이 3.5초 동안 빨라지고 공격도 잦아져요. 북을 치기 전에 먼저 쓰러뜨려요', webber: '🕸️ 거미줄 해골: 보라 원이 내 발밑에 깔리면 그물이 떨어져요. 원 밖으로 비키면 피하고, 걸리면 끈적한 거미줄 위에서 발이 느려져요. 거미줄 위에서 구르면 찢어져요', charger: '🐂 돌진 뿔 해골: 주황 띠가 길게 깔리면 그 줄을 따라 힘껏 돌진해요. 옆으로 비키거나 구르면 피하고, 바위나 벽 앞으로 유인하면 쿵 부딪혀 오래 어지러워해요', seer: '☄️ 별똥 점성 해골: 지팡이를 들면 별똥 네 개가 차례로 내가 있던 자리에 떨어져요. 노란 원이 보이면 멈추지 말고 계속 움직여요. 주문 중에 쓰러뜨리면 끊겨요', hooker: '🪝 갈고리 해골: 청록 띠가 보이면 갈고리를 던져 끌어당겨요. 띠 밖으로 비키거나 구르면 피해요. 던진 뒤엔 잠깐 빈틈이 생겨요', spinner: '🌀 팽이 도끼 해골: 분홍 원이 보이면 도끼를 휘두르며 빙글빙글 쫓아와요. 멀리 피했다가, 돌다 지쳐 어지러울 때 때려요', digger: '⛏️ 굴착 해골: 땅속으로 파고들어 발밑에서 솟구쳐요. 흙이 들썩이는 갈색 원이 보이면 비켜요. 솟아오른 뒤가 기회예요', bomber: '💣 폭탄 해골: 가까이 오면 심지에 불을 붙여요. 붉은 원 밖으로 굴러요. 무리 속에서 쓰러뜨리면 동료를 날려요', priest: '🏮 등불 사제 해골: 주변 해골을 고치고 초록 보호막을 씌워요. 먼저 쓰러뜨려요' };
const CHARGE_LEN = 12, CHARGE_SPD = 17;
function firstMeet(type){ if(!FOE_INTRO[type]) return; save.seenFoe = save.seenFoe || {}; if(save.seenFoe[type]) return; save.seenFoe[type] = 1; persist(); later(1.2, () => toast(FOE_INTRO[type])); }
// 갈고리: 띠 안에 있으면 끌려와 맞아요. 띠 밖이나 구르는 중이면 피해요. 던진 뒤엔 1.2초 빈틈
function hookThrow(e){
  const a = e.aim, L = e.def.reach + 1, rx = P.x - e.x, rz = P.z - e.z, along = rx * Math.sin(a) + rz * Math.cos(a), perp = Math.abs(rx * Math.cos(a) - rz * Math.sin(a));
  const inLine = along > 0 && along < L + P.r && perp < 0.55 + P.r * 0.6 && !P.dead, hit = inLine && !(P.iframe > 0);
  const end = hit ? along : L; for(let i = 1; i <= 10; i++){ const k = i / 10 * end; parts.emit(e.x + Math.sin(a) * k, 1.0, e.z + Math.cos(a) * k, { n: 1, color: [0x3DD6C9, 0xC8F5EF, 0x8A8F99], speed: 0.6, up: 0.4, life: 0.35, grav: 0 }); }
  sfx.dash ? sfx.dash() : sfx.warn();
  if(hit){ const tx = e.x + Math.sin(a) * 1.7, tz = e.z + Math.cos(a) * 1.7; P.hookPull = { fx: P.x, fz: P.z, tx, tz, t: 0 }; hurtPlayer(e.dmg, e); P.kx = 0; P.kz = 0; floaters.add(P.x, 2.6, P.z, '끌려가요!', 'crit'); FX.shock(P.x, P.z, 1.2, 0x3DD6C9, { dur: 0.3 }); shake(0.18); }
  else if(Math.hypot(P.x - e.x, P.z - e.z) < 13 && !P.dead){ statAdd('hookDodge'); if((save.stats.hookDodge || 0) >= 10) unlock('hook10'); floaters.add(P.x, 2.6, P.z, '비켰어요!', 'heal'); }
  e.state = 'cool'; e.t = 1.2; e.stunVuln = true; later(1.2, () => { e.stunVuln = false; }); play(e.ch, 'Hit_B', { loop: false, restart: true, speed: 0.5 });
}
// 거미줄: 내 자리에 보라 원 → 그물이 떨어져 6초 동안 끈적한 거미줄이 깔려요. 위에선 느려지고, 구르면 찢어요
const OVERFLOW_R = 6;
const BOOM_LEN = 9, BOOM_SPD = 13, BOOM_OUT = 0.7; // 부메랑 해골
const DRUM_R = 7, DRUM_T = 3.5, DRUM_SPD = 1.45;
let webTex = null;
function webTexture(){ if(webTex) return webTex; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.translate(128, 128); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 3;
  for(let i = 0; i < 10; i++){ const a = i / 10 * Math.PI * 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 124, Math.sin(a) * 124); g.stroke(); }
  for(let r = 22; r < 124; r += 20){ g.beginPath(); for(let i = 0; i <= 10; i++){ const a = i / 10 * Math.PI * 2, rr = r * (i % 2 ? .92 : 1); i ? g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.stroke(); }
  webTex = new THREE.CanvasTexture(c); return webTex; }
// 지뢰 해골: 멀찍이 맴돌며 발밑에 뼈 지뢰를 깔아요. 밟으면 빨간 원 0.5초 뒤 쾅, 그 사이 빠져나가면 피해요
const MINE_CD = 3.4, MINE_MAX = 3, MINE_LIFE = 14, MINE_ARM = 0.8, MINE_TRIG = 1.1, MINE_R = 1.9, MINE_WARN = 0.5;
let mineTex = null;
function mineTexture(){ if(mineTex) return mineTex; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.translate(64, 64);
  g.fillStyle = '#4A4E5A'; for(let i = 0; i < 8; i++){ const a = i / 8 * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a - .18) * 40, Math.sin(a - .18) * 40); g.lineTo(Math.cos(a) * 62, Math.sin(a) * 62); g.lineTo(Math.cos(a + .18) * 40, Math.sin(a + .18) * 40); g.fill(); }
  g.beginPath(); g.arc(0, 0, 44, 0, Math.PI * 2); g.fill(); g.fillStyle = '#E8E2D4'; g.beginPath(); g.arc(0, -4, 22, 0, Math.PI * 2); g.fill(); g.fillRect(-12, 10, 24, 12);
  g.fillStyle = '#FF3B30'; g.beginPath(); g.arc(-8, -6, 6, 0, Math.PI * 2); g.arc(8, -6, 6, 0, Math.PI * 2); g.fill(); mineTex = new THREE.CanvasTexture(c); mineTex.colorSpace = THREE.SRGBColorSpace; return mineTex; }
// 뼈 일으키기: 양옆에 꼬마 해골 둘(체력 60%)을 불러요. 부른 해골이 쓰러지면 불려 나온 해골도 함께 무너져요
const RAISE_MAX = 3, RAISE_N = 2;
const FROST_R = 10, FROST_T = 1.5, FROST_SLOW = 1.4;
const CAGE_R = 5.5, CAGE_T = 4, CAGE_HIT_CD = 0.6; // 감옥 해골: 내 둘레 반지름 5.5 창살 4초
function buildCage(e){
  if(e.dead || roomCleared || !G.run) return; e.caged = true; const x = P.x, z = P.z;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(CAGE_R, 0.07, 6, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xFF8A3D, fog: false })); ring.position.set(x, 1.5, z); E.scene.add(ring);
  const postGeo = new THREE.CylinderGeometry(0.07, 0.07, 1.6, 6), postMat = new THREE.MeshBasicMaterial({ color: 0xC9A27A, fog: false });
  for(let i = 0; i < 16; i++){ const a = i / 16 * TAU, p = new THREE.Mesh(postGeo, postMat); p.position.set(Math.sin(a) * CAGE_R, -0.7, Math.cos(a) * CAGE_R); ring.add(p); }
  hazards.push({ x, z, r: CAGE_R, t: CAGE_T, max: CAGE_T, dps: 0, kind: 'cage', team: 'e', mesh: ring, owner: e, dmg: e.dmg, hitCd: 0, out: false });
  FX.shock(x, z, CAGE_R, 0xFF8A3D, { dur: 0.4 }); sfx.boom(); shake(0.15); floaters.add(x, 3, z, '철컹!', 'info');
}
function cageUp(e){ return hazards.some(h => h.kind === 'cage' && h.owner === e && h.t > 0 && !h.out); }
const SCOPE_LOCK = 0.35, SCOPE_W = 0.8, SCOPE_K = 1.4; // 조준 해골: 빨간 줄이 나를 따라오다 마지막 0.35초 멈추고, 줄 안이면 피해 ×1.4
function scopeShot(e){ const len = e.def.reach + 2, ax = e.x, az = e.z, bx = ax + Math.sin(e.aim) * len, bz = az + Math.cos(e.aim) * len;
  for(let i = 0; i < 14; i++){ const k = i / 13; parts.emit(ax + (bx - ax) * k, 1.3, az + (bz - az) * k, { n: 2, color: [0xFF2D55, 0xFFFFFF], speed: 1.5, up: 0.5, life: 0.35 }); }
  sfx.hit && sfx.hit(true); play(e.ch, '1H_Ranged_Shoot', { loop: false, restart: true, speed: 1.4 });
  const dl = segDist(P.x, P.z, ax, az, bx, bz);
  if(dl < SCOPE_W / 2 + P.r * 0.6 && !(P.iframe > 0)){ hurtPlayer(Math.round(e.dmg * SCOPE_K), e); statAdd('aimHits'); }
  else if(!P.dead && dl < 4){ statAdd('aimDodge'); if((save.stats.aimDodge || 0) >= 15) unlock('aimDodge15'); floaters.add(P.x, 2.8, P.z, '빗나감!', 'info'); } }
const WARP_R = 2.2, WARP_BEHIND = 2.0, WARP_K = 1.2; // 순간이동 해골: 내 등 뒤 2칸에 반지름 2.2 보라 원, 피해 ×1.2
const CR_LEN = 10, CR_W = 1.1, CR_GAP = 0.55; // 십자 칼날 해골: + 칼날(길이 10, 폭 1.1) → 0.55초 뒤 X 칼날
function crossLines(e, a0){ const L = []; for(let i = 0; i < 4; i++){ const a = a0 + i * Math.PI / 2; L.push([e.crX, e.crZ, e.crX + Math.sin(a) * CR_LEN, e.crZ + Math.cos(a) * CR_LEN]); } return L; }
function crossTele(e, a0, t){ for(let i = 0; i < 4; i++) tele.rect(e.crX, e.crZ, a0 + i * Math.PI / 2, CR_LEN, CR_W, t, { color: 0xC04BFF }); }
function crossHit(e, a0){ for(const [ax, az, bx, bz] of crossLines(e, a0)){ for(let i = 0; i < 8; i++){ const k = i / 7; parts.emit(ax + (bx - ax) * k, 1, az + (bz - az) * k, { n: 2, color: [0xC04BFF, 0xFFFFFF], speed: 1.6, up: 0.4, life: 0.3 }); } }
  sfx.hit && sfx.hit(true); play(e.ch, '2H_Melee_Attack_Spinning', { loop: false, restart: true, speed: 1.6 });
  if(e.crHit || P.dead || P.iframe > 0) return; for(const [ax, az, bx, bz] of crossLines(e, a0)) if(segDist(P.x, P.z, ax, az, bx, bz) < CR_W / 2 + P.r * 0.5){ e.crHit = true; hurtPlayer(e.dmg, e); statAdd('crossHits'); return; } }
function crossStart(e){ if(e.dead || roomCleared || !G.run) return; e.crX = e.x; e.crZ = e.z; e.crA = e.aim; e.crHit = false; e.crNear = !P.dead && Math.hypot(P.x - e.x, P.z - e.z) < CR_LEN + 1; statAdd('crossCasts');
  crossHit(e, e.crA); e.crT = CR_GAP; crossTele(e, e.crA + Math.PI / 4, CR_GAP); }
const RL_LEN = 14, RL_W = 2.4, RL_SPD = 9, RL_R = 1.1, RL_PUSH = 12; // 바위 굴림 해골: 긴 띠 예고 → 큰 바위가 초속 9로 14칸 굴러가요, 닿으면 피해+밀림
const LB_N = 3, LB_R = 1.8, LB_LEAD = 0.55, LB_T0 = 0.8, LB_GAP = 0.28; // 투석 해골: 내 자리·달리는 앞쪽(속도×0.55초씩)에 돌 3개, 0.8초부터 0.28초 간격으로 떨어짐(한 번만 맞음)
function lobberCast(e){ if(e.dead || roomCleared || !G.run) return; statAdd('lobberCasts'); const near = e.lbNear0; e.lbNear0 = false; const st = { hit: false, left: LB_N }; sfx.swing && sfx.swing();
  const vx = P.vx || 0, vz = P.vz || 0;
  for(let i = 0; i < LB_N; i++){ const x = clamp(P.x + vx * LB_LEAD * i, -arena.R + 1.2, arena.R - 1.2), z = clamp(P.z + vz * LB_LEAD * i, -arena.R + 1.2, arena.R - 1.2);
    tele.circle(x, z, LB_R, LB_T0 + i * LB_GAP, { color: 0xFFD43B, onDone: () => { st.left--; if(!G.run || roomCleared) return; FX.shock(x, z, LB_R, 0xFFD43B, { dur: 0.25 }); parts.emit(x, 0.5, z, { n: 10, color: [0xFFD43B, 0xC9B79C, 0xFFFFFF], speed: 5, up: 4, life: 0.45 }); sfx.boom(); shake(0.03);
      if(!st.hit && !P.dead && !(P.iframe > 0) && Math.hypot(P.x - x, P.z - z) < LB_R + P.r * 0.5){ st.hit = true; hurtPlayer(e.dmg, e); statAdd('lobberHits'); floaters.add(P.x, 3, P.z, '🪨 돌!', 'info'); }
      if(st.left <= 0 && !st.hit && near && !P.dead){ statAdd('lobberDodge'); if((save.stats.lobberDodge || 0) >= 15) unlock('lobberDodge15'); floaters.add(P.x, 2.8, P.z, '돌 다 비킴!', 'info'); } } }); } }
const GD_T = 2.4, GD_STILL = 0.45, GD_MOVE = 1.2; // 채찍 해골: 2.4초 동안 내 발밑 고리, 초당 1.2 넘게 안 움직인 채 0.45초가 쌓이면 채찍(한 번만) — 계속 움직이면 피함
const HX_T = 3, HX_K = 1.3; // 저주 해골: 3초 동안 내 발밑 보라 고리, 그 해골을 한 대라도 때리면 풀림(hexBreak), 못 때리면 피해 ×1.3 한 번
const SH_T = 2.4; // 족쇄 해골: 2.4초 동안 내 발밑 회색 족쇄, 그동안 구르면(P.state 'dodge') 한 번 맞음, 끝까지 안 구르면 shackleHold
function shackleClear(e){ if(e.sh){ E.scene.remove(e.sh.m); e.sh = null; } }
function shackleStart(e){ if(e.dead || roomCleared || !G.run) return; shackleClear(e); statAdd('shackleCasts'); const m = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.09, 6, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xADB5BD, transparent: true, opacity: 0.9, depthWrite: false }));
  m.position.set(P.x, 0.2, P.z); E.scene.add(m); e.sh = { t: SH_T, m, hit: false, near: !P.dead && Math.hypot(P.x - e.x, P.z - e.z) < e.def.reach + 2 }; floaters.add(P.x, 3.2, P.z, '⛓️ 구르지 마!', 'info'); play(e.ch, 'Spellcast_Shoot', { loop: false, restart: true, speed: 1.1 }); }
function shackleTick(e, dt){ const h = e.sh; if(!G.run || roomCleared){ shackleClear(e); return; } h.t -= dt; const k = 1 - Math.max(0, h.t) / SH_T;
  h.m.position.set(P.x, 0.2, P.z); h.m.rotation.y += dt * 2; h.m.material.opacity = 0.6 + 0.3 * Math.sin(performance.now() / 150); h.m.scale.setScalar(1 - k * 0.2);
  if(!h.hit && !P.dead && P.state === 'dodge'){ h.hit = true; hurtPlayer(e.dmg, e); statAdd('shackleHits'); floaters.add(P.x, 3, P.z, '⛓️ 사슬이 당겨졌어요!', 'info'); parts.emit(P.x, 0.5, P.z, { n: 10, color: [0xADB5BD, 0xFFFFFF], speed: 4, up: 2, life: 0.4 }); h.t = 0; }
  if(h.t <= 0){ if(!h.hit && h.near && !P.dead){ statAdd('shackleHold'); if((save.stats.shackleHold || 0) >= 15) unlock('shackleHold15'); floaters.add(P.x, 2.8, P.z, '족쇄를 버텼어요', 'info'); } shackleClear(e); } }
function hexClear(e){ if(e.hxs){ E.scene.remove(e.hxs.m); e.hxs = null; } }
function hexStart(e){ if(e.dead || roomCleared || !G.run) return; hexClear(e); statAdd('hexCasts'); const m = new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xB197FC, transparent: true, opacity: 0.85, depthWrite: false }));
  m.position.set(P.x, 0.15, P.z); E.scene.add(m); e.hxs = { t: HX_T, m }; floaters.add(P.x, 3.2, P.z, '🟣 저주! 해골을 때려요', 'info'); play(e.ch, 'Spellcast_Long', { loop: false, restart: true, speed: 1.1 }); }
function hexTick(e, dt){ const h = e.hxs; if(!G.run || roomCleared){ hexClear(e); return; } h.t -= dt; const k = 1 - Math.max(0, h.t) / HX_T;
  h.m.position.set(P.x, 0.15, P.z); h.m.scale.setScalar(1.4 - k * 0.7); h.m.material.color.setHex(k > 0.7 ? 0xFF4D9A : 0xB197FC); h.m.material.opacity = 0.55 + 0.35 * Math.sin(performance.now() / (k > 0.7 ? 45 : 120));
  if(h.t <= 0){ hexClear(e); if(!P.dead){ hurtPlayer(Math.round(e.dmg * HX_K), e); statAdd('hexHits'); floaters.add(P.x, 3, P.z, '🟣 저주가 터졌어요!', 'info'); parts.emit(P.x, 0.8, P.z, { n: 14, color: [0xB197FC, 0xFFFFFF], speed: 5, up: 3, life: 0.45 }); FX.shock(P.x, P.z, 1.6, 0xB197FC, { dur: 0.3 }); } } }
function hexBreak(e){ hexClear(e); statAdd('hexBreak'); if((save.stats.hexBreak || 0) >= 15) unlock('hexBreak15'); floaters.add(e.x, 3.2, e.z, '저주 풀림!', 'crit'); parts.emit(P.x, 0.6, P.z, { n: 8, color: [0xE5DBFF, 0xFFFFFF], speed: 3, up: 2, life: 0.35 }); }
const WD_T = 2, WD_MOVE = 1.5; // 감시 해골: 2초 동안 내 발밑 파란 눈 고리, 그동안 움직인 거리가 1.5를 넘으면(구르기 포함) 한 번 맞음 — 채찍 해골의 반대(가만히 있어야 피함)
const BK_T = 2.2, BK_R = 3.5, BK_FAR = 16; // 손짓 해골: 2.2초 뒤 해골 둘레 3.5 원 밖(16 안)이면 한 번 맞음 — 다른 해골과 반대로 다가가야 피함
function beckonClear(e){ if(e.bk){ E.scene.remove(e.bk.m); e.bk = null; } }
function beckonStart(e){ if(e.dead || roomCleared || !G.run) return; beckonClear(e); statAdd('beckonCasts'); const m = new THREE.Mesh(new THREE.RingGeometry(BK_R - 0.25, BK_R, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xFAB005, transparent: true, opacity: 0.9, depthWrite: false }));
  m.position.set(e.x, 0.16, e.z); E.scene.add(m); e.bk = { t: BK_T, m, near: !P.dead && Math.hypot(P.x - e.x, P.z - e.z) < e.def.reach + 2 }; floaters.add(e.x, 3.4, e.z, '🫴 이리 와!', 'info'); play(e.ch, 'Spellcast_Raise', { loop: false, restart: true, speed: 1.1 }); }
function beckonTick(e, dt){ const w = e.bk; if(!G.run || roomCleared){ beckonClear(e); return; } w.t -= dt; const d = Math.hypot(P.x - e.x, P.z - e.z), inn = d < BK_R;
  w.m.position.set(e.x, 0.16, e.z); w.m.material.color.setHex(inn ? 0x40C057 : 0xFAB005); w.m.material.opacity = 0.55 + 0.35 * Math.sin(performance.now() / (inn ? 140 : 60));
  if(w.t <= 0){ if(!P.dead){ if(!inn && d < BK_FAR){ hurtPlayer(e.dmg, e); statAdd('beckonHits'); floaters.add(P.x, 3, P.z, '🫴 손짓을 외면했어요', 'info'); parts.emit(P.x, 0.8, P.z, { n: 12, color: [0xFFD43B, 0xFFFFFF], speed: 4, up: 3, life: 0.45 }); } else if(inn && w.near){ statAdd('beckonIn'); if((save.stats.beckonIn || 0) >= 15) unlock('beckonIn15'); floaters.add(P.x, 2.8, P.z, '곁으로 쏙', 'info'); } } beckonClear(e); } }
const GG_T = 2, GG_A = 70 * Math.PI / 180; // 석화 해골: 2초 뒤 노려볼 때 내 몸 방향이 해골 쪽 ±70° 안이면 한 번 맞음 — 등을 돌려야 피함
const CY_T = 1.8, CY_R0 = 2.6, CY_R1 = 0.7; // 심벌즈 해골: 1.8초 동안 내 발밑 고리가 2.6→0.7로 조이고, 챙! 하는 순간 구르고(dodge) 있으면 피함, 아니면 한 번 맞음 — 족쇄 해골(구르면 맞음)의 반대
function cymbalClear(e){ if(e.cy){ E.scene.remove(e.cy.m); e.cy = null; } }
function cymbalStart(e){ if(e.dead || roomCleared || !G.run) return; cymbalClear(e); statAdd('cymbalCasts'); const m = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x4DABF7, transparent: true, opacity: 0.9, depthWrite: false }));
  m.position.set(P.x, 0.17, P.z); m.scale.setScalar(CY_R0); E.scene.add(m); e.cy = { t: CY_T, m }; floaters.add(e.x, 3.4, e.z, '🥁 셋, 둘, 하나…', 'info'); play(e.ch, 'Spellcast_Raise', { loop: false, restart: true, speed: 1.1 }); }
function cymbalTick(e, dt){ const w = e.cy; if(!G.run || roomCleared){ cymbalClear(e); return; } w.t -= dt; const k = Math.max(0, w.t / CY_T);
  w.m.position.set(P.x, 0.17, P.z); w.m.scale.setScalar(CY_R1 + (CY_R0 - CY_R1) * k); w.m.material.color.setHex(k < 0.25 ? 0xFA5252 : 0x4DABF7); w.m.material.opacity = 0.6 + 0.3 * Math.sin(performance.now() / (k < 0.25 ? 50 : 120));
  if(w.t <= 0){ if(!P.dead){ if(P.state === 'dodge'){ statAdd('cymbalRoll'); if((save.stats.cymbalRoll || 0) >= 15) unlock('cymbalRoll15'); floaters.add(P.x, 2.8, P.z, '챙! 굴러서 피했어요', 'info'); } else { hurtPlayer(e.dmg, e); statAdd('cymbalHits'); floaters.add(P.x, 3, P.z, '🥁 챙!', 'info'); parts.emit(P.x, 0.8, P.z, { n: 14, color: [0x4DABF7, 0xFFD43B, 0xFFFFFF], speed: 5, up: 3, life: 0.45 }); } } sfx.warn && sfx.warn(); cymbalClear(e); } }
const GT_T = 2, GT_FAR = 16; // 도전 해골: 2초 뒤 외칠 때 내 몸 방향이 해골 쪽 ±70°(GG_A) 안이면 버팀(gauntletFace), 아니면 16 안에서 한 번 맞음 — 석화 해골의 반대
const SD_T = 2.2, SD_R = 5, SD_A = Math.PI / 3, SD_FAR = 16; // 그늘 해골: 시작 때 나를 향한 방향(w.a)의 등 뒤 부채꼴(반지름 5, ±60°) 그늘에 끝날 때 서 있으면 숨음(shadeHide), 아니면 16 안 한 번 맞음 — 해골 둘레 원(손짓)이 아니라 등 뒤로 돌아가야 함
const CC_T = 2.4, CC_ARC = Math.PI / 2, CC_FAR = 16; // 맴돌이 해골: 2.4초 동안 해골에서 본 내 방향(각도)이 바뀐 합이 90° 넘으면 빙 돌아 피함(circlerRun), 아니면 16 안 한 번 맞음 — 다가가고 물러서는 건 안 쳐요
function circlerClear(e){ if(e.cc){ E.scene.remove(e.cc.m); e.cc = null; } }
function circlerStart(e){ if(e.dead || roomCleared || !G.run) return; circlerClear(e); statAdd('circlerCasts'); const m = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0CA678, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
  const d = Math.max(1, Math.hypot(P.x - e.x, P.z - e.z)); m.position.set(e.x, 0.15, e.z); m.scale.setScalar(d); E.scene.add(m); e.cc = { t: CC_T, m, a: Math.atan2(P.x - e.x, P.z - e.z), sum: 0, done: false }; floaters.add(e.x, 3.4, e.z, '🌀 빙 돌아라!', 'info'); play(e.ch, 'Spellcast_Raise', { loop: false, restart: true, speed: 1.1 }); }
function circlerTick(e, dt){ const w = e.cc; if(!G.run || roomCleared){ circlerClear(e); return; } w.t -= dt; const d = Math.max(1, Math.hypot(P.x - e.x, P.z - e.z)), a = Math.atan2(P.x - e.x, P.z - e.z); if(!P.dead){ w.sum += angDiff(a, w.a); } w.a = a; if(Math.abs(w.sum) >= CC_ARC) w.done = true;
  w.m.position.set(e.x, 0.15, e.z); w.m.scale.setScalar(d); w.m.material.color.setHex(w.done ? 0x40C057 : 0x0CA678); w.m.material.opacity = 0.5 + 0.3 * Math.sin(performance.now() / (w.done ? 160 : 60));
  if(w.t <= 0){ if(!P.dead){ if(w.done){ statAdd('circlerRun'); if((save.stats.circlerRun || 0) >= 15) unlock('circlerRun15'); floaters.add(P.x, 2.8, P.z, '빙 돌아 풀었어요', 'info'); } else if(d < CC_FAR){ hurtPlayer(e.dmg, e); statAdd('circlerHits'); floaters.add(P.x, 3, P.z, '🌀 고리에 묶였어요!', 'info'); parts.emit(P.x, 0.8, P.z, { n: 12, color: [0x63E6BE, 0xFFFFFF], speed: 4, up: 3, life: 0.45 }); } } circlerClear(e); } }
const SP_T = 2.4, SP_D = 5, SP_R = 1.6, SP_FAR = 16; // 이정표 해골: 내 자리에서 5 떨어진 곳에 주황 표지(반지름 1.6)를 꽂고, 2.4초 안에 한 번이라도 닿으면 피함(signpostReach), 아니면 16 안 한 번 맞음 — 손짓 해골(해골 곁)과 달리 표지 자리가 늘 달라요
const PK_T = 2.4, PK_PAD = 0.6, PK_FAR = 16; // 숨바꼭질 해골: 2.4초 뒤 해골→나 선분을 다른 적이 가리고 있으면(선분까지 거리 < 그 적 r+0.6) 숨음(peekerHide), 아니면 16 안 한 번 맞음
function peekerCover(e){ const bx = P.x - e.x, bz = P.z - e.z, L2 = bx * bx + bz * bz; if(L2 < 1) return null; for(const o of enemies){ if(o === e || o.dead || o.state === 'spawn') continue; const t = ((o.x - e.x) * bx + (o.z - e.z) * bz) / L2; if(t <= 0.05 || t >= 0.95) continue; const qx = e.x + bx * t - o.x, qz = e.z + bz * t - o.z; if(qx * qx + qz * qz < (o.r + PK_PAD) * (o.r + PK_PAD)) return o; } return null; }
function peekerClear(e){ if(e.pk){ E.scene.remove(e.pk.m); e.pk = null; } }
function peekerStart(e){ if(e.dead || roomCleared || !G.run) return; peekerClear(e); statAdd('peekerCasts'); const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.35).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xE64980, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide })); E.scene.add(m);
  e.pk = { t: PK_T, m }; peekerPose(e); floaters.add(e.x, 3.4, e.z, '🙈 숨어라!', 'info'); play(e.ch, 'Spellcast_Raise', { loop: false, restart: true, speed: 1.1 }); }
function peekerPose(e){ const w = e.pk, c = peekerCover(e), tx = c ? c.x : P.x, tz = c ? c.z : P.z, L = Math.max(0.3, Math.hypot(tx - e.x, tz - e.z)), a = Math.atan2(tx - e.x, tz - e.z); w.m.scale.set(L, 1, 1); w.m.position.set((e.x + tx) / 2, 0.16, (e.z + tz) / 2); w.m.rotation.y = a - Math.PI / 2; w.m.material.color.setHex(c ? 0x40C057 : w.t < PK_T * 0.3 ? 0xFA5252 : 0xE64980); w.m.material.opacity = 0.55 + 0.3 * Math.sin(performance.now() / (c ? 160 : 70)); return c; }
function peekerTick(e, dt){ const w = e.pk; if(!G.run || roomCleared){ peekerClear(e); return; } w.t -= dt; e.face = Math.atan2(P.x - e.x, P.z - e.z); const c = peekerPose(e);
  if(w.t <= 0){ if(!P.dead){ const d = Math.hypot(P.x - e.x, P.z - e.z); if(c){ statAdd('peekerHide'); if((save.stats.peekerHide || 0) >= 15) unlock('peekerHide15'); floaters.add(P.x, 2.8, P.z, '꼭꼭 숨었어요', 'info'); } else if(d < PK_FAR){ hurtPlayer(e.dmg, e); statAdd('peekerHits'); floaters.add(P.x, 3, P.z, '🙈 찾았다!', 'info'); parts.emit(P.x, 0.8, P.z, { n: 12, color: [0xE64980, 0xFFFFFF], speed: 4, up: 3, life: 0.45 }); } } peekerClear(e); } }
const TD_T = 2.4, TD_EDGE = 4, TD_FAR = 18; // 밀물 해골: 아레나 가운데부터 가장자리 4칸 안쪽까지 파란 물, 2.4초 뒤 그 안(해골 18 안)이면 한 번 맞음, 가장자리면 tideEscape — 바깥이 아닌 가운데가 위험한 첫 해골
function tideClear(e){ if(e.td){ E.scene.remove(e.td.m); e.td = null; } }
function tideInner(){ return Math.max(2, (arena ? arena.R : 16) - TD_EDGE); }
function tideIn(){ return Math.hypot(P.x, P.z) < tideInner(); }
function tideStart(e){ if(e.dead || roomCleared || !G.run) return; tideClear(e); statAdd('tideCasts'); const m = new THREE.Mesh(new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x4DABF7, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }));
  m.position.set(0, 0.12, 0); m.scale.setScalar(tideInner()); E.scene.add(m); e.td = { t: TD_T, m }; floaters.add(e.x, 3.4, e.z, '🌊 밀물이 와요!', 'info'); floaters.add(P.x, 2.6, P.z, '가장자리로!', 'info'); play(e.ch, 'Spellcast_Raise', { loop: false, restart: true, speed: 1.1 }); }
function tideTick(e, dt){ const w = e.td; if(!G.run || roomCleared){ tideClear(e); return; } w.t -= dt; e.face = Math.atan2(P.x - e.x, P.z - e.z); const k = 1 - Math.max(0, w.t) / TD_T;
  w.m.material.color.setHex(k > 0.7 ? 0x1C7ED6 : 0x4DABF7); w.m.material.opacity = 0.22 + 0.25 * k + 0.08 * Math.sin(performance.now() / (k > 0.7 ? 50 : 140));
  if(w.t <= 0){ if(!P.dead && Math.hypot(P.x - e.x, P.z - e.z) < TD_FAR){ if(tideIn()){ hurtPlayer(e.dmg, e); statAdd('tideHits'); floaters.add(P.x, 3, P.z, '🌊 철썩!', 'info'); parts.emit(P.x, 0.6, P.z, { n: 14, color: [0x4DABF7, 0xFFFFFF], speed: 4, up: 3, life: 0.45 }); } else { statAdd('tideEscape'); if((save.stats.tideEscape || 0) >= 15) unlock('tideEscape15'); floaters.add(P.x, 3, P.z, '마른 땅!', 'info'); } } tideClear(e); } }
const BU_T = 2.2, BU_IN = 4.5, BU_OUT = 7, BU_FAR = 16; // 과녁 해골: 2.2초 동안 해골 둘레 분홍 띠(4.5~7), 끝날 때 띠 안이면 bullRing, 안쪽 빈 곳이나 띠 밖 16 안이면 한 번 맞음 — 손짓(원 안)·맞불(다가감)과 달리 '알맞은 거리'
function bullIn(d){ return d >= BU_IN && d <= BU_OUT; }
function bullClear(e){ if(e.bu){ E.scene.remove(e.bu.m); e.bu = null; } }
function bullStart(e){ if(e.dead || roomCleared || !G.run) return; bullClear(e); statAdd('bullCasts'); const m = new THREE.Mesh(new THREE.RingGeometry(BU_IN, BU_OUT, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xE64980, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }));
  m.position.set(e.x, 0.12, e.z); E.scene.add(m); e.bu = { t: BU_T, m }; floaters.add(e.x, 3.4, e.z, '🎯 과녁 안으로!', 'info'); play(e.ch, 'Spellcast_Raise', { loop: false, restart: true, speed: 1.1 }); }
function bullTick(e, dt){ const w = e.bu; if(!G.run || roomCleared){ bullClear(e); return; } w.t -= dt; e.face = Math.atan2(P.x - e.x, P.z - e.z); const k = 1 - Math.max(0, w.t) / BU_T, d = Math.hypot(P.x - e.x, P.z - e.z), on = bullIn(d);
  w.m.position.set(e.x, 0.12, e.z); w.m.material.color.setHex(on ? 0x51CF66 : k > 0.7 ? 0xFA5252 : 0xE64980); w.m.material.opacity = 0.3 + 0.2 * Math.sin(performance.now() / (k > 0.7 ? 45 : 120));
  if(w.t <= 0){ if(!P.dead && d < BU_FAR){ if(on){ statAdd('bullRing'); if((save.stats.bullRing || 0) >= 15) unlock('bullRing15'); floaters.add(P.x, 3, P.z, '과녁 한가운데!', 'info'); parts.emit(P.x, 1.2, P.z, { n: 10, color: [0xE64980, 0xFFFFFF], speed: 3, up: 3, life: 0.4 }); } else { hurtPlayer(e.dmg, e); statAdd('bullHits'); floaters.add(P.x, 3, P.z, d < BU_IN ? '🎯 너무 가까워요!' : '🎯 과녁 밖!', 'info'); parts.emit(P.x, 0.8, P.z, { n: 12, color: [0xC2255C, 0xFFFFFF], speed: 4, up: 3, life: 0.45 }); } } bullClear(e); } }
const VN_T = 2.2, VN_FAR = 16; // 풍향계 해골: 2.2초 동안 내 발밑 노란 화살(아레나 가운데 쪽 ±70° 무작위), 끝날 때 그 방향으로 달리고 있으면(속도 2 넘게·±45°, 구르기 제외) vaneRide, 아니면 16 안 한 번 맞음 — 맞불(해골 쪽)·추격과 달리 해골과 무관한 '바람 방향'
function vaneDir(){ const a0 = Math.hypot(P.x, P.z) > 1 ? Math.atan2(-P.z, -P.x) : Math.random() * Math.PI * 2, a = a0 + (Math.random() * 2 - 1) * 1.22; return { nx: Math.cos(a), nz: Math.sin(a) }; }
function vaneOn(nx, nz){ const vx = P.vx || 0, vz = P.vz || 0, v = Math.hypot(vx, vz); if(v < CHASE_V || P.state === 'dodge') return false; return (vx * nx + vz * nz) / v > CHASE_COS; }
function vaneClear(e){ if(e.vn){ E.scene.remove(e.vn.m); e.vn = null; } }
function vaneStart(e){ if(e.dead || roomCleared || !G.run) return; vaneClear(e); statAdd('vaneCasts'); const n = vaneDir(), sh = new THREE.Shape(); sh.moveTo(-1.1, -0.22); sh.lineTo(0.35, -0.22); sh.lineTo(0.35, -0.6); sh.lineTo(1.3, 0); sh.lineTo(0.35, 0.6); sh.lineTo(0.35, 0.22); sh.lineTo(-1.1, 0.22); sh.closePath();
  const m = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xFAB005, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
  m.position.set(P.x, 0.15, P.z); m.rotation.y = Math.atan2(-n.nz, n.nx); E.scene.add(m); e.vn = { t: VN_T, m, nx: n.nx, nz: n.nz }; floaters.add(e.x, 3.4, e.z, '🧭 바람 따라!', 'info'); floaters.add(P.x, 2.6, P.z, '화살 쪽으로 달려요!', 'info'); play(e.ch, 'Spellcast_Raise', { loop: false, restart: true, speed: 1.1 }); }
function vaneTick(e, dt){ const w = e.vn; if(!G.run || roomCleared){ vaneClear(e); return; } w.t -= dt; e.face = Math.atan2(P.x - e.x, P.z - e.z); const k = 1 - Math.max(0, w.t) / VN_T, on = vaneOn(w.nx, w.nz);
  w.m.position.set(P.x + w.nx * 1.1, 0.15, P.z + w.nz * 1.1); w.m.scale.setScalar(1.5 + 0.15 * Math.sin(performance.now() / 90)); w.m.material.color.setHex(on ? 0x51CF66 : k > 0.7 ? 0xFA5252 : 0xFAB005); w.m.material.opacity = 0.55 + 0.35 * Math.sin(performance.now() / (k > 0.7 ? 45 : 120));
  if(w.t <= 0){ if(!P.dead && Math.hypot(P.x - e.x, P.z - e.z) < VN_FAR){ if(on){ statAdd('vaneRide'); if((save.stats.vaneRide || 0) >= 15) unlock('vaneRide15'); floaters.add(P.x, 3, P.z, '바람을 탔어요!', 'info'); parts.emit(P.x, 1.2, P.z, { n: 10, color: [0xFAB005, 0xFFFFFF], speed: 3, up: 3, life: 0.4 }); } else { hurtPlayer(e.dmg, e); statAdd('vaneHits'); floaters.add(P.x, 3, P.z, '🧭 맞바람!', 'info'); parts.emit(P.x, 0.8, P.z, { n: 12, color: [0xF59F00, 0xFFFFFF], speed: 4, up: 3, life: 0.45 }); } } vaneClear(e); } }
const FY_T = 2.4, FY_FAR = 18; // 건너편 해골: 2.4초 동안 아레나를 가운데 지나는 선으로 반 갈라 해골 쪽 절반을 칠함, 끝날 때 그 절반 위(18 안)면 맞음, 반대쪽이면 ferryCross — 밀물(가장자리)·그늘(해골 뒤)과 다른 '아레나 반쪽' 판정
function ferryNorm(e){ let nx = e.x, nz = e.z, l = Math.hypot(nx, nz); if(l < 1){ nx = P.x - e.x; nz = P.z - e.z; l = Math.hypot(nx, nz) || 1; } return { nx: nx / l, nz: nz / l }; }
function ferrySide(nx, nz){ return P.x * nx + P.z * nz >= 0; }
function ferryClear(e){ if(e.fy){ E.scene.remove(e.fy.m); e.fy = null; } }
function ferryStart(e){ if(e.dead || roomCleared || !G.run) return; ferryClear(e); statAdd('ferryCasts'); const n = ferryNorm(e), R = arena ? arena.R : 16; const m = new THREE.Mesh(new THREE.CircleGeometry(R, 48, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x20C997, transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide }));
  m.position.set(0, 0.12, 0); m.rotation.y = Math.atan2(-n.nz, n.nx); E.scene.add(m); e.fy = { t: FY_T, m, nx: n.nx, nz: n.nz }; floaters.add(e.x, 3.4, e.z, '⛴️ 건너가!', 'info'); floaters.add(P.x, 2.6, P.z, '선 너머로!', 'info'); play(e.ch, 'Spellcast_Raise', { loop: false, restart: true, speed: 1.1 }); }
function ferryTick(e, dt){ const w = e.fy; if(!G.run || roomCleared){ ferryClear(e); return; } w.t -= dt; e.face = Math.atan2(P.x - e.x, P.z - e.z); const k = 1 - Math.max(0, w.t) / FY_T, on = ferrySide(w.nx, w.nz);
  w.m.material.color.setHex(on ? (k > 0.7 ? 0xE03131 : 0x20C997) : 0x51CF66); w.m.material.opacity = 0.2 + 0.15 * Math.sin(performance.now() / (k > 0.7 ? 45 : 120));
  if(w.t <= 0){ if(!P.dead && Math.hypot(P.x - e.x, P.z - e.z) < FY_FAR){ if(!on){ statAdd('ferryCross'); if((save.stats.ferryCross || 0) >= 15) unlock('ferryCross15'); floaters.add(P.x, 3, P.z, '강 건너 피했어요!', 'info'); parts.emit(P.x, 1.2, P.z, { n: 10, color: [0x20C997, 0xFFFFFF], speed: 3, up: 3, life: 0.4 }); } else { hurtPlayer(e.dmg, e); statAdd('ferryHits'); floaters.add(P.x, 3, P.z, '⛴️ 아직 이쪽이에요!', 'info'); parts.emit(P.x, 0.8, P.z, { n: 12, color: [0x0CA678, 0xFFFFFF], speed: 4, up: 3, life: 0.45 }); } } ferryClear(e); } }
const HD_T = 2.2, HD_FAR = 16, HD_R = 3; // 외톨이 해골: 2.2초 동안 내 발밑 보라 고리, 끝날 때 다른 적(이 해골 빼고) 몸 둘레 3 안이면 huddleHide, 아니면 16 안 한 번 맞음 — 잉크 인파 얼룩의 별조각판
function huddleMate(e){ let best = null, bd = 1e9; for(const o of enemies){ if(o === e || o.dead || o.state === 'spawn') continue; const d = Math.hypot(o.x - P.x, o.z - P.z) - (o.def.r || 0.7); if(d < bd){ bd = d; best = o; } } return { o: best, d: bd, on: bd <= HD_R }; }
function huddleClear(e){ if(e.hd){ E.scene.remove(e.hd.m); e.hd = null; } }
function huddleStart(e){ if(e.dead || roomCleared || !G.run) return; huddleClear(e); statAdd('huddleCasts'); const m = new THREE.Mesh(new THREE.RingGeometry(0.78, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9775FA, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
  m.position.set(P.x, 0.15, P.z); m.scale.setScalar(1.5); E.scene.add(m); e.hd = { t: HD_T, m }; floaters.add(e.x, 3.4, e.z, '🫂 혼자는 싫어!', 'info'); floaters.add(P.x, 2.6, P.z, '다른 해골 곁으로!', 'info'); play(e.ch, 'Spellcast_Raise', { loop: false, restart: true, speed: 1.1 }); }
function huddleTick(e, dt){ const w = e.hd; if(!G.run || roomCleared){ huddleClear(e); return; } w.t -= dt; e.face = Math.atan2(P.x - e.x, P.z - e.z); const k = 1 - Math.max(0, w.t) / HD_T, on = huddleMate(e).on;
  w.m.position.set(P.x, 0.15, P.z); w.m.scale.setScalar(1.5 - k * 0.6); w.m.material.color.setHex(on ? 0x51CF66 : k > 0.7 ? 0x7048E8 : 0x9775FA); w.m.material.opacity = 0.55 + 0.35 * Math.sin(performance.now() / (k > 0.7 ? 45 : 120));
  if(w.t <= 0){ if(!P.dead && Math.hypot(P.x - e.x, P.z - e.z) < HD_FAR){ if(on){ statAdd('huddleHide'); if((save.stats.huddleHide || 0) >= 15) unlock('huddleHide15'); floaters.add(P.x, 3, P.z, '무리에 섞였어요!', 'info'); parts.emit(P.x, 1.2, P.z, { n: 10, color: [0x9775FA, 0xFFFFFF], speed: 3, up: 3, life: 0.4 }); } else { hurtPlayer(e.dmg, e); statAdd('huddleHits'); floaters.add(P.x, 3, P.z, '🫂 찾았다!', 'info'); parts.emit(P.x, 0.8, P.z, { n: 12, color: [0x7048E8, 0xFFFFFF], speed: 4, up: 3, life: 0.45 }); } } huddleClear(e); } }
const BV_T = 1.8, BV_FAR = 16; // 맞불 해골: 1.8초 동안 내 발밑 빨간 고리, 끝날 때 그 해골 쪽으로 달려들고 있으면(chaseUp: 속도 2 넘게·±45°) braveDare, 아니면 16 안 한 번 맞음 — 현의 메아리 오소리·잉크 맞불 얼룩의 별조각판
function braveClear(e){ if(e.bv){ E.scene.remove(e.bv.m); e.bv = null; } }
function braveStart(e){ if(e.dead || roomCleared || !G.run) return; braveClear(e); statAdd('braveCasts'); const m = new THREE.Mesh(new THREE.RingGeometry(0.78, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xFF6B6B, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
  m.position.set(P.x, 0.15, P.z); m.scale.setScalar(1.5); E.scene.add(m); e.bv = { t: BV_T, m }; floaters.add(e.x, 3.4, e.z, '🔥 덤벼!', 'info'); floaters.add(P.x, 2.6, P.z, '해골 쪽으로 달려요!', 'info'); play(e.ch, 'Spellcast_Raise', { loop: false, restart: true, speed: 1.1 }); }
function braveTick(e, dt){ const w = e.bv; if(!G.run || roomCleared){ braveClear(e); return; } w.t -= dt; e.face = Math.atan2(P.x - e.x, P.z - e.z); const k = 1 - Math.max(0, w.t) / BV_T, on = chaseUp(e);
  w.m.position.set(P.x, 0.15, P.z); w.m.scale.setScalar(1.5 - k * 0.6); w.m.material.color.setHex(on ? 0x51CF66 : k > 0.7 ? 0xFA5252 : 0xFF8787); w.m.material.opacity = 0.55 + 0.35 * Math.sin(performance.now() / (k > 0.7 ? 45 : 120));
  if(w.t <= 0){ if(!P.dead && Math.hypot(P.x - e.x, P.z - e.z) < BV_FAR){ if(on){ statAdd('braveDare'); if((save.stats.braveDare || 0) >= 15) unlock('braveDare15'); floaters.add(P.x, 3, P.z, '정면 돌파!', 'info'); parts.emit(e.x, 1.2, e.z, { n: 10, color: [0xFF6B6B, 0xFFFFFF], speed: 3, up: 3, life: 0.4 }); } else { hurtPlayer(e.dmg, e); statAdd('braveHits'); floaters.add(P.x, 3, P.z, '🔥 겁쟁이!', 'info'); parts.emit(P.x, 0.8, P.z, { n: 12, color: [0xFA5252, 0xFFFFFF], speed: 4, up: 3, life: 0.45 }); } } braveClear(e); } }
const HG_T = 3, HG_FAR = 16; // 배고픈 해골: 3초 동안 내 발밑 주황 고리, 그 안에 다른 적을 하나라도 쓰러뜨리면 달램(hungryFed), 아니면 16 안 한 번 맞음 — 잉크 정원 먹보 얼룩의 별조각판(저주 해골은 그 해골을 '때리기')
let killSeq = 0;
function hungryClear(e){ if(e.hg){ E.scene.remove(e.hg.m); e.hg = null; } }
function hungryStart(e){ if(e.dead || roomCleared || !G.run) return; hungryClear(e); statAdd('hungryCasts'); const m = new THREE.Mesh(new THREE.RingGeometry(0.78, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xFD7E14, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
  m.position.set(P.x, 0.15, P.z); m.scale.setScalar(1.5); E.scene.add(m); e.hg = { t: HG_T, m, k0: killSeq, fed: false }; floaters.add(e.x, 3.4, e.z, '🍖 배고파!', 'info'); floaters.add(P.x, 2.6, P.z, '적을 하나 쓰러뜨려요!', 'info'); play(e.ch, 'Spellcast_Raise', { loop: false, restart: true, speed: 1.1 }); }
function hungryTick(e, dt){ const w = e.hg; if(!G.run || roomCleared){ hungryClear(e); return; } w.t -= dt; e.face = Math.atan2(P.x - e.x, P.z - e.z); const k = 1 - Math.max(0, w.t) / HG_T;
  if(killSeq > w.k0){ statAdd('hungryFed'); if((save.stats.hungryFed || 0) >= 15) unlock('hungryFed15'); floaters.add(e.x, 3.2, e.z, '냠! 배불러요', 'info'); parts.emit(e.x, 1.2, e.z, { n: 10, color: [0xFFA94D, 0xFFFFFF], speed: 3, up: 3, life: 0.4 }); hungryClear(e); return; }
  w.m.position.set(P.x, 0.15, P.z); w.m.scale.setScalar(1.5 - k * 0.6); w.m.material.color.setHex(k > 0.7 ? 0xFA5252 : 0xFD7E14); w.m.material.opacity = 0.55 + 0.35 * Math.sin(performance.now() / (k > 0.7 ? 45 : 120));
  if(w.t <= 0){ if(!P.dead && Math.hypot(P.x - e.x, P.z - e.z) < HG_FAR){ hurtPlayer(e.dmg, e); statAdd('hungryHits'); floaters.add(P.x, 3, P.z, '🍖 와앙!', 'info'); parts.emit(P.x, 0.8, P.z, { n: 12, color: [0xFD7E14, 0xFFFFFF], speed: 4, up: 3, life: 0.45 }); } hungryClear(e); } }
function signpostClear(e){ if(e.sp){ E.scene.remove(e.sp.m); E.scene.remove(e.sp.c); e.sp = null; } }
function signpostSpot(e){ const away = Math.atan2(P.x - e.x, P.z - e.z); let best = null; for(let i = 0; i < 12; i++){ const a = away + (Math.random() - 0.5) * Math.PI * 1.4, x = clamp(P.x + Math.sin(a) * SP_D, -arena.R + 1.8, arena.R - 1.8), z = clamp(P.z + Math.cos(a) * SP_D, -arena.R + 1.8, arena.R - 1.8), d = Math.hypot(x - P.x, z - P.z); if(!best || d > best[2]) best = [x, z, d]; if(d >= SP_D - 0.5) break; } return best; }
function signpostStart(e){ if(e.dead || roomCleared || !G.run) return; signpostClear(e); statAdd('signpostCasts'); const [x, z] = signpostSpot(e); const mat = () => new THREE.MeshBasicMaterial({ color: 0xFD7E14, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide });
  const m = new THREE.Mesh(new THREE.RingGeometry(SP_R - 0.12, SP_R, 48).rotateX(-Math.PI / 2), mat()), c = new THREE.Mesh(new THREE.CircleGeometry(SP_R - 0.12, 48).rotateX(-Math.PI / 2), mat()); c.material.opacity = 0.3; m.position.set(x, 0.15, z); c.position.set(x, 0.14, z); E.scene.add(m); E.scene.add(c);
  e.sp = { t: SP_T, m, c, x, z, done: false }; floaters.add(x, 2.4, z, '🪧 여기로!', 'info'); play(e.ch, 'Spellcast_Raise', { loop: false, restart: true, speed: 1.1 }); }
function signpostIn(e){ const w = e.sp; return !!w && Math.hypot(P.x - w.x, P.z - w.z) <= SP_R; }
function signpostTick(e, dt){ const w = e.sp; if(!G.run || roomCleared){ signpostClear(e); return; } w.t -= dt; if(!P.dead && !w.done && signpostIn(e)){ w.done = true; floaters.add(P.x, 2.8, P.z, '닿았어요!', 'info'); }
  const col = w.done ? 0x74C0FC : w.t < SP_T * 0.3 ? 0xFA5252 : 0xFD7E14; w.m.material.color.setHex(col); w.c.material.color.setHex(col); w.m.material.opacity = 0.55 + 0.3 * Math.sin(performance.now() / (w.done ? 160 : 70)); w.m.scale.setScalar(w.done ? 1 : 1 + 0.06 * Math.sin(performance.now() / 90));
  if(w.t <= 0){ if(!P.dead){ const d = Math.hypot(P.x - e.x, P.z - e.z); if(w.done){ statAdd('signpostReach'); if((save.stats.signpostReach || 0) >= 15) unlock('signpostReach15'); floaters.add(P.x, 2.8, P.z, '길 따라 피했어요', 'info'); } else if(d < SP_FAR){ hurtPlayer(e.dmg, e); statAdd('signpostHits'); floaters.add(P.x, 3, P.z, '🪧 표지에 못 닿았어요!', 'info'); parts.emit(P.x, 0.8, P.z, { n: 12, color: [0xFD7E14, 0xFFFFFF], speed: 4, up: 3, life: 0.45 }); } } signpostClear(e); } }
function shadeClear(e){ if(e.sd){ E.scene.remove(e.sd.m); e.sd = null; } }
function shadeIn(e, a){ const d = Math.hypot(P.x - e.x, P.z - e.z); return d < SD_R && Math.abs(angDiff(Math.atan2(P.x - e.x, P.z - e.z), a + Math.PI)) < SD_A; }
function shadeStart(e){ if(e.dead || roomCleared || !G.run) return; shadeClear(e); statAdd('shadeCasts'); const a = Math.atan2(P.x - e.x, P.z - e.z); const m = new THREE.Mesh(new THREE.RingGeometry(0.6, SD_R, 40, 1, -SD_A - Math.PI / 2, SD_A * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x5F3DC4, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide }));
  m.position.set(e.x, 0.15, e.z); m.rotation.y = a + Math.PI; E.scene.add(m); e.sd = { t: SD_T, m, a, near: !P.dead && Math.hypot(P.x - e.x, P.z - e.z) < e.def.reach + 2 }; floaters.add(e.x, 3.4, e.z, '🏮 등불을 든다!', 'info'); play(e.ch, 'Spellcast_Raise', { loop: false, restart: true, speed: 1.1 }); }
function shadeTick(e, dt){ const w = e.sd; if(!G.run || roomCleared){ shadeClear(e); return; } w.t -= dt; const inn = !P.dead && shadeIn(e, w.a);
  w.m.position.set(e.x, 0.15, e.z); w.m.material.color.setHex(inn ? 0x40C057 : 0x5F3DC4); w.m.material.opacity = 0.35 + 0.2 * Math.sin(performance.now() / (inn ? 160 : 70));
  if(w.t <= 0){ if(!P.dead){ const d = Math.hypot(P.x - e.x, P.z - e.z); if(inn){ statAdd('shadeHide'); if((save.stats.shadeHide || 0) >= 15) unlock('shadeHide15'); floaters.add(P.x, 2.8, P.z, '그늘에 쏙', 'info'); } else if(d < SD_FAR){ hurtPlayer(e.dmg, e); statAdd('shadeHits'); floaters.add(P.x, 3, P.z, '🏮 환히 드러났어요!', 'info'); parts.emit(P.x, 0.8, P.z, { n: 12, color: [0xFFE066, 0xFFFFFF], speed: 4, up: 3, life: 0.45 }); } } shadeClear(e); } }
function gauntletClear(e){ if(e.gt){ E.scene.remove(e.gt.m); e.gt = null; } }
function gauntletStart(e){ if(e.dead || roomCleared || !G.run) return; gauntletClear(e); statAdd('gauntletCasts'); const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.05, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xFF6B6B, transparent: true, opacity: 0.9, depthWrite: false }));
  m.position.set(P.x, 0.16, P.z); E.scene.add(m); e.gt = { t: GT_T, m }; floaters.add(P.x, 3.2, P.z, '🧤 날 봐라!', 'info'); play(e.ch, 'Spellcast_Raise', { loop: false, restart: true, speed: 1.1 }); }
function gauntletTick(e, dt){ const w = e.gt; if(!G.run || roomCleared){ gauntletClear(e); return; } w.t -= dt; const look = !P.dead && gorgonLook(e);
  w.m.position.set(P.x, 0.16, P.z); w.m.scale.setScalar(1 + 0.25 * Math.max(0, 1 - w.t / GT_T)); w.m.material.color.setHex(look ? 0x40C057 : 0xFF4D4D); w.m.material.opacity = 0.55 + 0.35 * Math.sin(performance.now() / (look ? 140 : 50));
  if(w.t <= 0){ if(!P.dead){ const d = Math.hypot(P.x - e.x, P.z - e.z); if(look){ statAdd('gauntletFace'); if((save.stats.gauntletFace || 0) >= 15) unlock('gauntletFace15'); floaters.add(P.x, 2.8, P.z, '마주 봤어요', 'info'); } else if(d < GT_FAR){ hurtPlayer(e.dmg, e); statAdd('gauntletHits'); floaters.add(P.x, 3, P.z, '🧤 등을 보였어요!', 'info'); parts.emit(P.x, 0.8, P.z, { n: 12, color: [0xFF6B6B, 0xFFFFFF], speed: 4, up: 3, life: 0.45 }); } } gauntletClear(e); } }
function gorgonClear(e){ if(e.gg){ E.scene.remove(e.gg.m); e.gg = null; } }
function gorgonLook(e){ return Math.abs(angDiff(Math.atan2(e.x - P.x, e.z - P.z), P.face)) < GG_A; }
function gorgonStart(e){ if(e.dead || roomCleared || !G.run) return; gorgonClear(e); statAdd('gorgonCasts'); const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.05, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x5C940D, transparent: true, opacity: 0.9, depthWrite: false }));
  m.position.set(P.x, 0.16, P.z); E.scene.add(m); e.gg = { t: GG_T, m, near: !P.dead && Math.hypot(P.x - e.x, P.z - e.z) < e.def.reach + 2 }; floaters.add(P.x, 3.2, P.z, '🗿 보지 마!', 'info'); play(e.ch, 'Spellcast_Raise', { loop: false, restart: true, speed: 1.1 }); }
function gorgonTick(e, dt){ const w = e.gg; if(!G.run || roomCleared){ gorgonClear(e); return; } w.t -= dt; const look = !P.dead && gorgonLook(e);
  w.m.position.set(P.x, 0.16, P.z); w.m.scale.setScalar(1 + 0.25 * Math.max(0, 1 - w.t / GG_T)); w.m.material.color.setHex(look ? 0xFF4D4D : 0x5C940D); w.m.material.opacity = 0.55 + 0.35 * Math.sin(performance.now() / (look ? 50 : 140));
  if(w.t <= 0){ if(!P.dead){ if(look){ hurtPlayer(e.dmg, e); statAdd('gorgonHits'); floaters.add(P.x, 3, P.z, '🗿 눈이 마주쳤어요!', 'info'); parts.emit(P.x, 0.8, P.z, { n: 12, color: [0x8CE99A, 0xADB5BD], speed: 4, up: 3, life: 0.45 }); } else if(w.near){ statAdd('gorgonAvert'); if((save.stats.gorgonAvert || 0) >= 15) unlock('gorgonAvert15'); floaters.add(P.x, 2.8, P.z, '눈을 피했어요', 'info'); } } gorgonClear(e); } }
const TRC_T = 2.2; // 휴전 해골: 2.2초 동안 내 발밑 빨간 고리, 그동안 어떤 해골이든 때리면(지속 피해 빼고) 한 번 맞음 — 저주 해골의 반대(손을 멈춰야 피함)
function truceClear(e){ if(e.tr){ E.scene.remove(e.tr.m); e.tr = null; } }
function truceStart(e){ if(e.dead || roomCleared || !G.run) return; truceClear(e); statAdd('truceCasts'); const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.05, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xF03E3E, transparent: true, opacity: 0.9, depthWrite: false }));
  m.position.set(P.x, 0.16, P.z); E.scene.add(m); e.tr = { t: TRC_T, m, hit: false, near: !P.dead && Math.hypot(P.x - e.x, P.z - e.z) < e.def.reach + 2 }; floaters.add(P.x, 3.2, P.z, '🏳️ 휴전! 때리지 마', 'info'); play(e.ch, 'Spellcast_Raise', { loop: false, restart: true, speed: 1.1 }); }
function truceTick(e, dt){ const w = e.tr; if(!G.run || roomCleared){ truceClear(e); return; } w.t -= dt; const k = 1 - Math.max(0, w.t) / TRC_T;
  w.m.position.set(P.x, 0.16, P.z); w.m.scale.setScalar(1.3 - k * 0.3); w.m.material.opacity = 0.55 + 0.35 * Math.sin(performance.now() / 130);
  if(w.t <= 0){ if(!w.hit && w.near && !P.dead){ statAdd('truceKeep'); if((save.stats.truceKeep || 0) >= 15) unlock('truceKeep15'); floaters.add(P.x, 2.8, P.z, '휴전을 지켰어요', 'info'); } truceClear(e); } }
function truceBreach(){ for(const e of enemies){ const w = e.tr; if(!w || w.hit || e.dead || P.dead) continue; w.hit = true; w.t = 0; hurtPlayer(e.dmg, e); statAdd('truceHits'); floaters.add(P.x, 3, P.z, '🏳️ 휴전을 깼어요!', 'info'); parts.emit(P.x, 0.6, P.z, { n: 10, color: [0xF8F9FA, 0xFF6B6B], speed: 4, up: 3, life: 0.4 }); } }
function wardenClear(e){ if(e.wd){ E.scene.remove(e.wd.m); e.wd = null; } }
function wardenStart(e){ if(e.dead || roomCleared || !G.run) return; wardenClear(e); statAdd('wardenCasts'); const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.05, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x4DABF7, transparent: true, opacity: 0.85, depthWrite: false }));
  m.position.set(P.x, 0.16, P.z); E.scene.add(m); e.wd = { t: WD_T, mv: 0, px: P.x, pz: P.z, m, hit: false, near: !P.dead && Math.hypot(P.x - e.x, P.z - e.z) < e.def.reach + 2 }; floaters.add(P.x, 3.2, P.z, '👁️ 움직이지 마!', 'info'); play(e.ch, 'Spellcast_Raise', { loop: false, restart: true, speed: 1.1 }); }
function wardenTick(e, dt){ const w = e.wd; if(!G.run || roomCleared){ wardenClear(e); return; } w.t -= dt; w.mv += Math.hypot(P.x - w.px, P.z - w.pz); w.px = P.x; w.pz = P.z; const k = Math.min(1, w.mv / WD_MOVE);
  w.m.position.set(P.x, 0.16, P.z); w.m.scale.setScalar(1 + k * 0.4); w.m.material.color.setHex(k > 0.6 ? 0xFF4D4D : 0x4DABF7); w.m.material.opacity = 0.55 + 0.35 * Math.sin(performance.now() / (k > 0.6 ? 40 : 140));
  if(!w.hit && !P.dead && (w.mv > WD_MOVE || P.state === 'dodge')){ w.hit = true; hurtPlayer(e.dmg, e); statAdd('wardenHits'); floaters.add(P.x, 3, P.z, '👁️ 들켰어요!', 'info'); parts.emit(P.x, 0.6, P.z, { n: 10, color: [0x4DABF7, 0xFFFFFF], speed: 4, up: 3, life: 0.4 }); w.t = 0; }
  if(w.t <= 0){ if(!w.hit && w.near && !P.dead){ statAdd('wardenStill'); if((save.stats.wardenStill || 0) >= 15) unlock('wardenStill15'); floaters.add(P.x, 2.8, P.z, '꼼짝 않고 버텼어요', 'info'); } wardenClear(e); } }
function goadClear(e){ if(e.gd){ E.scene.remove(e.gd.m); e.gd = null; } }
function goadStart(e){ if(e.dead || roomCleared || !G.run) return; goadClear(e); statAdd('goadCasts'); const m = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xFFA94D, transparent: true, opacity: 0.85, depthWrite: false }));
  m.position.set(P.x, 0.15, P.z); m.scale.setScalar(1.1); E.scene.add(m); e.gd = { t: GD_T, still: 0, px: P.x, pz: P.z, m, hit: false, near: !!e.gdNear0 }; e.gdNear0 = false; floaters.add(P.x, 3.2, P.z, '🪢 멈추지 마!', 'info'); play(e.ch, '1H_Melee_Attack_Chop', { loop: false, restart: true, speed: 1.1 }); }
function goadTick(e, dt){ const g = e.gd; if(!G.run || roomCleared){ goadClear(e); return; } g.t -= dt; const sp = dt > 0 ? Math.hypot(P.x - g.px, P.z - g.pz) / dt : 99; g.px = P.x; g.pz = P.z;
  if(sp < GD_MOVE && !(P.iframe > 0)) g.still += dt; else g.still = 0; const k = Math.min(1, g.still / GD_STILL);
  g.m.position.set(P.x, 0.15, P.z); g.m.scale.setScalar(1.1 - k * 0.35); g.m.material.color.setHex(k > 0.5 ? 0xFF4D4D : 0xFFA94D); g.m.material.opacity = 0.55 + 0.35 * Math.sin(performance.now() / (k > 0.5 ? 40 : 110));
  if(!g.hit && !P.dead && g.still >= GD_STILL){ g.hit = true; hurtPlayer(e.dmg, e); statAdd('goadHits'); floaters.add(P.x, 3, P.z, '🪢 찰싹!', 'info'); parts.emit(P.x, 0.6, P.z, { n: 10, color: [0xFFA94D, 0xFFFFFF], speed: 4, up: 3, life: 0.4 }); g.t = 0; }
  if(g.t <= 0){ if(!g.hit && g.near && !P.dead){ statAdd('goadDodge'); if((save.stats.goadDodge || 0) >= 15) unlock('goadDodge15'); floaters.add(P.x, 2.8, P.z, '채찍 따돌림!', 'info'); } goadClear(e); } }
const NS_R0 = 4, NS_T = 1, NS_BAND = 0.45; // 올가미 해골: 예고 때 내 자리 중심 반지름 4 고리 → 1초 동안 가운데로 조여요. 고리가 지나가면 맞음(한 번만)
function nooseClear(e){ if(e.ns){ E.scene.remove(e.ns.m); e.ns = null; } }
function nooseStart(e){ if(e.dead || roomCleared || !G.run) return; nooseClear(e); statAdd('nooseCasts'); const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xFF6B6B, transparent: true, opacity: 0.85, depthWrite: false }));
  m.position.set(e.nsX, 0.14, e.nsZ); m.scale.setScalar(NS_R0); E.scene.add(m); e.ns = { x: e.nsX, z: e.nsZ, t: NS_T, m, hit: false, near: !!e.nsNear0 }; e.nsNear0 = false; sfx.magic && sfx.magic(); play(e.ch, '1H_Melee_Attack_Chop', { loop: false, restart: true, speed: 1.2 }); }
function nooseTick(e, dt){ const n = e.ns; if(!G.run || roomCleared){ nooseClear(e); return; } n.t -= dt; const r = Math.max(0, NS_R0 * n.t / NS_T); n.m.scale.setScalar(Math.max(0.05, r)); n.m.material.opacity = 0.6 + 0.3 * Math.sin(performance.now() / 70);
  if(!n.hit && !P.dead && !(P.iframe > 0) && Math.abs(Math.hypot(P.x - n.x, P.z - n.z) - r) < NS_BAND + P.r * 0.5){ n.hit = true; hurtPlayer(e.dmg, e); statAdd('nooseHits'); floaters.add(P.x, 3, P.z, '⭕ 올가미!', 'info'); }
  if(n.t <= 0){ parts.emit(n.x, 0.5, n.z, { n: 10, color: [0xFF6B6B, 0xFFFFFF], speed: 4, up: 3, life: 0.4 }); if(!n.hit && n.near && !P.dead){ statAdd('nooseDodge'); if((save.stats.nooseDodge || 0) >= 15) unlock('nooseDodge15'); floaters.add(P.x, 2.8, P.z, '올가미 탈출!', 'info'); } nooseClear(e); } }
const RK_N = 3, RK_SP = 2.6, RK_W = 1.2, RK_LEN = 14, RK_GAP = 0.5; // 갈퀴 해골: 내 자리를 지나는 나란한 줄 3개(간격 2.6, 폭 1.2, 길이 14) → 0.5초 뒤 줄 사이 오프셋 줄 3개(둘 중 한 번만 맞음)
function rakeLines(e, off){ const a = e.rkA, px = Math.cos(a), pz = -Math.sin(a), L = []; for(let k = 0; k < RK_N; k++){ const o = (k - (RK_N - 1) / 2) * RK_SP + off, cx = e.rkX + px * o, cz = e.rkZ + pz * o; L.push([cx - Math.sin(a) * RK_LEN / 2, cz - Math.cos(a) * RK_LEN / 2, cx + Math.sin(a) * RK_LEN / 2, cz + Math.cos(a) * RK_LEN / 2]); } return L; }
function rakeTele(e, off, t, onDone){ rakeLines(e, off).forEach(([ax, az], i) => tele.rect(ax, az, e.rkA, RK_LEN, RK_W, t, { color: 0x8CE99A, onDone: i === 0 ? onDone : null })); }
function rakeHit(e, off){ for(const [ax, az, bx, bz] of rakeLines(e, off)){ for(let i = 0; i < 6; i++){ const k = i / 5; parts.emit(ax + (bx - ax) * k, 0.4, az + (bz - az) * k, { n: 2, color: [0x8CE99A, 0xC9B79C], speed: 3, up: 2, life: 0.35 }); } }
  sfx.hit && sfx.hit(true); if(e.rkHit || P.dead || P.iframe > 0) return; for(const [ax, az, bx, bz] of rakeLines(e, off)) if(segDist(P.x, P.z, ax, az, bx, bz) < RK_W / 2 + P.r * 0.5){ e.rkHit = true; hurtPlayer(e.dmg, e); statAdd('rakerHits'); floaters.add(P.x, 3, P.z, '🌾 긁힘!', 'info'); return; } }
function rakerStart(e){ if(e.dead || roomCleared || !G.run) return; statAdd('rakerCasts'); e.rkHit = false; rakeHit(e, 0); play(e.ch, '1H_Melee_Attack_Chop', { loop: false, restart: true, speed: 1.3 });
  rakeTele(e, RK_SP / 2, RK_GAP, () => { if(!G.run || roomCleared) return; rakeHit(e, RK_SP / 2); if(!e.rkHit && e.rkNear && !P.dead){ statAdd('rakerDodge'); if((save.stats.rakerDodge || 0) >= 15) unlock('rakerDodge15'); floaters.add(P.x, 2.8, P.z, '이랑 사이로!', 'info'); } e.rkNear = false; }); }
const TL_R = 9, TL_SAFE = 1.3, TL_OFF = 3, TL_N = 3; // 종지기 해골: 해골 둘레 반지름 9 종소리, 내 둘레 3칸에 반지름 1.3 초록 고요 원 3개만 안전
function tollerSpots(e){ const a0 = Math.random() * Math.PI * 2, L = []; for(let i = 0; i < TL_N; i++){ const a = a0 + i * Math.PI * 2 / TL_N; L.push([clamp(P.x + Math.sin(a) * TL_OFF, -arena.R + 1.4, arena.R - 1.4), clamp(P.z + Math.cos(a) * TL_OFF, -arena.R + 1.4, arena.R - 1.4)]); } return L; }
function tollerSafe(e){ return (e.tlSafe || []).some(([x, z]) => Math.hypot(P.x - x, P.z - z) < TL_SAFE + P.r * 0.3); }
function tollerRing(e){ if(e.dead || roomCleared || !G.run) return; statAdd('tollerCasts'); const near = e.tlNear0; e.tlNear0 = false; const cx = e.tlX, cz = e.tlZ;
  FX.shock && FX.shock(cx, cz, TL_R, 0xE8B04B, { dur: 0.45 }); parts.emit(cx, 2, cz, { n: 24, color: [0xE8B04B, 0xFFF3C4, 0xFFFFFF], speed: 8, up: 3, life: 0.6 }); sfx.boom(); shake(0.05);
  const dl = Math.hypot(P.x - cx, P.z - cz), safe = tollerSafe(e); e.tlSafe = null;
  if(dl < TL_R + P.r * 0.5 && !safe && !P.dead && !(P.iframe > 0)){ hurtPlayer(e.dmg, e); statAdd('tollerHits'); floaters.add(P.x, 3, P.z, '🔔 데엥!', 'info'); return; }
  if(near && !P.dead){ statAdd('tollerDodge'); if((save.stats.tollerDodge || 0) >= 15) unlock('tollerDodge15'); if(safe) statAdd('tollerQuiet'); floaters.add(P.x, 3, P.z, safe ? '고요한 자리!' : '종소리 넘김!', 'info'); } }
const ANC_R = 1.7, ANC_W = 1.1, ANC_T = 0.5; // 닻 해골: 예고 시작 때 내 자리에 반지름 1.7 닻 → 박힌 뒤 해골과 닻 사이 폭 1.1 사슬이 0.5초 뒤 끌려옴(둘 중 한 번만 맞음)
function anchorDrop(e){ if(e.dead || roomCleared || !G.run) return; statAdd('anchorCasts'); const near = e.ancNear0; e.ancNear0 = false; const x = e.ancX, z = e.ancZ, ex = e.x, ez = e.z; let hit = false;
  FX.shock(x, z, ANC_R, 0x5C7CFA, { dur: 0.3 }); parts.emit(x, 0.5, z, { n: 12, color: [0x5C7CFA, 0xC9D3DD, 0xFFFFFF], speed: 5, up: 4, life: 0.45 }); sfx.boom(); shake(0.04);
  if(!P.dead && !(P.iframe > 0) && Math.hypot(P.x - x, P.z - z) < ANC_R + P.r * 0.5){ hit = true; hurtPlayer(e.dmg, e); statAdd('anchorHits'); floaters.add(P.x, 3, P.z, '⚓ 닻!', 'info'); }
  const L = Math.hypot(x - ex, z - ez); if(L < 0.5){ if(!hit && near && !P.dead){ statAdd('anchorDodge'); if((save.stats.anchorDodge || 0) >= 15) unlock('anchorDodge15'); } return; }
  tele.rect(ex, ez, Math.atan2(x - ex, z - ez), L, ANC_W, ANC_T, { color: 0x5C7CFA, onDone: () => { if(!G.run || roomCleared) return;
    for(let i = 0; i < 8; i++){ const k = i / 7; parts.emit(x + (ex - x) * k, 0.8, z + (ez - z) * k, { n: 2, color: [0x5C7CFA, 0xC9D3DD], speed: 1.6, up: 0.6, life: 0.3 }); } sfx.hit && sfx.hit(true);
    if(!hit && !P.dead && !(P.iframe > 0) && segDist(P.x, P.z, ex, ez, x, z) < ANC_W / 2 + P.r * 0.5){ hit = true; hurtPlayer(e.dmg, e); statAdd('anchorHits'); floaters.add(P.x, 3, P.z, '⛓ 사슬!', 'info'); }
    if(!hit && near && !P.dead){ statAdd('anchorDodge'); if((save.stats.anchorDodge || 0) >= 15) unlock('anchorDodge15'); floaters.add(P.x, 2.8, P.z, '닻·사슬 비킴!', 'info'); } } }); }
const JV_LEN = 12, JV_W = 1.2, JV_R = 2.6, JV_T = 1.0; // 투창 해골: 길이 12 띠로 창 던짐 → 띠 끝에 꽂힌 창이 1초 뒤 반지름 2.6 폭발(둘 중 한 번만 맞음)
function javelinThrow(e){ if(e.dead || roomCleared || !G.run) return; statAdd('javelinCasts'); const near = e.jvNear0; e.jvNear0 = false; let hit = false; const ux = Math.sin(e.aim), uz = Math.cos(e.aim), dx = P.x - e.x, dz = P.z - e.z, al = dx * ux + dz * uz, pp = Math.abs(dx * uz - dz * ux);
  for(let i = 0; i < 6; i++) parts.emit(e.x + ux * (1 + i * 2), 1.2, e.z + uz * (1 + i * 2), { n: 5, color: [0x74C0FC, 0xFFFFFF], speed: 3, up: 1, life: 0.35 }); sfx.swing && sfx.swing();
  if(al > -0.3 && al < JV_LEN + P.r * 0.5 && pp < JV_W / 2 + P.r * 0.5 && !P.dead && !(P.iframe > 0)){ hit = true; hurtPlayer(e.dmg, e); statAdd('javelinHits'); floaters.add(P.x, 3, P.z, '🔱 창!', 'info'); }
  const x = e.x + ux * JV_LEN, z = e.z + uz * JV_LEN; parts.emit(x, 0.6, z, { n: 8, color: [0x74C0FC, 0xD0EBFF], speed: 3, up: 3, life: 0.4 });
  tele.circle(x, z, JV_R, JV_T, { color: 0x74C0FC, onDone: () => { if(!G.run || roomCleared) return; FX.shock(x, z, JV_R, 0x74C0FC, { dur: 0.3 }); parts.emit(x, 0.5, z, { n: 14, color: [0x74C0FC, 0xFFFFFF, 0x1C7ED6], speed: 6, up: 5, life: 0.5 }); sfx.boom(); shake(0.04);
    if(!hit && !P.dead && !(P.iframe > 0) && Math.hypot(P.x - x, P.z - z) < JV_R + P.r * 0.5){ hit = true; hurtPlayer(e.dmg, e); statAdd('javelinHits'); floaters.add(P.x, 3, P.z, '💥 창 터짐!', 'info'); }
    if(!hit && near && !P.dead){ statAdd('javelinDodge'); if((save.stats.javelinDodge || 0) >= 15) unlock('javelinDodge15'); floaters.add(P.x, 2.8, P.z, '창 비킴!', 'info'); } } }); }
function rollerClear(e){ if(e.rl){ E.scene.remove(e.rl.m); e.rl = null; } }
function rollerStart(e){ if(e.dead || roomCleared || !G.run) return; rollerClear(e); const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 0), new THREE.MeshStandardMaterial({ color: 0x8A7560, roughness: 0.9 })); const ux = Math.sin(e.aim), uz = Math.cos(e.aim); m.position.set(e.x + ux, 1.0, e.z + uz); E.scene.add(m);
  e.rl = { x: e.x + ux, z: e.z + uz, ux, uz, left: RL_LEN, m, hit: false, near: !P.dead && Math.hypot(P.x - e.x, P.z - e.z) < RL_LEN + 1 }; statAdd('rollerCasts'); sfx.warn(); }
function rollerTick(e, dt){ const r = e.rl; if(!G.run || roomCleared){ rollerClear(e); return; } const st = RL_SPD * dt; r.x += r.ux * st; r.z += r.uz * st; r.left -= st; r.m.position.set(r.x, 1.0, r.z); r.m.rotation.x += r.uz * st; r.m.rotation.z -= r.ux * st;
  if(!r.hit && !P.dead && P.iframe <= 0 && Math.hypot(P.x - r.x, P.z - r.z) < RL_R + P.r * 0.6){ r.hit = true; hurtPlayer(e.dmg, e); statAdd('rollerHits'); P.kx = (P.kx || 0) + r.ux * RL_PUSH; P.kz = (P.kz || 0) + r.uz * RL_PUSH; floaters.add(P.x, 3, P.z, '🪨 쿵!', 'info'); }
  if(r.left <= 0){ parts.emit(r.x, 0.8, r.z, { n: 10, color: [0x8A7560, 0xC9B79C], speed: 4, up: 2, life: 0.4 }); if(!r.hit && r.near && !P.dead){ statAdd('rollerDodge'); if((save.stats.rollerDodge || 0) >= 15) unlock('rollerDodge15'); floaters.add(P.x, 2.8, P.z, '바위 비킴!', 'info'); } rollerClear(e); } }
const WISP_T = 4, WISP_SPD = 3.4, WISP_R = 0.55; // 도깨비불 해골: 4초 동안 초속 3.4로 나를 쫓는 불씨, 닿으면 피해 · 구르기(무적) 중에 닿으면 터져요 · 시간이 다 되면 사라져요
function wispClear(e){ if(e.wsp){ E.scene.remove(e.wsp.m); e.wsp = null; } }
function castWisp(e){ if(e.dead || roomCleared || !G.run) return; wispClear(e); const m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), new THREE.MeshBasicMaterial({ color: 0x7AF0FF, transparent: true, opacity: 0.85 })); const x = e.x + Math.sin(e.aim) * 1.2, z = e.z + Math.cos(e.aim) * 1.2; m.position.set(x, 1.1, z); E.scene.add(m); e.wsp = { x, z, t: WISP_T, m }; statAdd('wispCasts'); sfx.magic(); }
function wispEnd(e, how){ const w = e.wsp; if(!w) return; parts.emit(w.x, 1.1, w.z, { n: 12, color: [0x7AF0FF, 0xFFFFFF], speed: 4, up: 2, life: 0.4 }); wispClear(e);
  if(how === 'hit') return; if(!P.dead && G.run && !roomCleared){ if(how === 'pop') statAdd('wispPop'); statAdd('wispDodge'); if((save.stats.wispDodge || 0) >= 15) unlock('wispDodge15'); floaters.add(P.x, 2.8, P.z, how === 'pop' ? '도깨비불 펑!' : '따돌렸어요!', 'info'); } }
function wispTick(e, dt){ const w = e.wsp; if(!G.run || roomCleared){ wispClear(e); return; } w.t -= dt; const dx = P.x - w.x, dz = P.z - w.z, d = Math.hypot(dx, dz) || 1;
  if(d > 0.05){ w.x += dx / d * WISP_SPD * dt; w.z += dz / d * WISP_SPD * dt; } w.m.position.set(w.x, 1.1 + Math.sin(performance.now() / 150) * 0.12, w.z); w.m.material.opacity = 0.6 + 0.3 * Math.sin(performance.now() / 90);
  if(!P.dead && Math.hypot(P.x - w.x, P.z - w.z) < WISP_R + P.r * 0.5){ if(P.iframe > 0){ wispEnd(e, 'pop'); return; } hurtPlayer(e.dmg, e); statAdd('wispHits'); floaters.add(P.x, 3, P.z, '🔵 도깨비불!', 'info'); wispEnd(e, 'hit'); return; }
  if(w.t <= 0) wispEnd(e, 'fade'); }
const FS_N = 6, FS_STEP = 1.5, FS_R = 1.1, FS_T0 = 0.3, FS_GAP = 0.16; // 균열 해골: 앞쪽 1.5 간격으로 원 6개가 해골 쪽부터 0.16초씩 차례로 터져요(한 번만 맞음)
function fissureStart(e){ if(e.dead || roomCleared || !G.run) return; statAdd('fissureCasts'); const near = e.fsNear0; e.fsNear0 = false; e.fsHit = false; let left = FS_N; const ux = Math.sin(e.aim), uz = Math.cos(e.aim), ox = e.x, oz = e.z; sfx.boom(); shake(0.05);
  for(let i = 0; i < FS_N; i++){ const x = ox + ux * (1.2 + i * FS_STEP), z = oz + uz * (1.2 + i * FS_STEP);
    tele.circle(x, z, FS_R, FS_T0 + i * FS_GAP, { color: 0xE08A3A, onDone: () => { if(!G.run || roomCleared) return; left--;
      if(!e.fsHit && !P.dead && !(P.iframe > 0) && Math.hypot(P.x - x, P.z - z) < FS_R + P.r * 0.5){ e.fsHit = true; hurtPlayer(e.dmg, e); statAdd('fissureHits'); floaters.add(P.x, 3, P.z, '🪓 땅 갈라짐!', 'info'); }
      FX.shock(x, z, FS_R, 0xE08A3A, { dur: 0.25 }); parts.emit(x, 0.3, z, { n: 8, color: [0xE08A3A, 0x8A5A3A], speed: 4, up: 5, life: 0.45 });
      if(left <= 0 && near && !e.fsHit && !P.dead){ statAdd('fissureDodge'); if((save.stats.fissureDodge || 0) >= 15) unlock('fissureDodge15'); floaters.add(P.x, 2.8, P.z, '갈라짐 비킴!', 'info'); } } }); } }
const GL_LEN = 8, GL_W = 3.2, GL_PUSH = 16, GL_K = 0.6; // 돌풍 해골: 길이 8·폭 3.2 띠 안이면 피해 ×0.6 + 멀리 날려 보내요
function galeBlast(e){ if(e.dead || roomCleared || !G.run) return; statAdd('galeCasts'); const near = e.glNear0; e.glNear0 = false; const ux = Math.sin(e.aim), uz = Math.cos(e.aim), dx = P.x - e.x, dz = P.z - e.z, al = dx * ux + dz * uz, pp = Math.abs(dx * uz - dz * ux);
  for(let i = 0; i < 4; i++) parts.emit(e.x + ux * (1.5 + i * 2), 1, e.z + uz * (1.5 + i * 2), { n: 8, color: [0xBFE8FF, 0xFFFFFF], speed: 4, up: 1, life: 0.5 }); sfx.magic && sfx.magic();
  if(al > -0.3 && al < GL_LEN + P.r * 0.5 && pp < GL_W / 2 + P.r * 0.5 && !P.dead && !(P.iframe > 0)){ hurtPlayer(Math.round(e.dmg * GL_K), e); P.kx += ux * GL_PUSH; P.kz += uz * GL_PUSH; statAdd('galeHits'); floaters.add(P.x, 3, P.z, '💨 돌풍!', 'info'); return; }
  if(near && !P.dead){ statAdd('galeDodge'); if((save.stats.galeDodge || 0) >= 15) unlock('galeDodge15'); floaters.add(P.x, 3, P.z, '바람 비킴!', 'info'); } }
const TP_R = 7, TP_SAFE = 1.9; // 폭풍눈 해골: 반지름 7 안을 폭풍이 휩쓸지만 해골 곁 1.9 안(폭풍의 눈)은 안전해요
function tempestBlast(e){ if(e.dead || roomCleared || !G.run) return; statAdd('tpCasts'); const dl = Math.hypot(P.x - e.x, P.z - e.z), near = e.tpNear0; e.tpNear0 = false;
  FX.shock && FX.shock(e.x, e.z, TP_R, 0x7FE0C0); parts.emit(e.x, 1.2, e.z, { n: 26, color: [0x7FE0C0, 0xFFFFFF], speed: 9, up: 2, life: 0.6 }); sfx.magic && sfx.magic();
  if(dl < TP_R + P.r * 0.5 && dl > TP_SAFE && !P.dead && !(P.iframe > 0)){ hurtPlayer(e.dmg, e); statAdd('tpHits'); floaters.add(P.x, 3, P.z, '🌀 폭풍!', 'info'); return; }
  if(near && !P.dead){ statAdd('tpDodge'); if((save.stats.tpDodge || 0) >= 15) unlock('tpDodge15'); if(dl <= TP_SAFE) statAdd('tpEye'); floaters.add(P.x, 3, P.z, dl <= TP_SAFE ? '폭풍의 눈!' : '폭풍 넘김!', 'info'); } }
const RB_N = 3, RB_R0 = 1.7, RB_R1 = 5, RB_SPIN = 3, RB_T = 1.6, RB_HIT = 0.7, RB_CD = 0.8; // 칼날 고리 해골: 칼날 3개가 반지름 1.7로 늘 돌고, 펼치면 1.6초 동안 5까지 커졌다 돌아와요
function rbRad(e){ return e.rbT > 0 ? RB_R0 + (RB_R1 - RB_R0) * Math.sin(Math.PI * (1 - e.rbT / RB_T)) : RB_R0; }
function rbClear(e){ if(e.rbM){ for(const m of e.rbM) E.scene.remove(m); e.rbM = null; } }
function rbStart(e){ if(e.dead || roomCleared || !G.run) return; e.rbT = RB_T; e.rbHitW = false; e.rbNear = !P.dead && (e.rbNear0 || Math.hypot(P.x - e.x, P.z - e.z) < RB_R1 + 1); e.rbNear0 = false; statAdd('rbCasts'); sfx.hit && sfx.hit(true); play(e.ch, '1H_Melee_Attack_Chop', { loop: false, restart: true, speed: 1.2 }); }
function rbTick(e, dt){
  if(!e.rbM){ e.rbM = []; for(let i = 0; i < RB_N; i++){ const m = new THREE.Mesh(geoStar, mat(0xDDE6F0)); m.scale.set(0.42, 0.16, 0.42); E.scene.add(m); e.rbM.push(m); } }
  e.rbA = (e.rbA || 0) + dt * RB_SPIN * (e.rbT > 0 ? 1.6 : 1); if(e.rbT > 0){ e.rbT -= dt; if(e.rbT <= 0){ e.rbT = 0; e.cd = e.def.cd; if(!e.rbHitW && e.rbNear && !P.dead && G.run && !roomCleared){ statAdd('rbDodge'); if((save.stats.rbDodge || 0) >= 15) unlock('rbDodge15'); floaters.add(P.x, 2.8, P.z, '고리 피함!', 'info'); } } }
  if(e.rbCd > 0) e.rbCd -= dt; const R = rbRad(e), spawning = e.state === 'spawn';
  for(let i = 0; i < RB_N; i++){ const a = e.rbA + i * Math.PI * 2 / RB_N, bx = e.x + Math.sin(a) * R, bz = e.z + Math.cos(a) * R, m = e.rbM[i]; m.position.set(bx, 1.0, bz); m.rotation.y = a * 3; m.visible = !spawning;
    if(!spawning && !(e.rbCd > 0) && !P.dead && P.iframe <= 0 && G.run && !roomCleared && Math.hypot(P.x - bx, P.z - bz) < RB_HIT + P.r * 0.5){ e.rbCd = RB_CD; if(e.rbT > 0) e.rbHitW = true; hurtPlayer(Math.round(e.dmg * 0.7), e); statAdd('rbHits'); parts.emit(bx, 1, bz, { n: 6, color: [0xDDE6F0, 0xFFFFFF], speed: 3, up: 1, life: 0.3 }); } } }
const FB_N = 5, FB_A = 0.7, FB_LEN = 11, FB_W = 0.7, FB_SPD = 13, FB_CHK = 1.2; // 부채 화살 해골: ±0.7 부채꼴 화살 5발
function fanbowTele(e, t){ for(let i = 0; i < FB_N; i++) tele.rect(e.x, e.z, e.aim - FB_A + 2 * FB_A * i / (FB_N - 1), FB_LEN, FB_W, t, { color: 0x34C759 }); }
function fanbowShoot(e){ if(e.dead || roomCleared || !G.run) return; e.fbHit = false; e.fbNear = !P.dead && Math.hypot(P.x - e.x, P.z - e.z) < FB_LEN + 1; e.fbChk = FB_CHK; statAdd('fanbowShots');
  for(let i = 0; i < FB_N; i++) shoot(e.x, e.z, e.aim - FB_A + 2 * FB_A * i / (FB_N - 1), { team: 'e', speed: FB_SPD, dmg: e.dmg, r: 0.35, kind: 'arrow', life: FB_LEN / FB_SPD + 0.1, fbOwner: e }); sfx.magic(); }
function fanbowTick(e, dt){ e.fbChk -= dt; if(e.fbChk > 0) return; e.fbChk = null;
  if(!e.fbHit && e.fbNear && !P.dead && G.run && !roomCleared){ statAdd('fanbowDodge'); if((save.stats.fanbowDodge || 0) >= 15) unlock('fanbowDodge15'); floaters.add(P.x, 2.8, P.z, '화살 피함!', 'info'); } }
function crossTick(e, dt){ e.crT -= dt; if(e.crT > 0) return; crossHit(e, e.crA + Math.PI / 4); e.crT = null; e.cd = e.def.cd;
  if(!e.crHit && e.crNear && !P.dead && G.run && !roomCleared){ statAdd('crossDodge'); if((save.stats.crossDodge || 0) >= 15) unlock('crossDodge15'); floaters.add(P.x, 2.8, P.z, '칼날 피함!', 'info'); } }
const FL_LEN = 9, FL_W = 1.2, FL_DASH = 0.45, FL_R = 0.8, FL_T = 3, FL_GAP = 0.6, FL_NEAR = 4; // 불길 해골: 주황 줄 예고 → 0.45초 돌진하며 불길 자국(반지름 0.8, 3초)
function flamerDash(e){ if(e.dead || roomCleared || !G.run) return; e.flT = FL_DASH; e.flA = e.aim; e.flDrop = 0; e.flHit = false; const bx = e.x + Math.sin(e.aim) * FL_LEN, bz = e.z + Math.cos(e.aim) * FL_LEN;
  e.flNear = !P.dead && segDist(P.x, P.z, e.x, e.z, bx, bz) < FL_NEAR; e.flChk = 0; statAdd('flamerDashes'); sfx.warn(); play(e.ch, 'Running_C', { loop: true, restart: true, speed: 2 }); }
function flamerTick(e, dt){
  if(e.flBurnCd > 0) e.flBurnCd -= dt;
  if(e.flT > 0){ e.flT -= dt; const sp = FL_LEN / FL_DASH, R = arena ? arena.R - 1.2 : 99; e.x += Math.sin(e.flA) * sp * dt; e.z += Math.cos(e.flA) * sp * dt; const l = Math.hypot(e.x, e.z); if(l > R){ e.x *= R / l; e.z *= R / l; } e.face = e.flA;
    e.flDrop -= sp * dt; if(e.flDrop <= 0){ e.flDrop = FL_GAP; const m = new THREE.Mesh(new THREE.CircleGeometry(FL_R, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xFF6A1A, transparent: true, opacity: 0.5, depthWrite: false, fog: false })); m.position.set(e.x, 0.05, e.z); E.scene.add(m);
      hazards.push({ x: e.x, z: e.z, r: FL_R, t: FL_T, max: FL_T, dps: 0, kind: 'flametrail', team: 'e', mesh: m, owner: e, dmg: e.dmg, tick: 0 }); }
    if(!e.flHit && !P.dead && P.iframe <= 0 && Math.hypot(P.x - e.x, P.z - e.z) < e.r + P.r + 0.2){ e.flHit = true; hurtPlayer(e.dmg, e); statAdd('flamerHits'); }
    if(e.flT <= 0){ e.flT = 0; e.flChk = FL_T + 0.2; e.cd = e.def.cd; } return true; }
  if(e.flChk > 0){ e.flChk -= dt; if(e.flChk <= 0){ e.flChk = 0; if(e.flNear && !e.flHit && !P.dead && G.run && !roomCleared){ statAdd('flamerDodge'); if((save.stats.flamerDodge || 0) >= 15) unlock('flamerDodge15'); floaters.add(P.x, 2.8, P.z, '불길 피함!', 'info'); } } }
  return false; }
const PB_SPD = 9, PB_BOUNCE = 3, PB_NEAR = 2.4; // 핀볼 해골: 구슬이 아레나 벽에 3번까지 튕겨요. 2.4 안을 스치고 안 맞으면 흘려보내기
const LH_ARC = Math.PI, LH_T = 1.4, LH_LEN = 9, LH_W = 0.9; // 등대 해골: 길이 9 빛줄기를 1.4초 동안 반 바퀴(180°) 휘둘러요
function beaconStart(e){ if(e.dead || roomCleared || !G.run) return; e.lhT = 0; e.lhX = e.x; e.lhZ = e.z; e.lhHit = false; e.lhNear = Math.hypot(P.x - e.x, P.z - e.z) < LH_LEN + 1; e.lhA0 = e.aim - e.lhDir * LH_ARC / 2;
  e.lhTg = tele.rect(e.x, e.z, e.lhA0, LH_LEN, LH_W, LH_T, { color: 0xFFE14A }); sfx.magic(); statAdd('beaconCasts'); play(e.ch, 'Spellcast_Long', { loop: false, restart: true, speed: 1 }); }
function beaconTick(e, dt){ e.lhT += dt; const k = Math.min(1, e.lhT / LH_T), a = e.lhA0 + e.lhDir * LH_ARC * k, bx = e.lhX + Math.sin(a) * LH_LEN, bz = e.lhZ + Math.cos(a) * LH_LEN;
  if(e.lhTg){ e.lhTg.grp.rotation.y = a; e.lhTg.ang = a; }
  if(Math.random() < dt * 30) parts.emit(e.lhX + Math.sin(a) * LH_LEN * Math.random(), 0.6, e.lhZ + Math.cos(a) * LH_LEN * Math.random(), { n: 1, color: [0xFFF07A, 0xFFFFFF], speed: 1, up: 1.5, life: 0.3 });
  if(!e.lhHit && !P.dead && !(P.iframe > 0) && segDist(P.x, P.z, e.lhX, e.lhZ, bx, bz) < LH_W / 2 + P.r * 0.4){ e.lhHit = true; hurtPlayer(e.dmg, e); statAdd('beaconHits'); }
  if(e.lhT >= LH_T){ e.lhT = null; e.lhTg = null; if(!e.lhHit && e.lhNear && !P.dead && G.run && !roomCleared){ statAdd('beaconDodge'); if((save.stats.beaconDodge || 0) >= 15) unlock('beaconDodge15'); floaters.add(P.x, 2.8, P.z, '빛줄기 넘기!', 'info'); } } }
const COMET_N = 3, COMET_GAP = 0.5, COMET_R = 1.8, COMET_FALL = 0.9; // 별똥 해골: 내 자리에 별똥 3개를 0.5초 간격으로, 노란 원(반지름 1.8) 0.9초 뒤 떨어져요
function cometCast(e){ if(e.dead || roomCleared || !G.run) return; e.cmLeft = COMET_N; e.cmHit = false; statAdd('cometCasts'); sfx.magic(); play(e.ch, 'Spellcast_Shoot', { loop: false, restart: true, speed: 1 });
  for(let i = 0; i < COMET_N; i++) later(i * COMET_GAP, () => { if(!G.run || roomCleared){ e.cmLeft = 0; return; } const x = P.x, z = P.z; dropFx(x, z, COMET_FALL, 0xFFE27A);
    tele.circle(x, z, COMET_R, COMET_FALL, { color: 0xFFD23F, onDone: () => { if(!G.run || roomCleared){ e.cmLeft = 0; return; } e.cmLeft--;
      if(!e.cmHit && !P.dead && !(P.iframe > 0) && Math.hypot(P.x - x, P.z - z) < COMET_R + P.r * 0.5){ e.cmHit = true; hurtPlayer(e.dmg, { x, z }); statAdd('cometHits'); }
      FX.shock(x, z, COMET_R, 0xFFD23F, { dur: 0.3 }); parts.emit(x, 0.4, z, { n: 12, color: [0xFFD23F, 0xFFF3C4], speed: 5, up: 4, life: 0.5 }); sfx.boom(); shake(0.06);
      if(e.cmLeft <= 0 && !e.cmHit && !P.dead){ statAdd('cometDodge'); if((save.stats.cometDodge || 0) >= 15) unlock('cometDodge15'); floaters.add(P.x, 2.8, P.z, '다 피했어요!', 'info'); } } }); }); }
const RIP_R = 8, RIP_T = 1.1, RIP_W = 0.7; // 땅울림 해골: 도끼로 땅을 찍어 반지름 8까지 퍼지는 충격파 고리(1.1초), 고리 띠(±0.7)에 닿으면 피해. 구르기로 넘어요
function rippleStart(e){ if(e.dead || roomCleared || !G.run) return; e.ripT = 0; e.ripX = e.x; e.ripZ = e.z; e.ripHit = false; e.ripNear = Math.hypot(P.x - e.x, P.z - e.z) < RIP_R + 1;
  FX.shock(e.x, e.z, RIP_R, 0xFFB020, { dur: RIP_T }); FX.shock(e.x, e.z, 1.6, 0xFFE7B8, { dur: 0.3 }); sfx.hit && sfx.hit(true); shake(0.18); play(e.ch, '1H_Melee_Attack_Chop', { loop: false, restart: true, speed: 1.2 });
  parts.emit(e.x, 0.3, e.z, { n: 14, color: [0xC8A060, 0xFFE7B8], speed: 5, up: 3, life: 0.5 }); floaters.add(e.x, 3, e.z, '쿵!', 'info'); statAdd('rippleCasts'); }
function rippleTick(e, dt){ e.ripT += dt; const k = Math.min(1, e.ripT / RIP_T), rad = RIP_R * (1 - Math.pow(1 - k, 2.4)), dl = Math.hypot(P.x - e.ripX, P.z - e.ripZ);
  if(!e.ripHit && !P.dead && !(P.iframe > 0) && Math.abs(dl - rad) < RIP_W + P.r * 0.4){ e.ripHit = true; hurtPlayer(e.dmg, e); statAdd('rippleHits'); }
  if(e.ripT >= RIP_T){ e.ripT = 0; if(!e.ripHit && e.ripNear && !P.dead && G.run && !roomCleared){ statAdd('rippleDodge'); if((save.stats.rippleDodge || 0) >= 15) unlock('rippleDodge15'); floaters.add(P.x, 2.8, P.z, '넘었어요!', 'info'); } e.ripX = null; } }
const LEECH_T = 3, LEECH_TICK = 0.6, LEECH_BREAK = 9, LEECH_K = 0.5, LEECH_HEAL = 2; // 흡혈 사슬 해골: 사슬 3초, 0.6초마다 피해 ×0.5, 준 피해 ×2만큼 회복, 9 넘게 멀어지거나 구르면 끊김
function leechStart(e){ if(e.dead || roomCleared || !G.run || P.dead) return; e.leechT = LEECH_T; e.leechTick = 0.3;
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1), new THREE.MeshBasicMaterial({ color: 0xE0304A, transparent: true, opacity: 0.85, fog: false })); E.scene.add(m); e.leechBeam = m;
  sfx.magic(); floaters.add(P.x, 3, P.z, '🩸 사슬!', 'info'); statAdd('leechCasts'); }
function leechEnd(e, broke){ if(!(e.leechT > 0) && !e.leechBeam) return; e.leechT = 0; if(e.leechBeam){ E.scene.remove(e.leechBeam); e.leechBeam.geometry.dispose(); e.leechBeam.material.dispose(); e.leechBeam = null; }
  if(broke){ statAdd('leechBreak'); if((save.stats.leechBreak || 0) >= 15) unlock('leechBreak15'); floaters.add(P.x, 3, P.z, '사슬 끊기!', 'crit'); parts.emit(P.x, 1.2, P.z, { n: 12, color: [0xE0304A, 0xFFFFFF], speed: 5, up: 2, life: 0.4 }); } }
function leechTick(e, dt){
  if(roomCleared || !G.run || P.dead){ leechEnd(e, false); return; }
  e.leechT -= dt; const dx = P.x - e.x, dz = P.z - e.z, L = Math.hypot(dx, dz);
  if(P.state === 'dodge' || L > LEECH_BREAK){ leechEnd(e, true); return; }
  if(e.leechBeam){ const b = e.leechBeam; b.position.set(e.x + dx / 2, 1.3, e.z + dz / 2); b.rotation.y = Math.atan2(dx, dz); b.scale.set(1 + Math.random() * 0.5, 1 + Math.random() * 0.5, L); b.material.opacity = 0.6 + Math.random() * 0.35; }
  if(Math.random() < dt * 8){ const k = Math.random(); parts.emit(P.x - dx * k, 1.3, P.z - dz * k, { n: 1, color: [0xE0304A, 0xFF8A9A], speed: 1, up: 0.5, life: 0.3 }); }
  e.leechTick -= dt; if(e.leechTick <= 0){ e.leechTick = LEECH_TICK; if(P.iframe <= 0){ const amt = Math.max(1, Math.round(e.dmg * LEECH_K)); hurtPlayer(amt, e); e.hp = Math.min(e.maxHp, e.hp + amt * LEECH_HEAL); statAdd('leechHits'); floaters.add(e.x, 2.8, e.z, '+' + amt * LEECH_HEAL, 'info'); } }
  if(e.leechT <= 0) leechEnd(e, false); }
const VORT_R = 4.6, VORT_T = 3, VORT_PULL = 3.4, VORT_CORE = 1.1, VORT_HIT_CD = 0.8; // 회오리 해골: 내 자리에 반지름 4.6 회오리 3초, 안이면 가운데로 끌림, 가운데 1.1 안이면 피해
function castVortex(e){
  if(e.dead || roomCleared || !G.run) return; const x = e.vx, z = e.vz;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(VORT_R, 0.06, 6, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2FD8A8, transparent: true, opacity: 0.9, fog: false })); ring.position.set(x, 0.15, z); E.scene.add(ring);
  const armGeo = new THREE.BoxGeometry(0.08, 0.06, VORT_R * 0.9), armMat = new THREE.MeshBasicMaterial({ color: 0xBFFFEA, transparent: true, opacity: 0.6, fog: false });
  for(let i = 0; i < 4; i++){ const a = new THREE.Mesh(armGeo, armMat); a.rotation.y = i / 4 * TAU; a.position.set(Math.sin(a.rotation.y) * VORT_R * 0.45, 0, Math.cos(a.rotation.y) * VORT_R * 0.45); a.rotation.y += 0.5; ring.add(a); }
  const core = new THREE.Mesh(new THREE.CylinderGeometry(VORT_CORE, VORT_CORE * 0.4, 1.6, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x2FD8A8, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, fog: false })); core.position.y = 0.8; ring.add(core);
  hazards.push({ x, z, r: VORT_R, t: VORT_T, max: VORT_T, dps: 0, kind: 'vortex', team: 'e', mesh: ring, owner: e, dmg: e.dmg, hitCd: 0, inside: false, hit: false, done: false });
  FX.shock(x, z, VORT_R, 0x2FD8A8, { dur: 0.4 }); sfx.magic(); floaters.add(x, 3, z, '휘이잉!', 'info'); statAdd('vortexCasts');
}
function vortexUp(e){ return hazards.some(h => h.kind === 'vortex' && h.owner === e && h.t > 0); }
const HUSH_R = 3.2, HUSH_T = 3; // 침묵 해골: 내 자리에 남보라 원(고정) → 끝날 때 안이면 3초 동안 기술·필살기 막힘
function hushCast(e){
  if(e.dead || roomCleared || !G.run) return; const x = e.hx, z = e.hz; FX.shock(x, z, HUSH_R, 0x8E8EF0, { dur: 0.4 }); sfx.magic();
  parts.emit(x, 1, z, { n: 18, color: [0x8E8EF0, 0xFFFFFF], speed: 4, up: 2, life: 0.5 });
  const dl = Math.hypot(P.x - x, P.z - z);
  if(dl < HUSH_R + P.r * 0.5 && !(P.iframe > 0) && !P.dead){ P.hushT = HUSH_T; P.skillCd = Math.max(P.skillCd, HUSH_T); hurtPlayer(e.dmg, e); statAdd('hushHits'); floaters.add(P.x, 3, P.z, '🔇 침묵!', 'info'); }
  else if(!P.dead && dl < HUSH_R + 4){ statAdd('hushDodge'); if((save.stats.hushDodge || 0) >= 15) unlock('hushDodge15'); floaters.add(P.x, 2.8, P.z, '빠져나감!', 'info'); } }
function warpStrike(e){
  const ox = e.x, oz = e.z, x = e.wtx, z = e.wtz; parts.emit(ox, 1.4, oz, { n: 22, color: [0xB06BFF, 0xFFFFFF], speed: 5, up: 3, life: 0.6 });
  e.x = x; e.z = z; if(e.ch && e.ch.obj) e.ch.obj.position.set(x, 0, z); e.warped = true;
  parts.emit(x, 1.4, z, { n: 22, color: [0xB06BFF, 0xFFFFFF], speed: 5, up: 3, life: 0.6 }); FX.shock(x, z, WARP_R, 0xB06BFF, { dur: 0.35 }); sfx.magic(); shake(0.12);
  play(e.ch, '1H_Melee_Attack_Chop', { loop: false, restart: true, speed: 1.4 });
  const inR = Math.hypot(P.x - x, P.z - z) < WARP_R + P.r * 0.5;
  if(inR && !(P.iframe > 0)) hurtPlayer(Math.round(e.dmg * WARP_K), { x, z });
  else if(!P.dead){ statAdd('warpDodge'); if((save.stats.warpDodge || 0) >= 15) unlock('warpDodge15'); floaters.add(P.x, 2.8, P.z, '휙!', 'info'); }
}
const PYLON_LIFE = 12, PYLON_MIN = 2, PYLON_MAX = 15, PYLON_W = 0.55, PYLON_HIT_CD = 0.7; // 번개 기둥 해골: 기둥 12초, 2~15 거리에서 줄이 이어져요
function plantPylon(e){
  if(e.dead || roomCleared || !G.run) return; e.planted = true;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.2, 8), new THREE.MeshBasicMaterial({ color: 0xFFE14D, fog: false }));
  post.position.set(e.x, 1.1, e.z); E.scene.add(post);
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 1), new THREE.MeshBasicMaterial({ color: 0xFFF3A0, transparent: true, opacity: 0.9, depthWrite: false, fog: false }));
  beam.visible = false; post.add(beam);
  hazards.push({ x: e.x, z: e.z, r: 0, t: PYLON_LIFE, max: PYLON_LIFE, dps: 0, kind: 'pylon', team: 'e', mesh: post, beam, owner: e, dmg: e.dmg, hitCd: 0, dodgeCd: 0, on: false });
  FX.shock(e.x, e.z, 1.4, 0xFFE14D, { dur: 0.35 }); parts.emit(e.x, 1.6, e.z, { n: 14, color: [0xFFE14D, 0xFFFFFF], speed: 4, up: 3, life: 0.5 }); sfx.zap(); floaters.add(e.x, 2.8, e.z, '찌지직!', 'info');
}
function pylonBeamOn(e){ return hazards.some(h => h.kind === 'pylon' && h.owner === e && h.t > 0 && h.on); }
function segDist(px, pz, ax, az, bx, bz){ const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1; const k = clamp(((px - ax) * dx + (pz - az) * dz) / L2, 0, 1); return Math.hypot(px - ax - dx * k, pz - az - dz * k); }
function frostRing(e){ if(e.dead) return; e.frosted = true; shockRing(e.x, e.z, 0.6, FROST_R, FROST_T, e.dmg, 0x9CE6FF); const h = hazards[hazards.length - 1]; h.frost = true; parts.emit(e.x, 1, e.z, { n: 14, color: [0x9CE6FF, 0xFFFFFF], speed: 4, up: 2, life: 0.6 }); sfx.freeze(); }
function raiseBones(e){
  if(e.dead || roomCleared) return; e.raised = true; const have = enemies.filter(o => !o.dead && o.raisedBy === e).length;
  for(let i = 0; i < Math.min(RAISE_N, RAISE_MAX - have); i++){ const a = e.face + (i ? 1 : -1) * 1.2, x = e.x + Math.sin(a) * 1.8, z = e.z + Math.cos(a) * 1.8;
    const o = spawnEnemy('minion', x, z); o.raisedBy = e; o.hp = o.maxHp = o.maxHp * 0.6; parts.emit(x, 0.4, z, { n: 12, color: [0x66F0FF, 0xFFFFFF], speed: 3, up: 4, life: 0.6 }); }
  FX.shock(e.x, e.z, 2.4, 0x66F0FF, { dur: 0.4 }); floaters.add(e.x, 2.8, e.z, '일어나라!', 'info');
}
function dropMine(e){
  const m = new THREE.Mesh(new THREE.CircleGeometry(0.85, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: mineTexture(), transparent: true, opacity: 0.5, depthWrite: false, fog: false }));
  m.position.set(e.x, 0.06, e.z); E.scene.add(m); hazards.push({ x: e.x, z: e.z, r: MINE_TRIG, t: MINE_LIFE, max: MINE_LIFE, dps: 0, kind: 'mine', team: 'e', mesh: m, tick: 0, arm: MINE_ARM, owner: e, dmg: e.dmg });
  e.mined = true; e.cd = MINE_CD; e.state = 'cool'; e.t = 0.5; parts.emit(e.x, 0.4, e.z, { n: 8, color: [0x8A8F9C, 0xFF5A3D], speed: 2.5, up: 1.5, life: 0.4 }); sfx.warn();
}
function mineBoom(h){ if(!G.run) return; FX.shock(h.x, h.z, MINE_R, 0xFF3B30, { dur: 0.35 }); parts.emit(h.x, 0.6, h.z, { n: 22, color: [0xFF5A3D, 0xFFD23F, 0x4A4E5A], speed: 8, up: 4, life: 0.55 }); sfx.boom(); shake(0.12);
  if(P.dead) return; if(Math.hypot(P.x - h.x, P.z - h.z) < MINE_R + P.r * 0.3 && !(P.iframe > 0)) hurtPlayer(h.dmg * 1.3, { x: h.x, z: h.z });
  else { statAdd('mineEscape'); if((save.stats.mineEscape || 0) >= 10) unlock('mine10'); floaters.add(P.x, 2.6, P.z, '지뢰 피했어요!', 'heal'); } }
function netThrow(e){
  if(P.dead) return; const x = P.x, z = P.z, R = 2.3; sfx.magic(); FX.shock(e.x, e.z, 1.2, 0xB48CFF, { dur: 0.3 });
  for(let i = 1; i <= 8; i++){ const k = i / 8; parts.emit(e.x + (x - e.x) * k, 1.2 + Math.sin(k * Math.PI) * 2, e.z + (z - e.z) * k, { n: 1, color: [0xB48CFF, 0xFFFFFF], speed: 0.4, up: 0, life: 0.5, grav: 0 }); }
  tele.circle(x, z, R, 0.75, { color: 0xB48CFF, onDone: () => { if(!G.run) return;
    const m = new THREE.Mesh(new THREE.CircleGeometry(R, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9A6BFF, map: webTexture(), transparent: true, opacity: 0.85, depthWrite: false, fog: false }));
    m.position.set(x, 0.05, z); E.scene.add(m); hazards.push({ x, z, r: R, t: 6, max: 6, dps: 0, kind: 'web', team: 'e', mesh: m, tick: 0 });
    parts.emit(x, 0.5, z, { n: 14, color: [0xB48CFF, 0xFFFFFF], speed: 4, up: 2, life: 0.5 });
    const hit = Math.hypot(P.x - x, P.z - z) < R + P.r * 0.4 && !(P.iframe > 0) && !P.dead;
    if(hit){ hurtPlayer(e.dmg, { x, z }); P.webT = 0.6; floaters.add(P.x, 2.6, P.z, '그물에 걸렸어요!', 'crit'); }
    else if(!P.dead){ statAdd('webDodge'); if((save.stats.webDodge || 0) >= 10) unlock('web10'); floaters.add(P.x, 2.6, P.z, '그물 피했어요!', 'heal'); } } });
  e.state = 'cool'; e.t = 1.0; e.stunVuln = true; later(1.0, () => { e.stunVuln = false; }); play(e.ch, 'Hit_B', { loop: false, restart: true, speed: 0.5 });
}
// 별똥: 0.38초 간격으로 그때 플레이어가 있는 자리에 노란 원 → 떨어져요. 네 개 다 안 맞으면 피한 것
function starfall(e){
  const vol = { hit: false, left: 4 }; FX.shock(e.x, e.z, 1.4, 0xFFD23D, { dur: 0.35 }); sfx.magic();
  for(let i = 0; i < 4; i++) later(i * 0.38, () => {
    if(P.dead){ vol.left--; return; } const x = P.x, z = P.z, R = 1.55;
    tele.circle(x, z, R, 0.85, { color: 0xFFD23D, onDone: () => {
      const hit = Math.hypot(P.x - x, P.z - z) < R + P.r * 0.5 && !(P.iframe > 0) && !P.dead; if(hit){ vol.hit = true; hurtPlayer(e.dmg, { x, z }); }
      FX.shock(x, z, R, 0xFFD23D, { dur: 0.3 }); parts.emit(x, 0.4, z, { n: 16, color: [0xFFD23D, 0xFFF6C8, 0xFFFFFF], speed: 6, up: 5, life: 0.6 }); sfx.boom();
      if(--vol.left === 0 && !vol.hit && !P.dead){ statAdd('starDodge'); if((save.stats.starDodge || 0) >= 10) unlock('star10'); floaters.add(P.x, 2.6, P.z, '별똥 다 피했어요!', 'heal'); } } });
    parts.emit(x, 6, z, { n: 6, color: [0xFFD23D, 0xFFFFFF], speed: 1, up: -6, life: 0.7, grav: 0 }); });
  e.state = 'cool'; e.t = 1.0; e.stunVuln = true; later(1.0, () => { e.stunVuln = false; }); play(e.ch, 'Hit_B', { loop: false, restart: true, speed: 0.5 });
}
// 폭탄: 터지면 주변 해골은 크게, 직접 터뜨렸으면 플레이어도 다쳐요
function bombBlast(e, byPlayer){
  const x = e.x, z = e.z, R = 2.9; let killed = 0;
  for(const o of enemies){ if(o === e || o.dead || o.boss && !byPlayer) continue; if(Math.hypot(o.x - x, o.z - z) < R + o.r){ const was = o.dead; damageEnemy(o, (byPlayer ? 60 : 20) * scaleFor().hp * 0.6 + G.run.stats.atk * (byPlayer ? 2 : 0), { push: 2.2, fx: x, fz: z, noProc: true, noUlt: true }); if(!was && o.dead) killed++; } }
  if(!byPlayer) areaHitPlayer(x, z, R, e.dmg);
  FX.burst(x, 1, z, 0xFF9A3D, 6, 0.3); FX.shock(x, z, R, 0xFF7A2B, { dur: 0.45 }); FX.scorch(x, z, 2.6);
  parts.emit(x, 0.8, z, { n: 36, color: [0xFF9A3D, 0xFFD23F, 0x3A3A44, 0xFFFFFF], speed: 10, up: 5, life: 0.8, size: 1.5 });
  shake(0.4); sfx.boom(); hitstop = Math.max(hitstop, 0.04);
  if(byPlayer && killed >= 3) unlock('chainboom');
  if(byPlayer && killed >= 2) floaters.add(x, 3, z, `연쇄 ${killed}!`, 'crit');
}
function updateEnemies(dt){
  const sc = G.run;
  for(const e of enemies){
    if(e.dead){ e.deadT -= dt; e.ch.mixer.update(dt);
      // 마지막 한 방: 뒤로 튕겨 날아가며 빙글 돌고 땅에 떨어져요
      if(e.fly && e.fly.vy !== null){ const f = e.fly; f.vy -= 22 * dt; f.y += f.vy * dt; e.x += f.vx * dt; e.z += f.vz * dt; f.vx *= 1 - dt * 2; f.vz *= 1 - dt * 2; e.ch.obj.rotation.y += f.spin * dt * (f.y > 0 ? 1 : 0);
        if(f.y <= 0 && f.vy < 0){ f.y = 0; f.vy = null; parts.emit(e.x, 0.3, e.z, { n: 8, color: [0xC9B79C, 0xE8DCC8], speed: 3, up: 2, life: 0.5 }); }
        if(arena && Math.hypot(e.x, e.z) > arena.R - 1.2){ const a = Math.atan2(e.z, e.x); e.x = Math.cos(a) * (arena.R - 1.2); e.z = Math.sin(a) * (arena.R - 1.2); }
        e.ch.obj.position.set(e.x, Math.max(0, f.y || 0), e.z); }
      if(e.deadT < 0.6){ e.ch.obj.position.y = -(0.6 - e.deadT) * 1.5; }
      if(e.deadT <= 0){ E.scene.remove(e.ch.obj); e.gone = true; }
      continue; }
    if(e.boss){ updateBoss(e, dt); continue; }
    // 상태 이상
    if(e.poison > 0){ e.poison -= dt; e.dotT = (e.dotT || 0) - dt; if(e.dotT <= 0){ e.dotT = 0.5; damageEnemy(e, e.poisonDps * 0.5, { noProc: true, dot: 'poison' }); if(e.dead) continue; } }
    if(e.burn > 0){ e.burn -= dt; e.burnT = (e.burnT || 0) - dt; if(e.burnT <= 0){ e.burnT = 0.5; damageEnemy(e, G.run.stats.atk * 0.5, { noProc: true, dot: 'burn' }); parts.emit(e.x, 1, e.z, { n: 3, color: [0xFF9500, 0xFFD23F], speed: 1, up: 2, life: 0.4, grav: -2 }); if(e.dead) continue; } }
    let tsc = 1;
    if(e.freeze > 0){ e.freeze -= dt; tsc = 0; if(e.freeze <= 0) unfreezeFx(e); }
    if(e.stun > 0){ e.stun -= dt; tsc = 0.0; if(e.stun <= 0 && e.state !== 'spawn'){ e.state = 'chase'; } }
    e.ch.mixer.update(dt * (tsc === 0 && e.stun > 0 ? 0.25 : tsc));
    if(e.ward > 0){ e.ward -= dt; e.props.ward.visible = true; e.props.ward.material.opacity = 0.1 + 0.08 * Math.sin(performance.now() / 120) + (e.ward < 0.8 ? -0.06 : 0); if(e.ward <= 0) e.props.ward.visible = false; }
    if(e.props.spark){ const lit = e.state === 'wind'; e.props.spark.scale.setScalar(lit ? 1.6 + Math.sin(performance.now() / 40) * 0.8 : 1); e.props.spark.material.color.setHex(lit && (performance.now() / 90 | 0) % 2 ? 0xFF3B30 : 0xFFD23F); if(lit && Math.random() < dt * 30){ const p = e.props.spark.getWorldPosition(new THREE.Vector3()); parts.emit(p.x, p.y, p.z, { n: 1, color: [0xFFD23F, 0xFF7A2B], speed: 2, up: 2, life: 0.3 }); } }
    if(e.props.lamp){ e.props.lamp.rotation.y += dt * 2; e.props.lamp.position.y = 2.35 + Math.sin(performance.now() / 300) * 0.08; e.props.glass.material.emissiveIntensity = e.state === 'wind' ? 3.5 : 1.6; }
    if(e.ch.flashT > 0){ e.ch.flashT -= dt; if(e.ch.flashT <= 0) unflash(e.ch); }
    e.x += e.kx * dt; e.z += e.kz * dt; e.kx *= Math.pow(0.003, dt); e.kz *= Math.pow(0.003, dt);
    if(tsc === 0){ collideWorld(e); e.ch.obj.position.set(e.x, e.ch.obj.position.y, e.z); continue; }
    const d = e.def, dp = dist(e, P), toP = Math.atan2(P.x - e.x, P.z - e.z);
    const seen = P.invis <= 0 && !P.dead;
    e.t -= dt; e.cd -= dt * (e.cdK || 1);
    if(e.marked && Math.random() < dt * 14){ const a = Math.random() * Math.PI * 2, rr = e.r * (e.boss ? 1 : 1.3); parts.emit(e.x + Math.cos(a) * rr, 0.15, e.z + Math.sin(a) * rr, { n: 1, color: [0xFFD23F, 0xFFF3B0], speed: 0.4, up: 3.2, life: 0.55 }); }
    if(e.leechT > 0) leechTick(e, dt);
    if(e.def.flamer && (e.flT > 0 || e.flChk > 0)) flamerTick(e, dt);
    if(e.ripX != null) rippleTick(e, dt);
    if(e.lhT != null) beaconTick(e, dt);
    if(e.crT != null) crossTick(e, dt);
    if(e.fbChk != null) fanbowTick(e, dt);
    if(e.def.ringblade) rbTick(e, dt);
    if(e.wsp) wispTick(e, dt);
    if(e.ns) nooseTick(e, dt);
    if(e.gd) goadTick(e, dt);
    if(e.wd) wardenTick(e, dt);
    if(e.tr) truceTick(e, dt);
    if(e.cy) cymbalTick(e, dt);
    if(e.gg) gorgonTick(e, dt);
    if(e.gt) gauntletTick(e, dt);
    if(e.sd) shadeTick(e, dt);
    if(e.cc) circlerTick(e, dt);
    if(e.sp) signpostTick(e, dt);
    if(e.pk) peekerTick(e, dt);
    if(e.state !== 'spawn') e.age = (e.age || 0) + dt;
    if(e.hg) hungryTick(e, dt);
    if(e.bv) braveTick(e, dt);
    if(e.hd) huddleTick(e, dt);
    if(e.fy) ferryTick(e, dt);
    if(e.vn) vaneTick(e, dt);
    if(e.bu) bullTick(e, dt);
    if(e.td) tideTick(e, dt);
    if(e.bk) beckonTick(e, dt);
    if(e.hxs) hexTick(e, dt);
    if(e.sh) shackleTick(e, dt);
    if(e.rl) rollerTick(e, dt);
    if(e.drumT > 0){ e.drumT -= dt; e.cd -= dt * 0.6; if(Math.random() < dt * 10) parts.emit(e.x + (Math.random() - .5) * e.r * 2, 0.3 + Math.random() * 1.6, e.z + (Math.random() - .5) * e.r * 2, { n: 1, color: [0xFF5A5F, 0xFFB0A8], speed: 1, up: 2.5, life: 0.35 }); }
    if(e.affix){
      if(e.tag) e.tag.material.opacity = 0.8 + 0.2 * Math.sin(performance.now() / 160);
      if(e.affix === 'swift' && e.state === 'chase' && Math.random() < dt * 14) parts.emit(e.x, 0.4, e.z, { n: 1, color: 0x9CE6FF, speed: 1, up: 0.5, life: 0.35 });
      if(e.affix === 'frenzy' && e.raged && Math.random() < dt * 10) parts.emit(e.x, 1.4, e.z, { n: 1, color: [0xFF3B30, 0xFF9500], speed: 1.5, up: 2.5, life: 0.5 });
      if(e.thornCd > 0) e.thornCd -= dt;
    }
    let mvx = 0, mvz = 0, want = 'Idle_Combat', wantSpeed = 1;
    switch(e.state){
      case 'spawn':
        if(e.dig === 'burrow'){ // 땅속: 보이지 않게 플레이어 쪽으로 파고들어요
          mvx = Math.sin(toP); mvz = Math.cos(toP); e.x += mvx * e.spd * 1.5 * dt; e.z += mvz * e.spd * 1.5 * dt; collideWorld(e); want = null;
          if(Math.random() < dt * 18) parts.emit(e.x, 0.15, e.z, { n: 2, color: [0x9C7A55, 0xC9A97C], speed: 2, up: 2.5, life: 0.5 });
          if(dp < 2.2 || e.t <= 0){ e.dig = 'emerge'; e.t = 0.85; e.ex = P.x; e.ez = P.z; e.tg = tele.circle(P.x, P.z, 1.7, e.t, { color: 0xB0773A }); sfx.warn(); }
          e.ch.obj.position.set(e.x, -3, e.z); continue; }
        if(e.dig === 'emerge'){
          want = null; if(Math.random() < dt * 30) parts.emit(e.ex + (Math.random() - .5) * 2.4, 0.1, e.ez + (Math.random() - .5) * 2.4, { n: 1, color: [0x9C7A55, 0xE0C9A0], speed: 1.5, up: 3, life: 0.4 });
          if(e.t <= 0){ e.dig = null; e.tg = null; e.x = e.ex; e.z = e.ez; collideWorld(e); e.ch.obj.visible = true; e.state = 'cool'; e.t = 1.3; e.cd = 3.5 + Math.random();
            const hit = Math.hypot(P.x - e.x, P.z - e.z) < 1.7 + P.r * 0.5; areaHitPlayer(e.x, e.z, 1.7, e.dmg * 1.2);
            if(!hit && Math.hypot(P.x - e.x, P.z - e.z) < 4.5 && !P.dead){ statAdd('digDodge'); if((save.stats.digDodge || 0) >= 10) unlock('dig10'); floaters.add(P.x, 2.6, P.z, '비켰어요!', 'heal'); }
            FX.shock(e.x, e.z, 1.9, 0xB0773A, { dur: 0.4 }); parts.emit(e.x, 0.4, e.z, { n: 28, color: [0x9C7A55, 0xC9A97C, 0x6B4E33], speed: 7, up: 7, life: 0.8, size: 1.3 }); shake(0.25); sfx.boom();
            play(e.ch, 'Spawn_Ground_Skeletons', { loop: false, restart: true, speed: clipLen('Spawn_Ground_Skeletons') / 0.45 }); later(0.5, () => { if(!e.dead) play(e.ch, 'Idle_Combat', { restart: true }); }); e.stunVuln = true; later(1.6, () => { e.stunVuln = false; }); }
          e.ch.obj.position.set(e.x, -3, e.z); continue; }
        if(e.t <= 0){ e.state = 'chase'; } break;
      case 'chase': {
        if(d.spin) e.stunVuln = false;
        if(!seen){ // 연막: 제자리에서 두리번
          e.face += dt * 1.5; want = 'Walking_D_Skeletons'; mvx = Math.sin(e.face) * 1; mvz = Math.cos(e.face) * 1; break; }
        if(d.star){ // 별똥: 멀리서 맴돌다 지팡이를 들어 별똥 네 개를 차례로 떨어뜨려요
          const ideal = 9, dir = dp > ideal + 2 ? 1 : dp < ideal - 2.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(e.x, e.z, 1.2, e.t, { color: 0xFFD23D, follow: e }); flash(e.ch, 0xFFD23D, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, 'Spellcast_Long', { loop: false, restart: true, speed: 0.7 }); }
        } else if(d.drum){ // 북 치는 해골: 동료 뒤에 머물다 빨간 원을 그리며 북을 쳐 둘레 해골을 빠르게 해요
          const ideal = 9.5, dir = dp > ideal + 2 ? 1 : dp < ideal - 2.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.4; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.4; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.75;
          const allies = enemies.filter(o => o !== e && !o.dead && !o.boss && o.state !== 'spawn' && Math.hypot(o.x - e.x, o.z - e.z) < DRUM_R);
          if(e.cd <= 0 && allies.length){ e.state = 'wind'; e.t = d.wind; e.tg = tele.circle(e.x, e.z, DRUM_R, e.t, { color: 0xFF5A5F, follow: e }); flash(e.ch, 0xFF5A5F, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, 'Taunt', { loop: false, restart: true, speed: 1.1 }); }
        } else if(d.boom){ // 부메랑 해골: 거리를 두고 노려보다 부메랑을 던져요. 갔다가 되돌아오니 두 번 피해야 해요
          const ideal = 7.5, dir = dp > ideal + 2 ? 1 : dp < ideal - 2.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.45; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.45; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp > 3 && dp < d.reach && !e.boomOut){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.rect(e.x, e.z, toP, BOOM_LEN, 1.2, e.t, { color: 0x4CC3FF }); flash(e.ch, 0x4CC3FF, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, '1H_Melee_Attack_Chop', { loop: false, restart: true, speed: 0.8 }); }
        } else if(d.priest){ // 사제: 동료 뒤에 머물며 다친 동료가 있으면 등불을 켜요
          const ideal = 9, dir = dp > ideal + 2 ? 1 : dp < ideal - 2 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.4; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.4; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt));
          const allies = enemies.filter(o => o !== e && !o.dead && !o.boss && Math.hypot(o.x - e.x, o.z - e.z) < 6.5);
          if(e.cd <= 0 && allies.length){ e.state = 'wind'; e.t = d.wind; e.tg = tele.circle(e.x, e.z, 6.5, e.t, { color: 0x8CFF6A, follow: e }); play(e.ch, 'Spellcast_Long', { loop: false, restart: true, speed: 0.6 }); }
          else if(e.cd <= -2 && dp < d.reach){ e.state = 'wind'; e.t = 0.7; e.aim = toP; e.solo = true; play(e.ch, 'Spellcast_Long', { loop: false, restart: true, speed: 0.8 }); }
          want = 'Running_C'; wantSpeed = 0.8;
        } else if(d.dig && e.cd <= 0 && dp > 3.5){ // 굴착: 쿨이 돌면 땅속으로 파고들어요
          e.state = 'spawn'; e.dig = 'burrow'; e.t = 3.2; e.ch.obj.visible = false; parts.emit(e.x, 0.3, e.z, { n: 18, color: [0x9C7A55, 0xC9A97C], speed: 5, up: 5, life: 0.7 }); sfx.spawn(); break;
        } else if(d.spin && e.cd <= 0 && dp < d.reach){ // 팽이: 분홍 원으로 예고하고 빙글빙글 돌며 쫓아와요
          e.state = 'wind'; e.t = d.wind; e.tg = tele.circle(e.x, e.z, 2.1, e.t, { color: 0xFF7AD9, follow: e }); flash(e.ch, 0xFF7AD9, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, 'Taunt', { loop: false, restart: true, speed: 1.3 });
        } else if(d.hook){ // 갈고리: 거리를 두고 맴돌다 청록 띠로 예고하고 갈고리를 던져요
          const ideal = 6.5, dir = dp > ideal + 1.5 ? 1 : dp < ideal - 2 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.85;
          if(e.cd <= 0 && dp > 2.5 && dp < d.reach){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.rect(e.x, e.z, toP, d.reach + 1, 1.1, e.t, { color: 0x3DD6C9 }); flash(e.ch, 0x3DD6C9, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, '1H_Melee_Attack_Chop', { loop: false, restart: true, speed: 0.5 }); }
        } else if(d.thief){ // 동전 도둑 해골: 붙어서 동전을 훔치고 달아나요. 달아나는 동안 쓰러뜨리면 두 배로 되찾아요
          if(e.loot > 0){ e.fleeT -= dt; mvx = -Math.sin(toP); mvz = -Math.cos(toP); e.face = lerpAngle(e.face, toP + Math.PI, 1 - Math.pow(0.001, dt)); want = 'Running_A'; wantSpeed = 1.25;
            if(Math.random() < dt * 8) parts.emit(e.x, 2.2, e.z, { n: 1, color: [0xFFD23F, 0xFFF3B0], speed: 0.5, up: 0.8, life: 0.5 });
            if(e.fleeT <= 0){ floaters.add(e.x, 3, e.z, '동전을 다 써 버렸어요', 'info'); e.loot = 0; e.cd = 3; } }
          else { mvx = Math.sin(toP); mvz = Math.cos(toP); e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_A'; wantSpeed = 1.1;
            if(e.cd <= 0 && dp < d.reach + e.r && seen && G.run.coins > 0){ const amt = Math.min(G.run.coins, THIEF_STEAL + (e.elite ? 10 : 0)); G.run.coins -= amt; e.loot = amt; e.fleeT = THIEF_T; e.stole = true; e.cd = d.cd;
              floaters.add(P.x, 3.2, P.z, '동전 -' + amt, 'crit'); sfx.coin(); parts.emit(P.x, 1.4, P.z, { n: 10, color: [0xFFD23F, 0xFFF3B0], speed: 4, up: 3, life: 0.5 }); statAdd('thiefSteals'); } }
        } else if(d.jail){ // 감옥 해골: 거리를 두고 돌다 주황 원으로 예고하고 내 둘레에 창살 감옥을 세워요
          const has = hazards.some(h => h.kind === 'cage' && h.owner === e && h.t > 0), ideal = 7, dir = dp > ideal + 1.5 ? 1 : dp < ideal - 2 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.75;
          if(e.cd <= 0 && !has && dp < d.reach){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.tg = tele.circle(P.x, P.z, CAGE_R, e.t, { color: 0xFF8A3D, follow: P }); flash(e.ch, 0xFF8A3D, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, 'Taunt', { loop: false, restart: true, speed: 1 }); }
        } else if(d.mirage){ // 환영 해골: 분홍 원을 그리고 환영 둘을 만들어 셋이 자리를 섞어요. 진짜만 구슬을 쏴요
          const ideal = 8, dir = dp > ideal + 1.5 ? 1 : dp < ideal - 2 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.55; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.55; if(Math.random() < dt * 0.35) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.mir){ e.mirT -= dt; if(e.mirT <= 0 || !e.mirOwner || e.mirOwner.dead){ e.hp = 0; killEnemy(e); } }
          else if(e.cd <= 0 && dp < d.reach){ const live = mirClones(e).length; e.state = 'wind'; e.t = (live ? 0.6 : d.wind) * (e.elite ? 0.85 : 1); e.aim = toP; e.mirShot = live > 0;
            if(!live) e.tg = tele.circle(e.x, e.z, 2.4, e.t, { color: 0xFF7AC8, follow: e }); flash(e.ch, 0xFF7AC8, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, 'Spellcast_Raise', { loop: false, restart: true, speed: 0.9 }); }
        } else if(d.scope){ // 조준 해골: 멀리 떨어져 빨간 줄로 나를 따라 겨누다 멈추면 아주 빠른 화살
          const ideal = 12, dir = dp > ideal + 2 ? 1 : dp < ideal - 3 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.4; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.4; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.75;
          if(e.cd <= 0 && dp > 4 && dp < d.reach){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.rect(e.x, e.z, toP, d.reach + 2, SCOPE_W, e.t, { color: 0xFF2D55 }); flash(e.ch, 0xFF2D55, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, 'Spellcast_Long', { loop: false, restart: true, speed: 0.7 }); }
        } else if(d.pinball){ // 핀볼 해골: 멀리(9) 돌다 하늘색 줄로 겨누고 벽에 튕기는 구슬을 쏴요
          const ideal = 9, dir = dp > ideal + 2 ? 1 : dp < ideal - 3 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.rect(e.x, e.z, toP, 7, 0.7, e.t, { color: 0x3AE0FF }); flash(e.ch, 0x3AE0FF, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, 'Spellcast_Shoot', { loop: false, restart: true, speed: 1 }); }
        } else if(d.flamer){ // 불길 해골: 6 거리 맴돌다 주황 줄로 길을 그리고 그 줄을 따라 돌진하며 불길 자국을 남겨요
          const ideal = 6, dir = dp > ideal + 1.5 ? 1 : dp < ideal - 2 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.flT > 0){ mvx = mvz = 0; want = 'Running_C'; wantSpeed = 2; }
          else if(e.cd <= 0 && dp < d.reach){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.rect(e.x, e.z, toP, FL_LEN, FL_W, e.t, { color: 0xFF6A1A }); flash(e.ch, 0xFF6A1A, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.roller){ // 바위 굴림 해골: 8 거리를 맴돌다 갈색 긴 띠 → 내 쪽으로 굴러가는 큰 바위
          const ideal = 8, dir = dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.4; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.4; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach && !e.rl){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.rect(e.x, e.z, toP, RL_LEN, RL_W, e.t, { color: 0xB8875A }); flash(e.ch, 0xB8875A, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.wisp){ // 도깨비불 해골: 7 거리를 맴돌다 지팡이 끝 하늘색 원 → 나를 쫓는 도깨비불(4초)
          const ideal = 7, dir = dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach && !e.wsp){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(e.x + Math.sin(toP) * 1.2, e.z + Math.cos(toP) * 1.2, 0.9, e.t, { color: 0x7AF0FF }); flash(e.ch, 0x7AF0FF, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, 'Spellcast_Shoot', { loop: false, restart: true, speed: 1 }); }
        } else if(d.fissure){ // 균열 해골: 6 거리를 맴돌다 도끼로 땅을 찍어 내 쪽으로 차례로 터지는 균열
          const ideal = 6, dir = dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.fsNear0 = dp < FS_N * FS_STEP + 2; e.tg = tele.rect(e.x, e.z, toP, FS_N * FS_STEP + 1, FS_R * 1.4, e.t, { color: 0xE08A3A }); flash(e.ch, 0xE08A3A, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, '1H_Melee_Attack_Chop', { loop: false, restart: true, speed: 1 }); }
        } else if(d.lobber){ // 투석 해골: 8 거리를 맴돌다 노란 예고 → 내 자리와 달리는 앞쪽에 돌 3개
          const ideal = 8, dir = dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.lbNear0 = dp < d.reach + 2; e.tg = tele.circle(e.x, e.z, 1.2, e.t, { color: 0xFFD43B }); flash(e.ch, 0xFFD43B, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, '1H_Melee_Attack_Chop', { loop: false, restart: true, speed: 1 }); }
        } else if(d.anchor){ // 닻 해골: 7 거리를 맴돌다 내 자리에 남색 닻 예고 → 닻 박힘 → 해골 쪽으로 사슬
          const ideal = 7, dir = dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.ancNear0 = dp < d.reach + 2; e.ancX = clamp(P.x, -arena.R + 1.2, arena.R - 1.2); e.ancZ = clamp(P.z, -arena.R + 1.2, arena.R - 1.2); e.tg = tele.circle(e.ancX, e.ancZ, ANC_R, e.t, { color: 0x5C7CFA }); flash(e.ch, 0x5C7CFA, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, '1H_Melee_Attack_Chop', { loop: false, restart: true, speed: 1 }); }
        } else if(d.noose){ // 올가미 해골: 6 거리를 맴돌다 내 자리에 붉은 고리 예고 → 1초 동안 가운데로 조임
          const ideal = 6, dir = dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach && !e.ns){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.nsX = clamp(P.x, -arena.R + 1, arena.R - 1); e.nsZ = clamp(P.z, -arena.R + 1, arena.R - 1); e.nsNear0 = true; e.tg = tele.circle(e.nsX, e.nsZ, NS_R0, e.t, { color: 0xFF6B6B }); flash(e.ch, 0xFF6B6B, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.shackler){ // 족쇄 해골: 6 거리를 맴돌다 예고 뒤 내 발목에 족쇄 → 2.4초 동안 구르면 맞음
          const ideal = 6, dir = dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach && !e.sh){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(P.x, P.z, 1.2, e.t, { color: 0xADB5BD }); flash(e.ch, 0xADB5BD, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.hexer){ // 저주 해골: 7 거리를 맴돌다 예고 뒤 내 발밑에 저주 고리 → 3초 안에 이 해골을 때려야 풀림
          const ideal = 7, dir = dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach && !e.hxs){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(P.x, P.z, 1.2, e.t, { color: 0xB197FC }); flash(e.ch, 0xB197FC, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.beckon){ // 손짓 해골: 7 거리를 맴돌다 예고 뒤 제 둘레 금빛 원 → 2.2초 동안 멈춰 서고, 끝날 때 원 밖이면 맞음
          const ideal = 7, dir = e.bk ? 0 : dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe, sk = e.bk ? 0 : 0.5;
          mvx = Math.sin(toP) * dir + Math.sin(side) * sk; mvz = Math.cos(toP) * dir + Math.cos(side) * sk; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = e.bk ? 'Idle' : 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach && !e.bk){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(e.x, e.z, BK_R, e.t, { color: 0xFAB005 }); flash(e.ch, 0xFFD43B, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.cymbal){ // 심벌즈 해골: 7 거리를 맴돌다 예고 뒤 내 발밑에 조여 오는 고리 → 챙! 하는 순간 구르고 있어야 피함
          const ideal = 7, dir = dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach && !e.cy){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(P.x, P.z, 1.2, e.t, { color: 0x4DABF7 }); flash(e.ch, 0x4DABF7, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.circler){ // 맴돌이 해골: 7 거리를 맴돌다 예고 뒤 멈춰 서서 나를 고리로 묶음 → 2.4초 안에 해골 둘레를 90° 넘게 돌지 않으면 맞음
          const ideal = 7, dir = e.cc ? 0 : dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe, sk = e.cc ? 0 : 0.5;
          mvx = Math.sin(toP) * dir + Math.sin(side) * sk; mvz = Math.cos(toP) * dir + Math.cos(side) * sk; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = e.cc ? 'Idle' : 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach && !e.cc){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(P.x, P.z, 1.2, e.t, { color: 0x0CA678 }); flash(e.ch, 0x63E6BE, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.tide){ // 밀물 해골: 8 거리를 맴돌다 예고 뒤 멈춰 서서 가운데에 밀물 → 2.4초 뒤 가장자리로 못 피하면 맞음
          const ideal = 8, dir = e.td ? 0 : dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe, sk = e.td ? 0 : 0.5;
          mvx = Math.sin(toP) * dir + Math.sin(side) * sk; mvz = Math.cos(toP) * dir + Math.cos(side) * sk; if(Math.random() < dt * 0.3) e.strafe *= -1;
          if(!e.td) e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = e.td ? 'Idle' : 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach && !e.td){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(e.x, e.z, 1.2, e.t, { color: 0x4DABF7 }); flash(e.ch, 0x4DABF7, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.bull){ // 과녁 해골: 8 거리를 맴돌다 예고 뒤 멈춰 서서 과녁 → 2.2초 뒤 띠(4.5~7) 밖이면 맞음
          const ideal = 8, dir = e.bu ? 0 : dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe, sk = e.bu ? 0 : 0.5;
          mvx = Math.sin(toP) * dir + Math.sin(side) * sk; mvz = Math.cos(toP) * dir + Math.cos(side) * sk; if(Math.random() < dt * 0.3) e.strafe *= -1;
          if(!e.bu) e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = e.bu ? 'Idle' : 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach && !e.bu){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(e.x, e.z, 1.2, e.t, { color: 0xE64980 }); flash(e.ch, 0xE64980, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.vane){ // 풍향계 해골: 8 거리를 맴돌다 예고 뒤 멈춰 서서 바람 따라 → 2.2초 뒤 화살 방향으로 달리지 않으면 맞음
          const ideal = 8, dir = e.vn ? 0 : dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe, sk = e.vn ? 0 : 0.5;
          mvx = Math.sin(toP) * dir + Math.sin(side) * sk; mvz = Math.cos(toP) * dir + Math.cos(side) * sk; if(Math.random() < dt * 0.3) e.strafe *= -1;
          if(!e.vn) e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = e.vn ? 'Idle' : 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach && !e.vn){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(e.x, e.z, 1.2, e.t, { color: 0xFAB005 }); flash(e.ch, 0xFAB005, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.ferry){ // 건너편 해골: 8 거리를 맴돌다 예고 뒤 멈춰 서서 건너가 → 2.4초 뒤 해골 쪽 절반이면 맞음
          const ideal = 8, dir = e.fy ? 0 : dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe, sk = e.fy ? 0 : 0.5;
          mvx = Math.sin(toP) * dir + Math.sin(side) * sk; mvz = Math.cos(toP) * dir + Math.cos(side) * sk; if(Math.random() < dt * 0.3) e.strafe *= -1;
          if(!e.fy) e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = e.fy ? 'Idle' : 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach && !e.fy){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(e.x, e.z, 1.2, e.t, { color: 0x20C997 }); flash(e.ch, 0x20C997, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.huddle){ // 외톨이 해골: 8 거리를 맴돌다 예고 뒤 멈춰 서서 혼자는 싫어 → 2.2초 뒤 다른 해골 곁이 아니면 맞음
          const ideal = 8, dir = e.hd ? 0 : dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe, sk = e.hd ? 0 : 0.5;
          mvx = Math.sin(toP) * dir + Math.sin(side) * sk; mvz = Math.cos(toP) * dir + Math.cos(side) * sk; if(Math.random() < dt * 0.3) e.strafe *= -1;
          if(!e.hd) e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = e.hd ? 'Idle' : 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach && !e.hd){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(e.x, e.z, 1.2, e.t, { color: 0x9775FA }); flash(e.ch, 0x9775FA, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.brave){ // 맞불 해골: 8 거리를 맴돌다 예고 뒤 멈춰 서서 덤벼 → 1.8초 뒤 해골 쪽으로 달려들지 않으면 맞음
          const ideal = 8, dir = e.bv ? 0 : dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe, sk = e.bv ? 0 : 0.5;
          mvx = Math.sin(toP) * dir + Math.sin(side) * sk; mvz = Math.cos(toP) * dir + Math.cos(side) * sk; if(Math.random() < dt * 0.3) e.strafe *= -1;
          if(!e.bv) e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = e.bv ? 'Idle' : 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach && !e.bv){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(e.x, e.z, 1.2, e.t, { color: 0xFF6B6B }); flash(e.ch, 0xFF6B6B, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.hungry){ // 배고픈 해골: 8 거리를 맴돌다 예고 뒤 멈춰 서서 배고파 → 3초 안에 다른 적을 못 쓰러뜨리면 맞음
          const ideal = 8, dir = e.hg ? 0 : dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe, sk = e.hg ? 0 : 0.5;
          mvx = Math.sin(toP) * dir + Math.sin(side) * sk; mvz = Math.cos(toP) * dir + Math.cos(side) * sk; if(Math.random() < dt * 0.3) e.strafe *= -1;
          if(!e.hg) e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = e.hg ? 'Idle' : 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach && !e.hg){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(e.x, e.z, 1.2, e.t, { color: 0xFD7E14 }); flash(e.ch, 0xFFA94D, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.peeker){ // 숨바꼭질 해골: 8 거리를 맴돌다 예고 뒤 멈춰 서서 나에게 눈길 → 2.4초 뒤 다른 적이 가리지 않으면 맞음
          const ideal = 8, dir = e.pk ? 0 : dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe, sk = e.pk ? 0 : 0.5;
          mvx = Math.sin(toP) * dir + Math.sin(side) * sk; mvz = Math.cos(toP) * dir + Math.cos(side) * sk; if(Math.random() < dt * 0.3) e.strafe *= -1;
          if(!e.pk) e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = e.pk ? 'Idle' : 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach && !e.pk){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(e.x, e.z, 1.2, e.t, { color: 0xE64980 }); flash(e.ch, 0xE599F7, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.signpost){ // 이정표 해골: 7 거리를 맴돌다 예고 뒤 멈춰 서서 내 곁에 주황 표지 → 2.4초 안에 닿지 않으면 맞음
          const ideal = 7, dir = e.sp ? 0 : dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe, sk = e.sp ? 0 : 0.5;
          mvx = Math.sin(toP) * dir + Math.sin(side) * sk; mvz = Math.cos(toP) * dir + Math.cos(side) * sk; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = e.sp ? 'Idle' : 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach && !e.sp){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(e.x, e.z, 1.2, e.t, { color: 0xFD7E14 }); flash(e.ch, 0x51CF66, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.shade){ // 그늘 해골: 7 거리를 맴돌다 예고 뒤 멈춰 서서 등 뒤에 그늘 → 2.2초 뒤 그늘 밖이면 맞음
          const ideal = 7, dir = e.sd ? 0 : dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe, sk = e.sd ? 0 : 0.5;
          mvx = Math.sin(toP) * dir + Math.sin(side) * sk; mvz = Math.cos(toP) * dir + Math.cos(side) * sk; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = e.sd ? e.sd.a : lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = e.sd ? 'Idle' : 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach && !e.sd){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(e.x, e.z, 1.4, e.t, { color: 0xFFE066 }); flash(e.ch, 0xFFE066, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.gauntlet){ // 도전 해골: 7 거리를 맴돌다 예고 뒤 내 발밑에 붉은 고리 → 2초 뒤 해골 쪽을 안 보고 있으면 맞음
          const ideal = 7, dir = dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach && !e.gg){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(P.x, P.z, 1.2, e.t, { color: 0x5C940D }); flash(e.ch, 0x8CE99A, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.gorgon){ // 석화 해골: 7 거리를 맴돌다 예고 뒤 내 발밑에 눈 고리 → 2초 뒤 해골 쪽을 보고 있으면 맞음
          const ideal = 7, dir = dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach && !e.gg){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(P.x, P.z, 1.2, e.t, { color: 0x5C940D }); flash(e.ch, 0x8CE99A, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.truce){ // 휴전 해골: 7 거리를 맴돌다 예고 뒤 내 발밑에 빨간 고리 → 2.2초 동안 아무 해골이나 때리면 맞음
          const ideal = 7, dir = dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach && !e.tr){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(P.x, P.z, 1.2, e.t, { color: 0xF03E3E }); flash(e.ch, 0xF8F9FA, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.warden){ // 감시 해골: 7 거리를 맴돌다 예고 뒤 내 발밑에 눈 고리 → 2초 동안 1.5 넘게 움직이면 맞음
          const ideal = 7, dir = dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach && !e.wd){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(P.x, P.z, 1.2, e.t, { color: 0x4DABF7 }); flash(e.ch, 0x4DABF7, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.goader){ // 채찍 해골: 6 거리를 맴돌다 예고 뒤 내 발밑에 채찍 고리 → 2.4초 동안 멈추면 맞음
          const ideal = 6, dir = dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach && !e.gd){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.gdNear0 = true; e.tg = tele.circle(P.x, P.z, 1.2, e.t, { color: 0xFFA94D }); flash(e.ch, 0xFFA94D, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.raker){ // 갈퀴 해골: 6 거리를 맴돌다 내 자리를 지나는 나란한 연두 줄 3개 → 긁고, 0.5초 뒤 줄 사이를 또 긁음
          const ideal = 6, dir = dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.rkA = toP; e.rkX = P.x; e.rkZ = P.z; e.rkNear = true; rakeTele(e, 0, e.t, null); flash(e.ch, 0x8CE99A, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.toller){ // 종지기 해골: 6 거리를 맴돌다 큰 금빛 원 + 내 둘레 초록 고요 원 3개 → 원 안 종소리, 고요 원만 안전
          const ideal = 6, dir = dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tlX = e.x; e.tlZ = e.z; e.tlNear0 = dp < TL_R + 1; e.tlSafe = tollerSpots(e); e.tg = tele.circle(e.x, e.z, TL_R, e.t, { color: 0xE8B04B }); for(const [x, z] of e.tlSafe) tele.circle(x, z, TL_SAFE, e.t, { color: 0x6BFF8A }); flash(e.ch, 0xE8B04B, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, 'Spellcast_Shoot', { loop: false, restart: true, speed: 1 }); }
        } else if(d.javelin){ // 투창 해골: 7 거리를 맴돌다 하늘색 긴 띠 → 창 던짐, 띠 끝에 꽂힌 창이 1초 뒤 폭발
          const ideal = 7, dir = dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.jvNear0 = dp < JV_LEN + JV_R; e.tg = tele.rect(e.x, e.z, toP, JV_LEN, JV_W, e.t, { color: 0x74C0FC }); flash(e.ch, 0x74C0FC, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.gale){ // 돌풍 해골: 5 거리를 맴돌다 넓은 하늘색 띠 → 띠 따라 돌풍(밀쳐냄)
          const ideal = 5, dir = dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.glNear0 = dp < GL_LEN + 1; e.tg = tele.rect(e.x, e.z, toP, GL_LEN, GL_W, e.t, { color: 0xBFE8FF }); flash(e.ch, 0xBFE8FF, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, 'Spellcast_Shoot', { loop: false, restart: true, speed: 1 }); }
        } else if(d.tempest){ // 폭풍눈 해골: 4 거리를 맴돌다 큰 원 + 작은 초록 원(눈) → 큰 원 안 폭풍, 눈은 안전
          const ideal = 4, dir = dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tpNear0 = dp < TP_R + 1; tele.circle(e.x, e.z, TP_R, e.t, { color: 0x7FE0C0 }); tele.circle(e.x, e.z, TP_SAFE, e.t, { color: 0x6BFF8A }); flash(e.ch, 0x7FE0C0, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, 'Spellcast_Shoot', { loop: false, restart: true, speed: 1 }); }
        } else if(d.ringblade){ // 칼날 고리 해골: 가까이(3) 붙어 칼날로 갈다가 하늘색 원 → 고리를 크게 펼쳐요
          const ideal = 3, dir = dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.4; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.4; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.rbT > 0){ mvx *= 0.3; mvz *= 0.3; }
          else if(e.cd <= 0 && dp < d.reach){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.rbNear0 = dp < RB_R1 + 1; tele.circle(e.x, e.z, RB_R1 + 0.4, e.t, { color: 0x8FB8D8 }); flash(e.ch, 0x8FB8D8, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.fanbow){ // 부채 화살 해골: 거리(8)를 두고 초록 부채꼴 줄 → 화살 5발
          const ideal = 8, dir = dp > ideal + 1.5 ? 1 : dp < ideal - 2 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; fanbowTele(e, e.t); flash(e.ch, 0x34C759, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.crossb){ // 십자 칼날 해골: 가까이(4) 와서 제자리에 + 칼날 → X 칼날
          const ideal = 4, dir = dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.4; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.4; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.crT != null){ mvx = mvz = 0; }
          else if(e.cd <= 0 && dp < d.reach){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.crX = e.x; e.crZ = e.z; crossTele(e, toP, e.t); flash(e.ch, 0xC04BFF, 0.6); e.ch.flashT = e.t; sfx.warn(); }
        } else if(d.beacon){ // 등대 해골: 가까이(5) 와서 노란 줄을 그리고 긴 빛줄기를 반 바퀴 휘둘러요
          const ideal = 5, dir = dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.4; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.4; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.lhT != null){ mvx = mvz = 0; }
          else if(e.cd <= 0 && dp < d.reach){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.lhDir = Math.random() < 0.5 ? 1 : -1; const a0 = toP - e.lhDir * LH_ARC / 2; e.tg = tele.rect(e.x, e.z, a0, LH_LEN, LH_W, e.t, { color: 0xFFE14A }); flash(e.ch, 0xFFE14A, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, 'Spellcast_Raise', { loop: false, restart: true, speed: 0.9 }); }
        } else if(d.comet){ // 별똥 해골: 멀리 떨어져 돌다 노란 원을 그리고 내 자리에 별똥 세 개를 떨어뜨려요
          const ideal = 10, dir = dp > ideal + 2 ? 1 : dp < ideal - 3 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && !(e.cmLeft > 0) && dp < d.reach){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(e.x, e.z, 1.6, e.t, { color: 0xFFD23F, follow: e }); flash(e.ch, 0xFFD23F, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, 'Spellcast_Raise', { loop: false, restart: true, speed: 0.9 }); }
        } else if(d.ripple){ // 땅울림 해골: 가까이(4) 다가와 도끼로 땅을 찍어 둘레로 퍼지는 충격파 고리를 보내요
          const ideal = 4, dir = dp > ideal + 1 ? 1 : dp < ideal - 1.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.4; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.4; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && e.ripX == null && dp < d.reach){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(e.x, e.z, RIP_R, e.t, { color: 0xFFB020, follow: e }); flash(e.ch, 0xFFB020, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, 'Taunt', { loop: false, restart: true, speed: 1.1 }); }
        } else if(d.leech){ // 흡혈 사슬 해골: 거리를 두고 돌다 붉은 원을 그리고 나에게 사슬을 이어 체력을 빨아요
          const ideal = 6, dir = dp > ideal + 1.5 ? 1 : dp < ideal - 2 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.55; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.55; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && !(e.leechT > 0) && dp < d.reach){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(e.x, e.z, 1.5, e.t, { color: 0xE0304A, follow: e }); flash(e.ch, 0xE0304A, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, 'Spellcast_Raise', { loop: false, restart: true, speed: 0.9 }); }
        } else if(d.vortex){ // 회오리 해골: 거리를 두고 돌다 내 자리에 청록 원을 그리고 회오리를 일으켜 가운데로 끌어당겨요
          const has = vortexUp(e), ideal = 9, dir = dp > ideal + 1.5 ? 1 : dp < ideal - 2 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && !has && dp < d.reach){ e.vx = P.x; e.vz = P.z; e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(e.vx, e.vz, VORT_R, e.t, { color: 0x2FD8A8 }); flash(e.ch, 0x2FD8A8, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, 'Spellcast_Raise', { loop: false, restart: true, speed: 0.9 }); }
        } else if(d.hush){ // 침묵 해골: 거리를 두고 돌다 내 자리에 남보라 원을 그려요. 원 안에 남으면 잠시 기술·필살기가 막혀요
          const ideal = 9, dir = dp > ideal + 1.5 ? 1 : dp < ideal - 2 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach){ e.hx = P.x; e.hz = P.z; e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(e.hx, e.hz, HUSH_R, e.t, { color: 0x8E8EF0 }); flash(e.ch, 0x8E8EF0, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, 'Spellcast_Raise', { loop: false, restart: true, speed: 0.9 }); }
        } else if(d.warp){ // 순간이동 해골: 거리를 두고 돌다 내 등 뒤에 보라 원을 그리고 그 자리로 순간이동해 내리쳐요
          const ideal = 8, dir = dp > ideal + 1.5 ? 1 : dp < ideal - 2 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp > 3 && dp < d.reach){ let tx = P.x + Math.sin(toP) * WARP_BEHIND, tz = P.z + Math.cos(toP) * WARP_BEHIND; const R = arena ? arena.R - 1.5 : 99, l = Math.hypot(tx, tz); if(l > R){ tx *= R / l; tz *= R / l; }
            e.wtx = tx; e.wtz = tz; e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.tg = tele.circle(tx, tz, WARP_R, e.t, { color: 0xB06BFF }); flash(e.ch, 0xB06BFF, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, 'Spellcast_Raise', { loop: false, restart: true, speed: 0.9 }); }
        } else if(d.pylon){ // 번개 기둥 해골: 노란 원으로 예고하고 번개 기둥을 세운 뒤, 기둥과 자기 사이에 번개 줄을 이은 채 내 둘레를 돌아요
          const has = hazards.some(h => h.kind === 'pylon' && h.owner === e && h.t > 0), ideal = has ? 6 : 8, dir = dp > ideal + 1.5 ? 1 : dp < ideal - 2 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * (has ? 0.9 : 0.5); mvz = Math.cos(toP) * dir + Math.cos(side) * (has ? 0.9 : 0.5); if(Math.random() < dt * (has ? 0.15 : 0.3)) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && !has && dp < d.reach){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.tg = tele.circle(e.x, e.z, 1.4, e.t, { color: 0xFFE14D, follow: e }); flash(e.ch, 0xFFE14D, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, 'Spellcast_Long', { loop: false, restart: true, speed: 0.8 }); }
        } else if(d.frost){ // 서리 고리 해골: 거리를 두고 맴돌다 하늘색 원으로 예고하고 퍼지는 서리 고리를 쏴요
          const ideal = 7.5, dir = dp > ideal + 1.5 ? 1 : dp < ideal - 2 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.tg = tele.circle(e.x, e.z, 1.6, e.t, { color: 0x9CE6FF, follow: e }); flash(e.ch, 0x9CE6FF, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, 'Spellcast_Long', { loop: false, restart: true, speed: 0.8 }); }
        } else if(d.raise){ // 뼈 일으키는 해골: 멀찍이 맴돌다 하늘색 원으로 예고하고 땅에서 꼬마 해골 둘을 불러내요(최대 3)
          const ideal = 9, dir = dp > ideal + 1.5 ? 1 : dp < ideal - 2 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp < d.reach + 4 && enemies.filter(o => !o.dead && o.raisedBy === e).length < RAISE_MAX){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.tg = tele.circle(e.x, e.z, 2.4, e.t, { color: 0x66F0FF, follow: e }); flash(e.ch, 0x66F0FF, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, 'Spellcast_Summon', { loop: false, restart: true, speed: 0.9 }); }
        } else if(d.mine){ // 지뢰: 멀찍이 맴돌다 발밑에 지뢰를 깔아요(최대 3개)
          const ideal = 6.5, dir = dp > ideal + 1.5 ? 1 : dp < ideal - 2 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.7; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.7; if(Math.random() < dt * 0.4) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.9;
          if(e.cd <= 0 && hazards.filter(h => h.kind === 'mine' && h.owner === e && h.t > 0).length < MINE_MAX){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.tg = tele.circle(e.x, e.z, 0.9, e.t, { color: 0xFF3B30, follow: e }); flash(e.ch, 0xFF3B30, 0.5); e.ch.flashT = e.t; }
        } else if(d.web){ // 거미줄: 거리를 두고 맴돌다 보라 원으로 예고하고 내 자리에 그물을 던져요
          const ideal = 7.5, dir = dp > ideal + 1.5 ? 1 : dp < ideal - 2 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.5; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.5; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.85;
          if(e.cd <= 0 && dp < d.reach){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.circle(e.x, e.z, 1.1, e.t, { color: 0xB48CFF, follow: e }); flash(e.ch, 0xB48CFF, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, '1H_Ranged_Shoot', { loop: false, restart: true, speed: 0.6 }); }
        } else if(d.charge){ // 돌진: 거리를 두고 노려보다 주황 띠로 예고하고 한 줄로 돌진해요
          const ideal = 7, dir = dp > ideal + 2 ? 1 : dp < ideal - 2.5 ? -1 : 0, side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.35; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.35; if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt)); want = 'Running_C'; wantSpeed = 0.8;
          if(e.cd <= 0 && dp > 3 && dp < d.reach){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP; e.tg = tele.rect(e.x, e.z, toP, CHARGE_LEN, 1.7, e.t, { color: 0xFF8A3D }); flash(e.ch, 0xFF8A3D, 0.6); e.ch.flashT = e.t; sfx.warn(); play(e.ch, 'Taunt', { loop: false, restart: true, speed: 1.2 }); }
        } else if(d.bomb){ // 폭탄: 곧장 달려와 가까우면 심지에 불을 붙여요
          mvx = Math.sin(toP); mvz = Math.cos(toP); e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.0005, dt)); want = 'Running_C'; wantSpeed = 1.3;
          if(dp < d.reach + P.r){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.tg = tele.circle(e.x, e.z, 2.9, e.t, { color: 0xFF5A3D, follow: e }); flash(e.ch, 0xFF3B30, 0.8); e.ch.flashT = e.t; sfx.warn(); play(e.ch, 'Taunt', { loop: false, restart: true, speed: 1.4 }); }
        } else if(d.ranged){
          const ideal = d.ranged === 'bolt' ? 8 : 9;
          let dir = dp > ideal + 1.5 ? 1 : dp < ideal - 2.5 ? -1 : 0;
          const side = toP + Math.PI / 2 * e.strafe;
          mvx = Math.sin(toP) * dir + Math.sin(side) * 0.55; mvz = Math.cos(toP) * dir + Math.cos(side) * 0.55;
          if(Math.random() < dt * 0.3) e.strafe *= -1;
          e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.001, dt));
          if(e.cd <= 0 && dp < d.reach + 3){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.8 : 1); e.aim = toP;
            if(d.ranged === 'bolt') e.tg = tele.rect(e.x, e.z, toP, Math.min(14, dp + 3.5), 0.7, e.t, { color: 0xFF6A3D });
            play(e.ch, d.ranged === 'bolt' ? '1H_Ranged_Shoot' : 'Spellcast_Long', { loop: false, restart: true, speed: 0.6 });
          }
          want = 'Running_C'; wantSpeed = 0.9;
        } else {
          mvx = Math.sin(toP); mvz = Math.cos(toP); e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.0005, dt));
          want = 'Running_C'; wantSpeed = e.spd / 4;
          if(dp < d.reach + P.r + 0.2 && e.cd <= 0){ e.state = 'wind'; e.t = d.wind * (e.elite ? 0.85 : 1); e.aim = toP;
            if(e.type === 'warrior') e.tg = tele.rect(e.x, e.z, toP, d.reach + 1.2, 2.2, e.t, { color: 0xFF6A3D });
            flash(e.ch, 0xFF3B30, 0.6); e.ch.flashT = e.t;
            play(e.ch, e.type === 'warrior' ? '2H_Melee_Attack_Chop' : pick(['1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Chop']), { loop: false, restart: true, speed: 0.55 });
          }
        }
        break; }
      case 'wind': {
        if(d.scope && e.tg && e.t > SCOPE_LOCK){ e.aim = toP; e.tg.grp.rotation.y = toP; e.tg.ang = toP; e.tg.grp.position.set(e.x, 0.07, e.z); }
        if(d.scope) e.face = e.aim; else if(d.charge) e.face = e.aim; else if(!d.ranged) e.face = lerpAngle(e.face, toP, 1 - Math.pow(0.2, dt)); else e.face = lerpAngle(e.face, e.aim, 0.3);
        want = null;
        if(e.t <= 0){
          e.state = 'cool'; e.t = 0.5; e.cd = d.cd * (0.8 + Math.random() * 0.4) * (e.elite ? 0.75 : 1);
          if(d.spin){ e.tg = null; e.state = 'spin'; e.t = 2.2; e.spinTick = 0; e.spinHit = false; play(e.ch, '2H_Melee_Attack_Spinning', { loop: true, restart: true, speed: 1.4 }); break; }
          if(d.hook){ e.tg = null; hookThrow(e); break; }
          if(d.charge){ e.tg = null; e.state = 'charge'; e.t = CHARGE_LEN / CHARGE_SPD; e.chHit = false; e.crashed = false; play(e.ch, 'Running_C', { loop: true, restart: true, speed: 1.8 }); sfx.dash ? sfx.dash() : sfx.warn(); break; }
          if(d.bomb){ e.tg = null; bombBlast(e, false); e.selfBoom = true; e.hp = 0; killEnemy(e); break; }
          if(d.star){ e.tg = null; starfall(e); break; }
          if(d.web){ e.tg = null; netThrow(e); break; }
          if(d.mine){ e.tg = null; dropMine(e); break; }
          if(d.raise){ e.tg = null; raiseBones(e); break; }
          if(d.pylon){ e.tg = null; plantPylon(e); break; }
          if(d.mirage){ e.tg = null; if(e.mirShot){ e.mirShot = false; shoot(e.x, e.z, e.aim, { team: 'e', speed: 8, dmg: e.dmg, r: 0.5, kind: 'orb', life: 2.6, color: d.eye }); sfx.magic(); } else castMirage(e); break; }
          if(d.warp){ e.tg = null; warpStrike(e); break; }
          if(d.hush){ e.tg = null; hushCast(e); break; }
          if(d.vortex){ e.tg = null; castVortex(e); break; }
          if(d.leech){ e.tg = null; if(dist(e, P) < LEECH_BREAK) leechStart(e); break; }
          if(d.ripple){ e.tg = null; rippleStart(e); break; }
          if(d.comet){ e.tg = null; cometCast(e); break; }
          if(d.crossb){ e.tg = null; crossStart(e); break; }
          if(d.fanbow){ e.tg = null; fanbowShoot(e); break; }
          if(d.ringblade){ e.tg = null; rbStart(e); break; }
          if(d.tempest){ e.tg = null; tempestBlast(e); break; }
          if(d.javelin){ e.tg = null; javelinThrow(e); break; }
          if(d.lobber){ e.tg = null; lobberCast(e); break; }
          if(d.anchor){ e.tg = null; anchorDrop(e); break; }
          if(d.toller){ e.tg = null; tollerRing(e); break; }
          if(d.raker){ e.tg = null; rakerStart(e); break; }
          if(d.noose){ e.tg = null; nooseStart(e); break; }
          if(d.goader){ e.tg = null; goadStart(e); break; }
          if(d.warden){ e.tg = null; wardenStart(e); break; }
          if(d.truce){ e.tg = null; truceStart(e); break; }
          if(d.cymbal){ e.tg = null; cymbalStart(e); break; }
          if(d.gorgon){ e.tg = null; gorgonStart(e); break; }
          if(d.gauntlet){ e.tg = null; gauntletStart(e); break; }
          if(d.shade){ e.tg = null; shadeStart(e); break; }
          if(d.circler){ e.tg = null; circlerStart(e); break; }
          if(d.signpost){ e.tg = null; signpostStart(e); break; }
          if(d.peeker){ e.tg = null; peekerStart(e); break; }
          if(d.hungry){ e.tg = null; hungryStart(e); break; }
          if(d.brave){ e.tg = null; braveStart(e); break; }
          if(d.huddle){ e.tg = null; huddleStart(e); break; }
          if(d.ferry){ e.tg = null; ferryStart(e); break; }
          if(d.vane){ e.tg = null; vaneStart(e); break; }
          if(d.bull){ e.tg = null; bullStart(e); break; }
          if(d.tide){ e.tg = null; tideStart(e); break; }
          if(d.beckon){ e.tg = null; beckonStart(e); break; }
          if(d.hexer){ e.tg = null; hexStart(e); break; }
          if(d.shackler){ e.tg = null; shackleStart(e); break; }
          if(d.gale){ e.tg = null; galeBlast(e); break; }
          if(d.fissure){ e.tg = null; fissureStart(e); break; }
          if(d.wisp){ e.tg = null; castWisp(e); break; }
          if(d.roller){ e.tg = null; rollerStart(e); break; }
          if(d.beacon){ e.tg = null; beaconStart(e); break; }
          if(d.flamer){ e.tg = null; flamerDash(e); break; }
          if(d.pinball){ e.tg = null; shoot(e.x, e.z, e.aim, { team: 'e', speed: PB_SPD, dmg: e.dmg, r: 0.55, kind: 'orb', life: 6, color: 0x3AE0FF, pb: PB_BOUNCE, pbOwner: e }); statAdd('pinballShots'); sfx.magic(); break; }
          if(d.scope){ e.tg = null; scopeShot(e); break; }
          if(d.jail){ e.tg = null; buildCage(e); break; }
          if(d.frost){ e.tg = null; frostRing(e); if(e.elite) later(0.5, () => frostRing(e)); break; }
          if(d.boom){ e.tg = null; e.boomOut = true; e.thrown = true; shoot(e.x, e.z, e.aim, { team: 'e', speed: BOOM_SPD, dmg: e.dmg, r: 0.55, kind: 'dagger', life: 4, boom: true, owner: e, age: 0 }); sfx.warn(); break; }
          if(d.drum){ e.tg = null; e.drummed = true; let n = 0; for(const o of enemies){ if(o === e || o.dead || o.boss || Math.hypot(o.x - e.x, o.z - e.z) > DRUM_R) continue; o.drumT = DRUM_T; n++; parts.emit(o.x, 1.4, o.z, { n: 6, color: [0xFF5A5F, 0xFFD0C8], speed: 2.5, up: 3, life: 0.5 }); }
            FX.shock(e.x, e.z, DRUM_R, 0xFF5A5F, { dur: 0.45 }); FX.shock(e.x, e.z, DRUM_R * 0.5, 0xFFB0A8, { dur: 0.3 }); sfx.boom(); shake(0.08); if(n) floaters.add(e.x, 2.8, e.z, '둥둥!', 'crit'); break; }
          if(d.priest){
            if(e.solo){ e.solo = false; shoot(e.x, e.z, e.aim, { team: 'e', speed: 6.5, dmg: e.dmg, r: 0.5, kind: 'orb', life: 2.6, color: d.eye }); sfx.magic(); }
            else { e.tg = null; for(const o of enemies){ if(o.dead || o.boss || Math.hypot(o.x - e.x, o.z - e.z) > 6.5) continue; o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.25); if(o !== e) o.ward = 3.5; parts.emit(o.x, 1.2, o.z, { n: 8, color: [0x8CFF6A, 0xFFFFFF], speed: 2, up: 4, life: 0.6, grav: -3 }); }
              FX.shock(e.x, e.z, 6.5, 0x8CFF6A, { dur: 0.5 }); sfx.heart(); }
            break;
          }
          if(d.ranged === 'bolt'){ shoot(e.x, e.z, e.aim, { team: 'e', speed: 20, dmg: e.dmg, r: 0.4, kind: 'arrow', life: 1.2 }); if(e.elite){ shoot(e.x, e.z, e.aim + 0.25, { team: 'e', speed: 20, dmg: e.dmg, r: 0.4, kind: 'arrow', life: 1.2 }); shoot(e.x, e.z, e.aim - 0.25, { team: 'e', speed: 20, dmg: e.dmg, r: 0.4, kind: 'arrow', life: 1.2 }); } sfx.shoot(); }
          else if(d.ranged === 'orb'){ const n = e.elite ? 5 : 3; for(let i = 0; i < n; i++) shoot(e.x, e.z, toP + (i - (n - 1) / 2) * 0.32, { team: 'e', speed: 7.5, dmg: e.dmg, r: 0.5, kind: 'orb', life: 2.4, color: d.eye }); sfx.magic(); }
          else {
            play(e.ch, e.type === 'warrior' ? '2H_Melee_Attack_Chop' : '1H_Melee_Attack_Slice_Diagonal', { loop: false, restart: true, speed: 1.4 });
            const reach = d.reach + (e.elite ? 0.4 : 0);
            if(dist(e, P) < reach + P.r + 0.3 && Math.abs(angDiff(Math.atan2(P.x - e.x, P.z - e.z), e.face)) < (e.type === 'warrior' ? 0.7 : 1.1)) hurtPlayer(e.dmg, e);
            if(e.type === 'warrior') parts.emit(e.x + Math.sin(e.face) * 2, 0.2, e.z + Math.cos(e.face) * 2, { n: 10, color: 0xD8CBB0, speed: 4, up: 3, life: 0.5 });
          }
        }
        break; }
      case 'spin': { // 빙글빙글: 천천히 쫓아오며 0.4초마다 둘레를 베어요. 끝나면 어지러워요
        want = null; const sp = e.spd * (e.elite ? 1 : 0.85); e.x += Math.sin(toP) * sp * dt; e.z += Math.cos(toP) * sp * dt; e.face += dt * 22;
        e.spinTick -= dt; if(e.spinTick <= 0){ e.spinTick = 0.4; if(Math.hypot(P.x - e.x, P.z - e.z) < 2.1 + P.r * 0.5 && !P.dead){ e.spinHit = true; hurtPlayer(e.dmg, e); } FX.shock(e.x, e.z, 2.1, 0xFF4FC8, { dur: 0.38 }); }
        for(let q = 0; q < 2; q++){ const a2 = e.face + q * Math.PI; parts.emit(e.x + Math.sin(a2) * 1.8, 0.7, e.z + Math.cos(a2) * 1.8, { n: 1, color: [0xFF7AD9, 0xFFB8EC, 0xFFFFFF], speed: 1.2, up: 0.6, life: 0.45, size: 1.5 }); }
        if(e.t <= 0){ e.state = 'dizzy'; e.t = 1.7; e.stunVuln = true; e.cd = d.cd * (0.8 + Math.random() * 0.4); play(e.ch, 'Hit_B', { loop: false, restart: true, speed: 0.35 }); floaters.add(e.x, 2.8, e.z, '어질어질', 'heal');
          if(!e.spinHit && Math.hypot(P.x - e.x, P.z - e.z) < 7 && !P.dead) statAdd('spinDodge'); }
        break; }
      case 'charge': { // 한 줄로 내달려요. 맞으면 크게 밀리고, 바위·벽에 부딪히면 오래 어지러워요
        want = null; e.face = e.aim; const step = CHARGE_SPD * dt, ox = e.x, oz = e.z; e.x += Math.sin(e.aim) * step; e.z += Math.cos(e.aim) * step; collideWorld(e);
        const moved = Math.hypot(e.x - ox, e.z - oz); if(Math.random() < dt * 30) parts.emit(e.x, 0.2, e.z, { n: 1, color: [0xC9A97C, 0xFFD9B8], speed: 2, up: 2, life: 0.4 });
        if(!e.chHit && !P.dead && !(P.iframe > 0) && Math.hypot(P.x - e.x, P.z - e.z) < e.r + P.r + 0.35){ e.chHit = true; hurtPlayer(e.dmg * 1.25, e); P.kx = Math.sin(e.aim) * 14; P.kz = Math.cos(e.aim) * 14; FX.shock(P.x, P.z, 1.3, 0xFF8A3D, { dur: 0.3 }); shake(0.22); floaters.add(P.x, 2.6, P.z, '들이받혔어요!', 'crit'); }
        if(moved < step * 0.45 && e.t < CHARGE_LEN / CHARGE_SPD - 0.08){ e.crashed = true; e.t = 0; shake(0.28); sfx.boom(); FX.shock(e.x, e.z, 1.6, 0xFF8A3D, { dur: 0.35 }); parts.emit(e.x + Math.sin(e.aim) * 0.8, 1, e.z + Math.cos(e.aim) * 0.8, { n: 22, color: [0xC9A97C, 0xFFFFFF, 0x8A8F99], speed: 6, up: 5, life: 0.7 }); floaters.add(e.x, 2.8, e.z, '쿵!', 'crit'); }
        if(e.t <= 0){ const far = Math.hypot(P.x - e.x, P.z - e.z) < 13;
          if(!e.chHit && far && !P.dead){ statAdd('chargeDodge'); if((save.stats.chargeDodge || 0) >= 10) unlock('charge10'); floaters.add(P.x, 2.6, P.z, '비켰어요!', 'heal'); }
          e.state = 'dizzy'; e.t = e.crashed ? 2.6 : 1.2; e.stunVuln = true; e.cd = d.cd * (0.8 + Math.random() * 0.4) * (e.elite ? 0.75 : 1); play(e.ch, 'Hit_B', { loop: false, restart: true, speed: e.crashed ? 0.3 : 0.5 }); if(e.crashed) statAdd('chargeCrash'); }
        break; }
      case 'dizzy': want = null; if(Math.random() < dt * 8) parts.emit(e.x + Math.sin(performance.now() / 150) * 0.6, 2.5, e.z + Math.cos(performance.now() / 150) * 0.6, { n: 1, color: 0xFFE27A, speed: 0.3, up: 0.2, life: 0.4, grav: 0 }); if(e.t <= 0){ e.state = 'chase'; e.stunVuln = false; } break;
      case 'cool': want = null; if(e.t <= 0) e.state = 'chase'; break;
      case 'hurt': want = null; if(e.t <= 0) e.state = 'chase'; break;
    }
    // 서로 밀어내기
    for(const o of enemies){ if(o === e || o.dead) continue; const dx = e.x - o.x, dz = e.z - o.z, dd = Math.hypot(dx, dz), m = e.r + o.r; if(dd < m && dd > 0.001){ const k = (m - dd) / dd * 0.5; e.x += dx * k; e.z += dz * k; } }
    const l = Math.hypot(mvx, mvz); if(l > 1){ mvx /= l; mvz /= l; }
    const spd = e.state === 'chase' ? e.spd * (e.drumT > 0 ? DRUM_SPD : 1) : 0;
    e.x += mvx * spd * dt; e.z += mvz * spd * dt;
    collideWorld(e);
    if(want && e.state !== 'spawn') play(e.ch, l > 0.1 ? want : 'Idle_Combat', { speed: l > 0.1 ? wantSpeed : 1 });
    e.ch.obj.position.set(e.x, 0, e.z); e.ch.obj.rotation.y = e.face;
    // 맞으면 움찔: 옆으로 퍼지고 아래로 눌렸다가 탱 돌아와요
    if(e.punch > 0){ e.punch = Math.max(0, e.punch - dt * 7); const k = Math.sin(e.punch * Math.PI) * 0.22 * Math.min(1.3, e.punch + .3), b0 = e.elite ? 1.35 : 1; e.ch.obj.scale.set(b0 * (1 + k), b0 * (1 - k * 0.9), b0 * (1 + k)); if(e.punch === 0) e.ch.obj.scale.setScalar(b0); }
  }
  enemies = enemies.filter(e => !e.gone);
}
function damageEnemy(e, amt, o = {}){
  if(e.dead || e.state === 'spawn' || roomCleared && !e.boss) return;
  if(e.hxs && !o.dot) hexBreak(e);
  if(!o.dot) truceBreach();
  const st = G.run.stats, p = P;
  let crit = false, dmg = amt;
  if(!o.dot){
    let sev = false; if(bl('seventh') && !o.noProc){ p.sevN = (p.sevN || 0) + 1; if(p.sevN >= SEV_N - 2 * (bl('seventh') - 1)){ p.sevN = 0; sev = true; } }
    if(sev || p.nextCrit || Math.random() < st.crit){ crit = true; dmg *= st.critD * (sev ? SEV_K : 1); p.nextCrit = false; statAdd('crits'); }
    if(sev){ o.sevHit = true; statAdd('sevenCrits'); if((save.stats.sevenCrits || 0) >= 100) unlock('seven100'); floaters.add(e.x, 3.4, e.z, '★7', 'crit'); parts.emit(e.x, 1.6, e.z, { n: 14, color: [0xFFD23F, 0xFFFFFF], speed: 5, up: 3, life: 0.5 }); }
    if(p.hero.id === 'barbarian'){ dmg *= 1 + 0.4 * (1 - p.hp / p.maxHp); }
    if(bl('rage') && p.hp < p.maxHp * 0.5) dmg *= 1 + 0.3 * bl('rage');
    if(p.hunt > 0) dmg *= 1 + 0.06 * p.hunt;
    if(bl('exec') && e.hp < e.maxHp * 0.3) dmg *= 1 + 0.45 * bl('exec');
    if(bl('giantkill') && (e.elite || e.boss)) dmg *= 1.35;
    if(bl('flow')) dmg *= 1 + Math.min(0.35, p.hitCombo * 0.012) * bl('flow');
    if(e.stunVuln) dmg *= 1.5;
    if(p.cloverT > 0) dmg *= 1.25;
    if(bl('daze') && !o.dot && e.stun > 0){ dmg *= 1 + DAZE_K + 0.25 * (bl('daze') - 1); o.dazeHit = true; statAdd('dazeHits'); if((save.stats.dazeHits || 0) >= 200) unlock('daze200'); }
    if(bl('backstab') && !o.dot && !e.boss && e.face != null && Math.abs(angDiff(Math.atan2(p.x - e.x, p.z - e.z), e.face)) > BACK_A){ dmg *= 1 + BACK_K + 0.25 * (bl('backstab') - 1); o.backHit = true; statAdd('backHits'); if((save.stats.backHits || 0) >= 150) unlock('back150'); }
    if(bl('dawn') && !o.dot && G.run.roomT0 != null && G.run.time - G.run.roomT0 < DAWN_T){ dmg *= 1 + DAWN_K + 0.2 * (bl('dawn') - 1); o.dawnHit = true; statAdd('dawnHits'); if((save.stats.dawnHits || 0) >= 200) unlock('dawn200'); }
    if(bl('pristine') && !o.dot && p.hp >= p.maxHp){ dmg *= 1 + PRIS_K + 0.2 * (bl('pristine') - 1); o.prisHit = true; statAdd('pristineHits'); if((save.stats.pristineHits || 0) >= 200) unlock('pristine200'); }
    if(bl('wealth') && !o.dot){ const wb = wealthBonus(); if(wb > 0){ dmg *= 1 + wb; o.wealthHit = true; if(wb >= 0.2){ statAdd('wealthHits'); if((save.stats.wealthHits || 0) >= 200) unlock('wealth200'); } } }
    if(bl('domino') && !o.dot){ const dn = dominoN(); if(dn > 0){ dmg *= 1 + dn * (DOM_K + 0.03 * (bl('domino') - 1)); o.domHit = true; if(dn >= DOM_MAX) o.domFull = true; if(dn >= 3){ statAdd('dominoHits'); if((save.stats.dominoHits || 0) >= 200) unlock('domino200'); } } }
    if(bl('jingle') && !o.dot && G.run.time < (p.jingleT || -1)){ dmg *= 1 + JING_K + 0.12 * (bl('jingle') - 1); o.jingHit = true; statAdd('jingleHits'); if((save.stats.jingleHits || 0) >= 200) unlock('jingle200'); }
    if(bl('march') && !o.dot && p.marchN > 0){ dmg *= 1 + p.marchN * (MARCH_K + 0.015 * (bl('march') - 1)); o.marchHit = true; if(p.marchN >= MARCH_MAX) o.marchFull = true; if(p.marchN > 5){ statAdd('marchHits'); if((save.stats.marchHits || 0) >= 200) unlock('march200'); } }
    if(bl('dusk') && !o.dot){ const db = duskBonus(); if(db > 0){ dmg *= 1 + db; o.duskHit = true; if(db >= duskCap() - 1e-9){ o.duskFull = true; if(G.run.duskShown !== G.run.roomT0){ G.run.duskShown = G.run.roomT0; floaters.add(P.x, 3.6, P.z, '🌇 뒷심 가득!', 'crit'); } } if(db >= 0.2){ statAdd('duskHits'); if((save.stats.duskHits || 0) >= 200) unlock('dusk200'); } } }
    if(bl('duel') && !o.dot && e.face != null && Math.abs(angDiff(Math.atan2(p.x - e.x, p.z - e.z), e.face)) < DUEL_A){ dmg *= 1 + DUEL_K + 0.12 * (bl('duel') - 1); o.duelHit = true; statAdd('duelHits'); if((save.stats.duelHits || 0) >= 200) unlock('duel200'); }
    if(bl('thrift') && !o.dot){ const tb = thriftBonus(); if(tb > 0){ dmg *= 1 + tb; if(tb >= 0.2){ o.thriftHit = true; statAdd('thriftHits'); if((save.stats.thriftHits || 0) >= 200) unlock('thrift200'); } } }
    if(bl('hop') && !o.dot){ if(P.hopE && P.hopE !== e){ dmg *= 1 + HOP_K + 0.13 * (bl('hop') - 1); o.hopHit = true; statAdd('hopHits'); if((save.stats.hopHits || 0) >= 200) unlock('hop200'); } P.hopE = e; }
    if(bl('underdog') && !o.dot && underdogUp(e)){ dmg *= 1 + UNDERDOG_K + 0.15 * (bl('underdog') - 1); o.underdogHit = true; statAdd('underdogHits'); if((save.stats.underdogHits || 0) >= 200) unlock('underdog200'); }
    if(bl('fester') && !o.dot && festerUp(e)){ dmg *= 1 + FESTER_K + 0.15 * (bl('fester') - 1); o.festerHit = true; statAdd('festerHits'); if((save.stats.festerHits || 0) >= 200) unlock('fester200'); }
    if(bl('small') && !o.dot && smallOne(e)){ dmg *= 1 + SMALL_K + 0.15 * (bl('small') - 1); o.smallHit = true; statAdd('smallHits'); if((save.stats.smallHits || 0) >= 200) unlock('small200'); }
    if(bl('veteran') && !o.dot && (e.age || 0) >= VET_T){ dmg *= 1 + VET_K + 0.13 * (bl('veteran') - 1); o.vetHit = true; statAdd('veteranHits'); if((save.stats.veteranHits || 0) >= 200) unlock('veteran200'); }
    if(bl('fresh') && !o.dot && (e.age || 0) < FRESH_T){ dmg *= 1 + FRESH_K + 0.15 * (bl('fresh') - 1); o.freshHit = true; statAdd('freshHits'); if((save.stats.freshHits || 0) >= 200) unlock('fresh200'); }
    if(bl('juggle') && !o.dot && Math.hypot(e.kx || 0, e.kz || 0) >= JUG_V){ dmg *= 1 + JUG_K + 0.13 * (bl('juggle') - 1); o.jugHit = true; statAdd('juggleHits'); if((save.stats.juggleHits || 0) >= 200) unlock('juggle200'); }
    if(bl('midway') && !o.dot){ const md = Math.hypot(e.x - p.x, e.z - p.z), er = e.r || 0.7; if(md >= BRAWL_R + er && md <= FAR_R + er){ dmg *= 1 + MID_K + 0.13 * (bl('midway') - 1); o.midHit = true; statAdd('midHits'); if((save.stats.midHits || 0) >= 200) unlock('mid200'); } }
    if(bl('kin') && !o.dot && P.lastType && e.type === P.lastType){ dmg *= 1 + KIN_K + 0.13 * (bl('kin') - 1); o.kinHit = true; statAdd('kinHits'); if((save.stats.kinHits || 0) >= 200) unlock('kin200'); }
    if(bl('retreat') && !o.dot && retreatUp(e)){ dmg *= 1 + RETREAT_K + 0.13 * (bl('retreat') - 1); o.retreatHit = true; statAdd('retreatHits'); if((save.stats.retreatHits || 0) >= 200) unlock('retreat200'); }
    if(bl('chase') && !o.dot && chaseUp(e)){ dmg *= 1 + CHASE_K + 0.13 * (bl('chase') - 1); o.chaseHit = true; statAdd('chaseHits'); if((save.stats.chaseHits || 0) >= 200) unlock('chase200'); }
    if(bl('herd') && !o.dot && herdUp(e)){ dmg *= 1 + HERD_K + 0.13 * (bl('herd') - 1); o.herdHit = true; statAdd('herdHits'); if((save.stats.herdHits || 0) >= 200) unlock('herd200'); }
    if(bl('drill') && !o.dot){ const dn = drillStep(e); if(dn > 0){ dmg *= 1 + dn * (DRILL_K + 0.02 * (bl('drill') - 1)); if(dn >= DRILL_MAX){ o.drillFull = true; statAdd('drillHits'); if((save.stats.drillHits || 0) >= 200) unlock('drill200'); if(p.drillShown !== e){ p.drillShown = e; floaters.add(e.x, 3.6, e.z, '🔩 끝까지 파고듦!', 'crit'); } } } }
    if(bl('lore') && !o.dot && loreUp(e)){ dmg *= 1 + LORE_K + 0.15 * (bl('lore') - 1); o.loreHit = true; statAdd('loreHits'); if((save.stats.loreHits || 0) >= 200) unlock('lore200'); }
    if(bl('center') && !o.dot && centerUp(e)){ dmg *= 1 + CENTER_K + 0.15 * (bl('center') - 1); o.centerHit = true; statAdd('centerHits'); if((save.stats.centerHits || 0) >= 200) unlock('center200'); }
    if(bl('wallpin') && !o.dot && wallUp(e)){ dmg *= 1 + WALL_K + 0.15 * (bl('wallpin') - 1); o.wallHit = true; statAdd('wallpinHits'); if((save.stats.wallpinHits || 0) >= 200) unlock('wallpin200'); }
    if(bl('stray') && !o.dot && !e.boss && strayUp(e)){ dmg *= 1 + STRAY_K + 0.15 * (bl('stray') - 1); o.strayHit = true; statAdd('strayHits'); if((save.stats.strayHits || 0) >= 200) unlock('stray200'); }
    if(bl('pulse') && !o.dot && G.run.time >= (p.pulseNext || 0)){ dmg *= 1 + PULSE_K + 0.25 * (bl('pulse') - 1); o.pulseHit = true; p.pulseNext = G.run.time + (bl('pulse') >= 2 ? PULSE_T2 : PULSE_T); floaters.add(p.x, 3.6, p.z, '💓 박동!', 'info'); statAdd('pulseHits'); if((save.stats.pulseHits || 0) >= 150) unlock('pulse150'); }
    if(bl('glint') && !o.dot){ if(G.run.time < (p.glintT || -1)){ dmg *= 1 + GLINT_K + 0.1 * (bl('glint') - 1); o.glintHit = true; statAdd('glintHits'); if((save.stats.glintHits || 0) >= 200) unlock('glint200'); } if(crit){ if(!(G.run.time < (p.glintT || -1))) floaters.add(p.x, 3.6, p.z, '✨ 반짝!', 'info'); p.glintT = G.run.time + GLINT_T; } }
    if(bl('harvest') && !o.dot){ const hb = harvestBonus(); if(hb > 0){ dmg *= 1 + hb; if(hb >= harvestCap() - 1e-9) o.harvFull = true; if(hb >= 0.15){ statAdd('harvestHits'); if((save.stats.harvestHits || 0) >= 200) unlock('harvest200'); } } }
    if(bl('journey') && !o.dot){ const jb = journeyBonus(); if(jb > 0){ dmg *= 1 + jb; if(jb >= 0.15){ o.jourHit = true; statAdd('journeyHits'); if((save.stats.journeyHits || 0) >= 200) unlock('journey200'); } } }
    if(bl('medley') && !o.dot){ const mb = medleyBonus(); if(mb > 0){ dmg *= 1 + mb; o.medHit = true; if(mb >= 0.15){ statAdd('medleyHits'); if((save.stats.medleyHits || 0) >= 200) unlock('medley200'); } } }
    if(bl('focus') && !o.dot){ if(p.focusE === e) p.focusN = Math.min(FOC_MAX, (p.focusN || 0) + 1); else { p.focusE = e; p.focusN = 0; } if(p.focusN > 0){ dmg *= 1 + p.focusN * (FOC_K + 0.03 * (bl('focus') - 1)); o.focHit = true; o.focFull = p.focusN >= FOC_MAX; statAdd('focusHits'); if((save.stats.focusHits || 0) >= 200) unlock('focus200'); } }
    if(bl('reserve') && !o.dot && !(p.skillCd > 0) && !(p.hushT > 0)){ dmg *= 1 + RES_K + 0.2 * (bl('reserve') - 1); o.resHit = true; statAdd('reserveHits'); if((save.stats.reserveHits || 0) >= 200) unlock('reserve200'); }
    if(bl('grudge') && !o.dot && p.grudge === e){ dmg *= 1 + GRUDGE_K + 0.25 * (bl('grudge') - 1); o.grudgeHit = true; statAdd('grudgeHits'); if((save.stats.grudgeHits || 0) >= 150) unlock('grudge150'); }
    if(bl('cutin') && !o.dot && !e.boss && e.state === 'wind'){ dmg *= 1 + CUTIN_K + 0.25 * (bl('cutin') - 1); o.cutHit = true; statAdd('cutinHits'); if((save.stats.cutinHits || 0) >= 200) unlock('cutin200'); }
    if(bl('surge') && !o.dot && p.surgeT > 0){ dmg *= 1 + SURGE_K + 0.2 * (bl('surge') - 1); o.surgeHit = true; statAdd('surgeHits'); if((save.stats.surgeHits || 0) >= 200) unlock('surge200'); }
    if(bl('fan') && !o.dot && (e.burn > 0 || e.poison > 0)){ dmg *= 1 + FAN_K + 0.2 * (bl('fan') - 1); o.fanHit = true; statAdd('fanHits'); if((save.stats.fanHits || 0) >= 200) unlock('fan200'); }
    if(bl('farshot') && !o.noProc && Math.hypot(e.x - p.x, e.z - p.z) > FAR_R + (e.r || 0.7)){ dmg *= 1 + FAR_K + 0.2 * (bl('farshot') - 1); o.farHit = true; statAdd('farHits'); if((save.stats.farHits || 0) >= 300) unlock('far300'); }
    if(bl('brawl') && !o.noProc && Math.hypot(e.x - p.x, e.z - p.z) < BRAWL_R + (e.r || 0.7)){ dmg *= 1 + BRAWL_K + 0.15 * (bl('brawl') - 1); o.brawlHit = true; statAdd('brawlHits'); if((save.stats.brawlHits || 0) >= 300) unlock('brawl300'); }
    if(bl('momentum') && (p.runT || 0) >= MOM_T && !o.noProc){ dmg *= 1 + MOM_K + 0.2 * (bl('momentum') - 1); o.momHit = true; statAdd('momentumHits'); if((save.stats.momentumHits || 0) >= 150) unlock('momentum150'); }
    if(bl('poise') && (p.stillT || 0) >= POISE_T && !o.noProc){ dmg *= 1 + POISE_K + 0.25 * (bl('poise') - 1); o.poiseHit = true; statAdd('poiseHits'); if((save.stats.poiseHits || 0) >= 150) unlock('poise150'); }
    if(bl('first') && e.hp >= e.maxHp && !o.noProc){ dmg *= 1 + FIRST_K + 0.3 * (bl('first') - 1); o.firstHit = true; statAdd('firstHits'); if((save.stats.firstHits || 0) >= 200) unlock('first200'); }
    if(bl('crowd')){ const n = crowdN(); if(n){ dmg *= 1 + n * (CROWD_K + 0.03 * (bl('crowd') - 1)); o.crowdN = n; if(n >= 3){ statAdd('crowdHits'); if((save.stats.crowdHits || 0) >= 300) unlock('crowd300'); } } }
    if(bl('lone') && !o.noProc && loneUp()){ dmg *= 1 + LONE_K + 0.3 * (bl('lone') - 1); o.loneHit = true; statAdd('loneHits'); if((save.stats.loneHits || 0) >= 150) unlock('lone150'); if(!e.loneShown){ e.loneShown = true; floaters.add(e.x, 3.5, e.z, '마지막 한 놈!', 'crit'); parts.emit(e.x, 1.6, e.z, { n: 12, color: [0xFF6B6B, 0xFFD23F], speed: 5, up: 3, life: 0.5 }); } }
    if(bl('shatter') && e.freeze > 0){ dmg *= 1 + SHAT_K + 0.3 * (bl('shatter') - 1); o.shatHit = true; statAdd('shatterHits'); if((save.stats.shatterHits || 0) >= 100) unlock('shatter100'); parts.emit(e.x, 1.4, e.z, { n: 8, color: [0x9CE6FF, 0xFFFFFF], speed: 6, up: 3, life: 0.4 }); }
    if(e.marked && !o.noProc){ e.marked = false; o.markHit = true; dmg *= MARK_K + 0.3 * bl('mark'); P.markCd = MARK_CD - 1.5 * (bl('mark') - 1);
      FX.shock(e.x, e.z, 2.2, 0xFFD23F, { dur: 0.35 }); parts.emit(e.x, 1.6, e.z, { n: 16, color: [0xFFD23F, 0xFFF3B0, 0xFFFFFF], speed: 7, up: 3, life: 0.5 }); floaters.add(e.x, 3.3, e.z, '표식!', 'crit');
      statAdd('marks'); if((save.stats.marks || 0) >= 30) unlock('mark30'); }
  }
  // 방패 해골: 앞에서 맞으면 많이 막아요
  let guarded = false;
  if(e.def && e.def.guard && o.fx !== undefined && e.stun <= 0 && e.freeze <= 0 && e.state !== 'wind'){
    const from = Math.atan2(o.fx - e.x, o.fz - e.z); if(Math.abs(angDiff(from, e.face)) < 0.9){ dmg *= 0.3; guarded = true; }
  }
  if(e.ward > 0){ dmg *= 0.55; guarded = true; }
  e.hp -= dmg; if(!o.dot && !e.boss) e.punch = crit ? 1.3 : 1;
  if(e.affix === 'thorns' && o.melee && !(e.thornCd > 0) && e.hp > 0){ e.thornCd = 0.9; hurtPlayer(Math.max(4, e.dmg * 0.35), e); parts.emit(P.x, 1.2, P.z, { n: 8, color: [0xFF9500, 0xFFD23F], speed: 6, up: 2, life: 0.35 }); floaters.add(e.x, 3.2, e.z, '가시!', 'info'); }
  if(e.affix === 'frenzy' && !e.raged && e.hp > 0 && e.hp < e.maxHp * 0.5){ e.raged = true; e.spd *= 1.3; e.cdK = 1.6; flash(e.ch, 0xFF3B30, 1.6); e.ch.flashT = 0.5; floaters.add(e.x, 3.2, e.z, '분노!', 'crit'); FX.shock(e.x, e.z, 2.6, 0xFF3B30, { dur: 0.35 }); sfx.warn(); }
  floaters.add(e.x, 2.4 * (e.boss ? e.scale * 0.8 : 1), e.z, Math.max(1, Math.round(dmg)) + '', guarded ? 'guard' : crit ? 'crit' : o.dot ? 'heal' : '');
  if(!o.dot){
    flash(e.ch, crit ? 0xFFE27A : 0xffffff, crit ? 1.4 : 1);
    FX.burst(e.x + (Math.random() - 0.5) * 0.4, 1.1 * (e.boss ? e.scale * 0.7 : 1), e.z + (Math.random() - 0.5) * 0.4, crit ? 0xFFD23F : guarded ? 0xFFE9A8 : 0xFFFFFF, crit ? 2.4 : 1.5);
    if(o.melee) hitstop = Math.max(hitstop, crit ? 0.05 : 0.025);
    sfx.hit(crit);
    parts.emit(e.x, 1.2, e.z, { n: crit ? 10 : 5, color: crit ? [0xFFE27A, 0xFFFFFF] : [0xFFFFFF, 0xE8DCC8], speed: crit ? 6 : 4, up: 3, life: 0.4 });
    if(guarded){ parts.emit(e.x, 1.2, e.z, { n: 6, color: 0xFFD23F, speed: 5, up: 2, life: 0.3 }); }
    if(o.push && !e.boss){ const dx = e.x - (o.fx ?? p.x), dz = e.z - (o.fz ?? p.z), d = Math.hypot(dx, dz) || 1; const k = (guarded ? 0.3 : 1) * o.push * (e.elite ? 0.5 : 1) * 6; e.kx += dx / d * k; e.kz += dz / d * k; }
    if(o.stun && !e.boss){ e.stun = Math.max(e.stun, o.stun); e.state = 'hurt'; if(e.tg){ tele.list.includes(e.tg) && (e.tg.t = 0.0001, e.tg.onDone = null); } }
    else if(o.stun && e.boss){ e.stun = Math.max(e.stun, o.stun * 0.25); }
    if(o.burn) e.burn = Math.max(e.burn, o.burn);
    if(p.ultLock <= 0 && !o.noUlt) p.ult = Math.min(100, (p.ult || 0) + (o.melee ? 1.6 : 1.1) * (e.elite || e.boss ? 1.5 : 1));
    if(!o.noProc){
      p.hitCombo++; p.hitComboT = 2.2; UI.combo(p.hitCombo); if(p.hitCombo >= 30) unlock('combo30');
      if(bl('ember') && crit){ const was = e.burn > 0; e.burn = Math.max(e.burn, EMBER_T + bl('ember')); if(!was){ statAdd('emberLit'); parts.emit(e.x, 1.2, e.z, { n: 8, color: [0xFF9500, 0xFFD23F], speed: 3, up: 3, life: 0.5, grav: -2 }); } }
      if(bl('poison')){ e.poison = 3; e.poisonDps = st.atk * 0.35 * bl('poison') * (setLv('elem') ? 1.6 : 1); }
      if(bl('frost') && !e.boss && Math.random() < 0.12 * bl('frost') + (setLv('elem') ? 0.08 : 0) + (bl('shatter') ? 0.04 : 0)){ e.freeze = 1; freezeFx(e); }
    }
    // 맞으면 잠깐 움찔(정예·보스·공격 준비 중은 안 함)
    if(!e.boss && !e.elite && e.state === 'chase' && !guarded && Math.random() < 0.5){ e.state = 'hurt'; e.t = 0.22; play(e.ch, pick(['Hit_A', 'Hit_B']), { loop: false, restart: true, speed: 1.6 }); }
  }
  if(e.hp <= 0 && o.dot === 'burn'){ statAdd('burnKills'); if((save.stats.burnKills || 0) >= 60) unlock('burn60'); }
  if(e.hp <= 0 && !e.boss && e.burn > 0 && bl('ember')) emberSpread(e);
  if(e.hp <= 0 && o.poiseHit && e.boss) unlock('poiseBoss');
  if(e.hp <= 0 && o.dazeHit){ statAdd('dazeKills'); if((save.stats.dazeKills || 0) >= 60) unlock('dazeKill'); floaters.add(e.x, 3.4, e.z, '빈틈!', 'crit'); }
  if(e.hp <= 0 && o.dawnHit){ statAdd('dawnKills'); if((save.stats.dawnKills || 0) >= 60) unlock('dawnKill'); }
  if(e.hp <= 0 && o.prisHit){ statAdd('pristineKills'); if((save.stats.pristineKills || 0) >= 60) unlock('pristineKill'); }
  if(e.hp <= 0 && !e.boss && bl('domino')){ if(o.domFull){ statAdd('dominoKills'); if((save.stats.dominoKills || 0) >= 60) unlock('dominoKill'); } P.domN = dominoN() > 0 ? Math.min(DOM_MAX, P.domN + 1) : 1; P.domT = G.run.time; if(P.domN >= 2) floaters.add(e.x, 3.6, e.z, '🎳×' + P.domN, P.domN >= DOM_MAX ? 'crit' : 'heal'); }
  if(e.hp <= 0 && o.pulseHit){ statAdd('pulseKills'); if((save.stats.pulseKills || 0) >= 40) unlock('pulseKill'); }
  if(e.hp <= 0 && o.duelHit){ statAdd('duelKills'); if((save.stats.duelKills || 0) >= 60) unlock('duelKill'); }
  if(e.hp <= 0 && o.centerHit){ statAdd('centerKills'); if((save.stats.centerKills || 0) >= 60) unlock('centerKill'); }
  if(e.hp <= 0 && o.drillFull){ statAdd('drillKills'); if((save.stats.drillKills || 0) >= 60) unlock('drillKill'); }
  if(e.hp <= 0 && o.loreHit){ statAdd('loreKills'); if((save.stats.loreKills || 0) >= 60) unlock('loreKill'); }
  if(e.hp <= 0 && !e.boss && e.type){ if(bl('lore') && P.loreType !== e.type) floaters.add(e.x, 3.6, e.z, '📖 ' + (e.def.name || '') + ' 익힘', 'info'); P.loreType = e.type; }
  if(e.hp <= 0 && o.wallHit){ statAdd('wallpinKills'); if((save.stats.wallpinKills || 0) >= 60) unlock('wallpinKill'); }
  if(e.hp <= 0 && o.thriftHit){ statAdd('thriftKills'); if((save.stats.thriftKills || 0) >= 60) unlock('thriftKill'); }
  if(e.hp <= 0 && o.hopHit){ statAdd('hopKills'); if((save.stats.hopKills || 0) >= 60) unlock('hopKill'); }
  if(e.hp <= 0 && o.underdogHit){ statAdd('underdogKills'); if((save.stats.underdogKills || 0) >= 60) unlock('underdogKill'); }
  if(e.hp <= 0 && o.festerHit){ statAdd('festerKills'); if((save.stats.festerKills || 0) >= 60) unlock('festerKill'); }
  if(e.hp <= 0 && o.smallHit){ statAdd('smallKills'); if((save.stats.smallKills || 0) >= 60) unlock('smallKill'); }
  if(e.hp <= 0 && o.vetHit){ statAdd('veteranKills'); if((save.stats.veteranKills || 0) >= 60) unlock('veteranKill'); floaters.add(e.x, 3.4, e.z, '🕰️ 오래 버텼지!', 'crit'); }
  if(e.hp <= 0 && o.freshHit){ statAdd('freshKills'); if((save.stats.freshKills || 0) >= 60) unlock('freshKill'); floaters.add(e.x, 3.4, e.z, '🐣 눈 뜨자마자!', 'crit'); }
  if(e.hp <= 0 && o.jugHit){ statAdd('juggleKills'); if((save.stats.juggleKills || 0) >= 60) unlock('juggleKill'); floaters.add(e.x, 3.4, e.z, '🏓 받아쳤다!', 'crit'); }
  if(e.hp <= 0 && o.midHit){ statAdd('midKills'); if((save.stats.midKills || 0) >= 60) unlock('midKill'); floaters.add(e.x, 3.4, e.z, '📐 딱 좋은 거리!', 'crit'); }
  if(e.hp <= 0 && o.kinHit){ statAdd('kinKills'); if((save.stats.kinKills || 0) >= 60) unlock('kinKill'); floaters.add(e.x, 3.4, e.z, '🏷️ 또 너구나!', 'crit'); }
  if(e.hp <= 0 && o.retreatHit){ statAdd('retreatKills'); if((save.stats.retreatKills || 0) >= 60) unlock('retreatKill'); floaters.add(e.x, 3.4, e.z, '🔙 물러서며 한 방!', 'crit'); }
  if(e.hp <= 0 && o.chaseHit){ statAdd('chaseKills'); if((save.stats.chaseKills || 0) >= 60) unlock('chaseKill'); floaters.add(e.x, 3.4, e.z, '🏃 따라잡았다!', 'crit'); }
  if(e.hp <= 0 && o.herdHit){ statAdd('herdKills'); if((save.stats.herdKills || 0) >= 60) unlock('herdKill'); }
  if(e.hp <= 0 && o.strayHit){ statAdd('strayKills'); if((save.stats.strayKills || 0) >= 60) unlock('strayKill'); }
  if(e.hp <= 0 && o.glintHit){ statAdd('glintKills'); if((save.stats.glintKills || 0) >= 60) unlock('glintKill'); }
  if(e.hp <= 0 && o.jingHit){ statAdd('jingleKills'); if((save.stats.jingleKills || 0) >= 60) unlock('jingleKill'); }
  if(e.hp <= 0 && bl('march')){ if(o.marchFull){ statAdd('marchKills'); if((save.stats.marchKills || 0) >= 60) unlock('marchKill'); } const was = P.marchN || 0; P.marchN = Math.min(MARCH_MAX, was + 1); if(P.marchN === MARCH_MAX && was < MARCH_MAX) floaters.add(P.x, 3.6, P.z, '🎖️ 무사 행진 10걸음!', 'crit'); }
  if(e.hp <= 0 && o.duskFull){ statAdd('duskKills'); if((save.stats.duskKills || 0) >= 60) unlock('duskKill'); }
  if(e.hp <= 0 && bl('harvest') && G.run){ if(o.harvFull){ statAdd('harvestKills'); if((save.stats.harvestKills || 0) >= 60) unlock('harvestKill'); } if(!e.boss){ if(G.run.harvRoom !== G.run.roomT0){ G.run.harvRoom = G.run.roomT0; G.run.harvN = 0; } const was = harvestBonus(); G.run.harvN = (G.run.harvN || 0) + 1; if(was < harvestCap() - 1e-9 && harvestBonus() >= harvestCap() - 1e-9) floaters.add(P.x, 3.6, P.z, '🌾 수확 가득!', 'crit'); } }
  if(e.hp <= 0 && o.jourHit){ statAdd('journeyKills'); if((save.stats.journeyKills || 0) >= 60) unlock('journeyKill'); }
  if(e.hp <= 0 && o.medHit){ statAdd('medleyKills'); if((save.stats.medleyKills || 0) >= 80) unlock('medleyKill'); }
  if(e.hp <= 0 && o.wealthHit){ statAdd('wealthKills'); if((save.stats.wealthKills || 0) >= 80) unlock('wealthKill'); }
  if(e.hp <= 0 && o.focHit){ if(P.focusE === e){ P.focusE = null; P.focusN = 0; } if(o.focFull){ statAdd('focusKills'); if((save.stats.focusKills || 0) >= 40) unlock('focusKill'); floaters.add(e.x, 3.4, e.z, '🔂 끝까지!', 'crit'); } }
  if(e.hp <= 0 && o.resHit){ statAdd('reserveKills'); if((save.stats.reserveKills || 0) >= 60) unlock('reserveKill'); }
  if(e.hp <= 0 && o.grudgeHit){ statAdd('grudgeKills'); if((save.stats.grudgeKills || 0) >= 40) unlock('grudgeKill'); floaters.add(e.x, 3.4, e.z, '💢 앙갚음!', 'crit'); if(P.grudge === e) P.grudge = null; }
  if(e.hp <= 0 && o.cutHit){ statAdd('cutinKills'); if((save.stats.cutinKills || 0) >= 50) unlock('cutinKill'); floaters.add(e.x, 3.4, e.z, '✂️ 끊었다!', 'crit'); }
  if(e.hp <= 0 && o.surgeHit){ statAdd('surgeKills'); if((save.stats.surgeKills || 0) >= 60) unlock('surgeKill'); }
  if(e.hp <= 0 && o.backHit){ statAdd('backKills'); if((save.stats.backKills || 0) >= 50) unlock('backKill'); floaters.add(e.x, 3.4, e.z, '뒤를 잡았어요!', 'crit'); }
  if(e.hp <= 0 && o.fanHit){ statAdd('fanKills'); if((save.stats.fanKills || 0) >= 60) unlock('fanKill'); floaters.add(e.x, 3.4, e.z, '활활!', 'crit'); }
  if(e.hp <= 0 && o.farHit){ statAdd('farKills'); if((save.stats.farKills || 0) >= 100) unlock('farKill'); }
  if(e.hp <= 0 && o.brawlHit){ statAdd('brawlKills'); if((save.stats.brawlKills || 0) >= 100) unlock('brawlKill'); }
  if(e.hp <= 0 && o.momHit){ statAdd('momentumKills'); if(e.boss) unlock('momentumBoss'); }
  if(e.hp <= 0 && o.firstHit && e.elite) unlock('firstOne');
  if(e.hp <= 0 && o.sevHit && (e.elite || e.boss)) unlock('sevenElite');
  if(e.hp <= 0 && o.crowdN >= CROWD_MAX){ unlock('crowd5'); statAdd('crowdFull'); }
  if(e.hp <= 0 && o.shatHit){ statAdd('shatterKills'); if((save.stats.shatterKills || 0) >= 25) unlock('shatter25'); floaters.add(e.x, 3.4, e.z, '산산조각!', 'crit'); FX.shock(e.x, e.z, 1.8, 0x9CE6FF, { dur: 0.3 }); }
  if(e.hp <= 0 && o.loneHit){ statAdd('loneKills'); if((save.stats.loneKills || 0) >= 30) unlock('lone30'); }
  if(e.hp <= 0 && o.markHit){ statAdd('markKills'); if((save.stats.markKills || 0) >= 15) unlock('markKill15'); }
  if(e.hp <= 0){ const over = !e.boss && bl('overflow') && !o.overflow ? -e.hp : 0; if(e.boss) killBoss(e); else killEnemy(e); if(over >= 1) overflowHit(e, over); }
}
// 넘치는 힘: 적을 쓰러뜨리고 남은 피해가 가장 가까운 적에게 별빛 줄기로 넘어가요(한 번만)
const DAZE_K = 0.35; // 빈틈 노리기: 기절한 적에게 피해 +35%(겹치면 +60%)
const DAWN_K = 0.3, DAWN_T = 6; // 기선 제압: 방에 들어선 뒤 6초 동안 피해 +30%(겹치면 +50%)
const PRIS_K = 0.25; // 흠집 없는 몸: 체력이 가득하면 피해 +25%(겹치면 +45%)
const DOM_K = 0.05, DOM_T = 3, DOM_MAX = 5; // 도미노 처치: 쓰러뜨린 뒤 3초 안에 또 쓰러뜨릴 때마다 한 칸(최대 5), 칸마다 +5%(겹치면 +8%)
function dominoN(){ return P && P.domN > 0 && G.run && G.run.time - (P.domT || 0) < DOM_T ? P.domN : 0; }
const PULSE_T = 3, PULSE_T2 = 2.5, PULSE_K = 0.5; // 별의 박동: 3초(겹치면 2.5초)마다 고동 뒤 첫 공격(도트 빼고) 피해 +50%(겹치면 +75%)
const DUEL_A = Math.PI / 3, DUEL_K = 0.25; // 정면 승부: 나를 똑바로 보고 있는(몸 방향이 나와 60° 안) 적에게 피해 +25%(겹치면 +37%) — 등 뒤 찌르기의 반대, 보스 포함
const STRAY_R = 4, STRAY_K = 0.3; // 무리 잃은 놈: 둘레 4 안에 다른 적이 없는(다른 적은 어딘가 살아 있는) 적에게 피해 +30%(겹치면 +45%)
const WALL_D = 3.5, WALL_K = 0.3; // 벽몰이: 섬 가장자리(벽에서 3.5 안)에 있는 적에게 피해 +30%(겹치면 +45%), 보스 포함
const CENTER_R = 5, CENTER_K = 0.3; // 한복판: 섬 가운데에서 5 안에 있는 적에게 피해 +30%(겹치면 +45%), 보스 포함 — 벽몰이의 반대
const DRILL_K = 0.05, DRILL_MAX = 6; // 파고드는 날: 같은 적을 이어 때리면 앞서 쌓인 겹마다 +5%(겹치면 +7%), 최대 6겹 · 다른 적을 때리면 0부터
function drillStep(e){ const p = P; if(p.drillE !== e){ p.drillE = e; p.drillN = 0; return 0; } p.drillN = Math.min(DRILL_MAX, (p.drillN || 0) + 1); return p.drillN; }
const LORE_K = 0.3; // 익힌 솜씨: 마지막으로 쓰러뜨린 적(보스 빼고)과 같은 종류에게 피해 +30%(겹치면 +45%)
function loreUp(e){ return !!P.loreType && e.type === P.loreType; }
function centerUp(e){ return !!arena && Math.hypot(e.x, e.z) < CENTER_R; }
function wallUp(e){ return !!arena && Math.hypot(e.x, e.z) > arena.R - WALL_D; }
const HOP_K = 0.25; // 번갈아 베기: 바로 전에 직접 때린 적(P.hopE)과 다른 적을 때리면 직접 피해 +25%(겹치면 +38%), 보스 포함 — 한 놈만 패기·파고드는 날의 반대
const UNDERDOG_K = 0.3; // 약자의 반격: 적의 체력 비율(hp/maxHp)이 내 체력 비율보다 높으면 직접 피해 +30%(겹치면 +45%), 보스 포함
function underdogUp(e){ return P && P.maxHp > 0 && e.maxHp > 0 && e.hp / e.maxHp > P.hp / P.maxHp; }
const FESTER_K = 0.3; // 곪은 상처: 독(e.poison) 또는 불(e.burn)이 남은 적에게 직접 피해 +30%(겹치면 +45%), 보스 포함 — 얼음 깨기(언 적)의 독·불 짝꿍
function festerUp(e){ return (e.poison || 0) > 0 || (e.burn || 0) > 0; }
const CHASE_V = 2, CHASE_COS = 0.7, CHASE_K = 0.25; // 추격의 칼끝: 내가 속도 2 넘게 그 적 쪽(±45°)으로 달리며 때리면 피해 +25%(겹치면 +38%) — 평형 자세(멈춤)의 반대, 보스 포함
const SMALL_K = 0.3, SMALL_HP = 36; // 잔챙이 쓸기: 기본 체력(data hp) 36 이하이고 정예·보스가 아닌 적에게 직접 피해 +30%(겹치면 +45%) — 거인 사냥꾼(보스·정예)의 반대
function smallOne(e){ return !e.boss && !e.elite && !!e.def && (e.def.hp || 99) <= SMALL_HP; }
const VET_K = 0.25, VET_T = 10; // 오래 버틴 놈: 땅에서 올라온 지 10초 넘은 적에게 직접 피해 +25%(겹치면 +38%) — 갓 깨어난 놈(2.5초 안)의 반대, 뒷심(방 시간)과 달리 적마다 따로
const FRESH_K = 0.3, FRESH_T = 2.5; // 갓 깨어난 놈: 땅에서 올라온(spawn 끝난) 지 2.5초 안 된 적에게 직접 피해 +30%(겹치면 +45%) — 기선 제압(방 들어선 6초)과 달리 적마다 따로, 늦게 나온 적도
const JUG_K = 0.25, JUG_V = 2; // 밀려난 놈 쫓기: 밀쳐져 뒤로 튕겨 가는 중(넉백 속도 2 넘게)인 적에게 직접 피해 +25%(겹치면 +38%) — 빈틈 노리기(기절)와 달리 '밀려나는 동안', 보스는 안 밀리니 해당 없음
const MID_K = 0.2; // 알맞은 거리: 맞붙기(BRAWL_R 2.6)보다 멀고 먼 과녁(FAR_R 7)보다 가까운 적에게 직접 피해 +20%(겹치면 +33%) — 잉크 정원 징검돌의 별조각판
const KIN_K = 0.25; // 이어 사냥: 바로 전에 쓰러뜨린 적(P.lastType, killEnemy에서 기록)과 같은 종류(e.type)를 때리면 직접 피해 +25%(겹치면 +38%), 보스 포함 — 잉크 정원 이름표의 별조각판
const RETREAT_K = 0.25; // 물러서며 베기: 내가 속도 2 넘게 그 적 반대쪽(±45°)으로 물러나며 때리면 피해 +25%(겹치면 +38%) — 추격의 칼끝의 반대, 보스 포함
function retreatUp(e){ const vx = P.vx || 0, vz = P.vz || 0, v = Math.hypot(vx, vz); if(v < CHASE_V || P.state === 'dodge') return false; const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 1; return (vx * dx + vz * dz) / (v * d) < -CHASE_COS; }
function chaseUp(e){ const vx = P.vx || 0, vz = P.vz || 0, v = Math.hypot(vx, vz); if(v < CHASE_V || P.state === 'dodge') return false; const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 1; return (vx * dx + vz * dz) / (v * d) > CHASE_COS; }
const HERD_R = 4, HERD_N = 2, HERD_K = 0.25; // 무리 사냥: 둘레 4 안에 다른 적이 2마리 넘게 있는 적에게 피해 +25%(겹치면 +38%) — 무리 잃은 놈의 반대, 보스 포함
function herdUp(e){ let n = 0; for(const o of enemies){ if(o === e || o.dead || o.state === 'spawn') continue; if(Math.hypot(o.x - e.x, o.z - e.z) < HERD_R + (o.r || 0) && ++n >= HERD_N) return true; } return false; }
function strayUp(e){ let other = false; for(const o of enemies){ if(o === e || o.dead || o.state === 'spawn') continue; other = true; if(Math.hypot(o.x - e.x, o.z - e.z) < STRAY_R + (o.r || 0)) return false; } return other; }
const GLINT_T = 2.5, GLINT_K = 0.2; // 반짝 여운: 치명타 뒤 2.5초 동안 피해 +20%(겹치면 +30%)
const JING_T = 3, JING_K = 0.22; // 짤랑 기세: 동전을 주우면 3초 동안 피해 +22%(겹치면 +34%)
const MARCH_K = 0.03, MARCH_MAX = 10; // 무사 행진: 다치지 않고 쓰러뜨린 적마다 한 걸음(최대 10), 걸음마다 +3%(겹치면 +4.5%), 맞으면 0
const DUSK_T0 = 6, DUSK_STEP = 2, DUSK_K = 0.04, DUSK_K2 = 0.06, DUSK_CAP = 0.3, DUSK_CAP2 = 0.45; // 뒷심: 방에 들어선 지 6초 뒤부터 2초마다 +4%(겹치면 +6%), 최대 30%(45%)
function duskCap(){ return bl('dusk') > 1 ? DUSK_CAP2 : DUSK_CAP; }
function duskBonus(){ const lv = bl('dusk'); if(!lv || !G.run || G.run.roomT0 == null) return 0; const t = G.run.time - G.run.roomT0 - DUSK_T0; if(t < DUSK_STEP) return 0; return Math.min(duskCap(), Math.floor(t / DUSK_STEP) * (lv > 1 ? DUSK_K2 : DUSK_K)); }
const MED_K = 0.01, MED_K2 = 0.015, MED_CAP = 0.25, MED_CAP2 = 0.35; // 축복 꾸러미: 가진 축복 가짓수(자기 포함)마다 +1%(겹치면 1.5%), 최대 25%(35%)
const HARV_K = 0.03, HARV_K2 = 0.045, HARV_CAP = 0.3, HARV_CAP2 = 0.45; // 한 방 수확: 지금 방에서 쓰러뜨린 적마다 피해 +3%(겹치면 4.5%), 최대 30%(45%), 새 방에서 0
function harvestCap(){ return bl('harvest') > 1 ? HARV_CAP2 : HARV_CAP; }
function harvestBonus(){ const lv = bl('harvest'); if(!lv || !G.run || G.run.harvRoom !== G.run.roomT0) return 0; return Math.min(harvestCap(), (G.run.harvN || 0) * (lv > 1 ? HARV_K2 : HARV_K)); }
const JOUR_K = 0.015, JOUR_K2 = 0.0225, JOUR_CAP = 0.3, JOUR_CAP2 = 0.45; // 긴 여정: 이번 원정에서 정리한 방마다 피해 +1.5%(겹치면 2.25%), 최대 30%(45%)
function journeyBonus(){ const lv = bl('journey'); if(!lv || !G.run) return 0; return Math.min(lv > 1 ? JOUR_CAP2 : JOUR_CAP, (G.run.roomsCleared || 0) * (lv > 1 ? JOUR_K2 : JOUR_K)); }
function medleyBonus(){ const lv = bl('medley'); if(!lv || !G.run) return 0; const n = Object.keys(G.run.bless).filter(k => G.run.bless[k] > 0).length; return Math.min(lv > 1 ? MED_CAP2 : MED_CAP, n * (lv > 1 ? MED_K2 : MED_K)); }
const WEALTH_PER = 8, WEALTH_PER2 = 6, WEALTH_CAP = 0.3, WEALTH_CAP2 = 0.45; // 두둑한 지갑: 들고 있는 동전 8개(겹치면 6개)마다 피해 +1%, 최대 30%(겹치면 45%)
function thriftBonus(){ const lv = bl('thrift'); if(!lv || !G.run) return 0; return Math.max(0, (lv > 1 ? WEALTH_CAP2 : WEALTH_CAP) - Math.floor((G.run.coins || 0) / (lv > 1 ? WEALTH_PER2 : WEALTH_PER)) * 0.01); } // 빈 주머니: 동전 0개면 +30%(겹치면 45%), 8개(6개)마다 1%씩 줄어요 — 두둑한 지갑의 반대
function wealthBonus(){ const lv = bl('wealth'); if(!lv || !G.run) return 0; return Math.min(lv > 1 ? WEALTH_CAP2 : WEALTH_CAP, Math.floor((G.run.coins || 0) / (lv > 1 ? WEALTH_PER2 : WEALTH_PER)) * 0.01); }
const FOC_K = 0.06, FOC_MAX = 5; // 한 놈만 패기: 같은 적을 이어 때리면 겹당 +6%(겹치면 +9%), 최대 5겹
const RES_K = 0.25; // 아껴 둔 힘: 기술이 준비된 동안 피해 +25%(겹치면 +45%)
const GRUDGE_K = 0.4; // 앙갚음: 마지막으로 나를 다치게 한 적에게 피해 +40%(겹치면 +65%)
const CUTIN_K = 0.35; // 주문 끊기: 예고(wind) 중인 비보스 적에게 피해 +35%(겹치면 +60%)
const SURGE_T = 3, SURGE_K = 0.3; // 기술 여운: 영웅 기술 뒤 3초 동안 피해 +30%(겹치면 +50%)
const BACK_K = 0.4, BACK_A = 1.9; // 등 뒤 찌르기: 나를 향한 방향과 몸 방향이 1.9라디안(약 110°) 넘게 벌어지면 피해 +40%(겹치면 +65%), 보스 제외
const FAN_K = 0.3; // 부채질: 불타거나 독에 걸린 적에게 피해 +30%(겹치면 +50%)
const FAR_R = 7, FAR_K = 0.25; // 먼 과녁: 7 넘게 떨어진 적에게 피해 +25%(겹치면 +45%)
const BRAWL_R = 2.6, BRAWL_K = 0.22; // 맞붙기: 바로 곁 적에게 피해 +22%(겹치면 +37%)
const MOM_T = 1.2, MOM_K = 0.25; // 달리는 힘: 1.2초 넘게 움직이면 피해 +25%(겹치면 +45%)
const POISE_T = 0.8, POISE_K = 0.35; // 흔들림 없는 자세: 0.8초 멈추면 피해 +35%(겹치면 +60%)
const SPLIT_N = 2, SPLIT_HP = 0.6, SPLIT_FAST = 4; // 쪼개지는 뼈 해골: 조각 2, 체력 60%, 4초 안에 모두 처치하면 깔끔
const SWIFT_T = 25, SWIFT_HEAL = 0.08; // 신속 정리: 25초(겹치면 35초) 안에 방을 정리하면 체력 8% + 동전
const CROWD_R = 4.5, CROWD_MAX = 5, CROWD_K = 0.06; // 포위 돌파: 둘레 적 하나마다 +6%(겹치면 +9%), 최대 5마리
function crowdN(){ let n = 0; for(const o of enemies){ if(o.dead || o.state === 'spawn') continue; if(Math.hypot(o.x - P.x, o.z - P.z) < CROWD_R + (o.r || 0)) n++; } return Math.min(CROWD_MAX, n); }
const SHAT_K = 0.6; // 얼음 깨기: 얼어 있는 적에게 피해 +60%(겹치면 +90%)
const LONE_K = 0.4; // 마지막 한 놈: 살아 있는 적이 하나뿐이면 피해 +40%(겹치면 +70%)
function loneUp(){ let n = 0; for(const o of enemies){ if(o.dead) continue; if(++n > 1) return false; } return n === 1; }
const MIR_N = 2, MIR_T = 9, MIR_D = 3.2; // 환영 해골: 환영 2, 9초, 3.2 떨어진 자리
function mirClones(e){ return enemies.filter(o => o.mir && !o.dead && o.mirOwner === e); }
function castMirage(e){
  const pts = [[e.x, e.z]]; const R = arena ? arena.R - 1.5 : 99;
  for(let i = 0; i < MIR_N; i++){ const a = e.face + Math.PI / 2 + i * Math.PI + (Math.random() - 0.5) * 0.6; let x = e.x + Math.sin(a) * MIR_D, z = e.z + Math.cos(a) * MIR_D; const l = Math.hypot(x, z); if(l > R){ x *= R / l; z *= R / l; } pts.push([x, z]); }
  for(let i = pts.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
  e.x = pts[0][0]; e.z = pts[0][1]; e.state = 'spawn'; e.t = 1.0; play(e.ch, 'Spawn_Ground_Skeletons', { loop: false, restart: true, speed: clipLen('Spawn_Ground_Skeletons') / 1.0 });
  for(let i = 1; i < pts.length; i++){ const o = spawnEnemy('mirage', pts[i][0], pts[i][1], { affix: null }); o.mir = true; o.mirOwner = e; o.mirT = MIR_T; o.hp = o.maxHp = 1; o.dmg = 0; o.cd = 99; }
  FX.shock(e.x, e.z, 2.6, 0xFF7AC8, { dur: 0.4 }); statAdd('mirageCasts');
}
const SEV_N = 7, SEV_K = 1.2; // 일곱째 별: 7번(겹치면 5번)마다 확정 치명타, 그 한 방 ×1.2
const FIRST_K = 0.5; // 선제 일격: 다치지 않은 적에게 첫 피해 +50%(겹치면 +80%)
const MARK_R = 12, MARK_CD = 6, MARK_K = 1.5; // 사냥 표식: 12 안, 6초(겹치면 4.5초), 피해 ×1.8(겹치면 2.1)
// 불씨: 불붙은 채 쓰러지면 EMBER_R 안 가장 가까운 안 타는 적에게 옮겨붙어요
const EMBER_T = 1.5, EMBER_R = 5;
function emberSpread(e){
  let best = null, bd = EMBER_R; for(const o of enemies){ if(o.dead || o === e || o.state === 'spawn' || o.burn > 0) continue; const d = Math.hypot(o.x - e.x, o.z - e.z); if(d < bd){ bd = d; best = o; } }
  if(!best) return; best.burn = Math.max(best.burn, EMBER_T + bl('ember'));
  const n = 8; for(let i = 0; i <= n; i++){ const t = i / n; parts.emit(lerp(e.x, best.x, t), 0.8 + Math.sin(t * Math.PI) * 1.4, lerp(e.z, best.z, t), { n: 2, color: [0xFF9500, 0xFF5A1F, 0xFFD23F], speed: 1, up: 1, life: 0.4, grav: -1 }); }
  floaters.add(best.x, 2.4, best.z, '옮겨붙음!', 'crit'); statAdd('emberSpread'); if((save.stats.emberSpread || 0) >= 30) unlock('ember30');
}
function overflowHit(e, over){
  let best = null, bd = OVERFLOW_R; for(const o of enemies){ if(o.dead || o === e || o.state === 'spawn') continue; const d = Math.hypot(o.x - e.x, o.z - e.z); if(d < bd){ bd = d; best = o; } }
  if(!best) return; const dmg = over * (0.6 + 0.3 * bl('overflow'));
  const n = 10; for(let i = 0; i <= n; i++){ const t = i / n; parts.emit(lerp(e.x, best.x, t), 1.2 + Math.sin(t * Math.PI) * 1.2, lerp(e.z, best.z, t), { n: 2, color: [0xFFD23F, 0xFFFFFF], speed: 1, up: 0.5, life: 0.35 }); }
  FX.burst(best.x, 1.2, best.z, 0xFFD23F, 2); floaters.add(best.x, 3, best.z, '넘침!', 'crit');
  statAdd('overflows'); if((save.stats.overflows || 0) >= 30) unlock('overflow30');
  damageEnemy(best, dmg, { noProc: true, overflow: true });
}
function killEnemy(e){
  if(e.dead) return; e.dead = true; e.deadT = 1.6;
  if(!e.boss){ const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 1; e.fly = { vx: dx / d * 7, vz: dz / d * 7, vy: 5.5, y: 0, spin: (Math.random() < .5 ? -1 : 1) * 9 }; e.ch.obj.scale.setScalar(e.elite ? 1.35 : 1); }
  if(e.tg && tele.list.includes(e.tg)){ tele.remove(e.tg); tele.list.splice(tele.list.indexOf(e.tg), 1); }
  if(e.ring){ e.ch.obj.remove(e.ring); }
  unflash(e.ch);
  play(e.ch, e.boss ? 'Death_A' : 'Death_C_Skeletons', { loop: false, restart: true, speed: 1.1 });
  sfx.bone(); FX.glow(e.x, 1, e.z, e.elite ? 0xFFD23F : 0xFFF4DC, e.elite ? 5 : 3, 0.35); parts.emit(e.x, 1, e.z, { n: e.elite ? 24 : 12, color: [0xF4EEDF, 0xE0D4BC, 0xFFFFFF], speed: 5, up: 4, life: 0.8, size: 1.3 });
  const r = G.run; if(e.boss) return; // 보스는 따로
  if(e.mir){ e.fly = null; e.deadT = 0.5; FX.shock(e.x, e.z, 1.4, 0xFF7AC8, { dur: 0.3 }); parts.emit(e.x, 1.2, e.z, { n: 12, color: [0xFF7AC8, 0xFFFFFF], speed: 4, up: 3, life: 0.5 }); if(e.mirOwner && !e.mirOwner.dead) statAdd('miragePops'); return; }
  if(bl('bone')){ const mx = boneMax(); if((P.bones || 0) < mx){ P.bones = (P.bones || 0) + 1; parts.emit(e.x, 1, e.z, { n: 6, color: [0xF4EEDF, 0xFFFFFF], speed: 3, up: 2, life: 0.5 }); } }
  if(e.props && e.props.ward) e.props.ward.visible = false;
  if(e.def.bomb && !e.selfBoom){ e.fly = null; later(0.18, () => bombBlast(e, true)); }
  if(e.def.bomb && e.props.bomb) later(0.18, () => { e.props.bomb.visible = false; });
  if(e.selfBoom){ e.props.bomb.visible = false; e.fly = null; e.deadT = 0.7; return; }
  if(e.def.priest) statAdd('priests');
  if(e.def.hook){ statAdd('hookers'); }
  if(e.def.charge){ statAdd('chargers'); if(e.state === 'dizzy' && e.crashed){ statAdd('crashKills'); if((save.stats.crashKills || 0) >= 5) unlock('crash5'); } }
  if(e.def.web) statAdd('webbers');
  if(e.def.boom){ statAdd('boomers'); if(!e.thrown){ statAdd('boomQuick'); } }
  if(e.def.thief){ statAdd('thieves'); if(e.loot > 0){ dropCoins(e.x, e.z, e.loot * THIEF_BACK); statAdd('thiefCatch'); if((save.stats.thiefCatch || 0) >= 8) unlock('thief8'); floaters.add(e.x, 3.3, e.z, '되찾았어요 ×' + THIEF_BACK, 'heal'); e.loot = 0; } else if(!e.stole){ statAdd('thiefNone'); if((save.stats.thiefNone || 0) >= 5) unlock('thiefNone'); } }
  if(e.def.split && !e.splitKid){ statAdd('splitters'); if((save.stats.splitters || 0) >= 10) unlock('splitter10'); const grp = { n: 0, t0: G.run.time };
    for(let i = 0; i < SPLIT_N; i++){ const a = e.face + Math.PI / 2 + i * Math.PI, x = e.x + Math.sin(a) * 1.4, z = e.z + Math.cos(a) * 1.4; const o = spawnEnemy('minion', x, z); o.splitKid = true; o.splitGrp = grp; grp.n++; o.hp = o.maxHp = o.maxHp * SPLIT_HP; parts.emit(x, 0.8, z, { n: 10, color: [0xC77DFF, 0xFFFFFF], speed: 4, up: 3, life: 0.5 }); }
    FX.shock(e.x, e.z, 2, 0xC77DFF, { dur: 0.35 }); floaters.add(e.x, 2.8, e.z, '쩍!', 'info'); }
  if(e.splitKid && e.splitGrp){ const g = e.splitGrp; g.n--; if(g.n <= 0 && G.run.time - g.t0 <= SPLIT_FAST){ statAdd('splitFast'); if((save.stats.splitFast || 0) >= 5) unlock('splitFast5'); floaters.add(e.x, 3, e.z, '깔끔!', 'crit'); } }
  if(e.def.jail){ statAdd('jailers'); if((save.stats.jailers || 0) >= 10) unlock('jailer10'); if(cageUp(e)){ statAdd('cageBreak'); if((save.stats.cageBreak || 0) >= 5) unlock('cageBreak5'); floaters.add(e.x, 3.2, e.z, '창살 와르르!', 'crit'); } for(const h of hazards) if(h.kind === 'cage' && h.owner === e) h.t = Math.min(h.t, 0.01); }
  if(e.def.mirage && !e.mir){ statAdd('mirages'); if((save.stats.mirages || 0) >= 10) unlock('mirage10'); const cl = mirClones(e); if(cl.length){ statAdd('mirageTrue'); if((save.stats.mirageTrue || 0) >= 5) unlock('mirageTrue5'); floaters.add(e.x, 3.2, e.z, '진짜를 찾았어요!', 'crit'); for(const o of cl){ o.hp = 0; killEnemy(o); } } }
  if(e.def.scope){ statAdd('aimers'); if((save.stats.aimers || 0) >= 10) unlock('aimer10'); if(e.state === 'wind'){ statAdd('aimCut'); floaters.add(e.x, 3, e.z, '조준 끊기!', 'crit'); } }
  if(e.def.flamer){ statAdd('flamers'); if((save.stats.flamers || 0) >= 10) unlock('flamer10'); if(e.state === 'wind' || e.flT > 0){ statAdd('flamerCut'); floaters.add(e.x, 3.2, e.z, '불길 꺼짐!', 'crit'); } }
  if(e.def.pinball){ statAdd('pinballers'); if((save.stats.pinballers || 0) >= 10) unlock('pinball10'); if(e.state === 'wind'){ statAdd('pinballCut'); floaters.add(e.x, 3.2, e.z, '틸트!', 'crit'); } }
  if(e.def.roller){ statAdd('rollers'); if((save.stats.rollers || 0) >= 10) unlock('roller10'); if(e.state === 'wind'){ statAdd('rollerCut'); floaters.add(e.x, 3.2, e.z, '바위 멈춤!', 'crit'); } }
  if(e.def.wisp){ statAdd('wisps'); if((save.stats.wisps || 0) >= 10) unlock('wisp10'); if(e.state === 'wind' || e.wsp){ statAdd('wispCut'); floaters.add(e.x, 3.2, e.z, '불씨 꺼짐!', 'crit'); } wispClear(e); }
  if(e.def.fissure){ statAdd('fissures'); if((save.stats.fissures || 0) >= 10) unlock('fissure10'); if(e.state === 'wind'){ statAdd('fissureCut'); floaters.add(e.x, 3.2, e.z, '도끼 멈춤!', 'crit'); } }
  if(e.def.noose){ statAdd('nooses'); if((save.stats.nooses || 0) >= 10) unlock('noose10'); if(e.state === 'wind'){ statAdd('nooseCut'); floaters.add(e.x, 3.2, e.z, '올가미 놓침!', 'crit'); } nooseClear(e); }
  if(e.def.raker){ statAdd('rakers'); if((save.stats.rakers || 0) >= 10) unlock('raker10'); if(e.state === 'wind'){ statAdd('rakerCut'); e.rkNear = false; floaters.add(e.x, 3.2, e.z, '갈퀴 놓침!', 'crit'); } }
  if(e.def.hexer){ statAdd('hexers'); if((save.stats.hexers || 0) >= 10) unlock('hexer10'); if(e.state === 'wind'){ statAdd('hexCut'); floaters.add(e.x, 3.2, e.z, '주문 끊김!', 'crit'); } hexClear(e); }
  if(e.def.shackler){ statAdd('shacklers'); if((save.stats.shacklers || 0) >= 10) unlock('shackler10'); if(e.state === 'wind' || e.sh){ statAdd('shackleCut'); floaters.add(e.x, 3.2, e.z, '족쇄 풀림!', 'crit'); } shackleClear(e); }
  if(e.def.beckon){ statAdd('beckons'); if((save.stats.beckons || 0) >= 10) unlock('beckon10'); if(e.state === 'wind' || e.bk){ statAdd('beckonCut'); floaters.add(e.x, 3.2, e.z, '손짓을 멈췄어요!', 'crit'); } beckonClear(e); }
  if(e.def.cymbal){ statAdd('cymbals'); if((save.stats.cymbals || 0) >= 10) unlock('cymbal10'); if(e.state === 'wind' || e.cy){ statAdd('cymbalCut'); floaters.add(e.x, 3.2, e.z, '심벌즈를 떨어뜨렸어요!', 'crit'); } cymbalClear(e); }
  if(e.def.shade){ statAdd('shades'); if((save.stats.shades || 0) >= 10) unlock('shade10'); if(e.state === 'wind' || e.sd){ statAdd('shadeCut'); floaters.add(e.x, 3.2, e.z, '등불이 꺼졌어요!', 'crit'); } shadeClear(e); }
  if(e.def.tide){ statAdd('tides'); if((save.stats.tides || 0) >= 10) unlock('tide10'); if(e.state === 'wind' || e.td){ statAdd('tideCut'); floaters.add(e.x, 3.2, e.z, '물이 빠졌어요!', 'crit'); } tideClear(e); }
  if(e.def.bull){ statAdd('bulls'); if((save.stats.bulls || 0) >= 10) unlock('bull10'); if(e.state === 'wind' || e.bu){ statAdd('bullCut'); floaters.add(e.x, 3.2, e.z, '과녁이 흐려졌어요', 'crit'); } bullClear(e); }
  if(e.def.vane){ statAdd('vanes'); if((save.stats.vanes || 0) >= 10) unlock('vane10'); if(e.state === 'wind' || e.vn){ statAdd('vaneCut'); floaters.add(e.x, 3.2, e.z, '바람이 잦아들었어요', 'crit'); } vaneClear(e); }
  if(e.def.ferry){ statAdd('ferries'); if((save.stats.ferries || 0) >= 10) unlock('ferry10'); if(e.state === 'wind' || e.fy){ statAdd('ferryCut'); floaters.add(e.x, 3.2, e.z, '나루가 닫혔어요', 'crit'); } ferryClear(e); }
  if(e.def.huddle){ statAdd('huddles'); if((save.stats.huddles || 0) >= 10) unlock('huddle10'); if(e.state === 'wind' || e.hd){ statAdd('huddleCut'); floaters.add(e.x, 3.2, e.z, '외톨이가 쉬어요', 'crit'); } huddleClear(e); }
  if(e.def.brave){ statAdd('braves'); if((save.stats.braves || 0) >= 10) unlock('brave10'); if(e.state === 'wind' || e.bv){ statAdd('braveCut'); floaters.add(e.x, 3.2, e.z, '불씨가 꺼졌어요!', 'crit'); } braveClear(e); }
  if(e.def.hungry){ statAdd('hungrys'); if((save.stats.hungrys || 0) >= 10) unlock('hungry10'); if(e.state === 'wind' || e.hg){ statAdd('hungryCut'); floaters.add(e.x, 3.2, e.z, '밥상이 엎어졌어요!', 'crit'); } hungryClear(e); }
  if(e.def.peeker){ statAdd('peekers'); if((save.stats.peekers || 0) >= 10) unlock('peeker10'); if(e.state === 'wind' || e.pk){ statAdd('peekerCut'); floaters.add(e.x, 3.2, e.z, '숨바꼭질 끝!', 'crit'); } peekerClear(e); }
  if(e.def.signpost){ statAdd('signposts'); if((save.stats.signposts || 0) >= 10) unlock('signpost10'); if(e.state === 'wind' || e.sp){ statAdd('signpostCut'); floaters.add(e.x, 3.2, e.z, '표지가 뽑혔어요!', 'crit'); } signpostClear(e); }
  if(e.def.circler){ statAdd('circlers'); if((save.stats.circlers || 0) >= 10) unlock('circler10'); if(e.state === 'wind' || e.cc){ statAdd('circlerCut'); floaters.add(e.x, 3.2, e.z, '고리가 풀렸어요!', 'crit'); } circlerClear(e); }
  if(e.def.gauntlet){ statAdd('gauntlets'); if((save.stats.gauntlets || 0) >= 10) unlock('gauntlet10'); if(e.state === 'wind' || e.gt){ statAdd('gauntletCut'); floaters.add(e.x, 3.2, e.z, '도전을 꺾었어요!', 'crit'); } gauntletClear(e); }
  if(e.def.gorgon){ statAdd('gorgons'); if((save.stats.gorgons || 0) >= 10) unlock('gorgon10'); if(e.state === 'wind' || e.gg){ statAdd('gorgonCut'); floaters.add(e.x, 3.2, e.z, '눈을 감겼어요!', 'crit'); } gorgonClear(e); }
  if(e.def.truce){ statAdd('truces'); if((save.stats.truces || 0) >= 10) unlock('truce10'); if(e.state === 'wind' || e.tr){ statAdd('truceCut'); floaters.add(e.x, 3.2, e.z, '깃발을 꺾었어요!', 'crit'); } truceClear(e); }
  if(e.def.warden){ statAdd('wardens'); if((save.stats.wardens || 0) >= 10) unlock('warden10'); if(e.state === 'wind' || e.wd){ statAdd('wardenCut'); floaters.add(e.x, 3.2, e.z, '눈을 감겼어요!', 'crit'); } wardenClear(e); }
  if(e.def.goader){ statAdd('goaders'); if((save.stats.goaders || 0) >= 10) unlock('goader10'); if(e.state === 'wind' || e.gd){ statAdd('goadCut'); floaters.add(e.x, 3.2, e.z, '채찍 떨어뜨림!', 'crit'); } goadClear(e); }
  if(e.def.toller){ statAdd('tollers'); if((save.stats.tollers || 0) >= 10) unlock('toller10'); if(e.state === 'wind'){ statAdd('tollerCut'); e.tlSafe = null; floaters.add(e.x, 3.2, e.z, '종 멈춤!', 'crit'); } }
  if(e.def.anchor){ statAdd('anchors'); if((save.stats.anchors || 0) >= 10) unlock('anchor10'); if(e.state === 'wind'){ statAdd('anchorCut'); floaters.add(e.x, 3.2, e.z, '닻 놓침!', 'crit'); } }
  if(e.def.lobber){ statAdd('lobbers'); if((save.stats.lobbers || 0) >= 10) unlock('lobber10'); if(e.state === 'wind'){ statAdd('lobberCut'); floaters.add(e.x, 3.2, e.z, '돌 놓침!', 'crit'); } }
  if(e.def.javelin){ statAdd('javelins'); if((save.stats.javelins || 0) >= 10) unlock('javelin10'); if(e.state === 'wind'){ statAdd('javelinCut'); floaters.add(e.x, 3.2, e.z, '창 멈춤!', 'crit'); } }
  if(e.def.gale){ statAdd('gales'); if((save.stats.gales || 0) >= 10) unlock('gale10'); if(e.state === 'wind'){ statAdd('galeCut'); floaters.add(e.x, 3.2, e.z, '바람 멈춤!', 'crit'); } }
  if(e.def.tempest){ statAdd('tempests'); if((save.stats.tempests || 0) >= 10) unlock('tempest10'); if(e.state === 'wind'){ statAdd('tpCut'); floaters.add(e.x, 3.2, e.z, '폭풍 멈춤!', 'crit'); } }
  if(e.def.ringblade){ statAdd('ringblades'); if((save.stats.ringblades || 0) >= 10) unlock('ringblade10'); if(e.state === 'wind' || e.rbT > 0){ statAdd('rbCut'); floaters.add(e.x, 3.2, e.z, '고리 멈춤!', 'crit'); } rbClear(e); }
  if(e.def.fanbow){ statAdd('fanbows'); if((save.stats.fanbows || 0) >= 10) unlock('fanbow10'); if(e.state === 'wind'){ statAdd('fanbowCut'); floaters.add(e.x, 3.2, e.z, '화살 멈춤!', 'crit'); } }
  if(e.def.crossb){ statAdd('crossers'); if((save.stats.crossers || 0) >= 10) unlock('crosser10'); if(e.state === 'wind' || e.crT != null){ statAdd('crossCut'); floaters.add(e.x, 3.2, e.z, '칼날 멈춤!', 'crit'); } }
  if(e.def.beacon){ statAdd('beacons'); if((save.stats.beacons || 0) >= 10) unlock('beacon10'); if(e.state === 'wind' || e.lhT != null){ statAdd('beaconCut'); floaters.add(e.x, 3.2, e.z, '등대 꺼짐!', 'crit'); } }
  if(e.def.comet){ statAdd('comets'); if((save.stats.comets || 0) >= 10) unlock('comet10'); if(e.state === 'wind'){ statAdd('cometCut'); floaters.add(e.x, 3.2, e.z, '주문 끊김!', 'crit'); } }
  if(e.def.ripple){ statAdd('ripplers'); if((save.stats.ripplers || 0) >= 10) unlock('ripple10'); if(e.state === 'wind'){ statAdd('rippleCut'); floaters.add(e.x, 3.2, e.z, '쿵 멈춤!', 'crit'); } }
  if(e.def.leech){ statAdd('leechers'); if((save.stats.leechers || 0) >= 10) unlock('leech10'); if(e.leechT > 0){ statAdd('leechCut'); floaters.add(e.x, 3.2, e.z, '사슬 툭!', 'crit'); } leechEnd(e, false); }
  if(e.def.vortex){ statAdd('vortexers'); if((save.stats.vortexers || 0) >= 10) unlock('vortex10'); if(e.state === 'wind' || vortexUp(e)){ statAdd('vortexBreak'); floaters.add(e.x, 3.2, e.z, '회오리 멎음!', 'crit'); } for(const h of hazards) if(h.kind === 'vortex' && h.owner === e){ h.t = Math.min(h.t, 0.01); h.done = true; } }
  if(e.def.hush){ statAdd('hushers'); if((save.stats.hushers || 0) >= 10) unlock('husher10'); if(e.state === 'wind'){ statAdd('hushCut'); floaters.add(e.x, 3.2, e.z, '주문 끊김!', 'crit'); } }
  if(e.def.warp){ statAdd('warpers'); if((save.stats.warpers || 0) >= 10) unlock('warper10'); if(e.state === 'wind'){ statAdd('warpCut'); if((save.stats.warpCut || 0) >= 5) unlock('warpCut5'); floaters.add(e.x, 3.2, e.z, '주문 끊김!', 'crit'); } }
  if(e.def.pylon){ statAdd('pylons'); if((save.stats.pylons || 0) >= 10) unlock('pylon10'); if(pylonBeamOn(e)){ statAdd('zapCut'); if((save.stats.zapCut || 0) >= 5) unlock('zapCut5'); floaters.add(e.x, 3.2, e.z, '전원 차단!', 'crit'); } for(const h of hazards) if(h.kind === 'pylon' && h.owner === e) h.t = Math.min(h.t, 0.01); }
  if(e.def.frost){ statAdd('frosts'); if(!e.frosted){ statAdd('frostQuick'); if((save.stats.frostQuick || 0) >= 5) unlock('frostQuick5'); } }
  if(e.def.raise){ statAdd('raisers'); if(!e.raised){ statAdd('raiserQuick'); if((save.stats.raiserQuick || 0) >= 5) unlock('raiserQuick5'); }
    let n = 0; for(const o of enemies){ if(o.dead || o.raisedBy !== e) continue; o.hp = 0; killEnemy(o); n++; parts.emit(o.x, 0.8, o.z, { n: 10, color: [0x66F0FF, 0xE8DCC8], speed: 4, up: 3, life: 0.6 }); }
    if(n){ statAdd('raiseWipe'); if((save.stats.raiseWipe || 0) >= 10) unlock('raiseWipe10'); floaters.add(e.x, 3, e.z, '와르르 ×' + n, 'crit'); } }
  if(e.def.mine){ statAdd('miners'); if((save.stats.miners || 0) >= 12) unlock('miner12'); }
  if(e.def.drum){ statAdd('drummers'); if(!e.drummed){ statAdd('drumQuick'); if((save.stats.drumQuick || 0) >= 5) unlock('drumQuick5'); } }
  if(e.def.star){ statAdd('seers'); if(e.state === 'wind') statAdd('seerBreak'); }
  if(e.def.spin){ statAdd('spinners'); if(e.state === 'dizzy'){ statAdd('spinDizzy'); if((save.stats.spinDizzy || 0) >= 10) unlock('spin10'); } }
  if(bl('hunt')){ const was = P.hunt || 0; P.hunt = P.huntT > 0 ? Math.min(5, was + 1) : 1; P.huntT = 2.5 + bl('hunt'); if(P.hunt > was && P.hunt >= 2){ floaters.add(P.x, 2.7, P.z, '사냥 본능 ×' + P.hunt, P.hunt >= 5 ? 'crit' : 'info'); } if(P.hunt === 5 && was === 4){ statAdd('huntMax'); if((save.stats.huntMax || 0) >= 10) unlock('hunt10'); FX.shock(P.x, P.z, 1.6, 0xFF5A5F, { dur: 0.35 }); } }
  if(e.type) P.lastType = e.type; killSeq++; r.kills++; statAdd('kills'); if(P.ultLock <= 0) P.ult = Math.min(100, (P.ult || 0) + 2.5);
  r.score += (e.def.score + (e.elite ? 100 : 0));
  if(e.elite){ r.elites++; statAdd('elites'); }
  if(e.affix){
    statAdd('affixKills'); if(!save.affixKilled) save.affixKilled = {}; save.affixKilled[e.affix] = 1;
    if(Object.keys(AFFIX).every(k => save.affixKilled[k])) unlock('affix4');
    if(e.affix === 'split' && roomActive){ const ex = e.x, ez = e.z, ty = e.type; r.splitWait = (r.splitWait || 0) + 1; later(0.25, () => { r.splitWait--; if(!roomActive) return; for(const sd of [-1, 1]){ const a = Math.random() * Math.PI; const m = spawnEnemy(ty, ex + Math.cos(a) * sd * 1.1, ez + Math.sin(a) * sd * 1.1); m.state = 'chase'; m.t = 0; m.hp = m.maxHp = m.maxHp * 0.6; m.kx = Math.cos(a) * sd * 6; m.kz = Math.sin(a) * sd * 6; } parts.emit(ex, 1, ez, { n: 22, color: [0x34C759, 0xB8F5C8], speed: 6, up: 3, life: 0.6 }); }); }
  }
  const coins = Math.round((e.def.coin + (e.elite ? 14 : 0)) * G.run.stats.greed * (0.7 + Math.random() * 0.6));
  dropCoins(e.x, e.z, coins);
  if(!curse('famine') && Math.random() < (e.elite ? 0.5 : 0.045) * (1 + bl('clover'))) dropPickup(e.x, e.z, 'heart');
  if(bl('leech')) healPlayer(bl('leech'), true);
  if(bl('meteor')){ r.metK = (r.metK || 0) + 1; if(r.metK % 15 === 0){ const tg = enemies.filter(o => !o.dead && o !== e && o.state !== 'spawn').sort((a, b) => dist(a, P) - dist(b, P))[0] || e; const tx = tg.x, tz = tg.z; tele.circle(tx, tz, 4, 0.6, { color: 0xB49CFF, onDone: () => meteorHit(tx, tz) }); FX.meteor(tx, tz, 0.6, 0xB49CFF); banner('', '☄️ 유성 부름', 0.8); } }
  if(bl('nova') && e.freeze > 0){ const R = 3 + bl('nova'); FX.shock(e.x, e.z, R, 0x9CE6FF, { dur: 0.45 }); for(const o of enemies){ if(o === e || o.dead || o.boss || o.freeze > 0) continue; if(Math.hypot(o.x - e.x, o.z - e.z) < R){ o.freeze = 1.2; freezeFx(o); } } }
  if(setLv('elem') >= 5 && e.poison > 0){ let n = 0; for(const o of enemies){ if(o === e || o.dead || o.hp <= 0 || n >= 4) continue; if(Math.hypot(o.x - e.x, o.z - e.z) < 4){ o.poison = 3; o.poisonDps = Math.max(o.poisonDps || 0, e.poisonDps || G.run.stats.atk * 0.4); n++; } } if(n) parts.emit(e.x, 0.6, e.z, { n: 14, color: [0xAF52DE, 0x7CFC9A], speed: 5, up: 1.5 }); }
  if(bl('boom') && Math.random() < 0.25 * bl('boom')){ later(0.15, () => { areaHit(e.x, e.z, 3.2, 25 + G.run.stats.atk, { push: 2, noProc: true }); parts.emit(e.x, 0.6, e.z, { n: 24, color: [0xFF9500, 0xFFD23F, 0xFFFFFF], speed: 8, up: 4, life: 0.6 }); ringFx(e.x, e.z, 3.2, 0xFF9500); sfx.boom(); }); }
}

/* ---------- 보스 ---------- */
function spawnBoss(id, x, z){
  const b = BOSSES[id], sc = scaleFor(), r = G.run;
  const ch = makeCharacter(b.model, { weapon: b.weapon, shield: b.shield, eye: b.color, tint: b.color ? new THREE.Color(b.color).lerp(new THREE.Color(0xffffff), 0.7).getHex() : null });
  ch.obj.scale.setScalar(b.scale); E.scene.add(ch.obj);
  if(b.crown){ const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.28, 6, 1, true), new THREE.MeshStandardMaterial({ color: 0xFFC83D, metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide, emissive: 0x553300 })); cr.position.y = 0.95; (ch.head || ch.model).add(cr); }
  const towerMul = r.diff === 'tower' ? 0.55 : 1;
  const e = { ch, def: { r: 0.7 * b.scale }, bdef: b, boss: true, id, x, z, kx: 0, kz: 0, face: Math.atan2(P.x - x, P.z - z), r: 0.62 * b.scale, scale: b.scale,
    hp: b.hp * sc.hp * towerMul, maxHp: 0, dmg: b.dmg * sc.dmg, spd: b.spd, state: 'intro', t: 2.2, tasks: [], moveIdx: 0, phase: 1, gap: 1, poison: 0, burn: 0, freeze: 0, stun: 0, hitBy: new Map(), contactCd: 0 };
  e.maxHp = e.hp; bossRef = e;
  ch.obj.position.set(x, 13, z); e.dropT = 0.5; e.t = 2.6;
  play(ch, 'Jump_Full_Short', { loop: false, restart: true, speed: 0.6 });
  enemies.push(e); UI.boss(b.name, 1);
  return e;
}
const BOSS_SUB = { bonecaptain: '들판을 지키는 뼈 대장', archer: '안개 속 쇠뇌 사수', witch: '등불을 든 호박 마녀', giant: '산길을 막아선 거인', king: '별조각을 훔친 해골왕' };
function bossLand(e){
  const b = e.bdef; e.ch.obj.position.y = 0;
  play(e.ch, 'Taunt', { loop: false, restart: true, speed: 0.8 });
  sfx.roar(); sfx.boom(); shake(1.0); hitstop = 0.12;
  FX.shock(e.x, e.z, 7, b.color || 0xffffff, { dur: 0.7 }); FX.shock(e.x, e.z, 4, 0xffffff, { dur: 0.45 }); FX.scorch(e.x, e.z, 5, 5);
  FX.burst(e.x, 1.2, e.z, b.color || 0xffffff, 7, 0.35);
  parts.emit(e.x, 0.3, e.z, { n: 40, color: [0xE8DCC8, 0xC9B79C, b.color || 0xffffff], speed: 12, up: 4, life: 0.9, size: 1.8 });
  areaHitPlayerRing(e.x, e.z, 0, 5);
  UI.bossCard(b.name, BOSS_SUB[e.id] || '', '#' + (b.color || 0xffffff).toString(16).padStart(6, '0'));
  later(1.9, () => { UI.cine(false); banner('', '구르기로 빨간 표시를 피해요', 1.6); });
  return e;
}
function btask(b, delay, fn){ b.tasks.push({ t: delay, fn }); }
function updateBoss(b, dt){
  const bd = b.bdef, p = P;
  if(b.poison > 0){ b.poison -= dt; b.dotT = (b.dotT || 0) - dt; if(b.dotT <= 0){ b.dotT = 0.5; damageEnemy(b, b.poisonDps * 0.5, { noProc: true, dot: 'poison' }); } }
  if(b.burn > 0){ b.burn -= dt; b.burnT = (b.burnT || 0) - dt; if(b.burnT <= 0){ b.burnT = 0.5; damageEnemy(b, G.run.stats.atk * 0.5, { noProc: true, dot: 'burn' }); } }
  if(b.dead) return;
  b.ch.mixer.update(dt); if(b.ch.flashT > 0){ b.ch.flashT -= dt; if(b.ch.flashT <= 0) unflash(b.ch); }
  const toP = Math.atan2(p.x - b.x, p.z - b.z), dp = dist(b, p);
  b.contactCd -= dt;
  if(dp < b.r + p.r + 0.2 && b.contactCd <= 0 && b.state !== 'intro'){ hurtPlayer(b.dmg * 0.5, b); b.contactCd = 0.8; }
  // 예약된 행동
  for(let i = b.tasks.length - 1; i >= 0; i--){ const t = b.tasks[i]; t.t -= dt; if(t.t <= 0){ b.tasks.splice(i, 1); t.fn(); if(b.dead) return; } }
  if(b.state === 'intro'){
    if(b.dropT > 0){ b.dropT -= dt; const k = 1 - Math.max(0, b.dropT) / 0.5; b.ch.obj.position.y = 13 * (1 - k * k); if(Math.random() < 0.7) parts.emit(b.x, b.ch.obj.position.y + 1, b.z, { n: 1, color: b.bdef.color || 0xffffff, speed: 0.5, up: 2, life: 0.4, grav: -2 }); if(b.dropT <= 0) bossLand(b); }
    b.t -= dt; if(b.t <= 0){ b.state = 'idle'; b.gap = 0.6; UI.cine(false); } }
  else if(b.state === 'idle'){
    b.gap -= dt; b.face = lerpAngle(b.face, toP, 1 - Math.pow(0.01, dt));
    if(dp > 4){ b.x += Math.sin(toP) * b.spd * 0.7 * dt; b.z += Math.cos(toP) * b.spd * 0.7 * dt; play(b.ch, 'Walking_D_Skeletons', { speed: 0.9 }); }
    else play(b.ch, 'Idle_Combat');
    if(b.gap <= 0) bossMove(b);
  } else if(b.state === 'spin'){
    b.t -= dt; b.face += dt * 12; b.x += Math.sin(toP) * b.spd * 1.15 * dt; b.z += Math.cos(toP) * b.spd * 1.15 * dt;
    b.spinT = (b.spinT || 0) - dt; if(b.spinT <= 0){ b.spinT = 0.3; if(dist(b, p) < 1.25 * b.scale + p.r) hurtPlayer(b.dmg * 0.6, b); sfx.swing(); parts.emit(b.x, 1, b.z, { n: 4, color: bd.color, speed: 7, up: 0.5, life: 0.3 }); }
    if(b.t <= 0){ b.state = 'idle'; b.gap = 1.0 / b.phase; if(b.spinTg){ b.spinTg.t = 0.0001; } }
  } else if(b.state === 'dash'){
    b.t -= dt; const s = 24; b.x += Math.sin(b.dashA) * s * dt; b.z += Math.cos(b.dashA) * s * dt;
    if(!b.dashHit && dist(b, p) < b.r + p.r + 0.4){ b.dashHit = true; hurtPlayer(b.dmg * 1.1, b); }
    parts.emit(b.x, 0.3, b.z, { n: 2, color: 0xE8DCC8, speed: 2, up: 1, life: 0.4 });
    if(b.t <= 0 || Math.hypot(b.x, b.z) > arena.R - 1){ b.state = 'tired'; b.t = 1.1; b.stunVuln = true; play(b.ch, 'Hit_B', { loop: false, restart: true, speed: 0.5 }); shake(0.3); parts.emit(b.x, 2.4 * b.scale / 2, b.z, { n: 8, color: 0xFFE27A, speed: 2, up: 2, life: 0.8 }); }
  } else if(b.state === 'tired'){
    b.t -= dt; if(b.t <= 0){ b.state = 'idle'; b.stunVuln = false; b.gap = 0.5; }
  } else if(b.state === 'busy'){
    b.t -= dt; if(b.lockFace !== false) b.face = lerpAngle(b.face, toP, 1 - Math.pow(0.05, dt));
    if(b.t <= 0){ b.state = 'idle'; b.gap = (b.phase === 2 ? 0.55 : 1.0) * (G.run.diff === 'hard' ? 0.8 : 1); }
  }
  b.x += b.kx * dt; b.z += b.kz * dt; b.kx *= 0.9; b.kz *= 0.9;
  const R = arena.R - b.r; const l = Math.hypot(b.x, b.z); if(l > R){ b.x *= R / l; b.z *= R / l; }
  b.ch.obj.position.set(b.x, b.ch.obj.position.y, b.z); b.ch.obj.rotation.y = b.face;
  if(b.state === 'intro' && b.dropT > 0) return;
  // 2단계
  if(b.phase === 1 && b.hp < b.maxHp * 0.5){
    b.phase = 2; b.tasks.length = 0; b.state = 'busy'; b.t = 1.6; sfx.roar(); shake(0.6);
    play(b.ch, 'Taunt', { loop: false, restart: true });
    banner('더 사나워졌어요!', '', 1.4);
    areaHitPlayerRing(b.x, b.z, 0, 4.5);
    ringFx(b.x, b.z, 5, bd.color); FX.pillar(b.x, b.z, 2.2, 10, bd.color, { dur: 1 }); FX.shock(b.x, b.z, 8, 0xFF3B30, { dur: 0.7 }); FX.scorch(b.x, b.z, 4.5, 4);
    camFocus = { x: b.x, z: b.z, t: 1.3, zoom: 0.85 }; UI.redFlash();
    b.ch.mats.forEach(m => { if(m.emissive && !m.userData.eyeLock){ m.userData.baseEmissive = new THREE.Color(bd.color).multiplyScalar(0.25); m.userData.baseInt = 1; } }); unflash(b.ch);
  }
}
function bossMove(b){
  const list = b.phase === 2 ? b.bdef.p2 : b.bdef.moves; const mv = list[b.moveIdx % list.length]; b.moveIdx++;
  const p = P, bd = b.bdef, fast = b.phase === 2 ? 0.8 : 1, col = bd.color, sc = b.scale;
  const busy = (t, anim, opt) => { b.state = 'busy'; b.t = t; b.lockFace = true; if(anim) play(b.ch, anim, Object.assign({ loop: false, restart: true }, opt || {})); };
  // 필살기: 이름을 크게 외치고, 끝날 때까지 안 맞으면 기록해요
  const sigName = bd.sig && bd.sig[mv];
  const sigDone = dur => { if(!sigName) return; const before = G.run.dmgTaken; btask(b, dur, () => { if(G.run.dmgTaken === before && !P.dead){ save.stats.sigDodge = (save.stats.sigDodge || 0) + 1; floaters.add(P.x, 3, P.z, '완벽히 피했어요!', 'info'); sfx.coin(); if(save.stats.sigDodge >= 5) unlock('sigdodge'); } }); };
  if(sigName){ banner(sigName, '보스 필살기 · 표시를 잘 보고 피해요', 1.3); sfx.roar(); camFocus = { x: b.x, z: b.z, t: 0.7, zoom: 0.9 }; FX.pillar(b.x, b.z, 1.6, 9, col, { dur: 0.7 }); FX.shock(b.x, b.z, 5, col, { dur: 0.5 }); }
  const lineHit = (x, z, a, len, w, dmg) => { const dx = P.x - x, dz = P.z - z, fwd = dx * Math.sin(a) + dz * Math.cos(a), side = Math.abs(dx * Math.cos(a) - dz * Math.sin(a)); if(fwd > -0.5 && fwd < len && side < w / 2 + P.r * 0.5) hurtPlayer(dmg, { x, z }); };
  switch(mv){
    case 'bonecross': { // 뼈 십자 베기: 십자 → 엑스자로 두 번 땅을 갈라요
      busy(3.0, '2H_Melee_Attack_Chop', { speed: 0.6 });
      [0, 1].forEach(k => btask(b, 0.5 + k * 1.15, () => { const cx = b.x, cz = b.z; play(b.ch, '2H_Melee_Attack_Chop', { loop: false, restart: true, speed: 1.1 });
        for(let i = 0; i < 4; i++){ const a = k * Math.PI / 4 + i * Math.PI / 2 + (k ? 0 : Math.atan2(P.x - cx, P.z - cz)); tele.rect(cx, cz, a, 24, 2.4, 0.95, { color: col, onDone: () => { lineHit(cx, cz, a, 24, 2.4, b.dmg * 1.1); for(let d = 2; d < 22; d += 2.5) parts.emit(cx + Math.sin(a) * d, 0.3, cz + Math.cos(a) * d, { n: 4, color: [0xE8DCC8, col], speed: 5, up: 4, life: 0.5 }); } }); }
        btask(b, 0.95, () => { shake(0.5); sfx.boom(); FX.shock(cx, cz, 4, col, { dur: 0.4 }); }); }));
      sigDone(2.9); break; }
    case 'snipe': { // 안개 저격: 세 번 조준선을 긋고 아주 빠른 화살을 쏴요
      busy(3.1, '2H_Ranged_Shoot', { speed: 0.5 });
      for(let k = 0; k < 3; k++) btask(b, 0.3 + k * 0.85, () => { const a = Math.atan2(P.x - b.x, P.z - b.z), sx = b.x, sz = b.z;
        tele.rect(sx, sz, a, 36, 1.3, 0.75, { color: 0x5FE0C8, onDone: () => { if(b.dead) return; shoot(sx, sz, a, { team: 'e', speed: 46, dmg: b.dmg * 1.15, r: 0.7, kind: 'arrow', life: 1, color: col, big: true }); FX.slash(sx, sz, a, 3, 40, col, { dur: 0.25 }); sfx.shoot(); shake(0.25); play(b.ch, '1H_Ranged_Shoot', { loop: false, restart: true, speed: 1.4 }); } }); sfx.warn(); });
      sigDone(3.0); break; }
    case 'pumpkins': { // 호박등 폭죽: 주위에 호박등을 깔고 터지면 불씨가 퍼져요
      busy(2.4, 'Spellcast_Summon');
      for(let i = 0; i < 5; i++){ const a = i / 5 * TAU + Math.random() * 0.6, d = i === 0 ? 0.5 : 3.5 + Math.random() * 3; const x = clamp(P.x + Math.cos(a) * d, -arena.R + 2, arena.R - 2), z = clamp(P.z + Math.sin(a) * d, -arena.R + 2, arena.R - 2);
        btask(b, 0.3 + i * 0.18, () => { dropFx(x, z, 1.3, 0xFF8A2B); tele.circle(x, z, 2.4, 1.3, { color: 0xFF8A2B, onDone: () => { if(b.dead) return; areaHitPlayer(x, z, 2.4, b.dmg * 0.9); FX.burst(x, 0.8, z, 0xFFB13B, 4, 0.3); FX.scorch(x, z, 2.2, 3); parts.emit(x, 0.5, z, { n: 22, color: [0xFF8A2B, 0xFFE27A, 0x3B2A1A], speed: 8, up: 6, life: 0.7 }); sfx.boom();
          for(let j = 0; j < 6; j++) shoot(x, z, j / 6 * TAU + i, { team: 'e', speed: 7, dmg: b.dmg * 0.5, r: 0.45, kind: 'orb', life: 1.4, color: 0xFFB13B, big: true }); } }); }); }
      sigDone(2.8); break; }
    case 'rockfall': { // 산사태: 플레이어 발자국을 따라 큰 바위가 연달아 떨어져요
      busy(3.0, 'Spellcast_Raise', { speed: 0.6 });
      for(let i = 0; i < 7; i++) btask(b, 0.3 + i * 0.32, () => { const x = clamp(P.x + P.vx * 0.25, -arena.R + 1.5, arena.R - 1.5), z = clamp(P.z + P.vz * 0.25, -arena.R + 1.5, arena.R - 1.5);
        dropFx(x, z, 0.9, 0x9AA7C7); tele.circle(x, z, 2.6, 0.9, { color: 0xFF5A3D, onDone: () => { if(b.dead) return; areaHitPlayer(x, z, 2.6, b.dmg * 0.85); ringFx(x, z, 2.6, col); FX.scorch(x, z, 2.4, 3.5); parts.emit(x, 0.4, z, { n: 18, color: [0x8A8F9C, 0xC9B79C, 0xE8DCC8], speed: 8, up: 7, life: 0.8, size: 1.6 }); shake(0.35); sfx.boom(); } }); });
      sigDone(3.5); break; }
    case 'starjudge': { // 별조각 심판: 섬 전체에 별이 떨어져요. 초록 원 안만 안전해요
      busy(3.4, 'Spellcast_Long', { speed: 0.7 });
      const a = Math.random() * TAU, d = 5 + Math.random() * 3; const sx = clamp(P.x + Math.cos(a) * d, -arena.R + 4, arena.R - 4), sz = clamp(P.z + Math.sin(a) * d, -arena.R + 4, arena.R - 4), sr = 3.2;
      tele.circle(b.x, b.z, arena.R * 1.2, 2.4, { color: 0xB48CFF });
      tele.circle(sx, sz, sr, 2.4, { color: 0x34C759, onDone: () => { if(b.dead) return; if(Math.hypot(P.x - sx, P.z - sz) > sr + P.r * 0.3) hurtPlayer(b.dmg * 1.6, { x: sx, z: sz }); FX.shock(sx, sz, sr + 0.5, 0x34C759, { dur: 0.6 }); shake(0.8); sfx.boom(); UI.redFlash && UI.redFlash(); } });
      for(let i = 0; i < 14; i++) btask(b, 0.6 + i * 0.12, () => { const aa = Math.random() * TAU, dd = Math.random() * arena.R * 0.9, x = Math.cos(aa) * dd, z = Math.sin(aa) * dd; if(Math.hypot(x - sx, z - sz) < sr + 1) return; dropFx(x, z, 2.4 - (0.6 + i * 0.12) + 0.3, 0xB48CFF); });
      btask(b, 2.45, () => { for(let i = 0; i < 10; i++){ const aa = Math.random() * TAU, dd = 3 + Math.random() * arena.R * 0.8; parts.emit(Math.cos(aa) * dd, 0.4, Math.sin(aa) * dd, { n: 8, color: [0xB48CFF, 0xFFE27A, 0xFFFFFF], speed: 7, up: 6, life: 0.7 }); } });
      sigDone(3.0); break; }
    case 'slam': {
      const tx = p.x, tz = p.z, r = 3.4 + sc * 0.3; busy(1.6 * fast + 0.4, '1H_Melee_Attack_Jump_Chop', { speed: 0.8 / fast });
      tele.circle(tx, tz, r, 1.05 * fast);
      const sx = b.x, sz = b.z;
      for(let i = 1; i <= 10; i++) btask(b, (0.45 + i * 0.06) * fast, () => { const k = i / 10; b.x = lerp(sx, tx, k); b.z = lerp(sz, tz, k); b.ch.obj.position.y = Math.sin(k * Math.PI) * 3; });
      btask(b, 1.05 * fast, () => { b.ch.obj.position.y = 0; areaHitPlayer(tx, tz, r, b.dmg * 1.2); ringFx(tx, tz, r, col); parts.emit(tx, 0.3, tz, { n: 30, color: [0xE8DCC8, col], speed: 9, up: 5, life: 0.8 }); shake(0.5); sfx.boom();
        if(b.phase === 2) shockRing(tx, tz, r, 11, 1.0, b.dmg * 0.8, col); });
      break; }
    case 'spin': {
      b.state = 'spin'; b.t = 3.0; b.spinT = 0.5; play(b.ch, '2H_Melee_Attack_Spinning', { loop: true, restart: true, speed: 1.2 });
      b.spinTg = tele.circle(b.x, b.z, 1.25 * sc, 3.0, { follow: b, color: 0xFF6A3D }); break; }
    case 'charge': {
      const a = Math.atan2(p.x - b.x, p.z - b.z); busy(1.1 * fast, 'Taunt', { speed: 1.4 });
      tele.rect(b.x, b.z, a, 22, 2.6, 1.0 * fast);
      btask(b, 1.0 * fast, () => { b.state = 'dash'; b.t = 0.9; b.dashA = a; b.dashHit = false; play(b.ch, 'Running_C', { speed: 1.8 }); sfx.heavy(); });
      break; }
    case 'summon': {
      busy(1.4, 'Spellcast_Summon');
      const n = b.phase === 2 ? 5 : 3; const types = G.run.island >= 2 ? ['minion', 'minion', 'rogue', 'mage'] : ['minion', 'minion', 'rogue'];
      btask(b, 0.7, () => { const alive = enemies.filter(e => !e.dead && !e.boss).length; for(let i = 0; i < n && alive + i < 8; i++){ const a = Math.random() * TAU, d = 4 + Math.random() * 5; const x = clamp(b.x + Math.cos(a) * d, -arena.R + 2, arena.R - 2), z = clamp(b.z + Math.sin(a) * d, -arena.R + 2, arena.R - 2); spawnEnemy(pick(types), x, z); } });
      break; }
    case 'quake': {
      busy(2.2 * fast, '2H_Melee_Attack_Chop', { speed: 0.7 });
      for(let i = 0; i < 3; i++) btask(b, (0.6 + i * 0.55) * fast, () => { shockRing(b.x, b.z, 1.5, 15, 1.4, b.dmg * 0.9, col); shake(0.3); sfx.boom(); });
      break; }
    case 'fan': {
      const vol = b.phase === 2 ? 4 : 3, n = b.phase === 2 ? 7 : 5; busy(0.5 + vol * 0.42 * fast, '1H_Ranged_Shoot', { speed: 0.9 });
      for(let v = 0; v < vol; v++) btask(b, (0.35 + v * 0.42) * fast, () => { const a = Math.atan2(p.x - b.x, p.z - b.z); for(let i = 0; i < n; i++) shoot(b.x, b.z, a + (i - (n - 1) / 2) * 0.17, { team: 'e', speed: 15, dmg: b.dmg * 0.7, r: 0.5, kind: b.id === 'archer' ? 'arrow' : 'orb', life: 2.2, color: col, big: true }); sfx.shoot(); play(b.ch, '1H_Ranged_Shoot', { loop: false, restart: true, speed: 1.2 }); });
      break; }
    case 'volley': case 'rain': {
      const n = (mv === 'rain' ? 7 : 9) + (b.phase === 2 ? 3 : 0); busy(1.7, mv === 'rain' ? 'Spellcast_Raise' : '2H_Ranged_Shoot');
      for(let i = 0; i < n; i++){
        const a = Math.random() * TAU, d = i === 0 ? 0 : 1.5 + Math.random() * 6.5, x = clamp(p.x + Math.cos(a) * d, -arena.R + 1, arena.R - 1), z = clamp(p.z + Math.sin(a) * d, -arena.R + 1, arena.R - 1);
        btask(b, 0.1 + i * 0.06, () => { const r = mv === 'rain' ? 2.2 : 1.7; tele.circle(x, z, r, 1.2 * fast, { onDone: () => { areaHitPlayer(x, z, r, b.dmg * 0.8); parts.emit(x, 0.3, z, { n: 14, color: [col, 0xFFFFFF], speed: 6, up: 4, life: 0.5 }); sfx.boom(); } }); dropFx(x, z, 1.2 * fast, col); });
      }
      break; }
    case 'ring': {
      busy(1.8, 'Spellcast_Long', { speed: 0.8 }); const n = b.phase === 2 ? 22 : 16;
      [0.5, 1.1].forEach((t, k) => btask(b, t * fast, () => { for(let i = 0; i < n; i++) shoot(b.x, b.z, i / n * TAU + k * Math.PI / n, { team: 'e', speed: 8.5, dmg: b.dmg * 0.7, r: 0.55, kind: 'orb', life: 3, color: col, big: true }); sfx.magic(); }));
      break; }
    case 'spiral': {
      busy(3.4, 'Spellcasting'); play(b.ch, 'Spellcast_Long', { loop: true, restart: true });
      for(let i = 0; i < 26; i++) btask(b, 0.3 + i * 0.11, () => { for(let k = 0; k < 4; k++) shoot(b.x, b.z, i * 0.28 + k * TAU / 4, { team: 'e', speed: 7.5, dmg: b.dmg * 0.6, r: 0.5, kind: 'orb', life: 3.2, color: col, big: true }); if(i % 3 === 0) sfx.magic(); });
      break; }
    case 'blink': {
      busy(1.6, 'Spellcast_Raise');
      btask(b, 0.45, () => { parts.emit(b.x, 1.5, b.z, { n: 30, color: [col, 0xFFFFFF], speed: 6, up: 3, life: 0.7 });
        const a = Math.atan2(b.x - p.x, b.z - p.z) + (Math.random() - 0.5) * 2, d = 9; b.x = clamp(p.x + Math.sin(a) * d, -arena.R + 3, arena.R - 3); b.z = clamp(p.z + Math.cos(a) * d, -arena.R + 3, arena.R - 3);
        parts.emit(b.x, 1.5, b.z, { n: 30, color: [col, 0xFFFFFF], speed: 6, up: 3, life: 0.7 }); sfx.magic(); });
      btask(b, 0.95, () => { const n = 12; for(let i = 0; i < n; i++) shoot(b.x, b.z, i / n * TAU, { team: 'e', speed: 10, dmg: b.dmg * 0.6, r: 0.5, kind: 'orb', life: 2, color: col, big: true }); });
      break; }
    case 'dash': {
      busy(1.2, 'Dodge_Backward', { speed: 0.8 });
      const a = Math.atan2(b.x - p.x, b.z - p.z) + (Math.random() - 0.5);
      for(let i = 1; i <= 8; i++) btask(b, 0.05 * i, () => { b.x = clamp(b.x + Math.sin(a) * 0.9, -arena.R + 2, arena.R - 2); b.z = clamp(b.z + Math.cos(a) * 0.9, -arena.R + 2, arena.R - 2); });
      btask(b, 0.6, () => { const aa = Math.atan2(p.x - b.x, p.z - b.z); for(let i = -2; i <= 2; i++) shoot(b.x, b.z, aa + i * 0.12, { team: 'e', speed: 22, dmg: b.dmg * 0.7, r: 0.45, kind: 'arrow', life: 1.5 }); sfx.shoot(); play(b.ch, '1H_Ranged_Shoot', { loop: false, restart: true }); });
      break; }
    default: busy(0.5);
  }
}
function killBoss(b){
  const r = G.run; if(b.dead) return;
  b.dead = true; b.deadT = 3; b.tasks.length = 0; play(b.ch, 'Death_A', { loop: false, restart: true, speed: 0.7 }); unflash(b.ch);
  UI.boss(null); sfx.roar(); shake(0.8); slowmo = 1.2; bossRef = null;
  camFocus = { x: b.x, z: b.z, t: 2.2, zoom: 0.82 };
  const bc = b.bdef.color || 0xffffff;
  for(let i = 0; i < 6; i++) later(i * 0.14, () => { const a = Math.random() * TAU, d = Math.random() * 1.6; FX.burst(b.x + Math.cos(a) * d, 1 + Math.random() * 2 * b.scale / 2, b.z + Math.sin(a) * d, i % 2 ? 0xFFFFFF : bc, 3 + Math.random() * 2, 0.3); sfx.hit(true); });
  later(0.9, () => { FX.pillar(b.x, b.z, 2.6, 16, 0xFFE27A, { dur: 1.4 }); FX.shock(b.x, b.z, 9, 0xFFE27A, { dur: 0.8 }); sfx.boom(); shake(0.5); });
  tele.clear(); projs.forEach(pr => { if(pr.team === 'e') pr.life = 0; });
  enemies.forEach(e => { if(!e.boss && !e.dead) killEnemy(e); });
  parts.emit(b.x, 2, b.z, { n: 80, color: [0xFFE27A, 0xFFFFFF, b.bdef.color, 0x9CC8FF], speed: 12, up: 8, life: 1.4, size: 1.8 });
  r.bosses++; r.score += 1500 * (r.diff === 'tower' ? 1 : (r.island + 1));
  dropCoins(b.x, b.z, Math.round((40 + r.island * 20) * G.run.stats.greed));
  if(!r.bossHit) unlock('nohitboss');
  if(r.curse && r.diff !== 'daily'){ const c = CURSES[r.curse]; r.curse = null; unlock('cursed'); later(1.8, () => banner('저주가 풀렸어요', c.icon + ' ' + c.name, 1.6)); }
  later(1.4, () => dropPickup(b.x, b.z, 'shard'));
}

/* ---------- 투사체 ---------- */
const geoOrb = new THREE.SphereGeometry(1, 12, 8), geoStar = new THREE.OctahedronGeometry(1, 0);
const matCache = {};
function mat(color, opts = {}){ const k = color + JSON.stringify(opts); return matCache[k] || (matCache[k] = new THREE.MeshBasicMaterial(Object.assign({ color, fog: false }, opts))); }
function shoot(x, z, ang, o){
  let mesh;
  if(o.kind === 'arrow'){ mesh = E.props.Skeleton_Arrow.clone(true); mesh.scale.setScalar(o.big ? 2.2 : 1.6); mesh.children.forEach(c => { c.rotation.x = Math.PI / 2; }); }
  else if(o.kind === 'dagger'){ mesh = E.props.dagger.clone(true); mesh.scale.setScalar(1.2); mesh.children.forEach(c => { c.rotation.x = Math.PI / 2; }); }
  else if(o.kind === 'bolt'){ mesh = new THREE.Mesh(geoOrb, mat(0xFFFFFF)); mesh.scale.setScalar(0.32); const glow = new THREE.Mesh(geoOrb, mat(0xA98CFF, { transparent: true, opacity: 0.45, depthWrite: false })); glow.scale.setScalar(1.9); mesh.add(glow); }
  else if(o.kind === 'star'){ mesh = new THREE.Mesh(geoStar, mat(0xFFE27A)); mesh.scale.setScalar(0.3); }
  else { mesh = new THREE.Mesh(geoOrb, mat(o.color || 0xE07CFF)); mesh.scale.setScalar(o.r * 0.85); const glow = new THREE.Mesh(geoOrb, mat(0xFFFFFF, { transparent: true, opacity: 0.55, depthWrite: false })); glow.scale.setScalar(0.55); mesh.add(glow); }
  const y = o.y ?? 1.1; mesh.position.set(x + Math.sin(ang) * 0.8, y, z + Math.cos(ang) * 0.8); mesh.rotation.y = ang;
  E.scene.add(mesh);
  projs.push(Object.assign({ x: mesh.position.x, z: mesh.position.z, vx: Math.sin(ang) * o.speed, vz: Math.cos(ang) * o.speed, mesh, hit: new Set(), pierce: 0, life: 1 }, o));
}
function updateProjs(dt){
  for(const pr of projs){
    pr.life -= dt; pr.x += pr.vx * dt; pr.z += pr.vz * dt; pr.mesh.position.x = pr.x; pr.mesh.position.z = pr.z;
    if(pr.kind === 'dagger' || pr.kind === 'star') pr.mesh.rotation.y += dt * 20;
    if(pr.boom){ pr.age += dt; const o = pr.owner; // 부메랑: BOOM_OUT초 날아간 뒤 던진 해골에게 되돌아가요
      if(!pr.back && pr.age > BOOM_OUT){ pr.back = true; pr.hit = new Set(); if(pr.team === 'e' && !pr.hitP) pr.dodge1 = true; }
      if(pr.back){ const tx = o && !o.dead ? o.x : pr.x + pr.vx, tz = o && !o.dead ? o.z : pr.z + pr.vz, dx = tx - pr.x, dz = tz - pr.z, dd = Math.hypot(dx, dz) || 1, sp = BOOM_SPD * 1.1;
        pr.vx = lerp(pr.vx, dx / dd * sp, 1 - Math.pow(0.002, dt)); pr.vz = lerp(pr.vz, dz / dd * sp, 1 - Math.pow(0.002, dt));
        if(o && !o.dead && dd < 1.1){ pr.life = 0; o.boomOut = false; o.cd = Math.max(o.cd, 1.5); if(pr.team === 'e' && !pr.hitP && pr.dodge1){ statAdd('boomDodge'); if((save.stats.boomDodge || 0) >= 10) unlock('boom10'); floaters.add(P.x, 2.6, P.z, '두 번 다 피했어요', 'info'); } }
        else if(!o || o.dead){ if(pr.age > BOOM_OUT + 1.6) pr.life = 0; } } }
    if(pr.kind === 'bolt' && Math.random() < 0.6) parts.emit(pr.x, 1.1, pr.z, { n: 1, color: [0xA98CFF, 0xFFFFFF], speed: 0.5, up: 0.2, life: 0.3, grav: 0 });
    if(pr.pb != null){ const rr = Math.hypot(pr.x, pr.z); if(pr.team === 'e' && !P.dead && Math.hypot(P.x - pr.x, P.z - pr.z) < PB_NEAR) pr.pbNear = true;
      if(rr > arena.R - 0.6){ const nx = pr.x / rr, nz = pr.z / rr, dot = pr.vx * nx + pr.vz * nz; if(pr.pb > 0 && dot > 0){ pr.pb--; pr.vx -= 2 * dot * nx; pr.vz -= 2 * dot * nz; pr.x = nx * (arena.R - 0.65); pr.z = nz * (arena.R - 0.65); pr.mesh.rotation.y = Math.atan2(pr.vx, pr.vz); statAdd('pinballBounces'); parts.emit(pr.x, 1.1, pr.z, { n: 8, color: [0x3AE0FF, 0xFFFFFF], speed: 2.5, up: 1, life: 0.3 }); sfx.hit && sfx.hit(); } else if(pr.pb <= 0 && dot > 0) pr.life = 0; } }
    if(Math.hypot(pr.x, pr.z) > arena.R + 3) pr.life = 0;
    if(pr.team === 'p'){
      for(const e of enemies){ if(e.dead || pr.hit.has(e) || e.state === 'spawn') continue; if(Math.hypot(e.x - pr.x, e.z - pr.z) < e.r + pr.r){ pr.hit.add(e); damageEnemy(e, pr.dmg, { fx: pr.x - pr.vx * 0.05, fz: pr.z - pr.vz * 0.05, push: 0.5 }); if(pr.hit.size > pr.pierce){ pr.life = 0; break; } } }
      for(const o of arena.obstacles){ if(o.dead) continue; if(Math.hypot(o.x - pr.x, o.z - pr.z) < o.r + pr.r){ if(o.breakable) breakObstacle(o); pr.life = 0; } }
    } else {
      const d = Math.hypot(P.x - pr.x, P.z - pr.z);
      if(d < P.r + pr.r && !P.dead){
        if(P.iframe > 0){ if(!pr.dodged && P.state === 'dodge'){ pr.dodged = true; statAdd('dodges'); } }
        else if(bl('reflect') && !pr.reflected && Math.random() < 0.05 + 0.2 * bl('reflect')){ // 별빛 거울: 쏜 쪽으로 되돌려 보내요
          pr.reflected = true; pr.team = 'p'; pr.vx = -pr.vx * 1.3; pr.vz = -pr.vz * 1.3; pr.dmg = Math.max(pr.dmg * 2, G.run.stats.atk * 1.2); pr.life = 1.6; pr.pierce = 1; pr.hit = new Set(); pr.mesh.rotation.y += Math.PI;
          statAdd('reflects'); if((save.stats.reflects || 0) >= 15) unlock('reflect15'); floaters.add(P.x, 2.6, P.z, '반사!', 'info'); FX.shock(P.x, P.z, 1.2, 0xBFE6FF, { dur: 0.25 }); parts.emit(pr.x, 1.1, pr.z, { n: 10, color: [0xBFE6FF, 0xFFFFFF, 0xFFE27A], speed: 4, up: 2, life: 0.4 }); sfx.parry ? sfx.parry() : sfx.magic(); }
        else { hurtPlayer(pr.dmg, pr); pr.hitP = true; if(pr.pb != null) statAdd('pinballHits'); if(pr.fbOwner){ pr.fbOwner.fbHit = true; statAdd('fanbowHits'); } if(pr.boom){ if(pr.owner) pr.owner.boomOut = false; } pr.life = 0; }
      }
      for(const o of arena.obstacles){ if(o.dead || !o.solid) continue; if(Math.hypot(o.x - pr.x, o.z - pr.z) < o.r + pr.r) pr.life = 0; }
    }
    if(pr.life <= 0 && pr.pb != null && pr.team === 'e' && !pr.hitP && pr.pbNear && !pr.pbDone && G.run && !roomCleared){ pr.pbDone = true; statAdd('pinballDodge'); if((save.stats.pinballDodge || 0) >= 15) unlock('pinballDodge15'); floaters.add(P.x, 2.8, P.z, '구슬 흘려보내기!', 'info'); }
    if(pr.life <= 0){ E.scene.remove(pr.mesh); if(pr.kind === 'orb' || pr.kind === 'bolt') parts.emit(pr.x, 1.1, pr.z, { n: 4, color: pr.color || 0xA98CFF, speed: 2, up: 1, life: 0.3 }); }
  }
  projs = projs.filter(p => p.life > 0);
}

/* ---------- 바닥 위험(불·독·충격파) ---------- */
function addHazard(x, z, r, t, dps, kind, team){
  const color = kind === 'fire' ? 0xFF8A2B : kind === 'poison' ? 0x7CD957 : 0xFF3B30;
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.4, depthWrite: false, fog: false }));
  m.position.set(x, 0.04, z); E.scene.add(m);
  hazards.push({ x, z, r, t, max: t, dps, kind, team, mesh: m, tick: 0 });
}
function shockRing(x, z, r0, r1, dur, dmg, color){
  const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  m.position.set(x, 0.1, z); E.scene.add(m);
  hazards.push({ x, z, r0, r1, t: dur, max: dur, dmg, kind: 'ring', team: 'e', mesh: m, hitDone: false });
}
function updateHazards(dt){
  for(const h of hazards){
    h.t -= dt;
    if(h.kind === 'ring'){
      const k = 1 - h.t / h.max, r = lerp(h.r0, h.r1, k); h.mesh.scale.setScalar(r); h.mesh.material.opacity = 0.85 * (1 - k * 0.6);
      const d = Math.hypot(P.x - h.x, P.z - h.z);
      if(!h.hitDone && Math.abs(d - r * 0.93) < 0.75 && P.iframe <= 0){ h.hitDone = true; hurtPlayer(h.dmg, h); if(h.frost){ P.webT = Math.max(P.webT || 0, FROST_SLOW); floaters.add(P.x, 3, P.z, '꽁꽁!', 'info'); parts.emit(P.x, 1, P.z, { n: 12, color: [0x9CE6FF, 0xFFFFFF], speed: 3, up: 2, life: 0.6 }); } }
      else if(h.frost && !h.hitDone && Math.abs(d - r * 0.93) < 0.75 && P.state === 'dodge'){ h.hitDone = true; statAdd('frostDodge'); if((save.stats.frostDodge || 0) >= 10) unlock('frost10'); floaters.add(P.x, 3, P.z, '고리 뚫기!', 'crit'); }
    } else if(h.kind === 'cage'){
      const o = h.owner; h.hitCd -= dt; if(!o || o.dead){ h.t = 0; }
      else if(!h.out && !P.dead){ h.mesh.material.color.setHex(h.t < 1 && Math.sin(performance.now() / 70) > 0 ? 0xFFFFFF : 0xFF8A3D);
        const dx = P.x - h.x, dz = P.z - h.z, d = Math.hypot(dx, dz) || 1;
        if(d > CAGE_R - P.r * 0.4){
          if(P.state === 'dodge' || P.iframe > 0 && P.state === 'dodge'){ h.out = true; statAdd('cageSlip'); if((save.stats.cageSlip || 0) >= 10) unlock('cageSlip10'); floaters.add(P.x, 3, P.z, '탈옥!', 'crit'); parts.emit(P.x, 1, P.z, { n: 10, color: [0xFF8A3D, 0xFFFFFF], speed: 4, up: 2, life: 0.4 }); }
          else { const k = (CAGE_R - P.r * 0.4 - 0.3) / d; P.x = h.x + dx * k; P.z = h.z + dz * k; if(h.hitCd <= 0 && P.iframe <= 0){ h.hitCd = CAGE_HIT_CD; hurtPlayer(Math.round(h.dmg * 0.8), { x: P.x + dx / d, z: P.z + dz / d }); parts.emit(P.x, 1.2, P.z, { n: 8, color: [0xFF8A3D, 0xFFD2B0], speed: 4, up: 2, life: 0.35 }); } } } }
    } else if(h.kind === 'flametrail'){
      h.mesh.material.opacity = 0.5 * Math.min(1, h.t / 0.4) * (0.8 + 0.2 * Math.sin(performance.now() / 80 + h.x));
      if(Math.random() < dt * 4) parts.emit(h.x + (Math.random() - 0.5) * h.r, 0.2, h.z + (Math.random() - 0.5) * h.r, { n: 1, color: [0xFF6A1A, 0xFFD23F], speed: 0.4, up: 2, life: 0.5, grav: -1 });
      h.tick -= dt; const o = h.owner; if(h.t > 0 && !P.dead && P.iframe <= 0 && P.state !== 'dodge' && Math.hypot(P.x - h.x, P.z - h.z) < h.r + P.r * 0.3 && !(o && !o.dead ? o.flBurnCd > 0 : h.tick > 0)){ if(o){ o.flBurnCd = 0.7; o.flHit = true; } h.tick = 0.7; hurtPlayer(Math.round(h.dmg * 0.5), h); statAdd('flamerHits'); }
    } else if(h.kind === 'vortex'){
      const o = h.owner; h.hitCd -= dt; if(!o || o.dead){ h.t = 0; h.done = true; }
      h.mesh.rotation.y -= dt * 4; h.mesh.material.opacity = 0.9 * Math.min(1, h.t / 0.4);
      if(Math.random() < dt * 10){ const a = Math.random() * TAU, rr = VORT_R * (0.4 + Math.random() * 0.6); parts.emit(h.x + Math.sin(a) * rr, 0.4, h.z + Math.cos(a) * rr, { n: 1, color: [0x2FD8A8, 0xFFFFFF], speed: 0.6, up: 1.5, life: 0.4 }); }
      if(h.t > 0 && !P.dead){ const dx = h.x - P.x, dz = h.z - P.z, d = Math.hypot(dx, dz) || 0.001;
        if(d < VORT_R + P.r * 0.3){ h.inside = true;
          if(P.state !== 'dodge'){ const step = Math.min(d, VORT_PULL * dt * (1.1 - 0.4 * d / VORT_R)); P.x += dx / d * step; P.z += dz / d * step; }
          if(d < VORT_CORE + P.r * 0.3 && P.iframe <= 0 && h.hitCd <= 0){ h.hitCd = VORT_HIT_CD; h.hit = true; hurtPlayer(h.dmg, o || h); statAdd('vortexHits'); parts.emit(P.x, 1.2, P.z, { n: 10, color: [0x2FD8A8, 0xFFFFFF], speed: 4, up: 2, life: 0.4 }); } } }
      if(h.t <= 0 && !h.done){ h.done = true; if(h.inside && !h.hit && !P.dead){ statAdd('vortexEscape'); if((save.stats.vortexEscape || 0) >= 15) unlock('vortexEsc15'); floaters.add(P.x, 3, P.z, '버텼어요!', 'crit'); } }
    } else if(h.kind === 'pylon'){
      const o = h.owner; h.hitCd -= dt; h.dodgeCd -= dt;
      if(!o || o.dead){ h.t = 0; }
      else { const dx = o.x - h.x, dz = o.z - h.z, L = Math.hypot(dx, dz); h.on = L > PYLON_MIN && L < PYLON_MAX && h.t > 0.3;
        h.mesh.material.color.setHex(Math.sin(performance.now() / 90) > 0 ? 0xFFE14D : 0xFFFFFF);
        h.beam.visible = h.on;
        if(h.on){ h.beam.position.set(dx / 2, 0.15, dz / 2); h.beam.rotation.y = Math.atan2(dx, dz); h.beam.scale.set(1 + Math.random() * 0.6, 1 + Math.random() * 0.6, L); h.beam.material.opacity = 0.6 + Math.random() * 0.4;
          if(Math.random() < dt * 8){ const k = Math.random(); parts.emit(h.x + dx * k, 1.2, h.z + dz * k, { n: 1, color: [0xFFE14D, 0xFFFFFF], speed: 2, up: 1, life: 0.25 }); }
          if(!P.dead && segDist(P.x, P.z, h.x, h.z, o.x, o.z) < PYLON_W + P.r * 0.3){
            if(P.iframe <= 0 && h.hitCd <= 0){ h.hitCd = PYLON_HIT_CD; hurtPlayer(h.dmg, o); sfx.zap(); parts.emit(P.x, 1.2, P.z, { n: 10, color: [0xFFE14D, 0xFFFFFF], speed: 4, up: 2, life: 0.4 }); }
            else if(P.state === 'dodge' && h.dodgeCd <= 0){ h.dodgeCd = 0.6; statAdd('zapDodge'); if((save.stats.zapDodge || 0) >= 15) unlock('zap15'); floaters.add(P.x, 3, P.z, '번개 넘기!', 'crit'); } } } }
    } else if(h.kind === 'mine'){
      if(h.arm > 0){ h.arm -= dt; h.mesh.material.opacity = 0.35; }
      else if(!h.lit){ const bl = Math.sin(performance.now() / 160) > 0.3; h.mesh.material.opacity = 0.95; h.mesh.material.color.setHex(bl ? 0xFFB0A8 : 0xFFFFFF); if(bl && Math.random() < dt * 6) parts.emit(h.x, 0.25, h.z, { n: 1, color: 0xFF3B30, speed: 0.3, up: 1.2, life: 0.35 });
        if(!P.dead && Math.hypot(P.x - h.x, P.z - h.z) < h.r + P.r * 0.3){ h.lit = true; h.t = MINE_WARN + 0.05; h.mesh.material.color.setHex(0xFF6A5A); tele.circle(h.x, h.z, MINE_R, MINE_WARN, { color: 0xFF3B30, onDone: () => mineBoom(h) }); sfx.warn(); } }
    } else if(h.kind === 'web'){
      h.mesh.material.opacity = 0.85 * Math.min(1, h.t / 0.5); h.mesh.rotation.y += dt * 0.15;
      if(!P.dead && Math.hypot(P.x - h.x, P.z - h.z) < h.r + P.r * 0.3){
        if(P.state === 'dodge'){ h.t = 0; statAdd('webTear'); if((save.stats.webTear || 0) >= 15) unlock('tear15'); parts.emit(h.x, 0.4, h.z, { n: 18, color: [0xD9C8FF, 0xFFFFFF], speed: 6, up: 2, life: 0.5 }); floaters.add(P.x, 2.6, P.z, '찢었어요!', 'info'); sfx.roll(); }
        else { if(!(P.webT > 0.1) && Math.random() < 0.3) parts.emit(P.x, 0.3, P.z, { n: 1, color: 0xD9C8FF, speed: 0.5, up: 0.5, life: 0.4 }); P.webT = Math.max(P.webT || 0, 0.12); } }
    } else {
      h.mesh.material.opacity = 0.4 * Math.min(1, h.t / 0.4);
      h.tick -= dt;
      if(h.tick <= 0){ h.tick = 0.3;
        if(h.team === 'p'){ for(const e of enemies){ if(!e.dead && e.state !== 'spawn' && Math.hypot(e.x - h.x, e.z - h.z) < h.r + e.r) damageEnemy(e, h.dps * 0.3, { noProc: true, dot: h.kind === 'poison' ? 'poison' : 'burn' }); } }
        if(Math.random() < 0.7) parts.emit(h.x + (Math.random() - 0.5) * h.r, 0.2, h.z + (Math.random() - 0.5) * h.r, { n: 1, color: h.kind === 'fire' ? [0xFF9500, 0xFFD23F] : [0x7CD957, 0xB8F08E], speed: 0.4, up: 2, life: 0.6, grav: -1 });
      }
    }
    if(h.t <= 0){ E.scene.remove(h.mesh); h.mesh.geometry.dispose(); h.mesh.material.dispose(); }
  }
  hazards = hazards.filter(h => h.t > 0);
}

/* ---------- 플레이어가 다침 ---------- */
const BONE_K = 0.1;
function boneMax(){ return bl('bone') >= 2 ? 5 : 3; }
function hurtPlayer(amt, src){
  const p = P; if(p.dead || p.iframe > 0 || G.mode !== 'run') return;
  const r = G.run; r.hitThisRoom = true; if(bossRef) r.bossHit = true;
  { const ge = src && enemies.includes(src) ? src : src && (src.owner || src.pbOwner || src.fbOwner) && enemies.includes(src.owner || src.pbOwner || src.fbOwner) ? (src.owner || src.pbOwner || src.fbOwner) : null; if(ge && !ge.dead && bl('grudge')){ if(p.grudge !== ge) floaters.add(ge.x, 3.4, ge.z, '💢', 'info'); p.grudge = ge; } }
  if(p.shieldUp){ p.shieldUp = false; p.iframe = 0.6; floaters.add(p.x, 2.6, p.z, '막음!', 'info'); parts.emit(p.x, 1.2, p.z, { n: 16, color: 0x9CC8FF, speed: 5, up: 2 }); sfx.freeze(); return; }
  if(p.marchN > 0){ if(bl('march') && p.marchN >= 5) floaters.add(p.x, 3.2, p.z, '🎖️ 행진 끊김', 'info'); p.marchN = 0; }
  const nb = bl('bone') ? (p.bones || 0) : 0;
  const dmg = Math.max(1, Math.round(amt * (1 - r.stats.armor) * (p.guardT > 0 ? 0.4 : 1) * (curse('frail') ? 1.3 : 1) * (1 - nb * BONE_K)));
  if(nb){ p.bones = 0; statAdd('boneBlocks'); if((save.stats.boneBlocks || 0) >= 20) unlock('bone20'); if(nb >= 5) unlock('boneFull'); floaters.add(p.x, 3.3, p.z, '뼈 방패 -' + Math.round(nb * BONE_K * 100) + '%', 'info'); parts.emit(p.x, 1.2, p.z, { n: 8 + nb * 4, color: [0xF4EEDF, 0xE0D4BC, 0xFFFFFF], speed: 6, up: 3, life: 0.7, size: 1.2 }); sfx.bone(); }
  p.hp -= dmg; p.iframe = 0.55; r.dmgTaken += dmg;
  floaters.add(p.x, 2.6, p.z, '-' + dmg, 'me'); flash(p.ch, 0xFF3B30, 1.2); sfx.hurt(); shake(0.3); hitstop = 0.04;
  if(src && src.x !== undefined){ const dx = p.x - src.x, dz = p.z - src.z, d = Math.hypot(dx, dz) || 1; p.kx += dx / d * 6; p.kz += dz / d * 6; }
  if(bl('thorns')) areaHit(p.x, p.z, 3, 15 * bl('thorns'), { noProc: true, push: 2 });
  if(bl('counter') && p.hp > 0){ p.counterT = 2.5; floaters.add(p.x, 3.2, p.z, '반격 준비', 'info'); }
  if(p.state === 'idle' || p.state === 'move'){ play(p.ch, 'Hit_A', { loop: false, restart: true, speed: 1.6 }); p.state = 'idle'; }
  p.hitCombo = 0; UI.combo(0);
  if(bl('brace') && !p.braceUsed && p.hp > 0 && p.hp < p.maxHp * 0.3){ p.braceUsed = true; healPlayer(Math.round(p.maxHp * 0.3)); p.iframe = Math.max(p.iframe, 1); floaters.add(p.x, 3, p.z, '버팀목!', 'info'); parts.emit(p.x, 1, p.z, { n: 24, color: [0x8FE3A8, 0xFFFFFF], speed: 5, up: 3, life: 0.7 }); sfx.legend(); }
  if(p.hp <= 0){
    if(r.revives > 0){ r.revives--; p.hp = Math.round(p.maxHp * 0.5); p.iframe = 2.5; unlock('revived'); banner('다시 일어났어요!', '', 1.2); sfx.legend(); areaHit(p.x, p.z, 5, 999, { push: 5, noProc: true }); parts.emit(p.x, 1, p.z, { n: 60, color: [0xFFE27A, 0xFFFFFF], speed: 10, up: 6, life: 1.2 }); play(p.ch, 'Cheer', { loop: false, restart: true }); return; }
    p.hp = 0; p.dead = true; play(p.ch, 'Death_A', { loop: false, restart: true }); sfx.lose(); slowmo = 1.5;
    later(2.0, () => endRun(false));
  }
}
function healPlayer(n, quiet){ const p = P; const before = p.hp; p.hp = Math.min(p.maxHp, p.hp + n); const got = Math.round(p.hp - before); if(got > 0 && !quiet) floaters.add(p.x, 2.6, p.z, '+' + got, 'heal'); }
function areaHitPlayer(x, z, r, dmg){ if(Math.hypot(P.x - x, P.z - z) < r + P.r * 0.5) hurtPlayer(dmg, { x, z }); }
function areaHitPlayerRing(x, z, r0, r1){ const d = Math.hypot(P.x - x, P.z - z); if(d < r1){ const dx = P.x - x, dz = P.z - z, l = d || 1; P.kx += dx / l * 12; P.kz += dz / l * 12; } }

/* ---------- 줍기·장애물 ---------- */
const coinGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.08, 14).rotateZ(Math.PI / 2);
const coinMat = new THREE.MeshStandardMaterial({ color: 0xFFC83D, metalness: 0.5, roughness: 0.3, emissive: 0x664400, emissiveIntensity: 0.4 });
function dropCoins(x, z, n){
  const big = Math.floor(n / 5), small = n % 5;
  for(let i = 0; i < big + small; i++) dropPickup(x, z, 'coin', i < big ? 5 : 1);
}
function dropPickup(x, z, kind, val = 1){
  let mesh;
  if(kind === 'coin'){ mesh = new THREE.Mesh(coinGeo, coinMat); mesh.scale.setScalar(val > 1 ? 1.5 : 1); mesh.castShadow = true; }
  else if(kind === 'heart'){ mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), new THREE.MeshStandardMaterial({ color: 0xFF4D6D, emissive: 0x661020, emissiveIntensity: 0.5 })); mesh.scale.y = 0.8; }
  else if(kind === 'shard'){ mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.8, 0), new THREE.MeshStandardMaterial({ color: 0xFFE27A, emissive: 0xFFB800, emissiveIntensity: 1.2 })); }
  const a = Math.random() * TAU, s = 2 + Math.random() * 3;
  mesh.position.set(x, 1, z); E.scene.add(mesh);
  pickups.push({ kind, val, x, z, y: 1, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 5 + Math.random() * 2, mesh, t: 0, magnet: false });
}
function updatePickups(dt){
  const st = G.run.stats;
  for(const it of pickups){
    it.t += dt;
    if(it.magnet && it.t > 0.35 && it.kind !== 'shard'){ const dx = P.x - it.x, dz = P.z - it.z, d = Math.hypot(dx, dz) || 1; const s = 16 + it.t * 6; it.x += dx / d * s * dt; it.z += dz / d * s * dt; it.y = lerp(it.y, 1, 0.2); }
    else { it.vy -= 20 * dt; it.y += it.vy * dt; if(it.y < 0.35){ it.y = 0.35; it.vy = Math.abs(it.vy) * 0.35; it.vx *= 0.6; it.vz *= 0.6; } it.x += it.vx * dt; it.z += it.vz * dt; it.vx *= 0.98; it.vz *= 0.98; }
    const R = arena.R - 0.5, l = Math.hypot(it.x, it.z); if(l > R){ it.x *= R / l; it.z *= R / l; }
    it.mesh.position.set(it.x, it.y + (it.kind === 'shard' ? 0.6 + Math.sin(it.t * 3) * 0.3 : 0), it.z); it.mesh.rotation.y += dt * 4;
    if(dist(P, it) < 1.0 + (it.kind === 'shard' ? 0.6 : 0) && !P.dead){
      it.got = true; E.scene.remove(it.mesh);
      if(it.kind === 'coin'){ if(bl('jingle')){ if(!(G.run.time < (P.jingleT || -1))) floaters.add(P.x, 3.4, P.z, '🪙 짤랑!', 'info'); P.jingleT = G.run.time + JING_T; } G.run.coins += it.val; G.run.coinsTotal += it.val; sfx.coin(); if(G.run.coinsTotal >= 600) unlock('rich'); if(bl('purse')){ P.purse = (P.purse || 0) + it.val; const need = bl('purse') >= 2 ? 3 : 5; const h = Math.floor(P.purse / need); if(h > 0){ P.purse -= h * need; const b = P.hp; healPlayer(h, true); const got = Math.round(P.hp - b); if(got > 0){ statAdd('purseHeal', got); if((save.stats.purseHeal || 0) >= 100) unlock('purse100'); parts.emit(P.x, 1.6, P.z, { n: 4, color: [0xFFB13B, 0xFF6B8A], speed: 1.5, up: 2, life: 0.5 }); } } } }
      else if(it.kind === 'heart'){ healPlayer(Math.round(P.maxHp * 0.15)); sfx.heart(); if(bl('clover')){ P.cloverT = 4; statAdd('cloverHearts'); if((save.stats.cloverHearts || 0) >= 20) unlock('clover20'); floaters.add(P.x, 2.8, P.z, '🍀 행운! 공격 +25%', 'heal'); FX.shock(P.x, P.z, 2.2, 0x7BE495, { dur: 0.4 }); parts.emit(P.x, 1.2, P.z, { n: 16, color: [0x7BE495, 0xC8F7D0, 0xFFFFFF], speed: 4, up: 4, life: 0.7 }); } }
      else if(it.kind === 'shard'){ onShard(); }
    }
  }
  pickups = pickups.filter(p => !p.got);
}
function breakObstacle(o){
  if(o.dead) return; o.dead = true; E.scene.remove(o.obj);
  parts.emit(o.x, 0.8, o.z, { n: 16, color: [0xB07A45, 0xD9A066, 0x8A5A2E], speed: 5, up: 4, life: 0.7, size: 1.3 });
  sfx.bone(); statAdd('barrels');
  dropCoins(o.x, o.z, Math.round((3 + Math.random() * 5) * G.run.stats.greed));
  if(Math.random() < 0.12) dropPickup(o.x, o.z, 'heart');
}
function collideWorld(a){
  const R = arena.R - a.r; const l = Math.hypot(a.x, a.z); if(l > R){ a.x *= R / l; a.z *= R / l; }
  for(const o of arena.obstacles){ if(o.dead) continue; const dx = a.x - o.x, dz = a.z - o.z, d = Math.hypot(dx, dz), m = a.r + o.r; if(d < m && d > 0.001){ a.x = o.x + dx / d * m; a.z = o.z + dz / d * m; } }
}

/* ---------- 축복 효과(도는 별, 정령) ---------- */
function updateOrbit(dt){
  const n = (bl('orbit') ? bl('orbit') + 1 : 0) + (setLv('star') >= 5 ? 2 : 0);
  while(orbiters.length < n){ const m = new THREE.Mesh(geoStar, mat(0xFFE27A)); m.scale.setScalar(0.42); const gl = new THREE.Mesh(geoOrb, mat(0xFFF3B0, { transparent: true, opacity: 0.4, depthWrite: false })); gl.scale.setScalar(1.6); m.add(gl); E.scene.add(m); orbiters.push({ m, hit: new Map() }); }
  const t = elapsed * 3.2;
  orbiters.forEach((o, i) => {
    const a = t + i / n * TAU, x = P.x + Math.cos(a) * 2.6, z = P.z + Math.sin(a) * 2.6;
    o.m.position.set(x, 1.1, z); o.m.rotation.y += dt * 8;
    for(const e of enemies){ if(e.dead || e.state === 'spawn') continue; if(Math.hypot(e.x - x, e.z - z) < e.r + 0.5){ const last = o.hit.get(e) || 0; if(elapsed - last > 0.5){ o.hit.set(e, elapsed); damageEnemy(e, G.run.stats.atk * 0.45, { fx: P.x, fz: P.z, push: 0.6, noProc: true }); } } }
  });
  // 정령
  if(bl('spirit')){
    if(!spirit){ spirit = { m: new THREE.Mesh(geoOrb, mat(0xBFEAFF)), t: 1 }; spirit.m.scale.setScalar(0.35); const g = new THREE.Mesh(geoOrb, mat(0x7FD4FF, { transparent: true, opacity: 0.35, depthWrite: false })); g.scale.setScalar(1.9); spirit.m.add(g); E.scene.add(spirit.m); }
    spirit.m.position.set(P.x - Math.sin(P.face) * 1.1 + Math.sin(elapsed * 2) * 0.3, 2.4 + Math.sin(elapsed * 3) * 0.2, P.z - Math.cos(P.face) * 1.1);
    spirit.t -= dt;
    if(spirit.t <= 0){ spirit.t = bl('spirit') >= 2 ? 1.8 : 3; let best = null, bd = 13; for(const e of enemies){ if(e.dead || e.state === 'spawn') continue; const d = dist(P, e); if(d < bd){ bd = d; best = e; } }
      if(best){ const sp = spirit.m.position; const a = Math.atan2(best.x - sp.x, best.z - sp.z); shoot(sp.x, sp.z, a, { team: 'p', speed: 18, dmg: G.run.stats.atk * 1.3, r: 0.45, kind: 'bolt', life: 1, y: 2 }); sfx.magic(); } }
  }
}
function chainLightning(x, z, n, dmg){
  const hit = new Set(); let cx = x, cz = z; const pts = [new THREE.Vector3(x, 1.2, z)];
  for(let i = 0; i < n; i++){
    let best = null, bd = 8; for(const e of enemies){ if(e.dead || hit.has(e) || e.state === 'spawn') continue; const d = Math.hypot(e.x - cx, e.z - cz); if(d < bd){ bd = d; best = e; } }
    if(!best) break; hit.add(best); damageEnemy(best, dmg, { noProc: true }); cx = best.x; cz = best.z; pts.push(new THREE.Vector3(cx, 1.2, cz));
  }
  if(pts.length > 1){ FX.bolt(zig(pts)); pts.slice(1).forEach(q => FX.burst(q.x, 1.2, q.z, 0x9CE6FF, 1.8)); sfx.zap(); }
  return hit.size;
}
function zig(pts){ const out = []; for(let i = 0; i < pts.length - 1; i++){ const a = pts[i], b = pts[i + 1]; for(let k = 0; k < 6; k++){ const t = k / 6; out.push(new THREE.Vector3(lerp(a.x, b.x, t) + (k ? (Math.random() - 0.5) * 0.6 : 0), 1.2 + (k ? (Math.random() - 0.5) * 0.5 : 0), lerp(a.z, b.z, t) + (k ? (Math.random() - 0.5) * 0.6 : 0))); } } out.push(pts[pts.length - 1]); return out; }

/* ---------- 효과 모음 ---------- */
const slashGeo = new THREE.RingGeometry(0.55, 1, 24, 1, 0, 1).rotateX(-Math.PI / 2);
function slashFx(x, z, face, range, arc, color){
  slashFlip = !slashFlip;
  FX.slash(x, z, face, range, arc, color, { tilt: (slashFlip ? 1 : -1) * (0.18 + Math.random() * 0.2), flip: slashFlip, dur: arc > 200 ? 0.26 : 0.2 });
  if(arc > 200) FX.slash(x, z, face, range * 0.8, arc, 0xFFFFFF, { tilt: slashFlip ? -0.1 : 0.1, flip: !slashFlip, dur: 0.22, y: 0.7, width: 0.35 });
}
function ringFx(x, z, r, color){
  FX.shock(x, z, r, color);
  parts.emit(x, 0.15, z, { n: Math.min(24, 6 + Math.round(r * 3)), color: [0xE8DCC8, 0xD6CBB4, color], speed: r * 2.2, up: 1.2, life: 0.5, size: 1.3, grav: 4 });
}
function dropFx(x, z, t, color){ FX.meteor(x, z, t, color); }
function freezeFx(e){ e.ch.mats.forEach(m => { if(m.emissive){ m.emissive.setHex(0x66CCFF); m.emissiveIntensity = 0.8; } }); e.ch.flashT = 0; sfx.freeze(); }
function unfreezeFx(e){ unflash(e.ch); parts.emit(e.x, 1, e.z, { n: 8, color: [0xCFF2FF, 0xFFFFFF], speed: 3, up: 2, life: 0.4 }); }
function updateLines(dt){
  for(const l of lines){
    l.t -= dt;
    if(l.grow){ const k = 1 - l.t / l.max; l.ln.scale.setScalar(l.grow * (0.5 + k * 0.6)); l.ln.material.opacity = 0.9 * (1 - k); }
    else if(l.fall){ const k = 1 - l.t / l.max; l.ln.position.y = 14 * (1 - k * k); }
    else if(l.ln.material) l.ln.material.opacity = Math.max(0, l.t / 0.2);
    if(l.t <= 0){ E.scene.remove(l.ln); if(l.dispose || l.ln.isLine){ l.ln.geometry.dispose(); l.ln.material.dispose && l.ln.material.dispose(); } }
  }
  lines = lines.filter(l => l.t > 0);
}
function shake(k){ if(save.settings.shake) E.camShake = Math.max(E.camShake, k); }
function later(t, fn){ timers.push({ t, fn }); }
function updateTimers(dt){ for(let i = timers.length - 1; i >= 0; i--){ const t = timers[i]; t.t -= dt; if(t.t <= 0){ timers.splice(i, 1); t.fn(); } } }

/* ---------- 방 진행 ---------- */
// 오늘의 원정: 날짜마다 영웅·출발 섬·저주·출발 축복이 정해진 두 섬 원정. 모두 같은 조건으로 오늘의 순위를 다퉈요
export function dailyDef(){
  const d = new Date(), key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const n = Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5) + 3;
  const ck = Object.keys(CURSES), rares = BLESSINGS.filter(b => b.r === 1);
  return { key, hero: HERO_ORDER[n % HERO_ORDER.length], isl: n % 4, curse: ck[Math.floor(n / 5) % ck.length], bless: rares[(n * 7) % rares.length] };
}
export function startRun(diff){
  initAudio();
  const DD = diff === 'daily' ? dailyDef() : null;
  const r = G.run = { hero: DD ? DD.hero : save.hero, diff, island: 0, room: 0, floor: 0, bless: {}, blessCount: 0, coins: 30 * fg('coin'), coinsTotal: 0, kills: 0, elites: 0, bosses: 0, score: 0, time: 0,
    dmgTaken: 0, hitThisRoom: false, bossHit: false, rerolls: fg('reroll'), revives: fg('revive'), skills: 0, roomsCleared: 0, dustBonus: 0, bonusHp: 0, startedAt: Date.now() };
  save.stats.runs++; persist();
  clearWorld(true);
  if(DD){ r.island = DD.isl; r.dailyEnd = DD.isl + 1; r.curse = DD.curse; r.daily = DD.key; }
  P = makePlayer(r.hero); recompute(); P.hp = P.maxHp;
  G.mode = 'run'; UI.showHud(true);
  if(DD){ takeBlessing(DD.bless); } if(DD) later(1.2, () => { banner('오늘의 원정', `${HEROES[r.hero].name} · ${CURSES[r.curse].icon} ${CURSES[r.curse].name} · ${DD.bless.icon} ${DD.bless.name}`, 2.6); });
  G.tut = (save.stats.runs === 1 && diff === 'normal' && save.settings.hints) ? { step: -1, t: 0 } : null;
  loadRoom();
}
function roomKind(){
  const r = G.run;
  if(r.diff === 'tower') return (r.floor + 1) % 5 === 0 ? 'boss' : (r.floor % 5 === 2 ? 'elite' : 'battle');
  return ROOM_PLAN[r.room];
}
function curIsland(){ const r = G.run; return r.diff === 'tower' ? ISLANDS[Math.floor(r.floor / 5) % 5] : ISLANDS[r.island]; }
function loadRoom(){
  const r = G.run, isl = curIsland(), kind = roomKind();
  clearWorld(false);
  arena = buildArena(isl, kind, (r.island * 31 + r.room * 7 + r.floor * 13 + 5) * 7919 + Math.floor(Math.random() * 1000));
  ambient = new FX.Ambient(isl.id, arena.R);
  P.x = 0; P.z = arena.R - 4; P.face = Math.PI; P.vx = P.vz = P.kx = P.kz = 0; P.state = 'idle'; P.ch.obj.position.set(P.x, 0, P.z);
  E.camTarget.set(P.x, 0, P.z);
  P.shieldUp = bl('shield') > 0 || setLv('guard') >= 5; P.braceUsed = false; P.tailT = bl('tail') ? 4 + bl('tail') * 2 : 0; r.hitThisRoom = false; r.roomT0 = r.time; roomCleared = false; roomActive = true; waveQueue = []; waveCd = 1.2; portal = null;
  UI.place(); UI.rooms();
  playMusic(kind === 'boss' ? 6 : isl.music);
  const title = r.diff === 'tower' ? `끝없는 탑 ${r.floor + 1}층` : (r.room === 0 ? isl.name : (kind === 'boss' ? '보스 방' : kind === 'elite' ? '정예 방' : kind === 'fork' ? '갈림길' : '전투 방'));
  const sub = (r.diff === 'tower' ? isl.name : (r.room === 0 ? isl.sub : `${isl.name} · ${r.room + 1}/5`)) + (r.curse ? ` · ${CURSES[r.curse].icon} ${CURSES[r.curse].name}` : '');
  banner(title, sub, 1.8);
  if(kind === 'fork'){ roomActive = false; later(0.9, () => openFork()); return; }
  if(kind === 'boss'){
    const ids = Object.keys(BOSSES);
    const bid = r.diff === 'tower' ? ids[Math.floor(r.floor / 5) % ids.length] : isl.boss;
    const bc = BOSSES[bid].color || 0xB48CFF;
    later(0.4, () => { camFocus = { x: 0, z: -6, t: 3.6, zoom: 0.84 }; UI.cine(true); sfx.skill(); });
    [0.5, 0.8, 1.1].forEach((t, i) => later(t, () => { FX.shock(0, -6, 3 + i * 1.5, bc, { dur: 0.6 }); }));
    later(0.6, () => { FX.scorch(0, -6, 4.5, 6); FX.pillar(0, -6, 1.6, 14, bc, { dur: 1.2 }); });
    later(1.25, () => { spawnBoss(bid, 0, -6); });
    return;
  }
  // 웨이브 만들기
  const isl2 = r.diff === 'tower' ? Math.min(4, Math.floor(r.floor / 4)) : r.island;
  const waves = kind === 'elite' ? 3 : 2 + (isl2 >= 1 ? 1 : 0) + (r.diff === 'tower' && r.floor > 10 ? 1 : 0);
  for(let w = 0; w < waves; w++){
    const n = Math.round(5 + isl2 * 1.4 + w * 1.5 + (r.diff === 'hard' ? 2 : 0) + (r.diff === 'tower' ? r.floor * 0.3 : 0) + (curse('swarm') ? 2 : 0));
    const list = []; for(let i = 0; i < n; i++) list.push({ type: weighted(isl.mix), elite: false });
    if(kind === 'elite') list[0].elite = true, (w === waves - 1 && (list[1].elite = true));
    else if(isl2 >= 2 && w === waves - 1 && Math.random() < 0.5) list[0].elite = true;
    waveQueue.push(list);
  }
  r.wavesTotal = waveQueue.length;
}
// 처음 하는 사람: 움직이기 → 공격 → 기술 → 구르기를 하나씩 해 보고 진짜 전투로
const TUT = [
  { t: ['왼쪽 아래 막대를 끌어 움직여요', 'WASD나 방향키로 움직여요'], el: ['stick', null] },
  { t: ['칼 단추를 눌러 연습 해골 셋을 쓰러뜨려요', 'J나 마우스 클릭으로 연습 해골 셋을 쓰러뜨려요'], el: ['tAtk', null] },
  { t: ['반짝이는 방패 단추로 기술을 써 봐요', 'L이나 오른쪽 클릭으로 기술을 써 봐요'], el: ['tSkill', null] },
  { t: ['반짝이는 단추로 굴러서 피해요', 'Space로 굴러서 피해요'], el: ['tDodge', null] },
];
function tutShow(){ const k = G.tut.step; UI.tutGlow(k < TUT.length ? TUT[k].el[input.touch ? 0 : 1] : null); UI.coach(k < TUT.length ? `${k + 1}/${TUT.length}` : '', k < TUT.length ? TUT[k].t[input.touch ? 0 : 1] : ''); }
function tutNext(){
  const T = G.tut; T.step++; T.t = 0; T.x0 = P.x; T.z0 = P.z;
  if(T.step > 0) { sfx.bless(); floaters.add(P.x, 3, P.z, '좋아요!', 'crit'); }
  if(T.step === 1){ for(let i = 0; i < 3; i++){ const x = (i - 1) * 3.2, z = P.z - 7; later(i * 0.25, () => { portalFx(x, z); later(0.35, () => { const e = spawnEnemy('minion', x, z, {}); if(e){ e.hp = e.maxHp = Math.min(e.maxHp, 14); e.dmg *= 0.4; e.spd *= 0.6; e.tutDummy = true; } }); }); } }
  if(T.step >= TUT.length){ G.tut = null; G.tutDone = true; UI.coach('', ''); UI.tutGlow(null); waveCd = 1.6; banner('이제 진짜 전투!', '적을 모두 정리하면 다음 방이 열려요', 2); return; }
  tutShow();
}
function updateTut(dt){
  const T = G.tut; T.t += dt;
  if(T.step === -1){ if(T.t > 1.6) tutNext(); return; }
  const done = T.step === 0 ? Math.hypot(P.x - T.x0, P.z - T.z0) > 3
    : T.step === 1 ? (T.t > 1.5 && !enemies.some(e => !e.dead))
    : T.step === 2 ? G.run.skills > 0
    : P.state === 'dodge';
  if(done && T.t > 0.4) tutNext();
  else if(T.t > 30 && T.step !== 1) tutNext(); // 막히지 않게 30초면 넘어가요
}
export function skipTut(){ if(!G.tut) return; G.tut.step = TUT.length - 1; tutNext(); }
function weighted(mix){ const tot = Object.values(mix).reduce((a, b) => a + b, 0); let k = Math.random() * tot; for(const [t, w] of Object.entries(mix)){ k -= w; if(k <= 0) return t; } return 'minion'; }
function updateRoom(dt){
  if(!roomActive || roomCleared) return;
  if(G.tut){ updateTut(dt); if(G.tut) return; }
  const alive = enemies.filter(e => !e.dead).length;
  if(roomKind() === 'boss'){ if(bossRef === null && G.run.bosses > 0 && !enemies.some(e => e.boss && !e.dead) && !roomCleared && G.run._bossSpawned){ /* 별조각 기다림 */ } return; }
  waveCd -= dt; if(G.run.trial) updateTrial(dt);
  if(waveQueue.length && (alive <= 2 || waveCd <= -14) && waveCd <= 0){
    const list = waveQueue.shift(); waveCd = 2.5;
    list.forEach((s, i) => later(i * 0.18, () => { const pt = spawnPoint(); portalFx(pt.x, pt.z); later(0.35, () => spawnEnemy(s.type, pt.x, pt.z, { elite: s.elite })); }));
    if(save.settings.hints && !G.tutDone && G.run.island === 0 && G.run.room === 0 && waveQueue.length === G.run.wavesTotal - 1) UI.hint(input.touch ? '왼쪽을 끌어 움직이고, 공격 단추를 눌러요' : 'WASD로 움직이고 J나 클릭으로 공격해요', 4);
  }
  if(!waveQueue.length && alive === 0 && waveCd < 1.5 && !(G.run.splitWait > 0)) clearRoom();
}
function spawnPoint(){
  for(let k = 0; k < 20; k++){ const a = Math.random() * TAU, d = 5 + Math.random() * (arena.R - 6); const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if(Math.hypot(x - P.x, z - P.z) < 7) continue; if(arena.obstacles.some(o => !o.dead && Math.hypot(o.x - x, o.z - z) < 2.5)) continue; return { x, z }; }
  return { x: -P.x * 0.7, z: -P.z * 0.7 };
}
function portalFx(x, z){ tele.circle(x, z, 1.1, 0.4, { color: 0x8A6BFF }); parts.emit(x, 0.2, z, { n: 10, color: [0x8A6BFF, 0xFFFFFF], speed: 2, up: 4, life: 0.6, grav: -2 }); }
function clearRoom(){
  const r = G.run; roomCleared = true; roomActive = false; r.roomsCleared++;
  r.score += 200; if(!r.hitThisRoom){ r.score += 300; unlock('nohit'); floaters.add(P.x, 3, P.z, '노히트 +300', 'crit'); }
  if(bl('heal')) healPlayer(Math.round(P.maxHp * 0.12 * bl('heal')));
  if(bl('swift') && r.roomT0 != null){ const dt = r.time - r.roomT0, lim = SWIFT_T + 10 * (bl('swift') - 1); if(dt <= lim){ healPlayer(Math.round(P.maxHp * SWIFT_HEAL)); dropCoins(P.x, P.z, Math.round(12 * r.stats.greed)); statAdd('swiftClears'); if((save.stats.swiftClears || 0) >= 20) unlock('swift20'); if(dt <= 12) unlock('swift12'); floaters.add(P.x, 3.4, P.z, '신속 정리! ' + dt.toFixed(1) + '초', 'crit'); } }
  sfx.clear(); banner('방 정리 완료!', r.hitThisRoom ? '' : '한 대도 안 맞았어요', 1.4);
  pickups.forEach(p => p.magnet = true);
  if(r.treasure){ r.treasure = false; r.richNext = true;
    const c = E.props.chest_gold.clone(true); c.scale.setScalar(1.3); c.position.set(0, 0, 0); arena.group.add(c);
    parts.emit(0, 1, 0, { n: 50, color: [0xFFE27A, 0xFFFFFF, 0xFFB800], speed: 8, up: 7, life: 1.2 }); sfx.legend();
    dropCoins(0, 0, Math.round((60 + r.island * 25) * r.stats.greed)); banner('보물 상자!', '동전과 좋은 축복이 기다려요', 1.6); }
  if(r.trial){ const tr = r.trial; r.trial = null; trialChip(null);
    if(!tr.failed){ statAdd('trials'); unlock('trial'); if(tr.t > tr.max * 0.5) unlock('trialfast'); r.richNext = true; r.score += 400 + Math.round(tr.t * 20);
      healPlayer(Math.round(P.maxHp * 0.25)); dropCoins(P.x, P.z, Math.round((45 + r.island * 20) * r.stats.greed));
      parts.emit(P.x, 1.2, P.z, { n: 40, color: [0xFFC94A, 0xFFFFFF], speed: 7, up: 6, life: 1.1 }); sfx.legend();
      later(0.3, () => banner('⏳ 시련 성공!', `${Math.ceil(tr.t)}초 남김 · 동전·회복·다음 축복은 희귀 이상`, 1.8)); } }
  later(1.0, openPortal);
}
function onShard(){
  const r = G.run; sfx.legend(); parts.emit(P.x, 1.5, P.z, { n: 50, color: [0xFFE27A, 0xFFFFFF], speed: 8, up: 6, life: 1.2 });
  play(P.ch, 'Cheer', { loop: false, restart: true }); P.state = 'idle';
  roomCleared = true; roomActive = false;
  if(r.diff === 'daily'){
    if(r.island >= r.dailyEnd){ later(1.6, () => endRun(true)); banner('오늘의 원정 완주!', '', 2.4); return; }
    banner('별조각 1/2', `${ISLANDS[r.island].name}을 되찾았어요 · 한 섬 남았어요`, 2);
  } else if(r.diff !== 'tower'){
    const islNo = r.island + 1; if(islNo <= 4) unlock('i' + islNo);
    if(islNo >= 3 && !save.unlocked.tower){ save.unlocked.tower = true; persist(); toast('🗼 끝없는 탑이 열렸어요'); }
    save.best.island = Math.max(save.best.island, islNo); persist();
    if(r.island === 4){ later(1.6, () => endRun(true)); banner('별조각을 모두 되찾았어요!', '', 2.4); return; }
    banner(`별조각 ${islNo}/5`, `${ISLANDS[r.island].name}을 되찾았어요`, 2);
  } else banner('보스를 물리쳤어요!', `${r.floor + 1}층`, 1.6);
  r.score += 200; if(!r.hitThisRoom) unlock('nohit');
  pickups.forEach(p => p.magnet = true);
  later(1.8, () => openPick(true));
}
function openPortal(){
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.18, 10, 40), new THREE.MeshBasicMaterial({ color: 0x8A6BFF, fog: false }));
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.3, 32), new THREE.MeshBasicMaterial({ color: 0xC9B8FF, transparent: true, opacity: 0.55, side: THREE.DoubleSide, fog: false }));
  g.add(ring, disc); ring.position.y = disc.position.y = 1.6; g.position.set(0, 0, -arena.R + 4);
  E.scene.add(g); portal = { g, x: 0, z: -arena.R + 4 };
  UI.hint('보라색 문으로 들어가요', 3);
}
function updatePortal(dt){
  if(!portal) return; portal.g.rotation.y += dt * 0.8; portal.g.children[0].rotation.z += dt * 2;
  if(Math.random() < 0.4) parts.emit(portal.x + (Math.random() - 0.5) * 2, 0.3, portal.z, { n: 1, color: [0x8A6BFF, 0xFFFFFF], speed: 0.3, up: 3, life: 0.8, grav: -1 });
  if(dist(P, portal) < 1.7){ E.scene.remove(portal.g); portal = null; const rich = !!G.run.richNext; G.run.richNext = false; openPick(rich); }
}
function nextRoom(){
  const r = G.run;
  if(r.diff === 'tower'){ r.floor++; save.best.tower = Math.max(save.best.tower, r.floor); if(r.floor >= 10) unlock('tower10'); if(r.floor >= 25) unlock('tower25'); persist(); }
  else { r.room++; if(r.room >= ROOM_PLAN.length){ r.room = 0; r.island++; } }
  loadRoom();
}

/* ---------- 축복 고르기 ---------- */
function rollBlessings(n, rich){
  const r = G.run, pool = BLESSINGS.filter(b => (r.bless[b.id] || 0) < b.max);
  const out = [];
  for(let i = 0; i < n && pool.length; i++){
    const wR = rich === 'rare' ? [0, 65, 35] : rich ? [40, 40, 20] : [64, 29, 7];
    let rr = Math.random() * 100, rar = rr < wR[0] ? 0 : rr < wR[0] + wR[1] ? 1 : 2;
    let cand = pool.filter(b => b.r === rar && !out.includes(b)); if(!cand.length) cand = pool.filter(b => !out.includes(b)); if(!cand.length) break;
    out.push(pick(cand));
  }
  return out;
}
function openPick(rich){
  G.mode = 'pick';
  const n = 3 + fg('choice');
  const show = (list) => {
    const r = G.run;
    openModal(`<h2>${rich ? '별조각의 축복' : '축복 고르기'}</h2><p class="lead">하나를 골라요. 같은 축복을 또 고르면 더 강해져요.</p>
      <div class="cards">${list.map((b, i) => blessCard(b, i)).join('')}</div>
      <div class="foot"><button class="btn" id="reroll" ${r.rerolls > 0 ? '' : 'disabled'}>🎲 다시 뽑기 (${r.rerolls})</button><button class="btn" id="skipB">건너뛰고 동전 20</button></div>`);
    list.forEach((b, i) => $('bc' + i).onclick = () => { takeBlessing(b); closeModal(); G.mode = 'run'; nextRoom(); });
    $('reroll').onclick = () => { if(r.rerolls <= 0) return; r.rerolls--; sfx.click(); show(rollBlessings(n, rich)); };
    $('skipB').onclick = () => { r.coins += 20; closeModal(); G.mode = 'run'; nextRoom(); };
  };
  show(rollBlessings(n, rich));
}
function blessCard(b, i, price){
  const lv = bl(b.id), rar = ['일반', '희귀', '전설'][b.r];
  const desc = b.id === 'heroup' ? `${b.desc}: ${HEROUP_DESC[G.run.hero]}` : b.desc;
  const F = b.fam && FAMILIES[b.fam], fc = F ? famCount(b.fam) : 0, fn = F ? fc + (bl(b.id) ? 0 : 1) : 0, hit = F && !bl(b.id) && (fn === 3 || fn === 5);
  const famHtml = F ? `<span class="fam${hit ? ' hit' : ''}" style="--fc:${F.col}">${F.icon} ${F.name} ${Math.min(fn, 5)}/${fn > 3 ? 5 : 3}${hit ? ` · 세트! ${fn >= 5 ? F.t5 : F.t3}` : ''}</span>` : '';
  return `<button class="bcard r${b.r}" id="bc${i}" ${price && G.run.coins < price ? 'disabled' : ''}><span class="lv">${lv ? `${lv} → ${lv + 1}` : '새로'}</span><span class="ic">${b.icon}</span><span class="rar">${rar}</span><b>${b.name}</b><p>${desc}</p>${famHtml}${price ? `<span class="price">🪙 ${price}</span>` : ''}</button>`;
}
function takeBlessing(b){
  const r = G.run, fBefore = b.fam ? setLv(b.fam) : 0; r.bless[b.id] = (r.bless[b.id] || 0) + 1; r.blessCount++;
  if(b.fam){ const fAfter = setLv(b.fam); if(fAfter > fBefore){ const F = FAMILIES[b.fam]; later(0.3, () => { toast(`${F.icon} ${F.name} 세트 ${fAfter}: ${fAfter >= 5 ? F.t5 : F.t3}`); sfx.legend(); if(P) parts.emit(P.x, 1.4, P.z, { n: 30, color: [parseInt(F.col.slice(1), 16), 0xFFFFFF], speed: 6, up: 3 }); }); unlock('set3'); if(fAfter >= 5) unlock('set5'); } }
  if(b.id === 'hp'){ recompute(); healPlayer(20); }
  if(b.id === 'revive') r.revives++;
  if(b.id === 'shield') P.shieldUp = true;
  recompute();
  if(b.r === 2){ sfx.legend(); unlock('legend'); } else sfx.bless();
  if(r.blessCount >= 15) unlock('bless15');
  UI.blessBar();
}

/* ---------- 갈림길·상점·샘·보물 ---------- */
// 운명의 제단: 다음 보스를 잡을 때까지 저주를 짊어지고, 대신 희귀·전설 축복을 받아요
const CURSES = {
  haste: { icon: '💨', name: '서두르는 해골', desc: '적이 25% 빨라져요' },
  frail: { icon: '🥚', name: '유리 몸', desc: '받는 피해가 30% 늘어요' },
  famine: { icon: '🍂', name: '빈 바구니', desc: '적이 하트를 떨어뜨리지 않아요' },
  swarm: { icon: '🐜', name: '해골 떼', desc: '웨이브마다 해골이 2마리 더 나와요' }
};
const curse = id => !!(G.run && G.run.curse === id);
function openAltar(){
  G.mode = 'pick';
  const ks = Object.keys(CURSES).sort(() => Math.random() - 0.5).slice(0, 2);
  openModal(`<h2>운명의 제단</h2><p class="lead">다음 보스를 쓰러뜨릴 때까지 저주를 짊어지면, 희귀·전설 축복을 골라요.</p><div class="cards">
    ${ks.map((k, i) => `<button class="bcard curse" id="al${i}"><span class="ic">${CURSES[k].icon}</span><b>${CURSES[k].name}</b><p>${CURSES[k].desc}<br><em>보상 · 희귀·전설 축복 고르기</em></p></button>`).join('')}
    <button class="bcard" id="alNo"><span class="ic">🚶</span><b>지나가기</b><p>저주 없이 다음 방으로</p></button></div>`);
  ks.forEach((k, i) => $('al' + i).onclick = () => { const r = G.run; r.curse = k; closeModal(); sfx.legend(); banner(CURSES[k].icon + ' ' + CURSES[k].name, '보스를 쓰러뜨리면 풀려요', 1.6); FX.pillar(P.x, P.z, 1.4, 10, 0x8A6BFF, { dur: 1 }); statAdd('curses'); setTimeout(() => openPick('rare'), 700); });
  $('alNo').onclick = () => { closeModal(); sfx.click(); G.mode = 'run'; nextRoom(); };
}
function openFork(){
  G.mode = 'pick';
  const opts = [
    { id: 'shop', icon: '🛒', name: '떠돌이 상점', desc: '동전으로 축복과 회복을 사요' },
    { id: 'spring', icon: '⛲', name: '별빛 샘', desc: '체력을 모두 채우거나 희귀 이상 축복을 받아요' },
    { id: 'treasure', icon: '🧰', name: '보물 방', desc: '정예 해골을 이기면 큰 상자를 열어요' },
  ];
  if(!G.run.curse && (G.run.diff === 'tower' ? G.run.floor >= 4 : G.run.island >= 1) && Math.random() < 0.6) opts[Math.floor(Math.random() * 3)] = { id: 'altar', icon: '🔮', name: '운명의 제단', desc: '저주를 짊어지고 희귀·전설 축복을 받아요' };
  { const ok = G.run.diff === 'tower' ? G.run.floor >= 2 : G.run.island >= 1, free = [0, 1, 2].filter(i => opts[i].id !== 'altar');
    if(ok && Math.random() < 0.4) opts[free[Math.floor(Math.random() * free.length)]] = { id: 'trial', icon: '⏳', name: '모래시계 시련', desc: `${trialSecs()}초 안에 해골 무리를 모두 쓰러뜨리면 동전·회복·좋은 축복` }; }
  { const free = [0, 1, 2].filter(i => opts[i].id !== 'altar' && opts[i].id !== 'trial');
    if(free.length && Math.random() < 0.3) opts[free[Math.floor(Math.random() * free.length)]] = { id: 'dice', icon: '🎲', name: '점쟁이 해골', desc: '주사위 한 번 · 6이면 희귀 축복, 1이면 체력이 깎여요' }; }
  openModal(`<h2>갈림길</h2><p class="lead">어느 쪽으로 갈까요?</p><div class="cards">${opts.map((o, i) => `<button class="bcard" id="fk${i}"><span class="ic">${o.icon}</span><b>${o.name}</b><p>${o.desc}</p></button>`).join('')}</div>`);
  opts.forEach((o, i) => $('fk' + i).onclick = () => { closeModal(); sfx.click(); if(o.id === 'shop') openShop(); else if(o.id === 'spring') openSpring(); else if(o.id === 'altar') openAltar(); else if(o.id === 'trial') startTrial(); else if(o.id === 'dice') openDice(); else startTreasure(); });
}
function openShop(){
  G.mode = 'pick';
  const r = G.run, mult = 1 + r.island * 0.25;
  const items = rollBlessings(3, false).map(b => ({ b, price: Math.round([55, 95, 160][b.r] * mult) }));
  const draw = () => {
    openModal(`<h2>떠돌이 상점</h2><p class="lead">가진 동전 🪙 <b>${r.coins}</b></p>
      <div class="cards">${items.map((it, i) => it.sold ? `<button class="bcard" disabled><b>팔렸어요</b></button>` : blessCard(it.b, i, it.price)).join('')}
      <button class="bcard" id="bHeal" ${r.coins < Math.round(35 * mult) || P.hp >= P.maxHp ? 'disabled' : ''}><span class="ic">🍖</span><b>든든한 고기</b><p>체력 50% 회복</p><span class="price">🪙 ${Math.round(35 * mult)}</span></button>
      <button class="bcard" id="bMax" ${r.coins < Math.round(70 * mult) ? 'disabled' : ''}><span class="ic">🍯</span><b>별꿀 한 병</b><p>최대 체력 +15</p><span class="price">🪙 ${Math.round(70 * mult)}</span></button></div>
      <div class="foot"><button class="btn primary" id="leave">다음 방으로</button></div>`);
    items.forEach((it, i) => { const el = $('bc' + i); if(el) el.onclick = () => { if(r.coins < it.price) return; r.coins -= it.price; it.sold = true; takeBlessing(it.b); draw(); }; });
    $('bHeal').onclick = () => { const c = Math.round(35 * mult); if(r.coins < c) return; r.coins -= c; healPlayer(Math.round(P.maxHp * 0.5)); sfx.heart(); draw(); };
    $('bMax').onclick = () => { const c = Math.round(70 * mult); if(r.coins < c) return; r.coins -= c; r.bonusHp += 15; recompute(); healPlayer(15); sfx.heart(); draw(); };
    $('leave').onclick = () => { closeModal(); G.mode = 'run'; nextRoom(); };
  };
  draw();
}
function openSpring(){
  G.mode = 'pick';
  openModal(`<h2>별빛 샘</h2><p class="lead">샘물이 반짝여요. 하나를 골라요.</p><div class="cards">
    <button class="bcard" id="sp1"><span class="ic">💧</span><b>모두 회복</b><p>체력을 가득 채워요 (${Math.round(P.hp)}/${P.maxHp})</p></button>
    <button class="bcard r1" id="sp2"><span class="ic">🌠</span><b>소원 빌기</b><p>희귀·전설 축복 중에서 골라요</p></button></div>`);
  $('sp1').onclick = () => { healPlayer(P.maxHp); sfx.heart(); closeModal(); G.mode = 'run'; nextRoom(); };
  $('sp2').onclick = () => { closeModal(); openPick('rare'); };
}
// 점쟁이 해골: 주사위 한 번. 1 체력 -20% / 2·3 동전 / 4·5 축복 하나 / 6 희귀·전설 고르기
const DICE_PIPS = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const diceHtml = n => Array.from({ length: 9 }, (_, i) => `<i class="${DICE_PIPS[n - 1].includes(i) ? 'on' : ''}"></i>`).join('');
function openDice(forced){
  G.mode = 'pick';
  openModal(`<h2>점쟁이 해골</h2><p class="lead">"한 번 굴려 보겠나? 별이 무엇을 정할지…"</p>
    <div class="dice-box"><span class="dice-face" id="dcFace">${diceHtml(5)}</span><p class="dice-odds">1 체력 −20% · 2·3 동전 · 4·5 축복 하나 · 6 희귀·전설 고르기</p></div>
    <div class="foot"><button class="btn primary" id="dcRoll">주사위 굴리기</button><button class="btn" id="dcNo">그냥 지나가기</button></div>`);
  $('dcNo').onclick = () => { closeModal(); sfx.click(); G.mode = 'run'; nextRoom(); };
  $('dcRoll').onclick = () => {
    $('dcRoll').disabled = true; $('dcNo').disabled = true; const r = G.run, n = forced || 1 + Math.floor(Math.random() * 6); let k = 0;
    statAdd('dice');
    const spin = setInterval(() => { const f = $('dcFace'); if(!f){ clearInterval(spin); return; } f.innerHTML = diceHtml(1 + (k++ * 4 + 3) % 6); f.classList.toggle('roll'); sfx.click(); if(k < 9) return; clearInterval(spin);
      f.innerHTML = diceHtml(n); f.classList.add('land', 'n' + n); let msg = '';
      if(n === 1){ const lose = Math.round(P.maxHp * 0.2); P.hp = Math.max(1, P.hp - lose); msg = `저주받은 눈… 체력 −${lose}`; if(UI.redFlash) UI.redFlash(); }
      else if(n <= 3){ const c = Math.round((40 + r.island * 15) * r.stats.greed); r.coins += c; msg = `동전 🪙 +${c}`; sfx.heart(); }
      else if(n <= 5){ const b = rollBlessings(1, true)[0]; if(b){ takeBlessing(b); msg = `${b.icon} ${b.name} 축복을 받았어요`; } else { r.coins += 40; msg = '동전 🪙 +40'; } sfx.legend(); }
      else { unlock('dice6'); msg = '여섯 눈! 희귀·전설 축복을 골라요'; sfx.legend(); }
      $('dcRoll').outerHTML = `<button class="btn primary" id="dcGo">${n === 6 ? '축복 고르기' : '다음 방으로'}</button>`; $('dcNo').remove();
      document.querySelector('.dice-odds').innerHTML = `<b>${n}</b> · ${msg}`;
      $('dcGo').onclick = () => { closeModal(); if(n === 6) openPick('rare'); else { G.mode = 'run'; nextRoom(); } };
    }, 90);
  };
}
// 모래시계 시련: 세 무리를 제한 시간 안에. 실패해도 계속 가지만 보상은 없어요
function trialSecs(){ return 40 + Math.min(4, G.run.island) * 3; }
function startTrial(){
  G.mode = 'run'; roomActive = true; roomCleared = false;
  const isl = curIsland(), n = 4 + Math.min(4, G.run.island), mk = el => Array.from({ length: n }, (_, i) => ({ type: weighted(isl.mix), elite: el && i === 0 }));
  waveQueue = [mk(false), mk(false), mk(true)]; waveCd = 0.8; G.run.wavesTotal = 3;
  const t = trialSecs(); G.run.trial = { t, max: t, shown: 0, failed: false };
  banner('⏳ 모래시계 시련', `${t}초 안에 세 무리를 모두 쓰러뜨려요`, 1.8); sfx.legend();
  FX.pillar(P.x, P.z, 1.2, 8, 0xFFC94A, { dur: 0.8 });
}
function trialChip(html, warn){
  let el = document.getElementById('trialChip');
  if(!html){ if(el) el.remove(); return; }
  if(!el){ el = document.createElement('div'); el.id = 'trialChip'; document.body.appendChild(el); }
  el.innerHTML = html; el.classList.toggle('warn', !!warn);
}
function updateTrial(dt){
  const tr = G.run.trial; if(!tr || tr.failed) return;
  tr.t -= dt; const sec = Math.ceil(Math.max(0, tr.t));
  if(sec !== tr.shown){ tr.shown = sec; trialChip(`<b>⏳ ${sec}</b><span>초 · 남은 무리 ${waveQueue.length + (enemies.some(e => !e.dead) ? 1 : 0)}</span><i style="width:${Math.max(0, tr.t / tr.max * 100)}%"></i>`, sec <= 10); if(sec <= 5 && sec > 0) sfx.click(); }
  if(tr.t <= 0){ tr.failed = true; trialChip(null); banner('모래가 다 떨어졌어요', '보상은 놓쳤지만 남은 해골을 정리하고 계속 가요', 1.8); UI.redFlash && UI.redFlash(); }
}
function startTreasure(){
  G.mode = 'run'; roomActive = true; roomCleared = false;
  const isl = curIsland(); const list = [{ type: 'warrior', elite: true }, { type: weighted(isl.mix), elite: G.run.island >= 2 }];
  for(let i = 0; i < 4 + G.run.island; i++) list.push({ type: weighted(isl.mix), elite: false });
  waveQueue = [list]; waveCd = 0.5; G.run.wavesTotal = 1; G.run.treasure = true;
}

/* ---------- 판 끝 ---------- */
function endRun(win){
  if(G.mode === 'result') return; trialChip(null);
  const r = G.run; G.mode = 'result'; roomActive = false;
  const mins = r.time / 60;
  if(win){
    r.score += 5000 + Math.max(0, Math.round((45 - mins) * 60 * 3));
  }
  if(win && r.diff === 'daily'){
    save.dailyRec = save.dailyRec || { days: 0, last: '', best: {} };
    const D = save.dailyRec, first = D.last !== r.daily; if(first){ D.days++; D.last = r.daily; r.dailyGift = 80; } D.best[r.daily] = Math.max(D.best[r.daily] || 0, r.score);
    const ks = Object.keys(D.best).sort(); while(ks.length > 14) delete D.best[ks.shift()];
    unlock('daily1'); if(D.days >= 7) unlock('daily7'); if(!r.dmgTaken) unlock('dailynohit');
  } else if(win){
    unlock('clear'); unlock('h_' + r.hero); save.cleared.normal = true;
    if(r.diff === 'hard'){ unlock('hard'); save.cleared.hard = true; }
    if(mins < 35) unlock('fast');
    if(!save.unlocked.tower){ save.unlocked.tower = true; }
  }
  const mult = r.diff === 'hard' ? 1.5 : 1; r.score = Math.round(r.score * mult);
  const towerScore = r.diff === 'tower' ? r.floor * 1000 + r.kills * 5 : 0;
  const dust = Math.max(5, Math.round((r.diff === 'tower' ? towerScore : r.score) / 40 * (1 + fg('dust') * 0.1 + bl('dust') * 0.2))) + (r.dailyGift || 0);
  save.dust += dust; save.totalDust += dust; if(save.totalDust >= 2000) unlock('dust2000');
  const prevBest = r.diff === 'tower' ? 0 : save.best.score || 0;
  if(r.diff !== 'tower' && r.diff !== 'daily') save.best.score = Math.max(save.best.score, r.score);
  persist();
  const entries = r.diff === 'daily' ? [{ board: 'daily-' + r.daily, score: r.score, detail: { hero: r.hero, win, time: Math.round(r.time) } }]
    : r.diff === 'tower'
    ? [{ board: 'tower', score: towerScore, detail: { floor: r.floor, hero: r.hero, kills: r.kills } }]
    : [{ board: 'score', score: r.score, detail: { hero: r.hero, diff: r.diff, island: r.island + 1, room: r.room + 1, win, time: Math.round(r.time) } },
       { board: 'week-' + (window.GameRank ? GameRank.weekKey() : ''), score: r.score, detail: { hero: r.hero, diff: r.diff, win } }];
  UI.result({ win, r, dust, entries, towerScore, prevBest });
}
export function quitToCamp(){ trialChip(null); closeModal(); G.mode = 'camp'; clearWorld(true); UI.showHud(false); enterCamp(); }

function clearWorld(all){
  enemies.forEach(e => { E.scene.remove(e.ch.obj); rbClear(e); wispClear(e); rollerClear(e); nooseClear(e); goadClear(e); hexClear(e); shackleClear(e); wardenClear(e); truceClear(e); gorgonClear(e); beckonClear(e); cymbalClear(e); gauntletClear(e); shadeClear(e); circlerClear(e); signpostClear(e); peekerClear(e); hungryClear(e); tideClear(e); braveClear(e); huddleClear(e); ferryClear(e); vaneClear(e); bullClear(e); }); enemies = [];
  projs.forEach(p => E.scene.remove(p.mesh)); projs = [];
  hazards.forEach(h => E.scene.remove(h.mesh)); hazards = [];
  pickups.forEach(p => E.scene.remove(p.mesh)); pickups = [];
  lines.forEach(l => E.scene.remove(l.ln)); lines = [];
  timers = []; bossRef = null; camFocus = null; UI.boss(null); UI.cine && UI.cine(false);
  if(portal){ E.scene.remove(portal.g); portal = null; }
  tele && tele.clear(); parts && parts.clear(); floaters && floaters.clear(); FX.clearFx();
  if(ambient){ ambient.dispose(); ambient = null; }
  if(arena){ E.scene.remove(arena.group); arena.group.traverse(o => { if(o.isInstancedMesh) o.dispose(); }); arena = null; }
  campChars.forEach(c => E.scene.remove(c.obj)); campChars = [];
  if(all){
    if(P){ E.scene.remove(P.ch.obj); P = null; }
    orbiters.forEach(o => E.scene.remove(o.m)); orbiters = [];
    if(spirit){ E.scene.remove(spirit.m); spirit = null; }
  }
}

/* ---------- 캠프 ---------- */
let campFire = null, campT = 0;
export function enterCamp(){
  G.mode = 'camp'; clearWorld(true);
  arena = buildArena(ISLANDS[0], 'camp', 4242); ambient = new FX.Ambient('meadow', 10);
  // 텐트·모닥불
  const tent = E.props.tent.clone(true); tent.scale.setScalar(7); tent.position.set(-1.5, 0, -5.5); tent.rotation.y = 0.4; arena.group.add(tent);
  const logs = E.props.resource_lumber.clone(true); logs.scale.setScalar(4); logs.position.set(0, 0, 0); arena.group.add(logs);
  const flag = E.props.flag_blue.clone(true); flag.scale.setScalar(8); flag.position.set(3.5, 0, -5); arena.group.add(flag);
  const barrel = E.props.barrel.clone(true); barrel.scale.setScalar(7); barrel.position.set(4.5, 0, -2.5); arena.group.add(barrel);
  const crate = E.props.crate_A_big.clone(true); crate.scale.setScalar(7); crate.position.set(5.4, 0, -1.2); crate.rotation.y = 0.5; arena.group.add(crate);
  campFire = { x: 0, z: 0 };
  const light = new THREE.PointLight(0xFFA040, 18, 9, 1.6); light.position.set(0, 1.2, 0); arena.group.add(light); campFire.light = light;
  buildCampHeroes(); UI.camp(); playMusic(5);
}
const CAMP_SPOTS = { knight: [-2.6, 1.6, 2.2], barbarian: [2.7, 1.4, -2.1], mage: [-2.2, -2.2, 0.8], rogue: [2.4, -2.3, -0.8], hunter: [0.2, -3.4, 0] };
export function buildCampHeroes(){
  campChars.forEach(c => E.scene.remove(c.obj)); campChars = [];
  for(const id of HERO_ORDER){
    const h = HEROES[id], own = !!save.heroes[id], sel = save.hero === id;
    const ch = makeCharacter(h.model, { hide: h.hide || [], tint: own ? h.tint || null : 0x8A8F9C });
    const sp = CAMP_SPOTS[id];
    if(sel){ ch.obj.position.set(0, 0, 3.4); ch.obj.rotation.y = 0; play(ch, 'Idle'); ch.sel = true; }
    else { ch.obj.position.set(sp[0], 0, sp[1]); ch.obj.rotation.y = Math.atan2(-sp[0], -sp[1]); play(ch, own ? 'Sit_Floor_Idle' : 'Idle', { speed: 0.6 + Math.random() * 0.3 }); }
    ch.id = id; E.scene.add(ch.obj); campChars.push(ch);
  }
}
export function cheerSelected(){ const c = campChars.find(c => c.sel); if(c){ play(c, 'Cheer', { loop: false, restart: true }); later(clipLen('Cheer'), () => play(c, 'Idle')); } }
function updateCamp(dt){
  campT += dt;
  campChars.forEach(c => c.mixer.update(dt));
  if(campFire){ campFire.light.intensity = 16 + Math.sin(campT * 12) * 2 + Math.random() * 2; if(Math.random() < 0.7) parts.emit((Math.random() - 0.5) * 0.6, 0.5, (Math.random() - 0.5) * 0.6, { n: 1, color: [0xFF8A2B, 0xFFD23F, 0xFF5A1F], speed: 0.3, up: 1.6, life: 0.8, grav: -2.5, size: 1.6 }); }
  const wide = window.innerWidth > 640;
  const a = Math.sin(campT * 0.15) * 0.18;
  // 넓은 화면: 왼쪽 판을 피해 오른쪽에 모닥불이 오게
  if(E.portrait){ E.camera.position.set(Math.sin(a) * 21, 12.5, 2 + Math.cos(a) * 21); E.camera.lookAt(0, -4.5, 2); }
  else { const lookX = wide ? -3.6 : 0, lookZ = 0.6, dist = 13; E.camera.position.set(lookX + Math.sin(a) * dist, 6.8, lookZ + Math.cos(a) * dist); E.camera.lookAt(lookX, 1.0, lookZ); }
  E.sun.position.set(-12, 26, 14); E.sun.target.position.set(0, 0, 0);
}

/* ---------- 카메라·메인 루프 ---------- */
function updateCamera(dt){
  let zoom = (E.portrait ? 1.45 : 1) * (bossRef ? 1.12 : 1), tx = P.x, tz = P.z;
  if(camFocus){ camFocus.t -= dt / Math.max(0.35, slowmo > 0 ? 0.35 : 1); tx = camFocus.x; tz = camFocus.z; E.camZoomK = lerp(E.camZoomK || 1, camFocus.zoom, 1 - Math.pow(0.02, dt)); if(camFocus.t <= 0) camFocus = null; }
  else E.camZoomK = lerp(E.camZoomK || 1, 1, 1 - Math.pow(0.05, dt));
  zoom *= E.camZoomK;
  E.camTarget.x = lerp(E.camTarget.x, tx, 1 - Math.pow(0.002, dt)); E.camTarget.z = lerp(E.camTarget.z, tz, 1 - Math.pow(0.002, dt));
  const sh = E.camShake; E.camShake = Math.max(0, E.camShake - dt * 1.8);
  const sx = (Math.random() - 0.5) * sh * 0.8, sy = (Math.random() - 0.5) * sh * 0.8;
  E.camera.position.set(E.camTarget.x + sx, 21 * zoom + sy, E.camTarget.z + 15 * zoom);
  E.camera.lookAt(E.camTarget.x + sx * 0.5, 0.8, E.camTarget.z + 0.6);
  E.sun.position.set(E.camTarget.x - 12, 26, E.camTarget.z + 14); E.sun.target.position.set(E.camTarget.x, 0, E.camTarget.z);
}
function loop(){
  requestAnimationFrame(loop);
  let dt = Math.min(0.05, clock.getDelta());
  if(window.AutoQ) AutoQ.frame('starshard', dt * 1000, cap => { E.renderer.setPixelRatio(Math.min(cap, E.low ? 1.5 : 2, window.devicePixelRatio || 1)); resize(); });
  if(G.mode === 'camp'){ updateCamp(dt); parts.update(dt); FX.updateFx(dt); if(ambient) ambient.update(dt); updateTimers(dt); E.renderer.render(E.scene, E.camera); return; }
  if(G.mode === 'loading' || !P){ E.renderer.render(E.scene, E.camera); return; }
  if(G.mode === 'pause' || G.mode === 'pick' || G.mode === 'result'){
    if(G.mode === 'result' || G.mode === 'pick'){ P.ch.mixer.update(dt); }
    E.renderer.render(E.scene, E.camera); return;
  }
  if(hitstop > 0){ hitstop -= dt; dt *= 0.08; }
  if(slowmo > 0){ slowmo -= dt; dt *= 0.35; }
  elapsed += dt; G.run.time += dt;
  updatePlayer(dt); updateEnemies(dt); updateProjs(dt); updateHazards(dt); updatePickups(dt); updateOrbit(dt); updateLines(dt); FX.updateFx(dt); updateTimers(dt); updatePortal(dt); updateRoom(dt);
  if(bossRef && bossRef.hp <= 0 && !bossRef.dead) killBoss(bossRef);
  enemies.forEach(e => { if(e.boss && e.hp <= 0 && !e.dead) killBoss(e); });
  tele.update(dt); parts.update(dt); floaters.update(dt); if(ambient) ambient.update(dt, P.x, P.z);
  if(arena) arena.decor.forEach(d => { if(d.cloud && d.obj){ d.a += dt * 0.01; d.obj.position.x = Math.cos(d.a) * d.d; d.obj.position.z = Math.sin(d.a) * d.d; } });
  updateCamera(dt);
  UI.hud(P, G.run, bossRef);
  E.renderer.render(E.scene, E.camera);
}

/* ---------- 입력 연결 ---------- */
function bindInput(){
  addEventListener('keydown', e => {
    if(e.repeat && ['Space', 'KeyK', 'KeyL', 'KeyE', 'KeyJ', 'KeyZ', 'Enter', 'KeyQ', 'KeyI'].includes(e.code)) return;
    input.keys.add(e.code);
    if(G.mode === 'run'){
      // 키보드로 싸우면 마우스 조준을 끄고 이동 방향·가까운 적 쪽을 봐요
      if(['KeyJ', 'KeyZ', 'Enter', 'KeyL', 'KeyE', 'KeyX', 'KeyQ', 'KeyI', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && !input.mouseHeld) input.mouseAim = false;
      if(e.code === 'KeyJ' || e.code === 'KeyZ' || e.code === 'Enter'){ input.atk = true; input.atkPress = true; }
      if(e.code === 'KeyQ' || e.code === 'KeyI') input.ult = true;
      if(e.code === 'Space' || e.code === 'KeyK' || e.code === 'ShiftLeft') { input.dodge = true; e.preventDefault(); }
      if(e.code === 'KeyL' || e.code === 'KeyE' || e.code === 'KeyX') input.skill = true;
      if(e.code === 'Escape' || e.code === 'KeyP') UI.pause();
      if(e.code.startsWith('Arrow')) e.preventDefault();
    } else if(G.mode === 'pause' && (e.code === 'Escape' || e.code === 'KeyP')) UI.resume();
  });
  addEventListener('keyup', e => { input.keys.delete(e.code); if((e.code === 'KeyJ' || e.code === 'KeyZ' || e.code === 'Enter') && input.atk){ input.atk = false; input.atkRelease = true; } });
  addEventListener('blur', () => { input.keys.clear(); input.atk = false; if(G.mode === 'run') UI.pause(); });
  document.addEventListener('visibilitychange', () => { if(document.hidden && G.mode === 'run') UI.pause(); });
  const cv = $('cv');
  cv.addEventListener('mousedown', e => { if(input.touch) return; initAudio(); if(G.mode !== 'run') return; if(e.button === 0){ input.atk = true; input.atkPress = true; } if(e.button === 2) input.skill = true; input.mouseAim = true; input.mouseHeld = true; });
  addEventListener('mouseup', e => { input.mouseHeld = false; if(e.button === 0 && input.atk){ input.atk = false; input.atkRelease = true; } });
  cv.addEventListener('mousemove', e => { if(input.mouse && Math.hypot(e.clientX - input.mouse.x, e.clientY - input.mouse.y) > 40 && G.mode === 'run' && !input.touch) input.mouseAim = true; input.mouse = { x: e.clientX, y: e.clientY }; });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  // 터치: 움직이는 막대
  const zone = $('stickZone'), stick = $('stick'), knob = $('stickKnob');
  let sid = null, ox = 0, oy = 0;
  const home = () => { stick.style.left = ''; stick.style.top = ''; stick.style.bottom = ''; knob.style.transform = ''; };
  zone.addEventListener('pointerdown', e => { initAudio(); sid = e.pointerId; zone.setPointerCapture(sid); const r = zone.getBoundingClientRect(); ox = e.clientX; oy = e.clientY; stick.style.left = (e.clientX - r.left - 60) + 'px'; stick.style.top = (e.clientY - r.top - 60) + 'px'; stick.style.bottom = 'auto'; input.stick.on = true; input.stick.x = 0; input.stick.z = 0; });
  zone.addEventListener('pointermove', e => { if(e.pointerId !== sid) return; let dx = e.clientX - ox, dy = e.clientY - oy; const l = Math.hypot(dx, dy), m = 50; if(l > m){ dx *= m / l; dy *= m / l; } knob.style.transform = `translate(${dx}px,${dy}px)`; input.stick.x = dx / m; input.stick.z = dy / m; });
  const up = e => { if(e.pointerId !== sid) return; sid = null; input.stick.on = false; input.stick.x = input.stick.z = 0; home(); };
  zone.addEventListener('pointerup', up); zone.addEventListener('pointercancel', up);
  const hold = (el, on, off) => { el.addEventListener('pointerdown', e => { e.preventDefault(); initAudio(); on(); }); if(off){ el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off); } };
  hold($('tAtk'), () => { input.atk = true; input.atkPress = true; }, () => { if(input.atk){ input.atk = false; input.atkRelease = true; } });
  hold($('tDodge'), () => input.dodge = true);
  hold($('tUlt'), () => input.ult = true);
  // 기술: 짧게 누르면 자동 조준, 누른 채 끌면 바닥에 조준 표시 → 손을 떼면 그쪽으로
  const sk = $('tSkill'); let kid = null, kx = 0, ky = 0, tipShown = 0;
  sk.addEventListener('pointerdown', e => { e.preventDefault(); initAudio(); kid = e.pointerId; sk.setPointerCapture(kid); kx = e.clientX; ky = e.clientY; Object.assign(input.aim, { on: true, dx: 0, dz: 0, len: 0 }); sk.classList.add('aiming');
    if(tipShown < 3 && P && P.hero.id !== 'barbarian'){ tipShown++; $('aimTip').hidden = false; setTimeout(() => $('aimTip').hidden = true, 1600); } });
  sk.addEventListener('pointermove', e => { if(e.pointerId !== kid) return; const dx = e.clientX - kx, dy = e.clientY - ky; input.aim.dx = dx; input.aim.dz = dy; input.aim.len = Math.hypot(dx, dy); });
  const skUp = e => { if(e.pointerId !== kid) return; kid = null; sk.classList.remove('aiming'); const a = input.aim;
    if(e.type === 'pointerup'){ if(a.len > 14) input.skillAim = { ang: Math.atan2(a.dx, a.dz), d: aimDist(a.len) }; input.skill = true; }
    a.on = false; a.len = 0; };
  sk.addEventListener('pointerup', skUp); sk.addEventListener('pointercancel', skUp);
  $('pauseBtn').onclick = () => UI.pause();
}

/* ---------- 시작 ---------- */
async function boot(){
  const low = save.settings.low ?? (isTouch && Math.min(screen.width, screen.height) < 500);
  initRenderer($('cv'), low);
  parts = new Particles(low ? 400 : 800); tele = new Telegraphs(); floaters = new Floaters($('floaters'));
  $('loadTip').textContent = pick(TIPS);
  try{ await loadAssets(k => { $('loadBar').style.width = Math.round(k * 100) + '%'; }); }
  catch(err){ $('loadTip').textContent = '자료를 불러오지 못했어요. 새로 고침해 주세요. (' + (err.message || err) + ')'; return; }
  setMusic(save.settings.music); setSfx(save.settings.sfx);
  bindInput();
  if(window.GameRank){ const res = await GameRank.init('starshard').catch(() => null); if(res && res.rank) toast(`랭킹에 올렸어요. 지금 ${res.rank}위예요`); else if(res && res.error) toast(res.error); }
  $('loading').hidden = true;
  enterCamp();
  loop();
  // 영웅 넷 모으기
  if(HERO_ORDER.every(h => save.heroes[h])) unlock('allhero');
}
G.startRun = startRun; G.dailyDef = dailyDef; G.skipTut = skipTut; G.quitToCamp = quitToCamp; G.enterCamp = enterCamp; G.buildCampHeroes = buildCampHeroes; G.cheer = cheerSelected; G.unlock = unlock; G.statAdd = statAdd; G.input = input;
G.recompute = () => recompute();
G.debug = { get info(){ const r = E.renderer.info; return { calls: r.render.calls, tris: r.render.triangles, geos: r.memory.geometries, tex: r.memory.textures }; }, get st(){ return { roomActive, roomCleared, wq: waveQueue.length, waveCd, portal: !!portal, timers: timers.length }; }, get P(){ return P; }, get enemies(){ return enemies; }, get pickups(){ return pickups; }, get arena(){ return arena; }, killAll(){ enemies.forEach(e => { if(!e.boss) killEnemy(e); else e.hp = 0; }); waveQueue = []; }, skip(n){ for(let i = 0; i < n; i++){ G.run.room++; if(G.run.room >= 5){ G.run.room = 0; G.run.island++; } } loadRoom(); }, god(){ P.maxHp = 99999; P.hp = 99999; } };
window.__G = G; Object.defineProperty(window, '__P', { get: () => P }); window.__dbg = { get arenaR(){ return arena ? arena.R : 0; }, tideIn, smallOne, huddleMate, ferrySide, vaneOn, bullIn, get hazards(){ return hazards; }, hurtPlayer, dropPickup, startDodge, openDice, openAltar, openFork, startTrial, get roomActive(){ return roomActive; }, aimDir, moveVec, loadRoom, damageEnemy, hurtPlayer, spawnEnemy, get enemies(){ return enemies; }, input, openPick, takeBlessing, setLv, get orbiters(){ return orbiters; }, get projs(){ return projs; }, get arena(){ return arena; } };
boot();
