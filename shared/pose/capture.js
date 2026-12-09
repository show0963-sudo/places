/* 자세 맞추면 저절로 찍히는 전신 사진(옷장 사진 피팅 등에서 써요)
   카메라 영상 위에 유리 구슬 뼈대를 그리고, 전신·거리·정면·가운데·똑바로를 칩으로 알려 줘요.
   모두 맞으면 3초 세고 찍어요. 영상은 이 기기 안에서만 보고, 찍은 사진만 onShot으로 넘겨요.
   openPoseCapture({ title, sub, facing:'user'|'environment', onShot(blob), onClose() }) */
import { landmarker, openCamera, camErrorText } from './mp.js';
import { drawSkeleton } from './skin.js';

const CSS = `
.pcap{position:fixed;inset:0;z-index:9999;background:#0b0d14;color:#fff;display:flex;flex-direction:column;font-family:Pretendard Variable,Pretendard,-apple-system,sans-serif}
.pcap *{box-sizing:border-box}
.pcap-top{display:flex;align-items:center;gap:12px;padding:12px 14px}
.pcap-top b{font-size:17px;display:block}.pcap-top small{color:rgba(255,255,255,.65);font-size:13px}
.pcap-ib{width:42px;height:42px;border-radius:50%;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.1);color:#fff;display:grid;place-items:center;cursor:pointer;flex:none}
.pcap-ib svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.pcap-stage{position:relative;flex:1;min-height:0;margin:0 12px;border-radius:22px;overflow:hidden;background:#000}
.pcap-stage video,.pcap-stage canvas,.pcap-stage img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.pcap-stage.mirror video,.pcap-stage.mirror canvas{transform:scaleX(-1)}
.pcap-stage img{object-fit:contain;background:#000}
.pcap-frame{position:absolute;left:50%;top:6%;bottom:6%;aspect-ratio:9/19;transform:translateX(-50%);border:2px dashed rgba(255,255,255,.35);border-radius:120px 120px 28px 28px;pointer-events:none;transition:border-color .2s}
.pcap-frame.ok{border-color:rgba(48,209,88,.85);border-style:solid}
.pcap-chips{position:absolute;left:12px;right:12px;top:12px;display:flex;flex-wrap:wrap;gap:6px}
.pcap-chip{display:inline-flex;align-items:center;gap:7px;padding:7px 12px 7px 10px;border-radius:999px;font-size:13px;font-weight:600;background:rgba(28,30,40,.5);-webkit-backdrop-filter:blur(16px) saturate(1.4);backdrop-filter:blur(16px) saturate(1.4);border:1px solid rgba(255,255,255,.24)}
.pcap-chip i{width:8px;height:8px;border-radius:50%;background:#FF9F0A;box-shadow:0 0 8px #FF9F0A}
.pcap-chip.ok i{background:#30D158;box-shadow:0 0 8px #30D158}
.pcap-msg{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);max-width:calc(100% - 24px);padding:12px 18px;border-radius:18px;font-size:16px;font-weight:700;text-align:center;background:rgba(28,30,40,.55);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,.26)}
.pcap-msg small{display:block;font-weight:500;font-size:13px;color:rgba(255,255,255,.7);margin-top:3px}
.pcap-cd{position:absolute;inset:0;display:grid;place-items:center;font-size:120px;font-weight:800;text-shadow:0 6px 30px rgba(0,0,0,.5);pointer-events:none}
.pcap-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;transition:opacity .35s}
.pcap-bot{display:flex;gap:10px;justify-content:center;align-items:center;padding:14px 12px calc(14px + env(safe-area-inset-bottom))}
.pcap-btn{height:48px;padding:0 22px;border-radius:999px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.12);color:#fff;font:600 15px Pretendard Variable,Pretendard,sans-serif;cursor:pointer;display:inline-flex;align-items:center;gap:8px}
.pcap-btn.primary{background:#0A84FF;border-color:#0A84FF}
.pcap-shut{width:68px;height:68px;border-radius:50%;border:4px solid #fff;background:rgba(255,255,255,.18);cursor:pointer}
.pcap-shut:active{transform:scale(.94)}
`;
const ICO = { x:'<path d="M6 6l12 12M18 6 6 18"/>', flip:'<path d="M4 8h13l-3-3M20 16H7l3 3"/>' };
const ico = k => `<svg viewBox="0 0 24 24">${ICO[k]}</svg>`;
const D = 180 / Math.PI;
const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32]];
const JOINTS = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];

