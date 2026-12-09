// 멈춤 화면 공용 조각: "다음 업적" 카드(받은 수·막대·아직 못 받은 업적 2개)
// 쓰는 법: el.innerHTML = PauseKit.goals(ACH 목록, save.ach)   (ACH는 {id,name,desc} 배열)
(function(){
  const css = `.pk-goal{margin:10px 0 12px;padding:12px 14px;border-radius:16px;background:rgba(255,255,255,.55);box-shadow:inset 0 0 0 1px rgba(0,0,0,.06);text-align:left}
.pk-goal .pk-h{display:flex;align-items:center;gap:8px;font:700 13px Pretendard Variable,Pretendard,sans-serif;color:#17171A}.pk-goal .pk-h small{margin-left:auto;font-weight:600;color:rgba(23,23,26,.55)}
.pk-goal .pk-bar{height:5px;border-radius:99px;background:rgba(0,0,0,.08);overflow:hidden;margin:8px 0 8px}.pk-goal .pk-bar i{display:block;height:100%;background:linear-gradient(90deg,#FFD23F,#FF9500)}
.pk-goal ul{list-style:none;margin:0;padding:0;display:grid;gap:6px}.pk-goal li{display:flex;gap:8px;align-items:flex-start;font:500 12px/1.4 Pretendard Variable,Pretendard,sans-serif;color:rgba(23,23,26,.7)}
.pk-goal li b{display:block;font-size:13px;color:#17171A}.pk-goal li .pk-m{flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:rgba(0,0,0,.07);font-size:11px;font-weight:800;color:rgba(23,23,26,.5)}
@media (prefers-color-scheme:dark){.pk-goal{background:rgba(255,255,255,.08)}.pk-goal .pk-h,.pk-goal li b{color:#F2F2F7}.pk-goal .pk-h small,.pk-goal li{color:rgba(242,242,247,.65)}}`;
  let added = false;
  const esc = t => String(t).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  window.PauseKit = {
    goals(ACH, have){
      if(!added){ const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); added = true; }
      have = have || {}; const got = ACH.filter(a => have[a.id]).length, left = ACH.filter(a => !have[a.id]).slice(0, 2);
      return `<div class="pk-goal"><div class="pk-h">업적 ${got}/${ACH.length}<small>${left.length ? '다음에 노려 볼 업적' : '모두 받았어요'}</small></div><div class="pk-bar"><i style="width:${Math.round(got / Math.max(1, ACH.length) * 100)}%"></i></div>`
        + (left.length ? `<ul>${left.map(a => `<li><span class="pk-m">?</span><div><b>${esc(a.name)}</b>${esc(a.desc)}</div></li>`).join('')}</ul>` : '') + '</div>';
    },
  };
})();
