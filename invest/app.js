/* 블레스 누크 투자방: 환율·관심 종목 보기, 내 투자 기록과 수익률, 매매 일지, 목표, 환율 알림, 월 리뷰
   정보·기록 도구예요. 종목을 추천하거나 사고팔기를 권하지 않아요.
   기록은 이 기기(localStorage inv.*)에만 저장해요. 구독자는 누크 싱크로 백업돼요.
   서버로 가는 것: 환율 요청(누크 OS /api/fx), 종목 검색어·종목 코드(누크 OS /api/stock, 참고 시세용), 랭킹에 올린 "기록한 날 수"(금액·수익률은 안 감), AI 월 리뷰(구독자, 직접 누를 때만). */
(function(){
'use strict';
const CFG = window.INV_CONFIG || {}, NL = window.NookLink, NH = window.NookHome || null;
const $ = (s, r=document) => r.querySelector(s), $$ = (s, r=document) => [...r.querySelectorAll(s)];
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36)+Math.random().toString(36).slice(2));
const LS = {get(k,d){try{const v=localStorage.getItem('inv.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}}, set(k,v){try{localStorage.setItem('inv.'+k,JSON.stringify(v))}catch(e){toast('기기 저장 공간이 모자라요')}}};
const pad = n => String(n).padStart(2,'0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const parseYmd = s => { const [y,m,d] = String(s).split('-').map(Number); return new Date(y, (m||1)-1, d||1); };
const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate()+n); return ymd(d); };
const WD = ['일','월','화','수','목','금','토'];
const fmtDay = s => { const d = parseYmd(s); return `${d.getMonth()+1}월 ${d.getDate()}일 (${WD[d.getDay()]})`; };
const fmtMonth = m => { const [y,mm] = m.split('-'); return `${y}년 ${+mm}월`; };
const addMonth = (m, n) => { const d = parseYmd(m+'-01'); d.setMonth(d.getMonth()+n); return ymd(d).slice(0,7); };
const daysAgo = s => Math.round((parseYmd(today()) - parseYmd(s)) / 864e5);
function isoWeek(s){ const d=parseYmd(s); d.setDate(d.getDate()+3-((d.getDay()+6)%7)); const w1=new Date(d.getFullYear(),0,4); const w=1+Math.round(((d-w1)/864e5-3+((w1.getDay()+6)%7))/7); return `${d.getFullYear()}-${pad(w)}`; }
const weekStart = s => { const d=parseYmd(s); d.setDate(d.getDate()-((d.getDay()+6)%7)); return ymd(d); };
const won = n => (Math.round(n)||0).toLocaleString('ko-KR')+'원';
const wonShort = n => { const a=Math.abs(n), s=n<0?'-':''; if(a>=1e8) return s+(a/1e8).toFixed(a>=1e9?0:1).replace(/\.0$/,'')+'억'; if(a>=1e4) return s+Math.round(a/1e4).toLocaleString('ko-KR')+'만'; return s+Math.round(a).toLocaleString('ko-KR'); };
const pct = (n, d=2) => (n>0?'+':'')+(Number.isFinite(n)?n.toFixed(d):'0')+'%';
const sgn = n => n>0 ? 'up' : n<0 ? 'down' : 'muted';
const arrow = n => n>0 ? '▲' : n<0 ? '▼' : '';
const numIn = v => { const n=parseFloat(String(v==null?'':v).replace(/[,\s원$]/g,'')); return Number.isFinite(n) ? n : 0; };

/* 통화: 이름·기호·자리수. 환율은 1단위(엔은 100엔) 원화 값 */
const CUR = {
  KRW:{n:'원화', s:'₩', d:0, u:1}, USD:{n:'미국 달러', s:'$', d:2, u:1}, JPY:{n:'일본 엔', s:'¥', d:0, u:100}, EUR:{n:'유로', s:'€', d:2, u:1},
  CNY:{n:'중국 위안', s:'¥', d:2, u:1}, GBP:{n:'영국 파운드', s:'£', d:2, u:1}, HKD:{n:'홍콩 달러', s:'HK$', d:2, u:1}, AUD:{n:'호주 달러', s:'A$', d:2, u:1},
  CAD:{n:'캐나다 달러', s:'C$', d:2, u:1}, CHF:{n:'스위스 프랑', s:'CHF ', d:2, u:1}, SGD:{n:'싱가포르 달러', s:'S$', d:2, u:1}, THB:{n:'태국 바트', s:'฿', d:2, u:1}
};
const FX_CODES = ['USD','JPY','EUR','CNY','GBP','HKD','AUD','CAD','CHF','SGD','THB'];
const money = (v, cur='KRW') => { const c=CUR[cur]||CUR.KRW; if(cur==='KRW') return won(v); return c.s+(+v||0).toLocaleString('en-US', {minimumFractionDigits:c.d, maximumFractionDigits:c.d}); };
const MKT = {KR:'국내', US:'미국', ETC:'기타'};
const SIDES = {buy:'매수', sell:'매도', div:'배당', dep:'입금', wd:'출금', memo:'메모'};
const MOODS = ['차분','확신','설렘','불안','조급','욕심','후회','모름'];
const PALETTE = ['#007AFF','#003E9C','#69A5FF','#5856D6','#34AADC','#BDD7FF','#1E6FD9','#8E8E93'];

/* ---------- 아이콘 (선 그림) ---------- */
const P = {
  today:'<path d="M3 12h3l2-5 4 10 2-5h7"/>',
  hold:'<path d="M3 7h18v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18"/>',
  journal:'<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11M9 8h6"/>',
  fx:'<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.6-1-1.7-1.5-3-1.5-1.7 0-3 .9-3 2.2 0 3 6 1.6 6 4.6 0 1.3-1.3 2.2-3 2.2-1.4 0-2.5-.6-3.1-1.6M12 6v2M12 16v2"/>',
  review:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  check:'<path d="m5 12 4.5 4.5L19 7"/>',
  bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  ext:'<path d="M14 5h5v5M19 5l-8 8M18 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4"/>',
  reload:'<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
  upload:'<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  download:'<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  star:'<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  cube:'<path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>',
  eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  spark:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  left:'<path d="m15 18-6-6 6-6"/>', right:'<path d="m9 18 6-6-6-6"/>'
};
const ico = (k, extra='') => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true" ${extra}>${P[k]||''}</svg>`;

/* ---------- 작은 도구: 알림, 툴팁, 창 ---------- */
let toastT;
function toast(msg){ const t=$('#toast'); t.textContent=msg; t.hidden=false; clearTimeout(toastT); toastT=setTimeout(()=>t.hidden=true, 2400); }
const tip = text => `<button type="button" class="tipdot" data-tip="${esc(text)}" aria-label="설명 보기">?</button>`;
(function tooltips(){
  const box = $('#tipbox'); let cur=null;
  const show = el => { cur=el; box.textContent=el.dataset.tip; box.hidden=false;
    const r=el.getBoundingClientRect(), bw=box.offsetWidth, bh=box.offsetHeight;
    let x=Math.min(Math.max(8, r.left + r.width/2 - bw/2), innerWidth-bw-8), y=r.top-bh-8; if(y<8) y=r.bottom+8;
    box.style.left=x+'px'; box.style.top=y+'px'; };
  const hide = () => { cur=null; box.hidden=true; };
  document.addEventListener('mouseover', e => { const el=e.target.closest('[data-tip]'); if(el && el!==cur) show(el); else if(!el && cur) hide(); });
  document.addEventListener('focusin', e => { const el=e.target.closest('[data-tip]'); if(el) show(el); });
  document.addEventListener('focusout', hide);
  document.addEventListener('click', e => { const el=e.target.closest('.tipdot'); if(el){ e.preventDefault(); e.stopPropagation(); cur===el?hide():show(el); } else if(cur) hide(); }, true);
  addEventListener('scroll', hide, {passive:true});
})();
function openSheet(html, onMount){ const w=$('#sheetWrap'), s=$('#sheet'); s.innerHTML=html; w.hidden=false; document.body.style.overflow='hidden'; onMount && onMount(s); const f=s.querySelector('input:not([type=checkbox]),select,textarea'); f && f.focus({preventScroll:true}); window.NookLock && NookLock.paint && NookLock.paint(s); }
function closeSheet(){ $('#sheetWrap').hidden=true; $('#sheet').innerHTML=''; document.body.style.overflow=''; }
$('#sheetWrap').addEventListener('click', e => { if(e.target.id==='sheetWrap') closeSheet(); });
addEventListener('keydown', e => { if(e.key==='Escape' && !$('#sheetWrap').hidden) closeSheet(); });
function confirmInline(btn, msg){ if(btn.dataset.sure) return true; const t=btn.innerHTML; btn.dataset.sure='1'; btn.textContent=msg; setTimeout(() => { delete btn.dataset.sure; btn.innerHTML=t; }, 2500); return false; }

/* ---------- 상태와 저장 ---------- */
const settings = Object.assign({ready:false, nick:'', share:true, autoRank:true, notify:false}, LS.get('settings', {}));
const S = {
  tab:'today', accounts:LS.get('accounts', []), holdings:LS.get('holdings', []), watch:LS.get('watch', []), trades:LS.get('trades', []),
  goals:LS.get('goals', []), alerts:LS.get('alerts', []), reviews:LS.get('reviews', {}), snaps:LS.get('snaps', {}), fx:LS.get('fx', null),
  acc:'all', jFilter:'all', month:today().slice(0,7), conv:{amt:100, cur:'USD'}, fxSel:'USD', rankBoard:'days'
};
const save = k => { LS.set(k, S[k]); if(k!=='snaps' && k!=='fx') syncLink(); };
const saveSettings = () => { LS.set('settings', settings); syncLink(); };

/* ---------- 환율: 누크 OS 서버(유럽중앙은행 기준, 30분 캐시) → 안 되면 frankfurter 직접 ---------- */
const API = location.hostname==='os.blessbannatt.com' || (location.pathname.indexOf('/places/')===0 && location.hostname!=='show0963-sudo.github.io' && location.hostname!=='localhost' && location.hostname!=='127.0.0.1') ? '' : (CFG.api||'https://os.blessbannatt.com');
let fxBusy = false;
async function loadFx(force){
  if(fxBusy) return; if(!force && S.fx && Date.now()-S.fx.at < 3*36e5) return;
  fxBusy = true;
  try {
    let j=null;
    try { const r=await fetch(API+'/api/fx?v=2'); if(r.ok) j=await r.json(); } catch(e){}
    if(!j || !j.rates){ j=await fxDirect(); }
    if(j && j.rates){ S.fx={at:Date.now(), date:j.date, src:j.src||'유럽중앙은행 기준', rates:j.rates}; save('fx'); checkAlerts(); render(); }
  } catch(e){ if(force) toast('환율을 불러오지 못했어요. 잠시 뒤에 다시 해 주세요'); }
  fxBusy = false;
}
async function fxDirect(){
  const end=new Date(), start=new Date(Date.now()-45*864e5), d=x => x.toISOString().slice(0,10);
  const r=await fetch(`https://api.frankfurter.dev/v1/${d(start)}..${d(end)}?base=KRW&symbols=${FX_CODES.join(',')}`); if(!r.ok) throw 0;
  const j=await r.json(), days=Object.keys(j.rates||{}).sort();
  return {date:days[days.length-1], src:'유럽중앙은행 기준(frankfurter)', rates:FX_CODES.map(c => { const u=CUR[c].u, ser=days.map(k => j.rates[k][c] ? +(u/j.rates[k][c]).toFixed(2) : null).filter(v => v); return {code:c, unit:u, now:ser[ser.length-1], prev:ser[ser.length-2], series:ser, dates:days.slice(-ser.length)}; })};
}
const fxRow = c => S.fx && S.fx.rates ? S.fx.rates.find(r => r.code===c) : null;
const per1 = c => { if(c==='KRW') return 1; const r=fxRow(c); return r && r.now ? r.now/(r.unit||1) : 0; };   // 1단위 원화 값
const toKRW = (v, c) => (+v||0) * per1(c);

/* ---------- 계산 ---------- */
function holdingCalc(h){
  const qty=+h.qty||0, avg=+h.avg||0, price=+(h.price||h.avg)||0, rate=per1(h.cur||'KRW');
  const cost=qty*avg, value=qty*price, pl=value-cost;
  return {qty, cost, value, pl, plPct:cost?pl/cost*100:0, costK:cost*(h.buyRate||rate), valueK:value*rate, plK:value*rate-cost*(h.buyRate||rate), noRate:h.cur!=='KRW' && !rate};
}
function totals(acc='all'){
  const list=S.holdings.filter(h => (+h.qty||0)>0 && (acc==='all' || h.acc===acc));
  let cost=0, value=0, stale=0, noRate=0;
  list.forEach(h => { const c=holdingCalc(h); cost+=c.costK; value+=c.valueK; if(!h.priceAt || daysAgo(h.priceAt)>7) stale++; if(c.noRate) noRate++; });
  const cash=S.accounts.filter(a => acc==='all' || a.id===acc).reduce((s,a) => s+(+a.cash||0), 0);
  return {list, cost, value, pl:value-cost, plPct:cost?(value-cost)/cost*100:0, stale, noRate, cash, total:value+cash};
}
function snapToday(){ const t=totals(); if(!t.list.length && !t.cash) return; const k=today(); const v=Math.round(t.total); if(S.snaps[k]===v) return; S.snaps[k]=v; const ks=Object.keys(S.snaps).sort(); while(ks.length>400) delete S.snaps[ks.shift()]; save('snaps'); }
const accName = id => (S.accounts.find(a => a.id===id)||{}).name || '계좌';
const journalDays = (from, to) => new Set(S.trades.filter(t => t.date>=from && t.date<=to && (t.reason||t.side==='memo'||t.review)).map(t => t.date).concat(S.trades.filter(t => t.review && t.review.at>=from && t.review.at<=to).map(t => t.review.at)));
function weekStreak(){ let n=0, w=weekStart(today()); const has = ws => S.trades.some(t => t.date>=ws && t.date<=addDays(ws,6));
  if(!has(w)) w=addDays(w,-7); while(has(w) && n<520){ n++; w=addDays(w,-7); } return n; }
function goalNow(g){
  if(g.basis==='deposit'){ return S.trades.filter(t => (t.side==='dep'||t.side==='wd') && (!g.from || t.date>=g.from)).reduce((s,t) => s+(t.side==='dep'?1:-1)*toKRW(t.amount||0, t.cur||'KRW'), 0); }
  if(g.basis==='div'){ const y=today().slice(0,4); return S.trades.filter(t => t.side==='div' && t.date.slice(0,4)===y).reduce((s,t) => s+toKRW(t.amount||0, t.cur||'KRW'), 0); }
  return totals(g.acc||'all').total;
}
function monthStats(m){
  const ts=S.trades.filter(t => t.date.slice(0,7)===m), k=t => toKRW(t.side==='buy'||t.side==='sell' ? (+t.qty||0)*(+t.price||0) : (+t.amount||0), t.cur||'KRW');
  const sum = side => ts.filter(t => t.side===side).reduce((s,t) => s+k(t), 0);
  const realized=ts.filter(t => t.side==='sell' && t.realized!=null).reduce((s,t) => s+toKRW(t.realized, t.cur||'KRW'), 0);
  const moods={}; ts.forEach(t => { if(t.mood) moods[t.mood]=(moods[t.mood]||0)+1; });
  const reviewed=ts.filter(t => t.review).length, decisions=ts.filter(t => t.side==='buy'||t.side==='sell').length;
  return {ts, n:ts.length, buy:sum('buy'), sell:sum('sell'), div:sum('div'), dep:sum('dep'), wd:sum('wd'), realized, moods, reviewed, decisions, days:journalDays(m+'-01', m+'-31').size};
}
const priceLink = h => { const c=(h.code||'').trim(); if(h.mkt==='KR' && /^\d{6}$/.test(c)) return 'https://finance.naver.com/item/main.naver?code='+c; const q=(c||h.name||'').trim(); return q ? 'https://www.google.com/search?q='+encodeURIComponent(q+' 주가') : ''; };

/* ---------- 작은 그래프 ---------- */
function spark(series, w=200, h=46, color){
  const s=(series||[]).filter(v => Number.isFinite(v)); if(s.length<2) return '';
  const mn=Math.min(...s), mx=Math.max(...s), rg=mx-mn||1, up=s[s.length-1]>=s[0], col=color||(up?'var(--up)':'var(--down)');
  const pts=s.map((v,i) => [i/(s.length-1)*w, h-4-(v-mn)/rg*(h-8)]);
  const d=pts.map((p,i) => (i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path class="ar" d="${d} L${w} ${h} L0 ${h}Z" fill="${col}" opacity=".10"/><path class="ln" d="${d}" stroke="${col}"/></svg>`;
}

/* ---------- 탭 ---------- */
const TABS = [['today','오늘','today'],['hold','보유','hold'],['journal','일지','journal'],['fx','환율','fx'],['review','리뷰','review']];
function renderTabs(){
  $('#tabsTop').innerHTML = TABS.map(([k,n]) => `<button data-go="${k}" class="${S.tab===k?'on':''}">${n}</button>`).join('');
  $('#tabsBottom').innerHTML = TABS.map(([k,n,i]) => `<button data-go="${k}" class="${S.tab===k?'on':''}">${ico(i)}<span>${n}</span></button>`).join('');
}
function go(tab){ if(!TABS.some(t=>t[0]===tab)) tab='today'; S.tab=tab; $$('.view').forEach(v => v.classList.toggle('on', v.id==='v-'+tab)); renderTabs(); render(tab); if(location.hash!=='#'+tab) history.replaceState(null, '', '#'+tab); scrollTo({top:0}); }
document.addEventListener('click', e => { const g=e.target.closest('[data-go]'); if(g){ e.preventDefault(); go(g.dataset.go); } });
function render(tab=S.tab){ ({today:renderToday, hold:renderHold, journal:renderJournal, fx:renderFx, review:renderReview})[tab](); window.NookLock && NookLock.paint && NookLock.paint(); }
function renderTheme(){ const d=document.documentElement.dataset.theme==='dark'; $('#themeBtn').innerHTML = ico(d?'sun':'moon'); }
$('#themeBtn').onclick = () => { const d=document.documentElement.dataset.theme==='dark'?'light':'dark'; document.documentElement.dataset.theme=d; try{localStorage.setItem('nook-theme', d)}catch(e){} renderTheme(); render(); };
addEventListener('nook-theme', () => { renderTheme(); render(); });

/* ---------- 오늘 ---------- */
function renderToday(){
  const v=$('#v-today'), t=today(), T=totals(), ws=weekStart(t), jd=journalDays(ws, addDays(ws,6));
  snapToday();
  const snapKeys=Object.keys(S.snaps).sort().slice(-60), snapSer=snapKeys.map(k => S.snaps[k]);
  const hits=S.alerts.filter(a => a.on && alertHit(a));
  const empty=!T.list.length && !T.cash;
  const mo=today().slice(0,7), rv=S.reviews[mo]||{}, lateMonth=+t.slice(8)>=25;
  v.innerHTML = `<div class="hello"><h1>${fmtDay(t)}</h1><p>${empty ? '보유 종목이나 계좌 잔고를 넣으면 평가금액과 수익률을 자동으로 계산해요.' : `평가금액 <b>${won(T.total)}</b>, ${T.pl>=0?'평가 이익':'평가 손실'} <b class="${sgn(T.pl)}">${won(Math.abs(T.pl))}</b>이에요.`}</p></div>
  <div class="grid2"><div>
    <div class="card"><div class="spread"><h2>내 자산 ${tip('보유 종목 수량 × 내가 넣은 현재가에, 해외 종목은 최근 환율을 곱해 원화로 합쳤어요. 계좌 예수금도 더했어요. 현재가는 직접 넣은 값이라 실제 시세와 다를 수 있어요.')}</h2><button class="btn sm" data-go="hold">${ico('hold')}보유 보기</button></div>
      ${empty ? `<div class="empty"><b>아직 기록이 없어요</b>계좌를 만들고 가진 종목을 넣어 보세요.<div class="row" style="justify-content:center;margin-top:12px"><button class="btn primary" id="addHoldT">${ico('plus')}종목 넣기</button><button class="btn" id="addAccT">${ico('plus')}계좌 만들기</button></div></div>` : `
      <div class="big num">${won(T.total)}</div>
      <div class="chg num ${sgn(T.pl)}">${arrow(T.pl)} ${won(Math.abs(T.pl))} (${pct(T.plPct)})</div>
      <div class="stats" style="margin:14px 0 0"><div class="stat"><small>투자 원금</small><b class="num">${wonShort(T.cost)}<em>원</em></b></div><div class="stat"><small>평가금액</small><b class="num">${wonShort(T.value)}<em>원</em></b></div><div class="stat"><small>예수금</small><b class="num">${wonShort(T.cash)}<em>원</em></b></div><div class="stat"><small>종목</small><b>${T.list.length}<em>개</em></b></div></div>
      ${T.stale?`<p class="small stale" style="margin:10px 0 0">현재가를 넣은 지 7일이 넘은 종목이 ${T.stale}개 있어요. <a href="#" id="bulkT">한 번에 고치기</a></p>`:''}
      ${snapSer.length>=2?`<div class="chart">${spark(snapSer, 600, 90, 'var(--accent)')}<div class="spread"><small>${fmtDay(snapKeys[0])}</small><small>내 평가금액 흐름(앱을 연 날 기준)</small></div></div>`:''}`}
    </div>
    <div class="card"><div class="spread"><h2>목표 ${tip('모으고 싶은 금액을 정해 두면 진행률을 보여 줘요. 기준은 총자산, 입금 누적, 올해 배당 중에서 골라요. 누크 OS 오늘 화면에도 보여요.')}</h2><button class="btn sm" id="addGoal">${ico('plus')}목표</button></div>
      ${S.goals.length ? S.goals.map(g => { const now=goalNow(g), p=g.target?Math.max(0, Math.min(1, now/g.target)):0, left=g.by?Math.max(0, Math.round((parseYmd(g.by)-parseYmd(t))/864e5)):null, months=left!=null?Math.max(1, Math.ceil(left/30.4)):null;
        return `<div class="goal" data-goal="${g.id}"><div class="spread"><b>${esc(g.name)}</b><span class="tag acc">${Math.round(p*100)}%</span></div><div class="progress"><i style="width:${p*100}%"></i></div>
          <small class="num">${won(now)} / ${won(g.target)}${left!=null?` · ${left}일 남음${p<1&&months?` · 한 달에 약 ${wonShort((g.target-now)/months)}원씩`:''}`:''}</small></div>`; }).join('') : '<p class="sub" style="margin:6px 0 0">예) "올해 1,000만원 모으기", "배당 월 10만원"</p>'}
    </div>
    <div class="card"><div class="spread"><h2>이번 주 기록 ${tip('매매 일지에 이유를 적거나, 지난 결정을 돌아본 날이 채워져요. 수익보다 기록 습관을 쌓는 게 목표예요.')}</h2><button class="btn sm primary" id="addTradeT">${ico('plus')}일지 쓰기</button></div>
      <div class="weekdots" style="margin-top:8px">${[0,1,2,3,4,5,6].map(i => { const d=addDays(ws, i), did=jd.has(d); return `<span class="${did?'did':''} ${d===t?'now':''}"><small>${WD[parseYmd(d).getDay()]}</small><i>${did?ico('check'):''}</i></span>`; }).join('')}</div>
      <p class="small muted" style="margin:10px 0 0">이번 주 ${jd.size}일 기록 · 연속 ${weekStreak()}주${lateMonth && !rv.done ? ` · <a href="#" data-go="review">${+mo.slice(5)}월 리뷰 쓰기</a>`:''}</p>
    </div>
  </div><div>
    <div class="card"><div class="spread"><h2>환율 ${tip('유럽중앙은행 기준 환율이에요. 은행 고시 환율과 조금 다르고 하루 늦을 수 있어요. 빨간색은 환율이 오른 것(원화 약세)이에요.')}</h2><button class="btn sm" data-go="fx">${ico('fx')}더 보기</button></div>
      ${fxMini(['USD','JPY','EUR'])}
      ${hits.length?`<div class="list" style="margin-top:10px">${hits.map(a => `<div class="li"><span class="tag acc">${ico('bell')}</span><div class="grow"><b>${esc(CUR[a.cur].n)} ${money(a.val)} ${a.op==='<'?'이하':'이상'} 도달</b><small>지금 ${money(fxRow(a.cur)?.now||0)}${CUR[a.cur].u>1?' / '+CUR[a.cur].u+'엔':''}</small></div></div>`).join('')}</div>`:''}
    </div>
    ${S.watch.length?`<div class="card"><div class="spread"><h2>관심 종목</h2><button class="btn sm" data-go="hold">전체</button></div><div class="list">${S.watch.slice(0,5).map(w => `<div class="li"><div class="grow"><b>${esc(w.name)}</b><small>${esc(w.memo||MKT[w.mkt]||'')}</small></div>${w.price?`<b class="num">${money(w.price, w.cur)}</b>`:''}${priceLink(w)?`<a class="btn sm ghost" href="${esc(priceLink(w))}" target="_blank" rel="noopener" aria-label="시세 보기">${ico('ext')}</a>`:''}</div>`).join('')}</div></div>`:''}
    ${linkTodayCard()}
    ${roomCard()}
  </div></div>`;
  $('#addHoldT',v) && ($('#addHoldT',v).onclick = () => editHolding());
  $('#addAccT',v) && ($('#addAccT',v).onclick = () => editAccount());
  $('#bulkT',v) && ($('#bulkT',v).onclick = e => { e.preventDefault(); bulkPrice(); });
  $('#addGoal',v).onclick = () => editGoal();
  $$('[data-goal]',v).forEach(el => el.onclick = () => editGoal(S.goals.find(g => g.id===el.dataset.goal)));
  $('#addTradeT',v).onclick = () => editTrade();
  bindRoomCard(v);
}
function fxMini(codes){
  if(!S.fx) return '<p class="sub" style="margin:6px 0 0">불러오는 중이에요</p>';
  return `<div class="fxmini" style="margin-top:8px">${codes.map(c => { const r=fxRow(c); if(!r) return ''; const d=r.prev?r.now-r.prev:0; return `<div class="fx"><div class="h"><b>${c}</b><small>${r.unit>1?r.unit+'엔':'1'+CUR[c].s.trim()}</small></div><div class="v num">${r.now.toLocaleString('ko-KR',{maximumFractionDigits:2})}</div><div class="c ${sgn(d)}">${d?arrow(d)+' '+Math.abs(d).toFixed(2):'변동 없음'}</div>${spark((r.series||[]).slice(-14), 120, 28, 'var(--accent)')}</div>`; }).join('')}</div><p class="small muted" style="margin:8px 0 0">${S.fx.date?esc(S.fx.date.slice(5).replace('-','/'))+' 기준 · ':''}${esc(S.fx.src||'')}</p>`;
}

/* ---------- 보유 ---------- */
function renderHold(){
  const v=$('#v-hold'); if(S.acc!=='all' && !S.accounts.some(a => a.id===S.acc)) S.acc='all';
  const T=totals(S.acc), list=[...T.list].sort((a,b) => holdingCalc(b).valueK-holdingCalc(a).valueK);
  const zero=S.holdings.filter(h => !(+h.qty>0) && (S.acc==='all'||h.acc===S.acc));
  const parts=list.map((h,i) => ({n:h.name, v:holdingCalc(h).valueK, c:PALETTE[i%PALETTE.length]})); if(T.cash>0) parts.push({n:'예수금', v:T.cash, c:'#C7C7CC'});
  const sum=parts.reduce((s,p) => s+p.v, 0)||1;
  v.innerHTML = `<div class="hello"><h1>보유</h1><p>가진 종목과 계좌를 적어 두면 평가금액·수익률·비중을 계산해요. 현재가는 직접 넣어요.</p></div>
  <div class="grid2"><div>
    <div class="card"><div class="spread"><div class="seg" id="accSeg"><button data-acc="all" class="${S.acc==='all'?'on':''}">전체</button>${S.accounts.map(a => `<button data-acc="${a.id}" class="${S.acc===a.id?'on':''}">${esc(a.name)}</button>`).join('')}</div>
        <div class="row"><button class="btn sm" id="bulkP" data-tip="모든 종목의 현재가를 한 화면에서 고쳐요.">${ico('reload')}현재가 고치기</button><button class="btn sm primary" id="addH">${ico('plus')}종목</button></div></div>
      ${list.length ? `<div class="stats" style="margin:14px 0 6px"><div class="stat"><small>평가금액</small><b class="num">${wonShort(T.value)}<em>원</em></b></div><div class="stat"><small>평가 손익</small><b class="num ${sgn(T.pl)}">${wonShort(T.pl)}<em>원</em></b></div><div class="stat"><small>수익률</small><b class="num ${sgn(T.pl)}">${pct(T.plPct)}</b></div></div>
      <div class="alloc" aria-label="비중">${parts.map(p => `<i style="width:${p.v/sum*100}%;background:${p.c}" data-tip="${esc(p.n)} ${(p.v/sum*100).toFixed(1)}%"></i>`).join('')}</div>
      <div class="legend">${parts.slice(0,8).map(p => `<span><i style="background:${p.c}"></i>${esc(p.n)} ${(p.v/sum*100).toFixed(0)}%</span>`).join('')}</div>
      <div class="list" style="margin-top:10px">${list.map(h => { const c=holdingCalc(h), st=!h.priceAt||daysAgo(h.priceAt)>7; return `<div class="hrow" data-h="${h.id}" role="button" tabindex="0">
          <div class="nm"><b>${esc(h.name)}</b><small>${esc(MKT[h.mkt]||'')}${h.code?' · '+esc(h.code):''}${S.acc==='all'&&S.accounts.length>1?' · '+esc(accName(h.acc)):''}</small></div>
          <div class="r mid"><b class="num">${money(h.price||h.avg, h.cur)}</b><small class="${st?'stale':''}">${h.priceAt?(daysAgo(h.priceAt)?daysAgo(h.priceAt)+'일 전 가격':'오늘 가격'):'현재가 없음'}</small></div>
          <div class="r"><b class="num">${won(c.valueK)}</b><small class="num ${sgn(c.pl)}">${arrow(c.pl)} ${pct(c.plPct)} · ${(+h.qty).toLocaleString('ko-KR')}주</small></div></div>`; }).join('')}</div>`
      : `<div class="empty"><b>아직 종목이 없어요</b>가진 주식·ETF·펀드를 넣어 보세요. 해외 종목은 통화를 고르면 환율로 원화 환산해요.</div>`}
      ${zero.length?`<p class="small muted" style="margin:10px 4px 0">다 판 종목 ${zero.length}개는 일지에 남아 있어요.</p>`:''}
    </div>
  </div><div>
    <div class="card"><div class="spread"><h2>계좌 ${tip('증권사 계좌를 나눠 적어요. 계좌 번호는 적지 마세요. 예수금(현금)도 넣으면 총자산에 더해요.')}</h2><button class="btn sm" id="addA">${ico('plus')}계좌</button></div>
      ${S.accounts.length?`<div class="list">${S.accounts.map(a => { const t=totals(a.id); return `<button class="li" data-a="${a.id}" style="border:0;background:none;text-align:left;cursor:pointer;width:100%"><div class="grow"><b>${esc(a.name)}</b><small>${esc(a.kind||'일반')} · 종목 ${t.list.length}개${a.cash?` · 예수금 ${wonShort(a.cash)}원`:''}</small></div><b class="num">${wonShort(t.total)}원</b></button>`; }).join('')}</div>`:'<p class="sub" style="margin:6px 0 0">예) 일반 계좌, ISA, 연금저축, 해외주식</p>'}
    </div>
    <div class="card"><h2>내 증권사 연결 ${tip('증권사 계좌를 바로 연결하는 기능은 아직 없어요. 증권사 공식 API는 IP 등록이 필요하거나 주문 권한까지 같이 열려서, 안전하게 연결할 방법이 생기면 열게요.')}</h2>
      <p class="sub" style="margin:4px 0 10px">지금은 거래내역 파일로 옮겨요. 증권사 앱·홈페이지의 거래내역 화면에서 엑셀로 내려받아 CSV로 저장한 뒤 가져오면 일지에 쌓여요. 계좌 비밀번호나 API 키는 넣지 않아요.</p>
      <div class="row"><button class="btn sm" id="csvH">${ico('upload')}거래내역 CSV 가져오기</button></div></div>
    <div class="card"><div class="spread"><h2>관심 종목 ${tip('지켜보는 종목과 메모를 적어 두는 곳이에요. 시세 보기 단추는 네이버 증권(국내)이나 검색 결과를 새 창으로 열어요.')}</h2><button class="btn sm" id="addW">${ico('plus')}관심</button></div>
      ${S.watch.length?`<div class="list">${S.watch.map(w => `<div class="li"><div class="grow" data-w="${w.id}" style="cursor:pointer"><b>${esc(w.name)}</b><small>${esc([MKT[w.mkt], w.code, w.memo].filter(Boolean).join(' · '))}</small></div>${w.price?`<b class="num">${money(w.price, w.cur)}</b>`:''}${priceLink(w)?`<a class="btn sm ghost" href="${esc(priceLink(w))}" target="_blank" rel="noopener" aria-label="시세 보기">${ico('ext')}</a>`:''}</div>`).join('')}</div>`:'<p class="sub" style="margin:6px 0 0">사고 싶은 이유와 지켜볼 점을 함께 적어 두면, 나중에 일지에서 돌아보기 좋아요.</p>'}
    </div>
  </div></div>`;
  $$('#accSeg button',v).forEach(b => b.onclick = () => { S.acc=b.dataset.acc; renderHold(); });
  $('#addH',v).onclick = () => editHolding(null, S.acc!=='all'?S.acc:null);
  $('#bulkP',v).onclick = bulkPrice;
  $('#addA',v).onclick = () => editAccount();
  $('#addW',v).onclick = () => editWatch();
  $('#csvH',v).onclick = () => $('#csvIn').click();
  $$('[data-h]',v).forEach(el => { el.onclick = () => editHolding(S.holdings.find(h => h.id===el.dataset.h)); el.onkeydown = e => { if(e.key==='Enter') el.click(); }; });
  $$('[data-a]',v).forEach(el => el.onclick = () => editAccount(S.accounts.find(a => a.id===el.dataset.a)));
  $$('[data-w]',v).forEach(el => el.onclick = () => editWatch(S.watch.find(w => w.id===el.dataset.w)));
}
const curOpts = sel => Object.keys(CUR).map(c => `<option value="${c}" ${sel===c?'selected':''}>${c} ${CUR[c].n}</option>`).join('');
const accOpts = sel => S.accounts.map(a => `<option value="${a.id}" ${sel===a.id?'selected':''}>${esc(a.name)}</option>`).join('');
function ensureAccount(){ if(!S.accounts.length){ S.accounts.push({id:uid(), name:'기본 계좌', kind:'일반', cash:0}); save('accounts'); } return S.accounts[0].id; }
function editAccount(a){
  const isNew=!a; a=a||{id:uid(), name:'', kind:'일반', cash:0};
  openSheet(`<h2>${isNew?'계좌 만들기':'계좌'}</h2><p class="sub">계좌 번호나 비밀번호는 적지 마세요. 이름만 알아볼 수 있게요.</p>
    <div class="fgrid"><label class="f full"><span class="lt">이름</span><input type="text" id="an" maxlength="20" value="${esc(a.name)}" placeholder="예) 미래 ISA"></label>
    <label class="f"><span class="lt">종류</span><select id="ak">${['일반','ISA','연금저축','IRP','해외주식','CMA','기타'].map(k => `<option ${a.kind===k?'selected':''}>${k}</option>`).join('')}</select></label>
    <label class="f"><span class="lt">예수금(원) ${tip('계좌에 남아 있는 현금이에요. 총자산에 더해요.')}</span><input type="text" inputmode="decimal" id="ac" value="${a.cash||''}" placeholder="0"></label></div>
    <div class="foot">${!isNew?'<button class="btn danger" id="ad">지우기</button>':''}<button class="btn ghost" id="ax">닫기</button><button class="btn primary" id="ao">저장</button></div>`, s => {
    $('#ax',s).onclick = closeSheet;
    $('#ao',s).onclick = () => { const n=$('#an',s).value.trim(); if(!n) return toast('계좌 이름을 넣어 주세요');
      Object.assign(a, {name:n, kind:$('#ak',s).value, cash:numIn($('#ac',s).value)}); if(isNew) S.accounts.push(a); save('accounts'); closeSheet(); render(); };
    $('#ad',s) && ($('#ad',s).onclick = e => { if(S.holdings.some(h => h.acc===a.id && +h.qty>0)) return toast('이 계좌에 종목이 있어요. 종목을 먼저 옮기거나 지워 주세요'); if(!confirmInline(e.currentTarget, '한 번 더 누르면 지워요')) return; S.accounts=S.accounts.filter(x => x.id!==a.id); save('accounts'); closeSheet(); render(); });
  });
}
/* ---------- 종목 검색·참고 시세 (누크 OS /api/stock: 네이버 증권 → 야후 파이낸스) ---------- */
const STK_CACHE = {};
async function stockSearch(q){ const k=q.toLowerCase(); if(STK_CACHE[k]) return STK_CACHE[k]; const r=await fetch(API+'/api/stock/search?q='+encodeURIComponent(q)); if(!r.ok) throw 0; const j=await r.json(); return STK_CACHE[k]=(j.items||[]); }
async function stockQuote(x){ const p=new URLSearchParams({code:x.code||'', mkt:x.mkt||'', ref:x.ref||'', ex:x.ex||''}); const r=await fetch(API+'/api/stock/quote?'+p); if(!r.ok) throw 0; return r.json(); }
const stkLine = x => [MKT[x.mkt]||'', x.ex||'', x.code||''].filter(Boolean).join(' · ');
function stockPicker(s, h, priceSel){
  const inp=$('#hn',s), list=$('#stkList',s), note=$('#stkNote',s), st=s._stk={ref:h.ref||'', ex:h.ex||''};
  let items=[], act=-1, timer=0, seq=0;
  const close = () => { list.hidden=true; inp.setAttribute('aria-expanded','false'); act=-1; };
  const paint = () => {
    list.innerHTML = items.length ? items.map((x,i) => `<button type="button" class="stk-it${i===act?' on':''}" role="option" data-i="${i}" aria-selected="${i===act}"><span class="stk-n">${esc(x.name)}</span><span class="stk-m">${esc(x.code)} · ${esc(x.ex||MKT[x.mkt]||'')}${x.mkt!=='KR'&&x.nat?' · '+esc(x.nat):''}</span><span class="stk-c">${esc(x.cur)}</span></button>`).join('') : '<div class="stk-empty">찾는 종목이 없어요. 이름만 써서 저장해도 돼요.</div>';
    list.hidden=false; inp.setAttribute('aria-expanded','true');
    $$('.stk-it',list).forEach(b => b.onmousedown = e => { e.preventDefault(); pick(items[+b.dataset.i]); });
    const on=$('.stk-it.on',list); on && on.scrollIntoView({block:'nearest'});
  };
  const run = async () => {
    const q=inp.value.trim(), my=++seq; if(!q){ close(); return; }
    list.hidden=false; list.innerHTML='<div class="stk-empty">찾는 중…</div>';
    try { const r=await stockSearch(q); if(my!==seq) return; items=r; act=items.length?0:-1; paint(); }
    catch(e){ if(my!==seq) return; items=[]; list.innerHTML='<div class="stk-empty">지금은 검색이 안 돼요. 이름과 코드를 직접 넣어 주세요.</div>'; }
  };
  const fillPrice = async (x, quiet) => {
    const pi=$(priceSel,s); if(!pi || !x.code) return; const btn=$('#hpq',s); btn && btn.classList.add('spin');
    try { const q=await stockQuote(x); if(q.price!=null){ pi.value=String(q.price); const c=q.cur&&CUR[q.cur]?q.cur:($('#hcur',s)||{}).value||'KRW';
        note.innerHTML=`${esc(stkLine(x))} · 참고 시세 <b>${esc(money(q.price, c))}</b>${q.chg!=null?` <span class="${q.chg>=0?'up':'down'}">${q.chg>0?'+':''}${q.chg}%</span>`:''} <span class="muted">${esc(q.src||'')}, 늦을 수 있어요</span>`; } }
    catch(e){ if(!quiet) toast('지금은 시세를 못 불러와요. 직접 넣어 주세요'); }
    btn && btn.classList.remove('spin');
  };
  const pick = x => {
    if(!x) return; seq++; inp.value=x.name; $('#hm',s).value=MKT[x.mkt]?x.mkt:'ETC'; $('#hc',s).value=x.code; if(CUR[x.cur]) $('#hcur',s).value=x.cur;
    st.ref=x.ref||''; st.ex=x.ex||''; close(); note.textContent=stkLine(x); fillPrice(x, true);
    const nx=$('#hq',s)||$(priceSel,s); nx && nx.focus({preventScroll:true});
  };
  inp.addEventListener('input', () => { st.ref=''; st.ex=''; clearTimeout(timer); timer=setTimeout(run, 220); });
  inp.addEventListener('keydown', e => {
    if(e.isComposing || list.hidden || !items.length) return;
    if(e.key==='ArrowDown'){ e.preventDefault(); act=(act+1)%items.length; paint(); }
    else if(e.key==='ArrowUp'){ e.preventDefault(); act=(act-1+items.length)%items.length; paint(); }
    else if(e.key==='Enter'){ e.preventDefault(); pick(items[act<0?0:act]); }
    else if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); close(); }
  });
  inp.addEventListener('focus', () => { if(items.length && inp.value.trim() && !st.ref) paint(); });
  inp.addEventListener('blur', () => setTimeout(close, 150));
  const qb=$('#hpq',s); qb && (qb.onclick = () => { const code=$('#hc',s).value.trim().toUpperCase(); if(!code) return toast('종목을 먼저 검색해서 골라 주세요'); fillPrice({code, mkt:$('#hm',s).value, ref:st.ref, ex:st.ex}); });
}
function holdingForm(h){
  return `<div class="fgrid">
    <div class="f full stk"><label class="lt" for="hn">종목 검색</label><div class="stk-box">${ico('search')}<input type="search" id="hn" maxlength="40" value="${esc(h.name||'')}" placeholder="이름이나 코드 몇 글자 (예: 이노스페이스, 005930, TSLA)" autocomplete="off" enterkeyhint="search" role="combobox" aria-expanded="false" aria-controls="stkList" aria-autocomplete="list">
      <div class="stk-list" id="stkList" role="listbox" hidden></div></div><small class="stk-note" id="stkNote">${h.code?esc([MKT[h.mkt]||'',h.ex||'',h.code].filter(Boolean).join(' · ')):'국내(코스피·코스닥)와 해외 종목을 찾아요. 없으면 이름만 써도 돼요.'}</small></div>
    <label class="f"><span class="lt">시장</span><select id="hm">${Object.entries(MKT).map(([k,n]) => `<option value="${k}" ${h.mkt===k?'selected':''}>${n}</option>`).join('')}</select></label>
    <label class="f"><span class="lt">종목 코드 ${tip('검색해서 고르면 저절로 채워져요. 국내는 6자리 숫자(예: 069500), 미국은 티커(예: QQQ).')}</span><input type="text" id="hc" maxlength="16" value="${esc(h.code||'')}" placeholder="선택"></label>
    <label class="f"><span class="lt">통화</span><select id="hcur">${curOpts(h.cur||'KRW')}</select></label>
    ${S.accounts.length>1?`<label class="f"><span class="lt">계좌</span><select id="ha">${accOpts(h.acc)}</select></label>`:''}`;
}
function editHolding(h, acc){
  const isNew=!h; h=h||{id:uid(), name:'', code:'', mkt:'KR', cur:'KRW', qty:'', avg:'', price:'', priceAt:'', acc:acc||null};
  openSheet(`<h2>${isNew?'종목 넣기':esc(h.name)}</h2><p class="sub">${isNew?'가지고 있는 수량과 평균 단가를 넣어요. 나중에 사고팔면 일지에서 "보유에 반영"으로 자동으로 바뀌어요.':'수량·평균 단가·현재가를 고쳐요.'}</p>
    ${holdingForm(h)}
    <label class="f"><span class="lt">수량</span><input type="text" inputmode="decimal" id="hq" value="${h.qty}" placeholder="0"></label>
    <label class="f"><span class="lt">평균 단가</span><input type="text" inputmode="decimal" id="hv" value="${h.avg}" placeholder="0"></label>
    <label class="f"><span class="lt">현재가 ${tip('종목을 고르면 참고 시세가 채워져요(몇 분 늦을 수 있어요). 증권사 앱 가격과 다르면 고쳐 주세요.')}</span><span class="stk-in"><input type="text" inputmode="decimal" id="hp" value="${h.price}" placeholder="비우면 평균 단가"><button type="button" class="stk-q" id="hpq" title="참고 시세 불러오기" aria-label="참고 시세 불러오기">${ico('reload')}</button></span></label>
    <label class="f"><span class="lt">살 때 환율 ${tip('해외 종목만. 원화 기준 손익을 계산할 때 써요. 비우면 지금 환율로 계산해요.')}</span><input type="text" inputmode="decimal" id="hr" value="${h.buyRate||''}" placeholder="선택"></label>
    </div>
    ${!isNew&&priceLink(h)?`<p class="small" style="margin:12px 0 0"><a href="${esc(priceLink(h))}" target="_blank" rel="noopener">${ico('ext')} 시세 보러 가기</a></p>`:''}
    <div class="foot">${!isNew?'<button class="btn danger" id="hd">지우기</button>':''}<button class="btn ghost" id="hx">닫기</button><button class="btn primary" id="ho">저장</button></div>`, s => {
    $('#hx',s).onclick = closeSheet;
    stockPicker(s, h, '#hp');
    $('#ho',s).onclick = () => { const n=$('#hn',s).value.trim(); if(!n) return toast('종목 이름을 넣어 주세요');
      const price=$('#hp',s).value.trim(), old=h.price;
      Object.assign(h, {name:n, mkt:$('#hm',s).value, code:$('#hc',s).value.trim().toUpperCase(), cur:$('#hcur',s).value, ref:s._stk.ref||'', ex:s._stk.ex||'', qty:numIn($('#hq',s).value), avg:numIn($('#hv',s).value), price:price?numIn(price):'', buyRate:numIn($('#hr',s).value)||'', acc:$('#ha',s)?$('#ha',s).value:(h.acc||ensureAccount())});
      if(price && (isNew || numIn(price)!==+old || !h.priceAt)) h.priceAt=today();
      if(isNew) S.holdings.push(h); save('holdings'); closeSheet(); render(); toast('저장했어요'); };
    $('#hd',s) && ($('#hd',s).onclick = e => { if(!confirmInline(e.currentTarget, '한 번 더 누르면 지워요')) return; S.holdings=S.holdings.filter(x => x.id!==h.id); save('holdings'); closeSheet(); render(); });
  });
}
function bulkPrice(){
  const list=S.holdings.filter(h => +h.qty>0); if(!list.length) return toast('먼저 종목을 넣어 주세요');
  openSheet(`<h2>현재가 고치기</h2><p class="sub">증권사 앱을 옆에 두고 지금 가격만 넣어요. 바꾼 종목만 오늘 가격으로 표시돼요.</p>
    <div class="list">${list.map(h => `<div class="li"><div class="grow"><b>${esc(h.name)}</b><small>${h.priceAt?daysAgo(h.priceAt)+'일 전 '+money(h.price, h.cur):'현재가 없음'}${priceLink(h)?` · <a href="${esc(priceLink(h))}" target="_blank" rel="noopener">시세</a>`:''}</small></div><input type="text" inputmode="decimal" data-bp="${h.id}" value="${h.price||''}" placeholder="${esc(CUR[h.cur||'KRW'].s.trim())}" style="width:120px"></div>`).join('')}</div>
    <div class="foot"><button class="btn ghost" id="bx">닫기</button><button class="btn primary" id="bo">저장</button></div>`, s => {
    $('#bx',s).onclick = closeSheet;
    $('#bo',s).onclick = () => { let n=0; $$('[data-bp]',s).forEach(el => { const h=S.holdings.find(x => x.id===el.dataset.bp), val=el.value.trim(); if(h && val && numIn(val)!==+h.price){ h.price=numIn(val); h.priceAt=today(); n++; } else if(h && val && h.priceAt!==today() && numIn(val)===+h.price){ h.priceAt=today(); n++; } });
      save('holdings'); closeSheet(); render(); toast(n?`${n}개 종목을 오늘 가격으로 바꿨어요`:'바뀐 가격이 없어요'); };
  });
}
function editWatch(w){
  const isNew=!w; w=w||{id:uid(), name:'', code:'', mkt:'KR', cur:'KRW', price:'', memo:''};
  openSheet(`<h2>${isNew?'관심 종목':esc(w.name)}</h2><p class="sub">왜 관심이 가는지, 무엇을 지켜볼지 적어 두세요.</p>${holdingForm(w)}
    <label class="f"><span class="lt">참고 가격</span><input type="text" inputmode="decimal" id="wp" value="${w.price||''}" placeholder="선택"></label>
    <label class="f full"><span class="lt">메모</span><input type="text" id="wm" maxlength="80" value="${esc(w.memo||'')}" placeholder="예) 실적 발표 보고 판단"></label></div>
    <div class="foot">${!isNew?'<button class="btn danger" id="wd">지우기</button>':''}<button class="btn ghost" id="wx">닫기</button><button class="btn primary" id="wo">저장</button></div>`, s => {
    $('#wx',s).onclick = closeSheet;
    stockPicker(s, w, '#wp');
    $('#wo',s).onclick = () => { const n=$('#hn',s).value.trim(); if(!n) return toast('종목 이름을 넣어 주세요');
      Object.assign(w, {name:n, mkt:$('#hm',s).value, code:$('#hc',s).value.trim().toUpperCase(), cur:$('#hcur',s).value, ref:s._stk.ref||'', ex:s._stk.ex||'', price:numIn($('#wp',s).value)||'', memo:$('#wm',s).value.trim()}); delete w.acc;
      if(isNew) S.watch.push(w); save('watch'); closeSheet(); render(); };
    $('#wd',s) && ($('#wd',s).onclick = e => { if(!confirmInline(e.currentTarget, '한 번 더 누르면 지워요')) return; S.watch=S.watch.filter(x => x.id!==w.id); save('watch'); closeSheet(); render(); });
  });
}

/* ---------- 일지 ---------- */
function renderJournal(){
  const v=$('#v-journal'), F=S.jFilter;
  const list=S.trades.filter(t => F==='all' || (F==='trade' ? (t.side==='buy'||t.side==='sell') : F==='todo' ? ((t.side==='buy'||t.side==='sell') && !t.review && daysAgo(t.date)>=7) : t.side===F)).sort((a,b) => a.date<b.date?1:a.date>b.date?-1:(b.at||0)-(a.at||0));
  const todo=S.trades.filter(t => (t.side==='buy'||t.side==='sell') && !t.review && daysAgo(t.date)>=7).length;
  const months=[...new Set(list.map(t => t.date.slice(0,7)))];
  const all=S.trades.filter(t => t.mood), moods={}; all.forEach(t => moods[t.mood]=(moods[t.mood]||0)+1); const mx=Math.max(1, ...Object.values(moods));
  const rv=S.trades.filter(t => t.review), good=rv.filter(t => t.review.grade==='good').length;
  v.innerHTML = `<div class="hello"><h1>매매 일지</h1><p>왜 샀고 왜 팔았는지, 그때 기분은 어땠는지 남겨 두고 일주일 뒤에 돌아봐요.</p></div>
  <div class="grid2"><div>
    <div class="card"><div class="spread"><div class="seg" id="jSeg">${[['all','전체'],['trade','매매'],['todo','돌아볼 것'+(todo?' '+todo:'')],['div','배당'],['dep','입출금'],['memo','메모']].map(([k,n]) => `<button data-j="${k}" class="${F===k?'on':''}">${n}</button>`).join('')}</div><button class="btn sm primary" id="addT">${ico('plus')}기록</button></div>
      ${list.length ? months.map(m => `<div class="mhead">${fmtMonth(m)}</div><div class="list">${list.filter(t => t.date.slice(0,7)===m).map(tradeRow).join('')}</div>`).join('') : `<div class="empty"><b>${F==='todo'?'돌아볼 매매가 없어요':'아직 기록이 없어요'}</b>${F==='todo'?'산 지 일주일이 지난 매매가 여기에 모여요.':'사고판 날, 배당 받은 날, 생각이 바뀐 날을 적어 보세요.'}</div>`}
    </div>
  </div><div>
    <div class="card"><h2>나의 매매 습관 ${tip('기록한 기분과 돌아보기 결과로만 계산해요. 수익률이 아니라 결정 과정을 보는 판이에요.')}</h2>
      <div class="stats" style="margin:10px 0 12px"><div class="stat"><small>기록</small><b>${S.trades.length}<em>개</em></b></div><div class="stat"><small>돌아본 매매</small><b>${rv.length}<em>개</em></b></div><div class="stat"><small>잘한 결정</small><b>${rv.length?Math.round(good/rv.length*100):0}<em>%</em></b></div></div>
      ${Object.keys(moods).length?`<h3>살 때·팔 때 기분</h3><div class="moodbar">${MOODS.filter(m => moods[m]).map(m => `<div><span>${m}</span><i style="width:${moods[m]/mx*100}%"></i><b class="num">${moods[m]}</b></div>`).join('')}</div>`:'<p class="sub" style="margin:0">기분을 같이 적으면 조급하거나 욕심날 때 산 결정이 어땠는지 비교해 볼 수 있어요.</p>'}
    </div>
    <div class="card"><h2>가져오기·백업</h2><p class="sub">증권사 거래내역 CSV(날짜·종목·구분·수량·단가 열)를 일지로 가져오거나, 투자방 기록 전체를 파일로 보관해요.</p>
      <div class="row"><button class="btn sm" id="csvB">${ico('upload')}CSV 가져오기</button><button class="btn sm" id="bkO">${ico('download')}백업 받기</button><button class="btn sm" id="bkI">${ico('upload')}백업 불러오기</button></div></div>
  </div></div>`;
  $$('#jSeg button',v).forEach(b => b.onclick = () => { S.jFilter=b.dataset.j; renderJournal(); });
  $('#addT',v).onclick = () => editTrade();
  $$('[data-t]',v).forEach(el => el.onclick = () => editTrade(S.trades.find(t => t.id===el.dataset.t)));
  $$('[data-rv]',v).forEach(el => el.onclick = e => { e.stopPropagation(); reviewTrade(S.trades.find(t => t.id===el.dataset.rv)); });
  $('#csvB',v).onclick = () => $('#csvIn').click();
  $('#bkO',v).onclick = () => { const data={app:'nook-invest', v:1, at:new Date().toISOString(), settings, accounts:S.accounts, holdings:S.holdings, watch:S.watch, trades:S.trades, goals:S.goals, alerts:S.alerts, reviews:S.reviews, snaps:S.snaps};
    const b=new Blob([JSON.stringify(data)], {type:'application/json'}), a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=`투자방-백업-${today()}.json`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
  $('#bkI',v).onclick = () => $('#backupIn').click();
}
function tradeRow(t){
  const amt = t.side==='buy'||t.side==='sell' ? (+t.qty||0)*(+t.price||0) : +t.amount||0;
  const need = (t.side==='buy'||t.side==='sell') && !t.review;
  const sub = [fmtDay(t.date), t.side==='buy'||t.side==='sell' ? `${(+t.qty||0).toLocaleString('ko-KR')}주 × ${money(t.price, t.cur)}` : '', amt?money(amt, t.cur):'', t.mood?'기분 '+t.mood:'', t.realized!=null&&t.side==='sell'?`실현 ${t.realized>=0?'+':''}${money(t.realized, t.cur)}`:''].filter(Boolean).join(' · ');
  return `<div class="tr" data-t="${t.id}" style="cursor:pointer"><span class="side ${t.side}">${SIDES[t.side]}</span><div class="grow"><b>${esc(t.name||SIDES[t.side])}</b><small class="num">${esc(sub)}</small>
    ${t.reason?`<p class="why">${esc(t.reason)}</p>`:''}
    ${t.review?`<div class="rv"><b>${t.review.grade==='good'?'잘한 결정':t.review.grade==='bad'?'아쉬운 결정':'아직 모르겠음'}</b> · ${esc(t.review.at.slice(5).replace('-','/'))} 돌아봄${t.review.text?`<br>${esc(t.review.text)}`:''}</div>`:''}
    </div>${need?`<button class="btn sm ${daysAgo(t.date)>=7?'primary':'ghost'}" data-rv="${t.id}" data-tip="그때 판단을 지금 다시 봐요.">돌아보기</button>`:''}</div>`;
}
function editTrade(t){
  const isNew=!t; t=t||{id:uid(), date:today(), side:'buy', name:'', hid:'', qty:'', price:'', amount:'', fee:'', cur:'KRW', reason:'', mood:'', apply:true};
  const hs=S.holdings.filter(h => +h.qty>0 || h.id===t.hid);
  const draw = s => {
    const side=t.side, trade=side==='buy'||side==='sell', money1=side==='div'||side==='dep'||side==='wd';
    s.innerHTML = `<h2>${isNew?'일지 쓰기':'기록 고치기'}</h2><p class="sub">이유는 짧아도 좋아요. 나중에 돌아볼 때 가장 쓸모 있는 칸이에요.</p>
      <div class="chips" style="margin-bottom:12px">${Object.entries(SIDES).map(([k,n]) => `<button class="chip ${side===k?'on':''}" data-side="${k}">${n}</button>`).join('')}</div>
      <div class="fgrid">
        <label class="f"><span class="lt">날짜</span><input type="date" id="td" value="${t.date}" max="${today()}"></label>
        ${side!=='dep'&&side!=='wd'?`<label class="f"><span class="lt">종목</span><select id="th"><option value="">새 종목(이름 직접)</option>${hs.map(h => `<option value="${h.id}" ${t.hid===h.id?'selected':''}>${esc(h.name)}</option>`).join('')}${S.watch.map(w => `<option value="w:${w.id}">관심: ${esc(w.name)}</option>`).join('')}</select></label>
        <label class="f full" id="tnW" ${t.hid?'hidden':''}><span class="lt">${side==='memo'?'제목':'종목 이름'}</span><input type="text" id="tn" maxlength="40" value="${esc(t.hid?'':t.name)}" placeholder="${side==='memo'?'예) 금리 발표 보고 든 생각':'예) 코스피200 ETF'}"></label>`:`<label class="f"><span class="lt">계좌</span><select id="ta">${S.accounts.length?accOpts(t.acc):'<option value="">기본 계좌</option>'}</select></label>`}
        ${trade?`<label class="f"><span class="lt">수량</span><input type="text" inputmode="decimal" id="tq" value="${t.qty}" placeholder="0"></label><label class="f"><span class="lt">가격(1주)</span><input type="text" inputmode="decimal" id="tp" value="${t.price}" placeholder="0"></label>`:''}
        ${money1?`<label class="f"><span class="lt">금액</span><input type="text" inputmode="decimal" id="tm" value="${t.amount}" placeholder="0"></label>`:''}
        ${side!=='memo'?`<label class="f"><span class="lt">통화</span><select id="tc">${curOpts(t.cur||'KRW')}</select></label>`:''}
        ${trade?`<label class="f"><span class="lt">수수료·세금</span><input type="text" inputmode="decimal" id="tf" value="${t.fee||''}" placeholder="선택"></label>`:''}
        <label class="f full"><span class="lt">${side==='memo'?'생각':'이유'}</span><textarea id="tr" maxlength="600" placeholder="${side==='buy'?'왜 샀나요? 무엇이 바뀌면 팔 건가요?':side==='sell'?'왜 팔았나요? 처음 산 이유가 바뀌었나요?':'메모'}">${esc(t.reason||'')}</textarea></label>
      </div>
      ${side!=='dep'&&side!=='wd'?`<h3>그때 기분</h3><div class="mood">${MOODS.map(m => `<button class="chip ${t.mood===m?'on':''}" data-mood="${m}">${m}</button>`).join('')}</div>`:''}
      ${trade&&isNew?`<label class="check" style="margin-top:14px"><input type="checkbox" id="tap" ${t.apply?'checked':''}>보유에 반영(수량·평균 단가 자동 계산)</label>`:''}
      ${(side==='dep'||side==='wd')&&isNew?`<label class="check" style="margin-top:14px"><input type="checkbox" id="tap" ${t.apply?'checked':''}>계좌 예수금에 반영</label>`:''}
      <div class="foot">${!isNew?'<button class="btn danger" id="tdl">지우기</button>':''}<button class="btn ghost" id="tx">닫기</button><button class="btn primary" id="to">저장</button></div>`;
    const keep = () => { const g=id => $(id,s); if(g('#td')) t.date=g('#td').value||today(); if(g('#th')){ const hv=g('#th').value; if(hv.startsWith('w:')){ const w=S.watch.find(x => 'w:'+x.id===hv); t.hid=''; t.name=w?w.name:''; t.cur=w?w.cur:t.cur; t._w=w; } else { t.hid=hv; } }
      if(g('#tn')) t.name=t.hid?(S.holdings.find(h => h.id===t.hid)||{}).name||'':(g('#tn').value.trim()||t.name); if(g('#tq')) t.qty=g('#tq').value; if(g('#tp')) t.price=g('#tp').value; if(g('#tm')) t.amount=g('#tm').value; if(g('#tc')) t.cur=g('#tc').value; if(g('#tf')) t.fee=g('#tf').value; if(g('#tr')) t.reason=g('#tr').value; if(g('#ta')) t.acc=g('#ta').value; if(g('#tap')) t.apply=g('#tap').checked; };
    $$('[data-side]',s).forEach(b => b.onclick = () => { keep(); t.side=b.dataset.side; draw(s); });
    $$('[data-mood]',s).forEach(b => b.onclick = () => { keep(); t.mood=t.mood===b.dataset.mood?'':b.dataset.mood; draw(s); });
    $('#th',s) && ($('#th',s).onchange = e => { keep(); const h=S.holdings.find(x => x.id===e.target.value); if(h){ t.cur=h.cur; if(!t.price && h.price) t.price=h.price; } draw(s); });
    $('#tx',s).onclick = closeSheet;
    $('#tdl',s) && ($('#tdl',s).onclick = e => { if(!confirmInline(e.currentTarget, '한 번 더 누르면 지워요(보유는 그대로)')) return; S.trades=S.trades.filter(x => x.id!==t.id); save('trades'); closeSheet(); render(); });
    $('#to',s).onclick = () => { keep();
      const tr=t.side==='buy'||t.side==='sell';
      if(t.side!=='dep' && t.side!=='wd' && !t.name) return toast(t.side==='memo'?'제목을 넣어 주세요':'종목을 골라 주세요');
      if(tr && (!(numIn(t.qty)>0) || !(numIn(t.price)>0))) return toast('수량과 가격을 넣어 주세요');
      if((t.side==='div'||t.side==='dep'||t.side==='wd') && !(numIn(t.amount)>0)) return toast('금액을 넣어 주세요');
      t.qty=tr?numIn(t.qty):''; t.price=tr?numIn(t.price):''; t.amount=(t.side==='div'||t.side==='dep'||t.side==='wd')?numIn(t.amount):''; t.fee=numIn(t.fee)||'';
      if(isNew && t.apply) applyTrade(t);
      const w=t._w; delete t._w; delete t.apply; if(w && t.side==='buy' && t.hid) { /* 관심에서 산 종목은 관심 목록에 그대로 둬요 */ }
      t.at=t.at||Date.now();
      if(isNew) S.trades.push(t); save('trades'); closeSheet(); render(); toast(isNew?'일지에 적었어요':'고쳤어요'); autoRank();
    };
  };
  openSheet('', draw);
}
function applyTrade(t){
  if(t.side==='dep' || t.side==='wd'){ const aid=t.acc||ensureAccount(), a=S.accounts.find(x => x.id===aid); if(a){ a.cash=Math.max(0, (+a.cash||0) + (t.side==='dep'?1:-1)*toKRW(t.amount, t.cur||'KRW')); t.acc=aid; save('accounts'); } return; }
  if(t.side!=='buy' && t.side!=='sell') return;
  let h=t.hid ? S.holdings.find(x => x.id===t.hid) : S.holdings.find(x => x.name===t.name && (x.cur||'KRW')===(t.cur||'KRW'));
  if(!h){ if(t.side==='sell') return; const w=t._w; h={id:uid(), name:t.name, code:w?w.code:'', mkt:w?w.mkt:(t.cur==='KRW'?'KR':'US'), cur:t.cur||'KRW', qty:0, avg:0, price:t.price, priceAt:t.date, acc:ensureAccount()}; S.holdings.push(h); }
  t.hid=h.id; const q=+h.qty||0, fee=+t.fee||0;
  if(t.side==='buy'){ const nq=q+t.qty; h.avg=nq ? +(((q*(+h.avg||0)) + t.qty*t.price + fee)/nq).toFixed(4) : t.price; h.qty=nq;
    if(h.cur!=='KRW' && per1(h.cur)){ h.buyRate = +(((q*(+h.buyRate||per1(h.cur))) + t.qty*per1(h.cur))/nq).toFixed(4); } }
  else { const sq=Math.min(q, t.qty); t.realized=+((t.price-(+h.avg||0))*sq - fee).toFixed(2); h.qty=+(q-sq).toFixed(6); }
  if(!h.priceAt || t.date>=h.priceAt){ h.price=t.price; h.priceAt=t.date; }
  save('holdings');
}
function reviewTrade(t){
  if(!t) return; const h=S.holdings.find(x => x.id===t.hid); const now=h&&h.price?+h.price:0, ch=now&&t.price?(now-t.price)/t.price*100:null;
  const r=t.review||{grade:'', text:''};
  openSheet(`<h2>돌아보기: ${esc(t.name)}</h2><p class="sub">${fmtDay(t.date)} ${SIDES[t.side]} · ${money(t.price, t.cur)}${ch!=null?` → 지금 ${money(now, t.cur)} (<span class="${sgn(ch)}">${pct(ch,1)}</span>)`:''}</p>
    ${t.reason?`<div class="ai" style="margin-bottom:12px"><b>그때 적은 이유</b><br>${esc(t.reason)}${t.mood?`<br><span class="muted">기분: ${esc(t.mood)}</span>`:''}</div>`:''}
    <p class="small muted" style="margin:0 0 8px">가격이 올랐는지보다, 그때 이유와 계획대로 했는지를 기준으로 골라 보세요.</p>
    <div class="chips">${[['good','잘한 결정'],['bad','아쉬운 결정'],['unk','아직 모르겠음']].map(([k,n]) => `<button class="chip ${r.grade===k?'on':''}" data-g="${k}">${n}</button>`).join('')}</div>
    <label class="f" style="margin-top:12px"><span class="lt">배운 점</span><textarea id="rt" maxlength="400" placeholder="예) 뉴스 보고 급하게 샀다. 다음엔 하루 기다리기">${esc(r.text||'')}</textarea></label>
    <div class="foot"><button class="btn ghost" id="rx">닫기</button><button class="btn primary" id="ro">저장</button></div>`, s => {
    let g=r.grade; $$('[data-g]',s).forEach(b => b.onclick = () => { g=b.dataset.g; $$('[data-g]',s).forEach(x => x.classList.toggle('on', x===b)); });
    $('#rx',s).onclick = closeSheet;
    $('#ro',s).onclick = () => { if(!g) return toast('하나를 골라 주세요'); t.review={grade:g, text:$('#rt',s).value.trim(), at:today()}; save('trades'); closeSheet(); render(); toast('돌아본 기록을 남겼어요'); autoRank(); };
  });
}
$('#csvIn').onchange = async e => { const f=e.target.files[0]; e.target.value=''; if(!f) return; const n=importCSV(await f.text()); toast(n?`${n}건을 일지로 가져왔어요. 보유는 그대로예요`:'날짜·종목·구분 열을 찾지 못했어요'); render(); };
function importCSV(text){
  const lines=text.replace(/^﻿/,'').split(/\r?\n/).filter(l => l.trim()); if(lines.length<2) return 0;
  const split = l => (l.match(/("([^"]|"")*"|[^,]*)(,|$)/g)||[]).map(x => x.replace(/,$/,'').replace(/^"|"$/g,'').replace(/""/g,'"').trim());
  const hi=lines.findIndex(l => /날짜|일자|date/i.test(l)); if(hi<0) return 0;
  const H=split(lines[hi]), find = re => H.findIndex(h => re.test(h));
  const ci={d:find(/날짜|일자|date/i), n:find(/종목|name|symbol|티커/i), s:find(/구분|종류|매매|type|side/i), q:find(/수량|qty|quantity|shares/i), p:find(/단가|가격|price/i), a:find(/금액|amount/i), c:find(/통화|currency/i)};
  if(ci.d<0 || ci.n<0) return 0; let n=0;
  lines.slice(hi+1).forEach(l => { const c=split(l), m=(c[ci.d]||'').match(/(\d{4})[-./]\s?(\d{1,2})[-./]\s?(\d{1,2})/); if(!m) return; const name=c[ci.n]; if(!name) return;
    const sraw=ci.s>=0?c[ci.s]:'', side=/매도|sell|sold/i.test(sraw)?'sell':/배당|dividend/i.test(sraw)?'div':/입금|deposit/i.test(sraw)?'dep':/출금|withdraw/i.test(sraw)?'wd':'buy';
    const t={id:uid(), date:`${m[1]}-${pad(m[2])}-${pad(m[3])}`, side, name, cur:(ci.c>=0&&CUR[(c[ci.c]||'').toUpperCase()])?(c[ci.c]).toUpperCase():'KRW', reason:'', mood:'', at:Date.now()+n};
    if(side==='buy'||side==='sell'){ t.qty=numIn(c[ci.q]); t.price=numIn(c[ci.p]); if(!(t.qty>0 && t.price>0)) return; } else { t.amount=numIn(c[ci.a>=0?ci.a:ci.p]); if(!(t.amount>0)) return; }
    if(S.trades.some(x => x.date===t.date && x.name===t.name && x.side===t.side && +x.qty===+t.qty && +x.price===+t.price && +x.amount===+t.amount)) return;
    S.trades.push(t); n++; });
  if(n) save('trades'); return n;
}
$('#backupIn').onchange = async e => { const f=e.target.files[0]; e.target.value=''; if(!f) return; try { const d=JSON.parse(await f.text()); if(d.app!=='nook-invest') throw 0;
  Object.assign(settings, d.settings||{}); saveSettings(); ['accounts','holdings','watch','trades','goals','alerts','reviews','snaps'].forEach(k => { if(d[k]){ S[k]=d[k]; save(k); } }); toast('백업을 불러왔어요'); render(); } catch(_){ toast('투자방 백업 파일이 아니에요'); } };

/* ---------- 목표 ---------- */
function editGoal(g){
  const isNew=!g; g=g||{id:uid(), name:'', target:'', by:'', basis:'value', acc:'all', from:today()};
  openSheet(`<h2>${isNew?'목표 만들기':'목표'}</h2><p class="sub">금액과 날짜를 정하면 남은 기간에 한 달 얼마씩 필요한지 계산해요.</p>
    <div class="fgrid"><label class="f full"><span class="lt">이름</span><input type="text" id="gn" maxlength="30" value="${esc(g.name)}" placeholder="예) 올해 1,000만원 모으기"></label>
    <label class="f"><span class="lt">목표 금액(원)</span><input type="text" inputmode="decimal" id="gt" value="${g.target}" placeholder="10000000"></label>
    <label class="f"><span class="lt">언제까지</span><input type="date" id="gb" value="${g.by}" min="${today()}"></label>
    <label class="f full"><span class="lt">기준 ${tip('총자산: 보유 평가금액+예수금. 입금 누적: 일지의 입금-출금 합(목표를 만든 날부터). 올해 배당: 일지의 배당 합.')}</span><select id="gs">${[['value','총자산'],['deposit','입금 누적'],['div','올해 배당']].map(([k,n]) => `<option value="${k}" ${g.basis===k?'selected':''}>${n}</option>`).join('')}</select></label></div>
    <div class="foot">${!isNew?'<button class="btn danger" id="gd">지우기</button>':''}<button class="btn ghost" id="gx">닫기</button><button class="btn primary" id="go">저장</button></div>`, s => {
    $('#gx',s).onclick = closeSheet;
    $('#go',s).onclick = () => { const n=$('#gn',s).value.trim(), tg=numIn($('#gt',s).value); if(!n || !(tg>0)) return toast('이름과 목표 금액을 넣어 주세요');
      Object.assign(g, {name:n, target:tg, by:$('#gb',s).value, basis:$('#gs',s).value}); if(isNew) S.goals.push(g); save('goals'); closeSheet(); render(); };
    $('#gd',s) && ($('#gd',s).onclick = e => { if(!confirmInline(e.currentTarget, '한 번 더 누르면 지워요')) return; S.goals=S.goals.filter(x => x.id!==g.id); save('goals'); closeSheet(); render(); });
  });
}

/* ---------- 환율 ---------- */
function alertHit(a){ const r=fxRow(a.cur); if(!r || !r.now) return false; return a.op==='<' ? r.now<=a.val : r.now>=a.val; }
function checkAlerts(){
  let changed=false; const fired=[];
  S.alerts.forEach(a => { if(!a.on) return; const hit=alertHit(a); if(hit && a.hitDate!==S.fx.date){ a.hitDate=S.fx.date; a.hitAt=today(); fired.push(a); changed=true; } if(!hit && a.hitDate){ a.hitDate=''; changed=true; } });
  if(changed) save('alerts');
  if(fired.length && settings.notify && 'Notification' in window && Notification.permission==='granted'){
    try { fired.forEach(a => new Notification('투자방 환율 알림', {body:`${CUR[a.cur].n} ${money(a.val)} ${a.op==='<'?'이하':'이상'} 도달 (지금 ${money(fxRow(a.cur).now)})`, icon:'icon-192.png', tag:'inv-'+a.id})); } catch(e){}
  }
}
function renderFx(){
  const v=$('#v-fx'), sel=fxRow(S.fxSel);
  const c=S.conv, out=c.cur==='KRW'?0:toKRW(c.amt, c.cur);
  v.innerHTML = `<div class="hello"><h1>환율</h1><p>여행·해외 주식·직구 전에 환율 흐름을 보고, 원하는 값에 알림을 걸어 둬요.</p></div>
  <div class="grid2"><div>
    <div class="card"><div class="spread"><h2>오늘 환율 ${tip('유럽중앙은행이 매 영업일 오후(한국 시간 밤)에 발표하는 기준 환율이에요. 은행에서 실제로 바꿀 때는 수수료(스프레드)가 붙어 조금 더 비싸요.')}</h2><button class="btn sm" id="fxR">${ico('reload')}새로</button></div>
      ${S.fx?`<div class="fxgrid" style="margin-top:10px">${FX_CODES.map(code => { const r=fxRow(code); if(!r||!r.now) return ''; const d=r.prev?r.now-r.prev:0, hit=S.alerts.some(a => a.on && a.cur===code && alertHit(a)); return `<button class="fx ${hit?'hit':''}" data-fx="${code}" style="border:0;text-align:left;cursor:pointer;${S.fxSel===code?'box-shadow:inset 0 0 0 2px var(--accent)':''}"><div class="h"><b>${CUR[code].n}</b><small>${r.unit>1?r.unit+' '+code:code}</small></div><div class="v num">${r.now.toLocaleString('ko-KR',{maximumFractionDigits:2})}<span class="small muted">원</span></div><div class="c ${sgn(d)}">${d?arrow(d)+' '+Math.abs(d).toFixed(2)+' ('+pct(d/r.prev*100)+')':'변동 없음'}</div></button>`; }).join('')}</div>
      <p class="small muted" style="margin:10px 0 0">${esc((S.fx.date||'').slice(5).replace('-','/'))} 기준 · ${esc(S.fx.src||'')}</p>`:'<p class="sub">불러오는 중이에요</p>'}
    </div>
    ${sel?`<div class="card"><div class="spread"><h2>${CUR[S.fxSel].n} 흐름</h2><span class="small muted">최근 ${sel.series.length}영업일</span></div>
      <div class="chart">${spark(sel.series, 600, 120)}<div class="spread"><small>최저 ${Math.min(...sel.series).toLocaleString('ko-KR')}원</small><small>최고 ${Math.max(...sel.series).toLocaleString('ko-KR')}원</small></div></div></div>`:''}
  </div><div>
    <div class="card"><h2>계산기</h2><div class="conv" style="margin-top:10px"><input type="text" inputmode="decimal" id="cvA" value="${c.amt}"><select id="cvC">${FX_CODES.map(k => `<option value="${k}" ${c.cur===k?'selected':''}>${k}</option>`).join('')}</select><div class="out num" id="cvO">${per1(c.cur)?won(out):'-'}</div></div>
      <p class="small muted" style="margin:0">기준 환율로 계산한 값이에요. 실제 환전 금액은 은행 수수료만큼 달라요.</p></div>
    <div class="card"><div class="spread"><h2>환율 알림 ${tip('앱을 열 때와 누크 OS 오늘 화면에서 기준에 닿았는지 확인해요. 이 기기에서 알림을 허용하면 앱이 열려 있을 때 알림도 띄워요.')}</h2><button class="btn sm" id="addAl">${ico('plus')}알림</button></div>
      ${S.alerts.length?`<div class="list">${S.alerts.map(a => { const hit=a.on&&alertHit(a); return `<div class="li"><span class="tag ${hit?'acc':''}">${ico('bell')}</span><div class="grow" data-al="${a.id}" style="cursor:pointer"><b>${esc(CUR[a.cur].n)} ${money(a.val)} ${a.op==='<'?'이하':'이상'}</b><small>${hit?'지금 기준에 닿았어요':'지금 '+(fxRow(a.cur)?money(fxRow(a.cur).now):'-')}</small></div><button class="chip ${a.on?'on':''}" data-alt="${a.id}">${a.on?'켜짐':'꺼짐'}</button></div>`; }).join('')}</div>`:'<p class="sub" style="margin:6px 0 0">예) 달러 1,350원 이하, 엔 100엔당 900원 이하</p>'}
      ${'Notification' in window?`<label class="check" style="margin-top:10px"><input type="checkbox" id="ntf" ${settings.notify&&Notification.permission==='granted'?'checked':''}>이 기기에서 알림 띄우기</label>`:''}
    </div>
  </div></div>`;
  $('#fxR',v).onclick = () => { toast('새로 불러와요'); loadFx(true); };
  $$('[data-fx]',v).forEach(b => b.onclick = () => { S.fxSel=b.dataset.fx; renderFx(); });
  const cv = () => { S.conv={amt:numIn($('#cvA',v).value), cur:$('#cvC',v).value}; $('#cvO',v).textContent = per1(S.conv.cur)?won(toKRW(S.conv.amt, S.conv.cur)):'-'; };
  $('#cvA',v).oninput = cv; $('#cvC',v).onchange = cv;
  $('#addAl',v).onclick = () => editAlert();
  $$('[data-al]',v).forEach(el => el.onclick = () => editAlert(S.alerts.find(a => a.id===el.dataset.al)));
  $$('[data-alt]',v).forEach(b => b.onclick = () => { const a=S.alerts.find(x => x.id===b.dataset.alt); a.on=!a.on; save('alerts'); renderFx(); });
  $('#ntf',v) && ($('#ntf',v).onchange = async e => { if(e.target.checked){ const p=await Notification.requestPermission(); settings.notify=p==='granted'; if(!settings.notify){ e.target.checked=false; toast('브라우저에서 알림이 막혀 있어요'); } } else settings.notify=false; saveSettings(); });
}
function editAlert(a){
  const isNew=!a; a=a||{id:uid(), cur:'USD', op:'<', val:'', on:true};
  const r=fxRow(a.cur);
  openSheet(`<h2>${isNew?'환율 알림':'알림 고치기'}</h2><p class="sub">${r?`지금 ${CUR[a.cur].n} ${money(r.now)}${r.unit>1?' / '+r.unit+'엔':''}`:'기준 값을 정해요.'}</p>
    <div class="fgrid"><label class="f"><span class="lt">통화</span><select id="lc">${FX_CODES.map(k => `<option value="${k}" ${a.cur===k?'selected':''}>${k} ${CUR[k].n}</option>`).join('')}</select></label>
    <label class="f"><span class="lt">조건</span><select id="lo"><option value="<" ${a.op==='<'?'selected':''}>이하로 내려가면</option><option value=">" ${a.op==='>'?'selected':''}>이상 올라가면</option></select></label>
    <label class="f full"><span class="lt">기준 값(원${a.cur==='JPY'?', 100엔당':''})</span><input type="text" inputmode="decimal" id="lv" value="${a.val}" placeholder="${r?Math.round(r.now):''}"></label></div>
    <div class="foot">${!isNew?'<button class="btn danger" id="ld">지우기</button>':''}<button class="btn ghost" id="lx">닫기</button><button class="btn primary" id="lk">저장</button></div>`, s => {
    $('#lc',s).onchange = e => { a.cur=e.target.value; const rr=fxRow(a.cur); $('#lv',s).placeholder=rr?Math.round(rr.now):''; };
    $('#lx',s).onclick = closeSheet;
    $('#lk',s).onclick = () => { const val=numIn($('#lv',s).value); if(!(val>0)) return toast('기준 값을 넣어 주세요'); Object.assign(a, {cur:$('#lc',s).value, op:$('#lo',s).value, val, on:true, hitDate:''}); if(isNew) S.alerts.push(a); save('alerts'); if(S.fx) checkAlerts(); closeSheet(); render(); };
    $('#ld',s) && ($('#ld',s).onclick = e => { if(!confirmInline(e.currentTarget, '한 번 더 누르면 지워요')) return; S.alerts=S.alerts.filter(x => x.id!==a.id); save('alerts'); closeSheet(); render(); });
  });
}

/* ---------- 리뷰 (월간) + 랭킹 ---------- */
function renderReview(){
  const v=$('#v-review'), m=S.month, st=monthStats(m), rv=S.reviews[m]||{}, cur=today().slice(0,7);
  const snapK=Object.keys(S.snaps).filter(k => k.slice(0,7)===m).sort(), first=snapK.length?S.snaps[snapK[0]]:null, last=snapK.length?S.snaps[snapK[snapK.length-1]]:null;
  const topMood=Object.entries(st.moods).sort((a,b) => b[1]-a[1])[0];
  v.innerHTML = `<div class="hello"><div class="spread"><h1>월 리뷰</h1><div class="monthnav"><button class="btn sm ghost" id="mPrev" aria-label="이전 달">${ico('left')}</button><b>${fmtMonth(m)}</b><button class="btn sm ghost" id="mNext" aria-label="다음 달" ${m>=cur?'disabled':''}>${ico('right')}</button></div></div><p>한 달 동안의 결정을 숫자와 내 말로 정리해요. 다음 달 약속 하나면 충분해요.</p></div>
  <div class="grid2"><div>
    <div class="card"><h2>${+m.slice(5)}월 숫자 ${tip('일지에 적은 것만으로 계산해요. 원화 환산은 지금 환율 기준이에요.')}</h2>
      <div class="stats" style="margin:10px 0 0"><div class="stat"><small>기록</small><b>${st.n}<em>건</em></b></div><div class="stat"><small>매수</small><b class="num">${wonShort(st.buy)}<em>원</em></b></div><div class="stat"><small>매도</small><b class="num">${wonShort(st.sell)}<em>원</em></b></div><div class="stat"><small>실현 손익</small><b class="num ${sgn(st.realized)}">${wonShort(st.realized)}<em>원</em></b></div><div class="stat"><small>배당</small><b class="num">${wonShort(st.div)}<em>원</em></b></div><div class="stat"><small>입금</small><b class="num">${wonShort(st.dep-st.wd)}<em>원</em></b></div></div>
      ${first!=null&&last!=null&&snapK.length>1?`<p class="small" style="margin:12px 0 0">평가금액 ${won(first)} → ${won(last)} <span class="${sgn(last-first)}">(${arrow(last-first)} ${wonShort(Math.abs(last-first))}원)</span> · 입금 포함</p>`:''}
      <p class="small muted" style="margin:8px 0 0">기록한 날 ${st.days}일 · 돌아본 매매 ${st.reviewed}/${st.decisions}${topMood?` · 가장 많던 기분 "${esc(topMood[0])}"`:''}</p>
    </div>
    <div class="card"><div class="spread"><h2>내 리뷰</h2>${rv.done?'<span class="tag ok">완료</span>':''}</div>
      <label class="f" style="margin-top:8px"><span class="lt">잘한 점</span><textarea id="rg" maxlength="400" placeholder="예) 계획한 날에만 샀다">${esc(rv.good||'')}</textarea></label>
      <label class="f" style="margin-top:10px"><span class="lt">아쉬운 점</span><textarea id="rb" maxlength="400" placeholder="예) 급등 뉴스에 따라 샀다">${esc(rv.bad||'')}</textarea></label>
      <label class="f" style="margin-top:10px"><span class="lt">다음 달 약속 하나</span><input type="text" id="rn" maxlength="80" value="${esc(rv.next||'')}" placeholder="예) 사기 전에 하루 기다리기"></label>
      <div class="row" style="margin-top:12px"><button class="btn primary" id="rSave">${ico('check')}${rv.done?'고쳐 저장':'리뷰 마치기'}</button>
        <button class="btn" id="rAi" data-tier="plus" data-tier-what="AI 월 리뷰 요약">${ico('spark')}AI로 정리</button><span class="small muted" id="aiQ"></span></div>
      ${rv.ai?`<div class="ai" style="margin-top:12px">${esc(rv.ai)}</div><p class="small muted" style="margin:6px 0 0">AI 요약은 내 기록을 정리한 것이고 투자 조언이 아니에요.</p>`:''}
    </div>
  </div><div>
    <div class="card"><div class="spread"><h2>기록 습관 랭킹 ${tip('누크 공용 랭킹판이에요. 금액이나 수익률은 올리지 않고, 일지를 쓰거나 돌아본 날 수만 올려요. 닉네임은 실명 대신 별명을 써 주세요.')}</h2><button class="btn sm" id="rkUp">${ico('upload')}내 기록 올리기</button></div>
      <div class="seg" id="rkSeg">${[['days','이번 주'],['month','이번 달'],['streak','연속 주']].map(([k,n]) => `<button data-r="${k}" class="${S.rankBoard===k?'on':''}">${n}</button>`).join('')}</div>
      <div id="rkBody" style="margin-top:12px"><p class="sub">불러오는 중이에요</p></div>
      <label class="check" style="margin-top:12px"><input type="checkbox" id="autoRk" ${settings.autoRank?'checked':''}>로그인했을 때 기록하면 자동으로 올리기</label></div>
    <div class="card"><h2>지난 리뷰</h2>${Object.keys(S.reviews).filter(k => S.reviews[k].done).sort().reverse().slice(0,6).map(k => `<button class="li" data-m="${k}" style="border:0;background:none;width:100%;text-align:left;cursor:pointer"><div class="grow"><b>${fmtMonth(k)}</b><small>${esc(S.reviews[k].next?'약속: '+S.reviews[k].next:'')}</small></div></button>`).join('') || '<p class="sub" style="margin:6px 0 0">리뷰를 마치면 여기에 쌓여요.</p>'}</div>
  </div></div>`;
  $('#mPrev',v).onclick = () => { S.month=addMonth(m,-1); renderReview(); };
  $('#mNext',v).onclick = () => { if(m<cur){ S.month=addMonth(m,1); renderReview(); } };
  $$('[data-m]',v).forEach(b => b.onclick = () => { S.month=b.dataset.m; renderReview(); });
  const keep = () => { S.reviews[m]=Object.assign({}, S.reviews[m]||{}, {good:$('#rg',v).value.trim(), bad:$('#rb',v).value.trim(), next:$('#rn',v).value.trim()}); };
  ['#rg','#rb','#rn'].forEach(id => $(id,v).onchange = () => { keep(); save('reviews'); });
  $('#rSave',v).onclick = () => { keep(); S.reviews[m].done=true; S.reviews[m].at=today(); save('reviews'); renderReview(); toast(`${+m.slice(5)}월 리뷰를 마쳤어요`); autoRank(); };
  $('#rAi',v).onclick = () => { keep(); save('reviews'); aiReview(m); };
  $$('#rkSeg button',v).forEach(b => b.onclick = () => { S.rankBoard=b.dataset.r; renderReview(); });
  $('#autoRk',v).onchange = e => { settings.autoRank=e.target.checked; saveSettings(); };
  $('#rkUp',v).onclick = async () => { const u=await sbUser(); if(!u){ toast('랭킹은 로그인하고 올릴 수 있어요'); return sbLogin(); } try{ await submitRank(); toast('기록을 올렸어요'); loadBoard(); } catch(e){ toast(e.message); } };
  loadBoard();
}
/* AI 월 리뷰: 구독자만(서버가 등급·토큰 한도 확인). 금액 대신 비율·횟수·내가 쓴 글만 보내요 */
function sessTok(){ let best=null; ['nook.sb','vp.sbSession','games.sb'].forEach(k => { try { const s=JSON.parse(localStorage.getItem(k)||'null'); if(s && s.access_token && (!best || (s.expires_at||0)>(best.expires_at||0))) best=s; } catch(e){} }); return best && (best.expires_at||0)>Date.now()/1000 ? best.access_token : ''; }
async function aiReview(m){
  if(window.NookLock && !NookLock.gate('plus', 'AI 월 리뷰 요약')) return;
  await sbFresh(); const tok=sessTok(); if(!tok){ toast('누크 계정으로 로그인해 주세요'); return sbLogin(); }
  const st=monthStats(m), rv=S.reviews[m]||{}, b=$('#rAi'); if(b){ b.disabled=true; b.lastChild.textContent='정리하는 중…'; }
  const body={month:m, stats:{records:st.n, buys:st.ts.filter(t => t.side==='buy').length, sells:st.ts.filter(t => t.side==='sell').length, dividends:st.ts.filter(t => t.side==='div').length, realizedSign:Math.sign(st.realized), reviewed:st.reviewed, decisions:st.decisions, days:st.days, moods:st.moods,
      grades:st.ts.filter(t => t.review).reduce((o,t) => (o[t.review.grade]=(o[t.review.grade]||0)+1, o), {})},
    notes:st.ts.filter(t => t.reason || (t.review && t.review.text)).slice(0,30).map(t => ({side:SIDES[t.side], name:t.name, mood:t.mood||'', why:(t.reason||'').slice(0,200), learned:t.review?(t.review.text||'').slice(0,160):''})),
    review:{good:rv.good||'', bad:rv.bad||'', next:rv.next||''}};
  try {
    const r=await fetch(API+'/api/invest/review', {method:'POST', headers:{'Content-Type':'application/json', Authorization:'Bearer '+tok}, body:JSON.stringify(body)});
    const j=await r.json().catch(() => ({}));
    if(!r.ok){ throw new Error(j.error==='plan'?'구독자 전용 기능이에요':j.error==='quota'?'이번 달 AI 토큰을 다 썼어요':j.error==='auth'?'로그인이 끝났어요. 다시 로그인해 주세요':j.error==='nokey'?'AI 연결을 준비하고 있어요':'AI 정리를 하지 못했어요'); }
    S.reviews[m]=Object.assign({}, S.reviews[m]||{}, {ai:j.text||''}); save('reviews'); renderReview();
    const q=$('#aiQ'); if(q && j.quota) q.textContent=`남은 토큰 ${(+j.quota.left||0).toLocaleString('ko-KR')}`;
  } catch(e){ toast(e.message||'AI 정리를 하지 못했어요'); if(b){ b.disabled=false; b.lastChild.textContent='AI로 정리'; } }
}
const boardKey = k => k==='month' ? `month:${today().slice(0,7)}:days` : k==='streak' ? `week:${isoWeek(today())}:streak` : `week:${isoWeek(today())}:days`;
const boardUnit = {days:'일', month:'일', streak:'주'};
async function loadBoard(){
  const body=$('#rkBody'); if(!body) return;
  if(!sbOn()){ body.innerHTML='<div class="empty"><b>랭킹을 준비하고 있어요</b></div>'; return; }
  try {
    const u=await sbUser(), rows=await sbReq(`/rest/v1/game_best?select=user_id,nickname,score,created_at&game=eq.invest&board=eq.${encodeURIComponent(boardKey(S.rankBoard))}&order=score.desc,created_at.asc&limit=50`, {auth:false});
    if(!$('#rkBody')) return;
    if(!rows.length){ body.innerHTML='<div class="empty"><b>아직 올라온 기록이 없어요</b>첫 번째로 올려 보세요.</div>'; return; }
    body.innerHTML = `<div class="list">${rows.map((r,i) => `<div class="li ${u&&r.user_id===u.id?'me':''}"><span class="rankno ${i<3?'top':''}">${i+1}</span><div class="grow"><b>${esc(r.nickname)}</b></div><b>${(+r.score).toLocaleString('ko-KR')}${boardUnit[S.rankBoard]}</b></div>`).join('')}</div>`;
  } catch(e){ body.innerHTML=`<div class="empty"><b>${esc(e instanceof TypeError?'랭킹을 불러오지 못했어요':e.message)}</b></div>`; }
}

/* ---------- 로그인·랭킹 (Supabase, 연습실·옷장·운동방과 같은 계정) ---------- */
const SB = {url:(CFG.supabaseUrl||'').replace(/\/+$/, ''), key:CFG.supabaseKey||''};
const sbOn = () => !!(SB.url && SB.key);
const AUTH = { get s(){ try{ return JSON.parse(localStorage.getItem('vp.sbSession')); }catch(e){ return null; } }, set s(v){ try{ v ? localStorage.setItem('vp.sbSession', JSON.stringify(v)) : localStorage.removeItem('vp.sbSession'); }catch(e){} }, user:null };
(function takeAuthFromHash(){ if(!/access_token=/.test(location.hash)) return; const h=new URLSearchParams(location.hash.slice(1));
  AUTH.s={access_token:h.get('access_token'), refresh_token:h.get('refresh_token'), expires_at:Math.floor(Date.now()/1000)+(+h.get('expires_in')||3600)};
  history.replaceState(null, '', location.pathname+'#review'); })();
function sbHeaders(extra={}, auth=true){ const h={apikey:SB.key, ...extra}, s=AUTH.s; if(auth && s && s.access_token) h.Authorization='Bearer '+s.access_token; else if(!SB.key.startsWith('sb_')) h.Authorization='Bearer '+SB.key; return h; }
async function sbFresh(){ const s=AUTH.s; if(!s) return null; if(s.expires_at-60 > Date.now()/1000) return s;
  try { const r=await fetch(`${SB.url}/auth/v1/token?grant_type=refresh_token`, {method:'POST', headers:sbHeaders({'Content-Type':'application/json'}, false), body:JSON.stringify({refresh_token:s.refresh_token})}); if(!r.ok) throw 0; const j=await r.json();
    AUTH.s={access_token:j.access_token, refresh_token:j.refresh_token, expires_at:Math.floor(Date.now()/1000)+(j.expires_in||3600)}; return AUTH.s; } catch(e){ AUTH.s=null; AUTH.user=null; return null; } }
async function sbUser(){ if(AUTH.user) return AUTH.user; if(!sbOn() || !(await sbFresh())) return null; try { const r=await fetch(`${SB.url}/auth/v1/user`, {headers:sbHeaders()}); if(!r.ok) throw 0; return AUTH.user=await r.json(); } catch(e){ return null; } }
const sbLogin = () => { (window.nookGo||(u=>location.href=u))(`${SB.url}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(location.origin+location.pathname)}`); };
function sbLogout(){ if(AUTH.s) fetch(`${SB.url}/auth/v1/logout`, {method:'POST', headers:sbHeaders()}).catch(() => {}); AUTH.s=null; AUTH.user=null; renderUser(); render(); }
async function sbReq(path, opt={}){ await sbFresh(); const r=await fetch(`${SB.url}${path}`, {...opt, headers:sbHeaders(opt.headers||{}, opt.auth!==false)}); if(!r.ok){ const t=await r.text(); const e=new Error(sbErr(t, r.status)); e.status=r.status; throw e; } return r.status===204||r.status===201 ? null : r.json(); }
function sbErr(t, st){ if(/too many/.test(t)) return '잠시 뒤에 다시 올려 주세요'; if(/JWT|row-level/.test(t) || st===401) return '로그인이 끝났어요. 다시 로그인해 주세요'; if(/game_|42P01|PGRST20/.test(t) || st===404) return '랭킹을 준비하고 있어요'; return (t||String(st)).slice(0,140); }
const nickOf = u => (settings.nick||'').trim() || '누크 회원 '+(u&&u.id?u.id.slice(0,4):'');
async function submitRank(){
  const u=await sbUser(); if(!u) throw new Error('로그인이 필요해요');
  const t=today(), ws=weekStart(t), wk=journalDays(ws, addDays(ws,6)).size, mo=journalDays(t.slice(0,7)+'-01', t.slice(0,7)+'-31').size, sk=weekStreak();
  const rows=[['days', Math.min(wk,7)], ['month', Math.min(mo,31)], ['streak', Math.min(sk,520)]].filter(([,v]) => v>0).map(([k,v]) => ({game:'invest', board:boardKey(k), nickname:nickOf(u), score:v, detail:{}}));
  if(!rows.length) throw new Error('이번 주 기록이 아직 없어요');
  await sbReq('/rest/v1/game_scores', {method:'POST', headers:{'Content-Type':'application/json', Prefer:'return=minimal'}, body:JSON.stringify(rows)});
}
let rankT=null;
function autoRank(){ if(!settings.autoRank || !sbOn() || !AUTH.s) return; clearTimeout(rankT); rankT=setTimeout(() => submitRank().catch(() => {}), 1500); }
async function renderUser(){ const b=$('#userBtn'), u=await sbUser();
  const pic = u && u.user_metadata && (u.user_metadata.avatar_url || u.user_metadata.picture);
  b.innerHTML = pic ? `<img src="${esc(pic)}" alt="" referrerpolicy="no-referrer">` : ico('user');
  b.setAttribute('aria-label', u ? '내 계정' : '로그인'); b.dataset.tip = u ? '로그인했어요. 다른 방과 같은 누크 계정이에요.' : '구글로 로그인하면 기록 습관 랭킹과 AI 월 리뷰를 쓸 수 있어요.';
}
$('#userBtn').onclick = async () => { const u=await sbUser();
  openSheet(`<h2>${u?'내 계정':'로그인'}</h2><p class="sub">${u ? '구글 계정으로 로그인했어요. 다른 방과 같은 누크 계정이에요.' : '로그인하면 기록 습관 랭킹에 올리고, 구독자는 AI 월 리뷰를 쓸 수 있어요. 투자 기록은 로그인과 상관없이 이 기기에만 저장돼요.'}</p>
    <h3>닉네임 ${tip('랭킹에 보이는 이름이에요. 실명 대신 별명을 써 주세요.')}</h3><input type="text" id="nk" maxlength="20" value="${esc(settings.nick)}" placeholder="랭킹에 보일 이름">
    <div class="foot">${u?'<button class="btn danger" id="lo">로그아웃</button>':''}<button class="btn ghost" id="ux">닫기</button>${!u&&sbOn()?`<button class="btn primary" id="li">구글로 로그인</button>`:''}</div>`, s => {
    $('#nk',s).onchange = e => { settings.nick=e.target.value.trim(); saveSettings(); };
    $('#ux',s).onclick = closeSheet; $('#lo',s) && ($('#lo',s).onclick = () => { closeSheet(); sbLogout(); }); $('#li',s) && ($('#li',s).onclick = sbLogin);
  }); };

/* ---------- 다른 방·누크 OS 연결 ---------- */
function syncLink(){ if(!NL) return;
  if(!settings.share){ NL.putEvents('invest', []); return; }
  const t=today(), ws=weekStart(t), jd=journalDays(ws, addDays(ws,6)).size, g=S.goals[0], hits=S.alerts.filter(a => a.on && alertHit(a));
  const line = hits.length ? `${CUR[hits[0].cur].n} 알림 기준 도달` : g ? `${g.name} ${Math.round(Math.min(1, goalNow(g)/g.target)*100)}%` : jd ? `이번 주 일지 ${jd}일` : '오늘 투자 일지 쓰기';
  NL.publishToday('invest', {title:'투자방', line, href:'/places/invest/#today'});
}
function linkTodayCard(){ if(!NL) return ''; const t=NL.today(), others=Object.entries(t).filter(([k]) => k!=='invest'); if(!others.length) return '';
  return `<div class="card"><h2>다른 방 오늘 ${tip('같은 기기에서 쓰는 블레스 누크 방들이 남긴 오늘 소식이에요. 서버로 보내지 않아요.')}</h2><div class="list">${others.map(([k,c]) => `<a class="li" href="${esc(c.href||NL.ROOMS[k]?.href||'#')}" style="text-decoration:none;color:inherit"><div class="grow"><b>${esc((NL.ROOMS[k]||{}).n||c.title||k)}</b><small>${esc(c.line||'')}</small></div></a>`).join('')}</div></div>`; }
/* 내 방(nook.home.v1): 스튜디오에서 '투자' 구역을 칠하고 책상·모니터를 놓으면 구운 배경을 깔아요 */
const KIND_KO = {desk:'책상', monitor:'모니터', chair:'의자', gchair:'의자', tv:'TV', shelf:'선반', lamp:'조명', plant:'화분', bookwall:'책장'};
const studioHref = () => NH ? NH.studioHref('invest', CFG.studio) : (CFG.studio||'');
const applyBake = () => { NH && NH.applyBake('invest'); };
function renderDeco(){ const a=$('#decoBtn'); if(!a) return; const h=studioHref(); a.hidden=!h; if(h) a.href=h; }
function roomCard(){
  const z=NH ? NH.zone('invest') : null, deco=studioHref();
  const decoBtn = deco ? `<a class="btn sm" href="${esc(deco)}" target="_blank" rel="noopener" data-tip="스튜디오에서 내 방에 '투자' 구역을 칠하고 책상·모니터를 놓아요. 구운 방 모습이 이 앱 배경이 돼요.">${ico('cube')}꾸미기</a>` : '';
  if(!z) return `<div class="card pc-set"><h2>내 투자 데스크</h2><p class="small muted" style="margin:4px 0 12px">3D 스튜디오의 투자방 시안(듀얼 모니터 트레이딩 데스크)을 보거나, 마이룸에 '투자' 구역을 칠하면 그 모습이 이 앱 배경으로 깔려요.</p><div class="row">${decoBtn}</div></div>`;
  const names=[...new Set(NH.kinds('invest', true))].filter(k => KIND_KO[k]);
  return `<div class="card pc-set"><div class="spread"><h2>내 투자 데스크</h2>${decoBtn}</div><p class="small muted" style="margin:4px 0 8px">${esc(z.room.name||'마이룸')}의 투자 구역</p>${names.length?`<div class="chips">${names.map(k => `<span class="chip">${KIND_KO[k]}</span>`).join('')}</div>`:'<p class="small muted" style="margin:0">구역에 책상과 모니터를 놓아 보세요.</p>'}</div>`;
}
function bindRoomCard(){ }

/* ---------- 처음 안내 ---------- */
function openSetup(){
  let acc='', nick=settings.nick||'';
  openSheet(`<h2>투자방을 시작해요</h2>
    <p class="sub">내 투자를 기록하고 돌아보는 곳이에요. 먼저 꼭 알아 두세요.</p>
    <div class="list" style="margin-bottom:12px">
      <div class="li"><span class="tag acc">${ico('journal')}</span><div class="grow"><b>정보·기록 도구예요</b><small>특정 종목을 추천하거나 사고팔기를 권하지 않아요. 투자 판단과 책임은 본인에게 있어요.</small></div></div>
      <div class="li"><span class="tag acc">${ico('fx')}</span><div class="grow"><b>시세는 늦을 수 있어요</b><small>환율은 유럽중앙은행 기준(하루 늦을 수 있음), 주식 현재가는 직접 넣어요.</small></div></div>
      <div class="li"><span class="tag acc">${ico('eye')}</span><div class="grow"><b>기록은 이 기기에만</b><small>계좌 번호·비밀번호는 적지 마세요. 구독자는 누크 싱크로 내 기기끼리만 맞춰요.</small></div></div>
    </div>
    <label class="f"><span class="lt">첫 계좌 이름</span><input type="text" id="sa" maxlength="20" placeholder="예) 일반 계좌, ISA" value=""></label>
    <div class="foot"><button class="btn primary" id="sok">동의하고 시작하기</button></div>`, s => {
    $('#sok',s).onclick = () => { acc=$('#sa',s).value.trim(); if(acc && !S.accounts.length){ S.accounts.push({id:uid(), name:acc, kind:/isa/i.test(acc)?'ISA':/연금/.test(acc)?'연금저축':'일반', cash:0}); save('accounts'); }
      settings.ready=true; settings.agreedAt=today(); saveSettings(); closeSheet(); render(); toast('투자방을 열었어요'); };
  });
}

/* ---------- 시작 ---------- */
function start(){
  renderTheme(); renderTabs();
  const first=(location.hash||'').slice(1); go(TABS.some(t => t[0]===first) ? first : 'today');
  if(!settings.ready) openSetup();
  syncLink(); renderUser(); applyBake(); renderDeco(); loadFx();
  NH && NH.onChange(() => { applyBake(); renderDeco(); if(S.tab==='today') render(); });
  NL && NL.onChange(() => { if(S.tab==='today') render(); });
  addEventListener('storage', e => { if(e.key && e.key.indexOf('inv.')===0){ ['accounts','holdings','watch','trades','goals','alerts','reviews','snaps'].forEach(k => S[k]=LS.get(k, S[k])); render(); } });
  if('serviceWorker' in navigator && location.protocol==='https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
window.__inv = {S, settings, totals, holdingCalc, monthStats, importCSV, applyTrade};   // 점검용
start();
})();
