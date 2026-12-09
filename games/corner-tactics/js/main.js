// 모서리 전술기: 화면 흐름(제목 → 편성 → 전투 → 결과)과 전투 연출
import { E, THREE, initRenderer, loadAssets, makeUnit, play, clipLen, flash, unflash, buildBoard, hexPos, hexY, clearMarks, markHex, setSurf, updateSurf, updateCamera, pickHex, toScreen, S } from './engine.js';
import { Battle } from './battle.js';
import { HEROES, ENEMIES, SKILLS, MAPS, CRESTS, STATUS } from './data.js';
import { key, dist } from './hex.js';
import * as FX from './fx.js';
import { initAudio, sfx, playMusic } from './audio.js';

const $ = id => document.getElementById(id);
const REC = /rec=1/.test(location.search);
const SAVE_K = 'corner.save.v1';
const save = Object.assign({ party: ['harin', 'isol', 'garam', 'nuri'], stars: {} }, JSON.parse(localStorage.getItem(SAVE_K) || '{}'));
const persist = () => localStorage.setItem(SAVE_K, JSON.stringify(save));

/* ---------- 시간: 화면 연출은 모두 이 시계로 움직여요(녹화 때 한 장씩 넘기기 위해) ---------- */
let NOW = 0; const timers = [];
const wait = s => new Promise(res => timers.push({ at: NOW + s, res }));
const tweens = [];
function tween(dur, fn){ return new Promise(res => tweens.push({ t: 0, dur, fn, res })); }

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
  if($('title').hidden === false || $('party').hidden === false) E.camYaw += dt * 0.04;
  for(const v of views.values()){ v.ch.mixer.update(dt); if(v.ch.flashT > 0){ v.ch.flashT -= dt; if(v.ch.flashT <= 0) unflash(v.ch); } }
  if(curU && views.get(curU.uid)){ const r = views.get(curU.uid).ch.ring; r.scale.setScalar(1 + Math.sin(NOW * 5) * 0.06); }
  FX.updateFx(dt); updateSurf(NOW); updateCamera(dt);
  E.renderer.render(E.scene, E.camera);
  drawBars();
}
window.step = dt => step(dt);

