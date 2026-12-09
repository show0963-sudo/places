// 결과 화면 공용 조각: 점수가 0부터 올라가고, 내 최고 기록과 비교해서 "새 기록!" 또는 "최고까지 얼마" 를 보여 줘요
// 쓰는 법: ResultKit.show($('rScore'), 이번 점수, 이전 최고(없으면 0))
(function(){
  const css = `.rk-cmp{display:flex;justify-content:center;align-items:center;gap:8px;margin:-2px 0 10px;font:600 13px Pretendard Variable,Pretendard,sans-serif;color:rgba(23,23,26,.6)}
.rk-new{position:relative;overflow:hidden;padding:5px 12px;border-radius:999px;font-weight:800;color:#5A3B00;background:linear-gradient(135deg,#FFE08A,#FFB800);box-shadow:0 6px 16px -6px rgba(255,170,0,.7);animation:rk-pop .5s cubic-bezier(.2,1.6,.4,1) both}
.rk-new::after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 30%,rgba(255,255,255,.75) 50%,transparent 70%);transform:translateX(-120%);animation:rk-shine 1.6s .4s ease-in-out infinite}
.rk-up{color:#1E7A3A;font-weight:700}.rk-gap b{color:#17171A}
@keyframes rk-pop{0%{transform:scale(.4);opacity:0}100%{transform:scale(1);opacity:1}}@keyframes rk-shine{to{transform:translateX(120%)}}
#scrEnd #rankSubmit .gr-card{box-shadow:inset 0 0 0 2px rgba(0,122,255,.35)}
@media (prefers-color-scheme:dark){.rk-cmp{color:rgba(242,242,247,.65)}.rk-gap b{color:#F2F2F7}}`;
  let added = false;
  window.ResultKit = {
    show(el, score, prev, hostEl){
      if(!el) return;
      if(!added){ const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); added = true; }
      score = Math.round(score || 0); prev = Math.round(prev || 0);
      const t0 = performance.now(), D = 900, step = t => { const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(score * e).toLocaleString(); if(k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
      const host = hostEl || el.closest('.score-line') || el.parentElement; let box = host.nextElementSibling;
      if(!box || !box.classList.contains('rk-cmp')){ box = document.createElement('div'); box.className = 'rk-cmp'; host.after(box); }
      box.innerHTML = '';
      if(score <= 0){ box.hidden = true; return; } box.hidden = false;
      setTimeout(() => {
        if(score > prev) box.innerHTML = prev > 0 ? `<span class="rk-new">새 기록!</span><span class="rk-up">+${(score - prev).toLocaleString()}</span>` : '<span class="rk-new">첫 기록!</span>';
        else box.innerHTML = `<span class="rk-gap">내 최고 <b>${prev.toLocaleString()}</b> · ${(prev - score).toLocaleString()}점 남았어요</span>`;
      }, D);
    },
  };
})();