/* 한 장면 점검: 필요한 것(need)이 모두 맞아야 찍어요. 팔 벌리기는 도움말만 */
export function checkFullBody(l){
  const v = i => l[i].visibility ?? 1, mid = (a, b) => ({ x:(l[a].x + l[b].x) / 2, y:(l[a].y + l[b].y) / 2 });
  const top = Math.min(l[0].y, l[7].y, l[8].y) - .06, bot = Math.max(l[27].y, l[28].y, l[31]?.y ?? 0, l[32]?.y ?? 0) + .02;
  const seen = [0, 11, 12, 23, 24, 25, 26, 27, 28].every(i => v(i) > .5);
  const inFrame = top > -.01 && bot < 1.01;
  const h = bot - top, sh = mid(11, 12), hp = mid(23, 24), sw = Math.abs(l[11].x - l[12].x), torso = Math.abs(hp.y - sh.y) || 1e-3;
  const front = sw / torso > .42;
  const center = hp.x > .3 && hp.x < .7;
  const lean = Math.abs(Math.atan2(sh.x - hp.x, hp.y - sh.y) * D), level = Math.abs(l[11].y - l[12].y) / (sw || 1e-3);
  const straight = lean < 7 && level < .12;
  const arm = s => { const S = l[s ? 12 : 11], E = l[s ? 14 : 13], H = l[s ? 24 : 23]; const a = Math.atan2(E.x - S.x, E.y - S.y), b = Math.atan2(H.x - S.x, H.y - S.y); return Math.abs((a - b) * D); };
  const arms = Math.min(arm(0), arm(1));
  const size = !seen || !inFrame ? null : h > .97 ? 'far' : h < .58 ? 'near' : 'ok';
  const items = [
    { k:'full', n:'머리부터 발끝까지', ok:seen && inFrame, tip:!seen ? '몸 전체가 보이게 뒤로 가 주세요' : '머리와 발끝이 화면 안에 들어오게 해 주세요' },
    { k:'size', n:'알맞은 거리', ok:size === 'ok', tip:size === 'near' ? '조금 더 가까이 와 주세요' : '조금 더 뒤로 가 주세요' },
    { k:'front', n:'정면', ok:front, tip:'몸을 카메라 쪽으로 돌려 정면으로 서 주세요' },
    { k:'center', n:'가운데', ok:center, tip:hp.x <= .3 ? '화면 가운데로 조금 옮겨 주세요' : '화면 가운데로 조금 옮겨 주세요' },
    { k:'straight', n:'똑바로', ok:straight, tip:'어깨를 펴고 똑바로 서 주세요' },
    { k:'arms', n:'팔 살짝 벌리기', ok:arms > 8 && arms < 50, soft:true, tip:arms <= 8 ? '팔을 몸에서 살짝 떼면 옷이 더 정확해요' : '팔을 조금 내려 주세요' }
  ];
  return { items, ready:items.filter(x => !x.soft).every(x => x.ok) };
}