/* ---------- 제목 · 편성 ---------- */
$('goParty').onclick = () => { initAudio(); sfx.click(); playMusic(0); $('title').hidden = true; openParty(); };
function openParty(){
  $('party').hidden = false; $('hud').hidden = true;
  renderParty();
}
function renderParty(){
  const P = save.party;
  $('heroGrid').innerHTML = HEROES.map(h => {
    const i = P.indexOf(h.id); const C = CRESTS[h.crest];
    return `<button class="hero ${i >= 0 ? 'on' : ''}" data-id="${h.id}">
      ${i >= 0 ? `<span class="slot">${i === 0 ? '리더' : i + 1}</span>` : ''}
      <span class="hico">${h.icon}</span><b>${h.name}</b><small>${h.cls}</small>
      <span class="crest" style="--c:${C.color}">${C.icon} ${C.name}</span>
      <span class="stats">체력 ${h.hp} · 공격 ${h.atk} · 속도 ${h.spd} · 이동 ${h.mov}</span>
      <span class="sk">${h.skills.map(s => `<i title="${SKILLS[s].desc}">${SKILLS[s].icon} ${SKILLS[s].name}</i>`).join('')}</span>
      <span class="lead">리더: ${h.lead.name} — ${h.lead.desc}</span>
    </button>`;
  }).join('');
  $('heroGrid').querySelectorAll('.hero').forEach(b => b.onclick = () => {
    sfx.click(); const id = b.dataset.id; const i = P.indexOf(id);
    if(i >= 0){ if(i === 0 || P.length <= 1) P.splice(i, 1); else { P.splice(i, 1); } }
    else if(P.length < 4) P.push(id); else { P.shift(); P.push(id); }
    persist(); renderParty();
  });
  // 리더 바꾸기: 두 번째 칸을 길게 누르는 대신, 편성 줄에서 눌러 맨 앞으로
  $('partyRow').innerHTML = [0, 1, 2, 3].map(i => { const h = HEROES.find(x => x.id === P[i]); return h ? `<button class="pslot" data-i="${i}">${i === 0 ? '<em>리더</em>' : ''}${h.icon}<b>${h.name}</b></button>` : `<div class="pslot empty">빈 자리</div>`; }).join('');
  $('partyRow').querySelectorAll('.pslot[data-i]').forEach(b => b.onclick = () => { const i = +b.dataset.i; if(i > 0){ const [x] = P.splice(i, 1); P.unshift(x); persist(); renderParty(); sfx.click(); } });
  const cnt = {}; P.forEach(id => { const h = HEROES.find(x => x.id === id); cnt[h.crest] = (cnt[h.crest] || 0) + 1; });
  $('synergy').innerHTML = Object.entries(CRESTS).map(([k, C]) => { const n = cnt[k] || 0; const lv = n >= 4 ? 4 : n >= 2 ? 2 : 0; return `<div class="syn ${lv ? 'on' : ''}" style="--c:${C.color}"><b>${C.icon} ${C.name} ${n}/2</b><small>${lv ? (lv === 4 ? C.four : C.two) : '2명이면: ' + C.two}</small></div>`; }).join('');
  const L = HEROES.find(x => x.id === P[0]);
  $('leaderInfo').textContent = L ? `리더 효과 · ${L.lead.name}: ${L.lead.desc}` : '리더를 골라 주세요';
  $('stageList').innerHTML = MAPS.map((m, i) => { const st = save.stars[m.id] || [false, false, false]; const open = i === 0 || (save.stars[MAPS[i - 1].id] || [])[0]; return `<button class="stage ${i === mapIdx ? 'on' : ''}" data-i="${i}" ${open ? '' : 'disabled'}><b>${i + 1}. ${m.name.split(' · ')[1]}</b><small>${open ? m.goal : '앞 전장을 이기면 열려요'}</small><span>${st.map(x => x ? '★' : '☆').join('')}</span></button>`; }).join('');
  $('stageList').querySelectorAll('.stage').forEach(b => b.onclick = () => { mapIdx = +b.dataset.i; sfx.click(); renderParty(); });
  $('startBattle').disabled = P.length < 1;
}
$('startBattle').onclick = () => { sfx.skill(); startBattle(mapIdx); };

/* ---------- 전투 시작 ---------- */
function startBattle(i, partyOverride){
  mapIdx = i; const m = MAPS[i]; $('title').hidden = true;
  $('party').hidden = true; $('result').hidden = true; $('hud').hidden = false; document.documentElement.classList.add('nr-hide');
  B = new Battle(m, partyOverride || save.party, { seed: 11 + i });
  for(const v of views.values()) E.scene.remove(v.ch.obj); views.clear();
  document.querySelectorAll('.ubar').forEach(e => e.remove());
  for(const ov of E.overlays.values()) E.scene.remove(ov); E.overlays.clear(); FX.clearFx(); clearMarks();
  buildBoard(B, m.act || 1, 5 + i);
  for(const t of B.tiles.values()) if(t.surf) setSurf(t.q, t.r, t.surf, t.t === 'shallow');
  for(const u of B.units) spawnView(u);
  E.camYaw = -0.5; E.camPitch = 0.9;
  $('mName').textContent = m.name; $('mGoal').textContent = m.goal;
  $('mStars').innerHTML = m.stars.map(s => `<span>☆ ${s}</span>`).join('');
  playMusic(B.units.some(u => u.boss) ? 2 : 1);
  showBanner(m.name, m.tip, 2.6);
  run();
}
function spawnView(u){
  const d = u.data;
  const ch = makeUnit(d.model, { hide: d.hide || [], tint: d.tint, weapon: d.weapon, shield: d.shieldItem, scale: d.scale || 1, outline: u.side === 'ally' ? 0x1c2340 : 0x2a1418 });
  ch.ring.material.color.set(u.side === 'ally' ? 0x3d8bff : 0xff5a4e); ch.disc.material.color.set(u.side === 'ally' ? 0x3d8bff : 0xff5a4e);
  const { x, z } = hexPos(u.q, u.r); ch.obj.position.set(x, hexY(u.q, u.r), z); ch.obj.rotation.y = faceRot(u.face);
  E.scene.add(ch.obj); play(ch, 'Idle');
  const bar = document.createElement('div'); bar.className = 'ubar ' + u.side + (u.boss ? ' boss' : '');
  bar.innerHTML = `<div class="nm">${d.icon || ''} ${u.name}</div><div class="hp"><i></i></div><div class="st"></div>`;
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
  v.bar.querySelector('.hp i').style.width = (u.hp / u.maxhp * 100) + '%';
  v.bar.querySelector('.st').innerHTML = Object.keys(u.st).map(k => STATUS[k] ? `<span title="${STATUS[k].name}">${STATUS[k].icon}${u.st[k] > 1 && u.st[k] < 9 ? '<sub>' + u.st[k] + '</sub>' : ''}</span>` : '').join('');
  v.bar.classList.toggle('cur', curU === u);
}

