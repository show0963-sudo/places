// 세계 지도: 막마다 3D 지형(강·길·숲·산·마을·성)을 만들고, 전장은 깃발 거점으로 보여요
import { E, THREE, ACT, Batch, rng } from './engine.js';

const WS = 0.62;               // 지도 칸 크기(전투 칸보다 작게)
const CW = 2 * WS, RH = 1.732 * WS;
const COLS = 34, ROWS = 20;
const TOPY = 0.2 * WS;
export const W = { group: null, act: 0, nodes: [], t: 0, sel: -1, ring: null, chev: null, clouds: [] };
const pos = (c, r) => ({ x: (c + (r & 1) * 0.5 - COLS / 2) * CW, z: (r - ROWS / 2) * RH });
const toGrid = (xp, yp) => ({ c: Math.round(xp / 100 * (COLS - 5)) + 2, r: Math.round(yp / 100 * (ROWS - 5)) + 2 });

// 값 잡음(부드러운 무작위): 숲·산 모양에 써요
function noise2(seed){
  const R = rng(seed); const g = []; for(let i = 0; i < 64 * 64; i++) g.push(R());
  const v = (x, y) => g[((y & 63) * 64 + (x & 63))];
  const sm = t => t * t * (3 - 2 * t);
  const n = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi);
    return (v(xi, yi) * (1 - xf) + v(xi + 1, yi) * xf) * (1 - yf) + (v(xi, yi + 1) * (1 - xf) + v(xi + 1, yi + 1) * xf) * yf; };
  return (x, y) => n(x * 0.18, y * 0.18) * 0.65 + n(x * 0.45 + 9, y * 0.45 + 3) * 0.35;
}
function svgPath(d){ // "M0,30 C18,36 22,50 30,58 S40,90 52,92 S70,74 100,80" → 점 목록(지도 % 좌표)
  const nums = d.match(/-?[\d.]+/g).map(Number); const pts = []; for(let i = 0; i < nums.length; i += 2) pts.push([nums[i], nums[i + 1]]); return pts;
}
const pct = (xp, yp) => { const a = pos(2 + xp / 100 * (COLS - 5), 2 + yp / 100 * (ROWS - 5)); return new THREE.Vector3(a.x, 0, a.z); };
function ribbon(points, width, y, color, opts = {}){
  const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.4); const N = Math.max(40, points.length * 24);
  const P = [], I = [], UV = [];
  for(let i = 0; i <= N; i++){
    const t = i / N; const p = curve.getPointAt(t); const tan = curve.getTangentAt(t); const nx = -tan.z, nz = tan.x; const l = Math.hypot(nx, nz) || 1;
    const w = width * (opts.wobble ? 1 + Math.sin(t * 37) * 0.12 : 1);
    const yy = typeof y === 'function' ? y(p) : y;
    P.push(p.x + nx / l * w, yy, p.z + nz / l * w, p.x - nx / l * w, yy, p.z - nz / l * w); UV.push(0, t * N / 6, 1, t * N / 6);
    if(i < N){ const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: opts.rough ?? 0.95, metalness: opts.metal || 0, transparent: !!opts.op, opacity: opts.op || 1, map: opts.map || null }));
  m.receiveShadow = true; m.userData.curve = curve; return m;
}
let _soft = null;
function softTex(){ if(_soft) return _soft; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); _soft = new THREE.CanvasTexture(c); return _soft; }
function dirtTex(){ const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64);
  for(let i = 0; i < 260; i++){ g.fillStyle = `rgba(90,60,30,${Math.random() * 0.18})`; g.fillRect(Math.random() * 64, Math.random() * 64, 2 + Math.random() * 3, 2 + Math.random() * 3); }
  g.fillStyle = 'rgba(80,50,25,.22)'; g.fillRect(0, 0, 6, 64); g.fillRect(58, 0, 6, 64);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; }

