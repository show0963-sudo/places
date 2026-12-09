// 화면 글자·창: 캠프, 전투 정보, 결과, 대장간, 업적, 랭킹, 설정
import { HEROES, HERO_ORDER, ISLANDS, BLESSINGS, FAMILIES, FORGE, ACH } from './data.js';
const famOf = bless => Object.keys(FAMILIES).map(f => ({ f, F: FAMILIES[f], n: BLESSINGS.filter(x => x.fam === f && bless[x.id]).length })).filter(o => o.n > 0);
import { sfx, initAudio, setMusic, setSfx } from './audio.js';

const $ = id => document.getElementById(id);
const G = () => window.__G;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Math.round(n).toLocaleString('ko-KR');
const mmss = s => `${Math.floor(s / 60)}분 ${String(Math.floor(s % 60)).padStart(2, '0')}초`;

export function openModal(html){ $('modal').innerHTML = html; $('modalWrap').hidden = false; $('modal').scrollTop = 0; }
export function closeModal(){ $('modalWrap').hidden = true; $('modal').innerHTML = ''; }
let toastT = null;
export function toast(msg){ const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
let banT = null;
export function banner(big, small = '', sec = 1.6){
  $('bannerBig').textContent = big; $('bannerBig').style.display = big ? '' : 'none'; const s = $('bannerSmall'); s.textContent = small; s.style.display = small ? '' : 'none';
  $('banner').classList.add('on'); clearTimeout(banT); banT = setTimeout(() => $('banner').classList.remove('on'), sec * 1000);
}


/* 기술 아이콘(선 그림) */
const SV = d => `<svg viewBox="0 0 24 24">${d}</svg>`;
const ICONS = {
  sword: SV('<path d="M4 4h4l9 9-4 4-9-9z"/><path d="M11 20l9-9M16.5 16.5L21 21"/>'),
  axe: SV('<path d="M5 21L15 8"/><path d="M13 4c3-1 6 0 7 2-2 4-5 6-9 6l-1-1c0-3 1-5 3-7z"/>'),
  wand: SV('<path d="M4 20l10-10"/><path d="M15 3l1.2 2.8L19 7l-2.8 1.2L15 11l-1.2-2.8L11 7l2.8-1.2z"/>'),
  daggers: SV('<path d="M5 19l9-9M14 10l4-6 2 2-6 4"/><path d="M19 19l-9-9M10 10L6 4 4 6l6 4"/>'),
  shield: SV('<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M8 12h8M12 8v8"/>'),
  whirl: SV('<path d="M12 12m-2 0a2 2 0 104 0 4 4 0 10-8 0 6 6 0 1012 0 8 8 0 10-16 0"/>'),
  meteor: SV('<circle cx="15" cy="15" r="4"/><path d="M3 3l8 8M7 3l6 6M3 7l6 6"/>'),
  smoke: SV('<path d="M5 15a3 3 0 010-6 4 4 0 017.5-1.5A3.5 3.5 0 1118 15z"/><path d="M8 19h9M10 22h5"/>'),
  roll: SV('<path d="M20 12a8 8 0 11-3-6.2"/><path d="M20 4v4h-4"/><path d="M9 12l2 2 4-4"/>'),
  burst: SV('<path d="M12 2l2.4 6.2L21 9l-5 4.4L17.5 21 12 17.3 6.5 21 8 13.4 3 9l6.6-.8z"/>'),
};
const HERO_IC = { knight:['sword','shield'], barbarian:['axe','whirl'], mage:['wand','meteor'], rogue:['daggers','smoke'] };
let slotEls = null; const slotPrev = {};
function slots(){ if(!slotEls){ slotEls = {}; document.querySelectorAll('[data-slot]').forEach(el => (slotEls[el.dataset.slot] ||= []).push(el)); } return slotEls; }
function setSlot(name, k, num, cls){
  for(const el of slots()[name] || []){
    if(k !== null) el.style.setProperty(name === 'ult' || name === 'atk' ? '--u' : '--k', k.toFixed(3));
    if(num !== undefined){ const n = el.querySelector('.cdn'); if(n) n.textContent = num; }
    if(cls) for(const [c, on] of Object.entries(cls)) el.classList.toggle(c, on);
    if(name === 'skill' || name === 'dodge') el.classList.toggle('cooling', k > 0.001);
  }
}
function popSlot(name){ for(const el of slots()[name] || []){ el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } }

let last = {};
export const UI = {
  showHud(on){
    $('hud').hidden = !on; $('camp').hidden = on; if(!on && $('coach')){ $('coach').hidden = true; UI.tutGlow && UI.tutGlow(null); }
    const touch = G().input.touch; $('touch').hidden = !on || !touch; $('keys').hidden = !on || touch;
    if(on){ last = {}; const h = HEROES[G().run.hero]; UI.skillIcons(h); const f = $('hudFace'); f.textContent = h.name[0]; f.style.background = h.color; UI.blessBar(); }
  },
  skillIcons(h){
    const [a, k] = HERO_IC[h.id] || ['sword', 'burst'];
    document.querySelectorAll('[data-ic]').forEach(el => { const t = el.dataset.ic; el.innerHTML = ICONS[t === 'atk' ? a : t === 'skill' ? k : t === 'dodge' ? 'roll' : 'burst']; });
    const sn = $('skillName'), un = $('ultName'); if(sn) sn.textContent = h.skill.name; if(un) un.textContent = h.ult ? h.ult.name : '필살기';
  },
  combo(n){ const el = $('comboTxt'); if(n >= 5){ el.textContent = `${n} 연속!`; el.style.opacity = 1; } else el.style.opacity = 0; },
  boss(name, k){ if(!name){ $('bossBar').hidden = true; return; } $('bossBar').hidden = false; $('bossName').textContent = name; $('bossFill').style.width = (k * 100) + '%'; },
  place(){
    const r = G().run; const isl = r.diff === 'tower' ? ISLANDS[Math.floor(r.floor / 5) % 5] : ISLANDS[r.island];
    $('placeTxt').textContent = r.diff === 'tower' ? `탑 ${r.floor + 1}층` : `${isl.name}${r.diff === 'hard' ? ' · 어려움' : ''}`;
  },
  rooms(){
    const r = G().run; const el = $('roomDots');
    if(r.diff === 'tower'){ const base = Math.floor(r.floor / 5) * 5; el.innerHTML = Array.from({ length: 5 }, (_, i) => `<i class="${base + i < r.floor ? 'done' : base + i === r.floor ? 'cur' : ''}"></i>`).join(''); return; }
    el.innerHTML = Array.from({ length: 25 }, (_, i) => { const idx = r.island * 5 + r.room; return `<i class="${i < idx ? 'done' : i === idx ? 'cur' : ''}"></i>`; }).join('');
  },
  hint(text, sec){ const h = $('hintTxt'); h.textContent = text; h.hidden = false; clearTimeout(UI._ht); UI._ht = setTimeout(() => h.hidden = true, sec * 1000); },
  blessBar(){
    const r = G().run; if(!r) return;
    $('blessBar').innerHTML = famOf(r.bless).filter(o => o.n >= 3).map(o => `<span class="setchip" style="--fc:${o.F.col}" title="${esc(o.F.name)} 세트: ${esc(o.n >= 5 ? o.F.t5 : o.F.t3)}">${o.F.icon}<em>${o.n >= 5 ? 5 : 3}</em></span>`).join('') + Object.entries(r.bless).map(([id, n]) => { const b = BLESSINGS.find(x => x.id === id); return `<span title="${esc(b.name)}: ${esc(b.desc)}">${b.icon}${n > 1 ? `<em>${n}</em>` : ''}</span>`; }).join('');
  },
  hud(P, r, boss){
    const hp = Math.max(0, Math.ceil(P.hp)), k = hp / P.maxHp;
    if(last.hp !== hp || last.max !== P.maxHp){ last.hp = hp; last.max = P.maxHp; const f = $('hpFill'); f.style.width = (k * 100) + '%'; f.classList.toggle('low', k < 0.3); $('hpTxt').textContent = `${hp} / ${P.maxHp}`; }
    if(last.coins !== r.coins){ last.coins = r.coins; $('coinTxt').textContent = fmt(r.coins); }
    if(boss){ const bk = Math.max(0, boss.hp / boss.maxHp); if(Math.abs((last.bk ?? -1) - bk) > 0.002){ last.bk = bk; $('bossFill').style.width = (bk * 100) + '%'; } }
    // 기술 칸: 쿨타임 부채꼴·숫자, 준비되면 반짝
    const cd = P.skillCd, max = P.hero.skill.cd * (1 - r.stats.cdr), ck = Math.round(cd * 20);
    if(last.cd !== ck){ if(last.cd > 0 && ck === 0) popSlot('skill'); last.cd = ck; const c2 = ck === 0 ? 0 : cd; setSlot('skill', c2 / max, c2 > 0 ? Math.ceil(c2) + '' : ''); } // 반올림이 0이면 끝난 걸로: 0.02초 남은 채 멈춰 '1'과 부채꼴이 남던 문제
    const dmax = r.stats.dodgeCd || 1, dk = Math.round(P.dodgeCd * 20);
    if(last.dk !== dk){ last.dk = dk; setSlot('dodge', dk === 0 ? 0 : P.dodgeCd / dmax); }
    const u = Math.floor(P.ult || 0);
    if(last.u !== u){ if(last.u < 100 && u >= 100) popSlot('ult'); last.u = u; setSlot('ult', u / 100, undefined, { ready: u >= 100 }); }
    const ch = Math.round((P.state === 'charge' ? P.charge : 0) * 40);
    if(last.ch !== ch){ last.ch = ch; setSlot('atk', ch / 40, undefined, { charging: ch > 0, full: ch >= 40 }); }
  },
  pause(){
    const g = G(); if(g.mode !== 'run') return; g.mode = 'pause'; g.input.atk = false; sfx.click();
    const r = g.run, st = r.stats;
    openModal(`<h2>잠깐 멈춤</h2><p class="lead">${esc(HEROES[r.hero].name)} · ${r.diff === 'tower' ? `탑 ${r.floor + 1}층` : `${ISLANDS[r.island].name} ${r.room + 1}/5`} · ${mmss(r.time)}</p>
      <div class="res-grid"><div><small>공격력</small><b>${st.atk.toFixed(1)}</b></div><div><small>공격 속도</small><b>${Math.round(st.rate / HEROES[r.hero].rate * 100)}%</b></div><div><small>치명타</small><b>${Math.round(st.crit * 100)}%</b></div><div><small>이동</small><b>${st.spd.toFixed(1)}</b></div><div><small>쓰러뜨림</small><b>${fmt(r.kills)}</b></div><div><small>점수</small><b>${fmt(r.score)}</b></div></div>
      <div class="famrow">${famOf(r.bless).map(o => `<div class="famc${o.n >= 3 ? ' on' : ''}" style="--fc:${o.F.col}"><b>${o.F.icon} ${esc(o.F.name)} ${Math.min(o.n, 5)}/${o.n >= 3 ? 5 : 3}</b><small>${o.n >= 3 ? '켜짐: ' + esc(o.n >= 5 ? o.F.t5 : o.F.t3) : '3개면: ' + esc(o.F.t3)}${o.n >= 3 && o.n < 5 ? ' · 5개면: ' + esc(o.F.t5) : ''}</small></div>`).join('')}</div>
      <div class="list">${Object.entries(r.bless).map(([id, n]) => { const b = BLESSINGS.find(x => x.id === id); return `<div class="lrow"><span class="ic">${b.icon}</span><div class="tx"><b>${esc(b.name)} ${n > 1 ? '×' + n : ''}</b><small>${esc(b.desc)}</small></div></div>`; }).join('') || '<div class="lrow"><div class="tx"><small>아직 받은 축복이 없어요</small></div></div>'}</div>
      ${window.PauseKit ? PauseKit.goals(ACH, g.save.ach) : ''}
      <div class="foot"><button class="btn" id="pQuit">캠프로 돌아가기</button><button class="btn" id="pSet">설정</button><button class="btn primary" id="pGo">계속하기</button></div>`);
    $('pGo').onclick = UI.resume; $('pSet').onclick = () => openSettings(true);
    $('pQuit').onclick = () => { if($('pQuit').dataset.sure){ g.mode = 'run'; closeModal(); window.__endRun && window.__endRun(); g.quitToCamp(); } else { $('pQuit').dataset.sure = 1; $('pQuit').textContent = '정말 그만둘까요? (기록 없음)'; } };
  },
  resume(){ const g = G(); closeModal(); g.mode = 'run'; },
  camp(){
    const g = G(), s = g.save;
    $('camp').hidden = false; $('hud').hidden = true; $('touch').hidden = true; $('keys').hidden = true;
    $('dustTxt').textContent = fmt(s.dust);
    $('achCount').textContent = `${Object.keys(s.ach).length}/${ACH.length}`;
    $('heroCards').innerHTML = HERO_ORDER.map(id => { const h = HEROES[id], own = !!s.heroes[id];
      return `<button class="hcard ${s.hero === id ? 'on' : ''} ${own ? '' : 'lock'}" data-h="${id}"><span class="dot" style="background:${h.color}">${own ? h.name[0] : '🔒'}</span><b>${h.name}</b><small>${own ? (s.hero === id ? '선택됨' : '고르기') : `💎 ${h.price}`}</small></button>`; }).join('');
    const h = HEROES[s.hero];
    const mx = k => Math.max(...HERO_ORDER.map(id => HEROES[id][k])), bar = (lab, v, k) => `<div class="sbar"><small>${lab}</small><i><em style="width:${Math.round(v / mx(k) * 100)}%;background:${h.color}"></em></i><b>${v}</b></div>`;
    $('heroInfo').innerHTML = `<div class="hi-head"><span class="hi-dot" style="background:${h.color}">${h.name[0]}</span><div><b>${h.name}</b><span class="tag">${h.ranged ? '원거리' : '근거리'}</span><p>${esc(h.desc)}</p></div></div>
      <div class="ab"><span class="abi" style="--c:#34C759">🛡️</span><div><small>특기</small><p>${esc(h.passive)}</p></div></div>
      <div class="ab"><span class="abi" style="--c:#007AFF">⚡</span><div><small>기술 · ${h.skill.cd}초</small><p><b>${esc(h.skill.name)}</b> ${esc(h.skill.desc)}</p></div></div>
      <div class="ab"><span class="abi" style="--c:#FF9500">✨</span><div><small>필살기 · 때릴수록 충전</small><p><b>${esc(h.ult.name)}</b> ${esc(h.ult.desc)}</p></div></div>
      <div class="sbars">${bar('체력', h.hp, 'hp')}${bar('공격', h.atk, 'atk')}${bar('속도', h.spd, 'spd')}</div>`;
    $('heroInfo').onclick = () => $('heroInfo').classList.toggle('full');
    document.querySelectorAll('.hcard').forEach(b => b.onclick = () => {
      initAudio(); const id = b.dataset.h, hh = HEROES[id];
      if(!s.heroes[id]){
        if(s.dust < hh.price){ toast(`별가루가 ${hh.price - s.dust} 더 필요해요`); sfx.click(); return; }
        if(b.dataset.sure !== '1'){ document.querySelectorAll('.hcard').forEach(x => delete x.dataset.sure); b.dataset.sure = '1'; b.querySelector('small').textContent = '한 번 더 눌러 데려오기'; return; }
        s.dust -= hh.price; s.heroes[id] = true; sfx.legend(); toast(`${hh.name}이(가) 원정대에 들어왔어요`);
        if(HERO_ORDER.every(x => s.heroes[x])) g.unlock('allhero');
      } else sfx.click();
      s.hero = id; g.persist(); UI.camp(); g.buildCampHeroes(); g.cheer();
    });
    $('goNormal').onclick = () => { sfx.click(); g.startRun('normal'); };
    const hard = $('goHard'); hard.classList.toggle('locked', !s.cleared.normal); hard.textContent = s.cleared.normal ? '어려움 · 점수 ×1.5' : '어려움 🔒';
    hard.onclick = () => { sfx.click(); if(!s.cleared.normal){ toast('원정을 한 번 끝내면 열려요!'); return; } g.startRun('hard'); };
    const tw = $('goTower'); tw.classList.toggle('locked', !s.unlocked.tower); tw.textContent = s.unlocked.tower ? `끝없는 탑 · 최고 ${s.best.tower}층` : '끝없는 탑 🔒';
    tw.onclick = () => { sfx.click(); if(!s.unlocked.tower){ toast('섬 3을 깨면 열려요!'); return; } g.startRun('tower'); };
    { const dd = g.dailyDef(), b = $('goDaily'), open = s.stats.runs >= 1, done = s.dailyRec && s.dailyRec.last === dd.key; b.classList.toggle('locked', !open);
      b.innerHTML = open ? `<b>📅 오늘의 원정${done ? ' ✓' : ''}</b><small>${esc(HEROES[dd.hero].name)}${s.heroes[dd.hero] ? '' : '(오늘만 빌려요)'} · ${ISLANDS[dd.isl].name}부터 두 섬 · ${dd.bless.icon} ${esc(dd.bless.name)} · 저주 하나</small>` : '<b>📅 오늘의 원정 🔒</b><small>원정을 한 번 떠나면 열려요</small>';
      b.onclick = () => { sfx.click(); if(!open){ toast('원정을 한 번 떠나면 열려요!'); return; } g.startRun('daily'); }; }
    document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { initAudio(); sfx.click(); ({ forge: openForge, ach: openAch, rank: openRank, help: openHelp, settings: () => openSettings(false) })[b.dataset.open](); });
  },
  result({ win, r, dust, entries, towerScore, prevBest }){
    UI.showHud(false); $('camp').hidden = true;
    const tower = r.diff === 'tower';
    const reached = r.diff === 'daily' ? (win ? '오늘의 원정 완주' + (r.dailyGift ? ` · 첫 완주 💎 +${r.dailyGift}` : '') : `오늘의 원정 ${ISLANDS[r.island].name} ${r.room + 1}/5`) : tower ? `${r.floor}층까지` : win ? '원정 성공' : `${ISLANDS[r.island].name} ${r.room + 1}/5`;
    openModal(`<h2>${win ? '🌟 별조각을 모두 되찾았어요!' : tower ? '🗼 탑 도전 끝' : '원정이 끝났어요'}</h2><p class="lead">${esc(HEROES[r.hero].name)} · ${reached} · ${mmss(r.time)}</p>
      <div class="res-grid" id="resGrid"><div><small>${tower ? '탑 점수' : '점수'}</small><b id="resScore">${fmt(tower ? towerScore : r.score)}</b></div><div><small>쓰러뜨린 해골</small><b>${fmt(r.kills)}</b></div><div><small>정예·보스</small><b>${r.elites} · ${r.bosses}</b></div><div><small>받은 축복</small><b>${r.blessCount}</b></div><div><small>모은 동전</small><b>${fmt(r.coinsTotal)}</b></div><div><small>얻은 별가루</small><b>💎 ${fmt(dust)}</b></div></div>
      <div id="rankSubmit"></div>
      <div class="foot"><button class="btn" id="rShare">결과 복사</button><button class="btn" id="rCamp">캠프로</button><button class="btn primary" id="rAgain">다시 떠나기</button></div>`);
    if(window.ResultKit && !tower) ResultKit.show($('resScore'), r.score, prevBest, $('resGrid'));
    if(window.GameRank) GameRank.renderSubmit($('rankSubmit'), { entries, label: tower ? `탑 ${r.floor}층` : `점수 ${fmt(r.score)}` });
    $('rCamp').onclick = () => { G().quitToCamp(); };
    $('rAgain').onclick = () => { closeModal(); G().startRun(r.diff); };
    $('rShare').onclick = () => { const t = `별조각 원정대 ${HEROES[r.hero].name} · ${reached} · ${tower ? '탑 ' + fmt(towerScore) : '점수 ' + fmt(r.score)}점 ${location.href}`; navigator.clipboard && navigator.clipboard.writeText(t).then(() => toast('결과를 복사했어요')); };
  },
};

