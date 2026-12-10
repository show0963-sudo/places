/* 점화 궤도 (Ignition Orbit) — 게임방 9호작
   세로 슈팅. 연료(액체·메탄·하이브리드·고체) × 크기(소·중·대) 로켓, 관성 있는 연소 비행, 미사일 6종, 6구역+보스, 무한 궤도. */
'use strict';
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const esc = t => String(t).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const fmt = n => Math.round(n || 0).toLocaleString('ko-KR');
const IS_TOUCH = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
if(IS_TOUCH) document.body.classList.add('touch');

/* ── 저장 ── */
const KEY = 'ignition.v1';
function freshSave(){
  return {v:1, parts:0, fuel:'liquid', size:'m', own:{fuel:{liquid:1}, size:{m:1}}, slots:['homing', null, null], mis:{homing:1}, up:{},
    stages:{}, endless:{best:0, time:0}, used:{fuel:{}, size:{}},
    stats:{plays:0, kills:0, graze:0, parts:0, bosses:0, clears:0, overs:0, ramKills:0, sepKills:0, boostT:0, empErase:0, droneBlocks:0, bombs:0, time:0, deaths:0, maxCombo:0},
    ach:{}, set:{music:true, sfx:true, vib:true, shake:true, sens:1.2}, seen:{}};
}
let save = (() => { try{ const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if(s && s.v === 1){ const f = freshSave(); for(const k in f) if(s[k] === undefined) s[k] = f[k]; for(const k in f.stats) if(s.stats[k] === undefined) s.stats[k] = 0; for(const k in f.set) if(s.set[k] === undefined) s.set[k] = f.set[k]; return s; } }catch(e){} return freshSave(); })();
function persist(){ try{ localStorage.setItem(KEY, JSON.stringify(save)); }catch(e){} }
const fuelOf = id => FUELS.find(f => f.id === id) || FUELS[0];
const sizeOf = id => SIZES.find(s => s.id === id) || SIZES[1];
const misOf = id => MISSILES.find(m => m.id === id);
const upLv = id => save.up[id] || 0;
const cleared = () => STAGES.filter((_, i) => (save.stages[i] || {}).clear).length;

/* ── 화면 ── */
const cv = $('cv'); let ctx = cv.getContext('2d');
const FW = 450; let FH = 800, W = 0, H = 0, DPR = 1, SC = 1, OX = 0, OY = 0;
function resize(){
  DPR = Math.min(window.AutoQ ? AutoQ.cap('ignition', 2) : 2, devicePixelRatio || 1);
  W = innerWidth; H = innerHeight; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  FH = W < H ? clamp(FW * H / W, 720, 980) : 800;
  SC = Math.min(W / FW, H / FH); OX = (W - FW * SC) / 2; OY = (H - FH * SC) / 2;
}
addEventListener('resize', resize); resize();

/* ── 그림 조각(미리 그려 두기) ── */
let MKRES = 2;
function mk(w, h, f, res){ res = res || MKRES; const c = document.createElement('canvas'); c.width = Math.ceil(w * res); c.height = Math.ceil(h * res); const g = c.getContext('2d'); g.scale(res, res); f(g, w, h); c.res = res; return c; }
function shade(hex, k){ const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255; const t = k < 0 ? 0 : 255, p = Math.abs(k); r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b); return `rgb(${r},${g},${b})`; }

// 로켓 몸체 (위를 봄). 크기마다 생김이 달라요: 소형=날렵한 한 단, 중형=날개 셋, 대형=옆 부스터 둘
const rocketCache = {};
function rocketSprite(fuelId, sizeId){
  const k = fuelId + sizeId; if(rocketCache[k]) return rocketCache[k];
  const F = fuelOf(fuelId), S = sizeOf(sizeId), s = S.scale;
  const w = 70 * s, h = 96 * s;
  const bw = (sizeId === 's' ? 9 : 11) * s, bl = (sizeId === 's' ? 54 : 58) * s;
  const metal = (g, x, half, base) => { const gr = g.createLinearGradient(x - half, 0, x + half, 0); gr.addColorStop(0, shade(base, -.42)); gr.addColorStop(.16, shade(base, -.08)); gr.addColorStop(.3, '#FFFFFF'); gr.addColorStop(.42, base); gr.addColorStop(.78, shade(base, -.22)); gr.addColorStop(1, shade(base, -.55)); return gr; };
  const c = mk(w, h, (g) => {
    g.translate(w / 2, h * .1);
    // 그림자
    g.save(); g.globalAlpha = .2; g.fillStyle = '#000'; g.beginPath(); g.ellipse(5 * s, bl * .55 + 8 * s, bw * 1.7, bl * .55, 0, 0, TAU); g.fill(); g.restore();
    const fin = (side) => {
      g.save(); g.scale(side, 1);
      g.beginPath(); g.moveTo(bw * .75, bl * .56); g.bezierCurveTo(bw * 1.7, bl * .64, bw * 2.5, bl * .8, bw * 2.55, bl * 1.04); g.lineTo(bw * 1.5, bl * .98); g.lineTo(bw * .9, bl * .92); g.closePath();
      const gr = g.createLinearGradient(bw, bl * .6, bw * 2.4, bl); gr.addColorStop(0, shade(F.trim, .25)); gr.addColorStop(.5, F.trim); gr.addColorStop(1, shade(F.trim, -.45));
      g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = .9; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 1; g.beginPath(); g.moveTo(bw * .8, bl * .57); g.bezierCurveTo(bw * 1.7, bl * .65, bw * 2.45, bl * .81, bw * 2.5, bl * 1.02); g.stroke();
      g.restore();
    };
    const bell = (x, y, bw2) => { const gr = g.createLinearGradient(x - bw2, 0, x + bw2, 0); gr.addColorStop(0, '#22252C'); gr.addColorStop(.35, '#8E95A3'); gr.addColorStop(.6, '#454A55'); gr.addColorStop(1, '#16181D'); g.fillStyle = gr; g.beginPath(); g.moveTo(x - bw2 * .55, y); g.lineTo(x + bw2 * .55, y); g.quadraticCurveTo(x + bw2 * .7, y + 4 * s, x + bw2, y + 8 * s); g.lineTo(x - bw2, y + 8 * s); g.quadraticCurveTo(x - bw2 * .7, y + 4 * s, x - bw2 * .55, y); g.fill();
      g.fillStyle = shade(F.col, .2); g.globalAlpha = .9; g.fillRect(x - bw2 * .92, y + 7 * s, bw2 * 1.84, 1.3 * s); g.globalAlpha = 1; };
    if(sizeId === 'l'){ // 옆 부스터
      for(const side of [-1, 1]){
        const x = side * bw * 1.55, y0 = bl * .3, hw = bw * .55;
        g.fillStyle = metal(g, x, hw, F.body); g.beginPath(); g.moveTo(x, y0 - bw * 1.1); g.bezierCurveTo(x + hw, y0 - bw * .6, x + hw, y0, x + hw, y0 + bw * .2); g.lineTo(x + hw, bl * .95); g.lineTo(x - hw, bl * .95); g.lineTo(x - hw, y0 + bw * .2); g.bezierCurveTo(x - hw, y0, x - hw, y0 - bw * .6, x, y0 - bw * 1.1); g.fill();
        g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = .9; g.stroke();
        g.fillStyle = F.trim; g.fillRect(x - hw, bl * .62, hw * 2, 2.5 * s); g.fillStyle = '#2A2E38'; g.fillRect(x - hw, bl * .86, hw * 2, 2 * s);
        g.strokeStyle = 'rgba(0,0,0,.14)'; g.lineWidth = .6; for(let yy = y0 + bw; yy < bl * .9; yy += bl * .1){ g.beginPath(); g.moveTo(x - hw, yy); g.lineTo(x + hw, yy); g.stroke(); }
        bell(x, bl * .95, hw * .9);
      }
    }
    fin(-1); fin(1);
    // 몸통
    g.fillStyle = metal(g, 0, bw, F.body); g.beginPath(); g.moveTo(0, -bl * .1); g.bezierCurveTo(bw * .9, bl * .04, bw, bl * .2, bw, bl * .34); g.lineTo(bw, bl); g.lineTo(-bw, bl); g.lineTo(-bw, bl * .34); g.bezierCurveTo(-bw, bl * .2, -bw * .9, bl * .04, 0, -bl * .1); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.stroke();
    g.save(); g.clip();
    // 코 끝
    const ng = g.createLinearGradient(-bw, 0, bw, 0); ng.addColorStop(0, shade(F.trim, -.4)); ng.addColorStop(.32, shade(F.trim, .35)); ng.addColorStop(.5, F.trim); ng.addColorStop(1, shade(F.trim, -.5)); g.fillStyle = ng; g.fillRect(-bw, -bl * .12, bw * 2, bl * .19);
    // 판넬 선·리벳
    g.strokeStyle = 'rgba(0,0,0,.13)'; g.lineWidth = .6;
    for(let yy = bl * .14; yy < bl; yy += bl * .09){ g.beginPath(); g.moveTo(-bw, yy); g.lineTo(bw, yy); g.stroke(); }
    g.beginPath(); g.moveTo(-bw * .35, bl * .1); g.lineTo(-bw * .35, bl); g.stroke();
    g.fillStyle = 'rgba(0,0,0,.25)'; for(let xx = -bw * .8; xx <= bw * .8; xx += bw * .4){ g.beginPath(); g.arc(xx, bl * .47, .55 * s, 0, TAU); g.fill(); g.beginPath(); g.arc(xx, bl * .57, .55 * s, 0, TAU); g.fill(); }
    // 띠: 단 사이 검은 띠 + 색 띠
    const band = g.createLinearGradient(0, bl * .49, 0, bl * .55); band.addColorStop(0, '#454B58'); band.addColorStop(.5, '#1E2128'); band.addColorStop(1, '#3A3F4A'); g.fillStyle = band; g.fillRect(-bw, bl * .49, bw * 2, bl * .06);
    g.fillStyle = shade(F.trim, -.1); g.fillRect(-bw, bl * .7, bw * 2, 2.6 * s); g.fillRect(-bw, bl * .88, bw * 2, 2 * s);
    // 화살 무늬
    g.fillStyle = shade(F.trim, .1); g.globalAlpha = .85; g.beginPath(); g.moveTo(-bw * .5, bl * .8); g.lineTo(0, bl * .74); g.lineTo(bw * .5, bl * .8); g.lineTo(bw * .5, bl * .83); g.lineTo(0, bl * .77); g.lineTo(-bw * .5, bl * .83); g.fill(); g.globalAlpha = 1;
    // 긴 반사광
    g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(-bw * .55, bl * .1, bw * .16, bl * .85);
    g.restore();
    // 창
    const wy = bl * .28, wr = bw * .44;
    g.fillStyle = shade(F.trim, -.35); g.beginPath(); g.arc(0, wy, wr + 1.6 * s, 0, TAU); g.fill();
    g.beginPath(); g.arc(0, wy, wr, 0, TAU); const wg = g.createRadialGradient(-wr * .35, wy - wr * .35, 1, 0, wy, wr); wg.addColorStop(0, '#F2FDFF'); wg.addColorStop(.35, '#7FD0F5'); wg.addColorStop(1, '#123E80'); g.fillStyle = wg; g.fill();
    g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(-wr * .35, wy - wr * .35, wr * .28, wr * .16, -.6, 0, TAU); g.fill();
    // 자세 제어 분사구
    g.fillStyle = '#3A3F4A'; for(const sx of [-1, 1]) g.fillRect(sx * bw - (sx > 0 ? 1.4 * s : 0), bl * .16, 1.4 * s, 3 * s);
    // 격자 날개(대형)
    if(sizeId === 'l') for(const sx of [-1, 1]){ g.save(); g.translate(sx * (bw + 3 * s), bl * .2); g.fillStyle = '#3A3F4A'; g.fillRect(-2.5 * s, -2.5 * s, 5 * s, 5 * s); g.strokeStyle = '#9AA3B5'; g.lineWidth = .5; for(let q = -2; q <= 2; q += 1.25){ g.beginPath(); g.moveTo(q * s, -2.5 * s); g.lineTo(q * s, 2.5 * s); g.stroke(); g.beginPath(); g.moveTo(-2.5 * s, q * s); g.lineTo(2.5 * s, q * s); g.stroke(); } g.restore(); }
    // 가운데 날개
    if(sizeId !== 's'){ g.fillStyle = shade(F.trim, -.3); g.beginPath(); g.moveTo(-1.5 * s, bl * .72); g.lineTo(1.5 * s, bl * .72); g.lineTo(1.1 * s, bl * 1.07); g.lineTo(-1.1 * s, bl * 1.07); g.fill(); }
    bell(0, bl, bw * .78);
  }, 3);
  return rocketCache[k] = {c, w, h, ox:w / 2, oy:h * .1, nozzle:[bl + 8 * s], bw, side:sizeId === 'l' ? 1.55 * bw : 0, sideY:bl * .95 + 8 * s};
}

