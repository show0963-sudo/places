// 육각 칸 계산 (축 좌표 q,r · 뾰족한 위쪽)
export const DIRS = [[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
export const key = (q, r) => q + ',' + r;
export const dist = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.r - b.r) + Math.abs(a.q + a.r - b.q - b.r)) / 2;
export const neighbors = (q, r) => DIRS.map(([dq, dr]) => ({ q: q + dq, r: r + dr }));
// 방향 번호(0~5): a에서 b를 볼 때 가장 가까운 방향
export function dirTo(a, b){
  const dq = b.q - a.q, dr = b.r - a.r;
  const x = dq + dr / 2, z = dr * 0.866;
  const ang = Math.atan2(-z, x); // 0 = 동쪽, 반시계
  return ((Math.round(ang / (Math.PI / 3)) % 6) + 6) % 6;
}
// 홀수 줄 밀린 격자 → 축 좌표
export const offsetToAxial = (col, row) => ({ q: col - (row - (row & 1)) / 2, r: row });
// 직선(사거리·시야용)
export function line(a, b){
  const n = dist(a, b), out = [];
  for(let i = 0; i <= n; i++){
    const t = n === 0 ? 0 : i / n;
    const q = a.q + (b.q - a.q) * t + 1e-6, r = a.r + (b.r - a.r) * t + 1e-6, s = -q - r;
    let rq = Math.round(q), rr = Math.round(r), rs = Math.round(s);
    const dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs - s);
    if(dq > dr && dq > ds) rq = -rr - rs; else if(dr > ds) rr = -rq - rs;
    out.push({ q: rq, r: rr });
  }
  return out;
}
export const ring = (c, rad) => {
  if(rad === 0) return [{ q: c.q, r: c.r }];
  const out = []; let q = c.q + DIRS[4][0] * rad, r = c.r + DIRS[4][1] * rad;
  for(let i = 0; i < 6; i++) for(let j = 0; j < rad; j++){ out.push({ q, r }); q += DIRS[i][0]; r += DIRS[i][1]; }
  return out;
};
export const area = (c, rad) => { const o = []; for(let k = 0; k <= rad; k++) o.push(...ring(c, k)); return o; };
