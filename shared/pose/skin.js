/* 운동방: 자세 뼈대 그리기(카메라 위에 겹쳐요)
   세 가지 모양을 한곳에서 그려요. 따라 하기(follow.js)와 종목 분석(analyze.js)이 같이 써요.
   - line  빛 선: 얇은 흰 빛 선 + 은은한 파란 번짐, 관절은 작은 빛 점
   - glass 유리 구슬: 반투명 유리관 + 유리 구슬 관절(하이라이트·테두리)
   - aurora 오로라: 파랑→하늘 그라데이션 선 + 몸통 유리 면, 관절은 얇은 고리
   상태 색: 보통 파랑(#0A84FF), 좋음 초록(#30D158), 주의 주황(#FF9F0A). 빨강은 쓰지 않아요. */

export const SKINS = [
  { k:'line', n:'빛 선' },
  { k:'glass', n:'유리 구슬' },
  { k:'aurora', n:'오로라' }
];
const KEY = 'gym.poseSkin';
export function skinName(){ try { const s = new URLSearchParams(location.search).get('skin') || localStorage.getItem(KEY); return SKINS.some(x => x.k === s) ? s : 'glass'; } catch(e){ return 'glass'; } }
export function setSkin(k){ try { localStorage.setItem(KEY, k); } catch(e){} }

const TONE = {
  base:{ a:'#0A84FF', b:'#64D2FF', rgb:'10,132,255' },
  ok:{ a:'#30D158', b:'#66E3A0', rgb:'48,209,88' },
  warn:{ a:'#FF9F0A', b:'#FFC56B', rgb:'255,159,10' }
};
const FONT = 'Pretendard Variable, Pretendard, -apple-system, sans-serif';

