/* 누크 싱크: 구독자(월 1,900원 이상)의 방 기록을 클라우드에 백업하고 PC와 폰을 맞춰 주는 공용 모듈.
   - 무료이거나 로그인 전이면 아무것도 보내지 않아요. 기록은 이 기기에만 남고, 누크 레일에 "이 기기에만 저장" 표시가 떠요.
   - 구독 등급은 Supabase nook_entitlements 표에서 읽어요(본인 것만). 서버도 같은 규칙(RLS)으로 막아요.
   - 누크 레일(nook-rail.js)이 이 파일을 자동으로 불러요. 방 앱은 고칠 필요가 없어요.

   무엇을 맞추나
     localStorage : vp.*(연습실) cl.*(옷장) gym.*(운동방) games.*·게임 저장(게임방) nook.link.*(누크 링크) nook.home.*(집·방·구역·가구 배치)
                    로그인 정보, 개인 API 키, 날씨 임시값, 화면 접힘 같은 기기 전용 값은 빼요.
     IndexedDB    : 옷장(옷·일정·입은 기록·사진), 연습실 악보. 연습실 영상 파일은 커서 기기에만 둬요.
   어떻게 맞추나
     키 하나가 한 줄. 바뀐 키만 올리고, 다른 기기에서 바뀐 키만 받아요. 같은 키를 두 기기가 바꾸면 늦게 바꾼 쪽이 이겨요.
     새 기기에서 처음 켜면 클라우드 쪽을 먼저 받아요(새 기기의 빈 기록이 덮어쓰지 않게).
     지금 보고 있는 방의 기록을 받으면 페이지를 한 번 새로 불러 화면에 반영해요(앱이 옛 값을 다시 쓰지 않게).

   쓰는 법(직접 부를 일은 거의 없어요)
     NookSync.state()        // {mode:'off'|'free'|'on'|'busy'|'err', plan, last}
     NookSync.now()          // 지금 맞추기
     NookSync.onState(fn)
*/
(function(){
  'use strict';
  if (window.NookSync) return;

  const SB = {url:'https://boudnoaiqamxvuqkhdtz.supabase.co', key:'sb_publishable_rj67wKjPGB8N8v9RNQAHog_CFZAC28U'};
  const BUCKET = 'nook-backup';
  const STATE_KEY = 'nook.sync.v1';
  const SESS_KEYS = ['vp.sbSession', 'games.sb', 'nook.sb'];
  const SB_STD = 'sb-boudnoaiqamxvuqkhdtz-auth-token';   // 라운지(supabase 표준 칸): 읽기만, 새로 고침은 그쪽 코드가 해요
  const LS_IN  = /^(vp\.|cl\.|gym\.|kit\.|camp\.|inv\.|games\.|nook\.link\.|nook\.home\.|bless-os-v1$|onestroke\.|metrorun\.|workshop\.|inkgarden\.)/;
  const LS_OUT = /^(vp\.sbSession|vp\.ytKey|vp\.plistFold|games\.sb|games\.pending|nook\.sb)$|\.wx$/;
  const IDB = [
    {db:'nook-closet', room:'closet', stores:['items','events','wears','photos']},
    {db:'violin-practice', room:'practice', stores:['scores']}
  ];
  /* 지금 페이지가 어느 방인지: 그 방 기록을 받으면 새로 불러야 해요 */
  const ROOMS = [
    {m:/\/violin\//, k:/^(vp\.|idb:violin-practice\/)/},
    {m:/\/closet\//, k:/^(cl\.|idb:nook-closet\/)/},
    {m:/\/gym\//,    k:/^gym\./},
    {m:/\/kitchen\//, k:/^kit\./},
    {m:/\/invest\//, k:/^inv\./},
    {m:/\/camp\//,   k:/^camp\./},
    {m:/\/games\//,  k:/^(games\.|onestroke\.|metrorun\.|workshop\.|inkgarden\.)/},
    // 누크 OS(os.blessbannatt.com 첫 화면)와 3D 스튜디오: 같은 주소라 OS 기록도 함께 백업해요
    {m:/^\/(index\.html)?$/, k:/^(bless-os-v1$|nook\.home\.)/},
    {m:/^\/space\//, k:/^nook\.home\./}
  ];
  const here = ROOMS.find(r => r.m.test(location.pathname));
  const mine = k => !!(here && (here.k.test(k) || /^nook\.home\./.test(k))); // 집·방 배치는 모든 방이 읽어요
  const TICK = 30000, MAX_BLOB = 10 * 1024 * 1024, BATCH_BYTES = 800000;

  /* ---------- 작은 도구 ---------- */
  const jget = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch(e) { return d; } };
  const jset = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch(e) { return false; } };
  const fnv = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36) + s.length.toString(36); };
  const isBin = x => x instanceof Blob || x instanceof ArrayBuffer || ArrayBuffer.isView(x);
  const binSize = x => x instanceof Blob ? x.size : x.byteLength;
  const hashOf = v => fnv(typeof v === 'string' ? v : JSON.stringify(v, (k, x) => isBin(x) ? 'bin:' + binSize(x) + ':' + (x.type || '') : x) || '');
  const device = (() => { let d = jget('nook.sync.device', null); if (!d) { d = (/Mobi|Android|iPhone|iPad/.test(navigator.userAgent) ? 'phone-' : 'pc-') + Math.random().toString(36).slice(2, 8); jset('nook.sync.device', d); } return d; })();

  /* ---------- 로그인(연습실·옷장·운동방·게임방이 쓰는 세션을 같이 써요) ---------- */
  /* 세션 칸 여러 개 중 가장 오래 남은 것부터. 1시간짜리 토큰이 끝나면 refresh_token으로 새로 받아 같은 칸에 다시 써요.
     하나가 실패해도(다른 기기에서 로그아웃 등) 다음 칸으로 넘어가서, 한 번 로그인하면 계속 이어져요. */
  function sessions(){
    const list = [];
    SESS_KEYS.concat(SB_STD).forEach(k => { const s = jget(k, null); if (s && s.access_token) list.push({s, key:k}); });
    return list.sort((a, b) => (b.s.expires_at || 0) - (a.s.expires_at || 0));
  }
  function session(){ return sessions()[0] || null; }
  let refreshing = null;
  async function fresh(){
    const list = sessions(); if (!list.length) return null;
    if ((list[0].s.expires_at || 0) - 60 > Date.now() / 1000) return list[0].s;
    if (refreshing) return refreshing;
    refreshing = (async () => {
      for (const cur of list) {
        if (cur.key === SB_STD || !cur.s.refresh_token) continue;
        try {
          const r = await fetch(`${SB.url}/auth/v1/token?grant_type=refresh_token`, {method:'POST', headers:{apikey:SB.key, 'Content-Type':'application/json'}, body:JSON.stringify({refresh_token:cur.s.refresh_token})});
          if (!r.ok) continue;
          const j = await r.json(); if (!j.access_token) continue;
          const n = Object.assign({}, cur.s, {access_token:j.access_token, refresh_token:j.refresh_token, expires_at:j.expires_at || Math.floor(Date.now() / 1000) + (j.expires_in || 3600)});
          jset(cur.key, n);
          try { dispatchEvent(new CustomEvent('nook-auth', {detail:{key:cur.key}})); } catch(e) {}   // 같은 탭의 잠금 딱지·앱이 바로 알아채게
          return n;
        } catch(e) {}
      }
      return null;
    })().finally(() => { refreshing = null; });
    return refreshing;
  }
  const H = (s, extra) => Object.assign({apikey:SB.key, Authorization:'Bearer ' + s.access_token}, extra || {});
  async function api(s, path, opt){
    const r = await fetch(SB.url + path, Object.assign({}, opt, {headers:H(s, opt && opt.headers)}));
    if (!r.ok) { const t = await r.text().catch(() => ''); const e = new Error(t.slice(0, 160) || String(r.status)); e.status = r.status; throw e; }
    return r;
  }
  function login(){ (window.nookGo||(u=>location.href=u))(`${SB.url}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(location.origin + location.pathname)}`); }

  /* ---------- IndexedDB ---------- */
  async function idbOpen(name, create){
    if (!window.indexedDB || !indexedDB.databases) return null;   // 있는지 모르면 건드리지 않아요(빈 저장소를 만들어 앱을 망가뜨리지 않게)
    let list = []; try { list = await indexedDB.databases(); } catch(e) { return null; }
    if (!list.some(d => d.name === name)) { if (!create) return null; return idbCreate(name); }
    return new Promise(res => { try { const r = indexedDB.open(name); r.onsuccess = () => res(r.result); r.onerror = () => res(null); r.onblocked = () => res(null); } catch(e) { res(null); } });
  }
  /* 새 기기에 옷장·연습실 저장소가 아직 없을 때: 앱과 똑같은 모양(버전 1)으로 만들어요 */
  const SCHEMA = {'nook-closet':{items:'id', events:'id', wears:'id', photos:null}, 'violin-practice':{scores:'id', videos:'id'}};
  function idbCreate(name){
    const sc = SCHEMA[name]; if (!sc) return null;
    return new Promise(res => { try { const r = indexedDB.open(name, 1);
      r.onupgradeneeded = () => { const d = r.result; Object.keys(sc).forEach(s => d.objectStoreNames.contains(s) || d.createObjectStore(s, sc[s] ? {keyPath:sc[s]} : undefined)); };
      r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch(e) { res(null); } });
  }
  const req = q => new Promise((res, rej) => { q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
  const keyStr = k => typeof k === 'string' ? k : '#' + JSON.stringify(k);
  const keyVal = s => s[0] === '#' ? JSON.parse(s.slice(1)) : s;

  /* ---------- 지금 이 기기의 기록 사진 찍기 ---------- */
  async function snapshot(){
    const out = new Map();   // k -> {h, get():value, idb?}
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !LS_IN.test(k) || LS_OUT.test(k)) continue;
      const raw = localStorage.getItem(k);
      out.set(k, {h:fnv(raw), raw});
    }
    for (const spec of IDB) {
      const db = await idbOpen(spec.db, false); if (!db) continue;
      try {
        for (const st of spec.stores) {
          if (!db.objectStoreNames.contains(st)) continue;
          const t = db.transaction(st, 'readonly'), o = t.objectStore(st);
          const [keys, vals] = await Promise.all([req(o.getAllKeys()), req(o.getAll())]);
          keys.forEach((key, i) => out.set(`idb:${spec.db}/${st}/${keyStr(key)}`, {h:hashOf(vals[i]), val:vals[i]}));
        }
      } catch(e) {} finally { db.close(); }
    }
    return out;
  }

  /* ---------- 파일(사진 등) 올리고 받기 ---------- */
  async function putBin(s, uid, k, field, x){
    if (binSize(x) > MAX_BLOB) return {$bin:null, skip:true};
    const path = `${uid}/${fnv(k)}${field ? '-' + fnv(field) : ''}`;
    const blob = x instanceof Blob ? x : new Blob([x]);
    await api(s, `/storage/v1/object/${BUCKET}/${path}`, {method:'POST', headers:{'Content-Type':blob.type || 'application/octet-stream', 'x-upsert':'true'}, body:blob});
    return {$bin:path, type:blob.type || '', ab:!(x instanceof Blob)};
  }
  async function getBin(s, ref){
    if (!ref || !ref.$bin) return undefined;
    const b = await (await api(s, `/storage/v1/object/authenticated/${BUCKET}/${ref.$bin}`, {})).blob();
    if (ref.str) return strOf(new Uint8Array(await b.arrayBuffer()), ref.str);
    const typed = ref.type ? new Blob([b], {type:ref.type}) : b;
    return ref.ab ? typed.arrayBuffer() : typed;
  }
  /* 글자 안에 \u0000(악보 파일을 글자로 담은 것 등)이 있으면 DB(jsonb)가 못 받아요 → 파일로 올려요 */
  const hasNul = x => typeof x === 'string' && x.indexOf('\u0000') >= 0;
  function bytesOf(str){
    for (let i = 0; i < str.length; i++) if (str.charCodeAt(i) > 255) return {b:new TextEncoder().encode(str), enc:'u8'};
    const b = new Uint8Array(str.length); for (let i = 0; i < str.length; i++) b[i] = str.charCodeAt(i);
    return {b, enc:'l1'};
  }
  function strOf(b, enc){
    if (enc === 'u8') return new TextDecoder().decode(b);
    let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
    return s;
  }
  async function putStr(s, uid, k, field, str){
    const {b, enc} = bytesOf(str);
    const ref = await putBin(s, uid, k, field, b);
    if (ref.skip) return ref;
    ref.ab = false; ref.str = enc; return ref;
  }
  async function pack(s, uid, k, val){
    if (isBin(val)) return {$v:await putBin(s, uid, k, '', val)};
    if (hasNul(val)) return {$v:await putStr(s, uid, k, '', val)};
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      const o = {}; let had = false;
      for (const f of Object.keys(val)) { if (isBin(val[f])) { o[f] = await putBin(s, uid, k, f, val[f]); had = true; } else if (hasNul(val[f])) { o[f] = await putStr(s, uid, k, f, val[f]); had = true; } else o[f] = val[f]; }
      return had ? {$o:o} : val;
    }
    return val;
  }
  async function unpack(s, v){
    if (v && v.$v) return getBin(s, v.$v);
    if (v && v.$o) { const o = {}; for (const f of Object.keys(v.$o)) { const x = v.$o[f]; o[f] = x && typeof x === 'object' && '$bin' in x ? await getBin(s, x) : x; } return o; }
    return v;
  }

  /* ---------- 받은 기록을 이 기기에 쓰기 ---------- */
  async function apply(s, row){
    const k = row.k;
    if (!k.startsWith('idb:')) {
      if (row.deleted) { localStorage.removeItem(k); return null; }
      const raw = typeof row.v === 'string' ? row.v : row.v && typeof row.v.$ls === 'string' ? row.v.$ls.replace(/\uE000\uE001/g, '\u0000') : JSON.stringify(row.v);   // 보통은 글자 그대로 와요
      try { localStorage.setItem(k, raw); } catch(e) { return undefined; }
      return fnv(raw);
    }
    const m = k.match(/^idb:([^/]+)\/([^/]+)\/(.*)$/); if (!m) return undefined;
    const db = await idbOpen(m[1], !row.deleted); if (!db || !db.objectStoreNames.contains(m[2])) { if (db) db.close(); return undefined; }
    try {
      const val = row.deleted ? null : await unpack(s, row.v);
      const t = db.transaction(m[2], 'readwrite'), o = t.objectStore(m[2]);
      if (row.deleted) o.delete(keyVal(m[3])); else if (o.keyPath) o.put(val); else o.put(val, keyVal(m[3]));
      await new Promise((res, rej) => { t.oncomplete = res; t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); });
      return row.deleted ? null : hashOf(val);
    } catch(e) { return undefined; } finally { db.close(); }
  }

  /* ---------- 상태 ---------- */
  let ST = {mode:'off', plan:'free', last:0, msg:''}; const subs = [];
  const setState = p => { ST = Object.assign({}, ST, p); subs.forEach(f => { try { f(ST); } catch(e) {} }); render(); };
  let running = null, uidCache = null, planAt = 0;

  async function sync(opts){
    if (running) return running;
    running = (async () => {
      const o = opts || {};
      const s = await fresh();
      if (!s) { setState({mode:'off', plan:'free'}); return; }
      try {
        if (!uidCache) uidCache = (await (await api(s, '/auth/v1/user', {})).json()).id;
        if (!o.keepPlan || Date.now() - planAt > 10 * 60000) {
          let e = null, ok = false;
          try {
            const rows = await (await api(s, '/rest/v1/nook_entitlements?select=plan,until', {})).json();
            e = rows[0]; ok = !!(e && (e.plan === 'plus' || e.plan === 'pro') && (!e.until || new Date(e.until) > new Date()));
          } catch(er) {
            if (er && er.status === 401) throw er;
            // 표를 못 읽어도(권한 설정 등) 서버 함수로 백업 등급만 확인해요
            ok = await (await api(s, '/rest/v1/rpc/nook_can_sync', {method:'POST', headers:{'Content-Type':'application/json'}, body:'{}'})).json() === true;
            if (ok) e = {plan:ST.plan === 'pro' ? 'pro' : 'plus'};
          }
          planAt = Date.now();
          if (!ok) { setState({mode:'free', plan:(e && e.plan) || 'free'}); return; }
          ST.plan = e.plan;
        }
        if (ST.mode !== 'on') setState({mode:'busy'});
        const uid = uidCache;
        let st = jget(STATE_KEY, null);
        if (!st || st.uid !== uid) st = {uid, cursor:null, h:{}};
        const first = !st.cursor;
        const snap = await snapshot();
        const changedHere = k => { const sn = snap.get(k), old = st.h[k]; return sn ? (!old || old[0] !== sn.h) : !!(old && old[0] !== null); };

        /* 1) 받기 */
        const since = st.cursor ? new Date(new Date(st.cursor).getTime() - 5000).toISOString() : null;
        let cursor = st.cursor, page = 0, applied = [], deferred = false;
        for (;;) {
          const q = `/rest/v1/nook_sync?select=k,v,m,deleted,updated_at${since ? '&updated_at=gt.' + encodeURIComponent(since) : ''}&order=updated_at.asc,k.asc&limit=500&offset=${page * 500}`;
          const rows = await (await api(s, q, {})).json();
          for (const row of rows) {
            if (!cursor || row.updated_at > cursor) cursor = row.updated_at;
            const old = st.h[row.k];
            if (old && row.m <= old[1]) continue;                        // 이미 가진 것
            if (!first && changedHere(row.k)) continue;                  // 이 기기에서 방금 바꾼 것이 이겨요
            if (mine(row.k) && !o.initial && !o.allowReload) { deferred = true; continue; }  // 보고 있는 방은 새로 불러올 수 있을 때만
            const h = await apply(s, row);
            if (h === undefined) continue;
            st.h[row.k] = [h, row.m];
            const sn = snap.get(row.k); if (sn) sn.h = h; else if (h !== null) snap.set(row.k, {h});
            if (h === null) snap.delete(row.k);
            applied.push(row.k);
          }
          if (rows.length < 500) break; page++;
        }
        if (deferred) cursor = st.cursor;   // 미뤄 둔 것은 다음에 다시 받아요

        /* 2) 올리기 */
        const now = Date.now(), batch = []; let bytes = 0;
        const flush = async () => { if (!batch.length) return; await api(s, '/rest/v1/rpc/nook_sync_push', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({rows:batch.map(b => b.row)})}); batch.forEach(b => { st.h[b.row.k] = [b.h, b.row.m]; }); batch.length = 0; bytes = 0; };
        for (const [k, sn] of snap) {
          if (!changedHere(k)) continue;
          if (first && st.h[k]) continue;   // 처음 켠 기기: 클라우드에 이미 있던 키는 받은 쪽을 따라요
          let v;
          if ('raw' in sn) v = hasNul(sn.raw) ? {$ls:sn.raw.replace(/\u0000/g, '\uE000\uE001')} : sn.raw;   // localStorage 값은 글자 그대로 올려요
          else v = await pack(s, uid, k, sn.val);
          const row = {k, v, m:now, dev:device}, size = JSON.stringify(row).length;
          if (size > 1900000) continue;
          if (bytes + size > BATCH_BYTES || batch.length >= 250) await flush();
          batch.push({row, h:sn.h}); bytes += size;
        }
        for (const k of Object.keys(st.h)) {
          if (snap.has(k) || st.h[k][0] === null) continue;
          if (k.startsWith('idb:') && !(await idbExistsFor(k))) continue;   // 저장소째 없으면 지운 게 아니라 아직 안 만든 거예요
          if (batch.length >= 250) await flush();
          batch.push({row:{k, v:null, m:now, d:true, dev:device}, h:null});
        }
        await flush();

        st.cursor = cursor || st.cursor || new Date(0).toISOString();
        jset(STATE_KEY, st);
        setState({mode:'on', last:Date.now(), msg:deferred ? 'pending' : '', why:''});
        if (applied.some(mine) && (o.initial || o.allowReload)) reloadOnce();
      } catch(e) {
        if (e && (e.status === 401 || /JWT/.test(e.message))) setState({mode:'off'});
        else if (e && /nook_sync_not_allowed|row-level/.test(e.message)) setState({mode:'free'});
        else if (e && /42P01|does not exist|PGRST20/.test(e.message)) setState({mode:'free'});   // 서버 준비 전
        else setState({mode:'err', msg:String(e && e.message || e).slice(0, 80), why:!navigator.onLine || e instanceof TypeError ? 'net' : 'server', failAt:Date.now()});
      }
    })().finally(() => { running = null; });
    return running;
  }
  async function idbExistsFor(k){
    const name = k.slice(4, k.indexOf('/'));
    try { return (await indexedDB.databases()).some(d => d.name === name); } catch(e) { return false; }
  }
  function reloadOnce(){
    const t = +sessionStorage.getItem('nook.sync.reload') || 0;
    if (Date.now() - t < 20000) return;
    sessionStorage.setItem('nook.sync.reload', String(Date.now()));
    location.reload();
  }

  /* ---------- 언제 맞추나 ---------- */
  let hiddenAt = 0;
  function start(){
    sync({initial:true});
    setInterval(() => { if (document.visibilityState === 'visible' && ST.mode !== 'off' && ST.mode !== 'free') sync({keepPlan:true}); }, TICK);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); if (ST.mode === 'on') sync({keepPlan:true}); }
      else if (hiddenAt && Date.now() - hiddenAt > 15000) sync({allowReload:true});   // 다시 돌아왔을 때: 손대기 전이라 새로 불러도 괜찮아요
    });
    addEventListener('storage', e => { if (SESS_KEYS.includes(e.key)) { uidCache = null; planAt = 0; sync({keepPlan:false}); } });
  }

  /* ---------- 누크 레일 안의 작은 표시 ---------- */
  const ICON_LOCAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/></svg>';
  const ICON_CLOUD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 18.5h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.6 9.2 4.7 4.7 0 0 0 7 18.5z"/><path d="m9.5 13.5 2 2 3.5-3.5"/></svg>';
  const ICON_WAIT  = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 18.5h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.6 9.2 4.7 4.7 0 0 0 7 18.5z"/><path d="M12 11.5v3l2 1"/></svg>';
  const ago = t => { if (!t) return ''; const s = Math.round((Date.now() - t) / 1000); return s < 60 ? '방금' : s < 3600 ? Math.round(s / 60) + '분 전' : Math.round(s / 3600) + '시간 전'; };
  function label(){
    if (ST.mode === 'on' || (ST.mode === 'busy' && ST.last)) return {i:ICON_CLOUD, t:'클라우드 백업', tip:`구독 백업 켜짐 · ${ago(ST.last) || '맞추는 중'} 맞춤`, cls:'on'};
    if (ST.mode === 'busy') return {i:ICON_WAIT, t:'백업 확인 중', tip:'백업 상태를 확인하고 있어요', cls:''};
    if (ST.mode === 'err') return {i:ICON_WAIT, t:'백업 대기', tip:ST.why === 'net' ? '인터넷이 연결되면 다시 맞춰요' : '서버에 올리지 못했어요. 30초마다 다시 해 봐요', cls:'wait'};
    if (ST.mode === 'free') return {i:ICON_LOCAL, t:'이 기기에만 저장', tip:'무료 이용은 기록이 이 기기에만 저장돼요', cls:'local'};
    return {i:ICON_LOCAL, t:'이 기기에만 저장', tip:'로그인 전이라 기록이 이 기기에만 저장돼요', cls:'local'};
  }
  const CSS = `
.nr .ns{display:flex;align-items:center;gap:12px;height:40px;padding:0 10px;border-radius:14px;border:0;background:none;color:var(--nr-ink2);font:inherit;font-size:12.5px;cursor:pointer;white-space:nowrap;text-align:left;width:100%;position:relative}
.nr .ns:hover{background:light-dark(rgba(0,0,0,.05),rgba(255,255,255,.08))}
.nr .ns:focus-visible{outline:2px solid var(--nr-ac);outline-offset:-2px}
.nr .ns svg{width:20px;height:20px;margin:0 2px}
.nr .ns.on{color:var(--nr-ac)}
.nr .ns.local::after{content:"";position:absolute;left:28px;top:9px;width:6px;height:6px;border-radius:50%;background:light-dark(#9A5800,#FF9F0A);box-shadow:0 0 0 2px light-dark(rgba(255,255,255,.9),rgba(28,28,30,.9))}
#nook-sync-pop{position:fixed;z-index:2147483002;width:248px;padding:14px;border-radius:22px;display:none;font:500 13px/1.45 "Pretendard Variable","Pretendard","Malgun Gothic",system-ui,sans-serif}
#nook-sync-pop.open{display:block}
#nook-sync-pop b{display:block;font-size:14px;font-weight:700;margin-bottom:2px;color:var(--nr-ink)}
#nook-sync-pop p{margin:0;color:var(--nr-ink2)}
#nook-sync-pop .row{display:flex;gap:6px;margin-top:10px;align-items:center}
#nook-sync-pop button{height:30px;padding:0 12px;border-radius:999px;border:0;font:inherit;font-weight:600;cursor:pointer;background:var(--nr-ac);color:#fff}
#nook-sync-pop button.gh{background:light-dark(rgba(112,115,124,.12),rgba(255,255,255,.1));color:var(--nr-ink)}
#nook-sync-pop small{display:inline-block;font-size:11px;padding:2px 8px;border-radius:999px;background:light-dark(rgba(112,115,124,.12),rgba(255,255,255,.1));color:var(--nr-ink2)}`;
  let pop = null;
  function render(){
    const L = label();
    ['nook-rail', 'nook-sheet'].forEach(id => {
      const nav = document.getElementById(id); if (!nav) return;
      let b = nav.querySelector('.ns');
      if (!b) {
        if (!document.getElementById('nook-sync-css')) { const st = document.createElement('style'); st.id = 'nook-sync-css'; st.textContent = CSS; document.head.appendChild(st); }
        const sep = document.createElement('div'); sep.className = 'sep';
        b = document.createElement('button'); b.type = 'button'; b.className = 'ns';
        b.addEventListener('click', e => { e.stopPropagation(); togglePop(b); });
        nav.append(sep, b);
      }
      b.className = 'ns ' + L.cls; b.title = L.tip; b.setAttribute('aria-label', L.tip);
      b.innerHTML = `${L.i}<span class="lb">${L.t}</span>`;
    });
    if (pop && pop.classList.contains('open')) fillPop();
  }
  function fillPop(){
    const m = ST.mode;
    let h;
    if (m === 'on' || (m === 'busy' && ST.last)) h = `<b>클라우드 백업 켜짐</b><p>PC와 폰이 자동으로 맞춰져요. ${ago(ST.last)} 맞춤.</p><div class="row"><button type="button" data-a="now">지금 맞추기</button>${ST.msg === 'pending' ? '<button type="button" class="gh" data-a="reload">새 기록 보기</button>' : ''}</div>`;
    else if (m === 'free') h = `<b>이 기기에만 저장돼요</b><p>구독하면 PC와 폰에 자동 백업돼요.</p><div class="row"><small>구독 준비 중</small></div>`;
    else if (m === 'err') h = `<b>백업 대기 중</b><p>${ST.why === 'net' ? '인터넷이 끊겨 있어요. 연결되면 바뀐 기록만 자동으로 올려요.' : '서버에 올리지 못했어요. 기록은 이 기기에 그대로 있고, 30초마다 다시 해 봐요.'}</p><div class="row"><button type="button" data-a="now">다시 시도</button></div>`;
    else if (m === 'busy') h = `<b>백업 확인 중</b><p>잠시만요.</p>`;
    else h = `<b>이 기기에만 저장돼요</b><p>구독 계정으로 로그인하면 백업돼요.</p><div class="row"><button type="button" data-a="login">구글로 로그인</button></div>`;
    pop.innerHTML = h;
    pop.querySelectorAll('[data-a]').forEach(x => x.onclick = () => { const a = x.dataset.a; if (a === 'login') login(); else if (a === 'reload') sync({allowReload:true}); else sync({keepPlan:false}); });
  }
  function togglePop(anchor){
    if (!pop) { pop = document.createElement('div'); pop.id = 'nook-sync-pop'; pop.className = 'nr nr-glass'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', '백업 상태'); document.body.appendChild(pop);
      document.addEventListener('click', e => { if (pop.classList.contains('open') && !pop.contains(e.target)) pop.classList.remove('open'); });
      addEventListener('keydown', e => { if (e.key === 'Escape') pop.classList.remove('open'); }); }
    if (pop.classList.contains('open')) { pop.classList.remove('open'); return; }
    fillPop(); pop.classList.add('open');
    const r = anchor.getBoundingClientRect(), w = 248;
    const left = Math.min(innerWidth - w - 10, r.right + 10 > innerWidth - w ? r.left : r.right + 10);
    pop.style.left = Math.max(10, left) + 'px';
    pop.style.top = Math.max(10, Math.min(innerHeight - pop.offsetHeight - 10, r.top - 8)) + 'px';
  }

  window.NookSync = {fresh, state:() => ST, now:() => sync({keepPlan:false}), pull:() => sync({keepPlan:false, allowReload:true}), onState:fn => subs.push(fn), login};
  const go = () => { render(); start(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
