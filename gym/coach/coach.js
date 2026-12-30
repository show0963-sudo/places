/* 블레스 누크 운동방: 자세 시범 무대
   - 캐릭터는 Quaternius "Universal Base Characters"(CC0) 몸을 써요.
   - 동작은 moves.js에 직접 적은 자세(골반 위치, 몸 기울기, 손·발 목표)를 시간에 따라 이어 붙여 만들어요.
     팔다리는 손·발 목표에 맞춰 관절을 계산(2관절 IK)해서 바닥이나 기구에서 미끄러지지 않아요.
   - 그 동작에서 쓰는 근육은 파랗게 밝혀 보여 줘요. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MOVES, STAND } from './moves.js';

const BASE = new URL('./', import.meta.url).href;
const MODEL = BASE + 'model/male.glb'; // 운동방 전용 사본(옷장 방은 다른 방식으로 바뀌었어요)
const D2R = Math.PI / 180;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; // 천천히 출발, 천천히 멈춤
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

let modelPromise = null;
const loadModel = () => modelPromise || (modelPromise = new GLTFLoader().loadAsync(MODEL));

/* ---------- 근육 구역 ---------- */
// 뼈 가중치와 기본 자세의 정점 위치로 구역을 나눠요. 값은 moves.js의 mus 키와 같아요.
const MUSCLE_KEYS = ['chest', 'back', 'shoulder', 'biceps', 'triceps', 'core', 'glute', 'quad', 'ham', 'calf', 'forearm'];
function muscleOf(bone, p, n){
  const ax = Math.abs(p.x), front = n.z > .15, back = n.z < -.15;
  switch(bone){
    case 'thigh': if(p.y > .80 && p.z < -.05 && back) return 'glute'; return p.z > -.035 ? 'quad' : 'ham';
    case 'calf': return p.z < -.05 ? 'calf' : null;
    case 'pelvis': if(p.z < -.07 && p.y < 1.0 && ax > .02) return 'glute'; if(p.z > .06 && p.y > .93) return 'core'; return null;
    case 'spine_01': case 'spine_02': if(p.z > .05 && ax < .16) return 'core'; if(p.z < -.06) return 'back'; return ax > .12 && p.z > -.06 ? 'core' : null;
    case 'spine_03': if(p.z > .06 && p.y < 1.45 && p.y > 1.2) return 'chest'; if(p.z < -.04) return 'back'; if(ax > .17 && p.y > 1.35) return 'shoulder'; return null;
    case 'clavicle': return p.y > 1.43 && ax > .14 ? 'shoulder' : (p.z < -.02 ? 'back' : 'chest');
    case 'upperarm': if(ax < .31) return 'shoulder'; return n.y < -.35 || p.z < -.07 ? 'triceps' : (p.z > -.06 || n.z > .2 ? 'biceps' : 'triceps');
    case 'lowerarm': return 'forearm';
    case 'neck_01': return p.z < -.05 ? 'back' : null;
  }
  return null;
}

/* ---------- 리그 ---------- */
function buildRig(gltf){
  const root = gltf.scene.clone(true);
  // SkinnedMesh를 복제할 때는 뼈를 다시 이어 줘야 해요
  const srcBones = {}; gltf.scene.traverse(o => { if(o.isBone) srcBones[o.name] = o; });
  const B = {}; root.traverse(o => { if(o.isBone) B[o.name] = o; });
  let body = null;
  root.traverse(o => {
    if(o.isSkinnedMesh){
      o.skeleton = new THREE.Skeleton(o.skeleton.bones.map(b => B[b.name]), o.skeleton.boneInverses);
      o.bind(o.skeleton, o.bindMatrix);
      o.frustumCulled = false; o.castShadow = true; o.receiveShadow = false;
      if(/SuperHero|Body|Retopology/i.test(o.name) || (!body && o.geometry.attributes.position.count > 2000)) body = o;
    }
  });
  root.traverse(o => { if(o.isSkinnedMesh && o !== body) o.visible = false; }); // 눈·눈썹은 숨겨 깔끔한 조각상처럼
  root.updateMatrixWorld(true);

  const rest = {}, restW = {}, restP = {};
  for(const [n, b] of Object.entries(B)){ rest[n] = b.quaternion.clone(); restW[n] = b.getWorldQuaternion(new THREE.Quaternion()); restP[n] = b.getWorldPosition(V3()); }
  const pos = n => restP[n].clone();
  const len = (a, b) => restP[a].distanceTo(restP[b]);
  const rig = { root, B, body, rest, restW, restP,
    L:{ thigh:len('thigh_l', 'calf_l'), calf:len('calf_l', 'foot_l'), upper:len('upperarm_l', 'lowerarm_l'), fore:len('lowerarm_l', 'hand_l') },
    ankleH: restP.foot_l.y, frames:{} };

  // 팔다리 뼈의 기본 틀: 뼈 방향 d0와 접히는 축 h0
  const frame = (bone, child, bendDir) => {
    const d = pos(child).sub(pos(bone)).normalize();
    const h = V3().crossVectors(d, bendDir).normalize();
    return { d, h, q0:restW[bone].clone() };
  };
  for(const s of ['l', 'r']){
    rig.frames['thigh_' + s] = frame('thigh_' + s, 'calf_' + s, V3(0, 0, -1));
    rig.frames['calf_' + s] = frame('calf_' + s, 'foot_' + s, V3(0, 0, -1));
    rig.frames['foot_' + s] = (() => { const d = pos('ball_' + s).sub(pos('foot_' + s)).normalize(); return { d, h:V3(1, 0, 0).sub(d.clone().multiplyScalar(d.x)).normalize(), q0:restW['foot_' + s].clone() }; })();
    rig.frames['upperarm_' + s] = frame('upperarm_' + s, 'lowerarm_' + s, V3(0, 0, 1));
    rig.frames['lowerarm_' + s] = frame('lowerarm_' + s, 'hand_' + s, V3(0, 0, 1));
    rig.frames['hand_' + s] = frame('hand_' + s, 'middle_01_' + s, V3(0, 0, 1));
  }
  rig.footVec = { l:pos('ball_l').sub(pos('foot_l')), r:pos('ball_r').sub(pos('foot_r')) };
  // 손가락 굽힘 축(뼈 자기 좌표): 손바닥은 처음 자세에서 아래(-y)를 봐요
  rig.fing = {};
  for(const s of ['l', 'r']){
    const hd = pos('middle_01_' + s).sub(pos('hand_' + s)).normalize(), down = V3(0, -1, 0);
    const across = pos('index_01_' + s).sub(pos('pinky_01_' + s)).normalize();
    const L = [];
    for(const f of ['index', 'middle', 'ring', 'pinky']) for(const i of [1, 2, 3]){
      const n = `${f}_0${i}_${s}`; if(!B[n]) continue;
      const ax = V3().crossVectors(down, hd).normalize(); // 손가락 끝이 손바닥 쪽으로 말리는 축
      L.push({ n, i, ax:ax.applyQuaternion(restW[n].clone().invert()) });
    }
    for(const i of [1, 2, 3]){ const n = `thumb_0${i}_${s}`; if(!B[n]) continue;
      // 엄지: 1마디는 손바닥 쪽으로 모으고(손 방향 축), 2·3마디는 굽혀요
      const ax = i === 1 ? hd.clone().multiplyScalar(s === 'l' ? 1 : -1) : V3().crossVectors(down, across.clone().multiplyScalar(s === 'l' ? -1 : 1)).normalize();
      L.push({ n, i, th:true, ax:ax.applyQuaternion(restW[n].clone().invert()) }); }
    rig.fing[s] = L;
  }

  // 근육 구역을 정점 색으로
  const g = body.geometry, P = g.attributes.position, N = g.attributes.normal, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
  const names = body.skeleton.bones.map(b => b.name.replace(/_[lr]$/, ''));
  const bm = body.bindMatrix, p = V3(), n = V3(), nm = new THREE.Matrix3().getNormalMatrix(bm);
  const reg = new Int8Array(P.count).fill(-1), shorts = new Uint8Array(P.count);
  for(let i = 0; i < P.count; i++){
    let best = 0, bi = 0; for(let k = 0; k < 4; k++){ const w = SW.getComponent(i, k); if(w > best){ best = w; bi = SI.getComponent(i, k); } }
    p.fromBufferAttribute(P, i).applyMatrix4(bm); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
    const m = muscleOf(names[bi], p, n); if(m) reg[i] = MUSCLE_KEYS.indexOf(m);
    if(p.y > .70 && p.y < 1.03 && Math.abs(p.x) < .25) shorts[i] = 1; // 반바지
  }
  rig.reg = reg; rig.shorts = shorts;
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(P.count * 3), 3));
  body.material = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.62, metalness:0 });
  return rig;
}

