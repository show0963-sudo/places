/* 블레스 누크 옷장: 내 치수로 만드는 3D 아바타와 가상 피팅
   - 몸은 Quaternius "Universal Base Characters"(CC0)를 기본 체형으로 쓰고, 치수에 맞춰 정점과 뼈를 다시 배치해요.
   - 옷은 몸 표면을 바탕으로 기기 안에서 바로 만들어 입혀요(서버 전송 없음).
   - 자세는 뼈 방향을 정해서 만들고, 걷기·손 흔들기는 두 자세 사이를 오가요. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const BASE = new URL('./', import.meta.url).href;
const HAIRS = { long:'hair-long.glb', buns:'hair-buns.glb', parted:'hair-parted.glb', buzzed:'hair-buzzed.glb', short:'hair-short.glb' };
const SKIN = { light:[1.0,0.96,0.93, 0.10], mid:[0.93,0.84,0.76, 0], deep:[0.62,0.47,0.38, 0] };
const loader = new GLTFLoader();
const cache = {};
const load = f => cache[f] || (cache[f] = loader.loadAsync(BASE + f));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ell = (a, b) => Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))); // 타원 둘레(라마누잔)

/* ---------- 옷 종류 → 모양 ---------- */
const SHAPE = {
  sleeveless:{slot:'top', sleeve:0, hem:.53, off:.004, fab:'plain'},
  tee:{slot:'top', sleeve:.36, hem:.53, off:.005, fab:'plain'},
  polo:{slot:'top', sleeve:.36, hem:.53, off:.005, fab:'pique', collar:1},
  sporttop:{slot:'top', sleeve:.3, hem:.55, off:.003, fab:'plain'},
  longtee:{slot:'top', sleeve:.96, hem:.53, off:.005, fab:'plain'},
  shirt:{slot:'top', sleeve:.96, hem:.52, off:.006, fab:'plain', collar:1},
  blouse:{slot:'top', sleeve:.9, hem:.53, off:.007, fab:'plain'},
  sweat:{slot:'top', sleeve:.98, hem:.525, off:.011, fab:'fleece'},
  hoodie:{slot:'top', sleeve:.98, hem:.52, off:.012, fab:'fleece', hood:1},
  knit:{slot:'top', sleeve:.98, hem:.525, off:.011, fab:'knit'},
  turtle:{slot:'top', sleeve:.98, hem:.53, off:.009, fab:'knit', neck:1},
  jeans:{slot:'bottom', len:.97, top:.575, off:.006, fab:'denim'},
  slacks:{slot:'bottom', len:.98, top:.58, off:.006, fab:'plain', flare:.2},
  cotton:{slot:'bottom', len:.97, top:.575, off:.006, fab:'twill'},
  wide:{slot:'bottom', len:.99, top:.58, off:.008, fab:'plain', flare:1},
  shorts:{slot:'bottom', len:.42, top:.575, off:.007, fab:'twill', flare:.6},
  jogger:{slot:'bottom', len:.95, top:.575, off:.009, fab:'fleece'},
  fleecepants:{slot:'bottom', len:.97, top:.575, off:.011, fab:'fleece'},
  skirt:{slot:'bottom', skirt:.37, top:.6, off:.006, fab:'plain'},
  longskirt:{slot:'bottom', skirt:.1, top:.6, off:.006, fab:'plain'},
  dress:{slot:'dress', sleeve:.18, hem:.5, skirt:.34, off:.006, fab:'plain'},
  knitdress:{slot:'dress', sleeve:.98, hem:.5, skirt:.3, off:.009, fab:'knit'},
  cardigan:{slot:'outer', sleeve:1, hem:.47, off:.017, fab:'knit', open:1},
  windbreaker:{slot:'outer', sleeve:1, hem:.47, off:.018, fab:'nylon'},
  jacket:{slot:'outer', sleeve:1, hem:.46, off:.018, fab:'twill', open:1, collar:1},
  denimjk:{slot:'outer', sleeve:1, hem:.5, off:.018, fab:'denim', collar:1},
  trench:{slot:'outer', sleeve:1, hem:.54, off:.02, fab:'twill', coat:.27, collar:1},
  lightdown:{slot:'outer', sleeve:1, hem:.47, off:.024, fab:'quilt'},
  coat:{slot:'outer', sleeve:1, hem:.54, off:.022, fab:'wool', coat:.28, collar:1},
  padding:{slot:'outer', sleeve:1, hem:.45, off:.042, fab:'quilt', neck:1},
  sneakers:{slot:'shoes', up:.012, off:.008, fab:'shoe'},
  loafers:{slot:'shoes', up:0, off:.005, fab:'leather'},
  heels:{slot:'shoes', up:0, off:.004, fab:'leather'},
  boots:{slot:'shoes', up:.11, off:.01, fab:'leather'},
  sandals:{slot:'shoes', up:-.01, off:.004, fab:'leather'}
};
export const shapeOf = sub => SHAPE[sub] || null;

