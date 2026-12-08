/* 블레스 누크 옷장: 미니어처 매장처럼 보는 3D 옷장
   - 흰·회색 매장 모형 안에 내 옷이 종류별 레일·선반·진열대에 놓여요.
   - 옷을 고르면 빨갛게 표시되고 카메라가 그 자리로 다가가요.
   - 화면 글자(검색창·카드)는 app.js가 그리고, 여기서는 3D만 맡아요. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const WHITE = 0xf4f4f6, FLOOR = 0xe4e4e7, METAL = 0xb9bac0, RED = 0xe5322d;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/* ---------- 옷 모양(2D 외곽선을 얇게 돌출) ---------- */
function shapeTop(w, h, sleeve){ const s = new THREE.Shape(), hw = w / 2, sl = sleeve;
  s.moveTo(-hw * .35, 0); s.lineTo(-hw, -.06); s.lineTo(-hw - sl * .55, -.06 - sl); s.lineTo(-hw - sl * .55 + .07, -.1 - sl); s.lineTo(-hw * .82, -.2);
  s.lineTo(-hw * .85, -h); s.lineTo(hw * .85, -h); s.lineTo(hw * .82, -.2); s.lineTo(hw + sl * .55 - .07, -.1 - sl); s.lineTo(hw + sl * .55, -.06 - sl); s.lineTo(hw, -.06); s.lineTo(hw * .35, 0);
  s.quadraticCurveTo(0, -.07, -hw * .35, 0); return s; }
function shapeDress(w, h){ const s = new THREE.Shape(), hw = w / 2;
  s.moveTo(-hw * .35, 0); s.lineTo(-hw * .8, -.04); s.lineTo(-hw * .78, -.3); s.lineTo(-hw * .62, -.42); s.lineTo(-hw * 1.25, -h); s.lineTo(hw * 1.25, -h); s.lineTo(hw * .62, -.42); s.lineTo(hw * .78, -.3); s.lineTo(hw * .8, -.04); s.lineTo(hw * .35, 0);
  s.quadraticCurveTo(0, -.09, -hw * .35, 0); return s; }
function shapePants(w, h, short){ const s = new THREE.Shape(), hw = w / 2, L = short ? h * .45 : h;
  s.moveTo(-hw, 0); s.lineTo(hw, 0); s.lineTo(hw * 1.05, -L); s.lineTo(hw * .12, -L); s.lineTo(0, -.24); s.lineTo(-hw * .12, -L); s.lineTo(-hw * 1.05, -L); s.closePath(); return s; }
function shapeSkirt(w, h){ const s = new THREE.Shape(), hw = w / 2; s.moveTo(-hw * .7, 0); s.lineTo(hw * .7, 0); s.lineTo(hw * 1.15, -h); s.lineTo(-hw * 1.15, -h); s.closePath(); return s; }
const geoCache = {};
function garmentGeo(sub, cat){
  const key = cat + ':' + sub; if(geoCache[key]) return geoCache[key];
  let sh, y0 = 0;
  const long = ['longskirt', 'coat', 'trench', 'padding'].includes(sub);
  if(cat === 'top') sh = shapeTop(.46, ['sleeveless'].includes(sub) ? .56 : .6, ['sleeveless'].includes(sub) ? 0 : ['tee', 'polo', 'sporttop'].includes(sub) ? .1 : .32);
  else if(cat === 'outer') sh = shapeTop(.5, long ? .98 : .66, .36);
  else if(cat === 'dress') sh = shapeDress(.42, .95);
  else if(cat === 'bottom') sh = ['skirt', 'longskirt'].includes(sub) ? shapeSkirt(.4, sub === 'longskirt' ? .8 : .45) : shapePants(.4, .95, sub === 'shorts');
  const g = new THREE.ExtrudeGeometry(sh, { depth:sub === 'padding' ? .07 : cat === 'outer' ? .04 : .025, bevelEnabled:true, bevelThickness:.012, bevelSize:.012, bevelSegments:2, curveSegments:6 });
  g.translate(0, y0 - .03, -.02);
  return (geoCache[key] = g);
}

