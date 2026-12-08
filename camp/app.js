/* 캠핑방: 다음 캠핑 일정·날씨, 방식·계절·바닥에 맞춘 짐 목록, 실제 판매 장비로 짜는 텐트 구성과 예산,
   사이트 크기 계산, 다녀온 기록·업적·월간 랭킹. 기록은 이 기기(localStorage 'camp.*')에만 있어요. */
(function(){
'use strict';
const D = window.CAMP_DATA, CFG = window.CAMP_CONFIG || {}, NL = window.NookLink;
const $ = (s, r=document) => r.querySelector(s), $$ = (s, r=document) => [...r.querySelectorAll(s)];
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36)+Math.random().toString(36).slice(2));
const LS = {get(k,d){try{const v=localStorage.getItem('camp.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}}, set(k,v){try{localStorage.setItem('camp.'+k,JSON.stringify(v))}catch(e){toast('기기 저장 공간이 모자라요')}}};
const pad = n => String(n).padStart(2,'0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const parseYmd = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate()+n); return ymd(d); };
const dayDiff = (a, b) => Math.round((parseYmd(b)-parseYmd(a))/864e5);
const WD = ['일','월','화','수','목','금','토'];
const fmtDay = s => { const d = parseYmd(s); return `${d.getMonth()+1}월 ${d.getDate()}일 (${WD[d.getDay()]})`; };
const fmtShort = s => { const d = parseYmd(s); return `${d.getMonth()+1}.${d.getDate()}`; };
const num = n => (Math.round(n)||0).toLocaleString('ko-KR');
const won = n => num(n)+'원';
const manwon = n => n>=10000 ? `${(Math.round(n/1000)/10).toLocaleString('ko-KR')}만 원` : won(n);
const seasonOf = s => { const m=+s.slice(5,7); return m>=3&&m<=5?'s':m>=6&&m<=8?'u':m>=9&&m<=11?'f':'w'; };
const SEASON_N = {s:'봄', u:'여름', f:'가을', w:'겨울'};
const STYLE_FLAG = {solo:'b', auto:'a', family:'f', car:'c'};

/* ---------- 아이콘 (선 그림) ---------- */
const P = {
  today:'<path d="M3 20 12 4l9 16z"/><path d="M12 20l-3-6h6z"/>',
  pack:'<path d="M7 8V6a5 5 0 0 1 10 0v2"/><rect x="4" y="8" width="16" height="13" rx="4"/><path d="M9 13h6M4 15h16"/>',
  gear:'<path d="M8 21V11M16 21V11M5 11h14l-2-5H7z"/><path d="M5 16h14"/>',
  record:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', x:'<path d="M6 6l12 12M18 6 6 18"/>',
  check:'<path d="m5 12 4.5 4.5L19 7"/>',
  pin:'<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  cal:'<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  rain:'<path d="M7 15a4 4 0 0 1-.6-8A5.5 5.5 0 0 1 17 8a3.5 3.5 0 0 1 .5 7z"/><path d="M9 18l-1 2M13 18l-1 2M17 18l-1 2"/>',
  wind:'<path d="M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7"/>',
  sunset:'<path d="M4 18h16M7 14a5 5 0 0 1 10 0M12 4v4M5.6 8.6l1.4 1.4M18.4 8.6 17 10M2 14h2M20 14h2"/>',
  bed:'<path d="M3 18V8M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.6"/>',
  star:'<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  cube:'<path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>',
  share:'<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="3"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  medal:'<circle cx="12" cy="15" r="6"/><path d="M8.5 3 12 9l3.5-6M12 12.5v5M10 14.5l2-2"/>',
  ruler:'<path d="M3 17 17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
  wallet:'<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M16 13h2M3 10h18M6 6l9-3 1 3"/>',
  ext:'<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  flame:'<path d="M12 21a6 6 0 0 0 6-6c0-4-3-6-4-10-2 2-3 4-3 6-1-1-1.5-2-1.5-3C7 10 6 12.5 6 15a6 6 0 0 0 6 6z"/>',
  warn:'<path d="M12 3 2 20h20z"/><path d="M12 10v5M12 17.5v.5"/>'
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
const settings = Object.assign({nick:'', style:'auto', people:2, own:{}, share:true, ready:false, budget:150}, LS.get('settings', {}));
const saveSettings = () => LS.set('settings', settings);
const S = {
  tab:'today', trips:LS.get('trips', []), badges:LS.get('badges', {}), packTrip:null, gearStyle:null, gearCat:'all', rankBoard:'month',
  fit:LS.get('fit', {tent:'', tarp:true, siteW:8, siteD:10}), wx:LS.get('wx', {}), cq:'', cres:null, cbusy:false, cf:{}, saved:LS.get('saved', {})
};
const saveTrips = () => { LS.set('trips', S.trips); syncLink(); };

/* ---------- 일정 ---------- */
const endOf = t => addDays(t.start, t.nights);
const tripState = t => { const d=today(); if(t.done) return 'done'; if(endOf(t) < d) return 'review'; if(t.start <= d) return 'now'; return 'next'; };
const upcoming = () => S.trips.filter(t => ['now','next'].includes(tripState(t))).sort((a,b) => a.start.localeCompare(b.start));
const needReview = () => S.trips.filter(t => tripState(t)==='review').sort((a,b) => a.start.localeCompare(b.start));
const doneTrips = () => S.trips.filter(t => t.done).sort((a,b) => b.start.localeCompare(a.start));
const nightsIn = pre => doneTrips().filter(t => t.start.startsWith(pre)).reduce((a,t) => a+t.nights, 0);
const totalNights = () => doneTrips().reduce((a,t) => a+t.nights, 0);
const dday = t => { const n=dayDiff(today(), t.start); return n>0 ? `D-${n}` : tripState(t)==='now' ? '캠핑 중' : 'D-day'; };
const styleOf = t => D.STYLES[t.style] || D.STYLES[settings.style] || D.STYLES.auto;

/* ---------- 가진 장비: 직접 표시한 것 + 누크 OS 스튜디오 캠핑 구역에 놓은 것 ---------- */
const NH = window.NookHome || null;
const zoneCats = () => new Set((NH ? NH.kinds('camp') : []).map(k => D.ZONE_KIND[k]).filter(Boolean));
const ownedIds = () => Object.keys(settings.own).filter(k => settings.own[k] && D.GEAR[k]);
const ownedCats = () => { const s=zoneCats(); ownedIds().forEach(k => s.add(D.GEAR[k].cat)); return s; };
const fillerFor = pid => { const cat=Object.keys(D.GEAR_FILLS).find(c => D.GEAR_FILLS[c].includes(pid)); if(!cat) return null;
  const mine=ownedIds().find(k => D.GEAR[k].cat===cat); if(mine) return D.GEAR[mine].n; if(zoneCats().has(cat)) return '스튜디오 캠핑 구역에 놓은 '+D.GEAR_CATS[cat]; return null; };

/* ---------- 짐 목록: 방식·계절·바닥·날씨로 골라요 ---------- */
function packList(t){
  const f=STYLE_FLAG[t.style]||'a', se=seasonOf(t.start), g=t.ground||styleOf(t).ground, w=wxFor(t), cold=w && w.min!=null && w.min<=5, wet=w && w.rain>=60;
  return D.PACK.filter(([id,,,st,sea,,gr]) => st.includes(f) && (!sea || sea.includes(se) || (cold && ['emat','hotpack','light','co'].includes(id))) && (!gr || gr===g) && !((g==='deck'||g==='sand') && (id==='peg'||id==='pegb')))
    .map(([id,n,cat,,,ess]) => ({id, n, cat, ess: !!ess || (wet && (id==='rain'||id==='tarp')) || (cold && (id==='emat'||id==='co'))}))
    .concat((t.extra||[]).map(x => ({id:x.id, n:x.n, cat:'mine', ess:false, extra:true})));
}
const packStat = t => { const L=packList(t), c=t.checks||{}; return {n:L.length, done:L.filter(x => c[x.id]).length, ess:L.filter(x => x.ess).length, essDone:L.filter(x => x.ess && c[x.id]).length}; };

/* ---------- 날씨 (Open-Meteo, 키 없음): 출발 16일 안에만 ---------- */
const wxPending = {};
function wxFor(t){
  if(t.lat==null || t.lon==null) return null; const left=dayDiff(today(), t.start); if(left>15 || endOf(t)<today()) return null;
  const key=`${t.lat.toFixed(2)},${t.lon.toFixed(2)}`, c=S.wx[key];
  if(!c || Date.now()-c.at>3*3600e3){ fetchWx(key, t.lat, t.lon); if(!c) return null; }
  const days=[]; for(let i=0;i<=t.nights;i++){ const d=addDays(t.start,i), k=c.d.time.indexOf(d); if(k>=0) days.push({d, max:c.d.temperature_2m_max[k], min:c.d.temperature_2m_min[k], rain:c.d.precipitation_probability_max[k], wind:c.d.wind_speed_10m_max[k], gust:(c.d.wind_gusts_10m_max||[])[k], rise:(c.d.sunrise[k]||'').slice(11,16), set:(c.d.sunset[k]||'').slice(11,16)}); }
  if(!days.length) return null;
  return {days, min:Math.min(...days.map(x => x.min)), max:Math.max(...days.map(x => x.max)), rain:Math.max(...days.map(x => x.rain||0)), wind:Math.max(...days.map(x => x.wind||0)), gust:Math.max(...days.map(x => x.gust||0)), set:days[0].set};
}
async function fetchWx(key, lat, lon){
  if(wxPending[key]) return; wxPending[key]=1;
  try { const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,sunrise,sunset&wind_speed_unit=ms&timezone=Asia%2FSeoul&forecast_days=16`);
    if(!r.ok) throw 0; const j=await r.json(); S.wx[key]={at:Date.now(), d:j.daily};
    Object.keys(S.wx).forEach(k => { if(Date.now()-S.wx[k].at>2*864e5) delete S.wx[k]; }); LS.set('wx', S.wx); render(); }
  catch(e){} finally { delete wxPending[key]; }
}
function advice(w, t){
  const L=[];
  if(w.min<=-5) L.push(['bed', `밤 최저 ${w.min}도로 많이 추워요. 침낭은 하한 온도 -10도급, 바닥은 매트 두 겹과 전기 매트가 좋아요.`]);
  else if(w.min<=0) L.push(['bed', `밤 최저 ${w.min}도로 영하예요. 침낭은 쾌적 온도 0도 이하, 바닥 단열 매트와 전기 매트를 챙기세요.`]);
  else if(w.min<=8) L.push(['bed', `밤 최저 ${w.min}도로 쌀쌀해요. 3계절 침낭에 경량 패딩을 입고 자면 편해요.`]);
  else if(w.min<=15) L.push(['bed', `밤 최저 ${w.min}도예요. 3계절 침낭이면 충분해요.`]);
  else L.push(['bed', `밤 최저 ${w.min}도로 따뜻해요. 얇은 침낭이나 담요로 충분하고 방충망을 잘 닫아 두세요.`]);
  if(w.min<=5) L.push(['warn', '텐트 안에서 난로·전기 장비를 쓰면 환기창을 열고 일산화탄소 경보기를 켜 두세요.']);
  if(w.rain>=60) L.push(['rain', `비 올 확률이 최대 ${w.rain}%예요. 타프를 먼저 치고, 그라운드시트는 텐트 바닥보다 작게 접어 물이 고이지 않게 하세요.`]);
  else if(w.rain>=30) L.push(['rain', `비 올 확률이 최대 ${w.rain}%예요. 방수 재킷과 여분 타월을 챙기세요.`]);
  const gust=Math.max(w.wind, w.gust||0);
  if(gust>=14) L.push(['wind', `돌풍이 최대 초속 ${Math.round(gust)}m예요. 타프는 치지 않는 게 안전하고 화로는 쓰지 마세요.`]);
  else if(gust>=9) L.push(['wind', `바람이 초속 ${Math.round(gust)}m까지 불어요. 스트링을 모두 걸고 타프는 낮게 치세요.`]);
  if(w.set) L.push(['sunset', `첫날 해 지는 시각은 ${w.set}이에요. 해 지기 두 시간 전까지 도착하면 밝을 때 다 칠 수 있어요.`]);
  return L;
}

/* ---------- 탭 ---------- */
const TABS = [['today','오늘','today'],['place','캠핑장','pin'],['pack','짐','pack'],['gear','장비','gear'],['record','기록','record']];
function renderTabs(){
  $('#tabsTop').innerHTML = TABS.map(([k,n]) => `<button data-go="${k}" class="${S.tab===k?'on':''}">${n}</button>`).join('');
  $('#tabsBottom').innerHTML = TABS.map(([k,n,i]) => `<button data-go="${k}" class="${S.tab===k?'on':''}">${ico(i)}<span>${n}</span></button>`).join('');
}
function go(tab){ if(!TABS.some(t=>t[0]===tab)) tab='today'; S.tab=tab;
  $$('.view').forEach(v => v.classList.toggle('on', v.id==='v-'+tab)); renderTabs(); render(tab);
  if(location.hash!=='#'+tab) history.replaceState(null, '', '#'+tab); scrollTo({top:0}); }
document.addEventListener('click', e => { const g=e.target.closest('[data-go]'); if(g){ e.preventDefault(); if(g.dataset.trip) S.packTrip=g.dataset.trip; go(g.dataset.go); } });
function render(tab=S.tab){ ({today:renderToday, place:renderPlace, pack:renderPack, gear:renderGear, record:renderRecord})[tab](); }
function renderTheme(){ const d=document.documentElement.dataset.theme==='dark'; $('#themeBtn').innerHTML = ico(d?'sun':'moon'); }
$('#themeBtn').onclick = () => { const d=document.documentElement.dataset.theme==='dark'?'light':'dark'; document.documentElement.dataset.theme=d; try{localStorage.setItem('nook-theme', d)}catch(e){} renderTheme(); };
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => { try{ if(localStorage.getItem('nook-theme')) return; }catch(_){} document.documentElement.dataset.theme=e.matches?'dark':'light'; renderTheme(); });

/* ---------- 3D 스튜디오(누크 OS) 주소: 텐트 구성 시안을 바로 열어요 ---------- */
const studioUrl = concept => { const base=(CFG.studio||'').split('#')[0]+(concept?'#'+concept:'');
  return NH ? NH.studioHref('camp', base) : (CFG.studio||''); };

/* ---------- 오늘 ---------- */
function greet(){ const h=new Date().getHours(); return h<11?'좋은 아침이에요':h<17?'다음 캠핑, 같이 준비해요':'오늘 밤도 별 보기 좋은 날이에요'; }
function tripCard(t){
  const st=styleOf(t), w=wxFor(t), ps=packStat(t), pct=ps.n?Math.round(ps.done/ps.n*100):0;
  const others=NL ? NL.events().filter(e => e.room!=='camp' && (e.start||'').slice(0,10)>=t.start && (e.start||'').slice(0,10)<=endOf(t)) : [];
  const wxHtml = w ? `<div class="wxdays">${w.days.map(d => `<div class="wxd"><small>${fmtShort(d.d)} ${WD[parseYmd(d.d).getDay()]}</small><b>${Math.round(d.max)}°<em>/${Math.round(d.min)}°</em></b><span>${ico('rain')}${d.rain==null?'-':d.rain+'%'}</span><span>${ico('wind')}${Math.round(Math.max(d.wind||0, d.gust||0))}m/s</span></div>`).join('')}</div>
      <div class="advice">${advice(w, t).map(([i,s]) => `<p>${ico(i)}<span>${esc(s)}</span></p>`).join('')}</div>`
    : t.lat==null ? `<p class="small muted">장소를 검색해서 고르면 출발 16일 전부터 그곳 날씨와 잠자리 조언을 보여 줘요.</p>`
    : dayDiff(today(), t.start)>15 ? `<p class="small muted">출발 16일 전부터 ${esc(t.place)} 날씨와 잠자리 조언을 보여 줘요.</p>` : `<p class="small muted">날씨를 불러오는 중이에요.</p>`;
  return `<div class="card trip"><div class="spread"><div><h2>${ico('pin')}${esc(t.place)} <span class="tag acc">${dday(t)}</span></h2>
      <p class="sub">${fmtDay(t.start)}부터 ${t.nights}박 · ${esc(st.n)} · ${t.people}명 · ${esc((D.GROUNDS[t.ground]||{}).n||'')}</p></div>
      <button class="btn sm ghost" data-edit="${t.id}">고치기</button></div>
    ${wxHtml}
    <div class="packbar"><div class="spread"><b class="small">짐 ${ps.done}/${ps.n} ${ps.essDone<ps.ess?`<span class="tag warn">꼭 챙길 것 ${ps.ess-ps.essDone}개 남음</span>`:'<span class="tag ok">꼭 챙길 것 다 챙겼어요</span>'}</b><button class="btn sm primary" data-go="pack" data-trip="${t.id}">짐 챙기기</button></div><div class="progress"><i style="width:${pct}%"></i></div></div>
    ${others.length?`<p class="small muted mt8">이 기간 다른 방 일정: ${others.slice(0,3).map(e => esc(e.title)).join(', ')}</p>`:''}
    ${tripState(t)==='now'?`<div class="row mt8"><button class="btn" data-finish="${t.id}">${ico('check')}다녀왔어요</button></div>`:''}</div>`;
}
function conceptCard(k, big){
  const st=D.STYLES[k], sum=st.gear.reduce((a,g) => a+((D.GEAR[g]||{}).p||0), 0);
  return `<div class="concept ${big?'big':''}"><a class="cimg" href="${esc(studioUrl(st.studio))}" target="_blank" rel="noopener" aria-label="${esc(st.n)} 3D로 보기"><img src="${esc(st.img)}" alt="${esc(st.n)} 텐트 구성 3D 장면" loading="lazy"><span class="glass">${ico('cube')}3D로 꾸미기</span></a>
    <div class="cbody"><b>${esc(st.n)}</b><small>${esc(st.s)} · 실제 상품 ${st.gear.length}개 ${manwon(sum)}</small></div></div>`;
}
function renderToday(){
  const v=$('#v-today'), up=upcoming(), rv=needReview(), y=today().slice(0,4), m=today().slice(0,7);
  const latest=Object.entries(S.badges).sort((a,b) => b[1].localeCompare(a[1])).slice(0,3);
  v.innerHTML = `<div class="hello"><h1>${greet()}</h1><p>일정을 잡으면 날씨, 잠자리, 짐 목록을 그곳과 계절에 맞춰 챙겨 줘요.</p></div>
  <div class="stats"><div class="stat"><small>올해</small><b>${nightsIn(y)}<em>박</em></b></div><div class="stat"><small>이번 달</small><b>${nightsIn(m)}<em>박</em></b></div><div class="stat"><small>다녀온 곳</small><b>${new Set(doneTrips().map(t => t.place)).size}<em>곳</em></b></div><div class="stat"><small>업적</small><b>${Object.keys(S.badges).length}<em>/ ${D.BADGES.length}</em></b></div></div>
  <div class="grid2"><div>
    ${rv.map(t => `<div class="card resume"><div class="spread"><div><h2>${ico('star')}${esc(t.place)} 어땠어요?</h2><p class="sub">${fmtDay(t.start)}부터 ${t.nights}박. 다녀온 기록을 남기면 박수와 업적에 들어가요.</p></div><div class="row"><button class="btn ghost sm" data-del="${t.id}">못 갔어요</button><button class="btn primary" data-finish="${t.id}">다녀왔어요</button></div></div></div>`).join('')}
    ${up.length ? up.slice(0,2).map(tripCard).join('') : `<div class="card"><h2>${ico('cal')}다음 캠핑</h2><div class="empty"><b>잡힌 캠핑이 없어요</b>장소와 날짜를 넣으면 날씨와 짐 목록을 맞춰 드려요.</div><div class="row" style="justify-content:center"><button class="btn ghost" data-go="place">${ico('pin')}캠핑장 찾기</button></div></div>`}
    <div class="row mb14"><button class="btn primary" id="newTrip">${ico('plus')}캠핑 일정 잡기</button>${up.length>2?`<span class="small muted">일정 ${up.length-2}개 더 있어요. 짐 탭에서 볼 수 있어요.</span>`:''}</div>
  </div><div>
    <div class="card"><div class="spread"><h2>${ico('cube')}내 텐트 구성 ${tip('누크 OS 3D 스튜디오에서 실제 판매 장비로 꾸민 텐트 구성이에요. 그림을 누르면 이 구성을 바로 열어요.')}</h2><button class="btn sm ghost" data-go="gear">다른 구성</button></div>
      ${conceptCard(settings.style, true)}</div>
    ${campZoneCard()}
    <div class="card"><div class="spread"><h2>${ico('medal')}업적</h2><button class="btn sm ghost" data-go="record">모두 보기</button></div>
      ${latest.length?`<div class="list">${latest.map(([k,d]) => { const b=D.BADGES.find(x => x[0]===k)||[k,k,'']; return `<div class="li"><span class="badge on">${ico('medal')}</span><div class="grow"><b>${esc(b[1])}</b><small>${esc(b[2])}</small></div><small class="muted">${esc(d.slice(5).replace('-','.'))}</small></div>`; }).join('')}</div>`:'<div class="empty"><b>아직 업적이 없어요</b>첫 캠핑을 다녀와서 기록을 남겨 보세요.</div>'}</div>
    ${linkTodayCard()}
  </div></div>`;
  $('#newTrip', v).onclick = () => tripSheet();
}
document.addEventListener('click', e => {
  const ed=e.target.closest('[data-edit]'); if(ed){ tripSheet(S.trips.find(t => t.id===ed.dataset.edit)); return; }
  const fi=e.target.closest('[data-finish]'); if(fi){ finishSheet(S.trips.find(t => t.id===fi.dataset.finish)); return; }
  const de=e.target.closest('[data-del]'); if(de){ if(!de.dataset.sure){ de.dataset.sure='1'; de.textContent='한 번 더 누르면 지워요'; return; } S.trips=S.trips.filter(t => t.id!==de.dataset.del); saveTrips(); closeSheet(); render(); toast('일정을 지웠어요'); }
});

function campZoneCard(){
  const z=NH ? NH.zone('camp') : null, zc=zoneCats();
  if(!z) return `<div class="card"><h2>${ico('cube')}캠핑 구역 ${tip('누크 OS 스튜디오의 내 집에 캠핑 구역을 칠하면, 거기 놓은 텐트·체어·랜턴 같은 장비를 가진 것으로 쳐서 짐 목록에 표시해요.')}</h2><p class="sub">베란다나 창고 한쪽을 캠핑 장비 자리로 칠해 두면 가진 장비가 짐 목록에 바로 표시돼요.</p>
    <div class="row"><a class="btn" href="${esc(studioUrl(D.STYLES[settings.style].studio))}" target="_blank" rel="noopener">${ico('cube')}꾸미기</a></div></div>`;
  const cats=Object.keys(D.GEAR_CATS);
  return `<div class="card"><div class="spread"><h2>${ico('cube')}캠핑 구역 ${tip('누크 OS 스튜디오에서 칠한 구역이에요. 실제 방(마이룸)은 있음 표시하거나 도착·설치한 장비만 가진 것으로 쳐요.')}</h2><span class="tag">${esc(z.room.name||'내 방')}${z.room.kind==='virtual'?' · 드림룸':''}</span></div>
    <div class="chips">${cats.map(c => `<span class="chip ${zc.has(c)?'on':''}">${esc(D.GEAR_CATS[c])}</span>`).join('')}</div>
    <p class="small muted mt8">${zc.size ? `구역에 놓인 ${zc.size}가지는 짐 목록에 가진 장비로 표시돼요.` : '구역에 아직 캠핑 장비가 없어요.'}</p>
    <div class="row mt8"><a class="btn" href="${esc(studioUrl())}" target="_blank" rel="noopener">${ico('cube')}꾸미기</a></div></div>`;
}

/* ---------- 캠핑장 찾기: 한국관광공사 고캠핑 공공데이터(누크 OS 서버가 대신 불러요). 예약은 공식 페이지에서 ---------- */
const API = (() => { const b=(CFG.api||'https://os.blessbannatt.com').replace(/\/+$/, ''); return location.origin===b || (location.pathname.indexOf('/places/')===0 && location.hostname!=='show0963-sudo.github.io') ? '' : b; })();
const CF = [['pet','반려동물'],['auto','오토캠핑'],['carav','카라반'],['glamp','글램핑'],['elec','전기'],['hot','온수'],['wood','장작 판매'],['deck','데크'],['grass','잔디'],['gravel','파쇄석']];
const cfTest = {pet:x => /가능/.test(x.pet) && !/불가/.test(x.pet), auto:x => x.sites.auto>0 || /자동차/.test(x.type), carav:x => x.sites.carav>0 || /카라반/.test(x.type) || x.caravan==='Y', glamp:x => x.sites.glamp>0 || /글램핑/.test(x.type),
  elec:x => /전기/.test(x.sbrs), hot:x => /온수/.test(x.sbrs), wood:x => /장작/.test(x.sbrs), deck:x => x.bottom.some(b => b.g==='deck'), grass:x => x.bottom.some(b => b.g==='grass'), gravel:x => x.bottom.some(b => b.g==='gravel')};
const kmTo = (x, lat, lon) => { if(!x.lat || !lat) return null; const R=6371, r=Math.PI/180, a=Math.sin((x.lat-lat)*r/2)**2+Math.cos(lat*r)*Math.cos(x.lat*r)*Math.sin((x.lon-lon)*r/2)**2; return 2*R*Math.asin(Math.sqrt(a)); };
async function campFetch(params){
  S.cbusy=true; renderPlace();
  try { const r=await fetch(`${API}/api/camp/sites?${new URLSearchParams(params)}`); const j=await r.json(); S.cres = j.ready===false ? {off:true} : j.error ? {err:j.error} : {items:j.items||[], total:j.total||0, near:params.lat?{lat:+params.lat, lon:+params.lon}:null}; }
  catch(e){ S.cres={err:'net'}; }
  S.cbusy=false; renderPlace();
}
function siteCard(x){
  const near=S.cres&&S.cres.near, km=near?kmTo(x, near.lat, near.lon):null, tags=CF.filter(([k]) => cfTest[k](x)).map(([,n]) => n).slice(0,5);
  return `<button class="site-card" data-site="${esc(x.id)}">${x.img?`<img src="${esc(x.img)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:`<span class="noimg">${ico('today')}</span>`}
    <span class="sc-body"><b>${esc(x.name)}${S.saved[x.id]?' '+ico('star','class="i fav"'):''}</b><small>${esc([x.do, x.si].filter(Boolean).join(' '))}${km!=null?` · ${km<10?km.toFixed(1):Math.round(km)}km`:''}${x.type?' · '+esc(x.type):''}</small>
    ${x.line?`<small class="ln">${esc(x.line)}</small>`:''}<span class="chips">${tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</span></span></button>`;
}
function renderPlace(){
  const v=$('#v-place'), R=S.cres, act=Object.keys(S.cf).filter(k => S.cf[k]);
  const items=R&&R.items ? R.items.filter(x => act.every(k => cfTest[k](x))).sort((a,b) => R.near ? (kmTo(a,R.near.lat,R.near.lon)||1e9)-(kmTo(b,R.near.lat,R.near.lon)||1e9) : 0) : [];
  const savedL=Object.values(S.saved);
  v.innerHTML = `<div class="hello"><h1>캠핑장</h1><p>전국 캠핑장 공공데이터에서 지역·시설·반려동물·바닥을 보고 고르세요. 예약은 각 캠핑장 공식 예약 페이지에서 해요.</p></div>
  <div class="card"><div class="row nowrap"><input type="search" id="cq" maxlength="30" value="${esc(S.cq)}" placeholder="지역이나 캠핑장 이름 (예: 가평, 태안, 홍천)"><button class="btn primary" id="cgo">찾기</button></div>
    <div class="row mt8"><button class="btn sm ghost" id="cnear">${ico('pin')}내 주변 20km</button>${upcoming()[0]&&upcoming()[0].lat!=null?`<button class="btn sm ghost" id="ctrip">${esc(upcoming()[0].place)} 주변</button>`:''}</div>
    <div class="chips mt8">${CF.map(([k,n]) => `<button class="chip ${S.cf[k]?'on':''}" data-cf="${k}">${esc(n)}</button>`).join('')}</div></div>
  ${S.cbusy?'<div class="card"><div class="empty">찾는 중이에요</div></div>'
   : !R ? (savedL.length?`<div class="card"><h2>${ico('star')}찜한 캠핑장</h2><div class="sites">${savedL.map(siteCard).join('')}</div></div>`:`<div class="card"><div class="empty"><b>어디로 갈까요</b>지역 이름으로 찾거나 내 주변 캠핑장을 불러와 보세요.</div></div>`)
   : R.off ? `<div class="card"><div class="empty"><b>캠핑장 정보를 연결하고 있어요</b>공공데이터 연결이 끝나면 여기서 바로 찾을 수 있어요.</div></div>`
   : R.err ? `<div class="card"><div class="empty"><b>${R.err==='net'?'불러오지 못했어요':'캠핑장 정보를 잠시 불러올 수 없어요'}</b>${R.err==='net'?'인터넷 연결을 확인하고 다시 찾아 주세요.':'잠시 뒤에 다시 찾아 주세요.'}</div></div>`
   : `<div class="card"><div class="spread"><h2>${items.length}곳 ${act.length?`<small class="muted">(${R.items.length}곳 중 조건에 맞는 곳)</small>`:''}</h2><small class="muted">출처: 한국관광공사 고캠핑</small></div>
      ${items.length?`<div class="sites">${items.map(siteCard).join('')}</div>`:'<div class="empty"><b>조건에 맞는 캠핑장이 없어요</b>조건을 하나씩 풀어 보세요.</div>'}</div>`}`;
  const q=$('#cq', v), go=() => { S.cq=q.value.trim(); if(S.cq.length<2){ toast('두 글자 이상 써 주세요'); return; } campFetch({q:S.cq, rows:50}); };
  $('#cgo', v).onclick = go; q.onkeydown = e => { if(e.key==='Enter') go(); };
  $('#cnear', v).onclick = () => { if(!navigator.geolocation){ toast('이 기기에서는 위치를 쓸 수 없어요'); return; }
    navigator.geolocation.getCurrentPosition(p => campFetch({lat:p.coords.latitude.toFixed(3), lon:p.coords.longitude.toFixed(3), rows:50}), () => toast('위치 권한을 허용하면 주변 캠핑장을 찾아요'), {timeout:10000, maximumAge:600000}); };
  const ct=$('#ctrip', v); ct && (ct.onclick = () => { const t=upcoming()[0]; campFetch({lat:t.lat.toFixed(3), lon:t.lon.toFixed(3), rows:50}); });
  $$('[data-cf]', v).forEach(b => b.onclick = () => { S.cf[b.dataset.cf]=!S.cf[b.dataset.cf]; renderPlace(); });
}
const findSite = id => (S.cres&&S.cres.items||[]).find(x => x.id===id) || S.saved[id];
document.addEventListener('click', e => { const b=e.target.closest('[data-site]'); if(b) siteSheet(findSite(b.dataset.site)); });
function siteSheet(x){ if(!x) return;
  const g=(x.bottom[0]||{}).g, ground=g==='dirt'?'grass':g, sitesTxt=[['일반',x.sites.gnrl],['오토',x.sites.auto],['글램핑',x.sites.glamp],['카라반',x.sites.carav]].filter(([,n]) => n).map(([l,n]) => `${l} ${n}`).join(' · ');
  const row = (k, v) => v ? `<div class="li"><div class="grow"><small>${k}</small><b class="wrap">${v}</b></div></div>` : '';
  const kakao=x.lat?`https://map.kakao.com/link/map/${encodeURIComponent(x.name)},${x.lat},${x.lon}`:`https://map.kakao.com/?q=${encodeURIComponent(x.name)}`, naver=`https://map.naver.com/p/search/${encodeURIComponent(x.name)}`;
  const resv=/^https?:/.test(x.resv)?x.resv:'', home=/^https?:/.test(x.home)?x.home:'';
  openSheet(`${x.img?`<img class="photo-big" src="${esc(x.img)}" alt="" referrerpolicy="no-referrer">`:''}<div id="sImgs" class="thumbs"></div>
    <h2>${esc(x.name)}</h2><p class="sub">${esc(x.addr || [x.do,x.si].join(' '))}${x.type?' · '+esc(x.type):''}</p>
    ${x.line?`<p class="small">${esc(x.line)}</p>`:''}
    <div class="list">${row('사이트', esc(sitesTxt))}${row('바닥', esc(x.bottom.map(b => `${b.l} ${b.n}`).join(' · ')))}${row('반려동물', esc(x.pet))}${row('부대시설', esc(x.sbrs.split(',').join(' · ')))}
      ${row('화장실·샤워·개수대', (x.toilet||x.shower||x.sink)?esc(`${x.toilet}·${x.shower}·${x.sink}`):'')}${row('화로', esc(x.brazier))}${row('운영', esc([x.oper,x.days].filter(Boolean).join(' / ')))}${row('장비 대여', esc(x.lend))}${row('예약 방법', esc(x.resvCl))}${row('전화', x.tel?`<a href="tel:${esc(x.tel.replace(/[^\d+]/g,''))}">${esc(x.tel)}</a>`:'')}</div>
    ${x.intro?`<details class="mt8"><summary class="small">소개 더 보기</summary><p class="small">${esc(x.intro)}</p></details>`:''}
    <p class="small muted mt8">출처: 한국관광공사 고캠핑${x.mod?` (${esc(x.mod)} 수정)`:''}. 요금·예약 가능 여부는 공식 페이지에서 확인하세요.</p>
    <div class="foot"><button class="btn ghost" id="sFav">${ico('star')}${S.saved[x.id]?'찜 풀기':'찜'}</button><a class="btn ghost" href="${esc(kakao)}" target="_blank" rel="noopener">카카오맵</a><a class="btn ghost" href="${esc(naver)}" target="_blank" rel="noopener">네이버 지도</a>
      ${resv||home?`<a class="btn" href="${esc(resv||home)}" target="_blank" rel="noopener">${ico('ext')}${resv?'공식 예약':'홈페이지'}</a>`:''}<button class="btn primary" id="sTrip">${ico('cal')}이곳으로 일정 잡기</button></div>`, s => {
    $('#sFav', s).onclick = () => { if(S.saved[x.id]) delete S.saved[x.id]; else S.saved[x.id]=x; LS.set('saved', S.saved); closeSheet(); render(); toast(S.saved[x.id]?'찜했어요':'찜을 풀었어요'); };
    $('#sTrip', s).onclick = () => { closeSheet(); tripSheet(null, {place:x.name, region:[x.do,x.si].filter(Boolean).join(' '), lat:x.lat, lon:x.lon, siteId:x.id, ground:D.GROUNDS[ground]?ground:undefined}); };
    fetch(`${API}/api/camp/images?id=${encodeURIComponent(x.id)}`).then(r => r.json()).then(j => { const box=$('#sImgs', s); if(!box || !j.images || !j.images.length) return;
      box.innerHTML=j.images.slice(0,8).map(u => `<img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer">`).join('');
      $$('img', box).forEach(im => im.onclick = () => { const big=$('.photo-big', s); if(big) big.src=im.src; }); }).catch(() => {});
  });
}

/* ---------- 일정 만들기·고치기 ---------- */
function tripSheet(t0, pre){
  const t=Object.assign({id:uid(), place:'', region:'', lat:null, lon:null, start:addDays(today(), 7), nights:1, style:settings.style, ground:D.STYLES[settings.style].ground, people:settings.people||D.STYLES[settings.style].people, checks:{}, extra:[]}, pre||{}, t0||{}); Object.keys(t).forEach(k => t[k]===undefined && delete t[k]); if(!t.ground) t.ground=D.STYLES[t.style].ground;
  openSheet(`<h2>${t0?'캠핑 일정 고치기':'캠핑 일정 잡기'}</h2><p class="sub">장소를 검색해서 고르면 그곳 날씨를 붙여요. 목록에 없으면 이름만 써도 돼요.</p>
    <h3>장소</h3><div class="row nowrap"><input type="text" id="tPlace" maxlength="40" value="${esc(t.place)}" placeholder="예: 가평, 태안, 캠핑장 이름"><button class="btn" id="tFind">찾기</button></div>
    <div id="tHits" class="hits"></div><p class="small muted" id="tPicked">${t.lat!=null?`${esc(t.region||t.place)} 날씨를 붙였어요`:''}</p>
    <div class="fgrid2"><div><h3>출발</h3><input type="date" id="tStart" value="${t.start}"></div><div><h3>몇 박</h3><select id="tNights">${[1,2,3,4,5,6,7].map(n => `<option value="${n}" ${t.nights===n?'selected':''}>${n}박 ${n+1}일</option>`).join('')}</select></div></div>
    <h3>방식</h3><div class="seg" id="tStyle">${Object.entries(D.STYLES).map(([k,s]) => `<button data-k="${k}" class="${t.style===k?'on':''}">${esc(s.n)}</button>`).join('')}</div>
    <div class="fgrid2"><div><h3>사이트 바닥 ${tip('바닥에 따라 챙길 팩이 달라요. 캠핑장 안내에서 데크·파쇄석·잔디·모래 중 무엇인지 확인해 보세요.')}</h3><select id="tGround">${Object.entries(D.GROUNDS).map(([k,g]) => `<option value="${k}" ${t.ground===k?'selected':''}>${esc(g.n)}</option>`).join('')}</select></div>
      <div><h3>인원</h3><select id="tPeople">${[1,2,3,4,5,6].map(n => `<option ${t.people===n?'selected':''}>${n}</option>`).join('')}</select></div></div>
    <p class="small muted" id="tPeg">${esc(D.GROUNDS[t.ground].peg)}</p>
    <div class="foot">${t0?`<button class="btn danger" data-del="${t.id}">지우기</button>`:''}<button class="btn ghost" id="tX">닫기</button><button class="btn primary" id="tOk">저장</button></div>`, s => {
    const find = async () => { const q=$('#tPlace',s).value.trim(); if(q.length<2) return; const box=$('#tHits',s); box.innerHTML='<small class="muted">찾는 중이에요</small>';
      try { const r=await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=ko&format=json`); const j=await r.json(); const L=(j.results||[]).filter(x => x.country_code==='KR').concat((j.results||[]).filter(x => x.country_code!=='KR')).slice(0,6);
        box.innerHTML = L.length ? L.map((x,i) => `<button class="chip" data-i="${i}">${esc(x.name)} <small>${esc([x.admin1,x.admin2].filter(Boolean).join(' ')||x.country||'')}</small></button>`).join('') : '<small class="muted">찾지 못했어요. 시·군 이름으로 다시 찾아보거나 그대로 저장해도 돼요.</small>';
        $$('[data-i]', box).forEach(b => b.onclick = () => { const x=L[+b.dataset.i]; t.lat=+x.latitude; t.lon=+x.longitude; t.region=[x.admin1,x.admin2,x.name].filter(Boolean).join(' '); if(!$('#tPlace',s).value.trim()) $('#tPlace',s).value=x.name; box.innerHTML=''; $('#tPicked',s).textContent=`${t.region} 날씨를 붙였어요`; });
      } catch(e){ box.innerHTML='<small class="muted">지금은 찾을 수 없어요. 인터넷 연결을 확인해 주세요.</small>'; } };
    $('#tFind',s).onclick = find; $('#tPlace',s).onkeydown = e => { if(e.key==='Enter'){ e.preventDefault(); find(); } };
    $('#tPlace',s).oninput = () => { if(t.lat!=null){ t.lat=t.lon=null; t.region=''; $('#tPicked',s).textContent='이름을 바꿨어요. 날씨를 붙이려면 다시 찾아 골라 주세요.'; } };
    $$('#tStyle button', s).forEach(b => b.onclick = () => { t.style=b.dataset.k; $$('#tStyle button', s).forEach(x => x.classList.toggle('on', x===b)); const st=D.STYLES[t.style]; $('#tGround',s).value=st.ground; $('#tPeople',s).value=st.people; $('#tPeg',s).textContent=D.GROUNDS[st.ground].peg; });
    $('#tGround',s).onchange = e => $('#tPeg',s).textContent=D.GROUNDS[e.target.value].peg;
    $('#tX',s).onclick = closeSheet;
    $('#tOk',s).onclick = () => { t.place=$('#tPlace',s).value.trim(); if(!t.place){ toast('장소 이름을 써 주세요'); return; }
      t.start=$('#tStart',s).value||t.start; t.nights=+$('#tNights',s).value; t.ground=$('#tGround',s).value; t.people=+$('#tPeople',s).value;
      if(t0) Object.assign(t0, t); else S.trips.push(t); saveTrips(); closeSheet(); render(); toast(t0?'일정을 고쳤어요':'일정을 잡았어요. 짐 목록도 만들었어요'); };
  });
}
function finishSheet(t){ if(!t) return; let stars=t.stars||4;
  openSheet(`<h2>${esc(t.place)} 어땠어요?</h2><p class="sub">${fmtDay(t.start)}부터 ${t.nights}박. 별점과 한 줄을 남기면 기록과 업적에 들어가요.</p>
    <div class="stars" id="fStars">${[1,2,3,4,5].map(n => `<button class="starbtn ${n<=stars?'on':''}" data-n="${n}" aria-label="${n}점">${ico('star')}</button>`).join('')}</div>
    <h3>실제로 몇 박 했어요?</h3><select id="fN">${[1,2,3,4,5,6,7].map(n => `<option value="${n}" ${t.nights===n?'selected':''}>${n}박</option>`).join('')}</select>
    <h3>한 줄 기록</h3><input type="text" id="fNote" maxlength="80" value="${esc(t.note||'')}" placeholder="예: 별이 많았고 새벽에 추웠어요">
    <div class="foot"><button class="btn ghost" id="fX">닫기</button><button class="btn primary" id="fOk">기록하기</button></div>`, s => {
    $$('[data-n]', s).forEach(b => b.onclick = () => { stars=+b.dataset.n; $$('[data-n]', s).forEach(x => x.classList.toggle('on', +x.dataset.n<=stars)); });
    $('#fX',s).onclick = closeSheet;
    $('#fOk',s).onclick = () => { t.done=1; t.stars=stars; t.nights=+$('#fN',s).value; t.note=$('#fNote',s).value.trim(); t.doneAt=today(); saveTrips(); closeSheet(); const got=checkBadges(); render(); toast(got.length ? `새 업적: ${got.map(b => b[1]).join(', ')}` : '기록했어요'); };
  });
}

/* ---------- 짐 ---------- */
function renderPack(){
  const v=$('#v-pack'), up=upcoming();
  let t=S.trips.find(x => x.id===S.packTrip && !x.done) || up[0];
  if(!t){ v.innerHTML=`<div class="hello"><h1>짐</h1><p>캠핑 방식, 계절, 사이트 바닥, 날씨에 맞춰 짐 목록을 만들어요.</p></div>
    <div class="card"><div class="empty"><b>잡힌 캠핑이 없어요</b>일정을 잡으면 그 캠핑에 맞는 짐 목록이 생겨요.</div><div class="row" style="justify-content:center"><button class="btn primary" id="pkNew">${ico('plus')}캠핑 일정 잡기</button></div></div>`;
    $('#pkNew', v).onclick = () => tripSheet(); return; }
  S.packTrip=t.id; t.checks=t.checks||{}; t.extra=t.extra||[];
  const L=packList(t), ps=packStat(t), w=wxFor(t), cats=Object.keys(D.PACK_CATS).concat(t.extra.length?['mine']:[]);
  v.innerHTML = `<div class="hello"><h1>짐</h1><p>${esc(styleOf(t).n)} · ${SEASON_N[seasonOf(t.start)]} · ${esc((D.GROUNDS[t.ground]||{}).n||'')} 바닥에 맞춘 목록이에요.${w&&(w.min<=5||w.rain>=60)?' 날씨를 보고 꼭 챙길 것을 늘렸어요.':''}</p></div>
  ${up.length>1?`<div class="chips mb14">${up.map(x => `<button class="chip ${x.id===t.id?'on':''}" data-pt="${x.id}">${esc(x.place)} ${fmtShort(x.start)}</button>`).join('')}</div>`:''}
  <div class="card sticky-sum"><div class="spread"><div><b>${esc(t.place)} ${dday(t)}</b><small class="muted"> · ${ps.done}/${ps.n} 챙김</small></div>${ps.essDone<ps.ess?`<span class="tag warn">꼭 챙길 것 ${ps.ess-ps.essDone}개 남음</span>`:'<span class="tag ok">꼭 챙길 것 다 챙겼어요</span>'}</div><div class="progress mt8"><i style="width:${ps.n?ps.done/ps.n*100:0}%"></i></div></div>
  <div class="pgrid">${cats.map(c => { const items=L.filter(x => x.cat===c); if(!items.length) return '';
    return `<div class="card"><h2>${esc(c==='mine'?'내가 더한 것':D.PACK_CATS[c])} <small class="muted">${items.filter(x => t.checks[x.id]).length}/${items.length}</small></h2><div class="list">${items.map(x => { const f=fillerFor(x.id);
      return `<div class="li pk ${t.checks[x.id]?'did':''}"><button class="chk ${t.checks[x.id]?'on':''}" data-ck="${esc(x.id)}" aria-pressed="${!!t.checks[x.id]}" aria-label="${esc(x.n)} 챙김">${ico('check')}</button><div class="grow"><b>${esc(x.n)}${x.ess?' <em class="tag acc">꼭</em>':''}</b>${f?`<small>가진 장비: ${esc(f)}</small>`:''}</div>${x.extra?`<button class="icon-btn sm" data-rx="${esc(x.id)}" aria-label="${esc(x.n)} 빼기">${ico('x')}</button>`:''}</div>`; }).join('')}</div></div>`; }).join('')}</div>
  <div class="card"><h2>${ico('plus')}더 챙길 것</h2><div class="row nowrap"><input type="text" id="pkAdd" maxlength="30" placeholder="예: 보드게임, 강아지 사료"><button class="btn" id="pkAddB">더하기</button></div>
    <div class="row mt8"><button class="btn sm ghost" id="pkReset">체크 모두 풀기</button><button class="btn sm ghost" id="pkCopy">목록 복사</button></div></div>`;
  $$('[data-pt]', v).forEach(b => b.onclick = () => { S.packTrip=b.dataset.pt; renderPack(); });
  $$('[data-ck]', v).forEach(b => b.onclick = () => { const k=b.dataset.ck; if(t.checks[k]) delete t.checks[k]; else t.checks[k]=1; saveTrips(); const got=checkBadges(); got.length && toast(`새 업적: ${got.map(x => x[1]).join(', ')}`); renderPack(); });
  $$('[data-rx]', v).forEach(b => b.onclick = () => { t.extra=t.extra.filter(x => x.id!==b.dataset.rx); delete t.checks[b.dataset.rx]; saveTrips(); renderPack(); });
  const add = () => { const n=$('#pkAdd', v).value.trim(); if(!n) return; t.extra.push({id:'x'+uid().slice(0,8), n}); saveTrips(); renderPack(); $('#pkAdd').focus(); };
  $('#pkAddB', v).onclick = add; $('#pkAdd', v).onkeydown = e => { if(e.key==='Enter') add(); };
  $('#pkReset', v).onclick = e => { const b=e.currentTarget; if(!b.dataset.sure){ b.dataset.sure='1'; b.textContent='한 번 더 누르면 풀어요'; return; } t.checks={}; saveTrips(); renderPack(); };
  $('#pkCopy', v).onclick = async () => { const txt=`${t.place} 캠핑 짐 (${fmtDay(t.start)}, ${t.nights}박)\n`+L.map(x => `${t.checks[x.id]?'[v]':'[ ]'} ${x.n}${x.ess?' (꼭)':''}`).join('\n');
    try { await navigator.clipboard.writeText(txt); toast('목록을 복사했어요. 같이 가는 사람에게 붙여 보내세요'); } catch(e){ toast('복사하지 못했어요'); } };
}

/* ---------- 장비: 텐트 구성, 예산 맞추기, 사이트 크기, 실제 판매 장비 ---------- */
function tentOk(style, g, people){
  if(g.cat!=='tent') return true;
  const ok={solo:['backpack'], auto:['dome'], family:['tworoom','tunnel','dome'], car:['carside']}[style]||[];
  return ok.includes(g.kind) && (style==='car' || style==='solo' || (g.cap||0)>=people);
}
/* 예산에 맞추기: 그 방식의 기본 구성에서 시작해, 넘치면 같은 종류의 더 싼 실제 상품으로 아끼는 폭이 큰 것부터 바꿔요 */
function fitBudget(style, budget, skipOwned){
  const st=D.STYLES[style], have=ownedCats(), people=st.people;
  let L=st.gear.map(id => ({id})); if(skipOwned) L=L.filter(x => !have.has(D.GEAR[x.id].cat));
  const total = () => L.reduce((a,x) => a+D.GEAR[x.id].p, 0);
  const swaps=[];
  for(let guard=0; total()>budget && guard<40; guard++){
    let best=null;
    [...new Set(L.map(x => x.id))].forEach(id => { const g=D.GEAR[id], n=L.filter(x => x.id===id).length;
      Object.entries(D.GEAR).forEach(([k,a]) => { if(a.cat!==g.cat || a.p>=g.p || !tentOk(style, a, people)) return; const save=(g.p-a.p)*n; if(!best || save>best.save) best={from:id, to:k, save}; }); });
    if(!best) break; L.forEach(x => { if(x.id===best.from) x.id=best.to; }); swaps.push(best);
  }
  const grouped=[]; L.forEach(x => { const h=grouped.find(y => y.id===x.id); h ? h.q++ : grouped.push({id:x.id, q:1}); });
  return {items:grouped, total:total(), swaps, over:Math.max(0, total()-budget), skipped:skipOwned ? st.gear.filter(id => have.has(D.GEAR[id].cat)).length : 0};
}
function siteNeed(tentId, tarp, style){
  const g=D.GEAR[tentId]; if(!g) return null; const T=D.GEAR.recta34;
  // 텐트 앞에 타프(거실), 차박은 차 뒤에 쉘터를 붙여요. 둘레 1m씩은 스트링·팩 자리예요.
  let w=g.w, d=g.d; if(tarp && style!=='car'){ w=Math.max(w, T.w); d+=T.d; } if(style==='car'){ w=Math.max(w, 1.9); d+=4.7; }
  return {w:+(w+2).toFixed(1), d:+(d+2).toFixed(1)};
}
function renderGear(){
  const v=$('#v-gear'), style=S.gearStyle||settings.style, budget=Math.max(10, +settings.budget||150)*10000, fb=fitBudget(style, budget, settings.skipOwned!==false);
  const tents=Object.entries(D.GEAR).filter(([,g]) => g.cat==='tent');
  const fitT=D.GEAR[S.fit.tent] ? S.fit.tent : D.STYLES[style].gear.find(id => D.GEAR[id].cat==='tent'), need=siteNeed(fitT, S.fit.tarp, style);
  const fits = need && ((need.w<=S.fit.siteW && need.d<=S.fit.siteD) || (need.w<=S.fit.siteD && need.d<=S.fit.siteW));
  const cats=['all', ...Object.keys(D.GEAR_CATS)], list=Object.entries(D.GEAR).filter(([,g]) => S.gearCat==='all' || g.cat===S.gearCat);
  v.innerHTML = `<div class="hello"><h1>장비</h1><p>룸 대신 텐트를 꾸며요. 실제 판매 상품으로 짠 구성을 3D로 보고, 예산과 사이트 크기에 맞춰 골라요.</p></div>
  <div class="card"><h2>${ico('cube')}텐트 구성 ${tip('그림을 누르면 누크 OS 3D 스튜디오에서 그 구성을 열어요. 장비를 옮기고 바꿔 보거나 내 캠핑 구역에 담을 수 있어요.')}</h2><p class="sub">고른 방식은 짐 목록과 예산 계산의 기본이 돼요.</p>
    <div class="concepts">${Object.keys(D.STYLES).map(k => `<div class="cpick ${style===k?'on':''}">${conceptCard(k)}<button class="btn sm ${settings.style===k?'primary':'ghost'}" data-my="${k}">${settings.style===k?ico('check')+'내 방식':'내 방식으로'}</button></div>`).join('')}</div></div>
  <div class="grid2"><div>
    <div class="card"><h2>${ico('wallet')}예산에 맞추기 ${tip('고른 방식의 기본 구성에서 시작해, 예산을 넘으면 같은 종류의 더 싼 실제 상품으로 아끼는 폭이 큰 것부터 바꿔요. 가격은 판매처에서 확인한 날짜 기준이에요.')}</h2>
      <div class="seg mb8" id="gStyle">${Object.entries(D.STYLES).map(([k,s]) => `<button data-k="${k}" class="${style===k?'on':''}">${esc(s.n)}</button>`).join('')}</div>
      <div class="row nowrap"><input type="range" id="gBud" min="10" max="300" step="5" value="${Math.round(budget/10000)}" aria-label="예산"><b class="nowrap" id="gBudN">${manwon(budget)}</b></div>
      <label class="row small mt8"><input type="checkbox" id="gSkip" ${settings.skipOwned!==false?'checked':''}> 가진 장비 종류는 빼고 계산</label>
      <div class="list mt8">${fb.items.map(x => { const g=D.GEAR[x.id]; return `<a class="li" href="${esc(g.url)}" target="_blank" rel="noopener"><div class="grow"><b>${esc(g.n)}${x.q>1?` × ${x.q}`:''}</b><small>${esc(D.GEAR_CATS[g.cat])} · ${esc(g.src)} · ${esc(g.at.slice(5).replace('-','.'))} 확인</small></div><b class="nowrap">${won(g.p*x.q)}</b></a>`; }).join('') || '<div class="empty"><b>더 살 것이 없어요</b>필요한 종류를 다 가졌어요.</div>'}</div>
      <div class="spread mt8"><b>합계 ${won(fb.total)}</b>${fb.over?`<span class="tag warn">${won(fb.over)} 모자라요</span>`:'<span class="tag ok">예산 안이에요</span>'}</div>
      ${fb.swaps.length?`<p class="small muted mt8">예산에 맞추려고 ${fb.swaps.map(s => `${esc(D.GEAR[s.from].n.split(' ').slice(0,3).join(' '))} 대신 ${esc(D.GEAR[s.to].n.split(' ').slice(0,3).join(' '))}`).join(', ')}로 바꿨어요.</p>`:''}
      ${fb.skipped?`<p class="small muted">가진 장비 종류 ${fb.skipped}개는 뺐어요.</p>`:''}
      ${fb.over?`<p class="small muted">더 줄일 수 있는 상품이 없어요. 체어·테이블처럼 나중에 사도 되는 것부터 미뤄 보세요.</p>`:''}
      <div class="row mt8"><a class="btn" href="${esc(studioUrl(D.STYLES[style].studio))}" target="_blank" rel="noopener">${ico('cube')}이 구성 3D로 보기</a></div></div>
    <div class="card"><h2>${ico('ruler')}사이트에 들어갈까요 ${tip('텐트(와 타프, 차박은 차) 크기에 둘레 1m씩 스트링·팩 자리를 더해 필요한 사이트 크기를 계산해요. 캠핑장 안내에 나온 사이트 크기를 넣어 보세요.')}</h2>
      <h3>텐트</h3><select id="fTent">${tents.map(([k,g]) => `<option value="${k}" ${k===fitT?'selected':''}>${esc(g.n)} (${g.w}×${g.d}m)</option>`).join('')}</select>
      ${style!=='car'?`<label class="row small mt8"><input type="checkbox" id="fTarp" ${S.fit.tarp?'checked':''}> 앞에 타프 ${D.GEAR.recta34.w}×${D.GEAR.recta34.d}m 치기</label>`:'<p class="small muted mt8">차박은 차 뒤(길이 약 4.7m)에 쉘터를 붙인다고 보고 계산해요.</p>'}
      <h3>캠핑장 사이트 크기 (m)</h3><div class="row nowrap"><input type="number" id="fW" min="3" max="30" step="0.5" value="${S.fit.siteW}" aria-label="사이트 가로"><span>×</span><input type="number" id="fD" min="3" max="30" step="0.5" value="${S.fit.siteD}" aria-label="사이트 세로"></div>
      ${need?`<div class="fitbox ${fits?'ok':'no'}"><svg viewBox="0 0 120 120" aria-hidden="true">${fitSvg(need, S.fit.siteW, S.fit.siteD)}</svg><div><b>${fits?'들어가요':'좁아요'}</b><small>필요한 크기 ${need.w}×${need.d}m · 사이트 ${S.fit.siteW}×${S.fit.siteD}m</small>${fits?'':`<small>타프를 옆으로 돌리거나 더 작은 텐트를 골라 보세요.</small>`}</div></div>`:''}
    </div>
  </div><div>
    <div class="card"><h2>실제 판매 장비 ${tip('판매처 화면에서 확인한 가격이에요. 바뀌었을 수 있으니 살 때 판매처에서 다시 보세요. 가졌어요를 누르면 짐 목록에 가진 장비로 표시돼요.')}</h2>
      <div class="chips mb8">${cats.map(c => `<button class="chip ${S.gearCat===c?'on':''}" data-gc="${c}">${c==='all'?'전체':esc(D.GEAR_CATS[c])}</button>`).join('')}</div>
      <div class="list">${list.map(([k,g]) => `<div class="li"><div class="grow"><b>${esc(g.n)}</b><small>${esc(D.GEAR_CATS[g.cat])}${g.kind?' · '+esc(D.KIND_N[g.kind]):''}${g.w&&g.cat!=='tarp'?` · ${g.w}×${g.d}m`:''}${g.cap?` · ${g.cap}인`:''} · <a href="${esc(g.url)}" target="_blank" rel="noopener">${esc(g.src)}</a> ${esc(g.at.slice(5).replace('-','.'))} 확인</small></div><b class="nowrap">${won(g.p)}</b><button class="btn sm ${settings.own[k]?'primary':'ghost'}" data-own="${k}" aria-pressed="${!!settings.own[k]}">${settings.own[k]?ico('check')+'가졌어요':'가졌어요'}</button></div>`).join('')}</div></div>
  </div></div>`;
  $$('[data-my]', v).forEach(b => b.onclick = () => { settings.style=b.dataset.my; settings.people=D.STYLES[settings.style].people; S.gearStyle=settings.style; saveSettings(); syncLink(); renderGear(); toast(`${D.STYLES[settings.style].n}을 내 방식으로 정했어요`); });
  $$('#gStyle button', v).forEach(b => b.onclick = () => { S.gearStyle=b.dataset.k; S.fit.tent=''; renderGear(); });
  const bud=$('#gBud', v); bud.oninput = () => $('#gBudN', v).textContent=manwon(+bud.value*10000); bud.onchange = () => { settings.budget=+bud.value; saveSettings(); renderGear(); };
  $('#gSkip', v).onchange = e => { settings.skipOwned=e.target.checked; saveSettings(); renderGear(); };
  const saveFit = () => { LS.set('fit', S.fit); renderGear(); };
  $('#fTent', v).onchange = e => { S.fit.tent=e.target.value; saveFit(); };
  $('#fTarp', v) && ($('#fTarp', v).onchange = e => { S.fit.tarp=e.target.checked; saveFit(); });
  $('#fW', v).onchange = e => { S.fit.siteW=Math.max(3, Math.min(30, +e.target.value||8)); saveFit(); };
  $('#fD', v).onchange = e => { S.fit.siteD=Math.max(3, Math.min(30, +e.target.value||10)); saveFit(); };
  $$('[data-gc]', v).forEach(b => b.onclick = () => { S.gearCat=b.dataset.gc; renderGear(); });
  $$('[data-own]', v).forEach(b => b.onclick = () => { const k=b.dataset.own; if(settings.own[k]) delete settings.own[k]; else settings.own[k]=1; saveSettings(); renderGear(); });
}
function fitSvg(need, W, Dd){
  const m=Math.max(W, Dd, need.w, need.d), k=104/m, o=8;
  return `<rect x="${o}" y="${o}" width="${W*k}" height="${Dd*k}" rx="3" class="site"/><rect x="${o+(W-need.w)/2*k}" y="${o+(Dd-need.d)/2*k}" width="${need.w*k}" height="${need.d*k}" rx="3" class="need"/>`;
}

/* ---------- 업적 ---------- */
function badgeTests(){
  const D2=doneTrips(), n=totalNights(), months=new Set(D2.map(t => t.start.slice(0,7)));
  const streak3=[...months].some(m => { const [y,mo]=m.split('-').map(Number); const nx=(a,b) => b===12?`${a+1}-01`:`${a}-${pad(b+1)}`; const m2=nx(y,mo), [y2,mo2]=m2.split('-').map(Number); return months.has(m2) && months.has(nx(y2,mo2)); });
  return {first:D2.length>=1, n5:n>=5, n20:n>=20, n50:n>=50, winter:D2.some(t => seasonOf(t.start)==='w'), seasons:new Set(D2.map(t => seasonOf(t.start))).size>=4,
    styles:new Set(D2.map(t => t.style)).size>=3, places5:new Set(D2.map(t => t.place)).size>=5, packed:S.trips.some(t => { const p=packStat(t); return p.ess>0 && p.essDone===p.ess; }),
    streak3, star5:D2.some(t => t.stars===5), crew:D2.some(t => t.people>=4)};
}
function checkBadges(){ const T=badgeTests(), got=[]; D.BADGES.forEach(b => { if(T[b[0]] && !S.badges[b[0]]){ S.badges[b[0]]=today(); got.push(b); } }); if(got.length) LS.set('badges', S.badges); return got; }

/* ---------- 기록 ---------- */
function renderRecord(){
  const v=$('#v-record'), L=doneTrips(), y=today().slice(0,4);
  const byStyle=Object.keys(D.STYLES).map(k => [k, L.filter(t => t.style===k).reduce((a,t) => a+t.nights, 0)]), mx=Math.max(1, ...byStyle.map(x => x[1]));
  const avg=L.length ? (L.reduce((a,t) => a+(t.stars||0), 0)/L.length).toFixed(1) : '-';
  v.innerHTML = `<div class="hello"><h1>기록</h1><p>다녀온 캠핑, 업적, 그리고 같은 조건으로 겨루는 월간 랭킹이에요.</p></div>
  <div class="stats"><div class="stat"><small>모두</small><b>${totalNights()}<em>박</em></b></div><div class="stat"><small>올해</small><b>${nightsIn(y)}<em>박</em></b></div><div class="stat"><small>다녀온 곳</small><b>${new Set(L.map(t => t.place)).size}<em>곳</em></b></div><div class="stat"><small>평균 별점</small><b>${avg}</b></div></div>
  <div class="grid2"><div>
    <div class="card"><h2>${ico('record')}랭킹 ${tip('게임방·조리방과 같은 공용 랭킹판이에요. 다녀왔어요로 기록한 캠핑의 박수만 겨뤄요. 기록 자체는 이 기기에만 있고, 올리기를 누를 때 합계만 올라가요.')}</h2>
      <div class="spread"><div class="seg">${[['month','이달 박수'],['year','올해 박수']].map(([k,n]) => `<button data-rb="${k}" class="${S.rankBoard===k?'on':''}">${n}</button>`).join('')}</div><button class="btn sm primary" id="rkUp">${ico('share')}내 기록 올리기</button></div>
      <div id="rkBody" class="mt8"><div class="empty">불러오는 중이에요</div></div></div>
    <div class="card"><h2>다녀온 캠핑</h2>${L.length?`<div class="list">${L.slice(0,60).map(t => `<button class="li" data-edit="${t.id}"><span class="rc-ic sm">${ico('today')}</span><div class="grow"><b>${esc(t.place)}</b><small>${fmtDay(t.start)} · ${t.nights}박 · ${esc(styleOf(t).n)} · ${'★'.repeat(t.stars||0)}${t.note?' · '+esc(t.note):''}</small></div></button>`).join('')}</div>`:'<div class="empty"><b>아직 기록이 없어요</b>캠핑을 다녀와서 다녀왔어요를 눌러 보세요.</div>'}</div>
  </div><div>
    <div class="card"><h2>방식별 박수</h2><div class="hbars">${byStyle.map(([k,n]) => `<div class="hb"><span>${esc(D.STYLES[k].n)}</span><i style="width:${n/mx*100}%"></i><b>${n}</b></div>`).join('')}</div></div>
    <div class="card"><h2>${ico('medal')}업적 ${Object.keys(S.badges).length}/${D.BADGES.length}</h2><div class="badges">${D.BADGES.map(b => `<div class="bdg ${S.badges[b[0]]?'on':''}" data-tip="${esc(b[2])}${S.badges[b[0]]?` (${S.badges[b[0]]})`:''}"><span class="badge">${ico(S.badges[b[0]]?'medal':'lock')}</span><small>${esc(b[1])}</small></div>`).join('')}</div></div>
    <div class="card"><h2>설정</h2><div class="list">
      <div class="li"><div class="grow"><b>다른 방과 나누기 (누크 링크)</b><small>다음 캠핑 일정과 D-day를 같은 기기의 다른 방과 누크 OS 일정에 보여 줘요</small></div><button class="chk ${settings.share?'on':''}" id="stShare" aria-pressed="${settings.share}">${ico('check')}</button></div>
      <div class="li"><div class="grow"><b>기록 내보내기</b><small>다른 기기로 옮길 때 쓰는 파일이에요</small></div><button class="btn sm" id="stExp">내보내기</button><button class="btn sm ghost" id="stImp">가져오기</button></div></div></div>
  </div></div>`;
  $$('[data-rb]', v).forEach(b => b.onclick = () => { S.rankBoard=b.dataset.rb; renderRecord(); });
  $('#rkUp', v).onclick = async e => { const b=e.currentTarget; b.disabled=true; try { await submitRank(); toast('랭킹에 올렸어요'); loadBoard(); } catch(err){ toast(err.message||'올리지 못했어요'); if(/로그인/.test(err.message||'')) $('#userBtn').click(); } b.disabled=false; };
  $('#stShare', v).onclick = () => { settings.share=!settings.share; saveSettings(); syncLink(); renderRecord(); };
  $('#stExp', v).onclick = () => { const blob=new Blob([JSON.stringify({v:1, settings, trips:S.trips, badges:S.badges}, null, 1)], {type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`캠핑-기록-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); };
  $('#stImp', v).onclick = () => $('#backupIn').click();
  loadBoard();
}
$('#backupIn').onchange = async e => { const f=e.target.files[0]; e.target.value=''; if(!f) return; try { const j=JSON.parse(await f.text()); if(!Array.isArray(j.trips)) throw 0;
  const have=new Set(S.trips.map(t => t.id)); j.trips.forEach(t => { if(!have.has(t.id) && t.place && t.start) S.trips.push(t); }); saveTrips();
  Object.assign(S.badges, j.badges||{}); LS.set('badges', S.badges); toast(`캠핑 ${j.trips.length}개를 합쳤어요`); render(); } catch(err){ toast('이 파일은 읽을 수 없어요'); } };

/* ---------- 랭킹 (Supabase, 다른 방과 같은 로그인·같은 표) ---------- */
const boardKey = k => k==='year' ? `year:${today().slice(0,4)}:nights` : `month:${today().slice(0,7)}:nights`;
async function loadBoard(){
  const body=$('#rkBody'); if(!body) return;
  if(!sbOn()){ body.innerHTML='<div class="empty"><b>랭킹을 준비하고 있어요</b></div>'; return; }
  try {
    const u=await sbUser(), rows=await sbReq(`/rest/v1/game_best?select=user_id,nickname,score,created_at&game=eq.camp&board=eq.${encodeURIComponent(boardKey(S.rankBoard))}&order=score.desc,created_at.asc&limit=50`, {auth:false});
    if(!rows.length){ body.innerHTML='<div class="empty"><b>아직 올라온 기록이 없어요</b>첫 번째로 올려 보세요.</div>'; return; }
    body.innerHTML = `<div class="list">${rows.map((r,i) => `<div class="li ${u&&r.user_id===u.id?'me':''}"><span class="rankno ${i<3?'top':''}">${i+1}</span><div class="grow"><b>${esc(r.nickname)}</b></div><b>${num(r.score)}박</b></div>`).join('')}</div>`;
  } catch(e){ body.innerHTML=`<div class="empty"><b>${esc(e instanceof TypeError?'랭킹을 불러오지 못했어요':e.message)}</b>${e instanceof TypeError?'인터넷 연결을 확인하고 다시 열어 주세요.':''}</div>`; }
}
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
  const rows=[['month', nightsIn(today().slice(0,7))], ['year', nightsIn(today().slice(0,4))]].filter(([,v]) => v>0)
    .map(([k,v]) => ({game:'camp', board:boardKey(k), nickname:nickOf(u), score:Math.min(Math.round(v), k==='month'?31:366), detail:{trips:doneTrips().length}}));
  if(!rows.length) throw new Error('올해 다녀온 캠핑 기록이 아직 없어요');
  await sbReq('/rest/v1/game_scores', {method:'POST', headers:{'Content-Type':'application/json', Prefer:'return=minimal'}, body:JSON.stringify(rows)});
}
async function renderUser(){ const b=$('#userBtn'), u=await sbUser();
  const pic = u && u.user_metadata && (u.user_metadata.avatar_url || u.user_metadata.picture);
  b.innerHTML = pic ? `<img src="${esc(pic)}" alt="" referrerpolicy="no-referrer">` : ico('user');
  b.setAttribute('aria-label', u ? '내 계정' : '로그인'); b.dataset.tip = u ? '로그인했어요. 다른 방과 같은 계정이에요.' : '구글로 로그인하면 박수를 랭킹에 올릴 수 있어요. 다른 방과 같은 계정이에요.';
}
$('#userBtn').onclick = async () => { const u=await sbUser();
  openSheet(`<h2>${u?'내 계정':'로그인'}</h2><p class="sub">${u ? '구글 계정으로 로그인했어요. 연습실·옷장·운동방과 같은 계정이에요.' : '구글 계정으로 로그인하면 박수를 랭킹에 올릴 수 있어요. 캠핑 기록은 로그인과 상관없이 이 기기에만 저장돼요.'}</p>
    <h3>닉네임 ${tip('랭킹에 보이는 이름이에요. 실명 대신 별명을 써 주세요.')}</h3><input type="text" id="nk" maxlength="20" value="${esc(settings.nick)}" placeholder="랭킹에 보일 이름">
    <div class="foot">${u?'<button class="btn danger" id="lo">로그아웃</button>':''}<button class="btn ghost" id="ux">닫기</button>${!u&&sbOn()?`<button class="btn primary" id="li">구글로 로그인</button>`:''}</div>`, s => {
    $('#nk',s).onchange = e => { settings.nick=e.target.value.trim(); saveSettings(); };
    $('#ux',s).onclick = closeSheet; $('#lo',s) && ($('#lo',s).onclick = () => { closeSheet(); sbLogout(); }); $('#li',s) && ($('#li',s).onclick = sbLogin);
  }); };

/* ---------- 누크 링크: 다른 방·누크 OS와 일정·오늘 소식 나누기 ---------- */
function syncLink(){ if(!NL) return;
  if(!settings.share){ NL.putEvents('camp', []); return; }
  const up=upcoming();
  NL.putEvents('camp', up.map(t => ({id:'camp-'+t.id, title:`캠핑 · ${t.place}`, start:`${t.start}T15:00`, end:`${endOf(t)}T11:00`, note:`${styleOf(t).n} ${t.nights}박`})));
  const t=up[0], line = t ? (tripState(t)==='now' ? `${t.place}에서 캠핑 중` : `${dday(t)} ${t.place} ${t.nights}박`) : `올해 ${nightsIn(today().slice(0,4))}박 다녀왔어요`;
  NL.publishToday('camp', {title:'캠핑', line, href:'/places/camp/#today', camping: !!(t && tripState(t)==='now')});
}
function linkTodayCard(){ if(!NL) return ''; const t=NL.today(), others=Object.entries(t).filter(([k]) => k!=='camp'); const ev=NL.events().filter(e => e.room!=='camp' && (e.start||'').slice(0,10)===today());
  if(!others.length && !ev.length) return '';
  return `<div class="card"><h2>다른 방 오늘 ${tip('같은 기기에서 쓰는 블레스 누크 방들이 남긴 오늘 소식이에요. 서버로 보내지 않아요.')}</h2><div class="list">${others.map(([k,c]) => `<a class="li" href="${esc(c.href||(NL.ROOMS[k]||{}).href||'#')}"><div class="grow"><b>${esc((NL.ROOMS[k]||{}).n||c.title||k)}</b><small>${esc(c.line||'')}</small></div></a>`).join('')}${ev.map(e => `<div class="li"><div class="grow"><b>${esc(e.title)}</b><small>${esc((e.start||'').slice(11,16))} · ${esc((NL.ROOMS[e.room]||{}).n||e.room)}</small></div></div>`).join('')}</div></div>`; }

/* ---------- 처음 설정 ---------- */
function openSetup(){
  let st=settings.style;
  openSheet(`<h2>캠핑방에 오신 걸 반가워요</h2><p class="sub">주로 어떻게 캠핑하는지 고르면 짐 목록, 텐트 구성, 예산 계산이 거기에 맞춰져요. 장비 탭에서 언제든 바꿀 수 있어요.</p>
    <div class="tiers">${Object.entries(D.STYLES).map(([k,s]) => `<button class="tier ${k===st?'on':''}" data-st="${k}"><img src="${esc(s.img)}" alt=""><b>${esc(s.n)}</b><small>${esc(s.s)}</small></button>`).join('')}</div>
    <div class="foot"><button class="btn primary" id="suOk">시작하기</button></div>`, s => {
    $$('[data-st]', s).forEach(b => b.onclick = () => { st=b.dataset.st; $$('[data-st]', s).forEach(x => x.classList.toggle('on', x===b)); });
    $('#suOk', s).onclick = () => { settings.style=st; settings.people=D.STYLES[st].people; settings.ready=true; saveSettings(); closeSheet(); syncLink(); render(); };
  });
}
function renderDeco(){ const a=$('#decoBtn'); if(!a) return; a.hidden=!CFG.studio; if(CFG.studio) a.href=studioUrl(D.STYLES[settings.style].studio); }

/* ---------- 시작 ---------- */
function start(){
  renderTheme(); renderTabs();
  const first=(location.hash||'').slice(1); go(TABS.some(t => t[0]===first) ? first : 'today');
  if(!settings.ready) openSetup();
  checkBadges(); syncLink(); renderUser();
  NH && NH.applyBake('camp'); renderDeco();
  NH && NH.onChange(() => { NH.applyBake('camp'); renderDeco(); render(); });
  NL && NL.onChange(() => { if(S.tab==='today') render(); });
  addEventListener('storage', e => { if(e.key && e.key.startsWith('camp.') && e.key!=='camp.wx'){ S.trips=LS.get('trips', []); S.badges=LS.get('badges', {}); Object.assign(settings, LS.get('settings', {})); render(); } });
  if('serviceWorker' in navigator && location.protocol==='https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
window.__camp = {S, settings, packList, fitBudget, siteNeed, checkBadges, wxFor};   // 점검용
start();
})();
