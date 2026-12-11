// 모서리 전술기: 화면 흐름(제목 → 편성 → 전투 → 결과)과 전투 연출
import { E, THREE, initRenderer, loadAssets, makeUnit, play, clipLen, flash, unflash, buildBoard, hexPos, hexY, clearMarks as clearMarksE, markHex, setSurf, poolLight, freeLight, setTollMarks, setVines, setHarvestWarn, setEchoes, setSongWarn, setStalls, setFestWarn, addCarryLantern, setMirages, setGlareWarn, setIce, setAuroraWarn, setScopes, setMeteorWarn, setDreamLamps, setDreamWarnZ, setPools, setLakeWarn, setFlies, setDials, setCorals, setBelts, setFalls, setKnolls, setOrgels, setTramps, setUmbs, setRainWarn, setSaws, setBalloons, setGolds, setBreathWarn, setCandies, setRushWarn, setUnitSugar, setBees, setUnitPollen, setDominos, setSprings, setUnitChill, setSands, setMortars, setSheep, setSheepAim, setPots, setTops, setTopAim, setRipples, setRippleWarn, setSoaps, setSoapAim, setGustWarn, gustLeavesFx, setTeas, setDrags, dragDashFx, setDragAim, setSleds, setSledAim, setFishes, setFishAim, setSakuras, setMelons, setMelonAim, setBaks, setBakAim, setGams, setMails, setMailAim, setPats, setPatAim, setYeons, setYeonAim, setCans, setCanAim, setBmClouds, setBmAim, setSwings, setSwingAim, setNests, setNestAim, setDrums, setDrumAim, setCircles, setCircleAim, setMums, setMumAim, setKimjangs, setKimjangAim, setPiles, setPileAim, setRoasts, setRoastAim, setDesks, setDeskAim, setSculpts, setSculptAim, setGates, setGateAim, setThaws, setThawAim, setBurrows, setBurrowAim, setHalves, setHalfAim, setPipes, setPipeAim, setSprouts, setSproutAim, setIpaes, setIpaeAim, setMills, setMillAim, setReaps, setReapAim, setSunflowers, setSunflowerAim, setEaves, setEaveAim, setBenches, setBenchAim, setCrickets, setCricketAim, setCoils, setCoilAim, setGrapes, setGrapeAim, setMemils, setMemilAim, setSakAim, updateSurf, updateCamera, pickHex, toScreen, S, updateGlints, updateBoardLife, setTele, clearTele, setStars, bossDeco, setVents, setVentHot, setClouds, setCloudWarn, setTimes, setTimeWarn, setBeams, setBeamWarn, setBeamAim, setChains, pullChains, clearChains, setMirrors, setMirrorWarn, setEmbers, setFlags, setDawn, setBooks, setGears, setDreams, addSleepZ, setAnchors, setPaints, setPaintWarn, setUnitDye, PAINT_COL, setFruits, setFruitWarn, fruitPos, setAnvils, setForgeWarn, setFlowers, setMoonWarn, setCranes, setCraneWarn, setTrainWarn, trainMesh, setSpouts, setSpoutWarn, setWall, clearWalls, setSnow, setCrystals, setDrip, updateTele } from './engine.js';
import { hideWorld } from './world.js';
import { porImg, icoImg, stepWorld, save, persist, openWorld, openTeam, initMeta, stepPreview, gearVisual, battleMods, afterBattle, rankEntries, achToast, toast as mtoast } from './meta.js';
import { TIERS, itemName, itemLines, branchPicked, branchOpts, BR_TIERS, STAR_COL } from './gear.js';
import { Battle } from './battle.js';
import { HEROES, ENEMIES, SKILLS, MAPS, CRESTS, STATUS, DUOS, rangeText, colName } from './data.js';
import { key, dist } from './hex.js';
import * as FX from './fx.js';
import { initAudio, sfx, playMusic } from './audio.js';

const $ = id => document.getElementById(id);
const REC = /rec=1/.test(location.search);

/* ---------- 시간: 화면 연출은 모두 이 시계로 움직여요(녹화 때 한 장씩 넘기기 위해) ---------- */
let NOW = 0; const timers = [];
const wait = s => new Promise(res => timers.push({ at: NOW + s, res }));
const tweens = [];
function tween(dur, fn){ return new Promise(res => tweens.push({ t: 0, dur, fn, res })); }
// 화면 번쩍: 짧게 하얗게 덮었다 사라져요(가상 시계로 움직여 녹화에도 맞아요)
let _sfl = null;
// 별시계 관리인 '바늘 낙하': 세 갈래 줄마다 거대한 시계 바늘이 하늘에서 떨어져 꽂혀요
async function clockNeedles(bv, hexes){ const o = bv.ch.obj.position; const best = {};
  for(const h of hexes){ const p = P3(h.q, h.r); const a = Math.atan2(p.z - o.z, p.x - o.x); const k = Math.round(a / (Math.PI / 3)); const d = Math.hypot(p.x - o.x, p.z - o.z); if(!best[k] || d > best[k].d) best[k] = { d, p, a }; }
  const list = Object.values(best).sort((a, b) => b.d - a.d).slice(0, 3); const dk = new THREE.MeshStandardMaterial({ color: 0x1a1a3a, metalness: 0.6, roughness: 0.3 }); const gd = new THREE.MeshStandardMaterial({ color: 0xe8c060, metalness: 0.8, roughness: 0.25, emissive: 0x6a4a10, emissiveIntensity: 0.6 });
  const ns = list.map(b => { const n = new THREE.Group(); const L = b.d; const shaft = new THREE.Mesh(new THREE.BoxGeometry(L, 0.18, 0.5), dk); shaft.position.x = L / 2; n.add(shaft); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.2, 4), gd); tip.rotation.z = -Math.PI / 2; tip.position.x = L + 0.5; n.add(tip); const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 12), gd); n.add(hub); const orn = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.08, 6, 12), gd); orn.position.x = L * 0.35; orn.rotation.x = Math.PI / 2; n.add(orn);
    n.position.set(o.x, o.y + 0.5, o.z); n.rotation.y = -b.a; E.scene.add(n); return { n, b }; });
  sfx.tick(); await tween(0.45, k => { for(const { n } of ns){ n.position.y = o.y + 0.5 + (1 - k) * 7; n.rotation.z = (1 - k) * 1.1; } });
  E.shake = 1.0; sfx.rockfall(); screenFlash('#d8c8ff', 0.4, 0.3); for(const { b } of ns){ FX.shards(b.p.x, b.p.y + 0.4, b.p.z, 0xe8c060, 12, 0.8); FX.shock(b.p.x, b.p.z, 1.6, 0xb8a0ff); }
  tween(0.8, k => { for(const { n } of ns){ n.position.y = o.y + 0.5 - k * 0.6; n.traverse(c => { if(c.material){ c.material.transparent = true; c.material.opacity = 1 - k; } }); } }).then(() => { for(const { n } of ns) E.scene.remove(n); dk.dispose(); gd.dispose(); }); }
// 깨어난 하늘지기 2단계: 하늘에서 지그재그 번개가 길을 따라 차례로 내리꽂혀요
function boltMesh(a, b, jag, w, col){ const pts = [a.clone()]; const n = 7; for(let i = 1; i < n; i++){ const p = a.clone().lerp(b, i / n); p.x += (Math.random() - 0.5) * jag; p.z += (Math.random() - 0.5) * jag; pts.push(p); } pts.push(b.clone());
  const path = new THREE.CurvePath(); for(let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1])); const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.TubeGeometry(path, 40, w, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, toneMapped: false })));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(path, 40, w * 3.5, 5), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.45, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending }))); return g; }
async function skyBolt(bv, hexes){ if(!hexes.length) return; const o = bv.ch.obj.position; const ps = hexes.map(h => P3(h.q, h.r)).sort((a, b) => Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z)); const col = 0xffd860; const objs = [];
  screenFlash('#fff6c8', 0.3, 0.25); const chain = [o.clone().setY(o.y + 2.5), ...ps.map(p => p.clone().setY(p.y + 0.5))]; for(let i = 0; i < chain.length - 1; i++){ const m = boltMesh(chain[i], chain[i + 1], 0.5, 0.04, col); E.scene.add(m); objs.push(m); }
  for(let i = 0; i < ps.length; i++){ const p = ps[i]; setTimeout(() => { if(i % 2 === 0){ const m = boltMesh(new THREE.Vector3(p.x + (Math.random() - 0.5) * 2, p.y + 9, p.z + (Math.random() - 0.5) * 2), p.clone().setY(p.y + 0.1), 0.8, 0.04, col); E.scene.add(m); objs.push(m); } FX.burst(p.x, p.y + 0.4, p.z, col, 2.2, 0.25); FX.shock(p.x, p.z, 1.3, col); FX.shards(p.x, p.y + 0.3, p.z, 0xfff0a0, 6, 0.5); if(i % 3 === 0) sfx.heavy(); }, i * 55); }
  await wait(0.12 + ps.length * 0.055); E.shake = 1.0; screenFlash('#fff0a0', 0.5, 0.35);
  tween(0.5, k => { for(const g of objs) g.traverse(c => { if(c.material) c.material.opacity = (c.material.blending === THREE.AdditiveBlending ? 0.45 : 1) * (1 - k) * (Math.random() < 0.2 ? 0.3 : 1); }); }).then(() => { for(const g of objs){ E.scene.remove(g); g.traverse(c => { if(c.geometry){ c.geometry.dispose(); c.material.dispose(); } }); } }); }
// 꿈 삼키는 자 2단계: 초승달 물결이 솟아올라 덮쳐요
async function crescentWave(bv, hexes){ if(!hexes.length) return; const o = bv.ch.obj.position; const ps = hexes.map(h => P3(h.q, h.r)); const cx = ps.reduce((a, p) => a + p.x, 0) / ps.length, cz = ps.reduce((a, p) => a + p.z, 0) / ps.length;
  const mat = new THREE.MeshStandardMaterial({ color: 0x6aa8ff, emissive: 0x2a5ab8, emissiveIntensity: 0.9, roughness: 0.1, transparent: true, opacity: 0.85, flatShading: true, side: THREE.DoubleSide });
  const geo = new THREE.TorusGeometry(1.1, 0.42, 8, 18, Math.PI * 1.1); const ws = ps.map(p => { const m = new THREE.Mesh(geo, mat); const a = Math.atan2(p.z - o.z, p.x - o.x); m.position.set(p.x - Math.cos(a) * 1.6, p.y - 1.4, p.z - Math.sin(a) * 1.6); m.rotation.set(0, -a + Math.PI / 2, 0); m.userData = { a, p }; E.scene.add(m); return m; });
  const moon = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.32, 8, 24, Math.PI * 1.2), new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0, toneMapped: false })); moon.position.set(cx, 8, cz); moon.rotation.z = -0.6; E.scene.add(moon);
  sfx.wave ? sfx.wave() : sfx.warn(); await tween(0.55, k => { moon.material.opacity = k; moon.position.y = 8 - k * 1.5; for(const m of ws){ const u = m.userData; m.position.y = u.p.y - 1.4 + k * 2.4; m.scale.setScalar(0.6 + k * 0.5); } });
  await tween(0.35, k => { for(const m of ws){ const u = m.userData; m.position.x = u.p.x - Math.cos(u.a) * 1.6 * (1 - k); m.position.z = u.p.z - Math.sin(u.a) * 1.6 * (1 - k); m.position.y = u.p.y + 1.0 - k * 1.3; m.rotation.x = k * 1.3; } });
  E.shake = 1.0; screenFlash('#bfe0ff', 0.45, 0.35); for(const p of ps){ FX.shards(p.x, p.y + 0.3, p.z, 0xcfe8ff, 10, 0.7); FX.shock(p.x, p.z, 1.5, 0x7ab0ff); FX.burst(p.x, p.y + 0.4, p.z, 0xe8f4ff, 2, 0.35); }
  tween(0.6, k => { mat.opacity = 0.85 * (1 - k); moon.material.opacity = 1 - k; for(const m of ws) m.scale.y = Math.max(0.05, 1.1 - k); }).then(() => { for(const m of ws) E.scene.remove(m); E.scene.remove(moon); geo.dispose(); mat.dispose(); moon.geometry.dispose(); moon.material.dispose(); }); }
// 뒤집힌 고목왕 2단계: 땅을 가르며 뾰족한 뿌리가 줄지어 솟아올라요
async function rootsRise(bv, hexes){ if(!hexes.length) return; const o = bv.ch.obj.position; const ps = hexes.map(h => P3(h.q, h.r)).sort((a, b) => Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z)); const mat = new THREE.MeshStandardMaterial({ color: 0x6a4a32, roughness: 0.9, flatShading: true }); const tipM = new THREE.MeshStandardMaterial({ color: 0x8ad05a, emissive: 0x3a7a1a, emissiveIntensity: 0.6, flatShading: true }); const objs = [];
  sfx.rumble(); E.shake = 0.5;
  ps.forEach((p, i) => { const g = new THREE.Group(); g.position.set(p.x, p.y - 1.6, p.z); for(let k = 0; k < 3; k++){ const h = 1.2 + Math.random() * 0.9; const r = new THREE.Mesh(new THREE.ConeGeometry(0.16 + Math.random() * 0.08, h, 5), mat); const a = k * 2.1 + Math.random(); r.position.set(Math.cos(a) * 0.25, h / 2, Math.sin(a) * 0.25); r.rotation.set((Math.random() - 0.5) * 0.5, 0, (Math.random() - 0.5) * 0.5); g.add(r); const tp = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.25, 4), tipM); tp.position.set(r.position.x, h + 0.05, r.position.z); g.add(tp); } g.userData = { d: i * 0.03, p }; E.scene.add(g); objs.push(g); });
  await tween(0.5, k => { for(const g of objs){ const u = g.userData; const kk = Math.min(1, Math.max(0, (k - u.d) / 0.3)); g.position.y = u.p.y - 1.6 + 1.6 * (1 - Math.pow(1 - kk, 3)); } });
  E.shake = 1.0; screenFlash('#e8ffd0', 0.35, 0.3); sfx.heavy(); for(const g of objs){ const p = g.userData.p; FX.shards(p.x, p.y + 0.3, p.z, 0x8a6a4a, 8, 0.6); FX.shock(p.x, p.z, 1.2, 0x8ad05a); }
  await wait(0.25); tween(0.5, k => { for(const g of objs) g.position.y = g.userData.p.y - 1.6 * k; }).then(() => { for(const g of objs){ E.scene.remove(g); g.traverse(c => { if(c.geometry) c.geometry.dispose(); }); } mat.dispose(); tipM.dispose(); }); }
// 달꽃 여왕 2단계: 고리 모양으로 꽃잎 폭풍이 몰아쳐요
async function petalStorm(bv, hexes){ if(!hexes.length) return; sfx.bloom(); screenFlash('#e8e0ff', 0.25, 0.25);
  for(const h of hexes){ const p = P3(h.q, h.r); pageFlurry(p.x, p.y + 1.6, p.z, 5, [0xe8ecff, 0xc8b8ff, 0xfff4f8][(h.q + h.r + 9) % 3], null, 0.6); }
  await wait(0.35); E.shake = 0.8; sfx.heavy(); for(const h of hexes){ const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 1.1, 0xc8b8ff); } await wait(0.2); }
// 구름 폭군 2단계: 하늘에서 거대한 고래 꼬리가 부채꼴로 내려쳐요
// 잔상 베기: 예고 칸마다 금빛 시계 바늘 잔상이 거꾸로 돌며 베어요
// 별 낫질: 왕 앞에 거대한 금빛 낫 날이 부채꼴로 쓸고 지나가요
// 도깨비불 유혹: 늪지기 둘레에서 푸른 도깨비불이 떠올라 예고 칸마다 날아가 터져요
async function wispLure(bv, hexes){ if(!hexes.length) return; sfx.dreamtide(); screenFlash('#d8ffc8', 0.3, 0.35); const o = bv.ch.obj.position; FX.pillar(o.x, o.z, 0.6, 6, 0x9aff8a, { dur: 0.6 }); await wait(0.2); const all = [];
  for(const [i, h] of hexes.entries()){ const p = P3(h.q, h.r); const w = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x9aff8a : 0xd8ff6a, toneMapped: false })); const from = new THREE.Vector3(o.x + Math.cos(i) * 0.8, o.y + 2.4, o.z + Math.sin(i) * 0.8); w.position.copy(from); E.scene.add(w);
    all.push(wait(i * 0.03).then(() => tween(0.42, k => { w.position.set(from.x + (p.x - from.x) * k, from.y + (p.y + 0.4 - from.y) * k + Math.sin(k * Math.PI) * 1.6, from.z + (p.z - from.z) * k); if(k >= 1){ E.scene.remove(w); w.geometry.dispose(); FX.shock(p.x, p.z, S * 0.95, 0x9aff8a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xd8ff8a, 1.4, 0.4); } }))); }
  await Promise.all(all); E.shake = Math.max(E.shake, 0.5); sfx.heavy(); await wait(0.25); }
// 떠돌이 나귀 장수의 뒷발질: 예고 칸마다 흙먼지와 발굽 자국
async function donkeyKick(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.6); screenFlash('#8a6a4a', 0.35, 0.3);
  await Promise.all(hexes.map((h, i) => wait((i % 9) * 0.04).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0x8a6a4a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.5, p.z, 0xc8b898, 1.5, 0.45); FX.shards(p.x, p.y + 0.8, p.z, 0xf8f6ee, 8, 0.5); })));
  await wait(0.3); }
// 신 포도 여우의 덮치기: 예고 칸마다 주황 발톱 자국
async function foxPounce(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.55); screenFlash('#d8742a', 0.35, 0.3);
  await Promise.all(hexes.map((h, i) => wait((i % 9) * 0.04).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0xd8742a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0x8a4aa8, 1.4, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0xf8b86a, 8, 0.5); })));
  await wait(0.3); }
// 모기 여왕의 침 세례: 예고 칸마다 붉은 침 반짝
async function stingRain(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.5); screenFlash('#d84a5a', 0.35, 0.3);
  await Promise.all(hexes.map((h, i) => wait((i % 9) * 0.04).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0xd84a5a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0x3a3a4a, 1.4, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0xf88a8a, 8, 0.5); })));
  await wait(0.3); }
// 밤나방 대왕의 날개 가루: 예고 칸마다 반짝이는 가루
async function mothDust(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.5); screenFlash('#8a7ab8', 0.35, 0.3);
  await Promise.all(hexes.map((h, i) => wait((i % 9) * 0.04).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0x8a7ab8, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.7, p.z, 0xe8d8a0, 1.5, 0.4); FX.shards(p.x, p.y + 0.9, p.z, 0xd8c8f8, 8, 0.5); })));
  await wait(0.3); }
// 무더위 도깨비의 부채 열풍: 예고 칸마다 뜨거운 바람
async function fanBlast(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.6); screenFlash('#f86a3a', 0.35, 0.3);
  await Promise.all(hexes.map((h, i) => wait((i % 9) * 0.04).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0xf86a3a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xf8c83a, 1.5, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0xffe0a0, 8, 0.5); })));
  await wait(0.3); }
// 장마 두꺼비의 물벼락: 예고 칸마다 물기둥
async function toadSplash(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.6); screenFlash('#3a8ab8', 0.35, 0.3);
  await Promise.all(hexes.map((h, i) => wait((i % 9) * 0.04).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0x3a8ab8, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0x9ad0f8, 1.5, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0xc8e8ff, 8, 0.5); })));
  await wait(0.3); }
// 가뭄 도마뱀의 불볕 물결: 예고 칸마다 아지랑이 열기
async function heatWave(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.6); screenFlash('#f8a83a', 0.4, 0.35);
  await Promise.all(hexes.map((h, i) => wait((i % 9) * 0.04).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0xe85a2a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xf8c83a, 1.5, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0xf88a3a, 8, 0.5); })));
  await wait(0.3); }
// 허수아비 왕의 팔 휘젓기: 예고 칸마다 지푸라기 회오리
async function scarecrowCross(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.7); screenFlash('#c83a2a', 0.35, 0.3);
  await Promise.all(hexes.map((h, i) => wait((i % 9) * 0.04).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0xc83a2a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xe8c860, 1.5, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0xd8b050, 8, 0.5); })));
  await wait(0.3); }
// 맷돌 거인의 맷돌 갈기: 예고 칸마다 하얀 가루 충격
async function millGrind(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.8); screenFlash('#8a7a5a', 0.35, 0.3);
  await Promise.all(hexes.map((h, i) => wait((i % 7) * 0.05).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0x8a7a5a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xfff8e0, 1.6, 0.45); FX.shards(p.x, p.y + 0.8, p.z, 0x9a9a92, 8, 0.5); })));
  await wait(0.3); }
// 고갯길 산적 두목의 칼 휘두르기: 예고 칸마다 붉은 칼바람
async function banditSlash(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.7); screenFlash('#8a2a2a', 0.35, 0.3);
  const hs = [...hexes].sort((a, b) => (a.q - b.q) || (a.r - b.r));
  await Promise.all(hs.map((h, i) => wait((i % 7) * 0.04).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0x8a2a2a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xe8c8a8, 1.4, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0xc8c8d8, 8, 0.5); })));
  await wait(0.3); }
// 안개 이무기의 안개 똬리: 예고 칸마다 물안개 소용돌이
async function mistCoil(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.7); screenFlash('#8ab8c8', 0.4, 0.35);
  await Promise.all(hexes.map((h, i) => wait((i % 7) * 0.05).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0x8ab8c8, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.7, p.z, 0xe8f4f8, 1.6, 0.45); FX.shards(p.x, p.y + 0.8, p.z, 0x6ac8e8, 8, 0.5); })));
  await wait(0.3); }
// 황사 도깨비의 황사 회오리: 예고 칸마다 누런 흙먼지
async function dustSwirl(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.7); screenFlash('#c8a04a', 0.4, 0.35);
  await Promise.all(hexes.map((h, i) => wait((i % 7) * 0.05).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0xc8a04a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.7, p.z, 0xe8d0a0, 1.6, 0.45); FX.shards(p.x, p.y + 0.8, p.z, 0xa8884a, 8, 0.5); })));
  await wait(0.3); }
// 해 삼킨 불개의 고리 짖기: 예고 칸마다 불 고리
async function bulgaeRing(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.7); screenFlash('#c84a1a', 0.35, 0.3);
  await Promise.all(hexes.map((h, i) => wait((i % 7) * 0.05).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0xc84a1a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xf8a83a, 1.5, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0xf8c84a, 8, 0.5); })));
  await wait(0.3); }
// 논 물뱀 대장의 물뱀 내리치기: 예고 줄을 따라 흙탕물 충격파가 차례로
async function snakeStrike(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.7); screenFlash('#5a7a2a', 0.35, 0.3);
  const hs = [...hexes].sort((a, b) => (a.r - b.r) || (a.q - b.q));
  await Promise.all(hs.map((h, i) => wait(i * 0.04).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0x5a7a2a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0x8a6a3a, 1.4, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0x6a9a3a, 8, 0.5); })));
  await wait(0.3); }
// 개울 수달 대장의 물살 구르기: 예고 칸마다 물보라 충격파
async function otterRoll(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.7); screenFlash('#3a8aa8', 0.35, 0.3);
  const hs = [...hexes].sort((a, b) => (a.q - a.r) - (b.q - b.r));
  await Promise.all(hs.map((h, i) => wait(i * 0.05).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0x3a8aa8, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xc8f0ff, 1.5, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0x5ab8d8, 8, 0.5); })));
  await wait(0.3); }
// 심술 해태의 세 갈래 갈기 흔들기: 예고 칸마다 초록 충격파와 갈기 털
async function gateSweep(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.75); screenFlash('#3a8a6a', 0.35, 0.3);
  const hs = [...hexes].sort((a, b) => (a.q + a.r) - (b.q + b.r));
  await Promise.all(hs.map((h, i) => wait(i * 0.05).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0x3a8a6a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xd8c890, 1.4, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0x8a7a5a, 7, 0.5); })));
  await wait(0.3); }
// 고드름 거북의 등딱지 회전: 예고 칸마다 하늘색 소용돌이 충격파와 얼음 가루
async function shellSpin(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.75); screenFlash('#a8d8f0', 0.35, 0.3);
  const hs = [...hexes].sort((a, b) => (a.r - b.r) || (b.q - a.q));
  await Promise.all(hs.map((h, i) => wait(i * 0.05).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0x6aa8c8, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xe8f8ff, 1.5, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0xbfe8ff, 8, 0.5); })));
  await wait(0.3); }
// 먹물 도깨비의 먹물 뿌리기: 예고 칸마다 검은 먹물 웅덩이 충격파와 먹 방울
async function inkSplash(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.7); screenFlash('#2a2a4a', 0.35, 0.3);
  const hs = [...hexes].sort((a, b) => (b.q - a.q) || (a.r - b.r));
  await Promise.all(hs.map((h, i) => wait(i * 0.05).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0x1a1a2a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0x2a2a4a, 1.4, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0x1a1a1a, 8, 0.5); })));
  await wait(0.3); }
// 눈 멧돼지 대장의 엄니 돌진: 예고 칸마다 갈색 충격파와 흙눈 튐
async function tuskCharge(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.85); screenFlash('#8a5a3a', 0.35, 0.3);
  const hs = [...hexes].sort((a, b) => (a.q - b.q) || (a.r - b.r));
  await Promise.all(hs.map((h, i) => wait(i * 0.05).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0x8a5a3a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xffffff, 1.4, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0x6a4a2a, 7, 0.5); })));
  await wait(0.3); }
// 눈 호랑이의 앞발 할퀴기: 예고 칸마다 주황 발톱 자국과 눈보라
async function clawRake(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.75); screenFlash('#e8a84a', 0.35, 0.3);
  const hs = [...hexes].sort((a, b) => (a.r - b.r) || (a.q - b.q));
  await Promise.all(hs.map((h, i) => wait(i * 0.05).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0xe8a84a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xffffff, 1.5, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0x1a1a1a, 6, 0.5); })));
  await wait(0.3); }
// 통배추 거인의 배춧잎 후려치기: 예고 칸마다 초록 잎 충격파와 빨간 양념
async function leafSlap(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.75); screenFlash('#8ac85a', 0.35, 0.3);
  const hs = [...hexes].sort((a, b) => (a.r - b.r) || (b.q - a.q));
  await Promise.all(hs.map((h, i) => wait(i * 0.05).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0x8ac85a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xf4f8e0, 1.5, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0xd83a3a, 7, 0.5); })));
  await wait(0.3); }
// 서리뿔 사슴 왕의 갈래 찌르기: 예고 칸마다 얼음 가시와 하얀 서리
async function antlerFork(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.7); screenFlash('#a8d8ff', 0.35, 0.3);
  const hs = [...hexes].sort((a, b) => (b.r - a.r) || (a.q - b.q));
  await Promise.all(hs.map((h, i) => wait(i * 0.05).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0x8ac8f8, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xf4fbff, 1.5, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0xc8e8ff, 7, 0.5); })));
  await wait(0.3); }
// 꼬리 여우의 꼬리 엇갈려 치기: 예고 칸마다 주황 여우불과 흰 털
async function tailCross(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.7); screenFlash('#f8a84a', 0.35, 0.3);
  const hs = [...hexes].sort((a, b) => (a.r - b.r) || (a.q - b.q));
  await Promise.all(hs.map((h, i) => wait(i * 0.05).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0xf8a84a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xfff4e0, 1.5, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0xe88a3a, 7, 0.5); })));
  await wait(0.3); }
// 황소 도깨비의 뿔 휘두르기: 예고 칸마다 흙먼지와 주황 충격파
async function hornSweep(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.75); screenFlash('#e88a3a', 0.35, 0.3);
  const hs = [...hexes].sort((a, b) => (a.q + a.r / 2) - (b.q + b.r / 2));
  await Promise.all(hs.map((h, i) => wait(i * 0.05).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0xe88a3a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xc8a870, 1.5, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0x8a6a3a, 7, 0.5); })));
  await wait(0.3); }
// 은하 뱀장어의 똬리 감기: 예고 칸마다 푸른 별빛 소용돌이
async function eelCoil(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.7); screenFlash('#6a8aff', 0.35, 0.3);
  const hs = [...hexes].sort((a, b) => (b.q + b.r / 2) - (a.q + a.r / 2));
  await Promise.all(hs.map((h, i) => wait(i * 0.05).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0x6a8aff, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xd8e0ff, 1.5, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0xffe88a, 7, 0.5); })));
  await wait(0.3); }
// 두꺼비 왕의 혓바닥 휘감기: 예고 칸마다 초록 물보라
async function tongueLash(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.7); screenFlash('#8ac84a', 0.35, 0.3);
  const hs = [...hexes].sort((a, b) => (b.q + b.r / 2) - (a.q + a.r / 2));
  await Promise.all(hs.map((h, i) => wait(i * 0.05).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0x8ac84a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xe85a8a, 1.5, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0xb8e88a, 7, 0.5); })));
  await wait(0.3); }
// 왜가리 대장의 부리 찌르기: 예고 칸마다 물보라가 튐
async function beakJab(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.7); screenFlash('#c8e0f0', 0.35, 0.3);
  const hs = [...hexes].sort((a, b) => (b.q + b.r / 2) - (a.q + a.r / 2));
  await Promise.all(hs.map((h, i) => wait(i * 0.05).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0x8a9aa8, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xc8e4ff, 1.5, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0xe8f4ff, 7, 0.5); })));
  await wait(0.3); }
// 불가사리의 쇠 삼키기: 예고 칸마다 쇳조각이 빨려 들어감
async function ironMaw(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.7); screenFlash('#d85a2a', 0.35, 0.3);
  const hs = [...hexes].sort((a, b) => (b.q + b.r / 2) - (a.q + a.r / 2));
  await Promise.all(hs.map((h, i) => wait(i * 0.05).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0x8a8a92, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xd85a2a, 1.5, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0xa8a8b0, 7, 0.5); })));
  await wait(0.3); }
// 얼음 이무기의 꼬리 휘감기: 예고 칸마다 얼음 꼬리가 휘몰아침
async function tailWhip(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.7); screenFlash('#c8e8ff', 0.35, 0.3);
  const hs = [...hexes].sort((a, b) => (b.q + b.r / 2) - (a.q + a.r / 2));
  await Promise.all(hs.map((h, i) => wait(i * 0.05).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0x6ab8e8, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xe8f8ff, 1.5, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0xc8e8ff, 7, 0.5); })));
  await wait(0.3); }
// 긴긴밤 대왕의 솥뚜껑 쾅: 예고 칸마다 붉은 팥물이 튐
async function lidSlam(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.7); screenFlash('#8a2a2a', 0.35, 0.3);
  const hs = [...hexes].sort((a, b) => (b.q + b.r / 2) - (a.q + a.r / 2));
  await Promise.all(hs.map((h, i) => wait(i * 0.05).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0x6a6a72, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0x8a2a2a, 1.5, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0xf4ece0, 6, 0.5); })));
  await wait(0.3); }
// 설인 대장의 눈더미 쿵쿵: 예고 칸마다 눈더미가 쿵 내려앉음
async function yetiStomp(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.7); screenFlash('#ffffff', 0.35, 0.3);
  const hs = [...hexes].sort((a, b) => (b.q + b.r / 2) - (a.q + a.r / 2));
  await Promise.all(hs.map((h, i) => wait(i * 0.05).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0xa8d8ff, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xffffff, 1.5, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0xe8f4ff, 7, 0.5); })));
  await wait(0.3); }
// 서리 도깨비 대장의 서리 방망이: 예고 칸마다 하얀 서리 충격과 얼음 조각
async function frostClub(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.6); screenFlash('#e8f4ff', 0.3, 0.3);
  const hs = [...hexes].sort((a, b) => (a.q + a.r / 2) - (b.q + b.r / 2));
  await Promise.all(hs.map((h, i) => wait(i * 0.04).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0x8ac8ff, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.5, p.z, 0xe8f4ff, 1.3, 0.35); FX.shards(p.x, p.y + 0.6, p.z, 0xc8e8ff, 6, 0.5); })));
  await wait(0.3); }
// 금메달 곰 대장의 허들 돌진: 예고 칸마다 흙먼지와 주황 충격이 왼쪽에서 오른쪽으로
async function hurdleDash(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.6); screenFlash('#fff0d8', 0.3, 0.3);
  const hs = [...hexes].sort((a, b) => (a.q + a.r / 2) - (b.q + b.r / 2));
  await Promise.all(hs.map((h, i) => wait(i * 0.05).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0xe85a3a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.4, p.z, 0xd8c08e, 1.3, 0.35); FX.shards(p.x, p.y + 0.6, p.z, 0xf0c040, 5, 0.5); })));
  await wait(0.3); }
// 부엉이 대감의 한밤 날개 덮치기: 어두워지며 보랏빛 깃털 그림자가 예고 칸을 차례로 덮침
async function nightSwoop(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.55); screenFlash('#20203a', 0.35, 0.35);
  const hs = [...hexes].sort((a, b) => (b.q + b.r / 2) - (a.q + a.r / 2));
  await Promise.all(hs.map((h, i) => wait(i * 0.05).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0x6a5aa8, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.7, p.z, 0x9a8ad8, 1.3, 0.35); FX.shards(p.x, p.y + 0.8, p.z, 0xe8e0d0, 5, 0.5); })));
  await wait(0.3); }
// 메기 대왕의 수염 휘두르기: 예고된 칸마다 물보라와 초록 충격이 왼쪽에서 오른쪽으로
async function whiskerSweep(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.6); screenFlash('#e8f8e0', 0.3, 0.3);
  const hs = [...hexes].sort((a, b) => (a.q + a.r / 2) - (b.q + b.r / 2));
  await Promise.all(hs.map((h, i) => wait(i * 0.04).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0x8ab06a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.5, p.z, 0x9ad8f0, 1.3, 0.35); FX.shards(p.x, p.y + 0.6, p.z, 0xffc0d8, 5, 0.5); })));
  await wait(0.3); }
// 바다코끼리 대왕의 엄니 내리찍기: 예고된 칸마다 얼음이 쩍 갈라지며 파편과 물보라
async function tuskSlam(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.8); screenFlash('#d8f0ff', 0.3, 0.3);
  await Promise.all(hexes.map((h, i) => wait(i * 0.03).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0x8ad0ff, { y: p.y + 0.12 }); FX.shards(p.x, p.y + 0.4, p.z, 0xe8f8ff, 8, 0.55); FX.burst(p.x, p.y + 0.5, p.z, 0x3a8ad8, 1.2, 0.35); })));
  await wait(0.3); }
// 눈사람 대왕의 데굴데굴 눈덩이: 예고된 칸마다 눈 조각과 하늘색 충격이 위에서 아래로
async function snowRoll(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.7); screenFlash('#e8f4ff', 0.3, 0.3);
  const hs = [...hexes].sort((a, b) => a.r - b.r);
  await Promise.all(hs.map((h, i) => wait(i * 0.04).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0xbfe8ff, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.5, p.z, 0xffffff, 1.4, 0.4); FX.shards(p.x, p.y + 0.8, p.z, 0xe8f4ff, 6, 0.5); })));
  await wait(0.3); }
// 멧돼지 대장의 돌진: 예고된 칸마다 흙먼지와 붉은 충격이 오른쪽에서 왼쪽으로
async function boarRush(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.75); screenFlash('#ffd8b8', 0.3, 0.3);
  const hs = [...hexes].sort((a, b) => (b.q + b.r / 2) - (a.q + a.r / 2));
  await Promise.all(hs.map((h, i) => wait(i * 0.04).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0xd8603a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.4, p.z, 0xc8a070, 1.3, 0.35); FX.shards(p.x, p.y + 0.6, p.z, 0xe8843a, 5, 0.5); })));
  await wait(0.3); }
// 허수아비 대감의 계단 흙더미: 예고된 칸마다 흙덩이가 위에서 쏟아지고 갈색 충격
async function mudSlide(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.7); screenFlash('#f0d8a8', 0.3, 0.3);
  await Promise.all(hexes.map((h, i) => wait(i * 0.05).then(() => { const p = P3(h.q, h.r); FX.shards(p.x, p.y + 1.6, p.z, 0x8a6a42, 8, 0.6); FX.shock(p.x, p.z, S * 0.95, 0xa87a4a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.5, p.z, 0xd8b888, 1.2, 0.35); })));
  await wait(0.3); }
// 바람 도사의 댓잎 칼바람: 예고된 칸마다 댓잎이 휘몰아치고 초록 충격
async function leafSlash(hexes){ if(!hexes.length) return; sfx.gust ? sfx.gust() : sfx.heavy(); E.shake = Math.max(E.shake, 0.6); screenFlash('#e0ffc8', 0.3, 0.3);
  await Promise.all(hexes.map((h, i) => wait(i * 0.04).then(() => { const p = P3(h.q, h.r); pageFlurry(p.x, p.y + 1.0, p.z, 6, 0x8ac858); FX.shock(p.x, p.z, S * 0.95, 0x6ab040, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xd8f0a0, 1.2, 0.35); })));
  await wait(0.3); }
// 빨래 방망이 대장의 방망이 장단: 예고된 칸마다 방망이가 탕 내려치고 거품이 튐
async function batBeat(hexes){ if(!hexes.length) return; E.shake = Math.max(E.shake, 0.6); screenFlash('#e8f8ff', 0.3, 0.3);
  for(let i = 0; i < hexes.length; i++){ const h = hexes[i]; const p = P3(h.q, h.r); if(i % 3 === 0) sfx.heavy(); FX.shock(p.x, p.z, S * 0.95, 0x7ac8f0, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.5, p.z, 0xffffff, 1.4, 0.35); FX.shards(p.x, p.y + 0.4, p.z, 0xe8f8ff, 5, 0.6); await wait(0.05); }
  await wait(0.3); }
// 잉어 대왕의 첨벙 물기둥: 예고된 칸마다 물기둥(하늘색 빛+물보라)
async function carpSplash(hexes){ if(!hexes.length) return; sfx.splash ? sfx.splash() : sfx.heavy(); E.shake = Math.max(E.shake, 0.6); screenFlash('#bfefff', 0.3, 0.3);
  await Promise.all(hexes.map((h, i) => wait(i * 0.035).then(() => { const p = P3(h.q, h.r); FX.glow(p.x, p.y + 1.2, p.z, 0x8ad8ff, 2.2, 0.5); FX.shards(p.x, p.y + 0.4, p.z, 0xbfefff, 8, 0.9); FX.shock(p.x, p.z, S * 0.9, 0x5ab0e8, { y: p.y + 0.12 }); })));
  await wait(0.3); }
// 팽이 대장의 회오리 팽이: 예고된 칸마다 금빛 회오리와 충격
async function topWhirl(hexes){ if(!hexes.length) return; sfx.gust ? sfx.gust() : sfx.heavy(); E.shake = Math.max(E.shake, 0.6); screenFlash('#ffe0a0', 0.3, 0.3);
  await Promise.all(hexes.map((h, i) => wait(i * 0.04).then(() => { const p = P3(h.q, h.r); for(let k = 0; k < 3; k++) FX.shock(p.x, p.z, S * (0.5 + k * 0.3), [0xe8a030, 0xd83a3a, 0x3a6ad8][k], { y: p.y + 0.12 + k * 0.25 }); FX.burst(p.x, p.y + 0.6, p.z, 0xffe070, 1.3, 0.4); })));
  await wait(0.3); }
// 불가마 장인의 가마 터뜨리기: 예고된 칸마다 불붙은 도자기 조각이 튀고 주황 충격
async function kilnCrackle(hexes){ if(!hexes.length) return; sfx.shatter ? sfx.shatter() : sfx.heavy(); E.shake = Math.max(E.shake, 0.6); screenFlash('#ffb070', 0.35, 0.3);
  await Promise.all(hexes.map((h, i) => wait(i * 0.04).then(() => { const p = P3(h.q, h.r); FX.shards(p.x, p.y + 0.5, p.z, 0xb8643a); FX.shock(p.x, p.z, S * 0.95, 0xff7a2a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xffa040, 1.3, 0.4); })));
  await wait(0.3); }
// 회색 늑대 두목의 털뭉치 폭풍: 예고된 칸마다 회색 털뭉치가 휘몰아치고 충격
async function woolStorm(hexes){ if(!hexes.length) return; sfx.roar ? sfx.roar() : sfx.heavy(); E.shake = Math.max(E.shake, 0.7); screenFlash('#eef0f4', 0.35, 0.3);
  await Promise.all(hexes.map((h, i) => wait(i * 0.04).then(() => { const p = P3(h.q, h.r); pageFlurry(p.x, p.y + 1.2, p.z, 6, 0xd8d8e0); FX.shock(p.x, p.z, S * 0.95, 0x9a9aaa, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xffffff, 1.3, 0.4); })));
  await wait(0.3); }
// 호랑이 대장의 덮치기: 예고된 칸마다 주황 발톱 자국 세 줄과 흙먼지
async function tigerPounce(hexes){ if(!hexes.length) return; sfx.roar ? sfx.roar() : sfx.heavy(); E.shake = Math.max(E.shake, 0.8); screenFlash('#ffe0b0', 0.35, 0.3);
  await Promise.all(hexes.map((h, i) => wait(i * 0.04).then(() => { const p = P3(h.q, h.r); for(let k = -1; k <= 1; k++) FX.shards(p.x + k * 0.25, p.y + 1.2, p.z, 0xffa040, 4, 0.45); FX.shock(p.x, p.z, S * 0.95, 0xff8a2a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.4, p.z, 0x8a7a5a, 1.2, 0.4); })));
  await wait(0.3); }
// 모래성 조개 포탄: 성 꼭대기에서 상대에게 포물선으로 날아가는 조개
async function shellLob(sh){ const a = P3(sh.fq, sh.fr), b = P3(sh.tq, sh.tr); const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: sh.ally ? 0xffe0f0 : 0xff9a8a, toneMapped: false, side: THREE.DoubleSide })); E.scene.add(m); sfx.shoot();
  await tween(0.45, k => { m.position.set(a.x + (b.x - a.x) * k, a.y + 2.2 + (b.y - a.y + 0.8 - 2.2) * k + Math.sin(k * Math.PI) * 2.2, a.z + (b.z - a.z) * k); m.rotation.x = k * 12; });
  E.scene.remove(m); FX.burst(b.x, b.y + 0.8, b.z, sh.ally ? 0xfff0c8 : 0xff8a6a, 1.3, 0.4); FX.shock(b.x, b.z, S * 0.8, sh.ally ? 0x3a8aff : 0xff4a4a, { y: b.y + 0.12 }); }
// 왕게 대장의 큰 집게: 예고된 칸마다 붉은 집게 충격과 모래 튀김
async function crabPinch(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.7); screenFlash('#ffe0d8', 0.3, 0.3);
  await Promise.all(hexes.map((h, i) => wait(i * 0.04).then(() => { const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.95, 0xe84a3a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.5, p.z, 0xe8c888, 1.4, 0.4); FX.shards(p.x, p.y + 1.2, p.z, 0xff7a5a, 5, 0.5); })));
  await wait(0.3); }
// 설산 대장의 눈사태: 예고된 칸마다 하얀 눈덩이가 쏟아지고 푸른 충격
async function snowSlide(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.8); screenFlash('#f4fbff', 0.4, 0.35);
  await Promise.all(hexes.map((h, i) => wait(i * 0.04).then(() => { const p = P3(h.q, h.r); FX.burst(p.x, p.y + 0.9, p.z, 0xffffff, 1.6, 0.5); FX.shock(p.x, p.z, S * 0.95, 0x9ad8ff, { y: p.y + 0.12 }); FX.shards(p.x, p.y + 1.6, p.z, 0xe8f4ff, 6, 0.6); })));
  await wait(0.3); }
// 양철 원수의 총진군: 영웅 줄마다 장난감 병정 그림자가 밀려들고 북소리 충격
async function toyMarch(hexes){ if(!hexes.length) return; sfx.heavy(); E.shake = Math.max(E.shake, 0.7); screenFlash('#ffe0a0', 0.3, 0.3);
  await Promise.all(hexes.map((h, i) => wait(i * 0.05).then(() => { const p = P3(h.q, h.r); FX.pillar(p.x, p.z, 0.45, 2.2, 0xd8b060, { dur: 0.45 }); FX.shock(p.x, p.z, S * 0.95, 0xd8384a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xffd040, 1.2, 0.4); })));
  await wait(0.3); }
// 꿀벌: 꽃가루 묻힌 유닛 표시 / 벌 떼가 벌집에서 적에게 날아가요 (배달·여왕의 부름·말벌 떼 습격 공용)
function applyPollen(list){ const has = new Set(list || []); for(const [uid, w] of views) setUnitPollen(w.ch.obj, has.has(uid)); }
async function beeSwarm(from, hexes, col = 0xffd020){ if(!hexes.length) return; sfx.buzz ? sfx.buzz() : sfx.boing(); const f = from ? P3(from.q, from.r) : null;
  await Promise.all(hexes.map((h, i) => wait(i * 0.08).then(async () => { const p = P3(h.q, h.r); if(f) pageFlurry(f.x, f.y + 1.0, f.z, 10, col, { x: p.x, y: p.y + 1.0, z: p.z }, 0.6); else pageFlurry(p.x, p.y + 3, p.z, 10, col, { x: p.x, y: p.y + 0.8, z: p.z }, 0.5); await wait(0.5); FX.burst(p.x, p.y + 0.9, p.z, col, 1.4, 0.4); FX.shock(p.x, p.z, S * 0.9, col, { y: p.y + 0.12 }); })));
  await wait(0.25); }
// 별사탕: 유닛 머리 위 별사탕 개수 맞추기 / 설탕 남작의 별사탕 소나기(하늘에서 알록달록 별사탕이 쏟아져요)
function applySugar(list){ const m = new Map((list || []).map(x => [x.uid, x.n])); for(const [uid, w] of views) setUnitSugar(w.ch.obj, m.get(uid) || 0); }
async function candyRain(hexes){ if(!hexes.length) return; sfx.coin ? sfx.coin() : sfx.boing(); screenFlash('#ffc8f0', 0.35, 0.3); E.shake = Math.max(E.shake, 0.6);
  const cols = [0xff6aa8, 0xffd040, 0x6ac8ff, 0x8ae0a0, 0xb88aff];
  await Promise.all(hexes.map((h, i) => wait(i * 0.05).then(() => { const p = P3(h.q, h.r); const c = cols[i % 5]; FX.pillar(p.x, p.z, 0.4, 3.2, c, { dur: 0.5 }); FX.burst(p.x, p.y + 0.4, p.z, c, 1.6, 0.45); FX.shock(p.x, p.z, S * 0.95, c, { y: p.y + 0.12 }); })));
  sfx.heavy(); await wait(0.35); }
// 용의 숨결: 판 뒤에서 용이 뿜은 불길이 금화 칸마다 불기둥으로 솟아요 (숨결·용의 하품 공용)
async function dragonFire(hexes, big){ if(!hexes.length) return; sfx.roar(); screenFlash('#ffb070', big ? 0.45 : 0.3, 0.35); E.shake = Math.max(E.shake, big ? 0.9 : 0.6);
  await Promise.all(hexes.map((h, i) => wait(i * 0.04).then(() => { const p = P3(h.q, h.r); FX.pillar(p.x, p.z, 0.55, big ? 4 : 3, 0xff6a1a, { dur: 0.6 }); FX.burst(p.x, p.y + 0.5, p.z, 0xffb040, 1.8, 0.5); FX.shock(p.x, p.z, S * 1.0, 0xff4a1a, { y: p.y + 0.12 }); })));
  sfx.heavy(); await wait(0.4); }
// 모래주머니 하나가 하늘에서 떨어져 쿵 (열기구·선장 폭격 공용)
async function dropBag(p, col, high){ const bag = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshStandardMaterial({ color: col || 0xc8a878, roughness: 1 })); bag.scale.set(1, 1.2, 1); E.scene.add(bag);
  await tween(0.32, k => { bag.position.set(p.x, p.y + 0.3 + (high || 2.6) * (1 - k * k), p.z); bag.rotation.z = k * 2; }); E.scene.remove(bag); FX.burst(p.x, p.y + 0.3, p.z, 0xe8c890, 1.4, 0.4); FX.shock(p.x, p.z, S * 0.9, 0xd8b078, { y: p.y + 0.1 }); }
// 모래주머니 폭격: 선장의 하늘 함대가 모든 영웅 자리에 모래주머니를 떨어뜨려요
async function bagBomb(bv, hexes){ if(!hexes.length) return; sfx.whoosh ? sfx.whoosh() : sfx.swing(); screenFlash('#ffd8e8', 0.25, 0.3); await Promise.all(hexes.map((h, i) => wait(i * 0.08).then(() => dropBag(P3(h.q, h.r), 0xd8a878, 9)))); E.shake = Math.max(E.shake, 0.7); sfx.heavy(); }
// 큰 그네: 관리인이 휘두른 거인 그네 의자가 예고 칸을 휙 쓸고 지나가요
async function swingSweep(bv, hexes){ if(!hexes.length) return; sfx.swing(); const ps = hexes.map(h => P3(h.q, h.r)).sort((a, b) => a.x - b.x); const a = ps[0], b = ps[ps.length - 1]; const cy = ps.reduce((s, p) => s + p.y, 0) / ps.length;
  const g = new THREE.Group(); const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.2, 0.9), new THREE.MeshStandardMaterial({ color: 0x4ab86a, roughness: 0.5 })); g.add(seat);
  for(const x of [-0.75, 0.75]){ const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 8, 4), new THREE.MeshStandardMaterial({ color: 0xe8e0d0 })); rope.position.set(x, 4, 0); g.add(rope); } E.scene.add(g);
  const from = a.clone().add(new THREE.Vector3(-3, 0, 0)), to = b.clone().add(new THREE.Vector3(3, 0, 0));
  await tween(0.7, k => { const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; g.position.set(from.x + (to.x - from.x) * e, cy + 0.6 + Math.pow(Math.abs(e - 0.5) * 2, 2) * 3, from.z + (to.z - from.z) * e); g.rotation.z = (e - 0.5) * 1.2; });
  screenFlash('#ffe0c0', 0.3, 0.3); E.shake = Math.max(E.shake, 0.6); sfx.heavy(); for(const h of hexes){ const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 1.1, 0xffa040, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xffd040, 1.6, 0.45); }
  await wait(0.2); E.scene.remove(g); }
// 먹구름 덮기: 우산왕이 끌어온 먹구름이 예고 칸 위로 내려앉아 장대비를 쏟아요
async function cloudBurst(bv, hexes){ if(!hexes.length) return; sfx.rain(); let cx = 0, cz = 0, cy = 0; for(const h of hexes){ const p = P3(h.q, h.r); cx += p.x; cz += p.z; cy += p.y; } cx /= hexes.length; cz /= hexes.length; cy /= hexes.length;
  const g = new THREE.Group(); const cm = new THREE.MeshStandardMaterial({ color: 0x4a5668, roughness: 1, transparent: true, opacity: 0.95 });
  for(let i = 0; i < 9; i++){ const a = i / 9 * Math.PI * 2; const b = new THREE.Mesh(new THREE.SphereGeometry(0.9 + (i % 3) * 0.3, 10, 8), cm); b.position.set(Math.cos(a) * 1.4, (i % 2) * 0.3, Math.sin(a) * 1.4); b.scale.y = 0.6; g.add(b); }
  const core = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 8), cm); core.scale.y = 0.6; core.position.y = 0.3; g.add(core); E.scene.add(g);
  await tween(0.45, k => { g.position.set(cx, cy + 4 + 6 * (1 - k * k), cz); g.scale.setScalar(0.5 + 0.5 * k); });
  const pts = []; for(let i = 0; i < 160; i++){ const h = hexes[i % hexes.length]; const p = P3(h.q, h.r); const x = p.x + (Math.random() - 0.5) * S * 1.4, z = p.z + (Math.random() - 0.5) * S * 1.4, y = cy + Math.random() * 4; pts.push(x, y, z, x, y + 0.5, z); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const dm = new THREE.LineBasicMaterial({ color: 0xc8e8ff, transparent: true, opacity: 0.9 }); const drops = new THREE.LineSegments(dg, dm); E.scene.add(drops);
  const base = Float32Array.from(pts); await tween(0.6, k => { const a = dg.attributes.position; for(let i = 0; i < a.count; i++){ let y = base[i * 3 + 1] - k * 8; while(y < cy) y += 4; a.setY(i, y + (i % 2 ? 0.5 : 0)); } a.needsUpdate = true; });
  screenFlash('#c8e0ff', 0.3, 0.3); E.shake = Math.max(E.shake, 0.6); sfx.heavy(); for(const h of hexes){ const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 1.1, 0x6a9ad8, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.4, p.z, 0xc8e8ff, 1.5, 0.45); }
  await tween(0.4, k => { cm.opacity = 0.95 * (1 - k); dm.opacity = 0.9 * (1 - k); g.position.y += 0.03; }); E.scene.remove(g); E.scene.remove(drops); }
// 대천막: 단장이 줄무늬 큰 천막을 예고 칸 위로 펼쳐 떨어뜨려요
async function tentDrop(bv, hexes){ if(!hexes.length) return; sfx.tent(); let cx = 0, cz = 0, cy = 0; for(const h of hexes){ const p = P3(h.q, h.r); cx += p.x; cz += p.z; cy += p.y; } cx /= hexes.length; cz /= hexes.length; cy /= hexes.length;
  const g = new THREE.Group(); for(let i = 0; i < 12; i++){ const m = new THREE.Mesh(new THREE.ConeGeometry(3.2, 2.6, 12, 1, true, i * Math.PI / 6, Math.PI / 6), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xd83a4a : 0xfff4f0, roughness: 0.7, side: THREE.DoubleSide, transparent: true })); g.add(m); }
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffd040, metalness: 0.5, transparent: true })); top.position.y = 1.4; g.add(top); E.scene.add(g);
  await tween(0.5, k => { const e = k * k; g.position.set(cx, cy + 1.3 + 10 * (1 - e), cz); g.rotation.y = k * 2.5; });
  screenFlash('#ffe0e8', 0.3, 0.3); E.shake = Math.max(E.shake, 0.7); sfx.heavy(); for(const h of hexes){ const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 1.1, 0xff6a8a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, [0xffd040, 0xff8ab8, 0x8ad8ff][(h.q + h.r) & 1 ? 0 : 1], 1.6, 0.45); }
  await wait(0.3); await tween(0.35, k => { g.scale.set(1 + k * 0.4, 1 - k * 0.8, 1 + k * 0.4); g.traverse(x => { if(x.isMesh) x.material.opacity = 1 - k; }); }); E.scene.remove(g); }
// 불협화음: 오르골 왕이 뿌린 커다란 음표가 예고 칸마다 떨어져 튀어요
function noteMesh(col){ const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.3, metalness: 0.3, emissive: col, emissiveIntensity: 0.35 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8), m); head.scale.set(1.25, 0.85, 0.9); head.rotation.z = 0.35; g.add(head);
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.6, 0.1), m); stem.position.set(0.42, 0.8, 0); g.add(stem);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.1), m); flag.position.set(0.62, 1.5, 0); flag.rotation.z = -0.6; g.add(flag); return g; }
async function discordNotes(bv, hexes){ if(!hexes.length) return; sfx.discord(); screenFlash('#f0d8ff', 0.3, 0.3); const o = bv.ch.obj.position; FX.pillar(o.x, o.z, 0.6, 6, 0xd88aff, { dur: 0.6 }); await wait(0.15);
  const ms = hexes.map((h, i) => { const m = noteMesh([0xd88aff, 0xffd040, 0xff8ab8][i % 3]); m.rotation.y = (E.camYaw || 0) + Math.PI / 2; E.scene.add(m); return { m, p: P3(h.q, h.r), d: i * 0.04 }; });
  await tween(0.5, k => { for(const n of ms){ const kk = Math.max(0, Math.min(1, (k - n.d) / (1 - n.d))); n.m.position.set(n.p.x, n.p.y + 0.4 + 9 * (1 - kk * kk), n.p.z); } });
  for(const n of ms){ FX.shock(n.p.x, n.p.z, S * 1.1, 0xd88aff, { y: n.p.y + 0.12 }); FX.burst(n.p.x, n.p.y + 0.8, n.p.z, 0xffe8ff, 1.6, 0.45); } E.shake = Math.max(E.shake, 0.6); sfx.heavy();
  await tween(0.3, k => { for(const n of ms){ n.m.scale.setScalar(1 + k * 0.5); n.m.traverse(x => { if(x.isMesh){ x.material.transparent = true; x.material.opacity = 1 - k; } }); } }); for(const n of ms) E.scene.remove(n.m); }
// 거인의 손바닥: 하늘에서 이끼 낀 커다란 돌 손이 내려와 예고 칸을 덮쳐요
function palmMesh(){ const g = new THREE.Group(); const sk = new THREE.MeshStandardMaterial({ color: 0xb0a690, roughness: 0.95, flatShading: true }); const ms = new THREE.MeshStandardMaterial({ color: 0x5a9a3a, roughness: 0.95, flatShading: true }); const nail = new THREE.MeshStandardMaterial({ color: 0xd8d0c0, roughness: 0.6, flatShading: true });
  const palm = new THREE.Mesh(new THREE.IcosahedronGeometry(1.35, 1), sk); palm.scale.set(1.05, 0.42, 1.0); g.add(palm);
  const back = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 1), ms); back.scale.set(0.95, 0.22, 0.85); back.position.set(0, 0.42, 0.1); g.add(back);
  for(let i = 0; i < 6; i++){ const fl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), new THREE.MeshStandardMaterial({ color: [0xffffff, 0xffe070, 0xffb8d0][i % 3], emissive: 0xffffff, emissiveIntensity: 0.15 })); fl.position.set(Math.cos(i * 1.1) * 0.7, 0.62, Math.sin(i * 1.1) * 0.55 + 0.1); g.add(fl); }
  const fingers = [[-0.9, -0.15, 1.15, 0.95], [-0.32, -0.05, 1.35, 1.1], [0.28, -0.05, 1.32, 1.05], [0.82, -0.15, 1.1, 0.85]];
  for(const [x, a, len, s] of fingers){ const f = new THREE.Group(); f.position.set(x, 0, -0.95); f.rotation.y = a * (x < 0 ? 1 : -1) * 0.6;
    const p1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.26 * s, 0.6 * len, 3, 7), sk); p1.rotation.x = Math.PI / 2; p1.position.z = -0.42 * len; f.add(p1);
    const k = new THREE.Group(); k.position.z = -0.85 * len; k.rotation.x = 0.55; f.add(k);
    const p2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.23 * s, 0.45 * len, 3, 7), sk); p2.rotation.x = Math.PI / 2; p2.position.z = -0.32 * len; k.add(p2);
    const nl = new THREE.Mesh(new THREE.BoxGeometry(0.3 * s, 0.08, 0.26), nail); nl.position.set(0, 0.18 * s, -0.6 * len); k.add(nl); g.add(f); }
  const th = new THREE.Group(); th.position.set(1.15, -0.05, 0.25); th.rotation.y = -0.9; g.add(th);
  const t1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.7, 3, 7), sk); t1.rotation.z = Math.PI / 2; t1.position.x = 0.45; th.add(t1);
  const tk = new THREE.Group(); tk.position.x = 0.9; tk.rotation.z = -0.5; th.add(tk); const t2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.45, 3, 7), sk); t2.rotation.z = Math.PI / 2; t2.position.x = 0.32; tk.add(t2);
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.0, 1.6, 9), sk); wrist.rotation.x = Math.PI / 2 - 0.5; wrist.position.set(0, 0.5, 1.45); g.add(wrist);
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 1.2, 9), ms); sleeve.rotation.x = Math.PI / 2 - 0.5; sleeve.position.set(0, 1.0, 2.2); g.add(sleeve);
  g.traverse(o => { if(o.isMesh){ o.castShadow = true; o.material = o.material.clone(); } }); return g; }
async function palmSlam(bv, hexes){ if(!hexes.length) return; sfx.palm(); let cx = 0, cz = 0, cy = 0; for(const h of hexes){ const p = P3(h.q, h.r); cx += p.x; cz += p.z; cy += p.y; } cx /= hexes.length; cz /= hexes.length; cy /= hexes.length;
  const m = palmMesh(); m.scale.setScalar(1.25); m.rotation.y = (E.camYaw || 0) + Math.PI; E.scene.add(m); await tween(0.45, k => { const e = k * k; m.position.set(cx, cy + 0.5 + 12 * (1 - e), cz); });
  screenFlash('#e8ffd0', 0.35, 0.3); E.shake = Math.max(E.shake, 0.85); sfx.heavy();
  for(const h of hexes){ const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 1.2, 0x8ac04a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.5, p.z, 0x9a8a6a, 1.8, 0.5); }
  pageFlurry(cx, cy + 0.6, cz, 10, 0x6ab84a); await wait(0.35); await tween(0.35, k => { m.position.y = cy + 0.5 + k * 6; m.traverse(o => { if(o.isMesh){ o.material.transparent = true; o.material.opacity = 1 - k; } }); }); E.scene.remove(m); }
// 역류: 폭포왕이 물길을 돌리면 예고 칸마다 물기둥이 아래에서 솟구쳐요
async function upstreamBurst(bv, hexes){ if(!hexes.length) return; sfx.upstream(); screenFlash('#c8ecff', 0.35, 0.35); const o = bv.ch.obj.position; FX.pillar(o.x, o.z, 0.7, 7, 0x4ab8ff, { dur: 0.7 }); await wait(0.2); const all = [];
  for(const [i, h] of hexes.entries()){ all.push(wait(i * 0.05).then(() => { const p = P3(h.q, h.r); FX.pillar(p.x, p.z, 0.55, 4.5, 0x8ad8ff, { dur: 0.6 }); FX.shock(p.x, p.z, S * 1.1, 0x4ab8ff, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 1.2, p.z, 0xe8f8ff, 2, 0.5); })); }
  await Promise.all(all); E.shake = Math.max(E.shake, 0.6); sfx.heavy(); await wait(0.35); }
// 별모래 폭주: 기관장이 기적을 울리면 별모래 바람이 예고 칸을 따라 쓸고 지나가요
async function starStampede(bv, hexes){ if(!hexes.length) return; sfx.stampede(); screenFlash('#ffe8a8', 0.35, 0.35); const o = bv.ch.obj.position; FX.pillar(o.x, o.z, 0.6, 6, 0xffc860, { dur: 0.6 }); await wait(0.2); const all = [];
  for(const [i, h] of hexes.entries()){ const p = P3(h.q, h.r); const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffe08a : 0xb8a8ff, toneMapped: false })); const from = new THREE.Vector3(p.x - 4, p.y + 4, p.z); m.position.copy(from); E.scene.add(m);
    all.push(wait(i * 0.04).then(() => tween(0.35, k => { m.position.set(from.x + 4 * k, from.y - 3.6 * k, from.z); m.rotation.x += 0.3; if(i % 2 === 0 && Math.random() < 0.3) FX.burst(m.position.x, m.position.y, m.position.z, 0xfff0b0, 0.6, 0.3); if(k >= 1){ E.scene.remove(m); m.geometry.dispose(); FX.shock(p.x, p.z, S * 1.05, 0xffc860, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xfff0b0, 1.5, 0.4); } }))); }
  await Promise.all(all); for(const h of hexes){ const p = P3(h.q, h.r); FX.pillar(p.x, p.z, 0.4, 2.6, 0xffe08a, { dur: 0.5 }); } screenFlash('#fff0c0', 0.25, 0.3); E.shake = Math.max(E.shake, 0.7); sfx.heavy(); await wait(0.4); }
// 해구 균열: 등대왕이 바닥을 내리치면 균열이 예고 칸을 따라 차례로 갈라지며 물기둥이 솟아요
async function trenchCrack(bv, hexes){ if(!hexes.length) return; sfx.trench(); screenFlash('#8ad8ff', 0.35, 0.35); const o = bv.ch.obj.position; FX.shock(o.x, o.z, S * 2, 0x4ab8ff, { y: o.y + 0.12 }); E.shake = Math.max(E.shake, 0.4);
  const hs = hexes.slice().sort((a, b) => { const pa = P3(a.q, a.r), pb = P3(b.q, b.r); return Math.hypot(pa.x - o.x, pa.z - o.z) - Math.hypot(pb.x - o.x, pb.z - o.z); }); const all = [];
  for(const [i, h] of hs.entries()){ all.push(wait(i * 0.06).then(() => { const p = P3(h.q, h.r); FX.pillar(p.x, p.z, 0.45, 3, 0x8ad8ff, { dur: 0.45 }); FX.shock(p.x, p.z, S * 1.05, 0x4ab8ff, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.5, p.z, 0xd8f8ff, 1.5, 0.45); })); }
  await Promise.all(all); E.shake = Math.max(E.shake, 0.6); sfx.heavy(); await wait(0.35); }
// 정오의 그림자: 보스 머리 위 해가 번쩍이고, 거대한 해시계 바늘 그림자가 예고 칸마다 내리꽂혀요
async function noonNeedle(bv, hexes){ if(!hexes.length) return; sfx.noon(); screenFlash('#fff0c0', 0.45, 0.4); const o = bv.ch.obj.position; const sun = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe080, toneMapped: false })); sun.position.set(o.x, o.y + 4, o.z); E.scene.add(sun); FX.pillar(o.x, o.z, 0.7, 7, 0xffd060, { dur: 0.7 });
  await tween(0.35, k => sun.scale.setScalar(0.3 + k * 1.4)); const all = []; const mat = new THREE.MeshBasicMaterial({ color: 0x2a2040, transparent: true, opacity: 0.85 });
  for(const [i, h] of hexes.entries()){ const p = P3(h.q, h.r); const n = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.2, 0.5), mat); n.position.set(p.x, p.y + 5, p.z); n.rotation.y = Math.atan2(p.x - o.x, p.z - o.z); E.scene.add(n);
    all.push(wait(i * 0.04).then(() => tween(0.3, k => { n.position.y = p.y + 5 - k * 3.4; if(k >= 1){ FX.shock(p.x, p.z, S * 1.05, 0xffd060, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xfff0a0, 1.5, 0.4); wait(0.3).then(() => { E.scene.remove(n); n.geometry.dispose(); }); } }))); }
  await Promise.all(all); E.shake = Math.max(E.shake, 0.55); sfx.heavy(); E.scene.remove(sun); sun.geometry.dispose(); await wait(0.25); }
// 뒤집힌 성: 호수에서 거꾸로 선 성의 탑들이 솟구쳐 예고 칸마다 내리꽂혀요
async function castleFlip(bv, hexes){ if(!hexes.length) return; sfx.lakestrike(); screenFlash('#d8f0ff', 0.4, 0.35); const o = bv.ch.obj.position; FX.pillar(o.x, o.z, 0.6, 7, 0x8ad8ff, { dur: 0.6 }); await wait(0.2);
  const mat = new THREE.MeshStandardMaterial({ color: 0xd8e4f4, emissive: 0x6ab8f0, emissiveIntensity: 0.5, transparent: true, opacity: 0.9, flatShading: true }); const rm = new THREE.MeshStandardMaterial({ color: 0x4a6ab8, emissive: 0x2a4a9a, emissiveIntensity: 0.4, flatShading: true }); const all = [];
  const ord = hexes.slice().sort((a, b) => { const pa = P3(a.q, a.r), pb = P3(b.q, b.r); return Math.hypot(pa.x - o.x, pa.z - o.z) - Math.hypot(pb.x - o.x, pb.z - o.z); });
  for(const [i, h] of ord.entries()){ const p = P3(h.q, h.r); const tw = new THREE.Group(); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 1.4, 8), mat); tw.add(body); const cap = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.8, 8), rm); cap.rotation.x = Math.PI; cap.position.y = -1.1; tw.add(cap); tw.position.set(p.x, p.y + 7, p.z); E.scene.add(tw);
    all.push(wait(i * 0.035).then(() => tween(0.32, k => { tw.position.y = p.y + 7 - k * k * 5.4; if(k >= 1){ E.scene.remove(tw); body.geometry.dispose(); cap.geometry.dispose(); FX.shock(p.x, p.z, S * 1.0, 0x8ad8ff, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xe8f8ff, 1.5, 0.4); FX.shards(p.x, p.y + 0.5, p.z, 0xd8f0ff, 5, 0.5); } }))); }
  await Promise.all(all); E.shake = Math.max(E.shake, 0.6); sfx.heavy(); await wait(0.25); }
// 꿈의 파문: 등대지기의 등불에서 보랏빛 물결 두 겹이 퍼지며 칸마다 꿈 방울이 터져요
async function dreamRipple(bv, hexes){ if(!hexes.length) return; sfx.dreamtide(); const o = bv.ch.obj.position; FX.pillar(o.x, o.z, 0.5, 6, 0xb88aff, { dur: 0.6 }); screenFlash('#e8d8ff', 0.35, 0.35);
  { let cx = 0, cz = 0, cy = 0; const ps = hexes.map(h => P3(h.q, h.r)); for(const p of ps){ cx += p.x; cz += p.z; cy += p.y; } cx /= ps.length; cz /= ps.length; cy /= ps.length; const R = Math.max(...ps.map(p => Math.hypot(p.x - cx, p.z - cz))) + S;
    const moon = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.28, 10, 24, Math.PI * 1.25), new THREE.MeshBasicMaterial({ color: 0xf0e0ff, transparent: true, toneMapped: false })); moon.position.set(cx, cy + 5, cz); moon.rotation.z = 0.6; E.scene.add(moon);
    tween(1.1, k => { moon.position.y = cy + 5 - Math.sin(k * Math.PI) * 1.2; moon.rotation.y = k * 3; moon.material.opacity = Math.sin(k * Math.PI); if(k >= 1){ E.scene.remove(moon); moon.geometry.dispose(); } });
    for(let i = 0; i < 3; i++){ const rg = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 48), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffb8e0 : 0xc8a8ff, transparent: true, depthWrite: false, toneMapped: false })); rg.rotation.x = -Math.PI / 2; rg.position.set(cx, cy + 0.25, cz); rg.scale.setScalar(0.01); E.scene.add(rg);
      wait(i * 0.18).then(() => tween(0.8, k => { rg.scale.setScalar(0.2 + k * R); rg.scale.z = 1 + k * 2; rg.material.opacity = (1 - k) * 0.95; if(k >= 1){ E.scene.remove(rg); rg.geometry.dispose(); } })); } }
  await wait(0.25);
  const ord = hexes.slice().sort((a, b) => { const pa = P3(a.q, a.r), pb = P3(b.q, b.r); return Math.hypot(pa.x - o.x, pa.z - o.z) - Math.hypot(pb.x - o.x, pb.z - o.z); }); for(const [i, h] of ord.entries()){ const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.9, i % 2 ? 0xb88aff : 0xffb8e0, { y: p.y + 0.1 }); FX.burst(p.x, p.y + 0.7, p.z, 0xe8d8ff, 1.4, 0.4); if(i % 3 === 2) await wait(0.03); }
  E.shake = Math.max(E.shake, 0.55); sfx.heavy(); await wait(0.3); }
// 유성우: 겨눈 자리마다 하늘에서 빛나는 별똥이 비스듬히 떨어져 터져요
function meteorMesh(col){ const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), new THREE.MeshBasicMaterial({ color: col, toneMapped: false }))); const tl = new THREE.Mesh(new THREE.ConeGeometry(0.3, 2.6, 8, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false })); tl.position.y = 1.3; g.add(tl); return g; }
async function meteorShower(plans){ if(!plans || !plans.length) return; sfx.meteor(); const all = [];
  for(const [i, p] of plans.entries()){ const to = P3(p.to.q, p.to.r); const col = p.side === 'ally' ? 0xffe08a : 0xff7a5a; const m = meteorMesh(col); const from = { x: to.x - 4, y: to.y + 9, z: to.z - 2.5 }; m.position.set(from.x, from.y, from.z); m.lookAt(to.x, to.y, to.z); m.rotateX(-Math.PI / 2); E.scene.add(m);
    all.push(tween(0.45 + i * 0.06, k => { const e2 = k * k; m.position.set(from.x + (to.x - from.x) * e2, from.y + (to.y - from.y) * e2, from.z + (to.z - from.z) * e2); if(k >= 1){ E.scene.remove(m); FX.burst(to.x, to.y + 0.6, to.z, col, 2.4, 0.5); FX.shock(to.x, to.z, S * 1.9, col, { y: to.y + 0.12, dur: 0.45 }); FX.shards(to.x, to.y + 0.5, to.z, 0xfff4d0, 8, 0.6); FX.pillar(to.x, to.z, 0.5, 4, col, { dur: 0.4 }); E.shake = Math.max(E.shake, 0.45); } })); }
  await Promise.all(all); sfx.heavy(); await wait(0.2); }
// 혜성 낙하: 왕이 가리킨 길을 따라 거대한 혜성이 비스듬히 쓸고 지나가요
async function cometFall(bv, hexes){ if(!hexes.length) return; sfx.meteor(); screenFlash('#fff4d0', 0.35, 0.3); const ord = hexes.slice().sort((a, b) => { const pa = P3(a.q, a.r), pb = P3(b.q, b.r); const o = bv.ch.obj.position; return Math.hypot(pa.x - o.x, pa.z - o.z) - Math.hypot(pb.x - o.x, pb.z - o.z); });
  const m = meteorMesh(0xffd870); m.scale.setScalar(2.4); const a = P3(ord[0].q, ord[0].r), b = P3(ord[ord.length - 1].q, ord[ord.length - 1].r); E.scene.add(m); let li = 0;
  await tween(0.7, k => { m.position.set(a.x + (b.x - a.x) * k, a.y + 6 * (1 - k) + 0.8, a.z + (b.z - a.z) * k); m.rotation.z = -1.1; while(li < ord.length && li / ord.length <= k){ const p = P3(ord[li].q, ord[li].r); FX.burst(p.x, p.y + 0.6, p.z, li % 2 ? 0xffd870 : 0xffa060, 1.8, 0.4); FX.shock(p.x, p.z, S * 0.8, 0xffd870, { y: p.y + 0.1 }); li++; } });
  E.scene.remove(m); E.shake = Math.max(E.shake, 0.7); sfx.heavy(); await wait(0.3); }
// 오로라 장막: 하늘에서 초록·보랏빛 빛의 장막이 물결처럼 칸마다 내려앉아요
async function auroraCurtain(bv, hexes){ if(!hexes.length) return; sfx.aurora(); const o = bv.ch.obj.position; FX.pillar(o.x, o.z, 0.5, 7, 0x7affc8, { dur: 0.6 }); screenFlash('#c8ffe8', 0.35, 0.35); await wait(0.25);
  const ord = hexes.slice().sort((a, b) => P3(a.q, a.r).x - P3(b.q, b.r).x); for(const [i, h] of ord.entries()){ const p = P3(h.q, h.r); FX.pillar(p.x, p.z, 0.42, 7, [0x5affb0, 0x7ad8ff, 0xb08cff][i % 3], { dur: 0.55 }); if(i % 2 === 1) await wait(0.03); }
  await wait(0.12); E.shake = Math.max(E.shake, 0.6); sfx.heavy(); for(const h of hexes){ const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.8, 0x9affd8, { y: p.y + 0.1 }); FX.shards(p.x, p.y + 0.5, p.z, 0xeef8ff, 3, 0.5); } await wait(0.3); }
// 빛 굴절: 군주의 칼날에서 꺾인 햇빛이 세 갈래로 칸마다 꽂혀요
async function refractBeams(bv, hexes){ if(!hexes.length) return; sfx.glare(); const o = bv.ch.obj.position; FX.burst(o.x, o.y + 2.6, o.z, 0xfff4c0, 2.4, 0.5); screenFlash('#fffbe0', 0.4, 0.3);
  for(const [i, h] of hexes.entries()){ const p = P3(h.q, h.r); FX.pillar(p.x, p.z, 0.32, 4, i % 2 ? 0xfff0a0 : 0xb8f0ff, { dur: 0.45 }); if(i % 3 === 0) await wait(0.03); }
  await wait(0.15); E.shake = Math.max(E.shake, 0.7); sfx.heavy(); for(const h of hexes){ const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.8, 0xfff0a0, { y: p.y + 0.1 }); FX.shards(p.x, p.y + 0.5, p.z, 0xc8f4ff, 4, 0.5); } await wait(0.3); }
// 불꽃놀이: 왕이 쏜 폭죽이 하늘에서 영웅 자리마다 여러 색으로 터져요
async function fireworkRain(bv, hexes){ if(!hexes.length) return; sfx.firework(); const o = bv.ch.obj.position; FX.pillar(o.x, o.z, 0.35, 6, 0xffb060, { dur: 0.6 }); await wait(0.35); const cols = [0xff6a3a, 0xffd060, 0xff8ab0, 0x8ad8ff, 0xb08cff];
  for(const [i, h] of hexes.entries()){ const p = P3(h.q, h.r); for(let k = 0; k < 3; k++) FX.burst(p.x + (k - 1) * 0.4, p.y + 3.2 + k * 0.4, p.z, cols[(i + k) % cols.length], 2.6, 0.6); FX.pillar(p.x, p.z, 0.4, 3, cols[i % cols.length], { dur: 0.4 }); }
  await wait(0.2); E.shake = Math.max(E.shake, 0.7); sfx.heavy(); screenFlash('#ffe0b0', 0.35, 0.3); for(const h of hexes){ const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 1.0, 0xffb060, { y: p.y + 0.1 }); FX.shards(p.x, p.y + 0.5, p.z, 0xffd060, 5, 0.5); } await wait(0.3); }
// 울림 화음: 지휘자에게서 소리 물결 고리가 겹겹이 퍼져 예고 띠에서 터져요
async function chordWave(bv, hexes){ if(!hexes.length) return; sfx.song(); screenFlash('#bfeaff', 0.3, 0.3); const o = bv.ch.obj.position; const ps = hexes.map(h => P3(h.q, h.r)); const far = Math.max(...ps.map(p => Math.hypot(p.x - o.x, p.z - o.z)));
  FX.pillar(o.x, o.z, 0.4, 4.5, 0x8ad8ff, { dur: 0.6 }); FX.burst(o.x, o.y + 3.2, o.z, 0xc8f0ff, 2.4, 0.5); await wait(0.15);
  for(let k = 0; k < 4; k++){ FX.shock(o.x, o.z, far * (0.4 + k * 0.22), k % 2 ? 0xffffff : 0x8ad8ff, { y: o.y + 0.6, dur: 0.45 + k * 0.08 }); await wait(0.07); }
  E.shake = Math.max(E.shake, 0.7); sfx.heavy(); for(const [i, p] of ps.entries()){ FX.shock(p.x, p.z, S * 0.9, 0x8ad8ff, { y: p.y + 0.1 }); FX.pillar(p.x, p.z, 0.35, 2.6, 0xc8f0ff, { dur: 0.5 }); if(i % 2 === 0) FX.shards(p.x, p.y + 0.6, p.z, 0x8ad8ff, 4, 0.5); } await wait(0.3); }
async function scytheSweep(bv, hexes){ if(!hexes.length) return; sfx.harvest(); screenFlash('#fff0a0', 0.25, 0.25); const o = bv.ch.obj.position; const ps = hexes.map(h => P3(h.q, h.r)); const c = ps.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / ps.length);
  const face = Math.atan2(c.x - o.x, c.z - o.z); FX.slash(o.x, o.z, face, S * 6.2, 150, 0xffe070, { y: o.y + 0.9, dur: 0.5, width: 0.4 }); FX.slash(o.x, o.z, face, S * 5.2, 140, 0xffffff, { y: o.y + 0.8, dur: 0.45, width: 0.25 });
  await wait(0.22); E.shake = Math.max(E.shake, 0.8); sfx.heavy(); for(const p of ps){ FX.shock(p.x, p.z, S * 0.9, 0xffe070, { y: p.y + 0.1 }); } for(const p of ps.filter((_, i) => i % 2 === 0)) FX.shards(p.x, p.y + 0.5, p.z, 0x9ae87a, 4, 0.5); await wait(0.3); }
// 시간 역류: 판 가운데 위에 큰 금빛 시계가 떠올라 바늘이 거꾸로 한 바퀴 돌아요
async function rewindClock(){ const c = E.boardCenter.clone(); const grp = new THREE.Group(); grp.position.set(c.x, 4.5, c.z); grp.rotation.x = -Math.PI / 2 + 0.35; E.scene.add(grp);
  const gm = new THREE.MeshBasicMaterial({ color: 0xffd870, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.1, 6, 48), gm); grp.add(ring); const ticks = []; for(let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; const tk = new THREE.Mesh(new THREE.BoxGeometry(0.12, i % 3 ? 0.4 : 0.7, 0.02), gm); tk.position.set(Math.sin(a) * 2.95, Math.cos(a) * 2.95, 0); tk.rotation.z = -a; grp.add(tk); ticks.push(tk); }
  const mh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.6, 0.02), gm); mh.geometry.translate(0, 1.3, 0); grp.add(mh); const hh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.7, 0.02), gm); hh.geometry.translate(0, 0.85, 0); grp.add(hh);
  await tween(0.9, k => { gm.opacity = k < 0.2 ? k / 0.2 * 0.85 : k > 0.75 ? (1 - k) / 0.25 * 0.85 : 0.85; mh.rotation.z = k * Math.PI * 2; hh.rotation.z = 0.8 + k * Math.PI * 0.5; grp.scale.setScalar(0.85 + k * 0.25); });
  E.scene.remove(grp); grp.traverse(o => { if(o.geometry) o.geometry.dispose(); }); gm.dispose(); }
async function timeSlash(bv, hexes){ if(!hexes.length) return; sfx.toll(); screenFlash('#f4e0a8', 0.3, 0.3); const ps = hexes.map(h => P3(h.q, h.r));
  for(const [i, p] of ps.entries()){ FX.slash(p.x, p.z, i * 1.1, S * 0.95, 300, i % 2 ? 0xe8c060 : 0xd8b0ff, { y: p.y + 0.6, dur: 0.4, flip: i % 2 === 1 }); if(i % 3 === 0) FX.shards(p.x, p.y + 1, p.z, 0xf4e0a8, 4, 0.5); }
  await wait(0.25); E.shake = Math.max(E.shake, 0.8); sfx.heavy(); for(const p of ps) FX.shock(p.x, p.z, S * 1.1, 0xe8c060, { y: p.y + 0.1 }); await wait(0.3); }
async function tailSlam(bv, hexes){ if(!hexes.length) return; sfx.spout(); screenFlash('#bfe0ff', 0.3, 0.25); const ps = hexes.map(h => P3(h.q, h.r)); const c = ps.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / ps.length);
  const m = new THREE.MeshStandardMaterial({ color: 0x4a5e7a, roughness: 0.7, flatShading: true }); const T = new THREE.Group(); for(const sd of [-1, 1]){ const fl = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), m); fl.scale.set(1.6, 0.3, 2.8); fl.position.set(0, 0, sd * 2.2); fl.rotation.y = sd * 0.45; T.add(fl); } const st = new THREE.Mesh(new THREE.ConeGeometry(1.2, 4, 10), m); st.position.y = 2.2; T.add(st);
  T.position.set(c.x, c.y + 9, c.z); E.scene.add(T); await tween(0.45, k => { T.position.y = c.y + 0.4 + 8.6 * (1 - k * k); T.rotation.z = (1 - k) * 0.8; });
  E.shake = 1.0; sfx.heavy(); for(const p of ps){ FX.shock(p.x, p.z, S * 1.1, 0x8ac8ff); FX.shards(p.x, p.y + 0.4, p.z, 0xe8f4ff, 5, 0.5); } await wait(0.25);
  await tween(0.4, k => { T.position.y = c.y + 0.4 + k * 6; }); E.scene.remove(T); T.traverse(o => { if(o.geometry) o.geometry.dispose(); }); m.dispose(); }
// 얼음 기차: 줄 끝에서 끝까지 기차가 달려 지나가요(경적·눈보라·흔들림)
async function runTrain(hexes, dir = 1, fast, big){ if(!hexes || !hexes.length) return; const ps = hexes.map(h => P3(h.q, h.r)).sort((a, b) => a.x - b.x); const y = ps.reduce((a, p) => Math.max(a, p.y), 0), z = ps[0].z;
  const x0 = (dir > 0 ? ps[0].x : ps[ps.length - 1].x) - dir * 6, x1 = (dir > 0 ? ps[ps.length - 1].x : ps[0].x) + dir * 7; const tr = trainMesh(); const SC = big ? 2.3 : 1.8; tr.scale.setScalar(SC); if(big) tr.traverse(o => { if(o.isMesh && o.material.emissive){ o.material = o.material.clone(); o.material.emissive = new THREE.Color(0x3a8ac8); o.material.emissiveIntensity = 0.35; } }); tr.rotation.y = dir > 0 ? 0 : Math.PI; tr.position.set(x0, y, z); E.scene.add(tr);
  sfx.train(); const hit = new Set(); E.shake = Math.max(E.shake, 0.3);
  await tween(fast ? 0.8 : 1.1, k => { const x = x0 + (x1 - x0) * k; tr.position.x = x; tr.position.y = y + Math.abs(Math.sin(k * 40)) * 0.03; const fr = Math.floor(k * 30); if(fr !== tr.userData.fr){ tr.userData.fr = fr; FX.glow(x + dir * 0.6 * SC, y + 1.5 * SC, z + (Math.random() - 0.5) * 0.3, 0xffffff, 1.0 + Math.random() * 0.8, 0.7); if(fr % 2) FX.shards(x - dir * 3.2 * SC, y + 0.2, z, big ? 0xffb060 : 0xf4f8ff, 4, 0.5); } ps.forEach((p, i) => { if(!hit.has(i) && (x - p.x) * dir > 0){ hit.add(i); FX.shards(p.x, p.y + 0.5, p.z, 0xe8f4ff, 6, 0.5); FX.shock(p.x, p.z, S * 0.8, 0xcfe8ff); } }); });
  E.scene.remove(tr); tr.traverse(o => { if(o.geometry) o.geometry.dispose(); }); }
// 종이 바람 장군 2단계: 부챗살 세 줄을 따라 종이 돌풍이 휩쓸어요
async function fanGust(bv, hexes){ if(!hexes.length) return; sfx.gust(); screenFlash('#fff4e0', 0.3, 0.25); const o = P3(bv.u.q, bv.u.r);
  const objs = []; const mat = new THREE.MeshBasicMaterial({ color: 0xfff4e8, side: THREE.DoubleSide, transparent: true, opacity: 0.95 });
  for(const h of hexes){ const p = P3(h.q, h.r); for(let i = 0; i < 3; i++){ const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.22), mat); m.position.set(o.x, o.y + 1.2, o.z); m.userData = { p, d: Math.hypot(p.x - o.x, p.z - o.z) / 14 + i * 0.05, sp: Math.random() * 6 }; E.scene.add(m); objs.push(m); } }
  await tween(0.6, k => { for(const m of objs){ const u = m.userData; const kk = Math.min(1, Math.max(0, (k - u.d) / 0.55)); m.position.set(o.x + (u.p.x - o.x) * kk, o.y + 1.2 + (u.p.y + 0.6 - o.y - 1.2) * kk + Math.sin(kk * Math.PI) * 0.8, o.z + (u.p.z - o.z) * kk); m.rotation.set(k * 9 + u.sp, k * 7, k * 5); } });
  E.shake = 0.7; sfx.heavy(); for(const h of hexes){ const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.9, 0xffc8a8); pageFlurry(p.x, p.y + 0.6, p.z, 3, 0xfff4e8, null, 0.6); }
  for(const m of objs){ E.scene.remove(m); m.geometry.dispose(); } mat.dispose(); await wait(0.2); }
// 별망치 대장장이 2단계: 하늘에서 거대한 별망치가 모루마다 내리쳐요
async function starHammer(bv, hexes){ if(!hexes.length) return; let tg = hexes.filter(h => (B.tile(h.q, h.r) || {}).anvil); if(!tg.length) tg = [hexes[Math.floor(hexes.length / 2)]];
  const iron = new THREE.MeshStandardMaterial({ color: 0x4a4a56, metalness: 0.8, roughness: 0.3, flatShading: true }); const glowM = new THREE.MeshBasicMaterial({ color: 0xffc060, toneMapped: false }); const wood = new THREE.MeshStandardMaterial({ color: 0x6a4a32, flatShading: true }); const objs = [];
  sfx.rumble(); tg.forEach((h, i) => { const p = P3(h.q, h.r); const g = new THREE.Group(); const head = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.8, 0.8), iron); g.add(head); const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), glowM); st.position.z = 0.42; g.add(st); const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3, 6), wood); hd.position.y = 1.9; g.add(hd);
    g.position.set(p.x, p.y + 7, p.z); g.rotation.y = i * 0.7; g.userData = { p, d: i * 0.06 }; E.scene.add(g); objs.push(g); });
  await tween(0.42, k => { for(const g of objs){ const u = g.userData; const kk = Math.min(1, Math.max(0, (k - u.d) / (1 - u.d))); g.position.y = u.p.y + 0.45 + 6.55 * (1 - kk * kk); g.rotation.z = (1 - kk) * 0.6; } });
  E.shake = 1.1; screenFlash('#ffe0b0', 0.4, 0.3); sfx.heavy(); sfx.anvil(); for(const g of objs){ const p = g.userData.p; FX.shards(p.x, p.y + 0.4, p.z, 0xffb050, 14, 0.7); FX.shock(p.x, p.z, S * 2.2, 0xffa040); FX.burst(p.x, p.y + 0.5, p.z, 0xff8a30, 2.2, 0.35); }
  await wait(0.3); tween(0.4, k => { for(const g of objs) g.position.y = g.userData.p.y + 0.45 + k * 5; }).then(() => { for(const g of objs){ E.scene.remove(g); g.traverse(c => { if(c.geometry) c.geometry.dispose(); }); } iron.dispose(); glowM.dispose(); wood.dispose(); }); }
// 빛깔 군주 2단계: 하늘에서 물감 덩어리가 쏟아져 튀어요
async function paintFlood(bv, hexes){ if(!hexes.length) return; const ps = hexes.map(h => P3(h.q, h.r)); const pal = [0xff4a5a, 0xffc830, 0x3a7aff]; const geo = new THREE.SphereGeometry(0.42, 10, 8); const objs = [];
  screenFlash('#ffe8f4', 0.3, 0.25); sfx.prism();
  ps.forEach((p, i) => { const c = pal[i % 3]; const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.45, roughness: 0.15, metalness: 0.1, transparent: true })); m.position.set(p.x + (Math.random() - 0.5) * 0.6, p.y + 9 + Math.random() * 3, p.z + (Math.random() - 0.5) * 0.6); m.scale.set(0.9, 1.25, 0.9); m.userData = { p, c, y0: m.position.y, d: Math.random() * 0.25 }; E.scene.add(m); objs.push(m); });
  await tween(0.6, k => { for(const m of objs){ const u = m.userData; const kk = Math.min(1, Math.max(0, (k - u.d) / (1 - u.d))); m.position.y = u.y0 + (u.p.y + 0.3 - u.y0) * kk * kk; m.rotation.y = kk * 4; } });
  E.shake = 1.0; screenFlash('#fff0f8', 0.5, 0.35); sfx.splash();
  for(const m of objs){ const { p, c } = m.userData; FX.shock(p.x, p.z, S * 1.6, c); FX.shards(p.x, p.y + 0.3, p.z, c, 14, 0.8); FX.burst(p.x, p.y + 0.4, p.z, c, 2.2, 0.35); }
  await tween(0.45, k => { for(const m of objs){ m.scale.set(0.9 + k * 1.6, Math.max(0.05, 1.25 * (1 - k)), 0.9 + k * 1.6); m.position.y = m.userData.p.y + 0.1; m.material.opacity = 1 - k * 0.6; } });
  tween(0.5, k => { for(const m of objs) m.material.opacity = 0.4 * (1 - k); }).then(() => { for(const m of objs){ E.scene.remove(m); m.material.dispose(); } geo.dispose(); }); }
const _pfG = new THREE.PlaneGeometry(0.2, 0.26);
function pageFlurry(x, y, z, n = 8, col = 0xfff8e8, to = null, dur = 0.9){ const pm = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, depthWrite: false }); const list = [];
  for(let i = 0; i < n; i++){ const m = new THREE.Mesh(_pfG, pm); m.userData = { a: Math.random() * 6.28, r: 0.2 + Math.random() * 0.5, sp: 3 + Math.random() * 4, h: 1 + Math.random() * 1.5, d: Math.random() * 0.25 }; m.position.set(x, y, z); E.scene.add(m); list.push(m); }
  tween(dur, k => { for(const m of list){ const u = m.userData; const kk = Math.min(1, Math.max(0, (k - u.d) / (1 - u.d))); const a = u.a + kk * u.sp; let px = x + Math.cos(a) * u.r * (1 + kk), pz = z + Math.sin(a) * u.r * (1 + kk), py = y + Math.sin(kk * Math.PI) * u.h;
    if(to){ px += (to.x - x) * kk; pz += (to.z - z) * kk; py += (to.y - y) * kk; } m.position.set(px, py, pz); m.rotation.set(a * 2, a, kk * 6); } pm.opacity = k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25; }).then(() => { for(const m of list) E.scene.remove(m); pm.dispose(); }); }
function screenFlash(col = '#fff', a = 0.5, dur = 0.3){ if(!_sfl){ _sfl = document.createElement('div'); _sfl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:40;opacity:0;mix-blend-mode:screen'; document.body.appendChild(_sfl); }
  _sfl.style.background = `radial-gradient(circle at 50% 45%, ${col} 0%, ${col}cc 35%, transparent 80%)`; tween(dur, k => { _sfl.style.opacity = String(a * (1 - k) * (1 - k)); }).then(() => { _sfl.style.opacity = '0'; }); }

/* ---------- 상태 ---------- */
let B = null, views = new Map(), busy = false, mode = 'idle', sel = null, pend = null, curU = null, mapIdx = 0;

/* ---------- 시작 ---------- */
async function boot(){
  initRenderer($('cv'));
  await loadAssets(p => { $('loadBar').style.width = (p * 100) + '%'; });
  $('loading').hidden = true; $('title').hidden = false;
  buildBoard(new Battle(MAPS[0], []), 1); // 제목 뒤 배경
  E.camYaw = -0.3; E.camPitch = 0.62;
  requestAnimationFrame(loop);
  window.ready = true;
}
let last = performance.now();
function loop(n){ if(!REC){ step(Math.min((n - last) / 1000, 0.05)); } last = n; requestAnimationFrame(loop); }
function step(dt){
  NOW += dt;
  for(let i = timers.length - 1; i >= 0; i--) if(timers[i].at <= NOW){ const t = timers.splice(i, 1)[0]; t.res(); }
  for(let i = tweens.length - 1; i >= 0; i--){ const w = tweens[i]; w.t += dt; const k = Math.min(1, w.t / w.dur); w.fn(k); if(k >= 1){ tweens.splice(i, 1); w.res(); } }
  if(!$('title').hidden || !$('team').hidden || !$('result').hidden) E.camYaw += dt * 0.04;
  for(const v of views.values()){ v.ch.mixer.update(dt); if(v.ch.flashT > 0){ v.ch.flashT -= dt; if(v.ch.flashT <= 0) unflash(v.ch); } }
  if(curU && views.get(curU.uid)){ const r = views.get(curU.uid).ch.ring; r.scale.setScalar(1 + Math.sin(NOW * 5) * 0.06); }
  stepWorld(dt);
  FX.updateFx(dt); updateSurf(NOW); updateGlints(NOW); updateTele(NOW); updateBoardLife(NOW, dt); updateCamera(dt);
  E.renderer.render(E.scene, E.camera);
  drawBars();
  if(REC) for(const id of ['cutin', 'bossin', 'banner']){ const el = $(id); if(el.hidden || el._v0 === undefined) continue; for(const a of el.getAnimations({ subtree: true })){ a.pause(); a.currentTime = (NOW - el._v0) * 1000; } }
  stepPreview(dt, NOW);
}
window.step = dt => step(dt);

/* ---------- 제목 ---------- */
$('goParty').onclick = () => { initAudio(); sfx.click(); playMusic(0); openWorld(); };
initMeta({ startBattle: i => startBattle(i) });

/* ---------- 전투 시작 ---------- */
function startBattle(i, partyOverride){
  mapIdx = i; const m = MAPS[i]; for(const id of ['title', 'world', 'team', 'result']) $(id).hidden = true;
  hideWorld();
  $('hud').hidden = false; document.documentElement.classList.add('nr-hide');
  B = new Battle(m, partyOverride || save.party, { seed: 11 + i, mods: battleMods(), elv: m.lv || 1, rally: m.boss ? ((save.rally || {})[m.id] || 0) : 0 });
  for(const v of views.values()) E.scene.remove(v.ch.obj); views.clear();
  document.querySelectorAll('.ubar').forEach(e => e.remove());
  for(const ov of E.overlays.values()) E.scene.remove(ov); E.overlays.clear(); FX.clearFx(); clearMarks(); clearTele();
  buildBoard(B, m.act || 1, 5 + i);
  for(const t of B.tiles.values()) if(t.surf) setSurf(t.q, t.r, t.surf, t.t === 'shallow');
  setStars(B.starList());
  setVents(B.ventList()); setVentHot(null); clearWalls(); setSnow(null); setCrystals(B.crystalList()); setDrip(null); setCloudWarn(null); setTimeWarn(0); setBeamWarn(null); setMirrorWarn(null);
  for(const u of B.units) spawnView(u);
  E.camYaw = -0.5; E.camPitch = 0.9;
  $('mName').textContent = m.name; $('mGoal').textContent = m.goal;
  $('mStars').innerHTML = m.stars.map(s => `<span>☆ ${s}</span>`).join('');
  const dn = ['오른쪽', '오른쪽 위', '왼쪽 위', '왼쪽', '왼쪽 아래', '오른쪽 아래'];
  if(m.wind !== undefined) $('mStars').innerHTML += `<span class="wind">🌬️ 3라운드마다 모래 폭풍 · ${dn[m.wind]}으로</span>`;
  if(B.map.boss && (save.rally || {})[B.map.id]) $('mStars').innerHTML += `<span class="wind">💪 재도전 격려 +${save.rally[B.map.id]}: 아군 공격 +${2 * save.rally[B.map.id]} · 방어 +${save.rally[B.map.id]} · 체력 +${8 * save.rally[B.map.id]}</span>`;
  { const bossU = B.units.find(x => x.boss); if(bossU && bossU.data.phase) $('mStars').innerHTML += `<span class="wind">👑 ${bossU.data.name}: 체력 절반에서 2단계 · 「${bossU.data.phase.sig}」 ${colName(bossU.data.phase.color || 0xff3b30)} 칸 예고 → 다음 차례에 떨어져요</span>`; }
  const duos = Object.keys(B.duos || {}); if(duos.length) $('mStars').innerHTML += duos.map(id => `<span class="wind">🤝 ${DUOS.find(d => d.id === id).name}</span>`).join('');
  playMusic(B.units.some(u => u.boss) ? 2 : 1);
  if(!B.units.some(u => u.boss)) showBanner(m.name, m.tip, 2.6);
  run();
}
function spawnView(u){
  const d = u.data;
  const ch = makeUnit(d.model, { kit: d.kit, hide: (d.hide || []).concat(u.boss && d.model === 'Skeleton_Mage' ? ['Skeleton_Mage_Hat'] : []), tint: d.tint, look: d.look, weapon: d.weapon, shield: d.shieldItem, scale: d.scale || 1, outline: u.side === 'ally' ? 0x1c2340 : 0x2a1418, gear: u.side === 'ally' ? gearVisual(u.id) : null });
  ch.ring.material.color.set(u.side === 'ally' ? 0x3d8bff : 0xff5a4e); ch.disc.material.color.set(u.side === 'ally' ? 0x3d8bff : 0xff5a4e);
  const { x, z } = hexPos(u.q, u.r); ch.obj.position.set(x, hexY(u.q, u.r), z); ch.obj.rotation.y = faceRot(u.face);
  E.scene.add(ch.obj); play(ch, 'Idle');
  if(u.boss) bossDeco(ch, d.phase ? d.phase.color : 0xffd27a, d.model === 'Skeleton_Mage' ? 2.2 : d.model === 'Skeleton_Minion' ? 2.0 : 2.45);
  const bar = document.createElement('div'); bar.className = 'ubar ' + u.side + (u.boss ? ' boss' : '');
  bar.innerHTML = `<div class="nm">${d.icon || ''} ${u.name}${u.star > 1 ? ` <i class="ust">${'★'.repeat(u.star)}</i>` : ''}</div><div class="hp"><b class="gh"></b><i></i><u class="pv"></u></div><div class="st"></div>`;
  $('bars').appendChild(bar);
  views.set(u.uid, { ch, u, bar });
}
const faceRot = f => { const a = [0, 1, 2, 3, 4, 5][f] * Math.PI / 3; return Math.PI / 2 + a; };
function drawBars(){
  for(const v of views.values()){
    const u = v.u; const p = v.ch.obj.position.clone(); p.y += 2.5 * (u.data.scale || 1);
    const s = toScreen(p);
    v.bar.style.display = (!u.alive && !v.dying) || !s.vis || $('hud').hidden ? 'none' : '';
    v.bar.style.transform = `translate(${s.x}px, ${s.y}px) translate(-50%, -100%)`;
  }
}
function refreshBar(u){
  const v = views.get(u.uid); if(!v) return;
  const w = (u.hp / u.maxhp * 100) + '%';
  v.bar.querySelector('.hp i').style.width = w; v.bar.querySelector('.hp .gh').style.width = w;
  v.bar.querySelector('.st').innerHTML = Object.keys(u.st).map(k => STATUS[k] ? `<span title="${STATUS[k].name}">${STATUS[k].icon}${u.st[k] > 1 && u.st[k] < 9 ? '<sub>' + u.st[k] + '</sub>' : ''}</span>` : '').join('');
  v.bar.classList.toggle('cur', curU === u);
}

// 고른 대상의 체력 막대에 깎일 만큼 미리 깜빡이기
function clearMarks(){ clearMarksE(); clearHpPreview(); }
function clearHpPreview(){ for(const v of views.values()){ const e = v.bar.querySelector('.hp .pv'); e.style.width = '0'; v.bar.classList.remove('pvk', 'pvh'); } }
function hpPreview(hits){
  clearHpPreview();
  for(const h of hits){ const v = views.get(h.u.uid); if(!v) continue; const e = v.bar.querySelector('.hp .pv'); const u = h.u;
    if(h.amt){ const a = Math.min(h.amt, u.hp); e.style.left = ((u.hp - a) / u.maxhp * 100) + '%'; e.style.width = (a / u.maxhp * 100) + '%'; v.bar.classList.toggle('pvk', h.amt >= u.hp); }
    else if(h.heal){ const a = Math.min(h.heal, u.maxhp - u.hp); e.style.left = (u.hp / u.maxhp * 100) + '%'; e.style.width = (a / u.maxhp * 100) + '%'; v.bar.classList.add('pvh'); } }
}
/* ---------- 전투 흐름 ---------- */
async function run(){
  await play_(B.flush());
  await mechIntro(B.map);
  const boss = B.units.find(u => u.boss && u.alive); if(boss){ await bossIntro(views.get(boss.uid)); showBanner(B.map.name, B.map.tip, 2.6); }
  while(!B.over){
    const u = B.nextTurn();
    const evs = B.flush();
    await play_(evs);
    if(!u || B.over) break;
    curU = u; for(const x of B.units) refreshBar(x);
    renderTimeline(); renderUnit(u);
    focus(u);
    if(u.side === 'ally' && !REC_AUTO){ await playerTurn(u); }
    else { $('tip').hidden = true; await aiTurn(u); }
    B.endTurn(u); await play_(B.flush());
    clearMarks();
  }
  curU = null;
  await wait(0.6);
  showResult();
}
let REC_AUTO = false;
/* 필살기 연출: 화면을 어둡게, 대각선 띠에 큰 얼굴 초상과 기술 이름, 카메라를 영웅 쪽으로 당겨요 */
// 지형 기믹 첫 만남: 그림 + 한 줄 규칙 카드 (한 번만)
const MECH = {
  storm: { t: '모래 폭풍', i: '🌬️', d: '3라운드마다 모두가 바람 방향으로 1칸 밀려요. 물·낭떠러지 쪽에 서지 마세요.', svg: { c: 0xe0b070, arrow: 1 } },
  tide: { t: '밀물', i: '🌊', d: '2라운드마다 물가에 물웅덩이가 차올라요. 젖은 적은 번개에 기절, 서리에 얼어요.', svg: { c: 0x3fa8e0, edge: 1 } },
  stars: { t: '별빛 칸', i: '✨', d: '별빛 칸에 서면 그 차례 피해 +30%. 3라운드마다 별빛 칸이 자리를 옮겨요.', svg: { c: 0x9a86e8, dots: 1 } },
  vents: { t: '분화구', i: '🌋', d: '분화구가 붉게 달아오르면 다음 라운드에 둘레 1칸으로 용암이 뿜어져요.', svg: { c: 0xff6a2a, ring: 1 } },
  snow: { t: '눈보라', i: '🌨️', d: '파란 두 줄이 예고되면 다음 라운드에 눈보라가 몰아쳐요(피해·둔화, 젖으면 빙결). 적도 맞아요.', svg: { c: 0x3f7bff, rows: 1 } },
  sky: { t: '구름 정원과 낭떠러지', i: '☁️', d: '빈 하늘이나 판 끝으로 밀리면 추락(12 피해+기절). 구름 칸은 3라운드마다 사라지고 반대쪽 구름이 나타나요(빨강 예고).', svg: { c: 0x5ad0ff, sky: 1 } },
  mirror: { t: '거울 칸과 거울 건너기', i: '🪞', d: '은빛 거울 칸 위에선 원거리 공격이 반사돼 쏜 쪽이 절반을 맞아요. 2라운드마다(보라 예고) 거울 칸 위 모두가 판 반대편 거울 자리로 옮겨져요. 적은 기절!', svg: { c: 0xb87aff, mirror: 1 } },
  harbor: { t: '등대 빛줄기와 깊은 바다', i: '🗼', d: '등대는 3라운드마다 돌아가며 빛줄기를 쏴요. 주황 줄 예고 다음 라운드에 그 줄 위 모두가 8 피해+1칸 밀림. 지나간 자리엔 별빛(아군 피해 +30%). 깊은 바다로 밀리면 10 피해!', svg: { c: 0xffb040, harbor: 1 } },
  sands: { t: '빠른 시간과 느린 시간', i: '⏳', d: '금빛 칸(⏩)에 서면 가속, 푸른 칸(⏪)에 서면 둔화. 3라운드마다 모래시계가 뒤집혀 두 칸이 서로 바뀌어요.', svg: { c: 0xf0c040, sands: 1 } },
  dawn: { t: '새벽빛과 그림자', i: '🌅', d: '해는 동쪽(오른쪽)부터 떠요. 매 라운드 새벽빛이 2줄씩 서쪽으로 번져요. 빛 속 아군은 피해 +30%, 그림자 속 적은 수호(받는 피해 감소)를 얻어요.', svg: { c: 0xffc040, dawn: 1 } },
  dreamsea: { t: '잠든 별', i: '⭐', d: '모래 위 잠든 별 칸을 밟으면 별이 깨어나요. 둘레 1칸의 적은 잠들고(기절), 아군은 별빛(피해 +30%)을 받아요. 깨어난 별은 3라운드 쉬었다 다시 잠들어요. 적이 먼저 밟으면 아군이 잠드니 조심!', svg: { c: 0xffd860, dreamsea: 1 } },
  whale: { t: '고래 숨구멍 물기둥', i: '🐋', d: '고래 등의 숨구멍은 3라운드마다(예고 뒤) 물기둥을 뿜어요. 구멍 위 적은 10 피해+기절, 아군은 8 회복+별빛! 구멍 둘레의 적은 바깥으로 1칸 밀려나며 젖어요. 아군은 구멍 위로, 적은 구멍 곁으로 몰아넣으세요.', svg: { c: 0xbfe0ff, whale: 1 } },
  stilled: { t: '종소리와 되감기', i: '🔔', d: '성의 종은 3라운드마다(예고 뒤) 울려요. 예고 때 모두가 선 자리에 모래시계 표시가 남고, 종이 울리면 그 자리로 되감겨요. 되감긴 적은 8 피해+둔화, 되감긴 아군은 6 회복+수호! 멈춘 시계 석상 칸 위에 선 이는 되감기지 않고, 아군이면 별빛을 받아요. 예고가 뜨면 적을 멀리 끌어내세요.', svg: { c: 0xe8c060, stilled: 1 } },
  sprout: { t: '별 덩굴과 별 수확', i: '🌱', d: '별 씨앗 칸에서 매 라운드 별 덩굴이 가까운 적 쪽으로 한 칸씩 자라요. 덩굴 위 적은 4 피해+둔화, 아군은 3 회복. 3라운드마다(예고 뒤) 별 수확: 덩굴 위 적은 10 피해+기절, 아군은 별빛! 수확하면 씨앗만 남고 덩굴은 다시 자라요. 적을 덩굴로 몰아넣으세요.', svg: { c: 0xffe070, sprout: 1 } },
  glassdune: { t: '신기루와 눈부심', i: '🌫️', d: '신기루 칸 위에 선 이는 상대의 공격을 한 번 흘려보내요(그 신기루는 사라졌다가 3라운드 뒤 다시 피어요). 3라운드마다(예고 뒤) 한낮의 눈부심: 신기루 바로 둘레 칸의 적은 8 피해+표식, 아군은 별빛! 눈부심 같은 지형 피해는 흘려보낼 수 없어요.', svg: { c: 0xfff0a0, glassdune: 1 } },
  glacier: { t: '얇은 얼음과 오로라', i: '🌌', d: '얇은 얼음 칸 위에서 상대에게 맞으면 얼음에 금이 가고, 두 번째에 깨져 빠져요! 빠진 적은 9 피해+기절, 빠진 아군도 4 피해+둔화. 깨진 자리는 3라운드 동안 지나갈 수 없는 크레바스가 돼요. 3라운드마다(예고 뒤) 오로라: 얼음 위 적은 얼음이 단번에 깨져 빠지고, 얼음 위 아군은 6 회복+별빛! 적을 얼음 위로 밀거나 끌어오세요.', svg: { c: 0x7affc8, glacier: 1 } },
  observatory: { t: '망원경과 유성우', i: '🔭', d: '망원경 칸 위에 선 이는 가장 가까운 상대를 겨눠요. 3라운드마다(예고 뒤) 겨눈 자리와 둘레에 유성이 떨어져요! 아군이 겨눈 유성(금빛)은 적에게 10 피해+화상, 적이 겨눈 유성(붉은빛)은 아군에게 6 피해. 예고 때 떨어질 자리가 정해지니, 아군은 붉은 칸에서 비키고 적은 금빛 칸에 붙잡아 두세요.', svg: { c: 0xffd870, observatory: 1 } },
  marsh: { t: '반딧불 떼', i: '✨', d: '반딧불 떼는 매 라운드 가장 가까운 적 쪽으로 한 칸씩 날아가요(화살표가 다음 칸, 붉은 화살표면 곧 쏘아요). 적에게 닿으면 6 피해+둔화를 주고 흩어졌다가 2라운드 뒤 처음 자리에 다시 모여요. 라운드 시작에 반딧불 떼 위에 선 아군은 4 회복+별빛! 적을 반딧불 쪽으로 몰아 보세요.', svg: { c: 0xd8ff6a, marsh: 1 } },
  chubun: { t: '낮밤 맞추는 메밀꽃', i: '🌼', d: '❋는 메밀꽃 무리예요. 무리 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 낮과 밤을 같게 맞춰요. 4칸 안에서 가장 멀쩡한(체력 비율이 높은) 적에게 달빛 꽃잎이 날아가고, 4칸 안 가장 다친 아군은 햇살로 3 나아요. 그 적이 그 아군보다 훨씬 멀쩡하면(체력 비율 차이 30% 넘게) 저울이 기울어 꽃잎이 두 배에 느려져요(보스는 피해만). 적이 곁에 더 많으면 곁 아군이 다쳐요. 빨간 고리가 꽃잎 맞을 적(보라면 두 배), 노란 고리가 나을 아군이에요.', svg: { c: 0xf4f0ff, chubun: 1 } },
  baengno: { t: '감고 조이는 포도 덩굴', i: '🍇', d: '❧는 포도 시렁이에요. 시렁 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 덩굴손이 4칸 안 적에게 뻗어 감아요(바위는 돌아가요). 처음 감긴 적은 맞고 느려지고, 이미 감겨 있던 적은 꽉 조여 크게 맞고 기절해요(보스는 느려짐). 덩굴은 감긴 적을 먼저 골라요. 덩굴이 뻗으면 시렁 곁 아군은 이슬로 2 나아요. 적이 곁에 더 많으면 곁 아군이 다쳐요. 초록 테두리가 덩굴 길, 빨간 고리가 감을 적, 보라 고리가 조일 적이에요.', svg: { c: 0xb88ad8, baengno: 1 } },
  cheoseo: { t: '빙글 도는 모기향', i: '🌀', d: '⍟는 모기향이에요. 모기향 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 연기를 피워요. 연기는 모기향이 가리키는 쪽을 가운데로 세 줄, 3칸씩 부채꼴로 퍼지고 그 안 적은 맵게 맞고 느려져요(보스는 피해만). 피운 뒤엔 모기향이 시계 방향으로 한 칸 돌아, 다음 라운드엔 옆 부채꼴로 퍼져요. 적이 곁에 더 많으면 곁 아군이 다쳐요. 회보라 테두리가 다음 연기 자리, 빨간 고리가 맞을 적이에요.', svg: { c: 0x9ad06a, cheoseo: 1 } },
  gaeul: { t: '귀뚜라미 울음', i: '🦗', d: '⛬는 귀뚜라미예요. 귀뚜라미 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 가장 가까운 적 쪽으로 한 칸 폴짝 뛰고 울어서 3칸 안 적을 때려요. 여러 마리 울음이 한 적에게 겹치면 훨씬 크게 맞고, 두 마리면 느려지고 세 마리면 기절해요(보스는 느려짐). 적이 곁에 더 많으면 곁 아군이 다쳐요. 적 발밑 고리가 굵고 붉을수록 울음이 많이 겹친 거예요.', svg: { c: 0xe8b84a, gaeul: 1 } },
  gyegok: { t: '평상 물수제비', i: '🪵', d: '⛾는 계곡 평상이에요. 평상 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 물수제비를 떠요. 4칸 안 가장 가까운 적을 먼저 맞히고, 거기서 2칸 안 다른 적에게 차례로 통통 튕겨요. 평상 곁 친구가 많을수록 더 많이(최대 4번) 튕기고, 뒤로 갈수록 약해져요. 세 번 넘게 튕기면 마지막 적은 기절해요(보스는 느려짐). 적이 곁에 더 많으면 곁 아군이 다쳐요. 물빛 점선이 돌이 튕길 길, 빨간 고리가 기절할 적이에요.', svg: { c: 0x4ab8a8, gyegok: 1 } },
  soseo: { t: '처마 끝 낙숫물', i: '💧', d: '⛁는 처마 끝이에요. 처마 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 낙숫물이 3칸 안 적 하나에 똑 떨어져요. 지난번에 맞힌 적이 아직 3칸 안에 있으면 또 그 적에게 떨어져 방울이 쌓이고 점점 세져요. 세 방울째는 느려지게, 네 방울째는 댓돌을 뚫듯 기절시켜요(보스는 느려짐). 적이 곁에 더 많으면 곁 아군이 다치고 방울이 0으로 돌아가요. 파란 점선이 낙숫물이 떨어질 적, 굵은 빨간 고리면 네 방울째예요.', svg: { c: 0x5a9ad8, soseo: 1 } },
  haji: { t: '해바라기', i: '🌻', d: '✺는 해바라기예요. 해바라기 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 씨앗이 하나 여물고(최대 3), 씨앗 수만큼 4칸 안 가까운 적에게 하나씩 톡 쏘아요. 오래 지킬수록 세져요. 적이 곁에 더 많으면 씨앗이 모두 떨어지고 곁 아군이 다쳐요. 금빛 점선이 씨앗이 날아갈 길이에요.', svg: { c: 0xf8c83a, haji: 1 } },
  mangjong: { t: '낫 꽂은 볏단', i: '🌾', d: '⚚는 낫 꽂은 볏단이에요. 볏단 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 낫이 휙 날아가 3칸 안에서 체력 비율이 가장 낮은 적을 베어요. 체력이 절반 아래인 "익은" 적은 훨씬 크게 베여요. 그 적이 쓰러지면 볏단 2칸 안 아군이 2 회복하고 빨라져요. 적이 곁에 더 많으면 곁 아군이 다쳐요. 금빛 점선이 낫이 날아갈 길, 굵은 빨간 고리가 익은 적이에요.', svg: { c: 0x6ab84a, mangjong: 1 } },
  soman: { t: '맷돌', i: '🪨', d: '⛭는 맷돌이에요. 맷돌 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 맷돌이 드르륵 돌아 2칸 안 적을 모두 갈아요. 맷돌 바로 곁에 붙은 적은 크게 맞고 기절해요(보스는 피해만). 곁 아군은 보리밥으로 2 회복해요. 적이 곁에 더 많으면 곁 아군이 다쳐요. 금빛 점선 원이 맷돌 범위, 굵은 빨간 고리가 기절할 적이에요.', svg: { c: 0xd8b84a, soman: 1 } },
  ipha: { t: '이팝꽃', i: '🌳', d: '✽는 이팝나무예요. 나무 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 쌀밥 같은 꽃잎이 흩날려요. 3칸 안 아군은 모두 보호받고, 3칸 안 적 가운데 아군에게 붙어 있는 적은 모두 맞고 표식이 남아요(보스는 피해만). 붙은 적이 없으면 가장 가까운 적 하나만 조금 맞아요. 적이 곁에 더 많으면 곁 아군이 다쳐요. 하얀 점선 원이 꽃잎 범위, 빨간 고리가 맞을 적이에요.', svg: { c: 0xe8ecd8, ipha: 1 } },
  gogu: { t: '봄비 찻잎', i: '🌱', d: '❦는 봄비 머금은 차나무 싹이에요. 싹 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 빗방울이 튀어 2칸 안 적을 모두 적셔요(피해+젖음). 그리고 가장 가까운 적 쪽 빈 곁 칸에 새 싹이 돋아요(최대 6그루). 적이 곁에 더 많으면 곁 아군이 다쳐요. 청록 점선 원이 빗방울 범위, 연두 점선 고리가 새 싹 돋을 칸이에요.', svg: { c: 0x5aa86a, gogu: 1 } },
  cheongmyeong: { t: '버들피리', i: '🎶', d: '♬는 버들피리예요. 피리 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 피리 소리가 퍼져요. 3칸 안에서 2칸 안에 다른 적이 가장 많이 모인 적이 소리에 홀려, 가장 가까운 다른 적에게 쿵 부딪쳐요. 부딪힌 적은 크게, 홀린 적은 조금 다치고 느려져요. 곁 아군은 빨라져요. 적이 곁에 더 많으면 곁 아군이 다쳐요. 연두 점선이 홀릴 적, 주황 화살표가 부딪칠 적이에요.', svg: { c: 0x8ac85a, cheongmyeong: 1 } },
  chunbun: { t: '해달 장대', i: '🌗', d: '◐는 해와 달을 반반 단 장대예요. 장대 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 해와 달이 번갈아 비춰요. 홀수 라운드(낮)엔 해가 3칸 안 적을 모두 따갑게 비추고 표식을 남겨요. 짝수 라운드(밤)엔 달이 3칸 안 적을 조금 때리고 느리게 하며, 곁 아군은 3 회복하고 보호받아요. 적이 곁에 더 많으면 곁 아군이 다쳐요. 점선 원이 금색이면 다음은 낮, 남색이면 밤이에요.', svg: { c: 0xd8a83a, chunbun: 1 } },
  gyeongchip: { t: '개구리 굴', i: '🐸', d: '⍥는 겨울잠 자던 개구리 굴이에요. 굴 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 개구리가 폴짝 뛰어나가, 굴 4칸 안에서 곁에 다른 적이 가장 많이 모인 적에게 내려앉아요. 그 적은 크게, 곁 적들은 조금 맞고 모두 느려져요(보스는 피해만). 적이 곁에 더 많으면 곁 아군이 다쳐요. 연두 점선 포물선이 개구리가 뛸 길이에요.', svg: { c: 0x7aa83a, gyeongchip: 1 } },
  usu: { t: '봄 개울물', i: '🫧', d: '⏚는 얼음 풀린 물구멍이에요. 구멍 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 봄 개울물이 솟아 3칸 안 적을 모두 적시고(피해+젖음), 2~3칸 떨어진 적은 물살에 구멍 쪽으로 한 칸 끌려와요(보스 제외). 곁 아군은 화상·느려짐이 씻기고 2 회복해요. 적이 곁에 더 많으면 곁 아군이 다쳐요. 청록 점선 원이 물이 닿는 범위, 작은 화살표가 끌려올 적이에요.', svg: { c: 0x5aa88a, usu: 1 } },
  ipchun: { t: '입춘 복', i: '🧧', d: '⛫는 입춘첩 붙은 대문이에요. 대문 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 대문 3칸 안에서 적에게 가장 많이 둘러싸인 아군에게 봄 복이 내려 막기+2 회복, 그 아군 곁의 적 모두 혼나고 표식이 붙어요(보스는 피해만). 둘러싸인 아군이 없으면 대문에 가까운 아군 2칸 안 적 하나를 혼내요. 적이 곁에 더 많으면 곁 아군이 다쳐요. 금색 점선이 다음에 복이 내릴 아군이에요.', svg: { c: 0xc83a3a, ipchun: 1 } },
  daehan: { t: '얼음 조각상', i: '🧊', d: '⛋는 얼음 조각상이에요. 조각상 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 한 단계씩 깎여요(곁 아군 둘 이상이면 두 단계, 구슬 셋이 단계). 다 깎이면 와장창 깨져 3칸 안 가까운 적 셋에게 얼음 조각이 날아가 맞히고 느리게 해요(보스는 피해만). 적이 곁에 더 많으면 한 단계 녹고 곁 아군이 다쳐요. 하늘색 점선이 이번에 깨질 조각상에서 조각이 날아갈 적이에요.', svg: { c: 0x4a7ab8, daehan: 1 } },
  sohan: { t: '천자문 읽기', i: '📖', d: '⊞는 서안(글 읽는 책상)이에요. 서안 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 천자문을 한 글자씩 읽어요(천→지→현 차례, 서안 위 배지가 다음 글자). 천: 2~3칸 떨어진 적 모두. 지: 곁 1칸 적+느려짐. 현: 5칸 안 가장 먼 적 하나+표식. 보스는 피해만. 적이 곁에 더 많으면 곁 아군이 혼나요. 글자 색 고리가 다음에 맞을 적이에요.', svg: { c: 0x6a5a8a, sohan: 1 } },
  daeseol: { t: '군고구마 나눔', i: '🍠', d: '⛀는 군고구마 통이에요. 통 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 4칸 안에서 체력이 가장 모자란 아군에게 군고구마를 던져 4 회복시키고, 그 아군 3칸 안 가까운 적 둘에게 뜨거운 김(피해+화상, 보스는 피해만)을 뿜어요. 적이 곁에 더 많으면 곁 아군이 데어요. 주황 점선이 다음에 고구마가 날아갈 아군이에요.', svg: { c: 0xb86a3a, daeseol: 1 } },
  soseol: { t: '눈덩이 굴리기', i: '☃️', d: '⬣는 눈 더미예요. 더미 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 여섯 방향 중 적이 가장 가까이 걸리는 줄(6칸, 바위에서 멈춤, 아군은 넘어감)로 눈덩이가 굴러가 처음 만난 적을 덮쳐요. 멀리 구를수록 세고 네 칸 넘게 구르면 기절(보스는 느려짐). 적이 곁에 더 많으면 아군 쪽으로 굴러요. 파란 화살표가 다음에 굴러갈 길이에요.', svg: { c: 0x8a9ab8, soseol: 1 } },
  ipdong: { t: '김장 품앗이', i: '🥬', d: '❖는 김장 대야예요. 대야 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 대야 곁 아군부터 서로 붙어 선 아군 줄(최대 4명)을 따라 매운 양념이 건너가요. 줄 아군에서 2칸 안 적마다 줄이 길수록 센 피해를 입고 화끈해져요(보스는 피해만). 적이 곁에 더 많으면 곁 아군이 매워요. 빨간 점선이 양념 줄, 빨간 고리가 맞을 적이에요.', svg: { c: 0xd83a3a, ipdong: 1 } },
  sanggang: { t: '국화 서리', i: '🌼', d: '✾는 서리 국화예요. 국화 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 서리가 한 칸씩 넓게 퍼져요(반지름 1→2→3). 서리 안 적은 피해를 입고 느려지고(보스는 피해만), 서리 안 아군은 보호막을 받아요. 적이 곁에 더 많으면 서리가 한 칸 녹고 곁 아군이 맞아요. 하얀 칸이 지금 서리, 하늘색 테두리가 다음에 퍼질 칸이에요.', svg: { c: 0x8a6ac8, sanggang: 1 } },
  chuseok: { t: '강강술래', i: '🌕', d: '✪는 달맞이 원이에요. 원 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 강강술래가 한 바퀴 돌아, 원 2칸 안 적에게 피해를 주고 원을 따라 한 칸 빙글 옮겨요(보스·막힌 칸은 제자리). 곁 아군은 빨라져요. 적이 곁에 더 많으면 곁 아군이 맞아요. 금색 고리와 화살표가 다음에 돌려질 적이에요.', svg: { c: 0xd8a83a, chuseok: 1 } },
  baekjung: { t: '풍물 장단', i: '🥁', d: '⊜는 풍물 북이에요. 북 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 장단이 한 마디씩 빨라지며(1→2→3) 2칸 안 적을 울려요. 장단이 빠를수록 세고, 세 번째 장단(한마당)엔 적이 기절해요(보스는 느려짐). 곁 아군은 조금 회복해요. 적이 곁에 더 많으면 장단이 끊기고 곁 아군이 맞아요. 금색 칸이 다음에 울릴 범위예요.', svg: { c: 0xb83a2a, baekjung: 1 } },
  chilseok: { t: '까치 떼', i: '🐦', d: '⋈는 까치 둥지예요. 둥지 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 까치 떼가 날아가 2~5칸 떨어진 가장 먼 적을 물어 피해를 주고 둥지 쪽으로 2칸 끌어와요(보스는 피해만). 곁 아군은 보호막을 받아요. 적이 곁에 더 많으면 가장 먼 아군이 쪼여요. 파란 고리와 점선이 다음에 물어 올 적이에요.', svg: { c: 0x3a4aa8, chilseok: 1 } },
  dano: { t: '그네 발차기', i: '🌿', d: '⊼는 창포 그네예요. 그네 곁 1칸(그네 위 포함)에 아군이 있고 적보다 적지 않으면 라운드마다 그네가 힘껏 굴러, 그네 줄 따라 좌우 5칸(바위에서 멈춤) 안 적을 차서 느리게 해요. 곁 아군은 빨라져요. 적이 곁에 더 많으면 그 줄의 아군이 맞아요. 분홍 칸과 화살표가 다음에 찰 줄이에요.', svg: { c: 0xe85a8a, dano: 1 } },
  monae: { t: '흘러가는 비구름', i: '🌧️', d: '⛆에서 비구름이 떠요. 라운드마다 구름 곁 1칸(구름 아래 포함)에 아군이 있고 적보다 적지 않으면, 구름이 가장 가까운 적 쪽으로 한 칸 흘러가 봄비를 뿌려요. 구름 아래와 둘레 1칸 적은 피해+젖음+느려짐, 아군은 회복해요. 적이 곁에 더 많으면 구름이 아군 쪽으로 가요. 구름을 따라가며 곁을 지키세요. 파란 칸과 화살표가 다음 비 자리예요.', svg: { c: 0x4a9ae8, monae: 1 } },
  daeboreum: { t: '쥐불 불 바퀴', i: '🔥', d: '❂는 쥐불 깡통이에요. 라운드마다 깡통 곁 1칸에 아군이 있고 적보다 적지 않으면 깡통이 빙빙 돌며 불 바퀴를 그려요. 바퀴 크기는 1칸에 곁 아군 수만큼 더해져 최대 3칸! 바퀴 안 적은 피해+화상, 곁 아군은 보호막을 얻어요. 적이 곁에 더 많으면 아군이 데어요. 주황 칸이 다음 불 바퀴 범위예요.', svg: { c: 0xd85a2a, daeboreum: 1 } },
  seollal: { t: '방패연 내리꽂기', i: '🪁', d: '⚐는 방패연 얼레예요. 라운드마다 얼레 곁 1칸에 아군이 있고 적보다 적지 않으면, 하늘에 뜬 방패연이 얼레에서 두 칸 떨어진 자리 중 적이 가장 많은 곳으로 휙 내리꽂혀요. 그 자리와 둘레 1칸 적은 피해+느려짐, 아군은 빨라져요. 적이 곁에 더 많으면 아군이 맞아요. 파란 칸이 다음에 꽂힐 자리예요.', svg: { c: 0x3a7ad8, seollal: 1 } },
  dongji: { t: '팥죽 뿌리기', i: '🥣', d: '⊗는 팥죽 끓는 가마솥이에요. 라운드마다 솥 곁 1칸에 아군이 있고 적보다 적지 않으면 팥죽을 뿌려요. 2칸 안 적은 피해를 입고 솥에서 먼 쪽으로 한 칸 밀려나고, 곁 아군은 따끈하게 회복해요. 적이 곁에 더 많으면 아군이 데어요. 붉은 칸이 다음에 팥죽이 튈 자리예요.', svg: { c: 0x8a2a2a, dongji: 1 } },
  snowpost: { t: '튕기는 편지', i: '✉️', d: '✉는 빨간 우체통이에요. 라운드마다 우체통 곁 1칸에 아군이 있고 적보다 적지 않으면 편지가 날아가요. 5칸 안 가장 가까운 적을 맞히고, 거기서 2칸 안 다음 적에게 튕겨 최대 세 명까지! 맞은 적은 피해+표식. 적이 곁에 더 많으면 가까운 아군이 맞아요. 빨간 점선이 다음 편지 길이에요.', svg: { c: 0xd83a3a, snowpost: 1 } },
  persimmon: { t: '홍시 철퍼덕', i: '🍅', d: '♣는 감나무예요. 라운드마다 감나무 곁 1칸에 아군이 있고 적보다 적지 않으면, 가장 가까운 적 자리에 홍시 떨어질 곳을 주황으로 찍어요. 다음 라운드 시작에 그 자리와 둘레 1칸에 홍시가 철퍼덕! 적은 피해+둔화, 아군은 회복. 적이 곁에 더 많으면 아군 자리를 보라로 찍어요.', svg: { c: 0xf07a20, persimmon: 1 } },
  sportsday: { t: '박 터뜨리기', i: '🎊', d: '⊛는 장대 위 박 바구니예요. 라운드마다 바구니 2칸 안에 아군이 있고 적보다 적지 않으면 오자미가 들어가요(아군 둘 이상이면 두 개, 바닥 파란 칸). 3개가 차면 박이 펑! 2칸 안 적은 피해+기절, 아군은 회복+신속. 적이 더 많으면 오자미가 하나 떨어져요.', svg: { c: 0x2a6ae8, sportsday: 1 } },
  melonfield: { t: '수박 서리', i: '🍉', d: '◒는 수박이에요. 익은 수박(연두 고리) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 수박을 쪼개요: 곁 아군 4 회복, 4칸 안 가까운 적 셋에게 수박씨 피해+둔화! 적이 곁에 더 많으면 서리당해 적이 회복해요. 쪼갠 수박은 2라운드 뒤 다시 익어요.', svg: { c: 0x2e9a3e, melonfield: 1 } },
  sakura: { t: '벚꽃잎 길', i: '🌸', d: '✿는 벚나무예요. 라운드마다 벚나무 곁 1칸에 아군이 있으면(적보다 적지 않게) 꽃바람이 6칸 안 가장 가까운 적 쪽으로 4칸 분홍 꽃잎 길을 깔아요. 깔리는 순간과 라운드 시작에 꽃잎 위 적은 피해+둔화, 아군은 회복+신속! 꽃잎 길은 2라운드 남아요.', svg: { c: 0xff8ab4, sakura: 1 } },
  icefish: { t: '얼음 낚시 구멍', i: '🎣', d: '⊚는 얼음 낚시 구멍이에요. 라운드마다 구멍 곁 1칸에 아군이 있으면(적보다 적지 않게) 입질이 와요(구멍 위 물고기 표시). 입질 2번이면 월척! 물고기가 튀어 올라 5칸 안 체력이 가장 많은 적을 철썩 때려 기절시키고, 곁 아군은 회복해요. 적이 곁에 더 많으면 미끼를 뺏겨 입질이 0이 돼요.', svg: { c: 0x3aa8e8, icefish: 1 } },
  sledhill: { t: '눈썰매 출발대', i: '🛷', d: '◢는 썰매 출발대예요. 라운드가 바뀔 때 출발대 위에 선 아군은 동쪽(파란 화살표)으로 쌩 미끄러져요(최대 6칸, 바위·유닛 앞에서 멈춤). 멈춘 앞 칸에 적이 있으면 박치기! 멀리 미끄러질수록 세게 들이받고 기절시켜요. 적이 올라서면 서쪽으로 미끄러져 아군을 들이받아요.', svg: { c: 0x3a8aff, sledhill: 1 } },
  maple: { t: '고추잠자리 횃대', i: '🍁', d: '⚘는 갈대 횃대예요. 라운드마다 횃대 곁 1칸에 아군이 있으면(적보다 적지 않게) 고추잠자리가 6방향 중 적이 가장 많이 선 곧은 줄로 5칸 돌진해 줄 위 적 모두에게 피해+표식(받는 피해 +30%)! 적만 곁에 있으면 아군 쪽으로 돌진해요.', svg: { c: 0xe8503a, maple: 1 } },
  teafield: { t: '찻잎 따는 차나무', i: '🍵', d: '♧는 차나무예요. 라운드마다 곁 1칸에 아군이 더 많으면 찻잎을 따고(+1), 적이 더 많으면 짓밟혀 줄어요(−1). 찻잎이 3장이 되면 햇차를 우려 2칸 안 적은 김 피해+둔화, 아군은 3 회복+수호! 찻잎 수는 차나무 위 잎 표시로 보여요.', svg: { c: 0x5aa83e, teafield: 1 } },
  bamboo: { t: '대숲 바람길', i: '🎋', d: '≋가 있는 가로줄은 바람길이에요. 짝수 라운드마다 바람이 불어요(동쪽→서쪽 번갈아, 바람길 위 흰 화살표로 예고). 바람길 위 적은 바람 방향으로 최대 4칸 밀려나고, 빽빽한 대나무 덤불·판 끝·유닛에 부딪히면 충돌 피해+기절! 바람길 위 아군은 뒷바람을 타고 회복+신속.', svg: { c: 0x6ab040, bamboo: 1 } },
  laundry: { t: '떠가는 비눗방울', i: '🫧', d: '빨래통(⊙)은 라운드마다 곁 빈 칸에 비눗방울을 불어요. 비눗방울은 4칸 안 가장 가까운 적에게 한 칸씩 떠가다, 적 곁에 닿으면 톡 터져 피해+기절(곁 아군은 조금 회복). 3라운드가 지나면 저절로 터져요. 방울 앞에 적을 붙잡아 두세요!', svg: { c: 0x7ac8f0, laundry: 1 } },
  pond: { t: '번지는 물결', i: '🫧', d: '물결 돌(◌)에서 라운드마다 물결이 1칸→2칸→3칸으로 번져요(그다음 다시 1칸). 물결 고리 위의 적은 피해+둔화, 아군은 물결을 타고 회복+신속. 다음 라운드에 물결이 닿을 칸은 하늘색 테두리로 미리 보여요. 적이 그 칸에 서도록 유인하세요!', svg: { c: 0x5ab0d0, pond: 1 } },
  market: { t: '채찍질 팽이', i: '🪀', d: '팽이(◍) 곁 1칸에 아군이 적보다 많이 서면 라운드 시작에 채찍질! 팽이가 적이 걸리는 방향으로 최대 5칸 굴러가 처음 부딪힌 적에게 피해+기절. 곁에 적이 더 많으면 팽이가 아군 쪽으로 굴러와요. 팽이 뒤(적 반대편)에 서세요!', svg: { c: 0xd83a3a, market: 1 } },
  pottery: { t: '깨지는 도자기', i: '⚱️', d: '도자기(⚱) 칸 위의 유닛이 공격을 맞으면 도자기가 깨져 조각이 튀어요. 아군이 깨면 그 칸과 곁의 적 모두 조각 피해+둔화, 적이 깨면 곁 아군이 다쳐요. 가마(⌂)는 2라운드마다 3칸 안 적이 선 칸에 새 도자기를 구워 내요. 도자기 위 적을 노리세요!', svg: { c: 0xb8643a, pottery: 1 } },
  pasture: { t: '구름 양 몰이', i: '🐑', d: '구름 양은 늑대가 무서워요. 라운드마다 4칸 안 가장 가까운 적에게서 두 칸 달아나요. 울타리 우리(⊓)에 들어가면 양털 선물: 아군 모두 6 회복+수호! 적을 양 뒤로 끌어들이고, 우리 앞길은 비워 두세요. 우리에 들어간 양은 2라운드 뒤 처음 자리로 돌아와요.', svg: { c: 0xffffff, pasture: 1 } },
  moonhill: { t: '보름달 떡방아 잔치', i: '🌕', d: '3라운드마다 보름달이 차오르고(예고, 떡방아 고리가 금빛으로 숨 쉬어요) 다음 라운드에 떡방아(◉) 잔치! 곁 1칸에 아군이 더 많으면 2칸 안 아군 5 회복+별빛, 곁의 적은 찰떡에 붙어 4 피해+기절. 적이 더 많으면 적이 회복해요. 예고가 뜨면 떡방아 곁을 차지하세요!', svg: { c: 0xfff4c8, moonhill: 1 } },
  beach: { t: '모래성 깃발과 조개 포탄', i: '🏰', d: '모래성(♜) 곁 1칸에 아군이 더 많으면 파랑 깃발, 적이 더 많으면 빨강 깃발이 꽂혀요. 깃발 꽂힌 성은 라운드마다 4칸 안 가장 가까운 상대에게 조개 포탄(아군 성 6 피해+둔화, 적 성 4 피해). 성 곁을 먼저 차지하세요!', svg: { c: 0xe8c888, beach: 1 } },
  onsen: { t: '온천과 찬바람', i: '♨️', d: '온천(♨)에 서서 라운드를 맞으면 회복하고(아군 4, 적 3) 찬기가 풀려요. 온천 밖에서 라운드를 3번 맞으면 찬바람에 둔화. 온천 위에서 하는 공격은 +25% 「온천 기운」. 온천을 먼저 차지하세요!', svg: { c: 0x5ad0c8, onsen: 1 } },
  toy: { t: '도미노 밀어 넘기기', i: '🁢', d: '같은 가로줄로 이어진 도미노(▮) 끝 칸에 선 유닛은 라운드가 시작될 때 줄을 밀어 넘겨요. 아군이 밀면 줄 위의 적 8 피해+기절, 줄 바로 곁의 적도 5 피해+둔화. 적이 밀면 줄 위의 아군 5 피해+둔화. 넘어진 줄은 2라운드 뒤 다시 서요. 끝 칸을 먼저 차지하세요!', svg: { c: 0xfff8ee, toy: 1 } },
  bee: { t: '꽃가루 배달과 벌 떼', i: '🐝', d: '꽃(❁) 위에 선 아군은 라운드가 시작될 때 꽃가루를 묻혀요(머리 위 노란 뭉치). 꽃가루를 가진 아군이 벌집(⬢) 곁 1칸에 오면 배달! 벌 떼가 벌집 5칸 안 가장 가까운 적 둘에게 8 피해+둔화, 벌집 곁 아군은 4 회복. 아군이 없는 벌집 곁의 적은 꿀을 훔쳐 4 회복해요.', svg: { c: 0xffc020, bee: 1 } },
  candy: { t: '별사탕 기계와 슈거 러시', i: '🍬', d: '별사탕 기계(✦) 곁 1칸에 서면 라운드마다 별사탕을 하나씩 받아요(최대 3, 몸 둘레에 돌아요). 3라운드마다 기계가 덜컹이면 다음 라운드에 슈거 러시: 별사탕을 가진 아군은 곁의 적에게 개수×3 피해를 주고 회복·가속, 별사탕을 가진 적은 곁 아군에게 개수×2 피해. 그 뒤 모두 0개. 적도 기계 곁에 모이니 조심!', svg: { c: 0xff8ac8, candy: 1 } },
  hoard: { t: '금화 더미와 용의 숨결', i: '🐉', d: '금화 더미 위 아군은 라운드마다 게이지가 차고 공격이 30% 세져요. 적도 금화 위에선 회복하며 떠나지 않아요. 3라운드마다 용이 뒤척이면(주황 칸) 다음 라운드에 금화 더미와 그 곁 1칸에 불길: 적 9 피해+화상, 아군 4 피해+화상. 예고가 뜨면 아군만 물러나세요!', svg: { c: 0xffc830, hoard: 1 } },
  balloon: { t: '꽃잎 열기구', i: '🎈', d: '열기구는 라운드가 시작될 때마다 자기 가로줄을 따라 한 칸 떠가다 끝에서 되돌아와요. 도착한 칸에 모래주머니를 떨어뜨려요: 적은 8 피해+기절(보스는 둔화), 아군은 보급 상자로 6 회복+가속! 분홍 테두리 칸이 다음 도착 칸이에요.', svg: { c: 0xff8ab8, balloon: 1 } },
  seesaw: { t: '거인 시소', i: '⚖️', d: '시소는 같은 줄 두 칸이 한 쌍이에요. 라운드가 시작될 때 한쪽 끝에 아군이 서 있으면 쿵! 맞은편 끝 위 적은 2칸 튕겨 나가며 7 피해+기절, 맞은편 끝 곁의 적은 5 피해+둔화(보스는 둔화만). 쿵 한 아군은 수호를 받아요.', svg: { c: 0xd84a3a, seesaw: 1 } },
  rainy: { t: '큰 우산과 소나기', i: '☂️', d: '큰 우산 곁 1칸은 마른 땅이에요. 3라운드마다 소나기가 예고된 뒤 쏟아져요: 우산 밖 적은 7 피해+둔화, 우산 밖 아군은 3 피해, 우산 밑 아군은 5 회복+수호! 푸르게 물든 칸이 젖을 칸이에요.', svg: { c: 0x4a8ad8, rainy: 1 } },
  circus: { t: '별빛 트램펄린', i: '🎪', d: '트램펄린 위에 선 이는 라운드가 시작될 때 가장 가까운 상대 곁 빈 칸(5칸 안)으로 튕겨 날아가요. 아군이 내려앉으면 곁의 적 모두 6 피해+둔화, 아군은 가속! 적이 내려앉으면 곁의 아군이 4 피해. 영웅을 트램펄린에 세워 적진으로 보내세요.', svg: { c: 0x3a5ad8, circus: 1 } },
  orgel: { t: '태엽 오르골', i: '🎵', d: '오르골은 라운드 시작마다 곁(1칸)에 아군이 있으면 태엽이 한 칸 감기고(금빛 점), 적만 있으면 한 칸 풀려요. 세 칸이 다 감기면 연주! 2칸 안 적은 오르골 쪽으로 끌려오며 6 피해+둔화, 아군은 가속+4 회복. 오르골 곁을 지키며 적을 그 둘레로 모으세요.', svg: { c: 0xffd040, orgel: 1 } },
  giant: { t: '거인의 숨 돌기', i: '🪨', d: '숨 돌기는 거인이 숨 쉴 때마다(라운드 시작) 솟았다(초록) 가라앉았다(노랑) 번갈아요. 솟은 돌기 위에서 치면 피해 +25%! 가라앉은 돌기는 다음 라운드에 솟으며, 그 위의 적은 7 피해+기절, 아군은 수호를 받아요. 적이 노란 돌기 위에 서게 만드세요.', svg: { c: 0xc8ff7a, giant: 1 } },
  upfall: { t: '거꾸로 흐르는 폭포', i: '🌊', d: '폭포 칸은 라운드가 시작될 때 곁(1칸)의 적을 바깥으로 한 칸 밀어내며 5 피해+둔화를 줘요. 벽이나 다른 이와 부딪히면 충돌 피해도! 폭포 위에 선 아군은 6 회복. 적을 폭포 곁으로 몰아 보세요.', svg: { c: 0x8ad8ff, upfall: 1 } },
  desertrail: { t: '별빛 화물칸', i: '🛤️', d: '화물칸은 라운드가 시작될 때 위에 탄 모두를 화살표 쪽으로 한 칸 실어 날라요(짝수 줄은 오른쪽, 홀수 줄은 왼쪽). 실려 간 적은 5 피해+둔화, 아군은 별빛! 끝에서 부딪히면 충돌 피해도 받아요. 적을 화물칸 위로 밀어 넣으세요.', svg: { c: 0xffd890, desertrail: 1 } },
  coral: { t: '산호 등불', i: '🪸', d: '산호 등불은 매 라운드 시작에 3칸 안(파란 점선) 가장 가까운 적을 한 칸 끌어와요. 그다음 곁 1칸(분홍 고리)에 있는 적은 6 피해+둔화, 곁의 아군은 수호! 적을 등불 3칸 안으로 몰고, 아군은 등불 곁에서 버티세요.', svg: { c: 0xff9a8a, coral: 1 } },
  cloudgarden: { t: '구름 정원 해시계', i: '🕰️', d: '해시계마다 3칸짜리 그림자가 드리워요(진한 칸). 라운드가 시작될 때 그림자 위 적은 6 피해+둔화, 아군은 가속! 그 뒤 그림자는 시곗바늘처럼 한 칸 돌아요(옅은 노란 테두리가 다음 그림자). 적이 다음 그림자에 서도록 몰아 보세요.', svg: { c: 0xffd060, cloudgarden: 1 } },
  lakecastle: { t: '호수 거울과 물그림자', i: '🪞', d: '호수 거울 칸 위에 선 이의 물그림자가 위아래가 뒤집힌 자리(같은 세로줄, 반대편 줄)에 비쳐요. 2라운드마다(예고 뒤) 물그림자가 그 자리와 둘레를 내리쳐요: 아군 물그림자면 적은 9 피해+둔화, 아군은 수호! 적 물그림자면 아군이 6 피해. 예고 때 서 있던 자리로 정해지니, 적과 같은 세로줄 반대편 거울에 서세요.', svg: { c: 0x8ad8ff, lakecastle: 1 } },
  dreamisle: { t: '꿈 등불과 꿈 물결', i: '🏮', d: '꿈 등불 칸을 밟으면 그 편의 빛(아군 금빛·적 보랏빛)으로 바뀌고, 비켜도 그대로 남아요. 3라운드마다(예고 뒤) 주인 있는 등불 둘레 2칸에 꿈 물결: 아군 등불이면 적은 7 피해+기절, 아군은 5 회복+별빛! 적 등불이면 아군이 5 피해+둔화, 적은 수호. 등불을 먼저 차지하고, 빼앗긴 등불은 되찾으세요.', svg: { c: 0xffd27a, dreamisle: 1 } },
  fest: { t: '등불 가판대와 풍등', i: '🏮', d: '등불 가판대를 밟으면 등불을 들어요(빈 가판대는 3라운드 뒤 다시 걸려요). 3라운드마다(예고 뒤) 풍등 띄우기: 등불을 든 아군은 가장 가까운 적과 그 둘레에 불꽃을 떨궈요(12 피해+화상, 자신은 6 회복+별빛). 적이 든 등불은 아군에게 떨어져요(4 피해). 가판대를 먼저 차지하세요!', svg: { c: 0xff7a3a, fest: 1 } },
  cave: { t: '울림돌과 동굴의 노래', i: '🎶', d: '울림돌 위에서 맞은 적은 받은 피해의 절반이 다음 라운드 처음에 메아리로 한 번 더 울려요(아군도 적에게 맞으면 40%). 3라운드마다(예고 뒤) 동굴의 노래: 울림돌과 그 둘레 1칸의 적은 7 피해+기절, 아군은 6 회복+가속! 적을 울림돌 곁으로 몰아넣으세요.', svg: { c: 0x8ad8ff, cave: 1 } },
  rail: { t: '얼음 기차와 선로', i: '🚂', d: '선로(가로줄) 위로 3라운드마다(경적 예고 뒤) 얼음 기차가 지나가요. 선로 위 적은 12 피해+기절, 아군은 6 피해를 입고 옆 칸으로 밀려나요. 선로 바로 곁에 선 아군은 기차 바람에 가속! 적을 선로로 밀어 넣고, 경적이 울리면 비켜서세요.', svg: { c: 0xcfe8ff, rail: 1 } },
  paper: { t: '종이학 짝과 종이 바람', i: '🕊️', d: '종이학 칸은 둘씩 짝이에요. 종이학 칸에 들어서면 짝 칸으로 날아가(비어 있을 때) 아군은 가속+곁 적에게 종이 바람 피해, 적은 둔화돼요. 3라운드마다(예고 뒤) 큰 바람이 불어 종이학 위에 선 모두가 짝 칸과 자리를 바꿔요! 바람이 오기 전에 적이 끌려올 자리를 미리 노리세요.', svg: { c: 0xffe8c0, paper: 1 } },
  greenhouse: { t: '달꽃과 꽃가루', i: '🌸', d: '달꽃 칸 위에 선 적을 아군이 맞히면 꽃가루 표식(받는 피해 +30%)이 붙어요. 3라운드마다(예고 뒤) 달꽃이 활짝 피어, 위에 선 아군은 10 회복+가속, 적은 8 회복+수호! 꽃을 먼저 차지하고, 꽃 위 적은 표식을 붙여 함께 치세요.', svg: { c: 0xc8b8ff, greenhouse: 1 } },
  forge: { t: '달궈지는 모루', i: '🔨', d: '검은 모루 칸은 매 라운드 열기가 1씩 올라요(최대 3). 아군이 밟으면 담금질: 열기만큼 차례가 당겨지고, 2면 수호, 3이면 별빛(피해 +30%). 열기 3인 모루는 3라운드마다(예고 뒤) 터져 둘레 1칸 적에게 9 피해+화상! 적이 밟으면 열기를 빼앗아 수호를 얻어요.', svg: { c: 0xffa040, forge: 1 } },
  wildwood: { t: '거꾸로 열매', i: '🍎', d: '하늘에 거꾸로 매달린 열매 칸(🍎) 밑에 서 있으면, 3라운드마다(예고 뒤) 열매가 떨어져요. 아군은 8 회복+별빛(피해 +30%), 적은 9 피해+기절! 아군이 열매 칸 위 적을 때리면 열매가 바로 떨어져요. 떨어진 열매는 2라운드 뒤 다시 열려요.', svg: { c: 0xff8a3a, wildwood: 1 } },
  prism: { t: '물감 칸과 같은 색', i: '🎨', d: '빨강·노랑·파랑 물감 칸을 밟으면 그 색이 몸에 묻어요(머리 위 물방울). 같은 색끼리 공격하면 피해 +40%! 적에게 묻은 색을 보고 같은 색 칸을 밟으세요. 3라운드마다(예고 뒤) 칸 색이 빨→노→파로 돌아요.', svg: { c: 0xff7ac0, prism: 1 } },
  skyloom: { t: '하늘 닻과 하늘 실', i: '⚓', d: '하늘 닻 두 개(6칸 안)에 아군이 함께 서면 두 닻 사이에 하늘 실이 이어져요. 매 라운드 실 위에 선 적이 10 피해+둔화! 적이 두 닻을 차지하면 아군이 맞으니 실 위를 비켜 서세요.', svg: { c: 0xffd860, skyloom: 1 } },
  gears: { t: '돌아가는 톱니바퀴', i: '⚙️', d: '톱니바퀴 축 둘레 6칸은 2라운드마다 화살표 방향으로 한 칸씩 돌아가요. 그 위에 선 아군은 태엽이 감겨 필살기 게이지 +15%, 적은 어지러워 둔화돼요. 화살표가 깜박이면 다음 라운드에 돌아요!', svg: { c: 0xc8984a, gears: 1 } },
  library: { t: '펼친 책과 주문 페이지', i: '📖', d: '빛나는 펼친 책 칸을 밟으면 주문 페이지를 얻어요: 필살기 게이지 +30%, 기술 대기 −1, 체력 6 회복. 적이 밟으면 수호를 얻으니 먼저 줍기! 3라운드마다 책들이 다른 자리로 날아가요.', svg: { c: 0x6ab8ff, library: 1 } },
  ashen: { t: '불씨 비와 왕좌 그늘', i: '🔥', d: '2라운드마다 주황 칸이 예고되고, 다음 라운드에 그 칸으로 불씨 비가 떨어져요(8 피해+화상). 검은 왕좌 기둥이나 깃발 곁 1칸은 그늘이라 안전해요. 적도 맞아요!', svg: { c: 0xff7a2a, ashen: 1 } },
  abyss: { t: '빛 수정과 어둠', i: '💎', d: '빛 수정 곁은 피해 +25%. 수정에서 멀리 떨어진 어둠엔 종유석이 떨어져요(주황 예고).', svg: { c: 0x9a7aff, crystal: 1 } },
};
function mechOf(m){ return m.wind !== undefined ? 'storm' : m.tide ? 'tide' : m.starfield ? 'stars' : m.vents ? 'vents' : m.blizzard ? 'snow' : m.abyss ? 'abyss' : m.sky ? 'sky' : m.sands ? 'sands' : m.harbor ? 'harbor' : m.mirror ? 'mirror' : m.ashen ? 'ashen' : m.dawn ? 'dawn' : m.library ? 'library' : m.gears ? 'gears' : m.dreamsea ? 'dreamsea' : m.skyloom ? 'skyloom' : m.prism ? 'prism' : m.wildwood ? 'wildwood' : m.forge ? 'forge' : m.greenhouse ? 'greenhouse' : m.paper ? 'paper' : m.rail ? 'rail' : m.whale ? 'whale' : m.stilled ? 'stilled' : m.sprout ? 'sprout' : m.cave ? 'cave' : m.fest ? 'fest' : m.glassdune ? 'glassdune' : m.glacier ? 'glacier' : m.observatory ? 'observatory' : m.dreamisle ? 'dreamisle' : m.lakecastle ? 'lakecastle' : m.marsh ? 'marsh' : m.cloudgarden ? 'cloudgarden' : m.coral ? 'coral' : m.desertrail ? 'desertrail' : m.upfall ? 'upfall' : m.giant ? 'giant' : m.orgel ? 'orgel' : m.circus ? 'circus' : m.rainy ? 'rainy' : m.seesaw ? 'seesaw' : m.balloon ? 'balloon' : m.hoard ? 'hoard' : m.candy ? 'candy' : m.bee ? 'bee' : m.toy ? 'toy' : m.onsen ? 'onsen' : m.beach ? 'beach' : m.moonhill ? 'moonhill' : m.pasture ? 'pasture' : m.pottery ? 'pottery' : m.market ? 'market' : m.pond ? 'pond' : m.laundry ? 'laundry' : m.bamboo ? 'bamboo' : m.teafield ? 'teafield' : m.maple ? 'maple' : m.sledhill ? 'sledhill' : m.icefish ? 'icefish' : m.sakura ? 'sakura' : m.melonfield ? 'melonfield' : m.sportsday ? 'sportsday' : m.persimmon ? 'persimmon' : m.snowpost ? 'snowpost' : m.dongji ? 'dongji' : m.seollal ? 'seollal' : m.daeboreum ? 'daeboreum' : m.monae ? 'monae' : m.dano ? 'dano' : m.chilseok ? 'chilseok' : m.baekjung ? 'baekjung' : m.chuseok ? 'chuseok' : m.sanggang ? 'sanggang' : m.ipdong ? 'ipdong' : m.soseol ? 'soseol' : m.daeseol ? 'daeseol' : m.sohan ? 'sohan' : m.daehan ? 'daehan' : m.ipchun ? 'ipchun' : m.usu ? 'usu' : m.gyeongchip ? 'gyeongchip' : m.chunbun ? 'chunbun' : m.cheongmyeong ? 'cheongmyeong' : m.gogu ? 'gogu' : m.ipha ? 'ipha' : m.soman ? 'soman' : m.mangjong ? 'mangjong' : m.chubun ? 'chubun' : m.baengno ? 'baengno' : m.cheoseo ? 'cheoseo' : m.gaeul ? 'gaeul' : m.gyegok ? 'gyegok' : m.soseo ? 'soseo' : m.haji ? 'haji' : null; }
function mechSvg(o){ const hex = (cx, cy, fill, st = '#fff') => { let p = ''; for(let i = 0; i < 6; i++){ const a = Math.PI / 6 + i * Math.PI / 3; p += (cx + Math.cos(a) * 15).toFixed(1) + ',' + (cy + Math.sin(a) * 15).toFixed(1) + ' '; } return `<polygon points="${p}" fill="${fill}" stroke="${st}" stroke-width="1.5"/>`; };
  const col = '#' + o.c.toString(16).padStart(6, '0'); let s = '';
  for(let r = 0; r < 4; r++) for(let q = 0; q < 6; q++){ const cx = 22 + q * 26 + (r % 2) * 13, cy = 20 + r * 22; let f = '#E8E4DC';
    if(o.rows && (r === 1 || r === 2)) f = col; if(o.edge && (q === 0 || q === 5)) f = col; if(o.dots && (q + r * 2) % 5 === 0) f = col;
    if(o.ring && Math.abs(q - 2.5) <= 1.5 && r >= 1 && r <= 2 && !(q === 2 && r === 1)) f = col; if(o.ring && q === 2 && r === 1) f = '#2a2220';
    if(o.mirror){ f = (q === 1 || q === 4) && r % 2 === 0 ? '#DCE4F4' : (q === 1 || q === 4) ? '#C8B8FF' : q === 5 ? '#B8D0C4' : '#A8C0B0'; if(q === 4 && r === 1) f = '#B87AFF'; }
    if(o.harbor){ f = (r === 0 || r === 3) && q > 3 ? '#3A5AA8' : (q === 1 && r === 1) ? '#C83A32' : (r === 1 && q > 1) ? '#FFB040' : (r === 2 && q > 1) ? '#FFE8A0' : (q === 0) ? '#B08A60' : '#9AB8A0'; }
    if(o.sands){ f = (q + r * 3) % 5 === 0 ? '#F0C040' : (q * 2 + r) % 7 === 3 ? '#7A8AD8' : '#EAD6A8'; }
    if(o.sky){ f = (q === 0 || q === 5) ? '#BFE6FF' : (q === 2 && r % 2 === 0) ? '#FF8A8A' : (q === 3 && r % 2 === 1) ? '#FFFFFF' : '#9AD27E'; }
    if(o.dawn){ f = q >= 4 ? '#FFD27A' : q === 3 ? '#FFE8B8' : '#5A5A8A'; if(q === 1 && r === 1) f = '#3A3A6A'; }
    if(o.dreamsea){ f = (q === 0 || q === 5) ? '#1E2A58' : (q === 2 && r === 1) ? '#FFD860' : Math.hypot(q - 2, r - 1) < 1.6 ? '#FFF0B0' : (q + r) % 3 === 0 ? '#3A5AA8' : '#C8C0A8'; }
    if(o.wildwood){ f = (q === 0 || q === 5) ? '#4A7A4A' : (q + r * 2) % 5 === 1 ? '#FF8A3A' : (q * 3 + r) % 7 === 2 ? '#C84A5A' : '#8AB86A'; }
    if(o.greenhouse){ f = (q === 0 || q === 5) ? '#3E5A5A' : (q * 2 + r) % 5 === 1 ? '#D8D0FF' : (q + r * 3) % 7 === 4 ? '#FFF4A0' : '#7AB09A'; }
    if(o.chubun){ f = (q === 2 && r === 1) ? '#F8F6EE' : (r === 0 && q === 4) ? '#E83A3A' : (r === 2 && q === 1) ? '#FFD040' : '#8A9A7A'; }
    if(o.baengno){ f = (q === 2 && r === 1) ? '#7A4A9A' : (r === 1 && q > 2) ? '#7AD05A' : (r === 0 && q === 4) ? '#E83A3A' : '#8AB878'; }
    if(o.cheoseo){ f = (q === 2 && r === 1) ? '#3A8A3A' : (r === 1 && q > 2) || (r === 0 && q >= 3) ? '#C8C4D8' : '#98A868'; }
    if(o.gaeul){ f = (q === 2 && r === 1) ? '#5A3A1A' : (Math.abs(q - 2) + Math.abs(r - 1) <= 2) ? '#E8B84A' : '#7A8A5A'; }
    if(o.gyegok){ f = (q === 2 && r === 1) ? '#B8844A' : (Math.abs(q - 2) + Math.abs(r - 1) === 1) ? '#6AC8E8' : '#8AC070'; }
    if(o.soseo){ f = (q === 2 && r === 1) ? '#3A3E48' : (Math.abs(q - 2) + Math.abs(r - 1) === 1) ? '#8AC8F0' : '#86A47E'; }
    if(o.haji){ f = (q === 2 && r === 1) ? '#F8C83A' : (Math.abs(q - 2) + Math.abs(r - 1) === 1) ? '#E8D870' : '#B8C868'; }
    if(o.mangjong){ f = (q === 2 && r === 1) ? '#D8B050' : (Math.abs(q - 2) + Math.abs(r - 1) === 1) ? '#6AC84A' : '#A8C070'; }
    if(o.soman){ f = (q === 2 && r === 1) ? '#8A8A84' : (Math.abs(q - 2) + Math.abs(r - 1) === 1) ? '#F04A2A' : '#C8B878'; }
    if(o.ipha){ f = (q === 2 && r === 1) ? '#FBFBF4' : (Math.abs(q - 2) + Math.abs(r - 1) === 1) ? '#6A9A4A' : '#A8B880'; }
    if(o.gogu){ f = (q === 2 && r === 1) ? '#2A6A32' : (Math.abs(q - 2) + Math.abs(r - 1) === 1) ? '#9AF05A' : '#98B880'; }
    if(o.cheongmyeong){ f = (q === 2 && r === 1) ? '#6AC83A' : (Math.abs(q - 2) + Math.abs(r - 1) === 1) ? '#F88A2A' : '#A8C878'; }
    if(o.chunbun){ f = (q === 2 && r === 1) ? '#F8B83A' : (Math.abs(q - 2) + Math.abs(r - 1) === 1) ? '#3A4A9A' : '#C8C090'; }
    if(o.gyeongchip){ f = (q === 2 && r === 1) ? '#5A3A1A' : (Math.abs(q - 2) + Math.abs(r - 1) === 1) ? '#7AD83A' : '#B0B878'; }
    if(o.usu){ f = (q === 2 && r === 1) ? '#2A8AC8' : (Math.abs(q - 2) + Math.abs(r - 1) === 1) ? '#8AD8E8' : '#BCC8A0'; }
    if(o.ipchun){ f = (q === 1 && r === 1) ? '#8A3A2A' : (q === 2 && r === 1) ? '#F8B81A' : (q === 3 && r === 1) ? '#FF3A2A' : '#D4CCAE'; }
    if(o.daehan){ f = (q === 2 && r === 1) ? '#BFE8FF' : (Math.abs(q - 2) + Math.abs(r - 1) === 1) ? '#1AA8FF' : '#CFE2EC'; }
    if(o.sohan){ f = (q === 1 && r === 1) ? '#7A4A2A' : (q === 3 && r === 1) ? '#3A9AFF' : (q === 2 && r === 1) ? '#A86A2A' : '#D6D2DE'; }
    if(o.daeseol){ f = (q === 1 && r === 1) ? '#3A3A3E' : (Math.abs(q - 1) + Math.abs(r - 1) === 1) ? '#5AD86A' : '#D8CCC0'; }
    if(o.soseol){ f = (q === 1 && r === 1) ? '#FFFFFF' : (r === 1 && q > 1) ? '#8AC8FF' : '#C8D4E4'; }
    if(o.ipdong){ f = (q === 2 && r === 1) ? '#D83A3A' : ((q === 1 || q === 3) && r === 1) || (q === 2 && r !== 1) ? '#F8B8A8' : '#A8A078'; }
    if(o.sanggang){ f = (q === 2 && r === 1) ? '#F8D84A' : (Math.abs(q - 2) + Math.abs(r - 1) <= 2) ? '#F4FBFF' : '#B4BC98'; }
    if(o.chuseok){ f = (q === 2 && r === 1) ? '#F8D84A' : (Math.abs(q - 2) + Math.abs(r - 1) <= 2) ? '#F8E8A8' : '#6A7048'; }
    if(o.baekjung){ f = (q === 1 && r === 1) ? '#B83A2A' : (Math.abs(q - 1) + Math.abs(r - 1) <= 2) ? '#F8D86A' : '#B0B060'; }
    if(o.chilseok){ f = (q === 1 && r === 1) ? '#3A4AA8' : (Math.abs(q - 1) + Math.abs(r - 1) <= 1) ? '#A8B8F0' : '#6A78A8'; }
    if(o.dano){ f = (q === 2 && r === 1) ? '#E85A8A' : (r === 1 && Math.abs(q - 2) <= 2) ? '#F8B8D0' : '#B8D088'; }
    if(o.monae){ f = (q === 1 && r === 1) ? '#8A98A8' : (q === 2 && r === 1) ? '#4A9AE8' : ((q === 3 && r === 1) || (q === 2 && r === 0) || (q === 2 && r === 2) || (q === 3 && r === 0)) ? '#A8D0F4' : '#B8C8A0'; }
    if(o.daeboreum){ f = (q === 1 && r === 1) ? '#5A5A62' : (Math.abs(q - 1) + Math.abs(r - 1) <= 2) ? '#F0A060' : '#D8CCA8'; }
    if(o.seollal){ f = (q === 1 && r === 1) ? '#8A5A32' : (q === 3 && r === 1) ? '#3A7AD8' : ((q === 2 && r === 1) || (q === 4 && r === 1) || (q === 3 && r === 0) || (q === 3 && r === 2)) ? '#9AC0F0' : '#EEF0E8'; }
    if(o.dongji){ f = (q === 1 && r === 1) ? '#5A4A44' : ((q === 0 && r === 1) || (q === 2 && r === 1) || (q === 1 && r === 0) || (q === 1 && r === 2)) ? '#C86A5A' : '#EDE6DA'; }
    if(o.snowpost){ f = (q === 1 && r === 1) ? '#D83A3A' : ((q === 3 && r === 1) || (q === 4 && r === 2) || (q === 5 && r === 1)) ? '#FFB0B0' : '#E8EEF6'; }
    if(o.persimmon){ f = (q === 1 && r === 1) ? '#C8783A' : dist({ q, r }, { q: 4, r: 2 }) <= 1 ? '#FFA860' : '#C8B47A'; }
    if(o.sportsday){ f = (q === 2 && r === 1) ? '#F4ECD4' : dist({ q, r }, { q: 2, r: 1 }) <= 1 ? '#7AA0F0' : '#DCC494'; }
    if(o.melonfield){ f = (q === 1 && r === 1) || (q === 3 && r === 2) ? '#2E9A3E' : (q === 4 && r === 0) ? '#FF3A50' : '#627E4C'; }
    if(o.sakura){ f = (q === 1 && r === 1) ? '#FF8AB4' : (r === 1 && q >= 2 && q <= 4) ? '#FFC0D8' : '#B4D88E'; }
    if(o.icefish){ f = (q === 2 && r === 1) ? '#0E3A5A' : (Math.abs(q - 2) + Math.abs(r - 1) === 1) ? '#F4FBFF' : (q === 4 && r === 1) ? '#5AD0FF' : '#BCD8EA'; }
    if(o.sledhill){ f = (q === 0 && r === 1) ? '#C8402E' : (r === 1 && q >= 1 && q <= 3) ? '#8AC0FF' : (q === 4 && r === 1) ? '#5A6A7A' : '#E4ECF4'; }
    if(o.maple){ f = (q === 1 && r === 1) ? '#6A3A22' : (r === 1 && q >= 2) ? '#E8503A' : (q + r) % 3 === 0 ? '#E8843A' : '#D8C47A'; }
    if(o.teafield){ f = (q === 2 && r === 1) ? '#3A8A34' : (r === 0 || r === 2) ? '#98BC5E' : '#B4D478'; if(q === 2 && r === 0) f = '#B8FF50'; }
    if(o.bamboo){ f = (r === 1) ? (q === 4 ? '#6A9A4A' : '#E8F4E0') : '#8AA868'; }
    if(o.laundry){ f = (q === 1 && r === 1) ? '#A87A4A' : (q === 2 && r === 1) ? '#E8F8FF' : (q === 3 && r === 1) ? '#FF4A4A' : '#B4C88A'; }
    if(o.pond){ f = (q === 2 && r === 1) ? '#9AA4A0' : (Math.abs(q - 2) + Math.abs(r - 1) === 2) ? '#5AD0FF' : '#8AB89A'; }
    if(o.market){ f = (q === 1 && r === 1) ? '#3A8AFF' : (q === 2 && r === 1) ? '#D83A3A' : (q === 4 && r === 1) ? '#FF4A4A' : '#A8B870'; }
    if(o.pottery){ f = (q === 0 && r === 0) ? '#9A5A3A' : (q === 2 && r === 1) ? '#B8643A' : (q === 3 && r === 2) ? '#FF4A4A' : '#C8A676'; }
    if(o.pasture){ f = (q === 0) ? '#A87A4A' : (q === 2 && r === 1) ? '#FFFFFF' : (q === 4 && r === 1) ? '#FF4A4A' : '#9CCF78'; }
    if(o.moonhill){ f = (q === 2 && r === 1) ? '#8A5A34' : (Math.abs(q - 2) + Math.abs(r - 1) <= 1) ? '#FFE890' : '#6A7C5A'; }
    if(o.beach){ f = (q === 2 && r === 1) ? '#3A8AFF' : (q === 4 && r === 2) ? '#FF4A4A' : (q === 5) ? '#5AC0D8' : '#E8D4A0'; }
    if(o.onsen){ f = ((q === 1 && r === 1) || (q === 4 && r === 2)) ? '#5AD0C8' : (q === 0 || q === 5) ? '#F4F8FC' : '#8A9A88'; }
    if(o.toy){ f = (r === 1 && q >= 1 && q <= 4) ? (q === 1 ? '#FFD040' : '#FFF8EE') : (q === 0 || q === 5) ? '#7A5A3A' : '#C89A68'; }
    if(o.bee){ f = (q === 2 && r === 1) ? '#E8B030' : (q === 4 && r === 2) ? '#FFFFFF' : (q === 0 || q === 5) ? '#D89A3A' : '#F0C868'; }
    if(o.candy){ f = (q === 2 && r === 1) ? '#FF8AC8' : (q === 1 || q === 3) && r <= 2 ? '#FFD8EC' : (q === 0 || q === 5) ? '#9AE0C8' : '#F4C8DC'; }
    if(o.hoard){ f = (q === 2 && r === 1) ? '#FFC830' : (q === 1 || q === 3) && r <= 2 ? '#FF8A4A' : (q === 0 || q === 5) ? '#5A3A2A' : '#8A6A4A'; }
    if(o.balloon){ f = (q === 2 && r === 0) ? '#FF8AB8' : (q === 3 && r === 0) ? '#FFB8D0' : (q === 0 || q === 5) ? '#8A5A6A' : '#E8B8C8'; }
    if(o.seesaw){ f = (q === 1 && r === 1) ? '#4A8AD8' : (q === 3 && r === 1) ? '#D84A3A' : (q === 2 && r === 1) ? '#FFD040' : (q === 0 || q === 5) ? '#7A4A3A' : '#D8B07A'; }
    if(o.rainy){ f = (q === 2 && r === 1) ? '#FF6A6A' : (q === 1 || q === 3) && r <= 2 ? '#8ABA8A' : (q === 0 || q === 5) ? '#3A4A44' : '#4A8AD8'; }
    if(o.circus){ f = (q === 2 && r === 1) ? '#3A5AD8' : (q === 4 && r === 2) ? '#C84A3A' : (q === 3 && r === 1) ? '#FFD040' : (q === 0 || q === 5) ? '#4A2A4A' : '#C88A8A'; }
    if(o.orgel){ f = (q === 2 && r === 1) ? '#FFD040' : Math.hypot(q - 2, r - 1) < 1.5 ? '#F8E0B0' : (q === 4 && r === 2) ? '#C84A3A' : (q === 0 || q === 5) ? '#7A5A6A' : '#C8AAB4'; }
    if(o.giant){ f = (q === 2 && r === 1) ? '#C8FF7A' : (q === 3 && r === 2) ? '#FFE08A' : (q === 4 && r === 2) ? '#C84A3A' : (q === 0 || q === 5) ? '#5A7038' : '#86AC5A'; }
    if(o.upfall){ f = (q === 2 && r === 1) ? '#8AD8FF' : Math.hypot(q - 2, r - 1) < 1.5 ? '#D8F4FF' : (q === 4 && r === 2) ? '#C84A3A' : (q === 0 || q === 5) ? '#4A7060' : '#74A07C'; }
    if(o.desertrail){ f = (r === 1 && q >= 1 && q <= 3) ? '#8A5A3A' : (r === 1 && q === 4) ? '#FFD890' : (q === 4 && r === 2) ? '#C84A3A' : (q === 0 || q === 5) ? '#2E2448' : '#B0926E'; }
    if(o.coral){ f = (q === 2 && r === 1) ? '#FF9A8A' : Math.hypot(q - 2, r - 1) < 1.5 ? '#FFC8B8' : (q === 4 && r === 2) ? '#C84A3A' : (q === 0 || q === 5) ? '#15506A' : '#7AAAA4'; }
    if(o.cloudgarden){ f = (q === 2 && r === 1) ? '#E8DCC0' : (r === 1 && q > 2) ? '#4A4060' : (q === 2 && r === 2) || (q === 1 && r === 3) ? '#FFD060' : (q === 0 || q === 5) ? '#FFFFFF' : '#92BC7C'; }
    if(o.marsh){ f = (q === 1 && r === 1) ? '#D8FF6A' : (q === 2 && r === 1) ? '#B8E890' : (q === 4 && r === 1) ? '#C84A3A' : (q === 0 || q === 5) ? '#2A3A2A' : '#5A7A52'; }
    if(o.lakecastle){ f = (q === 2 && r === 3) ? '#D8F0FA' : (q === 2 && r === 0) ? '#FFD870' : Math.hypot(q - 2, r) < 1.5 ? '#FFE8A0' : r === 1.5 ? '#FFFFFF' : (q === 0 || q === 5) ? '#4A6A7A' : '#8AA8A4'; }
    if(o.dreamisle){ f = (q === 1 && r === 1) ? '#FFD27A' : (q === 4 && r === 2) ? '#B88AFF' : Math.hypot(q - 1, r - 1) < 1.5 ? '#FFE8B0' : Math.hypot(q - 4, r - 2) < 1.5 ? '#D8C0FF' : '#B8A4C0'; }
    if(o.observatory){ f = (q === 1 && r === 1) ? '#C8963A' : (q === 4 && r === 2) ? '#FFD870' : Math.hypot(q - 4, r - 2) < 1.5 ? '#FFE8A0' : (q + r) % 5 === 0 ? '#B8A8FF' : '#76749A'; }
    if(o.glacier){ f = (q === 1 && r === 1) || (q === 2 && r === 1) || (q === 4 && r === 2) ? '#D8F4FF' : (q === 3 && r === 2) ? '#0A1A34' : (q + r) % 4 === 0 ? '#7AFFC8' : '#9AB8D0'; }
    if(o.glassdune){ f = (q === 1 && r === 1) || (q === 4 && r === 2) ? '#8AD8FF' : Math.hypot(q - 1, r - 1) < 1.5 || Math.hypot(q - 4, r - 2) < 1.5 ? '#FFF0A0' : (q === 0 || q === 5) ? '#A8844C' : '#D8BF8A'; }
    if(o.fest){ f = (q === 1 && r === 1) || (q === 4 && r === 2) ? '#FF5A2A' : Math.hypot(q - 4, r - 2) < 1.5 ? '#FFB060' : (q === 0 || q === 5) ? '#4A3430' : (q + r) % 4 === 1 ? '#FFD060' : '#8A786C'; }
    if(o.cave){ f = (q === 1 && r === 1) || (q === 4 && r === 2) ? '#8AD8FF' : Math.hypot(q - 1, r - 1) < 1.5 || Math.hypot(q - 4, r - 2) < 1.5 ? '#C8ECFF' : (q === 0 || q === 5) ? '#2E3E4C' : '#5E7A88'; }
    if(o.sprout){ f = (q === 1 && r === 1) || (q === 4 && r === 2) ? '#FFE070' : Math.hypot(q - 1, r - 1) < 1.6 || Math.hypot(q - 4, r - 2) < 1.4 ? '#9AE87A' : (q === 0 || q === 5) ? '#3A4A2E' : '#6A8A52'; }
    if(o.stilled){ f = (q === 1 && r === 1) || (q === 4 && r === 2) ? '#E8C060' : (q + r) % 4 === 1 ? '#FF9A8A' : (q === 0 || q === 5) ? '#4A3E3A' : '#A49686'; }
    if(o.whale){ f = (q === 2 && r === 1) || (q === 3 && r === 3) ? '#1A2438' : (q + r) % 5 === 2 ? '#F4F8FF' : '#7E96B4'; }
    if(o.rail){ f = r === 2 ? '#5A4030' : (q + r) % 4 === 1 ? '#F4F8FF' : '#AABCCC'; }
    if(o.paper){ f = (q === 1 && r === 1) || (q === 4 && r === 3) ? '#FFF4E8' : (q + r * 2) % 5 === 2 ? '#D84A4A' : (q === 0 || q === 5) ? '#8A6A4A' : '#E8D8B8'; }
    if(o.forge){ const d = Math.hypot(q - 2, (r - 1.5) * 1.15); f = (q === 2 && r === 1) || (q === 4 && r === 2) ? '#2A2A34' : d < 1.3 || Math.hypot(q - 4, (r - 2) * 1.15) < 1.2 ? '#FFB060' : (q + r) % 4 === 0 ? '#5A4640' : '#A8968A'; }
    if(o.prism){ const k = (q * 2 + r * 3) % 7; f = k === 0 ? '#FF4A5A' : k === 3 ? '#FFC830' : k === 5 ? '#3A7AFF' : '#E8C49A'; }
    if(o.skyloom){ f = (q === 1 && r === 0) || (q === 4 && r === 3) ? '#E8C060' : (r === 1 && q === 2) || (r === 2 && q === 3) ? '#FFE890' : (q + r) % 4 === 0 ? '#FFFFFF' : '#F0D0DC'; }
    if(o.gears){ const d = Math.hypot(q - 2, (r - 1.5) * 1.15); f = d < 0.6 ? '#C8984A' : d < 1.6 ? '#FFD88A' : (q + r) % 4 === 0 ? '#5A5874' : '#9AA0B8'; }
    if(o.library){ f = (q === 0 || q === 5) ? '#7A5A44' : (q + r * 2) % 5 === 2 ? '#9FD8FF' : (q + r) % 4 === 0 ? '#F4ECD8' : '#B8C8D8'; }
    if(o.ashen){ const d = Math.hypot(q - 2, (r - 1.2) * 1.1); f = d < 0.6 ? '#2A2224' : d < 1.5 ? '#D8CCC4' : (q * 3 + r) % 4 === 1 ? '#FF7A2A' : '#9A8A82'; }
    if(o.crystal){ const d = Math.hypot(q - 2, (r - 1.5) * 1.1); f = d < 0.6 ? col : d < 1.7 ? '#D8CCFF' : (q + r) % 3 === 0 ? '#FF8A4A' : '#5C5878'; }
    s += hex(cx, cy, f); }
  if(o.arrow) s += `<path d="M30 52 H150" stroke="#8a5a20" stroke-width="5" stroke-linecap="round"/><path d="M140 42 L156 52 L140 62" fill="none" stroke="#8a5a20" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<svg viewBox="0 0 180 100" class="mech-svg">${s}</svg>`; }
async function mechIntro(m){
  const k = mechOf(m); if(!k) return; save.seenMech = save.seenMech || {}; if(save.seenMech[k]) return;
  save.seenMech[k] = 1; persist(); const M = MECH[k]; sfx.page(); $('banner').hidden = true;
  const el = $('mech'); el.innerHTML = `<div class="mech-card glass"><small>새 지형 규칙</small><b>${M.i} ${M.t}</b>${mechSvg(M.svg)}<p>${M.d}</p><button class="btn primary" id="mechOk">알겠어요</button></div>`; el.hidden = false;
  await new Promise(res => { let done = false; const fin = () => { if(done) return; done = true; el.hidden = true; res(); }; $('mechOk').onclick = () => { sfx.click(); fin(); }; if(REC) wait(1.8).then(fin); });
}
// 보스 등장: 위아래 검은 띠 + 카메라가 보스에게 다가가고 이름 카드가 떠요
async function bossIntro(v){
  if(!v) return; const u = v.u; const d = u.data; const m = MAPS.find(x => x === B.map) || B.map; const col = d.phase ? '#' + new THREE.Color(d.phase.color).getHexString() : '#FFD27A';
  const el = $('bossin'); el.style.setProperty('--bc', col);
  el.innerHTML = `<i class="bi-bar t"></i><i class="bi-bar b"></i><div class="bi-card"><div class="bi-por">${porImg(u.id, true, 'bi')}</div><div class="bi-txt"><small>👑 ${m.act || 1}막 보스</small><b>${d.name}</b><p>${d.phase ? `체력 절반에서 「${d.phase.name}」 · ${d.phase.sig}` : '쓰러뜨리면 다음 막이 열려요'}</p></div></div>`;
  el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); el._v0 = NOW; document.body.classList.add('cine');
  const keep = { d: E.camDist, t: E.camT.clone(), p: E.camPitch, y: E.camYaw }; const p = v.ch.obj.position;
  E.camT.set(p.x, 1.2, p.z); E.camDist = keep.d * 0.46; E.camPitch = 0.42; E.camYaw = -1.3;
  play(v.ch, 'Cheer', { loop: false }); flash(v.ch, new THREE.Color(col).getHex(), 1.1); E.shake = 0.35; sfx.bossIn();
  FX.shock(p.x, p.z, 3.2, new THREE.Color(col).getHex(), { dur: 0.9 }); FX.glow(p.x, 1.4, p.z, new THREE.Color(col).getHex(), 4, 1.0);
  await wait(2.1);
  play(v.ch, 'Idle'); el.classList.remove('go'); el.hidden = true; document.body.classList.remove('cine'); E.camDist = keep.d; E.camT.copy(keep.t); E.camPitch = keep.p; E.camYaw = keep.y;
}
async function cutIn(v, sk){
  const u = v.u; const ally = u.side === 'ally'; const H = ally ? HEROES.find(h => h.id === u.id) : null;
  const col = ally ? CRESTS[H.crest].color : '#E0352B';
  const el = $('cutin'); el.style.setProperty('--cc', col);
  el.innerHTML = `<div class="ci-dim"></div><div class="ci-band"><div class="ci-por">${porImg(u.id, !ally, 'ci')}</div><div class="ci-txt"><small>${ally ? H.name + ' · 필살기' : u.data.name}</small><b>${sk.icon} ${sk.name}</b></div><i class="ci-streak"></i><i class="ci-streak s2"></i></div>`;
  el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); el._v0 = NOW;
  const keep = { d: E.camDist, t: E.camT.clone() }; E.camDist = keep.d * 0.72; const p = v.ch.obj.position; E.camT.set(p.x, 0, p.z);
  sfx.legend ? sfx.legend() : sfx.skill(); FX.glow(p.x, 1.2, p.z, new THREE.Color(col).getHex(), 3.5, 0.9);
  await wait(1.05);
  el.classList.remove('go'); el.hidden = true; E.camDist = keep.d; E.camT.copy(keep.t);
}
function focus(u){ const { x, z } = hexPos(u.q, u.r); E.camT.set(E.boardCenter.x * 0.55 + x * 0.45, 0, E.boardCenter.z * 0.55 + z * 0.45); }
async function aiTurn(u){
  await wait(u.side === 'enemy' ? 0.35 : 0.2);
  const pl = B.aiPlan(u);
  if(pl.move && (pl.move.q !== u.q || pl.move.r !== u.r)){ B.move(u, pl.move.q, pl.move.r); await play_(B.flush()); }
  if(pl.sid){
    if(u.side === 'ally'){ const pv = B.preview(u, pl.sid, pl.q, pl.r); renderSkillBar(u, pl.sid); markPreview(u, pl.sid, pl.q, pl.r, pv); await wait(0.5); }
    B.use(u, pl.sid, pl.q, pl.r); await play_(B.flush());
  }
}

/* ---------- 내 차례 조작 ---------- */
let turnDone = null;
function playerTurn(u){
  return new Promise(res => {
    turnDone = res; mode = 'idle'; sel = null; pend = null;
    renderSkillBar(u); showMoves(u);
  });
}
function endPlayerTurn(){ if(turnDone){ const f = turnDone; turnDone = null; $('tip').hidden = true; clearMarks(); f(); } }
function showMoves(u){
  clearMarks(); if(u.moved) return;
  for(const r of B.reachable(u).values()) markHex(r.q, r.r, 0x3d8bff, 0.28);
  // 이 자리에서 바로 쓸 수 있는 기술 대상도 옅게
}
function renderSkillBar(u, hot){
  const bar = $('skills');
  const locked = u.side === 'ally' ? u.data.skills.filter(s => !u.skills.includes(s)).map((s, i) => ({ id: 'lock', name: SKILLS[s].name, icon: '🔒', dis: true, lockTxt: SKILLS[s].ult ? '★2' : 'Lv 2' })) : [];
  const items = [{ id: 'move', name: u.moved ? '이동 끝' : '이동', icon: '👣', dis: u.moved }, ...u.skills.map(s => ({ id: s, name: SKILLS[s].name, icon: SKILLS[s].icon, dis: !B.canUse(u, s), cd: u.cds[s] || 0 })), ...locked, { id: 'wait', name: '차례 끝', icon: '⏳' }];
  bar.innerHTML = items.map((it, i) => `<button class="skb ${mode === it.id || hot === it.id ? 'on' : ''} ${it.lockTxt ? 'locked' : it.dis ? 'dis' : ''} ${SKILLS[it.id] && SKILLS[it.id].ult ? 'ult' : ''}" data-id="${it.id}"><span class="i">${it.icon}</span><b>${it.name}</b>${SKILLS[it.id] && SKILLS[it.id].range && !it.lockTxt ? `<small class="rg">${rangeShort(u, SKILLS[it.id])}</small>` : ''}${SKILLS[it.id] && !it.lockTxt ? `<span class="pips">${picks(u, it.id).map(x => `<i class="t${x.t}"></i>`).join('')}</span>` : ''}${it.cd ? `<em>${it.cd}</em>` : ''}${it.lockTxt ? `<em class="lk">${it.lockTxt}</em>` : ''}${i >= 1 && i <= 3 && !it.lockTxt && it.id !== 'wait' ? `<kbd>${i}</kbd>` : ''}</button>`).join('');
  bar.querySelectorAll('.skb').forEach(b => b.onclick = () => pressSkill(b.dataset.id));
  bar.querySelectorAll('.skb').forEach(b => { const s = SKILLS[b.dataset.id]; if(s && s.desc) b.title = s.desc; });
}
// 이 영웅이 이 기술에 고른 갈래 (뿌리·줄기·꽃)
const picks = (u, sid) => { if(u.side !== 'ally' || !save.heroes || !save.heroes[u.id]) return []; return branchPicked(save.heroes[u.id], sid).map((bid, t) => ({ t, ...(branchOpts(SKILLS[sid], t).find(x => x.id === bid) || {}) })).filter(x => x.name); };
const brChips = (u, sid, mini) => { const p = picks(u, sid); if(mini) return p.length ? `<div class="tbr mini">${p.map(x => `<span class="t${x.t}" title="${x.d}"><i>${x.icon}</i>${x.name}</span>`).join('')}</div>` : ''; return p.length ? `<div class="tbr">${p.map(x => `<span class="t${x.t}" title="${BR_TIERS[x.t]}"><i>${x.icon}</i>${x.name}<small>${x.d}</small></span>`).join('')}</div>` : ''; };
const rangeShort = (u, s) => { const [a, b] = B ? B.rangeOf(u, s) : s.range; if(s.target === 'self') return s.aoe === 'self2' ? '주변2' : s.aoe === 'ring1' ? '둘레1' : '자신'; return (a === b ? b : a + '~' + b) + '칸'; };
// 사거리 칸 모두 옅게 칠하기
function markRange(u, id){
  const s = SKILLS[id]; if(!s || !s.range) return;
  if(s.target === 'self'){ for(const h of B.aoeHexes(u, s, u.q, u.r)) markHex(h.q, h.r, 0xffd27a, 0.2, false); return; }
  const [a, b] = B.rangeOf(u, s);
  for(const t of B.tiles.values()){ const d = dist(u, t); if(d >= a && d <= b && t.t !== 'rock') markHex(t.q, t.r, 0xffe9b0, 0.16, false); }
}
function pressSkill(id){
  const u = curU; if(!turnDone || !u) return;
  sfx.click();
  if(id === 'lock'){ toast('레벨을 올리거나 승급하면 풀려요'); return; }
  if(id === 'wait'){ endPlayerTurn(); return; }
  if(id === 'move'){ mode = 'idle'; pend = null; showMoves(u); renderSkillBar(u); $('tip').hidden = true; return; }
  if(!B.canUse(u, id)){ toast(u.acted ? '이번 차례 행동은 끝났어요' : SKILLS[id].needMark ? '표식 걸린 적이 있어야 해요' : `${u.cds[id]}턴 뒤에 다시 쓸 수 있어요`); return; }
  mode = id; pend = null; renderSkillBar(u);
  clearMarks(); markRange(u, id); const ts = B.targets(u, id);
  for(const h of ts) markHex(h.q, h.r, 0xffb020, 0.38);
  showSkillTip(u, id, ts.length);
  if(SKILLS[id].target === 'self'){ pend = { q: u.q, r: u.r }; markPreview(u, id, u.q, u.r, B.preview(u, id, u.q, u.r)); }
}
function showSkillTip(u, id, n){
  const s = SKILLS[id];
  $('tip').hidden = false;
  $('tip').innerHTML = `<b>${s.icon} ${s.name} <em class="rgt">${rangeText(s, B.rangeOf(u, s)[1] - s.range[1])}${s.cd ? ` · 대기 ${Math.max(1, s.cd - ((u.skMod && u.skMod[id] && u.skMod[id].cd) || 0))}턴` : ''}</em></b><p>${s.desc || ''}</p>${brChips(u, id)}<small>${n ? (s.target === 'self' ? '한 번 더 누르거나 [실행]' : '노란 칸을 눌러 대상 고르기') : '지금 고를 수 있는 대상이 없어요'}</small>`;
}
function markPreview(u, id, q, r, pv){
  clearMarks(); const s = SKILLS[id]; markRange(u, id);
  for(const h of B.targets(u, id)) markHex(h.q, h.r, 0xffb020, 0.2, false);
  for(const h of pv.hexes) markHex(h.q, h.r, 0xff5a4e, 0.42);
  markHex(q, r, 0xffffff, 0.25);
  $('tip').hidden = false;
  const rows = pv.hits.map(h => `<li class="${h.u.side}"><span>${h.u.data.icon || ''} ${h.u.name}</span>${h.heal ? `<b class="heal">+${h.heal}</b>` : h.amt ? `<b>${h.amt}${h.amt >= h.u.hp ? ' 쓰러뜨림' : ''}</b>` : ''}<i>${(h.tags || []).join(' · ')}</i></li>`).join('');
  $('tip').innerHTML = `<b>${s.icon} ${s.name} <em class="rgt">${rangeText(s, B.rangeOf(u, s)[1] - s.range[1])}</em></b>${brChips(u, id, true)}${pv.notes.length ? `<div class="notes">${pv.notes.map(n => `<span>${n}</span>`).join('')}</div>` : ''}<ul>${rows || '<li>맞는 대상 없음</li>'}</ul><button class="btn primary" id="doIt">실행</button><small>같은 칸을 한 번 더 눌러도 실행돼요</small>`;
  $('doIt').onclick = () => confirmSkill();
  hpPreview(pv.hits);
}
async function confirmSkill(){
  const u = curU; if(!pend || !mode || busy) return;
  const id = mode; const { q, r } = pend; mode = 'idle'; pend = null; $('tip').hidden = true; clearMarks();
  busy = true; B.use(u, id, q, r); await play_(B.flush()); busy = false;
  if(B.over){ endPlayerTurn(); return; }
  for(const x of B.units) refreshBar(x); renderUnit(u); renderTimeline();
  if(u.moved && u.acted) { await wait(0.25); endPlayerTurn(); return; }
  renderSkillBar(u); showMoves(u);
}
async function onTap(px, py){
  const u = curU; if(!turnDone || !u || busy) return;
  const h = pickHex(px, py, B); if(!h) return;
  const target = B.unitAt(h.q, h.r);
  if(mode === 'idle'){
    const reach = B.reachable(u).get(key(h.q, h.r));
    if(reach){
      if(pend && pend.q === h.q && pend.r === h.r){
        pend = null; clearMarks(); busy = true; B.move(u, h.q, h.r); await play_(B.flush()); busy = false;
        for(const x of B.units) refreshBar(x); renderSkillBar(u); renderUnit(u);
        if(B.over){ endPlayerTurn(); return; }
        if(u.acted){ await wait(0.2); endPlayerTurn(); return; }
        clearMarks(); toast('기술을 고르세요'); return;
      }
      pend = { q: h.q, r: h.r }; showMoves(u);
      for(const p of reach.path) markHex(p.q, p.r, 0x3d8bff, 0.5);
      markHex(h.q, h.r, 0xffffff, 0.35); sfx.click();
      $('tip').hidden = false; $('tip').innerHTML = `<b>👣 여기로 이동</b><p>${tileNote(h)}</p><button class="btn primary" id="doMove">이동</button><small>같은 칸을 한 번 더 눌러도 돼요</small>`;
      $('doMove').onclick = () => onTapHex(h);
      return;
    }
    if(target){ renderUnit(target); return; }
    return;
  }
  // 기술 대상 고르기
  const ok = B.targets(u, mode).some(t => t.q === h.q && t.r === h.r);
  if(!ok){ if(target) renderUnit(target); return; }
  if(pend && pend.q === h.q && pend.r === h.r){ confirmSkill(); return; }
  pend = { q: h.q, r: h.r }; sfx.click();
  markPreview(u, mode, h.q, h.r, B.preview(u, mode, h.q, h.r));
}
function onTapHex(h){ const p = toScreen(new THREE.Vector3(hexPos(h.q, h.r).x, hexY(h.q, h.r), hexPos(h.q, h.r).z)); onTap(p.x, p.y); }
function tileNote(h){ const t = B.tile(h.q, h.r); const n = []; if(B.bmClouds && B.map.monae && B.bmClouds().some(c => c.q === t.q && c.r === t.r)) n.push('🌧️ 비구름: 곁 1칸에 아군이 적보다 적지 않으면 라운드마다 가까운 적 쪽으로 흘러가 비를 뿌려요'); if(t.memilAt) n.push('🌼 메밀꽃 무리: 곁을 지키면 가장 멀쩡한 적에게 달빛 꽃잎, 가장 다친 아군에게 햇살을 보내요'); if(t.grapeAt) n.push('🍇 포도 시렁: 곁을 지키면 덩굴손이 4칸 안 적을 감고, 이미 감긴 적은 꽉 조여 기절시켜요'); if(t.coilAt) n.push('🌀 모기향: 곁을 지키면 가리키는 쪽 세 줄 부채꼴로 연기가 퍼지고, 피울 때마다 시계 방향으로 한 칸씩 돌아요'); if(t.cricketAt) n.push('🦗 귀뚜라미: 곁을 지키면 적 쪽으로 폴짝 뛰고 울어서 3칸 안 적을 때려요. 울음이 겹친 적은 크게 맞아요'); if(t.benchAt) n.push('🪵 평상: 곁을 지키면 물수제비가 적에게서 적으로 통통 튕겨요. 곁 친구가 많을수록 더 많이 튕겨요'); if(t.eaveAt) n.push('💧 처마 끝: 곁을 지키면 낙숫물이 같은 적을 계속 맞혀 점점 세져요(지금 ' + (t.nsN || 0) + '방울, 네 방울째 기절)'); if(t.sunflowerAt) n.push('🌻 해바라기: 곁을 지키면 씨앗이 하나씩 여물어(지금 ' + (t.hjSeed || 0) + '알) 가까운 적에게 톡톡 쏘아요'); if(t.reapAt) n.push('🌾 낫 꽂은 볏단: 곁을 지키면 라운드마다 낫이 3칸 안 가장 지친 적을 베어요. 쓰러뜨리면 친구들이 기운을 차려요'); if(t.millAt) n.push('🪨 맷돌: 곁을 지키면 라운드마다 2칸 안 적을 갈고, 바로 곁 적은 기절시켜요. 곁 아군은 회복해요'); if(t.ipaeAt) n.push('🌳 이팝나무: 곁을 지키면 라운드마다 꽃잎이 3칸 안 친구를 감싸고, 친구에게 붙은 적을 때려요'); if(t.sproutAt) n.push('🌱 차나무 싹: 곁을 지키면 라운드마다 빗방울이 2칸 안 적을 적시고, 적 쪽으로 새 싹이 돋아요'); if(t.pipeAt) n.push('🎶 버들피리: 곁을 지키면 라운드마다 소리에 홀린 적이 옆 적에게 부딪쳐요. 곁 아군은 빨라져요'); if(t.halfAt) n.push('🌗 해달 장대: 곁을 지키면 낮엔 해가 3칸 안 적을 비추고, 밤엔 달이 적을 느리게 하고 곁 친구를 돌봐요'); if(t.burrowAt) n.push('🐸 개구리 굴: 곁을 지키면 라운드마다 개구리가 적이 몰린 곳으로 뛰어들어요'); if(t.thawAt) n.push('🫧 물구멍: 곁을 지키면 라운드마다 봄 개울물이 3칸 안 적을 적시고 먼 적을 끌어와요. 곁 아군은 씻겨요'); if(t.gateAt) n.push('🧧 입춘 대문: 곁을 지키면 라운드마다 적에게 둘러싸인 아군에게 봄 복이 내려 막아 주고 둘러싼 적을 혼내요'); if(t.sculptAt) n.push('🧊 얼음 조각상: 곁을 지키면 라운드마다 깎이고, 다 깎이면 깨져 3칸 안 적 셋에게 얼음 조각이 날아가요'); if(t.deskAt) n.push('📖 서안: 곁을 지키면 라운드마다 천자문을 한 글자씩(천·지·현) 읽어 적을 혼내요'); if(t.roastAt) n.push('🍠 군고구마 통: 곁을 지키면 라운드마다 가장 지친 아군에게 고구마를 던지고 곁 적에게 뜨거운 김을 뿜어요'); if(t.pileAt) n.push('☃️ 눈 더미: 곁을 지키면 라운드마다 눈덩이가 줄을 따라 굴러 처음 만난 적을 덮쳐요'); if(t.tubAt) n.push('🥬 김장 대야: 곁을 지키면 붙어 선 아군 줄을 따라 양념이 건너가 줄에서 2칸 안 적을 맞혀요'); if(t.mumAt) n.push('🌼 서리 국화: 곁을 지키면 라운드마다 서리가 한 칸씩 넓게 퍼져요 (지금 ' + (t.frostR || 0) + '칸)'); if(t.circleAt) n.push('🌕 달맞이 원: 곁을 지키면 라운드마다 강강술래가 돌며 2칸 안 적을 빙글 옮겨요'); if(t.drumAt) n.push('🥁 풍물 북: 곁을 지키면 라운드마다 장단이 빨라지며 2칸 안 적을 울려요 (지금 장단 ' + (t.pmBeat || 0) + ')'); if(t.nestAt) n.push('🐦 까치 둥지: 곁을 지키면 라운드마다 까치가 먼 적을 물어 끌어와요'); if(t.swingAt) n.push('🌿 창포 그네: 곁 1칸에 아군이 적보다 적지 않으면 라운드마다 좌우 5칸 적을 차서 느리게 해요'); if(t.canAt) n.push('🔥 쥐불 깡통: 곁 1칸에 아군이 적보다 적지 않으면 라운드마다 불 바퀴(1칸+곁 아군 수, 최대 3칸)로 적을 태워요'); if(t.reelAt) n.push('🪁 방패연 얼레: 곁 1칸에 아군이 적보다 적지 않으면 라운드마다 연이 두 칸 떨어진 자리 중 적이 가장 많은 곳으로 내리꽂혀요'); if(t.patAt) n.push('🥣 팥죽 가마솥: 곁 1칸에 아군이 적보다 적지 않으면 라운드마다 2칸 안 적에게 팥죽이 튀어 밀어내요'); if(t.mailAt) n.push('✉️ 우체통: 곁 1칸에 아군이 적보다 적지 않으면 라운드마다 편지가 적 셋까지 튕겨 날아가요'); if(t.gamAt) n.push('🍅 감나무: 곁 1칸에 아군이 적보다 적지 않으면 가까운 적 자리에 홍시를 찍어 다음 라운드에 떨어뜨려요'); if(B.gamMarks && [...B.gamMarks.values()].some(m => dist({ q: m.tq, r: m.tr }, h) <= 1)) n.push('🍅 홍시 떨어질 자리: 다음 라운드 시작에 철퍼덕!'); if(t.bakAt) n.push(`🎊 박 바구니(오자미 ${t.bak}/3): 2칸 안 아군이 적보다 적지 않으면 라운드마다 +1(둘 이상이면 +2), 3개면 펑!`); if(t.melonAt) n.push(t.melon > 0 ? '🍉 익은 수박: 곁 1칸에 아군이 적보다 적지 않으면 라운드마다 쪼개 회복+수박씨 공격' : `🍉 다시 익는 중(${t.melon === -2 ? 2 : 1}라운드)`); if(t.cherry) n.push('🌸 벚나무: 곁 1칸에 아군이 있으면 라운드마다 가까운 적 쪽으로 꽃잎 길을 깔아요'); if(B.sakPetals && B.sakPetals.has(key(h.q, h.r))) n.push(`🌸 꽃잎 길(${B.sakPetals.get(key(h.q, h.r))}라운드): 라운드 시작에 위 적은 피해+둔화, 아군은 회복+신속`); if(t.fish) n.push(`🎣 얼음 낚시 구멍: 입질 ${t.bite}/2 · 곁 1칸에 아군이 있으면 입질이 와요 · 2번이면 월척이 체력 많은 적을 철썩`); if(t.sled) n.push('🛷 썰매 출발대: 라운드가 바뀔 때 위에 선 아군은 동쪽으로 미끄러져 앞의 적을 들이받아요(적은 서쪽으로)'); if(t.perch) n.push('🍁 갈대 횃대: 곁 1칸에 아군이 있으면 고추잠자리가 적이 가장 많은 곧은 줄로 5칸 돌진(피해+표식)'); if(t.tea) n.push(`🍵 차나무: 찻잎 ${t.leaf}/3 · 곁 1칸에 아군이 더 많으면 찻잎을 따요 · 3장이면 햇차 김(2칸 안 적 피해+둔화, 아군 회복+수호)`); if(B.map.bamboo && B.laneRows && B.laneRows().includes(t.row)) n.push('🎋 바람길: 짝수 라운드마다 바람이 적을 최대 4칸 밀어요'); if(t.tub) n.push('🫧 빨래통: 라운드마다 비눗방울을 불어요'); if(B.map.laundry && B.soapAt && B.soapAt(h.q, h.r)) n.push('🫧 비눗방울: 가까운 적에게 떠가 톡 터져요'); if(t.rip) n.push('🫧 물결 돌: 라운드마다 물결이 1→2→3칸으로 번져요'); if(t.top) n.push('🪀 팽이: 곁에 아군이 더 많으면 반대쪽으로 굴러가 적에게 박치기'); if(t.pot) n.push('⚱️ 도자기: 위 유닛이 맞으면 깨져 곁에 조각 피해'); if(t.kiln) n.push('🔥 가마: 2라운드마다 2칸 안에 새 도자기를 구워요'); if(t.pen) n.push('🐑 양 우리: 양이 들어오면 아군 모두 회복+수호'); if(B.map.pasture && B.sheepList().some(s => s.q === h.q && s.r === h.r)) n.push('🐑 구름 양: 4칸 안 가장 가까운 적에게서 두 칸 달아나요'); if(t.mortar) n.push(B.feastSoon ? '🌕 떡방아: 다음 라운드 보름달 잔치! 곁 1칸에 더 많이 선 편이 잔치를 열어요' : '🪵 떡방아: 3라운드마다 보름달이 뜨면 곁에 선 편이 떡잔치를 열어요'); if(t.scastle) n.push(t.sown === 1 ? '🏰 파랑 깃발 모래성: 라운드마다 가까운 적에게 조개 포탄' : t.sown === -1 ? '🏰 빨강 깃발 모래성: 곁에 아군을 더 세우면 빼앗아요' : '🏰 빈 모래성: 곁 1칸에 더 많이 선 편이 차지해요'); if(t.spring) n.push('♨️ 온천: 라운드마다 회복하고 찬기가 풀려요. 여기서 공격하면 +25%'); if(t.dom){ const line = B.domLines().find(l => l.includes(t)); const end = line && (t === line[0] || t === line[line.length - 1]); n.push(t.dup >= 1 ? (end ? '🁢 도미노 줄 끝: 라운드가 시작될 때 여기 선 유닛이 줄을 밀어 넘겨요(상대편만 깔려요)' : '🁢 도미노 줄: 상대가 줄 끝에서 밀면 깔려요') : '🁢 넘어진 도미노: 곧 다시 서요'); } if(t.hive) n.push('🐝 벌집: 꽃가루를 가진 아군이 곁 1칸에 오면 벌 떼가 가까운 적 둘을 쏘아요 · 아군이 없으면 적이 꿀을 훔쳐요'); if(t.nectar) n.push('🌼 꿀꽃: 라운드가 시작될 때 위에 선 아군이 꽃가루를 묻혀요'); if(t.candy) n.push('🍬 별사탕 기계: 곁 1칸에 선 유닛은 라운드마다 별사탕 +1(최대 3) · 슈거 러시 때 곁의 상대에게 터져요'); else if(B.map.candy && B.tiles && [...B.tiles.values()].some(c => c.candy && Math.max(Math.abs(c.q - h.q), Math.abs(c.r - h.r), Math.abs(c.q + c.r - h.q - h.r)) === 1)) n.push('🍬 별사탕 기계 곁: 라운드마다 별사탕을 받아요'); if(t.gold) n.push('🪙 금화 더미: 아군은 라운드마다 게이지 +150·공격 +30%, 적은 5 회복 · 용의 숨결이 노리는 곳'); if(B.breathAt && B.breathAt.has(key(h.q, h.r))) n.push('🔥 다음 라운드에 용의 숨결이 닿는 칸: 적 9 피해+화상, 아군 4 피해+화상'); if(B.balloons && B.balloons.length){ const bl = B.ballList(); if(bl.some(b => b.next.q === h.q && b.next.r === h.r)) n.push('🎈 다음 라운드에 열기구가 와서 모래주머니를 떨어뜨릴 칸: 적은 8 피해+기절, 아군은 6 회복+가속'); else if(bl.some(b => b.q === h.q && b.r === h.r)) n.push('🎈 지금 열기구가 떠 있는 칸 · 다음 라운드엔 옆으로 떠가요'); } if(t.saw && t.smate){ const o = B.unitAt(t.smate.q, t.smate.r); n.push('⚖️ 시소 끝: 아군이 서 있으면 라운드 시작에 쿵! 맞은편 끝 위 적은 7 피해+기절, 맞은편 곁 적은 5 피해+둔화' + (o && o.alive ? ` · 맞은편: ${o.data.name}` : ' · 맞은편은 비어 있어요')); } if(t.umb) n.push('☂️ 큰 우산: 곁 1칸은 소나기에도 마른 땅 · 우산 밑 아군은 소나기 때 5 회복+수호'); else if(B.map.rainy && B.dry && B.dry(h)) n.push('🌂 우산 밑 마른 땅: 소나기가 와도 젖지 않아요'); else if(B.rainAt && B.rainAt.has(key(h.q, h.r))) n.push('🌧️ 다음 라운드에 소나기가 쏟아질 칸: 적은 7 피해+둔화, 아군은 3 피해'); if(t.tramp) n.push('🎪 트램펄린: 라운드가 바뀌면 위에 선 이를 가장 가까운 상대 곁으로 튕겨 보내요 · 아군이 내려앉으면 곁의 적 6 피해+둔화'); if(t.orgel) n.push(`🎵 태엽 오르골: 태엽 ${t.wind}/3 · 곁에 아군이 있으면 라운드마다 한 칸 감겨요 · 다 감기면 2칸 안 적을 끌어와 6 피해+둔화`); if(t.knoll) n.push(t.up ? '🪨 솟은 숨 돌기: 여기서 치면 피해 +25% · 다음 라운드엔 가라앉아요' : '🪨 가라앉은 숨 돌기: 다음 라운드에 솟아요 · 위의 적은 7 피해+기절, 아군은 수호'); if(t.fall) n.push('🌊 거꾸로 흐르는 폭포: 위에 선 아군은 라운드마다 6 회복 · 곁의 적은 밀려나며 5 피해+둔화'); else if(B.fallAt && B.fallAt.has(key(h.q, h.r))) n.push('💦 폭포 곁: 라운드가 바뀌면 적은 바깥으로 밀려나며 5 피해+둔화'); if(t.belt) n.push(`🛤️ 별빛 화물칸: 라운드가 바뀌면 위에 탄 이를 ${['오른쪽', '오른쪽 위', '왼쪽 위', '왼쪽', '왼쪽 아래', '오른쪽 아래'][t.beltDir] || '앞'}으로 한 칸 실어 날라요 · 적은 5 피해+둔화, 아군은 별빛`); if(t.coral) n.push('🪸 산호 등불: 매 라운드 3칸 안 가장 가까운 적을 끌어오고, 곁의 적에게 6 피해+둔화 · 곁의 아군은 수호'); else if(B.coralAt && B.coralAt.has(key(h.q, h.r))) n.push('🌺 산호 등불 곁: 라운드가 바뀌면 적은 6 피해+둔화, 아군은 수호'); if(t.dial) n.push('🕰️ 해시계: 3칸 그림자가 매 라운드 시작에 적을 때리고(6 피해+둔화) 아군은 빨라져요 · 그 뒤 한 칸 돌아요'); if(B.dialAt && B.dialAt.has(key(h.q, h.r))) n.push('🌑 해시계 그림자: 라운드가 바뀌면 적은 6 피해+둔화, 아군은 가속'); else if(B.map.cloudgarden && B.dialList && B.dialList().some(d => d.next.some(x => x.q === h.q && x.r === h.r))) n.push('다음 그림자 자리: 한 라운드 뒤 그림자가 여기로 돌아와요'); else if(B.map.cloudgarden && t.t === 'forest') n.push('구름 덤불: 원거리 피해 −25%'); if(t.fly) n.push('✨ 반딧불 떼: 매 라운드 가장 가까운 적에게 한 칸씩 날아가 쏘아요(6 피해+둔화). 위에 선 아군은 라운드 시작에 4 회복+별빛'); if(B.flyNext && B.flyNext.has(key(h.q, h.r))) n.push('➡️ 다음 라운드에 반딧불 떼가 이 칸으로 날아와요'); if(t.pool) n.push('🪞 호수 거울: 이 위에 선 이의 물그림자가 위아래 뒤집힌 자리를 2라운드마다 내리쳐요'); if(B.lakeAt && B.lakeAt.has(key(h.q, h.r))) n.push([...B.lakeAt.get(key(h.q, h.r))].includes('enemy') ? '🌊 곧 적의 물그림자! 아군은 비키세요(6 피해)' : '🗡️ 곧 아군의 물그림자! 적은 9 피해+둔화, 아군은 수호'); if(t.lamp) n.push(t.lampOwn === 'ally' ? '🏮 아군 꿈 등불: 3라운드마다 둘레 2칸 적을 잠재워요' : t.lampOwn === 'enemy' ? '🏮 적의 꿈 등불: 밟아서 되찾으세요!' : '🏮 꿈 등불: 밟은 편의 빛이 돼요'); if(B.lampAt && B.lampAt.has(key(h.q, h.r))) n.push([...B.lampAt.get(key(h.q, h.r))].includes('enemy') ? '💤 곧 적의 꿈 물결! 아군은 비키세요(5 피해+둔화)' : '🌙 곧 아군의 꿈 물결! 적은 7 피해+기절'); if(t.scope) n.push('🔭 망원경: 이 위에 선 이가 가장 가까운 상대를 겨눠요(3라운드마다 유성)'); if(B.meteorAt && B.meteorAt.has(key(h.q, h.r))) n.push([...B.meteorAt.get(key(h.q, h.r))].includes('enemy') ? '☄️ 곧 적의 유성! 아군은 비키세요(6 피해)' : '🌠 곧 아군의 유성! 적은 10 피해+화상'); if(t.thin > 0) n.push(t.thin === 2 ? '🧊 얇은 얼음: 이 위에서 두 번 맞으면 깨져 빠져요(적 9 피해+기절)' : '💢 금 간 얼음: 한 번 더 맞으면 깨져 빠져요!'); else if(t.thin < 0) n.push(`크레바스: ${-t.thin}라운드 뒤 다시 얼어요(지나갈 수 없어요)`); if(B.auroraAt && B.auroraAt.has(key(h.q, h.r))) n.push('🌌 곧 오로라! 얼음 위 적은 빠지고, 아군은 6 회복+별빛'); if(t.mirage > 0) n.push('🌫️ 신기루: 이 위에 선 이는 상대의 공격을 한 번 흘려보내요'); else if(t.mirage < 0) n.push(`걷힌 신기루: ${-t.mirage}라운드 뒤 다시 피어요`); if(B.glareAt && B.glareAt.has(key(h.q, h.r))) n.push('☀️ 곧 눈부심! 적은 8 피해+표식, 아군은 별빛'); else if(B.map.glassdune && !t.mirage && B.glareHexes && B.glareHexes().some(x => x.q === h.q && x.r === h.r)) n.push('신기루 곁: 3라운드마다 햇빛이 튕겨요'); if(t.stall > 0) n.push('🏮 등불 가판대: 밟으면 등불을 들어요 · 3라운드마다 풍등으로 띄워 적에게 불꽃을 떨궈요'); else if(t.stall < 0) n.push(`빈 가판대: ${-t.stall}라운드 뒤 등불이 다시 걸려요`); if(B.festFoe && B.festFoe.has(key(h.q, h.r))) n.push('🎆 곧 아군 풍등 불꽃이 떨어지는 칸(적 12 피해+화상)'); if(B.festAlly && B.festAlly.has(key(h.q, h.r))) n.push('⚠️ 적의 풍등 불꽃이 떨어질 칸(4 피해)'); if(t.echo) n.push(B.songAt ? '🎶 곧 동굴의 노래! 울림돌 둘레 적은 7 피해+기절, 아군은 회복+가속' : '🪨 울림돌: 이 위에서 맞은 피해는 다음 라운드에 절반이 메아리로 되울려요'); else if(B.songAt && B.songAt.has(key(h.q, h.r))) n.push('🎶 울림돌 곁: 곧 노래가 퍼져요(적 기절·아군 회복)'); if(t.seed) n.push('🌱 별 씨앗: 매 라운드 별 덩굴이 가까운 적 쪽으로 자라요'); else if(t.vine) n.push(B.harvestAt ? '🌾 곧 별 수확! 덩굴 위 적은 10 피해+기절, 아군은 별빛' : '🌿 별 덩굴: 위 적은 매 라운드 4 피해+둔화, 아군은 3 회복'); if(t.statue) n.push('⏸️ 멈춘 시계 석상: 종이 울려도 위에 선 이는 되감기지 않아요 · 아군은 별빛'); else if(B.map.stilled && t.t === 'forest') n.push('깨진 돌기둥: 원거리 피해 −25%'); if(t.hole) n.push(B.spoutAt ? '🐋 물기둥이 곧 솟아요! 위에 선 적은 10 피해+기절, 아군은 8 회복+별빛' : '고래 숨구멍: 3라운드마다 물기둥(아군 회복·적 기절) · 둘레 적은 밀려나요'); else if(B.spoutAt && B.spoutAt.has(key(h.q, h.r))) n.push('💦 숨구멍 곁: 물기둥이 솟으면 적은 바깥으로 밀려나요'); else if(B.map.whale && t.t === 'forest') n.push('구름 덤불: 원거리 피해 −25%'); if(t.rail) n.push(B.trainAt && B.trainAt.has(key(h.q, h.r)) ? '🚨 경적! 다음 라운드에 얼음 기차가 이 선로를 지나가요(적 12 피해+기절, 아군 6 피해+밀림)' : '선로: 3라운드마다 얼음 기차가 지나가요 · 선로 바로 곁 아군은 기차 바람에 가속'); else if(B.map.rail && t.t === 'forest') n.push('눈 덮인 전나무: 원거리 피해 −25%'); if(t.crane) n.push(B.craneAt ? '🌬️ 큰 바람이 곧 불어요! 종이학 위의 모두가 짝 칸과 자리를 바꿔요' : '종이학 칸: 들어서면 짝 칸으로 날아가요(아군 가속·곁 적 피해, 적 둔화) · 3라운드마다 큰 바람에 자리가 바뀌어요'); else if(B.map.paper && t.t === 'forest') n.push('종이 병풍: 원거리 피해 −25%'); if(t.flower) n.push(B.moonAt ? '🌙 달꽃이 곧 피어요! 아군은 10 회복+가속, 적은 8 회복+수호' : '달꽃 칸: 이 위 적을 아군이 치면 꽃가루 표식(받는 피해 +30%) · 3라운드마다 피어요'); if(t.anvil) n.push(B.forgeAt && B.forgeAt.has(key(h.q, h.r)) ? '🔨 모루가 곧 터져요! 둘레 적은 9 피해+화상' : `모루 열기 ${t.heat}/3: 아군이 밟으면 담금질(차례 당김${t.heat >= 2 ? '·수호' : ''}${t.heat >= 3 ? '·별빛' : ''}) · 열기 3이면 3라운드마다 둘레 적에게 터져요`); else if(B.forgeAt && B.forgeAt.has(key(h.q, h.r))) n.push('🔥 곧 모루가 터지는 자리: 적은 9 피해+화상'); if(t.fruit > 0) n.push(B.fruitAt && B.fruitAt.has(key(h.q, h.r)) ? '🍎 열매가 곧 떨어져요! 아군은 8 회복+별빛, 적은 9 피해+기절' : '열매 칸: 3라운드마다 열매가 떨어져 아군 회복·적 기절 · 아군이 이 칸 위 적을 치면 바로 떨어져요'); else if(t.fruit < 0) n.push(`빈 가지: ${-t.fruit}라운드 뒤 열매가 다시 열려요`); if(B.map.wildwood && t.t === 'forest') n.push('버섯 숲: 원거리 피해 −25%'); if(t.paint) n.push(`${t.paint === 'r' ? '빨강' : t.paint === 'y' ? '노랑' : '파랑'} 물감 칸: 밟으면 이 색이 묻어요 · 같은 색 적에게 피해 +40%`); if(t.anchor) n.push('하늘 닻: 다른 닻(6칸 안)에도 같은 편이 서면 둘 사이에 하늘 실이 이어져 매 라운드 실 위 상대를 때려요'); else if(B.map.skyloom && B.onThread(h.q, h.r, 'enemy')) n.push('⚠️ 적의 하늘 실 위: 라운드가 바뀌면 8 피해'); else if(B.map.skyloom && B.onThread(h.q, h.r, 'ally')) n.push('아군 하늘 실 위'); if(t.dream > 0) n.push('잠든 별: 밟으면 둘레 적이 잠들고 아군은 별빛 · 적이 밟으면 아군이 잠들어요'); else if(t.dream < 0) n.push(`쉬는 별: ${-t.dream}라운드 뒤 다시 잠들어요`); if(t.hub) n.push('톱니바퀴 축: 둘레 6칸이 2라운드마다 돌아가요'); else if(B.gears && B.gears.length && B.onGear(h.q, h.r)) n.push('톱니바퀴 칸: 돌면 한 칸 실려 가요 · 아군 게이지 +15%, 적은 둔화'); else if(B.map.gears && t.t === 'rock') n.push('기계 기둥: 지나갈 수 없어요'); if(t.book) n.push('펼친 책: 밟으면 주문 페이지(게이지 +30%·대기 −1·회복 6) · 적이 밟으면 수호'); else if(B.map.library && t.t === 'rock') n.push('서가: 지나갈 수 없고 시야를 막아요'); if(B.map.dawn) n.push(B.dawnAt(h.q, h.r) ? '새벽빛: 아군 피해 +30%' : '그림자: 적이 수호를 얻어요'); if(t.throne) n.push('왕좌 기둥: 곁 1칸은 불씨 비가 닿지 않는 그늘'); if(t.flag > 0) n.push(`왕좌 깃발: 곁 1칸 그늘 · ${t.flag}라운드 남음`); if(B.ember && B.ember.has(h.q + ',' + h.r)) n.push('불씨 비 예고: 다음 라운드에 8 피해+화상!'); else if(B.map.ashen && B.shelterAt(h.q, h.r)) n.push('그늘: 불씨 비에서 안전'); if(t.mirror) n.push('거울 칸: 원거리 공격 반사 · 2라운드마다 반대편으로 옮겨져요'); if(t.light) n.push('등대: 3라운드마다 돌아가며 빛줄기를 쏴요'); if(B.beam && B.beam.has(h.q + ',' + h.r)) n.push('빛줄기 예고: 다음 라운드에 8 피해+1칸 밀림!'); else if(B.beamLit && B.beamLit.has(h.q + ',' + h.r)) n.push('등대 별빛: 아군이 서면 피해 +30%'); if(t.t === 'deep') n.push('깊은 바다: 밀려 빠지면 10 피해'); if(t.time) n.push(t.time > 0 ? '빠른 시간 칸: 들어서면 가속' : '느린 시간 칸: 들어서면 둔화'); if(t.cloud) n.push(B.fade && B.fade.has(h.q + ',' + h.r) ? '사라질 구름: 다음 라운드에 추락해요!' : '구름 칸: 3라운드마다 사라지거나 생겨요'); if(t.star) n.push('별빛 칸: 이번 차례 피해 +30%'); if(t.t === 'hill') n.push('언덕: 원거리 사거리 +1, 피해 +20%'); if(t.t === 'forest') n.push('숲: 원거리 피해 −25%'); if(t.surf === 'water') n.push('물: 들어서면 젖음'); if(t.surf === 'oil') n.push('기름: 불이 닿으면 폭발'); if(t.surf === 'fire') n.push('불길: 들어서면 화상'); if(t.surf === 'ice') n.push('얼음: 미끄러져 멈춤'); if(B.map.abyss) n.push(B.litAt(h.q, h.r) ? '수정빛: 이번 차례 피해 +25%' : B.darkAt(h.q, h.r) ? '어둠: 종유석이 떨어질 수 있어요' : '희미한 빛: 종유석 안전'); if(B.snow && B.snow.has(key(h.q, h.r))) n.push('눈보라 예고 칸: 다음 라운드에 6 피해·둔화'); return n.join(' · ') || '평지'; }

// 화면 누르기(끌면 카메라 돌리기)
let drag = null;
$('cv').addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, yaw: E.camYaw, moved: false }; });
addEventListener('pointermove', e => { if(!drag) return; const dx = e.clientX - drag.x; if(Math.abs(dx) > 8) drag.moved = true; if(drag.moved) E.camYaw = drag.yaw - dx * 0.006; });
addEventListener('pointerup', e => { if(drag && !drag.moved && e.target === $('cv')) onTap(e.clientX, e.clientY); drag = null; });
$('cv').addEventListener('wheel', e => { E.camDist = Math.max(14, Math.min(40, E.camDist + e.deltaY * 0.02)); });
addEventListener('keydown', e => {
  if(!curU || !turnDone) return;
  const k = e.key; if(k >= '1' && k <= '3' && curU.skills[+k - 1]) pressSkill(curU.skills[+k - 1]);
  if(k === 'm' || k === 'M') pressSkill('move'); if(k === ' ' || k === 'Enter'){ if(pend && mode !== 'idle') confirmSkill(); else if(pend) onTapHex(pend); }
  if(k === 'e' || k === 'E') pressSkill('wait'); if(k === 'q') E.camYaw += 0.3; if(k === 'w' && e.shiftKey) E.camYaw -= 0.3;
});

/* ---------- 화면 정보 ---------- */
function renderTimeline(){
  const list = [curU, ...B.forecast(7)];
  $('timeline').innerHTML = list.map((u, i) => `<div class="tl ${u.side} ${i === 0 ? 'now' : ''} ${i > 0 && list.slice(0, i).some(w => w === u) ? 'again' : ''}" title="${u.name} · 체력 ${u.hp}/${u.maxhp}"><span>${porImg(u.id, u.side !== 'ally')}</span><s><i style="width:${u.hp / u.maxhp * 100}%"></i></s>${u.boss ? '<q>👑</q>' : ''}${i === 0 ? '<em>지금</em>' : ''}</div>`).join('');
  $('round').textContent = `${B.round}라운드`;
  $('chain').hidden = B.chain < 1; $('chain').innerHTML = `연계 <b>${B.chain + 1}단</b> 준비 · 피해 +${B.chain * 10}%`;
}
function renderUnit(u){
  const d = u.data; const C = d.crest ? CRESTS[d.crest] : null;
  $('ucard').className = 'ucard glass ' + u.side;
  $('ucard').innerHTML = `<div class="uh"><span class="big">${porImg(u.id, u.side !== 'ally')}</span><div><b>${u.name}${u.side === 'ally' ? ` <i class="ust" style="color:${STAR_COL[(u.star || 1) - 1]}">${'★'.repeat(u.star || 1)}</i>${save.heroes && save.heroes[u.id] ? ` <em class="ulv">Lv ${save.heroes[u.id].lv || 1}</em>` : ''}` : u.boss && u.phase2 ? ' <em class="ph2">2단계</em>' : ''}</b><small>${d.cls || (u.boss ? '보스' : '적')}${C ? ` · ${C.icon} ${C.name}` : ''}</small></div></div>
    <div class="hpline"><span>체력</span><span>${u.hp} / ${u.maxhp}</span></div><div class="bar"><i style="width:${u.hp / u.maxhp * 100}%"></i></div>
    <div class="meta">공격 ${u.atk} · 방어 ${u.def} · 속도 ${Math.round(B.effSpd(u))} · 이동 ${u.mov}${d.front ? ` · 정면 피해 −${d.front * 100}%` : ''}</div>
    <div class="sts">${Object.keys(u.st).map(k => STATUS[k] ? `<span style="--c:${STATUS[k].color}" title="${STATUS[k].desc}">${STATUS[k].icon} ${STATUS[k].name}</span>` : '').join('')}</div>`;
}
let toastT = null;
function toast(t){ const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, 1800); }
async function showBanner(t, sub, s = 1.6){ const e = $('banner'); e.innerHTML = `<b>${t}</b>${sub ? `<small>${sub}</small>` : ''}`; e.hidden = false; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); e._v0 = NOW; await wait(s); e.hidden = true; }
function floatText(u, txt, cls, tags){
  const v = views.get(u.uid); if(!v) return;
  const p = v.ch.obj.position.clone(); p.y += 2.2 * (u.data.scale || 1); const s = toScreen(p);
  const el = document.createElement('div'); el.className = 'ft ' + (cls || '');
  el.innerHTML = `${tags && tags.length ? `<i>${tags.join(' · ')}</i>` : ''}<b>${txt}</b>`;
  el.style.left = s.x + 'px'; el.style.top = s.y + 'px'; $('floaters').appendChild(el);
  tween(1.2, k => { el.style.transform = `translate(-50%, ${-k * 46}px) scale(${k < 0.12 ? 0.6 + k * 4 : 1.08 - k * 0.1})`; el.style.opacity = k < 0.75 ? 1 : (1 - k) * 4; }).then(() => el.remove());
}

/* ---------- 연출: 사건 하나씩 ---------- */
const P3 = (q, r, y = 0) => { const { x, z } = hexPos(q, r); return new THREE.Vector3(x, hexY(q, r) + y, z); };
async function play_(evs){
  for(const e of evs){ await playOne(e); }
}
async function playOne(e){
  const v = e.uid ? views.get(e.uid) : null;
  switch(e.t){
    case 'turn': { const u = B.units.find(x => x.uid === e.uid); curU = u; for(const x of B.units) refreshBar(x); break; }
    case 'move': {
      if(B.map.pasture) queueMicrotask(() => setSheepAim(B.sheepAim()));
      if(B.map.market) queueMicrotask(() => setTopAim(B.topAim()));
      if(B.map.laundry) queueMicrotask(() => setSoapAim(B.soapAim()));
      if(B.map.maple) queueMicrotask(() => setDragAim(B.dragAim()));
      if(B.map.sledhill) queueMicrotask(() => setSledAim(B.sledAim()));
      if(B.map.icefish) queueMicrotask(() => setFishAim(B.fishAim()));
      if(B.map.sakura) queueMicrotask(() => setSakAim(B.sakAim()));
      if(B.map.melonfield) queueMicrotask(() => setMelonAim(B.melonAim()));
      if(B.map.sportsday) queueMicrotask(() => setBakAim(B.bakAim()));
      if(B.map.snowpost) queueMicrotask(() => setMailAim(B.mailAim()));
      if(B.map.dongji) queueMicrotask(() => setPatAim(B.patAim()));
      if(B.map.seollal) queueMicrotask(() => setYeonAim(B.yeonAim()));
      if(B.map.daeboreum) queueMicrotask(() => { setCanAim(B.jbAim()); setCans(B.jbList()); });
      if(B.map.monae) queueMicrotask(() => setBmAim(B.bmAim()));
      if(B.map.chubun) queueMicrotask(() => setMemilAim(B.mwAim()));
      if(B.map.baengno) queueMicrotask(() => setGrapeAim(B.bnAim()));
      if(B.map.cheoseo) queueMicrotask(() => setCoilAim(B.mgAim()));
      if(B.map.gaeul) queueMicrotask(() => setCricketAim(B.crAim()));
      if(B.map.gyegok) queueMicrotask(() => setBenchAim(B.psAim()));
      if(B.map.soseo) queueMicrotask(() => setEaveAim(B.nsAim()));
      if(B.map.haji) queueMicrotask(() => setSunflowerAim(B.hjAim()));
      if(B.map.mangjong) queueMicrotask(() => setReapAim(B.mjAim()));
      if(B.map.soman) queueMicrotask(() => setMillAim(B.smAim()));
      if(B.map.ipha) queueMicrotask(() => setIpaeAim(B.ipAim()));
      if(B.map.gogu) queueMicrotask(() => setSproutAim(B.gwAim()));
      if(B.map.cheongmyeong) queueMicrotask(() => setPipeAim(B.cmAim()));
      if(B.map.chunbun) queueMicrotask(() => setHalfAim(B.cbAim()));
      if(B.map.gyeongchip) queueMicrotask(() => setBurrowAim(B.gcAim()));
      if(B.map.usu) queueMicrotask(() => setThawAim(B.gsAim()));
      if(B.map.ipchun) queueMicrotask(() => setGateAim(B.mnAim()));
      if(B.map.daehan) queueMicrotask(() => setSculptAim(B.jgAim()));
      if(B.map.sohan) queueMicrotask(() => setDeskAim(B.cjAim()));
      if(B.map.daeseol) queueMicrotask(() => setRoastAim(B.grAim()));
      if(B.map.soseol) queueMicrotask(() => setPileAim(B.sbAim()));
      if(B.map.ipdong) queueMicrotask(() => setKimjangAim(B.kjAim()));
      if(B.map.sanggang) queueMicrotask(() => setMumAim(B.gkAim()));
      if(B.map.chuseok) queueMicrotask(() => setCircleAim(B.ggAim()));
      if(B.map.baekjung) queueMicrotask(() => setDrumAim(B.pmAim()));
      if(B.map.chilseok) queueMicrotask(() => { setNestAim(B.okAim()); setNests(B.okList()); });
      if(B.map.dano) queueMicrotask(() => { setSwingAim(B.swAim()); setSwings(B.swList()); });
      play(v.ch, 'Running_A');
      for(const p of e.path){
        const from = v.ch.obj.position.clone(), to = P3(p.q, p.r);
        v.ch.obj.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
        sfx.roll && (Math.random() < 0.5) && 0;
        await tween(0.2, k => { v.ch.obj.position.lerpVectors(from, to, k); v.ch.obj.position.y += Math.sin(k * Math.PI) * 0.12; });
      }
      play(v.ch, 'Idle'); v.ch.obj.rotation.y = faceRot(v.u.face); break;
    }
    case 'anim': {
      if(e.face !== undefined) v.ch.obj.rotation.y = faceRot(e.face);
      const sk = SKILLS[e.sid];
      if(sk && sk.ult) await cutIn(v, sk);
      play(v.ch, e.name, { loop: false });
      if(sk && (sk.cd || sk.aoe)) { sfx.skill(); FX.glow(v.ch.obj.position.x, 1.2, v.ch.obj.position.z, v.u.side === 'ally' ? 0x8ec5ff : 0xff8a6a, 2.4, 0.35); }
      else if(sk && sk.proj) sfx.shoot(); else sfx.swing();
      if(e.sid === 'daybreak'){ const o = v.ch.obj.position; sfx.dawn(); screenFlash('#ffe0a0', 0.55, 0.8); E.shake = Math.max(E.shake || 0, 0.3); FX.shock(o.x, o.z, S * 3, 0xffd27a, { dur: 0.7 }); FX.pillar(o.x, o.z, 0.9, 4, 0xffe8a0, { dur: 0.8 });
        const sun = new THREE.Mesh(new THREE.CircleGeometry(0.9, 32), new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, toneMapped: false, side: THREE.DoubleSide, depthWrite: false })); const halo = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.6, 32), new THREE.MeshBasicMaterial({ color: 0xffe8a0, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })); sun.add(halo);
        sun.position.set(o.x, o.y + 0.5, o.z); E.scene.add(sun); tween(1.2, k => { sun.position.y = o.y + 0.5 + k * 4.5; sun.lookAt(E.camera.position); sun.scale.setScalar(0.4 + k * 1.2); halo.rotation.z = k * 3; sun.material.opacity = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3; halo.material.opacity = 0.5 * sun.material.opacity; if(Math.random() < 0.5) FX.glow(sun.position.x, sun.position.y, sun.position.z, 0xffd27a, 3, 0.3); }).then(() => { E.scene.remove(sun); sun.geometry.dispose(); halo.geometry.dispose(); });
        for(let i = 0; i < 10; i++){ const a2 = i / 10 * Math.PI * 2; FX.pillar(o.x + Math.cos(a2) * S * 2, o.z + Math.sin(a2) * S * 2, 0.3, 2.2, 0xffe0a0, { dur: 0.6 }); } }
      if(e.sid === 'lullaby' && e.tq !== undefined){ const tp = P3(e.tq, e.tr); sfx.dream(); setTimeout(() => sfx.wave(), 200); screenFlash('#c8d4ff', 0.4, 0.6);
        const moon = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.32, 8, 32, Math.PI * 1.25), new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, toneMapped: false })); moon.position.set(tp.x, tp.y + 6, tp.z); moon.rotation.z = 0.7; E.scene.add(moon);
        tween(1.1, k => { moon.position.y = tp.y + 6 - k * 2.5; moon.lookAt(E.camera.position); moon.rotateZ(0.7 + k); moon.material.opacity = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3; if(Math.random() < 0.5) FX.glow(tp.x + (Math.random() - 0.5) * 4, tp.y + 1 + Math.random() * 3, tp.z + (Math.random() - 0.5) * 4, 0xd8e0ff, 1.2, 0.5); }).then(() => { E.scene.remove(moon); FX.shock(tp.x, tp.z, S * 2.4, 0x9ab0ff, { dur: 0.7 }); FX.shards(tp.x, tp.y + 0.8, tp.z, 0xfff0b0, 18, 1.0); }); }
      if(e.sid === 'overdrive'){ const o = v.ch.obj.position; sfx.gear(); screenFlash('#ffe8b0', 0.35, 0.4); E.shake = Math.max(E.shake || 0, 0.35);
        const ring = new THREE.Group(); const bm = new THREE.MeshStandardMaterial({ color: 0xd8a850, metalness: 0.8, roughness: 0.25, emissive: 0x6a4a10, emissiveIntensity: 0.5, transparent: true });
        for(let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2; const c = new THREE.Group(); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 14), bm); c.add(body); for(let j = 0; j < 8; j++){ const b = j / 8 * Math.PI * 2; const tt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.14), bm); tt.position.set(Math.cos(b) * 0.47, 0, Math.sin(b) * 0.47); tt.rotation.y = -b; c.add(tt); } c.rotation.x = Math.PI / 2; c.userData.a = a; ring.add(c); }
        ring.position.set(o.x, o.y + 1, o.z); E.scene.add(ring);
        tween(1.0, k => { ring.rotation.y = k * 9; const R = 0.6 + k * S * 2.2; for(const c of ring.children){ c.position.set(Math.cos(c.userData.a) * R, Math.sin(k * Math.PI) * 0.6, Math.sin(c.userData.a) * R); c.rotation.z = k * 20; } bm.opacity = k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25; if(Math.random() < 0.4) FX.glow(o.x, o.y + 1, o.z, 0xffd88a, 3, 0.3); }).then(() => { E.scene.remove(ring); bm.dispose(); FX.shock(o.x, o.z, S * 2.4, 0xffd88a, { dur: 0.5 }); });
        FX.shock(o.x, o.z, S * 1.2, 0xb8a0ff, { dur: 0.5 }); }
      if(e.sid === 'grandtome' && e.tq !== undefined){ const o = v.ch.obj.position; const tp = hexPos(e.tq, e.tr), ty = hexY(e.tq, e.tr); sfx.page(); setTimeout(() => sfx.page(), 120); screenFlash('#cfe8ff', 0.35, 0.5);
        // 단아 둘레로 솟는 페이지 소용돌이
        const pages = []; const pm = new THREE.MeshBasicMaterial({ color: 0xfff8e8, side: THREE.DoubleSide, transparent: true, depthWrite: false }); const pg = new THREE.PlaneGeometry(0.28, 0.36);
        for(let i = 0; i < 18; i++){ const m = new THREE.Mesh(pg, pm); m.userData = { a: i / 18 * Math.PI * 2, r: 0.7 + (i % 3) * 0.3, h: (i % 6) * 0.15 }; E.scene.add(m); pages.push(m); }
        // 하늘에서 떨어지는 거대한 고서
        const tome = new THREE.Group(); const cv = new THREE.MeshStandardMaterial({ color: 0x2a4a8a, roughness: 0.5, metalness: 0.2, flatShading: true }); const gd = new THREE.MeshStandardMaterial({ color: 0xe8b840, metalness: 0.7, roughness: 0.3 }); const pa = new THREE.MeshStandardMaterial({ color: 0xfff4e0, emissive: 0x9fd8ff, emissiveIntensity: 0.5 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 3.0), cv); tome.add(body); const pgs = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.42, 2.8), pa); pgs.position.x = 0.06; tome.add(pgs); for(const z of [-1.2, 1.2]){ const c = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.54, 0.16), gd); c.position.z = z; tome.add(c); } const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), new THREE.MeshBasicMaterial({ color: 0x9fd8ff, toneMapped: false })); gem.position.y = 0.3; tome.add(gem);
        tome.position.set(tp.x, ty + 9, tp.z); tome.rotation.set(0.3, 0.5, 0.2); E.scene.add(tome); const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.6, 24), new THREE.MeshBasicMaterial({ color: 0x1a2a5a, transparent: true, opacity: 0, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.set(tp.x, ty + 0.06, tp.z); E.scene.add(shadow);
        tween(1.0, k => { for(const m of pages){ const u = m.userData; const a = u.a + k * 9; const rr = u.r + k * 1.2; m.position.set(o.x + Math.cos(a) * rr, o.y + 0.4 + u.h + k * 2.6, o.z + Math.sin(a) * rr); m.rotation.set(a, a * 0.7, k * 4); } pm.opacity = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
          const f = Math.max(0, (k - 0.35) / 0.65); tome.position.y = ty + 9 - 8.5 * f * f; tome.rotation.x = 0.3 * (1 - f); tome.rotation.z = 0.2 * (1 - f); shadow.material.opacity = 0.45 * f; shadow.scale.setScalar(0.4 + 0.6 * f); }).then(() => {
          for(const m of pages) E.scene.remove(m); pg.dispose(); E.shake = Math.max(E.shake || 0, 0.55); sfx.rockfall(); screenFlash('#ffffff', 0.4, 0.3);
          FX.shock(tp.x, tp.z, S * 2.4, 0x9fd8ff, { dur: 0.6 }); FX.shock(tp.x, tp.z, S * 1.3, 0xfff4d8, { dur: 0.45 }); FX.shards(tp.x, ty + 0.6, tp.z, 0xfff4d8, 22, 1.0); FX.burst(tp.x, ty + 0.8, tp.z, 0x9fd8ff, 3.2, 0.3);
          tween(0.7, k => { tome.position.y = ty + 0.5 + k * 0.4; tome.scale.setScalar(1 - k); shadow.material.opacity = 0.45 * (1 - k); }).then(() => { E.scene.remove(tome); E.scene.remove(shadow); }); }); }
      if(e.sid === 'ashcrown'){ const o = v.ch.obj.position; sfx.ember(); screenFlash('#ffb060', 0.4, 0.4); E.shake = Math.max(E.shake || 0, 0.4); FX.shock(o.x, o.z, S * 2.6, 0xff7a2a, { dur: 0.6 }); FX.shock(o.x, o.z, S * 1.4, 0xffd08a, { dur: 0.45 });
        for(let i = 0; i < 12; i++){ const a2 = i / 12 * Math.PI * 2, r2 = S * 2.2; FX.pillar(o.x + Math.cos(a2) * r2, o.z + Math.sin(a2) * r2, 0.35, 1.8, i % 2 ? 0xff8a3a : 0xffc060, { dur: 0.55 }); }
        FX.burst(o.x, o.y + 2.6, o.z, 0xffd08a, 3.2, 0.35); FX.glow(o.x, o.y + 2.4, o.z, 0xffa040, 4, 0.5); }
      const L = clipLen(e.name); await wait(Math.min(L * 0.45, 0.55));
      setTimeout(() => {}, 0);
      timers.push({ at: NOW + Math.max(0.2, L * 0.55), res: () => { if(v.u.alive && v.ch.cur && v.ch.cur.getClip().name === e.name) play(v.ch, 'Idle'); } });
      break;
    }
    case 'proj': {
      const a = P3(e.from.q, e.from.r, 1.2), b = P3(e.to.q, e.to.r, 1.0);
      const col = { fire: 0xff7a2a, fireball: 0xff5a1a, bolt: 0x9ce6ff, water: 0x58c0ff, frost: 0xcff4ff, arrow: 0xfff2c0, jar: 0x8a6a3a }[e.kind] || 0xffffff;
      if(e.kind === 'bolt'){ FX.bolt([a, b], 0x9ce6ff, 0.25); sfx.zap(); await wait(0.12); break; }
      const m = new THREE.Mesh(new THREE.SphereGeometry(e.kind === 'fireball' ? 0.4 : e.kind === 'arrow' ? 0.12 : 0.24, 10, 8), new THREE.MeshBasicMaterial({ color: col }));
      E.scene.add(m); const light = poolLight(col, 8, 6, a.x, a.y, a.z);
      const arc = e.kind === 'arrow' ? 0.8 : e.kind === 'jar' || e.kind === 'fireball' ? 2.5 : 1.2;
      const dur = 0.16 + a.distanceTo(b) * 0.035;
      await tween(dur, k => { m.position.lerpVectors(a, b, k); m.position.y += Math.sin(k * Math.PI) * arc; if(light) light.position.copy(m.position); if(Math.random() < 0.6) FX.glow(m.position.x, m.position.y, m.position.z, col, 0.7, 0.18); });
      E.scene.remove(m); m.geometry.dispose(); freeLight(light); FX.burst(b.x, b.y, b.z, col, 1.6, 0.2);
      if(e.kind === 'water' || e.kind === 'frost') sfx.freeze();
      break;
    }
    case 'dmg': {
      const u = v.u; refreshBar(u);
      flash(v.ch, 0xffffff, 1.4); sfx.hit(e.amt >= 12);
      if(u.alive) { play(v.ch, Math.random() < 0.5 ? 'Hit_A' : 'Hit_B', { loop: false }); timers.push({ at: NOW + 0.5, res: () => { if(u.alive) play(v.ch, 'Idle'); } }); }
      const big = e.tags.some(t => /연계|등 뒤|폭발|감전/.test(t));
      floatText(u, e.amt, (u.side === 'ally' ? 'hurt' : '') + (big ? ' big' : ''), e.tags.filter(t => t !== '연쇄'));
      const p = v.ch.obj.position; FX.burst(p.x, 1.2, p.z, big ? 0xffd27a : 0xffffff, big ? 2.2 : 1.4, 0.16);
      if(big) E.shake = Math.max(E.shake, 0.18);
      if(e.tags.includes('같은 색')){ const rc = [0xff4a5a, 0xff9a3a, 0xffc830, 0x5ad06a, 0x3a7aff, 0xb05aff]; rc.forEach((c, i) => FX.shock(p.x, p.z, 1.0 + i * 0.35, c, { y: p.y + 0.08 + i * 0.02, dur: 0.55 + i * 0.06 })); FX.shards(p.x, 1.2, p.z, PAINT_COL[u.paint] || 0xffffff, 12, 0.7); FX.pillar(p.x, p.z, 0.35, 2.2, PAINT_COL[u.paint] || 0xffffff, { dur: 0.35 }); E.shake = Math.max(E.shake, 0.22); }
      await wait(0.16);
      if(curU) renderUnit(curU);
      break;
    }
    case 'heal': { refreshBar(v.u); floatText(v.u, '+' + e.amt, 'heal'); FX.glow(v.ch.obj.position.x, 1, v.ch.obj.position.z, 0x7dffb0, 2.2, 0.5); sfx.heart(); await wait(0.12); break; }
    case 'status': { refreshBar(v.u); if(e.add === 'frozen'){ v.ch.mats.forEach(m => m.color && m.color.lerp(new THREE.Color(0x9fdcff), 0.5)); } break; }
    case 'text': { if(!v) break; floatText(v.u, e.txt, 'note'); await wait(0.25); break; }
    case 'die': { v.dying = true; play(v.ch, v.u.side === 'enemy' ? 'Death_C_Skeletons' : 'Death_A', { loop: false }); sfx.bone(); await wait(0.35); tween(1.2, k => { v.ch.ring.material.opacity = 1 - k; v.ch.disc.material.opacity = 0.18 * (1 - k); }).then(() => { v.dying = false; v.bar.style.display = 'none'; }); break; }
    case 'spawn': { const u = v.u; const p = P3(e.q, e.r); v.ch.obj.position.copy(p); play(v.ch, 'Spawn_Ground_Skeletons', { loop: false }); v.ch.ring.material.opacity = 0.95; v.ch.disc.material.opacity = 0.18; refreshBar(u); v.bar.style.display = ''; FX.glow(p.x, 0.5, p.z, 0xb48cff, 3, 0.6); sfx.spawn(); await wait(0.8); play(v.ch, 'Idle'); break; }
    case 'push': {
      const from = v.ch.obj.position.clone(); let cur = from;
      for(const p of e.path){ const to = P3(p.q, p.r); const a = cur.clone(); await tween(0.12, k => v.ch.obj.position.lerpVectors(a, to, k)); cur = to; }
      if(!e.path.length){ const off = new THREE.Vector3(Math.cos(-e.d * Math.PI / 3), 0, Math.sin(-e.d * Math.PI / 3)).multiplyScalar(0.4); await tween(0.08, k => v.ch.obj.position.copy(from).addScaledVector(off, Math.sin(k * Math.PI))); }
      sfx.heavy(); break;
    }
    case 'blink': { const p = P3(e.q, e.r); FX.glow(v.ch.obj.position.x, 1, v.ch.obj.position.z, 0x3a2a5a, 2.5, 0.3); await wait(0.12); v.ch.obj.position.copy(p); v.ch.obj.rotation.y = faceRot(e.face); FX.glow(p.x, 1, p.z, 0x6a4aff, 2.5, 0.3); sfx.magic(); break; }
    case 'jump': { const a = v.ch.obj.position.clone(), b = P3(e.q, e.r); play(v.ch, 'Jump_Full_Short', { loop: false }); await tween(0.45, k => { v.ch.obj.position.lerpVectors(a, b, k); v.ch.obj.position.y += Math.sin(k * Math.PI) * 2.2; }); FX.shock(b.x, b.z, S * 2.2, 0xffe2a8); E.shake = 0.25; sfx.heavy(); break; }
    case 'surf': { const t = B.tile(e.q, e.r); setSurf(e.q, e.r, e.surf, t && t.t === 'shallow'); break; }
    case 'explode': { const p = P3(e.q, e.r, 0.6); FX.burst(p.x, p.y, p.z, 0xffb347, 4.2, 0.35); FX.glow(p.x, p.y, p.z, 0xff6a1f, 6, 0.6); FX.shock(p.x, p.z, S * 2.4, 0xff8a3c); E.shake = 0.45; sfx.boom(); await wait(0.18); break; }
    case 'barrel': { const b = E.barrels.get(key(e.q, e.r)); if(b){ b.parent.remove(b); E.barrels.delete(key(e.q, e.r)); } break; }
    case 'shock': { const pts = e.hexes.map(h => P3(h.q, h.r, 0.3)); if(pts.length > 1) FX.bolt(pts, 0x9ce6ff, 0.35); for(const p of pts) FX.glow(p.x, p.y, p.z, 0x9ce6ff, 1.8, 0.3); sfx.zap(); await wait(0.2); break; }
    case 'steam': { const p = P3(e.q, e.r, 0.5); FX.glow(p.x, p.y, p.z, 0xe8eef5, 2.6, 0.7); break; }
    case 'combo': { $('combo').innerHTML = `연계 <b>${e.lv}단!</b>`; $('combo').hidden = false; $('combo').classList.remove('go'); void $('combo').offsetWidth; $('combo').classList.add('go'); sfx.bless(); timers.push({ at: NOW + 1.2, res: () => $('combo').hidden = true }); break; }
    case 'storm': { E.shake = 0.5; sfx.roar ? sfx.roar() : sfx.heavy(); sandStorm(e.d); await showBanner('🌬️ 모래 폭풍!', '모두 바람 방향으로 1칸 밀려요', 1.1); break; }
    case 'rumble': { setVentHot(e.hexes); sfx.warn(); E.shake = 0.25; await showBanner('🌋 분화구가 달아올라요!', '다음 라운드에 주황 칸으로 용암이 뿜어져요', 1.3); break; }
    case 'erupt': { setVentHot(null); E.shake = 0.8; sfx.boom(); for(const v of e.vents){ const p = hexPos(v.q, v.r); const y = hexY(v.q, v.r); FX.pillar(p.x, p.z, 0.5, 4, 0xff6a1a); FX.glow(p.x, y + 1, p.z, 0xff8a3a, 4, 0.6); FX.shock(p.x, p.z, 2.2, 0xff5a1a); } await showBanner('🌋 분화!', '둘레 칸에 용암이 쏟아졌어요', 0.9); break; }
    case 'wall': { setWall(e.q, e.r, e.on); const p = hexPos(e.q, e.r); const y = hexY(e.q, e.r); if(e.on){ sfx.icewall(); FX.burst(p.x, y + 0.8, p.z, 0xbfe8ff, 2, 0.25); FX.shock(p.x, p.z, 1.2, 0x9fe0ff); await wait(0.25); } else if(e.shatter){ sfx.shatter(); E.shake = 0.35; FX.burst(p.x, y + 0.7, p.z, 0xe8f8ff, 2.6, 0.3); FX.shock(p.x, p.z, 1.6, 0xbfe8ff); } break; }
    case 'crystals': { setCrystals(e.list, e.born); if(e.born){ const p = hexPos(e.born[0].q, e.born[0].r); sfx.crystal(); FX.burst(p.x, hexY(e.born[0].q, e.born[0].r) + 1, p.z, 0xb08cff, 2.4, 0.3); FX.shock(p.x, p.z, 2.4, 0x9a7aff); await wait(0.25); } break; }
    case 'veilBreak': { const v2 = views.get(e.uid); if(v2){ const o = v2.ch.obj.position; FX.shards(o.x, o.y + 1, o.z, 0x6a6ab8, 10, 0.7); FX.burst(o.x, o.y + 1, o.z, 0xffe0a0, 2.4, 0.25); FX.shock(o.x, o.z, 1.3, 0xffd27a); flash(v2.ch, 0xffe0a0, 0.8); sfx.reflect(); } break; }
    case 'dawn': { setDawn(e.col, e.w); if(e.force){ sfx.dawn(); screenFlash('#ffe8a0', 0.6, 0.6); E.shake = Math.max(E.shake || 0, 0.2); } else if(e.col !== e.from) sfx.dawn(); for(const id of e.lit){ const v = views.get(id); if(v){ const o = v.ch.obj.position; FX.glow(o.x, o.y + 1.2, o.z, 0xffd27a, 2, 0.4); } } for(const id of e.veil){ const v = views.get(id); if(v){ const o = v.ch.obj.position; FX.glow(o.x, o.y + 1, o.z, 0x5a5aa8, 2, 0.4); } } if(e.col !== e.from || e.force) await showBanner(e.col <= 0 ? '☀️ 해가 완전히 떴어요!' : '🌅 새벽빛이 번져요', e.col <= 0 ? '판 전체가 밝아요 · 빛 속 아군 피해 +30%' : '빛 속 아군 피해 +30% · 그림자 속 적은 수호', 0.9); break; }
    case 'dreams': { setDreams(e.list); if(e.woke){ const p = P3(e.woke.q, e.woke.r); sfx.dream(); const c = e.woke.side === 'ally' ? 0xffe890 : 0x9a8aff; screenFlash(e.woke.side === 'ally' ? '#fff4c8' : '#d8d0ff', 0.35, 0.4); FX.shock(p.x, p.z, S * 1.8 * (e.woke.R || 1), c, { dur: 0.7 }); FX.pillar(p.x, p.z, 0.6, 4, c, { dur: 0.7 }); FX.shards(p.x, p.y + 0.6, p.z, c, 14, 0.9);
        for(const id of e.slept || []){ const w = views.get(id); if(w){ const o = w.ch.obj.position; FX.glow(o.x, o.y + 1.4, o.z, 0x9ab0ff, 2, 0.5); addSleepZ(w.ch.obj, () => w.u.alive && (w.u.st.stun || 0) > 0); } } for(let i = 1; i <= 3; i++) setTimeout(() => FX.shock(p.x, p.z, S * (1.2 + i * 0.7) * (e.woke.R || 1), i % 2 ? 0x9fe8ff : c, { dur: 0.9 }), i * 160); FX.shards(p.x, 0.8, p.z, c, 14, 0.9); for(const id of e.lit || []){ const w = views.get(id); if(w){ const o = w.ch.obj.position; FX.glow(o.x, o.y + 1.2, o.z, 0xffe890, 2, 0.4); } } await wait(0.35); }
      else if(e.born) sfx.dream(); break; }
    case 'paints': { setPaints({ tiles: e.tiles }); const has = new Set(); for(const pu of e.units){ const w = views.get(pu.uid); if(w){ setUnitDye(w.ch.obj, pu.c); has.add(pu.uid); } } for(const [id, w] of views) if(!has.has(id)) setUnitDye(w.ch.obj, null);
      if(e.dye){ const w = views.get(e.dye.uid); if(w){ const o = w.ch.obj.position; sfx.splash(); FX.shards(o.x, o.y + 1.2, o.z, PAINT_COL[e.dye.c], 10, 0.6); FX.burst(o.x, o.y + 1, o.z, PAINT_COL[e.dye.c], 1.8, 0.3); } }
      if(e.splash){ const p = P3(e.splash.q, e.splash.r); sfx.splash(); FX.shock(p.x, p.z, S * 2, PAINT_COL[e.splash.c]); FX.shards(p.x, 0.8, p.z, PAINT_COL[e.splash.c], 18, 0.8); }
      if(e.shift){ setPaintWarn(false); sfx.prism(); screenFlash('#fff0f8', 0.35, 0.35); for(const t of e.tiles){ const p = P3(t.q, t.r); FX.pillar(p.x, p.z, 0.45, 2.4, PAINT_COL[t.c], { dur: 0.5 }); FX.shards(p.x, 0.5, p.z, PAINT_COL[t.c], 6, 0.6); } await showBanner('🌈 물감 색이 돌았어요!', '빨강→노랑→파랑. 칸 위에 선 이들의 색도 바뀌었어요', 0.9); }
      break; }
    case 'fruits': { setFruits(e.list); if(e.fell && e.fell.length){ sfx.fruit(); if(e.why === 'drop'){ E.shake = Math.max(E.shake, 0.5); sfx.rustle(); } for(const f of e.fell){ const p = P3(f.q, f.r); const c = f.side === 'ally' ? 0x8aff9a : f.side === 'enemy' ? 0xff8a3a : 0xffb060; const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshStandardMaterial({ color: 0xff7a3a, emissive: 0xff5a1a, emissiveIntensity: 0.6 })); ball.position.set(p.x, p.y + 2.75, p.z); E.scene.add(ball);
        tween(0.28, k => { ball.position.y = p.y + 2.75 - (2.3 * k * k); ball.rotation.x = k * 6; }).then(() => { E.scene.remove(ball); ball.geometry.dispose(); ball.material.dispose(); FX.shards(p.x, p.y + 0.4, p.z, 0xffa040, 10, 0.6); FX.shock(p.x, p.z, S * 1.3, c); pageFlurry(p.x, p.y + 0.3, p.z, 7, 0x8ad05a, null, 1.0); pageFlurry(p.x, p.y + 0.3, p.z, 4, 0xffb040, null, 0.8); if(f.side === 'ally') FX.glow(p.x, p.y + 1, p.z, 0x8aff9a, 2.4, 0.5); else FX.burst(p.x, p.y + 0.5, p.z, 0xffb060, 1.8, 0.3); }); }
        await wait(0.32); if(e.why === 'drop'){ setFruitWarn(false); await showBanner('🍎 열매가 떨어졌어요!', '열매 밑 아군은 회복+별빛, 적은 맞고 기절. 2라운드 뒤 다시 열려요', 0.9); } }
      else if(e.born){ const p = P3(e.born.q, e.born.r); sfx.rustle(); FX.pillar(p.x, p.z, 0.4, 3.2, 0x8ad05a, { dur: 0.5 }); FX.shards(p.x, p.y + 2.6, p.z, 0x8ad05a, 10, 0.6); }
      else if(e.regrow) sfx.rustle(); break; }
    case 'anvils': { setAnvils(e.list); if(e.burst && e.burst.length){ sfx.anvil(); E.shake = Math.max(E.shake, e.why === 'burst' ? 0.6 : 0.4); for(const b of e.burst){ const p = P3(b.q, b.r); FX.pillar(p.x, p.z, 0.5, 2.6, 0xffa040, { dur: 0.5 }); FX.shards(p.x, p.y + 0.7, p.z, 0xffc060, 14, 0.7); FX.shock(p.x, p.z, S * 1.9, 0xff7a30); FX.burst(p.x, p.y + 0.6, p.z, 0xff8a30, 2.0, 0.3); setTimeout(() => FX.shock(p.x, p.z, S * 2.6, 0xfff0c0), 90); pageFlurry(p.x, p.y + 0.9, p.z, 8, 0xffc060, null, 0.7); }
        await wait(0.3); if(e.why === 'burst'){ setForgeWarn(false); await showBanner('🔨 모루가 터졌어요!', '열기 3 모루 둘레 적이 불꽃에 맞고 화상. 모루는 다시 달궈져요', 0.9); } }
      else if(e.took){ const p = P3(e.took.q, e.took.r); sfx.anvil(); const c = e.took.side === 'ally' ? 0xffc060 : 0xc8a090; FX.pillar(p.x, p.z, 0.4, 2.2, c, { dur: 0.45 }); FX.shards(p.x, p.y + 0.8, p.z, c, 8 + e.took.heat * 3, 0.5); if(e.took.side === 'ally') FX.glow(p.x, p.y + 1, p.z, 0xffb050, 2.2, 0.45); }
      else if(e.born){ const p = P3(e.born.q, e.born.r); sfx.anvil(); setTimeout(() => { FX.shock(p.x, p.z, S * 1.2, 0xffa040); FX.shards(p.x, p.y + 0.3, p.z, 0x8a8a94, 8, 0.5); E.shake = Math.max(E.shake, 0.35); }, 330); }
      else if(e.heated){ for(const h of e.heated){ const p = P3(h.q, h.r); FX.shards(p.x, p.y + 0.8, p.z, 0xffb050, 6, 0.4); } } break; }
    case 'flowers': { setFlowers(e.list); if(e.bloom){ sfx.bloom(); setMoonWarn(false); for(const b of e.bloom){ const p = P3(b.q, b.r); const c = b.side === 'ally' ? 0xbfe0ff : b.side === 'enemy' ? 0xa8a0c8 : 0xe8ecff; FX.pillar(p.x, p.z, 0.45, 3.0, c, { dur: 0.55 }); pageFlurry(p.x, p.y + 0.8, p.z, 7, 0xe8ecff, null, 1.0); if(b.side === 'ally') FX.glow(p.x, p.y + 1, p.z, 0xbfe0ff, 2.4, 0.5); }
        await wait(0.3); if(e.why !== 'now') await showBanner('🌙 달꽃이 피었어요!', '꽃 위 아군은 회복+가속, 적은 회복+수호. 다음 보름까지 꽃을 지키세요', 0.9); }
      else if(e.pollen){ const p = P3(e.pollen.q, e.pollen.r); pageFlurry(p.x, p.y + 0.9, p.z, 6, 0xfff4a0, null, 0.8); FX.shards(p.x, p.y + 0.9, p.z, 0xd8c8ff, 8, 0.5); }
      else if(e.born){ const p = P3(e.born.q, e.born.r); sfx.bloom(); FX.pillar(p.x, p.z, 0.4, 2.2, 0xc8d8ff, { dur: 0.5 }); pageFlurry(p.x, p.y + 0.5, p.z, 6, 0xe8ecff, null, 0.9); } break; }
    case 'cranes': { setCranes(e.pairs); if(e.gust) setCraneWarn(false); sfx.page();
      for(const f of e.fly || []){ const a = P3(f.from.q, f.from.r), b = P3(f.to.q, f.to.r); pageFlurry(a.x, a.y + 0.7, a.z, 5, 0xfff4e8, null, 0.7); FX.shock(b.x, b.z, S * 0.8, 0xffd8a8); pageFlurry(b.x, b.y + 0.9, b.z, 4, 0xd84a4a, null, 0.6); }
      if(e.born){ for(const h of e.born){ const p = P3(h.q, h.r); FX.pillar(p.x, p.z, 0.4, 2.2, 0xfff0d8, { dur: 0.5 }); pageFlurry(p.x, p.y + 0.6, p.z, 6, 0xfff4e8, null, 0.9); } }
      if(e.gust){ sfx.gust(); E.shake = Math.max(E.shake, 0.4); await wait(0.25); await showBanner('🌬️ 큰 바람!', e.fly && e.fly.length ? `종이학이 ${e.fly.length}명을 짝 칸으로 날랐어요` : '종이학 칸이 비어 있어 바람만 지나갔어요', 0.8); } else if(e.fly && e.fly.length) await wait(0.2); break; }
    case 'spoutWarn': { setSpoutWarn(true); sfx.page(); await showBanner('🐋 고래가 숨을 들이켜요', '다음 라운드에 숨구멍마다 물기둥! 아군은 구멍 위로, 적은 구멍 곁으로 몰아넣으세요', 1.0); break; }
    case 'spout': { setSpoutWarn(false); sfx.spout(); E.shake = Math.max(E.shake, 0.35); for(const h of e.holes){ const p = P3(h.q, h.r); FX.pillar(p.x, p.z, 0.75, 6.5, 0xbfe4ff, { dur: 0.9 }); FX.pillar(p.x, p.z, 0.35, 8, 0xffffff, { dur: 0.7 }); FX.shock(p.x, p.z, S * 1.6, 0x9fd8ff); FX.shards(p.x, p.y + 3.0, p.z, 0xe8f4ff, 16, 1.0); pageFlurry(p.x, p.y + 4.5, p.z, 6, 0xe8f4ff, null, 1.0); FX.glow(p.x, p.y + 1.5, p.z, 0xffffff, 2.2, 0.5); } await wait(0.45); break; }
    case 'vines': { setVines(e.list, e.born); if(e.born && e.born.length){ sfx.page(); for(const h of e.born.slice(0, 6)){ const p = P3(h.q, h.r); FX.burst(p.x, p.y + 0.3, p.z, 0x9ae87a, 1.0, 0.25); } } break; }
    case 'harvestWarn': { setHarvestWarn(true); sfx.page(); await showBanner('🌾 별이 다 자랐어요', '다음 라운드에 별 수확! 덩굴 위 적은 묶이고, 아군은 별빛을 받아요', 1.0); break; }
    case 'mirages': { setMirages(e.list, e.born); for(const h of e.gone || []){ const p = P3(h.q, h.r); FX.burst(p.x, p.y + 0.8, p.z, 0xc8f4ff, 1.4, 0.35); FX.shards(p.x, p.y + 0.6, p.z, 0xfff0c0, 4, 0.4); } for(const h of e.born || []){ const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.9, 0x8ad8ff, { y: p.y + 0.1 }); } break; }
    case 'glareWarn': { setGlareWarn(e.hexes); sfx.page(); await showBanner('☀️ 햇빛이 유리 모래에 모여요', '다음 라운드에 한낮의 눈부심! 신기루 바로 둘레의 적은 눈이 멀고, 아군은 별빛을 받아요', 1.0); break; }
    case 'flies': { setFlies(e.list, e); if((e.moves || []).length) sfx.flies(); for(const h of e.born || []){ const p = P3(h.q, h.r); FX.burst(p.x, p.y + 0.6, p.z, 0xd8ff6a, 1.4, 0.4); }
      if((e.stings || []).length){ sfx.sting(); const pr = []; for(const st of e.stings){ const a = P3(st.from.q, st.from.r), b = P3(st.q, st.r); const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), new THREE.MeshBasicMaterial({ color: 0xe8ff8a, toneMapped: false })); E.scene.add(m);
          pr.push(tween(0.3, k => { m.position.set(a.x + (b.x - a.x) * k, a.y + 0.7 + Math.sin(k * Math.PI) * 0.8 + (b.y - a.y) * k, a.z + (b.z - a.z) * k); if(k >= 1){ E.scene.remove(m); m.geometry.dispose(); FX.burst(b.x, b.y + 0.8, b.z, 0xd8ff6a, 1.8, 0.45); FX.shock(b.x, b.z, S * 1.2, 0xc8ff6a, { y: b.y + 0.12 }); } })); }
        await Promise.all(pr); if(e.why === 'now') await showBanner('🌟 반딧불 밤!', '반디가 풀어 준 반딧불 떼가 적을 쏘아요', 0.7); } break; }
    case 'memils': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 0.6, p.z, 0xf8f6ee, 1.4, 0.5); }
      if(e.why === 'now' && (e.beams || []).length) await showBanner('🌕 메밀꽃 필 무렵!', '모든 메밀꽃이 두 배 꽃잎을 날려요', 0.7);
      const beam = (e.beams || []).some(B => B.side === 'ally'); if(beam) sfx.coin(); setMemils(e.list, e); setMemilAim([]); if(beam) await wait(0.75);
      for(const B of e.beams || []){ if(B.to){ const q = P3(B.to.q, B.to.r); FX.shock(q.x, q.z, S * (B.big ? 0.9 : 0.7), B.big ? 0xa85ae8 : 0xf4f0ff, { y: q.y + 0.1 }); FX.shards(q.x, q.y + 0.8, q.z, 0xffffff, B.big ? 12 : 6, 0.5); }
        if(B.heal){ const q = P3(B.heal.q, B.heal.r); FX.burst(q.x, q.y + 0.8, q.z, 0xffd86a, 1.2, 0.4); }
        for(const h of B.hits || []){ const q = P3(h.q, h.r); FX.shock(q.x, q.z, S * 0.7, 0xc84a3a, { y: q.y + 0.1 }); } }
      if((e.beams || []).length){ sfx.hit ? sfx.hit() : sfx.heavy(); await wait(0.2); } setMemilAim(B.mwAim()); break; }
    case 'grapes': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 0.6, p.z, 0xb88ad8, 1.4, 0.5); }
      if(e.why === 'now' && (e.lashes || []).length) await showBanner('💧 백로 아침 이슬!', '모든 포도 덩굴이 적을 꽉 조여요', 0.7);
      const lash = (e.lashes || []).some(L => L.side === 'ally'); if(lash) sfx.whoosh ? sfx.whoosh() : sfx.coin(); setGrapes(e.list, e); setGrapeAim([]); if(lash) await wait(0.5);
      for(const L of e.lashes || []){ if(L.side === 'ally' && L.to){ const q = P3(L.to.q, L.to.r); FX.shock(q.x, q.z, S * (L.tight ? 0.9 : 0.7), L.tight ? 0xa85ae8 : 0x7ad05a, { y: q.y + 0.1 }); if(L.tight) FX.shards(q.x, q.y + 0.8, q.z, 0x8a4aa8, 10, 0.5); }
        for(const h of L.hits || []){ const q = P3(h.q, h.r); FX.shock(q.x, q.z, S * 0.7, 0xc84a3a, { y: q.y + 0.1 }); } }
      if((e.lashes || []).length){ sfx.hit ? sfx.hit() : sfx.heavy(); await wait(0.25); } setGrapeAim(B.bnAim()); break; }
    case 'coils': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 0.6, p.z, 0x9ad06a, 1.4, 0.5); }
      if(e.why === 'now' && (e.puffs || []).length) await showBanner('🔥 처서 모깃불!', '모든 모기향 연기가 여섯 방향으로 퍼져요', 0.7);
      const puff = (e.puffs || []).some(F => F.side === 'ally' && (F.hexes || []).length); if(puff) sfx.wind ? sfx.wind() : sfx.coin(); setCoils(e.list, e); setCoilAim([]); if(puff) await wait(0.45);
      for(const F of e.puffs || []) for(const h of F.hits || []){ const q = P3(h.q, h.r); if(F.side === 'ally'){ FX.burst(q.x, q.y + 0.8, q.z, 0xc8c4d8, 1.2, 0.4); FX.shock(q.x, q.z, S * 0.75, 0x9ad06a, { y: q.y + 0.1 }); } else FX.shock(q.x, q.z, S * 0.7, 0xc84a3a, { y: q.y + 0.1 }); }
      if((e.puffs || []).some(F => (F.hits || []).length)){ sfx.hit ? sfx.hit() : sfx.heavy(); await wait(0.2); } setCoilAim(B.mgAim()); break; }
    case 'crickets': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 0.6, p.z, 0xe8b84a, 1.4, 0.5); }
      if(e.why === 'now' && (e.songs || []).length) await showBanner('🌙 가을밤 합창!', '모든 귀뚜라미가 함께 울어요', 0.7);
      const sing = (e.songs || []).some(F => F.side === 'ally'); if(sing) sfx.chirp ? sfx.chirp() : sfx.coin(); setCrickets(e.list, e); setCricketAim([]); if((e.hops || []).length) await wait(0.4);
      for(const F of e.songs || []){ const c = P3(F.q, F.r); if(F.side === 'ally'){ FX.shock(c.x, c.z, S * 2.2, 0xe8b84a, { y: c.y + 0.15 }); FX.burst(c.x, c.y + 0.9, c.z, 0xf8e8a0, 1.0, 0.4); } for(const h of F.hits || []){ const q = P3(h.q, h.r); if(F.side === 'ally') FX.shock(q.x, q.z, S * (0.6 + 0.12 * (h.k || 1)), (h.k || 1) >= 3 ? 0xe83a3a : (h.k || 1) >= 2 ? 0xf88a3a : 0xe8b84a, { y: q.y + 0.1 }); else FX.shock(q.x, q.z, S * 0.7, 0xc84a3a, { y: q.y + 0.1 }); } }
      if((e.songs || []).length){ sfx.hit ? sfx.hit() : sfx.heavy(); await wait(0.35); } setCricketAim(B.crAim()); break; }
    case 'benches': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 0.8, p.z, 0xc8945a, 1.5, 0.5); }
      if(e.why === 'now' && (e.throws || []).length) await showBanner('💦 계곡 물놀이!', '모든 평상에서 물수제비가 네 번씩 튕겨요', 0.7);
      const fly = (e.throws || []).some(F => F.side === 'ally' && (F.path || []).length); if(fly) sfx.splash(); setBenches(e.list, e); setBenchAim([]);
      for(const F of e.throws || []){ (F.path || []).forEach((h, i) => { const q = P3(h.q, h.r); wait(0.27 * (i + 1)).then(() => { FX.burst(q.x, q.y + 0.6, q.z, 0x8ad8f8, 1.2, 0.4); FX.shock(q.x, q.z, S * 0.7, (i >= 2 && i === F.path.length - 1) ? 0xe83a3a : 0x6ac8e8, { y: q.y + 0.1 }); }); });
        for(const h of F.hits || []){ const q = P3(h.q, h.r); FX.shock(q.x, q.z, S * 0.7, 0xc84a3a, { y: q.y + 0.1 }); } }
      if(fly) await wait(0.27 * (Math.max(...(e.throws || []).map(F => (F.path || []).length)) + 1)); if((e.throws || []).some(F => (F.path || []).length || (F.hits || []).length)){ sfx.hit ? sfx.hit() : sfx.heavy(); await wait(0.2); } setBenchAim(B.psAim()); break; }
    case 'eaves': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 1.4, p.z, 0x8ac8f0, 1.5, 0.5); }
      if(e.why === 'now' && (e.drops || []).length) await showBanner('🌧️ 장대비!', '모든 처마 끝에서 네 방울째 낙숫물이 떨어져요', 0.7);
      const fly = (e.drops || []).some(F => F.side === 'ally' && F.to); if(fly) sfx.splash(); setEaves(e.list, e); setEaveAim([]); if(fly) await wait(0.55);
      for(const F of e.drops || []){ if(F.side === 'ally' && F.to){ const q = P3(F.to.q, F.to.r); FX.burst(q.x, q.y + 0.8, q.z, 0x8ac8f0, 1.1 + F.n * 0.2, 0.4); FX.shock(q.x, q.z, S * (0.6 + F.n * 0.12), F.drill ? 0x3a6ad8 : 0x8ac8f0, { y: q.y + 0.1 }); if(F.drill){ FX.pillar(q.x, q.z, 0.5, 2.5, 0x6ab8f8, { dur: 0.5 }); E.shake = Math.max(E.shake, 0.4); } }
        for(const h of F.hits || []){ const q = P3(h.q, h.r); FX.shock(q.x, q.z, S * 0.7, 0xc84a3a, { y: q.y + 0.1 }); } }
      if((e.drops || []).some(F => F.to || (F.hits || []).length)){ sfx.hit ? sfx.hit() : sfx.heavy(); await wait(0.2); } setEaveAim(B.nsAim()); break; }
    case 'sunflowers': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 1.2, p.z, 0xf8c83a, 1.5, 0.5); }
      if(e.why === 'now' && (e.shots || []).length) await showBanner('☀️ 가장 긴 낮!', '모든 해바라기 씨앗이 여물어요', 0.7);
      if((e.shots || []).some(F => F.side === 'ally' && (F.hits || []).length)) sfx.coin(); setSunflowers(e.list, e); setSunflowerAim([]); if((e.shots || []).some(F => (F.hits || []).length)) await wait(0.55);
      for(const F of e.shots || []){ for(const h of F.hits || []){ const q = P3(h.q, h.r); if(F.side === 'ally'){ FX.burst(q.x, q.y + 0.8, q.z, 0xf8c83a, 1.1, 0.4); FX.shards(q.x, q.y + 0.9, q.z, 0x5a3a1a, 6, 0.4); } else FX.shock(q.x, q.z, S * 0.7, 0xc84a3a, { y: q.y + 0.1 }); } }
      if((e.shots || []).some(F => (F.hits || []).length)){ sfx.hit ? sfx.hit() : sfx.heavy(); await wait(0.2); } setSunflowerAim(B.hjAim()); break; }
    case 'reaps': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 1.0, p.z, 0xe8c050, 1.5, 0.5); }
      if(e.why === 'now' && (e.cuts || []).length) await showBanner('🎊 망종 한마당!', '모든 볏단의 낫이 날아가요', 0.7);
      if((e.cuts || []).some(F => F.side === 'ally' && F.to)) sfx.swing(); setReaps(e.list, e); setReapAim([]); if((e.cuts || []).some(F => F.to)) await wait(0.5);
      for(const F of e.cuts || []){ if(F.to){ const q = P3(F.to.q, F.to.r); FX.burst(q.x, q.y + 0.8, q.z, F.ripe ? 0xf8c83a : 0xe8e8f0, F.ripe ? 1.8 : 1.2, 0.45); FX.shock(q.x, q.z, S * 0.75, F.ripe ? 0xf04a2a : 0xf8c83a, { y: q.y + 0.1 }); if(F.ripe) FX.shards(q.x, q.y + 1.0, q.z, 0xe8c050, 10, 0.5); }
        for(const h of F.feast || []){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 1.0, q.z, 0x8af08a, 1.0, 0.4); } for(const h of F.hits || []){ const q = P3(h.q, h.r); FX.shock(q.x, q.z, S * 0.7, 0xc84a3a, { y: q.y + 0.1 }); } }
      if((e.cuts || []).some(F => F.to || (F.hits || []).length)){ sfx.heavy(); await wait(0.25); } setReapAim(B.mjAim()); break; }
    case 'mills': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 0.8, p.z, 0xd8b84a, 1.5, 0.5); }
      if(e.why === 'now' && (e.grinds || []).length) await showBanner('🎉 보리 타작 한마당!', '모든 맷돌이 드르륵 돌아요', 0.7);
      if((e.grinds || []).some(F => F.side === 'ally')) sfx.swing(); setMills(e.list, e); setMillAim([]); if((e.grinds || []).length) await wait(0.4);
      for(const F of e.grinds || []){ for(const h of F.hits){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.8, q.z, F.side === 'ally' ? (h.big ? 0xf8e040 : 0xfff8e0) : 0x8a7a6a, h.big ? 1.6 : 1.1, 0.4); FX.shock(q.x, q.z, S * 0.7, F.side === 'ally' ? (h.big ? 0xf04a2a : 0xf8b83a) : 0xc84a3a, { y: q.y + 0.1 }); if(h.big) FX.shards(q.x, q.y + 1.2, q.z, 0xf8e040, 6, 0.4); } for(const h of F.heals){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 1.0, q.z, 0x8af08a, 0.9, 0.35); } }
      if((e.grinds || []).some(F => F.hits.length)){ sfx.heavy(); await wait(0.2); } setMillAim(B.smAim()); break; }
    case 'ipaes': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 1.4, p.z, 0xffffff, 1.6, 0.5); }
      if(e.why === 'now' && (e.blooms || []).length) await showBanner('🌨️ 이팝꽃 눈보라!', '모든 나무에서 꽃잎이 흩날려요', 0.7);
      if((e.blooms || []).some(F => F.side === 'ally')) sfx.swing(); setIpaes(e.list, e); setIpaeAim([]); if((e.blooms || []).length) await wait(0.5);
      for(const F of e.blooms || []){ for(const h of F.hits){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.8, q.z, F.side === 'ally' ? 0xffffff : 0x8a7a6a, 1.3, 0.4); FX.shock(q.x, q.z, S * 0.7, F.side === 'ally' ? 0xf04a3a : 0xc84a3a, { y: q.y + 0.1 }); } for(const h of F.guards){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 1.0, q.z, 0xf8fff0, 0.9, 0.35); } }
      if((e.blooms || []).some(F => F.hits.length)){ sfx.heavy(); await wait(0.2); } setIpaeAim(B.ipAim()); break; }
    case 'sprouts': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 0.8, p.z, 0x9af05a, 1.5, 0.5); }
      if(e.why === 'now' && (e.rains || []).length) await showBanner('🌦️ 곡우 단비!', '모든 싹에 단비가 내려요', 0.7);
      if((e.rains || []).some(F => F.side === 'ally')) sfx.swing(); setSprouts(e.list, e); setSproutAim([]); if((e.rains || []).length) await wait(0.45);
      for(const F of e.rains || []){ for(const h of F.hits){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.8, q.z, F.side === 'ally' ? 0x6ac8f8 : 0x5a6a5a, 1.2, 0.4); FX.shock(q.x, q.z, S * 0.7, F.side === 'ally' ? 0x2ab89a : 0xc84a3a, { y: q.y + 0.1 }); } if(F.grow){ const q = P3(F.grow.q, F.grow.r); FX.burst(q.x, q.y + 0.6, q.z, 0x9af05a, 1.4, 0.5); } }
      if((e.rains || []).some(F => F.hits.length)){ sfx.heavy(); await wait(0.2); } setSproutAim(B.gwAim()); break; }
    case 'pipes': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 1.2, p.z, 0x8ad85a, 1.5, 0.5); }
      if(e.why === 'now' && (e.tunes || []).length) await showBanner('🎵 버들피리 합주!', '모든 피리가 한꺼번에 울려요', 0.7);
      if((e.tunes || []).some(T => T.side === 'ally')) sfx.swing(); setPipes(e.list, e); setPipeAim([]); if((e.tunes || []).some(T => T.v)) await wait(0.55);
      for(const T of e.tunes || []){ if(T.side === 'ally' && T.v && T.w){ const a = P3(T.v.q, T.v.r); const b = P3(T.w.q, T.w.r); FX.burst((a.x + b.x) / 2, a.y + 0.8, (a.z + b.z) / 2, 0xf88a2a, 1.6, 0.45); }
        for(const h of T.hits){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.8, q.z, T.side === 'ally' ? 0xf8c83a : 0x8a7a5a, 1.2, 0.4); FX.shock(q.x, q.z, S * 0.7, T.side === 'ally' ? 0xf88a2a : 0xc84a3a, { y: q.y + 0.1 }); } }
      if((e.tunes || []).some(T => T.hits.length)){ sfx.heavy(); await wait(0.2); } setPipeAim(B.cmAim()); break; }
    case 'halves': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 1.6, p.z, 0xf8c84a, 1.5, 0.5); }
      if(e.why === 'now' && (e.shines || []).length) await showBanner('☯️ 춘분 낮밤 하나!', '해와 달이 한꺼번에 비춰요', 0.7);
      else if((e.shines || []).some(F => F.side === 'ally')) await showBanner(e.ph === 'night' ? '🌙 달밤' : '☀️ 한낮', e.ph === 'night' ? '달빛이 적을 늦추고 친구를 감싸요' : '햇살이 3칸 안 적을 비춰요', 0.5);
      if((e.shines || []).some(F => F.side === 'ally')){ sfx.swing(); screenFlash(e.ph === 'night' ? '#2a3a8a' : '#f8c84a', 0.28, 0.5); } setHalves(e.list, e); setHalfAim([]); if((e.shines || []).length) await wait(0.35);
      for(const F of e.shines || []){ const day = F.ph !== 'night'; for(const h of F.hits){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.8, q.z, F.side !== 'ally' ? 0x6a5a6a : day ? 0xf8c84a : 0x8aa8ff, 1.2, 0.4); FX.shock(q.x, q.z, S * 0.7, day ? 0xf8a81a : 0x4a6aff, { y: q.y + 0.1 }); } for(const h of F.heals){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 1.0, q.z, 0xc8d8ff, 1.0, 0.4); } }
      if((e.shines || []).some(F => F.hits.length)){ sfx.heavy(); await wait(0.2); } setHalfAim(B.cbAim()); break; }
    case 'burrows': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 0.8, p.z, 0x7ad83a, 1.5, 0.5); }
      if(e.why === 'now' && (e.leaps || []).length) await showBanner('🎶 개구리 합창!', '모든 굴에서 개구리가 뛰쳐나와요', 0.7);
      if((e.leaps || []).some(L => L.side === 'ally' && L.to)) sfx.swing(); setBurrows(e.list, e); setBurrowAim([]); if((e.leaps || []).some(L => L.to)) await wait(0.6);
      for(const L of e.leaps || []){ for(const h of L.hits){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.6, q.z, L.side === 'ally' ? 0x7ad83a : 0x8a6a3a, 1.3, 0.4); FX.shock(q.x, q.z, S * 0.75, L.side === 'ally' ? 0x6a5a3a : 0xc84a3a, { y: q.y + 0.1 }); } }
      if((e.leaps || []).some(L => L.hits.length)){ sfx.heavy(); await wait(0.2); } setBurrowAim(B.gcAim()); break; }
    case 'thaws': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 0.8, p.z, 0x8ad8ff, 1.5, 0.5); }
      if(e.why === 'now' && (e.flows || []).length) await showBanner('🌊 봄 개울 넘치기!', '모든 물구멍에서 개울물이 솟아요', 0.7);
      if((e.flows || []).some(F => F.side === 'ally')) sfx.swing(); setThaws(e.list, e); setThawAim([]); if((e.flows || []).length) await wait(0.35);
      for(const F of e.flows || []){ const c = P3(F.q, F.r); if(F.side === 'ally') FX.burst(c.x, c.y + 1.2, c.z, 0x8ad8ff, 1.8, 0.5); for(const h of F.hits){ const q = P3(h.to.q, h.to.r); FX.burst(q.x, q.y + 0.8, q.z, F.side === 'ally' ? 0x5ab8ff : 0x8a9aac, 1.2, 0.4); FX.shock(q.x, q.z, S * 0.7, 0x1ab8a8, { y: q.y + 0.1 }); } for(const h of F.cleans){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 1.0, q.z, 0xe8fff8, 1.0, 0.4); } }
      if((e.flows || []).some(F => F.hits.length)){ sfx.heavy(); await wait(0.2); } setThawAim(B.gsAim()); break; }
    case 'gates': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 1.0, p.z, 0xffd84a, 1.5, 0.5); }
      if(e.why === 'now' && (e.blesses || []).length) await showBanner('🌸 입춘대길 건양다경!', '모든 대문에서 봄 복을 듬뿍 나눠요', 0.7);
      setGates(e.list, e); setGateAim([]); if((e.blesses || []).some(b => b.to)){ sfx.coin(); await wait(0.55); }
      for(const b of e.blesses || []){ if(b.to){ const q = P3(b.to.q, b.to.r); FX.burst(q.x, q.y + 1.0, q.z, 0xffd84a, 1.4, 0.45); FX.shock(q.x, q.z, S * 0.7, 0xf8b81a, { y: q.y + 0.1 }); }
        for(const h of b.hits){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.9, q.z, b.side === 'ally' ? 0xff6a5a : 0x8a7a5a, 1.4, 0.45); FX.shock(q.x, q.z, S * 0.8, 0xe83a3a, { y: q.y + 0.1 }); } }
      if((e.blesses || []).some(b => b.hits.length)){ sfx.heavy(); await wait(0.2); } setGateAim(B.mnAim()); break; }
    case 'sculpts': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 1.0, p.z, 0xbfe8ff, 1.5, 0.5); }
      if(e.why === 'now' && (e.carves || []).length) await showBanner('🎆 얼음 축제 불꽃!', '모든 얼음 조각상이 와장창 깨져요', 0.7);
      else if((e.carves || []).some(C => C.burst)) await showBanner('🧊 와장창!', '다 깎은 얼음 조각상이 깨져 조각이 날아가요', 0.5);
      setSculpts(e.list, e); setSculptAim([]); for(const C of e.carves || []){ if(!C.burst) continue; const p = P3(C.q, C.r); sfx.heavy(); FX.burst(p.x, p.y + 1.0, p.z, 0xe8f8ff, 2.2, 0.6); FX.shards(p.x, p.y + 1.0, p.z, 0xbfe8ff, 14, 0.7); E.shake = Math.max(E.shake, 0.3); }
      if((e.carves || []).some(C => C.hits.length)){ await wait(0.4); for(const C of e.carves) for(const h of C.hits){ const q = P3(h.q, h.r); FX.shock(q.x, q.z, S * 0.8, C.side === 'ally' ? 0x3ac8ff : 0x8a9aac, { y: q.y + 0.1 }); FX.burst(q.x, q.y + 0.9, q.z, 0xe8f8ff, 1.3, 0.4); } await wait(0.2); }
      setSculptAim(B.jgAim()); break; }
    case 'desks': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 1.0, p.z, 0xd8c8f0, 1.5, 0.5); }
      if(e.why === 'now' && (e.reads || []).length) await showBanner('📜 천자문 떼기!', '모든 서안에서 천·지·현을 한꺼번에 읽어요', 0.7);
      setDesks(e.list, e); setDeskAim([]); if((e.reads || []).some(R => R.hits.length && R.i >= 0)){ sfx.swing(); await wait(0.5); }
      for(const R of e.reads || []){ const col = [0x3a9aff, 0xa86a2a, 0x7a3ab8][R.i] || 0xd83a3a; for(const h of R.hits){ const q = P3(h.q, h.r); FX.shock(q.x, q.z, S * 0.85, col, { y: q.y + 0.1 }); FX.burst(q.x, q.y + 0.9, q.z, col, 1.4, 0.45); } }
      if((e.reads || []).some(R => R.hits.length)){ sfx.heavy(); await wait(0.2); } setDeskAim(B.cjAim()); break; }
    case 'roasts': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 1.0, p.z, 0xff8a3a, 1.5, 0.5); }
      if(e.why === 'now' && (e.tosses || []).length) await showBanner('🍠 군고구마 한 솥!', '모든 통에서 고구마를 듬뿍 나눠요', 0.7);
      setRoasts(e.list, e); setRoastAim([]); if((e.tosses || []).some(T => T.to)){ sfx.swing(); await wait(0.45); }
      for(const T of e.tosses || []){ if(T.to){ const q = P3(T.to.q, T.to.r); FX.burst(q.x, q.y + 1.0, q.z, 0xffc83a, 1.2, 0.4); }
        for(const h of T.hits){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.9, q.z, T.side === 'ally' ? 0xffffff : 0xff8a3a, 1.5, 0.5); FX.shock(q.x, q.z, S * 0.8, 0xff8a3a, { y: q.y + 0.1 }); } }
      if((e.tosses || []).some(T => T.hits.length)){ sfx.heavy(); await wait(0.2); } setRoastAim(B.grAim()); break; }
    case 'piles': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 1.0, p.z, 0xffffff, 1.5, 0.5); }
      if(e.why === 'now' && (e.rolls || []).length) await showBanner('❄️ 함박눈 눈싸움!', '모든 눈 더미에서 눈덩이가 굴러가요', 0.7);
      setPiles(e.list, e); setPileAim([]); for(const R of e.rolls || []){ if(!R.hit) continue; sfx.swing(); await wait(0.12 + 0.07 * R.n); const q = P3(R.hit.q, R.hit.r); FX.shock(q.x, q.z, S * (0.8 + R.n * 0.15), 0xffffff, { y: q.y + 0.1 }); FX.burst(q.x, q.y + 0.8, q.z, R.side === 'ally' ? 0xe8f4ff : 0x8a90a0, 1.3 + R.n * 0.1, 0.4); FX.shards(q.x, q.y + 0.9, q.z, 0xffffff, 8, 0.45); if(R.n >= 4) E.shake = Math.max(E.shake, 0.35); }
      if((e.rolls || []).some(R => R.hit)){ sfx.heavy(); await wait(0.2); } setPileAim(B.sbAim()); break; }
    case 'tubs': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 1.0, p.z, 0xd83a3a, 1.5, 0.5); }
      if(e.why === 'now' && (e.passes || []).length) await showBanner('🌶️ 김장 잔치!', '모든 대야에서 품앗이 양념이 돌아요', 0.7);
      setKimjangs(e.list, e); setKimjangAim([]); for(const P of e.passes || []){ const p = P3(P.q, P.r); sfx.swing(); FX.burst(p.x, p.y + 1.0, p.z, P.side === 'ally' ? 0xff5a3a : 0x6a5a4a, 1.4, 0.4); await wait(0.15 + 0.12 * (P.chain || []).length);
        for(const h of P.hits || []){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.8, q.z, P.side === 'ally' ? 0xff3a1a : 0x8a5a4a, 1.3, 0.35); FX.shards(q.x, q.y + 0.9, q.z, 0xd81a1a, 6, 0.4); } await wait(0.25); }
      if((e.passes || []).some(P => (P.hits || []).length)){ sfx.heavy(); await wait(0.15); } setKimjangAim(B.kjAim()); break; }
    case 'mums': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 1.0, p.z, 0xf8d84a, 1.5, 0.5); }
      if(e.why === 'now' && (e.blooms || []).length) await showBanner('❄️ 서리꽃 만개!', '모든 국화의 서리가 세 칸까지 퍼져요', 0.7);
      setMums(e.list, e); setMumAim([]); for(const M of e.blooms || []){ const p = P3(M.q, M.r); sfx.swing(); FX.shock(p.x, p.z, S * (1 + M.R * 1.6), M.side === 'ally' ? 0xe8f4ff : 0x8a7a6a, { y: p.y + 0.1 });
        for(const h of M.hits || []){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.8, q.z, M.side === 'ally' ? 0xc8e8ff : 0x8a6a5a, 1.2, 0.35); FX.shards(q.x, q.y + 0.9, q.z, 0xffffff, 5, 0.35); }
        for(const h of M.guards || []){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.6, q.z, 0x8ac8ff, 0.9, 0.3); } await wait(0.3); }
      setMumAim(B.gkAim()); break; }
    case 'circles': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 1.0, p.z, 0xf8d84a, 1.5, 0.5); }
      if(e.why === 'now' && (e.spins || []).length) await showBanner('🌝 강강술래 한마당!', '모든 원에서 강강술래가 한 바퀴 돌아요', 0.7);
      setCircles(e.list, e); setCircleAim([]); for(const C of e.spins || []){ const p = P3(C.q, C.r); sfx.swing(); FX.shock(p.x, p.z, S * 2.2, C.side === 'ally' ? 0xf8c84a : 0x5a4a6a, { y: p.y + 0.1 });
        for(const h of C.hits || []){ const q = P3((h.to || h.from).q, (h.to || h.from).r); FX.burst(q.x, q.y + 0.8, q.z, C.side === 'ally' ? 0xffd84a : 0x8a5a8a, 1.2, 0.35); }
        for(const h of C.dancers || []){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.6, q.z, 0xfff0c8, 0.9, 0.3); } await wait(0.3); }
      setCircleAim(B.ggAim()); break; }
    case 'drums': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 1.2, p.z, 0xb83a2a, 1.5, 0.5); }
      if(e.why === 'now' && (e.beats || []).length) await showBanner('🎊 풍물 한마당!', '모든 북이 한마당 장단을 울려요', 0.7);
      setDrums(e.list, e); setDrumAim([]); for(const D of e.beats || []){ const p = P3(D.q, D.r); sfx.heavy(); FX.shock(p.x, p.z, S * (1.2 + D.beat * 0.5), D.side === 'ally' ? 0xf8c84a : 0x6a4a3a, { y: p.y + 0.1 }); if(D.big){ E.shake = Math.max(E.shake, 0.4); FX.burst(p.x, p.y + 1.6, p.z, 0xd83a3a, 1.8, 0.5); FX.burst(p.x, p.y + 1.6, p.z, 0x3a6ad8, 1.4, 0.4); }
        for(const h of D.hits || []){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.8, q.z, D.side === 'ally' ? 0xffa82a : 0x8a4a2a, 1.2, 0.35); }
        for(const h of D.heals || []){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.8, q.z, 0x8ae86a, 1.0, 0.3); } await wait(D.big ? 0.4 : 0.25); }
      setDrumAim(B.pmAim()); break; }
    case 'nests': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 1.2, p.z, 0x3a4aa8, 1.5, 0.5); }
      if(e.why === 'now' && (e.flights || []).length) await showBanner('🌉 오작교 잇기!', '모든 둥지의 까치가 한꺼번에 날아올라요', 0.7);
      setNests(e.list, e); setNestAim([]); for(const F of e.flights || []){ const p = P3(F.q, F.r); sfx.swing(); FX.burst(p.x, p.y + 1.4, p.z, F.side === 'ally' ? 0x6a8aff : 0x2a2a3a, 1.4, 0.4);
        for(const g of F.guards || []){ const q = P3(g.q, g.r); FX.burst(q.x, q.y + 0.8, q.z, 0xd8e0ff, 1.0, 0.3); }
        if(F.tgt){ const a = P3(F.tgt.q, F.tgt.r); FX.burst(a.x, a.y + 0.8, a.z, 0xffffff, 1.3, 0.35); FX.shards(a.x, a.y + 0.9, a.z, 0x1a1a2a, 6, 0.4); }
        if(F.to){ const b = P3(F.to.q, F.to.r); FX.burst(b.x, b.y + 0.6, b.z, 0xffe88a, 1.1, 0.3); } await wait(0.3); }
      if((e.flights || []).some(F => F.tgt)){ sfx.heavy(); await wait(0.2); } setNestAim(B.okAim()); break; }
    case 'swings': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 1.2, p.z, 0xe85a8a, 1.5, 0.5); }
      if(e.why === 'now' && (e.swings || []).length) await showBanner('🌿 단오 큰 그네!', '모든 그네가 하늘 높이 굴러요', 0.7);
      setSwings(e.list, e); setSwingAim([]); for(const W of e.swings || []){ const p = P3(W.q, W.r); sfx.swing(); FX.burst(p.x, p.y + 1.4, p.z, W.side === 'ally' ? 0xe85a8a : 0x8a3ad8, 1.4, 0.4);
        for(const h of W.hits || []){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.8, q.z, 0xff4a94, 1.3, 0.35); FX.shards(q.x, q.y + 0.9, q.z, 0x6ac85a, 6, 0.4); } await wait(0.3); }
      if((e.swings || []).length){ sfx.heavy(); await wait(0.2); } setSwingAim(B.swAim()); break; }
    case 'bmrain': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 1.8, p.z, 0x8ac8ff, 1.5, 0.5); }
      if(e.why === 'now' && (e.rains || []).length) await showBanner('🌦️ 봄비 한 줄기!', '모든 비구름이 적 쪽으로 흘러가요', 0.7);
      setBmClouds(e.list, e); setBmAim([]); if((e.rains || []).length){ sfx.swing(); await wait(0.5); }
      for(const W of e.rains || []){ const p = P3(W.q, W.r); FX.shock(p.x, p.z, S * 2.6, W.side === 'ally' ? 0x4a9ae8 : 0x8a3ad8, { y: p.y + 0.15 });
        for(const h of W.hits || []){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.8, q.z, 0x6ab8ff, 1.3, 0.35); FX.shards(q.x, q.y + 0.9, q.z, 0xd8ecff, 6, 0.4); }
        for(const h of W.heals || []){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.8, q.z, 0x8ad86a, 1.1, 0.4); } }
      if((e.rains || []).length){ sfx.heavy(); await wait(0.25); } setBmAim(B.bmAim()); break; }
    case 'cans': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 0.8, p.z, 0xff7a2a, 1.5, 0.5); }
      if(e.why === 'now' && (e.whirls || []).length) await showBanner('🌕 대보름 불 바퀴!', '모든 쥐불 깡통이 크게 빙빙 돌아요', 0.7);
      setCans(e.list, e); setCanAim([]); for(const W of e.whirls || []){ const p = P3(W.q, W.r); sfx.swing(); FX.shock(p.x, p.z, S * (0.9 + W.R * 1.75), W.side === 'ally' ? 0xff6a1a : 0x8a3ad8, { y: p.y + 0.15 });
        for(const h of W.hits || []){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.8, q.z, 0xff7a2a, 1.3, 0.35); FX.shards(q.x, q.y + 0.9, q.z, 0xffc060, 6, 0.4); }
        for(const h of W.warms || []){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.8, q.z, 0xffe0a0, 1.1, 0.4); } await wait(0.3); }
      if((e.whirls || []).length){ sfx.heavy(); await wait(0.2); } setCanAim(B.jbAim()); break; }
    case 'yeons': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 0.8, p.z, 0x3a7ad8, 1.5, 0.5); }
      if(e.why === 'now' && (e.dives || []).length) await showBanner('🎏 설날 연 잔치!', '모든 방패연이 한꺼번에 내리꽂혀요', 0.7);
      setYeons(e.list, e); setYeonAim([]); if((e.dives || []).length){ sfx.swing(); await wait(0.45); }
      for(const D of e.dives || []){ const p = P3(D.spot.q, D.spot.r); FX.shock(p.x, p.z, S * 1.6, D.side === 'ally' ? 0x3a7ad8 : 0x8a3ad8, { y: p.y + 0.15 });
        for(const h of D.hits || []){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.8, q.z, D.side === 'ally' ? 0x3a7ad8 : 0x8a3ad8, 1.3, 0.35); FX.shards(q.x, q.y + 0.9, q.z, 0xf8f4ec, 6, 0.4); }
        for(const h of D.rides || []){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.8, q.z, 0xf8e04a, 1.1, 0.4); } }
      if((e.dives || []).length){ sfx.heavy(); await wait(0.45); } setYeonAim(B.yeonAim()); break; }
    case 'pats': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 0.8, p.z, 0x8a2a2a, 1.5, 0.5); }
      if(e.why === 'now' && (e.splashes || []).length) await showBanner('🥣 동지 팥죽 잔치!', '모든 가마솥에서 팥죽이 튀어요', 0.7);
      setPats(e.list, e); setPatAim([]); for(const D of e.splashes || []){ const p = P3(D.q, D.r); sfx.heavy(); FX.shock(p.x, p.z, S * 1.9, D.side === 'ally' ? 0xa83a2a : 0x5a3a7a, { y: p.y + 0.15 });
        for(const h of D.hits || []){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.8, q.z, 0x8a2a2a, 1.3, 0.35); FX.shards(q.x, q.y + 0.9, q.z, 0x6a1a1a, 5, 0.4); }
        for(const h of D.warms || []){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.8, q.z, 0xffd8a0, 1.1, 0.4); } await wait(0.3); }
      setPatAim(B.patAim()); break; }
    case 'mails': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 0.8, p.z, 0xd83a3a, 1.5, 0.5); }
      if(e.why === 'now' && (e.sends || []).length) await showBanner('✉️ 눈송이 편지!', '모든 우체통에서 편지가 날아가요', 0.7);
      setMails(e.list, e); setMailAim([]); for(const D of e.sends || []){ sfx.swing(); for(let i = 0; i < D.hops.length; i++){ await wait(0.36); const q = P3(D.hops[i].q, D.hops[i].r); FX.burst(q.x, q.y + 0.9, q.z, D.side === 'ally' ? 0xff5a5a : 0x8a6ad8, 1.3, 0.35); FX.shards(q.x, q.y + 1, q.z, 0xfffaf0, 6, 0.4); } }
      if((e.sends || []).length){ sfx.heavy(); await wait(0.2); } setMailAim(B.mailAim()); break; }
    case 'gams': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 0.9, p.z, 0xf07a20, 1.5, 0.5); }
      if(e.why === 'now' && (e.drops || []).length) await showBanner('🍅 홍시 소나기!', '모든 감나무에서 홍시가 철퍼덕', 0.7);
      setGams(e.list, e.marks, e); if((e.drops || []).length){ sfx.swing(); await wait(0.6); }
      for(const D of e.drops || []){ const b = P3(D.tq, D.tr); FX.burst(b.x, b.y + 0.4, b.z, 0xf07a20, 1.6, 0.45); FX.shards(b.x, b.y + 0.4, b.z, 0xff9a3a, 10, 0.6); FX.shock(b.x, b.z, S * 1.6, 0xf07a20, { y: b.y + 0.1 }); for(const h of D.hits || []){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.9, q.z, 0xe85a1a, 1.2, 0.35); } for(const h of D.eats || []){ const q = P3(h.q, h.r); FX.glow(q.x, q.y + 1, q.z, 0xffc080, 1.2, 0.4); } }
      if((e.drops || []).length){ sfx.heavy(); await wait(0.3); } break; }
    case 'baks': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 0.8, p.z, 0x2a6ae8, 1.5, 0.5); }
      if(e.why === 'now' && (e.pops || []).length) await showBanner('🎊 박 터뜨리기!', '모든 박이 한꺼번에 펑!', 0.7);
      setBaks(e.list, e); setBakAim([]); if((e.pops || []).length){ if(e.why !== 'now') showBanner('🎊 박이 펑!', '축하합니다 · 청군 이겨라', 0.6); sfx.heavy(); screenFlash('#fff4d0', 0.25, 0.25); await wait(0.5); }
      for(const P of e.pops || []){ for(const h of P.hits || []){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.9, q.z, 0xf0c040, 1.4, 0.4); FX.shock(q.x, q.z, S * 0.75, 0x2a6ae8, { y: q.y + 0.12 }); } for(const h of P.cheers || []){ const q = P3(h.q, h.r); FX.glow(q.x, q.y + 1, q.z, 0xa8c8ff, 1.2, 0.4); } }
      if((e.pops || []).length) await wait(0.3); setBakAim(B.bakAim()); break; }
    case 'melons': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 0.6, p.z, 0x6ad04a, 1.5, 0.5); }
      if(e.why === 'now' && (e.harvests || []).length) await showBanner('🍉 수박 잔치!', '익은 수박을 모두 쪼개요', 0.7);
      setMelons(e.list, e); setMelonAim([]); if((e.harvests || []).length){ sfx.heavy(); await wait(0.6); }
      for(const H of e.harvests || []){ const p = P3(H.q, H.r); FX.burst(p.x, p.y + 0.6, p.z, 0xff3a50, 1.6, 0.45); for(const h of H.heals || []){ const q = P3(h.q, h.r); FX.glow(q.x, q.y + 1, q.z, 0x8aff6a, 1.2, 0.4); } for(const h of H.seeds || []){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.9, q.z, 0x3a3a3a, 1.2, 0.35); FX.shock(q.x, q.z, S * 0.7, 0xff5a6a, { y: q.y + 0.12 }); } }
      for(const H of e.steals || []){ const p = P3(H.q, H.r); FX.burst(p.x, p.y + 0.6, p.z, 0x8a6a4a, 1.3, 0.4); for(const h of H.who || []){ const q = P3(h.q, h.r); FX.glow(q.x, q.y + 1, q.z, 0xc8a070, 1.1, 0.4); } }
      if((e.harvests || []).length || (e.steals || []).length) await wait(0.25); setMelonAim(B.melonAim()); break; }
    case 'sakuras': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 0.8, p.z, 0xffb8d0, 1.6, 0.5); }
      if(e.why === 'now' && (e.lays || []).length) await showBanner('🌸 꽃비 내리기!', '모든 벚나무에서 꽃잎 길이 깔려요', 0.7);
      setSakuras(e.list, e.petals, e); setSakAim([]); if((e.lays || []).length){ sfx.wind ? sfx.wind() : sfx.swing(); await wait(0.5); }
      for(const h of e.hits || []){ const p = P3(h.q, h.r); FX.burst(p.x, p.y + 0.9, p.z, 0xff8ab4, 1.4, 0.4); FX.shock(p.x, p.z, S * 0.8, 0xff7aa8, { y: p.y + 0.12 }); }
      for(const h of e.rides || []){ const p = P3(h.q, h.r); FX.glow(p.x, p.y + 1, p.z, 0xffd8e4, 1.2, 0.4); } if((e.hits || []).length){ sfx.heavy(); await wait(0.3); } setSakAim(B.sakAim()); break; }
    case 'fishes': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.splash ? sfx.splash() : sfx.coin(); FX.shards(p.x, p.y + 0.3, p.z, 0xe8f8ff, 8, 0.5); FX.burst(p.x, p.y + 0.4, p.z, 0x5ab0e8, 1.4, 0.4); }
      setFishes(e.list, e); setFishAim([]); for(const h of e.steals || []){ const p = P3(h.q, h.r); FX.burst(p.x, p.y + 0.6, p.z, 0xd83a3a, 1.0, 0.35); }
      if(e.why === 'now' && (e.catches || []).length) await showBanner('🐟 만선 낚시!', '모든 구멍에서 월척이 튀어 올라요', 0.7);
      for(const c of e.catches || []){ const a = P3(c.q, c.r); sfx.splash ? sfx.splash() : sfx.coin(); FX.burst(a.x, a.y + 0.5, a.z, 0x8ad8ff, 1.6, 0.45); await wait(0.55); const b = P3(c.tq, c.tr); sfx.heavy(); FX.shock(b.x, b.z, S * 1.1, 0x5ab0e8, { y: b.y + 0.12 }); FX.burst(b.x, b.y + 1, b.z, 0xd8f4ff, 1.6, 0.45); E.shake = Math.max(E.shake, 0.35);
        for(const h of c.heals){ const p = P3(h.q, h.r); FX.glow(p.x, p.y + 1, p.z, 0xb8ecff, 1.3, 0.4); } await wait(0.2); }
      setFishAim(B.fishAim()); break; }
    case 'sleds': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 0.5, p.z, 0xbfe8ff, 1.5, 0.5); }
      setSleds(e.list, e); setSledAim([]); if(e.why === 'now' && (e.rides || []).length) await showBanner('🏔️ 눈사태 썰매!', '모두 함께 쌩 미끄러져요', 0.7);
      for(const r of e.rides || []){ if(!r.n) continue; const v = views.get(r.uid); const a = P3(r.from.q, r.from.r), b = P3(r.to.q, r.to.r); sfx.swing();
        if(v){ const o = v.ch.obj; await tween(0.18 + r.n * 0.07, k => { const kk = k * k; o.position.set(a.x + (b.x - a.x) * kk, a.y + (b.y - a.y) * kk, a.z + (b.z - a.z) * kk); if(Math.random() < 0.5) FX.burst(o.position.x, o.position.y + 0.2, o.position.z, 0xffffff, 0.8, 0.3); }); o.position.set(b.x, b.y, b.z); } }
      for(const h of e.hits || []){ const p = P3(h.q, h.r); sfx.heavy(); FX.shock(p.x, p.z, S * 1.2, h.ally ? 0x3a8aff : 0xd83a3a, { y: p.y + 0.12 }); FX.shards(p.x, p.y + 0.9, p.z, 0xffffff, 10, 0.6); E.shake = Math.max(E.shake, 0.4); await wait(0.12); }
      setSledAim(B.sledAim()); break; }
    case 'drags': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 0.6, p.z, 0xe8503a, 1.5, 0.5); }
      setDrags(e.list, e); setDragAim([]); if(e.why === 'now' && (e.dashes || []).length) await showBanner('🍁 고추잠자리 떼!', '모든 횃대에서 잠자리가 돌진해요', 0.7);
      for(const d of e.dashes || []){ dragDashFx(d); sfx.swing(); await wait(0.25); for(const h of d.hits){ const p = P3(h.q, h.r); FX.burst(p.x, p.y + 1.0, p.z, d.ally ? 0xff5a3a : 0xc83a3a, 1.4, 0.4); FX.shock(p.x, p.z, S * 0.8, 0xe8503a, { y: p.y + 0.12 }); } if(d.hits.length) sfx.heavy(); await wait(0.35); }
      setDragAim(B.dragAim()); break; }
    case 'teas': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 0.5, p.z, 0x9ae060, 1.6, 0.5); }
      setTeas(e.list, e); if((e.picks || []).length) sfx.coin(); for(const h of e.picks || []){ const p = P3(h.q, h.r); FX.burst(p.x - S * 0.5, p.y + 1.2, p.z - S * 0.42, 0xb8ff50, 1.0, 0.35); }
      for(const h of e.tramples || []){ const p = P3(h.q, h.r); FX.burst(p.x, p.y + 0.3, p.z, 0x8a6a42, 1.0, 0.35); }
      if(e.why === 'now' && (e.brews || []).length) await showBanner('🍵 햇차 우리기!', '찻잎 달린 차나무에서 모두 햇차 김이 솟아요', 0.7);
      for(const b of e.brews || []){ const p = P3(b.q, b.r); sfx.splash ? sfx.splash() : sfx.coin(); FX.shock(p.x, p.z, S * 2.4, 0x9ae060, { y: p.y + 0.12 }); FX.glow(p.x, p.y + 1.2, p.z, 0xf0fff0, 2.0, 0.5); await wait(0.25);
        for(const h of b.hits){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.8, q.z, 0xd8f0c0, 1.4, 0.4); }
        for(const h of b.heals){ const q = P3(h.q, h.r); FX.glow(q.x, q.y + 1, q.z, 0xb8ff80, 1.3, 0.4); } await wait(0.15); }
      break; }
    case 'gustWarn': { setGustWarn({ rows: e.rows, d: e.d }); if(e.born !== undefined && e.born !== null){ sfx.gust ? sfx.gust() : sfx.coin(); } break; }
    case 'gusts': { if(e.why === 'now') await showBanner('🍃 대숲 큰바람!', '모든 바람길에 큰바람이 불어요', 0.7); sfx.gust ? sfx.gust() : sfx.swing(); gustLeavesFx(e.rows, e.d); await wait(0.5);
      for(const h of e.crashes || []){ const p = P3(h.q, h.r); sfx.heavy(); FX.shock(p.x, p.z, S * 1.1, 0x6ab040, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.8, p.z, 0xd8f0a0, 1.5, 0.4); E.shake = Math.max(E.shake, 0.35); await wait(0.12); }
      for(const h of e.rides || []){ const p = P3(h.q, h.r); FX.glow(p.x, p.y + 1, p.z, 0xd8f0a0, 1.3, 0.4); } break; }
    case 'soaps': { if(e.why === 'now') await showBanner('💥 방울방울 대폭발!', '모든 비눗방울이 적에게 날아가 터져요', 0.7);
      setSoaps(e.list, e); setSoapAim([]); if((e.born || []).length || (e.moves || []).length){ sfx.bubble ? sfx.bubble() : sfx.coin(); await wait(0.6); }
      for(const pp of e.pops || []){ const p = P3(pp.q, pp.r); if(pp.why === 'old'){ FX.burst(p.x, p.y + 0.9, p.z, 0xe8f8ff, 1.0, 0.3); continue; } sfx.shatter(); FX.shock(p.x, p.z, S * 1.2, 0x9ad8ff, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.9, p.z, 0xffffff, 1.8, 0.4); FX.shards(p.x, p.y + 0.9, p.z, 0xffb8e8, 8, 0.7); for(const h of pp.hits){ const hp = P3(h.q, h.r); FX.glow(hp.x, hp.y + 1, hp.z, 0xbfefff, 1.4, 0.4); } await wait(0.18); }
      setSoapAim(B.soapAim()); break; }
    case 'ripples': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.splash ? sfx.splash() : sfx.coin(); FX.burst(p.x, p.y + 0.4, p.z, 0xbfefff, 1.4, 0.4); }
      setRipples(e.list, e); if((e.rings || []).length){ sfx.splash ? sfx.splash() : sfx.swing(); if(e.why === 'now') await showBanner('🌊 첨벙 큰 물결!', '모든 물결 돌에서 물결이 번져요', 0.7); await wait(0.5); }
      for(const h of e.hits || []){ const p = P3(h.q, h.r); FX.shards(p.x, p.y + 0.5, p.z, 0xbfefff, 8, 0.7); FX.shock(p.x, p.z, S * 0.9, 0x5ab0e8, { y: p.y + 0.12 }); }
      for(const h of e.rides || []){ const p = P3(h.q, h.r); FX.glow(p.x, p.y + 1, p.z, 0x8ad8ff, 1.4, 0.4); }
      if((e.hits || []).length) await wait(0.3); if(e.next !== undefined) setRippleWarn(B.rippleRings([e.next])); break; }
    case 'tops': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 0.6, p.z, 0xf8c040, 1.4, 0.4); }
      if(e.why === 'now') await showBanner('🌀 온 마당 팽이치기!', '모든 팽이가 적 쪽으로 굴러가요', 0.7);
      for(const sp of e.spins || []){ if(sp.whip !== null){ const w = views.get(sp.whip); if(w){ const o = w.ch.obj.position; FX.burst(o.x, o.y + 1, o.z, 0xffffff, 1.0, 0.3); } } }
      setTops(e.list, e); setTopAim([]); if((e.spins || []).length){ sfx.whoosh ? sfx.whoosh() : sfx.swing(); await wait(0.25 + Math.max(0, ...e.spins.map(s => s.path.length)) * 0.2); }
      for(const sp of e.spins || []){ if(!sp.hit) continue; const p = P3(sp.hit.q, sp.hit.r); sfx.heavy(); FX.shock(p.x, p.z, S * 1.1, sp.ally ? 0xf8c040 : 0xff4a4a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.8, p.z, sp.ally ? 0xffe070 : 0xff7a5a, 1.5, 0.4); E.shake = Math.max(E.shake, 0.4); await wait(0.15); }
      setTopAim(B.topAim()); break; }
    case 'pots': { const born = e.born || []; if(born.length){ for(const b of born){ if(b.kq !== undefined){ const p = P3(b.kq, b.kr); FX.burst(p.x, p.y + 0.5, p.z, 0xff8a2a, 1.4, 0.4); } } sfx.whoosh ? sfx.whoosh() : sfx.coin(); }
      setPots(e.list, e); if(born.some(b => b.kq !== undefined)) await wait(0.7);
      for(const br of e.breaks || []){ const p = P3(br.q, br.r); sfx.shatter(); FX.shards(p.x, p.y + 0.5, p.z, 0xb8643a, 14, 1.0); FX.shards(p.x, p.y + 0.5, p.z, br.ally ? 0x3a8a9a : 0x8a4a2a, 10, 0.9); FX.burst(p.x, p.y + 0.5, p.z, 0xffd0a0, 1.4, 0.35); for(const h of br.hits || []){ const hp = P3(h.q, h.r); FX.shards(hp.x, hp.y + 0.9, hp.z, 0xb8643a, 6, 0.6); } FX.shock(p.x, p.z, S * 1.1, br.ally ? 0xffa040 : 0xff4a4a, { y: p.y + 0.12 }); E.shake = Math.max(E.shake, 0.35); await wait(0.2); }
      if(e.why === 'now') await showBanner('🔥 가마 대폭발!', '모든 도자기가 한꺼번에 깨져요', 0.7); break; }
    case 'sheep': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 0.6, p.z, 0xffffff, 1.6, 0.5); }
      setSheep(e.list, e); if((e.moves || []).length){ sfx.baa(); await wait(0.45); } setSheepAim(B.sheepAim());
      for(const h of e.pens || []){ const p = P3(h.q, h.r); sfx.bless ? sfx.bless() : sfx.coin(); FX.shock(p.x, p.z, S * 1.2, 0xffffff, { y: p.y + 0.12 }); pageFlurry(p.x, p.y + 1.0, p.z, 10, 0xffffff); for(const [uid, w] of views){ if(w.u.side === 'ally' && w.u.alive){ const o = w.ch.obj.position; FX.glow(o.x, o.y + 1, o.z, 0xffffff, 1.6, 0.5); } } await wait(0.3); }
      if(e.why === 'now') await showBanner('🎶 양치기 피리!', '양들이 우리 쪽으로 달려가요', 0.7); break; }
    case 'mortars': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 0.6, p.z, 0xc8a070, 1.5, 0.5); }
      setMortars(e.list, e); if(e.warn && !(e.born || []).length){ sfx.warn(); await showBanner('🌕 보름달이 차올라요', '다음 라운드에 떡방아 잔치! 떡방아 곁을 차지하세요', 0.8); }
      for(const h of e.feasts || []){ const p = P3(h.q, h.r); sfx.pound(); E.shake = Math.max(E.shake, 0.3); FX.shock(p.x, p.z, S * 2.4, 0xffe890, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 1.0, p.z, 0xfffaf0, 1.8, 0.5); pageFlurry(p.x, p.y + 1.2, p.z, 8, 0xfffaf0); await wait(0.15); }
      for(const h of e.sticks || []){ const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.8, 0xffffff, { y: p.y + 0.12 }); FX.glow(p.x, p.y + 0.5, p.z, 0xfffaf0, 1.4, 0.5); }
      for(const h of e.foeFeasts || []){ const p = P3(h.q, h.r); sfx.pound(); FX.shock(p.x, p.z, S * 2.4, 0xff6a5a, { y: p.y + 0.12 }); }
      if(e.why === 'now') await showBanner('🌕 보름달!', '모든 떡방아에서 아군 떡잔치가 열렸어요', 0.7); break; }
    case 'sands': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin(); FX.burst(p.x, p.y + 0.6, p.z, 0xe8c888, 1.6, 0.5); }
      setSands(e.list, e); for(const c of e.claims || []){ const p = P3(c.q, c.r); FX.burst(p.x, p.y + 2.2, p.z, c.own === 1 ? 0x3a8aff : 0xff4a4a, 1.2, 0.4); } if((e.claims || []).length) sfx.coin();
      for(const sh of e.shots || []) await shellLob(sh);
      if(e.why === 'now') await showBanner('🚩 깃발 꽂기!', '모든 모래성에 파랑 깃발이 꽂혔어요', 0.7); break; }
    case 'springs': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.splash(); FX.burst(p.x, p.y + 0.4, p.z, 0x9af0e8, 1.6, 0.5); FX.shock(p.x, p.z, S * 0.8, 0x5ad0c8, { y: p.y + 0.12 }); }
      setSprings(e.list, e); if(e.cold){ const has = new Set(e.cold.map(c => c.uid)); for(const [uid, w] of views) setUnitChill(w.ch.obj, has.has(uid)); }
      if((e.soak || []).length) sfx.splash(); for(const h of e.soak || []){ const p = P3(h.q, h.r); FX.glow(p.x, p.y + 0.8, p.z, 0xc8fff4, 1.6, 0.5); }
      for(const h of e.chill || []){ const p = P3(h.q, h.r); FX.shards(p.x, p.y + 1.4, p.z, 0xbfe8ff, 6, 0.5); FX.shock(p.x, p.z, S * 0.7, 0x9ad8ff, { y: p.y + 0.12 }); }
      for(const h of e.scald || []){ const p = P3(h.q, h.r); FX.burst(p.x, p.y + 0.6, p.z, 0xff9a5a, 1.4, 0.4); FX.shock(p.x, p.z, S * 0.9, 0xff7a3a, { y: p.y + 0.12 }); }
      if(e.why === 'now'){ E.shake = Math.max(E.shake, 0.5); await showBanner('🌋 끓어 넘침!', '온천 곁의 적이 데고 동료들이 녹았어요', 0.7); } else if((e.chill || []).length) await wait(0.25); break; }
    case 'dominos': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin ? sfx.coin() : sfx.boing(); FX.burst(p.x, p.y + 0.6, p.z, 0xfff8ee, 1.4, 0.4); }
      setDominos(e.tiles, e);
      for(const fl of e.falls || []){ const n = fl.line.length; for(let i = 0; i < n; i++){ const h = fl.line[fl.from ? n - 1 - i : i]; const p = P3(h.q, h.r); await wait(0.12); sfx.clack(); FX.burst(p.x, p.y + 0.3, p.z, 0xd8c8a8, 0.9, 0.3); }
        for(const h of fl.hits){ const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.9, fl.ally ? 0xffd040 : 0xd8384a, { y: p.y + 0.12 }); } E.shake = Math.max(E.shake, fl.hits.length ? 0.4 : 0.15); }
      if(e.why === 'now') await showBanner('🎺 태엽 행진!', '서 있던 도미노 줄이 한꺼번에 넘어갔어요', 0.7); break; }
    case 'bees': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin ? sfx.coin() : sfx.boing(); FX.burst(p.x, p.y + 0.6, p.z, 0xffe080, 1.8, 0.5); pageFlurry(p.x, p.y + 0.3, p.z, 8, 0xffffff, null, 0.8); }
      for(const h of e.picks || []){ const p = P3(h.q, h.r); FX.burst(p.x, p.y + 1.6, p.z, 0xffd020, 1.0, 0.35); }
      setBees(e.hives, e.nectars, e); applyPollen(e.carry);
      for(const sw of e.swarms || []) await beeSwarm({ q: sw.hq, r: sw.hr }, sw.hits);
      for(const h of e.thieves || []){ const p = P3(h.q, h.r); FX.burst(p.x, p.y + 1.2, p.z, 0xffa010, 1.0, 0.4); }
      if(e.why === 'now') await showBanner('👑 여왕의 부름!', '모든 벌집의 벌 떼가 적에게 날아갔어요', 0.7); break; }
    case 'candies': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin ? sfx.coin() : sfx.boing(); FX.burst(p.x, p.y + 0.8, p.z, 0xff8ac8, 2.0, 0.5); FX.pillar(p.x, p.z, 0.4, 2.5, 0xffb8e0, { dur: 0.5 }); }
      if((e.gets || []).length){ sfx.coin ? sfx.coin() : null; for(const h of e.gets){ const p = P3(h.q, h.r); FX.burst(p.x, p.y + 2.3, p.z, h.ally ? 0xffd040 : 0xb88aff, 0.9, 0.35); } }
      setCandies(e.list, e); if(e.sugar) applySugar(e.sugar); break; }
    case 'rushWarn': { setRushWarn(true); applySugar(e.sugar); sfx.rumble(); E.shake = Math.max(E.shake, 0.25); await showBanner('🍬 기계가 덜컹여요', '다음 라운드에 슈거 러시! 별사탕을 가진 아군은 적 곁으로, 별사탕 가진 적 곁은 피하세요', 1.0); break; }
    case 'rush': { setRushWarn(false); const cols = [0xff6aa8, 0xffd040, 0x6ac8ff, 0x8ae0a0];
      if((e.bursts || []).length){ sfx.coin ? sfx.coin() : null; screenFlash('#ffd8f0', 0.25, 0.25); }
      await Promise.all((e.bursts || []).map((b, i) => wait(i * 0.06).then(() => { const p = P3(b.q, b.r); const c = b.ally ? cols[i % 4] : 0xb88aff; FX.burst(p.x, p.y + 1.2, p.z, c, 1.4 + b.n * 0.5, 0.5); FX.shock(p.x, p.z, S * (1.2 + b.n * 0.3), c, { y: p.y + 0.12 }); })));
      applySugar(e.sugar); if(e.why === 'now') await showBanner('✨ 슈거 러시!', '달콤이 아군의 별사탕을 한꺼번에 터뜨렸어요', 0.7); else await wait(0.3); break; }
    case 'golds': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coin ? sfx.coin() : sfx.boing(); FX.burst(p.x, p.y + 0.8, p.z, 0xffd040, 2.0, 0.5); FX.pillar(p.x, p.z, 0.4, 2.5, 0xffc830, { dur: 0.5 }); }
      for(const h of e.grabs || []){ const p = P3(h.q, h.r); FX.burst(p.x, p.y + 1.0, p.z, h.ally ? 0xffd040 : 0xd8a860, 1.3, 0.4); }
      setGolds(e.list, e); if(B.breathAt) setBreathWarn([...B.goldZone()].map(k => { const [q, r] = k.split(',').map(Number); return { q, r }; })); break; }
    case 'breathWarn': { setBreathWarn(e.hexes); sfx.rumble(); E.shake = Math.max(E.shake, 0.3); await showBanner('🐉 용이 뒤척여요', '다음 라운드에 금화 더미와 그 곁에 불길! 아군은 물러나고 욕심쟁이 적은 그대로 두세요', 1.0); break; }
    case 'breath': { setBreathWarn(null); await dragonFire(e.hexes || [], false); if(e.why === 'now') await showBanner('🐉 용 깨우기!', '보람이 살짝 깨운 용이 금화 위 적에게만 불을 뿜었어요', 0.7); break; }
    case 'balloons': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.boing(); FX.pillar(p.x, p.z, 0.4, 3, 0xff8ab8, { dur: 0.5 }); pageFlurry(p.x, p.y + 1, p.z, 12, 0xff8ab8, null, 0.9); }
      setBalloons(e.list, e); if((e.drops || []).some(d => d.kind !== 'miss')){ await wait(0.35);
        await Promise.all((e.drops || []).filter(d => d.kind !== 'miss').map(d => { const p = P3(d.q, d.r); return dropBag(p, d.kind === 'gift' ? 0xffd040 : 0xc8a878).then(() => { if(d.kind === 'gift'){ FX.burst(p.x, p.y + 0.8, p.z, 0xfff0a0, 1.6, 0.45); FX.pillar(p.x, p.z, 0.3, 2, 0xffd040, { dur: 0.4 }); } else { FX.burst(p.x, p.y + 0.8, p.z, 0xff8ab8, 1.8, 0.45); E.shake = Math.max(E.shake, 0.35); } }); }));
        sfx.heavy(); await wait(0.2); }
      if(e.why === 'now') await showBanner('🪂 모래주머니 비!', '나풀의 신호에 모든 열기구가 한꺼번에 모래주머니를 떨어뜨렸어요', 0.7); break; }
    case 'saws': { setSaws(e.list, e); if((e.flings || []).length){ sfx.boing(); E.shake = Math.max(E.shake, 0.4);
        for(const g of e.guards || []){ const p = P3(g.q, g.r); FX.shock(p.x, p.z, S * 0.9, 0xffd040, { y: p.y + 0.12 }); }
        for(const f of e.flings){ const v = views.get(f.uid); const a = P3(f.from.q, f.from.r), b = P3(f.to.q, f.to.r); FX.burst(a.x, a.y + 0.6, a.z, 0xffa040, 1.6, 0.4);
          if(v && (f.from.q !== f.to.q || f.from.r !== f.to.r)){ const o = v.ch.obj; await tween(0.45, k => { o.position.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k + Math.sin(k * Math.PI) * 2.4, a.z + (b.z - a.z) * k); o.rotation.z = Math.sin(k * Math.PI) * 0.8; }); o.rotation.z = 0; o.position.set(b.x, b.y, b.z); }
          FX.shock(b.x, b.z, S * 1.4, 0xff7a4a, { y: b.y + 0.12 }); FX.burst(b.x, b.y + 0.8, b.z, 0xffd040, 1.6, 0.45); }
        await wait(0.3); }
      if(e.why === 'now') await showBanner('⚖️ 왕시소 쿵!', '한들의 신호에 모든 시소가 한꺼번에 쿵 내려갔어요', 0.7); break; }
    case 'umbs': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.boing(); FX.pillar(p.x, p.z, 0.4, 2.5, 0x6ab0f0, { dur: 0.5 }); FX.burst(p.x, p.y + 1.6, p.z, 0xc8e8ff, 1.6, 0.4); } setUmbs(e.list, e); if(B.rainAt) setRainWarn([...B.rainAt].map(k => { const [q, r] = k.split(',').map(Number); return { q, r }; }).filter(h => !B.dry(h))); break; }
    case 'rainWarn': { setRainWarn(e.hexes); sfx.rain(); await showBanner('🌧️ 먹구름이 몰려와요', '다음 라운드에 소나기! 아군은 우산 밑으로, 적은 우산 밖으로 몰아내세요', 1.0); break; }
    case 'rain': { setRainWarn(null); setUmbs(e.list, e); sfx.rain(); screenFlash('#c8e0ff', 0.25, 0.3);
      for(const h of e.hits || []){ const p = P3(h.q, h.r); FX.pillar(p.x, p.z, 0.35, 3, 0x8ac0f0, { dur: 0.45 }); FX.burst(p.x, p.y + 0.5, p.z, 0xc8e8ff, 1.4, 0.4); }
      for(const h of e.wets || []){ const p = P3(h.q, h.r); FX.burst(p.x, p.y + 0.5, p.z, 0x8ab0d8, 1.0, 0.35); }
      for(const h of e.shel || []){ const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.9, 0xffd040, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 1.2, p.z, 0xfff0a0, 1.2, 0.4); }
      await wait(0.45); if(e.why === 'now') await showBanner('🌧️ 장대비!', '보슬이 부른 장대비가 우산 밖 적에게만 쏟아져요', 0.7); break; }
    case 'tramps': { for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.boing(); FX.pillar(p.x, p.z, 0.4, 2.5, 0x3a5ad8, { dur: 0.5 }); FX.burst(p.x, p.y + 0.6, p.z, 0xffd040, 1.4, 0.4); }
      setTramps(e.list, e);
      if((e.leaps || []).length){ for(const l of e.leaps){ const v = views.get(l.uid); const a = P3(l.from.q, l.from.r), b = P3(l.to.q, l.to.r); sfx.boing(); FX.burst(a.x, a.y + 0.5, a.z, 0x8ad8ff, 1.4, 0.4);
          if(v){ const o = v.ch.obj; await tween(0.55, k => { o.position.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k + Math.sin(k * Math.PI) * 3.2, a.z + (b.z - a.z) * k); o.rotation.x = k < 1 ? k * Math.PI * 2 : 0; }); o.rotation.x = 0; o.position.set(b.x, b.y, b.z); }
          FX.shock(b.x, b.z, S * 1.8, 0xffd040, { y: b.y + 0.12 }); FX.burst(b.x, b.y + 0.6, b.z, 0xff8ab8, 1.8, 0.45); E.shake = Math.max(E.shake, 0.35); }
        for(const h of e.hits || []){ const p = P3(h.q, h.r); FX.burst(p.x, p.y + 1, p.z, 0xffe0f0, 1.3, 0.4); } await wait(0.3); }
      if(e.why === 'now') await showBanner('🤸 대공중제비!', '나린의 신호에 트램펄린 위 동료들이 모두 날아올랐어요', 0.7); break; }
    case 'orgels': { setOrgels(e.list, e); for(const h of [...(e.born || []), ...(e.wound || [])]){ const p = P3(h.q, h.r); sfx.wind(); FX.burst(p.x + S * 0.46, p.y + 1.2, p.z - S * 0.42, 0xffd040, 1.2, 0.35); }
      if((e.plays || []).length){ sfx.orgel(); for(const h of e.plays){ const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 3.2, 0xffd040, { y: p.y + 0.12 }); FX.shock(p.x, p.z, S * 2, 0xff8ab8, { y: p.y + 0.14 }); FX.pillar(p.x + S * 0.46, p.z - S * 0.42, 0.35, 3.5, 0xffe8a0, { dur: 0.6 }); }
        for(const pu of e.pulls || []){ const b = P3(pu.to.q, pu.to.r); FX.burst(b.x, b.y + 0.9, b.z, 0xd88aff, 1.6, 0.45); } for(const h of e.cheers || []){ const p = P3(h.q, h.r); FX.burst(p.x, p.y + 1, p.z, 0xffe070, 1.3, 0.4); } await wait(0.45); }
      if(e.why === 'now') await showBanner('🎶 마지막 합주!', '가온의 지휘에 맞춰 오르골이 모두 노래해요', 0.7); break; }
    case 'knolls': { setKnolls(e.list, e); for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.breath(); FX.pillar(p.x, p.z, 0.4, 2.5, 0xc8ff7a, { dur: 0.5 }); FX.burst(p.x, p.y + 0.5, p.z, 0x9a8a6a, 1.4, 0.4); }
      if(e.why){ sfx.breath(); E.shake = Math.max(E.shake, 0.2); for(const h of e.list || []){ if(!h.up) continue; const p = P3(h.q, h.r); FX.burst(p.x + S * 0.48, p.y + 0.4, p.z - S * 0.42, 0xa08a62, 1.6, 0.45); FX.shock(p.x, p.z, S * 0.9, 0xc8ff7a, { y: p.y + 0.1 }); } }
      if((e.tosses || []).length){ for(const h of e.tosses){ const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 1.3, 0xc8ff7a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 1, p.z, 0x9a8a6a, 2, 0.5); FX.burst(p.x, p.y + 1.4, p.z, 0xfff4b0, 1.5, 0.4); } sfx.heavy(); await wait(0.4); }
      for(const h of e.rises || []){ const p = P3(h.q, h.r); FX.burst(p.x, p.y + 1, p.z, 0xffe070, 1.3, 0.4); }
      if(e.why === 'now') await showBanner('🌬️ 거인의 큰 숨!', '솔뫼가 거인을 살짝 깨워 숨 돌기가 모두 뒤집혔어요', 0.7); break; }
    case 'falls': { setFalls(e.list, e); for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.spray(); FX.pillar(p.x, p.z, 0.4, 3, 0x8ad8ff, { dur: 0.5 }); FX.burst(p.x, p.y + 0.8, p.z, 0xe8f8ff, 1.4, 0.4); }
      if((e.pushes || []).length){ sfx.spray(); for(const pu of e.pushes){ const c = P3(pu.c.q, pu.c.r), b = P3(pu.to.q, pu.to.r); FX.shock(c.x, c.z, S * 1.6, 0xd8f4ff, { y: c.y + 0.12 }); FX.burst(b.x, b.y + 0.8, b.z, 0x8ad8ff, 1.8, 0.45); } await wait(0.35); }
      for(const h of e.heals || []){ const p = P3(h.q, h.r); FX.burst(p.x, p.y + 1, p.z, 0xb8ffd8, 1.3, 0.4); }
      if(e.why === 'now') await showBanner('⛲ 솟구치는 폭포!', '여울의 폭포가 곁의 적을 두 칸씩 밀어냈어요', 0.7); break; }
    case 'belts': { setBelts(e.list, e); if((e.born || []).length){ sfx.belt(); for(const h of e.born){ const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 1.1, 0xffd890, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xfff0b0, 1.3, 0.4); } }
      if((e.moves || []).length){ sfx.belt(); for(const m of e.moves){ const a = P3(m.from.q, m.from.r); FX.burst(a.x, a.y + 0.3, a.z, 0xc8a870, 1.2, 0.4); } await wait(0.25); }
      if((e.hits || []).length){ for(const h of e.hits){ const p = P3(h.q, h.r); if(h.side === 'enemy'){ FX.burst(p.x, p.y + 0.8, p.z, 0xffc860, 1.8, 0.45); FX.shock(p.x, p.z, S * 1.1, 0xffc860, { y: p.y + 0.12 }); } else FX.burst(p.x, p.y + 0.9, p.z, 0xb8a8ff, 1.4, 0.4); } await wait(0.3); }
      if(e.why === 'now') await showBanner('🚂 은하 밤기차!', '은하의 화물칸이 두 칸씩 달렸어요', 0.7); break; }
    case 'corals': { setCorals(e.list, e); for(const h of e.born || []){ const p = P3(h.q, h.r); sfx.coral(); FX.shock(p.x, p.z, S * 1.1, 0xff9a8a, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.8, p.z, 0xffd0c0, 1.4, 0.4); }
      if((e.pulls || []).length){ sfx.coral(); const pr = []; for(const pl of e.pulls){ const c = P3(pl.c.q, pl.c.r), b = P3(pl.from.q, pl.from.r); const pts = []; for(let i = 0; i <= 12; i++){ const k = i / 12; pts.push(new THREE.Vector3(c.x + (b.x - c.x) * k, c.y + 1.62 + (b.y + 0.7 - c.y - 1.62) * k + Math.sin(k * Math.PI) * 0.5, c.z + (b.z - c.z) * k)); }
          const ln = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.05, 5), new THREE.MeshBasicMaterial({ color: 0xffd0b0, transparent: true, opacity: 0.9, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false })); E.scene.add(ln);
          pr.push(tween(0.5, k => { ln.material.opacity = 0.9 * (1 - k); if(k >= 1){ E.scene.remove(ln); ln.geometry.dispose(); } })); const t2 = P3(pl.to.q, pl.to.r); FX.burst(t2.x, t2.y + 0.6, t2.z, 0xffb8a0, 1.2, 0.35); }
        await Promise.all(pr); }
      if((e.hits || []).length){ for(const h of e.hits){ const p = P3(h.q, h.r); if(h.side === 'enemy'){ FX.burst(p.x, p.y + 0.8, p.z, 0xff8a7a, 1.8, 0.45); FX.shock(p.x, p.z, S * 1.1, 0xff9a8a, { y: p.y + 0.12 }); } else FX.shock(p.x, p.z, S * 0.9, 0x8af0ff, { y: p.y + 0.12 }); } await wait(0.3); }
      if(e.why === 'now') await showBanner('🌊 등불 밀물!', '물빛의 산호 등불이 적을 한꺼번에 끌어왔어요', 0.7); break; }
    case 'dials': { setDials(e.list, e); if((e.born || []).length || e.turned) sfx.dial(); for(const h of e.born || []){ const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 1.1, 0xffd060, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0xfff0a0, 1.4, 0.4); }
      if((e.hits || []).length){ sfx.dial(); for(const h of e.hits){ const p = P3(h.q, h.r); if(h.side === 'enemy'){ FX.burst(p.x, p.y + 0.8, p.z, 0x6a5a8a, 1.8, 0.45); FX.shock(p.x, p.z, S * 1.1, 0x4a4060, { y: p.y + 0.12 }); } else FX.burst(p.x, p.y + 0.8, p.z, 0xffe080, 1.5, 0.4); } await wait(0.35); if(e.why === 'now') await showBanner('🕰️ 정오!', '하루가 해시계 그림자를 앞뒤로 드리웠어요', 0.7); } break; }
    case 'pools': { setPools(e.list, e.born); sfx.lake(); for(const h of e.born || []){ const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 1.1, 0xd8f0ff, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 0.6, p.z, 0x8ad8ff, 1.4, 0.4); } break; }
    case 'lakeWarn': { setLakeWarn(e.plans); if(e.plans.length){ sfx.lake(); await showBanner('🪞 호수에 물그림자가 비쳐요', '다음 라운드에 물그림자가 내리쳐요! 금빛은 아군, 푸른빛은 적의 물그림자예요', 1.0); } break; }
    case 'lakeStrike': { if(e.why !== 'now') setLakeWarn(null); sfx.lakestrike(); screenFlash('#e0f4ff', 0.3, 0.35); const pr = [];
      for(const p of e.plans){ const to = P3(p.to.q, p.to.r); const col = p.side === 'ally' ? 0xffe08a : 0x6ab8ff; const bl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.8, 0.05), new THREE.MeshBasicMaterial({ color: col, transparent: true, toneMapped: false })); bl.position.set(to.x, to.y + 5, to.z); E.scene.add(bl);
        pr.push(tween(0.3, k => { bl.position.y = to.y + 5 - k * k * 4; if(k >= 1){ E.scene.remove(bl); bl.geometry.dispose(); FX.shock(to.x, to.z, S * 2.4, col, { y: to.y + 0.14, dur: 0.5 }); FX.pillar(to.x, to.z, 0.4, 4, col, { dur: 0.45 }); for(const h of p.hexes){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.6, q.z, col, 1.2, 0.35); } } })); }
      await Promise.all(pr); E.shake = Math.max(E.shake, 0.4); await wait(0.2); await showBanner('🗡️ 물그림자!', e.why === 'now' ? '하람의 달빛 호수가 물그림자를 깨웠어요' : '거꾸로 비친 그림자가 내리쳤어요', 0.7); break; }
    case 'lamps': { setDreamLamps(e.list); if((e.took || []).length) sfx.lamp(); for(const h of e.took || []){ const p = P3(h.q, h.r); const l = e.list.find(x => x.q === h.q && x.r === h.r); const col = l && l.own === 'ally' ? 0xffd27a : 0xb88aff; FX.shock(p.x, p.z, S * 1.0, col, { y: p.y + 0.12 }); FX.burst(p.x + S * 0.4, p.y + 1.3, p.z - S * 0.3, col, 1.6, 0.4); } break; }
    case 'dreamWarn': { setDreamWarnZ(e.zones); sfx.page(); await showBanner('🏮 꿈 등불이 일렁여요', '다음 라운드에 꿈 물결! 금빛은 아군 등불, 보랏빛은 적 등불의 물결이에요', 1.0); break; }
    case 'dreamTide': { setDreamWarnZ(null); sfx.dreamtide(); screenFlash('#f0e0ff', 0.3, 0.4); for(const z of e.zones){ const p = P3(z.q, z.r); const col = z.own === 'ally' ? 0xffd27a : 0xb88aff; FX.shock(p.x, p.z, S * 2.2, col, { y: p.y + 0.15, dur: 0.6 }); FX.shock(p.x, p.z, S * 3.6, col, { y: p.y + 0.12, dur: 0.8 }); for(const [i, h] of z.hexes.entries()) if(i % 3 === 0){ const q = P3(h.q, h.r); FX.burst(q.x, q.y + 0.8, q.z, col, 1.3, 0.4); } } await wait(0.35); await showBanner('🌙 꿈 물결!', e.why === 'now' ? '도란이 꿈 등불마다 물결을 퍼뜨려요' : '등불 빛이 물결처럼 퍼졌어요', 0.7); break; }
    case 'scopes': { setScopes(e.list, e.born); sfx.scope(); for(const h of e.born || []){ const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.9, 0xffd870, { y: p.y + 0.12 }); FX.burst(p.x, p.y + 1, p.z, 0xfff0b0, 1.4, 0.35); } break; }
    case 'meteorWarn': { setMeteorWarn(e.plans); sfx.page(); await showBanner('🔭 망원경이 하늘을 겨눠요', '다음 라운드에 유성이 떨어져요! 금빛은 아군이 겨눈 곳, 붉은빛은 적이 겨눈 곳이에요', 1.0); break; }
    case 'meteors': { setMeteorWarn(null); await meteorShower(e.plans); await showBanner('🌠 유성우!', e.why === 'now' ? '미리내가 유성우를 불러 내렸어요' : '겨눈 자리에 유성이 떨어졌어요', 0.7); break; }
    case 'ice': { setIce(e.list); if((e.cracked || []).length) sfx.crack(); for(const h of e.cracked || []){ const p = P3(h.q, h.r); FX.shards(p.x, p.y + 0.3, p.z, 0xd8f4ff, 5, 0.4); } for(const h of e.broke || []){ const p = P3(h.q, h.r); sfx.plunge(); FX.shards(p.x, p.y + 0.4, p.z, 0xeef8ff, 12, 0.7); FX.burst(p.x, p.y + 0.6, p.z, 0x9fe8ff, 1.8, 0.4); FX.shock(p.x, p.z, S * 1.1, 0xbfeaff, { y: p.y + 0.1 }); E.shake = Math.max(E.shake, 0.3); } for(const h of e.born || []){ const p = P3(h.q, h.r); FX.shock(p.x, p.z, S * 0.9, 0xbfeaff, { y: p.y + 0.12 }); FX.shards(p.x, p.y + 0.3, p.z, 0xffffff, 6, 0.4); } if(e.broke && e.broke.length) await wait(0.25); break; }
    case 'auroraWarn': { setAuroraWarn(e.hexes); sfx.page(); await showBanner('🌌 하늘의 오로라가 일렁여요', '다음 라운드에 오로라가 내려와요! 얇은 얼음 위 적은 얼음이 깨져 빠지고, 아군은 회복+별빛', 1.0); break; }
    case 'aurora': { setAuroraWarn(null); sfx.aurora(); screenFlash('#c8ffe8', 0.4, 0.4); for(const [i, h] of e.hexes.entries()){ const p = P3(h.q, h.r); FX.pillar(p.x, p.z, 0.45, 6, i % 2 ? 0xb08cff : 0x5affb0, { dur: 0.7 }); } E.shake = Math.max(E.shake, 0.2); await wait(0.3); await showBanner('🌌 오로라 강림!', e.why === 'now' ? '한빛이 하늘의 오로라를 끌어내려요' : '빛의 장막이 얇은 얼음 위로 내려왔어요', 0.8); break; }
    case 'glare': { setGlareWarn(null); sfx.glare(); screenFlash('#fffbe0', 0.5, 0.35); for(const m of e.mirages || []){ const p = P3(m.q, m.r); FX.pillar(p.x, p.z, 0.5, 5, 0xfff4c0, { dur: 0.6 }); FX.shock(p.x, p.z, S * 2.1, 0xfff0a0, { y: p.y + 0.2, dur: 0.5 }); } for(const [i, h] of e.hexes.entries()) if(i % 2 === 0){ const p = P3(h.q, h.r); FX.burst(p.x, p.y + 1.2, p.z, 0xffffff, 1.6, 0.4); } E.shake = Math.max(E.shake, 0.25); await showBanner('☀️ 한낮의 눈부심!', e.why === 'now' ? '다온이 사막의 햇빛을 한꺼번에 튕겨 내요' : '유리에 튕긴 햇빛이 적의 눈을 멀게 했어요', 0.8); break; }
    case 'stalls': { setStalls(e.list, e.born); for(const h of e.born || []){ const p = P3(h.q, h.r); FX.burst(p.x, p.y + 1.4, p.z, 0xff8a3a, 1.4, 0.35); } break; }
    case 'lanterns': { for(const id of e.carriers){ const w = views.get(id); if(!w || w._lan) continue; w._lan = true; addCarryLantern(w.ch.obj, () => { const ok = w.u.alive && w.u.lantern; if(!ok) w._lan = false; return ok; }); } break; }
    case 'festWarn': { setFestWarn(e.plans); sfx.page(); await showBanner('🏮 풍등을 띄울 준비', '다음 라운드에 등불을 든 이들이 풍등을 띄워요! 주황 칸은 적에게, 빨간 칸은 아군에게 불꽃이 떨어져요', 1.0); break; }
    case 'fest': { setFestWarn(null); sfx.firework(); const fl = e.plans.map(pl => { const a = P3(pl.from.q, pl.from.r); const ps = pl.hexes.map(h => P3(h.q, h.r)); const c = ps.reduce((s2, p) => s2.add(p), new THREE.Vector3()).multiplyScalar(1 / ps.length); const m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: pl.side === 'ally' ? 0xff7a3a : 0xff3a5a, toneMapped: false })); m.scale.y = 1.3; m.position.copy(a); E.scene.add(m); FX.burst(a.x, a.y + 1.5, a.z, 0xffb060, 1.2, 0.3); return { m, a, c }; });
      await tween(0.75, k => { for(const f of fl){ f.m.position.set(f.a.x + (f.c.x - f.a.x) * k, f.a.y + 1.6 + Math.sin(k * Math.PI) * 4.5 + (f.c.y - f.a.y) * k + (k > 0.8 ? -(k - 0.8) * 4 : 0), f.a.z + (f.c.z - f.a.z) * k); f.m.rotation.z = Math.sin(k * 12) * 0.2; } });
      for(const f of fl){ E.scene.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose(); } E.shake = Math.max(E.shake, 0.3);
      for(const pl of e.plans){ const ps = pl.hexes.map(h => P3(h.q, h.r)); const c = ps.reduce((s2, p) => s2.add(p), new THREE.Vector3()).multiplyScalar(1 / ps.length); const cols = pl.side === 'ally' ? [0xff6a3a, 0xffd060, 0xff8ab0, 0x8ad8ff] : [0xff3a5a, 0xffa040];
        cols.forEach((col, i) => FX.burst(c.x + (i - 1.5) * 0.5, c.y + 3 + (i % 2) * 0.6, c.z, col, 2.4, 0.6)); FX.shock(c.x, c.z, S * 1.8, cols[0], { y: c.y + 0.15 }); for(const p of ps.filter((_, i) => i % 2 === 0)) FX.shards(p.x, p.y + 0.4, p.z, cols[1], 4, 0.5); }
      screenFlash('#ffd0a0', 0.25, 0.3); await showBanner('🎆 풍등 불꽃!', e.why === 'now' ? '초롱이 모두에게 등불을 나눠 띄워요' : '풍등이 하늘에서 불꽃으로 터졌어요', 0.8); break; }
    case 'echoes': { setEchoes(e.list, e.born); sfx.echo(); for(const h of e.born || []){ const p = P3(h.q, h.r); FX.burst(p.x, p.y + 0.4, p.z, 0x8ad8ff, 1.4, 0.35); FX.shock(p.x, p.z, S * 0.9, 0x8ad8ff, { y: p.y + 0.1 }); } break; }
    case 'echo': { sfx.echo(); for(const h of e.hexes){ const p = P3(h.q, h.r); FX.burst(p.x, p.y + 1.6, p.z, 0x8ad8ff, 1.0, 0.3); FX.shock(p.x, p.z, S * 0.7, 0x8ad8ff, { y: p.y + 0.9 }); FX.shock(p.x, p.z, S * 1.1, 0xc8f0ff, { y: p.y + 0.9, dur: 0.6 }); } await wait(0.3); break; }
    case 'songWarn': { setSongWarn(e.hexes); sfx.echo(); await showBanner('🎶 동굴이 숨을 들이켜요', '다음 라운드에 동굴의 노래! 울림돌 곁 적은 묶이고, 아군은 회복+가속', 1.0); break; }
    case 'song': { setSongWarn(null); sfx.song(); E.shake = Math.max(E.shake, 0.3); screenFlash('#bfeaff', 0.3, 0.35); for(const h of e.stones || []){ const p = P3(h.q, h.r); for(let k = 0; k < 3; k++) FX.shock(p.x, p.z, S * (1.2 + k * 0.9), k % 2 ? 0xc8f0ff : 0x8ad8ff, { y: p.y + 0.3 + k * 0.25, dur: 0.6 + k * 0.15 }); FX.pillar(p.x, p.z, 0.4, 3.4, 0x8ad8ff, { dur: 0.7 }); } for(const [i, h] of e.hexes.entries()) if(i % 2 === 0){ const p = P3(h.q, h.r); FX.burst(p.x, p.y + 1.4, p.z, 0xc8f0ff, 1.4, 0.45); } await showBanner('🎶 동굴의 노래!', e.why === 'now' ? '소리가 류트 한 줄로 동굴 전체를 울려요' : '울림돌 곁 적이 노래에 묶였어요', 0.8); break; }
    case 'harvest': { setHarvestWarn(false); sfx.harvest(); E.shake = Math.max(E.shake, 0.35); screenFlash('#fff0a0', 0.3, 0.3); for(const [i, h] of e.hexes.entries()){ const p = P3(h.q, h.r); FX.pillar(p.x, p.z, 0.45, 3.2, 0xffe070, { dur: 0.7 }); FX.shards(p.x, p.y + 0.6, p.z, 0xfff4b0, 4, 0.6); if(i % 2 === 0){ FX.burst(p.x, p.y + 2.2, p.z, 0xffe070, 2.2, 0.5); FX.shock(p.x, p.z, S * 0.9, 0x9ae87a, { y: p.y + 0.1 }); } } if(e.hexes.length) pageFlurry(E.boardCenter.x, 3, E.boardCenter.z, 18, 0xffe070, null, 1.2); await showBanner('🌾 별 수확!', e.why === 'now' ? '보미가 들판의 별을 한꺼번에 거둬요' : '덩굴 위 적이 별빛에 묶였어요', 0.8); break; }
    case 'tollWarn': { setTollMarks(e.marks); sfx.toll(); if(E.keepBell) E.shake = Math.max(E.shake, 0.15); await showBanner('🔔 성의 종이 곧 울려요', '모래시계 자리로 모두 되감겨요! 적은 멀리 끌어내고, 지킬 자리는 석상 위에서', 1.0); break; }
    case 'rewind': { setTollMarks(null); const toll = e.why === 'toll'; if(toll){ sfx.toll(); screenFlash('#f4e0a8', 0.35, 0.35); E.shake = Math.max(E.shake, 0.4); rewindClock(); }
      for(const m of e.moves){ const mv = views.get(m.uid); if(!mv) continue; FX.ghost(mv.ch.obj, mv.u.side === 'ally' ? 0xffe0a0 : 0xffa090, 1.2); const a = P3(m.from.q, m.from.r), b = P3(m.to.q, m.to.r); FX.bolt([a.clone().setY(a.y + 1), b.clone().setY(b.y + 1)], 0xe8c060, 0.35); FX.shards(a.x, a.y + 1, a.z, 0xf4e0a8, 6, 0.6); FX.shock(b.x, b.z, S * 1.2, mv.u.side === 'ally' ? 0xffe0a0 : 0xff9a8a, { y: b.y + 0.1, dur: 0.6 }); FX.pillar(b.x, b.z, 0.5, 2.5, 0xffe0a0, { dur: 0.5 }); }
      for(const uid of e.held || []){ const hv = views.get(uid); if(hv){ const p = hv.ch.obj.position; FX.shock(p.x, p.z, S * 1.2, 0xe8c060, { y: p.y + 0.1 }); FX.burst(p.x, p.y + 1.6, p.z, 0xffe8a0, 1.6, 0.3); } }
      if(toll) await showBanner('⏪ 시간 역류!', e.moves.length ? `${e.moves.length}명이 종소리에 되감겼어요` : '아무도 되감기지 않았어요', 0.8); else await wait(0.2); break; }
    case 'trainWarn': { setTrainWarn(e.hexes); sfx.whistle(); await showBanner('🚨 경적이 울려요', '다음 라운드에 얼음 기차가 깜박이는 선로를 지나가요. 적은 선로로 밀어 넣고, 아군은 곁으로 비켜서세요!', 1.0); break; }
    case 'train': { setTrainWarn(null); await runTrain(e.hexes, e.dir, e.why === 'now'); break; }
    case 'craneWarn': { setCraneWarn(true); sfx.page(); await showBanner('🍃 바람이 일어요', '다음 라운드에 큰 바람! 종이학 위의 모두가 짝 칸과 자리를 바꿔요. 적을 끌어올 자리를 노리세요', 1.0); break; }
    case 'moonWarn': { setMoonWarn(true); sfx.bloom(); await showBanner('🌕 보름달이 떠올라요', '다음 라운드에 달꽃이 피어요. 아군은 꽃 위로, 꽃 위 적은 밀어내거나 쓰러뜨리세요!', 1.0); break; }
    case 'forgeWarn': { setForgeWarn(true); sfx.anvil(); await showBanner('🔥 모루가 벌겋게 달아올라요', '다음 라운드에 열기 3 모루가 터져요. 적을 모루 곁에 묶어 두거나, 아군이 먼저 밟아 담금질하세요!', 1.0); break; }
    case 'fruitWarn': { setFruitWarn(true); sfx.rustle(); await showBanner('🍃 거꾸로 숲이 흔들려요', '다음 라운드에 열매가 떨어져요. 아군은 열매 밑으로, 적은 열매 밑에 묶어 두세요!', 1.0); break; }
    case 'prismWarn': { setPaintWarn(true); sfx.tick(); await showBanner('🎨 물감이 출렁여요', '다음 라운드에 물감 칸 색이 빨→노→파로 한 칸씩 돌아요', 1.0); break; }
    case 'anchors': { const nl = (e.live || []).length; if(nl > (B._liveN || 0)){ sfx.thread(); for(const L of e.live){ const a = P3(L.a.q, L.a.r), b = P3(L.b.q, L.b.r); const c = L.side === 'ally' ? 0xffd860 : 0xb07aff; FX.pillar(a.x, a.z, 0.5, 3, c, { dur: 0.5 }); FX.pillar(b.x, b.z, 0.5, 3, c, { dur: 0.5 }); for(let i = 1; i < 6; i++) FX.glow(a.x + (b.x - a.x) * i / 6, 2.4, a.z + (b.z - a.z) * i / 6, c, 2.4, 0.5); } } B._liveN = nl; setAnchors(e); if(e.born){ const p = P3(e.born.q, e.born.r); sfx.anchor(); FX.shock(p.x, p.z, S * 1.4, 0xffd860); FX.pillar(p.x, p.z, 0.4, 2.6, 0xfff0c0, { dur: 0.5 }); } break; }
    case 'threads': { sfx.thread(); if(e.by) screenFlash('#fff0c8', 0.4, 0.35); E.shake = Math.max(E.shake || 0, 0.25);
      for(const L of e.lines){ const c = L.side === 'ally' ? 0xffd860 : 0xb07aff; const a = P3(L.a.q, L.a.r), b = P3(L.b.q, L.b.r); for(let i = 0; i <= 6; i++){ const x = a.x + (b.x - a.x) * i / 6, z = a.z + (b.z - a.z) * i / 6; setTimeout(() => FX.glow(x, 1.6 + Math.random() * 0.4, z, c, 2, 0.35), i * 40); }
        for(const h of L.hexes){ const p = P3(h.q, h.r); FX.pillar(p.x, p.z, 0.35, 2.2, c, { dur: 0.4 }); FX.shards(p.x, 1.2, p.z, c, 6, 0.5); } }
      await wait(0.35); break; }
    case 'gearWarn': { setGears(e.gears, 'warn'); sfx.tick(); await showBanner('⚙️ 톱니바퀴가 감겨요', '다음 라운드에 바퀴 둘레 칸이 화살표 방향으로 한 칸 돌아가요', 1.0); break; }
    case 'gears': { setGears(e.gears, 'turn'); sfx.gear(); E.shake = Math.max(E.shake || 0, 0.15); if(e.by) screenFlash('#e8dcff', 0.3, 0.3);
      const mv = e.moves.map(m => ({ w: views.get(m.uid), a: P3(m.from.q, m.from.r), b: P3(m.to.q, m.to.r) })).filter(m => m.w);
      for(const m of mv){ FX.glow(m.a.x, 1, m.a.z, 0xffd88a, 2, 0.3); FX.shards(m.a.x, 0.5, m.a.z, 0xffc860, 6, 0.5); }
      if(mv.length) await tween(0.55, k => { const kk = k * k * (3 - 2 * k); for(const m of mv){ const o = m.w.ch.obj; o.position.lerpVectors(m.a, m.b, kk); o.position.y += Math.sin(k * Math.PI) * 0.35; o.rotation.y += 0.12; if(Math.random() < 0.25) FX.glow(o.position.x, o.position.y + 0.3, o.position.z, 0xffc870, 0.8, 0.25); } });
      for(const m of mv){ m.w.ch.obj.position.copy(m.b); FX.shock(m.b.x, m.b.z, 1.0, m.w.u.side === 'ally' ? 0xffd88a : 0xb8a0ff); FX.burst(m.b.x, m.b.y + 0.5, m.b.z, 0xffe0a0, 1.6, 0.2); }
      break; }
    case 'books': { setBooks(e.list, e); if(e.took){ const p = hexPos(e.took.q, e.took.r); const y = hexY(e.took.q, e.took.r); sfx.page(); const c = e.took.side === 'ally' ? 0x9fd8ff : 0xc8b8a0; FX.burst(p.x, y + 0.6, p.z, c, 2.2, 0.3); FX.pillar(p.x, p.z, 0.45, 2.2, c, { dur: 0.5 }); FX.shards(p.x, y + 0.5, p.z, 0xfff4d8, 8, 0.8); pageFlurry(p.x, y + 0.4, p.z, 10, e.took.side === 'ally' ? 0xe8f4ff : 0xe8dcc8); }
      if(e.born && !e.shuffle) sfx.page();
      if(e.shuffle){ for(const o of e.old || []){ const p = hexPos(o.q, o.r); pageFlurry(p.x, hexY(o.q, o.r) + 0.5, p.z, 6, 0xfff8e8, null, 1.1); } sfx.page(); setTimeout(() => sfx.page(), 140); await showBanner('📚 책장이 넘어가요!', '펼친 책들이 다른 자리로 날아갔어요 · 먼저 밟아 주문 페이지를 얻으세요', 1.1); } break; }
    case 'emberWarn': { setEmbers(e.hexes); sfx.warn(); sfx.ember(); await showBanner('🔥 하늘이 붉어져요!', '다음 라운드에 주황 칸으로 불씨 비가 떨어져요. 왕좌 기둥·깃발 곁은 그늘이에요', 1.3); break; }
    case 'emberHit': { setEmbers(null); sfx.ember(); for(const h of e.hexes){ const p = hexPos(h.q, h.r); FX.meteor(p.x, p.z, 0.32, 0xff8a3a); } await wait(0.34); E.shake = 0.55; sfx.rockfall(); for(const h of e.hexes){ const p = hexPos(h.q, h.r); const y = hexY(h.q, h.r); FX.burst(p.x, y + 0.5, p.z, 0xffa040, 2.2, 0.3); FX.shock(p.x, p.z, 1.1, 0xff6a2a); FX.scorch(p.x, p.z, 0.7, 2.2); } screenFlash('#ffb070', 0.3, 0.35); await showBanner('🔥 불씨 비!', '그늘 밖 주황 칸에 불씨가 쏟아졌어요', 0.9); break; }
    case 'flags': { setFlags(e.list, e.born); if(e.born){ sfx.flag(); for(const h of e.born){ const p = hexPos(h.q, h.r); const y = hexY(h.q, h.r); FX.pillar(p.x, p.z, 0.5, 2.8, 0xffb060, { dur: 0.6 }); FX.shock(p.x, p.z, 2.2, 0xffd08a); FX.shock(p.x, p.z, S * 2.7, 0x8ad8ff, { dur: 0.7 }); FX.burst(p.x, y + 2.6, p.z, 0xffd08a, 2.6, 0.3); FX.shards(p.x, y + 0.3, p.z, 0xffc070, 10, 0.7); E.shake = Math.max(E.shake || 0, 0.25); } await wait(0.25); } break; }
    case 'dripWarn': { setDrip(e.hexes); sfx.warn(); sfx.rumble(); await showBanner('🪨 천장이 흔들려요!', '다음 라운드에 주황 칸으로 종유석이 떨어져요. 수정 곁은 안전해요', 1.3); break; }
    case 'dripHit': { setDrip(null); E.shake = 0.7; sfx.rockfall(); for(const h of e.hexes){ const p = hexPos(h.q, h.r); const y = hexY(h.q, h.r); FX.burst(p.x, y + 0.5, p.z, 0xc8c0e0, 1.8, 0.3); FX.shock(p.x, p.z, 1.1, 0x9a90b8); } await showBanner('🪨 종유석!', '어둠 속 주황 칸에 바위가 떨어졌어요', 0.9); break; }
    case 'snowWarn': { setSnow(e.hexes); sfx.warn(); sfx.blizzard(); await showBanner('🌨️ 눈보라가 몰려와요!', '다음 라운드에 파란 두 줄로 눈보라가 몰아쳐요', 1.3); break; }
    case 'snowHit': { setSnow(null); E.shake = 0.5; sfx.blizzard(); sfx.freeze(); E.blizz = 2; for(const h of e.hexes){ const p = hexPos(h.q, h.r); if(Math.random() < 0.5) FX.burst(p.x, hexY(h.q, h.r) + 0.6, p.z, 0xffffff, 1.8, 0.35); } await showBanner('🌨️ 눈보라!', '파란 줄에 선 모두가 얼어붙는 바람을 맞았어요', 0.9); E.blizz = 0; break; }
    case 'stars': { setStars(e.list, e.born, e.moves); if(e.shift){ sfx.spawn(); await showBanner('✨ 별자리 이동!', '별빛 칸이 자리를 옮겼어요. 먼저 차지하세요!', 1.3); } else { sfx.heavy ? sfx.heavy() : 0; } break; }
    case 'fall': { const o = v.ch.obj; const p0 = o.position.clone(); sfx.fall();
      const dir = e.d >= 0 ? new THREE.Vector3(Math.cos(-e.d * Math.PI / 3), 0, Math.sin(-e.d * Math.PI / 3)) : new THREE.Vector3(0, 0, 0);
      const out = p0.clone().addScaledVector(dir, 1.25); const r0 = o.rotation.x;
      await tween(0.32, k => { o.position.lerpVectors(p0, out, Math.min(1, k * 1.4)); o.position.y = p0.y + Math.sin(Math.min(1, k * 1.4) * Math.PI * 0.5) * 0.4 - k * k * 3.6; o.rotation.x = r0 + k * 1.2; });
      FX.burst(out.x, p0.y - 2.6, out.z, 0xffffff, 3.2, 0.45); FX.glow(out.x, p0.y - 2.4, out.z, 0xdff2ff, 3.5, 0.5); E.shake = 0.35; sfx.heavy();
      await wait(0.12);
      const lo = o.position.clone();
      await tween(0.42, k => { o.position.lerpVectors(lo, p0, k); o.position.y = lo.y + (p0.y - lo.y) * k + Math.sin(k * Math.PI) * 1.4; o.rotation.x = r0 + 1.2 * (1 - k); if(Math.random() < 0.5) FX.glow(o.position.x, o.position.y + 0.6, o.position.z, 0xbfe8ff, 0.8, 0.35); });
      o.position.copy(p0); o.rotation.x = r0; FX.shock(p0.x, p0.z, S * 1.4, 0xdff2ff); break; }
    case 'mirrorWarn': { setMirrorWarn(e.pairs); sfx.warn(); sfx.mirror(); await showBanner('🪞 거울이 일렁여요!', e.pairs.length ? '다음 라운드에 거울 칸 위 모두가 보라 칸(반대편 거울 자리)으로 옮겨져요' : '다음 라운드, 거울 칸 위에 선 이는 반대편으로 옮겨져요', 1.3); break; }
    case 'mirrorFlip': { setMirrorWarn(null); sfx.mirror(); E.shake = 0.2;
      const mv = e.moves.map(m => ({ w: views.get(m.uid), a: P3(m.from.q, m.from.r), b: P3(m.to.q, m.to.r) })).filter(m => m.w);
      for(const m of mv){ FX.glow(m.a.x, 1, m.a.z, 0xc8b8ff, 2.8, 0.4); FX.shock(m.a.x, m.a.z, 1.0, 0xd8c8ff); FX.ghost(m.w.ch.obj, m.w.u.side === 'ally' ? 0x8ab0ff : 0xa070ff, 1.6); FX.shards(m.a.x, 0.8, m.a.z, 0xe0d8ff, 8, 0.6); }
      screenFlash('#efe6ff', 0.35, 0.35);
      await tween(0.5, k => { for(const m of mv){ const o = m.w.ch.obj; o.position.lerpVectors(m.a, m.b, k); o.position.y += Math.sin(k * Math.PI) * 1.4; o.rotation.y += 0.25; if(Math.random() < 0.4) FX.glow(o.position.x, o.position.y + 0.6, o.position.z, 0xd8c8ff, 0.9, 0.3); } });
      for(const m of mv){ m.w.ch.obj.position.copy(m.b); FX.burst(m.b.x, m.b.y + 0.6, m.b.z, 0xe8dcff, 2.2, 0.3); FX.shock(m.b.x, m.b.z, 1.1, 0xb87aff); }
      if(mv.length) await showBanner('🪞 거울 건너기!', '거울 칸 위에 섰던 이들이 반대편으로 옮겨졌어요', 0.9); break; }
    case 'mirrors': { setMirrors(e.list, e.born); sfx.mirror(); for(const h of e.born || []){ const p = P3(h.q, h.r); FX.glow(p.x, p.y + 0.4, p.z, 0xd8c8ff, 2, 0.4); } break; }
    case 'reflect': { const a = P3(e.from.q, e.from.r, 1.0), b = P3(e.to.q, e.to.r, 1.0); const d = new THREE.Vector3(b.x - a.x, 0, b.z - a.z).normalize();
      FX.shock(a.x, a.z, 1.2, 0xe8dcff); FX.pillar(a.x, a.z, 0.5, 1.6, 0xf0e8ff, { dur: 0.3 }); FX.shards(a.x, a.y, a.z, 0xa890ff, 16, 0.9, d); FX.burst(a.x, a.y, a.z, 0xffffff, 2.4, 0.22);
      screenFlash('#ffffff', 0.6, 0.45); E.shake = Math.max(E.shake || 0, 0.18); sfx.reflect();
      FX.bolt([a, b], 0xe0d0ff, 0.3); await wait(0.1); FX.bolt([a, b], 0xffffff, 0.18); FX.burst(b.x, b.y, b.z, 0xd8c8ff, 2.0, 0.25); const hv = [...views.values()].find(w => w.u.alive && w.u.q === e.to.q && w.u.r === e.to.r); if(hv) flash(hv.ch, 0xe8dcff, 0.8);
      await wait(0.12); break; }
    case 'beamWarn': { setBeamWarn(e.hexes); setBeamAim(e.lights); sfx.warn(); sfx.horn(); await showBanner('🗼 등대가 돌아가요!', '다음 라운드에 주황 줄 위 모두가 빛줄기에 맞고 1칸 밀려요', 1.3); break; }
    case 'beamHit': { setBeamWarn(null); setBeams({ lights: e.lights, lit: e.lit }); sfx.beam(); E.shake = 0.35; for(const h of e.hexes){ const p = hexPos(h.q, h.r); const y = hexY(h.q, h.r); FX.glow(p.x, y + 0.5, p.z, 0xffe08a, 2.4, 0.45); FX.pillar(p.x, p.z, 0.45, 1.2, 0xffe8a0, { dur: 0.35 }); const hv = [...views.values()].find(w => w.u.alive && w.u.q === h.q && w.u.r === h.r); if(hv){ const o = hv.ch.obj.position; FX.burst(o.x, o.y + 0.9, o.z, 0xfff0b0, 2.6, 0.35); FX.shock(o.x, o.z, 1.0, 0xffd060); flash(hv.ch, 0xfff0a0, 0.6); } await wait(0.045); } await showBanner('🗼 등대 빛줄기!', '지나간 자리엔 별빛이 남아요 · 아군 피해 +30%', 0.9); break; }
    case 'beams': { setBeams({ lights: e.lights, lit: e.lit }); sfx.cloud(); for(const h of e.trail || []){ const p = hexPos(h.q, h.r); FX.glow(p.x, hexY(h.q, h.r) + 0.4, p.z, 0xffe08a, 1.8, 0.4); } break; }
    case 'splash': { const p = hexPos(e.q, e.r); const y = hexY(e.q, e.r); sfx.splash(); FX.shock(p.x, p.z, 1.3, 0x7fd0ff); FX.burst(p.x, y + 0.5, p.z, 0xdff4ff, 2.0, 0.35); FX.pillar(p.x, p.z, 0.5, 1.6, 0x9fe0ff); E.shake = 0.25; await wait(0.15); break; }
    case 'timeWarn': { setTimeWarn(1); sfx.tick(); await showBanner('⏳ 모래시계가 기울어요!', '다음 라운드에 빠른 시간·느린 시간 칸이 서로 바뀌어요', 1.3); break; }
    case 'times': { setTimes(e.list, true); sfx.flip(); E.shake = 0.2; await showBanner(e.by ? '🔄 모래시계 뒤집기!' : '⏳ 모래시계가 뒤집혔어요!', '금빛 칸은 가속, 푸른 칸은 둔화', 1.0); break; }
    case 'cloudWarn': { setCloudWarn(e.off, e.on); sfx.warn(); sfx.wind(); await showBanner('☁️ 구름이 흔들려요!', '다음 라운드에 빨간 구름은 사라지고, 파란 칸에 새 구름이 생겨요', 1.3); break; }
    case 'clouds': { setClouds(e.list); sfx.cloud(); await showBanner('☁️ 구름 다리가 바뀌었어요!', '사라진 구름 위에 있던 이는 추락했어요', 1.0); break; }
    case 'tide': { if(!e.n) break; sfx.spawn(); await showBanner('🌊 밀물!', '물가 칸이 물웅덩이가 됐어요. 젖은 적에게 번개를!', 1.3); break; }
    case 'phase': { E.shake = 0.7; sfx.roar ? sfx.roar() : sfx.heavy(); const p = v.ch.obj.position; FX.shock(p.x, p.z, 4.5, 0xff3b30, { dur: 0.8 }); FX.pillar(p.x, p.z, 1.2, 6, 0xff5a2a, { dur: 1.0 }); flash(v.ch, 0xff3b30, 1.6); play(v.ch, 'Cheer', { loop: false });
      v.ch.obj.scale.multiplyScalar(1.12); const aura = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.45, 40), new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })); aura.rotation.x = -Math.PI / 2; aura.position.y = 0.08; aura.userData.pulse = true; v.ch.obj.add(aura); E.glints.push(aura);
      await showBanner('🔥 ' + e.name, e.line, 2.4); unflash(v.ch); refreshBar(v.u); break; }
    case 'tele': { setTele(e.hexes, e.color, { wave: !!(v && v.u.data.phase && v.u.data.phase.shape === 'crescent') }); if(e.ends){ setChains({ q: v.u.q, r: v.u.r }, e.ends, e.color); sfx.chain(); } sfx.warn(); const p = v.ch.obj.position; FX.glow(p.x, 1.4, p.z, e.color, 4, 0.8); floatText(v.u, '⚠️ ' + e.name + ' 준비', 'note'); await showBanner('⚠️ ' + e.name, colName(e.color) + ' 칸에서 벗어나세요! 보스의 다음 차례에 떨어져요', 1.6); break; }
    case 'teleHit': { const bv = views.get(e.uid); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'spokes') await clockNeedles(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'crescent') await crescentWave(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'chord') await chordWave(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'sparkle') await fireworkRain(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'cross') await refractBeams(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'curtain') await auroraCurtain(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'comet') await cometFall(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'ripple') await dreamRipple(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'reflect') await castleFlip(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'lure') await wispLure(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'gnomon') await noonNeedle(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'trench') await trenchCrack(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'starsand') await starStampede(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'upstream') await upstreamBurst(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'palm') await palmSlam(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'notes') await discordNotes(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'tentcone') await tentDrop(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'raincloud') await cloudBurst(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'swing') await swingSweep(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'bags') await bagBomb(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'hoard') await dragonFire(e.hexes, true); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'sprinkle') await candyRain(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'swarm') await beeSwarm(null, e.hexes, 0xffa020); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'march') await toyMarch(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'avalanche') await snowSlide(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'pincer') await crabPinch(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'pounce') await tigerPounce(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'woolstorm') await woolStorm(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'crackle') await kilnCrackle(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'whirl') await topWhirl(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'splashring') await carpSplash(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'beatline') await batBeat(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'galeslash') await leafSlash(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'terraceslide') await mudSlide(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'boarcharge') await boarRush(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'downroll') await snowRoll(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'tuskslam') await tuskSlam(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'whisker') await whiskerSweep(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'nightswoop') await nightSwoop(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'hurdle') await hurdleDash(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'clubring') await frostClub(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'yetistomp') await yetiStomp(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'lidslam') await lidSlam(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'tailwhip') await tailWhip(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'ironmaw') await ironMaw(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'beakjab') await beakJab(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'tonguelash') await tongueLash(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'eelcoil') await eelCoil(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'hornsweep') await hornSweep(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'tailcross') await tailCross(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'antlerfork') await antlerFork(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'leafslap') await leafSlap(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'clawrake') await clawRake(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'tuskcharge') await tuskCharge(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'inksplash') await inkSplash(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'shellspin') await shellSpin(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'gatesweep') await gateSweep(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'otterroll') await otterRoll(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'snakestrike') await snakeStrike(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'bulgaering') await bulgaeRing(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'dustswirl') await dustSwirl(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'mistcoil') await mistCoil(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'banditslash') await banditSlash(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'millgrind') await millGrind(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'scarecrowcross') await scarecrowCross(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'donkeykick') await donkeyKick(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'foxpounce') await foxPounce(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'stingtri') await stingRain(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'mothwing') await mothDust(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'fanblast') await fanBlast(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'toadsplash') await toadSplash(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'heatwave') await heatWave(e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'bolt') await skyBolt(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'palette') await paintFlood(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'roots') await rootsRise(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'anvils') await starHammer(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'petals') await petalStorm(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'fan') await fanGust(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'tail') await tailSlam(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'afterimage') await timeSlash(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'scythe') await scytheSweep(bv, e.hexes); if(bv && bv.u.data.phase && bv.u.data.phase.shape === 'express'){ screenFlash('#9fd0ff', 0.4, 0.3); sfx.whistle(); await wait(0.3); await runTrain(e.hexes, bv.u.q < 6 ? 1 : -1, false, true); E.shake = 1.0; sfx.heavy(); }
      clearTele(); pullChains(); E.shake = 0.9; sfx.boom ? sfx.boom() : sfx.heavy(); for(const h of e.hexes){ const p = P3(h.q, h.r, 0.2); FX.pillar(p.x, p.z, 0.7, 3.5, e.color, { dur: 0.55 }); FX.burst(p.x, 0.6, p.z, e.color, 2.2, 0.3); } await wait(0.5); break; }
    case 'chainEnd': break;
    case 'end': break;
  }
}

function sandStorm(d){
  const el = document.createElement('div'); el.className = 'sandstorm d' + d; document.body.appendChild(el); setTimeout(() => el.remove(), 1800);
}
/* ---------- 결과 ---------- */
function showResult(){
  const m = MAPS[mapIdx]; const out = afterBattle(B, mapIdx);
  $('result').hidden = false; $('hud').hidden = true; document.documentElement.classList.remove('nr-hide');
  $('resTitle').textContent = out.win ? (m.boss ? `${m.act}막 돌파!` : '승리') : '패배'; $('result').classList.toggle('lose', !out.win);
  $('resStars').innerHTML = m.stars.map((s, i) => `<div class="rs ${out.stars[i] ? 'on' : ''}" style="--d:${0.35 + i * 0.42}s"><i>★</i><small>${s}</small></div>`).join('');
  out.stars.forEach((on, i) => { if(on) setTimeout(() => { sfx.coin(); if(i === 2) sfx.bless(); }, (0.35 + i * 0.42) * 1000 + 250); });
  // 승리 포즈: 살아남은 영웅들이 환호하고 카메라가 원정대 쪽으로
  if(out.win){ const al = []; for(const v of views.values()) if(v.u.side === 'ally' && v.u.alive){ play(v.ch, 'Cheer'); al.push(v.ch.obj.position); }
    if(al.length){ const c = al.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / al.length); E.camT.set(c.x, 0, c.z); E.camDist *= 0.62; } }
  $('resInfo').innerHTML = `${B.round}라운드 · 최대 연계 ${B.maxChain}단 · 폭발로 쓰러뜨림 ${B.boomKills}${out.win ? ` · <b>점수 ${out.score.toLocaleString('ko-KR')}</b>${out.score > out.best ? ' <em class="newbest">새 기록</em>' : ''}` : ''}`;
  if(!out.win && m.boss && (save.rally || {})[m.id]) $('resInfo').innerHTML += `<div class="rally">💪 재도전 격려 +${save.rally[m.id]} · 다음 도전에서 아군 공격 +${2 * save.rally[m.id]} · 방어 +${save.rally[m.id]} · 체력 +${8 * save.rally[m.id]}</div>`;
  const HN = id => HEROES.find(h => h.id === id);
  $('resXp').innerHTML = out.xp.filter(x => x.went).map(x => { const h = HN(x.id); return `<div class="rx ${x.lv > x.lv0 ? 'up' : ''}"><span>${porImg(h.id)}</span><b>${h.name}</b><small>+${x.gain} 경험치</small>${x.lv > x.lv0 ? `<em>Lv ${x.lv0} → ${x.lv}</em>` : `<i>Lv ${x.lv}</i>`}${x.skill ? `<strong>새 기술 ${SKILLS[x.skill].icon} ${SKILLS[x.skill].name}</strong>` : x.capped ? '<strong class="cap">최고 레벨 · 원정대에서 승급</strong>' : ''}</div>`; }).join('');
  const bench = out.xp.filter(x => !x.went && x.skill); bench.forEach(x => mtoast(`${HN(x.id).name}이(가) 새 기술 ${SKILLS[x.skill].name}을 배웠어요`));
  $('resLoot').innerHTML = out.win ? `<div class="rl-h"><b>전리품</b><span>💠 +${out.ash} · 🔶 +${out.stone}</span></div><div class="rl">${out.loot.map((it, k) => { const T = TIERS[it.tier]; return `<div class="loot t${it.tier} ${it.ex ? 'ex' : ''}" style="--t:${T.color};--d:${k * 0.25}s">${icoImg(it)}<small>${T.name}${it.set ? ' · 세트' : ''}${it.ex ? ' · 전용' : ''}</small><b>${itemName(it)}</b><i>${itemLines(it).slice(0, 2).join(' · ')}</i></div>`; }).join('')}</div>${out.join ? `<div class="join">${HN(out.join).icon} <b>${HN(out.join).name}</b>이(가) 원정대에 합류했어요!</div>` : ''}` : '<p class="lose-tip">💡 원정대 화면에서 장비를 바꾸고, 레벨을 올려 다시 도전해 보세요. 진 전투도 경험치를 조금 받아요.</p>';
  $('resNext').hidden = !(out.win && mapIdx < MAPS.length - 1);
  $('rankSubmit').innerHTML = '';
  if(out.win && window.GameRank) GameRank.renderSubmit($('rankSubmit'), { entries: rankEntries(m, out), label: `점수 ${out.score.toLocaleString('ko-KR')}` });
  out.ach.forEach((a, k) => setTimeout(() => achToast(a), 900 + k * 700));
  if(out.loot.some(it => it.tier >= 3)) setTimeout(() => sfx.legend && sfx.legend(), 700);
  out.win ? sfx.clear() : sfx.lose(); playMusic(3);
}
$('resRetry').onclick = () => startBattle(mapIdx);
$('resNext').onclick = () => startBattle(mapIdx + 1);
$('resParty').onclick = () => { openWorld(out_next()); };
$('resGear').onclick = () => openTeam();
const out_next = () => Math.min(mapIdx + ((save.stars[MAPS[mapIdx].id] || [])[0] ? 1 : 0), MAPS.length - 1);
$('quit').onclick = () => { if(confirmQuit()) { endPlayerTurn(); B.over = 'lose'; } };
function confirmQuit(){ return true; }

// 녹화·점검용
window.__ct = { get B(){ return B; }, get cur(){ return curU; }, onTapHex, save, persist, openWorld, openTeam, startBattle, auto(v){ REC_AUTO = v; }, onTap, pressSkill, views, E, play: ev => play_(ev) };
boot();
