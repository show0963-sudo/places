/* 운동방: 시범 보며 따라 하기 + 카메라 자세 확인
   - 3D 시범(coach.js)을 보면서 같이 움직이면, 앞 카메라로 내 몸 관절을 찾아 횟수를 세고 자세를 바로잡아 줘요.
   - 자세 인식은 MediaPipe Pose Landmarker(Apache 2.0)를 브라우저 안에서 돌려요. 카메라 영상은 저장하지도, 보내지도 않아요.
   - 동작마다 어느 관절 각도로 셀지(RULES)와 무엇을 고쳐 줄지(CHECKS)를 적어 두었어요. */
import { landmarker, openCamera, camErrorText } from '../../shared/pose/mp.js';
import { createCoach } from './coach.js';
import { drawSkeleton, drawOld } from '../../shared/pose/skin.js';

const D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));

/* ---------- 자세 인식기 ---------- */

/* ---------- 관절 계산 ---------- */
// MediaPipe 번호: 0 코, 11·12 어깨, 13·14 팔꿈치, 15·16 손목, 23·24 엉덩이, 25·26 무릎, 27·28 발목
const J = { sh:[11, 12], el:[13, 14], wr:[15, 16], hip:[23, 24], kn:[25, 26], an:[27, 28] };
const sub = (a, b) => [a.x - b.x, a.y - b.y, a.z - b.z];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = a => Math.hypot(a[0], a[1], a[2]) || 1e-6;
const ang3 = (a, b, c) => { const u = sub(a, b), v = sub(c, b); return Math.acos(clamp(dot(u, v) / (len(u) * len(v)), -1, 1)) / D2R; };
const angV = (u, v) => Math.acos(clamp(dot(u, v) / (len(u) * len(v)), -1, 1)) / D2R;
const mid = (a, b) => ({ x:(a.x + b.x) / 2, y:(a.y + b.y) / 2, z:(a.z + b.z) / 2 });

function frameOf(res){
  const l = res.landmarks && res.landmarks[0], w = res.worldLandmarks && res.worldLandmarks[0];
  if(!l || !w) return null;
  const vis = i => l[i].visibility ?? 1;
  // 양쪽 중 잘 보이는 쪽(옆에서 찍으면 한쪽만 보여요)
  const sideVis = s => [J.sh, J.el, J.wr, J.hip, J.kn, J.an].reduce((t, p) => t + vis(p[s]), 0);
  const best = sideVis(0) >= sideVis(1) ? 0 : 1;
  const both = Math.min(sideVis(0), sideVis(1)) > 4.2;
  const A = (s, a, b, c) => ang3(w[a[s]], w[b[s]], w[c[s]]);
  const pick = (f, agg) => { if(!both) return f(best); const x = f(0), y = f(1); return agg === 'min' ? Math.min(x, y) : agg === 'max' ? Math.max(x, y) : (x + y) / 2; };
  const shM = mid(w[11], w[12]), hipM = mid(w[23], w[24]);
  const torso = sub(shM, hipM); // 엉덩이 → 어깨
  return {
    l, w, best, both, vis,
    knee:agg => pick(s => A(s, J.hip, J.kn, J.an), agg),
    elbow:agg => pick(s => A(s, J.sh, J.el, J.wr), agg),
    hip:agg => pick(s => A(s, J.sh, J.hip, J.kn), agg),
    abd:agg => pick(s => A(s, J.hip, J.sh, J.el), agg),
    line:knee => A(best, J.sh, J.hip, knee ? J.kn : J.an),
    // 몸통이 세로에서 얼마나 기울었나(세상 좌표 y는 아래가 +)
    lean:() => angV(torso, [0, -1, 0]),
    // 위팔이 몸통 옆에서 얼마나 벌어졌나(컬)
    drift:() => { const s = best; return angV(sub(w[J.el[s]], w[J.sh[s]]), sub(w[J.hip[s]], w[J.sh[s]])); },
    // 엉덩이가 어깨~발목 선보다 아래(처짐) +, 위(들림) -   (화면 좌표, y 아래가 +)
    sag:knee => { const s = best, a = l[J.sh[s]], b = l[knee ? J.kn[s] : J.an[s]], h = l[J.hip[s]]; const t = clamp((h.x - a.x) / ((b.x - a.x) || 1e-6), 0, 1); return h.y - (a.y + (b.y - a.y) * t); },
    // 정면일 때 무릎 사이 / 발목 사이(안으로 모이면 작아져요)
    valgus:() => { const kd = Math.abs(l[25].x - l[26].x), ad = Math.abs(l[27].x - l[28].x); return ad > .06 ? kd / ad : 1; },
    frontal:() => Math.abs(l[11].x - l[12].x) > .12,
    wristsUp:() => (l[15].y + l[16].y) / 2 < l[0].y,
    full:need => need.every(i => vis(i) > .5 && l[i].x > -.05 && l[i].x < 1.05 && l[i].y > -.05 && l[i].y < 1.1)
  };
}

