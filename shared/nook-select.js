/* 누크 선택 상자: 브라우저 기본 select 대신 Glass 팝오버(PC)·아래 시트(폰)
   - 쓰는 법: <script src="../shared/nook-select.js" defer></script> 한 줄. 화면에 새로 그려지는 select도 자동으로 바꿔요
   - 원래 select는 숨겨서 그대로 둬요(값·change 이벤트·폼 전송은 원래대로). 코드가 select.value를 바꾸면 단추 글자도 따라 바뀌어요
   - 바꾸지 않으려면 select에 data-native, multiple, size>1 중 하나
   - 색은 라이트/다크(html data-theme=dark)를 따라요 */
(function () {
  'use strict';
  if (window.NookSelect) return;
  var d = document;
  var CSS = ''
    + '.ns-native{position:absolute!important;opacity:0!important;pointer-events:none!important;width:1px!important;height:1px!important;margin:0!important;padding:0!important;border:0!important;overflow:hidden!important}'
    + '.ns-trigger{display:inline-flex;align-items:center;justify-content:space-between;gap:8px;min-height:36px;padding:7px 10px 7px 12px;border-radius:12px;border:1px solid var(--ctl-line,rgba(112,115,124,.32));background:var(--bg-s1,#fff);color:var(--txt,#171719);font:inherit;font-size:inherit;line-height:1.3;text-align:left;cursor:pointer;max-width:100%;transition:border-color .15s,box-shadow .15s}'
    + '.ns-trigger:hover{border-color:var(--accent,#007AFF)}.ns-trigger:focus-visible,.ns-trigger[aria-expanded=true]{outline:0;border-color:var(--accent,#007AFF);box-shadow:0 0 0 3px rgba(0,122,255,.18)}'
    + '.ns-trigger[disabled]{opacity:.5;cursor:default}'
    + '.ns-trigger .ns-l{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.ns-trigger .ns-c{flex:none;width:16px;height:16px;opacity:.55;transition:transform .2s}.ns-trigger[aria-expanded=true] .ns-c{transform:rotate(180deg)}'
    + '.ns-pop{position:fixed;z-index:2147483001;min-width:180px;max-width:min(360px,calc(100vw - 16px));max-height:min(420px,calc(100vh - 24px));overflow:auto;padding:6px;border-radius:18px;'
    + 'background:linear-gradient(160deg,rgba(255,255,255,.9),rgba(255,255,255,.78));-webkit-backdrop-filter:blur(24px) saturate(1.8);backdrop-filter:blur(24px) saturate(1.8);'
    + 'box-shadow:inset 0 1px 0 rgba(255,255,255,.9),inset 0 0 0 1px rgba(0,0,0,.06),0 18px 48px -14px rgba(0,0,0,.28),0 4px 12px -4px rgba(0,0,0,.08);'
    + 'color:#171719;font-family:"Pretendard Variable",Pretendard,"Malgun Gothic",system-ui,sans-serif;font-size:15px;opacity:0;transform:translateY(-4px) scale(.98);transform-origin:top;transition:opacity .14s,transform .16s cubic-bezier(.2,.8,.2,1)}'
    + '.ns-pop.on{opacity:1;transform:none}'
    + '.ns-pop .ns-h{padding:10px 12px 4px;font-size:12px;font-weight:600;color:rgba(55,56,60,.6)}'
    + '.ns-pop .ns-sep{height:1px;margin:6px 8px;background:rgba(112,115,124,.14)}'
    + '.ns-pop .ns-o{display:flex;align-items:center;gap:10px;width:100%;padding:10px 12px;border:0;border-radius:12px;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}'
    + '.ns-pop .ns-o:hover,.ns-pop .ns-o.hi{background:rgba(112,115,124,.10)}'
    + '.ns-pop .ns-o.sel{background:rgba(0,122,255,.10);color:#0058BA;font-weight:700}'
    + '.ns-pop .ns-o[disabled]{opacity:.4;cursor:default}'
    + '.ns-pop .ns-o .ns-t{flex:1;min-width:0}.ns-pop .ns-o .ns-k{flex:none;width:18px;height:18px;color:#007AFF;visibility:hidden}.ns-pop .ns-o.sel .ns-k{visibility:visible}'
    + '.ns-dim{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.28);opacity:0;transition:opacity .2s}.ns-dim.on{opacity:1}'
    + '.ns-pop.sheet{left:0!important;right:0;top:auto!important;bottom:0;width:auto!important;max-width:none;max-height:72vh;border-radius:26px 26px 0 0;padding:8px 10px calc(14px + env(safe-area-inset-bottom));transform:translateY(100%);transition:transform .26s cubic-bezier(.2,.8,.2,1),opacity .2s}'
    + '.ns-pop.sheet.on{transform:none}'
    + '.ns-pop .ns-grab{width:40px;height:5px;border-radius:3px;background:rgba(112,115,124,.3);margin:4px auto 8px}'
    + '.ns-pop .ns-title{padding:2px 12px 8px;font-weight:700;font-size:16px}'
    + '.ns-pop.sheet .ns-o{padding:14px 14px;font-size:16px}'
    + ':root[data-theme=dark] .ns-trigger{background:var(--bg-s1,#1C1C1E);color:var(--txt,#F7F7F8);border-color:var(--ctl-line,rgba(152,155,162,.42))}'
    + ':root[data-theme=dark] .ns-pop{background:linear-gradient(160deg,rgba(44,44,48,.92),rgba(28,28,30,.86));color:#F7F7F8;box-shadow:inset 0 1px 0 rgba(255,255,255,.12),inset 0 0 0 1px rgba(255,255,255,.08),0 18px 48px -14px rgba(0,0,0,.8)}'
    + ':root[data-theme=dark] .ns-pop .ns-h{color:rgba(194,196,200,.7)}:root[data-theme=dark] .ns-pop .ns-o:hover,:root[data-theme=dark] .ns-pop .ns-o.hi{background:rgba(255,255,255,.07)}'
    + ':root[data-theme=dark] .ns-pop .ns-o.sel{background:rgba(10,132,255,.2);color:#64B0FF}:root[data-theme=dark] .ns-pop .ns-o .ns-k{color:#64B0FF}'
    + '@media (prefers-reduced-motion:reduce){.ns-pop,.ns-dim,.ns-trigger .ns-c{transition:none}}';
  var CHEV = '<svg class="ns-c" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
  var CHECK = '<svg class="ns-k" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 10 17 19 7"/></svg>';
  var desc = function (k) { return Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, k); };
  var VAL = desc('value'), IDX = desc('selectedIndex');
  var open = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function skip(sel) { return sel.multiple || sel.size > 1 || sel.hasAttribute('data-native') || sel.closest('[data-native]'); }
  function label(sel) { var o = sel.options[IDX.get.call(sel)]; return o ? o.textContent.trim() : ''; }
  function paint(sel) {
    var b = sel.__nsBtn; if (!b) return;
    b.querySelector('.ns-l').textContent = label(sel) || ' ';
    b.disabled = sel.disabled;
  }
  function enhance(sel) {
    if (sel.__nsBtn || skip(sel)) return;
    var b = d.createElement('button'); b.type = 'button';
    b.className = 'ns-trigger ' + sel.className; b.style.cssText = sel.style.cssText;
    // 원래 select 자리 크기를 그대로: 칸을 꽉 채우던 select면 단추도 꽉, 높이·글자 크기도 맞춰요
    var cs = getComputedStyle(sel), pw = sel.parentNode && sel.parentNode.clientWidth;
    if ((sel.offsetWidth > 40 && pw && sel.offsetWidth >= pw - 2) || /100%/.test(sel.style.width)) { b.style.display = 'flex'; b.style.width = '100%'; }
    else if (sel.offsetWidth && !sel.style.width && cs.flexGrow === '0') b.style.minWidth = Math.min(sel.offsetWidth, 320) + 'px';
    if (cs.flexGrow && cs.flexGrow !== '0') b.style.flexGrow = cs.flexGrow;
    if (sel.offsetHeight) b.style.minHeight = sel.offsetHeight + 'px';
    b.style.fontSize = cs.fontSize; if (cs.fontWeight >= 600) b.style.fontWeight = cs.fontWeight;
    if (parseFloat(cs.borderRadius) > 12) b.style.borderRadius = cs.borderRadius;
    if (sel.id) b.setAttribute('data-for', sel.id);
    b.setAttribute('aria-haspopup', 'listbox'); b.setAttribute('aria-expanded', 'false');
    var al = sel.getAttribute('aria-label') || sel.title || (sel.labels && sel.labels[0] && sel.labels[0].textContent.trim()) || '';
    if (al) b.setAttribute('aria-label', al);
    if (sel.title) b.title = sel.title;
    b.innerHTML = '<span class="ns-l"></span>' + CHEV;
    sel.__nsBtn = b; sel.classList.add('ns-native'); sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
    sel.parentNode.insertBefore(b, sel.nextSibling);
    // 코드가 값을 바꿔도 단추 글자가 따라오게
    try {
      Object.defineProperty(sel, 'value', { configurable: true, get: function () { return VAL.get.call(this); }, set: function (v) { VAL.set.call(this, v); paint(this); } });
      Object.defineProperty(sel, 'selectedIndex', { configurable: true, get: function () { return IDX.get.call(this); }, set: function (v) { IDX.set.call(this, v); paint(this); } });
    } catch (e) {}
    sel.addEventListener('change', function () { paint(sel); });
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (open && open.sel === sel) close(); else show(sel); });
    b.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); show(sel); } });
    new MutationObserver(function () { paint(sel); }).observe(sel, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['disabled'] });
    paint(sel);
  }
  function rows(sel) {
    var out = [], cur = IDX.get.call(sel), i = 0;
    Array.prototype.forEach.call(sel.children, function (n, gi) {
      if (n.tagName === 'OPTGROUP') {
        if (out.length) out.push('<div class="ns-sep"></div>');
        out.push('<div class="ns-h">' + esc(n.label) + '</div>');
        Array.prototype.forEach.call(n.children, function (o) { out.push(opt(o, i++, cur, n.disabled)); });
      } else if (n.tagName === 'OPTION') {
        if (n.hidden) { i++; return; }
        out.push(opt(n, i++, cur, false));
      } else if (n.tagName === 'HR') out.push('<div class="ns-sep"></div>');
    });
    return out.join('');
  }
  function opt(o, i, cur, gdis) {
    return '<button type="button" role="option" class="ns-o' + (i === cur ? ' sel' : '') + '" data-i="' + i + '"' + (o.disabled || gdis ? ' disabled' : '') + ' aria-selected="' + (i === cur) + '"><span class="ns-t">' + esc(o.textContent.trim()) + '</span>' + CHECK + '</button>';
  }
  function isPhone() { return matchMedia('(max-width:640px)').matches || (matchMedia('(pointer:coarse)').matches && innerWidth < 760); }
  function show(sel) {
    close(true);
    var b = sel.__nsBtn, sheet = isPhone();
    var pop = d.createElement('div'); pop.className = 'ns-pop' + (sheet ? ' sheet' : ''); pop.setAttribute('role', 'listbox');
    var ttl = b.getAttribute('aria-label') || '';
    pop.innerHTML = (sheet ? '<div class="ns-grab"></div>' + (ttl ? '<div class="ns-title">' + esc(ttl) + '</div>' : '') : '') + rows(sel);
    var dim = null;
    if (sheet) { dim = d.createElement('div'); dim.className = 'ns-dim'; d.body.appendChild(dim); dim.addEventListener('click', function () { close(); }); }
    d.body.appendChild(pop);
    if (!sheet) place(pop, b);
    open = { sel: sel, pop: pop, dim: dim };
    b.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(function () { pop.classList.add('on'); if (dim) dim.classList.add('on'); });
    var s = pop.querySelector('.ns-o.sel') || pop.querySelector('.ns-o:not([disabled])');
    if (s) { s.classList.add('hi'); s.scrollIntoView({ block: 'nearest' }); if (!sheet) s.focus({ preventScroll: true }); }
    pop.addEventListener('click', function (e) {
      var o = e.target.closest('.ns-o'); if (!o || o.disabled) return;
      pick(sel, +o.dataset.i);
    });
    pop.addEventListener('keydown', function (e) {
      var list = Array.prototype.slice.call(pop.querySelectorAll('.ns-o:not([disabled])')), at = list.indexOf(d.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); var n = list[Math.max(0, Math.min(list.length - 1, at + (e.key === 'ArrowDown' ? 1 : -1)))]; if (n) { list.forEach(function (x) { x.classList.remove('hi'); }); n.classList.add('hi'); n.focus(); } }
      else if (e.key === 'Escape') { e.preventDefault(); close(); b.focus(); }
      else if (e.key === 'Tab') close();
    });
  }
  function place(pop, b) {
    var r = b.getBoundingClientRect(), w = Math.max(r.width, 180);
    pop.style.minWidth = w + 'px';
    var ph = pop.offsetHeight, below = innerHeight - r.bottom - 8, top;
    if (ph <= below || below >= r.top - 8) { top = r.bottom + 6; pop.style.transformOrigin = 'top'; if (ph > below) pop.style.maxHeight = Math.max(160, below - 6) + 'px'; }
    else { top = Math.max(8, r.top - 6 - Math.min(ph, r.top - 14)); pop.style.transformOrigin = 'bottom'; pop.style.maxHeight = (r.top - 14) + 'px'; }
    var left = Math.min(r.left, innerWidth - pop.offsetWidth - 8);
    pop.style.left = Math.max(8, left) + 'px'; pop.style.top = top + 'px';
  }
  function pick(sel, i) {
    var prev = IDX.get.call(sel);
    IDX.set.call(sel, i); paint(sel); close(); sel.__nsBtn.focus({ preventScroll: true });
    if (prev !== i) { sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); }
  }
  function close(now) {
    if (!open) return; var o = open; open = null;
    if (o.sel.__nsBtn) o.sel.__nsBtn.setAttribute('aria-expanded', 'false');
    var rm = function () { o.pop.remove(); if (o.dim) o.dim.remove(); };
    if (now) return rm();
    o.pop.classList.remove('on'); if (o.dim) o.dim.classList.remove('on'); setTimeout(rm, 220);
  }
  d.addEventListener('pointerdown', function (e) { if (open && !open.pop.contains(e.target) && e.target !== open.sel.__nsBtn && !open.sel.__nsBtn.contains(e.target) && !(open.dim && e.target === open.dim)) close(); }, true);
  addEventListener('resize', function () { if (open && !open.dim) close(true); });
  d.addEventListener('scroll', function (e) { if (open && !open.dim && !open.pop.contains(e.target)) close(true); }, true);

  function scan(root) {
    if (!root || !root.querySelectorAll) return;
    if (root.tagName === 'SELECT') enhance(root);
    Array.prototype.forEach.call(root.querySelectorAll('select'), enhance);
  }
  function boot() {
    var st = d.createElement('style'); st.textContent = CSS; d.head.appendChild(st);
    scan(d.body);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) scan(n); });
        Array.prototype.forEach.call(m.removedNodes, function (n) { if (n.nodeType === 1 && n.tagName === 'SELECT' && n.__nsBtn && n.__nsBtn.isConnected && !n.isConnected) n.__nsBtn.remove(); });
      });
    }).observe(d.body, { childList: true, subtree: true });
  }
  window.NookSelect = { scan: scan, close: close };
  if (d.body) boot(); else d.addEventListener('DOMContentLoaded', boot);
})();