function paintMuscles(rig, main = [], sub = [], dark = false){
  const C = rig.body.geometry.attributes.color;
  const skin = new THREE.Color(dark ? '#C9CDD6' : '#E4E7EE'), shorts = new THREE.Color(dark ? '#3A3F4C' : '#4A5060');
  const acc = new THREE.Color(dark ? '#0A84FF' : '#007AFF'), acc2 = new THREE.Color(dark ? '#64D2FF' : '#5AC8FA');
  const mi = main.map(k => MUSCLE_KEYS.indexOf(k)), si = sub.map(k => MUSCLE_KEYS.indexOf(k));
  const c = new THREE.Color();
  for(let i = 0; i < C.count; i++){
    const r = rig.reg[i];
    c.copy(rig.shorts[i] ? shorts : skin);
    if(r >= 0 && mi.includes(r)) c.lerp(acc, .82); else if(r >= 0 && si.includes(r)) c.lerp(acc2, .55);
    C.setXYZ(i, c.r, c.g, c.b);
  }
  C.needsUpdate = true;
}

/* ---------- 자세 계산 ---------- */
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _e = new THREE.Euler();
function bodyQuat(rb){ return new THREE.Quaternion().setFromEuler(_e.set((rb[0] || 0) * D2R, (rb[1] || 0) * D2R, (rb[2] || 0) * D2R, 'YXZ')); }
function setWorldQuat(bone, wq){ bone.parent.getWorldQuaternion(_q2); bone.quaternion.copy(_q2.invert().multiply(wq)); bone.updateMatrixWorld(true); }
// 두 틀(d,h)을 맞추는 회전
function frameRot(d0, h0, d1, h1){
  const a = new THREE.Matrix4().makeBasis(d0, h0, V3().crossVectors(d0, h0));
  const h1o = h1.clone().sub(d1.clone().multiplyScalar(h1.dot(d1))).normalize();
  const b = new THREE.Matrix4().makeBasis(d1, h1o, V3().crossVectors(d1, h1o));
  return new THREE.Quaternion().setFromRotationMatrix(b.multiply(a.transpose()));
}
function aimBone(rig, name, d1, h1){ const f = rig.frames[name]; setWorldQuat(rig.B[name], frameRot(f.d, f.h, d1, h1).multiply(f.q0)); }
// 2관절 IK: 시작 A, 목표 T, 길이 L1·L2, 가운데 관절이 향할 방향 pole
function ik(A, T, L1, L2, pole){
  const v = T.clone().sub(A); let d = v.length(); const dir = v.normalize();
  d = clamp(d, Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-4);
  const ca = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
  let perp = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir)));
  if(perp.lengthSq() < 1e-8) perp = V3(0, 1, 0).sub(dir.clone().multiplyScalar(dir.y));
  perp.normalize();
  const M = A.clone().add(dir.clone().multiplyScalar(L1 * ca)).add(perp.clone().multiplyScalar(L1 * sa));
  const E = A.clone().add(dir.clone().multiplyScalar(d));
  // 접히는 축은 pole 방향으로 정해서, 팔다리가 쭉 펴져도 비틀리지 않게
  return { M, E, du:M.clone().sub(A).normalize(), dl:E.clone().sub(M).normalize(), perp, h:V3().crossVectors(perp, dir).normalize() };
}