/* 막 지도 만들기. maps: 그 막의 전장들 [{x,y,boss,state:'lock'|'open'|'clear'}], art: { river } */
const _blTrunk = new THREE.CylinderGeometry(0.05, 0.08, 0.45, 5); _blTrunk.translate(0, 0.22, 0); const _blTrunkM = new THREE.MeshStandardMaterial({ color: 0x8a5a4a, roughness: 0.9, flatShading: true });
const _blLeaf = new THREE.IcosahedronGeometry(0.26, 0); const _blMs = [0xff9ac0, 0xffc0d8, 0xffffff, 0xff7aa8].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, flatShading: true, emissive: c, emissiveIntensity: 0.12 }));
function blossom(R){ const t = new THREE.Group(); const tr = new THREE.Mesh(_blTrunk, _blTrunkM); tr.castShadow = true; t.add(tr); for(let i = 0; i < 3; i++){ const l = new THREE.Mesh(_blLeaf, _blMs[Math.floor(R() * 4)]); l.position.set((R() - 0.5) * 0.28, 0.5 + R() * 0.2, (R() - 0.5) * 0.28); l.scale.setScalar(0.8 + R() * 0.5); l.castShadow = true; t.add(l); } return t; }
export function buildWorld(act, maps, art){
  hideWorld(true);
  const A = ACT[act] || ACT[1]; const R = rng(act * 97 + 5); const N = noise2(act * 31 + 7);
  const g = new THREE.Group(); const B = new Batch();
  // 노드 칸
  const nodes = maps.map(m => { const gp = toGrid(m.x, m.y); return { ...gp, m }; });
  const nodeKey = new Set(nodes.map(n => n.c + ',' + n.r));
  // 강: 곡선 근처 칸은 물
  const rivPts = svgPath(art.river).map(([x, y]) => pct(x, y));
  const rivCurve = new THREE.CatmullRomCurve3(rivPts, false, 'catmullrom', 0.4); const rivS = rivCurve.getSpacedPoints(160);
  const roadPts = nodes.map(n => { const p = pos(n.c, n.r); return new THREE.Vector3(p.x, 0, p.z); });
  const roadCurve = new THREE.CatmullRomCurve3(roadPts, false, 'catmullrom', 0.35); const roadS = roadCurve.getSpacedPoints(200);
  const near = (S, x, z) => { let d = 1e9; for(const p of S){ const dd = (p.x - x) ** 2 + (p.z - z) ** 2; if(dd < d) d = dd; } return Math.sqrt(d); };
  const tiles = [];
  for(let r = -3; r < ROWS + 3; r++) for(let c = -4; c < COLS + 4; c++){
    const { x, z } = pos(c, r); const edge = c < 0 || r < 0 || c >= COLS || r >= ROWS;
    const dr = near(rivS, x, z), dd = near(roadS, x, z); const n = N(c, r);
    const water = dr < CW * (act === 10 || act === 16 ? 1.55 : 0.9) && !nodeKey.has(c + ',' + r);
    const nodeNear = nodes.some(o => Math.abs(o.c - c) + Math.abs(o.r - r) <= 1);
    let kind = 'grass';
    if(water) kind = 'water';
    else if(edge) kind = n > 0.55 ? 'mount' : 'forest';
    else if(dd > CW * 1.2 && !nodeNear){ if(n > 0.74) kind = 'mount'; else if(n > 0.58) kind = 'forest'; else if(n < 0.3) kind = 'meadow'; }
    if(act === 9 && water) kind = 'sandriver';
    if((act === 12 || act === 20) && water) kind = 'lava';
    if((act === 10 || act === 16) && edge && (r < 0 || r >= ROWS) && !nodeNear) kind = 'water';
    if((act === 8 || act === 14 || act === 17 || act === 24 || act === 35) && (water || edge || (dd > CW * 2.3 && !nodeNear && n < 0.62))) kind = 'void';
    tiles.push({ c, r, x, z, kind, n, dr, dd, edge });
  }
  if(act === 9 && nodes[2]){ // 오아시스: 세 번째 거점 옆 길에서 떨어진 곳에 작은 연못과 야자
    const n = nodes[2]; const cand = tiles.filter(t => !t.edge && t.kind !== 'sandriver' && t.dd > CW * 1.3 && Math.abs(t.c - n.c) + Math.abs(t.r - n.r) <= 4 && Math.abs(t.c - n.c) + Math.abs(t.r - n.r) >= 2).sort((a, b) => b.dd - a.dd);
    const o = cand[0]; if(o){ for(const t of tiles){ const d = Math.abs(t.c - o.c) + Math.abs(t.r - o.r); if(d <= 1) t.kind = 'oasis'; else if(d === 2 && t.kind !== 'sandriver' && R() < 0.7){ t.kind = 'meadow'; t.palm = true; } } W.oasis = o; } }
  const lavaPts = [];
  for(const t of tiles){
    const { x, z } = t; const tint = R() < 0.35 ? A.grass2 : A.grass;
    if(t.kind === 'void') continue;
    if(t.kind === 'sandriver'){ B.add('hex_grass', x, -0.07, z, 0, WS, R() < 0.5 ? 0xc89050 : 0xb88046); if(R() < 0.06) B.add('rock_single_A', x, -0.07 + TOPY, z, R() * 6, WS * 0.6, 0xa07040); continue; }
    if(t.kind === 'lava'){ B.add('hex_grass', x, -0.16, z, 0, WS, 0x2a1c1a); lavaPts.push([x, z]); continue; }
    if(t.kind === 'oasis'){ B.add('hex_water', x, -0.1, z, 0, WS); continue; }
    if(t.kind === 'water'){ B.add('hex_water', x, -0.1, z, 0, WS); if(act < 5 && R() < 0.18) B.add('waterlily_A', x, -0.1, z, R() * 6, WS); continue; }
    const hy = t.kind === 'mount' ? 0.25 : 0; B.add('hex_grass', x, hy - (t.edge ? 0.12 : 0), z, 0, WS, t.edge ? A.outer : tint);
    if(t.kind === 'forest' && act === 23){ const k = R(); if(k < 0.55) B.add(['rock_single_A', 'rock_single_C', 'mountain_B'][Math.floor(R() * 3)], x, TOPY, z, R() * 6, WS * (0.7 + R() * 0.4), [0xe8f0f8, 0xd0dce8, 0xb8c8d8][Math.floor(R() * 3)]); else if(k < 0.6) B.add('building_tower_A_blue', x, TOPY, z, Math.floor(R() * 6) * Math.PI / 3, WS * 0.6); }
    else if(t.kind === 'forest' && act === 22){ const k = R(); if(k < 0.55) B.add(k < 0.25 ? 'trees_A_medium' : 'tree_single_A', x, TOPY, z, R() * 6, WS * (0.8 + R() * 0.3), [0xd8603a, 0xe89a4a, 0xc84a3a, 0xe8c070][Math.floor(R() * 4)]); else if(k < 0.62) B.add('windmill_yellow', x, TOPY, z, Math.floor(R() * 6) * Math.PI / 3, WS * 0.6); }
    else if(t.kind === 'forest' && act === 21){ const k = R(); if(k < 0.6) B.add(k < 0.3 ? 'trees_A_medium' : 'tree_single_A', x, TOPY, z, R() * 6, WS * (0.8 + R() * 0.3), [0x4a8a6a, 0x5a9a7a, 0x6a8ac8][Math.floor(R() * 3)]); }
    else if(t.kind === 'forest' && act === 20){ const k = R(); if(k < 0.5) B.add(['rock_single_A', 'rock_single_C', 'rock_single_E', 'mountain_B'][Math.floor(R() * 4)], x, TOPY, z, R() * 6, WS * (0.7 + R() * 0.5), [0x5a4a48, 0x6a5650, 0x4a3c3a][Math.floor(R() * 3)]); else if(k < 0.58) B.add('building_tower_A_red', x, TOPY, z, Math.floor(R() * 6) * Math.PI / 3, WS * 0.6); }
    else if(t.kind === 'forest' && act === 12){ const k = R(); if(k < 0.55) B.add(['rock_single_A', 'rock_single_C', 'rock_single_E', 'mountain_B'][Math.floor(R() * 4)], x, TOPY, z, R() * 6, WS * (0.7 + R() * 0.5), 0x5a5050); else if(k < 0.62) B.add('building_destroyed', x, TOPY, z, Math.floor(R() * 6) * Math.PI / 3, WS * 0.9); }
    else if(t.kind === 'forest' && act === 15){ const k = R(); if(k < 0.25) B.add('building_tower_A_blue', x, TOPY, z, Math.floor(R() * 6) * Math.PI / 3, WS * 0.65); else if(k < 0.6) B.add(['rock_single_A', 'rock_single_C'][Math.floor(R() * 2)], x, TOPY, z, R() * 6, WS * 0.8, 0x6a6a88); else if(k < 0.75) B.add('tree_single_A', x, TOPY, z, R() * 6, WS, 0x6a7aa0); }
    else if(t.kind === 'forest' && act === 18){ const k = R(); if(k < 0.5) B.add(['rock_single_A', 'rock_single_C', 'mountain_B'][Math.floor(R() * 3)], x, TOPY, z, R() * 6, WS * (0.7 + R() * 0.5), [0xd0805a, 0xe0a070, 0xc86a50][Math.floor(R() * 3)]); else if(k < 0.6) B.add('windmill_yellow', x, TOPY, z, Math.floor(R() * 6) * Math.PI / 3, WS * 0.7); }
    else if(t.kind === 'forest' && act === 17){ const k = R(); if(k < 0.55){ const tr = blossom(R); tr.position.set(x + (R() - 0.5) * 0.3, TOPY, z + (R() - 0.5) * 0.3); tr.scale.setScalar(WS * (0.8 + R() * 0.4)); g.add(tr); } else if(k < 0.62) B.add('windmill_yellow', x, TOPY, z, Math.floor(R() * 6) * Math.PI / 3, WS * 0.7); }
    else if(t.kind === 'forest' && act === 14){ const k = R(); if(k < 0.3) B.add('building_tower_A_blue', x, TOPY, z, Math.floor(R() * 6) * Math.PI / 3, WS * 0.7); else if(k < 0.6) B.add('tree_single_A', x, TOPY, z, R() * 6, WS, 0x8ab890); }
    else if(t.kind === 'forest' && act === 9){ const k = R(); if(k < 0.35) B.add(k < 0.15 ? 'hill_single_A' : 'rock_single_C', x, TOPY, z, R() * 6, WS * (0.8 + R() * 0.4), 0xd8a868); else if(k < 0.45) B.add('tree_single_A', x, TOPY, z, R() * 6, WS, 0x7a9a40); }
    else if(t.kind === 'forest'){ const k = R(); B.add(k < 0.4 ? 'trees_A_large' : k < 0.75 ? 'trees_B_large' : 'trees_A_medium', x, TOPY, z, R() * 6, WS * (0.9 + R() * 0.3), A.tree || A.grass); }
    else if(t.kind === 'mount'){ const k = R(); B.add(k < 0.35 ? 'mountain_A_grass_trees' : k < 0.6 ? 'mountain_C_grass' : k < 0.8 ? 'mountain_B' : 'hills_A_trees', x, hy + TOPY * 0.5, z, R() * 6, WS * (0.95 + R() * 0.35), A.tree || A.grass); }
    else if(t.palm){ B.add('tree_single_A', x + (R() - 0.5) * 0.3, TOPY, z, R() * 6, WS * 1.2, 0x6aa040); }
    else if(t.kind === 'meadow' && R() < 0.25){ B.add(R() < 0.5 ? 'tree_single_A' : 'tree_single_B', x + (R() - 0.5) * 0.4, TOPY, z, R() * 6, WS, A.tree || A.grass); }
    else if(t.kind === 'grass' && !t.edge && t.dd > CW * 0.8 && R() < 0.06){ B.add(['rock_single_A', 'rock_single_C', 'tree_single_A'][Math.floor(R() * 3)], x, TOPY, z, R() * 6, WS, A.tree || A.grass); }
  }
  // 마을·진지·성: 거점 옆에
  // 마을·진지·성: 거점 둘레 2칸 안에 작은 마을을 지어요 (막마다 분위기 다르게)
  const houses = [];
  const VIL = {
    1: [['building_home_A_blue', 'building_windmill_yellow', 'building_well_blue', 'building_home_B_red', 'fence_wood_straight', 'sack'], ['tent', 'tent', 'crate_A_big', 'flag_red', 'barrel', 'bucket_arrows', 'target'], ['building_tavern_yellow', 'building_home_B_red', 'building_market_green', 'barrel', 'crate_B_small'], ['building_lumbermill_red', 'resource_lumber', 'building_home_A_blue', 'fence_wood_straight']],
    2: [['tent', 'tent', 'tent', 'crate_A_big', 'sack', 'barrel', 'flag_red'], ['building_destroyed', 'building_market_green', 'sack', 'crate_B_small', 'barrel'], ['building_well_blue', 'tent', 'building_home_B_red', 'sack'], ['building_destroyed', 'building_destroyed', 'rock_single_E', 'bucket_arrows']],
    5: [['building_destroyed', 'building_destroyed', 'rock_single_E', 'barrel'], ['building_lumbermill_red', 'resource_lumber', 'barrel', 'crate_A_big'], ['building_tower_A_red', 'building_destroyed', 'flag_red', 'sack'], ['tent', 'tent', 'building_destroyed', 'bucket_arrows']],
    7: [['building_destroyed', 'rock_single_E', 'barrel', 'crate_A_big'], ['tent', 'tent', 'building_destroyed', 'bucket_arrows'], ['building_tower_A_red', 'building_destroyed', 'rock_single_E', 'sack'], ['building_lumbermill_red', 'resource_lumber', 'crate_B_small', 'barrel']],
    6: [['building_church_red', 'building_tower_A_red', 'fence_stone_straight', 'flag_blue'], ['building_home_A_blue', 'building_well_blue', 'building_windmill_yellow', 'crate_B_small'], ['building_castle_blue', 'building_destroyed', 'rock_single_E', 'sack'], ['tent', 'tent', 'building_home_B_red', 'bucket_arrows']],
    4: [['building_tower_A_red', 'building_church_red', 'fence_stone_straight', 'flag_blue'], ['building_castle_blue', 'building_well_blue', 'crate_B_small'], ['building_destroyed', 'building_tower_A_red', 'rock_single_E', 'barrel'], ['building_church_red', 'building_home_A_blue', 'fence_stone_straight', 'flag_blue']],
    11: [['building_church_red', 'building_well_blue', 'fence_stone_straight', 'flag_blue'], ['building_home_A_blue', 'building_tower_A_red', 'crate_B_small', 'sack'], ['building_castle_blue', 'fence_stone_straight', 'flag_blue', 'barrel'], ['building_home_B_red', 'building_windmill_yellow', 'fence_wood_straight', 'crate_A_big']],
    12: [['building_destroyed', 'fence_stone_straight', 'flag_red', 'barrel'], ['building_castle_blue', 'building_destroyed', 'crate_B_small', 'sack'], ['building_tower_A_red', 'fence_stone_straight', 'flag_red', 'barrel'], ['building_destroyed', 'building_home_B_red', 'fence_wood_straight', 'crate_A_big']],
    19: [['building_watermill_green', 'building_home_A_yellow', 'fence_wood_straight', 'barrel'], ['building_home_A_yellow', 'tent', 'crate_A_big', 'sack'], ['building_watermill_green', 'fence_wood_straight', 'sack']],
    18: [['windmill_yellow', 'building_home_A_yellow', 'flag_red', 'barrel'], ['building_tower_A_red', 'building_home_B_red', 'crate_A_big', 'sack'], ['building_church_red', 'windmill_yellow', 'fence_wood_straight', 'barrel'], ['building_home_A_yellow', 'building_tower_A_red', 'flag_red', 'crate_B_small']],
    17: [['windmill_yellow', 'building_home_A_red', 'flag_red', 'barrel'], ['building_tower_A_red', 'building_home_B_red', 'crate_A_big', 'sack'], ['building_church_red', 'windmill_yellow', 'fence_wood_straight', 'barrel'], ['building_home_A_red', 'building_tower_A_red', 'flag_red', 'crate_B_small']],
    16: [['building_watermill_green', 'building_home_A_blue', 'flag_blue', 'barrel'], ['building_tower_A_blue', 'building_home_B_red', 'crate_A_big', 'sack'], ['building_church_blue', 'building_watermill_green', 'fence_wood_straight', 'barrel'], ['building_home_A_blue', 'building_tower_A_blue', 'flag_blue', 'crate_B_small']],
    15: [['building_tower_A_blue', 'building_castle_blue', 'flag_blue', 'barrel'], ['building_church_blue', 'building_tower_A_blue', 'crate_A_big', 'sack'], ['building_home_A_blue', 'building_tower_A_red', 'fence_stone_straight', 'crate_B_small'], ['building_castle_blue', 'building_church_red', 'flag_blue', 'barrel']],
    14: [['building_tower_A_blue', 'building_church_blue', 'flag_blue', 'crate_A_big'], ['building_home_A_blue', 'building_tower_A_blue', 'sack', 'barrel'], ['building_castle_blue', 'building_tower_A_blue', 'flag_blue', 'crate_B_small'], ['building_church_blue', 'building_home_B_red', 'fence_stone_straight', 'sack']],
    13: [['building_church_red', 'fence_stone_straight', 'flag_blue', 'sack'], ['building_home_A_blue', 'building_windmill_yellow', 'crate_B_small', 'barrel'], ['building_castle_blue', 'fence_stone_straight', 'flag_blue', 'barrel'], ['building_home_B_red', 'building_tower_A_red', 'fence_wood_straight', 'crate_A_big']],
    10: [['building_watermill_green', 'barrel', 'crate_A_big', 'sack', 'flag_blue'], ['building_tavern_yellow', 'building_home_A_blue', 'barrel', 'crate_B_small'], ['building_market_green', 'tent', 'sack', 'barrel', 'flag_blue'], ['building_tower_A_red', 'building_home_B_red', 'fence_wood_straight', 'crate_A_big']],
    9: [['tent', 'tent', 'building_market_green', 'sack', 'barrel'], ['building_tower_A_red', 'building_destroyed', 'flag_red', 'crate_A_big'], ['building_well_blue', 'tent', 'building_home_B_red', 'sack'], ['building_tavern_yellow', 'tent', 'crate_B_small', 'flag_red']],
    8: [['building_windmill_yellow', 'building_home_A_blue', 'fence_wood_straight', 'flag_blue'], ['building_home_B_red', 'building_well_blue', 'sack', 'crate_B_small'], ['building_tower_A_red', 'building_windmill_yellow', 'barrel'], ['building_tavern_yellow', 'building_market_green', 'fence_wood_straight', 'sack']],
    3: [['building_destroyed', 'building_church_red', 'fence_stone_straight', 'barrel'], ['building_watermill_green', 'building_home_A_blue', 'building_destroyed', 'crate_B_small'], ['building_market_green', 'building_destroyed', 'building_well_blue', 'flag_blue'], ['building_destroyed', 'building_tower_A_red', 'fence_stone_straight', 'rock_single_E']],
  }[act] || [];
  const HOUSE = /home|tavern|market|church|lumbermill|watermill|windmill/;
  nodes.forEach((n, i) => {
    const ring2 = []; for(let dr = -2; dr <= 2; dr++) for(let dc = -2; dc <= 2; dc++){ if(!dc && !dr) continue; ring2.push({ c: n.c + dc, r: n.r + dr, d: Math.abs(dc) + Math.abs(dr) }); }
    const free = ring2.filter(p => { const t = tiles.find(t => t.c === p.c && t.r === p.r); return t && t.kind !== 'water' && t.kind !== 'void' && t.kind !== 'sandriver' && t.kind !== 'oasis' && t.kind !== 'built' && t.dd > CW * 0.55; }).sort((a, b) => a.d - b.d + (R() - 0.5) * 1.5);
    const pick = () => free.shift();
    const put = (name, s = 1, tint) => { const p = pick(); if(!p) return; const q = pos(p.c, p.r); const t = tiles.find(t => t.c === p.c && t.r === p.r); if(t){ if(t.kind === 'forest' || t.kind === 'mount') return; t.kind = 'built'; }
      const jx = (R() - 0.5) * 0.25, jz = (R() - 0.5) * 0.25; B.add(name, q.x + jx, TOPY, q.z + jz, Math.floor(R() * 6) * Math.PI / 3, WS * s, tint); if(HOUSE.test(name)) houses.push({ x: q.x + jx, z: q.z + jz, s }); };
    if(n.m.boss){ put('building_castle_blue', 1.25); put('building_tower_A_red', 1.05); put('building_tower_A_red', 1.05); put(act >= 3 && act !== 5 ? 'flag_blue' : 'flag_red', 1.1); put('fence_stone_straight'); put('fence_stone_straight'); put('bucket_arrows'); }
    else { const set = VIL[i % VIL.length] || []; for(const name of set) put(name, HOUSE.test(name) ? 0.95 : 1); }
  });
  // 길가: 울타리·등불 기둥·이정표·짐수레 자리
  const lamps = [];
  for(let k = 6; k < roadS.length - 6; k += 9){
    const p = roadS[k], q2 = roadS[k + 1]; const tx = q2.x - p.x, tz = q2.z - p.z; const l = Math.hypot(tx, tz) || 1; const nx = -tz / l, nz = tx / l; const side = (k / 9) % 2 ? 1 : -1;
    const ox = p.x + nx * CW * 0.42 * side, oz = p.z + nz * CW * 0.42 * side; if(near(rivS, ox, oz) < CW * 0.9) continue;
    if(nodes.some(n => { const np = pos(n.c, n.r); return Math.hypot(np.x - ox, np.z - oz) < CW * 0.8; })) continue;
    const roll = R();
    if(roll < 0.42) lamps.push({ x: ox, z: oz });
    else if(roll < 0.8){ const ang = Math.atan2(tx, tz); B.add(act >= 3 ? 'fence_stone_straight' : 'fence_wood_straight', ox, TOPY, oz, ang, WS * 0.8); }
    else B.add(['barrel', 'crate_B_small', 'sack', 'rock_single_A'][Math.floor(R() * 4)], ox, TOPY, oz, R() * 6, WS * 0.8);
  }
  // 물가 풀·갈대
  for(const t of tiles){ if(act < 5 && t.kind === 'water' && t.dr > CW * 0.5 && R() < 0.35) B.add('waterplant_A', t.x + (R() - 0.5) * 0.4, -0.1, t.z + (R() - 0.5) * 0.4, R() * 6, WS * 0.9); }
  B.build(g);
  // 등불: 기둥 + 빛나는 등 + 둥근 빛 (밤 막일수록 진하게)
  const glowT = softTex();
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x5a3e28, roughness: 0.8 }); const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffe2a0, emissive: 0xffb84a, emissiveIntensity: 1.4 });
  W.lamps = [];
  for(const L of lamps){ const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.75, 6), lampMat); pole.position.set(L.x, TOPY + 0.37, L.z); pole.castShadow = true; g.add(pole);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.12), bulbMat); bulb.position.set(L.x, TOPY + 0.8, L.z); g.add(bulb);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xffc46a, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(0.9); halo.position.copy(bulb.position); g.add(halo); W.lamps.push(halo); }
  // 굴뚝 연기
  W.smoke = [];
  for(const h of houses.slice(0, 14)){ for(let j = 0; j < 4; j++){ const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: act === 3 ? 0xdfe8ee : 0xe8e2da, transparent: true, opacity: 0.35, depthWrite: false })); sp.userData = { x: h.x + 0.12, z: h.z - 0.05, y0: TOPY + 0.75 * h.s, o: j / 4 + R() * 0.1 }; g.add(sp); W.smoke.push(sp); } }
  // 물 반짝임
  W.spark = []; const wt = tiles.filter(t => t.kind === 'water');
  for(let j = 0; j < Math.min(60, wt.length); j++){ const t = wt[Math.floor(R() * wt.length)]; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); sp.position.set(t.x + (R() - 0.5) * CW * 0.8, 0.02, t.z + (R() - 0.5) * RH * 0.8); sp.scale.setScalar(0.22); sp.userData.o = R() * 6.28; sp.userData.v = 1.5 + R() * 2; g.add(sp); W.spark.push(sp); }
  // 새 떼: V자 날개 두 장
  W.birds = []; const wingG = new THREE.BufferGeometry(); wingG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.18, 0, -0.06, 0, 0, -0.1, 0, 0, 0, 0.18, 0, -0.06, 0, 0, -0.1], 3)); wingG.computeVertexNormals();
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x2a2a34, side: THREE.DoubleSide });
  for(let f = 0; f < 2; f++){ const flock = new THREE.Group(); for(let j = 0; j < 5; j++){ const b = new THREE.Mesh(wingG.clone(), birdMat); b.position.set((j % 2 ? 1 : -1) * Math.ceil(j / 2) * 0.32, 0, -Math.ceil(j / 2) * 0.28); b.userData.ph = R() * 6; flock.add(b); }
    flock.userData = { r: 6 + R() * 6, cx: (R() - 0.5) * 10, cz: (R() - 0.5) * 6, v: (0.12 + R() * 0.08) * (f ? -1 : 1), a: R() * 6.28, y: 4.5 + R() * 1.5 }; g.add(flock); W.birds.push(flock); }
  // 길(흙길) · 다리
  const road = ribbon(roadPts, CW * 0.26, p => near(rivS, p.x, p.z) < CW * 1.0 ? TOPY + 0.12 : TOPY + 0.015, act === 2 ? 0xb88a58 : act === 3 ? 0xa8b0b4 : act === 4 ? 0xc8c0dc : act === 5 ? 0x5a4a44 : act === 6 ? 0xdfe8f0 : act === 7 ? 0x4a4660 : act === 8 ? 0xf2f6fa : act === 9 ? 0xc89a60 : act === 10 ? 0x9a7a58 : act === 11 ? 0xd8d4e8 : act === 12 ? 0x5a4c48 : act === 14 ? 0xe8dcc8 : act === 15 ? 0x8a8aa0 : act === 16 ? 0xd8d0b8 : act === 17 ? 0xfff0f4 : act === 18 ? 0xf0d8b8 : 0xb99467, { map: dirtTex() });
  g.add(road);
  const edgeL = ribbon(roadPts, CW * 0.32, TOPY + 0.008, act === 2 ? 0x8a6a40 : act === 3 ? 0x6a7478 : act === 4 ? 0x6a6488 : act === 5 ? 0x2e2420 : act === 6 ? 0x8a9aac : act === 7 ? 0x242034 : act === 8 ? 0xb8d0e4 : act === 9 ? 0x8a6038 : act === 10 ? 0x5a4632 : act === 11 ? 0x8a86a8 : act === 12 ? 0x2a2022 : act === 14 ? 0x9a8a78 : act === 15 ? 0x4a4a60 : act === 16 ? 0x8a8470 : act === 17 ? 0xd8a8bc : act === 18 ? 0xa87a58 : 0x7d6a48); g.add(edgeL);
  // 다리 난간
  for(const p of roadS){ if(near(rivS, p.x, p.z) < CW * 0.8 && R() < 0.35){ const b = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.18), new THREE.MeshStandardMaterial({ color: 0x6b4a2a })); b.position.set(p.x + (R() - 0.5) * CW * 0.5, TOPY + 0.2, p.z); b.castShadow = true; g.add(b); } }
  // 거점: 받침·깃발·고리
  W.nodes = nodes.map((n, i) => {
    const p = pos(n.c, n.r); const st = n.m.state;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(WS * 0.85, WS * 0.95, 0.22, 6), new THREE.MeshStandardMaterial({ color: st === 'clear' ? 0xd9a24a : st === 'lock' ? 0x9a9488 : 0xe8dcc3, roughness: 0.7 }));
    base.position.set(p.x, TOPY + 0.11, p.z); base.rotation.y = Math.PI / 6; base.castShadow = true; base.receiveShadow = true; g.add(base);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, n.m.boss ? 1.9 : 1.4, 6), new THREE.MeshStandardMaterial({ color: 0x5a3e28 }));
    pole.position.set(p.x, TOPY + 0.22 + (n.m.boss ? 0.95 : 0.7), p.z); pole.castShadow = true; g.add(pole);
    const flagCol = st === 'clear' ? 0x3d8bff : st === 'lock' ? 0x8e8e93 : n.m.boss ? 0xe0352b : 0xff9f0a;
    const fg = new THREE.PlaneGeometry(0.62, 0.38, 8, 1); const flag = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: flagCol, side: THREE.DoubleSide, roughness: 0.8 }));
    flag.position.set(p.x + 0.33, pole.position.y + (n.m.boss ? 0.7 : 0.48), p.z); flag.castShadow = true; g.add(flag); flag.userData.base = fg.attributes.position.array.slice();
    return { ...n, x: p.x, z: p.z, top: TOPY + (n.m.boss ? 2.3 : 1.7), flag };
  });
  // 고른 거점 표시
  W.ring = new THREE.Mesh(new THREE.RingGeometry(WS * 1.0, WS * 1.22, 6), new THREE.MeshBasicMaterial({ color: 0x3d8bff, transparent: true, opacity: 0.9, depthWrite: false })); W.ring.rotation.x = -Math.PI / 2; W.ring.rotation.z = Math.PI / 6; g.add(W.ring);
  // 구름
  W.clouds = [];
  for(let i = 0; i < 4; i++){ const c = E.props[R() < 0.5 ? 'cloud_big' : 'cloud_small']; if(!c) break; const o = c.clone(true); o.traverse(m => { if(m.isMesh){ m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0.85; m.castShadow = true; } });
    o.scale.setScalar(WS * (1.4 + R())); o.position.set((R() - 0.5) * COLS * CW, 7 + R() * 2, (R() - 0.5) * ROWS * RH); o.userData.v = 0.3 + R() * 0.4; g.add(o); W.clouds.push(o); }
  // 바닥 양피지 · 탁자 (전투판과 같은 세계관)
  if(act === 9){ // 거대 모래시계: 길에서 가장 먼 모래 언덕 위 랜드마크
    const far = tiles.filter(t => !t.edge && t.kind !== 'sandriver' && t.kind !== 'oasis' && !t.palm && t.c > 4 && t.c < COLS - 4 && t.r > 3 && t.r < ROWS - 3).sort((a, b) => b.dd - a.dd)[0];
    if(far){ const hg = new THREE.Group(); const fr = new THREE.MeshStandardMaterial({ color: 0xc89838, metalness: 0.5, roughness: 0.4 }); const gl = new THREE.MeshStandardMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.4, roughness: 0.05 }); const sd = new THREE.MeshStandardMaterial({ color: 0xf0d080, emissive: 0x6a4a10, emissiveIntensity: 0.3 });
      for(const y of [0, 2.4]){ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.22, 8), fr); p.position.y = y; p.castShadow = true; hg.add(p); }
      for(let i = 0; i < 4; i++){ const a = i / 4 * Math.PI * 2 + 0.4; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 6), fr); c.position.set(Math.cos(a) * 0.85, 1.2, Math.sin(a) * 0.85); c.castShadow = true; hg.add(c); }
      const g1 = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.1, 12), gl); g1.rotation.x = Math.PI; g1.position.y = 1.75; hg.add(g1); const g2 = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.1, 12), gl); g2.position.y = 0.65; hg.add(g2);
      const s1 = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.5, 12), sd); s1.rotation.x = Math.PI; s1.position.y = 1.55; hg.add(s1); const s2 = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.55, 12), sd); s2.position.y = 0.4; hg.add(s2);
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 5), sd); st.position.y = 0.95; hg.add(st);
      hg.position.set(far.x, TOPY, far.z); hg.rotation.z = 0.08; g.add(hg); W.glass = { s1, s2 }; }
  } else W.glass = null;
  W.boats = []; W.lh = null; W.seaPts = null; W.mir = null; W.lava = null; W.throne = null;
  if(lavaPts.length){ // 12막 용암 강: 검은 현무암 위로 빛나는 용암 판
    const lm = new THREE.MeshBasicMaterial({ color: 0xff5a10, fog: false, toneMapped: false }); const geo = new THREE.CylinderGeometry(WS * 0.92, WS * 0.92, 0.06, 6); const im = new THREE.InstancedMesh(geo, lm, lavaPts.length); const m4 = new THREE.Matrix4();
    lavaPts.forEach(([x, z], i) => { m4.makeTranslation(x, TOPY - 0.12, z); im.setMatrixAt(i, m4); }); g.add(im); W.lava = lm; }
  W.gate = null;
  if(act === 13){ // 새벽의 문: 길에서 가장 먼 빈터에 거대한 돌 아치, 안쪽에 떠오르는 해
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const st = new THREE.MeshStandardMaterial({ color: 0xe8dcc8, roughness: 0.8, flatShading: true }); const gd = new THREE.MeshStandardMaterial({ color: 0xe8b040, metalness: 0.7, roughness: 0.3 });
      for(const sd of [-1, 1]){ const c = new THREE.Mesh(new THREE.BoxGeometry(0.5, 3.0, 0.6), st); c.position.set(sd * 1.1, 1.5, 0); c.castShadow = true; gg.add(c); const cap = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, 0.8), gd); cap.position.set(sd * 1.1, 3.05, 0); gg.add(cap); }
      const arch = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.25, 6, 18, Math.PI), st); arch.position.y = 3.0; arch.castShadow = true; gg.add(arch);
      const sun = new THREE.Mesh(new THREE.CircleGeometry(0.75, 28), new THREE.MeshBasicMaterial({ color: 0xffd27a, toneMapped: false })); sun.position.set(0, 2.2, -0.05); gg.add(sun);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xffc070, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(4); glow.position.set(0, 2.4, 0.1); gg.add(glow);
      const rays = new THREE.Group(); rays.position.set(0, 2.2, 0.02); for(let i = 0; i < 10; i++){ const r = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 1.6), new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); r.rotation.z = i / 10 * Math.PI * 2; r.position.set(Math.sin(-r.rotation.z) * 1.0, Math.cos(r.rotation.z) * 1.0, 0); rays.add(r); } gg.add(rays);
      const pl = new THREE.PointLight(0xffc070, 6, 9, 1.4); pl.position.set(0, 2.2, 1); gg.add(pl);
      gg.position.set(spot.x, TOPY, spot.z); gg.rotation.y = -0.3; g.add(gg); W.gate = { sun, rays, glow }; }
  }
  W.dome = null;
  if(act === 21){ // 달빛 온실: 길에서 먼 빈터에 하얀 철골 유리 돔, 안에서 빛나는 달꽃
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const fr = new THREE.MeshStandardMaterial({ color: 0xeef2f8, metalness: 0.4, roughness: 0.4 }); const gl = new THREE.MeshStandardMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0.3, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.8, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), gl); gg.add(dome); const base = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.9, 0.25, 16), fr); base.position.y = 0.12; gg.add(base);
      for(let i = 0; i < 8; i++){ const r = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.04, 4, 20, Math.PI), fr); r.rotation.y = i / 8 * Math.PI; gg.add(r); }
      const fls = []; for(let i = 0; i < 9; i++){ const a = i / 9 * 6.28, rr = 0.4 + (i % 3) * 0.4; const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: i % 3 ? 0xe8ecff : 0xfff4a0, toneMapped: false })); f.position.set(Math.cos(a) * rr, 0.45 + (i % 2) * 0.2, Math.sin(a) * rr); gg.add(f); fls.push(f); }
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xb8c8ff, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(4.5); glow.position.y = 1.0; gg.add(glow);
      const pl = new THREE.PointLight(0xb8c8ff, 5, 9, 1.4); pl.position.y = 1.5; gg.add(pl);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); W.dome = { glow, fls }; }
  }
  W.glassspire = null;
  if(act === 29){ // 유리 사막의 신기루: 길에서 먼 곳에 빛나는 유리 첨탑 무리, 둘레에 아른거리는 가짜 오아시스
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const gm = new THREE.MeshStandardMaterial({ color: 0xc8f4ff, emissive: 0x4ab0d8, emissiveIntensity: 0.5, roughness: 0.1, transparent: true, opacity: 0.8, flatShading: true });
      for(let i = 0; i < 7; i++){ const h = 2 + (i % 3) * 1.4 + (i === 3 ? 2 : 0); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.4, h, 6), gm); const a = i / 7 * 6.28; c.position.set(i === 3 ? 0 : Math.cos(a) * 0.9, h / 2, i === 3 ? 0 : Math.sin(a) * 0.9); c.castShadow = true; gg.add(c); }
      const pool = new THREE.Mesh(new THREE.CircleGeometry(1.3, 20), new THREE.MeshBasicMaterial({ color: 0x8ad8ff, transparent: true, opacity: 0.5, depthWrite: false })); pool.rotation.x = -Math.PI / 2; pool.position.set(2.2, 0.05, 1.2); gg.add(pool);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); W.glassspire = { pool }; }
  }
  W.dlh = null; W.lcf = []; W.wil = []; W.sund = null; W.tlh = null; W.dtr = null; W.upf = []; W.giz = []; W.carou = null; W.bigtop = null; W.umb = null; W.swing = null; W.bal = null; W.gold = null; W.lolly = null; W.hive = null; W.toyS = null; W.steamP = []; W.flagS = null; W.pestle = null; W.millB = null; W.kilnS = []; W.bigTop = null; W.lotus = null; W.sheets = []; W.bamb = [];
  if(act === 32){ // 꿈꾸는 등대 섬: 길에서 먼 곳에 줄무늬 등대, 꼭대기 빛이 빙글빙글 돌아요
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const wh = new THREE.MeshStandardMaterial({ color: 0xf4eef4, roughness: 0.7, flatShading: true }); const rd = new THREE.MeshStandardMaterial({ color: 0xc86a8a, roughness: 0.7, flatShading: true });
      for(let i = 0; i < 4; i++){ const c = new THREE.Mesh(new THREE.CylinderGeometry(0.62 - (i + 1) * 0.07, 0.62 - i * 0.07, 0.8, 12), i % 2 ? rd : wh); c.position.y = 0.4 + i * 0.8; c.castShadow = true; gg.add(c); }
      const lt = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.45, 10), new THREE.MeshStandardMaterial({ color: 0xffe8b0, emissive: 0xffd27a, emissiveIntensity: 1.2 })); lt.position.y = 3.42; gg.add(lt); const cap = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.45, 10), rd); cap.position.y = 3.87; gg.add(cap);
      const beam = new THREE.Group(); beam.position.y = 3.42; gg.add(beam); const cn = new THREE.Mesh(new THREE.ConeGeometry(0.6, 4, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })); cn.rotation.z = Math.PI / 2; cn.position.x = 2; beam.add(cn);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); W.dlh = { beam }; }
  }
  if(act === 33){ // 거울 호수의 성: 길에서 먼 곳에 푸른 지붕 성, 발밑 호수에 거꾸로 비친 성
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const st = new THREE.MeshStandardMaterial({ color: 0xdce0ec, roughness: 0.7, flatShading: true }); const rf = new THREE.MeshStandardMaterial({ color: 0x4a6ab8, roughness: 0.6, flatShading: true });
      const mk = (sm, rm, flags) => { const c = new THREE.Group(); const k = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.3, 0.9), sm); k.position.y = 0.65; c.add(k); const kr = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.7, 4), rm); kr.position.y = 1.65; kr.rotation.y = Math.PI / 4; c.add(kr);
        for(const [tx, th] of [[-0.75, 1.7], [0.75, 1.7], [0, 2.3]]){ const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, th, 8), sm); tw.position.set(tx, th / 2, tx === 0 ? -0.35 : 0.2); c.add(tw); const tr = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.55, 8), rm); tr.position.set(tx, th + 0.27, tw.position.z); c.add(tr);
          if(flags){ const fl = new THREE.Group(); fl.position.set(tx, th + 0.75, tw.position.z); const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.16), new THREE.MeshStandardMaterial({ color: 0x8ad8ff, side: THREE.DoubleSide })); pl.position.x = 0.15; fl.add(pl); fl.userData.ph = tx; c.add(fl); W.lcf.push(fl); } } return c; };
      const c1 = mk(st, rf, true); c1.position.set(spot.x, TOPY, spot.z); g.add(c1);
      const pond = new THREE.Mesh(new THREE.CircleGeometry(1.7, 24), new THREE.MeshStandardMaterial({ color: 0x6aa8d8, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.6, depthWrite: false })); pond.rotation.x = -Math.PI / 2; pond.position.set(spot.x, TOPY + 0.01, spot.z); g.add(pond); }
  }
  if(act === 34){ // 반딧불 늪: 길에서 먼 곳에 늘어진 버드나무, 둘레에 깜박이는 반딧불
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const bark = new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.9, flatShading: true }); const lf = new THREE.MeshStandardMaterial({ color: 0x4a7a3a, roughness: 0.9, flatShading: true, side: THREE.DoubleSide });
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, 2, 8), bark); tr.position.y = 1; gg.add(tr); const cr = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 7), lf); cr.scale.set(1.2, 0.7, 1.1); cr.position.y = 2.3; gg.add(cr);
      for(let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; const st = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.2, 0.03), lf); st.position.set(Math.cos(a) * 1.15, 1.7, Math.sin(a) * 0.95); st.rotation.y = -a; gg.add(st); }
      for(let i = 0; i < 10; i++){ const d = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), new THREE.MeshBasicMaterial({ color: 0xd8ff6a, transparent: true })); const a = i * 0.63; d.position.set(Math.cos(a) * (0.8 + (i % 3) * 0.4), 0.6 + (i % 4) * 0.5, Math.sin(a) * (0.8 + (i % 2) * 0.5)); d.userData = { sp: 1.5 + (i % 3), ph: i }; gg.add(d); W.wil.push(d); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 35){ // 구름 정원의 시계: 길에서 먼 곳에 커다란 해시계 정원, 그림자가 천천히 돌아요
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const stn = new THREE.MeshStandardMaterial({ color: 0xf0e4cc, roughness: 0.8, flatShading: true }); const br = new THREE.MeshStandardMaterial({ color: 0xd8a040, metalness: 0.6, roughness: 0.35 });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 0.4, 20), stn); base.position.y = 0.2; gg.add(base); const face = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.06, 24), new THREE.MeshStandardMaterial({ color: 0xfff6e0, roughness: 0.6 })); face.position.y = 0.43; gg.add(face);
      for(let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; const tk = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, i % 3 ? 0.25 : 0.4), new THREE.MeshBasicMaterial({ color: 0x6a5030 })); tk.position.set(Math.cos(a) * 1.1, 0.47, Math.sin(a) * 1.1); tk.rotation.y = -a + Math.PI / 2; gg.add(tk); }
      const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(1.1, 0); sh.lineTo(0, 1.3); sh.lineTo(0, 0); const gn = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: false }), br); gn.position.set(-0.3, 0.46, -0.05); gg.add(gn);
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.16), new THREE.MeshBasicMaterial({ color: 0x2a2040, transparent: true, opacity: 0.45, depthWrite: false })); shadow.geometry.translate(0.6, 0, 0); shadow.rotation.x = -Math.PI / 2; const sg = new THREE.Group(); sg.position.y = 0.47; sg.add(shadow); gg.add(sg);
      for(const [cx, cz, sc] of [[-1.8, 0.8, 0.6], [1.7, -0.9, 0.5], [0.4, 1.9, 0.55]]){ const c = new THREE.Mesh(new THREE.IcosahedronGeometry(sc, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, emissive: 0xffe8d0, emissiveIntensity: 0.2, flatShading: true })); c.position.set(cx, 0.3, cz); c.scale.y = 0.6; gg.add(c); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); W.sund = sg; }
  }
  if(act === 36){ // 산호 등대 해구: 길에서 먼 곳에 산호에 덮인 기울어진 등대, 빛이 돌아요
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const wl = new THREE.MeshStandardMaterial({ color: 0xece4d8, roughness: 0.8, flatShading: true }); const rd = new THREE.MeshStandardMaterial({ color: 0xc85a5a, roughness: 0.8, flatShading: true });
      for(let i = 0; i < 3; i++){ const sg = new THREE.Mesh(new THREE.CylinderGeometry(0.55 - i * 0.08, 0.62 - i * 0.08, 0.9, 10), i % 2 ? rd : wl); sg.position.y = 0.45 + i * 0.9; gg.add(sg); }
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff0c0 })); lamp.position.y = 2.95; gg.add(lamp); const cap = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.5, 10), rd); cap.position.y = 3.35; gg.add(cap);
      const bm = new THREE.Group(); bm.position.y = 2.95; const cone = new THREE.Mesh(new THREE.ConeGeometry(0.6, 3.2, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide })); cone.rotation.z = Math.PI / 2; cone.position.x = 1.6; bm.add(cone); gg.add(bm);
      for(const [cx, cz, h, col] of [[-0.9, 0.5, 1.1, 0xff7a9a], [0.8, 0.6, 0.9, 0xffb070], [0.2, -0.9, 1.0, 0xc89aff], [-0.5, -0.7, 0.7, 0x7ae0ff]]){ const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.55, emissive: col, emissiveIntensity: 0.2 }); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, h, 5), m); st.position.set(cx, h / 2, cz); gg.add(st); for(const s2 of [-1, 1]){ const br = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, h * 0.5, 5), m); br.position.set(cx + s2 * 0.12, h * 0.6, cz); br.rotation.z = -s2 * 0.6; gg.add(br); } }
      gg.position.set(spot.x, TOPY, spot.z); gg.rotation.z = 0.06; g.add(gg); W.tlh = bm; }
  }
  if(act === 37){ // 별빛 사막 기차: 길에서 먼 곳에 둥근 철길과 그 위를 도는 작은 밤기차
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.06, 6, 40), new THREE.MeshStandardMaterial({ color: 0x4a4a5a, metalness: 0.6, roughness: 0.4 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.05; gg.add(ring);
      const car = new THREE.Group(); const cm = [0x2a3a7a, 0x8a5a3a, 0x8a5a3a]; for(let i = 0; i < 3; i++){ const c = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.3), new THREE.MeshStandardMaterial({ color: cm[i], roughness: 0.7 })); const a = -i * 0.4; c.position.set(Math.cos(a) * 1.5, 0.25, Math.sin(a) * 1.5); c.rotation.y = -a - Math.PI / 2; car.add(c); }
      const lp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), new THREE.MeshBasicMaterial({ color: 0xfff0b0 })); lp.position.set(1.5, 0.3, 0.27); car.add(lp); gg.add(car);
      const tent = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.7, 6), new THREE.MeshStandardMaterial({ color: 0xd8b880, flatShading: true })); tent.position.y = 0.35; gg.add(tent);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); W.dtr = car; }
  }
  if(act === 38){ // 거꾸로 흐르는 폭포: 길에서 먼 곳에 바위 벼랑과 하늘로 솟는 물줄기
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const rk = new THREE.MeshStandardMaterial({ color: 0x7a8a8a, roughness: 0.9, flatShading: true });
      for(const [x, h] of [[-0.8, 2.6], [0.8, 2.3]]){ const c = new THREE.Mesh(new THREE.BoxGeometry(0.9, h, 1), rk); c.position.set(x, h / 2, -0.2); gg.add(c); }
      const wtr = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 3.4, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0x8ad8ff, transparent: true, opacity: 0.6, roughness: 0.1, side: THREE.DoubleSide })); wtr.position.y = 1.7; gg.add(wtr);
      const pool = new THREE.Mesh(new THREE.CircleGeometry(1.1, 20), new THREE.MeshStandardMaterial({ color: 0x6ac0e8, roughness: 0.05, transparent: true, opacity: 0.75 })); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.02, 0.4); gg.add(pool);
      for(let i = 0; i < 8; i++){ const d = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), new THREE.MeshBasicMaterial({ color: 0xe8f8ff, transparent: true })); d.userData = { ph: i / 8 }; gg.add(d); W.upf.push(d); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 39){ // 잠든 거인의 정원: 길에서 먼 곳에 이끼 덮인 거인 머리 언덕, 감은 눈과 떠오르는 꽃가루
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const sk = new THREE.MeshStandardMaterial({ color: 0xa8a090, roughness: 0.95, flatShading: true }); const ms = new THREE.MeshStandardMaterial({ color: 0x5a9a3a, roughness: 0.95, flatShading: true }); const dk = new THREE.MeshStandardMaterial({ color: 0x3a3a30 });
      const head = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 1), sk); head.scale.set(1, 0.8, 0.95); head.position.y = 0.7; gg.add(head);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(1.34, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2.5), ms); cap.position.y = 0.85; gg.add(cap);
      for(const sd of [-1, 1]){ const lid = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 4, 10, Math.PI), dk); lid.position.set(sd * 0.45, 0.8, 1.2); lid.rotation.z = Math.PI; gg.add(lid); }
      const tr = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 6), new THREE.MeshStandardMaterial({ color: 0x4a8a3a, flatShading: true })); tr.position.set(0.3, 2.1, -0.2); gg.add(tr);
      for(let i = 0; i < 6; i++){ const d = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), new THREE.MeshBasicMaterial({ color: 0xfff4b0, transparent: true })); d.userData = { ph: i / 6 }; gg.add(d); W.giz.push(d); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 40){ // 빛바랜 오르골 마을: 길에서 먼 곳에 도는 작은 회전목마
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const gold = new THREE.MeshStandardMaterial({ color: 0xe8c860, metalness: 0.5, roughness: 0.35 });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.25, 14), new THREE.MeshStandardMaterial({ color: 0xf4ece4 })); base.position.y = 0.12; gg.add(base);
      const spin = new THREE.Group(); gg.add(spin); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.8, 8), gold); pole.position.y = 1.0; gg.add(pole);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.8, 14), new THREE.MeshStandardMaterial({ color: 0xd88aa8, flatShading: true })); roof.position.y = 2.2; spin.add(roof);
      for(let i = 0; i < 4; i++){ const a = i * Math.PI / 2; const h = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.32, 3, 6), new THREE.MeshStandardMaterial({ color: [0xffffff, 0xf8d8e8, 0xd8e8ff, 0xfff0c0][i] })); h.rotation.z = Math.PI / 2; h.position.set(Math.cos(a) * 0.8, 0.8, Math.sin(a) * 0.8); h.rotation.y = -a; spin.add(h); }
      W.carou = spin; gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 41){ // 별빛 서커스 천막: 길에서 먼 곳에 줄무늬 천막과 도는 깃발
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group();
      for(let i = 0; i < 12; i++){ const w = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.9, 12, 1, true, i * Math.PI / 6, Math.PI / 6), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xd83a4a : 0xfff4f0, side: THREE.DoubleSide })); w.position.y = 0.45; gg.add(w);
        const r = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.2, 12, 1, true, i * Math.PI / 6, Math.PI / 6), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xfff4f0 : 0xd83a4a, side: THREE.DoubleSide })); r.position.y = 1.5; gg.add(r); }
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.28), new THREE.MeshStandardMaterial({ color: 0xffd040, side: THREE.DoubleSide })); fl.position.set(0.22, 2.3, 0); const fp = new THREE.Group(); fp.add(fl); const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 5), new THREE.MeshStandardMaterial({ color: 0xffd040 })); pl.position.y = 2.2; fp.add(pl); gg.add(fp); W.bigtop = fp;
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 42){ // 비 내리는 우산 숲: 길에서 먼 곳에 거대 우산 버섯과 도는 빗방울
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group();
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.8, 8), new THREE.MeshStandardMaterial({ color: 0xe8e0d0 })); st.position.y = 0.9; gg.add(st);
      const cap = new THREE.Group(); for(let i = 0; i < 10; i++){ const m = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.7, 10, 1, true, i * Math.PI / 5, Math.PI / 5), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xff6a6a : 0xfff4e8, side: THREE.DoubleSide })); cap.add(m); } cap.position.y = 2.0; gg.add(cap); W.umb = cap;
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 43){ // 노을 진 거인 놀이터: 길에서 먼 곳에 흔들리는 거인 그네
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const rm = new THREE.MeshStandardMaterial({ color: 0xd84a3a });
      for(const x of [-0.9, 0.9]){ const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.2, 6), rm); leg.position.set(x, 1.1, 0); gg.add(leg); }
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.9, 6), rm); bar.rotation.z = Math.PI / 2; bar.position.y = 2.2; gg.add(bar);
      const sw = new THREE.Group(); sw.position.y = 2.2; gg.add(sw); for(const x of [-0.3, 0.3]){ const r = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.4, 4), new THREE.MeshStandardMaterial({ color: 0xe8e0d0 })); r.position.set(x, -0.7, 0); sw.add(r); } const seat = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.3), new THREE.MeshStandardMaterial({ color: 0x4ab86a })); seat.position.y = -1.4; sw.add(seat); W.swing = sw;
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 44){ // 꽃잎 열기구 하늘길: 길에서 먼 곳 위로 둥실 떠 있는 열기구
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ const gg = new THREE.Group();
      for(let i = 0; i < 10; i++){ const m = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 10, i * Math.PI / 5, Math.PI / 5), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xff8ab8 : 0xfff4f8 })); m.scale.y = 1.2; gg.add(m); }
      const bk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.3, 8), new THREE.MeshStandardMaterial({ color: 0xb88a5a })); bk.position.y = -1.6; gg.add(bk);
      gg.position.set(spot.x, TOPY + 3.2, spot.z); g.add(gg); W.bal = gg; }
  }
  if(act === 45){ // 잠든 용의 보물 창고: 길에서 먼 곳에 반짝이는 금화 산
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const gm = new THREE.MeshStandardMaterial({ color: 0xffc830, metalness: 0.7, roughness: 0.3, emissive: 0x5a3a00, emissiveIntensity: 0.4, flatShading: true });
      const pile = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.0, 9), gm); pile.position.y = 0.5; gg.add(pile);
      const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), new THREE.MeshBasicMaterial({ color: 0xffffff })); sp.position.y = 1.3; gg.add(sp); W.gold = sp;
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 46){ // 별사탕 과자 공장: 길에서 먼 곳에 빙글 도는 커다란 막대 사탕
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.4, 8), new THREE.MeshStandardMaterial({ color: 0xfff8f0 })); stick.position.y = 1.2; gg.add(stick);
      const disc = new THREE.Group(); disc.position.y = 2.6; gg.add(disc); for(let k = 0; k < 4; k++){ const tor = new THREE.Mesh(new THREE.TorusGeometry(0.2 + k * 0.2, 0.11, 6, 20), new THREE.MeshStandardMaterial({ color: k % 2 ? 0xffffff : 0xff6aa8, roughness: 0.3 })); disc.add(tor); } W.lolly = disc;
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 47){ // 꿀벌 왕국의 벌집 성: 길에서 먼 곳에 커다란 벌집과 도는 벌
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const sm = new THREE.MeshStandardMaterial({ color: 0xe8b850, roughness: 0.8, flatShading: true });
      for(let i = 0; i < 5; i++){ const tor = new THREE.Mesh(new THREE.TorusGeometry(0.9 - i * 0.15, 0.2, 8, 16), sm); tor.rotation.x = Math.PI / 2; tor.position.y = 0.2 + i * 0.34; gg.add(tor); }
      const bee = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffc820 })); bee.position.set(1.4, 1.6, 0); const piv = new THREE.Group(); piv.add(bee); gg.add(piv); W.hive = piv;
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 48){ // 태엽 장난감 병정의 다락: 길에서 먼 곳에 태엽이 도는 커다란 장난감 병정
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 1.3, 10), new THREE.MeshStandardMaterial({ color: 0xd8384a })); coat.position.y = 0.9; gg.add(coat);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf0c8a0 })); head.position.y = 1.85; gg.add(head); const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.33, 0.7, 10), new THREE.MeshStandardMaterial({ color: 0x1a1a2a })); hat.position.y = 2.4; gg.add(hat);
      const key2 = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.07, 6, 12), new THREE.MeshStandardMaterial({ color: 0xd8b060, metalness: 0.6 })); key2.position.set(0, 1.1, -0.7); gg.add(key2); W.toyS = key2;
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 49){ // 김 오르는 온천 골짜기: 길에서 먼 곳에 돌 테두리 노천탕과 피어오르는 김
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const w = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.12, 16), new THREE.MeshStandardMaterial({ color: 0x5ad0c8, emissive: 0x2a8a88, emissiveIntensity: 0.4, roughness: 0.1 })); w.position.y = 0.08; gg.add(w);
      for(let i = 0; i < 10; i++){ const a = i / 10 * Math.PI * 2; const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), new THREE.MeshStandardMaterial({ color: 0x7a7e80, flatShading: true })); st.position.set(Math.cos(a) * 0.95, 0.1, Math.sin(a) * 0.95); gg.add(st); }
      for(let i = 0; i < 4; i++){ const pf = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false })); pf.userData.ph = i / 4; gg.add(pf); W.steamP.push(pf); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 50){ // 모래성 바닷가: 길에서 먼 곳에 파랑 깃발이 펄럭이는 커다란 모래성
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const sm = new THREE.MeshStandardMaterial({ color: 0xe8c888, roughness: 0.95, flatShading: true });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.4, 8), sm); base.position.y = 0.2; gg.add(base); for(let i = 0; i < 4; i++){ const a = i / 4 * Math.PI * 2 + 0.78; const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.8, 8), sm); tw.position.set(Math.cos(a) * 0.65, 0.7, Math.sin(a) * 0.65); gg.add(tw); }
      const keep = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 1.3, 10), sm); keep.position.y = 1.0; gg.add(keep); const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.35), new THREE.MeshBasicMaterial({ color: 0x3a8aff, side: THREE.DoubleSide })); fl.geometry.translate(0.3, 0, 0); fl.position.y = 2.0; gg.add(fl); W.flagS = fl;
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 51){ // 달토끼 떡방아 언덕: 길에서 먼 곳에 떡메가 오르내리는 커다란 떡방아
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a34, flatShading: true });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.55, 1.0, 12), wood); body.position.y = 0.5; gg.add(body); const mochi = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshStandardMaterial({ color: 0xfffaf0 })); mochi.scale.y = 0.45; mochi.position.y = 1.02; gg.add(mochi);
      const pest = new THREE.Group(); pest.position.set(0, 1.2, 0); gg.add(pest); const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.7, 10), wood); hd.rotation.z = Math.PI / 2; hd.position.set(0, 0.6, 0); pest.add(hd); const hn = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 6), new THREE.MeshStandardMaterial({ color: 0xc8a070 })); hn.position.set(0.9, 0.6, 0); hn.rotation.z = Math.PI / 2; pest.add(hn); W.pestle = pest;
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 52){ // 구름 양털 목장: 길에서 먼 곳에 날개가 도는 풍차
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const wm = new THREE.MeshStandardMaterial({ color: 0xf8f4ea });
      const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 2.2, 10), wm); tw.position.y = 1.1; gg.add(tw); const cap = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.5, 10), new THREE.MeshStandardMaterial({ color: 0xc8443a })); cap.position.y = 2.45; gg.add(cap);
      const bl = new THREE.Group(); bl.position.set(0, 2.0, 0.45); gg.add(bl); for(let i = 0; i < 4; i++){ const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 2; const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.2, 0.03), wm); b.position.y = 0.6; arm.add(b); bl.add(arm); } W.millB = bl;
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 53){ // 도자기 가마 마을: 길에서 먼 곳에 연기 나는 벽돌 가마
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const bm = new THREE.MeshStandardMaterial({ color: 0x9a5a3a, flatShading: true });
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), bm); d.scale.set(1, 0.9, 1.3); gg.add(d);
      const f = new THREE.Mesh(new THREE.CircleGeometry(0.3, 10, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0xff8a2a, emissive: 0xff5a10, emissiveIntensity: 1.3 })); f.position.set(0, 0.01, 1.17); gg.add(f);
      const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.1, 8), bm); ch.position.set(0, 1.0, -0.6); gg.add(ch);
      for(let i = 0; i < 4; i++){ const pf = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), new THREE.MeshBasicMaterial({ color: 0xe8e0d8, transparent: true, opacity: 0.4, depthWrite: false })); pf.userData.k = i / 4; gg.add(pf); W.kilnS.push(pf); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 54){ // 팽이 도는 장날 마당: 길에서 먼 곳에 빙글빙글 도는 큰 팽이
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const sp = new THREE.Group(); gg.add(sp);
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.2, 14), new THREE.MeshStandardMaterial({ color: 0xd83a3a, roughness: 0.4 })); body.rotation.x = Math.PI; body.position.y = 0.6; sp.add(body);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.18, 14), new THREE.MeshStandardMaterial({ color: 0xf8e070 })); band.position.y = 1.25; sp.add(band);
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.4, 8), new THREE.MeshStandardMaterial({ color: 0x6a4a2a })); knob.position.y = 1.5; sp.add(knob); W.bigTop = sp;
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 55){ // 연꽃 징검다리 연못: 길에서 먼 곳에 연잎 못과 큰 연꽃
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group();
      const pond = new THREE.Mesh(new THREE.CircleGeometry(1.1, 20), new THREE.MeshStandardMaterial({ color: 0x5aa8c8, roughness: 0.1 })); pond.rotation.x = -Math.PI / 2; pond.position.y = 0.03; gg.add(pond);
      const fl = new THREE.Group(); fl.position.y = 0.1; gg.add(fl); for(let i = 0; i < 8; i++){ const pt = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffb0d0 })); pt.scale.set(0.6, 1.5, 0.6); const a = i / 8 * Math.PI * 2; pt.position.set(Math.cos(a) * 0.14, 0.18, Math.sin(a) * 0.14); pt.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); fl.add(pt); } W.lotus = fl;
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 56){ // 비눗방울 빨래터: 길에서 먼 곳에 펄럭이는 빨랫줄
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const wood = new THREE.MeshStandardMaterial({ color: 0x7a5a3a });
      for(const px of [-1, 1]){ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.6, 6), wood); p.position.set(px, 0.8, 0); gg.add(p); }
      const cols = [0xffffff, 0xa8d8ff, 0xffc8e0]; for(let i = 0; i < 3; i++){ const h = new THREE.Group(); h.position.set(-0.6 + i * 0.6, 1.5, 0); const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.6), new THREE.MeshStandardMaterial({ color: cols[i], side: THREE.DoubleSide })); sh.position.y = -0.3; h.add(sh); h.userData.ph = i; gg.add(h); W.sheets.push(h); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 57){ // 대숲 바람 소리 길: 길에서 먼 곳에 흔들리는 대나무 무리
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0x6a9a4a });
      for(let i = 0; i < 7; i++){ const st = new THREE.Group(); const a = i / 7 * Math.PI * 2; st.position.set(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5); const h = 2 + (i % 3) * 0.5; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, h, 6), m); c.position.y = h / 2; st.add(c); st.userData.ph = i; gg.add(st); W.bamb.push(st); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 58){ // 계단식 녹차 밭: 길에서 먼 곳에 층층이 쌓인 작은 차밭 언덕
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const soil = new THREE.MeshStandardMaterial({ color: 0x8a6a42 }); const tea = new THREE.MeshStandardMaterial({ color: 0x4a9a3a });
      for(let i = 0; i < 3; i++){ const rr = 1.0 - i * 0.28; const tier = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr + 0.05, 0.28, 16), soil); tier.position.y = 0.14 + i * 0.28; gg.add(tier); const hedge = new THREE.Mesh(new THREE.TorusGeometry(rr - 0.06, 0.08, 6, 20), tea); hedge.rotation.x = Math.PI / 2; hedge.position.y = 0.3 + i * 0.28; gg.add(hedge); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 59){ // 고추잠자리 단풍 들판: 길에서 먼 곳에 단풍나무 한 그루
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const bark = new THREE.MeshStandardMaterial({ color: 0x5a3a26 }); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.4, 7), bark); tr.position.y = 0.7; gg.add(tr);
      [0xd8503a, 0xe8843a, 0xf0b84a, 0xc8402e, 0xe86a3a].forEach((c, i) => { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), new THREE.MeshStandardMaterial({ color: c, flatShading: true })); const a = i / 5 * Math.PI * 2; b.position.set(i ? Math.cos(a) * 0.45 : 0, i ? 1.5 : 2.0, i ? Math.sin(a) * 0.45 : 0); gg.add(b); });
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 60){ // 눈썰매 타는 언덕: 길에서 먼 곳에 눈사람 하나
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const sn = new THREE.MeshStandardMaterial({ color: 0xf4f8ff }); [[0.6, 0.55], [0.42, 1.35], [0.3, 1.95]].forEach(([r, y]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), sn); b.position.y = y; gg.add(b); });
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.3, 8), new THREE.MeshStandardMaterial({ color: 0xff8a2a })); nose.rotation.x = Math.PI / 2; nose.position.set(0, 1.95, 0.42); gg.add(nose);
      const sc = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.07, 6, 16), new THREE.MeshStandardMaterial({ color: 0xe83a3a })); sc.rotation.x = Math.PI / 2; sc.position.y = 1.68; gg.add(sc);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 61){ // 얼음 낚시 호수: 길에서 먼 곳에 세모 낚시 천막
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const tent = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.4, 4), new THREE.MeshStandardMaterial({ color: 0xf08a2a, flatShading: true })); tent.position.y = 0.7; tent.rotation.y = Math.PI / 4; gg.add(tent);
      const hole = new THREE.Mesh(new THREE.CircleGeometry(0.3, 14), new THREE.MeshStandardMaterial({ color: 0x1a4a6a })); hole.rotation.x = -Math.PI / 2; hole.position.set(1.2, 0.03, 0.3); gg.add(hole);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 62){ // 벚꽃 흩날리는 강둑: 길에서 먼 곳에 분홍 벚나무 한 그루
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 1.3, 7), new THREE.MeshStandardMaterial({ color: 0x5a3a2a })); tr.position.y = 0.65; gg.add(tr);
      [0xffc8d8, 0xffb0c8, 0xffe0ea, 0xffa8c0, 0xffd0e0].forEach((c, i) => { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), new THREE.MeshStandardMaterial({ color: c, flatShading: true })); const a = i / 5 * Math.PI * 2; b.position.set(i ? Math.cos(a) * 0.5 : 0, i ? 1.45 : 1.9, i ? Math.sin(a) * 0.5 : 0); gg.add(b); });
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 63){ // 여름밤 수박 원두막: 길에서 먼 곳에 작은 원두막(기둥 넷+초가 지붕)
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const wood = new THREE.MeshStandardMaterial({ color: 0x8a6a42 }); for(const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]){ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 5), wood); p.position.set(x, 0.75, z); gg.add(p); }
      const floor = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 1.2), wood); floor.position.y = 0.7; gg.add(floor); const roof = new THREE.Mesh(new THREE.ConeGeometry(1.0, 0.6, 4), new THREE.MeshStandardMaterial({ color: 0xd8b860, flatShading: true })); roof.position.y = 1.75; roof.rotation.y = Math.PI / 4; gg.add(roof);
      const mel = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), new THREE.MeshStandardMaterial({ color: 0x2a8a3a })); mel.position.set(0.9, 0.22, 0.6); gg.add(mel);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 64){ // 가을 운동회 운동장: 길에서 먼 곳에 장대 위 박 바구니+만국기 줄
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.2, 6), new THREE.MeshStandardMaterial({ color: 0xf4f4f4 })); pole.position.y = 1.1; gg.add(pole);
      const bak = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), new THREE.MeshStandardMaterial({ color: 0xf0e8d0 })); bak.position.y = 2.35; gg.add(bak);
      const cols = [0xe83a3a, 0x2a6ae8, 0xf0c040, 0x3aa84a]; for(let i = 0; i < 6; i++){ const f = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 3), new THREE.MeshStandardMaterial({ color: cols[i % 4] })); f.position.set(-0.3 - i * 0.22, 2.0 - i * 0.18, 0); f.rotation.z = Math.PI; gg.add(f); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 65){ // 감나무 마을 까치밥: 길에서 먼 곳에 주홍 감이 열린 감나무
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 1.4, 6), new THREE.MeshStandardMaterial({ color: 0x5a3a2a })); tr.position.y = 0.7; gg.add(tr);
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), new THREE.MeshStandardMaterial({ color: 0xb8782a, flatShading: true })); crown.position.y = 1.6; gg.add(crown);
      const fm = new THREE.MeshStandardMaterial({ color: 0xf07a20, emissive: 0x803010, emissiveIntensity: 0.3 }); for(let i = 0; i < 8; i++){ const a = i / 8 * 6.28; const f = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), fm); f.position.set(Math.cos(a) * 0.7, 1.4 + (i % 3) * 0.2, Math.sin(a) * 0.7); gg.add(f); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 66){ // 눈 내리는 우체국 언덕: 길에서 먼 곳에 빨간 우체통
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const red = new THREE.MeshStandardMaterial({ color: 0xd83a3a }); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1.1, 14), red); body.position.y = 0.55; gg.add(body);
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), red); top.position.y = 1.1; gg.add(top); const snow = new THREE.Mesh(new THREE.SphereGeometry(0.33, 12, 4, 0, Math.PI * 2, 0, Math.PI / 3), new THREE.MeshStandardMaterial({ color: 0xffffff })); snow.position.y = 1.15; gg.add(snow);
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.05), new THREE.MeshStandardMaterial({ color: 0x2a2a2a })); slot.position.set(0, 0.85, 0.34); gg.add(slot);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 67){ // 동지 팥죽 끓는 부엌: 길에서 먼 곳에 김 나는 가마솥
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const iron = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.5, metalness: 0.4 }); const pot = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 8, 0, Math.PI * 2, Math.PI / 2.4, Math.PI / 1.8), iron); pot.position.y = 0.55; gg.add(pot);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.06, 6, 18), iron); rim.rotation.x = Math.PI / 2; rim.position.y = 0.68; gg.add(rim); const juk = new THREE.Mesh(new THREE.CircleGeometry(0.5, 16), new THREE.MeshStandardMaterial({ color: 0x8a2a2a })); juk.rotation.x = -Math.PI / 2; juk.position.y = 0.62; gg.add(juk);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.7, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0x9a8a7a })); base.position.y = 0.15; gg.add(base);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 68){ // 설날 연날리기 강둑: 길에서 먼 곳에 얼레와 높이 뜬 방패연
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a32 }); const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.5, 8), wood); reel.rotation.z = Math.PI / 2; reel.position.y = 0.5; gg.add(reel);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 6), wood); post.position.y = 0.3; gg.add(post);
      const kite = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1), new THREE.MeshStandardMaterial({ color: 0xf8f4ec, side: THREE.DoubleSide })); kite.position.set(0.6, 2.6, 0); kite.rotation.y = 0.4; gg.add(kite);
      const dot = new THREE.Mesh(new THREE.CircleGeometry(0.22, 14), new THREE.MeshStandardMaterial({ color: 0xd83a3a, side: THREE.DoubleSide })); dot.position.set(0.6, 2.75, 0.01); dot.rotation.y = 0.4; gg.add(dot);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 69){ // 정월 대보름 쥐불놀이 들판: 길에서 먼 곳에 달집(장작 원뿔+불빛)
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const straw = new THREE.MeshStandardMaterial({ color: 0xc8a050 }); const cone = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.6, 8), straw); cone.position.y = 0.8; gg.add(cone);
      const fire = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.7, 6), new THREE.MeshBasicMaterial({ color: 0xff7a2a, toneMapped: false })); fire.position.y = 1.85; gg.add(fire);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 70){ // 봄비 내리는 모내기 논: 길에서 먼 곳에 허수아비
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const wood = new THREE.MeshStandardMaterial({ color: 0x8a6a42 }); const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.8, 6), wood); post.position.y = 0.9; gg.add(post);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 6), wood); arm.rotation.z = Math.PI / 2; arm.position.y = 1.4; gg.add(arm); const body = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.8, 8), new THREE.MeshStandardMaterial({ color: 0xc8a050 })); body.position.y = 1.15; gg.add(body);
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0xd8b870 })); hat.position.y = 1.95; gg.add(hat);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 71){ // 단오 그네 뛰는 창포 마을: 길에서 먼 곳에 큰 그네(기둥 둘+가로대+줄+발판)
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a32 }); for(const sx of [-0.7, 0.7]){ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.4, 6), wood); p.position.set(sx, 1.2, 0); gg.add(p); }
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 6), wood); bar.rotation.z = Math.PI / 2; bar.position.y = 2.35; gg.add(bar); const rope = new THREE.MeshStandardMaterial({ color: 0xe8d8a8 }); for(const sx of [-0.25, 0.25]){ const r = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.7, 4), rope); r.position.set(sx, 1.5, 0); gg.add(r); }
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.22), wood); seat.position.y = 0.65; gg.add(seat);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 72){ // 칠석 오작교 은하수 강: 길에서 먼 곳에 까치 둥지 얹힌 나무
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.8, 6), new THREE.MeshStandardMaterial({ color: 0x5a3a22 })); tr.position.y = 0.9; gg.add(tr);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), new THREE.MeshStandardMaterial({ color: 0x2a5a3a })); crown.position.y = 2.0; gg.add(crown); const nest = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.1, 6, 12), new THREE.MeshStandardMaterial({ color: 0x8a6a42 })); nest.rotation.x = Math.PI / 2; nest.position.y = 2.75; gg.add(nest);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 73){ // 백중 호미씻이 잔치 마당: 길에서 먼 곳에 농기 깃대
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.0, 6), new THREE.MeshStandardMaterial({ color: 0x6a4a2a })); pole.position.y = 1.5; gg.add(pole);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.4), new THREE.MeshStandardMaterial({ color: 0xf4f0e4, side: THREE.DoubleSide })); flag.position.set(0.38, 2.2, 0); gg.add(flag); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 6), new THREE.MeshStandardMaterial({ color: 0xd83a3a })); tip.position.y = 3.2; gg.add(tip);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 74){ // 추석 보름달 강강술래 언덕: 길에서 먼 곳에 둥근 보름달 언덕
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const hill = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6a8a3a })); gg.add(hill);
      const moon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff0b0 })); moon.position.y = 2.2; gg.add(moon);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 75){ // 상강 서리 내린 국화 정원: 길에서 먼 곳에 국화 탑
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const cols = [0xf8d84a, 0xf8f4ff, 0xa86ad8];
      for(let i = 0; i < 3; i++){ const b = new THREE.Mesh(new THREE.SphereGeometry(0.7 - i * 0.18, 10, 8), new THREE.MeshStandardMaterial({ color: cols[i] })); b.position.y = 0.5 + i * 0.75; gg.add(b); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 76){ // 입동 김장하는 장독대: 길에서 먼 곳에 장독 셋
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group();
      for(let i = 0; i < 3; i++){ const j = new THREE.Mesh(new THREE.SphereGeometry(0.45 - i * 0.08, 10, 8), new THREE.MeshStandardMaterial({ color: 0x5a3a2a })); j.scale.y = 1.2; j.position.set(-0.5 + i * 0.5, 0.5, (i % 2) * 0.3); gg.add(j); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 77){ // 소설 첫눈 오는 기와 골목: 길에서 먼 곳에 눈사람
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const wm = new THREE.MeshStandardMaterial({ color: 0xf8fbff });
      const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), wm); b1.position.y = 0.55; gg.add(b1); const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), wm); b2.position.y = 1.35; gg.add(b2);
      const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 14), new THREE.MeshStandardMaterial({ color: 0x1a1a22 })); hat.position.y = 1.72; gg.add(hat);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 78){ // 대설 군고구마 익는 장터: 길에서 먼 곳에 군고구마 통
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const dm = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.5 });
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.0, 14), dm); d.position.y = 0.5; gg.add(d); const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 6), dm); pipe.position.set(0.25, 1.4, 0); gg.add(pipe);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.05), new THREE.MeshBasicMaterial({ color: 0xff8a3a })); glow.position.set(0, 0.45, 0.5); gg.add(glow);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 79){ // 소한 글 읽는 서당: 길에서 먼 곳에 작은 서안과 펼친 책
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const wm = new THREE.MeshStandardMaterial({ color: 0x6a4a2a });
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 0.6), wm); top.position.y = 0.5; gg.add(top); for(const sx of [-0.5, 0.5]){ const lg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.5), wm); lg.position.set(sx, 0.25, 0); gg.add(lg); }
      const bk = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 0.4), new THREE.MeshStandardMaterial({ color: 0xf4ecd8 })); bk.position.y = 0.58; gg.add(bk);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 80){ // 대한 얼음 축제 열린 강가: 길에서 먼 곳에 얼음 조각상
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const im = new THREE.MeshStandardMaterial({ color: 0xc8ecff, transparent: true, opacity: 0.8, roughness: 0.1 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.3, 0.9), im); base.position.y = 0.15; gg.add(base); const body = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.4, 6), im); body.position.y = 1.0; gg.add(body);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 81){ // 입춘 대길 붙이는 한옥 대문: 길에서 먼 곳에 입춘첩 붙은 작은 대문
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const wm = new THREE.MeshStandardMaterial({ color: 0x7a4a2a });
      for(const sx of [-0.5, 0.5]){ const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.3, 0.14), wm); p.position.set(sx, 0.65, 0); gg.add(p); const d = new THREE.Mesh(new THREE.BoxGeometry(0.44, 1.0, 0.06), wm); d.position.set(sx * 0.5, 0.55, 0); gg.add(d); const c = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, 0.02), new THREE.MeshStandardMaterial({ color: 0xf8f0dc })); c.position.set(sx * 0.5, 0.8, 0.05); gg.add(c); }
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.6), new THREE.MeshStandardMaterial({ color: 0x3a3a48 })); roof.position.y = 1.4; gg.add(roof);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 82){ // 우수 얼음 풀리는 개울: 길에서 먼 곳에 징검다리 돌 셋
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const wm = new THREE.MeshStandardMaterial({ color: 0x5ab8d8, transparent: true, opacity: 0.8 }); const pool = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.06, 16), wm); pool.position.y = 0.03; gg.add(pool);
      for(let i = 0; i < 3; i++){ const st = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.18, 7), new THREE.MeshStandardMaterial({ color: 0x9a9488 })); st.position.set(-0.5 + i * 0.5, 0.1, (i % 2) * 0.2 - 0.1); gg.add(st); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 83){ // 경칩 개구리 깨는 논두렁: 길에서 먼 곳에 작은 웅덩이+개구리 알+개구리
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const pool = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.85, 0.06, 14), new THREE.MeshStandardMaterial({ color: 0x5a8a6a, transparent: true, opacity: 0.85 })); pool.position.y = 0.03; gg.add(pool);
      const egg = new THREE.MeshStandardMaterial({ color: 0xe8f0e0, transparent: true, opacity: 0.8 }); for(let i = 0; i < 7; i++){ const e = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), egg); e.position.set(Math.cos(i * 0.9) * 0.3, 0.08, Math.sin(i * 0.9) * 0.25); gg.add(e); }
      const fr = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshStandardMaterial({ color: 0x6ab83a })); fr.scale.set(1, 0.6, 1.2); fr.position.set(0.55, 0.12, 0.2); gg.add(fr);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 84){ // 춘분 해와 달이 반반인 마당: 길에서 먼 곳에 해달 장대 하나
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.2, 6), new THREE.MeshStandardMaterial({ color: 0x8a5a2a })); pole.position.y = 1.1; gg.add(pole);
      const sun = new THREE.Mesh(new THREE.CircleGeometry(0.4, 16, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0xf8b83a, side: THREE.DoubleSide })); sun.rotation.z = Math.PI / 2; sun.position.y = 2.3; gg.add(sun);
      const moon = new THREE.Mesh(new THREE.CircleGeometry(0.4, 16, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0x3a4a8a, side: THREE.DoubleSide })); moon.rotation.z = -Math.PI / 2; moon.position.y = 2.3; gg.add(moon);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 85){ // 청명 버들피리 부는 들판: 길에서 먼 곳에 버드나무 한 그루
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.6, 6), new THREE.MeshStandardMaterial({ color: 0x6a5a3a })); tr.position.y = 0.8; gg.add(tr);
      const lm = new THREE.MeshStandardMaterial({ color: 0x9ad86a }); for(let k = 0; k < 8; k++){ const a = k / 8 * Math.PI * 2; const br = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 3), lm); br.position.set(Math.cos(a) * 0.45, 1.1, Math.sin(a) * 0.45); br.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25); gg.add(br); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 86){ // 곡우 봄비 머금은 차밭: 길에서 먼 곳에 둥근 차나무 이랑 셋
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const tm = new THREE.MeshStandardMaterial({ color: 0x3a8a4a, flatShading: true });
      for(let i = 0; i < 3; i++){ const row = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.1, 4, 8), tm); row.rotation.z = Math.PI / 2; row.position.set(0, 0.22, -0.5 + i * 0.5); gg.add(row); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 87){ // 입하 이팝꽃 흐드러진 고갯길: 길에서 먼 곳에 하얀 이팝나무 한 그루
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.3, 6), new THREE.MeshStandardMaterial({ color: 0x6a5a4a })); tr.position.y = 0.65; gg.add(tr);
      const wm = new THREE.MeshStandardMaterial({ color: 0xfbfbf4, flatShading: true }); for(let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2; const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), wm); b.position.set(Math.cos(a) * 0.4, 1.5 + (i % 2) * 0.2, Math.sin(a) * 0.4); gg.add(b); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 88){ // 소만 보리 익는 물레방앗간: 길에서 먼 곳에 맷돌 하나와 보릿단 둘
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const sm = new THREE.MeshStandardMaterial({ color: 0x8a8a84, flatShading: true });
      for(let i = 0; i < 2; i++){ const st = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.22, 14), sm); st.position.y = 0.11 + i * 0.24; gg.add(st); }
      const hm = new THREE.MeshStandardMaterial({ color: 0xd8b84a }); for(const x of [-0.8, 0.8]){ const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.8, 8), hm); sh.position.set(x, 0.4, 0.3); gg.add(sh); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 89){ // 망종 모내기 한창인 들녘: 길에서 먼 곳에 허수아비 하나와 모판
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const wd = new THREE.MeshStandardMaterial({ color: 0x6a4a2a });
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 5), wd); pole.position.y = 0.9; gg.add(pole); const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 5), wd); arm.rotation.z = Math.PI / 2; arm.position.y = 1.3; gg.add(arm);
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshStandardMaterial({ color: 0xe8d8a8 })); hd.position.y = 1.85; gg.add(hd);
      const tray = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, 0.5), new THREE.MeshStandardMaterial({ color: 0x6ab84a })); tray.position.set(0.7, 0.06, 0.3); gg.add(tray);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 96){ // 추분 낮과 밤이 같은 메밀꽃 들판: 길에서 먼 곳에 하얀 메밀꽃 밭과 반달 등
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const fm = new THREE.MeshStandardMaterial({ color: 0xf8f6ee }); for(let i = 0; i < 18; i++){ const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.1, 0), fm); f.position.set(-0.6 + (i % 6) * 0.24, 0.12, -0.3 + Math.floor(i / 6) * 0.3); gg.add(f); }
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 5), new THREE.MeshStandardMaterial({ color: 0x6a4a2a })); post.position.set(0.8, 0.4, 0); gg.add(post);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd86a })); lamp.position.set(0.8, 0.85, 0); gg.add(lamp);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 95){ // 백로 이슬 맺힌 포도밭: 길에서 먼 곳에 포도 시렁 한 줄
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const wm = new THREE.MeshStandardMaterial({ color: 0x7a5a3a }); const lm = new THREE.MeshStandardMaterial({ color: 0x5a9a3a }); const pm = new THREE.MeshStandardMaterial({ color: 0x6a3a8a });
      for(const x of [-0.6, 0.6]){ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.7, 5), wm); p.position.set(x, 0.35, 0); gg.add(p); }
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.5), lm); top.position.y = 0.72; gg.add(top);
      for(let i = 0; i < 4; i++){ const c = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 6), pm); c.rotation.x = Math.PI; c.position.set(-0.45 + i * 0.3, 0.52, 0.12); gg.add(c); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 94){ // 처서 모기 입 비뚤어지는 마당: 길에서 먼 곳에 고추 널린 멍석과 모깃불 연기
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const mat = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 0.9), new THREE.MeshStandardMaterial({ color: 0xd8b878 })); mat.position.y = 0.02; gg.add(mat);
      const pm = new THREE.MeshStandardMaterial({ color: 0xd8301e }); for(let i = 0; i < 14; i++){ const p = new THREE.Mesh(new THREE.SphereGeometry(0.05, 5, 4), pm); p.scale.set(1, 1, 2.4); p.position.set(-0.55 + (i % 7) * 0.18, 0.06, -0.2 + Math.floor(i / 7) * 0.4); gg.add(p); }
      const sm = new THREE.MeshStandardMaterial({ color: 0xe8e4f0, transparent: true, opacity: 0.55 }); for(let i = 0; i < 3; i++){ const s = new THREE.Mesh(new THREE.SphereGeometry(0.18 + i * 0.08, 6, 5), sm); s.position.set(0.9, 0.3 + i * 0.35, 0.2); gg.add(s); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 93){ // 입추 첫 귀뚜라미 우는 툇마루: 길에서 먼 곳에 둥근 초가지붕 집 한 채와 억새
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const wall = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 0.8), new THREE.MeshStandardMaterial({ color: 0xd8cca8 })); wall.position.y = 0.25; gg.add(wall);
      const roof = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb89a5a })); roof.scale.set(1, 0.45, 0.7); roof.position.y = 0.5; gg.add(roof);
      for(let i = 0; i < 5; i++){ const s = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.7, 4), new THREE.MeshStandardMaterial({ color: 0xc8b878 })); s.position.set(0.9 + (i % 3) * 0.1, 0.35, -0.2 + i * 0.1); gg.add(s); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 92){ // 대서 무더위 피하는 계곡 평상: 길에서 먼 곳에 작은 평상과 파라솔, 옆으로 흐르는 물
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const wd = new THREE.MeshStandardMaterial({ color: 0xb8844a }); const wt = new THREE.MeshStandardMaterial({ color: 0x6ac8e8, transparent: true, opacity: 0.8 });
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.8), wd); top.position.y = 0.35; gg.add(top); for(const [x, z] of [[-0.48, -0.32], [0.48, -0.32], [-0.48, 0.32], [0.48, 0.32]]){ const l = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.35, 0.07), wd); l.position.set(x, 0.17, z); gg.add(l); }
      const wa = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.04, 0.5), wt); wa.position.set(0, 0.03, 0.75); gg.add(wa);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 5), new THREE.MeshStandardMaterial({ color: 0xeeeeee })); pole.position.set(0.3, 0.7, 0); gg.add(pole); const um = new THREE.Mesh(new THREE.ConeGeometry(0.7, 0.35, 10), new THREE.MeshStandardMaterial({ color: 0xf86a5a })); um.position.set(0.3, 1.4, 0); gg.add(um);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 91){ // 소서 장맛비 쏟아지는 처마 밑: 길에서 먼 곳에 작은 한옥 한 채(흰 벽·검은 기와지붕·들린 추녀)
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const wl = new THREE.MeshStandardMaterial({ color: 0xece4d4 }); const rf = new THREE.MeshStandardMaterial({ color: 0x3e424c, flatShading: true }); const wd = new THREE.MeshStandardMaterial({ color: 0x7a4a2a });
      const wall = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 0.8), wl); wall.position.y = 0.3; gg.add(wall); for(const x of [-0.68, 0, 0.68]){ const p = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.6, 0.07), wd); p.position.set(x, 0.3, 0.42); gg.add(p); }
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.9, 3, 1), rf); roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI; roof.scale.set(1, 1, 0.6); roof.position.y = 0.85; gg.add(roof);
      for(const sx of [-1, 1]){ const t = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.35, 5), rf); t.position.set(sx * 1.0, 0.65, 0.45); t.rotation.z = -sx * 0.9; gg.add(t); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  if(act === 90){ // 하지 가장 긴 낮의 해바라기 언덕: 길에서 먼 곳에 큰 해바라기 셋과 원두막
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const st = new THREE.MeshStandardMaterial({ color: 0x5a8a3a }); const pt = new THREE.MeshStandardMaterial({ color: 0xf8c83a }); const ct = new THREE.MeshStandardMaterial({ color: 0x5a3a1a });
      for(let i = 0; i < 3; i++){ const x = -0.5 + i * 0.5, h = 1.4 + (i % 2) * 0.4; const s = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, h, 5), st); s.position.set(x, h / 2, 0); gg.add(s); const f = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 12), pt); f.rotation.x = Math.PI / 2.4; f.position.set(x, h, 0.05); gg.add(f); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 10), ct); c.rotation.x = Math.PI / 2.4; c.position.set(x, h + 0.01, 0.08); gg.add(c); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); }
  }
  W.obs = null;
  if(act === 31){ // 유성우 천문대: 길에서 먼 곳에 둥근 돔 천문대, 위로 별똥별이 지나가요
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const st = new THREE.MeshStandardMaterial({ color: 0xd8d4e4, roughness: 0.8, flatShading: true }); const dm = new THREE.MeshStandardMaterial({ color: 0x6a6a9a, roughness: 0.5, metalness: 0.3, flatShading: true }); const br = new THREE.MeshStandardMaterial({ color: 0xc8963a, metalness: 0.6, roughness: 0.3 });
      const c = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.4, 1.6, 14), st); c.position.y = 0.8; c.castShadow = true; gg.add(c); const dome = new THREE.Group(); dome.position.y = 1.6; gg.add(dome); dome.add(new THREE.Mesh(new THREE.SphereGeometry(1.3, 16, 8, 0.3, Math.PI * 2 - 0.6, 0, Math.PI / 2), dm)); const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 2, 10), br); tb.position.set(0, 0.8, 0.5); tb.rotation.x = 0.7; dome.add(tb);
      const streaks = []; for(let i = 0; i < 3; i++){ const m = new THREE.Mesh(new THREE.CylinderGeometry(0, 0.06, 1.8, 5), new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0, depthWrite: false })); m.rotation.z = Math.PI / 2 + 0.5; gg.add(m); streaks.push({ m, k: -i * 0.7 }); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); W.obs = { dome, streaks }; }
  }
  W.aurora = null;
  if(act === 30){ // 오로라 빙하 정상: 길에서 먼 곳에 하얀 빙하 봉우리, 위로 흐르는 초록·보랏빛 오로라 띠
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const ice = new THREE.MeshStandardMaterial({ color: 0xeef6fc, roughness: 0.6, flatShading: true }); const blue = new THREE.MeshStandardMaterial({ color: 0x9fd0f0, roughness: 0.3, flatShading: true });
      const pk = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.6, 6), ice); pk.position.y = 1.8; pk.castShadow = true; gg.add(pk); for(const [x, z, h] of [[1.3, 0.6, 2.2], [-1.2, 0.4, 2.6], [0.4, -1.1, 1.8]]){ const c = new THREE.Mesh(new THREE.ConeGeometry(0.8, h, 5), blue); c.position.set(x, h / 2, z); c.castShadow = true; gg.add(c); }
      const ribbons = []; for(let i = 0; i < 3; i++){ const geo = new THREE.PlaneGeometry(7, 1.6, 24, 1); const m = new THREE.MeshBasicMaterial({ color: [0x1ac880, 0x2a8ae0, 0x7a4ae0][i], transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }); const rb = new THREE.Mesh(geo, m); rb.position.set(0, 2.4 + i * 0.55, -1.8 - i * 0.35); gg.add(rb); ribbons.push({ rb, base: geo.attributes.position.array.slice(), ph: i * 1.7 }); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); W.aurora = { ribbons }; }
  }
  W.festlan = null;
  if(act === 28){ // 등불 축제 거리: 길에서 먼 곳에 붉은 등불 누각, 하늘로 천천히 떠오르는 풍등
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const red = new THREE.MeshStandardMaterial({ color: 0xa8302a, roughness: 0.7, flatShading: true }), roof = new THREE.MeshStandardMaterial({ color: 0x2a2a3a, roughness: 0.7, flatShading: true }), lm = new THREE.MeshBasicMaterial({ color: 0xff7a3a });
      for(let f = 0; f < 3; f++){ const w = 1.6 - f * 0.4; const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, w), red); b.position.y = 0.45 + f * 1.15; b.castShadow = true; gg.add(b); const r = new THREE.Mesh(new THREE.ConeGeometry(w * 0.95, 0.4, 4), roof); r.rotation.y = Math.PI / 4; r.position.y = 1.1 + f * 1.15; gg.add(r);
        for(const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]){ const l = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), lm); l.scale.y = 1.3; l.position.set(x * w * 0.62, 0.75 + f * 1.15, z * w * 0.62); gg.add(l); } }
      const lans = []; for(let i = 0; i < 10; i++){ const n = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: i % 2 ? 0xffb060 : 0xff8a3a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); n.scale.setScalar(0.5); n.userData = { a: i / 10 * 6.28, r: 0.8 + (i % 3) * 0.6 }; gg.add(n); lans.push(n); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); W.festlan = { lans }; }
  }
  W.cavesong = null;
  if(act === 27){ // 노래하는 동굴: 길에서 먼 곳에 입을 벌린 바위 동굴, 입구 앞 수정 파이프와 떠도는 음표
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const rk = new THREE.MeshStandardMaterial({ color: 0x5a6a78, roughness: 0.9, flatShading: true }), dk = new THREE.MeshBasicMaterial({ color: 0x0a1218 });
      const cry = new THREE.MeshStandardMaterial({ color: 0x8ad8ff, emissive: 0x3aa8d8, emissiveIntensity: 1.1, roughness: 0.25, flatShading: true });
      const hill = new THREE.Mesh(new THREE.DodecahedronGeometry(1.9, 0), rk); hill.scale.set(1.3, 1.0, 1.0); hill.position.y = 1.2; hill.castShadow = true; gg.add(hill);
      const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.8, 14, 0, Math.PI), dk); mouth.position.set(0, 0.35, 1.72); gg.add(mouth);
      for(let i = 0; i < 5; i++){ const h = 0.8 + Math.sin(i / 4 * Math.PI) * 1.2; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, h, 6), cry); p.position.set((i - 2) * 0.32, h / 2, 2.3); gg.add(p); }
      const notes = []; for(let i = 0; i < 7; i++){ const n = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: i % 2 ? 0xc8f0ff : 0x8ad8ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); n.scale.setScalar(0.45); n.userData = { a: i / 7 * 6.28, y: 2.2 + (i % 3) * 0.5 }; gg.add(n); notes.push(n); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); W.cavesong = { notes }; }
  }
  W.startree = null;
  if(act === 26){ // 별이 자라는 들판: 길에서 먼 빈터에 별 꽃봉오리가 맺힌 거대한 새싹 나무, 둘레 반딧불
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const stem = new THREE.MeshStandardMaterial({ color: 0x4a8a3a, roughness: 0.7, flatShading: true }), leaf = new THREE.MeshStandardMaterial({ color: 0x7ad86a, emissive: 0x2a5a2a, emissiveIntensity: 0.4, roughness: 0.6, flatShading: true, side: THREE.DoubleSide });
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.45, 4, 8), stem); st.position.y = 2; st.castShadow = true; gg.add(st);
      for(const sd of [-1, 1]){ const lf = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 6), leaf); lf.scale.set(1, 0.18, 0.55); lf.position.set(sd * 1.2, 3.6, 0); lf.rotation.z = sd * 0.45; gg.add(lf); }
      const bud = new THREE.Mesh(new THREE.OctahedronGeometry(0.75), new THREE.MeshBasicMaterial({ color: 0xffe070, toneMapped: false })); bud.position.y = 4.8; gg.add(bud);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xffe8a0, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(5.5); glow.position.y = 4.8; gg.add(glow);
      const flies = []; for(let i = 0; i < 14; i++){ const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xfff0a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); f.scale.setScalar(0.35); f.userData = { a: i / 14 * 6.28, r: 1.5 + (i % 4) * 0.6, y: 0.8 + (i % 5) * 0.7 }; gg.add(f); flies.push(f); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); W.startree = { bud, glow, flies }; }
  }
  W.fclock = null;
  if(act === 25){ // 시간이 멈춘 성: 길에서 먼 언덕 위 성과, 그 위 하늘에 멈춘 채 떠 있는 거대한 금빛 시계
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const st = new THREE.MeshStandardMaterial({ color: 0x8a7e78, roughness: 0.8, flatShading: true }), rf = new THREE.MeshStandardMaterial({ color: 0x4a3a5a, roughness: 0.7, flatShading: true });
      const keep = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), st); keep.position.y = 0.8; keep.castShadow = true; gg.add(keep);
      for(const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]){ const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 2.2, 8), st); tw.position.set(x * 0.95, 1.1, z * 0.95); tw.castShadow = true; gg.add(tw); const cn = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.8, 8), rf); cn.position.set(x * 0.95, 2.6, z * 0.95); gg.add(cn); }
      const ct = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.6, 0.8), st); ct.position.y = 2.4; gg.add(ct); const cr = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.0, 4), rf); cr.rotation.y = Math.PI / 4; cr.position.y = 3.7; gg.add(cr);
      const clk = new THREE.Group(); clk.position.y = 6.2; gg.add(clk); const gd = new THREE.MeshStandardMaterial({ color: 0xe8c060, metalness: 0.75, roughness: 0.3, emissive: 0x6a4a10, emissiveIntensity: 0.4 });
      clk.add(new THREE.Mesh(new THREE.CircleGeometry(1.3, 32), new THREE.MeshBasicMaterial({ color: 0xf8f0dc, side: THREE.DoubleSide }))); clk.add(new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.12, 8, 36), gd));
      for(let i = 0; i < 12; i++){ const a2 = i / 12 * Math.PI * 2; const b = new THREE.Mesh(new THREE.SphereGeometry(i % 3 ? 0.06 : 0.1, 6, 5), gd); b.position.set(Math.sin(a2) * 1.1, Math.cos(a2) * 1.1, 0.04); clk.add(b); }
      const hm = new THREE.MeshBasicMaterial({ color: 0x2a2430, side: THREE.DoubleSide }); const mh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.0, 0.05), hm); mh.geometry.translate(0, 0.45, 0.06); clk.add(mh); const hh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.65, 0.05), hm); hh.geometry.translate(0, 0.3, 0.08); hh.rotation.z = -2.2; clk.add(hh);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xffe0a0, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(5); clk.add(glow);
      const bits = []; for(let i = 0; i < 10; i++){ const b = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.04), st); b.userData = { a: i / 10 * 6.28, r: 1.9 + (i % 3) * 0.35, y: (i % 4) * 0.4 - 0.6 }; gg.add(b); bits.push(b); }
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); W.fclock = { clk, mh, bits }; }
  }
  W.whale = null;
  if(act === 24){ // 구름 고래 등: 지도 위 하늘을 천천히 헤엄치는 거대한 구름 고래, 숨구멍 물기둥
    const gg = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0x4a5e7a, roughness: 0.7, flatShading: true }), bel = new THREE.MeshStandardMaterial({ color: 0xe8eef8, roughness: 0.8, flatShading: true });
    const body = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), m); body.scale.set(3.2, 1.3, 1.5); body.castShadow = true; gg.add(body); const b2 = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI * 0.6, Math.PI * 0.4), bel); b2.scale.set(3.1, 1.3, 1.45); gg.add(b2);
    const tail = new THREE.Group(); tail.position.x = -3.0; gg.add(tail); const st = new THREE.Mesh(new THREE.ConeGeometry(0.7, 2.2, 8), m); st.rotation.z = -Math.PI / 2; st.position.x = -0.9; tail.add(st); for(const sd of [-1, 1]){ const f = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), m); f.scale.set(0.7, 0.12, 1.2); f.position.set(-2.0, 0.2, sd * 0.9); f.rotation.y = sd * 0.5; tail.add(f); }
    for(const sd of [-1, 1]){ const e = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshBasicMaterial({ color: 0x1a2030 })); e.position.set(2.3, 0.15, sd * 1.15); gg.add(e); }
    const spout = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.6, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false })); spout.rotation.x = Math.PI; spout.position.set(1.3, 1.9, 0); gg.add(spout);
    const cx = tiles.reduce((a, t) => a + t.x, 0) / tiles.length, cz = tiles.reduce((a, t) => a + t.z, 0) / tiles.length; gg.position.set(cx, TOPY + 4.5, cz); g.add(gg); W.whale = { gg, tail, spout, cx, cz }; }
  W.train = null;
  if(act === 23){ // 얼음 기차역: 지도 위를 둥글게 도는 선로와 작은 얼음 기차
    const spot = tiles.filter(t => !t.edge && t.c >= 7 && t.c <= COLS - 12 && t.r >= 5 && t.r <= ROWS - 6 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 2)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const R0 = 2.4; const ringM = new THREE.MeshStandardMaterial({ color: 0x8a98a8, metalness: 0.6, roughness: 0.3 });
      for(const rr of [R0 - 0.15, R0 + 0.15]){ const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.035, 4, 48), ringM); ring.rotation.x = Math.PI / 2; ring.position.y = 0.08; gg.add(ring); }
      for(let i = 0; i < 24; i++){ const a = i / 24 * 6.28; const sl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.5), new THREE.MeshStandardMaterial({ color: 0x5a4030 })); sl.position.set(Math.cos(a) * R0, 0.04, Math.sin(a) * R0); sl.rotation.y = -a; gg.add(sl); }
      const st = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.8), new THREE.MeshStandardMaterial({ color: 0x8a5a4a })); st.position.y = 0.4; st.castShadow = true; gg.add(st); const rf = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.5, 4), new THREE.MeshStandardMaterial({ color: 0xf4f8ff })); rf.position.y = 1.05; rf.rotation.y = Math.PI / 4; gg.add(rf);
      const cars = []; const cols = [0x2a4a7a, 0x8a3a3a, 0x2a4a7a]; for(let i = 0; i < 3; i++){ const c = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 0.32), new THREE.MeshStandardMaterial({ color: cols[i] })); c.castShadow = true; gg.add(c); cars.push(c); }
      const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false })); puff.scale.setScalar(0.8); gg.add(puff);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); W.train = { cars, puff, R0 }; }
  }
  W.pinwheel = null;
  if(act === 22){ // 종이 바람 마을: 길에서 먼 언덕에 거대한 종이 바람개비, 둘레를 나는 종이학
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const wood = new THREE.MeshStandardMaterial({ color: 0x7a5a3a, flatShading: true });
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 4.2, 8), wood); pole.position.y = 2.1; pole.castShadow = true; gg.add(pole);
      const wheel = new THREE.Group(); wheel.position.set(0, 4.2, 0.25); gg.add(wheel); const cols = [0xd84a4a, 0xf4ecd8, 0xe89a3a, 0x4a7ac8];
      for(let i = 0; i < 4; i++){ const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1.7, 0), new THREE.Vector3(1.1, 1.0, 0.25)]); geo.computeVertexNormals(); const b = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: cols[i], side: THREE.DoubleSide, roughness: 0.8 })); b.rotation.z = i * Math.PI / 2; b.castShadow = true; wheel.add(b); }
      wheel.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshStandardMaterial({ color: 0xe8b840, metalness: 0.5 })));
      const cranes = []; const pm = new THREE.MeshStandardMaterial({ color: 0xfff4e8, side: THREE.DoubleSide, roughness: 0.8 });
      for(let i = 0; i < 5; i++){ const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.35, 0, 0), new THREE.Vector3(0.35, 0, 0), new THREE.Vector3(0, 0.05, 0.3), new THREE.Vector3(0, 0.05, -0.3), new THREE.Vector3(0.35, 0, 0), new THREE.Vector3(-0.35, 0, 0)]); geo.computeVertexNormals(); const c = new THREE.Mesh(geo, pm); c.userData.ph = i / 5 * Math.PI * 2; gg.add(c); cranes.push(c); }
      gg.position.set(spot.x, TOPY, spot.z); gg.rotation.y = -0.3; g.add(gg); W.pinwheel = { wheel, cranes }; }
  }
  W.forge = null;
  if(act === 20){ // 별빛 대장간: 길에서 먼 빈터에 거대한 모루와 화덕 굴뚝, 굴뚝 위로 별똥별 불꽃
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const iron = new THREE.MeshStandardMaterial({ color: 0x3a3a44, metalness: 0.75, roughness: 0.35, flatShading: true }); const brick = new THREE.MeshStandardMaterial({ color: 0x8a4a3a, roughness: 0.9, flatShading: true });
      const hot = new THREE.MeshStandardMaterial({ color: 0x5a4a4a, metalness: 0.7, roughness: 0.3, emissive: 0xff7a20, emissiveIntensity: 0.6, flatShading: true });
      const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; gg.add(o); return o; };
      add(new THREE.BoxGeometry(1.6, 0.4, 1.1), iron, 0, 0.2, 0); add(new THREE.BoxGeometry(0.8, 0.7, 0.7), iron, 0, 0.75, 0); add(new THREE.BoxGeometry(2.2, 0.45, 1.0), hot, 0, 1.32, 0);
      const horn = add(new THREE.ConeGeometry(0.45, 1.2, 6), hot, 1.7, 1.36, 0); horn.rotation.z = Math.PI / 2;
      const ch = add(new THREE.CylinderGeometry(0.45, 0.6, 3.4, 8), brick, -1.6, 1.7, -0.9); add(new THREE.CylinderGeometry(0.55, 0.55, 0.2, 8), iron, -1.6, 3.45, -0.9);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xff9a40, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(3.4); glow.position.set(0, 1.6, 0.2); gg.add(glow);
      const sparks = []; for(let i = 0; i < 14; i++){ const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: i % 3 ? 0xffb050 : 0xfff0a0, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(0.25); sp.userData.ph = i / 14; gg.add(sp); sparks.push(sp); }
      const pl = new THREE.PointLight(0xff9a40, 6, 9, 1.4); pl.position.set(0, 2.2, 1); gg.add(pl);
      gg.position.set(spot.x, TOPY, spot.z); gg.rotation.y = -0.4; g.add(gg); W.forge = { glow, sparks, pl }; }
  }
  W.hang = null;
  if(act === 19){ // 거꾸로 숲: 하늘에 거꾸로 떠 있는 거대한 나무 섬(뿌리는 위, 잎은 아래)과 매달린 빛나는 열매
    const cx = (tiles.reduce((a, t) => a + t.x, 0) / tiles.length), cz = (tiles.reduce((a, t) => a + t.z, 0) / tiles.length); const gg = new THREE.Group();
    const bark = new THREE.MeshStandardMaterial({ color: 0x6a4a32, roughness: 0.9, flatShading: true }); const leafs = [0x4a8a4a, 0x5aa05a, 0x3a7a4a].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, flatShading: true }));
    const clod = new THREE.Mesh(new THREE.DodecahedronGeometry(2.4, 1), new THREE.MeshStandardMaterial({ color: 0x5a4030, roughness: 1, flatShading: true })); clod.scale.y = 0.45; clod.position.y = 3.2; gg.add(clod);
    const grassTop = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.2, 12), new THREE.MeshStandardMaterial({ color: 0x7aa86a, flatShading: true })); grassTop.position.y = 4.15; gg.add(grassTop);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.3, 3, 8), bark); trunk.position.y = 1.5; gg.add(trunk);
    for(let i = 0; i < 9; i++){ const a = i / 9 * Math.PI * 2; const r = new THREE.Mesh(new THREE.ConeGeometry(0.16, 2.2, 5), bark); r.position.set(Math.cos(a) * 1.4, 4.4, Math.sin(a) * 1.4); r.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); gg.add(r); }
    for(let i = 0; i < 12; i++){ const a = R() * 6.28, rr = R() * 1.6; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8 + R() * 0.6, 0), leafs[i % 3]); m.position.set(Math.cos(a) * rr, -0.2 - R() * 1.2, Math.sin(a) * rr); gg.add(m); }
    const frs = []; for(let i = 0; i < 7; i++){ const a = i / 7 * Math.PI * 2; const f = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshStandardMaterial({ color: 0xff8a3a, emissive: 0xff6a1a, emissiveIntensity: 0.9 })); f.position.set(Math.cos(a) * 1.6, -1.7 - (i % 3) * 0.3, Math.sin(a) * 1.6); gg.add(f); frs.push(f); }
    const pl = new THREE.PointLight(0xffb060, 5, 10, 1.4); pl.position.y = -2; gg.add(pl);
    gg.position.set(cx + 2, TOPY + 5.2, cz - 3.5); g.add(gg); W.hang = { g: gg, frs }; }
  W.rainbow = null;
  if(act === 18){ // 무지개 협곡: 협곡 위로 걸린 커다란 무지개 다리
    const cols = [0xff4a5a, 0xff9a40, 0xffd040, 0x4ad870, 0x3a9aff, 0x5a5aff, 0xb87aff]; const gg = new THREE.Group(); const cx = (tiles.reduce((a, t) => a + t.x, 0) / tiles.length), cz = (tiles.reduce((a, t) => a + t.z, 0) / tiles.length);
    cols.forEach((c, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(9 - i * 0.32, 0.17, 6, 64, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false })); gg.add(m); });
    gg.position.set(cx, TOPY - 0.5, cz - 4); g.add(gg); W.rainbow = gg; }
  W.kite = null;
  if(act === 17){ // 깨어난 하늘: 하늘 높이 나는 커다란 마름모 연과 땅으로 내려오는 연줄, 나풀대는 꼬리
    const spot = tiles.filter(t => !t.edge && t.kind !== 'void' && t.c >= 8 && t.c <= COLS - 12 && t.r >= 3 && t.r <= ROWS - 4).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ const gg = new THREE.Group(); const kite = new THREE.Group(); const mA = new THREE.MeshStandardMaterial({ color: 0xff7aa8, side: THREE.DoubleSide, roughness: 0.6, emissive: 0x401020 }), mB = new THREE.MeshStandardMaterial({ color: 0x7ad8ff, side: THREE.DoubleSide, roughness: 0.6, emissive: 0x102a40 });
      const tri = (x1, y1, x2, y2, m) => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(x1, y1); sh.lineTo(x2, y2); sh.lineTo(0, 0); return new THREE.Mesh(new THREE.ShapeGeometry(sh), m); };
      kite.add(tri(0, 1.2, -0.85, 0, mA)); kite.add(tri(0, 1.2, 0.85, 0, mB)); kite.add(tri(-0.85, 0, 0, -1.6, mB)); kite.add(tri(0.85, 0, 0, -1.6, mA));
      const tail = []; for(let i = 0; i < 7; i++){ const bow = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), i % 2 ? mA : mB); bow.scale.set(1.6, 0.6, 0.4); bow.position.y = -1.8 - i * 0.35; kite.add(bow); tail.push(bow); }
      kite.position.set(0, 5.5, 0); kite.rotation.x = -0.2; kite.scale.setScalar(1.6); gg.add(kite);
      const str = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.3, 0), new THREE.Vector3(0, 6.2, 0)]), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })); gg.add(str);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); W.kite = { kite, tail, str }; }
  }
  W.moon = null;
  if(act === 16){ // 잠든 별의 바다: 바다 위 높이 뜬 커다란 초승달과 물에 비친 달빛 길, 떠다니는 별
    const spot = tiles.filter(t => !t.edge && t.kind === 'water' && t.c >= 8 && t.c <= COLS - 10 && t.r >= 4 && t.r <= ROWS - 5).sort((a, b) => b.dr - a.dr)[0] || tiles.find(t => t.kind === 'water');
    if(spot){ const gg = new THREE.Group(); const mm = new THREE.MeshBasicMaterial({ color: 0xfff0b0, toneMapped: false }); const moon = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.38, 10, 36, Math.PI * 1.25), mm); moon.position.y = 4.2; moon.rotation.z = 0.9; gg.add(moon);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xfff0b0, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(5); glow.position.y = 4.2; gg.add(glow);
      const path = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 6), new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending })); path.rotation.x = -Math.PI / 2; path.position.set(0, -0.05, 2.5); gg.add(path);
      const stars = []; for(let i = 0; i < 7; i++){ const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mm); st.userData.a = i / 7 * Math.PI * 2; gg.add(st); stars.push(st); }
      const pl = new THREE.PointLight(0xfff0b0, 6, 12, 1.4); pl.position.y = 4; gg.add(pl);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); W.moon = { moon, glow, stars, path }; }
  }
  W.clock = null;
  if(act === 15){ // 별의 시계탑: 길에서 가장 먼 빈터에 높은 돌 시계탑, 문자판 바늘이 돌고 꼭대기에 별
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const st = new THREE.MeshStandardMaterial({ color: 0x8a86a8, roughness: 0.8, flatShading: true }); const br = new THREE.MeshStandardMaterial({ color: 0xc8984a, metalness: 0.7, roughness: 0.3 }); const roof = new THREE.MeshStandardMaterial({ color: 0x3a3a7a, roughness: 0.6, flatShading: true });
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.2, 1.1), st); body.position.y = 2.1; body.castShadow = true; gg.add(body); const cap = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.25, 1.35), br); cap.position.y = 4.25; gg.add(cap); const rf = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.4, 4), roof); rf.position.y = 5.05; rf.rotation.y = Math.PI / 4; gg.add(rf);
      const hands = []; for(const [ax, ay] of [[0, 1], [1, 0], [0, -1], [-1, 0]]){ const f = new THREE.Group(); f.position.set(ax * 0.56, 3.4, ay * 0.56); f.rotation.y = Math.atan2(ax, ay); const d = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({ color: 0xfff4d8, toneMapped: false })); f.add(d); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.04, 5, 24), br); f.add(rim); const h1 = new THREE.Group(), h2 = new THREE.Group(); const hm = new THREE.MeshBasicMaterial({ color: 0x2a2a4a }); const a1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.01), hm); a1.position.y = 0.15; h1.add(a1); const a2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.01), hm); a2.position.y = 0.1; h2.add(a2); h1.position.z = h2.position.z = 0.01; f.add(h1, h2); gg.add(f); hands.push(h1, h2); }
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), new THREE.MeshBasicMaterial({ color: 0xffe8a0, toneMapped: false })); star.position.y = 6.0; gg.add(star);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xd8c8ff, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(2.6); glow.position.y = 6.0; gg.add(glow);
      const pl = new THREE.PointLight(0xd8c8ff, 5, 9, 1.4); pl.position.y = 5.8; gg.add(pl);
      gg.position.set(spot.x, TOPY, spot.z); gg.rotation.y = -0.4; g.add(gg); W.clock = { hands, star, glow }; }
  }
  W.tome = null;
  if(act === 14){ // 구름 위 도서관: 길에서 가장 먼 땅에 하늘로 솟은 책 탑, 둘레를 도는 펼친 책들
    const spot = tiles.filter(t => !t.edge && t.kind !== 'void' && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const gg = new THREE.Group(); const cols = [0xb8423a, 0x3a6ab8, 0x4a9a6a, 0xd8a840, 0x7a4ab8, 0xe8dcc8]; let y = 0;
      for(let i = 0; i < 11; i++){ const h = 0.28 + R() * 0.12; const b = new THREE.Mesh(new THREE.BoxGeometry(1.5 - i * 0.07, h, 1.1 - i * 0.05), new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.7, flatShading: true })); b.position.y = y + h / 2; b.rotation.y = i * 0.35; b.castShadow = true; gg.add(b);
        const pg = new THREE.Mesh(new THREE.BoxGeometry(1.42 - i * 0.07, h * 0.7, 1.02 - i * 0.05), new THREE.MeshStandardMaterial({ color: 0xfff4e0, roughness: 0.8 })); pg.position.set(0.05, y + h / 2, 0); pg.rotation.y = i * 0.35; gg.add(pg); y += h; }
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), new THREE.MeshBasicMaterial({ color: 0x9fd8ff, toneMapped: false })); gem.position.y = y + 0.7; gg.add(gem);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0x9fd8ff, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(3); glow.position.y = y + 0.7; gg.add(glow);
      const orbit = new THREE.Group(); orbit.position.y = y * 0.6; for(let i = 0; i < 6; i++){ const ob = new THREE.Group(); for(const sd of [-1, 1]){ const pg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.4), new THREE.MeshStandardMaterial({ color: 0xfff8e8, emissive: 0x9fd8ff, emissiveIntensity: 0.4 })); pg.position.x = sd * 0.15; pg.rotation.z = -sd * 0.25; ob.add(pg); } const a = i / 6 * Math.PI * 2; ob.position.set(Math.cos(a) * 1.5, (i % 2) * 0.6, Math.sin(a) * 1.5); ob.userData.ph = i; orbit.add(ob); } gg.add(orbit);
      const pl = new THREE.PointLight(0x9fd8ff, 5, 8, 1.4); pl.position.y = y + 0.7; gg.add(pl);
      gg.position.set(spot.x, TOPY, spot.z); g.add(gg); W.tome = { gem, orbit, glow }; }
  }
  if(act === 12){ // 잿빛 왕좌: 길에서 가장 먼 언덕 위 거대한 돌 왕좌와 화로 둘, 잿불 고리
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const tg = new THREE.Group(); const st = new THREE.MeshStandardMaterial({ color: 0x3a3236, roughness: 0.8, flatShading: true }); const gd = new THREE.MeshStandardMaterial({ color: 0xc89040, metalness: 0.7, roughness: 0.3 });
      const box = (w, h, d, x, y, z, m = st) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; tg.add(o); return o; };
      for(let i = 0; i < 3; i++) box(2.4 - i * 0.5, 0.18, 2.0 - i * 0.4, 0, 0.09 + i * 0.18, 0.2 - i * 0.1);
      box(1.1, 0.35, 0.9, 0, 0.72, -0.1); box(1.2, 2.2, 0.25, 0, 1.55, -0.5); for(const sd of [-1, 1]){ box(0.18, 0.5, 0.9, sd * 0.55, 1.0, -0.1); const sp = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.6, 4), st); sp.position.set(sd * 0.48, 2.9, -0.5); tg.add(sp); }
      const cr = new THREE.Group(); cr.position.set(0, 3.0, -0.5); for(let i = 0; i < 5; i++){ const c = new THREE.Mesh(new THREE.ConeGeometry(0.09, i % 2 ? 0.3 : 0.45, 4), gd); c.position.set((i - 2) * 0.18, 0.2, 0); cr.add(c); } cr.add(new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 0.12), gd)); tg.add(cr);
      const fl = []; for(const sd of [-1, 1]){ const br = new THREE.Group(); br.position.set(sd * 1.5, 0, 0.6); const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.2, 6), st); col.position.y = 0.6; br.add(col); const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.15, 0.2, 8), gd); bowl.position.y = 1.25; br.add(bowl);
        const f = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.6, 7), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); f.position.y = 1.6; br.add(f); fl.push(f); tg.add(br); }
      const pl = new THREE.PointLight(0xff8a3a, 6, 9, 1.4); pl.position.set(0, 2.2, 1); tg.add(pl);
      tg.position.set(spot.x, TOPY, spot.z); tg.rotation.y = 0.35; g.add(tg); W.throne = { fl, pl, cr }; }
  }
  if(act === 11){ // 거울 숲: 길에서 먼 숲속 빈터에 커다란 거울(은테·흐르는 빛)과 둘레 유리 파편
    const spot = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(spot){ spot.kind = 'built'; const mg = new THREE.Group(); const fr = new THREE.MeshStandardMaterial({ color: 0xe0e4f0, metalness: 0.85, roughness: 0.2 }); const gl = new THREE.MeshStandardMaterial({ color: 0xdfe8ff, emissive: 0x9a8ae0, emissiveIntensity: 0.45, metalness: 0.6, roughness: 0.05, side: THREE.DoubleSide });
      const ov = new THREE.Group(); ov.position.y = 1.9; ov.scale.set(0.85, 1.3, 1); ov.add(new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.1, 8, 36), fr)); ov.add(new THREE.Mesh(new THREE.CircleGeometry(0.95, 36), gl)); mg.add(ov);
      for(const sd of [-1, 1]){ const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.0, 6), fr); leg.position.set(sd * 0.55, 0.45, 0); leg.rotation.z = sd * 0.15; mg.add(leg); }
      const top = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xc8b8ff, emissiveIntensity: 1.2 })); top.position.y = 3.35; mg.add(top);
      const shards = []; for(let i = 0; i < 7; i++){ const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.12 + R() * 0.1), new THREE.MeshStandardMaterial({ color: 0xe8f0ff, emissive: 0xb8a8ff, emissiveIntensity: 0.7, metalness: 0.5, roughness: 0.1 })); sh.userData = { a: i / 7 * 6.28, r: 1.4 + R() * 0.4, y: 0.5 + R() * 1.8 }; mg.add(sh); shards.push(sh); }
      const pl = new THREE.PointLight(0xc8b8ff, 4, 7, 1.5); pl.position.y = 2; mg.add(pl);
      mg.position.set(spot.x, TOPY, spot.z); mg.rotation.y = 0.5; g.add(mg); W.mir = { gl, top, shards }; }
  }
  if(act === 10){ // 별바다 항구: 물 위 돛단배, 물가 언덕의 큰 등대(빛이 돌아가요)
    const wood = new THREE.MeshStandardMaterial({ color: 0x7a5236, roughness: 0.85, flatShading: true }); const sailM = new THREE.MeshStandardMaterial({ color: 0xf2ece0, roughness: 0.9, side: THREE.DoubleSide, flatShading: true }); const sailB = new THREE.MeshStandardMaterial({ color: 0x3a5aa8, roughness: 0.9, side: THREE.DoubleSide, flatShading: true });
    const wt = tiles.filter(t => t.kind === 'water' && t.dd > CW * 0.9);
    for(const t of wt){ if(R() > 0.1 || W.boats.length > 9) continue; const b = new THREE.Group(); const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.18, 1.3, 6, 1), wood); hull.rotation.z = Math.PI / 2; hull.scale.set(1, 1, 0.55); hull.position.y = 0.08; hull.castShadow = true; b.add(hull);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.2, 5), wood); mast.position.y = 0.7; b.add(mast);
      const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.55, 0); sh.lineTo(0, 0.9); sh.lineTo(0, 0); const sail = new THREE.Mesh(new THREE.ShapeGeometry(sh), R() < 0.4 ? sailB : sailM); sail.position.set(0.03, 0.22, 0); b.add(sail);
      b.position.set(t.x + (R() - 0.5) * 0.4, -0.05, t.z + (R() - 0.5) * 0.4); b.rotation.y = R() * 6.28; b.scale.setScalar(WS * 0.9); b.userData = { ph: R() * 6, y: -0.05 }; g.add(b); W.boats.push(b); }
    const coast = tiles.filter(t => !t.edge && t.c >= 6 && t.c <= COLS - 11 && t.r >= 4 && t.r <= ROWS - 5 && (t.kind === 'grass' || t.kind === 'meadow') && !t.palm && tiles.some(o => o.kind === 'water' && Math.abs(o.c - t.c) <= 1 && Math.abs(o.r - t.r) <= 1) && !nodes.some(n => Math.abs(n.c - t.c) + Math.abs(n.r - t.r) <= 1)).sort((a, b) => b.dd - a.dd)[0];
    if(coast){ coast.kind = 'built'; const lh = new THREE.Group(); const white = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.7, flatShading: true }), red = new THREE.MeshStandardMaterial({ color: 0xc83a32, roughness: 0.7, flatShading: true }), stone = new THREE.MeshStandardMaterial({ color: 0x6a6a72, roughness: 0.95, flatShading: true });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.85, 0.35, 8), stone); base.position.y = 0.17; base.castShadow = true; lh.add(base);
      for(let i = 0; i < 5; i++){ const c = new THREE.Mesh(new THREE.CylinderGeometry(0.5 - (i + 1) * 0.04, 0.5 - i * 0.04, 0.55, 12), i % 2 ? red : white); c.position.y = 0.62 + i * 0.55; c.castShadow = true; lh.add(c); }
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.4, 10), new THREE.MeshStandardMaterial({ color: 0xfff0b0, emissive: 0xffe080, emissiveIntensity: 2 })); lamp.position.y = 3.3; lh.add(lamp);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.45, 10), red); cap.position.y = 3.72; lh.add(cap);
      const pl = new THREE.PointLight(0xffe0a0, 6, 9, 1.4); pl.position.y = 3.3; lh.add(pl);
      const pivot = new THREE.Group(); pivot.position.y = 3.3; lh.add(pivot); const len = 9;
      const bm = new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      for(const sd of [0, Math.PI]){ const cone = new THREE.Mesh(new THREE.ConeGeometry(1.1, len, 16, 1, true), bm); cone.rotation.z = Math.PI / 2; cone.position.x = len / 2; const arm = new THREE.Group(); arm.rotation.y = sd; arm.rotation.z = -0.08; arm.add(cone); pivot.add(arm); }
      lh.position.set(coast.x, TOPY, coast.z); lh.scale.setScalar(0.85); g.add(lh); W.lh = pivot; }
    const sp = []; for(const t of tiles) if(t.kind === 'water') for(let i = 0; i < 3; i++) sp.push(t.x + (R() - 0.5) * CW * 0.8, -0.1 + TOPY + 0.02, t.z + (R() - 0.5) * CW * 0.8);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); W.seaPts = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xe8f0ff, size: 0.07, transparent: true, opacity: 0.8, depthWrite: false })); g.add(W.seaPts);
  }
  if(act === 8 || act === 14 || act === 17 || act === 24 || act === 35){ // 하늘 정원·구름 위 도서관: 떠 있는 섬 지도 — 땅 칸 아래 바위 뿌리, 아래 구름 바다, 하늘
    const land = tiles.filter(t => t.kind !== 'void'); const geo = new THREE.CylinderGeometry(WS * 0.9, WS * 0.2, 1, 6); geo.translate(0, -0.5, 0);
    const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0x8a7a6a, roughness: 0.95, flatShading: true }), land.length); const m4 = new THREE.Matrix4(); const qq = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 6); const col = new THREE.Color();
    land.forEach((t, i) => { const free = tiles.filter(o => o.kind === 'void' && Math.abs(o.c - t.c) <= 1 && Math.abs(o.r - t.r) <= 1).length; m4.compose(new THREE.Vector3(t.x, -0.02, t.z), qq, new THREE.Vector3(1, 0.5 + R() * 0.6 + (free ? 0.9 + R() * 1.2 : 0), 1)); im.setMatrixAt(i, m4); im.setColorAt(i, col.set(R() < 0.5 ? 0x8a7a6a : 0x6e6050)); });
    im.castShadow = true; g.add(im);
    const puffM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true, emissive: 0xd8eaff, emissiveIntensity: 0.4 }); W.puffs = [];
    for(let i = 0; i < 90; i++){ const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8 + R() * 1.6, 1), puffM); p.scale.y = 0.45; p.position.set((R() - 0.5) * (COLS + 14) * CW, -3.2 - R() * 1.5, (R() - 0.5) * (ROWS + 12) * RH); p.userData.v = 0.15 + R() * 0.25; g.add(p); W.puffs.push(p); }
    const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color(A.sky[0]) }, b: { value: new THREE.Color(A.sky[1]) } },
      vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: 'uniform vec3 a; uniform vec3 b; varying float h; void main(){ gl_FragColor = vec4(mix(b, a, smoothstep(-0.6, 0.6, h)), 1.0); }' })); g.add(sky);
  } else W.puffs = null;
  if(act !== 8 && act !== 14){
  const parch = new THREE.Mesh(new THREE.BoxGeometry((COLS + 10) * CW, 0.3, (ROWS + 8) * RH), new THREE.MeshStandardMaterial({ color: A.edge, roughness: 0.95 })); parch.position.y = -0.5; parch.receiveShadow = true; g.add(parch);
  const table = new THREE.Mesh(new THREE.BoxGeometry((COLS + 14) * CW, 1.6, (ROWS + 12) * RH), new THREE.MeshStandardMaterial({ color: A.table, roughness: 0.8 })); table.position.y = -1.5; g.add(table);
  }
  W.group = g; W.act = act; E.scene.add(g);
  if(E.board) E.board.visible = false;
  E.sun.color.set(A.key); E.scene.fog = new THREE.Fog(A.fog, 70, 160);
  E.sun.target.position.set(0, 0, 0); E.sun.position.set(-18, 26, 14);
  Object.assign(E.sun.shadow.camera, { left: -30, right: 30, top: 24, bottom: -24 }); E.sun.shadow.camera.updateProjectionMatrix();
  return W;
}
export function hideWorld(keepBoard){
  if(W.group){ E.scene.remove(W.group); W.group.traverse(o => { if(o.geometry && !o.isInstancedMesh) o.geometry.dispose(); }); W.group = null; }
  if(E.board && !keepBoard) E.board.visible = true;
  E.camera.clearViewOffset(); E.camera.aspect = innerWidth / innerHeight; E.camera.updateProjectionMatrix(); E._cp = null; E._lk = null;
  Object.assign(E.sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24 }); E.sun.shadow.camera.updateProjectionMatrix();
}
export function selectNode(i){ if(W.sel !== i) W.panX = null; W.sel = i; }
let wdrag = null;
addEventListener('pointerdown', e => { if(W.group && e.target === E.renderer.domElement) wdrag = { x: e.clientX, y: e.clientY, p: W.panX || 0, pz: W.panZ || 0 }; });
addEventListener('pointermove', e => { if(wdrag && W.group){ W.panX = wdrag.p - (e.clientX - wdrag.x) * (E.camDist * 0.0016); W.panZ = wdrag.pz - (e.clientY - wdrag.y) * (E.camDist * 0.0019); } });
addEventListener('pointerup', () => wdrag = null);
// 매 장면: 깃발 펄럭임, 구름, 고리, 카메라 맞추기
export function updateWorld(dt, sideW, botFrac = 0){
  if(!W.group) return;
  W.t += dt;
  for(const n of W.nodes){ const a = n.flag.geometry.attributes.position; const b = n.flag.userData.base; for(let i = 0; i < a.count; i++){ const x = b[i * 3]; a.array[i * 3 + 2] = Math.sin(W.t * 5 + x * 6 + n.c) * 0.06 * (x + 0.31); } a.needsUpdate = true; }
  if(W.smoke) for(const sp of W.smoke){ const k = (W.t * 0.25 + sp.userData.o) % 1; sp.position.set(sp.userData.x + Math.sin(W.t + sp.userData.o * 9) * 0.06 + k * 0.25, sp.userData.y0 + k * 1.3, sp.userData.z); sp.scale.setScalar(0.18 + k * 0.45); sp.material.opacity = 0.42 * (1 - k) * Math.min(1, k * 6); }
  if(W.spark) for(const sp of W.spark){ const v = Math.sin(W.t * sp.userData.v + sp.userData.o); sp.material.opacity = Math.max(0, v - 0.6) * 1.8; }
  if(W.lamps) for(const [j, h] of W.lamps.entries()) h.material.opacity = 0.45 + Math.sin(W.t * 3 + j * 1.7) * 0.08;
  if(W.birds) for(const f of W.birds){ const u = f.userData; u.a += u.v * dt; f.position.set(u.cx + Math.cos(u.a) * u.r, u.y + Math.sin(u.a * 2) * 0.3, u.cz + Math.sin(u.a) * u.r * 0.6); f.rotation.y = Math.atan2(-Math.sin(u.a) * u.v, Math.cos(u.a) * u.v * 0.6) + (u.v > 0 ? 0 : 0); f.lookAt(u.cx + Math.cos(u.a + u.v) * u.r, u.y, u.cz + Math.sin(u.a + u.v) * u.r * 0.6); for(const b of f.children){ const fl = Math.sin(W.t * 9 + b.userData.ph) * 0.5; const a = b.geometry.attributes.position; a.array[4] = fl * 0.18; a.array[13] = fl * 0.18; a.needsUpdate = true; } }
  for(const b of W.boats || []){ b.position.y = b.userData.y + Math.sin(W.t * 1.4 + b.userData.ph) * 0.04; b.rotation.z = Math.sin(W.t * 1.1 + b.userData.ph) * 0.06; }
  if(W.lh) W.lh.rotation.y = W.t * 0.6;
  if(W.mir){ W.mir.gl.emissiveIntensity = 0.35 + Math.sin(W.t * 1.5) * 0.15; W.mir.top.rotation.y = W.t; for(const s of W.mir.shards){ const u = s.userData; const a = u.a + W.t * 0.3; s.position.set(Math.cos(a) * u.r, u.y + Math.sin(W.t * 1.2 + u.a) * 0.15, Math.sin(a) * u.r); s.rotation.y = W.t * 2; } }
  if(W.dome){ W.dome.glow.material.opacity = 0.55 + Math.sin(W.t * 1.2) * 0.15; W.dome.fls.forEach((f, i) => { f.scale.setScalar(1 + Math.sin(W.t * 2 + i) * 0.2); }); }
  if(W.dlh) W.dlh.beam.rotation.y = W.t * 0.8;
  for(const f of W.lcf) f.rotation.y = Math.sin(W.t * 3 + f.userData.ph) * 0.4;
  if(W.sund) W.sund.rotation.y = -W.t * 0.25;
  if(W.tlh) W.tlh.rotation.y = W.t * 0.6;
  if(W.dtr) W.dtr.rotation.y = -W.t * 0.5;
  if(W.carou) W.carou.rotation.y = W.t * 0.6;
  if(W.bigtop) W.bigtop.rotation.y = Math.sin(W.t * 1.5) * 0.6;
  if(W.umb) W.umb.rotation.y = W.t * 0.5;
  if(W.swing) W.swing.rotation.x = Math.sin(W.t * 1.6) * 0.6;
  if(W.bal) W.bal.position.y = TOPY + 3.2 + Math.sin(W.t * 1.1) * 0.3;
  if(W.lolly) W.lolly.rotation.y = W.t * 0.8;
  if(W.hive) W.hive.rotation.y = W.t * 1.6;
  if(W.toyS) W.toyS.rotation.z = W.t * 2;
  for(const pf of W.kilnS){ const k = (pf.userData.k + W.t * 0.15) % 1; pf.position.set(k * 0.5, 1.6 + k * 1.8, -0.6); pf.scale.setScalar(0.5 + k * 1.3); pf.material.opacity = 0.45 * (1 - k); }
  if(W.bigTop){ W.bigTop.rotation.y = W.t * 6; W.bigTop.rotation.z = Math.sin(W.t * 1.5) * 0.1; }
  if(W.lotus){ W.lotus.rotation.y = W.t * 0.4; W.lotus.position.y = 0.1 + Math.sin(W.t * 1.3) * 0.03; }
  for(const h of W.sheets) h.rotation.x = Math.sin(W.t * 2.2 + h.userData.ph) * 0.25;
  for(const st of W.bamb) st.rotation.z = Math.sin(W.t * 1.5 + st.userData.ph) * 0.06;
  if(W.millB) W.millB.rotation.z = W.t * 1.2;
  if(W.pestle) W.pestle.position.y = 1.2 + Math.abs(Math.sin(W.t * 2.4)) * 0.6;
  if(W.flagS) W.flagS.rotation.y = Math.sin(W.t * 3) * 0.4;
  for(const pf of W.steamP){ const a = (W.t * 0.3 + pf.userData.ph) % 1; pf.position.set(Math.sin(W.t + pf.userData.ph * 6) * 0.2, 0.3 + a * 1.6, 0); pf.scale.setScalar(0.6 + a * 1.4); pf.material.opacity = 0.4 * Math.sin(a * Math.PI); }
  if(W.gold){ W.gold.rotation.y = W.t * 2; W.gold.scale.setScalar(0.6 + 0.5 * Math.abs(Math.sin(W.t * 1.7))); }
  for(const d of W.giz){ const k = (W.t * 0.25 + d.userData.ph) % 1; d.position.set(-0.6 + k * 0.9 + Math.sin(k * 9 + d.userData.ph * 6) * 0.15, 1.8 + k * 2.4, 0.6); d.material.opacity = Math.sin(k * Math.PI); }
  for(const d of W.upf){ const k = (W.t * 0.4 + d.userData.ph) % 1; d.position.set(Math.cos(d.userData.ph * 6.28) * 0.35, k * 3.6, Math.sin(d.userData.ph * 6.28) * 0.35); d.material.opacity = 1 - k; }
  for(const d of W.wil) d.material.opacity = Math.max(0, Math.sin(W.t * d.userData.sp + d.userData.ph));
  if(W.obs){ W.obs.dome.rotation.y = Math.sin(W.t * 0.3) * 0.8; for(const S2 of W.obs.streaks){ S2.k += 0.012; if(S2.k > 1) S2.k = -0.6 - Math.random(); const k = Math.max(0, S2.k); S2.m.position.set(-3 + k * 6, 5 - k * 2.5, -1.5); S2.m.material.opacity = S2.k < 0 ? 0 : Math.sin(k * Math.PI) * 0.9; } }
  if(W.aurora) for(const R of W.aurora.ribbons){ const pa = R.rb.geometry.attributes.position; for(let i = 0; i < pa.count; i++){ const x = R.base[i * 3]; pa.array[i * 3 + 2] = R.base[i * 3 + 2] + Math.sin(x * 0.8 + W.t * 1.2 + R.ph) * 0.6; pa.array[i * 3 + 1] = R.base[i * 3 + 1] + Math.sin(x * 0.5 + W.t * 0.7 + R.ph) * 0.25; } pa.needsUpdate = true; R.rb.material.opacity = 0.5 + Math.sin(W.t * 0.9 + R.ph) * 0.15; }
  if(W.glassspire){ W.glassspire.pool.material.opacity = 0.3 + Math.sin(W.t * 1.5) * 0.2; W.glassspire.pool.scale.setScalar(1 + Math.sin(W.t * 2) * 0.05); }
  if(W.festlan){ for(const n of W.festlan.lans){ const u = n.userData; const k = (W.t * 0.08 + u.a / 6.28) % 1; n.position.set(Math.cos(u.a + W.t * 0.2) * u.r, 3.5 + k * 6, Math.sin(u.a + W.t * 0.2) * u.r); n.material.opacity = Math.sin(k * Math.PI); } }
  if(W.cavesong){ for(const n of W.cavesong.notes){ const u = n.userData; const k = (W.t * 0.25 + u.a / 6.28) % 1; n.position.set(Math.cos(u.a + W.t * 0.5) * (0.6 + k * 1.6), u.y + k * 1.8, 2.0 + Math.sin(u.a + W.t * 0.5) * 0.6); n.material.opacity = Math.sin(k * Math.PI); } }
  if(W.startree){ const T = W.startree; T.bud.rotation.y = W.t * 0.8; T.glow.material.opacity = 0.55 + Math.sin(W.t * 2) * 0.15; for(const f of T.flies){ const u = f.userData; f.position.set(Math.cos(u.a + W.t * 0.4) * u.r, u.y + Math.sin(W.t * 1.3 + u.a) * 0.3, Math.sin(u.a + W.t * 0.4) * u.r); f.material.opacity = 0.5 + Math.sin(W.t * 3 + u.a * 3) * 0.4; } }
  if(W.fclock){ const C = W.fclock; C.clk.position.y = 6.2 + Math.sin(W.t * 0.7) * 0.25; C.clk.rotation.y = Math.sin(W.t * 0.3) * 0.5; C.mh.rotation.z = Math.floor(W.t * 0.5) % 2 ? -0.05 : 0.05; for(const b of C.bits){ const u = b.userData; b.position.set(Math.cos(u.a) * u.r, 6.2 + u.y + Math.sin(W.t + u.a) * 0.1, Math.sin(u.a) * u.r); b.rotation.set(u.a, u.a * 2, 0); } }
  if(W.whale){ const H = W.whale; const a = W.t * 0.12; H.gg.position.set(H.cx + Math.cos(a) * 9, TOPY + 4.5 + Math.sin(W.t * 0.8) * 0.4, H.cz + Math.sin(a) * 5); H.gg.rotation.y = -a - Math.PI / 2; H.tail.rotation.z = Math.sin(W.t * 1.6) * 0.25; const k = (W.t * 0.5) % 1; H.spout.scale.set(1 + k, 0.4 + k, 1 + k); H.spout.material.opacity = 0.7 * (1 - k); }
  if(W.train){ const T = W.train; T.cars.forEach((c, i) => { const a = W.t * 0.5 - i * 0.26; c.position.set(Math.cos(a) * T.R0, 0.26, Math.sin(a) * T.R0); c.rotation.y = -a; }); const a0 = W.t * 0.5; const k = (W.t * 0.8) % 1; T.puff.position.set(Math.cos(a0) * T.R0, 0.6 + k * 1.2, Math.sin(a0) * T.R0); T.puff.material.opacity = 0.7 * (1 - k); T.puff.scale.setScalar(0.5 + k); }
  if(W.pinwheel){ W.pinwheel.wheel.rotation.z = -W.t * 1.4; W.pinwheel.cranes.forEach(c => { const a = W.t * 0.5 + c.userData.ph; c.position.set(Math.cos(a) * 2.6, 3.4 + Math.sin(W.t * 1.3 + c.userData.ph) * 0.5, Math.sin(a) * 2.6); c.rotation.set(Math.sin(W.t * 6 + c.userData.ph) * 0.25, -a, 0); }); }
  if(W.forge){ const f = W.forge; f.glow.material.opacity = 0.6 + Math.sin(W.t * 3) * 0.2; f.pl.intensity = 5 + Math.sin(W.t * 7) * 1.5; f.sparks.forEach(sp => { const k = (W.t * 0.35 + sp.userData.ph) % 1; const a = sp.userData.ph * 30; sp.position.set(-1.6 + Math.cos(a) * k * 0.9, 3.6 + k * 3, -0.9 + Math.sin(a) * k * 0.9); sp.material.opacity = (1 - k) * 0.9; }); }
  if(W.hang){ W.hang.g.rotation.y = W.t * 0.06; W.hang.g.position.y += Math.sin(W.t * 0.8) * 0.002; W.hang.frs.forEach((f, i) => { f.position.y = -1.7 - (i % 3) * 0.3 + Math.sin(W.t * 1.4 + i) * 0.08; }); }
  if(W.rainbow) W.rainbow.children.forEach((m, i) => { m.material.opacity = 0.45 + Math.sin(W.t * 1.2 + i * 0.5) * 0.12; });
  if(W.kite){ const k = W.kite.kite; k.position.x = Math.sin(W.t * 0.5) * 0.8; k.position.y = 5.5 + Math.sin(W.t * 0.8) * 0.4; k.rotation.z = Math.sin(W.t * 0.6) * 0.25; W.kite.tail.forEach((b, i) => { b.position.x = Math.sin(W.t * 2.4 + i * 0.7) * 0.12 * (i + 1); }); const p = W.kite.str.geometry.attributes.position; p.setXYZ(1, k.position.x, k.position.y - 0.8, 0); p.needsUpdate = true; }
  if(W.moon){ W.moon.moon.position.y = 4.2 + Math.sin(W.t * 0.6) * 0.15; W.moon.glow.material.opacity = 0.5 + Math.sin(W.t * 1.1) * 0.12; W.moon.path.material.opacity = 0.2 + Math.sin(W.t * 2) * 0.06; W.moon.stars.forEach((s, i) => { const a = s.userData.a + W.t * 0.3; s.position.set(Math.cos(a) * 2.2, 4.2 + Math.sin(W.t + i) * 0.4, Math.sin(a) * 2.2); s.rotation.y = W.t * 2; }); }
  if(W.clock){ W.clock.hands.forEach((h, i) => { h.rotation.z = -W.t * (i % 2 ? 0.08 : 1.0); }); W.clock.star.rotation.y = W.t; W.clock.glow.material.opacity = 0.55 + Math.sin(W.t * 1.6) * 0.15; }
  if(W.tome){ W.tome.orbit.rotation.y = W.t * 0.4; for(const o of W.tome.orbit.children) o.position.y = (o.userData.ph % 2) * 0.6 + Math.sin(W.t * 1.5 + o.userData.ph) * 0.15; W.tome.gem.rotation.y = W.t; W.tome.gem.position.y += Math.sin(W.t * 2) * 0.003; W.tome.glow.material.opacity = 0.6 + Math.sin(W.t * 1.7) * 0.15; }
  if(W.gate){ W.gate.rays.rotation.z = W.t * 0.2; W.gate.sun.position.y = 2.1 + Math.sin(W.t * 0.5) * 0.15; W.gate.glow.material.opacity = 0.65 + Math.sin(W.t * 1.3) * 0.15; }
  if(W.lava) W.lava.color.setRGB(1, 0.3 + Math.sin(W.t * 1.3) * 0.08, 0.04);
  if(W.throne){ W.throne.fl.forEach((f, i) => f.scale.set(1 + Math.sin(W.t * 9 + i) * 0.12, 1 + Math.sin(W.t * 7 + i * 2) * 0.22, 1)); W.throne.pl.intensity = 5.5 + Math.sin(W.t * 11) * 1.2; W.throne.cr.position.y = 3.0 + Math.sin(W.t * 1.4) * 0.06; }
  if(W.seaPts) W.seaPts.material.opacity = 0.55 + Math.sin(W.t * 1.9) * 0.3;
  if(W.glass){ const k = (W.t * 0.08) % 1; W.glass.s1.scale.setScalar(Math.max(0.05, 1 - k)); W.glass.s2.scale.setScalar(0.35 + k * 0.65); }
  if(W.puffs) for(const p of W.puffs){ p.position.x += p.userData.v * dt; if(p.position.x > (COLS + 14) * CW * 0.5) p.position.x -= (COLS + 14) * CW; }
  for(const c of W.clouds){ c.position.x += c.userData.v * dt; if(c.position.x > COLS * CW * 0.6) c.position.x = -COLS * CW * 0.6; }
  const s = W.nodes[W.sel];
  if(s){ W.ring.visible = true; W.ring.position.set(s.x, TOPY + 0.24, s.z); W.ring.scale.setScalar(1 + Math.sin(W.t * 4) * 0.06); }
  else W.ring.visible = false;
  // 카메라: 지도 전체가 보이는 영역(넓은 화면은 왼쪽, 폰은 위쪽)에 들어오게
  const w = innerWidth, h = innerHeight; const T = Math.tan(17 * Math.PI / 180);
  const mapW = Math.max(1, w - sideW), mapH = h * (1 - botFrac);
  const needW = (COLS * CW * 0.5 * 0.96) / (T * mapW / h), needH = (ROWS * RH * 0.5 * 0.86) / (T * mapH / h);
  let dist = Math.max(needW, needH), tx = 0, tz = 1.2;
  if(!botFrac){ // 넓은 화면: 고른 거점 쪽으로 가까이 당겨서 마을·길 디테일이 보이게, 끌면 둘러보기
    const Z = 0.66; const full = dist; dist *= Z;
    const halfX = COLS * CW * 0.5 * (1 - Z) * 0.95, halfZ = ROWS * RH * 0.5 * (1 - Z) * 0.9;
    if(W.panX === undefined || W.panX === null){ W.panX = s ? s.x : 0; W.panZ = s ? s.z : 0; }
    W.camX = (W.camX ?? W.panX) + (Math.max(-halfX, Math.min(halfX, W.panX)) - (W.camX ?? W.panX)) * Math.min(1, dt * 3);
    W.camZ = (W.camZ ?? W.panZ) + (Math.max(-halfZ, Math.min(halfZ, W.panZ || 0)) - (W.camZ ?? W.panZ)) * Math.min(1, dt * 3);
    W.panX = Math.max(-halfX, Math.min(halfX, W.panX)); W.panZ = Math.max(-halfZ, Math.min(halfZ, W.panZ || 0));
    tx = W.camX; tz = W.camZ + 0.3; void full;
  }
  if(botFrac){ // 폰: 높이에 맞추고 좌우는 끌어서 둘러봐요(처음엔 고른 거점 쪽)
    dist = needH * 1.08; const halfVis = T * (w / h) * dist; const lim = Math.max(0, COLS * CW * 0.5 - halfVis * 0.92);
    if(W.panX === undefined || W.panX === null){ W.panX = s ? s.x : 0; }
    W.panX = Math.max(-lim, Math.min(lim, W.panX)); tx = W.panX;
  }
  E.camYaw = 0; E.camPitch = 0.98; E.camDist = dist / (E.portrait ? 1.45 : 1);
  E.camT.set(tx, 0, botFrac ? 1.2 + dist * botFrac * 0.36 : tz);
  E.scene.fog.near = dist * 0.9; E.scene.fog.far = dist * 2.2;
  if(sideW > 0){ E.camera.aspect = (w + sideW) / h; E.camera.setViewOffset(w + sideW, h, sideW, 0, w, h); }
  else { E.camera.aspect = w / h; E.camera.clearViewOffset(); }
  E.camera.updateProjectionMatrix();
}
export function nodeScreen(i){ const n = W.nodes[i]; if(!n) return null; const v = new THREE.Vector3(n.x, n.top, n.z).project(E.camera); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight }; }
