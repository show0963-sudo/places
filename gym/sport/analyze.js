/* 운동방 종목 자세 분석 (골프·테니스·배드민턴·탁구·클라이밍·수영 드릴·러닝·복싱·야구)
   - 앞·뒤 카메라로 관절을 찾고(MediaPipe Pose Landmarker, 브라우저 안에서만), 휘두르는 순간을 스스로 잡아 짧은 클립으로 남겨요.
   - 클립은 슬로모션으로 다시 보며 뼈대·손 궤적·핵심 순간(탑, 타점 등)을 겹쳐 보여 주고, 기준 클립과 나란히 전후를 비교해요.
   - 영상은 이 기기 메모리에만 잠깐 있고 저장·전송하지 않아요. 기준 클립은 관절 좌표와 작은 사진 한 장만 이 기기에 저장해요.
   쓰는 법: openAnalyze({sport, drill, hand:'R'|'L', onSave(result), onClose()}) */

const MP_VER = '1.3.0';
const MP = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VER}`;
const MODEL = new URL('../coach/pose/pose_landmarker_lite.task', import.meta.url).href;
const D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const BASE_KEY = 'gym.sportBase', VOICE_KEY = 'gym.camVoice', OK_KEY = 'gym.sportCamOk';

let lmP = null;
function landmarker(){
  return lmP || (lmP = (async () => {
    const { FilesetResolver, PoseLandmarker } = await import(/* @vite-ignore */ MP + '/vision_bundle.mjs');
    const fs = await FilesetResolver.forVisionTasks(MP + '/wasm');
    const opt = d => ({ baseOptions:{ modelAssetPath:MODEL, delegate:d }, runningMode:'VIDEO', numPoses:1, minPoseDetectionConfidence:.5, minPosePresenceConfidence:.5, minTrackingConfidence:.5 });
    try { return await PoseLandmarker.createFromOptions(fs, opt('GPU')); }
    catch(e){ return await PoseLandmarker.createFromOptions(fs, opt('CPU')); }
  })().catch(e => { lmP = null; throw e; }));
}

/* ---------- 프레임: 꼭 필요한 13개 관절만 작게 담아요 ----------
   MediaPipe 번호 0 코, 11·12 어깨, 13·14 팔꿈치, 15·16 손목, 23·24 엉덩이, 25·26 무릎, 27·28 발목 (홀수=몸의 왼쪽) */
export const KP = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
const IX = {}; KP.forEach((k, i) => IX[k] = i);
export function makeFrame(t, l, w){ // l·w: MediaPipe 33개 배열
  const L = new Float32Array(KP.length * 3), Wd = new Float32Array(KP.length * 3);
  KP.forEach((k, i) => { const a = l[k], b = w[k]; L[i*3] = a.x; L[i*3+1] = a.y; L[i*3+2] = a.visibility ?? 1; Wd[i*3] = b.x; Wd[i*3+1] = b.y; Wd[i*3+2] = b.z; });
  return { t, L, W:Wd, img:null };
}
const lx = (f, k) => f.L[IX[k]*3], ly = (f, k) => f.L[IX[k]*3+1], lv = (f, k) => f.L[IX[k]*3+2];
const wp = (f, k) => { const i = IX[k]*3; return [f.W[i], f.W[i+1], f.W[i+2]]; };
const vsub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const vlen = a => Math.hypot(a[0], a[1], a[2]) || 1e-6;
const vdot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const ang3 = (a, b, c) => { const u = vsub(a, b), v = vsub(c, b); return Math.acos(clamp(vdot(u, v) / (vlen(u) * vlen(v)), -1, 1)) / D2R; };
const vmid = (a, b) => [(a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2];
// 몸 쪽 관절 번호: s=0 왼쪽(홀수), s=1 오른쪽
const SIDE = [{ sh:11, el:13, wr:15, hip:23, kn:25, an:27 }, { sh:12, el:14, wr:16, hip:24, kn:26, an:28 }];
const elbowA = (f, s) => ang3(wp(f, SIDE[s].sh), wp(f, SIDE[s].el), wp(f, SIDE[s].wr));
const kneeA = (f, s) => ang3(wp(f, SIDE[s].hip), wp(f, SIDE[s].kn), wp(f, SIDE[s].an));
const tilt = f => { const t = vsub(vmid(wp(f, 11), wp(f, 12)), vmid(wp(f, 23), wp(f, 24))); return Math.acos(clamp(-t[1] / vlen(t), -1, 1)) / D2R; }; // 몸통이 세로에서 기운 각
const shYaw = f => { const d = vsub(wp(f, 11), wp(f, 12)); return Math.atan2(d[2], d[0]) / D2R; };   // 어깨선이 수평으로 돈 각(위에서 본)
const shRoll = f => Math.atan2(ly(f, 11) - ly(f, 12), lx(f, 11) - lx(f, 12)) / D2R;                 // 화면에서 어깨선 기울기
const hipMid2 = f => [(lx(f, 23) + lx(f, 24)) / 2, (ly(f, 23) + ly(f, 24)) / 2];
const shMid2 = f => [(lx(f, 11) + lx(f, 12)) / 2, (ly(f, 11) + ly(f, 12)) / 2];
const torso2 = f => { const a = hipMid2(f), b = shMid2(f); return Math.hypot(a[0]-b[0], a[1]-b[1]) || .2; };
const shW2 = f => Math.max(Math.abs(lx(f, 11) - lx(f, 12)), .35 * torso2(f));
const legLen2 = f => { const s = lv(f, 23) + lv(f, 27) >= lv(f, 24) + lv(f, 28) ? 0 : 1; return Math.hypot(lx(f, SIDE[s].hip) - lx(f, SIDE[s].an), ly(f, SIDE[s].hip) - ly(f, SIDE[s].an)) || .3; };
const angDiff = (a, b) => { let d = a - b; while(d > 180) d -= 360; while(d < -180) d += 360; return d; };
const wrap = a => { while(a > 90) a -= 180; while(a < -90) a += 180; return a; }; // 어깨선은 방향이 없어서 180도 단위로 접어요
const pct = (arr, p) => { if(!arr.length) return 0; const s = [...arr].sort((a, b) => a - b); return s[clamp(Math.round((s.length - 1) * p), 0, s.length - 1)]; };
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;

/* 손 속도(m/s): 세상 좌표(골반 기준, 미터)로 계산하고 5칸 평균으로 흔들림을 줄여요 */
export function speeds(F, k){
  const raw = F.map((f, i) => { if(!i) return 0; const dt = Math.max(.008, f.t - F[i-1].t); return vlen(vsub(wp(f, k), wp(F[i-1], k))) / dt; });
  return raw.map((_, i) => { let s = 0, n = 0; for(let j = Math.max(1, i - 2); j <= Math.min(raw.length - 1, i + 2); j++){ s += raw[j]; n++; } return n ? s / n : 0; });
}
const nearT = (F, t) => { let b = 0; for(let i = 0; i < F.length; i++) if(Math.abs(F[i].t - t) < Math.abs(F[b].t - t)) b = i; return b; };
const argBy = (F, a, b, fn, cmp) => { let bi = a; for(let i = a; i <= b; i++) if(cmp(fn(F[i], i), fn(F[bi], bi))) bi = i; return bi; };

/* ---------- 휘두르기 분석 (골프·라켓·야구): 클립 하나 → 값과 핵심 순간 ---------- */
export function analyzeSwing(F, drill, hand){
  const sp = { 15:speeds(F, 15), 16:speeds(F, 16) };
  const peakOf = k => sp[k].reduce((b, v, i) => v > sp[k][b] ? i : b, 0);
  const pL = peakOf(15), pR = peakOf(16);
  const rk = sp[16][pR] >= sp[15][pL] ? 16 : 15;               // 더 빨랐던 손 = 라켓·클럽 손(왼손잡이·좌우 바뀜에도 맞아요)
  const ok = rk === 16 ? 15 : 16, rs = rk === 16 ? 1 : 0, os = 1 - rs;
  const p = rk === 16 ? pR : pL, m = {}, keys = {};
  const golf = /^golf|^bat/.test(drill.k), putt = drill.axis === 'x';
  const handY = f => golf ? (ly(f, 15) + ly(f, 16)) / 2 : ly(f, rk), handX = f => golf ? (lx(f, 15) + lx(f, 16)) / 2 : lx(f, rk);
  const dt = (F[F.length-1].t - F[0].t) / Math.max(1, F.length - 1);
  const win = s => Math.max(1, Math.round(s / dt));
  if(drill.k.startsWith('golf')){
    let imp, top, addr;
    if(putt){
      const x0 = mean(F.slice(0, Math.max(2, win(.35))).map(handX));
      imp = argBy(F, Math.max(0, p - win(.25)), Math.min(F.length - 1, p + win(.25)), f => -Math.abs(handX(f) - x0), (a, b) => a > b);
      top = argBy(F, 0, Math.max(0, imp - 1), f => Math.abs(handX(f) - x0), (a, b) => a > b);
      const amp = Math.abs(handX(F[top]) - x0); addr = 0;
      for(let i = top; i >= 0; i--) if(Math.abs(handX(F[i]) - x0) < amp * .06){ addr = i; break; }
    } else {
      imp = argBy(F, Math.max(0, p - win(.2)), Math.min(F.length - 1, p + win(.15)), handY, (a, b) => a > b);   // 손이 가장 낮은 곳 = 임팩트
      top = argBy(F, 0, Math.max(0, imp - 1), handY, (a, b) => a < b);                                         // 손이 가장 높은 곳 = 탑
      const addrY = Math.max(...F.slice(0, top + 1).map(handY)), topY = handY(F[top]); addr = 0;
      for(let i = top; i >= 0; i--) if(handY(F[i]) >= addrY - .05 * (addrY - topY)){ addr = i; break; }
    }
    const fin = F.length - 1;
    keys.p0 = addr; keys.p1 = top; keys.p2 = imp; keys.p3 = fin;
    const back = F[top].t - F[addr].t, down = Math.max(.02, F[imp].t - F[top].t);
    m.tempo = back > .08 ? r1(back / down) : null;
    m.head = r2(Math.abs(lx(F[imp], 0) - lx(F[addr], 0)) / shW2(F[addr]));
    if(!putt){
      m.spine = r1(Math.abs(tilt(F[imp]) - tilt(F[addr])));
      m.turn = Math.round(Math.abs(wrap(angDiff(shYaw(F[top]), shYaw(F[addr])))));
      const lead = hand === 'L' ? 1 : 0;                                   // 오른손잡이는 왼팔이 앞팔
      m.leadArm = Math.round(elbowA(F[top], lead));
      m.handSpeed = r1(Math.max(sp[15][p], sp[16][p]));
      const la = SIDE[lead].an, ta = SIDE[1 - lead].an, tail = F.slice(Math.max(0, fin - win(.3)));
      const prog = mean(tail.map(f => clamp((hipMid2(f)[0] - lx(f, ta)) / ((lx(f, la) - lx(f, ta)) || 1e-6), 0, 1.2)));
      const wob = Math.max(...tail.map(f => hipMid2(f)[0])) - Math.min(...tail.map(f => hipMid2(f)[0]));
      m.finish = Math.round(clamp(prog * 100 - wob / shW2(F[fin]) * 120, 0, 100));
    } else {
      const hx = F.slice(addr, fin + 1).map(f => hipMid2(f)[0]);
      m.still = Math.round(clamp(100 - (Math.max(...hx) - Math.min(...hx)) / shW2(F[addr]) * 220, 0, 100));
      const rolls = F.slice(addr, fin + 1).map(f => wrap(shRoll(f)));
      m.shoulderRock = r1(Math.max(...rolls) - Math.min(...rolls));
    }
    return { m, keys, rk, trail:golf ? [15, 16] : [rk] };
  }
  // 라켓·야구: 가장 빠른 순간 = 타점
  const c = p;
  const tb = argBy(F, 0, c, f => Math.abs(wrap(angDiff(shYaw(f), shYaw(F[c])))), (a, b) => a > b); // 어깨가 가장 많이 감긴 순간 = 테이크백
  keys.p0 = 0; keys.p1 = tb; keys.p2 = c; keys.p3 = F.length - 1;
  const hy = hipMid2(F[c])[1], sy = shMid2(F[c])[1];
  m.contactH = r2((hy - ly(F[c], rk)) / ((hy - sy) || .2));
  m.elbow = Math.round(elbowA(F[c], rs));
  const yaws = F.slice(0, c + 1).map(f => wrap(angDiff(shYaw(f), shYaw(F[0]))));
  m.turn = Math.round(Math.max(...yaws) - Math.min(...yaws));
  m.knee = Math.round(Math.min(...F.slice(0, c + 1).map(f => (kneeA(f, 0) + kneeA(f, 1)) / 2)));
  m.handSpeed = r1(sp[rk][c]);
  const pre = F.slice(Math.max(0, c - win(1.1)), c + 1);
  const best = Math.min(...pre.map(f => ly(f, ok) - ly(f, SIDE[os].sh))) / torso2(F[c]); // 0보다 작으면 어깨 위
  m.tossArm = Math.round(best <= 0 ? 100 : clamp(100 - best * 200, 0, 100));
  m.head = r2(Math.abs(lx(F[c], 0) - lx(F[0], 0)) / shW2(F[0]));
  return { m, keys, rk, trail:[rk] };
}

/* ---------- 이어서 하는 동작 (수영 드릴·러닝·복싱·클라이밍·풋워크) ---------- */
export function makeTracker(drill){
  const k = drill.k, st = { t0:null, t:0, n:0, frames:0, a:{}, list:{}, last:{} };
  const push = (key, v) => (st.list[key] = st.list[key] || []).push(v);
  const arm = [{ ph:'down', reach:0 }, { ph:'down', reach:0 }];
  const sideSt = [{}, {}];
  let live = '';
  function step(f){
    if(st.t0 == null) st.t0 = f.t; st.t = f.t - st.t0; st.frames++;
    const T = torso2(f);
    if(k === 'swim-free'){
      for(const s of [0, 1]){
        const A = arm[s], wy = ly(f, SIDE[s].wr), ey = ly(f, SIDE[s].el), sy = ly(f, SIDE[s].sh), ny = ly(f, 0), hy = ly(f, SIDE[s].hip);
        if(A.ph === 'down' && wy < ny){ A.ph = 'up'; A.reach = 0; A.he = null; }
        if(A.ph === 'up'){ A.reach = Math.max(A.reach, elbowA(f, s)); if(wy > sy){ A.he = ey < wy - .01; A.ph = 'pull'; } }
        if(A.ph === 'pull' && wy > hy - .05 * T){ A.ph = 'down'; st.a['n' + s] = (st.a['n' + s] || 0) + 1; st.n++; push('reach', A.reach); push('he', A.he ? 100 : 0); }
      }
      push('yaw', wrap(shYaw(f)));
      live = `${st.n}회`;
    } else if(k === 'swim-stream'){
      const up = ly(f, 15) < ly(f, 0) && ly(f, 16) < ly(f, 0), str = elbowA(f, 0) > 158 && elbowA(f, 1) > 158;
      const close = Math.abs(lx(f, 15) - lx(f, 16)) < .8 * shW2(f), inside = Math.min(lx(f, 15), lx(f, 16)) > Math.min(lx(f, 11), lx(f, 12)) - .25 * shW2(f) && Math.max(lx(f, 15), lx(f, 16)) < Math.max(lx(f, 11), lx(f, 12)) + .25 * shW2(f);
      const dt = st.last.t != null ? Math.min(.2, f.t - st.last.t) : 0; st.last.t = f.t;
      st.a.tot = (st.a.tot || 0) + dt; const good = up && str && close && inside; if(good) st.a.good = (st.a.good || 0) + dt;
      st.ok = good; live = `${Math.floor(st.a.good || 0)}초`;
    } else if(k === 'bad-footwork'){
      const kn = Math.min(kneeA(f, 0), kneeA(f, 1)), S = sideSt[0];
      if(!S.down && kn < 125){ S.down = true; S.min = kn; S.lean = tilt(f); }
      if(S.down){ S.min = Math.min(S.min, kn); S.lean = Math.max(S.lean, tilt(f)); if(kn > 150){ S.down = false; st.n++; push('depth', S.min); push('lean', S.lean); } }
      live = `${st.n}회`;
    } else if(k === 'run-form'){
      const L = legLen2(f), hy = hipMid2(f)[1]; push('hy', hy / L); push('tilt', tilt(f));
      if((st.list.hy || []).length > 150) st.list.hy.shift();
      for(const s of [0, 1]){
        const S = sideSt[s], ay = ly(f, SIDE[s].an), ax = lx(f, SIDE[s].an);
        S.h = S.h || []; S.h.push({ t:f.t, y:ay, x:ax, hx:hipMid2(f)[0], L }); if(S.h.length > 40) S.h.shift();
        const n = S.h.length;
        if(n >= 3){ const a = S.h[n-3], b = S.h[n-2], c = S.h[n-1];
          if(b.y >= a.y && b.y > c.y && (!S.lt || b.t - S.lt > .28)){ // 발목이 가장 낮은 곳 = 땅을 딛고 있는 중
            S.lt = b.t; st.n++;
            let ci = n - 2; for(let i = n - 2; i >= 0 && b.t - S.h[i].t < .22; i--) if(S.h[i].y >= b.y - .03 * b.L) ci = i;
            const cf = S.h[ci], fwd = Math.sign(cf.x - b.x) || 1, ahead = (cf.x - cf.hx) * fwd;
            push('over', Math.max(0, ahead) / cf.L);
          } }
      }
      live = st.t > 3 ? `${Math.round(st.n / st.t * 60)}걸음/분` : '';
    } else if(k === 'box-shadow'){
      for(const s of [0, 1]){
        const S = sideSt[s], e = elbowA(f, s);
        if(!S.ph || S.ph === 'in'){ if(e < 110){ S.ph = 'in'; S.tin = f.t; } if(S.ph === 'in' && e > 150 && f.t - S.tin < .5){ S.ph = 'out'; S.max = e; S.g = []; } }
        if(S.ph === 'out'){ S.max = Math.max(S.max, e); if(e >= S.max - 1) S.tpk = f.t;
          const o = 1 - s; S.g.push(ly(f, SIDE[o].wr) < ly(f, SIDE[o].sh) + .15 * T ? 1 : 0);
          if(e < 110){ S.ph = 'in'; S.tin = f.t; st.n++; push('ext', S.max); push('guard', mean(S.g) * 100); push('ret', f.t - S.tpk); } }
      }
      live = `${st.n}번`;
    } else if(k.startsWith('climb')){
      const up = [0, 1].filter(s => ly(f, SIDE[s].wr) < ly(f, SIDE[s].sh));
      if(up.length){ st.a.up = (st.a.up || 0) + 1; if(Math.max(...up.map(s => elbowA(f, s))) > 150) st.a.str = (st.a.str || 0) + 1; }
      const hx = hipMid2(f)[0];
      if(k === 'climb-side' && up.length){
        const wx = mean([lx(f, 15), lx(f, 16)]), sgn = Math.sign(wx - hx) || 1;
        const wallX = (Math.max(lx(f, 15) * sgn, lx(f, 16) * sgn) + Math.max(lx(f, 27) * sgn, lx(f, 28) * sgn)) / 2 * sgn;
        push('wall', Math.abs(wallX - hx) / T);
      }
      if(k === 'climb-back'){ const a = Math.min(lx(f, 27), lx(f, 28)), b = Math.max(lx(f, 27), lx(f, 28)), mg = .1 * T; st.a.vis = (st.a.vis || 0) + 1; if(hx >= a - mg && hx <= b + mg) st.a.ctr = (st.a.ctr || 0) + 1; }
      for(const s of [0, 1]){ const S = sideSt[s], y = ly(f, SIDE[s].wr);
        if(S.y != null){ const v = (S.y - y) / Math.max(.016, f.t - S.t) / T; // 위로 가는 속도(몸통/초)
          if(v > 1.1 && !S.mv && (!S.lt || f.t - S.lt > .6)){ S.mv = true; S.lt = f.t; st.n++; }
          if(v < .3) S.mv = false; }
        S.y = y; S.t = f.t; }
      live = `${st.n}번 이동`;
    }
  }
  function summary(){
    const m = {}, min = Math.max(.1, st.t / 60), L = st.list;
    if(k === 'swim-free'){
      m.strokeRate = Math.round(st.n / min); m.reach = Math.round(mean(L.reach || [])); m.highElbow = Math.round(mean(L.he || []));
      m.roll = Math.round(pct(L.yaw || [], .9) - pct(L.yaw || [], .1));
      const a = st.a.n0 || 0, b = st.a.n1 || 0; m.symmetry = Math.round(a + b ? 100 - Math.abs(a - b) / Math.max(a, b) * 100 : 0);
    } else if(k === 'swim-stream'){ m.streamHold = Math.round(st.a.good || 0); m.streamForm = Math.round(100 * (st.a.good || 0) / Math.max(.5, st.a.tot || 0)); }
    else if(k === 'bad-footwork'){ m.lungeDepth = Math.round(mean(L.depth || [])); m.lungeRate = Math.round(st.n / min); m.chestUp = Math.round(mean(L.lean || [])); }
    else if(k === 'run-form'){ m.cadence = Math.round(st.n / min); m.lean = Math.round(mean(L.tilt || [])); m.overstride = r2(mean(L.over || [])); m.bounce = r2(pct(L.hy || [], .9) - pct(L.hy || [], .1)); }
    else if(k === 'box-shadow'){ m.punches = Math.round(st.n / min); m.extend = Math.round(mean(L.ext || [])); m.guard = Math.round(mean(L.guard || [])); m.retract = r2(mean(L.ret || [])); }
    else if(k.startsWith('climb')){
      m.straightArm = Math.round(100 * (st.a.str || 0) / Math.max(1, st.a.up || 0)); m.moves = st.n; m.pace = Math.round(st.n / min);
      if(k === 'climb-side') m.wallDist = r2(mean(L.wall || []));
      if(k === 'climb-back') m.hipCenter = Math.round(100 * (st.a.ctr || 0) / Math.max(1, st.a.vis || 0));
    }
    // 아직 잡힌 동작이 없으면 값이 아니라 빈칸으로 둬요
    const empty = { 'swim-free':!st.n, 'bad-footwork':!st.n, 'run-form':st.n < 4, 'box-shadow':!st.n }[k];
    if(empty) Object.keys(m).forEach(x => m[x] = null);
    if(k.startsWith('climb') && !st.a.up) Object.keys(m).forEach(x => { if(x !== 'moves' && x !== 'pace') m[x] = null; });
    return m;
  }
  return { step, summary, get live(){ return live; }, get n(){ return st.n; }, get t(){ return st.t; }, get ok(){ return st.ok; }, get good(){ return st.a.good || 0; } };
}

/* ---------- 점수 ---------- */
export function rangeOf(drill, k, M){ const r = (drill.ranges || {})[k] || (k === 'contactH' ? drill.band : k === 'elbow' ? drill.elbowR : null); return r || [M[k].lo, M[k].hi]; }
export function scoreOf(drill, m, M){
  const rows = (drill.metrics || []).filter(k => M[k] && m[k] != null).map(k => {
    const d = M[k], [lo, hi] = rangeOf(drill, k, M), v = m[k];
    const off = v < lo ? lo - v : v > hi ? v - hi : 0, s = d.info ? null : Math.round(clamp(100 - off / (d.soft || 1) * 60, 40, 100));
    return { k, v, s, lo, hi, low:v < lo, n:d.n, u:d.u, cue:d.cue, why:d.why, info:!!d.info };
  });
  const sc = rows.filter(r => r.s != null);
  return { rows, score:sc.length ? Math.round(mean(sc.map(r => r.s))) : 0 };
}

/* ---------- 기준 클립 저장(관절 좌표 + 작은 사진) ---------- */
export function getBase(drillK){ try { return (JSON.parse(localStorage.getItem(BASE_KEY) || '{}'))[drillK] || null; } catch(e){ return null; } }
function setBase(drillK, v){ try { const all = JSON.parse(localStorage.getItem(BASE_KEY) || '{}'); if(v) all[drillK] = v; else delete all[drillK]; localStorage.setItem(BASE_KEY, JSON.stringify(all)); return true; } catch(e){ return false; } }
function packPose(F, keys){
  const step = Math.max(1, Math.ceil(F.length / 70)), idx = [];
  for(let i = 0; i < F.length; i += step) idx.push(i);
  Object.values(keys || {}).forEach(i => { if(!idx.includes(i)) idx.push(i); }); idx.sort((a, b) => a - b);
  const t0 = F[0].t;
  return { f:idx.map(i => [Math.round((F[i].t - t0) * 1000), ...Array.from({ length:KP.length }, (_, j) => [Math.round(F[i].L[j*3] * 1000), Math.round(F[i].L[j*3+1] * 1000), F[i].L[j*3+2] > .4 ? 1 : 0]).flat()]),
    keys:Object.fromEntries(Object.entries(keys || {}).map(([k, i]) => [k, idx.indexOf(i)])) };
}
function unpackPose(p){
  return p.f.map(a => { const L = new Float32Array(KP.length * 3); for(let j = 0; j < KP.length; j++){ L[j*3] = a[1 + j*3] / 1000; L[j*3+1] = a[2 + j*3] / 1000; L[j*3+2] = a[3 + j*3]; } return { t:a[0] / 1000, L, W:null, img:null }; });
}

/* ---------- 그리기 ---------- */
const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
function fitBox(W, H, vw, vh, cover){ const s = cover ? Math.max(W / vw, H / vh) : Math.min(W / vw, H / vh); return { s, ox:(W - vw * s) / 2, oy:(H - vh * s) / 2, vw, vh }; }
function drawPose(ctx, f, box, mirror, o = {}){
  if(!f) return;
  const W = ctx.canvas.width, P = k => { let x = box.ox + lx(f, k) * box.vw * box.s; if(mirror) x = W - x; return [x, box.oy + ly(f, k) * box.vh * box.s]; };
  const lw = Math.max(2.5, W / 190);
  ctx.lineCap = 'round'; ctx.lineWidth = lw;
  for(const [a, b] of BONES){ if(lv(f, a) < .4 || lv(f, b) < .4) continue; const [x1, y1] = P(a), [x2, y2] = P(b);
    ctx.strokeStyle = o.color || 'rgba(255,255,255,.92)'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  for(const k of KP){ if(lv(f, k) < .4) continue; const [x, y] = P(k); ctx.fillStyle = (o.hot || []).includes(k) ? '#FF9F0A' : (o.dot || '#0A84FF');
    ctx.beginPath(); ctx.arc(x, y, k === 0 ? lw * 2.2 : lw * 1.4, 0, 7); ctx.fill(); }
  return P;
}
function drawTrail(ctx, F, upto, ks, box, mirror){
  const W = ctx.canvas.width;
  for(const k of ks){
    ctx.lineWidth = Math.max(3, W / 140); ctx.lineCap = 'round';
    for(let i = 1; i <= upto && i < F.length; i++){
      if(lv(F[i], k) < .3 || lv(F[i-1], k) < .3) continue;
      const P = f => { let x = box.ox + lx(f, k) * box.vw * box.s; if(mirror) x = W - x; return [x, box.oy + ly(f, k) * box.vh * box.s]; };
      const [x1, y1] = P(F[i-1]), [x2, y2] = P(F[i]), a = .25 + .75 * (i / Math.max(1, upto));
      ctx.strokeStyle = `rgba(255,214,10,${a})`; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
  }
}

/* ---------- 화면 ---------- */
const ICON = {
  x:'<path d="M6 6l12 12M18 6 6 18"/>', sound:'<path d="M4 10v4h4l5 4V6L8 10H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>',
  mute:'<path d="M4 10v4h4l5 4V6L8 10H4z"/><path d="m17 9 5 6M22 9l-5 6"/>', flip:'<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
  cam:'<path d="M4 8h3l2-2h6l2 2h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', check:'<path d="m5 12 4.5 4.5L19 7"/>', lock:'<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  play:'<path d="M8 5v14l11-7z"/>', pause:'<path d="M8 5v14M16 5v14"/>', prev:'<path d="M15 6l-6 6 6 6"/>', next:'<path d="M9 6l6 6-6 6"/>',
  compare:'<rect x="3" y="5" width="8" height="14" rx="2"/><rect x="13" y="5" width="8" height="14" rx="2"/>', pin:'<path d="M12 17v4M8 3h8l-1 6 3 4H6l3-4z"/>', back:'<path d="M15 6l-6 6 6 6"/>', info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'
};
const ico = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
function say(text){ try { if(localStorage.getItem(VOICE_KEY) === '0' || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'ko-KR'; u.rate = 1.1; speechSynthesis.speak(u); } catch(e){} }
const fmtV = r => r.v == null ? '-' : (r.u === ':1' ? `${r.v}:1` : `${r.v}${r.u && r.u !== '몸통' && r.u !== '다리' && r.u !== '어깨폭' ? r.u : ''}`);
const fmtRange = (r, M) => r.info ? '비교용' : r.u === ':1' ? `${r.lo}~${r.hi}:1` : (r.hi >= 999 || (r.u === '%' && r.hi >= 100) || (r.u === '°' && r.hi >= 180)) ? `${r.lo} 이상` : r.lo <= 0 ? `${r.hi} 이하` : `${r.lo}~${r.hi}`;

export async function openAnalyze(o){
  const sport = o.sport, drill = o.drill, M = o.metrics, swing = drill.mode === 'swing', hold = drill.mode === 'hold';
  const el = document.createElement('div'); el.className = 'follow sa'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', `${sport.n} ${drill.n} 자세 분석`);
  el.innerHTML = `<header class="fw-top"><button class="fw-ib" data-a="close" aria-label="닫기">${ico('x')}</button><div class="fw-t"><b>${esc(sport.n)} · ${esc(drill.n)}</b><small>${esc(drill.cam)}</small></div>
      <button class="fw-ib" data-a="voice" aria-label="소리">${ico(localStorage.getItem(VOICE_KEY) === '0' ? 'mute' : 'sound')}</button></header>
    <div class="fw-stage sa-stage">
      <div class="fw-cam"><video playsinline muted></video><canvas></canvas><div class="fw-msg"></div></div>
      <div class="sa-live"><b>${swing ? '0' : hold ? '0초' : '준비'}</b><small>${swing ? '스윙을 하면 자동으로 잡아요' : hold ? `목표 ${drill.secs}초` : `${drill.secs}초 동안 해요`}</small></div>
      <div class="sa-strip" hidden></div>
    </div>
    <footer class="fw-bot"><button class="fw-btn ghost" data-a="flip" hidden>${ico('flip')}<span>카메라 바꾸기</span></button><button class="fw-btn primary" data-a="end">${ico('check')}<span>${swing ? '끝내고 보기' : '끝내기'}</span></button></footer>
    <div class="fw-sheet" hidden></div>
    <div class="sa-review" hidden></div>`;
  document.body.appendChild(el); document.body.style.overflow = 'hidden'; document.body.classList.add('fw-open');
  const $ = s => el.querySelector(s);
  const video = $('video'), cv = $('.fw-cam canvas'), ctx = cv.getContext('2d'), msg = $('.fw-msg'), live = $('.sa-live'), strip = $('.sa-strip'), sheet = $('.fw-sheet'), rv = $('.sa-review');
  const S = { alive:true, stream:null, raf:0, state:'intro', facing:'user', ring:[], pool:[], clips:[], last:-1, peak:null, lastPeak:-9, tracker:swing ? null : makeTracker(drill), started:0, visT:0, review:null, cdShown:0 };
  const setMsg = (t, big) => { msg.innerHTML = t || ''; msg.classList.toggle('big', !!big); msg.hidden = !t; };
  const keepSec = swing ? (drill.pre + drill.post + .6) : 4.2;

  function close(){
    if(!S.alive) return; S.alive = false; cancelAnimationFrame(S.raf); stopReplay();
    S.stream && S.stream.getTracks().forEach(t => t.stop());
    try { speechSynthesis.cancel(); } catch(e){}
    removeEventListener('keydown', onKey); el.remove(); document.body.style.overflow = ''; document.body.classList.remove('fw-open');
    o.onClose && o.onClose();
  }
  const onKey = e => { if(e.key === 'Escape'){ if(!rv.hidden && S.clips.length && swing) showLive(); else close(); } };
  addEventListener('keydown', onKey);

  el.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if(!b) return;
    const a = b.dataset.a;
    if(a === 'close') close();
    if(a === 'voice'){ const off = localStorage.getItem(VOICE_KEY) === '0'; localStorage.setItem(VOICE_KEY, off ? '1' : '0'); b.innerHTML = ico(off ? 'sound' : 'mute'); }
    if(a === 'flip'){ S.facing = S.facing === 'user' ? 'environment' : 'user'; startCam().catch(() => {}); }
    if(a === 'end') finish();
    if(a === 'go') begin();
    if(a === 'clip') openReview(S.clips[+b.dataset.i]);
  });

  function intro(){
    sheet.hidden = false;
    sheet.innerHTML = `<div class="fw-card"><h2>${ico('cam')}${esc(drill.n)} 자세 분석</h2>
      <p>${swing ? '카메라 앞에서 평소처럼 휘두르면 <b>한 번 한 번을 자동으로 잡아</b> 슬로모션으로 다시 보여 주고, 템포·각도를 재요.' : hold ? '자세를 잡고 버티면 <b>바른 자세로 버틴 시간</b>을 재요.' : `${drill.secs}초 동안 이어서 하면 <b>리듬과 자세</b>를 재요.`}</p>
      <ul><li>${ico('cam')}<span>${esc(drill.cam)}에 폰을 세워요. 밝은 곳이 잘 돼요.</span></li>
        <li>${ico('lock')}<span>영상은 이 기기 안에서만 관절을 찾는 데 쓰고 <b>저장하거나 서버로 보내지 않아요.</b> 기준으로 정한 클립만 관절 좌표와 작은 사진 한 장을 이 기기에 남겨요.</span></li>
        <li>${ico('info')}<span>카메라 한 대로 추정한 값이라 참고용이에요. 의료 조언이나 전문 코칭을 대신하지 않아요. 아프면 바로 멈춰요.</span></li></ul>
      ${(drill.tips || []).length ? `<p class="fw-small">${esc(drill.tips[0])}</p>` : ''}
      <div class="fw-row"><button class="fw-btn ghost" data-a="close">나중에</button><button class="fw-btn primary" data-a="go">${ico('cam')}카메라 켜기</button></div></div>`;
  }
  async function startCam(){
    S.stream && S.stream.getTracks().forEach(t => t.stop());
    S.stream = await navigator.mediaDevices.getUserMedia({ video:{ facingMode:S.facing, width:{ ideal:960 }, height:{ ideal:720 }, frameRate:{ ideal:60 } }, audio:false });
    if(!S.alive){ S.stream.getTracks().forEach(t => t.stop()); return; }
    video.srcObject = S.stream; await video.play().catch(() => {});
    el.classList.toggle('back', S.facing !== 'user');
    navigator.mediaDevices.enumerateDevices().then(d => { $('[data-a="flip"]').hidden = d.filter(x => x.kind === 'videoinput').length < 2; }).catch(() => {});
  }
  async function begin(){
    localStorage.setItem(OK_KEY, '1'); sheet.hidden = true; setMsg('<i class="fw-spin"></i>카메라와 자세 인식을 준비하고 있어요', true);
    try {
      if(!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('nocam'), { name:'NotSupported' });
      await Promise.all([startCam(), landmarker()]);
    } catch(e){
      const deny = /NotAllowed|Permission/i.test(e.name || '');
      setMsg(deny ? '카메라 허용이 꺼져 있어요. 주소창 왼쪽의 자물쇠(또는 설정)에서 <b>카메라 허용</b>으로 바꾼 뒤 다시 열어 주세요.'
        : e.name === 'NotSupported' ? '이 브라우저에서는 카메라를 쓸 수 없어요. 크롬이나 사파리 최신 버전에서 열어 주세요.'
        : '자세 인식을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 열어 주세요.', true);
      return;
    }
    if(!S.alive) return;
    S.state = 'frame'; setMsg(''); loop();
  }

  // 작은 사진 캔버스는 돌려 써요(메모리 아끼기)
  const IMG_W = 320;
  function grab(){
    const vw = video.videoWidth, vh = video.videoHeight; if(!vw) return null;
    let c = S.pool.pop(); if(!c){ c = document.createElement('canvas'); }
    const h = Math.round(IMG_W * vh / vw); if(c.width !== IMG_W || c.height !== h){ c.width = IMG_W; c.height = h; }
    c.getContext('2d').drawImage(video, 0, 0, IMG_W, h); return c;
  }
  function trim(now){
    while(S.ring.length && now - S.ring[0].t > keepSec){ const f = S.ring.shift(); if(f.img && !f.kept){ S.pool.push(f.img); f.img = null; } }
  }
  const MAX_VIDEO_CLIPS = 4;
  function keepClip(c){
    c.frames.forEach(f => f.kept = true); S.clips.push(c);
    const withImg = S.clips.filter(x => x.frames.some(f => f.img));
    // 영상은 점수가 높은 클립과 방금 찍은 클립 위주로 남기고, 나머지는 뼈대만 남겨요
    if(withImg.length > MAX_VIDEO_CLIPS){ const old = withImg.filter(x => x !== c).sort((a, b) => a.score - b.score)[0]; const live = new Set(withImg.filter(x => x !== old).flatMap(x => x.frames)); old.frames.forEach(f => { if(f.img && !live.has(f)){ f.img = null; } }); old.noVideo = true; }
  }

  function drawLive(f){
    const W = cv.width = cv.clientWidth * (devicePixelRatio > 1 ? 2 : 1), H = cv.height = cv.clientHeight * (devicePixelRatio > 1 ? 2 : 1);
    ctx.clearRect(0, 0, W, H); if(!f) return;
    const box = fitBox(W, H, video.videoWidth || 4, video.videoHeight || 3, true), mir = S.facing === 'user';
    if(swing) drawTrail(ctx, S.ring, S.ring.length - 1, [15, 16].filter(k => true), box, mir);
    drawPose(ctx, f, box, mir, { dot:hold && S.tracker && S.tracker.ok ? '#30D158' : '#0A84FF' });
  }

  async function loop(){
    if(!S.alive || S.state === 'done') return;
    S.raf = requestAnimationFrame(loop);
    if(!rv.hidden) return; // 다시 보는 중엔 쉬어요
    if(video.readyState < 2 || video.currentTime === S.last) return;
    S.last = video.currentTime;
    const lm = await landmarker(); const nowMs = performance.now(), now = nowMs / 1000;
    let res; try { res = lm.detectForVideo(video, nowMs); } catch(e){ return; }
    const l = res.landmarks && res.landmarks[0], w = res.worldLandmarks && res.worldLandmarks[0];
    const f = l && w ? makeFrame(now, l, w) : null;
    const need = drill.open ? [11, 12, 15, 16, 23, 24] : (swing || hold ? [11, 12, 13, 14, 15, 16, 23, 24] : [11, 12, 23, 24, 25, 26, 27, 28]);
    const visible = f && need.every(k => lv(f, k) > .45);
    if(S.state === 'frame'){
      drawLive(f);
      if(!visible){ S.visT = 0; setMsg((f ? '몸이 다 보이도록 조금 더 뒤로 가 주세요' : '화면 안으로 들어와 주세요') + `<small>${esc(drill.cam)}</small>`, true); return; }
      S.visT = S.visT || now; setMsg(swing ? '좋아요, 준비되면 휘둘러요' : '좋아요, 시작해요', true);
      if(now - S.visT > .8){ S.state = 'go'; S.started = now; setMsg(''); say(swing ? '준비됐어요. 휘둘러 보세요' : '시작'); }
      return;
    }
    if(!f){ drawLive(null); return; }
    if(swing || drill.mode !== 'hold') f.img = grab();
    S.ring.push(f); trim(now); drawLive(f);
    if(swing) detectSwing(f, now);
    else {
      S.tracker.step(f);
      const t = S.tracker.t;
      if(hold){ live.querySelector('b').textContent = `${Math.floor(S.tracker.good)}초`; live.querySelector('small').textContent = S.tracker.ok ? '좋아요, 그대로' : '팔을 펴서 머리 위로 모아요'; if(S.tracker.good >= drill.secs) finish(); }
      else { live.querySelector('b').textContent = S.tracker.live || `${Math.floor(t)}초`; live.querySelector('small').textContent = `남은 시간 ${Math.max(0, Math.ceil(drill.secs - t))}초`; if(t >= drill.secs) finish(); }
    }
  }

  // 손이 빨라졌다가 느려지는 꼭짓점을 찾아, 그 앞뒤로 클립을 잘라요
  function detectSwing(f, now){
    const R = S.ring, n = R.length; if(n < 6) return;
    const tail = R.slice(-7), sp = Math.max(...[15, 16].map(k => { const s = speeds(tail, k); return s[s.length - 3]; }));
    const prevT = tail[tail.length - 3].t;
    el.dataset.v = sp.toFixed(2); el.dataset.fps = Math.round((n - 1) / Math.max(.1, R[n-1].t - R[0].t)); // 점검용
    if(!S.peak && sp > drill.speed && now - S.lastPeak > Math.max(1.2, drill.post + .4)){ S.peak = { t:prevT, v:sp }; }
    if(S.peak && sp > S.peak.v && prevT - S.peak.t < .25){ S.peak = { t:prevT, v:sp }; }
    if(S.peak && now >= S.peak.t + drill.post){
      const pk = S.peak; S.peak = null; S.lastPeak = pk.t;
      const F = R.filter(x => x.t >= pk.t - drill.pre && x.t <= pk.t + drill.post);
      if(F.length < 8){ return; }
      // 손이 실제로 움직인 거리가 너무 짧으면(흔들림) 버려요
      const travel = [15, 16].map(k => F.reduce((a, x, i) => i ? a + vlen(vsub(wp(x, k), wp(F[i-1], k))) : 0, 0));
      if(Math.max(...travel) < Math.max(.12, drill.speed * .22)) return;
      let an; try { an = analyzeSwing(F, drill, o.hand); } catch(e){ console.warn(e); return; }
      const sc = scoreOf(drill, an.m, M);
      const clip = { i:S.clips.length + 1, frames:F, keys:an.keys, trail:an.trail, m:an.m, rows:sc.rows, score:sc.score, mirror:S.facing === 'user', at:Date.now() };
      keepClip(clip); addStrip(clip);
      live.querySelector('b').textContent = String(S.clips.length);
      live.querySelector('small').textContent = `방금 ${sc.score}점 · 눌러서 다시 보기`;
      const worst = sc.rows.filter(r => r.s != null && r.s < 75).sort((a, b) => a.s - b.s)[0];
      say(`${sc.score}점${worst && worst.cue ? '. ' + worst.cue : ''}`);
      navigator.vibrate && navigator.vibrate(25);
    }
  }
  function thumbOf(clip){ const fr = clip.frames[clip.keys.p2 ?? Math.floor(clip.frames.length / 2)]; return fr && fr.img ? fr.img.toDataURL('image/jpeg', .6) : ''; }
  function addStrip(clip){
    strip.hidden = false; const t = thumbOf(clip);
    const b = document.createElement('button'); b.className = 'sa-clip'; b.dataset.a = 'clip'; b.dataset.i = S.clips.length - 1;
    b.innerHTML = `${t ? `<img src="${t}" alt="" style="${clip.mirror ? 'transform:scaleX(-1)' : ''}">` : ''}<b class="${clip.score >= 80 ? 'ok' : clip.score >= 65 ? '' : 'warn'}">${clip.score}</b><small>${clip.i}번</small>`;
    strip.appendChild(b); strip.scrollLeft = strip.scrollWidth;
  }

  function finish(){
    if(!S.alive) return;
    if(swing){ if(!S.clips.length){ setMsg('아직 잡힌 스윙이 없어요. 휘두르면 자동으로 잡아요', true); setTimeout(() => S.alive && S.state === 'go' && setMsg(''), 2200); return; }
      const best = [...S.clips].sort((a, b) => b.score - a.score)[0]; openReview(best, true); return; }
    if(S.state !== 'go'){ close(); return; }
    S.state = 'done'; cancelAnimationFrame(S.raf);
    const m = S.tracker.summary(), sc = scoreOf(drill, m, M);
    const F = S.ring.slice();
    const clip = { i:1, frames:F, keys:{}, trail:drill.k === 'swim-free' || drill.k === 'box-shadow' ? [15, 16] : [], m, rows:sc.rows, score:sc.score, mirror:S.facing === 'user', at:Date.now(), dur:Math.round(S.tracker.t) };
    F.forEach(f => f.kept = true); S.clips = [clip];
    say(`${sc.score}점`);
    openReview(clip, true);
  }
  function showLive(){ stopReplay(); rv.hidden = true; rv.innerHTML = ''; }

  /* ---------- 다시 보기 ---------- */
  let rp = null;
  function stopReplay(){ if(rp){ cancelAnimationFrame(rp.raf); rp = null; } }
  function openReview(clip, final){
    stopReplay();
    const base = getBase(drill.k), phases = drill.phases || [];
    const hasKeys = clip.keys && clip.keys.p2 != null;
    const multi = swing && S.clips.length > 1, empty = !clip.rows.length;
    rv.hidden = false;
    rv.innerHTML = `<div class="sa-rv">
      <div class="sa-rvtop"><button class="fw-ib" data-r="back" aria-label="${swing && S.state !== 'done' ? '계속 찍기' : '닫기'}">${ico(swing && S.state !== 'done' ? 'back' : 'x')}</button>
        <div class="fw-t"><b>${swing ? `${clip.i}번 스윙` : esc(drill.n)} · ${clip.score}점</b><small>${swing ? (multi ? `${S.clips.length}번 중 · 평균 ${Math.round(mean(S.clips.map(c => c.score)))}점` : '슬로모션으로 다시 보기') : `${clip.dur || 0}초 · 마지막 4초를 다시 봐요`}</small></div>
        ${multi ? `<div class="sa-nav"><button class="fw-ib" data-r="prevclip" aria-label="이전 스윙">${ico('prev')}</button><button class="fw-ib" data-r="nextclip" aria-label="다음 스윙">${ico('next')}</button></div>` : ''}</div>
      <div class="sa-body">
        <div class="sa-view ${base ? 'two' : ''}" id="saView">
          ${base ? `<div class="sa-pane"><canvas id="saBase"></canvas><span class="sa-lab">기준 · ${esc(base.date || '')} · ${base.score}점</span></div>` : ''}
          <div class="sa-pane"><canvas id="saCv"></canvas><span class="sa-lab">${base ? '지금' : ''}${clip.noVideo ? ' · 뼈대만(오래된 클립)' : ''}</span></div>
        </div>
        <div class="sa-ctl">
          <button class="fw-ib" data-r="play" aria-label="멈추기">${ico('pause')}</button>
          <button class="fw-ib" data-r="step" data-d="-1" aria-label="한 칸 뒤로">${ico('prev')}</button>
          <input type="range" min="0" max="${clip.frames.length - 1}" value="0" id="saSeek" aria-label="위치">
          <button class="fw-ib" data-r="step" data-d="1" aria-label="한 칸 앞으로">${ico('next')}</button>
          <div class="seg sa-speed" role="group" aria-label="속도">${[.25, .5, 1].map(v => `<button data-sp="${v}" class="${v === .25 ? 'on' : ''}">${v}배</button>`).join('')}</div>
        </div>
        ${hasKeys ? `<div class="sa-keys">${['p0', 'p1', 'p2', 'p3'].map((k, i) => clip.keys[k] != null ? `<button data-key="${k}">${esc(phases[i] || '')}</button>` : '').join('')}</div>` : ''}
        <div class="sa-metrics">${clip.rows.map(r => `<div class="sa-m ${r.info ? 'info' : r.s >= 85 ? 'ok' : r.s >= 65 ? 'mid' : 'bad'}">
            <div class="sa-mh"><span>${esc(r.n)}</span><b>${esc(fmtV(r))}</b></div>
            <small>${r.info ? '' : `좋은 범위 ${esc(fmtRange(r, M))}${r.u === '몸통' || r.u === '다리' || r.u === '어깨폭' ? ` (${r.u} 기준)` : ''}`}</small>
            ${base && base.m && base.m[r.k] != null ? `<small class="sa-diff">기준 ${esc(fmtV({ ...r, v:base.m[r.k] }))}</small>` : ''}
            ${!r.info && r.s < 85 && r.cue ? `<p>${esc(r.cue)}</p>` : ''}<button class="sa-why" data-why="${esc(r.why)}" aria-label="설명">${ico('info')}</button></div>`).join('') || `<p class="fw-small">동작을 잡지 못했어요. ${esc(drill.cam)} 위치에서 다시 해 봐요.</p>`}</div>
        <p class="fw-small sa-note">카메라 한 대로 추정한 참고값이에요. 의료 조언이나 전문 코칭 판정이 아니에요.</p>
      </div>
      <div class="sa-act">
        ${empty ? '' : `<button class="fw-btn ghost" data-r="pin" aria-label="${base ? '기준 바꾸기' : '기준으로 정하기'}">${ico('pin')}<span>${base ? '기준 바꾸기' : '기준으로 정하기'}</span></button>`}
        ${swing && S.state !== 'done' ? `<button class="fw-btn ghost" data-r="back" aria-label="계속 찍기">${ico('cam')}<span>계속 찍기</span></button>` : !swing ? `<button class="fw-btn ghost" data-r="again" aria-label="다시 하기">${ico('cam')}<span>다시 하기</span></button>` : ''}
        ${empty ? '' : `<button class="fw-btn primary" data-r="save">${ico('check')}<span>기록에 저장</span></button>`}
      </div></div>`;
    const cvs = rv.querySelector('#saCv'), cb = rv.querySelector('#saBase'), seek = rv.querySelector('#saSeek');
    const baseF = base && base.pose ? unpackPose(base.pose) : null;
    rp = { i:0, play:true, speed:.25, last:performance.now(), t:0, raf:0 };
    const F = clip.frames, t0 = F[0].t, T = F[F.length - 1].t - t0;
    // 기준과 지금을 같은 순간(타점)에 맞춰요
    const alignNow = hasKeys ? F[clip.keys.p2].t - t0 : 0;
    const alignBase = baseF && base.pose.keys && base.pose.keys.p2 != null && baseF[base.pose.keys.p2] ? baseF[base.pose.keys.p2].t : 0;
    function render(){
      const fi = rp.i, fr = F[fi];
      for(const [c, frames, idx, mir, isBase] of [[cvs, F, fi, clip.mirror, false], [cb, baseF, null, base && base.mirror, true]]){
        if(!c || !frames) continue;
        const W = c.width = c.clientWidth * 2, H = c.height = c.clientHeight * 2, g = c.getContext('2d');
        g.fillStyle = '#0b0d14'; g.fillRect(0, 0, W, H);
        let f = isBase ? null : fr, upto = idx;
        if(isBase){ const tt = (fr.t - t0) - alignNow + alignBase; upto = nearT(frames, tt); f = frames[upto]; }
        const ref = F.find(x => x.img) && F.find(x => x.img).img, vw = ref ? ref.width : 4, vh = ref ? ref.height : 3;
        const box = fitBox(W, H, vw, vh, false);
        if(!isBase && f.img){ g.save(); if(mir){ g.translate(W, 0); g.scale(-1, 1); } g.drawImage(f.img, box.ox, box.oy, vw * box.s, vh * box.s); g.restore(); }
        if(isBase && base.thumb && !rp.bimg){ rp.bimg = new Image(); rp.bimg.src = base.thumb; }
        const trailK = isBase ? (base.trail || [16]) : clip.trail;
        if(trailK && trailK.length) drawTrail(g, frames, upto, trailK, box, mir);
        drawPose(g, f, box, mir, { hot:trailK, color:isBase ? 'rgba(255,255,255,.75)' : undefined, dot:isBase ? '#64B0FF' : undefined });
        // 핵심 순간 이름
        const ks = isBase ? base.pose.keys || {} : clip.keys || {}, hit = Object.entries(ks).find(([, v]) => v === upto);
        if(hit && phases[+hit[0].slice(1)]){ g.font = `700 ${Math.round(W / 22)}px Pretendard Variable, sans-serif`; g.fillStyle = '#FFD60A'; g.fillText(phases[+hit[0].slice(1)], 16, Math.round(W / 22) + 12); }
      }
      seek.value = fi;
      rv.querySelectorAll('[data-key]').forEach(b => b.classList.toggle('on', clip.keys[b.dataset.key] === fi));
    }
    function tick(now){
      if(!rp) return; rp.raf = requestAnimationFrame(tick);
      const dt = (now - rp.last) / 1000; rp.last = now;
      if(rp.play){ rp.t += dt * rp.speed; if(rp.t > T + .6) rp.t = 0; const tt = Math.min(rp.t, T); const ni = nearT(F, t0 + tt); if(ni !== rp.i){ rp.i = ni; render(); } }
    }
    render(); rp.raf = requestAnimationFrame(tick);
    const setPlay = on => { rp.play = on; const b = rv.querySelector('[data-r="play"]'); b.innerHTML = ico(on ? 'pause' : 'play'); b.setAttribute('aria-label', on ? '멈추기' : '재생'); };
    seek.oninput = () => { setPlay(false); rp.i = +seek.value; rp.t = F[rp.i].t - t0; render(); };
    rv.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { rp.speed = +b.dataset.sp; rv.querySelectorAll('[data-sp]').forEach(x => x.classList.toggle('on', x === b)); });
    rv.querySelectorAll('[data-key]').forEach(b => b.onclick = () => { setPlay(false); rp.i = clip.keys[b.dataset.key]; rp.t = F[rp.i].t - t0; render(); });
    rv.querySelectorAll('.sa-why').forEach(b => b.onclick = () => { const p = b.parentNode.querySelector('.sa-whytxt'); if(p){ p.remove(); return; } const d = document.createElement('p'); d.className = 'sa-whytxt'; d.textContent = b.dataset.why; b.parentNode.appendChild(d); });
    rv.onclick = e => {
      const b = e.target.closest('[data-r]'); if(!b) return; const a = b.dataset.r;
      if(a === 'back'){ if(swing && S.state !== 'done') showLive(); else close(); }
      if(a === 'play') setPlay(!rp.play);
      if(a === 'step'){ setPlay(false); rp.i = clamp(rp.i + +b.dataset.d, 0, F.length - 1); rp.t = F[rp.i].t - t0; render(); }
      if(a === 'prevclip' || a === 'nextclip'){ const j = S.clips.indexOf(clip) + (a === 'nextclip' ? 1 : -1); if(S.clips[(j + S.clips.length) % S.clips.length]) openReview(S.clips[(j + S.clips.length) % S.clips.length]); }
      if(a === 'pin'){
        const kf = F[clip.keys.p2 ?? Math.floor(F.length / 2)], th = kf && kf.img ? (() => { const c = document.createElement('canvas'); c.width = 200; c.height = Math.round(200 * kf.img.height / kf.img.width); c.getContext('2d').drawImage(kf.img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .65); })() : '';
        const d = new Date(), ds = `${d.getMonth() + 1}/${d.getDate()}`;
        const ok = setBase(drill.k, { date:ds, score:clip.score, m:clip.m, pose:packPose(F, clip.keys), trail:clip.trail, mirror:clip.mirror, thumb:th });
        if(!ok){ b.querySelector('span').textContent = '저장 공간이 모자라요'; return; }
        say('기준으로 정했어요'); openReview(clip, final);
      }
      if(a === 'again'){ S.tracker = makeTracker(drill); S.ring.forEach(f => { if(f.img){ S.pool.push(f.img); f.img = null; } }); S.ring = []; S.clips = []; showLive(); S.state = 'frame'; S.visT = 0; loop(); }
      if(a === 'save'){
        const all = swing ? S.clips : [clip];
        const best = [...all].sort((x, y) => y.score - x.score)[0];
        const avg = Math.round(mean(all.map(c => c.score)));
        const res = { sport:sport.k, drill:drill.k, n:all.length, score:avg, best:best.score, m:clip.m, rows:clip.rows.map(r => ({ k:r.k, v:r.v, s:r.s })), dur:clip.dur || 0 };
        o.onSave && o.onSave(res); close();
      }
    };
  }

  if(localStorage.getItem(OK_KEY) === '1') begin(); else intro();
  return { close };
}