/* ---------- 동작별 규칙 ----------
   m: 셀 값(관절 각도), agg: 양쪽을 어떻게 합칠지, rest: 돌아왔다고 볼 값, peak: 끝까지 갔다고 볼 값, part: 반만 간 값
   rest→peak→rest 한 번이 1회. good: 이만큼 가면 깊이 만점(못 가도 세고 '조금 더 깊게'로 안내). hold: 시간(초)으로 세는 동작. need: 화면에 꼭 보여야 하는 관절 */
const LEG = [23, 24, 25, 26, 27, 28], ARM = [11, 12, 13, 14, 15, 16], BODY = [11, 12, 23, 24, 25, 26, 27, 28];
const LOOSE = [11, 13, 15, 23, 25, 27, 12, 14, 16, 24, 26, 28];
export const RULES = {
  squat:{ m:'knee', rest:140, peak:125, good:108, part:133, need:LEG, any:true, checks:['valgus', 'leanSquat'], tip:'정면이나 비스듬히, 발끝까지 보이게 서요.' },
  goblet:{ m:'knee', rest:140, peak:125, good:108, part:133, need:LEG, any:true, checks:['valgus', 'leanSquat'], tip:'정면이나 비스듬히, 발끝까지 보이게 서요.' },
  squatbb:{ m:'knee', rest:140, peak:125, good:108, part:133, need:LEG, any:true, checks:['valgus', 'leanSquat'], tip:'비스듬히 옆에서 찍으면 깊이를 가장 잘 봐요.' },
  lunge:{ m:'knee', agg:'min', rest:145, peak:120, good:105, part:132, need:LEG, checks:['leanLunge'], tip:'옆에서 찍어요. 횟수는 한쪽 기준이에요.' },
  bulgarian:{ m:'knee', agg:'min', rest:145, peak:120, good:105, part:132, need:LEG, checks:['leanLunge'], tip:'옆에서 찍어요.' },
  pushup:{ m:'elbow', rest:145, peak:115, good:100, part:128, need:[11, 13, 15, 23, 12, 14, 16, 24], any:true, checks:['line'], tip:'폰을 옆 바닥에 세워 몸 옆모습이 다 보이게 해요.' },
  kneepush:{ m:'elbow', rest:145, peak:115, good:100, part:128, need:[11, 13, 15, 23, 12, 14, 16, 24], any:true, checks:['lineKnee'], tip:'옆에서 찍어요. 무릎부터 머리까지 보이게요.' },
  dbbench:{ m:'elbow', rest:145, peak:110, good:98, part:126, need:ARM, any:true, checks:[], tip:'옆이나 발 쪽에서 팔이 다 보이게 찍어요.' },
  benchbb:{ m:'elbow', rest:145, peak:110, good:98, part:126, need:ARM, any:true, checks:[], tip:'옆이나 발 쪽에서 팔이 다 보이게 찍어요.' },
  dbrow:{ m:'elbow', rest:145, peak:108, good:95, part:126, need:[12, 14, 16, 24], any:true, checks:[], tip:'옆에서, 당기는 팔이 보이게 찍어요.' },
  pullup:{ m:'elbow', rest:145, peak:98, good:85, part:120, need:ARM, checks:[], tip:'정면에서 철봉까지 보이게 찍어요.' },
  negpull:{ m:'elbow', rest:145, peak:98, good:85, part:120, need:ARM, checks:[], tip:'정면에서 철봉까지 보이게 찍어요.' },
  dbpress:{ m:'elbow', rest:105, peak:148, good:160, part:130, need:ARM, checks:['arch'], tip:'정면에서 머리 위까지 보이게 찍어요.' },
  ohp:{ m:'elbow', rest:105, peak:148, good:160, part:130, need:ARM, checks:['arch'], tip:'정면에서 머리 위까지 보이게 찍어요.' },
  curl:{ m:'elbow', rest:140, peak:75, good:60, part:105, need:[11, 13, 15, 12, 14, 16], any:true, checks:['drift'], tip:'정면이나 옆에서 팔이 다 보이게 찍어요. 허리까지 보이면 팔꿈치 고정도 봐 줘요.' },
  bbcurl:{ m:'elbow', rest:140, peak:75, good:60, part:105, need:[11, 13, 15, 12, 14, 16], any:true, checks:['drift'], tip:'정면이나 옆에서 팔이 다 보이게 찍어요. 허리까지 보이면 팔꿈치 고정도 봐 줘요.' },
  triext:{ m:'elbow', rest:80, peak:150, part:120, need:ARM, checks:[], tip:'옆에서 팔이 다 보이게 찍어요.' },
  lateral:{ m:'abd', rest:32, peak:68, good:78, part:52, need:ARM.concat([23, 24]), checks:['tooHigh'], tip:'정면에서 두 팔 끝까지 보이게 찍어요.' },
  jack:{ m:'abd', rest:45, peak:125, part:95, need:BODY.concat([13, 14, 15, 16]), checks:[], tip:'정면에서 팔을 올려도 손끝까지 보이게 2~3m 떨어져요.' },
  rdl:{ m:'hip', rest:160, peak:120, part:140, need:BODY, any:true, checks:['kneeBend'], tip:'옆에서 찍어요.' },
  deadlift:{ m:'hip', rest:160, peak:110, part:135, need:BODY, any:true, checks:[], tip:'옆에서 찍어요.' },
  kbswing:{ m:'hip', rest:160, peak:120, part:140, need:BODY, any:true, checks:[], tip:'옆에서 찍어요.' },
  bridge:{ m:'hip', rest:145, peak:162, part:153, need:[11, 23, 25, 27, 12, 24, 26, 28], any:true, checks:[], tip:'옆에서, 누운 몸 전체가 보이게 찍어요.' },
  crunch:{ m:'hip', rel:14, need:[11, 23, 25, 12, 24, 26], any:true, checks:[], tip:'옆에서 상체와 무릎이 보이게 찍어요.' },
  // 3D 시범이 아직 없는 기구 동작도 같은 관절 규칙으로 세요
  smithsq:{ m:'knee', rest:140, peak:125, good:108, part:133, need:LEG, any:true, checks:['valgus', 'leanSquat'], tip:'비스듬히 옆에서 발끝까지 보이게 찍어요.' },
  chestpress:{ m:'elbow', rest:145, peak:110, good:98, part:126, need:ARM, any:true, checks:[], tip:'옆에서 미는 팔이 다 보이게 찍어요.' },
  bbrow:{ m:'elbow', rest:145, peak:108, good:95, part:126, need:[11, 13, 15, 23, 12, 14, 16, 24], any:true, checks:[], tip:'옆에서 당기는 팔과 허리가 보이게 찍어요.' },
  legext:{ m:'knee', agg:'max', rest:115, peak:150, good:162, part:135, need:LEG, any:true, checks:[], tip:'옆에서 무릎과 발목이 보이게 찍어요.' },
  legcurl:{ m:'knee', agg:'min', rest:150, peak:105, good:90, part:128, need:LEG, any:true, checks:[], tip:'옆에서 무릎과 발목이 보이게 찍어요.' },
  kneeraise:{ m:'hip', rest:160, peak:115, good:100, part:140, need:[11, 23, 25, 12, 24, 26], any:true, checks:[], tip:'정면이나 옆에서 어깨부터 무릎까지 보이게 찍어요.' },
  // 12-10: 새 3D 시범 동작
  legraise:{ m:'hip', rest:155, peak:115, good:100, part:135, need:[11, 23, 25, 12, 24, 26], any:true, checks:[], tip:'옆에서, 누운 몸과 다리가 다 보이게 찍어요.' },
  deadbug:{ m:'knee', agg:'max', rest:120, peak:155, part:140, need:LEG, any:true, checks:[], tip:'옆에서, 누운 몸과 다리가 다 보이게 찍어요. 한 번 뻗을 때마다 세요.' },
  burpee:{ m:'lean', rest:25, peak:65, part:45, need:[11, 12, 23, 24], any:true, checks:[], tip:'옆에서 2~3m 떨어져 몸 전체가 보이게 찍어요.' },
  superman:{ m:'hip', rel:8, need:[11, 23, 25, 12, 24, 26], any:true, checks:[], tip:'옆 바닥에 폰을 세워 엎드린 몸 옆모습이 보이게 해요.' },
  climber:{ hold:true, need:[11, 23, 25, 12, 24, 26], any:true, checks:[], tip:'옆 바닥에 폰을 세워 몸 옆모습이 다 보이게 해요.' },
  hipopen:{ hold:true, need:[11, 23, 25, 12, 24, 26], any:true, checks:[], tip:'정면에서 앉은 몸 전체가 보이게 찍어요.' },
  hamstretch:{ hold:true, need:[11, 23, 25, 12, 24, 26], any:true, checks:[], tip:'옆에서 누운 몸과 든 다리가 보이게 찍어요.' },
  plank:{ hold:true, need:[11, 23, 27, 12, 24, 28], any:true, checks:['line'], tip:'옆 바닥에 폰을 세워 몸 옆모습이 다 보이게 해요.' },
  sideplank:{ hold:true, need:[11, 23, 27, 12, 24, 28], any:true, checks:[], tip:'정면에서 몸 전체가 보이게 해요.' }
};
export const hasRule = k => !!RULES[k];

