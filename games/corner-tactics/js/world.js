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
function dirtTex(){ const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64);
  for(let i = 0; i < 260; i++){ g.fillStyle = `rgba(90,60,30,${Math.random() * 0.18})`; g.fillRect(Math.random() * 64, Math.random() * 64, 2 + Math.random() * 3, 2 + Math.random() * 3); }
  g.fillStyle = 'rgba(80,50,25,.22)'; g.fillRect(0, 0, 6, 64); g.fillRect(58, 0, 6, 64);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; }

/* 막 지도 만들기. maps: 그 막의 전장들 [{x,y,boss,state:'lock'|'open'|'clear'}], art: { river } */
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
    const water = dr < CW * 0.9 && !nodeKey.has(c + ',' + r);
    const nodeNear = nodes.some(o => Math.abs(o.c - c) + Math.abs(o.r - r) <= 1);
    let kind = 'grass';
    if(water) kind = 'water';
    else if(edge) kind = n > 0.55 ? 'mount' : 'forest';
    else if(dd > CW * 1.2 && !nodeNear){ if(n > 0.74) kind = 'mount'; else if(n > 0.58) kind = 'forest'; else if(n < 0.3) kind = 'meadow'; }
    tiles.push({ c, r, x, z, kind, n, dr, dd, edge });
  }
  for(const t of tiles){
    const { x, z } = t; const tint = R() < 0.35 ? A.grass2 : A.grass;
    if(t.kind === 'water'){ B.add('hex_water', x, -0.1, z, 0, WS); if(R() < 0.18) B.add('waterlily_A', x, -0.1, z, R() * 6, WS); continue; }
    const hy = t.kind === 'mount' ? 0.25 : 0; B.add('hex_grass', x, hy - (t.edge ? 0.12 : 0), z, 0, WS, t.edge ? A.outer : tint);
    if(t.kind === 'forest'){ const k = R(); B.add(k < 0.4 ? 'trees_A_large' : k < 0.75 ? 'trees_B_large' : 'trees_A_medium', x, TOPY, z, R() * 6, WS * (0.9 + R() * 0.3), A.tree || A.grass); }
    else if(t.kind === 'mount'){ const k = R(); B.add(k < 0.35 ? 'mountain_A_grass_trees' : k < 0.6 ? 'mountain_C_grass' : k < 0.8 ? 'mountain_B' : 'hills_A_trees', x, hy + TOPY * 0.5, z, R() * 6, WS * (0.95 + R() * 0.35), A.tree || A.grass); }
    else if(t.kind === 'meadow' && R() < 0.25){ B.add(R() < 0.5 ? 'tree_single_A' : 'tree_single_B', x + (R() - 0.5) * 0.4, TOPY, z, R() * 6, WS, A.tree || A.grass); }
    else if(t.kind === 'grass' && !t.edge && t.dd > CW * 0.8 && R() < 0.06){ B.add(['rock_single_A', 'rock_single_C', 'tree_single_A'][Math.floor(R() * 3)], x, TOPY, z, R() * 6, WS, A.tree || A.grass); }
  }
  // 마을·진지·성: 거점 옆에
  nodes.forEach((n, i) => {
    const around = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
    const free = around.map(([dc, dr]) => ({ c: n.c + dc, r: n.r + dr })).filter(p => { const t = tiles.find(t => t.c === p.c && t.r === p.r); return t && t.kind !== 'water' && t.dd > CW * 0.7; });
    const pick = () => free.splice(Math.floor(R() * free.length), 1)[0];
    const put = (name, s = 1, tint) => { const p = pick(); if(!p) return; const q = pos(p.c, p.r); const t = tiles.find(t => t.c === p.c && t.r === p.r); if(t) t.kind = 'built'; B.add(name, q.x, TOPY, q.z, Math.floor(R() * 6) * Math.PI / 3, WS * s, tint); };
    if(n.m.boss){ put(act === 2 ? 'building_tower_A_top_red' : 'building_castle_blue', 1.1); if(act === 3) put('flag_blue', 1.1); put('building_tower_A_top_red', 1); put('flag_red', 1); }
    else if(i % 3 === 0){ put('building_home_A_blue'); put('building_well_blue'); put('fence_wood_straight'); }
    else if(i % 3 === 1){ put('tent'); put('tent'); put('crate_A_big'); put('flag_red'); }
    else { put(act >= 2 ? 'building_destroyed' : 'building_windmill_top_fan_yellow'); put('building_home_B_red'); put('sack'); }
  });
  B.build(g);
  // 길(흙길) · 다리
  const road = ribbon(roadPts, CW * 0.26, p => near(rivS, p.x, p.z) < CW * 1.0 ? TOPY + 0.12 : TOPY + 0.015, act === 2 ? 0xb88a58 : act === 3 ? 0xa8b0b4 : 0xb99467, { map: dirtTex() });
  g.add(road);
  const edgeL = ribbon(roadPts, CW * 0.32, TOPY + 0.008, act === 2 ? 0x8a6a40 : act === 3 ? 0x6a7478 : 0x7d6a48); g.add(edgeL);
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
  const parch = new THREE.Mesh(new THREE.BoxGeometry((COLS + 10) * CW, 0.3, (ROWS + 8) * RH), new THREE.MeshStandardMaterial({ color: A.edge, roughness: 0.95 })); parch.position.y = -0.5; parch.receiveShadow = true; g.add(parch);
  const table = new THREE.Mesh(new THREE.BoxGeometry((COLS + 14) * CW, 1.6, (ROWS + 12) * RH), new THREE.MeshStandardMaterial({ color: A.table, roughness: 0.8 })); table.position.y = -1.5; g.add(table);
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
addEventListener('pointerdown', e => { if(W.group && e.target === E.renderer.domElement) wdrag = { x: e.clientX, p: W.panX || 0 }; });
addEventListener('pointermove', e => { if(wdrag && W.group){ W.panX = wdrag.p - (e.clientX - wdrag.x) * (E.camDist * 0.0016); } });
addEventListener('pointerup', () => wdrag = null);
// 매 장면: 깃발 펄럭임, 구름, 고리, 카메라 맞추기
export function updateWorld(dt, sideW, botFrac = 0){
  if(!W.group) return;
  W.t += dt;
  for(const n of W.nodes){ const a = n.flag.geometry.attributes.position; const b = n.flag.userData.base; for(let i = 0; i < a.count; i++){ const x = b[i * 3]; a.array[i * 3 + 2] = Math.sin(W.t * 5 + x * 6 + n.c) * 0.06 * (x + 0.31); } a.needsUpdate = true; }
  for(const c of W.clouds){ c.position.x += c.userData.v * dt; if(c.position.x > COLS * CW * 0.6) c.position.x = -COLS * CW * 0.6; }
  const s = W.nodes[W.sel];
  if(s){ W.ring.visible = true; W.ring.position.set(s.x, TOPY + 0.24, s.z); W.ring.scale.setScalar(1 + Math.sin(W.t * 4) * 0.06); }
  else W.ring.visible = false;
  // 카메라: 지도 전체가 보이는 영역(넓은 화면은 왼쪽, 폰은 위쪽)에 들어오게
  const w = innerWidth, h = innerHeight; const T = Math.tan(17 * Math.PI / 180);
  const mapW = Math.max(1, w - sideW), mapH = h * (1 - botFrac);
  const needW = (COLS * CW * 0.5 * 0.96) / (T * mapW / h), needH = (ROWS * RH * 0.5 * 0.86) / (T * mapH / h);
  let dist = Math.max(needW, needH), tx = 0;
  if(botFrac){ // 폰: 높이에 맞추고 좌우는 끌어서 둘러봐요(처음엔 고른 거점 쪽)
    dist = needH * 1.08; const halfVis = T * (w / h) * dist; const lim = Math.max(0, COLS * CW * 0.5 - halfVis * 0.92);
    if(W.panX === undefined || W.panX === null){ W.panX = s ? s.x : 0; }
    W.panX = Math.max(-lim, Math.min(lim, W.panX)); tx = W.panX;
  }
  E.camYaw = 0; E.camPitch = 0.98; E.camDist = dist / (E.portrait ? 1.45 : 1);
  E.camT.set(tx, 0, 1.2 + (botFrac ? dist * botFrac * 0.36 : 0));
  E.scene.fog.near = dist * 0.9; E.scene.fog.far = dist * 2.2;
  if(sideW > 0){ E.camera.aspect = (w + sideW) / h; E.camera.setViewOffset(w + sideW, h, sideW, 0, w, h); }
  else { E.camera.aspect = w / h; E.camera.clearViewOffset(); }
  E.camera.updateProjectionMatrix();
}
export function nodeScreen(i){ const n = W.nodes[i]; if(!n) return null; const v = new THREE.Vector3(n.x, n.top, n.z).project(E.camera); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight }; }
