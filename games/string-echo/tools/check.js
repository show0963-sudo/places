// 지도 점검: node tools/check.js → 스테이지마다 출구·악보·새 현에 갈 수 있는지(대략적인 점프 범위로)
const {STAGES} = require('../levels.js');
function check(S, si){
  const rows = S.rows, W = S.w, H = S.h;
  const at = (x, y) => (x < 0 || x >= W) ? '#' : (y < 0 ? ' ' : y >= H ? ' ' : rows[y][x]);
  const res = [];
  const run = (abil) => {
    const A = abil.includes('A'), E = abil.includes('E'), DJ = abil.includes('DJ');
    const solid = ch => ch === '#' || ch === 'V' || (ch === 'C' && !A) || (ch === 'B' && !E) || (ch === 'H' && false);
    const sup = ch => solid(ch) || ch === '=' || ch === 'g' || ch === 'd' || (ch === 'a' && A) || (ch === 'e' && E) || ch === 'H';
    const pass = (x, y) => { const c = at(x, y); return !solid(c) && c !== 'H'; };
    const stand = (x, y) => pass(x, y) && pass(x, y - 1) && at(x, y) !== '^' && sup(at(x, y + 1)) && at(x, y + 1) !== '^';
    let start; for(let y = 0; y < H; y++) for(let x = 0; x < W; x++) if(rows[y][x] === 'P') start = [x, y];
    const seen = new Set([start + '']), q = [start];
    const UP = DJ ? 5 : 3, DX = DJ ? 7 : 4;
    const clear = (x1, y1, x2, y2, U = UP) => { const top = Math.min(y1, y2); for(let ra = top; ra >= top - U; ra--){ let ok = true; for(let y = y1; y >= ra && ok; y--) ok = pass(x1, y) && pass(x1, y - 1); for(let x = Math.min(x1, x2); x <= Math.max(x1, x2) && ok; x++) ok = pass(x, ra) && pass(x, ra - 1); for(let y = ra; y <= y2 && ok; y++) ok = pass(x2, y) && pass(x2, y - 1); if(ok) return true; if(y1 - ra > U) break; } return false; };
    while(q.length){ const [x, y] = q.shift();
      const bj = at(x, y) === 'J', bv = at(x, y + 1) === 'V', up2 = bj ? UP + 5 : bv ? UP + 8 : UP, DXv = bv ? DX + 8 : DX;
      for(let dx = -DXv - 3; dx <= DXv + 3; dx++) for(let dy = -up2; dy <= 12; dy++){
        const nx = x + dx, ny = y + dy; if(!stand(nx, ny) || seen.has(nx + ',' + ny)) continue;
        const maxdx = DXv + Math.max(0, Math.floor(dy / 2)); if(Math.abs(dx) > maxdx) continue;
        if(!clear(x, y, nx, ny, up2)) continue;
        seen.add(nx + ',' + ny); q.push([nx, ny]); }
    }
    run.maxx = Math.max(...[...seen].map(s => +s.split(",")[0])); return seen;
  };
  const before = S.relic ? S.abil.filter(a => a !== S.relic).concat(si >= 3 ? ['DJ'] : []) : S.abil.concat(si >= 3 ? ['DJ'] : []);
  const after = S.abil.concat(si >= 2 ? ['DJ'] : []);
  const s1 = run(before), s2 = run(after); check.mx = run.maxx;
  const near = (set, x, y) => { for(let dx = -1; dx <= 1; dx++) for(let dy = -1; dy <= 2; dy++) if(set.has((x + dx) + ',' + (y + dy))) return true; return false; };
  for(let y = 0; y < S.h; y++) for(let x = 0; x < S.w; x++){ const c = rows[y][x];
    if(c === 'R') res.push(['새 현', x, y, near(s1, x, y)]);
    if(c === 'X') res.push(['출구', x, y, near(s2, x, y)]);
    if(c === '*') res.push(['악보', x, y, near(s2, x, y)]);
    if(c === 'S') res.push(['스위치(화살 높이)', x, y, true]);
  }
  return res;
}
let bad = 0;
STAGES.forEach((S, i) => { const r = check(S, i); const fails = r.filter(a => !a[3]); bad += fails.length; console.log(`${i + 1}. maxx=${check.mx} ${S.name} w=${S.w} 악보 ${S.sheets} ` + (fails.length ? '막힘: ' + fails.map(f => f[0] + '@' + f[1] + ',' + f[2]).join(' ') : '모두 OK')); });
process.exit(bad ? 1 : 0);
