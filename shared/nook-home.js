/* 누크 홈: 집 → 실제 방 → 구역 → 앱 구조(저장 키 nook.home.v1)를 방 앱들이 같은 방법으로 읽는 작은 공용 도구.
   - 방과 구역, 가구 배치는 3D 스튜디오(누크 OS 안)가 써요. 방 앱은 읽기만 해요.
   - 앱은 자기 구역(zone.app === 앱 이름)에 놓인 가구만 보고 기능을 켜요. 예: 운동방 구역에 거울 → 자세 거울.
   - 서버로 아무것도 보내지 않아요. 구독자는 누크 싱크가 nook.home.* 키를 다른 기기와 맞춰요.

   데이터 모양(줄임)
     { v:1, rooms:[{ id, name, kind:'real'|'virtual', from, w, d, h, zones:[{ id, app, rect }],
                     items:[{ id, sku, prop, type, n, x, y, rot, zone, owned, status, eta }], bake }], points, updated }
     type은 스튜디오 가구 종류(mirror, gbench, grack, oven …). 없으면 sku·prop·이름으로 짐작해요.

   쓰는 법
     <script src="../shared/nook-home.js"></script>
     const z = NookHome.zone('gym');        // {room, zone, items} 또는 null(구역 없음)
     NookHome.has('gym', 'mirror')          // 그 구역에 거울이 있나(계획만 있는 가구는 뺌, 아래 참고)
     NookHome.kinds('gym')                  // 구역 가구 종류 목록
     NookHome.bake('gym')                   // 구운 방 배경 그림 주소(없으면 '')
     NookHome.applyBake('gym')              // 구운 방 배경을 화면 뒤에 깔기
     NookHome.studioHref('gym', CFG.studio) // 꾸미기 단추 주소(내 방·구역 붙임)
     NookHome.onChange(fn)                  // 다른 탭·기기에서 바뀌면 불러요
*/
(function(){
  'use strict';
  if (window.NookHome) return;
  const KEY = 'nook.home.v1';
  // 가구 이름·상품 번호로 종류를 짐작하는 낱말(스튜디오가 type을 같이 저장하면 이건 안 써요)
  const GUESS = [
    ['mirror', /거울|mirror/i], ['projector', /프로젝터|projector/i], ['tv', /\bTV\b|티비|텔레비전/i], ['monitor', /모니터|monitor/i],
    ['koven', /오븐|oven/i], ['kespresso', /에스프레소|커피\s*머신|espresso/i], ['kgrinder', /그라인더|grinder/i], ['kmixer', /믹서|mixer/i],
    ['gchair', /게이밍\s*의자|gaming\s*chair/i], ['chair', /의자|chair/i], ['shelf', /선반|책장|shelf/i], ['desk', /책상|desk/i],
    ['gdbrack', /덤벨\s*랙|dumbbell\s*rack/i], ['grack', /파워랙|랙|rack|홈짐/i], ['gbench', /벤치|bench/i], ['gdbpair', /덤벨|아령|dumbbell/i], ['gbarbell', /바벨|barbell/i],
    ['gkbell', /케틀벨|kettlebell/i], ['gtread', /러닝머신|트레드밀|treadmill/i], ['gbike', /자전거|bike/i], ['grower', /로잉|rowing/i],
    ['gsmith', /스미스|smith/i], ['gmach', /머신|machine|프레스|레그\s*컬/i], ['gpull', /철봉|pull/i], ['gmat', /매트|mat/i]
  ];
  const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && Array.isArray(v.rooms) ? v : null; } catch(e){ return null; } };
  const kindOf = it => {
    if (!it) return '';
    if (it.type) return String(it.type);
    const txt = [it.prop, it.sku, it.n, it.name].filter(Boolean).join(' ');
    for (const [k, re] of GUESS) if (re.test(txt)) return k;
    return it.prop || it.sku || '';
  };
  // 실제 방은 놓여 있는 가구만(있음 표시, 설치 완료, 도착) 기능을 켜요. 가상 방(드림룸)은 놓기만 해도 켜요.
  const present = (room, it) => room.kind === 'virtual' || it.owned || it.status === 'installed' || it.status === 'arrived' || !it.status;
  function zones(app){
    const h = read(); if (!h) return [];
    const out = [];
    h.rooms.forEach(room => (room.zones || []).forEach(zone => { if (zone.app === app) out.push({ room, zone, items:(room.items || []).filter(it => it.zone === zone.id) }); }));
    // 실제 방을 먼저, 그다음 최근에 고친 방
    return out.sort((a, b) => (a.room.kind === 'virtual') - (b.room.kind === 'virtual'));
  }
  function zone(app){ return zones(app)[0] || null; }
  function kinds(app, all){ const z = zone(app); if (!z) return []; return z.items.filter(it => all || present(z.room, it)).map(kindOf); }
  function has(app, kind){ const ks = kinds(app); return (Array.isArray(kind) ? kind : [kind]).some(k => ks.includes(k)); }
  function planned(app, kind){ const ks = kinds(app, true); return (Array.isArray(kind) ? kind : [kind]).some(k => ks.includes(k)); }
  function bake(app){ const z = zone(app); return (z && z.room.bake) || ''; }
  // 구운 방 배경을 .page-bg 안에 깔아요(앱 CSS의 .room-bake·.has-bake가 모양을 정해요)
  function applyBake(app){
    const url = bake(app), bg = document.querySelector('.page-bg'); if (!bg) return '';
    let el = bg.querySelector('.room-bake');
    if (!url){ if (el) bg.removeChild(el); document.body.classList.remove('has-bake'); return ''; }
    if (!el){ el = document.createElement('i'); el.className = 'room-bake'; bg.appendChild(el); }
    el.style.backgroundImage = 'url("' + String(url).replace(/["\\\n]/g, '') + '")'; document.body.classList.add('has-bake');
    return url;
  }
  // 스튜디오(꾸미기) 주소에 내 방·구역을 붙여요
  // 꾸미기는 언제나 누크 OS 안의 3D 스튜디오(#/room/space)로 열려요. 옛 claude.ai 시안 주소가 config에 남아 있어도 무시해요
  const OS = 'https://os.blessbannatt.com';
  function inOS(){ return location.origin === OS || (location.pathname.indexOf('/places/') === 0 && location.hostname !== 'show0963-sudo.github.io'); }
  function studioHref(app, base){
    let hash = '';
    if (base && base.indexOf('#') >= 0) { hash = base.split('#')[1] || ''; if (/^\/|^room\//.test(hash)) hash = ''; }
    // 스튜디오(/space/)는 room=<방 앱 id>를 받으면 그 앱 구역을 바로 열어요
    const sub = '?' + (app ? 'room=' + encodeURIComponent(app) : '') + (hash ? '#' + hash : '');
    return (inOS() ? '' : OS) + '/#/room/space?' + encodeURIComponent(sub);
  }
  // 방이 OS 안 창(iframe)에 있으면 꾸미기 단추는 새 탭 대신 OS 화면 자체를 스튜디오로 바꿔요
  document.addEventListener('click', e => {
    const a = e.target && e.target.closest && e.target.closest('a[href*="#/room/space"]'); if (!a) return;
    try { if (window.top !== window && window.top.location.origin === location.origin) { e.preventDefault(); const h = a.getAttribute('href'); window.top.location.hash = h.slice(h.indexOf('#') + 1); } } catch (err) {}
  }, true);
  function onChange(fn){ addEventListener('storage', e => { if (e.key === KEY) fn(read()); }); }
  window.NookHome = { KEY, read, zones, zone, kinds, has, planned, bake, kindOf, applyBake, studioHref, onChange };
})();