function applyPose(rig, P){
  const { B, rest, restW } = rig;
  for(const n in B) B[n].quaternion.copy(rest[n]);
  rig.root.updateMatrixWorld(true);
  const Qb = bodyQuat(P.rb || [0, 0, 0]);
  // 골반
  const pel = B.pelvis; setWorldQuat(pel, Qb.clone().multiply(restW.pelvis));
  const lp = pel.parent.worldToLocal(V3(...P.p)); pel.position.copy(lp); pel.updateMatrixWorld(true);
  // 바닥을 딛는 발이 다리 길이보다 멀면(무릎이 다 펴져도 못 닿으면) 몸이 떠 보여요 → 골반을 그만큼 내려요
  let drop = 0; const Lmax = rig.L.thigh + rig.L.calf - .004; rig.reach = 0;
  for(const s of ['l', 'r']){
    if(!P['f' + s] || P.noDrop || Math.abs((P.rb && P.rb[0]) || 0) > 45) continue; const T = V3(...P['f' + s]); if(T.y > .3) continue;
    const v = B['thigh_' + s].getWorldPosition(V3()).sub(T), hz = v.x * v.x + v.z * v.z;
    if(v.length() <= Lmax || hz >= Lmax * Lmax) continue;
    drop = Math.max(drop, v.y - Math.sqrt(Lmax * Lmax - hz));
  }
  if(drop > 0){ rig.reach = drop; pel.position.copy(pel.parent.worldToLocal(V3(P.p[0], P.p[1] - drop, P.p[2]))); pel.updateMatrixWorld(true);
    // 들고 있는 기구(세상 좌표 손 목표)도 몸과 같이 내려요
    P = { ...P }; for(const s of ['l', 'r']) if(P['h' + s]) P['h' + s] = [P['h' + s][0], P['h' + s][1] - drop, P['h' + s][2]]; }
  // 척추: 굽힘·옆굽힘·비틀기를 세 마디에 나눠요
  const sp = P.sp || [0, 0, 0], share = { spine_01:.3, spine_02:.35, spine_03:.35 };
  let acc = 0; const Qc = bodyQuat([0, 0, 0]);
  for(const n of ['spine_01', 'spine_02', 'spine_03']){
    acc += share[n];
    const q = bodyQuat([sp[0] * acc, sp[2] * acc, sp[1] * acc]);
    setWorldQuat(B[n], Qb.clone().multiply(q).multiply(restW[n]));
    if(n === 'spine_03') Qc.copy(Qb).multiply(q);
  }
  const nk = P.nk || 0;
  setWorldQuat(B.neck_01, Qc.clone().multiply(bodyQuat([nk * .5, 0, 0])).multiply(restW.neck_01));
  setWorldQuat(B.Head, Qc.clone().multiply(bodyQuat([nk, 0, 0])).multiply(restW.Head));
  // 어깨 으쓱(팔을 머리 위로 올릴 때)
  for(const s of ['l', 'r']){
    const up = P['cv' + s] ?? P.cv ?? 0;
    if(up){ const sg = s === 'l' ? 1 : -1; setWorldQuat(B['clavicle_' + s], Qc.clone().multiply(bodyQuat([0, 0, up * sg])).multiply(restW['clavicle_' + s])); }
  }
  // 다리
  const lat = V3(1, 0, 0).applyQuaternion(Qb);
  const legs = {};
  for(const s of ['l', 'r']){
    const sg = s === 'l' ? 1 : -1, hip = B['thigh_' + s].getWorldPosition(V3());
    let T = P['f' + s] ? V3(...P['f' + s]) : P['F' + s] ? V3(...P['F' + s]).applyQuaternion(Qb).add(hip) : hip.clone().add(V3(0, -.88, 0));
    const pk = V3(...(P['pk' + s] || [.18 * sg, 0, 1])).applyQuaternion(Qb).normalize();
    const r = ik(hip, T, rig.L.thigh, rig.L.calf, pk);
    legs[s] = { hip, knee:r.M.clone(), ankle:r.E.clone() };
    const h = r.h;
    aimBone(rig, 'thigh_' + s, r.du, h); aimBone(rig, 'calf_' + s, r.dl, h);
    // 발: 기본은 몸 방향으로 바닥에 평평하게, fd로 방향, ft로 발끝 벌림(도)
    let fd;
    if(P['fd' + s]) fd = V3(...P['fd' + s]).normalize();
    else { const yaw = ((P.rb && P.rb[1]) || 0) + (P['ft' + s] ?? (P.ft ?? 8)) * sg; fd = rig.footVec[s].clone().applyAxisAngle(V3(0, 1, 0), yaw * D2R).normalize(); }
    let fh = V3(1, 0, 0).applyAxisAngle(V3(0, 1, 0), ((P.rb && P.rb[1]) || 0) * D2R); if(Math.abs(fh.dot(fd)) > .95) fh = lat.clone();
    aimBone(rig, 'foot_' + s, fd, fh);
  }
  // 팔: 목표는 세상 좌표(h) 또는 가슴 기준 어깨에서의 거리(H)
  const grips = {};
  for(const s of ['l', 'r']){
    const sg = s === 'l' ? 1 : -1, sh = B['upperarm_' + s].getWorldPosition(V3());
    let T = P['h' + s] ? V3(...P['h' + s]) : V3(...(P['H' + s] || [.04 * sg, -.47, .05])).applyQuaternion(Qc).add(sh);
    // 목표는 손바닥 가운데(쥐는 점): 손목에서 gripOff만큼 더 간 곳
    const pe = V3(...(P['pe' + s] || [.35 * sg, -.45, -.8])).applyQuaternion(Qc).normalize();
    const gripOff = .085, want = T.clone();
    const r = ik(sh, T, rig.L.upper, rig.L.fore + gripOff, pe);
    const h = r.h;
    aimBone(rig, 'upperarm_' + s, r.du, h); aimBone(rig, 'lowerarm_' + s, r.dl, h);
    const tw = ((P['tw' + s] ?? P.tw ?? 0) * sg) * D2R;
    const hd = P['hd' + s] ? V3(...P['hd' + s]).normalize() : r.dl.clone(); // hd는 세상 좌표 방향
    aimBone(rig, 'hand_' + s, hd, h.clone().applyAxisAngle(hd, tw));
    const wrist = B['hand_' + s].getWorldPosition(V3());
    const hq = B['hand_' + s].getWorldQuaternion(new THREE.Quaternion());
    const f = rig.frames['hand_' + s], axis = f.h.clone().applyQuaternion(_q.copy(hq).multiply(f.q0.clone().invert())).normalize();
    grips[s] = { p:wrist.clone().add(hd.clone().multiplyScalar(gripOff)), axis, dir:hd, want };
    // 손가락: gr 0 쫙 폄(바닥 짚기) · .3 편히 · 1 꽉 쥠
    const gr = clamp(P['gr' + s] ?? P.gr ?? .3, 0, 1), FA = [0, 78, 92, 60], TA = [0, 28, 30, 40];
    for(const f of rig.fing[s]){ const deg = f.th ? (4 + gr * TA[f.i]) : (5 + gr * FA[f.i]) * (f.i === 1 ? 1 : 1);
      B[f.n].quaternion.copy(rest[f.n]).multiply(_q.setFromAxisAngle(f.ax, deg * D2R)); }
  }
  grips.legs = legs; grips.pel = V3(P.p[0], P.p[1] - drop, P.p[2]);
  rig.root.updateMatrixWorld(true);
  return grips;
}

