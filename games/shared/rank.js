/* 게임방 공용 랭킹 (Supabase practice 프로젝트 + 구글 로그인)
   - 순위는 game_best 보기(한 사람 최고 기록)에서 읽어요.
   - 올리기는 구글 로그인한 사람만. 로그인하러 다녀오는 동안 올릴 기록을 잠시 기억했다가 자동으로 올려요.
   - 표가 아직 없으면 "랭킹 준비 중"으로 보여요. */
(() => {
'use strict';
const CFG = {url:'https://boudnoaiqamxvuqkhdtz.supabase.co', key:'sb_publishable_rj67wKjPGB8N8v9RNQAHog_CFZAC28U'};
const LSK = 'games.sb', NICK = 'games.nick', PEND = 'games.pending';
const ls = {get(k, d){ try{ const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); }catch(e){ return d; } }, set(k, v){ try{ v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }};
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
let game = 'game', user = null, ready = null, listeners = [];

// 구글 로그인에서 돌아오면 주소 # 뒤에 토큰이 와요
(function takeHash(){
  if(!location.hash || !/access_token=/.test(location.hash)) return;
  const h = new URLSearchParams(location.hash.slice(1));
  ls.set(LSK, {access_token:h.get('access_token'), refresh_token:h.get('refresh_token'), expires_at:Math.floor(Date.now() / 1000) + (+h.get('expires_in') || 3600)});
  history.replaceState(null, '', location.pathname + location.search);
})();
const headers = (extra, auth) => { const h = Object.assign({apikey:CFG.key}, extra || {}); const s = ls.get(LSK, null); if(auth !== false && s && s.access_token) h.Authorization = 'Bearer ' + s.access_token; return h; };
async function fresh(){
  const s = ls.get(LSK, null); if(!s) return null;
  if(s.expires_at - 60 > Date.now() / 1000) return s;
  try{
    const r = await fetch(`${CFG.url}/auth/v1/token?grant_type=refresh_token`, {method:'POST', headers:headers({'Content-Type':'application/json'}, false), body:JSON.stringify({refresh_token:s.refresh_token})});
    if(!r.ok) throw 0; const j = await r.json();
    const n = {access_token:j.access_token, refresh_token:j.refresh_token, expires_at:Math.floor(Date.now() / 1000) + (j.expires_in || 3600)}; ls.set(LSK, n); return n;
  }catch(e){ ls.set(LSK, null); user = null; return null; }
}
async function getUser(){
  if(user) return user; if(!(await fresh())) return null;
  try{ const r = await fetch(`${CFG.url}/auth/v1/user`, {headers:headers()}); if(!r.ok) throw 0; user = await r.json(); return user; }catch(e){ return null; }
}
function login(pending){
  if(pending) try{ sessionStorage.setItem(PEND, JSON.stringify(pending)); }catch(e){}
  (window.nookGo||(u=>location.href=u))(`${CFG.url}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(location.origin + location.pathname)}`);
}
function logout(){ fetch(`${CFG.url}/auth/v1/logout`, {method:'POST', headers:headers()}).catch(() => {}); ls.set(LSK, null); user = null; listeners.forEach(f => f()); }
function errText(t){
  if(/Failed to fetch|NetworkError|Load failed/.test(t)) return '랭킹 서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요';
  if(/too many/.test(t)) return '1분에 8번까지만 올릴 수 있어요. 잠시 뒤에 다시 해 주세요';
  if(/JWT|401|row-level/.test(t)) return '로그인이 끝났어요. 다시 로그인해 주세요';
  if(/relation .* does not exist|42P01|404/.test(t)) return '랭킹판을 준비하고 있어요';
  return t.slice(0, 140);
}
async function insert(row){
  await fresh();
  const r = await fetch(`${CFG.url}/rest/v1/game_scores`, {method:'POST', headers:headers({'Content-Type':'application/json', Prefer:'return=representation'}), body:JSON.stringify(row)});
  if(!r.ok) throw new Error(errText(await r.text() || String(r.status)));
  return (await r.json())[0];
}
async function top(board, limit){
  const q = `game_best?select=nickname,score,detail,created_at,user_id&game=eq.${encodeURIComponent(game)}&board=eq.${encodeURIComponent(board)}&order=score.desc,created_at.asc&limit=${limit || 50}`;
  const r = await fetch(`${CFG.url}/rest/v1/${q}`, {headers:headers({}, false)});
  if(!r.ok) throw new Error(errText(await r.text() || String(r.status)));
  return r.json();
}
// 다른 게임의 판도 읽어요(게임방 허브 하이라이트용). count는 참가한 사람 수
async function topOf(g, board, limit){
  const q = `game_best?select=nickname,score,detail,user_id&game=eq.${encodeURIComponent(g)}&board=eq.${encodeURIComponent(board)}&order=score.desc,created_at.asc&limit=${limit || 3}`;
  const r = await fetch(`${CFG.url}/rest/v1/${q}`, {headers:headers({Prefer:'count=exact'}, false)});
  if(!r.ok) throw new Error(errText(await r.text() || String(r.status)));
  const cr = r.headers.get('content-range') || ''; const rows = await r.json();
  return {rows, count:+(cr.split('/')[1] || rows.length) || rows.length};
}
async function rankOf(board, score){
  const r = await fetch(`${CFG.url}/rest/v1/game_best?select=user_id&game=eq.${encodeURIComponent(game)}&board=eq.${encodeURIComponent(board)}&score=gt.${score}`, {method:'HEAD', headers:headers({Prefer:'count=exact', Range:'0-0'}, false)});
  const cr = r.headers.get('content-range') || ''; const n = +(cr.split('/')[1] || 0); return n + 1;
}
function weekKey(d){
  d = d ? new Date(d) : new Date();
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear(), w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7);
  return y + '-' + String(w).padStart(2, '0');
}

/* 스타일 (Glass 라이트) */
const css = `
.gr-card{background:#fff;color:#171719;border-radius:16px;padding:14px;box-shadow:inset 0 0 0 1px rgba(112,115,124,.08);text-align:left;margin:10px 0}
.gr-card b{font-size:15px}.gr-card .gr-h{font-size:12px;color:rgba(55,56,60,.72);margin:4px 0 10px;line-height:1.45}
.gr-row{display:flex;gap:8px;align-items:center}
.gr-in{flex:1;min-width:0;border:0;border-radius:12px;background:#EFEFF4;padding:11px 12px;font:500 15px "Pretendard Variable",Pretendard,system-ui,sans-serif;color:#171719;outline:none}
.gr-in:focus{box-shadow:inset 0 0 0 2px #007AFF}
.gr-btn{border:0;border-radius:999px;padding:11px 16px;font:700 14px "Pretendard Variable",Pretendard,system-ui,sans-serif;background:#0070E8;color:#fff;cursor:pointer;white-space:nowrap}
.gr-btn.g{background:#EFEFF4;color:#171719}.gr-btn:disabled{opacity:.5;cursor:default}
.gr-google{display:flex;align-items:center;justify-content:center;gap:8px;width:100%}
.gr-google svg{width:18px;height:18px}
.gr-tabs{display:flex;gap:6px;overflow:auto;padding-bottom:4px;margin-bottom:8px;-webkit-overflow-scrolling:touch}
.gr-tab{border:0;border-radius:999px;padding:7px 12px;font:600 13px "Pretendard Variable",Pretendard,system-ui,sans-serif;background:#EFEFF4;color:#171719;cursor:pointer;white-space:nowrap}
.gr-tab.on{background:#0070E8;color:#fff}
.gr-list{display:grid;gap:6px}
.gr-item{display:flex;align-items:center;gap:10px;background:#fff;border-radius:12px;padding:10px 12px;box-shadow:inset 0 0 0 1px rgba(112,115,124,.08);font-size:14px}
.gr-item.me{box-shadow:inset 0 0 0 2px #007AFF}
.gr-no{width:26px;height:26px;border-radius:999px;display:grid;place-items:center;font-weight:800;font-size:13px;background:#EFEFF4;flex:none}
.gr-no.n1{background:#FFD45C}.gr-no.n2{background:#D9DCE3}.gr-no.n3{background:#F2C29B}
.gr-nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
.gr-sub{font-size:12px;color:rgba(55,56,60,.72);font-weight:500}
.gr-sc{font-weight:800;font-variant-numeric:tabular-nums}
.gr-empty{padding:18px;text-align:center;color:rgba(55,56,60,.72);font-size:14px;line-height:1.5}
.gr-me{display:flex;justify-content:space-between;align-items:center;font-size:12px;color:rgba(55,56,60,.72);margin-top:10px}
.gr-me button{border:0;background:none;color:#007AFF;font:600 12px "Pretendard Variable",Pretendard,sans-serif;cursor:pointer}
`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
const G = '<svg viewBox="0 0 24 24"><path fill="#fff" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 01-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z"/><path fill="#fff" opacity=".85" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0012 22z"/><path fill="#fff" opacity=".7" d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 000 9.2L6.4 14z"/><path fill="#fff" opacity=".55" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 003.1 7.4L6.4 10C7.2 7.7 9.4 6 12 6z"/></svg>';

/* 결과 화면의 "랭킹에 올리기" 카드
   opts: {entries:[{board, score, detail}], label:'점수 12,340', onDone(rank)} */
async function renderSubmit(el, opts){
  if(!el) return;
  const nick = ls.get(NICK, '');
  el.innerHTML = '<div class="gr-card"><div class="gr-h">랭킹 확인 중…</div></div>';
  const u = await getUser();
  if(!u){
    el.innerHTML = `<div class="gr-card"><b>랭킹에 올리기 · ${esc(opts.label)}</b><div class="gr-h">구글 계정으로 로그인하면 전 세계 순위에 이름을 올릴 수 있어요. 로그인하고 돌아오면 이 기록이 자동으로 올라가요.</div>
      <div class="gr-row" style="margin-bottom:8px"><input class="gr-in" maxlength="20" placeholder="랭킹에 보일 닉네임" value="${esc(nick)}"></div>
      <button class="gr-btn gr-google">${G}구글로 로그인하고 올리기</button></div>`;
    el.querySelector('.gr-btn').onclick = () => {
      const n = el.querySelector('.gr-in').value.trim(); if(!n){ el.querySelector('.gr-in').focus(); return; }
      ls.set(NICK, n); login({game, entries:opts.entries, label:opts.label, at:Date.now()});
    };
    return;
  }
  el.innerHTML = `<div class="gr-card"><b>랭킹에 올리기 · ${esc(opts.label)}</b><div class="gr-h">닉네임과 점수는 누구나 볼 수 있어요.</div>
    <div class="gr-row"><input class="gr-in" maxlength="20" placeholder="닉네임" value="${esc(nick)}"><button class="gr-btn">올리기</button></div><div class="gr-h gr-msg" style="margin:8px 0 0"></div></div>`;
  const btn = el.querySelector('.gr-btn'), msg = el.querySelector('.gr-msg');
  btn.onclick = async () => {
    const n = el.querySelector('.gr-in').value.trim(); if(!n){ msg.textContent = '닉네임을 적어 주세요'; return; }
    ls.set(NICK, n); btn.disabled = true; msg.textContent = '올리는 중…';
    try{
      const rank = await submitAll(opts.entries, n);
      msg.innerHTML = rank ? `올렸어요. 지금 <b>${rank}위</b>예요` : '올렸어요';
      btn.textContent = '올림'; opts.onDone && opts.onDone(rank);
    }catch(e){ msg.textContent = errText(e.message); btn.disabled = false; }
  };
}
async function submitAll(entries, nick){
  let first = null;
  for(const e of entries){
    await insert({game, board:e.board, nickname:nick, score:Math.max(0, Math.round(e.score)), detail:e.detail || null});
    if(first === null) try{ first = await rankOf(e.board, Math.round(e.score)); }catch(_){ first = 0; }
  }
  return first;
}
// 로그인하고 돌아왔을 때 기억해 둔 기록 올리기
async function flushPending(){
  let p = null; try{ p = JSON.parse(sessionStorage.getItem(PEND) || 'null'); }catch(e){}
  if(!p || p.game !== game || Date.now() - p.at > 30 * 60e3) return null;
  sessionStorage.removeItem(PEND);
  const u = await getUser(); if(!u) return {error:'로그인하지 못했어요. 다시 시도해 주세요'};
  try{ const rank = await submitAll(p.entries, ls.get(NICK, '') || '이름없음'); return {rank, label:p.label}; }catch(e){ return {error:e.message}; }
}

/* 순위표
   opts: {boards:[{id, label}], fmt:(row)=>{score:'1,234', sub:'정원 3 · 10:00'}} */
async function renderBoard(el, opts){
  if(!el) return;
  let cur = opts.boards[0].id;
  const u = await getUser();
  const draw = async () => {
    el.innerHTML = `<div class="gr-tabs">${opts.boards.map(b => `<button class="gr-tab${b.id === cur ? ' on' : ''}" data-b="${esc(b.id)}">${esc(b.label)}</button>`).join('')}</div><div class="gr-list"><div class="gr-empty">불러오는 중…</div></div>
      <div class="gr-me">${u ? `<span>${esc(ls.get(NICK, '') || (u.email || '').split('@')[0])}로 로그인됨</span><button class="gr-out">로그아웃</button>` : '<span>기록을 올리려면 게임 결과 화면에서 로그인해요</span><span></span>'}</div>`;
    el.querySelectorAll('.gr-tab').forEach(b => b.onclick = () => { cur = b.dataset.b; draw(); });
    const out = el.querySelector('.gr-out'); if(out) out.onclick = () => { logout(); renderBoard(el, opts); };
    const list = el.querySelector('.gr-list');
    try{
      const rows = await top(cur, 50);
      if(!rows.length){ list.innerHTML = '<div class="gr-empty">아직 아무도 없어요.<br>첫 번째 이름을 올려 보세요.</div>'; return; }
      list.innerHTML = rows.map((r, i) => { const f = opts.fmt ? opts.fmt(r) : {score:r.score.toLocaleString(), sub:''};
        return `<div class="gr-item${u && r.user_id === u.id ? ' me' : ''}"><span class="gr-no${i < 3 ? ' n' + (i + 1) : ''}">${i + 1}</span><span class="gr-nm">${esc(r.nickname)}${f.sub ? `<div class="gr-sub">${esc(f.sub)}</div>` : ''}</span><span class="gr-sc">${esc(f.score)}</span></div>`; }).join('');
    }catch(e){ list.innerHTML = `<div class="gr-empty">${esc(errText(e.message))}</div>`; }
  };
  draw();
}

window.GameRank = {
  init(g){ game = g; ready = flushPending(); return ready; },
  weekKey, renderSubmit, renderBoard, getUser, login, logout, top, topOf,
  get nick(){ return ls.get(NICK, ''); }
};
})();