/* ---------- 천 질감(캔버스로 만든 무늬) ---------- */
const texCache = {};
function fabricTex(kind){
  if(texCache[kind]) return texCache[kind];
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128);
  const shade = (a) => `rgba(0,0,0,${a})`;
  if(kind === 'knit'){ for(let x = 0; x < 128; x += 8){ g.fillStyle = shade(.10); g.fillRect(x, 0, 3, 128); } for(let y = 0; y < 128; y += 4){ g.fillStyle = shade(.04); g.fillRect(0, y, 128, 1); } }
  else if(kind === 'denim' || kind === 'twill'){ g.strokeStyle = shade(kind === 'denim' ? .14 : .07); g.lineWidth = 1.5; for(let i = -128; i < 256; i += 5){ g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke(); } if(kind === 'denim'){ for(let i = 0; i < 900; i++){ g.fillStyle = `rgba(255,255,255,${Math.random() * .18})`; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 1); } } }
  else if(kind === 'quilt'){ for(let y = 0; y < 128; y += 32){ const gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, shade(.22)); gr.addColorStop(.18, shade(0)); gr.addColorStop(.8, shade(.02)); gr.addColorStop(1, shade(.2)); g.fillStyle = gr; g.fillRect(0, y, 128, 32); } }
  else if(kind === 'pique'){ for(let y = 0; y < 128; y += 4) for(let x = (y / 4 % 2) * 2; x < 128; x += 4){ g.fillStyle = shade(.06); g.fillRect(x, y, 2, 2); } }
  else if(kind === 'wool' || kind === 'fleece'){ for(let i = 0; i < 2600; i++){ g.fillStyle = shade(Math.random() * .07); g.fillRect(Math.random() * 128, Math.random() * 128, 1.5, 1.5); } }
  else { for(let i = 0; i < 1200; i++){ g.fillStyle = shade(Math.random() * .04); g.fillRect(Math.random() * 128, Math.random() * 128, 1, 1); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (texCache[kind] = t);
}
const ROUGH = { plain:.85, pique:.9, fleece:.95, knit:.95, denim:.9, twill:.85, nylon:.45, quilt:.5, wool:.95, shoe:.6, leather:.38 };
const REPEAT = { plain:[6, 8], pique:[10, 14], fleece:[6, 8], knit:[14, 10], denim:[10, 14], twill:[10, 14], nylon:[6, 8], quilt:[1, 7], wool:[6, 8], shoe:[4, 4], leather:[4, 4] };

/* ---------- 본체 ---------- */
export async function createAvatar(canvas, opt = {}){
  const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true, preserveDrawingBuffer:true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, .05, 50);
  camera.position.set(.6, 1.15, 4.6);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.enablePan = false; controls.minDistance = 1.2; controls.maxDistance = 7;
  controls.minPolarAngle = .35; controls.maxPolarAngle = 1.75; controls.target.set(0, .95, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9c958c, 1.0));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(2.2, 3.4, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0xcfe2ff, 1.1); rim.position.set(-2.5, 2.2, -2.6); scene.add(rim);
  // 바닥 그림자(가벼운 원형 그라데이션)
  const sc = document.createElement('canvas'); sc.width = sc.height = 128; const sg = sc.getContext('2d');
  const rg = sg.createRadialGradient(64, 64, 4, 64, 64, 62); rg.addColorStop(0, 'rgba(0,0,0,.34)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); sg.fillStyle = rg; sg.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ map:new THREE.CanvasTexture(sc), transparent:true, depthWrite:false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .002; scene.add(shadow);
  const stool = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, 1, 40), new THREE.MeshStandardMaterial({ color:0xd9d4cc, roughness:.6 }));
  stool.visible = false; scene.add(stool);

  const holder = new THREE.Group(); scene.add(holder);
  const st = { body:null, outfit:[], pose:'stand', auto:false, t0:performance.now(), rig:null, poses:{}, cur:null, dirty:true, gender:null, hair:null, raf:0, alive:true, reqId:0 };

  function size(){ const w = canvas.clientWidth || 300, h = canvas.clientHeight || 400; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  const ro = new ResizeObserver(size); ro.observe(canvas); size();

  /* ----- 기본 체형 불러와서 치수에 맞추기 ----- */
  async function build(body){
    const id = ++st.reqId;
    const gender = body.g === 'm' ? 'm' : 'f';
    const hairKey = HAIRS[body.hair] ? body.hair : (gender === 'm' ? 'parted' : 'long');
    const [gl, hgl] = await Promise.all([load(gender === 'm' ? 'male.glb' : 'female.glb'), hairKey === 'none' ? null : load(HAIRS[hairKey])]);
    if(id !== st.reqId || !st.alive) return;
    // 원본은 캐시에 두고 매번 복제해서 바꾼다
    const src = gl.scene;
    const root = cloneSkinned(src);
    root.updateMatrixWorld(true);
    const skins = []; root.traverse(o => { if(o.isSkinnedMesh) skins.push(o); });
    const main = skins.reduce((a, b) => (b.geometry.attributes.position.count > a.geometry.attributes.position.count ? b : a));
    const skel = main.skeleton, bones = skel.bones, byName = Object.fromEntries(bones.map(b => [b.name, b]));
    const W = n => byName[n].getWorldPosition(new THREE.Vector3());
    // 원본 자세에서의 기준점
    const pos0 = main.geometry.attributes.position;
    let top = 0, minY = 1e9; for(let i = 0; i < pos0.count; i++){ const y = pos0.getY(i); if(y > top) top = y; if(y < minY) minY = y; }
    const H0 = top - minY;
    const side = Math.sign(W('upperarm_l').x) || 1; // 왼쪽이 +x인지
    const L = {
      H:H0, top, floor:minY,
      shX:Math.abs(W('upperarm_l').x), shY:W('upperarm_l').y,
      elX:Math.abs(W('lowerarm_l').x), wrX:Math.abs(W('hand_l').x),
      hipJ:W('thigh_l').y, legX:Math.abs(W('thigh_l').x), knee:W('calf_l').y, ankle:W('foot_l').y,
      neck:W('neck_01').y, head:W('Head').y, side
    };
    // 가랑이 높이: 다리 사이 가운데(x≈0)에서 가장 낮은 몸 표면
    L.crotch = L.hipJ - .07 * H0 / 1.8;
    { let c = 1e9; for(let i = 0; i < pos0.count; i++){ const x = pos0.getX(i), y = pos0.getY(i); if(Math.abs(x) < .012 && y > L.knee + .1 && y < L.hipJ + .05 && y < c) c = y; } if(c < 1e8) L.crotch = c; }
    const fwd = Math.sign(skins.find(s => /eye/i.test(s.name)) ? centerOf(skins.find(s => /eye/i.test(s.name))).z - W('Head').z : 1) || 1;

    // 원본 둘레 재기(띠별 중심도 같이)
    const meas = (y0, f) => sliceEllipse(pos0, y0, .012 * H0 / 1.8, f);
    const torsoOnly = (x) => Math.abs(x) < L.shX * .98;
    const c0 = { chest:meas(minY + .73 * H0, torsoOnly), waist:meas(minY + .625 * H0, torsoOnly), hip:meas(minY + .525 * H0, torsoOnly),
                 thigh:meas(L.crotch - .04 * H0, x => x * side > 0), neckC:meas(L.neck + .03 * H0 / 1.8, torsoOnly), shoulderW:sliceWidth(pos0, L.shY - .03 * H0 / 1.8, x => Math.abs(x) < L.shX + .07) };

    // 사용자 치수 → 배율
    const hM = clamp((+body.h || (gender === 'm' ? 174 : 162)) / 100, 1.2, 2.2);
    const S = hM / H0;                // 전체 크기(나중에 그룹에 적용)
    const bmi = (+body.w || 0) > 0 ? body.w / (hM * hM) : 21.5;
    const bF = clamp(Math.pow(bmi / 21.5, .55), .8, 1.45);   // 몸무게만 있을 때 둘레 기본 배율
    const circ = (cm, ref) => cm > 0 ? clamp(cm / 100 / (ell(ref.a, ref.b) * 1.06 * S), .72, 1.7) : null; // 몸 단면은 타원보다 조금 각져서 6% 보정
    const F = {
      chest:circ(body.chest, c0.chest) || bF, waist:circ(body.waist, c0.waist) || clamp(Math.pow(bmi / 21.5, .8), .78, 1.6),
      hip:circ(body.hip, c0.hip) || bF, thigh:circ(body.thigh, c0.thigh) || clamp(Math.pow(bmi / 21.5, .7), .78, 1.55),
      neck:circ(body.neck, c0.neckC) || clamp(Math.pow(bmi / 21.5, .35), .9, 1.2), arm:clamp(Math.pow(bmi / 21.5, .6), .8, 1.45) * (gender === 'm' ? .86 : .95)
    };
    F.calf = 1 + (F.thigh - 1) * .55;
    const sF = body.shoulder > 0 ? clamp(body.shoulder / 100 / (c0.shoulderW * S), .8, 1.25) : clamp(1 + (bF - 1) * .3, .92, 1.1) * (gender === 'm' ? .95 : 1);
    // 다리 길이(안쪽 솔기, 가랑이~바닥)
    let kL = 1;
    if(body.inseam > 0){ const r = clamp(body.inseam / (hM * 100), .38, .52), cr = L.crotch - minY, tp = H0; kL = clamp(r * (tp - cr) / (cr * (1 - r)), .86, 1.16); }
    // 팔 길이(어깨~손목)
    const arm0 = (L.wrX - L.shX);
    const kA = body.arm > 0 ? clamp(body.arm / 100 / (arm0 * S * (1 + (kL - 1) * 0)) , .85, 1.18) : 1;
    // 발 길이(mm)
    const footLen0 = footLength(pos0, L, minY);
    const kFt = body.foot > 0 ? clamp(body.foot / 1000 / (footLen0 * S), .85, 1.18) : 1;

    // 띠별 몸 중심(z)
    const zc = bandCenters(pos0, minY, H0, torsoOnly);
    const legC = bandLegCenters(pos0, minY, H0, side, L.crotch);
    const yF = y => { // 높이별 몸통 둘레 배율
      const h = (y - minY) / H0;
      const pts = [[.46, F.hip], [.525, F.hip], [.625, F.waist], [.73, F.chest], [.79, 1 + (F.chest - 1) * .45], [.84, F.neck], [.9, 1]];
      if(h <= pts[0][0]) return pts[0][1];
      for(let i = 1; i < pts.length; i++) if(h <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (h - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]));
      return 1;
    };
    const legDY = (L.crotch - L.ankle) * (kL - 1); // 다리를 늘린 만큼 위쪽을 올림
    const kneeT = (L.crotch - L.knee);
    // 정점과 뼈 위치를 같은 규칙으로 옮기는 함수(원본 T자세 기준)
    const map = (x, y, z, out) => {
      let X = x, Y = y, Z = z;
      const ax = Math.abs(x), sg = Math.sign(x) || 1;
      if(y >= L.crotch){
        // 몸통: 팔 쪽으로 갈수록 배율을 줄임
        const tw = 1 - smooth(L.shX * .72, L.shX * 1.02, ax) * smooth(L.shY - .2 * H0 / 1.8, L.shY - .05 * H0 / 1.8, y);
        const f = lerp(1, yF(y), tw), zz = zc(y);
        if(ax < L.shX * 1.02 || y < L.shY - .2 * H0 / 1.8){ X = x * f; Z = zz + (z - zz) * f; }
        else { // 팔
          const ay = L.shY, f2 = F.arm, t = smooth(L.shX, L.shX * 1.25, ax);
          const ff = lerp(yF(y), f2, t);
          Y = ay + (y - ay) * ff; Z = zz + (z - zz) * ff; X = x;
          // 팔 길이
          const along = ax - L.shX; const nax = L.shX + Math.min(along, L.wrX - L.shX) * kA + Math.max(0, along - (L.wrX - L.shX));
          X = sg * nax;
        }
        // 어깨 너비: 위쪽일수록 좌우로 벌림
        const sw = smooth(L.shY - .25 * H0 / 1.8, L.shY - .02 * H0 / 1.8, Y);
        if(sw > 0){ const k = lerp(1, sF, sw); const aX = Math.abs(X); X = Math.sign(X) * (aX <= L.shX ? aX * k : aX + L.shX * (k - 1)); }
        Y += legDY;
      } else {
        // 다리: 다리 중심선 기준으로 굵기, 길이는 발목~가랑이 사이를 늘림
        const s2 = x * side >= 0 ? 1 : -1, c = legC(y, s2), t = clamp((L.crotch - y) / Math.max(.01, kneeT), 0, 1);
        const fT = y > L.knee ? lerp(lerp(F.hip, F.thigh, smooth(0, .35, t)), F.calf, smooth(.6, 1, t)) : lerp(F.calf, 1, smooth(L.knee, L.ankle, y) * .7);
        const axShift = lerp(F.hip, 1, smooth(0, 1, t));
        X = c.x * axShift + (x - c.x) * fT; Z = c.z + (z - c.z) * fT;
        if(y > L.ankle) Y = L.ankle + (y - L.ankle) * kL - (L.ankle - minY) * 0;
        else { // 발: 길이만 맞춤
          Y = y; const fz = c.z; Z = fz + (Z - fz) * kFt;
        }
        if(y > L.ankle) Y += 0; // 바닥 고정
      }
      out.set(X, Y, Z); return out;
    };
    // 정점 옮기기(눈·눈썹 포함)
    const tmp = new THREE.Vector3();
    for(const s of skins){
      const g = s.geometry = s.geometry.clone(), p = g.attributes.position;
      for(let i = 0; i < p.count; i++){ map(p.getX(i), p.getY(i), p.getZ(i), tmp); p.setXYZ(i, tmp.x, tmp.y, tmp.z); }
      p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
    }
    // 뼈 옮기기: 위에서 아래로 차례로, 회전은 그대로 두고 위치만
    const newW = new Map(); bones.forEach(b => { const w = b.getWorldPosition(new THREE.Vector3()); newW.set(b, map(w.x, w.y, w.z, new THREE.Vector3())); });
    const order = []; (function walk(b){ order.push(b); b.children.forEach(c => c.isBone && walk(c)); })(bones.find(b => !b.parent || !b.parent.isBone));
    for(const b of order){ if(b.parent){ b.parent.updateMatrixWorld(true); const lp = b.parent.worldToLocal(newW.get(b).clone()); b.position.copy(lp); } b.updateMatrixWorld(true); }
    root.updateMatrixWorld(true);
    skel.calculateInverses();
    skins.forEach(s => { s.bind(skel, s.matrixWorld); s.frustumCulled = false; });

    // 머리카락: 같은 뼈대에 붙임(뼈 번호를 몸 뼈대 순서로 바꿈)
    let hairMesh = null;
    if(hgl){
      let hs = null; hgl.scene.traverse(o => { if(o.isSkinnedMesh && !hs) hs = o; });
      if(hs){
        const g = hs.geometry.clone(), p = g.attributes.position, si = g.attributes.skinIndex;
        const remap = hs.skeleton.bones.map(b => bones.indexOf(byName[b.name]));
        for(let i = 0; i < p.count; i++){ map(p.getX(i), p.getY(i), p.getZ(i), tmp); p.setXYZ(i, tmp.x, tmp.y, tmp.z); for(let k = 0; k < 4; k++) si.setComponent(i, k, Math.max(0, remap[si.getComponent(i, k)])); }
        g.computeVertexNormals();
        hairMesh = new THREE.SkinnedMesh(g, hs.material.clone());
        hairMesh.material.color.set(body.hairColor || '#3a2a20'); hairMesh.material.alphaTest = .5; hairMesh.material.side = THREE.DoubleSide;
        hairMesh.frustumCulled = false; main.parent.add(hairMesh); hairMesh.bind(skel, main.matrixWorld);
      }
    }
    // 피부 톤
    const tone = SKIN[body.skin] || SKIN.mid;
    skins.forEach(s => { const ms = Array.isArray(s.material) ? s.material : [s.material]; s.material = ms.map(m => { m = m.clone(); if(s !== main && /hair|brow/i.test(m.name + s.name)){ m.color.set(body.hairColor || '#3a2a20'); m.alphaTest = .5; } if(s === main){ m.color.setRGB(tone[0], tone[1], tone[2]); m.emissive = new THREE.Color(tone[3] * .55, tone[3] * .45, tone[3] * .4); } return m; }); if(s.material.length === 1) s.material = s.material[0]; });

    // 새 기준점(옮긴 뒤)
    const L2 = { ...L, shX:L.shX * sF, shY:L.shY + legDY, wrX:(L.shX * sF) + (L.wrX - L.shX) * kA, elX:L.shX * sF + (L.elX - L.shX) * kA,
      crotch:L.crotch + legDY, hipJ:L.hipJ + legDY, knee:L.ankle + (L.knee - L.ankle) * kL, neck:L.neck + legDY, top:top + legDY, H:H0 + legDY, fwd };
    // 다른 물체는 전부 치우고 새로 넣기
    disposeGroup(holder); holder.clear();
    holder.add(root); holder.scale.setScalar(S);
    const rig = { root, skins, main, skel, bones, byName, L:L2, map, origIndex:main.geometry.index.clone(), hairMesh, F, kL, S, side, fwd, gender, hM };
    rig.rest = new Map(bones.map(b => [b, b.quaternion.clone()]));
    rig.restPos = new Map(bones.map(b => [b, b.position.clone()]));
    rig.groundY0 = (() => { root.updateMatrixWorld(true); return Math.min(byName.ball_l.getWorldPosition(new THREE.Vector3()).y, byName.ball_r.getWorldPosition(new THREE.Vector3()).y); })();
    st.rig = rig; st.gender = gender;
    st.poses = makePoses(rig);
    st.cur = null;
    applyOutfit();
    // 카메라 높이 맞추기
    const mid = L2.H * S * .52; controls.target.set(0, mid, 0); camera.position.set(.55, mid + .2, hM * 2.45 + .4); controls.update();
    st.dirty = true;
  }

  /* ----- 자세 ----- */
  function makePoses(rig){
    const { byName:B, side:s, fwd:f } = rig;
    const V = (x, y, z) => new THREE.Vector3(x, y, z * f).normalize();
    const L = (x) => x * s, R = (x) => -x * s;
    const defs = {
      stand:[['upperarm_l','lowerarm_l',V(L(.2), -1, .03)], ['lowerarm_l','hand_l',V(L(.1), -1, .14)], ['upperarm_r','lowerarm_r',V(R(.2), -1, .03)], ['lowerarm_r','hand_r',V(R(.1), -1, .14)],
             ['thigh_l','calf_l',V(L(.04), -1, 0)], ['thigh_r','calf_r',V(R(.04), -1, 0)], ['calf_l','foot_l',V(L(.01), -1, -.02)], ['calf_r','foot_r',V(R(.01), -1, -.02)]],
      attention:[['upperarm_l','lowerarm_l',V(L(.07), -1, 0)], ['lowerarm_l','hand_l',V(L(.04), -1, .03)], ['upperarm_r','lowerarm_r',V(R(.07), -1, 0)], ['lowerarm_r','hand_r',V(R(.04), -1, .03)],
             ['thigh_l','calf_l',V(L(.015), -1, 0)], ['thigh_r','calf_r',V(R(.015), -1, 0)], ['calf_l','foot_l',V(0, -1, -.02)], ['calf_r','foot_r',V(0, -1, -.02)]],
      hips:[['upperarm_l','lowerarm_l',V(L(.72), -1, -.16)], ['lowerarm_l','hand_l',V(R(.69), -.63, .31)], ['upperarm_r','lowerarm_r',V(R(.72), -1, -.16)], ['lowerarm_r','hand_r',V(L(.69), -.63, .31)],
             ['thigh_l','calf_l',V(L(.09), -1, 0)], ['thigh_r','calf_r',V(R(.09), -1, 0)], ['calf_l','foot_l',V(L(.02), -1, 0)], ['calf_r','foot_r',V(R(.02), -1, 0)]],
      contra:[['upperarm_l','lowerarm_l',V(L(.16), -1, .02)], ['lowerarm_l','hand_l',V(L(.06), -1, .16)], ['upperarm_r','lowerarm_r',V(R(.72), -1, -.16)], ['lowerarm_r','hand_r',V(L(.69), -.63, .31)],
             ['thigh_l','calf_l',V(R(.06), -1, .16)], ['calf_l','foot_l',V(L(.08), -1, -.18)], ['thigh_r','calf_r',V(R(.1), -1, 0)], ['calf_r','foot_r',V(R(.03), -1, 0)]],
      walkA:[['thigh_l','calf_l',V(L(.03), -1, .42)], ['calf_l','foot_l',V(0, -1, .08)], ['thigh_r','calf_r',V(R(.03), -1, -.32)], ['calf_r','foot_r',V(0, -1, -.6)],
             ['upperarm_l','lowerarm_l',V(L(.14), -1, -.34)], ['lowerarm_l','hand_l',V(L(.08), -1, -.12)], ['upperarm_r','lowerarm_r',V(R(.14), -1, .34)], ['lowerarm_r','hand_r',V(R(.06), -.8, .62)]],
      walkB:[['thigh_r','calf_r',V(R(.03), -1, .42)], ['calf_r','foot_r',V(0, -1, .08)], ['thigh_l','calf_l',V(L(.03), -1, -.32)], ['calf_l','foot_l',V(0, -1, -.6)],
             ['upperarm_r','lowerarm_r',V(R(.14), -1, -.34)], ['lowerarm_r','hand_r',V(R(.08), -1, -.12)], ['upperarm_l','lowerarm_l',V(L(.14), -1, .34)], ['lowerarm_l','hand_l',V(L(.06), -.8, .62)]],
      waveA:[['upperarm_l','lowerarm_l',V(L(.2), -1, .03)], ['lowerarm_l','hand_l',V(L(.1), -1, .14)], ['upperarm_r','lowerarm_r',V(R(1), .35, .12)], ['lowerarm_r','hand_r',V(R(.35), 1, .15)],
             ['thigh_l','calf_l',V(L(.05), -1, 0)], ['thigh_r','calf_r',V(R(.05), -1, 0)], ['calf_l','foot_l',V(0, -1, -.02)], ['calf_r','foot_r',V(0, -1, -.02)]],
      waveB:[['upperarm_l','lowerarm_l',V(L(.2), -1, .03)], ['lowerarm_l','hand_l',V(L(.1), -1, .14)], ['upperarm_r','lowerarm_r',V(R(1), .35, .12)], ['lowerarm_r','hand_r',V(R(-.15), 1, .1)],
             ['thigh_l','calf_l',V(L(.05), -1, 0)], ['thigh_r','calf_r',V(R(.05), -1, 0)], ['calf_l','foot_l',V(0, -1, -.02)], ['calf_r','foot_r',V(0, -1, -.02)]],
      sit:[['thigh_l','calf_l',V(L(.14), -.12, 1)], ['thigh_r','calf_r',V(R(.14), -.12, 1)], ['calf_l','foot_l',V(L(.02), -1, .08)], ['calf_r','foot_r',V(R(.02), -1, .08)],
           ['upperarm_l','lowerarm_l',V(L(.16), -1, .32)], ['lowerarm_l','hand_l',V(L(.02), -.35, 1)], ['upperarm_r','lowerarm_r',V(R(.16), -1, .32)], ['lowerarm_r','hand_r',V(R(.02), -.35, 1)]]
    };
    const out = {};
    for(const [k, d] of Object.entries(defs)) out[k] = solve(rig, d, k === 'sit');
    return out;
  }
  function solve(rig, def, sit){
    const { bones, rest, byName:B, root } = rig;
    bones.forEach(b => b.quaternion.copy(rest.get(b)));
    root.updateMatrixWorld(true);
    // 손가락 살짝 구부리기
    const curl = (b, a) => { const bn = B[b]; if(bn) bn.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), a)); };
    for(const sd of ['l', 'r']) for(const f of ['index', 'middle', 'ring', 'pinky']) for(const j of ['01', '02', '03']) curl(`${f}_${j}_${sd}`, j === '01' ? .12 : .22);
    root.updateMatrixWorld(true);
    const a = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Quaternion(), pq = new THREE.Quaternion(), wq = new THREE.Quaternion();
    for(const [bn, cn, dir] of def){
      const b = B[bn], ch = B[cn]; if(!b || !ch) continue;
      b.getWorldPosition(a); ch.getWorldPosition(c);
      const d = c.sub(a).normalize();
      q.setFromUnitVectors(d, dir);
      b.getWorldQuaternion(wq); wq.premultiply(q);
      b.parent.getWorldQuaternion(pq); b.quaternion.copy(pq.invert().multiply(wq));
      b.updateMatrixWorld(true);
    }
    const snap = new Map(bones.map(b => [b, b.quaternion.clone()]));
    // 발이 바닥에 닿도록 높이
    root.updateMatrixWorld(true);
    const gy = Math.min(B.ball_l.getWorldPosition(a).y, B.ball_r.getWorldPosition(c).y, B.foot_l.getWorldPosition(new THREE.Vector3()).y - .06, B.foot_r.getWorldPosition(new THREE.Vector3()).y - .06);
    const lift = rig.groundY0 - gy;
    const pel = B.pelvis.getWorldPosition(new THREE.Vector3()).y;
    bones.forEach(b => b.quaternion.copy(rest.get(b)));
    root.updateMatrixWorld(true);
    return { q:snap, lift, sit, seat:pel + lift - .1 };
  }

  /* ----- 옷 만들기 ----- */
  function regionTest(rig, sh){
    const L = rig.L, Hm = L.H / 1.8, fl = L.floor;
    const yAt = h => fl + h * L.H;
    if(sh.slot === 'top' || sh.slot === 'dress' || sh.slot === 'outer'){
      const hem = yAt(sh.hem), neckTop = sh.neck ? L.neck + .07 * Hm : (sh.hood ? L.neck + .03 * Hm : L.neck + .004 * Hm), neckR = .095 * Hm, shTop = L.neck + .14 * Hm;
      const sleeveEnd = L.shX + (sh.sleeve || 0) * (L.wrX - L.shX) * 1.0;
      const armpit = L.shY - .09 * Hm;
      const t = (x, y, z, m = 0) => {
        const ax = Math.abs(x);
        if(y < hem + m || y > (ax < neckR ? neckTop : shTop) - m) return false;
        if(y < armpit - .02 * Hm) return true; // 겨드랑이 아래는 팔이 없음(기본 T자세)
        if(ax <= L.shX * .98) return true;
        if(!sh.sleeve) return ax < L.shX * 1.04 - m;
        return ax < sleeveEnd - m * 2;
      };
      // 옷단을 곧게: 경계 밖 꼭짓점을 경계선으로 당김
      const near = .04 * Hm;
      t.clamp = v => { const ax = Math.abs(v.x);
        if(ax < neckR && v.y > neckTop - near * .6) v.y = neckTop;
        else if(v.y < armpit - .02 * Hm && v.y < hem + near) v.y = hem;
        else if(v.y >= armpit - .02 * Hm && sh.sleeve && ax > L.shX * 1.1 && ax > sleeveEnd - near) v.x = Math.sign(v.x) * sleeveEnd; };
      return t;
    }
    if(sh.slot === 'bottom'){
      const topY = yAt(sh.top || .575);
      if(sh.skirt) return (x, y) => false; // 치마는 따로 원통으로
      const hem = sh.len >= .9 ? L.floor + (L.ankle - L.floor) * 1.15 + (1 - sh.len) * L.H : L.crotch - (L.crotch - L.knee) * (sh.len / .5) * .55;
      const t = (x, y, z, m = 0) => y >= hem + m && y <= topY - m;
      t.clamp = v => { if(v.y < hem + .04 * L.H / 1.8) v.y = hem; else if(v.y > topY - .04 * L.H / 1.8) v.y = topY; };
      return t;
    }
    if(sh.slot === 'shoes'){
      const lim = L.ankle + (sh.up || 0) * L.H + .015 * Hm;
      const t = (x, y, z, m = 0) => y <= lim - m;
      t.clamp = v => { if(v.y > lim - .03 * L.H / 1.8) v.y = lim; };
      return t;
    }
    return () => false;
  }
  function garmentMesh(rig, sh, color, layer){
    const g0 = rig.main.geometry, p = g0.attributes.position, n = g0.attributes.normal, idx = rig.origIndex.array;
    const test = regionTest(rig, sh);
    const keep = [];
    const inside = new Uint8Array(p.count); for(let i = 0; i < p.count; i++) inside[i] = test(p.getX(i), p.getY(i), p.getZ(i)) ? 1 : 0;
    // 꼭짓점 3개 중 2개 이상 들어오면 포함하고, 밖의 하나는 경계로 당겨서 옷단을 곧게
    for(let i = 0; i < idx.length; i += 3){ const a = idx[i], b = idx[i + 1], c = idx[i + 2]; if(inside[a] + inside[b] + inside[c] === 3) keep.push(a, b, c); }
    // 옷단을 곧게: 가장자리 꼭짓점 중 경계선 가까운 것을 경계선으로 내림
    const onEdge = new Uint8Array(p.count);
    { const key = i => Math.round(p.getX(i) * 2000) + ',' + Math.round(p.getY(i) * 2000) + ',' + Math.round(p.getZ(i) * 2000); const id = new Map(), wid = new Int32Array(p.count);
      for(let i = 0; i < p.count; i++){ const k = key(i); if(!id.has(k)) id.set(k, i); wid[i] = id.get(k); }
      const ec = new Map(); for(let i = 0; i < keep.length; i += 3) for(let j = 0; j < 3; j++){ const a = wid[keep[i + j]], b = wid[keep[i + (j + 1) % 3]], k = a < b ? a + '_' + b : b + '_' + a; ec.set(k, (ec.get(k) || 0) + 1); }
      const ew = new Set(); ec.forEach((c, k) => { if(c === 1){ const [a, b] = k.split('_'); ew.add(+a); ew.add(+b); } });
      for(let i = 0; i < p.count; i++) if(ew.has(wid[i])) onEdge[i] = 1; }
    const cv = new THREE.Vector3();
    if(!keep.length) return null;
    const g = new THREE.BufferGeometry();
    const P = new Float32Array(p.count * 3), UV = new Float32Array(p.count * 2);
    const L = rig.L, off = (sh.off || .005) + layer * .007;
    const flareY = sh.slot === 'bottom' ? L.crotch : null;
    for(let i = 0; i < p.count; i++){
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if(onEdge[i] && test.clamp){ cv.set(x, y, z); test.clamp(cv); x = cv.x; y = cv.y; z = cv.z; }
      let o = off;
      if(sh.flare && flareY !== null && y < flareY){ o += sh.flare * .05 * smooth(L.crotch, L.floor, y) * (L.H / 1.8); }
      if(sh.slot === 'outer' && Math.abs(x) < L.shX && y < L.shY) o += .004;
      x += n.getX(i) * o; y += n.getY(i) * o * (sh.slot === 'shoes' ? .4 : 1); z += n.getZ(i) * o;
      if(sh.slot === 'shoes' && y < L.floor + .004) y = L.floor - .002;
      P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
      const ax = Math.abs(x);
      if(ax > L.shX && y > L.shY - .2){ UV[i * 2] = Math.atan2(y - L.shY, z) / (2 * Math.PI) + .5; UV[i * 2 + 1] = ax * 1.6; }
      else { UV[i * 2] = Math.atan2(x, z) / (2 * Math.PI) + .5; UV[i * 2 + 1] = y * .9; }
    }
    if(sh.slot === 'shoes') shoeShape(P, p, keep, L, sh);
    else drape(P, n, keep, sh.slot === 'shoes' ? 60 : sh.slot === 'bottom' ? 30 : sh.slot === 'outer' ? 80 : 60, p, sh.slot === 'shoes' ? .012 : sh.slot === 'outer' ? .008 : sh.slot === 'bottom' ? .007 : .004);
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
    g.setAttribute('skinIndex', g0.attributes.skinIndex);
    g.setAttribute('skinWeight', g0.attributes.skinWeight);
    g.setIndex(keep);
    g.computeVertexNormals();
    if(sh.slot === 'shoes'){
      const C = new Float32Array(p.count * 3), sole = sh.fab === 'shoe' ? [3.2, 3.2, 3.2] : [.35, .33, .32];
      for(let i = 0; i < p.count; i++){ const isSole = P[i * 3 + 1] < L.floor + .014; const c = isSole ? sole : [1, 1, 1]; C.set(c, i * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    }
    const m = mesh(rig, g, color, sh.fab);
    if(sh.slot === 'shoes') m.material.vertexColors = true;
    m.userData.test = test;
    return m;
  }
  function mesh(rig, g, color, fab){
    const tex = fabricTex(fab === 'shoe' || fab === 'leather' ? 'plain' : fab).clone(); tex.needsUpdate = true;
    const rp = REPEAT[fab] || [6, 8]; tex.repeat.set(rp[0], rp[1]);
    const mat = new THREE.MeshStandardMaterial({ color:new THREE.Color(color || '#9A9A9E'), map:tex, roughness:ROUGH[fab] ?? .8, metalness:0, side:THREE.DoubleSide });
    const m = new THREE.SkinnedMesh(g, mat); m.frustumCulled = false;
    rig.main.parent.add(m); m.bind(rig.skel, rig.main.bindMatrix);
    return m;
  }
  // 치마·코트 아랫단: 골반과 허벅지에 나눠 붙인 원뿔
  function skirtMesh(rig, sh, color, topH, botH, layer, flare = 1.28){
    const L = rig.L, yTop = L.floor + topH * L.H, yBot = L.floor + botH * L.H;
    const p = rig.main.geometry.attributes.position;
    const e0 = sliceEllipse(p, yTop, .01, x => Math.abs(x) < L.shX * 1.2);
    let ea = 0, eb = 0, czs = 0, cn = 0;
    for(let yy = yTop; yy >= Math.min(yTop, L.crotch) - .1; yy -= .02){ const e = sliceEllipse(p, yy, .01, null); if(e.a > ea) ea = e.a; if(e.b > eb) eb = e.b; czs += e.cz; cn++; }
    const a0 = ea + .014 + layer * .01 + (sh.off || 0), b0 = eb + .014 + layer * .01 + (sh.off || 0), cz = czs / Math.max(1, cn);
    const seg = 48, rows = 14, P = [], UV = [], SI = [], SW = [], I = [];
    const bi = n => rig.bones.indexOf(rig.byName[n]);
    const pel = bi('pelvis'), tl = bi('thigh_l'), tr = bi('thigh_r'), cl = bi('calf_l'), cr = bi('calf_r'), sp = bi('spine_01');
    for(let r = 0; r <= rows; r++){
      const t = r / rows, y = lerp(yTop, yBot, t);
      const k = lerp(1, flare, Math.pow(t, .9)), gr = smooth(0, .3, t);
      const ra = lerp(e0.a + .014 + layer * .01 + (sh.off || 0), a0, gr), rb = lerp(e0.b + .014 + layer * .01 + (sh.off || 0), b0, gr);
      for(let s = 0; s <= seg; s++){
        const th = s / seg * Math.PI * 2, x = Math.sin(th) * ra * k, z = cz + Math.cos(th) * rb * k;
        P.push(x, y, z); UV.push(s / seg * 3, y * 4);
        const sideL = (x * rig.side) >= 0, wl = clamp((L.crotch + .05 - y) / (L.crotch - L.knee + .05), 0, 1) * .55;
        const kneeW = y < L.knee ? clamp((L.knee - y) / .25, 0, 1) * .35 : 0;
        const across = Math.abs(Math.sin(th)); // 옆쪽일수록 해당 다리를 더 따라감
        const wLeg = (wl + kneeW) * (.45 + .55 * across);
        SI.push(t < .02 ? sp : pel, sideL ? tl : tr, sideL ? cl : cr, 0);
        const wCalf = kneeW * (.45 + .55 * across) * .6, wThigh = wLeg - wCalf;
        SW.push(1 - wLeg, wThigh, wCalf, 0);
      }
    }
    for(let r = 0; r < rows; r++) for(let s = 0; s < seg; s++){ const a = r * (seg + 1) + s, b = a + seg + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
    g.setIndex(I); g.computeVertexNormals();
    return mesh(rig, g, color, sh.fab);
  }
  function applyOutfit(){
    const rig = st.rig; if(!rig) return;
    // 이전 옷 치우기
    (rig.clothes || []).forEach(m => { m.parent && m.parent.remove(m); m.geometry.dispose(); m.material.map && m.material.map.dispose(); m.material.dispose(); });
    rig.clothes = [];
    const list = st.outfit.slice();
    const has = s => list.some(o => o.slot === s);
    // 빈 곳은 기본 옷(회색 티·반바지)으로
    if(!has('top') && !has('dress')) list.push({ slot:'top', sub:'tee', color:'#B9BCC2', base:1 });
    if(!has('bottom') && !has('dress')) list.push({ slot:'bottom', sub:'shorts', color:'#55565C', base:1 });
    const order = { shoes:0, bottom:1, dress:2, top:2, outer:3 };
    list.sort((a, b) => order[a.slot] - order[b.slot]);
    const tests = [];
    let layer = 0;
    for(const o of list){
      const sh = SHAPE[o.sub]; if(!sh) continue;
      const lay = o.slot === 'outer' ? 2 : o.slot === 'top' || o.slot === 'dress' ? 1 : 0;
      if(sh.slot !== 'bottom' || !sh.skirt){
        const m = garmentMesh(rig, sh, o.color, lay); if(m){ rig.clothes.push(m); if(!(sh.slot === 'outer' && sh.open)) tests.push(m.userData.test); else tests.push(m.userData.test); }
      }
      if(sh.skirt){ const topH = sh.slot === 'dress' ? .54 : (sh.top || .6); rig.clothes.push(skirtMesh(rig, sh, o.color, topH, sh.skirt, lay, sh.skirt < .2 ? 1.45 : 1.3)); if(sh.slot === 'bottom') tests.push((x, y) => y > rig.L.crotch + .01 && y < rig.L.floor + (sh.top || .6) * rig.L.H - .01 && Math.abs(x) < rig.L.shX * .9); }
      if(sh.coat) rig.clothes.push(skirtMesh(rig, sh, o.color, sh.hem + .025, sh.coat, lay + 1.2, 1.18));
      
      layer++;
    }
    // 옷 아래로 가려지는 몸 삼각형은 숨김(겹쳐 보이는 것 방지)
    const g = rig.main.geometry, p = g.attributes.position, src = rig.origIndex.array, keep = [];
    const m = .012 * rig.L.H / 1.8;
    for(let i = 0; i < src.length; i += 3){
      const a = src[i], b = src[i + 1], c = src[i + 2];
      let hidden = false;
      for(const t of tests){ if(t(p.getX(a), p.getY(a), p.getZ(a), m) && t(p.getX(b), p.getY(b), p.getZ(b), m) && t(p.getX(c), p.getY(c), p.getZ(c), m)){ hidden = true; break; } }
      if(!hidden) keep.push(a, b, c);
    }
    g.setIndex(keep);
    st.dirty = true;
  }

  /* ----- 매 프레임 ----- */
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  let liftNow = 0;
  function frame(now){
    if(!st.alive) return;
    st.raf = requestAnimationFrame(frame);
    const rig = st.rig;
    if(rig && st.poses.stand){
      const t = (now - st.t0) / 1000;
      let A, Bp, mix = 0;
      if(st.pose === 'walk'){ A = st.poses.walkA; Bp = st.poses.walkB; mix = .5 + .5 * Math.sin(t * 5.2); }
      else if(st.pose === 'wave'){ A = st.poses.waveA; Bp = st.poses.waveB; mix = .5 + .5 * Math.sin(t * 7); }
      else { A = st.poses[st.pose] || st.poses.stand; Bp = A; }
      const k = st.cur ? .14 : 1; st.cur = true;
      for(const b of rig.bones){
        qa.copy(A.q.get(b)); if(Bp !== A) qa.slerp(Bp.q.get(b), mix);
        b.quaternion.slerp(qa, k);
      }
      // 숨쉬기
      const sp = rig.byName.spine_03; if(sp && st.pose !== 'walk') sp.quaternion.multiply(qb.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.sin(t * 1.6) * .012));
      const lift = lerp(A.lift, Bp.lift, mix) + (st.pose === 'walk' ? Math.abs(Math.sin(t * 5.2)) * .012 : 0);
      liftNow = lerp(liftNow, lift, k);
      rig.root.position.y = liftNow;
      stool.visible = !!A.sit;
      if(A.sit){ const h = Math.max(.2, A.seat * rig.S); stool.scale.set(1, h, 1); stool.position.set(0, h / 2, -.06 * rig.fwd); }
      if(st.auto) holder.rotation.y += .006;
      st.dirty = true;
    }
    controls.update();
    renderer.render(scene, camera);
  }
  st.raf = requestAnimationFrame(frame);

  return {
    async setBody(body){ await build(body); },
    setOutfit(list){ st.outfit = list || []; applyOutfit(); },
    setPose(p){ st.pose = p; st.cur = true; },
    setAutoRotate(v){ st.auto = !!v; if(!v) holder.rotation.y = 0; },
    resetView(){ holder.rotation.y = 0; if(st.rig){ const mid = st.rig.L.H * st.rig.S * .52; controls.target.set(0, mid, 0); camera.position.set(.55, mid + .2, st.rig.hM * 2.45 + .4); } },
    snapshot(){ renderer.render(scene, camera); return canvas.toDataURL('image/png'); },
    info(){ return st.rig ? { F:st.rig.F, kL:st.rig.kL, S:st.rig.S } : null; },
    dispose(){ st.alive = false; cancelAnimationFrame(st.raf); ro.disconnect(); controls.dispose(); disposeGroup(holder); renderer.dispose(); }
  };
}

/* ---------- 도우미 ---------- */
// 신발: 발 모양(발가락)을 둥근 상자 모양으로 감싸기
function shoeShape(P, B, idx, L, sh){
  const used = new Set(idx), lim = L.ankle + .025;
  for(const s of [1, -1]){
    let x0 = 1e9, x1 = -1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
    for(const i of used){ const x = B.getX(i), y = B.getY(i); if(y > lim || Math.sign(x) !== s) continue; const z = B.getZ(i); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    if(x0 > x1) continue;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2 + .006, a = (x1 - x0) / 2 + .01, c = (z1 - z0) / 2 + .016, b = (y1 - L.floor) * .62 + .01, cy = L.floor + b * .55;
    const pw = 2.8;
    for(const i of used){
      const x = B.getX(i), y = B.getY(i), z = B.getZ(i); if(Math.sign(x) !== s || y > lim) continue;
      const dx = x - cx, dy = y - cy, dz = z - cz;
      const r = Math.pow(Math.pow(Math.abs(dx / a), pw) + Math.pow(Math.abs(dy / b), pw) + Math.pow(Math.abs(dz / c), pw), 1 / pw) || 1;
      const blend = smooth(lim, lim - .03, y);
      let X = cx + dx / r, Y = cy + dy / r, Z = cz + dz / r;
      if(Y < L.floor - .002) Y = L.floor - .002;
      P[i * 3] = lerp(P[i * 3], X, blend); P[i * 3 + 1] = lerp(P[i * 3 + 1], Y, blend); P[i * 3 + 2] = lerp(P[i * 3 + 2], Z, blend);
    }
  }
}
// 천처럼 보이게: 오목한 곳(가슴 사이, 근육 골, 발가락 사이)을 메우되 안쪽으로는 줄이지 않는 다듬기
function drape(P, N, idx, iters, B, inward = .007){
  const n = P.length / 3, key = new Map(), weld = new Int32Array(n);
  for(let i = 0; i < n; i++){ const k = Math.round(B.getX(i) * 2000) + ',' + Math.round(B.getY(i) * 2000) + ',' + Math.round(B.getZ(i) * 2000); let w = key.get(k); if(w === undefined){ w = i; key.set(k, i); } weld[i] = w; }
  const nb = new Map(), add = (a, b) => { let s = nb.get(a); if(!s){ s = new Set(); nb.set(a, s); } s.add(b); };
  for(let i = 0; i < idx.length; i += 3){ const a = weld[idx[i]], b = weld[idx[i + 1]], c = weld[idx[i + 2]]; add(a, b); add(a, c); add(b, a); add(b, c); add(c, a); add(c, b); }
  // 가장자리(구멍 둘레)는 고정해서 옷단이 말려 들어가지 않게
  const edge = new Map(); for(let i = 0; i < idx.length; i += 3){ const t = [weld[idx[i]], weld[idx[i + 1]], weld[idx[i + 2]]]; for(let j = 0; j < 3; j++){ const a = t[j], b = t[(j + 1) % 3], k = a < b ? a + '_' + b : b + '_' + a; edge.set(k, (edge.get(k) || 0) + 1); } }
  const fixed = new Set(); edge.forEach((c, k) => { if(c === 1){ const [a, b] = k.split('_'); fixed.add(+a); fixed.add(+b); } });
  const verts = [...nb.keys()], Q = new Float32Array(P), P0 = new Float32Array(P);
  for(let it = 0; it < iters; it++){
    for(const v of verts){
      if(fixed.has(v)) continue;
      let x = 0, y = 0, z = 0, c = 0; for(const u of nb.get(v)){ x += P[u * 3]; y += P[u * 3 + 1]; z += P[u * 3 + 2]; c++; }
      let dx = x / c - P[v * 3], dy = y / c - P[v * 3 + 1], dz = z / c - P[v * 3 + 2];
      const nx = N.getX(v), ny = N.getY(v), nz = N.getZ(v);
      let qx = P[v * 3] + dx * .7, qy = P[v * 3 + 1] + dy * .7, qz = P[v * 3 + 2] + dz * .7;
      // 원래 자리보다 안쪽으로는 최대 inward만큼만(몸매 윤곽은 남기고 근육 골·발가락은 지움)
      const dn = (qx - P0[v * 3]) * nx + (qy - P0[v * 3 + 1]) * ny + (qz - P0[v * 3 + 2]) * nz;
      if(dn < -inward){ const c = -inward - dn; qx += nx * c; qy += ny * c; qz += nz * c; }
      Q[v * 3] = qx; Q[v * 3 + 1] = qy; Q[v * 3 + 2] = qz;
    }
    for(const v of verts){ P[v * 3] = Q[v * 3]; P[v * 3 + 1] = Q[v * 3 + 1]; P[v * 3 + 2] = Q[v * 3 + 2]; }
  }
  for(let i = 0; i < n; i++){ const w = weld[i]; if(w !== i){ P[i * 3] = P[w * 3]; P[i * 3 + 1] = P[w * 3 + 1]; P[i * 3 + 2] = P[w * 3 + 2]; } }
}
function cloneSkinned(src){
  // SkeletonUtils.clone과 같은 일: 뼈를 새로 연결한 복제본
  const clone = src.clone(true);
  const srcMap = new Map(), cloneMap = new Map();
  (function par(a, b){ srcMap.set(b, a); cloneMap.set(a, b); for(let i = 0; i < a.children.length; i++) par(a.children[i], b.children[i]); })(src, clone);
  clone.traverse(node => {
    if(!node.isSkinnedMesh) return;
    const s = srcMap.get(node), sk = s.skeleton;
    node.skeleton = sk.clone(); node.bindMatrix.copy(s.bindMatrix);
    node.skeleton.bones = sk.bones.map(b => cloneMap.get(b));
    node.bind(node.skeleton, node.bindMatrix);
  });
  return clone;
}
function disposeGroup(g){ g.traverse(o => { if(o.geometry) o.geometry.dispose(); if(o.material){ (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.map && m.map !== null && m.map.dispose && 0; m.dispose(); }); } }); }
function centerOf(mesh){ const p = mesh.geometry.attributes.position, v = new THREE.Vector3(); for(let i = 0; i < p.count; i++){ v.x += p.getX(i); v.y += p.getY(i); v.z += p.getZ(i); } return v.divideScalar(p.count); }
function sliceEllipse(p, y0, band, f){
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9, n = 0;
  for(let i = 0; i < p.count; i++){ const y = p.getY(i); if(Math.abs(y - y0) > band) continue; const x = p.getX(i); if(f && !f(x)) continue; const z = p.getZ(i); n++; if(x < minX) minX = x; if(x > maxX) maxX = x; if(z < minZ) minZ = z; if(z > maxZ) maxZ = z; }
  if(!n) return { a:.12, b:.09, cz:0 };
  return { a:(maxX - minX) / 2, b:(maxZ - minZ) / 2, cz:(maxZ + minZ) / 2, cx:(maxX + minX) / 2 };
}
function sliceWidth(p, y0, f){ const e = sliceEllipse(p, y0, .02, f); return e.a * 2; }
function bandCenters(p, minY, H, f){
  const N = 60, sum = new Float32Array(N), cnt = new Float32Array(N), mn = new Float32Array(N).fill(1e9), mx = new Float32Array(N).fill(-1e9);
  for(let i = 0; i < p.count; i++){ const x = p.getX(i); if(!f(x)) continue; const k = clamp(Math.floor((p.getY(i) - minY) / H * N), 0, N - 1), z = p.getZ(i); if(z < mn[k]) mn[k] = z; if(z > mx[k]) mx[k] = z; cnt[k]++; }
  const c = []; for(let k = 0; k < N; k++) c[k] = cnt[k] ? (mn[k] + mx[k]) / 2 : null;
  for(let k = 0; k < N; k++) if(c[k] === null) c[k] = k ? c[k - 1] : 0;
  return y => { const t = clamp((y - minY) / H * N - .5, 0, N - 1), i = Math.floor(t), j = Math.min(N - 1, i + 1); return lerp(c[i] || 0, c[j] || 0, t - i); };
}
function bandLegCenters(p, minY, H, side, crotch){
  const N = 50, top = crotch - minY, data = { 1:[], '-1':[] };
  for(const s of [1, -1]){ const mnX = new Float32Array(N).fill(1e9), mxX = new Float32Array(N).fill(-1e9), mnZ = new Float32Array(N).fill(1e9), mxZ = new Float32Array(N).fill(-1e9), cnt = new Float32Array(N);
    for(let i = 0; i < p.count; i++){ const y = p.getY(i); if(y > crotch + .02) continue; const x = p.getX(i); if((x * side >= 0 ? 1 : -1) !== s) continue; const k = clamp(Math.floor((y - minY) / top * N), 0, N - 1), z = p.getZ(i); cnt[k]++; if(x < mnX[k]) mnX[k] = x; if(x > mxX[k]) mxX[k] = x; if(z < mnZ[k]) mnZ[k] = z; if(z > mxZ[k]) mxZ[k] = z; }
    const arr = []; for(let k = 0; k < N; k++) arr[k] = cnt[k] ? { x:(mnX[k] + mxX[k]) / 2, z:(mnZ[k] + mxZ[k]) / 2 } : null;
    for(let k = 0; k < N; k++) if(!arr[k]) arr[k] = k ? arr[k - 1] : { x:.1 * s * side, z:0 };
    data[s] = arr; }
  const o = { x:0, z:0 };
  return (y, s) => { const arr = data[s]; const t = clamp((y - minY) / top * N - .5, 0, N - 1), i = Math.floor(t), j = Math.min(N - 1, i + 1); o.x = lerp(arr[i].x, arr[j].x, t - i); o.z = lerp(arr[i].z, arr[j].z, t - i); return o; };
}
function footLength(p, L, minY){
  let mn = 1e9, mx = -1e9; for(let i = 0; i < p.count; i++){ if(p.getY(i) > L.ankle - .02) continue; const z = p.getZ(i); if(z < mn) mn = z; if(z > mx) mx = z; } return mx - mn || .25;
}