function openForge(){
  const g = G(), s = g.save;
  const draw = () => {
    openModal(`<h2>🔨 대장간</h2><p class="lead">별가루로 영구 강화를 사요. 모든 영웅에게 적용돼요. 가진 별가루 💎 <b>${fmt(s.dust)}</b></p>
      <div class="list">${FORGE.map(f => { const lv = s.forge[f.id] || 0, max = lv >= f.max, cost = f.cost[lv];
        return `<div class="lrow"><span class="ic">${f.icon}</span><div class="tx"><b>${f.name}</b><small>${f.desc}</small><div class="pips">${Array.from({ length: f.max }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div></div>
          <button class="btn ${max ? '' : 'primary'}" data-f="${f.id}" ${max || s.dust < cost ? 'disabled' : ''}>${max ? '최고' : `💎 ${cost}`}</button></div>`; }).join('')}</div>
      <div class="foot"><button class="btn primary" id="mClose">닫기</button></div>`);
    document.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { const f = FORGE.find(x => x.id === b.dataset.f), lv = s.forge[f.id] || 0; const cost = f.cost[lv]; if(lv >= f.max || s.dust < cost) return;
      s.dust -= cost; s.forge[f.id] = lv + 1; g.statAdd('forgeBuys'); g.persist(); sfx.bless(); draw(); UI.camp(); });
    $('mClose').onclick = closeModal;
  };
  draw();
}
function openAch(){
  const s = G().save; const n = Object.keys(s.ach).length;
  openModal(`<h2>🏅 업적 ${n}/${ACH.length}</h2><p class="lead">누적 해골 ${fmt(s.stats.kills)} · 정예 ${fmt(s.stats.elites)} · 치명타 ${fmt(s.stats.crits)} · 최고 점수 ${fmt(s.best.score)} · 탑 최고 ${s.best.tower}층</p>
    <div class="list">${ACH.map(a => `<div class="lrow ${s.ach[a.id] ? '' : 'off'}"><span class="ic">${s.ach[a.id] ? '🏅' : '🔒'}</span><div class="tx"><b>${a.name}</b><small>${a.desc}</small></div></div>`).join('')}</div>
    <div class="foot"><button class="btn primary" id="mClose">닫기</button></div>`);
  $('mClose').onclick = closeModal;
}
function openRank(){
  openModal(`<h2>🏆 랭킹</h2><p class="lead">전 세계 원정대 기록이에요. 결과 화면에서 구글로 로그인하면 이름을 올릴 수 있어요.</p><div id="rankBoard"></div><div class="foot"><button class="btn primary" id="mClose">닫기</button></div>`);
  $('mClose').onclick = closeModal;
  if(!window.GameRank){ $('rankBoard').innerHTML = '<div class="gr-empty">랭킹을 불러오지 못했어요</div>'; return; }
  const wk = GameRank.weekKey();
  GameRank.renderBoard($('rankBoard'), { boards: [{ id: 'score', label: '원정 점수' }, { id: 'daily-' + G().dailyDef().key, label: '오늘의 원정' }, { id: 'week-' + wk, label: '이번 주' }, { id: 'tower', label: '끝없는 탑' }],
    fmt: row => { const d = row.detail || {}; const hn = d.hero && HEROES[d.hero] ? HEROES[d.hero].name : '';
      if(d.floor !== undefined) return { score: `${d.floor}층`, sub: hn };
      return { score: fmt(row.score), sub: [hn, d.diff === 'hard' ? '어려움' : '', d.win ? '완주' : d.island ? `섬 ${d.island}` : ''].filter(Boolean).join(' · ') }; } });
}
function openHelp(){
  openModal(`<h2>❔ 하는 법</h2><div class="help">
    <p><b>목표</b>: 섬 다섯 곳을 돌며 해골을 물리치고 보스가 가진 별조각 다섯 개를 되찾아요. 한 판은 30분~40분쯤 걸려요.</p>
    <p><b>PC</b>: <kbd>WASD</kbd>·방향키로 움직이고 <kbd>J</kbd>나 왼쪽 클릭으로 공격, <kbd>K</kbd>·<kbd>스페이스</kbd>로 구르기, <kbd>L</kbd>·<kbd>E</kbd>·오른쪽 클릭으로 기술을 써요. 클릭하면 마우스 쪽으로 공격해요. <kbd>Esc</kbd>로 멈춰요.</p>
    <p><b>폰</b>: 왼쪽 아무 곳이나 끌어서 움직이고, 오른쪽 단추로 공격·구르기·기술을 써요. 공격은 가까운 적을 알아서 노려요.</p>
    <p><b>구르기</b>: 구르는 동안에는 다치지 않아요. 바닥에 빨간 표시가 차오르면 그 밖으로 굴러요.</p>
    <p><b>방 순서</b>: 섬마다 전투 → 전투 → 갈림길(상점·샘·보물) → 정예 → 보스. 방을 깰 때마다 축복을 하나 골라요.</p>
    <p><b>방패 해골</b>은 앞에서 오는 공격을 막아요. 공격하려고 멈춘 틈이나 뒤를 노려요. 보스가 돌진한 뒤 지친 틈엔 피해가 1.5배예요.</p>
    <p><b>별가루</b>는 판이 끝나면 쌓여요. 캠프에서 새 영웅을 데려오고 대장간에서 강화를 사요. 기록은 이 기기 브라우저에 저장돼요.</p>
    <p class="lead" style="margin-top:12px">3D 캐릭터·소품: KayKit (Kay Lousberg, CC0) · 3D 엔진: three.js (MIT)</p></div>
    <div class="foot"><button class="btn primary" id="mClose">닫기</button></div>`);
  $('mClose').onclick = closeModal;
}
function openSettings(fromPause){
  const g = G(), st = g.save.settings;
  const row = (k, label) => `<div class="toggle ${st[k] ? 'on' : ''}" data-k="${k}"><span>${label}</span><i></i></div>`;
  openModal(`<h2>⚙️ 설정</h2><div class="list">${row('music', '배경 음악')}${row('sfx', '효과음')}${row('shake', '화면 흔들림')}${row('hints', '처음 안내')}${row('low', '가볍게 그리기 (느린 기기, 새로 고침 후 적용)')}</div>
    <div class="foot">${fromPause ? '' : '<button class="btn" id="sReset">기록 지우기</button>'}<button class="btn primary" id="mClose">${fromPause ? '돌아가기' : '닫기'}</button></div>`);
  document.querySelectorAll('.toggle').forEach(t => t.onclick = () => { const k = t.dataset.k; st[k] = !st[k]; t.classList.toggle('on', !!st[k]); g.persist(); if(k === 'music') setMusic(st.music); if(k === 'sfx') setSfx(st.sfx); sfx.click(); });
  $('mClose').onclick = () => { if(fromPause){ g.mode = 'run'; UI.pause(); } else closeModal(); };
  const rs = $('sReset'); if(rs) rs.onclick = () => { if(rs.dataset.sure){ localStorage.removeItem('starshard.save.v1'); location.reload(); } else { rs.dataset.sure = 1; rs.textContent = '정말 지울까요? 한 번 더'; } };
}
// 보스 등장: 위아래 검은 띠 + 이름 카드
UI.cine = on => { document.body.classList.toggle('cine', !!on); };
UI.bossCard = (name, sub, col) => { const el = $('bossCard'); if(!el) return; el.style.setProperty('--bc', col); $('bcName').textContent = name; $('bcSub').textContent = sub; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); clearTimeout(UI._bcT); UI._bcT = setTimeout(() => el.classList.remove('on'), 2300); };
UI.redFlash = () => { const el = $('redFlash'); if(!el) return; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); };
// 처음 하는 사람 안내 카드
UI.coach = (n, text) => { const el = $('coach'); if(!el) return; if(!text){ el.hidden = true; return; } $('coachN').textContent = n; $('coachT').textContent = text; el.hidden = false; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); $('coachSkip').onclick = () => { sfx.click(); G().skipTut(); }; };
UI.tutGlow = id => { document.querySelectorAll('.tut-glow').forEach(e => e.classList.remove('tut-glow')); const el = id && $(id); if(el) el.classList.add('tut-glow'); };