// 고칠 점: 값 → 문제면 문구 키
const CUES = {
  valgus:'무릎이 안으로 모여요. 발끝 방향으로 밀어요', leanSquat:'가슴을 세워요', leanLunge:'상체를 세워요',
  sag:'허리가 처져요. 배에 힘을 줘요', pike:'엉덩이가 들렸어요. 몸을 일자로', arch:'허리를 젖히지 말아요', drift:'팔꿈치를 옆구리에 붙여요',
  tooHigh:'어깨 높이까지만 올려요', kneeBend:'무릎은 살짝만 굽혀요', depth:'조금 더 깊게', fast:'천천히, 내려갈 때 2초', frame:'몸 전체가 화면에 들어오게 해 주세요'
};
const CHECK = {
  valgus:(f, ph) => ph === 'down' && f.frontal() && f.valgus() < .78 ? 'valgus' : null,
  leanSquat:(f, ph) => ph === 'down' && f.lean() > 55 ? 'leanSquat' : null,
  leanLunge:(f, ph) => ph === 'down' && f.lean() > 28 ? 'leanLunge' : null,
  line:f => { const kn = f.vis(J.an[f.best]) < .5; return f.line(kn) < (kn ? 155 : 158) ? (f.sag(kn) > 0 ? 'sag' : 'pike') : null; },
  lineKnee:f => f.line(true) < 155 ? (f.sag(true) > 0 ? 'sag' : 'pike') : null,
  arch:f => f.lean() > 18 ? 'arch' : null,
  drift:f => f.vis(J.hip[f.best]) > .5 && f.drift() > 38 ? 'drift' : null,
  tooHigh:f => f.abd('max') > 125 ? 'tooHigh' : null,
  kneeBend:(f, ph) => ph === 'down' && f.knee() < 128 ? 'kneeBend' : null
};

