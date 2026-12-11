/* 한 붓 정리 — 선 하나로 모든 칸을 지나 방을 정리하는 퍼즐
   퍼즐은 정해진 씨앗으로 만들어서 누구에게나 같고, 항상 풀 수 있어요. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const cv = $('cv'); let ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;
function resize(){ DPR = Math.min(devicePixelRatio || 1, window.AutoQ ? AutoQ.cap('onestroke') : 2); W = innerWidth; H = innerHeight; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); layout(); }
addEventListener('resize', () => resize());
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function rng(seed){ let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ───────── 저장 ───────── */
const KEY = 'onestroke.v1';
const DEF = () => ({stars:{}, best:{}, hints:3, daily:{}, streak:0, lastDaily:'', ach:{}, seenRule:{}, stats:{solved:0, steps:0, time:0, perfect:0}, set:{music:true, sfx:true, vib:true, cb:false}, last:'0-0'});
let save; try{ save = Object.assign(DEF(), JSON.parse(localStorage.getItem(KEY) || '{}')); }catch(e){ save = DEF(); }
save.set = Object.assign(DEF().set, save.set); save.stats = Object.assign(DEF().stats, save.stats);
const persist = () => { try{ localStorage.setItem(KEY, JSON.stringify(save)); }catch(e){} };

/* ───────── 방(월드)과 퍼즐 설계 ───────── */
const WORLDS = [
  {id:0, name:'원룸', desc:'한 붓 그리기의 기본. 모든 칸을 한 번씩만 지나요.', need:0, floor:'#FFFFFF', tint:'#EAF3FF', wall:'#DCE6F5', rule:null,
   levels:[[5,3,3],[6,3,3],[8,4,3],[10,4,3],[11,4,4],[13,4,4],[15,5,4],[17,5,4],[19,5,5],[21,5,5],[24,6,5],[27,6,6]]},
  {id:1, name:'부엌', desc:'두 번 밟아야 하는 깔개가 나와요.', need:12, floor:'#FFFDF8', tint:'#FFF3DC', wall:'#F2E3C4', rule:'double',
   levels:[[12,4,4,1],[14,4,4,1],[16,5,4,1],[18,5,4,2],[20,5,5,2],[22,5,5,2],[24,6,5,2],[26,6,5,3],[28,6,6,3],[30,6,6,3],[32,7,6,3],[35,7,6,4]]},
  {id:2, name:'작업실', desc:'옷장 문으로 순간 이동해요.', need:30, floor:'#FBFFFC', tint:'#E3F7EA', wall:'#CDEBD7', rule:'portal',
   levels:[[14,5,4,0,1],[16,5,4,0,1],[18,5,5,0,1],[20,5,5,1,1],[22,6,5,1,1],[24,6,5,1,2],[26,6,6,1,2],[28,6,6,2,2],[30,7,6,2,2],[32,7,6,2,2],[34,7,7,2,3],[38,7,7,3,3]]},
  {id:3, name:'다락방', desc:'열쇠를 먼저 주워야 문이 열려요.', need:50, floor:'#FDFBFF', tint:'#F1E8FF', wall:'#E1D3F7', rule:'key',
   levels:[[16,5,4,0,0,1],[18,5,5,0,0,1],[20,5,5,1,0,1],[22,6,5,1,0,1],[24,6,5,1,1,1],[26,6,6,1,1,2],[28,6,6,2,1,2],[30,7,6,2,1,2],[32,7,6,2,2,2],[34,7,7,2,2,2],[38,7,7,3,2,3],[42,8,7,3,2,3]]},
  {id:4, name:'온 집', desc:'모든 규칙이 한꺼번에 나오는 큰 집이에요.', need:80, floor:'#FFFFFF', tint:'#FFE9EF', wall:'#F7D3DD', rule:null,
   levels:[[30,6,6,2,1,1],[32,7,6,2,1,1],[34,7,6,3,1,1],[36,7,7,3,1,2],[38,7,7,3,2,2],[40,8,7,3,2,2],[42,8,7,4,2,2],[44,8,8,4,2,2],[46,8,8,4,2,3],[48,8,8,5,2,3],[50,9,8,5,3,3],[54,9,8,5,3,3]]},
  {id:5, name:'세탁실', desc:'컨베이어와 미끄러운 왁스 바닥이 로봇을 밀어요.', need:110, floor:'#FAFDFF', tint:'#E2F4FB', wall:'#C9E6F2', rule:'belt', rule2:['wax', 6],
   levels:[[12,4,3],[15,4,4],[19,5,4],[18,5,4],[23,5,5],[27,6,5,1],[16,4,4],[19,5,4],[23,5,5],[27,6,5],[33,6,6],[38,7,6,1]]},
  {id:6, name:'놀이방', desc:'장난감 회전판이 로봇을 오른쪽·왼쪽으로 홱 돌려요.', need:140, floor:'#FFFDFB', tint:'#FFF0E0', wall:'#F6DCC2', rule:'turn',
   levels:[[9,3,3],[12,4,3],[15,4,4],[19,5,4],[18,5,4],[23,5,5],[27,6,5,1],[23,5,5],[27,6,5],[33,6,6],[32,6,6],[38,7,6,1]]},
  {id:7, name:'현관', desc:'문턱은 화살표 쪽으로만 넘어 들어갈 수 있어요.', need:170, floor:'#FCFCFF', tint:'#E8ECFF', wall:'#D3DAF5', rule:'gate',
   levels:[[9,3,3],[12,4,3],[15,4,4],[19,5,4],[18,5,4],[23,5,5],[27,6,5,1],[23,5,5],[27,6,5],[33,6,6],[32,6,6],[38,7,6,1]]}
];
const RULES = {
  double:{title:'두 번 밟는 깔개', desc:'점이 두 개 있는 깔개는 꼭 두 번 지나가야 해요. 한 번 지나가면 점이 하나 줄어요.'},
  portal:{title:'옷장 문', desc:'같은 색 옷장 문을 밟으면 짝이 되는 문으로 바로 나와요. 두 문 모두 지나간 칸으로 쳐요.'},
  key:{title:'열쇠와 문', desc:'잠긴 문은 같은 색 열쇠를 먼저 주워야 지나갈 수 있어요.'},
  belt:{title:'컨베이어', desc:'화살표 칸에 올라서면 로봇이 화살표 쪽 칸으로 저절로 옮겨져요. 그 칸이 막혀 있으면 되돌아가야 해요.'},
  turn:{title:'회전판', desc:'둥근 회전판에 올라서면 화살표 쪽으로 꺾여 나가요. 주황은 오른쪽, 초록은 왼쪽으로 돌아요.'},
  gate:{title:'문턱', desc:'남색 문턱 칸은 화살표 방향으로 움직일 때만 들어갈 수 있어요. 나올 때는 어느 쪽이든 괜찮아요.'},
  wax:{title:'왁스 바닥', desc:'반짝이는 왁스 칸은 미끄러워요. 들어온 방향 그대로 한 칸 더 미끄러져 나가요.'}
};
// 컨베이어·왁스: 이 칸에서 다음에 꼭 가야 하는 칸
function forcedNext(h, prev){ return window.OSGen ? OSGen.forced(L, h, prev) : null; }
const ITEMS = ['book', 'sock', 'cup', 'plant', 'ball', 'paper', 'shirt', 'toy'];
const KEYCOL = ['#FF9500', '#AF52DE', '#FF2D55'];
const PORTCOL = ['#34C759', '#5AC8FA', '#FF9500'];

/* 퍼즐 만들기: 정답 경로를 먼저 그리고 그 경로가 지나간 칸이 방이 돼요 */
function generate(seed, n, gw, gh, doubles, portals, keys){
  doubles = doubles || 0; portals = portals || 0; keys = keys || 0;
  for(let attempt = 0; attempt < 400; attempt++){
    const R = rng(seed * 7919 + attempt * 104729 + 13);
    const vis = new Map(); // "x,y" -> 방문 수
    const k = (x, y) => x + ',' + y;
    let x = Math.floor(R() * gw), y = Math.floor(R() * gh);
    const path = [[x, y]]; vis.set(k(x, y), 1);
    let dLeft = doubles, pLeft = portals; const dbl = new Set(), ports = [];
    let total = n + doubles; // 총 걸음 수(두 번 밟는 칸 포함)
    let ok = true;
    while(path.length < total){
      const cands = [];
      for(const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){
        const nx = x + dx, ny = y + dy; if(nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
        const v = vis.get(k(nx, ny)) || 0;
        const prev2 = path.length >= 2 ? path[path.length - 2] : null;
        if(v === 0){
          let sc = 0; for(const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if(vis.get(k(nx + ex, ny + ey))) sc++;
          cands.push({nx, ny, s:sc * 1.1 + R() * 1.6});
        } else if(v === 1 && dLeft > 0 && !(prev2 && prev2[0] === nx && prev2[1] === ny) && !ports.some(p => p.flat().join() === [nx, ny].join()) && path.length > 3 && R() < .35 && !isPortalCell(ports, nx, ny)){
          cands.push({nx, ny, s:R() * 1.2, dbl:true});
        }
      }
      if(!cands.length || (pLeft > 0 && path.length > 4 && R() < .08)){
        if(pLeft > 0){
          // 옷장 문: 지금 칸 → 멀리 떨어진 빈 칸으로 이동
          const free = [];
          for(let yy = 0; yy < gh; yy++) for(let xx = 0; xx < gw; xx++) if(!vis.get(k(xx, yy)) && Math.abs(xx - x) + Math.abs(yy - y) >= 3) free.push([xx, yy]);
          if(!free.length || isPortalCell(ports, x, y) || dbl.has(k(x, y))){ ok = false; break; }
          const [fx, fy] = free[Math.floor(R() * free.length)];
          ports.push([[x, y], [fx, fy]]); pLeft--;
          x = fx; y = fy; vis.set(k(x, y), 1); path.push([x, y]);
          continue;
        }
        ok = false; break;
      }
      cands.sort((a, b) => b.s - a.s);
      const c = cands[0];
      x = c.nx; y = c.ny;
      if(c.dbl){ vis.set(k(x, y), 2); dbl.add(k(x, y)); dLeft--; } else vis.set(k(x, y), 1);
      path.push([x, y]);
    }
    if(!ok || dLeft > 0 || pLeft > 0) continue;
    // 옷장 문 칸이 경로 끝이면 다시
    if(ports.some(p => p.some(c => c[0] === path[path.length - 1][0] && c[1] === path[path.length - 1][1]))) continue;
    // 열쇠와 문
    const keyList = [];
    let fail = false;
    for(let i = 0; i < keys; i++){
      let placed = false;
      for(let t = 0; t < 60 && !placed; t++){
        const a = 1 + Math.floor(R() * (path.length - 4)), b = a + 3 + Math.floor(R() * (path.length - a - 3));
        if(b >= path.length) continue;
        const ka = k(...path[a]), kb = k(...path[b]);
        if(dbl.has(ka) || dbl.has(kb) || isPortalCell(ports, ...path[a]) || isPortalCell(ports, ...path[b])) continue;
        if(keyList.some(q => q.key === ka || q.door === ka || q.key === kb || q.door === kb)) continue;
        // 문이 바로 옆에 있는 칸이 다 열려 있어야 재미가 있어요: 문이 경로 앞쪽 칸과 붙어 있으면 좋아요
        keyList.push({key:ka, door:kb, ki:a, di:b}); placed = true;
      }
      if(!placed) fail = true;
    }
    if(fail) continue;
    // 좌표 정리
    let minX = 99, minY = 99, maxX = 0, maxY = 0;
    for(const [px, py] of path){ minX = Math.min(minX, px); minY = Math.min(minY, py); maxX = Math.max(maxX, px); maxY = Math.max(maxY, py); }
    const sh = ([px, py]) => [px - minX, py - minY];
    const R2 = rng(seed * 31 + 7);
    const cells = new Map();
    for(const p of path){ const [cx, cy] = sh(p), kk = cx + ',' + cy; if(!cells.has(kk)) cells.set(kk, {x:cx, y:cy, cap:1, item:ITEMS[Math.floor(R2() * ITEMS.length)], rot:R2() * .6 - .3}); }
    for(const d of dbl){ const [dx, dy] = d.split(',').map(Number); cells.get((dx - minX) + ',' + (dy - minY)).cap = 2; }
    ports.forEach((pr, i) => pr.forEach((c, j) => { const [cx, cy] = sh(c); const cell = cells.get(cx + ',' + cy); cell.portal = i; cell.pair = sh(pr[1 - j]).join(','); }));
    keyList.forEach((q, i) => {
      const [kx, ky] = q.key.split(',').map(Number), [dx, dy] = q.door.split(',').map(Number);
      cells.get((kx - minX) + ',' + (ky - minY)).key = i;
      cells.get((dx - minX) + ',' + (dy - minY)).door = i;
    });
    return {w:maxX - minX + 1, h:maxY - minY + 1, cells, start:sh(path[0]).join(','), solution:path.map(p => sh(p).join(','))};
  }
  return null;
}
function isPortalCell(ports, x, y){ return ports.some(p => p.some(c => c[0] === x && c[1] === y)); }

const levelCache = {};
// 거꾸로 청소: 방향이 정해진 칸(컨베이어·회전판·왁스·문·열쇠)이 없으면 끝에서 시작해 처음으로 돌아와도 풀려요
// 번개 목표: 방 크기로 정한 목표 시간 안에 다 정리하면 ⚡ 배지
// 곧은 길: 붓길이 꺾인 횟수. 정답 길보다 적거나 같게 꺾으면 곧은 길 배지
function bendsOf(p){ let b = 0, d = null; for(let i = 1; i < p.length; i++){ const [ax, ay] = parse(p[i - 1]), [bx, by] = parse(p[i]), dx = bx - ax, dy = by - ay; if(Math.abs(dx) + Math.abs(dy) !== 1){ d = null; continue; } const nd = dx + ',' + dy; if(d && nd !== d) b++; d = nd; } return b; }
let bendGoal = null;
function targetT(L){ return Math.round(L.cells.size * .7 + 4); }
function canReverse(L){ if(!L.end && !(L.solution && L.solution.length)) return false; for(const c of L.cells.values()) if(c.belt !== undefined || c.turn || c.wax || c.gate !== undefined || c.key !== undefined || c.door !== undefined) return false; return true; }
function revLevel(L){ const sol = L.solution ? L.solution.slice().reverse() : null; return {...L, start:L.end || sol[0], end:L.end ? L.start : L.end, solution:sol || L.solution}; }
const DARK_R = 1.75; // 불 끄고 청소: 로봇 둘레 1.75칸만 보여요
function startDark(wi, li){ startLevel(wi, li); cur.dark = true; ghost = null; $('lvName').textContent += ' · 🔦'; $('tip').textContent = '불이 꺼졌어요. 로봇 손전등 둘레만 보여요. 길을 기억하며 모든 칸을 지나요.';
  if(!save.stats.darkSeen){ save.stats.darkSeen = 1; persist(); setTimeout(() => toastTip('불 끄고 청소: 손전등 둘레만 보여요 · 다섯 방마다 힌트 1개'), 600); } }
function startRev(wi, li){ const L0 = getLevel(wi, li); startLevel(wi, li, false, {L:revLevel(L0), rev:true}); }
function getLevel(wi, li){
  const id = wi + '-' + li; if(levelCache[id]) return levelCache[id];
  if(window.OSGen && window.OS_LEVELS) return levelCache[id] = OSGen.inflate(OS_LEVELS[wi][li]);
  const [n, gw, gh, d, p, k] = WORLDS[wi].levels[li];
  let lv = null, s = 1000 + wi * 100 + li;
  while(!lv) lv = generate(s++, n, gw, gh, d, p, k);
  return levelCache[id] = lv;
}
function todayKey(){ const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
// 이번 주 대청소: 월요일마다 바뀌는 큰 방 하나. 처음 정리하면 힌트 +3, 다시 풀면 이번 주 최고 기록을 줄여요
const WEEK_HINTS = 3, WEEK_NEED = 15;
function weekKey(){ const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function weeklyLevel(){
  const key = weekKey(); if(levelCache['w' + key]) return levelCache['w' + key];
  const seed = parseInt(key.replace(/-/g, ''), 10) * 7 + 3, R = rng(seed); let lv = null, s = seed;
  if(window.OSGen) for(let t = 0; t < 20 && !lv; t++) lv = OSGen.make(s++, {w:8, h:6 + Math.floor(R() * 2), blocks:5 + Math.floor(R() * 3), dock:1, doubles:1 + Math.floor(R() * 2), portals:0, keys:0, maxEasy:.12, attempts:40}); // 처음 배우는 규칙(문·열쇠)은 빼요
  while(!lv) lv = generate(s++, 42 + Math.floor(R() * 8), 8, 7, 2, 0, 0);
  return levelCache['w' + key] = lv;
}
function weekState(){ const wk = weekKey(); if(!save.weekly || save.weekly.w !== wk) save.weekly = {w:wk, best:null}; return save.weekly; }
function startWeekly(){ if(totalStars() < WEEK_NEED){ toastTip(`별 ${WEEK_NEED}개를 모으면 이번 주 대청소가 열려요`); return; } audio(); sfx('ui'); startLevel(0, 0, false, {L:weeklyLevel(), weekly:true}); }
function weeklyHtml(){ const ws = weekState(), open = totalStars() >= WEEK_NEED, L0 = open ? weeklyLevel() : null, d = new Date(), left = 7 - (d.getDay() + 6) % 7;
  return `<button class="weekly${ws.best ? ' done' : ''}${open ? '' : ' locked'}" id="weeklyBtn"><b>🧹 이번 주 대청소</b><span>${open ? `${L0.w}×${L0.h} 큰 방 · ${ws.best ? `이번 주 최고 ${fmt(ws.best)} · 다시 줄여 봐요` : `처음 정리하면 힌트 +${WEEK_HINTS}`}` : `별 ${WEEK_NEED}개가 있으면 열려요`}</span><em>${left}일 남음</em></button>`; }
function dailyLevel(){
  const key = todayKey(); if(levelCache['d' + key]) return levelCache['d' + key];
  const seed = parseInt(key.replace(/-/g, ''), 10), R = rng(seed);
  let lv = null, s = seed;
  if(window.OSGen) for(let t = 0; t < 20 && !lv; t++) lv = OSGen.make(s++, {w:6, h:5 + Math.floor(R() * 2), blocks:3 + Math.floor(R() * 2), dock:1, doubles:Math.floor(R() * 2), portals:Math.floor(R() * 2), keys:Math.floor(R() * 2), maxEasy:.12, attempts:40});
  while(!lv) lv = generate(s++, 28 + Math.floor(R() * 8), 7, 6, 1 + Math.floor(R() * 2), Math.floor(R() * 2), Math.floor(R() * 2));
  return levelCache['d' + key] = lv;
}

/* ───────── 소리 ───────── */
let actx = null, out = null, musicG = null, verb = null, noiseBuf = null;
function audio(){ if(actx) return actx; try{
  actx = new (window.AudioContext || window.webkitAudioContext)();
  const comp = actx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3.5; comp.connect(actx.destination);
  out = actx.createGain(); out.gain.value = 1.4; out.connect(comp);
  // 밝은 방 울림
  const n = Math.floor(actx.sampleRate * 1.8), ir = actx.createBuffer(2, n, actx.sampleRate);
  for(let c = 0; c < 2; c++){ const d = ir.getChannelData(c); for(let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); }
  const cv = actx.createConvolver(); cv.buffer = ir; verb = actx.createGain(); verb.gain.value = .3; verb.connect(cv).connect(comp);
  musicG = actx.createGain(); musicG.gain.value = save.set.music ? .5 : 0; musicG.connect(out); const mv = actx.createGain(); mv.gain.value = .6; musicG.connect(mv).connect(verb);
  const nl = actx.sampleRate; noiseBuf = actx.createBuffer(1, nl, actx.sampleRate); const x = noiseBuf.getChannelData(0); for(let i = 0; i < nl; i++) x[i] = Math.random() * 2 - 1;
}catch(e){} return actx; }
function tone(f, d, type, v, dest, when, wet, slide){
  const a = audio(); if(!a) return; if(dest !== musicG && !save.set.sfx) return;
  const t = when || a.currentTime, o = a.createOscillator(), g = a.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if(slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v || .05, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(dest || out); if(wet && verb && dest !== musicG){ const w = a.createGain(); w.gain.value = wet; g.connect(w).connect(verb); }
  o.start(t); o.stop(t + d + .05);
}
function swish(d, v, f, f2, when){ const a = audio(); if(!a || !save.set.sfx) return; const t = when || a.currentTime, s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); s.buffer = noiseBuf; fl.type = 'bandpass'; fl.Q.value = 1.4; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + d * .3); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(fl).connect(g).connect(out); s.start(t, Math.random() * .5); s.stop(t + d + .03); }
const SCALE = [0, 2, 4, 7, 9];
const noteF = i => 440 * Math.pow(2, ((60 + SCALE[i % 5] + 12 * Math.floor(i / 5)) - 69) / 12);
// 마림바처럼: 몸통 + 빨리 사라지는 배음 + 나무 딸깍, 로봇 솔 쓱
function stepSound(i){ const f = noteF(Math.min(i, 24)); tone(f, .35, 'sine', .055, null, null, .45); tone(f * 4, .05, 'sine', .014); tone(f * 10, .015, 'triangle', .01); swish(.09, .025, 1800, 3500); }
function sfx(n){
  if(!audio()) return;
  const t = actx.currentTime;
  if(n === 'undo'){ swish(.12, .03, 3000, 900); tone(330, .1, 'triangle', .035, null, null, .3, 260); }
  if(n === 'bad'){ tone(170, .12, 'triangle', .07, null, null, 0, 130); tone(160, .14, 'triangle', .06, null, t + .1, 0, 120); }
  if(n === 'turn'){ swish(.18, .03, 600, 1800); tone(659, .07, 'triangle', .03, null, null, .3, 880); tone(988, .09, 'sine', .02, null, null, .35); }
  if(n === 'belt'){ swish(.14, .035, 900, 2600); tone(523, .08, 'triangle', .03, null, null, .3, 660); }
  if(n === 'portal'){ swish(.3, .05, 400, 4000); [784, 1047, 1319, 1568].forEach((f, i) => tone(f, .25, 'sine', .035, null, t + i * .04, .6)); }
  if(n === 'key'){ tone(1319, .3, 'triangle', .05, null, null, .6); tone(1760, .4, 'sine', .04, null, t + .08, .7); tone(2637, .3, 'sine', .012, null, t + .1, .7); }
  if(n === 'door'){ tone(196, .25, 'triangle', .07, null, null, .4, 150); swish(.25, .04, 600, 250); }
  if(n === 'win'){ swish(.6, .05, 300, 6000); [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => { tone(f, .6, 'triangle', .05, null, t + .15 + i * .07, .7); tone(f / 2, .5, 'sine', .025, null, t + .15 + i * .07); }); }
  if(n === 'star'){ tone(1568, .45, 'triangle', .06, null, null, .7); tone(2349, .4, 'sine', .025, null, t + .05, .7); }
  if(n === 'ui'){ tone(740, .04, 'sine', .028); tone(1110, .05, 'sine', .016, null, t + .025); }
}
const vib = ms => { if(save.set.vib && navigator.vibrate) try{ navigator.vibrate(ms); }catch(e){} };
const Music = {
  t:null, next:0, step:0,
  start(){ if(!audio() || this.t) return; this.next = actx.currentTime + .1; this.t = setInterval(() => this.tick(), 50); },
  tick(){
    const prog = [[0, 4, 7, 11], [5, 9, 12, 16], [2, 5, 9, 12], [7, 11, 14, 17]], spb = .5;
    while(this.next < actx.currentTime + .2){
      const s = this.step, ch = prog[Math.floor(s / 8) % 4], b = s % 8, f = n => 440 * Math.pow(2, (n - 69) / 12);
      if(b === 0) ch.forEach(n => tone(f(60 + n), spb * 7.5, 'sine', .014, musicG, this.next));
      if(b % 4 === 0) tone(f(48 + ch[0]), spb * 3, 'triangle', .04, musicG, this.next);
      if([1, 3, 6].includes(b)) tone(f(72 + ch[(b + s) % 4]), spb * 1.5, 'sine', .012, musicG, this.next);
      this.step++; this.next += spb;
    }
  }
};
const applyAudio = () => { if(musicG) musicG.gain.value = save.set.music ? .5 : 0; };

/* ───────── 플레이 상태 ───────── */
function setHud(on){ $('hud').hidden = !on; $('hudTools').hidden = !on; }
let state = 'menu', L = null, cur = null; // L: 퍼즐, cur: {wi, li, daily}
let restarts = 0, rewinding = false, undoMax = Infinity;
let stepFx = [], winAt = 0;
// 순서 도장: 정답 붓길 위 세 칸에 1·2·3 도장. 순서대로 밟으면 보너스(되돌리면 다시 계산돼요)
let stamps = null;
// 최고 기록 유령: 다시 푸는 방에서 가장 빨랐던 붓길을 반투명 로봇이 그대로 따라가요
let pathT = [0], ghost = null;
// 물 흐르듯: 첫 걸음부터 끝까지 한 칸 사이를 1.6초 넘게 멈추지 않고, 되돌리기 없이 정리하면 보너스
const FLOW_GAP = 1.6; let flow = {ok:true, last:0};
// 나비 손님: 아직 안 지난 칸 사이를 팔랑팔랑 옮겨 다녀요. 구석에 몰아 머리로 덮치면 잡혀요. 갇히거나 시간이 지나면 날아가요
const BFLY_HOP = 1.15, BFLY_TRAP = 2.4; let bfly = null;
function spawnBfly(){
  const [sx, sy] = parse(L.start); const opts = [...L.cells.keys()].filter(k => k !== L.start && k !== L.end).map(k => { const [x, y] = parse(k); return [k, Math.abs(x - sx) + Math.abs(y - sy)]; });
  if(opts.length < 6) return null; opts.sort((a, b) => b[1] - a[1]); const k = opts[Math.floor(Math.random() * Math.max(1, Math.floor(opts.length / 3)))][0];
  return {k, pk:k, mt:1, t:BFLY_HOP + .6, trap:0, life:Math.max(14, L.cells.size * .7), got:false, gone:0};
}
function bflyOpen(k){ const c = L.cells.get(k); return c && k !== L.end && (visits.get(k) || 0) < c.cap && k !== headCell(); }
function stepBfly(dt){
  const b = bfly; if(!b || b.got) return; if(b.gone){ b.gone += dt; return; }
  b.mt = Math.min(1, b.mt + dt * 4); b.life -= dt;
  if(b.life <= 0){ b.gone = .001; toastTip('나비가 창밖으로 날아갔어요'); return; }
  const [x, y] = parse(b.k), [hx, hy] = parse(headCell()), near = Math.abs(x - hx) + Math.abs(y - hy) <= 1;
  const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => (x + dx) + ',' + (y + dy)).filter(bflyOpen);
  if(!nb.length){ b.trap += dt; if(b.trap > BFLY_TRAP){ b.gone = .001; toastTip('갇힌 나비가 훌쩍 날아갔어요 · 더 빨리 덮쳐요'); } return; }
  b.trap = 0; b.t -= dt * (near ? 2.6 : 1); if(b.t > 0) return;
  nb.sort((a, c) => { const [ax, ay] = parse(a), [cx, cy] = parse(c); return (Math.abs(cx - hx) + Math.abs(cy - hy)) - (Math.abs(ax - hx) + Math.abs(ay - hy)) + (Math.random() - .5) * 1.5; });
  b.pk = b.k; b.k = nb[0]; b.mt = 0; b.t = BFLY_HOP + Math.random() * .5;
  if(!save.stats.bflySeen){ save.stats.bflySeen = 1; persist(); toastTip('🦋 나비 손님! 안 지난 칸으로 도망쳐요 · 구석에 몰아 덮치면 잡혀요'); }
}
function drawBfly(now){
  const b = bfly; if(!b || b.got && b.gone > 1) return; const [x0, y0] = parse(b.pk), [x1, y1] = parse(b.k), e = b.mt * b.mt * (3 - 2 * b.mt);
  let X = ox + (x0 + (x1 - x0) * e + .5) * cell, Y = oy + (y0 + (y1 - y0) * e + .5) * cell - Math.sin(e * Math.PI) * cell * .25 + Math.sin(now * 3) * cell * .05, a = 1;
  if(b.gone){ X += b.gone * cell * 2.2; Y -= b.gone * cell * 3; a = Math.max(0, 1 - b.gone); if(a <= 0) return; }
  const fl = Math.abs(Math.sin(now * (b.gone ? 26 : 13))), s = cell * .26, trapA = b.trap > 0 && !b.gone ? .5 + .5 * Math.sin(now * 20) : 1;
  ctx.save(); ctx.globalAlpha = a * trapA; ctx.translate(X, Y); { const hg = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 1.6); hg.addColorStop(0, 'rgba(255,255,255,.85)'); hg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, 0, s * 1.6, 0, TAU); ctx.fill(); }
  for(const sd of [-1, 1]){ ctx.save(); ctx.scale(sd * (.25 + fl * .75), 1);
    ctx.fillStyle = '#FF7AB6'; ctx.beginPath(); ctx.ellipse(s * .55, -s * .35, s * .62, s * .5, -.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#FFB547'; ctx.beginPath(); ctx.ellipse(s * .45, s * .35, s * .42, s * .34, .5, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(s * .62, -s * .42, s * .14, 0, TAU); ctx.fill(); ctx.restore(); }
  ctx.fillStyle = '#3A2A4A'; ctx.beginPath(); ctx.ellipse(0, 0, s * .12, s * .5, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#3A2A4A'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-s * .05, -s * .45); ctx.quadraticCurveTo(-s * .3, -s * .9, -s * .4, -s * .85); ctx.moveTo(s * .05, -s * .45); ctx.quadraticCurveTo(s * .3, -s * .9, s * .4, -s * .85); ctx.stroke();
  if(!b.gone && b.life < 4){ ctx.fillStyle = '#FF2D55'; ctx.font = `800 ${Math.max(10, cell * .16)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(Math.ceil(b.life), 0, -s * 1.3); }
  ctx.restore();
}
function ghostAt(el){ // el 초 → 화면 좌표(칸 사이는 부드럽게)
  const g = ghost; if(!g) return null; const T = g.t; let i = 0; while(i + 1 < T.length && T[i + 1] / 10 <= el) i++;
  const [a, b] = parse(g.p[i]); let x = a, y = b, done = i >= T.length - 1;
  if(!done){ const [c, d] = parse(g.p[i + 1]), k = Math.min(1, Math.max(0, (el - T[i] / 10) / Math.max(.05, (T[i + 1] - T[i]) / 10))); if(Math.abs(c - a) + Math.abs(d - b) === 1){ const e = k < .7 ? 0 : (k - .7) / .3; x = a + (c - a) * e; y = b + (d - b) * e; } }
  return {x:ox + (x + .5) * cell, y:oy + (y + .5) * cell, i, done};
}
function pickStamps(){
  const sol = L.solution; if(!sol || sol.length < 9) return null;
  const plain = k => { const c = L.cells.get(k); return c && c.cap === 1 && k !== L.start && k !== L.end && Object.keys(c).every(q => ['x', 'y', 'cap', 'item', 'rot'].includes(q)); };
  const out = [];
  for(const f of [.22, .5, .78]){ let i = Math.floor(sol.length * f); while(i < sol.length && (!plain(sol[i]) || out.includes(sol[i]))) i++; if(i >= sol.length) return null; out.push(sol[i]); }
  return out;
}
function stampState(){ // {n 찍은 수, broken 순서 틀림}
  if(!stamps) return null; const seen = stamps.map((k, i) => [path.indexOf(k), i]).filter(a => a[0] >= 0).sort((a, b) => a[0] - b[0]);
  return {n:seen.length, broken:seen.some((a, j) => a[1] !== j)};
}
let slideFx = null, bumpN = 0, path = [], visits = new Map(), keysHeld = new Set(), undos = 0, hintsUsed = 0, startT = 0, hintPath = null, shakeT = 0, winT = 0, flyers = [], sparks = [];
let cell = 60, ox = 0, oy = 0;
function layout(){
  if(!L) return;
  const topPad = 150, botPad = 110;
  const aw = W - 32, ah = H - topPad - botPad;
  cell = Math.floor(Math.min(aw / L.w, ah / L.h, 92));
  ox = Math.round((W - cell * L.w) / 2); oy = Math.round(topPad + (ah - cell * L.h) / 2);
}
function startLevel(wi, li, daily, custom){
  if(daily || custom || diceId !== wi + '-' + li) diceId = null;
  cur = {wi, li, daily:!!daily, custom:custom || null};
  L = custom ? custom.L : daily ? dailyLevel() : getLevel(wi, li);
  path = [L.start]; visits = new Map([[L.start, 1]]); keysHeld = new Set(); undos = 0; bumpN = 0; hintsUsed = 0; hintPath = null; flyers = []; sparks = []; winT = 0;
  restarts = 0; rewinding = false; undoMax = (!daily && wi === 0 && li < 3) ? Infinity : 3 + Math.floor(L.cells.size / 15);
  stamps = custom || (!daily && wi === 0 && li < 3) ? null : pickStamps();
  bendGoal = !custom && !daily && !(wi === 0 && li < 3) && L.solution ? bendsOf(L.solution) : null;
  flow = {ok:true, last:0}; pathT = [0]; bfly = !custom && !daily && !(wi === 0 && li < 3) && L.cells.size >= 10 ? spawnBfly() : null; ghost = !custom && !daily && save.ghosts && save.ghosts[wi + '-' + li] || null; if(ghost && ghost.p[0] !== L.start) ghost = null;
  if(bendGoal !== null && !save.stats.bendSeen){ save.stats.bendSeen = 1; setTimeout(() => toastTip('↱ 꺾임을 목표 안으로 지키면 곧은 길 배지예요'), ghost ? 3200 : 900); }
  if(ghost && !save.stats.ghostSeen){ save.stats.ghostSeen = 1; setTimeout(() => toastTip('반투명 로봇은 이 방의 최고 기록이에요 · 따라잡아 보세요'), 900); }
  const c0 = L.cells.get(L.start); if(c0.key !== undefined) keysHeld.add(c0.key);
  startT = performance.now();
  state = 'play';
  showOnly(null); setHud(true);
  $('lvWorld').textContent = custom ? (custom.weekly ? '이번 주 대청소' : custom.rev ? '거꾸로 청소' : custom.guest ? '손님 방' : '나만의 방') : daily ? '오늘의 퍼즐' : (diceId === wi + '-' + li ? '🎲 ' : '') + WORLDS[wi].name;
  $('lvName').textContent = custom ? (custom.rev ? (wi + 1) + '-' + (li + 1) + ' ↺' : L.w + '×' + L.h) : daily ? todayKey().slice(5).replace('-', '월 ') + '일' : (wi + 1) + '-' + (li + 1) + (wi === 0 && li < 3 ? '' : ` · ⚡${targetT(L)}초${save.fast && save.fast[wi + '-' + li] ? ' ✓' : ''}`);
  if(custom){ $('tip').textContent = custom.weekly ? '이번 주에만 열리는 큰 방이에요. 월요일마다 새 방으로 바뀌어요.' : custom.rev ? '끝 칸에서 출발해 처음 칸으로 돌아가요. 손이 기억한 길을 뒤집어요.' : custom.guest ? '친구가 만든 방이에요. 모든 칸을 한 번씩 지나요.' : '내가 만든 방을 시험해요. 풀면 공유할 수 있어요.'; $('tip').hidden = false; layout(); updateHud(); Music.start(); return; }
  if(!daily){ save.last = wi + '-' + li; persist(); }
  layout(); updateHud();
  const w = WORLDS[wi];
  let tip = '';
  if(!daily && wi === 0 && li === 0) tip = '진한 파란 점에서 시작해요. 옆 칸으로 끌어서 물건을 모두 상자에 담아요. 지나간 칸은 다시 못 가요.';
  else if(!daily && wi === 0 && li === 1) tip = '가구 칸은 못 지나가요. 구석에 갇히지 않게 순서를 생각해요. 막히면 왔던 칸으로 되돌아가요.';
  else if(!daily && wi === 0 && li === 2) tip = '번개 표시 충전기는 맨 마지막 칸이에요. 물건을 다 담고 충전기에서 끝내요.';
  else if(!daily && wi === 0 && li === 3) tip = `이제부터 되돌리기는 ${undoMax}번까지예요. 다 쓰면 처음부터 다시 해요.`;
  else if(L.end && !daily && li === 0) tip = '모든 칸을 한 번씩 지나 충전기에서 끝내요.';
  $('tip').textContent = tip; $('tip').hidden = !tip;
  if(!daily && w.rule && !save.seenRule[w.rule] && li === 0) showRule(w.rule);
  else if(!daily && w.rule2 && li === w.rule2[1] && !save.seenRule[w.rule2[0]]) showRule(w.rule2[0]);
  Music.start();
}
function flowNow(){ return flow.ok && flow.last > 0 && (state !== 'play' || performance.now() - flow.last <= FLOW_GAP * 1000); }
function totalNeeded(){ let s = 0; for(const c of L.cells.values()) s += c.cap; return s; }
function stepsDone(){ let s = 0; for(const v of visits.values()) s += v; return s; }
function updateHud(){
  $('leftCount').textContent = totalNeeded() - stepsDone();
  $('hintCount').textContent = save.hints;
  $('undoBtn').disabled = path.length <= 1;
  { const u = $('undoBtn').querySelector('span'); if(u) u.textContent = undoMax === Infinity ? '되돌리기' : `되돌리기 ${Math.max(0, undoMax - undos)}`; }
  $('hintBtn').disabled = save.hints <= 0;
  { const bp = $('bendPanel'); if(bp){ bp.hidden = bendGoal === null || !!(cur && cur.ta); if(!bp.hidden){ const b = bendsOf(path); $('bendCount').textContent = b + '/' + bendGoal; bp.classList.toggle('over', b > bendGoal); bp.classList.toggle('done', !!(save.straight && cur && save.straight[cur.wi + '-' + cur.li])); } } }
}
const parse = k => k.split(',').map(Number);
function canEnter(k){
  const c = L.cells.get(k); if(!c) return 'none';
  const v = visits.get(k) || 0;
  if(v >= c.cap) return 'full';
  if(c.door !== undefined && !keysHeld.has(c.door)) return 'locked';
  if(c.portal !== undefined){ const pv = visits.get(c.pair) || 0; if(pv >= 1) return 'full'; }
  if(L.end && k === L.end && stepsDone() + 1 < totalNeeded()) return 'dock';
  return 'ok';
}
function headCell(){ return path[path.length - 1]; }
function tryMove(k){
  idleT = 0;
  if(state !== 'play') return false;
  const h = headCell(), [hx, hy] = parse(h), [nx, ny] = parse(k);
  if(Math.abs(hx - nx) + Math.abs(hy - ny) !== 1) return false;
  // 바로 전 칸으로 가면 되돌리기
  const prev = path.length >= 2 ? path[path.length - 2] : null;
  const prevIsPortalJump = prev && L.cells.get(h).portal !== undefined && L.cells.get(prev).portal !== undefined && L.cells.get(h).pair === prev;
  if(prev === k && !prevIsPortalJump){ undo(); return true; }
  { const fz = forcedNext(h, prev); if(fz && fz !== k){ bump(k, 'belt'); return false; } }
  if(window.OSGen && !OSGen.gateOk(L, h, k)){ bump(k, 'gate'); return false; }
  const r = canEnter(k);
  if(r !== 'ok'){ bump(k, r); return false; }
  push(k);
  const c = L.cells.get(k);
  if(c.portal !== undefined){
    push(c.pair, true); sfx('portal'); vib(15);
  }
  if(c.door !== undefined) sfx('door');
  // 컨베이어·왁스: 갈 수 있는 동안 저절로 옮겨져요
  for(let g = 0; g < 40; g++){
    const hh = headCell(), fz = forcedNext(hh, path[path.length - 2]); if(!fz) break;
    if(canEnter(fz) !== 'ok' || (window.OSGen && !OSGen.gateOk(L, hh, fz))){ bump(fz, 'belt'); break; }
    push(fz); slideFx = {t:.35, k:hh}; const tc = L.cells.get(hh); if(tc && tc.turn){ sfx('turn'); save.stats.turns = (save.stats.turns || 0) + 1; if(save.stats.turns >= 50) grant('turn50'); } else sfx('belt');
  }
  checkEnd();
  return true;
}
function push(k, viaPortal){
  if(!viaPortal) rewinding = false;
  { const nowT = performance.now(); if(flow.ok && flow.last && nowT - flow.last > FLOW_GAP * 1000) flow.ok = false; flow.last = nowT; }
  path.push(k); visits.set(k, (visits.get(k) || 0) + 1); pathT.length = path.length - 1; pathT.push(Math.round((performance.now() - startT) / 100));
  const c = L.cells.get(k);
  if(c.key !== undefined && !keysHeld.has(c.key)){ keysHeld.add(c.key); sfx('key'); vib(20); }
  if(!viaPortal) stepSound(path.length - 1);
  if((visits.get(k) || 0) >= c.cap) flyItem(k);
  stepFx.push({k, t:0, done:(visits.get(k) || 0) >= c.cap});
  hintPath = hintPath && hintPath[0] === k ? hintPath.slice(1) : hintPath && hintPath.length && hintPath[0] !== k ? null : hintPath;
  save.stats.steps++;
  if(bfly && !bfly.got && !bfly.gone && k === bfly.k){ bfly.got = true; bfly.gone = .001; tone(1175, .18, 'sine', .05); tone(1568, .25, 'sine', .04, null, null, .12); vib(25); toastTip('🦋 나비를 잡았어요! 끝까지 정리하면 도감에 들어가요'); stepFx.push({k, t:0, done:true}); }
  if(stamps && stamps.includes(k)){ const st = stampState(), i = stamps.indexOf(k);
    if(!st.broken){ tone(660 * Math.pow(1.26, i), .25, 'triangle', .05); if(st.n === 3){ toastTip('도장 1·2·3 순서대로 꾹! 다 정리하면 보너스'); tone(1320, .4, 'sine', .04, null, null, .4); } else toastTip(`도장 ${i + 1} 꾹!`); }
    else { tone(240, .2, 'square', .025); toastTip('도장 순서가 엇갈렸어요 · 되돌려서 다시 찍어도 돼요'); }
    stepFx.push({k, t:0, done:true}); }
  if(c.gate !== undefined){ save.stats.gates = (save.stats.gates || 0) + 1; if(save.stats.gates >= 50) grant('gate50'); }
  updateHud();
}
function undo(force){
  if(path.length <= 1 || state !== 'play') return;
  if(!force && !rewinding){ if(undos >= undoMax){ bump(headCell(), 'noundo'); return; } undos++; }
  if(!force) rewinding = true; flow.ok = false;
  const pop1 = () => {
    const k = path.pop(); const v = visits.get(k) - 1; if(v <= 0) visits.delete(k); else visits.set(k, v);
    const c = L.cells.get(k);
    if(c.key !== undefined && !path.includes(k)) keysHeld.delete(c.key);
    flyers = flyers.filter(f => f.k !== k || v >= c.cap);
    return k;
  };
  const k = pop1();
  const c = L.cells.get(k), h = headCell();
  if(c.portal !== undefined && h === c.pair && path.length > 1) pop1();
  while(path.length > 1 && forcedNext(headCell(), path[path.length - 2] || null)) pop1(); // 저절로 옮겨진 칸은 한꺼번에 되돌려요
  sfx('undo'); hintPath = null; updateHud();
}
function bump(k, why){
  bumpN++;
  { const [ax, ay] = parse(headCell()), [bx, by] = parse(k), d = Math.hypot(bx - ax, by - ay) || 1; botBump = {t:.32, dx:(bx - ax) / d, dy:(by - ay) / d}; }
  shakeT = .25; sfx('bad'); vib(25);
  if(why === 'locked') toastTip('먼저 같은 색 열쇠를 주워요');
  else if(why === 'full') toastTip('이미 다 지나간 칸이에요');
  else if(why === 'dock') toastTip('충전기는 물건을 다 담은 뒤 마지막에 들어가요');
  else if(why === 'gate') toastTip('문턱은 화살표 쪽으로 움직일 때만 넘어 들어가요');
  else if(why === 'belt') toastTip('컨베이어·왁스·회전판 칸은 정해진 쪽으로만 나가요. 막히면 되돌아가요');
  else if(why === 'noundo') toastTip('되돌리기를 다 썼어요. 처음부터 다시 해 봐요');
}
let tipTimer = null;
function toastTip(t){ $('tip').textContent = t; $('tip').hidden = false; clearTimeout(tipTimer); tipTimer = setTimeout(() => { if(state === 'play') $('tip').hidden = true; }, 2200); }
function checkEnd(){
  if(stepsDone() >= totalNeeded()){ win(); return; }
  // 막혔는지
  const [hx, hy] = parse(headCell());
  const moves = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => (hx + dx) + ',' + (hy + dy)).filter(k => canEnter(k) === 'ok');
  if(!moves.length) toastTip('더 갈 곳이 없어요. 되돌리기로 길을 바꿔 봐요');
}
function flyItem(k){
  const c = L.cells.get(k);
  flyers.push({k, item:c.item, x:ox + (c.x + .5) * cell, y:oy + (c.y + .5) * cell, t:0, rot:c.rot});
}
/* 지금 선에서 끝까지 갈 수 있는 길을 찾아요(못 찾으면 null) */
function completeFrom(pth, budget){
  if(window.OSGen){ const r = OSGen.solve(L, pth, budget); completeFrom.nodes = OSGen.solve.nodes; return r || null; }
  const vis = new Map(), keys = new Set();
  for(const k of pth){ vis.set(k, (vis.get(k) || 0) + 1); const c = L.cells.get(k); if(c.key !== undefined) keys.add(c.key); }
  const need = totalNeeded(); let cnt = pth.length, nodes = 0; const out = [];
  const ok = k => { const c = L.cells.get(k); if(!c) return false; if((vis.get(k) || 0) >= c.cap) return false;
    if(c.door !== undefined && !keys.has(c.door)) return false; if(c.portal !== undefined && (vis.get(c.pair) || 0) >= 1) return false; return true; };
  const add = k => { vis.set(k, (vis.get(k) || 0) + 1); out.push(k); cnt++; const c = L.cells.get(k); if(c.key !== undefined && !keys.has(c.key)){ keys.add(c.key); return true; } return false; };
  const del = (k, kk) => { vis.set(k, vis.get(k) - 1); out.pop(); cnt--; if(kk) keys.delete(L.cells.get(k).key); };
  const go = (h, prev) => {
    if(cnt >= need) return true; if(++nodes > budget) return false;
    const [x, y] = parse(h);
    const mv = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => (x + a) + ',' + (y + b)).filter(k => k !== prev && ok(k));
    // 갈 곳이 적은 칸부터 가 보면 빨리 찾아요
    mv.sort((a, b) => onward(a) - onward(b));
    for(const k of mv){
      const k1 = add(k), c = L.cells.get(k);
      let r;
      if(c.portal !== undefined){ const k2 = add(c.pair); r = go(c.pair, k); if(!r) del(c.pair, k2); }
      else r = go(k, h);
      if(r) return true; del(k, k1);
    }
    return false;
  };
  const onward = k => { const [x, y] = parse(k); let n = 0; for(const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if(ok((x + a) + ',' + (y + b))) n++; return n; };
  const pv = pth.length >= 2 ? pth[pth.length - 2] : null;
  const found = go(pth[pth.length - 1], pv); completeFrom.nodes = nodes; return found ? out : null;
}
function hint(){
  if(save.hints <= 0 || state !== 'play') return;
  // 지금 선을 최대한 살려서 이어 갈 길을 찾고, 안 되면 한 칸씩 되돌려요(최후엔 정답이 갈라진 곳까지)
  const sol = L.solution;
  let m = 0; while(m < path.length && m < sol.length && path[m] === sol[m]) m++;
  let rest = null, keep = path.length, spent = 0;
  for(; keep > Math.max(1, m) && spent < 60000; keep--){
    const prevC = keep >= 2 ? L.cells.get(path[keep - 2]) : null;
    if(prevC && prevC.portal !== undefined && prevC.pair === path[keep - 1]) continue; // 옷장 문 사이에서는 끊지 않아요
    if(keep >= 2 && forcedNext(path[keep - 1], path[keep - 2])) continue; // 컨베이어 위에서 끊지 않아요
    rest = completeFrom(path.slice(0, keep), 12000); spent += completeFrom.nodes; if(rest) break;
  }
  if(!rest){ keep = Math.max(1, m); rest = sol.slice(keep); }
  const rewound = keep < path.length;
  while(path.length > keep){ const k = path.pop(); const v = visits.get(k) - 1; if(v <= 0) visits.delete(k); else visits.set(k, v); }
  keysHeld = new Set(); for(const k of path){ const c = L.cells.get(k); if(c.key !== undefined) keysHeld.add(c.key); }
  flyers = flyers.filter(f => (visits.get(f.k) || 0) >= L.cells.get(f.k).cap);
  hintPath = rest.slice(0, 4);
  save.hints--; hintsUsed++; if(cur && !cur.daily && !cur.ta){ save.hintWorld = save.hintWorld || {}; save.hintWorld[cur.wi] = 1; } persist(); sfx('key'); updateHud();
  toastTip(rewound ? '막히는 곳까지 되돌렸어요. 반짝이는 칸을 따라가 봐요' : '지금 선 그대로 이어 갈 수 있어요. 반짝이는 칸을 따라가 봐요');
}
const PURE_HINT = 5;
function starsFor(){ return hintsUsed === 0 && restarts === 0 && undos <= 1 ? 3 : hintsUsed <= 1 && restarts <= 1 ? 2 : 1; }
let unlockedNow = [];
/* 타임어택: 3분 동안 점점 커지는 퍼즐을 최대한 많이 */
const TA_LEN = 180;
let ta = null;
function taWorld(){ return ta ? Math.min(4, Math.floor(ta.solved / 3)) : 0; }
function taLevel(i){
  const R = rng(ta.seed + i * 977);
  const n = 8 + i * 2 + Math.floor(R() * 3), gw = Math.min(8, 3 + Math.ceil(i / 2)), gh = Math.min(7, 3 + Math.floor(i / 2));
  const d = i >= 3 ? Math.min(3, Math.floor((i - 1) / 3)) : 0, p = i >= 6 && R() < .5 ? 1 : 0, k = i >= 9 && R() < .5 ? 1 : 0;
  let lv = null, s = ta.seed + i * 31;
  if(window.OSGen) for(let t = 0; t < 10 && !lv; t++) lv = OSGen.make(s++, {w:Math.min(7, 3 + Math.ceil(i / 2)), h:Math.min(6, 3 + Math.floor(i / 2)), blocks:Math.min(5, Math.floor(i / 2)), dock:i >= 1 ? 1 : 0, doubles:d, portals:p, keys:k, maxEasy:i >= 2 ? .3 : undefined, attempts:30});
  while(!lv) lv = generate(s++, Math.min(n, gw * gh - 2), gw, gh, d, p, k);
  return lv;
}
function startTA(mara){
  audio(); sfx('ui');
  ta = {seed:Math.floor(Math.random() * 1e9), solved:0, cells:0, score:0, end:mara ? Infinity : performance.now() + TA_LEN * 1000, mara:!!mara, hearts:3};
  nextTA();
  $('taBar').hidden = false; $('skipBtn').hidden = false; $('hintBtn').hidden = true;
  $('taBar').classList.toggle('mara', !!mara);
  { const sp = $('skipBtn').querySelector('span'); if(sp) sp.textContent = mara ? '넘기기 -♥' : '넘기기 -10초'; }
  if(mara && !save.maraSeen){ save.maraSeen = 1; persist(); toastTip('청소 마라톤 · 하트 3개로 끝없이. 처음부터 다시 하거나 넘기면 하트가 줄어요. 다섯 방마다 하트 하나가 돌아와요', true); }
}
// 청소 마라톤: 하트가 줄면 끝나요
function maraLoseHeart(why){
  if(!ta || !ta.mara) return false;
  ta.hearts--; sfx('bump'); vib(40); toastTip(ta.hearts > 0 ? `${why} · 하트 ${ta.hearts}개 남았어요` : '하트를 다 썼어요');
  if(ta.hearts <= 0){ setTimeout(() => { if(ta && ta.mara) endTA(); }, 600); return true; }
  return false;
}
function nextTA(){
  L = taLevel(ta.solved);
  cur = {wi:taWorld(), li:0, ta:true}; stamps = null; pathT = [0]; ghost = null;
  path = [L.start]; visits = new Map([[L.start, 1]]); keysHeld = new Set(); undos = 0; bumpN = 0; hintsUsed = 0; hintPath = null; flyers = []; winT = 0;
  restarts = 0; rewinding = false; undoMax = ta.mara ? 2 + Math.floor(L.cells.size / 15) : Infinity;
  const c0 = L.cells.get(L.start); if(c0.key !== undefined) keysHeld.add(c0.key);
  startT = performance.now(); state = 'play';
  showOnly(null); setHud(true);
  $('lvWorld').textContent = ta.mara ? '청소 마라톤' : '3분 타임어택'; $('lvName').textContent = (ta.solved + 1) + '번째 방';
  $('tip').hidden = true; layout(); updateHud(); Music.start();
}
function taTick(){
  if(!ta || !cur || !cur.ta) return;
  if(ta.mara){ $('taFill').style.width = (ta.hearts / 3 * 100) + '%'; $('taBarBg').classList.toggle('low', ta.hearts <= 1);
    $('taTime').textContent = '♥'.repeat(Math.max(0, ta.hearts)) + '♡'.repeat(Math.max(0, 3 - ta.hearts)); $('taScore').textContent = ta.score.toLocaleString() + '점'; $('taSolved').textContent = ta.solved + '방'; return; }
  const left = Math.max(0, (ta.end - performance.now()) / 1000);
  $('taFill').style.width = (left / TA_LEN * 100) + '%'; $('taBarBg').classList.toggle('low', left < 20);
  $('taTime').textContent = fmt(Math.ceil(left)); $('taScore').textContent = ta.score.toLocaleString() + '점'; $('taSolved').textContent = ta.solved + '개';
  if(left <= 0 && (state === 'play' || state === 'win')) endTA();
}
function taSolved(){
  const secs = (performance.now() - startT) / 1000;
  const pts = L.cells.size * 10 + Math.max(0, Math.round(60 - secs)) * 5 + (undos === 0 ? 50 : 0);
  ta.solved++; ta.cells += L.cells.size; ta.score += pts;
  if(ta.mara){ save.stats.maraRooms = (save.stats.maraRooms || 0) + 1; persist(); if(ta.solved % 5 === 0 && ta.hearts < 3){ ta.hearts++; toastTip('다섯 방 정리 · 하트 하나가 돌아왔어요'); } if(ta.solved >= 10) grant('mara10'); if(ta.solved >= 25) grant('mara25'); }
  else ta.end += 4000; // 풀 때마다 4초 더
  sfx('win'); vib(20);
  for(let i = 0; i < 24; i++) sparks.push({x:W / 2 + (Math.random() - .5) * 200, y:H / 2, vx:(Math.random() - .5) * 300, vy:-Math.random() * 300 - 100, t:1, c:['#007AFF', '#FFB800', '#34C759'][i % 3], r:4});
  state = 'win'; setTimeout(() => { if(ta && cur && cur.ta && state === 'win') nextTA(); }, 450);
}
function endTA(){
  state = 'clear'; setHud(false); $('taBar').hidden = true; $('skipBtn').hidden = true; $('hintBtn').hidden = false;
  unlockedNow = [];
  const M = ta.mara, bk = M ? 'maraBest' : 'taBest';
  if(!M){ save.taPlays = (save.taPlays || 0) + 1; if(save.taPlays >= 10) grant('taplay10');
    if(ta.solved >= 5) grant('ta5'); if(ta.solved >= 10) grant('ta10'); if(ta.solved >= 15) grant('ta15'); }
  const best = save[bk] || 0; if(ta.score > best) save[bk] = ta.score;
  persist();
  $('taEyebrow').textContent = M ? '청소 마라톤' : '3분 타임어택';
  $('taTitle').textContent = ta.score > best ? '새 최고 기록이에요' : M ? '하트를 다 썼어요' : '시간이 다 됐어요';
  $('taRSolved').textContent = ta.solved; $('taRCells').textContent = ta.cells; $('taRBest').textContent = (save[bk] || 0).toLocaleString();
  $('taRScore').textContent = ta.score.toLocaleString();
  if(window.ResultKit) ResultKit.show($('taRScore'), ta.score, best);
  $('taUnlocks').innerHTML = unlockedNow.map(t => `<div>${t}</div>`).join('');
  if(window.GameRank && ta.score > 0) GameRank.renderSubmit($('taSubmit'), {entries:[{board:M ? 'mara' : 'ta', score:ta.score, detail:{n:ta.solved, c:ta.cells}}, {board:(M ? 'mara-week:' : 'ta-week:') + GameRank.weekKey(), score:ta.score, detail:{n:ta.solved, c:ta.cells}}], label:'점수 ' + ta.score.toLocaleString()});
  else $('taSubmit').innerHTML = '';
  sfx('win');
  const t = ta; lastTaMara = !!t.mara; ta = null; cur = null;
  showOnly('scrTa', true);
}
$('taBtn').onclick = () => startTA(false);
$('maraBtn').onclick = () => startTA(true);
let lastTaMara = false;
$('taAgain').onclick = () => startTA(lastTaMara);
$('taHome').onclick = () => { state = 'menu'; showOnly('scrTitle'); };
$('skipBtn').onclick = () => { if(!ta) return; if(ta.mara){ if(!maraLoseHeart('넘겼어요')) nextTA(); return; } ta.end -= 10000; sfx('undo'); nextTA(); };

let streakLost = 0;
function win(){
  if(cur && cur.ta){ taSolved(); return; }
  streakLost = 0;
  state = 'win'; winT = 0; winAt = performance.now() - startT;
  const secs = (performance.now() - startT) / 1000;
  const stars = starsFor();
  sfx('win'); vib([30, 40, 60]);
  for(let i = 0; i < 60; i++) sparks.push({x:W / 2 + (Math.random() - .5) * cell * L.w, y:oy + Math.random() * cell * L.h, vx:(Math.random() - .5) * 300, vy:-Math.random() * 400 - 100, t:1.4 + Math.random(), c:['#007AFF', '#FFB800', '#34C759', '#FF2D55', '#AF52DE'][i % 5], r:3 + Math.random() * 4});
  const beforeTotal = totalStars();
  save.stats.solved++; save.stats.time += Math.floor(secs);
  if(stars === 3) save.stats.perfect++;
  unlockedNow = [];
  addAlbum(); addCal(); addDayT(secs); addPedo(); addCombo(); addRank(); addMatch(); addTod(); addGrow(); addClock();
  if(cur.custom){
    const cc = cur.custom;
    if(cc.rev){ const id = cur.wi + '-' + cur.li; save.revDone = save.revDone || {}; if(!save.revDone[id]){ save.revDone[id] = 1; const n = Object.keys(save.revDone).length; save.stats.revRooms = n; unlockedNow.push(`거꾸로 정리한 방 ${n}개`); if(n % 5 === 0){ save.hints++; unlockedNow.push('거꾸로 5방마다 힌트 +1'); } if(n >= 15) grant('rev15'); } grant('rev1'); persist(); setTimeout(() => showClear(secs, stars), 1100); return; }
    if(cc.cat !== undefined){ const dk = todayKey(); save.catDone = save.catDone && save.catDone.d === dk ? save.catDone : {d:dk, v:[0, 0, 0]}; if(!save.catDone.v[cc.cat]){ save.catDone.v[cc.cat] = 1; save.stats.catRooms = (save.stats.catRooms || 0) + 1; unlockedNow.push('공방 고양이가 꼬리를 흔들어요'); } if(save.catDone.v.every(Boolean)) grant('catDay'); }
    else if(cc.weekly){ const ws = weekState(); if(!ws.best){ save.hints += WEEK_HINTS; save.stats.weeklyRooms = (save.stats.weeklyRooms || 0) + 1; grant('weekly1'); if(save.stats.weeklyRooms >= 4) grant('weekly4'); unlockedNow.push(`🧹 이번 주 대청소 끝! 힌트 +${WEEK_HINTS} (${save.stats.weeklyRooms}주째)`); }
      if(!ws.best || secs < ws.best){ if(ws.best) unlockedNow.push(`이번 주 최고 기록을 ${(ws.best - secs).toFixed(1)}초 줄였어요`); ws.best = Math.round(secs * 10) / 10; } }
    else if(cc.guest){ grant('guest'); unlockedNow.push('친구 방을 깨끗하게 정리했어요'); if(cc.code){ save.guests = (save.guests || []).filter(r => r.c !== cc.code); save.guests.unshift({c:cc.code, t:Date.now()}); save.guests.length = Math.min(save.guests.length, 12); } }
    else { grant('maker'); if(!cc.gal) makerState.solved = true; unlockedNow.push('직접 풀어 봤어요. 이제 공유할 수 있어요'); const code = cc.code || makerState.code; if(code){ save.rooms = (save.rooms || []).filter(r => r.c !== code); save.rooms.unshift({c:code, t:Date.now()}); save.rooms.length = Math.min(save.rooms.length, 12); unlockedNow.push('공방 갤러리에 걸어 두었어요'); if(save.rooms.length >= 5) grant('gallery5'); } }
    persist(); setTimeout(() => showClear(secs, stars), 1100); return;
  }
  if(cur.daily){
    const dk = todayKey();
    if(!save.daily[dk]){
      save.daily[dk] = stars;
      const y = new Date(Date.now() - 864e5), yk = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0');
      save.streak = save.lastDaily === yk ? save.streak + 1 : 1; save.lastDaily = dk;
      save.hints += 2; unlockedNow.push(`오늘의 퍼즐 보상: 힌트 2개 · 연속 ${save.streak}일`);
    }
  } else {
    const id = cur.wi + '-' + cur.li;
    const prev = save.stars[id] || 0;
    save.stars[id] = Math.max(prev, stars);
    addMedal(cur.wi);
    const pb = save.best[id]; addPb(pb, secs); addClose(pb, secs); if(!pb || secs < pb) save.best[id] = Math.floor(secs);
    addWsum(cur.wi);
    addRevisit(id);
    if(diceId === id) addDice();
    addTour(cur.wi);
    addFocus(cur.wi);
    addWkend();
    addBig(id);
    addSpeed(secs);
    addS3(stars);
    addStarUp(prev, stars);
    addUbank();
    addSeq(cur.wi, cur.li);
    addEye(prev, stars);
    addHabit();
    addFbtn(stars);
    addPrac(id, secs);
    addSolo();
    addBack();
    addSteady();
    addRoute(id);
    addRelearn(id);
    addWeekN();
    addGrit();
    addClimb();
    addCalm();
    addSeven(secs);
    addLoop(id);
    addLong(id);
    addZig(id);
    addThink();
    addBal(id);
    addSpiral(id);
    addMow(id);
    addDirs();
    addRim(id);
    addSprint();
    addRetrace();
    addHalf(id);
    addQuad(id);
    addPlan();
    addAccel();
    addTwin(id, secs);
    addBookend(id);
    addMid(id);
    addSeg(id);
    addGoal(id);
    addWaist(id); addStretch(id); addPalin(id); addWave(id); addSmooth(id); addDiag(id); addPatrol(id); addNimble(id); addPair(id); addHands(id); addFar(id); addQuart(id); addBreath(id); addTurn(id); addAlign(id); addCore(id); addVary(id); addLaunch(id); addAskew(id); addFinale(id); addTrio(id); addOdd(id); addShrink(id); addDuo(id); addEven(id); addFull(id); addLean(id); addPeak(id); addCorner(id); addHub(id); addFib(id); addStitch(id); addTrail(id); addTwist(id); addSpan(id); addRound(id); addHill(id);
    if(save.fav && save.fav[id]){ save.stats.favReplays = (save.stats.favReplays || 0) + 1; if(save.stats.favReplays >= 10) grant('favReplay10'); unlockedNow.push(`♥ 즐겨찾는 방을 또 정리했어요 (${save.stats.favReplays}번째)`); }
    if(!(cur.wi === 0 && cur.li < 3)){ const tg = targetT(L); save.fast = save.fast || {};
      if(secs <= tg){ if(!save.fast[id]){ save.fast[id] = 1; const n = Object.keys(save.fast).length; save.stats.fastRooms = n; unlockedNow.push(`⚡ 번개 목표 ${tg}초 안에 정리! (${n}번째 배지)`); if(n % 6 === 0){ save.hints++; unlockedNow.push('번개 배지 6개마다 힌트 +1'); } if(n >= 20) grant('bolt20'); } }
      else if(!save.fast[id]) unlockedNow.push(`⚡ 번개 목표 ${tg}초 · ${Math.ceil(secs - tg)}초 모자랐어요`); }
    { const old = save.ghosts && save.ghosts[id], oldT = old ? old.t[old.t.length - 1] / 10 : Infinity;
      if(old && secs < oldT - .05){ save.stats.ghostWins = (save.stats.ghostWins || 0) + 1; if(save.stats.ghostWins >= 5) grant('ghost5'); unlockedNow.push(`최고 기록 유령을 ${(oldT - secs).toFixed(1)}초 앞질렀어요`); }
      if(secs < oldT){ save.ghosts = save.ghosts || {}; pathT.length = path.length; save.ghosts[id] = {p:path.slice(), t:pathT.slice()}; } }
    checkDust(id);
    if(cur.dark){ save.darkDone = save.darkDone || {}; if(!save.darkDone[id]){ save.darkDone[id] = 1; const n = Object.keys(save.darkDone).length; save.stats.darkRooms = n; unlockedNow.push(`🔦 불 끄고 정리한 방 ${n}개`); grant('dark1'); if(n >= 12) grant('dark12'); if(n % 5 === 0){ save.hints++; unlockedNow.push('불 끄고 다섯 방 · 힌트 1개'); } } }
    if(!['0-0', '0-1', '0-2'].includes(id)){ const pure = undos === 0 && hintsUsed === 0 && restarts === 0; // 한 획 정리: 되돌리기·힌트·다시하기 없이 단숨에
      if(pure){ save.pure = save.pure || {}; if(!save.pure[id]){ save.pure[id] = 1; const n = Object.keys(save.pure).length; save.stats.pureRooms = n; unlockedNow.push(`✍️ 한 획 정리! 한 번도 안 무르고 정리했어요 (${n}번째)`); grant('pure1'); if(n % PURE_HINT === 0){ save.hints++; unlockedNow.push(`한 획 정리 ${PURE_HINT}방마다 힌트 +1`); } if(n >= 20) grant('pure20'); }
        if(cur.dark) grant('pureDark'); } }
    if(bendGoal !== null){ const bn = bendsOf(path);
      if(bn <= bendGoal){ save.straight = save.straight || {}; if(!save.straight[id]){ save.straight[id] = 1; const n = Object.keys(save.straight).length; save.stats.straightRooms = n; unlockedNow.push(`↱ 곧은 길 배지! 꺾임 ${bn}번 (${n}번째)`); grant('straight1'); if(n >= 15) grant('straight15'); if(n % 5 === 0){ save.hints++; unlockedNow.push('곧은 길 배지 5개마다 힌트 +1'); } }
        if(bn < bendGoal){ save.stats.straighter = (save.stats.straighter || 0) + 1; grant('straighter'); unlockedNow.push(`정답 길보다 ${bendGoal - bn}번 덜 꺾었어요`); } }
      else if(!save.straight || !save.straight[id]) unlockedNow.push(`↱ 곧은 길 목표 꺾임 ${bendGoal}번 · 이번엔 ${bn}번`); }
    if(bfly && bfly.got){ const n = save.stats.butterflies = (save.stats.butterflies || 0) + 1; unlockedNow.push(`🦋 나비 손님을 잡았어요 (${n}마리째)`); grant('bfly1'); if(n % 8 === 0){ save.hints++; unlockedNow.push('나비 8마리마다 힌트 +1'); } if(n >= 20) grant('bfly20'); }
    { const dn = decorCount(); if(dn > (save.decorN || 0)){ unlockedNow.push(`🪴 창틀에 새 소품: ${DECOR.slice(save.decorN || 0, dn).map(d => d.n).join(' · ')}`); save.decorN = dn; save.stats.decor = dn; grant('decor1'); if(dn >= DECOR.length) grant('decorAll'); } }
    { const mn = masterIds().length; if(mn > (save.stats.masterRooms || 0)){ save.stats.masterRooms = mn; save.hints += MASTER_HINTS; unlockedNow.push(`👑 완벽 정리! 별 셋·번개·곧은 길·불 끄고 배지 넷을 모았어요 (${mn}번째 방 · 힌트 +${MASTER_HINTS})`); grant('master1'); if(mn >= 5) grant('master5'); } }
    if(!prev && (save.stats.solved % 3 === 0)){ save.hints++; unlockedNow.push('퍼즐 3개를 풀어서 힌트 1개를 받았어요'); }
    const after = totalStars();
    for(const w of WORLDS) if(w.need > beforeTotal && w.need <= after) unlockedNow.push(`새 방이 열렸어요: ${w.name}`);
    for(const k of SKINS) if(k.need > beforeTotal && k.need <= after) unlockedNow.push(`새 로봇 꾸미기가 열렸어요: ${k.name}`);
    for(const t of TRAILS) if(!t.req && t.need > beforeTotal && t.need <= after) unlockedNow.push(`새 청소 자국이 열렸어요: ${t.name}`);
    // 깔끔 연속: 별 셋으로 이어서 풀면 늘어요. 5번마다 힌트 +1
    if(stars === 3){ save.pStreak = (save.pStreak || 0) + 1; save.stats.bestStreak = Math.max(save.stats.bestStreak || 0, save.pStreak); if(save.pStreak % 5 === 0){ save.hints++; unlockedNow.push(`깔끔 연속 ${save.pStreak}번! 힌트 +1`); } if(save.pStreak >= 5) grant('streak5'); if(save.pStreak >= 15) grant('streak15'); }
    else { streakLost = save.pStreak || 0; save.pStreak = 0; }
  }
  if(flowNow() && path.length >= 8){ save.stats.flowRooms = (save.stats.flowRooms || 0) + 1; const n = save.stats.flowRooms; if(n >= 10) grant('flow10');
    if(n % 5 === 0){ save.hints++; unlockedNow.push(`〰 물 흐르듯 정리 ${n}번째! 힌트 +1`); } else unlockedNow.push(`〰 물 흐르듯 한 번도 멈추지 않고 정리했어요 (${n}번째)`); }
  { const st = stampState(); if(st && st.n === 3 && !st.broken){ save.stats.stampSets = (save.stats.stampSets || 0) + 1; const n = save.stats.stampSets;
      if(n % 4 === 0){ save.hints++; unlockedNow.push(`순서 도장 ${n}번째 완성! 힌트 +1`); } else unlockedNow.push(`순서 도장 완성 (${n}번째) · ${4 - n % 4}번 더 모으면 힌트 +1`);
      if(n >= 10) grant('stamp10'); } }
  checkAch(secs, stars); checkSkinReq();
  persist();
  setTimeout(() => showClear(secs, stars), 1100);
}
// 풀이 다시 보기: 결과 카드에서 지나온 붓길을 작은 그림으로 다시 그려요. 그림으로 저장도 돼요
let rp = null;
function pathArt(c, w, h, R, prog, big){
  const xs = [], ys = []; for(const k of R.cells){ const [x, y] = k.split(',').map(Number); xs.push(x); ys.push(y); }
  const x0 = Math.min(...xs), y0 = Math.min(...ys), gw = Math.max(...xs) - x0 + 1, gh = Math.max(...ys) - y0 + 1;
  const top = big ? h * .16 : 0, pad = big ? w * .08 : 14, cs = Math.min((w - pad * 2) / gw, (h - top - pad * 2) / gh), ox2 = (w - cs * gw) / 2, oy2 = top + (h - top - cs * gh) / 2;
  const P = k => { const [x, y] = k.split(',').map(Number); return [ox2 + (x - x0 + .5) * cs, oy2 + (y - y0 + .5) * cs]; };
  c.fillStyle = big ? '#FFFFFF' : '#FBFBFD'; c.fillRect(0, 0, w, h);
  for(const k of R.cells){ const [x, y] = P(k), r = cs * .42; c.fillStyle = '#E9EDF5'; c.beginPath(); c.roundRect(x - r, y - r, r * 2, r * 2, cs * .14); c.fill(); }
  const n = R.path.length, upto = Math.max(1, Math.floor(prog * (n - 1)) + 1), frac = prog * (n - 1) - Math.floor(prog * (n - 1));
  c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = cs * .26;
  for(let i = 1; i < Math.min(upto + 1, n); i++){ const [ax, ay] = P(R.path[i - 1]); let [bx, by] = P(R.path[i]); if(i === upto && prog < 1){ bx = ax + (bx - ax) * frac; by = ay + (by - ay) * frac; }
    const jump = Math.abs(bx - ax) + Math.abs(by - ay) > cs * 1.5; c.strokeStyle = R.tr.rainbow ? `hsl(${(i / n) * 300},85%,58%)` : (() => { const q = .35 + .65 * i / n, [r, g, b] = R.tr.g.split(',').map(Number); return `rgb(${Math.round(r * q + 255 * (1 - q))},${Math.round(g * q + 255 * (1 - q))},${Math.round(b * q + 255 * (1 - q))})`; })(); c.setLineDash(jump ? [cs * .1, cs * .18] : []); c.lineWidth = jump ? cs * .08 : cs * .26; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); }
  c.setLineDash([]);
  { const [sx, sy] = P(R.path[0]); c.fillStyle = '#34C759'; c.beginPath(); c.arc(sx, sy, cs * .17, 0, Math.PI * 2); c.fill(); }
  const hi = Math.min(upto, n - 1); let [hx, hy] = P(R.path[hi]); if(prog < 1 && hi > 0){ const [px, py] = P(R.path[hi - 1]); hx = px + (hx - px) * frac; hy = py + (hy - py) * frac; }
  c.fillStyle = R.tr.c; c.beginPath(); c.arc(hx, hy, cs * .22, 0, Math.PI * 2); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(hx - cs * .06, hy - cs * .03, cs * .045, 0, Math.PI * 2); c.arc(hx + cs * .06, hy - cs * .03, cs * .045, 0, Math.PI * 2); c.fill();
  if(big){ c.fillStyle = '#1C1C1E'; c.textAlign = 'center'; c.font = `800 ${Math.round(w * .052)}px Pretendard, sans-serif`; c.fillText(R.title, w / 2, h * .075); c.fillStyle = '#8E8E93'; c.font = `600 ${Math.round(w * .03)}px Pretendard, sans-serif`; c.fillText(R.sub, w / 2, h * .12); }
}
function startReplay(){
  if(!rp) return; const cv = $('rpCv'), c = cv.getContext('2d'), dur = Math.min(5, Math.max(1.6, rp.path.length * .11)) * 1000, t0 = performance.now(), id = rp.id = (rp.id || 0) + 1;
  const tick = now => { if(!rp || rp.id !== id || !$('scrClear').classList.contains('on') && state !== 'win' && state !== 'clear') return; const k = Math.min(1, (now - t0) / dur); pathArt(c, cv.width, cv.height, rp, k * (2 - k), false); if(k < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
function saveReplay(){
  if(!rp) return; const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1080; pathArt(cv.getContext('2d'), 1080, 1080, rp, 1, true);
  const a = document.createElement('a'); a.download = 'one-stroke-' + rp.file + '.png'; a.href = cv.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove();
  save.stats.pathPics = (save.stats.pathPics || 0) + 1; unlockedNow = []; grant('pathPic'); persist();
  if(unlockedNow.length) $('cUnlocks').insertAdjacentHTML('beforeend', unlockedNow.map(t => `<div>${t}</div>`).join(''));
  $('rpSave').textContent = '저장했어요 ✓'; setTimeout(() => { $('rpSave').textContent = '그림 저장'; }, 1600);
}
$('rpPlay').onclick = startReplay; $('rpSave').onclick = saveReplay;
// 오늘의 청소 의뢰: 날마다 셋. 하나 끝낼 때마다 힌트 +1, 셋 다 끝내면 의뢰 도장
const ORDERS = [
  {k:'solved', n:3, t:n => `방 ${n}개 정리하기`},
  {k:'perfect', n:2, t:n => `별 셋으로 방 ${n}개 정리하기`},
  {k:'flowRooms', n:1, t:() => '멈추지 않고 방 하나 정리하기'},
  {k:'butterflies', n:1, t:() => '나비 손님 한 마리 잡기'},
  {k:'steps', n:150, t:n => `${n}칸 지나가기`},
  {k:'stampSets', n:1, t:() => '도장 1·2·3 순서대로 찍고 정리하기'},
  {k:'ghostWins', n:1, t:() => '최고 기록 유령 앞지르기'},
  {k:'straightRooms', n:1, t:() => '곧은 길 배지 하나 받기'}
];
function ensureOrders(){
  const dk = todayKey(); if(save.orders && save.orders.d === dk) return save.orders;
  let h = 0; for(const c of dk) h = (h * 31 + c.charCodeAt(0)) >>> 0; const pool = ORDERS.map((_, i) => i), pick3 = [];
  while(pick3.length < 3){ h = (h * 1103515245 + 12345) >>> 0; pick3.push(pool.splice(h % pool.length, 1)[0]); }
  save.orders = {d:dk, ids:pick3, base:pick3.map(i => save.stats[ORDERS[i].k] || 0), done:[0, 0, 0]}; persist(); return save.orders;
}
function orderProg(o, j){ const q = ORDERS[o.ids[j]]; return Math.min(q.n, (save.stats[q.k] || 0) - o.base[j]); }
function checkOrders(){
  const o = ensureOrders(); let ch = false;
  o.ids.forEach((id, j) => { if(o.done[j]) return; const q = ORDERS[id]; if(orderProg(o, j) >= q.n){ o.done[j] = 1; ch = true; save.hints++; save.stats.orders = (save.stats.orders || 0) + 1; unlockedNow.push(`📋 청소 의뢰 완료: ${q.t(q.n)} · 힌트 +1`); } });
  if(ch && o.done.every(Boolean)){ save.stats.orderDays = (save.stats.orderDays || 0) + 1; grant('orders1'); if(save.stats.orderDays >= 7) grant('orders7'); unlockedNow.push('📋 오늘 의뢰 셋을 모두 끝냈어요!'); }
  if(ch) persist();
}
// 먼지 다시 쌓인 방: 날마다 이미 정리한 방 셋에 먼지가 다시 쌓여요. 힌트 없이 다시 정리하면 하나마다 힌트 +1
const DUST_N = 3;
function ensureDust(){
  const dk = todayKey(); if(save.dust && save.dust.d === dk) return save.dust;
  const ids = Object.keys(save.stars || {}).filter(id => /^\d+-\d+$/.test(id) && save.stars[id] > 0 && !/^0-[0-2]$/.test(id) && WORLDS[+id.split('-')[0]] && WORLDS[+id.split('-')[0]].levels[+id.split('-')[1]]).sort();
  let h = 7; for(const c of dk) h = (h * 33 + c.charCodeAt(0)) >>> 0; const pick = [];
  while(pick.length < DUST_N && ids.length){ h = (h * 1103515245 + 12345) >>> 0; pick.push(ids.splice(h % ids.length, 1)[0]); }
  save.dust = {d:dk, ids:pick.length >= DUST_N ? pick : [], done:[]}; persist(); return save.dust;
}
function dustHtml(){
  const o = ensureDust(); if(!o.ids.length) return ''; const all = o.ids.every(id => o.done.includes(id));
  return `<div class="dusty${all ? ' all' : ''}"><div class="oh"><b>🪶 먼지 다시 쌓인 방</b><span>${all ? '오늘 먼지는 다 털었어요' : '힌트 없이 다시 정리하면 하나마다 힌트 +1'}</span></div><div class="drow">` + o.ids.map(id => { const [wi, li] = id.split('-').map(Number), ok = o.done.includes(id); return `<button class="dchip${ok ? ' ok' : ''}" data-id="${id}">${ok ? '✓ ' : '🪶 '}${wi + 1}-${li + 1} <small>${WORLDS[wi].name}</small></button>`; }).join('') + '</div></div>';
}
function checkDust(id){
  const o = ensureDust(); if(!o.ids.includes(id) || o.done.includes(id)) return;
  if(hintsUsed > 0){ unlockedNow.push('🪶 먼지 쌓인 방은 힌트 없이 정리해야 털려요'); return; }
  o.done.push(id); save.hints++; const n = save.stats.dustRooms = (save.stats.dustRooms || 0) + 1; unlockedNow.push(`🪶 먼지 다시 털었어요 · 힌트 +1 (${o.done.length}/${o.ids.length})`); grant('dust1'); if(n >= 30) grant('dust30');
  if(o.done.length >= o.ids.length){ save.stats.dustDays = (save.stats.dustDays || 0) + 1; grant('dustAll'); unlockedNow.push('🪶 오늘 먼지 쌓인 방을 모두 털었어요!'); }
}
function ordersHtml(){
  const o = ensureOrders(), all = o.done.every(Boolean);
  return `<div class="orders${all ? ' all' : ''}"><div class="oh"><b>📋 오늘의 청소 의뢰</b><span>${all ? '모두 끝냈어요 · 내일 새 의뢰가 와요' : '하나 끝낼 때마다 힌트 +1'}</span></div>` + o.ids.map((id, j) => { const q = ORDERS[id], p = Math.max(0, orderProg(o, j)); return `<div class="orow${o.done[j] ? ' ok' : ''}"><i>${o.done[j] ? '✓' : ''}</i><span>${q.t(q.n)}</span><em>${o.done[j] ? '완료' : p + '/' + q.n}</em></div>`; }).join('') + '</div>';
}
function showClear(secs, stars){
  setHud(false); if(!(cur && cur.ta)) checkOrders();
  const box = $('clearStars'); box.innerHTML = '';
  for(let i = 0; i < 3; i++){ box.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z" fill="#FFB800"/></svg>`); }
  [...box.children].forEach((s, i) => { if(i < stars) setTimeout(() => { s.classList.add('on'); sfx('star'); }, 250 + i * 260); });
  $('clearEyebrow').textContent = cur.custom ? (cur.custom.weekly ? '이번 주 대청소 완료' : cur.custom.rev ? '거꾸로 청소 완료' : cur.custom.cat !== undefined ? '고양이 손님 방 정리 완료' : cur.custom.guest ? '손님 방 정리 완료' : '나만의 방 완성') : cur.daily ? '오늘의 퍼즐 완료' : `${WORLDS[cur.wi].name} ${cur.wi + 1}-${cur.li + 1}`;
  $('clearTitle').textContent = stars === 3 ? '한 번에 깔끔하게!' : stars === 2 ? '방이 깨끗해졌어요' : '정리 완료';
  $('cTime').textContent = fmt(secs); $('cUndo').textContent = undos; $('cItems').textContent = L.cells.size;
  { const el = $('cStreak'), n = save.pStreak || 0, normal = !cur.daily && !cur.custom;
    if(normal && (n > 0 || streakLost >= 2)){ el.hidden = false; const pips = Array.from({length:5}, (_, i) => `<i class="${i < (n % 5 || (n ? 5 : 0)) ? 'on' : ''}"></i>`).join('');
      el.className = 'streak' + (n && n % 5 === 0 ? ' gold' : '') + (n ? '' : ' lost'); el.innerHTML = n ? `<b>✦ 깔끔 연속 ${n}</b><span class="pips">${pips}</span><small>${n % 5 === 0 ? '힌트 +1 받았어요' : `${5 - n % 5}번 더 별 셋이면 힌트 +1`}</small>` : `<b>깔끔 연속 ${streakLost}에서 멈췄어요</b><small>별 셋으로 풀면 다시 이어져요</small>`; }
    else el.hidden = true; }
  { const fb = $('favBtn'), normal = !cur.daily && !cur.custom && !cur.ta; fb.hidden = !normal; if(normal){ const id = cur.wi + '-' + cur.li; const paint = () => { const on = !!(save.fav && save.fav[id]); fb.classList.toggle('on', on); fb.setAttribute('aria-pressed', on); fb.textContent = on ? '♥ 즐겨찾는 방' : '♡ 즐겨찾기'; }; paint(); fb.onclick = () => toggleFav(id, paint); } }
  $('cUnlocks').innerHTML = unlockedNow.map(t => `<div>${t}</div>`).join('');
  if(path.length > 1 && !(cur && cur.ta)){ const nm = cur.custom ? (cur.custom.weekly ? '이번 주 대청소 ' + weekKey() : cur.custom.rev ? `${cur.wi + 1}-${cur.li + 1} 거꾸로` : cur.custom.cat !== undefined ? '고양이 손님 방' : cur.custom.guest ? '친구 방' : '나만의 방') : cur.daily ? '오늘의 퍼즐 ' + todayKey() : `${WORLDS[cur.wi].name} ${cur.wi + 1}-${cur.li + 1}`;
    rp = {path:path.slice(), cells:[...L.cells.keys()], tr:curTrail(), title:nm, sub:`한 붓 정리 · ${L.cells.size}칸 · ${fmt(secs)} · ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`, file:cur.daily ? todayKey() : cur.custom ? 'room' : (cur.wi + 1) + '-' + (cur.li + 1)};
    $('cReplay').hidden = false; setTimeout(startReplay, 450); }
  else $('cReplay').hidden = true;
  if(cur.daily && window.GameRank){ const sc = Math.max(1, 100000 - Math.round(secs * 100) - undos * 500 - hintsUsed * 5000); GameRank.renderSubmit($('dailySubmit'), {entries:[{board:'daily:' + todayKey(), score:sc, detail:{t:Math.round(secs), u:undos}}], label:fmt(secs) + ' · 되돌리기 ' + undos}); }
  else $('dailySubmit').innerHTML = '';
  const nx = nextLevel();
  $('nextBtn').hidden = cur.daily || cur.custom || !nx;
  { const rb = $('revBtn'), ok = !cur.daily && (!cur.custom || cur.custom.rev) && canReverse(L), id = cur.wi + '-' + cur.li; rb.hidden = !ok; if(ok) rb.textContent = cur.custom ? '↺ 거꾸로 다시' : (save.revDone && save.revDone[id] ? '↺ 거꾸로 도전 ✓' : '↺ 거꾸로 도전'); }
  { const db = $('darkBtn'), id = cur.wi + '-' + cur.li, ok = !cur.daily && !cur.custom && !(cur.wi === 0 && cur.li < 3) && !!save.stars[id]; db.hidden = !ok; if(ok) db.textContent = cur.dark ? '🔦 불 끄고 다시' : (save.darkDone && save.darkDone[id] ? '🔦 불 끄고 도전 ✓' : '🔦 불 끄고 도전'); }
  $('toLevelsBtn').textContent = cur.custom && (cur.custom.rev || cur.custom.weekly) ? '목록' : cur.custom ? (cur.custom.gal ? '공방 갤러리' : '정리 공방') : cur.daily ? '처음으로' : '목록';
  showOnly('scrClear', true);
}
function nextLevel(){
  if(!cur || cur.daily || cur.custom) return null;
  let { wi, li } = cur; li++;
  if(li >= WORLDS[wi].levels.length){ wi++; li = 0; }
  if(wi >= WORLDS.length) return null;
  if(totalStars() < WORLDS[wi].need) return null;
  return [wi, li];
}
function totalStars(){ return Object.values(save.stars).reduce((a, b) => a + b, 0); }
function levelUnlocked(wi, li){ if(totalStars() < WORLDS[wi].need) return false; return li === 0 || !!save.stars[wi + '-' + (li - 1)] || !!save.stars[wi + '-' + li]; }

function renderRank(){
  if(!window.GameRank){ $('rankBoard').innerHTML = '<p class="desc">랭킹을 불러오지 못했어요.</p>'; return; }
  const ts = totalStars();
  if(ts > 0) GameRank.renderSubmit($('starSubmit'), {entries:[{board:'stars', score:ts * 1000 + save.stats.perfect, detail:{s:ts, p:save.stats.perfect}}], label:'별 ' + ts + '개'}); else $('starSubmit').innerHTML = '';
  GameRank.renderBoard($('rankBoard'), {boards:[{id:'ta-week:' + GameRank.weekKey(), label:'이번 주 타임어택'}, {id:'ta', label:'타임어택 역대'}, {id:'mara-week:' + GameRank.weekKey(), label:'이번 주 마라톤'}, {id:'mara', label:'마라톤 역대'}, {id:'daily:' + todayKey(), label:'오늘의 퍼즐'}, {id:'stars', label:'모은 별'}],
    fmt:r => { const d = r.detail || {}; if(d.s !== undefined) return {score:'별 ' + d.s, sub:'한 번에 별 3개 ' + (d.p || 0) + '번'}; if(d.t !== undefined) return {score:fmt(d.t), sub:'되돌리기 ' + (d.u || 0)}; return {score:Number(r.score).toLocaleString(), sub:d.n !== undefined ? d.n + '개 · ' + d.c + '칸' : ''}; }});
}
/* ───────── 업적 ───────── */
const ACH = [
  {id:'flow10', name:'물 흐르듯', desc:'한 번도 멈추지 않고(칸 사이 1.6초 안) 되돌리기 없이 방 10개 정리하기'},
  {id:'decor1', name:'첫 소품', desc:'방을 정리해 창틀에 첫 소품 놓기'},
  {id:'decorAll', name:'아늑한 창가', desc:'창틀 소품 6가지를 모두 모으기'},
  {id:'orders1', name:'의뢰 도장', desc:'하루 청소 의뢰 셋을 모두 끝내기'},
  {id:'orders7', name:'단골 청소부', desc:'청소 의뢰를 모두 끝낸 날 7일 모으기'},
  {id:'bfly1', name:'나비 손님', desc:'방을 정리하며 나비 한 마리 잡기'},
  {id:'bfly20', name:'나비 박사', desc:'나비 손님 20마리 잡기'},
  {id:'bolt20', name:'번개 청소부', desc:'번개 목표 시간 안에 방 20개 정리하기'},
  {id:'rev1', name:'뒤로 걷기', desc:'다 푼 방을 거꾸로 청소하기'},
  {id:'dark1', name:'손전등 청소부', desc:'다 푼 방을 불 끄고 정리하기'},
  {id:'weekly1', name:'주말 대청소', desc:'이번 주 대청소 큰 방을 정리하기'},
  {id:'weekly4', name:'한 달 내내 반짝', desc:'서로 다른 4주의 대청소 방을 정리하기'},
  {id:'dark12', name:'어둠 속 지도', desc:'서로 다른 방 12개를 불 끄고 정리하기'},
  {id:'fav5', name:'아끼는 방 다섯', desc:'즐겨찾는 방을 5개 모아요'},
  {id:'favReplay10', name:'단골 손님', desc:'즐겨찾는 방을 누적 10번 다시 정리해요'},
  {id:'grow1', name:'한 뼘 성장', desc:'지난주보다 방을 더 많이 정리해요'},
  {id:'grow4', name:'쑥쑥 자라는 청소부', desc:'지난주보다 더 많이 정리한 주를 누적 4번 만들어요'},
  {id:'medal1', name:'완벽 메달', desc:'한 세계의 모든 방을 별 3개로 정리해 완벽 메달을 받아요'},
  {id:'medal3', name:'메달 수집가', desc:'완벽 메달을 3개 모아요'},
  {id:'wsum1', name:'한 바퀴 기록', desc:'한 세계의 모든 방에 최고 기록을 남겨 전체 기록을 만들어요'},
  {id:'wsum10', name:'초를 깎는 장인', desc:'세계 전체 기록을 누적 10번 줄여요'},
  {id:'dice1', name:'운에 맡겨요', desc:'주사위 방을 처음으로 정리해요'},
  {id:'dice10', name:'주사위 단골', desc:'주사위 방을 누적 10번 정리해요'},
  {id:'pedo1', name:'첫 만보기 도장', desc:'청소 로봇 만보기의 첫 눈금(500칸)을 넘겨요'},
  {id:'pedo6', name:'부지런한 바퀴', desc:'만보기 눈금을 6개 넘겨요(5,000칸)'},
  {id:'focus1', name:'한 세계 집중', desc:'같은 방 세계에서 방 5개를 잇달아 정리해요'},
  {id:'focus10', name:'몰입의 달인', desc:'한 세계 집중을 누적 10번 해내요'},
  {id:'speed1', name:'속도계를 켜요', desc:'15칸 넘는 방을 정리해 정리 속도계 첫 기록을 남겨요'},
  {id:'speed3', name:'번개 빗자루', desc:'15칸 넘는 방을 1초에 3칸 넘는 속도로 정리해요'},
  {id:'s3run5', name:'별이 줄줄이', desc:'방을 별 셋으로 5번 이어서 정리해요'},
  {id:'clock1', name:'첫 10분', desc:'방을 정리한 시간을 모두 더해 10분을 채워요'},
  {id:'clock5', name:'네 시간의 정리', desc:'방을 정리한 시간을 모두 더해 4시간을 채워요'},
  {id:'starUp1', name:'다시 해 볼래요', desc:'예전에 정리한 방을 다시 해서 별을 늘려요'},
  {id:'starUp20', name:'별 모으는 완벽주의', desc:'다시 정리해 별을 늘린 방이 누적 20번이에요'},
  {id:'prac1', name:'연습은 반복', desc:'같은 방을 하루에 세 번 잇달아 정리해요'},
  {id:'prac10', name:'꾸준한 연습벌레', desc:'반복 연습을 끝낸 날이 누적 10일이에요'},
  {id:'fbtn1', name:'첫 단추', desc:'그날 처음 정리한 방을 별 셋으로 끝내요'},
  {id:'back1', name:'다시 왔어요', desc:'사흘 넘게 쉬었다가 돌아와 방을 정리해요'},
  {id:'back5', name:'언제든 돌아오는 곳', desc:'쉬었다 돌아온 날이 누적 5번이에요'},
  {id:'solo1', name:'혼자 힘으로', desc:'힌트 없이 일반 방을 10판 잇달아 정리해요'},
  {id:'steady1', name:'고른 손길', desc:'15칸 넘는 방을 일정한 빠르기로 정리해요'},
  {id:'steady20', name:'메트로놈 같은 손', desc:'고른 손길 정리를 누적 20번 해요'},
  {id:'route1', name:'다른 길도 있어요', desc:'정리해 본 방을 지난 최고 기록과 다른 길로 정리해요'},
  {id:'route20', name:'길 찾기 탐험가', desc:'새 길로 정리한 방이 20개예요'},
  {id:'grit1', name:'다시 해 보자', desc:'처음부터 다시를 3번 넘게 누르고도 끝내 방을 정리해요'},
  {id:'seven1', name:'행운의 7초', desc:'정리 시간이 7초, 17초, 27초…처럼 끝자리 7초로 끝나요'},
  {id:'long1', name:'쭉 뻗은 길', desc:'같은 방향으로 5걸음 넘게 쭉 이어 간 길로 방을 정리해요'},
  {id:'bal1', name:'균형 잡힌 길', desc:'16칸 넘는 방을 왼쪽·오른쪽으로 꺾은 수가 똑같은 길로 정리해요'},
  {id:'spiral1', name:'소용돌이 길', desc:'한쪽으로만 다섯 번 넘게 연달아 꺾는 길로 방을 정리해요'},
  {id:'spiral10', name:'회오리 청소부', desc:'소용돌이 길로 서로 다른 방 10곳을 정리해요'},
  {id:'mow1', name:'잔디 깎기 길', desc:'두 칸 넘게 곧게 갔다 한 칸 옆으로 돌아오는 줄을 세 줄 넘게 이어 방을 정리해요'},
  {id:'mow6', name:'정원사의 줄무늬', desc:'잔디 깎기 길로 서로 다른 방 6곳을 정리해요'},
  {id:'dir1', name:'사방 첫걸음', desc:'첫걸음을 위·아래·왼쪽·오른쪽으로 한 번씩 내디뎌 방 넷을 정리해요'},
  {id:'rim1', name:'액자 닦기', desc:'방 가장자리 칸만 12칸 넘게 이어 밟으며 정리해요'},
  {id:'half1', name:'반반 정리', desc:'방을 가운데 줄로 반 나눠 한쪽을 다 정리하고 다른 쪽으로 딱 한 번 건너가요'},
  {id:'half10', name:'절반씩 착착', desc:'반반 정리로 서로 다른 방 10개를 정리해요'},
  {id:'quad1', name:'사방 고르게', desc:'위·아래·왼쪽·오른쪽 걸음 수가 3걸음 안으로 고른 길로 방을 정리해요'},
  {id:'plan1', name:'머릿속 설계', desc:'첫걸음 전에 3초 넘게 길을 그려 보고, 되돌리기 없이 1.5초 넘게 멈추지 않고 정리해요'},
  {id:'twin1', name:'쌍둥이 기록', desc:'바로 전에 정리한 다른 방과 똑같은 초로 방을 정리해요'},
  {id:'bookend1', name:'수미상관', desc:'첫걸음과 마지막 걸음이 같은 방향인 길로 방을 정리해요'},
  {id:'mid1', name:'한가운데 반환점', desc:'길의 딱 절반 걸음째에 방 한가운데를 지나며 방을 정리해요'},
  {id:'mid10', name:'정확한 반환점', desc:'한가운데 반환점으로 서로 다른 방 10개를 정리해요'},
  {id:'seg1', name:'고른 마디', desc:'같은 길이(2칸 넘게)의 곧은 마디를 3번 연달아 이어 밟으며 방을 정리해요'},
  {id:'waist1', name:'곧은 허리', desc:'길에서 가장 긴 곧은 마디(4칸 넘게)를 길 한가운데 3분의 1 안에서 밟으며 방을 정리해요'},
  {id:'smooth1', name:'부드러운 길', desc:'12칸 넘는 방을 꺾은 횟수가 걸음 수의 45% 아래인 길로 정리해요'},
  {id:'smooth10', name:'바람 같은 붓', desc:'부드러운 길로 서로 다른 방 10개를 정리해요'},
  {id:'diag1', name:'대각선 횡단', desc:'12칸 넘는 길을 방 한쪽 모서리 근처에서 시작해 맞은편 모서리 근처에서 끝내 정리해요'},
  {id:'diag10', name:'모서리 여행가', desc:'대각선 횡단으로 서로 다른 방 10곳을 정리해요'},
  {id:'patrol1', name:'부지런한 순찰', desc:'12칸 넘는 방에서 길의 앞 절반 안에 방 맨 위·아래·왼쪽·오른쪽 줄을 모두 밟으며 정리해요'},
  {id:'patrol10', name:'네 벽 순찰대', desc:'부지런한 순찰로 서로 다른 방 10곳을 정리해요'},
  {id:'hands1', name:'왼손 오른손 길', desc:'12칸 넘는 방을 왼쪽으로 꺾은 수와 오른쪽으로 꺾은 수가 똑같게(6번 넘게 꺾으며) 정리해요'},
  {id:'far1', name:'가장 먼 곳에서 끝', desc:'12칸 넘는 방을 출발 칸에서 가장 먼 칸(가로+세로 칸 수, 4칸 넘게)에서 끝나도록 정리해요'},
  {id:'far10', name:'먼 길 나그네', desc:'가장 먼 곳에서 끝나는 길로 서로 다른 방 10곳을 정리해요'},
  {id:'quart1', name:'네 창 차례로', desc:'12칸 넘는 방을 가운데 십자로 네 구역으로 나눠, 한 구역씩 다 돌고 다음 구역으로(되돌아가지 않고) 정리해요'},
  {id:'quart10', name:'창문 넷 닦기', desc:'네 창 차례로 서로 다른 방 10곳을 정리해요'},
  {id:'hands10', name:'양손잡이 장인', desc:'왼손 오른손 길로 서로 다른 방 10곳을 정리해요'},
  {id:'breath1', name:'들숨 날숨 길', desc:'12칸 넘는 방을 곧은 마디가 길게·짧게 번갈아 여섯 마디 넘게 이어지도록 정리해요'},
  {id:'breath10', name:'숨 고른 정리꾼', desc:'들숨 날숨 길로 서로 다른 방 10곳을 정리해요'},
  {id:'turn1', name:'돌아선 끝걸음', desc:'12칸 넘는 방을 마지막 걸음이 첫걸음과 정반대 방향이 되게 정리해요'},
  {id:'turn10', name:'뒤돌아보는 정리꾼', desc:'돌아선 끝걸음으로 서로 다른 방 10곳을 정리해요'},
  {id:'vary1', name:'제각각 네 마디', desc:'12칸 넘는 방을 이어진 곧은 마디 넷의 길이가 모두 다르게(예: 1·3·2·4) 정리해요'},
  {id:'launch1', name:'시원한 첫 마디', desc:'12칸 넘는 방을 첫 곧은 마디가 가장 길게(3칸 넘게, 혼자 가장 길게) 뻗어 나가며 정리해요'},
  {id:'askew1', name:'비껴 선 귀가', desc:'12칸 넘는 방을 출발 칸과 대각선으로 맞닿은 칸에서 끝내며 정리해요'},
  {id:'odd1', name:'홀수 마디 길', desc:'12칸 넘는 방을 곧은 마디 여섯 개 넘게, 마디마다 1·3·5…처럼 홀수 칸씩만 걸어 정리해요'},
  {id:'odd10', name:'짝 없는 걸음', desc:'홀수 마디 길로 서로 다른 방 10곳을 정리해요'},
  {id:'shrink1', name:'잦아드는 마디', desc:'12칸 넘는 방을 곧은 마디 네 개가 연달아 점점 짧아지게(예: 5·3·2·1) 걸으며 정리해요'},
  {id:'shrink10', name:'사뿐한 마무리 걸음', desc:'잦아드는 마디로 서로 다른 방 10곳을 정리해요'},
  {id:'duo1', name:'두 가지 보폭', desc:'12칸 넘는 방을 곧은 마디 다섯 개 넘게, 마디 길이를 딱 두 가지(예: 1과 3)만 써서 정리해요'},
  {id:'duo10', name:'둘만 아는 박자', desc:'두 가지 보폭으로 서로 다른 방 10곳을 정리해요'},
  {id:'even1', name:'가로세로 반반', desc:'12칸 넘는 방을 가로로 간 걸음 수와 세로로 간 걸음 수가 똑같게 정리해요'},
  {id:'full1', name:'꽉 찬 네모', desc:'12칸 넘는 방을 지나간 칸들이 빈틈 없는 네모(가로·세로 3칸 넘게)를 꽉 채우게 정리해요'},
  {id:'full10', name:'빈틈없는 솜씨', desc:'꽉 찬 네모로 서로 다른 방 10곳을 정리해요'},
  {id:'lean1', name:'한쪽으로 기운 길', desc:'12칸 넘는 방을 가로 걸음이 세로 걸음의 두 배 넘게, 또는 세로 걸음이 가로 걸음의 두 배 넘게 정리해요'},
  {id:'lean10', name:'기운 길의 달인', desc:'한쪽으로 기운 길로 서로 다른 방 10곳을 정리해요'},
  {id:'peak1', name:'세 봉우리 길', desc:'12칸 넘는 방을 가장 긴 곧은 마디(2칸 넘게)가 세 번 넘게 나오도록 정리해요'},
  {id:'peak10', name:'봉우리 세 개쯤이야', desc:'세 봉우리 길로 서로 다른 방 10곳을 정리해요'},
  {id:'corner1', name:'모서리에서 모서리로', desc:'12칸 넘는 방을 지나간 칸들의 네 귀퉁이 중 한 곳에서 시작해 다른 귀퉁이에서 끝내요'},
  {id:'corner10', name:'귀퉁이 장인', desc:'모서리에서 모서리로 서로 다른 방 10곳을 정리해요'},
  {id:'hub1', name:'한가운데서 출발', desc:'12칸 넘는 방을 지나간 칸 네모의 한가운데 칸에서 시작해 정리해요'},
  {id:'hub10', name:'가운데부터 차근차근', desc:'한가운데서 출발로 서로 다른 방 10곳을 정리해요'},
  {id:'fib1', name:'소라 껍데기 걸음', desc:'12칸 넘는 방을 곧은 마디 넷이 앞의 두 마디를 더한 길이로 이어지게(예: 1·1·2·3, 1·2·3·5) 정리해요'},
  {id:'fib10', name:'피보나치 정원사', desc:'소라 껍데기 걸음으로 서로 다른 방 10곳을 정리해요'},
  {id:'stitch1', name:'바느질 길', desc:'12칸 넘는 방을 지나간 칸 네모의 가운데 줄(가로든 세로든)을 다섯 번 넘게 넘나들며 정리해요'},
  {id:'stitch10', name:'꼼꼼한 재봉사', desc:'바느질 길로 서로 다른 방 10곳을 정리해요'},
  {id:'trail1', name:'들머리 날머리', desc:'12칸 넘는 방을 처음 곧은 마디 셋과 마지막 곧은 마디 셋의 칸 수 합이 같게(5칸 넘게) 정리해요'},
  {id:'trail10', name:'오가는 길 장인', desc:'들머리 날머리로 서로 다른 방 10곳을 정리해요'},
  {id:'twist1', name:'꽈배기 길', desc:'12칸 넘는 방을 한쪽으로 두 번·반대쪽으로 두 번 꺾기를 두 번 잇달아(예: 왼왼오오왼왼오오) 정리해요'},
  {id:'twist10', name:'꽈배기 장인', desc:'꽈배기 길로 서로 다른 방 10곳을 정리해요'},
  {id:'span1', name:'벽에서 벽까지', desc:'12칸 넘는 방을 지나간 칸 네모의 한쪽 끝에서 맞은편 끝까지(3칸 넘게) 단숨에 가로지르는 곧은 마디 셋 넘게로 정리해요'},
  {id:'round1', name:'네 귀퉁이 한 바퀴', desc:'12칸 넘는 방을 지나간 칸 네모의 네 귀퉁이를 빙 둘러 차례로(시계 방향이든 반대든) 밟으며 정리해요'},
  {id:'hill1', name:'언덕 넘는 마디', desc:'12칸 넘는 방을 곧은 마디 다섯 개가 점점 길어졌다 점점 짧아지게(예: 1·2·4·3·1) 이어 걸으며 정리해요'},
  {id:'hill10', name:'고개 넘기 달인', desc:'언덕 넘는 마디로 서로 다른 방 10곳을 정리해요'},
  {id:'round10', name:'귀퉁이 순례', desc:'네 귀퉁이 한 바퀴로 서로 다른 방 10곳을 정리해요'},
  {id:'span10', name:'끝까지 밀어붙이기', desc:'벽에서 벽까지로 서로 다른 방 10곳을 정리해요'},
  {id:'even10', name:'반듯한 저울 걸음', desc:'가로세로 반반으로 서로 다른 방 10곳을 정리해요'},
  {id:'trio1', name:'세 방향 길', desc:'12칸 넘는 방을 위·아래·왼쪽·오른쪽 중 한 방향은 한 번도 안 가고 정리해요'},
  {id:'trio10', name:'한쪽은 쉬어요', desc:'세 방향 길로 서로 다른 방 10곳을 정리해요'},
  {id:'finale1', name:'시원한 끝 마디', desc:'12칸 넘는 방을 마지막 곧은 마디가 가장 길게(3칸 넘게) 쭉 뻗으며 정리해요'},
  {id:'finale10', name:'쭉 뻗은 마무리', desc:'시원한 끝 마디로 서로 다른 방 10곳을 정리해요'},
  {id:'askew10', name:'한 걸음 비껴서', desc:'비껴 선 귀가로 서로 다른 방 10곳을 정리해요'},
  {id:'launch10', name:'힘찬 출발', desc:'시원한 첫 마디로 서로 다른 방 10곳을 정리해요'},
  {id:'vary10', name:'변주의 달인', desc:'제각각 네 마디로 서로 다른 방 10곳을 정리해요'},
  {id:'core1', name:'한가운데 골인', desc:'12칸 넘는 방을 지나온 칸 네모의 한가운데 칸에서 끝나게 정리해요'},
  {id:'core10', name:'과녁 한복판', desc:'한가운데 골인으로 서로 다른 방 10곳을 정리해요'},
  {id:'align1', name:'나란한 출발과 도착', desc:'12칸 넘는 방을 출발 칸과 끝 칸이 같은 가로줄이나 세로줄에 오게 정리해요'},
  {id:'align10', name:'줄 맞춤 장인', desc:'나란한 출발과 도착으로 서로 다른 방 10곳을 정리해요'},
  {id:'pair1', name:'짝 양말 길', desc:'12칸 넘는 방을 첫 곧은 마디와 마지막 곧은 마디가 같은 길이(2걸음 이상)가 되게 정리해요'},
  {id:'pair10', name:'짝 맞추기 장인', desc:'짝 양말 길로 서로 다른 방 10곳을 정리해요'},
  {id:'nimble1', name:'잰걸음 길', desc:'12칸 넘는 방을 같은 방향으로 세 걸음 이상 한 번도 안 가고 정리해요'},
  {id:'nimble10', name:'종종걸음 장인', desc:'잰걸음 길로 서로 다른 방 10곳을 정리해요'},
  {id:'wave1', name:'물결 길', desc:'왼쪽·오른쪽을 번갈아 3번 넘게 꺾되 꺾는 사이 2칸 넘게 곧게 걸으며(뱀처럼 넘실) 방을 정리해요'},
  {id:'wave10', name:'파도타기', desc:'물결 길로 서로 다른 방 10개를 정리해요'},
  {id:'palin1', name:'앞뒤 같은 마디', desc:'곧은 마디 길이 일곱 개가 앞으로 읽어도 뒤로 읽어도 같게(예: 1·1·2·3·2·1·1) 걸으며 방을 정리해요'},
  {id:'palin10', name:'거꾸로 읽어도', desc:'앞뒤 같은 마디로 서로 다른 방 10개를 정리해요'},
  {id:'stretch1', name:'늘어나는 마디', desc:'곧은 마디 길이가 세 번 연달아 점점 길어지게(마지막은 3칸 넘게) 걸으며 방을 정리해요'},
  {id:'stretch10', name:'쭉쭉 뻗기', desc:'늘어나는 마디로 서로 다른 방 10개를 정리해요'},
  {id:'waist10', name:'허리 펴고', desc:'곧은 허리로 서로 다른 방 10개를 정리해요'},
  {id:'goal1', name:'곧은 골인', desc:'마지막 세 걸음 넘게 한 방향으로 곧게 달려 들어가며 방을 정리해요'},
  {id:'goal10', name:'화살처럼', desc:'곧은 골인으로 서로 다른 방 10개를 정리해요'},
  {id:'seg10', name:'자로 잰 듯', desc:'고른 마디로 서로 다른 방 10개를 정리해요'},
  {id:'bookend10', name:'처음과 끝이 같은 사람', desc:'수미상관으로 서로 다른 방 10개를 정리해요'},
  {id:'twin10', name:'초침 복사기', desc:'쌍둥이 기록을 누적 10번 남겨요'},
  {id:'accel1', name:'점점 빠르게', desc:'방을 셋으로 나눈 걸음 박자가 갈수록 빨라져, 마지막 3분의 1을 처음보다 훨씬 빠르게 정리해요'},
  {id:'accel15', name:'가속 장인', desc:'점점 빠르게 정리를 누적 15판 해요'},
  {id:'plan15', name:'설계도 장인', desc:'머릿속 설계로 누적 15판 정리해요'},
  {id:'quad10', name:'나침반 같은 발', desc:'사방 고르게로 서로 다른 방 10개를 정리해요'},
  {id:'close1', name:'한 끗 차이', desc:'방을 최고 기록과 똑같은 초에 정리해요'},
  {id:'close15', name:'꾸준한 기록 손', desc:'아슬아슬 기록을 15번 해요'},
  {id:'retrace1', name:'한 걸음 물러서기', desc:'다시 하기·힌트 없이 되돌리기를 3번 넘게 써서 길을 고쳐 정리해요'},
  {id:'retrace15', name:'되짚기 장인', desc:'되짚어 정리를 15번 해요'},
  {id:'fin1', name:'결승선 질주', desc:'천천히 정리하다 마지막 5걸음을 0.3초 안 간격으로 몰아쳐 끝내요'},
  {id:'fin15', name:'뒷심 좋은 청소부', desc:'막판 스퍼트를 15번 해요'},
  {id:'rim10', name:'테두리 장인', desc:'테두리 따라 정리로 서로 다른 방 10곳을 정리해요'},
  {id:'dir10', name:'바람개비 청소부', desc:'사방 첫걸음을 10번 채워요'},
  {id:'bal8', name:'저울처럼', desc:'균형 잡힌 길로 서로 다른 방 8곳을 정리해요'},
  {id:'think1', name:'숨 고르기', desc:'길 중간에 4초 넘게 멈춰 생각한 뒤, 되돌리기 없이 방을 끝까지 정리해요'},
  {id:'think15', name:'생각하는 손', desc:'숨 고르고 정리를 누적 15판 해요'},
  {id:'zig1', name:'구불구불 길', desc:'6번 넘게 연달아 방향을 꺾는 계단 길로 방을 정리해요'},
  {id:'zig12', name:'뱀처럼 청소', desc:'구불구불 길로 서로 다른 방 12곳을 정리해요'},
  {id:'long12', name:'고속도로 청소', desc:'쭉 뻗은 길로 서로 다른 방 12곳을 정리해요'},
  {id:'loop1', name:'제자리 한 바퀴', desc:'길의 마지막 4분의 1에서 출발 칸 바로 옆 칸을 다시 지나며 방을 정리해요'},
  {id:'loop12', name:'빙글빙글 정리', desc:'제자리 한 바퀴로 서로 다른 방 12곳을 정리해요'},
  {id:'seven21', name:'일곱 빛깔 행운', desc:'끝자리 7초 정리를 누적 21번 해요'},
  {id:'calm1', name:'사뿐사뿐', desc:'벽이나 막힌 칸에 한 번도 안 부딪히고 5판 이어 정리해요'},
  {id:'calm25', name:'고양이 걸음', desc:'부딪히지 않고 이어 정리한 판이 한 번에 25판'},
  {id:'climb1', name:'한 계단씩', desc:'점점 큰 방을 4판 이어서 정리해요'},
  {id:'climb10', name:'꼭대기 방까지', desc:'점점 큰 방 4판 잇기를 누적 10번 해내요'},
  {id:'grit15', name:'꺾이지 않는 손', desc:'처음부터 다시를 3번 넘게 누르고 끝낸 방이 누적 15판'},
  {id:'weekN1', name:'한 주 스무 방', desc:'한 주(월~일) 동안 일반 방을 20번 정리해요'},
  {id:'weekN8', name:'여덟 주의 손길', desc:'주간 20방 목표를 서로 다른 8주 채워요'},
  {id:'relearn1', name:'이제 혼자서도', desc:'힌트를 썼던 방을 다음엔 힌트 없이 정리해요'},
  {id:'relearn15', name:'배운 건 내 것', desc:'힌트를 썼던 방 15개를 힌트 없이 다시 정리해요'},
  {id:'solo50', name:'스스로 빛나는 정리', desc:'힌트 없이 일반 방을 50판 잇달아 정리해요'},
  {id:'fbtn10', name:'단정한 하루들', desc:'그날 첫 방을 별 셋으로 끝낸 날이 누적 10일이에요'},
  {id:'habit2', name:'이틀 연속 정리', desc:'이틀 연속으로 일반 방을 하나 이상 정리해요'},
  {id:'habit30', name:'정리가 습관', desc:'30일 연속으로 일반 방을 하나 이상 정리해요'},
  {id:'eye1', name:'첫눈에 반짝', desc:'처음 정리하는 방을 단번에 별 셋으로 끝내요'},
  {id:'eye30', name:'보자마자 정리', desc:'처음 정리하는 방을 별 셋으로 끝낸 게 누적 30번이에요'},
  {id:'seq1', name:'차례차례', desc:'한 세계의 방을 번호 순서대로 4개 이어서 정리해요'},
  {id:'seq10', name:'한 줄로 쭉', desc:'차례차례 정리를 누적 10번 마쳐요'},
  {id:'ubank1', name:'첫 저금', desc:'되돌리기를 남긴 채 방을 정리해 저금통에 넣어요'},
  {id:'ubank200', name:'두둑한 저금통', desc:'아껴 둔 되돌리기가 누적 200번이에요'},
  {id:'s3run20', name:'흠 하나 없는 하루', desc:'방을 별 셋으로 20번 이어서 정리해요'},
  {id:'big1', name:'넓은 방도 척척', desc:'32칸이 넘는 넓은 방을 처음으로 정리해요'},
  {id:'big12', name:'대저택 청소부', desc:'서로 다른 넓은 방(32칸 이상)을 12개 정리해요'},
  {id:'wkend1', name:'느긋한 토요일 청소', desc:'주말(토·일)에 방 3개를 정리해 주말 보너스를 받아요'},
  {id:'wkend4', name:'주말마다 반짝', desc:'주말 보너스를 서로 다른 주말 4번 받아요'},
  {id:'pb1', name:'어제보다 빠르게', desc:'이미 정리한 방에서 내 최고 기록을 1초 이상 줄여요'},
  {id:'pb25', name:'기록 깎는 장인', desc:'방 최고 기록을 누적 25번 줄여요'},
  {id:'tour1', name:'하루 여행', desc:'하루에 서로 다른 방 세계 3곳에서 방을 정리해요'},
  {id:'tour7', name:'집 안 여행가', desc:'하루 여행을 7일 채워요'},
  {id:'dayGoal1', name:'오늘의 5분', desc:'하루에 방 정리 시간 5분을 채워요'},
  {id:'dayGoal10', name:'5분의 습관', desc:'정리 시간 5분을 채운 날이 10일이 돼요'},
  {id:'todAll', name:'하루 네 때', desc:'아침·낮·저녁·밤에 각각 한 번 이상 방을 정리해요'},
  {id:'tod40', name:'언제든 깔끔하게', desc:'아침·낮·저녁·밤마다 방을 10번 이상씩 정리해요'},
  {id:'pure1', name:'단숨에 한 획', desc:'되돌리기·힌트·다시하기 없이 방 정리하기'},
  {id:'pure20', name:'흔들림 없는 손', desc:'서로 다른 방 20개를 한 획 정리하기'},
  {id:'pureDark', name:'어둠 속 한 획', desc:'불 끄고 청소에서 한 번도 안 무르고 정리하기'},
  {id:'straight1', name:'반듯한 붓질', desc:'곧은 길 목표만큼만 꺾어서 방 정리하기'},
  {id:'straight15', name:'자로 잰 듯', desc:'서로 다른 방 15개에서 곧은 길 배지 받기'},
  {id:'straighter', name:'지름길 발견', desc:'정답 길보다 덜 꺾어서 방 정리하기'},
  {id:'master1', name:'완벽한 정리', desc:'한 방에서 별 셋·번개·곧은 길·불 끄고 배지를 모두 모으기'},
  {id:'master5', name:'청소의 왕', desc:'완벽 정리한 방 5개 만들기'},
  {id:'cal7', name:'한 주 내내 반짝', desc:'청소 달력에서 한 달에 7일 청소하기'},
  {id:'cal20', name:'부지런한 한 달', desc:'청소 달력에서 한 달에 20일 청소하기'},
  {id:'calDays30', name:'서른 날의 먼지떨이', desc:'청소한 날을 모두 합쳐 30일 채우기'},
  {id:'album1', name:'도감 첫 메달', desc:'물건 도감에서 첫 메달 받기'},
  {id:'albumGold', name:'금빛 물건', desc:'물건 하나를 500개 정리해 금메달 받기'},
  {id:'albumSilver', name:'은빛 도감', desc:'물건 여덟 가지 모두 은메달 받기'},
  {id:'dust1', name:'먼지 털이', desc:'먼지 다시 쌓인 방을 힌트 없이 다시 정리하기'},
  {id:'dustAll', name:'오늘 먼지 끝', desc:'하루에 먼지 쌓인 방 셋을 모두 털기'},
  {id:'dust30', name:'부지런한 손', desc:'먼지 다시 쌓인 방 30개 털기'},
  {id:'diary10', name:'추억 넘겨 보기', desc:'청소 일기에서 서로 다른 방 10개의 붓길 다시 보기'},
  {id:'rev15', name:'거울 속 청소부', desc:'서로 다른 방 15개를 거꾸로 청소하기'},
  {id:'pathPic', name:'내 붓길 액자', desc:'다 푼 방의 붓길을 그림으로 저장하기'},
  {id:'first', name:'첫 정리', desc:'퍼즐 하나 풀기'},
  {id:'perfect5', name:'깔끔쟁이', desc:'되돌리기 없이 별 3개 5번'},
  {id:'fast', name:'번개 정리', desc:'퍼즐을 20초 안에 풀기 (2-1 이후)'},
  {id:'w0', name:'원룸 졸업', desc:'원룸 12개 모두 풀기'},
  {id:'w1', name:'부엌 정리왕', desc:'부엌 12개 모두 풀기'},
  {id:'w2', name:'작업실 마스터', desc:'작업실 12개 모두 풀기'},
  {id:'w3', name:'다락방 탐험가', desc:'다락방 12개 모두 풀기'},
  {id:'stars100', name:'별 백 개', desc:'별 100개 모으기'},
  {id:'daily3', name:'꾸준한 정리', desc:'오늘의 퍼즐 3일 연속'},
  {id:'w4', name:'온 집 정리 끝', desc:'온 집 12개 모두 풀기'},
  {id:'w5', name:'세탁실 정리 끝', desc:'세탁실 12개 모두 풀기'},
  {id:'w6', name:'놀이방 정리 끝', desc:'놀이방 12개 모두 풀기'},
  {id:'turn50', name:'빙글빙글', desc:'회전판 50번 타기'},
  {id:'w7', name:'현관 정리 끝', desc:'현관 12개 모두 풀기'},
  {id:'skin', name:'새 옷 입기', desc:'로봇 꾸미기를 처음 바꾸기'},
  {id:'streak5', name:'깔끔한 손길', desc:'별 셋으로 5판을 이어서 풀기'},
  {id:'streak15', name:'청소의 달인', desc:'별 셋으로 15판을 이어서 풀기'},
  {id:'trail', name:'반짝이는 발자국', desc:'청소 자국을 새 것으로 바꿔 보기'},
  {id:'reqSkin', name:'도전 로봇', desc:'배지를 모아 도전 로봇 하나 열기'},
  {id:'reqSkinWear', name:'자랑스러운 옷', desc:'도전 로봇을 입혀 보기'},
  {id:'lucky1', name:'오늘의 행운', desc:'오늘의 행운 물건을 하루에 12개 치우기'},
  {id:'revisit5', name:'다시 찾은 방', desc:'정리한 지 이틀 넘은 방을 다시 정리하기를 5번 해요'},
  {id:'revisit14', name:'오랜만이야', desc:'2주 넘게 안 들른 방을 다시 정리해요'},
  {id:'match5', name:'한 줄로 쭉', desc:'한 붓 안에서 같은 물건 5개를 잇달아 주워요'},
  {id:'match20', name:'줄줄이 장인', desc:'줄줄이 정리(같은 물건 3개 잇달아)를 누적 20번 해요'},
  {id:'rank3', name:'정리 장인', desc:'청소부 등급 "정리 장인"(방 60개)에 올라요'},
  {id:'rank5', name:'전설의 청소부', desc:'청소부 등급 "전설의 청소부"(방 160개)에 올라요'},
  {id:'combo5', name:'손이 멈추지 않아', desc:'방을 90초 안에 이어서 5번 연속 정리하기'},
  {id:'combo10', name:'청소 폭주', desc:'방을 90초 안에 이어서 10번 연속 정리하기'},
  {id:'lucky7', name:'네잎클로버 수집가', desc:'오늘의 행운 물건을 서로 다른 7일 동안 채우기'},
  {id:'reqTrail', name:'도전 청소 자국', desc:'배지를 모아 도전 청소 자국 하나 열기'},
  {id:'reqTrailWear', name:'반짝이는 자랑', desc:'도전 청소 자국으로 바꿔 보기'},
  {id:'skinAll', name:'옷장 가득', desc:'로봇 꾸미기 일곱 가지를 모두 입어 보기'},
  {id:'gate50', name:'문턱 넘기', desc:'문턱 50번 넘기'},
  {id:'all', name:'완벽한 집', desc:'모든 퍼즐 별 3개'},
  {id:'ta5', name:'바쁜 손', desc:'타임어택에서 5개 풀기'},
  {id:'ta10', name:'정리 기계', desc:'타임어택에서 10개 풀기'},
  {id:'ta15', name:'정리의 신', desc:'타임어택에서 15개 풀기'},
  {id:'mara10', name:'지치지 않는 손', desc:'청소 마라톤에서 10방 정리하기'},
  {id:'mara25', name:'끝없는 정리', desc:'청소 마라톤에서 25방 정리하기'},
  {id:'taplay10', name:'연습 벌레', desc:'타임어택 10판'},
  {id:'daily7', name:'일주일 개근', desc:'오늘의 퍼즐 7일 연속'},
  {id:'hintless', name:'혼자서도 잘해요', desc:'힌트 없이 한 방 전부 풀기'},
  {id:'steps5k', name:'오천 걸음', desc:'누적 5000칸 지나기'},
  {id:'perfect30', name:'완벽주의자', desc:'별 3개 30번'},
  {id:'nobump', name:'부딪힘 없이', desc:'작업실(3번째 방) 이후 퍼즐을 한 번도 막히지 않고 풀기'},
  {id:'solved100', name:'백 번 정리', desc:'퍼즐 100번 풀기'},
  {id:'daily30', name:'한 달 개근', desc:'오늘의 퍼즐 30일 연속'},
  {id:'maker', name:'방 설계사', desc:'정리 공방에서 직접 만든 방을 확인하고 풀어요'},
  {id:'guest', name:'손님 방 정리', desc:'친구가 공유한 방을 풀어요'},
  {id:'catDay', name:'고양이 손님 맞이', desc:'하루에 공방 고양이의 손님 방 3개를 모두 정리해요'},
  {id:'gallery5', name:'작은 전시회', desc:'풀 수 있는 내 방을 갤러리에 5개 모아요'},
  {id:'ghost5', name:'어제의 나를 넘어', desc:'최고 기록 유령을 앞질러 방을 정리하기 5번'},
  {id:'stamp10', name:'도장 수집가', desc:'순서 도장 1·2·3을 차례대로 찍고 방을 정리하기 10번'}
];
function grant(id){ if(save.ach[id]) return; save.ach[id] = Date.now(); save.hints++; unlockedNow.push(`업적: ${ACH.find(a => a.id === id).name} (힌트 +1)`); }
function checkAch(secs, stars){
  grant('first');
  if(save.stats.perfect >= 5) grant('perfect5');
  if(!cur.daily && cur.wi >= 1 && secs < 20) grant('fast');
  WORLDS.forEach((w, i) => { if(w.levels.every((_, j) => save.stars[i + '-' + j])) grant('w' + i); });
  if(totalStars() >= 100) grant('stars100');
  if(save.streak >= 3) grant('daily3'); if(save.streak >= 7) grant('daily7');
  if(!cur.daily && cur.wi >= 2 && !bumpN) grant('nobump'); if(save.stats.solved >= 100) grant('solved100'); if(save.streak >= 30) grant('daily30');
  if(save.stats.steps >= 5000) grant('steps5k'); if(save.stats.perfect >= 30) grant('perfect30');
  if(!cur.daily && !cur.ta){ const ws = cur.wi; if(WORLDS[ws].levels.every((_, j) => save.stars[ws + '-' + j]) && !save.hintWorld?.[ws]) grant('hintless'); }
  if(totalStars() >= WORLDS.reduce((s, w) => s + w.levels.length * 3, 0)) grant('all');
}

/* ───────── 입력 ───────── */
let dragging = false;
function cellAt(px, py){
  const cx = Math.floor((px - ox) / cell), cy = Math.floor((py - oy) / cell);
  if(cx < 0 || cy < 0 || cx >= L.w || cy >= L.h) return null;
  // 칸 가장자리 근처는 무시해서 대각선 실수를 줄여요
  const fx = (px - ox) / cell - cx, fy = (py - oy) / cell - cy;
  if(fx < .12 || fx > .88 || fy < .12 || fy > .88) return null;
  return cx + ',' + cy;
}
cv.addEventListener('pointerdown', e => {
  if(state !== 'play') return;
  audio(); if(actx && actx.state === 'suspended') actx.resume();
  const k = cellAt(e.clientX, e.clientY); if(!k) return;
  // 머리 칸이나 경로 위를 누르면 거기까지 되돌리고 이어 그려요
  const idx = path.lastIndexOf(k);
  if(idx >= 0 && idx < path.length - 1){ while(path.length - 1 > idx) undo(); }
  else if(idx < 0) tryMove(k);
  dragging = true; try{ cv.setPointerCapture(e.pointerId); }catch(_){}
  $('tip').hidden = true;
});
cv.addEventListener('pointermove', e => {
  if(!dragging || state !== 'play') return;
  const k = cellAt(e.clientX, e.clientY);
  if(k && k !== headCell()){
    // 빠르게 끌어서 칸을 건너뛰면 가는 길을 채워요
    const [hx, hy] = parse(headCell()), [nx, ny] = parse(k);
    if(Math.abs(hx - nx) + Math.abs(hy - ny) === 1) tryMove(k);
    else if(hx === nx || hy === ny){ const dx = Math.sign(nx - hx), dy = Math.sign(ny - hy); let x = hx, y = hy; while(x !== nx || y !== ny){ x += dx; y += dy; if(!tryMove(x + ',' + y)) break; } }
  }
});
const endDrag = () => { dragging = false; };
cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
addEventListener('keydown', e => {
  if(state === 'play'){
    const d = {ArrowUp:[0, -1], KeyW:[0, -1], ArrowDown:[0, 1], KeyS:[0, 1], ArrowLeft:[-1, 0], KeyA:[-1, 0], ArrowRight:[1, 0], KeyD:[1, 0]}[e.code];
    if(d){ e.preventDefault(); const [hx, hy] = parse(headCell()); tryMove((hx + d[0]) + ',' + (hy + d[1])); }
    if(e.code === 'KeyZ' || e.code === 'Backspace') undo();
    if(e.code === 'KeyR') $('restartBtn').click();
    if(e.code === 'KeyH') hint();
  } else if(state === 'clear' && (e.code === 'Enter' || e.code === 'Space')) $('nextBtn').hidden ? $('toLevelsBtn').click() : $('nextBtn').click();
});
$('undoBtn').onclick = () => undo();
$('restartBtn').onclick = () => { if(state !== 'play' || path.length <= 1) return; if(ta && ta.mara && maraLoseHeart('처음부터 다시')) return; while(path.length > 1) undo(true); restarts++; undos = 0; rewinding = false; sfx('ui'); updateHud(); };
$('hintBtn').onclick = () => hint();
$('backBtn').onclick = () => { if(cur && cur.ta){ endTA(); return; } if(cur && cur.custom && cur.custom.weekly){ state = 'menu'; setHud(false); showOnly('scrWorlds'); return; } if(cur && cur.custom && cur.custom.rev){ state = 'menu'; setHud(false); openLevels(cur.wi); return; } if(cur && cur.custom){ state = 'menu'; setHud(false); cur.custom.gal ? openGallery() : openMaker(); return; } state = 'menu'; setHud(false); cur && !cur.daily ? openLevels(cur.wi) : showOnly('scrTitle'); };

/* ───────── 그리기 ───────── */
/* 구운 그림 (3D로 만들어 위에서 찍은 물건, art/atlas.webp) */
const ART = {img:null, map:null, ok:false};
(() => { const im = new Image(); im.src = 'art/atlas.webp'; fetch('art/art.json').then(r => r.json()).then(j => { ART.map = j; const done = () => { ART.img = im; ART.ok = true; }; im.complete && im.naturalWidth ? done() : (im.onload = done); }).catch(() => {}); })();
function spr(name, x, y, u){ const m = ART.map && ART.map[name]; if(!m) return false; const [sx, sy, w, h, gx, gy, ppu] = m, k = u / ppu; ctx.drawImage(ART.img, sx, sy, w, h, x - gx * k, y - gy * k, w * k, h * k); return true; }
function shadeC(hex, p){ const n = parseInt(hex.slice(1, 7), 16); const f = v => Math.max(0, Math.min(255, Math.round(v + (p > 0 ? (255 - v) * p : v * p)))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; }
function roundRect(x, y, w, h, r){ ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function drawItem(type, x, y, s, rot){
  if(ART.ok && spr('item_' + type, x + Math.sin(rot || 0) * s * .02, y + s * .2, s * 1.75)) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s / 24, s / 24);
  ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  switch(type){
    case 'book': ctx.fillStyle = '#5B8DEF'; roundRect(-8, -10, 16, 20, 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-5, -6, 10, 2); ctx.fillRect(-5, -2, 7, 2); ctx.fillStyle = '#3A6BD1'; ctx.fillRect(-8, -10, 3, 20); break;
    case 'sock': ctx.fillStyle = '#FF7A9A'; ctx.beginPath(); ctx.moveTo(-4, -11); ctx.lineTo(4, -11); ctx.lineTo(4, 3); ctx.quadraticCurveTo(4, 10, -3, 10); ctx.lineTo(-9, 10); ctx.quadraticCurveTo(-11, 5, -4, 3); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-4, -11, 8, 4); break;
    case 'cup': ctx.fillStyle = '#FFB547'; roundRect(-8, -8, 13, 16, 3); ctx.fill(); ctx.strokeStyle = '#FFB547'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(6, 0, 4, -Math.PI / 2, Math.PI / 2); ctx.stroke(); ctx.fillStyle = '#8A5A2B'; ctx.fillRect(-6, -7, 9, 3); break;
    case 'plant': ctx.fillStyle = '#C97B4A'; ctx.beginPath(); ctx.moveTo(-7, 2); ctx.lineTo(7, 2); ctx.lineTo(5, 11); ctx.lineTo(-5, 11); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#34C759'; ctx.beginPath(); ctx.ellipse(-4, -4, 4, 7, -.5, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(4, -5, 4, 7, .5, 0, TAU); ctx.fill(); break;
    case 'ball': ctx.fillStyle = '#FF5A4E'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 10, -.6, .6); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI - .6, Math.PI + .6); ctx.stroke(); break;
    case 'paper': ctx.fillStyle = '#E9EAEE'; ctx.beginPath(); ctx.moveTo(-8, -9); ctx.lineTo(3, -10); ctx.lineTo(9, -3); ctx.lineTo(7, 10); ctx.lineTo(-9, 8); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#C9CBD2'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-5, -3); ctx.lineTo(4, -4); ctx.moveTo(-5, 2); ctx.lineTo(5, 1); ctx.stroke(); break;
    case 'shirt': ctx.fillStyle = '#7FD0B5'; ctx.beginPath(); ctx.moveTo(-4, -10); ctx.lineTo(-11, -6); ctx.lineTo(-8, 0); ctx.lineTo(-6, -1); ctx.lineTo(-6, 10); ctx.lineTo(6, 10); ctx.lineTo(6, -1); ctx.lineTo(8, 0); ctx.lineTo(11, -6); ctx.lineTo(4, -10); ctx.quadraticCurveTo(0, -6, -4, -10); ctx.fill(); break;
    case 'toy': ctx.fillStyle = '#B98CFF'; roundRect(-9, -9, 18, 18, 4); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('A', 0, 1); break;
  }
  ctx.restore();
}
function drawBoard(dt){
  const w = cur.daily ? WORLDS[3] : cur.ta ? WORLDS[taWorld()] : WORLDS[cur.wi];
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#F2F2F7'; ctx.fillRect(0, 0, W, H);
  // 부드러운 방 배경
  const g = ctx.createRadialGradient(W / 2, H * .45, 10, W / 2, H * .45, Math.max(W, H) * .7);
  g.addColorStop(0, w.tint); g.addColorStop(1, '#F2F2F7'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  drawRoomBack(w, performance.now() / 1000);
  const sk = shakeT > 0 ? Math.sin(shakeT * 60) * 5 * shakeT * 4 : 0; shakeT = Math.max(0, shakeT - dt);
  ctx.translate(sk, 0);
  const now = performance.now() / 1000;
  // 처음 두 판: 정답을 따라가는 동안 다음 두 칸을 살짝 보여 줘요
  if(state === 'play' && cur && !cur.daily && !cur.ta && cur.wi === 0 && cur.li < 2){ const sol = L.solution; let ok = path.length <= sol.length; for(let i = 0; ok && i < path.length; i++) if(path[i] !== sol[i]) ok = false; hintPath = ok ? sol.slice(path.length, path.length + 2) : null; }
  // 가구 칸 (못 지나가요)
  for(const bk of (L.blocks || [])){ const [bx2, by2] = parse(bk), x = ox + bx2 * cell, y = oy + by2 * cell, pad = Math.max(2, cell * .045);
    ctx.fillStyle = 'rgba(30,30,60,.10)'; roundRect(x + 2, y + cell * .16, cell - 4, cell - 4, cell * .2); ctx.fill();
    ctx.fillStyle = shadeC(w.wall, -.25); roundRect(x + pad, y + pad + cell * .06, cell - pad * 2, cell - pad * 2, cell * .18); ctx.fill();
    const tg = ctx.createLinearGradient(x, y, x, y + cell); tg.addColorStop(0, shadeC(w.wall, .1)); tg.addColorStop(1, shadeC(w.wall, -.08)); ctx.fillStyle = tg; roundRect(x + pad, y + pad - cell * .06, cell - pad * 2, cell - pad * 2, cell * .18); ctx.fill();
    ctx.save(); roundRect(x + pad, y + pad - cell * .06, cell - pad * 2, cell - pad * 2, cell * .18); ctx.clip(); ctx.strokeStyle = 'rgba(30,30,50,.13)'; ctx.lineWidth = cell * .07;
    for(let d = -cell; d < cell * 2; d += cell * .22){ ctx.beginPath(); ctx.moveTo(x + d, y); ctx.lineTo(x + d - cell, y + cell); ctx.stroke(); } ctx.restore();
    ctx.strokeStyle = 'rgba(30,30,50,.35)'; ctx.lineWidth = Math.max(2, cell * .06); ctx.lineCap = 'round'; const m = cell * .34, cy2 = y + cell * .44;
    ctx.beginPath(); ctx.moveTo(x + m, cy2 - cell * .16); ctx.lineTo(x + cell - m, cy2 + cell * .16); ctx.moveTo(x + cell - m, cy2 - cell * .16); ctx.lineTo(x + m, cy2 + cell * .16); ctx.stroke(); }
  // 판 아래 그림자와 두께 (입체 타일)
  const th = Math.max(3, cell * .09);
  ctx.fillStyle = 'rgba(30,30,60,.07)';
  for(const c of L.cells.values()) roundRect(ox + c.x * cell + 1, oy + c.y * cell + th + 4, cell - 2, cell - 2, cell * .2), ctx.fill();
  for(const [k, c] of L.cells){ const pad = Math.max(2, cell * .045), done = (visits.get(k) || 0) >= c.cap; ctx.fillStyle = done ? '#D6E6FB' : shadeC(w.floor, -.16); roundRect(ox + c.x * cell + pad, oy + c.y * cell + pad + th, cell - pad * 2, cell - pad * 2, cell * .2); ctx.fill(); }
  // 칸
  for(const [k, c] of L.cells){
    const x = ox + c.x * cell, y = oy + c.y * cell, v = visits.get(k) || 0, done = v >= c.cap;
    const pad = Math.max(2, cell * .045);
    { const tg = ctx.createLinearGradient(x, y, x + cell, y + cell); if(done){ tg.addColorStop(0, '#FFFFFF'); tg.addColorStop(1, '#EEF5FF'); } else { tg.addColorStop(0, shadeC(w.floor, .5)); tg.addColorStop(1, w.floor); } ctx.fillStyle = tg; }
    roundRect(x + pad, y + pad, cell - pad * 2, cell - pad * 2, cell * .2); ctx.fill();
    ctx.strokeStyle = done ? 'rgba(0,122,255,.22)' : 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.5; ctx.stroke();
    if(!done){ ctx.fillStyle = 'rgba(30,30,60,.05)'; ctx.beginPath(); ctx.ellipse(x + cell * .5, y + cell * .72, cell * .26, cell * .08, 0, 0, TAU); ctx.fill(); }
    else { const sp = (Math.sin(now * 2 + c.x * 1.7 + c.y) + 1) / 2; ctx.fillStyle = `rgba(255,255,255,${.5 + sp * .5})`; ctx.beginPath(); ctx.ellipse(x + cell * .3, y + cell * .26, cell * .12, cell * .04, -.6, 0, TAU); ctx.fill(); }
    if(c.cap === 2){ // 깔개
      ctx.fillStyle = v >= 2 ? 'rgba(255,184,0,.12)' : 'rgba(255,184,0,.28)';
      roundRect(x + cell * .14, y + cell * .14, cell * .72, cell * .72, cell * .14); ctx.fill();
      if(save.set.cb){ ctx.strokeStyle = 'rgba(154,88,0,.4)'; ctx.setLineDash([4, 3]); ctx.stroke(); ctx.setLineDash([]); }
      for(let i = 0; i < 2 - v; i++){ ctx.fillStyle = '#E39A00'; ctx.beginPath(); ctx.arc(x + cell * (.78 - i * .12), y + cell * .22, cell * .045, 0, TAU); ctx.fill(); }
    }
    if(c.portal !== undefined){
      const col = PORTCOL[c.portal % 3];
      ctx.fillStyle = v ? col + '33' : col + '55'; roundRect(x + cell * .2, y + cell * .12, cell * .6, cell * .76, cell * .1); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + cell * .5, y + cell * .14); ctx.lineTo(x + cell * .5, y + cell * .86); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + cell * .44, y + cell * .5, cell * .035, 0, TAU); ctx.arc(x + cell * .56, y + cell * .5, cell * .035, 0, TAU); ctx.fill();
      if(save.set.cb){ ctx.fillStyle = '#171719'; ctx.font = `700 ${cell * .18}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(String(c.portal + 1), x + cell * .5, y + cell * .32); }
    }
    if(c.door !== undefined){
      const col = KEYCOL[c.door % 3], open = keysHeld.has(c.door);
      ctx.fillStyle = open ? col + '22' : col; roundRect(x + cell * .18, y + cell * .18, cell * .64, cell * .64, cell * .12); ctx.fill();
      if(!open){ ctx.fillStyle = '#fff'; roundRect(x + cell * .38, y + cell * .46, cell * .24, cell * .2, 3); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x + cell * .5, y + cell * .46, cell * .08, Math.PI, 0); ctx.stroke(); }
      else { ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.setLineDash([4, 3]); roundRect(x + cell * .18, y + cell * .18, cell * .64, cell * .64, cell * .12); ctx.stroke(); ctx.setLineDash([]); }
    }
    if(c.key !== undefined && !keysHeld.has(c.key)){
      const col = KEYCOL[c.key % 3], bob = Math.sin(now * 3) * cell * .03;
      ctx.save(); ctx.translate(x + cell * .5, y + cell * .5 + bob); ctx.rotate(-.6);
      ctx.strokeStyle = col; ctx.lineWidth = cell * .07; ctx.beginPath(); ctx.arc(-cell * .1, 0, cell * .1, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(cell * .24, 0); ctx.moveTo(cell * .18, 0); ctx.lineTo(cell * .18, cell * .08); ctx.stroke();
      ctx.restore();
    }
    if(c.belt !== undefined){ // 컨베이어: 회색 띠 위로 화살표가 흘러가요
      const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][c.belt], cx = x + cell * .5, cy = y + cell * .5;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.atan2(dy, dx));
      ctx.fillStyle = done ? 'rgba(120,130,150,.25)' : '#8E96A8'; roundRect(-cell * .4, -cell * .3, cell * .8, cell * .6, cell * .12); ctx.fill();
      ctx.fillStyle = done ? 'rgba(255,255,255,.4)' : '#AEB5C4'; ctx.fillRect(-cell * .4, -cell * .3, cell * .8, cell * .06); ctx.fillRect(-cell * .4, cell * .24, cell * .8, cell * .06);
      ctx.beginPath(); ctx.rect(-cell * .38, -cell * .24, cell * .76, cell * .48); ctx.clip();
      const off = done ? 0 : (now * cell * .5) % (cell * .3);
      ctx.strokeStyle = done ? 'rgba(255,255,255,.6)' : '#FFFFFF'; ctx.lineWidth = Math.max(2, cell * .07); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for(let d = -cell * .6; d < cell * .6; d += cell * .3){ const ax = d + off; ctx.globalAlpha = done ? .5 : .55 + .45 * (1 - Math.abs(ax) / (cell * .5)); ctx.beginPath(); ctx.moveTo(ax - cell * .07, -cell * .13); ctx.lineTo(ax + cell * .06, 0); ctx.lineTo(ax - cell * .07, cell * .13); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.restore();
      if(save.set.cb){ ctx.fillStyle = '#171719'; ctx.font = `700 ${cell * .16}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('→↓←↑'[[0, 2, 1, 3][c.belt]] || '', x + cell * .82, y + cell * .24); }
    }
    if(c.turn){ // 회전판: 둥근 장난감 판이 천천히 돌고, 꺾이는 화살표가 있어요
      const cx = x + cell * .5, cy = y + cell * .5, col = c.turn > 0 ? '#FF9500' : '#34C759', r = cell * .36;
      ctx.save(); ctx.translate(cx, cy);
      ctx.fillStyle = done ? 'rgba(200,200,210,.25)' : col + '33'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
      ctx.rotate(done ? 0 : now * 1.2 * c.turn);
      ctx.strokeStyle = done ? 'rgba(160,160,170,.5)' : col; ctx.lineWidth = Math.max(2, cell * .05); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
      for(let i = 0; i < 4; i++){ ctx.rotate(TAU / 4); ctx.fillStyle = done ? 'rgba(160,160,170,.35)' : col; ctx.beginPath(); ctx.arc(r * .78, 0, cell * .035, 0, TAU); ctx.fill(); }
      ctx.restore();
      // 꺾이는 화살표(돌지 않아요)
      ctx.save(); ctx.translate(cx, cy); if(c.turn < 0) ctx.scale(-1, 1);
      ctx.strokeStyle = done ? 'rgba(255,255,255,.7)' : '#fff'; ctx.lineWidth = Math.max(2.5, cell * .075); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(-cell * .16, cell * .14); ctx.lineTo(-cell * .16, -cell * .02); ctx.quadraticCurveTo(-cell * .16, -cell * .14, -cell * .02, -cell * .14); ctx.lineTo(cell * .14, -cell * .14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cell * .06, -cell * .22); ctx.lineTo(cell * .15, -cell * .14); ctx.lineTo(cell * .06, -cell * .06); ctx.stroke();
      ctx.restore();
      if(save.set.cb){ ctx.fillStyle = '#171719'; ctx.font = `700 ${cell * .16}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(c.turn > 0 ? 'R' : 'L', x + cell * .82, y + cell * .24); }
    }
    if(c.gate !== undefined){ // 문턱: 남색 매트 + 들어가는 쪽 화살표 두 개
      const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][c.gate], cx = x + cell * .5, cy = y + cell * .5, col = done ? '#9AA6D8' : '#5856D6';
      ctx.fillStyle = done ? 'rgba(88,86,214,.12)' : 'rgba(88,86,214,.2)'; roundRect(x + cell * .12, y + cell * .12, cell * .76, cell * .76, cell * .14); ctx.fill();
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.atan2(dy, dx));
      ctx.fillStyle = col; ctx.fillRect(cell * .22, -cell * .3, cell * .07, cell * .6);
      const sh = done ? 0 : ((now * 1.4) % 1) * cell * .08;
      ctx.strokeStyle = col; ctx.lineWidth = cell * .075; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for(const o of [-.2, .02]){ ctx.globalAlpha = o < 0 ? .55 : 1; ctx.beginPath(); ctx.moveTo(cell * o - cell * .07 + sh, -cell * .14); ctx.lineTo(cell * o + cell * .07 + sh, 0); ctx.lineTo(cell * o - cell * .07 + sh, cell * .14); ctx.stroke(); }
      ctx.restore(); ctx.globalAlpha = 1;
      if(save.set.cb){ ctx.fillStyle = '#171719'; ctx.font = `700 ${cell * .16}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('→←↓↑'[c.gate], x + cell * .82, y + cell * .26); }
    }
    if(c.wax){ // 왁스: 하늘색 윤기와 반짝임
      const sh = (Math.sin(now * 1.6 + c.x + c.y) + 1) / 2;
      const gg = ctx.createLinearGradient(x, y, x + cell, y + cell); gg.addColorStop(0, done ? 'rgba(140,210,240,.12)' : 'rgba(120,205,240,.38)'); gg.addColorStop(.5 + sh * .2, 'rgba(255,255,255,.75)'); gg.addColorStop(1, done ? 'rgba(140,210,240,.12)' : 'rgba(90,190,235,.42)');
      ctx.fillStyle = gg; roundRect(x + cell * .1, y + cell * .1, cell * .8, cell * .8, cell * .16); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = Math.max(1.5, cell * .035); ctx.lineCap = 'round';
      for(let i = 0; i < 3; i++){ const o = cell * (.22 + i * .2); ctx.beginPath(); ctx.moveTo(x + o, y + cell * .78); ctx.lineTo(x + o + cell * .16, y + cell * .62); ctx.stroke(); }
      const sp = (now * .8 + c.x * .3) % 1; ctx.fillStyle = `rgba(255,255,255,${1 - sp})`; const sx = x + cell * (.3 + .4 * ((c.x * 7 + c.y * 3) % 5) / 5), sy = y + cell * .32, r = cell * (.04 + sp * .05);
      ctx.beginPath(); ctx.moveTo(sx, sy - r * 2); ctx.lineTo(sx + r * .5, sy - r * .5); ctx.lineTo(sx + r * 2, sy); ctx.lineTo(sx + r * .5, sy + r * .5); ctx.lineTo(sx, sy + r * 2); ctx.lineTo(sx - r * .5, sy + r * .5); ctx.lineTo(sx - r * 2, sy); ctx.lineTo(sx - r * .5, sy - r * .5); ctx.closePath(); ctx.fill();
      if(save.set.cb){ ctx.fillStyle = '#171719'; ctx.font = `700 ${cell * .16}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('W', x + cell * .82, y + cell * .24); }
    }
    // 충전기 (끝 칸)
    if(L.end === k){ const cx = x + cell * .5, cy = y + cell * .5, pu = (Math.sin(now * 3) + 1) / 2, ready = stepsDone() + 1 >= totalNeeded();
      ctx.fillStyle = ready ? `rgba(52,199,89,${.18 + pu * .2})` : 'rgba(0,122,255,.12)'; ctx.beginPath(); ctx.arc(cx, cy, cell * (.34 + pu * .04), 0, TAU); ctx.fill();
      ctx.strokeStyle = ready ? '#34C759' : '#007AFF'; ctx.lineWidth = Math.max(2, cell * .05); ctx.beginPath(); ctx.arc(cx, cy, cell * .27, 0, TAU); ctx.stroke();
      ctx.fillStyle = ready ? '#34C759' : '#007AFF'; ctx.beginPath(); const z = cell * .16; ctx.moveTo(cx + z * .2, cy - z); ctx.lineTo(cx - z * .55, cy + z * .1); ctx.lineTo(cx - z * .05, cy + z * .1); ctx.lineTo(cx - z * .2, cy + z); ctx.lineTo(cx + z * .55, cy - z * .1); ctx.lineTo(cx + z * .05, cy - z * .1); ctx.closePath(); ctx.fill(); }
    // 물건 (아직 정리 안 된 것만)
    else if(!done && c.portal === undefined && c.door === undefined && c.key === undefined && c.belt === undefined && !c.wax && !c.turn && c.gate === undefined) drawItem(c.item, x + cell * .5, y + cell * .52, cell * .5, c.rot);
  }
  // 힌트
  if(hintPath) hintPath.forEach((k, i) => { const [cx, cy] = parse(k); ctx.strokeStyle = `rgba(255,184,0,${.9 - i * .18})`; ctx.lineWidth = 3; roundRect(ox + cx * cell + cell * .1, oy + cy * cell + cell * .1, cell * .8, cell * .8, cell * .18); ctx.stroke(); });
  // 경로
  const pts = path.map(k => { const [cx, cy] = parse(k); return [ox + (cx + .5) * cell, oy + (cy + .5) * cell]; });
  const lw = cell * .28;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const glow = state === 'win' ? .5 + Math.sin(now * 8) * .3 : 0;
  ctx.save(); ctx.translate(0, cell * .06); ctx.strokeStyle = 'rgba(0,40,110,.16)'; ctx.lineWidth = lw + 2; strokePath(pts); ctx.restore();
  const TR = curTrail();
  ctx.strokeStyle = `rgba(${TR.g},${.16 + glow * .2})`; ctx.lineWidth = lw + 10;
  strokePath(pts); ctx.strokeStyle = TR.c; ctx.lineWidth = lw; strokePath(pts);
  if(TR.rainbow) for(let i = 1; i < pts.length; i++){ ctx.strokeStyle = `hsl(${(i * 28 + now * 90) % 360},85%,58%)`; ctx.beginPath(); ctx.moveTo(pts[i - 1][0], pts[i - 1][1]); ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = lw * .3; strokePath(pts);
  if(pts.length > 1){ ctx.save(); ctx.setLineDash([cell * .12, cell * .5]); ctx.lineDashOffset = -now * cell * 1.6; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = lw * .22; strokePath(pts); ctx.restore(); }
  // 순서 도장: 아직이면 번호 도장, 찍으면 금빛(순서 맞음)·회색(엇갈림) 도장 자국
  if(stamps){ const st = stampState(), seenOrd = stamps.map(k => path.indexOf(k)); ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    stamps.forEach((k, i) => { const [sx2, sy2] = parse(k), X = ox + (sx2 + .78) * cell, Y = oy + (sy2 + .24) * cell, R = cell * .15, hit = seenOrd[i] >= 0;
      const ok = hit && !st.broken, bob = hit ? 0 : Math.sin(now * 3 + i) * cell * .02;
      ctx.fillStyle = 'rgba(30,30,60,.15)'; ctx.beginPath(); ctx.arc(X + 1, Y + 2 + bob, R, 0, TAU); ctx.fill();
      ctx.fillStyle = hit ? (ok ? '#FFB800' : '#AEB4C2') : '#fff'; ctx.beginPath(); ctx.arc(X, Y + bob, R, 0, TAU); ctx.fill();
      ctx.strokeStyle = hit ? (ok ? '#C98500' : '#8A90A0') : '#FF5A7A'; ctx.lineWidth = Math.max(1.5, cell * .03); ctx.setLineDash(hit ? [] : [cell * .04, cell * .025]); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = hit ? '#fff' : '#FF3B63'; ctx.font = `800 ${cell * .17}px Pretendard Variable, sans-serif`; ctx.fillText(hit ? (ok ? '✓' : '×') : String(i + 1), X, Y + bob + cell * .01); });
    if(st.n === 3 && !st.broken){ const g2 = (Math.sin(now * 4) + 1) / 2; for(const k of stamps){ const [a, b] = parse(k); star4(ox + (a + .78) * cell + cell * .14, oy + (b + .24) * cell - cell * .12, cell * (.06 + g2 * .05), '#FFE27A', now); } }
    ctx.restore(); }
  // 칸을 지날 때 퍼지는 고리·별빛
  for(const f of stepFx){ f.t += dt; const [cx2, cy2] = parse(f.k), X = ox + (cx2 + .5) * cell, Y = oy + (cy2 + .5) * cell, k2 = f.t / .45;
    ctx.globalAlpha = Math.max(0, 1 - k2); ctx.strokeStyle = f.done ? '#34C759' : '#FFB800'; ctx.lineWidth = 3; roundRect(X - cell * (.3 + k2 * .22), Y - cell * (.3 + k2 * .22), cell * (.6 + k2 * .44), cell * (.6 + k2 * .44), cell * .2); ctx.stroke();
    if(f.done && k2 < .7) star4(X + cell * .22, Y - cell * .22, cell * .22 * (k2 < .25 ? k2 * 4 : 1), '#FFE27A', k2);
    ctx.globalAlpha = 1; }
  stepFx = stepFx.filter(f => f.t < .45);
  if(TR.spark && pts.length > 1) for(let i = 0; i < pts.length; i += 2){ const ph = (now * .9 + i * .37) % 1; if(ph < .35) star4(pts[i][0] + Math.sin(i * 7) * cell * .12, pts[i][1] + Math.cos(i * 5) * cell * .12, cell * .14 * Math.sin(ph / .35 * Math.PI), '#FFE27A', i); }
  if(TR.id === 'petal' && pts.length > 1) for(let i = 1; i < pts.length; i += 3){ const ph = (now * .5 + i * .23) % 1; ctx.save(); ctx.globalAlpha = 1 - ph; ctx.translate(pts[i][0] + Math.sin(i * 3 + now) * cell * .2, pts[i][1] - ph * cell * .3); ctx.rotate(now + i); ctx.fillStyle = '#FFC0D6'; ctx.beginPath(); ctx.ellipse(0, 0, cell * .07, cell * .04, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  // 시작점
  const [sx, sy] = pts[0]; ctx.fillStyle = '#0058BA'; ctx.beginPath(); ctx.arc(sx, sy, lw * .65, 0, TAU); ctx.fill();
  // 최고 기록 유령
  if(ghost && (state === 'play' || state === 'win')){ const gp = ghostAt((state === 'win' ? winAt : performance.now() - startT) / 1000);
    if(gp){ ctx.save(); ctx.globalAlpha = .55; ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(gp.x, gp.y, lw * .95, 0, TAU); ctx.fill(); ctx.strokeStyle = '#AF52DE'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = .5; const [gx0, gy0] = parse(ghost.p[Math.max(0, gp.i - 1)]); drawBot(gp.x, gp.y, Math.atan2(gp.y - (oy + (gy0 + .5) * cell), gp.x - (ox + (gx0 + .5) * cell)) || 0, lw * .9, now, 0); ctx.restore();
      ctx.save(); const tx = gp.done ? '최고 기록 도착' : '최고 기록'; ctx.font = `700 ${Math.max(10, cell * .15)}px Pretendard Variable, sans-serif`; const tw = ctx.measureText(tx).width + 14, th = Math.max(16, cell * .24), ty = gp.y - cell * .5;
      ctx.globalAlpha = .92; ctx.fillStyle = '#F3E8FF'; roundRect(gp.x - tw / 2, ty - th / 2, tw, th, th / 2); ctx.fill(); ctx.fillStyle = '#8E3FC0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tx, gp.x, ty + 1); ctx.restore(); } }
  if(state === 'play') stepBfly(dt); else if(bfly && bfly.gone) bfly.gone += dt; drawBfly(now);
  // 머리
  const [hx, hy] = pts[pts.length - 1];
  { const [qx, qy] = pts.length > 1 ? pts[pts.length - 2] : [hx - 1, hy]; let ta = Math.atan2(hy - qy, hx - qx);
    // 로봇이 칸 사이를 미끄러지듯 따라가요(순간이동·되돌리기 멀리 뛰면 바로)
    if(!botP || Math.hypot(hx - botP.x, hy - botP.y) > cell * 1.6) botP = {x:hx, y:hy, a:ta, v:0};
    const kk = 1 - Math.exp(-dt * 20), dx0 = (hx - botP.x) * kk, dy0 = (hy - botP.y) * kk;
    botP.x += dx0; botP.y += dy0; botP.v = Math.min(1, Math.hypot(dx0, dy0) / Math.max(1, dt) / (cell * 9));
    let da = ta - botP.a; while(da > Math.PI) da -= TAU; while(da < -Math.PI) da += TAU; botP.a += da * (1 - Math.exp(-dt * 16));
    let bx2 = botP.x, by2 = botP.y, a2 = botP.a, sc = 1;
    if(botBump.t > 0){ botBump.t = Math.max(0, botBump.t - dt); const e = botBump.t / .32, o = Math.sin(e * Math.PI) * cell * .16; bx2 += botBump.dx * o + Math.sin(now * 70) * cell * .02 * e; by2 += botBump.dy * o; a2 += Math.sin(now * 55) * .25 * e; }
    if(state === 'win'){ const w = Math.min(1, winT / 1.4); a2 += (1 - Math.pow(1 - w, 3)) * TAU * 2; sc = 1 + Math.abs(Math.sin(winT * 9)) * .18 * Math.max(0, 1 - winT / 2.2); by2 -= Math.abs(Math.sin(winT * 9)) * cell * .12 * Math.max(0, 1 - winT / 2.2); }
    drawBot(bx2, by2, a2, lw * sc, now, botP.v);
    // 흐름 고리: 첫 걸음 뒤 멈추지 않으면 로봇 둘레에 청록 고리가 줄어들어요. 끊기면 사라져요
    if(state === 'play' && flow.ok && flow.last && path.length > 1 && path.length < 300){ const left = 1 - (performance.now() - flow.last) / (FLOW_GAP * 1000);
      if(left > 0){ ctx.save(); ctx.strokeStyle = left < .3 ? '#FF9500' : '#00B3A4'; ctx.globalAlpha = .75; ctx.lineWidth = Math.max(2, cell * .045); ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(bx2, by2, cell * .46, -Math.PI / 2, -Math.PI / 2 + TAU * left); ctx.stroke(); ctx.restore(); }
      else if(flow.ok){ flow.ok = false; if(!save.stats.flowTip && path.length >= 4){ save.stats.flowTip = 1; persist(); toastTip('청록 고리는 흐름이에요 · 멈추지 않고 끝까지 그리면 보너스예요'); } } } }
  // 불 끄고 청소: 손전등 둘레만 밝아요
  if(cur && cur.dark && state === 'play' && botP){ ctx.save(); const r0 = cell * DARK_R * .6, r1 = cell * DARK_R, g = ctx.createRadialGradient(botP.x, botP.y, r0, botP.x, botP.y, r1);
    g.addColorStop(0, 'rgba(18,20,36,0)'); g.addColorStop(1, 'rgba(18,20,36,.96)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,226,122,.55)'; ctx.lineWidth = 2; ctx.setLineDash([3, 6]); ctx.beginPath(); ctx.arc(botP.x, botP.y, r1 * .82, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); }
  // 다음에 갈 수 있는 칸 표시
  if(state === 'play' && path.length === 1){
    const [cx, cy] = parse(headCell());
    for(const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){ const k = (cx + dx) + ',' + (cy + dy); if(canEnter(k) === 'ok'){ const a = .3 + Math.sin(now * 4) * .2; ctx.fillStyle = `rgba(0,122,255,${a})`; ctx.beginPath(); ctx.arc(ox + (cx + dx + .5) * cell, oy + (cy + dy + .5) * cell, cell * .08, 0, TAU); ctx.fill(); } }
  }
  if(state === 'win'){ winT += dt; // 길을 따라 빛이 한 번 훑고 지나가요
    const n = pts.length, head = winT * n / .9;
    for(let i = 0; i < n; i++){ const d = head - i; if(d < 0 || d > 4) continue; const a = (1 - d / 4) * .8, [X, Y] = pts[i]; const gl = ctx.createRadialGradient(X, Y, 0, X, Y, cell * .7); gl.addColorStop(0, `rgba(255,255,255,${a})`); gl.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gl; ctx.fillRect(X - cell * .7, Y - cell * .7, cell * 1.4, cell * 1.4); }
  }
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  // 정리 상자와 날아가는 물건
  const bx = W - 40, by = H - 140;
  if(state === 'play' || state === 'win'){
    if(!(ART.ok && spr('item_box', bx, by + 8, 58))){ ctx.fillStyle = '#C9A574'; roundRect(bx - 22, by - 10, 44, 28, 5); ctx.fill(); ctx.fillStyle = '#B48A55'; ctx.fillRect(bx - 22, by - 10, 44, 6); }
    ctx.fillStyle = 'rgba(23,23,25,.55)'; ctx.font = '700 11px Pretendard Variable, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(L.cells.size - flyersPending() + '/' + L.cells.size, bx, by + 44);
  }
  for(const f of flyers){
    if(f.t >= 1) continue;
    f.t = Math.min(1, f.t + dt * 1.8);
    const e = f.t * f.t * (3 - 2 * f.t), x = f.x + (bx - f.x) * e, y = f.y + (by - f.y) * e - Math.sin(e * Math.PI) * 80;
    drawItem(f.item, x, y, cell * .5 * (1 - e * .5), f.rot + e * 6);
  }
  // 반짝이
  for(const s of sparks){ s.t -= dt; s.vy += 600 * dt; s.x += s.vx * dt; s.y += s.vy * dt; ctx.globalAlpha = clamp(s.t, 0, 1); ctx.fillStyle = s.c; ctx.fillRect(s.x, s.y, s.r, s.r * 1.6); }
  ctx.globalAlpha = 1; sparks = sparks.filter(s => s.t > 0);
  // 처음 두 판: 가만히 있으면 손가락이 다음 칸으로 끌어 보여 줘요
  idleT += dt;
  if(state === 'play' && hintPath && hintPath.length && idleT > 1.4 && cur && cur.wi === 0 && cur.li < 2){
    const [ax, ay] = parse(headCell()), [bx3, by3] = parse(hintPath[0]), k = ((idleT - 1.4) % 1.6) / 1.2;
    if(k <= 1){ const e = k < .2 ? 0 : Math.min(1, (k - .2) / .6), ee = e * e * (3 - 2 * e);
      const fx = ox + (ax + .5 + (bx3 - ax) * ee) * cell, fy = oy + (ay + .62 + (by3 - ay) * ee) * cell, a = k < .1 ? k / .1 : k > .9 ? (1 - k) / .1 : 1;
      ctx.globalAlpha = a * .9;
      ctx.strokeStyle = 'rgba(0,122,255,.45)'; ctx.lineWidth = cell * .12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ox + (ax + .5) * cell, oy + (ay + .5) * cell); ctx.lineTo(fx, fy - cell * .12); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.strokeStyle = 'rgba(23,23,25,.55)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(fx, fy, cell * .16 * (k < .2 ? 1 - k : .85), 0, TAU); ctx.fill(); ctx.stroke(); // 손끝
      ctx.fillStyle = 'rgba(0,122,255,.25)'; ctx.beginPath(); ctx.arc(fx, fy, cell * .28, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1; }
  }
}
let idleT = 0, botP = null, botBump = {t:0, dx:0, dy:0};
// 방 뒷벽: 창문 빛줄기, 선반, 걸레받이
// 창틀 소품: 서로 다른 방을 정리할수록 창틀에 소품이 하나씩 늘어요(왼쪽: 화분·책·액자, 오른쪽: 시계·램프·고양이 인형)
const DECOR = [{id:'plant', n:'화분', need:3}, {id:'clock', n:'탁상시계', need:6}, {id:'books', n:'책 더미', need:10}, {id:'lamp', n:'꼬마 램프', need:15}, {id:'frame', n:'사진 액자', need:21}, {id:'cat', n:'고양이 인형', need:28}];
const decorCount = () => { const k = Object.keys(save.stars || {}).filter(id => save.stars[id] > 0).length; return DECOR.filter(d => k >= d.need).length; };
function drawDecor(left, x, sy, ww, now){
  const n = decorCount(); if(!n) return; const has = id => DECOR.findIndex(d => d.id === id) < n, u = ww / 150;
  ctx.save();
  const slots = left ? ['plant', 'books', 'frame'] : ['clock', 'lamp', 'cat'], xs = [x + ww * .16, x + ww * .5, x + ww * .84];
  slots.forEach((id, i) => { if(!has(id)) return; const cx = xs[i], b = sy;
    if(id === 'plant'){ ctx.fillStyle = '#D9774A'; ctx.beginPath(); ctx.moveTo(cx - 13 * u, b - 18 * u); ctx.lineTo(cx + 13 * u, b - 18 * u); ctx.lineTo(cx + 10 * u, b); ctx.lineTo(cx - 10 * u, b); ctx.fill(); ctx.fillStyle = '#C0613A'; ctx.fillRect(cx - 14 * u, b - 21 * u, 28 * u, 5 * u);
      ctx.fillStyle = '#4CAF6A'; for(let k = 0; k < 5; k++){ const a = -Math.PI / 2 + (k - 2) * .45 + Math.sin(now * 1.3 + k) * .05; ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * 12 * u, b - 21 * u + Math.sin(a) * 12 * u, 4.5 * u, 10 * u, a + Math.PI / 2, 0, TAU); ctx.fill(); } }
    else if(id === 'books'){ [['#5B8DEF', 30, 7], ['#F2B84B', 26, 6], ['#E66A6A', 32, 7]].forEach(([c, w2, h2], k) => { const yy = b - (k + 1) * 7 * u; ctx.fillStyle = c; roundRect(cx - w2 / 2 * u + (k % 2 ? 2 : -2) * u, yy, w2 * u, h2 * u, 1.5 * u); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(cx - w2 / 2 * u + (k % 2 ? 2 : -2) * u + 3 * u, yy + 2 * u, 2 * u, (h2 - 4) * u); }); }
    else if(id === 'frame'){ ctx.fillStyle = '#B07A4A'; roundRect(cx - 12 * u, b - 30 * u, 24 * u, 28 * u, 3 * u); ctx.fill(); ctx.fillStyle = '#BFE3FF'; ctx.fillRect(cx - 8.5 * u, b - 26.5 * u, 17 * u, 21 * u); ctx.fillStyle = '#7CC47A'; ctx.beginPath(); ctx.moveTo(cx - 8.5 * u, b - 5.5 * u); ctx.lineTo(cx - 2 * u, b - 15 * u); ctx.lineTo(cx + 3 * u, b - 9 * u); ctx.lineTo(cx + 8.5 * u, b - 5.5 * u); ctx.fill(); ctx.fillStyle = '#FFD23F'; ctx.beginPath(); ctx.arc(cx + 4 * u, b - 21 * u, 2.6 * u, 0, TAU); ctx.fill(); }
    else if(id === 'clock'){ ctx.fillStyle = '#FF7A6B'; ctx.beginPath(); ctx.arc(cx, b - 14 * u, 13 * u, 0, TAU); ctx.fill(); ctx.fillStyle = '#FFF8EE'; ctx.beginPath(); ctx.arc(cx, b - 14 * u, 10 * u, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3A2A2A'; ctx.lineWidth = 1.6 * u; ctx.lineCap = 'round';
      const hh = now / 60 * TAU, mm = now / 5 * TAU; ctx.beginPath(); ctx.moveTo(cx, b - 14 * u); ctx.lineTo(cx + Math.sin(hh) * 5 * u, b - 14 * u - Math.cos(hh) * 5 * u); ctx.moveTo(cx, b - 14 * u); ctx.lineTo(cx + Math.sin(mm) * 7.5 * u, b - 14 * u - Math.cos(mm) * 7.5 * u); ctx.stroke(); ctx.fillStyle = '#FF7A6B'; ctx.fillRect(cx - 9 * u, b - 3 * u, 4 * u, 3 * u); ctx.fillRect(cx + 5 * u, b - 3 * u, 4 * u, 3 * u); }
    else if(id === 'lamp'){ const on = .55 + Math.sin(now * 2) * .08, gl = ctx.createRadialGradient(cx, b - 24 * u, 2, cx, b - 24 * u, 34 * u); gl.addColorStop(0, `rgba(255,214,120,${on})`); gl.addColorStop(1, 'rgba(255,214,120,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(cx, b - 24 * u, 34 * u, 0, TAU); ctx.fill();
      ctx.fillStyle = '#6B6F7A'; ctx.fillRect(cx - 1.5 * u, b - 22 * u, 3 * u, 20 * u); ctx.fillRect(cx - 8 * u, b - 3 * u, 16 * u, 3 * u); ctx.fillStyle = '#FFE08A'; ctx.beginPath(); ctx.moveTo(cx - 6 * u, b - 32 * u); ctx.lineTo(cx + 6 * u, b - 32 * u); ctx.lineTo(cx + 12 * u, b - 21 * u); ctx.lineTo(cx - 12 * u, b - 21 * u); ctx.fill(); }
    else if(id === 'cat'){ const bob = Math.sin(now * 1.5) * 1 * u; ctx.fillStyle = '#F2A65A'; ctx.beginPath(); ctx.ellipse(cx, b - 8 * u, 12 * u, 8 * u, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(cx + 8 * u, b - 17 * u + bob, 7.5 * u, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx + 3 * u, b - 21 * u + bob); ctx.lineTo(cx + 4 * u, b - 28 * u + bob); ctx.lineTo(cx + 8 * u, b - 23 * u + bob); ctx.moveTo(cx + 9 * u, b - 23 * u + bob); ctx.lineTo(cx + 13 * u, b - 28 * u + bob); ctx.lineTo(cx + 14 * u, b - 20 * u + bob); ctx.fill();
      ctx.strokeStyle = '#F2A65A'; ctx.lineWidth = 3.5 * u; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - 11 * u, b - 7 * u); ctx.quadraticCurveTo(cx - 20 * u, b - 14 * u + Math.sin(now * 2.2) * 3 * u, cx - 15 * u, b - 22 * u); ctx.stroke();
      ctx.fillStyle = '#3A2A2A'; ctx.beginPath(); ctx.arc(cx + 6 * u, b - 18 * u + bob, 1.1 * u, 0, TAU); ctx.arc(cx + 11 * u, b - 18 * u + bob, 1.1 * u, 0, TAU); ctx.fill(); }
  });
  ctx.restore();
}
function drawRoomBack(w, now){
  // 판 양옆 벽에 창문 두 개, 바닥으로 떨어지는 빛줄기
  const side = ox, ww = Math.min(150, side * .5), wh = ww * 1.25;
  if(ww > 60) for(const left of [true, false]){
    const x = left ? side / 2 - ww / 2 : W - side / 2 - ww / 2, y = Math.max(90, oy + 10);
    ctx.fillStyle = hexA2(w.wall, .5); roundRect(x - 10, y - 10, ww + 20, wh + 20, 18); ctx.fill();
    ctx.save(); roundRect(x, y, ww, wh, 12); ctx.clip(); windowScene(x, y, ww, wh, w.id, now, left); ctx.restore(); roundRect(x, y, ww, wh, 12);
    ctx.strokeStyle = shadeC(w.wall, -.18); ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + ww / 2, y); ctx.lineTo(x + ww / 2, y + wh); ctx.moveTo(x, y + wh * .45); ctx.lineTo(x + ww, y + wh * .45); ctx.stroke();
    ctx.fillStyle = shadeC(w.wall, -.1); roundRect(x - 16, y + wh + 8, ww + 32, 9, 4); ctx.fill();
    drawDecor(left, x, y + wh + 8, ww, now);
    const sway = Math.sin(now * .4 + (left ? 0 : 2)) * 14, dir = left ? 1 : -1, bg = ctx.createLinearGradient(0, y, 0, H); bg.addColorStop(0, 'rgba(255,250,228,.42)'); bg.addColorStop(1, 'rgba(255,250,228,0)');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(x + ww * .1, y + wh * .1); ctx.lineTo(x + ww * .9, y + wh * .1); ctx.lineTo(x + ww * .9 + dir * (side * .55) + sway, H); ctx.lineTo(x + ww * .1 + dir * (side * .35) + sway, H); ctx.closePath(); ctx.fill();
  }
  for(let i = 0; i < 22; i++){ const x = (i * 97.3 + now * 9 * (1 + i % 3)) % W, y = 80 + ((i * 61.7 + Math.sin(now * .6 + i) * 14) % (H - 80)); ctx.fillStyle = `rgba(255,255,255,${.45 + Math.sin(now * 2 + i) * .3})`; ctx.beginPath(); ctx.arc(x, y, 1.4 + i % 3 * .6, 0, TAU); ctx.fill(); }
}
// 창밖 풍경: 방마다 시간과 날씨가 달라요. 판을 풀면 창밖이 환해져요
const SCENES = [
  {top:'#9FD3FF', bot:'#E8F5FF', kind:'day'},     // 원룸: 맑은 한낮
  {top:'#FFD9A0', bot:'#FFF6E6', kind:'morning'}, // 부엌: 아침 햇살
  {top:'#FF9E7A', bot:'#FFE0B8', kind:'sunset'},  // 작업실: 노을
  {top:'#1E2A55', bot:'#4A5A92', kind:'night'},   // 다락방: 별밤
  {top:'#8EA6D8', bot:'#E6ECF8', kind:'snow'},    // 온 집: 눈 오는 저녁
  {top:'#7FC8E8', bot:'#EAF7FD', kind:'day'},     // 세탁실: 빨래 마르는 오후
  {top:'#FFC27A', bot:'#FFF1DD', kind:'morning'}, // 놀이방: 주말 아침
  {top:'#FF8F6B', bot:'#FFD9B8', kind:'sunset'},  // 현관: 집에 돌아오는 저녁
];
function windowScene(x, y, w, h, id, now, left){
  const S = SCENES[id] || SCENES[0];
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, S.top); g.addColorStop(1, S.bot); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  const sd = left ? 0 : 3.7;
  if(S.kind === 'day' || S.kind === 'morning' || S.kind === 'sunset'){
    const sx = x + w * (S.kind === 'sunset' ? .5 : .72), sy = y + h * (S.kind === 'sunset' ? .78 : S.kind === 'morning' ? .55 : .25), sr = w * (S.kind === 'sunset' ? .22 : .13);
    const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr * 3); sg.addColorStop(0, S.kind === 'sunset' ? 'rgba(255,150,90,.7)' : 'rgba(255,240,180,.75)'); sg.addColorStop(1, 'rgba(255,240,180,0)'); ctx.fillStyle = sg; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = S.kind === 'sunset' ? '#FF7A4F' : '#FFE38A'; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.fill();
    for(let i = 0; i < 3; i++){ const cx = x + ((i * .43 + now * .012 + sd * .1) % 1.4 - .2) * w, cy = y + h * (.18 + i * .16), cw = w * (.32 + i * .06);
      ctx.fillStyle = S.kind === 'sunset' ? 'rgba(255,200,190,.85)' : 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.ellipse(cx, cy, cw * .5, cw * .16, 0, 0, TAU); ctx.ellipse(cx - cw * .15, cy - cw * .1, cw * .2, cw * .14, 0, 0, TAU); ctx.ellipse(cx + cw * .12, cy - cw * .08, cw * .24, cw * .16, 0, 0, TAU); ctx.fill(); }
    if(S.kind === 'morning') for(let i = 0; i < 3; i++){ const bx = x + ((now * .05 + i * .27 + sd * .2) % 1.2 - .1) * w, by = y + h * (.3 + i * .08) + Math.sin(now * 2 + i) * 4, f = Math.sin(now * 9 + i) * 3; ctx.strokeStyle = 'rgba(80,70,60,.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(bx - 5, by - f); ctx.quadraticCurveTo(bx - 2, by - 2, bx, by); ctx.quadraticCurveTo(bx + 2, by - 2, bx + 5, by - f); ctx.stroke(); }
  }
  if(S.kind === 'night'){
    for(let i = 0; i < 22; i++){ const px = x + ((i * 37.7 + sd * 13) % 100) / 100 * w, py = y + ((i * 53.3 + sd * 7) % 100) / 100 * h * .85, tw = .4 + .6 * Math.abs(Math.sin(now * (1 + i % 3) + i)); ctx.fillStyle = `rgba(255,255,230,${tw})`; ctx.fillRect(px, py, 1.6 + (i % 4 === 0 ? 1 : 0), 1.6 + (i % 4 === 0 ? 1 : 0)); }
    if(left){ const mx = x + w * .7, my = y + h * .25, mr = w * .12; ctx.fillStyle = 'rgba(255,248,210,.25)'; ctx.beginPath(); ctx.arc(mx, my, mr * 2, 0, TAU); ctx.fill(); ctx.fillStyle = '#FFF6CF'; ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(220,210,170,.35)'; ctx.beginPath(); ctx.arc(mx - mr * .3, my + mr * .2, mr * .22, 0, TAU); ctx.arc(mx + mr * .25, my - mr * .3, mr * .15, 0, TAU); ctx.fill(); }
    const ss = (now * .13 + sd) % 1; if(ss < .08){ const k = ss / .08, x0 = x + w * (.9 - k * .7), y0 = y + h * (.1 + k * .3); ctx.strokeStyle = `rgba(255,255,255,${1 - k})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + w * .15, y0 - h * .06); ctx.stroke(); }
  }
  if(S.kind === 'snow'){
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(x, y + h * .86, w, h * .14);
    for(let i = 0; i < 26; i++){ const px = x + (((i * 41.3 + Math.sin(now * .8 + i) * 6 + sd * 20) % 100) / 100) * w, py = y + (((i * 29.7 + now * (14 + i % 5 * 4)) % (h + 10)) - 5); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(px, py, 1.2 + i % 3 * .6, 0, TAU); ctx.fill(); }
  }
  // 판을 풀면 창밖이 환해져요
  if(state === 'win'){ const k = Math.min(1, winT / .8); ctx.fillStyle = `rgba(255,250,225,${k * .35})`; ctx.fillRect(x, y, w, h); }
}
function hexA2(h, a){ const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; }
// 청소 로봇: 길 끝을 따라 다니는 주인공
// 로봇 꾸미기: 모은 별로 하나씩 열려요
const SKINS = [
  {id:'basic', name:'기본 로봇', need:0, b:['#FFFFFF', '#DCE6F5'], a:'#007AFF'},
  {id:'mint', name:'민트 로봇', need:24, b:['#FFFFFF', '#BFF0DD'], a:'#16A87A'},
  {id:'cat', name:'고양이 로봇', need:60, b:['#FFFFFF', '#D9D4CF'], a:'#FF8A3D', x:'cat'},
  {id:'chef', name:'요리사 로봇', need:100, b:['#FFFFFF', '#F1E7DA'], a:'#E0352B', x:'chef'},
  {id:'bee', name:'꿀벌 로봇', need:150, b:['#FFF6C9', '#FFD23F'], a:'#1C2A44', x:'bee'},
  {id:'crown', name:'왕관 로봇', need:200, b:['#FFFFFF', '#E3D9FF'], a:'#8E6BFF', x:'crown'},
  {id:'galaxy', name:'은하 로봇', need:260, b:['#5B6BA8', '#1C2147'], a:'#B49CFF', x:'galaxy'},
  {id:'quill', name:'깃펜 로봇', need:0, req:{stat:'pureRooms', n:8, t:'✍️ 한 획 정리 8방'}, b:['#FFFFFF', '#E6F0FF'], a:'#3A5BD9', x:'quill'},
  {id:'lamp', name:'손전등 로봇', need:0, req:{stat:'darkRooms', n:6, t:'🔦 불 끄고 정리 6방'}, b:['#FFF8E1', '#FFE08A'], a:'#B07A00', x:'lamp'}
];
const skinOpen = k => k.req ? (save.stats[k.req.stat] || 0) >= k.req.n : totalStars() >= k.need; // 도전 로봇은 별 대신 배지 수로 열려요
function checkSkinReq(){ save.skinNote = save.skinNote || {}; for(const k of SKINS) if(k.req && skinOpen(k) && !save.skinNote[k.id]){ save.skinNote[k.id] = 1; unlockedNow.push(`새 도전 로봇이 열렸어요: ${k.name}`); save.stats.reqSkins = SKINS.filter(q => q.req && skinOpen(q)).length; grant('reqSkin'); }
  for(const t of TRAILS) if(t.req && trailOpen(t) && !save.skinNote['t_' + t.id]){ save.skinNote['t_' + t.id] = 1; unlockedNow.push(`새 도전 청소 자국이 열렸어요: ${t.name}`); save.stats.reqTrails = TRAILS.filter(q => q.req && trailOpen(q)).length; grant('reqTrail'); } }
const TRAILS = [
  {id:'blue', name:'파란 물자국', need:0, c:'#007AFF', g:'0,122,255'},
  {id:'mint', name:'민트 비눗물', need:40, c:'#16A87A', g:'22,168,122'},
  {id:'petal', name:'벚꽃 자국', need:90, c:'#FF6FA3', g:'255,111,163'},
  {id:'rainbow', name:'무지개 자국', need:170, c:'#8E6BFF', g:'142,107,255', rainbow:true},
  {id:'gold', name:'별가루 자국', need:240, c:'#E8A800', g:'232,168,0', spark:true},
  {id:'pencil', name:'반듯한 연필선', need:0, req:{stat:'straightRooms', n:10, t:'↱ 곧은 길 10방'}, c:'#5A6372', g:'90,99,114'},
  {id:'crown', name:'왕관 금박', need:0, req:{stat:'masterRooms', n:3, t:'👑 완벽 정리 3방'}, c:'#C9A227', g:'201,162,39', spark:true}
];
const trailOpen = t => t.req ? (save.stats[t.req.stat] || 0) >= t.req.n : totalStars() >= t.need;
const curTrail = () => TRAILS.find(t => t.id === save.trail && trailOpen(t)) || TRAILS[0];
function renderTrails(){
  const ts = totalStars(), cur = curTrail().id;
  $('trailRow').innerHTML = TRAILS.map(t => `<button class="trail${cur === t.id ? ' on' : ''}${!trailOpen(t) ? ' locked' : ''}" data-t="${t.id}"><i style="background:${t.rainbow ? 'linear-gradient(90deg,#FF5A5F,#FFB800,#34C759,#007AFF,#8E6BFF)' : t.spark ? 'linear-gradient(90deg,#E8A800,#FFF3B0,#E8A800)' : t.c}"></i><b>${t.name}</b><span>${!trailOpen(t) ? (t.req ? `${t.req.t} (${Math.min(save.stats[t.req.stat] || 0, t.req.n)}/${t.req.n})` : '별 ' + t.need + '개') : cur === t.id ? '쓰는 중' : '고르기'}</span></button>`).join('');
  [...$('trailRow').children].forEach((el, i) => { const t = TRAILS[i]; el.onclick = () => { if(!trailOpen(t)){ sfx('bump'); return; } save.trail = t.id; if(t.id !== 'blue') grant('trail'); if(t.req) grant('reqTrailWear'); persist(); sfx('star'); renderTrails(); }; });
}
let skinPreview = null;
const curSkin = () => SKINS.find(k => k.id === (skinPreview || save.skin)) || SKINS[0];
function drawBot(x, y, ang, lw, now, v = 0){
  const r = lw * .95, SK = curSkin();
  ctx.fillStyle = 'rgba(0,30,80,.18)'; ctx.beginPath(); ctx.ellipse(x, y + r * .35, r * 1.05, r * .55, 0, 0, TAU); ctx.fill();
  // 달릴 때 진행 방향으로 살짝 늘어나고, 뒤로 먼지 줄
  if(v > .05){ ctx.strokeStyle = `rgba(0,122,255,${.25 * v})`; ctx.lineWidth = 2; ctx.lineCap = 'round'; for(const sg of [-1, 1]){ const px = -Math.sin(ang) * r * .5 * sg, py = Math.cos(ang) * r * .5 * sg; ctx.beginPath(); ctx.moveTo(x - Math.cos(ang) * r * 1.1 + px, y - Math.sin(ang) * r * 1.1 + py); ctx.lineTo(x - Math.cos(ang) * r * (1.1 + v * .9) + px, y - Math.sin(ang) * r * (1.1 + v * .9) + py); ctx.stroke(); } }
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(1 + v * .12, 1 - v * .08); ctx.rotate(-ang); ctx.translate(-x, -y);
  // 돌아가는 솔
  ctx.save(); ctx.translate(x + Math.cos(ang + .9) * r * .8, y + Math.sin(ang + .9) * r * .8); ctx.rotate(now * 14); ctx.strokeStyle = 'rgba(80,90,110,.55)'; ctx.lineWidth = 1.5; for(let i = 0; i < 3; i++){ ctx.rotate(TAU / 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * .45, 0); ctx.stroke(); } ctx.restore();
  if(SK.x === 'bee'){ ctx.fillStyle = 'rgba(200,230,255,.75)'; for(const sg of [-1, 1]){ const wa = ang + Math.PI + sg * .9, fl = Math.sin(now * 40) * .15; ctx.beginPath(); ctx.ellipse(x + Math.cos(wa) * r * .75, y + Math.sin(wa) * r * .75, r * .55, r * .3, wa + fl, 0, TAU); ctx.fill(); } }
  if(SK.x === 'cat'){ ctx.fillStyle = '#B9AFA6'; for(const sg of [-1, 1]){ const ea = ang + sg * .75, tx = x + Math.cos(ea) * r * 1.42, ty = y + Math.sin(ea) * r * 1.42; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(x + Math.cos(ea - .38) * r * .8, y + Math.sin(ea - .38) * r * .8); ctx.lineTo(x + Math.cos(ea + .38) * r * .8, y + Math.sin(ea + .38) * r * .8); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#FFB3A6'; ctx.beginPath(); ctx.moveTo(x + Math.cos(ea) * r * 1.08, y + Math.sin(ea) * r * 1.08); ctx.lineTo(x + Math.cos(ea - .2) * r * .86, y + Math.sin(ea - .2) * r * .86); ctx.lineTo(x + Math.cos(ea + .2) * r * .86, y + Math.sin(ea + .2) * r * .86); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#B9AFA6'; } }
  const bg = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); bg.addColorStop(0, SK.b[0]); bg.addColorStop(1, SK.b[1]); ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  if(SK.x === 'bee'){ ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip(); ctx.strokeStyle = '#1C2A44'; ctx.lineWidth = r * .2; for(const k of [-.15, -.6]){ const cx2 = x + Math.cos(ang) * r * k, cy2 = y + Math.sin(ang) * r * k; ctx.beginPath(); ctx.moveTo(cx2 - Math.sin(ang) * r, cy2 + Math.cos(ang) * r); ctx.lineTo(cx2 + Math.sin(ang) * r, cy2 - Math.cos(ang) * r); ctx.stroke(); } ctx.restore(); }
  if(SK.x === 'galaxy'){ for(let i = 0; i < 6; i++){ const a = i * 2.4 + 1, d = r * (.3 + (i % 3) * .2), tw = .5 + .5 * Math.sin(now * 5 + i * 1.7); ctx.fillStyle = `rgba(255,255,255,${.35 + tw * .6})`; ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (.04 + tw * .04), 0, TAU); ctx.fill(); } }
  ctx.strokeStyle = SK.a; ctx.lineWidth = Math.max(2.5, r * .16); ctx.beginPath(); ctx.arc(x, y, r * .92, ang - 1.1, ang + 1.1); ctx.stroke();
  ctx.fillStyle = SK.x === 'galaxy' ? '#FFFFFF' : '#1C2A44'; const ex = Math.cos(ang) * r * .38, ey = Math.sin(ang) * r * .38, px2 = -Math.sin(ang) * r * .26, py2 = Math.cos(ang) * r * .26;
  const blink = (now % 3.2) < .12 ? .25 : 1;
  for(const sg of [-1, 1]){ ctx.beginPath(); ctx.ellipse(x + ex + px2 * sg, y + ey + py2 * sg, r * .11, r * .14 * blink, ang, 0, TAU); ctx.fill(); }
  ctx.fillStyle = state === 'win' ? '#34C759' : SK.a; ctx.beginPath(); ctx.arc(x - Math.cos(ang) * r * .45, y - Math.sin(ang) * r * .45, r * .1 * (1 + Math.sin(now * 6) * .3), 0, TAU); ctx.fill();
  if(SK.x === 'lamp'){ const lx = x + Math.cos(ang) * r * .7, ly = y + Math.sin(ang) * r * .7, cg = ctx.createRadialGradient(lx, ly, 0, lx, ly, r * 2.4); cg.addColorStop(0, 'rgba(255,230,140,.55)'); cg.addColorStop(1, 'rgba(255,230,140,0)'); ctx.fillStyle = cg; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.arc(lx, ly, r * 2.4, ang - .45, ang + .45); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5B4A1E'; ctx.beginPath(); ctx.arc(lx, ly, r * .2, 0, TAU); ctx.fill(); ctx.fillStyle = '#FFF4C2'; ctx.beginPath(); ctx.arc(lx, ly, r * .12, 0, TAU); ctx.fill(); }
  if(SK.x === 'quill'){ const qx = x - Math.cos(ang) * r * .2, qy = y - Math.sin(ang) * r * .2, qa = ang + Math.PI + .5 + Math.sin(now * 3) * .08; ctx.save(); ctx.translate(qx, qy); ctx.rotate(qa); const fg = ctx.createLinearGradient(0, 0, r * 1.6, 0); fg.addColorStop(0, '#3A5BD9'); fg.addColorStop(1, '#BFD0FF'); ctx.fillStyle = fg;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(r * .8, -r * .45, r * 1.6, -r * .05); ctx.quadraticCurveTo(r * .8, r * .3, 0, 0); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * 1.5, -r * .05); ctx.stroke(); ctx.restore(); }
  if(SK.x === 'chef'){ const hx = x - Math.cos(ang) * r * .1, hy = y - Math.sin(ang) * r * .1; ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = 'rgba(28,42,68,.18)'; ctx.lineWidth = 1.2; for(let i = 0; i < 5; i++){ const a = i / 5 * TAU + .3; ctx.beginPath(); ctx.arc(hx + Math.cos(a) * r * .26, hy + Math.sin(a) * r * .26, r * .26, 0, TAU); ctx.fill(); ctx.stroke(); } ctx.beginPath(); ctx.arc(hx, hy, r * .3, 0, TAU); ctx.fill(); }
  if(SK.x === 'crown'){ const hx = x - Math.cos(ang) * r * .08, hy = y - Math.sin(ang) * r * .08; ctx.fillStyle = '#FFC83D'; ctx.strokeStyle = '#B07A00'; ctx.lineWidth = 1.4; ctx.beginPath(); for(let i = 0; i < 10; i++){ const a = i / 10 * TAU + now * .6, rr = r * (i % 2 ? .2 : .4); i ? ctx.lineTo(hx + Math.cos(a) * rr, hy + Math.sin(a) * rr) : ctx.moveTo(hx + Math.cos(a) * rr, hy + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#E0352B'; ctx.beginPath(); ctx.arc(hx, hy, r * .08, 0, TAU); ctx.fill(); }
  ctx.restore();
}
function renderSkins(){
  const ts = totalStars();
  $('skinStars').textContent = ts;
  $('skinGrid').innerHTML = SKINS.map(k => `<button class="skin${(save.skin || 'basic') === k.id ? ' on' : ''}${!skinOpen(k) ? ' locked' : ''}" data-skin="${k.id}"><canvas width="168" height="168"></canvas><b>${k.name}</b><span>${!skinOpen(k) ? (k.req ? `${k.req.t} · ${Math.min(k.req.n, save.stats[k.req.stat] || 0)}/${k.req.n}` : '별 ' + k.need + '개') : (save.skin || 'basic') === k.id ? '입고 있어요' : '입히기'}</span></button>`).join('');
  [...$('skinGrid').children].forEach((el, i) => {
    const k = SKINS[i], c = el.querySelector('canvas'), g = c.getContext('2d'), keep = ctx, st0 = state;
    ctx = g; skinPreview = k.id; state = 'menu'; g.fillStyle = 'rgba(0,122,255,.06)'; g.beginPath(); g.arc(84, 84, 80, 0, TAU); g.fill(); drawBot(84, 80, -Math.PI / 2 + .35, 44, 1); ctx = keep; skinPreview = null; state = st0;
    if(!skinOpen(k)){ g.fillStyle = 'rgba(242,242,247,.55)'; g.fillRect(0, 0, 168, 168); }
    el.onclick = () => { if(!skinOpen(k)){ sfx('bump'); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); return; } save.skin = k.id; save.skinUsed = save.skinUsed || {}; save.skinUsed[k.id] = 1; if(k.id !== 'basic') grant('skin'); if(SKINS.every(q => save.skinUsed[q.id] || q.id === 'basic' || q.req)) grant('skinAll'); if(k.req) grant('reqSkinWear'); persist(); sfx('star'); renderSkins(); };
  });
}
function star4(x, y, L, col, rot){
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, L); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.4, col); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, L, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff'; for(let i = 0; i < 4; i++){ const l = i % 2 ? L * .6 : L * 1.1; ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, -l); ctx.lineTo(L * .1, 0); ctx.lineTo(0, L * .16); ctx.lineTo(-L * .1, 0); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
function flyersPending(){ let n = 0; for(const c of L.cells.values()) if(!((visits.get(c.x + ',' + c.y) || 0) >= c.cap)) n++; return n; }
function strokePath(pts){
  ctx.beginPath();
  for(let i = 0; i < pts.length; i++){
    const [x, y] = pts[i];
    if(i === 0){ ctx.moveTo(x, y); continue; }
    const [px, py] = pts[i - 1];
    if(Math.abs(px - x) + Math.abs(py - y) > cell * 1.5){ ctx.stroke(); ctx.save(); ctx.setLineDash([2, cell * .3]); ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo((px + x) / 2, Math.min(py, y) - cell, x, y); ctx.stroke(); ctx.restore(); ctx.beginPath(); ctx.moveTo(x, y); }
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

/* 첫 화면 배경: 혼자 풀리는 퍼즐 */
let demo = null;
function demoSetup(){ const lv = generate(4242, 24, 6, 5); demo = {lv, i:1, t:0}; }
function drawDemo(dt){
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#F2F2F7'; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W / 2, H * .3, 10, W / 2, H * .3, Math.max(W, H) * .7); g.addColorStop(0, '#EAF3FF'); g.addColorStop(1, '#F2F2F7'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const lv = demo.lv, c = Math.min((W - 40) / lv.w, H * .32 / lv.h, 72), x0 = (W - c * lv.w) / 2, y0 = H * .25 - c * lv.h / 2 + 20;
  demo.t += dt; if(demo.t > .28){ demo.t = 0; demo.i++; if(demo.i > lv.solution.length + 8) demo.i = 1; }
  const n = Math.min(demo.i, lv.solution.length), done = new Set(lv.solution.slice(0, n));
  ctx.fillStyle = 'rgba(30,30,60,.07)'; for(const cc of lv.cells.values()){ roundRect(x0 + cc.x * c + 2, y0 + cc.y * c + c * .09 + 5, c - 4, c - 4, c * .2); ctx.fill(); }
  ctx.fillStyle = '#D9DEE8'; for(const cc of lv.cells.values()){ roundRect(x0 + cc.x * c + 3, y0 + cc.y * c + 3 + c * .09, c - 6, c - 6, c * .2); ctx.fill(); }
  for(const [k, cc] of lv.cells){
    ctx.fillStyle = '#fff'; roundRect(x0 + cc.x * c + 3, y0 + cc.y * c + 3, c - 6, c - 6, c * .2); ctx.fill();
    ctx.strokeStyle = 'rgba(112,115,124,.14)'; ctx.lineWidth = 1.5; ctx.stroke();
    if(!done.has(k)) drawItem(cc.item, x0 + (cc.x + .5) * c, y0 + (cc.y + .52) * c, c * .5, cc.rot);
  }
  const pts = lv.solution.slice(0, n).map(k => { const [a, b] = parse(k); return [x0 + (a + .5) * c, y0 + (b + .5) * c]; });
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const keep = cell; cell = c;
  ctx.strokeStyle = 'rgba(0,122,255,.16)'; ctx.lineWidth = c * .28 + 10; strokePath(pts);
  ctx.strokeStyle = '#007AFF'; ctx.lineWidth = c * .28; strokePath(pts);
  cell = keep;
  const [hx, hy] = pts[pts.length - 1]; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx, hy, c * .2, 0, TAU); ctx.fill(); ctx.strokeStyle = '#007AFF'; ctx.lineWidth = 4; ctx.stroke();
}

/* ───────── 화면 ───────── */
const SCREENS = ['scrMaker', 'scrGallery', 'scrSkins', 'scrTitle', 'scrWorlds', 'scrLevels', 'scrRecords', 'scrRank', 'scrSettings', 'scrRule', 'scrClear', 'scrTa'];
function showOnly(id, overlay){
  if(!overlay) SCREENS.forEach(s => $(s).classList.remove('on'));
  if(!id) return;
  $(id).classList.add('on');
  if(id === 'scrTitle') renderTitle();
  if(id === 'scrWorlds') renderWorlds();
  if(id === 'scrRecords') renderRecords();
  if(id === 'scrSettings') renderSettings();
  if(id === 'scrClear') state = 'clear';
  if(id === 'scrRank') renderRank();
  if(id === 'scrSkins'){ renderSkins(); renderTrails(); }
}
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { audio(); sfx('ui'); state = 'menu'; setHud(false); showOnly(b.dataset.go); }));
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z" fill="#FFB800"/></svg>';
const STAR_OFF = '<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z" fill="#D5D7DD"/></svg>';
function renderTitle(){
  $('starTotal').textContent = totalStars(); $('hintTotal').textContent = save.hints;
  const any = Object.keys(save.stars).length;
  $('playBtn').textContent = any ? '이어서 하기' : '시작하기';
  $('dailyBtn').textContent = save.daily[todayKey()] ? '오늘의 퍼즐 완료' : '오늘의 퍼즐';
}
$('playBtn').onclick = () => {
  audio(); sfx('ui');
  // 아직 안 푼 가장 앞 퍼즐
  for(let wi = 0; wi < WORLDS.length; wi++) for(let li = 0; li < WORLDS[wi].levels.length; li++) if(!save.stars[wi + '-' + li] && levelUnlocked(wi, li)) return startLevel(wi, li);
  const [wi, li] = save.last.split('-').map(Number); startLevel(wi, li);
};
$('dailyBtn').onclick = () => { audio(); sfx('ui'); startLevel(0, 0, true); };
// 세계 전체 기록: 한 세계의 모든 방 최고 기록을 더한 시간. 줄일 때마다 기록, WSUM_HINT번마다 힌트 +1
const WSUM_HINT = 3;
const fmtSum = t => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
function worldSum(wi){ const w = WORLDS[wi]; let t = 0; for(let li = 0; li < w.levels.length; li++){ const b = save.best[wi + '-' + li]; if(b == null) return null; t += b; } return t; }
function addWsum(wi){ const t = worldSum(wi); if(t == null) return; save.wsum = save.wsum || {}; const prev = save.wsum[wi]; if(prev != null && t >= prev) return; save.wsum[wi] = t;
  if(prev == null){ grant('wsum1'); unlockedNow.push(`⏱ ${WORLDS[wi].name} 전체 기록 ${fmtSum(t)} · 방마다 더 빨리 풀면 줄어요`); return; }
  const n = save.stats.wsumUps = (save.stats.wsumUps || 0) + 1; if(n >= 10) grant('wsum10'); const h = n % WSUM_HINT === 0; if(h) save.hints++;
  unlockedNow.push(`⏱ ${WORLDS[wi].name} 전체 기록 ${fmtSum(prev)} → ${fmtSum(t)}${h ? ' · 힌트 +1' : ` · ${WSUM_HINT - n % WSUM_HINT}번 더 줄이면 힌트 +1`}`); }
// 주사위 방: 아직 별 셋이 아닌 열린 방 하나로 데려가요. 주사위로 고른 방을 DICE_N번 정리할 때마다 힌트 +1
const DICE_N = 5; let diceId = null;
function dicePool(){ const ts = totalStars(), out = []; WORLDS.forEach((w, wi) => { if(ts < w.need) return; w.levels.forEach((_, li) => { const id = wi + '-' + li; if(levelUnlocked(wi, li) && (save.stars[id] || 0) < 3) out.push(id); }); }); return out; }
function diceHtml(){ const n = dicePool().length, d = save.stats.diceWins || 0;
  return `<button class="dice${n ? '' : ' none'}" id="diceBtn"><b>🎲 주사위 방</b><span>${n ? `아직 별 셋이 아닌 방 ${n}개 중 하나로 데려가요 · ${DICE_N - d % DICE_N}번 더 정리하면 힌트 +1` : '열린 방이 모두 별 셋이에요 · 새 방이 열리면 다시 굴려요'}</span><i>${d % DICE_N}/${DICE_N}</i></button>`; }
function rollDice(){ let pool = dicePool(); if(!pool.length){ sfx('bad'); return; } if(pool.length > 1) pool = pool.filter(id => id !== save.last); const id = pool[Math.floor(Math.random() * pool.length)]; diceId = id; sfx('ui'); const [wi, li] = id.split('-').map(Number); startLevel(wi, li); }
function addDice(){ diceId = null; save.stats.diceWins = (save.stats.diceWins || 0) + 1; const d = save.stats.diceWins; grant('dice1'); if(d >= 10) grant('dice10');
  if(d % DICE_N === 0){ save.hints++; unlockedNow.push(`🎲 주사위 방 ${d}번째 정리! 힌트 +1`); } else unlockedNow.push(`🎲 주사위 방 정리 (${d % DICE_N}/${DICE_N})`); }
function renderWorlds(){
  const box = $('worlds'); box.innerHTML = ordersHtml() + weeklyHtml() + dustHtml() + diceHtml(); $('weeklyBtn').onclick = startWeekly; if($('diceBtn')) $('diceBtn').onclick = rollDice;
  box.querySelectorAll('.dchip').forEach(b => b.onclick = () => { const [wi, li] = b.dataset.id.split('-').map(Number); if(!levelUnlocked(wi, li)){ sfx('bad'); return; } sfx('ui'); startLevel(wi, li); });
  const ts = totalStars();
  WORLDS.forEach((w, wi) => {
    const ok = ts >= w.need, got = w.levels.reduce((s, _, li) => s + (save.stars[wi + '-' + li] || 0), 0);
    const b = document.createElement('button'); b.className = 'world' + (ok ? '' : ' locked');
    b.innerHTML = `<canvas width="600" height="240"></canvas><div class="wb"><b>${wi + 1}. ${w.name}</b><span>${w.desc}</span><div class="meta">${ok ? `<i>별 ${got}/${w.levels.length * 3}</i>${save.medal && save.medal[wi] ? '<i class="medal">🏅 완벽 메달</i>' : ''}${save.wsum && save.wsum[wi] != null ? `<i class="wsum">⏱ 전체 ${fmtSum(save.wsum[wi])}</i>` : ''}${save.focus && save.focus.w === wi && save.focus.n > 0 ? `<i class="focus">🎯 집중 ${save.focus.n}/${FOCUS_N}</i>` : ''}${w.rule ? `<i>${RULES[w.rule].title}</i>` : ''}` : `<i class="lock">별 ${w.need}개가 있으면 열려요</i>`}</div></div>`;
    b.onclick = () => { if(!ok){ sfx('bad'); return; } sfx('ui'); openLevels(wi); };
    box.appendChild(b);
    paintWorldThumb(b.querySelector('canvas'), wi, ok);
  });
}
function paintWorldThumb(c2, wi, ok){
  const keep = ctx; ctx = c2.getContext('2d');
  const w = WORLDS[wi];
  ctx.fillStyle = w.tint; ctx.fillRect(0, 0, 600, 240);
  ctx.fillStyle = w.wall; ctx.fillRect(0, 0, 600, 90);
  const lv = getLevel(wi, 5), c = Math.min(520 / lv.w, 190 / lv.h, 48), x0 = (600 - c * lv.w) / 2, y0 = (240 - c * lv.h) / 2;
  for(const cc of lv.cells.values()){ ctx.fillStyle = 'rgba(255,255,255,.95)'; roundRect(x0 + cc.x * c + 2, y0 + cc.y * c + 2, c - 4, c - 4, 8); ctx.fill(); if(ok) drawItem(cc.item, x0 + (cc.x + .5) * c, y0 + (cc.y + .5) * c, c * .5, cc.rot); }
  if(!ok){ ctx.fillStyle = 'rgba(242,242,247,.55)'; ctx.fillRect(0, 0, 600, 240); }
  ctx = keep;
}
function openLevels(wi){
  state = 'menu'; setHud(false);
  const w = WORLDS[wi];
  $('lvlTitle').textContent = `${wi + 1}. ${w.name}`;
  $('lvlDesc').textContent = w.desc + (w.rule ? ' ' + RULES[w.rule].desc : '');
  const got = w.levels.reduce((s, _, li) => s + (save.stars[wi + '-' + li] || 0), 0);
  $('lvlStars').innerHTML = `${got}/${w.levels.length * 3}`;
  const box = $('levels'); box.innerHTML = '';
  w.levels.forEach((_, li) => {
    const ok = levelUnlocked(wi, li), s = save.stars[wi + '-' + li] || 0;
    const b = document.createElement('button');
    b.className = 'lvl' + (s ? ' done' : '') + (ok ? '' : ' locked') + (save.last === wi + '-' + li ? ' cur' : '');
    const dz = save.dust && save.dust.d === todayKey() && save.dust.ids.includes(wi + '-' + li) && !save.dust.done.includes(wi + '-' + li);
    b.innerHTML = `${dz ? '<i class="dustb">🪶</i>' : ''}${save.pure && save.pure[wi + '-' + li] ? '<i class="pureb">✍️</i>' : ''}${save.fast && save.fast[wi + '-' + li] ? '<i class="bolt">⚡</i>' : ''}${save.fav && save.fav[wi + '-' + li] ? '<i class="favb">♥</i>' : ''}${li + 1}<span class="st">${ok ? [0, 1, 2].map(i => i < s ? STAR : STAR_OFF).join('') : ''}</span>`;
    b.onclick = () => { if(!ok){ sfx('bad'); return; } sfx('ui'); startLevel(wi, li); };
    box.appendChild(b);
  });
  showOnly('scrLevels');
}
// 물건 도감: 정리한 물건을 종류별로 세요. 30·150·500개마다 동·은·금 메달(은·금은 힌트 +1)
const ITEM_KO = {book:'책', sock:'양말', cup:'컵', plant:'화분', ball:'공', paper:'종이', shirt:'셔츠', toy:'장난감'}, ALBUM_T = [30, 150, 500], MEDAL = ['🥉', '🥈', '🥇'];
const albumTier = n => ALBUM_T.filter(t => n >= t).length;
function addAlbum(){
  save.album = save.album || {}; const cnt = {};
  for(const c of L.cells.values()) if(c.item && ITEM_KO[c.item]) cnt[c.item] = (cnt[c.item] || 0) + 1;
  addLucky(cnt);
  for(const k in cnt){ const was = albumTier(save.album[k] || 0); save.album[k] = (save.album[k] || 0) + cnt[k]; const now = albumTier(save.album[k]);
    if(now > was){ save.stats.albumMedals = ITEMS.reduce((a, it) => a + albumTier(save.album[it] || 0), 0); if(now >= 2) save.hints++; unlockedNow.push(`📒 물건 도감: ${ITEM_KO[k]} ${MEDAL[now - 1]} 메달${now >= 2 ? ' · 힌트 +1' : ''}`); grant('album1'); if(now >= 3) grant('albumGold');
      if(ITEMS.every(it => albumTier(save.album[it] || 0) >= 2)) grant('albumSilver'); } }
}
// 오늘의 행운 물건: 날짜마다 물건 하나가 정해져요. 그 물건을 하루에 LUCKY_N개 치우면 힌트 +1
const LUCKY_N = 12;
function luckyItem(){ const k = todayKey(); let h = 7; for(const ch of k) h = (h * 31 + ch.charCodeAt(0)) % 100003; return ITEMS[h % ITEMS.length]; }
function luckyState(){ const d = todayKey(); if(!save.lucky || save.lucky.d !== d) save.lucky = {d, n:0, done:false}; return save.lucky; }
function addLucky(cnt){ const it = luckyItem(), lk = luckyState(), c = cnt[it] || 0; if(!c || lk.done) return; lk.n += c;
  if(lk.n >= LUCKY_N){ lk.done = true; save.hints++; save.stats.luckyDays = (save.stats.luckyDays || 0) + 1; unlockedNow.push(`🍀 오늘의 행운 물건 ${ITEM_KO[it]} ${LUCKY_N}개를 모두 치웠어요 · 힌트 +1`); grant('lucky1'); if(save.stats.luckyDays >= 7) grant('lucky7'); } }
// 이어 정리: 방을 정리하고 COMBO_GAP초 안에 다음 방을 또 정리하면 콤보가 이어져요. 하루 한 번 5콤보에 힌트 +1
const COMBO_GAP = 90, COMBO_HINT = 5;
let comboN = 0, comboAt = 0;
function addCombo(){
  const now = Date.now(); comboN = comboAt && now - comboAt <= COMBO_GAP * 1000 ? comboN + 1 : 1; comboAt = now;
  if(comboN < 2) return; save.stats.comboBest = Math.max(save.stats.comboBest || 0, comboN); save.stats.comboWins = (save.stats.comboWins || 0) + 1;
  let msg = `🔗 이어 정리 ${comboN}콤보`; if(comboN >= 5) grant('combo5'); if(comboN >= 10) grant('combo10');
  if(comboN === COMBO_HINT && save.comboHint !== todayKey()){ save.comboHint = todayKey(); save.hints++; msg += ' · 오늘의 힌트 +1'; }
  unlockedNow.push(msg); }
// 청소 달력: 방을 하나라도 정리한 날에 도장. 한 달에 7일·20일을 채우면 힌트를 받아요
const CAL_GOALS = [[7, 1], [20, 2]];
function addCal(){
  const k = todayKey(), m = k.slice(0, 7); save.cal = save.cal || {}; const first = !save.cal[k]; save.cal[k] = (save.cal[k] || 0) + 1;
  if(!first) return; save.stats.calDays = Object.keys(save.cal).length; if(save.stats.calDays >= 30) grant('calDays30');
  const days = Object.keys(save.cal).filter(x => x.startsWith(m)).length; save.calRw = save.calRw || {}; const got = save.calRw[m] || 0;
  CAL_GOALS.forEach(([n, h], i) => { if(days >= n && got <= i){ save.calRw[m] = i + 1; save.hints += h; unlockedNow.push(`📅 청소 달력: 이번 달 ${n}일 · 힌트 +${h}`); grant(i ? 'cal20' : 'cal7'); } });
  if(days < 7 && !CAL_GOALS.some(([n]) => n === days)) unlockedNow.push(`📅 청소 달력 도장 · 이번 달 ${days}일째`);
}
// 다시 반짝: 정리한 지 REVISIT_D일 넘은 방을 다시 정리하면 반짝 도장. 5번마다 힌트 +1
const REVISIT_D = 2, REVISIT_HINT = 5;
function dayNum(){ const d = new Date(); return Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5); }
function addRevisit(id){ save.solvedOn = save.solvedOn || {}; const today = dayNum(), prev = save.solvedOn[id]; save.solvedOn[id] = today; if(prev == null || today - prev < REVISIT_D) return;
  const n = save.stats.revisits = (save.stats.revisits || 0) + 1; unlockedNow.push(`✨ 다시 반짝! ${today - prev}일 만에 다시 정리했어요`); if(n % REVISIT_HINT === 0){ save.hints++; unlockedNow.push(`다시 반짝 ${REVISIT_HINT}번마다 힌트 +1`); } if(n >= 5) grant('revisit5'); if(today - prev >= 14) grant('revisit14'); }
// 줄줄이 정리: 한 붓 안에서 같은 물건을 MATCH_N개 이상 잇달아 주우면 도장. 10방마다 힌트 +1
const MATCH_N = 3, MATCH_HINT = 10;
// 즐겨찾는 방: 깨끗해진 방을 하트로 모아 두고, 다시 정리하면 셈해요
function toggleFav(id, paint){ save.fav = save.fav || {}; if(save.fav[id]) delete save.fav[id]; else { save.fav[id] = 1; save.stats.favAdds = (save.stats.favAdds || 0) + 1; if(Object.keys(save.fav).length >= 5) grant('fav5'); } sfx('ui'); persist(); if(paint) paint(); }
// 하루 네 때: 아침·낮·저녁·밤마다 정리한 방을 세요. 한 때가 10·20·30번이 될 때마다 힌트 +1, 하루에 새 때를 열면 셈
const TOD = [['a', '아침', '🌅', 5, 11], ['b', '낮', '☀️', 11, 17], ['c', '저녁', '🌆', 17, 22], ['d', '밤', '🌙', 22, 5]];
function todNow(){ const h = new Date().getHours(); return TOD.find(t => t[3] < t[4] ? h >= t[3] && h < t[4] : h >= t[3] || h < t[4])[0]; }
function addTod(){ const k = todNow(), t = TOD.find(q => q[0] === k); save.tod = save.tod || {a:0, b:0, c:0, d:0}; save.tod[k] = (save.tod[k] || 0) + 1;
  if(save.tod[k] % 10 === 0 && save.tod[k] <= 30){ save.hints++; save.stats.todMedals = (save.stats.todMedals || 0) + 1; unlockedNow.push(`${t[2]} ${t[1]} 청소 ${save.tod[k]}번 · 힌트 +1`); }
  const dk = todayKey(); if(!save.todDay || save.todDay.d !== dk) save.todDay = {d:dk, s:[]};
  if(!save.todDay.s.includes(k)){ save.todDay.s.push(k); save.stats.todSpread = (save.stats.todSpread || 0) + 1; if(save.todDay.s.length >= 2) unlockedNow.push(`${t[2]} 오늘 ${save.todDay.s.length}번째 때에 정리했어요`); }
  if(TOD.every(q => (save.tod[q[0]] || 0) >= 1)) grant('todAll'); if(TOD.every(q => (save.tod[q[0]] || 0) >= 10)) grant('tod40'); }
// 만보기: 청소 로봇이 지나간 칸이 눈금(PEDO)을 넘을 때마다 힌트 +1
const PEDO = [500, 1000, 2000, 3500, 5000, 7500, 10000, 15000, 20000, 30000];
function pedoIdx(){ return PEDO.filter(n => (save.stats.steps || 0) >= n).length; }
function addPedo(){ const i = pedoIdx(), was = save.pedoN || 0; if(i <= was) return; save.pedoN = i; save.hints += i - was; save.stats.pedoMarks = i; grant('pedo1'); if(i >= 6) grant('pedo6');
  unlockedNow.push(`👣 만보기 ${PEDO[i - 1].toLocaleString()}칸 눈금! 힌트 +${i - was}${i < PEDO.length ? ` · 다음 ${PEDO[i].toLocaleString()}칸` : ' · 모든 눈금을 넘었어요'}`); }
function renderPedo(){ const box = $('pedo'); if(!box) return; const st = save.stats.steps || 0, i = pedoIdx(), lo = i ? PEDO[i - 1] : 0, hi = PEDO[Math.min(i, PEDO.length - 1)], pct = i >= PEDO.length ? 100 : Math.round((st - lo) / (hi - lo) * 100);
  box.innerHTML = `<div class="dt"><i style="width:${pct}%"></i></div><b>${st.toLocaleString()}</b>`;
  $('pedoTxt').textContent = i >= PEDO.length ? `· 모든 눈금 완료 (${PEDO.length}/${PEDO.length})` : `· 다음 눈금 ${hi.toLocaleString()}칸 · ${(hi - st).toLocaleString()}칸 남음 (${i}/${PEDO.length})`; }
// 주말 정리 보너스: 토·일요일에 방을 WKEND_N개 정리하면 그 주말 한 번 힌트 +2
// 넓은 방 정리: 칸이 BIG_CELLS 이상인 넓은 방을 처음 정리할 때마다 세어, BIG_HINT방마다 힌트 +1
// 정리 속도계: 15칸 이상 방에서 1초에 정리한 칸 수(칸/초)의 최고 기록. 기록을 넘을 때마다 세어 SPD_HINT번마다 힌트 +1
const SPD_MIN = 15, SPD_HINT = 3;
// 정리 시간 적립: 방을 정리한 시간(초)을 모두 더해 눈금(분)을 넘을 때마다 힌트 +1
const CLOCK_MARKS = [10, 30, 60, 120, 240, 480, 720, 1200];
function addClock(){ const m = (save.stats.time || 0) / 60, i = CLOCK_MARKS.filter(n => m >= n).length, was = save.clockN || 0; if(i <= was) return; save.clockN = i; save.hints += i - was; save.stats.clockMarks = i; grant('clock1'); if(i >= 5) grant('clock5');
  const fmt = n => n >= 60 ? `${n / 60}시간` : `${n}분`; unlockedNow.push(`⏰ 정리 시간 ${fmt(CLOCK_MARKS[i - 1])} 적립! 힌트 +${i - was}${i < CLOCK_MARKS.length ? ` · 다음 ${fmt(CLOCK_MARKS[i])}` : ' · 모든 눈금을 넘었어요'}`); }
// 별 올리기: 예전에 별 하나·둘로 정리한 방을 다시 해서 별을 늘릴 때마다 세어, STARUP_N번마다 힌트 +1
const STARUP_N = 4;
function addStarUp(prev, stars){ if(!prev || stars <= prev) return; const n = save.stats.starUps = (save.stats.starUps || 0) + 1; grant('starUp1'); if(n >= 20) grant('starUp20');
  if(n % STARUP_N === 0){ save.hints++; unlockedNow.push(`🌟 별 올리기 ${prev} → ${stars} · ${n}번째라 힌트 +1`); } else unlockedNow.push(`🌟 별 올리기 ${prev} → ${stars} (힌트까지 ${STARUP_N - n % STARUP_N}번)`); }
// 첫눈에 별 셋: 처음 깨는 일반 방을 별 셋으로 끝내면 하나씩. EYE_N번마다 힌트 +1
const EYE_N = 5;
function addEye(prev, stars){ if(prev || stars < 3) return; const n = save.stats.firstSight = (save.stats.firstSight || 0) + 1; grant('eye1'); if(n >= 30) grant('eye30');
  if(n % EYE_N === 0){ save.hints++; unlockedNow.push(`👀 첫눈에 별 셋 ${n}번째! 힌트 +1`); } else unlockedNow.push(`👀 첫눈에 별 셋 (힌트까지 ${EYE_N - n % EYE_N}번)`); }
// 반복 연습: 같은 방을 하루에 PRAC_N번 잇달아 정리하면(사이에 다른 방 없이) 하루 한 번 힌트 +1, 첫 판보다 빨라졌으면 칭찬
// 다시 온 날: 일반 방을 마지막으로 정리한 날에서 BACK_D일 넘게 지나 돌아오면 힌트 +2 (먼지 털고 다시 시작)
const BACK_D = 3;
function addBack(){ const today = dayNum(), last = save.lastWin; save.lastWin = today; if(last == null || today - last < BACK_D) return;
  save.hints += 2; const n = save.stats.comebacks = (save.stats.comebacks || 0) + 1; save.stats.backGap = Math.max(save.stats.backGap || 0, today - last); grant('back1'); if(n >= 5) grant('back5');
  unlockedNow.push(`🏡 다시 왔어요! ${today - last}일 만의 정리 · 반가워요, 힌트 +2 (${n}번째)`); }
// 혼자 힘으로: 힌트 없이 일반 방을 잇달아 정리, SOLO_N판마다 힌트 +1 (힌트를 쓰면 처음부터)
// 고른 손길: 15칸 넘는 방을 한 칸 한 칸 고른 빠르기로(걸음 간격 흔들림 STEADY_CV 이하) 정리하면 하나씩, STEADY_N번마다 힌트 +1
const STEADY_MIN = 15, STEADY_CV = .45, STEADY_AVG = 1.5, STEADY_N = 3;
function steadyCv(ts){ const d = []; for(let i = 2; i < ts.length; i++) d.push(ts[i] - ts[i - 1]); if(d.length < STEADY_MIN - 2) return null; const m = d.reduce((a, b) => a + b, 0) / d.length; if(m < STEADY_AVG) return null; const sd = Math.sqrt(d.reduce((a, b) => a + (b - m) * (b - m), 0) / d.length); return sd / m; }
function addSteady(){ if(path.length < STEADY_MIN) return; const cv = steadyCv(pathT.slice(0, path.length)); if(cv == null) return; const pct = Math.max(0, Math.round((1 - cv) * 100)); save.stats.steadyBest = Math.max(save.stats.steadyBest || 0, pct); if(cv > STEADY_CV) return;
  const n = save.stats.steadyRuns = (save.stats.steadyRuns || 0) + 1; grant('steady1'); if(n >= 20) grant('steady20');
  if(n % STEADY_N === 0){ save.hints++; unlockedNow.push(`🎵 고른 손길 ${pct}% · ${n}번째라 힌트 +1`); } else unlockedNow.push(`🎵 고른 손길 ${pct}% (힌트까지 ${STEADY_N - n % STEADY_N}번)`); }
// 새 길 찾기: 최고 기록 유령이 남은 방을 그 길과 다른 길로 정리하면 방마다 한 번, ROUTE_N개마다 힌트 +1
const ROUTE_N = 4;
function addRoute(id){ const old = save.ghosts && save.ghosts[id]; if(!old || !old.p || path.length < 6) return; save.routeNew = save.routeNew || {}; if(save.routeNew[id]) return;
  const a = path.join('|'), b = old.p.join('|'), rb = old.p.slice().reverse().join('|'); if(a === b || a === rb) return;
  save.routeNew[id] = 1; const n = save.stats.routeRooms = Object.keys(save.routeNew).length; grant('route1'); if(n >= 20) grant('route20');
  if(n % ROUTE_N === 0){ save.hints++; unlockedNow.push(`🔀 새 길 찾기 ${n}번째 방! 힌트 +1`); } else unlockedNow.push(`🔀 지난번과 다른 길로 정리했어요 (힌트까지 ${ROUTE_N - n % ROUTE_N}방)`); }
// 이제 혼자서도: 힌트를 쓰고 정리했던 방을 나중에 힌트 없이 다시 정리하면 방마다 한 번, RELEARN_N개마다 힌트 +1
const GRIT_MIN = 3, GRIT_N = 3; // 끈기: 처음부터 다시를 3번 이상 누르고도 끝내 정리한 판. 3판마다 힌트 +1
function addGrit(){ if(restarts < GRIT_MIN) return; const n = save.stats.grits = (save.stats.grits || 0) + 1; save.stats.gritBest = Math.max(save.stats.gritBest || 0, restarts); grant('grit1'); if(n >= 15) grant('grit15');
  if(n % GRIT_N === 0){ save.hints++; unlockedNow.push(`💪 끈기! ${restarts}번 다시 하고 끝내 정리했어요 · 힌트 +1 (${n}판째)`); } else unlockedNow.push(`💪 끈기! ${restarts}번 다시 하고 끝내 정리했어요 (힌트까지 ${GRIT_N - n % GRIT_N}판)`); }
const LONG_N = 3, LONG_RUN = 5; // 쭉 뻗은 길: 같은 방향으로 5걸음 넘게(한 줄 6칸) 쭉 이어 간 길로 정리하면 방마다 처음 한 번. 3방마다 힌트 +1
function longRun(){ let best = 0, run = 0, pd = null; for(let i = 1; i < path.length; i++){ const [ax, ay] = parse(path[i - 1]), [bx, by] = parse(path[i]); if(Math.abs(bx - ax) + Math.abs(by - ay) !== 1){ run = 0; pd = null; continue; } const d = (bx - ax) + ',' + (by - ay); run = d === pd ? run + 1 : 1; pd = d; if(run > best) best = run; } return best; }
function addLong(id){ const r = longRun(); if(r < LONG_RUN) return; save.stats.longBest = Math.max(save.stats.longBest || 0, r); save.longRooms = save.longRooms || {}; if(save.longRooms[id]) return; save.longRooms[id] = 1; const n = save.stats.longRooms = Object.keys(save.longRooms).length; grant('long1'); if(n >= 12) grant('long12');
  if(n % LONG_N === 0){ save.hints++; unlockedNow.push(`🛤️ 쭉 뻗은 길! 한 방향으로 ${r}걸음 내달렸어요 · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🛤️ 쭉 뻗은 길! 한 방향으로 ${r}걸음 내달렸어요 (${n}번째 방 · 힌트까지 ${LONG_N - n % LONG_N}방)`); }
const BAL_MIN = 16, BAL_TURNS = 4, BAL_N = 2; // 균형 잡힌 길: 16칸 넘는 방에서 왼쪽으로 꺾은 수와 오른쪽으로 꺾은 수가 똑같은(각 2번 이상) 길로 정리하면 방마다 처음 한 번. 2방마다 힌트 +1
function turnLR(){ let l = 0, r = 0, pd = null; for(let i = 1; i < path.length; i++){ const [ax, ay] = parse(path[i - 1]), [bx, by] = parse(path[i]), dx = bx - ax, dy = by - ay; if(Math.abs(dx) + Math.abs(dy) !== 1){ pd = null; continue; } if(pd && (pd[0] !== dx || pd[1] !== dy)){ const c = pd[0] * dy - pd[1] * dx; if(c > 0) r++; else if(c < 0) l++; } pd = [dx, dy]; } return [l, r]; }
function addBal(id){ if(path.length < BAL_MIN) return; const [l, r] = turnLR(); if(l !== r || l + r < BAL_TURNS) return; save.balRooms = save.balRooms || {}; if(save.balRooms[id]) return; save.balRooms[id] = 1; const n = save.stats.balRooms = Object.keys(save.balRooms).length; grant('bal1'); if(n >= 8) grant('bal8');
  if(n % BAL_N === 0){ save.hints++; unlockedNow.push(`⚖️ 균형 잡힌 길! 왼쪽 ${l}번·오른쪽 ${r}번 · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`⚖️ 균형 잡힌 길! 왼쪽 ${l}번·오른쪽 ${r}번 꺾었어요 (${n}번째 방 · 힌트까지 ${BAL_N - n % BAL_N}방)`); }
const SPIRAL_RUN = 5, SPIRAL_N = 3; // 소용돌이 길: 반대쪽으로 꺾지 않고 같은 쪽으로만 5번 넘게 이어 꺾은 길로 정리하면 방마다 처음 한 번. 3방마다 힌트 +1
function spiralRun(){ let best = 0, run = 0, sg = 0, pd = null; for(let i = 1; i < path.length; i++){ const [ax, ay] = parse(path[i - 1]), [bx, by] = parse(path[i]), dx = bx - ax, dy = by - ay; if(Math.abs(dx) + Math.abs(dy) !== 1){ run = 0; pd = null; continue; } if(pd && (pd[0] !== dx || pd[1] !== dy)){ const c = Math.sign(pd[0] * dy - pd[1] * dx); if(c !== 0){ run = c === sg ? run + 1 : 1; sg = c; if(run > best) best = run; } } pd = [dx, dy]; } return best; }
function addSpiral(id){ const r = spiralRun(); if(r < SPIRAL_RUN) return; save.stats.spiralBest = Math.max(save.stats.spiralBest || 0, r); save.spiralRooms = save.spiralRooms || {}; if(save.spiralRooms[id]) return; save.spiralRooms[id] = 1; const n = save.stats.spiralRooms = Object.keys(save.spiralRooms).length; grant('spiral1'); if(n >= 10) grant('spiral10');
  if(n % SPIRAL_N === 0){ save.hints++; unlockedNow.push(`🌀 소용돌이 길! 한쪽으로만 ${r}번 이어 꺾었어요 · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🌀 소용돌이 길! 한쪽으로만 ${r}번 이어 꺾었어요 (${n}번째 방 · 힌트까지 ${SPIRAL_N - n % SPIRAL_N}방)`); }
const MOW_ROWS = 3, MOW_N = 2; // 잔디 깎기 길: 2칸 넘게 곧게 → 옆으로 1칸 → 반대로 2칸 넘게 …를 같은 옆 방향으로 3줄 넘게 이어 정리하면 방마다 처음 한 번. 2방마다 힌트 +1
function mowRows(){ const seg = []; for(let i = 1; i < path.length; i++){ const [ax, ay] = parse(path[i - 1]), [bx, by] = parse(path[i]), dx = bx - ax, dy = by - ay; if(Math.abs(dx) + Math.abs(dy) !== 1){ seg.push(null); continue; } const l = seg[seg.length - 1]; if(l && l.dx === dx && l.dy === dy) l.n++; else seg.push({dx, dy, n:1}); }
  let best = 0; for(let i = 0; i < seg.length; i++){ const a = seg[i]; if(!a || a.n < 2) continue; let rows = 1, j = i, dir = a; while(j + 2 < seg.length){ const s1 = seg[j + 1], s2 = seg[j + 2]; if(!s1 || !s2 || s1.n !== 1 || s1.dx * dir.dx + s1.dy * dir.dy !== 0 || s2.n < 2 || s2.dx !== -dir.dx || s2.dy !== -dir.dy) break; if(rows > 1 && (s1.dx !== seg[i + 1].dx || s1.dy !== seg[i + 1].dy)) break; rows++; dir = s2; j += 2; } if(rows > best) best = rows; } return best; }
function addMow(id){ const r = mowRows(); if(r < MOW_ROWS) return; save.stats.mowBest = Math.max(save.stats.mowBest || 0, r); save.mowRooms = save.mowRooms || {}; if(save.mowRooms[id]) return; save.mowRooms[id] = 1; const n = save.stats.mowRooms = Object.keys(save.mowRooms).length; grant('mow1'); if(n >= 6) grant('mow6');
  if(n % MOW_N === 0){ save.hints++; unlockedNow.push(`🚜 잔디 깎기 길! ${r}줄을 나란히 오갔어요 · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🚜 잔디 깎기 길! ${r}줄을 나란히 오갔어요 (${n}번째 방 · 힌트까지 ${MOW_N - n % MOW_N}방)`); }
const FIN_N = 5, FIN_GAP = 3, FIN_MIN = 12, FIN_HINT = 3; // 막판 스퍼트: 12칸 넘는 방에서 마지막 5걸음을 모두 0.1~0.3초 간격으로 몰아치고, 그 앞 걸음 평균은 0.3초보다 느렸던 판. 3판마다 힌트 +1
function sprintGaps(){ const n = path.length; if(n < FIN_MIN) return null; const ts = pathT.slice(0, n); const g = []; for(let i = 1; i < n; i++) g.push((ts[i] || 0) - (ts[i - 1] || 0)); const last = g.slice(-FIN_N), early = g.slice(1, -FIN_N); if(last.length < FIN_N || early.length < 3) return null; const avg = early.reduce((a, b) => a + b, 0) / early.length; return {last, avg}; }
function addSprint(){ const r = sprintGaps(); if(!r) return; if(!(r.avg >= FIN_GAP) || !r.last.every(x => x >= 1 && x <= FIN_GAP)) return; const n = save.stats.sprints = (save.stats.sprints || 0) + 1; grant('fin1'); if(n >= 15) grant('fin15'); const sec = (r.last.reduce((a, b) => a + b, 0) / 10).toFixed(1);
  if(n % FIN_HINT === 0){ save.hints++; unlockedNow.push(`🏁 막판 스퍼트! 마지막 ${FIN_N}걸음을 ${sec}초 만에 몰아쳤어요 · 힌트 +1 (${n}판째)`); } else unlockedNow.push(`🏁 막판 스퍼트! 마지막 ${FIN_N}걸음을 ${sec}초 만에 몰아쳤어요 (${n}판째 · 힌트까지 ${FIN_HINT - n % FIN_HINT}판)`); }
const RETRACE_MIN = 3, RETRACE_N = 3; // 되짚어 정리: 다시 하기·힌트 없이 되돌리기만 3번 넘게 써서 길을 고쳐 끝까지 정리한 판. 3판마다 힌트 +1 (끈기는 처음부터 다시)
function addRetrace(){ if(undos < RETRACE_MIN || restarts > 0 || hintsUsed > 0) return; const n = save.stats.retraces = (save.stats.retraces || 0) + 1; save.stats.retraceBest = Math.max(save.stats.retraceBest || 0, undos); grant('retrace1'); if(n >= 15) grant('retrace15');
  if(n % RETRACE_N === 0){ save.hints++; unlockedNow.push(`⏪ 되짚어 정리! 되돌리기 ${undos}번으로 길을 고쳐 끝냈어요 · 힌트 +1 (${n}판째)`); } else unlockedNow.push(`⏪ 되짚어 정리! 되돌리기 ${undos}번으로 길을 고쳐 끝냈어요 (힌트까지 ${RETRACE_N - n % RETRACE_N}판)`); }
const HALF_MIN = 12, HALF_N = 3; // 반반 정리: 방을 가운데 줄로 반 나눠(가로나 세로) 한쪽을 다 정리한 뒤 다른 쪽으로 딱 한 번만 건너가면 방마다 처음 한 번, 3방마다 힌트 +1
function halfSplit(p){ if(!p) p = path; if(p.length < HALF_MIN) return ''; const cs = [...L.cells.keys()].map(parse), xs = cs.map(c => c[0]), ys = cs.map(c => c[1]);
  const test = (vals, ax) => { const lo = Math.min(...vals), hi = Math.max(...vals); if(hi - lo < 3) return false; const mid = (lo + hi) / 2; let last = -1, sw = 0; for(const k of p){ const v = parse(k)[ax]; const sd = v < mid ? 0 : v > mid ? 1 : -1; if(sd < 0) continue; if(last >= 0 && sd !== last) sw++; last = sd; } return sw === 1; };
  return test(xs, 0) ? '세로' : test(ys, 1) ? '가로' : ''; }
function addHalf(id){ const h = halfSplit(); if(!h) return; save.halfRooms = save.halfRooms || {}; if(save.halfRooms[id]) return; save.halfRooms[id] = 1; const n = save.stats.halfRooms = Object.keys(save.halfRooms).length; grant('half1'); if(n >= 10) grant('half10');
  if(n % HALF_N === 0){ save.hints++; unlockedNow.push(`✂️ 반반 정리! 방을 ${h}로 반 나눠 한쪽씩 끝냈어요 · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`✂️ 반반 정리! 방을 ${h}로 반 나눠 한쪽씩 끝냈어요 (${n}번째 방 · 힌트까지 ${HALF_N - n % HALF_N}방)`); }
const PLAN_MIN = 12, PLAN_T = 30, PLAN_GAP = 15, PLAN_N = 3; // 머릿속 설계: 첫걸음까지 3초 넘게 생각하고(데시초 30), 그 뒤로는 되돌리기 없이 1.5초 넘게 멈추지 않고 끝까지 · 3판마다 힌트 +1 (숨 고르고 정리는 도중 멈춤)
function planRun(){ if(path.length < PLAN_MIN || undos > 0) return null; const t = pathT.slice(0, path.length); if(!(t[1] >= PLAN_T)) return null; let mx = 0; for(let i = 2; i < t.length; i++) mx = Math.max(mx, t[i] - t[i - 1]); return mx <= PLAN_GAP ? {first:t[1], run:t[t.length - 1] - t[1]} : null; }
const ACC_MIN = 15, ACC_K = .6, ACC_SLOW = 3, ACC_N = 3; // 점점 빠르게: 첫걸음 뒤 걸음 간격을 셋으로 나눠 평균이 갈수록 줄고, 마지막이 처음의 60% 이하(처음 평균 0.3초 이상) · 3판마다 힌트 +1
function accelRun(){ if(path.length < ACC_MIN) return null; const t = pathT.slice(0, path.length), g = []; for(let i = 2; i < t.length; i++) g.push(t[i] - t[i - 1]); const k = Math.floor(g.length / 3); if(k < 3) return null;
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length, a1 = avg(g.slice(0, k)), a2 = avg(g.slice(k, g.length - k)), a3 = avg(g.slice(g.length - k));
  return a1 >= ACC_SLOW && a1 > a2 && a2 > a3 && a3 <= a1 * ACC_K ? [a1, a2, a3] : null; }
const TWIN_N = 2; // 쌍둥이 기록: 바로 전에 정리한 다른 방과 같은 초(내림)로 정리하면 기록 · 2번마다 힌트 +1
function addTwin(id, secs){ const f = Math.floor(secs), q = save.twinLast; save.twinLast = {id, s:f}; if(!q || q.id === id || q.s !== f) return; const n = save.stats.twins = (save.stats.twins || 0) + 1; grant('twin1'); if(n >= 10) grant('twin10');
  if(n % TWIN_N === 0){ save.hints++; unlockedNow.push(`👯 쌍둥이 기록! 두 방 모두 ${f}초 · 힌트 +1 (${n}번째)`); } else unlockedNow.push(`👯 쌍둥이 기록! 두 방 모두 ${f}초 (${n}번째 · 힌트까지 ${TWIN_N - n % TWIN_N}번)`); }
function addAccel(){ const r = accelRun(); if(!r) return; const n = save.stats.accels = (save.stats.accels || 0) + 1; grant('accel1'); if(n >= 15) grant('accel15'); const tx = r.map(v => (v / 10).toFixed(2) + '초').join(' → ');
  if(n % ACC_N === 0){ save.hints++; unlockedNow.push(`🚀 점점 빠르게! ${tx} · 힌트 +1 (${n}판째)`); } else unlockedNow.push(`🚀 점점 빠르게! ${tx} (${n}판째 · 힌트까지 ${ACC_N - n % ACC_N}판)`); }
function addPlan(){ const r = planRun(); if(!r) return; const n = save.stats.plans = (save.stats.plans || 0) + 1; grant('plan1'); if(n >= 15) grant('plan15'); const tx = `${(r.first / 10).toFixed(1)}초 생각하고 ${(r.run / 10).toFixed(1)}초 만에 한 번에`;
  if(n % PLAN_N === 0){ save.hints++; unlockedNow.push(`🧠 머릿속 설계! ${tx} · 힌트 +1 (${n}판째)`); } else unlockedNow.push(`🧠 머릿속 설계! ${tx} (${n}판째 · 힌트까지 ${PLAN_N - n % PLAN_N}판)`); }
const MID_MIN = 12, MID_N = 3; // 한가운데 반환점: 12칸 넘는 길에서 절반째 칸이 방(길이 지난 칸들) 가로·세로 한가운데(0.5칸 안)면 방마다 처음 한 번, 3방마다 힌트 +1
function midCenter(p){ if(!p) p = path; if(p.length < MID_MIN) return null; const pts = p.map(parse), xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, i = Math.floor((pts.length - 1) / 2), m = pts[i]; return Math.abs(m[0] - cx) <= .5 && Math.abs(m[1] - cy) <= .5 ? i + 1 : null; }
function addMid(id){ const k = midCenter(); if(!k) return; save.midRooms = save.midRooms || {}; if(save.midRooms[id]) return; save.midRooms[id] = 1; const n = save.stats.midRooms = Object.keys(save.midRooms).length; grant('mid1'); if(n >= 10) grant('mid10');
  if(n % MID_N === 0){ save.hints++; unlockedNow.push(`🪃 한가운데 반환점! ${k}걸음째에 방 한가운데 · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🪃 한가운데 반환점! ${k}걸음째에 방 한가운데 (${n}번째 방 · 힌트까지 ${MID_N - n % MID_N}방)`); }
const WAIST_RUN = 4, WAIST_MIN = 12, WAIST_N = 3; // 곧은 허리: 12칸 넘는 길에서 가장 긴 곧은 마디(4칸 넘게)가 길 가운데 3분의 1 안에 통째로 들어가면 방마다 처음 한 번, 3방마다 힌트 +1 (쭉 뻗은 길은 위치 상관없이 5칸, 곧은 골인은 끝)
function waistRun(p){ if(!p) p = path; if(p.length < WAIST_MIN) return null; const ds = []; for(let i = 1; i < p.length; i++){ const [a, b] = parse(p[i - 1]), [x, y] = parse(p[i]); ds.push(Math.abs(x - a) + Math.abs(y - b) === 1 ? (x - a) + ',' + (y - b) : 'j' + i); }
  const n = ds.length; let best = 0, bs = 0, c = 1, st = 0; for(let i = 1; i <= n; i++){ if(i < n && ds[i] === ds[i - 1]) c++; else { if(c > best){ best = c; bs = st; } st = i; c = 1; } }
  return best >= WAIST_RUN && bs >= n / 3 && bs + best <= 2 * n / 3 + 1 ? {len:best, at:bs + 1} : null; }
function addWaist(id){ const r = waistRun(); if(!r) return; save.waistRooms = save.waistRooms || {}; if(save.waistRooms[id]) return; save.waistRooms[id] = 1; const n = save.stats.waistRooms = Object.keys(save.waistRooms).length; grant('waist1'); if(n >= 10) grant('waist10'); const t = `${r.at}걸음째부터 ${r.len}칸 곧게`;
  if(n % WAIST_N === 0){ save.hints++; unlockedNow.push(`🎋 곧은 허리! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🎋 곧은 허리! ${t} (${n}번째 방 · 힌트까지 ${WAIST_N - n % WAIST_N}방)`); }
const GOAL_RUN = 3, GOAL_MIN = 12, GOAL_N = 3, GOAL_AR = {'0,-1':'↑', '0,1':'↓', '-1,0':'←', '1,0':'→'}; // 곧은 골인: 12칸 넘는 길의 마지막 세 걸음 넘게가 같은 방향이면 방마다 처음 한 번, 3방마다 힌트 +1 (쭉 뻗은 길은 어디든 5칸, 수미상관은 첫·끝 한 걸음)
function goalRun(p){ if(!p) p = path; if(p.length < GOAL_MIN) return null; const st = i => { const [a, b] = parse(p[i - 1]), [x, y] = parse(p[i]); return (x - a) + ',' + (y - b); }; const last = st(p.length - 1); if(!GOAL_AR[last]) return null; let n = 1; for(let i = p.length - 2; i >= 1 && st(i) === last; i--) n++; return n >= GOAL_RUN ? {n, d:GOAL_AR[last]} : null; }
function addGoal(id){ const r = goalRun(); if(!r) return; save.goalRooms = save.goalRooms || {}; if(save.goalRooms[id]) return; save.goalRooms[id] = 1; const n = save.stats.goalRooms = Object.keys(save.goalRooms).length; grant('goal1'); if(n >= 10) grant('goal10'); const t = `마지막 ${r.n}걸음 ${r.d}`;
  if(n % GOAL_N === 0){ save.hints++; unlockedNow.push(`🏹 곧은 골인! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🏹 곧은 골인! ${t} (${n}번째 방 · 힌트까지 ${GOAL_N - n % GOAL_N}방)`); }
const SEG_RUN = 3, SEG_MIN = 2, SEG_N = 3; // 고른 마디: 꺾을 때까지 곧게 간 칸 수(마디)가 2칸 넘게 같은 마디를 3번 연달아 밟으면 방마다 처음 한 번, 3방마다 힌트 +1 (잔디 깎기는 왕복 줄, 쭉 뻗은 길은 한 마디 길이)
function segRun(p){ if(!p) p = path; const seg = []; let pd = null, c = 0; for(let i = 1; i < p.length; i++){ const [a, b] = parse(p[i - 1]), [x, y] = parse(p[i]), d = Math.abs(x - a) + Math.abs(y - b) === 1 ? (x - a) + ',' + (y - b) : null; if(d && d === pd) c++; else { if(c) seg.push(pd ? c : 0); c = d ? 1 : 0; } pd = d; } if(c) seg.push(c);
  let best = null, r = 1; for(let i = 1; i < seg.length; i++){ if(seg[i] === seg[i - 1] && seg[i] >= SEG_MIN){ r++; if(!best || r > best.n) best = {n:r, len:seg[i]}; } else r = 1; } return best && best.n >= SEG_RUN ? best : null; }
const STR_RUN = 3, STR_TOP = 3, STR_MIN = 12, STR_N = 3; // 늘어나는 마디: 12칸 넘는 길에서 곧은 마디 길이가 3번 연달아 점점 길어지고(예: 1·2·3) 마지막이 3칸 넘으면 방마다 처음 한 번, 3방마다 힌트 +1
function stretchRun(p){ if(!p) p = path; if(p.length < STR_MIN) return null; const seg = []; let pd = null, c = 0; for(let i = 1; i < p.length; i++){ const [a, b] = parse(p[i - 1]), [x, y] = parse(p[i]), d = Math.abs(x - a) + Math.abs(y - b) === 1 ? (x - a) + ',' + (y - b) : null; if(d && d === pd) c++; else { if(c) seg.push(pd ? c : 0); c = d ? 1 : 0; } pd = d; } if(c) seg.push(c);
  let best = null, r = 1; for(let i = 1; i < seg.length; i++){ if(seg[i - 1] > 0 && seg[i] > seg[i - 1]){ r++; if(r >= STR_RUN && seg[i] >= STR_TOP && (!best || r > best.n)) best = {n:r, lens:seg.slice(i - r + 1, i + 1)}; } else r = 1; } return best; }
const PAL_W = 7, PAL_MIN = 12, PAL_N = 3; // 앞뒤 같은 마디: 12칸 넘는 길에서 곧은 마디 길이 일곱 개가 앞으로 읽어도 뒤로 읽어도 같으면(예: 1·1·2·3·2·1·1) 방마다 처음 한 번, 3방마다 힌트 +1
function palinRun(p){ if(!p) p = path; if(p.length < PAL_MIN) return null; const seg = []; let pd = null, c = 0; for(let i = 1; i < p.length; i++){ const [a, b] = parse(p[i - 1]), [x, y] = parse(p[i]), d = Math.abs(x - a) + Math.abs(y - b) === 1 ? (x - a) + ',' + (y - b) : null; if(d && d === pd) c++; else { if(c) seg.push(pd ? c : 0); c = d ? 1 : 0; } pd = d; } if(c) seg.push(c);
  for(let i = 0; i + PAL_W <= seg.length; i++){ const t = seg.slice(i, i + PAL_W); if(t.includes(0) || new Set(t).size < 2) continue; let ok = true; for(let k = 0; k < PAL_W >> 1; k++) if(t[k] !== t[PAL_W - 1 - k]) ok = false; if(ok) return {lens:t, at:i + 1}; } return null; }
const WAVE_RUN = 3, WAVE_SEG = 2, WAVE_MIN = 12, WAVE_N = 3; // 물결 길: 12칸 넘는 길에서 왼쪽·오른쪽을 번갈아 3번 넘게 꺾고, 꺾는 사이 곧은 마디가 2칸 넘게 이어지면(뱀처럼 넘실) 방마다 처음 한 번, 3방마다 힌트 +1 — 걸음마다 꺾는 구불구불 길·같은 쪽으로 도는 잔디 깎기와 다름
function waveRun(p){ if(!p) p = path; if(p.length < WAVE_MIN) return null; const seg = []; let pd = null; for(let i = 1; i < p.length; i++){ const [a, b] = parse(p[i - 1]), [x, y] = parse(p[i]), dx = x - a, dy = y - b; if(Math.abs(dx) + Math.abs(dy) !== 1){ seg.push(null); pd = null; continue; } if(pd && pd[0] === dx && pd[1] === dy) seg[seg.length - 1].n++; else seg.push({d:[dx, dy], n:1}); pd = [dx, dy]; }
  let best = 0, r = 0, ps = 0; for(let i = 1; i < seg.length; i++){ const A = seg[i - 1], B = seg[i]; if(!A || !B){ r = 0; ps = 0; continue; } const c = A.d[0] * B.d[1] - A.d[1] * B.d[0]; if(!c){ r = 0; ps = 0; continue; } const sg = c > 0 ? 1 : -1; if(r && sg === -ps && A.n >= WAVE_SEG) r++; else r = 1; ps = sg; best = Math.max(best, r); } return best >= WAVE_RUN ? {n:best} : null; }
const SMOOTH_K = .45, SMOOTH_MIN = 12, SMOOTH_N = 3; // 부드러운 길: 12칸 넘는 길에서 꺾은 횟수가 걸음 수의 45% 아래면(덜 꺾고 길게 미끄러지듯) 방마다 처음 한 번, 3방마다 힌트 +1
function smoothRun(p){ if(!p) p = path; if(p.length < SMOOTH_MIN) return null; let t = 0, pd = null; for(let i = 1; i < p.length; i++){ const [a, b] = parse(p[i - 1]), [x, y] = parse(p[i]); if(Math.abs(x - a) + Math.abs(y - b) !== 1){ pd = null; continue; } const d = (x - a) + ',' + (y - b); if(pd && d !== pd) t++; pd = d; } const st = p.length - 1; return t <= st * SMOOTH_K ? {t, st, pct:Math.round(t / st * 100)} : null; }
function addSmooth(id){ const r = smoothRun(); if(!r) return; save.smoothRooms = save.smoothRooms || {}; if(save.smoothRooms[id]) return; save.smoothRooms[id] = 1; const n = save.stats.smoothRooms = Object.keys(save.smoothRooms).length; grant('smooth1'); if(n >= 10) grant('smooth10'); const t = `${r.st}걸음에 ${r.t}번만 꺾음`;
  if(n % SMOOTH_N === 0){ save.hints++; unlockedNow.push(`🍃 부드러운 길! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🍃 부드러운 길! ${t} (${n}번째 방 · 힌트까지 ${SMOOTH_N - n % SMOOTH_N}방)`); }
const DIAG_MIN = 12, DIAG_TOL = 1, DIAG_N = 3; // 대각선 횡단: 12칸 넘는 길이 지나간 칸들의 네모 테두리 한 모서리(1칸 안)에서 시작해 맞은편 모서리(1칸 안)에서 끝나면 방마다 처음 한 번, 3방마다 힌트 +1
function diagRun(p){ if(!p) p = path; if(p.length < DIAG_MIN) return null; const P = p.map(parse), xs = P.map(q => q[0]), ys = P.map(q => q[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); if(x1 - x0 < 2 || y1 - y0 < 2) return null; const s = P[0], e = P[P.length - 1], near = (a, cx, cy) => Math.abs(a[0] - cx) <= DIAG_TOL && Math.abs(a[1] - cy) <= DIAG_TOL;
  for(const [cx, cy, ox, oy, ar] of [[x0, y0, x1, y1, '↘'], [x1, y0, x0, y1, '↙'], [x0, y1, x1, y0, '↗'], [x1, y1, x0, y0, '↖']]) if(near(s, cx, cy) && near(e, ox, oy)) return {ar, w:x1 - x0 + 1, h:y1 - y0 + 1}; return null; }
function addDiag(id){ const r = diagRun(); if(!r) return; save.diagRooms = save.diagRooms || {}; if(save.diagRooms[id]) return; save.diagRooms[id] = 1; const n = save.stats.diagRooms = Object.keys(save.diagRooms).length; grant('diag1'); if(n >= 10) grant('diag10'); const t = `${r.w}×${r.h} 방을 ${r.ar} 방향으로 가로질렀어요`;
  if(n % DIAG_N === 0){ save.hints++; unlockedNow.push(`↘️ 대각선 횡단! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`↘️ 대각선 횡단! ${t} (${n}번째 방 · 힌트까지 ${DIAG_N - n % DIAG_N}방)`); }
const PATROL_MIN = 12, PATROL_N = 3; // 부지런한 순찰: 12칸 넘는 길의 앞 절반(올림) 안에 길 칸 네모의 맨 위·아래·왼쪽·오른쪽 줄을 모두 밟으면 방마다 처음 한 번, 3방마다 힌트 +1
function patrolRun(p){ if(!p) p = path; if(p.length < PATROL_MIN) return null; const P = p.map(parse), xs = P.map(q => q[0]), ys = P.map(q => q[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); if(x1 - x0 < 2 || y1 - y0 < 2) return null;
  const seen = {}; const lim = Math.ceil(P.length / 2); for(let i = 0; i < lim; i++){ const [x, y] = P[i]; if(x === x0) seen.l = 1; if(x === x1) seen.r = 1; if(y === y0) seen.t = 1; if(y === y1) seen.b = 1; if(seen.l && seen.r && seen.t && seen.b) return {at:i + 1, n:P.length}; } return null; }
function addPatrol(id){ const r = patrolRun(); if(!r) return; save.patrolRooms = save.patrolRooms || {}; if(save.patrolRooms[id]) return; save.patrolRooms[id] = 1; const n = save.stats.patrolRooms = Object.keys(save.patrolRooms).length; grant('patrol1'); if(n >= 10) grant('patrol10'); const t = `${r.n}칸 중 ${r.at}걸음 만에 네 벽을 다 밟았어요`;
  if(n % PATROL_N === 0){ save.hints++; unlockedNow.push(`🚶 부지런한 순찰! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🚶 부지런한 순찰! ${t} (${n}번째 방 · 힌트까지 ${PATROL_N - n % PATROL_N}방)`); }
const HANDS_MIN = 12, HANDS_TURNS = 6, HANDS_N = 3; // 왼손 오른손 길: 12칸 넘는 길에서 왼쪽 꺾음 수 = 오른쪽 꺾음 수(합 6번 넘게)면 방마다 처음 한 번, 3방마다 힌트 +1 — 물결(번갈아 꺾기)과 달리 순서는 상관없어요
function handsRun(p){ if(!p) p = path; if(p.length < HANDS_MIN) return null; let pd = null, l = 0, r = 0; for(let i = 1; i < p.length; i++){ const [a, b] = parse(p[i - 1]), [x, y] = parse(p[i]); if(Math.abs(x - a) + Math.abs(y - b) !== 1){ pd = null; continue; } const d = [x - a, y - b]; if(pd && (pd[0] !== d[0] || pd[1] !== d[1])){ const c = pd[0] * d[1] - pd[1] * d[0]; if(c > 0) l++; else if(c < 0) r++; } pd = d; }
  return l === r && l + r >= HANDS_TURNS ? {l, r} : null; }
function addHands(id){ const r = handsRun(); if(!r) return; save.handsRooms = save.handsRooms || {}; if(save.handsRooms[id]) return; save.handsRooms[id] = 1; const n = save.stats.handsRooms = Object.keys(save.handsRooms).length; grant('hands1'); if(n >= 10) grant('hands10'); const t = `왼쪽 ${r.l}번 · 오른쪽 ${r.r}번`;
  if(n % HANDS_N === 0){ save.hints++; unlockedNow.push(`🙌 왼손 오른손 길! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🙌 왼손 오른손 길! ${t} (${n}번째 방 · 힌트까지 ${HANDS_N - n % HANDS_N}방)`); }
const FAR_MIN = 12, FAR_D = 4, FAR_N = 3; // 가장 먼 곳에서 끝: 12칸 넘는 길의 마지막 칸이 출발 칸에서 가로+세로 칸 수로 가장 먼 칸(4칸 넘게, 같은 거리 여럿이면 그중 하나)이면 방마다 처음 한 번, 3방마다 힌트 +1
function farRun(p){ if(!p) p = path; if(p.length < FAR_MIN) return null; const [sx, sy] = parse(p[0]); let md = 0; for(const k of p){ const [x, y] = parse(k); md = Math.max(md, Math.abs(x - sx) + Math.abs(y - sy)); } const [ex, ey] = parse(p[p.length - 1]), d = Math.abs(ex - sx) + Math.abs(ey - sy); return d === md && d >= FAR_D ? {d} : null; }
function addFar(id){ const r = farRun(); if(!r) return; save.farRooms = save.farRooms || {}; if(save.farRooms[id]) return; save.farRooms[id] = 1; const n = save.stats.farRooms = Object.keys(save.farRooms).length; grant('far1'); if(n >= 10) grant('far10'); const t = `출발에서 ${r.d}칸 떨어진 가장 먼 칸`;
  if(n % FAR_N === 0){ save.hints++; unlockedNow.push(`🛫 가장 먼 곳에서 끝! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🛫 가장 먼 곳에서 끝! ${t} (${n}번째 방 · 힌트까지 ${FAR_N - n % FAR_N}방)`); }
const ALIGN_MIN = 12, ALIGN_GAP = 2, ALIGN_N = 3; // 나란한 출발과 도착: 12칸 넘는 길의 끝 칸이 출발 칸과 같은 가로줄이나 세로줄(2칸 넘게 떨어짐)이면 방마다 처음 한 번, 3방마다 힌트 +1
function alignRun(p){ if(!p) p = path; if(p.length < ALIGN_MIN) return null; const [a, b] = parse(p[0]), [x, y] = parse(p[p.length - 1]); if(a === x && Math.abs(b - y) >= ALIGN_GAP) return {ax:'세로줄', d:Math.abs(b - y)}; if(b === y && Math.abs(a - x) >= ALIGN_GAP) return {ax:'가로줄', d:Math.abs(a - x)}; return null; }
const CORE_MIN = 12, CORE_W = 3, CORE_N = 3; // 한가운데 골인: 12칸 넘는 길이 지나간 칸 네모(가로·세로 3칸 넘게)의 한가운데 칸(±반 칸)에서 끝나면 방마다 처음 한 번, 3방마다 힌트 +1
function coreRun(p){ if(!p) p = path; if(p.length < CORE_MIN) return null; const cs = p.map(parse), xs = cs.map(c => c[0]), ys = cs.map(c => c[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); if(x1 - x0 + 1 < CORE_W || y1 - y0 + 1 < CORE_W) return null; const [x, y] = cs[cs.length - 1]; if(Math.abs(x - (x0 + x1) / 2) <= .5 && Math.abs(y - (y0 + y1) / 2) <= .5) return {w:x1 - x0 + 1, h:y1 - y0 + 1}; return null; }
function addCore(id){ const r = coreRun(); if(!r) return; save.coreRooms = save.coreRooms || {}; if(save.coreRooms[id]) return; save.coreRooms[id] = 1; const n = save.stats.coreRooms = Object.keys(save.coreRooms).length; grant('core1'); if(n >= 10) grant('core10'); const t = `${r.w}×${r.h} 방 한가운데에서 끝`;
  if(n % CORE_N === 0){ save.hints++; unlockedNow.push(`🌼 한가운데 골인! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🌼 한가운데 골인! ${t} (${n}번째 방 · 힌트까지 ${CORE_N - n % CORE_N}방)`); }
const VARY_MIN = 12, VARY_W = 4, VARY_N = 3; // 제각각 네 마디: 12칸 넘는 길에서 이어진 곧은 마디 넷의 길이가 모두 다르면(예: 1·3·2·4) 방마다 처음 한 번, 3방마다 힌트 +1 — 고른 마디의 반대
function varyRun(p){ if(!p) p = path; if(p.length < VARY_MIN) return null; const cs = p.map(parse), seg = []; let pd = null, c = 0; for(let i = 1; i < cs.length; i++){ const d = (cs[i][0] - cs[i - 1][0]) + ',' + (cs[i][1] - cs[i - 1][1]); if(d === pd) c++; else { if(c) seg.push(c); c = 1; } pd = d; } if(c) seg.push(c);
  for(let i = VARY_W - 1; i < seg.length; i++){ const w = seg.slice(i - VARY_W + 1, i + 1); if(new Set(w).size === VARY_W) return {lens:w.join('·')}; } return null; }
const LAUNCH_MIN = 12, LAUNCH_LEN = 3, LAUNCH_N = 3; // 시원한 첫 마디: 12칸 넘는 길에서 첫 곧은 마디가 3칸 넘고 다른 어느 마디보다 길면(혼자 가장 김) 방마다 처음 한 번, 3방마다 힌트 +1
function launchRun(p){ if(!p) p = path; if(p.length < LAUNCH_MIN) return null; const cs = p.map(parse), seg = []; let pd = null, c = 0; for(let i = 1; i < cs.length; i++){ const d = (cs[i][0] - cs[i - 1][0]) + ',' + (cs[i][1] - cs[i - 1][1]); if(d === pd) c++; else { if(c) seg.push(c); c = 1; } pd = d; } if(c) seg.push(c);
  if(seg.length < 2 || seg[0] < LAUNCH_LEN) return null; const rest = Math.max(...seg.slice(1)); return seg[0] > rest ? {len:seg[0], next:rest} : null; }
function addLaunch(id){ const r = launchRun(); if(!r) return; save.launchRooms = save.launchRooms || {}; if(save.launchRooms[id]) return; save.launchRooms[id] = 1; const n = save.stats.launchRooms = Object.keys(save.launchRooms).length; grant('launch1'); if(n >= 10) grant('launch10'); const t = `첫 마디 ${r.len}칸`;
  if(n % LAUNCH_N === 0){ save.hints++; unlockedNow.push(`💨 시원한 첫 마디! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`💨 시원한 첫 마디! ${t} (${n}번째 방 · 힌트까지 ${LAUNCH_N - n % LAUNCH_N}방)`); }
const ODD_MIN = 12, ODD_SEGS = 6, ODD_N = 3; // 홀수 마디 길: 12칸 넘는 길에서 곧은 마디가 6개 넘고 모든 마디 길이가 홀수(1·3·5…)면 방마다 처음 한 번, 3방마다 힌트 +1
function oddRun(p){ if(!p) p = path; if(p.length < ODD_MIN) return null; const cs = p.map(parse), seg = []; let pd = null, c = 0; for(let i = 1; i < cs.length; i++){ const d = (cs[i][0] - cs[i - 1][0]) + ',' + (cs[i][1] - cs[i - 1][1]); if(d === pd) c++; else { if(c) seg.push(c); c = 1; } pd = d; } if(c) seg.push(c);
  return seg.length >= ODD_SEGS && seg.every(x => x % 2 === 1) ? {segs:seg.length, max:Math.max(...seg)} : null; }
function addOdd(id){ const r = oddRun(); if(!r) return; save.oddRooms = save.oddRooms || {}; if(save.oddRooms[id]) return; save.oddRooms[id] = 1; const n = save.stats.oddRooms = Object.keys(save.oddRooms).length; grant('odd1'); if(n >= 10) grant('odd10'); const t = `마디 ${r.segs}개 모두 홀수`;
  if(n % ODD_N === 0){ save.hints++; unlockedNow.push(`🧮 홀수 마디 길! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🧮 홀수 마디 길! ${t} (${n}번째 방 · 힌트까지 ${ODD_N - n % ODD_N}방)`); }
const SHRINK_MIN = 12, SHRINK_RUN = 4, SHRINK_N = 3; // 잦아드는 마디: 12칸 넘는 길에서 곧은 마디 4개가 연달아 점점 짧아지면(예: 5·3·2·1) 방마다 처음 한 번, 3방마다 힌트 +1 — 늘어나는 마디의 반대
function shrinkRun(p){ if(!p) p = path; if(p.length < SHRINK_MIN) return null; const cs = p.map(parse), seg = []; let pd = null, c = 0; for(let i = 1; i < cs.length; i++){ const d = (cs[i][0] - cs[i - 1][0]) + ',' + (cs[i][1] - cs[i - 1][1]); if(d === pd) c++; else { if(c) seg.push(c); c = 1; } pd = d; } if(c) seg.push(c);
  let run = 1; for(let i = 1; i < seg.length; i++){ if(seg[i] < seg[i - 1]){ run++; if(run >= SHRINK_RUN) return {lens:seg.slice(i - SHRINK_RUN + 1, i + 1)}; } else run = 1; } return null; }
function addShrink(id){ const r = shrinkRun(); if(!r) return; save.shrinkRooms = save.shrinkRooms || {}; if(save.shrinkRooms[id]) return; save.shrinkRooms[id] = 1; const n = save.stats.shrinkRooms = Object.keys(save.shrinkRooms).length; grant('shrink1'); if(n >= 10) grant('shrink10'); const t = `마디 ${r.lens.join('·')}`;
  if(n % SHRINK_N === 0){ save.hints++; unlockedNow.push(`📉 잦아드는 마디! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`📉 잦아드는 마디! ${t} (${n}번째 방 · 힌트까지 ${SHRINK_N - n % SHRINK_N}방)`); }
const DUO_MIN = 12, DUO_SEGS = 5, DUO_N = 3; // 두 가지 보폭: 12칸 넘는 길에서 곧은 마디가 5개 넘고 마디 길이가 딱 두 가지뿐이면 방마다 처음 한 번, 3방마다 힌트 +1
function duoRun(p){ if(!p) p = path; if(p.length < DUO_MIN) return null; const cs = p.map(parse), seg = []; let pd = null, c = 0; for(let i = 1; i < cs.length; i++){ const d = (cs[i][0] - cs[i - 1][0]) + ',' + (cs[i][1] - cs[i - 1][1]); if(d === pd) c++; else { if(c) seg.push(c); c = 1; } pd = d; } if(c) seg.push(c);
  const u = [...new Set(seg)].sort((a, b) => a - b); return seg.length >= DUO_SEGS && u.length === 2 ? {segs:seg.length, lens:u} : null; }
function addDuo(id){ const r = duoRun(); if(!r) return; save.duoRooms = save.duoRooms || {}; if(save.duoRooms[id]) return; save.duoRooms[id] = 1; const n = save.stats.duoRooms = Object.keys(save.duoRooms).length; grant('duo1'); if(n >= 10) grant('duo10'); const t = `마디 ${r.segs}개를 ${r.lens.join('칸·')}칸으로만`;
  if(n % DUO_N === 0){ save.hints++; unlockedNow.push(`✌️ 두 가지 보폭! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`✌️ 두 가지 보폭! ${t} (${n}번째 방 · 힌트까지 ${DUO_N - n % DUO_N}방)`); }
const FULL_MIN = 12, FULL_W = 3, FULL_N = 3; // 꽉 찬 네모: 12칸 넘는 길이 지나간 칸 네모(가로·세로 3칸 넘게)의 모든 칸을 빈틈 없이 밟으면 방마다 처음 한 번, 3방마다 힌트 +1
function fullRun(p){ if(!p) p = path; if(p.length < FULL_MIN) return null; const cs = p.map(parse), xs = cs.map(c => c[0]), ys = cs.map(c => c[1]); const w = Math.max(...xs) - Math.min(...xs) + 1, h = Math.max(...ys) - Math.min(...ys) + 1; if(w < FULL_W || h < FULL_W) return null; return new Set(p).size === w * h ? {w, h} : null; }
const LEAN_MIN = 12, LEAN_N = 3; // 한쪽으로 기운 길: 12칸 넘는 길에서 가로 걸음 ≥ 세로 걸음×2 또는 그 반대면 방마다 처음 한 번, 3방마다 힌트 +1 — 가로세로 반반의 반대
function leanRun(p){ if(!p) p = path; if(p.length < LEAN_MIN) return null; const cs = p.map(parse); let h = 0, v = 0; for(let i = 1; i < cs.length; i++){ if(cs[i][0] !== cs[i - 1][0]) h++; else v++; } return h >= 2 * v ? {axis:'h', h, v} : v >= 2 * h ? {axis:'v', h, v} : null; }
const PEAK_MIN = 12, PEAK_LEN = 2, PEAK_K = 3, PEAK_N = 3; // 세 봉우리 길: 12칸 넘는 길에서 가장 긴 곧은 마디(2칸 넘게)가 3번 넘게 나오면 방마다 처음 한 번, 3방마다 힌트 +1 — 시원한 첫·끝 마디(혼자 가장 긴)의 반대
function peakRun(p){ if(!p) p = path; if(p.length < PEAK_MIN) return null; const cs = p.map(parse), seg = []; let pd = null, c = 0; for(let i = 1; i < cs.length; i++){ const d = (cs[i][0] - cs[i - 1][0]) + ',' + (cs[i][1] - cs[i - 1][1]); if(d === pd) c++; else { if(c) seg.push(c); c = 1; } pd = d; } if(c) seg.push(c);
  const mx = Math.max(...seg), n = seg.filter(x => x === mx).length; return mx >= PEAK_LEN && n >= PEAK_K ? {max:mx, n} : null; }
const CORNER_MIN = 12, CORNER_N = 3; // 모서리에서 모서리로: 12칸 넘는 길이 지나간 칸 테두리 상자의 한 귀퉁이에서 시작해 다른 귀퉁이에서 끝나면 방마다 처음 한 번, 3방마다 힌트 +1 — 비껴 선 귀가(출발 곁)와 달리 상자 끝과 끝
function cornerRun(p){ if(!p) p = path; if(p.length < CORNER_MIN) return null; const cs = p.map(parse), xs = cs.map(c => c[0]), ys = cs.map(c => c[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const at = c => (c[0] === x0 || c[0] === x1) && (c[1] === y0 || c[1] === y1), a = cs[0], b = cs[cs.length - 1]; if(!at(a) || !at(b) || (a[0] === b[0] && a[1] === b[1])) return null; return {w:x1 - x0 + 1, h:y1 - y0 + 1, opp:a[0] !== b[0] && a[1] !== b[1]}; }
const HUB_MIN = 12, HUB_W = 3, HUB_N = 3; // 한가운데서 출발: 12칸 넘는 길이 지나간 칸 네모(가로·세로 3칸 넘게)의 한가운데 칸(±반 칸)에서 시작하면 방마다 처음 한 번, 3방마다 힌트 +1 — 한가운데 골인(끝)의 반대
function hubRun(p){ if(!p) p = path; if(p.length < HUB_MIN) return null; const cs = p.map(parse), xs = cs.map(c => c[0]), ys = cs.map(c => c[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); if(x1 - x0 + 1 < HUB_W || y1 - y0 + 1 < HUB_W) return null; const [x, y] = cs[0]; if(Math.abs(x - (x0 + x1) / 2) <= .5 && Math.abs(y - (y0 + y1) / 2) <= .5) return {w:x1 - x0 + 1, h:y1 - y0 + 1}; return null; }
const HILL_MIN = 12, HILL_N = 3; // 언덕 넘는 마디: 12칸 넘는 길에서 이어진 곧은 마디 다섯 길이가 a<b<c>d>e(오르막 둘·내리막 둘)면 방마다 처음 한 번, 3방마다 힌트 +1 — 늘어나는 마디(오르기만)·잦아드는 마디(내리기만)·앞뒤 같은 마디(대칭)와 달리 '오르다 내리기'
function hillRun(p){ if(!p) p = path; if(p.length < HILL_MIN) return null; const cs = p.map(parse), d = []; for(let i = 1; i < cs.length; i++) d.push((cs[i][0] - cs[i - 1][0]) + ',' + (cs[i][1] - cs[i - 1][1]));
  const sg = []; let c = 1; for(let i = 1; i <= d.length; i++){ if(i < d.length && d[i] === d[i - 1]) c++; else { sg.push(c); c = 1; } }
  for(let i = 0; i + 5 <= sg.length; i++){ const [a, b, m, e, f] = sg.slice(i, i + 5); if(a < b && b < m && m > e && e > f) return {segs:[a, b, m, e, f]}; } return null; }
function addHill(id){ const r = hillRun(); if(!r) return; save.hillRooms = save.hillRooms || {}; if(save.hillRooms[id]) return; save.hillRooms[id] = 1; const n = save.stats.hillRooms = Object.keys(save.hillRooms).length; grant('hill1'); if(n >= 10) grant('hill10');
  const t = r.segs.join('·'); if(n % HILL_N === 0){ save.hints++; unlockedNow.push(`⛰️ 언덕 넘는 마디 ${t}! · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`⛰️ 언덕 넘는 마디 ${t}! (${n}번째 방 · 힌트까지 ${HILL_N - n % HILL_N}방)`); }
const ROUND_MIN = 12, ROUND_N = 3; // 네 귀퉁이 한 바퀴: 12칸 넘는 길에서 지나간 칸 네모의 네 귀퉁이 칸(모두 길 위에 있을 때)을 밟은 차례가 둘레를 따라 한쪽으로 도는 차례(시계 또는 반시계)면 방마다 처음 한 번, 3방마다 힌트 +1 — 모서리에서 모서리로(시작·끝)와 달리 네 귀퉁이를 밟는 '차례'
function roundRun(p){ if(!p) p = path; if(p.length < ROUND_MIN) return null; const cs = p.map(parse), xs = cs.map(c => c[0]), ys = cs.map(c => c[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); if(x1 === x0 || y1 === y0) return null;
  const C = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => p.indexOf(x + ',' + y)); if(C.some(i => i < 0)) return null; const o = [0, 1, 2, 3].sort((a, b) => C[a] - C[b]);
  const cw = o.every((v, i) => !i || (v - o[i - 1] + 4) % 4 === 1), ccw = o.every((v, i) => !i || (o[i - 1] - v + 4) % 4 === 1); return cw || ccw ? {cw, first:o[0]} : null; }
function addRound(id){ const r = roundRun(); if(!r) return; save.roundRooms = save.roundRooms || {}; if(save.roundRooms[id]) return; save.roundRooms[id] = 1; const n = save.stats.roundRooms = Object.keys(save.roundRooms).length; grant('round1'); if(n >= 10) grant('round10');
  const how = r.cw ? '시계 방향' : '반시계 방향'; if(n % ROUND_N === 0){ save.hints++; unlockedNow.push(`🔄 네 귀퉁이 한 바퀴(${how})! · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🔄 네 귀퉁이 한 바퀴(${how})! (${n}번째 방 · 힌트까지 ${ROUND_N - n % ROUND_N}방)`); }
const SPAN_MIN = 12, SPAN_K = 3, SPAN_W = 3, SPAN_N = 3; // 벽에서 벽까지: 12칸 넘는 길에서 지나간 칸 네모의 폭(가로 마디) 또는 높이(세로 마디)를 통째로(3칸 넘게) 가로지르는 곧은 마디가 셋 넘으면 방마다 처음 한 번, 3방마다 힌트 +1 — 잔디 깎기(옆줄로 돌아오기)와 달리 어디서든 끝에서 끝까지
function spanRun(p){ if(!p) p = path; if(p.length < SPAN_MIN) return null; const cs = p.map(parse), xs = cs.map(c => c[0]), ys = cs.map(c => c[1]); const W = Math.max(...xs) - Math.min(...xs), H = Math.max(...ys) - Math.min(...ys); let n = 0, c = 1;
  for(let i = 2; i <= cs.length; i++){ const dx = cs[i - 1][0] - cs[i - 2][0]; const same = i < cs.length && cs[i][0] - cs[i - 1][0] === dx && cs[i][1] - cs[i - 1][1] === cs[i - 1][1] - cs[i - 2][1]; if(same){ c++; continue; } if((dx && c === W && W >= SPAN_W) || (!dx && c === H && H >= SPAN_W)) n++; c = 1; }
  return n >= SPAN_K ? {n, w:W + 1, h:H + 1} : null; }
function addSpan(id){ const r = spanRun(); if(!r) return; save.spanRooms = save.spanRooms || {}; if(save.spanRooms[id]) return; save.spanRooms[id] = 1; const n = save.stats.spanRooms = Object.keys(save.spanRooms).length; grant('span1'); if(n >= 10) grant('span10');
  if(n % SPAN_N === 0){ save.hints++; unlockedNow.push(`🧱 벽에서 벽까지 ×${r.n}! · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🧱 벽에서 벽까지 ×${r.n}! (${n}번째 방 · 힌트까지 ${SPAN_N - n % SPAN_N}방)`); }
const TWIST_MIN = 12, TWIST_N = 3; // 꽈배기 길: 12칸 넘는 길에서 꺾는 방향이 LLRRLLRR(또는 반대)로 이어지면 방마다 처음 한 번, 3방마다 힌트 +1 — 물결 길(LRLR)·소용돌이(한쪽만)와 달리 '둘씩 번갈아'
function twistRun(p){ if(!p) p = path; if(p.length < TWIST_MIN) return null; const cs = p.map(parse), dv = []; for(let i = 1; i < cs.length; i++){ const d = [cs[i][0] - cs[i - 1][0], cs[i][1] - cs[i - 1][1]]; const q = dv[dv.length - 1]; if(!q || q[0] !== d[0] || q[1] !== d[1]) dv.push(d); }
  let lr = ''; for(let i = 1; i < dv.length; i++){ const c = dv[i - 1][0] * dv[i][1] - dv[i - 1][1] * dv[i][0]; lr += c > 0 ? 'L' : c < 0 ? 'R' : 'U'; } const m = lr.match(/(LLRR){2}|(RRLL){2}/); return m ? {at:m.index, pat:m[0]} : null; }
function addTwist(id){ const r = twistRun(); if(!r) return; save.twistRooms = save.twistRooms || {}; if(save.twistRooms[id]) return; save.twistRooms[id] = 1; const n = save.stats.twistRooms = Object.keys(save.twistRooms).length; grant('twist1'); if(n >= 10) grant('twist10');
  if(n % TWIST_N === 0){ save.hints++; unlockedNow.push(`🥨 꽈배기 길! · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🥨 꽈배기 길! (${n}번째 방 · 힌트까지 ${TWIST_N - n % TWIST_N}방)`); }
const TRAIL_MIN = 12, TRAIL_SUM = 5, TRAIL_N = 3; // 들머리 날머리: 12칸 넘는 길에서 곧은 마디가 여섯 넘게, 처음 세 마디와 마지막 세 마디의 칸 수 합이 같고 5칸 넘으면 방마다 처음 한 번, 3방마다 힌트 +1 — 짝 양말 길(첫·끝 마디 하나)의 세 마디판
function trailRun(p){ if(!p) p = path; if(p.length < TRAIL_MIN) return null; const cs = p.map(parse), L = []; let pd = null, c = 0; for(let i = 1; i < cs.length; i++){ const d = (cs[i][0] - cs[i - 1][0]) + ',' + (cs[i][1] - cs[i - 1][1]); if(d === pd) c++; else { if(c) L.push(c); c = 1; } pd = d; } if(c) L.push(c);
  if(L.length < 6) return null; const a = L[0] + L[1] + L[2], b = L[L.length - 3] + L[L.length - 2] + L[L.length - 1]; return a === b && a >= TRAIL_SUM ? {sum:a, head:L.slice(0, 3), tail:L.slice(-3)} : null; }
function addTrail(id){ const r = trailRun(); if(!r) return; save.trailRooms = save.trailRooms || {}; if(save.trailRooms[id]) return; save.trailRooms[id] = 1; const n = save.stats.trailRooms = Object.keys(save.trailRooms).length; grant('trail1'); if(n >= 10) grant('trail10'); const t = `${r.head.join('+')} = ${r.tail.join('+')}`;
  if(n % TRAIL_N === 0){ save.hints++; unlockedNow.push(`🥾 들머리 날머리! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🥾 들머리 날머리! ${t} (${n}번째 방 · 힌트까지 ${TRAIL_N - n % TRAIL_N}방)`); }
const STITCH_MIN = 12, STITCH_K = 5, STITCH_N = 3; // 바느질 길: 12칸 넘는 길이 지나간 칸 네모의 가운데 세로줄이나 가로줄을 5번 넘게 넘나들면(가운데 칸에 섰다 같은 쪽으로 돌아오면 안 셈) 방마다 처음 한 번, 3방마다 힌트 +1 — 반반 정리(딱 한 번 건너기)의 반대
function stitchCross(cs, ax){ const v = cs.map(p => p[ax]), c = (Math.min(...v) + Math.max(...v)) / 2; let side = 0, n = 0; for(const x of v){ const sd = Math.sign(x - c); if(!sd) continue; if(side && sd !== side) n++; side = sd; } return n; }
function stitchRun(p){ if(!p) p = path; if(p.length < STITCH_MIN) return null; const cs = p.map(parse), h = stitchCross(cs, 0), v = stitchCross(cs, 1), n = Math.max(h, v); return n >= STITCH_K ? {n, ax: h >= v ? '세로' : '가로'} : null; }
function addStitch(id){ const r = stitchRun(); if(!r) return; save.stitchRooms = save.stitchRooms || {}; if(save.stitchRooms[id]) return; save.stitchRooms[id] = 1; const n = save.stats.stitchRooms = Object.keys(save.stitchRooms).length; grant('stitch1'); if(n >= 10) grant('stitch10'); const t = `${r.ax} 가운데 줄 ${r.n}번`;
  if(n % STITCH_N === 0){ save.hints++; unlockedNow.push(`🧵 바느질 길! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🧵 바느질 길! ${t} (${n}번째 방 · 힌트까지 ${STITCH_N - n % STITCH_N}방)`); }
const FIB_MIN = 12, FIB_N = 3; // 소라 껍데기 걸음: 12칸 넘는 길에서 이어진 곧은 마디 넷이 a·b·a+b·b+(a+b)처럼 앞 두 마디의 합으로 이어지면(앞으로든 거꾸로든) 방마다 처음 한 번, 3방마다 힌트 +1 — 늘어나는 마디(+1씩)와 달리 '더하기'
function fibRun(p){ if(!p) p = path; if(p.length < FIB_MIN) return null; const cs = p.map(parse), L = []; let pd = null, c = 0; for(let i = 1; i < cs.length; i++){ const d = (cs[i][0] - cs[i - 1][0]) + ',' + (cs[i][1] - cs[i - 1][1]); if(d === pd) c++; else { if(c) L.push(c); c = 1; } pd = d; } if(c) L.push(c);
  const ok = w => w[2] === w[0] + w[1] && w[3] === w[1] + w[2]; for(let i = 0; i + 4 <= L.length; i++){ const w = L.slice(i, i + 4); if(ok(w)) return {lens:w}; const r = w.slice().reverse(); if(ok(r)) return {lens:w}; } return null; }
function addFib(id){ const r = fibRun(); if(!r) return; save.fibRooms = save.fibRooms || {}; if(save.fibRooms[id]) return; save.fibRooms[id] = 1; const n = save.stats.fibRooms = Object.keys(save.fibRooms).length; grant('fib1'); if(n >= 10) grant('fib10'); const t = `마디 ${r.lens.join('·')}`;
  if(n % FIB_N === 0){ save.hints++; unlockedNow.push(`🐚 소라 껍데기 걸음! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🐚 소라 껍데기 걸음! ${t} (${n}번째 방 · 힌트까지 ${FIB_N - n % FIB_N}방)`); }
function addHub(id){ const r = hubRun(); if(!r) return; save.hubRooms = save.hubRooms || {}; if(save.hubRooms[id]) return; save.hubRooms[id] = 1; const n = save.stats.hubRooms = Object.keys(save.hubRooms).length; grant('hub1'); if(n >= 10) grant('hub10'); const t = `${r.w}×${r.h} 방 한가운데에서 출발`;
  if(n % HUB_N === 0){ save.hints++; unlockedNow.push(`💠 한가운데서 출발! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`💠 한가운데서 출발! ${t} (${n}번째 방 · 힌트까지 ${HUB_N - n % HUB_N}방)`); }
function addCorner(id){ const r = cornerRun(); if(!r) return; save.cornerRooms = save.cornerRooms || {}; if(save.cornerRooms[id]) return; save.cornerRooms[id] = 1; const n = save.stats.cornerRooms = Object.keys(save.cornerRooms).length; grant('corner1'); if(n >= 10) grant('corner10'); const t = `${r.w}×${r.h} 상자 ${r.opp ? '맞은편' : '옆'} 귀퉁이`;
  if(n % CORNER_N === 0){ save.hints++; unlockedNow.push(`🔳 모서리에서 모서리로! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🔳 모서리에서 모서리로! ${t} (${n}번째 방 · 힌트까지 ${CORNER_N - n % CORNER_N}방)`); }
function addPeak(id){ const r = peakRun(); if(!r) return; save.peakRooms = save.peakRooms || {}; if(save.peakRooms[id]) return; save.peakRooms[id] = 1; const n = save.stats.peakRooms = Object.keys(save.peakRooms).length; grant('peak1'); if(n >= 10) grant('peak10'); const t = `가장 긴 ${r.max}칸 마디 ${r.n}번`;
  if(n % PEAK_N === 0){ save.hints++; unlockedNow.push(`⛰️ 세 봉우리 길! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`⛰️ 세 봉우리 길! ${t} (${n}번째 방 · 힌트까지 ${PEAK_N - n % PEAK_N}방)`); }
function addLean(id){ const r = leanRun(); if(!r) return; save.leanRooms = save.leanRooms || {}; if(save.leanRooms[id]) return; save.leanRooms[id] = 1; const n = save.stats.leanRooms = Object.keys(save.leanRooms).length; grant('lean1'); if(n >= 10) grant('lean10'); const t = r.axis === 'h' ? `가로 ${r.h}걸음·세로 ${r.v}걸음` : `세로 ${r.v}걸음·가로 ${r.h}걸음`;
  if(n % LEAN_N === 0){ save.hints++; unlockedNow.push(`↔️ 한쪽으로 기운 길! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`↔️ 한쪽으로 기운 길! ${t} (${n}번째 방 · 힌트까지 ${LEAN_N - n % LEAN_N}방)`); }
function addFull(id){ const r = fullRun(); if(!r) return; save.fullRooms = save.fullRooms || {}; if(save.fullRooms[id]) return; save.fullRooms[id] = 1; const n = save.stats.fullRooms = Object.keys(save.fullRooms).length; grant('full1'); if(n >= 10) grant('full10'); const t = `${r.w}×${r.h} 네모를 빈틈 없이`;
  if(n % FULL_N === 0){ save.hints++; unlockedNow.push(`🟦 꽉 찬 네모! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🟦 꽉 찬 네모! ${t} (${n}번째 방 · 힌트까지 ${FULL_N - n % FULL_N}방)`); }
const EVEN_MIN = 12, EVEN_N = 3; // 가로세로 반반: 12칸 넘는 길에서 가로 걸음 수 = 세로 걸음 수면 방마다 처음 한 번, 3방마다 힌트 +1
function evenRun(p){ if(!p) p = path; if(p.length < EVEN_MIN) return null; let h = 0, v = 0; for(let i = 1; i < p.length; i++){ const [a, b] = parse(p[i - 1]), [x, y] = parse(p[i]); if(x !== a) h++; if(y !== b) v++; } return h === v ? {h, v} : null; }
function addEven(id){ const r = evenRun(); if(!r) return; save.evenRooms = save.evenRooms || {}; if(save.evenRooms[id]) return; save.evenRooms[id] = 1; const n = save.stats.evenRooms = Object.keys(save.evenRooms).length; grant('even1'); if(n >= 10) grant('even10'); const t = `가로 ${r.h}걸음 = 세로 ${r.v}걸음`;
  if(n % EVEN_N === 0){ save.hints++; unlockedNow.push(`🟰 가로세로 반반! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🟰 가로세로 반반! ${t} (${n}번째 방 · 힌트까지 ${EVEN_N - n % EVEN_N}방)`); }
const TRIO_MIN = 12, TRIO_N = 3; // 세 방향 길: 12칸 넘는 길에서 네 방향 중 딱 세 방향만 쓰면(한 방향은 한 번도 안 감) 방마다 처음 한 번, 3방마다 힌트 +1
const TRIO_AR = {'1,0':'→', '-1,0':'←', '0,1':'↓', '0,-1':'↑'};
function trioRun(p){ if(!p) p = path; if(p.length < TRIO_MIN) return null; const used = new Set(); for(let i = 1; i < p.length; i++){ const [a, b] = parse(p[i - 1]), [x, y] = parse(p[i]); used.add((x - a) + ',' + (y - b)); } if(used.size !== 3) return null; const miss = Object.keys(TRIO_AR).find(k => !used.has(k)); return miss ? {miss, ar:TRIO_AR[miss]} : null; }
function addTrio(id){ const r = trioRun(); if(!r) return; save.trioRooms = save.trioRooms || {}; if(save.trioRooms[id]) return; save.trioRooms[id] = 1; const n = save.stats.trioRooms = Object.keys(save.trioRooms).length; grant('trio1'); if(n >= 10) grant('trio10'); const t = `${r.ar} 쪽은 한 번도 안 갔어요`;
  if(n % TRIO_N === 0){ save.hints++; unlockedNow.push(`🔱 세 방향 길! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🔱 세 방향 길! ${t} (${n}번째 방 · 힌트까지 ${TRIO_N - n % TRIO_N}방)`); }
const FINALE_MIN = 12, FINALE_LEN = 3, FINALE_N = 3; // 시원한 끝 마디: 12칸 넘는 길에서 마지막 곧은 마디가 3칸 넘고 다른 어느 마디보다 길면(혼자 가장 김) 방마다 처음 한 번, 3방마다 힌트 +1 — 시원한 첫 마디의 반대
function finaleRun(p){ if(!p) p = path; if(p.length < FINALE_MIN) return null; const cs = p.map(parse), seg = []; let pd = null, c = 0; for(let i = 1; i < cs.length; i++){ const d = (cs[i][0] - cs[i - 1][0]) + ',' + (cs[i][1] - cs[i - 1][1]); if(d === pd) c++; else { if(c) seg.push(c); c = 1; } pd = d; } if(c) seg.push(c);
  if(seg.length < 2) return null; const last = seg[seg.length - 1]; if(last < FINALE_LEN) return null; const rest = Math.max(...seg.slice(0, -1)); return last > rest ? {len:last, prev:rest} : null; }
function addFinale(id){ const r = finaleRun(); if(!r) return; save.finaleRooms = save.finaleRooms || {}; if(save.finaleRooms[id]) return; save.finaleRooms[id] = 1; const n = save.stats.finaleRooms = Object.keys(save.finaleRooms).length; grant('finale1'); if(n >= 10) grant('finale10'); const t = `끝 마디 ${r.len}칸`;
  if(n % FINALE_N === 0){ save.hints++; unlockedNow.push(`🏃 시원한 끝 마디! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🏃 시원한 끝 마디! ${t} (${n}번째 방 · 힌트까지 ${FINALE_N - n % FINALE_N}방)`); }
const ASKEW_MIN = 12, ASKEW_N = 3; // 비껴 선 귀가: 12칸 넘는 길에서 끝 칸이 출발 칸과 대각선으로 맞닿으면(가로·세로 모두 1칸 차이) 방마다 처음 한 번, 3방마다 힌트 +1
function askewRun(p){ if(!p) p = path; if(p.length < ASKEW_MIN) return null; const a = parse(p[0]), b = parse(p[p.length - 1]), dx = b[0] - a[0], dy = b[1] - a[1]; return Math.abs(dx) === 1 && Math.abs(dy) === 1 ? {dx, dy} : null; }
function addAskew(id){ const r = askewRun(); if(!r) return; save.askewRooms = save.askewRooms || {}; if(save.askewRooms[id]) return; save.askewRooms[id] = 1; const n = save.stats.askewRooms = Object.keys(save.askewRooms).length; grant('askew1'); if(n >= 10) grant('askew10'); const t = `출발 칸 ${r.dy < 0 ? (r.dx < 0 ? '↖' : '↗') : (r.dx < 0 ? '↙' : '↘')} 옆에서 끝`;
  if(n % ASKEW_N === 0){ save.hints++; unlockedNow.push(`↗️ 비껴 선 귀가! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`↗️ 비껴 선 귀가! ${t} (${n}번째 방 · 힌트까지 ${ASKEW_N - n % ASKEW_N}방)`); }
function addVary(id){ const r = varyRun(); if(!r) return; save.varyRooms = save.varyRooms || {}; if(save.varyRooms[id]) return; save.varyRooms[id] = 1; const n = save.stats.varyRooms = Object.keys(save.varyRooms).length; grant('vary1'); if(n >= 10) grant('vary10'); const t = `마디 ${r.lens}`;
  if(n % VARY_N === 0){ save.hints++; unlockedNow.push(`🧩 제각각 네 마디! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🧩 제각각 네 마디! ${t} (${n}번째 방 · 힌트까지 ${VARY_N - n % VARY_N}방)`); }
function addAlign(id){ const r = alignRun(); if(!r) return; save.alignRooms = save.alignRooms || {}; if(save.alignRooms[id]) return; save.alignRooms[id] = 1; const n = save.stats.alignRooms = Object.keys(save.alignRooms).length; grant('align1'); if(n >= 10) grant('align10'); const t = `같은 ${r.ax}에서 ${r.d}칸 떨어져 끝`;
  if(n % ALIGN_N === 0){ save.hints++; unlockedNow.push(`📐 나란한 출발과 도착! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`📐 나란한 출발과 도착! ${t} (${n}번째 방 · 힌트까지 ${ALIGN_N - n % ALIGN_N}방)`); }
const TURN_MIN = 12, TURN_N = 3; // 돌아선 끝걸음: 12칸 넘는 길의 마지막 걸음이 첫걸음과 정반대 방향이면 방마다 처음 한 번, 3방마다 힌트 +1 — 수미상관(같은 방향)의 반대
function turnRun(p){ if(!p) p = path; if(p.length < TURN_MIN) return null; const st = i => { const [a, b] = parse(p[i - 1]), [x, y] = parse(p[i]); return [x - a, y - b]; }; const f = st(1), l = st(p.length - 1); if(Math.abs(f[0]) + Math.abs(f[1]) !== 1 || f[0] !== -l[0] || f[1] !== -l[1]) return null; return {f:BOOK_AR[f.join(',')], l:BOOK_AR[l.join(',')]}; }
function addTurn(id){ const r = turnRun(); if(!r) return; save.turnRooms = save.turnRooms || {}; if(save.turnRooms[id]) return; save.turnRooms[id] = 1; const n = save.stats.turnRooms = Object.keys(save.turnRooms).length; grant('turn1'); if(n >= 10) grant('turn10'); const t = `첫걸음 ${r.f} · 끝걸음 ${r.l}`;
  if(n % TURN_N === 0){ save.hints++; unlockedNow.push(`↩️ 돌아선 끝걸음! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`↩️ 돌아선 끝걸음! ${t} (${n}번째 방 · 힌트까지 ${TURN_N - n % TURN_N}방)`); }
const BREATH_MIN = 12, BREATH_RUN = 6, BREATH_N = 3; // 들숨 날숨 길: 곧은 마디 길이가 길게·짧게(늘었다 줄었다) 번갈아 6마디 넘게 이어지면 방마다 처음 한 번, 3방마다 힌트 +1 — 물결 길(꺾는 방향)·늘어나는 마디(한쪽으로만)와 달리 길이의 오르내림을 봐요
function breathRun(p){ if(!p) p = path; if(p.length < BREATH_MIN) return null; const cs = p.map(parse), seg = []; let pd = null, c = 0; for(let i = 1; i < cs.length; i++){ const d = (cs[i][0] - cs[i - 1][0]) + ',' + (cs[i][1] - cs[i - 1][1]); if(d === pd) c++; else { if(pd) seg.push(c); pd = d; c = 1; } } if(pd) seg.push(c);
  let best = 0, bAt = 0, run = 0, ps = 0; for(let i = 1; i < seg.length; i++){ const sg = Math.sign(seg[i] - seg[i - 1]); if(!sg){ run = 0; ps = 0; continue; } run = sg === -ps ? run + 1 : 1; ps = sg; if(run + 1 > best){ best = run + 1; bAt = i - run; } } return best >= BREATH_RUN ? {n:best, lens:seg.slice(bAt, bAt + best)} : null; }
function addBreath(id){ const r = breathRun(); if(!r) return; save.breathRooms = save.breathRooms || {}; if(save.breathRooms[id]) return; save.breathRooms[id] = 1; const n = save.stats.breathRooms = Object.keys(save.breathRooms).length; grant('breath1'); if(n >= 10) grant('breath10'); const t = r.lens.join('·') + '걸음';
  if(n % BREATH_N === 0){ save.hints++; unlockedNow.push(`🫁 들숨 날숨 길! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🫁 들숨 날숨 길! ${t} (${n}번째 방 · 힌트까지 ${BREATH_N - n % BREATH_N}방)`); }
const QUART_MIN = 12, QUART_N = 3; // 네 창 차례로: 방을 가운데 가로·세로 줄로 네 구역으로 나눠(가운데 줄 칸은 빼고) 길이 네 구역을 한 번씩만 차례로 지나면 방마다 처음 한 번, 3방마다 힌트 +1 — 반반 정리(한 번 건너기)의 네 칸판
function quartRun(p){ if(!p) p = path; if(p.length < QUART_MIN) return null; const cs = p.map(parse), xs = cs.map(c => c[0]), ys = cs.map(c => c[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); if(x1 - x0 < 2 || y1 - y0 < 2) return null; const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, seq = [];
  for(const [x, y] of cs){ if(x === mx || y === my) continue; const q = (x < mx ? 0 : 1) + (y < my ? 0 : 2); if(seq[seq.length - 1] !== q){ if(seq.includes(q)) return null; seq.push(q); } } return seq.length === 4 ? {seq} : null; }
function addQuart(id){ const r = quartRun(); if(!r) return; save.quartRooms = save.quartRooms || {}; if(save.quartRooms[id]) return; save.quartRooms[id] = 1; const n = save.stats.quartRooms = Object.keys(save.quartRooms).length; grant('quart1'); if(n >= 10) grant('quart10'); const t = r.seq.map(q => ['↖', '↗', '↙', '↘'][q]).join('→');
  if(n % QUART_N === 0){ save.hints++; unlockedNow.push(`🪟 네 창 차례로! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🪟 네 창 차례로! ${t} (${n}번째 방 · 힌트까지 ${QUART_N - n % QUART_N}방)`); }
const PAIR_MIN = 12, PAIR_LEN = 2, PAIR_N = 3; // 짝 양말 길: 12칸 넘는 길에서 첫 곧은 마디와 마지막 곧은 마디가 같은 길이(2걸음 이상, 마디 셋 이상)면 방마다 처음 한 번, 3방마다 힌트 +1 — 수미상관(첫·끝 방향)과 달리 길이를 봐요
function pairRun(p){ if(!p) p = path; if(p.length < PAIR_MIN) return null; const seg = []; let pd = null, c = 0; for(let i = 1; i < p.length; i++){ const [a, b] = parse(p[i - 1]), [x, y] = parse(p[i]), d = Math.abs(x - a) + Math.abs(y - b) === 1 ? (x - a) + ',' + (y - b) : null; if(d && d === pd) c++; else { if(c) seg.push(pd ? c : 0); c = d ? 1 : 0; } pd = d; } if(c) seg.push(c);
  return seg.length >= 3 && seg[0] >= PAIR_LEN && seg[0] === seg[seg.length - 1] ? {len:seg[0], segs:seg.length} : null; }
function addPair(id){ const r = pairRun(); if(!r) return; save.pairRooms = save.pairRooms || {}; if(save.pairRooms[id]) return; save.pairRooms[id] = 1; const n = save.stats.pairRooms = Object.keys(save.pairRooms).length; grant('pair1'); if(n >= 10) grant('pair10'); const t = `첫 마디와 끝 마디가 똑같이 ${r.len}걸음`;
  if(n % PAIR_N === 0){ save.hints++; unlockedNow.push(`🧦 짝 양말 길! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🧦 짝 양말 길! ${t} (${n}번째 방 · 힌트까지 ${PAIR_N - n % PAIR_N}방)`); }
const NIMBLE_MIN = 12, NIMBLE_MAX = 2, NIMBLE_N = 3; // 잰걸음 길: 12칸 넘는 길에서 곧은 마디가 모두 2걸음 이하(같은 방향 세 걸음 없음)면 방마다 처음 한 번, 3방마다 힌트 +1 — 쭉 뻗은 길(long)의 반대
function nimbleRun(p){ if(!p) p = path; if(p.length < NIMBLE_MIN) return null; let pd = null, c = 0, mx = 0, segs = 0; for(let i = 1; i < p.length; i++){ const [a, b] = parse(p[i - 1]), [x, y] = parse(p[i]); if(Math.abs(x - a) + Math.abs(y - b) !== 1){ pd = null; c = 0; continue; } const d = (x - a) + ',' + (y - b); if(d === pd) c++; else { c = 1; segs++; } pd = d; if(c > mx) mx = c; } return mx <= NIMBLE_MAX ? {segs, st:p.length - 1} : null; }
function addNimble(id){ const r = nimbleRun(); if(!r) return; save.nimbleRooms = save.nimbleRooms || {}; if(save.nimbleRooms[id]) return; save.nimbleRooms[id] = 1; const n = save.stats.nimbleRooms = Object.keys(save.nimbleRooms).length; grant('nimble1'); if(n >= 10) grant('nimble10'); const t = `${r.st}걸음을 ${r.segs}마디로 종종`;
  if(n % NIMBLE_N === 0){ save.hints++; unlockedNow.push(`👟 잰걸음 길! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`👟 잰걸음 길! ${t} (${n}번째 방 · 힌트까지 ${NIMBLE_N - n % NIMBLE_N}방)`); }
function addWave(id){ const r = waveRun(); if(!r) return; save.waveRooms = save.waveRooms || {}; if(save.waveRooms[id]) return; save.waveRooms[id] = 1; const n = save.stats.waveRooms = Object.keys(save.waveRooms).length; grant('wave1'); if(n >= 10) grant('wave10'); const t = `좌우로 ${r.n}번 넘실`;
  if(n % WAVE_N === 0){ save.hints++; unlockedNow.push(`🌊 물결 길! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🌊 물결 길! ${t} (${n}번째 방 · 힌트까지 ${WAVE_N - n % WAVE_N}방)`); }
function addPalin(id){ const r = palinRun(); if(!r) return; save.palinRooms = save.palinRooms || {}; if(save.palinRooms[id]) return; save.palinRooms[id] = 1; const n = save.stats.palinRooms = Object.keys(save.palinRooms).length; grant('palin1'); if(n >= 10) grant('palin10'); const t = `마디 ${r.lens.join('·')}칸`;
  if(n % PAL_N === 0){ save.hints++; unlockedNow.push(`🔃 앞뒤 같은 마디! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🔃 앞뒤 같은 마디! ${t} (${n}번째 방 · 힌트까지 ${PAL_N - n % PAL_N}방)`); }
function addStretch(id){ const r = stretchRun(); if(!r) return; save.stretchRooms = save.stretchRooms || {}; if(save.stretchRooms[id]) return; save.stretchRooms[id] = 1; const n = save.stats.stretchRooms = Object.keys(save.stretchRooms).length; grant('stretch1'); if(n >= 10) grant('stretch10'); const t = `마디 ${r.lens.join('→')}칸`;
  if(n % STR_N === 0){ save.hints++; unlockedNow.push(`📈 늘어나는 마디! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`📈 늘어나는 마디! ${t} (${n}번째 방 · 힌트까지 ${STR_N - n % STR_N}방)`); }
function addSeg(id){ const r = segRun(); if(!r) return; save.segRooms = save.segRooms || {}; if(save.segRooms[id]) return; save.segRooms[id] = 1; const n = save.stats.segRooms = Object.keys(save.segRooms).length; grant('seg1'); if(n >= 10) grant('seg10'); const t = `${r.len}칸 마디 ${r.n}번 연달아`;
  if(n % SEG_N === 0){ save.hints++; unlockedNow.push(`📏 고른 마디! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`📏 고른 마디! ${t} (${n}번째 방 · 힌트까지 ${SEG_N - n % SEG_N}방)`); }
const BOOK_MIN = 10, BOOK_N = 3, BOOK_AR = {'0,-1':'↑', '0,1':'↓', '-1,0':'←', '1,0':'→'}; // 수미상관: 10걸음 넘는 길의 첫걸음과 마지막 걸음이 같은 방향이면 방마다 처음 한 번, 3방마다 힌트 +1
function bookendDir(p){ if(!p) p = path; if(p.length < BOOK_MIN + 1) return null; const st = (i) => { const [a, b] = parse(p[i - 1]), [x, y] = parse(p[i]); return (x - a) + ',' + (y - b); }; const f = st(1), l = st(p.length - 1); return f === l && BOOK_AR[f] ? BOOK_AR[f] : null; }
function addBookend(id){ const d = bookendDir(); if(!d) return; save.bookRooms = save.bookRooms || {}; if(save.bookRooms[id]) return; save.bookRooms[id] = 1; const n = save.stats.bookRooms = Object.keys(save.bookRooms).length; grant('bookend1'); if(n >= 10) grant('bookend10');
  if(n % BOOK_N === 0){ save.hints++; unlockedNow.push(`📚 수미상관! 첫걸음도 끝걸음도 ${d} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`📚 수미상관! 첫걸음도 끝걸음도 ${d} (${n}번째 방 · 힌트까지 ${BOOK_N - n % BOOK_N}방)`); }
const QUAD_MIN = 16, QUAD_GAP = 3, QUAD_N = 3; // 사방 고르게: 16걸음 넘는 길에서 위·아래·왼쪽·오른쪽 걸음 수의 차이가 3 이하이면 방마다 처음 한 번, 3방마다 힌트 +1
function quadDirs(p){ if(!p) p = path; if(p.length < QUAD_MIN) return null; const c = {'1,0':0, '-1,0':0, '0,1':0, '0,-1':0}; for(let i = 1; i < p.length; i++){ const [a, b] = parse(p[i - 1]), [x, y] = parse(p[i]), k = (x - a) + ',' + (y - b); if(k in c) c[k]++; } const v = [c['0,-1'], c['0,1'], c['-1,0'], c['1,0']]; return Math.max(...v) - Math.min(...v) <= QUAD_GAP ? v : null; }
function addQuad(id){ const v = quadDirs(); if(!v) return; save.quadRooms = save.quadRooms || {}; if(save.quadRooms[id]) return; save.quadRooms[id] = 1; const n = save.stats.quadRooms = Object.keys(save.quadRooms).length; grant('quad1'); if(n >= 10) grant('quad10'); const t = `↑${v[0]} ↓${v[1]} ←${v[2]} →${v[3]}`;
  if(n % QUAD_N === 0){ save.hints++; unlockedNow.push(`➕ 사방 고르게! ${t} · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`➕ 사방 고르게! ${t} (${n}번째 방 · 힌트까지 ${QUAD_N - n % QUAD_N}방)`); }
const RIM_RUN = 12, RIM_MIN = 16, RIM_N = 3; // 테두리 따라 정리: 방 가장자리(옆 칸이 하나라도 비어 있는) 칸만 12칸 넘게 이어 밟으면 그 방 처음 한 번 기록, 3방마다 힌트 +1
function rimRun(){ if(path.length < RIM_MIN) return 0; const edge = k => { const [x, y] = parse(k); return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !L.cells.has((x + dx) + ',' + (y + dy))); }; let n = 0, best = 0; for(const k of path){ if(edge(k)){ n++; if(n > best) best = n; } else n = 0; } return best; }
function addRim(id){ const r = rimRun(); if(r < RIM_RUN) return; save.stats.rimBest = Math.max(save.stats.rimBest || 0, r); save.rimRooms = save.rimRooms || {}; if(save.rimRooms[id]) return; save.rimRooms[id] = 1; const n = save.stats.rimRooms = Object.keys(save.rimRooms).length; grant('rim1'); if(n >= 10) grant('rim10');
  if(n % RIM_N === 0){ save.hints++; unlockedNow.push(`🖼️ 테두리 따라 정리! 가장자리를 ${r}칸 이어 밟았어요 · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🖼️ 테두리 따라 정리! 가장자리를 ${r}칸 이어 밟았어요 (${n}번째 방 · 힌트까지 ${RIM_N - n % RIM_N}방)`); }
const DIR_NAME = {'0,-1':'위', '0,1':'아래', '-1,0':'왼쪽', '1,0':'오른쪽'}; // 사방 첫걸음: 방을 정리할 때 첫걸음 방향을 모아 네 방향을 다 채우면 힌트 +1(다시 처음부터)
function addDirs(){ if(path.length < 2) return; const [ax, ay] = parse(path[0]), [bx, by] = parse(path[1]), d = (bx - ax) + ',' + (by - ay); if(!DIR_NAME[d]) return; save.dirs = save.dirs || {}; if(save.dirs[d]) return; save.dirs[d] = 1; const n = Object.keys(save.dirs).length;
  if(n >= 4){ save.dirs = {}; save.hints++; const k = save.stats.dirSets = (save.stats.dirSets || 0) + 1; grant('dir1'); if(k >= 10) grant('dir10'); unlockedNow.push(`✳️ 사방 첫걸음! 위·아래·왼쪽·오른쪽을 다 채웠어요 · 힌트 +1 (${k}번째)`); }
  else { const left = Object.keys(DIR_NAME).filter(q => !save.dirs[q]).map(q => DIR_NAME[q]).join('·'); unlockedNow.push(`✳️ 첫걸음 ${DIR_NAME[d]} 모음 (${n}/4 · 남은 방향 ${left})`); } }
const THINK_GAP = 40, THINK_MIN = 10, THINK_N = 3; // 숨 고르고 정리: 10칸 넘는 방에서 길 중간(3걸음째~끝 3걸음 전)에 4초 넘게 멈췄다가 되돌리기 없이 끝까지 정리한 판. 3판마다 힌트 +1
function thinkGap(){ const n = path.length; if(n < THINK_MIN) return 0; let best = 0; for(let i = 3; i <= n - 3; i++){ const g = (pathT[i] || 0) - (pathT[i - 1] || 0); if(g > best) best = g; } return best; }
function addThink(){ if(undos > 0) return; const g = thinkGap(); if(g < THINK_GAP) return; const n = save.stats.thinks = (save.stats.thinks || 0) + 1; save.stats.thinkBest = Math.max(save.stats.thinkBest || 0, g); grant('think1'); if(n >= 15) grant('think15'); const sec = (g / 10).toFixed(1);
  if(n % THINK_N === 0){ save.hints++; unlockedNow.push(`🤔 숨 고르고 정리! ${sec}초 생각하고 한 번에 끝냈어요 · 힌트 +1 (${n}판째)`); } else unlockedNow.push(`🤔 숨 고르고 정리! ${sec}초 생각하고 한 번에 끝냈어요 (힌트까지 ${THINK_N - n % THINK_N}판)`); }
const ZIG_N = 3, ZIG_RUN = 6; // 구불구불 길: 걸음마다 방향을 바꿔 6번 넘게 연달아 꺾은(계단처럼) 길로 정리하면 방마다 처음 한 번. 3방마다 힌트 +1 — 쭉 뻗은 길의 반대
function zigRun(){ let best = 0, run = 0, pd = null; for(let i = 1; i < path.length; i++){ const [ax, ay] = parse(path[i - 1]), [bx, by] = parse(path[i]); if(Math.abs(bx - ax) + Math.abs(by - ay) !== 1){ run = 0; pd = null; continue; } const d = (bx - ax) + ',' + (by - ay); run = pd && d !== pd ? run + 1 : 0; pd = d; if(run > best) best = run; } return best; }
function addZig(id){ const r = zigRun(); if(r < ZIG_RUN) return; save.stats.zigBest = Math.max(save.stats.zigBest || 0, r); save.zigRooms = save.zigRooms || {}; if(save.zigRooms[id]) return; save.zigRooms[id] = 1; const n = save.stats.zigRooms = Object.keys(save.zigRooms).length; grant('zig1'); if(n >= 12) grant('zig12');
  if(n % ZIG_N === 0){ save.hints++; unlockedNow.push(`🐍 구불구불 길! ${r}번 연달아 꺾었어요 · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🐍 구불구불 길! ${r}번 연달아 꺾었어요 (${n}번째 방 · 힌트까지 ${ZIG_N - n % ZIG_N}방)`); }
const LOOP_N = 3, LOOP_MIN = 8; // 제자리 한 바퀴: 길의 마지막 4분의 1에서 출발 칸 바로 옆 칸을 다시 지나면(한 바퀴 돌아 제자리 곁) 방마다 처음 한 번. 3방마다 힌트 +1
function loopDone(){ if(path.length < LOOP_MIN) return false; const [sx, sy] = parse(L.start); return path.slice(Math.floor(path.length * .75)).some(k => { const [x, y] = parse(k); return Math.abs(x - sx) + Math.abs(y - sy) === 1; }); }
function addLoop(id){ if(!loopDone()) return; save.loopRooms = save.loopRooms || {}; if(save.loopRooms[id]) return; save.loopRooms[id] = 1; const n = save.stats.loopRooms = Object.keys(save.loopRooms).length; grant('loop1'); if(n >= 12) grant('loop12');
  if(n % LOOP_N === 0){ save.hints++; unlockedNow.push(`🔁 제자리 한 바퀴! 한 바퀴 돌아 출발 칸 곁으로 돌아왔어요 · 힌트 +1 (${n}번째 방)`); } else unlockedNow.push(`🔁 제자리 한 바퀴! 한 바퀴 돌아 출발 칸 곁으로 돌아왔어요 (${n}번째 방 · 힌트까지 ${LOOP_N - n % LOOP_N}방)`); }
const SEVEN_N = 3; // 행운의 7초: 정리 시간(초)의 끝자리가 7이면 행운 한 장. 3장마다 힌트 +1
function addSeven(secs){ const s = Math.floor(secs); if(s % 10 !== 7) return; const n = save.stats.sevens = (save.stats.sevens || 0) + 1; grant('seven1'); if(n >= 21) grant('seven21');
  if(n % SEVEN_N === 0){ save.hints++; unlockedNow.push(`🍀 행운의 7초! ${s}초에 정리했어요 · 힌트 +1 (${n}번째)`); } else unlockedNow.push(`🍀 행운의 7초! ${s}초에 정리했어요 (힌트까지 ${SEVEN_N - n % SEVEN_N}번)`); }
const CALM_N = 5; // 조심 걸음: 막힌 칸·벽에 한 번도 안 부딪히고 정리한 판을 이어 가요. 5판마다 힌트 +1, 부딪히면 처음부터
function addCalm(){ const q = save.calm = save.calm || {n:0, best:0};
  if(bumpN > 0){ if(q.n >= 3) unlockedNow.push(`🐾 조심 걸음이 ${q.n}판에서 끊겼어요 (부딪힘 ${bumpN}번)`); q.n = 0; return; }
  q.n++; if(q.n > q.best){ q.best = q.n; save.stats.calmBest = q.best; } if(q.n >= 25) grant('calm25');
  if(q.n % CALM_N === 0){ save.hints++; const s = save.stats.calmSets = (save.stats.calmSets || 0) + 1; grant('calm1'); unlockedNow.push(`🐾 조심 걸음 ${q.n}판! 한 번도 안 부딪혔어요 · 힌트 +1 (${s}번째)`); }
  else if(q.n >= 2) unlockedNow.push(`🐾 조심 걸음 ${q.n}판 · ${CALM_N - q.n % CALM_N}판 더 이으면 힌트 +1`); }
const CLIMB_N = 4; // 계단 오르기: 바로 전에 정리한 일반 방보다 칸이 더 많은 방을 이어 정리. 4판 이으면 힌트 +1, 다시 처음부터
function addClimb(){ const c = L.cells.size, q = save.climb = save.climb || {last:0, n:0};
  if(q.last && c > q.last) q.n++; else { if(q.n >= 2) unlockedNow.push(`🪜 계단 오르기가 ${q.n}판에서 끊겼어요 (전보다 작은 방)`); q.n = 1; }
  q.last = c; save.stats.climbBest = Math.max(save.stats.climbBest || 0, q.n);
  if(q.n >= CLIMB_N){ const s = save.stats.climbs = (save.stats.climbs || 0) + 1; save.hints++; grant('climb1'); if(s >= 10) grant('climb10'); unlockedNow.push(`🪜 점점 큰 방 ${CLIMB_N}판 연속! 힌트 +1 (${s}번째)`); q.n = 0; q.last = 0; }
  else if(q.n >= 2) unlockedNow.push(`🪜 계단 오르기 ${q.n}/${CLIMB_N} · 다음엔 ${c}칸보다 큰 방`); }
const WEEKN_GOAL = 20, WEEKN_HINT = 2; // 이번 주 정리: 월~일 한 주 동안 일반 방 20번 정리하면 힌트 +2 (주마다 한 번)
function addWeekN(){ const wk = weekKey(); if(!save.wkN || save.wkN.w !== wk) save.wkN = {w:wk, n:0, done:false}; const q = save.wkN; q.n++;
  if(q.n >= WEEKN_GOAL && !q.done){ q.done = true; save.hints += WEEKN_HINT; const g = save.stats.weekGoals = (save.stats.weekGoals || 0) + 1; grant('weekN1'); if(g >= 8) grant('weekN8'); unlockedNow.push(`🗓️ 이번 주 ${WEEKN_GOAL}방 정리 목표 달성! 힌트 +${WEEKN_HINT} (${g}주째)`); }
  else if(!q.done && q.n % 5 === 0) unlockedNow.push(`🗓️ 이번 주 정리 ${q.n}/${WEEKN_GOAL}방`); }
const RELEARN_N = 3;
function addRelearn(id){ save.hinted = save.hinted || {}; const h = save.hinted[id];
  if(hintsUsed > 0){ if(!h) save.hinted[id] = 1; return; }
  if(h !== 1) return; save.hinted[id] = 2; const n = save.stats.relearns = (save.stats.relearns || 0) + 1; grant('relearn1'); if(n >= 15) grant('relearn15');
  if(n % RELEARN_N === 0){ save.hints++; unlockedNow.push(`🎓 이제 혼자서도! 힌트 썼던 방 ${n}번째 · 힌트 +1`); } else unlockedNow.push(`🎓 이제 혼자서도! 힌트 없이 다시 정리했어요 (힌트까지 ${RELEARN_N - n % RELEARN_N}방)`); }
const SOLO_N = 10;
function addSolo(){ save.solo = save.solo || {n:0, best:0}; const q = save.solo;
  if(hintsUsed > 0){ if(q.n >= 3) unlockedNow.push(`💡 힌트를 써서 혼자 힘으로 ${q.n}판이 끊겼어요`); q.n = 0; return; }
  q.n++; if(q.n > q.best){ q.best = q.n; save.stats.soloBest = q.best; } if(q.n >= 50) grant('solo50');
  if(q.n % SOLO_N === 0){ save.hints++; const s = save.stats.soloSets = (save.stats.soloSets || 0) + 1; grant('solo1'); unlockedNow.push(`🧭 혼자 힘으로 ${q.n}판! 힌트 없이 이어 왔어요 · 힌트 +1 (${s}번째)`); }
  else if(q.n >= 3 && SOLO_N - q.n % SOLO_N <= 3) unlockedNow.push(`🧭 혼자 힘으로 ${q.n}판 · ${SOLO_N - q.n % SOLO_N}판 더 이으면 힌트 +1`); }
const PRAC_N = 3;
function addPrac(id, secs){ const dk = todayKey(), q = save.prac && save.prac.d === dk && save.prac.id === id ? save.prac : {d:dk, id, n:0, t0:secs, done:save.prac && save.prac.d === dk ? save.prac.done : false}; q.n++; save.prac = q;
  if(q.n < 2) return; if(q.n < PRAC_N){ unlockedNow.push(`🎼 반복 연습 ${q.n}/${PRAC_N} · 같은 방을 한 번 더`); return; }
  if(q.n === PRAC_N){ const cut = q.t0 - secs; if(cut >= 1){ save.stats.pracFaster = (save.stats.pracFaster || 0) + 1; } if(!q.done){ q.done = true; save.hints++; const n = save.stats.pracDays = (save.stats.pracDays || 0) + 1; grant('prac1'); if(n >= 10) grant('prac10'); unlockedNow.push(`🎼 반복 연습 ${PRAC_N}번 완성! 힌트 +1` + (cut >= 1 ? ` · 처음보다 ${Math.floor(cut)}초 빨라졌어요` : '')); } else unlockedNow.push(`🎼 반복 연습 ${PRAC_N}번` + (cut >= 1 ? ` · 처음보다 ${Math.floor(cut)}초 빨라졌어요` : ' · 오늘 힌트는 이미 받았어요')); } }
// 첫 단추: 그날 처음 정리한 일반 방을 별 셋으로 끝내면 힌트 +1 (하루 한 번, 첫 판만 기회)
function addFbtn(stars){ const dk = todayKey(); if(save.fbtn === dk) return; save.fbtn = dk;
  if(stars >= 3){ save.hints++; const n = save.stats.firstBtn = (save.stats.firstBtn || 0) + 1; grant('fbtn1'); if(n >= 10) grant('fbtn10'); unlockedNow.push(`👔 첫 단추를 잘 끼웠어요! 오늘 첫 방 별 셋 · 힌트 +1 (${n}번째)`); }
  else unlockedNow.push('👔 오늘 첫 단추는 별 ' + stars + '개 · 내일 첫 방을 별 셋으로 끝내면 힌트를 받아요'); }
// 정리 습관: 하루도 빠짐없이 일반 방을 하나 이상 정리한 날 수. HABIT_MARKS 날에 힌트
const HABIT_MARKS = [3, 7, 14, 30, 60, 100];
function habitDay(off){ const d = new Date(Date.now() - off * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function addHabit(){ const dk = todayKey(), h = save.habit || {last:null, n:0}; if(h.last === dk) return; h.n = h.last === habitDay(1) ? h.n + 1 : 1; h.last = dk; save.habit = h;
  if(h.n > (save.stats.habitBest || 0)) save.stats.habitBest = h.n; if(h.n >= 2) grant('habit2');
  const i = HABIT_MARKS.indexOf(h.n); if(i >= 0){ const g = i >= 3 ? 2 : 1; save.hints += g; save.stats.habitMarks = (save.stats.habitMarks || 0) + 1; if(h.n >= 30) grant('habit30'); unlockedNow.push(`🔥 정리 습관 ${h.n}일째! 힌트 +${g}`); }
  else { const nx = HABIT_MARKS.find(m => m > h.n); unlockedNow.push(h.n >= 2 ? `🔥 정리 습관 ${h.n}일째` + (nx ? ` · ${nx}일이면 힌트` : '') : '🔥 오늘의 정리 습관 시작 · 내일도 하나 정리하면 이어져요'); } }
// 차례차례: 같은 세계의 방을 바로 다음 번호로 이어서 정리. SEQ_N개 이으면 힌트 +1
const SEQ_N = 4;
function addSeq(wi, li){ const q = save.seq && save.seq.w === wi && save.seq.li === li - 1 ? save.seq : {w:wi, li, n:0}; q.li = li; q.n++; save.seq = q;
  if(q.n >= SEQ_N){ q.n = 0; save.hints++; const n = save.stats.seqRuns = (save.stats.seqRuns || 0) + 1; grant('seq1'); if(n >= 10) grant('seq10'); unlockedNow.push(`🔢 차례차례 ${SEQ_N}방 이어 정리! 힌트 +1 (${n}번째)`); }
  else if(q.n >= 2) unlockedNow.push(`🔢 차례차례 ${q.n}/${SEQ_N} · 다음은 ${li + 2}번 방`); }
// 되돌리기 저금통: 횟수 제한이 있는 일반 방에서 남긴 되돌리기를 모아 UBANK_N번마다 힌트 +1
const UBANK_N = 40;
function addUbank(){ if(undoMax === Infinity) return; const left = Math.max(0, undoMax - undos); if(!left) return; const was = save.stats.undoBank || 0, n = save.stats.undoBank = was + left; grant('ubank1'); if(n >= 200) grant('ubank200');
  const k = Math.floor(n / UBANK_N) - Math.floor(was / UBANK_N); if(k > 0){ save.hints += k; save.stats.ubankHints = (save.stats.ubankHints || 0) + k; unlockedNow.push(`🐷 되돌리기 저금통 ${n}번 · 힌트 +${k}`); } else unlockedNow.push(`🐷 되돌리기 ${left}번 아껴 저금통에 넣었어요 (힌트까지 ${UBANK_N - n % UBANK_N}번)`); }
// 별 셋 연속: 일반 방을 별 셋으로 이어서 정리한 횟수. S3_N번 이을 때마다 힌트 +1, 별 둘 이하면 처음부터
const S3_N = 5;
function addS3(stars){ const o = save.s3run = save.s3run || {n:0, best:0};
  if(stars < 3){ if(o.n >= 3) unlockedNow.push(`⭐ 별 셋 연속이 ${o.n}번에서 끊겼어요 · 최고 ${o.best}번`); o.n = 0; return; }
  o.n++; if(o.n > o.best){ o.best = o.n; save.stats.s3Best = o.best; } if(o.n >= 20) grant('s3run20');
  if(o.n % S3_N === 0){ save.hints++; save.stats.s3Sets = (save.stats.s3Sets || 0) + 1; grant('s3run5'); unlockedNow.push(`⭐ 별 셋 ${o.n}번 연속! 힌트 +1`); }
  else if(o.n >= 2) unlockedNow.push(`⭐ 별 셋 ${o.n}번 연속 (힌트까지 ${S3_N - o.n % S3_N}번)`); }
function addSpeed(secs){ if(L.cells.size < SPD_MIN || !(secs > 0)) return; const v = Math.round(L.cells.size / Math.max(secs, 1) * 10) / 10, old = save.spd || 0; if(v >= 3) grant('speed3'); if(v <= old) return; save.spd = v;
  if(!old){ grant('speed1'); unlockedNow.push(`🏎️ 정리 속도계 첫 기록 · 1초에 ${v}칸`); return; }
  const n = save.stats.speedUps = (save.stats.speedUps || 0) + 1;
  if(n % SPD_HINT === 0){ save.hints++; unlockedNow.push(`🏎️ 정리 속도 신기록 ${old} → ${v}칸/초 · ${SPD_HINT}번째라 힌트 +1`); }
  else unlockedNow.push(`🏎️ 정리 속도 신기록 ${old} → ${v}칸/초 (힌트까지 ${SPD_HINT - n % SPD_HINT}번)`); }
const BIG_CELLS = 32, BIG_HINT = 4;
function addBig(id){ if(L.cells.size < BIG_CELLS) return; save.big = save.big || {}; if(save.big[id]) return; save.big[id] = 1;
  const n = save.stats.bigRooms = Object.keys(save.big).length; grant('big1'); if(n >= 12) grant('big12');
  if(n % BIG_HINT === 0){ save.hints++; unlockedNow.push(`🏛️ 넓은 방 ${n}번째 정리 · ${BIG_HINT}방마다 힌트 +1`); }
  else unlockedNow.push(`🏛️ 넓은 방(${L.cells.size}칸) 정리! ${n}번째 · ${BIG_HINT - n % BIG_HINT}방 더 하면 힌트 +1`); }
const WKEND_N = 3;
function addWkend(){ const dw = new Date().getDay(); if(dw !== 0 && dw !== 6) return; const wk = weekKey(); const w = save.wkend = save.wkend && save.wkend.w === wk ? save.wkend : {w:wk, n:0, done:false};
  if(w.done) return; w.n++;
  if(w.n >= WKEND_N){ w.done = true; save.hints += 2; const n = save.stats.wkendDone = (save.stats.wkendDone || 0) + 1; unlockedNow.push(`☀️ 주말 정리 보너스! 방 ${WKEND_N}개 · 힌트 +2 (${n}번째 주말)`); grant('wkend1'); if(n >= 4) grant('wkend4'); }
  else unlockedNow.push(`☀️ 주말 정리 ${w.n}/${WKEND_N} · ${WKEND_N - w.n}방 더 하면 힌트 +2`); }
// 기록 단축 수첩: 이미 정리한 방의 최고 기록(초)을 줄일 때마다 세고, PB_N번마다 힌트 +1
const PB_N = 5;
const CLOSE_N = 3; // 아슬아슬 기록: 최고 기록과 같은 초에 정리(못 깼지만 똑같이)하면 3번마다 힌트 +1
function addClose(pb, secs){ const f = Math.floor(secs); if(!pb || f !== pb) return; const n = save.stats.closeCalls = (save.stats.closeCalls || 0) + 1; grant('close1'); if(n >= 15) grant('close15');
  if(n % CLOSE_N === 0){ save.hints++; unlockedNow.push(`🤏 아슬아슬! 최고 기록 ${pb}초와 똑같아요 · 힌트 +1 (${n}번째)`); } else unlockedNow.push(`🤏 아슬아슬! 최고 기록 ${pb}초와 똑같아요 · 다음엔 1초만 더 빨리 (힌트까지 ${CLOSE_N - n % CLOSE_N}번)`); }
function addPb(pb, secs){ const f = Math.floor(secs); if(!pb || f >= pb) return; const n = save.stats.pbCuts = (save.stats.pbCuts || 0) + 1; grant('pb1'); if(n >= 25) grant('pb25');
  if(n % PB_N === 0){ save.hints++; unlockedNow.push(`⏱ 기록 단축 ${pb}초 → ${f}초 · ${n}번째라 힌트 +1`); } else unlockedNow.push(`⏱ 기록 단축 ${pb}초 → ${f}초 (힌트까지 ${PB_N - n % PB_N}번)`); }
// 한 세계 집중: 다른 세계로 넘어가지 않고 같은 세계 방을 FOCUS_N개 잇달아 정리하면 힌트 +1 (다른 세계 방을 정리하면 처음부터)
const FOCUS_N = 5;
function addFocus(wi){ const f = save.focus = save.focus && save.focus.w === wi ? save.focus : {w:wi, n:0}; f.n++;
  if(f.n >= FOCUS_N){ f.n = 0; save.hints++; const n = save.stats.focusRuns = (save.stats.focusRuns || 0) + 1; unlockedNow.push(`🎯 한 세계 집중! ${WORLDS[wi].name}에서 ${FOCUS_N}방 잇달아 · 힌트 +1 (${n}번째)`); grant('focus1'); if(n >= 10) grant('focus10'); }
  else if(f.n >= 2) unlockedNow.push(`🎯 집중 ${f.n}/${FOCUS_N} · ${WORLDS[wi].name}에서 ${FOCUS_N - f.n}방 더`); }
// 오늘의 여행: 하루에 서로 다른 세계 TOUR_N곳에서 방을 정리하면 힌트 +1
const TOUR_N = 3;
function tourState(){ const dk = todayKey(); if(!save.tour || save.tour.d !== dk) save.tour = {d:dk, w:[], done:false}; return save.tour; }
function addTour(wi){ const t = tourState(); if(t.w.includes(wi)) return; t.w.push(wi);
  if(!t.done && t.w.length >= TOUR_N){ t.done = true; save.hints++; const n = save.stats.tourDays = (save.stats.tourDays || 0) + 1; unlockedNow.push(`🧳 오늘의 여행 완료! 세계 ${TOUR_N}곳 · 힌트 +1 (${n}일째)`); grant('tour1'); if(n >= 7) grant('tour7'); }
  else if(!t.done) unlockedNow.push(`🧳 오늘의 여행 ${t.w.length}/${TOUR_N} · ${WORLDS[wi].name}에 들렀어요`); }
function renderTour(){ const box = $('tour'); if(!box) return; const t = tourState(), ts = totalStars();
  box.innerHTML = WORLDS.map((w, wi) => `<i class="${t.w.includes(wi) ? 'on' : ''}${ts < w.need ? ' lock' : ''}">${w.name}</i>`).join('');
  $('tourTxt').textContent = t.done ? `· 오늘 완료! 힌트 +1 받았어요 (모두 ${save.stats.tourDays || 0}일)` : `· 서로 다른 세계 ${TOUR_N - t.w.length}곳 더 들르면 힌트 +1`; }
// 오늘의 정리 시간: 하루에 방을 정리한 시간을 더해 DAYT_GOAL초(5분)를 채우면 힌트 +1. 한 방은 최대 DAYT_CAP초까지만 세요
const DAYT_GOAL = 300, DAYT_CAP = 120;
function dayTState(){ const dk = todayKey(); if(!save.dayT || save.dayT.d !== dk) save.dayT = {d:dk, s:0, done:false}; return save.dayT; }
function addDayT(secs){ const d = dayTState(); d.s += Math.min(DAYT_CAP, Math.max(0, Math.round(secs)));
  if(!d.done && d.s >= DAYT_GOAL){ d.done = true; save.hints++; const n = save.stats.dayGoals = (save.stats.dayGoals || 0) + 1; unlockedNow.push(`⏳ 오늘의 정리 시간 5분 채움! 힌트 +1 (${n}일째)`); grant('dayGoal1'); if(n >= 10) grant('dayGoal10'); }
  else if(!d.done) unlockedNow.push(`⏳ 오늘 정리 시간 ${fmtSum(d.s)} / 5:00`); }
function renderDayT(){ const box = $('dayT'); if(!box) return; const d = dayTState(), pct = Math.min(100, Math.round(d.s / DAYT_GOAL * 100));
  box.innerHTML = `<div class="dt${d.done ? ' done' : ''}"><i style="width:${pct}%"></i></div><b>${fmtSum(Math.min(d.s, 5999))}</b>`;
  $('dayTTxt').textContent = d.done ? `· 오늘 달성! 힌트 +1 받았어요 (모두 ${save.stats.dayGoals || 0}일)` : `· ${fmtSum(DAYT_GOAL - d.s)} 더 정리하면 힌트 +1`; }
// 주간 성장: 지난주보다 방을 더 많이 정리하면 그 주에 한 번 힌트 +1
function prevWeekKey(){ const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7 - 7); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function growState(){ const wk = weekKey(); let g = save.grow; if(!g || g.w !== wk){ const last = g && g.w === prevWeekKey() ? g.n : 0; g = save.grow = {w:wk, n:0, last, up:false}; } return g; }
// 완벽 메달: 한 세계의 모든 방을 별 3개로 정리하면 메달과 힌트 +2
function medalProg(wi){ const w = WORLDS[wi]; return [w.levels.filter((_, j) => (save.stars[wi + '-' + j] || 0) >= 3).length, w.levels.length]; }
function addMedal(wi){ save.medal = save.medal || {}; if(save.medal[wi]) return; const [a, n] = medalProg(wi); if(a < n) { if(n - a <= 2 && a > 0) unlockedNow.push(`🏅 ${WORLDS[wi].name} 완벽 메달까지 별 3개 방 ${n - a}개 남았어요`); return; }
  save.medal[wi] = 1; save.hints += 2; const m = save.stats.medals = Object.keys(save.medal).length; unlockedNow.push(`🏅 ${WORLDS[wi].name} 완벽 메달! 모든 방을 별 3개로 · 힌트 +2`); grant('medal1'); if(m >= 3) grant('medal3'); }
function addGrow(){ const g = growState(); g.n++;
  if(!g.up && g.last > 0 && g.n > g.last){ g.up = true; save.hints++; const n = save.stats.weekUps = (save.stats.weekUps || 0) + 1; unlockedNow.push(`📈 지난주(${g.last}방)보다 더 많이 정리했어요 · 힌트 +1`); grant('grow1'); if(n >= 4) grant('grow4'); }
  else if(!g.up && g.last > 0 && g.last - g.n + 1 <= 3) unlockedNow.push(`📈 지난주 기록까지 ${g.last - g.n + 1}방 남았어요`); }
function renderGrow(){ const box = $('grow'); if(!box) return; const g = growState(), mx = Math.max(1, g.n, g.last);
  box.innerHTML = `<div class="gw"><span>지난주</span><i style="width:${Math.round(g.last / mx * 100)}%"></i><b>${g.last}</b></div><div class="gw now${g.up ? ' up' : ''}"><span>이번 주</span><i style="width:${Math.round(g.n / mx * 100)}%"></i><b>${g.n}</b></div>`;
  $('growTxt').textContent = g.up ? '· 달성! 힌트 +1 받았어요' : g.last ? `· ${g.last - g.n + 1}방 더 정리하면 힌트 +1` : '· 이번 주 기록이 다음 주 목표가 돼요'; }
function renderTod(){ const box = $('tod'); if(!box) return; const tod = save.tod || {}, now = todNow(), td = save.todDay && save.todDay.d === todayKey() ? save.todDay.s : [];
  box.innerHTML = TOD.map(t => `<div class="${t[0] === now ? 'now' : ''}${td.includes(t[0]) ? ' today' : ''}">${t[2]} ${t[1]}<b>${tod[t[0]] || 0}</b></div>`).join('');
  $('todTxt').textContent = `오늘 ${td.length}/4 · 지금은 ${TOD.find(t => t[0] === now)[1]}`; }
function addMatch(){ let best = 0, run = 0, last = null, mk = null; for(const k of path){ const c = L.cells.get(k); if(!c || !c.item || !ITEM_KO[c.item]) continue; if(c.item === last) run++; else { run = 1; last = c.item; } if(run > best){ best = run; mk = c.item; } }
  if(best < MATCH_N) return; const it = mk; save.stats.matchBest = Math.max(save.stats.matchBest || 0, best); const n = save.stats.matchRooms = (save.stats.matchRooms || 0) + 1;
  unlockedNow.push(`🧺 줄줄이 정리! ${ITEM_KO[it]} ${best}개를 잇달아 주웠어요`); if(n % MATCH_HINT === 0){ save.hints++; unlockedNow.push(`줄줄이 정리 ${MATCH_HINT}번마다 힌트 +1`); } if(best >= 5) grant('match5'); if(n >= 20) grant('match20'); }
// 청소부 등급: 정리한 방 수로 등급이 올라요. 오를 때마다 힌트 +1
const RANKS = [[0, '견습 청소부', '🧽'], [10, '꼼꼼 청소부', '🧹'], [30, '반짝 청소부', '✨'], [60, '정리 장인', '🪣'], [100, '정리 달인', '🏅'], [160, '전설의 청소부', '👑']];
function rankIdx(n){ let r = 0; RANKS.forEach(([m], i) => { if(n >= m) r = i; }); return r; }
function addRank(){ const r = rankIdx(save.stats.solved || 0), had = save.rankN || 0; if(r <= had){ save.rankN = Math.max(had, r); return; }
  save.rankN = r; save.hints += r - had; save.stats.rankUps = (save.stats.rankUps || 0) + (r - had); unlockedNow.push(`${RANKS[r][2]} 청소부 등급 업! "${RANKS[r][1]}" · 힌트 +${r - had}`); if(r >= 3) grant('rank3'); if(r >= 5) grant('rank5'); }
function renderCleanRank(){ const box = $('rank'); if(!box) return; const n = save.stats.solved || 0, r = rankIdx(n), nx = RANKS[r + 1];
  const pct = nx ? Math.round((n - RANKS[r][0]) / (nx[0] - RANKS[r][0]) * 100) : 100;
  $('rankTxt').textContent = nx ? `다음 "${nx[1]}"까지 ${nx[0] - n}방` : '최고 등급';
  box.innerHTML = `<div class="rank-ic">${RANKS[r][2]}</div><div class="rank-body"><b>${RANKS[r][1]}</b><span>정리한 방 ${n}개</span><div class="rank-bar"><i style="width:${pct}%"></i></div></div>`; }
function renderCal(){
  const box = $('cal'); if(!box) return; const now = new Date(), y = now.getFullYear(), mo = now.getMonth(), m = y + '-' + String(mo + 1).padStart(2, '0');
  const cal = save.cal || {}, first = (new Date(y, mo, 1).getDay() + 6) % 7, nd = new Date(y, mo + 1, 0).getDate(), today = now.getDate();
  const days = Object.keys(cal).filter(x => x.startsWith(m)).length, rw = (save.calRw || {})[m] || 0;
  $('calCount').textContent = `${mo + 1}월 ${days}일 · 다음 보상 ${rw >= CAL_GOALS.length ? '모두 받음' : CAL_GOALS[rw][0] + '일'}`;
  let h = '월화수목금토일'.split('').map(w => `<i class="w">${w}</i>`).join('') + '<i></i>'.repeat(first);
  for(let dd = 1; dd <= nd; dd++){ const n = cal[m + '-' + String(dd).padStart(2, '0')] || 0, lv = n ? Math.min(3, 1 + Math.floor(n / 4)) : 0;
    h += `<i class="d${lv ? ' l' + lv : ''}${dd === today ? ' today' : ''}" title="${n ? n + '번 정리' : ''}">${n ? '🧹' : dd}</i>`; }
  box.innerHTML = h;
}
function renderAlbum(){
  const box = $('album'); if(!box) return; const al = save.album || {};
  { const lk = luckyState(), li = luckyItem(); $('albumCount').textContent = `메달 ${ITEMS.reduce((a, it) => a + albumTier(al[it] || 0), 0)}/${ITEMS.length * 3} · 🍀 오늘의 행운 물건 ${ITEM_KO[li]} ${lk.done ? '완료!' : Math.min(lk.n, LUCKY_N) + '/' + LUCKY_N}`; }
  box.innerHTML = ITEMS.map(it => { const n = al[it] || 0, t = albumTier(n), next = ALBUM_T[t]; return `<div class="album-card${t ? ' t' + t : ''}${it === luckyItem() ? ' lucky' : ''}"><canvas width="96" height="96" data-it="${it}"></canvas><b>${ITEM_KO[it]} ${t ? MEDAL[t - 1] : ''}</b><span>${n}${next ? ' / ' + next : ' · 완성'}</span><i style="width:${next ? Math.min(100, n / next * 100) : 100}%"></i></div>`; }).join('');
  box.querySelectorAll('canvas').forEach(c2 => { const keep = ctx; ctx = c2.getContext('2d'); ctx.clearRect(0, 0, 96, 96); if(!(al[c2.dataset.it] > 0)) ctx.globalAlpha = .25; drawItem(c2.dataset.it, 48, 46, 40, 0); ctx.globalAlpha = 1; ctx = keep; });
}
// 청소 일기: 가장 빨랐던 붓길(유령 기록)을 방마다 작은 그림으로 모아 봐요. 배지 넷을 다 모은 방엔 왕관
const MASTER_HINTS = 2;
function masterIds(){ return Object.keys(save.stars || {}).filter(id => save.stars[id] >= 3 && save.fast && save.fast[id] && save.straight && save.straight[id] && save.darkDone && save.darkDone[id]); }
function renderDiary(){
  const box = $('diary'); if(!box) return; const ids = Object.keys(save.ghosts || {}).filter(id => /^\d+-\d+$/.test(id)).sort((a, b) => { const [a1, a2] = a.split('-').map(Number), [b1, b2] = b.split('-').map(Number); return a1 - b1 || a2 - b2; });
  const ms = new Set(masterIds()); $('diaryCount').textContent = `${ids.length}방 · 👑 ${ms.size}`;
  if(!ids.length){ box.innerHTML = '<p class="diary-empty">방을 정리하면 가장 빨랐던 붓길이 여기에 그림으로 남아요.</p>'; return; }
  box.innerHTML = ids.map(id => { const b = [[(save.stars[id] || 0) >= 3, '★'], [save.fast && save.fast[id], '⚡'], [save.straight && save.straight[id], '↱'], [save.darkDone && save.darkDone[id], '🔦']];
    return `<button class="diary-card${ms.has(id) ? ' master' : ''}" data-id="${id}"><canvas width="160" height="160"></canvas><b>${ms.has(id) ? '👑 ' : ''}${id.split('-').map(v => +v + 1).join('-')}</b><span>${b.map(([on, t]) => `<i class="${on ? 'on' : ''}">${t}</i>`).join('')}</span></button>`; }).join('');
  const tr = curTrail();
  box.querySelectorAll('.diary-card').forEach(el => { const id = el.dataset.id, [wi, li] = id.split('-').map(Number), g = save.ghosts[id]; let Lv; try{ Lv = getLevel(wi, li); }catch(e){ return; } if(!Lv || !g) return;
    const R = {path:g.p, cells:[...Lv.cells.keys()], tr, title:id, sub:''}, cv = el.querySelector('canvas'), c = cv.getContext('2d'); try{ pathArt(c, cv.width, cv.height, R, 1, false); }catch(e){ return; }
    el.onclick = () => { sfx('ui'); const t0 = performance.now(), dur = Math.min(4, Math.max(1.4, g.p.length * .1)) * 1000; const tick = now => { const k = Math.min(1, (now - t0) / dur); pathArt(c, cv.width, cv.height, R, k * (2 - k), false); if(k < 1 && $('scrRecords').classList.contains('on')) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
      save.diarySeen = save.diarySeen || {}; if(!save.diarySeen[id]){ save.diarySeen[id] = 1; const n = Object.keys(save.diarySeen).length; save.stats.diaryViews = n; if(n >= 10) grant('diary10'); persist(); } }; });
}
function renderRecords(){
  renderCleanRank(); renderTod(); renderDayT(); renderTour(); renderPedo(); renderGrow(); renderCal(); renderAlbum(); renderDiary();
  const s = save.stats;
  $('recStats').innerHTML = [[s.solved, '푼 퍼즐'], [totalStars(), '모은 별'], [s.perfect, '한 번에 별 3개'], [save.streak + '일', '오늘의 퍼즐 연속']].map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('');
  $('achCount').textContent = `${ACH.filter(a => save.ach[a.id]).length}/${ACH.length}`;
  const ck = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const lk = '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10.5V8a4 4 0 018 0v2.5" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  $('achList').innerHTML = ACH.map(a => `<div class="ach${save.ach[a.id] ? ' done' : ''}"><div class="m">${save.ach[a.id] ? ck : lk}</div><div><b>${a.name}</b><span>${a.desc} · 힌트 +1</span></div></div>`).join('');
}
function renderSettings(){
  for(const [id, k] of [['setMusic', 'music'], ['setSfx', 'sfx'], ['setVib', 'vib'], ['setCb', 'cb']]){
    const el = $(id); el.checked = !!save.set[k];
    el.onchange = () => { save.set[k] = el.checked; persist(); applyAudio(); if(k === 'music' && el.checked) Music.start(); sfx('ui'); };
  }
}
let resetArm = 0;
$('resetBtn').onclick = () => {
  if(Date.now() - resetArm > 3000){ resetArm = Date.now(); $('resetBtn').textContent = '한 번 더 누르면 지워져요'; setTimeout(() => $('resetBtn').textContent = '기록 모두 지우기', 3000); return; }
  const set = save.set; save = DEF(); save.set = set; persist(); $('resetBtn').textContent = '지웠어요';
};
let ruleShown = null;
function showRule(rule){
  state = 'rule'; ruleShown = rule;
  $('ruleTitle').textContent = RULES[rule].title; $('ruleDesc').textContent = RULES[rule].desc;
  const c2 = $('ruleArt'), keep = ctx; ctx = c2.getContext('2d'); ctx.clearRect(0, 0, 240, 140);
  const cs = 52, x0 = 16, y0 = 44;
  for(let i = 0; i < 4; i++){ ctx.fillStyle = '#fff'; roundRect(x0 + i * cs + 2, y0 + 2, cs - 4, cs - 4, 10); ctx.fill(); ctx.strokeStyle = 'rgba(112,115,124,.2)'; ctx.stroke(); }
  if(rule === 'double'){ ctx.fillStyle = 'rgba(255,184,0,.3)'; roundRect(x0 + cs + 8, y0 + 8, cs - 16, cs - 16, 8); ctx.fill(); ctx.fillStyle = '#E39A00'; ctx.beginPath(); ctx.arc(x0 + cs * 1.7, y0 + 12, 3, 0, TAU); ctx.arc(x0 + cs * 1.58, y0 + 12, 3, 0, TAU); ctx.fill(); }
  if(rule === 'portal'){ for(const i of [0, 3]){ ctx.fillStyle = '#34C75955'; roundRect(x0 + i * cs + 11, y0 + 7, cs - 22, cs - 14, 6); ctx.fill(); ctx.strokeStyle = '#34C759'; ctx.lineWidth = 2.5; ctx.stroke(); } ctx.setLineDash([2, 12]); ctx.lineCap = 'round'; ctx.strokeStyle = '#007AFF'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x0 + cs * .5, y0 + 10); ctx.quadraticCurveTo(x0 + cs * 2, y0 - 40, x0 + cs * 3.5, y0 + 10); ctx.stroke(); ctx.setLineDash([]); }
  if(rule === 'belt'){ for(const i of [1, 2]){ ctx.fillStyle = '#8E96A8'; roundRect(x0 + i * cs + 6, y0 + 12, cs - 12, cs - 24, 6); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0 + i * cs + 20, y0 + 18); ctx.lineTo(x0 + i * cs + 30, y0 + 26); ctx.lineTo(x0 + i * cs + 20, y0 + 34); ctx.stroke(); } ctx.setLineDash([2, 10]); ctx.strokeStyle = '#007AFF'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x0 + cs * .5, y0 + cs * .5); ctx.lineTo(x0 + cs * 3.5, y0 + cs * .5); ctx.stroke(); ctx.setLineDash([]); }
  if(rule === 'turn'){ const cx = x0 + cs * 1.5, cy = y0 + cs * .5; ctx.fillStyle = '#FF950033'; ctx.beginPath(); ctx.arc(cx, cy, 19, 0, TAU); ctx.fill(); ctx.strokeStyle = '#FF9500'; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = '#007AFF'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash([2, 7]); ctx.beginPath(); ctx.moveTo(x0 + cs * .5, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, y0 + cs * 1.4); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#007AFF'; ctx.beginPath(); ctx.moveTo(cx - 8, y0 + cs * 1.3); ctx.lineTo(cx + 8, y0 + cs * 1.3); ctx.lineTo(cx, y0 + cs * 1.5); ctx.fill(); }
  if(rule === 'gate'){ const gx = x0 + cs * 2; ctx.fillStyle = 'rgba(88,86,214,.22)'; roundRect(gx + 6, y0 + 6, cs - 12, cs - 12, 8); ctx.fill(); ctx.strokeStyle = '#5856D6'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; for(const o of [14, 26]){ ctx.beginPath(); ctx.moveTo(gx + o, y0 + 18); ctx.lineTo(gx + o + 8, y0 + 26); ctx.lineTo(gx + o, y0 + 34); ctx.stroke(); }
    ctx.strokeStyle = '#007AFF'; ctx.setLineDash([2, 7]); ctx.beginPath(); ctx.moveTo(x0 + cs * .5, y0 + cs * .5); ctx.lineTo(x0 + cs * 3.5, y0 + cs * .5); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#FF3B30'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0 + cs * 3.3, y0 + cs * 1.25); ctx.lineTo(x0 + cs * 2.7, y0 + cs * 1.25); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x0 + cs * 2.4, y0 + cs * 1.1); ctx.lineTo(x0 + cs * 2.6, y0 + cs * 1.4); ctx.moveTo(x0 + cs * 2.6, y0 + cs * 1.1); ctx.lineTo(x0 + cs * 2.4, y0 + cs * 1.4); ctx.stroke(); }
  if(rule === 'wax'){ ctx.fillStyle = 'rgba(120,205,240,.45)'; roundRect(x0 + cs + 6, y0 + 6, cs - 12, cs - 12, 8); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; for(let i = 0; i < 3; i++){ ctx.beginPath(); ctx.moveTo(x0 + cs + 14 + i * 9, y0 + cs - 12); ctx.lineTo(x0 + cs + 22 + i * 9, y0 + cs - 22); ctx.stroke(); } ctx.setLineDash([2, 10]); ctx.lineCap = 'round'; ctx.strokeStyle = '#007AFF'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x0 + cs * .5, y0 + cs * .5); ctx.lineTo(x0 + cs * 2.5, y0 + cs * .5); ctx.stroke(); ctx.setLineDash([]); }
  if(rule === 'key'){ ctx.strokeStyle = '#FF9500'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x0 + cs * .4, y0 + cs * .5, 6, 0, TAU); ctx.moveTo(x0 + cs * .5, y0 + cs * .5); ctx.lineTo(x0 + cs * .75, y0 + cs * .5); ctx.stroke(); ctx.fillStyle = '#FF9500'; roundRect(x0 + cs * 3 + 10, y0 + 10, cs - 20, cs - 20, 6); ctx.fill(); }
  ctx = keep;
  showOnly('scrRule', true);
}
$('ruleOk').onclick = () => { if(ruleShown){ save.seenRule[ruleShown] = 1; persist(); } $('scrRule').classList.remove('on'); state = 'play'; sfx('ui'); };
$('nextBtn').onclick = () => { const n = nextLevel(); if(n) startLevel(n[0], n[1]); };
$('retryBtn').onclick = () => cur.custom && cur.custom.weekly ? startWeekly() : cur.custom && cur.custom.rev ? startLevel(cur.wi, cur.li) : cur.dark ? startDark(cur.wi, cur.li) : startLevel(cur.wi, cur.li, cur.daily);
$('darkBtn').onclick = () => startDark(cur.wi, cur.li);
$('revBtn').onclick = () => startRev(cur.wi, cur.li);
$('toLevelsBtn').onclick = () => { if(cur.custom && cur.custom.weekly){ state = 'menu'; showOnly('scrWorlds'); return; } if(cur.custom && cur.custom.rev){ state = 'menu'; openLevels(cur.wi); return; } if(cur.custom){ state = 'menu'; cur.custom.gal ? openGallery() : openMaker(); return; } if(cur.daily){ state = 'menu'; showOnly('scrTitle'); } else openLevels(cur.wi); };

/* ───────── 루프 ───────── */
let last = performance.now();
function loop(t){
  document.documentElement.classList.toggle('nr-hide', ['play'].includes(state));
  if(window.AutoQ) AutoQ.frame('onestroke', t - last, resize);
  const dt = Math.min(.05, (t - last) / 1000); last = t;
  taTick();
  if(L && cur && (state === 'play' || state === 'win' || state === 'clear' || state === 'rule')) drawBoard(dt);
  else drawDemo(dt);
  requestAnimationFrame(loop);
}
addEventListener('pointerdown', () => { audio(); if(actx && actx.state === 'suspended') actx.resume(); if(save.set.music) Music.start(); }, {once:true});
demoSetup(); resize(); showOnly('scrTitle');
/* ───────── 정리 공방: 내 방을 그려서 풀어 보고 링크로 나눠요 ───────── */
const MK_TOOLS = [['floor', '바닥'], ['block', '가구'], ['double', '두 번 깔개'], ['start', '시작'], ['end', '충전기']];
const makerState = {w:5, h:4, g:null, s:0, e:-1, tool:'block', solved:false, code:''};
function mkReset(){ const m = makerState; m.g = new Array(m.w * m.h).fill('.'); m.s = 0; m.e = -1; m.solved = false; m.code = ''; }
function mkEncode(){ const m = makerState; return m.w + '' + m.h + '-' + m.g.join('').replace(/\./g, 'o').replace(/#/g, 'x').replace(/2/g, 'd') + '-' + m.s.toString(36) + '-' + (m.e < 0 ? 'n' : m.e.toString(36)); }
function mkDecode(code){ const m = /^([3-7])([3-7])-([oxd]+)-([0-9a-z]+)-([0-9a-z]+)$/.exec(code || ''); if(!m) return null; const w = +m[1], h = +m[2]; if(m[3].length !== w * h) return null; const g = [...m[3]].map(c => c === 'x' ? '#' : c === 'd' ? '2' : '.'), s0 = parseInt(m[4], 36), e = m[5] === 'n' ? -1 : parseInt(m[5], 36); if(!(s0 < w * h) || g[s0] === '#' || (e >= 0 && (e >= w * h || g[e] === '#' || e === s0))) return null; return {w, h, g, s:s0, e}; }
function mkLevel(d){
  const cells = new Map(), blocks = [], R = rng(d.w * 977 + d.g.join('').length * 31 + d.s);
  d.g.forEach((c, i) => { const x = i % d.w, y = Math.floor(i / d.w), k = x + ',' + y; if(c === '#') blocks.push(k); else cells.set(k, {x, y, cap:c === '2' ? 2 : 1, item:ITEMS[Math.floor(R() * ITEMS.length)], rot:(R() - .5) * .4}); });
  const key = i => (i % d.w) + ',' + Math.floor(i / d.w);
  return {w:d.w, h:d.h, cells, blocks, start:key(d.s), end:d.e >= 0 ? key(d.e) : null, solution:null};
}
function mkCheck(){
  const m = makerState, n = m.g.filter(c => c !== '#').length;
  if(n < 5) return {ok:false, msg:'바닥 칸이 5칸은 있어야 해요'};
  if(m.g[m.s] === '#') return {ok:false, msg:'시작 칸에 가구가 있어요'};
  if(m.g[m.s] === '2') return {ok:false, msg:'시작 칸은 두 번 깔개가 될 수 없어요'};
  const Lv = mkLevel(m); if(!window.OSGen) return {ok:false, msg:'풀이기를 불러오지 못했어요'};
  const sol = OSGen.solve(Lv, [Lv.start], 300000);
  if(sol === undefined) return {ok:false, msg:'너무 복잡해서 확인하지 못했어요. 가구를 조금 놓아 봐요'};
  if(!sol) return {ok:false, msg:'이 방은 한 붓으로 풀 수 없어요. 막다른 칸이 있는지 봐요'};
  Lv.solution = [Lv.start].concat(sol); return {ok:true, L:Lv};
}
function openMaker(){ if(!makerState.g) mkReset(); showOnly('scrMaker'); renderMaker(); }
function renderMaker(){
  const m = makerState;
  $('mkTools').innerHTML = MK_TOOLS.map(([id, nm]) => `<button class="mk-tool${m.tool === id ? ' on' : ''}" data-t="${id}"><i class="mt-${id}"></i>${nm}</button>`).join('');
  $('mkTools').querySelectorAll('button').forEach(b => b.onclick = () => { m.tool = b.dataset.t; sfx('ui'); renderMaker(); });
  $('mkSize').innerHTML = `<label>가로 <select id="mkW">${[3, 4, 5, 6, 7].map(v => `<option${v === m.w ? ' selected' : ''}>${v}</option>`).join('')}</select></label><label>세로 <select id="mkH">${[3, 4, 5, 6, 7].map(v => `<option${v === m.h ? ' selected' : ''}>${v}</option>`).join('')}</select></label><button class="btn ghost sm" id="mkClear">모두 지우기</button>`;
  $('mkW').onchange = e => { m.w = +e.target.value; mkReset(); renderMaker(); }; $('mkH').onchange = e => { m.h = +e.target.value; mkReset(); renderMaker(); }; $('mkClear').onclick = () => { mkReset(); renderMaker(); };
  const grid = $('mkGrid'); grid.style.gridTemplateColumns = `repeat(${m.w}, 1fr)`; grid.innerHTML = '';
  m.g.forEach((c, i) => { const b = document.createElement('button'); b.className = 'mk-cell' + (c === '#' ? ' block' : c === '2' ? ' dbl' : '') + (i === m.s ? ' start' : '') + (i === m.e ? ' end' : '');
    b.innerHTML = i === m.s ? '<span>시작</span>' : i === m.e ? '<span>⚡</span>' : c === '2' ? '<span>••</span>' : '';
    b.onclick = () => { const t = m.tool; if(t === 'start'){ m.s = i; if(m.g[i] !== '.') m.g[i] = '.'; if(m.e === i) m.e = -1; } else if(t === 'end'){ m.e = m.e === i ? -1 : i; if(m.g[i] === '#') m.g[i] = '.'; if(m.s === i) return; } else { if(i === m.s && t !== 'floor'){ return; } m.g[i] = t === 'block' ? (m.g[i] === '#' ? '.' : '#') : t === 'double' ? (m.g[i] === '2' ? '.' : '2') : '.'; if(m.g[i] === '#' && m.e === i) m.e = -1; }
      m.solved = false; m.code = ''; sfx('ui'); renderMaker(); };
    grid.appendChild(b); });
  $('mkShare').hidden = !m.solved; $('mkMsg').textContent = m.solved ? '풀어 봤어요! 링크를 복사해 친구에게 보내요' : '가구를 놓아 길을 만들고, 시작 칸과 충전기(선택)를 정해요';
}
$('mkTest').onclick = () => { const r = mkCheck(); if(!r.ok){ $('mkMsg').textContent = r.msg; sfx('bad'); return; } makerState.code = mkEncode(); startLevel(0, 0, false, {L:r.L}); };
$('mkShare').onclick = async () => { const url = location.origin + location.pathname + '?room=' + (makerState.code || mkEncode()); try{ if(navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({title:'한 붓 정리 · 내가 만든 방', url}); else { await navigator.clipboard.writeText(url); $('mkMsg').textContent = '링크를 복사했어요'; } }catch(e){ $('mkMsg').textContent = url; } };
$('makerBtn').onclick = () => { audio(); sfx('ui'); openMaker(); };
/* 공방 갤러리: 공방 고양이가 매일 내는 손님 방 3개, 내가 만든 방, 풀어 본 친구 방 */
function galMsg(t){ const el = $('galMsg'); if(el){ el.textContent = t; el.hidden = false; } }
function codeOf(Lv){
  if(Lv.w < 3 || Lv.w > 7 || Lv.h < 3 || Lv.h > 7) return null; const g = [];
  for(let y = 0; y < Lv.h; y++) for(let x = 0; x < Lv.w; x++){ const k = x + ',' + y, c = Lv.cells.get(k); if(c && (c.portal !== undefined || c.key !== undefined || c.door !== undefined || c.belt !== undefined || c.wax || c.turn || c.gate !== undefined)) return null; g.push(!c ? 'x' : c.cap === 2 ? 'd' : 'o'); }
  const idx = k => { const [x, y] = k.split(',').map(Number); return y * Lv.w + x; };
  return Lv.w + '' + Lv.h + '-' + g.join('') + '-' + idx(Lv.start).toString(36) + '-' + (Lv.end ? idx(Lv.end).toString(36) : 'n');
}
const CAT_OPT = [['한숨 돌리는 방', {w:4, h:4, blocks:1, doubles:0, dock:0}], ['꼬리 감기 방', {w:5, h:5, blocks:2, doubles:1, dock:1}], ['털실 미로 방', {w:6, h:6, blocks:3, doubles:2, dock:1, maxEasy:.2}]];
let catCache = null;
function catRooms(){
  const dk = todayKey(); if(catCache && catCache.d === dk) return catCache.r;
  let seed = 9173; for(const ch of dk) seed = (seed * 131 + ch.charCodeAt(0)) >>> 0;
  const r = CAT_OPT.map(([nm, o], i) => { let code = null; if(window.OSGen) for(let t = 0; t < 30 && !code; t++){ const lv = OSGen.make(seed + i * 1000 + t, Object.assign({portals:0, keys:0, attempts:30}, o)); if(lv) code = codeOf(lv); } return {nm, code, lv:['쉬움', '보통', '어려움'][i]}; });
  catCache = {d:dk, r}; return r;
}
function miniHTML(code){ const d = mkDecode(code); if(!d) return ''; return `<div class="gal-mini" style="grid-template-columns:repeat(${d.w},1fr)">${d.g.map((c, i) => `<i class="${i === d.s ? 's' : i === d.e ? 'e' : c === '#' ? 'b' : c === '2' ? 'd' : ''}"></i>`).join('')}</div>`; }
function playCode(code, extra){ const d = mkDecode(code); if(!d) return; const Lv = mkLevel(d), sol = window.OSGen ? OSGen.solve(Lv, [Lv.start], 300000) : null; if(!sol){ galMsg('이 방은 풀 수 없어요'); return; } Lv.solution = [Lv.start].concat(sol); audio(); sfx('ui'); startLevel(0, 0, false, Object.assign({L:Lv, code, gal:true}, extra)); }
function shareCode(code){ const url = location.origin + location.pathname + '?room=' + code; try{ if(navigator.share && matchMedia('(pointer:coarse)').matches) navigator.share({title:'한 붓 정리 · 손님 방', url}).catch(() => {}); else navigator.clipboard.writeText(url).then(() => galMsg('링크를 복사했어요'), () => galMsg(url)); }catch(e){ galMsg(url); } }
function openGallery(){
  showOnly('scrGallery'); const dk = todayKey(), done = save.catDone && save.catDone.d === dk ? save.catDone.v : [0, 0, 0];
  const cats = catRooms(), mine = save.rooms || [], gs = save.guests || [];
  const card = (code, title, sub, btns, cls = '') => `<div class="gal-card ${cls}">${miniHTML(code)}<div><b>${title}</b><br><small>${sub}</small></div><div class="gal-btns">${btns}</div></div>`;
  $('galBody').innerHTML = `<div class="gal-h"><b>오늘의 손님 방</b><small>공방 고양이가 매일 새로 내요 · ${done.filter(Boolean).length}/3</small></div>
    <div class="gal-grid">${cats.map((c, i) => c.code ? card(c.code, c.nm, `<span class="gal-cat">🐾 ${c.lv}</span>`, `<button class="go" data-a="cat" data-i="${i}">${done[i] ? '다시 풀기' : '정리하기'}</button>`, done[i] ? 'done' : '') : '').join('')}</div>
    <div class="gal-h"><b>내가 만든 방</b><small>시험해서 풀면 여기 걸려요 · ${mine.length}/12</small></div>
    ${mine.length ? `<div class="gal-grid">${mine.map((r, i) => card(r.c, `내 방 ${mine.length - i}호`, new Date(r.t).toLocaleDateString('ko-KR'), `<button class="go" data-a="mine" data-i="${i}">풀기</button><button data-a="edit" data-i="${i}">고치기</button><button data-a="share" data-c="${r.c}">공유</button>`)).join('')}</div>` : '<div class="gal-empty">아직 걸어 둔 방이 없어요. 정리 공방에서 방을 만들고 직접 풀어 보세요</div>'}
    <div class="gal-h"><b>풀어 본 친구 방</b><small>링크로 받은 방이 모여요</small></div>
    ${gs.length ? `<div class="gal-grid">${gs.map((r, i) => card(r.c, `손님 방 ${gs.length - i}`, new Date(r.t).toLocaleDateString('ko-KR'), `<button class="go" data-a="guest" data-i="${i}">다시 풀기</button><button data-a="share" data-c="${r.c}">공유</button>`, 'done')).join('')}</div>` : '<div class="gal-empty">친구가 보낸 방 링크를 열어 풀면 여기에 남아요</div>'}`;
  $('galBody').querySelectorAll('button[data-a]').forEach(b => b.onclick = () => { const a = b.dataset.a, i = +b.dataset.i;
    if(a === 'cat') playCode(cats[i].code, {guest:true, cat:i});
    else if(a === 'mine') playCode(mine[i].c, {});
    else if(a === 'guest') playCode(gs[i].c, {guest:true});
    else if(a === 'share'){ sfx('ui'); shareCode(b.dataset.c); }
    else if(a === 'edit'){ const d = mkDecode(mine[i].c); if(!d) return; Object.assign(makerState, d, {solved:false, code:''}); sfx('ui'); openMaker(); } });
}
$('mkGallery').onclick = () => { audio(); sfx('ui'); openGallery(); };
{ const q = new URLSearchParams(location.search).get('room'), d = q && mkDecode(q); if(d){ const Lv = mkLevel(d), sol = window.OSGen ? OSGen.solve(Lv, [Lv.start], 300000) : null; if(sol){ Lv.solution = [Lv.start].concat(sol); setTimeout(() => startLevel(0, 0, false, {L:Lv, guest:true, code:q}), 300); } } }
if(window.GameRank) GameRank.init('one-stroke').then(r => { if(!r) return; showOnly('scrRank'); if(r.error) toastTip(r.error); });
requestAnimationFrame(loop);
window.__os = {setStart(v){ startT = v; }, hillRun, roundRun, spanRun, twistRun, trailRun, stitchRun, fibRun, hubRun, cornerRun, peakRun, leanRun, fullRun, evenRun, duoRun, shrinkRun, oddRun, trioRun, finaleRun, askewRun, launchRun, varyRun, coreRun, alignRun, turnRun, breathRun, quartRun, farRun, accelRun, halfSplit, quadDirs, bookendDir, midCenter, segRun, goalRun, waistRun, stretchRun, palinRun, waveRun, smoothRun, diagRun, patrolRun, nimbleRun, pairRun, handsRun, get bfly(){ return bfly; }, startRev, startDark, startWeekly, weeklyLevel, canReverse, get maker(){ return makerState; }, openMaker, openGallery, catRooms, playCode, mkDecode, sfx, stepSound, get state(){ return state; }, canEnter, tryMove, headCell, get done(){ return stepsDone() >= totalNeeded(); }, get L(){ return L; }, get stamps(){ return stamps; }, get ghost(){ return ghost; }, stampState, get path(){ return path; }, get save(){ return save; }, start:(w, l, d) => startLevel(w, l, d), solve:() => { const sol = L.solution; for(let i = path.length; i < sol.length; i++){ if(L.cells.get(sol[i - 1]).portal !== undefined && L.cells.get(sol[i - 1]).pair === sol[i] && path[path.length - 1] === sol[i]) continue; tryMove(sol[i]); } }, gen:generate, getLevel, hint, completeFrom};
})();
