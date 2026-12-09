/* 누크 잠금 딱지 (nook-lock.js)
   유료(구독·AI 토큰) 기능 단추에 PLUS/PRO 딱지를 붙이고, 등급이 안 되면 눌러도 실행하지 않고 구독 안내 시트를 띄워요.
   쓰는 법: 단추에 data-tier="plus"(또는 "pro")와 data-tier-what="AI 회의 정리"(시트 제목)를 붙이면 끝.
     NookLock.ok('plus')         // 지금 쓸 수 있는지
     NookLock.gate('plus','기능') // 안 되면 시트를 띄우고 false
     NookLock.set('src', {plan, owner}) // 앱이 아는 등급을 알려 줘요(여러 출처 중 가장 높은 등급을 써요)
   등급은 서버(/api/me/plan, 누크 계정 세션)가 판단하고 이 기기에 잠깐 기억해요. 실제 한도는 서버가 따로 막아요. */
(function () {
  if (window.NookLock) return;
  var CACHE = 'nook.plan', TTL = 10 * 60000, RANK = { free: 0, plus: 1, pro: 2 };
  var SESS_KEYS = ['nook.sb', 'vp.sbSession', 'games.sb', 'sb-boudnoaiqamxvuqkhdtz-auth-token'];
  var SB = 'https://boudnoaiqamxvuqkhdtz.supabase.co', SB_KEY = 'sb_publishable_rj67wKjPGB8N8v9RNQAHog_CFZAC28U';
  var API = location.hostname === 'os.blessbannatt.com' ? '' : 'https://os.blessbannatt.com';
  var SITE = 'https://blessbannatt.com';
  var jget = function (k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  var jset = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  var st = jget(CACHE) || { src: {}, at: 0 };
  if (!st.src) st = { src: {}, at: 0 };

  function eff() {
    var plan = 'free', owner = false;
    Object.keys(st.src).forEach(function (k) { var s = st.src[k] || {}; if ((RANK[s.plan] || 0) > RANK[plan]) plan = s.plan; if (s.owner) owner = true; });
    if (owner) plan = 'pro';
    return { plan: plan, owner: owner };
  }
  function ok(tier) { var e = eff(); return e.owner || (RANK[e.plan] || 0) >= (RANK[tier] || 1); }
  function set(src, v) {
    var nv = v ? { plan: v.plan || 'free', owner: !!v.owner } : null, cur = st.src[src] || null;
    if (JSON.stringify(nv) === JSON.stringify(cur) && (src !== 'sb' || !nv)) return;
    st.src[src] = v ? { plan: v.plan || 'free', owner: !!v.owner } : null;
    if (!v) delete st.src[src];
    st.at = Date.now(); jset(CACHE, st); paint();
  }
  function session() {
    var best = null;
    SESS_KEYS.forEach(function (k) { var s = jget(k); if (s && s.access_token && (!best || (s.expires_at || 0) > (best.expires_at || 0))) best = s; });
    return best && (best.expires_at || 0) > Date.now() / 1000 ? best : null;
  }
  /* 1시간짜리 토큰이 끝났으면 새로 받아요(백업 모듈이 있으면 그쪽에 맡겨 한 번만). 그래서 다시 와도 로그인이 이어져요 */
  var renewing = null;
  function renew() {
    if (renewing) return renewing;
    if (window.NookSync && NookSync.fresh) renewing = NookSync.fresh();
    else {
      var cands = SESS_KEYS.slice(0, 3).map(function (k) { return { k: k, s: jget(k) }; }).filter(function (c) { return c.s && c.s.refresh_token; })
        .sort(function (a, b) { return (b.s.expires_at || 0) - (a.s.expires_at || 0); });
      renewing = cands.reduce(function (p, c) {
        return p.then(function (done) {
          if (done) return done;
          return fetch(SB + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: c.s.refresh_token }) })
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (j) { if (!j || !j.access_token) return null; var n = Object.assign({}, c.s, { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at || Math.floor(Date.now() / 1000) + (j.expires_in || 3600) }); jset(c.k, n); try { dispatchEvent(new CustomEvent('nook-auth', { detail: { key: c.k } })); } catch (e) {} return n; })
            .catch(function () { return null; });
        });
      }, Promise.resolve(null));
    }
    renewing = Promise.resolve(renewing).then(function (x) { renewing = null; return x; }, function () { renewing = null; return null; });
    return renewing;
  }
  function hasRefreshable() { return SESS_KEYS.slice(0, 3).some(function (k) { var s = jget(k); return s && s.refresh_token; }); }
  var busy = false;
  function refresh(force) {
    var s = session();
    if (!s && hasRefreshable()) { renew().then(function (n) { if (n) refresh(true); else if (st.src.sb) set('sb', null); }); return; }
    if (!s) { if (st.src.sb) set('sb', null); return; }
    if (busy || (!force && st.src.sb && Date.now() - st.at < TTL)) return;
    busy = true;
    fetch(API + '/api/me/plan', { headers: { Authorization: 'Bearer ' + s.access_token } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { busy = false; if (j && j.plan) set('sb', j); })
      .catch(function () { busy = false; });
  }

  /* ---------- 딱지 ---------- */
  var LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.6"/><path d="M8.2 10.5V7.8a3.8 3.8 0 0 1 7.6 0v2.7"/></svg>';
  function paint(root) {
    var list = (root || document).querySelectorAll('[data-tier]');
    for (var i = 0; i < list.length; i++) {
      var el = list[i], tier = el.getAttribute('data-tier') || 'plus', locked = !ok(tier), b = el.querySelector(':scope > .nl-badge');
      el.classList.toggle('nl-locked', locked);
      if (locked && !b) {
        b = document.createElement('span'); b.className = 'nl-badge'; b.setAttribute('aria-hidden', 'true');
        b.innerHTML = LOCK + '<b>' + (tier === 'pro' ? 'PRO' : 'PLUS') + '</b>';
        el.appendChild(b);
        if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', (el.textContent || '').trim() + ' (구독 기능)');
      } else if (!locked && b) b.remove();
    }
  }

  /* ---------- 구독 안내 시트 ---------- */
  function close() { var d = document.getElementById('nl-dim'); if (d) d.remove(); }
  function sheet(tier, what) {
    close();
    var pro = tier === 'pro', logged = !!session() || eff().owner;
    var d = document.createElement('div'); d.id = 'nl-dim'; d.className = 'nl-dim';
    d.innerHTML = '<div class="nl-sheet" role="dialog" aria-modal="true" aria-labelledby="nl-h">'
      + '<div class="nl-top"><span class="nl-chip">' + LOCK + (pro ? 'PRO' : 'PLUS') + '</span><button class="nl-x" type="button" aria-label="닫기">×</button></div>'
      + '<h3 id="nl-h">' + esc(what || '이 기능') + '은 구독 기능이에요</h3>'
      + '<p>' + (pro ? '누크 4,900원 구독에서 열려요. 지금은 준비 중이에요.' : '누크 1,900원 구독부터 쓸 수 있어요. 지금은 정식 결제 전이라 미리 구독 신청만 받고 있어요.') + '</p>'
      + (logged ? '' : '<p class="nl-sub">이미 구독했다면 누크 계정(구글)으로 로그인하면 바로 열려요.</p>')
      + '<div class="nl-foot">'
      + (!logged && window.NookSync && NookSync.login ? '<button class="nl-btn ghost nl-login" type="button">로그인</button>' : '')
      + '<a class="nl-btn ghost" href="' + SITE + '/#plans" target="_blank" rel="noopener">요금 보기</a>'
      + (pro ? '' : '<a class="nl-btn" href="' + SITE + '/subscribe/?plan=plus" target="_blank" rel="noopener">미리 구독 신청</a>')
      + '</div></div>';
    d.addEventListener('click', function (e) { if (e.target.closest('.nl-login')) { close(); NookSync.login(); return; } if (e.target === d || e.target.closest('.nl-x') || e.target.closest('.nl-btn')) close(); });
    document.body.appendChild(d);
    var f = d.querySelector('.nl-btn:last-child'); if (f) f.focus();
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function gate(tier, what) { if (ok(tier)) return true; sheet(tier, what); return false; }

  /* 잠긴 단추는 원래 동작 대신 시트만 (캡처 단계에서 먼저 받아요) */
  function block(e) {
    var el = e.target && e.target.closest && e.target.closest('[data-tier]');
    if (!el || ok(el.getAttribute('data-tier') || 'plus')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.type === 'click') sheet(el.getAttribute('data-tier') || 'plus', el.getAttribute('data-tier-what') || (el.textContent || '').trim());
  }
  document.addEventListener('click', block, true);
  document.addEventListener('submit', block, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  addEventListener('storage', function (e) {
    if (e.key === CACHE) { st = jget(CACHE) || { src: {}, at: 0 }; if (!st.src) st.src = {}; paint(); }
    else if (SESS_KEYS.indexOf(e.key) >= 0) refresh(true);
  });

  var css = document.createElement('style');
  css.textContent = ''
    + '[data-tier].nl-locked{position:relative;overflow:visible}'
    + '.nl-badge{position:absolute;top:-8px;right:-6px;z-index:2;display:inline-flex;align-items:center;gap:2px;height:17px;padding:0 6px 0 4px;border-radius:9px;font:800 9.5px/1 "Pretendard Variable",Pretendard,system-ui,sans-serif;letter-spacing:.04em;color:#fff;background:linear-gradient(135deg,#0A84FF,#5E5CE6);box-shadow:0 2px 8px rgba(0,64,160,.28),inset 0 0 0 1px rgba(255,255,255,.35);pointer-events:none;white-space:nowrap}'
    + '.nl-badge svg,.nl-chip svg{width:10px;height:10px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round}'
    + '[data-tier].nl-locked,[data-tier].nl-locked:hover{background:rgba(120,120,128,.16)!important;color:#8E8E93!important;border-color:transparent!important;box-shadow:none!important;cursor:pointer;transform:none!important}'
    + '[data-tier].nl-locked>*:not(.nl-badge){opacity:.75}'
    + '[data-tier].nl-locked svg:not(.nl-badge svg){stroke:currentColor}'
    + ':root[data-theme=dark] [data-tier].nl-locked{background:rgba(120,120,128,.24)!important;color:#8E8E93!important}'
    + '.nl-dim{position:fixed;inset:0;z-index:2147483003;display:grid;place-items:center;background:rgba(0,0,0,.28);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);animation:nlIn .16s ease-out}'
    + '.nl-sheet{width:min(360px,calc(100vw - 32px));padding:18px 18px 16px;border-radius:22px;background:rgba(255,255,255,.86);-webkit-backdrop-filter:blur(24px) saturate(180%);backdrop-filter:blur(24px) saturate(180%);box-shadow:0 18px 50px rgba(0,0,0,.2),inset 0 0 0 1px rgba(255,255,255,.6);color:#1C1C1E;font:500 14px/1.5 "Pretendard Variable",Pretendard,"Malgun Gothic",system-ui,sans-serif}'
    + '.nl-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}'
    + '.nl-chip{display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 9px;border-radius:11px;font-weight:800;font-size:11px;letter-spacing:.05em;color:#fff;background:linear-gradient(135deg,#0A84FF,#5E5CE6)}'
    + '.nl-chip svg{width:12px;height:12px}'
    + '.nl-x{width:30px;height:30px;border:0;border-radius:15px;background:rgba(120,120,128,.14);color:inherit;font-size:18px;line-height:1;cursor:pointer}'
    + '.nl-sheet h3{margin:4px 0 6px;font-size:17px;font-weight:700;letter-spacing:-.01em}'
    + '.nl-sheet p{margin:0 0 6px;color:#3C3C43}.nl-sheet .nl-sub{font-size:12.5px;color:#6C6C70}'
    + '.nl-foot{display:flex;gap:8px;justify-content:flex-end;margin-top:14px}'
    + '.nl-btn{display:inline-flex;align-items:center;height:38px;padding:0 16px;border:0;border-radius:12px;cursor:pointer;font-family:inherit;white-space:nowrap;background:#007AFF;color:#fff;font-weight:700;font-size:14px;text-decoration:none}'
    + '.nl-btn.ghost{background:rgba(120,120,128,.14);color:#007AFF}'
    + ':root[data-theme=dark] .nl-sheet{background:rgba(44,44,46,.86);color:#F2F2F7;box-shadow:0 18px 50px rgba(0,0,0,.5),inset 0 0 0 1px rgba(255,255,255,.1)}'
    + ':root[data-theme=dark] .nl-sheet p{color:#D1D1D6}:root[data-theme=dark] .nl-sheet .nl-sub{color:#98989D}:root[data-theme=dark] .nl-btn.ghost{color:var(--accent-text,#0A84FF);background:rgba(120,120,128,.24)}'
    + '@media (max-width:640px){.nl-dim{place-items:end center}.nl-sheet{width:100%;border-radius:22px 22px 0 0;padding-bottom:calc(16px + env(safe-area-inset-bottom))}.nl-foot .nl-btn{flex:1;justify-content:center;height:44px;padding:0 8px;font-size:13.5px}}'
    + '@keyframes nlIn{from{opacity:0}}';
  (document.head || document.documentElement).appendChild(css);

  function start() {
    paint(); refresh();
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) for (var j = 0; j < ms[i].addedNodes.length; j++) { var n = ms[i].addedNodes[j]; if (n.nodeType === 1 && n.className !== 'nl-badge') { paint(); return; } }
    }).observe(document.body, { childList: true, subtree: true });
    addEventListener('focus', function () { refresh(); });
    addEventListener('nook-auth', function () { refresh(true); });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);

  window.NookLock = { ok: ok, gate: gate, set: set, refresh: refresh, paint: paint, state: eff, renew: renew, session: session };
})();