/* o: { P(i)->[x,y], vis(i)->0~1, bones:[[a,b]], joints:[i], warn:Set, ok:bool, head:i(코), chip:{at:i, text}, skin, min:.4 } */
export function drawSkeleton(ctx, o){
  const W = ctx.canvas.width, H = ctx.canvas.height, skin = o.skin || skinName(), min = o.min ?? .4;
  const warn = o.warn || new Set(), tone = o.ok ? TONE.ok : TONE.base;
  const on = i => o.vis(i) >= min, P = o.P;
  // 크기는 어깨 폭에 맞춰요(멀리 서면 가늘게, 가까우면 굵게)
  let u = Math.max(W, H) / 150;
  if(on(11) && on(12)){ const [a, b] = [P(11), P(12)], sw = Math.hypot(a[0] - b[0], a[1] - b[1]); if(sw > 8) u = Math.min(Math.max(sw / 19, Math.max(W, H) / 260), Math.max(W, H) / 105); }
  const bones = o.bones.filter(([a, b]) => on(a) && on(b));
  const tOf = (a, b) => warn.has(a) && warn.has(b) ? TONE.warn : tone;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';

  if(skin === 'aurora'){
    // 몸통 유리 면
    const torso = [11, 12, 24, 23];
    if(torso.every(on)){
      ctx.beginPath(); torso.forEach((i, n) => { const [x, y] = P(i); n ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath();
      const [ax, ay] = P(11), [cx, cy] = P(24), g = ctx.createLinearGradient(ax, ay, cx, cy);
      g.addColorStop(0, `rgba(${tone.rgb},.20)`); g.addColorStop(1, 'rgba(100,210,255,.06)');
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = u * .18; ctx.stroke();
    }
    ctx.shadowBlur = u * 2.4;
    for(const [a, b] of bones){ const t = tOf(a, b), [x1, y1] = P(a), [x2, y2] = P(b), g = ctx.createLinearGradient(x1, y1, x2, y2);
      g.addColorStop(0, t.a); g.addColorStop(1, t.b); ctx.shadowColor = `rgba(${t.rgb},.85)`; ctx.strokeStyle = g; ctx.lineWidth = u * .62;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
    ctx.shadowBlur = 0;
    for(const i of o.joints){ if(!on(i)) continue; const [x, y] = P(i), t = warn.has(i) ? TONE.warn : tone;
      ctx.beginPath(); ctx.arc(x, y, u * .95, 0, 7); ctx.fillStyle = 'rgba(8,12,24,.55)'; ctx.fill();
      ctx.lineWidth = u * .28; ctx.strokeStyle = warn.has(i) ? t.b : 'rgba(255,255,255,.92)'; ctx.stroke(); }
  } else if(skin === 'line'){
    // 바깥 번짐 → 안쪽 흰 선
    for(const [a, b] of bones){ const t = tOf(a, b), [x1, y1] = P(a), [x2, y2] = P(b);
      ctx.shadowColor = `rgba(${t.rgb},.95)`; ctx.shadowBlur = u * 3; ctx.strokeStyle = `rgba(${t.rgb},.35)`; ctx.lineWidth = u * .9;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.shadowBlur = u * 1.2; ctx.shadowColor = 'rgba(255,255,255,.8)'; ctx.strokeStyle = t === TONE.warn ? '#FFE2B8' : 'rgba(255,255,255,.96)'; ctx.lineWidth = u * .3;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
    for(const i of o.joints){ if(!on(i)) continue; const [x, y] = P(i), t = warn.has(i) ? TONE.warn : tone;
      const g = ctx.createRadialGradient(x, y, 0, x, y, u * 2); g.addColorStop(0, `rgba(${t.rgb},.55)`); g.addColorStop(1, `rgba(${t.rgb},0)`);
      ctx.shadowBlur = 0; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, u * 2, 0, 7); ctx.fill();
      ctx.shadowBlur = u; ctx.shadowColor = '#fff'; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, u * .45, 0, 7); ctx.fill(); }
    ctx.shadowBlur = 0;
  } else {
    // 유리관: 넓은 서리 판 + 가는 하이라이트
    for(const [a, b] of bones){ const t = tOf(a, b), [x1, y1] = P(a), [x2, y2] = P(b);
      ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = u * 1.5; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = `rgba(${t.rgb},.32)`; ctx.lineWidth = u * .95; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = u * .2; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
    for(const i of o.joints){ if(!on(i)) continue; const [x, y] = P(i), t = warn.has(i) ? TONE.warn : tone, r = u * 1.15;
      ctx.shadowColor = `rgba(${t.rgb},.6)`; ctx.shadowBlur = u * 1.6;
      const g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.45, `rgba(${t.rgb},.55)`); g.addColorStop(1, `rgba(${t.rgb},.85)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
      ctx.lineWidth = u * .18; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.ellipse(x - r * .35, y - r * .42, r * .28, r * .16, -.6, 0, 7); ctx.fill(); }
  }
  if(o.chip && on(o.chip.at)) chip(ctx, P(o.chip.at), o.chip.text, u, o.chip.warn ? TONE.warn : tone, W);
  ctx.restore();
}

function headRing(ctx, P, h, u, stroke, lw, fill){
  const [a, b] = [P(11), P(12)], [x, y] = P(h), r = Math.max(u * 2, Math.hypot(a[0] - b[0], a[1] - b[1]) * .28);
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); if(fill){ ctx.fillStyle = fill; ctx.fill(); } ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke();
}

/* 각도·값 유리 칩 */
export function chip(ctx, at, text, u, tone = TONE.base, W = ctx.canvas.width){
  const fs = Math.round(Math.max(W / 30, u * 2.3)); ctx.save(); ctx.font = `650 ${fs}px ${FONT}`;
  const tw = ctx.measureText(text).width, ph = fs * .55, h = fs + ph * 1.1, w = tw + ph * 2 + fs * .7;
  let x = at[0] + u * 2.6, y = at[1] - h / 2; if(x + w > W - 6) x = at[0] - u * 2.6 - w; y = Math.max(6, y);
  ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = u * 2; ctx.shadowOffsetY = u * .4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fillStyle = 'rgba(28,30,40,.55)'; ctx.fill(); ctx.shadowColor = 'transparent';
  const g = ctx.createLinearGradient(x, y, x, y + h); g.addColorStop(0, 'rgba(255,255,255,.26)'); g.addColorStop(1, 'rgba(255,255,255,.06)'); ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = Math.max(1, u * .14); ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.stroke();
  ctx.fillStyle = tone.b; ctx.beginPath(); ctx.arc(x + ph + fs * .22, y + h / 2, fs * .2, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(text, x + ph + fs * .7, y + h / 2 + 1); ctx.restore();
}

/* 손·도구 궤적: 끝으로 갈수록 굵고 밝은 빛 꼬리 */
export function drawTrail(ctx, pts, o = {}){
  if(pts.length < 2) return;
  const W = ctx.canvas.width, skin = o.skin || skinName(), u = o.u || Math.max(ctx.canvas.width, ctx.canvas.height) / 150;
  const c = skin === 'line' ? '255,255,255' : skin === 'aurora' ? '100,210,255' : '255,255,255', glow = skin === 'line' ? '10,132,255' : skin === 'aurora' ? '10,132,255' : '100,210,255';
  ctx.save(); ctx.lineCap = 'round'; ctx.shadowColor = `rgba(${glow},.9)`;
  for(let i = 1; i < pts.length; i++){ if(!pts[i] || !pts[i-1]) continue; const k = i / (pts.length - 1);
    ctx.shadowBlur = u * 2.5 * k; ctx.strokeStyle = `rgba(${c},${.08 + .82 * k * k})`; ctx.lineWidth = u * (.15 + 1.05 * k);
    ctx.beginPath(); ctx.moveTo(pts[i-1][0], pts[i-1][1]); ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); }
  const e = pts[pts.length - 1]; if(e){ ctx.shadowBlur = u * 3; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(e[0], e[1], u * .7, 0, 7); ctx.fill(); }
  ctx.restore(); void W;
}

/* 예전 모양(비교용) */
export function drawOld(ctx, o){
  const W = ctx.canvas.width, on = i => o.vis(i) >= .4, P = o.P, lw = Math.max(3, W / 160), warn = o.warn || new Set();
  ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = lw;
  for(const [a, b] of o.bones){ if(!on(a) || !on(b)) continue; const [x1, y1] = P(a), [x2, y2] = P(b); ctx.strokeStyle = warn.has(a) && warn.has(b) ? 'rgba(255,69,58,.95)' : 'rgba(255,255,255,.92)'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  for(const i of o.joints){ if(!on(i)) continue; const [x, y] = P(i); ctx.fillStyle = warn.has(i) ? '#FF453A' : '#0A84FF'; ctx.beginPath(); ctx.arc(x, y, lw * 1.5, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, W / 260); ctx.stroke(); ctx.lineWidth = lw; }
  ctx.restore();
}
