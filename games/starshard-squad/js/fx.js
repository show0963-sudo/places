// 기술 효과: 휘두른 궤적, 퍼지는 충격파, 빛기둥, 타격 별빛, 바닥 그을음, 떠다니는 빛가루
import { E, THREE } from './engine.js';

/* ---------- 캔버스로 만든 부드러운 그림 ---------- */
function canvasTex(w, h, draw){
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const TEX = {};
function tex(name){
  if(TEX[name]) return TEX[name];
  if(name === 'glow') TEX.glow = canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.7)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  if(name === 'star') TEX.star = canvasTex(128, 128, (g, w) => {
    const c = w / 2; g.translate(c, c);
    const r = g.createRadialGradient(0, 0, 0, 0, 0, c * 0.5); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(-c, -c, w, w);
    g.fillStyle = '#fff';
    for(let i = 0; i < 4; i++){ g.save(); g.rotate(i * Math.PI / 2 + (i % 2 ? 0 : 0)); g.beginPath(); g.moveTo(0, -c * (i % 2 ? 0.62 : 0.98)); g.lineTo(c * 0.07, 0); g.lineTo(0, c * 0.2); g.lineTo(-c * 0.07, 0); g.closePath(); g.fill(); g.restore(); }
  });
  if(name === 'scorch') TEX.scorch = canvasTex(128, 128, (g, w) => {
    const c = w / 2; const r = g.createRadialGradient(c, c, 0, c, c, c); r.addColorStop(0, 'rgba(30,20,20,.75)'); r.addColorStop(0.55, 'rgba(40,30,25,.45)'); r.addColorStop(1, 'rgba(40,30,25,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w);
    g.strokeStyle = 'rgba(20,14,12,.6)'; g.lineWidth = 2.5;
    for(let i = 0; i < 9; i++){ let a = i / 9 * Math.PI * 2 + Math.random() * 0.4, x = c, y = c; g.beginPath(); g.moveTo(x, y); for(let k = 0; k < 5; k++){ a += (Math.random() - 0.5) * 0.7; const l = c * (0.12 + Math.random() * 0.14); x += Math.cos(a) * l; y += Math.sin(a) * l; g.lineTo(x, y); } g.stroke(); }
  });
  if(name === 'dot') TEX.dot = canvasTex(64, 64, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  return TEX[name];
}

const items = [];
function add(mesh, t, upd, done){ E.scene.add(mesh); items.push({ mesh, t: 0, max: t, upd, done }); return mesh; }
function drop(it){ E.scene.remove(it.mesh); it.mesh.traverse(o => { if(o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); if(o.material) o.material.dispose(); }); }

/* ---------- 휘두른 궤적: 바깥쪽이 밝고 꼬리가 사라지는 띠가 쓸고 지나가요 ---------- */
function arcGeo(r0, r1, arc, seg = 28){
  const pos = [], uv = [], idx = [];
  for(let i = 0; i <= seg; i++){
    const u = i / seg, a = -arc / 2 + arc * u, s = Math.sin(a), c = Math.cos(a);
    // 바깥쪽 끝은 조금 위로 휘어 입체감
    pos.push(s * r0, 0, c * r0, s * r1, 0.18, c * r1); uv.push(u, 0, u, 1);
    if(i < seg){ const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
const slashVS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const slashFS = `uniform vec3 col; uniform float prog; uniform float fade; varying vec2 vUv;
  void main(){
    float u = vUv.x, v = vUv.y;
    float head = smoothstep(prog - 0.75, prog, u) * step(u, prog + 0.02);
    float edge = pow(v, 1.6) * smoothstep(1.0, 0.86, v);
    float core = smoothstep(0.78, 0.95, v) * smoothstep(1.0, 0.95, v);
    vec3 c = mix(col, vec3(1.0), core * 0.85 + head * head * 0.25);
    float a = (edge * 0.9 + core) * head * fade;
    gl_FragColor = vec4(c * a, a);
  }`;
export function slash(x, z, face, range, arcDeg, color, { y = 0.95, tilt = 0, dur = 0.2, flip = false, width = 0.55 } = {}){
  const arc = Math.min(arcDeg, 359) * Math.PI / 180;
  const geo = arcGeo(range * (1 - width), range * 1.04, arc);
  const mat = new THREE.ShaderMaterial({ uniforms: { col: { value: new THREE.Color(color) }, prog: { value: 0 }, fade: { value: 1 } }, vertexShader: slashVS, fragmentShader: slashFS,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, mat);
  const grp = new THREE.Group(); grp.add(m); grp.position.set(x, y, z); grp.rotation.y = face; m.rotation.z = tilt; if(flip) m.scale.x = -1;
  add(grp, dur, k => { const sweep = Math.min(1, k / 0.55); mat.uniforms.prog.value = 1 - Math.pow(1 - sweep, 3); mat.uniforms.fade.value = k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45; });
  // 칼끝 불꽃
  return grp;
}

/* ---------- 충격파: 퍼지는 빛 고리 + 바닥 먼지 ---------- */
const ringFS = `uniform vec3 col; uniform float k; varying vec2 vUv;
  void main(){
    float d = length(vUv - 0.5) * 2.0;
    float r = k;
    float band = smoothstep(r - 0.22, r, d) * smoothstep(r + 0.03, r - 0.01, d);
    float fill = smoothstep(r, 0.0, d) * 0.18;
    float a = (band + fill) * (1.0 - k * k);
    vec3 c = mix(col, vec3(1.0), band * 0.5);
    gl_FragColor = vec4(c * a, a);
  }`;
const planeGeo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); planeGeo.userData.keep = true;
export function shock(x, z, r, color, { dur = 0.45, y = 0.1 } = {}){
  const mat = new THREE.ShaderMaterial({ uniforms: { col: { value: new THREE.Color(color) }, k: { value: 0 } }, vertexShader: slashVS, fragmentShader: ringFS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const m = new THREE.Mesh(planeGeo, mat); m.position.set(x, y, z); m.scale.setScalar(r * 1.08); m.renderOrder = 3;
  add(m, dur, k => { mat.uniforms.k.value = 1 - Math.pow(1 - k, 2.4); });
}

/* ---------- 빛기둥: 아래가 밝고 위로 사라지는 원통 ---------- */
const pillarFS = `uniform vec3 col; uniform float a0; varying vec2 vUv;
  void main(){ float a = pow(1.0 - vUv.y, 1.8) * a0 * (0.75 + 0.25 * sin(vUv.x * 40.0)); vec3 c = mix(col, vec3(1.0), (1.0 - vUv.y) * 0.5); gl_FragColor = vec4(c * a, a); }`;
const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 32, 1, true).translate(0, 0.5, 0); cylGeo.userData.keep = true;
export function pillar(x, z, r, h, color, { dur = 0.6 } = {}){
  const mat = new THREE.ShaderMaterial({ uniforms: { col: { value: new THREE.Color(color) }, a0: { value: 1 } }, vertexShader: slashVS, fragmentShader: pillarFS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const m = new THREE.Mesh(cylGeo, mat); m.position.set(x, 0, z);
  add(m, dur, k => { const s = r * (0.35 + 0.65 * Math.min(1, k * 4)); m.scale.set(s * (1 + k * 0.3), h * (0.4 + 0.6 * Math.min(1, k * 5)), s * (1 + k * 0.3)); mat.uniforms.a0.value = k < 0.3 ? 1 : 1 - (k - 0.3) / 0.7; m.rotation.y += 0.05; });
}

/* ---------- 타격 별빛: 맞은 자리에서 반짝 ---------- */
export function burst(x, y, z, color = 0xffffff, size = 1.4, dur = 0.16){
  const mat = new THREE.SpriteMaterial({ map: tex('star'), color, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, rotation: Math.random() * Math.PI });
  const s = new THREE.Sprite(mat); s.position.set(x, y, z); s.renderOrder = 5;
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex('glow'), color, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, opacity: 0.6 }));
  s.add(glow); glow.scale.setScalar(0.9);
  add(s, dur, k => { const sc = size * (k < 0.3 ? 0.4 + k * 2.6 : 1.18 - (k - 0.3) * 0.6); s.scale.setScalar(sc); mat.opacity = k < 0.4 ? 1 : 1 - (k - 0.4) / 0.6; glow.material.opacity = mat.opacity * 0.6; });
}
export function glow(x, y, z, color, size = 3, dur = 0.3){
  const mat = new THREE.SpriteMaterial({ map: tex('glow'), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const s = new THREE.Sprite(mat); s.position.set(x, y, z);
  add(s, dur, k => { s.scale.setScalar(size * (0.6 + k * 0.6)); mat.opacity = 1 - k; });
}

/* ---------- 바닥 그을음: 큰 기술 뒤에 잠깐 남아요 ---------- */
export function scorch(x, z, r, dur = 2.6){
  const mat = new THREE.MeshBasicMaterial({ map: tex('scorch'), transparent: true, depthWrite: false, opacity: 0.85 });
  const m = new THREE.Mesh(planeGeo, mat); m.position.set(x, 0.035, z); m.scale.setScalar(r); m.rotation.y = Math.random() * 6;
  add(m, dur, k => { mat.opacity = k < 0.7 ? 0.85 : 0.85 * (1 - (k - 0.7) / 0.3); });
}

/* ---------- 떨어지는 유성: 꼬리 달린 빛덩이 ---------- */
export function meteor(x, z, t, color){
  const g = new THREE.Group();
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex('glow'), color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); core.scale.setScalar(1.6);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex('glow'), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(3.4);
  g.add(halo, core);
  const tail = [];
  for(let i = 0; i < 7; i++){ const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex('glow'), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 * (1 - i / 7) })); s.scale.setScalar(2.2 * (1 - i / 9)); g.add(s); tail.push(s); }
  const sx = x - 5, sy = 16, sz = z - 3;
  add(g, t, k => { const e = k * k; const px = sx + (x - sx) * e, py = sy + (0.6 - sy) * e, pz = sz + (z - sz) * e; core.position.set(px, py, pz); halo.position.copy(core.position); tail.forEach((s, i) => { const kk = Math.max(0, k - (i + 1) * 0.035), ee = kk * kk; s.position.set(sx + (x - sx) * ee, sy + (0.6 - sy) * ee, sz + (z - sz) * ee); }); });
}

/* ---------- 지그재그 번개: 빛나는 굵은 띠 ---------- */
export function bolt(pts, color = 0x9CE6FF, dur = 0.22){
  const g = new THREE.Group();
  for(let i = 0; i < pts.length - 1; i++){
    const a = pts[i], b = pts[i + 1], len = a.distanceTo(b);
    for(const [w, c, op] of [[0.5, color, 0.5], [0.16, 0xffffff, 1]]){
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      m.position.copy(a).lerp(b, 0.5); m.lookAt(b); m.rotateX(Math.PI / 2); g.add(m);
    }
  }
  add(g, dur, k => { g.children.forEach((m, i) => { m.material.opacity = (i % 2 ? 1 : 0.5) * (1 - k) * (Math.random() < 0.15 ? 0.3 : 1); }); });
}

export function updateFx(dt){
  for(let i = items.length - 1; i >= 0; i--){
    const it = items[i]; it.t += dt; const k = Math.min(1, it.t / it.max);
    it.upd && it.upd(k, dt);
    if(it.t >= it.max){ drop(it); items.splice(i, 1); it.done && it.done(); }
  }
}
export function clearFx(){ items.forEach(drop); items.length = 0; }

/* ---------- 섬마다 떠다니는 빛가루(꽃가루·물안개·낙엽·눈송이·별가루) ---------- */
const AMB = {
  meadow: { n: 70, color: [0xFFF6B0, 0xFFFFFF, 0xC9F59A], size: 0.32, rise: 0.25, sway: 0.6, op: 0.85 },
  river: { n: 80, color: [0xC9FFF4, 0xFFFFFF, 0x9CE6FF], size: 0.36, rise: 0.15, sway: 0.4, op: 0.75 },
  pumpkin: { n: 60, color: [0xFFB347, 0xFF8A2B, 0xFFD23F], size: 0.42, rise: -0.6, sway: 1.2, op: 0.9, leaf: true },
  peak: { n: 90, color: [0xFFFFFF, 0xE8EEFF], size: 0.3, rise: -0.9, sway: 0.8, op: 0.9 },
  castle: { n: 80, color: [0xD8C6FF, 0xFFFFFF, 0xFFE27A], size: 0.34, rise: 0.35, sway: 0.5, op: 0.9 },
};
export class Ambient {
  constructor(id, R){
    const cfg = AMB[id] || AMB.meadow; this.cfg = cfg; this.R = R + 6;
    const n = E.low ? Math.round(cfg.n * 0.5) : cfg.n;
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3); this.ph = new Float32Array(n);
    const c = new THREE.Color();
    for(let i = 0; i < n; i++){
      const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * this.R;
      pos[i * 3] = Math.cos(a) * d; pos[i * 3 + 1] = 0.3 + Math.random() * 6; pos[i * 3 + 2] = Math.sin(a) * d;
      c.setHex(cfg.color[i % cfg.color.length]); col.set([c.r, c.g, c.b], i * 3); this.ph[i] = Math.random() * 100;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.mat = new THREE.PointsMaterial({ size: cfg.size, map: tex('dot'), vertexColors: true, transparent: true, opacity: cfg.op, depthWrite: false, blending: cfg.leaf ? THREE.NormalBlending : THREE.AdditiveBlending, sizeAttenuation: true });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.n = n; this.t = 0;
    E.scene.add(this.pts);
  }
  update(dt, cx = 0, cz = 0){
    this.t += dt; const p = this.pts.geometry.attributes.position.array, cfg = this.cfg;
    for(let i = 0; i < this.n; i++){
      const k = i * 3, ph = this.ph[i];
      p[k] += Math.sin(this.t * 0.7 + ph) * cfg.sway * dt; p[k + 2] += Math.cos(this.t * 0.5 + ph * 1.3) * cfg.sway * dt;
      p[k + 1] += cfg.rise * dt * (0.6 + (ph % 1));
      if(p[k + 1] > 7) p[k + 1] = 0.2; if(p[k + 1] < 0.1) p[k + 1] = 6.5;
      const dx = p[k] - cx, dz = p[k + 2] - cz; if(dx * dx + dz * dz > this.R * this.R){ const a = Math.random() * Math.PI * 2, d = this.R * (0.6 + Math.random() * 0.4); p[k] = cx + Math.cos(a) * d; p[k + 2] = cz + Math.sin(a) * d; }
    }
    this.pts.geometry.attributes.position.needsUpdate = true;
  }
  dispose(){ E.scene.remove(this.pts); this.pts.geometry.dispose(); this.mat.dispose(); }
}
