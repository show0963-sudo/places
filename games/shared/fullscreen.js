/* 게임 최대화 단추: 모든 게임 공통
   - 전체 화면이 되는 기기(안드로이드·PC·아이패드)는 진짜 전체 화면 + 가로로 돌리면 가로 화면 그대로
   - 아이폰처럼 전체 화면이 안 되는 기기에서 누크 OS 안 창으로 열렸으면 OS 쪽 막대를 숨겨 화면을 꽉 채워요
   - 둘 다 안 되면 단추를 숨겨요(홈 화면에 추가하면 앱처럼 꽉 찬 화면이에요) */
(function () {
  'use strict';
  if (window.__nookFs) return; window.__nookFs = 1;
  var d = document, de = d.documentElement;
  var canFs = !!(de.requestFullscreen || de.webkitRequestFullscreen) && (d.fullscreenEnabled !== false && d.webkitFullscreenEnabled !== false);
  var inFrame = false; try { inFrame = window.top !== window && window.top.location.origin === location.origin; } catch (e) {}
  var standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (!canFs && !inFrame) return;
  if (!canFs && standalone) return;
  var css = d.createElement('style');
  css.textContent = '.nfs-btn{position:fixed;z-index:9999;left:calc(10px + env(safe-area-inset-left));bottom:calc(10px + env(safe-area-inset-bottom));width:38px;height:38px;border-radius:12px;border:1px solid rgba(255,255,255,.6);background:rgba(255,255,255,.62);-webkit-backdrop-filter:blur(14px) saturate(1.6);backdrop-filter:blur(14px) saturate(1.6);box-shadow:0 6px 18px -8px rgba(0,0,0,.35);display:grid;place-items:center;color:#1C1C1E;cursor:pointer;opacity:.72;transition:opacity .2s,transform .15s;padding:0}'
    + '.nfs-btn:hover,.nfs-btn:focus-visible{opacity:1}.nfs-btn:active{transform:scale(.94)}.nfs-btn svg{width:20px;height:20px}'
    + '.nfs-tip{position:fixed;z-index:9999;left:calc(56px + env(safe-area-inset-left));bottom:calc(14px + env(safe-area-inset-bottom));background:rgba(28,28,30,.86);color:#fff;font:600 12.5px/1.3 Pretendard,system-ui,sans-serif;padding:7px 10px;border-radius:10px;pointer-events:none;opacity:0;transition:opacity .25s}'
    + '.nfs-tip.on{opacity:1}@media (prefers-color-scheme:dark){.nfs-btn{background:rgba(44,44,46,.62);color:#fff;border-color:rgba(255,255,255,.14)}}';
  // 폰 가로 화면: 첫 화면은 제목 왼쪽·메뉴 오른쪽 두 칸, 긴 창은 안에서 스크롤
  css.textContent += '@media (orientation:landscape) and (max-height:520px){'
    + '.screen{overflow-y:auto;padding-left:calc(env(safe-area-inset-left) + 20px);padding-right:calc(env(safe-area-inset-right) + 20px)}'
    + '.title-wrap{width:min(900px,100%);display:grid;grid-template-columns:1.1fr 1fr;align-items:center;column-gap:32px;row-gap:8px;height:auto;margin:auto 0}'
    + '.title-wrap>.logo{grid-column:1}.title-wrap>.menu{grid-column:2;grid-row:1/span 3;gap:8px}.title-wrap>:not(.menu):not(.logo){grid-column:1;justify-self:start}'
    + '.title-wrap .logo h1{font-size:clamp(30px,9vh,44px);margin:2px 0 6px}.title-wrap .logo p{font-size:13.5px}'
    + '.title-wrap .btn.big{padding-top:12px;padding-bottom:12px}'
    + '.sheet{max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px);overflow-y:auto}'
    + '.nfs-btn.br{bottom:calc(8px + env(safe-area-inset-bottom))}}'
    + '.nfs-btn.br{left:auto;right:calc(10px + env(safe-area-inset-right))}.nfs-tip.br{left:auto;right:calc(56px + env(safe-area-inset-right))}';
  var me = d.currentScript, pos = me && me.getAttribute('data-pos');
  d.head.appendChild(css);
  var ICON_MAX = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
  var ICON_MIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';
  var b = d.createElement('button'); b.type = 'button'; b.className = 'nfs-btn';
  var tip = d.createElement('div'); tip.className = 'nfs-tip';
  var maxed = false;
  function isFs() { return !!(d.fullscreenElement || d.webkitFullscreenElement); }
  function paint() {
    var on = canFs ? isFs() : maxed;
    b.innerHTML = on ? ICON_MIN : ICON_MAX;
    b.setAttribute('aria-label', on ? '작은 화면으로' : '최대화'); b.title = on ? '작은 화면으로' : '최대화(전체 화면)';
  }
  function say(t) { tip.textContent = t; tip.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(function () { tip.classList.remove('on'); }, 2200); }
  function fire() { setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 60); setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 400); }
  b.addEventListener('click', function (e) {
    e.stopPropagation();
    if (canFs) {
      if (isFs()) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
      var p = (de.requestFullscreen || de.webkitRequestFullscreen).call(de, { navigationUI: 'hide' });
      if (p && p.then) p.then(function () { say('폰은 가로로 돌리면 가로 화면으로 바뀌어요'); }).catch(function () { say('이 브라우저는 전체 화면을 막았어요'); });
      return;
    }
    maxed = !maxed;
    window.parent.postMessage({ type: 'nook:room', event: 'max', on: maxed }, location.origin);
    paint(); fire();
  });
  // 게임 키 입력과 겹치지 않게 단추에 포커스가 남지 않도록
  b.addEventListener('mouseup', function () { b.blur(); });
  d.addEventListener('fullscreenchange', function () { paint(); fire(); });
  d.addEventListener('webkitfullscreenchange', function () { paint(); fire(); });
  window.addEventListener('message', function (e) { if (e.origin === location.origin && e.data && e.data.type === 'nook:room-max') { maxed = !!e.data.on; paint(); } });
  if (pos === 'br') { b.classList.add('br'); tip.classList.add('br'); }
  function mount() { paint(); d.body.appendChild(b); d.body.appendChild(tip); }
  if (d.body) mount(); else d.addEventListener('DOMContentLoaded', mount);
})();
