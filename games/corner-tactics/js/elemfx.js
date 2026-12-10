// 전용·전설 무기 원소 이펙트: 원소마다 모양이 달라요(불꽃 혀·얼음 결정·별 궤도·초승달·연기·전기 호·햇살·돌 조각)
import * as THREE from 'three';

const add = THREE.AdditiveBlending;
const glowM = (c, o = 0.9) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: add });
let _puff = null;
function puffTex(){ if(_puff) return _puff; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 2, 32, 32, 30); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.5, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); _puff = new THREE.CanvasTexture(c); return _puff; }

const B = {
  // 불: 허리 둘레에서 날름거리는 불꽃 혀
  fire(g, hex){ const out = []; for(let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2; const f = new THREE.Group(); f.position.set(Math.cos(a) * 0.55, 0.12, Math.sin(a) * 0.55);
      const o = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.5, 6), glowM(hex, 0.75)); o.position.y = 0.25; f.add(o); const n = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 6), glowM(0xffe08a, 0.95)); n.position.y = 0.16; f.add(n); g.add(f); out.push(f); }
    return t => { g.rotation.y = t * 0.6; out.forEach((f, i) => { const k = 0.55 + Math.abs(Math.sin(t * 7 + i * 1.7)) * 0.6; f.scale.set(1 - (k - 0.8) * 0.3, k, 1 - (k - 0.8) * 0.3); f.rotation.z = Math.sin(t * 5 + i) * 0.15; }); }; },
  // 물·서리: 둘레를 도는 얼음 결정
  water(g, hex){ const m = new THREE.MeshStandardMaterial({ color: 0xdff6ff, emissive: hex, emissiveIntensity: 0.7, roughness: 0.1, transparent: true, opacity: 0.85, flatShading: true }); const out = [];
    for(let i = 0; i < 4; i++){ const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), m); c.scale.set(1, 2.2, 1); g.add(c); out.push(c); }
    g.position.y = 1.05; g.rotation.z = 0.25;
    return t => { out.forEach((c, i) => { const a = t * 1.3 + i / 4 * Math.PI * 2; c.position.set(Math.cos(a) * 0.78, Math.sin(t * 2 + i) * 0.1, Math.sin(a) * 0.78); c.rotation.y = t * 3 + i; }); }; },
  // 별: 꼬리를 끄는 별 궤도
  star(g, hex){ const out = []; for(let i = 0; i < 4; i++){ const s = []; for(let k = 0; k < 5; k++){ const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), color: k ? hex : 0xffffff, transparent: true, opacity: 1 - k * 0.18, depthWrite: false, blending: add })); sp.scale.setScalar(0.22 - k * 0.035); g.add(sp); s.push(sp); } out.push(s); }
    return t => { out.forEach((s, i) => s.forEach((sp, k) => { const a = (t - k * 0.07) * 1.6 + i / 4 * Math.PI * 2; const tilt = i % 2 ? 0.5 : -0.5; sp.position.set(Math.cos(a) * 0.85, 1.15 + Math.sin(a) * 0.85 * tilt * 0.5, Math.sin(a) * 0.85); })); }; },
  // 달: 머리 위를 도는 초승달 두 개
  moon(g, hex){ const out = []; for(let i = 0; i < 2; i++){ const c = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 6, 18, Math.PI * 1.25), glowM(hex, 0.9)); g.add(c); out.push(c); }
    g.position.y = 1.55; return t => { out.forEach((c, i) => { const a = t * 0.9 + i * Math.PI; c.position.set(Math.cos(a) * 0.7, Math.sin(t * 1.6 + i) * 0.08, Math.sin(a) * 0.7); c.rotation.set(Math.PI / 2 - 0.3, 0, a + t); }); }; },
  // 그림자: 발밑에서 피어오르는 보랏빛 연기
  shadow(g, hex){ const out = []; for(let i = 0; i < 10; i++){ const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), color: new THREE.Color(hex).multiplyScalar(0.55), transparent: true, opacity: 0.75, depthWrite: false })); sp.userData = { a: Math.random() * 6.28, h: Math.random() }; g.add(sp); out.push(sp); }
    return t => { out.forEach(sp => { const k = (t * 0.35 + sp.userData.h) % 1; const r = 0.35 + k * 0.4; sp.position.set(Math.cos(sp.userData.a + t * 0.3) * r, k * 1.4, Math.sin(sp.userData.a + t * 0.3) * r); sp.scale.setScalar(0.3 + k * 0.5); sp.material.opacity = Math.sin(k * Math.PI) * 0.75; }); }; },
  // 폭풍: 몸 둘레를 튀는 전기 호
  storm(g, hex){ const lines = []; for(let i = 0; i < 3; i++){ const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(8 * 3), 3)); const l = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: i ? hex : 0xffffff, transparent: true, opacity: 0.95, blending: add, depthWrite: false })); g.add(l); lines.push(l); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), color: hex, transparent: true, depthWrite: false, blending: add })); sp.scale.setScalar(0.3); g.add(sp); l.userData.sp = sp; }
    let last = -1; return t => { const step = Math.floor(t * 12); if(step === last) return; last = step;
      lines.forEach((l, i) => { const p = l.geometry.attributes.position; const a0 = Math.random() * 6.28, a1 = a0 + 0.8 + Math.random(); const y0 = 0.4 + Math.random() * 1.1, y1 = 0.4 + Math.random() * 1.1;
        for(let k = 0; k < 8; k++){ const u = k / 7; const a = a0 + (a1 - a0) * u; const r = 0.6 + (k && k < 7 ? (Math.random() - 0.5) * 0.25 : 0); p.setXYZ(k, Math.cos(a) * r, y0 + (y1 - y0) * u + (k && k < 7 ? (Math.random() - 0.5) * 0.2 : 0), Math.sin(a) * r); }
        p.needsUpdate = true; l.visible = Math.random() < 0.8; const j = 1 + Math.floor(Math.random() * 6); l.userData.sp.position.set(p.getX(j), p.getY(j), p.getZ(j)); l.userData.sp.visible = l.visible; }); }; },
  // 해·성스러움: 등 뒤에 도는 햇살 고리
  sun(g, hex){ const ring = new THREE.Group(); for(let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; const r = new THREE.Mesh(new THREE.PlaneGeometry(0.06, i % 2 ? 0.26 : 0.4), glowM(i % 2 ? 0xffffff : hex, 0.8)); r.material.side = THREE.DoubleSide; const L = i % 2 ? 0.5 : 0.56; r.position.set(Math.cos(a) * L, Math.sin(a) * L, 0); r.rotation.z = a - Math.PI / 2; ring.add(r); }
    const disc = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.38, 32), glowM(hex, 0.7)); disc.material.side = THREE.DoubleSide; ring.add(disc); ring.position.set(0, 1.35, -0.35); g.add(ring);
    return t => { ring.rotation.z = t * 0.5; ring.scale.setScalar(1 + Math.sin(t * 2.4) * 0.06); }; },
  // 땅: 낮게 떠서 도는 돌 조각
  earth(g, hex){ const m = new THREE.MeshStandardMaterial({ color: 0x8a7a64, emissive: hex, emissiveIntensity: 0.25, roughness: 0.9, flatShading: true }); const out = [];
    for(let i = 0; i < 5; i++){ const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.08 + (i % 3) * 0.025), m); g.add(s); out.push(s); }
    return t => { out.forEach((s, i) => { const a = t * 0.8 + i / 5 * Math.PI * 2; s.position.set(Math.cos(a) * 0.72, 0.3 + Math.sin(t * 2 + i * 1.3) * 0.12, Math.sin(a) * 0.72); s.rotation.set(t + i, t * 1.3, 0); }); }; },
};
B.holy = B.sun;

export function addElemFx(wrap, fx, hex, glints){
  const f = B[fx] || B.sun; const g = new THREE.Group(); const upd = f(g, hex); g.userData.efx = upd; wrap.add(g); if(glints) glints.push(g); return g;
}
export const ELEM_FX = Object.keys(B);
