// 영웅 고유 장식(키트): 같은 옷이라도 역할에 맞는 실루엣이 나오게 뼈에 붙이는 작은 3D 소품
// 머리 뼈 기준: y 0.3 ≈ 코 높이, 얼굴 정면 +z, 머리 반지름 ≈ 0.6, 정수리 ≈ y 1.0
import * as THREE from 'three';

const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.75, metalness: 0.05, flatShading: true }, o));
const glowM = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.9, roughness: 0.3 });
const mesh = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = null) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); if(s) o.scale.set(...s); o.castShadow = true; return o; };

const B = {
  // 입가리개: 얼굴 아래쪽을 감싸는 천
  mask: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x2a2a36); m.side = THREE.DoubleSide;
    g.add(mesh(new THREE.CylinderGeometry(0.6, 0.55, 0.24, 18, 1, true, -1.75, 3.5), m, 0, 0.04, 0.02));
    g.add(mesh(new THREE.ConeGeometry(0.1, 0.32, 4), m, -0.42, -0.02, -0.34, 0.6, 0, 0.5)); return { bone: 'head', obj: g }; },
  // 깃털: 두건 옆에 꽂은 긴 깃털
  feather: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xd8402a); const m2 = M(k.c2 || 0xf4f0e0);
    g.add(mesh(new THREE.SphereGeometry(0.16, 8, 6), m, 0, 0, 0, 0, 0, 0, [0.35, 1.9, 0.6])); g.add(mesh(new THREE.SphereGeometry(0.1, 8, 6), m2, 0, 0.18, -0.02, 0, 0, 0, [0.3, 1.3, 0.5]));
    g.scale.setScalar(2.2); g.position.set(0.5, 0.9, -0.15); g.rotation.set(-0.6, 0, -0.5); return { bone: 'head', obj: g }; },
  // 화살통: 등 뒤에 비스듬히
  quiver: (k) => { const g = new THREE.Group(); const lea = M(k.c || 0x7a4a2a); const shaft = M(0xc8a878); const fl = M(k.c2 || 0xf0f0f0);
    g.add(mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.72, 10), lea)); g.add(mesh(new THREE.TorusGeometry(0.15, 0.03, 6, 14), M(0xd8b060, { metalness: 0.6 }), 0, 0.3, 0, Math.PI / 2));
    for(let i = 0; i < 4; i++){ const a = i * 1.6; const x = Math.cos(a) * 0.06, z = Math.sin(a) * 0.06; g.add(mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 5), shaft, x, 0.52, z)); g.add(mesh(new THREE.ConeGeometry(0.05, 0.14, 3), fl, x, 0.72, z)); }
    g.position.set(0.12, 0.25, -0.42); g.rotation.set(0.15, 0, -0.45); return { bone: 'chest', obj: g }; },
  // 터번: 감아올린 천과 이마 보석
  turban: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xe8d8b0);
    g.add(mesh(new THREE.TorusGeometry(0.56, 0.17, 8, 20), m, 0, 0.66, 0, Math.PI / 2 + 0.12)); g.add(mesh(new THREE.TorusGeometry(0.42, 0.15, 8, 18), m, 0, 0.84, -0.03, Math.PI / 2 + 0.12));
    g.add(mesh(new THREE.SphereGeometry(0.36, 10, 8), m, 0, 0.88, -0.05, 0, 0, 0, [1, 0.6, 1])); g.add(mesh(new THREE.OctahedronGeometry(0.1), glowM(k.c2 || 0xff8a2a), 0, 0.7, 0.66));
    g.add(mesh(new THREE.BoxGeometry(0.16, 0.5, 0.05), m, 0.18, 0.4, -0.6, 0.3, 0, 0.2)); return { bone: 'head', obj: g }; },
  // 목도리: 목에 두르고 뒤로 늘어진 천
  scarf: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xc83a2a); m.side = THREE.DoubleSide;
    g.add(mesh(new THREE.TorusGeometry(0.42, 0.13, 8, 18), m, 0, -0.12, 0, Math.PI / 2)); g.add(mesh(new THREE.BoxGeometry(0.2, 0.55, 0.06), m, -0.22, -0.35, -0.42, 0.35, 0, 0.25));
    return { bone: 'head', obj: g }; },
  // 털 망토 깃: 목둘레 복슬한 털
  furcollar: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xf4f6fa, { roughness: 1 });
    for(let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; g.add(mesh(new THREE.IcosahedronGeometry(0.17, 0), m, Math.sin(a) * 0.46, -0.14 + (i % 2) * 0.04, Math.cos(a) * 0.46)); }
    return { bone: 'head', obj: g }; },
  // 뿔: 털모자 양옆으로 솟은 뿔
  horns: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xf0e6d0);
    for(const s of [-1, 1]){ const h = new THREE.Group(); h.add(mesh(new THREE.ConeGeometry(0.12, 0.5, 8), m, 0, 0.25, 0)); h.add(mesh(new THREE.ConeGeometry(0.08, 0.28, 8), m, 0, 0.58, 0.06, 0.5)); h.position.set(s * 0.5, 0.85, 0); h.rotation.set(0, 0, -s * 0.6); g.add(h); }
    return { bone: 'head', obj: g }; },
  // 어깨 갑옷: 양 어깨에 덧댄 판(털·가시·금속)
  pauldron: (k) => { const out = []; const m = M(k.c || 0x8a8a96, { metalness: k.metal ? 0.6 : 0.05, roughness: k.metal ? 0.35 : 0.8 });
    for(const sd of [-1, 1]){ const b = 'chest'; const g = new THREE.Group(); g.position.set(sd * 0.36, 0.1, 0); g.rotation.set(0, 0, -sd * 0.55); g.add(mesh(new THREE.SphereGeometry(0.22, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 0, 0, 0, 0, 0, [1.05, 0.85, 1.15])); g.add(mesh(new THREE.TorusGeometry(0.21, 0.035, 6, 16), M(k.c2 || 0xd8b060, { metalness: 0.6, roughness: 0.3 }), 0, 0.01, 0, Math.PI / 2, 0, 0, [1.05, 1.15, 1]));
      if(k.spikes) for(let i = 0; i < 3; i++) g.add(mesh(new THREE.ConeGeometry(0.05, 0.22, 5), M(k.c2 || 0xd8d0f0, { metalness: 0.5 }), (i - 1) * 0.1, 0.22, 0, 0, 0, (i - 1) * -0.4));
      if(k.big){ g.scale.setScalar(1.35); g.position.set(sd * 0.42, 0.14, 0.02); }
      out.push({ bone: b, obj: g }); } return out; },
  // 머리띠: 이마를 두르는 가는 관과 보석
  circlet: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xd8c070, { metalness: 0.7, roughness: 0.3 });
    g.add(mesh(new THREE.TorusGeometry(0.6, 0.035, 6, 28), m, 0, 0.66, 0, Math.PI / 2 - 0.12)); g.add(mesh(new THREE.OctahedronGeometry(0.11), glowM(k.c2 || 0x4fc3f7), 0, 0.62, 0.62, 0, 0, 0, [0.8, 1.3, 0.6])); return { bone: 'head', obj: g }; },
  // 투구 날개: 투구 옆에 펼친 작은 날개
  wings: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xf2f4ff, { metalness: 0.3 }); m.side = THREE.DoubleSide;
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.1, 0.45, 0.05, 0.62); sh.lineTo(-0.08, 0.38); sh.lineTo(-0.12, 0.44); sh.lineTo(-0.18, 0.2); sh.lineTo(-0.24, 0.24); sh.lineTo(-0.22, 0.02); sh.lineTo(0, 0);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false });
    for(const s of [-1, 1]){ const w = mesh(geo, m); w.position.set(s * 0.66, 0.62, -0.05); w.rotation.set(0, s * -1.35, s * -0.25); w.scale.set(s, 1, 1); g.add(w); }
    return { bone: 'head', obj: g }; },
  // 투구 깃털 장식
  plume: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xd8302a);
    for(let i = 0; i < 5; i++) g.add(mesh(new THREE.SphereGeometry(0.2, 8, 6), m, 0, 1.1 + Math.sin(i * 0.7) * 0.1, 0.2 - i * 0.16, 0, 0, 0, [0.4, 0.8, 0.9]));
    return { bone: 'head', obj: g }; },
  // 둘레를 도는 구슬(별·불씨·얼음·중력)
  orbs: (k) => { const piv = new THREE.Group(); piv.position.y = k.y || 1.25; const n = k.n || 3;
    for(let i = 0; i < n; i++){ const a = i / n * Math.PI * 2; const geo = k.shape === 'star' ? new THREE.OctahedronGeometry(0.09) : k.shape === 'shard' ? new THREE.ConeGeometry(0.06, 0.24, 4) : new THREE.IcosahedronGeometry(0.1, 1);
      const o = mesh(geo, k.dark ? M(k.c, { emissive: k.c2 || 0x6a4aff, emissiveIntensity: 0.6, roughness: 0.2 }) : glowM(k.c), Math.cos(a) * (k.r || 0.7), Math.sin(i * 2.1) * 0.12, Math.sin(a) * (k.r || 0.7)); if(k.size) o.scale.setScalar(k.size); piv.add(o); }
    piv.userData.spin = k.spin || 1.1; return { wrap: true, obj: piv, glint: true }; },
  // 허리 주머니·두루마리 등 작은 소품
  pouch: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x6a4a2a);
    g.add(mesh(new THREE.BoxGeometry(0.2, 0.2, 0.14), m, 0.38, -0.05, 0.12, 0, 0.4)); g.add(mesh(new THREE.BoxGeometry(0.16, 0.16, 0.12), m, -0.38, -0.05, 0.1, 0, -0.4)); return { bone: 'hips', obj: g }; },
  // 등에 멘 두루마리 통
  scroll: (k) => { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.62, 10), M(k.c || 0xe8dcc0), 0, 0, 0, 0, 0, Math.PI / 2 - 0.5)); g.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 10), M(0x8a5a2a), 0.27, 0.15, 0, 0, 0, Math.PI / 2 - 0.5)); g.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 10), M(0x8a5a2a), -0.27, -0.15, 0, 0, 0, Math.PI / 2 - 0.5));
    g.position.set(0, 0.2, -0.4); return { bone: 'chest', obj: g }; },
  // 사슴뿔: 머리 양옆으로 갈라져 뻗은 얼음빛 뿔
  antlers: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xe8dcc0, { roughness: 0.5, emissive: k.c || 0xe8dcc0, emissiveIntensity: 0.12 });
    const seg = (par, len, r, x, y, z, rz, rx = 0) => { const o = new THREE.Group(); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.add(mesh(new THREE.CylinderGeometry(r * 0.6, r, len, 6), m, 0, len / 2, 0)); par.add(o); return o; };
    for(const sd of [-1, 1]){ const root = new THREE.Group(); root.position.set(sd * 0.42, 0.78, -0.05); root.rotation.set(-0.15, 0, -sd * 0.75); g.add(root);
      const a = seg(root, 0.42, 0.06, 0, 0, 0, 0); const b = seg(a, 0.36, 0.045, 0, 0.42, 0, sd * 0.45); seg(b, 0.24, 0.03, 0, 0.36, 0, sd * 0.35);
      seg(a, 0.26, 0.035, 0, 0.22, 0, -sd * 0.7, 0.3); seg(b, 0.2, 0.028, 0, 0.18, 0, -sd * 0.8, 0.2); }
    return { bone: 'head', obj: g }; },
  // 허리 등불: 차가운 빛을 담은 작은 등
  lantern: (k) => { const g = new THREE.Group(); const fr = M(0x5a6070, { metalness: 0.7, roughness: 0.3 }); const glass = glowM(k.c || 0x9fe8ff);
    g.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 4), fr, 0, 0.2, 0)); g.add(mesh(new THREE.ConeGeometry(0.11, 0.08, 6), fr, 0, 0.13, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.16, 6), glass, 0, 0.02, 0)); g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.025, 6), fr, 0, -0.07, 0));
    for(let i = 0; i < 3; i++){ const a = i / 3 * Math.PI * 2; g.add(mesh(new THREE.BoxGeometry(0.014, 0.17, 0.014), fr, Math.cos(a) * 0.085, 0.02, Math.sin(a) * 0.085)); }
    g.position.set(0.46, -0.12, 0.14); g.rotation.z = 0.12; return { bone: 'hips', obj: g }; },
  // 고드름 왕관: 정수리 둘레로 솟은 얼음 가시
  icicles: (k) => { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: k.c || 0xcfefff, emissive: k.c || 0xcfefff, emissiveIntensity: 0.35, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.88, flatShading: true });
    const n = k.big ? 9 : 7; g.add(mesh(new THREE.TorusGeometry(0.52, 0.05, 6, 22), m, 0, 0.72, 0, Math.PI / 2 - 0.1));
    for(let i = 0; i < n; i++){ const a = i / n * Math.PI * 2; const h = (i % 2 ? 0.28 : 0.46) * (k.big ? 1.25 : 1); g.add(mesh(new THREE.ConeGeometry(0.07, h, 5), m, Math.sin(a) * 0.5, 0.74 + h / 2, Math.cos(a) * 0.5, Math.cos(a) * -0.18, 0, Math.sin(a) * 0.18)); }
    return { bone: 'head', obj: g }; },
  // 광부 안전모: 노란 둥근 모자 + 앞쪽 전등
  minerhat: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xf0b030, { roughness: 0.5, metalness: 0.2 });
    g.add(mesh(new THREE.SphereGeometry(0.66, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 0.5, 0, 0, 0, 0, [1, 0.85, 1.05])); g.add(mesh(new THREE.TorusGeometry(0.66, 0.06, 6, 24), m, 0, 0.52, 0.02, Math.PI / 2, 0, 0, [1, 1.1, 1]));
    g.add(mesh(new THREE.BoxGeometry(0.08, 0.06, 0.9), m, 0, 1.06, 0)); g.add(mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.14, 12), M(0x4a4a50, { metalness: 0.6 }), 0, 0.78, 0.6, Math.PI / 2));
    g.add(mesh(new THREE.CircleGeometry(0.09, 12), glowM(0xfff2c0), 0, 0.78, 0.68));
    return { bone: 'head', obj: g }; },
  // 등짐 수정: 나무 지게에 묶은 빛나는 수정 다발
  fireflyjar: (k) => { const g = new THREE.Group(); const glass = new THREE.MeshStandardMaterial({ color: 0xe8fff0, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.35, depthWrite: false }); const cork = M(k.c2 || 0x8a6a3a); const strap = M(0x5a3a22);
    g.add(mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.6, 14), glass, 0, 0, 0)); g.add(mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.1, 12), glass, 0, 0.35, 0)); g.add(mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.12, 10), cork, 0, 0.45, 0));
    g.add(mesh(new THREE.TorusGeometry(0.255, 0.025, 5, 16), strap, 0, 0.12, 0, Math.PI / 2)); g.add(mesh(new THREE.TorusGeometry(0.265, 0.025, 5, 16), strap, 0, -0.18, 0, Math.PI / 2));
    const fm = glowM(k.c || 0xc8ff6a); fm.emissiveIntensity = 1.6; const dots = []; for(let i = 0; i < 9; i++){ const d = mesh(new THREE.IcosahedronGeometry(0.035, 0), fm, 0, 0, 0); d.userData = { a: i * 0.7, r: 0.08 + (i % 3) * 0.05, y: -0.2 + (i / 9) * 0.45, sp: 0.8 + (i % 4) * 0.3 }; g.add(d); dots.push(d); }
    g.userData.efx = t => { for(const d of dots){ const u = d.userData; d.position.set(Math.cos(t * u.sp + u.a) * u.r, u.y + Math.sin(t * 1.7 + u.a) * 0.05, Math.sin(t * u.sp + u.a) * u.r); d.scale.setScalar(0.6 + Math.max(0, Math.sin(t * 3 + u.a * 2)) * 0.8); } };
    g.position.set(0.05, -0.02, -0.5); g.rotation.z = -0.15; g.scale.setScalar(1.15); return { bone: 'chest', obj: g, glint: true }; },
  crystalpack: (k) => { const g = new THREE.Group(); const wood = M(0x6a4a2a); const cm = new THREE.MeshStandardMaterial({ color: k.c || 0xa98cff, emissive: k.c || 0xa98cff, emissiveIntensity: 0.7, roughness: 0.15, transparent: true, opacity: 0.9, flatShading: true });
    g.add(mesh(new THREE.BoxGeometry(0.5, 0.5, 0.12), wood, 0, 0, 0)); g.add(mesh(new THREE.BoxGeometry(0.06, 0.62, 0.06), wood, -0.22, 0.04, 0.06)); g.add(mesh(new THREE.BoxGeometry(0.06, 0.62, 0.06), wood, 0.22, 0.04, 0.06));
    for(const [x, h, rz] of [[-0.14, 0.5, 0.25], [0.02, 0.72, -0.05], [0.16, 0.44, -0.3]]){ const c = new THREE.Group(); c.add(mesh(new THREE.CylinderGeometry(0.07, 0.08, h, 6), cm, 0, h / 2, 0)); c.add(mesh(new THREE.ConeGeometry(0.07, 0.16, 6), cm, 0, h + 0.08, 0)); c.position.set(x, 0.15, -0.04); c.rotation.z = rz; g.add(c); }
    g.position.set(0, 0.15, -0.42); if(k.big) g.scale.setScalar(1.35); return { bone: 'chest', obj: g }; },
  // 박쥐 날개: 등 뒤로 펼친 막 날개
  batwings: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x2a2038, { roughness: 0.9 }); m.side = THREE.DoubleSide; const bone = M(0x15101e);
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.95, 0.55); sh.lineTo(0.85, 0.05); sh.quadraticCurveTo(0.7, 0.1, 0.62, -0.12); sh.quadraticCurveTo(0.45, -0.02, 0.36, -0.22); sh.quadraticCurveTo(0.2, -0.1, 0, -0.18); sh.lineTo(0, 0);
    const geo = new THREE.ShapeGeometry(sh);
    for(const sd of [-1, 1]){ const w = new THREE.Group(); const mm = mesh(geo, m); w.add(mm); w.add(mesh(new THREE.CylinderGeometry(0.02, 0.025, 1.1, 5), bone, 0.47, 0.27, 0, 0, 0, -Math.PI / 2 + 0.52)); w.position.set(sd * 0.12, 0.25, -0.36); w.rotation.set(0.2, sd * 0.45, 0); w.scale.set(sd, 1, 1); g.add(w); }
    if(k.big) g.scale.setScalar(1.5); return { bone: 'chest', obj: g }; },
  // 깃털 날개: 등 뒤로 겹겹이 펼친 새 날개(하늘 기사·바람 매·군주)
  featherwings: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xf4f0e4, { roughness: 0.85 }); const m2 = M(new THREE.Color(k.c || 0xf4f0e4).multiplyScalar(0.82).getHex(), { roughness: 0.85 });
    const fg = new THREE.SphereGeometry(0.1, 7, 5);
    for(const sd of [-1, 1]){ const w = new THREE.Group();
      for(let i = 0; i < 7; i++){ const a = 0.15 + i * 0.2; const len = 0.55 + i * 0.07 - (i > 4 ? (i - 4) * 0.12 : 0); const f = mesh(fg, i % 2 ? m2 : m, Math.cos(a) * len * 0.55, Math.sin(a) * len * 0.55 + 0.05, -i * 0.012, 0, 0, a - Math.PI / 2, [0.55, len * 5.2, 0.32]); w.add(f); }
      w.add(mesh(new THREE.SphereGeometry(0.16, 8, 6), m, 0.08, 0.06, 0, 0, 0, 0, [1.4, 0.9, 0.6]));
      w.position.set(sd * 0.16, 0.22, -0.38); w.rotation.set(0.15, sd * 0.5, 0); w.scale.set(sd, 1, 1); g.add(w); }
    g.scale.setScalar(k.big ? 1.55 : k.small ? 0.9 : 1.15); return { bone: 'chest', obj: g }; },
  // 밀짚모자: 넓은 챙과 초록 띠, 꽂은 꽃
  strawhat: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xe8c878, { roughness: 0.95 }); const band = M(k.c2 || 0x5aa860);
    g.add(mesh(new THREE.CylinderGeometry(0.92, 0.96, 0.06, 20), m, 0, 0, 0)); g.add(mesh(new THREE.CylinderGeometry(0.5, 0.62, 0.42, 16), m, 0, 0.22, 0)); g.add(mesh(new THREE.CylinderGeometry(0.63, 0.63, 0.12, 16), band, 0, 0.1, 0));
    g.add(mesh(new THREE.IcosahedronGeometry(0.12, 0), M(0xff8aa8), 0.5, 0.14, 0.32)); g.add(mesh(new THREE.IcosahedronGeometry(0.09, 0), M(0xfff07a), 0.62, 0.12, 0.12));
    g.position.set(0, 1.0, -0.06); g.rotation.x = -0.16; return { bone: 'head', obj: g }; },
  // 바람개비: 등에 꽂은 커다란 바람개비, 늘 돌아가요
  pinwheel: (k) => { const g = new THREE.Group(); const stick = M(0x8a6a3a); const c1 = M(k.c || 0xff8aa8), c2 = M(k.c2 || 0x7fd0ff); c1.side = c2.side = THREE.DoubleSide;
    g.add(mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.5, 6), stick, 0, 0.55, 0));
    const wh = new THREE.Group(); wh.position.set(0, 1.3, 0.06);
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.42, 0.06); sh.quadraticCurveTo(0.36, 0.3, 0.06, 0.42); sh.lineTo(0, 0);
    const geo = new THREE.ShapeGeometry(sh); for(let i = 0; i < 4; i++){ const b = mesh(geo, i % 2 ? c2 : c1, 0, 0, 0, 0, 0, i * Math.PI / 2); wh.add(b); }
    wh.add(mesh(new THREE.SphereGeometry(0.06, 8, 6), M(0xfff07a), 0, 0, 0.02)); g.add(wh);
    g.position.set(0.3, 0.05, -0.46); g.rotation.set(-0.15, 0, -0.62); g.scale.setScalar(0.95);
    g.userData.efx = t => { wh.rotation.z = t * 4; }; return { bone: 'chest', obj: g, glint: true }; },
  // 전투 북: 배 앞에 멘 큰 북과 끈
  wardrum: (k) => { const g = new THREE.Group(); const wood = M(k.c || 0xc8a060); const skin = M(0xf0e4c8, { roughness: 0.95 }); const rim = M(k.c2 || 0x3a5ad8, { metalness: 0.4 });
    g.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.5, 14), wood, 0, 0, 0, Math.PI / 2, 0, 0));
    for(const z of [-0.26, 0.26]){ g.add(mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.04, 14), skin, 0, 0, z, Math.PI / 2, 0, 0)); g.add(mesh(new THREE.TorusGeometry(0.44, 0.04, 6, 16), rim, 0, 0, z)); }
    for(let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2; g.add(mesh(new THREE.BoxGeometry(0.03, 0.03, 0.5), rim, Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0)); }
    g.add(mesh(new THREE.TorusGeometry(0.62, 0.035, 5, 18, Math.PI), M(0x5a3a2a), 0, 0.15, -0.3, 0, 0, 0));
    g.position.set(0, -0.35, 0.55); g.rotation.y = 0.25; return { bone: 'chest', obj: g }; },
  // 모래시계: 등에 멘 커다란 모래시계(위아래 유리, 흐르는 모래)
  hourglass: (k) => { const g = new THREE.Group(); const fr = M(k.c || 0xd8a040, { metalness: 0.5, roughness: 0.4 }); const gl = new THREE.MeshStandardMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.45, roughness: 0.05 }); const sand = M(k.c2 || 0xf0d080);
    for(const y of [-0.42, 0.42]) g.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.07, 10), fr, 0, y, 0));
    for(const a of [0, 2.1, 4.2]) g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.84, 5), fr, Math.cos(a) * 0.26, 0, Math.sin(a) * 0.26));
    g.add(mesh(new THREE.ConeGeometry(0.22, 0.38, 10), gl, 0, 0.2, 0, Math.PI)); g.add(mesh(new THREE.ConeGeometry(0.22, 0.38, 10), gl, 0, -0.2, 0));
    const top = mesh(new THREE.ConeGeometry(0.13, 0.16, 10), sand, 0, 0.12, 0, Math.PI); const bot = mesh(new THREE.ConeGeometry(0.18, 0.18, 10), sand, 0, -0.3, 0); g.add(top); g.add(bot); g.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 4), sand, 0, -0.1, 0));
    g.position.set(0, 0.1, -0.5); g.rotation.z = 0.25; if(k.big) g.scale.setScalar(1.45);
    g.userData.efx = t => { const p = (t * 0.25) % 1; top.scale.setScalar(Math.max(0.05, 1 - p)); bot.scale.setScalar(0.3 + p * 0.7); }; return { bone: 'chest', obj: g, glint: true }; },
  // 네메스 두건: 줄무늬 천이 양옆으로 늘어진 왕의 두건
  nemes: (k) => { const g = new THREE.Group(); const a = M(k.c || 0xe8c050, { metalness: 0.3 }), b = M(k.c2 || 0x2a4a9a);
    for(let i = 0; i < 5; i++) g.add(mesh(new THREE.CylinderGeometry(0.66 - i * 0.02, 0.68 - i * 0.02, 0.1, 18, 1, true, -2.4, 4.8), i % 2 ? b : a, 0, 0.75 - i * 0.1, -0.02));
    g.children.forEach(c => c.material.side = THREE.DoubleSide);
    for(const sd of [-1, 1]){ for(let i = 0; i < 4; i++) g.add(mesh(new THREE.BoxGeometry(0.22, 0.12, 0.06), i % 2 ? b : a, sd * 0.6, 0.2 - i * 0.13, 0.2, 0, 0, sd * 0.1)); }
    g.add(mesh(new THREE.ConeGeometry(0.08, 0.26, 6), a, 0, 0.95, 0.5, 0.6, 0, 0)); if(k.big) g.scale.setScalar(1.12); return { bone: 'head', obj: g }; },
  // 얼굴 베일: 눈 아래를 덮는 얇은 천과 이마 장식
  veil: (k) => { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: k.c || 0xd8b8e8, transparent: true, opacity: 0.8, side: THREE.DoubleSide, roughness: 0.8 });
    g.add(mesh(new THREE.CylinderGeometry(0.6, 0.52, 0.26, 18, 1, true, -1.45, 2.9), m, 0, 0.19, 0.02));
    for(let i = 0; i < 7; i++){ const a = -1.2 + i * 0.4; g.add(mesh(new THREE.SphereGeometry(0.025, 5, 4), M(k.c2 || 0xf0e0b0, { metalness: 0.6 }), Math.sin(a) * 0.53, 0.05, Math.cos(a) * 0.53)); }
    if(!k.bare){ g.add(mesh(new THREE.OctahedronGeometry(0.1), glowM(0xffd060), 0, 0.62, 0.55));
      g.add(mesh(new THREE.TorusGeometry(0.62, 0.03, 5, 20), M(0xd8b040, { metalness: 0.6 }), 0, 0.55, 0, Math.PI / 2)); } return { bone: 'head', obj: g }; },
  // 거울 관: 은 머리띠 이마에 둥근 손거울, 양옆 비녀에 흔들리는 유리 방울
  mirrorcrown: (k) => { const g = new THREE.Group(); const sv = M(k.c || 0xe4ecf4, { metalness: 0.85, roughness: 0.2 });
    const glass = new THREE.MeshStandardMaterial({ color: 0xf0f4ff, emissive: k.c2 || 0xbfa8ff, emissiveIntensity: 0.5, metalness: 0.9, roughness: 0.05 });
    g.add(mesh(new THREE.TorusGeometry(0.56, 0.03, 6, 26), sv, 0, 0.74, -0.02, Math.PI / 2 - 0.2, 0, 0));
    const fm = new THREE.Group(); fm.position.set(0, 0.9, 0.56); fm.rotation.x = -0.35; fm.scale.setScalar(0.85); g.add(fm);
    fm.add(mesh(new THREE.TorusGeometry(0.15, 0.03, 6, 20), sv, 0, 0, 0, 0, 0, 0, [1, 1.25, 1])); fm.add(mesh(new THREE.CircleGeometry(0.135, 20), glass, 0, 0, 0.005, 0, 0, 0, [1, 1.25, 1]));
    for(let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2; fm.add(mesh(new THREE.SphereGeometry(0.025, 5, 4), sv, Math.cos(a) * 0.19, Math.sin(a) * 0.23, 0)); }
    fm.add(mesh(new THREE.OctahedronGeometry(0.05), glowM(k.c2 || 0xbfa8ff), 0, 0.27, 0));
    const drops = []; for(const sd of [-1, 1]){ const pin = new THREE.Group(); pin.position.set(sd * 0.54, 0.72, 0.05); pin.scale.setScalar(0.75); g.add(pin);
      pin.add(mesh(new THREE.OctahedronGeometry(0.07), sv, 0, 0, 0, 0, 0, 0, [1, 1.4, 1]));
      const d = new THREE.Group(); pin.add(d); d.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 4), sv, 0, -0.11, 0));
      d.add(mesh(new THREE.OctahedronGeometry(0.055), glass, 0, -0.26, 0, 0, 0, 0, [0.7, 1.5, 0.7])); drops.push(d); }
    g.userData.efx = t => { drops.forEach((d, i) => { d.rotation.z = Math.sin(t * 2.6 + i * 1.7) * 0.25; d.rotation.x = Math.cos(t * 2.1 + i) * 0.15; }); glass.emissiveIntensity = 0.4 + Math.sin(t * 2.4) * 0.2; fm.rotation.y = Math.sin(t * 0.9) * 0.08; };
    return { bone: 'head', obj: g, glint: true }; },
  // 풍뎅이 껍질: 등을 덮는 반짝이는 딱지날개와 뿔
  shell: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x1f5a4a, { metalness: 0.6, roughness: 0.25 }); const gold = M(k.c2 || 0xd8b040, { metalness: 0.7 });
    for(const sd of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.4, 12, 8, 0, Math.PI), m, sd * 0.2, 0, -0.12, 0, sd * 0.2 + Math.PI / 2 * (sd > 0 ? 1 : -1) * 0, 0, [0.6, 1.25, 0.9]));
    g.add(mesh(new THREE.BoxGeometry(0.04, 0.9, 0.05), gold, 0, 0, -0.42)); g.add(mesh(new THREE.ConeGeometry(0.07, 0.45, 6), gold, 0, 0.6, -0.2, -0.5, 0, 0));
    g.position.set(0, 0.1, -0.3); g.rotation.y = Math.PI; return { bone: 'chest', obj: g }; },
  // 삼각 모자: 세 귀퉁이가 말려 올라간 선장 모자와 금테, 깃털
  tricorn: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x1e2a4a); const gold = M(k.c2 || 0xe8c060, { metalness: 0.6, roughness: 0.35 }); m.side = THREE.DoubleSide;
    g.add(mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.26, 14), m, 0, 0.8, -0.02));
    g.add(mesh(new THREE.SphereGeometry(0.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 0.92, -0.02, 0, 0, 0, [1, 0.35, 1]));
    for(let i = 0; i < 3; i++){ const a = i / 3 * Math.PI * 2; const w = new THREE.Group(); w.rotation.y = a; const flap = mesh(new THREE.BoxGeometry(1.0, 0.3, 0.06), m, 0, 0.82, 0.62, -0.55, 0, 0); w.add(flap); w.add(mesh(new THREE.BoxGeometry(1.02, 0.05, 0.08), gold, 0, 0.96, 0.55, -0.55, 0, 0)); g.add(w); }
    g.add(mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.05, 3), m, 0, 0.68, 0.02, 0, Math.PI / 6, 0));
    if(k.plume){ const pl = M(k.plume); g.add(mesh(new THREE.SphereGeometry(0.13, 8, 6), pl, -0.45, 0.98, -0.3, -1.1, 0, 0.5, [0.45, 2.4, 0.7])); }
    g.add(mesh(new THREE.OctahedronGeometry(0.08), glowM(k.c2 || 0xe8c060), 0, 0.9, 0.72));
    if(k.big) g.scale.setScalar(1.12); return { bone: 'head', obj: g }; },
  // 닻: 등에 비스듬히 멘 큰 쇠 닻(고리에 별빛)
  anchor: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x4a5462, { metalness: 0.7, roughness: 0.35 });
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 8), m, 0, 0, 0)); g.add(mesh(new THREE.BoxGeometry(0.52, 0.07, 0.07), m, 0, 0.38, 0));
    g.add(mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 12), m, 0, 0.62, 0));
    g.add(mesh(new THREE.TorusGeometry(0.36, 0.05, 6, 16, Math.PI), m, 0, -0.32, 0, 0, 0, Math.PI));
    for(const sd of [-1, 1]) g.add(mesh(new THREE.ConeGeometry(0.1, 0.2, 4), m, sd * 0.36, -0.3, 0, 0, 0, sd * -0.5));
    const star = mesh(new THREE.OctahedronGeometry(0.08), glowM(k.c2 || 0x9fd8ff), 0, 0.62, 0); g.add(star);
    g.position.set(0.05, 0.05, -0.5); g.rotation.set(0.1, 0, 0.55); if(k.big) g.scale.setScalar(1.5);
    g.userData.efx = t => { star.rotation.y = t * 2; star.scale.setScalar(1 + Math.sin(t * 4) * 0.25); }; return { bone: 'chest', obj: g, glint: true }; },
  // 망원경: 허리에 찬 놋쇠 망원경
  spyglass: (k) => { const g = new THREE.Group(); const b = M(k.c || 0xd8a848, { metalness: 0.75, roughness: 0.3 }); const lea = M(0x5a3a22);
    g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 10), b, 0, 0.15, 0)); g.add(mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.22, 10), lea, 0, -0.08, 0)); g.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 10), b, 0, -0.26, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 10), b, 0, 0.3, 0));
    g.position.set(-0.44, -0.08, 0.1); g.rotation.set(0.2, 0, 0.7); return { bone: 'hips', obj: g }; },
  // 반다나: 머리에 묶은 천과 뒤로 늘어진 매듭
  bandana: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xc8302a); m.side = THREE.DoubleSide;
    g.add(mesh(new THREE.SphereGeometry(0.67, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2.6), m, 0, 0.47, -0.03, -0.1, 0, 0, [1, 0.95, 1.06]));
    g.add(mesh(new THREE.TorusGeometry(0.56, 0.06, 6, 22), m, 0, 0.6, -0.02, Math.PI / 2 - 0.14, 0, 0));
    const dot = M(0xf4ece0); for(let i = 0; i < 6; i++){ const a = -0.9 + i * 0.36; g.add(mesh(new THREE.SphereGeometry(0.035, 5, 4), dot, Math.sin(a) * 0.59, 0.62, Math.cos(a) * 0.6)); }
    g.add(mesh(new THREE.SphereGeometry(0.1, 6, 5), m, 0.12, 0.58, -0.68)); for(const sd of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.11, 0.42, 0.04), m, 0.12 + sd * 0.08, 0.36, -0.72, 0.35, 0, sd * 0.4));
    g.scale.set(0.84, 0.92, 0.84);
    return { bone: 'head', obj: g }; },
  // 안대: 한쪽 눈을 가린 검은 천과 비스듬한 끈
  eyepatch: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x1a1418); m.side = THREE.DoubleSide;
    g.add(mesh(new THREE.TorusGeometry(0.5, 0.025, 5, 24), m, 0, 0.42, 0, Math.PI / 2 - 0.35, 0, 0.3));
    g.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 10), m, 0.2, 0.38, 0.56, Math.PI / 2 - 0.25, 0, 0.3)); return { bone: 'head', obj: g }; },
  // 산호 왕관: 머리 위로 뻗은 분홍 산호 가지
  coral: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xff7a8a, { roughness: 0.5 });
    for(let i = 0; i < 7; i++){ const a = i / 7 * Math.PI * 2; const x = Math.cos(a) * 0.42, z = Math.sin(a) * 0.42; const h = 0.35 + (i % 3) * 0.12; g.add(mesh(new THREE.ConeGeometry(0.06, h, 5), m, x, 0.85 + h / 2, z, Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35));
      if(i % 2 === 0) g.add(mesh(new THREE.ConeGeometry(0.04, 0.2, 4), m, x * 1.25, 0.95 + h * 0.6, z * 1.25, Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9)); }
    g.add(mesh(new THREE.TorusGeometry(0.46, 0.05, 6, 18), M(0xf0e0c8), 0, 0.8, 0, Math.PI / 2)); return { bone: 'head', obj: g }; },
  // 거울 후광: 등 뒤에 떠서 천천히 도는 둥근 거울(은테·보랏빛 유리)
  mirrorhalo: (k) => { const g = new THREE.Group(); const fr = M(k.c || 0xd8e4f0, { metalness: 0.8, roughness: 0.2 });
    const glass = new THREE.MeshStandardMaterial({ color: 0xe8f0ff, emissive: k.c2 || 0xbfa8ff, emissiveIntensity: 0.35, metalness: 0.9, roughness: 0.05, side: THREE.DoubleSide });
    const disk = new THREE.Group(); disk.add(mesh(new THREE.TorusGeometry(0.5, 0.05, 6, 28), fr)); disk.add(mesh(new THREE.CircleGeometry(0.47, 28), glass));
    for(let i = 0; i < 8; i++){ const a = i / 8 * Math.PI * 2; disk.add(mesh(new THREE.OctahedronGeometry(0.06), glowM(k.c2 || 0xbfa8ff), Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0)); }
    g.add(disk); g.position.set(0, 0.45, -0.62); if(k.big) g.scale.setScalar(1.4);
    g.userData.efx = t => { disk.rotation.z = t * 0.5; disk.position.y = Math.sin(t * 1.6) * 0.04; glass.emissiveIntensity = 0.3 + Math.sin(t * 2.2) * 0.15; }; return { bone: 'chest', obj: g, glint: true }; },
  // 리본: 허리 양쪽에서 흩날리는 긴 천 두 줄
  ribbons: (k) => { const g = new THREE.Group(); const a = M(k.c || 0xb89cff), b = M(k.c2 || 0x9fe8ff); a.side = b.side = THREE.DoubleSide; const parts = [];
    for(const sd of [-1, 1]){ const r = new THREE.Group(); r.position.set(sd * 0.36, 0.05, -0.12); for(let i = 0; i < 3; i++){ const seg = mesh(new THREE.PlaneGeometry(0.18 - i * 0.03, 0.22), i % 2 ? b : a, 0, -0.11 - i * 0.2, -i * 0.07, 0.2, 0, 0); r.add(seg); } r.rotation.z = sd * 0.35; g.add(r); parts.push(r); }
    g.userData.efx = t => { parts.forEach((r, i) => { r.rotation.x = 0.35 + Math.sin(t * 2.4 + i * 1.3) * 0.25; }); }; return { bone: 'hips', obj: g, glint: true }; },
  // 왕좌 깃발: 등에 꽂은 긴 깃대와 펄럭이는 잿빛·주홍 깃발, 꼭대기 불씨
  banner: (k) => { const g = new THREE.Group(); const pole = M(0x3a2a22, { roughness: 0.7 }); const gold = M(k.c2 || 0xe0a040, { metalness: 0.6, roughness: 0.3 });
    g.add(mesh(new THREE.CylinderGeometry(0.035, 0.04, 2.1, 6), pole, 0, 0.6, 0)); g.add(mesh(new THREE.BoxGeometry(0.62, 0.05, 0.05), gold, 0.28, 1.5, 0));
    const fm = M(k.c || 0x8a2a22, { roughness: 0.85 }); fm.side = THREE.DoubleSide; const fl = new THREE.Group(); fl.position.set(0.02, 1.5, 0); g.add(fl); const segs = [];
    for(let i = 0; i < 4; i++){ const sg = new THREE.Group(); sg.position.x = i ? 0.15 : 0; const pl = mesh(new THREE.PlaneGeometry(0.15, 0.72 - i * 0.05), i % 2 ? fm : fm, 0.075, -0.36 + i * 0.02, 0); sg.add(pl); if(i === 1) sg.add(mesh(new THREE.CircleGeometry(0.09, 10), gold, 0.075, -0.3, 0.005)); (segs[i - 1] || fl).add(sg); segs.push(sg); }
    const tip = mesh(new THREE.OctahedronGeometry(0.09), glowM(k.c3 || 0xffa040), 0, 1.72, 0); g.add(tip); g.add(mesh(new THREE.ConeGeometry(0.06, 0.16, 6), gold, 0, 1.62, 0));
    g.position.set(-0.18, 0.1, -0.42); g.rotation.set(-0.12, 0, 0.12); if(k.big) g.scale.setScalar(1.3);
    g.userData.efx = t => { segs.forEach((sg, i) => { sg.rotation.y = Math.sin(t * 3 - i * 0.9) * 0.35; }); tip.scale.setScalar(1 + Math.sin(t * 6) * 0.2); tip.rotation.y = t * 2; }; return { bone: 'chest', obj: g, glint: true }; },
  // 재의 왕관: 들쭉날쭉한 검은 쇠 왕관, 뾰족마다 불씨 보석
  ashcrown: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x2a2224, { metalness: 0.7, roughness: 0.35 }); const gem = glowM(k.c2 || 0xff7a2a); const gems = [];
    g.add(mesh(new THREE.CylinderGeometry(0.5, 0.54, 0.16, 16, 1, true), m, 0, 0.84, 0)); g.children[0].material.side = THREE.DoubleSide;
    for(let i = 0; i < 7; i++){ const a = i / 7 * Math.PI * 2; const h = i % 2 ? 0.26 : 0.42; g.add(mesh(new THREE.ConeGeometry(0.09, h, 4), m, Math.sin(a) * 0.5, 0.92 + h / 2, Math.cos(a) * 0.5, Math.cos(a) * 0.15, 0, -Math.sin(a) * 0.15));
      if(i % 2 === 0){ const o = mesh(new THREE.OctahedronGeometry(0.06), gem, Math.sin(a) * 0.53, 0.86, Math.cos(a) * 0.53); g.add(o); gems.push(o); } }
    if(k.big) g.scale.setScalar(1.15); g.userData.efx = t => { gems.forEach((o, i) => o.scale.setScalar(1 + Math.sin(t * 3 + i) * 0.25)); }; return { bone: 'head', obj: g, glint: true }; },
  // 향로: 허리에 매단 쇠사슬 향로, 연기 대신 불씨가 피어올라요
  censer: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x6a5040, { metalness: 0.6, roughness: 0.4 }); const sw = new THREE.Group(); g.add(sw);
    sw.add(mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.34, 4), m, 0, -0.17, 0)); sw.add(mesh(new THREE.SphereGeometry(0.12, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, -0.38, 0, Math.PI));
    sw.add(mesh(new THREE.ConeGeometry(0.12, 0.12, 10), m, 0, -0.3, 0)); const fire = mesh(new THREE.IcosahedronGeometry(0.07, 0), glowM(k.c2 || 0xff8a3a), 0, -0.4, 0); sw.add(fire);
    const sparks = []; for(let i = 0; i < 3; i++){ const sp = mesh(new THREE.OctahedronGeometry(0.03), glowM(k.c2 || 0xffb060), 0, -0.3, 0); sw.add(sp); sparks.push(sp); }
    g.position.set(0.46, 0.12, 0.16); g.scale.setScalar(1.5); g.userData.efx = t => { sw.rotation.z = Math.sin(t * 2.2) * 0.4; fire.scale.setScalar(1 + Math.sin(t * 9) * 0.2); sparks.forEach((sp, i) => { const p = (t * 0.7 + i / 3) % 1; sp.position.set(Math.sin(t + i * 2) * 0.05, -0.32 + p * 0.45, 0); sp.scale.setScalar(1 - p); }); };
    return { bone: 'hips', obj: g, glint: true }; },
  // 불꽃 머리칼: 머리 위로 일렁이며 타오르는 불꽃 다발(안쪽 노랑·바깥 주홍)
  flamehair: (k) => { const g = new THREE.Group(); const fl = [];
    for(let i = 0; i < 7; i++){ const a = i / 7 * Math.PI * 2; const r = i ? 0.3 : 0; const h = i ? 0.45 + (i % 3) * 0.1 : 0.75;
      const f = new THREE.Group(); f.position.set(Math.sin(a) * r, 0.78, Math.cos(a) * r - 0.05); f.rotation.set(Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35);
      f.add(mesh(new THREE.ConeGeometry(0.16, h, 6), glowM(k.c || 0xff6a1a), 0, h / 2, 0)); f.add(mesh(new THREE.ConeGeometry(0.08, h * 0.6, 5), glowM(k.c2 || 0xffd060), 0, h * 0.32, 0.03)); g.add(f); fl.push(f); }
    g.userData.efx = t => { fl.forEach((f, i) => { f.scale.set(1, 0.85 + Math.sin(t * 10 + i * 1.7) * 0.2, 1); f.children[0].rotation.y = t * 3 + i; }); }; return { bone: 'head', obj: g, glint: true }; },
  // 해 원반: 등 뒤에 떠서 도는 금빛 원반과 열두 갈래 햇살
  sundisc: (k) => { const g = new THREE.Group(); const gold = M(k.c || 0xf0c050, { metalness: 0.7, roughness: 0.25, emissive: 0x7a4a10, emissiveIntensity: 0.4 }); const d = new THREE.Group(); g.add(d);
    d.add(mesh(new THREE.TorusGeometry(0.36, 0.05, 6, 24), gold)); d.add(mesh(new THREE.CircleGeometry(0.33, 24), glowM(k.c2 || 0xffe08a)));
    for(let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; const L = i % 2 ? 0.2 : 0.32; d.add(mesh(new THREE.ConeGeometry(0.05, L, 4), gold, Math.cos(a) * (0.42 + L / 2), Math.sin(a) * (0.42 + L / 2), 0, 0, 0, a - Math.PI / 2)); }
    g.position.set(0, 0.5, -0.6); if(k.big) g.scale.setScalar(1.45);
    g.userData.efx = t => { d.rotation.z = t * 0.4; d.position.y = Math.sin(t * 1.5) * 0.04; }; return { bone: 'chest', obj: g, glint: true }; },
  // 햇살 관: 머리를 두른 금테 위로 뻗은 햇살 가시, 이마에 해 보석
  suncrown: (k) => { const g = new THREE.Group(); const gold = M(k.c || 0xf0c050, { metalness: 0.5, roughness: 0.3, emissive: 0x8a5a10, emissiveIntensity: 0.6 });
    g.add(mesh(new THREE.TorusGeometry(0.6, 0.04, 6, 26), gold, 0, 0.72, 0, Math.PI / 2 - 0.15, 0, 0));
    for(let i = 0; i < 9; i++){ const a = -1.3 + i * (2.6 / 8); const L = i % 2 ? 0.22 : 0.34; g.add(mesh(new THREE.ConeGeometry(0.045, L, 4), gold, Math.sin(a) * 0.6, 0.8 + L / 2, Math.cos(a) * 0.6 - 0.04, Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3)); }
    const gem = mesh(new THREE.OctahedronGeometry(0.08), glowM(k.c2 || 0xffd060), 0, 0.82, 0.62); g.add(gem);
    g.userData.efx = t => { gem.rotation.y = t * 2; gem.scale.setScalar(1 + Math.sin(t * 3) * 0.2); }; return { bone: 'head', obj: g, glint: true }; },
  // 해와 달 후광: 한쪽은 금빛 해, 한쪽은 검푸른 초승달인 큰 고리
  sunmoon: (k) => { const g = new THREE.Group(); const r = new THREE.Group(); g.add(r);
    r.add(mesh(new THREE.TorusGeometry(0.62, 0.06, 6, 28, Math.PI), M(0xf0c050, { metalness: 0.7, roughness: 0.25, emissive: 0x7a4a10, emissiveIntensity: 0.5 })));
    r.add(mesh(new THREE.TorusGeometry(0.62, 0.06, 6, 28, Math.PI), M(0x2a2a5a, { metalness: 0.6, roughness: 0.3, emissive: 0x3a3aa0, emissiveIntensity: 0.5 }), 0, 0, 0, 0, 0, Math.PI));
    const sun = mesh(new THREE.IcosahedronGeometry(0.16, 1), glowM(0xffd060), 0.62, 0, 0); const moon = mesh(new THREE.TorusGeometry(0.13, 0.05, 6, 14, Math.PI * 1.3), glowM(0x9ab0ff), -0.62, 0, 0); r.add(sun); r.add(moon);
    g.position.set(0, 0.5, -0.62); if(k.big) g.scale.setScalar(1.5);
    g.userData.efx = t => { r.rotation.z = t * 0.35; sun.scale.setScalar(1 + Math.sin(t * 3) * 0.15); }; return { bone: 'chest', obj: g, glint: true }; },
  // 동그란 안경: 금테 두 알과 코받침
  glasses: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xd8b060, { metalness: 0.7, roughness: 0.3 }); const gl = new THREE.MeshStandardMaterial({ color: 0xdff0ff, transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.2 });
    if(k.half){ for(const sd of [-1, 1]){ g.add(mesh(new THREE.BoxGeometry(0.2, 0.02, 0.02), m, sd * 0.15, 0.39, 0.6)); g.add(mesh(new THREE.BoxGeometry(0.2, 0.02, 0.02), m, sd * 0.15, 0.3, 0.6)); g.add(mesh(new THREE.BoxGeometry(0.02, 0.1, 0.02), m, sd * 0.25, 0.345, 0.6)); g.add(mesh(new THREE.PlaneGeometry(0.19, 0.08), gl, sd * 0.15, 0.345, 0.602)); g.add(mesh(new THREE.BoxGeometry(0.02, 0.02, 0.42), m, sd * 0.27, 0.39, 0.39, 0, sd * 0.3, 0)); }
      g.add(mesh(new THREE.BoxGeometry(0.1, 0.02, 0.02), m, 0, 0.37, 0.61)); const ch = mesh(new THREE.TorusGeometry(0.42, 0.006, 3, 20, Math.PI), M(0xd8b060), 0, 0.12, 0.3); ch.rotation.x = 0.4; ch.rotation.z = Math.PI; g.add(ch); return { bone: 'head', obj: g }; }
    for(const sd of [-1, 1]){ g.add(mesh(new THREE.TorusGeometry(0.11, 0.018, 5, 16), m, sd * 0.16, 0.42, 0.58)); g.add(mesh(new THREE.CircleGeometry(0.1, 14), gl, sd * 0.16, 0.42, 0.585)); g.add(mesh(new THREE.BoxGeometry(0.02, 0.02, 0.4), m, sd * 0.28, 0.43, 0.38, 0, sd * 0.35, 0)); }
    g.add(mesh(new THREE.TorusGeometry(0.04, 0.015, 4, 8, Math.PI), m, 0, 0.44, 0.6)); return { bone: 'head', obj: g }; },
  // 달 모자: 넓은 챙의 밤색 모자, 챙 끝에 초승달 장식과 작은 별
  moonhat: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x1e2a5a, { roughness: 0.8 }); const gd = M(k.c2 || 0xf4e4a0, { metalness: 0.5, roughness: 0.35, emissive: 0x6a5a20, emissiveIntensity: 0.5 });
    g.add(mesh(new THREE.CylinderGeometry(1.0, 1.05, 0.06, 20), m, 0, 0.72, -0.02)); const crown = mesh(new THREE.CylinderGeometry(0.42, 0.6, 0.55, 16), m, 0, 0.98, -0.06); crown.rotation.x = -0.12; g.add(crown);
    const tip = mesh(new THREE.ConeGeometry(0.32, 0.55, 12), m, 0.06, 1.42, -0.18, -0.5, 0, -0.3); g.add(tip); g.add(mesh(new THREE.TorusGeometry(0.6, 0.04, 5, 20), gd, 0, 0.76, -0.04, Math.PI / 2, 0, 0));
    const moon = new THREE.Group(); moon.add(mesh(new THREE.TorusGeometry(0.13, 0.045, 6, 14, Math.PI * 1.3), gd)); moon.position.set(0.35, 0.95, 0.42); moon.rotation.z = 0.6; g.add(moon); const star = mesh(new THREE.OctahedronGeometry(0.07, 0), glowM(0xfff0a0), 0.1, 1.68, -0.32); g.add(star);
    return { bone: 'head', obj: g }; },
  // 별 그물: 등에 둘러멘 그물 자루, 안에서 작은 별들이 반짝여요
  starnet: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x9ab8d8, { roughness: 0.9 }); m.wireframe = true; const sack = mesh(new THREE.SphereGeometry(0.34, 8, 6), m, 0, -0.05, 0); sack.scale.set(1, 1.2, 0.8); g.add(sack);
    const stars = []; for(let i = 0; i < 5; i++){ const st = mesh(new THREE.OctahedronGeometry(0.07, 0), glowM(k.c2 || 0xfff0a0), (Math.random() - 0.5) * 0.35, -0.05 + (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.2); g.add(st); stars.push(st); }
    g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 5), M(0x6a4a2a), 0.12, 0.25, 0.05, 0, 0, -0.4)); g.position.set(0.3, 0.12, -0.46); g.rotation.z = -0.25; g.scale.setScalar(1.2);
    g.userData.efx = t => { stars.forEach((s, i) => { s.rotation.y = t * 2 + i; s.scale.setScalar(0.8 + Math.sin(t * 3 + i * 1.7) * 0.3); }); }; return { bone: 'chest', obj: g, glint: true }; },
  // 지느러미 볏: 머리 위 물고기 지느러미(작게 옵션)
  finhead: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x3a7a9a, { roughness: 0.5 }); m.side = THREE.DoubleSide; const m2 = M(k.c2 || 0x9fe0ff, { emissive: k.c2 || 0x9fe0ff, emissiveIntensity: 0.3 }); m2.side = THREE.DoubleSide;
    const sh = new THREE.Shape(); sh.moveTo(-0.45, 0); sh.quadraticCurveTo(-0.3, 0.7, 0.35, 0.62); sh.quadraticCurveTo(0.2, 0.3, 0.45, 0); sh.lineTo(-0.45, 0); const fin = mesh(new THREE.ShapeGeometry(sh), m, 0, 0.92, -0.05, 0, Math.PI / 2, 0); g.add(fin);
    for(let i = 0; i < 4; i++){ g.add(mesh(new THREE.BoxGeometry(0.02, 0.4 - i * 0.06, 0.02), m2, 0.01, 1.1, -0.3 + i * 0.2, (i - 1.5) * 0.25, 0, 0)); }
    for(const sd of [-1, 1]){ const side = mesh(new THREE.ShapeGeometry(sh), m, sd * 0.58, 0.35, -0.1, 0, sd * Math.PI / 2 + sd * 0.4, sd * 0.2); side.scale.setScalar(0.45); g.add(side); }
    if(k.small) g.scale.setScalar(0.8); if(k.big){ g.scale.setScalar(1.3); g.position.y = -0.12; } return { bone: 'head', obj: g }; },
  // 해파리 갓: 머리를 덮는 반투명 해파리 종, 늘어진 촉수가 흔들려요
  jellybell: (k) => { const g = new THREE.Group(); const bm = new THREE.MeshStandardMaterial({ color: k.c || 0xd8a8ff, emissive: k.c || 0xd8a8ff, emissiveIntensity: 0.35, transparent: true, opacity: 0.6, roughness: 0.2, side: THREE.DoubleSide });
    const bell = mesh(new THREE.SphereGeometry(0.78, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), bm, 0, 0.55, -0.02); bell.scale.y = 0.85; g.add(bell); g.add(mesh(new THREE.TorusGeometry(0.66, 0.05, 6, 24), glowM(k.c2 || 0x9fe0ff), 0, 0.55, -0.02, Math.PI / 2, 0, 0));
    const tents = []; for(let i = 0; i < 8; i++){ const a = i / 8 * Math.PI * 2; const t = new THREE.Group(); t.position.set(Math.cos(a) * 0.62, 0.52, Math.sin(a) * 0.62 - 0.02); const seg = mesh(new THREE.CylinderGeometry(0.035, 0.012, 0.75, 5), bm, 0, -0.38, 0); t.add(seg); t.userData.ph = i; g.add(t); tents.push(t); }
    if(k.big) g.scale.setScalar(1.3); g.userData.efx = t => { tents.forEach(x => { x.rotation.x = Math.sin(t * 2 + x.userData.ph) * 0.3; x.rotation.z = Math.cos(t * 1.7 + x.userData.ph) * 0.25; }); bell.scale.y = 0.85 + Math.sin(t * 2) * 0.05; }; return { bone: 'head', obj: g, glint: true }; },
  // 베레모: 납작하게 기운 화가 모자와 꼭지, 물감 얼룩
  beret: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xd84a5a, { roughness: 0.9 });
    const b = mesh(new THREE.CylinderGeometry(0.8, 0.66, 0.3, 20), m, 0.08, 0.84, -0.06, 0.05, 0, -0.2); g.add(b); const top = mesh(new THREE.SphereGeometry(0.78, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.32), m, 0.1, 0.8, -0.06, 0.05, 0, -0.2); top.scale.y = 0.75; g.add(top);
    g.add(mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.14, 6), M(k.c2 || 0x3a3a48), 0.0, 1.12, -0.06, 0, 0, -0.2)); for(const [x, z, c] of [[0.38, 0.3, 0xffd040], [-0.25, 0.45, 0x4a8aff]]) g.add(mesh(new THREE.SphereGeometry(0.07, 8, 6), M(c, { roughness: 0.3 }), x, 0.92, z, 0, 0, 0, [1.4, 0.4, 1.2]));
    return { bone: 'head', obj: g }; },
  // 팔레트: 등에 비스듬히 멘 큰 나무 팔레트와 물감 방울, 꽂힌 붓(크게 옵션)
  palette: (k) => { const g = new THREE.Group(); const wood = M(k.c || 0xe8d0a8, { roughness: 0.7 });
    const sh = new THREE.Shape(); sh.absellipse(0, 0, 0.5, 0.38, 0, Math.PI * 2); const hole = new THREE.Path(); hole.absellipse(-0.25, -0.12, 0.08, 0.08, 0, Math.PI * 2); sh.holes.push(hole);
    const pl = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }), wood); pl.castShadow = true; g.add(pl);
    const cols = [0xff5a5a, 0xffd040, 0x4a8aff, 0x4ad870, 0xb87aff, 0xffffff]; cols.forEach((c, i) => { const a = -0.6 + i * 0.5; g.add(mesh(new THREE.SphereGeometry(0.07, 8, 6), M(c, { roughness: 0.25, emissive: c, emissiveIntensity: 0.2 }), Math.cos(a) * 0.33, Math.sin(a) * 0.24 + 0.04, 0.06, 0, 0, 0, [1.2, 1, 0.5])); });
    const brush = new THREE.Group(); brush.add(mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.7, 6), M(0x6a4a2a))); brush.add(mesh(new THREE.ConeGeometry(0.05, 0.14, 6), M(0xff5a5a), 0, 0.42, 0)); brush.position.set(0.2, 0.2, 0.1); brush.rotation.z = -0.8; g.add(brush);
    g.position.set(0.05, 0.15, -0.5); g.rotation.set(0.1, Math.PI, 0.5); if(k.big) g.scale.setScalar(1.35); return { bone: 'chest', obj: g }; },
  // 물감 양동이 투구: 머리에 뒤집어쓴 양동이와 흘러내리는 물감(작게 옵션)
  bucket: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x8a8a96, { metalness: 0.5, roughness: 0.4 }); const pm = M(k.c2 || 0xff5a5a, { roughness: 0.2, emissive: k.c2 || 0xff5a5a, emissiveIntensity: 0.15 });
    g.add(mesh(new THREE.CylinderGeometry(0.55, 0.68, 0.62, 16), m, 0, 0.72, -0.02)); g.add(mesh(new THREE.TorusGeometry(0.69, 0.04, 5, 20), m, 0, 0.42, -0.02, Math.PI / 2));
    g.add(mesh(new THREE.CylinderGeometry(0.57, 0.57, 0.05, 16), pm, 0, 1.03, -0.02)); for(let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2 + 0.3; const L = 0.2 + (i % 3) * 0.12; g.add(mesh(new THREE.CylinderGeometry(0.05, 0.06, L, 6), pm, Math.cos(a) * 0.6, 1.0 - L / 2, Math.sin(a) * 0.6 - 0.02)); g.add(mesh(new THREE.SphereGeometry(0.065, 6, 5), pm, Math.cos(a) * 0.6, 1.0 - L, Math.sin(a) * 0.6 - 0.02)); }
    const handle = mesh(new THREE.TorusGeometry(0.5, 0.025, 4, 16, Math.PI), m, 0, 1.0, -0.02, 0, 0, 0); handle.rotation.y = 0.4; g.add(handle);
    if(k.small) g.scale.setScalar(0.85); return { bone: 'head', obj: g }; },
  // 도토리 모자: 비늘 무늬 깍정이 모자와 꼭지, 옆에 꽂은 잎
  acornhat: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x9a6a3a, { roughness: 0.95 }); const m2 = M(k.c2 || 0x6a4a2a);
    const cap = mesh(new THREE.SphereGeometry(0.7, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), m, 0, 0.5, -0.04); cap.scale.set(1, 0.85, 1); g.add(cap);
    g.add(mesh(new THREE.TorusGeometry(0.66, 0.07, 6, 20), m2, 0, 0.55, -0.04, Math.PI / 2));
    const m3 = M(k.c3 || 0xd8a862, { roughness: 0.8, emissive: 0x2a1806 }); const scG = new THREE.SphereGeometry(0.1, 6, 4); scG.scale(1, 0.55, 0.45);
    for(let r = 0; r < 3; r++){ const n = 12 - r * 3, ph = Math.PI * (0.1 + r * 0.11), rr = 0.7 * Math.sin(ph) * 1.02, y = 0.5 + 0.7 * Math.cos(ph) * 0.85 + 0.02; for(let i = 0; i < n; i++){ const a = i / n * Math.PI * 2 + r * 0.3; const sc = mesh(scG, i % 2 ? m3 : m2, Math.cos(a) * rr, y, Math.sin(a) * rr - 0.04, 0, -a + Math.PI / 2, 0); sc.rotateX(-ph * 0.9); g.add(sc); } }
    g.add(mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.24, 6), m2, 0.04, 1.12, -0.04, 0, 0, -0.3));
    const lf = mesh(new THREE.SphereGeometry(0.14, 8, 6), M(0x6ab04a), 0.42, 0.92, 0.0, 0, 0, -0.9, [0.4, 1.6, 0.25]); g.add(lf); g.add(mesh(new THREE.SphereGeometry(0.11, 8, 6), M(0x8ac85a), 0.5, 0.8, -0.12, 0.3, 0, -1.3, [0.4, 1.4, 0.25]));
    return { bone: 'head', obj: g }; },
  // 열매 바구니: 등에 멘 엮은 바구니와 넘치는 열매·잎
  fruitbasket: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xb08a50, { roughness: 0.95 });
    const bk = mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.5, 12, 1, true), m); bk.material.side = THREE.DoubleSide; g.add(bk); g.add(mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 12), m, 0, -0.25, 0));
    for(let i = 0; i < 3; i++) g.add(mesh(new THREE.TorusGeometry(0.31 - i * 0.03, 0.025, 4, 16), M(0x8a6a3a), 0, 0.18 - i * 0.18, 0, Math.PI / 2));
    const fc = [0xff6a3a, 0xffa040, 0xd84a5a, 0xffc040]; for(let i = 0; i < 6; i++){ const a = i * 1.05; g.add(mesh(new THREE.SphereGeometry(0.11, 8, 6), M(fc[i % 4], { roughness: 0.3, emissive: fc[i % 4], emissiveIntensity: 0.2 }), Math.cos(a) * 0.17, 0.3 + (i % 2) * 0.06, Math.sin(a) * 0.17)); }
    for(let i = 0; i < 3; i++){ const a = i * 2.1; g.add(mesh(new THREE.SphereGeometry(0.1, 6, 5), M(0x5aa04a), Math.cos(a) * 0.22, 0.42, Math.sin(a) * 0.22, 0, a, 0.5, [0.5, 1.4, 0.3])); }
    g.position.set(0, 0.2, -0.5); g.rotation.set(0.15, 0, 0); return { bone: 'chest', obj: g }; },
  // 잎 망토: 어깨를 덮는 커다란 잎사귀 겹(크게 옵션)
  leafcape: (k) => { const g = new THREE.Group(); const cs = [k.c || 0x5aa04a, 0x4a8a3a, 0x7ab85a];
    for(let i = 0; i < 7; i++){ const a = -1.5 + i * 0.5; const lf = mesh(new THREE.SphereGeometry(0.2, 8, 6), M(cs[i % 3], { roughness: 0.7 }), Math.sin(a) * 0.42, 0.28 - Math.abs(a) * 0.05, Math.cos(a) * -0.32 - 0.05, -0.4, a, 0, [0.9, 0.25, 1.6]); g.add(lf); }
    for(let i = 0; i < 4; i++){ const a = -0.9 + i * 0.6; g.add(mesh(new THREE.SphereGeometry(0.18, 8, 6), M(cs[(i + 1) % 3]), Math.sin(a) * 0.3, -0.1, -0.42, -0.2, a, 0, [0.7, 1.7, 0.2])); }
    if(k.big) g.scale.setScalar(1.25); return { bone: 'chest', obj: g }; },
  // 버섯 갓: 점박이 커다란 버섯 갓 모자(작게 옵션)
  mushcap: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xc84a5a, { roughness: 0.6 }); const dm = M(k.c2 || 0xfff0e0, { roughness: 0.5 });
    const cap = mesh(new THREE.SphereGeometry(0.85, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), m, 0, 0.62, -0.03); cap.scale.set(1, 0.62, 1); g.add(cap);
    g.add(mesh(new THREE.CylinderGeometry(0.84, 0.8, 0.06, 18), M(0xf4e8d0), 0, 0.6, -0.03));
    for(let i = 0; i < 8; i++){ const a = i / 8 * Math.PI * 2; const rr = i % 2 ? 0.55 : 0.32; const y = 0.62 + Math.sqrt(Math.max(0, 1 - (rr / 0.85) ** 2)) * 0.53; g.add(mesh(new THREE.SphereGeometry(0.09, 7, 5), dm, Math.cos(a) * rr, y, Math.sin(a) * rr - 0.03, 0, 0, 0, [1, 0.4, 1])); }
    g.add(mesh(new THREE.SphereGeometry(0.1, 7, 5), dm, 0, 1.15, -0.03, 0, 0, 0, [1, 0.4, 1]));
    if(k.small) g.scale.setScalar(0.85); return { bone: 'head', obj: g }; },
  // 뿌리 왕관: 위로 거꾸로 뻗은 뿌리 가지와 매달린 빛나는 열매(크게 옵션)
  rootcrown: (k) => { const g = new THREE.Group(); const bark = M(0x5a3a26, { roughness: 0.95 }); const lf = M(0x5aa04a);
    g.add(mesh(new THREE.TorusGeometry(0.62, 0.1, 6, 18), bark, 0, 0.8, -0.03, Math.PI / 2));
    for(let i = 0; i < 7; i++){ const a = i / 7 * Math.PI * 2; const h = 0.55 + (i % 3) * 0.2; const r = mesh(new THREE.ConeGeometry(0.07, h, 5), bark, Math.cos(a) * 0.62, 0.8 + h / 2, Math.sin(a) * 0.62 - 0.03, Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); g.add(r);
      if(i % 2 === 0) g.add(mesh(new THREE.SphereGeometry(0.1, 7, 5), lf, Math.cos(a) * 0.75, 0.95 + h * 0.6, Math.sin(a) * 0.75 - 0.03, 0, a, 0, [0.5, 1.2, 0.3])); }
    const frs = []; for(let i = 0; i < 3; i++){ const a = i * 2.1 + 0.5; const f = mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshStandardMaterial({ color: 0xff8a3a, emissive: 0xff6a1a, emissiveIntensity: 0.8, roughness: 0.3 }), Math.cos(a) * 0.66, 0.62, Math.sin(a) * 0.66 - 0.03); g.add(f); frs.push(f); }
    if(k.big) g.scale.setScalar(1.15); g.userData.efx = t => { frs.forEach((f, i) => { f.position.y = 0.62 + Math.sin(t * 1.6 + i * 2) * 0.05; }); }; return { bone: 'head', obj: g, glint: true }; },
  // 프리즘 왕관: 머리 위를 도는 일곱 빛 프리즘 결정
  prismcrown: (k) => { const g = new THREE.Group(); const cols = [0xff5a5a, 0xff9a40, 0xffd040, 0x4ad870, 0x4a8aff, 0x6a5aff, 0xb87aff]; const ring = new THREE.Group(); ring.position.y = 1.15; g.add(ring);
    cols.forEach((c, i) => { const a = i / cols.length * Math.PI * 2; const p = mesh(new THREE.OctahedronGeometry(0.13, 0), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.6, roughness: 0.15, transparent: true, opacity: 0.9 }), Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62); p.scale.y = 1.6; ring.add(p); });
    g.add(mesh(new THREE.TorusGeometry(0.6, 0.05, 5, 24), M(0xe8c060, { metalness: 0.7, roughness: 0.3 }), 0, 0.85, -0.02, Math.PI / 2));
    if(k.big) g.scale.setScalar(1.2); g.userData.efx = t => { ring.rotation.y = t * 0.8; ring.children.forEach((p, i) => { p.position.y = Math.sin(t * 2 + i) * 0.08; p.rotation.y = t * 2; }); }; return { bone: 'head', obj: g, glint: true }; },
  // 비행 모자: 귀덮개 달린 가죽 모자와 턱끈, 이마의 날개 휘장
  windcap: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x8a5a3a, { roughness: 0.85 }); const m2 = M(k.c2 || 0xffc8a0); const gd = M(0xe8c060, { metalness: 0.6, roughness: 0.3 });
    const cap = mesh(new THREE.SphereGeometry(0.66, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), m, 0, 0.5, -0.06); cap.scale.set(1, 0.9, 1.05); g.add(cap); const fea = mesh(new THREE.SphereGeometry(0.1, 8, 6), M(0xffffff), -0.45, 0.95, -0.25, -0.5, 0, 0.6, [0.35, 2.4, 0.6]); g.add(fea); const fea2 = mesh(new THREE.SphereGeometry(0.08, 8, 6), M(k.c2 || 0xffc8a0), -0.38, 0.9, -0.3, -0.5, 0, 0.4, [0.3, 1.8, 0.5]); g.add(fea2);
    for(const sd of [-1, 1]){ const flap = mesh(new THREE.BoxGeometry(0.1, 0.36, 0.3), m, sd * 0.6, 0.22, 0.02, 0, 0, sd * 0.18); g.add(flap); g.add(mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 10), m2, sd * 0.67, 0.28, 0.02, 0, 0, Math.PI / 2)); }
    g.add(mesh(new THREE.TorusGeometry(0.62, 0.05, 5, 22, Math.PI), m2, 0, 0.47, 0.05, 0, 0, 0)); 
    const badge = new THREE.Group(); badge.add(mesh(new THREE.OctahedronGeometry(0.07, 0), gd)); for(const sd of [-1, 1]) badge.add(mesh(new THREE.BoxGeometry(0.22, 0.04, 0.02), gd, sd * 0.13, 0.02, 0, 0, 0, sd * -0.25)); badge.position.set(0, 0.72, 0.5); badge.rotation.x = -0.5; g.add(badge);
    return { bone: 'head', obj: g }; },
  // 연: 등 뒤 하늘에 떠 있는 마름모 연과 나풀대는 꼬리 리본(작게 옵션)
  kite: (k) => { const g = new THREE.Group(); const a = M(k.c || 0xff7aa8, { roughness: 0.6 }); a.side = THREE.DoubleSide; const b = M(k.c2 || 0x7ad8ff, { roughness: 0.6 }); b.side = THREE.DoubleSide; const stick = M(0x8a6a4a);
    const kite = new THREE.Group(); const tri = (x1, y1, x2, y2, m) => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(x1, y1); sh.lineTo(x2, y2); sh.lineTo(0, 0); return new THREE.Mesh(new THREE.ShapeGeometry(sh), m); };
    kite.add(tri(0, 0.55, -0.38, 0, a)); kite.add(tri(0, 0.55, 0.38, 0, b)); kite.add(tri(-0.38, 0, 0, -0.75, b)); kite.add(tri(0.38, 0, 0, -0.75, a));
    kite.add(mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.3, 4), stick, 0, -0.1, 0.01)); kite.add(mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.76, 4), stick, 0, 0, 0.01, 0, 0, Math.PI / 2));
    const tail = []; for(let i = 0; i < 4; i++){ const bow = new THREE.Group(); bow.add(mesh(new THREE.ConeGeometry(0.06, 0.12, 3), i % 2 ? a : b, -0.05, 0, 0, 0, 0, Math.PI / 2)); bow.add(mesh(new THREE.ConeGeometry(0.06, 0.12, 3), i % 2 ? a : b, 0.05, 0, 0, 0, 0, -Math.PI / 2)); bow.position.set(0, -0.85 - i * 0.18, 0); kite.add(bow); tail.push(bow); }
    kite.position.set(0.72, 1.45, -0.4); kite.rotation.set(-0.2, -0.35, -0.35); kite.scale.setScalar(1.15); g.add(kite);
    const strM = new THREE.LineBasicMaterial({ color: 0xfff8f0, transparent: true, opacity: 0.8 }); const str = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0.7, 0.85, -0.4), new THREE.Vector3(0.3, -0.2, -0.2)]), strM); g.add(str);
    g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 8), M(0xc89a5a), 0.3, -0.2, -0.2, 0, 0, Math.PI / 2));
    if(k.small){ g.scale.setScalar(0.75); }
    g.userData.efx = t => { kite.position.y = 1.45 + Math.sin(t * 1.3) * 0.08; kite.rotation.z = -0.35 + Math.sin(t * 0.9) * 0.15; tail.forEach((x, i) => { x.position.x = Math.sin(t * 3 + i * 0.8) * 0.06 * (i + 1); }); };
    return { bone: 'chest', obj: g, glint: true }; },
  // 번개 구름: 머리 위 뭉게구름과 아래로 번쩍이는 번개(작게·크게 옵션)
  stormcloud: (k) => { const g = new THREE.Group(); const cm = M(k.c || 0xe8ecf4, { roughness: 0.9 }); const bolt = glowM(k.c2 || 0xffe060);
    for(const [x, y, z, r] of [[0, 1.15, 0, 0.32], [0.3, 1.08, 0.05, 0.24], [-0.3, 1.08, -0.02, 0.26], [0.1, 1.3, -0.08, 0.22], [-0.12, 1.05, 0.22, 0.2]]) g.add(mesh(new THREE.IcosahedronGeometry(r, 0), cm, x, y, z));
    const bl = new THREE.Group(); const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.12, -0.18); sh.lineTo(0.04, -0.18); sh.lineTo(0.14, -0.4); sh.lineTo(-0.04, -0.14); sh.lineTo(0.04, -0.14); sh.lineTo(-0.04, 0); const bm = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }), bolt); bl.add(bm); bl.position.set(0.32, 0.92, 0.12); g.add(bl);
    if(k.small) g.scale.setScalar(0.8); if(k.big) g.scale.setScalar(1.25);
    g.userData.efx = t => { const f = Math.sin(t * 7) > 0.6 || Math.sin(t * 2.3) > 0.95; bl.visible = f; g.position.y = Math.sin(t * 1.5) * 0.04; };
    return { bone: 'head', obj: g, glint: true }; },
  // 고글: 이마 위로 올린 두 렌즈와 머리끈
  goggles: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x8a6a3a, { metalness: 0.5, roughness: 0.4 }); const strap = M(0x3a2a22);
    const st = mesh(new THREE.TorusGeometry(0.6, 0.07, 6, 24), strap, 0, 0.62, -0.04, Math.PI / 2 - 0.3, 0, 0); g.add(st);
    for(const sd of [-1, 1]){ const L = new THREE.Group(); L.position.set(sd * 0.19, 0.78, 0.5); L.rotation.x = -0.65; L.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 12), m, 0, 0, 0, Math.PI / 2, 0, 0)); L.add(mesh(new THREE.CircleGeometry(0.11, 12), glowM(k.c2 || 0x9fe0ff), 0, 0, 0.065)); g.add(L); }
    g.add(mesh(new THREE.BoxGeometry(0.12, 0.05, 0.05), m, 0, 0.8, 0.55, -0.65, 0, 0)); return { bone: 'head', obj: g }; },
  // 등 톱니: 서로 반대로 도는 큰·작은 톱니바퀴
  gearpack: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xc89040, { metalness: 0.7, roughness: 0.35 }); const m2 = M(k.c2 || 0x8a6a4a, { metalness: 0.5, roughness: 0.5 });
    const cog = (r, n, mat) => { const c = new THREE.Group(); c.add(mesh(new THREE.CylinderGeometry(r, r, 0.08, 16), mat, 0, 0, 0, Math.PI / 2, 0, 0)); for(let i = 0; i < n; i++){ const a = i / n * Math.PI * 2; c.add(mesh(new THREE.BoxGeometry(0.09, r * 0.35, 0.08), mat, Math.cos(a) * r * 1.08, Math.sin(a) * r * 1.08, 0, 0, 0, a - Math.PI / 2)); } c.add(mesh(new THREE.CylinderGeometry(r * 0.25, r * 0.25, 0.14, 8), m2, 0, 0, 0, Math.PI / 2, 0, 0)); return c; };
    const a = cog(0.34, 10, m), b = cog(0.2, 7, m2); a.position.set(-0.08, 0.05, 0); b.position.set(0.32, 0.3, 0.02); g.add(a, b); g.position.set(0, 0.05, -0.48); if(k.big) g.scale.setScalar(1.4);
    g.userData.efx = t => { a.rotation.z = t * 0.9; b.rotation.z = -t * 0.9 * 1.7 + 0.2; }; return { bone: 'chest', obj: g, glint: true }; },
  // 태엽 열쇠: 등에 꽂혀 천천히 도는 금빛 열쇠
  keywind: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xd8b060, { metalness: 0.75, roughness: 0.3 }); const rot = new THREE.Group(); g.add(rot);
    rot.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 6), m, 0, 0, -0.25, Math.PI / 2, 0, 0)); for(const sd of [-1, 1]){ rot.add(mesh(new THREE.TorusGeometry(0.17, 0.05, 6, 14), m, sd * 0.2, 0, -0.52)); }
    g.position.set(0, 0.1, -0.35); g.userData.efx = t => { rot.rotation.z = t * 1.6; }; return { bone: 'chest', obj: g, glint: true }; },
  // 시계 문자판: 머리 뒤에 뜬 문자판, 바늘이 돌아요
  clockface: (k) => { const g = new THREE.Group(); const face = M(k.c || 0xf4ecd8, { roughness: 0.5 }); face.side = THREE.DoubleSide; const dk = M(k.c2 || 0x3a3a5a, { metalness: 0.4 }); const gold = M(0xd8b060, { metalness: 0.7, roughness: 0.3 });
    g.add(mesh(new THREE.CircleGeometry(0.55, 32), face)); g.add(mesh(new THREE.TorusGeometry(0.57, 0.05, 6, 32), gold));
    for(let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; g.add(mesh(new THREE.BoxGeometry(i % 3 ? 0.03 : 0.06, i % 3 ? 0.08 : 0.14, 0.02), dk, Math.sin(a) * 0.45, Math.cos(a) * 0.45, 0.01, 0, 0, -a)); }
    const hh = new THREE.Group(), mh = new THREE.Group(); hh.add(mesh(new THREE.BoxGeometry(0.05, 0.26, 0.02), dk, 0, 0.12, 0.02)); mh.add(mesh(new THREE.BoxGeometry(0.035, 0.4, 0.02), dk, 0, 0.19, 0.03)); g.add(hh, mh); g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 8), gold, 0, 0, 0.04, Math.PI / 2, 0, 0));
    g.position.set(0, 0.62, -0.62); if(k.big) g.scale.setScalar(1.35); g.userData.efx = t => { mh.rotation.z = -t * 1.2; hh.rotation.z = -t * 0.1; }; return { bone: 'head', obj: g, glint: true }; },
  // 학자 모자: 머리를 덮는 둥근 모자 위 네모 판, 금빛 술
  scholarcap: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x2a3a6a, { roughness: 0.8 }); const t = M(k.c2 || 0xe8b840, { metalness: 0.5, roughness: 0.4 });
    const dome = mesh(new THREE.SphereGeometry(0.66, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), m, 0, 0.6, -0.04); dome.scale.set(1, 0.58, 1.02); g.add(dome); g.add(mesh(new THREE.CylinderGeometry(0.67, 0.67, 0.12, 16), m, 0, 0.62, -0.04));
    const board = mesh(new THREE.BoxGeometry(1.2, 0.06, 1.2), m, 0, 1.0, -0.04, 0, Math.PI / 4, 0); g.add(board); g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 8), t, 0, 1.05, -0.04));
    const cord = mesh(new THREE.BoxGeometry(0.02, 0.02, 0.6), t, 0.2, 1.04, 0.18, 0, -Math.PI / 4, 0); g.add(cord); const tas = mesh(new THREE.ConeGeometry(0.06, 0.3, 6), t, 0.42, 0.87, 0.38); tas.rotation.x = Math.PI; g.add(tas); return { bone: 'head', obj: g }; },
  // 떠도는 책: 몸 둘레를 천천히 도는 펼친 책들, 책장이 팔락여요
  bookorbit: (k) => { const piv = new THREE.Group(); piv.position.y = k.y || 1.3; const n = k.n || 3; const books = []; const cols = k.cols || [0x8a3a3a, 0x3a5a8a, 0x4a7a4a, 0x8a6a2a];
    for(let i = 0; i < n; i++){ const a = i / n * Math.PI * 2; const b = new THREE.Group(); b.position.set(Math.cos(a) * (k.r || 0.75), 0, Math.sin(a) * (k.r || 0.75));
      const cv = M(cols[i % cols.length]); const pg = M(0xf6eedc); for(const sd of [-1, 1]){ const h = new THREE.Group(); h.rotation.z = sd * 0.35; h.add(mesh(new THREE.BoxGeometry(0.2, 0.02, 0.28), cv, sd * 0.1, 0, 0)); h.add(mesh(new THREE.BoxGeometry(0.18, 0.03, 0.26), pg, sd * 0.09, 0.02, 0)); b.add(h); }
      const leaf = mesh(new THREE.PlaneGeometry(0.17, 0.25), pg, 0, 0.04, 0, -Math.PI / 2); leaf.material.side = THREE.DoubleSide; b.add(leaf); b.userData.leaf = leaf; piv.add(b); books.push(b); }
    if(k.big) piv.scale.setScalar(1.5); piv.userData.efx = t => { piv.rotation.y = t * (k.spin || 0.6); books.forEach((b, i) => { b.position.y = Math.sin(t * 1.6 + i * 2) * 0.08; b.rotation.y = -piv.rotation.y; b.userData.leaf.rotation.z = Math.sin(t * 3 + i) * 1.4; }); }; return { wrap: true, obj: piv, glint: true }; },
  // 책 배낭: 등에 끈으로 묶은 두꺼운 책 더미와 깃펜
  bookpack: (k) => { const g = new THREE.Group(); const cols = [0x7a2a2a, 0x2a4a7a, 0x3a6a3a, 0x8a6a2a];
    for(let i = 0; i < 4; i++){ g.add(mesh(new THREE.BoxGeometry(0.48 - i * 0.04, 0.12, 0.34), M(cols[i]), (i % 2 ? 0.03 : -0.03), -0.2 + i * 0.13, 0)); g.add(mesh(new THREE.BoxGeometry(0.44 - i * 0.04, 0.1, 0.3), M(0xf2e8d4), (i % 2 ? 0.05 : -0.01), -0.2 + i * 0.13, 0.025)); }
    g.add(mesh(new THREE.BoxGeometry(0.05, 0.62, 0.38), M(0x5a3a22), 0, 0.0, 0)); const q = mesh(new THREE.ConeGeometry(0.04, 0.5, 5), M(k.c || 0xf4f0e8), 0.18, 0.4, 0.05, 0, 0, -0.3); g.add(q);
    g.position.set(0, 0.05, -0.42); return { bone: 'chest', obj: g }; },
  // 용접 가면: 이마 위로 젖혀 올린 쇠 가면, 가운데 빛나는 눈 틈과 가죽 머리띠
  weldmask: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x4a4a54, { metalness: 0.6, roughness: 0.35 }); const strap = M(0x5a3a26);
    g.add(mesh(new THREE.TorusGeometry(0.62, 0.06, 6, 24), strap, 0, 0.6, -0.04, Math.PI / 2 - 0.15, 0, 0));
    const v = new THREE.Group(); v.position.set(0, 0.88, 0.1); v.rotation.x = -0.55; v.scale.setScalar(1.12); g.add(v);
    const shell = mesh(new THREE.SphereGeometry(0.5, 14, 8, -Math.PI * 0.42, Math.PI * 0.84, Math.PI * 0.22, Math.PI * 0.5), m); shell.material.side = THREE.DoubleSide; v.add(shell);
    v.add(mesh(new THREE.BoxGeometry(0.42, 0.08, 0.04), glowM(k.c2 || 0xffa040), 0, 0.02, 0.47));
    for(const sd of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 8), m, sd * 0.6, 0.62, 0.08, 0, 0, Math.PI / 2));
    if(k.big) g.scale.setScalar(1.12); return { bone: 'head', obj: g }; },
  // 가죽 앞치마: 가슴부터 무릎까지 덮는 두꺼운 앞치마, 놋쇠 고리와 앞주머니
  apron: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x7a4a2a, { roughness: 0.9 }); const b = M(k.c2 || 0xc8a060, { metalness: 0.6, roughness: 0.35 });
    g.add(mesh(new THREE.BoxGeometry(0.62, 0.42, 0.05), m, 0, 0.05, 0.42, -0.08, 0, 0)); g.add(mesh(new THREE.BoxGeometry(0.7, 0.5, 0.05), m, 0, -0.38, 0.46, 0.06, 0, 0));
    g.add(mesh(new THREE.BoxGeometry(0.36, 0.16, 0.04), M(0x5a3420), 0, -0.36, 0.5, 0.06, 0, 0));
    for(const sd of [-1, 1]){ g.add(mesh(new THREE.TorusGeometry(0.045, 0.015, 6, 10), b, sd * 0.27, 0.24, 0.44)); g.add(mesh(new THREE.BoxGeometry(0.05, 0.05, 0.6), m, sd * 0.26, 0.32, 0.12, -0.5, 0, 0)); }
    return { bone: 'chest', obj: g }; },
  // 등 망치: 등에 비스듬히 멘 큰 대장장이 망치, 머리에 박힌 별쇠가 빛나요
  smithhammer: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x5a5a64, { metalness: 0.75, roughness: 0.3 }); const wood = M(0x6a4a32);
    g.add(mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.1, 6), wood, 0, 0, 0)); g.add(mesh(new THREE.BoxGeometry(0.46, 0.24, 0.24), m, 0, 0.56, 0));
    g.add(mesh(new THREE.BoxGeometry(0.08, 0.28, 0.28), M(0x3a3a42, { metalness: 0.7 }), 0.25, 0.56, 0)); g.add(mesh(new THREE.BoxGeometry(0.08, 0.28, 0.28), M(0x3a3a42, { metalness: 0.7 }), -0.25, 0.56, 0));
    const star = mesh(new THREE.OctahedronGeometry(0.09), glowM(k.c2 || 0xffb050), 0, 0.56, 0.13); g.add(star);
    g.position.set(0.05, 0.1, -0.46); g.rotation.set(0.1, 0, 0.6); if(k.big) g.scale.setScalar(1.4); g.userData.efx = t => { star.rotation.z = t * 2; star.scale.setScalar(1 + Math.sin(t * 4) * 0.15); }; return { bone: 'chest', obj: g, glint: true }; },
  // 달꽃 화관: 머리를 두른 덩굴 고리에 하얀 꽃들과 노란 꽃술
  flowercrown: (k) => { const g = new THREE.Group(); const vine = M(0x4a8a5a); const pm = M(k.c || 0xe8ecff, { roughness: 0.5 }); pm.side = THREE.DoubleSide; const cm = glowM(k.c2 || 0xfff4a0);
    g.add(mesh(new THREE.TorusGeometry(0.63, 0.05, 6, 24), vine, 0, 0.72, -0.04, Math.PI / 2 - 0.12, 0, 0));
    const n = k.small ? 5 : 7; for(let i = 0; i < n; i++){ const a = i / n * Math.PI * 2 + 0.3; const f = new THREE.Group(); f.position.set(Math.sin(a) * 0.63, 0.72 + Math.cos(a) * 0.075, Math.cos(a) * 0.63 - 0.04); f.rotation.set(0, a, 0); const sc = i % 2 ? 0.8 : 1.1; f.scale.setScalar(sc);
      for(let j = 0; j < 5; j++){ const pv = new THREE.Group(); pv.rotation.z = j / 5 * Math.PI * 2; pv.add(mesh(new THREE.SphereGeometry(0.07, 6, 4), pm, 0, 0.07, 0.02, 0, 0, 0, [0.6, 1, 0.3])); f.add(pv); } f.add(mesh(new THREE.SphereGeometry(0.04, 6, 4), cm, 0, 0, 0.04)); g.add(f); }
    if(k.big) g.scale.setScalar(1.15); return { bone: 'head', obj: g }; },
  // 물뿌리개: 허리에 매단 둥근 물뿌리개, 주둥이 끝에서 이슬이 반짝여요
  wateringcan: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x8ac8d8, { metalness: 0.5, roughness: 0.35 }); const d = glowM(k.c2 || 0xd8f0ff);
    g.add(mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.26, 10), m)); g.add(mesh(new THREE.TorusGeometry(0.1, 0.025, 5, 12, Math.PI), m, 0, 0.17, 0, 0, Math.PI / 2, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.34, 6), m, 0, 0.08, 0.24, 1.0, 0, 0)); const dew = mesh(new THREE.SphereGeometry(0.04, 6, 4), d, 0, 0.2, 0.39); g.add(dew);
    g.position.set(0.44, -0.1, 0.16); g.rotation.y = 0.5; g.userData.efx = t => { dew.position.y = 0.2 - ((t * 0.7) % 1) * 0.3; dew.scale.setScalar(1 - ((t * 0.7) % 1) * 0.5); }; return { bone: 'hips', obj: g, glint: true }; },
  // 종이 접기 모자: 머리에 얹은 뾰족한 종이배 모양 모자, 붉은 띠
  origamihat: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xf4ecd8, { roughness: 0.85 }); m.side = THREE.DoubleSide; const r = M(k.c2 || 0xd84a4a);
    g.add(mesh(new THREE.CylinderGeometry(0.66, 0.68, 0.14, 16), r, 0, 0.62, -0.04));
    for(const sd of [-1, 1]){ const s = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.75, 0, 0), new THREE.Vector3(0.75, 0, 0), new THREE.Vector3(0, 0.62, 0)]), m); s.geometry.computeVertexNormals(); s.position.set(0, 0.66, -0.04 + sd * 0.06); s.rotation.x = sd * 0.42; g.add(s); }
    g.add(mesh(new THREE.ConeGeometry(0.05, 0.14, 4), r, 0, 1.28, -0.04));
    if(k.big) g.scale.setScalar(1.15); return { bone: 'head', obj: g }; },
  // 종이 부채: 등 뒤로 활짝 펼친 접부채, 부챗살마다 붉은 끝
  paperfan: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xf8f0e0, { roughness: 0.8 }); m.side = THREE.DoubleSide; const r = M(k.c2 || 0xd84a4a); const wood = M(0x6a4a32);
    const n = 9; for(let i = 0; i < n; i++){ const a = (i / (n - 1) - 0.5) * 2.2; const p = new THREE.Group(); p.rotation.z = a;
      p.add(mesh(new THREE.BoxGeometry(0.15, 0.62, 0.012), i % 2 ? m : M(0xece0c8, { roughness: 0.8 }), 0, 0.42, 0)); p.add(mesh(new THREE.BoxGeometry(0.15, 0.08, 0.016), r, 0, 0.7, 0)); p.add(mesh(new THREE.BoxGeometry(0.02, 0.74, 0.02), wood, 0, 0.36, -0.01)); g.add(p); }
    g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 8), r, 0, 0, 0, Math.PI / 2, 0, 0));
    g.position.set(0, 0.0, -0.44); g.rotation.x = 0.15; g.scale.setScalar(k.big ? 1.4 : k.small ? 0.6 : 0.9); return { bone: 'chest', obj: g }; },
  // 종이학: 몸 둘레를 나는 종이학들, 날개를 퍼덕여요
  craneorbit: (k) => { const piv = new THREE.Group(); piv.position.y = k.y || 1.35; const n = k.n || 3; const cranes = []; const pm = M(k.c || 0xfff4e8, { roughness: 0.8 }); pm.side = THREE.DoubleSide; const red = M(k.c2 || 0xd84a4a);
    const tri = (a, b, c) => { const geo = new THREE.BufferGeometry().setFromPoints([a, b, c]); geo.computeVertexNormals(); return new THREE.Mesh(geo, pm); }; const V = (x, y, z) => new THREE.Vector3(x, y, z);
    for(let i = 0; i < n; i++){ const a = i / n * Math.PI * 2; const c = new THREE.Group(); c.position.set(Math.cos(a) * (k.r || 0.8), 0, Math.sin(a) * (k.r || 0.8));
      c.add(tri(V(0, 0, -0.16), V(0.04, 0.03, 0.1), V(-0.04, 0.03, 0.1))); c.add(tri(V(0, 0.03, 0.08), V(0, 0.16, 0.2), V(0, 0.02, 0.14))); c.add(tri(V(0, 0.02, -0.1), V(0, 0.15, -0.22), V(0, 0.01, -0.16)));
      const wl = new THREE.Group(), wr = new THREE.Group(); wl.add(tri(V(0, 0, -0.05), V(0, 0, 0.07), V(-0.24, 0.02, 0))); wr.add(tri(V(0, 0, -0.05), V(0, 0, 0.07), V(0.24, 0.02, 0))); wl.position.y = wr.position.y = 0.03; c.add(wl, wr);
      c.add(mesh(new THREE.SphereGeometry(0.018, 5, 4), red, 0, 0.16, 0.2)); c.userData.w = [wl, wr]; piv.add(c); cranes.push(c); }
    if(k.big) piv.scale.setScalar(1.5); piv.userData.efx = t => { piv.rotation.y = t * (k.spin || 0.7); cranes.forEach((c, i) => { c.position.y = Math.sin(t * 1.8 + i * 2) * 0.1; c.rotation.y = -Math.PI / 2; const f = Math.sin(t * 7 + i) * 0.6; c.userData.w[0].rotation.z = -f; c.userData.w[1].rotation.z = f; }); }; return { wrap: true, obj: piv, glint: true }; },
  // 차장 모자: 챙이 짧은 둥근 기관사 모자, 금빛 띠와 앞 휘장
  conductorcap: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x2a4a7a, { roughness: 0.7 }); const gd = M(k.c2 || 0xe8b840, { metalness: 0.6, roughness: 0.35 });
    g.add(mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.36, 18), m, 0, 0.78, -0.04)); g.add(mesh(new THREE.CylinderGeometry(0.7, 0.62, 0.08, 18), m, 0, 0.98, -0.04));
    g.add(mesh(new THREE.CylinderGeometry(0.665, 0.665, 0.07, 18), gd, 0, 0.66, -0.04)); const brim = mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.04, 16, 1, false, -Math.PI * 0.4, Math.PI * 0.8), M(0x1a1a22), 0, 0.62, 0.22); g.add(brim);
    g.add(mesh(new THREE.OctahedronGeometry(0.1), gd, 0, 0.82, 0.62, 0, 0, 0, [1, 1, 0.4]));
    g.scale.setScalar(k.big ? 1.15 : k.small ? 0.9 : 1); return { bone: 'head', obj: g }; },
  // 신호등 랜턴: 허리에 매단 네모 철도 랜턴, 앞 유리가 빛나요
  signallamp: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x3a3a44, { metalness: 0.6, roughness: 0.4 }); const lg = glowM(k.c2 || 0xffd27a);
    g.add(mesh(new THREE.BoxGeometry(0.24, 0.3, 0.22), m)); const lens = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 12), lg, 0, 0, 0.12, Math.PI / 2, 0, 0); g.add(lens);
    g.add(mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.06, 4), m, 0, 0.18, 0, 0, Math.PI / 4, 0)); g.add(mesh(new THREE.TorusGeometry(0.08, 0.018, 5, 12, Math.PI), m, 0, 0.22, 0));
    g.position.set(-0.44, -0.08, 0.14); g.rotation.y = -0.4; g.scale.setScalar(k.big ? 1.5 : k.small ? 0.75 : 1); g.userData.efx = t => { lens.scale.setScalar(1 + Math.max(0, Math.sin(t * 3)) * 0.25); }; return { bone: 'hips', obj: g, glint: true }; },
  // 눈 망토: 어깨에 두른 짧은 망토, 하얀 털 깃과 눈송이 단추
  snowcape: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xe8f0f8, { roughness: 0.9 }); m.side = THREE.DoubleSide; const fur = M(0xf8f8ff, { roughness: 1 }); const ac = M(k.c2 || 0x8ab0d0);
    const cape = mesh(new THREE.CylinderGeometry(0.42, 0.62, 0.7, 14, 1, true, Math.PI * 0.6, Math.PI * 0.8), m, 0, -0.18, 0.02); g.add(cape);
    g.add(mesh(new THREE.TorusGeometry(0.4, 0.09, 6, 16), fur, 0, 0.18, 0.02, Math.PI / 2, 0, 0));
    for(const sd of [-1, 1]) g.add(mesh(new THREE.OctahedronGeometry(0.06), ac, sd * 0.2, 0.12, 0.38));
    g.scale.setScalar(k.big ? 1.35 : k.small ? 0.85 : 1); return { bone: 'chest', obj: g }; },
  // 고래 모자: 머리를 감싸는 둥근 털모자 위로 물줄기 술이 솟아요
  whalecap: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x3a6a9a, { roughness: 0.9 }); const w = M(k.c2 || 0xe8f4ff, { roughness: 0.6 });
    const dome = mesh(new THREE.SphereGeometry(0.72, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), m, 0, 0.56, -0.04); dome.scale.set(1, 0.86, 1.04); g.add(dome); g.add(mesh(new THREE.TorusGeometry(0.71, 0.08, 6, 20), w, 0, 0.6, -0.04, Math.PI / 2, 0, 0));
    const sp = new THREE.Group(); sp.position.set(0, 1.08, -0.04); g.add(sp); sp.add(mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.26, 6), w, 0, 0.1, 0)); for(const sd of [-1, 1]) sp.add(mesh(new THREE.SphereGeometry(0.08, 6, 4), w, sd * 0.1, 0.24, 0, 0, 0, 0, [1, 0.7, 1]));
    g.scale.setScalar(k.big ? 1.15 : k.small ? 0.9 : 1); g.userData.efx = t => { sp.scale.y = 1 + Math.sin(t * 3) * 0.15; }; return { bone: 'head', obj: g, glint: true }; },
  // 구름 망토: 어깨에 몽실몽실한 구름 뭉치를 두른 짧은 망토
  cloudmantle: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xf4f8ff, { roughness: 1 }); const c2 = M(k.c2 || 0xbfd8f0, { roughness: 1 });
    const pts = [[-0.36, 0.14, 0.02], [-0.22, 0.2, -0.24], [0, 0.22, -0.32], [0.22, 0.2, -0.24], [0.36, 0.14, 0.02], [-0.18, -0.08, -0.36], [0.18, -0.08, -0.36], [0, -0.22, -0.4]];
    pts.forEach(([x, y, z], i) => g.add(mesh(new THREE.IcosahedronGeometry(0.17 + (i % 3) * 0.03, 1), i > 4 ? c2 : m, x, y, z)));
    g.scale.setScalar(k.big ? 1.4 : k.small ? 0.8 : 1); return { bone: 'chest', obj: g }; },
  // 소라 나팔: 허리에 매단 분홍 소라 나팔
  shellhorn: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xf0dcc4, { roughness: 0.5 }); const p = M(k.c2 || 0xe89a8a, { roughness: 0.4 });
    const sh = mesh(new THREE.ConeGeometry(0.12, 0.38, 8), m, 0, 0, 0, 0, 0, Math.PI / 2); g.add(sh); g.add(mesh(new THREE.TorusGeometry(0.11, 0.035, 6, 12), p, -0.19, 0, 0, 0, Math.PI / 2, 0));
    for(let i = 0; i < 3; i++) g.add(mesh(new THREE.TorusGeometry(0.1 - i * 0.025, 0.018, 4, 10), p, 0.02 + i * 0.07, 0, 0, 0, Math.PI / 2, 0));
    g.position.set(0.44, -0.08, 0.12); g.rotation.y = 0.5; g.scale.setScalar(k.big ? 1.5 : k.small ? 0.7 : 1); return { bone: 'hips', obj: g }; },  // 회중시계: 허리에 사슬로 매단 금빛 시계, 바늘이 거꾸로 돌아요
  pocketwatch: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xd8b060, { metalness: 0.75, roughness: 0.3 }); const face = M(k.c2 || 0xf8f0dc, { roughness: 0.4 }); const ink = M(0x2a2430);
    g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.07, 18), m, 0, 0, 0, Math.PI / 2)); g.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.075, 18), face, 0, 0, 0.005, Math.PI / 2));
    g.add(mesh(new THREE.TorusGeometry(0.05, 0.018, 6, 10), m, 0, 0.24, 0)); g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 6), m, 0, 0.21, 0));
    for(let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; g.add(mesh(new THREE.BoxGeometry(0.015, i % 3 ? 0.025 : 0.045, 0.01), ink, Math.sin(a) * 0.14, Math.cos(a) * 0.14, 0.045, 0, 0, -a)); }
    const hh = new THREE.Group(), mh = new THREE.Group(); hh.add(mesh(new THREE.BoxGeometry(0.022, 0.09, 0.01), ink, 0, 0.045, 0)); mh.add(mesh(new THREE.BoxGeometry(0.016, 0.13, 0.01), ink, 0, 0.065, 0)); hh.position.z = mh.position.z = 0.05; g.add(hh, mh);
    for(let i = 0; i < 5; i++) g.add(mesh(new THREE.TorusGeometry(0.03, 0.009, 4, 8), m, -0.04 - i * 0.05, 0.3 + i * 0.03, 0, 0, i % 2 ? Math.PI / 2 : 0, 0));
    g.position.set(0.44, -0.1, 0.16); g.rotation.y = 0.45; g.scale.setScalar(k.big ? 1.7 : k.small ? 0.75 : 1);
    g.userData.efx = t => { mh.rotation.z = t * 1.6; hh.rotation.z = t * 0.14; }; return { bone: 'hips', obj: g, glint: true }; },
  // 시계 바늘: 등 뒤에 크게 교차한 두 바늘과 문자판 고리, 천천히 거꾸로 돌아요
  clockhands: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x3a3440, { metalness: 0.6, roughness: 0.35 }); const gd = M(k.c2 || 0xd8b060, { metalness: 0.75, roughness: 0.3 });
    g.add(mesh(new THREE.TorusGeometry(0.46, 0.035, 6, 32), gd)); for(let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; g.add(mesh(new THREE.SphereGeometry(i % 3 ? 0.03 : 0.055, 6, 5), gd, Math.sin(a) * 0.46, Math.cos(a) * 0.46, 0)); }
    const hand = (len, w) => { const h = new THREE.Group(); h.add(mesh(new THREE.BoxGeometry(w, len, 0.04), m, 0, len / 2, 0)); h.add(mesh(new THREE.ConeGeometry(w * 1.3, w * 2.6, 4), gd, 0, len + w, 0)); return h; };
    const H = hand(0.36, 0.07), Mn = hand(0.52, 0.05); H.position.z = 0.03; Mn.position.z = 0.06; H.rotation.z = 0.9; g.add(H, Mn); g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 10), gd, 0, 0, 0.05, Math.PI / 2));
    g.position.set(0, 0.2, -0.5); g.scale.setScalar(k.big ? 1.3 : 1); g.userData.efx = t => { Mn.rotation.z = -t * 0.8; H.rotation.z = 0.9 - t * 0.07; }; return { bone: 'chest', obj: g, glint: true }; },  // 새싹 모자: 챙 넓은 밀짚 둥근 모자 꼭대기에 별 꽃봉오리가 달린 새싹 두 잎
  sprouthat: (k) => { const g = new THREE.Group(); const st = M(k.c || 0xe8c878); const lf = M(k.c2 || 0x7ad86a); lf.side = THREE.DoubleSide; const band = M(0x5a8a3a);
    g.add(mesh(new THREE.CylinderGeometry(1.0, 1.04, 0.06, 20), st, 0, 0.7, 0)); g.add(mesh(new THREE.SphereGeometry(0.72, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), st, 0, 0.7, 0, 0, 0, 0, [1, 0.72, 1]));
    g.add(mesh(new THREE.TorusGeometry(0.71, 0.05, 6, 20), band, 0, 0.76, 0, Math.PI / 2));
    g.add(mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.3, 6), band, 0, 1.33, 0)); for(const sd of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.16, 8, 6), lf, sd * 0.16, 1.45, 0, 0, 0, sd * 0.6, [1, 0.25, 0.6]));
    const bud = mesh(new THREE.OctahedronGeometry(0.09), glowM(0xffe070), 0, 1.55, 0); g.add(bud); g.userData.efx = t => { bud.rotation.y = t * 1.5; bud.scale.setScalar(1 + Math.sin(t * 3) * 0.15); };
    if(k.big) g.scale.setScalar(1.15); return { bone: 'head', obj: g, glint: true }; },
  // 씨앗 주머니: 허리춤에 묶은 자루에서 빛나는 별씨가 비죽
  seedpouch: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x9a6a3a); const rope = M(0xd8c090);
    g.add(mesh(new THREE.SphereGeometry(0.2, 10, 8), m, 0, 0, 0, 0, 0, 0, [1, 1.1, 0.8])); g.add(mesh(new THREE.TorusGeometry(0.09, 0.025, 5, 10), rope, 0, 0.18, 0, Math.PI / 2));
    for(let i = 0; i < 3; i++) g.add(mesh(new THREE.OctahedronGeometry(0.045), glowM(k.c2 || 0xffe070), (i - 1) * 0.06, 0.24 + (i % 2) * 0.03, 0.02));
    g.position.set(0.46, -0.05, 0.22); g.rotation.z = -0.2; g.scale.setScalar(k.big ? 1.8 : k.small ? 0.8 : 1.3); return { bone: 'hips', obj: g }; },
  // 별 괭이: 등에 비스듬히 멘 긴 괭이, 날 끝에 별
  starhoe: (k) => { const g = new THREE.Group(); const wd = M(k.c || 0x8a5a3a); const mt = M(0xb8b8c0, { metalness: 0.6, roughness: 0.35 });
    g.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 6), wd)); g.add(mesh(new THREE.BoxGeometry(0.32, 0.08, 0.04), mt, 0.12, 0.76, 0, 0, 0, -0.3));
    const star = mesh(new THREE.OctahedronGeometry(0.11), glowM(k.c2 || 0xffe070), 0.3, 0.86, 0); g.add(star); g.userData.efx = t => { star.rotation.y = t * 2; };
    g.position.set(0.05, 0.1, -0.42); g.rotation.set(0.1, 0, 0.55); if(k.big) g.scale.setScalar(1.5); return { bone: 'chest', obj: g, glint: true }; },
  // 음유시인 모자: 한쪽으로 늘어진 부드러운 고깔 + 긴 흰 깃털
  bardcap: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x2a5a8a); const fe = M(k.c2 || 0xf4f0e8); fe.side = THREE.DoubleSide; const band = M(0xd8b060, { metalness: 0.5 });
    g.add(mesh(new THREE.SphereGeometry(0.66, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 0.66, -0.02, 0, 0, 0, [1, 0.62, 1.04]));
    g.add(mesh(new THREE.TorusGeometry(0.66, 0.06, 6, 22), band, 0, 0.7, -0.02, Math.PI / 2));
    const tip = new THREE.Group(); tip.position.set(0, 1.02, -0.08); tip.rotation.set(-1.0, 0, 0.3); tip.add(mesh(new THREE.ConeGeometry(0.3, 0.8, 10), m, 0, 0.4, 0)); tip.add(mesh(new THREE.SphereGeometry(0.08, 6, 5), band, 0, 0.82, 0)); g.add(tip);
    const f = new THREE.Group(); f.position.set(-0.5, 0.86, -0.1); f.rotation.set(-0.5, 0, 0.55); f.add(mesh(new THREE.SphereGeometry(0.14, 8, 6), fe, 0, 0.45, 0, 0, 0, 0, [0.4, 3.4, 0.12])); f.add(mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.95, 4), band, 0, 0.45, 0.01)); g.add(f);
    if(k.big) g.scale.setScalar(1.15); return { bone: 'head', obj: g }; },
  // 류트: 등에 비스듬히 멘 둥근 몸통의 현악기, 울림구멍에서 푸른빛
  lute: (k) => { const g = new THREE.Group(); const wd = M(k.c || 0xb87a3a); const dk = M(0x4a2a1a); const str = M(0xf0e8d8, { metalness: 0.4 });
    g.add(mesh(new THREE.SphereGeometry(0.34, 14, 10), wd, 0, 0, 0, 0, 0, 0, [1, 1.25, 0.45]));
    g.add(mesh(new THREE.CircleGeometry(0.1, 12), glowM(k.c2 || 0x7ad8ff), 0, 0.06, 0.16));
    g.add(mesh(new THREE.BoxGeometry(0.11, 0.7, 0.06), dk, 0, 0.72, 0.04)); g.add(mesh(new THREE.BoxGeometry(0.14, 0.22, 0.05), dk, 0, 1.12, -0.02, -0.5, 0, 0));
    for(let i = 0; i < 4; i++) g.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 1.05, 3), str, (i - 1.5) * 0.025, 0.5, 0.15));
    g.position.set(0.12, -0.02, -0.46); g.rotation.set(0.15, 0, -1.05); if(k.big) g.scale.setScalar(1.4); return { bone: 'chest', obj: g }; },
  // 떠도는 음표: 머리 위를 천천히 도는 빛나는 음표들
  notesorbit: (k) => { const piv = new THREE.Group(); piv.position.y = k.y || 1.4; const n = k.n || 4; const gm = glowM(k.c || 0x8ad8ff); const notes = [];
    for(let i = 0; i < n; i++){ const a = i / n * Math.PI * 2; const c = new THREE.Group(); c.position.set(Math.cos(a) * (k.r || 0.75), 0, Math.sin(a) * (k.r || 0.75));
      c.add(mesh(new THREE.SphereGeometry(0.06, 8, 6), gm, 0, 0, 0, 0, 0, 0.5, [1.3, 0.9, 0.8])); c.add(mesh(new THREE.BoxGeometry(0.016, 0.22, 0.016), gm, 0.065, 0.11, 0));
      if(i % 2) c.add(mesh(new THREE.BoxGeometry(0.09, 0.03, 0.016), gm, 0.1, 0.21, 0, 0, 0, -0.4)); else { c.add(mesh(new THREE.SphereGeometry(0.06, 8, 6), gm, 0.16, 0.04, 0, 0, 0, 0.5, [1.3, 0.9, 0.8])); c.add(mesh(new THREE.BoxGeometry(0.016, 0.22, 0.016), gm, 0.225, 0.15, 0)); c.add(mesh(new THREE.BoxGeometry(0.17, 0.03, 0.016), gm, 0.145, 0.25, 0)); }
      piv.add(c); notes.push(c); }
    if(k.big) piv.scale.setScalar(1.6); piv.userData.efx = t => { piv.rotation.y = t * 0.6; notes.forEach((c, i) => { c.position.y = Math.sin(t * 2 + i * 1.7) * 0.12; c.rotation.y = -piv.rotation.y; }); }; return { wrap: true, obj: piv, glint: true }; },
  // 종 모자: 머리에 거꾸로 얹은 놋쇠 종과 흔들리는 추
  chimebell: (k) => { const g = new THREE.Group(); const br = M(k.c || 0xd8b860, { metalness: 0.6, roughness: 0.35 });
    const pts = []; for(let i = 0; i <= 8; i++){ const y = i / 8; pts.push(new THREE.Vector2(0.18 + Math.pow(y, 2.2) * 0.5, 0.75 - y * 0.75)); } const bell = new THREE.Mesh(new THREE.LatheGeometry(pts, 16), br); bell.material.side = THREE.DoubleSide; bell.position.y = 0.5; bell.castShadow = true; g.add(bell);
    g.add(mesh(new THREE.TorusGeometry(0.08, 0.025, 5, 10), br, 0, 1.3, 0)); const cl = mesh(new THREE.SphereGeometry(0.07, 8, 6), glowM(k.c2 || 0x8ad8ff), 0.56, 0.44, 0.3); g.add(cl);
    g.userData.efx = t => { cl.position.y = 0.4 + Math.abs(Math.sin(t * 4)) * 0.06; }; if(k.big) g.scale.setScalar(1.2); return { bone: 'head', obj: g, glint: true }; },
  // 초롱 모자: 머리 위에 얹은 둥근 종이 초롱(금빛 테두리, 살대, 술), 안에서 은은한 빛
  lanterncap: (k) => { const g = new THREE.Group(); const pm = new THREE.MeshStandardMaterial({ color: k.c || 0xe8402a, emissive: k.c || 0xe8402a, emissiveIntensity: 0.45, roughness: 0.6, flatShading: true }); const gd = M(k.c2 || 0xffd060, { metalness: 0.5, roughness: 0.4 });
    const body = mesh(new THREE.SphereGeometry(0.62, 16, 10), pm, 0, 0.92, 0, 0, 0, 0, [1, 0.62, 1]); g.add(body);
    for(let i = 0; i < 6; i++){ const a = i / 6 * Math.PI; g.add(mesh(new THREE.TorusGeometry(0.62, 0.012, 4, 24), gd, 0, 0.92, 0, 0, a, 0, [1, 0.62, 1])); }
    g.add(mesh(new THREE.CylinderGeometry(0.4, 0.5, 0.1, 14), gd, 0, 0.58, 0)); g.add(mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.12, 12), gd, 0, 1.3, 0));
    const ts = new THREE.Group(); ts.position.set(0.5, 0.62, 0); ts.add(mesh(new THREE.CylinderGeometry(0.02, 0.05, 0.35, 5), gd, 0, -0.18, 0)); g.add(ts);
    g.userData.efx = t => { ts.rotation.z = Math.sin(t * 2) * 0.25; pm.emissiveIntensity = 0.4 + Math.sin(t * 3) * 0.1; }; g.scale.setScalar(k.big ? 1.2 : k.small ? 0.9 : 1); return { bone: 'head', obj: g, glint: true }; },
  // 사막 차양 모자: 넓은 챙과 뒤로 늘어진 목가리개 천, 챙 끝 유리 구슬
  sunshade: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xf0e0c0); m.side = THREE.DoubleSide; const band = M(k.c2 || 0x5ab4c8);
    g.add(mesh(new THREE.CylinderGeometry(1.08, 1.12, 0.05, 22), m, 0, 0.74, 0)); g.add(mesh(new THREE.CylinderGeometry(0.48, 0.62, 0.42, 16), m, 0, 0.96, 0)); g.add(mesh(new THREE.CylinderGeometry(0.63, 0.63, 0.1, 16), band, 0, 0.82, 0));
    const tails = []; for(const sx of [-1, 1]){ const tl = new THREE.Group(); tl.position.set(sx * 0.14, 0.8, -0.6); const rb = mesh(new THREE.BoxGeometry(0.13, 0.5, 0.025), band, 0, -0.25, 0); tl.add(rb); tl.rotation.set(-0.25, 0, sx * 0.18); g.add(tl); tails.push(tl); }
    const gems = []; for(let i = 0; i < 3; i++){ const a = Math.PI / 2 + (i - 1) * 0.5; const gm = mesh(new THREE.OctahedronGeometry(0.06), glowM(0xb8f0ff), Math.cos(a) * 1.08, 0.66, Math.sin(a) * 1.08); g.add(gm); gems.push(gm); }
    g.userData.efx = t => { gems.forEach((gm, i) => { gm.position.y = 0.62 + Math.sin(t * 3 + i) * 0.03; }); tails.forEach((tl, i) => { tl.rotation.x = -0.3 + Math.sin(t * 2.2 + i * 1.7) * 0.12; }); }; if(k.big) g.scale.setScalar(1.15); return { bone: 'head', obj: g, glint: true }; },
  // 잠꼬대 모자: 줄무늬가 감긴 길고 늘어진 수면 모자, 끝에 반짝이는 별 방울
  spraycrest: (k) => { const g = new THREE.Group(); const wm = M(k.c || 0x8ae0ff, { roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85, emissive: k.c || 0x8ae0ff, emissiveIntensity: 0.3 }); const fm = M(k.c2 || 0xffffff, { roughness: 0.4, emissive: 0xffffff, emissiveIntensity: 0.3 });
    g.add(mesh(new THREE.TorusGeometry(0.6, 0.06, 6, 22), wm, 0, 0.72, 0, Math.PI / 2));
    for(let i = 0; i < 5; i++){ const a = -0.8 + i * 0.4; const arc = new THREE.Mesh(new THREE.TorusGeometry(0.22 + (i === 2 ? 0.08 : 0), 0.045, 5, 12, Math.PI * 0.9), wm); arc.position.set(Math.sin(a) * 0.35, 0.95 + (i === 2 ? 0.08 : 0), Math.cos(a) * 0.1 - 0.05); arc.rotation.set(0, a, Math.PI * 0.05); g.add(arc);
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), fm); drop.position.set(Math.sin(a) * 0.35 + Math.cos(a) * 0.2, 0.98 + (i === 2 ? 0.12 : 0), -Math.sin(a) * 0.2 * 0 + Math.cos(a) * 0.1 - 0.05); g.add(drop); }
    if(k.lift) g.position.y = 0.22; g.scale.setScalar(k.small ? 0.8 : k.big ? 1.15 : 0.95); return { bone: 'head', obj: g }; },
  sandgoggles: (k) => { const g = new THREE.Group(); const lens = M(k.c || 0xffb040, { roughness: 0.15, metalness: 0.3, emissive: k.c || 0xffb040, emissiveIntensity: 0.25 }); const rim = M(0xc8a060, { metalness: 0.6, roughness: 0.3 }); const strap = M(k.c2 || 0x6a4a2a, { roughness: 0.8 });
    g.add(mesh(new THREE.TorusGeometry(0.62, 0.05, 6, 22), strap, 0, 0.6, 0, Math.PI / 2));
    for(const sx of [-1, 1]){ const e = new THREE.Group(); e.position.set(sx * 0.2, 0.68, 0.56); e.rotation.x = -0.35; g.add(e); e.add(mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.1, 14), rim, 0, 0, 0, Math.PI / 2)); e.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.11, 14), lens, 0, 0, 0.005, Math.PI / 2)); }
    g.add(mesh(new THREE.BoxGeometry(0.1, 0.05, 0.06), rim, 0, 0.68, 0.6));
    const st = new THREE.Shape(); for(let i = 0; i < 10; i++){ const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 0.05 : 0.11; if(i) st.lineTo(Math.cos(a) * r, Math.sin(a) * r); else st.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const star = new THREE.Mesh(new THREE.ExtrudeGeometry(st, { depth: 0.03, bevelEnabled: false }), M(0xffe08a, { emissive: 0xffd060, emissiveIntensity: 0.6 })); star.position.set(0.62, 0.62, 0); star.rotation.y = Math.PI / 2; g.add(star);
    g.scale.setScalar(k.small ? 0.8 : k.big ? 1.1 : 0.95); return { bone: 'head', obj: g }; },
  coralcrown: (k) => { const g = new THREE.Group(); const c1 = M(k.c || 0xff8a8a, { roughness: 0.6, emissive: k.c || 0xff8a8a, emissiveIntensity: 0.15 }); const c2 = M(k.c2 || 0xffd0a0, { roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.25 });
    g.add(mesh(new THREE.TorusGeometry(0.6, 0.07, 6, 20), c1, 0, 0.8, 0, Math.PI / 2));
    const branch = (x, z, a, h, sc) => { const b = new THREE.Group(); b.position.set(x, 0.82, z); b.rotation.set(Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35); g.add(b); b.add(mesh(new THREE.CylinderGeometry(0.035 * sc, 0.06 * sc, h, 6), c1, 0, h / 2, 0));
      for(const [s2, t2] of [[-1, 0.55], [1, 0.75]]){ const t = new THREE.Group(); t.position.y = h * t2; t.rotation.z = s2 * 0.7; b.add(t); t.add(mesh(new THREE.CylinderGeometry(0.025 * sc, 0.035 * sc, h * 0.5, 5), c1, 0, h * 0.25, 0)); t.add(mesh(new THREE.SphereGeometry(0.05 * sc, 6, 5), c2, 0, h * 0.5, 0)); }
      b.add(mesh(new THREE.SphereGeometry(0.06 * sc, 6, 5), c2, 0, h, 0)); };
    for(let i = 0; i < 5; i++){ const a = -0.9 + i * 0.45; branch(Math.sin(a) * 0.5, Math.cos(a) * 0.5 - 0.05, a, i === 2 ? 0.55 : 0.4, 1); }
    g.scale.setScalar(k.small ? 0.8 : k.big ? 1.15 : 0.95); return { bone: 'head', obj: g }; },
  dialcrown: (k) => { const g = new THREE.Group(); const br = M(k.c || 0xd8b050, { metalness: 0.6, roughness: 0.3 }); const face = M(k.c2 || 0xf4ecd8, { roughness: 0.6 }); const dk = M(0x5a4a2a);
    g.add(mesh(new THREE.TorusGeometry(0.64, 0.06, 6, 20), br, 0, 0.82, 0, Math.PI / 2)); for(const a of [0.6, 2.2, 3.8, 5.4]) g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 6), br, Math.sin(a) * 0.5, 0.97, Math.cos(a) * 0.5));
    const dial = new THREE.Group(); dial.position.y = 1.12; dial.rotation.x = 0.3; g.add(dial); dial.add(mesh(new THREE.CylinderGeometry(0.56, 0.6, 0.08, 24), br, 0, 0, 0)); dial.add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.09, 24), face, 0, 0.005, 0));
    for(let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; const tk = mesh(new THREE.BoxGeometry(i % 3 ? 0.03 : 0.05, 0.02, i % 3 ? 0.1 : 0.16), dk, Math.sin(a) * 0.4, 0.055, Math.cos(a) * 0.4); tk.rotation.y = a; dial.add(tk); }
    const tri = new THREE.Shape(); tri.moveTo(0, 0); tri.lineTo(0.42, 0); tri.lineTo(0, 0.42); tri.lineTo(0, 0); const gn = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 0.04, bevelEnabled: false }), br); gn.position.set(-0.02, 0.04, -0.2); gn.rotation.y = -Math.PI / 2; gn.castShadow = true; dial.add(gn);
    const sh = mesh(new THREE.BoxGeometry(0.035, 0.012, 0.36), dk, 0, 0.055, 0.18); const shG = new THREE.Group(); shG.add(sh); dial.add(shG);
    g.userData.efx = t => { shG.rotation.y = -t * 0.6; }; g.scale.setScalar(k.small ? 0.8 : k.big ? 1.1 : 0.92); return { bone: 'head', obj: g, glint: true }; },
  lotushat: (k) => { const g = new THREE.Group(); const lf = M(k.c || 0x4aa88a, { roughness: 0.7 }); lf.side = THREE.DoubleSide; const dk = M(0x2a6a54, { roughness: 0.8 }); const pk = M(k.c2 || 0xffb8d0, { roughness: 0.6 }); pk.side = THREE.DoubleSide;
    g.add(mesh(new THREE.TorusGeometry(0.6, 0.07, 6, 20), dk, 0, 0.72, 0, Math.PI / 2));
    const leaf = new THREE.Group(); leaf.position.y = 0.92; leaf.rotation.x = 0.32; leaf.rotation.z = 0.08; g.add(leaf);
    leaf.add(mesh(new THREE.CylinderGeometry(1.0, 0.92, 0.09, 26, 1, false, 0.3, Math.PI * 2 - 0.6), lf, 0, 0, 0));
    leaf.add(mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.14, 20), lf, 0, 0.08, 0));
    for(let i = 0; i < 7; i++){ const a = 0.3 + (i + 0.5) / 7 * (Math.PI * 2 - 0.6); const v = mesh(new THREE.BoxGeometry(0.62, 0.012, 0.03), dk, Math.sin(a) * 0.52, 0.035, Math.cos(a) * 0.52); v.rotation.y = a + Math.PI / 2; leaf.add(v); }
    const fl = new THREE.Group(); fl.position.set(0.2, 0.12, 0.1); leaf.add(fl); const petals = [];
    for(let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2; const pt = mesh(new THREE.SphereGeometry(0.19, 8, 6), pk, Math.cos(a) * 0.14, 0.14, Math.sin(a) * 0.14); pt.scale.set(0.55, 1.2, 0.4); pt.rotation.set(Math.sin(a) * 0.5, -a, -Math.cos(a) * 0.5); fl.add(pt); petals.push(pt); }
    fl.add(mesh(new THREE.SphereGeometry(0.09, 8, 6), glowM(0xffe08a), 0, 0.16, 0));
    g.userData.efx = t => { fl.rotation.y = Math.sin(t * 0.8) * 0.3; leaf.rotation.z = 0.08 + Math.sin(t * 1.1) * 0.025; };
    g.scale.setScalar(k.small ? 0.72 : k.big ? 1.0 : 0.86); return { bone: 'head', obj: g, glint: true }; },
  nightcap: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x5a6ad8, { roughness: 0.95 }); const w = M(0xf8f4ec, { roughness: 1 }); g.add(mesh(new THREE.TorusGeometry(0.6, 0.11, 8, 22), w, 0, 0.66, 0, Math.PI / 2 - 0.1));
    const segs = []; let par = g; let y0 = 0.7; for(let i = 0; i < 5; i++){ const r0 = 0.58 * (1 - i / 5.2), r1 = 0.58 * (1 - (i + 1) / 5.2); const sg = new THREE.Group(); sg.position.y = i === 0 ? y0 : 0.24; const cy = mesh(new THREE.CylinderGeometry(r1, r0, 0.26, 14), i % 2 ? w : m, 0, 0.12, 0); sg.add(cy); par.add(sg); segs.push(sg); par = sg; sg.rotation.z = i === 0 ? -0.15 : -0.5; sg.rotation.x = -0.08; }
    const pom = mesh(new THREE.IcosahedronGeometry(0.15, 1), glowM(k.c2 || 0xfff0b0), 0, 0.3, 0); par.add(pom);
    g.userData.efx = t => { segs.forEach((sg, i) => { sg.rotation.z = (i === 0 ? -0.15 : -0.5) + Math.sin(t * 1.6 + i * 0.6) * 0.06; }); pom.rotation.y = t * 2; }; g.scale.setScalar(k.small ? 0.85 : k.big ? 1.15 : 1); return { bone: 'head', obj: g, glint: true }; },
  // 혜성 왕관: 금빛 별 왕관 위를 꼬리 달린 혜성이 빙빙 돌아요
  cometcrown: (k) => { const g = new THREE.Group(); const gd = M(k.c || 0xffd870, { metalness: 0.7, roughness: 0.25 }); g.add(mesh(new THREE.CylinderGeometry(0.58, 0.62, 0.22, 18, 1, true), gd, 0, 0.78, 0));
    for(let i = 0; i < 5; i++){ const a = i / 5 * Math.PI * 2 + Math.PI / 2; g.add(mesh(new THREE.OctahedronGeometry(0.13), gd, Math.cos(a) * 0.6, 1.0, Math.sin(a) * 0.6, 0, 0, 0, [0.6, 1.4, 0.3])); }
    const piv = new THREE.Group(); piv.position.y = 1.35; g.add(piv); const head = mesh(new THREE.IcosahedronGeometry(0.16, 1), glowM(0xfff0b0), 0.85, 0, 0); piv.add(head); const tl = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.9, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd870, transparent: true, opacity: 0.6, depthWrite: false })); tl.position.set(0.85, 0, -0.45); tl.rotation.x = Math.PI / 2; piv.add(tl);
    g.userData.efx = t => { piv.rotation.y = -t * 1.6; }; return { bone: 'head', obj: g, glint: true }; },
  // 별지기 모자: 둥근 남색 모자에 금빛 별 띠·앞에 초승달 배지, 오른눈에 놋쇠 외눈 렌즈
  stargazer: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x2a3060); const gd = M(k.c2 || 0xffd870, { metalness: 0.6, roughness: 0.3 });
    g.add(mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.06, 20), m, 0, 0.74, 0)); g.add(mesh(new THREE.SphereGeometry(0.6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 0.74, 0, 0, 0, 0, [1, 0.75, 1])); g.add(mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.09, 18), gd, 0, 0.8, 0));
    const st = []; for(let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2; const s2 = mesh(new THREE.OctahedronGeometry(0.06), glowM(0xfff0b0), Math.cos(a) * 0.64, 0.8, Math.sin(a) * 0.64); g.add(s2); st.push(s2); }
    const moon = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 6, 14, Math.PI * 1.3), gd); moon.position.set(0, 0.98, 0.5); moon.rotation.z = 0.8; g.add(moon);
    if(!k.big){ g.add(mesh(new THREE.TorusGeometry(0.11, 0.025, 6, 16), gd, 0.22, 0.3, 0.6)); g.add(mesh(new THREE.CircleGeometry(0.1, 14), new THREE.MeshStandardMaterial({ color: 0x9ad8ff, transparent: true, opacity: 0.45, roughness: 0.1 }), 0.22, 0.3, 0.61)); }
    g.userData.efx = t => { st.forEach((s2, i) => { s2.scale.setScalar(0.7 + Math.max(0, Math.sin(t * 3 + i * 1.3)) * 0.6); }); }; if(k.big) g.scale.setScalar(1.15); return { bone: 'head', obj: g, glint: true }; },
  // 망원경 등짐: 등에 비스듬히 멘 놋쇠 망원경과 접은 삼각대
  scopepack: (k) => { const g = new THREE.Group(); const br = M(k.c || 0xc8963a, { metalness: 0.65, roughness: 0.3 }); const wd = M(0x5a3a2a); const tube = new THREE.Group(); tube.rotation.z = 0.7;
    tube.add(mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.9, 10), br, 0, 0, 0)); tube.add(mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 10), M(0x2a3060), 0, 0.2, 0)); tube.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.3, 8), br, 0, -0.55, 0)); tube.add(mesh(new THREE.CircleGeometry(0.11, 12), glowM(0x9ad8ff), 0, 0.451, 0, -Math.PI / 2)); g.add(tube);
    for(const sx of [-0.12, 0, 0.12]) g.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.75, 5), wd, sx, -0.05, -0.08, 0, 0, sx));
    g.position.set(0, 0.25, -0.5); if(k.big) g.scale.setScalar(1.3); return { bone: 'chest', obj: g }; },
  // 오로라 화관: 머리에 두른 얼음 결정 고리와 뒤로 흐르는 초록·보랏빛 오로라 띠 두 가닥
  aurorawreath: (k) => { const g = new THREE.Group(); const im = new THREE.MeshStandardMaterial({ color: k.c || 0xd8f4ff, emissive: 0x6ac8e8, emissiveIntensity: 0.35, roughness: 0.15, transparent: true, opacity: 0.92, flatShading: true });
    if(k.cap !== 0){ const fur = M(k.cap || 0xf2f6fa, { roughness: 1 }); g.add(mesh(new THREE.SphereGeometry(0.66, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), fur, 0, 0.6, -0.02, 0, 0, 0, [1, 0.85, 1])); for(const sx of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.26, 10, 8), fur, sx * 0.6, 0.38, -0.05, 0, 0, 0, [0.6, 1.1, 0.9])); }
    g.add(mesh(new THREE.TorusGeometry(0.6, 0.045, 6, 28), im, 0, 0.7, 0, Math.PI / 2 - 0.12)); for(let i = 0; i < 7; i++){ const a = Math.PI / 2 + (i - 3) * 0.42; const h = i === 3 ? 0.42 : i % 2 ? 0.2 : 0.3; g.add(mesh(new THREE.ConeGeometry(0.06, h, 5), im, Math.cos(a) * 0.6, 0.74 + h / 2, Math.sin(a) * 0.6, Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2)); }
    const rib = []; for(const [i, col] of [[0, 0x5affb0], [1, 0xb08cff]].map((c, j) => [j, c[1]])){ const geo = new THREE.PlaneGeometry(0.24, 1.4, 1, 10); geo.translate(0, -0.7, 0); const m = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.2, transparent: true, opacity: 0.95, toneMapped: false, side: THREE.DoubleSide, roughness: 0.4 }); const r = new THREE.Mesh(geo, m); r.position.set((i ? 0.2 : -0.2), 0.95, -0.62); r.rotation.x = 0.5; g.add(r); rib.push({ r, base: geo.attributes.position.array.slice(), ph: i * 1.9 }); }
    g.userData.efx = t => { for(const R of rib){ const pa = R.r.geometry.attributes.position; for(let j = 0; j < pa.count; j++){ const y = R.base[j * 3 + 1]; pa.array[j * 3] = R.base[j * 3] + Math.sin(y * 4 + t * 3 + R.ph) * 0.08 * -y; pa.array[j * 3 + 2] = R.base[j * 3 + 2] + Math.sin(y * 3 + t * 2.4 + R.ph) * 0.1 * -y; } pa.needsUpdate = true; } };
    if(k.big) g.scale.setScalar(1.15); return { bone: 'head', obj: g, glint: true }; },
  // 얼음 등짐: 등에 멘 가죽 끈과 빛나는 얼음 결정 덩어리, 옆에 매단 작은 얼음 피켈
  icepack: (k) => { const g = new THREE.Group(); const lth = M(0x5a4a3a); const cm = new THREE.MeshStandardMaterial({ color: k.c || 0x9fe8ff, emissive: k.c || 0x9fe8ff, emissiveIntensity: 0.55, roughness: 0.15, transparent: true, opacity: 0.9, flatShading: true });
    g.add(mesh(new THREE.BoxGeometry(0.46, 0.42, 0.14), lth, 0, 0, 0)); for(const [x, y, h, rz] of [[-0.12, 0.2, 0.5, 0.3], [0.06, 0.24, 0.66, -0.1], [0.18, 0.16, 0.38, -0.4]]){ const c = mesh(new THREE.OctahedronGeometry(0.13), cm, x, y + h / 2, -0.02, 0, 0, rz, [0.7, h * 2.4, 0.7]); g.add(c); }
    const ax = new THREE.Group(); ax.position.set(-0.3, -0.05, 0.02); ax.rotation.z = 0.4; ax.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 5), lth, 0, 0, 0)); ax.add(mesh(new THREE.BoxGeometry(0.28, 0.05, 0.04), M(0xc8d8e8, { metalness: 0.7, roughness: 0.3 }), 0.06, 0.3, 0)); g.add(ax);
    g.position.set(0, 0.3, -0.62); if(k.big) g.scale.setScalar(1.3); return { bone: 'chest', obj: g }; },
  // 유리 조각 고리: 머리 위를 도는 빛나는 유리 조각들
  shardhalo: (k) => { const piv = new THREE.Group(); piv.position.y = k.y || 1.35; const n = k.n || 6; const gm = new THREE.MeshStandardMaterial({ color: k.c || 0xb8f0ff, emissive: k.c || 0xb8f0ff, emissiveIntensity: 0.6, roughness: 0.1, transparent: true, opacity: 0.85, flatShading: true }); const sh = [];
    for(let i = 0; i < n; i++){ const a = i / n * Math.PI * 2; const c = mesh(new THREE.OctahedronGeometry(0.09 + (i % 2) * 0.04), gm, Math.cos(a) * (k.r || 0.8), 0, Math.sin(a) * (k.r || 0.8), 0, 0, 0, [0.6, 1.8, 0.6]); piv.add(c); sh.push(c); }
    piv.scale.setScalar(k.big ? 1.6 : k.small ? 0.75 : 1); piv.userData.efx = t => { piv.rotation.y = -t * 0.8; sh.forEach((c, i) => { c.position.y = Math.sin(t * 2 + i * 1.3) * 0.1; c.rotation.y = t * 2 + i; }); }; return { wrap: true, obj: piv, glint: true }; },
  // 등불 장대: 등에 멘 긴 장대와 가로대에 매단 작은 초롱 둘
  lanternpole: (k) => { const g = new THREE.Group(); const wd = M(k.c || 0x6a3a2a); const lm = glowM(k.c2 || 0xff6a3a); const gd = M(0xd8a040, { metalness: 0.5 });
    g.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.9, 6), wd, 0, 0.3, 0)); g.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.8, 5), wd, 0, 1.2, 0, 0, 0, Math.PI / 2));
    const ls = []; for(const sd of [-1, 1]){ const l = new THREE.Group(); l.position.set(sd * 0.36, 1.12, 0); l.add(mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.14, 3), gd, 0, -0.07, 0)); l.add(mesh(new THREE.SphereGeometry(0.11, 10, 8), lm, 0, -0.24, 0, 0, 0, 0, [1, 1.25, 1])); l.add(mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.03, 8), gd, 0, -0.1, 0)); g.add(l); ls.push(l); }
    g.userData.efx = t => { ls.forEach((l, i) => { l.rotation.z = Math.sin(t * 1.7 + i * 2) * 0.2; }); };
    g.position.set(-0.1, 0.45, -0.45); g.rotation.set(0.1, 0, -0.35); if(k.big) g.scale.setScalar(1.5); return { bone: 'chest', obj: g, glint: true }; },
  // 이끼 언덕 모자: 거인 등처럼 둥근 이끼 덮인 흙 모자에 조약돌·새싹·작은 버섯
  mosshat: (k) => { const g = new THREE.Group(); const moss = M(k.c || 0x5a8a3a, { roughness: 0.95 }); const soil = M(k.c2 || 0x6a4a30, { roughness: 0.95 }); const peb = M(0x9a9a8a); const lf = M(0x8ad86a); lf.side = THREE.DoubleSide;
    g.add(mesh(new THREE.CylinderGeometry(0.78, 0.82, 0.14, 14), soil, 0, 0.68, 0)); g.add(mesh(new THREE.SphereGeometry(0.76, 14, 9, 0, Math.PI * 2, 0, Math.PI / 2), moss, 0, 0.72, 0, 0, 0, 0, [1, 0.62, 1]));
    for(const [x, z, sc] of [[0.42, 0.3, 0.1], [-0.38, 0.36, 0.08], [0.1, -0.5, 0.11], [-0.5, -0.2, 0.07]]) g.add(mesh(new THREE.DodecahedronGeometry(sc, 0), peb, x, 0.82, z));
    for(const [x, z, r] of [[0.12, 0.05, 0.3], [-0.16, -0.1, -0.4]]){ g.add(mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.26, 5), moss, x, 1.26, z, 0, 0, r)); for(const sd of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.12, 7, 5), lf, x + sd * 0.11 + Math.sin(r) * -0.1, 1.38, z, 0, 0, sd * 0.6, [1, 0.25, 0.6])); }
    const cap = M(0xd85a4a); g.add(mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.12, 6), M(0xf4ead8), -0.46, 0.98, 0.18)); g.add(mesh(new THREE.SphereGeometry(0.1, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), cap, -0.46, 1.03, 0.18));
    if(k.lift) g.position.y = 0.2; g.scale.setScalar(k.big ? 1.15 : k.small ? 0.78 : 0.88); return { bone: 'head', obj: g }; },
  // 거인 조약돌 등짐: 등에 멘 이끼 바위, 바위 틈에서 어린 나무가 자라요
  stonepack: (k) => { const g = new THREE.Group(); const rk = M(k.c || 0x8a8a7a, { roughness: 0.95 }); const moss = M(k.c2 || 0x5a9a3a, { roughness: 0.95 }); const strap = M(0x5a3a22);
    const rock = mesh(new THREE.DodecahedronGeometry(0.34, 0), rk, 0, 0.05, 0, 0.3, 0.4, 0, [1, 0.85, 0.75]); g.add(rock); g.add(mesh(new THREE.SphereGeometry(0.3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2.4), moss, 0, 0.16, 0, 0, 0, 0, [1.05, 0.55, 0.85]));
    for(const sd of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.06, 0.62, 0.05), strap, sd * 0.2, 0.05, 0.2));
    const tree = new THREE.Group(); tree.add(mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.4, 5), strap, 0, 0.2, 0)); for(const [y, r] of [[0.42, 0.16], [0.56, 0.12]]) tree.add(mesh(new THREE.IcosahedronGeometry(r, 0), M(0x6ac04a), 0, y, 0)); tree.position.set(0.1, 0.3, -0.02); g.add(tree);
    g.userData.efx = t => { tree.rotation.z = Math.sin(t * 1.3) * 0.08; };
    g.position.set(0, 0.1, -0.46); if(k.big) g.scale.setScalar(1.45); return { bone: 'chest', obj: g, glint: true }; },
  // 태엽 실크해트: 작은 실크해트 옆에 금빛 태엽 열쇠가 돌아가요
  tophat: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x3a2a4a, { roughness: 0.5 }); const gold = M(k.c2 || 0xe8c860, { metalness: 0.6, roughness: 0.3 }); const band = M(0xd88aa8);
    g.add(mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.07, 20), m, 0, 0.74, 0)); g.add(mesh(new THREE.CylinderGeometry(0.5, 0.54, 0.55, 18), m, 0, 1.02, 0)); g.add(mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.14, 18), band, 0, 0.84, 0));
    const key = new THREE.Group(); key.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 6), gold, 0, 0, 0, 0, 0, Math.PI / 2)); for(const sd of [-1, 1]) key.add(mesh(new THREE.TorusGeometry(0.1, 0.03, 5, 10), gold, 0.18, sd * 0.1, 0)); key.position.set(0.6, 1.02, 0); g.add(key);
    const note = mesh(new THREE.SphereGeometry(0.07, 7, 5), gold, -0.38, 0.94, 0.42); g.add(note); g.add(mesh(new THREE.BoxGeometry(0.025, 0.2, 0.025), gold, -0.32, 1.04, 0.42));
    g.userData.efx = t => { key.rotation.x = t * 3; }; g.scale.setScalar(k.big ? 1.05 : k.small ? 0.7 : 0.78); return { bone: 'head', obj: g, glint: true }; },
  // 등에 멘 오르골 상자: 뚜껑이 살짝 열리고 작은 발레 인형이 빙글, 옆 태엽이 돌아가요
  musicbox: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xd88aa8, { roughness: 0.5 }); const gold = M(k.c2 || 0xe8c860, { metalness: 0.6, roughness: 0.3 });
    g.add(mesh(new THREE.BoxGeometry(0.56, 0.36, 0.34), m, 0, 0, 0)); g.add(mesh(new THREE.BoxGeometry(0.6, 0.04, 0.38), gold, 0, 0.19, 0)); g.add(mesh(new THREE.BoxGeometry(0.6, 0.04, 0.38), gold, 0, -0.19, 0));
    const lid = mesh(new THREE.BoxGeometry(0.56, 0.05, 0.34), m, 0, 0.36, -0.12, -0.9); g.add(lid);
    const doll = new THREE.Group(); doll.add(mesh(new THREE.ConeGeometry(0.1, 0.16, 8), M(0xffffff), 0, 0.03, 0)); doll.add(mesh(new THREE.SphereGeometry(0.045, 6, 5), M(0xf0d0b8), 0, 0.15, 0)); doll.position.set(0, 0.25, 0.02); g.add(doll);
    const key = new THREE.Group(); key.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 6), gold, 0, 0, 0, 0, 0, Math.PI / 2)); for(const sd of [-1, 1]) key.add(mesh(new THREE.TorusGeometry(0.07, 0.025, 5, 10), gold, 0.1, sd * 0.07, 0)); key.position.set(0.32, 0, 0); g.add(key);
    g.userData.efx = t => { doll.rotation.y = t * 2.5; key.rotation.x = t * 2; };
    g.position.set(0, 0.12, -0.44); if(k.big) g.scale.setScalar(1.45); return { bone: 'chest', obj: g, glint: true }; },
  // 광대 모자: 두 갈래로 늘어진 천 끝에 금빛 방울, 이마 띠
  jesterhat: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x5a3aa8, { roughness: 0.6 }); const m2 = M(0xffffff, { roughness: 0.6 }); const bell = M(k.c2 || 0xffd040, { metalness: 0.5, roughness: 0.3 });
    g.add(mesh(new THREE.CylinderGeometry(0.66, 0.7, 0.18, 16), m2, 0, 0.74, 0)); g.add(mesh(new THREE.SphereGeometry(0.62, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 0.8, 0, 0, 0, 0, [1, 0.55, 1]));
    const bells = []; for(const sd of [-1, 1]){ const arm = new THREE.Group(); arm.position.set(sd * 0.3, 1.0, 0); arm.rotation.z = sd * -0.9; g.add(arm);
      const c1 = mesh(new THREE.ConeGeometry(0.24, 0.7, 10), sd < 0 ? m : M(0xff8ab8, { roughness: 0.6 }), 0, 0.3, 0); arm.add(c1); const tip = new THREE.Group(); tip.position.y = 0.62; tip.rotation.z = sd * 1.6; arm.add(tip);
      tip.add(mesh(new THREE.ConeGeometry(0.12, 0.38, 8), sd < 0 ? m : M(0xff8ab8, { roughness: 0.6 }), 0, 0.15, 0)); const b = mesh(new THREE.SphereGeometry(0.09, 8, 6), bell, 0, 0.36, 0); tip.add(b); bells.push(tip); }
    g.userData.efx = t => { bells.forEach((b, i) => { b.rotation.x = Math.sin(t * 3 + i * 2) * 0.25; }); };
    if(k.lift) g.position.y = 0.2; g.scale.setScalar(k.big ? 1.15 : k.small ? 0.8 : 0.92); return { bone: 'head', obj: g, glint: true }; },
  // 주름 깃: 목에 두른 흰 레이스 주름 칼라
  ruff: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xffffff, { roughness: 0.6 }); const m2 = M(k.c2 || 0xffd8f0, { roughness: 0.6 });
    for(let i = 0; i < 14; i++){ const a = i / 14 * Math.PI * 2; g.add(mesh(new THREE.ConeGeometry(0.11, 0.28, 5), i % 2 ? m : m2, Math.cos(a) * 0.44, 0, Math.sin(a) * 0.44, 0, -a, Math.PI / 2)); }
    g.position.set(0, -0.17, 0.02); g.scale.setScalar(k.big ? 1.3 : k.small ? 0.8 : 1); return { bone: 'head', obj: g }; },
  // 비 모자: 뒤가 길게 내려온 둥근 방수 모자(사우웨스터)
  raincap: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xffd040, { roughness: 0.35 }); m.side = THREE.DoubleSide;
    g.add(mesh(new THREE.SphereGeometry(0.64, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 0.72, 0, 0, 0, 0, [1, 0.62, 1]));
    g.add(mesh(new THREE.RingGeometry(0.5, 0.92, 20), m, 0, 0.71, -0.1, -Math.PI / 2 + 0.12, 0, 0, [1, 1.2, 1]));
    g.add(mesh(new THREE.TorusGeometry(0.65, 0.04, 5, 18), M(0x2a2a2a, { roughness: 0.6 }), 0, 0.73, 0, Math.PI / 2, 0, 0));
    g.scale.setScalar(k.big ? 1.15 : k.small ? 0.9 : 1); return { bone: 'head', obj: g }; },
  // 비옷: 어깨부터 허리까지 덮는 반짝이는 판초, 앞 단추와 테두리
  raincoat: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xffd040, { roughness: 0.25, metalness: 0.05 }); m.side = THREE.DoubleSide; const tr = M(k.c2 || 0xffffff, { roughness: 0.4 });
    g.add(mesh(new THREE.CylinderGeometry(0.42, 0.66, 0.55, 18, 1, true), m, 0, (k.y || 0) - 0.02, 0));
    g.add(mesh(new THREE.TorusGeometry(0.66, 0.035, 5, 24), tr, 0, (k.y || 0) - 0.29, 0, Math.PI / 2, 0, 0));
    for(let i = 0; i < 3; i++) g.add(mesh(new THREE.SphereGeometry(0.04, 6, 4), tr, 0, (k.y || 0) + 0.14 - i * 0.15, 0.47 + i * 0.06));
    return { bone: 'chest', obj: g }; },
  // 어깨에 멘 펼친 우산(줄무늬 갓, 휜 손잡이), 빗방울이 갓 끝에서 떨어져요
  umbrella: (k) => { const g = new THREE.Group(); const a = M(k.c || 0x4a8ad8, { roughness: 0.5 }); a.side = THREE.DoubleSide; const b = M(k.c2 || 0xfff4e8, { roughness: 0.5 }); b.side = THREE.DoubleSide; const stick = M(0x5a3a2a, { roughness: 0.6 });
    const u = new THREE.Group(); u.position.set(-0.45, 0.2, -0.35); u.rotation.set(-0.35, 0, 0.3); g.add(u);
    u.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 6), stick, 0, 0.8, 0));
    for(let i = 0; i < 8; i++) u.add(mesh(new THREE.ConeGeometry(0.85, 0.4, 8, 1, true, i * Math.PI / 4, Math.PI / 4), i % 2 ? a : b, 0, 1.6, 0));
    u.add(mesh(new THREE.SphereGeometry(0.05, 6, 4), M(0xffd040, { metalness: 0.5 }), 0, 1.82, 0));
    const drops = []; const dm = glowM(0xc8e8ff); for(let i = 0; i < 3; i++){ const d = mesh(new THREE.SphereGeometry(0.035, 5, 4), dm, Math.cos(i * 2.1) * 0.8, 1.4, Math.sin(i * 2.1) * 0.8); u.add(d); drops.push(d); }
    g.userData.efx = t => { drops.forEach((d, i) => { d.position.y = 1.4 - ((t * 0.9 + i * 0.33) % 1) * 1.0; }); u.rotation.y = Math.sin(t * 0.7) * 0.15; };
    if(k.big) g.scale.setScalar(1.25); return { bone: 'chest', obj: g, glint: true }; },
  // 프로펠러 모자: 조각 색 비니 꼭대기에서 빙글 도는 프로펠러
  propcap: (k) => { const g = new THREE.Group(); const c1 = M(k.c || 0xff7a4a, { roughness: 0.6 }), c2 = M(k.c2 || 0x4ab8ff, { roughness: 0.6 }); const y = M(0xffd040, { roughness: 0.5 });
    for(let i = 0; i < 6; i++) g.add(mesh(new THREE.SphereGeometry(0.64, 8, 8, i * Math.PI / 3, Math.PI / 3, 0, Math.PI / 2), i % 2 ? c1 : c2, 0, 0.7, 0, 0, 0, 0, [1, 0.7, 1]));
    g.add(mesh(new THREE.CylinderGeometry(0.66, 0.67, 0.12, 18), y, 0, 0.72, 0)); g.add(mesh(new THREE.BoxGeometry(0.5, 0.04, 0.3), c2, 0, 0.7, 0.6, 0.2, 0, 0));
    const prop = new THREE.Group(); prop.position.y = 1.3; g.add(prop); g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.26, 6), y, 0, 1.18, 0));
    for(const sd of [-1, 1]) prop.add(mesh(new THREE.BoxGeometry(0.62, 0.04, 0.16), sd < 0 ? c1 : c2, sd * 0.32, 0, 0, 0.3 * sd, 0, 0)); prop.add(mesh(new THREE.SphereGeometry(0.08, 8, 6), y, 0, 0.03, 0));
    g.userData.efx = t => { prop.rotation.y = t * 9; };
    g.scale.setScalar(k.big ? 1.15 : k.small ? 0.85 : 1); return { bone: 'head', obj: g, glint: true }; },
  // 비행 모자: 귀덮개 달린 가죽 모자, 이마 위로 올린 동그란 고글
  aviatorcap: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x8a5a3a, { roughness: 0.7 }); const rim = M(0xd8c8a8, { roughness: 0.8 }); const metal = M(0xc8a060, { metalness: 0.6, roughness: 0.3 }); const lens = glowM(k.c2 || 0x9fe0ff);
    g.add(mesh(new THREE.SphereGeometry(0.66, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), m, 0, 0.62, -0.02, 0, 0, 0, [1, 0.8, 1.02]));
    for(const sd of [-1, 1]){ g.add(mesh(new THREE.SphereGeometry(0.22, 8, 6), m, sd * 0.6, 0.38, -0.02, 0, 0, 0, [0.5, 1.2, 0.9])); g.add(mesh(new THREE.SphereGeometry(0.1, 6, 4), rim, sd * 0.66, 0.38, -0.02, 0, 0, 0, [0.4, 0.8, 0.8]));
      g.add(mesh(new THREE.TorusGeometry(0.15, 0.05, 6, 14), metal, sd * 0.2, 0.86, 0.48, -0.5, 0, 0)); g.add(mesh(new THREE.CircleGeometry(0.13, 12), lens, sd * 0.2, 0.86, 0.49, -0.5, 0, 0)); }
    g.add(mesh(new THREE.TorusGeometry(0.64, 0.035, 5, 20), M(0x3a2a22), 0, 0.82, 0, Math.PI / 2 - 0.5, 0, 0));
    g.scale.setScalar(k.big ? 1.15 : k.small ? 0.85 : 1); return { bone: 'head', obj: g }; },
  // 꽃잎 열기구 가방: 등에 매단 작은 줄무늬 열기구와 바구니
  balloonpack: (k) => { const g = new THREE.Group(); const a = M(k.c || 0xff8ab8, { roughness: 0.5 }), b = M(k.c2 || 0xffd040, { roughness: 0.5 }); const rope = new THREE.LineBasicMaterial({ color: 0x8a6a4a });
    const bl = new THREE.Group(); bl.position.set(0.1, 1.55, -0.55); g.add(bl);
    for(let i = 0; i < 8; i++) bl.add(mesh(new THREE.SphereGeometry(0.42, 8, 10, i * Math.PI / 4, Math.PI / 4), i % 2 ? a : b, 0, 0, 0, 0, 0, 0, [1, 1.15, 1]));
    bl.add(mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.14, 8), M(0xb88a5a, { roughness: 0.9 }), 0, -0.68, 0));
    for(const [x, z] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]]) bl.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x * 2.6, -0.4, z * 2.6), new THREE.Vector3(x, -0.62, z)]), rope));
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0.1, 0.85, -0.55), new THREE.Vector3(0.05, 0.1, -0.3)]), rope));
    g.userData.efx = t => { bl.position.y = 1.55 + Math.sin(t * 1.4) * 0.07; bl.rotation.z = Math.sin(t * 0.9) * 0.08; };
    if(k.big) g.scale.setScalar(1.25); return { bone: 'chest', obj: g, glint: true }; },
  // 비뚤어진 작은 금관: 뾰족한 다섯 꼭지와 붉은 보석
  goldcrown: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xffc830, { metalness: 0.7, roughness: 0.25 }); const gem = glowM(k.c2 || 0xd8384a);
    g.add(mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.16, 16, 1, true), m, 0, 0, 0)); g.add(mesh(new THREE.TorusGeometry(0.43, 0.03, 5, 18), m, 0, -0.08, 0, Math.PI / 2, 0, 0));
    for(let i = 0; i < 5; i++){ const a = i / 5 * Math.PI * 2; g.add(mesh(new THREE.ConeGeometry(0.08, 0.22, 4), m, Math.cos(a) * 0.42, 0.18, Math.sin(a) * 0.42)); g.add(mesh(new THREE.SphereGeometry(0.03, 5, 4), m, Math.cos(a) * 0.42, 0.3, Math.sin(a) * 0.42)); }
    g.add(mesh(new THREE.OctahedronGeometry(0.07, 0), gem, 0, 0.01, 0.44));
    g.position.set(0.08, 0.98, 0); g.rotation.z = -0.22; g.scale.setScalar(k.big ? 1.35 : k.small ? 0.8 : 1); return { bone: 'head', obj: g }; },
  // 금화 자루: 등에 멘 불룩한 자루, 열린 입구로 금화가 반짝
  coinsack: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x8a5a3a, { roughness: 0.9 }); const coin = M(k.c2 || 0xffd040, { metalness: 0.7, roughness: 0.25 });
    g.add(mesh(new THREE.SphereGeometry(0.36, 12, 10), m, 0, 0.1, -0.5, 0, 0, 0, [1, 1.1, 0.8])); g.add(mesh(new THREE.TorusGeometry(0.14, 0.04, 5, 10), M(0xc8a060), 0, 0.5, -0.5, Math.PI / 2, 0, 0));
    for(let i = 0; i < 5; i++) g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 10), coin, -0.08 + i * 0.04, 0.55 + (i % 2) * 0.03, -0.5 + (i % 3 - 1) * 0.04, 0.4 * (i - 2), 0, 0.3));
    if(k.small) g.scale.setScalar(0.8); return { bone: 'chest', obj: g }; },
  // 제과장 모자: 띠 + 부풀어 오른 윗부분(구름 뭉치), 앞에 별사탕 배지
  chefhat: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xfff8f4, { roughness: 0.85 }); const band = M(k.c2 || 0xff7ab8, { roughness: 0.6 });
    g.add(mesh(new THREE.CylinderGeometry(0.5, 0.52, 0.26, 16), m, 0, 0, 0)); g.add(mesh(new THREE.CylinderGeometry(0.525, 0.53, 0.08, 16), band, 0, -0.09, 0));
    g.add(mesh(new THREE.SphereGeometry(0.42, 12, 10), m, 0, 0.36, 0, 0, 0, 0, [1.15, 0.8, 1.15]));
    for(let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2; g.add(mesh(new THREE.SphereGeometry(0.24, 10, 8), m, Math.cos(a) * 0.34, 0.3 + (i % 2) * 0.05, Math.sin(a) * 0.34)); }
    g.add(mesh(new THREE.OctahedronGeometry(0.09, 0), glowM(0xffd040), 0, 0.02, 0.53));
    g.position.set(0, 0.92, 0); g.scale.set(k.small ? 0.72 : 0.9, k.small ? 0.62 : 0.78, k.small ? 0.72 : 0.9); return { bone: 'head', obj: g }; },
  // 제과장 흰 상의: 두 줄 분홍 단추, 목에 분홍 스카프, 앞에 짧은 분홍 앞치마
  chefcoat: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xfff8f4, { roughness: 0.8 }); m.side = THREE.DoubleSide; const p = M(k.c2 || 0xff7ab8, { roughness: 0.5 });
    g.add(mesh(new THREE.CylinderGeometry(0.44, 0.62, 0.62, 18, 1, true), m, 0, -0.04, 0));
    g.add(mesh(new THREE.TorusGeometry(0.4, 0.07, 6, 18), p, 0, 0.27, 0, Math.PI / 2, 0, 0));
    for(let i = 0; i < 3; i++) for(const sd of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.04, 6, 4), p, sd * 0.12, 0.14 - i * 0.14, 0.47 + i * 0.045));
    g.add(mesh(new THREE.CylinderGeometry(0.635, 0.66, 0.3, 18, 1, true, -0.9, 1.8), p, 0, -0.42, 0));
    return { bone: 'chest', obj: g }; },
  // 양봉 모자: 넓은 챙 + 둥근 윗부분 + 얼굴 앞 성긴 그물 베일(반투명, 눈은 보이게)
  beehat: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xfff4d8, { roughness: 0.85 }); m.side = THREE.DoubleSide; const net = new THREE.MeshStandardMaterial({ color: k.c2 || 0x3a3a3a, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false, roughness: 1 });
    g.add(mesh(new THREE.SphereGeometry(0.44, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 0.02, 0, 0, 0, 0, [1, 0.8, 1])); g.add(mesh(new THREE.RingGeometry(0.42, 0.82, 22), m, 0, 0.02, 0, -Math.PI / 2, 0, 0));
    g.add(mesh(new THREE.TorusGeometry(0.44, 0.04, 5, 20), M(0xf0b830), 0, 0.06, 0, Math.PI / 2, 0, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.34, 22, 1, true, -1.2, 2.4), net, 0, -0.16, 0));
    g.position.set(0, 0.86, 0); g.scale.setScalar(k.small ? 0.8 : 1); return { bone: 'head', obj: g }; },
  // 벌집 배낭: 등에 멘 육각 벌집 덩어리 + 흘러내리는 꿀
  hivepack: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xf0b830, { roughness: 0.5 }); const d = M(k.c2 || 0x8a5a2a, { roughness: 0.8 }); const honey = new THREE.MeshStandardMaterial({ color: 0xffb020, emissive: 0x6a3a00, emissiveIntensity: 0.4, roughness: 0.15, transparent: true, opacity: 0.9 });
    for(let i = 0; i < 7; i++){ const a = i / 6 * Math.PI * 2; const x = i ? Math.cos(a) * 0.17 : 0, y = i ? Math.sin(a) * 0.17 : 0; g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 6), m, x, 0.15 + y, -0.52, Math.PI / 2, 0, 0)); g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.17, 6), i % 3 ? d : honey, x, 0.15 + y, -0.52, Math.PI / 2, 0, 0)); }
    g.add(mesh(new THREE.SphereGeometry(0.05, 6, 4), honey, 0.05, -0.08, -0.46, 0, 0, 0, [1, 1.6, 1]));
    return { bone: 'chest', obj: g }; },
  // 항아리 짐: 등에 멘 흙빛 항아리(목·입술·유약 띠)+멜빵
  jarpack: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xb8643a, { roughness: 0.6 }); const gl = M(k.c2 || 0x3a7a8a, { roughness: 0.2, metalness: 0.1 }); const st = M(0x5a3a22, { roughness: 0.9 });
    const pts = [[0, 0], [0.13, 0.02], [0.2, 0.12], [0.21, 0.24], [0.16, 0.36], [0.09, 0.42], [0.09, 0.47], [0.12, 0.5]].map(([x, y]) => new THREE.Vector2(x, y));
    const jar = new THREE.Mesh(new THREE.LatheGeometry(pts, 14), m); m.side = THREE.DoubleSide; jar.position.set(0, -0.05, -0.55); jar.rotation.x = -0.15; g.add(jar);
    g.add(mesh(new THREE.TorusGeometry(0.205, 0.025, 6, 18), gl, 0, 0.17, -0.565, Math.PI / 2 - 0.15, 0, 0));
    g.add(mesh(new THREE.TorusGeometry(0.15, 0.02, 6, 16), gl, 0, 0.33, -0.585, Math.PI / 2 - 0.15, 0, 0));
    for(const sd of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.05, 0.62, 0.04), st, sd * 0.17, 0.18, -0.2, 0.25, 0, 0));
    if(k.big) g.scale.setScalar(1.25); return { bone: 'chest', obj: g }; },
  // 벚꽃 화관: 머리에 두른 초록 덩굴 고리+다섯 잎 벚꽃 여섯 송이
  sakuracrown: (k) => { const g = new THREE.Group(); const fl = M(k.c || 0xffb8d0, { roughness: 0.6 }); fl.side = THREE.DoubleSide; const vine = M(k.c2 || 0x6aa84a, { roughness: 0.8 }); const ct = M(0xf0d040);
    g.add(mesh(new THREE.TorusGeometry(0.6, 0.045, 6, 22), vine, 0, 0.66, -0.02, Math.PI / 2 - 0.12, 0, 0));
    for(let i = 0; i < 8; i++){ const a = i / 8 * Math.PI * 2; const b = new THREE.Group(); b.position.set(Math.sin(a) * 0.62, 0.68 + Math.cos(a) * 0.07, Math.cos(a) * 0.62); b.lookAt(Math.sin(a) * 2, 0.9, Math.cos(a) * 2); g.add(b);
      for(let p = 0; p < 5; p++){ const pa = p / 5 * Math.PI * 2; const pt = new THREE.Mesh(new THREE.CircleGeometry(0.11, 6), fl); pt.position.set(Math.cos(pa) * 0.1, Math.sin(pa) * 0.1, 0); b.add(pt); } b.add(mesh(new THREE.SphereGeometry(0.035, 5, 4), ct, 0, 0, 0.01)); }
    if(k.big) g.scale.setScalar(1.15); return { bone: 'head', obj: g }; },
  // 얼음 낚싯대: 어깨에 멘 짧은 낚싯대(손잡이+릴)+늘어진 낚싯줄+끝에 매달린 파란 물고기(파닥임)
  fishrod: (k) => { const g = new THREE.Group(); const w = M(k.c || 0x6a4a2a, { roughness: 0.7 }); const fm = M(k.c2 || 0x5ab0e8, { roughness: 0.4, metalness: 0.2 }); const line = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const piv = new THREE.Group(); piv.position.set(-0.28, 0.62, -0.25); piv.rotation.set(0.35, 0, 0.75); g.add(piv);
    piv.add(mesh(new THREE.CylinderGeometry(0.02, 0.035, 1.3, 6), w, 0, 0.4, 0)); piv.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 10), M(0x3a3a42), 0.05, -0.05, 0, 0, 0, Math.PI / 2));
    const hang = new THREE.Group(); hang.position.set(0, 1.05, 0); piv.add(hang); const ln = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.45, 3), line); ln.position.y = -0.22; hang.add(ln);
    const fish = new THREE.Group(); fish.position.y = -0.5; hang.add(fish); const body = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), fm); body.scale.set(0.6, 1.7, 0.4); fish.add(body); const tail = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.12, 3), fm); tail.position.y = -0.19; tail.rotation.x = Math.PI; fish.add(tail);
    if(k.big) g.scale.setScalar(1.25); g.userData.efx = t => { hang.rotation.z = -piv.rotation.z + Math.sin(t * 2.2) * 0.15; fish.rotation.y = Math.sin(t * 9) * 0.5; }; return { bone: 'chest', obj: g, glint: true }; },
  // 털모자: 머리에 꼭 맞는 니트 반구+접힌 골 띠+꼭대기 방울
  beanie: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x3a6ad8, { roughness: 1 }); const b = M(k.c2 || 0xffffff, { roughness: 1, flatShading: true }); m.side = THREE.DoubleSide;
    g.add(mesh(new THREE.SphereGeometry(0.66, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.3), m, 0, 0.5, -0.02, -0.08, 0, 0, [1, 1.05, 1.05]));
    g.add(mesh(new THREE.TorusGeometry(0.6, 0.09, 6, 22), b, 0, 0.62, -0.01, Math.PI / 2 - 0.1, 0, 0));
    g.add(mesh(new THREE.IcosahedronGeometry(0.16, 1), b, 0, 1.22, -0.06));
    if(k.big) g.scale.setScalar(1.15); return { bone: 'head', obj: g }; },
  // 까치: 어깨 위에 앉은 까치(검은 몸+흰 배·어깨깃+긴 꼬리+부리)
  magpie: (k) => { const g = new THREE.Group(); const b = M(k.c || 0x1a1a22, { roughness: 0.5, metalness: 0.2 }); const w = M(0xf8f8f8, { roughness: 0.6 }); const blu = M(0x2a4ab8, { roughness: 0.4, metalness: 0.3 });
    g.add(mesh(new THREE.SphereGeometry(0.16, 10, 8), b, 0, 0, 0, 0, 0, 0, [0.9, 0.9, 1.3])); g.add(mesh(new THREE.SphereGeometry(0.12, 8, 6), w, 0, -0.04, 0.05, 0, 0, 0, [0.9, 0.8, 1.0]));
    g.add(mesh(new THREE.SphereGeometry(0.1, 8, 6), b, 0, 0.12, 0.17)); g.add(mesh(new THREE.ConeGeometry(0.03, 0.1, 4), M(0x2a2a2a), 0, 0.12, 0.29, Math.PI / 2, 0, 0));
    for(const sx of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.09, 6, 4), blu, sx * 0.13, 0.02, -0.02, 0, 0, 0, [0.4, 0.8, 1.3])); for(const sx of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.06, 6, 4), w, sx * 0.15, 0.05, 0.04, 0, 0, 0, [0.4, 0.7, 1.0]));
    g.add(mesh(new THREE.BoxGeometry(0.09, 0.025, 0.55), blu, 0, 0.0, -0.4, -0.35, 0, 0));
    g.scale.setScalar(1.45); g.position.set(0.62, 0.5, 0.08); g.rotation.y = 0.9; return { bone: 'chest', obj: g }; },
  // 창포 머리띠: 이마를 두른 초록 띠+뒤로 솟은 창포 잎 넷+보라 창포꽃
  irisband: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x3a8a4a, { roughness: 0.7 }); m.side = THREE.DoubleSide; const fl = M(k.c2 || 0x8a4ad8, { roughness: 0.6 }); fl.side = THREE.DoubleSide;
    g.add(mesh(new THREE.TorusGeometry(0.6, 0.05, 6, 24), m, 0, 0.55, -0.02, Math.PI / 2 - 0.12, 0, 0));
    for(let i = 0; i < 4; i++){ const a = -0.5 + i * 0.33; g.add(mesh(new THREE.ConeGeometry(0.05, 0.9, 4), m, Math.sin(a) * 0.5, 0.95, -0.5 + Math.abs(a) * 0.1, -0.45, 0, -a * 0.6, [1, 1, 0.3])); }
    for(let i = 0; i < 5; i++){ const a = i / 5 * Math.PI * 2; g.add(mesh(new THREE.SphereGeometry(0.09, 6, 4), fl, 0.42 + Math.cos(a) * 0.09, 0.72 + Math.sin(a) * 0.09, 0.32, 0, 0, 0, [1, 1, 0.4])); }
    g.add(mesh(new THREE.SphereGeometry(0.05, 6, 4), M(0xf8e04a), 0.42, 0.72, 0.35));
    return { bone: 'head', obj: g }; },
  // 도롱이: 어깨부터 등을 덮는 볏짚 비옷(층층 원뿔 껍질+늘어진 짚 가닥)
  doreongi: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xb89a58, { roughness: 1, flatShading: true }); m.side = THREE.DoubleSide; const m2 = M(0x8a7040, { roughness: 1 });
    for(let i = 0; i < 3; i++) g.add(mesh(new THREE.ConeGeometry(0.62 + i * 0.12, 0.42, 14, 1, true, Math.PI * 0.15, Math.PI * 1.7), i % 2 ? m2 : m, 0, 0.32 - i * 0.26, -0.06, 0, Math.PI, 0));
    for(let i = 0; i < 14; i++){ const a = Math.PI * 0.25 + i / 13 * Math.PI * 1.5; g.add(mesh(new THREE.BoxGeometry(0.05, 0.34, 0.02), m, Math.sin(a) * 0.8, -0.48, Math.cos(a) * 0.8 - 0.06, -0.25 * Math.cos(a), a, 0.25 * Math.sin(a))); }
    return { bone: 'chest', obj: g }; },
  // 쥐불 깡통: 옆구리에 철사로 매단 구멍 뚫린 깡통, 안에서 불씨가 빛남
  firecan: (k) => { const g = new THREE.Group(); const tin = M(k.c || 0x9aa0a8, { metalness: 0.6, roughness: 0.35 }); const glow = new THREE.MeshBasicMaterial({ color: 0xffa040, toneMapped: false }); const hole = M(0x1a1a1a);
    g.add(mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.36, 12, 1, true), tin, 0, 0, 0)); g.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.3, 10), glow, 0, 0, 0));
    for(let i = 0; i < 10; i++){ const a = i / 10 * Math.PI * 2; g.add(mesh(new THREE.SphereGeometry(0.03, 5, 4), i % 2 ? hole : glow, Math.cos(a) * 0.2, (i % 3 - 1) * 0.1, Math.sin(a) * 0.2)); }
    g.add(mesh(new THREE.TorusGeometry(0.2, 0.012, 4, 14, Math.PI), tin, 0, 0.18, 0, 0, Math.PI / 2, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 4), M(0x5a5a5a), 0, 0.6, 0));
    g.position.set(0.5, -0.35, 0.15); g.rotation.set(0, 0, 0.15); return { bone: 'chest', obj: g }; },
  // 복건: 설날 아이가 쓰는 검은 천 두건(둥근 정수리+뒤로 늘어진 자락+이마 띠+뒤 끈 둘)
  bokgeon: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x1a1a22, { roughness: 0.75 }); const band = M(k.c2 || 0xd83a3a, { roughness: 0.6 });
    g.add(mesh(new THREE.SphereGeometry(0.66, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 0.52, -0.04, -0.1, 0, 0, [1, 0.95, 1.05]));
    g.add(mesh(new THREE.SphereGeometry(0.3, 10, 6), m, 0, 1.08, -0.2, -0.5, 0, 0, [1.1, 0.5, 0.8]));
    g.add(mesh(new THREE.BoxGeometry(0.9, 0.55, 0.08), m, 0, 0.3, -0.62, 0.15, 0, 0));
    g.add(mesh(new THREE.TorusGeometry(0.645, 0.045, 6, 24), band, 0, 0.56, -0.02, Math.PI / 2 - 0.1, 0, 0));
    for(const sx of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.07, 0.6, 0.03), m, sx * 0.14, 0.2, -0.7, 0.25, 0, sx * 0.25));
    if(k.big) g.scale.setScalar(1.15); return { bone: 'head', obj: g }; },
  // 해바라기 꽃핀: 머리 오른쪽 위에 꽂은 큰 해바라기 한 송이(노란 꽃잎 두 겹+갈색 씨앗 판+초록 잎 둘), 해를 따라 살짝 갸웃
  sunflowerhat: (k) => { const g = new THREE.Group(); const pt = M(0xf8c83a); const pt2 = M(0xf0a82a); const sd = M(0x5a3a1a, { roughness: 1 }); const lf = M(0x5aa83a);
    const f = new THREE.Group(); f.position.set(0.42, 0.95, 0.28); f.rotation.set(-0.35, 0.5, -0.35); g.add(f);
    for(let i = 0; i < 14; i++){ const a = i / 14 * Math.PI * 2; f.add(mesh(new THREE.SphereGeometry(0.1, 6, 4), i % 2 ? pt : pt2, Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0, 0, 0, a, [1.5, 0.55, 0.3])); }
    for(let i = 0; i < 10; i++){ const a = (i + 0.5) / 10 * Math.PI * 2; f.add(mesh(new THREE.SphereGeometry(0.08, 6, 4), pt, Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0.03, 0, 0, a, [1.4, 0.55, 0.3])); }
    f.add(mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.08, 14), sd, 0, 0, 0.05, Math.PI / 2, 0, 0));
    for(const sx of [-1, 1]) f.add(mesh(new THREE.SphereGeometry(0.12, 6, 4), lf, sx * 0.2, -0.38, -0.05, 0, 0, sx * 0.8, [1.6, 0.6, 0.2]));
    g.userData.efx = t => { f.rotation.z = -0.35 + Math.sin(t * 0.8) * 0.08; };
    return { bone: 'head', obj: g }; },
  // 메밀꽃 다발: 등에 비스듬히 진 메밀 다발(붉은 줄기 묶음+하얀 꽃 뭉치 여럿)+새끼줄 띠
  memilbundle: (k) => { const g = new THREE.Group(); const st = M(0xb8524a); const fl = M(0xf8f6ee, { emissive: 0x404040, emissiveIntensity: 0.3 }); const rope = M(0xc8a868);
    const p = new THREE.Group(); p.position.set(0.3, 0.3, -0.5); p.rotation.set(-0.25, 0, -0.35); p.scale.setScalar(1.5); g.add(p);
    for(let i = 0; i < 9; i++){ const a = i / 9 * Math.PI * 2; const r = 0.05 + (i % 3) * 0.02; const h = 0.7 + (i % 4) * 0.08; p.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, h, 4), st, Math.cos(a) * r, h / 2 - 0.2, Math.sin(a) * r));
      for(let j = 0; j < 3; j++) p.add(mesh(new THREE.IcosahedronGeometry(0.06, 0), fl, Math.cos(a) * (r + 0.05) + (j - 1) * 0.04, h - 0.2 + j * 0.04, Math.sin(a) * (r + 0.05))); }
    p.add(mesh(new THREE.TorusGeometry(0.1, 0.02, 5, 12), rope, 0, 0.05, 0)).rotation.x = Math.PI / 2;
    g.userData.efx = t => { p.rotation.z = -0.35 + Math.sin(t * 1.6) * 0.04; };
    return { bone: 'chest', obj: g }; },
  // 포도 송이: 오른쪽 허리에 매단 보랏빛 포도 한 송이(알 14개 원뿔꼴)+잎 한 장+꼭지, 알 위 반짝이는 이슬 방울
  grapebunch: (k) => { const g = new THREE.Group(); const gm = M(0x6a3a8a, { roughness: 0.3 }); const gm2 = M(0x8a4aa8, { roughness: 0.3 }); const lf = M(0x5a9a3a); const dw = M(0xf0f8ff, { emissive: 0xc8e8ff, emissiveIntensity: 0.8, transparent: true, opacity: 0.85 });
    const p = new THREE.Group(); p.position.set(0.6, -0.05, 0.2); g.add(p); p.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 4), M(0x6a4a2a), 0, 0.08, 0));
    let n = 0; for(let row = 0; row < 5; row++){ const cnt = Math.max(1, 4 - row); for(let i = 0; i < cnt; i++){ const a = i / cnt * Math.PI * 2 + row; const r = cnt > 1 ? 0.07 - row * 0.008 : 0; p.add(mesh(new THREE.SphereGeometry(0.045, 8, 6), n++ % 2 ? gm : gm2, Math.cos(a) * r, -row * 0.06, Math.sin(a) * r)); } }
    const leaf = mesh(new THREE.CircleGeometry(0.11, 5), lf, 0.06, 0.1, 0.02); leaf.rotation.set(-0.4, 0.6, 0.3); leaf.material.side = THREE.DoubleSide; p.add(leaf);
    const drops = []; for(let i = 0; i < 3; i++){ const d = mesh(new THREE.SphereGeometry(0.016, 6, 4), dw, Math.cos(i * 2.1) * 0.07, -0.02 - i * 0.07, Math.sin(i * 2.1) * 0.07 + 0.03); p.add(d); drops.push(d); }
    g.userData.efx = t => { drops.forEach((d, i) => d.scale.setScalar(0.8 + 0.4 * Math.max(0, Math.sin(t * 3 + i * 2)))); p.rotation.z = Math.sin(t * 1.5) * 0.08; };
    return { bone: 'hips', obj: g }; },
  // 모기향 접시: 왼쪽 허리에 매단 양철 접시 위 초록 모기향(빙글 말린 띠·빨간 불씨), 가는 연기가 모락모락
  coilplate: (k) => { const g = new THREE.Group(); const tin = M(0xb8bcc4, { metalness: 0.5, roughness: 0.4 }); const cg = M(0x3a7a3a); const em = M(0xff5a2a, { emissive: 0xff3a1a, emissiveIntensity: 1.2 }); const sm = M(0xe8e8f0, { transparent: true, opacity: 0.5 });
    const p = new THREE.Group(); p.position.set(-0.62, 0.0, 0.22); p.rotation.set(0.25, 0, 0.25); g.add(p);
    p.add(mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.03, 16), tin, 0, 0, 0));
    const pts = []; for(let i = 0; i <= 60; i++){ const a = i / 60 * Math.PI * 5; const r = 0.03 + i / 60 * 0.15; pts.push(new THREE.Vector3(Math.cos(a) * r, 0.035, Math.sin(a) * r)); }
    p.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.012, 4), cg, 0, 0, 0)); const tip = pts[pts.length - 1]; p.add(mesh(new THREE.SphereGeometry(0.022, 6, 4), em, tip.x, tip.y, tip.z));
    const puffs = []; for(let i = 0; i < 3; i++){ const s = mesh(new THREE.SphereGeometry(0.04, 6, 4), sm, tip.x, 0.1, tip.z); p.add(s); puffs.push(s); }
    g.userData.efx = t => { puffs.forEach((s, i) => { const k = (t * 0.6 + i / 3) % 1; s.position.y = 0.06 + k * 0.45; s.position.x = tip.x + Math.sin(k * 6 + i) * 0.05; s.scale.setScalar(0.6 + k * 1.4); s.material.opacity = 0.5 * (1 - k); }); };
    return { bone: 'hips', obj: g }; },
  // 대나무 채롱: 오른쪽 허리에 찬 작은 대나무 귀뚜라미 집(살 여덟 개·둥근 뚜껑·끈), 안에서 귀뚜라미가 꼼지락
  bamboocage: (k) => { const g = new THREE.Group(); const bm = M(0xc8b06a); const dk = M(0x8a6a3a); const bug = M(0x5a3a1a);
    const c = new THREE.Group(); c.position.set(0.6, 0.0, 0.22); c.rotation.set(0.2, 0, -0.3); g.add(c);
    c.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 12), dk, 0, -0.14, 0)); c.add(mesh(new THREE.ConeGeometry(0.2, 0.12, 12), bm, 0, 0.2, 0));
    for(let i = 0; i < 8; i++){ const a = i / 8 * Math.PI * 2; c.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 4), bm, Math.cos(a) * 0.15, 0.01, Math.sin(a) * 0.15)); }
    const b = mesh(new THREE.SphereGeometry(0.06, 6, 4), bug, 0, -0.08, 0, 0, 0, 0, [1.6, 0.8, 1]); c.add(b);
    c.add(mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.25, 4), dk, 0, 0.36, 0));
    g.userData.efx = t => { b.position.x = Math.sin(t * 3) * 0.04; b.rotation.y = t * 1.5; };
    return { bone: 'hips', obj: g }; },
  // 합죽선: 등에 비스듬히 멘 커다란 접부채(대나무 살+하얀 한지+파란 물결 무늬), 살랑살랑 부채질
  buchae: (k) => { const g = new THREE.Group(); const pp = M(0xf8f4e8, { side: THREE.DoubleSide }); const rib = M(0x9a7a4a); const wv = M(0x4aa8d8, { side: THREE.DoubleSide });
    const f = new THREE.Group(); f.position.set(0.3, 0.5, -0.5); f.rotation.set(0.15, Math.PI, 0.5); f.scale.setScalar(1.3); g.add(f);
    f.add(mesh(new THREE.RingGeometry(0.22, 0.75, 16, 1, Math.PI * 0.15, Math.PI * 0.7), pp, 0, 0, 0));
    f.add(mesh(new THREE.RingGeometry(0.46, 0.56, 16, 1, Math.PI * 0.15, Math.PI * 0.7), wv, 0, 0, 0.005));
    for(let i = 0; i <= 8; i++){ const a = Math.PI * 0.15 + i / 8 * Math.PI * 0.7; f.add(mesh(new THREE.BoxGeometry(0.02, 0.78, 0.015), rib, Math.cos(a) * 0.38, Math.sin(a) * 0.38, -0.01, 0, 0, a - Math.PI / 2)); }
    f.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 8), rib, 0, 0, 0, Math.PI / 2, 0, 0));
    g.userData.efx = t => { f.rotation.z = 0.5 + Math.sin(t * 2.4) * 0.1; };
    return { bone: 'chest', obj: g }; },
  // 박 바가지: 왼쪽 허리에 끈으로 찬 반쪽 박 바가지(누런 겉+하얀 테), 안에 빗물이 찰랑
  bagaji: (k) => { const g = new THREE.Group(); const sh = M(0xd8c47a); const rim = M(0xf4ecd0); const wt = M(0x6ab8f0, { roughness: 0.1, emissive: 0x1a4a7a, emissiveIntensity: 0.3 }); const st = M(0x8a6a3a);
    const b = new THREE.Group(); b.position.set(-0.6, 0.02, 0.22); b.rotation.set(0.35, 0, 0.3); g.add(b);
    b.add(mesh(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), sh, 0, 0, 0));
    b.add(mesh(new THREE.TorusGeometry(0.215, 0.025, 4, 18), rim, 0, 0, 0, Math.PI / 2, 0, 0));
    const w = mesh(new THREE.CircleGeometry(0.19, 14), wt, 0, -0.04, 0, -Math.PI / 2, 0, 0); b.add(w);
    for(const sx of [-1, 1]) b.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 4), st, sx * 0.14, 0.14, 0, 0, 0, -sx * 0.45));
    g.userData.efx = t => { w.position.y = -0.04 + Math.sin(t * 2.2) * 0.012; b.rotation.z = 0.3 + Math.sin(t * 1.6) * 0.05; };
    return { bone: 'hips', obj: g }; },
  // 모 다발: 왼쪽 허리에 찬 볏짚 끈으로 묶은 초록 모 다발(가는 잎 여럿+흙 묻은 뿌리), 잎이 살랑
  mobundle: (k) => { const g = new THREE.Group(); const lf = M(0x6ac84a); const lf2 = M(0x4aa83a); const rt = M(0x7a5a3a); const tie = M(0xe0c070);
    const b = new THREE.Group(); b.position.set(-0.62, 0.0, 0.25); b.rotation.set(0.2, 0, 0.35); g.add(b);
    b.add(mesh(new THREE.SphereGeometry(0.12, 6, 4), rt, 0, -0.12, 0, 0, 0, 0, [1, 0.6, 1])); b.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 8), tie, 0, 0.02, 0));
    const leaves = new THREE.Group(); b.add(leaves); for(let i = 0; i < 9; i++){ const a = i / 9 * Math.PI * 2; leaves.add(mesh(new THREE.BoxGeometry(0.025, 0.6, 0.012), i % 2 ? lf : lf2, Math.cos(a) * 0.05, 0.32, Math.sin(a) * 0.05, Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25)); }
    g.userData.efx = t => { leaves.rotation.z = Math.sin(t * 1.7) * 0.08; };
    return { bone: 'hips', obj: g }; },
  // 보릿짚 모자: 넓은 챙 밀짚모자+갈색 띠+띠에 꽂은 보리 이삭 셋(까끄라기 달린 이삭), 이삭이 살랑
  barleyhat: (k) => { const g = new THREE.Group(); const st = M(0xe8c878, { roughness: 1 }); const bd = M(0x8a4a2a); const ear = M(0xd8b04a); const awn = M(0xf0d890);
    g.add(mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.05, 24), st, 0, 0.62, 0)); g.add(mesh(new THREE.CylinderGeometry(0.5, 0.58, 0.42, 18), st, 0, 0.84, 0)); g.add(mesh(new THREE.CylinderGeometry(0.59, 0.59, 0.1, 18, 1, true), bd, 0, 0.7, 0));
    const ears = new THREE.Group(); ears.position.set(0.45, 0.78, 0.25); g.add(ears);
    for(let i = 0; i < 3; i++){ const e = new THREE.Group(); e.rotation.set(-0.2 + i * 0.15, 0, -0.5 - i * 0.25); ears.add(e); e.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.45, 3), ear, 0, 0.22, 0));
      for(let j = 0; j < 5; j++){ e.add(mesh(new THREE.SphereGeometry(0.04, 5, 3), ear, (j % 2 ? 0.025 : -0.025), 0.42 + j * 0.06, 0, 0, 0, 0, [0.7, 1.4, 0.7])); e.add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.25, 3), awn, (j % 2 ? 0.06 : -0.06), 0.52 + j * 0.06, 0, 0, 0, (j % 2 ? -0.5 : 0.5))); } }
    g.userData.efx = t => { ears.rotation.z = Math.sin(t * 1.5) * 0.07; };
    return { bone: 'head', obj: g }; },
  // 이팝 꽃가지: 등에 비스듬히 꽂은 가지 하나+왼쪽 어깨 위로 솟은 하얀 꽃송이 뭉치(가느다란 꽃잎 덩이)+초록 잎, 살랑
  kkotgaji: (k) => { const g = new THREE.Group(); const br = M(0x6a4a2a); const wh = M(0xfbfbf2, { roughness: 0.9 }); const lf = M(0x6ab84a);
    const b = new THREE.Group(); b.position.set(-0.15, 0.1, -0.55); b.rotation.set(-0.15, 0, 0.55); g.add(b);
    b.add(mesh(new THREE.CylinderGeometry(0.03, 0.045, 1.5, 5), br, 0, 0.55, 0));
    const top = new THREE.Group(); top.position.y = 1.25; b.add(top);
    for(let i = 0; i < 9; i++){ const a = i * 2.4, rr = 0.12 + (i % 3) * 0.08; top.add(mesh(new THREE.IcosahedronGeometry(0.13 - (i % 3) * 0.02, 0), wh, Math.cos(a) * rr, (i % 4) * 0.08 - 0.1, Math.sin(a) * rr)); }
    for(let i = 0; i < 4; i++){ const a = i * 1.6 + 0.4; top.add(mesh(new THREE.SphereGeometry(0.07, 5, 3), lf, Math.cos(a) * 0.3, -0.2, Math.sin(a) * 0.3, 0, a, 0.4, [0.5, 0.25, 1.6])); }
    g.userData.efx = t => { top.rotation.z = Math.sin(t * 1.4) * 0.06; };
    return { bone: 'chest', obj: g }; },
  // 차 바구니: 오른쪽 허리에 찬 대바구니(엮은 띠 무늬)+안에 소복한 연두 찻잎+어깨로 넘어가는 끈, 찻잎이 살짝 들썩
  chabaguni: (k) => { const g = new THREE.Group(); const bm = M(0xc8a060); const bd = M(0x8a6a3a); const lf = M(0x8ad85a); const lf2 = M(0x5aa83a);
    const b = new THREE.Group(); b.position.set(0.62, -0.05, 0.25); b.rotation.set(0.15, 0, -0.15); g.add(b);
    b.add(mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.36, 12, 1, true), bm, 0, 0, 0)); b.add(mesh(new THREE.CircleGeometry(0.22, 12), bd, 0, -0.18, 0, Math.PI / 2, 0, 0));
    for(let i = 0; i < 3; i++) b.add(mesh(new THREE.TorusGeometry(0.235 + i * 0.03, 0.018, 4, 16), bd, 0, -0.12 + i * 0.12, 0, Math.PI / 2, 0, 0));
    const pile = new THREE.Group(); b.add(pile); for(let i = 0; i < 9; i++){ const a = i * 2.3; pile.add(mesh(new THREE.SphereGeometry(0.08, 5, 3), i % 3 ? lf : lf2, Math.cos(a) * 0.14 * (i % 2 + 0.5), 0.2 + (i % 3) * 0.03, Math.sin(a) * 0.14 * (i % 2 + 0.5), 0.4, a, 0, [0.6, 0.3, 1.5])); }
    g.add(mesh(new THREE.TorusGeometry(0.62, 0.025, 4, 20, Math.PI * 0.9), bd, 0.2, 0.35, 0.1, 0.3, 0, 2.1));
    g.userData.efx = t => { pile.position.y = Math.abs(Math.sin(t * 2)) * 0.02; };
    return { bone: 'hips', obj: g }; },
  // 버들 왕관: 머리 둘레 버들가지 고리+연두 잎 열둘+왼쪽 귀 위에 꽂은 버들피리(연두 관+흰 속), 잎이 살랑
  willowcrown: (k) => { const g = new THREE.Group(); const br = M(0x7a5a2a); const lf = M(0x9ad86a); const pp = M(0xb8e07a); const wh = M(0xf4f8e0);
    g.add(mesh(new THREE.TorusGeometry(0.6, 0.06, 6, 28), br, 0, 0.72, -0.02, Math.PI / 2 - 0.12, 0, 0));
    const leaves = new THREE.Group(); g.add(leaves);
    for(let i = 0; i < 16; i++){ const a = i / 16 * Math.PI * 2; leaves.add(mesh(new THREE.SphereGeometry(0.1, 6, 4), lf, Math.sin(a) * 0.64, 0.76 + (i % 2) * 0.05, Math.cos(a) * 0.64 - 0.02, (i % 2 ? 0.5 : -0.3), a + Math.PI / 2, 0, [1.7, 0.35, 0.7])); }
    const pipe = new THREE.Group(); pipe.position.set(-0.55, 0.82, 0.12); pipe.rotation.set(0, 0, 0.5); g.add(pipe);
    pipe.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 8), pp, 0, 0.21, 0)); pipe.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 8), wh, 0, 0.43, 0));
    g.userData.efx = t => { leaves.rotation.y = Math.sin(t * 1.2) * 0.05; };
    return { bone: 'head', obj: g }; },
  // 해달 이마띠: 쪽빛 띠+이마 가운데 해 반쪽(금색, 햇살)과 달 반쪽(남색, 별 하나)이 붙은 둥근 패, 햇살이 천천히 돎
  sunmoonband: (k) => { const g = new THREE.Group(); const band = M(0x2a3a6a); band.side = THREE.DoubleSide; const gold = M(0xf8b83a, { emissive: 0x6a4a0a }); const navy = M(0x1a2a5a); const wh = M(0xfff8d0, { emissive: 0x8a8a6a });
    g.add(mesh(new THREE.CylinderGeometry(0.55, 0.58, 0.16, 26, 1, true), band, 0, 0.56, -0.02, -0.14, 0, 0));
    const badge = new THREE.Group(); badge.position.set(0, 0.64, 0.68); badge.rotation.x = -0.14; g.add(badge);
    badge.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16, 1, false, 0, Math.PI), gold, 0, 0, 0, Math.PI / 2, 0, 0));
    badge.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16, 1, false, Math.PI, Math.PI), navy, 0, 0, 0, Math.PI / 2, 0, 0));
    badge.add(mesh(new THREE.SphereGeometry(0.035, 5, 4), wh, -0.1, 0.06, 0.03));
    const rays = new THREE.Group(); rays.position.set(0, 0, -0.01); badge.add(rays);
    for(let i = 0; i < 5; i++){ const a = -Math.PI / 2 + (i + 0.5) / 5 * Math.PI; rays.add(mesh(new THREE.ConeGeometry(0.04, 0.12, 4), gold, Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0, 0, 0, a - Math.PI / 2)); }
    g.userData.efx = t => { rays.rotation.z = Math.sin(t * 0.8) * 0.15; };
    return { bone: 'head', obj: g }; },
  // 개구리 모자: 머리 위 초록 개구리 눈 둘(흰자+검은 눈동자)+빨간 볼, 가끔 눈을 깜빡
  frogcap: (k) => { const g = new THREE.Group(); const gr = M(0x6ab83a); const wh = M(0xffffff); const bk = M(0x1a1a1a); const pk = M(0xf08a8a);
    const eyes = [];
    for(const sd of [-1, 1]){ const e = new THREE.Group(); e.position.set(sd * 0.24, 0.78, 0.12); g.add(e);
      e.add(mesh(new THREE.SphereGeometry(0.17, 10, 8), gr, 0, 0, 0));
      const w = mesh(new THREE.SphereGeometry(0.12, 10, 8), wh, 0, 0.03, 0.09); e.add(w);
      e.add(mesh(new THREE.SphereGeometry(0.065, 8, 6), bk, 0, 0.04, 0.19));
      const lid = mesh(new THREE.SphereGeometry(0.175, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), gr, 0, 0, 0); lid.scale.y = 0.05; e.add(lid); eyes.push(lid);
      g.add(mesh(new THREE.SphereGeometry(0.06, 6, 5), pk, sd * 0.36, 0.42, 0.36, 0, 0, 0, [1, 0.6, 0.4])); }
    g.userData.efx = t => { const b = (t % 3.2) < 0.15 ? 1 : 0.05; for(const l of eyes) l.scale.y = b; };
    return { bone: 'head', obj: g }; },
  // 버들강아지: 오른쪽 귀 뒤에 꽂은 버들가지 둘+보송보송 은회색 꽃눈+연두 잎, 살랑
  beodeul: (k) => { const g = new THREE.Group(); const br = M(0x7a4a2a); const fz = M(0xe8e4dc, { roughness: 1 }); const lf = M(0x8ac85a);
    const tw = new THREE.Group(); tw.position.set(0.5, 0.55, 0.05); tw.rotation.set(0, 0, -0.35); g.add(tw);
    for(const [ox, ln, rz] of [[0, 0.9, 0], [0.08, 0.7, -0.35]]){ const b = new THREE.Group(); b.position.x = ox; b.rotation.z = rz; tw.add(b); b.add(mesh(new THREE.CylinderGeometry(0.015, 0.02, ln, 4), br, 0, ln / 2, 0));
      for(let i = 0; i < 4; i++){ const y = 0.2 + i * (ln - 0.25) / 3; const sd = i % 2 ? 1 : -1; b.add(mesh(new THREE.SphereGeometry(0.055, 6, 5), fz, sd * 0.05, y, 0.01, 0, 0, sd * 0.5, [0.8, 1.5, 0.8])); }
      b.add(mesh(new THREE.SphereGeometry(0.05, 5, 3), lf, 0.04, ln, 0, 0, 0, 0.4, [0.5, 1.6, 0.3])); }
    g.userData.efx = t => { tw.rotation.z = -0.35 + Math.sin(t * 1.6) * 0.06; };
    return { bone: 'head', obj: g }; },
  // 입춘첩: 가슴 앞에 매단 '입춘대길' 종이 두 장(빨간 테두리)+금 매듭 끈, 바람에 살랑
  ipchunscroll: (k) => { const g = new THREE.Group(); const c = document.createElement('canvas'); c.width = 64; c.height = 192; const x = c.getContext('2d'); x.fillStyle = '#f8f0dc'; x.fillRect(0, 0, 64, 192); x.strokeStyle = '#c83a3a'; x.lineWidth = 6; x.strokeRect(3, 3, 58, 186);
    x.fillStyle = '#1a1a1a'; x.font = 'bold 34px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; ['입', '춘', '대', '길'].forEach((ch, i) => x.fillText(ch, 32, 30 + i * 44)); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const pm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide }); const sheet = new THREE.Group(); sheet.position.set(0, 0.3, 0.62); g.add(sheet);
    sheet.add(mesh(new THREE.PlaneGeometry(0.22, 0.66), pm, 0, -0.18, 0)); sheet.add(mesh(new THREE.TorusGeometry(0.05, 0.015, 5, 10), M(0xf8c83a, { metalness: 0.4, roughness: 0.4 }), 0, 0.18, 0));
    g.userData.efx = t => { sheet.rotation.x = 0.12 + Math.sin(t * 2.2) * 0.08; sheet.rotation.z = Math.sin(t * 1.7) * 0.05; };
    return { bone: 'chest', obj: g }; },
  // 남바위: 정수리가 뚫린 검은 겨울 모자(뒤·귀를 덮음)+갈색 털 테두리+이마 앞 빨간 술 장식+뒤로 늘어진 짧은 댕기
  nambawi: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x1a1a2a, { roughness: 0.6 }); m.side = THREE.DoubleSide; const fur = M(0x8a6a4a, { roughness: 1 }); const red = M(k.c2 || 0xd83a3a, { roughness: 0.6 });
    g.add(mesh(new THREE.SphereGeometry(0.7, 22, 12, Math.PI / 2 + 0.75, Math.PI * 2 - 1.5, 0.42, 1.4), m, 0, 0.42, -0.02));
    g.add(mesh(new THREE.TorusGeometry(0.29, 0.06, 6, 18), fur, 0, 1.05, -0.02, Math.PI / 2, 0, 0));
    const edge = new THREE.Group(); edge.position.set(0, 0.42, -0.02); g.add(edge); for(let i = 0; i <= 8; i++){ const th = 0.42 + i / 8 * 1.4; for(const sd of [-1, 1]){ const ph = Math.PI / 2 + sd * 0.75; edge.add(mesh(new THREE.SphereGeometry(0.075, 6, 4), fur, -0.71 * Math.cos(ph) * Math.sin(th), 0.71 * Math.cos(th), 0.71 * Math.sin(ph) * Math.sin(th))); } }
    g.add(mesh(new THREE.SphereGeometry(0.1, 8, 6), red, 0, 1.12, 0.22)); for(let i = 0; i < 5; i++) g.add(mesh(new THREE.CylinderGeometry(0.018, 0.012, 0.22, 4), red, -0.08 + i * 0.04, 0.98, 0.3, 0.5, 0, 0));
    g.add(mesh(new THREE.BoxGeometry(0.16, 0.5, 0.03), m, 0, 0.05, -0.72, 0.2, 0, 0));
    if(k.big) g.scale.setScalar(1.15); return { bone: 'head', obj: g }; },
  // 책보: 등에 비스듬히 멘 보자기 책 꾸러미(쪽빛 보자기+매듭 귀+책 모서리)+가슴 앞 짧은 매듭 끈
  chaekbo: (k) => { const g = new THREE.Group(); const cl = M(k.c || 0x3a6ab8, { roughness: 0.85 }); const pat = M(0xf4e8c8, { roughness: 0.8 });
    const pack = new THREE.Group(); pack.position.set(-0.1, 0.42, -0.6); pack.rotation.set(0.15, 0, 0.45); pack.scale.setScalar(1.35); g.add(pack);
    pack.add(mesh(new THREE.BoxGeometry(0.72, 0.5, 0.26), cl)); pack.add(mesh(new THREE.BoxGeometry(0.66, 0.08, 0.2), pat, 0, 0.29, 0));
    for(const sx of [-1, 1]){ pack.add(mesh(new THREE.ConeGeometry(0.08, 0.22, 5), cl, sx * 0.4, 0.3, 0.02, 0, 0, -sx * 0.9)); }
    pack.add(mesh(new THREE.SphereGeometry(0.09, 6, 5), cl, 0, 0.3, 0.1)); for(let i = 0; i < 3; i++) pack.add(mesh(new THREE.CircleGeometry(0.05, 6), pat, -0.22 + i * 0.22, -0.05, 0.135));
    g.add(mesh(new THREE.BoxGeometry(0.07, 0.7, 0.04), cl, 0.12, 0.08, 0.5, 0, 0, 0.6)); g.add(mesh(new THREE.SphereGeometry(0.08, 6, 5), cl, -0.1, -0.2, 0.52));
    return { bone: 'chest', obj: g }; },
  // 군고구마 봉지: 가슴 앞 신문지 고깔+자주색 군고구마 셋(하나는 반 갈라 노란 속)+모락모락 김
  yamcone: (k) => { const g = new THREE.Group(); const pm = M(0xe8e0cc, { roughness: 0.9 }); pm.side = THREE.DoubleSide;
    const cone = mesh(new THREE.ConeGeometry(0.3, 0.6, 10, 1, true), pm, 0.12, -0.05, 0.62, Math.PI, 0, 0.25); g.add(cone);
    for(let i = 0; i < 3; i++){ const y = mesh(new THREE.SphereGeometry(0.11, 8, 6), M(0x7a2a4a, { roughness: 0.8 }), 0.04 + i * 0.09, 0.3 + (i % 2) * 0.05, 0.62 + (i - 1) * 0.06, 0.3 * i, 0, 0.5, [0.8, 1.6, 0.8]); g.add(y); }
    g.add(mesh(new THREE.SphereGeometry(0.1, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), M(0xf8c83a, { roughness: 0.6, emissive: 0x8a4a00, emissiveIntensity: 0.3 }), 0.16, 0.44, 0.66));
    const steam = []; for(let i = 0; i < 3; i++){ const w = mesh(new THREE.SphereGeometry(0.07, 6, 4), M(0xffffff, { transparent: true, opacity: 0.6 }), 0.1 + i * 0.05, 0.6, 0.64); g.add(w); steam.push(w); }
    g.userData.efx = t => { steam.forEach((w, i) => { const f = (t * 0.6 + i / 3) % 1; w.position.y = 0.55 + f * 0.6; w.position.x = 0.1 + i * 0.05 + Math.sin(t * 2 + i) * 0.06; w.material.opacity = 0.6 * (1 - f); w.scale.setScalar(0.8 + f * 1.2); }); };
    g.position.set(0.04, -0.2, 0.04); return { bone: 'chest', obj: g }; },
  // 갓: 검은 반투명 넓은 챙+높은 원통 모자+흰 갓끈(구슬)+챙 위 눈송이
  gat: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x1a1a22, { roughness: 0.4 }); const brimM = M(k.c || 0x1a1a22, { roughness: 0.4, transparent: true, opacity: 0.72 }); brimM.side = THREE.DoubleSide;
    g.add(mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.02, 28), brimM, 0, 0.72, -0.04, -0.06, 0, 0)); g.add(mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.5, 18), m, 0, 0.98, -0.06, -0.06, 0, 0));
    g.add(mesh(new THREE.TorusGeometry(0.39, 0.025, 5, 18), M(0x3a3a44), 0, 0.75, -0.04, Math.PI / 2 - 0.06, 0, 0));
    for(const sx of [-1, 1]){ for(let i = 0; i < 5; i++) g.add(mesh(new THREE.SphereGeometry(0.035, 6, 4), M(0xf4f0e4), sx * (0.56 - i * 0.03), 0.6 - i * 0.14, 0.2 + i * 0.04)); }
    const flakes = []; for(let i = 0; i < 5; i++){ const f = mesh(new THREE.OctahedronGeometry(0.04, 0), M(0xffffff, { emissive: 0xc8e8ff, emissiveIntensity: 0.6 }), Math.cos(i * 1.3) * 0.75, 0.76, Math.sin(i * 1.3) * 0.75); g.add(f); flakes.push(f); }
    g.userData.efx = t => { flakes.forEach((f, i) => { f.rotation.y = t * 2 + i; }); };
    if(k.big) g.scale.setScalar(1.15); return { bone: 'head', obj: g, glint: true }; },
  // 고무 대야: 등에 멘 빨간 고무 대야(비스듬)+삐져나온 배춧잎 셋+멜빵 끈
  gomutub: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xd83a3a, { roughness: 0.45 }); m.side = THREE.DoubleSide; const lf = M(0x8ac85a, { roughness: 0.6 }); lf.side = THREE.DoubleSide; const wh = M(0xf4f8e0, { roughness: 0.6 });
    const tub = new THREE.Group(); tub.position.set(0, 0.2, -0.62); tub.rotation.x = -1.2; g.add(tub); tub.add(mesh(new THREE.CylinderGeometry(0.52, 0.4, 0.3, 18, 1, true), m, 0, 0, 0)); tub.add(mesh(new THREE.CircleGeometry(0.4, 18), m, 0, -0.15, 0, Math.PI / 2, 0, 0)); tub.add(mesh(new THREE.TorusGeometry(0.52, 0.04, 6, 20), m, 0, 0.15, 0, Math.PI / 2, 0, 0));
    const leaves = []; for(let i = 0; i < 3; i++){ const l = new THREE.Group(); l.position.set(-0.2 + i * 0.2, 0.1, 0); tub.add(l); l.add(mesh(new THREE.SphereGeometry(0.18, 8, 6), lf, 0, 0.22, 0, 0, 0, 0, [0.9, 1.4, 0.35])); l.add(mesh(new THREE.BoxGeometry(0.08, 0.3, 0.06), wh, 0, 0.05, 0)); l.rotation.z = (i - 1) * 0.35; leaves.push(l); }
    for(const sx of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.06, 0.4, 0.04), M(0x6a4a2a), sx * 0.3, -0.05, 0.4, 0.1, 0, 0));
    g.userData.efx = t => { leaves.forEach((l, i) => { l.rotation.x = Math.sin(t * 2 + i) * 0.12; }); };
    if(k.big) g.scale.setScalar(1.15); return { bone: 'chest', obj: g, glint: true }; },
  // 국화 꽃핀: 머리 옆에 꽂은 커다란 노란 국화(겹겹 가는 꽃잎 3층)+초록 잎 둘+서리 반짝이
  mumpin: (k) => { const g = new THREE.Group(); const fl = new THREE.Group(); fl.position.set(0.5, 0.72, 0.18); fl.rotation.set(0.2, 0.9, -0.3); fl.scale.setScalar(1.35); g.add(fl); const pm = M(k.c || 0xf8d84a, { roughness: 0.55 }); const pm2 = M(0xf8b81a, { roughness: 0.55 });
    for(let l = 0; l < 3; l++){ const n = 14 - l * 3; for(let i = 0; i < n; i++){ const a = i / n * Math.PI * 2 + l * 0.2; fl.add(mesh(new THREE.BoxGeometry(0.05, 0.03, 0.26 - l * 0.06), l === 2 ? pm2 : pm, Math.cos(a) * (0.14 - l * 0.04), l * 0.04, Math.sin(a) * (0.14 - l * 0.04), 0.35 + l * 0.25, -a + Math.PI / 2, 0)); } }
    fl.add(mesh(new THREE.SphereGeometry(0.07, 8, 6), pm2, 0, 0.1, 0)); for(const sx of [-1, 1]) fl.add(mesh(new THREE.SphereGeometry(0.1, 6, 4), M(0x3a8a3a), sx * 0.2, -0.06, -0.12, 0, 0, 0, [1, 0.25, 0.55]));
    const sp = []; for(let i = 0; i < 4; i++){ const d = mesh(new THREE.OctahedronGeometry(0.035, 0), M(0xf4fbff, { emissive: 0xc8e8ff, emissiveIntensity: 0.8 }), Math.cos(i * 1.6) * 0.25, 0.15, Math.sin(i * 1.6) * 0.25); fl.add(d); sp.push(d); }
    g.userData.efx = t => { sp.forEach((d, i) => { d.scale.setScalar(0.5 + Math.abs(Math.sin(t * 2.2 + i * 1.3))); }); fl.rotation.z = -0.3 + Math.sin(t * 1.3) * 0.05; };
    if(k.big) g.scale.setScalar(1.15); return { bone: 'head', obj: g, glint: true }; },
  // 댕기 머리: 뒤통수에서 등까지 늘어진 검은 땋은 머리+끝에 매단 빨간 댕기+머리 위 노란 보름달 꽃핀
  daenggi: (k) => { const g = new THREE.Group(); const hair = M(0x1a1410, { roughness: 0.7 }); const rib = M(k.c || 0xd83a3a, { roughness: 0.5 }); rib.side = THREE.DoubleSide;
    for(let i = 0; i < 7; i++){ g.add(mesh(new THREE.SphereGeometry(0.13 - i * 0.008, 8, 6), hair, 0.12 + i * 0.07 + (i % 2 ? 0.03 : -0.03), 0.42 - i * 0.16, -0.58 + i * 0.13, 0, 0, 0, [1, 1.25, 0.9])); }
    const tail = new THREE.Group(); tail.position.set(0.6, -0.68, 0.3); g.add(tail); tail.add(mesh(new THREE.BoxGeometry(0.2, 0.08, 0.06), rib, 0, 0, 0));
    const strips = []; for(const sx of [-1, 1]){ const st = mesh(new THREE.PlaneGeometry(0.11, 0.55), rib, sx * 0.05, -0.3, 0, 0, 0, sx * 0.12); tail.add(st); strips.push(st); }
    g.add(mesh(new THREE.SphereGeometry(0.1, 8, 6), M(0xf8d84a, { roughness: 0.3, metalness: 0.4 }), 0.32, 0.78, 0.12)); g.add(mesh(new THREE.TorusGeometry(0.1, 0.02, 5, 12), M(0xd83a3a), 0.32, 0.78, 0.13));
    g.userData.efx = t => { strips.forEach((st, i) => { st.rotation.x = Math.sin(t * 2.4 + i) * 0.25; }); tail.rotation.z = Math.sin(t * 1.6) * 0.08; };
    if(k.big) g.scale.setScalar(1.15); return { bone: 'head', obj: g, glint: true }; },
  // 상모: 검은 전립(둥근 모자+넓은 챙)+꼭대기 꽃술(빨강·노랑)+빙글빙글 도는 긴 흰 끈
  sangmo: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x2a2a2a, { roughness: 0.7 }); m.side = THREE.DoubleSide; const wh = M(0xfafaf4, { roughness: 0.5 }); wh.side = THREE.DoubleSide;
    g.add(mesh(new THREE.SphereGeometry(0.68, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 0.52, -0.04, -0.08, 0, 0, [1, 0.95, 1.05]));
    g.add(mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.03, 24), m, 0, 0.62, -0.02, -0.08, 0, 0));
    g.add(mesh(new THREE.TorusGeometry(0.675, 0.045, 6, 24), M(0xd83a3a), 0, 0.58, -0.04, Math.PI / 2 - 0.08, 0, 0));
    const top = new THREE.Group(); top.position.set(0, 1.16, -0.1); g.add(top);
    top.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 5), M(0x8a6a3a), 0, 0.05, 0)); for(let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2; top.add(mesh(new THREE.SphereGeometry(0.08, 6, 4), M(i % 2 ? 0xf8d84a : 0xd83a3a), Math.cos(a) * 0.08, 0.16, Math.sin(a) * 0.08)); }
    const spin = new THREE.Group(); spin.position.y = 0.18; spin.rotation.z = 0.22; top.add(spin); const segs = []; for(let i = 0; i < 12; i++){ const sg = mesh(new THREE.BoxGeometry(0.2, 0.012, 0.08), wh, 0.1 + i * 0.19, -i * 0.018, 0); spin.add(sg); segs.push(sg); }
    g.userData.efx = t => { spin.rotation.y = t * 5; segs.forEach((sg, i) => { sg.position.y = -i * 0.018 + Math.sin(t * 6 - i * 0.6) * 0.04 * i; }); };
    if(k.big) g.scale.setScalar(1.15); return { bone: 'head', obj: g, glint: true }; },
  // 팥죽 주걱: 등에 비스듬히 멘 커다란 나무 주걱(납작한 타원 머리에 팥죽 자국)
  riceladle: (k) => { const g = new THREE.Group(); const w = M(k.c || 0xc8a070, { roughness: 0.8 }); const juk = M(0x8a2a2a, { roughness: 0.5 });
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.3, 6), w, 0, 0, 0));
    g.add(mesh(new THREE.SphereGeometry(0.26, 10, 6), w, 0, 0.78, 0, 0, 0, 0, [1, 1.35, 0.25]));
    g.add(mesh(new THREE.SphereGeometry(0.17, 8, 5), juk, 0, 0.82, -0.05, 0, 0, 0, [1, 1.2, 0.2]));
    g.position.set(0.05, 0.25, -0.52); g.rotation.set(0.15, 0, -0.55); return { bone: 'chest', obj: g }; },
  // 집배원 모자: 빨간 납작 원통 모자+앞 검은 챙+금색 우편 휘장(봉투 모양)
  postcap: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xd83a3a, { roughness: 0.7 }); const gold = M(k.c2 || 0xf0c040, { metalness: 0.4, roughness: 0.4 }); const blk = M(0x2a2a2a, { roughness: 0.5 });
    g.add(mesh(new THREE.CylinderGeometry(0.66, 0.6, 0.36, 20), m, 0, 0.72, -0.02, -0.1, 0, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.67, 0.67, 0.06, 20), blk, 0, 0.56, -0.0, -0.1, 0, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 16, 1, false, -Math.PI / 2, Math.PI), blk, 0, 0.55, 0.42, -0.18, 0, 0, [1, 1, 0.9]));
    g.add(mesh(new THREE.BoxGeometry(0.24, 0.16, 0.03), gold, 0, 0.74, 0.64, -0.1, 0, 0));
    g.add(mesh(new THREE.BoxGeometry(0.2, 0.025, 0.035), M(0xd83a3a), 0, 0.77, 0.66, -0.1, 0, 0));
    if(k.big) g.scale.setScalar(1.15); return { bone: 'head', obj: g }; },
  // 홍시 베레모: 주홍 감처럼 둥근 털모자+꼭대기 초록 감꼭지 네 잎과 꼭지
  persimmonhat: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xf07a20, { roughness: 0.85 }); const lf = M(k.c2 || 0x3a7a2a, { roughness: 0.8, flatShading: true }); m.side = THREE.DoubleSide; lf.side = THREE.DoubleSide;
    g.add(mesh(new THREE.SphereGeometry(0.66, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.2), m, 0, 0.52, -0.02, -0.1, 0, 0, [1.04, 0.9, 1.04]));
    g.add(mesh(new THREE.TorusGeometry(0.6, 0.06, 6, 22), m, 0, 0.6, -0.01, Math.PI / 2 - 0.1, 0, 0));
    for(let i = 0; i < 4; i++){ const a = i / 4 * Math.PI * 2 + 0.4; g.add(mesh(new THREE.SphereGeometry(0.16, 6, 4), lf, Math.cos(a) * 0.17, 1.12, -Math.sin(a) * 0.17 - 0.06, 0, a, -0.25, [1.4, 0.28, 0.7])); }
    g.add(mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.16, 5), M(0x5a3a1a), 0, 1.22, -0.06));
    if(k.big) g.scale.setScalar(1.15); return { bone: 'head', obj: g }; },
  // 운동회 머리띠: 이마에 질끈 묶은 청색 띠+앞 흰 동그라미+뒤로 휘날리는 매듭 끈 두 가닥(efx 펄럭)
  sportband: (k) => { const g = new THREE.Group(); const b = M(k.c || 0x2a6ae8, { roughness: 0.8 }); const w = M(k.c2 || 0xffffff); b.side = THREE.DoubleSide;
    g.add(mesh(new THREE.CylinderGeometry(0.575, 0.575, 0.15, 22, 1, true), b, 0, 0.55, -0.02, -0.1, 0, 0));
    g.add(mesh(new THREE.CircleGeometry(0.085, 12), w, 0, 0.57, 0.58, -0.1, 0, 0));
    g.add(mesh(new THREE.SphereGeometry(0.08, 6, 5), b, 0, 0.5, -0.62));
    const tails = []; for(const sx of [-1, 1]){ const t = new THREE.Group(); t.position.set(sx * 0.05, 0.5, -0.64); g.add(t); t.add(mesh(new THREE.BoxGeometry(0.1, 0.42, 0.02), b, 0, -0.2, 0)); t.rotation.set(-0.5, 0, sx * 0.3); tails.push(t); }
    g.userData.efx = tt => { tails.forEach((t, i) => { t.rotation.x = -0.6 + Math.sin(tt * 7 + i) * 0.2; }); };
    if(k.big) g.scale.setScalar(1.15); return { bone: 'head', obj: g, glint: true }; },
  // 수박 모자: 반 쪼갠 수박 껍질(초록 바탕+진초록 줄무늬)을 투구처럼 쓰고, 테두리는 흰 속껍질+빨간 과육, 꼭지에 덩굴
  melonhat: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x2a8a3a, { roughness: 0.6 }); const st = M(0x14501e, { roughness: 0.7 }); const w = M(0xf4f0d8); const red = M(k.c2 || 0xe83a4a, { roughness: 0.5 }); m.side = THREE.DoubleSide;
    g.add(mesh(new THREE.SphereGeometry(0.68, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.2), m, 0, 0.5, -0.02, -0.08, 0, 0, [1, 1.02, 1.04]));
    for(let i = 0; i < 8; i++){ const a = i / 8 * Math.PI * 2; const s1 = mesh(new THREE.TorusGeometry(0.69, 0.035, 4, 14, Math.PI / 2.3), st, 0, 0.5, -0.02, 0, a, Math.PI / 2); g.add(s1); }
    g.add(mesh(new THREE.TorusGeometry(0.66, 0.05, 6, 22), w, 0, 0.56, -0.02, Math.PI / 2 - 0.08, 0, 0));
    g.add(mesh(new THREE.TorusGeometry(0.62, 0.06, 6, 22), red, 0, 0.53, -0.02, Math.PI / 2 - 0.08, 0, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.2, 5), st, 0.03, 1.2, -0.05, 0, 0, 0.4));
    g.add(mesh(new THREE.TorusGeometry(0.08, 0.02, 4, 10, Math.PI * 1.4), st, 0.12, 1.28, -0.05, 0, 0, 0));
    if(k.big) g.scale.setScalar(1.15); return { bone: 'head', obj: g }; },
  // 귀마개: 머리 위로 넘어가는 반원 띠+양쪽 귀를 덮는 복슬복슬 털 뭉치
  earmuff: (k) => { const g = new THREE.Group(); const b = M(k.c2 || 0xffffff, { roughness: 0.6 }); const f = M(k.c || 0xff6a8a, { roughness: 1, flatShading: true });
    g.add(mesh(new THREE.TorusGeometry(0.7, 0.045, 6, 20, Math.PI), b, 0, 0.36, 0.02));
    for(const sd of [-1, 1]){ g.add(mesh(new THREE.IcosahedronGeometry(0.2, 1), f, sd * 0.7, 0.34, 0.02, 0, 0, 0, [0.6, 1, 1])); for(let i = 0; i < 5; i++){ const a = i / 5 * Math.PI * 2; g.add(mesh(new THREE.SphereGeometry(0.07, 5, 4), f, sd * 0.76, 0.34 + Math.sin(a) * 0.15, 0.02 + Math.cos(a) * 0.15)); } }
    if(k.big) g.scale.setScalar(1.15); return { bone: 'head', obj: g }; },
  // 잠자리채: 등에 비스듬히 멘 긴 나무 자루+끝의 둥근 테+하얀 그물 주머니(어깨 위로 쑥 솟음)
  netpole: (k) => { const g = new THREE.Group(); const w = M(k.c || 0x8a6a42, { roughness: 0.8 }); const nm = new THREE.MeshStandardMaterial({ color: k.c2 || 0xf4f0e0, transparent: true, opacity: 0.6, side: THREE.DoubleSide, roughness: 0.9 });
    const piv = new THREE.Group(); piv.position.set(0.05, 0.2, -0.36); piv.rotation.set(0.15, 0, -0.5); g.add(piv);
    piv.add(mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.7, 6), w, 0, 0.55, 0));
    const hoop = mesh(new THREE.TorusGeometry(0.2, 0.02, 6, 18), w, 0, 1.6, 0, Math.PI / 2, 0, 0); piv.add(hoop);
    const net = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.36, 12, 1, true), nm); net.position.set(0, 1.6, -0.18); net.rotation.x = -Math.PI / 2; piv.add(net);
    if(k.big) g.scale.setScalar(1.25); return { bone: 'chest', obj: g }; },
  // 찻잎 바구니: 등에 멘 대나무 바구니(아래가 좁은 원통+엮은 띠 세 줄)+위로 삐죽 나온 찻잎+어깨끈
  teabasket: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xc89a5a, { roughness: 0.9 }); const bd = M(0x8a6a3a, { roughness: 0.9 }); const lf = M(k.c2 || 0x6ac04a, { roughness: 0.6 }); lf.side = THREE.DoubleSide;
    const bk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.5, 12, 1, true), m); m.side = THREE.DoubleSide; bk.position.set(0, 0.1, -0.5); bk.rotation.x = -0.12; g.add(bk); const bot = new THREE.Mesh(new THREE.CircleGeometry(0.16, 12), bd); bot.rotation.x = Math.PI / 2; bot.position.set(0, -0.15, -0.47); g.add(bot);
    for(const y of [-0.08, 0.1, 0.28]) g.add(mesh(new THREE.TorusGeometry(0.2 + y * 0.16, 0.022, 5, 16), bd, 0, y + 0.02, -0.5 - y * 0.06, Math.PI / 2 - 0.12, 0, 0));
    for(let i = 0; i < 9; i++){ const a = i / 9 * Math.PI * 2; const l = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.5), lf); l.position.set(Math.cos(a) * 0.15, 0.6, -0.53 + Math.sin(a) * 0.15); l.rotation.set(Math.sin(a) * 0.5, a, Math.cos(a) * 0.5); g.add(l); }
    for(const sd of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.05, 0.62, 0.04), bd, sd * 0.17, 0.18, -0.2, 0.25, 0, 0));
    if(k.big) g.scale.setScalar(1.25); return { bone: 'chest', obj: g }; },
  // 팽이: 허리 둘레를 도는 작은 팽이 두 개(원뿔 몸통+색 띠+꼭지), 빙글빙글 자전
  spintop: (k) => { const piv = new THREE.Group(); piv.position.y = k.big ? 0.9 : 0.75; const tops = [];
    for(let i = 0; i < 2; i++){ const t = new THREE.Group(); const body = mesh(new THREE.ConeGeometry(0.13, 0.2, 10), M(k.c || 0xe8a030, { roughness: 0.4 }), 0, 0, 0, Math.PI, 0, 0); t.add(body);
      t.add(mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.05, 10), M(k.c2 || 0x3a6ad8, { roughness: 0.3 }), 0, 0.1, 0)); t.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 6), M(0x5a3a22), 0, 0.17, 0));
      t.userData.a = i * Math.PI; piv.add(t); tops.push(t); }
    if(k.big) piv.scale.setScalar(1.5);
    piv.userData.efx = t => { for(const o of tops){ const a = o.userData.a + t * 1.6; o.position.set(Math.cos(a) * 0.62, Math.sin(t * 3 + o.userData.a) * 0.04, Math.sin(a) * 0.62); o.rotation.y = t * 14; o.rotation.z = Math.sin(t * 2 + o.userData.a) * 0.15; } };
    return { wrap: true, obj: piv, glint: true }; },
  // 연잎 우산: 어깨 위로 비스듬히 든 커다란 연잎(잎맥+가장자리 물결)과 연분홍 꽃봉오리
  leafbrella: (k) => { const g = new THREE.Group(); const lf = M(k.c || 0x4a9a6a, { roughness: 0.6, emissive: 0x2a6a3a, emissiveIntensity: 0.55 }); lf.side = THREE.DoubleSide; const vein = M(0x2a6a44); const stem = M(0x3a7a4a);
    const piv = new THREE.Group(); piv.position.set(0.5, 0.3, -0.25); piv.rotation.set(-0.3, 0, -0.75); piv.scale.setScalar(1.25); g.add(piv);
    piv.add(mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.0, 6), stem, 0, 0.5, 0));
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.18, 18, 1, true), lf); leaf.position.y = 1.05; leaf.rotation.x = Math.PI; piv.add(leaf);
    for(let i = 0; i < 8; i++){ const v = mesh(new THREE.BoxGeometry(0.6, 0.012, 0.02), vein, 0, 1.0, 0); v.rotation.y = i * Math.PI / 8; v.position.y = 1.02; piv.add(v); }
    const bud = mesh(new THREE.SphereGeometry(0.08, 8, 6), M(k.c2 || 0xffb0d0, { roughness: 0.5 }), 0.05, 1.17, 0.05, 0, 0, 0, [1, 1.4, 1]); piv.add(bud);
    if(k.big) g.scale.setScalar(1.3); return { bone: 'chest', obj: g }; },
  // 비눗방울 막대: 어깨 위 고리 막대+둥실 떠오르는 무지갯빛 방울들
  bubblewand: (k) => { const g = new THREE.Group(); const piv = new THREE.Group(); piv.position.set(-0.45, 0.35, 0.05); piv.rotation.z = 0.5; g.add(piv);
    piv.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 6), M(0xf4f0e8), 0, 0.35, 0)); piv.add(mesh(new THREE.TorusGeometry(0.14, 0.025, 6, 16), M(k.c || 0xffa8d8, { roughness: 0.3 }), 0, 0.82, 0));
    const bm = new THREE.MeshStandardMaterial({ color: 0xe8f8ff, transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0.3, emissive: 0x6a9ac8, emissiveIntensity: 0.25 }); const bubs = [];
    for(let i = 0; i < 4; i++){ const b = new THREE.Mesh(new THREE.SphereGeometry(0.07 + i * 0.025, 12, 8), bm); b.userData.ph = i / 4; g.add(b); bubs.push(b); }
    if(k.big) g.scale.setScalar(1.4);
    g.userData.efx = t => { for(const b of bubs){ const k2 = (t * 0.3 + b.userData.ph) % 1; b.position.set(-0.6 + Math.sin(t + b.userData.ph * 9) * 0.15 - k2 * 0.3, 1.0 + k2 * 1.2, Math.cos(t * 1.3 + b.userData.ph * 7) * 0.2); b.scale.setScalar(k2 < 0.9 ? 1 : (1 - k2) * 10); } };
    return { bone: 'chest', obj: g, glint: true }; },
  // 삿갓: 넓고 납작한 원뿔 갓(짚 결 줄)+턱끈
  satgat: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xd8b878, { roughness: 0.9 }); m.side = THREE.DoubleSide; const dk = M(k.c2 || 0x6a4a2a);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.42, 20, 1, true), m); hat.position.y = 1.02; g.add(hat);
    for(let i = 0; i < 3; i++){ const r = 0.3 + i * 0.25; const ring = mesh(new THREE.TorusGeometry(r, 0.014, 4, 24), dk, 0, 1.235 - r * 0.442, 0, Math.PI / 2, 0, 0); g.add(ring); }
    g.add(mesh(new THREE.SphereGeometry(0.06, 6, 4), dk, 0, 1.24, 0));
    if(k.small) g.scale.setScalar(0.8); if(k.big) g.scale.setScalar(1.15); return { bone: 'head', obj: g }; },
  // 대금: 등에 비스듬히 멘 대나무 피리(마디·구멍·술)
  bambooflute: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x9ac860, { roughness: 0.5 }); const nd = M(0x6a8a3a); const piv = new THREE.Group(); piv.position.set(0.3, 0.75, -0.32); piv.rotation.set(0.2, 0, 0.6); g.add(piv);
    piv.add(mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.5, 8), m, 0, 0, 0)); for(const y of [-0.4, -0.05, 0.3]) piv.add(mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.03, 8), nd, 0, y, 0));
    for(let i = 0; i < 4; i++) piv.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 5), M(0x2a2a1a), 0, -0.3 + i * 0.12, -0.045, Math.PI / 2, 0, 0));
    piv.add(mesh(new THREE.ConeGeometry(0.05, 0.22, 6), M(0xd83a3a), 0, -0.68, 0, Math.PI, 0, 0));
    if(k.big) g.scale.setScalar(1.3); return { bone: 'chest', obj: g }; },
  // 벌 날개: 등에 반투명 타원 날개 두 쌍(진한 테두리), 빠르게 파닥임
  beewings: (k) => { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: k.c || 0xeaf6ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, roughness: 0.1, metalness: 0.2 }); const ed = M(k.c2 || 0x3a2a14);
    const ws = []; for(const sd of [-1, 1]) for(const [len, y, tilt] of [[0.85, 0.35, 0.35], [0.6, 0.05, -0.25]]){ const piv = new THREE.Group(); piv.position.set(sd * 0.12, y, -0.45); g.add(piv);
      const w = new THREE.Mesh(new THREE.CircleGeometry(len / 2, 16), m); w.scale.set(1, 0.42, 1); w.position.set(sd * len / 2, 0, 0); piv.add(w); const rim = new THREE.Mesh(new THREE.RingGeometry(len / 2 - 0.02, len / 2, 24), ed); rim.scale.set(1, 0.42, 1); rim.position.copy(w.position); piv.add(rim);
      piv.rotation.set(0.25, sd * 0.35, sd * tilt); piv.userData = { sd, tilt }; ws.push(piv); }
    if(k.big) g.scale.setScalar(1.3);
    g.userData.efx = t => { for(const p of ws){ const u = p.userData; p.rotation.y = u.sd * (0.35 + Math.sin(t * 28 + (u.tilt > 0 ? 0 : 1.2)) * 0.35); } }; return { bone: 'chest', obj: g, glint: true }; },
  // 장난감 병정 모자(샤코): 높은 원통 + 앞 챙 + 금빛 띠·휘장 + 꼭대기 방울
  shako: (k) => { const g = new THREE.Group(); const m = M(k.c || 0x2a2a3a, { roughness: 0.5 }); const gd = M(k.c2 || 0xffd040, { metalness: 0.6, roughness: 0.3 });
    g.add(mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.62, 16), m, 0, 0.3, 0)); g.add(mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.07, 16), gd, 0, 0.02, 0)); g.add(mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.05, 16), gd, 0, 0.6, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 14, 1, false, -0.9, 1.8), M(0x1a1a1a, { roughness: 0.3 }), 0, 0.0, 0.3, 0.12, 0, 0, [1, 1, 1.1]));
    g.add(mesh(new THREE.CircleGeometry(0.11, 6), gd, 0, 0.34, 0.405)); g.add(mesh(new THREE.SphereGeometry(0.11, 10, 8), M(k.c2 === 0xff3a3a ? 0xff3a3a : 0xff4a4a), 0, 0.72, 0.05));
    g.position.set(0, 0.86, -0.02); g.scale.setScalar(k.big ? 1.25 : k.small ? 0.8 : 0.95); return { bone: 'head', obj: g }; },
  // 양털 모자: 몽글몽글한 흰 털뭉치 여러 개+옆으로 늘어진 작은 양 귀(안쪽 분홍)
  woolhat: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xffffff, { roughness: 1 }); const pk = M(k.c2 || 0xffb0c8, { roughness: 0.8 });
    for(let i = 0; i < 8; i++){ const a = i / 8 * Math.PI * 2; g.add(mesh(new THREE.IcosahedronGeometry(0.2, 1), m, Math.cos(a) * 0.3, 0.1 + (i % 2) * 0.05, Math.sin(a) * 0.3)); }
    g.add(mesh(new THREE.IcosahedronGeometry(0.26, 1), m, 0, 0.28, 0)); for(let i = 0; i < 4; i++){ const a = i / 4 * Math.PI * 2 + 0.4; g.add(mesh(new THREE.IcosahedronGeometry(0.17, 1), m, Math.cos(a) * 0.17, 0.32, Math.sin(a) * 0.17)); }
    for(const sd of [-1, 1]){ g.add(mesh(new THREE.SphereGeometry(0.1, 8, 6), pk, sd * 0.5, -0.02, 0.05, 0, 0, sd * 0.6, [1.6, 0.6, 0.9])); }
    g.position.set(0, 0.86, -0.02); g.scale.setScalar(k.big ? 1.25 : k.small ? 0.8 : 1); return { bone: 'head', obj: g }; },
  // 토끼 귀: 머리 위로 쫑긋 선 하얀 귀 두 개(안쪽 분홍), 한쪽은 살짝 접힘
  bunnyears: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xffffff, { roughness: 0.8 }); const pk = M(k.c2 || 0xffa8c0, { roughness: 0.7 });
    for(const sd of [-1, 1]){ const e = new THREE.Group(); e.position.set(sd * 0.2, 0.05, 0); e.rotation.z = -sd * 0.22; if(sd > 0) e.rotation.x = -0.35;
      e.add(mesh(new THREE.SphereGeometry(0.13, 12, 10), m, 0, 0.36, 0, 0, 0, 0, [0.75, 3.0, 0.45])); e.add(mesh(new THREE.SphereGeometry(0.09, 10, 8), pk, 0, 0.36, 0.035, 0, 0, 0, [0.6, 2.6, 0.3])); g.add(e); }
    g.add(mesh(new THREE.TorusGeometry(0.36, 0.04, 6, 20, Math.PI), M(0xffd040, { metalness: 0.3 }), 0, -0.05, 0));
    g.position.set(0, 0.88, -0.02); g.scale.setScalar(k.big ? 1.25 : k.small ? 0.8 : 1); return { bone: 'head', obj: g }; },
  // 바닷가 밀짚모자: 넓은 챙+낮은 둥근 머리+빨간 띠
  beachhat: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xf0d08a, { roughness: 0.9 }); const rb = M(k.c2 || 0xd8384a, { roughness: 0.6 });
    g.add(mesh(new THREE.CylinderGeometry(0.8, 0.82, 0.04, 24), m, 0, 0.0, 0)); g.add(mesh(new THREE.CylinderGeometry(0.4, 0.44, 0.36, 18), m, 0, 0.18, 0)); g.add(mesh(new THREE.SphereGeometry(0.4, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 0.36, 0, 0, 0, 0, [1, 0.35, 1]));
    g.add(mesh(new THREE.CylinderGeometry(0.445, 0.445, 0.1, 20), rb, 0, 0.07, 0));
    g.position.set(0, 0.86, -0.02); g.rotation.x = -0.08; g.scale.setScalar(k.big ? 1.25 : k.small ? 0.8 : 1); return { bone: 'head', obj: g }; },
  // 수건 모자: 머리 위에 접어 올린 하얀 온천 수건(줄무늬 한 줄)
  towelhat: (k) => { const g = new THREE.Group(); const m = M(k.c || 0xffffff, { roughness: 0.95 }); const st = M(k.c2 || 0x5ab0d8, { roughness: 0.9 });
    g.add(mesh(new THREE.BoxGeometry(0.62, 0.13, 0.44), m, 0, 0.06, 0)); g.add(mesh(new THREE.BoxGeometry(0.56, 0.1, 0.4), m, 0.02, 0.16, 0.01, 0, 0.12, 0));
    g.add(mesh(new THREE.BoxGeometry(0.63, 0.035, 0.45), st, 0, 0.09, 0)); g.add(mesh(new THREE.BoxGeometry(0.2, 0.06, 0.2), m, -0.24, 0.0, 0.24, 0, 0, 0.3));
    g.position.set(0.02, 0.9, -0.02); g.rotation.z = 0.12; g.scale.setScalar(k.big ? 1.3 : k.small ? 0.85 : 1); return { bone: 'head', obj: g }; },
  // 지팡이 사탕: 등에 비스듬히 멘 빨강·흰 줄무늬 사탕(위는 갈고리)
  candycane: (k) => { const g = new THREE.Group(); const w = M(k.c || 0xffffff, { roughness: 0.35 }); const r = M(k.c2 || 0xff3a5a, { roughness: 0.35 });
    const c = new THREE.Group(); c.position.set(0.35, 0.1, -0.42); c.rotation.set(-0.2, 0, -0.35); g.add(c);
    for(let i = 0; i < 9; i++) c.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.15, 8), i % 2 ? r : w, 0, i * 0.15, 0));
    for(let i = 0; i < 6; i++){ const a = i / 5 * Math.PI; c.add(mesh(new THREE.SphereGeometry(0.075, 8, 6), i % 2 ? r : w, -0.2 + Math.cos(a) * 0.2, 1.3 + Math.sin(a) * 0.2, 0)); }
    return { bone: 'chest', obj: g }; },
};

// 영웅 고유 모자·관이 있는지: 있으면 머리 장비 겉모습은 숨겨 개성을 지켜요(능력치는 그대로)
const _headK = {};
export function kitHasHead(kit){ return (kit || []).some(k => { if(!(k.t in _headK)){ const f = B[k.t]; let r = f ? f(k) : []; if(!Array.isArray(r)) r = [r]; _headK[k.t] = r.some(it => it.bone === 'head'); } return _headK[k.t]; }); }
export function addKit(root, wrap, kit, glints){
  for(const k of kit || []){ const f = B[k.t]; if(!f) continue; let r = f(k); if(!Array.isArray(r)) r = [r];
    for(const it of r){ if(it.wrap){ wrap.add(it.obj); if(it.glint && glints) glints.push(it.obj); continue; } const bone = root.getObjectByName(it.bone); if(bone){ bone.add(it.obj); if(it.glint && glints) glints.push(it.obj); } } }
}