/* ---------- 전투 흐름 ---------- */
async function run(){
  await play_(B.flush());
  while(!B.over){
    const u = B.nextTurn();
    const evs = B.flush();
    await play_(evs);
    if(!u || B.over) break;
    curU = u; for(const x of B.units) refreshBar(x);
    renderTimeline(); renderUnit(u);
    focus(u);
    if(u.side === 'ally' && !REC_AUTO){ await playerTurn(u); }
    else { await aiTurn(u); }
    B.endTurn(u); await play_(B.flush());
    clearMarks();
  }
  curU = null;
  await wait(0.6);
  showResult();
}
let REC_AUTO = false;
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
  const items = [{ id: 'move', name: u.moved ? '이동 끝' : '이동', icon: '👣', dis: u.moved }, ...u.skills.map(s => ({ id: s, name: SKILLS[s].name, icon: SKILLS[s].icon, dis: !B.canUse(u, s), cd: u.cds[s] || 0 })), { id: 'wait', name: '차례 끝', icon: '⏳' }];
  bar.innerHTML = items.map((it, i) => `<button class="skb ${mode === it.id || hot === it.id ? 'on' : ''} ${it.dis ? 'dis' : ''}" data-id="${it.id}"><span class="i">${it.icon}</span><b>${it.name}</b>${it.cd ? `<em>${it.cd}</em>` : ''}${i > 0 && i <= 3 ? `<kbd>${i}</kbd>` : ''}</button>`).join('');
  bar.querySelectorAll('.skb').forEach(b => b.onclick = () => pressSkill(b.dataset.id));
  bar.querySelectorAll('.skb').forEach(b => { const s = SKILLS[b.dataset.id]; if(s && s.desc) b.title = s.desc; });
}
function pressSkill(id){
  const u = curU; if(!turnDone || !u) return;
  sfx.click();
  if(id === 'wait'){ endPlayerTurn(); return; }
  if(id === 'move'){ mode = 'idle'; pend = null; showMoves(u); renderSkillBar(u); $('tip').hidden = true; return; }
  if(!B.canUse(u, id)){ toast(u.acted ? '이번 차례 행동은 끝났어요' : SKILLS[id].needMark ? '표식 걸린 적이 있어야 해요' : `${u.cds[id]}턴 뒤에 다시 쓸 수 있어요`); return; }
  mode = id; pend = null; renderSkillBar(u);
  clearMarks(); const ts = B.targets(u, id);
  for(const h of ts) markHex(h.q, h.r, 0xffb020, 0.3);
  showSkillTip(u, id, ts.length);
  if(SKILLS[id].target === 'self'){ pend = { q: u.q, r: u.r }; markPreview(u, id, u.q, u.r, B.preview(u, id, u.q, u.r)); }
}
function showSkillTip(u, id, n){
  const s = SKILLS[id];
  $('tip').hidden = false;
  $('tip').innerHTML = `<b>${s.icon} ${s.name}</b><p>${s.desc || ''}</p><small>${n ? (s.target === 'self' ? '한 번 더 누르거나 [실행]' : '노란 칸을 눌러 대상 고르기') : '지금 고를 수 있는 대상이 없어요'}</small>`;
}
function markPreview(u, id, q, r, pv){
  clearMarks(); const s = SKILLS[id];
  for(const h of B.targets(u, id)) markHex(h.q, h.r, 0xffb020, 0.16, false);
  for(const h of pv.hexes) markHex(h.q, h.r, 0xff5a4e, 0.42);
  markHex(q, r, 0xffffff, 0.25);
  $('tip').hidden = false;
  const rows = pv.hits.map(h => `<li class="${h.u.side}"><span>${h.u.data.icon || ''} ${h.u.name}</span>${h.heal ? `<b class="heal">+${h.heal}</b>` : h.amt ? `<b>${h.amt}${h.amt >= h.u.hp ? ' 쓰러뜨림' : ''}</b>` : ''}<i>${(h.tags || []).join(' · ')}</i></li>`).join('');
  $('tip').innerHTML = `<b>${s.icon} ${s.name}</b>${pv.notes.length ? `<div class="notes">${pv.notes.map(n => `<span>${n}</span>`).join('')}</div>` : ''}<ul>${rows || '<li>맞는 대상 없음</li>'}</ul><button class="btn primary" id="doIt">실행</button><small>같은 칸을 한 번 더 눌러도 실행돼요</small>`;
  $('doIt').onclick = () => confirmSkill();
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
function tileNote(h){ const t = B.tile(h.q, h.r); const n = []; if(t.t === 'hill') n.push('언덕: 원거리 사거리 +1, 피해 +20%'); if(t.t === 'forest') n.push('숲: 원거리 피해 −25%'); if(t.surf === 'water') n.push('물: 들어서면 젖음'); if(t.surf === 'oil') n.push('기름: 불이 닿으면 폭발'); if(t.surf === 'fire') n.push('불길: 들어서면 화상'); if(t.surf === 'ice') n.push('얼음: 미끄러져 멈춤'); return n.join(' · ') || '평지'; }

// 화면 누르기(끌면 카메라 돌리기)
let drag = null;
$('cv').addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, yaw: E.camYaw, moved: false }; });
addEventListener('pointermove', e => { if(!drag) return; const dx = e.clientX - drag.x; if(Math.abs(dx) > 8) drag.moved = true; if(drag.moved) E.camYaw = drag.yaw - dx * 0.006; });
addEventListener('pointerup', e => { if(drag && !drag.moved && e.target === $('cv')) onTap(e.clientX, e.clientY); drag = null; });
$('cv').addEventListener('wheel', e => { E.camDist = Math.max(14, Math.min(40, E.camDist + e.deltaY * 0.02)); });
addEventListener('keydown', e => {
  if(!curU || !turnDone) return;
  const k = e.key; if(k >= '1' && k <= '3') pressSkill(curU.skills[+k - 1]);
  if(k === 'm' || k === 'M') pressSkill('move'); if(k === ' ' || k === 'Enter'){ if(pend && mode !== 'idle') confirmSkill(); else if(pend) onTapHex(pend); }
  if(k === 'e' || k === 'E') pressSkill('wait'); if(k === 'q') E.camYaw += 0.3; if(k === 'w' && e.shiftKey) E.camYaw -= 0.3;
});

