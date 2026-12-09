/* 누크 레일: 모든 방(앱) 왼쪽에 붙는 공통 메뉴. 누크 홈과 각 방으로 바로 갈 수 있어요.
   쓰는 법: <script src="../shared/nook-rail.js" defer></script>
     data-mode="push"  (기본) 넓은 화면에서 왼쪽 레일 자리만큼 내용을 밀어요.
     data-mode="float" 내용을 밀지 않고 위에 떠 있어요(전체 화면 게임용).
   게임은 플레이 중에 <html>에 nr-hide 클래스를 붙여 레일과 손잡이를 잠깐 숨길 수 있어요.
   넓은 화면(1100px 이상): 왼쪽 세로 유리 레일, 마우스를 올리면 이름이 펼쳐져요.
   좁은 화면: 왼쪽 가장자리 작은 손잡이를 누르면 메뉴 판이 열려요.
   Work OS Glass 디자인 규칙(유리 판, 22px 둥글기, #007AFF)만 따르고 코드는 새로 썼어요. */
(function(){
  'use strict';
  if (document.getElementById('nook-rail')) return;
  const s = document.currentScript || {dataset:{}};
  const mode = s.dataset.mode || 'push';
  const P = '/places/';
  const ic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ITEMS = [
    {id:'practice', n:'연습실', href:P+'violin/', m:/\/violin\//, i:ic('<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>')},
    {id:'os', n:'작업실', href:'https://os.blessbannatt.com/', m:/^\/os\b|os\.blessbannatt/, i:ic('<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>')},
    {id:'closet', n:'옷장', href:P+'closet/', m:/\/closet\//, i:ic('<path d="M12 6a2 2 0 1 1 2-2"/><path d="M12 6v1.5L3 14a1.5 1.5 0 0 0 .9 2.7h16.2A1.5 1.5 0 0 0 21 14l-9-6.5"/>')},
    {id:'gym', n:'운동방', href:P+'gym/', m:/\/gym\//, i:ic('<path d="M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11"/>')},
    {id:'kitchen', n:'조리방', href:P+'kitchen/', m:/\/kitchen\//, i:ic('<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3c0 1.5 1 1.5 1 3M12 3c0 1.5 1 1.5 1 3"/>')},
    {id:'invest', n:'투자방', href:P+'invest/', m:/\/invest\//, i:ic('<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>')},
    {id:'games', n:'게임방', href:P+'games/', m:/\/games\//, i:ic('<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 11v3M5.5 12.5h3"/><circle cx="16" cy="11.5" r=".8" fill="currentColor"/><circle cx="18" cy="13.5" r=".8" fill="currentColor"/>')},
    {id:'camp', n:'캠핑', href:P+'camp/', m:/\/camp\//, i:ic('<path d="M3 20 12 4l9 16z"/><path d="M12 20l-3-6h6z"/>')},
  ];
  const LOGO_T = '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="nrB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#40A0FF"/><stop offset="1" stop-color="#0062D6"/></linearGradient><linearGradient id="nrS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".46" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect width="100" height="100" rx="23" fill="url(#nrB)"/><path d="M18 74 V16 L50 30 V60 Z" fill="#fff" fill-opacity=".92"/><path d="M50 60 V30 L82 16 V74 Z" fill="#fff" fill-opacity=".6"/><path d="M18 74 L50 60 L82 74 L50 88 Z" fill="#fff" fill-opacity=".62"/><path d="M27 36 L40 41 V53 L27 49 Z" fill="#007AFF"/><rect x="57" y="56" width="16" height="7" rx="3.5" transform="skewY(-24) translate(0 30)" fill="#fff"/><rect width="100" height="100" rx="23" fill="url(#nrS)"/></svg>';
  let nk=0; const logo = () => { nk++; return LOGO_T.replace(/nr([BS])/g, (m,c) => 'nr'+c+nk); };
  const css = `
.nr{--nr-ink:light-dark(#171719,#F7F7F8);--nr-ink2:light-dark(rgba(55,56,60,.72),rgba(194,196,200,.75));--nr-ac:light-dark(#007AFF,#0A84FF);color-scheme:light dark;
 font:500 14px/1.2 "Pretendard Variable","Pretendard","Malgun Gothic",system-ui,sans-serif;color:var(--nr-ink)}
:root[data-theme=light] .nr{color-scheme:light}:root[data-theme=dark] .nr{color-scheme:dark}
.nr-glass{background:linear-gradient(160deg,light-dark(rgba(255,255,255,.72),rgba(44,44,48,.72)),light-dark(rgba(255,255,255,.5),rgba(28,28,30,.6)));-webkit-backdrop-filter:blur(22px) saturate(1.8);backdrop-filter:blur(22px) saturate(1.8);
 box-shadow:inset 0 1px 0 light-dark(rgba(255,255,255,.85),rgba(255,255,255,.2)),inset 0 0 0 1px light-dark(rgba(0,0,0,.07),rgba(255,255,255,.08)),0 10px 30px -12px rgba(0,0,0,.22)}
#nook-rail{position:fixed;z-index:2147483000;left:12px;top:50%;transform:translateY(-50%);width:60px;border-radius:22px;padding:8px;display:flex;flex-direction:column;gap:4px;overflow:hidden;
 transition:width .35s cubic-bezier(.2,.8,.2,1)}
#nook-rail:hover,#nook-rail:focus-within{width:176px}
.nr a,.nr span.it{display:flex;align-items:center;gap:12px;height:44px;padding:0 10px;border-radius:14px;text-decoration:none;color:inherit;white-space:nowrap;transition:background .2s}
.nr a:hover{background:light-dark(rgba(0,0,0,.05),rgba(255,255,255,.08))}
.nr a:focus-visible{outline:2px solid var(--nr-ac);outline-offset:-2px}
.nr a.on{background:light-dark(rgba(0,122,255,.12),rgba(10,132,255,.22));color:var(--nr-ac);font-weight:700}
.nr svg{width:24px;height:24px;flex:none}
.nr .home{height:48px;padding:0 6px;font-weight:800;font-size:15px}.nr .home svg{width:32px;height:32px}
.nr .sep{height:1px;margin:4px 8px;background:light-dark(rgba(112,115,124,.16),rgba(255,255,255,.1))}
.nr .it.soon{color:var(--nr-ink2);cursor:default}.nr .it.soon small{font-size:11px;padding:2px 6px;border-radius:999px;background:light-dark(rgba(112,115,124,.12),rgba(255,255,255,.1))}
.nr .lb{opacity:0;transition:opacity .25s}
#nook-rail:hover .lb,#nook-rail:focus-within .lb{opacity:1}
#nook-handle{display:none;position:fixed;z-index:2147483000;left:0;top:50%;transform:translateY(-50%);width:30px;height:56px;border:0;padding:0 0 0 2px;border-radius:0 16px 16px 0;cursor:pointer;place-items:center}
#nook-handle svg{width:22px;height:22px}
#nook-sheet{position:fixed;z-index:2147483001;left:10px;top:50%;width:min(240px,calc(100vw - 40px));padding:10px;border-radius:22px;display:flex;flex-direction:column;gap:2px;
 transform:translate(-120%,-50%);transition:transform .35s cubic-bezier(.2,.8,.2,1);visibility:hidden}
#nook-sheet.open{transform:translate(0,-50%);visibility:visible}
#nook-sheet .lb{opacity:1}
#nook-scrim{position:fixed;inset:0;z-index:2147483000;background:rgba(10,20,40,.25);opacity:0;pointer-events:none;transition:opacity .3s}
#nook-scrim.open{opacity:1;pointer-events:auto}
@media (min-width:1100px){html.nr-push body{padding-left:84px!important;box-sizing:border-box}}
@media (max-width:1099px){#nook-rail{display:none}#nook-handle{display:grid}}
html.nr-hide #nook-rail,html.nr-hide #nook-handle{display:none!important}
@media print{#nook-rail,#nook-handle,#nook-sheet,#nook-scrim{display:none!important}}
@media (prefers-reduced-motion:reduce){#nook-rail,#nook-sheet,.nr .lb{transition:none}}`;
  function list(){
    const here = location.pathname;
    const items = ITEMS.map(it => it.soon
      ? `<span class="it soon" title="${it.n} (준비 중)">${it.i}<span class="lb">${it.n} <small>준비 중</small></span></span>`
      : `<a href="${it.href}" class="${it.m.test(location.host+here)?'on':''}"${it.m.test(location.host+here)?' aria-current="page"':''} title="${it.n}">${it.i}<span class="lb">${it.n}</span></a>`).join('');
    return `<a class="home" href="https://blessbannatt.com/" title="블레스 누크 홈">${logo()}<span class="lb">누크 홈</span></a><div class="sep"></div>${items}`;
  }
  function mount(){
    const st = document.createElement('style'); st.id = 'nook-rail-css'; st.textContent = css; document.head.appendChild(st);
    if (mode === 'push') document.documentElement.classList.add('nr-push');
    const rail = document.createElement('nav'); rail.id = 'nook-rail'; rail.className = 'nr nr-glass'; rail.setAttribute('aria-label', '누크 방 메뉴'); rail.innerHTML = list();
    const handle = document.createElement('button'); handle.id = 'nook-handle'; handle.type = 'button'; handle.className = 'nr nr-glass'; handle.setAttribute('aria-label', '누크 메뉴 열기'); handle.setAttribute('aria-expanded', 'false'); handle.innerHTML = logo();
    const sheet = document.createElement('nav'); sheet.id = 'nook-sheet'; sheet.className = 'nr nr-glass'; sheet.setAttribute('aria-label', '누크 방 메뉴'); sheet.innerHTML = list();
    const scrim = document.createElement('div'); scrim.id = 'nook-scrim';
    const set = o => { sheet.classList.toggle('open', o); scrim.classList.toggle('open', o); handle.setAttribute('aria-expanded', String(o)); if (o) (sheet.querySelector('a')||sheet).focus(); };
    handle.addEventListener('click', () => set(!sheet.classList.contains('open')));
    scrim.addEventListener('click', () => set(false));
    addEventListener('keydown', e => { if (e.key === 'Escape' && sheet.classList.contains('open')) { set(false); handle.focus(); } });
    document.body.append(rail, handle, scrim, sheet);
    // 누크 싱크: 구독자는 클라우드 백업, 무료는 레일 아래에 "이 기기에만 저장" 표시
    if (!window.NookSync && !document.getElementById('nook-sync-js')) {
      const sj = document.createElement('script'); sj.id = 'nook-sync-js'; sj.async = true;
      sj.src = new URL('nook-sync.js', s.src || location.origin + P + 'shared/').href;
      document.head.appendChild(sj);
    }
  }
  // 누크 OS 안(같은 주소 iframe)에서 열리면 레일 대신 OS 왼쪽 메뉴를 써요
  let embedded = false; try { embedded = window.top !== window.self && window.top.location.origin === location.origin; } catch(e) {}
  const roomId = (ITEMS.find(it => it.m && it.m.test(location.host + location.pathname)) || {}).id || '';
  // 로그인은 iframe 안에서 못 하므로(구글이 막음) 최상위 창으로 갔다가 끝나면 OS의 그 방으로 돌아와요
  window.nookGo = function(url){
    if (embedded) { try { localStorage.setItem('nook-embed-back', JSON.stringify({room: roomId, t: Date.now()})); } catch(e) {} window.top.location.href = url; }
    else location.href = url;
  };
  if (!embedded) {
    let back = null; try { back = JSON.parse(localStorage.getItem('nook-embed-back')); } catch(e) {}
    if (back && back.room && Date.now() - back.t < 10 * 60e3 && /^os\.blessbannatt\.com$|^localhost/.test(location.hostname)) {
      let n = 0; const wait = setInterval(() => { n++;
        if (!/access_token|code=/.test(location.hash + location.search) || n > 40) { clearInterval(wait); localStorage.removeItem('nook-embed-back'); location.replace('/#/room/' + back.room); }
      }, 150);
    }
  }
  function mountEmbed(){
    document.documentElement.classList.add('nook-embed');
    try { window.parent.postMessage({type:'nook:room', event:'ready', room: roomId, path: location.pathname}, location.origin); } catch(e) {}
    // 백업은 바깥 누크 OS가 맡아요(같은 주소라 같은 기록). OS가 없을 때만 직접 불러요
    let parentSync = false; try { parentSync = !!window.parent.NookSync; } catch(e) {}
    if (!parentSync && !window.NookSync && !document.getElementById('nook-sync-js')) {
      const sj = document.createElement('script'); sj.id = 'nook-sync-js'; sj.async = true;
      sj.src = new URL('nook-sync.js', s.src || location.origin + P + 'shared/').href;
      document.head.appendChild(sj);
    }
  }
  const start = embedded ? mountEmbed : mount;
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
