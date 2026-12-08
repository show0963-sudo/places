/* 블레스 누크 조리방: 커피·제빵·제과·요리 레시피 연습(단계별 타이머), 배합 계산, 장비 추천, 기록·업적·랭킹, 다른 방 연결
   기록은 이 기기(localStorage)에만 저장해요. 랭킹에 올린 주간 점수와 이달 요리한 날 수만 서버(Supabase, 게임방과 같은 표)로 가요. */
(function(){
'use strict';
const D = window.KITCHEN_DATA, CFG = window.KITCHEN_CONFIG || {}, NL = window.NookLink;
const $ = (s, r=document) => r.querySelector(s), $$ = (s, r=document) => [...r.querySelectorAll(s)];
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36)+Math.random().toString(36).slice(2));
const LS = {get(k,d){try{const v=localStorage.getItem('kit.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}}, set(k,v){try{localStorage.setItem('kit.'+k,JSON.stringify(v))}catch(e){toast('기기 저장 공간이 모자라요')}}};
const pad = n => String(n).padStart(2,'0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const parseYmd = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate()+n); return ymd(d); };
const WD = ['일','월','화','수','목','금','토'];
const fmtDay = s => { const d = parseYmd(s); return `${d.getMonth()+1}월 ${d.getDate()}일 (${WD[d.getDay()]})`; };
const num = n => (Math.round(n)||0).toLocaleString('ko-KR');
const won = n => num(n)+'원';
function isoWeek(s){ const d=parseYmd(s); d.setDate(d.getDate()+3-((d.getDay()+6)%7)); const w1=new Date(d.getFullYear(),0,4); const w=1+Math.round(((d-w1)/864e5-3+((w1.getDay()+6)%7))/7); return `${d.getFullYear()}-${pad(w)}`; }
const weekNo = s => +isoWeek(s).slice(5) + 53*(+isoWeek(s).slice(0,4));
const RK = Object.fromEntries(D.RECIPES.map(r => [r.id, r]));
const fmtMin = n => n>=60 ? `${Math.floor(n/60)}시간${n%60?' '+(n%60)+'분':''}` : `${n}분`;
const fmtSec = s => { s=Math.max(0, Math.round(s)); const h=Math.floor(s/3600), m=Math.floor(s%3600/60), x=s%60; return h ? `${h}:${pad(m)}:${pad(x)}` : `${pad(m)}:${pad(x)}`; };
const fmtTm = s => s>=3600 ? `${Math.round(s/360)/10}시간` : s>=60 ? `${Math.round(s/60)}분` : `${s}초`;

/* ---------- 아이콘 (선 그림) ---------- */
const P = {
  today:'<path d="M4 11h16v2a8 8 0 0 1-16 0z"/><path d="M8 7c0-1.5 1-1.5 1-3M12 7c0-1.5 1-1.5 1-3M16 7c0-1.5 1-1.5 1-3"/>',
  book:'<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
  calc:'<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8.5 7h7M8.5 11h1M12 11h0M15.5 11h0M8.5 14.5h1M12 14.5h0M15.5 14.5h0M8.5 18h1M12 18h3.5"/>',
  gear:'<path d="M3 13h18M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/><path d="M8 13V9a4 4 0 0 1 8 0v4M12 3v2"/>',
  record:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3"/>',
  coffee:'<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3c0 1.5 1 1.5 1 3M12 3c0 1.5 1 1.5 1 3"/>',
  bread:'<path d="M5 20V10a4 4 0 0 1-1-7h16a4 4 0 0 1-1 7v10z"/><path d="M9 13l2 2M13 11l2 2"/>',
  pastry:'<path d="M4 15h16l-2 5H6z"/><path d="M5 15a7 5 0 0 1 14 0"/><circle cx="12" cy="6" r="2"/>',
  cook:'<path d="M3 11h18M5 11v6a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-6M2 11h2M20 11h2"/><path d="M9 7c0-1.5 1-1.5 1-3M14 7c0-1.5 1-1.5 1-3"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', minus:'<path d="M5 12h14"/>',
  check:'<path d="m5 12 4.5 4.5L19 7"/>',
  play:'<path d="M8 5v14l11-7z"/>', pause:'<path d="M8 5v14M16 5v14"/>',
  x:'<path d="M6 6l12 12M18 6 6 18"/>',
  left:'<path d="M15 5l-7 7 7 7"/>', right:'<path d="M9 5l7 7-7 7"/>',
  timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>',
  star:'<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  cube:'<path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>',
  link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  share:'<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="3"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  medal:'<circle cx="12" cy="15" r="6"/><path d="M8.5 3 12 9l3.5-6M12 12.5v5M10 14.5l2-2"/>',
  bolt:'<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
  scale:'<path d="M12 4v16M5 20h14M5 8h14M5 8l-2.5 6h5zM19 8l-2.5 6h5z"/>',
  ext:'<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'
};
const ico = (k, extra='') => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true" ${extra}>${P[k]||''}</svg>`;

/* ---------- 작은 도구 ---------- */
let toastT;
function toast(msg){ const t=$('#toast'); t.textContent=msg; t.hidden=false; clearTimeout(toastT); toastT=setTimeout(()=>t.hidden=true, 2600); }
const tip = text => `<button type="button" class="tipdot" data-tip="${esc(text)}" aria-label="설명 보기">?</button>`;
(function tooltips(){
  const box=$('#tipbox'); let cur=null;
  const show = el => { cur=el; box.textContent=el.dataset.tip; box.hidden=false; const r=el.getBoundingClientRect(), bw=box.offsetWidth, bh=box.offsetHeight;
    let x=Math.min(innerWidth-bw-8, Math.max(8, r.left+r.width/2-bw/2)), y=r.top-bh-8; if(y<8) y=r.bottom+8; box.style.left=x+'px'; box.style.top=y+'px'; };
  const hide = () => { cur=null; box.hidden=true; };
  document.addEventListener('mouseover', e => { const el=e.target.closest('[data-tip]'); if(el && el!==cur) show(el); else if(!el && cur) hide(); });
  document.addEventListener('click', e => { const el=e.target.closest('.tipdot'); if(el){ e.preventDefault(); e.stopPropagation(); cur===el ? hide() : show(el); } else if(cur) hide(); }, true);
  addEventListener('scroll', hide, {passive:true});
})();
function openSheet(html, onMount){ const w=$('#sheetWrap'), s=$('#sheet'); s.innerHTML=html; w.hidden=false; document.body.style.overflow='hidden'; onMount && onMount(s); const f=s.querySelector('input,select,button'); f && f.focus({preventScroll:true}); }
function closeSheet(){ $('#sheetWrap').hidden=true; $('#sheet').innerHTML=''; document.body.style.overflow=''; }
$('#sheetWrap').addEventListener('click', e => { if(e.target.id==='sheetWrap') closeSheet(); });
addEventListener('keydown', e => { if(e.key==='Escape' && !$('#sheetWrap').hidden) closeSheet(); });

/* ---------- 상태 ---------- */
const settings = Object.assign({nick:'', own:{basic:1}, tier:0, share:true, sound:true, ready:false}, LS.get('settings', {}));
const saveSettings = () => LS.set('settings', settings);
const S = {
  tab:'today', logs:LS.get('logs', []), session:LS.get('session', null), timers:LS.get('timers', []), badges:LS.get('badges', {}), used:LS.get('used', {}),
  rcat:'all', rq:'', pickTime:0, pickCat:'all', rankBoard:'pts', calc:{rid:'loaf', mode:'serve', v:1, a:15, b:18, ra:[20,10], rb:[24,12], tg:0}
};
const saveLogs = () => LS.set('logs', S.logs), saveSession = () => LS.set('session', S.session), saveTimers = () => LS.set('timers', S.timers);

/* ---------- 장비와 레시피 ---------- */
/* 내 방 연결(shared/nook-home.js): 스튜디오의 '조리방' 구역에 놓인 장비도 가진 것으로 봐요.
   오븐을 놓으면 제과·제빵, 에스프레소 머신을 놓으면 홈카페 레시피가 열려요. */
const NH = window.NookHome || null;
const ZONE_GEAR = {koven:'oven', kespresso:'espresso', kmixer:'mixer', kgrinder:'grinder', kscale:'scale', kdrip:'v60', kmoka:'moka'};
let zgCache=null, zgAt=0; // 레시피마다 묻기 때문에 1초 동안은 한 번 읽은 값을 써요
const zoneGear = () => { const n=Date.now(); if(!zgCache || n-zgAt>1000){ zgCache=new Set((NH ? NH.kinds('kitchen') : []).map(k => ZONE_GEAR[k]).filter(Boolean)); zgAt=n; } return zgCache; };
const owns = k => k==='basic' || !!settings.own[k] || Object.entries(D.GEAR).some(([g,v]) => v.same===k && settings.own[g]) || zoneGear().has(k);
const missing = r => r.need.filter(k => !owns(k));
const canDo = r => !missing(r).length;
const needName = k => ({espresso:'에스프레소 머신', oven:'오븐', mixer:'믹서'})[k] || (D.GEAR[k]||{}).n || k;
const shortNeed = k => ({espresso:'에스프레소 머신', oven:'오븐', mixer:'믹서', scale:'저울', v60:'드리퍼', moka:'모카포트', financier:'휘낭시에틀', minipound:'미니 파운드틀'})[k] || needName(k);
const challenge = (s=today()) => D.RECIPES[(weekNo(s)*7) % D.RECIPES.length];
const catIco = c => ({coffee:'coffee', bread:'bread', pastry:'pastry', cook:'cook'})[c];
const lvName = l => ['','쉬움','보통','어려움'][l]||'';

/* 분량 바꾸기 */
function scaleQty(q, u, name, f){
  const v=q*f;
  if(u==='개' && /달걀/.test(name)){ const half=Math.max(.5, Math.round(v*2)/2); return `${half%1?half:half}개 (${Math.round(v*50)}g)`; }
  if(u==='g' || u==='ml'){ return `${v<10 ? Math.round(v*10)/10 : Math.round(v)}${u}`; }
  if(u==='꼬집' || u==='줄기') return `${Math.max(1, Math.round(v))}${u}`;
  const r = Math.round(v*4)/4; return `${r}${u}`;
}
const flourSum = (r, f=1) => r.ing.filter(x => x[4]).reduce((a,x) => a+x[1]*f, 0);
const toG = x => x[1]*(D.UNIT_G[x[2]]||1);
const doughSum = r => r.ing.filter(x => !x[3]).reduce((a,x) => a+toG(x), 0);
function ingTable(r, f, opt={}){
  const fl=flourSum(r);
  return `<table class="ing"><tbody>${r.ing.map(x => { const pct = fl && (x[2]==='g'||x[2]==='ml'||(/달걀/.test(x[0])&&x[2]==='개')) && !x[3] ? Math.round(toG(x)/fl*1000)/10 : null;
    return `<tr class="${x[3]?'opt':''}">${opt.check?`<td class="ck"><input type="checkbox" aria-label="${esc(x[0])} 준비"></td>`:''}<td>${esc(x[0])}${x[3]?' <small>(곁들임)</small>':''}</td><td class="q">${scaleQty(x[1], x[2], x[0], f)}</td>${fl&&opt.pct!==false?`<td class="pct">${pct!=null?pct+'%':''}</td>`:''}</tr>`; }).join('')}</tbody></table>${fl&&opt.pct!==false?`<p class="small muted">오른쪽 %는 밀가루를 100으로 본 제빵 비율(베이커스 퍼센트)이에요.</p>`:''}`;
}

/* ---------- 탭 ---------- */
const TABS = [['today','오늘','today'],['recipes','레시피','book'],['calc','계산','calc'],['gear','장비','gear'],['record','기록','record']];
function renderTabs(){
  $('#tabsTop').innerHTML = TABS.map(([k,n]) => `<button data-go="${k}" class="${S.tab===k?'on':''}">${n}</button>`).join('');
  $('#tabsBottom').innerHTML = TABS.map(([k,n,i]) => `<button data-go="${k}" class="${S.tab===k?'on':''}">${ico(i)}<span>${n}</span></button>`).join('');
}
function go(tab){ if(tab==='cook' && !S.session) tab='today'; if(tab!=='cook' && !TABS.some(t=>t[0]===tab)) tab='today'; S.tab=tab;
  $$('.view').forEach(v => v.classList.toggle('on', v.id==='v-'+tab)); document.body.classList.toggle('cooking', tab==='cook'); renderTabs(); render(tab);
  if(location.hash!=='#'+tab) history.replaceState(null, '', '#'+tab); scrollTo({top:0}); wake(tab==='cook'); }
document.addEventListener('click', e => { const g=e.target.closest('[data-go]'); if(g){ e.preventDefault(); go(g.dataset.go); } });
function render(tab=S.tab){ ({today:renderToday, recipes:renderRecipes, calc:renderCalc, gear:renderGear, record:renderRecord, cook:renderCook})[tab](); }
function renderTheme(){ const d=document.documentElement.dataset.theme==='dark'; $('#themeBtn').innerHTML = ico(d?'sun':'moon'); }
$('#themeBtn').onclick = () => { const d=document.documentElement.dataset.theme==='dark'?'light':'dark'; document.documentElement.dataset.theme=d; try{localStorage.setItem('nook-theme', d)}catch(e){} renderTheme(); };
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => { try{ if(localStorage.getItem('nook-theme')) return; }catch(_){} document.documentElement.dataset.theme=e.matches?'dark':'light'; renderTheme(); });

/* ---------- 레시피 카드 ---------- */
function rcard(r, extra=''){
  const miss=missing(r), n=S.logs.filter(l => l.rid===r.id).length, ch=challenge().id===r.id;
  return `<button class="rc" data-recipe="${r.id}" style="--cc:${D.CATS[r.cat].c}">
    <span class="rc-ic">${ico(catIco(r.cat))}</span>
    <span class="grow"><b>${esc(r.n)}</b><small>${D.CATS[r.cat].n} · ${lvName(r.lv)} · ${fmtMin(r.min)}${n?` · ${n}번 했어요`:''}</small>
    <span class="rc-tags">${ch?'<em class="tag acc">이번 주 도전</em>':''}${miss.length?`<em class="tag warn">${ico('lock')}${esc(miss.map(shortNeed).join(', '))} 필요</em>`:''}${extra}</span></span>
  </button>`;
}
document.addEventListener('click', e => { const b=e.target.closest('[data-recipe]'); if(b){ e.preventDefault(); openRecipe(b.dataset.recipe); } });

function openRecipe(id, f0){
  const r=RK[id]; if(!r) return; let srv=Math.round(r.serve*(f0||1)*100)/100;
  const draw = s => { const f=srv/r.serve;
    $('#rsBody', s).innerHTML = `${ingTable(r, f)}<h3>순서 ${tip('연습을 시작하면 단계마다 큰 글씨로 보여 주고, 타이머를 눌러 둔 채 다른 단계로 넘어가도 계속 돌아가요.')}</h3>
      <ol class="steps">${r.steps.map(st => `<li>${esc(st.t)}${st.tm?` <span class="tag">${ico('timer')}${fmtTm(st.tm)}</span>`:''}</li>`).join('')}</ol>
      ${r.tools.length?`<p class="small muted">함께 쓰는 도구: ${esc(r.tools.join(', '))}</p>`:''}<div class="note">${esc(r.tip)}</div>`;
    $('#srvN', s).textContent = `${Math.round(srv*100)/100}${r.unit}`; };
  const miss=missing(r);
  openSheet(`<div class="spread"><h2>${esc(r.n)}</h2><button class="icon-btn" id="rsX" aria-label="닫기">${ico('x')}</button></div>
    <p class="sub">${D.CATS[r.cat].n} · ${lvName(r.lv)} · 약 ${fmtMin(r.min)}${challenge().id===r.id?' · 이번 주 도전 레시피(점수 2배)':''}</p>
    ${miss.length?`<div class="note warn">${esc(miss.map(needName).join(', '))}${josaGa(miss.map(needName).join(', '))} 있어야 해요. 장비 탭에서 가진 장비를 표시하거나 추천 상품을 볼 수 있어요.</div>`:''}
    <div class="spread srv"><span class="lt">분량</span><div class="stepper"><button class="icon-btn" id="srvM" aria-label="줄이기">${ico('minus')}</button><b id="srvN"></b><button class="icon-btn" id="srvP" aria-label="늘리기">${ico('plus')}</button></div></div>
    <div id="rsBody"></div>
    <div class="foot"><button class="btn ghost" id="rsCalc">${ico('calc')}배합 계산</button><button class="btn primary" id="rsGo">${ico('play')}연습 시작</button></div>`, s => {
    const stepBy = r.serve>=4 ? Math.max(1, Math.round(r.serve/4)) : (r.serve===1 ? .5 : 1);
    $('#srvM', s).onclick = () => { srv=Math.max(stepBy, Math.round((srv-stepBy)*100)/100); draw(s); };
    $('#srvP', s).onclick = () => { srv=Math.min(r.serve*8, Math.round((srv+stepBy)*100)/100); draw(s); };
    $('#rsX', s).onclick = closeSheet;
    $('#rsCalc', s).onclick = () => { S.calc.rid=r.id; S.calc.mode='serve'; S.calc.v=srv/r.serve; closeSheet(); go('calc'); };
    $('#rsGo', s).onclick = () => { closeSheet(); startSession(r.id, srv/r.serve); };
    draw(s);
  });
}
const josaGa = w => { const c=w.charCodeAt(w.length-1); return (c>=0xAC00&&c<=0xD7A3&&(c-0xAC00)%28) ? '이' : '가'; };

/* ---------- 오늘 ---------- */
function weekLogs(s=today()){ const w=isoWeek(s); return S.logs.filter(l => isoWeek(l.date)===w); }
function streak(){ const days=new Set(S.logs.map(l => l.date)); let d=today(), n=0; if(!days.has(d)) d=addDays(d,-1); while(days.has(d)){ n++; d=addDays(d,-1); } return n; }
function greet(){ const h=new Date().getHours(); return h<11?'좋은 아침이에요':h<17?'오늘은 뭘 만들어 볼까요':'저녁 주방에 오신 걸 반가워요'; }
function renderToday(){
  const v=$('#v-today'), ch=challenge(), wl=weekLogs(), chDone=wl.some(l => l.rid===ch.id), pts=wl.reduce((a,l) => a+(l.pts||0), 0), mins=wl.reduce((a,l) => a+(l.dur||0), 0);
  const recent=new Set(S.logs.slice(-6).map(l => l.rid));
  const sorted=D.RECIPES.filter(r => (S.pickCat==='all'||r.cat===S.pickCat) && (!S.pickTime||r.min<=S.pickTime)).sort((a,b) => (canDo(b)-canDo(a)) || (recent.has(a.id)-recent.has(b.id)) || a.lv-b.lv);
  let pool=sorted.slice(0,4);
  if(S.pickCat==='all'){ const one=Object.keys(D.CATS).map(c => sorted.find(r => r.cat===c)).filter(Boolean); pool=one.concat(sorted.filter(r => !one.includes(r))).slice(0,4); }
  const ses=S.session && RK[S.session.rid];
  const latest=Object.entries(S.badges).sort((a,b) => b[1].localeCompare(a[1])).slice(0,3);
  v.innerHTML = `<div class="hello"><h1>${greet()}</h1><p>커피 한 잔부터 빵, 디저트, 집밥까지. 단계마다 타이머가 같이 챙겨요.</p></div>
  ${ses?`<div class="card resume"><div class="spread"><div><h2>${ico('play')}이어서 하기</h2><p class="sub">${esc(ses.n)} · ${S.session.step+1}/${ses.steps.length+1}단계</p></div><div class="row"><button class="btn ghost sm" id="sesDrop">그만두기</button><button class="btn primary" data-go="cook">계속하기</button></div></div></div>`:''}
  <div class="stats"><div class="stat"><small>이번 주 완성</small><b>${wl.length}<em>번</em></b></div><div class="stat"><small>이번 주 점수</small><b>${num(pts)}<em>점</em></b></div><div class="stat"><small>주방에 선 시간</small><b>${fmtMin(mins)}</b></div><div class="stat"><small>연속</small><b>${streak()}<em>일</em></b></div></div>
  <div class="grid2"><div>
    <div class="card chal" style="--cc:${D.CATS[ch.cat].c}"><div class="spread"><h2>${ico('flag')}이번 주 도전 ${tip('매주 월요일에 모두에게 같은 레시피가 열려요. 완성하면 점수가 2배이고, 주간 랭킹에 같은 조건으로 겨뤄요.')}</h2>${chDone?'<span class="tag ok">완성했어요</span>':'<span class="tag acc">점수 2배</span>'}</div>
      <div class="chal-body"><span class="rc-ic big">${ico(catIco(ch.cat))}</span><div class="grow"><b>${esc(ch.n)}</b><small>${D.CATS[ch.cat].n} · ${lvName(ch.lv)} · ${fmtMin(ch.min)}</small></div><button class="btn primary" data-recipe="${ch.id}">보기</button></div></div>
    <div class="card"><h2>오늘 뭐 만들까요</h2><p class="sub">시간과 분야를 고르면 지금 가진 장비로 할 수 있는 것부터 보여 줘요.</p>
      <div class="chips mb8">${[[0,'상관없음'],[15,'15분 이하'],[60,'1시간 이하'],[240,'반나절']].map(([k,n]) => `<button class="chip ${S.pickTime===k?'on':''}" data-pt="${k}">${n}</button>`).join('')}</div>
      <div class="chips mb8">${[['all','전체'],...Object.entries(D.CATS).map(([k,c]) => [k,c.n])].map(([k,n]) => `<button class="chip ${S.pickCat===k?'on':''}" data-pc="${k}">${n}</button>`).join('')}</div>
      <div class="rlist">${pool.map(r => rcard(r)).join('') || '<div class="empty"><b>조건에 맞는 레시피가 없어요</b>시간을 늘려 보세요.</div>'}</div></div>
  </div><div>
    ${timersCard()}
    <div class="card"><div class="spread"><h2>${ico('medal')}업적</h2><button class="btn sm ghost" data-go="record">모두 보기</button></div>
      <p class="sub">${Object.keys(S.badges).length} / ${D.BADGES.length}개 모았어요</p>
      ${latest.length?`<div class="list">${latest.map(([k,d]) => { const b=D.BADGES.find(x => x[0]===k)||[k,k,'']; return `<div class="li"><span class="badge on">${ico('medal')}</span><div class="grow"><b>${esc(b[1])}</b><small>${esc(b[2])}</small></div><small class="muted">${esc(d.slice(5).replace('-','.'))}</small></div>`; }).join('')}</div>`:'<div class="empty"><b>아직 업적이 없어요</b>레시피 하나를 끝까지 해 보면 첫 업적이 열려요.</div>'}</div>
    ${linkTodayCard()}
    ${kitchenRoomCard()}
  </div></div>`;
  $$('[data-pt]', v).forEach(b => b.onclick = () => { S.pickTime=+b.dataset.pt; renderToday(); });
  $$('[data-pc]', v).forEach(b => b.onclick = () => { S.pickCat=b.dataset.pc; renderToday(); });
  const dr=$('#sesDrop', v); dr && (dr.onclick = () => { if(!dr.dataset.sure){ dr.dataset.sure='1'; dr.textContent='한 번 더 누르면 그만둬요'; return; } S.session=null; saveSession(); renderToday(); });
}
const studioUrl = () => (NH ? NH.studioHref('kitchen', CFG.studio||'') : (CFG.studio||'')) + (D.TIERS[settings.tier].studio ? '#'+D.TIERS[settings.tier].studio : '#kit-cafe');
function kitchenRoomCard(){
  const z=NH ? NH.zone('kitchen') : null, zg=zoneGear();
  if(!z) return `<div class="card"><h2>${ico('cube')}내 주방 꾸미기</h2><p class="sub">${esc(D.TIERS[settings.tier].n)} 단계예요. 3D 스튜디오에서 실제 판매 상품으로 주방을 배치해 볼 수 있어요.</p>
      <p class="small muted" style="margin:-4px 0 12px">스튜디오에서 내 방에 '조리방' 구역을 칠하고 오븐을 놓으면 제과·제빵, 에스프레소 머신을 놓으면 홈카페 레시피가 바로 열려요.</p>
      <div class="row"><a class="btn" href="${esc(studioUrl())}" target="_blank" rel="noopener">${ico('ext')}꾸미기</a><button class="btn ghost" data-go="gear">장비 고르기</button></div></div>`;
  const opened = (k, what) => { const L=D.RECIPES.filter(r => r.need.includes(k)), ok=L.filter(canDo).length, rest=[...new Set(L.flatMap(missing))].map(shortNeed);
    return `${what} 레시피 <b>${L.length}개</b>가 열렸어요.${ok<L.length?` <span class="muted">지금 바로 할 수 있는 건 ${ok}개, ${esc(rest.slice(0,3).join('·'))}${rest.length>3?' 등':''}을 표시하면 더 열려요.</span>`:''}`; };
  const lines=[];
  if(zg.has('oven')) lines.push(`오븐이 있어 ${opened('oven','제과·제빵')}`); else lines.push('<span class="muted">오븐을 놓으면 제과·제빵 레시피가 열려요.</span>');
  if(zg.has('espresso')) lines.push(`에스프레소 머신이 있어 ${opened('espresso','홈카페')}`); else lines.push('<span class="muted">에스프레소 머신을 놓으면 홈카페 레시피가 열려요.</span>');
  return `<div class="card"><div class="spread"><h2>${ico('cube')}내 조리 구역 ${tip('누크 OS 스튜디오에서 칠한 구역이에요. 실제 방은 있음이거나 도착·설치한 장비만 레시피를 열어요.')}</h2><span class="tag">${esc(z.room.name||'내 방')}${z.room.kind==='virtual'?' · 드림룸':''}</span></div>
      ${lines.map(l => `<p class="small" style="margin:4px 0">${l}</p>`).join('')}
      <div class="row" style="margin-top:12px"><a class="btn" href="${esc(studioUrl())}" target="_blank" rel="noopener">${ico('cube')}꾸미기</a><button class="btn ghost" data-go="gear">장비 고르기</button></div></div>`;
}

/* ---------- 레시피 목록 ---------- */
function renderRecipes(){
  const v=$('#v-recipes'), q=S.rq.trim();
  const list=D.RECIPES.filter(r => (S.rcat==='all'||r.cat===S.rcat) && (!q || r.n.includes(q) || r.ing.some(x => x[0].includes(q))));
  v.innerHTML = `<div class="hello"><h1>레시피</h1><p>${D.RECIPES.length}가지. 모두 그램 단위라 저울만 있으면 같은 맛이 나요.</p></div>
  <div class="card"><div class="toolbar"><div class="chips">${[['all','전체'],...Object.entries(D.CATS).map(([k,c]) => [k,c.n])].map(([k,n]) => `<button class="chip ${S.rcat===k?'on':''}" data-rc="${k}">${n}</button>`).join('')}</div>
    <input type="search" id="rq" placeholder="이름이나 재료로 찾기" value="${esc(S.rq)}" aria-label="레시피 찾기"></div>
    ${Object.entries(D.CATS).filter(([k]) => S.rcat==='all'||S.rcat===k).map(([k,c]) => { const L=list.filter(r => r.cat===k); return L.length ? `<h3 class="cath">${ico(catIco(k))}${c.n} <small>${L.length}</small></h3><div class="rgrid">${L.map(r => rcard(r)).join('')}</div>` : ''; }).join('') || '<div class="empty"><b>찾는 레시피가 없어요</b>다른 말로 찾아보세요.</div>'}
  </div>`;
  $$('[data-rc]', v).forEach(b => b.onclick = () => { S.rcat=b.dataset.rc; renderRecipes(); });
  const qi=$('#rq', v); qi.oninput = () => { S.rq=qi.value; const pos=qi.selectionStart; renderRecipes(); const n=$('#rq'); n.focus(); n.setSelectionRange(pos,pos); };
}

/* ---------- 연습(단계별 진행) ---------- */
function startSession(rid, f=1){
  if(S.session && S.session.rid!==rid && S.session.step>0 && !confirm('하던 연습이 있어요. 새로 시작할까요?')) return;
  S.session={rid, f, step:0, started:Date.now(), checked:{}}; saveSession(); go('cook');
}
function renderCook(){
  const v=$('#v-cook'), ss=S.session, r=ss&&RK[ss.rid]; if(!r){ go('today'); return; }
  const total=r.steps.length+1, i=ss.step, st=i>0 ? r.steps[i-1] : null;
  const run=S.timers.filter(t => t.rid===r.id);
  v.innerHTML = `<div class="cook-top"><button class="btn ghost sm" id="ckOut">${ico('left')}나가기</button><div class="grow"><b>${esc(r.n)}</b><small>${i===0?'재료 준비':`${i}/${r.steps.length}단계`} · ${scaleLabel(r, ss.f)}</small></div><span class="tag">${fmtMin(Math.round((Date.now()-ss.started)/60000))} 지남</span></div>
  <div class="stepbar" aria-hidden="true">${Array.from({length:total}, (_, k) => `<i class="${k<i?'done':k===i?'now':''}"></i>`).join('')}</div>
  ${i===0 ? `<div class="card cook-card"><h2>재료 준비</h2><p class="sub">시작 전에 모두 계량해 두면(미장플라스) 실수가 확 줄어요. 다 꺼냈으면 체크해요.</p>${ingTable(r, ss.f, {check:true, pct:false})}${r.tools.length?`<p class="small muted">도구: ${esc(r.tools.join(', '))}</p>`:''}</div>`
  : `<div class="card cook-card"><span class="stepno">${i}</span><p class="steptext">${esc(st.t)}</p>
      ${st.tm?`<div class="row"><button class="btn primary big" id="ckTm">${ico('timer')}${fmtTm(st.tm)} 타이머 시작</button></div>`:''}</div>`}
  ${run.length?`<div class="card"><h2>${ico('timer')}돌아가는 타이머</h2>${run.map(timerRow).join('')}</div>`:''}
  <div class="cook-nav"><button class="btn big" id="ckPrev" ${i===0?'disabled':''}>${ico('left')}이전</button>${i<total-1?`<button class="btn primary big" id="ckNext">다음${ico('right')}</button>`:`<button class="btn primary big" id="ckDone">${ico('check')}완성했어요</button>`}</div>
  <details class="card"><summary>전체 순서 보기</summary><ol class="steps">${r.steps.map((s2,k) => `<li class="${k+1<i?'muted':''}${k+1===i?' cur':''}"><button class="linkbtn" data-jump="${k+1}">${esc(s2.t)}</button></li>`).join('')}</ol><div class="note">${esc(r.tip)}</div></details>`;
  if(i===0) $$('.ing input', v).forEach((c, k) => { c.checked=!!ss.checked[k]; c.onchange = () => { ss.checked[k]=c.checked; saveSession(); }; });
  $('#ckOut', v).onclick = () => go('today');
  $('#ckPrev', v).onclick = () => { ss.step=Math.max(0, i-1); saveSession(); renderCook(); };
  const nx=$('#ckNext', v); nx && (nx.onclick = () => { ss.step=i+1; saveSession(); renderCook(); scrollTo({top:0}); });
  const dn=$('#ckDone', v); dn && (dn.onclick = finishSheet);
  const tb=$('#ckTm', v); tb && (tb.onclick = () => { addTimer(st.tm, `${r.n} ${i}단계`, r.id); renderCook(); });
  $$('[data-jump]', v).forEach(b => b.onclick = () => { ss.step=+b.dataset.jump; saveSession(); renderCook(); scrollTo({top:0}); });
  bindTimerRows(v);
}
const scaleLabel = (r, f) => `${Math.round(r.serve*f*100)/100}${r.unit}`;
function finishSheet(){
  const ss=S.session, r=RK[ss.rid]; let stars=4;
  const draw = s => $$('.starbtn', s).forEach((b,k) => b.classList.toggle('on', k<stars));
  openSheet(`<h2>완성했어요</h2><p class="sub">${esc(r.n)} · ${fmtMin(Math.max(1, Math.round((Date.now()-ss.started)/60000)))} 걸렸어요. 결과에 별을 주면 점수와 다음 연습에 반영돼요.</p>
    <div class="stars" role="radiogroup" aria-label="별점">${[1,2,3,4,5].map(n => `<button class="starbtn" data-s="${n}" aria-label="별 ${n}개">${ico('star')}</button>`).join('')}</div>
    <label class="f"><span class="lt">메모 ${tip('다음에 바꿀 점을 적어 두면 같은 레시피를 열 때 위에 보여 줘요. 예: 2분 덜 굽기, 설탕 10g 줄이기')}</span><textarea id="fnNote" rows="3" placeholder="다음엔 이렇게 해 볼래요"></textarea></label>
    <div class="foot"><button class="btn ghost" id="fnBack">아직이에요</button><button class="btn primary" id="fnOk">기록하기</button></div>`, s => {
    $$('.starbtn', s).forEach(b => b.onclick = () => { stars=+b.dataset.s; draw(s); }); draw(s);
    $('#fnBack', s).onclick = closeSheet;
    $('#fnOk', s).onclick = () => { const note=$('#fnNote', s).value.trim(); closeSheet(); logFinish(stars, note); };
  });
}
function logFinish(stars, note){
  const ss=S.session, r=RK[ss.rid], t=today(), ch=challenge().id===r.id && !weekLogs().some(l => l.rid===r.id && l.ch);
  const dur=Math.max(1, Math.min(r.min*2+60, Math.round((Date.now()-ss.started)/60000)));
  const pts=Math.round([0,10,20,35][r.lv]*(0.6+0.1*stars)*(ch?2:1));
  const log={id:uid(), rid:r.id, cat:r.cat, date:t, at:new Date().toISOString(), hour:new Date().getHours(), dur, stars, note, pts, ch, f:ss.f};
  S.logs.push(log); saveLogs(); S.session=null; saveSession();
  S.timers=S.timers.filter(x => x.rid!==r.id); saveTimers();
  const got=checkBadges(); syncLink();
  go('record');
  toast(`${pts}점을 얻었어요${ch?' (도전 2배)':''}${got.length?` · 새 업적 ${got.length}개`:''}`);
}

/* ---------- 타이머 (여러 개가 동시에, 새로고침해도 이어져요) ---------- */
function addTimer(sec, label, rid){ S.timers.push({id:uid(), label, rid, total:sec, end:Date.now()+sec*1000}); saveTimers(); askNotify(); tickNow(); toast(`${fmtTm(sec)} 타이머를 켰어요`); }
function timerRow(t){ const left=t.paused!=null ? t.paused : (t.end-Date.now())/1000, k=Math.max(0, left/t.total), C=2*Math.PI*20;
  return `<div class="trow" data-tid="${t.id}"><svg class="ring" viewBox="0 0 48 48"><circle cx="24" cy="24" r="20"/><circle class="on" cx="24" cy="24" r="20" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-k)}"/></svg>
    <div class="grow"><b class="tleft">${fmtSec(left)}</b><small>${esc(t.label)}</small></div>
    <button class="icon-btn" data-tp="${t.id}" aria-label="${t.paused!=null?'다시 시작':'잠깐 멈춤'}">${ico(t.paused!=null?'play':'pause')}</button><button class="icon-btn" data-tx="${t.id}" aria-label="타이머 끄기">${ico('x')}</button></div>`; }
function timersCard(){ return S.timers.length ? `<div class="card"><h2>${ico('timer')}타이머</h2>${S.timers.map(timerRow).join('')}</div>` : ''; }
function bindTimerRows(root){
  $$('[data-tx]', root).forEach(b => b.onclick = () => { S.timers=S.timers.filter(t => t.id!==b.dataset.tx); saveTimers(); render(); drawDock(); });
  $$('[data-tp]', root).forEach(b => b.onclick = () => { const t=S.timers.find(x => x.id===b.dataset.tp); if(!t) return;
    if(t.paused!=null){ t.end=Date.now()+t.paused*1000; delete t.paused; } else t.paused=Math.max(0, (t.end-Date.now())/1000); saveTimers(); render(); drawDock(); });
}
let actx;
function beep(){ if(!settings.sound) return; try { actx=actx||new (window.AudioContext||window.webkitAudioContext)(); [0,.3,.6,1.2,1.5,1.8].forEach(t => { const o=actx.createOscillator(), g=actx.createGain(); o.frequency.value=t<1?880:1046; g.gain.setValueAtTime(.0001, actx.currentTime+t); g.gain.exponentialRampToValueAtTime(.25, actx.currentTime+t+.02); g.gain.exponentialRampToValueAtTime(.0001, actx.currentTime+t+.2); o.connect(g).connect(actx.destination); o.start(actx.currentTime+t); o.stop(actx.currentTime+t+.22); }); } catch(e){} }
function askNotify(){ try { if('Notification' in window && Notification.permission==='default') Notification.requestPermission(); } catch(e){} }
function notify(t){ beep(); navigator.vibrate && navigator.vibrate([300,120,300,120,300]); toast(`${t.label} 시간이 다 됐어요`);
  try { if('Notification' in window && Notification.permission==='granted' && document.hidden) new Notification('조리방 타이머', {body:`${t.label} 시간이 다 됐어요`, icon:'icon-192.png', tag:t.id}); } catch(e){} }
function tickNow(){
  const now=Date.now(), done=S.timers.filter(t => t.paused==null && t.end<=now);
  if(done.length){ done.forEach(notify); S.timers=S.timers.filter(t => !done.includes(t)); saveTimers(); if(S.tab==='cook'||S.tab==='today') render(); }
  $$('.trow').forEach(row => { const t=S.timers.find(x => x.id===row.dataset.tid); if(!t) return; const left=t.paused!=null?t.paused:(t.end-now)/1000, C=2*Math.PI*20;
    row.querySelector('.tleft').textContent=fmtSec(left); row.querySelector('circle.on').setAttribute('stroke-dashoffset', C*(1-Math.max(0,left/t.total))); });
  drawDock();
}
function drawDock(){ const d=$('#dock'), live=S.timers; if(!live.length || S.tab==='cook'){ d.hidden=true; return; }
  const t=live.slice().sort((a,b) => (a.paused??(a.end-Date.now())/1000)-(b.paused??(b.end-Date.now())/1000))[0], left=t.paused!=null?t.paused:(t.end-Date.now())/1000;
  d.hidden=false; d.innerHTML=`${ico('timer')}<b>${fmtSec(left)}</b><small>${esc(t.label)}${live.length>1?` 외 ${live.length-1}개`:''}</small>${S.session?'<button class="btn sm primary" data-go="cook">연습으로</button>':''}`; }
setInterval(tickNow, 500);
let wakeLock=null;
async function wake(on){ try { if(on && 'wakeLock' in navigator && !wakeLock){ wakeLock=await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => wakeLock=null); } else if(!on && wakeLock){ wakeLock.release(); wakeLock=null; } } catch(e){} }
document.addEventListener('visibilitychange', () => { if(!document.hidden){ tickNow(); if(S.tab==='cook') wake(true); } });

/* ---------- 계산 ---------- */
function calcFactor(r){ const c=S.calc;
  if(c.mode==='serve') return Math.max(.05, +c.v||1);
  if(c.mode==='round') return Math.pow((+c.b||1)/(+c.a||1), 2);
  if(c.mode==='rect') return ((+c.rb[0]||1)*(+c.rb[1]||1))/((+c.ra[0]||1)*(+c.ra[1]||1));
  if(c.mode==='dough') return (+c.tg||doughSum(r))/doughSum(r);
  return 1; }
function renderCalc(){
  const v=$('#v-calc'), c=S.calc, r=RK[c.rid]||D.RECIPES[0], f=calcFactor(r);
  v.innerHTML = `<div class="hello"><h1>계산</h1><p>분량 늘리기, 틀 크기 바꾸기, 이스트·계량·커피 비율·오븐 온도까지 한곳에서요.</p></div>
  <div class="grid2"><div>
    <div class="card"><h2>${ico('scale')}배합 늘리고 줄이기 ${tip('모든 재료를 같은 비율로 바꿔요. 틀 크기는 바닥 넓이 비율로 계산해요(높이는 같다고 봐요).')}</h2>
      <div class="fgrid"><label class="f full"><span class="lt">레시피</span><select id="cR">${Object.entries(D.CATS).map(([k,cc]) => `<optgroup label="${cc.n}">${D.RECIPES.filter(x => x.cat===k).map(x => `<option value="${x.id}" ${x.id===r.id?'selected':''}>${esc(x.n)}</option>`).join('')}</optgroup>`).join('')}</select></label></div>
      <div class="seg mt8" role="tablist">${[['serve','배수'],['round','원형틀'],['rect','사각틀'],['dough','총 반죽 무게']].map(([k,n]) => `<button data-cm="${k}" class="${c.mode===k?'on':''}">${n}</button>`).join('')}</div>
      <div class="fgrid mt8">${c.mode==='serve'?`<label class="f"><span class="lt">몇 배로</span><input type="number" id="cV" step="0.25" min="0.25" value="${+c.v||1}"></label><div class="f"><span class="lt">결과 분량</span><b class="big-num">${scaleLabel(r,f)}</b></div>`
        : c.mode==='round'?`<label class="f"><span class="lt">레시피 틀 지름(cm)</span><input type="number" id="cA" value="${c.a}"></label><label class="f"><span class="lt">내 틀 지름(cm)</span><input type="number" id="cB" value="${c.b}"></label>`
        : c.mode==='rect'?`<label class="f"><span class="lt">레시피 틀 가로×세로(cm)</span><span class="row nowrap"><input type="number" id="cRa0" value="${c.ra[0]}"><input type="number" id="cRa1" value="${c.ra[1]}"></span></label><label class="f"><span class="lt">내 틀 가로×세로(cm)</span><span class="row nowrap"><input type="number" id="cRb0" value="${c.rb[0]}"><input type="number" id="cRb1" value="${c.rb[1]}"></span></label>`
        : `<label class="f"><span class="lt">원래 반죽 무게</span><b class="big-num">${num(doughSum(r))}g</b></label><label class="f"><span class="lt">원하는 반죽 무게(g)</span><input type="number" id="cTg" value="${c.tg||Math.round(doughSum(r))}"></label>`}</div>
      <p class="sub mt8">배율 <b>${Math.round(f*100)/100}배</b></p>
      ${ingTable(r, f)}
      <div class="foot"><button class="btn primary" id="cGo">${ico('play')}이 분량으로 연습</button></div></div>
  </div><div>
    <div class="card"><h2>이스트 바꾸기 ${tip('인스턴트 드라이 1 = 활성 드라이 1.25 = 생이스트 3 의 무게 비율이에요. 생이스트는 냉장 보관, 2주 안에 써요.')}</h2>
      <div class="fgrid"><label class="f"><span class="lt">가진 이스트</span><select id="yF"><option value="1">인스턴트 드라이</option><option value="1.25">활성 드라이</option><option value="3">생이스트</option></select></label><label class="f"><span class="lt">레시피 양(g)</span><input type="number" id="yG" value="4" step="0.5"></label></div><p class="out" id="yOut"></p></div>
    <div class="card"><h2>계량 바꾸기 ${tip('한국 계량컵 1컵은 200ml예요(미국 컵 240ml와 달라요). 1큰술 15ml, 1작은술 5ml. 가루는 체 쳐서 깎아 담은 평균값이에요.')}</h2>
      <div class="fgrid"><label class="f"><span class="lt">재료</span><select id="mI">${D.DENS.map((d,k) => `<option value="${k}">${esc(d[0])}</option>`).join('')}</select></label>
      <label class="f"><span class="lt">양</span><span class="row nowrap"><input type="number" id="mQ" value="1" step="0.5"><select id="mU">${Object.keys(D.SPOON).map(u => `<option>${u}</option>`).join('')}</select></span></label></div><p class="out" id="mOut"></p></div>
    <div class="card"><h2>${ico('coffee')}커피 비율</h2>
      <div class="fgrid"><label class="f"><span class="lt">원두(g)</span><input type="number" id="kB" value="15"></label><label class="f"><span class="lt">비율 1:</span><select id="kR">${[[2,'에스프레소 1:2'],[10,'콜드브루 원액 1:10'],[15,'진하게 1:15'],[16,'기본 1:16'],[17,'연하게 1:17']].map(([k,n]) => `<option value="${k}" ${k===16?'selected':''}>${n}</option>`).join('')}</select></label></div><p class="out" id="kOut"></p></div>
    <div class="card"><h2>오븐 온도 ${tip('컨벡션(팬) 오븐은 뜨거운 바람이 돌아서 같은 온도에서 더 빨리 익어요. 레시피가 일반 오븐 기준이면 10~20도 낮춰요. 미니 오븐은 윗불이 가까워 윗면이 먼저 타기 쉬워요.')}</h2>
      <div class="fgrid"><label class="f"><span class="lt">레시피 온도</span><span class="row nowrap"><input type="number" id="oT" value="180"><select id="oU"><option value="c">°C</option><option value="f">°F</option></select></span></label>
      <label class="f"><span class="lt">내 오븐</span><select id="oK"><option value="std">일반(위아래 열선)</option><option value="conv" selected>컨벡션(팬)</option><option value="mini">미니 오븐</option></select></label></div><p class="out" id="oOut"></p></div>
  </div></div>`;
  const re = () => { renderCalc(); };
  $('#cR', v).onchange = e => { c.rid=e.target.value; c.tg=0; re(); };
  $$('[data-cm]', v).forEach(b => b.onclick = () => { c.mode=b.dataset.cm; re(); });
  const bindN = (id, set) => { const el=$(id, v); el && (el.onchange = () => { set(+el.value); markUsed('scaler'); re(); }); };
  bindN('#cV', x => c.v=x); bindN('#cA', x => c.a=x); bindN('#cB', x => c.b=x); bindN('#cTg', x => c.tg=x);
  bindN('#cRa0', x => c.ra[0]=x); bindN('#cRa1', x => c.ra[1]=x); bindN('#cRb0', x => c.rb[0]=x); bindN('#cRb1', x => c.rb[1]=x);
  $('#cGo', v).onclick = () => startSession(r.id, f);
  const y = () => { const g=+$('#yG',v).value||0, k=+$('#yF',v).value; const inst=g; $('#yOut',v).innerHTML = `인스턴트 <b>${Math.round(inst*10)/10}g</b> · 활성 드라이 <b>${Math.round(inst*1.25*10)/10}g</b> · 생이스트 <b>${Math.round(inst*3*10)/10}g</b>${k!==1?`<br><small class="muted">레시피가 인스턴트 ${g}g이면, 가진 이스트로는 ${Math.round(g*k*10)/10}g 넣어요.</small>`:''}`; };
  const mm = () => { const d=D.DENS[+$('#mI',v).value], ml=(+$('#mQ',v).value||0)*D.SPOON[$('#mU',v).value]; $('#mOut',v).innerHTML = `${ml}ml ≈ <b>${Math.round(ml*d[1])}g</b>`; };
  const kk = () => { const b=+$('#kB',v).value||0, r2=+$('#kR',v).value; $('#kOut',v).innerHTML = r2===2 ? `에스프레소 추출량 <b>${b*2}g</b> (25~30초)` : `물 <b>${Math.round(b*r2)}g</b>${r2===10?' · 마실 때 물이나 우유와 1:1':''}`; };
  const oo = () => { let t=+$('#oT',v).value||0; if($('#oU',v).value==='f') t=(t-32)*5/9; t=Math.round(t); const k=$('#oK',v).value;
    $('#oOut',v).innerHTML = k==='conv' ? `<b>${t-15}°C</b> 안팎 (레시피 ${t}°C에서 15도 낮춤). 굽는 시간은 그대로 두고 마지막 5분은 지켜봐요.` : k==='mini' ? `<b>${t-10}°C</b>로 시작하고 윗면이 진해지면 호일을 덮어요. 예열은 15분 넉넉히요.` : `<b>${t}°C</b> 그대로예요. 화씨로는 ${Math.round(t*9/5+32)}°F.`; };
  ['#yG','#yF'].forEach(id => $(id,v).oninput=y); ['#mI','#mQ','#mU'].forEach(id => $(id,v).oninput=mm); ['#kB','#kR'].forEach(id => $(id,v).oninput=kk); ['#oT','#oU','#oK'].forEach(id => $(id,v).oninput=oo);
  y(); mm(); kk(); oo();
}
function markUsed(k){ if(S.used[k]) return; S.used[k]=1; LS.set('used', S.used); const got=checkBadges(); got.length && toast(`새 업적: ${got.map(b => b[1]).join(', ')}`); }

/* ---------- 장비 ---------- */
function unlockGain(k){ const was=D.RECIPES.filter(canDo).length; const keep=settings.own[k]; settings.own[k]=1; const now=D.RECIPES.filter(canDo).length; if(keep) settings.own[k]=keep; else delete settings.own[k]; return now-was; }
function nextBuys(){ return Object.entries(D.GEAR).filter(([k,g]) => !owns(k) && !(g.same && owns(g.same)) && g.p>0).map(([k,g]) => ({k, g, gain:unlockGain(k)})).filter(x => x.gain>0)
  .sort((a,b) => (b.gain/(b.g.p/1e5+.3)) - (a.gain/(a.g.p/1e5+.3))).slice(0,3); }
function renderGear(){
  const v=$('#v-gear'), can=D.RECIPES.filter(canDo).length, nb=nextBuys(), ownSum=Object.keys(settings.own).reduce((a,k) => a+((D.GEAR[k]||{}).p||0), 0);
  v.innerHTML = `<div class="hello"><h1>장비</h1><p>가진 장비를 표시하면 할 수 있는 레시피와 다음에 살 만한 것을 골라 줘요. 가격은 판매처에서 12월 8일에 읽은 값이에요.</p></div>
  <div class="stats"><div class="stat"><small>할 수 있는 레시피</small><b>${can}<em>/ ${D.RECIPES.length}</em></b></div><div class="stat"><small>표시한 장비</small><b>${Object.keys(settings.own).filter(k => k!=='basic').length}<em>개</em></b></div><div class="stat"><small>장비 값 합계</small><b>${num(ownSum/1e4)}<em>만원</em></b></div></div>
  <div class="card"><h2>${ico('cube')}주방 단계 ${tip('3D 스튜디오의 주방 시안과 같은 단계예요. 단계를 고르면 그 시안의 장비가 모두 표시되고, 하나씩 끄고 켤 수 있어요.')}</h2>
    <div class="tiers">${D.TIERS.map(t => `<button class="tier ${settings.tier===t.k?'on':''}" data-tier="${t.k}"><b>${esc(t.n)}</b><small>${esc(t.s)}</small></button>`).join('')}</div>
    <div class="row mt8"><a class="btn" href="${esc(studioUrl())}" target="_blank" rel="noopener">${ico('ext')}이 단계 3D로 보기</a></div></div>
  <div class="grid2"><div>
    <div class="card"><h2>가진 장비</h2><p class="sub">눌러서 있어요·없어요를 바꿔요. 이름을 누르면 판매처로 가요.</p>
    ${Object.entries({coffee:'커피', bake:'제과제빵', cook:'요리'}).map(([cat,cn]) => `<h3>${cn}</h3><div class="list">${Object.entries(D.GEAR).filter(([,g]) => g.cat===cat).map(([k,g]) => `<div class="li gear ${owns(k)&&settings.own[k]?'own':''}">
      <button class="chk ${settings.own[k]?'on':''}" data-own="${k}" aria-pressed="${!!settings.own[k]}" aria-label="${esc(g.n)} 있어요" ${k==='basic'?'disabled':''}>${ico('check')}</button>
      <div class="grow">${g.url?`<a href="${esc(g.url)}" target="_blank" rel="noopener"><b>${esc(g.n)}</b></a>`:`<b>${esc(g.n)}</b>`}<small>${esc(g.d)}${g.src?` · ${esc(g.src)}`:''}</small></div><b class="price">${g.p?won(g.p):'집에 있는 것'}</b></div>`).join('')}</div>`).join('')}</div>
  </div><div>
    <div class="card"><h2>${ico('bolt')}다음에 사면 좋은 것 ${tip('값에 비해 새로 열리는 레시피가 많은 순서예요. 같은 종류(오븐·믹서·에스프레소 머신)는 하나만 있으면 돼요.')}</h2>
      ${nb.length?`<div class="list">${nb.map(x => `<a class="li" href="${esc(x.g.url)}" target="_blank" rel="noopener"><div class="grow"><b>${esc(x.g.n)}</b><small>레시피 ${x.gain}개가 새로 열려요 · ${esc(x.g.src)}</small></div><b class="price">${won(x.g.p)}</b></a>`).join('')}</div>`:'<div class="empty"><b>모든 레시피를 할 수 있어요</b>이제 실력만 남았어요.</div>'}</div>
    <div class="card"><h2>공간 가구 ${tip('3D 스튜디오 주방 시안에 들어가는 큰 가구예요. 원룸이면 KNOXHULT 한 줄과 작은 아일랜드만으로도 홈카페가 돼요.')}</h2>
      <div class="list">${Object.values(D.SPACE).map(g => `<a class="li" href="${esc(g.url)}" target="_blank" rel="noopener"><div class="grow"><b>${esc(g.n)}</b><small>${esc(g.src)}</small></div><b class="price">${won(g.p)}</b></a>`).join('')}</div></div>
    <div class="card"><h2>잠긴 레시피</h2>${(() => { const L=D.RECIPES.filter(r => !canDo(r)); return L.length ? `<div class="rlist">${L.map(r => rcard(r)).join('')}</div>` : '<div class="empty"><b>잠긴 레시피가 없어요</b></div>'; })()}</div>
  </div></div>`;
  $$('[data-own]', v).forEach(b => b.onclick = () => { const k=b.dataset.own; if(settings.own[k]) delete settings.own[k]; else settings.own[k]=1; saveSettings(); const got=checkBadges(); renderGear(); got.length && toast(`새 업적: ${got.map(x => x[1]).join(', ')}`); });
  $$('[data-tier]', v).forEach(b => b.onclick = () => { const t=D.TIERS[+b.dataset.tier]; settings.tier=t.k; settings.own={}; t.gear.forEach(k => settings.own[k]=1); saveSettings(); checkBadges(); renderGear(); toast(`${t.n} 장비로 표시했어요`); });
}

/* ---------- 업적 ---------- */
function badgeTests(){
  const L=S.logs, kinds=c => new Set(L.filter(l => l.cat===c).map(l => l.rid)).size, cnt=c => L.filter(l => l.cat===c).length;
  const per={}; L.forEach(l => per[l.rid]=(per[l.rid]||0)+1);
  return {first:L.length>=1, coffee3:kinds('coffee')>=3, morning:L.some(l => l.cat==='coffee' && l.hour<8), bread1:cnt('bread')>=1, pastry3:kinds('pastry')>=3, cook5:cnt('cook')>=5,
    all4:['coffee','bread','pastry','cook'].every(c => cnt(c)), streak3:streak()>=3, streak7:streak()>=7, total10:L.length>=10, total30:L.length>=30, star5:L.some(l => l.stars===5),
    lv3:L.some(l => (RK[l.rid]||{}).lv>=3), repeat3:Object.values(per).some(n => n>=3), challenge1:L.some(l => l.ch), challenge4:L.filter(l => l.ch).length>=4,
    scaler:!!S.used.scaler, gear3:Object.keys(settings.own).filter(k => k!=='basic').length>=3, hours10:L.reduce((a,l) => a+(l.dur||0), 0)>=600, night:L.some(l => l.hour>=22)};
}
function checkBadges(){ const T=badgeTests(), got=[]; D.BADGES.forEach(b => { if(T[b[0]] && !S.badges[b[0]]){ S.badges[b[0]]=today(); got.push(b); } }); if(got.length) LS.set('badges', S.badges); return got; }

/* ---------- 기록 ---------- */
function renderRecord(){
  const v=$('#v-record'), L=S.logs.slice().reverse(), month=S.logs.filter(l => l.date.slice(0,7)===today().slice(0,7));
  const byCat=Object.keys(D.CATS).map(k => [k, S.logs.filter(l => l.cat===k).length]), mx=Math.max(1, ...byCat.map(x => x[1]));
  v.innerHTML = `<div class="hello"><h1>기록</h1><p>완성한 레시피, 업적, 그리고 같은 조건으로 겨루는 랭킹이에요.</p></div>
  <div class="stats"><div class="stat"><small>모두 완성</small><b>${S.logs.length}<em>번</em></b></div><div class="stat"><small>이달 요리한 날</small><b>${new Set(month.map(l => l.date)).size}<em>일</em></b></div><div class="stat"><small>업적</small><b>${Object.keys(S.badges).length}<em>/ ${D.BADGES.length}</em></b></div><div class="stat"><small>평균 별점</small><b>${S.logs.length?(S.logs.reduce((a,l) => a+l.stars, 0)/S.logs.length).toFixed(1):'-'}</b></div></div>
  <div class="grid2"><div>
    <div class="card"><h2>${ico('record')}랭킹 ${tip('게임방·운동방과 같은 공용 랭킹판이에요. 주간 점수는 난이도와 별점으로 매기고, 이번 주 도전 레시피는 2배예요. 기록 자체는 이 기기에만 있고, 올리기를 누를 때 합계만 올라가요.')}</h2>
      <div class="spread"><div class="seg">${[['pts','이번 주 점수'],['days','이달 요리한 날']].map(([k,n]) => `<button data-rb="${k}" class="${S.rankBoard===k?'on':''}">${n}</button>`).join('')}</div><button class="btn sm primary" id="rkUp">${ico('share')}내 기록 올리기</button></div>
      <div id="rkBody" class="mt8"><div class="empty">불러오는 중이에요</div></div></div>
    <div class="card"><h2>완성한 기록</h2>${L.length?`<div class="list">${L.slice(0,40).map(l => { const r=RK[l.rid]||{n:l.rid}; return `<button class="li" data-recipe="${esc(l.rid)}"><span class="rc-ic sm" style="--cc:${(D.CATS[l.cat]||{}).c}">${ico(catIco(l.cat))}</span><div class="grow"><b>${esc(r.n)}${l.ch?' <em class="tag acc">도전</em>':''}</b><small>${fmtDay(l.date)} · ${fmtMin(l.dur)} · ${'★'.repeat(l.stars)}${l.note?' · '+esc(l.note):''}</small></div><b>${l.pts}점</b></button>`; }).join('')}</div>`:'<div class="empty"><b>아직 기록이 없어요</b>레시피를 하나 끝까지 해 보세요.</div>'}</div>
  </div><div>
    <div class="card"><h2>분야별</h2><div class="hbars">${byCat.map(([k,n]) => `<div class="hb"><span>${D.CATS[k].n}</span><i style="width:${n/mx*100}%;background:${D.CATS[k].c}"></i><b>${n}</b></div>`).join('')}</div></div>
    <div class="card"><h2>${ico('medal')}업적 ${Object.keys(S.badges).length}/${D.BADGES.length}</h2><div class="badges">${D.BADGES.map(b => `<div class="bdg ${S.badges[b[0]]?'on':''}" data-tip="${esc(b[2])}${S.badges[b[0]]?` (${S.badges[b[0]]})`:''}"><span class="badge">${ico(S.badges[b[0]]?'medal':'lock')}</span><small>${esc(b[1])}</small></div>`).join('')}</div></div>
    <div class="card"><h2>설정</h2><div class="list">
      <div class="li"><div class="grow"><b>타이머 소리</b><small>시간이 다 되면 소리와 진동으로 알려요</small></div><button class="chk ${settings.sound?'on':''}" id="stSound" aria-pressed="${settings.sound}">${ico('check')}</button></div>
      <div class="li"><div class="grow"><b>다른 방과 나누기 (누크 링크)</b><small>오늘 만든 것과 주간 도전을 같은 기기의 다른 방에 보여 줘요</small></div><button class="chk ${settings.share?'on':''}" id="stShare" aria-pressed="${settings.share}">${ico('check')}</button></div>
      <div class="li"><div class="grow"><b>기록 내보내기</b><small>다른 기기로 옮길 때 쓰는 파일이에요</small></div><button class="btn sm" id="stExp">내보내기</button><button class="btn sm ghost" id="stImp">가져오기</button></div></div></div>
  </div></div>`;
  $$('[data-rb]', v).forEach(b => b.onclick = () => { S.rankBoard=b.dataset.rb; renderRecord(); });
  $('#rkUp', v).onclick = async e => { const b=e.currentTarget; b.disabled=true; try { await submitRank(); toast('랭킹에 올렸어요'); loadBoard(); } catch(err){ toast(err.message||'올리지 못했어요'); if(/로그인/.test(err.message||'')) $('#userBtn').click(); } b.disabled=false; };
  $('#stSound', v).onclick = () => { settings.sound=!settings.sound; saveSettings(); renderRecord(); };
  $('#stShare', v).onclick = () => { settings.share=!settings.share; saveSettings(); syncLink(); renderRecord(); };
  $('#stExp', v).onclick = () => { const blob=new Blob([JSON.stringify({v:1, settings, logs:S.logs, badges:S.badges}, null, 1)], {type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`조리방-기록-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); };
  $('#stImp', v).onclick = () => $('#backupIn').click();
  loadBoard();
}
$('#backupIn').onchange = async e => { const f=e.target.files[0]; e.target.value=''; if(!f) return; try { const j=JSON.parse(await f.text()); if(!Array.isArray(j.logs)) throw 0;
  const have=new Set(S.logs.map(l => l.id)); j.logs.forEach(l => { if(!have.has(l.id)) S.logs.push(l); }); S.logs.sort((a,b) => (a.at||'').localeCompare(b.at||'')); saveLogs();
  Object.assign(S.badges, j.badges||{}); LS.set('badges', S.badges); toast(`기록 ${j.logs.length}개를 합쳤어요`); render(); } catch(err){ toast('이 파일은 읽을 수 없어요'); } };
const boardKey = k => k==='days' ? `month:${today().slice(0,7)}:days` : `week:${isoWeek(today())}:pts`;
const boardUnit = {pts:'점', days:'일'};
async function loadBoard(){
  const body=$('#rkBody'); if(!body) return;
  if(!sbOn()){ body.innerHTML='<div class="empty"><b>랭킹을 준비하고 있어요</b></div>'; return; }
  try {
    const u=await sbUser(), rows=await sbReq(`/rest/v1/game_best?select=user_id,nickname,score,created_at&game=eq.kitchen&board=eq.${encodeURIComponent(boardKey(S.rankBoard))}&order=score.desc,created_at.asc&limit=50`, {auth:false});
    if(!rows.length){ body.innerHTML='<div class="empty"><b>아직 올라온 기록이 없어요</b>첫 번째로 올려 보세요.</div>'; return; }
    body.innerHTML = `<div class="list">${rows.map((r,i) => `<div class="li ${u&&r.user_id===u.id?'me':''}"><span class="rankno ${i<3?'top':''}">${i+1}</span><div class="grow"><b>${esc(r.nickname)}</b></div><b>${num(r.score)}${boardUnit[S.rankBoard]}</b></div>`).join('')}</div>`;
  } catch(e){ body.innerHTML=`<div class="empty"><b>${esc(e instanceof TypeError?'랭킹을 불러오지 못했어요':e.message)}</b>${e instanceof TypeError?'인터넷 연결을 확인하고 다시 열어 주세요.':''}</div>`; }
}

/* ---------- 랭킹 (Supabase, 연습실·옷장·운동방·게임방과 같은 로그인) ---------- */
const SB = {url:(CFG.supabaseUrl||'').replace(/\/+$/, ''), key:CFG.supabaseKey||''};
const sbOn = () => !!(SB.url && SB.key);
const AUTH = { get s(){ try{ return JSON.parse(localStorage.getItem('vp.sbSession')); }catch(e){ return null; } }, set s(v){ try{ v ? localStorage.setItem('vp.sbSession', JSON.stringify(v)) : localStorage.removeItem('vp.sbSession'); }catch(e){} }, user:null };
(function takeAuthFromHash(){ if(!/access_token=/.test(location.hash)) return; const h=new URLSearchParams(location.hash.slice(1));
  AUTH.s={access_token:h.get('access_token'), refresh_token:h.get('refresh_token'), expires_at:Math.floor(Date.now()/1000)+(+h.get('expires_in')||3600)};
  history.replaceState(null, '', location.pathname+'#record'); })();
function sbHeaders(extra={}, auth=true){ const h={apikey:SB.key, ...extra}, s=AUTH.s; if(auth && s && s.access_token) h.Authorization='Bearer '+s.access_token; else if(!SB.key.startsWith('sb_')) h.Authorization='Bearer '+SB.key; return h; }
async function sbFresh(){ const s=AUTH.s; if(!s) return null; if(s.expires_at-60 > Date.now()/1000) return s;
  try { const r=await fetch(`${SB.url}/auth/v1/token?grant_type=refresh_token`, {method:'POST', headers:sbHeaders({'Content-Type':'application/json'}, false), body:JSON.stringify({refresh_token:s.refresh_token})}); if(!r.ok) throw 0; const j=await r.json();
    AUTH.s={access_token:j.access_token, refresh_token:j.refresh_token, expires_at:Math.floor(Date.now()/1000)+(j.expires_in||3600)}; return AUTH.s; } catch(e){ AUTH.s=null; AUTH.user=null; return null; } }
async function sbUser(){ if(AUTH.user) return AUTH.user; if(!sbOn() || !(await sbFresh())) return null; try { const r=await fetch(`${SB.url}/auth/v1/user`, {headers:sbHeaders()}); if(!r.ok) throw 0; return AUTH.user=await r.json(); } catch(e){ return null; } }
const sbLogin = () => { (window.nookGo||(u=>location.href=u))(`${SB.url}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(location.origin+location.pathname)}`); };
function sbLogout(){ if(AUTH.s) fetch(`${SB.url}/auth/v1/logout`, {method:'POST', headers:sbHeaders()}).catch(() => {}); AUTH.s=null; AUTH.user=null; renderUser(); render(); }
async function sbReq(path, opt={}){ await sbFresh(); const r=await fetch(`${SB.url}${path}`, {...opt, headers:sbHeaders(opt.headers||{}, opt.auth!==false)}); if(!r.ok){ const t=await r.text(); const e=new Error(sbErr(t, r.status)); e.status=r.status; throw e; } return r.status===204||r.status===201 ? null : r.json(); }
function sbErr(t, st){ if(/too many/.test(t)) return '잠시 뒤에 다시 올려 주세요(1분에 8번까지)'; if(/JWT|row-level/.test(t) || st===401) return '로그인이 끝났어요. 다시 로그인해 주세요'; if(/game_|42P01|PGRST20/.test(t) || st===404) return '랭킹을 준비하고 있어요'; return (t||String(st)).slice(0,140); }
const nickOf = u => (settings.nick||'').trim() || '누크 회원 '+(u&&u.id?u.id.slice(0,4):'');
async function submitRank(){
  const u=await sbUser(); if(!u) throw new Error('로그인이 필요해요');
  const wl=weekLogs(), pts=wl.reduce((a,l) => a+(l.pts||0), 0), days=new Set(S.logs.filter(l => l.date.slice(0,7)===today().slice(0,7)).map(l => l.date)).size;
  const rows=[['pts', Math.min(pts, 5000)], ['days', Math.min(days, 31)]].filter(([,v]) => v>0)
    .map(([k,v]) => ({game:'kitchen', board:boardKey(k), nickname:nickOf(u), score:Math.round(v), detail:{n:wl.length, ch:wl.some(l => l.ch)}}));
  if(!rows.length) throw new Error('이번 주 기록이 아직 없어요');
  await sbReq('/rest/v1/game_scores', {method:'POST', headers:{'Content-Type':'application/json', Prefer:'return=minimal'}, body:JSON.stringify(rows)});
}
async function renderUser(){ const b=$('#userBtn'), u=await sbUser();
  const pic = u && u.user_metadata && (u.user_metadata.avatar_url || u.user_metadata.picture);
  b.innerHTML = pic ? `<img src="${esc(pic)}" alt="" referrerpolicy="no-referrer">` : ico('user');
  b.setAttribute('aria-label', u ? '내 계정' : '로그인'); b.dataset.tip = u ? '로그인했어요. 다른 방과 같은 계정이에요.' : '구글로 로그인하면 주간 점수를 랭킹에 올릴 수 있어요. 다른 방과 같은 계정이에요.';
}
$('#userBtn').onclick = async () => { const u=await sbUser();
  openSheet(`<h2>${u?'내 계정':'로그인'}</h2><p class="sub">${u ? '구글 계정으로 로그인했어요. 연습실·옷장·운동방과 같은 계정이에요.' : '구글 계정으로 로그인하면 주간 점수를 랭킹에 올릴 수 있어요. 레시피 기록은 로그인과 상관없이 이 기기에만 저장돼요.'}</p>
    <h3>닉네임 ${tip('랭킹에 보이는 이름이에요. 실명 대신 별명을 써 주세요.')}</h3><input type="text" id="nk" maxlength="20" value="${esc(settings.nick)}" placeholder="랭킹에 보일 이름">
    <div class="foot">${u?'<button class="btn danger" id="lo">로그아웃</button>':''}<button class="btn ghost" id="ux">닫기</button>${!u&&sbOn()?`<button class="btn primary" id="li">구글로 로그인</button>`:''}</div>`, s => {
    $('#nk',s).onchange = e => { settings.nick=e.target.value.trim(); saveSettings(); };
    $('#ux',s).onclick = closeSheet; $('#lo',s) && ($('#lo',s).onclick = () => { closeSheet(); sbLogout(); }); $('#li',s) && ($('#li',s).onclick = sbLogin);
  }); };

/* ---------- 누크 링크: 다른 방과 오늘 소식 나누기 ---------- */
function syncLink(){ if(!NL) return;
  if(!settings.share){ NL.putEvents('kitchen', []); return; }
  const t=today(), did=S.logs.filter(l => l.date===t), ch=challenge();
  NL.publishToday('kitchen', {title:'조리방', line: did.length ? `오늘 ${did.map(l => (RK[l.rid]||{}).n).filter(Boolean).slice(0,2).join(', ')} 완성` : `이번 주 도전: ${ch.n}`, href:'/places/kitchen/#today', cooking:!!did.length});
}
function linkTodayCard(){ if(!NL) return ''; const t=NL.today(), others=Object.entries(t).filter(([k]) => k!=='kitchen'); const ev=NL.events().filter(e => e.room!=='kitchen' && (e.start||'').slice(0,10)===today());
  if(!others.length && !ev.length) return '';
  const sport=t.gym && t.gym.sport;
  return `<div class="card"><h2>다른 방 오늘 ${tip('같은 기기에서 쓰는 블레스 누크 방들이 남긴 오늘 소식이에요. 서버로 보내지 않아요.')}</h2>${sport?'<div class="note">오늘은 운동하는 날이에요. 단백질이 넉넉한 스테이크나 달걀 요리를 곁들여 보세요.</div>':''}<div class="list">${others.map(([k,c]) => `<a class="li" href="${esc(c.href||(NL.ROOMS[k]||{}).href||'#')}"><div class="grow"><b>${esc((NL.ROOMS[k]||{}).n||c.title||k)}</b><small>${esc(c.line||'')}</small></div></a>`).join('')}${ev.map(e => `<div class="li"><div class="grow"><b>${esc(e.title)}</b><small>${esc((e.start||'').slice(11,16))} · ${esc((NL.ROOMS[e.room]||{}).n||e.room)}</small></div></div>`).join('')}</div></div>`; }

/* ---------- 처음 설정 ---------- */
function openSetup(){
  let tier=1;
  openSheet(`<h2>조리방에 오신 걸 반가워요</h2><p class="sub">지금 주방이 어느 정도인지 고르면, 그 장비로 할 수 있는 레시피부터 보여 줘요. 장비 탭에서 하나씩 바꿀 수 있어요.</p>
    <div class="tiers">${D.TIERS.map(t => `<button class="tier ${t.k===tier?'on':''}" data-st="${t.k}"><b>${esc(t.n)}</b><small>${esc(t.s)}</small></button>`).join('')}</div>
    <div class="foot"><button class="btn primary" id="suOk">시작하기</button></div>`, s => {
    $$('[data-st]', s).forEach(b => b.onclick = () => { tier=+b.dataset.st; $$('[data-st]', s).forEach(x => x.classList.toggle('on', x===b)); });
    $('#suOk', s).onclick = () => { const t=D.TIERS[tier]; settings.tier=tier; settings.own={}; t.gear.forEach(k => settings.own[k]=1); settings.ready=true; saveSettings(); closeSheet(); checkBadges(); render(); };
  });
}

function renderDeco(){ const a=$('#decoBtn'); if(!a) return; const h=studioUrl(); a.hidden=!CFG.studio; if(CFG.studio) a.href=h; }
/* ---------- 시작 ---------- */
function start(){
  renderTheme(); renderTabs();
  const first=(location.hash||'').slice(1); go(first==='cook' || TABS.some(t => t[0]===first) ? first : 'today');
  if(!settings.ready) openSetup();
  syncLink(); renderUser(); tickNow();
  NH && NH.applyBake('kitchen'); renderDeco();
  NH && NH.onChange(() => { zgCache=null; NH.applyBake('kitchen'); renderDeco(); render(); });
  NL && NL.onChange(() => { if(S.tab==='today') render(); });
  if('serviceWorker' in navigator && location.protocol==='https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
window.__kitchen = {S, settings, challenge, canDo, calcFactor, checkBadges, logFinish};   // 점검용
start();
})();