// 두 자세를 섞어요(숫자·배열은 직선으로)
function mix(a, b, t){
  const o = {};
  for(const k of new Set([...Object.keys(a), ...Object.keys(b)])){
    const x = a[k], y = b[k];
    if(x === undefined) o[k] = y; else if(y === undefined) o[k] = x;
    else if(Array.isArray(x)) o[k] = x.map((v, i) => lerp(v, y[i] ?? v, t));
    else if(typeof x === 'number') o[k] = lerp(x, y, t);
    else o[k] = t < .5 ? x : y;
  }
  return o;
}

/* ---------- 기구 ---------- */
// 기구를 쥐는 동작은 손가락을 말아 쥐고, 바닥을 짚는 동작은 펴요
const GRIP_FULL = ['bar', 'db', 'db1', 'kb', 'pullbar', 'handle', 'press', 'latbar'];
// 동작별 손가락: 바닥을 짚으면 거의 폄, 의자·벤치 모서리를 잡으면 쥠
const GRIP_K = { pushup:.04, kneepush:.04, plank:.25, climber:.04, burpee:.1, catcow:.04, hipopen:.06, bridge:.06, sideplank:.08, superman:.2,
  legext:.8, legcurl:.85, bike:1, tread:.5 };
function gripOf(m){ if(m.grip !== undefined) return m.grip; if(GRIP_K[m.k] !== undefined) return GRIP_K[m.k]; const u = m.props || [];
  if(u.some(k => GRIP_FULL.includes(k))) return 1; if(u.includes('dbv')) return .6; return .3; }