export async function openPoseCapture(o = {}){
  if(!document.getElementById('pcap-css')){ const st = document.createElement('style'); st.id = 'pcap-css'; st.textContent = CSS; document.head.appendChild(st); }
  const el = document.createElement('div'); el.className = 'pcap'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<div class="pcap-top"><button class="pcap-ib" data-a="close" aria-label="닫기">${ico('x')}</button><div style="flex:1;min-width:0"><b>${o.title || '전신 사진 찍기'}</b><small>${o.sub || '자세가 맞으면 3초 뒤 저절로 찍혀요'}</small></div><button class="pcap-ib" data-a="flip" aria-label="카메라 바꾸기">${ico('flip')}</button></div>
    <div class="pcap-stage"><video playsinline muted></video><canvas></canvas><div class="pcap-frame"></div><div class="pcap-chips"></div><div class="pcap-msg">카메라와 자세 인식을 준비하고 있어요</div><div class="pcap-cd" hidden></div><div class="pcap-flash"></div></div>
    <div class="pcap-bot"><button class="pcap-shut" data-a="shot" aria-label="지금 찍기"></button></div>`;
  document.body.appendChild(el); document.body.style.overflow = 'hidden';
  const $ = s => el.querySelector(s), video = $('video'), cv = $('canvas'), ctx = cv.getContext('2d'), stage = $('.pcap-stage'), msg = $('.pcap-msg'), chips = $('.pcap-chips'), cd = $('.pcap-cd'), frame = $('.pcap-frame');
  const S = { alive:true, facing:o.facing || 'user', stream:null, raf:0, last:-1, okT:0, cdT:0, shot:null, ui:0 };
  const setMsg = h => { msg.hidden = !h; msg.innerHTML = h || ''; };
  function stop(){ cancelAnimationFrame(S.raf); if(S.stream) S.stream.getTracks().forEach(t => t.stop()); S.stream = null; }
  function close(){ if(!S.alive) return; S.alive = false; stop(); el.remove(); document.body.style.overflow = ''; o.onClose && o.onClose(); }
  async function start(){
    stop(); stage.classList.toggle('mirror', S.facing === 'user');
    try { S.stream = await openCamera(S.facing); video.srcObject = S.stream; await video.play().catch(() => {}); await landmarker(); }
    catch(e){ console.warn('전신 촬영', e); setMsg(camErrorText(e)); return; }
    if(!S.alive) return; setMsg('화면 안으로 들어와 주세요'); loop();
  }
  function grab(){
    const c = document.createElement('canvas'), w = video.videoWidth, h = video.videoHeight; c.width = w; c.height = h;
    const g = c.getContext('2d'); if(S.facing === 'user'){ g.translate(w, 0); g.scale(-1, 1); } g.drawImage(video, 0, 0, w, h);
    return new Promise(r => c.toBlob(r, 'image/jpeg', .9));
  }
  async function shoot(){
    if(S.shot || !S.stream) return; S.shot = 'busy'; cd.hidden = true;
    const f = $('.pcap-flash'); f.style.opacity = '.85'; setTimeout(() => f.style.opacity = '0', 120);
    const blob = await grab(); S.shot = blob; stop(); el.dataset.shot = '1'; // 점검용
    const url = URL.createObjectURL(blob); const img = document.createElement('img'); img.src = url; img.alt = '찍은 사진'; stage.appendChild(img);
    chips.innerHTML = ''; frame.hidden = true; setMsg('');
    $('.pcap-bot').innerHTML = `<button class="pcap-btn" data-a="again">다시 찍기</button><button class="pcap-btn primary" data-a="use">이 사진 쓰기</button>`;
  }
  function loop(){
    if(!S.alive || !S.stream) return; S.raf = requestAnimationFrame(loop);
    if(video.readyState < 2 || video.currentTime === S.last) return; S.last = video.currentTime;
    landmarker().then(lm => {
      if(!S.alive || S.shot) return;
      const now = performance.now(); let res; try { res = lm.detectForVideo(video, now); } catch(e){ return; }
      const W = cv.width = cv.clientWidth * (devicePixelRatio > 1 ? 2 : 1), H = cv.height = cv.clientHeight * (devicePixelRatio > 1 ? 2 : 1);
      ctx.clearRect(0, 0, W, H);
      const l = res.landmarks && res.landmarks[0];
      if(!l){ S.okT = 0; S.cdT = 0; cd.hidden = true; frame.classList.remove('ok'); if(now - S.ui > 300){ S.ui = now; chips.innerHTML = ''; setMsg('화면 안으로 들어와 주세요<small>폰을 허리 높이에 세우고 2~3m 떨어져요</small>'); } return; }
      const vw = video.videoWidth || 4, vh = video.videoHeight || 3, s = Math.max(W / vw, H / vh), ox = (W - vw * s) / 2, oy = (H - vh * s) / 2;
      const r = checkFullBody(l);
      drawSkeleton(ctx, { P:i => [ox + l[i].x * vw * s, oy + l[i].y * vh * s], vis:i => l[i].visibility ?? 1, bones:BONES, joints:JOINTS, ok:r.ready });
      frame.classList.toggle('ok', r.ready);
      // 잠깐 흔들려 한두 장 어긋나는 건 0.4초까지 봐줘요
      if(r.ready){ S.okT = S.okT || now; S.badT = 0; } else { S.badT = S.badT || now; if(now - S.badT > 400){ S.okT = 0; S.cdT = 0; cd.hidden = true; } }
      const ready = r.ready || (S.okT && now - S.badT <= 400);
      if(ready && S.okT && now - S.okT > 800){ S.cdT = S.cdT || now; const left = 3 - Math.floor((now - S.cdT) / 1000); if(left <= 0){ shoot(); return; } cd.hidden = false; cd.textContent = left; }
      if(now - S.ui > 250){ S.ui = now;
        chips.innerHTML = r.items.map(x => `<span class="pcap-chip ${x.ok ? 'ok' : ''}"><i></i>${x.n}</span>`).join('');
        const bad = r.items.find(x => !x.ok && !x.soft), soft = r.items.find(x => !x.ok && x.soft);
        setMsg(bad ? bad.tip : r.ready && S.cdT ? '그대로 멈춰요' + (soft ? `<small>${soft.tip}</small>` : '') : '좋아요' + (soft ? `<small>${soft.tip}</small>` : ''));
        el.dataset.state = r.ready ? 'ready' : (bad ? bad.k : ''); // 점검용
      }
    });
  }
  el.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if(!a) return; const k = a.dataset.a;
    if(k === 'close') close();
    else if(k === 'flip'){ S.facing = S.facing === 'user' ? 'environment' : 'user'; start(); }
    else if(k === 'shot') shoot();
    else if(k === 'again'){ S.shot = null; S.okT = 0; S.cdT = 0; delete el.dataset.shot; stage.querySelector('img')?.remove(); frame.hidden = false; $('.pcap-bot').innerHTML = '<button class="pcap-shut" data-a="shot" aria-label="지금 찍기"></button>'; start(); }
    else if(k === 'use'){ const b = S.shot; if(b instanceof Blob){ S.alive = false; stop(); el.remove(); document.body.style.overflow = ''; o.onShot && o.onShot(b); } }
  });
  start();
  return { close };
}