// 적 그림
const ESPR = {};
function enemySprites(){
  const navy = '#24304F', steel = '#5D6B8A', red = '#E0352B';
  const body = (g, x, y, w, h, c1, c2) => { const gr = g.createLinearGradient(x - w, 0, x + w, 0); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; };
  ESPR.drone = mk(34, 34, g => { g.translate(17, 17); g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.arc(3, 4, 13, 0, TAU); g.fill();
    for(const a of [0, 1, 2, 3]){ g.save(); g.rotate(a * Math.PI / 2 + Math.PI / 4); g.fillStyle = steel; g.fillRect(-2, 4, 4, 9); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(0, 13, 4.5, 0, TAU); g.fill(); g.restore(); }
    body(g, 0, 0, 9, 9, '#7C89A8', navy); g.beginPath(); g.arc(0, 0, 8.5, 0, TAU); g.fill(); g.fillStyle = red; g.beginPath(); g.arc(0, 2, 3.2, 0, TAU); g.fill(); g.fillStyle = '#FFD0C8'; g.beginPath(); g.arc(-1, 1, 1.1, 0, TAU); g.fill(); });
  ESPR.swoop = mk(36, 36, g => { g.translate(18, 18); g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.moveTo(3, 18); g.lineTo(-13, -4); g.lineTo(19, -4); g.fill();
    body(g, 0, 0, 16, 16, '#F0A33C', '#B85A12'); g.beginPath(); g.moveTo(0, 15); g.lineTo(-16, -8); g.lineTo(-5, -6); g.lineTo(0, -14); g.lineTo(5, -6); g.lineTo(16, -8); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.stroke();
    g.fillStyle = navy; g.beginPath(); g.ellipse(0, 1, 3.2, 6, 0, 0, TAU); g.fill(); });
  ESPR.fighter = mk(44, 44, g => { g.translate(22, 22); g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.moveTo(4, 24); g.lineTo(-16, -2); g.lineTo(24, -2); g.fill();
    body(g, 0, 0, 20, 20, '#8B98B8', '#2E3A5C'); g.beginPath(); g.moveTo(0, 20); g.lineTo(-6, 6); g.lineTo(-20, 2); g.lineTo(-20, -4); g.lineTo(-6, -6); g.lineTo(-4, -18); g.lineTo(4, -18); g.lineTo(6, -6); g.lineTo(20, -4); g.lineTo(20, 2); g.lineTo(6, 6); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.stroke();
    g.fillStyle = red; g.fillRect(-20, -4, 5, 6); g.fillRect(15, -4, 5, 6); g.fillStyle = '#FFCE5C'; g.beginPath(); g.ellipse(0, 4, 3, 6, 0, 0, TAU); g.fill(); });
  ESPR.turret = mk(46, 46, g => { g.translate(23, 23); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(3, 4, 19, 0, TAU); g.fill();
    g.fillStyle = '#4A5470'; g.beginPath(); for(let i = 0; i < 8; i++){ const a = i / 8 * TAU + Math.PI / 8; g.lineTo(Math.cos(a) * 19, Math.sin(a) * 19); } g.fill();
    g.fillStyle = '#6E7A98'; g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.25)'; g.stroke(); });
  ESPR.turretGun = mk(46, 46, g => { g.translate(23, 23); g.fillStyle = '#2A3150'; g.fillRect(-3, 0, 6, 18); g.fillStyle = navy; g.beginPath(); g.arc(0, 0, 8, 0, TAU); g.fill(); g.fillStyle = red; g.beginPath(); g.arc(0, 0, 3, 0, TAU); g.fill(); });
  ESPR.bomber = mk(84, 84, g => { g.translate(42, 42); g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(5, 6, 40, 16, 0, 0, TAU); g.fill();
    body(g, 0, 0, 40, 40, '#9AA6C2', '#3A4668'); g.beginPath(); g.moveTo(-40, -2); g.lineTo(-8, -10); g.lineTo(-6, -30); g.lineTo(6, -30); g.lineTo(8, -10); g.lineTo(40, -2); g.lineTo(40, 6); g.lineTo(8, 8); g.lineTo(6, 30); g.lineTo(-6, 30); g.lineTo(-8, 8); g.lineTo(-40, 6); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.3; g.stroke();
    for(const x of [-26, -14, 14, 26]){ g.fillStyle = '#2A3150'; g.beginPath(); g.arc(x, 2, 4.5, 0, TAU); g.fill(); g.fillStyle = red; g.beginPath(); g.arc(x, 2, 1.8, 0, TAU); g.fill(); }
    g.fillStyle = '#FFCE5C'; g.beginPath(); g.ellipse(0, 16, 4, 7, 0, 0, TAU); g.fill(); g.fillStyle = red; g.fillRect(-40, -2, 6, 8); g.fillRect(34, -2, 6, 8); });
  ESPR.mine = mk(34, 34, g => { g.translate(17, 17); g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.arc(3, 4, 12, 0, TAU); g.fill();
    g.strokeStyle = '#3A4668'; g.lineWidth = 3; for(let i = 0; i < 8; i++){ const a = i / 8 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 9, Math.sin(a) * 9); g.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); g.stroke(); }
    const gr = g.createRadialGradient(-3, -3, 1, 0, 0, 11); gr.addColorStop(0, '#FF8A7A'); gr.addColorStop(1, '#8E1E18'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 10, 0, TAU); g.fill(); });
  ESPR.laser = mk(48, 48, g => { g.translate(24, 24); g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(4, 5, 20, 14, 0, 0, TAU); g.fill();
    body(g, 0, 0, 20, 20, '#B8C2DA', '#46527A'); g.beginPath(); g.moveTo(-20, -8); g.lineTo(20, -8); g.lineTo(14, 10); g.lineTo(6, 14); g.lineTo(-6, 14); g.lineTo(-14, 10); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.stroke();
    g.fillStyle = '#22E0FF'; g.beginPath(); g.arc(0, 10, 5, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-1, 9, 1.8, 0, TAU); g.fill(); });
  ESPR.carrier = mk(92, 92, g => { g.translate(46, 46); g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(5, 6, 30, 42, 0, 0, TAU); g.fill();
    body(g, 0, 0, 30, 30, '#A0AAC4', '#384466'); g.beginPath(); g.moveTo(-18, -42); g.lineTo(18, -42); g.lineTo(30, -20); g.lineTo(30, 30); g.lineTo(16, 42); g.lineTo(-16, 42); g.lineTo(-30, 30); g.lineTo(-30, -20); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.3; g.stroke();
    g.fillStyle = '#2A3150'; g.fillRect(-8, -30, 16, 60); g.fillStyle = '#FFCE5C'; for(let y = -26; y < 30; y += 10) g.fillRect(-1.5, y, 3, 5);
    g.fillStyle = red; g.beginPath(); g.arc(-20, 20, 4, 0, TAU); g.arc(20, 20, 4, 0, TAU); g.fill(); });
  ESPR.shield = mk(42, 42, g => { g.translate(21, 21); g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.arc(3, 4, 15, 0, TAU); g.fill();
    body(g, 0, 0, 15, 15, '#7C89A8', '#2A3150'); g.beginPath(); g.moveTo(0, -14); g.lineTo(14, -2); g.lineTo(10, 12); g.lineTo(-10, 12); g.lineTo(-14, -2); g.closePath(); g.fill(); g.fillStyle = '#FFCE5C'; g.beginPath(); g.arc(0, 0, 4, 0, TAU); g.fill(); });
  ESPR.splitter = mk(40, 40, g => { g.translate(20, 20); g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.arc(3, 4, 15, 0, TAU); g.fill();
    for(let i = 0; i < 3; i++){ g.save(); g.rotate(i / 3 * TAU); body(g, 0, 0, 8, 8, '#C26BFF', '#5A2A9A'); g.beginPath(); g.arc(0, -7, 8, 0, TAU); g.fill(); g.restore(); }
    g.fillStyle = '#FFE07A'; g.beginPath(); g.arc(0, 0, 4, 0, TAU); g.fill(); });
  // 탄
  ESPR.eb = {};
  for(const [k, c] of [['r', '#FF3B4E'], ['o', '#FF9A3C'], ['p', '#C26BFF'], ['b', '#2F9BFF'], ['g', '#2ED47A']]){
    ESPR.eb[k] = mk(24, 24, g => { const gr = g.createRadialGradient(12, 12, 1, 12, 12, 12); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#fff'); gr.addColorStop(.5, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 24, 24); });
  }
  ESPR.glow = mk(64, 64, g => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,220,150,.8)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  ESPR.smoke = mk(48, 48, g => { const gr = g.createRadialGradient(24, 24, 0, 24, 24, 24); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 48, 48); });
  ESPR.cloud = mk(220, 120, g => { g.fillStyle = '#fff'; for(const [x, y, r] of [[60, 70, 40], [100, 55, 50], [150, 70, 42], [120, 85, 38], [80, 88, 30], [175, 85, 26]]){ const gr = g.createRadialGradient(x, y, r * .3, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } });
  ESPR.island = mk(160, 120, g => { g.translate(80, 60); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(0, 0, 76, 52, .2, 0, TAU); g.fill(); g.fillStyle = '#F2D79A'; g.beginPath(); g.ellipse(0, 0, 66, 44, .2, 0, TAU); g.fill(); g.fillStyle = '#4FA86A'; g.beginPath(); g.ellipse(-4, -3, 52, 32, .25, 0, TAU); g.fill(); g.fillStyle = '#3B8A55'; for(const [x, y] of [[-20, -8], [8, -12], [22, 6], [-6, 10]]){ g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); } });
  ESPR.ice = mk(130, 90, g => { g.translate(65, 45); g.fillStyle = 'rgba(200,240,255,.25)'; g.beginPath(); g.ellipse(0, 0, 62, 40, 0, 0, TAU); g.fill(); g.fillStyle = '#E9F7FF'; g.beginPath(); g.moveTo(-50, -10); g.lineTo(-20, -34); g.lineTo(30, -28); g.lineTo(56, 2); g.lineTo(30, 30); g.lineTo(-30, 26); g.closePath(); g.fill(); g.fillStyle = '#BFE3F5'; g.beginPath(); g.moveTo(30, 30); g.lineTo(56, 2); g.lineTo(42, 4); g.lineTo(20, 22); g.closePath(); g.fill(); });
  ESPR.crater = mk(110, 80, g => { g.translate(55, 40); g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(0, 0, 48, 32, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(4, 5, 44, 28, 0, 0, Math.PI); g.fill(); g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(-3, -3, 38, 22, 0, 0, TAU); g.fill(); });
  ESPR.rock = mk(70, 70, g => { g.translate(35, 35); const gr = g.createLinearGradient(-25, -25, 25, 25); gr.addColorStop(0, '#9A93A8'); gr.addColorStop(1, '#3E3850'); g.fillStyle = gr; g.beginPath(); for(let i = 0; i < 9; i++){ const a = i / 9 * TAU, r = 22 + Math.sin(i * 3.7) * 6; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.arc(-6, 4, 5, 0, TAU); g.arc(8, -6, 3.5, 0, TAU); g.fill(); });
}
MKRES = 3; enemySprites(); MKRES = 2;

// 미사일 아이콘(SVG)
function misSvg(id, col){
  col = col || (misOf(id) || {}).col || '#888';
  const P = {
    homing:`<path d="M12 3c2 2 2.6 4.6 2.6 7.4V17H9.4v-6.6C9.4 7.6 10 5 12 3z" fill="${col}"/><path d="M9.4 14l-2.6 3.4h2.6zM14.6 14l2.6 3.4h-2.6z" fill="${shade(col, -.3)}"/><path d="M10.5 18h3l-1.5 3z" fill="#FFC83C"/>`,
    cluster:`<circle cx="12" cy="9" r="5" fill="${col}"/><circle cx="6" cy="16" r="2.4" fill="${col}"/><circle cx="12" cy="18" r="2.4" fill="${col}"/><circle cx="18" cy="16" r="2.4" fill="${col}"/>`,
    pierce:`<path d="M12 2l3 6v12l-3 2-3-2V8z" fill="${col}"/><path d="M12 5v14" stroke="#fff" stroke-width="1.4"/>`,
    napalm:`<path d="M12 3c3 4 6 6.5 6 10.5A6 6 0 016 13.5C6 10 8 9 9 6.5c1 2 2 2.5 3 2.5 0-2 0-4 0-6z" fill="${col}"/><path d="M12 12c1.5 1.6 3 2.6 3 4.4a3 3 0 01-6 0c0-1.4 1.6-2.4 3-4.4z" fill="#FFE07A"/>`,
    emp:`<path d="M13 2L5 13h6l-1 9 8-11h-6z" fill="${col}" stroke="${shade(col, -.35)}" stroke-width=".8"/>`,
    orbit:`<circle cx="12" cy="12" r="8" fill="none" stroke="${col}" stroke-width="1.6" stroke-dasharray="3 2.4"/><circle cx="12" cy="12" r="3" fill="${shade(col, -.3)}"/><circle cx="19.5" cy="9" r="2.8" fill="${col}"/>`,
  };
  return `<svg viewBox="0 0 24 24">${P[id] || ''}</svg>`;
}

/* ── 입력 ── */
const keys = {};
const input = {dx:0, dy:0, boost:false, boostBtn:false, touch:null};
addEventListener('keydown', e => {
  if(e.repeat && keys[e.code]) return; keys[e.code] = true;
  if(state === 'play'){
    if(e.code === 'KeyX' || e.code === 'KeyK') bomb();
    if(e.code === 'KeyC' || e.code === 'KeyQ' || e.code === 'KeyL') overburn();
    if(e.code === 'Escape' || e.code === 'KeyP') pause();
    if(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  } else if(state === 'pause' && e.code === 'Escape') resume();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for(const k in keys) keys[k] = false; input.touch = null; input.boostBtn = false; });
function toField(cx, cy){ return [(cx - OX) / SC, (cy - OY) / SC]; }
cv.addEventListener('pointerdown', e => {
  if(state !== 'play' || !G) return; Snd.init();
  const [fx, fy] = toField(e.clientX, e.clientY);
  input.touch = {id:e.pointerId, sx:fx, sy:fy, px:G.P.x, py:G.P.y, tx:G.P.x, ty:G.P.y};
  cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
});
cv.addEventListener('pointermove', e => {
  const T = input.touch; if(!T || T.id !== e.pointerId) return;
  const [fx, fy] = toField(e.clientX, e.clientY), k = save.set.sens || 1.2;
  T.tx = clamp(T.px + (fx - T.sx) * k, 12, FW - 12); T.ty = clamp(T.py + (fy - T.sy) * k, 50, FH - 70);
  // 끝까지 밀면 기준점을 옮겨 손가락이 화면 밖으로 안 나가게
  if(T.tx <= 12 || T.tx >= FW - 12){ T.px = T.tx; T.sx = fx; }
  if(T.ty <= 50 || T.ty >= FH - 70){ T.py = T.ty; T.sy = fy; }
});
const endTouch = e => { if(input.touch && input.touch.id === e.pointerId) input.touch = null; };
cv.addEventListener('pointerup', endTouch); cv.addEventListener('pointercancel', endTouch);
function holdBtn(el, on, off){
  el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Snd.init(); el.classList.add('on'); on(); el.setPointerCapture && el.setPointerCapture(e.pointerId); });
  const up = e => { el.classList.remove('on'); off && off(); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
}
holdBtn($('skBoost'), () => { input.boostBtn = true; }, () => { input.boostBtn = false; });
holdBtn($('skBomb'), () => bomb());
holdBtn($('skOver'), () => overburn());

/* ── 한 판 ── */
let state = 'title', G = null;
function rng(seed){ let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function buildWaves(si, D, seed, t0, t1){
  const R = rng(seed), out = []; let t = t0 || 2.5; const end = t1 || D.dur; let midDone = !!t1;
  const W = {drone:5, swoop:4, fighter:3, turret:2.4, bomber:1.1, mine:1.6, laser:1.4, carrier:.5, shield:1.8, splitter:1.6};
  const pool = D.pool;
  while(t < end - 3){
    if(!midDone && t > end * .5){ out.push({t, type:D.mid, form:'mid'}); t += 9; midDone = true; continue; }
    let sum = 0; for(const p of pool) sum += W[p]; let r = R() * sum, type = pool[0];
    for(const p of pool){ r -= W[p]; if(r <= 0){ type = p; break; } }
    let form = 'single', n = 1;
    if(type === 'drone'){ form = ['line', 'v', 'column', 'sine'][Math.floor(R() * 4)]; n = 5 + Math.floor(R() * 2 + si * .3); }
    else if(type === 'swoop'){ form = R() < .5 ? 'swoopL' : 'swoopR'; n = 5 + Math.floor(si * .4); }
    else if(type === 'fighter'){ form = 'pair'; n = 2 + (R() < .35 + si * .08 ? 1 : 0); }
    else if(type === 'turret'){ form = 'ground'; n = 2 + Math.floor(R() * 2); }
    else if(type === 'mine'){ form = 'field'; n = 4 + Math.floor(R() * 3); }
    else if(type === 'laser'){ form = 'pair'; n = 1 + (R() < .4 ? 1 : 0); }
    else if(type === 'shield' || type === 'splitter'){ form = 'pair'; n = 2 + (R() < .3 ? 1 : 0); }
    out.push({t, type, form, n, x:.15 + R() * .7, side:R() < .5 ? -1 : 1});
    const big = {bomber:4.5, carrier:7, laser:2.6, turret:2, mine:2.2}[type] || 2.3;
    t += big / D.dens * (.8 + R() * .45) * (1 - .2 * ((t - (t0 || 0)) / (end - (t0 || 0))));
  }
  return out;
}
function newRun(mode, si){
  const F = fuelOf(save.fuel), S = sizeOf(save.size);
  const D = mode === 'endless' ? STAGES[0] : STAGES[si];
  const armor = S.armor + (upLv('armor') >= 1) + (upLv('armor') >= 3) + (upLv('armor') >= 5);
  const slots = save.slots.slice(0, S.slots).filter(id => id && save.mis[id]).map(id => ({id, cd:.6 + Math.random() * .4}));
  const capMul = 1 + .15 * upLv('tank');
  G = {mode, si:mode === 'endless' ? 0 : si, D, t:0, wi:0, level:0, eLevel:0, waves:buildWaves(si, D, 1000 + si * 77), score:0, combo:0, comboT:0, maxCombo:0, kills:0, graze:0, parts:0, hits:0, bossHit:0,
    pb:[], eb:[], en:[], pk:[], fx:[], zones:[], beams:[], seps:[], bolts:[], decor:[], forms:{}, boss:null, phase:'fly', shake:0, hs:0, warnT:0, clearT:0, deadT:0, bgY:0, scroll:D.scroll,
    power:1, mBonus:0, bombs:S.bombs, over:0, overT:0, F, S, bossKills:0, ramKills:0, sepKills:0, bombKillMax:0, fuelUsed:F.id, flashT:0, endlessBoss:0,
    P:{x:FW / 2, y:FH - 110, vx:0, vy:0, r:S.r, armor, maxArmor:armor, inv:2, fuel:F.id === 'solid' ? 2 + (upLv('tank') >= 2) + (upLv('tank') >= 4) : F.cap * capMul, cap:F.id === 'solid' ? 2 + (upLv('tank') >= 2) + (upLv('tank') >= 4) : F.cap * capMul,
      heat:0, overheat:false, boosting:false, boostWas:false, regenWait:0, dashT:0, sepT:0, fireT:0, slots, drones:[], tilt:0, flame:0, shield:0}};
  if(slots.some(s => s.id === 'orbit')) setupDrones();
  // 이륙 연출: 아래에서 올라와요
  G.P.y = FH + 60; G.P.vy = -420; G.intro = 1.1;
  save.stats.plays++; save.used.fuel[F.id] = 1; save.used.size[S.id] = 1; ach('first');
  if(Object.keys(save.used.fuel).length >= 4) ach('fuels'); if(Object.keys(save.used.size).length >= 3) ach('sizes');
  persist();
}
const misLv = id => Math.min(7, (save.mis[id] || 1) + G.mBonus);
function setupDrones(){ const lv = misLv('orbit'), n = Math.min(4, 1 + Math.floor(lv / 2)); const P = G.P; while(P.drones.length < n) P.drones.push({a:P.drones.length / n * TAU, alive:true, rt:0, ft:Math.random() * .4}); }

/* ── 플레이어: 연소와 관성 ── */
function engineStats(boosting){
  const F = G.F, S = G.S; let acc = S.acc * F.acc * (1 + .08 * upLv('nozzle')), vmax = S.vmax * F.vmax;
  if(boosting){ acc *= F.boostAcc; vmax *= F.boostV; }
  if(G.overT > 0){ acc *= 1.25; vmax *= 1.2; }
  return {acc, vmax};
}
function updatePlayer(dt){
  const P = G.P, F = G.F;
  if(G.intro > 0){ G.intro -= dt; P.vy = lerp(P.vy, -40, dt * 2.2); P.y += P.vy * dt; if(P.y < FH - 130) G.intro = 0; P.flame = 1.4; return; }
  if(G.phase === 'dead') return;
  // 방향 입력
  let dx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), dy = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
  if(G.bot) { dx = G.bot.dx; dy = G.bot.dy; }
  const wantBoost = keys.ShiftLeft || keys.ShiftRight || keys.Space || input.boostBtn || (G.bot && G.bot.boost);
  const press = wantBoost && !P.boostWas; P.boostWas = wantBoost;
  // 부스트 / 연소
  if(F.id === 'solid'){
    P.boosting = false;
    if(P.fuel < P.cap){ P.sepT += dt; if(P.sepT >= 7){ P.sepT = 0; P.fuel++; } }
    if(press && P.fuel >= 1){ P.fuel--; separate(dx, dy); }
  } else {
    if(F.id === 'hybrid' && press && P.fuel >= 20 && !P.overheat){ P.fuel -= 20; ignitionDash(dx, dy); }
    P.boosting = wantBoost && P.fuel > 0 && !P.overheat;
    if(P.boosting){
      P.fuel = Math.max(0, P.fuel - F.drain * dt); P.regenWait = .35; save.stats.boostT += dt;
      if(F.heat){ P.heat += F.heat * (1 - .12 * upLv('cool')) * dt; if(P.heat >= 100){ P.heat = 100; P.overheat = true; Snd.sfx('overheat'); toast('과열! 식을 때까지 부스트를 못 써요'); ach('heat'); } }
    } else {
      P.regenWait -= dt; if(P.regenWait <= 0) P.fuel = Math.min(P.cap, P.fuel + F.regen * (1 + .15 * upLv('pump')) * dt);
      P.heat = Math.max(0, P.heat - F.cool * dt); if(P.overheat && P.heat <= 30) P.overheat = false;
    }
  }
  const {acc, vmax} = engineStats(P.boosting);
  // 원하는 속도
  let wx = 0, wy = 0;
  if(input.touch){ wx = (input.touch.tx - P.x) * 11; wy = (input.touch.ty - P.y) * 11; const l = Math.hypot(wx, wy); if(l > vmax){ wx *= vmax / l; wy *= vmax / l; } }
  else if(dx || dy){ const l = Math.hypot(dx, dy); wx = dx / l * vmax; wy = dy / l * vmax; }
  if(P.dashT > 0){ P.dashT -= dt; }
  else {
    let ax = wx - P.vx, ay = wy - P.vy; const need = Math.hypot(ax, ay);
    const slowing = Math.hypot(wx, wy) < Math.hypot(P.vx, P.vy) - 1;
    const step = acc * (slowing && F.decel ? F.decel : 1) * dt;
    if(need > step){ ax *= step / need; ay *= step / need; }
    P.vx += ax; P.vy += ay;
    const sp = Math.hypot(P.vx, P.vy), cap = vmax * 1.02; if(sp > cap){ P.vx *= lerp(1, cap / sp, Math.min(1, dt * 6)); P.vy *= lerp(1, cap / sp, Math.min(1, dt * 6)); }
  }
  P.x += P.vx * dt; P.y += P.vy * dt;
  if(P.x < 14){ P.x = 14; P.vx = Math.max(0, P.vx); } if(P.x > FW - 14){ P.x = FW - 14; P.vx = Math.min(0, P.vx); }
  if(P.y < 50){ P.y = 50; P.vy = Math.max(0, P.vy); } if(P.y > FH - 70){ P.y = FH - 70; P.vy = Math.min(0, P.vy); }
  P.tilt = lerp(P.tilt, clamp(P.vx / 300, -1, 1), Math.min(1, dt * 10));
  const thr = Math.hypot(wx, wy) / Math.max(1, vmax);
  P.flame = lerp(P.flame, (P.boosting || P.dashT > 0 ? 1.6 : .55 + thr * .45 - Math.max(0, P.vy) / 900) * (G.overT > 0 ? 1.4 : 1), Math.min(1, dt * 12));
  Snd.boost(P.boosting || P.dashT > 0 ? 1 : G.overT > 0 ? .7 : 0, P.boosting ? .6 + P.heat / 200 : .3);
  if(P.inv > 0) P.inv -= dt;
  // 연기 자국
  if(Math.random() < (P.boosting ? .9 : .35)) G.fx.push({k:'smoke', x:P.x + rnd(-3, 3), y:P.y + 34 * G.S.scale, vx:rnd(-12, 12), vy:G.scroll + rnd(40, 90), life:.7, max:.7, s:rnd(6, 10) * G.S.scale, col:F.id === 'methane' ? '#CFE9FF' : '#fff'});
  // 쏘기
  fireGun(dt); fireMissiles(dt); updateDrones(dt);
}
function ignitionDash(dx, dy){
  const P = G.P; let l = Math.hypot(dx, dy); if(!l){ dx = 0; dy = -1; l = 1; }
  P.vx = dx / l * 700; P.vy = dy / l * 700; P.dashT = .3; P.inv = Math.max(P.inv, .38); P.ramHit = new Set();
  Snd.sfx('ignite'); G.shake = Math.max(G.shake, 5); vib(20);
  for(let i = 0; i < 16; i++){ const a = rnd(0, TAU); G.fx.push({k:'spark', x:P.x, y:P.y + 20, vx:Math.cos(a) * 240, vy:Math.sin(a) * 240, life:.4, max:.4, s:3, col:'#E6B8FF'}); }
  G.fx.push({k:'ring', x:P.x, y:P.y + 18, r:10, R:70, life:.35, max:.35, col:'#C26BFF'});
}
function separate(dx, dy){
  const P = G.P; let l = Math.hypot(dx, dy); if(!l){ dx = 0; dy = -1; l = 1; }
  P.vx = dx / l * 820; P.vy = dy / l * 820; P.dashT = .42; P.inv = Math.max(P.inv, .5);
  G.seps.push({x:P.x, y:P.y + 26, vx:-dx / l * 60 + rnd(-30, 30), vy:G.scroll + 40 - dy / l * 60, t:.55, rot:0});
  Snd.sfx('sep'); G.shake = Math.max(G.shake, 4); vib(25);
  G.fx.push({k:'ring', x:P.x, y:P.y + 20, r:8, R:60, life:.3, max:.3, col:'#FFC83C'});
}
function fireGun(dt){
  const P = G.P; P.fireT -= dt; if(P.fireT > 0) return;
  let iv = G.S.fire; if(G.F.id === 'liquid' && P.boosting) iv /= 1.3; if(G.overT > 0) iv *= .8; P.fireT += iv; if(P.fireT < -iv) P.fireT = 0;
  const dmg = G.S.dmg * (1 + .1 * upLv('gun')), sc = G.S.id === 'l' ? 1.2 : G.S.id === 's' ? .85 : 1;
  const pat = [[[-6, 0], [6, 0]], [[-9, 0], [0, 0], [9, 0]], [[-8, 0], [0, 0], [8, 0], [-12, -.12], [12, .12]], [[-12, 0], [-4, 0], [4, 0], [12, 0], [-14, -.16], [14, .16]], [[-16, 0], [-8, 0], [0, 0], [8, 0], [16, 0], [-14, -.14], [14, .14], [-18, -.27], [18, .27]]][G.power - 1];
  const y = P.y - 30 * G.S.scale;
  for(const [ox, a] of pat) G.pb.push({k:'g', x:P.x + ox * sc, y, vx:Math.sin(a) * 920, vy:-Math.cos(a) * 920, dmg:dmg * (a ? .7 : 1), r:5, life:1.2});
  Snd.sfx('shot');
}
function nearestEnemy(x, y, maxD, skip){
  let best = null, bd = maxD || 1e9;
  for(const e of G.en){ if(e.dead || e.y < -10 || (skip && skip.has(e))) continue; const d = Math.hypot(e.x - x, e.y - y); if(d < bd){ bd = d; best = e; } }
  if(G.boss && G.boss.on && !(skip && skip.has(G.boss))){ const d = Math.hypot(G.boss.x - x, G.boss.y - y); if(d < bd){ best = G.boss; } }
  return best;
}
function fireMissiles(dt){
  const P = G.P;
  for(const s of P.slots){
    if(s.id === 'orbit') continue;
    const lv = misLv(s.id);
    s.max = {homing:1.5 - .08 * lv, cluster:2.4 - .1 * lv, pierce:1.9 - .1 * lv, napalm:3 - .15 * lv, emp:2.6 - .12 * lv}[s.id];
    s.cd -= dt * (G.overT > 0 ? 1.6 : 1); if(s.cd > 0) continue;
    if(s.id === 'emp' || s.id === 'napalm'){ if(!nearestEnemy(P.x, P.y, s.id === 'emp' ? 320 : 520)){ s.cd = .2; continue; } }
    s.cd = s.max;
    const y = P.y - 10;
    if(s.id === 'homing'){
      const n = 1 + Math.ceil(lv / 2);
      for(let i = 0; i < n; i++){ const a = -Math.PI / 2 + (i - (n - 1) / 2) * .5; G.pb.push({k:'hm', x:P.x + (i - (n - 1) / 2) * 10, y, vx:Math.cos(a) * 260, vy:Math.sin(a) * 260, dmg:3 + lv, r:6, life:2.6, ang:a}); }
      Snd.sfx('missile');
    } else if(s.id === 'cluster'){
      G.pb.push({k:'cl', x:P.x, y, vx:0, vy:-380, dmg:4, r:7, life:.5, lv}); Snd.sfx('missile');
    } else if(s.id === 'pierce'){
      G.pb.push({k:'pc', x:P.x, y:y - 10, vx:0, vy:-760, dmg:6 + lv * 2, r:7 + lv * .8, life:1.4, hit:new Set()}); Snd.sfx('missile');
    } else if(s.id === 'napalm'){
      const e = nearestEnemy(P.x, P.y, 520); const tx = e ? e.x : P.x, ty = e ? Math.max(40, e.y) : P.y - 240;
      G.pb.push({k:'np', x:P.x, y, sx:P.x, sy:y, tx, ty, t:0, T:.5, lv, r:0, life:9}); Snd.sfx('missile');
    } else if(s.id === 'emp'){ empStrike(lv); }
  }
}
function empStrike(lv){
  const P = G.P, hit = new Set(); let x = P.x, y = P.y - 20, erased = 0; const pts = [[x, y]];
  for(let i = 0; i < 2 + lv; i++){
    const e = nearestEnemy(x, y, i ? 220 : 320, hit); if(!e) break; hit.add(e);
    pts.push([e.x, e.y]); damage(e, 4 + lv * 1.5, 'emp'); x = e.x; y = e.y;
    for(const b of G.eb) if(!b.dead && Math.hypot(b.x - x, b.y - y) < 42 + lv * 4){ b.dead = true; erased++; G.fx.push({k:'spark', x:b.x, y:b.y, vx:0, vy:0, life:.25, max:.25, s:3, col:'#7BE0FF'}); }
  }
  if(pts.length > 1){ G.bolts.push({pts, life:.22, max:.22}); Snd.sfx('zap'); }
  save.stats.empErase += erased; if(erased >= 20) ach('emp');
}
function updateDrones(dt){
  const P = G.P; if(!P.drones.length) return;
  const lv = misLv('orbit');
  for(let i = 0; i < P.drones.length; i++){
    const d = P.drones[i]; d.a += dt * 2.4; d.x = P.x + Math.cos(d.a) * 48; d.y = P.y + Math.sin(d.a) * 40;
    if(!d.alive){ d.rt -= dt; if(d.rt <= 0){ d.alive = true; } continue; }
    d.ft -= dt; if(d.ft <= 0){ d.ft = .45; G.pb.push({k:'g', x:d.x, y:d.y - 8, vx:0, vy:-820, dmg:1 + lv * .3, r:4, life:1.2, dr:1}); }
    for(const b of G.eb){ if(!b.dead && Math.hypot(b.x - d.x, b.y - d.y) < b.r + 9){ b.dead = true; d.alive = false; d.rt = 4 - .3 * lv; save.stats.droneBlocks++; if(save.stats.droneBlocks >= 50) ach('drone'); G.fx.push({k:'ring', x:d.x, y:d.y, r:4, R:26, life:.25, max:.25, col:'#7CE08A'}); Snd.sfx('shield'); break; } }
  }
}

/* ── 적 ── */
function diff(){ return G.mode === 'endless' ? Math.min(5, G.eLevel) + G.eLevel * .25 : G.si; }
function hpMul(){ return 1 + .32 * diff(); }
function spawnEnemy(type, x, y, o){
  const E = ENEMIES[type], hp = E.hp * hpMul();
  const e = Object.assign({type, x, y, vx:0, vy:0, hp, max:hp, r:E.r, t:0, ft:rnd(.6, 1.6), flash:0, score:E.score, partsV:E.parts, ground:!!E.ground, ang:Math.PI / 2}, o || {});
  G.en.push(e); return e;
}
function spawnWave(w){
  const si = diff(), fid = 'f' + (G.formN = (G.formN || 0) + 1);
  const mark = e => { e.form = fid; return e; };
  const n = w.n || 1, X = w.x * FW;
  if(w.form === 'mid'){
    const e = spawnEnemy(w.type, FW / 2, -50, {mid:true, hp:ENEMIES[w.type].hp * hpMul() * 2.2}); e.max = e.hp; toast(w.type === 'carrier' ? '모함 접근!' : '중폭격기 접근!'); return;
  }
  G.forms[fid] = {n:0, killed:0, x:X, y:0, item:n >= 4};
  for(let i = 0; i < n; i++){
    let e;
    if(w.type === 'drone'){
      if(w.form === 'line') e = spawnEnemy('drone', FW * (.15 + .7 * i / (n - 1)), -30, {ai:'down', vy:120 + si * 8});
      else if(w.form === 'v') e = spawnEnemy('drone', X + (i - (n - 1) / 2) * 34, -30 - Math.abs(i - (n - 1) / 2) * 30, {ai:'down', vy:130 + si * 8});
      else if(w.form === 'column') e = spawnEnemy('drone', X, -30 - i * 42, {ai:'down', vy:150 + si * 8});
      else e = spawnEnemy('drone', X, -30 - i * 40, {ai:'sine', vy:120, x0:clamp(X, 90, FW - 90), amp:70, ph:i * .5});
    } else if(w.type === 'swoop'){
      const s = w.form === 'swoopL' ? -1 : 1; e = spawnEnemy('swoop', s < 0 ? -30 - i * 36 : FW + 30 + i * 36, 60 + i * 10, {ai:'swoop', side:s, sp:240 + si * 10, delay:i * .14});
    } else if(w.type === 'fighter') e = spawnEnemy('fighter', clamp(X + (i - (n - 1) / 2) * 90, 40, FW - 40), -40 - i * 20, {ai:'hover', stopY:90 + i * 40 + Math.random() * 60, stay:3.5 + Math.random() * 1.5});
    else if(w.type === 'turret') e = spawnEnemy('turret', clamp(FW * (.15 + Math.random() * .7), 40, FW - 40), -40 - i * 70, {ai:'ground'});
    else if(w.type === 'bomber') e = spawnEnemy('bomber', clamp(X, 80, FW - 80), -60, {ai:'bomber', stopY:130 + Math.random() * 50, stay:9});
    else if(w.type === 'mine') e = spawnEnemy('mine', FW * (.1 + Math.random() * .8), -30 - i * 60, {ai:'mine', vy:55 + si * 4, ph:Math.random() * 6});
    else if(w.type === 'laser') e = spawnEnemy('laser', clamp(X + (i ? 150 * w.side : 0), 40, FW - 40), -40, {ai:'laser', stopY:110 + Math.random() * 120, shots:0});
    else if(w.type === 'carrier') e = spawnEnemy('carrier', clamp(X, 90, FW - 90), -60, {ai:'carrier', stopY:120, stay:14});
    else if(w.type === 'shield') e = spawnEnemy('shield', clamp(X + (i - (n - 1) / 2) * 80, 40, FW - 40), -40 - i * 30, {ai:'shield', stopY:120 + Math.random() * 80, stay:6});
    else if(w.type === 'splitter') e = spawnEnemy('splitter', clamp(X + (i - (n - 1) / 2) * 70, 40, FW - 40), -40 - i * 50, {ai:'zig', vy:90 + si * 6, x0:X, ph:i});
    if(e){ mark(e); G.forms[fid].n++; }
  }
}
const bspd = () => 150 + diff() * 14;
const frate = () => 1 + diff() * .12;
function eBullet(x, y, a, sp, col, o){ G.eb.push(Object.assign({x, y, vx:Math.cos(a) * sp, vy:Math.sin(a) * sp, r:col === 'b' ? 7 : 5.5, col:col || 'r'}, o || {})); }
function aimAt(x, y){ return Math.atan2(G.P.y - y, G.P.x - x); }
function fan(x, y, n, spread, sp, col, a){ a = a === undefined ? aimAt(x, y) : a; for(let i = 0; i < n; i++) eBullet(x, y, a + (n > 1 ? (i / (n - 1) - .5) * spread : 0), sp, col); }
function ring(x, y, n, sp, col, off){ off = off || 0; for(let i = 0; i < n; i++) eBullet(x, y, off + i / n * TAU, sp, col); }
function canShoot(e){ return e.y > 20 && e.y < FH * .7 && G.phase !== 'clear' && G.phase !== 'dead'; }
function updateEnemies(dt){
  const P = G.P, si = diff();
  for(const e of G.en){
    if(e.dead) continue; e.t += dt; if(e.flash > 0) e.flash -= dt;
    e.ft -= dt * frate();
    switch(e.ai){
      case 'down': e.y += e.vy * dt; if(si >= 1 && e.ft <= 0 && canShoot(e)){ e.ft = 3.5 + Math.random() * 2; if(Math.random() < .5) eBullet(e.x, e.y, aimAt(e.x, e.y), bspd() * .85, 'o'); } break;
      case 'sine': e.y += e.vy * dt; e.x = e.x0 + Math.sin(e.t * 2.2 + e.ph) * e.amp; if(si >= 2 && e.ft <= 0 && canShoot(e)){ e.ft = 3 + Math.random() * 2; eBullet(e.x, e.y, aimAt(e.x, e.y), bspd() * .85, 'o'); } break;
      case 'swoop': {
        if(e.t < e.delay) break; const k = e.t - e.delay;
        e.x += -e.side * e.sp * dt * Math.max(.2, 1 - k * .35); e.y += (60 + k * 150) * dt;
        if(!e.shot && k > .7 && canShoot(e)){ e.shot = 1; if(si >= 1 || Math.random() < .5) eBullet(e.x, e.y, aimAt(e.x, e.y), bspd(), 'o'); }
        break;
      }
      case 'hover':
        if(e.y < e.stopY && e.t < e.stay + 2) e.y += (e.stopY - e.y + 30) * dt * 2.2;
        else if(e.t > e.stay + 1.5){ e.y += 160 * dt; e.x += (e.x < FW / 2 ? -1 : 1) * 60 * dt; }
        e.x += Math.sin(e.t * 1.7) * 20 * dt;
        if(e.ft <= 0 && canShoot(e)){ e.ft = 1.5; fan(e.x, e.y + 10, si >= 3 ? 5 : 3, .5, bspd(), 'r'); }
        break;
      case 'ground':
        e.y += G.scroll * dt; e.ang = lerp(e.ang, aimAt(e.x, e.y), Math.min(1, dt * 3));
        if(e.ft <= 0 && canShoot(e)){ e.ft = 2.2; e.burst = 3 + (si >= 3); e.bt = 0; }
        if(e.burst > 0){ e.bt -= dt; if(e.bt <= 0){ e.bt = .14; e.burst--; eBullet(e.x + Math.cos(e.ang) * 16, e.y + Math.sin(e.ang) * 16, e.ang, bspd() * 1.1, 'r'); } }
        break;
      case 'bomber':
        if(e.y < e.stopY && e.t < e.stay) e.y += 55 * dt; else if(e.t > e.stay){ e.y += 45 * dt; }
        e.x += Math.sin(e.t * .7) * 40 * dt;
        if(e.ft <= 0 && canShoot(e)){ e.ft = 2.3; e.alt = !e.alt; if(e.alt) fan(e.x, e.y + 20, 7 + Math.floor(si / 2) * 2, 1.2, bspd() * .9, 'p', Math.PI / 2); else ring(e.x, e.y, 14 + si * 2, bspd() * .75, 'o', e.t); }
        break;
      case 'mine': e.y += e.vy * dt; e.x += Math.sin(e.t * 1.3 + e.ph) * 26 * dt; break;
      case 'laser':
        if(!e.beam){
          if(e.y < e.stopY) e.y += 140 * dt;
          else if(e.shots >= 2){ e.y += 150 * dt; }
          else { e.x = lerp(e.x, clamp(P.x, 30, FW - 30), Math.min(1, dt * .9)); if(e.ft <= 0){ e.beam = {t:0}; Snd.sfx('charge'); } }
        } else {
          e.beam.t += dt;
          if(e.beam.t > 1.1 && !e.beam.snd){ e.beam.snd = 1; Snd.sfx('laser'); G.shake = Math.max(G.shake, 2); }
          if(e.beam.t > 2){ e.beam = null; e.shots++; e.ft = 2.6; }
        }
        break;
      case 'carrier':
        if(e.y < e.stopY && e.t < e.stay) e.y += 50 * dt; else if(e.t > e.stay) e.y += 40 * dt;
        e.x += Math.sin(e.t * .5) * 50 * dt;
        if(e.ft <= 0 && canShoot(e)){ e.ft = 1.8; e.cn = (e.cn || 0) + 1;
          if(e.cn % 3 === 0) ring(e.x, e.y, 16 + si * 2, bspd() * .7, 'b', e.t);
          else for(const s of [-1, 1]) spawnEnemy('drone', e.x + s * 26, e.y + 20, {ai:'sine', vy:120, x0:e.x + s * 60, amp:50, ph:s, partsV:0}); }
        break;
      case 'shield':
        if(e.y < e.stopY && e.t < e.stay) e.y += 120 * dt; else if(e.t > e.stay) e.y += 140 * dt;
        e.x = lerp(e.x, P.x, Math.min(1, dt * .6));
        if(e.ft <= 0 && canShoot(e)){ e.ft = 1.7; fan(e.x, e.y + 12, 2, .25, bspd(), 'r'); }
        break;
      case 'zig': e.y += e.vy * dt; e.x = clamp(e.x0 + Math.sin(e.t * 2.6 + e.ph) * 90, 20, FW - 20); if(e.ft <= 0 && canShoot(e)){ e.ft = 2.4; fan(e.x, e.y, 3, .6, bspd() * .9, 'p'); } break;
      case 'scatter': e.x += e.vx * dt; e.y += e.vy * dt; e.vx *= 1 - dt * .8; e.vy = lerp(e.vy, 160, dt); break;
    }
    if(e.ramT > 0) e.ramT -= dt;
    // 화면 밖
    if(e.y > FH + 60 || e.x < -120 || e.x > FW + 120 || (e.y < -400)) { if(e.t > 1.5 || e.y > FH + 60){ e.dead = true; e.gone = true; } }
  }
  G.en = G.en.filter(e => !e.dead);
}
function damage(e, d, src){
  if(e.dead || d <= 0) return;
  if(e === G.boss){ bossDamage(d, src); return; }
  if(e.type === 'shield' && src === 'g') d *= .25;
  e.hp -= d; e.flash = .06;
  if(e.hp <= 0) kill(e, src);
}
function kill(e, src){
  e.dead = true; const big = e.r > 28 || e.mid;
  G.kills++; save.stats.kills++; G.combo++; G.comboT = 1.8; if(G.combo > G.maxCombo) G.maxCombo = G.combo;
  if(G.combo >= 50) ach('combo50'); if(G.combo >= 150) ach('combo150');
  if(save.stats.kills >= 500) ach('kill500'); if(save.stats.kills >= 3000) ach('kill3k');
  const mult = 1 + Math.min(G.combo, 100) * .02; G.score += Math.round(e.score * mult);
  G.over = Math.min(100, G.over + e.score / 110 * (1 + .12 * upLv('burn')));
  if(src === 'ram'){ G.ramKills++; save.stats.ramKills++; if(save.stats.ramKills >= 30) ach('ram30'); }
  if(src === 'sep'){ G.sepKills++; save.stats.sepKills++; if(save.stats.sepKills >= 20) ach('sep20'); }
  if(src === 'bomb') G.bombKill = (G.bombKill || 0) + 1;
  explode(e.x, e.y, big ? 2 : 1, e.type === 'splitter' ? '#C26BFF' : null);
  // 부품
  const pv = Math.round((e.partsV || 0) * (1 + diff() * .25));
  for(let i = 0; i < Math.min(pv, 8); i++) G.pk.push({k:'$', x:e.x + rnd(-10, 10), y:e.y + rnd(-10, 10), vx:rnd(-80, 80), vy:rnd(-120, 0), v:Math.ceil(pv / Math.min(pv, 8))});
  // 아이템
  if(e.form && G.forms[e.form]){ const f = G.forms[e.form]; f.killed++; if(f.item && f.killed >= f.n) dropItem(e.x, e.y); }
  if(e.type === 'bomber') dropItem(e.x, e.y, G.power < 5 ? 'P' : 'M');
  if(e.type === 'carrier'){ dropItem(e.x - 16, e.y, 'A'); dropItem(e.x + 16, e.y, 'M'); }
  if(!e.form && !big){ const r = Math.random(); if(r < .012) dropItem(e.x, e.y, 'F'); else if(r < .02) dropItem(e.x, e.y, 'B'); else if(r < .026) dropItem(e.x, e.y, 'A'); }
  // 특수
  if(e.type === 'mine') ring(e.x, e.y, 8 + (diff() >= 2 ? 4 : 0), bspd() * .7, 'r', Math.random());
  if(e.type === 'splitter') for(let i = 0; i < 3; i++){ const a = -Math.PI / 2 + (i - 1) * .9; spawnEnemy('drone', e.x, e.y, {ai:'scatter', vx:Math.cos(a) * 160, vy:Math.sin(a) * 160, hp:2, max:2, partsV:0, score:60}); }
  if(G.hs < .04 && big) G.hs = .06;
}
function dropItem(x, y, k){
  if(!k){ k = G.power < 5 ? 'P' : (G.mBonus < 2 ? 'M' : ['F', 'B', 'A'][Math.floor(Math.random() * 3)]); }
  G.pk.push({k, x, y, vx:rnd(-40, 40), vy:-60, t:0});
}
function explode(x, y, size, col){
  const n = size === 3 ? 60 : size === 2 ? 30 : 14;
  for(let i = 0; i < n; i++){ const a = rnd(0, TAU), s = rnd(60, 260) * (size * .6 + .4); G.fx.push({k:'spark', x, y, vx:Math.cos(a) * s, vy:Math.sin(a) * s, life:rnd(.25, .6), max:.6, s:rnd(2, 4) * (size > 1 ? 1.4 : 1), col:col || (Math.random() < .5 ? '#FFC83C' : '#FF6A3C')}); }
  for(let i = 0; i < n / 3; i++){ const a = rnd(0, TAU), s = rnd(20, 80) * size; G.fx.push({k:'smoke', x, y, vx:Math.cos(a) * s, vy:Math.sin(a) * s + G.scroll * .5, life:rnd(.5, 1), max:1, s:rnd(10, 20) * size, col:'#5A5E6A'}); }
  G.fx.push({k:'flash', x, y, life:.18, max:.18, s:30 * size + 20});
  G.fx.push({k:'ring', x, y, r:6, R:30 * size + 20, life:.3, max:.3, col:col || '#FFE2A8'});
  if(size >= 2){ Snd.sfx(size >= 3 ? 'mega' : 'boom'); G.shake = Math.max(G.shake, size * 4); vib(size * 15); } else Snd.sfx('pop');
}

/* ── 플레이어 탄 ── */
function updatePB(dt){
  for(const b of G.pb){
    if(b.dead) continue; b.life -= dt; if(b.life <= 0){ if(b.k === 'cl') burstCluster(b); b.dead = true; continue; }
    if(b.k === 'hm'){
      const tg = b.tg && !b.tg.dead && (b.tg !== G.boss || G.boss.on) ? b.tg : (b.tg = nearestEnemy(b.x, b.y, 600));
      const sp = Math.min(560, Math.hypot(b.vx, b.vy) + 700 * dt); let a = Math.atan2(b.vy, b.vx);
      if(tg){ const want = Math.atan2(tg.y - b.y, tg.x - b.x); let da = want - a; while(da > Math.PI) da -= TAU; while(da < -Math.PI) da += TAU; a += clamp(da, -6 * dt, 6 * dt); }
      b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; b.ang = a;
      if(Math.random() < .6) G.fx.push({k:'smoke', x:b.x, y:b.y, vx:0, vy:G.scroll, life:.35, max:.35, s:4, col:'#fff'});
    }
    if(b.k === 'np'){
      b.t += dt; const k = Math.min(1, b.t / b.T); b.x = lerp(b.sx, b.tx, k); b.y = lerp(b.sy, b.ty, k) - Math.sin(k * Math.PI) * 60;
      if(k >= 1){ b.dead = true; G.zones.push({x:b.tx, y:b.ty, r:46 + 6 * b.lv, t:2.2 + .2 * b.lv, max:2.2 + .2 * b.lv, dps:6 + 2 * b.lv}); Snd.sfx('fire'); explode(b.tx, b.ty, 1, '#FF5A3C'); }
      continue;
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
    if(b.y < -30 || b.y > FH + 30 || b.x < -30 || b.x > FW + 30){ b.dead = true; continue; }
    // 맞히기
    const targets = G.boss && G.boss.on ? G.en.concat([G.boss]) : G.en;
    for(const e of targets){
      if(e.dead || e.y < -20) continue;
      if(e === G.boss){ if(!bossHitTest(b.x, b.y, b.r)) continue; }
      else { const dx = e.x - b.x, dy = e.y - b.y, rr = e.r + b.r; if(dx * dx + dy * dy > rr * rr) continue; }
      if(b.k === 'pc'){ if(b.hit.has(e)) continue; b.hit.add(e); damage(e, b.dmg, 'm'); hitSpark(b.x, b.y, '#9FD8FF'); continue; }
      damage(e, b.dmg, b.k === 'g' ? 'g' : 'm'); hitSpark(b.x, b.y, b.k === 'g' ? '#FFF1B8' : '#FFC83C');
      if(b.k === 'cl') burstCluster(b);
      b.dead = true; break;
    }
  }
  G.pb = G.pb.filter(b => !b.dead);
  // 불바다
  for(const z of G.zones){
    z.t -= dt; const targets = G.boss && G.boss.on ? G.en.concat([G.boss]) : G.en;
    for(const e of targets){ if(Math.hypot(e.x - z.x, e.y - z.y) < z.r + (e.r || 40) * .6) damage(e, z.dps * dt, 'm'); }
    z.y += G.scroll * dt * .5;
    if(Math.random() < .5) G.fx.push({k:'spark', x:z.x + rnd(-z.r, z.r) * .8, y:z.y + rnd(-z.r, z.r) * .6, vx:0, vy:-rnd(30, 90), life:.5, max:.5, s:rnd(3, 5), col:Math.random() < .5 ? '#FF5A3C' : '#FFC83C'});
  }
  G.zones = G.zones.filter(z => z.t > 0);
  // 분리된 부스터
  for(const s of G.seps){
    s.t -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.rot += dt * 6;
    if(s.t <= 0 && !s.done){ s.done = true; explode(s.x, s.y, 2, '#FFC83C'); const R = 100 + upLv('tank') * 6;
      for(const e of G.en) if(Math.hypot(e.x - s.x, e.y - s.y) < R + e.r) damage(e, 45 * (1 + .1 * upLv('gun')), 'sep');
      if(G.boss && G.boss.on && Math.hypot(G.boss.x - s.x, G.boss.y - s.y) < R + 60) bossDamage(45, 'sep');
      for(const b of G.eb) if(Math.hypot(b.x - s.x, b.y - s.y) < R + 10) b.dead = true; }
  }
  G.seps = G.seps.filter(s => !s.done);
  for(const b of G.bolts) b.life -= dt; G.bolts = G.bolts.filter(b => b.life > 0);
}
function burstCluster(b){
  if(b.burst) return; b.burst = true; b.dead = true; const n = 5 + b.lv;
  for(let i = 0; i < n; i++){ const a = -Math.PI / 2 + (i / (n - 1) - .5) * 2.4; G.pb.push({k:'g', x:b.x, y:b.y, vx:Math.cos(a) * 420, vy:Math.sin(a) * 420, dmg:2 + .5 * b.lv, r:5, life:.45, frag:1}); }
  G.fx.push({k:'ring', x:b.x, y:b.y, r:4, R:36, life:.22, max:.22, col:'#FFC83C'}); Snd.sfx('pop');
}
function hitSpark(x, y, col){ if(G.fx.length > 700) return; G.fx.push({k:'spark', x, y, vx:rnd(-90, 90), vy:rnd(-120, 20), life:.15, max:.15, s:2.5, col}); Snd.sfx('hit'); }

/* ── 적 탄·충돌 ── */
function updateEB(dt){
  const P = G.P, grazeR = P.r + 16 + (G.F.id === 'methane' && P.boosting ? 14 : 0);
  for(const b of G.eb){
    if(b.dead) continue;
    if(b.home > 0){ b.home -= dt; const a = Math.atan2(b.vy, b.vx), want = aimAt(b.x, b.y); let da = want - a; while(da > Math.PI) da -= TAU; while(da < -Math.PI) da += TAU; const na = a + clamp(da, -2 * dt, 2 * dt), sp = Math.hypot(b.vx, b.vy); b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp; }
    if(b.acc){ const sp = Math.hypot(b.vx, b.vy), ns = Math.min(b.max || 400, sp + b.acc * dt); b.vx *= ns / sp; b.vy *= ns / sp; }
    b.x += b.vx * dt; b.y += b.vy * dt;
    if(b.y < -40 || b.y > FH + 40 || b.x < -40 || b.x > FW + 40){ b.dead = true; continue; }
    if(G.phase === 'dead' || G.intro > 0) continue;
    const dx = b.x - P.x, dy = b.y - P.y, d2 = dx * dx + dy * dy;
    if(G.overT > 0 && d2 < 60 * 60){ b.dead = true; continue; }
    if(d2 < (P.r + b.r * .7) ** 2){ b.dead = true; hurt(); continue; }
    if(!b.gz && d2 < (grazeR + b.r) ** 2){ b.gz = 1; G.graze++; save.stats.graze++; G.score += 20; G.over = Math.min(100, G.over + .9 * (1 + .12 * upLv('burn')) * (G.F.id === 'methane' && P.boosting ? 2 : 1)); Snd.sfx('graze', G.graze % 20);
      G.fx.push({k:'spark', x:(b.x + P.x) / 2, y:(b.y + P.y) / 2, vx:rnd(-40, 40), vy:rnd(-40, 40), life:.2, max:.2, s:2, col:'#BFF0FF'});
      if(G.graze >= 100) ach('graze100'); if(save.stats.graze >= 2000) ach('graze2k'); }
  }
  G.eb = G.eb.filter(b => !b.dead);
  // 몸통 박치기
  for(const e of G.en){
    if(e.dead || e.ground) continue;
    const d = Math.hypot(e.x - P.x, e.y - P.y);
    if(P.dashT > 0 && G.F.id === 'hybrid' && d < e.r + 20){ if(!P.ramHit.has(e)){ P.ramHit.add(e); damage(e, 28 * (1 + .1 * upLv('gun')), 'ram'); G.shake = Math.max(G.shake, 3); } continue; }
    if(d < e.r * .7 + P.r){ if(G.overT > 0){ damage(e, 60 * G.overT * .02 + 2, 'm'); continue; } hurt(); damage(e, 6, 'm'); }
  }
  // 광선
  for(const e of G.en){ if(e.beam && e.beam.t > 1.1 && e.beam.t < 2 && Math.abs(P.x - e.x) < 11 + P.r && P.y > e.y) hurt(); }
  for(const bm of G.beams){ if(bm.t > bm.warn && bm.t < bm.warn + bm.dur && segDist(P.x, P.y, bm.x, bm.y, bm.x + Math.cos(bm.a) * bm.len, bm.y + Math.sin(bm.a) * bm.len) < bm.w / 2 + P.r) hurt(); }
}
function segDist(px, py, ax, ay, bx, by){ const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy || 1; const t = clamp(((px - ax) * vx + (py - ay) * vy) / l2, 0, 1); return Math.hypot(px - ax - vx * t, py - ay - vy * t); }
function hurt(){
  const P = G.P; if(P.inv > 0 || G.overT > 0 || P.dashT > 0 || G.phase === 'dead' || G.phase === 'clear' || G.bot && G.bot.god) return;
  P.armor--; P.inv = 1.8; G.hits++; if(G.boss && G.boss.on) G.bossHit++;
  G.combo = 0; if(G.power > 1) { G.power--; dropItem(P.x, P.y - 40, 'P'); G.pk[G.pk.length - 1].vy = -160; }
  Snd.sfx('hurt'); G.shake = 10; G.flashT = .4; vib(60); G.hs = .08;
  for(const b of G.eb) if(Math.hypot(b.x - P.x, b.y - P.y) < 110) b.dead = true;
  explode(P.x, P.y, 1, '#FF5A3C');
  if(P.armor <= 0){ P.armor = 0; G.phase = 'dead'; G.deadT = 2.2; explode(P.x, P.y, 3); Snd.boost(0); save.stats.deaths++; }
}

/* ── 아이템·부품 ── */
function updatePK(dt){
  const P = G.P, mag = 75 * (1 + .25 * upLv('magnet')), all = G.phase === 'clear' || G.phase === 'warn';
  for(const p of G.pk){
    if(p.dead) continue;
    const dx = P.x - p.x, dy = P.y - p.y, d = Math.hypot(dx, dy);
    if(p.k === '$'){
      if(d < mag || all || p.pull){ p.pull = true; const sp = 520; p.vx = lerp(p.vx, dx / d * sp, dt * 8); p.vy = lerp(p.vy, dy / d * sp, dt * 8); }
      else { p.vx *= 1 - dt * 2; p.vy = lerp(p.vy, G.scroll + 30, dt * 2); }
    } else {
      p.t += dt; if(d < 46){ p.vx = lerp(p.vx, dx / d * 400, dt * 8); p.vy = lerp(p.vy, dy / d * 400, dt * 8); }
      else { p.vx = Math.sin(p.t * 2) * 50; p.vy = lerp(p.vy, 55, dt * 2); if(p.x < 20 || p.x > FW - 20) p.vx = (FW / 2 - p.x) * .5; }
    }
    p.x += p.vx * dt; p.y += p.vy * dt;
    if(d < P.r + 16){ p.dead = true; pickup(p); }
    if(p.y > FH + 30) p.dead = true;
  }
  G.pk = G.pk.filter(p => !p.dead);
}
function pickup(p){
  const P = G.P;
  if(p.k === '$'){ G.parts += p.v; Snd.sfx('part'); return; }
  Snd.sfx('pick'); G.score += 500;
  if(p.k === 'P'){ if(G.power < 5){ G.power++; Snd.sfx('power'); floatText(P.x, P.y - 40, G.power === 5 ? '주포 최대!' : '주포 ' + G.power + '단계', '#FFC83C'); if(G.power === 5) ach('power5'); } else { G.score += 2000; floatText(P.x, P.y - 40, '+2,000', '#FFC83C'); } }
  else if(p.k === 'M'){ if(G.mBonus < 2){ G.mBonus++; floatText(P.x, P.y - 40, '미사일 +' + G.mBonus, '#FF9A3C'); if(P.slots.some(s => s.id === 'orbit')) setupDrones(); } else { G.score += 2000; } }
  else if(p.k === 'F'){ P.heat = 0; P.overheat = false; P.fuel = P.cap; floatText(P.x, P.y - 40, '연료 가득', '#4FB8FF'); }
  else if(p.k === 'A'){ if(P.armor < P.maxArmor){ P.armor++; floatText(P.x, P.y - 40, '장갑 수리', '#26B865'); } else { G.score += 1500; floatText(P.x, P.y - 40, '+1,500', '#26B865'); } }
  else if(p.k === 'B'){ G.bombs = Math.min(6, G.bombs + 1); floatText(P.x, P.y - 40, '폭탄 +1', '#FFC83C'); }
}
function floatText(x, y, t, col){ G.fx.push({k:'text', x, y, vx:0, vy:-40, life:1, max:1, t, col}); }

/* ── 폭탄·과연소 ── */
function bomb(){
  if(state !== 'play' || !G || G.bombs <= 0 || G.phase === 'dead' || G.intro > 0) return;
  G.bombs--; save.stats.bombs++; G.bombKill = 0; const P = G.P; P.inv = Math.max(P.inv, 1.4);
  Snd.sfx('bomb'); G.shake = 14; vib(80); G.flashW = .5;
  for(const b of G.eb){ if(Math.random() < .3) G.fx.push({k:'spark', x:b.x, y:b.y, vx:0, vy:-30, life:.4, max:.4, s:3, col:'#FFE07A'}); b.dead = true; }
  G.fx.push({k:'ring', x:P.x, y:P.y, r:20, R:900, life:.7, max:.7, col:'#FFE07A', w:18});
  for(const e of G.en.slice()) if(e.y > -20) damage(e, 34 * hpMul() * .5 + 14, 'bomb');
  if(G.boss && G.boss.on) bossDamage(G.boss.max * .025, 'bomb');
  setTimeout(() => { if(G && G.bombKill >= 8) ach('bomb20'); }, 50);
}
function overburn(){
  if(state !== 'play' || !G || G.over < 100 || G.overT > 0 || G.phase === 'dead' || G.intro > 0) return;
  G.over = 0; G.overT = 5; save.stats.overs++; if(save.stats.overs >= 10) ach('over10');
  Snd.sfx('over'); G.shake = 8; vib(50); toast('과연소!', true);
}
function updateOver(dt){
  if(G.overT <= 0) return; G.overT -= dt; const P = G.P, w = 64;
  for(const e of G.en) if(e.y < P.y && Math.abs(e.x - P.x) < w / 2 + e.r) damage(e, 70 * dt * (1 + .1 * upLv('gun')), 'm');
  if(G.boss && G.boss.on && G.boss.y < P.y && Math.abs(G.boss.x - P.x) < w / 2 + G.boss.r) bossDamage(70 * dt * (1 + .1 * upLv('gun')), 'over');
  for(const b of G.eb) if(b.y < P.y && Math.abs(b.x - P.x) < w / 2 + 4) b.dead = true;
  if(Math.random() < .8) G.fx.push({k:'spark', x:P.x + rnd(-w / 2, w / 2), y:rnd(0, P.y), vx:0, vy:-rnd(200, 500), life:.3, max:.3, s:rnd(2, 4), col:Math.random() < .5 ? '#E6B8FF' : '#fff'});
}

/* ── 보스 ── */
function ev(B, k, iv, dt){ B.tm[k] = (B.tm[k] || 0) + dt; if(B.tm[k] >= iv){ B.tm[k] -= iv; return true; } return false; }
const sf = () => 1 / (1 + diff() * .06); // 구역이 깊어질수록 조금 더 촘촘히
const PT = {
  fan:(n, spread, iv, col, sm, ox, oy) => (B, k, dt) => { if(ev(B, 'fan' + n + col, iv * sf(), dt)) fan(B.x + (ox || 0), B.y + (oy || 30), n, spread, bspd() * (sm || 1), col); },
  ring:(n, iv, col, sm, pts) => (B, k, dt) => { if(ev(B, 'ring' + n + col, iv * sf(), dt)){ B.rot = (B.rot || 0) + .17; for(const [ox, oy] of (pts || [[0, 0]])) ring(B.x + ox, B.y + oy, n + Math.floor(diff()), bspd() * (sm || .8), col, B.rot); } },
  spiral:(arms, iv, rs, col, sm) => (B, k, dt) => { B.sa = (B.sa || 0) + rs * dt; if(ev(B, 'sp' + arms + col, iv * sf(), dt)) for(let i = 0; i < arms; i++) eBullet(B.x, B.y + 10, B.sa + i / arms * TAU, bspd() * (sm || .85), col); },
  stream:(iv, col, sm, ox) => (B, k, dt) => { if(ev(B, 'st' + col + (ox || 0), iv * sf(), dt)) eBullet(B.x + (ox || 0), B.y + 30, aimAt(B.x + (ox || 0), B.y + 30), bspd() * (sm || 1.4), col); },
  curtain:(iv, col) => (B, k, dt) => { if(ev(B, 'cu', iv * sf(), dt)){ B.gap = B.gap === undefined ? FW / 2 : clamp(B.gap + rnd(-70, 70), 70, FW - 70); for(let x = 10; x < FW; x += 30) if(Math.abs(x - B.gap) > 48) eBullet(x, -10, Math.PI / 2, bspd() * .8, col); } },
  homing:(n, iv) => (B, k, dt) => { if(ev(B, 'hm', iv * sf(), dt)) for(let i = 0; i < n; i++){ const a = Math.PI / 2 + (i / (n - 1) - .5) * 2.6; eBullet(B.x, B.y + 20, a, bspd() * .9, 'b', {home:1.1}); } },
  summon:(type, n, iv) => (B, k, dt) => { if(ev(B, 'sm' + type, iv, dt) && G.en.length < 10) for(let i = 0; i < n; i++){ const x = clamp(B.x + (i - (n - 1) / 2) * 70, 30, FW - 30); spawnEnemy(type, x, B.y + 20, type === 'mine' ? {ai:'mine', vy:70, ph:i, partsV:0} : type === 'shield' ? {ai:'shield', stopY:B.y + 120, stay:5, partsV:0} : {ai:'down', vy:150, partsV:0}); } },
  beams:(n, iv, rot, w) => (B, k, dt) => { if(ev(B, 'bm', iv, dt)){ Snd.sfx('charge'); for(let i = 0; i < n; i++){ const a = rot ? (B.ba = (B.ba || 0) + .4) + i / n * TAU : Math.PI / 2, ox = rot ? 0 : (i - (n - 1) / 2) * (FW / n); G.beams.push({follow:B, ox:rot ? 0 : clamp(G.P.x - B.x + ox * .4, -FW, FW), oy:10, x:B.x, y:B.y, a, len:1200, w:w || 18, warn:1, dur:1.6, t:0, rot:rot || 0}); } } },
  burst:(iv) => (B, k, dt) => { if(ev(B, 'bu', iv * sf(), dt)){ const x = clamp(G.P.x + rnd(-60, 60), 40, FW - 40), y = clamp(G.P.y - rnd(120, 220), 60, FH - 200); G.fx.push({k:'tele', x, y, life:.8, max:.8, r:40}); setTimeout(() => { if(G && G.boss && G.boss.on) ring(x, y, 12, bspd() * .7, 'r', Math.random()); }, 800); } },
};
const all = (...fs) => (B, k, dt) => fs.forEach(f => f(B, k, dt));
const BOSS_P = [
  [ // 철갑 고래
    [{d:3, f:PT.fan(5, .7, .9, 'r')}, {d:3, f:PT.ring(12, 1.2, 'o', .75, [[-56, 0], [56, 0]])}],
    [{d:3.5, f:all(PT.spiral(2, .09, 2.2, 'o'), PT.fan(3, .3, 1.4, 'r'))}, {d:3, f:PT.ring(16, .9, 'p', .8, [[-56, 0], [56, 0]])}],
    [{d:3, f:all(PT.stream(.13, 'r', 1.5), PT.ring(10, 1.6, 'o', .7))}, {d:3.5, f:all(PT.spiral(3, .1, -2.4, 'p'), PT.summon('drone', 3, 3.4))}],
  ],
  [ // 폭풍 비행정
    [{d:4, f:PT.spiral(4, .14, 1.4, 'b', .8)}, {d:3, f:PT.fan(7, 1, 1, 'r')}],
    [{d:3.5, f:all(PT.summon('mine', 3, 3), PT.fan(5, .6, .9, 'o'))}, {d:3.5, f:PT.spiral(5, .12, -1.6, 'b', .8)}],
    [{d:4, f:all(PT.spiral(3, .08, 2.4, 'b', .85), PT.spiral(3, .11, -1.8, 'p', .7))}, {d:3, f:all(PT.fan(9, 1.4, .9, 'r'), PT.stream(.3, 'o'))}],
  ],
  [ // 오로라 날개
    [{d:4, f:all(PT.beams(2, 3.5), PT.fan(5, .8, 1.2, 'g'))}, {d:3.5, f:PT.curtain(.55, 'g')}],
    [{d:4, f:all(PT.curtain(.6, 'g'), PT.stream(.5, 'p'))}, {d:4, f:all(PT.beams(3, 3), PT.ring(14, 1.4, 'g'))}],
    [{d:4, f:all(PT.beams(2, 2.6), PT.curtain(.65, 'g'), PT.fan(3, .3, 1.1, 'p'))}, {d:3.5, f:all(PT.spiral(4, .1, 2, 'g'), PT.stream(.35, 'p'))}],
  ],
  [ // 고리 요새
    [{d:3.5, f:PT.ring(18, .8, 'b', .7)}, {d:3, f:PT.fan(5, .5, .8, 'r')}],
    [{d:4, f:all(PT.ring(20, .9, 'b', .7), PT.summon('shield', 2, 4.5))}, {d:3.5, f:all(PT.spiral(6, .16, 1.1, 'p', .7), PT.stream(.4, 'r'))}],
    [{d:4, f:all(PT.ring(16, .7, 'b', .75), PT.ring(16, 1.1, 'p', .55))}, {d:3.5, f:all(PT.beams(4, 3.2, .45, 14), PT.fan(5, .6, 1, 'r'))}],
  ],
  [ // 월면 거미 전차
    [{d:3.5, f:PT.homing(5, 1.6)}, {d:3.5, f:all(PT.burst(1.1), PT.fan(3, .4, 1, 'r'))}],
    [{d:4, f:all(PT.homing(7, 1.8), PT.stream(.35, 'o'))}, {d:3.5, f:all(PT.burst(.8), PT.ring(14, 1.3, 'o', .7))}],
    [{d:4, f:all(PT.homing(5, 1.5), PT.burst(.9), PT.fan(5, .6, 1.2, 'r'))}, {d:3.5, f:all(PT.spiral(4, .09, 2.6, 'o'), PT.summon('splitter', 2, 4))}],
  ],
  [ // 태양 방패 핵
    [{d:4, f:all(PT.spiral(5, .12, 1.3, 'o', .8), PT.spiral(5, .12, -1.3, 'r', .6))}, {d:3, f:PT.fan(9, 1.3, .8, 'p')}],
    [{d:4.5, f:all(PT.beams(4, 4, .5, 16), PT.ring(18, 1.2, 'o', .65))}, {d:3.5, f:all(PT.curtain(.6, 'r'), PT.stream(.3, 'p'))}],
    [{d:4, f:all(PT.spiral(6, .08, 1.9, 'o', .8), PT.homing(5, 2.2))}, {d:4, f:all(PT.beams(3, 3.4, .55, 16), PT.burst(1), PT.fan(7, 1, 1.1, 'r'))}],
  ],
];
const BOSS_SHAPE = [{rx:90, ry:70}, {rx:110, ry:56}, {rx:120, ry:50}, {rx:80, ry:80}, {rx:86, ry:66}, {rx:84, ry:84}];
function startBoss(i, hpScale){
  const D = BOSSES[i], hp = D.hp * 4 * (hpScale || 1);
  G.boss = {i, x:FW / 2, y:-140, ty:150, hp, max:hp, on:true, t:0, enter:2.6, phase:0, pi:0, pt:0, tm:{}, flash:0, r:D.r, rx:BOSS_SHAPE[i].rx, ry:BOSS_SHAPE[i].ry, stun:0};
  $('bossName').textContent = D.name; $('bossBar').hidden = false;
  Snd.musicPlay(i, true); G.phase = 'boss'; G.bossHit = 0;
}
function bossHitTest(x, y, r){ const B = G.boss; const dx = (x - B.x) / (B.rx + r), dy = (y - B.y) / (B.ry + r); return dx * dx + dy * dy < 1; }
function bossDamage(d, src){
  const B = G.boss; if(!B || !B.on || B.enter > 0) return;
  B.hp -= d; B.flash = .05; G.over = Math.min(100, G.over + d * .02);
  const ph = B.hp > B.max * .66 ? 0 : B.hp > B.max * .33 ? 1 : 2;
  if(ph !== B.phase){ B.phase = ph; B.pi = 0; B.pt = 0; B.tm = {}; B.stun = 1.2; for(const b of G.eb) b.dead = true; G.beams = []; explode(B.x + rnd(-40, 40), B.y + rnd(-20, 20), 2); toast(ph === 2 ? '보스가 분노했어요!' : '보스 장갑이 벗겨졌어요'); }
  if(B.hp <= 0) bossDie();
}
function bossDie(){
  const B = G.boss; B.on = false; B.hp = 0; G.beams = [];
  for(const b of G.eb) b.dead = true;
  G.score += 30000 * (B.i + 1) + (G.bossHit === 0 ? 20000 : 0); G.kills++; save.stats.kills++; save.stats.bosses++;
  if(G.bossHit === 0) ach('bossNoHit'); if(G.S.id === 's') ach('small');
  const pv = 40 + diff() * 18; for(let i = 0; i < 24; i++) G.pk.push({k:'$', x:B.x + rnd(-60, 60), y:B.y + rnd(-40, 40), vx:rnd(-160, 160), vy:rnd(-200, 40), v:Math.ceil(pv / 24), pull:false});
  for(let i = 0; i < 9; i++) setTimeout(() => { if(G) explode(B.x + rnd(-B.rx, B.rx) * .8, B.y + rnd(-B.ry, B.ry) * .8, i === 8 ? 3 : 2); }, i * 180);
  G.hs = .2; $('bossBar').hidden = true;
  if(G.mode === 'endless'){
    G.endlessBoss++; G.eLevel++; if(G.endlessBoss >= 2) ach('endlessBoss');
    setTimeout(() => { if(!G || G.mode !== 'endless') return; G.boss = null; G.phase = 'fly'; G.nextBoss = G.t + 95; G.waves = G.waves.concat(buildWaves(diff(), endlessStage(), 5000 + G.eLevel * 31, G.t + 3, G.t + 92).map(w => w)); Snd.musicPlay(G.eLevel, false); toast(`궤도 ${G.eLevel + 1}단계`, true); }, 2200);
  } else { G.phase = 'clear'; G.clearT = 4.5; Snd.musicStop(); setTimeout(() => Snd.sfx('clear'), 1600); }
}
function endlessStage(){ const D = STAGES[G.eLevel % 6]; return Object.assign({}, D, {pool:Array.from(new Set(STAGES.slice(0, Math.min(6, G.eLevel + 2)).flatMap(s => s.pool))), dens:1 + G.eLevel * .1}); }
function updateBoss(dt){
  const B = G.boss; if(!B || !B.on) return;
  B.t += dt; if(B.flash > 0) B.flash -= dt;
  if(B.enter > 0){ B.enter -= dt; B.y = lerp(B.y, B.ty, Math.min(1, dt * 1.6)); return; }
  // 움직임
  const mv = [.45, .6, .35, .3, .5, .4][B.i];
  B.x = FW / 2 + Math.sin(B.t * mv) * (FW / 2 - B.rx * .7) * (B.i === 3 ? .4 : .7);
  B.y = B.ty + Math.sin(B.t * .9) * 14 + (B.i === 4 ? Math.abs(Math.sin(B.t * 3)) * -6 : 0);
  if(B.stun > 0){ B.stun -= dt; return; }
  const pats = BOSS_P[B.i][B.phase], p = pats[B.pi % pats.length];
  B.pt += dt; p.f(B, B.pt, dt);
  if(B.pt >= p.d){ B.pt = 0; B.pi++; }
}
function updateBeams(dt){
  for(const b of G.beams){ b.t += dt; if(b.follow){ b.x = b.follow.x + b.ox * (b.t < b.warn ? 1 : 1); b.y = b.follow.y + b.oy; } if(b.t > b.warn) b.a += (b.rot || 0) * dt; if(b.t > b.warn && !b.snd){ b.snd = 1; Snd.sfx('laser'); G.shake = Math.max(G.shake, 3); } }
  G.beams = G.beams.filter(b => b.t < b.warn + b.dur && (!b.follow || b.follow.on));
}

/* ── 흐름 ── */
function bgIndex(){ return !G ? (cleared() % 6) : G.mode === 'endless' ? G.eLevel % 6 : G.si; }
function update(dt){
  if(G.hs > 0){ G.hs -= dt; return; }
  G.t += dt; save.stats.time += dt;
  G.bgY += G.scroll * dt;
  if(G.comboT > 0){ G.comboT -= dt; if(G.comboT <= 0) G.combo = 0; }
  if(G.flashT > 0) G.flashT -= dt; if(G.flashW > 0) G.flashW -= dt;
  G.shake = Math.max(0, G.shake - dt * 30);
  // 웨이브
  if(G.phase === 'fly'){
    while(G.wi < G.waves.length && G.waves[G.wi].t <= G.t) spawnWave(G.waves[G.wi++]);
    if(G.mode === 'stage' && G.t >= G.D.dur && G.wi >= G.waves.length){
      G.waitT = (G.waitT || 0) + dt;
      if(!G.en.some(e => !e.ground && e.y > 0) || G.waitT > 6){ G.phase = 'warn'; G.warnT = 3; Snd.sfx('alarm'); Snd.musicStop(); }
    }
    if(G.mode === 'endless' && G.t >= G.nextBoss){ G.phase = 'warn'; G.warnT = 3; Snd.sfx('alarm'); Snd.musicStop(); }
  } else if(G.phase === 'warn'){
    G.warnT -= dt; if(G.warnT <= 0) startBoss(G.mode === 'endless' ? G.eLevel % 6 : G.D.boss, G.mode === 'endless' ? .55 + G.eLevel * .3 : 1);
  } else if(G.phase === 'clear'){
    G.clearT -= dt; if(G.clearT < 2.5){ G.P.vy -= 900 * dt; G.P.y += G.P.vy * dt; G.P.flame = 1.6; } if(G.clearT <= 0){ finish(true); return; }
  } else if(G.phase === 'dead'){ G.deadT -= dt; if(G.deadT <= 0){ finish(false); return; } }
  if(G.phase !== 'clear') updatePlayer(dt);
  updateOver(dt); updateEnemies(dt); updateBoss(dt); updateBeams(dt); updatePB(dt); updateEB(dt); updatePK(dt); updateFX(dt); updateDecor(dt);
  if(G.score >= 100000) ach('score100k'); if(G.score >= 400000) ach('score400k');
  if(G.mode === 'endless' && G.t >= 180) ach('endless3');
}
function updateFX(dt){
  for(const f of G.fx){ f.life -= dt; f.x += (f.vx || 0) * dt; f.y += (f.vy || 0) * dt; if(f.k === 'spark'){ f.vx *= 1 - dt * 3; f.vy *= 1 - dt * 3; } }
  G.fx = G.fx.filter(f => f.life > 0);
  if(G.fx.length > 900) G.fx.splice(0, G.fx.length - 900);
}
function finish(win){
  if(!G || state !== 'play') return;
  state = 'end'; Snd.boost(0); Snd.musicStop();
  const R = G, parts = R.parts; save.parts += parts; save.stats.parts += parts; if(save.stats.parts >= 5000) ach('parts5k');
  if(R.maxCombo > save.stats.maxCombo) save.stats.maxCombo = R.maxCombo;
  let prevBest = 0, sub = null, unlock = '';
  const wk = GameRank.weekKey();
  if(R.mode === 'stage'){
    const rec = save.stages[R.si] || (save.stages[R.si] = {best:0, clear:0}); prevBest = rec.best;
    const first = win && !rec.clear;
    if(win){ rec.clear++; save.stats.clears++; ach('s' + R.si); if(R.hits === 0) ach('noHit'); }
    rec.best = Math.max(rec.best, R.score);
    if(first){
      if(R.si < STAGES.length - 1) unlock += `<div class="unlock-card">새 구역이 열렸어요 · ${esc(STAGES[R.si + 1].name)}</div>`;
      for(const F of FUELS) if(F.unlock.need === cleared() && !save.own.fuel[F.id]) unlock += `<div class="unlock-card">격납고에서 ${esc(F.name)}를 살 수 있어요</div>`;
      if(cleared() === 2) unlock += '<div class="unlock-card">무한 궤도가 열렸어요 · 이번 주 랭킹에 도전해요</div>';
    }
    const total = Object.values(save.stages).reduce((a, r) => a + (r.best || 0), 0);
    sub = {entries:[{board:'stage:' + R.si, score:R.score, detail:{f:R.F.id, s:R.S.id, k:R.kills}}].concat(win ? [{board:'total', score:total, detail:{c:cleared()}}] : []), label:'점수 ' + fmt(R.score)};
    $('endEyebrow').textContent = STAGES[R.si].sub + ' · ' + STAGES[R.si].name;
    $('endTitle').textContent = win ? (R.si === STAGES.length - 1 ? '이웃 별에 닿았어요!' : '구역 돌파') : '기체 대파';
    $('endStory').textContent = win ? (R.hits === 0 ? '흠집 하나 없는 완벽한 비행!' : `맞은 횟수 ${R.hits}번. 장갑 ${R.P.armor}/${R.P.maxArmor} 남기고 돌파했어요.`) : `부품 ${fmt(parts)}개는 챙겼어요. 격납고에서 엔진과 미사일을 강화하고 다시 도전해요.`;
    $('nextBtn').hidden = !(win && R.si < STAGES.length - 1); $('nextBtn').textContent = '다음 구역';
  } else {
    prevBest = save.endless.best; save.endless.best = Math.max(save.endless.best, R.score); save.endless.time = Math.max(save.endless.time, R.t);
    sub = {entries:[{board:'endless', score:R.score, detail:{t:Math.round(R.t), lv:R.eLevel + 1, f:R.F.id, s:R.S.id}}, {board:'week:' + wk, score:R.score, detail:{t:Math.round(R.t), lv:R.eLevel + 1}}], label:'점수 ' + fmt(R.score)};
    $('endEyebrow').textContent = '무한 궤도'; $('endTitle').textContent = `${fmtT(R.t)} 비행 · 궤도 ${R.eLevel + 1}단계`;
    $('endStory').textContent = `보스 ${R.endlessBoss}대를 쓰러뜨렸어요. 점수는 이번 주 랭킹에도 올릴 수 있어요.`;
    $('nextBtn').hidden = true;
  }
  $('rKills').textContent = fmt(R.kills); $('rGraze').textContent = fmt(R.graze); $('rCombo').textContent = fmt(R.maxCombo); $('rParts').textContent = '+' + fmt(parts);
  $('endUnlock').innerHTML = unlock;
  persist();
  if(window.ResultKit) ResultKit.show($('rScore'), R.score, prevBest); else $('rScore').textContent = fmt(R.score);
  const rs = $('rankSubmit'); rs.innerHTML = ''; if(sub && R.score > 0 && window.GameRank && !R.bot) GameRank.renderSubmit(rs, sub);
  showScreen('scrEnd'); hud(false);
}
function fmtT(t){ const m = Math.floor(t / 60), s = Math.floor(t % 60); return `${m}:${String(s).padStart(2, '0')}`; }

/* ── 그리기 ── */
/* ── 배경: 지구를 떠나는 길 (구름 속 → 성층권 → 카르만 라인 → 위성 궤도 → 달 → 이웃 별) ── */
const STARS = Array.from({length:160}, () => ({x:Math.random(), y:Math.random(), s:Math.random() * 1.5 + .3, l:Math.random() < .55 ? .25 : Math.random() < .7 ? .55 : 1, tw:Math.random() * 6}));
const SKY = [['#9ED8F6', '#3D97D6'], ['#2F78C8', '#78BDEB'], ['#02040E', '#0D2C66'], ['#01030A', '#050B1E'], ['#020309', '#070A18'], ['#0D0418', '#2A0B2C']];
function srand(seed){ let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
// 행성·별·위성 그림 (처음 한 번만 그려요)
const ART = {};
function buildArt(){
  // 지구
  ART.earth = mk(560, 560, g => {
    const R = 240, cx = 280, cy = 280, r = srand(7);
    const at = g.createRadialGradient(cx, cy, R * .9, cx, cy, R * 1.16); at.addColorStop(0, 'rgba(120,200,255,.55)'); at.addColorStop(.35, 'rgba(90,170,255,.22)'); at.addColorStop(1, 'rgba(60,140,255,0)'); g.fillStyle = at; g.fillRect(0, 0, 560, 560);
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.clip();
    const oc = g.createRadialGradient(cx - 60, cy - 70, 20, cx, cy, R); oc.addColorStop(0, '#4FA8EE'); oc.addColorStop(.6, '#1E63B8'); oc.addColorStop(1, '#0B2A66'); g.fillStyle = oc; g.fillRect(0, 0, 560, 560);
    const land = (x, y, sz, col) => { g.fillStyle = col; for(let i = 0; i < 46; i++){ const a = r() * TAU, d = r() * sz, q = sz * (.18 + r() * .3); g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * .75, q, 0, TAU); g.fill(); } };
    for(let k = 0; k < 6; k++){ const x = cx + (r() - .5) * R * 1.5, y = cy + (r() - .5) * R * 1.4, sz = 34 + r() * 46; land(x, y, sz, '#4E8C4A'); land(x + 6, y + 4, sz * .6, '#7FA35A'); land(x - 4, y - 6, sz * .3, '#B9A46E'); }
    g.fillStyle = 'rgba(240,248,255,.92)'; g.beginPath(); g.ellipse(cx, cy - R + 10, R * .5, 26, 0, 0, TAU); g.fill();
    g.lineCap = 'round';
    for(let k = 0; k < 60; k++){ const x = cx + (r() - .5) * R * 2, y = cy + (r() - .5) * R * 2; g.strokeStyle = `rgba(255,255,255,${.18 + r() * .3})`; g.lineWidth = 2 + r() * 6; g.beginPath(); g.ellipse(x, y, 16 + r() * 40, 4 + r() * 6, -.25 + r() * .2, 0, TAU); g.stroke(); }
    for(let k = 0; k < 3; k++){ const x = cx + (r() - .5) * R, y = cy + (r() - .5) * R; g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 4; for(let q = 0; q < 3; q++){ g.beginPath(); g.arc(x, y, 10 + q * 9, q, q + 3.6); g.stroke(); } }
    const night = g.createLinearGradient(cx - R, 0, cx + R, 0); night.addColorStop(0, 'rgba(0,0,0,0)'); night.addColorStop(.55, 'rgba(2,8,28,0)'); night.addColorStop(1, 'rgba(2,8,28,.82)'); g.fillStyle = night; g.fillRect(0, 0, 560, 560);
    const spec = g.createRadialGradient(cx - 90, cy - 90, 0, cx - 90, cy - 90, 160); spec.addColorStop(0, 'rgba(255,255,255,.28)'); spec.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = spec; g.fillRect(0, 0, 560, 560);
    g.restore();
    g.strokeStyle = 'rgba(150,215,255,.8)'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, R, Math.PI * .55, Math.PI * 1.7); g.stroke();
  });
  // 달
  ART.moon = mk(460, 460, g => {
    const R = 210, cx = 230, cy = 230, r = srand(13);
    const gl = g.createRadialGradient(cx, cy, R, cx, cy, R * 1.08); gl.addColorStop(0, 'rgba(255,255,255,.18)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(0, 0, 460, 460);
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.clip();
    const b = g.createRadialGradient(cx - 60, cy - 60, 10, cx, cy, R); b.addColorStop(0, '#EDEBE6'); b.addColorStop(.7, '#B5B2AB'); b.addColorStop(1, '#7C7A76'); g.fillStyle = b; g.fillRect(0, 0, 460, 460);
    for(let k = 0; k < 6; k++){ g.fillStyle = 'rgba(80,82,90,.28)'; g.beginPath(); g.ellipse(cx + (r() - .5) * 260, cy + (r() - .5) * 260, 30 + r() * 60, 24 + r() * 40, r() * 3, 0, TAU); g.fill(); }
    for(let k = 0; k < 46; k++){ const x = cx + (r() - .5) * 2 * R, y = cy + (r() - .5) * 2 * R, s = 4 + r() * r() * 30;
      g.fillStyle = 'rgba(60,60,66,.32)'; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, s, Math.PI * .1, Math.PI * .9); g.stroke(); }
    const sh = g.createLinearGradient(cx - R, 0, cx + R, 0); sh.addColorStop(0, 'rgba(0,0,0,.72)'); sh.addColorStop(.38, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(0, 0, 460, 460);
    g.restore();
  });
  // 이웃 붉은 별
  ART.star = mk(520, 520, g => {
    const cx = 260, cy = 260;
    for(let k = 0; k < 18; k++){ const a = k / 18 * TAU, l = 230 + (k % 3) * 20; const gr = g.createLinearGradient(cx, cy, cx + Math.cos(a) * l, cy + Math.sin(a) * l); gr.addColorStop(0, 'rgba(255,170,90,.35)'); gr.addColorStop(1, 'rgba(255,90,40,0)'); g.strokeStyle = gr; g.lineWidth = 10; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); g.stroke(); }
    const c = g.createRadialGradient(cx, cy, 0, cx, cy, 255); c.addColorStop(0, '#FFFFFF'); c.addColorStop(.18, '#FFF1C8'); c.addColorStop(.32, '#FFB25A'); c.addColorStop(.42, '#FF6A2A'); c.addColorStop(.5, 'rgba(255,70,30,.55)'); c.addColorStop(1, 'rgba(255,40,20,0)'); g.fillStyle = c; g.fillRect(0, 0, 520, 520);
  });
  // 고리 행성
  ART.ringed = mk(300, 200, g => {
    const cx = 150, cy = 100, R = 58;
    const ring = (front) => { g.save(); g.translate(cx, cy); g.rotate(-.35); g.beginPath(); g.ellipse(0, 0, 135, 30, 0, front ? 0 : Math.PI, front ? Math.PI : TAU); g.strokeStyle = 'rgba(230,200,255,.75)'; g.lineWidth = 8; g.stroke(); g.strokeStyle = 'rgba(150,120,220,.6)'; g.lineWidth = 4; g.beginPath(); g.ellipse(0, 0, 118, 25, 0, front ? 0 : Math.PI, front ? Math.PI : TAU); g.stroke(); g.restore(); };
    ring(false);
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.clip();
    const b = g.createLinearGradient(0, cy - R, 0, cy + R); ['#5FD6D0', '#3E8FB8', '#7A5CC8', '#4FB0C0', '#2E4A8C'].forEach((c, i, a) => b.addColorStop(i / (a.length - 1), c)); g.fillStyle = b; g.fillRect(0, 0, 300, 200);
    g.fillStyle = 'rgba(255,255,255,.12)'; for(let y = -R; y < R; y += 12) g.fillRect(0, cy + y, 300, 4);
    const sh = g.createLinearGradient(cx - R, 0, cx + R, 0); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(.6, 'rgba(0,0,0,.1)'); sh.addColorStop(1, 'rgba(0,0,10,.7)'); g.fillStyle = sh; g.fillRect(0, 0, 300, 200);
    g.restore(); ring(true);
  });
  // 인공위성
  ART.sat = mk(120, 60, g => {
    g.translate(60, 30);
    for(const s of [-1, 1]){ g.fillStyle = '#9AA3B5'; g.fillRect(s * 14, -1.5, s * 8, 3); const px = s > 0 ? 22 : -54; const gr = g.createLinearGradient(px, -14, px + 32, 14); gr.addColorStop(0, '#2C5BC8'); gr.addColorStop(.5, '#4F8AF0'); gr.addColorStop(1, '#1B3A8C'); g.fillStyle = gr; g.fillRect(px, -13, 32, 26); g.strokeStyle = 'rgba(200,225,255,.6)'; g.lineWidth = .8; for(let x = px + 8; x < px + 32; x += 8){ g.beginPath(); g.moveTo(x, -13); g.lineTo(x, 13); g.stroke(); } g.beginPath(); g.moveTo(px, 0); g.lineTo(px + 32, 0); g.stroke(); }
    const fo = g.createLinearGradient(-14, -12, 14, 12); fo.addColorStop(0, '#FFE6A0'); fo.addColorStop(.5, '#D9A23A'); fo.addColorStop(1, '#8A5A12'); g.fillStyle = fo; g.fillRect(-14, -12, 28, 24); g.strokeStyle = 'rgba(0,0,0,.3)'; g.strokeRect(-14, -12, 28, 24);
    g.fillStyle = '#E8ECF2'; g.beginPath(); g.ellipse(0, -16, 8, 3, 0, 0, TAU); g.fill(); g.strokeStyle = '#E8ECF2'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -12); g.lineTo(0, -19); g.stroke();
  });
  // 기상 풍선
  ART.balloon = mk(40, 90, g => { const gr = g.createRadialGradient(15, 14, 2, 20, 20, 18); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#C9D2DE'); g.fillStyle = gr; g.beginPath(); g.ellipse(20, 20, 16, 18, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(20, 38); g.lineTo(20, 74); g.stroke(); g.fillStyle = '#FF9A3C'; g.fillRect(15, 74, 10, 8); });
  // 그늘진 뭉게구름 3종
  ART.clouds = [0, 1, 2].map(v => mk(260, 150, g => {
    const r = srand(31 + v * 17), blobs = [];
    for(let i = 0; i < 9; i++) blobs.push([50 + r() * 160, 60 + r() * 40, 26 + r() * 30]);
    for(const [x, y, s] of blobs){ g.fillStyle = 'rgba(120,150,190,.35)'; g.beginPath(); g.arc(x + 4, y + 10, s, 0, TAU); g.fill(); }
    for(const [x, y, s] of blobs){ const gr = g.createRadialGradient(x - s * .3, y - s * .4, s * .1, x, y, s); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(.7, '#F1F6FC'); gr.addColorStop(1, '#D6E2F0'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); }
  }));
  ART.rays = mk(26, 300, g => { const rg = g.createLinearGradient(0, 0, 0, 300); rg.addColorStop(0, 'rgba(255,250,230,.09)'); rg.addColorStop(1, 'rgba(255,250,230,0)'); g.fillStyle = rg; g.fillRect(0, 0, 26, 300); }, 1);
  ART.nebula = mk(300, 300, g => { const r = srand(5); for(let i = 0; i < 9; i++){ const x = 60 + r() * 180, y = 60 + r() * 180, s = 50 + r() * 70, c = r() < .5 ? '170,90,255' : r() < .5 ? '60,200,220' : '255,90,140'; const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, `rgba(${c},.35)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(0, 0, 300, 300); } });
}
buildArt();
function drawStars(x0, w, h, by, sp, t, a){
  const g = ctx;
  for(const s of STARS){ const y = (s.y * h + by * s.l * sp) % h; const tw = .65 + .35 * Math.sin(t * 2 + s.tw); g.fillStyle = `rgba(255,255,255,${(.25 + s.l * .65) * tw * (a || 1)})`; g.fillRect(x0 + s.x * w, y, s.s, s.s); }
}
function drawCloudLayer(x0, w, h, by, sp, scale, alpha, seed, n){
  const g = ctx, gap = (h + 300) / n; g.globalAlpha = alpha;
  for(let i = 0; i < n; i++){ const y = ((i * gap + by * sp) % (h + 300)) - 150, k = (i * 7919 + seed) % 1000 / 1000, x = x0 + k * (w + 200) - 100, c = ART.clouds[(i + seed) % 3], s = scale * (.8 + ((i * 31 + seed) % 7) / 14); g.drawImage(c, x - 130 * s, y - 75 * s, 260 * s, 150 * s); }
  g.globalAlpha = 1;
}
function drawBG(bi, x0, x1, by, t){
  const g = ctx, h = FH, [c1, c2] = SKY[bi], w = x1 - x0;
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(x0, 0, w, h);
  if(bi === 0){ // 구름 속 상승: 처음엔 바다와 발사대가 보이고 금세 구름층 속으로
    const sea = G ? clamp(1 - G.t / 14, 0, 1) : .5;
    if(sea > 0){ g.globalAlpha = sea; const sg = g.createLinearGradient(0, 0, 0, h); sg.addColorStop(0, '#3AA2D8'); sg.addColorStop(1, '#1569AE'); g.fillStyle = sg; g.fillRect(x0, 0, w, h);
      g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2; for(let i = 0; i < 22; i++){ const y = ((i * 41 + by * .8) % (h + 40)) - 20, ox = (i * 71) % 130; g.beginPath(); for(let x = x0 - ox; x < x1; x += 130){ g.moveTo(x, y); g.quadraticCurveTo(x + 20, y - 5, x + 40, y); } g.stroke(); }
      if(G && G.t < 10){ const y = h - 150 + G.t * G.scroll; g.fillStyle = '#E8D7A8'; g.beginPath(); g.ellipse(FW / 2, y + 120, w, 140, 0, Math.PI, TAU); g.fill(); g.fillRect(x0, y + 120, w, h);
        g.fillStyle = '#8C95A8'; g.beginPath(); g.arc(FW / 2, y + 70, 56, 0, TAU); g.fill(); g.fillStyle = '#6B7488'; g.beginPath(); g.arc(FW / 2, y + 70, 42, 0, TAU); g.fill(); g.strokeStyle = '#FFC83C'; g.lineWidth = 4; g.setLineDash([10, 8]); g.beginPath(); g.arc(FW / 2, y + 70, 50, 0, TAU); g.stroke(); g.setLineDash([]);
        g.fillStyle = '#C0392B'; g.fillRect(FW / 2 + 68, y - 70, 12, 180); g.fillStyle = '#fff'; for(let k = 0; k < 6; k++) g.fillRect(FW / 2 + 68, y - 60 + k * 30, 12, 10); }
      g.globalAlpha = 1; }
    drawCloudLayer(x0, w, h, by, .3, .5, .5, 3, 7);
    drawCloudLayer(x0, w, h, by, .55, .75, .7, 7, 6);
    drawCloudLayer(x0, w, h, by, .9, 1.05, .9, 11, 4);
    g.save(); g.globalCompositeOperation = 'lighter'; for(let k = 0; k < 3; k++){ g.save(); g.translate(x1 - 20, -60); g.rotate(.5 + k * .18 + Math.sin(t * .2 + k) * .03); g.drawImage(ART.rays, -26, 0, 52, h * 1.2); g.restore(); } g.restore();
  } else if(bi === 1){ // 성층권: 발아래 구름 바다, 제트 기류, 짙어지는 하늘
    drawCloudLayer(x0, w, h, by, .18, .42, .7, 5, 12);
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x0, 0, w, h * .04);
    g.save(); g.globalCompositeOperation = 'lighter';
    for(let i = 0; i < 7; i++){ const y = ((i * 137 + by * 2.4) % (h + 300)) - 150, x = x0 + ((i * 263) % w); const sg = g.createLinearGradient(x, y, x - 120, y + 260); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,255,255,.22)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = sg; g.lineWidth = 2 + (i % 3); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 120, y + 260); g.stroke(); }
    const sun = g.createRadialGradient(x1 - 40, 30, 0, x1 - 40, 30, 300); sun.addColorStop(0, 'rgba(255,255,240,.7)'); sun.addColorStop(.15, 'rgba(255,250,220,.25)'); sun.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = sun; g.fillRect(x0, 0, w, h);
    g.restore();
  } else if(bi === 2){ // 카르만 라인: 아래로 지구의 푸른 테두리, 위는 검은 우주
    drawStars(x0, w, h * .6, by, .15, t, .9);
    const R = 1700, cy = h + R - 230 + Math.min(260, by * .03);
    g.save(); g.beginPath(); g.arc(FW / 2, cy, R, 0, TAU); g.clip();
    const eg = g.createLinearGradient(0, cy - R, 0, cy - R + 400); eg.addColorStop(0, '#7FD0FF'); eg.addColorStop(.08, '#2E86D8'); eg.addColorStop(.4, '#164E9A'); eg.addColorStop(1, '#0B2E66'); g.fillStyle = eg; g.fillRect(x0, cy - R, w, 600);
    g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineCap = 'round'; for(let i = 0; i < 14; i++){ const yy = cy - R + 30 + i * 26 + (by * .1) % 26, xx = x0 + ((i * 167 + by * .05) % (w + 200)) - 100; g.lineWidth = 3 + (i % 4) * 2; g.beginPath(); g.ellipse(xx, yy, 60 + (i % 5) * 20, 6, 0, 0, TAU); g.stroke(); }
    g.restore();
    g.save(); g.globalCompositeOperation = 'lighter';
    for(const [d, c, lw] of [[0, 'rgba(140,220,255,.9)', 3], [10, 'rgba(90,180,255,.35)', 18], [30, 'rgba(60,140,255,.18)', 40]]){ g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.arc(FW / 2, cy, R + d, Math.PI * 1.25, Math.PI * 1.75); g.stroke(); }
    for(let k = 0; k < 2; k++){ g.beginPath(); for(let x = x0; x <= x1; x += 14){ const dx = x - FW / 2, yy = cy - Math.sqrt(R * R - dx * dx) - 50 - k * 40 + Math.sin(x * .02 + t * .7 + k) * 14; x === x0 ? g.moveTo(x, yy) : g.lineTo(x, yy); } const ag = g.createLinearGradient(0, cy - R - 140, 0, cy - R); ag.addColorStop(0, 'rgba(0,0,0,0)'); ag.addColorStop(1, k ? 'rgba(170,110,255,.16)' : 'rgba(60,255,170,.2)'); g.strokeStyle = ag; g.lineWidth = 3; for(let q = 0; q < 6; q++){ g.save(); g.translate(0, -q * 7); g.stroke(); g.restore(); } }
    g.restore();
  } else if(bi === 3){ // 인공위성 궤도: 커다란 지구 위를 돌아요
    drawStars(x0, w, h, by, .35, t);
    const s = 1.55, ey = h * .78 + (by * .02) % 200; g.save(); g.translate(x0 + w * .2, ey); g.rotate(t * .01); g.drawImage(ART.earth, -280 * s, -280 * s, 560 * s, 560 * s); g.restore();
  } else if(bi === 4){ // 달 궤도: 옆으로 지나가는 달, 멀리 작은 지구
    drawStars(x0, w, h, by, .3, t);
    g.drawImage(ART.earth, x0 + 26, 40, 70, 70);
    const my = ((by * .05) % (h + 700)) - 300; g.drawImage(ART.moon, x1 - 300, my, 460, 460);
  } else if(bi === 5){ // 이웃 붉은 별
    g.save(); g.globalCompositeOperation = 'lighter'; for(let i = 0; i < 4; i++){ const y = ((i * 300 + by * .12) % (h + 400)) - 200; g.drawImage(ART.nebula, x0 + ((i * 211) % w) - 150, y - 150, 420, 420); } g.restore();
    drawStars(x0, w, h, by, .3, t, .8);
    const p = 1 + Math.sin(t * 1.3) * .03; g.save(); g.globalCompositeOperation = 'lighter'; g.drawImage(ART.star, FW * .74 - 260 * p, 150 - 260 * p, 520 * p, 520 * p); g.restore();
    const ry = ((by * .07) % (h + 400)) - 200; g.drawImage(ART.ringed, x0 + 20, ry, 240, 160);
  }
}
// 장식(위성·풍선·바위 등)
function updateDecor(dt){
  const bi = bgIndex();
  const spawn = (k, sp, rate, s0, s1) => { if(Math.random() < rate * dt) G.decor.push({k, x:rnd(-40, FW + 40), y:-140, sp, s:rnd(s0 || .7, s1 || 1.3), a:rnd(0, TAU), va:rnd(-.6, .6), v:Math.floor(Math.random() * 3)}); };
  if(bi === 0){ spawn('cloudF', 2.4, .22, 1, 1.6); }
  else if(bi === 1){ spawn('balloon', .9, .06, .7, 1); spawn('cloudF', 2.2, .08, .9, 1.3); }
  else if(bi === 2){ spawn('sat', 1.1, .05, .5, .7); }
  else if(bi === 3){ spawn('sat', 1.2, .14, .6, 1); spawn('rock', 1.5, .2, .25, .5); }
  else if(bi === 4){ spawn('rock', 1.3, .25, .3, .7); spawn('sat', .9, .04, .5, .7); }
  else if(bi === 5){ spawn('rock', 1.4, .3, .35, .9); spawn('ember', 1.8, 2); }
  for(const d of G.decor){ d.y += G.scroll * d.sp * dt; d.a += d.va * dt; }
  G.decor = G.decor.filter(d => d.y < FH + 200);
}
function drawDecor(front){
  const g = ctx;
  for(const d of G.decor){
    if((d.k === 'cloudF') !== !!front) continue;
    if(d.k === 'ember'){ g.fillStyle = 'rgba(255,200,120,.7)'; g.fillRect(d.x, d.y, 2, 2); continue; }
    const s = d.k === 'cloudF' ? ART.clouds[d.v || 0] : d.k === 'rock' ? ESPR.rock : ART[d.k]; if(!s) continue;
    const w = s.width / (s.res || 2) * d.s, h = s.height / (s.res || 2) * d.s;
    g.globalAlpha = d.k === 'cloudF' ? .5 : 1;
    if(d.k === 'rock' || d.k === 'sat'){ g.save(); g.translate(d.x, d.y); g.rotate(d.a); g.drawImage(s, -w / 2, -h / 2, w, h); g.restore(); }
    else g.drawImage(s, d.x - w / 2, d.y - h / 2, w, h);
  }
  g.globalAlpha = 1;
}
// 고도 표시
function altText(){
  if(!G) return '';
  if(G.mode === 'endless') return `깊은 우주 · ${G.eLevel + 1}단계`;
  const A = G.D.alt; const k = clamp(G.t / G.D.dur, 0, 1);
  if(!A) return `이웃 별까지 ${(4.2 * (1 - k * .02)).toFixed(2)}광년`;
  const v = G.si === 4 ? A[0] * Math.pow(A[1] / A[0], k) : lerp(A[0], A[1], k);
  return v >= 1000 ? `고도 ${fmt(v)}km` : `고도 ${v.toFixed(1)}km`;
}
// 비행 경로 그림(구역 미리 보기)
const stageArtCache = {};
function stageArt(i){
  const ck = i + save.fuel + save.size; if(stageArtCache[ck]) return stageArtCache[ck];
  const c = document.createElement('canvas'); c.width = c.height = 240; const g = c.getContext('2d'), keep = ctx; ctx = g;
  try{
    const [c1, c2] = SKY[i], gr = g.createLinearGradient(0, 0, 0, 240); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(0, 0, 240, 240);
    const cl = (x, y, sc, a) => { g.globalAlpha = a; g.drawImage(ART.clouds[(x | 0) % 3], x - 130 * sc, y - 75 * sc, 260 * sc, 150 * sc); g.globalAlpha = 1; };
    if(i === 0){ g.fillStyle = '#2E8FCF'; g.fillRect(0, 170, 240, 70); cl(40, 190, .7, .9); cl(200, 160, .8, .95); cl(110, 70, .9, .85); cl(10, 40, .5, .7); }
    else if(i === 1){ for(let k = 0; k < 9; k++) cl((k * 53) % 260, 150 + (k % 3) * 30, .35, .85); g.globalCompositeOperation = 'lighter'; const sg = g.createRadialGradient(190, 40, 0, 190, 40, 120); sg.addColorStop(0, 'rgba(255,255,240,.9)'); sg.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = sg; g.fillRect(0, 0, 240, 240); g.globalCompositeOperation = 'source-over'; }
    else if(i === 2){ STARS.slice(0, 50).forEach(st => { g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(st.x * 240, st.y * 140, 1.2, 1.2); }); g.save(); g.beginPath(); g.arc(120, 760, 600, 0, TAU); g.clip(); const eg = g.createLinearGradient(0, 160, 0, 240); eg.addColorStop(0, '#8FD8FF'); eg.addColorStop(.15, '#2E86D8'); eg.addColorStop(1, '#0B2E66'); g.fillStyle = eg; g.fillRect(0, 150, 240, 100); g.restore(); g.globalCompositeOperation = 'lighter'; for(const [d, cc, lw] of [[0, 'rgba(140,220,255,.9)', 2], [6, 'rgba(90,180,255,.4)', 10], [16, 'rgba(60,255,170,.22)', 16]]){ g.strokeStyle = cc; g.lineWidth = lw; g.beginPath(); g.arc(120, 760, 600 + d, Math.PI * 1.3, Math.PI * 1.7); g.stroke(); } g.globalCompositeOperation = 'source-over'; }
    else if(i === 3){ STARS.slice(0, 60).forEach(st => { g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(st.x * 240, st.y * 240, 1.2, 1.2); }); g.drawImage(ART.earth, -80, 40, 320, 320); g.save(); g.translate(170, 60); g.rotate(-.4); g.drawImage(ART.sat, -40, -20, 80, 40); g.restore(); }
    else if(i === 4){ STARS.slice(0, 60).forEach(st => { g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(st.x * 240, st.y * 240, 1.2, 1.2); }); g.drawImage(ART.moon, 40, 40, 260, 260); g.drawImage(ART.earth, 14, 20, 60, 60); }
    else { g.globalCompositeOperation = 'lighter'; g.drawImage(ART.nebula, -40, 20, 300, 300); g.drawImage(ART.star, 60, -120, 300, 300); g.globalCompositeOperation = 'source-over'; g.drawImage(ART.ringed, -20, 120, 180, 120); }
    // 작은 로켓
    if(i < 6){ g.save(); g.translate(120, 150); g.rotate(-.12); g.scale(.95, .95); drawRocketAt(0, 0, save.fuel, save.size, 0, 1.1, 1); g.restore(); }
  } finally { ctx = keep; }
  return stageArtCache[ck] = c.toDataURL('image/jpeg', .88);
}
function drawFlame(x, y, len, wid, F, t, boost){
  const g = ctx, f = len * (1 + Math.sin(t * 60 + x) * .07);
  // 바깥 빛
  g.globalAlpha *= .45; let gr = g.createLinearGradient(0, y, 0, y + f * 1.3); gr.addColorStop(0, F.col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr;
  g.beginPath(); g.moveTo(x - wid * 1.5, y); g.quadraticCurveTo(x - wid * 2.2, y + f * .5, x, y + f * 1.3); g.quadraticCurveTo(x + wid * 2.2, y + f * .5, x + wid * 1.5, y); g.fill(); g.globalAlpha /= .45;
  // 불기둥
  gr = g.createLinearGradient(0, y, 0, y + f); gr.addColorStop(0, '#fff'); gr.addColorStop(.18, F.col2); gr.addColorStop(.55, F.col); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(x - wid, y); g.quadraticCurveTo(x - wid * 1.25, y + f * .4, x, y + f); g.quadraticCurveTo(x + wid * 1.25, y + f * .4, x + wid, y); g.fill();
  // 심(흰 줄기)
  g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.moveTo(x - wid * .45, y); g.quadraticCurveTo(x, y + f * .5, x, y + f * .45); g.quadraticCurveTo(x, y + f * .5, x + wid * .45, y); g.fill();
  // 충격파 다이아몬드
  if(boost){ for(let i = 1; i <= 4; i++){ const yy = y + f * (i * .17), a = .7 - i * .14; g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.ellipse(x, yy, wid * .38, wid * .62, 0, 0, TAU); g.fill(); } }
}
function drawRocketAt(x, y, fuelId, sizeId, tilt, flame, t, alpha){
  const g = ctx, R = rocketSprite(fuelId, sizeId), F = fuelOf(fuelId), S = sizeOf(sizeId), A = alpha === undefined ? 1 : alpha;
  g.save(); g.translate(x, y); g.globalAlpha = A;
  const ny = R.nozzle[0] - 34 * S.scale - 1;
  g.globalCompositeOperation = 'lighter';
  const L = (20 + flame * 36) * S.scale, wd = R.bw * .62, boost = flame > 1.2;
  drawFlame(0, ny, L, wd, F, t, boost);
  if(R.side) for(const sx of [-R.side, R.side]) drawFlame(sx, -34 * S.scale + R.sideY - 1, L * .75, wd * .7, F, t + 1, boost);
  g.globalAlpha = A * (boost ? .55 : .3); g.drawImage(ESPR.glow, -34 * S.scale, ny - 14 * S.scale, 68 * S.scale, 68 * S.scale);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = A;
  g.scale(1 - Math.abs(tilt) * .22, 1); g.rotate(tilt * .08);
  g.drawImage(R.c, -R.ox, -34 * S.scale - R.oy, R.w, R.h);
  // 기울면 반대쪽에 빛 반사
  if(Math.abs(tilt) > .1){ g.globalCompositeOperation = 'lighter'; g.globalAlpha = A * Math.min(.35, Math.abs(tilt) * .4); g.fillStyle = '#fff'; g.fillRect(tilt > 0 ? -R.bw * .9 : R.bw * .4, -34 * S.scale + 4, R.bw * .5, 46 * S.scale); }
  g.restore();
}
function drawEnemy(e){
  const g = ctx, s = ESPR[e.type]; if(!s) return; const w = s.width / s.res, h = s.height / s.res;
  const JET = {swoop:[[0, -12]], fighter:[[-5, -17], [5, -17]], bomber:[[-8, -29], [8, -29]], carrier:[[-14, -42], [14, -42]], shield:[[0, -13]], laser:[[-10, -9], [10, -9]], splitter:[]}[e.type];
  if(JET){ g.save(); g.globalCompositeOperation = 'lighter'; const fl = .8 + Math.sin(e.t * 40) * .2; for(const [jx, jy] of JET){ const s2 = (e.mid ? 1.25 : 1) * fl; g.globalAlpha = .8; g.drawImage(ESPR.glow, e.x + jx * s2 - 9, e.y + jy * s2 - 16, 18, 22); } g.restore(); }
  if(e.mid){ g.save(); g.translate(e.x, e.y); g.scale(1.25, 1.25); g.translate(-e.x, -e.y); }
  if(e.type === 'turret'){ g.drawImage(s, e.x - w / 2, e.y - h / 2, w, h); g.save(); g.translate(e.x, e.y); g.rotate(e.ang - Math.PI / 2); g.drawImage(ESPR.turretGun, -w / 2, -h / 2, w, h); g.restore(); }
  else if(e.type === 'drone' || e.type === 'mine' || e.type === 'splitter'){ g.save(); g.translate(e.x, e.y); g.rotate(e.t * (e.type === 'drone' ? 3 : 1)); g.drawImage(s, -w / 2, -h / 2, w, h); g.restore(); }
  else if(e.type === 'swoop'){ g.save(); g.translate(e.x, e.y); const a = e.t > (e.delay || 0) ? Math.atan2(60 + (e.t - e.delay) * 150, -e.side * e.sp * Math.max(.2, 1 - (e.t - e.delay) * .35)) - Math.PI / 2 : 0; g.rotate(a); g.drawImage(s, -w / 2, -h / 2, w, h); g.restore(); }
  else g.drawImage(s, e.x - w / 2, e.y - h / 2, w, h);
  if(e.flash > 0){ g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .7; g.drawImage(ESPR.glow, e.x - e.r * 1.4, e.y - e.r * 1.4, e.r * 2.8, e.r * 2.8); g.restore(); }
  if(e.type === 'shield'){ g.strokeStyle = 'rgba(120,200,255,.75)'; g.lineWidth = 3; g.beginPath(); g.arc(e.x, e.y, e.r + 6, Math.PI * .15, Math.PI * .85); g.stroke(); }
  if(e.beam){ const k = e.beam.t; if(k < 1.1){ g.strokeStyle = `rgba(34,224,255,${.25 + .5 * (k / 1.1)})`; g.lineWidth = 1 + k * 2; g.setLineDash([8, 8]); g.beginPath(); g.moveTo(e.x, e.y + 12); g.lineTo(e.x, FH); g.stroke(); g.setLineDash([]); }
    else { g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createLinearGradient(e.x - 14, 0, e.x + 14, 0); gr.addColorStop(0, 'rgba(34,224,255,0)'); gr.addColorStop(.5, 'rgba(220,255,255,1)'); gr.addColorStop(1, 'rgba(34,224,255,0)'); g.fillStyle = gr; g.fillRect(e.x - 14, e.y + 10, 28, FH); g.restore(); } }
  if(e.mid || e.r > 28){ g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(e.x - 30, e.y - e.r - 12, 60, 4); g.fillStyle = '#FF6A3C'; g.fillRect(e.x - 30, e.y - e.r - 12, 60 * Math.max(0, e.hp / e.max), 4); }
  if(e.mid) g.restore();
}
function drawBoss(B){
  const g = ctx, t = B.t, i = B.i; g.save(); g.translate(B.x, B.y);
  if(B.enter > 0) g.globalAlpha = 1 - B.enter / 3;
  const core = (r, c) => { const gr = g.createRadialGradient(0, 0, 2, 0, 0, r); gr.addColorStop(0, '#fff'); gr.addColorStop(.4, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); };
  const hull = (c1, c2) => { const gr = g.createLinearGradient(-B.rx, 0, B.rx, 0); gr.addColorStop(0, c1); gr.addColorStop(1, c2); return gr; };
  { const AC = ['255,90,80', '90,170,255', '60,255,170', '194,107,255', '255,160,60', '255,110,40'][i]; g.save(); g.globalCompositeOperation = 'lighter'; const ag = g.createRadialGradient(0, 0, B.rx * .3, 0, 0, B.rx * 1.6); ag.addColorStop(0, `rgba(${AC},${.22 + Math.sin(t * 3) * .06})`); ag.addColorStop(1, `rgba(${AC},0)`); g.fillStyle = ag; g.fillRect(-B.rx * 1.6, -B.rx * 1.6, B.rx * 3.2, B.rx * 3.2); g.restore(); }
  g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(14, 22, B.rx, B.ry, 0, 0, TAU); g.fill();
  if(i === 0){ // 철갑 고래
    g.fillStyle = hull('#A8B2C8', '#3A4668'); g.beginPath(); g.moveTo(0, -92); g.bezierCurveTo(70, -70, 86, 20, 50, 80); g.lineTo(-50, 80); g.bezierCurveTo(-86, 20, -70, -70, 0, -92); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#566488'; g.fillRect(-30, -40, 60, 90); g.fillStyle = '#2A3150'; for(let y = -30; y < 46; y += 14) g.fillRect(-24, y, 48, 6);
    for(const sx of [-56, 56]){ g.save(); g.translate(sx, 0); g.fillStyle = '#2A3150'; g.beginPath(); g.arc(0, 0, 14, 0, TAU); g.fill(); g.rotate(aimAt(B.x + sx, B.y) - Math.PI / 2); g.fillStyle = '#1C2238'; g.fillRect(-4, 0, 8, 24); g.restore(); }
    g.save(); g.translate(0, 60); core(18 + Math.sin(t * 6) * 2, '#FF3B4E'); g.restore();
  } else if(i === 1){ // 폭풍 비행정
    g.fillStyle = hull('#E7DCF2', '#7A6A9A'); g.beginPath(); g.ellipse(0, -10, 110, 46, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 2; g.stroke();
    g.strokeStyle = 'rgba(80,60,120,.4)'; for(let x = -80; x <= 80; x += 32){ g.beginPath(); g.ellipse(x * .2, -10, Math.abs(110 - Math.abs(x) * .3), 46, 0, Math.PI * .4, Math.PI * .6); g.stroke(); }
    g.fillStyle = '#3A3058'; g.fillRect(-36, 26, 72, 26); g.fillStyle = '#FFE07A'; for(let x = -28; x < 30; x += 14) g.fillRect(x, 32, 8, 8);
    for(const sx of [-96, 96]){ g.save(); g.translate(sx, 20); g.rotate(t * 20); g.fillStyle = 'rgba(40,30,60,.7)'; g.fillRect(-20, -3, 40, 6); g.restore(); }
    g.save(); g.translate(0, 0); core(22 + Math.sin(t * 5) * 3, '#2F9BFF'); g.restore();
  } else if(i === 2){ // 오로라 날개
    g.save(); g.globalCompositeOperation = 'lighter'; for(const s of [-1, 1]){ const gr = g.createLinearGradient(0, 0, s * 130, 0); gr.addColorStop(0, 'rgba(60,255,170,.5)'); gr.addColorStop(1, 'rgba(150,110,255,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, -20); g.quadraticCurveTo(s * 80, -60 + Math.sin(t * 2) * 10, s * 140, -30); g.lineTo(s * 100, 30); g.quadraticCurveTo(s * 50, 10, 0, 30); g.fill(); } g.restore();
    g.fillStyle = hull('#D8F6FF', '#3C6A8A'); g.beginPath(); g.moveTo(0, -50); g.lineTo(40, -10); g.lineTo(24, 50); g.lineTo(-24, 50); g.lineTo(-40, -10); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 2; g.stroke();
    g.save(); g.translate(0, 6); g.rotate(t); g.fillStyle = 'rgba(60,255,170,.9)'; g.beginPath(); for(let k = 0; k < 4; k++){ const a = k / 4 * TAU; g.lineTo(Math.cos(a) * 16, Math.sin(a) * 16); } g.fill(); g.restore(); core(14, '#3CFFAA');
  } else if(i === 3){ // 고리 요새
    for(let k = 0; k < 8; k++){ g.save(); g.rotate(t * .6 + k / 8 * TAU); g.fillStyle = k % 2 ? '#5A6A92' : '#8C9AC0'; g.beginPath(); g.arc(0, 0, 82, -.3, .3); g.arc(0, 0, 62, .3, -.3, true); g.fill(); g.fillStyle = '#FFCE5C'; g.fillRect(70, -3, 6, 6); g.restore(); }
    g.fillStyle = hull('#B8C2DA', '#2A3150'); g.beginPath(); g.arc(0, 0, 44, 0, TAU); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.stroke();
    core(24 + Math.sin(t * 4) * 3, '#C26BFF');
  } else if(i === 4){ // 거미 전차
    for(let k = 0; k < 6; k++){ const s = k < 3 ? -1 : 1, j = k % 3, ph = Math.sin(t * 5 + k * 1.3) * 8; g.strokeStyle = '#2A3150'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(s * 30, -20 + j * 22); g.lineTo(s * 70, -40 + j * 30 + ph); g.lineTo(s * 92, -10 + j * 34 + ph); g.stroke(); g.strokeStyle = '#6E7A98'; g.lineWidth = 3; g.stroke(); }
    g.fillStyle = hull('#A0AAC4', '#384466'); g.beginPath(); for(let k = 0; k < 6; k++){ const a = k / 6 * TAU + Math.PI / 6; g.lineTo(Math.cos(a) * 52, Math.sin(a) * 46); } g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#2A3150'; for(const [x, y] of [[-20, -14], [20, -14], [0, 18]]){ g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); }
    core(16 + Math.sin(t * 7) * 2, '#FF9A3C');
  } else { // 태양 방패 핵
    g.save(); g.globalCompositeOperation = 'lighter'; core(110, 'rgba(255,140,40,.5)'); g.restore();
    for(let k = 0; k < 6; k++){ g.save(); g.rotate(-t * .5 + k / 6 * TAU); g.fillStyle = hull('#FFE6A8', '#A8501A'); g.beginPath(); g.moveTo(30, -18); g.quadraticCurveTo(92, -26, 96, 0); g.quadraticCurveTo(92, 26, 30, 18); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1.5; g.stroke(); g.restore(); }
    core(38 + Math.sin(t * 3) * 4, '#FF6A1A');
  }
  if(B.flash > 0){ g.globalCompositeOperation = 'lighter'; g.globalAlpha = .45; g.drawImage(ESPR.glow, -B.rx, -B.ry, B.rx * 2, B.ry * 2); }
  g.restore();
}
const EBC = {r:'#FF3B4E', o:'#FF9A3C', p:'#C26BFF', b:'#2F9BFF', g:'#2ED47A'};
const PKC = {P:['#FFC83C', 'P'], M:['#FF9A3C', 'M'], F:['#4FB8FF', 'F'], A:['#26B865', '+'], B:['#E0352B', 'B']};
function render(now){
  const g = ctx, t = now / 1000; g.setTransform(DPR, 0, 0, DPR, 0, 0);
  const bi = bgIndex();
  const sx = G && save.set.shake ? rnd(-G.shake, G.shake) : 0, sy = G && save.set.shake ? rnd(-G.shake, G.shake) : 0;
  g.save(); g.translate(OX + sx, OY + sy); g.scale(SC, SC);
  const x0 = -OX / SC - 20, x1 = (W - OX) / SC + 20;
  if(!G){ drawBG(bi, x0, x1, t * 70, t); menuScene(t); g.restore(); edgeShade(); return; }
  drawBG(bi, x0, x1, G.bgY, t); drawDecor();
  // 바닥 적·불바다
  for(const e of G.en) if(e.ground) drawEnemy(e);
  g.save(); g.globalCompositeOperation = 'lighter';
  for(const z of G.zones){ const a = Math.min(1, z.t / .5) * .6, rg = g.createRadialGradient(z.x, z.y, 0, z.x, z.y, z.r); rg.addColorStop(0, `rgba(255,200,80,${a})`); rg.addColorStop(.6, `rgba(255,80,30,${a * .7})`); rg.addColorStop(1, 'rgba(255,40,10,0)'); g.fillStyle = rg; g.beginPath(); g.ellipse(z.x, z.y, z.r, z.r * .75, 0, 0, TAU); g.fill(); }
  g.restore();
  // 텔레그래프
  for(const f of G.fx) if(f.k === 'tele'){ g.strokeStyle = `rgba(255,59,78,${.3 + .5 * (1 - f.life / f.max)})`; g.lineWidth = 2; g.setLineDash([6, 6]); g.beginPath(); g.arc(f.x, f.y, f.r * (f.life / f.max) + 10, 0, TAU); g.stroke(); g.setLineDash([]); }
  // 아이템
  for(const p of G.pk){
    if(p.k === '$'){ g.save(); g.translate(p.x, p.y); g.rotate(t * 4 + p.x); g.fillStyle = '#FFC83C'; g.fillRect(-4, -4, 8, 8); g.fillStyle = '#FFF1B8'; g.fillRect(-4, -4, 4, 4); g.restore(); continue; }
    const [c, l] = PKC[p.k]; const pulse = 1 + Math.sin(p.t * 8) * .08; g.save(); g.translate(p.x, p.y); g.scale(pulse, pulse);
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = .5; g.drawImage(ESPR.glow, -24, -24, 48, 48); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.fillStyle = c; g.beginPath(); g.roundRect ? g.roundRect(-12, -12, 24, 24, 7) : g.rect(-12, -12, 24, 24); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#fff'; g.font = '800 15px Pretendard Variable, Pretendard, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(l, 0, 1); g.restore();
  }
  for(const e of G.en) if(!e.ground) drawEnemy(e);
  drawDecor(true);
  for(const s of G.seps){ g.save(); g.translate(s.x, s.y); g.rotate(s.rot); g.fillStyle = '#F7F1EA'; g.fillRect(-6, -16, 12, 32); g.fillStyle = '#E0352B'; g.fillRect(-6, -16, 12, 6); g.restore(); if(Math.random() < .7) G.fx.push({k:'spark', x:s.x, y:s.y, vx:rnd(-30, 30), vy:rnd(20, 80), life:.3, max:.3, s:3, col:'#FFC83C'}); }
  if(G.boss && (G.boss.on || G.phase === 'clear' && G.clearT > 3.2)) drawBoss(G.boss);
  // 플레이어 탄
  g.save(); g.globalCompositeOperation = 'lighter';
  for(const b of G.pb){
    if(b.k === 'g'){ g.fillStyle = b.dr ? '#B8FFC4' : b.frag ? '#FFE07A' : '#FFF6C8'; g.fillRect(b.x - 2, b.y - 9, 4, 18); g.globalAlpha = .35; g.fillStyle = '#FFC83C'; g.fillRect(b.x - 4, b.y - 11, 8, 22); g.globalAlpha = 1; }
    else if(b.k === 'pc'){ const gr = g.createLinearGradient(0, b.y - 30, 0, b.y + 30); gr.addColorStop(0, '#fff'); gr.addColorStop(1, 'rgba(79,184,255,0)'); g.fillStyle = gr; g.fillRect(b.x - b.r * .6, b.y - 26, b.r * 1.2, 56); }
    else if(b.k === 'np'){ g.drawImage(ESPR.glow, b.x - 12, b.y - 12, 24, 24); }
    else { g.save(); g.translate(b.x, b.y); g.rotate((b.ang !== undefined ? b.ang : -Math.PI / 2) + Math.PI / 2); g.globalCompositeOperation = 'source-over'; g.fillStyle = b.k === 'cl' ? '#FFC83C' : '#F4F6FA'; g.fillRect(-2.5, -8, 5, 14); g.fillStyle = '#E0352B'; g.fillRect(-2.5, -8, 5, 4); g.globalCompositeOperation = 'lighter'; g.fillStyle = '#FF9A3C'; g.beginPath(); g.moveTo(-2.5, 6); g.lineTo(0, 14 + Math.random() * 5); g.lineTo(2.5, 6); g.fill(); g.restore(); }
  }
  for(const bo of G.bolts){ g.strokeStyle = `rgba(160,240,255,${bo.life / bo.max})`; g.lineWidth = 3; g.beginPath(); for(let k = 0; k < bo.pts.length - 1; k++){ const [ax, ay] = bo.pts[k], [bx, by] = bo.pts[k + 1]; g.moveTo(ax, ay); for(let j = 1; j <= 5; j++){ g.lineTo(lerp(ax, bx, j / 5) + (j < 5 ? rnd(-9, 9) : 0), lerp(ay, by, j / 5) + (j < 5 ? rnd(-9, 9) : 0)); } } g.stroke(); g.lineWidth = 1.2; g.strokeStyle = '#fff'; g.stroke(); }
  g.restore();
  // 플레이어
  const P = G.P;
  if(G.phase !== 'dead'){
    if(G.overT > 0){ g.save(); g.globalCompositeOperation = 'lighter'; const w = 64, gr = g.createLinearGradient(P.x - w / 2, 0, P.x + w / 2, 0); gr.addColorStop(0, 'rgba(194,107,255,0)'); gr.addColorStop(.3, 'rgba(194,107,255,.55)'); gr.addColorStop(.5, 'rgba(255,255,255,.95)'); gr.addColorStop(.7, 'rgba(194,107,255,.55)'); gr.addColorStop(1, 'rgba(194,107,255,0)'); g.fillStyle = gr; g.fillRect(P.x - w / 2, 0, w, P.y - 20); g.globalAlpha = .6; g.drawImage(ESPR.glow, P.x - 60, P.y - 60, 120, 120); g.restore(); }
    const blink = P.inv > 0 && G.intro <= 0 && Math.floor(t * 20) % 2 === 0;
    drawRocketAt(P.x, P.y, G.F.id, G.S.id, P.tilt, P.flame, t, blink ? .35 : 1);
    if(P.dashT > 0){ g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .5; g.drawImage(ESPR.glow, P.x - 40, P.y - 40, 80, 80); g.restore(); }
    // 판정점(작은 흰 점)
    g.fillStyle = '#fff'; g.strokeStyle = G.F.col; g.lineWidth = 2; g.beginPath(); g.arc(P.x, P.y, P.r, 0, TAU); g.fill(); g.stroke();
    for(const d of P.drones){ if(!d.alive || d.x === undefined) continue; g.fillStyle = '#7CE08A'; g.beginPath(); g.arc(d.x, d.y, 7, 0, TAU); g.fill(); g.strokeStyle = '#2E8A44'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(d.x, d.y - 1, 2.5, 0, TAU); g.fill(); }
  }
  // 보스 광선
  for(const bm of G.beams){
    const ex = bm.x + Math.cos(bm.a) * bm.len, ey = bm.y + Math.sin(bm.a) * bm.len;
    if(bm.t < bm.warn){ g.strokeStyle = `rgba(255,80,90,${.3 + .5 * bm.t / bm.warn})`; g.lineWidth = 2; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(bm.x, bm.y); g.lineTo(ex, ey); g.stroke(); g.setLineDash([]); }
    else { g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,90,60,.5)'; g.lineWidth = bm.w * 1.8; g.beginPath(); g.moveTo(bm.x, bm.y); g.lineTo(ex, ey); g.stroke(); g.strokeStyle = 'rgba(255,240,220,.95)'; g.lineWidth = bm.w * .6; g.stroke(); g.restore(); }
  }
  // 적 탄
  for(const b of G.eb){ const s = ESPR.eb[b.col] || ESPR.eb.r, d = b.r * 3.2; g.drawImage(s, b.x - d / 2, b.y - d / 2, d, d); }
  // 효과
  g.save();
  for(const f of G.fx){
    const k = f.life / f.max;
    if(f.k === 'spark'){ g.globalCompositeOperation = 'lighter'; g.globalAlpha = k; g.fillStyle = f.col; g.fillRect(f.x - f.s / 2, f.y - f.s / 2, f.s, f.s); }
    else if(f.k === 'smoke'){ g.globalCompositeOperation = 'source-over'; g.globalAlpha = k * .45; const s = f.s * (2 - k); if(f.col !== '#fff' && f.col !== '#CFE9FF'){ g.globalAlpha = k * .55; g.filter = 'none'; } g.drawImage(ESPR.smoke, f.x - s, f.y - s, s * 2, s * 2); }
    else if(f.k === 'flash'){ g.globalCompositeOperation = 'lighter'; g.globalAlpha = k; g.drawImage(ESPR.glow, f.x - f.s, f.y - f.s, f.s * 2, f.s * 2); }
    else if(f.k === 'ring'){ g.globalCompositeOperation = 'lighter'; g.globalAlpha = k; g.strokeStyle = f.col; g.lineWidth = (f.w || 4) * k; g.beginPath(); g.arc(f.x, f.y, lerp(f.R, f.r, k), 0, TAU); g.stroke(); }
    else if(f.k === 'text'){ g.globalCompositeOperation = 'source-over'; g.globalAlpha = Math.min(1, k * 2); g.font = '800 15px Pretendard Variable, Pretendard, sans-serif'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.45)'; g.strokeText(f.t, f.x, f.y); g.fillStyle = f.col; g.fillText(f.t, f.x, f.y); }
  }
  g.restore();
  if(G.flashW > 0){ g.fillStyle = `rgba(255,250,230,${G.flashW * 1.2})`; g.fillRect(x0, 0, x1 - x0, FH); }
  g.restore(); edgeShade();
  $('flashv').style.opacity = G.flashT > 0 ? G.flashT * 2 : (G.P.armor === 1 && G.phase !== 'dead' ? .35 + Math.sin(t * 6) * .15 : 0);
}
function edgeShade(){
  if(OX < 2) return; const g = ctx; g.setTransform(DPR, 0, 0, DPR, 0, 0);
  g.fillStyle = 'rgba(8,14,32,.55)'; g.fillRect(0, 0, OX, H); g.fillRect(W - OX, 0, OX, H);
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(OX - 1, 0, 1, H); g.fillRect(W - OX, 0, 1, H);
}
function menuScene(t){
  const x = FW / 2 + Math.sin(t * .7) * 50, y = FH * .36 + Math.sin(t * 1.3) * 10;
  drawRocketAt(x, y, save.fuel, save.size, Math.cos(t * .7) * .4, 1 + Math.sin(t * 3) * .2, t);
}

/* ── HUD ── */
function hud(on){ $('hud').hidden = !on; $('dock').hidden = !on; document.documentElement.classList.toggle('nr-hide', on); if(!on){ $('bossBar').hidden = true; $('warn').classList.remove('on'); } }
const hudC = {};
function setT(id, v){ if(hudC[id] !== v){ hudC[id] = v; $(id).textContent = v; } }
function buildHud(){
  $('hStage').textContent = G.mode === 'endless' ? '무한 궤도' : `${G.D.sub} · ${G.D.name}`;
  $('misIcons').innerHTML = G.P.slots.map(s => `<div data-id="${s.id}">${misSvg(s.id)}<i></i><b></b><em></em></div>`).join('');
  for(const k in hudC) delete hudC[k];
}
function updateHud(){
  const P = G.P;
  setT('hAlt', altText());
  setT('hScore', fmt(G.score)); setT('hParts', fmt(G.parts));
  setT('hCombo', G.combo >= 5 ? `연쇄 ${G.combo}` : ''); $('hCombo').className = 'combo' + (G.combo >= 50 ? ' big' : '');
  const pips = Array.from({length:P.maxArmor}, (_, i) => `<i class="${i < P.armor ? 'on' + (P.armor <= 1 ? ' low' : '') : ''}"></i>`).join('');
  if(hudC.pips !== pips){ hudC.pips = pips; $('hArmor').innerHTML = pips; }
  if(G.boss && G.boss.on) $('bossFill').style.width = (G.boss.hp / G.boss.max * 100) + '%';
  $('warn').classList.toggle('on', G.phase === 'warn');
  // 스킬
  const b = $('skBoost');
  if(G.F.id === 'solid'){ b.style.setProperty('--p', P.fuel >= P.cap ? 100 : (P.sepT / 7 * 100)); setT('skBoostT', `단 ${P.fuel}`); b.classList.toggle('off', P.fuel < 1); b.querySelector('b').textContent = '단 분리'; }
  else { b.style.setProperty('--p', P.fuel / P.cap * 100); setT('skBoostT', P.overheat ? '과열' : G.F.heat ? `열 ${Math.round(P.heat)}` : `${Math.round(P.fuel / P.cap * 100)}%`); b.classList.toggle('hot', P.overheat || P.heat > 70); b.classList.toggle('off', P.overheat || P.fuel <= 0); b.querySelector('b').textContent = G.F.id === 'hybrid' ? '점화' : '부스트'; }
  setT('skBombT', String(G.bombs)); $('skBomb').style.setProperty('--p', G.bombs > 0 ? 100 : 0); $('skBomb').classList.toggle('off', G.bombs <= 0);
  const o = $('skOver'); o.style.setProperty('--p', G.overT > 0 ? G.overT / 5 * 100 : G.over); setT('skOverT', G.overT > 0 ? G.overT.toFixed(1) : Math.floor(G.over) + '%'); o.classList.toggle('ready', G.over >= 100 && G.overT <= 0);
  const icons = $('misIcons').children;
  P.slots.forEach((s, i) => { const el = icons[i]; if(!el) return; const lv = misLv(s.id);
    if(s.id === 'orbit'){ const alive = P.drones.filter(d => d.alive).length; el.children[1].style.height = (1 - alive / Math.max(1, P.drones.length)) * 100 + '%'; el.children[3].textContent = alive + '/' + P.drones.length; }
    else { el.children[1].style.height = clamp(s.cd / (s.max || 1), 0, 1) * 100 + '%'; el.children[3].textContent = s.cd > .05 ? s.cd.toFixed(1) : ''; }
    el.children[2].textContent = 'Lv' + lv; });
}

/* ── 알림·업적 ── */
let toastQ = [], toastBusy = false;
function toast(t, big){ toastQ.push([t, big]); if(!toastBusy) nextToast(); }
function nextToast(){ const it = toastQ.shift(); if(!it){ toastBusy = false; return; } toastBusy = true; const el = $('toast'); el.textContent = it[0]; el.className = 'toast glass on' + (it[1] ? ' big' : ''); setTimeout(() => { el.classList.remove('on'); setTimeout(nextToast, 260); }, it[1] ? 1500 : 1700); }
function ach(id){ if(save.ach[id]) return; const a = ACH.find(x => x.id === id); if(!a) return; save.ach[id] = Date.now(); persist(); toast('업적 · ' + a.name); Snd.sfx('power'); }
function vib(ms){ if(save.set.vib && navigator.vibrate) try{ navigator.vibrate(ms); }catch(e){} }
function checkOwnAch(){
  if(MISSILES.every(m => save.mis[m.id])) ach('misAll');
  if(MISSILES.some(m => (save.mis[m.id] || 0) >= 5)) ach('misMax');
  if(UPGRADES.every(u => upLv(u.id) >= 1)) ach('upAll');
  if(UPGRADES.some(u => upLv(u.id) >= 5)) ach('up5');
}

/* ── 화면 ── */
function showScreen(id){
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id));
  if(id === 'scrTitle') renderTitle(); if(id === 'scrMap') renderMap(); if(id === 'scrHangar') renderHangar(); if(id === 'scrRecords') renderRecords(); if(id === 'scrRank') renderRank(); if(id === 'scrSettings') renderSettings();
  if(id !== 'scrHangar') hangarAnim = false;
}
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { Snd.init(); Snd.sfx('ui'); if(state === 'end' || state === 'pause'){ state = 'title'; G = null; hud(false); } showScreen(b.dataset.go); }));
function renderTitle(){ $('tParts').textContent = fmt(save.parts); $('tStage').textContent = cleared() + '/' + STAGES.length; }
$('playBtn').onclick = () => { Snd.init(); Snd.sfx('ui'); showScreen('scrMap'); };
const ALT_LABEL = ['0 ~ 12km', '12 ~ 50km', '50 ~ 100km', '100 ~ 420km', '38만 km', '4.2광년'];
function renderMap(){
  $('mapRocket').textContent = `${fuelOf(save.fuel).short} · ${sizeOf(save.size).name}`;
  const open = i => i === 0 || (save.stages[i - 1] || {}).clear;
  const eo = cleared() >= 2;
  let h = `<button class="node endless${eo ? '' : ' lock'}" data-i="e"><div class="alt">깊은 우주</div><span class="dot"></span><div class="card"><div class="art endless-art"></div><div class="tx"><b>무한 궤도 <small>이번 주 랭킹</small></b><span>${eo ? '끝없이 몰려오는 적과 보스. 버틸수록 강해져요.' : '2구역을 지나면 열려요'}</span>${save.endless.best ? `<span class="best">최고 ${fmt(save.endless.best)}점 · ${fmtT(save.endless.time)}</span>` : ''}</div></div></button>`;
  for(let i = STAGES.length - 1; i >= 0; i--){ const D = STAGES[i], r = save.stages[i] || {}, o = open(i), cur = o && !r.clear;
    h += `<button class="node${o ? '' : ' lock'}${r.clear ? ' done' : ''}${cur ? ' cur' : ''}" data-i="${i}"><div class="alt">${ALT_LABEL[i]}</div><span class="dot"></span><div class="card"><img class="art" src="${stageArt(i)}" alt="">${o ? '' : '<i class="lk"></i>'}<div class="tx"><b>${D.sub} · ${esc(D.name)}${r.clear ? ' <small class="ok">돌파</small>' : cur ? ' <small>다음 목표</small>' : ''}</b><span>${o ? esc(D.story) : '앞 구역을 지나면 열려요'}</span>${r.best ? `<span class="best">최고 ${fmt(r.best)}점${r.clear ? ' · ' + r.clear + '번 돌파' : ''}</span>` : ''}</div></div></button>`; }
  h += '<div class="ground"><span>발사대 · 해발 0m</span></div>';
  const L = $('stageList'); L.innerHTML = h;
  L.querySelectorAll('.node').forEach(b => b.onclick = () => { if(b.classList.contains('lock')){ Snd.sfx('deny'); toast(b.dataset.i === 'e' ? '2구역을 지나면 열려요' : '앞 구역을 먼저 지나요'); return; } start(b.dataset.i === 'e' ? 'endless' : 'stage', +b.dataset.i || 0); });
  const cur = L.querySelector('.node.cur') || L.querySelector('.node:not(.lock):not(.endless)');
  requestAnimationFrame(() => { if(cur) L.scrollTop = cur.offsetTop - L.clientHeight / 2 + cur.offsetHeight / 2; });
}
let lastMode = 'stage', lastSi = 0;
function start(mode, si){
  Snd.init(); lastMode = mode; lastSi = si;
  newRun(mode, si); if(mode === 'endless'){ G.nextBoss = 95; G.waves = buildWaves(0, endlessStage(), 4242, 2.5, 92); }
  state = 'play'; showScreen(null); hud(true); buildHud();
  Snd.musicPlay(mode === 'endless' ? 0 : si, false); Snd.setMusic(save.set.music); Snd.setSfx(save.set.sfx);
  if(!save.seen.how){ save.seen.how = 1; persist(); setTimeout(() => toast(IS_TOUCH ? '화면을 대고 끌면 기체가 따라와요. 무거운 기체는 미리 움직여요!' : '방향키로 움직여요. 관성이 있어요! Shift 부스트, X 폭탄, C 과연소'), 1200); }
  else toast(mode === 'endless' ? '무한 궤도' : `${G.D.sub} · ${G.D.name}`, true);
}
function pause(){ if(state !== 'play') return; state = 'pause'; Snd.boost(0); Snd.musicStop(); $('pauseInfo').textContent = `${G.mode === 'endless' ? '무한 궤도' : G.D.name} · ${fmt(G.score)}점 · 부품 ${fmt(G.parts)}`; if(window.PauseKit) $('pauseGoals').innerHTML = PauseKit.goals(ACH, save.ach); showScreen('scrPause'); }
function resume(){ if(state !== 'pause') return; state = 'play'; showScreen(null); Snd.musicPlay(G.phase === 'boss' && G.boss ? G.boss.i : (G.mode === 'endless' ? G.eLevel : G.si), G.phase === 'boss'); last = performance.now(); }
$('pauseBtn').onclick = pause; $('resumeBtn').onclick = resume;
$('retryBtn').onclick = () => { if(G){ save.parts += Math.floor(G.parts / 2); persist(); } start(lastMode, lastSi); };
$('quitBtn').onclick = () => { if(G){ save.parts += Math.floor(G.parts / 2); persist(); } state = 'title'; G = null; hud(false); showScreen('scrMap'); };
$('pMusic').onclick = () => { save.set.music = !save.set.music; Snd.setMusic(save.set.music); persist(); toast(save.set.music ? '음악 켬' : '음악 끔'); };
$('pSfx').onclick = () => { save.set.sfx = !save.set.sfx; Snd.setSfx(save.set.sfx); persist(); toast(save.set.sfx ? '효과음 켬' : '효과음 끔'); };
$('nextBtn').onclick = () => start('stage', lastSi + 1);
$('againBtn').onclick = () => start(lastMode, lastSi);
$('endHangar').onclick = () => { state = 'title'; G = null; hangarBack = 'scrMap'; showScreen('scrHangar'); };
document.addEventListener('visibilitychange', () => { if(document.hidden && state === 'play') pause(); });

/* ── 격납고 ── */
let hgTab = 'ship', selSlot = 0, hangarAnim = false, hangarBack = 'scrTitle';
$('hangarBack').onclick = () => { showScreen(hangarBack); hangarBack = 'scrTitle'; };
$('hgGo').onclick = () => { showScreen('scrMap'); };
$('hgTabs').querySelectorAll('button').forEach(b => b.onclick = () => { hgTab = b.dataset.t; Snd.sfx('ui'); renderHangar(); });
function costTag(n){ return `<span class="cost"><i class="ic g"></i>${fmt(n)}</span>`; }
function spend(n){ if(save.parts < n){ Snd.sfx('deny'); toast(`부품이 ${fmt(n - save.parts)}개 모자라요`); return false; } save.parts -= n; Snd.sfx('buy'); return true; }
function shipStats(fid, sid){
  const F = fuelOf(fid), S = sizeOf(sid), acc = S.acc * F.acc * (1 + .08 * upLv('nozzle')), vmax = S.vmax * F.vmax;
  const armor = S.armor + (upLv('armor') >= 1) + (upLv('armor') >= 3) + (upLv('armor') >= 5);
  return [['가속', acc / 3300, Math.round(acc / 10)], ['최고 속도', vmax / 420, Math.round(vmax)], ['부스트', fid === 'solid' ? .55 : (F.cap * F.boostV) / 230, fid === 'solid' ? '단' : Math.round(F.cap * (1 + .15 * upLv('tank')))], ['열 관리', F.heat ? 1 - F.heat / 60 : 1, F.heat ? Math.round(100 - F.heat) : '무'], ['장갑', armor / 9, armor], ['미사일 칸', S.slots / 3, S.slots]];
}
function renderHangar(){
  $('hgParts').textContent = fmt(save.parts);
  $('hgTabs').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.t === hgTab));
  $('hgShip').hidden = hgTab !== 'ship'; $('hgMis').hidden = hgTab !== 'mis'; $('hgEng').hidden = hgTab !== 'eng';
  const F = fuelOf(save.fuel), S = sizeOf(save.size);
  $('pvName').textContent = `${F.name} · ${S.name}`; $('pvDesc').textContent = F.desc + ' ' + S.desc;
  $('pvStats').innerHTML = shipStats(F.id, S.id).map(([n, p, v]) => `<div class="stat-r"><span>${n}</span><div class="bar"><i style="width:${clamp(p, .05, 1) * 100}%"></i></div><em>${v}</em></div>`).join('');
  $('fuelPick').innerHTML = FUELS.map(f => { const own = save.own.fuel[f.id], need = f.unlock.need || 0, ok = cleared() >= need;
    return `<button class="opt${save.fuel === f.id ? ' on' : ''}${own ? '' : ' lock'}" data-f="${f.id}" style="--c:${f.col}"><b><i></i>${f.short}</b><span>${f.tag}</span>${own ? '' : ok ? costTag(f.unlock.cost) : `<span class="cost">${need}구역 돌파 후</span>`}</button>`; }).join('');
  $('sizePick').innerHTML = SIZES.map(s => { const own = save.own.size[s.id];
    return `<button class="opt${save.size === s.id ? ' on' : ''}${own ? '' : ' lock'}" data-s="${s.id}" style="--c:#7C89A8"><b>${s.name}</b><span>장갑 ${s.armor} · 칸 ${s.slots}</span>${own ? '' : costTag(s.unlock.cost)}</button>`; }).join('');
  $('fuelPick').querySelectorAll('.opt').forEach(b => b.onclick = () => { const f = fuelOf(b.dataset.f);
    if(!save.own.fuel[f.id]){ if(cleared() < (f.unlock.need || 0)){ Snd.sfx('deny'); toast(`${f.unlock.need}구역을 지나면 살 수 있어요`); return; } if(!spend(f.unlock.cost)) return; save.own.fuel[f.id] = 1; toast(`${f.name}를 들였어요`); }
    else Snd.sfx('ui'); save.fuel = f.id; persist(); renderHangar(); });
  $('sizePick').querySelectorAll('.opt').forEach(b => b.onclick = () => { const s = sizeOf(b.dataset.s);
    if(!save.own.size[s.id]){ if(!spend(s.unlock.cost)) return; save.own.size[s.id] = 1; toast(`${s.name} 기체를 들였어요`); } else Snd.sfx('ui');
    save.size = s.id; persist(); renderHangar(); });
  // 미사일
  $('slotHint').textContent = `· ${S.name}은 ${S.slots}칸`;
  selSlot = Math.min(selSlot, S.slots - 1);
  $('slotRow').innerHTML = [0, 1, 2].map(i => { const id = save.slots[i], lock = i >= S.slots; const m = id && misOf(id);
    return `<button class="slot${i === selSlot && !lock ? ' sel' : ''}${lock ? ' lock' : ''}" data-i="${i}">${m ? misSvg(id) : ''}<span>${lock ? '대형·중형 전용' : m ? m.name : '빈 칸'}</span></button>`; }).join('');
  $('slotRow').querySelectorAll('.slot').forEach(b => b.onclick = () => { const i = +b.dataset.i; if(i >= S.slots){ Snd.sfx('deny'); return; } selSlot = i; Snd.sfx('ui'); renderHangar(); });
  $('misList').innerHTML = MISSILES.map(m => { const lv = save.mis[m.id] || 0, inSlot = save.slots.slice(0, S.slots).indexOf(m.id);
    let act = '';
    if(!lv) act = `<button class="buy" data-buy="${m.id}">${costTag(m.cost)}</button>`;
    else act = `${lv < 5 ? `<button class="buy g" data-up="${m.id}">강화 ${costTag(MIS_UP[lv])}</button>` : ''}<button class="buy${inSlot >= 0 ? ' g' : ''}" data-eq="${m.id}">${inSlot >= 0 ? (inSlot + 1) + '번 칸' : '장착'}</button>`;
    return `<div class="mrow"><div class="mi">${misSvg(m.id)}</div><div class="tx"><b>${m.name}${lv ? `<small>Lv${lv}</small>` : ''}</b><span>${m.desc} ${lv ? m.lvTxt(lv) : ''}</span>${lv ? `<div class="lv">${[1, 2, 3, 4, 5].map(k => `<i class="${k <= lv ? 'on' : ''}"></i>`).join('')}</div>` : ''}</div><div style="display:grid;gap:6px">${act}</div></div>`; }).join('');
  $('misList').querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { const m = misOf(b.dataset.buy); if(!spend(m.cost)) return; save.mis[m.id] = 1; if(!save.slots[selSlot]) save.slots[selSlot] = m.id; toast(`${m.name}을 들였어요`); persist(); checkOwnAch(); renderHangar(); });
  $('misList').querySelectorAll('[data-up]').forEach(b => b.onclick = () => { const id = b.dataset.up, lv = save.mis[id]; if(!spend(MIS_UP[lv])) return; save.mis[id] = lv + 1; persist(); checkOwnAch(); renderHangar(); });
  $('misList').querySelectorAll('[data-eq]').forEach(b => b.onclick = () => { const id = b.dataset.eq; const at = save.slots.indexOf(id); if(at >= 0 && at < S.slots && at !== selSlot){ save.slots[at] = save.slots[selSlot] || null; } save.slots[selSlot] = id;
    if(save.slots.slice(0, S.slots).filter(Boolean).length === 0) save.slots[0] = id; Snd.sfx('ui'); persist(); renderHangar(); });
  // 엔진
  $('upList').innerHTML = UPGRADES.map(u => { const lv = upLv(u.id); return `<div class="mrow"><div class="mi">${u.ic}</div><div class="tx"><b>${u.name}<small>Lv${lv}</small></b><span>${u.desc}</span><div class="lv">${[1, 2, 3, 4, 5].map(k => `<i class="${k <= lv ? 'on' : ''}"></i>`).join('')}</div></div>${lv < u.max ? `<button class="buy" data-u="${u.id}">${costTag(UP_COST[lv])}</button>` : '<button class="buy" disabled>최대</button>'}</div>`; }).join('');
  $('upList').querySelectorAll('[data-u]').forEach(b => b.onclick = () => { const id = b.dataset.u, lv = upLv(id); if(!spend(UP_COST[lv])) return; save.up[id] = lv + 1; persist(); checkOwnAch(); renderHangar(); });
  if(!hangarAnim){ hangarAnim = true; requestAnimationFrame(pvLoop); }
}
function pvLoop(now){
  if(!hangarAnim) return; const c = $('pv'), g = c.getContext('2d'), t = now / 1000;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
  pvCtx(g, () => { g.translate(c.width / 2, c.height * .36); g.scale(1.7, 1.7); drawRocketAt(0, 0, save.fuel, save.size, Math.sin(t * 1.2) * .3, 1 + Math.sin(t * 4) * .3, t); });
  requestAnimationFrame(pvLoop);
}
function pvCtx(g, f){ const keep = ctx; ctx = g; try{ g.save(); f(); g.restore(); } finally { ctx = keep; } }

/* ── 기록·설정·랭킹 ── */
function renderRecords(){
  const s = save.stats;
  $('recStats').innerHTML = [['비행', fmt(s.plays) + '번'], ['격추', fmt(s.kills)], ['스치기', fmt(s.graze)], ['보스', fmt(s.bosses)], ['돌파 구역', cleared() + '/6'], ['최고 연쇄', fmt(s.maxCombo)], ['무한 궤도', fmt(save.endless.best)], ['비행 시간', fmtT(s.time)]].map(([n, v]) => `<div><b>${v}</b><span>${n}</span></div>`).join('');
  const got = ACH.filter(a => save.ach[a.id]).length; $('achCount').textContent = `${got}/${ACH.length}`;
  const ic = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l4 4 10-10"/></svg>';
  $('achList').innerHTML = ACH.map(a => `<div class="ach${save.ach[a.id] ? ' done' : ''}"><div class="m">${ic}</div><div><b>${esc(a.name)}</b><span>${esc(a.desc)}</span></div></div>`).join('');
}
function renderSettings(){
  $('setMusic').checked = save.set.music; $('setSfx').checked = save.set.sfx; $('setVib').checked = save.set.vib; $('setShake').checked = save.set.shake; $('setSens').value = save.set.sens; $('sensV').textContent = (+save.set.sens).toFixed(1);
}
$('setMusic').onchange = e => { save.set.music = e.target.checked; Snd.setMusic(save.set.music); persist(); };
$('setSfx').onchange = e => { save.set.sfx = e.target.checked; Snd.setSfx(save.set.sfx); persist(); };
$('setVib').onchange = e => { save.set.vib = e.target.checked; persist(); };
$('setShake').onchange = e => { save.set.shake = e.target.checked; persist(); };
$('setSens').oninput = e => { save.set.sens = +e.target.value; $('sensV').textContent = save.set.sens.toFixed(1); persist(); };
$('qualityBtn').onclick = () => { if(window.AutoQ){ AutoQ.reset('ignition'); resize(); } toast('화질을 처음으로 되돌렸어요'); };
$('resetBtn').onclick = () => { if(!confirm('점화 궤도의 기록·부품·업적을 모두 지울까요?')) return; save = freshSave(); persist(); toast('기록을 지웠어요'); renderSettings(); };
function renderRank(){
  const wk = GameRank.weekKey();
  const fmtR = r => { const d = r.detail || {}; return {score:fmt(r.score), sub:d.t ? `${fmtT(d.t)} · 궤도 ${d.lv || 1}단계` : d.c ? `돌파 ${d.c}구역` : d.f ? `${fuelOf(d.f).short} · ${sizeOf(d.s).short}` : ''}; };
  GameRank.renderBoard($('rankBoard'), {boards:[{id:'week:' + wk, label:'이번 주 무한 궤도'}, {id:'endless', label:'무한 궤도 최고'}, {id:'total', label:'구역 합계'}].concat(STAGES.map((D, i) => ({id:'stage:' + i, label:D.name}))), fmt:fmtR});
}

/* ── 돌리기 ── */
let last = performance.now();
function loop(now){
  const raw = now - last; last = now; const dt = Math.min(.05, raw / 1000);
  if(state === 'play' && G){
    const steps = G.speed || 1;
    for(let i = 0; i < steps && state === 'play'; i++){ if(G.bot && G.botTick) G.botTick(G); update(dt); }
    if(state === 'play') updateHud();
    if(window.AutoQ) AutoQ.frame('ignition', raw, () => resize());
  }
  render(now);
  requestAnimationFrame(loop);
}
if(window.GameRank) GameRank.init('ignition').then(r => { if(!r) return; showScreen('scrRank'); if(r.error) toast(r.error); else toast(`랭킹에 올렸어요${r.rank ? ' · ' + r.rank + '위' : ''}`); });
renderTitle(); requestAnimationFrame(loop);

// 점검용 훅
window.__io = {get G(){ return G; }, get save(){ return save; }, set save(v){ save = v; }, start, finish, persist, freshSave, bomb, overburn, nearestEnemy, startBoss, spend, get state(){ return state; }, showScreen, ach, aimAt};