export function createStore(canvas, opt){
  const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, .1, 200);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = .08; controls.screenSpacePanning = false;
  controls.minDistance = 1.2; controls.maxDistance = 40; controls.maxPolarAngle = 1.32;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfd0d6, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(-8, 16, 10); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; scene.add(sun); scene.add(sun.target);

  const mat = (c, r = .85, m = 0) => new THREE.MeshStandardMaterial({ color:c, roughness:r, metalness:m });
  const M = { white:mat(WHITE, .9), floor:mat(FLOOR, .95), metal:mat(METAL, .35, .7), glass:new THREE.MeshPhysicalMaterial({ color:0xffffff, roughness:.05, transmission:.85, thickness:.02, transparent:true, opacity:.35 }), dark:mat(0x8f9096, .6) };
  const world = new THREE.Group(); scene.add(world);
  const pickables = [], byId = new Map();
  let real = !!opt.real, selected = null, size = { w:10, d:8 };
  const add = (geo, m, x, y, z, cast = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; world.add(o); return o; };
  const box = (w, h, d, m, x, y, z, r = .015) => add(new RoundedBoxGeometry(w, h, d, 2, r), m, x, y + h / 2, z);

  function rail(x, z, len, rotY){
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY || 0; world.add(g);
    const post = new THREE.CylinderGeometry(.015, .015, 1.55, 10), foot = new THREE.CylinderGeometry(.12, .12, .02, 20);
    for(const s of [-1, 1]){ const p = new THREE.Mesh(post, M.metal); p.position.set(s * len / 2, .775, 0); p.castShadow = true; g.add(p); const f = new THREE.Mesh(foot, M.metal); f.position.set(s * len / 2, .01, 0); f.receiveShadow = true; g.add(f); }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, len + .04, 10), M.metal); bar.rotation.z = Math.PI / 2; bar.position.y = 1.55; bar.castShadow = true; g.add(bar);
    return g;
  }
  function hangOn(g, items, len){
    const n = items.length, gap = Math.min(.16, (len - .2) / Math.max(1, n - 1));
    items.forEach((it, i) => {
      const cat = opt.catOf(it), sub = it.sub;
      const hold = new THREE.Group(); hold.position.set(-((n - 1) * gap) / 2 + i * gap, 1.55, 0); hold.rotation.y = Math.PI / 2 * .78; g.add(hold);
      const hook = new THREE.Mesh(new THREE.TorusGeometry(.03, .005, 6, 12, Math.PI * 1.3), M.metal); hook.rotation.z = Math.PI * .1; hook.position.y = .02; hold.add(hook);
      const hanger = new THREE.Mesh(new THREE.BoxGeometry(.4, .012, .012), M.dark); hanger.position.y = -.03; hold.add(hanger);
      const m = new THREE.MeshStandardMaterial({ color:WHITE, roughness:.92 });
      const gar = new THREE.Mesh(garmentGeo(sub, cat), m); gar.castShadow = true; gar.receiveShadow = true; gar.position.y = -.035; hold.add(gar);
      reg(it, gar, hold);
    });
  }
  function reg(it, mesh, anchor){ mesh.userData.id = it.id; pickables.push(mesh); byId.set(it.id, { it, mesh, anchor }); paint(it.id); }
  function paint(id){ const e = byId.get(id); if(!e) return; const c = opt.colorOf(e.it), on = selected === id;
    const base = real ? new THREE.Color(c) : new THREE.Color(WHITE).lerp(new THREE.Color(c), .1);
    e.mesh.material.color.copy(on ? new THREE.Color(RED) : base); e.mesh.material.emissive = new THREE.Color(on ? 0x3a0705 : 0x000000); }

  function build(items){
    // 비우기
    world.traverse(o => { if(o.geometry && !Object.values(geoCache).includes(o.geometry)) o.geometry.dispose(); if(o.material && !Object.values(M).includes(o.material)) o.material.dispose(); });
    world.clear(); pickables.length = 0; byId.clear();
    const by = c => items.filter(i => opt.catOf(i) === c);
    const zones = [['outer', by('outer')], ['top', by('top')], ['dress', by('dress')], ['bottom', by('bottom')]].filter(z => z[1].length);
    const PER = 9, LEN = 1.6;
    // 레일 배치: 줄마다 2개씩, 종류가 바뀌면 줄을 바꿈
    const rails = []; zones.forEach(([cat, list]) => { for(let i = 0; i < list.length; i += PER) rails.push({ cat, list:list.slice(i, i + PER) }); });
    const cols = 2, rowGap = 1.25, colGap = 2.3;
    const rows = Math.ceil(rails.length / cols);
    const w = Math.max(8, cols * colGap + 4.2), d = Math.max(6.5, rows * rowGap + 3.2);
    size = { w, d };
    // 바닥 모형판
    const tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#eceef0'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(0,0,0,.06)'; g.lineWidth = 2; for(let i = 0; i <= 256; i += 64){ g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 1.2, d / 1.2); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const floorM = new THREE.MeshStandardMaterial({ map:tex, roughness:.9 });
    const base = add(new RoundedBoxGeometry(w + .6, .35, d + .6, 3, .06), M.white, 0, -.175, 0); base.castShadow = false;
    const fl = add(new THREE.PlaneGeometry(w, d), floorM, 0, .002, 0, false); fl.rotation.x = -Math.PI / 2;
    // 낮은 벽(뒤·왼쪽)과 유리 칸막이
    box(w, 1.1, .12, M.white, 0, 0, -d / 2 + .06);
    box(.12, 1.1, d, M.white, -w / 2 + .06, 0, 0);
    add(new THREE.BoxGeometry(.02, .9, 2.2), M.glass, w / 2 - 1.6, .45, d / 2 - 1.4, false);
    // 레일
    const x0 = -w / 2 + 1.9, z0 = -d / 2 + 1.3;
    rails.forEach((r, i) => { const col = i % cols, row = Math.floor(i / cols); const g = rail(x0 + col * colGap, z0 + row * rowGap, LEN, 0); hangOn(g, r.list, LEN); });
    // 신발 선반(오른쪽 벽쪽)
    const shoes = by('shoes'), bags = by('bag'), accs = by('acc');
    const sx = w / 2 - .9, sz = -d / 2 + .5;
    if(shoes.length){
      const shelfN = Math.max(1, Math.ceil(shoes.length / 12));
      for(let k = 0; k < shelfN; k++){
        const zz = sz + k * 1.5, part = shoes.slice(k * 12, k * 12 + 12);
        box(1.3, 1.5, .42, M.white, sx, 0, zz);
        for(let l = 0; l < 4; l++) box(1.22, .02, .4, M.white, sx, .2 + l * .34, zz + .02);
        part.forEach((it, i) => { const lv = Math.floor(i / 3), c = i % 3; const g = new THREE.Group(); g.position.set(sx - .4 + c * .4, .22 + lv * .34, zz + .06); world.add(g);
          const m = new THREE.MeshStandardMaterial({ color:WHITE, roughness:.7 }); const geo = new RoundedBoxGeometry(.1, it.sub === 'boots' ? .2 : .07, .24, 2, .03);
          const a = new THREE.Mesh(geo, m), b = new THREE.Mesh(geo, m); a.position.set(-.06, (it.sub === 'boots' ? .1 : .035), 0); b.position.set(.06, (it.sub === 'boots' ? .1 : .035), 0); [a, b].forEach(o => { o.castShadow = true; g.add(o); o.userData.id = it.id; });
          pickables.push(b); byId.set(it.id, { it, mesh:a, anchor:g, twin:b }); a.userData.id = it.id; pickables.push(a); paint(it.id); });
      }
    }
    // 가방·소품 진열대(가운데 앞쪽)
    const tx = w / 2 - 2.3, tz = d / 2 - 1.3, pieces = [...bags, ...accs];
    if(pieces.length){
      const tables = Math.ceil(pieces.length / 8);
      for(let k = 0; k < tables; k++){
        const xx = tx - k * 1.7; box(1.4, .78, .8, M.white, xx, 0, tz);
        pieces.slice(k * 8, k * 8 + 8).forEach((it, i) => { const c = i % 4, r = Math.floor(i / 4); const g = new THREE.Group(); g.position.set(xx - .5 + c * .33, .78, tz - .18 + r * .36); world.add(g);
          const m = new THREE.MeshStandardMaterial({ color:WHITE, roughness:.6 }); let mesh;
          if(opt.catOf(it) === 'bag'){ mesh = new THREE.Mesh(new RoundedBoxGeometry(.24, .18, .1, 2, .03), m); mesh.position.y = .09; const h = new THREE.Mesh(new THREE.TorusGeometry(.07, .008, 6, 16, Math.PI), m); h.position.y = .18; g.add(h); }
          else { mesh = new THREE.Mesh(it.sub === 'cap' || it.sub === 'beanie' ? new THREE.SphereGeometry(.08, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2) : new RoundedBoxGeometry(.14, .04, .1, 2, .015), m); mesh.position.y = .02; }
          mesh.castShadow = true; g.add(mesh); reg(it, mesh, g); });
      }
    }
    // 마네킹 2개(오늘 추천을 입은 색)
    const look = opt.look ? opt.look() : null;
    [[w / 2 - 1.2, d / 2 - .7], [-w / 2 + .9, d / 2 - .8]].forEach(([x, z], k) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -.5 + k; world.add(g);
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(.17, .55, 6, 16), mat(look && look[k] ? look[k].top : WHITE, .7)); body.position.y = 1.15; body.scale.z = .7; body.castShadow = true; g.add(body);
      const legs = new THREE.Mesh(new THREE.CylinderGeometry(.15, .1, .75, 16), mat(look && look[k] ? look[k].bottom : 0xdedee2, .7)); legs.position.y = .5; legs.castShadow = true; g.add(legs);
      const head = new THREE.Mesh(new THREE.SphereGeometry(.1, 20, 14), M.white); head.position.y = 1.65; head.castShadow = true; g.add(head);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .12, 8), M.metal); pole.position.y = .06; g.add(pole);
      const ft = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, .02, 20), M.metal); ft.position.y = .01; g.add(ft);
    });
    // 계산대 모양 상자·작은 화분 같은 소품으로 매장 느낌
    box(1.2, .9, .5, M.white, -w / 2 + 1.0, 0, d / 2 - 2.2);
    // 그림자 범위
    const sc = sun.shadow.camera, r = Math.max(w, d) * .75; sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 1; sc.far = 60; sc.updateProjectionMatrix();
  }

  /* ----- 카메라 ----- */
  let anim = null;
  const overview = () => { const dist = Math.max(size.w, size.d) * (canvas.clientWidth > 700 ? 1.75 : 2.5); return { pos:new THREE.Vector3(dist * .62, dist * .78, dist * .82), target:new THREE.Vector3(0, .3, 0) }; };
  function fly(pos, target, ms = 1100){ anim = { t0:performance.now(), ms, p0:camera.position.clone(), t0v:controls.target.clone(), p1:pos, t1:target }; }
  function frameAll(instant){ const o = overview(); if(instant){ camera.position.copy(o.pos); controls.target.copy(o.target); controls.update(); } else fly(o.pos, o.target); }

  function focus(id){
    const prev = selected; selected = id || null;
    if(prev) paint(prev); if(selected) paint(selected);
    const e = id && byId.get(id); if(!e){ frameAll(); return; }
    const p = e.mesh.getWorldPosition(new THREE.Vector3()); const bb = new THREE.Box3().setFromObject(e.mesh); bb.getCenter(p);
    const dir = new THREE.Vector3(.75, .5, 1).normalize(), wide = canvas.clientWidth > 700;
    const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize();
    const tgt = p.clone().add(right.multiplyScalar(wide ? -.55 : 0)).add(new THREE.Vector3(0, wide ? 0 : -.35, 0));
    fly(tgt.clone().add(dir.multiplyScalar(wide ? 4.6 : 4.4)), tgt, 1200);
  }

  /* ----- 고르기(클릭) ----- */
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let down = null;
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', e => {
    if(!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; down = null;
    const r = canvas.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ptr, camera); const hit = ray.intersectObjects(pickables, false)[0];
    if(hit) opt.onPick && opt.onPick(hit.object.userData.id); else opt.onPick && opt.onPick(null);
  });
  canvas.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ptr, camera); canvas.style.cursor = ray.intersectObjects(pickables, false).length ? 'pointer' : 'grab';
  });
  controls.addEventListener('start', () => { anim = null; });

  function resize(){ const w = canvas.clientWidth || 300, h = canvas.clientHeight || 300; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  const ro = new ResizeObserver(resize); ro.observe(canvas); resize();
  let raf = 0, alive = true;
  function loop(now){
    if(!alive) return; raf = requestAnimationFrame(loop);
    if(anim){ const t = Math.min(1, (now - anim.t0) / anim.ms), k = ease(t); camera.position.lerpVectors(anim.p0, anim.p1, k); controls.target.lerpVectors(anim.t0v, anim.t1, k); if(t >= 1) anim = null; }
    controls.update(); renderer.render(scene, camera);
  }
  build(opt.items || []); frameAll(true);
  // 처음: 위에서 내려다보다가 살짝 다가오는 연출
  if(!opt.calm){ const o = overview(); camera.position.copy(o.pos.clone().multiplyScalar(1.35)); fly(o.pos, o.target, 1600); }
  raf = requestAnimationFrame(loop);
  return {
    focus, reset(){ focus(null); },
    setReal(v){ real = !!v; byId.forEach((_, id) => paint(id)); },
    rebuild(items){ selected = null; build(items); frameAll(true); },
    dispose(){ alive = false; cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); world.traverse(o => { o.geometry && o.geometry.dispose(); }); renderer.dispose(); }
  };
}