/* ---------- 횟수 세기 ---------- */
function makeCounter(rule){
  const st = { phase:'up', reps:0, good:0, scores:[], issues:{}, cur:new Set(), seen:{}, t0:0, ext:null, base:null, hist:[], held:0, okHeld:0 };
  const toward = rule.rel ? 1 : Math.sign(rule.peak - rule.rest); // 끝 쪽으로 커지면 +1
  return {
    st,
    // 한 프레임: 값 v, 지금 보이는 문제들 probs. 돌려주는 값: 'rep' | 'partial' | null
    step(v, probs, now){
      if(rule.rel){ // 기준값에서 얼마나 움직였나(크런치)
        st.hist.push([now, v]); while(st.hist.length && now - st.hist[0][0] > 2500) st.hist.shift();
        if(st.phase === 'up') st.base = Math.max(...st.hist.map(h => h[1]));
        v = (st.base ?? v) - v; // 접을수록 +
      }
      const rest = rule.rel ? rule.rel * .35 : rule.rest, peak = rule.rel ? rule.rel : rule.peak, part = rule.rel ? rule.rel * .6 : rule.part;
      const tw = toward, pp = (x, th) => tw > 0 ? x >= th : x <= th; // pp: 끝 쪽으로 th를 넘었나
      // 문제는 연속 5프레임 넘게 보일 때만 그 회차에 넣어요(흔들림 무시)
      for(const k of Object.keys(st.seen)) if(!probs.includes(k)) st.seen[k] = 0;
      probs.forEach(k => { st.seen[k] = (st.seen[k] || 0) + 1; if(st.seen[k] > 5) st.cur.add(k); });
      if(st.phase === 'up'){
        if(pp(v, rest)){ st.phase = 'going'; st.t0 = now; st.ext = v; }
        return null;
      }
      st.ext = tw > 0 ? Math.max(st.ext, v) : Math.min(st.ext, v);
      if(pp(v, peak)) st.phase = 'down';
      if(!pp(v, rest)){ // 돌아옴
        const reached = st.phase === 'down', half = pp(st.ext, part), dur = (now - st.t0) / 1000;
        st.phase = 'up';
        if(!reached){ const r = half ? 'partial' : null; st.cur.clear(); return r; }
        if(dur < .9) st.cur.add('fast');
        if(rule.good != null && !pp(st.ext, rule.good)) st.cur.add('depth');
        const iss = [...st.cur]; st.cur.clear();
        const score = clamp(100 - iss.length * 15, 40, 100);
        st.reps++; st.scores.push(score); if(score >= 70) st.good++;
        iss.forEach(k => st.issues[k] = (st.issues[k] || 0) + 1);
        return { score, iss };
      }
      return null;
    },
    get phase(){ return st.phase; }
  };
}

