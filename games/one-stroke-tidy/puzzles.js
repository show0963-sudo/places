/* 한 붓 정리 퍼즐 만들기 (게임과 미리 만들기 도구가 함께 써요)
   방 = 직사각형에서 가구 칸을 뺀 곳. 시작 칸과 충전기(끝 칸)를 정하고, 풀이기로 답이 있는지 확인해요.
   "아무렇게나 가도 깨지는" 퍼즐을 막으려고 쉬운 길 찾기(갈 곳 적은 칸부터)로 풀리면 버려요. */
(function(root){
'use strict';
function rng(seed){ let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const ITEMS = ['book', 'sock', 'cup', 'plant', 'ball', 'paper', 'shirt', 'toy'];
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const K = (x, y) => x + ',' + y, P = k => k.split(',').map(Number);
// 컨베이어(belt: D4 방향)는 화살표 쪽으로, 왁스(wax)는 들어온 방향 그대로 다음 칸이 정해져요
function forced(L, h, prev){
  const c = L.cells.get(h); if(!c) return null; const [x, y] = P(h);
  if(c.belt !== undefined){ const [a, b] = D4[c.belt]; return K(x + a, y + b); }
  if(c.turn && prev){ const [px, py] = P(prev); const dx = x - px, dy = y - py; if(Math.abs(dx) + Math.abs(dy) === 1) return c.turn > 0 ? K(x - dy, y + dx) : K(x + dy, y - dx); }
  if(c.wax && prev){ const [px, py] = P(prev); if(Math.abs(px - x) + Math.abs(py - y) === 1) return K(2 * x - px, 2 * y - py); }
  return null;
}
// 규칙: cells Map(k -> {cap, portal, pair, key, door}), start, end(없으면 아무 데서나 끝)
function rules(L){
  return {
    ok(st, k){ const c = L.cells.get(k); if(!c) return false; if((st.vis.get(k) || 0) >= c.cap) return false;
      if(c.door !== undefined && !st.keys.has(c.door)) return false;
      if(c.portal !== undefined && (st.vis.get(c.pair) || 0) >= 1) return false;
      if(L.end && k === L.end && st.cnt + 1 < st.need) return false; // 충전기는 마지막에만
      return true; }
  };
}
// 문턱(gate: D4 방향): 그 방향으로 움직일 때만 들어갈 수 있어요
function gateOk(L, from, to){ const c = L.cells.get(to); if(!c || c.gate === undefined || !from) return true; const [a, b] = P(from), [x, y] = P(to); return x - a === D4[c.gate][0] && y - b === D4[c.gate][1]; }
function need(L){ let s = 0; for(const c of L.cells.values()) s += c.cap; return s; }
function initState(L, pth){
  const st = {vis:new Map(), keys:new Set(), cnt:0, need:need(L)};
  for(const k of pth){ st.vis.set(k, (st.vis.get(k) || 0) + 1); st.cnt++; const c = L.cells.get(k); if(c.key !== undefined) st.keys.add(c.key); }
  return st;
}
// 풀이기: 지금 선(pth)에서 끝까지 가는 길. 막다른 칸·끊긴 칸을 미리 잘라요.
function solve(L, pth, budget){
  const R = rules(L), st = initState(L, pth), out = []; let nodes = 0;
  const avail = (k, from) => { const [x, y] = P(k); let n = 0; for(const [a, b] of D4){ const q = K(x + a, y + b); if(q === from){ n++; continue; } const c = L.cells.get(q); if(c && (st.vis.get(q) || 0) < c.cap) n++; } return n; };
  const prune = h => {
    // 막다른 칸 검사: 갈 수 있는 이웃이 하나뿐인 칸은 끝 칸이어야 해요
    let left = 0, dead = 0;
    for(const [k, c] of L.cells){ const r = c.cap - (st.vis.get(k) || 0); if(r <= 0) continue; left++;
      if(k === h || c.portal !== undefined) continue;
      const a = avail(k, h);
      if(a === 0) return false;
      if(a === 1 && r >= 2) return false;
      if(a === 1){ if(L.end){ if(k !== L.end) return false; } else if(++dead > 1) return false; }
    }
    if(!left) return true;
    const seen = new Set([h]), q = [h];
    while(q.length){ const k = q.pop(); const [x, y] = P(k); const c = L.cells.get(k); const nb = D4.map(([a, b]) => K(x + a, y + b)); if(c && c.portal !== undefined) nb.push(c.pair);
      for(const n of nb){ if(seen.has(n)) continue; const cc = L.cells.get(n); if(!cc || (st.vis.get(n) || 0) >= cc.cap) continue; seen.add(n); q.push(n); } }
    for(const [k, c] of L.cells) if(c.cap - (st.vis.get(k) || 0) > 0 && !seen.has(k)) return false;
    return true;
  };
  const add = k => { st.vis.set(k, (st.vis.get(k) || 0) + 1); st.cnt++; out.push(k); const c = L.cells.get(k); if(c.key !== undefined && !st.keys.has(c.key)){ st.keys.add(c.key); return true; } return false; };
  const del = (k, kk) => { st.vis.set(k, st.vis.get(k) - 1); st.cnt--; out.pop(); if(kk) st.keys.delete(L.cells.get(k).key); };
  const go = (h, prev) => {
    if(st.cnt >= st.need) return !L.end || h === L.end;
    if(++nodes > budget) return false;
    if(!prune(h)) return false;
    const [x, y] = P(h);
    const fz = forced(L, h, prev);
    const mv = D4.map(([a, b]) => K(x + a, y + b)).filter(k => k !== prev && R.ok(st, k) && gateOk(L, h, k) && (!fz || k === fz));
    mv.sort((a, b) => avail(a, h) - avail(b, h));
    for(const k of mv){
      const k1 = add(k), c = L.cells.get(k); let r;
      if(c.portal !== undefined){ const k2 = add(c.pair); r = go(c.pair, k); if(!r) del(c.pair, k2); }
      else r = go(k, h);
      if(r) return true; del(k, k1);
    }
    return false;
  };
  const pv = pth.length >= 2 ? pth[pth.length - 2] : null;
  const found = go(pth[pth.length - 1], pv); solve.nodes = nodes;
  return found ? out : (nodes > budget ? undefined : null);
}
// 쉬운 길 찾기로 몇 번 해 보고 깨지는 비율(되돌리기 없이)
function greedyRate(L, tries, R){
  const RL = rules(L); let win = 0;
  for(let t = 0; t < tries; t++){
    const st = initState(L, [L.start]); let h = L.start, prev = null;
    while(true){
      const [x, y] = P(h), fz = forced(L, h, prev); const mv = D4.map(([a, b]) => K(x + a, y + b)).filter(k => k !== prev && RL.ok(st, k) && gateOk(L, h, k) && (!fz || k === fz));
      if(!mv.length) break;
      const sc = k => { const [x2, y2] = P(k); let n = 0; for(const [a, b] of D4){ const q = K(x2 + a, y2 + b); if(q !== h && RL.ok(st, q)) n++; } return n + R() * .9; };
      const k = t % 2 ? mv[Math.floor(R() * mv.length)] : mv.reduce((a, b) => sc(a) <= sc(b) ? a : b);
      st.vis.set(k, (st.vis.get(k) || 0) + 1); st.cnt++; const c = L.cells.get(k); if(c.key !== undefined) st.keys.add(c.key); prev = h; h = k;
      if(c.portal !== undefined){ st.vis.set(c.pair, 1); st.cnt++; prev = k; h = c.pair; }
    }
    if(st.cnt >= st.need && (!L.end || h === L.end)) win++;
  }
  return win / tries;
}
// o: {w, h, blocks, doubles, portals, keys, dock, maxEasy, budget}
function make(seed, o){
  for(let attempt = 0; attempt < (o.attempts || 200); attempt++){
    const R = rng(seed * 7919 + attempt * 104729 + 17);
    const cells = new Map(), blocks = [];
    for(let y = 0; y < o.h; y++) for(let x = 0; x < o.w; x++) cells.set(K(x, y), {x, y, cap:1, item:ITEMS[Math.floor(R() * ITEMS.length)], rot:R() * .6 - .3});
    // 가구: 가장자리에 붙은 1~2칸짜리 덩어리 위주
    let tries = 0;
    while(blocks.length < (o.blocks || 0) && tries++ < 200){
      const k = K(Math.floor(R() * o.w), Math.floor(R() * o.h)); if(!cells.has(k)) continue;
      cells.delete(k);
      // 방이 둘로 갈라지면 되돌려요
      const ks = [...cells.keys()], seen = new Set([ks[0]]), q = [ks[0]];
      while(q.length){ const [x, y] = P(q.pop()); for(const [a, b] of D4){ const n = K(x + a, y + b); if(cells.has(n) && !seen.has(n)){ seen.add(n); q.push(n); } } }
      if(seen.size !== cells.size){ const [x, y] = P(k); cells.set(k, {x, y, cap:1, item:ITEMS[Math.floor(R() * ITEMS.length)], rot:0}); continue; }
      blocks.push(k);
    }
    const ks = [...cells.keys()], pickFree = used => { for(let i = 0; i < 80; i++){ const k = ks[Math.floor(R() * ks.length)]; if(!used.has(k)) return k; } return null; };
    const used = new Set();
    const start = pickFree(used); used.add(start);
    let end = null; if(o.dock){ for(let i = 0; i < 40; i++){ const e = pickFree(used); const [a, b] = P(start), [c, d] = P(e); if(Math.abs(a - c) + Math.abs(b - d) >= 2){ end = e; break; } } if(!end) continue; used.add(end); }
    const inner = k => { const [x, y] = P(k); return D4.every(([a, b]) => cells.has(K(x + a, y + b))); };
    for(let i = 0; i < (o.doubles || 0); i++){ let k = null; for(let t = 0; t < 40 && !k; t++){ const q = pickFree(used); if(q && inner(q)) k = q; } if(!k) break; cells.get(k).cap = 2; used.add(k); }
    for(let i = 0; i < (o.portals || 0); i++){ const a = pickFree(used); used.add(a); const b = pickFree(used); used.add(b); if(!a || !b) break; const [ax, ay] = P(a), [bx, by] = P(b); if(Math.abs(ax - bx) + Math.abs(ay - by) < 3) continue; cells.get(a).portal = i; cells.get(a).pair = b; cells.get(b).portal = i; cells.get(b).pair = a; }
    for(let i = 0; i < (o.keys || 0); i++){ const a = pickFree(used); used.add(a); const b = pickFree(used); used.add(b); if(!a || !b) break; cells.get(a).key = i; cells.get(b).door = i; }
    for(let i = 0; i < (o.belts || 0); i++){ for(let t = 0; t < 40; t++){ const q = pickFree(used); if(!q) break; const c = cells.get(q); if(c.cap !== 1) continue; const [x, y] = P(q), opts = [0, 1, 2, 3].filter(d => { const n = K(x + D4[d][0], y + D4[d][1]); return cells.has(n) && n !== start && cells.get(n).portal === undefined; }); if(!opts.length) continue; c.belt = opts[Math.floor(R() * opts.length)]; used.add(q); break; } }
    for(let i = 0; i < (o.wax || 0); i++){ for(let t = 0; t < 40; t++){ const q = pickFree(used); if(!q || !inner(q) || cells.get(q).cap !== 1) continue; cells.get(q).wax = true; used.add(q); break; } }
    for(let i = 0; i < (o.turns || 0); i++){ for(let t = 0; t < 40; t++){ const q = pickFree(used); if(!q || cells.get(q).cap !== 1) continue; cells.get(q).turn = R() < .5 ? 1 : -1; used.add(q); break; } }
    for(let i = 0; i < (o.gates || 0); i++){ for(let t = 0; t < 40; t++){ const q = pickFree(used); if(!q) break; const c = cells.get(q); if(c.cap !== 1) continue; const [x, y] = P(q), opts = [0, 1, 2, 3].filter(d => { const b = cells.get(K(x - D4[d][0], y - D4[d][1])); return b && b.portal === undefined; }); if(!opts.length) continue; c.gate = opts[Math.floor(R() * opts.length)]; used.add(q); break; } }
    const L = {w:o.w, h:o.h, cells, blocks, start, end};
    const sol = solve(L, [start], o.budget || 60000);
    if(!sol) continue;
    const easy = greedyRate(L, 40, R);
    if(o.maxEasy !== undefined && easy > o.maxEasy) continue;
    L.solution = [start, ...sol]; L.easy = easy;
    return L;
  }
  return null;
}
// 미리 만든 퍼즐(JSON)을 Map 형태로
function inflate(j){ const cells = new Map(); for(const c of j.c){ const o = {x:c[0], y:c[1], cap:c[2] || 1, item:ITEMS[c[3] || 0], rot:(c[4] || 0) / 100}; if(c[5] !== undefined && c[5] !== null) { o.portal = c[5]; o.pair = c[6]; } if(c[7] !== undefined && c[7] !== null) o.key = c[7]; if(c[8] !== undefined && c[8] !== null) o.door = c[8]; if(c[9] !== undefined && c[9] !== null) o.belt = c[9]; if(c[10]) o.wax = true; if(c[11]) o.turn = c[11]; if(c[12]) o.gate = c[12] - 1; cells.set(o.x + ',' + o.y, o); } return {w:j.w, h:j.h, cells, blocks:j.b, start:j.s, end:j.e || null, solution:j.sol}; }
function deflate(L){ return {w:L.w, h:L.h, b:L.blocks, s:L.start, e:L.end, sol:L.solution, c:[...L.cells.values()].map(c => [c.x, c.y, c.cap, ITEMS.indexOf(c.item), Math.round(c.rot * 100), c.portal ?? null, c.pair ?? null, c.key ?? null, c.door ?? null].concat(c.belt !== undefined || c.wax || c.turn || c.gate !== undefined ? [c.belt ?? null, c.wax ? 1 : null] : []).concat(c.turn || c.gate !== undefined ? [c.turn || null] : []).concat(c.gate !== undefined ? [c.gate + 1] : []))}; }
const api = {make, solve, forced, gateOk, greedyRate, inflate, deflate, rng, ITEMS};
if(typeof module !== 'undefined') module.exports = api; else root.OSGen = api;
})(typeof window !== 'undefined' ? window : globalThis);