function makeProps(dark){
  const metal = new THREE.MeshStandardMaterial({ color:dark ? '#8E93A0' : '#9AA0AC', metalness:.7, roughness:.32 });
  const iron = new THREE.MeshStandardMaterial({ color:dark ? '#565C68' : '#2F333B', metalness:.35, roughness:.55 });
  const pad = new THREE.MeshStandardMaterial({ color:dark ? '#4B505B' : '#3B3F48', roughness:.8 });
  const matM = new THREE.MeshStandardMaterial({ color:dark ? '#2A4A73' : '#BFD6F5', roughness:.95 });
  const sh = m => { m.castShadow = true; m.receiveShadow = true; return m; };
  const P = {};
  // 덤벨: 손잡이는 x축
  const db = () => { const g = new THREE.Group(); g.add(sh(new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, .2, 12).rotateZ(Math.PI / 2), metal)));
    for(const s of [-1, 1]){ const h = sh(new THREE.Mesh(new THREE.CylinderGeometry(.058, .058, .07, 6).rotateZ(Math.PI / 2), iron)); h.position.x = s * .1; g.add(h); }
    return g; };
  P.dbL = db(); P.dbR = db();
  // 바벨: x축, 길이 1.6m
  P.bar = (() => { const g = new THREE.Group(); g.add(sh(new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, 1.6, 12).rotateZ(Math.PI / 2), metal)));
    for(const s of [-1, 1]){ for(const [x, r, w] of [[.58, .225, .045], [.63, .18, .035]]){ const p = sh(new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 28).rotateZ(Math.PI / 2), iron)); p.position.x = s * x; g.add(p); }
      const c = sh(new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .04, 12).rotateZ(Math.PI / 2), metal)); c.position.x = s * .54; g.add(c); }
    return g; })();
  // 케틀벨: 손잡이 가운데가 원점, 몸통은 -y
  P.kb = (() => { const g = new THREE.Group(); const b = sh(new THREE.Mesh(new THREE.SphereGeometry(.1, 24, 16), iron)); b.position.y = -.13; g.add(b);
    const h = sh(new THREE.Mesh(new THREE.TorusGeometry(.06, .012, 8, 24, Math.PI), iron)); h.position.y = -.06; g.add(h); return g; })();
  // 벤치: 가운데 위가 원점이 아니라 바닥 기준, z축으로 길게
  P.bench = (() => { const g = new THREE.Group(); const top = sh(new THREE.Mesh(new THREE.BoxGeometry(.3, .07, 1.15), pad)); top.position.y = .41; g.add(top);
    const fr = sh(new THREE.Mesh(new THREE.BoxGeometry(.06, .05, 1.0), iron)); fr.position.y = .35; g.add(fr);
    for(const z of [-.45, .45]){ const l = sh(new THREE.Mesh(new THREE.BoxGeometry(.05, .35, .05), iron)); l.position.set(0, .175, z); g.add(l); const f = sh(new THREE.Mesh(new THREE.BoxGeometry(.42, .03, .06), iron)); f.position.set(0, .015, z); g.add(f); }
    return g; })();
  P.mat = (() => { const m = new THREE.Mesh(new THREE.BoxGeometry(.66, .012, 1.8), matM); m.receiveShadow = true; m.position.y = .006; return m; })();
  // 철봉: 높이 2.15m, x축
  P.pullbar = (() => { const g = new THREE.Group(); const b = sh(new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, 1.3, 12).rotateZ(Math.PI / 2), metal)); b.position.y = 2.15; g.add(b);
    for(const s of [-1, 1]){ const p = sh(new THREE.Mesh(new THREE.BoxGeometry(.06, 2.2, .06), iron)); p.position.set(s * .65, 1.1, 0); g.add(p); }
    return g; })();
  // ----- 머신·유산소 기구 -----
  const rub = new THREE.MeshStandardMaterial({ color:dark ? '#1E2026' : '#24272E', roughness:.9 });
  const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = sh(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)); m.position.set(x, y, z); return m; };
  const cyl = (r, l, mat, axis = 'y', seg = 16) => { const g = new THREE.CylinderGeometry(r, r, l, seg); if(axis === 'x') g.rotateZ(Math.PI / 2); if(axis === 'z') g.rotateX(Math.PI / 2); return sh(new THREE.Mesh(g, mat)); };
  const beam = (r, mat) => sh(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 10), mat)); // 두 점 사이에 놓는 막대(길이 1)
  const link = (g, a, b, r = .025, mat = iron) => { const m = beam(r, mat); setBeam(m, V3(...a), V3(...b)); g.add(m); return m; };
  // 스미스머신: 바가 지나는 면(z=0)이 원점, 레일 x ±.5
  P.smith = (() => { const g = new THREE.Group();
    for(const s of [-1, 1]){ g.add(box(.07, 2.25, .07, iron, s * .5, 1.125, 0)); g.add(box(.07, 2.25, .07, iron, s * .5, 1.125, -.62)); g.add(box(.07, .05, .9, iron, s * .5, .025, -.25)); g.add(box(.07, .06, .7, iron, s * .5, 2.22, -.31));
      const rail = cyl(.012, 2.1, metal); rail.position.set(s * .455, 1.1, 0); g.add(rail); }
    g.add(box(1.07, .07, .07, iron, 0, 2.22, 0)); g.add(box(1.07, .07, .07, iron, 0, 2.22, -.62));
    return g; })();
  // 의자(등받이 각도는 userData.back): 바닥 가운데 기준, 앉는 면 높이 .5
  P.seat = (() => { const g = new THREE.Group();
    g.add(box(.42, .08, .44, pad, 0, .46, 0)); g.add(box(.08, .42, .08, iron, 0, .21, -.02)); g.add(box(.5, .04, .62, iron, 0, .02, -.05));
    const b = new THREE.Group(); b.position.set(0, .5, -.22); b.add(box(.42, .64, .08, pad, 0, .34, -.04)); b.add(box(.06, .5, .05, iron, 0, .2, -.1)); g.add(b); g.userData.back = b;
    return g; })();
  // 무게 기둥(웨이트 스택)
  P.tower = (() => { const g = new THREE.Group(); g.add(box(.36, 1.95, .32, iron, 0, .975, 0)); for(let i = 0; i < 9; i++) g.add(box(.26, .05, .2, metal, 0, .25 + i * .065, .17)); g.add(box(.5, .04, .5, iron, 0, .02, 0)); return g; })();
  // 패드 롤러와 레버(레그 익스텐션·레그컬·힙 킥백)
  P.roller = (() => { const g = new THREE.Group(); g.add(cyl(.058, .46, pad, 'x', 20)); g.add(cyl(.012, .52, metal, 'x')); return g; })();
  P.lever = beam(.024, metal); P.lever2 = beam(.024, metal);
  // 손잡이(체스트프레스: 세운 손잡이 둘, 로잉·힙 머신: 가로 손잡이)
  P.hdlL = cyl(.02, .17, rub); P.hdlR = cyl(.02, .17, rub);
  P.handle = (() => { const g = new THREE.Group(); g.add(cyl(.016, .56, metal, 'x')); for(const s of [-1, 1]){ const c = cyl(.02, .13, rub, 'x'); c.position.x = s * .2; g.add(c); } return g; })();
  P.cable = beam(.006, iron);
  // 헬스장 기구: 랫풀다운 바, 도르래 팔, 레그프레스 발판과 레일, 로우 발판, 무릎 패드, 카프레이즈 받침
  P.latbar = (() => { const g = new THREE.Group(); g.add(cyl(.016, 1.0, metal, 'x')); for(const s of [-1, 1]){ const c = cyl(.02, .16, rub, 'x'); c.position.x = s * .38; g.add(c); } return g; })();
  P.boom = beam(.035, iron); P.sled = box(.62, .5, .05, iron); P.foot = box(.44, .3, .03, iron); P.block = box(.6, .1, .22, rub, 0, .05, 0);
  P.kpL = box(.05, .13, .2, pad); P.kpR = box(.05, .13, .2, pad);
  // 러닝머신: 발판 윗면 높이 .14
  P.tread = (() => { const g = new THREE.Group(); g.add(box(.76, .12, 1.75, iron, 0, .06, 0)); g.add(box(.54, .02, 1.6, rub, 0, .13, 0));
    for(const s of [-1, 1]){ g.add(box(.1, .03, 1.7, pad, s * .32, .135, 0)); link(g, [s * .33, .12, .82], [s * .33, 1.12, .68], .028); link(g, [s * .33, 1.0, .7], [s * .33, 1.0, .25], .018, metal); }
    const tb = cyl(.02, .7, metal, 'x'); tb.position.set(0, 1.12, .68); g.add(tb); const con = box(.6, .06, .3, pad, 0, 1.2, .74); con.rotation.x = -.5; g.add(con);
    return g; })();
  // 실내자전거: 크랭크 가운데 (0,.3,.28), 안장 윗면 .78
  P.bike = (() => { const g = new THREE.Group(); g.add(box(.08, .06, 1.15, iron, 0, .03, .07)); g.add(box(.5, .05, .08, iron, 0, .03, -.45)); g.add(box(.5, .05, .08, iron, 0, .03, .6));
    link(g, [0, .05, -.36], [0, .74, -.15], .03); g.add(box(.18, .06, .28, pad, 0, .77, -.14)); link(g, [0, .5, -.27], [0, .3, .28], .03); link(g, [0, .05, .55], [0, 1.06, .44], .03);
    const ch = cyl(.07, .1, iron, 'x'); ch.position.set(0, .3, .28); g.add(ch); const fw = cyl(.23, .06, metal, 'x', 28); fw.position.set(0, .36, .56); g.add(fw);
    const hb = cyl(.018, .52, rub, 'x'); hb.position.set(0, 1.07, .44); g.add(hb); for(const s of [-1, 1]) link(g, [s * .24, 1.07, .44], [s * .2, 1.12, .62], .018, rub);
    return g; })();
  P.crankL = beam(.016, metal); P.crankR = beam(.016, metal); P.pedL = box(.11, .025, .07, rub); P.pedR = box(.11, .025, .07, rub);
  // 로잉머신: 레일 윗면 .3, 발판 z .75, 바퀴 z 1.12
  P.rower = (() => { const g = new THREE.Group(); g.add(box(.12, .06, 2.3, metal, 0, .27, -.05)); g.add(box(.4, .3, .08, iron, 0, .15, -1.15)); g.add(box(.5, .26, .12, iron, 0, .13, 1.0));
    const fw = cyl(.27, .2, iron, 'x', 32); fw.position.set(0, .44, 1.12); g.add(fw); link(g, [0, .6, 1.05], [0, 1.0, .9], .02); g.add(box(.2, .14, .04, pad, 0, 1.05, .89));
    for(const s of [-1, 1]){ const f = box(.14, .03, .3, pad, s * .12, .3, .76); f.rotation.x = -.85; g.add(f); }
    return g; })();
  P.rseat = box(.3, .06, .3, pad);
  return P;
}
const _Y = new THREE.Vector3(0, 1, 0);
function setBeam(m, a, b){ const d = b.clone().sub(a), l = d.length() || 1e-4; m.position.copy(a).add(b).multiplyScalar(.5); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(_Y, d.divideScalar(l)); }