/* ---------- 화면 ---------- */
const VOICE_KEY = 'gym.camVoice', OK_KEY = 'gym.camOk';
const NUM = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
function say(text){ try { if(localStorage.getItem(VOICE_KEY) === '0' || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'ko-KR'; u.rate = 1.1; speechSynthesis.speak(u); } catch(e){} }
const ICON = {
  x:'<path d="M6 6l12 12M18 6 6 18"/>', sound:'<path d="M4 10v4h4l5 4V6L8 10H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>',
  mute:'<path d="M4 10v4h4l5 4V6L8 10H4z"/><path d="m17 9 5 6M22 9l-5 6"/>', flip:'<path d="M4 8h13l-3-3M20 16H7l3 3"/>', swap:'<rect x="3" y="5" width="11" height="14" rx="2"/><rect x="15" y="9" width="6" height="8" rx="1.5"/>',
  cam:'<path d="M4 8h3l2-2h6l2 2h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', check:'<path d="m5 12 4.5 4.5L19 7"/>', lock:'<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'
};
const ico = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;

/* openFollow({k, name, target, unit:'회'|'초', setLabel, cues, onDone(result), onClose()})
   result: {reps, sec, score, good, issues:{키:횟수}, top:[문구...]} */
export async function openFollow(o){
  const rule = RULES[o.k]; if(!rule) throw new Error('이 동작은 아직 카메라로 셀 수 없어요');
  const hold = !!rule.hold, target = Math.max(1, +o.target || (hold ? 30 : 10));
  const el = document.createElement('div'); el.className = 'follow'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', `${o.name} 따라 하기`);
  el.innerHTML = `<header class="fw-top"><button class="fw-ib" data-a="close" aria-label="닫기">${ico('x')}</button><div class="fw-t"><b>${esc(o.name)}</b><small>${esc(o.setLabel || '')}</small></div>
      <button class="fw-ib" data-a="voice" aria-label="소리">${ico(localStorage.getItem(VOICE_KEY) === '0' ? 'mute' : 'sound')}</button></header>
    <div class="fw-stage">
      <div class="fw-cam"><video playsinline muted></video><canvas></canvas><div class="fw-msg"></div></div>
      <div class="fw-demo" title="눌러서 크게 보기"></div>
      <div class="fw-cue" hidden></div>
      <div class="fw-count"><b>0</b><span>/ ${target}${hold ? '초' : '회'}</span><small></small></div>
    </div>
    <footer class="fw-bot"><button class="fw-btn ghost" data-a="swap">${ico('swap')}<span>시범 크게</span></button><button class="fw-btn ghost" data-a="flip" hidden>${ico('flip')}<span>카메라 바꾸기</span></button><button class="fw-btn primary" data-a="end">${ico('check')}<span>세트 끝내기</span></button></footer>
    <div class="fw-sheet" hidden></div>`;
  document.body.appendChild(el); document.body.style.overflow = 'hidden'; document.body.classList.add('fw-open');
  const $ = s => el.querySelector(s);
  const video = $('video'), cv = $('canvas'), ctx = cv.getContext('2d'), msg = $('.fw-msg'), cue = $('.fw-cue'), cnt = $('.fw-count b'), sc = $('.fw-count small'), sheet = $('.fw-sheet');
  const S = { alive:true, stream:null, coach:null, raf:0, state:'intro', facing:'user', counter:makeCounter(rule), visT:0, cd:0, last:-1, cueT:0, cueK:'', sec:0, secT:0, started:0, warned:0 };
  const setMsg = (t, big) => { msg.innerHTML = t || ''; msg.classList.toggle('big', !!big); msg.hidden = !t; };
  const showCue = (k, good) => { const now = performance.now(); if(k === S.cueK && now - S.cueT < 2500) return; S.cueK = k; S.cueT = now; cue.hidden = false; cue.className = 'fw-cue ' + (good ? 'ok' : 'warn'); cue.textContent = good ? k : CUES[k]; clearTimeout(S.cueTm); S.cueTm = setTimeout(() => cue.hidden = true, 2200); if(!good) say(CUES[k]); };

  // 3D 시범(작은 창)
  createCoach($('.fw-demo')).then(c => { if(!S.alive){ c.dispose(); return; } S.coach = c; if(!c.play(o.k)){ c.dispose(); S.coach = null; $('.fw-demo').innerHTML = `<p class="fw-off"><b>${esc(o.name)}</b>3D 시범은 준비 중이에요. 카메라가 횟수와 자세를 봐 줘요.</p>`; } }).catch(() => { $('.fw-demo').innerHTML = '<p class="fw-off">3D 시범을 불러오지 못했어요</p>'; });

  function close(result){
    if(!S.alive) return; S.alive = false; cancelAnimationFrame(S.raf); clearTimeout(S.cueTm); clearInterval(S.autoT);
    S.stream && S.stream.getTracks().forEach(t => t.stop()); S.coach && S.coach.dispose();
    try { speechSynthesis.cancel(); } catch(e){}
    removeEventListener('keydown', onKey); el.remove(); document.body.style.overflow = ''; document.body.classList.remove('fw-open');
    if(result) o.onDone && o.onDone(result); else o.onClose && o.onClose();
  }
  const onKey = e => { if(e.key === 'Escape') close(); };
  addEventListener('keydown', onKey);

  el.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if(!b) { if(e.target.closest('.fw-demo') && !el.classList.contains('swap')) el.classList.add('swap'); return; }
    const a = b.dataset.a;
    if(a === 'close') close();
    if(a === 'voice'){ const off = localStorage.getItem(VOICE_KEY) === '0'; localStorage.setItem(VOICE_KEY, off ? '1' : '0'); b.innerHTML = ico(off ? 'sound' : 'mute'); }
    if(a === 'swap'){ el.classList.toggle('swap'); b.querySelector('span').textContent = el.classList.contains('swap') ? '내 모습 크게' : '시범 크게'; }
    if(a === 'flip'){ S.facing = S.facing === 'user' ? 'environment' : 'user'; startCam(); }
    if(a === 'end') finish();
    if(a === 'go') begin();
    if(a === 'again'){ clearInterval(S.autoT); S.counter = makeCounter(rule); S.sec = 0; S.cdShown = 0; sheet.hidden = true; cnt.textContent = '0'; sc.textContent = ''; S.state = 'frame'; S.visT = 0; loop(); }
    if(a === 'save') close(S.result);
  });

  /* 처음 한 번: 카메라·개인정보 안내 */
  function intro(){
    sheet.hidden = false;
    sheet.innerHTML = `<div class="fw-card"><h2>${ico('cam')}카메라로 자세 보기</h2>
      <p>3D 시범을 보면서 같이 움직이면, 카메라로 관절 위치를 찾아 <b>횟수</b>를 세고 <b>자세</b>를 바로잡아 드려요.</p>
      <ul><li>${ico('lock')}<span>영상은 이 기기 안에서만 관절을 찾는 데 쓰고 <b>저장하거나 서버로 보내지 않아요.</b> 남는 건 횟수와 자세 점수뿐이에요.</span></li>
        <li>${ico('check')}<span>${esc(rule.tip)}</span></li><li>${ico('check')}<span>폰은 2~3m 떨어진 곳에 세워 두고, 밝은 곳에서 해요.</span></li></ul>
      <p class="fw-small">브라우저가 카메라 허용을 물으면 <b>허용</b>을 눌러 주세요.</p>
      <div class="fw-row"><button class="fw-btn ghost" data-a="close">나중에</button><button class="fw-btn primary" data-a="go">${ico('cam')}카메라 켜기</button></div></div>`;
  }
  async function startCam(){
    S.stream && S.stream.getTracks().forEach(t => t.stop());
    S.stream = await openCamera(S.facing);
    if(!S.alive){ S.stream.getTracks().forEach(t => t.stop()); return; }
    video.srcObject = S.stream; await video.play().catch(() => {});
    el.classList.toggle('back', S.facing !== 'user');
    navigator.mediaDevices.enumerateDevices().then(d => { $('[data-a="flip"]').hidden = d.filter(x => x.kind === 'videoinput').length < 2; }).catch(() => {});
  }
  async function begin(){
    localStorage.setItem(OK_KEY, '1'); sheet.hidden = true; setMsg('<i class="fw-spin"></i>카메라와 자세 인식을 준비하고 있어요', true);
    try {
      await startCam();
      await landmarker();
    } catch(e){
      console.warn('카메라·자세 인식', e);
      setMsg(camErrorText(e), true);
      return;
    }
    if(!S.alive) return;
    S.state = 'frame'; setMsg(''); loop();
  }

  /* 뼈대 그리기 */
  const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32]];
  function draw(f, bad){
    const W = cv.width = cv.clientWidth * (devicePixelRatio > 1 ? 2 : 1), H = cv.height = cv.clientHeight * (devicePixelRatio > 1 ? 2 : 1);
    ctx.clearRect(0, 0, W, H); if(!f) return;
    // object-fit: cover 계산
    const vw = video.videoWidth || 4, vh = video.videoHeight || 3, s = Math.max(W / vw, H / vh), ox = (W - vw * s) / 2, oy = (H - vh * s) / 2;
    const mirror = S.facing === 'user';
    const P = i => { const p = f.l[i]; let x = ox + p.x * vw * s; if(mirror) x = W - x; return [x, oy + p.y * vh * s]; };
    const badJ = new Set(); bad.forEach(k => ({ valgus:[25, 26], leanSquat:[11, 12, 23, 24], leanLunge:[11, 12, 23, 24], sag:[23, 24], pike:[23, 24], arch:[11, 12, 23, 24], drift:[13, 14], tooHigh:[13, 14, 15, 16], kneeBend:[25, 26] }[k] || []).forEach(j => badJ.add(j)));
    const o = { P, vis:f.vis, bones:BONES, joints:[11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28], warn:badJ, head:0 };
    if(/[?&]skin=old/.test(location.search)) return drawOld(ctx, o);
    // 세는 관절 옆에 지금 각도를 유리 칩으로
    const at = { knee:J.kn, elbow:J.el, hip:J.hip, abd:J.sh }[rule.m];
    if(at && !rule.hold){ try { o.chip = { at:at[f.best], text:Math.round(f[rule.m](rule.agg)) + '°', warn:bad.length > 0 }; } catch(e){} }
    drawSkeleton(ctx, o);
  }

  async function loop(){
    if(!S.alive || S.state === 'done') return;
    S.raf = requestAnimationFrame(loop);
    if(video.readyState < 2 || video.currentTime === S.last) return;
    S.last = video.currentTime;
    const lm = await landmarker(); const now = performance.now();
    let res; try { res = lm.detectForVideo(video, now); } catch(e){ return; }
    const f = frameOf(res);
    // any: 옆에서 찍을 때는 한쪽(왼쪽=홀수, 오른쪽=짝수 번호) 관절만 보여도 돼요
    const seen = f && (rule.any ? f.full(rule.need.filter(i => i % 2 === 1)) || f.full(rule.need.filter(i => i % 2 === 0)) : f.full(rule.need));
    // 잠깐 가려지는 건(덤벨·팔이 겹침) 0.7초(운동 중엔 1.5초)까지 봐줘요
    if(seen) S.lostT = 0; else if(!S.lostT) S.lostT = now;
    el.dataset.miss = f && !seen ? rule.need.filter(i => !(f.vis(i) > .5) || f.l[i].y > 1.1 || f.l[i].x < -.05 || f.l[i].x > 1.05).join(',') : ''; // 점검용
    const visible = seen || (f && S.lostT && now - S.lostT < (S.state === 'go' ? 1500 : 700));
    if(S.state === 'frame' || S.state === 'count'){
      draw(f, []);
      if(!visible){ S.visT = 0; if(S.state === 'count'){ S.state = 'frame'; } setMsg(f ? '몸이 다 보이도록 조금 더 뒤로 가 주세요<small>' + esc(rule.tip) + '</small>' : '화면 안으로 들어와 주세요<small>' + esc(rule.tip) + '</small>', true); return; }
      if(S.state === 'frame'){ S.visT = S.visT || now; setMsg('좋아요, 그대로 있어요', true); if(now - S.visT > 900){ S.state = 'count'; S.cd = now; } return; }
      const left = 3 - Math.floor((now - S.cd) / 1000);
      if(left > 0){ if(left !== S.cdShown){ S.cdShown = left; say(String(left)); } setMsg(`<span class="fw-cd">${left}</span>시범과 같이 시작해요`, true); return; }
      S.state = 'go'; S.started = now; S.secT = now; setMsg(''); say('시작'); S.coach && S.coach.seek(0);
      return;
    }
    // 운동 중
    if(!visible){ draw(f, []); if(now - S.warned > 4000){ S.warned = now; showCue('frame'); } return; }
    const probs = []; for(const c of rule.checks) { const r = CHECK[c](f, S.counter.phase); if(r) probs.push(r); }
    draw(f, probs);
    if(hold){
      const ok = !probs.length, dt = (now - S.secT) / 1000; S.secT = now;
      if(ok){ S.sec += dt; S.counter.st.okHeld += dt; } S.counter.st.held += dt;
      probs.forEach(k => showCue(k));
      const s = Math.floor(S.sec); if(s !== +cnt.textContent){ cnt.textContent = s; if(s > 0 && s % 10 === 0) say(s + '초'); }
      sc.textContent = `바른 자세 ${Math.round(100 * S.counter.st.okHeld / Math.max(1, S.counter.st.held))}%`;
      if(S.sec >= target) finish();
      return;
    }
    const val = f[rule.m](rule.agg); el.dataset.v = Math.round(val); // 점검용
    const r = S.counter.step(val, probs, now);
    if(S.counter.phase !== 'up') probs.forEach(k => showCue(k));
    if(r === 'partial'){ showCue('depth'); }
    else if(r){
      const n = S.counter.st.reps; cnt.textContent = n; cnt.parentNode.classList.remove('pop'); void cnt.offsetWidth; cnt.parentNode.classList.add('pop');
      say(NUM[n] || String(n)); if(r.iss.includes('depth')) showCue('depth'); else if(!r.iss.length && n % 3 === 0) showCue('좋아요, 그대로!', true);
      const avg = Math.round(S.counter.st.scores.reduce((a, b) => a + b, 0) / n); sc.textContent = `자세 ${avg}점`;
      navigator.vibrate && navigator.vibrate(25);
      if(n >= target) setTimeout(finish, 500);
    }
  }

  function finish(){
    if(S.state === 'done' || !S.alive) return;
    const c = S.counter.st;
    if(S.state !== 'go' || (!hold && !c.reps) || (hold && S.sec < 1)){ close(); return; }
    S.state = 'done'; cancelAnimationFrame(S.raf);
    const reps = hold ? Math.round(S.sec) : c.reps;
    const score = hold ? Math.round(100 * c.okHeld / Math.max(1, c.held)) : Math.round(c.scores.reduce((a, b) => a + b, 0) / c.reps);
    const top = Object.entries(c.issues).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => ({ k, n, t:CUES[k] }));
    S.result = { reps, sec:hold ? reps : 0, score, good:hold ? Math.round(c.okHeld) : c.good, issues:c.issues, top:top.map(x => x.t) };
    say(`${reps}${hold ? '초' : '회'}, 자세 ${score}점`);
    const grade = score >= 90 ? '아주 좋아요' : score >= 75 ? '좋아요' : score >= 60 ? '조금만 다듬어요' : '천천히 다시 해 봐요';
    sheet.hidden = false;
    sheet.innerHTML = `<div class="fw-card"><h2>세트 끝, ${grade}</h2>
      <div class="fw-res"><div><small>${hold ? '버틴 시간' : '횟수'}</small><b>${reps}<em>${hold ? '초' : '회'}</em></b></div><div><small>자세 점수</small><b>${score}<em>점</em></b></div><div><small>${hold ? '바른 자세' : '바른 자세 횟수'}</small><b>${S.result.good}<em>${hold ? '초' : '회'}</em></b></div></div>
      ${top.length ? `<h3>다음 세트에서 고칠 점</h3><ul>${top.map(x => `<li>${ico('check')}<span>${esc(x.t)} <em>${hold ? '' : x.n + '회'}</em></span></li>`).join('')}</ul>` : '<p>고칠 점 없이 깔끔했어요.</p>'}
      <div class="fw-row"><button class="fw-btn ghost" data-a="again">다시 하기</button><button class="fw-btn primary" data-a="save">${ico('check')}<span>${esc(o.saveLabel || '기록하기')}</span></button></div></div>`;
    // 자세 도우미로 이어서 할 때는 몇 초 뒤 저절로 저장하고 다음으로 넘어가요(다시 하기를 누르면 멈춰요)
    if(o.auto){ let n = 4; const lab = sheet.querySelector('[data-a="save"] span'), base = lab.textContent;
      const tickA = () => { lab.textContent = `${base} (${n})`; if(n-- <= 0){ clearInterval(S.autoT); close(S.result); } };
      tickA(); S.autoT = setInterval(tickA, 1000); }
  }

  if(localStorage.getItem(OK_KEY) === '1') begin(); else intro();
  return { close };
}