/* ---------- 화면 정보 ---------- */
function renderTimeline(){
  const list = [curU, ...B.forecast(7)];
  $('timeline').innerHTML = list.map((u, i) => `<div class="tl ${u.side} ${i === 0 ? 'now' : ''}" title="${u.name}"><span>${u.data.icon || '?'}</span>${i === 0 ? '<em>지금</em>' : ''}</div>`).join('');
  $('round').textContent = `${B.round}라운드`;
  $('chain').hidden = B.chain < 1; $('chain').innerHTML = `연계 <b>${B.chain + 1}단</b> 준비 · 피해 +${B.chain * 10}%`;
}
function renderUnit(u){
  const d = u.data; const C = d.crest ? CRESTS[d.crest] : null;
  $('ucard').className = 'ucard glass ' + u.side;
  $('ucard').innerHTML = `<div class="uh"><span class="big">${d.icon || ''}</span><div><b>${u.name}</b><small>${d.cls || (u.boss ? '보스' : '적')}${C ? ` · ${C.icon} ${C.name}` : ''}</small></div></div>
    <div class="hpline"><span>체력</span><span>${u.hp} / ${u.maxhp}</span></div><div class="bar"><i style="width:${u.hp / u.maxhp * 100}%"></i></div>
    <div class="meta">공격 ${u.atk} · 방어 ${u.def} · 속도 ${Math.round(B.effSpd(u))} · 이동 ${u.mov}${d.front ? ` · 정면 피해 −${d.front * 100}%` : ''}</div>
    <div class="sts">${Object.keys(u.st).map(k => STATUS[k] ? `<span style="--c:${STATUS[k].color}" title="${STATUS[k].desc}">${STATUS[k].icon} ${STATUS[k].name}</span>` : '').join('')}</div>`;
}
let toastT = null;
function toast(t){ const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, 1800); }
async function showBanner(t, sub, s = 1.6){ const e = $('banner'); e.innerHTML = `<b>${t}</b>${sub ? `<small>${sub}</small>` : ''}`; e.hidden = false; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); await wait(s); e.hidden = true; }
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
      const sk = SKILLS[e.sid]; play(v.ch, e.name, { loop: false });
      if(sk && (sk.cd || sk.aoe)) { sfx.skill(); FX.glow(v.ch.obj.position.x, 1.2, v.ch.obj.position.z, v.u.side === 'ally' ? 0x8ec5ff : 0xff8a6a, 2.4, 0.35); }
      else if(sk && sk.proj) sfx.shoot(); else sfx.swing();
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
      E.scene.add(m); const light = new THREE.PointLight(col, 8, 6); m.add(light);
      const arc = e.kind === 'arrow' ? 0.8 : e.kind === 'jar' || e.kind === 'fireball' ? 2.5 : 1.2;
      const dur = 0.16 + a.distanceTo(b) * 0.035;
      await tween(dur, k => { m.position.lerpVectors(a, b, k); m.position.y += Math.sin(k * Math.PI) * arc; if(Math.random() < 0.6) FX.glow(m.position.x, m.position.y, m.position.z, col, 0.7, 0.18); });
      E.scene.remove(m); FX.burst(b.x, b.y, b.z, col, 1.6, 0.2);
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
      await wait(0.16);
      if(curU) renderUnit(curU);
      break;
    }
    case 'heal': { refreshBar(v.u); floatText(v.u, '+' + e.amt, 'heal'); FX.glow(v.ch.obj.position.x, 1, v.ch.obj.position.z, 0x7dffb0, 2.2, 0.5); sfx.heart(); await wait(0.12); break; }
    case 'status': { refreshBar(v.u); if(e.add === 'frozen'){ v.ch.mats.forEach(m => m.color && m.color.lerp(new THREE.Color(0x9fdcff), 0.5)); } break; }
    case 'text': { floatText(v.u, e.txt, 'note'); await wait(0.25); break; }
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
    case 'chainEnd': break;
    case 'end': break;
  }
}