/* ---------- 무대 ---------- */
export async function createCoach(host, opts = {}){
  const dark = () => document.documentElement.dataset.theme === 'dark';
  const renderer = new THREE.WebGLRenderer({ antialias:true, alpha:true, preserveDrawingBuffer:!!opts.capture });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(32, 1, .05, 50);
  const hemi = new THREE.HemisphereLight('#ffffff', '#c9d2e3', 1.6); scene.add(hemi);
  const key = new THREE.DirectionalLight('#ffffff', 2.4); key.position.set(2.2, 4.5, 3); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = -2; key.shadow.camera.right = 2; key.shadow.camera.top = 2.5; key.shadow.camera.bottom = -1; key.shadow.radius = 6; key.shadow.bias = -.0004;
  scene.add(key);
  const rim = new THREE.DirectionalLight('#dbe8ff', 1.1); rim.position.set(-3, 2.5, -2.5); scene.add(rim);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(3, 64).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity:.18 })); floor.receiveShadow = true; scene.add(floor);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.9, .905, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color:'#007AFF', transparent:true, opacity:.18 })); ring.position.y = .002; scene.add(ring);

  const controls = new OrbitControls(cam, renderer.domElement);
  controls.enableDamping = true; controls.enablePan = false; controls.minDistance = 2; controls.maxDistance = 7; controls.maxPolarAngle = Math.PI * .52;

  const gltf = await loadModel();
  const rig = buildRig(gltf); scene.add(rig.root);
  let props = makeProps(dark()); Object.values(props).forEach(p => { p.visible = false; scene.add(p); });

  const st = { move:null, t:0, speed:1, playing:true, last:performance.now(), view:'side', raf:0, alive:true, onPhase:opts.onPhase || (() => {}), phase:-1, reps:0, lastCycle:0, labels:[] };
  const W = () => host.clientWidth || 320, H = () => host.clientHeight || 240;
  const resize = () => { renderer.setSize(W(), H(), false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%'; cam.aspect = W() / H(); cam.updateProjectionMatrix(); };
  const ro = new ResizeObserver(resize); ro.observe(host); resize();

  // 말풍선(관절 옆 포인트)
  const tagLayer = document.createElement('div'); tagLayer.className = 'coach-tags'; host.appendChild(tagLayer);

  function setView(v, instant){
    st.view = v; const m = st.move; const c = V3(...(m?.look || [0, .9, 0]));
    const dist = (m?.dist || 3.6) * (cam.aspect < 1.2 ? .9 : .84); // 무대가 좁으면 조금 덜 당겨요
    const ang = { front:0, side:90, angle:35, back:180 }[v] ?? 35;
    const a = (ang + (m?.yawView || 0)) * D2R, el = (m?.elev ?? 8) * D2R;
    const to = V3(Math.sin(a) * Math.cos(el) * dist, Math.sin(el) * dist, Math.cos(a) * Math.cos(el) * dist).add(c);
    if(instant){ cam.position.copy(to); controls.target.copy(c); }
    else { st.fly = { from:cam.position.clone(), to, tFrom:controls.target.clone(), tTo:c, t:0 }; }
  }

  function poseAt(m, t){
    const ks = m.keys, T = m.dur;
    t = ((t % T) + T) % T;
    let i = 0; while(i < ks.length - 1 && t >= ks[i + 1].t) i++;
    const a = ks[i], b = ks[(i + 1) % ks.length], tb = i + 1 < ks.length ? b.t : T;
    const u = tb > a.t ? (t - a.t) / (tb - a.t) : 0;
    return { pose:mix(a.pose, b.pose, (a.lin ? u : ease(u))), i, t };
  }

  function placeProps(m, grips){
    for(const k in props) props[k].visible = false;
    const use = m.props || [];
    const orient = (obj, axis, up) => { const x = axis.clone().normalize(); let y = (up || V3(0, 1, 0)).clone(); y.sub(x.clone().multiplyScalar(y.dot(x))); if(y.lengthSq() < 1e-6) y = V3(0, 0, 1); y.normalize(); const z = V3().crossVectors(x, y); obj.quaternion.setFromRotationMatrix(_m.makeBasis(x, y, z)); };
    if(use.includes('db')){ for(const s of ['l', 'r']){ const d = props[s === 'l' ? 'dbL' : 'dbR'], g = grips[s]; d.visible = true; d.position.copy(g.p); orient(d, g.axis, g.dir.clone().negate()); } }
    if(use.includes('db1')){ const d = props.dbR, g = grips.r; d.visible = true; d.position.copy(g.p); orient(d, g.axis, g.dir.clone().negate()); }
    if(use.includes('dbv')){ // 덤벨 하나를 두 손으로 세워 잡기(고블릿·트라이셉스)
      const d = props.dbL; d.visible = true; d.position.copy(grips.l.p).add(grips.r.p).multiplyScalar(.5); d.position.y += (m.dbvOff ?? 0);
      orient(d, m.dbvAxis ? V3(...m.dbvAxis) : V3(0, 1, 0), V3(0, 0, 1)); }
    if(use.includes('bar')){ const b = props.bar; b.visible = true; const c = grips.l.p.clone().add(grips.r.p).multiplyScalar(.5); b.position.copy(c); orient(b, grips.l.p.clone().sub(grips.r.p)); }
    if(use.includes('kb')){ const k = props.kb; k.visible = true; const c = grips.l.p.clone().add(grips.r.p).multiplyScalar(.5); k.position.copy(c);
      const down = grips.l.dir.clone().add(grips.r.dir).normalize(); orient(k, grips.l.p.clone().sub(grips.r.p), down.negate()); }
    if(use.includes('bench')){ const b = props.bench; b.visible = true; b.position.set(...(m.bench?.p || [0, 0, 0])); b.rotation.set(0, (m.bench?.yaw || 0) * D2R, 0); }
    if(use.includes('mat')){ const b = props.mat; b.visible = true; b.position.set(...(m.mat?.p || [0, .006, 0])); b.rotation.set(0, (m.mat?.yaw || 0) * D2R, 0); }
    if(use.includes('pullbar')){ props.pullbar.visible = true; props.pullbar.position.set(0, 0, m.barZ || 0); }
    const at = (k, o) => { const p = props[k]; p.visible = true; p.position.set(...(o?.p || [0, 0, 0])); p.rotation.set(0, (o?.yaw || 0) * D2R, 0); return p; };
    if(use.includes('smith')) at('smith', m.smith);
    if(use.includes('seat')){ const p = at('seat', m.seat); p.userData.back.rotation.x = -(m.seat?.back ?? 8) * D2R; p.userData.back.visible = !m.seat?.flat; }
    if(use.includes('tower')) at('tower', m.tower);
    if(use.includes('tread')) at('tread', m.tread);
    if(use.includes('rower')){ at('rower', m.rower); const s = props.rseat; s.visible = true; s.position.set(0, .33, grips.pel.z - .03); }
    if(use.includes('bike')){ const b = at('bike', m.bike); const c = V3(0, .3, .28).add(b.position);
      for(const s of ['l', 'r']){ const f = grips.legs[s].ankle, sg = s === 'l' ? 1 : -1, x = c.x + sg * .14;
        // 발목에서 페달까지: 발바닥 아래쪽 앞으로 조금
        const ped = V3(x, f.y - .07, f.z + .05); const cr = props[s === 'l' ? 'crankL' : 'crankR'], pd = props[s === 'l' ? 'pedL' : 'pedR'];
        const dir = V3(0, ped.y - c.y, ped.z - c.z).normalize().multiplyScalar(.17); const end = V3(x, c.y + dir.y, c.z + dir.z);
        cr.visible = pd.visible = true; setBeam(cr, V3(x, c.y, c.z), end); pd.position.copy(end).add(V3(sg * .05, 0, 0)); } }
    if(use.includes('roller')){ const o = m.roller, ls = o.leg ? [grips.legs[o.leg]] : [grips.legs.l, grips.legs.r];
      const c = V3(), n = V3();
      for(const L of ls){ const d = L.ankle.clone().sub(L.knee); c.add(L.knee.clone().addScaledVector(d, o.t ?? .85)); n.add(V3(0, d.z, -d.y).normalize()); }
      c.multiplyScalar(1 / ls.length); c.addScaledVector(n.normalize(), (o.side ?? 1) * (o.d ?? .1)); if(o.x !== undefined) c.x = o.x;
      const r = props.roller; r.visible = true; r.position.copy(c); r.rotation.set(0, 0, 0);
      const pv = V3(...o.pivot); props.lever.visible = true; setBeam(props.lever, pv, V3(pv.x, c.y, c.z)); }
    if(use.includes('press')){ const pv = m.press.pivot;
      for(const s of ['l', 'r']){ const g = grips[s], h = props[s === 'l' ? 'hdlL' : 'hdlR'], lv = props[s === 'l' ? 'lever' : 'lever2'], sg = s === 'l' ? 1 : -1;
        h.visible = lv.visible = true; h.position.copy(g.p); h.quaternion.setFromUnitVectors(_Y, g.axis.clone().normalize());
        setBeam(lv, g.p.clone().add(V3(sg * .03, 0, 0)), V3(pv[0] * sg, pv[1], pv[2])); } }
    if(use.includes('block')) at('block', m.block).position.y = .05;
    if(use.includes('foot')){ at('foot', m.foot).rotation.x = m.foot.rx || 0; }
    if(use.includes('boom')){ props.boom.visible = true; setBeam(props.boom, V3(...m.boom[0]), V3(...m.boom[1])); }
    if(use.includes('kpad')) for(const s of ['l', 'r']){ const k = props[s === 'l' ? 'kpL' : 'kpR'], kn = grips.legs[s].knee, th = kn.clone().sub(grips.legs[s].hip); k.visible = true;
      k.rotation.set(0, Math.atan2(th.x, th.z), 0); k.position.copy(kn).add(V3((s === 'l' ? 1 : -1) * .09, 0, -.03).applyAxisAngle(V3(0, 1, 0), k.rotation.y)); }
    if(use.includes('sled')){ const o = m.sled, d = V3(...o.dir).normalize(), k = props.sled; k.visible = true;
      k.position.copy(grips.legs.l.ankle).add(grips.legs.r.ankle).multiplyScalar(.5).addScaledVector(d, o.d).add(V3(0, .85, -.53).multiplyScalar(.08)); k.quaternion.setFromUnitVectors(V3(0, 0, 1), d);
      for(const s of ['l', 'r']){ const sg = s === 'l' ? 1 : -1, lv = props[s === 'l' ? 'lever' : 'lever2'], [a, b] = o.rails; lv.visible = true; setBeam(lv, V3(a[0] * sg, a[1], a[2]), V3(b[0] * sg, b[1], b[2])); } }
    if(use.includes('latbar')){ const h = props.latbar, c = grips.l.p.clone().add(grips.r.p).multiplyScalar(.5); h.visible = true; h.position.copy(c); h.rotation.set(0, 0, 0); props.cable.visible = true; setBeam(props.cable, c, V3(...m.cable)); }
    if(use.includes('handle')){ const h = props.handle, c = grips.l.p.clone().add(grips.r.p).multiplyScalar(.5); h.visible = true; h.position.copy(c); h.rotation.set(0, 0, 0);
      if(m.cable){ props.cable.visible = true; setBeam(props.cable, c, V3(...m.cable)); } }
  }

  function drawTags(m, t){
    const live = (m.tags || []).filter(g => t >= g.from && t < g.to);
    const key = live.map(g => g.text).join('|');
    if(key !== st.tagKey){ st.tagKey = key; tagLayer.innerHTML = live.map(g => `<span class="coach-tag ${g.side || ''}">${g.text}</span>`).join(''); }
    const els = tagLayer.children;
    live.forEach((g, i) => {
      const b = rig.B[g.at]; if(!b || !els[i]) return;
      const p = b.getWorldPosition(V3()); if(g.off) p.add(V3(...g.off)); p.project(cam);
      els[i].style.transform = `translate(${(p.x * .5 + .5) * W()}px, ${(-p.y * .5 + .5) * H()}px)`;
    });
  }

  function frame(now){
    if(!st.alive) return;
    st.raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - st.last) / 1000); st.last = now;
    const m = st.move; if(!m){ renderer.render(scene, cam); return; }
    if(st.playing) st.t += dt * st.speed;
    const { pose, i, t } = poseAt(m, st.t);
    if(pose.gr === undefined) pose.gr = gripOf(m);
    // 숨쉬기: 3.6초에 한 번 가슴·어깨가 살짝 오르내리고 고개가 따라 움직여요(멈춰 있어도 살아 있게)
    st.clock = (st.clock || 0) + dt;
    if(m.breath !== false && !opts.capture){ const br = Math.sin(st.clock * 2 * Math.PI / 3.6), sp = pose.sp || [0, 0, 0];
      pose.sp = [sp[0] - br * 1.4, sp[1], sp[2]]; pose.nk = (pose.nk || 0) + br * .9;
      for(const s of ['l', 'r']) pose['cv' + s] = (pose['cv' + s] ?? pose.cv ?? 0) + (br + 1) * .9; }
    const grips = applyPose(rig, pose);
    placeProps(m, grips);
    const cyc = Math.floor(st.t / m.dur); if(cyc !== st.lastCycle){ st.lastCycle = cyc; st.reps++; }
    let ph = -1; for(const s of m.steps || []) if(t >= s.from && t < s.to) ph = s.cue;
    if(ph !== st.phase){ st.phase = ph; st.onPhase(ph, st.reps); }
    if(st.fly){ const f = st.fly; f.t = Math.min(1, f.t + dt * 2.2); const e = ease(f.t); cam.position.lerpVectors(f.from, f.to, e); controls.target.lerpVectors(f.tFrom, f.tTo, e); if(f.t >= 1) st.fly = null; }
    controls.update();
    renderer.render(scene, cam);
    drawTags(m, t);
  }

  function retheme(){
    const d = dark();
    hemi.groundColor.set(d ? '#1c2230' : '#c9d2e3'); hemi.intensity = d ? 1.0 : 1.6; floor.material.opacity = d ? .35 : .18; ring.material.color.set(d ? '#0A84FF' : '#007AFF');
    Object.values(props).forEach(p => scene.remove(p)); props = makeProps(d); Object.values(props).forEach(p => { p.visible = false; scene.add(p); });
    if(st.move) paintMuscles(rig, st.move.mus?.[0], st.move.mus?.[1], d);
  }
  const mo = new MutationObserver(retheme); mo.observe(document.documentElement, { attributes:true, attributeFilter:['data-theme'] });

  st.raf = requestAnimationFrame(frame);
  const api = {
    has:k => !!MOVES[k],
    play(k){ const m = MOVES[k]; if(!m) return false; st.move = m; st.t = m.start || 0; st.reps = 0; st.lastCycle = 0; st.phase = -2; paintMuscles(rig, m.mus?.[0], m.mus?.[1], dark()); setView(m.view || 'angle', true); return true; },
    setView, toggle(){ st.playing = !st.playing; return st.playing; }, get playing(){ return st.playing; },
    setSpeed(s){ st.speed = s; }, seek(t){ st.t = t; }, get move(){ return st.move; }, _t:{ cam, controls, rig },
    dispose(){ st.alive = false; cancelAnimationFrame(st.raf); ro.disconnect(); mo.disconnect(); controls.dispose(); renderer.dispose(); renderer.forceContextLoss?.(); host.innerHTML = ''; }
  };
  return api;
}
export { MOVES, STAND };
