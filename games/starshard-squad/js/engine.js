// 화면 그리기: 렌더러, 카메라, 빛, 3D 자료 불러오기, 섬 만들기, 효과
import * as THREE from 'three';
import { GLTFLoader } from '../lib/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../lib/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from '../lib/addons/utils/SkeletonUtils.js';

export { THREE };
export const E = {
  renderer: null, scene: null, camera: null, sun: null, hemi: null,
  models: {}, clips: {}, props: {}, world: null, low: false,
  camTarget: new THREE.Vector3(), camShake: 0, camZoom: 1,
};

export function initRenderer(canvas, low){
  E.low = low;
  const r = new THREE.WebGLRenderer({ canvas, antialias: !low, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(low ? 1.5 : 2, window.AutoQ ? AutoQ.cap('starshard') : 2, window.devicePixelRatio || 1));
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0;
  r.shadowMap.enabled = !low; r.shadowMap.type = THREE.PCFSoftShadowMap;
  E.renderer = r;
  const s = new THREE.Scene(); E.scene = s;
  E.camera = new THREE.PerspectiveCamera(38, 1, 0.5, 160);
  E.hemi = new THREE.HemisphereLight(0xffffff, 0xB9C8E2, 1.15); s.add(E.hemi);
  const sun = new THREE.DirectionalLight(0xFFF4E0, 1.9); sun.position.set(-12, 26, 14);
  sun.castShadow = !low; sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -26; sc.right = 26; sc.top = 26; sc.bottom = -26; sc.near = 1; sc.far = 80;
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
  s.add(sun); s.add(sun.target); E.sun = sun;
  resize(); window.addEventListener('resize', resize);
}
export function resize(){
  const w = window.innerWidth, h = window.innerHeight;
  E.renderer.setSize(w, h, false); E.camera.aspect = w / h; E.camera.updateProjectionMatrix();
  // 세로 화면에선 조금 더 멀리서 봐요
  E.portrait = h > w * 1.1;
}

export async function loadAssets(onProgress){
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const files = ['Knight', 'Barbarian', 'Mage', 'Rogue', 'Skeleton_Minion', 'Skeleton_Warrior', 'Skeleton_Rogue', 'Skeleton_Mage', 'anims', 'items', 'env_hex', 'env_hal', 'env_dun'];
  let done = 0;
  const out = await Promise.all(files.map(f => loader.loadAsync(`assets/${f}.glb`).then(g => { onProgress && onProgress(++done / files.length); return [f, g]; })));
  for(const [f, g] of out){
    if(f === 'anims'){ g.animations.forEach(c => { E.clips[c.name] = c; }); continue; }
    if(f === 'items' || f.startsWith('env_')){ g.scene.children.forEach(c => { E.props[c.name] = c; c.updateMatrixWorld(true); }); continue; }
    g.scene.traverse(o => { if(o.isMesh){ o.castShadow = true; o.frustumCulled = false; } });
    E.models[f] = g.scene;
  }
  // 바닥 그림자 받기
  Object.values(E.props).forEach(p => p.traverse(o => { if(o.isMesh){ o.receiveShadow = true; o.castShadow = true; } }));
}

// 캐릭터 하나 만들기 (재질은 따로 복사해서 번쩍임·색을 바꿀 수 있게)
export function makeCharacter(model, { hide = [], weapon = null, shield = null, tint = null, eye = null } = {}){
  const root = SkeletonUtils.clone(E.models[model]);
  const mats = [];
  root.traverse(o => {
    if(o.isMesh){
      if(hide.includes(o.name)) { o.visible = false; return; }
      o.material = o.material.clone(); mats.push(o.material);
      if(/Eyes/.test(o.name) && eye !== null){ o.material.emissive = new THREE.Color(eye); o.material.emissiveIntensity = 2.2; o.material.color.set(eye); o.userData.eye = true; }
      else if(tint) o.material.color.multiply(new THREE.Color(tint));
    }
  });
  const slotR = root.getObjectByName('handslot.r'), slotL = root.getObjectByName('handslot.l');
  const addItem = (name, slot) => { if(!name || !slot) return; const it = E.props[name].clone(true); it.traverse(o => { if(o.isMesh){ o.material = o.material.clone(); mats.push(o.material); o.castShadow = true; } }); slot.add(it); };
  addItem(weapon, slotR); addItem(shield, slotL);
  const wrap = new THREE.Group(); wrap.add(root);
  const mixer = new THREE.AnimationMixer(root);
  const actions = {};
  const act = n => { if(!actions[n]){ const c = E.clips[n]; if(!c) return null; actions[n] = mixer.clipAction(c); } return actions[n]; };
  mats.forEach(m => { if(!m.emissive) return; m.userData.baseEmissive = m.emissive.clone(); m.userData.baseInt = m.emissiveIntensity; });
  return { obj: wrap, model: root, mixer, act, mats, cur: null, head: root.getObjectByName('head') };
}
// 애니메이션 바꾸기
export function play(ch, name, { loop = true, fade = 0.12, speed = 1, restart = false, clamp = true } = {}){
  const a = ch.act(name); if(!a) return null;
  if(ch.cur === a && !restart){ a.timeScale = speed; return a; }
  a.reset(); a.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = clamp; a.timeScale = speed;
  a.enabled = true; a.setEffectiveWeight(1);
  if(ch.cur && ch.cur !== a) a.crossFadeFrom(ch.cur, fade, false);
  a.play(); ch.cur = a; return a;
}
export function clipLen(name){ return E.clips[name] ? E.clips[name].duration : 1; }
export function flash(ch, color = 0xffffff, k = 1){
  for(const m of ch.mats){ if(!m.emissive || m.userData.eyeLock) continue; m.emissive.setHex(color); m.emissiveIntensity = k; }
  ch.flashT = 0.1;
}
export function unflash(ch){
  for(const m of ch.mats){ if(!m.emissive || !m.userData.baseEmissive) continue; m.emissive.copy(m.userData.baseEmissive); m.emissiveIntensity = m.userData.baseInt; }
}

/* ---------- 섬(전투장) 만들기 ---------- */
const HEX_S = 2.4, HEX_W = 2 * HEX_S, HEX_H = 1.5 * 1.1547 * HEX_S;
function rng(seed){ let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

// 풀밭 칸의 연두색만 골라 섬마다 다른 색으로 바꿔요 (옆면 흙색은 그대로)
const recolorCache = {};
function recolorMat(base, hex){
  if(recolorCache[hex]) return recolorCache[hex];
  const m = base.clone(); const target = new THREE.Color(hex);
  m.onBeforeCompile = sh => {
    sh.uniforms.reTarget = { value: target };
    sh.fragmentShader = 'uniform vec3 reTarget;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 olive = vec3(0.51, 0.54, 0.035); float k = 1.0 - smoothstep(0.06, 0.2, distance(sampledDiffuseColor.rgb, olive));
        float shade = dot(sampledDiffuseColor.rgb, vec3(0.33)) / 0.36; diffuseColor.rgb = mix(diffuseColor.rgb, reTarget * shade, k); }`);
  };
  m.customProgramCacheKey = () => 'recolor' + hex;
  return (recolorCache[hex] = m);
}
// 같은 소품을 여러 번 놓을 때 한 번에 그리기
class Batch {
  constructor(){ this.items = new Map(); }
  add(name, x, y, z, ry = 0, s = 1, tint = null){
    const p = E.props[name]; if(!p) return;
    const k = name + (tint ? '#' + tint : '');
    if(!this.items.has(k)) this.items.set(k, { p, tint, list: [] });
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s));
    this.items.get(k).list.push(m);
  }
  build(group, { shadow = true } = {}){
    for(const { p, tint, list } of this.items.values()){
      p.traverse(o => {
        if(!o.isMesh) return;
        const local = new THREE.Matrix4(); // 소품 안에서의 위치
        let n = o; const chain = []; while(n && n !== p){ chain.unshift(n); n = n.parent; }
        chain.forEach(c => { c.updateMatrix(); local.multiply(c.matrix); });
        let mat = o.material;
        if(typeof tint === 'string' && tint.startsWith('re')) mat = recolorMat(mat, parseInt(tint.slice(2), 16));
        else if(tint){ mat = mat.clone(); mat.color.multiply(new THREE.Color(tint)); }
        const im = new THREE.InstancedMesh(o.geometry, mat, list.length);
        list.forEach((m, i) => im.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(m, local)));
        im.castShadow = shadow && !E.low; im.receiveShadow = true;
        im.computeBoundingSphere(); im.frustumCulled = false;
        group.add(im);
      });
    }
  }
}

// kind: battle/elite/boss/fork/camp. 반환: {group, R, obstacles, spawns}
export function buildArena(island, kind, seed){
  const R = kind === 'boss' ? 19 : kind === 'camp' ? 9 : 17;
  const rand = rng(seed); const g = new THREE.Group();
  const B = new Batch(); const obstacles = []; const decor = [];
  const sky = island.sky;
  // 하늘: 위아래 색이 다른 큰 공
  const skyGeo = new THREE.SphereGeometry(140, 24, 12);
  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new THREE.Color(sky[0]) }, b: { value: new THREE.Color(sky[1]) } },
    vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 a; uniform vec3 b; varying float h; void main(){ gl_FragColor = vec4(mix(b, a, smoothstep(-0.1, 0.6, h)), 1.0); }' });
  g.add(new THREE.Mesh(skyGeo, skyMat));
  E.scene.fog = new THREE.Fog(island.fog, 55, 130);

  if(island.pack === 'dun'){
    // 성: 네모 바닥 + 둥근 벽
    const FL = 4;
    for(let x = -8; x <= 8; x++) for(let z = -8; z <= 8; z++){
      const px = x * FL, pz = z * FL, d = Math.hypot(px, pz);
      if(d > R + 10) continue;
      const nm = rand() < 0.12 && d < R ? 'floor_tile_large_rocks' : 'floor_tile_large';
      B.add(nm, px, 0, pz, Math.floor(rand() * 4) * Math.PI / 2, 1, d > R + 2 ? 0xD9CFF5 : null);
    }
    const WR = R + 2.2, n = Math.round(2 * Math.PI * WR / 4);
    for(let i = 0; i < n; i++){
      const a = i / n * Math.PI * 2, x = Math.cos(a) * WR, z = Math.sin(a) * WR;
      B.add(i % 5 === 0 ? 'wall_arched' : 'wall', x, 0, z, -a + Math.PI / 2, 1.02);
      if(i % 3 === 0) B.add('pillar', Math.cos(a + Math.PI / n) * (WR + 0.2), 0, Math.sin(a + Math.PI / n) * (WR + 0.2), 0, 1);
      if(i % 4 === 1) B.add(i % 8 === 1 ? 'banner_patternA_blue' : 'banner_shield_red', Math.cos(a) * (WR - 0.6), 0, Math.sin(a) * (WR - 0.6), -a - Math.PI / 2, 1);
      if(i % 4 === 3){ const tx = Math.cos(a) * (WR - 0.9), tz = Math.sin(a) * (WR - 0.9); B.add('torch_lit', tx, 2.2, tz, -a - Math.PI / 2, 1.2); decor.push({ torch: true, x: tx, y: 3.1, z: tz }); }
    }
    for(let i = 0; i < 10; i++){ const a = rand() * Math.PI * 2, d = WR + 3 + rand() * 8; B.add(['pillar_decorated', 'box_stacked', 'crates_stacked', 'barrel_large', 'coin_stack_large'][i % 5], Math.cos(a) * d, 0, Math.sin(a) * d, rand() * 6, 1.2); }
  } else {
    // 육각 타일 섬
    const shade = (hex, f) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, f); return 're' + c.getHex().toString(16).padStart(6, '0'); };
    const tintVar = [shade(island.tint, 0.045), shade(island.tint, -0.04), shade(island.tint, 0.02)];
    const tint = 're' + island.tint.toString(16).padStart(6, '0'), tintOut = 're' + (island.outer || island.tint).toString(16).padStart(6, '0');
    for(let q = -12; q <= 12; q++) for(let r = -12; r <= 12; r++){
      const x = HEX_W * (q + r / 2), z = HEX_H * r, d = Math.hypot(x, z);
      if(d > R + (E.low ? 22 : 30)) continue;
      let tile = island.ground;
      if(d > R + 2 && island.ground === 'hex_road_A') tile = 'hex_grass';
      if(island.water && d > R + 6 && d < R + 14 && rand() < 0.75) tile = 'hex_water';
      if(d > R + 2 && rand() < 0.05 && !island.water && island.pack !== 'hal') tile = 'hex_grass_sloped_high';
      // 안쪽 칸은 색을 살짝 섞어 얼룩덜룩하게
      const tv = d <= R + 2 && rand() < 0.45 ? tintVar[Math.floor(rand() * tintVar.length)] : tint;
      if(tile === 'hex_road_A') B.add('hex_grass', x, 0, z, 0, HEX_S, tv);
      else B.add(tile, x, 0, z, 0, HEX_S, tile === 'hex_water' ? null : d > R + 2 ? tintOut : tv);
      // 둘레 장식
      if(d > R + 3 && tile !== 'hex_water' && tile !== 'hex_grass_sloped_high'){
        const k = rand();
        if(island.pack === 'hal'){
          if(k < 0.28) B.add(rand() < 0.5 ? 'tree_pine_orange_large' : 'tree_pine_yellow_large', x, 0, z, rand() * 6, 1.1 + rand() * 0.4);
          else if(k < 0.4) B.add('tree_pine_yellow_medium', x + 1, 0, z, rand() * 6, 1.2);
          else if(k < 0.5) B.add(['grave_A', 'grave_B', 'gravestone'][Math.floor(rand() * 3)], x, 0, z, rand() * 0.6 - 0.3, 1.3);
          else if(k < 0.56) B.add('pumpkin_orange_jackolantern', x, 0, z, rand() * 6, 1.6);
          else if(k < 0.6) B.add('tree_dead_large', x, 0, z, rand() * 6, 1.3);
          else if(k < 0.62 && d > R + 12) B.add('crypt', x, 0, z, rand() * 6, 1);
        } else if(island.rocky){
          if(k < 0.3) B.add(['mountain_A_grass_trees', 'mountain_B', 'mountain_C_grass'][Math.floor(rand() * 3)], x, 0, z, rand() * 6, HEX_S * (0.9 + rand() * 0.5));
          else if(k < 0.45) B.add(['rock_single_A', 'rock_single_C', 'rock_single_E'][Math.floor(rand() * 3)], x, 0, z, rand() * 6, 9 + rand() * 4);
          else if(k < 0.55) B.add('trees_B_medium', x, 0, z, rand() * 6, HEX_S * 1.3);
          else if(k < 0.58) B.add('building_tower_A_red', x, 0, z, rand() * 6, HEX_S * 1.5);
        } else {
          if(k < 0.3) B.add(rand() < 0.5 ? 'trees_A_large' : 'trees_B_large', x, 0, z, rand() * 6, HEX_S * (1.2 + rand() * 0.4));
          else if(k < 0.4) B.add(rand() < 0.5 ? 'trees_A_medium' : 'hills_A_trees', x, 0, z, rand() * 6, HEX_S * 1.3);
          else if(k < 0.5 && d > R + 6){
            const hs = island.water ? ['building_watermill_green', 'building_home_A_blue', 'building_market_green', 'building_well_blue'] : ['building_home_A_blue', 'building_home_B_red', 'building_windmill_yellow', 'building_tavern_yellow', 'building_church_red', 'building_lumbermill_red'];
            B.add(hs[Math.floor(rand() * hs.length)], x, 0, z, Math.floor(rand() * 6) * Math.PI / 3, HEX_S * 1.45);
          }
          else if(k < 0.53 && d > R + 14) B.add('building_castle_blue', x, 0, z, rand() * 6, HEX_S * 1.2);
          else if(k < 0.6) B.add('tree_single_A', x + rand() - 0.5, 0, z, rand() * 6, HEX_S * 1.6);
        }
      }
      if(tile === 'hex_water' && rand() < 0.25) B.add(rand() < 0.5 ? 'waterlily_A' : 'waterplant_A', x, -0.15, z, rand() * 6, HEX_S * 1.5);
    }
    // 구름
    for(let i = 0; i < 9; i++){ const a = rand() * Math.PI * 2, d = R + 14 + rand() * 20; decor.push({ cloud: true, obj: null, a, d, y: 9 + rand() * 7, s: 2 + rand() * 2 }); }
  }
  // 경계 둘레: 낮은 울타리로 표시
  if(island.pack !== 'dun'){
    const hal = island.pack === 'hal', fs = hal ? 1 : 2.5, seg = hal ? 4 : 3, RR = R + 1.2;
    const n = Math.round(2 * Math.PI * RR / seg);
    for(let i = 0; i < n; i++){
      if(i % 9 === 4) continue;
      const a = i / n * Math.PI * 2;
      if(hal) B.add('fence', Math.cos(a) * RR, 0, Math.sin(a) * RR, -a + Math.PI / 2, 1);
      else B.add('fence_stone_straight', Math.cos(a) * (RR + fs), 0, Math.sin(a) * (RR + fs), -a, fs);
    }
  }
  // 안쪽 장애물(부서지는 통·상자, 바위)
  const nObs = kind === 'boss' ? 4 : kind === 'camp' ? 0 : 5 + Math.floor(rand() * 4);
  for(let i = 0; i < nObs; i++){
    const a = rand() * Math.PI * 2, d = 5 + rand() * (R - 7);
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if(obstacles.some(o => Math.hypot(o.x - x, o.z - z) < 4)) continue;
    if(Math.hypot(x, z - (R - 4)) < 4.5 || Math.hypot(x, z + (R - 4)) < 4.5 || Math.hypot(x, z) < 3) continue; // 시작 자리·문 자리·가운데 비우기
    const breakable = rand() < 0.65;
    obstacles.push({ x, z, r: breakable ? 0.9 : 1.3, breakable, kind: breakable ? (island.pack === 'dun' ? 'barrel_large' : rand() < 0.5 ? 'barrel' : 'crate_A_big') : null, solid: !breakable });
  }
  B.build(g);
  scatterGround(g, island, R, rand, obstacles, kind === 'camp');
  // 고정 장애물은 장식으로 그리기
  for(const o of obstacles){
    if(o.breakable){
      const p = E.props[o.kind].clone(true); const s = o.kind === 'barrel_large' ? 0.85 : 7.5;
      p.scale.setScalar(s); p.position.set(o.x, 0, o.z); p.rotation.y = rand() * 6; g.add(p); o.obj = p; o.hp = 1;
    } else {
      const nm = island.pack === 'dun' ? 'pillar_decorated' : island.pack === 'hal' ? 'gravestone' : 'rock_single_C';
      const p = E.props[nm].clone(true); p.scale.setScalar(island.pack === 'dun' ? 0.8 : island.pack === 'hal' ? 1.5 : 10); p.position.set(o.x, 0, o.z); p.rotation.y = rand() * 6; g.add(p); o.obj = p;
    }
  }
  // 구름 실제 만들기
  for(const d of decor){
    if(d.cloud){ const c = E.props[rand() < 0.5 ? 'cloud_big' : 'cloud_small'].clone(true); c.scale.setScalar(d.s); c.position.set(Math.cos(d.a) * d.d, d.y, Math.sin(d.a) * d.d); c.traverse(o => { if(o.isMesh){ o.castShadow = false; } }); g.add(c); d.obj = c; }
    if(d.torch){ /* 횃불 불꽃은 효과에서 */ }
  }
  E.scene.add(g);
  return { group: g, R, obstacles, decor };
}

/* ---------- 바닥 꾸미기: 풀포기·꽃·조약돌(부딪히지 않는 장식) ---------- */
const FLOWER_COLS = { meadow: [0xFFFFFF, 0xFFD23F, 0xFF8FB8, 0xB49CFF], river: [0xFFFFFF, 0x9CE6FF, 0xFF8FB8], pumpkin: [0xFF8A2B, 0xFFD23F, 0xC0392B], peak: [0xFFFFFF, 0xC9D6FF], castle: [0xFFE27A, 0xD8C6FF] };
function scatterGround(g, island, R, rand, obstacles, camp){
  const free = (x, z) => !obstacles.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 0.6);
  const dun = island.pack === 'dun', low = E.low;
  const nT = dun ? 0 : low ? 90 : 170, nF = dun ? 0 : low ? 30 : 55, nP = low ? 24 : 45;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
  const spot = (rMax) => { for(let k = 0; k < 6; k++){ const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * rMax; const x = Math.cos(a) * d, z = Math.sin(a) * d; if(free(x, z)) return [x, z]; } return null; };
  if(nT){
    // 풀잎 한 포기 = 가는 원뿔 5개
    const blades = 5, bladeGeo = new THREE.ConeGeometry(0.07, 0.62, 3).translate(0, 0.31, 0);
    const mesh = new THREE.InstancedMesh(bladeGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), nT * blades);
    const base = new THREE.Color(island.tint);
    let i = 0;
    for(let t = 0; t < nT; t++){
      const sp = spot(R + 1); if(!sp) continue; const [x, z] = sp;
      for(let b = 0; b < blades; b++){
        const a = rand() * Math.PI * 2, r = rand() * 0.22, h = 0.55 + rand() * 0.75;
        eu.set((rand() - 0.5) * 0.7, rand() * 6, (rand() - 0.5) * 0.7); q.setFromEuler(eu);
        m4.compose(v.set(x + Math.cos(a) * r, 0.18, z + Math.sin(a) * r), q, sc.set(1, h, 1)); mesh.setMatrixAt(i, m4);
        col.copy(base).offsetHSL((rand() - 0.5) * 0.04, 0.05, -0.08 + rand() * 0.14); mesh.setColorAt(i, col); i++;
      }
    }
    mesh.count = i; mesh.receiveShadow = true; mesh.frustumCulled = false; g.add(mesh);
  }
  if(nF){
    const cols = FLOWER_COLS[island.id] || FLOWER_COLS.meadow;
    const fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.13, 0), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x222222 }), nF * 3);
    let i = 0;
    for(let t = 0; t < nF; t++){
      const sp = spot(R); if(!sp) continue; const c = cols[Math.floor(rand() * cols.length)];
      for(let b = 0; b < 3; b++){
        m4.compose(v.set(sp[0] + (rand() - 0.5) * 0.6, 0.28 + rand() * 0.2, sp[1] + (rand() - 0.5) * 0.6), q.identity(), sc.setScalar(0.8 + rand() * 0.6)); fl.setMatrixAt(i, m4); fl.setColorAt(i, col.setHex(c)); i++;
      }
    }
    fl.count = i; fl.frustumCulled = false; g.add(fl);
  }
  if(nP){
    const pb = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.16, 0), new THREE.MeshLambertMaterial({ color: 0xffffff }), nP);
    for(let t = 0; t < nP; t++){
      const sp = spot(R) || [0, 0]; eu.set(rand(), rand() * 6, rand()); q.setFromEuler(eu);
      m4.compose(v.set(sp[0], 0.2, sp[1]), q, sc.set(0.8 + rand(), 0.45 + rand() * 0.3, 0.8 + rand())); pb.setMatrixAt(t, m4);
      pb.setColorAt(t, col.setHex(dun ? 0x9C93B8 : island.pack === 'hal' ? 0x8C7B6A : 0xB7B2A6).offsetHSL(0, 0, (rand() - 0.5) * 0.1));
    }
    pb.castShadow = !E.low; pb.frustumCulled = false; g.add(pb);
  }
  // 섬마다 작은 소품
  const extra = island.pack === 'hal' ? ['pumpkin_yellow_small', 'skull', 'bone_A', 'candle_triple', 'gravemarker_A'] : dun ? ['rubble_large', 'coin', 'candle_triple'] : island.rocky ? ['rock_single_A', 'rock_single_E'] : ['sack', 'bucket_arrows', 'crate_B_small'];
  const nE = camp ? 0 : dun ? 10 : 7;
  for(let t = 0; t < nE; t++){
    const sp = spot(R - 1); if(!sp) continue; const nm = extra[Math.floor(rand() * extra.length)]; const p0 = E.props[nm]; if(!p0) continue;
    const pr = p0.clone(true); const s = island.pack === 'hal' || dun ? (nm === 'rubble_large' ? 0.5 : 1.1) : nm.startsWith('rock') ? 3.5 : 5;
    pr.scale.setScalar(s); pr.position.set(sp[0], 0, sp[1]); pr.rotation.y = rand() * 6; g.add(pr);
  }
}

/* ---------- 효과: 입자, 바닥 경고, 숫자 ---------- */
export class Particles {
  constructor(max = 700){
    const geo = new THREE.OctahedronGeometry(0.12, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, fog: false });
    this.mesh = new THREE.InstancedMesh(geo, mat, max); this.mesh.frustumCulled = false;
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.p = []; this.max = max; this.m = new THREE.Matrix4(); this.c = new THREE.Color(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler();
    for(let i = 0; i < max; i++){ this.p.push({ life: 0 }); this.mesh.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); }
    this.i = 0; E.scene.add(this.mesh);
  }
  emit(x, y, z, { n = 8, color = 0xffffff, speed = 4, up = 3, life = 0.6, size = 1, grav = 9, spread = 1, dir = null } = {}){
    for(let k = 0; k < n; k++){
      const p = this.p[this.i]; this.i = (this.i + 1) % this.max;
      const a = Math.random() * Math.PI * 2, s = speed * (0.4 + Math.random() * 0.8);
      p.x = x + (Math.random() - 0.5) * spread * 0.4; p.y = y; p.z = z + (Math.random() - 0.5) * spread * 0.4;
      if(dir){ p.vx = dir.x * s + (Math.random() - 0.5) * 2; p.vz = dir.z * s + (Math.random() - 0.5) * 2; }
      else { p.vx = Math.cos(a) * s; p.vz = Math.sin(a) * s; }
      p.vy = up * (0.5 + Math.random()); p.life = p.max = life * (0.6 + Math.random() * 0.6); p.size = size * (0.6 + Math.random() * 0.8); p.grav = grav;
      p.color = Array.isArray(color) ? color[Math.floor(Math.random() * color.length)] : color; p.rot = Math.random() * 6;
    }
  }
  update(dt){
    let any = false;
    for(let i = 0; i < this.max; i++){
      const p = this.p[i]; if(p.life <= 0){ if(p.was){ this.mesh.setMatrixAt(i, this.m.makeScale(0, 0, 0)); p.was = false; any = true; } continue; }
      p.life -= dt; p.vy -= p.grav * dt; p.x += p.vx * dt; p.y = Math.max(0.05, p.y + p.vy * dt); p.z += p.vz * dt; p.vx *= 0.97; p.vz *= 0.97; p.rot += dt * 6;
      const s = p.size * Math.max(0, p.life / p.max);
      this.q.setFromEuler(this.e.set(p.rot, p.rot * 0.7, 0));
      this.m.compose(new THREE.Vector3(p.x, p.y, p.z), this.q, new THREE.Vector3(s, s, s));
      this.mesh.setMatrixAt(i, this.m); this.mesh.setColorAt(i, this.c.setHex(p.color)); p.was = true; any = true;
    }
    if(any){ this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true; }
  }
  clear(){ this.p.forEach(p => p.life = 0); }
}

// 바닥 경고 표시(빨간 원·직선)
const tgGeoC = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
const tgGeoR = new THREE.RingGeometry(0.94, 1, 48).rotateX(-Math.PI / 2);
const tgGeoP = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
export class Telegraphs {
  constructor(){ this.list = []; }
  circle(x, z, r, t, { color = 0xFF3B30, onDone = null, follow = null } = {}){
    const grp = new THREE.Group();
    const fill = new THREE.Mesh(tgGeoC, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28, depthWrite: false, fog: false }));
    const ring = new THREE.Mesh(tgGeoR, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false, fog: false }));
    const base = new THREE.Mesh(tgGeoC, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.1, depthWrite: false, fog: false }));
    grp.add(base, fill, ring); grp.position.set(x, 0.06, z); ring.scale.setScalar(r); base.scale.setScalar(r); fill.scale.setScalar(0.01);
    grp.renderOrder = 2; E.scene.add(grp);
    const it = { grp, fill, r, t, max: t, onDone, follow, kind: 'c', x, z }; this.list.push(it); return it;
  }
  rect(x, z, ang, len, w, t, { color = 0xFF3B30, onDone = null } = {}){
    const grp = new THREE.Group();
    const base = new THREE.Mesh(tgGeoP, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.14, depthWrite: false, fog: false }));
    const fill = new THREE.Mesh(tgGeoP, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.32, depthWrite: false, fog: false }));
    base.scale.set(w, 1, len); fill.scale.set(w, 1, 0.01);
    // 테두리 두 줄: 반투명 띠만 있으면 화면 얼룩처럼 보여서, 경고 범위가 또렷하게 보이게 해요
    const em = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false, fog: false });
    for(const sd of [-1, 1]){ const ed = new THREE.Mesh(tgGeoP, em); ed.scale.set(0.07, 1, len); ed.position.set(sd * (w / 2 - 0.035), 0.002, 0); grp.add(ed); }
    grp.add(base, fill); grp.position.set(x, 0.07, z); grp.rotation.y = ang; E.scene.add(grp);
    const it = { grp, fill, len, w, t, max: t, onDone, kind: 'r', x, z, ang }; this.list.push(it); return it;
  }
  update(dt){
    for(let i = this.list.length - 1; i >= 0; i--){
      const it = this.list[i]; it.t -= dt; const k = 1 - Math.max(0, it.t / it.max);
      if(it.follow){ it.grp.position.x = it.follow.x; it.grp.position.z = it.follow.z; it.x = it.follow.x; it.z = it.follow.z; }
      if(it.kind === 'c') it.fill.scale.setScalar(Math.max(0.01, it.r * k)); else it.fill.scale.set(it.w, 1, Math.max(0.01, it.len * k));
      if(it.t <= 0){ this.remove(it); this.list.splice(i, 1); it.onDone && it.onDone(it); }
    }
  }
  remove(it){ E.scene.remove(it.grp); it.grp.traverse(o => { if(o.material) o.material.dispose(); }); }
  clear(){ this.list.forEach(it => this.remove(it)); this.list = []; }
}

// 떠오르는 숫자 (DOM)
export class Floaters {
  constructor(layer){ this.layer = layer; this.pool = []; this.list = []; this.v = new THREE.Vector3(); }
  add(x, y, z, text, cls = ''){
    let el = this.pool.pop(); if(!el){ el = document.createElement('div'); this.layer.appendChild(el); }
    el.className = 'fl ' + cls; el.textContent = text; el.style.display = '';
    this.list.push({ el, x, y, z, t: 0, dx: (Math.random() - 0.5) * 0.8 });
    if(this.list.length > 60){ const o = this.list.shift(); o.el.style.display = 'none'; this.pool.push(o.el); }
  }
  update(dt){
    const w = window.innerWidth, h = window.innerHeight;
    for(let i = this.list.length - 1; i >= 0; i--){
      const f = this.list[i]; f.t += dt;
      if(f.t > 0.9){ f.el.style.display = 'none'; this.pool.push(f.el); this.list.splice(i, 1); continue; }
      this.v.set(f.x + f.dx * f.t, f.y + f.t * 1.6, f.z).project(E.camera);
      const sx = (this.v.x * 0.5 + 0.5) * w, sy = (-this.v.y * 0.5 + 0.5) * h;
      const sc = f.t < 0.12 ? 0.6 + f.t * 5 : 1;
      f.el.style.transform = `translate(${sx}px,${sy}px) translate(-50%,-50%) scale(${sc})`;
      f.el.style.opacity = f.t > 0.6 ? (0.9 - f.t) / 0.3 : 1;
    }
  }
  clear(){ this.list.forEach(f => { f.el.style.display = 'none'; this.pool.push(f.el); }); this.list = []; }
}

export function worldToScreen(x, y, z){
  const v = new THREE.Vector3(x, y, z).project(E.camera);
  return [(v.x * 0.5 + 0.5) * window.innerWidth, (-v.y * 0.5 + 0.5) * window.innerHeight, v.z < 1];
}
// 화면 좌표 → 바닥 좌표
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
export function screenToGround(sx, sy){
  ray.setFromCamera(new THREE.Vector2(sx / window.innerWidth * 2 - 1, -(sy / window.innerHeight) * 2 + 1), E.camera);
  const p = new THREE.Vector3(); return ray.ray.intersectPlane(plane, p) ? p : null;
}

export function disposeGroup(g){
  E.scene.remove(g);
  g.traverse(o => { if(o.isInstancedMesh){ o.dispose(); if(o.material && o.material !== o.userData.shared) {} } });
}