/* ---------- 결과 ---------- */
function showResult(){
  const st = B.stars(); const m = MAPS[mapIdx];
  const prev = save.stars[m.id] || [false, false, false]; save.stars[m.id] = prev.map((x, i) => x || st[i]); persist();
  $('result').hidden = false; $('hud').hidden = true; document.documentElement.classList.remove('nr-hide');
  $('resTitle').textContent = B.over === 'win' ? '승리' : '패배';
  $('resStars').innerHTML = m.stars.map((s, i) => `<div class="${st[i] ? 'on' : ''}">${st[i] ? '★' : '☆'} ${s}</div>`).join('');
  $('resInfo').textContent = `${B.round}라운드 · 최대 연계 ${B.maxChain}단 · 폭발로 쓰러뜨림 ${B.boomKills}`;
  $('resNext').hidden = !(B.over === 'win' && mapIdx < MAPS.length - 1);
  B.over === 'win' ? sfx.clear() : sfx.lose(); playMusic(3);
}
$('resRetry').onclick = () => startBattle(mapIdx);
$('resNext').onclick = () => startBattle(mapIdx + 1);
$('resParty').onclick = () => { $('result').hidden = true; openParty(); };
$('quit').onclick = () => { if(confirmQuit()) { endPlayerTurn(); B.over = 'lose'; } };
function confirmQuit(){ return true; }

// 녹화·점검용
window.__ct = { get B(){ return B; }, startBattle, auto(v){ REC_AUTO = v; }, onTap, pressSkill, views, E };
boot();
