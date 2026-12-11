/* 블레스 누크 운동방: 내 기구·목표에 맞춘 오늘의 운동, 동작 안내, 세트 타이머, 일정, 식단, 기록과 랭킹, 다른 방 연결
   기록은 이 기기(localStorage)에만 저장해요. 랭킹에 올린 주간 합계만 서버(Supabase, 게임방과 같은 표)로 가요. */
(function(){
'use strict';
const D = window.GYM_DATA, CFG = window.GYM_CONFIG || {}, NL = window.NookLink;
const $ = (s, r=document) => r.querySelector(s), $$ = (s, r=document) => [...r.querySelectorAll(s)];
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36)+Math.random().toString(36).slice(2));
const LS = {get(k,d){try{const v=localStorage.getItem('gym.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}}, set(k,v){try{localStorage.setItem('gym.'+k,JSON.stringify(v))}catch(e){toast('기기 저장 공간이 모자라요')}}};
const pad = n => String(n).padStart(2,'0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const parseYmd = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate()+n); return ymd(d); };
const WD = ['일','월','화','수','목','금','토'];
const fmtDay = s => { const d = parseYmd(s); return `${d.getMonth()+1}월 ${d.getDate()}일 (${WD[d.getDay()]})`; };
const num = n => (Math.round(n)||0).toLocaleString('ko-KR');
const clamp = (v,a,b) => Math.min(b, Math.max(a, v));
function isoWeek(s){ const d=parseYmd(s); d.setDate(d.getDate()+3-((d.getDay()+6)%7)); const w1=new Date(d.getFullYear(),0,4); const w=1+Math.round(((d-w1)/864e5-3+((w1.getDay()+6)%7))/7); return `${d.getFullYear()}-${pad(w)}`; }
const weekStart = s => { const d=parseYmd(s); d.setDate(d.getDate()-((d.getDay()+6)%7)); return ymd(d); };
/* 내가 만든 동작(gym.cmoves): 앱 목록에 없는 동작을 D.EX에 더해 기록·지난 무게·추천이 모두 그대로 돌아가게. auto가 아니면 tierOK에서 빠져 자동 계획·대체에 안 들어감(직접 고를 때만) */
function cmvToEx(c){ return Object.assign({cue:c.tip?[c.tip]:[], warn:''}, c, {mine:1, t:0}); }
try{ (JSON.parse(localStorage.getItem('gym.cmoves')||'[]')||[]).forEach(c => { if(c && /^c_/.test(c.k||'') && !D.EX.some(e => e.k===c.k)) D.EX.push(cmvToEx(c)); }); }catch(er){}
const EXK = Object.fromEntries(D.EX.map(e => [e.k, e]));
const FOODK = Object.fromEntries(D.FOODS.map(f => [f.k, f]));

/* ---------- 아이콘 (선 그림) ---------- */
const P = {
  today:'<path d="M3 12h3l2-5 4 10 2-5h7"/>',
  moves:'<circle cx="12" cy="4.5" r="2"/><path d="M8 21l2.5-6.5L12 11l1.5 3.5L16 21M6 10l6-1 6 1"/>',
  plan:'<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
  food:'<path d="M7 3v8a2 2 0 0 0 4 0V3M9 11v10M17 21V3c-2.2 1.4-3 4-3 7h3"/>',
  record:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3"/>',
  link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  dumbbell:'<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  check:'<path d="m5 12 4.5 4.5L19 7"/>',
  play:'<path d="M8 5v14l11-7z"/>',
  pause:'<path d="M8 5v14M16 5v14"/>',
  cam:'<path d="M4 8h3l2-2h6l2 2h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  mirror:'<rect x="6" y="2.5" width="12" height="19" rx="6"/><path d="M9.5 8.5l3-3M9.5 12.5l5-5"/>',
  swap:'<path d="M7 7h12l-3-3M17 17H5l3 3"/>',
  trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>',
  upload:'<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  download:'<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
  door:'<path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17M3 21h18"/><circle cx="15" cy="12" r="1"/>',
  drop:'<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  scale:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 10a3.5 3.5 0 0 1 6 0M12 10l1.2-1.6"/>',
  heart:'<path d="M12 20s-7-4.4-8.5-9A4.8 4.8 0 0 1 12 6.5 4.8 4.8 0 0 1 20.5 11C19 15.6 12 20 12 20z"/>',
  share:'<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/>',
  cube:'<path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>',
  video:'<rect x="3" y="6" width="13" height="12" rx="3"/><path d="m16 10 5-3v10l-5-3"/>',
  sport:'<circle cx="12" cy="12" r="8.5"/><path d="M5.5 6.5c3 2.5 3 8.5 0 11M18.5 6.5c-3 2.5-3 8.5 0 11"/>',
  flame:'<path d="M12 21a6 6 0 0 0 6-6c0-4-3-6-4-10-2 2-3 4-3 6-1-1-1.5-2-1.5-3C7 10 6 12.5 6 15a6 6 0 0 0 6 6z"/>'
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
function openSheet(html, onMount){ dropDemo(); const w=$('#sheetWrap'), s=$('#sheet'); s.innerHTML=html; w.hidden=false; document.body.style.overflow='hidden'; onMount && onMount(s); const f=s.querySelector('input,select,button'); f && f.focus({preventScroll:true}); }
function closeSheet(){ dropDemo(); $('#sheetWrap').hidden=true; $('#sheet').innerHTML=''; document.body.style.overflow=''; }
$('#sheetWrap').addEventListener('click', e => { if(e.target.id==='sheetWrap') closeSheet(); });
addEventListener('keydown', e => { if(e.key==='Escape' && !$('#sheetWrap').hidden) closeSheet(); });
function confirmInline(btn, msg){ if(btn.dataset.sure) return true; const t=btn.textContent; btn.dataset.sure='1'; btn.textContent=msg; setTimeout(() => { delete btn.dataset.sure; btn.textContent=t; }, 2500); return false; }

/* ---------- 상태와 저장 ---------- */
const settings = Object.assign({ready:false, nick:'', tier:0, goal:'fit', level:'beg', days:[1,3,5], time:'19:00', minutes:45, sex:'m', age:30, height:172, weight:70, act:1.375, share:true, autoRank:true}, LS.get('settings', {}));
const saveSettings = () => { LS.set('settings', settings); syncLink(); };
const S = {
  tab:'today', logs:LS.get('logs', []), session:LS.get('session', null), meals:LS.get('meals', {}), water:LS.get('water', {}), weights:LS.get('weights', []),
  health:LS.get('health', []), cam:LS.get('cam', []), busy:LS.get('busy', []), swaps:LS.get('swaps', {}), moveG:'all', moveQ:'', moveMine:true, moveNew:false, moveFav:false, foodDay:today(), rankBoard:'vol', calMonth:today().slice(0,7)
};
const saveLogs = () => LS.set('logs', S.logs), saveSession = () => { const s=S.session; if(s&&s.items){ const now=Date.now(); s.items.forEach(it => it.sets.forEach(x => { if(x.done&&!x.at) x.at=now; else if(!x.done&&x.at) delete x.at; })); } LS.set('session', S.session); };
const saveMeals = () => LS.set('meals', S.meals);

/* ---------- 운동 만들기 ---------- */
const G = () => D.GOALS[settings.goal] || D.GOALS.fit;
const lvl = () => D.LEVELS[settings.level] || D.LEVELS.beg;
/* 운동 나누는 방식: settings.splitK auto(요일 수에 맞춰)·full 전신·ul 상체/하체·ppl 밀기/당기기/하체 */
const SPLIT_OPT={auto:{n:'자동',d:'운동하는 요일 수에 맞춰 골라요'},full:{n:'전신',d:'매번 온몸을 고르게 · 주 2~3일에 좋아요',L:['full','fullb']},ul:{n:'상체·하체',d:'상체와 하체를 번갈아 · 주 4일에 좋아요',L:['upper','lower']},ppl:{n:'밀기·당기기·하체',d:'세 갈래로 나눠 더 깊게 · 주 5~6일에 좋아요',L:['push','pull','lower']}};
const split = () => { const o=SPLIT_OPT[settings.splitK]; return o&&o.L ? o.L : D.SPLITS[clamp(settings.days.length||3, 2, 6)]; };
function splitRec(){ const n=settings.days.length||3; return n<=3?'full':n===4?'ul':'ppl'; }
/* ---------- 4주 집중 부위: 키우고 싶은 부위 하나를 고르면 28일 동안 운동하는 날(전신·상하체 등 근력 날) 계획에 그 부위 동작을 하나 더 넣어요(buildPlan, x.focus). 주별 그 부위 세트를 시작 전 4주 평균과 견줌. gym.focus {g,start,n}, gym.focusHist [{g,start,end,before,after}] 10 ---------- */
const FCS_DAYS=28;
function fcsGet(){ const f=LS.get('focus',null); return f&&f.g&&f.start?f:null; }
function fcsActive(){ const f=fcsGet(); if(!f) return null; return today()<addDays(f.start,FCS_DAYS)?Object.assign({n:0},f):null; }
function fcsSets(g,from,to){ let n=0; S.logs.forEach(l => { if(l.date<from||l.date>to||l.type==='test'||l.type==='sport') return; (l.items||[]).forEach(it => { if(!lpGroupsOf(it.k).includes(g)) return; n+=(it.sets||[]).filter(x => x.done!==false && ((+x.reps||0)>0||(+x.sec||0)>0)).length; }); }); return n; }
function fcsBefore(g,start){ return Math.round(fcsSets(g,addDays(start,-28),addDays(start,-1))/4*10)/10; }
function fcsWeeks(f){ const out=[]; for(let w=0;w<4;w++){ const a=addDays(f.start,w*7); if(a>today()) break; out.push({w:w+1, n:fcsSets(f.g,a,addDays(a,6)), cur:today()<=addDays(a,6)}); } return out; }
function fcsCardHtml(){ const f=fcsGet(), t=today();
  const head=`<h2>🎯 4주 집중 부위 ${tip('키우고 싶은 부위를 하나 고르면 4주(28일) 동안 근력 운동 날 계획에 그 부위 동작을 하나 더 넣어요. 오늘의 운동 목록에 "집중 부위"라고 표시돼요. 한 부위가 자라려면 주 10~20세트가 흔한 기준이라, 평소보다 주 4~6세트 더 하는 정도가 알맞아요. 주마다 그 부위 세트를 시작 전 4주 평균과 견줘 보여 주고, 4주가 끝나면 결과를 모아 둬요. 그만두면 계획은 바로 원래대로 돌아와요.')}</h2>`;
  if(!f){ const t0=t, R=REC_G.map(g => [g, Math.round(fcsSets(g,addDays(t0,-27),t0)/4*10)/10]), low=R.slice().sort((a,b) => a[1]-b[1])[0], H=LS.get('focusHist',[]);
    return `<div class="card fcs-card">${head}<p class="sub" style="margin:-4px 0 10px">어느 부위를 4주 동안 조금 더 키울까요? 숫자는 최근 4주 주평균 세트예요.</p>
      <div class="fcs-g">${R.map(([g,n]) => `<button class="fcs-b${g===low[0]?' rec':''}" data-fcs="${g}"><b>${esc(D.GROUPS[g])}</b><small>주 ${num(n)}세트${g===low[0]?' · 가장 적음':''}</small></button>`).join('')}</div>
      ${H.length?`<div class="fcs-h">${H.slice(0,3).map(h => `<span>${esc(D.GROUPS[h.g]||h.g)} ${fmtDay(h.start)} · 주 ${num(h.before)} → ${num(h.after)}세트</span>`).join('')}</div>`:''}</div>`; }
  const end=addDays(f.start,FCS_DAYS), day=Math.min(FCS_DAYS, Math.round((parseYmd(t)-parseYmd(f.start))/864e5)+1), done=t>=end, W=fcsWeeks(f), before=f.before!=null?f.before:fcsBefore(f.g,f.start), full=W.filter(w => !w.cur), avg=full.length?full.reduce((a,w) => a+w.n,0)/full.length:null, mx=Math.max(before,...W.map(w => w.n),1);
  return `<div class="card fcs-card">${head}
    <div class="fcs-top"><b>${esc(D.GROUPS[f.g])}</b><span>${done?'4주 끝!':`${day}일째 / ${FCS_DAYS}일`}</span></div><div class="fcs-bar"><i style="width:${Math.round(day/FCS_DAYS*100)}%"></i></div>
    <div class="fcs-wk"><div class="fcs-c base"><i style="height:${Math.round(before/mx*60)+4}px"></i><b>${num(before)}</b><small>시작 전</small></div>${W.map(w => `<div class="fcs-c${w.cur?' cur':''}"><i style="height:${Math.round(w.n/mx*60)+4}px"></i><b>${w.n}</b><small>${w.w}주${w.cur?'(진행)':''}</small></div>`).join('')}</div>
    <p class="small" style="margin:8px 0 0">${avg!=null?`주 평균 ${num(Math.round(avg*10)/10)}세트 · 시작 전보다 ${avg>=before?'+':''}${num(Math.round((avg-before)*10)/10)}세트${avg-before>=3?' 👍':avg-before<1?' · 계획에 넣은 동작을 빠뜨리지 않았는지 봐요':''}`:'첫 주를 채우면 시작 전과 견줘 보여 줘요.'}</p>
    <div class="row" style="gap:6px;margin-top:10px;justify-content:flex-end">${done?`<button class="btn sm primary" data-fcsend="save">결과 남기고 끝내기</button>`:`<button class="btn sm ghost" data-fcsend="stop">그만두기</button>`}</div></div>`; }
function fcsRedraw(){ const el=document.querySelector('.fcs-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=fcsCardHtml(); el.replaceWith(w.firstElementChild); }
let FCS_DEL=0;
document.addEventListener('click', ev => { const b=ev.target.closest('[data-fcs]'), e=ev.target.closest('[data-fcsend]'); if(!b&&!e) return;
  if(b){ const g=b.dataset.fcs; if(!REC_G.includes(g)) return; LS.set('focus',{g,start:today(),n:Math.floor(Math.random()*5),before:fcsBefore(g,today())}); LS.set('focusN',(LS.get('focusN',0)||0)+1); toast(`앞으로 4주 동안 ${D.GROUPS[g]} 동작을 하나 더 넣을게요`); try{ render(); }catch(er){ fcsRedraw(); } return; }
  const f=fcsGet(); if(!f) return;
  if(e.dataset.fcsend==='stop'&&Date.now()-FCS_DEL>3000){ FCS_DEL=Date.now(); e.textContent='한 번 더 누르면 그만둬요'; return; }
  const full=fcsWeeks(f).filter(w => !w.cur), after=full.length?Math.round(full.reduce((a,w) => a+w.n,0)/full.length*10)/10:0;
  if(full.length){ const H=LS.get('focusHist',[]); H.unshift({g:f.g,start:f.start,end:today(),before:f.before!=null?f.before:fcsBefore(f.g,f.start),after}); LS.set('focusHist',H.slice(0,10)); }
  LS.set('focus',null); if(e.dataset.fcsend==='save') try{ wkgPoints(10); }catch(er){} toast(e.dataset.fcsend==='save'?'4주 집중 끝! 누크 포인트 +10':'집중 부위를 그만뒀어요. 계획이 원래대로 돌아가요'); try{ render(); }catch(er){ fcsRedraw(); } });
window.__fcs={fcsGet,fcsActive,fcsSets,fcsWeeks,fcsCardHtml};
function splitCardHtml(){ const k=SPLIT_OPT[settings.splitK]?settings.splitK:'auto', rec=splitRec(), WDN='일월화수목금토';
  const wk=[...settings.days].sort((a,b) => ((a+6)%7)-((b+6)%7)), sp=split();
  return `<div class="card split-card"><h2>운동 나누는 방식 ${tip('요일마다 어떤 부위를 할지 정하는 방식이에요. 자동이면 운동하는 요일 수에 맞춰 골라요. 바꾸면 이번 주 남은 날부터 새 방식으로 짜요.')}</h2>
    <div class="split-opts">${Object.entries(SPLIT_OPT).map(([id,o]) => `<button class="split-o ${id===k?'on':''}" data-split="${id}"><b>${o.n}${id===rec?' <span class="tag new">추천</span>':''}</b><small>${o.d}</small></button>`).join('')}</div>
    ${wk.length?`<div class="split-wk">${wk.map((d,i) => `<span><b>${WDN[d]}</b>${esc(D.DAYS[sp[i % sp.length]].n)}</span>`).join('')}</div>`:'<p class="small muted" style="margin:8px 0 0">운동하는 요일을 먼저 골라 주세요.</p>'}</div>`; }
document.addEventListener('click', e => { const b=e.target.closest('[data-split]'); if(!b) return; settings.splitK=b.dataset.split; saveSettings(); LS.set('splitN', (LS.get('splitN',0)||0)+1); toast(`${SPLIT_OPT[settings.splitK].n} 방식으로 짤게요`); render(); });
window.__split={get:split, rec:splitRec};
const weekLogs = (s=today()) => S.logs.filter(l => isoWeek(l.date)===isoWeek(s));
function dayTypeFor(date){
  const wd=parseYmd(date).getDay(); if(!settings.days.includes(wd)) return null;
  const before = settings.days.filter(d => ((d+6)%7) < ((wd+6)%7)).length;   // 이번 주 앞선 운동 요일 수
  const sp=split(); return sp[before % sp.length];
}
function todayType(){ // 이번 주 한 횟수를 기준으로 다음 날 종류(밀린 날이 있어도 순서대로)
  const t=today(), wd=parseYmd(t).getDay(); if(!settings.days.includes(wd)) return null;
  const done=weekLogs(t).filter(l => l.type!=='mob' && l.type!=='sport' && l.date!==t).length, sp=split(); return sp[done % sp.length];
}
/* 오늘 컨디션(gym.cond {날짜:1 힘듦|2 보통|3 좋음}): 힘든 날은 세트 −1·무게 −10%·유산소 −20% */
const condToday = () => (LS.get('cond',{})[today()]||0);
/* 오늘만 운동 시간(gym.tmin {날짜:분}): 바쁜 날은 동작을 줄이고, 20분 이하면 세트도 하나 줄여요 */
const tminToday = () => (LS.get('tmin',{})[today()]||0);
const shortDay = () => { const m=tminToday(); return m && m<=20; };
function rx(e){ // 세트와 목표
  const g=G(), L=lvl(), tired=condToday()===1;
  if(e.u==='min') return {sets:1, target:Math.max(tired||shortDay()?8:10, Math.round((g.cardio||15)*(tired?.8:1)*(shortDay()?.6:1))), unit:'분'};
  if(e.p==='mob') return {sets:1, target:e.u==='sec'?40:10, unit:e.u==='sec'?'초':'회'};
  const sets=clamp(g.sets+L.d-(tired?1:0)-(shortDay()&&!tired?1:0), 2, 5);
  if(e.u==='sec') return {sets, target:clamp(g.sec+L.d*10, 20, 60), unit:'초'};
  if(e.g==='core' || e.g==='cardio') return {sets, target:15, unit:'회'};
  const pg=e.w ? pgNow(e.k) : null; if(pg) return {sets:Math.max(2, pg.sets-(tired?1:0)), target:pg.reps, unit:'회', pg:pg.wk+1};
  return {sets, target:g.reps[1], lo:g.reps[0], unit:'회'};
}
const exMin = (e, r) => e.u==='min' ? r.target : r.sets*((e.u==='sec'?r.target:r.target*3.2)+(e.p==='mob'?10:G().rest))/60;
/* 아픈 곳 피하기(settings.pain ['knee'|'back'|'shoulder'|'wrist']): 그 관절에 부담 큰 동작은 계획·서킷·부위 운동에서 빼요 */
const JOINT={knee:['squat','lunge','bulgarian','goblet','squatbb','smithsq','legext','burpee','jack'], back:['deadlift','rdl','kbswing','bbrow','squatbb','superman','legraise','burpee'],
  shoulder:['ohp','dbpress','lateral','pullup','negpull','benchbb','triext','burpee'], wrist:['pushup','kneepush','plank','sideplank','climber','burpee','bbcurl']};
const JN={knee:'무릎', back:'허리', shoulder:'어깨', wrist:'손목'};
const PAIN_ALT={squat:['hinge','lunge'], lunge:['hinge','squat'], hinge:['lunge','squat'], shoulder:['push','pull'], push:['shoulder','arm'], pull:['arm'], core:['core']};
const painSet = () => (settings.pain||[]).filter(j => JOINT[j]);
/* 조용한 운동(층간소음): settings.quiet 0|'night'|'on'. 밤(21시~8시)에 하거나 항상 켜면 뛰는 동작·시끄러운 기구를 아픈 곳처럼 빼요 */
const QUIET_X=['burpee','jack','tread','row'];
function quietNow(){ const q=settings.quiet; if(q==='on') return true; if(q!=='night') return false; const night=h => h>=21||h<8, th=parseInt(String(settings.time||'19').split(':')[0],10); return night(new Date().getHours()) || night(th); }
const hurts = k => painSet().some(j => JOINT[j].includes(k)) || (QUIET_X.includes(k) && quietNow());
/* 동작 좋아요(1)/빼기(-1): 자동 계획이 좋아요 동작을 먼저 넣고, 뺀 동작은 다른 게 있으면 안 넣어요 */
const prefOf = k => (LS.get('pref',{})[k]||0);
function pickEx(slot, used, seed){
  const tier=settings.tier, beg=settings.level==='beg';
  let c=D.EX.filter(e => e.p===slot && tierOK(e) && !e.hide && !used.has(e.k) && !hurts(e.k)).map(e => ({e, s:e.t*2 + (e.easy?(beg?3:-3):0) + (beg&&e.k==='pullup'?-2:0) + (e.u==='min'?1:0) + (prefOf(e.k)>0?4:0)}));
  const c2=c.filter(x => prefOf(x.e.k)>=0); if(c2.length) c=c2;
  if(!c.length) return null; c.sort((a,b) => b.s-a.s); const top=c.filter(x => x.s>=c[0].s-1);
  return top[seed % top.length].e;
}
function buildPlan(type, date=today()){
  const day=D.DAYS[type]||D.DAYS.full, g=G(), used=new Set(), seed=parseInt(isoWeek(date).slice(5),10)+(type.length);
  let list=[]; day.slots.forEach((sl,i) => { const sw=S.swaps[date+':'+i]; let e=(sw&&EXK[sw]&&!used.has(sw)&&!hurts(sw))?EXK[sw]:pickEx(sl, used, seed+i); if(!e && painSet().length){ for(const a of (PAIN_ALT[sl]||[])){ e=pickEx(a, used, seed+i); if(e) break; } } if(e){ used.add(e.k); list.push({k:e.k, slot:sl, i}); } });
  try{ const F=fcsActive(); if(F && type!=='mob' && type!=='cardio' && D.DAYS[type]){ const c=D.EX.filter(e => e.g===F.g && e.p!=='mob' && e.u!=='min' && tierOK(e) && !used.has(e.k) && !hurts(e.k) && prefOf(e.k)>=0).sort((a,b) => (prefOf(b.k)-prefOf(a.k))||(a.k<b.k?-1:1));
    if(c.length){ const e=c[(seed+F.n)%c.length]; used.add(e.k); list.splice(Math.min(2,list.length),0,{k:e.k, slot:e.p, i:80, focus:1}); } } }catch(er){}
  if(type!=='mob' && type!=='cardio' && g.cardio){ const e=pickEx('cardio', used, seed); if(e){ used.add(e.k); list.push({k:e.k, slot:'cardio', i:90, fin:1}); } }
  if(g.mob && type!=='mob'){ [0,1].forEach(j => { const e=pickEx('mob', used, seed+j); if(e){ used.add(e.k); list.push({k:e.k, slot:'mob', i:95+j}); } }); }
  // 정한 시간에 맞추기: 뒤에서부터 빼되 첫 두 동작은 남겨요
  const total = () => list.reduce((a,x) => a+exMin(EXK[x.k], rx(EXK[x.k])), 0) + 5;
  const lim = (date===today() && tminToday()) || settings.minutes, keep = lim<=15 ? 2 : 3;
  while(total() > lim && list.length > keep){ const idx = list.map((x,j)=>j).reverse().find(j => j>=2 && (!list[j].fin || lim<=20)) ; if(idx==null) break; list.splice(idx,1); }
  return {type, name:day.n, items:list, min:Math.round(total()), lim};
}
function lastSets(k){ for(let i=S.logs.length-1;i>=0;i--){ const it=S.logs[i].items.find(x => x.k===k && x.sets.some(s => s.done)); if(it) return it.sets.filter(s => s.done && !s.drop); } return null; }
function amLastTest(k){ for(let i=S.logs.length-1;i>=0;i--){ const l=S.logs[i], it=l.items.find(x => x.k===k && x.sets.some(s => s.done)); if(it) return l.type==='test' ? it.sets.find(s => s.done) : null; } return null; }
function suggestKg(e){ const pg=e.w ? pgNow(e.k) : null; if(pg){ const low=isDeload(e.k) || condToday()===1 || soreToday()[e.g]===2, st=pg.kg>=20?2.5:1; return low ? Math.max(st, +(Math.round(pg.kg*.9/st)*st).toFixed(1)) : pg.kg; }
  const ls=lastSets(e.k); if(!ls || !e.w) return ''; const r=rx(e); let kg=Math.max(...ls.map(s => +s.kg||0)); if(!kg) return '';
  const tst=amLastTest(e.k); if(tst && +tst.kg>0 && +tst.reps>0){ const e1=amE1(+tst.kg, +tst.reps), w=amRound(e1/(1+((r.target||8)+2)/30));
    if(isDeload(e.k) || condToday()===1 || soreToday()[e.g]===2){ const st=w>=20?2.5:1; return Math.max(st, +(Math.round(w*.9/st)*st).toFixed(1)); } return w; }
  if(isDeload(e.k) || condToday()===1 || soreToday()[e.g]===2){ const st=kg>=20?2.5:1; return Math.max(st, +(Math.round(kg*.9/st)*st).toFixed(1)); }
  const hit=ls.length>=r.sets && ls.every(s => (+s.reps||0) >= r.target), st=kg>=20?2.5:1, fl=ls.map(s => s.rpe).filter(Boolean);
  if(hit && fl.length && fl.includes(3)) return kg; // 다 했지만 힘들었으면 한 번 더 같은 무게
  if(hit && fl.length>=2 && fl.every(v => v===1)) return +(kg + st*2).toFixed(1); // 다 쉬웠으면 두 칸
  return hit ? +(kg + st).toFixed(1) : kg; }
/* ---------- 다음에 살 덤벨·케틀벨: 내 기록으로 동작마다 지금 추천 무게(_suggestKg0, 가진 무게로 맞추기 전)와 가진 무게(gym.wkit)를 견줘 맞음/빈틈(위아래 15%+)/넘음(가장 무거운 것보다)을 보고, 표준 무게 중 여러 동작을 채우는 무게 순으로 사면 좋은 것 3개. "샀어요"는 gym.wkit에 더함. 앞으로 8주 +10% 어림도 ---------- */
function nxwData(){ const w=wkGet(), seen=new Set(), R=[];
  for(let i=S.logs.length-1;i>=0;i--){ const l=S.logs[i]; if(l.type==='test') continue; (l.items||[]).forEach(it => { const k=it.k; if(seen.has(k)) return; if(!(WK_DB.has(k)||WK_KB.has(k))) return; const e=EXK[k]; if(!e) return; seen.add(k);
    let raw=0; try{ raw=+_suggestKg0(e)||0; }catch(_){ } if(!(raw>0)) return; const t=WK_KB.has(k)||(k==='goblet'&&!w.db.length&&w.kb.length)?'kb':'db', own=t==='kb'?w.kb:w.db;
    const below=own.filter(x => x<=raw+1e-6).pop(), above=own.find(x => x>=raw-1e-6), O=t==='kb'?WK_KBO:WK_DBO;
    const ideal=O.reduce((b,x) => Math.abs(x-raw)<Math.abs(b-raw)?x:b, O[0]), fut=O.find(x => x>=raw*1.1-1e-6)||O[O.length-1];
    let st='ok'; if(!own.length) st='none'; else if(above==null) st='out'; else if(below==null) st='low'; else if(Math.abs(above-raw)>1e-6&&Math.abs(below-raw)>1e-6&&(above-below)/below>.15&&Math.min(above-raw,raw-below)/raw>.07) st='gap';
    R.push({k,n:e.n,t,raw:+raw.toFixed(1),below,above,ideal,fut,st}); }); if(seen.size>=16) break; }
  const need=R.filter(x => x.st==='out'||x.st==='gap'||x.st==='none'), buy=[], left=new Set(need.map(x => x.k));
  for(let r=0;r<3&&left.size;r++){ let best=null;
    ['db','kb'].forEach(t => { const O=t==='kb'?WK_KBO:WK_DBO, own=t==='kb'?w.kb:w.db; O.forEach(kg => { if(own.some(y => Math.abs(y-kg)<1e-6)||buy.some(b => b.t===t&&b.kg===kg)) return; let sc=0; const now=[], later=[];
      need.forEach(x => { if(x.t!==t||!left.has(x.k)) return; if(Math.abs(kg-x.raw)/x.raw<=.08){ sc+=x.st==='gap'?2:3; now.push(x.n); } else if(Math.abs(kg-x.fut)/x.fut<=.08){ sc+=1; later.push(x.n); } });
      if(sc&&(!best||sc>best.sc||(sc===best.sc&&kg<best.kg))) best={t,kg,sc,now,later}; }); });
    if(!best) break; buy.push(best); need.forEach(x => { if(best.now.includes(x.n)||best.later.includes(x.n)) left.delete(x.k); }); }
  return {w,R,buy}; }
function nxwCardHtml(){ const g=LS.get('wkit',null); const D=nxwData(); if(!D.R.length) return ''; if(!g && (settings.tier||0)>1) return '';
  const own=[D.w.db.length?`덤벨 ${D.w.db.join('·')}kg`:'',D.w.kb.length?`케틀벨 ${D.w.kb.join('·')}kg`:''].filter(Boolean).join(' / ');
  const SL={ok:['맞아요','ok'],gap:['사이가 멀어요','gap'],out:['더 무거운 게 필요해요','out'],low:['가장 가벼운 것보다 가벼워요','low'],none:['가진 무게 없음','out']};
  const rows=D.R.map(x => { const [lb,c]=SL[x.st]; return `<div class="nxw-r ${c}"><button class="link" data-move="${x.k}">${esc(x.n)}</button><span>지금 ${x.raw}kg</span><small>${x.st==='ok'?`${x.below===x.raw||x.above==null?x.below:x.above}kg로 맞춰요`:x.st==='gap'?`${x.below}kg와 ${x.above}kg 사이`:x.st==='out'&&x.below!=null?`가장 무거운 ${x.below}kg`:x.st==='low'?`${x.above}kg부터 있어요`:''}</small><em>${lb}</em></div>`; }).join('');
  const buy=D.buy.length?`<div class="nxw-buy"><b>사면 좋은 무게</b>${D.buy.map((c,i) => `<div class="nxw-b"><span class="nxw-kg">${c.kg}<small>kg</small></span><div class="grow"><b>${c.t==='kb'?'케틀벨':'덤벨 한 쌍'}</b><small>${c.now.length?`지금 ${c.now.slice(0,3).map(esc).join('·')}`:''}${c.now.length&&c.later.length?' · ':''}${c.later.length?`두어 달 뒤 ${c.later.slice(0,3).map(esc).join('·')}`:''}</small></div><a class="btn sm ghost" href="https://search.shopping.naver.com/search/all?query=${encodeURIComponent((c.t==='kb'?'케틀벨 ':'덤벨 ')+c.kg+'kg')}" target="_blank" rel="noopener">찾기</a><button class="btn sm" data-nxwbuy="${c.t}|${c.kg}">샀어요</button></div>`).join('')}</div>`
    :'<p class="small" style="margin:8px 0 0">지금 가진 무게로 하는 동작이 다 맞아요 👍</p>';
  return `<div class="card nxw-card"><div class="spread"><h2>🏋️ 다음에 살 덤벨 ${tip('내 기록으로 동작마다 지금 들면 좋을 무게를 계산해서, 가진 덤벨·케틀벨과 견줘요. 가장 무거운 것보다 무거워야 하거나, 위아래 무게 차이가 커서 딱 맞는 게 없으면 표시해요. 여러 동작을 한 번에 채우는 무게부터 추천하고, 두어 달 뒤(약 10% 무거워진다고 어림) 필요한 무게도 같이 봐요. 가진 무게는 동작 탭 "가진 무게"에서 바꿔요.')}</h2><button class="btn sm ghost" data-wkset>가진 무게</button></div>
    <p class="small muted" style="margin:4px 0 0">${own?`가진 것: ${esc(own)}`:'가진 무게를 적어 두면 더 정확해요.'}</p>${buy}<details class="nxw-d"><summary class="small">동작별로 보기 (${D.R.length})</summary><div class="nxw-list">${rows}</div></details></div>`; }
function nxwRedraw(){ const el=document.querySelector('.nxw-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=nxwCardHtml(); const n=w.firstElementChild; if(!n) return el.remove(); const op=el.querySelector('details')&&el.querySelector('details').open; if(op&&n.querySelector('details')) n.querySelector('details').open=true; n.querySelectorAll('[data-move]').forEach(b => b.onclick=() => openMove(b.dataset.move)); el.replaceWith(n); }
document.addEventListener('click', ev => { const t=ev.target; if(!t.closest) return; const b=t.closest('.nxw-card [data-nxwbuy]'); if(b){ const [ty,kg]=b.dataset.nxwbuy.split('|'), v=+kg, W=LS.get('wkit',{})||{}; const L=(W[ty]||[]).map(Number); if(!L.some(x => Math.abs(x-v)<1e-6)) L.push(v); W[ty]=L.sort((p,q) => p-q); LS.set('wkit',W); toast(`${ty==='kb'?'케틀벨':'덤벨'} ${v}kg를 가진 무게에 넣었어요`); return nxwRedraw(); } });
window.__nxw={data:nxwData, html:nxwCardHtml};
/* ---------- 가진 덤벨·케틀벨 무게: gym.wkit {db:[kg], kb:[kg]}. 고르면 추천 무게·세트 +/−가 가진 무게로만 움직여요(집에서 2.5kg 단위가 없을 때) ---------- */
const WK_DB=new Set('goblet dbbench dbrow dbpress lateral curl triext bulgarian'.split(' ')), WK_KB=new Set(['kbswing']);
const WK_DBO=[1,2,3,4,5,6,7,8,9,10,12,12.5,14,15,16,17.5,18,20,22.5,24,25,27.5,30,32.5,35,40], WK_KBO=[4,6,8,10,12,14,16,20,24,28,32];
function wkGet(){ const w=LS.get('wkit',{})||{}; return {db:(w.db||[]).map(Number).filter(x => x>0).sort((a,b) => a-b), kb:(w.kb||[]).map(Number).filter(x => x>0).sort((a,b) => a-b), pl:(w.pl||[]).map(Number).filter(x => x>0).sort((a,b) => b-a)}; }
function wkList(k){ const w=wkGet(); if(WK_KB.has(k)) return w.kb; if(WK_DB.has(k)) return w.db.length ? w.db : (k==='goblet' ? w.kb : []); return []; }
function wkSnap(k, kg, dir){ const L=wkList(k); if(!L.length) return null; kg=+kg||0;
  if(dir>0){ const u=L.find(x => x>kg+1e-6); return u==null ? L[L.length-1] : u; }
  if(dir<0){ const d=L.filter(x => x<kg-1e-6); return d.length ? d[d.length-1] : L[0]; }
  return L.reduce((b,x) => Math.abs(x-kg)<Math.abs(b-kg)-1e-6 ? x : b, L[0]); }
window.wkSnap=wkSnap; window.__wk={snap:wkSnap, sk:e => suggestKg(e), step:(i,j,d) => stepKg(i,j,d), start:p => startSession(p), S, EXK};
function plOk(k, kg){ const bar=wuBar(k); if(bar==null) return true; const r=platesFor(kg, bar); return !!r && r.rest<0.01; }
function plSnap(k, kg, dir){ if(wuBar(k)==null || !wkGet().pl.length) return null; kg=+kg||0; const bar=wuBar(k);
  if(dir){ for(let n=1;n<=160;n++){ const v=+(kg+dir*n*.25).toFixed(2); if(v<bar) return bar; if(plOk(k,v)) return v; } return null; }
  if(plOk(k,kg)) return kg; for(let n=1;n<=40;n++){ const lo=+(kg-n*.25).toFixed(2), hi=+(kg+n*.25).toFixed(2); if(lo>=bar && plOk(k,lo)) return lo; if(plOk(k,hi)) return hi; } return null; }
window.plSnap=plSnap;
const _suggestKg0=suggestKg;
/* 횟수 먼저 늘리기(이중 진행): 가진 무게로 다음 단계가 10% 넘게 무거우면, 지금 무게로 목표+3회를 모든 세트에서 채울 때까지 같은 무게를 추천해요 */
function dpInfo(e){ if(!e || !e.w || e.u!=='reps') return null; try{ if(pgNow(e.k)) return null; }catch(er){}
  const own=wkList(e.k).length || (wuBar(e.k)!=null && wkGet().pl.length); if(!own) return null;
  const ls=lastSets(e.k); if(!ls || !ls.length) return null; const last=Math.max(...ls.map(x => +x.kg||0)); if(!(last>0)) return null;
  const raw=+_suggestKg0(e)||0; if(!(raw>last)) return null; let nx=wkSnap(e.k, raw, 0); if(nx==null) nx=plSnap(e.k, raw, 0); if(nx==null || nx<=last) nx=wkSnap(e.k, last, 1) ?? plSnap(e.k, last, 1);
  if(nx==null || nx<=last || (nx-last)/last<=.1) return null; const top=(rx(e).target||8)+3, atLast=ls.filter(x => Math.abs((+x.kg||0)-last)<1e-6);
  if(atLast.length>=Math.max(2, rx(e).sets-1) && atLast.every(x => (+x.reps||0)>=top)) return null;
  return {kg:last, next:nx, top, pct:Math.round((nx/last-1)*100)}; }
function dpHint(e){ const d=dpInfo(e); return d ? ` <span class="dp-hint" title="가진 무게 사이가 멀어서, 무게 대신 횟수를 먼저 늘려요">⬆ ${d.next}kg는 ${d.pct}% 무거워요 · ${d.kg}kg로 세트마다 ${d.top}회 채우면 올려요</span>` : ''; }
window.dpInfo=dpInfo;
suggestKg=function(e){ const dp=dpInfo(e); if(dp) return dp.kg; const v=_suggestKg0(e); if(!e || !(+v>0)) return v; const sn=wkSnap(e.k, +v, 0); if(sn!=null) return sn; const ps=plSnap(e.k, +v, 0); return ps==null ? v : ps; };
function wkSummary(){ const w=wkGet(), f=a => a.length>4 ? `${a[0]}~${a[a.length-1]}kg ${a.length}개` : a.map(x => x+'kg').join('·');
  return [w.db.length?`덤벨 ${f(w.db)}`:'', w.kb.length?`케틀벨 ${f(w.kb)}`:'', w.pl.length?`원판 ${w.pl.join('·')}`:''].filter(Boolean).join(' · '); }
function wkSheet(){ const draw=sh => { const w=wkGet(), on=(t,x) => w[t].some(y => Math.abs(y-x)<1e-6);
    const extra=t => w[t].filter(x => !(t==='db'?WK_DBO:WK_KBO).some(y => Math.abs(y-x)<1e-6));
    const chips=(t,O) => [...O, ...extra(t)].sort((a,b) => a-b).map(x => `<button class="chip ${on(t,x)?'on':''}" data-wk="${t}|${x}">${x}</button>`).join('');
    const ks=[...WK_DB, ...WK_KB].filter(k => EXK[k] && tierOK(EXK[k]) && wkList(k).length).concat(w.pl.length?[...BAR_MOVES].filter(k => EXK[k] && tierOK(EXK[k])):[]);
    $('#wkBody',sh).innerHTML=`<h3>덤벨 <small class="muted">(한 개 무게, kg)</small></h3><div class="chips wk-chips">${chips('db',WK_DBO)}</div>
      <div class="row wk-adj"><span class="small muted">조절식이면</span><input type="number" id="wkMin" placeholder="최소" min="1" max="60" step="0.5" aria-label="최소 kg"><span class="small">~</span><input type="number" id="wkMax" placeholder="최대" min="1" max="60" step="0.5" aria-label="최대 kg"><select id="wkStep" aria-label="간격"><option value="1">1kg씩</option><option value="2">2kg씩</option><option value="2.5" selected>2.5kg씩</option><option value="5">5kg씩</option></select><button class="btn sm" id="wkFill">채우기</button></div>
      <h3>케틀벨 <small class="muted">(kg)</small></h3><div class="chips wk-chips">${chips('kb',WK_KBO)}</div>
      ${settings.tier>=2?`<h3>바벨 원판 <small class="muted">(가진 크기, 한 쌍 넘게 있다고 볼게요)</small></h3><div class="chips wk-chips">${PLATES.map(([x]) => `<button class="chip ${on('pl',x)?'on':''}" data-wk="pl|${x}">${x}</button>`).join('')}</div>`:''}
      <p class="small ${ks.length?'':'muted'}" style="margin:12px 0 0">${ks.length?`맞춰지는 동작: ${ks.map(k => esc(EXK[k].n)).join(', ')}`:'아직 고른 무게가 없어요. 고르지 않으면 지금처럼 2.5kg 단위로 추천해요.'}</p>`;
    $('#wkFill',sh).onclick = () => { const a=+$('#wkMin',sh).value, b=+$('#wkMax',sh).value, st=+$('#wkStep',sh).value||2.5; if(!(a>0&&b>=a&&b<=80)) return toast('최소·최대 무게를 넣어 주세요');
      const W=LS.get('wkit',{})||{}, L=new Set((W.db||[]).map(Number)); for(let x=a;x<=b+1e-6;x+=st) L.add(+x.toFixed(1)); W.db=[...L].sort((p,q) => p-q).slice(0,40); LS.set('wkit',W); draw(sh); toast(`덤벨 ${a}~${b}kg을 넣었어요`); }; };
  openSheet(`<h2>가진 덤벨·케틀벨${settings.tier>=2?'·원판':''} 무게</h2><p class="sub">고른 무게만 추천하고, 세트의 무게 +/− 단추도 가진 무게 사이로만 움직여요. 이 기기에만 저장해요.</p><div id="wkBody"></div>
    <div class="foot"><button class="btn" id="wkClr">모두 지우기</button><button class="btn primary" id="wkOk">확인</button></div>`, sh => { draw(sh);
    sh.addEventListener('click', ev => { const b=ev.target.closest('[data-wk]'); if(!b) return; const [t,x]=b.dataset.wk.split('|'), v=+x, W=LS.get('wkit',{})||{}, L=(W[t]||[]).map(Number);
      const i=L.findIndex(y => Math.abs(y-v)<1e-6); if(i>=0) L.splice(i,1); else L.push(v); W[t]=L.sort((p,q) => p-q); LS.set('wkit',W); draw(sh); if(t==='pl' && W.pl.length && !W.pl.includes(1.25) && !W.pl.includes(2.5)) toast('작은 원판이 없으면 무게를 크게 올려야 해요'); });
    $('#wkClr',sh).onclick = () => { LS.set('wkit',{}); draw(sh); };
    $('#wkOk',sh).onclick = () => { closeSheet(); render(); }; }); }
window.wkSheet=wkSheet;
document.addEventListener('click', ev => { if(ev.target.closest('[data-wkset]')) wkSheet(); });
/* 가볍게 하는 주(디로드): gym.deload {k: 끝나는 날} */
const isDeload = k => { const d=LS.get('deload',{})[k]; return !!d && d>=today(); };
const bw = () => +settings.weight || 65;
function setVolume(e, s){ if(!s.done || e.u!=='reps') return 0; const kg=e.w?(+s.kg||0):bw()*.6; return kg*(+s.reps||0); }
function sessionStats(sess){ let vol=0, kcal=0;
  sess.items.forEach(it => { const e=EXK[it.k]; const done=it.sets.filter(s => s.done); done.forEach(s => vol+=setVolume(e, s));
    const mins = e.u==='min' ? done.reduce((a,s) => a+(+s.reps||0), 0) : done.length*((e.u==='sec'?(+done[0]?.reps||40):30)+G().rest*.5)/60; kcal += e.met*bw()*mins/60; });
  const dur = sess.end ? Math.round((sess.end-sess.start)/60000) : Math.round((Date.now()-sess.start)/60000);
  return {vol:Math.round(vol), kcal:Math.round(kcal), dur, sets:sess.items.reduce((a,it) => a+it.sets.filter(s => s.done).length, 0)};
}
const e1rm = (kg, reps) => kg*(1+reps/30);

/* ---------- 탭 ---------- */
const TABS = [['today','오늘','today'],['sport','종목','sport'],['moves','동작','moves'],['plan','일정','plan'],['food','식단','food'],['record','기록','record'],['link','연결','link']];
function renderTabs(){
  $('#tabsTop').innerHTML = TABS.map(([k,n]) => `<button data-go="${k}" class="${S.tab===k?'on':''}">${n}</button>`).join('');
  $('#tabsBottom').innerHTML = TABS.map(([k,n,i]) => `<button data-go="${k}" class="${S.tab===k?'on':''}">${ico(i)}<span>${n}</span></button>`).join('');
}
function go(tab){ if(!TABS.some(t=>t[0]===tab)) tab='today'; S.tab=tab; $$('.view').forEach(v => v.classList.toggle('on', v.id==='v-'+tab)); renderTabs(); render(tab); if(location.hash!=='#'+tab) history.replaceState(null, '', '#'+tab); scrollTo({top:0}); }
document.addEventListener('click', e => { const g=e.target.closest('[data-go]'); if(g){ e.preventDefault(); go(g.dataset.go); } });
function render(tab=S.tab){ ({today:renderToday, sport:renderSport, moves:renderMoves, plan:renderPlan, food:renderFood, record:renderRecord, link:renderLink})[tab](); try{ ctTidy(tab); }catch(e){ console.warn(e); } }
/* ---------- 카드 정리: 오늘·일정·식단·기록 탭에서 안 쓰는 카드를 숨기고, 맨 아래에서 다시 보이기(제목 h2 글자로 기억, 첫 카드는 숨길 수 없음) */
const CT_TABS={today:'오늘', plan:'일정', food:'식단', record:'기록'}; let CT_EDIT='';
function ctTitle(c){ const h=c.querySelector('h2'); return h?[...h.childNodes].filter(n => n.nodeType===3).map(n => n.textContent).join('').trim():''; }
function ctCards(v){ const seen=new Set(); return [...v.querySelectorAll(':scope > .card, :scope > .grid2 .card, :scope > div > .card')].filter(c => { if(c.closest('.ct-bar')) return false; const t=ctTitle(c); if(!t||seen.has(t)) return false; seen.add(t); c.dataset.ct=t; return true; }); }
function ctHidden(tab){ const h=LS.get('hideCards',{}); return Array.isArray(h[tab])?h[tab]:[]; }
function ctSet(tab,list){ const h=LS.get('hideCards',{}); h[tab]=list.slice(0,60); if(!list.length) delete h[tab]; LS.set('hideCards',h); }
function ctOrder(tab){ const o=LS.get('cardOrder',{}); return Array.isArray(o[tab])?o[tab]:[]; }
function ctOrderSet(tab,list){ const o=LS.get('cardOrder',{}); if(list&&list.length) o[tab]=list.slice(0,80); else delete o[tab]; LS.set('cardOrder',o); }
/* 카드 순서: 저장한 제목 순서대로 같은 부모 안에서 다시 놓기(저장에 없는 새 카드는 원래 바로 앞 카드 뒤에) */
function ctApply(v,cards,order){ if(!order.length) return; const idx=new Map(order.map((t,i) => [t,i])), groups=new Map();
  cards.forEach(c => { const p=c.parentElement; if(!groups.has(p)) groups.set(p,[]); groups.get(p).push(c); });
  groups.forEach((G,p) => { if(G.length<2) return; let last=-1, k=0; const K=G.map(c => { const i=idx.get(c.dataset.ct); if(i!=null){ last=i; k=0; return i; } k++; return last+k*.001; });
    const S2=G.map((c,i) => [c,K[i],i]).sort((a,b) => a[1]-b[1]||a[2]-b[2]).map(x => x[0]); if(S2.every((c,i) => c===G[i])) return;
    const mk=document.createComment('ct'); p.insertBefore(mk,G[0]); S2.forEach(c => p.insertBefore(c,mk)); mk.remove(); });
  const nav=v.querySelector('.rc-nav'); if(nav){ const pos=el => { const c=document.getElementById(el.dataset.rcgo); return c?[...v.querySelectorAll('[data-ct]')].indexOf(c):999; }; [...nav.children].sort((a,b) => pos(a)-pos(b)).forEach(b => nav.append(b)); } }
function ctTidy(tab){ if(!CT_TABS[tab]) return; const v=$('#v-'+tab); if(!v) return; v.querySelector('.ct-bar')?.remove();
  let cards=ctCards(v); if(cards.length<4) return; const hid=ctHidden(tab), edit=CT_EDIT===tab, first=cards[0], ord=ctOrder(tab);
  if(ord.length){ ctApply(v,cards,ord); cards=[...v.querySelectorAll('[data-ct]')].filter(c => cards.includes(c)); }
  cards.forEach(c => { const t=c.dataset.ct, off=hid.includes(t)&&c!==first; c.classList.toggle('ct-hid', off&&!edit); c.classList.toggle('ct-off', off&&edit); c.classList.toggle('ct-ed', edit); c.querySelector(':scope > .ct-tools')?.remove();
    if(edit){ const w=document.createElement('div'); w.className='ct-tools';
      const sib=[...c.parentElement.children].filter(x => x.dataset && x.dataset.ct), j=sib.indexOf(c);
      w.innerHTML=`${j>0?`<button type="button" class="ct-mv" data-ctmv="-1" data-ctname="${esc(t)}" aria-label="위로: ${esc(t)}">↑</button>`:''}${j<sib.length-1?`<button type="button" class="ct-mv" data-ctmv="1" data-ctname="${esc(t)}" aria-label="아래로: ${esc(t)}">↓</button>`:''}${c!==first?`<button type="button" class="ct-x" data-ctx="${esc(t)}" aria-label="${off?'다시 보이기: ':'숨기기: '}${esc(t)}">${off?'↺ 보이기':'✕ 숨기기'}</button>`:''}`;
      if(w.children.length) c.prepend(w); } });
  v.querySelectorAll('[data-rcgo]').forEach(b => { const c=document.getElementById(b.dataset.rcgo); b.hidden=!!(c&&c.classList.contains('ct-hid')); });
  const live=hid.filter(t => cards.some(c => c.dataset.ct===t && c!==first));
  const bar=document.createElement('div'); bar.className='ct-bar';
  bar.innerHTML=edit?`<b>카드 정리 중</b><small>↑↓로 순서를 바꾸고, 안 보는 카드는 ✕로 숨기세요. 숨긴 카드는 흐리게 보여요.</small><button class="btn sm" data-ctdone="${tab}">다 했어요</button>${ord.length?`<button class="btn sm ghost" data-ctreset="${tab}">순서 처음대로</button>`:''}`
    :`<button class="btn sm ghost" data-ctedit="${tab}">🧹 카드 정리</button>${live.length?`<small>숨긴 카드 ${live.length}개</small><div class="ct-chips">${live.map(t => `<button class="chip" data-ctshow="${esc(t)}">↺ ${esc(t)}</button>`).join('')}</div>`:`<small>카드 ${cards.length}개 · 안 보는 카드는 숨길 수 있어요</small>`}`;
  v.append(bar); }
document.addEventListener('click', e => { const t=e.target.closest('[data-ctx],[data-ctedit],[data-ctdone],[data-ctshow],[data-ctmv],[data-ctreset]'); if(!t) return; const tab=S.tab; if(!CT_TABS[tab]) return; e.preventDefault(); e.stopPropagation();
  if(t.dataset.ctmv){ const v=$('#v-'+tab), c=[...v.querySelectorAll('[data-ct]')].find(x => x.dataset.ct===t.dataset.ctname); if(!c) return; const sib=[...c.parentElement.children].filter(x => x.dataset && x.dataset.ct), j=sib.indexOf(c), o=sib[j+(+t.dataset.ctmv)]; if(!o) return;
    if(+t.dataset.ctmv<0) c.parentElement.insertBefore(c,o); else c.parentElement.insertBefore(o,c); ctOrderSet(tab,[...v.querySelectorAll('[data-ct]')].map(x => x.dataset.ct)); ctTidy(tab); c.scrollIntoView({block:'center',behavior:'smooth'}); return; }
  if(t.dataset.ctreset){ ctOrderSet(tab,null); render(tab); toast('카드 순서를 처음대로 돌렸어요'); return; }
  if(t.dataset.ctedit){ CT_EDIT=tab; ctTidy(tab); $('#v-'+tab+' .ct-bar')?.scrollIntoView({block:'nearest'}); scrollTo({top:0,behavior:'smooth'}); return; }
  if(t.dataset.ctdone){ CT_EDIT=''; ctTidy(tab); const n=ctHidden(tab).length; toast(n?`카드 ${n}개를 숨겼어요. 맨 아래에서 다시 볼 수 있어요`:'모든 카드를 보여 줘요'); return; }
  const name=t.dataset.ctx||t.dataset.ctshow, hid=ctHidden(tab), i=hid.indexOf(name);
  if(t.dataset.ctshow!=null){ if(i>=0) hid.splice(i,1); ctSet(tab,hid); ctTidy(tab); const c=[...$('#v-'+tab).querySelectorAll('[data-ct]')].find(x => x.dataset.ct===name); if(c){ c.scrollIntoView({block:'center',behavior:'smooth'}); c.classList.add('rc-flash'); setTimeout(() => c.classList.remove('rc-flash'),1200); } return; }
  if(i>=0) hid.splice(i,1); else hid.push(name); ctSet(tab,hid); ctTidy(tab); }, true);
[['today','renderToday'],['plan','renderPlan'],['food','renderFood'],['record','renderRecord']].forEach(([t,n]) => { const o={renderToday,renderPlan,renderFood,renderRecord}[n]; const w=function(){ const r=o.apply(this,arguments); try{ ctTidy(t); }catch(e){} return r; };
  if(n==='renderToday') renderToday=w; else if(n==='renderPlan') renderPlan=w; else if(n==='renderFood') renderFood=w; else renderRecord=w; });
window.__ct={tidy:ctTidy, hidden:ctHidden, set:ctSet, order:ctOrder, setOrder:ctOrderSet, edit:t => { CT_EDIT=t||''; ctTidy(S.tab); }};
function renderTheme(){ const d=document.documentElement.dataset.theme==='dark'; $('#themeBtn').innerHTML = ico(d?'sun':'moon'); }
$('#themeBtn').onclick = () => { const d=document.documentElement.dataset.theme==='dark'?'light':'dark'; document.documentElement.dataset.theme=d; try{localStorage.setItem('nook-theme', d)}catch(e){} renderTheme(); render(); };
addEventListener('nook-theme', () => { renderTheme(); render(); }); // 기기 설정은 따르지 않고 누크 테마(기본 라이트)를 따라요
const tierName = () => D.TIERS[settings.tier].name;
const exTip = e => `${e.cue.join(' ')} 주의: ${e.warn}`;

/* ---------- 오늘 ---------- */
function renderToday(){
  const v=$('#v-today'), t=today();
  if(S.session && S.session.date!==t && !S.session.items.some(it => it.sets.some(s => s.done))) { S.session=null; saveSession(); }
  if(S.session) return renderSession(v);
  const type=todayType(), done=S.logs.filter(l => l.date===t), plan=buildPlan(type||'mob'), st=weekStats(), tsp=todaySports();
  const food=foodTotals(t), tg=targets();
  v.innerHTML = `<div class="hello"><h1>${fmtDay(t)}</h1><p>${type?`오늘은 <b>${esc(D.DAYS[type].n)}</b> 날이에요. ${esc(tierName())} 기구로 ${plan.min}분 짜 두었어요.`:tsp.length?'':'오늘은 쉬는 날이에요. 가볍게 몸을 풀면 내일 운동이 더 잘 돼요.'}${tsp.length?` 오늘은 <b>${tsp.map(k => esc(SPK[k].n)).join('·')}</b> 연습도 있어요.`:''}</p></div>
  ${awyTodayHtml()}${r5TodayHtml()}${cycTodayHtml()}${hbCardHtml()}<div class="grid2"><div>
    <div class="card">
      <div class="spread"><h2>${type?'오늘의 운동':'가벼운 스트레칭'} ${tip(`목표 "${G().n}", 수준 "${lvl().n}", 기구 "${tierName()}", 운동 시간 ${settings.minutes}분에 맞춰 골랐어요. 같은 주에는 같은 동작이 나오고, 지난번 기록을 보고 무게를 조금씩 올려 드려요.`)}</h2><span class="tag acc">${plan.min}분</span></div>
      ${readyHtml(plan)}
      ${condHtml()}
      ${sleepHtml()}
      ${painHtml()}
      ${quietHtml()}
      ${type?tminHtml(plan):''}
      ${awayHtml()}
      ${loadTodayLine()}${rhrTodayLine()}
      ${done.length?`<p class="small" style="margin:0 0 10px;color:var(--ok)">${ico('check')} 오늘 ${done.length}번 운동했어요. 더 해도 좋아요.</p>`:''}
      <ol class="plan">${(prHint.n=0,'')}${plan.items.map((x,j) => { const e=EXK[x.k], r=rx(e), kg=suggestKg(e); return `<li><span class="pn">${j+1}</span><div class="grow"><b>${esc(e.n)}</b><small>${D.GROUPS[e.g]} · ${r.sets>1?`${r.sets}세트 × `:''}${r.lo?`${r.lo}~`:''}${r.target}${r.unit}${kg?` · ${kg}kg 추천${isDeload(x.k)||condToday()===1?' (가볍게)':''}`:''}${x.fin?' · 마무리':''}${x.focus?' · <span class="pg-tag fcs-tag">집중 부위</span>':''}${r.pg?` · <span class="pg-tag">프로그램 ${r.pg}주차</span>`:''}${prHint(e,kg,r)}${dpHint(e)}</small>${amDueToday(x.k)?`<button class="pg-tag due" data-amnow="${x.k}">${amList(x.k).length?'다시 재 볼 때예요':'오늘 실력 재 보기'} ›</button>`:''}</div>
        <button class="btn sm ghost" data-swap="${x.i}" data-k="${x.k}" data-slot="${x.slot}" data-tip="같은 부위의 다른 동작으로 바꿔요." aria-label="${esc(e.n)} 다른 동작으로 바꾸기">${ico('swap')}</button><button class="btn sm ghost" data-move="${x.k}" aria-label="${esc(e.n)} 동작 보기">${ico('moves')}</button></li>`; }).join('')}${tsp.map(k => { const sp=SPK[k]; return `<li><span class="pn sp">${spIco(k)}</span><div class="grow"><b>${esc(sp.n)} 연습</b><small>${esc(sp.drills[0].n)} · 카메라 자세 분석</small></div><button class="btn sm ghost" data-qsp="${k}" aria-label="${esc(sp.n)} 보기">${ico('cam')}</button></li>`; }).join('')}</ol>
      <div class="row" style="margin-top:14px">${type||tsp.length?`<button class="btn primary" id="goBtn" data-tip="시범을 보며 카메라로 따라 하면 횟수를 세고, 세트가 끝나면 쉬는 시간 뒤 다음 세트로 저절로 넘어가요. 끝나면 기록도 저절로 저장돼요.">${ico('play')}오늘 운동하기</button>`:''}<button class="btn ${type||tsp.length?'':'primary'}" id="startBtn" data-tip="카메라 없이 세트마다 직접 체크하며 해요.">${ico('check')}직접 체크하며 하기</button>${type?`<button class="btn" id="warmBtn" data-tip="오늘 운동에 맞춘 3분 준비 운동을 따라 해요. 끝나면 바로 오늘 운동으로 이어져요.">${ico('flame')}준비 운동 3분</button>`:''}<button class="btn" id="emomBtn" data-tip="맨몸 동작 2~4개를 1분마다 바꿔 가며, 매 분 정한 횟수를 하고 남은 시간은 쉬어요. 시간 없는 날 짧고 굵게.">${ico('flame')}서킷 EMOM</button><button class="btn" data-go="plan">${ico('plan')}일정 바꾸기</button>${type&&plan.items.length?`<button class="btn ghost" id="planImg" data-tip="오늘 동작·세트·추천 무게를 한 장 이미지로 저장해요. 잠금 화면이나 헬스장에서 보기 좋아요.">${ico('download')}이미지로 저장</button>`:''}${!type?`<button class="btn ghost" id="forceBtn" data-tip="쉬는 날이지만 운동하고 싶을 때 눌러요. 이번 주 순서의 다음 운동을 보여 줘요.">그래도 운동하기</button>`:''}</div>
    </div>
    <div class="card"><h2>이번 주 ${tip('월요일부터 오늘까지 합계예요. 운동량은 들어 올린 무게 × 횟수의 합이고, 맨몸 동작은 체중의 60%로 계산해요.')}</h2>
      <div class="stats"><div class="stat"><small>운동</small><b>${st.n}<em>/${settings.days.length}회</em></b></div><div class="stat"><small>시간</small><b>${st.min}<em>분</em></b></div><div class="stat"><small>운동량</small><b>${num(st.vol)}<em>kg</em></b></div><div class="stat"><small>리그</small><b style="font-size:16px">${esc(LG_TIERS[lgState().tier])}</b></div></div>
      <div class="weekdots">${[0,1,2,3,4,5,6].map(i => { const d=addDays(weekStart(t), i), wd=parseYmd(d).getDay(), did=S.logs.some(l => l.date===d), pl=settings.days.includes(wd); return `<span class="${did?'did':''} ${pl?'pl':''} ${d===t?'now':''}"><small>${WD[wd]}</small><i>${did?ico('check'):''}</i></span>`; }).join('')}</div>
    </div>
    ${recoveryCardHtml(plan)}
    ${bagCardHtml(plan, type, tsp)}
    ${wxCardHtml()}
  </div><div>
    <div class="card"><div class="spread"><h2>오늘 먹은 것</h2><button class="btn sm" data-go="food">${ico('plus')}적기</button></div>
      ${macroBars(food, tg, true)}</div>
    ${routinesCardHtml()}
    ${rlbCardHtml()}
    ${pprCardHtml()}${rcmCardHtml()}
    ${chalCardHtml()}
    ${mobCardHtml()}
    ${snkCardHtml()}
    ${stCardHtml()}
    ${wlkCardHtml()}${cmtCardHtml()}
    ${brCardHtml()}${pmrCardHtml()}
    ${sgCardHtml(plan, type, tsp)}
    ${toolsHtml()}
    ${chlCardHtml()}${bngCardHtml()}${dceCardHtml()}${thdCardHtml()}
    ${wkgCardHtml()}${streakCardHtml()}
    ${sportTodayCard()}
    ${tbkCardHtml()}
    ${mythCardHtml()}
    ${linkTodayCard()}
    ${roomCard()}
  </div></div>`;
  bindRoomCard(v); chlLoad(); bindRoutines(v, plan); $$('[data-mob]',v).forEach(b => b.onclick = () => mobRun(b.dataset.mob)); $$('[data-br]',v).forEach(b => b.onclick = () => brRun(b.dataset.br)); $$('[data-sn]',v).forEach(b => b.onclick = () => snRun(b.dataset.sn)); $$('[data-rp]',v).forEach(b => b.onclick = () => rpRun(b.dataset.rp)); $$('[data-bs]',v).forEach(b => b.onclick = () => bsRun(b.dataset.bs)); { const tt=$('.tool-tabs .on',v); tt && (tt.parentNode.scrollLeft=Math.max(0, tt.offsetLeft-tt.parentNode.offsetLeft-40)); } $$('[data-tool]',v).forEach(b => b.onclick = () => { settings.toolTab=b.dataset.tool; saveSettings(); const y=window.scrollY; renderToday(); window.scrollTo(0, y); }); $$('[data-pk]',v).forEach(b => b.onclick = () => pkRun(b.dataset.pk)); $$('[data-gt]',v).forEach(b => b.onclick = () => gtRun(b.dataset.gt)); $$('[data-rom]',v).forEach(b => b.onclick = () => romRun(...b.dataset.rom.split(':'))); $$('[data-jp]',v).forEach(b => b.onclick = () => jpRun()); $$('[data-ag]',v).forEach(b => b.onclick = () => b.dataset.ag==='react'?rtRun():agRun(b.dataset.ag)); bindChal(v);
  $('#startBtn',v).onclick = () => startSession(plan);
  $('#emomBtn',v) && ($('#emomBtn',v).onclick = openEmom);
  $('#warmBtn',v) && ($('#warmBtn',v).onclick = () => warmUp(plan, () => ($('#goBtn')||$('#startBtn')).click()));
  $('#planImg',v) && ($('#planImg',v).onclick = () => planImg(plan));
  $('#goBtn',v) && ($('#goBtn',v).onclick = () => startGuided(type?plan:{type:'sport', name:tsp.map(k => SPK[k].n).join('·')+' 연습', items:[]}, tsp));
  $('#forceBtn',v) && ($('#forceBtn',v).onclick = () => { const sp=split(), n=weekLogs().filter(l => l.type!=='mob' && l.type!=='sport').length; startSession(buildPlan(sp[n % sp.length])); });
  $('#setupBtn',v).onclick = openSetup;
  bindPlanButtons(v);
}
/* ---------- 내 루틴: 자주 하는 동작 묶음 저장(gym.routines [{id,name,items:[k],used,last}]) → 한 번에 시작 ---------- */
S.routines=LS.get('routines', []);
const saveRoutines = () => LS.set('routines', S.routines);
function rtPlan(r){ return {type:'custom', name:r.name, items:r.items.filter(k => EXK[k]).map(k => ({k}))}; }
function rtMin(r){ return Math.round(r.items.filter(k => EXK[k]).reduce((a,k) => { const e=EXK[k], x=rx(e); return a+(e.u==='min'?x.target:x.sets*(e.u==='sec'?1.2:1.6)+ (x.sets-1)*1.3); }, 0)); }
function routinesCardHtml(){ const L=[...S.routines].sort((a,b) => (b.last||'').localeCompare(a.last||'') || (b.used||0)-(a.used||0));
  return `<div class="card rt-card"><div class="spread"><h2>내 루틴 ${tip('자주 하는 동작 묶음을 저장해 두면 한 번에 시작해요. 무게와 횟수는 지난 기록을 보고 저절로 제안해요.')}</h2><div class="row" style="gap:6px"><button class="btn sm ghost" id="rtImp" data-tip="친구가 보낸 루틴 코드를 붙여 넣어 가져와요.">코드로 가져오기</button><button class="btn sm" id="rtNew">${ico('plus')}만들기</button></div></div>
    ${L.length?`<div class="list">${L.map(r => `<div class="li rt-li"><div class="grow"><b>${esc(r.name)}</b><small>${r.items.filter(k => EXK[k]).length}동작 · 약 ${rtMin(r)}분${r.used?` · ${r.used}번 함`:''}</small><small class="rt-mv">${r.items.filter(k => EXK[k]).map(k => esc(EXK[k].n)).join(' · ')}</small></div>
      <button class="btn sm primary" data-rtgo="${r.id}" aria-label="${esc(r.name)} 시작">${ico('play')}</button><button class="btn sm ghost" data-rted="${r.id}" aria-label="${esc(r.name)} 고치기">고치기</button></div>`).join('')}</div>`
    :`<p class="small muted" style="margin:0 0 10px">자주 하는 동작을 묶어 두면 버튼 하나로 시작해요.</p><div class="row" style="gap:6px"><button class="btn sm" id="rtToday">오늘의 운동 저장</button>${S.logs.some(l => l.type!=='sport'&&(l.items||[]).length)?'<button class="btn sm" id="rtLast">최근 운동 저장</button>':''}</div>`}</div>`; }
/* ---------- 루틴 견주기: 오늘 계획·내 루틴 둘을 골라 동작 수·세트·시간(exMin)·부위별 세트(D.GROUPS)·밀기 대 당기기·하체 대 상체·한쪽에만 있는 동작을 나란히. gym.rcm {a,b} ---------- */
function rcmStat(src){ const it=pprItems(src), G={}; let sets=0, min=5, push=0, pull=0, low=0, up=0;
  it.ks.forEach(k => { const e=EXK[k], r=rx(e), n=e.u==='min'?1:(r.sets||0); sets+=e.u==='min'?0:n; min+=exMin(e,r); G[e.g]=(G[e.g]||0)+n;
    if(e.p==='push'||e.p==='shoulder') push+=n; if(e.p==='pull') pull+=n; if(['squat','hinge','lunge'].includes(e.p)) low+=n; if(['push','pull','shoulder','arm'].includes(e.p)) up+=n; });
  return {name:it.name, ks:it.ks, sets, min:Math.round(min), G, push, pull, low, up}; }
function rcmCardHtml(){ const srcs=[['plan','오늘 계획']].concat(S.routines.map(r => [r.id, r.name])); if(srcs.length<2) return '';
  const g=LS.get('rcm',{}); let a=srcs.some(x => x[0]===g.a)?g.a:srcs[0][0], b=srcs.some(x => x[0]===g.b)?g.b:(srcs.find(x => x[0]!==a)||srcs[1])[0];
  const A=rcmStat(a), B=rcmStat(b), sel=(id,v) => `<select id="${id}" data-native aria-label="견줄 루틴" style="width:100%">${srcs.map(([k,n]) => `<option value="${esc(k)}" ${k===v?'selected':''}>${esc(n)}</option>`).join('')}</select>`;
  const gs=Object.keys(D.GROUPS).filter(k => A.G[k]||B.G[k]), mx=Math.max(1,...gs.map(k => Math.max(A.G[k]||0,B.G[k]||0)));
  const onlyA=A.ks.filter(k => !B.ks.includes(k)), onlyB=B.ks.filter(k => !A.ks.includes(k));
  const ratio=x => x.pull?(x.push/x.pull).toFixed(1):x.push?'밀기만':'-';
  const notes=[]; const dm=B.min-A.min, ds=B.sets-A.sets;
  if(Math.abs(dm)>=5) notes.push(`B가 약 ${Math.abs(dm)}분 ${dm>0?'길어요':'짧아요'}`); if(Math.abs(ds)>=3) notes.push(`세트는 B가 ${Math.abs(ds)}개 ${ds>0?'많아요':'적어요'}`);
  [[A,'A'],[B,'B']].forEach(([x,n]) => { if(x.push>=4&&x.pull===0) notes.push(`${n}는 밀기만 있고 당기기가 없어요. 로우·풀업을 하나 넣으면 어깨에 좋아요`); else if(x.pull&&x.push/x.pull>=2) notes.push(`${n}는 밀기가 당기기의 ${ratio(x)}배예요`); });
  gs.forEach(k => { const x=A.G[k]||0, y=B.G[k]||0; if(!x&&y>=3) notes.push(`A에는 ${D.GROUPS[k]} 운동이 없어요`); else if(!y&&x>=3) notes.push(`B에는 ${D.GROUPS[k]} 운동이 없어요`); });
  const col=(x,lab) => `<div class="rcm-col"><span class="rcm-tag ${lab}">${lab.toUpperCase()}</span><div class="rcm-n"><b>${x.ks.length}</b><small>동작</small></div><div class="rcm-n"><b>${x.sets}</b><small>세트</small></div><div class="rcm-n"><b>${x.min}</b><small>분</small></div></div>`;
  return `<div class="card rcm-card"><div class="spread"><h2>⚖️ 루틴 견주기 ${tip('오늘 계획과 저장한 루틴 중 두 개를 골라 나란히 봐요. 세트·시간은 지금 목표(세트·횟수·쉬는 시간) 기준 어림이에요. 부위별 세트는 동작의 주 부위로만 셌어요. 밀기(가슴·어깨) 대 당기기(등) 세트가 비슷하면 어깨 균형에 좋아요.')}</h2></div>
    <div class="rcm-sel"><label><span class="rcm-tag a">A</span>${sel('rcmA',a)}</label><label><span class="rcm-tag b">B</span>${sel('rcmB',b)}</label></div>
    <div class="rcm-top">${col(A,'a')}${col(B,'b')}</div>
    ${gs.length?`<div class="rcm-g">${gs.map(k => { const x=A.G[k]||0, y=B.G[k]||0; return `<div class="rcm-gr"><span>${esc(D.GROUPS[k])}</span><div class="rcm-bars"><i class="a" style="width:${x/mx*100}%"></i><i class="b" style="width:${y/mx*100}%"></i></div><small>${x} · ${y}</small></div>`; }).join('')}</div>`:''}
    <div class="rcm-meta small"><span>밀기:당기기 A ${A.push}:${A.pull} · B ${B.push}:${B.pull}</span><span>하체:상체 A ${A.low}:${A.up} · B ${B.low}:${B.up}</span></div>
    ${onlyA.length||onlyB.length?`<div class="rcm-only">${onlyA.length?`<div><span class="rcm-tag a">A만</span>${onlyA.map(k => `<button class="chip" data-move="${k}">${esc(EXK[k].n)}</button>`).join('')}</div>`:''}${onlyB.length?`<div><span class="rcm-tag b">B만</span>${onlyB.map(k => `<button class="chip" data-move="${k}">${esc(EXK[k].n)}</button>`).join('')}</div>`:''}</div>`:'<p class="small muted" style="margin:8px 0 0">두 루틴의 동작이 같아요.</p>'}
    ${notes.length?`<ul class="rcm-notes">${notes.slice(0,4).map(t => `<li>${esc(t)}</li>`).join('')}</ul>`:''}</div>`; }
function rcmRedraw(){ const el=document.querySelector('.rcm-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=rcmCardHtml(); const n=w.firstElementChild; if(!n) return el.remove(); el.replaceWith(n); }
document.addEventListener('change', ev => { const t=ev.target; if(t.id!=='rcmA'&&t.id!=='rcmB') return; const g=LS.get('rcm',{}); g[t.id==='rcmA'?'a':'b']=t.value; LS.set('rcm',g); setTimeout(rcmRedraw); });
document.addEventListener('click', ev => { const b=ev.target.closest&&ev.target.closest('.rcm-card [data-move]'); if(b&&!b.onclick) openMove(b.dataset.move); });
window.__rcm={stat:rcmStat, html:rcmCardHtml};
/* ---------- 종이 기록지: 오늘 계획이나 내 루틴을 A4 한 장 기록표로 인쇄(또는 PDF 저장). 폰 없이 헬스장에서 적고 나중에 '지난 운동 적기'로 옮겨요. gym.ppr {src,n,ink} ---------- */
function pprGet(){ const g=LS.get('ppr',{}); return {src:g.src||'plan', n:[1,2,4].includes(+g.n)?+g.n:4, ink:g.ink===0?0:1}; }
function pprItems(src){ if(src==='plan'){ try{ const ty=todayType(); if(ty&&D.DAYS[ty]){ const p=buildPlan(ty); return {name:`오늘 계획 · ${p.name}`, ks:p.items.map(x => x.k).filter(k => EXK[k])}; } }catch(er){} return {name:'오늘 계획', ks:[]}; }
  const r=S.routines.find(x => x.id===src); return r?{name:r.name, ks:r.items.filter(k => EXK[k])}:{name:'', ks:[]}; }
function pprRow(k){ const e=EXK[k], r=rx(e), last=lastSets(k), kg=e.w?(+suggestKg(e)||0):0;
  const best=last&&last.length?last.reduce((a,x) => (e.w?(+x.kg||0)*(1+(+x.reps||0)/30):(+x.reps||0))>(e.w?(+a.kg||0)*(1+(+a.reps||0)/30):(+a.reps||0))?x:a, last[0]):null;
  return {e, r, kg, last:best?(e.w&&best.kg?`${best.kg}kg × ${best.reps}`:`${best.reps}${r.unit}`):''}; }
function pprCardHtml(){ const g=pprGet(), srcs=[['plan','오늘 계획']].concat(S.routines.map(r => [r.id, r.name])); if(!srcs.some(x => x[0]===g.src)) g.src='plan';
  const I=pprItems(g.src);
  return `<div class="card ppr-card"><div class="spread"><h2>🖨️ 종이 기록지 ${tip('오늘 계획이나 내 루틴을 A4 한 장짜리 기록표로 뽑아요. 동작마다 목표 세트·횟수, 추천 무게, 지난번 최고가 적혀 있고 빈칸에 무게×횟수를 적으면 돼요. 인쇄 창에서 "PDF로 저장"을 고르면 파일로도 받아요. 적은 기록은 나중에 기록 탭 달력에서 지난 운동 적기로 옮겨요.')}</h2></div>
    <div class="chips ppr-src">${srcs.map(([id,n]) => `<button class="chip ${id===g.src?'on':''}" data-pprs="${esc(id)}">${esc(n)}</button>`).join('')}</div>
    <div class="ppr-opt"><span class="small">몇 번 쓸 칸</span><div class="seg">${[1,2,4].map(n => `<button class="${n===g.n?'on':''}" data-pprn="${n}">${n}번</button>`).join('')}</div></div>
    ${I.ks.length?`<p class="small muted" style="margin:6px 0">${I.ks.length}동작 · ${I.ks.map(k => esc(EXK[k].n)).slice(0,6).join(' · ')}${I.ks.length>6?' …':''}</p><button class="btn sm primary" data-pprgo>🖨️ 기록지 인쇄·PDF</button>`
      :'<p class="small muted" style="margin:6px 0 0">오늘은 쉬는 날이라 계획이 없어요. 내 루틴을 골라요.</p>'}</div>`; }
function pprHtml(){ const g=pprGet(), I=pprItems(g.src), cols=g.n, wd='일월화수목금토';
  const rows=I.ks.map(k => { const x=pprRow(k), boxes=Array.from({length:Math.min(6,x.r.sets)}, () => `<i></i>`).join('');
    return `<tr><td class="pp-n"><b>${esc(x.e.n)}</b><small>${esc(D.GROUPS[x.e.g]||'')}</small></td><td class="pp-t">${x.r.sets}×${x.r.lo?`${x.r.lo}~`:''}${x.r.target}${x.r.unit}${x.kg?`<br><small>추천 ${x.kg}kg</small>`:''}${x.last?`<br><small>지난번 ${esc(x.last)}</small>`:''}</td>${Array.from({length:cols}, () => `<td class="pp-c"><div class="pp-b">${boxes}</div></td>`).join('')}</tr>`; }).join('');
  return `<div class="pp-head"><b>${esc(I.name)}</b><span>블레스 누크 운동방 · 칸마다 무게×횟수(또는 초·분)를 적어요</span></div>
    <table class="pp-t0"><thead><tr><th>동작</th><th>목표</th>${Array.from({length:cols}, (_,i) => `<th>날짜 ____/____</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
    <div class="pp-foot"><span>컨디션 ☐좋음 ☐보통 ☐피곤</span><span>운동 시간 ______분</span><span>메모 ______________________________</span></div>`; }
function pprPrint(){ const g=pprGet(); if(!pprItems(g.src).ks.length) return toast('기록지에 넣을 동작이 없어요'); let el=document.getElementById('pprPrint'); if(!el){ el=document.createElement('div'); el.id='pprPrint'; document.body.appendChild(el); }
  el.innerHTML=pprHtml(); el.className=g.n>2?'land':''; document.documentElement.classList.add('ppr-on'); const L=LS.get('ppr',{}); L.cnt=(+L.cnt||0)+1; LS.set('ppr',L);
  const done=() => { document.documentElement.classList.remove('ppr-on'); window.removeEventListener('afterprint', done); }; window.addEventListener('afterprint', done); setTimeout(() => { try{ window.print(); }catch(er){ done(); } }, 60); }
document.addEventListener('click', e => { const t=e.target, sb=t.closest('[data-pprs]'), nb=t.closest('[data-pprn]');
  if(sb||nb){ const L=LS.get('ppr',{}); if(sb) L.src=sb.dataset.pprs; if(nb) L.n=+nb.dataset.pprn; LS.set('ppr',L); const c=t.closest('.ppr-card'); if(c){ const w=document.createElement('div'); w.innerHTML=pprCardHtml(); c.replaceWith(w.firstElementChild); } return; }
  if(t.closest('[data-pprgo]')) pprPrint(); });
window.__ppr={get:pprGet, items:pprItems, html:pprHtml, print:pprPrint};
function rtEdit(r0, draft){ const r=draft||{id:r0?r0.id:uid(), name:r0?r0.name:'', items:r0?[...r0.items]:[], used:r0?r0.used:0, last:r0?r0.last:null};
  openSheet(`<h2>${r0?'루틴 고치기':'루틴 만들기'}</h2><input type="text" id="rtName" maxlength="24" placeholder="예: 월요일 상체" value="${esc(r.name)}" aria-label="루틴 이름">
    <div class="list rt-ed" style="margin-top:10px">${r.items.length?r.items.map((k,i) => `<div class="li"><span class="pn">${i+1}</span><div class="grow"><b>${esc(EXK[k]?EXK[k].n:k)}</b><small>${EXK[k]?D.GROUPS[EXK[k].g]:''}</small></div><button class="btn sm ghost" data-up="${i}" ${i?'':'disabled'} aria-label="위로">↑</button><button class="btn sm ghost" data-dn="${i}" ${i<r.items.length-1?'':'disabled'} aria-label="아래로">↓</button><button class="btn sm ghost" data-rm="${i}" aria-label="빼기">✕</button></div>`).join(''):'<div class="empty"><b>동작을 더해 주세요</b></div>'}</div>
    <button class="btn" id="rtAdd" style="margin-top:10px">${ico('plus')}동작 더하기</button>
    <div class="foot">${r0?'<button class="btn ghost" id="rtDel">지우기</button>':''}${r.items.length?'<button class="btn ghost" id="rtShare" data-tip="동작 목록과 루틴 코드를 보내요. 받은 사람은 내 루틴의 [코드로 가져오기]에 붙여 넣으면 돼요.">공유</button>':''}<button class="btn ghost" id="rtX">닫기</button><button class="btn primary" id="rtSave">${ico('check')}저장</button></div>`, sh => {
    const keep = () => { r.name=$('#rtName',sh).value.trim(); };
    $$('[data-up]',sh).forEach(b => b.onclick = () => { keep(); const i=+b.dataset.up; [r.items[i-1], r.items[i]]=[r.items[i], r.items[i-1]]; rtEdit(r0, r); });
    $$('[data-dn]',sh).forEach(b => b.onclick = () => { keep(); const i=+b.dataset.dn; [r.items[i+1], r.items[i]]=[r.items[i], r.items[i+1]]; rtEdit(r0, r); });
    $$('[data-rm]',sh).forEach(b => b.onclick = () => { keep(); r.items.splice(+b.dataset.rm, 1); rtEdit(r0, r); });
    $('#rtAdd',sh).onclick = () => { keep(); pickMoveSheet(k => { if(!r.items.includes(k)) r.items.push(k); rtEdit(r0, r); }); };
    $('#rtX',sh).onclick = closeSheet;
    $('#rtShare',sh) && ($('#rtShare',sh).onclick = () => { keep(); shareText(rtShareText(r)); });
    $('#rtDel',sh) && ($('#rtDel',sh).onclick = e => { if(!confirmInline(e.currentTarget, '정말 지울까요?')) return; S.routines=S.routines.filter(x => x.id!==r.id); saveRoutines(); closeSheet(); renderToday(); toast('루틴을 지웠어요'); });
    $('#rtSave',sh).onclick = () => { keep(); if(!r.items.length) return toast('동작을 하나 넘게 더해 주세요'); if(!r.name) r.name=`내 루틴 ${S.routines.length+1}`;
      const i=S.routines.findIndex(x => x.id===r.id); if(i>=0) S.routines[i]=r; else S.routines.push(r); saveRoutines(); closeSheet(); renderToday(); toast('루틴을 저장했어요'); };
  }); }
/* 루틴 코드: '누크루틴:' + base64url(JSON {n 이름, i 동작 키}) — 친구에게 보내고 붙여 넣어 가져오기 */
const RT_TAG='누크루틴:';
function rtCode(r){ const j=JSON.stringify({n:r.name||'', i:r.items.filter(k => EXK[k])}); return RT_TAG+btoa(String.fromCharCode(...new TextEncoder().encode(j))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }
function rtDecode(t){ const m=String(t||'').match(/누크루틴:([A-Za-z0-9_-]+)/); if(!m) return null;
  try{ const b=m[1].replace(/-/g,'+').replace(/_/g,'/'), bin=atob(b+'==='.slice((b.length+3)%4)), o=JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
    const items=[...new Set((o.i||[]).filter(k => typeof k==='string' && EXK[k]))]; return items.length?{name:String(o.n||'').slice(0,24), items}:null; }catch(e){ return null; } }
function rtShareText(r){ const L=r.items.filter(k => EXK[k]); return `운동방 루틴 "${r.name||'내 루틴'}" (${L.length}동작)\n${L.map((k,i) => `${i+1}. ${EXK[k].n}`).join('\n')}\n\n운동방 > 오늘 > 내 루틴 > 코드로 가져오기에 붙여 넣어요\n${rtCode(r)}`; }
function rtImport(){
  openSheet(`<h2>루틴 코드로 가져오기</h2><p class="sub">받은 메시지를 통째로 붙여 넣어도 돼요. '누크루틴:'으로 시작하는 코드만 찾아 읽어요.</p>
    <textarea id="rtCodeIn" rows="4" style="width:100%" placeholder="누크루틴:…" aria-label="루틴 코드"></textarea><div id="rtPrev" style="margin-top:10px"></div>
    <div class="foot"><button class="btn ghost" id="rtIx">닫기</button><button class="btn primary" id="rtIgo" disabled>${ico('check')}가져와서 고치기</button></div>`, sh => {
    let got=null; const ta=$('#rtCodeIn',sh);
    const upd = () => { got=rtDecode(ta.value); $('#rtIgo',sh).disabled=!got;
      $('#rtPrev',sh).innerHTML = !ta.value.trim() ? '' : !got ? '<p class="small muted">코드를 읽지 못했어요. 끝까지 다 붙여 넣었는지 봐 주세요.</p>'
        : `<b>${esc(got.name||'이름 없는 루틴')}</b><small class="muted"> · ${got.items.length}동작</small><div class="list" style="margin-top:6px">${got.items.map((k,i) => `<div class="li"><span class="pn">${i+1}</span><div class="grow"><b>${esc(EXK[k].n)}</b><small>${D.GROUPS[EXK[k].g]}${EXK[k].t>settings.tier?' · <span class="am-dn">지금 기구로는 어려워요</span>':''}</small></div></div>`).join('')}</div>`; };
    ta.oninput=upd; $('#rtIx',sh).onclick=closeSheet;
    $('#rtIgo',sh).onclick = () => { if(got) rtEdit(null, {id:uid(), name:got.name, items:got.items, used:0, last:null}); };
    setTimeout(() => ta.focus(), 50);
  }); }
function rtFrom(items, name){ rtEdit(null, {id:uid(), name, items:[...new Set(items.filter(k => EXK[k]))], used:0, last:null}); }
/* ---------- 루틴 모음: 검증된 기본 묶음 12가지(RLB [id,아이콘,이름,갈래 body/db/bar,설명,주 n회,[동작 'a|b' 대체]]) → 내 기구로 되는 동작으로 바꿔(rlbItems: tierOK 첫 키) 바로 시작 또는 내 루틴에 담기. gym.rlb {cat,n,add} ---------- */
const RLB=[
 ['bw','🧍','맨몸 기초 전신','body','처음 시작할 때. 큰 근육부터 고르게',3,['squat','pushup|kneepush','bridge','superman','plank','climber']],
 ['c7','⏱️','7분 서킷','body','시간 없을 때 쉬지 않고 한 바퀴',4,['jack','squat','pushup|kneepush','crunch','lunge','plank','sideplank','climber']],
 ['core','🎯','코어 집중','body','허리 덜 아프게, 몸통 버티는 힘',3,['deadbug','plank','sideplank','legraise','superman']],
 ['leg','🍑','하체·엉덩이','body','다리와 엉덩이를 한 번에',2,['goblet|squat','bulgarian|lunge','bridge','rdl|kbswing','hipkick|bridge']],
 ['dba','🏋️','덤벨 전신','db','덤벨 한 쌍으로 온몸',3,['goblet','dbbench','dbrow','dbpress','rdl','plank']],
 ['dbu','💪','덤벨 상체','db','가슴·등·어깨·팔',2,['dbbench','dbrow','dbpress','lateral','curl','triext']],
 ['s5a','🅰️','바벨 큰 동작 A','bar','A·B를 번갈아 주 3번. 운동 중 📐 세트 방식에서 5×5도 골라요',3,['squatbb','benchbb','bbrow']],
 ['s5b','🅱️','바벨 큰 동작 B','bar','A·B를 번갈아 주 3번',3,['squatbb','ohp','deadlift']],
 ['push','➡️','밀기 날','bar','가슴·어깨·삼두',2,['benchbb|dbbench','ohp|dbpress','chestpress|pushup','lateral','triext']],
 ['pull','⬅️','당기기 날','bar','등·이두',2,['deadlift|rdl','pullup|negpull','bbrow|dbrow','curl|bbcurl']],
 ['mac','🎰','헬스장 머신 입문','bar','자세 걱정 적은 머신부터',3,['chestpress','smithsq','legcurl','legext','hipkick','kneeraise']],
 ['cc','🚴','유산소 + 코어','body','숨차게, 그리고 몸통',2,['bike|jack','row|climber','plank','deadbug']]];
const RLB_C=[['all','전체'],['body','맨몸'],['db','덤벨'],['bar','바벨·머신']];
let RLB_OPEN=null;
function rlbItems(t){ const out=[], miss=[]; t[6].forEach(a => { const k=a.split('|').find(k => EXK[k] && tierOK(EXK[k])); if(k){ if(!out.includes(k)) out.push(k); } else miss.push(a.split('|')[0]); }); return {items:out, miss}; }
function rlbCardHtml(){ const C=LS.get('rlb',{}), cat=RLB_C.some(c => c[0]===C.cat)?C.cat:'all', mine=new Set(S.routines.map(r => r.name));
  const L=RLB.filter(t => cat==='all'||t[3]===cat).map(t => ({t, ...rlbItems(t)})).filter(x => x.items.length>=Math.ceil(x.t[6].length*.6));
  const row=x => { const t=x.t, r={name:t[2], items:x.items}, op=RLB_OPEN===t[0], has=mine.has(t[2]);
    return `<div class="rlb-r ${op?'op':''}"><button class="rlb-h" data-rlbo="${t[0]}" aria-expanded="${op}"><span class="rlb-i">${t[1]}</span><span class="grow"><b>${esc(t[2])}</b><small>${x.items.length}동작 · 약 ${rtMin(r)}분 · 주 ${t[5]}번 · ${esc(t[4])}</small></span>${has?'<em class="rlb-has">담음</em>':''}</button>
      ${op?`<div class="rlb-d"><ol>${x.items.map(k => { const e=EXK[k], q=rx(e); return `<li><button class="rlb-mv" data-move="${k}">${esc(e.n)}</button> <small class="muted">${q.sets>1?`${q.sets}×`:''}${q.target}${q.unit}</small></li>`; }).join('')}</ol>${x.miss.length?`<p class="small muted" style="margin:0 0 8px">내 기구로는 ${x.miss.length}동작을 뺐어요.</p>`:''}
        <div class="row" style="gap:6px"><button class="btn sm primary" data-rlbgo="${t[0]}">${ico('play')}바로 시작</button><button class="btn sm ghost" data-rlbadd="${t[0]}" ${has?'disabled':''}>${has?'내 루틴에 있어요':'내 루틴에 담기'}</button></div></div>`:''}</div>`; };
  return `<div class="card rlb-card"><h2>루틴 모음 ${tip('널리 쓰이는 기본 운동 묶음이에요. 내 기구로 할 수 없는 동작은 할 수 있는 비슷한 동작으로 바꾸거나 빼요. 바로 시작하거나 내 루틴에 담아 고쳐 쓸 수 있어요. 무게와 횟수는 내 기록을 보고 맞춰요.')}</h2>
    <div class="chips">${RLB_C.map(([k,n]) => `<button class="chip ${cat===k?'on':''}" data-rlbc="${k}">${n}</button>`).join('')}</div>
    <div class="rlb-list">${L.length?L.map(row).join(''):'<p class="small muted">이 갈래는 지금 기구로 할 수 있는 묶음이 없어요. 기구를 바꾸면 보여요.</p>'}</div></div>`; }
function rlbRedraw(){ const el=document.querySelector('.rlb-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=rlbCardHtml(); el.replaceWith(w.firstElementChild); }
document.addEventListener('click', ev => { const t=ev.target; let b;
  if((b=t.closest('[data-rlbc]'))){ const C=LS.get('rlb',{}); C.cat=b.dataset.rlbc; LS.set('rlb', C); RLB_OPEN=null; return rlbRedraw(); }
  if((b=t.closest('[data-rlbo]'))){ RLB_OPEN=RLB_OPEN===b.dataset.rlbo?null:b.dataset.rlbo; return rlbRedraw(); }
  if((b=t.closest('.rlb-card [data-move]'))){ return openMove(b.dataset.move); }
  const go=t.closest('[data-rlbgo]'), add=t.closest('[data-rlbadd]'); if(!go && !add) return;
  const tp=RLB.find(x => x[0]===(go||add).dataset[go?'rlbgo':'rlbadd']); if(!tp) return; const {items}=rlbItems(tp); if(!items.length) return toast('내 기구로 할 수 있는 동작이 없어요');
  const C=LS.get('rlb',{}); C.n=(C.n||0)+1;
  if(go){ LS.set('rlb', C); return startGuided({type:'custom', name:tp[2], items:items.map(k => ({k}))}, []); }
  if(S.routines.some(r => r.name===tp[2])) return toast('이미 내 루틴에 있어요');
  S.routines.push({id:uid(), name:tp[2], items, used:0, last:null}); saveRoutines(); C.add=(C.add||0)+1; LS.set('rlb', C); toast(`"${tp[2]}" 루틴을 담았어요`); render(); });
window.__rlb={RLB, items:rlbItems, html:rlbCardHtml};
function bindRoutines(v, plan){
  $('#rtNew',v) && ($('#rtNew',v).onclick = () => rtEdit(null));
  $('#rtImp',v) && ($('#rtImp',v).onclick = rtImport);
  $('#rtToday',v) && ($('#rtToday',v).onclick = () => rtFrom(plan.items.map(x => x.k), plan.name||''));
  $('#rtLast',v) && ($('#rtLast',v).onclick = () => { const l=[...S.logs].reverse().find(l => l.type!=='sport'&&(l.items||[]).length); rtFrom(l.items.map(it => it.k), l.name||''); });
  $$('[data-rted]',v).forEach(b => b.onclick = () => rtEdit(S.routines.find(r => r.id===b.dataset.rted)));
  $$('[data-rtgo]',v).forEach(b => b.onclick = () => { const r=S.routines.find(x => x.id===b.dataset.rtgo); if(!r) return; r.used=(r.used||0)+1; r.last=today(); saveRoutines(); startGuided(rtPlan(r), []); });
}
/* ---------- 오늘 운동 이미지: 동작·세트×횟수·추천 무게를 공용 공유 카드(rowsMax 8)로 */
async function planImg(plan){ if(!window.NookShare) return toast('잠시 뒤 다시 눌러 주세요'); let sets=0;
  const rows=plan.items.map(x => { const e=EXK[x.k], r=rx(e), kg=suggestKg(e); sets+=r.sets||1; return [e.n, `${r.sets>1?`${r.sets}세트 × `:''}${r.lo?`${r.lo}~`:''}${r.target}${r.unit}${kg?` · ${kg}kg`:''}`, D.GROUPS[e.g]]; });
  try{ const res=await NookShare.save({room:'운동방', title:`오늘의 운동 · ${plan.name}`, sub:`${fmtDay(today())} · ${plan.items.length}동작 ${sets}세트 · 약 ${plan.min}분${condToday()===1?' · 힘든 날(가볍게)':''}`, file:`gym-plan-${today()}`,
    rowsTitle:'순서', rows, rowsMax:8});
    if(res==='saved') toast('이미지를 저장했어요'); LS.set('planImgN', (LS.get('planImgN',0)||0)+1); }catch(e){ toast(e.message); } }
window.planImg=planImg;
function bindPlanButtons(v){
  bindAway(v);
  $$('[data-tmin]',v).forEach(b => b.onclick = () => { const T=LS.get('tmin',{}), n=+b.dataset.tmin, t=today(); Object.keys(T).forEach(d => { if(d<t) delete T[d]; }); if(!n||T[t]===n) delete T[t]; else T[t]=n; LS.set('tmin', T); if(n) LS.set('tminN', (LS.get('tminN',0)||0)+1); renderToday(); });
  $$('[data-quiet]',v).forEach(b => b.onclick = () => { const k=b.dataset.quiet, q=k==='0'?0:k; settings.quiet=q; saveSettings(); if(q) LS.set('quietN', (LS.get('quietN',0)||0)+1); toast(q==='on'?'뛰는 동작을 빼고 조용히 할게요':q==='night'?'밤 9시~아침 8시엔 조용한 동작만 골라요':'조용한 운동을 껐어요'); renderToday(); });
  $$('[data-pain]',v).forEach(b => b.onclick = () => { const j=b.dataset.pain, P=new Set(painSet()); if(P.has(j)) P.delete(j); else P.add(j); settings.pain=[...P]; saveSettings(); if(P.has(j)) LS.set('painN', (LS.get('painN',0)||0)+1); toast(P.has(j)?`${JN[j]}에 부담 큰 동작을 뺐어요`:`${JN[j]} 피하기를 풀었어요`); renderToday(); });
  $$('[data-sleep]',v).forEach(b => b.onclick = () => { const Z=LS.get('sleep',{}), n=+b.dataset.sleep, t=today(); if(Z[t]===n) delete Z[t]; else Z[t]=n; LS.set('sleep', Z); renderToday(); });
  $$('[data-sleeplite]',v).forEach(b => b.onclick = () => { const C=LS.get('cond',{}); C[today()]=1; LS.set('cond', C); toast('오늘은 가볍게 하는 날로 바꿨어요'); renderToday(); });
  $$('[data-cond]',v).forEach(b => b.onclick = () => { const C=LS.get('cond',{}), n=+b.dataset.cond; if(C[today()]===n) delete C[today()]; else C[today()]=n; LS.set('cond', C); renderToday(); });
  $$('[data-move]',v).forEach(b => b.onclick = () => openMove(b.dataset.move));
  $$('[data-swap]',v).forEach(b => b.onclick = () => { const cur=b.dataset.k, sl=b.dataset.slot, c=D.EX.filter(e => e.p===sl && tierOK(e) && e.k!==cur);
    if(!c.length) return toast('지금 기구로 바꿀 수 있는 동작이 없어요');
    const i=c.findIndex(e => e.k===S.swaps['last:'+sl]); const nx=c[(i+1)%c.length]; S.swaps[today()+':'+b.dataset.swap]=nx.k; S.swaps['last:'+sl]=nx.k; LS.set('swaps', S.swaps); toast(`${nx.n}(으)로 바꿨어요`); renderToday(); });
}
function weekStats(s=today()){ const L=weekLogs(s); return {n:L.length, min:L.reduce((a,l) => a+(l.dur||0), 0), vol:L.reduce((a,l) => a+(l.vol||0), 0), kcal:L.reduce((a,l) => a+(l.kcal||0), 0), days:new Set(L.map(l => l.date)).size}; }
function streakWeeks(){ // 정한 횟수의 절반 이상 한 주가 이어진 수(이번 주는 아직 진행 중이라 빼지 않아요)
  let n=0, d=today(); const need=Math.max(1, Math.ceil(settings.days.length/2));
  if(weekLogs(d).length>=need) n++; d=addDays(weekStart(d), -1);
  for(let i=0;i<104;i++){ if(weekLogs(d).length>=need){ n++; d=addDays(d,-7); } else break; } return n; }

/* ---------- 운동 중 ---------- */
let wakeLock=null;
function startSession(plan){
  S.session={id:uid(), date:today(), type:plan.type, name:plan.name, start:Date.now(), items:plan.items.map(x => { const e=EXK[x.k], r=rx(e), kg=suggestKg(e); return {k:x.k, sets:Array.from({length:r.sets}, () => ({kg:kg||'', reps:r.target, done:false}))}; })};
  saveSession(); if(navigator.wakeLock) navigator.wakeLock.request('screen').then(w => wakeLock=w).catch(() => {}); renderToday(); scrollTo({top:0});
}
/* ---------- 운동 중 동작 손보기: 아직 한 세트도 안 한 동작은 나중에(맨 뒤로)·같은 부위 다른 동작으로 바꾸기·빼기. 헬스장 기구가 차 있을 때 */
function sxAlts(s,i){ const it=s.items[i], e=EXK[it.k]; if(!e) return []; const inS=new Set(s.items.map(x => x.k));
  return D.EX.filter(x => x.p===e.p && x.k!==it.k && !inS.has(x.k) && tierOK(x) && !(typeof hurts==='function' && hurts(x.k)) && (typeof prefOf!=='function' || prefOf(x.k)>=0)); }
function sxHtml(s,i){ const it=s.items[i]; if(!it || it.sets.some(x => x.done) || s.items.length<2) return '';
  const last=i===s.items.length-1, alt=sxAlts(s,i).length;
  return `${!last?`<button class="btn sm ghost" data-sx="later:${i}" data-tip="기구가 차 있으면 맨 뒤로 미뤄요">⏭ 나중에</button>`:''}${alt?`<button class="btn sm ghost" data-sx="swap:${i}" data-tip="같은 부위의 다른 동작으로 바꿔요(누를 때마다 다음 동작)">🔄 바꾸기</button>`:''}<button class="btn sm ghost" data-sx="rm:${i}" data-tip="오늘은 이 동작을 빼요">✕ 빼기</button>`; }
/* 세트 방식: 아직 시작 안 한 무게 동작의 세트를 5×5·피라미드·역피라미드·가볍게 3×12로 바꿔요. 기준은 처음 짜 둔 첫 세트 무게(it.sch0), '기본'이면 되돌림. it.sch, gym.schN */
const SCH={base:['기본','짜 둔 대로'],s55:['5×5','무겁게 5회씩 5세트 · 힘 기르기'],pyr:['피라미드','12→10→8→6회, 갈수록 무겁게'],rpyr:['역피라미드','가장 무거운 세트를 먼저 6→8→10회'],light:['가볍게 3×12','조금 가볍게 12회씩 · 자세 다듬기']};
const SCH_P={s55:[[1.1,5],[1.1,5],[1.1,5],[1.1,5],[1.1,5]],pyr:[[.85,12],[.93,10],[1,8],[1.07,6]],rpyr:[[1.07,6],[1,8],[.9,10]],light:[[.85,12],[.85,12],[.85,12]]};
function schKg(k, v){ let w=wkSnap(k, v, 0); if(w==null) w=plSnap(k, v, 0); if(w==null){ const st=v<10?1:2.5; w=Math.max(st, Math.round(v/st)*st); } return +(+w).toFixed(2); }
function schOk(it){ const e=EXK[it.k]; if(!e || !e.w || e.u!=='reps' || it.sets.some(x => x.done) || !it.sets.length) return false; if(typeof pgNow==='function' && pgNow(it.k)) return false; return true; }
function schApply(i, id){ const s=S.session, it=s&&s.items[i]; if(!it || !schOk(it)) return false; if(!it.sch0) it.sch0=it.sets.map(x => ({...x}));
  if(id==='base' || !SCH_P[id]){ it.sets=it.sch0.map(x => ({...x})); delete it.sch; delete it.sch0; }
  else { const W=+it.sch0[0].kg; it.sets=SCH_P[id].map(([m,r]) => ({kg:W>0?schKg(it.k, W*m):'', reps:r, done:false})); it.sch=id; LS.set('schN', (LS.get('schN',0)||0)+1); }
  saveSession(); if(tmr.id && tmr.next){ try{ tmr.next=nextStep(); }catch(e){ tmr.next=null; } } return true; }
function schHtml(it, i){ if(!schOk(it)) return ''; const cur=it.sch||'base';
  if(!it.schOpen) return `<button class="btn sm ghost" data-schopen="${i}" data-tip="5×5·피라미드처럼 세트 짜는 방식을 바꿔요">📐 ${cur==='base'?'세트 방식':esc(SCH[cur][0])}</button>`;
  return `<div class="sch-row">${Object.entries(SCH).map(([k,[n,d]]) => `<button class="chip ${k===cur?'on':''}" data-sch="${i}:${k}" title="${esc(d)}">${esc(n)}</button>`).join('')}<small class="muted">${esc(SCH[cur][1])}</small></div>`; }
window.__sch={apply:schApply, ok:schOk, kg:schKg};
/* 운동 중 바벨 원판 안내: 다음 세트 무게를 한쪽 원판으로, 앞 세트와 무게가 다르면 한쪽에 더하고 뺄 무게 */
function plChip(it){ if(wuBar(it.k)==null) return ''; const j=it.sets.findIndex(x => !x.done); if(j<0) return ''; const kg=+it.sets[j].kg||0; if(!kg) return '';
  const r=platesFor(kg, wuBar(it.k)); if(!r) return ''; const t=wuPlates(it.k, kg), pv=j>0 ? +it.sets[j-1].kg||0 : 0, d=pv&&pv!==kg ? (kg-pv)/2 : 0;
  return `<div class="pl-chip">🏋️ ${j+1}세트 ${kg}kg · ${esc(t)}${r.rest>0.01?` <span class="warn">(${r.rest}kg는 가진 원판으로 못 맞춰요)</span>`:''}${d?` · <b>한쪽 ${d>0?'+':''}${+d.toFixed(2)}kg ${d>0?'더 끼우기':'빼기'}</b>`:''}</div>`; }
window.plChip=plChip;
/* 드롭 세트: 마지막 세트를 마친 무게 동작에 무게를 약 20% 낮춘 세트를 바로 이어 붙여요(쉬지 않고 끝까지). x.drop=1, 다음 추천 무게·세트 버티기 계산에서는 빼요 */
function dsKg(k, kg){ const v=kg*.8; let w=wkSnap(k, v, 0); if(w==null) w=plSnap(k, v, 0); if(w==null){ const st=v<10?1:2.5; w=Math.max(st, Math.round(v/st)*st); }
  if(w>=kg){ const d=wkSnap(k, kg, -1) ?? plSnap(k, kg, -1); w=d!=null ? d : +(kg-(kg<10?1:2.5)).toFixed(2); } return w>0 && w<kg ? +(+w).toFixed(2) : null; }
function dsBtn(it, i){ const e=EXK[it.k]; if(!e || !e.w || e.u!=='reps' || !it.sets.length) return ''; const l=it.sets[it.sets.length-1]; if(!l.done || !(+l.kg>0)) return '';
  if(it.sets.filter(x => x.drop).length>=2) return ''; const w=dsKg(it.k, +l.kg); return w==null ? '' : `<button class="btn sm ghost" data-dropset="${i}" data-tip="마지막 세트 바로 뒤에 무게를 낮춰 한 세트 더 끝까지 해요. 쉬지 않고 이어 가면 근육에 자극이 더 가요.">⬇ 드롭 세트 ${w}kg</button>`; }
function dsAdd(i){ const s=S.session, it=s&&s.items[i]; if(!it) return false; const l=it.sets[it.sets.length-1]; if(!l || !l.done) return false; const w=dsKg(it.k, +l.kg); if(w==null) return false;
  it.sets.push({kg:w, reps:Math.max(1, +l.reps||+rx(EXK[it.k]).target||8), done:false, drop:1}); saveSession(); LS.set('dropN', (LS.get('dropN',0)||0)+1);
  if(tmr.id){ try{ tmr.next=nextStep(); }catch(e){} } toast(`드롭 세트 ${w}kg · 쉬지 말고 바로 끝까지 해요`); return true; }
window.dsKg=dsKg; window.dsAdd=dsAdd;
function sxDo(op,i){ const s=S.session, it=s&&s.items[i]; if(!it || it.sets.some(x => x.done)) return; const n0=EXK[it.k].n;
  const unSS = () => { if(it.ss!=null){ const g=it.ss, rest=s.items.filter(x => x!==it && x.ss===g); delete it.ss; if(rest.length<2) rest.forEach(x => delete x.ss); } };
  if(op==='later'){ unSS(); s.items.splice(i,1); s.items.push(it); toast(`${josa(n0,'은','는')} 맨 뒤로 미뤘어요`); }
  else if(op==='swap'){ const A=sxAlts(s,i); if(!A.length) return toast('지금 기구로 바꿀 수 있는 동작이 없어요'); const pick=A.find(x => !(it.tried||[]).includes(x.k)) || A[0];
    const r=rx(pick), tried=[...(it.tried||[]), it.k]; unSS(); s.items[i]={k:pick.k, tried, sets:Array.from({length:r.sets}, () => ({kg:suggestKg(pick)||'', reps:r.target, done:false}))}; toast(`${n0} 대신 ${pick.n}`); }
  else if(op==='rm'){ unSS(); s.items.splice(i,1); toast(`${josa(n0,'은','는')} 오늘 뺐어요`); }
  LS.set('sxN', (LS.get('sxN',0)||0)+1); saveSession(); if(tmr.id && tmr.next){ try{ tmr.next=nextStep(); }catch(e){ tmr.next=null; } } }
window.sxDo=sxDo;
/* ---------- 빠른 세트 적기: "60킬로 8개"·"8회"처럼 말하거나(음성 인식) 적어서 다음 세트를 채우고 마침 처리. VC {on,rec,last{i,j,prev},msg}, gym.vcN ---------- */
const VC={on:false, rec:null, last:null, msg:''};
const VC_NUM={'한':1,'하나':1,'두':2,'둘':2,'세':3,'셋':3,'네':4,'넷':4,'다섯':5,'여섯':6,'일곱':7,'여덟':8,'아홉':9,'열':10,'열한':11,'열하나':11,'열두':12,'열둘':12,'열다섯':15,'스무':20,'스물':20};
function vcSR(){ return window.SpeechRecognition||window.webkitSpeechRecognition||null; }
function vcParse(t){ t=String(t||'').toLowerCase().replace(/,/g,' ').trim(); if(!t) return null;
  if(/취소|되돌|잘못/.test(t)) return {undo:1};
  Object.keys(VC_NUM).sort((a,b) => b.length-a.length).forEach(w => { t=t.replace(new RegExp(w+'(?=\\s*(개|번|회|킬로|키로|kg|초|분))','g'), VC_NUM[w]); });
  const kgM=t.match(/(\d+(?:\.\d+)?)\s*(kg|킬로그램|킬로|키로)/), rM=t.match(/(\d+)\s*(회|개|번|rep|reps|초|분)/);
  let kg=kgM?+kgM[1]:null, reps=rM?+rM[1]:null; const rest=t.replace(kgM?kgM[0]:'\u0000','').replace(rM?rM[0]:'\u0000',''), bare=(rest.match(/\d+(?:\.\d+)?/g)||[]).map(Number);
  if(kg==null&&reps==null){ if(bare.length>=2){ kg=bare[0]; reps=bare[1]; } else if(bare.length===1) reps=bare[0]; }
  else if(reps==null&&bare.length) reps=bare[0]; else if(kg==null&&bare.length) kg=bare[0];
  if(reps!=null&&!(reps>0&&reps<=600)) reps=null; if(kg!=null&&!(kg>=0&&kg<=500)) kg=null;
  return (kg==null&&reps==null)?null:{kg, reps}; }
function vcApply(text, v){ const s=S.session; if(!s) return; const p=vcParse(text);
  if(!p){ VC.msg=`"${text}" — 무게나 횟수를 못 알아들었어요. 예: 60킬로 8개`; return renderSession(v); }
  if(p.undo){ const L=VC.last; if(L&&s.items[L.i]&&s.items[L.i].sets[L.j]){ Object.assign(s.items[L.i].sets[L.j], L.prev); VC.last=null; saveSession(); VC.msg='방금 적은 세트를 되돌렸어요'; } else VC.msg='되돌릴 세트가 없어요'; return renderSession(v); }
  const n=nextStep(); if(!n){ VC.msg='남은 세트가 없어요. 세트를 더하거나 운동을 마쳐요'; return renderSession(v); }
  const it=s.items[n.i], e=EXK[it.k], x=it.sets[n.j]; VC.last={i:n.i, j:n.j, prev:{kg:x.kg, reps:x.reps, done:x.done}};
  if(p.kg!=null&&e.w){ x.kg=p.kg; it.sets.forEach((y,jj) => { if(jj>n.j&&!y.done&&!y.kg) y.kg=p.kg; }); } else if(e.w&&!x.kg){ const pv=it.sets.slice(0,n.j).reverse().find(y => y.kg); if(pv) x.kg=pv.kg; } if(p.reps!=null) x.reps=p.reps; x.done=true; saveSession(); LS.set('vcN',(LS.get('vcN',0)||0)+1);
  const unit=e.u==='min'?'분':e.u==='sec'?'초':'회'; VC.msg=`✓ ${e.n} ${n.j+1}세트 ${e.w&&x.kg?x.kg+'kg × ':''}${x.reps}${unit}`;
  if(e.u!=='min') restThen(n.i); navigator.vibrate && navigator.vibrate(30); renderSession(v); }
function vcHtml(){ const s=S.session; if(!s) return ''; const sid=s.start||s.id||s.name; if(VC.sid!==sid){ VC.sid=sid; VC.msg=''; VC.last=null; } if(!nextStep()&&!VC.msg) return ''; const sr=!!vcSR(), n=nextStep(), it=n&&s.items[n.i], e=it&&EXK[it.k];
  return `<div class="card vc-card"><div class="vc-row">${sr?`<button class="btn sm ${VC.on?'danger':''}" data-vcmic="1" aria-label="말로 세트 적기">${VC.on?'■ 듣는 중…':'🎙️ 말로'}</button>`:''}<input type="text" id="vcIn" enterkeyhint="done" placeholder="${e?`${n.j+1}세트 · 예: ${e.w?'60 8':'12'}`:'세트를 다 했어요'}" aria-label="다음 세트 빠르게 적기"><button class="btn sm primary" data-vcgo="1">적기</button></div>
    ${VC.msg?`<div class="vc-msg small">${esc(VC.msg)}${VC.last?' <button class="vc-undo" data-vcundo="1">되돌리기</button>':''}</div>`:`<div class="vc-msg small">${rmtLine()}</div><div class="vc-msg small muted">${sr?'"60킬로 8개", "12회"처럼 말하거나 적으면 다음 세트를 채우고 마침으로 표시해요.':'"60 8"(무게 횟수)이나 "12"(횟수)를 적으면 다음 세트를 채우고 마침으로 표시해요.'}</div>`}</div>`; }
function vcListen(v){ const SR=vcSR(); if(!SR) return; if(VC.on&&VC.rec){ try{ VC.rec.stop(); }catch(e){} VC.on=false; return renderSession(v); }
  try{ const r=new SR(); r.lang='ko-KR'; r.interimResults=false; r.maxAlternatives=1; VC.rec=r; VC.on=true;
    r.onresult=ev => { const t=(ev.results[0]&&ev.results[0][0]&&ev.results[0][0].transcript)||''; VC.on=false; vcApply(t, v); };
    r.onerror=ev => { VC.on=false; VC.msg=ev.error==='not-allowed'?'마이크 권한이 없어요. 글로 적어 주세요':'잘 못 들었어요. 다시 눌러 말해 주세요'; renderSession(v); };
    r.onend=() => { if(VC.on){ VC.on=false; renderSession(v); } };
    r.start(); renderSession(v); }catch(e){ VC.on=false; VC.msg='음성 인식을 시작하지 못했어요'; renderSession(v); } }
function vcBind(v){ const inp=$('#vcIn',v); if(!inp) return; const go=() => { const t=inp.value.trim(); if(t) vcApply(t, v); };
  inp.onkeydown=ev => { if(ev.key==='Enter'){ ev.preventDefault(); go(); } };
  const g=$('[data-vcgo]',v); if(g) g.onclick=go; const m=$('[data-vcmic]',v); if(m) m.onclick=() => vcListen(v); const u=$('[data-vcundo]',v); if(u) u.onclick=() => vcApply('취소', v); }
window.__vc={vcParse, vcApply, VC};
/* ---------- 키보드·리모컨으로 세트 체크: 운동 중 화면에서 정한 키(블루투스 키보드·악보 페달·발표 리모컨)로 다음 세트 마침/쉬기 건너뛰기/쉬기 +15초. gym.rmt {on,map{act:code},n} ---------- */
let RMT_LEARN=null;
const RMT_A=[['done','✅','다음 세트 마침','적힌 무게·횟수 그대로 마침 표시하고 쉬는 시간 시작'],['skip','⏭','쉬기 건너뛰기','쉬는 시간을 바로 끝내요'],['add','➕','쉬기 +15초','쉬는 시간을 15초 늘려요']];
const RMT_DEF={done:'Space', skip:'ArrowRight', add:'ArrowUp'};
function rmtSt(){ const g=LS.get('rmt',null)||{}; if(!g.map) g.map=Object.assign({},RMT_DEF); if(g.on==null) g.on=true; return g; }
function rmtName(c){ const M={ArrowRight:'→',ArrowLeft:'←',ArrowUp:'↑',ArrowDown:'↓',PageDown:'Page Down',PageUp:'Page Up',Space:'스페이스',Enter:'Enter',MediaPlayPause:'재생 키'}; return c?(M[c]||c.replace(/^Key/,'').replace(/^Digit/,'')):'없음'; }
function rmtLine(){ const g=rmtSt(); if(!g.on) return `<button class="vc-undo" data-rmtset="1">🎮 키보드·리모컨으로 체크하기</button>`;
  return `🎮 ${RMT_A.filter(a => g.map[a[0]]).map(a => `${a[2]} <b class="rmt-k">${esc(rmtName(g.map[a[0]]))}</b>`).join(' · ')} <button class="vc-undo" data-rmtset="1">바꾸기</button>`; }
function rmtSheetHtml(){ const g=rmtSt();
  return `<h2>🎮 키보드·리모컨으로 체크</h2><p class="small muted">블루투스 키보드, 악보 넘김 페달, 발표용 리모컨은 대부분 키보드 키(→ ← Page Down 스페이스 등)를 보내요. 동작마다 키를 정하면 폰을 만지지 않고 세트를 체크할 수 있어요. 카메라 셔터 리모컨(볼륨 키)은 브라우저가 못 받는 경우가 많아요.</p>
    <label class="row" style="gap:8px;margin:8px 0"><input type="checkbox" id="rmtOn" ${g.on?'checked':''}> 쓰기</label>
    ${RMT_A.map(([k,ic,n,d]) => `<div class="rmt-row"><span>${ic}</span><div class="grow"><b>${n}</b><small>${d}</small></div><span class="rmt-k${RMT_LEARN===k?' wait':''}">${RMT_LEARN===k?'눌러 주세요…':esc(rmtName(g.map[k]))}</span><button class="btn sm" data-rmtl="${k}">${RMT_LEARN===k?'취소':'키 정하기'}</button></div>`).join('')}
    <div class="foot"><button class="btn primary" data-rmtclose="1">닫기</button></div>`; }
function rmtSheetDraw(){ const el=document.querySelector('.rmt-sheet'); if(el) el.innerHTML=rmtSheetHtml(); }
function rmtOpen(){ openSheet(`<div class="rmt-sheet">${rmtSheetHtml()}</div>`); }
function rmtDo(a){ const s=S.session; if(!s) return;
  if(a==='done'){ const n=nextStep(); if(!n) return toast('남은 세트가 없어요'); const it=s.items[n.i], e=EXK[it.k], x=it.sets[n.j];
    if(e.w&&!x.kg){ const pv=it.sets.slice(0,n.j).reverse().find(y => y.kg); if(pv) x.kg=pv.kg; } x.done=true; saveSession(); if(e.u!=='min') restThen(n.i); navigator.vibrate && navigator.vibrate(30);
    renderToday(); return toast(`✓ ${e.n} ${n.j+1}세트`); }
  const b=document.querySelector(`#timer [data-t="${a==='skip'?'0':'15'}"]`); if(b&&!$('#timer').hidden){ b.click(); toast(a==='skip'?'⏭ 쉬기 끝':'➕ 15초'); } }
document.addEventListener('keydown', e => { const code=e.code||e.key;
  if(RMT_LEARN){ if(code==='Escape'){ RMT_LEARN=null; return rmtSheetDraw(); } e.preventDefault(); e.stopPropagation(); const g=rmtSt(); Object.keys(g.map).forEach(k => { if(g.map[k]===code) delete g.map[k]; }); g.map[RMT_LEARN]=code; LS.set('rmt',g); RMT_LEARN=null; return rmtSheetDraw(); }
  if(!S.session||e.ctrlKey||e.metaKey||e.altKey) return; const tg=e.target; if(tg&&(/INPUT|SELECT|TEXTAREA|BUTTON/.test(tg.tagName)||tg.isContentEditable)) return;
  if(!$('#sheetWrap').hidden) return; const v=$('#v-today'); if(!v||!v.offsetParent||!v.querySelector('.vc-card,.sticky-sum')) return;
  const g=rmtSt(); if(!g.on) return; const act=Object.keys(g.map).find(k => g.map[k]===code); if(!act) return;
  e.preventDefault(); e.stopImmediatePropagation(); try{ rmtDo(act); }catch(er){ console.warn('rmt',er); } g.n=(g.n||0)+1; LS.set('rmt',g); }, true);
document.addEventListener('click', ev => { const t=ev.target;
  if(t.closest('[data-rmtset]')){ RMT_LEARN=null; return rmtOpen(); }
  const l=t.closest('[data-rmtl]'); if(l){ RMT_LEARN=RMT_LEARN===l.dataset.rmtl?null:l.dataset.rmtl; return rmtSheetDraw(); }
  if(t.closest('[data-rmtclose]')){ RMT_LEARN=null; closeSheet(); return renderToday(); } });
document.addEventListener('change', ev => { if(ev.target&&ev.target.id==='rmtOn'){ const g=rmtSt(); g.on=ev.target.checked; LS.set('rmt',g); } });
window.__rmt={rmtSt, rmtDo, rmtName, get learn(){ return RMT_LEARN; }};
function renderSession(v){
  const s=S.session, st=sessionStats(s);
  v.innerHTML = `<div class="hello"><h1>${esc(s.name)}</h1><p>${s.guided?'자세 도우미가 동작마다 시범과 카메라를 열고, 횟수를 세고, 쉬는 시간 뒤 다음 세트로 넘어가요.':'"이어서 하기"를 누르면 시범과 카메라가 세트마다 횟수를 세고 저절로 기록해요. 직접 체크해도 돼요.'}</p></div>
  ${s.guided&&tmr.id==null?`<div class="card guide-bar"><div class="grow"><b>${s.paused?'잠깐 멈췄어요':'자세 도우미'}</b><small>${(() => { const n=nextStep(); if(n){ const it=s.items[n.i]; return `다음: ${esc(EXK[it.k].n)} ${n.j+1}/${it.sets.length}세트`; } return (s.sports||[]).some(x => !x.done)?'다음: 종목 카메라 연습':'모든 세트를 마쳤어요'; })()}</small></div><button class="btn primary" id="resumeBtn">${ico('play')}${s.paused?'이어서 하기':'다음 하기'}</button></div>`:''}
  ${!s.guided&&tmr.id==null&&nextStep()?`<div class="card guide-bar"><div class="grow"><b>자세 도우미로 하기</b><small>남은 세트를 시범과 카메라로 이어 하고, 횟수와 기록은 저절로 남아요</small></div><button class="btn primary" id="resumeBtn">${ico('play')}이어서 하기</button></div>`:''}
  <div class="card sticky-sum"><div class="stats"><div class="stat"><small>시간</small><b id="liveDur">${st.dur}<em>분</em></b></div><div class="stat"><small>세트</small><b>${st.sets}</b></div><div class="stat"><small>운동량</small><b>${num(st.vol)}<em>kg</em></b></div><div class="stat"><small>열량</small><b>${num(st.kcal)}<em>kcal</em></b></div></div><div id="etaLine">${etaHtml(s)}</div></div>${vcHtml()}
  ${s.items.map((it,i) => { const e=EXK[it.k], r=rx(e); const unit=e.u==='min'?'분':e.u==='sec'?'초':'회';
    return `<div class="card ex ${it.sets.every(x => x.done)?'done':''} ${it.ss?'ss':''}"><div class="spread"><div><h2 style="margin:0">${esc(e.n)} ${tip(exTip(e))}</h2><small class="muted">${D.GROUPS[e.g]} · 목표 ${r.lo?`${r.lo}~`:''}${r.target}${r.unit}${e.w&&suggestKg(e)?` · 추천 ${suggestKg(e)}kg`:''}${e.u!=='min'&&settings.restAuto!==false?` · 쉬기 ${fmtRest(restFor(e.k).sec)}`:''}${it.sets.every(x => !x.done)&&dpInfo(e)?`<br>${dpHint(e)}`:''}</small>${mnote(e.k)?`<div class="mn-chip" data-move="${e.k}" title="내 메모 · 눌러서 고치기">📝 ${esc(mnote(e.k))}</div>`:''}</div><div class="row" style="gap:6px;flex-wrap:nowrap">${CAM.has(e.k)&&e.u!=='min'&&!it.sets.every(x => x.done)?`<button class="btn sm primary" data-follow="${i}" data-tip="시범을 보며 같이 하면 카메라가 횟수와 자세를 봐 주고 이 세트에 기록해요.">${ico('cam')}따라 하기</button>`:''}${DEMO.has(e.k)&&e.u!=='min'&&!it.sets.every(x => x.done)?`<button class="btn sm" data-pace="${i}" data-tip="카메라 없이 3D 시범과 같은 빠르기로 같이 해요. 횟수를 소리로 세 주고, 다 하면 이 세트에 기록해요.">${ico('play')}같이 하기</button>`:''}<button class="btn sm ghost" data-move="${e.k}">${ico('moves')}동작</button></div></div>
      ${mfChip(it)}${wuHtml(it,i)}${plChip(it)}${e.u!=='sec'&&e.u!=='min'&&!it.sets.every(x => x.done)?`<button class="tp-chip" data-tempo="${i}" data-tip="내리기·멈춤·올리기 박자를 소리로 불러 줘요. 천천히 버티는 시간이 늘어 근육에 더 자극이 가요.">⏱ 템포로 하기 · ${esc(settings.tempo||'3-1-1-0')}</button>`:''}<div class="sets">${it.sets.map((x,j) => `<div class="setrow ${x.done?'on':''}"><span class="sn${x.drop?' dp':''}"${x.drop?' title="드롭 세트"':''}>${x.drop?'D':j+1}</span>
        ${e.w?`<span class="kgs" title="지난 기록으로 정한 무게예요. +/−로 바꿔요"><button data-kgd="${i}:${j}:-1" aria-label="${j+1}세트 무게 줄이기" ${x.done?'disabled':''}>−</button><b>${x.kg||0}kg</b><button data-kgd="${i}:${j}:1" aria-label="${j+1}세트 무게 늘리기" ${x.done?'disabled':''}>+</button></span>`:'<span class="mini muted">맨몸</span>'}
        <label class="mini"><input type="number" inputmode="numeric" min="0" value="${esc(x.reps)}" data-reps="${i}:${j}" aria-label="${j+1}세트 ${unit}"><em>${unit}</em></label>
        ${x.pr?'<span class="tag ok" title="이 세트로 신기록을 세웠어요">🏆</span>':''}${x.form?`<span class="tag ${x.form>=75?'ok':'warn'}" title="카메라 자세 점수">${x.form}점</span>`:''}<button class="chk ${x.done?'on':''}" data-done="${i}:${j}" aria-label="${j+1}세트 마침" aria-pressed="${x.done}">${ico('check')}</button></div>`).join('')}</div>
      <div class="row sx-row"><button class="btn sm ghost" data-addset="${i}">${ico('plus')}세트 더하기</button>${dsBtn(it,i)}${schHtml(it,i)}${sxHtml(s,i)}</div></div>${ssLink(i)}`; }).join('')}
  <div class="card"><div class="row"><button class="btn primary" id="finBtn">${ico('check')}운동 마치기</button><button class="btn" id="addEx">${ico('plus')}동작 더하기</button><button class="btn danger" id="quitBtn">그만두기</button></div><label class="chip ${settings.restAuto!==false?'on':''}" id="restAutoT" style="margin-top:10px" data-tip="큰 복합 동작은 길게, 작은 동작·코어는 짧게 쉬어요. 세트 느낌이 힘들면 30초 더 쉬어요. 끄면 목표마다 같은 시간이에요."><span>쉬는 시간 동작마다 맞추기</span></label></div>`;
  $$('[data-kg],[data-reps]',v).forEach(inp => inp.onchange = () => { const [i,j]=(inp.dataset.kg||inp.dataset.reps).split(':').map(Number); s.items[i].sets[j][inp.dataset.kg?'kg':'reps']=inp.value; if(inp.dataset.kg){ s.items[i].sets.forEach((x,jj) => { if(jj>j && !x.done && !x.kg) x.kg=inp.value; }); } saveSession(); renderSession(v); });
  vcBind(v);
  $$('[data-done]',v).forEach(b => b.onclick = () => { const [i,j]=b.dataset.done.split(':').map(Number), x=s.items[i].sets[j]; x.done=!x.done; saveSession();
    if(x.done){ const e=EXK[s.items[i].k]; if(e.u!=='min') restThen(i); navigator.vibrate && navigator.vibrate(30); }
    renderSession(v); });
  $$('[data-kgd]',v).forEach(b => b.onclick = () => { const [i,j,d]=b.dataset.kgd.split(':').map(Number); stepKg(i, j, d); renderSession(v); });
  $$('[data-schopen]',v).forEach(b => b.onclick = () => { const it=S.session.items[+b.dataset.schopen]; if(it){ it.schOpen=1; renderSession(v); } });
  $$('[data-sch]',v).forEach(b => b.onclick = () => { const [i,id]=b.dataset.sch.split(':'), it=S.session.items[+i]; if(!it) return; delete it.schOpen; if(schApply(+i, id)) toast(id==='base'?'짜 둔 세트로 되돌렸어요':`${SCH[id][0]} · ${SCH[id][1]}`); renderSession(v); });
  $$('[data-sx]',v).forEach(b => b.onclick = () => { const [op,i]=b.dataset.sx.split(':'); if(op==='rm' && !confirmInline(b, '뺄까요?')) return; sxDo(op, +i); renderSession(v); });
  $$('[data-dropset]',v).forEach(b => b.onclick = () => { if(dsAdd(+b.dataset.dropset)) renderSession(v); });
  $$('[data-addset]',v).forEach(b => b.onclick = () => { const it=s.items[+b.dataset.addset], l=it.sets[it.sets.length-1]; it.sets.push({kg:l?l.kg:'', reps:l?l.reps:10, done:false}); saveSession(); renderSession(v); });
  $$('[data-move]',v).forEach(b => b.onclick = () => openMove(b.dataset.move));
  $$('[data-follow]',v).forEach(b => b.onclick = () => followMove(s.items[+b.dataset.follow].k, +b.dataset.follow));
  $$('[data-pace]',v).forEach(b => b.onclick = () => paceMove(s.items[+b.dataset.pace].k, +b.dataset.pace)); $$('[data-tempo]',v).forEach(b => b.onclick = () => tempoRun(+b.dataset.tempo));
  $$('[data-wu]',v).forEach(b => b.onclick = () => { const [i,n]=b.dataset.wu.split(':').map(Number), it=s.items[i]; it.wu=it.wu||[]; const p=it.wu.indexOf(n); if(p>=0) it.wu.splice(p,1); else { it.wu.push(n); navigator.vibrate && navigator.vibrate(20); }
    const plan=wuPlan(it.k, wuTop(it)); if(p<0 && plan.length && it.wu.length>=plan.length){ toast('준비 세트 끝! 이제 본 세트예요'); const c=LS.get('wu',0)+1; LS.set('wu', c); } saveSession(); renderSession(v); });
  $('#restAutoT',v) && ($('#restAutoT',v).onclick = () => { settings.restAuto = settings.restAuto===false; saveSettings(); renderSession(v); });
  $$('[data-sson]',v).forEach(b => b.onclick = () => { const i=+b.dataset.sson, id=Date.now()%100000+1; s.items[i].ss=id; s.items[i+1].ss=id; saveSession(); LS.set('ss', LS.get('ss',0)+1); toast('슈퍼세트로 묶었어요. 번갈아 하고 사이엔 15초만 쉬어요'); renderSession(v); });
  $$('[data-ssoff]',v).forEach(b => b.onclick = () => { const i=+b.dataset.ssoff; delete s.items[i].ss; delete s.items[i+1].ss; saveSession(); renderSession(v); });
  $$('[data-wuoff]',v).forEach(b => b.onclick = () => { s.items[+b.dataset.wuoff].wuOff=1; saveSession(); renderSession(v); });
  $('#addEx',v).onclick = () => pickMoveSheet(k => { const r=rx(EXK[k]); s.items.push({k, sets:Array.from({length:r.sets}, () => ({kg:suggestKg(EXK[k])||'', reps:r.target, done:false}))}); saveSession(); renderSession(v); });
  $('#quitBtn',v).onclick = e => { if(!confirmInline(e.currentTarget, '정말 그만둘까요?')) return; tmr.onEnd=null; S.session=null; saveSession(); stopTimer(); wakeLock && wakeLock.release().catch(()=>{}); renderToday(); };
  $('#finBtn',v).onclick = finishSession;
  $('#resumeBtn',v) && ($('#resumeBtn',v).onclick = resumeGuide);
}
setInterval(() => { const el=$('#liveDur'); if(el && S.session) el.innerHTML=`${Math.round((Date.now()-S.session.start)/60000)}<em>분</em>`; const et=$('#etaLine'); if(et && S.session) et.innerHTML=etaHtml(S.session); }, 20000);
/* 남은 시간 예측: 마친 세트가 3개 넘으면 지금까지 세트당 걸린 시간(1.2~6분), 아니면 동작별 대략(횟수 동작 40초+쉬기, 초 동작 목표초+쉬기), 분 동작은 목표 분 그대로 */
function sessEta(s){
  const all=[]; (s.items||[]).forEach(it => { const e=EXK[it.k]; if(!e) return; it.sets.forEach(x => all.push({e,k:it.k,x})); });
  const done=all.filter(o => o.x.done), left=all.filter(o => !o.x.done); if(!all.length) return null;
  const el=(Date.now()-s.start)/60000, doneNonMin=done.filter(o => o.e.u!=='min').length;
  const per=doneNonMin>=3 ? Math.min(6, Math.max(1.2, (el-done.filter(o => o.e.u==='min').reduce((a,o) => a+(+o.x.reps||0),0))/doneNonMin)) : null;
  const est=o => o.e.u==='min' ? (+o.x.reps||10) : per!=null ? per : ((o.e.u==='sec'?(+o.x.reps||30):40)+restFor(o.k).sec)/60;
  const min=Math.round(left.reduce((a,o) => a+est(o),0));
  return {done:done.length, total:all.length, left:left.length, min, end:new Date(Date.now()+min*60000), learned:per!=null};
}
function etaHtml(s){ const r=sessEta(s); if(!r) return ''; const pct=Math.round(r.done/r.total*100);
  if(!r.left) return `<div class="eta"><div class="progress"><i style="width:100%"></i></div><small>모든 세트를 마쳤어요. [운동 마치기]를 눌러 기록해요.</small></div>`;
  const hh=r.end.getHours(), mm=String(r.end.getMinutes()).padStart(2,'0');
  return `<div class="eta"><div class="progress"><i style="width:${pct}%"></i></div><small>${r.done}/${r.total}세트 · 남은 ${r.left}세트 약 <b>${Math.max(1,r.min)}분</b> · ${hh}:${mm}쯤 끝나요${r.learned?'':' (몇 세트 하면 내 속도로 맞춰요)'}</small></div>`; }
window.sessEta=sessEta;
/* 운동 후 기분(log.mood 1 힘듦·2 괜찮음·3 개운함)과 한 줄 메모(log.note): 마무리 화면에서 고르고, 기록 탭에서 모아 봐요 */
const MOODS=[[1,'😮‍💨','힘들었어요'],[2,'🙂','괜찮았어요'],[3,'😄','개운해요']];
const moodOf = v => MOODS.find(m => m[0]===v) || MOODS[1];
/* 세트 버티기: 같은 무게로 3세트+ 한 날의 첫 세트 대비 마지막 세트 횟수 감소율(최근 5번 평균). 25%+ 떨어지면 쉬는 시간 늘리기(gym.restAdj {k:초}), 8% 미만이면 무게 올려 보기 */
function dropScan(){ const by={};
  S.logs.forEach(l => (l.items||[]).forEach(it => { const e=EXK[it.k]; if(!e||e.u!=='reps') return; const st=(it.sets||[]).filter(x => +x.reps>0 && !x.drop); if(st.length<3) return;
    const kg0=+st[0].kg||0; if(!st.every(x => (+x.kg||0)===kg0)) return; const a=+st[0].reps, z=+st[st.length-1].reps; if(a<3) return;
    (by[it.k]||(by[it.k]=[])).push({d:l.date, drop:Math.max(0,1-z/a), a, z, kg:kg0, n:st.length}); }));
  return Object.entries(by).filter(([,v]) => v.length>=3).map(([k,v]) => { v.sort((x,y) => x.d<y.d?-1:1); const r=v.slice(-5), avg=r.reduce((t,x) => t+x.drop,0)/r.length, last=r[r.length-1]; return {k,e:EXK[k],avg,last,n:v.length}; }); }
function dropCardHtml(){ const R=dropScan(); if(!R.length) return ''; const adj=LS.get('restAdj',{})||{};
  const bad=R.filter(x => x.avg>=.25).sort((a,b) => b.avg-a.avg).slice(0,3), good=R.filter(x => x.avg<.08).sort((a,b) => a.avg-b.avg).slice(0,2);
  const row=x => `<div class="dr-r"><span class="grow"><b>${esc(x.e.n)}</b><small>${x.last.kg?x.last.kg+'kg · ':''}${x.last.a}회 → ${x.last.z}회 (${x.last.n}세트)</small></span><span class="dr-p ${x.avg>=.25?'bad':x.avg<.08?'ok':''}">${Math.round(x.avg*100)?'−'+Math.round(x.avg*100):0}%</span>`;
  return `<div class="card dr-card"><h2>세트 버티기 ${tip('같은 무게로 3세트 넘게 한 날, 첫 세트보다 마지막 세트 횟수가 얼마나 줄었는지 최근 5번 평균이에요. 많이 줄면 쉬는 시간이 짧거나 무게가 무거운 거예요.')}</h2>
    ${bad.length?`<p class="small" style="margin:0 0 6px">마지막 세트에서 횟수가 많이 떨어지는 동작이에요. 쉬는 시간을 늘리면 끝까지 같은 횟수를 지킬 수 있어요.</p>${bad.map(x => `${row(x)}<button class="btn sm ${adj[x.k]?'':'primary'}" data-radj="${x.k}">${adj[x.k]?`+${adj[x.k]}초 적용 중 · 되돌리기`:'쉬기 +30초'}</button></div>`).join('')}`:''}
    ${good.length?`<p class="small" style="margin:${bad.length?'10px':'0'} 0 6px">끝까지 거의 같은 횟수를 지켰어요. 다음엔 무게나 횟수를 조금 올려 봐요.</p>${good.map(x => `${row(x)}</div>`).join('')}`:''}
    ${!bad.length&&!good.length?`<p class="small" style="margin:0">세트마다 횟수가 알맞게 줄고 있어요(평균 ${Math.round(R.reduce((t,x) => t+x.avg,0)/R.length*100)}%). 지금 쉬는 시간이 잘 맞아요.</p>`:''}</div>`; }
window.dropScan=dropScan;
document.addEventListener('click', ev => { const b=ev.target.closest('[data-radj]'); if(!b) return; const k=b.dataset.radj, a=LS.get('restAdj',{})||{};
  if(a[k]){ delete a[k]; toast(`${EXK[k].n} 쉬는 시간을 원래대로 했어요`); } else { a[k]=30; toast(`${EXK[k].n} 쉬는 시간을 30초 늘렸어요`); } LS.set('restAdj',a); render(); });
/* 운동 메모 모아 보기: 마무리 때 쓴 한 줄 메모(log.note)와 동작 메모(gym.mnote)를 찾기. 운동 메모를 누르면 그날, 동작 메모를 누르면 동작 화면 */
function gnRows(q){ q=(q||'').trim().toLowerCase(); const hi=t => { const e=esc(t); if(!q) return e; const lo=e.toLowerCase(), qe=esc(q).toLowerCase(); let o='', i=0; for(;;){ const j=lo.indexOf(qe,i); if(j<0){ o+=e.slice(i); break; } o+=e.slice(i,j)+'<mark>'+e.slice(j,j+qe.length)+'</mark>'; i=j+qe.length; } return o; };
  const L=S.logs.filter(l => l.note && (!q || l.note.toLowerCase().includes(q) || (l.name||'').toLowerCase().includes(q))).slice(-60).reverse();
  const M=Object.entries(LS.get('mnote',{})||{}).filter(([k,t]) => t && EXK[k] && (!q || t.toLowerCase().includes(q) || EXK[k].n.toLowerCase().includes(q)));
  const a=L.map(l => `<button class="gn-it" data-day="${l.date}"><b>${fmtDay(l.date)}</b><small>${esc(l.name||'운동')}${l.mood?' · '+moodOf(l.mood)[1]:''}${l.dur?` · ${l.dur}분`:''}</small><p>${hi(l.note)}</p></button>`).join('');
  const b=M.map(([k,t]) => `<button class="gn-it mv" data-gnmove="${k}"><b>${esc(EXK[k].n)}</b><small>동작 메모</small><p>${hi(t)}</p></button>`).join('');
  return {html:(a||b)?`${a}${b?`<h3 class="gn-h">동작 메모</h3>${b}`:''}`:`<p class="small muted">${q?'맞는 메모가 없어요':'메모가 없어요'}</p>`, n:L.length, m:M.length}; }
function gnCardHtml(){ const all=S.logs.filter(l => l.note).length, mm=Object.values(LS.get('mnote',{})||{}).filter(Boolean).length; if(all+mm<2) return '';
  const r=gnRows('');
  return `<div class="card gn-card"><div class="spread"><h2>운동 메모 모아 보기 ${tip('운동을 마칠 때 쓴 한 줄 메모와 동작마다 적은 메모를 한곳에서 찾아요.')}</h2><small class="muted">운동 ${all} · 동작 ${mm}</small></div>
    <input type="search" id="gnQ" placeholder="찾기: 허리, 그립, 무릎…" aria-label="메모 찾기" style="width:100%;margin:4px 0 8px"><div class="gn-list" id="gnList">${r.html}</div></div>`; }
document.addEventListener('input', ev => { if(ev.target.id!=='gnQ') return; const box=$('#gnList'); if(box) box.innerHTML=gnRows(ev.target.value).html; });
document.addEventListener('click', ev => { const d=ev.target.closest('.gn-it[data-day]'), m=ev.target.closest('[data-gnmove]'); if(d && d.closest('#gnList') && !d.onclick){ dayDetail(d.dataset.day); } else if(m){ openMove(m.dataset.gnmove); } });
window.gnRows=gnRows;
function moodCardHtml(){
  const L=S.logs.filter(l => l.mood && l.type!=='sport').slice(-60); if(L.length<3) return '';
  const by=MOODS.map(([v,em,n]) => { const a=L.filter(l => l.mood===v); return {v,em,n,c:a.length, dur:a.length?Math.round(a.reduce((s,l) => s+(+l.dur||0),0)/a.length):0, sets:a.length?Math.round(a.reduce((s,l) => s+(l.items||[]).reduce((t,it) => t+it.sets.length,0),0)/a.length):0}; });
  const top=by.filter(x => x.c).sort((a,b) => b.c-a.c)[0], good=by[2], hard=by[0];
  let tipT=''; if(good.c>=2 && hard.c>=2){ tipT = hard.sets>good.sets+2 ? `힘들었던 날은 평균 ${hard.sets}세트로, 개운했던 날(${good.sets}세트)보다 많았어요. 세트를 조금 줄이면 더 개운하게 끝날 수 있어요.` : hard.dur>good.dur+10 ? `힘들었던 날은 평균 ${hard.dur}분으로 길었어요. ${good.dur}분 안팎이 나한테 잘 맞는 길이예요.` : '힘든 날과 개운한 날의 양은 비슷해요. 잠·컨디션 차이가 더 클 수 있어요.'; }
  const notes=S.logs.filter(l => l.note).slice(-3).reverse();
  return `<div class="card md-card"><h2>운동 후 기분 ${tip('운동을 마칠 때 고른 기분이에요. 어떤 양과 길이에서 개운하게 끝나는지 알 수 있어요.')}</h2>
    <p class="small muted" style="margin:0 0 8px">최근 ${L.length}번 중 ${top.em} ${top.n} ${top.c}번이 가장 많아요.</p>
    <div class="md-row">${by.map(x => `<div class="md-c ${x.c?'':'off'}"><b>${x.em}</b><span>${x.c}번</span><small>${x.c?`${x.dur}분 · ${x.sets}세트`:'—'}</small></div>`).join('')}</div>
    ${tipT?`<p class="small" style="margin:8px 0 0">${tipT}</p>`:''}
    ${notes.length?`<div class="md-notes">${notes.map(l => `<p class="small"><span class="muted">${fmtDay(l.date)}</span> ${l.mood?moodOf(l.mood)[1]:''} “${esc(l.note)}”</p>`).join('')}</div>`:''}</div>`;
}
/* 운동 시간대: log.start 시각으로 새벽·오전·오후·저녁·밤 나눠 횟수·평균 세트·신기록 비율·개운함 비율을 비교해요 */
const HR_B=[['새벽','🌅',4,8],['오전','☀️',8,12],['오후','🌤️',12,17],['저녁','🌆',17,21],['밤','🌙',21,28]];
const hrBucket = h => { const x=h<4?h+24:h; return HR_B.findIndex(b => x>=b[2] && x<b[3]); };
function hourData(){
  const L=S.logs.filter(l => l.start && l.type!=='sport' && l.type!=='test' && (l.items||[]).length).slice(-120);
  const hist=new Array(24).fill(0); L.forEach(l => hist[new Date(l.start).getHours()]++);
  const by=HR_B.map(([n,em]) => ({n,em,c:0,sets:0,pr:0,md:0,mdn:0,dur:0}));
  L.forEach(l => { const b=by[hrBucket(new Date(l.start).getHours())]; if(!b) return; b.c++; const its=l.items||[];
    b.sets+=its.reduce((t,it) => t+it.sets.length,0); b.dur+=+l.dur||0; if(its.some(it => it.sets.some(x => x.pr))) b.pr++; if(l.mood){ b.mdn++; if(l.mood===3) b.md++; } });
  by.forEach(b => { b.aSets=b.c?Math.round(b.sets/b.c):0; b.aDur=b.c?Math.round(b.dur/b.c):0; b.prR=b.c?b.pr/b.c:0; b.mdR=b.mdn?b.md/b.mdn:null; });
  const hs=L.map(l => { const d=new Date(l.start); return d.getHours()+d.getMinutes()/60; }).sort((a,b) => a-b);
  const med=hs.length?hs[Math.floor(hs.length/2)]:null;
  return {L, hist, by, med};
}
window.hourData=hourData;
function hourCardHtml(){
  const R=hourData(); if(R.L.length<5) return '';
  const mx=Math.max(1,...R.hist), used=R.by.filter(b => b.c);
  const top=used.slice().sort((a,b) => b.c-a.c)[0];
  const cand=used.filter(b => b.c>=3);
  let tipT='';
  if(cand.length>=2){
    const bp=cand.slice().sort((a,b) => b.prR-a.prR)[0], wp=cand.slice().sort((a,b) => a.prR-b.prR)[0];
    const mdC=cand.filter(b => b.mdn>=2), bm=mdC.slice().sort((a,b) => b.mdR-a.mdR)[0];
    if(bp.prR-wp.prR>=.15) tipT=`${bp.em} ${bp.n}에 할 때 신기록이 가장 자주 나와요(${Math.round(bp.prR*100)}%, ${wp.n} ${Math.round(wp.prR*100)}%). 무거운 날은 ${josa(bp.n,'으로','로')} 잡아 보세요.`;
    else if(bm && mdC.length>=2 && bm.mdR>=.5) tipT=`${bm.em} ${bm.n} 운동이 가장 개운하게 끝났어요(개운해요 ${Math.round(bm.mdR*100)}%).`;
    else tipT='시간대마다 성과가 비슷해요. 지금처럼 편한 시간에 꾸준히 하면 돼요.';
  } else tipT=`주로 ${top.n}에 운동해요. 다른 시간대도 3번쯤 해 보면 어느 때가 잘 맞는지 비교해 드려요.`;
  const hm=R.med==null?'':`${Math.floor(R.med)}시${Math.round((R.med%1)*60/10)*10?` ${Math.round((R.med%1)*60/10)*10}분`:''}`;
  return `<div class="card tod-card"><h2>내 운동 시간대 ${tip('운동을 시작한 시각으로 나눠 봤어요. 신기록은 그날 한 세트라도 최고 기록을 넘은 비율이에요.')}</h2>
    <p class="small muted" style="margin:0 0 8px">최근 ${R.L.length}번 중 ${top.em} ${top.n} ${top.c}번이 가장 많고, 보통 ${hm}쯤 시작해요.</p>
    <div class="hr-bars" aria-label="시각별 운동 횟수">${R.hist.map((c,h) => `<i style="height:${Math.round(4+c/mx*40)}px" class="${c?'':'z'}" title="${h}시 ${c}번"></i>`).join('')}</div>
    <div class="hr-ax small muted"><span>0시</span><span>6시</span><span>12시</span><span>18시</span><span>24시</span></div>
    <div class="hr-row">${R.by.map(b => `<div class="md-c ${b.c?'':'off'}"><b>${b.em}</b><span>${b.n} ${b.c}번</span><small>${b.c?`${b.aSets}세트 · ${b.aDur}분`:'—'}</small>${b.c?`<small>🏆 ${Math.round(b.prR*100)}%${b.mdR!=null?` · 😄 ${Math.round(b.mdR*100)}%`:''}</small>`:''}</div>`).join('')}</div>
    <p class="small" style="margin:8px 0 0">${tipT}</p></div>`;
}
/* 지난번과 비교: 같은 동작이 2개 이상(동작이 1~2개면 1개) 겹치는 가장 최근 운동을 찾아 동작별 가장 좋은 세트·세트 수·운동량·시간을 나란히 보여 줘요 */
function bestSetOf(it, w){ let b=null; (it.sets||[]).forEach(x => { const v=w&&+x.kg>0?e1rm(+x.kg,+x.reps||0):(+x.reps||0); if(!b||v>b.v) b={v,kg:+x.kg||0,reps:+x.reps||0}; }); return b; }
function finPrev(log){
  const ks=new Set((log.items||[]).map(it => it.k)), need=Math.min(2,ks.size); if(!need) return null;
  for(let i=S.logs.length-1;i>=0;i--){ const l=S.logs[i]; if(l.id===log.id || l.type==='sport' || l.type==='test' || !(l.items||[]).length) continue;
    const sh=l.items.filter(it => ks.has(it.k) && it.sets.length).length; if(sh>=need) return l; }
  return null;
}
function finCmpHtml(log){
  const pv=finPrev(log); if(!pv) return '';
  const fmt=(b,e) => !b?'—':e.w&&b.kg>0?`${b.kg}kg×${b.reps}`:`${b.reps}${e.u==='sec'?'초':e.u==='min'?'분':'회'}`;
  const rows=[]; let up=0, down=0;
  log.items.forEach(it => { const e=EXK[it.k]; if(!e) return; const o=pv.items.find(x => x.k===it.k); if(!o||!o.sets.length) return;
    const a=bestSetOf(o,e.w), b=bestSetOf(it,e.w); if(!a||!b) return; const d=b.v-a.v, eps=e.w?.3:.5, cl=d>eps?'up':d<-eps?'dn':'eq';
    if(cl==='up') up++; if(cl==='dn') down++;
    rows.push(`<div class="fc-r ${cl}"><span>${esc(e.n)}</span><small>${fmt(a,e)}</small><i>${cl==='up'?'▲':cl==='dn'?'▼':'='}</i><b>${fmt(b,e)}</b></div>`); });
  if(!rows.length) return '';
  const sets=l => l.items.reduce((t,it) => t+it.sets.length,0), s0=sets(pv), s1=sets(log);
  const vp=pv.vol>0&&log.vol>0?Math.round((log.vol/pv.vol-1)*100):null;
  const sum=[vp!=null?`운동량 ${vp>0?'+':''}${vp}%`:'', `세트 ${s1===s0?'같음':`${s0}→${s1}`}`, pv.dur&&log.dur?`${pv.dur}→${log.dur}분`:''].filter(Boolean).join(' · ');
  const msg=up&&!down?'모든 겹친 동작이 지난번보다 좋아졌어요!':up>down?`${up}개 동작이 지난번보다 늘었어요.`:down>up?'지난번보다 조금 가벼웠어요. 컨디션에 맞춘 것도 잘한 거예요.':'지난번과 비슷하게 해냈어요. 꾸준함이 실력이에요.';
  return `<div class="fin-cmp"><div class="spread"><h3 style="margin:0">지난번과 비교</h3><small class="muted">${fmtDay(pv.date)} · ${esc(pv.name||'')}</small></div>
    <div class="fc-rows">${rows.slice(0,6).join('')}</div><p class="small" style="margin:6px 0 0"><b>${msg}</b> <span class="muted">${sum}</span></p></div>`;
}
window.finCmpHtml=finCmpHtml;
/* 세트 간격: 세트를 마친 시각(x.at → 로그 t초)으로 같은 동작 안 세트 사이 걸린 시간(쉬기+세트). 10초~10분만, 추천 쉬는 시간+세트 어림(횟수 40초·초 동작 목표초)과 비교 */
function gapStats(log){ const G=[]; (log.items||[]).forEach(it => { const e=EXK[it.k]; if(!e||e.u==='min') return; const ts=(it.sets||[]).map(x => x.t).filter(t => t!=null).sort((a,b) => a-b);
    for(let j=1;j<ts.length;j++){ const g=ts[j]-ts[j-1]; if(g>=10&&g<=600) G.push({k:it.k,g,exp:restFor(it.k).sec+(e.u==='sec'?(+it.sets[j].reps||30):40)}); } });
  if(G.length<2) return null; const avg=Math.round(G.reduce((a,x) => a+x.g,0)/G.length), exp=Math.round(G.reduce((a,x) => a+x.exp,0)/G.length); return {n:G.length, avg, exp}; }
function gapHtml(log){ const r=gapStats(log); if(!r) return ''; const d=r.avg-r.exp;
  const msg=d>60?'생각보다 오래 쉬었어요. 쉬는 시간 타이머가 끝나면 바로 다음 세트를 시작해 보세요.':d<-30?'쉬는 시간보다 빨리 이어 갔어요. 힘이 남았다면 좋지만, 횟수가 떨어지면 조금 더 쉬어요.':'추천한 쉬는 시간에 잘 맞췄어요.';
  return `<p class="small fin-gap">⏱ 세트 사이 평균 <b>${fmtRest(r.avg)}</b> <span class="muted">(쉬기+세트 어림 ${fmtRest(r.exp)}, ${r.n}번)</span> · ${msg}</p>`; }
window.gapStats=gapStats;
async function finishSession(){
  const s=S.session; if(!s.items.some(it => it.sets.some(x => x.done))){
    if((s.sports||[]).length){ S.session=null; saveSession(); stopTimer(); wakeLock && wakeLock.release().catch(()=>{}); syncLink(); renderToday(); toast('오늘 연습을 마쳤어요. 기록에 저장했어요'); return; }
    return toast('마친 세트가 없어요. 세트를 마치면 체크를 눌러 주세요'); }
  s.end=Date.now(); const st=sessionStats(s);
  const prs=[]; s.items.forEach(it => { const e=EXK[it.k]; if(!e.w) return; it.sets.filter(x => x.done && +x.kg>0).forEach(x => { const v1=e1rm(+x.kg, +x.reps); const best=bestE1(it.k); if(v1>best+0.01 && !prs.some(p => p.k===it.k)) prs.push({k:it.k, kg:+x.kg, reps:+x.reps}); }); });
  const log={id:s.id, date:s.date, type:s.type, name:s.name, start:s.start, end:s.end, dur:Math.max(1,st.dur), vol:st.vol, kcal:st.kcal, items:s.items.map(it => ({k:it.k, ...(it.sch?{sch:it.sch}:{}), sets:it.sets.filter(x => x.done).map(x => Object.assign({kg:+x.kg||0, reps:+x.reps||0, done:true}, x.rpe?{rpe:x.rpe}:{}, x.pr?{pr:1}:{}, x.drop?{drop:1}:{}, x.at?{t:Math.max(0,Math.round((x.at-s.start)/1000))}:{}))})).filter(it => it.sets.length)};
  const lg0=lgScoreOf(), st0=streakInfo().n;
  S.logs.push(log); saveLogs(); S.session=null; saveSession(); stopTimer(); wakeLock && wakeLock.release().catch(()=>{});
  syncLink(); setTimeout(() => { try{ gymBadges(); }catch(e){} }, 1500);
  const lg1=lgScoreOf(), st1=streakInfo().n, cool=coolDown(log), wg=[...new Set(log.items.map(it => EXK[it.k] && EXK[it.k].g).filter(g => REC_G.includes(g)))];
  let ranked=''; if(settings.autoRank && await sbUser()) ranked = await submitRank().then(() => '이번 주 기록을 랭킹에 올렸어요.').catch(e => '랭킹 올리기: '+e.message);
  openSheet(`<h2>수고했어요</h2><p class="sub">${esc(log.name)}, ${fmtDay(log.date)}</p>
    <div class="stats"><div class="stat"><small>시간</small><b>${log.dur}<em>분</em></b></div><div class="stat"><small>운동량</small><b>${num(log.vol)}<em>kg</em></b></div><div class="stat"><small>열량</small><b>${num(log.kcal)}<em>kcal</em></b></div></div>
    ${prs.length?`<h3>새 최고 기록</h3><div class="chips">${prs.map(p => `<span class="tag ok">${esc(EXK[p.k].n)} ${p.kg}kg × ${p.reps}</span>`).join('')}</div>`:''}
    ${finCmpHtml(log)}${gapHtml(log)}
    <div class="fin-lines"><div><b>리그 점수 +${num(Math.max(0, Math.round(lg1-lg0)))}</b><small>이번 주 ${num(Math.round(lg1))}점 · ${esc(LG_TIERS[lgState().tier])}</small></div>${st1>st0?`<div><b>연속 ${st1}일</b><small>${st1>=7?'한 주를 꽉 채웠어요':'내일도 이어 가요'}</small></div>`:''}</div>
    <div class="fin-mood"><small>오늘 운동 어땠어요? (안 골라도 돼요)</small><div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px">${MOODS.map(([v,em,n]) => `<button class="chip" data-mood="${v}"><span>${em} ${n}</span></button>`).join('')}</div><input type="text" id="finNote" maxlength="80" placeholder="한 줄 메모 (예: 어깨가 가벼웠다)" aria-label="한 줄 메모" style="margin-top:8px;width:100%"></div>${crwFinHtml(log)}
    ${wg.length?`<p class="small" style="margin:10px 0 0">${josa(wg.map(g => D.GROUPS[g]).join('·'),'은','는')} 하루이틀 쉬어 가면 더 좋아요. 다음 운동은 다른 부위가 개운해요.</p>`:''}
    ${cool.length?`<h3>마무리 스트레칭</h3><div class="list">${cool.map(e => `<div class="li"><div class="grow"><b>${esc(e.n)}</b><small>${esc((e.cue||[])[0]||'')}</small></div><small class="muted">${e.u==='sec'?'30초':'10회'}</small></div>`).join('')}</div>`:''}
    <p class="small muted">${ranked || (sbOn()?'로그인하면 이번 주 운동량이 랭킹에 올라가요.':'')}</p>
    <div class="foot"><button class="btn" id="imgRes">이미지</button><button class="btn" id="shareRes">${ico('share')}나누기</button><button class="btn primary" id="okRes">확인</button></div>`, sh => {
    const keepNote = () => { const t=$('#finNote',sh).value.trim(), L=S.logs.find(x => x.id===log.id); if(L && (t||L.note)){ if(t) L.note=t; else delete L.note; saveLogs(); } };
    $$('[data-mood]',sh).forEach(b => b.onclick = () => { const L=S.logs.find(x => x.id===log.id); if(!L) return; const v=+b.dataset.mood; if(L.mood===v) delete L.mood; else L.mood=v; saveLogs(); $$('[data-mood]',sh).forEach(x => x.classList.toggle('on', +x.dataset.mood===L.mood)); });
    $('#finNote',sh).onchange = keepNote;
    $('#okRes',sh).onclick = () => { keepNote(); closeSheet(); renderToday(); };
    $('#imgRes',sh).onclick = async () => { if(!window.NookShare) return toast('잠시 뒤 다시 눌러 주세요'); try{
      const r=await NookShare.save({room:'운동방', title:log.name, sub:`${fmtDay(log.date)} · ${LG_TIERS[lgState().tier]} 리그`, file:`gym-${log.date}`,
        stats:[['시간', log.dur+'분', ''], ['운동량', num(log.vol)+'kg', ''], ['열량', num(log.kcal)+'kcal', ''], ['리그 점수', '+'+num(Math.max(0, Math.round(lg1-lg0))), `이번 주 ${num(Math.round(lg1))}점`]],
        rowsTitle: prs.length?'새 최고 기록':'오늘 한 동작', rows: prs.length? prs.map(p => [EXK[p.k].n, `${p.kg}kg × ${p.reps}`, '새 기록']) : log.items.slice(0,3).map(it => [EXK[it.k].n, `${it.sets.length}세트 · ${it.sets.reduce((a,x) => a+(+x.reps||0), 0)}${EXK[it.k].u==='sec'?'초':'회'}${it.sets.some(x => +x.kg>0)?` · 최고 ${Math.max(...it.sets.map(x => +x.kg||0))}kg`:''}`, ''])});
      if(r==='saved') toast('이미지를 저장했어요'); }catch(e){ toast(e.message); } };
    $('#shareRes',sh).onclick = () => shareText(`블레스 누크 운동방: ${log.name} ${log.dur}분, 운동량 ${num(log.vol)}kg${prs.length?`, 새 기록 ${prs.map(p => EXK[p.k].n+' '+p.kg+'kg').join(', ')}`:''}`);
  });
}
/* ---------- 준비 운동 3분: 오늘 짠 동작 부위에 맞춰 6가지 × 30초, 다 하면 오늘 운동으로 이어져요(gym.warm 횟수) ---------- */
const WARM={base:[['제자리 걷기','팔을 크게 흔들며 가볍게 걸어요'],['팔 크게 돌리기','앞으로 10번, 뒤로 10번 천천히']],
  up:[['벽 짚고 가슴 열기','손을 벽에 대고 몸을 돌려 가슴 앞쪽을 늘여요'],['어깨 으쓱·돌리기','어깨를 귀까지 올렸다가 뒤로 둥글게 내려요'],['고양이·소 자세','네발로 등을 둥글게, 다시 길게 펴요']],
  low:[['고관절 돌리기','한 발로 서서 무릎으로 큰 원을 그려요(양쪽)'],['맨몸 스쿼트 천천히','3초 내려가고 3초 올라와요'],['뒤꿈치 들기','발뒤꿈치를 천천히 들었다 내려요']],
  core:[['데드버그 천천히','허리를 바닥에 붙이고 팔다리를 번갈아 뻗어요']]};
function warmPlan(plan){ const gs=new Set(((plan&&plan.items)||[]).map(x => EXK[x.k] && EXK[x.k].g)), up=['chest','back','shoulder','arm'].some(g => gs.has(g)), low=['legs','glute'].some(g => gs.has(g));
  let L=[...WARM.base]; if(up && low) L.push(WARM.up[0], WARM.up[1], WARM.low[0], WARM.low[1]); else if(low) L.push(...WARM.low, WARM.core[0]); else L.push(...WARM.up, WARM.core[0]); return L.slice(0,6); }
function warmUp(plan, then){ const L=warmPlan(plan), T=30; let i=0, t=T, iv=null;
  openSheet(`<h2>준비 운동 3분</h2><p class="sub">오늘 운동에 맞춘 ${L.length}가지, 하나에 ${T}초예요.</p>
    <div class="wu-now"><small id="wuN">1 / ${L.length}</small><b id="wuT">${L[0][0]}</b><p id="wuD">${L[0][1]}</p><div class="wu-ring"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="22"/><circle cx="26" cy="26" r="22" class="on" id="wuC"/></svg><span id="wuS">${T}</span></div></div>
    <ol class="wu-list">${L.map((x,j) => `<li data-wu="${j}">${esc(x[0])}</li>`).join('')}</ol>
    <div class="foot"><button class="btn" id="wuSkip">건너뛰기</button><button class="btn primary" id="wuGo">${ico('play')}시작</button></div>`, sh => {
    const C=2*Math.PI*22, draw=() => { $('#wuN',sh).textContent=`${i+1} / ${L.length}`; $('#wuT',sh).textContent=L[i][0]; $('#wuD',sh).textContent=L[i][1]; $('#wuS',sh).textContent=t;
      $('#wuC',sh).style.strokeDasharray=C; $('#wuC',sh).style.strokeDashoffset=C*(1-t/T); $$('[data-wu]',sh).forEach(li => li.className=+li.dataset.wu<i?'done':+li.dataset.wu===i?'on':''); };
    const end=done => { clearInterval(iv); iv=null; closeSheet(); if(done){ LS.set('warm', (LS.get('warm',0)||0)+1); toast('몸이 풀렸어요. 오늘 운동을 시작해요'); then && setTimeout(then, 300); } };
    draw(); $('#wuSkip',sh).onclick=() => end(false);
    $('#wuGo',sh).onclick=() => { if(iv) return; $('#wuGo',sh).hidden=true; iv=setInterval(() => { if(!document.body.contains($('#wuS',sh))){ clearInterval(iv); return; } t--; if(t<=0){ i++; t=T; navigator.vibrate && navigator.vibrate(60); try{ beep(); }catch(e){} if(i>=L.length) return end(true); } draw(); }, 1000); }; }); }
/* ---------- 몸 풀기 코스: 아침·책상·자기 전 정해진 스트레칭을 타이머로 안내, 끝나면 기록(type 'mob') ---------- */
const MOB={
  morning:{n:'아침 깨우기', ico:'☀️', d:'굳은 몸을 깨워요', L:[['목 천천히 돌리기','한쪽으로 다섯 번, 반대로 다섯 번 크게 돌려요.',30],['어깨 으쓱·돌리기','어깨를 귀까지 올렸다가 뒤로 크게 돌려 내려요.',30],['고양이·소 자세','네발로 엎드려 등을 둥글게 말았다가 천천히 펴요.',40],['옆구리 늘리기','두 팔을 위로 뻗고 한쪽으로 기울여요. 20초씩 번갈아요.',40],['고관절 돌리기','손을 허리에 얹고 골반으로 큰 원을 그려요.',40],['앞으로 숙이기','무릎을 살짝 굽힌 채 상체를 늘어뜨려 허벅지 뒤를 늘려요.',40],['종아리 늘리기','벽을 짚고 한 발을 뒤로 빼 뒤꿈치를 눌러요. 15초씩.',30],['깊게 숨쉬기','코로 4초 들이쉬고 입으로 6초 내쉬어요.',30]]},
  desk:{n:'책상 휴식', ico:'💻', d:'앉아 있다 쉬는 3분', L:[['목 옆 늘리기','한 손으로 머리를 살짝 당겨 귀를 어깨 쪽으로. 15초씩.',30],['가슴 펴기','손을 등 뒤로 깍지 끼고 가슴을 앞으로 내밀어요.',30],['손목 늘리기','팔을 앞으로 뻗어 손가락을 몸 쪽으로 당겨요. 15초씩.',30],['앉아서 비틀기','의자 등받이를 잡고 상체를 천천히 돌려요. 15초씩.',30],['4자 엉덩이 늘리기','발목을 반대 무릎에 올리고 상체를 앞으로 숙여요. 15초씩.',30],['일어나 까치발','일어나서 뒤꿈치를 천천히 올렸다 내려요.',30]]},
  night:{n:'자기 전 이완', ico:'🌙', d:'몸을 풀고 잠들 준비', L:[['아기 자세','무릎 꿇고 엉덩이를 뒤꿈치에, 팔은 앞으로 길게 뻗어요.',60],['무릎 가슴으로 당기기','누워서 두 무릎을 안고 좌우로 살살 흔들어요.',45],['누워서 비틀기','누운 채 한쪽 무릎을 반대편으로 넘겨요. 30초씩.',60],['90/90 고관절','앉아서 두 다리를 90도로 접고 앞다리 쪽으로 숙여요. 30초씩.',60],['다리 벽에 올리기','벽에 엉덩이를 붙이고 다리를 올린 채 쉬어요.',90],['4-7-8 호흡','4초 들이쉬고, 7초 참고, 8초 내쉬어요.',45]]},
  roll:{n:'폼롤러 풀기', ico:'🌀', d:'운동 다음 날 뭉친 곳', L:[['종아리 굴리기','폼롤러를 종아리 밑에 두고 손으로 몸을 받쳐 발목~무릎 아래를 천천히 오가요. 아픈 곳에선 5초 멈춰요.',45],['허벅지 앞 굴리기','엎드려 허벅지 앞을 올리고 팔꿈치로 받쳐 무릎 위~골반 아래를 굴려요.',45],['허벅지 바깥 굴리기','옆으로 누워 허벅지 바깥을 올려요. 너무 아프면 위쪽 발을 바닥에 짚어 무게를 덜어요.',45],['엉덩이 굴리기','앉은 채 한쪽 발목을 반대 무릎에 올리고 그쪽 엉덩이로 기울여 굴려요.',45],['등 위쪽 굴리기','폼롤러를 날개뼈 밑에 가로로 두고 손은 머리 뒤. 허리는 굴리지 말고 등 위쪽만요.',45],['옆구리(광배) 굴리기','옆으로 누워 겨드랑이 아래를 올리고 팔을 머리 위로 뻗어 살살 오가요.',40]]},
  hip:{n:'허리·골반 풀기', ico:'🪑', d:'오래 앉은 날 허리가 뻐근할 때', L:[['무릎 꿇고 엉덩이 앞 늘리기','한쪽 무릎을 바닥에 대고 엉덩이를 살짝 앞으로 밀어요. 허리를 젖히지 말고 배에 힘. 20초씩.',40],['비둘기 자세','앞다리를 접어 몸 앞에 두고 뒷다리는 길게. 상체를 천천히 숙여요. 20초씩.',45],['엉덩이 들기','누워서 무릎을 세우고 엉덩이를 들어 2초 버티고 내려요. 천천히 10번.',40],['버드독','네발 자세에서 반대쪽 팔·다리를 길게 뻗고 3초 버텨요. 번갈아.',40],['누워서 다리 들어 뒤 허벅지 늘리기','누워서 한쪽 다리를 펴서 들고 수건으로 살살 당겨요. 20초씩.',40],['아기 자세 숨쉬기','무릎 꿇고 엎드려 등으로 숨을 크게 들이마시고 길게 내쉬어요.',40]]},
  upper:{n:'어깨·등 풀기', ico:'🙆', d:'폰·컴퓨터로 굽은 어깨', L:[['벽 천사','벽에 등·머리를 붙이고 팔을 W→Y 모양으로 천천히 올렸다 내려요.',45],['문틀 가슴 늘리기','문틀에 팔꿈치를 어깨높이로 대고 한 발 앞으로 나가 가슴을 펴요. 20초씩.',40],['실 꿰기 자세','네발 자세에서 한 팔을 반대쪽 겨드랑이 밑으로 넣어 어깨를 바닥에 대요. 15초씩.',40],['턱 당기기','등을 펴고 턱을 뒤로 쑥 당겨 3초 버텨요. 이중턱이 생기면 맞아요. 10번.',30],['팔 크게 돌리기','팔을 펴고 앞으로 10번, 뒤로 10번 크게 원을 그려요.',30],['광배 늘리기','의자나 탁자에 두 손을 얹고 엉덩이를 뒤로 빼며 가슴을 바닥 쪽으로 내려요.',40]]}};
/* 몸 풀기 코스 추천: 최근 4일 부위별 피로(recovery)와 지금 시각으로 하나 골라 '추천' 표시 */
function mobPick(){ let f={}; try{ f=recovery(); }catch(e){}
  const mx=gs => Math.max(...gs.map(g => f[g]||0)), lo=mx(['legs','glute']), mid=mx(['back','core']), up=mx(['chest','shoulder','arm']);
  const best=[['roll',lo,'하체를 최근에 많이 써서'],['hip',mid,'등·허리를 최근에 써서'],['upper',up,'상체를 최근에 많이 써서']].sort((a,b) => b[1]-a[1])[0];
  if(best[1]>=.45) return {k:best[0], why:best[2]};
  const h=new Date().getHours(); return h<10?{k:'morning', why:'아침이라'}:h>=21?{k:'night', why:'잘 시간이 가까워서'}:{k:'desk', why:'낮에 앉아 있는 시간이 길어서'}; }
window.mobPick=mobPick;
function mobCardHtml(){ const cnt=LS.get('mob',{}), pk=mobPick();
  return `<div class="card mob-card"><h2>몸 풀기 코스 ${tip('정해진 스트레칭을 소리·진동과 함께 차례로 안내해요. 끝나면 가벼운 운동으로 기록되고 연속 기록에도 들어가요. 최근 운동한 부위와 지금 시각을 보고 하나를 추천해요.')}</h2>
    <p class="small muted" style="margin:-2px 0 8px">${pk.why} ${MOB[pk.k].ico} <b>${josa(MOB[pk.k].n,'을','를')}</b> 추천해요.</p>
    <div class="mob-grid">${Object.entries(MOB).sort((x,y) => (y[0]===pk.k)-(x[0]===pk.k)).map(([k,c]) => { const sec=c.L.reduce((a,x) => a+x[2],0); return `<button class="mob-b ${k===pk.k?'rec':''}" data-mob="${k}"><span class="mob-i">${c.ico}</span><b>${c.n}${k===pk.k?' <span class="tag new">추천</span>':''}</b><small>${Math.round(sec/60)}분 · ${c.d}${cnt[k]?` · ${cnt[k]}번`:''}</small></button>`; }).join('')}</div></div>`; }
function mobRun(k){ const c=MOB[k], L=c.L; let i=0, t=L[0][2], iv=null; const t0=Date.now();
  openSheet(`<h2>${c.ico} ${c.n}</h2><p class="sub">${L.length}가지 · 약 ${Math.round(L.reduce((a,x) => a+x[2],0)/60)}분</p>
    <div class="wu-now"><small id="wuN">1 / ${L.length}</small><b id="wuT">${esc(L[0][0])}</b><p id="wuD">${esc(L[0][1])}</p><div class="wu-ring"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="22"/><circle cx="26" cy="26" r="22" class="on" id="wuC"/></svg><span id="wuS">${t}</span></div></div>
    <ol class="wu-list">${L.map((x,j) => `<li data-wu="${j}">${esc(x[0])}</li>`).join('')}</ol>
    <div class="foot"><button class="btn" id="wuSkip">닫기</button><button class="btn" id="wuNext" hidden>다음 ›</button><button class="btn primary" id="wuGo">${ico('play')}시작</button></div>`, sh => {
    const C=2*Math.PI*22, draw=() => { const T=L[i][2]; $('#wuN',sh).textContent=`${i+1} / ${L.length}`; $('#wuT',sh).textContent=L[i][0]; $('#wuD',sh).textContent=L[i][1]; $('#wuS',sh).textContent=t;
      $('#wuC',sh).style.strokeDasharray=C; $('#wuC',sh).style.strokeDashoffset=C*(1-t/T); $$('[data-wu]',sh).forEach(li => li.className=+li.dataset.wu<i?'done':+li.dataset.wu===i?'on':''); };
    const step=() => { i++; navigator.vibrate && navigator.vibrate(60); try{ beep(); }catch(e){} if(i>=L.length) return end(true); t=L[i][2]; draw(); };
    const end=done => { clearInterval(iv); iv=null; closeSheet(); if(!done) return; if((Date.now()-t0)/1000 < L.reduce((a,x) => a+x[2],0)*.5){ toast('절반 넘게 하면 기록에 넣어 드려요'); return; } const cnt=LS.get('mob',{}); cnt[k]=(cnt[k]||0)+1; LS.set('mob', cnt);
      const dur=Math.max(1, Math.round((Date.now()-t0)/60000)); S.logs.push({id:uid(), date:today(), start:t0, end:Date.now(), name:c.n, type:'mob', dur, vol:0, kcal:Math.round(dur*2.5), items:[]}); saveLogs();
      try{ gymBadges(); }catch(e){} try{ syncLink(); }catch(e){} toast(`${c.n} 끝! 기록에 넣었어요`); renderToday(); };
    draw(); $('#wuSkip',sh).onclick=() => end(false); $('#wuNext',sh).onclick=() => { if(iv) step(); };
    $('#wuGo',sh).onclick=() => { if(iv) return; $('#wuGo',sh).hidden=true; $('#wuNext',sh).hidden=false; iv=setInterval(() => { if(!document.body.contains($('#wuS',sh))){ clearInterval(iv); return; } t--; if(t<=0) return step(); draw(); }, 1000); }; }); }
/* ---------- 움직임 간식: 오래 앉아 있다가 1분 짧게 움직이기, 하루 3번 목표. gym.snk {날짜:[{k,t}]} (운동 기록·리그와는 따로) ---------- */
const SNK=[['stair','🪜','계단 오르내리기','계단 한두 층을 빠르게 오르고 천천히 내려와요.',60],['squat','🦵','의자 스쿼트','의자에 엉덩이가 살짝 닿을 때까지 앉았다 일어나요. 15번쯤.',60],['wallpu','🧱','벽 푸시업','벽에 손을 짚고 가슴이 벽에 가까워지게 굽혔다 펴요.',45],
  ['calf','🦶','발뒤꿈치 들기','책상을 잡고 발뒤꿈치를 높이 들었다 천천히 내려요.',45],['march','🚶','제자리 빠르게 걷기','무릎을 높이 들며 팔을 크게 흔들어요.',60],['neck','🙆','목·어깨 돌리기','어깨를 크게 뒤로 5번, 앞으로 5번 돌리고 목을 천천히 좌우로 기울여요.',45]];
const SNK_GOAL=3;
function snkDay(d){ return (LS.get('snk',{})[d]||[]); }
function snkStreak(){ let n=0, d=today(); if(snkDay(d).length<SNK_GOAL) d=addDays(d,-1); while(snkDay(d).length>=SNK_GOAL){ n++; d=addDays(d,-1); } return n; }
/* ---------- 계단 오르기 기록: 오늘 오른 층수를 눌러 남기면 높이(층×층고)·열량(몸무게×9.8×높이÷효율 0.2)·7일 막대·누적 높이로 랜드마크 정복. gym.stairs {날짜:층}, gym.stairH 층고 ---------- */
const ST_LM=[[100,'아파트 33층 높이(100m)','🏢'],[249,'63빌딩(249m)','🏙️'],[262,'남산(262m)','⛰️'],[555,'롯데월드타워(555m)','🏙️'],[836,'북한산 백운대(836m)','⛰️'],[1708,'설악산 대청봉(1,708m)','🏔️'],[1950,'한라산(1,950m)','🌋'],[3776,'후지산(3,776m)','🗻'],[4808,'몽블랑(4,808m)','🏔️'],[5895,'킬리만자로(5,895m)','🌍'],[8849,'에베레스트(8,849m)','🏔️']];
const stH=() => +LS.get('stairH',3)||3;
function stData(){ const Z=LS.get('stairs',{}), t=today(), h=stH(), tot=Object.values(Z).reduce((a,b) => a+(+b||0),0);
  const wk=Array.from({length:7},(_,i) => { const d=addDays(t, i-6); return [d, Z[d]||0]; });
  let streak=0; for(let i=0;i<400;i++){ const d=addDays(t,-i); if(Z[d]>0) streak++; else if(i>0) break; }
  const m=tot*h, done=ST_LM.filter(x => m>=x[0]), next=ST_LM.find(x => m<x[0]);
  return {Z, t, h, today:Z[t]||0, wk, tot, m, done, next, streak, kcal:f => Math.round(bodyKg()*9.8*f*h/0.2/4184)}; }
function stCardHtml(){ const D=stData(), mx=Math.max(10,...D.wk.map(x => x[1])), wkSum=D.wk.reduce((a,x) => a+x[1],0);
  const last=D.done[D.done.length-1], pct=D.next?Math.round((D.m-(last?last[0]:0))/(D.next[0]-(last?last[0]:0))*100):100;
  return `<div class="card st-card"><div class="spread"><h2>🪜 계단 오르기 ${tip('엘리베이터 대신 계단으로 오른 층수를 눌러 남겨요. 높이는 층수×층고(기본 3m), 열량은 몸무게×중력×높이를 몸의 효율 20%로 나눠 어림해요. 내려오는 건 세지 않아요. 누적 높이로 남산부터 에베레스트까지 올라가 봐요.')}</h2><span class="small muted">${D.streak>1?`${D.streak}일 연속`:''}</span></div>
    <div class="st-top"><div><b>${D.today}</b><small>오늘 층</small></div><div><b>${num(Math.round(D.today*D.h))}</b><small>m</small></div><div><b>${D.kcal(D.today)}</b><small>kcal</small></div></div>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin:8px 0">${[1,3,5,10].map(n => `<button class="chip" data-stadd="${n}">+${n}층</button>`).join('')}${D.today?`<button class="chip ghost" data-stadd="-1" aria-label="1층 빼기">−1</button>`:''}</div>
    <div class="st-wk">${D.wk.map(([d,v]) => `<span title="${d} ${v}층"><i style="height:${Math.max(v?8:3, v/mx*100)}%" class="${d===D.t?'on':''}"></i><small>${'일월화수목금토'[parseYmd(d).getDay()]}</small></span>`).join('')}</div>
    <p class="small muted" style="margin:6px 0 0">7일 ${wkSum}층 · 누적 ${num(D.tot)}층 (${num(Math.round(D.m))}m)</p>
    ${D.next?`<div class="st-goal"><div class="spread small"><span>${last?`${last[2]} ${esc(last[1])} 넘음 → `:''}다음: <b>${esc(D.next[1])}</b></span><span>${num(Math.round(D.next[0]-D.m))}m 남음</span></div><div class="st-bar"><i style="width:${Math.max(2,pct)}%"></i></div></div>`
      :`<p class="small" style="margin:8px 0 0">🏔️ 에베레스트 높이를 넘었어요! 대단해요.</p>`}
    <div class="small muted" style="margin-top:6px">층고 <select id="stH" aria-label="층고">${[2.6,2.8,3,3.3,3.6].map(v => `<option value="${v}"${v===D.h?' selected':''}>${v}m</option>`).join('')}</select> (아파트 약 2.8m, 사무실 약 3.3m)</div></div>`; }
/* ---------- 하루 걸음 수: 폰 걸음 앱 숫자를 옮겨 적거나 건강 앱 CSV(S.health)를 써요. gym.walk {날:걸음} 400일, gym.walkGoal 기본 7000 ---------- */
function wlkData(){ const W=LS.get('walk',{}), H={}; (S.health||[]).forEach(h => { if(h.steps) H[h.date]=h.steps; }); const t=today(), goal=+LS.get('walkGoal',7000)||7000;
  const at=d => W[d]!=null?W[d]:(H[d]||0), wk=Array.from({length:7},(_,i) => { const d=addDays(t,i-6); return [d, at(d)]; });
  let streak=0; for(let i=0;i<400;i++){ const d=addDays(t,-i), v=at(d); if(v>=goal) streak++; else if(i>0) break; }
  let m30=0, n30=0, sum30=0; for(let i=0;i<30;i++){ const v=at(addDays(t,-i)); if(v){ n30++; sum30+=v; if(v>=goal) m30++; } }
  const stride=(+settings.height||170)*.415/100, kg=bodyKg();
  return {W, t, goal, today:at(t), y:at(addDays(t,-1)), wk, streak, m30, avg30:n30?Math.round(sum30/n30):0, km:n => Math.round(n*stride/100)/10, kcal:n => Math.round(n*.00057*kg), src:W[t]==null&&H[t]?'csv':''}; }
/* ---------- 출퇴근 운동: 걷기·자전거·달리기로 출근/퇴근한 날 체크 → 이번 주 분·kcal·아낀 교통비·줄인 탄소, 8주 막대. gym.cmt {mode,min,km,from,fare,log{날:{am,pm}}} ---------- */
const CMT_M={walk:['🚶','걷기',3.5],bike:['🚲','자전거',6.8],run:['🏃','달리기',8.3],kick:['🛴','킥보드(전동 아님)',5]};
const CMT_F={bus:['버스',.08],subway:['지하철',.03],car:['자가용',.19],none:['원래 걸어 다님',0]};
function cmtSt(){ return Object.assign({mode:'bike',min:25,km:6,from:'bus',fare:1500,log:{}}, LS.get('cmt',{})); }
function cmtPut(o){ LS.set('cmt', Object.assign(cmtSt(), o)); }
function cmtTrips(st,d){ const x=st.log[d]; return x?['am','pm'].filter(k => x[k]).map(k => x[k]):[]; }
function cmtSum(st,from,to){ let n=0,min=0,kcal=0,won=0,co2=0,km=0; const w=bw()||65, F=CMT_F[st.from]||CMT_F.none;
  Object.keys(st.log).forEach(d => { if(d<from||d>to) return; cmtTrips(st,d).forEach(m => { const M=CMT_M[m]||CMT_M.walk; n++; min+=+st.min||0; kcal+=M[2]*w*(+st.min||0)/60; km+=+st.km||0; won+=st.from==='car'?(+st.km||0)*150:st.from==='none'?0:(+st.fare||0); co2+=(+st.km||0)*F[1]; }); });
  return {n,min,kcal:Math.round(kcal),won:Math.round(won),co2,km}; }
function cmtCardHtml(){ const st=cmtSt(), t=today(), x=st.log[t]||{}, ws=weekStart(t), W=cmtSum(st,ws,t), M0=cmtSum(st,t.slice(0,8)+'01',t), A=cmtSum(st,'0000',t), M=CMT_M[st.mode]||CMT_M.bike;
  const wk=[]; for(let i=7;i>=0;i--){ const s0=addDays(ws,-7*i); wk.push([s0, cmtSum(st,s0,addDays(s0,6)).n]); } const mx=Math.max(10,...wk.map(v => v[1])); let streak=0; for(let i=wk.length-1;i>=0;i--){ if(wk[i][1]>=2) streak++; else if(i<wk.length-1) break; }
  const btn=(k,n) => `<button class="cmt-b${x[k]?' on':''}" data-cmt="${k}"><i>${x[k]?(CMT_M[x[k]]||M)[0]:'＋'}</i><b>${n}</b><small>${x[k]?`${(CMT_M[x[k]]||M)[1]} ✓`:`${M[1]} ${st.min}분`}</small></button>`;
  return `<div class="card cmt-card"><div class="spread"><h2>🚲 출퇴근 운동 ${tip('걷기·자전거·달리기로 출근하거나 퇴근한 날 눌러 두면 이번 주 움직인 시간과 열량, 버스·지하철 요금이나 자동차 기름값으로 아낀 돈, 줄인 탄소를 모아 보여 줘요. 열량은 몸무게와 운동 강도(MET)로 어림했고, 탄소는 1km당 자가용 0.19kg·버스 0.08kg·지하철 0.03kg으로 쳤어요. 자동차 비용은 1km당 150원(기름값)으로 쳐요. 운동 기록·주간 권장 운동량에는 들어가지 않아요.')}</h2><span class="small muted">${streak?`${streak}주 연속 주 2번+`:''}</span></div>
    <div class="cmt-row">${btn('am','출근')}${btn('pm','퇴근')}</div>
    <div class="st-top" style="margin-top:10px"><div><b>${W.n}<em>번</em></b><small>이번 주</small></div><div><b>${W.min}<em>분</em></b><small>${num(W.kcal)}kcal</small></div><div><b>${num(W.won)}<em>원</em></b><small>아낀 돈</small></div></div>
    <div class="st-wk cmt-wk">${wk.map(([d,v],i) => `<span title="${d} 주 ${v}번"><i style="height:${v?Math.max(6,v/mx*90):2}%" class="${v>=2?'ok':''} ${i===wk.length-1?'on':''}"></i><small>${i===wk.length-1?'이번':(+d.slice(5,7))+'/'+(+d.slice(8))}</small></span>`).join('')}</div>
    <p class="small muted" style="margin:6px 0 0">이번 달 ${M0.n}번 · ${num(M0.km)}km · 탄소 ${M0.co2.toFixed(1)}kg 줄임${A.n>M0.n?` · 모두 ${A.n}번, ${num(A.won)}원 아낌`:''}${A.co2>=22?` · 🌳 나무 ${Math.floor(A.co2/22)}그루가 1년 동안 흡수하는 양`:''}</p>
    <details class="cmt-set"${CMT_OPEN?' open':''}><summary class="small">내 출퇴근 설정 · ${M[1]} 편도 ${st.min}분 ${st.km}km · 원래 ${CMT_F[st.from][0]}</summary>
      <div class="cmt-f"><label>타고 가는 것<select id="cmtMode">${Object.entries(CMT_M).map(([k,v]) => `<option value="${k}"${k===st.mode?' selected':''}>${v[0]} ${v[1]}</option>`).join('')}</select></label>
      <label>편도 분<input type="number" id="cmtMin" min="3" max="180" value="${st.min}"></label><label>편도 km<input type="number" id="cmtKm" min="0" max="60" step=".5" value="${st.km}"></label>
      <label>원래 타던 것<select id="cmtFrom">${Object.entries(CMT_F).map(([k,v]) => `<option value="${k}"${k===st.from?' selected':''}>${v[0]}</option>`).join('')}</select></label><label${st.from==='car'||st.from==='none'?' hidden':''}>1번 요금(원)<input type="number" id="cmtFare" min="0" max="10000" step="50" value="${st.fare}"></label></div></details></div>`; }
var CMT_OPEN=false;
function cmtRedraw(){ const el=document.querySelector('.cmt-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=cmtCardHtml(); el.replaceWith(w.firstElementChild); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-cmt]'); if(b){ const st=cmtSt(), t=today(), x=st.log[t]||{}, k=b.dataset.cmt, was=cmtSum(st,weekStart(t),t).n;
    if(x[k]) delete x[k]; else x[k]=st.mode; if(Object.keys(x).length) st.log[t]=x; else delete st.log[t]; const ks=Object.keys(st.log).sort(); if(ks.length>400) ks.slice(0,ks.length-400).forEach(d => delete st.log[d]); cmtPut({log:st.log});
    const now=cmtSum(cmtSt(),weekStart(t),t).n; if(x[k]){ const M=CMT_M[st.mode]||CMT_M.walk; toast(was<2&&now>=2?`이번 주 두 번째 출퇴근 운동이에요 🎉`:`${M[0]} ${k==='am'?'출근':'퇴근'} ${st.min}분, 수고했어요`); } return cmtRedraw(); }
  if(ev.target.closest('.cmt-set summary')) CMT_OPEN=!ev.target.closest('details').open; });
document.addEventListener('change', ev => { const t=ev.target, M={cmtMode:'mode',cmtMin:'min',cmtKm:'km',cmtFrom:'from',cmtFare:'fare'}, k=M[t.id]; if(!k) return; let v=t.value;
  if(k!=='mode'&&k!=='from'){ v=parseFloat(v); if(!isFinite(v)||v<0) return toast('숫자를 다시 봐 주세요'); } cmtPut({[k]:v}); CMT_OPEN=true; setTimeout(cmtRedraw); });
window.__cmt={st:cmtSt, sum:cmtSum, html:cmtCardHtml};
function wlkCardHtml(){ const D=wlkData(), mx=Math.max(D.goal*1.2,...D.wk.map(x => x[1])), pct=Math.min(100, Math.round(D.today/D.goal*100)), wkAvg=Math.round(D.wk.reduce((a,x) => a+x[1],0)/7), left=Math.max(0, D.goal-D.today);
  return `<div class="card wlk-card"><div class="spread"><h2>👟 하루 걸음 ${tip('폰 걸음 앱(삼성 헬스·건강 앱 등)의 오늘 걸음 수를 옮겨 적으면 목표·연속 기록을 챙겨 줘요. 연결 탭에서 건강 앱 CSV를 가져온 날은 그 값을 써요. 거리는 키×0.415 보폭, 열량은 몸무게로 어림한 값이에요. 운동 기록·리그 점수와는 따로 세요.')}</h2><span class="small muted">${D.streak?`${D.streak}일 연속 목표`:`목표 ${num(D.goal)}`}</span></div>
    <div class="st-top"><div><b>${num(D.today)}</b><small>오늘 걸음${D.src?' (CSV)':''}</small></div><div><b>${D.km(D.today)}</b><small>km</small></div><div><b>${D.kcal(D.today)}</b><small>kcal</small></div></div>
    <div class="st-goal"><div class="spread small"><span>${pct>=100?'🎉 오늘 목표 채웠어요':`목표까지 <b>${num(left)}</b>걸음 (약 ${Math.max(1,Math.round(left/100))}분 걷기)`}</span><span>${pct}%</span></div><div class="st-bar"><i style="width:${Math.max(2,pct)}%"></i></div></div>
    <div class="row wlk-in" style="gap:6px;flex-wrap:wrap;margin:10px 0 8px;align-items:center"><select id="wlkDay" aria-label="날짜" style="width:auto;flex:none"><option value="0">오늘</option><option value="1">어제</option></select><input type="number" id="wlkN" inputmode="numeric" min="0" max="80000" step="1" placeholder="${D.today||'걸음 수'}" style="width:110px" aria-label="걸음 수"><button class="btn sm primary" id="wlkSave">적기</button>${[1000,3000].map(n => `<button class="chip" data-wlkadd="${n}">+${num(n)}</button>`).join('')}</div>
    <div class="st-wk wlk-wk">${D.wk.map(([d,v]) => `<span title="${d} ${num(v)}걸음"><i style="height:${v?Math.max(4,v/mx*78):2}%" class="${v>=D.goal?'ok':''} ${d===D.t?'on':''}"></i><small>${'일월화수목금토'[parseYmd(d).getDay()]}</small></span>`).join('')}</div>
    <p class="small muted" style="margin:6px 0 0">7일 평균 ${num(wkAvg)}걸음 · 30일 중 목표 ${D.m30}일${D.avg30?` · 30일 평균 ${num(D.avg30)}`:''} · <span style="color:#34C759">■</span> 목표 채운 날</p>
    <div class="small muted" style="margin-top:6px">하루 목표 <select id="wlkGoal" aria-label="하루 목표 걸음" style="width:auto;display:inline-block">${[4000,5000,6000,7000,8000,10000,12000].map(v => `<option value="${v}"${v===D.goal?' selected':''}>${num(v)}</option>`).join('')}</select> 걸음 (하루 7천 보쯤부터 건강 효과가 크다는 연구가 많아요)</div></div>`; }
function wlkRedraw(){ const el=document.querySelector('.wlk-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=wlkCardHtml(); el.replaceWith(w.firstElementChild); }
function wlkSet(d, n){ const W=LS.get('walk',{}), D0=wlkData(), was=D0.today>=D0.goal; W[d]=Math.max(0, Math.min(80000, Math.round(n))); const ks=Object.keys(W).sort(); if(ks.length>400) ks.slice(0, ks.length-400).forEach(k => delete W[k]); LS.set('walk', W); LS.set('walkN', (LS.get('walkN',0)||0)+1);
  const D=wlkData(); if(d===D.t && !was && D.today>=D.goal) toast(`🎉 오늘 ${num(D.goal)}걸음 채웠어요${D.streak>1?` · ${D.streak}일 연속`:''}`); else toast(`${d===D.t?'오늘':'어제'} ${num(W[d])}걸음 적었어요`); wlkRedraw(); }
document.addEventListener('click', ev => { const t=ev.target; if(t.closest('#wlkSave')){ const n=parseInt($('#wlkN').value,10); if(!(n>=0)) return toast('걸음 수를 숫자로 적어 주세요'); const d=addDays(today(), -(+$('#wlkDay').value||0)); return wlkSet(d, n); }
  const a=t.closest('[data-wlkadd]'); if(a){ const d=addDays(today(), -(+($('#wlkDay')||{}).value||0)), D=wlkData(); return wlkSet(d, (d===D.t?D.today:D.y)+(+a.dataset.wlkadd)); } });
document.addEventListener('keydown', ev => { if(ev.key==='Enter' && ev.target && ev.target.id==='wlkN'){ ev.preventDefault(); $('#wlkSave').click(); } });
document.addEventListener('change', ev => { if(ev.target && ev.target.id==='wlkGoal'){ LS.set('walkGoal', +ev.target.value); setTimeout(wlkRedraw); } });
window.__wlk={data:wlkData, set:wlkSet, html:wlkCardHtml};
function stRedraw(){ const el=document.querySelector('.st-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=stCardHtml(); el.replaceWith(w.firstElementChild); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-stadd]'); if(!b) return; const Z=LS.get('stairs',{}), t=today(), before=stData();
  Z[t]=Math.max(0, Math.min(500, (Z[t]||0)+(+b.dataset.stadd))); if(!Z[t]) delete Z[t]; LS.set('stairs', Z);
  const after=stData(); if(after.done.length>before.done.length){ const l=after.done[after.done.length-1]; toast(`${l[2]} 누적 ${l[1]} 높이를 넘었어요!`); if(typeof gymBadges==='function') try{ gymBadges(); }catch(e){} }
  else if(before.today<10 && after.today>=10) toast('오늘 10층 달성! 다리가 튼튼해져요 🦵');
  stRedraw(); });
document.addEventListener('change', ev => { if(ev.target && ev.target.id==='stH'){ LS.set('stairH', +ev.target.value); stRedraw(); } });
window.__st={data:stData, html:stCardHtml};
function snkCardHtml(){ const td=today(), L=snkDay(td), n=L.length, last=L.length?L[L.length-1].t:0, all=LS.get('snk',{}), hr=new Date().getHours();
  const since=last?Math.round((Date.now()-last)/60000):null, st=snkStreak();
  const nudge=n>=SNK_GOAL?'오늘 목표를 채웠어요! 더 움직여도 좋아요.':since!=null&&since>=120&&hr>=9&&hr<22?`마지막 간식이 ${Math.floor(since/60)}시간 전이에요. 1분만 일어나 볼까요?`:n?`오늘 ${n}번 했어요. ${SNK_GOAL-n}번 더 하면 목표예요.`:'오래 앉아 있었다면 1분만 움직여요. 하루 세 번이면 충분해요.';
  const days=[...Array(7)].map((_,i) => addDays(td,i-6));
  return `<div class="card snk-card"><div class="spread"><h2>움직임 간식 ${tip('운동이 아니어도, 오래 앉아 있다가 1분 정도 몸을 움직이면 혈당·뻐근함에 도움이 돼요. 하루 세 번이 목표예요. 운동 기록이나 리그 점수와는 따로 세요.')}</h2><span class="small muted">${st?`${st}일 연속`:''}</span></div>
    <div class="snk-dots">${[...Array(Math.max(SNK_GOAL,n))].map((_,i) => `<i class="${i<n?'on':''}"></i>`).join('')}<span class="small">${n}/${SNK_GOAL}</span></div>
    <p class="small" style="margin:6px 0 8px">${esc(nudge)}</p>
    <div class="snk-grid">${SNK.map(x => `<button class="snk-b" data-snk="${x[0]}"><span>${x[1]}</span><b>${x[2]}</b><small>${x[4]}초</small></button>`).join('')}</div>
    <div class="snk-wk">${days.map(d => { const c=(all[d]||[]).length; return `<span title="${d} ${c}번"><i style="height:${Math.min(1,c/SNK_GOAL)*100}%" class="${c>=SNK_GOAL?'full':''}"></i><small>${'일월화수목금토'[parseYmd(d).getDay()]}</small></span>`; }).join('')}</div></div>`; }
function snkRun(k){ const x=SNK.find(y => y[0]===k); if(!x) return; const T=x[4]; let t=T, iv=null; const t0=Date.now();
  openSheet(`<h2>${x[1]} ${esc(x[2])}</h2><p class="sub">${T}초 움직임 간식</p>
    <div class="wu-now"><b>${esc(x[2])}</b><p>${esc(x[3])}</p><div class="wu-ring"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="22"/><circle cx="26" cy="26" r="22" class="on" id="snkC"/></svg><span id="snkS">${t}</span></div></div>
    <div class="foot"><button class="btn" id="snkX">닫기</button><button class="btn" id="snkDone" hidden>다 했어요</button><button class="btn primary" id="snkGo">${ico('play')}시작</button></div>`, sh => {
    const C=2*Math.PI*22, draw=() => { $('#snkS',sh).textContent=t; const c=$('#snkC',sh); c.style.strokeDasharray=C; c.style.strokeDashoffset=C*(1-t/T); };
    const end=ok => { clearInterval(iv); iv=null; closeSheet(); if(!ok) return; if((Date.now()-t0)/1000<T*.5) return toast('절반 넘게 하면 세어 드려요');
      const A=LS.get('snk',{}), d=today(); (A[d]=A[d]||[]).push({k, t:Date.now()}); Object.keys(A).forEach(z => { if(z<addDays(d,-60)) delete A[z]; }); LS.set('snk', A);
      const n=A[d].length; toast(n===SNK_GOAL?'오늘 움직임 간식 목표 달성! 🎉':`움직임 간식 ${n}번째예요`); try{ navigator.vibrate && navigator.vibrate(n===SNK_GOAL?[60,60,120]:60); }catch(e){} try{ gymBadges(); }catch(e){} if(!S.session) renderToday(); };
    draw(); $('#snkX',sh).onclick=() => end(false); $('#snkDone',sh).onclick=() => end(true);
    $('#snkGo',sh).onclick=() => { if(iv) return; $('#snkGo',sh).hidden=true; $('#snkDone',sh).hidden=false; iv=setInterval(() => { if(!document.body.contains($('#snkS',sh))){ clearInterval(iv); return; } t--; if(t<=0){ try{ beep(); }catch(e){} return end(true); } draw(); }, 1000); }; }); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-snk]'); if(b) snkRun(b.dataset.snk); });
window.__snk={run:snkRun, streak:snkStreak};
function coolDown(log){ const M=D.EX.filter(e => e.g==='mobility'), by=Object.fromEntries(M.map(e => [e.k, e])), want=[];
  const gs=new Set(log.items.map(it => EXK[it.k] && EXK[it.k].g)); if(gs.has('legs')||gs.has('glute')) want.push('hamstretch','hipopen'); if(gs.has('back')||gs.has('core')||gs.has('chest')||gs.has('shoulder')||gs.has('arm')) want.push('catcow');
  return [...new Set(want)].map(k => by[k]).filter(Boolean).slice(0,2); }
function bestReps(k){ let b=0; S.logs.forEach(l => l.items.forEach(it => { if(it.k===k) it.sets.forEach(s => { if(!(+s.kg>0)) b=Math.max(b, +s.reps||0); }); })); return b; }
/* 세트를 마친 순간 신기록 확인: 무게 동작은 추정 1RM, 맨몸·초 동작은 최고 횟수/초 (지난 기록이 있을 때만) */
function checkLivePR(i, j){ const s=S.session, it=s&&s.items[i], x=it&&it.sets[j]; if(!x || !x.done || x.pr) return; const e=EXK[it.k]; if(e.u==='min') return;
  const mine=it.sets.filter((y,jj) => jj!==j && y.done && y.pr).length; if(mine) return; // 한 동작에 한 번만
  let msg='';
  if(e.w && +x.kg>0){ const b=bestE1(it.k); if(!b) return; const v=e1rm(+x.kg, +x.reps||0); if(v<=b+0.4) return; msg=`${e.n} 추정 1회 최대 ${Math.round(v)}kg (+${Math.max(1,Math.round(v-b))}kg)`; }
  else if(!e.w || !(+x.kg>0)){ const b=bestReps(it.k), r=+x.reps||0; if(!b || r<=b) return; msg=`${e.n} 최고 ${r}${e.u==='sec'?'초':'회'} (+${r-b})`; }
  if(!msg) return; x.pr=1; saveSession(); LS.set('livePR', LS.get('livePR',0)+1);
  try{ beep(); setTimeout(beep, 160); }catch(err){} navigator.vibrate && navigator.vibrate([60,40,60,40,140]); prBurst(msg); }
function prBurst(msg){ const d=document.createElement('div'); d.className='pr-burst'; d.setAttribute('role','status'); d.innerHTML=`<b>🏆 신기록!</b><span>${esc(msg)}</span>`;
  for(let k=0;k<14;k++){ const c=document.createElement('i'); c.style.setProperty('--a', (k/14*360)+'deg'); c.style.setProperty('--d', (60+Math.random()*50)+'px'); c.style.background=['#FFD60A','#FF9F0A','#34C759','#0A84FF','#FF375F'][k%5]; d.appendChild(c); }
  document.body.appendChild(d); setTimeout(() => d.classList.add('out'), 2600); setTimeout(() => d.remove(), 3200); }
function bestE1(k, excludeId){ let b=0; S.logs.forEach(l => { if(l.id===excludeId) return; l.items.forEach(it => { if(it.k===k) it.sets.forEach(s => { if(+s.kg>0) b=Math.max(b, e1rm(+s.kg, +s.reps)); }); }); }); return b; }

/* ---------- 자세 도우미: 오늘 운동을 한 흐름으로 (시범+카메라 → 저절로 저장 → 쉬는 시간 → 다음 세트·동작 → 종목 연습 → 기록) ---------- */
function stepKg(i, j, d){ const it=S.session.items[i], x=it.sets[j], kg=+x.kg||0, st=kg<10?1:2.5, sn=wkSnap(it.k, kg, d) ?? plSnap(it.k, kg, d), nv=sn!=null ? sn : Math.max(0, +(kg+d*st).toFixed(1));
  if(sn!=null && Math.abs(sn-kg)<1e-6) toast(d>0?'가진 무게 중 가장 무거워요':'가진 무게 중 가장 가벼워요');
  it.sets.forEach((y,jj) => { if(jj>=j && !y.done) y.kg=nv; }); saveSession(); }
function nextStep(){ const s=S.session; if(!s) return null; for(let i=0;i<s.items.length;i++){ const j=s.items[i].sets.findIndex(x => !x.done); if(j<0) continue;
    const g=ssGroup(i); if(g.length>1){ const dn=k => s.items[k].sets.filter(x => x.done).length, pend=g.filter(k => s.items[k].sets.some(x => !x.done)); const b=pend.reduce((a,k) => dn(k)<dn(a)?k:a, pend[0]); return {i:b, j:s.items[b].sets.findIndex(x => !x.done)}; }
    return {i,j}; } return null; }
/* 슈퍼세트: 붙어 있는 두 동작을 번갈아 하며 사이 휴식을 줄임(it.ss 같은 번호) */
function ssGroup(i){ const s=S.session, it=s&&s.items[i]; if(!it || !it.ss) return [i]; return s.items.map((x,k) => x.ss===it.ss?k:-1).filter(k => k>=0); }
const SS_OPP = {chest:'back', back:'chest', arm:'arm', legs:'core', core:'legs', glute:'core', shoulder:'back'};
function ssCan(a, b){ const ea=EXK[a.k], eb=EXK[b.k]; return ea.u!=='min' && eb.u!=='min' && ea.p!=='mob' && eb.p!=='mob' && a.sets.some(x => !x.done) && b.sets.some(x => !x.done); }
function ssGood(a, b){ const ea=EXK[a.k], eb=EXK[b.k]; return (ea.p==='push' && eb.p==='pull') || (ea.p==='pull' && eb.p==='push') || (SS_OPP[ea.g]===eb.g && (ea.g!==eb.g || ea.k!==eb.k)); }
function ssLink(i){ const s=S.session, a=s.items[i], b=s.items[i+1]; if(!a || !b) return ''; const lab='ABCDEFG';
  if(a.ss && a.ss===b.ss){ const n=[...new Set(s.items.map(x => x.ss).filter(Boolean))].indexOf(a.ss); return `<div class="ss-link on"><span>⇅ 슈퍼세트 ${lab[n]||''} · 번갈아 하고 사이 휴식 15초</span><button class="btn sm ghost" data-ssoff="${i}">풀기</button></div>`; }
  if(a.ss || b.ss || !ssCan(a, b)) return ''; const good=ssGood(a, b);
  return `<div class="ss-link"><button class="btn sm ${good?'':'ghost'}" data-sson="${i}" data-tip="두 동작을 번갈아 해요. 한 동작 뒤 15초만 쉬고 짝 동작으로 넘어가서 시간이 줄어요. 서로 다른 근육끼리 묶으면 힘이 덜 빠져요.">⇅ 슈퍼세트로 묶기${good?' · 추천':''}</button></div>`; }
function startGuided(plan, sports){ startSession(plan); S.session.guided=true; S.session.sports=(sports||[]).map(k => ({k, done:false})); saveSession(); guidedNext(); }
function guidedNext(){ const s=S.session; if(!s || !s.guided) return; s.paused=false; saveSession(); renderToday();
  const n=nextStep(); if(n) return guideStep(n.i, n.j);
  const sp=(s.sports||[]).find(x => !x.done); if(sp) return guideSport(sp);
  finishSession(); }
function guideStep(i, j){ const k=S.session.items[i].k, e=EXK[k];
  if(CAM.has(k) && e.u!=='min') followMove(k, i, {auto:true, onClose:pauseGuide}); else stepSheet(i, j); }
function pauseGuide(){ const s=S.session; if(!s) return; s.paused=true; saveSession(); tmr.onEnd=null; stopTimer(); renderToday(); toast('잠깐 멈췄어요. "이어서 하기"를 누르면 다시 시작해요'); }
function resumeGuide(){ if(!S.session) return; S.session.guided=true; guidedNext(); }
function restThen(i){ { const it0=S.session.items[i]; let jj=-1; it0.sets.forEach((x,j) => { if(x.done) jj=j; }); if(jj>=0) try{ checkLivePR(i, jj); checkGrad(i); }catch(err){ console.warn(err); } }
  const s=S.session, it=s.items[i], g=ssGroup(i), dn=k => s.items[k].sets.filter(x => x.done).length;
  let jd=-1; it.sets.forEach((x,j) => { if(x.done) jd=j; }); const rpe=EXK[it.k].u==='reps' && jd>=0 ? {i, j:jd} : null;
  const rf=restFor(it.k, jd>=0?it.sets[jd]:null);
  const toMate=g.length>1 && g.some(k => k!==i && s.items[k].sets.some(x => !x.done) && dn(k)<dn(i)), last=!toMate && g.every(k => s.items[k].sets.every(x => x.done)), sec=toMate?15:last?Math.max(60,rf.sec):rf.sec;
  const lab=toMate?'짝 동작으로':last?'다음 동작 준비':`쉬는 시간${rf.why?' · '+rf.why:''}`;
  if(!s.guided || s.paused) return startTimer(sec, lab, {rpe, next:toMate?nextStep():null});
  const n=nextStep(); if(!n && !(s.sports||[]).some(x => !x.done)) return guidedNext();
  startTimer(n?sec:20, n?lab:'잠깐 숨 고르기', {next:n, onEnd:guidedNext, rpe}); }
/* 동작마다 쉬는 시간: 큰 복합 동작은 길게, 작은 고립 동작·코어는 짧게, 방금 세트가 힘들었으면 +30초 */
function restKind(e){ if(e.w && ['squat','hinge'].includes(e.p)) return [1.6,'큰 동작']; if(e.w && ['push','pull','lunge'].includes(e.p)) return [1.25,'']; if(e.g==='core') return [.6,'코어'];
  if(['arm'].includes(e.p) || e.g==='arm' || e.k==='lateral' || e.p==='mob') return [.75,'작은 동작']; if(!e.w) return [.85,'']; return [1,'']; }
function restFor(k, x){ const e=EXK[k], base=G().rest; if(!e || settings.restAuto===false) return {sec:base, why:''}; const [m,w]=restKind(e); let sec=base*m, why=w;
  const adj=(LS.get('restAdj',{})||{})[k]||0; if(adj){ sec+=adj; why=(why?why+' · ':'')+`내가 정한 ${adj>0?'+':''}${adj}초`; }
  if(x && x.rpe===3){ sec+=30; why='힘들었으니 +30초'; } else if(x && x.rpe===1){ sec-=15; why='쉬웠으니 짧게'; }
  return {sec:Math.max(30, Math.min(240, Math.round(sec/15)*15)), why}; }
const fmtRest = sec => `${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}`;
function stepSheet(i, j){ const it=S.session.items[i], e=EXK[it.k], x=it.sets[j], timed=e.u!=='reps', unit=e.u==='min'?'분':e.u==='sec'?'초':'회';
  openSheet(`<h2>${esc(e.n)}</h2><p class="sub">${j+1}세트 / ${it.sets.length}세트 · 목표 ${x.reps}${unit}${e.w?` · ${x.kg||0}kg`:''}</p>${demoHTML(it.k)}<ol class="steps">${e.cue.map(c => `<li>${esc(c)}</li>`).join('')}</ol>
    <p class="small muted">${timed?'시작을 누르면 타이머가 끝날 때 저절로 다음으로 넘어가요.':'이 동작은 아직 카메라로 세지 못해요. 끝나면 눌러 주세요.'}</p>
    <div class="foot"><button class="btn ghost" id="gsPause">멈추기</button><button class="btn" id="gsSkip">건너뛰기</button><button class="btn primary" id="gsGo">${ico(timed?'play':'check')}${timed?'시작':'끝냈어요'}</button></div>`, s => {
    mountDemo(s, it.k);
    $('#gsPause',s).onclick = () => { closeSheet(); pauseGuide(); };
    $('#gsSkip',s).onclick = () => { it.sets=it.sets.filter(y => y.done); saveSession(); closeSheet(); guidedNext(); };
    $('#gsGo',s).onclick = () => { closeSheet();
      if(e.u==='min') openInterval({k:it.k, plan:intervalPlan(it.k, +x.reps||r0(e)), onDone:sec => { x.reps=String(Math.max(1, Math.round(sec/60))); x.done=true; saveSession(); restThen(i); }, onQuit:pauseGuide});
      else if(timed) startTimer(+x.reps, `${e.n} 하는 중`, {doing:true, onEnd:() => { x.done=true; saveSession(); restThen(i); }});
      else { x.done=true; saveSession(); restThen(i); } };
  });
}
/* ---------- 인터벌 코치(유산소·타바타) ---------- */
const r0 = e => rx(e).target;
const IV_KIND = {ready:['준비','#8E8E93',1], warm:['편하게 몸 풀기','#34C759',.8], easy:['천천히','#5AC8FA',.85], fast:['빠르게!','#FF9500',1.45], cool:['천천히 마무리','#34C759',.7], work:['힘껏!','#FF3B30',1.5], rest:['쉬어요','#5AC8FA',.4], emom:['매 분','#FF2D55',1.1]};
function intervalPlan(k, min){
  min=Math.max(6, Math.round(min)); const w=min>=14?3:2, c=w, mid=min-w-c, P=[{kind:'warm', t:w*60}];
  const blocks=Math.floor(mid/3), extra=mid-blocks*3;
  for(let b=0;b<blocks;b++){ P.push({kind:'fast', t:60}, {kind:'easy', t:120}); }
  if(extra){ const l=P[P.length-1]; if(l.kind==='easy') l.t+=extra*60; else P.push({kind:'easy', t:extra*60}); }
  P.push({kind:'cool', t:c*60}); return P;
}
const tabataPlan = (rounds=8) => [{kind:'ready', t:10}, ...Array.from({length:rounds}, (_, i) => [{kind:'work', t:20, n:i+1}, ...(i<rounds-1?[{kind:'rest', t:10}]:[])]).flat()];
let ivState=null;
/* 서킷 EMOM: 매 분 시작에 정한 횟수를 하고 남은 시간은 쉬어요. 맨몸 동작 2~4개를 돌아가며 */
const emomReps = e => e.u==='sec' ? Math.min(40, r0(e)) : Math.max(6, Math.min(15, Math.round(r0(e)*.8)));
const emomLab = e => `${e.n} ${emomReps(e)}${e.u==='sec'?'초':'회'}`;
function emomCands(){ const order=['legs','chest','core','glute','back','shoulder','arm','cardio'];
  return D.EX.filter(e => !e.w && tierOK(e) && e.u!=='min' && e.p!=='mob' && e.g!=='mobility' && DEMO.has(e.k) && !hurts(e.k))
    .sort((a,b) => (order.indexOf(a.g)+(a.easy?.3:0)) - (order.indexOf(b.g)+(b.easy?.3:0))); }
function emomPlan(ks, min){ return [{kind:'ready', t:10}, ...Array.from({length:min}, (_, m) => { const e=EXK[ks[m%ks.length]]; return {kind:'emom', t:60, k:e.k, n:m+1, lab:emomLab(e), say:`${m+1}분, ${emomLab(e)}`}; })]; }
function openEmom(){ if(S.session) return toast('지금 하는 운동을 먼저 마쳐요'); const C=emomCands(); if(C.length<2) return toast('맨몸으로 할 동작이 부족해요');
  const gs=new Set(), pick=[]; for(const e of C){ if(pick.length>=3) break; if(gs.has(e.g)) continue; gs.add(e.g); pick.push(e.k); }
  const st={min:LS.get('emomMin',12), ks:pick}, list=C.slice(0,10);
  const draw = sh => { $('#emList',sh).innerHTML=list.map(e => { const on=st.ks.includes(e.k); return `<button class="chip ${on?'on':''}" data-em="${e.k}">${on?`${st.ks.indexOf(e.k)+1}. `:''}${esc(e.n)}</button>`; }).join('');
    $('#emSum',sh).textContent=st.ks.length>=2?`${st.ks.length}개를 돌아가며 ${st.min}분 · 한 동작 ${Math.ceil(st.min/st.ks.length)}번씩 · ${st.ks.map(k => emomLab(EXK[k])).join(' → ')}`:'동작을 2개 이상 골라요';
    $$('[data-emm]',sh).forEach(b => b.classList.toggle('on', +b.dataset.emm===st.min)); $('#emGo',sh).disabled=st.ks.length<2; };
  openSheet(`<h2>서킷 EMOM</h2><p class="sub">매 분이 시작되면 정한 횟수를 하고, 남은 시간은 쉬어요. 빨리 끝낼수록 오래 쉬어요. 동작은 1분마다 바뀌고 3D 시범과 소리로 알려 줘요.</p>
    <div class="cond"><span class="small muted">시간</span><div class="chips">${[8,12,16,20].map(m => `<button class="chip" data-emm="${m}">${m}분</button>`).join('')}</div></div>
    <div class="small muted" style="margin:4px 0 6px">동작 (누른 순서대로, 최대 4개)</div><div class="chips" id="emList" style="flex-wrap:wrap;gap:6px"></div>
    <p class="small" id="emSum" style="margin:10px 0 0"></p>
    <div class="foot"><button class="btn ghost" id="emX">닫기</button><button class="btn primary" id="emGo">${ico('play')}시작</button></div>`, sh => {
    draw(sh); sh.addEventListener('click', ev => { const m=ev.target.closest('[data-emm]'), k=ev.target.closest('[data-em]');
      if(m){ st.min=+m.dataset.emm; draw(sh); } if(k){ const i=st.ks.indexOf(k.dataset.em); if(i>=0) st.ks.splice(i,1); else if(st.ks.length<4) st.ks.push(k.dataset.em); else toast('4개까지 고를 수 있어요'); draw(sh); } });
    $('#emX',sh).onclick=closeSheet;
    $('#emGo',sh).onclick=() => { LS.set('emomMin', st.min); const ks=[...st.ks], plan=emomPlan(ks, st.min); closeSheet();
      openInterval({k:ks[0], plan, title:`서킷 EMOM ${st.min}분`, onDone:sec => logEmom(ks, sec)}); }; }); }
function logEmom(ks, sec){ const rounds=Math.floor(Math.max(0, sec-10)/60+.25); if(rounds<2) return toast('2분 넘게 해야 기록에 넣어요'); const now=Date.now(), items=ks.map(k => ({k, sets:[]}));
  for(let m=0;m<rounds;m++){ const it=items[m%ks.length], e=EXK[it.k]; it.sets.push({kg:'', reps:emomReps(e), done:true}); }
  const its=items.filter(x => x.sets.length), ss=sessionStats({start:now-sec*1000, end:now, items:its}), min=Math.max(1, Math.round(sec/60));
  S.logs.push({id:uid(), date:today(), type:'emom', name:`서킷 EMOM ${rounds}분`, start:now-sec*1000, end:now, dur:min, vol:ss.vol, kcal:Math.max(ss.kcal||0, Math.round(8*bw()*min/60)), items:its}); saveLogs(); syncLink();
  LS.set('emom', LS.get('emom',0)+1); render(); toast(`서킷 ${rounds}분을 기록했어요`); }
function ivSay(t){ try{ if(!window.speechSynthesis || localStorage.getItem('gym.voice')==='0') return; speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(t); u.lang='ko-KR'; u.rate=1.05; speechSynthesis.speak(u); }catch(e){} }
function openInterval({k, plan, title, onDone, onQuit}){
  closeIv(); const e=EXK[k], total=plan.reduce((a,p) => a+p.t, 0);
  const el=document.createElement('div'); el.className='ivl'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-label', (title||e.n)+' 인터벌');
  el.innerHTML=`<header class="ivl-top"><button class="icon-btn" data-iv="x" aria-label="닫기">✕</button><b>${esc(title||e.n)}</b><span class="ivl-tot" id="ivTot"></span></header>
    <div class="ivl-stage" id="ivStage"></div>
    <div class="ivl-now"><span class="ivl-kind" id="ivKind"></span><b class="ivl-t" id="ivT">0:00</b><small id="ivNext"></small></div>
    <div class="ivl-bar" id="ivBar">${plan.map(p => `<i style="flex:${p.t};background:${IV_KIND[p.kind][1]}"></i>`).join('')}<em id="ivPos"></em></div>
    <div class="ivl-foot"><button class="btn" data-iv="pause">${ico('pause')}잠깐 멈춤</button><button class="btn" data-iv="skip">다음 구간</button><button class="btn primary" data-iv="done">${ico('check')}여기까지 저장</button></div>`;
  document.body.appendChild(el); document.documentElement.classList.add('nr-hide');
  const st=ivState={el, plan, total, i:-1, t0:0, segEnd:0, paused:false, pauseAt:0, done:0, id:0, coach:null, onDone, onQuit, k};
  (async () => { try{ coachMod = coachMod || await import('./coach/coach.js'); if(ivState!==st) return; const c=await coachMod.createCoach($('#ivStage',el)); if(ivState!==st){ c.dispose(); return; } st.coach=c; st.curK=(plan[Math.max(0,st.i)]||{}).k||k; c.play(st.curK); c.setSpeed(IV_KIND[plan[Math.max(0,st.i)].kind][2]); }catch(err){ console.warn(err); } })();
  const seg = i => { st.i=i; const p=plan[i]; if(!p) return finishIv(true); st.segEnd=Date.now()+p.t*1000; const K=IV_KIND[p.kind];
    $('#ivKind',el).textContent=p.lab?`${p.n}분 · ${p.lab}`:K[0]+(p.n?` ${p.n}/${plan.filter(x => x.kind==='work').length}`:''); if(p.k && st.coach && p.k!==st.curK){ st.curK=p.k; st.coach.play(p.k); } $('#ivKind',el).style.background=K[1]; el.style.setProperty('--iv', K[1]);
    const nx=plan[i+1]; $('#ivNext',el).textContent=nx?(nx.lab?`다음: ${nx.lab}`:`다음: ${IV_KIND[nx.kind][0]} ${fmtS(nx.t)}`):'마지막 구간이에요';
    st.coach && st.coach.setSpeed(K[2]); if(i>0){ beep(); navigator.vibrate && navigator.vibrate(p.kind==='fast'||p.kind==='work'?[150,80,150]:120); } ivSay(p.say||K[0].replace('!','')+(p.kind==='fast'||p.kind==='easy'?` ${fmtS(p.t)}`:'')); };
  const fmtS = t => t>=60 ? `${Math.round(t/60)}분` : `${t}초`;
  const tick = () => { if(st.paused) return; const now=Date.now(); if(now>=st.segEnd){ st.done+=plan[st.i].t; return seg(st.i+1); }
    const left=Math.ceil((st.segEnd-now)/1000); $('#ivT',el).textContent=`${Math.floor(left/60)}:${pad(left%60)}`;
    if(left<=3 && left!==st.cd){ st.cd=left; navigator.vibrate && navigator.vibrate(40); }
    const passed=st.done+plan[st.i].t-left; $('#ivPos',el).style.left=`${Math.min(100, passed/total*100)}%`; $('#ivTot',el).textContent=`${Math.floor(passed/60)}:${pad(passed%60)} / ${Math.round(total/60)}분`; };
  const finishIv = full => { const left=st.i>=0&&st.i<plan.length?Math.max(0, Math.ceil((st.segEnd-Date.now())/1000)):0, sec=full?total:st.done+(st.i>=0&&st.i<plan.length?plan[st.i].t-left:0);
    const cb=st.onDone; closeIv(); if(full){ ivSay('수고했어요'); toast('인터벌을 끝까지 마쳤어요'); } cb && cb(sec); };
  st.finish=finishIv;
  el.addEventListener('click', ev => { const b=ev.target.closest('[data-iv]'); if(!b) return; const a=b.dataset.iv;
    if(a==='x'){ const q=st.onQuit; closeIv(); q && q(); }
    else if(a==='pause'){ st.paused=!st.paused; if(st.paused){ st.pauseAt=Date.now(); st.coach && st.coach.playing && st.coach.toggle(); } else { st.segEnd+=Date.now()-st.pauseAt; st.coach && !st.coach.playing && st.coach.toggle(); }
      b.innerHTML=st.paused?`${ico('play')}이어서`:`${ico('pause')}잠깐 멈춤`; }
    else if(a==='skip'){ st.done+=plan[st.i].t-Math.max(0, Math.ceil((st.segEnd-Date.now())/1000)); seg(st.i+1); }
    else if(a==='done') finishIv(false); });
  seg(0); st.id=setInterval(tick, 200); tick();
  try{ navigator.wakeLock && navigator.wakeLock.request('screen').then(w => { st.wl=w; }).catch(()=>{}); }catch(e){}
}
/* ---------- 카메라 없이 같이 하기: 3D 시범 한 번 = 1회, 소리로 세고 목표를 채우면 세트에 기록 ---------- */
let paceState=null;
const KO_NUM=['','하나','둘','셋','넷','다섯','여섯','일곱','여덟','아홉','열','열하나','열둘','열셋','열넷','열다섯','열여섯','열일곱','열여덟','열아홉','스물'];
function paceMove(k, i){
  closePace(); closeSheet(); const e=EXK[k], r=rx(e), sec=e.u==='sec'; let j=-1, target=r.target, label='한 세트';
  if(S.session && i!=null){ const it=S.session.items[i]; j=it.sets.findIndex(x => !x.done); if(j<0) return toast('이 동작은 세트를 다 했어요'); target=+it.sets[j].reps||r.target; label=`${j+1}세트 / ${it.sets.length}세트${it.sets[j].kg?` · ${it.sets[j].kg}kg`:''}`; }
  const el=document.createElement('div'); el.className='ivl pace'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-label', e.n+' 같이 하기');
  el.innerHTML=`<header class="ivl-top"><button class="icon-btn" data-pc="x" aria-label="닫기">✕</button><b>${esc(e.n)}</b><span class="ivl-tot">${esc(label)}</span></header>
    <div class="ivl-stage" id="pcStage"></div>
    <div class="ivl-now"><span class="ivl-kind" id="pcKind">준비</span><b class="ivl-t" id="pcN">0</b><small id="pcSub">목표 ${target}${sec?'초':'회'} · 시범과 같은 빠르기로 해요</small></div>
    <div class="ivl-bar"><i id="pcFill" style="flex:0;background:var(--iv)"></i><i style="flex:1;background:rgba(255,255,255,.18)"></i></div>
    <div class="ivl-foot">${sec?'':`<div class="seg pc-spd">${[['.75','느리게'],['1','보통'],['1.25','빠르게']].map(([v,n]) => `<button data-spd="${v}" class="${v==='1'?'on':''}">${n}</button>`).join('')}</div>`}
      <button class="btn" data-pc="pause">${ico('pause')}잠깐 멈춤</button><button class="btn primary" data-pc="done">${ico('check')}여기까지 저장</button></div>`;
  document.body.appendChild(el); document.documentElement.classList.add('nr-hide');
  const st=paceState={el, k, i, j, target, sec, n:0, base:0, paused:false, coach:null, t0:0, acc:0, id:0, spoke:0, done:false};
  const show = () => { $('#pcN',el).textContent=st.n; const f=Math.min(1, st.n/st.target); $('#pcFill',el).style.flex=f; $('#pcFill',el).nextElementSibling.style.flex=1-f; };
  const finish = () => { if(st.done) return; st.done=true; ivSay('끝! 잘했어요'); $('#pcKind',el).textContent='완료!'; beep(); navigator.vibrate && navigator.vibrate([120,60,120]); setTimeout(() => { if(paceState===st) savePace(st); }, 900); };
  const count = n => { if(st.paused || st.done) return; st.n=n; show(); if(sec){ if(n>0 && (n%10===0 || st.target-n<=3)) ivSay(st.target-n<=3 && st.target-n>0 ? String(st.target-n) : `${n}초`); } else ivSay(KO_NUM[n]||String(n)); if(n>=st.target) finish(); };
  (async () => { try{ coachMod = coachMod || await import('./coach/coach.js'); if(paceState!==st) return;
      const c=await coachMod.createCoach($('#pcStage',el), {onPhase:(ph, reps) => { if(!sec && paceState===st && st.t0) { const n=reps-st.base; if(n>st.n) count(n); } }});
      if(paceState!==st){ c.dispose(); return; } st.coach=c; c.play(k); c.toggle(); // 3초 준비 뒤 시작
      let left=3; $('#pcKind',el).textContent='3'; ivSay('셋'); const cd=setInterval(() => { if(paceState!==st) return clearInterval(cd); left--; if(left>0){ $('#pcKind',el).textContent=String(left); ivSay(left===2?'둘':'하나'); return; }
        clearInterval(cd); $('#pcKind',el).textContent=sec?'버텨요':'같이 해요'; ivSay('시작'); st.t0=Date.now(); c.seek(c.move.start||0); if(!c.playing) c.toggle(); st.base=0;
        if(sec) st.id=setInterval(() => { if(st.paused||st.done) return; st.acc+=.25; const n=Math.floor(st.acc); if(n>st.n) count(n); }, 250); }, 1000);
    }catch(err){ console.warn(err); toast('3D 시범을 불러오지 못했어요'); closePace(); } })();
  $$('[data-spd]',el).forEach(b => b.onclick = () => { st.coach && st.coach.setSpeed(+b.dataset.spd); $$('[data-spd]',el).forEach(x => x.classList.toggle('on', x===b)); });
  el.onclick = ev => { const b=ev.target.closest('[data-pc]'); if(!b) return; const a=b.dataset.pc;
    if(a==='x') closePace();
    else if(a==='pause'){ st.paused=!st.paused; if(st.coach && st.coach.playing===st.paused) st.coach.toggle(); b.innerHTML=st.paused?`${ico('play')}이어서`:`${ico('pause')}잠깐 멈춤`; if(!st.paused && st.coach) st.base=st.base; }
    else if(a==='done'){ if(st.n<1){ toast('아직 1회도 안 했어요'); return; } savePace(st); } };
}
function savePace(st){ if(paceState!==st) return; const e=EXK[st.k], n=Math.max(1, st.n); closePace();
  if(S.session && st.i!=null && S.session.items[st.i] && st.j>=0){ const x=S.session.items[st.i].sets[st.j]; x.reps=n; x.done=true; x.pace=1; saveSession(); restThen(st.i); renderToday(); toast(`${st.j+1}세트 ${n}${e.u==='sec'?'초':'회'} 저장`); }
  else { const now=Date.now(), item={k:st.k, sets:[{kg:0, reps:n, done:true, pace:1}]}, ss=sessionStats({start:now-60000, end:now, items:[item]});
    S.logs.push({id:uid(), date:today(), type:'pace', name:`${e.n} 같이 하기`, start:now-60000, end:now, dur:1, vol:ss.vol, kcal:ss.kcal, items:[item]}); saveLogs(); syncLink(); render(); toast(`기록에 넣었어요. ${n}${e.u==='sec'?'초':'회'}`); }
  const c=LS.get('pace',0)+1; LS.set('pace', c); }
function closePace(){ const st=paceState; if(!st) return; paceState=null; clearInterval(st.id); st.coach && st.coach.dispose(); st.el.remove(); document.documentElement.classList.remove('nr-hide'); try{ speechSynthesis.cancel(); }catch(e){} }
function closeIv(){ const st=ivState; if(!st) return; ivState=null; clearInterval(st.id); st.coach && st.coach.dispose(); st.wl && st.wl.release().catch(()=>{}); st.el.remove(); document.documentElement.classList.remove('nr-hide'); try{ speechSynthesis.cancel(); }catch(e){} }
/* ---------- 달리기 입문 8주: 걷기에서 30분 쉬지 않고 달리기까지. 주 3번, 5분 걷기 준비·마무리 사이에 R5_W 주차별 [달리기초,걷기초]×n 구간을 인터벌 코치(새 구간 jog/wlk)로. 회차는 다 마쳐야(80%+) 다음으로, 힘들면 같은 회차 다시·한 주 되돌리기. 로그는 tread 인터벌(type ivl) + gym.r5 {start,w,s,done[{d,w,s,sec,full}]} ---------- */
const r5S=t => t>=60?`${Math.floor(t/60)}분${t%60?` ${t%60}초`:""}`:`${t}초`;
Object.assign(IV_KIND, {jog:['달리기','#FF9F0A',1.3], wlk:['걷기','#5AC8FA',.6]});
const R5_W=[[[60,90],6],[[90,120],6],[[[90,90],[180,180]],2],[[[180,90],[300,150]],2],[[300,180],3],[[600,180],2],[[1200,0],1],[[1800,0],1]];
const R5_TIP=['처음엔 숨이 차도 괜찮아요. 말할 수 있을 만큼 천천히 달려요.','달리기가 조금 길어졌어요. 속도보다 끝까지 가는 게 먼저예요.','3분 달리기가 나와요. 보폭을 좁게, 발은 몸 아래로.','5분 달리기! 걷는 시간에 숨을 충분히 고르고 가요.','5분씩 세 번. 이번 주가 지나면 몸이 확 달라져요.','10분 달리기 두 번. 천천히 달려도 멈추지 않는 게 목표예요.','20분 쉬지 않고! 처음 페이스를 아주 느리게 잡아요.','마지막 주 30분. 이걸 마치면 5km에 거의 다 왔어요.'];
function r5Segs(w){ const [x,n]=R5_W[w], seq=Array.isArray(x[0])?x:[x], out=[]; for(let i=0;i<n;i++) seq.forEach(([r,wk]) => { out.push({kind:'jog', t:r}); if(wk) out.push({kind:'wlk', t:wk}); }); if(out.length&&out[out.length-1].kind==='wlk') out.pop(); return out; }
function r5Plan(w){ const segs=r5Segs(w); let n=0; return [{kind:'warm', t:300, say:'5분 걸으며 몸을 풀어요'}, ...segs.map(p => p.kind==='jog'?{...p, say:`달리기 ${r5S(p.t)}${++n>1?`, ${n}번째`:''}`}:{...p, say:`걸어요 ${r5S(p.t)}`}), {kind:'cool', t:300, say:'5분 걸으며 마무리해요'}]; }
function r5St(){ return LS.get('r5', null); }
function r5Run(w){ return r5Segs(w).filter(p => p.kind==='jog').reduce((a,p) => a+p.t,0); }
function r5Desc(w){ const [x,n]=R5_W[w], seq=Array.isArray(x[0])?x:[x], f=([r,wk]) => `달리기 ${r5S(r)}${wk?` · 걷기 ${r5S(wk)}`:''}`; return n>1?`(${seq.map(f).join(' → ')}) × ${n}`:seq.map(f).join(' → '); }
function r5Go(){ const R=r5St(); if(!R) return; if(S.session) return toast('지금 하는 운동을 먼저 마쳐요'); const w=R.w, sN=R.s, plan=r5Plan(w), total=plan.reduce((a,p) => a+p.t,0);
  openInterval({k:'tread', plan, title:`달리기 입문 ${w+1}주 ${sN+1}회`, onDone:sec => r5Done(w, sN, sec, sec>=total*.8)}); }
function r5Done(w, sN, sec, full){ const R=r5St(); if(!R) return; logInterval('tread', sec, `달리기 입문 ${w+1}주 ${sN+1}회`); if(sec<30) return;
  R.done=(R.done||[]).concat({d:today(), w, s:sN, sec:Math.round(sec), full:!!full}).slice(-60);
  if(full&&R.w===w&&R.s===sN){ R.s++; if(R.s>=3){ R.s=0; R.w++; } }
  if(R.w>=R5_W.length){ R.fin=today(); toast('🎉 달리기 입문 8주를 마쳤어요! 이제 30분을 쉬지 않고 달려요'); } else if(full) toast(`다음은 ${R.w+1}주 ${R.s+1}회예요`); else toast('끝까지 못 갔어요. 다음에 같은 회차를 한 번 더 해요');
  LS.set('r5', R); render(); }
function r5Due(R){ const last=(R.done||[]).slice(-1)[0]; return !R.fin && (!last || last.d<addDays(today(),-1)); }
function r5TodayHtml(){ const R=r5St(); if(!R||R.fin||!r5Due(R)) return ''; const last=(R.done||[]).slice(-1)[0], gap=last?Math.round((parseYmd(today())-parseYmd(last.d))/864e5):0;
  return `<div class="card r5-today"><span>🏃 달리기 입문 <b>${R.w+1}주 ${R.s+1}회</b> · ${r5Desc(R.w)}${gap>=7?` <em>${gap}일 쉬었어요</em>`:''}</span><span class="row" style="gap:6px;flex:none"><button class="btn sm ghost" data-r5="more">자세히</button><button class="btn sm primary" data-r5="go">▶ 시작</button></span></div>`; }
function r5CardHtml(){ const R=r5St(), head=`<h2>달리기 입문 8주 ${tip('걷기만 하던 사람이 8주 동안 주 3번, 한 번에 30분쯤씩 해서 30분을 쉬지 않고 달리도록 돕는 과정이에요. 매번 5분 걷기로 몸을 풀고, 달리기·걷기를 번갈아 한 뒤 5분 걸으며 마무리해요. 화면과 음성이 구간을 알려 줘요. 회차를 끝까지(80% 넘게) 마쳐야 다음 회차로 넘어가요. 힘들면 같은 회차를 다시 해도 되고, 한 주 되돌려도 돼요. 숨이 차서 말을 못 할 정도면 너무 빠른 거예요. 가슴 통증·어지럼이 있으면 바로 멈춰요.')}</h2>`;
  if(!R) return `<div class="card r5-card">${head}<p class="small" style="margin:0 0 8px">1주차는 <b>1분 달리기 · 1분 30초 걷기 × 6번</b>부터예요. 8주 뒤엔 30분을 쉬지 않고 달려요.</p><div class="r5-wk">${R5_W.map((_,i) => `<i title="${i+1}주 · 달리기 ${Math.round(r5Run(i)/60)}분" style="height:${Math.round(6+r5Run(i)/1800*34)}px"></i>`).join('')}</div><button class="btn primary" data-r5="start">8주 과정 시작하기</button></div>`;
  const done=R.done||[], wk=Math.min(R.w, R5_W.length-1), pc=Math.round(Math.min(24, R.w*3+R.s)/24*100), wkDone=done.filter(x => x.d>=addDays(today(),-6)).length;
  const dots=R5_W.map((_,i) => `<span class="r5-w ${i<R.w?'ok':i===R.w&&!R.fin?'on':''}"><b>${i+1}</b>${[0,1,2].map(j => `<i class="${i<R.w||(i===R.w&&j<R.s)?'ok':''}"></i>`).join('')}</span>`).join('');
  const body=R.fin?`<p class="small" style="margin:6px 0">🎉 ${fmtDay(R.fin)}에 8주를 마쳤어요. 이제 30분 달리기를 주 3번 이어 가거나, 거리를 조금씩 늘려 5km에 도전해요.</p>`
    :`<div class="r5-now"><div><b>${R.w+1}주 ${R.s+1}회</b><span class="small muted">${r5Desc(wk)} · 약 ${Math.round((r5Plan(wk).reduce((a,p) => a+p.t,0))/60)}분</span></div><button class="btn primary" data-r5="go">▶ 시작</button></div><p class="small r5-tip">${R5_TIP[wk]}</p>`;
  const last=done.slice(-4).reverse().map(x => `<span class="${x.full?'':'part'}">${fmtDay(x.d)} · ${x.w+1}주 ${x.s+1}회 ${x.full?'✓':'중간까지'}</span>`).join('');
  return `<div class="card r5-card">${head}<div class="r5-bar"><i style="width:${pc}%"></i></div><div class="small muted" style="margin:4px 0 8px">${pc}% · 최근 7일 ${wkDone}번${done.length?` · 모두 ${done.filter(x => x.full).length}회 마침`:''}</div>
    <div class="r5-dots">${dots}</div>${body}${last?`<div class="r5-last">${last}</div>`:''}
    <div class="row" style="gap:6px;margin-top:8px">${!R.fin&&R.w>0?`<button class="btn sm ghost" data-r5="back">한 주 되돌리기</button>`:''}<button class="btn sm ghost" data-r5="reset">${R.fin?'처음부터 다시':'그만두기'}</button></div></div>`; }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-r5]'); if(!b) return; const a=b.dataset.r5;
  if(a==='start'){ LS.set('r5', {start:today(), w:0, s:0, done:[]}); toast('달리기 입문 1주 1회부터 시작해요'); return render(); }
  if(a==='go') return r5Go();
  if(a==='more'){ settings.sport='run'; saveSettings(); return go('sport'); }
  if(a==='back'){ const R=r5St(); if(!R) return; R.w=Math.max(0,R.w-1); R.s=0; LS.set('r5',R); toast(`${R.w+1}주 1회로 되돌렸어요`); return render(); }
  if(a==='reset'){ if(b.dataset.sure!=='1'){ b.dataset.sure='1'; b.textContent='한 번 더 누르면 지워요'; return; } localStorage.removeItem('gym.r5'); toast('달리기 입문을 그만뒀어요'); return render(); } });
window.__r5={st:r5St, segs:r5Segs, plan:r5Plan, done:r5Done, due:r5Due, desc:r5Desc};
function logInterval(k, sec, name){ if(sec<30) return toast('30초 넘게 해야 기록에 넣어요'); const e=EXK[k], min=Math.max(1, Math.round(sec/60)), now=Date.now();
  const item={k, sets:[{kg:'', reps:String(e.u==='min'?min:e.u==='sec'?Math.round(sec):Math.round(sec/60*12)), done:true}]};
  S.logs.push({id:uid(), date:today(), type:'ivl', name, start:now-sec*1000, end:now, dur:min, vol:0, kcal:Math.round(e.met*bw()*min/60), items:[item]}); saveLogs(); syncLink(); toast(`${name} ${min}분을 기록했어요`); }
function guideSport(x){ const sp=SPK[x.k], d=sp.drills[0], t0=Date.now();
  startAnalyze(sp, d, {onSaved:res => { const dur=Math.max(1, Math.round((Date.now()-t0)/60000)), met=typeof MET[sp.k]==='object'?3.5:(MET[sp.k]||5);
      S.logs.push({id:uid(), date:today(), type:'sport', sport:sp.k, name:sp.n, sub:`카메라 연습 · ${d.n} ${res.score}점${res.n>1?` (${res.n}번)`:''}`, start:t0, end:Date.now(), dur, vol:0, kcal:Math.round(met*bw()*dur/60), items:[], sp:{kind:'카메라 연습', drill:d.k, score:res.score}}); saveLogs(); },
    onClosed:() => { x.done=true; saveSession(); if(S.session && S.session.guided) guidedNext(); else renderToday(); }});
}
const todaySports = (d=today()) => { const wd=parseYmd(d).getDay(); return Object.entries(settings.sportPlan||{}).filter(([k,ds]) => SPK[k] && (ds||[]).includes(wd)).map(([k]) => k); };

/* ---------- 쉬는 시간 타이머 ---------- */
let tmr={left:0, total:0, id:null, label:''}, actx=null;
function beep(){ try { actx=actx||new (window.AudioContext||window.webkitAudioContext)(); [0,.25,.5].forEach(t => { const o=actx.createOscillator(), g=actx.createGain(); o.frequency.value=880; g.gain.setValueAtTime(.0001, actx.currentTime+t); g.gain.exponentialRampToValueAtTime(.25, actx.currentTime+t+.02); g.gain.exponentialRampToValueAtTime(.0001, actx.currentTime+t+.18); o.connect(g).connect(actx.destination); o.start(actx.currentTime+t); o.stop(actx.currentTime+t+.2); }); } catch(e){} }
function startTimer(sec, label, opt={}){ tmr={left:sec, total:sec, label, id:tmr.id, end:Date.now()+sec*1000, next:opt.next||null, onEnd:opt.onEnd||null, doing:!!opt.doing, rpe:opt.rpe||null}; clearInterval(tmr.id); tmr.id=setInterval(tick, 250); drawTimer(); }
/* 세트 느낌(쉬움·딱 좋음·힘듦) 한 번 누르면 다음 세트 무게·횟수를 저절로 맞추고, 다음 운동 추천 무게에도 씀 */
function setFeel(i, j, v){ const it=S.session&&S.session.items[i]; if(!it) return; const x=it.sets[j], e=EXK[it.k], was=x.rpe; if(was===v) return; x.rpe=v;
  const nj=it.sets.findIndex((y,jj) => jj>j && !y.done); let msg='';
  const f=q => q===1?1:q===3?-1:0, d=f(v)-f(was||2);
  if(nj>=0 && d){ const y=it.sets[nj];
    if(e.w && +y.kg>0){ const before=+y.kg; for(let k=0;k<Math.abs(d);k++) stepKg(i, nj, Math.sign(d)); const after=+it.sets[nj].kg; if(after!==before) msg=`다음 세트 ${after}kg (${after>before?'+':''}${+(after-before).toFixed(1)}kg)`; }
    else if(!e.w){ const r0=+y.reps||0; if(r0){ y.reps=String(Math.max(1, r0+d*2)); msg=`다음 세트 ${y.reps}회`; } } }
  if(!msg) msg=v===1?'좋아요! 다음엔 조금 더 올려 볼게요':v===3?'다음 운동은 같은 무게로 한 번 더 다질게요':'딱 좋은 무게예요';
  if(tmr.id!=null && tmr.rpe && tmr.rpe.i===i && tmr.rpe.j===j && settings.restAuto!==false){ const fr=q => q===3?30:q===1?-15:0, dd=fr(v)-fr(was); if(dd){ tmr.end+=dd*1000; tmr.total=Math.max(15, tmr.total+dd); tmr.label=dd>0?'쉬는 시간 · 힘들었으니 +30초':tmr.label; msg+=dd>0?' · 쉬는 시간 +30초':''; } }
  saveSession(); LS.set('feel', LS.get('feel',0)+(was?0:1)); toast(msg); drawTimer(); S.session && S.tab==='today' && renderToday(); }
function stopTimer(){ clearInterval(tmr.id); tmr.id=null; $('#timer').hidden=true; }
/* ---------- 쉬는 시간 끝 알림: 10초 남으면 다음 세트를 음성으로(gym.voice 끄면 조용히)·짧은 진동, 3·2·1초는 짧은 똑딱 소리. gym.restCue '0'이면 모두 끔 */
function cueBeep(f=660, d=.09){ try{ actx=actx||new (window.AudioContext||window.webkitAudioContext)(); const o=actx.createOscillator(), g=actx.createGain(), t=actx.currentTime; o.frequency.value=f; g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(.22,t+.01); g.gain.exponentialRampToValueAtTime(.0001,t+d); o.connect(g).connect(actx.destination); o.start(t); o.stop(t+d+.02); }catch(e){} }
/* 쉬는 동안 다음 세트 무게 바꾸기 안내: 바벨은 한쪽 원판과 더하고 뺄 무게, 덤벨·케틀벨은 앞 세트와 무게가 다르면 바꿀 무게 */
function wchg(it, j){ const e=it&&EXK[it.k], x=it&&it.sets[j]; if(!e||!e.w||!x) return null; const kg=+x.kg||0; if(!kg) return null; const pv=j>0 ? +it.sets[j-1].kg||0 : 0;
  if(wuBar(it.k)!=null){ const r=platesFor(kg, wuBar(it.k)); if(!r) return null; const d=pv&&pv!==kg ? +((kg-pv)/2).toFixed(2) : 0;
    return {txt:`🏋️ ${wuPlates(it.k, kg)}${d?` · 한쪽 ${d>0?'+':''}${d}kg`:''}`, say:d?` 한쪽 ${Math.abs(d)}킬로 ${d>0?'더 끼워요':'빼요'}`:''}; }
  if(pv && pv!==kg) return {txt:`🔁 ${pv}kg → ${kg}kg로 바꿔요`, say:` ${kg}킬로로 바꿔요`};
  return null; }
window.wchg=wchg;
function restCueText(){ const nx=tmr.next, it=nx&&S.session&&S.session.items[nx.i], e=it&&EXK[it.k], x=it&&it.sets[nx.j]; if(!e||!x) return '10초 남았어요. 준비해요';
  const u=e.u==='sec'?'초':e.u==='min'?'분':'회'; let w=''; try{ const c=wchg(it, nx.j); if(c) w=c.say; }catch(er){} return `10초 뒤 ${e.n}${x.kg?` ${x.kg}킬로`:''}${x.reps?` ${x.reps}${u}`:''}${w?'.'+w:''}`; }
function restCue(){ if(LS.get('restCue','1')==='0' || tmr.total<20) return; const L=tmr.left; tmr.cued=tmr.cued||{};
  if(L>10){ tmr.cued={}; return; }
  if(L===10 && !tmr.cued[10]){ tmr.cued[10]=1; navigator.vibrate && navigator.vibrate(80); if(!tmr.doing) ivSay(restCueText()); else cueBeep(520,.12); LS.set('restCueN', (LS.get('restCueN',0)||0)+1); }
  if(L>=1 && L<=3 && !tmr.cued[L]){ tmr.cued[L]=1; cueBeep(L===1?880:660); } }
window.restCueText=restCueText;
function tick(){ tmr.left=Math.max(0, Math.round((tmr.end-Date.now())/1000)); try{ restCue(); }catch(e){} if(tmr.left<=0){ beep(); navigator.vibrate && navigator.vibrate([200,100,200]); const f=tmr.onEnd; stopTimer(); if(f) f(); else toast('쉬는 시간이 끝났어요. 다음 세트 해요'); return; } drawTimer(); }
function drawTimer(){ const t=$('#timer'), k=tmr.left/tmr.total, C=2*Math.PI*22; t.hidden=false; t.classList.toggle('big', !!(tmr.next||tmr.onEnd));
  const nx=tmr.next, nit=nx&&S.session&&S.session.items[nx.i], ne=nit&&EXK[nit.k], ns=nit&&nit.sets[nx.j];
  t.innerHTML = `<svg viewBox="0 0 52 52" class="ring" aria-hidden="true"><circle cx="26" cy="26" r="22"/><circle cx="26" cy="26" r="22" class="on" style="stroke-dasharray:${C};stroke-dashoffset:${C*(1-k)}"/></svg>
    <div class="tm"><small>${esc(tmr.label)}</small><b>${Math.floor(tmr.left/60)}:${pad(tmr.left%60)}</b></div>
    <button class="btn sm ghost rc-tg" data-rcue aria-pressed="${LS.get('restCue','1')!=='0'}" title="10초 전 음성·3초 똑딱 알림">${LS.get('restCue','1')!=='0'?'🔔':'🔕'}</button><button class="btn sm" data-t="-15">-15초</button><button class="btn sm" data-t="15">+15초</button><button class="btn sm primary" data-t="0">${tmr.doing?'끝냈어요':tmr.onEnd?'바로 시작':'건너뛰기'}</button>
    ${ne?`<div class="tnext"><small>다음</small><b>${esc(ne.n)}</b><span>${nx.j+1}/${nit.sets.length}세트 · ${ns.reps}${ne.u==='sec'?'초':ne.u==='min'?'분':'회'}</span>${ne.w?`<span class="kgs"><button data-nkg="-1" aria-label="무게 줄이기">−</button><b>${ns.kg||0}kg</b><button data-nkg="1" aria-label="무게 늘리기">+</button></span>`:''}${(() => { try{ const c=wchg(nit, nx.j); return c?`<span class="tplate">${esc(c.txt)}</span>`:''; }catch(er){ return ''; } })()}${S.session&&S.session.guided?'<button class="btn sm ghost" data-t="pause">멈추기</button>':''}</div>`:tmr.onEnd&&!tmr.doing?`<div class="tnext"><small>다음</small><b>${S.session&&(S.session.sports||[]).some(x => !x.done)?'종목 카메라 연습':'운동 마무리·기록 저장'}</b><button class="btn sm ghost" data-t="pause">멈추기</button></div>`:''}`;
  const rp=tmr.rpe, rit=rp&&S.session&&S.session.items[rp.i], rx0=rit&&rit.sets[rp.j];
  if(rx0){ const d=document.createElement('div'); d.className='tfeel'; d.innerHTML=`<small>${rp.j+1}세트 느낌</small>${[[1,'쉬움'],[2,'딱 좋음'],[3,'힘듦']].map(([v,n]) => `<button class="chip ${rx0.rpe===v?'on':''}" data-feel="${v}">${n}</button>`).join('')}`; t.appendChild(d);
    $$('[data-feel]',d).forEach(b => b.onclick = () => setFeel(rp.i, rp.j, +b.dataset.feel)); }
  $$('[data-nkg]',t).forEach(b => b.onclick = () => { stepKg(nx.i, nx.j, +b.dataset.nkg); drawTimer(); });
  $$('[data-t]',t).forEach(b => b.onclick = () => { if(b.dataset.t==='pause') return pauseGuide(); const d=+b.dataset.t; if(!d){ const f=tmr.onEnd; stopTimer(); return f&&f(); } tmr.end+=d*1000; tmr.total=Math.max(tmr.total, Math.round((tmr.end-Date.now())/1000)); tick(); });
  $$('[data-rcue]',t).forEach(b => b.onclick = () => { const on=LS.get('restCue','1')==='0'; LS.set('restCue', on?'1':'0'); toast(on?'10초 전 알림을 켰어요':'10초 전 알림을 껐어요'); drawTimer(); }); }

/* ---------- 동작 ---------- */
/* ---------- 동작 탐험: 내 기구로 되는 동작 중 해 본 것·안 해 본 것 ---------- */
function exFirsts(){ const f={}; S.logs.forEach(l => (l.items||[]).forEach(it => { if(!it.k||!EXK[it.k]) return; const ok=(it.sets||[]).some(x => x.done!==false && ((+x.reps||0)>0 || (+x.sec||0)>0 || (+x.min||0)>0)) || ((it.sets||[]).length===0 && l.type==='ivl'); if(ok && (!f[it.k] || l.date<f[it.k])) f[it.k]=l.date; })); return f; }
function exPool(){ return D.EX.filter(e => e.t<=settings.tier); }
function exSeed(str){ let h=2166136261; for(const c of str){ h^=c.charCodeAt(0); h=Math.imul(h,16777619); } return h>>>0; }
function exPicks(xf){
  const pool=exPool(), un=pool.filter(e => !xf[e.k]); if(!un.length) return [];
  const st=LS.get('explore',{}), n=st.d===today()?(st.n||0):0;
  const gs={}; pool.forEach(e => { const g=gs[e.g]||(gs[e.g]={a:0,t:0}); g.a++; if(xf[e.k]) g.t++; });
  const order=Object.keys(gs).filter(g => un.some(e => e.g===g)).sort((a,b) => gs[a].t/gs[a].a - gs[b].t/gs[b].a || gs[a].t-gs[b].t);
  const seed=exSeed(today()+':'+n), out=[];
  order.slice(0,3).forEach((g,i) => { const c=un.filter(e => e.g===g); out.push(c[(seed>>>(i*5))%c.length]); });
  for(let i=0; out.length<3 && i<un.length; i++){ const e=un[(seed+i)%un.length]; if(!out.includes(e)) out.push(e); }
  return out.slice(0,3);
}
function exploreCardHtml(xf){
  const pool=exPool(), done=pool.filter(e => xf[e.k]).length, N=pool.length; if(!N) return '';
  const wk=isoWeek(today()), wNew=Object.values(xf).filter(d => isoWeek(d)===wk).length;
  const gs={}; pool.forEach(e => { const g=gs[e.g]||(gs[e.g]={a:0,t:0}); g.a++; if(xf[e.k]) g.t++; });
  const picks=exPicks(xf), pct=Math.round(done/N*100);
  const head=done===0 ? '아직 기록한 동작이 없어요. 아래 추천 세 개 중 하나부터 시범을 보고 해 보세요.'
    : done>=N ? `지금 기구(${esc(tierName())})로 되는 동작을 모두 해 봤어요. 기구 단계를 올리면 새 동작이 열려요.`
    : `지금 기구로 되는 동작 ${N}개 중 ${done}개를 해 봤어요.${wNew?` 이번 주 새로 해 본 동작 ${wNew}개.`:''}`;
  return `<div class="card ex-card"><div class="spread"><b>동작 탐험</b><span class="small ex-n">${done}/${N} · ${pct}%</span></div>
    <div class="progress" style="margin:8px 0 6px"><i style="width:${pct}%"></i></div>
    <p class="small" style="margin:0 0 10px">${head}</p>
    <div class="ex-gs">${Object.entries(gs).map(([g,o]) => `<span class="ex-g ${o.t>=o.a?'full':''}" title="${D.GROUPS[g]} ${o.t}/${o.a}"><i style="--p:${Math.round(o.t/o.a*100)}%"></i><span>${D.GROUPS[g]} <b>${o.t}/${o.a}</b></span></span>`).join('')}</div>
    ${picks.length?`<div class="spread" style="margin-top:12px"><b class="small">이번에 해 볼 동작</b><button class="btn sm ghost" id="exRe" data-tip="다른 동작 세 개로 다시 골라요.">${ico('swap')}다시 고르기</button></div>
    <div class="moves ex-pick">${picks.map(e => `<button class="mv" data-move="${e.k}"><span class="mi">${ico(e.g==='cardio'?'flame':e.g==='mobility'?'moves':'dumbbell')}</span><span class="grow"><b>${esc(e.n)}</b><small>${D.GROUPS[e.g]} · ${gs[e.g].t===0?'이 부위 첫 동작':'덜 해 본 부위'}</small></span>${DEMO.has(e.k)?'<span class="tag acc">3D 시범</span>':''}</button>`).join('')}</div>`:''}
  </div>`;
}
/* 오랜만이에요: 3번 넘게 했는데 21일 넘게 안 한 동작(지금 기구로 되고, 빼 둔 동작 제외)을 많이 한 순으로 */
function exHist(){ const h={}; S.logs.forEach(l => (l.items||[]).forEach(it => { if(!it.k||!EXK[it.k]) return; if(!(it.sets||[]).some(x => x.done!==false && (+x.reps>0||+x.sec>0||+x.min>0))) return;
  const o=h[it.k]||(h[it.k]={n:0,last:'',days:new Set()}); if(!o.days.has(l.date)){ o.days.add(l.date); o.n++; } if(l.date>o.last) o.last=l.date; })); return h; }
function backCardHtml(){
  const h=exHist(), td=today(), L=Object.entries(h).map(([k,o]) => ({k,e:EXK[k],n:o.n,last:o.last,ago:Math.round((parseYmd(td)-parseYmd(o.last))/864e5)}))
    .filter(x => x.e && x.n>=3 && x.ago>=21 && x.e.t<=settings.tier && prefOf(x.k)>=0).sort((a,b) => b.n-a.n || b.ago-a.ago);
  if(!L.length) return '';
  const best=x => { if(x.e.w){ const v=bestE1(x.k); return v>0?`예전 1RM 약 ${Math.round(v)}kg`:''; } const r=bestReps(x.k); return r?`최고 ${r}${x.e.u==='sec'?'초':'회'}`:''; };
  const sh=L.slice(0,5);
  return `<div class="card bk-card"><div class="spread"><b>오랜만이에요</b><span class="small muted">${L.length}개 동작</span></div>
    <p class="small" style="margin:6px 0 8px">자주 하다가 3주 넘게 쉰 동작이에요. 다시 할 때는 예전 무게의 80~90%로 가볍게 시작하면 금방 돌아와요.</p>
    <div class="moves">${sh.map(x => `<button class="mv" data-move="${x.k}"><span class="mi">${ico(x.e.g==='cardio'?'flame':x.e.g==='mobility'?'moves':'dumbbell')}</span><span class="grow"><b>${esc(x.e.n)}</b><small>${x.n}번 했고 마지막 ${x.ago}일 전${best(x)?` · ${best(x)}`:''}</small></span><span class="tag">${D.GROUPS[x.e.g]}</span></button>`).join('')}</div>
    ${L.length>5?`<p class="small muted" style="margin:6px 0 0">외 ${L.length-5}개</p>`:''}</div>`;
}
window.backCardHtml=backCardHtml;

/* ---------- 어느 부위 운동일까?: 동작 이름을 보고 주로 쓰는 부위를 맞히는 8문제 퀴즈(gym.pq) ---------- */
const PQ_N=8; let PQ=null;
function pqPool(){ return D.EX.filter(e => REC_G.includes(e.g)); }
function pqMake(){ const pool=pqPool(), st=LS.get('pq',{}), wr=st.wrong||{}, wk=Object.keys(wr).filter(k => EXK[k] && REC_G.includes(EXK[k].g)), out=[];
  let guard=0; while(out.length<Math.min(PQ_N,pool.length) && guard++<400){ const e=(wk.length && Math.random()<.35)?EXK[wk[Math.floor(Math.random()*wk.length)]]:pool[Math.floor(Math.random()*pool.length)]; if(!out.includes(e)) out.push(e); }
  return out.map(e => { const o=REC_G.filter(g => g!==e.g).sort(() => Math.random()-.5).slice(0,3); o.push(e.g); return {k:e.k, ops:o.sort(() => Math.random()-.5), ans:null}; }); }
function pqBody(g){ const f=Object.fromEntries(REC_G.map(x => [x, x===g?1:0])), strip=h => h.replace(/ data-g="\w+"/g,'');
  return `<div class="pq-body"><figure>${strip(recBody(f,false))}<figcaption>앞</figcaption></figure><figure>${strip(recBody(f,true))}<figcaption>뒤</figcaption></figure></div>`; }
function pqInner(){
  const st=LS.get('pq',{});
  if(!PQ){ const h=st.hist||[], wr=Object.entries(st.wrong||{}).filter(([k,n]) => n>0 && EXK[k]).sort((a,b) => b[1]-a[1]).slice(0,4);
    return `<p class="small" style="margin:6px 0 8px">동작 이름을 보고 주로 힘을 쓰는 부위를 골라요. 답을 고르면 몸 그림에 그 부위가 표시되고, 바로 시범을 볼 수 있어요.</p>
      ${h.length?`<p class="small muted" style="margin:0 0 8px">최고 ${st.best||0}/${PQ_N} · ${h.length}판 했어요${(st.days||[]).includes(today())?' · 오늘 포인트 받음':''}</p>`:''}
      ${wr.length?`<div class="chips" style="margin-bottom:8px"><span class="small muted">자주 틀린 동작</span>${wr.map(([k]) => `<button class="chip" data-move="${k}"><span>${esc(EXK[k].n)}</span></button>`).join('')}</div>`:''}
      <button class="btn primary" data-pq="go">${ico('play')}${h.length?'다시 풀기':'퀴즈 시작'}</button>`; }
  if(PQ.i>=PQ.qs.length){ const sc=PQ.qs.filter(q => q.ans===EXK[q.k].g).length, miss=PQ.qs.filter(q => q.ans!==EXK[q.k].g);
    return `<div class="pq-res"><b>${sc}/${PQ.qs.length}</b><span>${sc===PQ.qs.length?'모두 맞혔어요! 부위를 정확히 알고 운동하면 그 근육에 더 잘 집중돼요.':sc>=PQ.qs.length*.6?'잘했어요. 틀린 동작은 시범을 한 번 보면 금방 익숙해져요.':'조금씩 익혀 가요. 틀린 동작을 눌러 시범과 자세 순서를 봐요.'}</span></div>
      ${PQ.got?`<p class="small" style="margin:6px 0">오늘 첫 판이라 누크 포인트 +${PQ.got}</p>`:''}
      ${miss.length?`<div class="chips" style="margin:8px 0"><span class="small muted">다시 볼 동작</span>${miss.map(q => `<button class="chip" data-move="${q.k}"><span>${esc(EXK[q.k].n)} · ${D.GROUPS[EXK[q.k].g]}</span></button>`).join('')}</div>`:''}
      <div class="row" style="gap:8px"><button class="btn primary" data-pq="go">${ico('swap')}한 판 더</button><button class="btn ghost" data-pq="close">닫기</button></div>`; }
  const q=PQ.qs[PQ.i], e=EXK[q.k], done=q.ans!=null;
  return `<div class="spread small muted" style="margin:6px 0"><span>${PQ.i+1} / ${PQ.qs.length}</span><span>맞힘 ${PQ.qs.filter(x => x.ans!=null && x.ans===EXK[x.k].g).length}</span></div>
    <div class="progress" style="margin:0 0 10px"><i style="width:${Math.round(PQ.i/PQ.qs.length*100)}%"></i></div>
    <p class="pq-q"><b>${esc(e.n)}</b><small>${D.TIERS[e.t]?esc(D.TIERS[e.t].short):''}</small></p>
    <div class="pq-ops">${q.ops.map(g => `<button class="btn ${done?(g===e.g?'pq-ok':g===q.ans?'pq-no':''):''}" data-pqa="${g}" ${done?'disabled':''}>${D.GROUPS[g]}</button>`).join('')}</div>
    ${done?`${pqBody(e.g)}<p class="small" style="margin:6px 0">${q.ans===e.g?'맞았어요!':`<b>${D.GROUPS[e.g]}</b> 운동이에요.`} ${e.cue&&e.cue[0]?esc(e.cue[0]):''}</p>
      <div class="row" style="gap:8px"><button class="btn primary" data-pq="next">${PQ.i+1>=PQ.qs.length?'결과 보기':'다음'}</button><button class="btn ghost" data-move="${e.k}">${ico('play')}시범 보기</button></div>`:''}`;
}
/* ---------- 근육 이름 익히기: 앞·뒤 몸 그림 점 누르기(배우기)·반짝이는 근육 이름 고르기(퀴즈 8문제), 근육마다 대표 동작 ---------- */
const MMQ_P=[['pec','대흉근(가슴)',38,74,'팔을 앞으로 밀고 모아요. 미는 동작의 주인공이에요.',['benchbb','pushup','dbbench','chestpress']],
  ['delt','삼각근(어깨)',22,62,'팔을 앞·옆·뒤로 들어 올려요. 어깨를 둥글게 감싸요.',['ohp','dbpress','lateral']],
  ['bi','이두근(위팔 앞)',15,94,'팔꿈치를 굽혀요. 당기는 동작에서도 함께 일해요.',['curl','bbcurl','pullup']],
  ['fore','전완근(아래팔)',10,126,'손목과 손가락을 움직이고 쥐는 힘을 만들어요.',['deadlift','pullup']],
  ['abs','복직근(배)',50,104,'몸통을 앞으로 말고, 버틸 때 허리를 지켜요.',['crunch','legraise','plank','deadbug']],
  ['obl','복사근(옆구리)',37,112,'몸통을 비틀고 옆으로 굽혀요.',['sideplank','climber']],
  ['quad','대퇴사두근(허벅지 앞)',41,170,'무릎을 펴요. 앉았다 일어설 때 가장 많이 써요.',['squat','squatbb','legext','lunge']],
  ['add','내전근(허벅지 안쪽)',50,160,'다리를 안쪽으로 모아요. 넓게 서는 스쿼트에서 많이 써요.',['goblet','squat']],
  ['tib','전경골근(정강이)',40,232,'발끝을 들어 올려요. 걷고 달릴 때 발을 받쳐요.',['tread']],
  ['trap','승모근(등 위)',165,56,'어깨를 으쓱 올리고 날개뼈를 모아요.',['bbrow','deadlift']],
  ['rdelt','후면 삼각근(어깨 뒤)',140,64,'팔을 뒤로 당겨요. 둥근 어깨를 펴는 데 좋아요.',['dbrow','bbrow']],
  ['tri','삼두근(위팔 뒤)',127,94,'팔꿈치를 펴요. 미는 동작을 끝까지 밀어 줘요.',['triext','pushup','benchbb']],
  ['lat','광배근(넓은 등)',148,96,'팔을 아래·뒤로 당겨요. 등을 넓어 보이게 해요.',['pullup','negpull','dbrow','row']],
  ['erec','척추기립근(허리)',165,118,'허리를 곧게 세워요. 들어 올릴 때 등을 펴 줘요.',['deadlift','superman','rdl']],
  ['glute','둔근(엉덩이)',155,146,'엉덩이를 펴고 골반을 받쳐요. 몸에서 가장 큰 근육이에요.',['bridge','hipkick','rdl','kbswing']],
  ['ham','햄스트링(허벅지 뒤)',155,184,'무릎을 굽히고 엉덩이를 펴요.',['legcurl','rdl','deadlift']],
  ['calf','비복근(종아리)',155,230,'발뒤꿈치를 들어요. 걷고 뛸 때 몸을 밀어 줘요.',['jack','tread']]];
let MMQ={mode:'learn',sel:null,qs:[],i:0,ok:0,q:null};
function mmqSvg(){ const hl=MMQ.mode==='quiz'&&MMQ.q?MMQ.q.k:null, sel=MMQ.mode==='learn'?MMQ.sel:null;
  const fig=x => `<g transform="translate(${x},0)" class="mm-b"><circle cx="40" cy="22" r="13"/><rect x="34" y="34" width="12" height="10" rx="3"/><path d="M18 50q22-10 44 0l-2 58q-2 22-6 30H26q-4-8-6-30z"/>
    <path d="M18 52q-10 4-10 18l-2 60 8 2 6-56zM62 52q10 4 10 18l2 60-8 2-6-56z"/><path d="M26 136h28l-2 72-2 48h-9l-1-60-1 60h-9l-2-48z"/></g>`;
  let h=`<svg viewBox="0 0 220 270" class="mm-svg" role="img" aria-label="몸 앞뒤 그림">${fig(0)}${fig(115)}<text x="40" y="268" class="mm-t">앞</text><text x="155" y="268" class="mm-t">뒤</text>`;
  for(const p of MMQ_P){ const on=p[0]===hl||p[0]===sel; if(MMQ.mode==='quiz'&&!on) continue; h+=`<g data-mmqp="${p[0]}" class="mk${on?' on':''}"><circle cx="${p[2]}" cy="${p[3]}" r="${on?8:6}"/><circle cx="${p[2]}" cy="${p[3]}" r="2.6" class="c"/></g>`; }
  return h+'</svg>'; }
function mmqMoves(p){ const L=p[5].filter(k => EXK[k]); return L.length?`<div class="mm-mv">${L.map(k => `<button class="chip" data-move="${k}">${esc(EXK[k].n)}</button>`).join('')}</div>`:''; }
function mmqSide(){ const h=LS.get('mmq',{best:0,hist:[]});
  if(MMQ.mode==='learn'){ const p=MMQ_P.find(x => x[0]===MMQ.sel); return (p?`<b class="mm-n">${p[1]}</b><p class="mm-d">${p[4]}</p>${mmqMoves(p)}`:`<p class="small muted" style="margin:0">점을 눌러 보세요. 모두 ${MMQ_P.length}곳이에요.</p>`)
      +`<div class="mm-chips">${MMQ_P.map(x => `<button class="${x[0]===MMQ.sel?'on':''}" data-mmqp="${x[0]}">${x[1].split('(')[0]}</button>`).join('')}</div>`; }
  if(!MMQ.q) return `<p class="small muted" style="margin:0 0 8px">반짝이는 근육의 이름을 골라요. 8문제예요.</p><button class="btn primary" data-mmq="go">퀴즈 시작</button>${(h.hist||[]).length?`<p class="small muted" style="margin:8px 0 0">최고 ${h.best}/8 · 지난번 ${h.hist[0].ok}/8</p>`:''}`;
  const q=MMQ.q, done=q.pick!=null, P=k => MMQ_P.find(x => x[0]===k);
  return `<div class="spread small muted"><span>${MMQ.i+1} / ${MMQ.qs.length}</span><span>맞힘 ${MMQ.ok}</span></div><p class="mm-n" style="margin:4px 0 8px">반짝이는 근육은?</p>
    <div class="mm-ops">${q.ops.map(k => `<button class="btn ${done?(k===q.k?'pq-ok':k===q.pick?'pq-no':''):''}" data-mmqa="${k}" ${done?'disabled':''}>${P(k)[1]}</button>`).join('')}</div>
    ${done?`<p class="mm-d">${P(q.k)[4]}</p><button class="btn primary" data-mmq="next">${MMQ.i+1>=MMQ.qs.length?'결과 보기':'다음'}</button>`:''}`; }
function mmqCardHtml(){ return `<div class="card mmq-card"><div class="spread"><h2>근육 이름 익히기 ${tip('앞·뒤 몸 그림에서 점을 누르면 근육 이름과 하는 일, 그 근육을 쓰는 대표 동작을 알려 줘요. 퀴즈에서는 반짝이는 곳의 이름을 네 개 중에서 골라요. 동작 설명에 나오는 근육 이름이 더 쉽게 들어와요.')}</h2></div>
  <div class="seg mm-seg"><button class="${MMQ.mode==='learn'?'on':''}" data-mmqm="learn">배우기</button><button class="${MMQ.mode==='quiz'?'on':''}" data-mmqm="quiz">퀴즈</button></div>
  <div class="mm-wrap"><div class="mm-fig">${mmqSvg()}</div><div class="mm-side">${mmqSide()}</div></div></div>`; }
function mmqRedraw(){ const el=document.querySelector('.mmq-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=mmqCardHtml(); const n=w.firstElementChild; el.replaceWith(n); n.querySelectorAll('[data-move]').forEach(b => b.onclick=() => openMove(b.dataset.move)); }
function mmqStart(){ const wr=(LS.get('mmq',{}).wrong)||{}, all=MMQ_P.map(x => x[0]), sh=A => A.map(x => [Math.random(),x]).sort((a,b) => a[0]-b[0]).map(x => x[1]);
  const order=[...sh(all.filter(k => wr[k])).slice(0,3), ...sh(all)], qs=[]; for(const k of order){ if(qs.length>=8) break; if(qs.some(q => q.k===k)) continue; qs.push({k, ops:sh([k,...sh(all.filter(x => x!==k)).slice(0,3)]), pick:null}); }
  MMQ=Object.assign(MMQ,{qs,i:0,ok:0,q:qs[0]}); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-mmqm],[data-mmqp],[data-mmq],[data-mmqa]'); if(!b||!b.closest('.mmq-card')) return;
  if(b.dataset.mmqm){ MMQ.mode=b.dataset.mmqm; MMQ.q=null; return mmqRedraw(); }
  if(b.dataset.mmqp){ if(MMQ.mode!=='learn') return; MMQ.sel=b.dataset.mmqp; return mmqRedraw(); }
  if(b.dataset.mmqa){ const q=MMQ.q; if(!q||q.pick!=null) return; q.pick=b.dataset.mmqa; const h=LS.get('mmq',{best:0,hist:[]}); h.wrong=h.wrong||{}; if(q.pick===q.k){ MMQ.ok++; if(h.wrong[q.k]>1) h.wrong[q.k]--; else delete h.wrong[q.k]; } else h.wrong[q.k]=(h.wrong[q.k]||0)+1; LS.set('mmq',h); return mmqRedraw(); }
  const a=b.dataset.mmq; if(a==='go') mmqStart();
  else if(a==='next'){ MMQ.i++; if(MMQ.i>=MMQ.qs.length){ const h=LS.get('mmq',{best:0,hist:[]}), first=!(h.days||{})[today()]; h.best=Math.max(h.best||0,MMQ.ok); h.hist=[{d:today(),ok:MMQ.ok}].concat(h.hist||[]).slice(0,30); h.days=h.days||{}; h.days[today()]=1; LS.set('mmq',h);
      if(first&&MMQ.ok>0) wkgPoints(3); toast(`${MMQ.ok}/8 맞혔어요${MMQ.ok===8?' 🎉':''}${first&&MMQ.ok>0?' · 누크 포인트 +3':''}`); MMQ.q=null; } else MMQ.q=MMQ.qs[MMQ.i]; }
  mmqRedraw(); });
window.__mmq={get:() => MMQ, P:MMQ_P, start:mmqStart, html:mmqCardHtml};
/* ---------- 원판 계산 퀴즈: 바벨 그림의 총무게 맞히기(sum)와 목표 무게의 한쪽 원판 고르기(build) 8문제. 원판 색은 대회 규격(25 빨강·20 파랑·15 노랑·10 초록·5 흰색·2.5 검정·1.25 은색). gym.plq {best{lv},hist,days,wrong{t}} ---------- */
const PLQ_P=[[25,'#E5484D',96],[20,'#1E7AE6',90],[15,'#F5C518',82],[10,'#2FB35A',72],[5,'#F2F2F7',58],[2.5,'#2B2B2E',48],[1.25,'#A7A9AE',40]];
const plqN=v => String(Math.round(v*100)/100);
const PLQ_LV={easy:{bar:[20],pl:[20,10,5],max:3},mid:{bar:[20],pl:[25,20,15,10,5,2.5],max:4},hard:{bar:[20,15],pl:[25,20,15,10,5,2.5,1.25],max:5}};
let PLQ=null;
function plqSide(lv){ const L=PLQ_LV[lv], n=1+Math.floor(Math.random()*L.max), out=[]; for(let i=0;i<n;i++) out.push(L.pl[Math.floor(Math.random()*L.pl.length)]); return out.sort((a,b) => b-a); }
function plqTot(bar,side){ return bar+2*side.reduce((a,b) => a+b,0); }
function plqKey(side){ return side.slice().sort((a,b) => b-a).join('+'); }
function plqMake(lv){ const L=PLQ_LV[lv], w=(LS.get('plq',{}).wrong)||{}, pb=.5+((w.build||0)-(w.sum||0))*.05, t=Math.random()<Math.min(.8,Math.max(.2,pb))?'build':'sum', bar=L.bar[Math.floor(Math.random()*L.bar.length)];
  if(t==='sum'){ const side=plqSide(lv), tot=plqTot(bar,side), st=Math.min(...L.pl)*2, o=new Set([tot]); [st,-st,2*st,-2*st,(side[0]||5),-(side[0]||5),bar===20?-5:5].forEach(d => { if(o.size<4&&tot+d>bar) o.add(Math.round((tot+d)*100)/100); }); for(let k=1;o.size<4;k++) o.add(tot+k*5); return {t,bar,side,ans:tot,opts:[...o].sort(() => Math.random()-.5),pick:null}; }
  for(let g=0;g<50;g++){ const side=plqSide(lv), tot=plqTot(bar,side), sum=side.reduce((a,b) => a+b,0), good=plqKey(side), o=new Map([[good,side]]);
    for(let k=0;k<40&&o.size<4;k++){ const x=plqSide(lv), s2=x.reduce((a,b) => a+b,0); if(Math.abs(s2-sum)<.01||Math.abs(s2-sum)>sum*.6+5) continue; const kk=plqKey(x); if(!o.has(kk)) o.set(kk,x); }
    if(o.size<4){ const half=[sum*2-sum]; [[...side,PLQ_LV[lv].pl.slice(-1)[0]],side.slice(1).length?side.slice(1):[side[0]/2>=1.25?side[0]/2:2.5]].forEach(x => { const kk=plqKey(x); if(o.size<4&&!o.has(kk)&&Math.abs(x.reduce((a,b) => a+b,0)-sum)>.01) o.set(kk,x); }); }
    if(o.size<4) continue; return {t,bar,side,ans:good,tot,opts:[...o.values()].sort(() => Math.random()-.5),pick:null}; }
  return plqMake(lv); }
function plqSvg(bar,side){ const H=110, cy=H/2, plates=[]; let x=70; side.forEach(w => { const p=PLQ_P.find(q => q[0]===w), th=w>=10?14:w>=5?10:8; plates.push(`<rect x="${x}" y="${cy-p[2]/2}" width="${th}" height="${p[2]}" rx="2" fill="${p[1]}" stroke="rgba(0,0,0,.45)"/>`); x+=th+1; });
  const mir=plates.join(''); return `<svg class="plq-svg" viewBox="0 0 320 ${H}" role="img" aria-label="바벨"><rect x="8" y="${cy-3}" width="304" height="6" rx="3" fill="#8E8E93"/><rect x="60" y="${cy-7}" width="8" height="14" rx="2" fill="#8E8E93"/><rect x="252" y="${cy-7}" width="8" height="14" rx="2" fill="#8E8E93"/>${mir}<g transform="translate(320,0) scale(-1,1)">${mir}</g><text x="160" y="${cy+26}" text-anchor="middle" font-size="12" fill="currentColor" opacity=".7">바 ${bar}kg</text></svg>`; }
function plqChips(side){ return side.map(w => { const p=PLQ_P.find(q => q[0]===w); return `<i class="plq-ch" style="background:${p[1]};color:${w===5||w===15||w===1.25?'#111':'#fff'}">${plqN(w)}</i>`; }).join(''); }
function plqInner(){ const st=Object.assign({best:{},hist:[],days:{},wrong:{}},LS.get('plq',{}));
  if(!PLQ){ const lvN={easy:'쉬움',mid:'보통',hard:'어려움'}, h=st.hist[0]; return `<p class="small muted" style="margin:4px 0 8px">바벨에 낀 원판을 보고 총무게를 맞히거나, 목표 무게를 만들 한쪽 원판을 골라요. 헬스장에서 계산이 빨라져요.</p>
    <div class="row" style="gap:6px;flex-wrap:wrap">${Object.keys(PLQ_LV).map(k => `<button class="btn sm${k==='mid'?' primary':''}" data-plq="go:${k}">${lvN[k]}${st.best[k]!=null?` · 최고 ${st.best[k]}/8`:''}</button>`).join('')}</div>${h?`<p class="small muted" style="margin:8px 0 0">지난번 ${lvN[h.lv]||''} ${h.ok}/8</p>`:''}`; }
  if(PLQ.i>=PLQ.qs.length) return `<div class="plq-end"><b>${PLQ.ok}/8</b><span>${PLQ.ok===8?'완벽해요! 🏆':PLQ.ok>=6?'계산이 빨라졌어요':'원판 색부터 익혀 봐요: 빨강 25 · 파랑 20 · 노랑 15 · 초록 10'}</span></div><div class="row" style="gap:6px;justify-content:center;margin-top:8px"><button class="btn sm primary" data-plq="go:${PLQ.lv}">다시</button><button class="btn sm ghost" data-plq="close">닫기</button></div>`;
  const q=PLQ.qs[PLQ.i], done=q.pick!=null;
  const body=q.t==='sum'?`<p class="plq-q">이 바벨은 모두 몇 kg일까요?</p>${plqSvg(q.bar,q.side)}<div class="plq-ans">${q.opts.map((o,i) => `<button class="${done?(o===q.ans?'ok':i===q.pick?'no':''):''}" data-plqa="${i}" ${done?'disabled':''}>${plqN(o)}kg</button>`).join('')}</div>`
    :`<p class="plq-q"><b>${plqN(q.tot)}kg</b>을 만들려면 바(${q.bar}kg) 한쪽에?</p><div class="plq-ans col">${q.opts.map((o,i) => `<button class="${done?(plqKey(o)===q.ans?'ok':i===q.pick?'no':''):''}" data-plqa="${i}" ${done?'disabled':''}>${plqChips(o)}</button>`).join('')}</div>`;
  const why=done?`<p class="small plq-why">${q.t==='sum'?`${q.bar} + 한쪽 (${q.side.map(plqN).join('+')}) × 2 = <b>${plqN(q.ans)}kg</b>`:`(${plqN(q.tot)} − ${q.bar}) ÷ 2 = 한쪽 <b>${plqN((q.tot-q.bar)/2)}kg</b> → ${q.side.map(plqN).join(' + ')}`}</p><div class="row" style="justify-content:center"><button class="btn sm primary" data-plq="next">${PLQ.i+1>=PLQ.qs.length?'결과 보기':'다음'}</button></div>`:'';
  return `<div class="spread small"><span>${PLQ.i+1} / ${PLQ.qs.length}</span><b>${PLQ.ok}개</b></div>${body}${why}`; }
function plqCardHtml(){ return `<div class="card plq-card"><div class="spread"><h2>🏋️ 원판 계산 퀴즈 ${tip('원판 색은 대회 규격을 따랐어요(25kg 빨강, 20kg 파랑, 15kg 노랑, 10kg 초록, 5kg 흰색, 2.5kg 검정, 1.25kg 은색). 헬스장마다 색이 다를 수 있어요. 바는 보통 20kg, 어려움에서는 15kg 바도 나와요. 고정 클립 무게는 빼고 계산해요.')}</h2></div><div id="plqBox">${plqInner()}</div></div>`; }
function plqRedraw(){ const b=document.getElementById('plqBox'); if(b) b.innerHTML=plqInner(); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-plq]'), a=ev.target.closest('[data-plqa]'); if(!b&&!a) return;
  if(a&&PLQ){ const q=PLQ.qs[PLQ.i]; if(q.pick!=null) return; q.pick=+a.dataset.plqa; const ok=q.t==='sum'?q.opts[q.pick]===q.ans:plqKey(q.opts[q.pick])===q.ans; if(ok) PLQ.ok++; else PLQ.wrong[q.t]=(PLQ.wrong[q.t]||0)+1; try{ navigator.vibrate&&navigator.vibrate(ok?15:[30,40,30]); }catch(e){} return plqRedraw(); }
  const v=b.dataset.plq;
  if(v.indexOf('go:')===0){ const lv=v.slice(3); if(!PLQ_LV[lv]) return; PLQ={lv,i:0,ok:0,wrong:{},qs:Array.from({length:8},() => plqMake(lv))}; return plqRedraw(); }
  if(v==='close'){ PLQ=null; return plqRedraw(); }
  if(v==='next'&&PLQ){ PLQ.i++; if(PLQ.i>=PLQ.qs.length){ const st=Object.assign({best:{},hist:[],days:{},wrong:{}},LS.get('plq',{})), t=today(), first=!st.days[t]; st.best[PLQ.lv]=Math.max(st.best[PLQ.lv]||0,PLQ.ok); st.hist=[{d:t,lv:PLQ.lv,ok:PLQ.ok}].concat(st.hist).slice(0,30); st.days[t]=1;
      Object.keys(PLQ.wrong).forEach(k => st.wrong[k]=(st.wrong[k]||0)+PLQ.wrong[k]); ['sum','build'].forEach(k => { if(st.wrong[k]) st.wrong[k]=Math.max(0,st.wrong[k]-(PLQ.wrong[k]?0:1)); }); const ks=Object.keys(st.days).sort(); if(ks.length>120) ks.slice(0,ks.length-120).forEach(x => delete st.days[x]); LS.set('plq',st);
      if(first&&PLQ.ok>=5){ try{ wkgPoints(3); }catch(e){} toast(`${PLQ.ok}/8 · 누크 포인트 +3`); } } return plqRedraw(); } });
/* ---------- 자세 실수 고치기 퀴즈: 동작 화면 "흔한 실수"(MF)로 8문제 — 실수 보고 고치는 법 고르기/고치는 법 보고 어떤 실수인지 고르기, 틀린 것 가중. gym.mfq {best,hist 30,days,wrong{'키:i':n}} ---------- */
let MFQ=null;
function mfqItems(){ const G=new Map(); Object.entries(MF).forEach(([k,arr]) => { if(!EXK[k]) return; if(!G.has(arr)) G.set(arr,[]); G.get(arr).push(k); });
  const out=[]; G.forEach((keys,arr) => arr.forEach((x,i) => out.push({id:keys[0]+':'+i, keys, mis:x[0], fix:x[1]}))); return out; }
function mfqSt(){ const g=LS.get('mfq',null)||{}; g.hist=g.hist||[]; g.days=g.days||{}; g.wrong=g.wrong||{}; g.best=g.best||0; return g; }
function mfqMake(){ const A=mfqItems(), w=mfqSt().wrong, used=new Set(), Q=[];
  for(let n=0;n<8;n++){ const L=A.filter(x => !used.has(x.id)), ws=L.map(x => 1+Math.min(4,w[x.id]||0)); let r=Math.random()*ws.reduce((a,b) => a+b,0), i=0; for(;i<L.length;i++){ r-=ws[i]; if(r<=0) break; }
    const a=L[Math.min(i,L.length-1)]; used.add(a.id); const t=Math.random()<.6?'fix':'mis';
    const same=A.filter(x => x!==a&&x.keys===a.keys), other=A.filter(x => x.keys!==a.keys&&x[t]!==a[t]).sort(() => Math.random()-.5);
    const pool=(t==='mis'?same:[]).concat(other), opts=[a]; for(const x of pool){ if(opts.length>=4) break; if(!opts.some(o => o[t]===x[t])) opts.push(x); }
    Q.push({a, t, k:a.keys[Math.floor(Math.random()*a.keys.length)], opts:opts.sort(() => Math.random()-.5), pick:null}); }
  return Q; }
function mfqBox(){ const g=mfqSt();
  if(!MFQ) return `<p class="small muted" style="margin:4px 0 8px">동작 화면의 "흔한 실수" ${mfqItems().length}가지로 8문제를 내요. 실수를 보고 고치는 법을, 고치는 법을 보고 어떤 실수인지 골라요.</p>
    <div class="row"><button class="btn sm primary" data-mfq="go">시작</button></div>
    ${g.hist.length?`<div class="gtq-tiles"><div><b>${g.hist[0].ok}/8</b><small>지난번</small></div><div><b>${g.best}/8</b><small>최고</small></div><div><b>${Object.keys(g.days).length}</b><small>푼 날</small></div></div>`:''}`;
  const q=MFQ.q[MFQ.i], done=q.pick!=null, nm=EXK[q.k].n;
  return `<div class="spread small muted"><span>${MFQ.i+1} / ${MFQ.q.length}</span><b>${MFQ.ok}개</b></div>
    <div class="gtq-q"><small>${esc(nm)} · ${q.t==='fix'?'이 실수, 어떻게 고칠까요?':'이렇게 고치라는 건 어떤 실수 때문일까요?'}</small><p><b style="font-size:16px">${esc(q.t==='fix'?q.a.mis:q.a.fix)}</b></p></div>
    <div class="gtq-opts long">${q.opts.map((o,i) => `<button data-mfqa="${i}" class="${done?(o===q.a?'ok':i===q.pick?'no':''):''}" ${done?'disabled':''}>${esc(q.t==='fix'?o.fix:o.mis)}</button>`).join('')}</div>
    ${done?`<div class="gtq-why">${q.opts[q.pick]===q.a?'맞았어요! ':''}<b>${esc(q.a.mis)}</b> → ${esc(q.a.fix)}${q.opts[q.pick]!==q.a&&q.t==='fix'?`<br><span class="muted">고른 답은 ${esc(EXK[q.opts[q.pick].keys[0]].n)}의 "${esc(q.opts[q.pick].mis)}" 실수를 고치는 법이에요.</span>`:''}</div>
      <div class="row" style="justify-content:space-between;gap:6px;margin-top:6px"><button class="btn sm ghost" data-mfqmv="${q.k}">${esc(nm)} 보기 ›</button><span><button class="btn sm ghost" data-mfq="close">그만</button> <button class="btn sm primary" data-mfq="next">${MFQ.i+1>=MFQ.q.length?'결과 보기':'다음'}</button></span></div>`:''}`; }
function mfqCardHtml(){ return `<div class="card mfq-card"><h2>🎯 자세 실수 고치기 퀴즈 ${tip('동작마다 자주 하는 실수와 고치는 법을 퀴즈로 익혀요. 틀린 것은 다음에 더 자주 나와요. 답한 뒤 동작 화면으로 가서 시범도 볼 수 있어요. 하루 첫 판에 5개 이상 맞히면 누크 포인트 +3.')}</h2><div id="mfqBox">${mfqBox()}</div></div>`; }
function mfqDraw(){ const b=document.getElementById('mfqBox'); if(b) b.innerHTML=mfqBox(); }
document.addEventListener('click', ev => { const t=ev.target; if(!t.closest||!t.closest('.mfq-card')) return;
  const mv=t.closest('[data-mfqmv]'); if(mv) return openMove(mv.dataset.mfqmv);
  const a=t.closest('[data-mfqa]'); if(a&&MFQ){ const q=MFQ.q[MFQ.i]; if(q.pick!=null) return; q.pick=+a.dataset.mfqa; if(q.opts[q.pick]===q.a) MFQ.ok++; else MFQ.miss[q.a.id]=(MFQ.miss[q.a.id]||0)+1; return mfqDraw(); }
  const b=t.closest('[data-mfq]'); if(!b) return; const k=b.dataset.mfq;
  if(k==='go'){ MFQ={q:mfqMake(), i:0, ok:0, miss:{}}; return mfqDraw(); }
  if(k==='close'){ MFQ=null; return mfqDraw(); }
  if(k==='next'&&MFQ){ MFQ.i++; if(MFQ.i<MFQ.q.length) return mfqDraw();
    const g=mfqSt(), d=today(), first=!g.days[d]; Object.entries(MFQ.miss).forEach(([x,v]) => g.wrong[x]=(g.wrong[x]||0)+v); MFQ.q.forEach(q => { if(q.opts[q.pick]===q.a&&g.wrong[q.a.id]) g.wrong[q.a.id]=Math.max(0,g.wrong[q.a.id]-.5); });
    g.best=Math.max(g.best,MFQ.ok); g.hist=[{d, ok:MFQ.ok}].concat(g.hist).slice(0,30); g.days[d]=1; const ks=Object.keys(g.days).sort(); if(ks.length>120) ks.slice(0,ks.length-120).forEach(x => delete g.days[x]);
    LS.set('mfq',g); const pts=first&&MFQ.ok>=5; if(pts) wkgPoints(3); toast(`${MFQ.ok}/8 맞혔어요${MFQ.ok===8?' 🎉':''}${pts?' · 누크 포인트 +3':''}`); MFQ=null; return mfqDraw(); } });
window.__mfq={mfqItems, mfqMake, mfqCardHtml, get MFQ(){ return MFQ; }};
window.__plq={plqMake,plqTot,plqKey,plqCardHtml,get:() => PLQ};
function pqCardHtml(){ return `<div class="card pq-card"><div class="spread"><b>어느 부위 운동일까?</b><span class="small muted">${PQ_N}문제</span></div><div id="pqBox">${pqInner()}</div></div>`; }
function pqDraw(){ const b=document.getElementById('pqBox'); if(b) b.innerHTML=pqInner(); }
function pqFinish(){ const st=LS.get('pq',{}), sc=PQ.qs.filter(q => q.ans===EXK[q.k].g).length, td=today();
  st.best=Math.max(st.best||0, sc); st.hist=(st.hist||[]).concat({d:td, s:sc}).slice(-60); st.wrong=st.wrong||{};
  PQ.qs.forEach(q => { if(q.ans===EXK[q.k].g){ if(st.wrong[q.k]) st.wrong[q.k]--; if(!st.wrong[q.k]) delete st.wrong[q.k]; } else st.wrong[q.k]=(st.wrong[q.k]||0)+1; });
  st.days=st.days||[]; if(!st.days.includes(td)){ st.days=st.days.concat(td).slice(-60); PQ.got=3; wkgPoints(3); }
  LS.set('pq', st); try{ gymBadges(); }catch(er){} }
document.addEventListener('click', ev => { const a=ev.target.closest('[data-pqa]'), b=ev.target.closest('[data-pq]'); if(!a && !b) return;
  if(a){ if(!PQ) return; const q=PQ.qs[PQ.i]; if(q.ans!=null) return; q.ans=a.dataset.pqa; try{ navigator.vibrate && navigator.vibrate(q.ans===EXK[q.k].g?20:[30,40,30]); }catch(er){} return pqDraw(); }
  const m=b.dataset.pq; if(m==='go') PQ={qs:pqMake(), i:0, got:0}; else if(m==='next'){ PQ.i++; if(PQ.i>=PQ.qs.length) pqFinish(); } else if(m==='close') PQ=null; pqDraw(); });
window.__pq={make:pqMake, get:() => PQ, html:pqCardHtml};
/* ---------- 집에 있는 물건으로: 물병·배낭·세제 통·쌀 포대·의자·수건·벽·계단으로 대신할 수 있는 동작. 기구 0~1단계(또는 고른 적 있으면) 동작 탭. gym.diy {have:[id], bag:kg} ---------- */
const DIY=[
 ['bottle','💧','2L 물병 2개',2,[['curl','물병 컬'],['lateral','물병 레터럴 레이즈'],['dbpress','물병 숄더프레스'],['triext','물병 트라이셉스 익스텐션']]],
 ['bag','🎒','책 넣은 배낭',0,[['goblet','배낭 안고 스쿼트'],['rdl','배낭 들고 루마니안 데드리프트'],['dbrow','배낭 한 손 로우'],['lunge','배낭 메고 런지'],['pushup','배낭 메고 푸시업(어려움)']]],
 ['jug','🧴','손잡이 있는 세제·물통',4,[['kbswing','통 스윙(가볍게, 손잡이 꼭 확인)'],['goblet','통 들고 고블릿 스쿼트'],['dbrow','통 한 손 로우']]],
 ['rice','🍚','쌀 포대 10kg',10,[['goblet','포대 안고 스쿼트'],['bridge','배 위에 얹고 힙 브릿지'],['','포대 들고 제자리 걷기(파머스 캐리)']]],
 ['chair','🪑','튼튼한 의자',0,[['bulgarian','의자에 뒷발 올리고 스플릿 스쿼트'],['','의자 딥스(팔 뒤로 짚고 내려가기)'],['','의자 짚고 경사 푸시업'],['','의자 스텝업(바퀴 없는 의자만)']]],
 ['towel','🧺','수건',0,[['','수건 양 끝 잡고 당기며 버티기(로우 느낌)'],['','미끄러운 바닥에서 수건 밟고 뒤 런지'],['hamstretch','수건 걸어 햄스트링 스트레칭']]],
 ['wall','🧱','벽',0,[['','월싯(벽에 기대 앉아 버티기)'],['','벽 푸시업(가장 쉬운 푸시업)'],['','벽 짚고 종아리 들기']]],
 ['stairs','🪜','계단',0,[['','계단 스텝업'],['','계단 끝에서 종아리 들기'],['','계단 오르기(오늘 탭에서 층수 기록)']]]];
/* ---------- 운동 용어 사전: 헬스·홈트에서 자주 듣는 말 GTM 44개(갈래 GTM_C), 찾기 #gtmQ(입력은 목록만 다시), 갈래·☆ 칩, 오늘의 용어(날짜 시드, 아직 모르는 말 먼저) '알아요' 체크, 관련 동작 [data-gtmmv] → openMove. gym.gtm {star,known,cat} */
const GTM_C=[['all','전체'],['star','☆ 외울 것'],['set','세트·횟수'],['int','강도'],['prog','프로그램'],['body','몸·근육'],['food','영양'],['card','유산소']];
const GTM=[
 ['rep','반복(렙)','Rep','set','동작을 한 번 해내는 것. "10회"는 10렙이에요.'],
 ['set','세트','Set','set','쉬지 않고 이어서 한 반복 묶음. "3×10"은 10회씩 3세트예요.'],
 ['rest','세트 사이 쉬기','Rest','set','무거운 근력은 2~3분, 근육 키우기는 1~2분, 가벼운 지구력은 30~60초가 보통이에요.'],
 ['superset','슈퍼세트','Superset','set','두 동작을 쉬지 않고 번갈아 해요. 밀기·당기기처럼 쓰는 근육이 다른 짝이면 시간이 줄어요.'],
 ['dropset','드롭 세트','Drop set','set','힘이 다할 때쯤 무게를 20%쯤 줄여 바로 이어서 더 해요. 마지막 세트에만 가끔 써요.'],
 ['amrap','AMRAP','As Many Reps As Possible','set','정한 무게로 할 수 있는 만큼, 또는 정한 시간 안에 최대한 많이 하는 방식이에요.','pushup'],
 ['emom','EMOM','Every Minute On the Minute','set','매 분이 시작될 때 정한 횟수를 하고, 남은 시간은 쉬어요.'],
 ['circuit','서킷','Circuit','set','여러 동작을 한 바퀴씩 돌아가며 해요. 쉬는 시간이 짧아 숨도 같이 차요.','burpee'],
 ['wuset','준비 세트','Warm-up set','set','본 세트 전에 가벼운 무게로 2~3번 몸을 데워요. 무거울수록 단계를 더 둬요.'],
 ['tempo','템포(3-1-1 같은 숫자)','Tempo','set','내리기·멈춤·올리기에 걸리는 초예요. 3-1-1은 3초 내리고 1초 멈추고 1초에 올려요.'],
 ['1rm','1RM','One-Rep Max','int','딱 한 번 들 수 있는 가장 무거운 무게예요. 이 앱은 여러 번 든 기록으로 어림해요.','squatbb'],
 ['rpe','RPE(힘든 정도)','Rate of Perceived Exertion','int','세트가 얼마나 힘들었는지 1~10으로 매겨요. 8이면 "2번은 더 할 수 있었다"예요.'],
 ['rir','RIR(남은 횟수)','Reps In Reserve','int','세트를 끝냈을 때 더 할 수 있었던 횟수예요. RIR 2 = RPE 8.'],
 ['fail','실패 지점','Failure','int','한 번도 더 못 할 때까지 하는 것. 매 세트 가면 회복이 오래 걸려 마지막 세트에만 가끔 가요.'],
 ['po','점진적 과부하','Progressive Overload','int','무게·횟수·세트를 조금씩 늘려야 몸이 계속 바뀌어요. 이 앱이 무게를 조금씩 올려 주는 이유예요.'],
 ['vol','운동량(볼륨)','Volume','int','무게 × 횟수 × 세트의 합. 근육을 키우는 데는 부위마다 주에 10~20세트쯤이 흔한 기준이에요.'],
 ['inten','강도(%1RM)','Intensity','int','1RM에 견준 무게 비율이에요. 80% 넘으면 근력, 60~80%는 근비대 쪽에 가까워요.'],
 ['deload','디로드(가볍게 주간)','Deload','prog','4~8주마다 한 주쯤 무게나 세트를 줄여 몸을 회복시켜요. 쉬는 게 아니라 가볍게 해요.'],
 ['split','분할','Split','prog','부위나 동작을 날마다 나눠 하는 방식이에요. 전신·상하체·PPL이 대표적이에요.'],
 ['ppl','PPL(밀기·당기기·하체)','Push Pull Legs','prog','가슴·어깨·삼두(밀기), 등·이두(당기기), 하체로 나눠요. 주 5~6번 할 때 잘 맞아요.'],
 ['plateau','정체기','Plateau','prog','몇 주째 기록이 그대로인 때예요. 잠·식사·운동량·동작 바꾸기를 살펴봐요.'],
 ['period','주기화','Periodization','prog','몇 주 단위로 강도와 양을 바꿔 가며 계획해요. 이 앱의 4주 근력 프로그램이 짧은 예예요.'],
 ['compound','다관절 동작','Compound','prog','여러 관절이 함께 움직이는 큰 동작. 스쿼트·데드리프트·벤치프레스처럼 무게를 많이 다뤄요.','deadlift'],
 ['iso','고립 동작','Isolation','prog','한 관절만 움직여 한 근육을 집중해요. 컬·레그 익스텐션 같은 동작이에요.','curl'],
 ['hyper','근비대','Hypertrophy','body','근육이 커지는 것. 무게보다 충분한 세트와 단백질·잠이 함께 있어야 해요.'],
 ['doms','지연성 근육통','DOMS','body','운동 1~3일 뒤 오는 뻐근함이에요. 정상이지만, 찌르거나 한쪽만 아픈 통증은 다른 것이니 쉬어요.'],
 ['rom','가동 범위','Range of Motion','body','관절이 움직이는 범위예요. 끝까지 움직일수록 근육이 고르게 쓰여요.'],
 ['core','코어','Core','body','배·옆구리·허리·엉덩이까지 몸통을 버티는 근육 묶음이에요.','plank'],
 ['post','후면 사슬','Posterior Chain','body','엉덩이·햄스트링·등처럼 몸 뒤쪽 근육 줄기. 오래 앉아 있으면 약해지기 쉬워요.','rdl'],
 ['ecc','내리는 구간(신장성)','Eccentric','body','근육이 늘어나며 버티는 구간이에요. 천천히 내리면 자극이 커요.','negpull'],
 ['mmc','마음-근육 연결','Mind-Muscle Connection','body','지금 쓰는 근육을 느끼며 움직이는 것. 가벼운 무게나 고립 동작에서 특히 도움이 돼요.'],
 ['brace','복압(브레이싱)','Bracing','body','숨을 들이마시고 배 둘레를 단단히 조여 허리를 지켜요. 무거운 스쿼트·데드리프트 전에 해요.','squatbb'],
 ['bmr','기초대사량','BMR','food','가만히 누워만 있어도 쓰는 하루 열량이에요.'],
 ['tdee','하루 소모 열량','TDEE','food','기초대사량에 움직임·운동을 더한 하루 총 열량. 이보다 적게 먹으면 빠지고 많이 먹으면 쪄요.'],
 ['macro','매크로(탄단지)','Macros','food','탄수화물·단백질·지방 세 가지 영양소예요. 식단 탭의 목표가 이걸로 나뉘어요.'],
 ['cut','감량기(컷)','Cut','food','근육은 지키며 살을 빼는 기간. 하루 300~500kcal 적게, 단백질은 넉넉히 먹어요.'],
 ['bulk','증량기(벌크)','Bulk','food','근육을 늘리려 조금 더 먹는 기간. 하루 200~300kcal 더 먹는 "깨끗한" 벌크를 많이 권해요.'],
 ['recomp','리컴프','Recomposition','food','살을 빼면서 근육도 늘리는 것. 처음 시작하거나 다시 시작한 사람에게 잘 일어나요.'],
 ['z2','존 2','Zone 2','card','말은 할 수 있지만 노래는 어려운 편한 유산소(최대 심박 60~70%). 오래 할수록 심폐 바탕이 튼튼해져요.','bike'],
 ['hiit','HIIT(고강도 인터벌)','High-Intensity Interval Training','card','아주 힘든 짧은 구간과 쉬는 구간을 번갈아 해요. 짧은 시간에 심폐를 끌어올려요.','burpee'],
 ['liss','LISS(저강도 꾸준히)','Low-Intensity Steady State','card','걷기·가벼운 자전거처럼 낮은 강도로 오래 해요. 회복 날에도 좋아요.','tread'],
 ['vo2','최대 산소 섭취량','VO2max','card','몸이 1분에 쓸 수 있는 산소의 최대량. 심폐 체력을 가장 잘 보여 주는 숫자예요.'],
 ['cad','케이던스','Cadence','card','1분에 걷거나 뛰는 걸음 수예요. 달리기는 165~180이 흔해요.'],
 ['neat','일상 활동 열량','NEAT','card','운동이 아닌 걷기·계단·서서 일하기로 쓰는 열량. 생각보다 커서 걸음 수가 중요해요.']];
function gtmSt(){ const g=LS.get('gtm',null)||{}; g.star=g.star||[]; g.known=g.known||{}; g.cat=g.cat||'all'; return g; }
let GTM_Q='';
function gtmNorm(t){ return String(t||'').toLowerCase().replace(/\s+/g,''); }
function gtmToday(){ const g=gtmSt(), d=today(); if(g.td&&g.td.d===d){ const x=GTM.find(y => y[0]===g.td.k); if(x) return x; } const seed=[...d].reduce((a,c) => a*31+c.charCodeAt(0)>>>0, 7), un=GTM.filter(x => !g.known[x[0]]), L=un.length?un:GTM, x=L[seed%L.length]; g.td={d,k:x[0]}; LS.set('gtm',g); return x; }
function gtmRows(){ const g=gtmSt(), q=gtmNorm(GTM_Q), st=new Set(g.star);
  const L=GTM.filter(x => (g.cat==='all'||(g.cat==='star'?st.has(x[0]):x[3]===g.cat)) && (!q||gtmNorm(x[1]+x[2]+x[4]).includes(q)));
  if(!L.length) return `<p class="small muted" style="margin:8px 2px">${g.cat==='star'&&!st.size?'☆를 누르면 외울 것에 모여요.':'맞는 용어가 없어요.'}</p>`;
  return L.map(x => { const mv=x[5]&&EXK[x[5]]; return `<div class="gtm-r${g.known[x[0]]?' ok':''}"><div class="gtm-h"><b>${x[1]}</b><span class="small muted">${x[2]}</span><button class="gtm-st${st.has(x[0])?' on':''}" data-gtms="${x[0]}" aria-label="외울 것">${st.has(x[0])?'★':'☆'}</button></div><p>${x[4]}</p>${mv?`<button class="btn sm ghost gtm-mv" data-gtmmv="${x[5]}">💪 ${esc(mv.n)} 보기</button>`:''}</div>`; }).join(''); }
function gtmCardHtml(){ const t=gtmToday(), g=gtmSt(), kn=Object.keys(g.known).length, cnt={};
  GTM.forEach(x => cnt[x[3]]=(cnt[x[3]]||0)+1);
  return `<div class="card gtm-card"><div class="spread"><h2>운동 용어 사전 ${tip('헬스장이나 영상에서 자주 듣는 말을 쉽게 풀었어요. 한글·영어 줄임말 모두 찾을 수 있어요. 날마다 "오늘의 용어"가 하나 나오고, 알아요를 누르면 아직 모르는 말이 먼저 나와요. ☆는 외울 것에 모아요.')}</h2><span class="small muted">${kn}/${GTM.length} 알아요</span></div>
    <div class="gtm-today"><span class="small muted">오늘의 용어</span><b>${t[1]} <small>${t[2]}</small></b><p>${t[4]}</p><button class="btn sm ${g.known[t[0]]?'ghost':'primary'}" data-gtmok="${t[0]}">${g.known[t[0]]?'✓ 알아요 (취소)':'알아요'}</button></div>
    <input type="search" id="gtmQ" placeholder="예: RPE, 디로드, 존 2" value="${esc(GTM_Q)}" aria-label="용어 찾기" style="width:100%;margin-top:10px">
    <div class="chips gtm-c">${GTM_C.map(c => `<button class="chip${g.cat===c[0]?' on':''}" data-gtmc="${c[0]}">${c[1]}${c[0]==='all'?'':c[0]==='star'?` ${g.star.length}`:` ${cnt[c[0]]||0}`}</button>`).join('')}</div>
    <div class="gtm-list" id="gtmList">${gtmRows()}</div></div>`; }
function gtmRedraw(){ const el=document.querySelector('.gtm-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=gtmCardHtml(); el.replaceWith(w.firstElementChild); }
document.addEventListener('input', ev => { if(ev.target&&ev.target.id==='gtmQ'){ GTM_Q=ev.target.value; const l=document.getElementById('gtmList'); if(l) l.innerHTML=gtmRows(); } });
document.addEventListener('click', ev => { const b=ev.target.closest('[data-gtmc],[data-gtms],[data-gtmok],[data-gtmmv]'); if(!b||!b.closest('.gtm-card')) return; const g=gtmSt();
  if(b.dataset.gtmmv) return openMove(b.dataset.gtmmv);
  if(b.dataset.gtmc){ g.cat=b.dataset.gtmc; }
  else if(b.dataset.gtms){ const k=b.dataset.gtms, i=g.star.indexOf(k); if(i>=0) g.star.splice(i,1); else g.star.push(k); }
  else if(b.dataset.gtmok){ const k=b.dataset.gtmok; if(g.known[k]) delete g.known[k]; else { g.known[k]=today(); if(Object.keys(g.known).length===GTM.length) toast('용어 '+GTM.length+'개를 모두 알아요 🎉'); } }
  LS.set('gtm',g); gtmRedraw(); });
window.__gtm={GTM,today:gtmToday,rows:gtmRows,st:gtmSt};
/* ---------- 운동 용어 퀴즈: 용어 사전 GTM으로 8문제 — 뜻 보고 용어 고르기/용어 보고 뜻 고르기(보기 4, 같은 갈래 먼저), 틀린 말 가중, ☆ 외울 것만. gym.gtq {best,hist 30,days,wrong{k:n},m} ---------- */
let GTQ=null;
function gtqSt(){ const g=LS.get('gtq',null)||{}; g.hist=g.hist||[]; g.days=g.days||{}; g.wrong=g.wrong||{}; g.m=g.m||'all'; g.best=g.best||0; return g; }
function gtqPool(m){ const st=gtmSt().star; return m==='star'&&st.length>=4?GTM.filter(x => st.includes(x[0])):GTM; }
function gtqMake(m){ const P=gtqPool(m), w=gtqSt().wrong, used=new Set(), Q=[];
  for(let n=0;n<8&&used.size<P.length;n++){ const L=P.filter(x => !used.has(x[0])), ws=L.map(x => 1+Math.min(4,(w[x[0]]||0))); let r=Math.random()*ws.reduce((a,b) => a+b,0), i=0; for(;i<L.length;i++){ r-=ws[i]; if(r<=0) break; }
    const a=L[Math.min(i,L.length-1)]; used.add(a[0]); const same=GTM.filter(x => x!==a&&x[3]===a[3]).sort(() => Math.random()-.5), other=GTM.filter(x => x!==a&&x[3]!==a[3]).sort(() => Math.random()-.5);
    const opts=[a,...same.slice(0,2),...other].slice(0,4).sort(() => Math.random()-.5); Q.push({a, opts, t:Math.random()<.5?'def':'term', pick:null}); }
  return Q; }
function gtqDef(x){ return x[4].replace(new RegExp(x[1].replace(/\(.*\)/,'').replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'g'),'○○'); }
function gtqBox(){ const g=gtqSt();
  if(!GTQ){ const st=gtmSt().star.length;
    return `<p class="small muted" style="margin:4px 0 8px">사전에 있는 운동 용어 ${GTM.length}개로 8문제를 내요. 뜻을 보고 용어를, 용어를 보고 뜻을 골라요.</p>
      <div class="row" style="gap:6px;flex-wrap:wrap"><button class="chip${g.m==='all'?' on':''}" data-gtqm="all">전체</button><button class="chip${g.m==='star'?' on':''}" data-gtqm="star" ${st<4?'disabled title="☆ 4개 이상 모으면 돼요"':''}>☆ 외울 것만 ${st}</button><button class="btn sm primary" data-gtq="go" style="margin-left:auto">시작</button></div>
      ${g.hist.length?`<div class="gtq-tiles"><div><b>${g.hist[0].ok}/8</b><small>지난번</small></div><div><b>${g.best}/8</b><small>최고</small></div><div><b>${Object.keys(g.days).length}</b><small>푼 날</small></div></div>`:''}
      ${(() => { const wr=Object.entries(g.wrong).filter(([,v]) => v>=2).sort((a,b) => b[1]-a[1]).slice(0,4).map(([k]) => GTM.find(x => x[0]===k)).filter(Boolean); return wr.length?`<p class="small" style="margin:8px 0 0">자주 헷갈린 말 ${wr.map(x => `<span class="gtq-w">${x[1]}</span>`).join(' ')}</p>`:''; })()}`; }
  const q=GTQ.q[GTQ.i], done=q.pick!=null;
  return `<div class="spread small muted"><span>${GTQ.i+1} / ${GTQ.q.length}</span><b>${GTQ.ok}개</b></div>
    <div class="gtq-q">${q.t==='def'?`<small>이 뜻의 용어는?</small><p>${esc(gtqDef(q.a))}</p>`:`<small>이 말의 뜻은?</small><b>${q.a[1]}</b> <span class="muted">${q.a[2]}</span>`}</div>
    <div class="gtq-opts${q.t==='term'?' long':''}">${q.opts.map((o,i) => `<button data-gtqa="${i}" class="${done?(o===q.a?'ok':i===q.pick?'no':''):''}" ${done?'disabled':''}>${q.t==='def'?`${o[1]}<small>${o[2]}</small>`:esc(gtqDef(o))}</button>`).join('')}</div>
    ${done?`<div class="gtq-why">${q.opts[q.pick]===q.a?'맞았어요! ':`정답은 <b>${q.a[1]}</b>. `}${esc(q.a[4])}</div><div class="row" style="justify-content:flex-end;gap:6px;margin-top:6px"><button class="btn sm ghost" data-gtq="close">그만</button><button class="btn sm primary" data-gtq="next">${GTQ.i+1>=GTQ.q.length?'결과 보기':'다음'}</button></div>`:''}`; }
function gtqCardHtml(){ return `<div class="card gtq-card"><h2>🧠 운동 용어 퀴즈 ${tip('위 "운동 용어 사전"의 말로 퀴즈를 내요. 틀린 말은 다음에 더 자주 나와요. 사전에서 ☆를 4개 이상 모으면 외울 것만 풀 수도 있어요. 하루 첫 판에 5개 이상 맞히면 누크 포인트 +3.')}</h2><div id="gtqBox">${gtqBox()}</div></div>`; }
function gtqDraw(){ const b=document.getElementById('gtqBox'); if(b) b.innerHTML=gtqBox(); }
document.addEventListener('click', ev => { const t=ev.target; if(!t.closest||!t.closest('.gtq-card')) return;
  const m=t.closest('[data-gtqm]'); if(m&&!m.disabled){ const g=gtqSt(); g.m=m.dataset.gtqm; LS.set('gtq',g); return gtqDraw(); }
  const a=t.closest('[data-gtqa]'); if(a&&GTQ){ const q=GTQ.q[GTQ.i]; if(q.pick!=null) return; q.pick=+a.dataset.gtqa; if(q.opts[q.pick]===q.a) GTQ.ok++; else GTQ.miss[q.a[0]]=(GTQ.miss[q.a[0]]||0)+1; return gtqDraw(); }
  const b=t.closest('[data-gtq]'); if(!b) return; const k=b.dataset.gtq;
  if(k==='go'){ GTQ={q:gtqMake(gtqSt().m), i:0, ok:0, miss:{}}; return gtqDraw(); }
  if(k==='close'){ GTQ=null; return gtqDraw(); }
  if(k==='next'&&GTQ){ GTQ.i++; if(GTQ.i<GTQ.q.length) return gtqDraw();
    const g=gtqSt(), d=today(), first=!g.days[d]; Object.entries(GTQ.miss).forEach(([x,v]) => g.wrong[x]=(g.wrong[x]||0)+v); GTQ.q.forEach(q => { if(q.opts[q.pick]===q.a&&g.wrong[q.a[0]]) g.wrong[q.a[0]]=Math.max(0,g.wrong[q.a[0]]-.5); });
    g.best=Math.max(g.best,GTQ.ok); g.hist=[{d, ok:GTQ.ok}].concat(g.hist).slice(0,30); g.days[d]=1; const ks=Object.keys(g.days).sort(); if(ks.length>120) ks.slice(0,ks.length-120).forEach(x => delete g.days[x]);
    LS.set('gtq',g); const pts=first&&GTQ.ok>=5; if(pts) wkgPoints(3); toast(`${GTQ.ok}/8 맞혔어요${GTQ.ok===8?' 🎉':''}${pts?' · 누크 포인트 +3':''}`); GTQ=null; return gtqDraw(); } });
window.__gtq={gtqMake, gtqDef, gtqCardHtml, get GTQ(){ return GTQ; }};
/* ---------- 따라 하는 운동 영상: 유튜브 등 홈트 영상 주소를 갈래(VID_C)·분·별점과 모아 두고, 다 하면 [했어요]로 기록(type 'ivl', items [], MET 갈래별 → 주간 권장 운동량·리그에 들어감)·횟수·마지막 날. 오늘 뭐 할지 모를 때 [골라 줘](안 한 지 오래·별점 높은 것). gym.vids [{id,u,t,c,min,star,n,last}] 50 ---------- */
const VID_C=[['all','💪','전신',5],['up','🙆','상체',4.5],['low','🦵','하체',5],['core','🔥','코어',4],['cardio','🏃','유산소',7],['yoga','🧘','요가·스트레칭',2.8],['dance','💃','댄스',6]];
let VID_FORM=null, VID_F='', VID_PICK=null;
function vidL(){ return LS.get('vids',[])||[]; }
function vidOk(u){ return /^https?:\/\/[^\s]+$/i.test(u||''); }
function vidPick(){ const L=vidL(); if(!L.length) return null; const t=today(); return L.map(x => ({x, s:(x.last?Math.min(30,Math.round((parseYmd(t)-parseYmd(x.last))/864e5)):40)+(x.star||0)*4+Math.random()*6})).sort((a,b) => b.s-a.s)[0].x; }
/* ---------- 주사위 운동: 맨몸 동작 6개(날짜 시드·섞기)를 주사위 두 개로 — 첫째 눈=동작, 둘째 눈×난이도=횟수/초. 5·8·10판, 판마다 한 번 다시 굴리기, 끝나면 기록(type ivl)에 넣기 ---------- */
const DCE_LV={easy:['쉬움',3,5],mid:['보통',4,8],hard:['힘듦',5,10]}, DCE_P=['push','squat','core','cardio','lunge','hinge'];
let DCE=null;
function dceMoves(shuf){ const t=today(); let seed=0; for(const c of t+(shuf||'')) seed=(seed*31+c.charCodeAt(0))%100003;
  const ok=D.EX.filter(e => e.t===0&&!e.w&&(e.u==='reps'||e.u==='sec')&&!['mob','pull'].includes(e.p)&&!hurts(e.k)&&(typeof prefOf!=='function'||prefOf(e.k)>=0));
  const out=[], used=new Set(); let i=0;
  for(const p of DCE_P){ const L=ok.filter(e => e.p===p&&!used.has(e.k)); if(L.length){ const e=L[(seed+i*7)%L.length]; out.push(e); used.add(e.k); } i++; }
  const rest=ok.filter(e => !used.has(e.k)); while(out.length<6&&rest.length){ const e=rest.splice((seed+out.length*5)%rest.length,1)[0]; out.push(e); used.add(e.k); }
  return out.slice(0,6); }
function dceAmt(e,n,lv){ const L=DCE_LV[lv]||DCE_LV.mid; return e.u==='sec'?n*L[2]:n*L[1]; }
function dcePips(n){ const P={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]}[n]||[]; return `<span class="dce-die">${Array.from({length:9},(_,i) => `<i class="${P.includes(i)?'on':''}"></i>`).join('')}</span>`; }
function dceCardHtml(){ const G0=LS.get('dice',{lv:'mid',rounds:8,hist:[],days:{}}), M=dceMoves(G0.shuf&&G0.shuf.d===today()?G0.shuf.n:''), lv=G0.lv||'mid';
  let body='';
  if(!DCE){ const last=(G0.hist||[])[0];
    body=`<div class="dce-faces">${M.map((e,i) => `<div><b>${dcePips(i+1)}</b><span>${esc(e.n)}</span><small>${e.u==='sec'?'초':'회'}</small></div>`).join('')}</div>
      <div class="row dce-opt"><span class="small muted">난이도</span>${Object.entries(DCE_LV).map(([k,v]) => `<button class="chip${k===lv?' on':''}" data-dcelv="${k}">${v[0]}</button>`).join('')}</div>
      <div class="row dce-opt"><span class="small muted">판 수</span>${[5,8,10].map(n => `<button class="chip${n===(G0.rounds||8)?' on':''}" data-dcern="${n}">${n}판</button>`).join('')}<button class="chip" data-dce="shuf">🔀 동작 섞기</button></div>
      <button class="btn primary" data-dce="go" style="width:100%;margin-top:8px">🎲 시작</button>
      ${last?`<p class="small muted" style="margin:8px 0 0">지난번 ${last.d.slice(5).replace('-','/')} · ${last.n}판 · ${last.min}분${(G0.hist||[]).length>1?` · 지금까지 ${(G0.hist||[]).length}번`:''}</p>`:''}`;
  } else { const D0=DCE, r=D0.cur;
    if(D0.i>=D0.rounds){ const tot={}; D0.log.forEach(x => { tot[x.k]=(tot[x.k]||0)+x.a; });
      body=`<p class="dce-big">🎉 ${D0.rounds}판 끝!</p><div class="dce-sum">${Object.entries(tot).map(([k,a]) => `<span>${esc(EXK[k].n)} <b>${a}${EXK[k].u==='sec'?'초':'회'}</b></span>`).join('')}</div>
        <div class="row" style="margin-top:10px"><button class="btn primary" data-dce="save">기록에 넣기</button><button class="btn" data-dce="quit">그냥 닫기</button></div>`;
    } else { const e=r&&M[r.a-1];
      body=`<div class="spread small muted"><span>${D0.i+1} / ${D0.rounds}판</span><span>${D0.log.length?`한 것 ${D0.log.length}판`:''}</span></div>
        <div class="dce-roll${D0.spin?' spin':''}">${dcePips(r?r.a:1)}${dcePips(r?r.b:1)}</div>
        ${r&&!D0.spin?`<p class="dce-big">${esc(e.n)} <b>${dceAmt(e,r.b,D0.lv)}${e.u==='sec'?'초':'회'}</b></p><p class="small muted" style="text-align:center;margin:0 0 8px">${esc((e.cue||[])[0]||'')}</p>
          <div class="row" style="justify-content:center"><button class="btn primary" data-dce="done">✓ 했어요</button>${D0.re?'':`<button class="btn" data-dce="re">다시 굴리기</button>`}<button class="btn" data-dce="skip">건너뛰기</button></div>`
        :`<div class="row" style="justify-content:center"><button class="btn primary" data-dce="roll"${D0.spin?' disabled':''}>🎲 굴리기</button></div>`}
        <div class="row" style="justify-content:flex-end;margin-top:6px"><button class="btn sm" data-dce="end">여기까지 할래요</button></div>`; } }
  return `<div class="card dce-card"><h2>🎲 주사위 운동 ${tip('맨몸 동작 6개에 주사위 눈 1~6을 붙여요. 주사위 두 개를 굴려 첫째 눈은 동작, 둘째 눈 × 난이도(쉬움 3·보통 4·힘듦 5회, 버티기는 5·8·10초)는 횟수예요. 판마다 한 번 다시 굴릴 수 있어요. 동작은 날마다 바뀌고, 아픈 곳·조용히 모드에서 피할 동작은 빠져요. 끝나면 기록에 넣을 수 있어요.')}</h2>${body}</div>`; }
function dceRedraw(){ const c=$('.dce-card'); if(c){ const n=document.createElement('div'); n.innerHTML=dceCardHtml(); c.replaceWith(n.firstElementChild); } }
function dceRoll(){ if(!DCE||DCE.spin) return; DCE.spin=true; let k=0; dceRedraw(); const tm=setInterval(() => { k++; DCE.cur={a:1+Math.floor(Math.random()*6), b:1+Math.floor(Math.random()*6)}; const el=$('.dce-roll'); if(el) el.innerHTML=dcePips(DCE.cur.a)+dcePips(DCE.cur.b);
    if(k>=8){ clearInterval(tm); DCE.spin=false; try{ navigator.vibrate&&navigator.vibrate(40); }catch(e){} dceRedraw(); } }, 70); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-dce],[data-dcelv],[data-dcern]'); if(!b||!b.closest('.dce-card')) return; const G0=LS.get('dice',{lv:'mid',rounds:8,hist:[],days:{}});
  if(b.dataset.dcelv){ G0.lv=b.dataset.dcelv; LS.set('dice',G0); return dceRedraw(); }
  if(b.dataset.dcern){ G0.rounds=+b.dataset.dcern; LS.set('dice',G0); return dceRedraw(); }
  const a=b.dataset.dce, M=dceMoves(G0.shuf&&G0.shuf.d===today()?G0.shuf.n:'');
  if(a==='shuf'){ G0.shuf={d:today(), n:((G0.shuf&&G0.shuf.d===today()?G0.shuf.n:0)||0)+1}; LS.set('dice',G0); return dceRedraw(); }
  if(a==='go'){ if(M.length<6) return toast('고를 수 있는 맨몸 동작이 모자라요'); DCE={i:0, rounds:G0.rounds||8, lv:G0.lv||'mid', log:[], cur:null, re:false, spin:false, t0:Date.now(), M}; return dceRoll(); }
  if(!DCE) return;
  if(a==='roll') return dceRoll();
  if(a==='re'){ DCE.re=true; return dceRoll(); }
  if(a==='done'||a==='skip'){ if(a==='done'&&DCE.cur){ const e=DCE.M[DCE.cur.a-1]; DCE.log.push({k:e.k, a:dceAmt(e,DCE.cur.b,DCE.lv)}); } DCE.i++; DCE.cur=null; DCE.re=false; if(DCE.i<DCE.rounds) return dceRoll(); return dceRedraw(); }
  if(a==='end'){ if(!DCE.log.length){ DCE=null; return dceRedraw(); } DCE.rounds=DCE.i; return dceRedraw(); }
  if(a==='quit'){ DCE=null; return dceRedraw(); }
  if(a==='save'){ const now=Date.now(), sec=Math.max(60,(now-DCE.t0)/1000), min=Math.max(1,Math.round(sec/60)), by={};
    DCE.log.forEach(x => (by[x.k]=by[x.k]||[]).push({kg:'', reps:String(x.a), done:true}));
    const met=DCE.log.reduce((t,x) => t+(EXK[x.k].met||4),0)/Math.max(1,DCE.log.length);
    S.logs.push({id:uid(), date:today(), type:'ivl', name:'주사위 운동', sub:`${DCE.rounds}판 · ${DCE_LV[DCE.lv][0]}`, start:now-sec*1000, end:now, dur:min, vol:0, kcal:Math.round(met*bw()*min/60), items:Object.entries(by).map(([k,sets]) => ({k, sets}))});
    saveLogs(); try{ syncLink(); }catch(e){}
    const tk=today(), first=!(G0.days||{})[tk]; G0.days=G0.days||{}; G0.days[tk]=1; const ks=Object.keys(G0.days).sort(); while(ks.length>120) delete G0.days[ks.shift()];
    G0.hist=[{d:tk, n:DCE.rounds, min, lv:DCE.lv}, ...(G0.hist||[])].slice(0,30); LS.set('dice',G0); DCE=null;
    let pts=0; if(first){ try{ wkgPoints(3); pts=3; }catch(e){} } toast(`주사위 운동 ${min}분을 기록했어요${pts?' · 누크 포인트 +3':''}`); return render(); } });
window.__dce={moves:dceMoves, amt:dceAmt, get:() => DCE, html:dceCardHtml};
function vidCardHtml(){ const L=vidL(), f=VID_FORM, C=Object.fromEntries(VID_C.map(c => [c[0],c])), cats=[...new Set(L.map(x => x.c))], shown=L.filter(x => !VID_F||x.c===VID_F).sort((a,b) => (b.star||0)-(a.star||0)||(b.n||0)-(a.n||0));
  const wkN=S.logs.filter(l => l.vid&&l.date>=weekStart(today())).length;
  const head=`<div class="spread"><h2>따라 하는 운동 영상 ${tip('유튜브 같은 곳에서 즐겨 따라 하는 홈트 영상 주소를 모아 두는 곳이에요. 영상을 다 따라 하면 [했어요]를 눌러 운동 기록에 넣어요. 갈래에 맞춰 열량을 어림하고, 주간 권장 운동량·리그에도 들어가요. 뭘 할지 모를 때 [골라 줘]는 오래 안 한 영상과 별점 높은 영상을 먼저 골라요.')}</h2>${f?'':'<button class="btn sm" data-vid="new">+ 영상</button>'}</div>`;
  const form=f?`<div class="vid-f"><input type="url" id="vidU" placeholder="영상 주소 (https://…)" value="${esc(f.u||'')}" inputmode="url"><input type="text" id="vidT" maxlength="40" placeholder="이름 (예: 20분 전신 타바타)" value="${esc(f.t||'')}">
    <div class="vid-f2"><select id="vidC">${VID_C.map(([k,ic,n]) => `<option value="${k}"${k===(f.c||'all')?' selected':''}>${ic} ${n}</option>`).join('')}</select><label class="small">분 <input type="number" id="vidM" min="1" max="180" value="${f.min||20}"></label></div>
    <div class="row" style="gap:6px;justify-content:flex-end"><button class="btn sm" data-vid="cancel">취소</button><button class="btn sm primary" data-vid="save">${f.id?'고치기':'넣기'}</button></div></div>`:'';
  if(!L.length) return `<div class="card vid-card">${head}${form}${f?'':'<p class="small muted" style="margin:0">즐겨 따라 하는 홈트 영상 주소를 모아 두면, 다 하고 한 번 눌러 기록해요.</p>'}</div>`;
  const pk=VID_PICK&&L.find(x => x.id===VID_PICK);
  const row=x => { const c=C[x.c]||VID_C[0]; return `<div class="vid-r${pk&&pk.id===x.id?' pk':''}"><div class="vid-ic">${c[1]}</div><div class="vid-t"><a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.t||'영상')} ↗</a><small>${c[2]} · ${x.min}분${x.n?` · ${x.n}번 함`:''}${x.last?` · 마지막 ${x.last.slice(5).replace('-','/')}`:''}</small>
      <span class="vid-st">${[1,2,3].map(n => `<button data-vidstar="${x.id}:${n}" class="${n<=(x.star||0)?'on':''}" aria-label="별 ${n}">★</button>`).join('')}</span></div>
      <div class="vid-b"><button class="btn sm primary" data-vid="done" data-id="${x.id}">✓ 했어요</button><span><button class="btn sm ghost" data-vid="edit" data-id="${x.id}">고치기</button><button class="btn sm ghost" data-vid="del" data-id="${x.id}" aria-label="지우기">✕</button></span></div></div>`; };
  return `<div class="card vid-card">${head}${form}
    <div class="vid-top"><button class="btn sm" data-vid="pick">🎲 골라 줘</button><span class="small muted">${L.length}개 · 이번 주 ${wkN}번 따라 함</span></div>
    ${cats.length>1?`<div class="vid-cats"><button class="chip${VID_F?'':' on'}" data-vidf="">전체</button>${cats.map(c => `<button class="chip${VID_F===c?' on':''}" data-vidf="${c}">${(C[c]||VID_C[0])[1]} ${(C[c]||VID_C[0])[2]}</button>`).join('')}</div>`:''}
    ${pk?`<div class="small vid-pkm">오늘은 <b>${esc(pk.t||'이 영상')}</b> 어때요?</div>${row(pk)}`:''}${shown.filter(x => !pk||x.id!==pk.id).slice(0,10).map(row).join('')}</div>`; }
/* ---------- 자세 영상 보관함: 동작별로 내 자세를 짧게 찍어(최대 30초) 기기에 모아 두고, 느리게·나란히 비교해 봐요. IndexedDB 'gym-clips' {id,k,d,blob,dur,kg,reps}, 메타 gym.fcl {n} · 40개까지 ---------- */
const FCL={db:null, meta:null};
function fclDb(){ if(FCL.db) return Promise.resolve(FCL.db); return new Promise((ok, no) => { const r=indexedDB.open('gym-clips', 1); r.onupgradeneeded=() => r.result.createObjectStore('c', {keyPath:'id'}); r.onsuccess=() => { FCL.db=r.result; ok(r.result); }; r.onerror=() => no(r.error); }); }
async function fclAll(){ const db=await fclDb(); return new Promise((ok, no) => { const q=db.transaction('c').objectStore('c').getAll(); q.onsuccess=() => ok(q.result.sort((a,b) => a.id<b.id?-1:1)); q.onerror=() => no(q.error); }); }
async function fclPut(o){ const db=await fclDb(); return new Promise((ok, no) => { const t=db.transaction('c','readwrite'); t.objectStore('c').put(o); t.oncomplete=ok; t.onerror=() => no(t.error); }); }
async function fclDel(id){ const db=await fclDb(); return new Promise((ok, no) => { const t=db.transaction('c','readwrite'); t.objectStore('c').delete(id); t.oncomplete=ok; t.onerror=() => no(t.error); }); }
async function fclSave(k, blob, dur){ const kg=(() => { const L=lastSets(k); return L&&L.length?L[L.length-1]:null; })(); const id=today()+'-'+Date.now().toString(36);
  await fclPut({id, k, d:today(), blob, dur:Math.round(dur||0), kg:kg&&kg.kg?+kg.kg:0, reps:kg?+kg.reps||0:0});
  let L=await fclAll(); while(L.length>40){ await fclDel(L[0].id); L.shift(); } const m=LS.get('fcl',{}); m.n=(+m.n||0)+1; LS.set('fcl',m); fclLoad(); toast(`${EXK[k]?EXK[k].n:''} 자세 영상을 저장했어요`); }
function fclCardHtml(){ return `<div class="card fcl-card"><div class="spread"><h2>🎬 자세 영상 보관함 ${tip('동작마다 내 자세를 10~30초 찍어 모아 두면, 몇 주 뒤 같은 동작 영상과 나란히 놓고 느리게 비교할 수 있어요. 폰을 옆(또는 앞)에 세워 두고 찍어요. 영상은 이 기기에만 저장되고(40개까지), 어디에도 올라가지 않아요.')}</h2></div>
    <div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn sm primary" data-fcl="rec">● 찍기</button><button class="btn sm" data-fcl="file">📁 영상 넣기</button><input type="file" id="fclIn" accept="video/*" hidden></div>
    <div id="fclList" class="fcl-list"><p class="small muted" style="margin:8px 0 0">불러오는 중이에요</p></div></div>`; }
const fclUrls=[]; function fclUrl(b){ const u=URL.createObjectURL(b); fclUrls.push(u); return u; }
async function fclLoad(){ const box=document.getElementById('fclList'); if(!box) return; let L=[]; try{ L=await fclAll(); }catch(e){ box.innerHTML='<p class="small muted">이 브라우저에서는 영상을 저장할 수 없어요.</p>'; return; }
  FCL.list=L; if(!L.length){ box.innerHTML='<p class="small muted" style="margin:8px 0 0">스쿼트·데드리프트처럼 자세가 중요한 동작부터 찍어 보세요. 같은 동작을 두 번 넘게 찍으면 처음과 지금을 나란히 비교해요.</p>'; return; }
  const by={}; L.forEach(x => (by[x.k]=by[x.k]||[]).push(x));
  box.innerHTML=Object.entries(by).sort((a,b) => b[1][b[1].length-1].id.localeCompare(a[1][a[1].length-1].id)).map(([k,xs]) => `<div class="fcl-g"><div class="fcl-h"><b>${esc(EXK[k]?EXK[k].n:k)}</b><small>${xs.length}개</small>${xs.length>1?`<button class="btn sm ghost" data-fclcmp="${k}">처음과 지금 나란히</button>`:''}</div>
    <div class="fcl-row">${xs.slice().reverse().map(x => `<button class="fcl-th" data-fclv="${x.id}"><span>▶</span><small>${x.d.slice(5).replace('-','/')}${x.kg?` · ${x.kg}kg`:''}${x.dur?` · ${x.dur}초`:''}</small></button>`).join('')}</div></div>`).join('')
    +`<p class="small muted" style="margin:6px 0 0">${L.length}/40개 · 이 기기에만 있어요</p>`; }
const FCL_SPD=[1,.5,.25];
function fclView(id){ const x=(FCL.list||[]).find(y => y.id===id); if(!x) return;
  openSheet(`<h2>${esc(EXK[x.k]?EXK[x.k].n:'')} · ${fmtDay(x.d)}</h2><p class="sub">${x.kg?`${x.kg}kg × ${x.reps}회 무렵 · `:''}화면을 누르면 멈춰요</p><video class="fcl-v" id="fclV" src="${fclUrl(x.blob)}" playsinline muted loop autoplay></video>
    <div class="row fcl-sp">${FCL_SPD.map(v => `<button class="chip ${v===1?'on':''}" data-fclsp="${v}">×${v}</button>`).join('')}<button class="chip" data-fclst="-1">◀ 한 장면</button><button class="chip" data-fclst="1">한 장면 ▶</button></div>
    <div class="foot"><button class="btn" id="fclDel">지우기</button><button class="btn primary" id="fclOk">닫기</button></div>`, sh => { const v=$('#fclV',sh);
    v.onclick=() => v.paused?v.play():v.pause(); $$('[data-fclsp]',sh).forEach(b => b.onclick=() => { v.playbackRate=+b.dataset.fclsp; $$('[data-fclsp]',sh).forEach(y => y.classList.toggle('on', y===b)); v.play(); });
    $$('[data-fclst]',sh).forEach(b => b.onclick=() => { v.pause(); try{ v.currentTime=Math.max(0, v.currentTime+(+b.dataset.fclst)/30); }catch(e){} });
    $('#fclOk',sh).onclick=closeSheet; $('#fclDel',sh).onclick=async e => { const b=e.target; if(b.dataset.sure!=='1'){ b.dataset.sure='1'; b.textContent='한 번 더 누르면 지워요'; return; } await fclDel(x.id); closeSheet(); toast('영상을 지웠어요'); fclLoad(); }; }); }
function fclCompare(k){ const xs=(FCL.list||[]).filter(y => y.k===k); if(xs.length<2) return; const a=xs[0], z=xs[xs.length-1];
  openSheet(`<h2>${esc(EXK[k]?EXK[k].n:'')} · 처음과 지금</h2><p class="sub">${fmtDay(a.d)} → ${fmtDay(z.d)}</p><div class="fcl-two"><figure><video id="fclA" src="${fclUrl(a.blob)}" playsinline muted loop></video><figcaption>처음 ${a.d.slice(5).replace('-','/')}${a.kg?` · ${a.kg}kg`:''}</figcaption></figure><figure><video id="fclZ" src="${fclUrl(z.blob)}" playsinline muted loop></video><figcaption>지금 ${z.d.slice(5).replace('-','/')}${z.kg?` · ${z.kg}kg`:''}</figcaption></figure></div>
    <div class="row fcl-sp"><button class="chip" id="fclBoth">▶ 같이 재생</button>${FCL_SPD.map(v => `<button class="chip ${v===1?'on':''}" data-fclsp="${v}">×${v}</button>`).join('')}</div><div class="foot"><button class="btn primary" id="fclOk">닫기</button></div>`, sh => {
    const A=$('#fclA',sh), Z=$('#fclZ',sh); $('#fclBoth',sh).onclick=e => { if(A.paused||Z.paused){ A.currentTime=0; Z.currentTime=0; A.play(); Z.play(); e.target.textContent='⏸ 멈추기'; } else { A.pause(); Z.pause(); e.target.textContent='▶ 같이 재생'; } };
    $$('[data-fclsp]',sh).forEach(b => b.onclick=() => { A.playbackRate=Z.playbackRate=+b.dataset.fclsp; $$('[data-fclsp]',sh).forEach(y => y.classList.toggle('on', y===b)); }); $('#fclOk',sh).onclick=closeSheet; }); }
let fclState=null;
async function fclRec(k){ if(fclState) return; if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder) return toast('이 브라우저는 영상을 찍을 수 없어요'); let cam='environment';
  const el=document.createElement('div'); el.className='ivl fclr'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','자세 영상 찍기'); document.body.appendChild(el); document.documentElement.classList.add('nr-hide');
  const st=fclState={el, k, stream:null, rec:null, ch:[], t0:0, iv:0, cd:0};
  const close=() => { clearInterval(st.iv); clearInterval(st.cd); try{ st.rec&&st.rec.state!=='inactive'&&(st.rec.onstop=null, st.rec.stop()); }catch(e){} st.stream&&st.stream.getTracks().forEach(t => t.stop()); el.remove(); document.documentElement.classList.remove('nr-hide'); fclState=null; };
  el.innerHTML=`<header class="ivl-top"><button class="icon-btn" data-fclq="x" aria-label="닫기">✕</button><b>${esc(EXK[k].n)} 자세 찍기</b><span class="ivl-tot" id="fclT">준비</span></header>
    <div class="fclr-main"><video id="fclLive" playsinline muted autoplay></video><b class="fclr-cd" id="fclCd"></b></div>
    <div class="ivl-foot"><button class="btn" data-fclq="flip">🔄 카메라 바꾸기</button><button class="btn primary" data-fclq="go" id="fclGo">● 3초 뒤 시작</button></div>`;
  const open=async () => { st.stream&&st.stream.getTracks().forEach(t => t.stop()); try{ st.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:cam}, width:{ideal:720}, height:{ideal:1280}}, audio:false}); }catch(e){ close(); toast('카메라를 켜지 못했어요. 주소창의 카메라 허용을 확인해 주세요'); return false; } const v=$('#fclLive',el); v.srcObject=st.stream; v.play().catch(()=>{}); return true; };
  if(!await open()) return;
  const stop=() => { if(st.rec&&st.rec.state==='recording') st.rec.stop(); };
  el.addEventListener('click', async e => { const b=e.target.closest('[data-fclq]'); if(!b) return; const a=b.dataset.fclq;
    if(a==='x') return close(); if(a==='flip'){ if(st.rec) return; cam=cam==='environment'?'user':'environment'; return open(); }
    if(a==='stop') return stop();
    if(a==='go'){ if(st.rec||st.cd) return; let n=3; const cdEl=$('#fclCd',el); cdEl.textContent=n; b.disabled=true; st.cd=setInterval(() => { n--; if(n>0){ cdEl.textContent=n; return; } clearInterval(st.cd); st.cd=0; cdEl.textContent='';
      const mt=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm','video/mp4'].find(t => MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t)); try{ st.rec=new MediaRecorder(st.stream, mt?{mimeType:mt, videoBitsPerSecond:1800000}:undefined); }catch(er){ close(); return toast('영상을 찍지 못했어요'); }
      st.rec.ondataavailable=ev => ev.data.size&&st.ch.push(ev.data); st.rec.onstop=async () => { const dur=(Date.now()-st.t0)/1000, blob=new Blob(st.ch, {type:st.rec.mimeType||'video/webm'}); close(); if(dur<2) return toast('2초보다 짧아 저장하지 않았어요'); try{ await fclSave(k, blob, dur); }catch(er){ toast('영상을 저장하지 못했어요. 저장 공간을 확인해 주세요'); } };
      st.rec.start(500); st.t0=Date.now(); b.disabled=false; b.dataset.fclq='stop'; b.textContent='■ 그만 찍기'; try{ navigator.vibrate&&navigator.vibrate(80); }catch(er){}
      st.iv=setInterval(() => { const s2=(Date.now()-st.t0)/1000; const t=$('#fclT',el); if(t) t.textContent=`● ${Math.floor(s2)}초 / 30초`; if(s2>=30) stop(); }, 250); }, 1000); } }); }
document.addEventListener('click', e => { const t=e.target, b=t.closest('[data-fcl]'), v=t.closest('[data-fclv]'), c=t.closest('[data-fclcmp]');
  if(b){ if(b.dataset.fcl==='rec') return pickMoveSheet(k => fclRec(k)); if(b.dataset.fcl==='file'){ const i=document.getElementById('fclIn'); i&&i.click(); } return; }
  if(v) return fclView(v.dataset.fclv); if(c) return fclCompare(c.dataset.fclcmp); });
document.addEventListener('change', e => { if(e.target.id!=='fclIn') return; const f=e.target.files&&e.target.files[0]; e.target.value=''; if(!f) return; if(f.size>60e6) return toast('60MB보다 큰 영상은 넣을 수 없어요');
  pickMoveSheet(async k => { const u=URL.createObjectURL(f), v=document.createElement('video'); v.preload='metadata'; v.src=u; const dur=await new Promise(ok => { v.onloadedmetadata=() => ok(isFinite(v.duration)?v.duration:0); v.onerror=() => ok(0); setTimeout(() => ok(0), 3000); }); URL.revokeObjectURL(u);
    try{ await fclSave(k, f, dur); }catch(er){ toast('영상을 저장하지 못했어요'); } }); });
new MutationObserver(() => { const b=document.getElementById('fclList'); if(b&&!b.dataset.on){ b.dataset.on='1'; fclLoad(); } }).observe(document.body, {childList:true, subtree:true});
window.__fcl={all:fclAll, save:fclSave, load:fclLoad, view:fclView, cmp:fclCompare, rec:fclRec};
function vidRedraw(){ const el=document.querySelector('.vid-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=vidCardHtml(); el.replaceWith(w.firstElementChild); }
document.addEventListener('click', ev => { const t=ev.target, st=t.closest('[data-vidstar]');
  if(st){ const [id,n]=st.dataset.vidstar.split(':'), L=vidL(), x=L.find(y => y.id===id); if(!x) return; x.star=x.star===+n?0:+n; LS.set('vids',L); return vidRedraw(); }
  const fb=t.closest('[data-vidf]'); if(fb){ VID_F=fb.dataset.vidf; VID_PICK=null; return vidRedraw(); }
  const b=t.closest('[data-vid]'); if(!b) return; const a=b.dataset.vid, id=b.dataset.id;
  if(a==='new'){ VID_FORM={c:'all',min:20}; return vidRedraw(); }
  if(a==='cancel'){ VID_FORM=null; return vidRedraw(); }
  if(a==='edit'){ const x=vidL().find(y => y.id===id); if(x){ VID_FORM={...x}; vidRedraw(); document.querySelector('.vid-card').scrollIntoView({block:'start',behavior:'smooth'}); } return; }
  if(a==='save'){ const u=$('#vidU').value.trim(), tt=$('#vidT').value.trim(), m=Math.round(+$('#vidM').value||0); if(!vidOk(u)) return toast('https://로 시작하는 주소를 넣어 주세요'); if(!(m>=1&&m<=180)) return toast('분을 1~180 사이로 적어 주세요');
    const L=vidL(), o={...(VID_FORM.id?L.find(y => y.id===VID_FORM.id)||{}:{}), id:VID_FORM.id||uid(), u, t:tt||'운동 영상', c:$('#vidC').value, min:m}, i=L.findIndex(y => y.id===o.id); if(i>=0) L[i]=o; else L.push(o); LS.set('vids', L.slice(-50)); VID_FORM=null; vidRedraw(); return toast(i>=0?'고쳤어요':'영상을 넣었어요'); }
  if(a==='pick'){ const x=vidPick(); VID_PICK=x?x.id:null; VID_F=''; return vidRedraw(); }
  if(a==='done'){ const L=vidL(), x=L.find(y => y.id===id); if(!x) return; const c=VID_C.find(y => y[0]===x.c)||VID_C[0], now=Date.now();
    S.logs.push({id:uid(), date:today(), type:'ivl', vid:x.id, name:x.t||'운동 영상', sub:`${c[2]} 영상 따라 하기`, start:now-x.min*60e3, end:now, dur:x.min, vol:0, kcal:Math.round(c[3]*bw()*x.min/60), items:[]}); saveLogs(); try{ syncLink(); }catch(e){}
    x.n=(x.n||0)+1; x.last=today(); LS.set('vids',L); VID_PICK=null; vidRedraw(); return toast(`${x.t} ${x.min}분을 기록했어요`); }
  if(a==='del'){ if(b.dataset.sure!=='1'){ b.dataset.sure='1'; b.textContent='지울까요?'; return; } LS.set('vids', vidL().filter(y => y.id!==id)); vidRedraw(); } });
window.__vid={list:vidL, pick:vidPick, html:vidCardHtml};
/* ---------- 우리 집 운동 공간: 가로·세로·천장(cm)과 바닥으로 내 키(settings.height)에 맞춰 동작마다 공간이 맞는지(누워서 길이·팔 뻗은 높이·바 길이·기구 자리), 안 맞는 동작은 이유·요령, 한 번에 계획에서 빼기(gym.pref −1, 내가 뺀 것만 gym.spc.set으로 되돌림). gym.spc {w,l,h,fl,set[]} · 기구 단계 2 이하 ---------- */
const SPC_FL=[['wood','마루'],['tile','타일·장판'],['carpet','카펫'],['mat','운동 매트']];
const SPC_R=[
  ['lie',['pushup','kneepush','plank','sideplank','deadbug','crunch','legraise','climber','superman','bridge','catcow','hipopen','hamstretch'],(o)=>o.l>=o.ht+20&&o.w>=80,o=>`누우면 길이 ${o.ht+20}cm·폭 80cm가 필요해요`,'몸을 대각선으로 놓으면 길이가 더 나와요.'],
  ['jump',['burpee','jack'],(o)=>o.h>=o.reach+25&&o.l>=150,o=>`팔 뻗고 뛰면 천장 ${o.reach+25}cm가 필요해요`,'점프 없이 한 발씩 옮기는 방식(스텝 버피·스텝 잭)으로 바꿔요.'],
  ['over',['dbpress','ohp'],(o)=>o.h>=o.reach+15,o=>`머리 위로 들면 천장 ${o.reach+15}cm가 필요해요`,'의자에 앉아서 하면 천장이 낮아도 돼요.'],
  ['bar',['squatbb','benchbb','deadlift','bbrow','bbcurl'],(o)=>o.w>=180&&o.l>=150,()=>'바벨 길이에 양옆 여유까지 폭 180cm가 필요해요','짧은 고정 바벨이나 덤벨로 바꿔요.'],
  ['bench',['dbbench'],(o)=>o.l>=200&&o.w>=140,()=>'벤치에 누워 팔을 벌리면 길이 200·폭 140cm가 필요해요','바닥에 누워 하는 플로어 프레스로 바꿔요.'],
  ['swing',['kbswing'],(o)=>o.l>=200&&o.w>=100&&o.h>=o.ht+10,()=>'앞뒤로 흔들 길이 200cm가 필요해요','고블릿 스쿼트·루마니안 데드리프트로 바꿔요.'],
  ['lunge',['lunge','bulgarian'],(o)=>o.l>=180,()=>'앞으로 디디면 길이 180cm가 필요해요','제자리 스플릿 스쿼트로 하면 덜 필요해요.'],
  ['mach',['tread','row','bike'],(o,k)=>k==='tread'?o.l>=250&&o.w>=90:k==='row'?o.l>=260&&o.w>=90:o.l>=120&&o.w>=70,(o,k)=>k==='tread'?'러닝머신 뒤 여유까지 길이 250·폭 90cm가 필요해요':k==='row'?'로잉머신은 길이 260·폭 90cm가 필요해요':'실내자전거는 120×70cm가 필요해요','기구는 벽에 붙이지 말고 뒤쪽을 비워 둬요.']];
function spcSt(){ const v=LS.get('spc',{}); v.set=Array.isArray(v.set)?v.set:[]; return v; }
function spcCheck(v){ v=v||spcSt(); const ht=+settings.height||170, o={w:+v.w||0,l:+v.l||0,h:+v.h||0,ht,reach:Math.round(ht*1.33)}; if(!(o.w>0&&o.l>0&&o.h>0)) return null;
  if(o.w>o.l){ const t=o.w; o.w=o.l; o.l=t; }
  const tier=settings.tier||0, ok=[], no=[];
  SPC_R.forEach(([g,ks,f,why,fix]) => ks.forEach(k => { const e=EXK[k]; if(!e||(e.t||0)>tier) return; (f(o,k)?ok:no).push({k,g,why:why(o,k),fix}); }));
  return {o,ok,no}; }
function spcCardHtml(){ if((settings.tier||0)>2) return ''; const v=spcSt(), R=spcCheck(v), P=LS.get('pref',{}), ht=+settings.height||0;
  const inp=(k,n,ph) => `<label><span>${n}</span><input type="number" inputmode="numeric" min="50" max="2000" data-spc="${k}" value="${v[k]||''}" placeholder="${ph}"></label>`;
  let body='';
  if(R){ const off=R.no.filter(x => P[x.k]===-1).length, all=R.ok.length+R.no.length;
    body=`<div class="spc-sum"><b>${R.ok.length}</b><span>/ ${all}개 동작이 이 공간에 맞아요</span></div>
      <div class="spc-bar"><em style="width:${all?R.ok.length/all*100:0}%"></em></div>
      <div class="small muted">팔 뻗은 높이 약 ${R.o.reach}cm(키 ${R.o.ht}cm 기준)${ht?'':' · 내 몸 정보에 키를 넣으면 더 정확해요'}</div>
      ${R.no.length?`<div class="spc-no">${R.no.map(x => `<div class="spc-it"><button class="link" data-move="${x.k}">${esc(EXK[x.k].n)}</button>${P[x.k]===-1?'<span class="tag">빼 둠</span>':''}<small>${esc(x.why)} · ${esc(x.fix)}</small></div>`).join('')}</div>
        <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap">${off<R.no.length?`<button class="btn sm" data-spcact="off">🚫 안 맞는 ${R.no.length-off}개 계획에서 빼기</button>`:''}${v.set.length?`<button class="btn sm ghost" data-spcact="undo">↺ 뺀 것 되돌리기 (${v.set.length})</button>`:''}</div>`
        :'<p class="small" style="margin:8px 0 0">지금 기구로 하는 동작이 모두 들어가요 👍</p>'}
      <p class="small muted" style="margin:8px 0 0">${({wood:'마루는 미끄러질 수 있어요. 매트를 깔고 덤벨은 내려놓을 때 고무판 위에.',tile:'타일·장판은 딱딱하고 소리가 울려요. 두꺼운 매트를 깔아요.',carpet:'카펫은 푹신해 손목엔 좋지만 한 발 동작에선 흔들릴 수 있어요.',mat:'매트 위라 누워서·무릎 대는 동작이 편해요. 점프는 미끄럼 없는 매트에서만.'})[v.fl||'wood']}</p>`; }
  else body='<p class="small muted" style="margin:6px 0 0">운동할 자리의 가로·세로와 천장 높이를 줄자로 재서 넣으면, 지금 기구로 하는 동작마다 공간이 맞는지 알려 줘요.</p>';
  return `<div class="card spc-card"><div class="spread"><h2>📏 우리 집 운동 공간 ${tip('운동할 바닥의 가로·세로와 천장 높이(cm)를 넣으면 내 키로 누웠을 때 길이, 팔을 머리 위로 뻗은 높이(키의 약 1.33배), 바벨 길이, 기구 자리를 따져 동작마다 맞는지 봐요. 대략적인 기준이라 실제로 한 번 천천히 해 보고 정해요. 안 맞는 동작은 한 번에 계획에서 뺄 수 있고, 되돌리기를 누르면 여기서 뺀 것만 다시 넣어요.')}</h2></div>
    <div class="spc-form">${inp('w','가로 cm','200')}${inp('l','세로 cm','300')}${inp('h','천장 cm','230')}</div>
    <div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap"><span class="small muted">바닥</span>${SPC_FL.map(([k,n]) => `<button class="chip ${(v.fl||'wood')===k?'on':''}" data-spcfl="${k}">${n}</button>`).join('')}</div>
    <div id="spcOut">${body}</div></div>`; }
function spcRedraw(){ const el=document.querySelector('.spc-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=spcCardHtml(); const n=w.firstElementChild; if(!n) return el.remove(); const o=n.querySelector('#spcOut'), c=el.querySelector('#spcOut'); if(o&&c) c.innerHTML=o.innerHTML; const fl=n.querySelector('.spc-form+.row'), cf=el.querySelector('.spc-form+.row'); if(fl&&cf) cf.innerHTML=fl.innerHTML; }
document.addEventListener('input', ev => { const t=ev.target; if(!t.dataset||!t.dataset.spc||!t.closest('.spc-card')) return; const v=spcSt(), x=+t.value; if(x>0) v[t.dataset.spc]=Math.min(2000,Math.round(x)); else delete v[t.dataset.spc]; LS.set('spc', v); spcRedraw(); });
document.addEventListener('click', ev => { const t=ev.target; if(!t.closest) return; let b;
  if((b=t.closest('.spc-card [data-move]'))){ if(!b.onclick) openMove(b.dataset.move); return; }
  if((b=t.closest('.spc-card [data-spcfl]'))){ const v=spcSt(); v.fl=b.dataset.spcfl; LS.set('spc', v); return spcRedraw(); }
  if((b=t.closest('.spc-card [data-spcact]'))){ const v=spcSt(), P=LS.get('pref',{});
    if(b.dataset.spcact==='off'){ const R=spcCheck(v); if(!R) return; let n=0; R.no.forEach(x => { if(P[x.k]===-1) return; if(P[x.k]===1) return; P[x.k]=-1; if(!v.set.includes(x.k)) v.set.push(x.k); n++; }); LS.set('pref',P); LS.set('spc',v); toast(n?`${n}개 동작을 계획에서 뺐어요`:'⭐ 자주 넣기로 고른 동작은 그대로 뒀어요'); }
    else { let n=0; v.set.forEach(k => { if(P[k]===-1){ delete P[k]; n++; } }); v.set=[]; LS.set('pref',P); LS.set('spc',v); toast(`${n}개 동작을 다시 넣었어요`); }
    return spcRedraw(); } });
window.__spc={check:spcCheck, st:spcSt, html:spcCardHtml};
/* ---------- 내가 만든 동작: 이름·부위(D.GROUPS)·운동 칸(p)·단위(reps/sec/min)·무게 적기·강도(met)·요령 한 줄·자동 계획 포함. gym.cmoves [{k:'c_…',n,g,p,u,w,met,tip,auto,hide}] 40. 지우지 않고 숨김(옛 기록이 그 동작을 가리켜서) ---------- */
const CMV_P=[['push','밀기(가슴)'],['pull','당기기(등)'],['shoulder','어깨'],['arm','팔'],['squat','앉기(하체)'],['hinge','접기(엉덩이·뒤쪽)'],['lunge','한발(하체)'],['core','코어'],['cardio','유산소'],['mob','스트레칭']];
const CMV_PG={push:'chest',pull:'back',shoulder:'shoulder',arm:'arm',squat:'legs',hinge:'glute',lunge:'legs',core:'core',cardio:'cardio',mob:'mobility'};
let CMV_ED=null;
function cmvList(){ return (LS.get('cmoves',[])||[]).filter(c => c && /^c_/.test(c.k||'')); }
function cmvCount(k){ let n=0; S.logs.forEach(l => (l.items||[]).forEach(it => { if(it.k===k && (it.sets||[]).some(x => x.done)) n++; })); return n; }
function cmvForm(c){ c=c||{}; const p=c.p||'push';
  return `<div class="cmv-form"><label class="cmv-w"><span>이름</span><input type="text" id="cmvN" maxlength="24" placeholder="예: 케이블 페이스 풀, 스텝 박스 점프" value="${esc(c.n||'')}"></label>
    <label><span>운동 칸</span><select id="cmvP" data-native>${CMV_P.map(([k,n]) => `<option value="${k}" ${k===p?'selected':''}>${n}</option>`).join('')}</select></label>
    <label><span>주 부위</span><select id="cmvG" data-native>${Object.entries(D.GROUPS).map(([k,n]) => `<option value="${k}" ${k===(c.g||CMV_PG[p])?'selected':''}>${n}</option>`).join('')}</select></label>
    <label><span>세는 방법</span><select id="cmvU" data-native>${[['reps','횟수'],['sec','초 버티기'],['min','분']].map(([k,n]) => `<option value="${k}" ${k===(c.u||'reps')?'selected':''}>${n}</option>`).join('')}</select></label>
    <label><span>강도</span><select id="cmvM" data-native>${[[3,'가벼움'],[5,'보통'],[8,'힘듦']].map(([m,n]) => `<option value="${m}" ${+m===(+c.met||5)?'selected':''}>${n}</option>`).join('')}</select></label>
    <label class="cmv-w"><span>요령 한 줄 (선택)</span><input type="text" id="cmvT" maxlength="60" placeholder="예: 팔꿈치를 높게, 줄을 얼굴 쪽으로" value="${esc(c.tip||'')}"></label>
    <label class="cmv-ck"><input type="checkbox" id="cmvW" ${c.w||(!c.k)?'checked':''}> 무게(kg)를 적어요</label>
    <label class="cmv-ck"><input type="checkbox" id="cmvA" ${c.auto?'checked':''}> 자동 계획에도 넣어요</label></div>
    <div class="row" style="gap:6px;margin-top:8px"><button class="btn sm primary" data-cmv="save">${c.k?'고친 것 저장':'동작 만들기'}</button><button class="btn sm ghost" data-cmv="cancel">취소</button></div>`; }
function cmvCardHtml(){ const L=cmvList(), vis=L.filter(c => !c.hide), hid=L.filter(c => c.hide);
  const ed=CMV_ED&&CMV_ED!=='new'?L.find(c => c.k===CMV_ED):null;
  return `<div class="card cmv-card"><div class="spread"><h2>✍️ 내가 만든 동작 ${tip('목록에 없는 동작(헬스장 특이 기구, 코치에게 배운 동작 등)을 직접 만들어요. 만든 동작은 운동 중 "동작 더하기", 루틴, 지난 기록 적기에서 고를 수 있고, 지난 무게·횟수를 보고 다음 무게도 추천해요. "자동 계획에도 넣어요"를 켜면 같은 운동 칸 동작 대신 들어갈 수 있어요. 기록이 남아 있을 수 있어 지우지 않고 숨겨요.')}</h2>${CMV_ED?'':`<button class="btn sm" data-cmv="new">${ico('plus')}만들기</button>`}</div>
    ${CMV_ED?cmvForm(ed):''}
    ${vis.length?`<div class="cmv-list">${vis.map(c => { const n=cmvCount(c.k); return `<div class="cmv-it"><button class="link" data-move="${c.k}">${esc(c.n)}</button><small>${esc((CMV_P.find(x => x[0]===c.p)||['',''])[1])} · ${c.u==='sec'?'초':c.u==='min'?'분':'횟수'}${c.w?' · 무게':''}${c.auto?' · 자동 계획':''}${n?` · ${n}번 함`:''}</small><span class="cmv-b"><button class="btn sm ghost" data-cmved="${c.k}">고치기</button><button class="btn sm ghost" data-cmvhide="${c.k}">숨기기</button></span></div>`; }).join('')}</div>`
      :CMV_ED?'':'<p class="small muted" style="margin:6px 0 0">목록에 없는 동작을 만들어 두면 기록·추천이 똑같이 돼요.</p>'}
    ${hid.length?`<details class="cmv-hid"><summary class="small">숨긴 동작 ${hid.length}</summary>${hid.map(c => `<div class="cmv-it"><span>${esc(c.n)}</span><button class="btn sm ghost" data-cmvshow="${c.k}">다시 보이기</button></div>`).join('')}</details>`:''}</div>`; }
function cmvApply(c){ const ex=cmvToEx(c), cur=EXK[c.k]; if(cur){ Object.keys(cur).forEach(k => delete cur[k]); Object.assign(cur, ex); } else { D.EX.push(ex); EXK[c.k]=ex; } }
function cmvRedraw(){ const el=document.querySelector('.cmv-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=cmvCardHtml(); const n=w.firstElementChild; n.querySelectorAll('[data-move]').forEach(b => b.onclick=() => openMove(b.dataset.move)); el.replaceWith(n); }
document.addEventListener('change', ev => { if(ev.target.id!=='cmvP') return; const g=document.getElementById('cmvG'); if(g) g.value=CMV_PG[ev.target.value]||g.value; });
document.addEventListener('click', ev => { const t=ev.target; if(!t.closest||!t.closest('.cmv-card')) return; let b;
  if((b=t.closest('[data-cmved]'))){ CMV_ED=b.dataset.cmved; cmvRedraw(); const i=document.getElementById('cmvN'); if(i) i.focus(); return; }
  if((b=t.closest('[data-cmvhide]'))||(b=t.closest('[data-cmvshow]'))){ const k=b.dataset.cmvhide||b.dataset.cmvshow, L=cmvList(), c=L.find(x => x.k===k); if(!c) return; c.hide=b.dataset.cmvhide?1:0; LS.set('cmoves',L); cmvApply(c); toast(c.hide?`${c.n} 숨겼어요`:`${c.n} 다시 보여요`); return cmvRedraw(); }
  if(!(b=t.closest('[data-cmv]'))) return; const a=b.dataset.cmv;
  if(a==='new'){ CMV_ED='new'; cmvRedraw(); const i=document.getElementById('cmvN'); if(i) i.focus(); return; }
  if(a==='cancel'){ CMV_ED=null; return cmvRedraw(); }
  if(a==='save'){ const n=($('#cmvN').value||'').trim(); if(!n) return toast('동작 이름을 적어 주세요'); const L=cmvList();
    if(D.EX.some(e => e.n===n && e.k!==CMV_ED)) return toast('같은 이름의 동작이 이미 있어요');
    const p=$('#cmvP').value, o={n:n.slice(0,24), p, g:$('#cmvG').value||CMV_PG[p], u:$('#cmvU').value, met:+$('#cmvM').value||5, tip:($('#cmvT').value||'').trim().slice(0,60), w:$('#cmvW').checked&&$('#cmvU').value==='reps'?1:0, auto:$('#cmvA').checked?1:0};
    let c=CMV_ED&&CMV_ED!=='new'?L.find(x => x.k===CMV_ED):null;
    if(c) Object.assign(c, o); else { if(L.length>=40) return toast('40개까지 만들 수 있어요. 안 쓰는 건 고쳐서 다시 써요'); c=Object.assign({k:'c_'+Date.now().toString(36)+Math.random().toString(36).slice(2,5), at:Date.now()}, o); L.push(c); }
    LS.set('cmoves', L); cmvApply(c); CMV_ED=null; toast(`${n} 저장했어요`); return cmvRedraw(); } });
window.__cmv={list:cmvList, apply:cmvApply, html:cmvCardHtml};
function diyCardHtml(){ const C=LS.get('diy',{have:[]}); if((settings.tier||0)>1 && !(C.have||[]).length) return ''; const have=new Set(C.have||[]), bag=+C.bag||8;
  const sel=DIY.filter(d => have.has(d[0])), moves=new Set(); sel.forEach(d => d[4].forEach(([k]) => { if(k && EXK[k] && EXK[k].t>(settings.tier||0)) moves.add(k); }));
  return `<div class="card diy-card"><h2>집에 있는 물건으로 ${tip('덤벨이 없어도 물병·배낭·세제 통·쌀 포대 같은 물건으로 무게를 더하거나, 의자·수건·벽·계단으로 동작을 바꿀 수 있어요. 가진 물건을 고르면 할 수 있는 동작을 모아 줘요. 손잡이가 단단한지, 의자가 미끄럽지 않은지 먼저 확인하세요.')}</h2>
    <div class="chips" style="margin:6px 0">${DIY.map(d => `<button class="chip ${have.has(d[0])?'on':''}" data-diy="${d[0]}">${d[1]} ${d[2]}</button>`).join('')}</div>
    ${have.has('bag')?`<div class="small" style="margin:4px 0 8px">배낭 무게 <input type="number" id="diyBag" min="1" max="30" step="0.5" value="${bag}" style="width:64px" aria-label="배낭 무게(kg)"> kg <span class="muted">(책 한 권 약 0.5~1kg, 2L 물병 2kg)</span></div>`:''}
    ${sel.length?sel.map(d => { const kg=d[0]==='bag'?bag:d[3]; return `<div class="diy-it"><b>${d[1]} ${d[2]}${kg?` <small class="muted">약 ${kg}kg</small>`:''}</b><div class="diy-mv">${d[4].map(([k,n]) => k&&EXK[k]?`<button class="diy-b" data-move="${k}">${esc(n)} ›</button>`:`<span class="diy-b t">${esc(n)}</span>`).join('')}</div></div>`; }).join('')
      +(moves.size?`<p class="small" style="margin:8px 0 0">덤벨·기구가 필요하던 동작 <b>${moves.size}개</b>를 물건으로 해 볼 수 있어요. 무게가 가벼우면 횟수를 늘리거나 천천히(내릴 때 3초) 해 보세요.</p>`:'')
      :'<p class="small muted" style="margin:4px 0 0">집에 있는 물건을 골라 보세요. 대신할 수 있는 동작을 보여 드려요.</p>'}</div>`; }
function diyRedraw(){ const el=document.querySelector('.diy-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=diyCardHtml(); const n=w.firstElementChild; if(!n){ el.remove(); return; } el.replaceWith(n); $$('[data-move]', n).forEach(b => b.onclick = () => openMove(b.dataset.move)); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-diy]'); if(!b) return; const C=LS.get('diy',{have:[]}), H=new Set(C.have||[]), k=b.dataset.diy; H.has(k)?H.delete(k):H.add(k); C.have=[...H]; LS.set('diy', C); diyRedraw(); });
document.addEventListener('change', ev => { if(ev.target && ev.target.id==='diyBag'){ const C=LS.get('diy',{have:[]}); C.bag=Math.min(30,Math.max(1,+ev.target.value||8)); LS.set('diy', C); setTimeout(diyRedraw); } });
window.__diy={list:DIY, html:diyCardHtml};
/* ---------- 홈짐 장비 계획: 장비 13가지를 없음/살 것/있음으로, 예산(만원) 안에서 목표에 맞춘 사는 순서·대략 가격대·새로 할 수 있는 동작, 가진 장비로 기구 단계 맞추기 ---------- */
const GBY_I=[['mat','🧘','요가 매트',1,4,['plank','crunch','catcow'],'바닥 운동·스트레칭 기본','all'],['rope','🪢','줄넘기',.5,2,[],'짧고 센 유산소','cardio'],['band','🎗️','저항 밴드 세트',1,3,[],'몸 풀기·어깨 재활·보조 턱걸이','all'],
  ['foam','🛞','폼롤러',1,3,[],'운동 뒤 뭉친 곳 풀기','all'],['pbar','🚪','문틀 철봉',2,5,['pullup','negpull','kneeraise'],'등·팔 당기기 운동의 시작','str'],['kb','🔔','케틀벨 (8~16kg)',3,8,['kbswing','goblet'],'하체·엉덩이·심폐를 한 번에','str'],
  ['adb','🏋️','조절식 덤벨',15,60,['dbbench','dbrow','dbpress','lateral','curl','rdl','bulgarian'],'상체·하체 무게 운동 대부분','str'],['bench','🛋️','접이식 벤치',8,25,['dbbench','bulgarian'],'누워 밀기·한 발 운동','str'],
  ['bbar','➖','바벨 + 원판',30,80,['bbrow','bbcurl','rdl'],'무거운 무게를 조금씩 올리기','str'],['rack','🧱','파워랙(스쿼트랙)',30,120,['squatbb','benchbb','ohp','deadlift'],'혼자서도 안전하게 무거운 스쿼트·벤치','str'],
  ['bike','🚲','실내 자전거',15,60,['bike'],'무릎 부담 적은 유산소','cardio'],['rower','🚣','로잉머신',30,150,['row'],'전신 유산소','cardio'],['tread','🏃','러닝머신',60,200,['tread'],'날씨 상관없이 걷기·달리기','cardio']];
const GBY_PRI={lose:{cardio:1.6,str:1,all:1.2},muscle:{cardio:.6,str:1.6,all:1},strength:{cardio:.5,str:1.8,all:.9},fit:{cardio:1.2,str:1.2,all:1.1},flex:{cardio:.7,str:.7,all:1.8}};
function gbySt(){ const g=LS.get('gby',{st:{},budget:0}); g.st=g.st||{}; return g; }
function gbyPlan(){ const g=gbySt(), W=GBY_PRI[settings.goal]||GBY_PRI.fit, I=Object.fromEntries(GBY_I.map(x => [x[0],x]));
  const want=GBY_I.filter(x => g.st[x[0]]==='want').map(x => { const mid=(x[3]+x[4])/2, need=(x[0]==='bench'&&g.st.adb!=='have'&&g.st.adb!=='want')||(x[0]==='rack'&&g.st.bbar!=='have'&&g.st.bbar!=='want')?.5:1;
    return {x, mid, v:W[x[7]]*need*(1+x[5].length*.15)/Math.sqrt(mid)}; }).sort((a,b) => b.v-a.v);
  let sum=0; want.forEach(w => { sum+=w.mid; w.cum=sum; w.fit=!g.budget||sum<=g.budget; });
  const lo=want.reduce((t,w) => t+w.x[3],0), hi=want.reduce((t,w) => t+w.x[4],0); return {want,lo,hi,g,I}; }
function gbyTier(g){ const h=k => g.st[k]==='have'; return h('rack')&&h('bbar')?2:h('adb')||h('bbar')?1:0; }
const gbyWon = v => v<1?`${Math.round(v*10)}천`:`${Math.round(v)}만`;
function gbyCardHtml(){ const P=gbyPlan(), g=P.g, n=Object.keys(g.st).length, t=gbyTier(g), cur=+settings.tier||0, newMoves=new Set();
  P.want.forEach(w => w.x[5].forEach(k => { if(EXK[k]&&!S.logs.some(l => (l.items||[]).some(it => it.k===k))) newMoves.add(k); }));
  const rows=GBY_I.map(x => { const v=g.st[x[0]]||''; return `<div class="gby-r${v?' '+v:''}"><span class="gby-i">${x[1]}</span><div class="grow"><b>${esc(x[2])}</b><small>${esc(x[6])} · ${gbyWon(x[3])}~${gbyWon(x[4])}원</small></div>
    <div class="gby-s">${[['','없음'],['want','살 것'],['have','있음']].map(([k,l]) => `<button data-gby="${x[0]}:${k}" class="${v===k?'on':''}">${l}</button>`).join('')}</div></div>`; }).join('');
  const plan=P.want.length?`<div class="gby-plan"><div class="spread"><b>사는 순서 추천</b><span class="small muted">합계 ${gbyWon(P.lo)}~${gbyWon(P.hi)}원</span></div>
      <ol>${P.want.map(w => `<li class="${w.fit?'':'over'}"><span>${w.x[1]} ${esc(w.x[2])}</span><small>누적 약 ${gbyWon(w.cum)}원${w.fit?'':' · 예산 넘음'}</small><a href="https://search.shopping.naver.com/search/all?query=${encodeURIComponent(w.x[2].replace(/\s*\(.*\)/,'')+' 홈트')}" target="_blank" rel="noopener">찾아보기</a></li>`).join('')}</ol>
      ${newMoves.size?`<p class="small" style="margin:6px 0 0">새로 할 수 있는 동작: ${[...newMoves].slice(0,8).map(k => `<button class="chip" data-move="${k}">${esc(EXK[k].n)}</button>`).join(' ')}</p>`:''}</div>`:'';
  const tierMsg=n&&(t>cur||(t<cur&&cur<3))?`<div class="gby-tier">가진 장비로 보면 기구 단계는 <b>${esc((D.TIERS[t]||{}).name||'')}</b>${t>cur?'까지 쓸 수 있어요':'가 맞아요'}. 지금은 ${esc((D.TIERS[cur]||{}).name||'')}이에요. <button class="btn sm" data-gbytier="${t}">${t>cur?'올리기':'맞추기'}</button></div>`:'';
  return `<div class="card gby-card"><div class="spread"><h2>홈짐 장비 계획 ${tip('가진 장비와 사고 싶은 장비를 표시하면 목표(설정의 운동 목표)와 예산에 맞춰 무엇부터 사면 좋을지 순서를 정해 줘요. 가격대는 새 제품 기준의 대략적인 값이라 실제와 다를 수 있어요. 덤벨 없이 벤치만, 바벨 없이 랙만 사면 쓸모가 적어서 뒤로 밀려요. "있음"으로 표시한 장비로 기구 단계를 맞출 수 있어요.')}</h2>
      <label class="small gby-b">예산 <input type="number" id="gbyBudget" inputmode="numeric" min="0" step="5" value="${g.budget||''}" placeholder="0"> 만원</label></div>
    ${tierMsg}${plan}<details class="gby-d"${n?'':' open'}><summary>장비 표시하기 ${n?`<span class="small muted">· 있음 ${Object.values(g.st).filter(v => v==='have').length} · 살 것 ${P.want.length}</span>`:''}</summary><div class="gby-list">${rows}</div></details></div>`; }
function gbyRedraw(){ const c=$('.gby-card'); if(!c) return; const op=c.querySelector('details')&&c.querySelector('details').open, n=document.createElement('div'); n.innerHTML=gbyCardHtml(); const el=n.firstElementChild; if(op&&el.querySelector('details')) el.querySelector('details').open=true;
  el.querySelectorAll('[data-move]').forEach(b => b.onclick=() => openMove(b.dataset.move)); c.replaceWith(el); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-gby],[data-gbytier]'); if(!b||!b.closest('.gby-card')) return; const g=gbySt();
  if(b.dataset.gbytier!=null){ settings.tier=+b.dataset.gbytier; saveSettings(); toast(`기구 단계를 ${(D.TIERS[settings.tier]||{}).name}로 맞췄어요`); return render(); }
  const [k,v]=b.dataset.gby.split(':'); if(v) g.st[k]=v; else delete g.st[k]; LS.set('gby',g); gbyRedraw(); });
document.addEventListener('change', ev => { if(ev.target.id!=='gbyBudget') return; const g=gbySt(); g.budget=Math.max(0,Math.min(5000,Math.round(+ev.target.value||0))); LS.set('gby',g); setTimeout(gbyRedraw); });
window.__gby={plan:gbyPlan, tier:gbyTier, html:gbyCardHtml};
function nextTierHtml(xf){
  const t=settings.tier; if(t>=D.TIERS.length-1) return '';
  const nx=D.TIERS[t+1], add=D.EX.filter(e => e.t===t+1); if(!add.length) return '';
  const now=D.EX.filter(e => e.t<=t), gs={};
  Object.keys(D.GROUPS).forEach(g => { const a=now.filter(e => e.g===g).length, b=add.filter(e => e.g===g).length; if(a||b) gs[g]={a,b}; });
  const weak=Object.entries(gs).filter(([g,o]) => o.a<=2 && o.b>0).map(([g]) => D.GROUPS[g]);
  const href=studioHref();
  return `<div class="card nt-card"><div class="spread"><b>기구를 더 들이면</b><span class="tag">${esc(nx.short)}</span></div>
    <p class="small" style="margin:6px 0 8px"><b>${esc(nx.name)}</b>${josa(nx.name,'으로','로').slice(nx.name.length)} 올리면(${esc(nx.has)}) 동작 <b>${add.length}개</b>가 새로 열려요.${weak.length?` 지금 동작이 적은 ${weak.join('·')} 쪽이 특히 늘어요.`:''}</p>
    <div class="nt-gs">${Object.entries(gs).filter(([g,o]) => o.b>0).map(([g,o]) => `<span class="nt-g"><span>${D.GROUPS[g]}</span><b>${o.a} → ${o.a+o.b}</b></span>`).join('')}</div>
    <div class="nt-mv">${add.slice(0,8).map(e => `<button class="chip" data-move="${e.k}"><span>${esc(e.n)}</span></button>`).join('')}${add.length>8?`<span class="small">외 ${add.length-8}개</span>`:''}</div>
    <div class="row" style="margin-top:10px;gap:8px;flex-wrap:wrap">${href?`<a class="btn sm ghost" href="${esc(href)}" target="_blank" rel="noopener">${ico('cube')}3D 방에 들여 보기</a>`:''}<button class="btn sm" id="ntSet">${ico('dumbbell')}기구 단계 바꾸기</button></div>
  </div>`;
}
function renderMoves(){
  const v=$('#v-moves'), q=S.moveQ.trim();
  const xf=exFirsts(), anyLog=Object.keys(xf).length>0;
  const list=D.EX.filter(e => (S.moveG==='all'||e.g===S.moveG) && (!S.moveMine||e.t<=settings.tier) && !e.hide && (!q||e.n.includes(q)) && (!S.moveNew||!xf[e.k]) && (!S.moveFav||prefOf(e.k)>0));
  v.innerHTML = `<div class="hello"><h1>동작 안내</h1><p>동작 ${D.EX.length}개를 기구 단계별로 모았어요. 누르면 3D 시범과 순서, 주의할 점, 내 최고 기록이 보여요.</p></div>
  ${exploreCardHtml(xf)}${backCardHtml()}${pqCardHtml()}${mmqCardHtml()}${plqCardHtml()}${mfqCardHtml()}${nextTierHtml(xf)}${gbyCardHtml()}${nxwCardHtml()}${diyCardHtml()}${spcCardHtml()}${cmvCardHtml()}${vidCardHtml()}${fclCardHtml()}${gtmCardHtml()}${gtqCardHtml()}
  <div class="card"><div class="toolbar"><input type="search" id="mq" placeholder="동작 이름 찾기" value="${esc(S.moveQ)}"><label class="chip ${S.moveMine?'on':''}" id="mine" data-tip="지금 운동방 기구(${esc(tierName())})로 할 수 있는 동작만 보여요."><span>내 기구로 되는 것만</span></label>${anyLog?`<label class="chip ${S.moveNew?'on':''}" id="mnew" data-tip="아직 한 번도 기록하지 않은 동작만 보여요."><span>안 해 본 것만</span></label>`:''}${Object.values(LS.get('pref',{})).some(x => x>0)?`<label class="chip ${S.moveFav?'on':''}" id="mfav" data-tip="자주 넣기로 고른 동작만 보여요."><span>⭐ 자주 넣기</span></label>`:''}</div>
    <div class="chips" style="margin-top:10px">${[['all','전체'],...Object.entries(D.GROUPS)].map(([k,n]) => `<button class="chip ${S.moveG===k?'on':''}" data-g="${k}">${n}</button>`).join('')}</div>
    <div class="moves">${list.map(e => { const b=bestE1(e.k); return `<button class="mv" data-move="${e.k}"><span class="mi">${ico(e.g==='cardio'?'flame':e.g==='mobility'?'moves':'dumbbell')}</span><span class="grow"><b>${esc(e.n)}</b><small>${D.GROUPS[e.g]} · ${D.TIERS[e.t].short}${b?` · 최고 ${Math.round(b)}kg`:''}</small></span>${prefOf(e.k)>0?'<span class="tag pf">⭐</span>':prefOf(e.k)<0?'<span class="tag">계획에서 뺌</span>':''}${anyLog&&!xf[e.k]&&e.t<=settings.tier?'<span class="tag new">처음</span>':''}${DEMO.has(e.k)?'<span class="tag acc">3D 시범</span>':''}${e.t>settings.tier?'<span class="tag">기구 필요</span>':''}</button>`; }).join('') || '<div class="empty"><b>맞는 동작이 없어요</b></div>'}</div></div>`;
  $('#mq',v).oninput = e => { S.moveQ=e.target.value; const pos=e.target.selectionStart; renderMoves(); const m=$('#mq'); m.focus(); m.setSelectionRange(pos,pos); };
  $('#mine',v).onclick = () => { S.moveMine=!S.moveMine; renderMoves(); };
  const mn=$('#mnew',v); mn && (mn.onclick = () => { S.moveNew=!S.moveNew; renderMoves(); });
  const mf=$('#mfav',v); mf && (mf.onclick = () => { S.moveFav=!S.moveFav; renderMoves(); });
  const xr=$('#exRe',v); xr && (xr.onclick = () => { LS.set('explore', Object.assign(LS.get('explore',{}), {d:today(), n:((LS.get('explore',{}).d===today()?LS.get('explore',{}).n:0)||0)+1})); renderMoves(); });
  { const b=$('#ntSet',v); if(b) b.onclick=openSetup; }
  $$('[data-g]',v).forEach(b => b.onclick = () => { S.moveG=b.dataset.g; renderMoves(); });
  $$('[data-move]',v).forEach(b => b.onclick = () => openMove(b.dataset.move));
}
/* ---------- 내 방 연결 (shared/nook-home.js, nook.home.v1) ---------- */
// 스튜디오에서 실제 방에 '운동방' 구역을 칠하고 기구를 놓으면, 여기서 그 구역 가구만 읽어 기능을 켜요.
const NH = window.NookHome || null;
const KIND_KO = {mirror:'거울', gbench:'벤치', grack:'파워랙', gdbpair:'덤벨', gdbset:'덤벨 세트', gdbrack:'덤벨 랙', gbarbell:'바벨', gplates:'원판', gkbell:'케틀벨', gtread:'러닝머신', gbike:'실내자전거', grower:'로잉머신', gmach:'헬스 머신', gsmith:'스미스머신', gpull:'철봉', gmat:'요가매트', gfloor:'고무 매트', gchair:'의자', gtab:'태블릿', tv:'TV', monitor:'모니터'};
const TIER_OF = {gmach:3, gsmith:3, grack:2, gtread:2, gbike:2, grower:2, gbench:1, gbarbell:1, gdbpair:1, gdbset:1, gdbrack:1, gplates:1};
const gymZone = () => NH ? NH.zone('gym') : null;
const zoneTier = () => { const ks=NH ? NH.kinds('gym') : []; return ks.length ? Math.max(0, ...ks.map(k => TIER_OF[k]||0)) : null; };
const hasMirror = () => !!(NH && NH.has('gym','mirror'));
const studioHref = () => NH ? NH.studioHref('gym', CFG.studio) : (CFG.studio||'');
const applyBake = () => { NH && NH.applyBake('gym'); };
function renderDeco(){
  const a=$('#decoBtn'); if(!a) return; const h=studioHref();
  a.hidden=!h; if(h) a.href=h;
}
function roomCard(){
  const z=gymZone(), zt=zoneTier(), deco=studioHref();
  const decoBtn = deco ? `<a class="btn sm" href="${esc(deco)}" target="_blank" rel="noopener" data-tip="스튜디오에서 방을 꾸미고 운동 구역에 기구를 놓아요. 놓은 기구와 거울이 이 앱에 바로 이어져요.">${ico('cube')}꾸미기</a>` : '';
  if(!z) return `<div class="card pc-set"><h2>내 운동방 ${tip('3D 스튜디오의 운동방 규모와 같은 단계예요. 기구를 더 들이면 여기서 바꾸면 운동이 그 기구에 맞게 바뀌어요.')}</h2>
      <p class="sub" style="margin-top:0">${esc(tierName())}: ${esc(D.TIERS[settings.tier].has)}</p>
      <p class="small muted" style="margin:0 0 12px">스튜디오에서 내 방 바닥에 '운동방' 구역을 칠하면, 놓은 기구로 동작이 맞춰지고 거울을 놓으면 자세 거울이 켜져요.</p>
      ${wkLine()}<div class="row"><button class="btn sm" id="setupBtn">${ico('dumbbell')}기구·목표 바꾸기</button>${wkBtn()}${decoBtn}</div></div>`;
  const all=NH.kinds('gym', true), here=NH.kinds('gym'), names=[...new Set(all)].filter(k => KIND_KO[k] && k!=='gfloor' && k!=='gtab');
  const off = zt!==null && zt!==settings.tier;
  return `<div class="card"><div class="spread"><h2>내 운동 구역 ${tip('누크 OS 스튜디오에서 칠한 구역이에요. 실제 방은 "있음"이거나 도착·설치한 가구만 기능을 켜고, 주문 전 계획은 흐리게 보여요.')}</h2><span class="tag">${esc(z.room.name||'내 방')}${z.room.kind==='virtual'?' · 드림룸':''}</span></div>
      <div class="kit">${names.map(k => `<span class="tag ${here.includes(k)?'acc':'plan'}">${esc(KIND_KO[k])}</span>`).join('') || '<span class="muted small">아직 놓은 기구가 없어요</span>'}</div>
      <p class="small" style="margin:10px 0 0">${hasMirror()?`${ico('check')} 거울이 있어 동작 시범에서 <b>자세 거울</b>을 쓸 수 있어요.`:'<span class="muted">벽 거울을 놓으면 동작 시범에서 자세 거울이 켜져요.</span>'}</p>
      ${off?`<p class="small" style="margin:6px 0 0">구역 기구로는 <b>${esc(D.TIERS[zt].name)}</b> 동작까지 할 수 있어요. 지금 설정은 ${esc(tierName())}이에요.</p>`:''}
      <div class="row" style="margin-top:12px">${off?`<button class="btn sm primary" id="zoneTierBtn" data-tier="${zt}">${ico('check')}구역 기구에 맞추기</button>`:''}<button class="btn sm" id="setupBtn">${ico('dumbbell')}기구·목표 바꾸기</button>${wkBtn()}${decoBtn}</div>${wkLine()}</div>`;
}
const wkUse = () => settings.tier>=1 || [...WK_DB, ...WK_KB].some(k => EXK[k] && tierOK(EXK[k]));
const wkBtn = () => wkUse() ? `<button class="btn sm" data-wkset data-tip="집에 있는 덤벨·케틀벨 무게만 추천해요">⚖️ 가진 무게</button>` : '';
const wkLine = () => { const t=wkUse() ? wkSummary() : ''; return t ? `<p class="small muted wk-line">⚖️ 가진 무게: ${esc(t)}</p>` : ''; };
function bindRoomCard(v){
  const b=$('#zoneTierBtn',v); if(b) b.onclick = () => { settings.tier=+b.dataset.tier; LS.set('settings', settings); toast(`기구를 '${tierName()}'으로 맞췄어요`); render(); };
}
/* 자세 거울: 앞 카메라를 거울처럼 시범 옆에 띄워요. 영상은 이 기기 밖으로 나가지 않아요. */
let mirrorStream=null;
function stopMirror(){ if(mirrorStream){ mirrorStream.getTracks().forEach(t => t.stop()); mirrorStream=null; } }
async function toggleMirror(s, btn){
  const host=$('#demoStage',s); let v=$('.mirror-cam',host);
  if(v){ stopMirror(); host.removeChild(v); btn.classList.remove('on'); return; }
  if(!navigator.mediaDevices?.getUserMedia) return toast('이 브라우저는 카메라를 쓸 수 없어요');
  try{
    mirrorStream = await navigator.mediaDevices.getUserMedia({video:{facingMode:'user', width:{ideal:640}}, audio:false});
    if(!host.isConnected){ stopMirror(); return; }
    v=document.createElement('video'); v.className='mirror-cam'; v.muted=true; v.playsInline=true; v.autoplay=true; v.srcObject=mirrorStream; host.appendChild(v);
    btn.classList.add('on'); coach && coach.setView('front'); $$('#dView button',s).forEach(b => b.classList.toggle('on', b.dataset.v==='front'));
  }catch(err){ stopMirror(); toast('카메라를 켜지 못했어요. 브라우저 주소창의 카메라 허용을 확인해 주세요.'); }
}
/* ---------- 3D 자세 시범 (coach/) ---------- */
// coach/moves.js에 자세표가 있는 동작이에요. 새 동작을 넣으면 여기에도 더해요.
const DEMO = new Set('squat goblet pushup kneepush lunge bridge plank crunch jack pullup kbswing dbbench benchbb dbrow dbpress lateral curl bbcurl rdl deadlift squatbb ohp sideplank deadbug legraise burpee climber negpull superman catcow hipopen hamstretch triext bbrow bulgarian kneeraise smithsq legext legcurl chestpress hipkick tread bike row'.split(' '));
/* ---------- 카메라로 따라 하기 (coach/follow.js) ---------- */
// 3D 시범이 있는 동작과 기구 동작(시범 준비 중)은 카메라로 횟수와 자세를 봐 줘요. 영상은 기기 밖으로 나가지 않아요.
// 카메라로 셀 수 있는 동작(coach/follow.js RULES와 같게 유지)
const CAM = new Set('squat goblet squatbb lunge bulgarian pushup kneepush dbbench benchbb dbrow pullup negpull dbpress ohp curl bbcurl triext lateral jack rdl deadlift kbswing bridge crunch smithsq chestpress bbrow legext legcurl kneeraise plank sideplank legraise deadbug burpee superman climber hipopen hamstretch'.split(' '));
let followMod=null;
async function followMove(k, i, opt={}){
  const e=EXK[k], r=rx(e); let j=-1, target=r.target, setLabel='한 세트 따라 하기';
  if(S.session && i!=null){ const it=S.session.items[i]; j=it.sets.findIndex(x => !x.done);
    if(j<0){ const l=it.sets[it.sets.length-1]; it.sets.push({kg:l?l.kg:'', reps:l?l.reps:r.target, done:false}); j=it.sets.length-1; saveSession(); }
    target=+it.sets[j].reps||r.target; setLabel=`${j+1}세트 / ${it.sets.length}세트${it.sets[j].kg?` · ${it.sets[j].kg}kg`:''}`; }
  if(e.u==='min'){ toast('시간으로 하는 유산소는 카메라 없이 타이머로 해요'); return; }
  try{ followMod = followMod || await import('./coach/follow.js'); }
  catch(err){ console.warn(err); toast('따라 하기 화면을 불러오지 못했어요. 인터넷 연결을 확인해 주세요'); return; }
  closeSheet();
  followMod.openFollow({k, name:e.n, target, setLabel, auto:!!opt.auto, saveLabel:(S.session && i!=null)?(opt.auto?'저장하고 다음':'세트 저장'):'기록에 넣기', onDone:res => saveFollow(k, i, j, res), onClose:opt.onClose});
}
const camWeek = () => { const ws=weekStart(today()); return S.cam.filter(c => c.date>=ws).reduce((a,c) => a+(c.pts||0), 0); };
async function saveFollow(k, i, j, res){
  const e=EXK[k], pts = e.u==='sec' ? Math.floor(res.good/5) : res.good;
  S.cam.push({date:today(), k, reps:res.reps, good:res.good, score:res.score, pts}); S.cam=S.cam.slice(-500); LS.set('cam', S.cam);
  if(S.session && i!=null && S.session.items[i]){
    const it=S.session.items[i], x=it.sets[j]; x.reps=res.reps; x.done=true; x.form=res.score; saveSession();
    restThen(i);
    renderToday(); toast(`${j+1}세트 ${res.reps}${e.u==='sec'?'초':'회'} 저장, 자세 ${res.score}점`);
  } else {
    const now=Date.now(), item={k, sets:[{kg:0, reps:res.reps, done:true, form:res.score}]}, st=sessionStats({start:now-60000, end:now, items:[item]});
    S.logs.push({id:uid(), date:today(), type:'cam', name:`${e.n} 따라 하기`, start:now-60000, end:now, dur:1, vol:st.vol, kcal:st.kcal, items:[item]}); saveLogs(); syncLink();
    render(); toast(`기록에 넣었어요. ${res.reps}${e.u==='sec'?'초':'회'}, 자세 ${res.score}점`);
  }
  if(settings.autoRank && await sbUser()) submitRank().catch(() => {});
  if(k===chlMove()) chlSubmit().then(ok => { if(ok){ toast('이번 주 도전 기록을 올렸어요'); chlLoad(); } }).catch(() => {});
}
const MUS_KO = {chest:'가슴', back:'등', shoulder:'어깨', biceps:'팔 앞(이두)', triceps:'팔 뒤(삼두)', core:'복근·코어', glute:'엉덩이', quad:'허벅지 앞', ham:'허벅지 뒤', calf:'종아리', forearm:'아래팔'};
let coach=null, coachMod=null, demoSeq=0;
function dropDemo(){ demoSeq++; stopMirror(); if(coach){ coach.dispose(); coach=null; } }
function demoHTML(k){
  if(!DEMO.has(k)) return '';
  const views=[['front','앞'],['angle','비스듬히'],['side','옆']];
  return `<div class="demo"><div class="demo-stage" id="demoStage"><div class="demo-load"><i class="spin"></i>3D 시범을 불러오는 중</div></div>
    <div class="demo-bar"><button class="icon-btn" id="dPlay" aria-label="멈추기" data-tip="동작을 멈추거나 다시 움직여요.">${ico('pause')}</button>
      <div class="seg" id="dView" role="group" aria-label="보는 방향">${views.map(([v,n]) => `<button data-v="${v}">${n}</button>`).join('')}</div>
      <button class="chip" id="dSpeed" data-tip="천천히(0.5배) 보거나 보통 속도로 봐요.">보통 속도</button>
      ${hasMirror()?`<button class="chip" id="dMirror" data-tip="앞 카메라를 거울처럼 띄워 시범과 내 자세를 나란히 봐요. 영상은 이 기기 밖으로 나가지 않아요.">${ico('mirror')}자세 거울</button>`:`<span class="chip off" data-tip="누크 OS 스튜디오에서 운동 구역에 벽 거울을 놓으면 켜져요.">${ico('mirror')}자세 거울</span>`}
      <span class="demo-rep" id="dRep"></span></div>
    <div class="demo-mus" id="dMus"></div></div>`;
}
async function mountDemo(s, k){
  const host=$('#demoStage',s); if(!host) return;
  const seq=demoSeq;
  try{
    coachMod = coachMod || await import('./coach/coach.js');
    if(seq!==demoSeq) return;
    const steps=$$('.steps li',s);
    const c = await coachMod.createCoach(host, {onPhase:(ph, reps) => {
      steps.forEach((li,i) => li.classList.toggle('on', i===ph));
      const r=$('#dRep',s); if(r) r.textContent = reps ? `${reps}회 반복` : '';
    }});
    if(seq!==demoSeq){ c.dispose(); return; }
    coach=c; const ld=$('.demo-load',host); ld && ld.parentNode.removeChild(ld); c.play(k);
    const m=c.move, setV = v => { $$('#dView button',s).forEach(b => b.classList.toggle('on', b.dataset.v===v)); };
    setV(m.view||'angle');
    $$('#dView button',s).forEach(b => b.onclick = () => { c.setView(b.dataset.v); setV(b.dataset.v); });
    $('#dPlay',s).onclick = e => { const on=c.toggle(), b=e.currentTarget; b.innerHTML=ico(on?'pause':'play'); b.setAttribute('aria-label', on?'멈추기':'움직이기'); };
    let slow=false; $('#dSpeed',s).onclick = e => { slow=!slow; c.setSpeed(slow?.5:1); e.currentTarget.textContent=slow?'천천히 보기':'보통 속도'; e.currentTarget.classList.toggle('on', slow); };
    const mb=$('#dMirror',s); if(mb) mb.onclick = () => toggleMirror(s, mb);
    const [main=[], sub=[]] = m.mus||[];
    $('#dMus',s).innerHTML = `<span><i class="mk main"></i>주로 쓰는 곳 <b>${main.map(x => MUS_KO[x]).join(', ')}</b></span>${sub.length?`<span><i class="mk sub"></i>함께 쓰는 곳 <b>${sub.map(x => MUS_KO[x]).join(', ')}</b></span>`:''}`;
  }catch(err){
    console.warn('3D 시범', err);
    if(seq===demoSeq) host.innerHTML='<div class="demo-load">3D 시범을 열지 못했어요. 인터넷 연결을 확인하거나 아래 순서를 봐 주세요.</div>';
  }
}
function moveHistory(k){ const out=[]; S.logs.forEach(l => l.items.forEach(it => { if(it.k===k) out.push({date:l.date, sets:it.sets}); })); return out.slice(-6).reverse(); }
/* 동작별 성장: 날마다 한 값(무게 동작=추정 1회 최대, 맨몸=최고 횟수, 시간=최고 초) */
function moveGrowth(k){
  const e=EXK[k]; if(!e) return null; const pts=[];
  S.logs.forEach(l => { let v=0; (l.items||[]).forEach(it => { if(it.k!==k) return; it.sets.forEach(x => { if(x.done===false) return; const kg=+x.kg||0, r=+x.reps||0; if(!r) return;
    v=Math.max(v, e.w&&kg>0 ? e1rm(kg, r) : r); }); }); if(v>0) pts.push({d:l.date, v:Math.round(v*10)/10}); });
  pts.sort((a,b) => a.d<b.d?-1:a.d>b.d?1:0);
  const day={}; pts.forEach(p => { day[p.d]=Math.max(day[p.d]||0, p.v); }); const L=Object.entries(day).map(([d,v]) => ({d,v}));
  if(!L.length) return null;
  let mx=0; L.forEach(p => { p.pr = p.v>mx; if(p.pr) mx=p.v; });
  const hasKg = e.w && S.logs.some(l => (l.items||[]).some(it => it.k===k && it.sets.some(x => +x.kg>0)));
  const unit = hasKg ? 'kg' : (e.u==='sec'?'초':'회');
  const last=L[L.length-1], first=L[0], ago=addDays(today(), -28), old=[...L].reverse().find(p => p.d<=ago);
  const pct = (a,b) => b ? Math.round((a-b)/b*100) : null;
  return { L:L.slice(-12), all:L.length, unit, best:mx, last, first, up:pct(last.v, first.v), up4:old?pct(last.v, old.v):null, prs:L.filter(p => p.pr).length };
}
/* 동작별 목표: gym.goals {k:{v, unit, set, v0, done}}. 최근 8주 기록의 직선 추세로 언제쯤 닿을지 짐작 */
S.goals=LS.get('goals', {});
function goalEta(k, g){ const G=S.goals[k]; if(!G||!g) return null; if(g.best>=G.v) return {done:true};
  const from=addDays(today(), -56), pts=g.L.filter(p => p.d>=from); if(pts.length<3) return {few:true};
  const t0=parseYmd(pts[0].d), xs=pts.map(p => (parseYmd(p.d)-t0)/864e5), ys=pts.map(p => p.v), n=xs.length, mx=xs.reduce((a,b) => a+b,0)/n, my=ys.reduce((a,b) => a+b,0)/n;
  let sxy=0, sxx=0; xs.forEach((x,i) => { sxy+=(x-mx)*(ys[i]-my); sxx+=(x-mx)**2; }); const sl=sxx?sxy/sxx:0;
  if(sl<=0.005) return {flat:true}; const now=my+sl*((parseYmd(today())-t0)/864e5-mx), days=Math.ceil((G.v-Math.max(now, g.last.v))/sl);
  if(days>365) return {far:true, perWeek:sl*7}; return {days:Math.max(1, days), date:addDays(today(), Math.max(1, days)), perWeek:sl*7}; }
function goalCheck(k){ const G=S.goals[k], g=moveGrowth(k); if(!G||G.done||!g||g.best<G.v) return false; G.done=today(); LS.set('goals', S.goals); toast(`🎯 ${EXK[k].n} 목표 ${G.v}${G.unit} 달성!`); try{ gymBadges(); }catch(e){} return true; }
function goalHtml(k, g){ const G=S.goals[k];
  if(!G) return `<div class="gl-row"><span class="muted small">목표를 정하면 지금 속도로 언제쯤 닿을지 알려 줘요.</span><label class="mini"><input type="number" inputmode="decimal" id="glV" min="1" step="${g.unit==='kg'?2.5:1}" value="${g.unit==='kg'?Math.ceil(g.best*1.1/2.5)*2.5:Math.ceil(g.best*1.2)}" aria-label="목표"><em>${g.unit}</em></label><button class="btn sm" id="glSet">${ico('check')}목표 정하기</button></div>`;
  const base=Math.min(G.v0, g.best), pc=Math.max(0, Math.min(100, Math.round((g.best-base)/Math.max(.1, G.v-base)*100))), eta=goalEta(k, g);
  const d=eta&&eta.date?parseYmd(eta.date):null;
  const msg=G.done||eta&&eta.done?`${fmtDay(G.done||today())}에 목표를 이뤘어요! 새 목표를 정해 볼까요?`
    : !eta||eta.few?'최근 8주 기록이 3번 넘게 쌓이면 언제쯤 닿을지 알려 줘요.'
    : eta.flat?'최근 기록이 제자리예요. 지난번보다 한 번 더, 조금 더 무겁게 해 봐요.'
    : eta.far?`한 주에 약 ${eta.perWeek.toFixed(1)}${g.unit}씩 늘고 있어요. 1년 넘게 걸릴 것 같아 목표를 나눠 보면 좋아요.`
    : `지금 속도(주 +${eta.perWeek.toFixed(1)}${g.unit})면 약 <b>${eta.days>=14?Math.round(eta.days/7)+'주':eta.days+'일'} 뒤 · ${d.getMonth()+1}월 ${d.getDate()}일</b>쯤 닿아요.`;
  return `<div class="gl-box"><div class="spread"><b>🎯 목표 ${G.v}${G.unit}</b><span class="small muted">${g.best}${g.unit} / ${G.v}${G.unit}</span></div>
    <div class="gl-bar"><i style="width:${pc}%"></i></div><p class="small gl-msg">${msg}</p>
    <div class="row" style="gap:6px"><button class="btn sm ghost" id="glEdit">목표 바꾸기</button><button class="btn sm ghost" id="glDel">목표 지우기</button></div></div>`; }
function mountGoal(s, k){ const g=moveGrowth(k); if(!g) return; const box=$('.gr-goal', s); if(!box) return; const draw = () => { box.innerHTML=goalHtml(k, g);
    $('#glSet',box) && ($('#glSet',box).onclick = () => { const v=+$('#glV',box).value; if(!(v>g.best)){ toast(`지금 최고(${g.best}${g.unit})보다 큰 값을 넣어 주세요`); return; } S.goals[k]={v, unit:g.unit, set:today(), v0:g.best, done:null}; LS.set('goals', S.goals); toast('목표를 정했어요'); draw(); });
    $('#glEdit',box) && ($('#glEdit',box).onclick = () => { delete S.goals[k]; draw(); });
    $('#glDel',box) && ($('#glDel',box).onclick = () => { delete S.goals[k]; LS.set('goals', S.goals); toast('목표를 지웠어요'); draw(); }); };
  goalCheck(k); draw(); }
/* ---------- 정체기 살피기: 무게 동작의 날별 추정 1RM, 최근 3주가 그전 최고를 못 넘으면 제자리 ---------- */
function plateauScan(){ const t=today(), out=[];
  D.EX.filter(e => e.w).forEach(e => { const by={};
    S.logs.forEach(l => l.items.forEach(it => { if(it.k!==e.k) return; it.sets.forEach(s => { if(s.done===false) return; const kg=+s.kg||0, r=+s.reps||0; if(kg>0&&r>0) by[l.date]=Math.max(by[l.date]||0, e1rm(kg, r)); }); }));
    const L=Object.keys(by).sort().map(d => ({d, v:by[d]})); if(L.length<4) return;
    const last=L[L.length-1].d; if(addDays(last, 28)<t) return;
    const cut=addDays(last, -21), rec=L.filter(p => p.d>cut), old=L.filter(p => p.d<=cut); if(rec.length<3||!old.length) return;
    const ob=Math.max(...old.map(p => p.v)), rb=Math.max(...rec.map(p => p.v)), bp=L.reduce((m,p) => p.v>m.v?p:m, L[0]);
    const weeks=Math.max(3, Math.floor((parseYmd(last)-parseYmd(bp.d))/(7*864e5)));
    out.push({k:e.k, e, flat:rb<=ob*1.005, up:rb>ob*1.005, best:Math.round(bp.v), bd:bp.d, weeks, n:rec.length, rb});
  });
  // 돌파 확인: 제자리였던 동작이 다시 신기록을 내면 기록
  const F=LS.get('plat',{}); let br=LS.get('platBreak',0), ch=false;
  out.forEach(x => { if(x.flat && !F[x.k]){ F[x.k]=x.bd; ch=true; } else if(!x.flat && F[x.k] && x.bd>F[x.k]){ delete F[x.k]; br++; ch=true; toast(`${x.e.n} 정체기를 넘었어요! 🎉`); } });
  if(ch){ LS.set('plat', F); LS.set('platBreak', br); }
  return out; }
/* 맨몸 단계: 쉬운 동작 → 어려운 동작 사다리. 기준 횟수(초)를 2세트 넘기면 다음 단계 */
const PROG=[{n:'밀기', s:[['kneepush',15],['pushup',25]]}, {n:'당기기', s:[['superman',20],['negpull',6],['pullup',8]]},
  {n:'하체', s:[['squat',25],['lunge',15],['bulgarian',12]]}, {n:'코어', s:[['crunch',20],['deadbug',16],['legraise',15],['kneeraise',12]]}, {n:'버티기', s:[['plank',60],['sideplank',45]]}];
function progBest(k){ for(let i=S.logs.length-1;i>=0;i--){ const it=S.logs[i].items.find(x => x.k===k); if(it){ const r=it.sets.filter(x => x.done!==false && !(+x.kg>0)).map(x => +x.reps||0).sort((a,b) => b-a); if(r.length) return {top:r[0], second:r[1]||0, date:S.logs[i].date}; } } return null; }
function progState(c){ let cur=-1; c.s.forEach(([k],i) => { if(progBest(k) && EXK[k] && EXK[k].t<=settings.tier) cur=i; }); if(cur<0) return {cur:-1};
  const [k,th]=c.s[cur], b=progBest(k), ready=b.second>=th, next=c.s.slice(cur+1).find(([q]) => EXK[q] && EXK[q].t<=settings.tier);
  return {cur, k, th, b, ready, next:next&&next[0], pct:Math.min(1, b.second/th)}; }
function checkGrad(i){ const it=S.session&&S.session.items[i]; if(!it) return; const c=PROG.find(c => c.s.some(([k]) => k===it.k)); if(!c) return;
  const idx=c.s.findIndex(([k]) => k===it.k), th=c.s[idx][1], ok=it.sets.filter(x => x.done && +(x.reps||0)>=th).length; if(ok!==2) return;
  const next=c.s.slice(idx+1).find(([q]) => EXK[q] && EXK[q].t<=settings.tier); const G=LS.get('grad',{}); if(G[it.k]) return; G[it.k]=today(); LS.set('grad', G);
  toast(next?`${EXK[it.k].n} ${th}${EXK[it.k].u==='sec'?'초':'회'} 2세트 달성! 다음 단계 "${EXK[next[0]].n}"에 도전할 때예요`:`${EXK[it.k].n} 기준 달성! 이 사다리 끝까지 왔어요`, 4200); }
function progCardHtml(){ const L=PROG.map(c => ({c, st:progState(c)})).filter(x => x.st.cur>=0); if(!L.length) return '';
  return `<div class="card pg-card"><h2>맨몸 단계 ${tip('쉬운 동작에서 어려운 동작으로 올라가는 사다리예요. 지금 단계의 기준 횟수(초)를 한 번 운동에서 2세트 넘기면 다음 단계로 올라갈 때예요. 막대는 최근 두 번째로 좋은 세트 기준이에요.')}</h2>
    ${L.map(({c, st}) => `<div class="pg-row"><div class="pg-top"><b>${c.n}</b>${st.ready&&st.next?'<span class="tag ok">올라갈 때!</span>':''}</div>
      <div class="pg-steps">${c.s.map(([k],i) => { const ok=EXK[k] && EXK[k].t<=settings.tier; return `<button class="pg-s ${i<st.cur?'done':i===st.cur?'cur':''} ${ok?'':'lock'}" data-move="${k}" ${ok?'':'disabled'} title="${ok?'':'지금 기구 단계로는 못 해요'}">${esc(EXK[k]?EXK[k].n:k)}</button>`; }).join('<i>›</i>')}</div>
      <div class="pg-bar"><i style="width:${Math.round(st.pct*100)}%"></i></div>
      <small class="muted">${esc(EXK[st.k].n)} 기준 ${st.th}${EXK[st.k].u==='sec'?'초':'회'} × 2세트 · 최근 ${st.b.top}${st.b.second?`·${st.b.second}`:''}${EXK[st.k].u==='sec'?'초':'회'}${st.ready&&st.next?` · 이제 <b>${esc(josa(EXK[st.next].n,'을','를'))}</b> 해 봐요`:st.ready?' · 사다리 끝!':` · ${Math.max(0, st.th-st.b.second)} 남음`}</small></div>`).join('')}</div>`; }
function plateauCardHtml(){ const L=plateauScan(); if(!L.length) return '';
  const flat=L.filter(x => x.flat).sort((a,b) => b.weeks-a.weeks).slice(0,3), up=L.filter(x => x.up), dl=LS.get('deload',{});
  const alt=e => D.EX.filter(o => o.k!==e.k && o.p===e.p && o.t<=settings.tier).sort((x,y) => (y.w-x.w)||((y.g===e.g)-(x.g===e.g))).slice(0,2);
  const row=x => { const on=isDeload(x.k), ds=dl[x.k]?parseYmd(dl[x.k]):null, al=alt(x.e);
    return `<div class="pl-row"><div class="spread"><b>${esc(x.e.n)}</b><span class="pl-tag">${x.weeks}주째 제자리</span></div>
      <small class="muted">추정 최고 ${x.best}kg · ${fmtDay(x.bd)} · 최근 3주 ${x.n}번 모두 그 아래</small>
      <div class="row pl-act">${on?`<span class="chip on">가볍게 하는 주 · ${ds.getMonth()+1}/${ds.getDate()}까지</span><button class="btn sm ghost" data-dlx="${x.k}">그만하기</button>`
        :`<button class="btn sm" data-dl="${x.k}" data-tip="일주일 동안 추천 무게를 10% 낮춰요. 몸이 회복되면 다시 오르기 쉬워요.">가볍게 1주</button>`}
        ${al.map(o => `<button class="chip" data-move="${o.k}">${esc(o.n)}</button>`).join('')}</div></div>`; };
  return `<div class="card plat-card"><h2>정체기 살피기 ${tip('무게 동작마다 날별 추정 1회 최대 무게를 보고, 최근 3주(3번 이상) 동안 그전 최고를 못 넘으면 제자리로 봐요. 이럴 땐 일주일 가볍게 하거나, 비슷한 다른 동작으로 자극을 바꾸거나, 횟수 범위를 바꿔 보면 좋아요.')}</h2>
    ${flat.length?flat.map(row).join(''):`<p class="small" style="margin:0">제자리인 동작이 없어요. 👍</p>`}
    ${up.length?`<p class="small muted" style="margin:10px 0 0">꾸준히 오르는 중: ${up.slice(0,4).map(x => esc(x.e.n)).join(', ')}${up.length>4?` 외 ${up.length-4}개`:''}</p>`:''}</div>`; }
function goalsCardHtml(){ const ks=Object.keys(S.goals).filter(k => EXK[k]); if(!ks.length) return ''; ks.forEach(goalCheck);
  const rows=ks.map(k => { const G=S.goals[k], g=moveGrowth(k), best=g?g.best:0, base=Math.min(G.v0, best), pc=Math.max(0, Math.min(100, Math.round((best-base)/Math.max(.1, G.v-base)*100))), eta=goalEta(k, g);
    const sub=G.done||eta&&eta.done?'이뤘어요 🎉':eta&&eta.date?`약 ${parseYmd(eta.date).getMonth()+1}/${parseYmd(eta.date).getDate()}쯤`:eta&&eta.flat?'제자리 — 한 번 더!':'기록을 더 쌓아요';
    return `<button class="li gl-li" data-move="${k}"><div class="grow"><b>${esc(EXK[k].n)} ${G.v}${G.unit}</b><div class="gl-bar sm"><i style="width:${pc}%"></i></div><small>${best}${G.unit} · ${sub}</small></div></button>`; }).join('');
  return `<div class="card gl-card"><h2>내 목표 ${tip('동작 화면의 성장 그래프 아래에서 정한 목표예요. 최근 8주 기록의 추세로 언제쯤 닿을지 짐작해요.')}</h2><div class="list">${rows}</div></div>`; }
function growthHtml(k){
  const g=moveGrowth(k); if(!g) return '';
  const e=EXK[k], r=rx(e), L=g.L, W=300, H=96, P=10, mn=Math.min(...L.map(p => p.v)), mx=Math.max(...L.map(p => p.v)), span=(mx-mn)||Math.max(1, mx*.1);
  const x=i => L.length<2 ? W/2 : P+i*(W-2*P)/(L.length-1), y=v => H-P-(v-mn+span*.1)/(span*1.2)*(H-2*P);
  const line=L.map((p,i) => `${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  const area=L.length>1 ? `<polygon class="gr-a" points="${x(0).toFixed(1)},${H} ${line} ${x(L.length-1).toFixed(1)},${H}"/>` : '';
  const dots=L.map((p,i) => `<circle class="${p.pr?'pr':''}" cx="${x(i).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="${p.pr?4:2.6}"><title>${fmtDay(p.d)} ${p.v}${g.unit}</title></circle>`).join('');
  const sg=suggestKg(e), lastMax=(lastSets(k)||[]).reduce((m,x) => Math.max(m, +x.reps||0), 0);
  const next = g.unit==='kg' ? (sg ? `다음엔 <b>${sg}kg × ${r.target}회</b>로 해 봐요` : '')
    : g.unit==='초' ? `다음엔 <b>${Math.round(g.last.v+5)}초</b> 버티기에 도전해요` : (lastMax ? `다음엔 한 세트 <b>${lastMax+1}회</b>에 도전해요` : '');
  const chip=(v,label) => v==null ? '' : `<span class="gr-chip ${v>=0?'up':'down'}">${label} ${v>=0?'+':''}${v}%</span>`;
  return `<h3>성장 그래프 ${tip(g.unit==='kg'?'운동한 날마다 가장 좋은 세트로 계산한 추정 1회 최대 무게예요. 금색 점은 그때까지의 최고 기록이에요.':'운동한 날마다 한 세트에서 가장 많이 한 '+(g.unit==='초'?'시간':'횟수')+'예요. 금색 점은 그때까지의 최고 기록이에요.')}</h3>
    <div class="gr-card"><div class="gr-top"><b class="gr-now">${g.last.v}<em>${g.unit}</em></b><span class="muted small">${fmtDay(g.last.d)} · ${g.all}번 기록 · 최고 ${g.best}${g.unit} · 신기록 ${g.prs}번</span></div>
    <svg class="gr-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(e.n)} 성장 그래프">${area}<polyline class="gr-l" points="${line}"/>${dots}</svg>
    <div class="gr-row">${chip(g.up4,'4주 전보다')}${g.all>1?chip(g.up,'처음보다'):''}${next?`<span class="gr-next">${next}</span>`:''}</div><div class="gr-goal"></div></div>`;
}
/* 바벨 원판 계산 + 1RM 퍼센트 표 */
const BAR_MOVES = new Set('benchbb squatbb deadlift ohp rdl bbrow bbcurl smithsq'.split(' '));
const PLATES = [[25,'#E5484D',1],[20,'#3E63DD',.94],[15,'#F5C518',.86],[10,'#30A46C',.78],[5,'#F2F2F2',.62],[2.5,'#E5484D',.5],[1.25,'#9BA1A6',.42]];
function plOwn(){ const p=(LS.get('wkit',{})||{}).pl||[]; return p.length ? PLATES.filter(([w]) => p.some(x => Math.abs(x-w)<1e-6)) : PLATES; }
function platesFor(total, bar){ let side=(total-bar)/2; const out=[]; if(side<0) return null; for(const [w] of plOwn()){ while(side>=w-1e-6){ out.push(w); side-=w; } } return {out, rest:Math.round(side*2*100)/100}; }
/* 준비 세트(워밍업 세트): 본 세트 무게까지 가볍게 올라가는 사다리. 운동량에는 안 넣음 */
function wuBar(k){ return k==='smithsq' ? 0 : BAR_MOVES.has(k) ? 20 : null; }
function wuPlan(k, kg){ const e=EXK[k]; kg=+kg||0; if(!e || !e.w || kg<20) return []; const bar=wuBar(k), out=[];
  if(bar!=null){ const g=2.5, rd=v => Math.round(v/g)*g; if(kg<bar+15) return [];
    if(bar>0) out.push({kg:bar, reps:10, bar:true}); const steps=kg>=60?[[.5,5],[.7,3],[.85,1]]:[[.55,5],[.75,3]];
    for(const [p,r] of steps){ const w=rd(kg*p); if(w>(out.length?out[out.length-1].kg:0) && w<kg && w>=(bar>0?bar+5:5)) out.push({kg:w, reps:r}); } }
  else { const g=kg<10?1:2; const rd=v => Math.max(g, Math.round(v/g)*g); for(const [p,r] of [[.5,8],[.75,4]]){ let w=rd(kg*p); const L=wkList(k); if(L.length){ const lo=L.filter(x => x<kg-1e-6); if(!lo.length) continue; w=lo.reduce((b,x) => Math.abs(x-w)<Math.abs(b-w) ? x : b, lo[0]); } if(w<kg && w>(out.length?out[out.length-1].kg:0)) out.push({kg:w, reps:w/kg>.7?Math.min(r,4):r}); } }
  return out; }
function wuTop(it){ const x=it.sets.find(q => !q.done) || it.sets[0]; return +(x&&x.kg)||0; }
function wuPlates(k, kg){ const bar=wuBar(k); if(bar==null) return ''; const r=platesFor(kg, bar); if(!r) return ''; if(!r.out.length) return bar?'빈 바':'원판 없이';
  const cnt={}; r.out.forEach(w => cnt[w]=(cnt[w]||0)+1); return '한쪽 '+Object.entries(cnt).sort((a,b) => b[0]-a[0]).map(([w,n]) => n>1?`${w}×${n}`:w).join('+'); }
function wuHtml(it, i){ if(settings.warmSets===false || it.wuOff || it.sets.some(x => x.done)) return ''; const plan=wuPlan(it.k, wuTop(it)); if(!plan.length) return '';
  const done=it.wu||[], all=done.length>=plan.length;
  return `<div class="wu ${all?'all':''}"><div class="wu-h"><b>${all?'준비 세트 끝 ✓':'준비 세트'}</b>${tip('본 세트 무게까지 가볍게 몇 번 올라가며 관절과 근육을 깨워요. 다치지 않고 본 세트를 더 잘하게 돼요. 운동량에는 안 넣어요. 하나 할 때마다 눌러요.')}<button class="wu-x" data-wuoff="${i}" aria-label="준비 세트 숨기기">건너뛰기</button></div>
    <div class="wu-row">${plan.map((p,n) => `<button class="wu-c ${done.includes(n)?'on':''}" data-wu="${i}:${n}" aria-pressed="${done.includes(n)}"><b>${p.bar?'빈 바':p.kg+'kg'} × ${p.reps}</b><small>${p.bar?`${p.kg}kg`:wuPlates(it.k, p.kg)||`${Math.round(p.kg/wuTop(it)*100)}%`}</small></button>`).join('')}</div></div>`; }
function plateSvg(list){ const W=300, H=86, cy=43; let x=96; const bar=`<rect x="6" y="${cy-4}" width="${W-12}" height="8" rx="4" fill="#9AA0AC"/><rect x="84" y="${cy-9}" width="10" height="18" rx="2" fill="#6B7280"/>`;
  const ps=list.map(w => { const p=PLATES.find(q => q[0]===w), h=74*p[2], wd=w>=10?13:w>=2.5?9:7, r=`<rect x="${x}" y="${cy-h/2}" width="${wd}" height="${h}" rx="3" fill="${p[1]}" stroke="rgba(0,0,0,.25)"/>`; x+=wd+2; return r; }).join('');
  return `<svg class="pl-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="한쪽 원판 그림">${bar}${ps}</svg>`; }
function plateHtml(k){
  if(!BAR_MOVES.has(k)) return ''; const e=EXK[k], sg=suggestKg(e), best=bestE1(k);
  const pct=best?[[95,2],[90,3],[85,5],[80,7],[75,9],[70,11]].map(([p,r]) => `<div class="pc"><b>${Math.round(best*p/100/2.5)*2.5}kg</b><small>${p}% · 약 ${r}회</small></div>`).join(''):'';
  return `<h3>원판 계산 ${tip('목표 무게를 넣으면 바 한쪽에 끼울 원판을 알려 줘요. 원판 색은 흔히 쓰는 국제 규격 색이에요.')}</h3>
    <div class="pl-card" data-plk="${k}"><div class="row" style="gap:8px;align-items:center"><label class="mini"><input type="number" inputmode="decimal" step="2.5" min="0" id="plKg" value="${sg||60}" aria-label="목표 무게"><em>kg</em></label>
      <select id="plBar" aria-label="바 무게"><option value="20">바 20kg</option><option value="15">바 15kg</option><option value="10">바 10kg</option>${k==='smithsq'?'<option value="0" selected>스미스 0kg</option>':''}</select></div>
      <div id="plOut"></div>${pct?`<h4 class="pl-h">내 기록으로 본 무게 ${tip('추정 1회 최대 무게의 퍼센트예요. 몇 회 할 수 있는지는 대략이에요.')}</h4><div class="pl-pct">${pct}</div>`:''}</div>`;
}
function mountPlate(s){ const box=$('.pl-card',s); if(!box) return; const draw = () => { const t=+$('#plKg',s).value||0, bar=+$('#plBar',s).value, r=platesFor(t, bar), o=$('#plOut',s);
    if(!r){ o.innerHTML=`<p class="small muted">바 무게(${bar}kg)보다 가벼워요.</p>`; return; }
    const cnt={}; r.out.forEach(w => cnt[w]=(cnt[w]||0)+1);
    const wp=wuPlan(box.dataset.plk, t);
    o.innerHTML=`${plateSvg(r.out)}${wp.length?`<p class="pl-txt small"><span class="muted">준비 세트</span> ${wp.map(p => `${p.bar?'빈 바':p.kg+'kg'}×${p.reps}`).join(' → ')} → <b>${t}kg</b></p>`:''}<p class="pl-txt">한쪽에 <b>${r.out.length?Object.entries(cnt).sort((a,b) => b[0]-a[0]).map(([w,n]) => `${w}kg×${n}`).join(' + '):'원판 없이 바만'}</b>${r.rest?` <span class="muted small">(${r.rest}kg는 원판이 없어 빠져요)</span>`:''}</p>`; };
  $('#plKg',s).oninput=draw; $('#plBar',s).onchange=draw; draw(); }
/* 동작별 내 메모(gym.mnote {k:글}): 의자 높이·핀 칸·손잡이 너비처럼 기구 맞춤값을 적어 두고 세트 카드에서 보기 */
const mnote = k => (LS.get('mnote',{})[k]||'');
const MN_HINT = e => e.t>=3 ? '예: 의자 4칸, 등받이 2칸, 핀 7' : e.w ? '예: 그립 어깨너비+주먹 하나, 벤치 각도 30°' : '예: 발 간격 어깨너비, 무릎 아프면 범위 줄이기';
/* ---------- 흔한 실수 점검: 동작 화면에 흔한 실수 3가지와 고치는 법, "나도 그래요"를 누르면 운동 중 그 동작 카드에 "오늘 신경 쓸 점". gym.mfix {k:[i]} ---------- */
const MF_SQ=[['무릎이 안으로 모여요','무릎을 두 번째 발가락 방향으로 밀어 벌린다는 느낌으로 앉고 일어나요.'],['뒤꿈치가 들려요','체중을 발 가운데~뒤꿈치에 싣고, 발목이 뻣뻣하면 발 너비를 조금 넓혀요.'],['앉을수록 허리가 둥글게 말려요','숨을 들이마셔 배에 힘을 주고, 허리가 말리기 직전까지만 앉아요.']];
const MF_PU=[['엉덩이가 처지거나 솟아요','머리부터 발끝까지 한 줄로, 엉덩이와 배에 힘을 줘요.'],['팔꿈치가 옆으로 활짝 벌어져요','팔꿈치를 몸통 쪽으로 45° 정도 붙여 어깨를 지켜요.'],['반만 내려가요','가슴이 바닥에서 주먹 하나 높이까지 내려가요. 힘들면 무릎을 대도 좋아요.']];
const MF_LG=[['앞 무릎이 안쪽으로 쏠려요','앞 무릎을 두 번째 발가락 방향으로 유지해요.'],['상체가 앞으로 쏠려요','상체를 세우고 뒤 무릎을 바닥 쪽으로 똑바로 내려요.'],['보폭이 좁아 앞발 뒤꿈치가 들려요','보폭을 넓히고 앞발 뒤꿈치로 바닥을 밀며 일어나요.']];
const MF_DL=[['허리가 둥글게 말려요','바를 몸에 붙이고 겨드랑이를 조여 등을 평평하게 유지해요.'],['바가 몸에서 멀어져요','바가 정강이와 허벅지를 스치듯 지나가게 해요.'],['다 일어나서 허리를 뒤로 젖혀요','엉덩이를 앞으로 밀어 똑바로 서면 끝이에요. 더 젖히지 않아요.']];
const MF_BP=[['엉덩이가 벤치에서 떠요','엉덩이와 어깨를 붙인 채 발로 바닥을 밀어요.'],['팔꿈치가 90°로 벌어져요','팔꿈치를 몸통과 45~70°로 두면 어깨가 편해요.'],['가슴에서 튕겨 올려요','가슴에 살짝 닿으면 잠깐 멈췄다가 밀어 올려요.']];
const MF_OP=[['허리를 뒤로 크게 젖혀요','엉덩이와 배를 조여 갈비뼈를 내리고 밀어요.'],['무게가 얼굴 앞으로 돌아 나가요','바(덤벨)가 수직으로 올라가게 하고, 다 올라가면 머리를 팔 사이로 넣어요.'],['팔을 끝까지 안 펴요','머리 위에서 팔을 다 펴고 잠깐 멈춰요.']];
const MF_PL=[['반동을 써요','몸을 고정하고 천천히 올라가요. 안 되면 네거티브부터 해요.'],['반만 올라가고 반만 내려와요','팔을 다 편 데서 시작해 턱이 바 위로 오게 해요.'],['어깨가 귀 쪽으로 솟아요','먼저 어깨를 내리고 날개뼈를 아래로 당긴 뒤 올라가요.']];
const MF_RW=[['상체가 들리거나 비틀려요','몸통을 고정하고 팔만 움직여요.'],['팔로만 당겨요','팔꿈치를 엉덩이 쪽으로 당기며 날개뼈를 모아요.'],['허리가 말려요','가슴을 펴고 등을 평평하게 유지해요.']];
const MF_CU=[['몸을 흔들어 올려요','무게를 낮추고 몸은 가만히, 팔만 움직여요.'],['팔꿈치가 앞으로 나가요','팔꿈치를 옆구리에 붙여 고정해요.'],['내릴 때 툭 떨어뜨려요','2초 동안 천천히 내려요.']];
const MF={squat:MF_SQ,goblet:MF_SQ,squatbb:MF_SQ,smithsq:MF_SQ,pushup:MF_PU,kneepush:MF_PU,lunge:MF_LG,bulgarian:MF_LG,deadlift:MF_DL,rdl:MF_DL,benchbb:MF_BP,dbbench:MF_BP,chestpress:MF_BP,ohp:MF_OP,dbpress:MF_OP,pullup:MF_PL,negpull:MF_PL,dbrow:MF_RW,bbrow:MF_RW,curl:MF_CU,bbcurl:MF_CU,
  plank:[['엉덩이가 처져요','엉덩이를 조이고 배꼽을 등 쪽으로 당겨요.'],['엉덩이가 너무 높아요','어깨·엉덩이·발목이 한 줄이 되게 낮춰요.'],['숨을 참아요','짧게라도 계속 숨을 쉬어요.']],
  bridge:[['허리를 젖혀서 올려요','갈비뼈를 내리고 엉덩이를 조여서 올려요.'],['발이 멀어 허벅지 뒤에 쥐가 나요','발을 엉덩이 쪽으로 한 뼘 당겨요.'],['위에서 바로 내려와요','맨 위에서 1초 멈추고 엉덩이를 꽉 조여요.']],
  lateral:[['반동으로 던지듯 올려요','무게를 낮추고 천천히 올려요.'],['어깨가 으쓱 올라가요','어깨를 내리고 팔꿈치로 든다는 느낌으로 올려요.'],['너무 높이 올려요','어깨 높이까지면 충분해요.']],
  kbswing:[['스쿼트처럼 앉아요','무릎보다 엉덩이를 뒤로 접는 힌지로 해요.'],['팔로 들어 올려요','엉덩이를 앞으로 튕기는 힘으로 올라가게 하고 팔은 줄처럼 둬요.'],['위에서 허리를 젖혀요','엉덩이와 배를 조여 똑바로 서면 끝이에요.']],
  crunch:[['손으로 목을 당겨요','손은 귀 옆에 가볍게, 턱과 가슴 사이에 주먹 하나를 둬요.'],['반동으로 올라와요','배로 말아 올리고 천천히 내려요.'],['너무 높이 일어나요','날개뼈가 바닥에서 떨어질 만큼만 올라와요.']],
  legraise:[['허리가 바닥에서 떠요','허리를 바닥에 누르고, 힘들면 무릎을 굽혀요.'],['다리를 툭 떨어뜨려요','내릴 때 천천히, 바닥에 닿기 전에 멈춰요.'],['반동을 써요','다리를 흔들지 말고 배 힘으로 올려요.']],
  burpee:[['엎드릴 때 허리가 처져요','바닥에서는 플랭크 자세를 유지해요.'],['착지할 때 쿵 소리가 나요','무릎을 굽혀 부드럽게 착지해요.'],['서두르다 자세가 무너져요','속도보다 한 번 한 번 바른 자세가 먼저예요.']]};
const mfMine=k => (LS.get('mfix',{})[k]||[]);
function mfHtml(k){ const L=MF[k]; if(!L) return ''; const mine=mfMine(k);
  return `<h3>흔한 실수 ${tip('이 동작에서 많이 하는 실수예요. 나도 그런 것 같으면 "나도 그래요"를 눌러요. 운동할 때 그 동작 카드에 고치는 법이 떠요. 고쳐지면 다시 눌러 지워요.')}</h3>
    <div class="mf-list" id="mfList">${L.map((x,i) => { const on=mine.includes(i); return `<div class="mf-it ${on?'on':''}"><div class="grow"><b>${esc(x[0])}</b><small>${esc(x[1])}</small></div><button class="btn sm ${on?'primary':'ghost'}" data-mf="${k}:${i}" aria-pressed="${on}">${on?'신경 쓰는 중':'나도 그래요'}</button></div>`; }).join('')}</div>`; }
function mfChip(it){ const L=MF[it.k], mine=mfMine(it.k); if(!L||!mine.length||it.sets.every(x => x.done)) return ''; const i=mine[exSeed(today()+it.k)%mine.length], x=L[i]; if(!x) return '';
  return `<div class="mf-chip">🎯 <b>오늘 신경 쓸 점</b> ${esc(x[1])}</div>`; }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-mf]'); if(!b) return; const [k,i]=b.dataset.mf.split(':'), n=+i, A=LS.get('mfix',{}), l=A[k]||[];
  if(l.includes(n)){ A[k]=l.filter(x => x!==n); LS.set('mfixDone', (LS.get('mfixDone',0)||0)+1); toast('고쳤군요! 지웠어요'); } else { A[k]=l.concat(n); toast('운동할 때 이 동작 카드에 알려 드릴게요'); }
  if(!A[k].length) delete A[k]; LS.set('mfix', A); const box=document.getElementById('mfList'); if(box) box.outerHTML=mfHtml(k).replace(/^[\s\S]*?(<div class="mf-list")/,'$1'); });
window.__mf={html:mfHtml, chip:mfChip, MF};
function mnoteHtml(k){ const e=EXK[k], t=mnote(k);
  return `<div class="mn-box" id="mnBox"><div class="spread"><h3 style="margin:0">내 메모 ${tip('기구 맞춤값(의자 높이, 핀 칸, 손잡이 너비)이나 나에게 맞는 자세 요령을 적어 두면 운동할 때 세트 카드에 보여요. 이 기기에만 저장돼요.')}</h3>${t?'<button class="btn sm ghost" id="mnEdit">고치기</button>':''}</div>
    ${t?`<p class="mn-text">${esc(t)}</p>`:`<button class="btn sm" id="mnEdit" style="margin-top:6px">${ico('plus')}메모 적기</button>`}
    <div id="mnEd" hidden><textarea id="mnIn" maxlength="120" rows="2" placeholder="${esc(MN_HINT(e))}">${esc(t)}</textarea><div class="row" style="gap:6px;margin-top:6px">${t?'<button class="btn sm ghost" id="mnDel">지우기</button>':''}<button class="btn sm primary" id="mnSave">${ico('check')}저장</button></div></div></div>`; }
function mountMnote(s, k){ const box=$('#mnBox',s); if(!box) return; const ed=$('#mnEd',box);
  const save = v => { const M=LS.get('mnote',{}); v=(v||'').trim().slice(0,120); if(v) M[k]=v; else delete M[k]; LS.set('mnote', M); box.outerHTML=mnoteHtml(k); mountMnote(s, k); if(S.session) renderToday(); toast(v?'메모를 저장했어요':'메모를 지웠어요'); };
  $('#mnEdit',box) && ($('#mnEdit',box).onclick = () => { ed.hidden=false; $('#mnEdit',box).hidden=true; const ta=$('#mnIn',box); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); });
  $('#mnSave',box).onclick = () => save($('#mnIn',box).value);
  $('#mnDel',box) && ($('#mnDel',box).onclick = () => save('')); }
function prefRowHtml(k){ const p=prefOf(k);
  return `<button class="chip ${p>0?'on':''}" data-pref="1" data-tip="오늘의 운동을 자동으로 짤 때 이 동작을 먼저 넣어요."><span>⭐ 자주 넣기</span></button><button class="chip ${p<0?'on':''}" data-pref="-1" data-tip="오늘의 운동을 자동으로 짤 때 같은 칸에 다른 동작이 있으면 이 동작은 넣지 않아요. 동작 화면에서는 그대로 볼 수 있어요."><span>🚫 계획에서 빼기</span></button>`; }
function bindPref(s, k){ const row=$('#pfRow',s); if(!row) return;
  row.onclick = ev => { const b=ev.target.closest('[data-pref]'); if(!b) return; const P=LS.get('pref',{}), v=+b.dataset.pref; if(P[k]===v) delete P[k]; else P[k]=v; LS.set('pref',P);
    row.innerHTML=prefRowHtml(k); toast(P[k]>0?'자동 계획에 먼저 넣을게요':P[k]<0?'자동 계획에서 뺄게요':'원래대로 돌렸어요'); try{ renderMoves(); }catch(e){} }; }
function openMove(k){
  const e=EXK[k], r=rx(e), h=moveHistory(k), gh=growthHtml(k), best=gh?0:bestE1(k);
  openSheet(`<h2>${esc(e.n)}</h2><p class="sub">${D.GROUPS[e.g]} · ${e.mine?'내가 만든 동작':esc(D.TIERS[e.t].name)+'부터'} · 지금 목표 ${r.sets>1?r.sets+'세트 × ':''}${r.lo?r.lo+'~':''}${r.target}${r.unit}</p>
    <div class="pf-row" id="pfRow">${prefRowHtml(k)}</div>
    ${demoHTML(k)}<ol class="steps">${e.cue.map(c => `<li>${esc(c)}</li>`).join('')}</ol>
    <div class="note warn">${esc(e.warn)}</div>
    ${mfHtml(k)}
    ${mnoteHtml(k)}
    ${best?`<h3>내 최고 ${tip('가장 좋은 세트의 무게와 횟수로 계산한 1회 최대 무게 추정치예요(무게 × (1 + 횟수 ÷ 30)).')}</h3><p style="margin:0"><b>${Math.round(best)}kg</b> <span class="muted small">추정 1회 최대</span></p>`:''}
    ${gh}
    ${plateHtml(k)}
    ${amHtml(k)}
    ${h.length?`<h3>최근 기록</h3><div class="list">${h.map(x => `<div class="li"><div class="grow"><b>${fmtDay(x.date)}</b><small>${x.sets.map(s => (s.kg?s.kg+'kg×':'')+s.reps).join(', ')}</small></div></div>`).join('')}</div>`:''}
    ${e.u==='min'||e.g==='cardio'?`<div class="ivl-pick"><b>${e.u==='min'?'인터벌로 하기':'타바타 4분'}</b><small>${e.u==='min'?`몸 풀기 → 1분 빠르게·2분 천천히 반복 → 마무리, ${r.target}분`:'20초 힘껏 · 10초 쉬기 × 8번, 소리와 진동으로 알려 줘요'}</small><button class="btn sm primary" id="ivGo">${ico('play')}시작</button></div>`:''}
    <div class="foot">${DEMO.has(k)&&e.u!=='min'?`<button class="btn" id="paceGo" data-tip="카메라 없이 3D 시범과 같은 빠르기로 같이 해요. 횟수를 소리로 세 줘요.">${ico('play')}같이 하기</button>`:''}${CAM.has(k)&&e.u!=='min'?`<button class="btn primary" id="camGo" data-tip="3D 시범을 보며 같이 하면 카메라로 횟수를 세고 자세를 봐 줘요. 영상은 이 기기 밖으로 나가지 않아요.">${ico('cam')}카메라로 따라 하기</button>`:''}<a class="btn" href="https://www.youtube.com/results?search_query=${encodeURIComponent(e.n+' 자세')}" target="_blank" rel="noopener">${ico('video')}영상으로 보기</a>${S.session?`<button class="btn primary" id="addNow">${ico('plus')}지금 운동에 넣기</button>`:''}<button class="btn ghost" id="mx">닫기</button></div>`, s => {
    $('#mx',s).onclick=closeSheet; mountDemo(s, k); mountPlate(s); mountGoal(s, k); mountMnote(s, k); bindPref(s, k);
    $('#amGo',s) && ($('#amGo',s).onclick = () => amSheet(k)); pgBind(s, k);
    $('#paceGo',s) && ($('#paceGo',s).onclick = () => { const i=S.session ? S.session.items.findIndex(it => it.k===k && it.sets.some(x => !x.done)) : -1; paceMove(k, i>=0?i:null); });
    $('#camGo',s) && ($('#camGo',s).onclick = () => { const i=S.session ? S.session.items.findIndex(it => it.k===k && it.sets.some(x => !x.done)) : -1; followMove(k, i>=0?i:null); });
    $('#ivGo',s) && ($('#ivGo',s).onclick = () => { closeSheet(); const tb=e.u!=='min'; openInterval({k, title:tb?`${e.n} 타바타`:`${e.n} 인터벌`, plan:tb?tabataPlan(8):intervalPlan(k, r.target), onDone:sec => logInterval(k, sec, tb?`${e.n} 타바타`:`${e.n} 인터벌`)}); });
    $('#addNow',s) && ($('#addNow',s).onclick = () => { S.session.items.push({k, sets:Array.from({length:r.sets}, () => ({kg:suggestKg(e)||'', reps:r.target, done:false}))}); saveSession(); closeSheet(); renderToday(); toast('운동에 넣었어요'); });
  });
}
function pickMoveSheet(cb){
  openSheet(`<h2>동작 더하기</h2><input type="search" id="pq" placeholder="동작 이름 찾기"><div class="moves" id="pl" style="max-height:50vh;overflow:auto"></div><div class="foot"><button class="btn ghost" id="px">닫기</button></div>`, s => {
    const draw = () => { const q=$('#pq',s).value.trim(); $('#pl',s).innerHTML=D.EX.filter(e => e.t<=settings.tier && !e.hide && (!q||e.n.includes(q))).map(e => `<button class="mv" data-k="${e.k}"><span class="grow"><b>${esc(e.n)}</b><small>${D.GROUPS[e.g]}</small></span></button>`).join('');
      $$('[data-k]',s).forEach(b => b.onclick = () => { closeSheet(); cb(b.dataset.k); }); };
    $('#pq',s).oninput=draw; $('#px',s).onclick=closeSheet; draw(); });
}

/* ---------- 종목: 골프·라켓·클라이밍·수영·러닝·복싱·야구 (sport/data.js, sport/analyze.js) ----------
   기록은 gym.logs에 type:'sport'로 함께 쌓여요(누크 OS 통합 계획판이 그대로 읽어요). 카메라 분석 결과는 gym.sportCam, 기준 클립은 gym.sportBase. */
const SP = window.GYM_SPORTS || {SPORTS:[], METRICS:{}}, SPK = Object.fromEntries(SP.SPORTS.map(s => [s.k, s]));
const DRK = {}; SP.SPORTS.forEach(s => s.drills.forEach(d => DRK[d.k] = {...d, sport:s.k}));
const SP_ICO = {
  golf:'<path d="M7 21V3l9 4-9 4"/><path d="M4 21h10"/>',
  tennis:'<circle cx="12" cy="12" r="8.5"/><path d="M5.5 6.5c3 2.5 3 8.5 0 11M18.5 6.5c-3 2.5-3 8.5 0 11"/>',
  badminton:'<path d="M14.5 14.5 20 4l-6 2-2-2-2 6L4 12l10.5 2.5z"/><circle cx="6" cy="18" r="2.5"/><path d="m7.8 16.2 3-3"/>',
  pingpong:'<circle cx="10" cy="10" r="6.5"/><path d="m14.6 14.6 5 5"/><circle cx="19" cy="6" r="1.6"/>',
  climb:'<path d="M3 21 10 8l4 6 3-4 4 11z"/><circle cx="9" cy="4" r="1.4"/>',
  swim:'<path d="M3 17c2 0 2-1.5 4.5-1.5S10 17 12 17s2-1.5 4.5-1.5S19 17 21 17"/><path d="M3 21c2 0 2-1.5 4.5-1.5S10 21 12 21s2-1.5 4.5-1.5S19 21 21 21"/><circle cx="16" cy="6" r="2"/><path d="m5 13 4-4 3 2 3-2"/>',
  run:'<circle cx="14" cy="4.5" r="2"/><path d="m6 21 3.5-5 3 1.5L14 13l3 3h3M8.5 9.5 12 8l2.5 5M12 8l-4 1.5L6 12"/>',
  boxing:'<path d="M6 10a5 5 0 0 1 5-5h3a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4H9a3 3 0 0 1-3-3z"/><path d="M8 17v3h8v-3M10 10h5"/>',
  baseball:'<path d="M4 20 16.5 7.5a2.5 2.5 0 0 1 3.5 3.5L7.5 23"/><circle cx="6.5" cy="6.5" r="2.5"/>'
};
const spIco = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${SP_ICO[k]||P.moves}</svg>`;
if(!settings.sports) settings.sports=['golf','tennis','badminton','pingpong','climb','swim'];
if(!settings.sport || !SPK[settings.sport]) settings.sport=settings.sports[0]||'golf';
if(!settings.hand) settings.hand='R';
S.sportCam=LS.get('sportCam', []); S.sportAi=LS.get('sportAi', {}); S.spRank=null;
const spLogs = k => S.logs.filter(l => l.type==='sport' && (!k || l.sport===k));
const spMonth = () => today().slice(0,7);
const MET = {golf:{'필드 라운드':4.8,'스크린 골프':3.5,'연습장':3.5}, tennis:7.3, badminton:5.5, pingpong:4, climb:5.8, swim:7, run:9, boxing:7.8, baseball:4};
function parseSets(str){ // "6-4 3-6 7-5" → [{me,op}]
  return String(str||'').split(/[\s,/]+/).map(x => x.match(/^(\d{1,2})[-:](\d{1,2})$/)).filter(Boolean).map(m => ({me:+m[1], op:+m[2]}));
}
function spSummaryLine(sp, o){ // 기록 한 줄(목록·OS에 보이는 글)
  if(sp.k==='golf') return o.kind==='연습장' ? `연습장${o.balls?` ${o.balls}개`:''}` : `${o.holes||18}홀 ${o.score||'-'}타${o.score&&o.par?` (${o.score-o.par>=0?'+':''}${o.score-o.par})`:''}${o.putts?` · 퍼트 ${o.putts}`:''}`;
  if(sp.sum==='racket'){ const s=parseSets(o.sets); if(!s.length) return o.kind||''; const w=s.filter(x => x.me>x.op).length, l=s.filter(x => x.me<x.op).length; return `${o.kind} ${w>l?'승':w<l?'패':'무'} ${s.map(x => x.me+'-'+x.op).join(' ')}${o.opp?` · ${o.opp}`:''}`; }
  if(sp.k==='climb') return `${o.kind} 최고 ${o.grade||'-'}${o.sends?` · 완등 ${o.sends}`:''}${o.tries?`/${o.tries}`:''}`;
  if(sp.k==='swim'){ const d=swimDist(o); return `${o.stroke} ${num(d)}m${d&&o.dur?` · 100m ${paceTxt(o.dur*60/d*100)}`:''}`; }
  if(sp.k==='run') return `${o.kind} ${o.dist||0}km${o.dist&&o.dur?` · ${paceTxt(o.dur*60/o.dist)}/km`:''}`;
  if(sp.k==='boxing') return `${o.kind} ${o.rounds||0}라운드`;
  if(sp.k==='baseball') return `${o.kind}${o.swings?` ${o.hits||0}/${o.swings}`:''}`;
  return '';
}
const swimDist = o => +o.dist || (+o.laps||0)*(+o.pool||25);
const paceTxt = sec => { sec=Math.round(sec); return `${Math.floor(sec/60)}:${pad(sec%60)}`; };
function spStats(sp){ // 종목 요약 숫자 3~4개
  const L=spLogs(sp.k), mon=L.filter(l => l.date.slice(0,7)===spMonth()), o=l => l.sp||{};
  if(sp.k==='golf'){ const r=L.filter(l => o(l).score && o(l).kind!=='연습장'), r5=r.slice(-5), avg=r5.length?Math.round(r5.reduce((a,l) => a+(+o(l).score)*(o(l).holes==='9'?2:1), 0)/r5.length):0;
    const best=r.filter(l => o(l).holes!=='9').reduce((m,l) => Math.min(m, +o(l).score), 999), pu=r5.filter(l => o(l).putts);
    return [['5라운드 평균', avg?`${avg}타`:'-'], ['18홀 최저', best<999?`${best}타`:'-'], ['평균 퍼트', pu.length?Math.round(pu.reduce((a,l) => a+(+o(l).putts), 0)/pu.length)+'개':'-'], ['이번 달', `${mon.length}번`]]; }
  if(sp.sum==='racket'){ const g=L.filter(l => parseSets(o(l).sets).length), res=g.map(l => { const s=parseSets(o(l).sets), w=s.filter(x => x.me>x.op).length, ls=s.filter(x => x.me<x.op).length; return w>ls?1:w<ls?-1:0; });
    const w=res.filter(x => x>0).length, l=res.filter(x => x<0).length; return [['승률', g.length?Math.round(w/Math.max(1,w+l)*100)+'%':'-'], ['전적', `${w}승 ${l}패`], ['최근 5경기', res.slice(-5).map(x => x>0?'승':x<0?'패':'무').join(' ')||'-'], ['이번 달', `${mon.length}번`]]; }
  if(sp.k==='climb'){ const gi=g => SP.V.indexOf(g), best=L.reduce((m,l) => Math.max(m, gi(o(l).grade)), -1), mb=mon.reduce((m,l) => Math.max(m, gi(o(l).grade)), -1);
    return [['최고 완등', best>=0?SP.V[best]:'-'], ['이번 달 최고', mb>=0?SP.V[mb]:'-'], ['이번 달 완등', `${mon.reduce((a,l) => a+(+o(l).sends||0), 0)}개`], ['이번 달', `${mon.length}번`]]; }
  if(sp.k==='swim'){ const d=mon.reduce((a,l) => a+swimDist(o(l)), 0), pc=L.filter(l => swimDist(o(l)) && l.dur).slice(-5);
    return [['이번 달 거리', `${num(d)}m`], ['평균 100m', pc.length?paceTxt(pc.reduce((a,l) => a+l.dur*60/swimDist(o(l))*100, 0)/pc.length):'-'], ['최장 거리', `${num(L.reduce((m,l) => Math.max(m, swimDist(o(l))), 0))}m`], ['이번 달', `${mon.length}번`]]; }
  if(sp.k==='run'){ const km=mon.reduce((a,l) => a+(+o(l).dist||0), 0), pc=L.filter(l => +o(l).dist>=1 && l.dur).map(l => l.dur*60/o(l).dist);
    return [['이번 달', `${Math.round(km*10)/10}km`], ['최고 페이스', pc.length?paceTxt(Math.min(...pc))+'/km':'-'], ['최장 거리', `${L.reduce((m,l) => Math.max(m, +o(l).dist||0), 0)}km`], ['횟수', `${mon.length}번`]]; }
  if(sp.k==='boxing') return [['이번 달 라운드', `${mon.reduce((a,l) => a+(+o(l).rounds||0), 0)}R`], ['이번 달 시간', `${mon.reduce((a,l) => a+(l.dur||0), 0)}분`], ['이번 달', `${mon.length}번`]];
  if(sp.k==='baseball'){ const sw=L.reduce((a,l) => a+(+o(l).swings||0), 0), h=L.reduce((a,l) => a+(+o(l).hits||0), 0); return [['좋은 타구 비율', sw?Math.round(h/sw*1000)/1000+'':'-'], ['누적 스윙', `${num(sw)}번`], ['이번 달', `${mon.length}번`]]; }
  return [];
}
const camOf = (sk, dk) => S.sportCam.filter(c => c.sport===sk && (!dk || c.drill===dk));
function spark(vals){ if(vals.length<2) return ''; const W=120, H=32, mn=Math.min(...vals, 50), mx=Math.max(...vals, 100), x=i => 4+i*(W-8)/(vals.length-1), y=v => H-4-(v-mn)/(mx-mn||1)*(H-8);
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline points="${vals.map((v,i) => `${x(i)},${y(v)}`).join(' ')}"/><circle cx="${x(vals.length-1)}" cy="${y(vals[vals.length-1])}" r="3"/></svg>`; }
function renderSport(){
  const v=$('#v-sport'), sp=SPK[settings.sport]||SP.SPORTS[0], mine=settings.sports.map(k => SPK[k]).filter(Boolean);
  const recent=spLogs(sp.k).slice(-6).reverse(), cams=camOf(sp.k), stats=spStats(sp);
  if(S.spRank==null || !sp.drills.some(d => d.k===S.spRank)) S.spRank=sp.drills[0].k;
  const getBase = k => { try { return (JSON.parse(localStorage.getItem('gym.sportBase')||'{}'))[k]||null; } catch(e){ return null; } };
  v.innerHTML = `<div class="hello"><h1>종목</h1><p>헬스 말고 좋아하는 종목도 기록하고, 카메라로 스윙과 자세를 슬로모션으로 분석해요.</p></div>
  <div class="sp-pick" role="tablist" aria-label="종목 고르기">${mine.map(s => `<button role="tab" aria-selected="${s.k===sp.k}" class="sp-chip ${s.k===sp.k?'on':''}" data-sp="${s.k}">${spIco(s.k)}<span>${esc(s.n)}</span></button>`).join('')}<button class="sp-chip add" id="spEdit" data-tip="내 종목을 더하거나 빼요.">${ico('plus')}<span>종목</span></button></div>
  <div class="grid2"><div>
    <div class="card sp-hero"><div class="spread"><div class="sp-title"><span class="sp-badge">${spIco(sp.k)}</span><div><h2 style="margin:0">${esc(sp.n)}</h2><small class="muted">${esc(sp.tagline)}</small></div></div>
      <button class="btn primary sm" id="spRec">${ico('plus')}기록하기</button></div>
      <div class="row sp-days" style="margin-top:12px"><span class="small muted">연습 요일 ${tip('고른 요일에는 "오늘 운동하기"에 이 종목 카메라 연습이 함께 들어가고, 누크 OS 일정에도 보여요.')}</span><div class="chips">${[1,2,3,4,5,6,0].map(d => `<button class="chip sm ${((settings.sportPlan||{})[sp.k]||[]).includes(d)?'on':''}" data-spday="${d}">${WD[d]}</button>`).join('')}</div></div>
      <div class="stats" style="margin-top:14px">${stats.map(([n,val]) => `<div class="stat"><small>${esc(n)}</small><b>${esc(val)}</b></div>`).join('')}</div></div>
    ${sp.k==='run'?r5CardHtml()+runCardHtml()+shoeCardHtml():''}
    <div class="card"><h2>카메라 자세 분석 ${tip('폰을 세워 두고 평소처럼 하면 관절을 찾아 한 번 한 번을 자동으로 잡아요. 슬로모션으로 다시 보고, 기준으로 정한 클립과 나란히 전후를 비교해요. 영상은 이 기기 밖으로 나가지 않아요.')}</h2>
      ${sp.hand?`<div class="row" style="margin:0 0 10px"><span class="small muted">주로 쓰는 손</span><div class="seg" id="spHand">${[['R','오른손'],['L','왼손']].map(([k,n]) => `<button data-h="${k}" class="${settings.hand===k?'on':''}">${n}</button>`).join('')}</div></div>`:''}
      <div class="drills">${sp.drills.map(d => { const b=getBase(d.k), cs=camOf(sp.k, d.k), last=cs[cs.length-1], bestM=cs.filter(c => c.date.slice(0,7)===spMonth()).reduce((m,c) => Math.max(m, c.best||c.score), 0);
        return `<div class="drill"><div class="dr-thumb">${b&&b.thumb?`<img src="${b.thumb}" alt="" style="${b.mirror?'transform:scaleX(-1)':''}">`:spIco(sp.k)}</div>
          <div class="grow"><b>${esc(d.n)}</b><small>${esc(d.cam)}</small>
            <small>${last?`최근 ${last.score}점`:'아직 분석 전'}${bestM?` · 이번 달 최고 ${bestM}점`:''}${b?` · 기준 ${b.score}점(${esc(b.date)})`:''}</small>
            <div class="mchips">${d.metrics.slice(0,5).map(k => `<span>${esc(SP.METRICS[k].n)}</span>`).join('')}</div></div>
          <div class="dr-go">${spark(cs.slice(-8).map(c => c.score))}<button class="btn sm primary" data-drill="${d.k}">${ico('cam')}분석</button></div></div>`; }).join('')}</div>
      <details class="sp-tips"><summary>${ico('moves')}이렇게 해 보세요</summary><ul>${sp.drills.flatMap(d => d.tips||[]).map(t => `<li>${esc(t)}</li>`).join('')}</ul></details>
      <p class="small muted" style="margin:10px 0 0">카메라 한 대로 추정한 참고값이에요. 의료 조언이나 전문 코칭을 대신하지 않아요. 통증이 있으면 멈추고 전문가와 상의해요.</p></div>
    <div class="card"><div class="spread"><h2>AI 코칭 요약 ${tip('최근 분석 점수와 기록을 보고 다음 연습에서 고칠 점 3가지를 짧게 정리해요. 구독자(PLUS) 전용이고 누크 AI 토큰이 조금 쓰여요. 영상이나 사진은 보내지 않고 숫자만 보내요.')}</h2>
      <button class="btn sm" id="spAi" data-tier="plus" data-tier-what="종목 AI 코칭 요약">${ico('flame')}요약 받기</button></div>
      ${S.sportAi[sp.k]?`<div class="ai-out">${esc(S.sportAi[sp.k].text).replace(/\n/g,'<br>')}</div><p class="small muted" style="margin:8px 0 0">${esc(S.sportAi[sp.k].date)} 정리 · <span id="spAiQ"></span></p>`:`<p class="small muted" style="margin:0">${cams.length?`분석 ${cams.length}번, 기록 ${spLogs(sp.k).length}번을 바탕으로 정리해요.`:'카메라 분석을 한두 번 하면 더 정확하게 정리해요.'}</p>`}</div>
  </div><div>
    <div class="card"><h2>최근 기록</h2>${recent.length?`<div class="list">${recent.map(l => `<div class="li"><div class="when"><b>${parseYmd(l.date).getDate()}</b><small>${WD[parseYmd(l.date).getDay()]}</small></div><div class="grow"><b>${esc(l.sub||l.name)}</b><small>${fmtDay(l.date)} · ${l.dur}분${l.sp&&l.sp.place?` · ${esc(l.sp.place)}`:''}${l.sp&&l.sp.memo?` · ${esc(l.sp.memo)}`:''}</small></div><button class="btn sm ghost" data-spdel="${l.id}" aria-label="지우기">${ico('trash')}</button></div>`).join('')}</div>`:`<div class="empty"><b>아직 ${esc(sp.n)} 기록이 없어요</b>기록하면 누크 OS 계획판과 이번 주 운동에 함께 들어가요.</div>`}</div>
    <div class="card"><h2>분석 기록 ${tip('카메라 분석을 저장한 결과예요. 같은 연습을 여러 번 하면 점수 흐름이 보여요.')}</h2>${cams.length?`<div class="list">${cams.slice(-6).reverse().map(c => { const d=DRK[c.drill]; const low=(c.rows||[]).filter(r => r.s!=null && r.s<75).map(r => SP.METRICS[r.k]&&SP.METRICS[r.k].n).filter(Boolean).slice(0,2);
        return `<div class="li"><span class="rankno ${c.score>=80?'tp':''}">${c.score}</span><div class="grow"><b>${esc(d?d.n:c.drill)}${c.n>1?` · ${c.n}번 평균`:''}</b><small>${fmtDay(c.date)}${low.length?` · 다듬을 곳: ${esc(low.join(', '))}`:' · 고칠 곳 없이 깔끔'}</small></div></div>`; }).join('')}</div>`:'<div class="empty"><b>아직 분석 기록이 없어요</b>왼쪽에서 분석을 눌러 시작해요.</div>'}</div>
    <div class="card"><div class="spread"><h2>${esc(sp.n)} 랭킹 ${tip('이번 달 카메라 분석 최고 점수 순서예요. 같은 연습끼리만 겨뤄요. 로그인하면 분석을 저장할 때 자동으로 올라가요.')}</h2></div>
      <div class="seg" id="spRk">${sp.drills.map(d => `<button data-rk="${d.k}" class="${S.spRank===d.k?'on':''}">${esc(d.n)}</button>`).join('')}</div>
      <div id="spRkBody" style="margin-top:12px"><p class="sub">불러오는 중이에요</p></div></div>
  </div></div>`;
  $$('[data-sp]',v).forEach(b => b.onclick = () => { settings.sport=b.dataset.sp; saveSettings(); renderSport(); });
  $('#spEdit',v).onclick = editSports; if(sp.k==='run') bindRun(v);
  $$('[data-spday]',v).forEach(b => b.onclick = () => { const d=+b.dataset.spday, pl=settings.sportPlan=settings.sportPlan||{}, cur=pl[sp.k]||[]; pl[sp.k]=cur.includes(d)?cur.filter(x => x!==d):[...cur, d].sort(); if(!pl[sp.k].length) delete pl[sp.k]; saveSettings(); renderSport(); });
  $('#spRec',v).onclick = () => recordSport(sp);
  $$('[data-h]',v).forEach(b => b.onclick = () => { settings.hand=b.dataset.h; saveSettings(); renderSport(); });
  $$('[data-drill]',v).forEach(b => b.onclick = () => startAnalyze(sp, DRK[b.dataset.drill]));
  $$('[data-spdel]',v).forEach(b => b.onclick = () => { if(!confirmInline(b, '지울까요?')) return; S.logs=S.logs.filter(l => l.id!==b.dataset.spdel); saveLogs(); syncLink(); renderSport(); toast('지웠어요'); });
  $$('[data-rk]',v).forEach(b => b.onclick = () => { S.spRank=b.dataset.rk; renderSport(); });
  $('#spAi',v).onclick = () => sportAi(sp);
  window.NookLock && NookLock.paint && NookLock.paint(v);
  loadSportBoard();
}
function editSports(){
  const sel=new Set(settings.sports);
  openSheet(`<h2>내 종목</h2><p class="sub">자주 하는 종목을 골라요. 고른 순서대로 위에 보여요.</p>
    <div class="sp-grid">${SP.SPORTS.map(s => `<button class="sp-opt ${sel.has(s.k)?'on':''}" data-k="${s.k}">${spIco(s.k)}<b>${esc(s.n)}</b><small>${esc(s.tagline)}</small></button>`).join('')}</div>
    <div class="foot"><button class="btn ghost" id="ex">닫기</button><button class="btn primary" id="eok">저장</button></div>`, s => {
    $$('[data-k]',s).forEach(b => b.onclick = () => { const k=b.dataset.k; sel.has(k)?sel.delete(k):sel.add(k); b.classList.toggle('on'); });
    $('#ex',s).onclick=closeSheet;
    $('#eok',s).onclick = () => { if(!sel.size) return toast('종목을 하나 이상 골라 주세요'); settings.sports=SP.SPORTS.map(x => x.k).filter(k => sel.has(k)); if(!sel.has(settings.sport)) settings.sport=settings.sports[0]; saveSettings(); closeSheet(); renderSport(); };
  });
}
function recordSport(sp, preset){
  const o={date:today()}; sp.rec.forEach(f => { if(f.def!=null) o[f.k]=f.def; }); Object.assign(o, preset||{});
  const field = f => { if(f.show && !f.show(o)) return '';
    const id='rf_'+f.k, lab=`<span class="lt">${esc(f.n)}${f.u?` <em>(${esc(f.u)})</em>`:''}</span>`;
    if(f.t==='sel') return `<label class="f">${lab}<select id="${id}" data-f="${f.k}">${f.opts.map(x => `<option ${String(o[f.k])===String(x)?'selected':''}>${esc(x)}</option>`).join('')}</select>${f.hint?`<small class="muted">${esc(f.hint)}</small>`:''}</label>`;
    if(f.t==='num') return `<label class="f">${lab}<input id="${id}" data-f="${f.k}" type="number" inputmode="decimal" min="${f.min??0}" max="${f.max??99999}" step="${f.step||1}" value="${esc(o[f.k]??'')}">${f.hint?`<small class="muted">${esc(f.hint)}</small>`:''}</label>`;
    return `<label class="f ${f.t==='sets'?'wide':''}">${lab}<input id="${id}" data-f="${f.k}" type="text" maxlength="40" placeholder="${esc(f.ph||'')}" value="${esc(o[f.k]??'')}"></label>`; };
  const draw = s => {
    s.innerHTML = `<h2>${esc(sp.n)} 기록</h2><p class="sub">적은 기록은 이번 주 운동과 누크 OS 계획판에 함께 들어가요.</p>
      <div class="fgrid"><label class="f"><span class="lt">날짜</span><input type="date" id="rfDate" value="${esc(o.date)}" max="${today()}"></label>${sp.rec.map(field).join('')}
      <label class="f wide"><span class="lt">메모</span><input type="text" id="rfMemo" maxlength="80" placeholder="잘된 점·다음에 해 볼 것" value="${esc(o.memo||'')}"></label></div>
      <p class="small muted" id="rfPrev" style="margin:10px 0 0"></p>
      <div class="foot"><button class="btn ghost" id="rx">닫기</button><button class="btn primary" id="rok">${ico('check')}저장</button></div>`;
    const prev = () => { $('#rfPrev',s).textContent = spSummaryLine(sp, o); };
    $$('[data-f]',s).forEach(inp => inp.onchange = () => { const f=sp.rec.find(x => x.k===inp.dataset.f); o[f.k]=f.t==='num'?(inp.value===''?'':+inp.value):inp.value; if(f.t==='sel') draw(s); else prev(); });
    $('#rfDate',s).onchange = e => o.date=e.target.value||today();
    $('#rfMemo',s).onchange = e => o.memo=e.target.value.trim();
    $('#rx',s).onclick=closeSheet; prev();
    $('#rok',s).onclick = () => {
      sp.rec.forEach(f => { if(f.show && !f.show(o)) delete o[f.k]; });
      if(sp.sum==='racket' && o.sets && !parseSets(o.sets).length) return toast('세트 점수는 "6-4 3-6"처럼 적어 주세요');
      const dur=Math.max(1, Math.min(600, +o.dur||60)), met=typeof MET[sp.k]==='object' ? (MET[sp.k][o.kind]||4) : sp.k==='run' && o.dist ? Math.max(6, (o.dist/(dur/60))*1.0) : (MET[sp.k]||5);
      const d=o.date||today(), sub=spSummaryLine(sp, o), sp2={...o}; delete sp2.date; delete sp2.dur;
      const end=parseYmd(d).getTime()+12*3600e3;
      S.logs.push({id:uid(), date:d, type:'sport', sport:sp.k, name:`${sp.n}`, sub, start:end-dur*60000, end, dur, vol:0, kcal:Math.round(met*bw()*dur/60), items:[], sp:sp2});
      S.logs.sort((a,b) => a.date<b.date?-1:a.date>b.date?1:0); saveLogs(); syncLink(); closeSheet(); renderSport(); toast(`${sp.n} 기록을 저장했어요`);
    };
  };
  openSheet('', draw);
}
let sportMod=null;
async function startAnalyze(sp, d, hook={}){
  try { sportMod = sportMod || await import('./sport/analyze.js'); }
  catch(err){ console.warn(err); toast('자세 분석 화면을 불러오지 못했어요. 인터넷 연결을 확인해 주세요'); hook.onClosed && hook.onClosed(); return; }
  sportMod.openAnalyze({sport:sp, drill:d, metrics:SP.METRICS, hand:settings.hand, onClose:() => hook.onClosed ? hook.onClosed() : renderSport(), onSave:async res => {
    hook.onSaved && hook.onSaved(res);
    S.sportCam.push({id:uid(), date:today(), ...res}); S.sportCam=S.sportCam.slice(-300); LS.set('sportCam', S.sportCam);
    toast(`${d.n} ${res.score}점을 저장했어요`); if(!hook.onClosed) renderSport();
    if(settings.autoRank && await sbUser()) submitSportRank(d.k).then(() => loadSportBoard()).catch(() => {});
  }});
}
const spBoard = dk => `month:${spMonth()}:sp-${dk}`;
async function submitSportRank(dk){
  const u=await sbUser(); if(!u) throw new Error('로그인이 필요해요');
  const best=camOf(DRK[dk].sport, dk).filter(c => c.date.slice(0,7)===spMonth()).reduce((m,c) => Math.max(m, c.best||c.score), 0); if(!best) return;
  await sbReq('/rest/v1/game_scores', {method:'POST', headers:{'Content-Type':'application/json', Prefer:'return=minimal'}, body:JSON.stringify([{game:'gym', board:spBoard(dk), nickname:nickOf(u), score:Math.min(100, best), detail:{sport:DRK[dk].sport}}])});
}
async function loadSportBoard(){
  const body=$('#spRkBody'); if(!body) return; const dk=S.spRank;
  if(!sbOn()){ body.innerHTML='<div class="empty"><b>랭킹을 준비하고 있어요</b></div>'; return; }
  try {
    const u=await sbUser(), rows=await sbReq(`/rest/v1/game_best?select=user_id,nickname,score,created_at&game=eq.gym&board=eq.${encodeURIComponent(spBoard(dk))}&order=score.desc,created_at.asc&limit=30`, {auth:false});
    if(!$('#spRkBody') || S.spRank!==dk) return;
    const mine=camOf(DRK[dk].sport, dk).some(c => c.date.slice(0,7)===spMonth());
    body.innerHTML = (rows.length ? `<div class="list">${rows.map((r,i) => `<div class="li ${u&&r.user_id===u.id?'me':''}"><span class="rankno ${i<3?'tp':''}">${i+1}</span><div class="grow"><b>${esc(r.nickname)}</b></div><b>${num(r.score)}점</b></div>`).join('')}</div>` : '<div class="empty"><b>이번 달 첫 기록을 올려 보세요</b>분석을 저장하면 최고 점수로 겨뤄요.</div>')
      + (mine?`<button class="btn sm" id="spRkUp" style="margin-top:10px">${ico('upload')}내 최고 점수 올리기</button>`:'');
    const up=$('#spRkUp'); if(up) up.onclick = async () => { if(!(await sbUser())){ toast('랭킹은 로그인하고 올릴 수 있어요'); return sbLogin(); } try{ await submitSportRank(dk); toast('올렸어요'); loadSportBoard(); } catch(e){ toast(e.message); } };
  } catch(e){ body.innerHTML=`<div class="empty"><b>${esc(e instanceof TypeError?'랭킹을 불러오지 못했어요':e.message)}</b></div>`; }
}
/* AI 코칭 요약: 구독자만(서버가 등급·토큰 한도 확인). 영상·사진 없이 점수와 기록 숫자만 보내요 */
const OS_API = location.hostname==='os.blessbannatt.com' ? '' : 'https://os.blessbannatt.com';
function sessTok(){ let best=null; ['nook.sb','vp.sbSession','games.sb'].forEach(k => { try { const s=JSON.parse(localStorage.getItem(k)||'null'); if(s && s.access_token && (!best || (s.expires_at||0)>(best.expires_at||0))) best=s; } catch(e){} }); return best && (best.expires_at||0)>Date.now()/1000 ? best.access_token : ''; }
async function sportAi(sp){
  if(window.NookLock && !NookLock.gate('plus', '종목 AI 코칭 요약')) return;
  await sbFresh(); const tok=sessTok(); if(!tok){ toast('누크 계정으로 로그인해 주세요'); return sbLogin(); }
  const b=$('#spAi'); if(b){ b.disabled=true; b.lastChild.textContent='정리하는 중…'; }
  const body={sport:sp.n, hand:sp.hand?(settings.hand==='L'?'왼손':'오른손'):'', level:lvl().n,
    analyses:camOf(sp.k).slice(-12).map(c => ({date:c.date, drill:(DRK[c.drill]||{}).n||c.drill, score:c.score, n:c.n, values:(c.rows||[]).map(r => { const m=SP.METRICS[r.k]||{}; const rg=DRK[c.drill]?(DRK[c.drill].ranges||{})[r.k]||(r.k==='contactH'?DRK[c.drill].band:r.k==='elbow'?DRK[c.drill].elbowR:null)||[m.lo,m.hi]:[m.lo,m.hi]; return {name:m.n, value:r.v, unit:m.u, good:rg, score:r.s}; })})),
    records:spLogs(sp.k).slice(-10).map(l => ({date:l.date, line:l.sub||'', min:l.dur, memo:(l.sp&&l.sp.memo||'').slice(0,80)}))};
  try {
    const r=await fetch(OS_API+'/api/gym/coach', {method:'POST', headers:{'Content-Type':'application/json', Authorization:'Bearer '+tok}, body:JSON.stringify(body)});
    const j=await r.json().catch(() => ({}));
    if(!r.ok) throw new Error(j.error==='plan'?'구독자 전용 기능이에요':j.error==='quota'?'이번 달 AI 토큰을 다 썼어요':j.error==='auth'?'로그인이 끝났어요. 다시 로그인해 주세요':j.error==='nokey'?'AI 연결을 준비하고 있어요':'AI 정리를 하지 못했어요');
    S.sportAi[sp.k]={text:j.text||'', date:fmtDay(today())}; LS.set('sportAi', S.sportAi); renderSport();
    const q=$('#spAiQ'); if(q && j.quota) q.textContent=`남은 토큰 ${num(+j.quota.left||0)}`;
  } catch(e){ toast(e.message||'AI 정리를 하지 못했어요'); if(b){ b.disabled=false; b.lastChild.textContent='요약 받기'; } }
}
function sportTodayCard(){
  const mine=settings.sports.map(k => SPK[k]).filter(Boolean).slice(0,6), last=spLogs().slice(-1)[0];
  return `<div class="card"><div class="spread"><h2>내 종목</h2><button class="btn sm" data-go="sport">${ico('cam')}자세 분석</button></div>
    <div class="sp-mini">${mine.map(s => `<button data-qsp="${s.k}">${spIco(s.k)}<span>${esc(s.n)}</span></button>`).join('')}</div>
    ${last?`<p class="small muted" style="margin:10px 0 0">최근: ${esc(SPK[last.sport]?SPK[last.sport].n:'')} ${esc(last.sub||'')} · ${fmtDay(last.date)}</p>`:''}</div>`;
}
document.addEventListener('click', e => { const b=e.target.closest('[data-qsp]'); if(b){ settings.sport=b.dataset.qsp; saveSettings(); go('sport'); } });

/* ---------- 일정 ---------- */
/* 계획 지킴률: 최근 8주(첫 기록 이후) 어제까지, 운동하는 요일로 정한 날 중 운동한 날 비율. 요일별·주별, 자주 빠지는 요일 ↔ 계획 밖에 자주 한 요일 바꾸기 */
function adhData(){ const t=today(), did=new Set(S.logs.filter(l => l.type!=='test').map(l => l.date)), firstLog=S.logs.map(l => l.date).sort()[0]; if(!firstLog) return null;
  let start=addDays(t,-56); if(firstLog>start) start=firstLog; const wd=[0,1,2,3,4,5,6].map(() => ({p:0,d:0,extra:0})), weeks={};
  for(let d=start; d<t; d=addDays(d,1)){ const w=parseYmd(d).getDay(), plan=settings.days.includes(w), done=did.has(d), wk=isoWeek(d);
    const W=weeks[wk]||(weeks[wk]={p:0,d:0}); if(plan && !awyOn(d)){ wd[w].p++; W.p++; if(done){ wd[w].d++; W.d++; } } else if(done) wd[w].extra++; }
  const P=wd.reduce((a,x) => a+x.p,0), Dn=wd.reduce((a,x) => a+x.d,0); return {wd, weeks:Object.entries(weeks).slice(-8), P, Dn, rate:P?Dn/P:null}; }
/* ---------- 운동 보상 저금통: 운동한 날마다 정한 금액(+10분마다 보너스)을 가상으로 모아 갖고 싶은 것(목표)을 사요. 실제 돈은 안 움직여요. gym.jar {start,amt,bonus,goal{n,price},got[{n,price,d}]} ---------- */
const JAR_AMT=[1000,2000,3000,5000], JAR_BN=[0,300,500,1000];
function jarEarn(J, from, to){ const by={}; S.logs.forEach(l => { if(l.type==='test'||l.date<from||(to&&l.date>to)) return; by[l.date]=(by[l.date]||0)+(+l.dur||0); });
  let w=0, days=0; for(const m of Object.values(by)){ days++; w+=J.amt+Math.floor(m/10)*J.bonus; } return {w, days}; }
function jarState(J){ const E=jarEarn(J, J.start), spent=(J.got||[]).reduce((a,x) => a+x.price,0), bal=E.w-spent;
  const t=today(), from=addDays(t,-27), r=jarEarn(J, from>J.start?from:J.start, t), span=Math.max(7, Math.round((parseYmd(t)-parseYmd(from>J.start?from:J.start))/864e5)+1), perDay=r.w/span;
  const left=J.goal?Math.max(0,J.goal.price-bal):0, eta=J.goal&&left>0&&perDay>0?Math.ceil(left/perDay):null; return {E, spent, bal, perDay, left, eta}; }
let JAR_EDIT=false;
function jarForm(J){ J=J||{amt:2000,bonus:300,goal:{n:'',price:50000}};
  return `<div class="jar-f"><label>운동한 날마다<select id="jarAmt">${JAR_AMT.map(a => `<option value="${a}"${a===J.amt?' selected':''}>${num(a)}원</option>`).join('')}</select></label>
    <label>10분마다 보너스<select id="jarBn">${JAR_BN.map(a => `<option value="${a}"${a===J.bonus?' selected':''}>${a?num(a)+'원':'없음'}</option>`).join('')}</select></label>
    <label>갖고 싶은 것<input type="text" id="jarN" maxlength="20" placeholder="예: 새 러닝화" value="${esc((J.goal&&J.goal.n)||'')}"></label>
    <label>값(원)<input type="number" id="jarP" min="1000" step="1000" inputmode="numeric" value="${(J.goal&&J.goal.price)||50000}"></label>
    <div class="row" style="gap:6px;grid-column:1/-1;justify-content:flex-end"><button class="btn primary" id="jarSave">${LS.get('jar',null)?'바꾸기':'저금 시작'}</button>${LS.get('jar',null)?'<button class="btn" id="jarCancel">취소</button>':''}</div></div>`; }
/* ---------- 운동 지출: 회원권·PT·장비·옷·보충제·대회·기타로 운동에 쓴 돈을 적고 달마다 합계·갈래 막대·운동 1번당 비용·6달 막대·올해 합계. gym.spend [{id,d,c,a,m}] 500 ---------- */
const SPD_C=[['gym','🏢','회원권','#0A84FF'],['pt','🧑‍🏫','PT·수업','#BF5AF2'],['gear','🏋️','기구·장비','#FF9F0A'],['wear','👟','옷·신발','#30D158'],['supp','🥤','보충제','#FF375F'],['race','🏅','대회·행사','#64D2FF'],['etc','🧾','기타','#8E8E93']];
let SPD_YM=null, SPD_C0='gym', SPD_DEL={id:null,t:0};
function spdList(){ const L=LS.get('spend',[]); return Array.isArray(L)?L:[]; }
function spdYm(d){ return d.slice(0,7); }
function spdWon(a){ return a>=10000?`${Math.round(a/1000)/10}만원`.replace('.0만','만'):`${num(a)}원`; }
function spdDays(ym){ return new Set(S.logs.filter(l => l.date.slice(0,7)===ym && l.type!=='test').map(l => l.date)).size; }
function spdCardHtml(){ const L=spdList(), t=today(), ym=SPD_YM||spdYm(t), M=L.filter(x => spdYm(x.d)===ym).sort((a,b) => b.d<a.d?-1:1), tot=M.reduce((a,x) => a+x.a,0), days=spdDays(ym), y=ym.slice(0,4), yt=L.filter(x => x.d.slice(0,4)===y).reduce((a,x) => a+x.a,0);
  const by=SPD_C.map(c => [c, M.filter(x => x.c===c[0]).reduce((a,x) => a+x.a,0)]).filter(x => x[1]>0);
  const mo=[]; for(let i=5;i>=0;i--){ const d=parseYmd(ym+'-01'); d.setMonth(d.getMonth()-i); const k=ymd(d).slice(0,7); mo.push([k, L.filter(x => spdYm(x.d)===k).reduce((a,x) => a+x.a,0)]); } const mx=Math.max(1,...mo.map(x => x[1]));
  const [yy,mm]=ym.split('-').map(Number);
  return `<div class="card spd-card"><div class="spread"><h2>💸 운동 지출 ${tip('회원권·PT·장비·운동복·보충제·대회 참가비처럼 운동에 쓴 돈을 적어요. 달마다 합계와 갈래, 그달 운동한 날로 나눈 "운동 1번당" 비용을 보여 줘요. 회원권은 낸 달에 한 번에 들어가니, 1번당 비용은 몇 달 함께 보는 게 좋아요. 이 기기에만 저장돼요.')}</h2><div class="row" style="gap:4px"><button class="btn sm ghost" data-spdm="-1" aria-label="이전 달">‹</button><b class="small">${yy}년 ${mm}월</b><button class="btn sm ghost" data-spdm="1" aria-label="다음 달" ${ym>=spdYm(t)?'disabled':''}>›</button></div></div>
    <div class="spd-top"><div><small>이달 합계</small><b>${spdWon(tot)}</b></div><div><small>운동한 날</small><b>${days}일</b></div><div><small>1번당</small><b>${tot&&days?spdWon(Math.round(tot/days/100)*100):'—'}</b></div></div>
    ${by.length?`<div class="spd-bar">${by.map(([c,a]) => `<i style="flex:${a};background:${c[3]}" title="${c[2]} ${spdWon(a)}"></i>`).join('')}</div><div class="spd-lg">${by.map(([c,a]) => `<span><i style="background:${c[3]}"></i>${c[2]} ${spdWon(a)}</span>`).join('')}</div>`:''}
    <div class="spd-f"><div class="spd-cs">${SPD_C.map(c => `<button class="chip${c[0]===SPD_C0?' on':''}" data-spdc="${c[0]}">${c[1]} ${c[2]}</button>`).join('')}</div>
      <div class="row" style="gap:6px;margin-top:8px"><input type="date" id="spdD" value="${ym===spdYm(t)?t:ym+'-01'}" max="${t}" style="width:auto"><input type="number" id="spdA" inputmode="numeric" min="0" step="100" placeholder="금액(원)" style="flex:1;min-width:0"></div>
      <div class="row" style="gap:6px;margin-top:6px"><input id="spdMm" maxlength="30" placeholder="메모 (예: 3개월권)" style="flex:1;min-width:0"><button class="btn sm primary" data-spdadd>적기</button></div></div>
    ${M.length?`<div class="spd-l">${M.slice(0,12).map(x => { const c=SPD_C.find(q => q[0]===x.c)||SPD_C[6]; return `<div class="spd-r"><span>${c[1]}</span><div><b>${esc(x.m||c[2])}</b><small>${fmtDay(x.d)}</small></div><em>${spdWon(x.a)}</em><button class="btn sm ghost" data-spdx="${x.id}">${SPD_DEL.id===x.id&&Date.now()-SPD_DEL.t<3000?'정말?':'✕'}</button></div>`; }).join('')}${M.length>12?`<p class="small muted" style="margin:4px 0 0">외 ${M.length-12}건</p>`:''}</div>`:'<p class="small muted" style="margin:10px 0 0">이달 적은 지출이 없어요.</p>'}
    ${mo.some(x => x[1])?`<div class="spd-mo">${mo.map(([k,a]) => `<div class="${k===ym?'on':''}"><i style="height:${Math.round(a/mx*48)+2}px"></i><small>${+k.slice(5)}월</small></div>`).join('')}</div><p class="small muted" style="margin:6px 0 0">${y}년 합계 ${spdWon(yt)}</p>`:''}</div>`; }
function spdRedraw(){ const el=document.querySelector('.spd-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=spdCardHtml(); el.replaceWith(w.firstElementChild); }
document.addEventListener('click', ev => { const m=ev.target.closest('[data-spdm]'), c=ev.target.closest('[data-spdc]'), ad=ev.target.closest('[data-spdadd]'), x=ev.target.closest('[data-spdx]'); if(!m&&!c&&!ad&&!x) return;
  if(m){ const d=parseYmd((SPD_YM||spdYm(today()))+'-01'); d.setMonth(d.getMonth()+(+m.dataset.spdm)); const k=ymd(d).slice(0,7); if(k>spdYm(today())) return; SPD_YM=k; return spdRedraw(); }
  if(c){ SPD_C0=c.dataset.spdc; document.querySelectorAll('.spd-card [data-spdc]').forEach(b => b.classList.toggle('on', b===c)); return; }
  if(ad){ const a=Math.round(+($('#spdA')||{}).value||0), d=($('#spdD')||{}).value||today(), mm=(($('#spdMm')||{}).value||'').trim().slice(0,30); if(!(a>0&&a<=100000000)) return toast('금액을 원 단위로 적어 주세요'); if(d>today()) return toast('앞으로 쓸 돈은 그날 적어요');
    const L=spdList(); L.push({id:uid(),d,c:SPD_C0,a,m:mm}); LS.set('spend', L.slice(-500)); SPD_YM=spdYm(d); toast(`${spdWon(a)} 적었어요`); return spdRedraw(); }
  if(x){ const id=x.dataset.spdx; if(SPD_DEL.id!==id||Date.now()-SPD_DEL.t>3000){ SPD_DEL={id,t:Date.now()}; x.textContent='정말?'; return; } LS.set('spend', spdList().filter(y => y.id!==id)); SPD_DEL={id:null,t:0}; spdRedraw(); } });
document.addEventListener('keydown', ev => { if(ev.key==='Enter'&&(ev.target.id==='spdA'||ev.target.id==='spdMm')){ ev.preventDefault(); const b=document.querySelector('[data-spdadd]'); if(b) b.click(); } });
window.__spd={spdList,spdDays,spdCardHtml};
function jarCardHtml(){ const J=LS.get('jar',null);
  const head=`<h2>운동 보상 저금통 ${tip('운동한 날마다 정해 둔 금액을 마음속 저금통에 모아요. 모인 만큼 갖고 싶은 것을 스스로에게 선물하는 약속이에요. 실제 돈이 오가지는 않아요. 저금 시작한 날부터 운동 기록으로 자동 계산해요.')}</h2>`;
  if(!J||JAR_EDIT) return `<div class="card jar-card">${head}${J?'':'<p class="small muted" style="margin:2px 0 8px">갖고 싶은 것을 정하고 운동할 때마다 조금씩 모아 봐요.</p>'}${jarForm(J)}</div>`;
  const st=jarState(J), g=J.goal, pct=g?Math.min(100,st.bal/g.price*100):0, ok=g&&st.bal>=g.price;
  return `<div class="card jar-card">${head}
    <div class="jar-top"><div class="jar-ic" aria-hidden="true"><i style="height:${Math.max(6,pct).toFixed(0)}%"></i></div><div><b>${num(st.bal)}원</b><small>운동한 날 ${st.E.days}일 · 날마다 ${num(J.amt)}원${J.bonus?` + 10분마다 ${num(J.bonus)}원`:''}</small></div></div>
    ${g?`<div class="jar-g"><div class="spread"><span>🎁 ${esc(g.n||'목표')}</span><span class="small">${num(g.price)}원</span></div><div class="jar-bar"><i style="width:${pct.toFixed(1)}%"></i></div>
      <p class="small" style="margin:6px 0 0">${ok?'다 모았어요! 스스로에게 선물해요.':st.eta?`${num(st.left)}원 남았어요. 지금 속도면 약 ${st.eta}일 뒤예요.`:`${num(st.left)}원 남았어요.`}</p>
      ${ok?`<button class="btn primary sm" data-jarget="1" style="margin-top:8px">🎉 선물 받았어요</button>`:''}</div>`:''}
    ${(J.got||[]).length?`<div class="jar-got">${J.got.slice(-4).reverse().map(x => `<span>🎁 ${esc(x.n)} <small>${fmtDay(x.d)}</small></span>`).join('')}</div>`:''}
    <div class="row" style="justify-content:flex-end;margin-top:6px"><button class="btn sm" data-jaredit="1">고치기</button></div></div>`; }
function jarRedraw(){ const el=document.querySelector('.jar-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=jarCardHtml(); el.replaceWith(w.firstElementChild); }
document.addEventListener('click', ev => { const t=ev.target;
  if(t.closest('#jarSave')){ const n=$('#jarN').value.trim(), price=Math.round(+$('#jarP').value||0); if(!n) return toast('갖고 싶은 것을 적어 주세요'); if(!(price>=1000&&price<=100000000)) return toast('값을 1,000원 넘게 적어 주세요');
    const J=LS.get('jar',null)||{start:today(), got:[]}; J.amt=+$('#jarAmt').value; J.bonus=+$('#jarBn').value; J.goal={n, price}; LS.set('jar', J); JAR_EDIT=false; jarRedraw(); return toast('저금통을 정했어요'); }
  if(t.closest('#jarCancel')){ JAR_EDIT=false; return jarRedraw(); }
  if(t.closest('[data-jaredit]')){ JAR_EDIT=true; return jarRedraw(); }
  if(t.closest('[data-jarget]')){ const J=LS.get('jar',null); if(!J||!J.goal) return; (J.got=J.got||[]).push({n:J.goal.n, price:J.goal.price, d:today()}); J.got=J.got.slice(-30); J.goal=null; LS.set('jar', J); JAR_EDIT=true; jarRedraw(); toast('축하해요! 다음 목표를 정해 봐요'); } });
window.__jar={earn:jarEarn, state:jarState, html:jarCardHtml};
/* ---------- 쉬는 기간: 여행·아픔·바쁜 때를 정해 두면 그 사이엔 연속 기록이 끊기지 않고 계획 지킴률에서도 빠지며, 오늘 탭에 쉬는 중 카드가 떠요. gym.away [{id,from,to,why}] 20개 ---------- */
const AWY_W={trip:['✈️','여행'],sick:['🤒','아픔·다침'],busy:['📅','바쁜 때'],rest:['🛌','쉬어 가기']};
let AWY_EDIT=false, AWY_WHY='trip';
function awyList(){ const a=LS.get('away',[]); return Array.isArray(a)?a.filter(x => x&&x.from&&x.to):[]; }
function awyOn(d){ return awyList().find(x => x.from<=d && d<=x.to)||null; }
function awyDays(x){ return Math.round((parseYmd(x.to)-parseYmd(x.from))/864e5)+1; }
function awyAdd(from, to, why){ if(!from||!to) return '날짜를 골라 주세요'; if(to<from) return '끝나는 날이 시작보다 빨라요';
  const x={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6), from, to, why:AWY_W[why]?why:'rest'}; if(awyDays(x)>60) return '한 번에 60일까지 정할 수 있어요';
  const L=awyList(); if(L.some(a => !(to<a.from || from>a.to))) return '이미 정한 쉬는 기간과 겹쳐요';
  L.push(x); L.sort((a,b) => a.from<b.from?-1:1); LS.set('away', L.slice(-20)); return ''; }
function awyEnd(id){ const t=today(), L=awyList(), x=L.find(a => a.id===id); if(!x) return; if(x.from>=t) L.splice(L.indexOf(x),1); else x.to=addDays(t,-1); LS.set('away', L); }
function awyDel(id){ LS.set('away', awyList().filter(a => a.id!==id)); }
function awyRow(x, t){ const [ic,n]=AWY_W[x.why]||AWY_W.rest, now=x.from<=t&&t<=x.to, fut=x.from>t;
  const sub=now?`쉬는 중 · ${Math.round((parseYmd(x.to)-parseYmd(t))/864e5)+1}일 남음`:fut?`${Math.round((parseYmd(x.from)-parseYmd(t))/864e5)}일 뒤 시작 · ${awyDays(x)}일`:`${awyDays(x)}일 쉬었어요`;
  return `<div class="awy-r ${now?'now':''}"><span class="awy-ic">${ic}</span><div class="grow"><b>${esc(n)}</b> <small>${fmtDay(x.from)} ~ ${fmtDay(x.to)}</small><small class="awy-s">${sub}</small></div>${now?`<button class="btn sm" data-awyend="${x.id}">오늘 끝내기</button>`:fut?`<button class="btn sm" data-awydel="${x.id}">빼기</button>`:''}</div>`; }
function awyForm(){ const t=today();
  return `<div class="awy-form"><div class="awy-why">${Object.entries(AWY_W).map(([k,[ic,n]]) => `<button class="chip ${k===AWY_WHY?'on':''}" data-awywhy="${k}">${ic} ${n}</button>`).join('')}</div>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px"><label class="small">시작 <input type="date" id="awyFrom" value="${t}"></label><label class="small">끝 <input type="date" id="awyTo" value="${addDays(t,6)}"></label></div>
    <div class="row" style="justify-content:flex-end;gap:6px;margin-top:8px"><button class="btn sm" id="awyCancel">닫기</button><button class="btn primary sm" id="awySave">정하기</button></div></div>`; }
function awyCardHtml(){ const t=today(), L=awyList(), cur=L.filter(x => x.to>=t), past=L.filter(x => x.to<t).slice(-3).reverse();
  const off=past.reduce((a,x) => a+awyDays(x),0);
  return `<div class="card awy-card"><div class="spread"><h2>쉬는 기간 ${tip('여행·아픔·바쁜 주처럼 운동을 못 하는 날을 미리 정해 두면, 그 사이에는 연속 기록이 끊기지 않고 계획 지킴률 계산에서도 빠져요. 아플 땐 무리하지 말고 쉬는 게 운동이에요.')}</h2>${AWY_EDIT?'':'<button class="btn sm" data-awynew="1">+ 정하기</button>'}</div>
    ${AWY_EDIT?awyForm():''}
    ${cur.length?cur.map(x => awyRow(x,t)).join(''):AWY_EDIT?'':'<p class="small muted" style="margin:4px 0 0">여행이나 바쁜 주가 다가오면 미리 정해 두세요. 쉬는 동안 연속 기록이 지켜져요.</p>'}
    ${past.length?`<details class="awy-past"><summary class="small">지난 쉬는 기간 · ${off}일</summary>${past.map(x => awyRow(x,t)).join('')}</details>`:''}</div>`; }
function awyTodayHtml(){ const t=today(), x=awyOn(t); if(!x) return ''; const [ic,n]=AWY_W[x.why]||AWY_W.rest, left=Math.round((parseYmd(x.to)-parseYmd(t))/864e5)+1;
  const msg={trip:'여행지에서 운동하고 싶으면 오늘의 운동의 \'여행 중\' 모드로 호텔 방·헬스장에 맞춰 짤 수 있어요.',sick:'다 나을 때까지 푹 쉬어요. 통증이 남아 있으면 그 부위는 빼고 시작해요.',busy:'틈날 때 몸 풀기 3분만 해도 좋아요.',rest:'잘 쉬는 것도 운동의 일부예요.'}[x.why]||'';
  return `<div class="card awy-today"><div class="awy-r now"><span class="awy-ic">${ic}</span><div class="grow"><b>${esc(n)} · 쉬는 중</b><small class="awy-s">${fmtDay(x.to)}까지 · ${left}일 남음 · 연속 기록은 그대로 지켜져요</small><small class="awy-s">${msg}</small></div><button class="btn sm" data-awyend="${x.id}">돌아왔어요</button></div></div>`; }
document.addEventListener('click', ev => { const t=ev.target, b=t.closest('[data-awynew],[data-awywhy],#awySave,#awyCancel,[data-awyend],[data-awydel]'); if(!b) return;
  if(b.dataset.awynew){ AWY_EDIT=true; }
  else if(b.dataset.awywhy){ AWY_WHY=b.dataset.awywhy; document.querySelectorAll('[data-awywhy]').forEach(x => x.classList.toggle('on', x===b)); return; }
  else if(b.id==='awySave'){ const e=awyAdd($('#awyFrom').value, $('#awyTo').value, AWY_WHY); if(e) return toast(e); AWY_EDIT=false; toast('쉬는 기간을 정했어요. 그동안 연속 기록이 지켜져요'); }
  else if(b.id==='awyCancel'){ AWY_EDIT=false; }
  else if(b.dataset.awyend){ awyEnd(b.dataset.awyend); toast('돌아온 걸 환영해요! 가볍게 시작해요'); }
  else if(b.dataset.awydel){ if(!b.dataset.sure){ b.dataset.sure='1'; b.textContent='한 번 더'; return; } awyDel(b.dataset.awydel); }
  render(); });
window.__awy={list:awyList, on:awyOn, add:awyAdd, end:awyEnd, html:awyCardHtml, streak:() => streakInfo(), adh:() => adhData()};

/* ---------- D-데이 목표: 대회·등산·촬영 같은 날을 정하면 남은 주에 맞춰 단계(기초→본격→조절→그 주)와 이번 주 목표, 이번 주 한 만큼. gym.ev {t,date,name,start} ---------- */
const EV_T={run5:{n:'5km 달리기',km:5,peak:20,ico:'🏃'},run10:{n:'10km 달리기',km:10,peak:30,ico:'🏃'},half:{n:'하프 마라톤',km:21.1,peak:40,ico:'🏅'},full:{n:'풀 마라톤',km:42.2,peak:55,ico:'🏅'},
  hike:{n:'등산·트레킹',ico:'⛰️'},body:{n:'바디프로필·촬영',ico:'📸'},trip:{n:'여행·행사 체력',ico:'🧳'}};
function evWeekKm(st){ const en=addDays(st,6); return spLogs('run').filter(l => l.date>=st&&l.date<=en&&!(l.sp||{}).walk).reduce((a,l) => a+(+(l.sp||{}).dist||0),0); }
function evPlan(ev){ const T=EV_T[ev.t]; if(!T) return null; const td=today(), days=Math.round((parseYmd(ev.date)-parseYmd(td))/864e5), wl=Math.floor(days/7);
  const ph=days<0?'done':days<7?'week':wl<2?'taper':wl<=8?'build':'base';
  const PH={base:['기초 쌓기','몸이 운동에 익숙해지는 때예요. 무리하지 말고 꾸준히 해요.'],build:['본격 훈련','양을 조금씩 늘려 가는 때예요. 한 주에 10%보다 많이 늘리지 않아요.'],taper:['컨디션 조절','양을 줄여 몸을 회복시키는 때예요. 강도는 조금 남기고 양만 줄여요.'],week:['그 주','새로운 건 하지 말고 가볍게 몸만 풀어요. 잠을 충분히 자요.'],done:['지났어요','수고했어요! 다음 목표를 정해 보세요.']}[ph];
  const ws=weekStart(td), wkLogs=S.logs.filter(l => l.date>=ws && l.date<=addDays(ws,6) && l.type!=='mob'), n=wkLogs.length, legs=wkLogs.filter(l => (l.items||[]).some(it => EXK[it.k] && ['legs','glute'].includes(EXK[it.k].g)) || l.sport==='run' || l.sport==='climb').length;
  let goals=[];
  if(T.km){ const f=ph==='base'?.6:ph==='build'?Math.min(1,.7+(8-wl)*.04):ph==='taper'?.6:ph==='week'?.35:0, km=Math.round(T.peak*f), lr=ph==='week'?0:Math.round(Math.min(T.km>=40?32:T.km*(T.km<=10?1:.8), km*.45)*10)/10;
    goals=[{n:'이번 주 달리기',v:Math.round(evWeekKm(ws)*10)/10,t:km,u:'km'}]; if(lr>0) goals.push({n:'가장 긴 한 번',v:Math.round(Math.max(0,...spLogs('run').filter(l => l.date>=ws).map(l => +(l.sp||{}).dist||0))*10)/10,t:lr,u:'km'}); }
  else if(ev.t==='body'){ goals=[{n:'이번 주 운동',v:n,t:ph==='week'?2:Math.max(4,settings.days.length),u:'번'}]; }
  else { goals=[{n:'이번 주 운동',v:n,t:ph==='week'?2:3,u:'번'},{n:'하체·유산소 들어간 날',v:legs,t:ph==='week'?1:2,u:'번'}]; }
  const tip2=T.km?(ph==='taper'||ph==='week'?'마지막 긴 달리기는 대회 2주 전까지만 해요.':'일주일에 한 번은 천천히 길게, 나머지는 편하게 이야기할 수 있는 빠르기로 달려요.')
    :ev.t==='body'?'촬영 직전 무리한 굶기·물 끊기는 위험해요. 식단은 몇 주에 걸쳐 천천히 조절하고, 걱정되면 전문가와 상의하세요.'
    :ev.t==='hike'?'계단 오르기·런지·스쿼트로 다리를 키우고, 주말에 가까운 산으로 미리 걸어 봐요.':'오래 걷는 날이 많다면 주말에 1시간 이상 걸어 보며 신발도 미리 길들여요.';
  return {T,days,wl,ph,PH,goals,tip:tip2}; }
/* ---------- 주간 점검: 한 주에 한 번 몸 상태·잠·스트레스·의욕 1~5 + 지난 7일 기록(횟수·분·훈련 부하 acwr·뻐근함 날) → 다음 주 '가볍게'(모든 무게 동작 deload 6일)/'유지'/'조금 더'(운동 시간 +5분). gym.wci {주:{a:[4],rec,act,at}} 26주 ---------- */
const WCI_Q=[['body','💪','몸 상태','무거움','가뿐함'],['sleep','😴','잠','부족','푹 잠'],['mind','🧠','마음 여유','스트레스 많음','여유'],['will','🔥','의욕','없음','넘침']];
const WCI_R={easy:['🛌','가볍게 한 주','몸이 회복할 시간이 필요해 보여요. 이번 주는 무게를 10% 낮추고, 세트는 마지막 한 세트를 빼도 좋아요.'],keep:['👍','지금처럼','지금 흐름이 좋아요. 계획대로 하면서 잠과 단백질만 챙겨요.'],push:['🚀','조금 더','몸도 마음도 준비됐어요. 운동 시간을 5분 늘리거나 한 동작을 더 넣어 봐요.']};
let WCI_P={};
function wciSt(){ const v=LS.get('wci',{}); return (v && typeof v==='object' && !Array.isArray(v))?v:{}; }
function wciData(t=today()){ const from=addDays(t,-6), L=S.logs.filter(l => l.date>=from && l.date<=t && l.type!=='test'), so=LS.get('sore',{});
  const sd=Object.keys(so).filter(d => d>=from && d<=t && Object.keys(so[d]||{}).length).length; let r=null; try{ r=acwr(t).r; }catch(e){}
  return {n:new Set(L.map(l => l.date)).size, min:Math.round(L.reduce((a,l) => a+(+l.dur||0),0)), r, sore:sd}; }
function wciRec(a,D){ const avg=a.reduce((x,y) => x+y,0)/a.length;
  if(avg<=2.25 || (D.r!=null && D.r>1.5) || a[1]<=1 || (D.sore>=4 && avg<3)) return 'easy';
  if(avg>=4 && (D.r==null || D.r<1.2) && D.n>=Math.max(1, (settings.days||[]).length-1)) return 'push';
  return 'keep'; }
/* ---------- 운동 습관 만들기: "(신호) 하면 (첫 행동)부터, 최소 N분" 약속 → 28일 칸(그날 운동 dur 합 ≥ N분, 몸 풀기 포함), 연속·14일 성공률로 줄이기/늘리기 안내, 걸림돌 대책. gym.hook {cue,act,min,start,obst[{b,f}]} ---------- */
const GHK_CUE=['퇴근하고 집에 오면','아침에 일어나 물 마신 뒤','점심 먹고 나서','저녁 먹고 30분 뒤','아이 재운 뒤','출근 전'];
const GHK_ACT=['운동복으로 갈아입기','매트 펴고 2분 스트레칭','스쿼트 10개','신발 신고 문밖으로','헬스장 가방 들고 나가기'];
const GHK_OB=[['너무 피곤해요','5분만 하고 멈춰도 성공으로 치기'],['시간이 없어요','최소 시간을 줄이거나 아침으로 옮기기'],['귀찮아서 미뤄요','운동복을 전날 밤 잘 보이는 곳에 두기'],['헬스장 가기 멀어요','집에서 하는 짧은 루틴을 하나 정해 두기'],['약속·야근이 잦아요','쉬는 기간이나 주 2번 최소 약속으로 바꾸기'],['휴대폰 보다가 놓쳐요','신호 시간에 폰 알람 맞추기']];
let GHK_EDIT=false;
function ghkSt(){ return LS.get('hook',null); }
function ghkDayMin(d){ return S.logs.filter(l => l.date===d).reduce((a,l) => a+(+l.dur||0),0); }
function ghkDays(H){ const t=today(); return Array.from({length:28},(_,i) => { const d=addDays(t,i-27), m=ghkDayMin(d); const wd=parseYmd(d).getDay(), plan=!(settings.days||[]).length||(settings.days||[]).includes(wd); return {d, m, st:d<H.start?'pre':m>=H.min?'ok':d===t?'td':plan?'no':'rest'}; }); }
function ghkStats(H){ const D=ghkDays(H); let st=0; for(let i=D.length-1;i>=0;i--){ const x=D[i]; if(x.st==='ok') st++; else if(x.st==='td'||x.st==='rest') continue; else break; }
  const R=D.slice(-15).filter(x => x.st==='ok'||x.st==='no'), rate=R.length?Math.round(R.filter(x => x.st==='ok').length/R.length*100):null; return {D, st, rate, n:R.length}; }
function ghkForm(H){ H=H||{cue:GHK_CUE[0],act:GHK_ACT[0],min:15}; const o=(L,v) => L.map(x => `<option${x===v?' selected':''}>${esc(x)}</option>`).join('')+`<option value=""${L.includes(v)?'':' selected'}>직접 적기</option>`;
  return `<div class="ghk-form"><label class="small">언제 (신호)<select id="ghkCue">${o(GHK_CUE,H.cue)}</select><input id="ghkCueT" placeholder="예: 샤워하기 전" value="${GHK_CUE.includes(H.cue)?'':esc(H.cue)}" ${GHK_CUE.includes(H.cue)?'hidden':''}></label>
    <label class="small">첫 행동 (2분이면 되는 것)<select id="ghkAct">${o(GHK_ACT,H.act)}</select><input id="ghkActT" placeholder="예: 덤벨 들기" value="${GHK_ACT.includes(H.act)?'':esc(H.act)}" ${GHK_ACT.includes(H.act)?'hidden':''}></label>
    <label class="small">최소 운동 시간 <b id="ghkMinV">${H.min}분</b><input type="range" id="ghkMin" min="5" max="40" step="5" value="${H.min}"></label>
    <div class="row" style="gap:6px"><button class="btn primary" data-ghk="save">약속 정하기</button>${ghkSt()?'<button class="btn" data-ghk="cancel">닫기</button>':''}</div></div>`; }
function ghkCardHtml(){ const H=ghkSt(); if(!H&&S.logs.length<2&&!GHK_EDIT) return '';
  let body;
  if(!H||GHK_EDIT) body=`<p class="small muted" style="margin:0 0 8px">"언제 하면 무엇부터" 정해 두면 의지보다 습관이 먼저 움직여요. 처음엔 작게 시작해요.</p>${ghkForm(H)}`;
  else { const S0=ghkStats(H), msg=S0.n<7?'일주일만 지켜보고 약속을 다듬어요.':S0.rate<50?`최근 2주 성공률 ${S0.rate}%예요. 최소 시간을 ${Math.max(5,H.min-5)}분으로 줄이거나 신호를 바꿔 봐요.`:S0.rate>=85?`최근 2주 성공률 ${S0.rate}%! 최소 시간을 ${Math.min(40,H.min+5)}분으로 늘려도 좋아요.`:`최근 2주 성공률 ${S0.rate}%. 이대로 꾸준히 가요.`;
    const adj=S0.n>=7&&(S0.rate<50||S0.rate>=85)?`<button class="btn sm" data-ghkmin="${S0.rate<50?Math.max(5,H.min-5):Math.min(40,H.min+5)}">${S0.rate<50?'줄이기':'늘리기'}</button>`:'';
    body=`<div class="ghk-promise"><span>🔔 <b>${esc(H.cue)}</b></span><span>👟 <b>${esc(H.act)}</b>부터</span><span>⏱ 최소 <b>${H.min}분</b></span></div>
      <div class="ghk-grid">${S0.D.map(x => `<i class="${x.st}" title="${x.d} · ${x.m}분"></i>`).join('')}</div>
      <div class="ghk-stat"><b>${S0.st}일</b> 연속 <span class="small muted">· ${msg}</span> ${adj}</div>
      <div class="ghk-ob"><span class="small muted">걸림돌이 있나요?</span>${GHK_OB.map((o,i) => `<button class="chip${(H.obst||[]).some(x => x.b===o[0])?' on':''}" data-ghkob="${i}">${esc(o[0])}</button>`).join('')}</div>
      ${(H.obst||[]).length?`<ul class="ghk-fix">${H.obst.map(x => `<li><b>${esc(x.b)}</b> → ${esc(x.f)}</li>`).join('')}</ul>`:''}`; }
  return `<div class="card ghk-card"><div class="spread"><h2>운동 습관 만들기 ${tip('운동을 의지로 버티기보다 "신호 → 첫 행동 → 작은 성공"을 되풀이하면 습관이 돼요. 칸은 그날 운동 기록(몸 풀기·인터벌 포함) 시간을 더해 최소 시간을 넘으면 초록이에요. 운동 계획에 없는 요일은 쉬는 날로 쳐서 연속이 끊기지 않아요. 오늘은 아직 테두리만 보여요. 성공률이 낮으면 줄이고, 높으면 조금씩 늘려요.')}</h2>${H&&!GHK_EDIT?'<button class="btn sm" data-ghk="edit">고치기</button>':''}</div>${body}</div>`; }
function ghkRedraw(){ const c=$('.ghk-card'), h=ghkCardHtml(); if(!c) return; if(!h) return c.remove(); const n=document.createElement('div'); n.innerHTML=h; c.replaceWith(n.firstElementChild); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-ghk],[data-ghkob],[data-ghkmin]'); if(!b||!b.closest('.ghk-card')) return; const H=ghkSt();
  if(b.dataset.ghk==='edit'){ GHK_EDIT=true; return ghkRedraw(); }
  if(b.dataset.ghk==='cancel'){ GHK_EDIT=false; return ghkRedraw(); }
  if(b.dataset.ghk==='save'){ const cue=($('#ghkCue').value||($('#ghkCueT').value||'').trim()).slice(0,30), act=($('#ghkAct').value||($('#ghkActT').value||'').trim()).slice(0,30), min=+$('#ghkMin').value||15;
    if(!cue||!act) return toast('신호와 첫 행동을 적어 주세요'); const nw={...(H||{}), cue, act, min, start:H&&H.start||today(), obst:(H&&H.obst)||[]}; if(H&&(H.cue!==cue||H.act!==act)) nw.start=today();
    LS.set('hook',nw); GHK_EDIT=false; toast('약속을 정했어요. 오늘부터 세어요'); return ghkRedraw(); }
  if(b.dataset.ghkmin&&H){ H.min=+b.dataset.ghkmin; LS.set('hook',H); toast(`최소 시간을 ${H.min}분으로 바꿨어요`); return ghkRedraw(); }
  if(b.dataset.ghkob&&H){ const o=GHK_OB[+b.dataset.ghkob]; H.obst=H.obst||[]; const i=H.obst.findIndex(x => x.b===o[0]); if(i>=0) H.obst.splice(i,1); else H.obst.push({b:o[0], f:o[1]}); H.obst=H.obst.slice(-6); LS.set('hook',H); return ghkRedraw(); } });
document.addEventListener('change', ev => { const id=ev.target.id; if(id==='ghkCue'||id==='ghkAct'){ const t=$('#'+id+'T'); if(t) t.hidden=!!ev.target.value; } });
document.addEventListener('input', ev => { if(ev.target.id==='ghkMin'){ const v=$('#ghkMinV'); if(v) v.textContent=ev.target.value+'분'; } });
window.__ghk={st:ghkSt, stats:ghkStats, html:ghkCardHtml};
/* ---------- 운동 전 건강 체크: 질문 8개(예/아니요) 답하면 안전하게 시작해도 되는지·의사와 상의할 점, 1년마다 다시. gym.hcq {a[8] 0/1, at}, 답하는 중엔 HCQ_P 메모리 */
const HCQ_Q=[
 ['의사에게 심장 질환이나 고혈압이 있다는 말을 들은 적이 있나요?','심장·혈압 문제는 운동 강도를 정할 때 꼭 의사와 상의해요. 숨이 살짝 찰 정도로 시작해요.'],
 ['쉬고 있을 때나 일상·운동 중에 가슴이 아프거나 조인 적이 있나요?','가슴 통증은 운동 전에 먼저 진료를 받아요. 운동 중 생기면 바로 멈춰요.'],
 ['지난 1년 사이 어지러워 휘청이거나 정신을 잃은 적이 있나요?','어지럼은 원인을 먼저 확인해요. 균형 동작은 벽 옆에서, 일어날 땐 천천히.'],
 ['심장·혈압 말고 다른 만성 질환(당뇨, 천식·폐 질환 등)을 진단받았나요?','질환에 따라 조심할 점이 달라요(당뇨는 저혈당, 천식은 흡입기 챙기기 등). 의사와 상의해요.'],
 ['만성 질환 때문에 꾸준히 먹는 처방약이 있나요?','어떤 약은 심박·혈압·균형에 영향을 줘요. 심박 구간이 평소와 다를 수 있어요.'],
 ['운동하면 더 나빠질 수 있는 뼈·관절·근육 문제가 지난 1년 안에 있었나요?','아픈 부위는 오늘 탭의 "아픈 곳" 설정으로 빼고, 기록 탭 "부상 회복 일지"로 지켜봐요.'],
 ['의사가 "전문가가 지켜볼 때만 운동하라"고 한 적이 있나요?','그 말을 따라 처음에는 트레이너나 재활 전문가와 함께 해요.'],
 ['지금 임신 중이거나 출산한 지 6개월이 안 됐나요?','배를 바닥에 대거나 오래 똑바로 눕는 동작, 숨을 참는 동작은 피하고 담당 의사와 상의해요.']];
var HCQ_P=null;
function hcqSt(){ return LS.get('hcq',null); }
/* ---------- 헬스장 첫 4주 길잡이: 주마다 할 일(기록으로 저절로 체크 + 직접 체크)·헬스장 예절, 주를 마치면 포인트. gym.gfw {start,man{id:1},paid{w:1},hide} ---------- */
const GFW_W=[['익숙해지기','기구 위치를 익히고 몸을 길들여요',[['tour','m','헬스장 한 바퀴 돌며 기구 위치 익히기'],['n3','a','이번 주 운동 3번'],['warm','m','러닝머신·자전거로 10분 몸 데우기'],['mach','a','머신 동작 3가지 해 보기'],['kg','a','든 무게를 기록에 남기기']]],
  ['기본 동작','큰 동작 하나를 제대로 배워요',[['big','a','스쿼트·벤치프레스·로우 중 하나 해 보기'],['n3','a','이번 주 운동 3번'],['demo','m','동작 화면의 3D 시범 보고 따라 하기'],['rest','m','세트 사이 쉬는 시간 재 보기']]],
  ['조금씩 올리기','지난주보다 아주 조금만 더 해요',[['pr','a','한 동작 무게나 횟수 늘리기(신기록)'],['n3','a','이번 주 운동 3번'],['cool','m','끝나고 스트레칭 5분']]],
  ['내 루틴 만들기','이제 혼자서도 이어 갈 수 있어요',[['rt','a','자주 하는 동작을 내 루틴으로 저장'],['n3','a','이번 주 운동 3번'],['cmp','m','기록 탭에서 처음 무게와 지금 비교해 보기']]]];
const GFW_ETQ=['쓴 기구·의자는 수건으로 닦아요','다 쓴 덤벨·원판은 제자리에','세트 사이 쉴 때 기구를 오래 차지하지 않아요(휴대폰은 잠깐만)','다른 사람이 쓰는 기구는 "몇 세트 남으셨어요?"라고 물어요','거울 앞 바로 앞자리는 비켜 서요','무거운 무게는 혼자 들지 말고 안전바를 걸어요','원판은 양쪽에 똑같이, 바 끝에 클립(고정 장치)을 채워요','덤벨을 바닥에 던지듯 떨어뜨리지 않아요','물병·수건을 챙기고, 실내화나 깨끗한 운동화를 신어요','처음엔 트레이너에게 기구 쓰는 법을 물어봐도 괜찮아요'];
function gfwSt(){ return Object.assign({start:null,man:{},paid:{},hide:0}, LS.get('gfw',{})); }
function gfwAuto(id,from,to){ const L=S.logs.filter(l => l.date>=from&&l.date<=to&&l.type!=='test');
  if(id==='n3') return new Set(L.map(l => l.date)).size>=3;
  if(id==='kg') return L.some(l => (l.items||[]).some(it => (it.sets||[]).some(x => +x.kg>0)));
  if(id==='mach') return new Set(L.flatMap(l => (l.items||[]).map(it => it.k)).filter(k => EXK[k]&&EXK[k].t===3)).size>=3;
  if(id==='big') return L.some(l => (l.items||[]).some(it => /^(squatbb|smithsq|goblet|benchbb|dbbench|chestpress|dbrow|bbrow)$/.test(it.k)));
  if(id==='pr'){ try{ return prEvents().some(p => p.d>=from&&p.d<=to); }catch(e){ return false; } }
  if(id==='rt') return (S.routines||[]).length>0;
  return false; }
function gfwData(){ const G=gfwSt(); if(!G.start) return null; const t=today(), wi=Math.floor((parseYmd(t)-parseYmd(G.start))/864e5/7);
  return GFW_W.map((w,i) => { const from=addDays(G.start,i*7), to=addDays(G.start,i*7+6), items=w[2].map(([id,kind,txt]) => ({id,kind,txt,key:`${i}:${id}`,ok:kind==='a'?(i<=wi&&gfwAuto(id,from,to<t?to:t)):!!G.man[`${i}:${id}`]}));
    return {i,name:w[0],sub:w[1],from,to,items,done:items.every(x => x.ok),cur:i===Math.min(3,Math.max(0,wi)),past:i<wi}; }); }
function gfwCardHtml(){ const G=gfwSt(); if(G.hide) return ''; if(!G.start&&+settings.tier!==3) return '';
  const head=`<div class="spread"><h2>🏋️ 헬스장 첫 4주 길잡이 ${tip('헬스장을 처음 다닐 때 4주 동안 할 일을 주마다 나눠 두었어요. 운동 기록으로 알 수 있는 것(초록 자동)은 저절로 체크되고, 나머지는 직접 눌러요. 한 주를 다 채우면 누크 포인트 10점을 받아요. 아래에 헬스장 예절도 모아 두었어요.')}</h2><button class="btn sm ghost" data-gfw="hide" aria-label="숨기기">숨기기</button></div>`;
  if(!G.start) return `<div class="card gfw-card">${head}<p class="small" style="margin:4px 0 8px">헬스장을 막 시작했나요? 4주 동안 할 일을 하나씩 짚어 드릴게요.</p><button class="btn sm primary" data-gfw="start">오늘부터 시작</button>${gfwEtq()}</div>`;
  const W=gfwData(), all=W.every(w => w.done), wi=W.findIndex(w => w.cur);
  return `<div class="card gfw-card">${head}
    <div class="gfw-steps">${W.map(w => `<span class="${w.done?'ok':''}${w.cur?' on':''}">${w.done?'✓':w.i+1}주</span>`).join('')}</div>
    ${all?`<p class="small gfw-done">🎉 4주를 모두 마쳤어요! 이제 헬스장이 내 공간이에요. 이 카드는 숨겨도 돼요.</p>`:''}
    ${W.map(w => `<details class="gfw-w"${w.cur||(!all&&w.i===wi)?' open':''}><summary><b>${w.i+1}주 · ${w.name}</b><small>${w.from.slice(5).replace('-','.')}~${w.to.slice(5).replace('-','.')} · ${w.items.filter(x => x.ok).length}/${w.items.length}</small></summary><p class="small muted" style="margin:4px 0 6px">${w.sub}</p>
      ${w.items.map(x => x.kind==='a'?`<div class="gfw-it ${x.ok?'ok':''}"><i>${x.ok?'✓':'○'}</i><span>${x.txt}</span><em>자동</em></div>`:`<button class="gfw-it ${x.ok?'ok':''}" data-gfwck="${x.key}"><i>${x.ok?'✓':'○'}</i><span>${x.txt}</span></button>`).join('')}</details>`).join('')}
    ${gfwEtq()}</div>`; }
function gfwEtq(){ return `<details class="gfw-w"><summary><b>🤝 헬스장 예절 ${GFW_ETQ.length}가지</b></summary><ol class="small gfw-etq">${GFW_ETQ.map(x => `<li>${x}</li>`).join('')}</ol></details>`; }
function gfwRedraw(){ const el=document.querySelector('.gfw-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=gfwCardHtml(); if(w.firstElementChild) el.replaceWith(w.firstElementChild); else el.remove(); }
function gfwPay(){ const G=gfwSt(), W=gfwData(); if(!W) return; let n=0; W.forEach(w => { if(w.done&&!G.paid[w.i]){ G.paid[w.i]=1; n++; } }); if(n){ LS.set('gfw',G); wkgPoints(10*n); toast(`${n>1?`${n}주`:'한 주'}를 마쳤어요! 누크 포인트 +${10*n}`); } }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-gfw]'); if(b){ const a=b.dataset.gfw, G=gfwSt();
    if(a==='start'){ G.start=today(); LS.set('gfw',G); toast('4주 길잡이를 시작했어요. 이번 주 할 일부터 해 봐요'); return gfwRedraw(); }
    if(a==='hide'){ if(b.dataset.sure!=='1'){ b.dataset.sure='1'; b.textContent='숨길까요?'; return; } G.hide=1; LS.set('gfw',G); return gfwRedraw(); } }
  const c=ev.target.closest('[data-gfwck]'); if(c){ const G=gfwSt(), k=c.dataset.gfwck; if(G.man[k]) delete G.man[k]; else G.man[k]=1; LS.set('gfw',G); gfwPay(); gfwRedraw(); } });
setTimeout(() => { try{ gfwPay(); }catch(e){} }, 1500);
window.__gfw={data:gfwData, st:gfwSt, html:gfwCardHtml, auto:gfwAuto};
function hcqCardHtml(){ const H=hcqSt(), t=today(), old=H&&H.at&&(parseYmd(t)-parseYmd(H.at))/864e5>365;
  const head=`<div class="spread"><h2>운동 전 건강 체크 ${tip('운동을 시작하거나 강도를 크게 올리기 전에 스스로 확인하는 질문이에요. 모두 "아니요"면 가볍게 시작해 차근차근 올려도 괜찮아요. 하나라도 "예"면 강도를 올리기 전에 의사와 상의해요. 진단이 아니라 스스로 살피는 점검이고, 답은 이 기기에만 저장돼요. 1년마다 또는 몸 상태가 바뀌면 다시 해요.')}</h2>${H&&!HCQ_P?`<button class="btn sm ghost" data-hcqre="1">다시 하기</button>`:''}</div>`;
  if(H&&!HCQ_P){ const yes=H.a.map((v,i) => v?i:-1).filter(i => i>=0);
    return `<div class="card hcq-card">${head}${!yes.length?`<p class="hcq-ok">✅ ${H.at} 체크: 모두 "아니요"예요. 가볍게 시작해서 조금씩 올려요.</p>`:`<p class="hcq-warn">⚠️ ${H.at} 체크에서 ${yes.length}개가 "예"였어요. 강도를 올리기 전에 의사와 상의해요.</p><ul class="hcq-tips">${yes.map(i => `<li>${HCQ_Q[i][1]}</li>`).join('')}</ul>`}
      ${old?'<p class="small" style="color:#FF9F0A;margin:6px 0 0">체크한 지 1년이 넘었어요. 다시 해 볼까요?</p>':''}<p class="small muted" style="margin:6px 0 0">운동 중 가슴 통증, 심한 숨참, 어지럼이 생기면 바로 멈추고 도움을 청해요.</p></div>`; }
  const P=HCQ_P||Array(HCQ_Q.length).fill(null), n=P.filter(v => v!=null).length;
  return `<div class="card hcq-card">${head}<p class="small muted" style="margin:0 0 8px">${H?'다시 답해 주세요.':'처음 한 번, 1분이면 돼요.'} ${n}/${HCQ_Q.length}</p>
    <ol class="hcq-list">${HCQ_Q.map((q,i) => `<li><span>${q[0]}</span><div class="seg"><button class="${P[i]===1?'on':''}" data-hcq="${i}:1">예</button><button class="${P[i]===0?'on':''}" data-hcq="${i}:0">아니요</button></div></li>`).join('')}</ol>
    <div class="row" style="gap:6px;margin-top:8px"><button class="btn primary" data-hcqsave="1" ${n<HCQ_Q.length?'disabled':''}>결과 보기</button>${H?'<button class="btn ghost" data-hcqcancel="1">취소</button>':''}</div></div>`; }
function hcqRedraw(){ const el=document.querySelector('.hcq-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=hcqCardHtml(); el.replaceWith(w.firstElementChild); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-hcq],[data-hcqsave],[data-hcqre],[data-hcqcancel]'); if(!b||!b.closest('.hcq-card')) return;
  if(b.dataset.hcq){ const [i,v]=b.dataset.hcq.split(':').map(Number); HCQ_P=HCQ_P||Array(HCQ_Q.length).fill(null); HCQ_P[i]=v; }
  else if(b.dataset.hcqre){ HCQ_P=Array(HCQ_Q.length).fill(null); }
  else if(b.dataset.hcqcancel){ HCQ_P=null; }
  else if(b.dataset.hcqsave){ if(!HCQ_P||HCQ_P.some(v => v==null)) return; LS.set('hcq',{a:HCQ_P.slice(), at:today()}); const y=HCQ_P.filter(Boolean).length; HCQ_P=null; toast(y?'"예"가 있어요. 아래 안내를 확인해요':'모두 "아니요"예요. 즐겁게 시작해요 💪'); }
  hcqRedraw(); });
window.__hcq={Q:HCQ_Q, st:hcqSt, html:hcqCardHtml};
function wciCardHtml(){ if(S.logs.length<3) return ''; const C=wciSt(), wk=isoWeek(today()), cur=C[wk], D=wciData(), full=WCI_Q.every((_,i) => WCI_P[i]);
  const ks=Object.keys(C).sort().slice(-8), hist=ks.map(k => ({k, v:C[k].a.reduce((x,y) => x+y,0)/C[k].a.length, rec:C[k].rec}));
  const dl=`<p class="small muted" style="margin:6px 0 0">지난 7일: 운동 ${D.n}일 · ${num(D.min)}분${D.r!=null?` · 훈련 부하 ${D.r.toFixed(2)}(${acwrZone(D.r).n})`:''}${D.sore?` · 뻐근한 날 ${D.sore}일`:''}</p>`;
  let body;
  if(cur && !WCI_P.edit){ const R=WCI_R[cur.rec]||WCI_R.keep;
    body=`<div class="wci-rec ${cur.rec}"><span class="wci-ic">${R[0]}</span><div class="grow"><b>이번 주: ${R[1]}</b><p class="small" style="margin:2px 0 0">${R[2]}</p></div></div>
      <div class="wci-ans">${WCI_Q.map((q,i) => `<span>${q[1]} ${q[2]} <b>${cur.a[i]}</b></span>`).join('')}</div>
      <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap">${cur.rec==='easy'?(cur.act?'<span class="small muted">✓ 이번 주 무게를 10% 낮췄어요</span>':'<button class="btn sm primary" data-wciact="deload">이번 주 무게 10% 낮추기</button>'):cur.rec==='push'?(cur.act?`<span class="small muted">✓ 운동 시간을 ${settings.minutes}분으로 늘렸어요</span>`:`<button class="btn sm primary" data-wciact="min">운동 시간 ${settings.minutes}→${Math.min(120,(+settings.minutes||45)+5)}분</button>`):''}<button class="btn sm ghost" data-wciedit="1">다시 답하기</button></div>`; }
  else body=WCI_Q.map((q,i) => `<div class="wci-q"><span class="wci-n">${q[1]} ${q[2]}</span><div class="wci-sc">${[1,2,3,4,5].map(v => `<button class="${WCI_P[i]===v?'on':''}" data-wciq="${i}:${v}" aria-label="${q[2]} ${v}">${v}</button>`).join('')}</div><small class="wci-lh"><span>${q[3]}</span><span>${q[4]}</span></small></div>`).join('')
    +`<div class="row" style="gap:6px;margin-top:8px"><button class="btn sm primary" data-wcisave="1" ${full?'':'disabled'}>다음 주 추천 보기</button>${cur?'<button class="btn sm ghost" data-wcix="1">취소</button>':''}</div>`;
  return `<div class="card wci-card"><h2>주간 점검 ${tip('한 주에 한 번, 몸·잠·마음·의욕을 1~5로 답하면 지난 7일 기록(운동한 날, 훈련 부하, 뻐근했던 날)과 함께 보고 이번 주를 가볍게 갈지, 그대로 갈지, 조금 더 할지 추천해요. 답은 이 기기에만 남아요.')}</h2>
    ${cur&&!WCI_P.edit?'':`<p class="small" style="margin:0 0 4px">${cur?'답을 고쳐요.':'이번 주 시작 전에 30초만 답해 주세요.'}</p>`}${body}${dl}
    ${hist.length>=2?`<div class="wci-hist" aria-label="최근 주 점수">${hist.map(h => `<i class="${h.rec}" style="height:${Math.round(h.v/5*100)}%" title="${h.k} 평균 ${h.v.toFixed(1)}"></i>`).join('')}</div><p class="small muted" style="margin:2px 0 0">최근 ${hist.length}주 평균 점수</p>`:''}</div>`; }
function wciRedraw(){ const el=document.querySelector('.wci-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=wciCardHtml(); const n=w.firstElementChild; if(n) el.replaceWith(n); }
document.addEventListener('click', ev => { const t=ev.target; let b;
  if((b=t.closest('[data-wciq]'))){ const [i,v]=b.dataset.wciq.split(':').map(Number); WCI_P[i]=WCI_P[i]===v?undefined:v; return wciRedraw(); }
  if(t.closest('[data-wciedit]')){ const cur=wciSt()[isoWeek(today())]; WCI_P={edit:1}; if(cur) cur.a.forEach((v,i) => WCI_P[i]=v); return wciRedraw(); }
  if(t.closest('[data-wcix]')){ WCI_P={}; return wciRedraw(); }
  if(t.closest('[data-wcisave]')){ if(!WCI_Q.every((_,i) => WCI_P[i])) return; const C=wciSt(), wk=isoWeek(today()), a=WCI_Q.map((_,i) => WCI_P[i]), rec=wciRec(a, wciData()), old=C[wk];
    C[wk]={a, rec, at:today(), act:old&&old.rec===rec?old.act:0}; const ks=Object.keys(C).sort(); while(ks.length>26) delete C[ks.shift()]; LS.set('wci', C); WCI_P={}; toast(`이번 주 추천: ${WCI_R[rec][1]}`); return wciRedraw(); }
  if((b=t.closest('[data-wciact]'))){ const C=wciSt(), wk=isoWeek(today()), cur=C[wk]; if(!cur) return;
    if(b.dataset.wciact==='deload'){ const from=addDays(today(),-13), ks=new Set(); S.logs.forEach(l => { if(l.date<from) return; (l.items||[]).forEach(it => { const e=EXK[it.k]; if(e && e.w) ks.add(it.k); }); });
      const d=LS.get('deload',{}); ks.forEach(k => d[k]=addDays(today(),6)); LS.set('deload', d); cur.act=1; LS.set('wci', C); toast(ks.size?`${ks.size}가지 동작의 추천 무게를 일주일 동안 10% 낮출게요`:'최근 2주 무게 동작이 없어요. 시간만 줄여도 좋아요'); }
    else if(b.dataset.wciact==='min'){ settings.minutes=Math.min(120,(+settings.minutes||45)+5); saveSettings(); cur.act=1; LS.set('wci', C); toast(`운동 시간을 ${settings.minutes}분으로 늘렸어요`); }
    return wciRedraw(); } });
window.__wci={st:wciSt, data:wciData, rec:wciRec, html:wciCardHtml};
/* ---------- 대회·기록 일지: 마라톤·트레일·수영·자전거·철인·등산 대회 등 나간(나갈) 대회를 모아요. 다가오는 대회 D-n·목표 기록·.ics, 지난 대회 완주 기록·페이스(거리 아는 종류)·종류별 최고 기록 🏆. gym.races [{id,d,k,n,t 초,goal 초,memo}] 60 ---------- */
const RC_K=[['run5','5km',5],['run10','10km',10],['half','하프 마라톤',21.0975],['full','풀 마라톤',42.195],['trail','트레일 러닝',0],['swim','수영',0],['bike','자전거',0],['tri','철인 3종',0],['hike','등산 대회',0],['etc','그 밖의 대회',0]];
const RCK=Object.fromEntries(RC_K.map(x => [x[0],x]));
let RC_EDIT=null, RC_OPEN=false;
function rcSec(v){ const p=String(v||'').trim().split(':').map(Number); if(!p.length||p.some(x => !isFinite(x)||x<0)||!String(v||'').trim()) return 0; return p.length===3?p[0]*3600+p[1]*60+p[2]:p.length===2?p[0]*60+p[1]:p[0]*60; }
function rcFmt(s){ s=Math.round(s); const h=Math.floor(s/3600), m=Math.floor(s%3600/60), x=s%60; return h?`${h}:${pad(m)}:${pad(x)}`:`${m}:${pad(x)}`; }
function rcPace(r){ const k=RCK[r.k]; return k&&k[2]&&r.t?`${rcFmt(r.t/k[2])}/km`:''; }
function rcBest(L){ const b={}; L.forEach(r => { if(r.t&&r.d<=today()&&(!b[r.k]||r.t<b[r.k].t)) b[r.k]=r; }); return b; }
function rcForm(r){ r=r||{k:'run10',d:addDays(today(),30)}; const fut=r.d>today();
  return `<div class="rc-f"><label>종류<select id="rcK">${RC_K.map(([k,n]) => `<option value="${k}"${k===r.k?' selected':''}>${n}</option>`).join('')}</select></label><label>날짜<input type="date" id="rcD" value="${r.d}"></label>
    <label class="w2">대회 이름<input type="text" id="rcN" maxlength="30" placeholder="예: 서울 하프 마라톤" value="${esc(r.n||'')}"></label>
    <label>완주 기록<input type="text" id="rcT" inputmode="numeric" placeholder="1:52:30" value="${r.t?rcFmt(r.t):''}"></label><label>목표 기록<input type="text" id="rcG" inputmode="numeric" placeholder="2:00:00" value="${r.goal?rcFmt(r.goal):''}"></label>
    <label class="w2">메모<input type="text" id="rcM" maxlength="60" placeholder="날씨·컨디션·다음에 바꿀 점" value="${esc(r.memo||'')}"></label>
    <div class="w2 row" style="gap:6px;justify-content:flex-end"><button class="btn sm" data-rc="cancel">취소</button><button class="btn sm primary" data-rc="save">${RC_EDIT?'고치기':'넣기'}</button></div></div>`; }
/* ---------- 운동 약속: 친구·가족과 함께 운동할 날 잡기, 초대 글·캘린더 파일, 지난 약속 지켰는지와 함께한 사람. gym.mtp {list[{id,d,tm,who,place,k,st ok|no,at}] 60} ---------- */
const MTP_K=[['gym','🏋️','헬스'],['run','🏃','러닝'],['walk','🚶','걷기'],['hike','⛰️','등산'],['bike','🚲','자전거'],['swim','🏊','수영'],['ball','🏸','구기'],['yoga','🧘','요가·필라테스'],['etc','✨','그 밖의 운동']];
let MTP_OPEN=false, MTP_EDIT=null, MTP_DEL=null;
function mtpList(){ return (LS.get('mtp',{list:[]}).list)||[]; }
function mtpSave(L){ L.sort((a,b) => (a.d+a.tm)<(b.d+b.tm)?-1:1); while(L.length>60) L.shift(); LS.set('mtp',{list:L}); }
function mtpK(k){ return MTP_K.find(x => x[0]===k)||MTP_K[MTP_K.length-1]; }
function mtpNextDay(){ const ds=(settings.days||[]).map(Number); for(let i=1;i<=7;i++){ const d=addDays(today(),i); if(!ds.length||ds.includes(parseYmd(d).getDay())) return d; } return addDays(today(),1); }
function mtpLogged(d){ return (S.logs||[]).some(l => l.date===d&&l.type!=='test'); }
function mtpStats(L){ const past=L.filter(x => x.st), ok=past.filter(x => x.st==='ok'), who={};
  ok.forEach(x => String(x.who||'').split(/[,·、]/).map(w => w.trim()).filter(Boolean).forEach(w => who[w]=(who[w]||0)+1));
  const ym=today().slice(0,7); return {n:past.length, ok:ok.length, pct:past.length?Math.round(ok.length/past.length*100):0, who:Object.entries(who).sort((a,b) => b[1]-a[1]).slice(0,4), month:L.filter(x => x.d.slice(0,7)===ym).length}; }
function mtpInvite(x){ const K=mtpK(x.k); return `[누크 운동 약속] ${fmtDay(x.d)}${x.tm?` ${x.tm}`:''}${x.place?` · ${x.place}`:''} · ${K[2]} 같이 해요! ${K[1]}`; }
function mtpForm(x){ x=x||{d:mtpNextDay(),tm:settings.time||'19:00',k:'gym'};
  return `<div class="rc-f"><label>날짜<input type="date" id="mtpD" value="${x.d}"></label><label>시각<input type="time" id="mtpT" value="${esc(x.tm||'')}"></label>
    <label class="w2">함께할 사람<input type="text" id="mtpW" maxlength="30" placeholder="예: 민지, 회사 동기" value="${esc(x.who||'')}"></label>
    <label>운동<select id="mtpK">${MTP_K.map(k => `<option value="${k[0]}"${k[0]===x.k?' selected':''}>${k[1]} ${k[2]}</option>`).join('')}</select></label><label>장소<input type="text" id="mtpP" maxlength="24" placeholder="예: 한강 반포" value="${esc(x.place||'')}"></label>
    <div class="row w2" style="gap:6px;justify-content:flex-end"><button class="btn sm ghost" data-mtp="cancel">취소</button><button class="btn sm primary" data-mtp="save">저장</button></div></div>`; }
function mtpCardHtml(){ const L=mtpList(), t=today(), up=L.filter(x => x.d>=t&&!x.st), wait=L.filter(x => x.d<t&&!x.st).reverse(), done=L.filter(x => x.st).reverse(), St=mtpStats(L), ed=MTP_EDIT?L.find(x => x.id===MTP_EDIT):null;
  const dd=d => { const n=Math.round((parseYmd(d)-parseYmd(t))/864e5); return n===0?'오늘':n===1?'내일':`D-${n}`; };
  const head=`<div class="spread"><h2>🤝 운동 약속 ${tip('친구·가족·동료와 함께 운동할 날을 잡아 둬요. 초대 글을 보내거나 캘린더 파일(.ics, 2시간 전 알림)로 넣을 수 있어요. 약속한 날이 지나면 했는지 눌러 남겨요. 그날 운동 기록이 있으면 알려 드려요. 함께한 사람과 약속 지킨 비율이 쌓여요. 누군가와 약속하면 혼자보다 운동을 덜 거르게 된다는 연구가 많아요.')}</h2>${MTP_OPEN||MTP_EDIT?'':'<button class="btn sm" data-mtp="new">+ 약속</button>'}</div>`;
  const row=(x,kind) => { const K=mtpK(x.k), del=MTP_DEL===x.id;
    return `<div class="mtp-r ${kind}"><div class="mtp-i">${K[1]}</div><div class="grow"><b>${fmtDay(x.d)}${x.tm?` ${esc(x.tm)}`:''}</b><small>${esc(K[2])}${x.who?` · ${esc(x.who)}`:''}${x.place?` · ${esc(x.place)}`:''}</small></div>
      ${kind==='up'?`<span class="mtp-dd${x.d===t?' now':''}">${dd(x.d)}</span><div class="mtp-b"><button class="btn sm ghost" data-mtp="inv" data-id="${x.id}" title="초대 글 보내기">💬</button><button class="btn sm ghost" data-mtp="ics" data-id="${x.id}" title="캘린더에 넣기">📅</button><button class="btn sm ghost" data-mtp="edit" data-id="${x.id}">고치기</button><button class="btn sm ghost" data-mtp="del" data-id="${x.id}">${del?'한 번 더':'✕'}</button></div>`
      :kind==='wait'?`<div class="mtp-b">${mtpLogged(x.d)?'<span class="small mtp-lg">그날 기록 있음</span>':''}<button class="btn sm primary" data-mtp="ok" data-id="${x.id}">✓ 했어요</button><button class="btn sm ghost" data-mtp="no" data-id="${x.id}">못 했어요</button></div>`
      :`<span class="mtp-st ${x.st}">${x.st==='ok'?'✓ 함께함':'✗ 못 함'}</span><button class="btn sm ghost" data-mtp="undo" data-id="${x.id}" aria-label="되돌리기">↺</button>`}</div>`; };
  return `<div class="card mtp-card">${head}${MTP_OPEN||MTP_EDIT?mtpForm(ed):''}
    ${St.n?`<div class="mtp-sum"><div><b>${St.ok}<small>/${St.n}</small></b><span>지킨 약속 ${St.pct}%</span></div><div><b>${St.month}</b><span>이달 약속</span></div>${St.who.length?`<div class="mtp-who">${St.who.map(([w,n]) => `<span>${esc(w)} <b>${n}</b></span>`).join('')}</div>`:''}</div>`:''}
    ${wait.length?`<div class="small muted rc-h">함께했나요?</div>${wait.slice(0,5).map(x => row(x,'wait')).join('')}`:''}
    ${up.length?`<div class="small muted rc-h">다가오는 약속</div>${up.slice(0,6).map(x => row(x,'up')).join('')}`:''}
    ${done.length?`<details class="mtp-old"><summary class="small muted">지난 약속 ${done.length}</summary>${done.slice(0,10).map(x => row(x,'done')).join('')}</details>`:''}
    ${!L.length&&!MTP_OPEN?'<p class="small muted" style="margin:4px 0 0">함께 운동할 사람과 날을 잡아 두면 덜 거르게 돼요. [+ 약속]을 눌러 시작해요.</p>':''}</div>`; }
function mtpRedraw(){ const el=document.querySelector('.mtp-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=mtpCardHtml(); el.replaceWith(w.firstElementChild); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-mtp]'); if(!b||!b.closest('.mtp-card')) return; const a=b.dataset.mtp, id=b.dataset.id, L=mtpList(), x=L.find(r => r.id===id);
  if(a!=='del') MTP_DEL=null;
  if(a==='new'){ MTP_OPEN=true; MTP_EDIT=null; return mtpRedraw(); } if(a==='cancel'){ MTP_OPEN=false; MTP_EDIT=null; return mtpRedraw(); } if(a==='edit'){ MTP_EDIT=id; MTP_OPEN=false; return mtpRedraw(); }
  if(a==='save'){ const d=($('#mtpD')||{}).value; if(!/^\d{4}-\d\d-\d\d$/.test(d||'')) return toast('날짜를 골라 주세요'); const r={d, tm:($('#mtpT')||{}).value||'', who:(($('#mtpW')||{}).value||'').trim().slice(0,30), place:(($('#mtpP')||{}).value||'').trim().slice(0,24), k:($('#mtpK')||{}).value||'gym'};
    if(MTP_EDIT){ const o=L.find(q => q.id===MTP_EDIT); if(o) Object.assign(o,r); } else L.push(Object.assign({id:uid(), st:null, at:Date.now()}, r));
    mtpSave(L); MTP_OPEN=false; MTP_EDIT=null; toast(r.d<today()?'지난 약속으로 적었어요':`${fmtDay(r.d)} 약속을 잡았어요`); return mtpRedraw(); }
  if(!x) return;
  if(a==='inv') return shareText(mtpInvite(x));
  if(a==='ics'){ const K=mtpK(x.k), st=x.tm||settings.time||'19:00', [h,m]=st.split(':').map(Number), e=`${String(Math.min(23,h+1)).padStart(2,'0')}:${String(m||0).padStart(2,'0')}`;
    NL.download(`운동약속-${x.d}.ics`, NL.toICS([{id:'gym-meet-'+x.id, title:`${K[2]}${x.who?` · ${x.who}`:''}`, start:`${x.d}T${st}`, end:`${x.d}T${e}`, alarm:120, note:`누크 운동 약속${x.place?` · ${x.place}`:''}`}], '블레스 누크 운동방')); return toast('.ics 파일을 받았어요. 캘린더 앱에서 열어 주세요'); }
  if(a==='del'){ if(MTP_DEL!==id){ MTP_DEL=id; return mtpRedraw(); } MTP_DEL=null; mtpSave(L.filter(r => r.id!==id)); return mtpRedraw(); }
  if(a==='ok'||a==='no'){ x.st=a; x.sd=today(); mtpSave(L); if(a==='ok'){ const P=LS.get('mtpPaid',{}); if(!P[today()]){ P[today()]=1; const ks=Object.keys(P).sort(); while(ks.length>30) delete P[ks.shift()]; LS.set('mtpPaid',P); wkgPoints(2); toast('약속을 지켰어요! 누크 포인트 +2'); } else toast('잘했어요! 👏'); } return mtpRedraw(); }
  if(a==='undo'){ x.st=null; mtpSave(L); return mtpRedraw(); } });
window.__mtp={list:mtpList, stats:mtpStats, invite:mtpInvite, html:mtpCardHtml};
function rcCardHtml(){ const L=LS.get('races',[]).slice().sort((a,b) => a.d<b.d?-1:1), t=today(), up=L.filter(r => r.d>=t&&!r.t), past=L.filter(r => r.d<t||r.t).reverse(), B=rcBest(L), ed=RC_EDIT?L.find(r => r.id===RC_EDIT):null;
  const head=`<div class="spread"><h2>대회·기록 일지 ${tip('마라톤·트레일·수영·자전거·철인·등산 대회처럼 나갈 대회와 다녀온 대회를 모아요. 다가오는 대회는 남은 날과 목표 기록을 보여 주고 캘린더 파일(.ics)로 넣을 수 있어요. 다녀온 대회에 완주 기록을 적으면 거리를 아는 종목은 1km 페이스를, 종류마다 가장 좋은 기록에 🏆를 붙여요. 기록은 1:52:30처럼 적어요.')}</h2>${RC_OPEN||RC_EDIT?'':'<button class="btn sm" data-rc="new">+ 대회</button>'}</div>`;
  if(!L.length&&!RC_OPEN) return `<div class="card rc-card">${head}<p class="small muted" style="margin:0">나갈 대회나 다녀온 대회를 넣으면 기록과 최고 기록을 모아 줘요.</p></div>`;
  const best=Object.values(B), row=r => { const k=RCK[r.k]||RC_K[9], dd=Math.round((parseYmd(r.d)-parseYmd(t))/864e5), pb=B[r.k]&&B[r.k].id===r.id, gd=r.t&&r.goal?r.t-r.goal:null;
    return `<div class="rc-r${r.d>=t&&!r.t?' up':''}"><div class="rc-d">${r.d>=t&&!r.t?`<b>${dd?`D-${dd}`:'D-day'}</b>`:`<b>${r.d.slice(2).replace(/-/g,'.')}</b>`}<small>${esc(k[1])}</small></div>
      <div class="rc-t"><span>${pb?'🏆 ':''}${esc(r.n||k[1])}</span><small>${r.t?`${rcFmt(r.t)}${rcPace(r)?` · ${rcPace(r)}`:''}${gd!=null?` · 목표보다 ${gd<=0?`${rcFmt(-gd)} 빨리 ✓`:`${rcFmt(gd)} 늦게`}`:''}`:r.goal?`목표 ${rcFmt(r.goal)}${k[2]?` (${rcFmt(r.goal/k[2])}/km)`:''}`:r.d<t?'완주 기록을 적어 주세요':'목표 기록을 정해 보세요'}${r.memo?` · ${esc(r.memo)}`:''}</small></div>
      <div class="rc-b">${r.d>=t&&!r.t?`<button class="btn sm ghost" data-rc="ics" data-id="${r.id}" title="캘린더에 넣기">📅</button>`:''}<button class="btn sm ghost" data-rc="edit" data-id="${r.id}">고치기</button><button class="btn sm ghost" data-rc="del" data-id="${r.id}" aria-label="지우기">✕</button></div></div>`; };
  return `<div class="card rc-card">${head}${RC_OPEN||RC_EDIT?rcForm(ed):''}
    ${best.length?`<div class="rc-pb">${best.map(r => `<span>🏆 ${esc(RCK[r.k][1])} <b>${rcFmt(r.t)}</b></span>`).join('')}</div>`:''}
    ${up.length?`<div class="small muted rc-h">다가오는 대회</div>${up.map(row).join('')}`:''}${past.length?`<div class="small muted rc-h">다녀온 대회 ${past.length}</div>${past.slice(0,8).map(row).join('')}`:''}</div>`; }
function rcRedraw(){ const el=document.querySelector('.rc-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=rcCardHtml(); el.replaceWith(w.firstElementChild); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-rc]'); if(!b) return; const a=b.dataset.rc, id=b.dataset.id;
  if(a==='new'){ RC_OPEN=true; RC_EDIT=null; return rcRedraw(); }
  if(a==='cancel'){ RC_OPEN=false; RC_EDIT=null; return rcRedraw(); }
  if(a==='edit'){ RC_EDIT=id; RC_OPEN=false; return rcRedraw(); }
  if(a==='save'){ const d=$('#rcD').value, n=$('#rcN').value.trim(), tv=$('#rcT').value, gv=$('#rcG').value, T=rcSec(tv), G=rcSec(gv); if(!/^\d{4}-\d{2}-\d{2}$/.test(d)) return toast('날짜를 골라 주세요');
    if((tv.trim()&&!T)||(gv.trim()&&!G)) return toast('기록은 1:52:30처럼 적어 주세요'); if(T&&d>today()) return toast('완주 기록은 대회 날이 지나야 적을 수 있어요');
    const L=LS.get('races',[]), r={id:RC_EDIT||uid(), d, k:$('#rcK').value, n, t:T||0, goal:G||0, memo:$('#rcM').value.trim()}, i=L.findIndex(x => x.id===r.id);
    const isPB=T&&!L.some(x => x.id!==r.id&&x.k===r.k&&x.t&&x.t<=T)&&L.some(x => x.id!==r.id&&x.k===r.k&&x.t); if(i>=0) L[i]=r; else L.push(r); LS.set('races', L.slice(-60)); RC_OPEN=false; RC_EDIT=null; rcRedraw();
    return toast(isPB?`🏆 ${RCK[r.k][1]} 최고 기록이에요!`:i>=0?'고쳤어요':'대회를 넣었어요'); }
  if(a==='ics'){ const r=LS.get('races',[]).find(x => x.id===id); if(!r) return; const nm=r.n||RCK[r.k][1]; NL.download(`대회-${r.d}.ics`, NL.toICS([{id:'gym-race-'+r.id, title:`대회: ${nm}`, start:`${r.d}T07:00`, end:`${r.d}T12:00`, alarm:1440, note:`${RCK[r.k][1]}${r.goal?` · 목표 ${rcFmt(r.goal)}`:''}`}], '블레스 누크 운동방')); return toast('.ics 파일을 받았어요. 캘린더 앱에서 열어 주세요'); }
  if(a==='del'){ if(b.dataset.sure!=='1'){ b.dataset.sure='1'; b.textContent='지울까요?'; return; } LS.set('races', LS.get('races',[]).filter(x => x.id!==id)); rcRedraw(); } });
window.__rc={sec:rcSec, fmt:rcFmt, best:rcBest, html:rcCardHtml};
/* ---------- 등산 계획: 거리·오르막으로 걸리는 시간(나이스미스 어림 × 내 보정)·돌아설 시각·물·간식·챙길 것. gym.hkp {km,up,mode,pack,start,pace,hot,sun,hist} ---------- */
const HKP_SUN=['17:41','18:13','18:41','19:07','19:32','19:56','19:54','19:30','18:52','18:12','17:35','17:20'];
const HKP_PACE={slow:['천천히',1.25],mid:['보통',1],fast:['빠르게',.85]};
function hkpNum(v){ const n=parseFloat(v); return isFinite(n)?n:0; }
function hkpSt(){ const h=LS.get('hkp',{}); return Object.assign({km:8,up:600,mode:'ob',pack:5,start:'08:00',pace:'mid',hot:0,sun:'',hist:[]},h); }
function hkpMin(t){ const m=/^(\d{1,2}):(\d{2})$/.exec(t||''); return m?(+m[1])*60+(+m[2]):null; }
function hkpHm(m){ m=Math.round(m); const d=Math.floor(m/1440); m=((m%1440)+1440)%1440; return `${d>0?'다음 날 ':''}${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`; }
function hkpDur(m){ m=Math.round(m); return m>=60?`${Math.floor(m/60)}시간${m%60?` ${m%60}분`:''}`:`${m}분`; }
function hkpFactor(st){ const H=(st.hist||[]).filter(x => x.plan>0&&x.act>0).slice(0,5); if(H.length<1) return {f:1,n:0}; const f=H.reduce((a,x) => a+x.act/x.plan,0)/H.length; return {f:Math.min(1.6,Math.max(.6,f)),n:H.length}; }
function hkpCalc(st){ const km=Math.max(0,hkpNum(st.km)), up=Math.max(0,hkpNum(st.up)), pk=Math.max(0,hkpNum(st.pack)), P=HKP_PACE[st.pace]||HKP_PACE.mid, F=hkpFactor(st), mult=P[1]*F.f*(1+Math.max(0,pk-5)*.01);
  const goUp=(st.mode==='ob'?km/2:km*.55)/4*60+up/600*60, goDn=(st.mode==='ob'?km/2:km*.45)/4*60+up/1000*30;
  const move=(goUp+goDn)*mult, rest=Math.floor(move/60)*10, tot=move+rest, start=hkpMin(st.start)||480, sun=hkpMin(st.sun)||hkpMin(HKP_SUN[new Date().getMonth()]), end=start+tot;
  const turn=st.mode==='ob'?sun-30-goDn*mult*1.15:null, peak=start+goUp*mult*1.15, w=bw()||65, met=pk>=8?7.3:6, kcal=Math.round(met*(w+pk*.5)*tot/60), water=(st.hot?.75:.5)*tot/60;
  return {km,up,pk,move,rest,tot,start,sun,end,turn,peak,kcal,water,F,late:end>sun-30,dark:end>sun,snack:Math.max(1,Math.round(kcal*.35/200))}; }
function hkpOut(){ const st=hkpSt(), R=hkpCalc(st), mo=new Date().getMonth()+1, winter=mo===12||mo<=2;
  if(!R.km&&!R.up) return `<p class="small muted" style="margin:8px 0 0">거리나 오르막 높이를 넣어 주세요.</p>`;
  const chk=[[`물 ${R.water.toFixed(1)}L`,`1시간에 ${st.hot?'0.75':'0.5'}L 어림`],[`간식 ${R.snack}개`,'에너지바·떡·견과 한 개 약 200kcal'],['우비·바람막이','산은 아래보다 춥고 날씨가 빨리 바뀌어요'],['보조 배터리·충전된 폰','지도와 비상 연락용']];
  if(R.late||R.tot>=300) chk.push(['헤드랜턴','해 지기 전에 못 내려올 수도 있어요']); if(winter) chk.push(['아이젠·장갑·모자','겨울 산은 길이 얼 수 있어요']); if(R.up>=800||R.km>=12) chk.push(['스틱','내리막에서 무릎 부담을 덜어요']);
  return `<div class="hkp-big"><div><b>${hkpDur(R.tot)}</b><small>걸리는 시간</small></div><div><b>${hkpHm(R.end)}</b><small>내려오는 시각</small></div><div><b>${R.kcal.toLocaleString()}</b><small>kcal 어림</small></div></div>
    <div class="hkp-bar"><i style="left:0;width:${Math.min(100,(R.end-R.start)/Math.max(1,R.sun-R.start+60)*100)}%" class="${R.dark?'dk':R.late?'lt':''}"></i><s style="left:${Math.min(100,(R.sun-R.start)/Math.max(1,R.sun-R.start+60)*100)}%" title="해 지는 시각"></s></div>
    <div class="small muted hkp-tl"><span>${hkpHm(R.start)} 출발</span><span>🌇 ${hkpHm(R.sun)}</span></div>
    <p class="small" style="margin:8px 0 0">걷는 시간 ${hkpDur(R.move)} + 쉬는 시간 ${hkpDur(R.rest)}(1시간마다 10분)${st.mode==='ob'?` · 정상(반환점) 도착 ${hkpHm(R.peak)}쯤`:''}.${R.F.n?` 지난 산행 ${R.F.n}번으로 내 속도를 ×${R.F.f.toFixed(2)} 맞췄어요.`:''}</p>
    ${R.dark?`<p class="small hkp-warn">⚠️ 해가 진 뒤에 내려와요. 더 일찍 출발하거나 짧은 길로 바꿔요.</p>`:R.late?`<p class="small hkp-warn">해 지기 30분 안에 내려와요. 여유가 거의 없어요.</p>`:''}
    ${R.turn!=null?`<p class="small" style="margin:6px 0 0">⏱️ 정상에 못 닿아도 <b>${hkpHm(R.turn)}</b>에는 돌아서요. 그래야 해 지기 30분 전에 내려와요.</p>`:''}
    <div class="hkp-ck">${chk.map(([a,b]) => `<div><b>☐ ${a}</b><small>${b}</small></div>`).join('')}</div>`; }
function hkpHist(){ const st=hkpSt(), H=st.hist||[]; if(!H.length) return '';
  return `<div class="small muted rc-h">다녀온 산행 ${H.length}</div>${H.slice(0,6).map((x,i) => `<div class="hkp-h"><span>${x.d.slice(5).replace('-','.')} ${esc(x.n||'산행')}</span><small>${x.km}km · ↑${x.up}m · ${hkpDur(x.act)}${x.plan?` (계획 ${hkpDur(x.plan)}, ${x.act<=x.plan?'빨랐어요':'느렸어요'})`:''}</small><button class="btn sm ghost" data-hkpx="${i}" aria-label="지우기">✕</button></div>`).join('')}`; }
function hkpCardHtml(){ const st=hkpSt(), sunPh=HKP_SUN[new Date().getMonth()];
  return `<div class="card hkp-card"><div class="spread"><h2>⛰️ 등산 계획 ${tip('거리와 오르막 높이로 걸리는 시간을 어림해요. 평지 4km에 1시간, 오르막 600m마다 1시간을 더하는 나이스미스 규칙에 가파른 내리막 시간을 조금 보탰어요. 1시간마다 10분 쉬는 것으로 쳐요. 다녀와서 실제 걸린 시간을 남기면 다음 계획부터 내 속도에 맞춰요. 해 지는 시각 기본값은 서울의 그달 대략값이라, 산 이름으로 찾은 시각을 넣으면 더 정확해요. 산행 앱·국립공원 안내의 시간과 함께 보고, 날씨가 나쁘면 미뤄요.')}</h2></div>
    <div class="hkp-f">
      <label>거리 km<input type="number" id="hkpKm" min="0" max="60" step=".5" value="${st.km}"></label>
      <label>오르막 m<input type="number" id="hkpUp" min="0" max="3000" step="50" value="${st.up}"></label>
      <label>배낭 kg<input type="number" id="hkpPack" min="0" max="30" step="1" value="${st.pack}"></label>
      <label>출발<input type="time" id="hkpStart" value="${esc(st.start)}"></label>
      <label>해 지는 시각<input type="time" id="hkpSun" value="${esc(st.sun||'')}" placeholder="${sunPh}"></label>
      <label>빠르기<select id="hkpPace">${Object.entries(HKP_PACE).map(([k,v]) => `<option value="${k}"${st.pace===k?' selected':''}>${v[0]}</option>`).join('')}</select></label>
    </div>
    <div class="chips" style="margin-top:6px"><button class="chip${st.mode==='ob'?' on':''}" data-hkpm="ob">↩️ 갔다 같은 길로</button><button class="chip${st.mode==='loop'?' on':''}" data-hkpm="loop">🔁 한 바퀴·넘어가기</button><button class="chip${st.hot?' on':''}" data-hkphot="1">☀️ 더운 날</button></div>
    <div id="hkpOut">${hkpOut()}</div>
    <details class="hkp-done"${HKP_DONE?' open':''}><summary class="small">다녀왔어요 · 실제 걸린 시간 남기기</summary>
      <div class="hkp-f" style="margin-top:6px"><label>산 이름<input type="text" id="hkpN" maxlength="20" placeholder="예: 북한산"></label><label>걸린 시간<input type="text" id="hkpAct" placeholder="4:30" inputmode="numeric"></label><label>날짜<input type="date" id="hkpD" value="${today()}" max="${today()}"></label></div>
      <button class="btn sm primary" data-hkpsave="1" style="margin-top:6px">남기기</button></details>
    ${hkpHist()}</div>`; }
var HKP_DONE=false;
function hkpRedraw(){ const el=document.querySelector('.hkp-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=hkpCardHtml(); el.replaceWith(w.firstElementChild); }
function hkpPut(o){ LS.set('hkp', Object.assign(hkpSt(), o)); }
document.addEventListener('input', ev => { const t=ev.target; if(!t.closest||!t.closest('.hkp-card')) return; const M={hkpKm:'km',hkpUp:'up',hkpPack:'pack',hkpStart:'start',hkpSun:'sun',hkpPace:'pace'}; const k=M[t.id]; if(!k) return;
  hkpPut({[k]:(k==='start'||k==='sun'||k==='pace')?t.value:hkpNum(t.value)}); const o=$('#hkpOut'); if(o) o.innerHTML=hkpOut(); });
document.addEventListener('change', ev => { if(ev.target.id==='hkpPace'){ hkpPut({pace:ev.target.value}); const o=$('#hkpOut'); if(o) o.innerHTML=hkpOut(); } });
document.addEventListener('click', ev => { const m=ev.target.closest('[data-hkpm]'); if(m){ hkpPut({mode:m.dataset.hkpm}); return hkpRedraw(); }
  if(ev.target.closest('[data-hkphot]')){ hkpPut({hot:hkpSt().hot?0:1}); return hkpRedraw(); }
  const x=ev.target.closest('[data-hkpx]'); if(x){ if(x.dataset.sure!=='1'){ x.dataset.sure='1'; x.textContent='지울까요?'; return; } const st=hkpSt(); st.hist.splice(+x.dataset.hkpx,1); hkpPut({hist:st.hist}); return hkpRedraw(); }
  if(ev.target.closest('[data-hkpsave]')){ const a=($('#hkpAct').value||'').trim(), m=/^(\d{1,2})(?::(\d{1,2}))?$/.exec(a); if(!m) return toast('걸린 시간을 4:30처럼 적어 주세요');
    const act=(+m[1])*60+(+(m[2]||0)); if(act<20||act>1440) return toast('걸린 시간을 다시 봐 주세요'); const st=hkpSt(), R=hkpCalc(Object.assign({},st,{hist:[]})), d=$('#hkpD').value||today();
    st.hist.unshift({d, n:$('#hkpN').value.trim(), km:st.km, up:st.up, plan:Math.round(R.tot), act}); hkpPut({hist:st.hist.slice(0,30)}); HKP_DONE=false; hkpRedraw();
    const diff=act-R.tot; return toast(Math.abs(diff)<10?'계획과 거의 같았어요 ⛰️':diff<0?`계획보다 ${hkpDur(-diff)} 빨랐어요 ⛰️`:`계획보다 ${hkpDur(diff)} 더 걸렸어요. 다음 계획에 맞춰 둘게요`); }
  if(ev.target.closest('.hkp-done summary')) HKP_DONE=!ev.target.closest('details').open; });
window.__hkp={calc:hkpCalc, st:hkpSt, html:hkpCardHtml, factor:hkpFactor};
function evCardHtml(){ const ev=LS.get('ev',null);
  if(!ev || !EV_T[ev.t]) return `<div class="card ev-card"><div class="spread"><h2>D-데이 목표 ${tip('대회·등산·촬영처럼 날짜가 정해진 목표를 정하면, 남은 주에 맞춰 이번 주에 얼마나 하면 좋을지 알려 줘요.')}</h2></div>
    <p class="small" style="margin:6px 0 8px">날짜가 정해진 목표가 있나요? 고르고 날짜를 넣어 주세요.</p>
    <div class="chips">${Object.entries(EV_T).map(([k,x]) => `<button class="chip" data-evt="${k}">${x.ico} ${x.n}</button>`).join('')}</div>
    <div class="ev-form" id="evForm" hidden><input type="text" id="evName" maxlength="30" placeholder="이름(예: 봄 마라톤)"><input type="date" id="evDate"><button class="btn sm primary" id="evSave">정하기</button></div></div>`;
  const P=evPlan(ev), dd=P.days, tot=Math.max(1,Math.round((parseYmd(ev.date)-parseYmd(ev.start))/864e5)), pct=Math.min(100,Math.max(0,Math.round((tot-Math.max(0,dd))/tot*100)));
  return `<div class="card ev-card"><div class="spread"><h2>${P.T.ico} ${esc(ev.name||P.T.n)}</h2><b class="ev-d ${dd<0?'past':''}">${dd>0?`D-${dd}`:dd===0?'D-DAY':`D+${-dd}`}</b></div>
    <p class="small muted" style="margin:2px 0 6px">${fmtDay(ev.date)} · ${esc(P.T.n)}</p>
    <div class="progress"><i style="width:${pct}%"></i></div>
    <div class="ev-ph"><span class="tag">${P.PH[0]}</span><span class="small">${P.PH[1]}</span></div>
    ${P.ph!=='done'?`<div class="ev-goals">${P.goals.map(g => { const ok=g.v>=g.t; return `<div class="ev-g ${ok?'ok':''}"><small>${g.n}</small><b>${g.v}<em>/${g.t}${g.u}</em></b><div class="progress"><i style="width:${Math.min(100,Math.round(g.v/Math.max(1,g.t)*100))}%"></i></div></div>`; }).join('')}</div>
    <p class="small" style="margin:8px 0 0">${esc(P.tip)}</p>`:''}
    <div class="row" style="gap:8px;margin-top:10px"><button class="btn sm ghost" data-evx="1">${P.ph==='done'?'새 목표 정하기':'목표 바꾸기'}</button></div></div>`; }
let EV_PICK=null;
document.addEventListener('click', ev => { const t=ev.target.closest('[data-evt]'), sv=ev.target.closest('#evSave'), x=ev.target.closest('[data-evx]'); if(!t&&!sv&&!x) return;
  if(t){ EV_PICK=t.dataset.evt; $$('[data-evt]').forEach(b => b.classList.toggle('on', b===t)); const f=$('#evForm'); if(f){ f.hidden=false; const d=$('#evDate'); d.min=addDays(today(),1); if(!d.value) d.value=addDays(today(), EV_T[EV_PICK].km>=21?84:EV_T[EV_PICK].km?42:28); $('#evName').placeholder=`이름(예: ${EV_T[EV_PICK].n})`; } return; }
  if(sv){ const d=$('#evDate').value; if(!EV_PICK) return toast('목표 종류를 골라 주세요'); if(!d || d<=today()) return toast('오늘 다음 날짜로 골라 주세요'); LS.set('ev', {t:EV_PICK, date:d, name:$('#evName').value.trim(), start:today()}); EV_PICK=null; toast('목표를 정했어요. 매주 할 만큼 알려 드릴게요'); return renderPlan(); }
  if(x){ const old=LS.get('ev',null); if(old && evPlan(old).ph==='done'){ const h=LS.get('evHist',[]); h.push(old); LS.set('evHist', h.slice(-20)); } LS.set('ev', null); renderPlan(); } });
window.__ev={plan:evPlan};
/* ---------- 헬스장 붐빔 기록: 마무리 화면·일정 탭에서 한산/보통/붐빔을 남기면 요일×시간대 지도와 덜 붐비는 때 추천. gym.crowd [{t,v,lid}] ---------- */
const CRW_B=[[6,9,'6~9시'],[9,12,'9~12시'],[12,15,'12~15시'],[15,18,'15~18시'],[18,21,'18~21시'],[21,24,'21~24시']], CRW_V=[null,['한산','#34C759'],['보통','#FF9500'],['붐빔','#FF3B30']];
const crwBlk=h => CRW_B.findIndex(b => h>=b[0] && h<b[1]);
function crwAdd(v, t, lid){ const L=LS.get('crowd',[]); const i=lid?L.findIndex(x => x.lid===lid):-1; if(i>=0){ if(L[i].v===v) L.splice(i,1); else L[i].v=v; } else L.push({t:t||Date.now(), v, lid}); LS.set('crowd', L.slice(-300)); }
function crwGrid(){ const g=[...Array(7)].map(() => CRW_B.map(() => ({s:0,n:0}))); LS.get('crowd',[]).forEach(x => { const d=new Date(x.t), b=crwBlk(d.getHours()); if(b<0) return; const w=(d.getDay()+6)%7, c=g[w][b]; c.s+=x.v; c.n++; }); return g; }
function crwFinHtml(log){ if(settings.tier!==3) return ''; const cur=(LS.get('crowd',[]).find(x => x.lid===log.id)||{}).v;
  return `<div class="fin-crowd"><small>헬스장 붐볐나요? (덜 붐비는 시간을 찾아 드려요)</small><div class="row" style="gap:6px;margin-top:6px">${[1,2,3].map(v => `<button class="chip ${cur===v?'on':''}" data-crowd="${v}" data-crlid="${log.id}" data-crt="${log.start||Date.now()}">${CRW_V[v][0]}</button>`).join('')}</div></div>`; }
/* ---------- 회원권 본전 계산: 헬스장·수영·클라이밍 등 회원권과 PT 횟수권. 기간 안 운동한 날(종목권은 그 종목 기록)로 회당 값·일일권과 비교·끝날 때 예상, PT는 남은 횟수와 주당 필요 횟수. gym.pass [{id,k,n,price,start,end,daily,pt,used}] ---------- */
const PASS_K={gym:['🏋️','헬스장',10000],swim:['🏊','수영장',6000],climb:['🧗','클라이밍',22000],golf:['⛳','골프 연습장',15000],tennis:['🎾','테니스',30000],pt:['🧑‍🏫','PT',0],etc:['🎫','그 밖의 운동',10000]};
function passDays(p){ const end=p.end<today()?p.end:today(); const set=new Set();
  S.logs.forEach(l => { if(l.date<p.start||l.date>end) return; if(p.k==='gym'||p.k==='etc'){ if(l.type!=='mob'&&l.type!=='test') set.add(l.date); } else if(SPK[p.k]){ if(l.type==='sport'&&l.sport===p.k) set.add(l.date); } });
  return set.size; }
function passCalc(p){ const t=today(), days=Math.max(1,Math.round((parseYmd(p.end)-parseYmd(p.start))/864e5)+1), gone=Math.min(days,Math.max(0,Math.round((parseYmd(t)-parseYmd(p.start))/864e5)+1)), left=Math.max(0,days-gone);
  if(p.k==='pt'){ const total=+p.pt||0, used=+p.used||0, rem=Math.max(0,total-used), wks=Math.max(1/7,left/7); return {days,gone,left,total,used,rem,per:total?Math.round(p.price/total):0,need:rem?Math.round(rem/wks*10)/10:0,active:t>=p.start&&t<=p.end}; }
  const n=passDays(p), perWk=SPK[p.k]?(((settings.sportPlan||{})[p.k]||[]).length||1):((settings.days||[]).length||3), proj=n+Math.round(left/7*perWk*.8), per=n?Math.round(p.price/n):null, projPer=proj?Math.round(p.price/proj):null, be=p.daily?Math.ceil(p.price/p.daily):null;
  return {days,gone,left,n,proj,per,projPer,be,active:t>=p.start&&t<=p.end}; }
/* ---------- PT·코치 숙제: 트레이너가 내 준 동작(또는 글)·세트×횟수·주 N번을 적어 두면, 그 동작을 기록한 날은 자동으로 체크(오늘은 직접 체크도), 이번 주 진행·다음 PT까지 D-n·숙제 보고 글 보내기. gym.pth {items[{id,k,t,sets,reps,wk,at,man{날:1},fin}] 20, next} ---------- */
let PTH_NEW=null;
function pthSt(){ const P=LS.get('pth',{items:[],next:''}); P.items=P.items||[]; return P; }
function pthDays(it, from, to){ const out={}; S.logs.forEach(l => { if(l.date<from||l.date>to||l.type==='test') return; if(it.k&&(l.items||[]).some(x => x.k===it.k&&(x.sets||[]).some(z => z.done!==false&&(+z.reps>0||+z.kg>0)))) out[l.date]='auto'; });
  Object.keys(it.man||{}).forEach(d => { if(d>=from&&d<=to&&!out[d]) out[d]='man'; }); return out; }
function pthName(it){ return it.k&&EXK[it.k]?EXK[it.k].n:(it.t||'숙제'); }
function pthReport(){ const P=pthSt(), ws=weekStart(today()), L=P.items.filter(x => !x.fin);
  return `PT 숙제 보고 (${ws.slice(5).replace('-','/')} 주)\n`+L.map(it => { const n=Object.keys(pthDays(it, ws, today())).length; return `${n>=it.wk?'✅':'▫️'} ${pthName(it)} ${it.sets}×${it.reps} — 주 ${it.wk}번 중 ${n}번`; }).join('\n'); }
function pthCardHtml(){ const P=pthSt(), L=P.items.filter(x => !x.fin), ws=weekStart(today()), t=today(), dn=P.next?Math.round((parseYmd(P.next)-parseYmd(t))/864e5):null;
  const head=`<div class="spread"><h2>PT·코치 숙제 ${tip('트레이너나 코치가 내 준 숙제(동작·세트×횟수·주 몇 번)를 적어 두면, 그 동작을 운동 기록에 넣은 날은 자동으로 체크돼요. 동작이 목록에 없거나 스트레칭처럼 기록하지 않는 숙제는 글로 적고 오늘 칸을 눌러 직접 체크해요. 다음 PT 날을 정하면 남은 날과 함께, 숙제 보고 글을 만들어 보낼 수 있어요.')}</h2>${PTH_NEW?'':'<button class="btn sm" data-pth="new">+ 숙제</button>'}</div>`;
  if(!L.length&&!PTH_NEW&&!P.items.length) return `<div class="card pth-card">${head}<p class="small muted" style="margin:0">PT나 레슨에서 받은 숙제를 적어 두면 운동 기록으로 자동 체크해요.</p></div>`;
  const form=PTH_NEW?`<div class="pth-f"><div class="pth-mv"><button class="btn sm" data-pth="pick">${PTH_NEW.k&&EXK[PTH_NEW.k]?`🏋️ ${esc(EXK[PTH_NEW.k].n)} (바꾸기)`:'🏋️ 동작 고르기'}</button><span class="small muted">또는</span><input type="text" id="pthT" maxlength="30" placeholder="글로 적기 (예: 고관절 스트레칭)" value="${esc(PTH_NEW.t||'')}"></div>
    <div class="pth-nums"><label>세트<input type="number" id="pthS" min="1" max="10" value="${PTH_NEW.sets||3}"></label><label>횟수·초<input type="number" id="pthR" min="1" max="300" value="${PTH_NEW.reps||12}"></label><label>주 몇 번<select id="pthW">${[1,2,3,4,5,6,7].map(n => `<option value="${n}"${n===(PTH_NEW.wk||3)?' selected':''}>${n}번</option>`).join('')}</select></label></div>
    <div class="row" style="gap:6px;justify-content:flex-end"><button class="btn sm" data-pth="cancel">취소</button><button class="btn sm primary" data-pth="save">넣기</button></div></div>`:'';
  const DW=['월','화','수','목','금','토','일'];
  const rows=L.map(it => { const D=pthDays(it, ws, addDays(ws,6)), n=Object.keys(D).length, ok=n>=it.wk;
    return `<div class="pth-r${ok?' ok':''}"><div class="pth-top"><button class="pth-n" ${it.k?`data-move="${it.k}"`:''}>${esc(pthName(it))}</button><span class="small muted">${it.sets}×${it.reps} · 주 ${it.wk}번</span><b class="pth-c">${n}/${it.wk}${ok?' ✓':''}</b></div>
      <div class="pth-wk">${DW.map((w,i) => { const d=addDays(ws,i), st=D[d], fut=d>t; return `<button class="pth-d${st?' '+st:''}${d===t?' td':''}" ${fut||st==='auto'?'disabled':''} data-pthck="${it.id}|${d}" title="${st==='auto'?'운동 기록에서 자동 체크':''}"><small>${w}</small>${st?'✓':''}</button>`; }).join('')}</div>
      <div class="pth-act"><button class="btn sm ghost" data-pth="fin" data-id="${it.id}">숙제 끝</button><button class="btn sm ghost" data-pth="del" data-id="${it.id}">✕</button></div></div>`; }).join('');
  const done=P.items.filter(x => x.fin).slice(-3).reverse();
  return `<div class="card pth-card">${head}${form}
    <div class="pth-next small"><label>다음 PT <input type="date" id="pthNext" value="${P.next||''}"></label>${dn!=null&&dn>=0?`<b>${dn?`D-${dn}`:'오늘'}</b>`:''}${L.length?'<button class="btn sm ghost" data-pth="report">📨 숙제 보고 보내기</button>':''}</div>
    ${rows}${done.length?`<div class="small muted" style="margin-top:6px">끝낸 숙제: ${done.map(x => esc(pthName(x))).join(', ')}</div>`:''}</div>`; }
function pthRedraw(){ const el=document.querySelector('.pth-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=pthCardHtml(); el.replaceWith(w.firstElementChild); }
document.addEventListener('click', ev => { const t=ev.target, ck=t.closest('[data-pthck]');
  if(ck){ const [id,d]=ck.dataset.pthck.split('|'), P=pthSt(), it=P.items.find(x => x.id===id); if(!it) return; it.man=it.man||{}; if(it.man[d]) delete it.man[d]; else it.man[d]=1; Object.keys(it.man).forEach(k => { if(k<addDays(today(),-60)) delete it.man[k]; }); LS.set('pth',P); return pthRedraw(); }
  if(t.closest('.pth-card [data-move]')) return openMove(t.closest('[data-move]').dataset.move);
  const b=t.closest('[data-pth]'); if(!b) return; const a=b.dataset.pth;
  const keep=() => { if(!PTH_NEW) return; const g=id => document.getElementById(id); if(g('pthT')) PTH_NEW.t=g('pthT').value; if(g('pthS')) PTH_NEW.sets=+g('pthS').value; if(g('pthR')) PTH_NEW.reps=+g('pthR').value; if(g('pthW')) PTH_NEW.wk=+g('pthW').value; };
  if(a==='new'){ PTH_NEW={sets:3,reps:12,wk:3}; return pthRedraw(); }
  if(a==='cancel'){ PTH_NEW=null; return pthRedraw(); }
  if(a==='pick'){ keep(); return pickMoveSheet(k => { PTH_NEW.k=k; pthRedraw(); }); }
  if(a==='save'){ keep(); const N=PTH_NEW, txt=(N.t||'').trim(); if(!N.k&&!txt) return toast('동작을 고르거나 숙제를 글로 적어 주세요');
    const P=pthSt(); P.items.push({id:uid(), k:N.k||null, t:N.k?'':txt, sets:Math.max(1,Math.min(10,N.sets||3)), reps:Math.max(1,Math.min(300,N.reps||12)), wk:N.wk||3, at:today(), man:{}}); P.items=P.items.slice(-20); LS.set('pth',P); PTH_NEW=null; pthRedraw(); return toast('숙제를 적었어요'); }
  if(a==='fin'){ const P=pthSt(), it=P.items.find(x => x.id===b.dataset.id); if(it){ it.fin=today(); LS.set('pth',P); toast('숙제를 끝냈어요'); } return pthRedraw(); }
  if(a==='del'){ if(b.dataset.sure!=='1'){ b.dataset.sure='1'; b.textContent='지울까요?'; return; } const P=pthSt(); P.items=P.items.filter(x => x.id!==b.dataset.id); LS.set('pth',P); return pthRedraw(); }
  if(a==='report') return shareText(pthReport()); });
document.addEventListener('change', ev => { if(ev.target && ev.target.id==='pthNext'){ const P=pthSt(); P.next=ev.target.value||''; LS.set('pth',P); setTimeout(pthRedraw); } });
window.__pth={st:pthSt, days:pthDays, report:pthReport, html:pthCardHtml};
/* ---------- 기구 관리 일지: 집에 둔 운동 기구를 언제 닦고 조이고 기름칠했는지 적어 두면 다음 할 날을 알려 줘요. gym.gmt {items[{id,p,n,ic,ev,last,log}] 20} ---------- */
const GMT_P=[['mat','🧘','매트 닦기',7,0,'땀이 밴 매트는 미끄럽고 냄새가 나요. 물에 희석한 중성 세제로 닦고 그늘에서 말려요.'],
 ['roller','🧽','폼롤러·손잡이 닦기',14,0,'손이 닿는 곳은 세균이 잘 남아요. 알코올 솜이나 물티슈로 닦아요.'],
 ['band','🎗️','고무 밴드 갈라짐 보기',30,0,'늘여서 하얗게 튼 곳이나 갈라진 곳이 있으면 끊어질 수 있어 바꿔요. 햇빛 닿는 곳에 두지 않아요.'],
 ['db','🏋️','덤벨·케틀벨 나사·손잡이',30,0,'조립식 덤벨은 칼라(조임쇠)가 풀리면 원판이 빠져요. 쓰기 전에 꽉 조였는지 봐요.'],
 ['bench','🪑','벤치 볼트·쿠션',60,1,'흔들림이 있으면 볼트를 다시 조이고, 쿠션이 찢어졌으면 테이프로 막아 땀이 스미지 않게 해요.'],
 ['bar','🔩','바벨 닦고 기름칠',30,1,'솔로 손잡이 홈의 초크·땀을 털고, 녹이 오르기 쉬우면 얇게 기름을 발라 닦아 내요.'],
 ['floor','🧹','바닥 고무판 아래 청소',30,1,'고무판 아래에 먼지와 습기가 차면 곰팡이가 생겨요. 들어서 닦고 말려요.'],
 ['rack','🧱','랙·케이블 볼트 점검',60,2,'볼트·안전바·케이블에 풀림이나 닳은 곳이 없는지 봐요. 케이블이 보풀이 일면 바로 바꿔요.'],
 ['tread','🏃','러닝머신 벨트 윤활',90,2,'사용 설명서의 윤활제로 벨트 아래를 발라요. 전원을 끄고 플러그를 뽑은 뒤 해요.']];
const GMT_EV=[7,14,30,60,90,180];
let GMT_NEW=null;
function gmtSt(){ const g=LS.get('gmt',{}); g.items=Array.isArray(g.items)?g.items:[]; return g; }
function gmtLeft(it, t){ if(!it.last) return -1e9; return it.ev-Math.round((parseYmd(t||today())-parseYmd(it.last))/864e5); }
function gmtStat(it, t){ const l=gmtLeft(it,t); if(l<=-1e8) return 'new'; if(l<0) return 'late'; if(l<=Math.max(2,Math.round(it.ev*.15))) return 'soon'; return 'ok'; }
function gmtDue(t){ return gmtSt().items.filter(it => ['late','new'].includes(gmtStat(it,t))||gmtLeft(it,t)===0).length; }
function gmtCardHtml(){ const G=gmtSt(), tr=settings.tier; if(tr===3&&!G.items.length) return ''; const t=today();
  const head=`<div class="spread"><h2>🔧 기구 관리 일지 ${tip('집에 둔 매트·덤벨·벤치·러닝머신 같은 기구를 언제 닦고 조이고 기름칠했는지 적어 두면, 다음에 할 날을 알려 줘요. 할 일을 하고 "했어요"를 누르면 그날부터 다시 세요. 흔들림·갈라짐·이상한 소리가 있으면 고치기 전까지 쓰지 마세요. 이 기기에만 저장돼요.')}</h2><span class="small muted">${G.items.length?`${G.items.length}가지`:''}</span></div>`;
  const have=new Set(G.items.map(x => x.p).filter(Boolean)), sug=GMT_P.filter(p => !have.has(p[0]) && p[4]<=Math.max(tr,0));
  const L=G.items.slice().sort((a,b) => gmtLeft(a,t)-gmtLeft(b,t));
  const rows=L.map(it => { const st=gmtStat(it,t), l=gmtLeft(it,t), pct=st==='new'?0:Math.max(0,Math.min(100,Math.round(l/it.ev*100)));
    const lab=st==='new'?'아직 안 적었어요':l<0?`${-l}일 지났어요`:l===0?'오늘 할 차례':`${l}일 남음`;
    const pr=it.p&&GMT_P.find(p => p[0]===it.p);
    return `<div class="gmt-row ${st}"><span class="gmt-ic">${it.ic||'🔧'}</span><div class="grow"><b>${esc(it.n)}</b><small>${lab}${it.last?` · 마지막 ${+it.last.slice(5,7)}/${+it.last.slice(8)}`:''} · <select data-gmtev="${it.id}" aria-label="몇 일마다">${GMT_EV.concat(GMT_EV.includes(it.ev)?[]:[it.ev]).sort((a,b)=>a-b).map(d => `<option value="${d}" ${d===it.ev?'selected':''}>${d}일마다</option>`).join('')}</select></small>
      <div class="gmt-bar"><i style="width:${pct}%"></i></div>${pr&&st!=='ok'?`<small class="gmt-tip">${esc(pr[5])}</small>`:''}${it.log&&it.log.length>1?`<small class="muted">지난 기록 ${it.log.slice(-4).reverse().map(d => `${+d.slice(5,7)}/${+d.slice(8)}`).join(' · ')}</small>`:''}</div>
      <div class="gmt-act">${it.last===t?`<button class="btn sm ghost" data-gmt="undo" data-id="${it.id}">되돌리기</button>`:`<button class="btn sm primary" data-gmt="done" data-id="${it.id}">✓ 했어요</button>`}<button class="btn sm ghost" data-gmt="del" data-id="${it.id}" aria-label="지우기">✕</button></div></div>`; }).join('');
  const due=L.filter(it => ['late','new'].includes(gmtStat(it,t))||gmtLeft(it,t)===0).length;
  const form=GMT_NEW?`<div class="gmt-f"><input type="text" id="gmtN" maxlength="24" placeholder="예: 실내 자전거 체인 기름칠" value="${esc(GMT_NEW.n||'')}"><select id="gmtE">${GMT_EV.map(d => `<option value="${d}" ${d===(GMT_NEW.ev||30)?'selected':''}>${d}일마다</option>`).join('')}</select><button class="btn sm" data-gmt="cancel">취소</button><button class="btn sm primary" data-gmt="save">넣기</button></div>`:'';
  const chips=sug.length||!GMT_NEW?`<div class="gmt-sug">${sug.map(p => `<button class="chip" data-gmt="add" data-k="${p[0]}">${p[1]} ${esc(p[2])} <small>${p[3]}일</small></button>`).join('')}${GMT_NEW?'':'<button class="chip" data-gmt="new">+ 직접 적기</button>'}</div>`:'';
  return `<div class="card gmt-card">${head}${G.items.length?`<p class="small ${due?'gmt-due':'muted'}" style="margin:0 0 6px">${due?`손볼 것 ${due}가지가 있어요`:'모두 제때 손봤어요 👍'}</p>${rows}`:'<p class="small muted" style="margin:0 0 6px">집에 있는 기구를 골라 넣으면 닦고 조일 때를 알려 줘요.</p>'}${form}${chips}</div>`; }
function gmtRedraw(){ const el=document.querySelector('.gmt-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=gmtCardHtml(); el.replaceWith(w.firstElementChild||document.createComment('gmt')); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-gmt]'); if(!b) return; const a=b.dataset.gmt, G=gmtSt(), t=today(), it=G.items.find(x => x.id===b.dataset.id);
  const save=() => { G.items=G.items.slice(-20); LS.set('gmt',G); gmtRedraw(); };
  if(a==='add'){ const p=GMT_P.find(x => x[0]===b.dataset.k); if(!p||G.items.some(x => x.p===p[0])) return; G.items.push({id:uid(), p:p[0], n:p[2], ic:p[1], ev:p[3], last:'', log:[]}); return save(); }
  if(a==='new'){ GMT_NEW={ev:30}; return gmtRedraw(); }
  if(a==='cancel'){ GMT_NEW=null; return gmtRedraw(); }
  if(a==='save'){ const n=(document.getElementById('gmtN')||{}).value||'', e=+((document.getElementById('gmtE')||{}).value||30); if(!n.trim()){ GMT_NEW={n, ev:e}; return toast('할 일을 적어 주세요'); } G.items.push({id:uid(), p:'', n:n.trim().slice(0,24), ic:'🔧', ev:e, last:'', log:[]}); GMT_NEW=null; return save(); }
  if(!it) return;
  if(a==='done'){ it.log=(it.log||[]).filter(d => d!==t).concat(t).slice(-12); it.last=t; save(); return toast(`${it.n} 했어요. ${it.ev}일 뒤에 알려 드릴게요`); }
  if(a==='undo'){ it.log=(it.log||[]).filter(d => d!==t); it.last=it.log[it.log.length-1]||''; return save(); }
  if(a==='del'){ if(b.dataset.sure!=='1'){ b.dataset.sure='1'; b.textContent='지울까요?'; return; } G.items=G.items.filter(x => x.id!==it.id); return save(); } });
document.addEventListener('change', ev => { const s=ev.target.closest&&ev.target.closest('[data-gmtev]'); if(!s) return; const G=gmtSt(), it=G.items.find(x => x.id===s.dataset.gmtev); if(!it) return; it.ev=+s.value||30; LS.set('gmt',G); setTimeout(gmtRedraw); });
window.__gmt={st:gmtSt, left:gmtLeft, stat:gmtStat, due:gmtDue, html:gmtCardHtml};
function passCardHtml(){ const L=LS.get('pass',[]), show=L.length || settings.tier===3 || Object.keys(settings.sportPlan||{}).length; if(!show) return '';
  const t=today(), act=L.filter(p => p.end>=t).sort((a,b) => a.end<b.end?-1:1), old=L.filter(p => p.end<t).sort((a,b) => a.end<b.end?1:-1).slice(0,3);
  const row=p => { const c=passCalc(p), K=PASS_K[p.k]||PASS_K.etc, nm=p.n||K[1], soon=c.active&&c.left<=14;
    if(p.k==='pt') return `<div class="ps-it"><div class="spread"><b>${K[0]} ${esc(nm)}</b><span class="small ${soon?'warn':'muted'}">${c.active?`${c.left}일 남음`:p.start>t?'시작 전':'끝남'}</span></div>
      <div class="ps-bar"><i style="width:${c.total?c.used/c.total*100:0}%"></i></div>
      <div class="ps-g"><span><b>${c.used}/${c.total}</b><small>쓴 횟수</small></span><span><b>${num(c.per)}</b><small>회당 원</small></span><span><b>${c.rem}</b><small>남은 횟수</small></span></div>
      ${c.active&&c.rem?`<p class="small ${c.need>3?'warn':''}" style="margin:6px 0 0">끝나기 전에 다 쓰려면 주 ${c.need}번이에요.${c.need>3?' 기간 연장을 물어보세요.':''}</p>`:''}
      <div class="row" style="gap:6px;margin-top:6px">${c.rem?`<button class="btn sm" data-psuse="${p.id}">+1 수업 들었어요</button>`:''}${c.used?`<button class="btn sm ghost" data-psun="${p.id}">−1</button>`:''}<button class="btn sm ghost" data-psx="${p.id}">지우기</button></div></div>`;
    const good=c.per!=null&&p.daily&&c.per<=p.daily;
    return `<div class="ps-it"><div class="spread"><b>${K[0]} ${esc(nm)}</b><span class="small ${soon?'warn':'muted'}">${c.active?`${c.left}일 남음`:p.start>t?'시작 전':'끝남'}</span></div>
      <div class="ps-bar"><i style="width:${c.gone/c.days*100}%"></i></div>
      <div class="ps-g"><span><b>${c.n}</b><small>간 날</small></span><span><b class="${c.per==null?'':good?'ok':'warn'}">${c.per==null?'—':num(c.per)}</b><small>회당 원</small></span><span><b>${c.projPer==null?'—':num(c.projPer)}</b><small>${c.active?'끝날 때 예상':'최종'}</small></span></div>
      <p class="small" style="margin:6px 0 0">${p.daily?(c.n>=c.be?`일일권(${num(p.daily)}원)보다 이미 이득이에요 👍`:`일일권(${num(p.daily)}원) 기준 본전까지 <b>${c.be-c.n}번</b> 더 가면 돼요.`):''}${c.active&&c.left>0?` 계획대로 가면 끝날 때까지 약 ${c.proj}번이에요.${p.daily&&c.proj<c.be&&c.left>=7?(() => { const w=Math.ceil((c.be-c.n)/(c.left/7)); return w>7?' 남은 기간엔 본전 찾기가 어려워요. 다음엔 더 짧은 기간이나 횟수권도 견줘 보세요.':` 본전을 찾으려면 주 ${w}번쯤 가야 해요.`; })():''}`:''}</p>
      <div class="row" style="gap:6px;margin-top:6px"><button class="btn sm ghost" data-psx="${p.id}">지우기</button></div></div>`; };
  return `<div class="card ps-card"><div class="spread"><h2>회원권 본전 ${tip('헬스장·수영·클라이밍 같은 회원권은 기간 안에 운동한 날(종목 회원권은 그 종목 기록)로 회당 값을 계산하고, 일일권 값과 비교해 본전까지 몇 번 남았는지 알려 줘요. PT는 쓴 횟수를 눌러 남기면 남은 횟수와 끝나기 전 주당 몇 번 가야 하는지 보여요. 이 기기에만 저장돼요.')}</h2><button class="btn sm" data-psnew>${ico('plus')}더하기</button></div>
    <div id="psForm" hidden><div class="ps-f"><select id="psK" aria-label="종류">${Object.entries(PASS_K).map(([k,v]) => `<option value="${k}">${v[0]} ${v[1]}</option>`).join('')}</select><input type="text" id="psN" maxlength="16" placeholder="이름(선택)" aria-label="이름"><input type="number" id="psP" min="0" step="1000" placeholder="금액(원)" aria-label="금액"><input type="date" id="psS" value="${t}" aria-label="시작일"><input type="date" id="psE" value="${addDays(t,89)}" aria-label="끝나는 날"><input type="number" id="psD" min="0" step="1000" placeholder="일일권(원)" value="10000" aria-label="일일권 값"><input type="number" id="psT" min="1" max="200" placeholder="PT 횟수" aria-label="PT 횟수" hidden></div><button class="btn sm primary" data-pssave style="margin-top:6px">저장</button></div>
    ${act.length?act.map(row).join(''):'<p class="small muted" style="margin:6px 0 0">회원권을 더하면 한 번 갈 때 얼마인지, 본전까지 몇 번 남았는지 알려 드려요.</p>'}
    ${old.length?`<details class="ps-old"><summary class="small muted">지난 회원권 ${old.length}개</summary>${old.map(row).join('')}</details>`:''}</div>`; }
function passRedraw(){ const el=document.querySelector('.ps-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=passCardHtml(); el.replaceWith(w.firstElementChild); }
document.addEventListener('click', ev => { const g=k => ev.target.closest(`[data-${k}]`); const nw=g('psnew'), sv=g('pssave'), us=g('psuse'), un=g('psun'), x=g('psx'); if(!nw&&!sv&&!us&&!un&&!x) return; const L=LS.get('pass',[]);
  if(nw){ const f=document.getElementById('psForm'); if(f) f.hidden=!f.hidden; return; }
  if(sv){ const k=$('#psK').value, price=+$('#psP').value||0, st=$('#psS').value, en=$('#psE').value; if(!price) return toast('금액을 적어 주세요'); if(!st||!en||en<st) return toast('기간을 확인해 주세요');
    const p={id:'p'+Date.now().toString(36), k, n:($('#psN').value||'').trim().slice(0,16), price, start:st, end:en, daily:k==='pt'?0:(+$('#psD').value||0)}; if(k==='pt'){ p.pt=Math.max(1,+$('#psT').value||0); p.used=0; if(!+$('#psT').value) return toast('PT 횟수를 적어 주세요'); }
    L.push(p); LS.set('pass', L.slice(-10)); toast('회원권을 더했어요'); passRedraw(); return; }
  const id=(us||un||x).dataset[us?'psuse':un?'psun':'psx'], p=L.find(q => q.id===id); if(!p) return;
  if(us){ p.used=Math.min(+p.pt||0,(+p.used||0)+1); LS.set('pass', L); toast(`PT ${p.used}/${p.pt}회 기록했어요`); }
  else if(un){ p.used=Math.max(0,(+p.used||0)-1); LS.set('pass', L); }
  else if(x){ if(x.dataset.ok!=='1'){ x.dataset.ok='1'; x.textContent='한 번 더 누르면 지워요'; setTimeout(() => { if(x.isConnected){ x.dataset.ok=''; x.textContent='지우기'; } }, 2500); return; } LS.set('pass', L.filter(q => q.id!==id)); }
  passRedraw(); });
document.addEventListener('change', ev => { if(ev.target && ev.target.id==='psK'){ const k=ev.target.value, pt=k==='pt'; $('#psT').hidden=!pt; $('#psD').hidden=pt; $('#psD').value=(PASS_K[k]||PASS_K.etc)[2]||''; } });
window.__pass={calc:passCalc, html:passCardHtml};
function crowdCardHtml(){ const L=LS.get('crowd',[]); if(settings.tier!==3 && !L.length) return ''; const g=crwGrid(), W='월화수목금토일';
  const cells=[]; g.forEach((r,w) => r.forEach((c,b) => { if(c.n) cells.push({w,b,a:c.s/c.n,n:c.n}); }));
  const plan=new Set(settings.days.map(d => (d+6)%7)), myB=crwBlk(+String(settings.time||'19:00').slice(0,2));
  const cand=cells.filter(c => c.n>=2 && plan.has(c.w)).sort((a,b) => a.a-b.a || b.n-a.n), best=cand[0];
  const mine=cells.filter(c => c.b===myB && c.n>=1), myAvg=mine.length?mine.reduce((a,c) => a+c.a*c.n,0)/mine.reduce((a,c) => a+c.n,0):null;
  const msg=L.length<4?'운동을 마칠 때 붐빔을 몇 번 남기면 요일·시간대별로 정리해 드려요.'
    : best && myAvg!=null && best.a<myAvg-.4 ? `평소 가는 ${CRW_B[myB][2]}보다 ${W[best.w]}요일 ${CRW_B[best.b][2]}가 한산한 편이에요.`
    : best ? `운동하는 요일 중엔 ${W[best.w]}요일 ${CRW_B[best.b][2]}가 가장 한산했어요.` : '같은 시간대 기록이 두 번 넘게 쌓이면 추천해 드려요.';
  const col=a => a<=1.5?'rgba(52,199,89,.55)':a<=2.3?'rgba(255,149,0,.55)':'rgba(255,59,48,.55)';
  return `<div class="card crw-card"><div class="spread"><h2>헬스장 붐빔 ${tip('운동을 마칠 때나 지금 헬스장에 있을 때 한산·보통·붐빔을 남기면, 요일과 시간대별로 평균을 내서 덜 붐비는 때를 알려 줘요. 이 기기에만 저장돼요.')}</h2><span class="small muted">${L.length}번 기록</span></div>
    <div class="row" style="gap:6px;margin:6px 0 10px;flex-wrap:wrap"><span class="small">지금 헬스장</span>${[1,2,3].map(v => `<button class="chip" data-crnow="${v}">${CRW_V[v][0]}</button>`).join('')}</div>
    <div class="crw-grid"><span></span>${CRW_B.map(b => `<small>${b[0]}</small>`).join('')}${g.map((r,w) => `<b class="${plan.has(w)?'pl':''}">${W[w]}</b>${r.map((c,b) => `<i style="${c.n?`background:${col(c.s/c.n)}`:''}" title="${W[w]} ${CRW_B[b][2]}${c.n?` · ${c.n}번 · ${CRW_V[Math.round(c.s/c.n)][0]}`:''}">${c.n||''}</i>`).join('')}`).join('')}</div>
    <p class="small" style="margin:8px 0 0">${esc(msg)}</p></div>`; }
document.addEventListener('click', ev => { const f=ev.target.closest('[data-crowd]'), n=ev.target.closest('[data-crnow]'); if(!f && !n) return;
  if(f){ crwAdd(+f.dataset.crowd, +f.dataset.crt, f.dataset.crlid); const cur=(LS.get('crowd',[]).find(x => x.lid===f.dataset.crlid)||{}).v; $$('[data-crowd]').forEach(b => b.classList.toggle('on', +b.dataset.crowd===cur)); return; }
  crwAdd(+n.dataset.crnow); toast(`지금 ${CRW_V[+n.dataset.crnow][0]}으로 남겼어요`); if(typeof renderPlan==='function') renderPlan(); });
window.__crw={grid:crwGrid, add:crwAdd, html:crowdCardHtml};
function adhCardHtml(){ const A=adhData(); if(!A||A.P<6) return '';
  const worst=[0,1,2,3,4,5,6].filter(w => A.wd[w].p>=3).sort((a,b) => A.wd[a].d/A.wd[a].p-A.wd[b].d/A.wd[b].p)[0], wr=worst!=null?A.wd[worst].d/A.wd[worst].p:1;
  const alt=[0,1,2,3,4,5,6].filter(w => !settings.days.includes(w) && A.wd[w].extra>=2).sort((a,b) => A.wd[b].extra-A.wd[a].extra)[0];
  const pc=Math.round(A.rate*100), msg=pc>=85?'계획을 아주 잘 지키고 있어요.':pc>=60?'대체로 잘 지키고 있어요.':'계획한 날보다 빠진 날이 많아요. 요일 수를 줄이면 더 꾸준해질 수 있어요.';
  return `<div class="card ad-card"><div class="spread"><h2>계획 지킴률 ${tip('최근 8주 동안 운동하는 요일로 정한 날 중에 실제로 운동한 날의 비율이에요. 오늘은 빼고 어제까지 셌어요.')}</h2><b class="ad-pc ${pc>=85?'ok':pc>=60?'':'bad'}">${pc}%</b></div>
    <p class="small" style="margin:0 0 8px">계획한 ${A.P}일 중 ${A.Dn}일 운동했어요. ${msg}</p>
    <div class="ad-wd">${[1,2,3,4,5,6,0].map(w => { const x=A.wd[w], on=settings.days.includes(w), r=x.p?x.d/x.p:null; return `<span class="${on?'on':''} ${r==null?'':r>=.8?'ok':r>=.5?'mid':'bad'}"><b>${WD[w]}</b><i>${on?(r==null?'–':Math.round(r*100)+'%'):(x.extra?'+'+x.extra:'쉼')}</i></span>`; }).join('')}</div>
    <div class="ad-wk">${A.weeks.map(([k,W]) => `<i title="${k} ${W.d}/${W.p}" style="height:${W.p?Math.max(4,Math.round(W.d/W.p*36)):4}px" class="${W.p&&W.d>=W.p?'full':''}"></i>`).join('')}</div>
    <small class="muted" style="font-size:11px">주마다 지킨 비율(진한 막대는 계획한 날을 모두 운동한 주)</small>
    ${worst!=null&&wr<.5?`<p class="small" style="margin:8px 0 0">${WD[worst]}요일은 자주 빠져요(${Math.round(wr*100)}%).${alt!=null?` 계획 밖인 ${WD[alt]}요일에 ${A.wd[alt].extra}번 운동했어요.`:''}</p>${alt!=null?`<button class="btn sm" data-adsw="${worst},${alt}" style="margin-top:6px">${WD[worst]} → ${WD[alt]}요일로 바꾸기</button>`:''}`:''}</div>`; }
window.adhData=adhData;
/* ---------- 생리 주기와 운동: 시작일만 남기면 지금 시기·다음 예정일·시기별 운동 팁 ---------- */
const CYC_P={men:['🩸','월경기','몸이 무겁거나 배가 아프면 걷기·요가·가벼운 근력으로 강도를 낮춰요. 괜찮으면 평소대로 해도 돼요. 물과 철분 음식을 챙겨요.'],
  fol:['🌱','난포기','에너지가 오르는 때예요. 무게를 조금 올리거나 새 동작을 익히기 좋아요.'],
  ovu:['🌕','배란기 무렵','힘이 잘 나는 때예요. 다만 관절이 조금 느슨할 수 있다는 연구가 있어 준비 운동을 넉넉히, 점프·방향 바꾸기는 자세에 신경 써요.'],
  lut:['🍂','황체기','체온이 살짝 올라 덥고 숨이 빨리 찰 수 있어요. 물을 더 마시고 유산소 강도는 느낌대로 맞춰요.'],
  pms:['🌧️','황체기 끝','붓고 피곤하면 양을 줄이고 꾸준함만 지켜요. 가볍게 움직이면 기분이 나아지는 데 도움이 돼요.']};
const CYC_K=['men','fol','ovu','lut','pms'];
function cycGet(){ const c=LS.get('cyc',{}); return {starts:Array.isArray(c.starts)?c.starts.filter(d => /^\d{4}-\d\d-\d\d$/.test(d)).sort():[], plen:Math.min(8,Math.max(3,+c.plen||5)), len:+c.len||28}; }
function cycSet(c){ LS.set('cyc',{starts:c.starts.slice(-12), plen:c.plen, len:c.len}); }
function cycDiff(a,b){ return Math.round((parseYmd(b)-parseYmd(a))/864e5); }
function cycLen(starts){ const g=[]; for(let i=1;i<starts.length;i++){ const d=cycDiff(starts[i-1],starts[i]); if(d>=20&&d<=45) g.push(d); } const r=g.slice(-6); return r.length?Math.round(r.reduce((a,b) => a+b,0)/r.length):null; }
function cycInfo(d, c){ c=c||cycGet(); const prev=c.starts.filter(x => x<=d); if(!prev.length) return null; const last=prev[prev.length-1], len=cycLen(prev)||c.len||28, day=cycDiff(last,d)+1;
  if(day>len+15) return {stale:true,last,len,day};
  const ovu=len-14; let k; if(day<=c.plen) k='men'; else if(day>len) k='pms'; else if(day<ovu-1) k='fol'; else if(day<=ovu+1) k='ovu'; else if(day>len-5) k='pms'; else k='lut';
  return {k,day,len,last,ovu,plen:c.plen,next:addDays(last,len),late:day>len?day-len:0,learned:!!cycLen(prev)}; }
function cycStats(c){ c=c||cycGet(); if(!c.starts.length) return null; const by={}; let n=0;
  for(const l of S.logs){ if(!l||l.type==='test'||l.date<c.starts[0]) continue; const i=cycInfo(l.date,c); if(!i||i.stale) continue; const o=by[i.k]||(by[i.k]={n:0,m:0,md:0,mn:0}); o.n++; n++; o.m+=+l.dur||0; if(l.mood){ o.md+=+l.mood; o.mn++; } }
  return n>=8?{n,by}:null; }
let CYC_ADD=false;
function cycCardHtml(){ const c=cycGet(); if(settings.sex!=='f'&&!c.starts.length) return ''; const t=today(), i=cycInfo(t,c);
  const head=`<div class="spread"><h2>생리 주기와 운동 ${tip('생리 시작일만 남기면 지금이 주기의 어느 때인지, 다음 예정일이 언제쯤인지 어림하고 시기별로 운동을 어떻게 맞추면 좋은지 알려 줘요. 두 번 넘게 남기면 내 주기 길이를 배워요. 몸은 사람마다 다르니 참고만 하고, 피임이나 진단 용도로 쓰지 마세요. 통증이 심하거나 주기가 많이 불규칙하면 병원에 물어보세요.')}</h2>${CYC_ADD?'':'<button class="btn sm" data-cyc="open">+ 시작일</button>'}</div>`;
  const form=CYC_ADD?`<div class="cyc-f"><label class="small">시작한 날 <input type="date" id="cycD" value="${t}" max="${t}"></label><label class="small">보통 며칠 <select id="cycPl" style="width:auto">${[3,4,5,6,7,8].map(n => `<option value="${n}"${n===c.plen?' selected':''}>${n}일</option>`).join('')}</select></label>
    <div class="row" style="gap:6px;justify-content:flex-end"><button class="btn sm" data-cyc="cancel">닫기</button><button class="btn sm primary" data-cyc="add">남기기</button></div></div>`:'';
  if(!c.starts.length) return `<div class="card cyc-card">${head}${form}${CYC_ADD?'':'<p class="small muted" style="margin:4px 0 0">지난 생리 시작일을 하나만 남겨도 지금 시기와 운동 팁을 보여 드려요.</p>'}</div>`;
  let body='';
  if(!i||i.stale) body=`<p class="small" style="margin:6px 0 0">마지막 기록(${fmtDay(c.starts[c.starts.length-1])}) 뒤로 오래 지났어요. 최근 시작일을 남겨 주세요.</p>`;
  else { const [ic,n,tx]=CYC_P[i.k], L=Math.min(45,Math.max(i.len,i.day)), cells=[];
    for(let d=1; d<=L; d++){ const k=d<=i.plen?'men':d>i.len?'pms':d<i.ovu-1?'fol':d<=i.ovu+1?'ovu':d>i.len-5?'pms':'lut'; cells.push(`<i class="c-${k}${d===i.day?' now':''}"></i>`); }
    const left=cycDiff(t,i.next);
    body=`<div class="cyc-now"><span class="cyc-ic">${ic}</span><div class="grow"><b>${n} · ${i.day}일째</b><small>${i.late?`예정일보다 ${i.late}일 늦어요`:left===0?'오늘이 다음 예정일이에요':`다음 예정 ${fmtDay(i.next)} · ${left}일 뒤`} · 주기 ${i.len}일${i.learned?'':'(기본값)'}</small></div></div>
      <div class="cyc-bar" aria-hidden="true">${cells.join('')}</div><div class="cyc-lg small">${CYC_K.map(k => `<span><i class="c-${k}"></i>${CYC_P[k][1]}</span>`).join('')}</div>
      <p class="cyc-tip small">${tx}</p>`;
    const st=cycStats(c); if(st){ const row=CYC_K.filter(k => st.by[k]&&st.by[k].n>=2).map(k => { const o=st.by[k]; return `<div><span>${CYC_P[k][0]} ${CYC_P[k][1]}</span><b>${Math.round(o.m/o.n)}분</b><small>${o.n}번${o.mn?` · 기분 ${(o.md/o.mn).toFixed(1)}`:''}</small></div>`; }).join('');
      if(row) body+=`<div class="cyc-st"><p class="small muted" style="margin:0 0 4px">시기별 평균 운동 시간</p><div class="cyc-sr">${row}</div></div>`; } }
  const recent=c.starts.slice(-4).reverse();
  return `<div class="card cyc-card">${head}${form}${body}<details class="cyc-h"><summary class="small">남긴 시작일 ${c.starts.length}개</summary>${recent.map(d => `<div class="cyc-hr"><span class="small">${fmtDay(d)}</span><button class="btn sm ghost" data-cycx="${d}">빼기</button></div>`).join('')}</details></div>`; }
function cycTodayHtml(){ const c=cycGet(); if(!c.starts.length) return ''; const i=cycInfo(today(),c); if(!i||i.stale||(i.k!=='men'&&i.k!=='pms')) return '';
  const [ic,n,tx]=CYC_P[i.k]; return `<div class="card cyc-today"><div class="cyc-now"><span class="cyc-ic">${ic}</span><div class="grow"><b>${n} ${i.day}일째</b><small>${tx}</small></div></div></div>`; }
function cycAdd(d){ const c=cycGet(), t=today(); if(!d) return '날짜를 골라 주세요'; if(d>t) return '앞으로의 날은 남길 수 없어요';
  if(c.starts.includes(d)) return '이미 남긴 날이에요'; if(c.starts.some(x => Math.abs(cycDiff(x,d))<10)) return '다른 시작일과 열흘 안이에요. 그 날을 먼저 빼 주세요';
  c.starts.push(d); c.starts.sort(); cycSet(c); return ''; }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-cyc],[data-cycx]'); if(!b) return;
  if(b.dataset.cycx){ if(b.dataset.sure!=='1'){ b.dataset.sure='1'; b.textContent='지울까요?'; return; } const c=cycGet(); c.starts=c.starts.filter(x => x!==b.dataset.cycx); cycSet(c); toast('뺐어요'); return render(); }
  const a=b.dataset.cyc; if(a==='open') CYC_ADD=true; else if(a==='cancel') CYC_ADD=false;
  else if(a==='add'){ const c=cycGet(), pl=$('#cycPl'); if(pl){ c.plen=+pl.value||5; cycSet(c); } const e=cycAdd($('#cycD').value); if(e) return toast(e); CYC_ADD=false; toast('시작일을 남겼어요'); }
  render(); });
window.__cyc={get:cycGet, info:cycInfo, add:cycAdd, stats:cycStats, html:cycCardHtml};
function renderPlan(){
  const v=$('#v-plan'), t=today(), [Y,M]=S.calMonth.split('-').map(Number), first=new Date(Y,M-1,1), days=new Date(Y,M,0).getDate(), off=(first.getDay()+6)%7;
  const busyOn = d => S.busy.filter(b => (b.start||'').slice(0,10)===d);
  const cells=[]; for(let i=0;i<off;i++) cells.push('<span></span>');
  for(let d=1; d<=days; d++){ const ds=`${Y}-${pad(M)}-${pad(d)}`, did=S.logs.filter(l => l.date===ds), ty=ds>=t?dayTypeFor(ds):null, bz=busyOn(ds).length;
    cells.push(`<button class="cd ${did.length?'did':''} ${ty?'pl':''} ${ds===t?'now':''}" data-day="${ds}" aria-label="${fmtDay(ds)}"><b>${d}</b>${did.length?ico('check'):ty?'<i></i>':''}${bz?'<em></em>':''}</button>`); }
  const next=[0,1,2,3,4,5,6].map(i => addDays(t,i));
  v.innerHTML = `<div class="hello"><h1>내 운동 일정</h1><p>운동할 요일과 시간을 정하면 오늘의 운동 순서가 맞춰지고, 캘린더 앱이나 누크 OS로 보낼 수 있어요.</p></div>
  ${hcqCardHtml()}${gfwCardHtml()}${wciCardHtml()}${evCardHtml()}${rcCardHtml()}${hkpCardHtml()}${splitCardHtml()}${fcsCardHtml()}${ghkCardHtml()}${adhCardHtml()}${crowdCardHtml()}${passCardHtml()}${gmtCardHtml()}${pthCardHtml()}${mtpCardHtml()}${jarCardHtml()}${spdCardHtml()}${awyCardHtml()}${cycCardHtml()}
  <div class="grid2"><div>
    <div class="card"><h2>운동하는 요일 ${tip('요일 수에 따라 나누는 법이 바뀌어요. 2~3일은 전신, 4일은 상체·하체, 5일은 밀기·당기기·하체·상체·유산소, 6일은 밀기·당기기·하체 두 번이에요.')}</h2>
      <div class="chips">${[1,2,3,4,5,6,0].map(d => `<button class="chip ${settings.days.includes(d)?'on':''}" data-wd="${d}">${WD[d]}</button>`).join('')}</div>
      <div class="fgrid" style="margin-top:12px"><label class="f"><span class="lt">시작 시간</span><input type="time" id="ptime" value="${esc(settings.time)}"></label>
      <label class="f"><span class="lt">한 번에</span><select id="pmin">${[20,30,45,60,75,90].map(m => `<option value="${m}" ${settings.minutes===m?'selected':''}>${m}분</option>`).join('')}</select></label></div>
      <h3>다음 7일</h3><div class="list">${next.map(d => { const ty=d===t?todayType():dayTypeFor(d), bz=busyOn(d); return `<div class="li"><div class="when"><b>${parseYmd(d).getDate()}</b><small>${WD[parseYmd(d).getDay()]}</small></div><div class="grow"><b>${ty?esc(D.DAYS[ty].n):'쉬는 날'}</b><small>${ty?`${esc(settings.time)}, ${settings.minutes}분`:'가벼운 스트레칭 추천'}${bz.length?` · 겹치는 일정: ${bz.map(b => esc(b.title)).join(', ')}`:''}</small></div>${ty?`<button class="btn sm ghost pv-go" data-pv="${d}" aria-label="${fmtDay(d)} 운동 미리 보기">미리 보기 ›</button>`:''}</div>`; }).join('')}</div>
    </div>
  </div><div>
    <div class="card"><div class="spread"><h2>${Y}년 ${M}월</h2><div class="row"><button class="btn sm ghost" data-cm="-1" aria-label="이전 달">이전</button><button class="btn sm ghost" data-cm="1" aria-label="다음 달">다음</button></div></div>
      <div class="cal">${['월','화','수','목','금','토','일'].map(w => `<small>${w}</small>`).join('')}${cells.join('')}</div>
      <p class="small muted" style="margin:10px 0 0">체크는 운동한 날, 파란 점은 운동할 날, 회색 점은 가져온 다른 일정이에요.</p></div>
    <div class="card"><h2>다른 캘린더로 보내기 ${tip('.ics 파일은 구글 캘린더, 애플 캘린더, 누크 OS, 옷장 방 일정에서 모두 열 수 있어요. 매주 반복 일정과 10분 전 알림이 같이 들어가요.')}</h2>
      <div class="row"><button class="btn primary sm" id="icsOut">${ico('download')}운동 일정 .ics 받기</button><button class="btn sm" id="icsIn2">${ico('upload')}내 일정 .ics 가져오기</button></div>
      ${S.busy.length?`<p class="small muted" style="margin:10px 0 0">가져온 일정 ${S.busy.length}개 <button class="btn sm ghost" id="busyClr">지우기</button></p>`:''}</div>
  </div></div>`;
  $$('[data-adsw]',v).forEach(b => b.onclick = () => { const [a,c]=b.dataset.adsw.split(',').map(Number); settings.days=[...settings.days.filter(x => x!==a), c].sort(); saveSettings(); renderPlan(); toast(`${WD[a]}요일 대신 ${WD[c]}요일에 운동하도록 바꿨어요`); });
  $$('[data-wd]',v).forEach(b => b.onclick = () => { const d=+b.dataset.wd; settings.days = settings.days.includes(d) ? settings.days.filter(x => x!==d) : [...settings.days, d].sort(); if(settings.days.length<1) settings.days=[d]; saveSettings(); renderPlan(); });
  $('#ptime',v).onchange = e => { settings.time=e.target.value||'19:00'; saveSettings(); renderPlan(); };
  $('#pmin',v).onchange = e => { settings.minutes=+e.target.value; saveSettings(); renderPlan(); };
  $$('[data-cm]',v).forEach(b => b.onclick = () => { const d=new Date(Y, M-1+(+b.dataset.cm), 1); S.calMonth=`${d.getFullYear()}-${pad(d.getMonth()+1)}`; renderPlan(); });
  $$('[data-day]',v).forEach(b => b.onclick = () => dayDetail(b.dataset.day));
  $$('[data-pv]',v).forEach(b => b.onclick = () => dayDetail(b.dataset.pv));
  $('#icsOut',v).onclick = exportICS; $('#icsIn2',v).onclick = () => $('#icsIn').click();
  $('#busyClr',v) && ($('#busyClr',v).onclick = () => { S.busy=[]; LS.set('busy', S.busy); renderPlan(); });
}
/* ---------- 지난 운동 다시 하기: 기록 시트에서 그날 동작·세트 수 그대로 새 운동을 열고(무게는 지금 기록으로 다시 추천), 루틴으로도 저장 */
const rpKs = l => [...new Set((l.items||[]).filter(it => EXK[it.k] && (it.sets||[]).some(x => x.done!==false)).map(it => it.k))];
const rpOk = l => !['sport','test','mob','ivl','pace'].includes(l.type) && rpKs(l).length>0;
function rpGo(id){ const l=S.logs.find(x => x.id===id); if(!l) return; if(S.session && S.session.items.some(it => it.sets.some(x => x.done))) return toast('지금 하는 운동을 먼저 마쳐요');
  const ks=rpKs(l), n=k => { const it=l.items.find(x => x.k===k); return Math.max(1, Math.min(8, it.sets.filter(x => x.done!==false).length)); };
  closeSheet(); go('today'); startSession({type:'custom', name:`${l.name} 다시`, items:ks.map(k => ({k}))});
  S.session.items.forEach(it => { const want=n(it.k); while(it.sets.length<want){ const z=it.sets[it.sets.length-1]||{kg:'',reps:10}; it.sets.push({kg:z.kg, reps:z.reps, done:false}); } it.sets.length=want; });
  saveSession(); LS.set('rpN', (LS.get('rpN',0)||0)+1); renderToday(); toast(`${fmtDay(l.date)} 운동을 다시 열었어요. 무게는 지금 기록으로 맞췄어요`); }
function rpSave(id, b){ const l=S.logs.find(x => x.id===id); if(!l) return; const ks=rpKs(l), key=ks.join(',');
  if(S.routines.some(r => r.items.join(',')===key)) return toast('같은 루틴이 이미 있어요');
  S.routines.push({id:uid(), name:(l.name||'내 루틴').slice(0,20), items:ks, used:0}); saveRoutines(); b.disabled=true; b.textContent='저장했어요'; toast('오늘 탭 "내 루틴"에 넣었어요'); }
window.rpGo=rpGo;
/* ---------- 지난 운동 세트 자세히: 기록 시트에서 동작마다 세트(무게×횟수·느낌·신기록)와 운동량, 쉬는 시간 */
function ddSetsHtml(l){ const its=(l.items||[]).filter(it => (it.sets||[]).some(x => x.done!==false && (x.reps||x.kg))); if(!its.length || l.type==='sport') return '';
  const unit = e => e&&e.u==='sec'?'초':e&&e.u==='min'?'분':'회', FEEL={1:'쉬움',2:'딱 좋음',3:'힘듦'};
  let tot=0, nset=0, npr=0;
  const rows=its.map(it => { const e=EXK[it.k], S2=it.sets.filter(x => x.done!==false && (x.reps||x.kg)); let v=0;
    const chips=S2.map(x => { nset++; if(x.pr) npr++; if(x.kg&&x.reps&&(!e||e.u==='reps'||!e.u)) v+=x.kg*x.reps; return `<span class="dd-s${x.pr?' pr':''}${x.drop?' dp':''}" title="${x.drop?'드롭 세트 ':''}${x.rpe?FEEL[x.rpe]||'':''}">${x.drop?'D ':''}${x.kg?`${x.kg}kg×`:''}${x.reps||0}${x.kg?'':unit(e)}${x.pr?' 🏆':''}${x.rpe===3?' 😮‍💨':x.rpe===1?' 🙂':''}</span>`; }).join('');
    tot+=v; return `<div class="dd-r"><b>${esc(e?e.n:it.k)}</b><div class="dd-ss">${chips}</div>${v?`<small>${num(Math.round(v))}kg</small>`:''}</div>`; }).join('');
  let gap=''; try{ const g=gapStats(l); if(g&&g.n) gap=` · 세트 사이 평균 ${fmtRest(Math.round(g.avg))}`; }catch(e){}
  return `<details class="dd-det"><summary>세트 자세히 · ${nset}세트${npr?` · 신기록 ${npr}`:''}${tot?` · ${num(Math.round(tot))}kg`:''}${gap}</summary>${rows}</details>`; }
window.ddSetsHtml=ddSetsHtml;
/* ---------- 운동 미리 보기: 앞으로 할 날의 동작·세트·추천 무게를 미리 보여 줘요(오늘 기록 기준) */
function planPreviewHtml(d){ const t=today(), ty=d===t?todayType():dayTypeFor(d); if(!ty) return '';
  const P=buildPlan(ty,d); if(!P.items.length) return `<p class="sub">${esc(D.DAYS[ty].n)} 운동을 할 날이에요.</p>`;
  let sets=0; const gs=[]; prHint.n=0;
  const rows=P.items.map((x,j) => { const e=EXK[x.k], r=rx(e), kg=suggestKg(e); sets+=r.sets||1; if(!gs.includes(e.g)) gs.push(e.g);
    const ls=lastSets(x.k), last=ls&&ls.length?ls.reduce((a,b) => ((b.kg||0)*100+(b.reps||0))>((a.kg||0)*100+(a.reps||0))?b:a):null;
    return `<li><span class="pn">${j+1}</span><div class="grow"><b>${esc(e.n)}</b><small>${D.GROUPS[e.g]} · ${r.sets>1?`${r.sets}세트 × `:''}${r.lo?`${r.lo}~`:''}${r.target}${r.unit}${kg?` · ${kg}kg`:''}${x.fin?' · 마무리':''}${x.focus?' · <span class="pg-tag fcs-tag">집중 부위</span>':''}${r.pg?` · <span class="pg-tag">프로그램 ${r.pg}주차</span>`:''}${prHint(e,kg,r)}</small>${last?`<small class="muted">지난번 ${last.kg?`${last.kg}kg × `:''}${last.reps}${e.u==='sec'?'초':e.u==='min'?'분':'회'}</small>`:`<small class="muted">처음 해 보는 동작이에요</small>`}</div></li>`; }).join('');
  const days=Math.round((parseYmd(d)-parseYmd(t))/864e5), when=days===0?'오늘':days===1?'내일':`${days}일 뒤`;
  return `<p class="sub">${when} <b>${esc(P.name)}</b> · ${P.items.length}동작 ${sets}세트 · 약 ${P.min}분 · ${gs.map(g => D.GROUPS[g]).join('·')}</p>
    <ol class="plan pv-plan">${rows}</ol><p class="small muted" style="margin:8px 0 0">추천 무게는 지금까지 기록으로 계산했어요. 그 사이 운동하면 저절로 바뀌어요.</p>`; }
window.planPreviewHtml=planPreviewHtml;
function dayDetail(d){
  const L=S.logs.filter(l => l.date===d), ty=dayTypeFor(d);
  openSheet(`<h2>${fmtDay(d)}</h2>${L.length?L.map(l => `<div class="li dd-li"><div class="grow"><b>${esc(l.name)}</b><small>${l.dur}분 · ${l.type==='sport'?esc(l.sub||''):`운동량 ${num(l.vol)}kg`} · ${num(l.kcal)}kcal</small><small>${l.items.map(it => esc(EXK[it.k]?EXK[it.k].n:it.k)).join(', ')}</small>${l.mood||l.note?`<small>${l.mood?moodOf(l.mood)[1]+' '+moodOf(l.mood)[2]:''}${l.mood&&l.note?' · ':''}${l.note?'“'+esc(l.note)+'”':''}</small>`:''}${ddSetsHtml(l)}${rpOk(l)?`<div class="row rp-row"><button class="btn sm primary" data-rpgo="${l.id}">${ico('play')}이대로 다시 하기</button><button class="btn sm ghost" data-rpsave="${l.id}">${ico('plus')}루틴으로 저장</button></div>`:''}</div><div class="dd-btns">${lgEditable(l)?`<button class="btn sm ghost" data-lged="${l.id}">✏️ 고치기</button>`:''}<button class="btn sm danger" data-del="${l.id}">지우기</button></div></div>`).join(''):(ty&&d>=today()?planPreviewHtml(d):`<p class="sub">${ty?`${esc(D.DAYS[ty].n)} 운동을 할 날이에요.`:'운동 기록이 없어요.'}</p>`)}
    <div class="foot">${d<=today()?`<button class="btn" id="ddAdd" data-tip="앱 없이 한 운동을 동작·세트로 적어요">${ico('plus')}이 날 운동 적기</button>`:''}<button class="btn ghost" id="dx">닫기</button></div>`, s => { $('#dx',s).onclick=closeSheet; $('#ddAdd',s) && ($('#ddAdd',s).onclick=() => { closeSheet(); lgAddPast(d); });
    $$('[data-rpgo]',s).forEach(b => b.onclick = () => rpGo(b.dataset.rpgo));
    $$('[data-rpsave]',s).forEach(b => b.onclick = () => rpSave(b.dataset.rpsave, b));
    $$('[data-lged]',s).forEach(b => b.onclick = () => lgEdit(b.dataset.lged));
    $$('[data-del]',s).forEach(b => b.onclick = () => { if(!confirmInline(b, '지울까요?')) return; S.logs=S.logs.filter(l => l.id!==b.dataset.del); saveLogs(); closeSheet(); render(); toast('지웠어요'); }); });
}
/* ---------- 지난 기록 고치기: 기록 시트에서 ✏️ → 이름·시간(분)·동작별 세트 무게/횟수 고치기·세트 빼기·더하기 → 운동량·열량 다시 계산(sessionStats). 종목·몸 풀기 등 세트 없는 기록은 제외, gym.lgEditN */
function lgEditable(l){ return l && l.type!=='sport' && (l.items||[]).some(it => EXK[it.k] && (it.sets||[]).length); }
function lgEdit(id, W0, isNew){ const l=isNew ? W0 : S.logs.find(x => x.id===id); if(!l || (!isNew && !W0 && !lgEditable(l))) return; const W=W0 || JSON.parse(JSON.stringify(l)), unit=e => e.u==='sec'?'초':e.u==='min'?'분':'회';
  const body=() => W.items.map((it,i) => { const e=EXK[it.k]; if(!e) return ''; return `<div class="lge-it"><div class="spread"><b>${esc(e.n)}</b><button class="btn sm ghost" data-lgadd="${i}">${ico('plus')}세트</button></div>
    ${(it.sets||[]).map((x,j) => `<div class="lge-s"><span class="lge-n">${j+1}</span>${e.w?`<input type="number" inputmode="decimal" step="0.5" min="0" value="${x.kg??''}" data-lgkg="${i}:${j}" aria-label="${esc(e.n)} ${j+1}세트 무게"><em>kg ×</em>`:''}<input type="number" inputmode="numeric" min="0" value="${x.reps??''}" data-lgr="${i}:${j}" aria-label="${esc(e.n)} ${j+1}세트 ${unit(e)}"><em>${unit(e)}</em><button class="lge-x" data-lgx="${i}:${j}" aria-label="${j+1}세트 빼기">✕</button></div>`).join('')||'<p class="small muted" style="margin:4px 0">세트가 없어요. 이 동작은 저장할 때 빠져요.</p>'}</div>`; }).join('');
  openSheet(`<h2>${isNew?'운동 적기':'기록 고치기'}</h2><p class="sub">${fmtDay(l.date)} · ${isNew?'앱 없이 한 운동을 동작·세트로 적어 두면 기록·연속·리그에 함께 들어가요.':'잘못 적힌 무게나 횟수를 바로잡아요.'} 운동량과 열량은 저장할 때 다시 계산해요.</p>
    <div class="lge-top"><label>이름<input type="text" id="lgName" maxlength="30" value="${esc(W.name||'')}"></label><label>운동 시간<span><input type="number" id="lgDur" min="1" max="600" value="${W.dur||1}"> 분</span></label></div>
    <div id="lgBody">${body()}</div>${W.items.filter(it => EXK[it.k]).length?'':'<p class="small muted" style="margin:6px 0">아래 단추로 한 동작을 더해 보세요.</p>'}
    <button class="btn sm" id="lgMove" style="margin-top:8px">${ico('plus')}동작 더하기</button>
    <div class="foot"><button class="btn ghost" id="lgCancel">그만두기</button><button class="btn primary" id="lgSave">저장</button></div>`, sh => {
    const sync=() => { $$('[data-lgkg]',sh).forEach(inp => { const [i,j]=inp.dataset.lgkg.split(':').map(Number); W.items[i].sets[j].kg=Math.max(0, +inp.value||0); }); $$('[data-lgr]',sh).forEach(inp => { const [i,j]=inp.dataset.lgr.split(':').map(Number); W.items[i].sets[j].reps=Math.max(0, Math.round(+inp.value||0)); }); };
    sh.addEventListener('click', ev => { const a=ev.target.closest('[data-lgadd]'), x=ev.target.closest('[data-lgx]'); if(!a&&!x) return; sync();
      if(a){ const it=W.items[+a.dataset.lgadd], last=(it.sets||[])[it.sets.length-1]; (it.sets=it.sets||[]).push(last?{kg:last.kg, reps:last.reps}:{kg:0, reps:EXK[it.k].u==='sec'?30:10}); }
      if(x){ const [i,j]=x.dataset.lgx.split(':').map(Number); W.items[i].sets.splice(j,1); }
      $('#lgBody',sh).innerHTML=body(); });
    $('#lgCancel',sh).onclick=() => { closeSheet(); dayDetail(l.date); };
    $('#lgMove',sh).onclick=() => { sync(); W.name=$('#lgName',sh).value; W.dur=Math.max(1, Math.round(+$('#lgDur',sh).value||W.dur||1));
      pickMoveSheet(k => { const e=EXK[k]; if(!e) return lgEdit(id, W, isNew); const kg=e.w ? (+suggestKg(e)||0) : 0; W.items.push({k, sets:[0,1,2].map(() => ({kg, reps:e.u==='sec'?30:e.u==='min'?10:10}))}); lgEdit(id, W, isNew); }); };
    $('#lgSave',sh).onclick=() => { sync(); const its=W.items.filter(it => EXK[it.k] && (it.sets||[]).some(x => (+x.reps||0)>0)).map(it => Object.assign(it,{sets:it.sets.filter(x => (+x.reps||0)>0)}));
      if(!its.length) return toast('세트가 하나는 있어야 해요. 기록을 없애려면 지우기를 눌러요');
      const dur=Math.max(1, Math.min(600, Math.round(+$('#lgDur',sh).value||l.dur||1))), st=sessionStats({items:its.map(it => ({k:it.k, sets:it.sets.map(x => Object.assign({},x,{done:true}))})), start:0, end:dur*60000});
      if(isNew){ const [h,m]=(settings.time||'19:00').split(':').map(Number), st0=parseYmd(W.date); st0.setHours(h||19, m||0, 0, 0);
        const N={id:uid(), date:W.date, start:+st0, end:+st0+dur*60000, name:($('#lgName',sh).value.trim()||'직접 적은 운동').slice(0,30), type:'custom', dur, vol:st.vol, kcal:st.kcal, items:its, manual:1};
        S.logs.push(N); S.logs.sort((a,b) => a.date<b.date?-1:a.date>b.date?1:(a.start||0)-(b.start||0)); saveLogs(); LS.set('lgAddN', (+LS.get('lgAddN',0)||0)+1); closeSheet(); render(); try{ syncLink(); }catch(e){} toast('운동을 적었어요'); return dayDetail(N.date); }
      const L=S.logs.find(x => x.id===id); if(!L) return closeSheet();
      L.name=($('#lgName',sh).value.trim()||L.name).slice(0,30); L.dur=dur; L.items=its.concat(W.items.filter(it => !EXK[it.k])); L.vol=st.vol; const n0=(l.items||[]).reduce((a,it) => a+(it.sets||[]).length,0), n1=its.reduce((a,it) => a+it.sets.length,0); L.kcal=Math.max(st.kcal, Math.round((+l.kcal||0)*n1/Math.max(1,n0))); L.edited=Date.now();
      saveLogs(); LS.set('lgEditN', (+LS.get('lgEditN',0)||0)+1); closeSheet(); render(); try{ syncLink(); }catch(e){} toast('기록을 고쳤어요'); dayDetail(L.date); }; }); }
function lgAddPast(d){ lgEdit(null, {date:d, name:'직접 적은 운동', dur:+settings.minutes||45, items:[]}, true); }
window.__lge={editable:lgEditable, edit:lgEdit, add:lgAddPast};
function planEvents(){ // 앞으로 운동 일정(요일 반복) → 누크 링크·.ics
  if(!settings.days.length) return [];
  const BY=['SU','MO','TU','WE','TH','FR','SA'], t=today(); let d=t; for(let i=0;i<7 && !settings.days.includes(parseYmd(d).getDay());i++) d=addDays(d,1);
  const [h,m]=settings.time.split(':').map(Number), endM=h*60+m+settings.minutes, end=`${pad(Math.floor(endM/60)%24)}:${pad(endM%60)}`;
  const spEv=Object.entries(settings.sportPlan||{}).filter(([k,ds]) => SPK[k] && ds.length).map(([k,ds]) => { let d2=t; for(let i=0;i<7 && !ds.includes(parseYmd(d2).getDay());i++) d2=addDays(d2,1);
    return {id:'gym-sp-'+k, title:`운동방: ${SPK[k].n} 연습`, start:`${d2}T${settings.time}`, end:`${d2}T${end}`, rrule:'FREQ=WEEKLY;BYDAY='+ds.map(x => BY[x]).join(','), alarm:10, note:`${SPK[k].n} 카메라 자세 연습. https://show0963-sudo.github.io/places/gym/#sport`}; });
  return [...spEv, {id:'gym-weekly', title:'운동방: 오늘의 운동', start:`${d}T${settings.time}`, end:`${d}T${end}`, rrule:'FREQ=WEEKLY;BYDAY='+settings.days.map(x => BY[x]).join(','), alarm:10, note:`${G().n}, ${tierName()} 기구, ${settings.minutes}분. https://show0963-sudo.github.io/places/gym/`}];
}
function exportICS(){ const ev=planEvents(); if(!ev.length) return toast('운동하는 요일을 먼저 골라 주세요'); NL.download('운동방-일정.ics', NL.toICS(ev, '블레스 누크 운동방')); toast('.ics 파일을 받았어요. 캘린더 앱에서 열어 주세요'); }
$('#icsIn').onchange = async e => { const f=e.target.files[0]; e.target.value=''; if(!f) return; const list=NL.parseICS(await f.text()).filter(x => x.start && x.start.slice(0,10)>=addDays(today(),-1)).slice(0,300);
  S.busy=list.map(x => ({title:x.title||'일정', start:x.start, end:x.end})); LS.set('busy', S.busy); toast(`일정 ${S.busy.length}개를 가져왔어요`); render(); };

/* ---------- 식단 ---------- */
function targets(){ const s=settings, w=+s.weight||65, bmr=10*w+6.25*(+s.height||170)-5*(+s.age||30)+(s.sex==='f'?-161:5), tdee0=bmr*(+s.act||1.375), at=LS.get('atdee',null), tdee=at&&at.use&&at.v>=1000&&at.v<=6000?at.v:tdee0;
  const adj={lose:-400, muscle:250, strength:200}[s.goal]||0, kcal=Math.round((tdee+adj)/10)*10, p=Math.round(w*(s.goal==='lose'?1.8:1.6)), f=Math.round(kcal*.25/9), c=Math.max(0, Math.round((kcal-p*4-f*9)/4));
  return {kcal, p, c, f, bmr:Math.round(bmr), tdee:Math.round(tdee), tdee0:Math.round(tdee0), adaptive:tdee!==tdee0}; }
const mealsOf = d => S.meals[d] || [];
function foodOf(m){ return m.k ? FOODK[m.k] : m.custom; }
function foodTotals(d){ const t={kcal:0,p:0,c:0,f:0}; mealsOf(d).forEach(m => { const f=foodOf(m); if(!f) return; ['kcal','p','c','f'].forEach(x => t[x]+=(f[x]||0)*(m.q||1)); }); return t; }
function macroBars(t, tg, compact){
  const burned=S.logs.filter(l => l.date===S.foodDay || (compact && l.date===today())).reduce((a,l) => a+(l.kcal||0), 0);
  const row=(n,v,goal,u,cls) => `<div class="mb"><div class="spread"><span>${n}</span><span><b>${num(v)}</b> / ${num(goal)}${u}</span></div><div class="progress ${cls||''}"><i style="width:${Math.min(100, v/Math.max(1,goal)*100)}%"></i></div></div>`;
  return `${row('열량', t.kcal, tg.kcal+burned, 'kcal', t.kcal>tg.kcal+burned?'over':'')}${row('단백질', t.p, tg.p, 'g')}${compact?'':row('탄수화물', t.c, tg.c, 'g')+row('지방', t.f, tg.f, 'g')}
    ${burned?`<p class="small muted" style="margin:6px 0 0">운동으로 ${num(burned)}kcal를 써서 그만큼 목표에 더했어요.</p>`:''}`;
}
const SLOTS=[['b','아침'],['l','점심'],['d','저녁'],['s','간식']];
/* ---------- 내 진짜 유지 열량: 최근 28일 먹은 열량 평균 − 몸무게 추세(kg/일 × 7700) → 실제 유지 열량 어림, 공식값과 비교·목표 열량에 반영. gym.atdee {use,v,at} ---------- */
function atdData(days=28){ const s=settings, w=+s.weight||65, bmr=10*w+6.25*(+s.height||170)-5*(+s.age||30)+(s.sex==='f'?-161:5), f0=Math.round(bmr*(+s.act||1.375)), t=today(), L=[];
  for(let i=days;i>=1;i--){ const d=addDays(t,-i); if(!mealsOf(d).length) continue; const k=foodTotals(d).kcal; if(k<bmr*.6) continue; L.push({d,k}); }
  const W=(S.weights||[]).filter(x => x.date>=addDays(t,-days) && x.date<t); let slope=null, span=0;
  if(W.length>=4){ const xs=W.map(x => (parseYmd(x.date)-parseYmd(t))/864e5), ys=W.map(x => +x.kg), mx=xs.reduce((a,b) => a+b,0)/xs.length, my=ys.reduce((a,b) => a+b,0)/ys.length, sxx=xs.reduce((a,x) => a+(x-mx)**2,0); span=xs[xs.length-1]-xs[0];
    if(sxx>0&&span>=10) slope=xs.reduce((a,x,i) => a+(x-mx)*(ys[i]-my),0)/sxx; }
  const n=L.length, avg=n?L.reduce((a,x) => a+x.k,0)/n:0, ok=n>=10&&slope!=null, est=ok?Math.round((avg-slope*7700)/10)*10:null;
  const conf=!ok?0:(n>=20&&W.length>=8?3:n>=14&&W.length>=6?2:1), wild=ok&&(est<bmr*.9||est>bmr*2.6);
  return {n, avg:Math.round(avg), slope, wk:slope!=null?slope*7:null, wN:W.length, span, est, f0, bmr:Math.round(bmr), conf, wild, ok}; }
function atdCardHtml(){ const R=atdData(), at=LS.get('atdee',{}), sg=v => (v>0?'+':v<0?'−':'')+num(Math.abs(Math.round(v)));
  const head=`<div class="spread"><h2>내 진짜 유지 열량 ${tip('공식(나이·키·몸무게·활동량)으로 낸 하루 소모 열량은 사람마다 10~20% 틀릴 수 있어요. 최근 4주 동안 적은 식단 평균과 몸무게가 실제로 움직인 속도(지방 1kg ≈ 7,700kcal)로 내 몸이 실제로 쓰는 열량을 거꾸로 어림해요. 식단을 적은 날이 많고 몸무게를 자주 잴수록 정확해져요. 적지 않은 간식이 있으면 실제보다 낮게 나와요. 물·염분 때문에 몸무게가 출렁이니 2주 넘게 꾸준히 적은 값으로 봐요.')}</h2>${R.ok?`<span class="tag">${['','믿음 낮음','믿음 보통','믿음 높음'][R.conf]}</span>`:''}</div>`;
  if(!R.ok){ const need=[R.n<10?`식단을 다 적은 날 ${R.n}/10일`:'',R.slope==null?`몸무게 ${R.wN}번(10일 넘게 걸쳐 4번 이상 필요)`:''].filter(Boolean).join(' · ');
    return `<div class="card atd-card">${head}<p class="small muted" style="margin:6px 0 0">최근 4주 기록으로 내 몸이 실제로 쓰는 열량을 찾아 드려요. 아직 모자란 것: ${need}.</p><div class="atd-prog"><i style="width:${Math.min(100,R.n/10*100)}%"></i></div></div>`; }
  const diff=R.est-R.f0, pct=Math.round(diff/R.f0*100), use=!!at.use, goal=settings.goal, adj={lose:-400,muscle:250,strength:200}[goal]||0, tgt=Math.round((R.est+adj)/10)*10;
  if(at.use&&Math.abs((at.v||0)-R.est)>=10&&!R.wild){ LS.set('atdee',{use:1,v:R.est,at:today()}); }
  const msg=R.wild?'값이 너무 동떨어져요. 적지 못한 끼니가 많거나 몸무게 잰 시각이 들쭉날쭉한지 살펴봐요.':Math.abs(pct)<5?'공식값과 거의 같아요. 지금 목표 열량을 그대로 믿어도 돼요 👍':diff>0?`공식보다 하루 ${num(diff)}kcal 더 쓰는 몸이에요. 생각보다 많이 움직이거나 근육이 많은 편이에요.`:`공식보다 하루 ${num(-diff)}kcal 덜 쓰는 몸이에요. 적지 못한 간식이 있거나, 활동량이 생각보다 적을 수 있어요.`;
  return `<div class="card atd-card">${head}
    <div class="atd-big"><div><small>공식으로 낸 값</small><b>${num(R.f0)}</b></div><span>→</span><div class="me"><small>내 기록으로 낸 값</small><b>${num(R.est)}</b></div></div>
    <p class="small muted" style="margin:6px 0 0;text-align:center">kcal/일 · 차이 ${sg(diff)}kcal (${pct>0?'+':''}${pct}%)</p>
    <div class="stats" style="margin-top:8px"><div class="stat"><small>먹은 열량 평균</small><b>${num(R.avg)}<em>kcal</em></b><small>${R.n}일 기록</small></div><div class="stat"><small>몸무게 흐름</small><b>${R.wk>0?'+':R.wk<0?'−':''}${Math.abs(R.wk).toFixed(2)}<em>kg/주</em></b><small>${R.wN}번 잼</small></div><div class="stat"><small>목표대로 먹으면</small><b>${num(tgt)}<em>kcal</em></b><small>${adj?`${adj>0?'+':'−'}${Math.abs(adj)} 반영`:'유지'}</small></div></div>
    <p class="small" style="margin:8px 0 0">${msg}</p>
    ${R.wild?'':`<div class="row" style="margin-top:8px;gap:8px;align-items:center"><button class="btn sm ${use?'ghost':'primary'}" data-atduse="1">${use?'공식값으로 되돌리기':'내 목표 열량에 반영'}</button>${use?'<span class="small muted">지금 목표 열량이 이 값을 따라요</span>':''}</div>`}</div>`; }
function atdRedraw(){ const el=document.querySelector('.atd-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=atdCardHtml(); el.replaceWith(w.firstElementChild); }
document.addEventListener('click', ev => { if(!ev.target.closest('[data-atduse]')) return; const at=LS.get('atdee',{}), R=atdData();
  if(at.use){ LS.set('atdee',{use:0}); toast('목표 열량을 공식값으로 되돌렸어요'); } else { if(!R.ok||R.wild) return; LS.set('atdee',{use:1,v:R.est,at:today()}); toast(`하루 소모 열량을 ${num(R.est)}kcal로 맞췄어요. 목표 열량이 ${num(targets().kcal)}kcal가 됐어요`); }
  if(typeof render==='function') render(); else atdRedraw(); });
window.__atd={data:atdData, html:atdCardHtml};
/* ---------- 최근 7일 열량 수지: 먹은 열량 vs 쓴 열량(기초대사×1.2 + 운동), 몸무게 실제 변화와 비교 ---------- */
function balanceData(){ const tg=targets(), base=Math.round(tg.bmr*1.2), t=today(), days=[];
  for(let i=6;i>=0;i--){ const d=addDays(t,-i), ft=foodTotals(d), ex=S.logs.filter(l => l.date===d).reduce((s,l) => s+(+l.kcal||0), 0), logged=mealsOf(d).length>0;
    days.push({d, in:Math.round(ft.kcal), out:base+Math.round(ex), ex:Math.round(ex), logged, part:logged && ft.kcal<base*.5}); }
  const L=days.filter(x => x.logged && !x.part), net=L.length?Math.round(L.reduce((s,x) => s+x.in-x.out, 0)/L.length):null;
  // 실제 몸무게: 최근 21일 직선 추세(kg/주)
  const W=(S.weights||[]).filter(w => w.date>=addDays(t,-21)); let real=null;
  if(W.length>=3){ const xs=W.map(w => (parseYmd(w.date)-parseYmd(t))/864e5), ys=W.map(w => +w.kg), mx=xs.reduce((a,b) => a+b,0)/xs.length, my=ys.reduce((a,b) => a+b,0)/ys.length;
    const sxx=xs.reduce((s,x) => s+(x-mx)**2, 0); if(sxx>0 && xs[xs.length-1]-xs[0]>=7) real=xs.reduce((s,x,i) => s+(x-mx)*(ys[i]-my), 0)/sxx*7; }
  return {days, L, net, base, real, pred:net==null?null:net*7/7700}; }
/* ---------- 7일 식단 성적표: 적은 날마다 열량(목표 ±10%)·단백질(90%+)·탄수·지방을 목표와 견줘 칸으로, 평균 비율·가장 자주 모자란 것 한마디 ---------- */
function nrcData(days=7){ const tg=targets(), t=today(), out=[];
  for(let i=days-1;i>=0;i--){ const d=addDays(t,-i), L=mealsOf(d); if(!L.length){ out.push({d, none:true}); continue; } const x=foodTotals(d);
    out.push({d, kcal:x.kcal, p:x.p, c:x.c, f:x.f, ok:{kcal:Math.abs(x.kcal-tg.kcal)<=tg.kcal*.1, p:x.p>=tg.p*.9, c:Math.abs(x.c-tg.c)<=tg.c*.2, f:x.f<=tg.f*1.2}, part:x.kcal<tg.bmr*.5 || (i===0 && x.kcal<tg.kcal*.7), now:i===0 && x.kcal<tg.kcal*.7}); }
  const L=out.filter(x => !x.none && !x.part), n=L.length, avg=k => n?L.reduce((a,x) => a+x[k],0)/n:0, cnt=k => L.filter(x => x.ok[k]).length;
  const cal=avg('kcal')||1, ratio={p:Math.round(avg('p')*4/cal*100), c:Math.round(avg('c')*4/cal*100), f:Math.round(avg('f')*9/cal*100)};
  return {tg, out, n, avg:{kcal:avg('kcal'), p:avg('p'), c:avg('c'), f:avg('f')}, cnt:{kcal:cnt('kcal'), p:cnt('p'), c:cnt('c'), f:cnt('f')}, ratio}; }
function nrcCardHtml(){ const R=nrcData(); if(R.n<2) return ''; const tg=R.tg, K=[['kcal','열량'],['p','단백질'],['c','탄수'],['f','지방']];
  const cell=(x,k) => { if(x.none) return '<i class="nr-c no" title="안 적음"></i>'; if(x.part) return `<i class="nr-c pt" title="${x.now?'오늘은 아직 먹는 중':'일부만 적음'}"></i>`; const v=x[k], g=tg[k], ok=x.ok[k], hi=v>g;
    return `<i class="nr-c ${ok?'ok':hi?'hi':'lo'}" title="${x.d} ${num(v)}${k==='kcal'?'kcal':'g'} / 목표 ${num(g)}">${ok?'':hi?'▲':'▼'}</i>`; };
  const pct=(v,g) => Math.round(v/g*100), miss=K.map(([k,n]) => ({k,n,m:R.n-R.cnt[k]})).sort((a,b) => b.m-a.m)[0];
  let msg; if(miss.m<=1) msg='🎉 이번 주 식단이 목표와 잘 맞아요. 이대로 이어 가요.';
  else if(miss.k==='p') msg=`단백질이 ${miss.m}일 모자랐어요. 끼니마다 손바닥만 한 단백질(달걀 2개·닭가슴살 1팩·두부 반 모)을 하나씩 더해 봐요.`;
  else if(miss.k==='kcal') msg=R.avg.kcal>tg.kcal?`열량이 목표보다 ${num(R.avg.kcal-tg.kcal)}kcal쯤 많은 날이 잦아요. 간식·음료부터 줄여 봐요.`:`열량이 목표보다 ${num(tg.kcal-R.avg.kcal)}kcal쯤 모자란 날이 잦아요. 너무 적게 먹으면 운동 힘이 떨어져요.`;
  else if(miss.k==='c') msg=R.avg.c>tg.c?'탄수화물이 많은 날이 잦아요. 밥 양을 2/3로, 단 음료를 물로 바꿔 봐요.':'탄수화물이 적은 날이 잦아요. 운동 전 끼니엔 밥·고구마·바나나를 챙겨요.';
  else msg='지방이 많은 날이 잦아요. 튀김·크림 소스를 구이·찜으로 바꿔 봐요.';
  return `<div class="card nrc-card"><div class="spread"><h2>7일 식단 성적표 ${tip(`식단을 적은 날만 목표와 견줘요. 열량은 목표 ±10%, 단백질은 90% 넘게, 탄수는 ±20%, 지방은 120% 아래면 초록이에요. ▲는 많음, ▼는 모자람. 하루 기초대사량 절반도 안 적은 날과 아직 목표의 70%가 안 된 오늘은 빗금으로 두고 빼요.`)}</h2><span class="small muted">${R.n}일 적음</span></div>
    <div class="nr-grid"><span></span>${R.out.map(x => `<small>${'일월화수목금토'[parseYmd(x.d).getDay()]}</small>`).join('')}<span></span>
      ${K.map(([k,n]) => `<b>${n}</b>${R.out.map(x => cell(x,k)).join('')}<small class="nr-n">${R.cnt[k]}/${R.n}</small>`).join('')}</div>
    <div class="nr-avg">${K.map(([k,n]) => `<div><small>${n} 평균</small><b>${num(R.avg[k])}<em>${k==='kcal'?'kcal':'g'}</em></b><small>목표의 ${pct(R.avg[k],tg[k])}%</small></div>`).join('')}</div>
    <div class="nr-ratio" title="평균 열량 비율"><i style="width:${R.ratio.c}%;background:#FF9F0A"></i><i style="width:${R.ratio.p}%;background:#0A84FF"></i><i style="width:${R.ratio.f}%;background:#BF5AF2"></i></div>
    <p class="small muted" style="margin:4px 0 0">열량 비율 탄수 ${R.ratio.c}% · 단백질 ${R.ratio.p}% · 지방 ${R.ratio.f}%</p>
    <p class="small" style="margin:8px 0 0">${msg}</p></div>`; }
window.__nrc={data:nrcData, html:nrcCardHtml};
function balanceCardHtml(){ const B=balanceData(); if(!B.L.length) return '';
  const mx=Math.max(...B.days.map(x => Math.max(x.in, x.out)), 1), H=90, bw=13;
  const bars=B.days.map((x,i) => { const X=12+i*44, hi=x.in/mx*H, ho=x.out/mx*H, dd=parseYmd(x.d);
    return `<g><rect x="${X}" y="${H-hi+6}" width="${bw}" height="${Math.max(1,hi)}" rx="3" class="${!x.logged?'bl-none':x.part?'bl-part':'bl-in'}"><title>먹음 ${num(x.in)}kcal${!x.logged?' (기록 없음)':x.part?' (일부만 적은 듯)':''}</title></rect>
      <rect x="${X+bw+2}" y="${H-ho+6}" width="${bw}" height="${ho}" rx="3" class="bl-out"><title>씀 ${num(x.out)}kcal (운동 ${num(x.ex)})</title></rect>
      <text x="${X+bw+1}" y="${H+20}" text-anchor="middle" class="bl-d">${'일월화수목금토'[dd.getDay()]}</text></g>`; }).join('');
  const sign=v => (v>0?'+':v<0?'−':'')+num(Math.abs(Math.round(v))), kg=v => (v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(2)+'kg';
  const goal=settings.goal, msg = B.net<-150 ? (goal==='muscle'||goal==='strength' ? '근육을 늘리는 목표에는 조금 모자라요. 하루 한 끼 단백질 간식을 더해 보세요.' : '줄이는 흐름이에요. 이 속도가 무리 없는 범위예요.')
    : B.net>150 ? (goal==='lose' ? '쓴 것보다 많이 먹고 있어요. 저녁 간식부터 줄여 봐요.' : '남는 흐름이에요. 운동과 함께라면 근육을 붙이기 좋아요.') : '먹은 만큼 쓰고 있어요. 몸무게가 거의 그대로일 거예요.';
  let cmp=''; if(B.real!=null && B.pred!=null){ const gap=B.real-B.pred;
    cmp=`<p class="small" style="margin:8px 0 0">실제 몸무게 변화는 주 <b>${kg(B.real)}</b>이에요. ${Math.abs(gap)<.25?'기록과 잘 맞아요 👍':gap>0?'기록보다 늘고 있어요. 적지 못한 음식이 있거나 실제 소모가 적을 수 있어요.':'기록보다 줄고 있어요. 먹은 양을 넉넉히 적었거나 활동이 더 많을 수 있어요.'}</p>`; }
  return `<div class="card bl-card"><h2>최근 7일 열량 수지 ${tip(`먹은 열량은 식단 기록, 쓴 열량은 기초대사량(${num(Math.round(B.base/1.2))}kcal)×1.2에 그날 운동 열량을 더했어요. 식단을 적은 날만 계산하고, 기초대사량의 절반도 안 적은 날은 빼요. 7,700kcal ≈ 몸무게 1kg으로 짐작해요.`)}</h2>
    <div class="row bl-leg"><span><i class="bl-in"></i>먹음</span><span><i class="bl-out"></i>씀</span><span class="muted small">${B.L.length}일 기록</span></div>
    <svg viewBox="0 0 320 ${H+26}" class="bl-svg">${bars}</svg>
    <div class="stats"><div class="stat"><small>하루 평균</small><b>${sign(B.net)}<em>kcal</em></b></div><div class="stat"><small>이대로 한 주</small><b>${kg(B.pred)}</b></div><div class="stat"><small>이대로 한 달</small><b>${kg(B.pred*30/7)}</b></div></div>
    <p class="small" style="margin:10px 0 0">${msg}</p>${cmp}</div>`; }
function renderFood(){
  const v=$('#v-food'), d=S.foodDay, t=foodTotals(d), tg=targets(), cups=S.water[d]||0, ws=S.weights.slice(-30);
  const needP=Math.max(0, tg.p-t.p), sugg=needP>10 ? D.FOODS.filter(f => f.cat==='단백질'||f.cat==='유제품').sort((a,b) => (b.p/b.kcal)-(a.p/a.kcal)).slice(0,3) : [];
  v.innerHTML = `<div class="hello"><h1>식단</h1><p>목표 "${esc(G().n)}"에 맞춘 하루 열량과 단백질이에요. 먹은 것을 적으면 남은 양을 알려 줘요.</p></div>
  <div class="card"><div class="spread"><div class="row"><button class="btn sm ghost" data-fd="-1">이전</button><b>${fmtDay(d)}</b><button class="btn sm ghost" data-fd="1" ${d>=today()?'disabled':''}>다음</button></div><button class="btn sm" id="bodyBtn" data-tip="키·몸무게·나이·활동량으로 기초대사량(미플린 공식)과 하루 소모량을 계산해요.">${ico('scale')}내 몸 정보</button></div>${settings.bodySet||(S.weights||[]).length?'':`<div class="row" style="margin-top:10px;gap:8px"><span class="chip">기본값으로 계산 중</span><span class="small muted">내 몸 정보를 적으면 내 기준 열량·단백질로 바뀌어요</span></div>`}</div>
  <div class="grid2"><div>
    ${SLOTS.map(([k,n]) => { const L=mealsOf(d).map((m,i) => ({m,i})).filter(x => x.m.slot===k); const kc=L.reduce((a,x) => a+(foodOf(x.m)?.kcal||0)*(x.m.q||1), 0);
      return `<div class="card meal"><div class="spread"><h2 style="margin:0">${n} <small class="muted">${num(kc)}kcal</small></h2><button class="btn sm" data-addf="${k}">${ico('plus')}추가</button></div>
      ${L.length?`<div class="list">${L.map(({m,i}) => { const f=foodOf(m); return `<div class="li"><div class="grow"><b>${esc(f?f.n:'음식')}${m.q&&m.q!==1?` × ${m.q}`:''}</b><small>${num((f?.kcal||0)*(m.q||1))}kcal · 단백질 ${num((f?.p||0)*(m.q||1))}g</small></div><button class="btn sm ghost" data-delf="${i}" aria-label="지우기">${ico('trash')}</button></div>`; }).join('')}</div>`:''}</div>`; }).join('')}
  </div><div>
    <div class="card"><h2>오늘 합계 ${tip(`하루 목표 ${num(tg.kcal)}kcal = 하루 소모량 ${num(tg.tdee)}kcal ${tg.kcal>=tg.tdee?'+':'-'} ${num(Math.abs(tg.kcal-tg.tdee))}kcal(목표 보정). 단백질은 몸무게 1kg당 ${settings.goal==='lose'?1.8:1.6}g, 지방은 열량의 25%로 잡았어요.`)}</h2>${macroBars(t, tg)}
      ${sugg.length?`<p class="small" style="margin:12px 0 6px">단백질이 ${num(needP)}g 모자라요. 이런 걸 더해 보세요.</p><div class="chips">${sugg.map(f => `<button class="chip" data-quick="${f.k}">${esc(f.n)}</button>`).join('')}</div>`:''}</div>
    <div class="card"><h2>물 ${tip('하루 8잔(약 2L)을 목표로 해요. 운동한 날은 1~2잔 더 마셔요.')}</h2><div class="cups">${Array.from({length:10}, (_,i) => `<button class="cup ${i<cups?'on':''}" data-cup="${i+1}" aria-label="물 ${i+1}잔">${ico('drop')}</button>`).join('')}</div><p class="small muted" style="margin:8px 0 0">${cups}잔, 약 ${(cups*.25).toFixed(1)}L</p></div>
    <div class="card"><div class="spread"><h2>몸무게</h2><div class="row"><input type="number" id="wIn" step="0.1" inputmode="decimal" placeholder="${esc(settings.weight)}" style="width:96px"><button class="btn sm primary" id="wSave">적기</button></div></div>
      <div id="wtBox">${wtChartHtml()}</div>${wgoalHtml()}</div>
    ${wjpCardHtml()}
    ${protSplitHtml(d)}
    ${pwfCardHtml()}
    ${nxmCardHtml(d)}
    ${shopCardHtml()}
    ${rcpCardHtml()}${lblCardHtml()}${mprCardHtml()}
    ${plnCardHtml()}
    ${fdqCardHtml()}
    ${suppCardHtml(d)}
    ${balanceCardHtml()}${atdCardHtml()}
    ${nrcCardHtml()}
    ${measureCardHtml()}${ibdCardHtml()}
    ${bpCardHtml()}
    ${nacCardHtml(d)}
    ${swCardHtml()}
    ${cafCardHtml()}
    ${alcCardHtml()}
    ${fexCardHtml()}
    ${fstCardHtml()}
    <div class="card ph-card"><div class="spread"><h2>몸 변화 사진 ${tip('같은 자리, 같은 조명에서 2~4주마다 찍으면 변화가 잘 보여요. 사진은 이 기기에만 저장되고 어디에도 올라가지 않아요.')}</h2><label class="btn sm primary">${ico('cam')}사진 넣기<input type="file" accept="image/*" id="phIn" hidden></label></div>
      <div id="phBody"><p class="small muted">불러오는 중이에요</p></div></div>
  </div></div>`;
  phLoad(v);
  $$('[data-fd]',v).forEach(b => b.onclick = () => { S.foodDay=addDays(S.foodDay, +b.dataset.fd); if(S.foodDay>today()) S.foodDay=today(); renderFood(); });
  $$('[data-addf]',v).forEach(b => b.onclick = () => addFoodSheet(b.dataset.addf));
  $$('[data-delf]',v).forEach(b => b.onclick = () => { S.meals[d].splice(+b.dataset.delf, 1); saveMeals(); renderFood(); });
  $$('[data-quick]',v).forEach(b => b.onclick = () => { (S.meals[d]=S.meals[d]||[]).push({slot:'s', k:b.dataset.quick, q:1}); saveMeals(); renderFood(); toast('간식에 넣었어요'); });
  $$('[data-cup]',v).forEach(b => b.onclick = () => { const n=+b.dataset.cup; S.water[d] = (S.water[d]===n ? n-1 : n); LS.set('water', S.water); renderFood(); });
  bindWgoal(v); bindSupp(v, d);
  $('#wSave',v).onclick = () => { const w=parseFloat($('#wIn',v).value); if(!(w>20&&w<300)) return toast('몸무게를 kg으로 적어 주세요'); S.weights=S.weights.filter(x => x.date!==d).concat({date:d, kg:w}).sort((a,b) => a.date<b.date?-1:1); LS.set('weights', S.weights); if(d===today()){ settings.weight=w; saveSettings(); } toast('적었어요'); renderFood(); };
  $('#bodyBtn',v).onclick = openBody;
  $('#msAdd',v) && ($('#msAdd',v).onclick = measureSheet);
}
/* ---------- 땀 계산기: 운동 전후 몸무게+마신 물+시간으로 시간당 땀 양(L/h)과 빠진 비율, 운동 중 15~20분마다 마실 양·끝나고 채울 양. gym.sweat [{id,d,k,pre,post,drink,min}] 40개 ---------- */
const SW_K=[['gym','헬스'],['run','달리기'],['sport','종목'],['etc','기타']];
function swRate(x){ const loss=x.pre-x.post; return Math.max(0,(loss+(x.drink||0)/1000)/(x.min/60)); }
function swTodayMin(){ const t=today(); return S.logs.filter(l => l.date===t).reduce((a,l) => a+(+l.dur||0),0); }
/* ---------- 나트륨 어림: 식단 음식 이름으로 하루 나트륨을 어림하고 김치·국물·소스 같은 곁들임을 더해 WHO 2,000mg과 견줌. gym.nac {날:{k:n}} 30일 ---------- */
const NAC_KW=[['짜장면',2400],['짬뽕',3000],['김치찌개',1900],['된장찌개',1600],['순두부',1700],['부대찌개',2500],['국밥',2200],['라면',1800],['칼국수',2300],['냉면',2600],['우동',2100],['떡볶이',1300],['편의점 도시락',1600],['도시락',1500],['제육',1300],['불고기',900],['비빔밥',1100],['김밥',1000],['햄버거',1600],['피자',1200],['치킨',1100],['샐러드',500],['훈제',700],['참치',400],['식빵',200],['프로틴바',200],['쉐이크',150],['우유',100],['그릭',50],['흰자',160],['달걀',70],['닭가슴살',60],['연어',60],['소고기',60],['목살',70],['두부',10],['맥주',20]];
const NAC_ADD=[['kim','🥬','김치 한 접시',300],['soup','🍲','국·찌개 국물 다 마심',800],['sauce','🥢','쌈장·소스 한 숟갈',350],['jang','🧂','장아찌·젓갈',600],['snack','🍿','과자 한 봉지',300],['ham','🥓','햄·소시지 한 줌',500],['noodle','🍜','라면 국물 남김',-900]];
const NAC_GOAL=2000;
/* ---------- 몸무게가 튄 까닭: 마지막으로 잰 몸무게를 그전 30일 지수 평균(α .25)과 견줘 ±0.5kg 넘게 튀면, 전날 기록(나트륨 nacDay·탄수·열량·술 alc·큰 운동·잠·물·땀·주기 cycInfo)에서 물 무게를 흔드는 까닭을 찾아 보여 줘요. 60일 동안 튄 날의 잦은 까닭도. 읽기만 함 ---------- */
function wjpBase(d){ const W=(S.weights||[]).filter(w => w.date<d && w.date>=addDays(d,-30)); if(W.length<3) return null; let e=+W[0].kg; W.slice(1).forEach(w => { e=e+.25*(+w.kg-e); }); return e; }
function wjpAvgC(d){ const a=[]; for(let i=2;i<=15;i++){ const x=addDays(d,-i); if(mealsOf(x).length>=2) a.push(foodTotals(x).c); } return a.length>=3?a.reduce((p,q) => p+q,0)/a.length:null; }
function wjpWhy(d){ const p=addDays(d,-1), F=[], tg=targets(), ml=mealsOf(p).length;
  if(ml){ const na=nacDay(p).tot; if(na>=NAC_GOAL*1.3) F.push(['salt','up','🧂','짠 음식',`전날 나트륨 약 ${num(Math.round(na/100)*100)}mg`,'소금 1g에 물 100g쯤을 몸이 붙잡아요. 1~3일이면 빠져요.']);
    else if(ml>=2&&na>0&&na<NAC_GOAL*.5) F.push(['salt','dn','🧂','싱거운 식사',`전날 나트륨 약 ${num(Math.round(na/100)*100)}mg`,'소금이 적으면 붙잡던 물이 빠져 가벼워져요.']);
    const ft=foodTotals(p), ac=wjpAvgC(d);
    if(ac!=null&&ft.c>=ac*1.3&&ft.c-ac>=40) F.push(['carb','up','🍚','탄수 많이',`전날 탄수 ${num(Math.round(ft.c))}g · 평소 ${num(Math.round(ac))}g`,'탄수 1g은 근육·간에 물 3g쯤과 함께 저장돼요. 지방이 는 게 아니에요.']);
    else if(ac!=null&&ml>=2&&ft.c<=ac*.6) F.push(['carb','dn','🍚','탄수 적게',`전날 탄수 ${num(Math.round(ft.c))}g · 평소 ${num(Math.round(ac))}g`,'저장된 탄수가 쓰이며 물도 함께 빠져요. 다시 먹으면 돌아와요.']);
    if(ft.kcal>=tg.kcal*1.25) F.push(['kcal','up','🍽','많이 먹은 날',`전날 ${num(Math.round(ft.kcal))}kcal · 목표 ${num(tg.kcal)}`,'아직 몸속을 지나는 음식 무게도 저울에 올라가요.']);
    else if(ml>=2&&ft.kcal<=tg.kcal*.6) F.push(['kcal','dn','🍽','적게 먹은 날',`전날 ${num(Math.round(ft.kcal))}kcal`,'속이 비어 가벼운 것이라 하루 이틀이면 돌아와요.']); }
  const A=alcSt(), ag=A.list.filter(x => x.d===p).reduce((a,x) => a+alcG(x),0); if(ag>=14) F.push(['alc','both','🍺','술',`전날 알코올 약 ${Math.round(ag)}g`,'처음엔 소변으로 물이 빠지고, 짠 안주와 함께면 다음 날 붙어요.']);
  const L=S.logs.filter(l => (l.date===p||l.date===addDays(d,-2))&&l.type!=='test'), legs=L.reduce((a,l) => a+(l.items||[]).reduce((b,it) => b+((lpGroupsOf(it.k).some(g => g==='legs'||g==='glute'))?(it.sets||[]).filter(x => x.done!==false).length:0),0),0),
    gap=L.length&&!S.logs.some(l => l.date<L[0].date&&l.date>=addDays(L[0].date,-6)&&l.type!=='test');
  if(legs>=8) F.push(['work','up','🦵','하체 운동 뒤',`이틀 안 하체 ${legs}세트`,'근육이 회복하며 물을 머금어요. 2~4일 가요. 운동이 잘 먹힌 신호예요.']);
  else if(gap&&L.length) F.push(['work','up','🏋️','오랜만의 운동',`엿새 넘게 쉬다 다시 함`,'쉬다 운동하면 근육에 물과 탄수가 다시 차요.']);
  const sl=(LS.get('sleep',{})[d]); if(sl&&sl<=5) F.push(['sleep','up','😴','짧은 잠',`어젯밤 ${sl}시간 이하`,'잠이 모자라면 스트레스 호르몬이 늘어 물을 붙잡기 쉬워요.']);
  const cu=S.water[p]; if(ml&&cu!=null&&cu<=3) F.push(['water','both','💧','물 적게',`전날 물 ${cu}잔`,'물이 모자라면 몸이 아끼느라 오히려 붙잡기도 해요.']);
  const sw=(LS.get('sweat',[])||[]).filter(x => x.d===p||x.d===d), sl2=sw.reduce((a,x) => a+Math.max(0,(+x.pre||0)-(+x.post||0)),0); if(sl2>=.6) F.push(['sweat','dn','💦','땀',`땀으로 ${Math.round(sl2*10)/10}kg 빠짐`,'물을 채우면 돌아와요. 지방이 빠진 게 아니에요.']);
  try{ const c=cycInfo(d); if(c&&!c.stale&&(c.k==='pms'||c.k==='men')) F.push(['cyc','up','🌙',c.k==='men'?'월경 중':'월경 전',`주기 ${c.day}일째`,'이때는 물이 1~2kg 늘 수 있어요. 끝나면 빠져요.']); }catch(e){}
  return {F, food:ml>0}; }
function wjpData(){ const W=S.weights||[]; if(W.length<4) return null; const last=W[W.length-1]; if(last.date<addDays(today(),-7)) return null; const b=wjpBase(last.date); if(b==null) return null;
  const diff=+last.kg-b, dir=diff>=.5?'up':diff<=-.5?'dn':'eq', R=wjpWhy(last.date), F=R.F.filter(f => f[1]===dir||f[1]==='both');
  const H={up:0,dn:0,c:{}}; W.filter(w => w.date>=addDays(today(),-60)).forEach(w => { const bb=wjpBase(w.date); if(bb==null) return; const df=+w.kg-bb; if(Math.abs(df)<.7) return; const dd=df>0?'up':'dn'; H[dd]++; const seen={}; wjpWhy(w.date).F.forEach(f => { if((f[1]===dd||f[1]==='both')&&!seen[f[0]]){ seen[f[0]]=1; const k=dd+':'+f[0]; H.c[k]=H.c[k]||[0,f[3]]; H.c[k][0]++; } }); });
  let pat=null; ['up','dn'].forEach(dd => { if(H[dd]<3) return; Object.entries(H.c).filter(([k]) => k.indexOf(dd+':')===0).forEach(([k,v]) => { if(v[0]/H[dd]>=.5&&(!pat||v[0]/H[dd]>pat.r)) pat={dd,n:H[dd],m:v[0],name:v[1],r:v[0]/H[dd]}; }); });
  return {last, b, diff, dir, F, food:R.food, pat}; }
function wjpCardHtml(){ const X=wjpData(); if(!X) return ''; const r1=v => (Math.round(v*10)/10).toFixed(1), sg=X.diff>0?'+':'';
  const head=`<h2>⚖️ 몸무게가 튄 까닭 ${tip('하루 몸무게는 물·음식·소금 때문에 1~2kg씩 오르내려요. 마지막으로 잰 값을 그전 몸무게의 추세(최근 기록일수록 무겁게 친 평균)와 견줘서 0.5kg 넘게 다르면, 전날 기록에서 물 무게를 흔드는 까닭을 찾아 보여 줘요. 식단·술·잠·물·땀·운동·주기 기록을 읽기만 해요. 지방 1kg은 약 7,700kcal라 하루 만에 지방으로 1kg이 늘거나 빠지기는 어려워요. 의료 진단이 아니에요.')}</h2>`;
  const top=`<div class="wjp-top ${X.dir}"><b>${r1(+X.last.kg)}kg</b><span>${X.dir==='eq'?`추세 ${r1(X.b)}kg과 비슷해요`:`추세 ${r1(X.b)}kg보다 <em>${sg}${r1(X.diff)}kg</em>`}</span><small>${fmtDay(X.last.date)}</small></div>`;
  let body;
  if(X.dir==='eq') body=`<p class="small muted" style="margin:8px 0 0">흔들림 없이 추세대로예요. 같은 시각(아침, 화장실 다녀온 뒤)에 재면 이렇게 고르게 나와요.</p>`;
  else body=(X.F.length?`<div class="wjp-l">${X.F.map(f => `<div class="wjp-r"><i>${f[2]}</i><div><b>${esc(f[3])}</b><small>${esc(f[4])}</small><p>${esc(f[5])}</p></div></div>`).join('')}</div>`:`<p class="small muted" style="margin:8px 0 0">기록에서 뚜렷한 까닭을 못 찾았어요.${X.food?'':' 전날 식단을 적으면 소금·탄수 쪽도 살펴 줘요.'} 재는 시각이나 옷, 화장실 다녀온 때가 달랐는지 떠올려 봐요.</p>`)
    +`<p class="small wjp-tip">${X.dir==='up'?'지방은 하루에 이만큼 늘 수 없어요. 대개 사흘 안에 추세로 돌아와요. 굶어서 맞추지 말고 평소대로 먹고 물을 마셔요.':'반가운 숫자지만 물이 빠진 몫이 커요. 며칠 뒤 다시 오를 수 있으니 추세선을 봐요.'}</p>`;
  const pat=X.pat?`<p class="small wjp-pat">📌 최근 60일 동안 ${X.pat.dd==='up'?'늘어난':'줄어든'} ${X.pat.n}번 중 ${X.pat.m}번이 "${esc(X.pat.name)}" 다음 날이었어요.</p>`:'';
  return `<div class="card wjp-card">${head}${top}${body}${pat}</div>`; }
window.__wjp={wjpBase,wjpWhy,wjpData,wjpCardHtml};
function nacOf(name){ const n=String(name||''); const k=NAC_KW.find(x => n.indexOf(x[0])>=0); return k?k[1]:null; }
function nacDay(d){ const items=[]; let unk=0; (S.meals[d]||[]).forEach(m => { const f=foodOf(m); if(!f) return; const v=nacOf(f.n); if(v==null){ unk++; return; } const mg=Math.round(v*(+m.q||1)); if(mg>0) items.push([f.n,mg]); });
  const A=(LS.get('nac',{})[d])||{}; NAC_ADD.forEach(a => { const c=A[a[0]]||0; if(c) items.push([`${a[2]}${c>1?` ×${c}`:''}`, a[3]*c]); });
  const tot=Math.max(0, items.reduce((a,x) => a+x[1],0)); return {tot, items:items.filter(x => x[1]>0).sort((a,b) => b[1]-a[1]), unk, add:A, n:(S.meals[d]||[]).length}; }
function nacCardHtml(d){ d=d||today(); const R=nacDay(d), pct=Math.min(150, R.tot/NAC_GOAL*100), col=R.tot>NAC_GOAL*1.5?'hi':R.tot>NAC_GOAL?'mid':'ok';
  const days=Array.from({length:7},(_,i) => { const x=addDays(d,i-6), r=nacDay(x); return {x, v:r.tot, n:r.n+Object.keys(r.add).length}; }), mx=Math.max(NAC_GOAL*1.6,...days.map(z => z.v));
  const logged=days.filter(z => z.n), avg=logged.length?Math.round(logged.reduce((a,z) => a+z.v,0)/logged.length):0;
  const bars=days.map(z => `<div class="nac-b" title="${fmtDay(z.x)} ${num(z.v)}mg"><i class="${z.v>NAC_GOAL*1.5?'hi':z.v>NAC_GOAL?'mid':'ok'}" style="height:${z.n?Math.max(3,Math.round(z.v/mx*56)):0}px"></i><small>${'일월화수목금토'[parseYmd(z.x).getDay()]}</small></div>`).join('');
  const sw=(LS.get('sweat',[])||[]).filter(x => x.d===d), swLoss=sw.reduce((a,x) => a+Math.max(0,(+x.pre||0)-(+x.post||0)+(+x.drink||0)/1000),0);
  const tipT=R.tot>NAC_GOAL?(R.items[0]?`가장 많은 건 ${esc(R.items[0][0])}(${num(R.items[0][1])}mg)이에요. 국물을 절반 남기면 국·찌개 나트륨이 40%쯤 줄어요.`:''):R.tot?'좋아요. 이대로면 하루 권장량 안이에요.':'식단을 적으면 음식 이름으로 나트륨을 어림해요.';
  return `<div class="card nac-card"><div class="spread"><h2>🧂 나트륨 어림 ${tip('식단에 적은 음식 이름으로 하루 나트륨을 어림해요. 김치·국물·소스처럼 따로 적지 않는 곁들임은 아래 칩으로 더해요. 세계보건기구(WHO)는 하루 2,000mg(소금 5g) 아래를 권해요. 국·찌개·면 요리 국물에 나트륨이 가장 많이 들어 있어요. 값은 1인분 대략 값이라 식당·제품마다 많이 달라요. 땀을 많이 흘린 날은 조금 더 필요할 수 있어요. 혈압·신장 질환이 있으면 의사 안내를 따르세요. 진단이 아니에요.')}</h2><span class="small muted">${d===today()?'오늘':fmtDay(d)}</span></div>
    <div class="nac-top"><b class="${col}">${num(R.tot)}</b><span>mg / ${num(NAC_GOAL)}mg · 소금 약 ${(R.tot*2.54/1000).toFixed(1)}g</span><div class="nac-bar"><i class="${col}" style="width:${pct/1.5}%"></i><s style="left:${100/1.5}%"></s></div></div>
    <p class="small" style="margin:6px 0 8px">${tipT}${R.unk?` <span class="muted">(${R.unk}가지는 이름으로 알 수 없어 빼고 셌어요)</span>`:''}${swLoss>=1?` 오늘 땀으로 ${swLoss.toFixed(1)}kg 빠졌다면 나트륨도 조금 더 필요해요.`:''}</p>
    ${R.items.length?`<div class="nac-items">${R.items.slice(0,5).map(x => `<span>${esc(x[0])} <b>${num(x[1])}</b></span>`).join('')}</div>`:''}
    <div class="small muted" style="margin:8px 0 4px">곁들임 더하기 · 누를 때마다 하나씩, 길게 누르면 하나 빼기</div>
    <div class="chips nac-add">${NAC_ADD.map(a => { const c=R.add[a[0]]||0; return `<button class="chip${c?' on':''}" data-nac="${a[0]}">${a[1]} ${a[2]}${c?` <b>${c}</b>`:''}</button>`; }).join('')}${Object.keys(R.add).length?'<button class="chip ghost" data-nac="clr">↺ 곁들임 지우기</button>':''}</div>
    <div class="nac-hist">${bars}</div><p class="small muted" style="margin:2px 0 0">최근 7일${avg?` · 적은 날 평균 ${num(avg)}mg`:''} · 주황은 2,000mg 넘음, 빨강은 3,000mg 넘음</p></div>`; }
function nacRedraw(){ const el=document.querySelector('.nac-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=nacCardHtml(S.foodDay||today()); el.replaceWith(w.firstElementChild); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-nac]'); if(!b||!b.closest('.nac-card')) return; const d=S.foodDay||today(), P=LS.get('nac',{}), k=b.dataset.nac;
  if(k==='clr') delete P[d]; else { const A=P[d]=P[d]||{}; A[k]=Math.min(5,(A[k]||0)+1); }
  const ks=Object.keys(P).sort(); while(ks.length>30) delete P[ks.shift()]; LS.set('nac',P); nacRedraw(); });
document.addEventListener('contextmenu', ev => { const b=ev.target.closest('.nac-card [data-nac]'); if(!b||b.dataset.nac==='clr') return; ev.preventDefault(); const d=S.foodDay||today(), P=LS.get('nac',{}), A=P[d]||{}, k=b.dataset.nac; if(!A[k]) return; A[k]--; if(!A[k]) delete A[k]; if(!Object.keys(A).length) delete P[d]; LS.set('nac',P); nacRedraw(); });
window.__nac={day:nacDay, of:nacOf, html:nacCardHtml};
function swCardHtml(){ const L=LS.get('sweat',[]), last=L.slice(-5), avg=last.length?last.reduce((a,x) => a+swRate(x),0)/last.length:0, kg=bodyKg();
  const by=SW_K.map(([k,n]) => { const a=L.filter(x => x.k===k).slice(-5); return a.length?{n, r:a.reduce((s,x) => s+swRate(x),0)/a.length, c:a.length}:null; }).filter(Boolean);
  const per=Math.round(avg*1000/4/10)*10, tm=swTodayMin()||60;
  const rows=L.slice(-5).reverse().map(x => { const loss=x.pre-x.post, pct=loss/x.pre*100, r=swRate(x);
    return `<div class="sw-r"><span>${fmtDay(x.d)} · ${(SW_K.find(k => k[0]===x.k)||SW_K[3])[1]} ${x.min}분</span><b>${r.toFixed(2)} L/h</b><small class="${pct>=2?'bad':''}">${loss>0?`−${pct.toFixed(1)}%`:'±0'}${pct>=2?' 많이 빠짐':''}</small><button class="sw-x" data-swx="${x.id}" aria-label="지우기">✕</button></div>`; }).join('');
  return `<div class="card sw-card"><h2>땀 계산기 ${tip('운동 전후에 몸무게를 재고 마신 물과 운동 시간을 적으면 한 시간에 땀을 얼마나 흘리는지 알 수 있어요. 빠진 1kg은 물 약 1L예요. 몸무게의 2% 넘게 빠지면 힘과 집중이 떨어지기 쉬워요. 소변을 보면 그만큼 더 빠지니 운동 전에 미리 다녀오세요.')}</h2>
    ${L.length?`<div class="sw-sum"><div><b>${avg.toFixed(2)}</b><small>L/시간 (최근 ${last.length}번)</small></div><p>운동 중엔 <b>15분마다 약 ${per}ml</b>, 1시간이면 ${(avg).toFixed(1)}L쯤 빠져요.${avg>=1.5?' 땀이 많은 편이라 오래 할 땐 전해질 음료도 챙기세요.':''}</p></div>
      ${by.length>1?`<div class="sw-by">${by.map(b => `<span>${b.n} <b>${b.r.toFixed(2)}</b></span>`).join('')}</div>`:''}
      <div class="sw-list">${rows}</div>`:`<p class="small muted" style="margin:4px 0 8px">운동 전후 몸무게를 한 번 재 보면 나에게 맞는 물 마시는 양을 알려 줘요.</p>`}
    <details class="sw-f"${L.length?'':' open'}><summary>오늘 운동 적기</summary>
      <div class="sw-g"><label>운동<select id="swK">${SW_K.map(([k,n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>
      <label>시간(분)<input type="number" id="swMin" min="10" max="300" inputmode="numeric" value="${tm}"></label>
      <label>운동 전 kg<input type="number" id="swPre" step="0.1" inputmode="decimal" placeholder="${kg}"></label>
      <label>운동 후 kg<input type="number" id="swPost" step="0.1" inputmode="decimal" placeholder="${kg}"></label>
      <label>마신 물(ml)<input type="number" id="swDr" min="0" max="5000" step="50" inputmode="numeric" value="0"></label>
      <button class="btn primary" id="swSave">계산하기</button></div></details>
    <div id="swOut"></div></div>`; }
document.addEventListener('click', ev => { const t=ev.target;
  if(t.closest('#swSave')){ const g=id => parseFloat(($('#'+id)||{}).value), pre=g('swPre'), post=g('swPost'), dr=g('swDr')||0, min=g('swMin');
    if(!(pre>20&&pre<300&&post>20&&post<300)) return toast('운동 전후 몸무게를 kg으로 적어 주세요');
    if(Math.abs(pre-post)>5||post>pre+1) return toast('몸무게 차이가 너무 커요. 다시 확인해 주세요');
    if(!(min>=10&&min<=300)) return toast('운동 시간을 10~300분으로 적어 주세요');
    const x={id:'w'+Date.now().toString(36), d:today(), k:$('#swK').value, pre, post, drink:Math.max(0,Math.min(5000,dr)), min:Math.round(min)};
    const L=LS.get('sweat',[]).concat(x).slice(-40); LS.set('sweat', L);
    const loss=pre-post, pct=loss/pre*100, r=swRate(x), back=Math.max(0,loss*1.5);
    const card=document.querySelector('.sw-card'); if(card){ const w=document.createElement('div'); w.innerHTML=swCardHtml(); card.replaceWith(w.firstElementChild); }
    const o=$('#swOut'); if(o) o.innerHTML=`<div class="sw-res ${pct>=2?'bad':''}"><b>한 시간에 ${r.toFixed(2)}L</b> 흘렸어요. ${loss>0?`몸무게의 ${pct.toFixed(1)}%가 빠졌어요${pct>=2?' — 다음엔 중간에 더 자주 마셔요':''}.`:'잘 채우면서 했어요.'}${back>=.1?`<br>지금부터 몇 시간에 걸쳐 <b>${(back).toFixed(1)}L</b>쯤 나눠 마시면 채워져요.`:''}</div>`;
    return; }
  const x=t.closest('[data-swx]'); if(x){ if(!x.classList.contains('arm')){ x.classList.add('arm'); x.textContent='지우기'; return setTimeout(() => { if(x.isConnected){ x.classList.remove('arm'); x.textContent='✕'; } },2500); }
    LS.set('sweat', LS.get('sweat',[]).filter(y => y.id!==x.dataset.swx)); const card=document.querySelector('.sw-card'); if(card){ const w=document.createElement('div'); w.innerHTML=swCardHtml(); card.replaceWith(w.firstElementChild); } } });
window.__sw={rate:swRate, html:swCardHtml};
/* ---------- 카페인 타이머: 마신 음료를 눌러 적으면 반감기 5시간으로 지금 몸속 카페인·잘 시각에 남을 양, 오늘 마지막 커피 시각, 운동 날엔 운동 30~60분 전 추천, 하루 400mg 기준. gym.caf {list[{t,k,mg}] 14일, bed 시} ---------- */
const CAF_K=[['ame','☕','아메리카노',150],['latte','🥛','라떼',120],['shot','⚡','에스프레소 한 샷',75],['cold','🧊','콜드브루',200],['mix','🟫','커피믹스',50],['green','🍵','녹차',30],['black','🫖','홍차',45],['cola','🥤','콜라',35],['energy','🔋','에너지 음료',80],['pre','💪','운동 전 보충제',200]];
const CAF_HL=5*3600e3;
function cafSt(){ const C=LS.get('caf',{list:[],bed:23}); C.list=(C.list||[]).filter(x => x.t>Date.now()-14*864e5); if(C.bed==null) C.bed=23; return C; }
function cafAt(L, t){ return L.reduce((a,x) => x.t<=t?a+x.mg*Math.pow(.5,(t-x.t)/CAF_HL):a, 0); }
function cafBed(C){ const n=new Date(), d=new Date(n); d.setHours(0,0,0,0); if(n.getHours()<5) d.setDate(d.getDate()-1); d.setHours(C.bed,0,0,0); if(d.getTime()<Date.now()) d.setDate(d.getDate()+1); return d.getTime(); }
const cafHM=t => { const d=new Date(t); return `${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`; };
function cafCardHtml(){ const C=cafSt(), now=Date.now(), d0=new Date(); if(d0.getHours()<5) d0.setDate(d0.getDate()-1); d0.setHours(5,0,0,0);
  const todayL=C.list.filter(x => x.t>=d0.getTime()), tot=todayL.reduce((a,x) => a+x.mg,0), cur=Math.round(cafAt(C.list, now)), bed=cafBed(C), atBed=Math.round(cafAt(C.list, bed));
  const cut=bed-6*3600e3, wd=new Date().getDay(), wkT=settings.days.includes(wd)&&settings.time?(() => { const [h,m]=String(settings.time).split(':').map(Number), t=new Date(); t.setHours(h,m||0,0,0); return t.getTime(); })():null;
  let msg=''; if(tot>=400) msg='오늘 400mg을 넘었어요. 남은 하루는 물이나 디카페인으로 바꿔요.';
    else if(atBed>=50) msg=`잘 시각(${cafHM(bed)})에도 약 ${atBed}mg이 남아 잠들기 어려울 수 있어요. 오늘은 그만 마셔요.`;
    else if(wkT&&wkT>now) msg=wkT-3600e3<=cut?`운동이 ${cafHM(wkT)}이면 ${cafHM(wkT-3600e3)}~${cafHM(wkT-1800e3)} 사이에 마시면 운동할 때 가장 잘 들어요.`:`운동이 ${cafHM(wkT)}라 늦은 편이에요. 카페인 없이 하거나 반 잔만 마셔요.`;
    else msg=now<cut?`잠을 생각하면 오늘 커피는 ${cafHM(cut)}까지가 좋아요.`:'지금 마시면 잘 때까지 남아요. 디카페인이나 물을 권해요.';
  // 그래프: 오늘 6시 ~ 잘 시각+1시간
  const g0=Math.min(d0.getTime()+3600e3, now-3600e3), g1=Math.max(bed+3600e3, now+3600e3), W=300, H=70, N=60, pts=[]; let mx=100;
  for(let i=0;i<=N;i++){ const t=g0+(g1-g0)*i/N, v=cafAt(C.list,t); pts.push([t,v]); mx=Math.max(mx,v); }
  const X=t => ((t-g0)/(g1-g0)*W).toFixed(1), Y=v => (H-4-v/mx*(H-10)).toFixed(1);
  const svg=`<svg viewBox="0 0 ${W} ${H}" class="caf-g" aria-hidden="true"><line x1="0" x2="${W}" y1="${Y(50)}" y2="${Y(50)}" class="caf-50"/><polygon points="0,${H} ${pts.map(([t,v]) => `${X(t)},${Y(v)}`).join(' ')} ${W},${H}" class="caf-a"/><line x1="${X(now)}" x2="${X(now)}" y1="0" y2="${H}" class="caf-now"/><line x1="${X(bed)}" x2="${X(bed)}" y1="0" y2="${H}" class="caf-bed"/><text x="${Math.min(W-30,+X(bed)+3)}" y="11" class="caf-t">잘 시각</text><text x="${Math.min(W-24,+X(now)+3)}" y="${H-6}" class="caf-t">지금</text></svg>`;
  return `<div class="card caf-card"><div class="spread"><h2>카페인 타이머 ${tip('마신 음료를 누르면 몸속 카페인을 반감기 5시간으로 어림해요. 운동 30~60분 전에 마시면 힘이 나기 쉽지만, 잘 때 50mg 넘게 남으면 잠이 얕아질 수 있어요. 성인 하루 400mg이 흔한 기준이에요. 사람마다 차이가 커요.')}</h2><label class="small" style="white-space:nowrap">잘 시각 <select id="cafBed" aria-label="잘 시각">${[21,22,23,24,25].map(h => `<option value="${h}"${h===C.bed?' selected':''}>${h%24}시</option>`).join('')}</select></label></div>
    <div class="caf-nums"><div><b>${cur}</b><small>지금 mg</small></div><div><b class="${atBed>=50?'warn':''}">${atBed}</b><small>잘 때 남을 mg</small></div><div><b class="${tot>=400?'warn':''}">${tot}</b><small>오늘 / 400mg</small></div></div>
    ${C.list.length?svg:''}<p class="caf-tip">${msg}</p>
    <div class="caf-add">${CAF_K.map(([k,ic,n,mg]) => `<button data-caf="${k}" title="${n} 약 ${mg}mg">${ic} ${n}<small>${mg}</small></button>`).join('')}</div>
    <div class="small muted" style="margin-top:6px;display:flex;gap:6px;align-items:center"><span style="white-space:nowrap">마신 때</span><select id="cafAgo" aria-label="마신 때" style="width:auto;flex:none"><option value="0">지금</option><option value="30">30분 전</option><option value="60">1시간 전</option><option value="120">2시간 전</option><option value="180">3시간 전</option></select></div>
    ${todayL.length?`<div class="caf-list">${todayL.map(x => { const k=CAF_K.find(y => y[0]===x.k)||CAF_K[0]; return `<span>${k[1]} ${cafHM(x.t)} ${k[2]} <button data-cafx="${x.t}" aria-label="지우기">✕</button></span>`; }).join('')}</div>`:''}</div>`; }
function cafRedraw(){ const el=document.querySelector('.caf-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=cafCardHtml(); el.replaceWith(w.firstElementChild); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-caf]'); if(b){ const k=CAF_K.find(y => y[0]===b.dataset.caf); if(!k) return; const C=cafSt(), ago=+(($('#cafAgo')||{}).value||0);
    C.list.push({t:Date.now()-ago*60e3, k:k[0], mg:k[3]}); C.list.sort((a,b) => a.t-b.t); LS.set('caf', C); cafRedraw(); return toast(`${k[2]} ${k[3]}mg 적었어요`); }
  const x=ev.target.closest('[data-cafx]'); if(x){ const C=cafSt(); C.list=C.list.filter(y => y.t!==+x.dataset.cafx); LS.set('caf', C); cafRedraw(); } });
document.addEventListener('change', ev => { if(ev.target && ev.target.id==='cafBed'){ const C=cafSt(); C.bed=+ev.target.value; LS.set('caf', C); setTimeout(cafRedraw); } });
window.__caf={at:cafAt, st:cafSt, bed:cafBed, html:cafCardHtml};

/* ---------- 술과 운동: 마신 술을 눌러 적으면 알코올 g·열량, 이번 주 마신 날(목표 gym.alc.goal 일 이하)·8주 막대·안 마신 연속 날, 다음 날 운동 예정이면 안내, 마신 다음 날 운동(세트·시간) 비교. gym.alc {list[{id,d,t,k,n}] 400, goal}. 하루는 새벽 5시 경계 */
const ALC_K=[['soju','🍶','소주 1잔',50,16.5,56],['sojub','🍾','소주 1병',360,16.5,400],['beer','🍺','맥주 500cc',500,4.5,220],['wine','🍷','와인 1잔',150,13,125],['mak','🥣','막걸리 1사발',250,6,115],['hb','🥃','하이볼 1잔',350,7,180],['shot','🥃','양주 1샷',30,40,70]];
function alcSt(){ const a=LS.get('alc',null)||{}; a.list=a.list||[]; a.goal=a.goal==null?2:a.goal; return a; }
function alcDay(t){ const d=new Date(t||Date.now()); if(d.getHours()<5) d.setDate(d.getDate()-1); return ymd(d); }
function alcG(x){ const k=ALC_K.find(y => y[0]===x.k); return k?k[3]*k[4]/100*.789*(x.n||1):0; }
function alcKcal(x){ const k=ALC_K.find(y => y[0]===x.k); return k?k[5]*(x.n||1):0; }
function alcStats(A){ const t=alcDay(), byD={}; A.list.forEach(x => { const o=byD[x.d]=byD[x.d]||{g:0,kcal:0}; o.g+=alcG(x); o.kcal+=alcKcal(x); });
  const ws=weekStart(t), wk=[]; for(let i=7;i>=0;i--){ const a=addDays(ws,-7*i), b=addDays(a,6); let g=0,days=0,kcal=0; Object.entries(byD).forEach(([d,o]) => { if(d>=a&&d<=b){ g+=o.g; kcal+=o.kcal; days++; } }); wk.push({a,g,days,kcal}); }
  const ds=Object.keys(byD).sort(), last=ds.filter(d => d<=t).pop(); let free=null; if(A.list.length){ free=last?Math.round((parseYmd(t)-parseYmd(last))/864e5):null; }
  // 마신 다음 날 운동 vs 그 밖
  const lg=S.logs.filter(l => l.type!=='test'&&l.type!=='sport'&&l.date>=(ds[0]||t)), sets=l => (l.items||[]).reduce((a,it) => a+(it.sets||[]).filter(x => x.done!==false).length,0), aft=[], oth=[];
  lg.forEach(l => (byD[addDays(l.date,-1)]?aft:oth).push(l));
  const avg=(L,f) => L.length?L.reduce((a,l) => a+f(l),0)/L.length:0, cmp=aft.length>=3&&oth.length>=3?{n:aft.length,sa:avg(aft,sets),so:avg(oth,sets),da:avg(aft,l => +l.dur||0),do:avg(oth,l => +l.dur||0)}:null;
  return {t,byD,wk,free,cmp,today:byD[t]||{g:0,kcal:0}}; }
function alcCardHtml(){ const A=alcSt(), St=alcStats(A), t=St.t, cw=St.wk[St.wk.length-1], todayL=A.list.filter(x => x.d===t), tmw=parseYmd(addDays(t,1)).getDay(), wkTmw=(settings.days||[]).includes(tmw);
  let msg='';
  if(St.today.g>0&&wkTmw) msg=`내일이 운동하는 날이에요. 물을 술의 1.5배쯤 같이 마시고, 오늘은 일찍 자요. 내일은 평소 무게의 90%로 시작해 봐요.`;
  else if(St.today.g>=40) msg='오늘 알코올이 꽤 많아요(40g+). 내일 무거운 운동은 하루 미루고 걷기·스트레칭을 권해요.';
  else if(cw.days>A.goal) msg=`이번 주 마신 날이 목표(${A.goal}일)를 넘었어요. 남은 날은 쉬어 가요.`;
  else if(St.free!=null&&St.free>=7) msg=`${St.free}일째 안 마셨어요. 잠과 회복이 좋아지는 때예요 👏`;
  else msg='알코올은 근육 회복(단백질 합성)을 줄이고 잠을 얕게 해요. 운동한 날 밤에는 특히 줄여요.';
  const mx=Math.max(40,...St.wk.map(w => w.g)), bars=St.wk.map((w,i) => `<div title="${w.a} 주 · ${Math.round(w.g)}g · ${w.days}일"><i style="height:${Math.max(2,Math.round(w.g/mx*44))}px" class="${w.days>A.goal?'over':''}${i===7?' now':''}"></i><small>${i===7?'이번':parseYmd(w.a).getMonth()+1+'/'+parseYmd(w.a).getDate()}</small></div>`).join('');
  const C=St.cmp, cmpHtml=C?`<p class="small" style="margin:8px 0 0">🔎 마신 다음 날 운동 ${C.n}번: 평균 <b>${C.sa.toFixed(1)}세트·${Math.round(C.da)}분</b>, 그 밖의 날은 ${C.so.toFixed(1)}세트·${Math.round(C.do)}분${C.sa<C.so*.9?' — 다음 날 운동이 눈에 띄게 줄어요.':C.sa>=C.so*.97?' — 큰 차이는 없어요.':'.'}</p>`:'';
  return `<div class="card alc-card"><div class="spread"><h2>술과 운동 ${tip('마신 술을 눌러 적으면 알코올 양(g)과 열량을 어림해요. 이번 주 마신 날 수를 목표와 견주고, 마신 다음 날 운동이 어땠는지도 비교해 줘요. 술 열량은 식단 합계에 저절로 들어가지 않아요. 세계보건기구는 "건강에 안전한 음주량은 없다"고 봐요. 진단이나 치료 안내가 아니에요.')}</h2><label class="small" style="display:flex;gap:4px;align-items:center;white-space:nowrap">주 <select id="alcGoal" style="width:auto">${[0,1,2,3,4].map(n => `<option value="${n}"${A.goal===n?' selected':''}>${n}일</option>`).join('')}</select> 이하</label></div>
    <div class="caf-nums"><div><b>${Math.round(St.today.g)}</b><small>오늘 알코올 g</small></div><div><b class="${cw.days>A.goal?'warn':''}">${cw.days}<span style="font-size:13px">/${A.goal}일</span></b><small>이번 주 마신 날</small></div><div><b>${St.free==null?'–':St.free}</b><small>안 마신 날째</small></div></div>
    ${A.list.length?`<div class="alc-bars">${bars}</div><p class="small muted" style="margin:2px 0 0">주별 알코올 g · 주황은 목표보다 많이 마신 주 · 이번 주 ${Math.round(cw.kcal)}kcal</p>`:''}
    <p class="caf-tip">${msg}</p>
    <div class="caf-add">${ALC_K.map(([k,ic,n,ml,abv,kc]) => `<button data-alc="${k}" title="${n} 알코올 약 ${Math.round(ml*abv/100*.789)}g · ${kc}kcal">${ic} ${n}<small>${kc}kcal</small></button>`).join('')}</div>
    ${todayL.length?`<div class="caf-list">${todayL.map(x => { const k=ALC_K.find(y => y[0]===x.k)||ALC_K[0]; return `<span>${k[1]} ${k[2]}${x.n>1?' ×'+x.n:''} <button data-alcx="${x.id}" aria-label="지우기">✕</button></span>`; }).join('')}</div>`:''}
    ${cmpHtml}</div>`; }
function alcRedraw(){ const el=document.querySelector('.alc-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=alcCardHtml(); el.replaceWith(w.firstElementChild); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-alc]'); if(b&&b.closest('.alc-card')){ const k=ALC_K.find(y => y[0]===b.dataset.alc); if(!k) return; const A=alcSt(), d=alcDay(), same=A.list.find(x => x.d===d&&x.k===k[0]);
    if(same) same.n=(same.n||1)+1; else A.list.push({id:uid(), d, t:Date.now(), k:k[0], n:1}); A.list=A.list.slice(-400); LS.set('alc',A); alcRedraw(); return toast(`${k[2]} 적었어요`); }
  const x=ev.target.closest('[data-alcx]'); if(x){ const A=alcSt(), it=A.list.find(y => y.id===x.dataset.alcx); if(!it) return; if((it.n||1)>1) it.n--; else A.list=A.list.filter(y => y!==it); LS.set('alc',A); alcRedraw(); } });
document.addEventListener('change', ev => { if(ev.target&&ev.target.id==='alcGoal'){ const A=alcSt(); A.goal=+ev.target.value; LS.set('alc',A); setTimeout(alcRedraw); } });
window.__alc={st:alcSt, stats:alcStats, html:alcCardHtml, K:ALC_K};

/* ---------- 음식 ↔ 운동 환산: 고른 음식 열량을 내 몸무게로 활동별 몇 분인지(MET×3.5×kg/200 kcal/분), 오늘 운동 열량은 음식 몇 개인지. 음식은 그날 먹은 것+자주 묻는 것+찾기(#fexQ). gym.fex {k,n} */
const FEX_A=[['walk','🚶','걷기',3.5],['brisk','🚶‍♀️','빠르게 걷기',4.3],['bike','🚴','자전거',7],['lift','🏋️','근력 운동',5],['stairs','🪜','계단 오르기',8],['run','🏃','달리기(8km/h)',8.3],['swim','🏊','수영',7],['rope','🪢','줄넘기',11]];
const FEX_POP=['치킨 2조각','라면 1개','짜장면 1그릇','피자 2조각','햄버거 세트','떡볶이 1인분','카페라테','맥주 500ml','밥 한 공기(210g)','김밥 1줄'];
let FEX_Q='';
function fexSt(){ const g=LS.get('fex',null)||{}; return g; }
function fexFood(){ const g=fexSt(); return (g.k&&FOODK[g.k])||D.FOODS.find(f => f.n==='치킨 2조각')||D.FOODS[0]; }
function fexMin(kcal,met){ const kg=bw()||70; return kcal/(met*3.5*kg/200); }
function fexChips(){ const d=S.foodDay||today(), eaten=[...new Set(mealsOf(d).map(m => m.k).filter(k => k&&FOODK[k]))].slice(0,6).map(k => FOODK[k]), cur=fexFood().k, q=FEX_Q.trim().replace(/\s+/g,'').replace(/떼/g,'테');
  const pop=FEX_POP.map(n => D.FOODS.find(f => f.n===n)).filter(Boolean), found=q?D.FOODS.filter(f => f.n.replace(/\s+/g,'').replace(/떼/g,'테').includes(q)&&f.kcal>=30).slice(0,10):[];
  const chip=f => `<button class="chip${f.k===cur?' on':''}" data-fexk="${f.k}">${esc(f.n)} <small>${f.kcal}</small></button>`;
  const curF=FOODK[cur], extra=curF&&!eaten.includes(curF)?chip(curF):'';
  return q?(found.length?found.map(chip).join(''):'<span class="small muted">맞는 음식이 없어요</span>'):((eaten.length?`<span class="small muted fex-l">오늘 먹은 것</span>${eaten.map(chip).join('')}`:'')+(extra?`<span class="small muted fex-l">고른 음식</span>${extra}`:'')+`<span class="small muted fex-l">자주 궁금한 것</span>${pop.filter(f => f!==curF).map(chip).join('')}`); }
function fexBody(){ const f=fexFood(), L=FEX_A.map(a => [a, fexMin(f.kcal,a[3])]), mx=Math.max(...L.map(x => x[1]));
  return `<div class="fex-sel"><b>${esc(f.n)}</b><span>${f.kcal}kcal</span></div>
    <div class="fex-rows">${L.map(([a,m]) => `<div class="fex-r"><span>${a[1]} ${a[2]}</span><i style="width:${Math.max(4,m/mx*100).toFixed(1)}%"></i><b>${m>=90?(m/60).toFixed(1)+'시간':Math.round(m)+'분'}</b></div>`).join('')}</div>`; }
function fexCardHtml(){ const kg=bw()||70, burned=Math.round(S.logs.filter(l => l.date===(S.foodDay||today())).reduce((a,l) => a+(l.kcal||0),0)), eq=[['밥 한 공기(210g)','밥','공기'],['라면 1개','라면','개'],['바나나 1개','바나나','개']].map(([n,l,u]) => { const f=D.FOODS.find(y => y.n===n); return f&&{kcal:f.kcal,l,u}; }).filter(Boolean);
  return `<div class="card fex-card"><div class="spread"><h2>음식 ↔ 운동 환산 ${tip(`음식 하나의 열량을 태우려면 내 몸무게(${kg}kg)로 활동마다 대략 몇 분이 걸리는지 보여 줘요. 활동 강도(MET)로 어림한 값이라 실제와 차이가 있어요. 운동으로 태우는 것보다 덜 먹는 쪽이 훨씬 쉽다는 걸 감 잡는 용도예요.`)}</h2></div>
    <input type="search" id="fexQ" placeholder="음식 찾기 (예: 치킨, 라떼)" value="${esc(FEX_Q)}" aria-label="음식 찾기" style="width:100%">
    <div class="chips fex-chips" id="fexChips">${fexChips()}</div>
    <div id="fexBody">${fexBody()}</div>
    ${burned>0?`<p class="fex-rev">🔥 오늘 운동으로 약 <b>${num(burned)}kcal</b> = ${eq.map(f => `${f.l} <b>${(burned/f.kcal).toFixed(1)}${f.u}</b>`).join(' · ')}</p>`:''}</div>`; }
function fexRedraw(){ const el=document.querySelector('.fex-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=fexCardHtml(); el.replaceWith(w.firstElementChild); }
document.addEventListener('input', ev => { if(ev.target&&ev.target.id==='fexQ'){ FEX_Q=ev.target.value; const c=document.getElementById('fexChips'); if(c) c.innerHTML=fexChips(); } });
document.addEventListener('click', ev => { const b=ev.target.closest('[data-fexk]'); if(!b||!b.closest('.fex-card')) return; const g=fexSt(); g.k=b.dataset.fexk; g.n=(g.n||0)+1; LS.set('fex',g);
  $$('#fexChips [data-fexk]').forEach(x => x.classList.toggle('on', x===b)); const bd=document.getElementById('fexBody'); if(bd) bd.innerHTML=fexBody(); });
window.__fex={min:fexMin, food:fexFood, A:FEX_A, html:fexCardHtml};
/* ---------- 공복 시간(간헐적 단식) 타이머: 마지막 끼니 끝에 [공복 시작] → 경과 시간 고리·단계, [먹기 시작]으로 끝. FST_P 12/14/16/18시간, 최근 14일 점(끝난 날 기준 목표 채움)·7일 평균·연속, 운동 날엔 운동 뒤 단백질 끼니 안내. gym.fast {plan,on:{s}|null,hist[{s,e}] 60} ---------- */
const FST_P=[12,14,16,18], FST_ST=[[0,'소화하는 중'],[4,'혈당이 내려가는 중'],[8,'저장한 당을 쓰는 중'],[12,'지방을 더 쓰기 시작'],[16,'목표 시간 넘김']];
function fstSt(){ const F=LS.get('fast',{plan:16,on:null,hist:[]}); F.hist=(F.hist||[]).filter(x => x.e>x.s).slice(-60); if(!FST_P.includes(F.plan)) F.plan=16; return F; }
const fstHmn=ms => { const m=Math.max(0,Math.round(ms/6e4)); return m>=60?`${Math.floor(m/60)}시간${m%60?` ${m%60}분`:""}`:`${m}분`; };
const fstH=ms => Math.round(ms/36e5*10)/10, fstHM=t => { const d=new Date(t); return `${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`; };
function fstStats(F){ const H=F.hist, wk=H.filter(x => x.e>Date.now()-7*864e5), avg=wk.length?Math.round(wk.reduce((a,x) => a+(x.e-x.s),0)/wk.length/36e5*10)/10:0;
  const byDay={}; H.forEach(x => { const k=ymd(new Date(x.e)); byDay[k]=Math.max(byDay[k]||0, (x.e-x.s)/36e5); });
  const dots=[]; for(let i=13;i>=0;i--){ const k=ymd(new Date(Date.now()-i*864e5)); dots.push({k, h:byDay[k]||0}); }
  let streak=0; for(let i=0;i<400;i++){ const k=ymd(new Date(Date.now()-i*864e5)); if((byDay[k]||0)>=F.plan) streak++; else if(i>0) break; }
  return {avg, n:wk.length, ok:wk.filter(x => (x.e-x.s)/36e5>=F.plan).length, dots, streak, best:H.reduce((a,x) => Math.max(a,(x.e-x.s)/36e5),0)}; }
function fstCardHtml(){ const F=fstSt(), now=Date.now(), plan=F.plan, S7=fstStats(F), last=F.hist[F.hist.length-1];
  const head=`<div class="spread"><h2>공복 시간 ${tip('간헐적 단식을 할 때 마지막으로 먹은 시각부터 공복 시간을 재요. 16:8이면 16시간 공복·8시간 안에 먹기예요. 단계 설명은 대략적인 흐름이고 사람마다 달라요. 살 빼기에는 하루 전체 열량과 단백질이 더 중요해요. 임신·수유 중이거나 당뇨약을 먹거나 섭식 문제를 겪은 적이 있다면 하기 전에 의사와 상의해요.')}</h2><div class="fs-plan">${FST_P.map(h => `<button data-fsplan="${h}" class="${h===plan?'on':''}">${h}:${24-h}</button>`).join('')}</div></div>`;
  const ago=`<select id="fsAgo" aria-label="언제" style="width:auto;flex:none"><option value="0">지금</option><option value="30">30분 전</option><option value="60">1시간 전</option><option value="120">2시간 전</option></select>`;
  let body;
  if(F.on){ const h=(now-F.on.s)/36e5, p=Math.min(1,h/plan), st=FST_ST.filter(x => h>=x[0]).pop(), endAt=F.on.s+plan*36e5, wd=new Date().getDay();
    let wkTip=''; if(settings.days.includes(wd)&&settings.time){ const [a,b]=String(settings.time).split(':').map(Number), t=new Date(); t.setHours(a,b||0,0,0); if(t.getTime()>now&&t.getTime()<endAt) wkTip=`<p class="small fs-tip">오늘 ${fstHM(t.getTime())} 운동이 공복 중이에요. 힘이 모자라면 운동 뒤 1~2시간 안에 단백질 끼니로 공복을 끝내요.</p>`; }
    body=`<div class="fs-main"><div class="fs-ring${h>=plan?' done':''}" style="--p:${(p*100).toFixed(1)}"><b>${Math.floor(h)}<small>시간 ${String(Math.floor((h%1)*60)).padStart(2,'0')}분</small></b></div>
      <div class="fs-info"><b>${st[1]}</b><span class="small muted">${fstHM(F.on.s)} 시작 · 목표 ${plan}시간</span><span class="small">${h>=plan?'목표를 채웠어요! 편할 때 먹기 시작해요.':`${fstHM(endAt)}에 ${plan}시간이에요 (${fstHmn(endAt-now)} 남음)`}</span></div></div>${wkTip}
      <div class="row fs-act" style="gap:6px"><button class="btn primary" data-fsend="1">🍽 먹기 시작</button>${ago}<button class="btn sm ghost" data-fscancel="1">취소</button></div>`; }
  else { const eat=last?(now-last.e)/36e5:null, win=24-plan;
    body=`<p class="small" style="margin:6px 0">${last?`${fstHM(last.e)}부터 먹는 시간 ${fstH(now-last.e)}시간째${eat>win?` · 계획한 ${win}시간 창을 넘었어요`:` · 창 ${win}시간 중 ${Math.max(0,fstH(win*36e5-(now-last.e)))}시간 남음`}`:'마지막 끼니를 다 먹었을 때 눌러 시작해요.'}</p>
      <div class="row fs-act" style="gap:6px"><button class="btn primary" data-fsgo="1">⏱ 공복 시작</button>${ago}</div>`; }
  const dots=S7.dots.map(d => `<i class="${d.h>=plan?'ok':d.h>0?'mid':''}" title="${d.k} ${d.h?Math.round(d.h*10)/10+'시간':'-'}"></i>`).join('');
  const stats=F.hist.length?`<div class="fs-dots">${dots}</div><div class="small muted">최근 14일 · 7일 평균 ${S7.avg}시간(${S7.n}번 중 ${S7.ok}번 목표)${S7.streak>1?` · ${S7.streak}일 연속`:''} · 가장 긴 공복 ${Math.round(S7.best*10)/10}시간${last?` · 지난번 ${fstH(last.e-last.s)}시간`:''}</div>`:'';
  return `<div class="card fs-card">${head}${body}${stats}</div>`; }
function fstRedraw(){ const el=document.querySelector('.fs-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=fstCardHtml(); el.replaceWith(w.firstElementChild); }
document.addEventListener('click', ev => { const t=ev.target; let b;
  if((b=t.closest('[data-fsplan]'))){ const F=fstSt(); F.plan=+b.dataset.fsplan; LS.set('fast',F); return fstRedraw(); }
  const ago=+(($('#fsAgo')||{}).value||0)*60e3;
  if(t.closest('[data-fsgo]')){ const F=fstSt(), s0=Date.now()-ago, last=F.hist[F.hist.length-1]; F.on={s:last&&s0<last.e?last.e:s0}; LS.set('fast',F); toast(`공복을 시작했어요 · 목표 ${F.plan}시간`); return fstRedraw(); }
  if(t.closest('[data-fsend]')){ const F=fstSt(); if(!F.on) return; const e=Math.max(F.on.s+60e3, Date.now()-ago), h=(e-F.on.s)/36e5; F.hist.push({s:F.on.s, e}); F.hist=F.hist.slice(-60); F.on=null; LS.set('fast',F);
    toast(h>=F.plan?`${fstH(e-(F.hist[F.hist.length-1].s))}시간 공복 · 목표 달성!`:`${fstH(e-F.hist[F.hist.length-1].s)}시간 공복으로 끝냈어요`); return fstRedraw(); }
  if(t.closest('[data-fscancel]')){ const F=fstSt(); F.on=null; LS.set('fast',F); toast('이번 공복을 취소했어요'); return fstRedraw(); } });
window.__fst={st:fstSt, stats:fstStats, html:fstCardHtml};
/* ---------- 몸 치수: 허리·엉덩이·가슴·팔·허벅지 둘레(cm). gym.measure [{date, waist, hip, chest, arm, thigh}] ---------- */
const MS_K=[['waist','허리'],['hip','엉덩이'],['neck','목'],['chest','가슴'],['arm','팔'],['thigh','허벅지']];
S.measure=LS.get('measure', []);
function msSpark(vals){ const v=vals.filter(x => x!=null); if(v.length<2) return ''; const W=80, H=22, mn=Math.min(...v), mx=Math.max(...v), sp=(mx-mn)||1;
  return `<svg class="ms-sp" viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline points="${v.map((x,i) => `${(i*(W-4)/(v.length-1)+2).toFixed(1)},${(H-2-(x-mn)/sp*(H-4)).toFixed(1)}`).join(' ')}"/></svg>`; }
/* ---------- 혈압·혈당 기록: 집에서 잰 값을 남기고 구간·흐름·운동 시작 전후 평균을 봐요(진단 아님) ---------- */
const BP_CAT=[['정상','ok',(s,d) => s<120&&d<80],['주의','mid',(s,d) => s<130&&d<80],['고혈압 전단계','warn',(s,d) => s<140&&d<90],['고혈압 1기','bad',(s,d) => s<160&&d<100],['고혈압 2기','bad',() => true]];
const GL_CAT=[['정상','ok',v => v<100],['공복혈당장애','warn',v => v<126],['당뇨 의심','bad',() => true]];
let BP_MODE='bp', BP_FORM=false;
function bpL(){ const a=LS.get('bp',[]); return Array.isArray(a)?a.filter(x => x&&x.d&&(x.s>0||x.g>0)).sort((a,b) => (a.d+(a.tm||''))<(b.d+(b.tm||''))?-1:1):[]; }
function bpCat(sv,dv){ return BP_CAT.find(c => c[2](sv,dv)); }
function glCat(v){ return GL_CAT.find(c => c[2](v)); }
function bpAvg(A,k){ const v=A.map(x => +x[k]).filter(n => n>0); return v.length?Math.round(v.reduce((a,b) => a+b,0)/v.length):null; }
function bpStats(){ const L=bpL(), t=today(), r14=L.filter(x => x.d>addDays(t,-14)), p14=L.filter(x => x.d<=addDays(t,-14)&&x.d>addDays(t,-28));
  const B=L.filter(x => x.s>0), G=L.filter(x => x.g>0), first=B.slice(0,5), lastB=B.slice(-5);
  return {L,B,G,r:{s:bpAvg(r14,'s'),d:bpAvg(r14,'di'),hr:bpAvg(r14,'hr'),g:bpAvg(r14,'g'),n:r14.length},p:{s:bpAvg(p14,'s'),d:bpAvg(p14,'di'),g:bpAvg(p14,'g')},
    since:B.length>=10?{s0:bpAvg(first,'s'),d0:bpAvg(first,'di'),s1:bpAvg(lastB,'s'),d1:bpAvg(lastB,'di'),from:first[0].d}:null}; }
function bpChart(A,k1,k2,lo,hi,lines){ if(A.length<2) return ''; const W=300,H=90,n=A.length,X=i => (6+i*(W-12)/(n-1)).toFixed(1),Y=v => (H-4-(Math.max(lo,Math.min(hi,v))-lo)/(hi-lo)*(H-8)).toFixed(1);
  const pl=k => `<polyline class="${k}" points="${A.map((x,i) => X(i)+','+Y(+x[k])).join(' ')}"/>`;
  return `<svg class="bp-ch" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${lines.map(v => `<line x1="0" x2="${W}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${W-2}" y="${+Y(v)-2}">${v}</text>`).join('')}${pl(k1)}${k2?pl(k2):''}</svg>`; }
function bpCardHtml(){ const st=bpStats(), L=st.L, t=today();
  const head=`<div class="spread"><h2>혈압·혈당 기록 ${tip('집에서 잰 혈압(아침·저녁 같은 때, 5분 쉬고 앉아서)과 공복 혈당을 남기면 구간과 흐름을 보여 줘요. 운동을 꾸준히 하면 혈압·혈당이 조금씩 내려가는 경우가 많아요. 구간은 대한고혈압학회·당뇨병학회 기준을 따랐고, 진단은 병원에서 받아요. 쉬는 혈압이 180/110을 넘거나 가슴 통증·어지럼이 있으면 운동하지 말고 병원에 가요.')}</h2>${BP_FORM?'':'<button class="btn sm" data-bp="new">+ 재기</button>'}</div>`;
  const seg=`<div class="seg bp-seg"><button class="${BP_MODE==='bp'?'on':''}" data-bpm="bp">혈압</button><button class="${BP_MODE==='gl'?'on':''}" data-bpm="gl">공복 혈당</button></div>`;
  const now=new Date(), tm=`${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const form=BP_FORM?`<div class="bp-f">${BP_MODE==='bp'?`<label class="small">수축기 <input type="number" id="bpS" min="60" max="260" inputmode="numeric" placeholder="120"></label><label class="small">이완기 <input type="number" id="bpD" min="30" max="160" inputmode="numeric" placeholder="80"></label><label class="small">맥박 <input type="number" id="bpH" min="30" max="220" inputmode="numeric" placeholder="선택"></label>`
      :`<label class="small">공복 혈당 <input type="number" id="bpG" min="40" max="500" inputmode="numeric" placeholder="95"> mg/dL</label>`}
    <label class="small">날짜 <input type="date" id="bpDt" value="${t}" max="${t}"></label><label class="small">시각 <input type="time" id="bpTm" value="${tm}"></label>
    <div class="row" style="gap:6px;justify-content:flex-end;width:100%"><button class="btn sm" data-bp="cancel">닫기</button><button class="btn sm primary" data-bp="save">남기기</button></div></div>`:'';
  let body='';
  if(BP_MODE==='bp'){ const B=st.B.slice(-30), last=B[B.length-1];
    if(!last) body='<p class="small muted" style="margin:6px 0 0">집에서 잰 혈압을 남겨 보세요. 아침에 일어나 1시간 안, 화장실 다녀와서 재는 게 좋아요.</p>';
    else { const c=bpCat(last.s,last.di), cc=st.r.s?bpCat(st.r.s,st.r.d):c;
      body=`<div class="bp-top"><div class="bp-big ${c[1]}"><b>${last.s}/${last.di}</b><small>${fmtDay(last.d)}${last.tm?' '+last.tm:''} · ${c[0]}${last.hr?` · 맥박 ${last.hr}`:''}</small></div>
        ${st.r.n>=2?`<div class="bp-big ${cc[1]}"><b>${st.r.s}/${st.r.d}</b><small>최근 2주 평균 · ${cc[0]}${st.p.s?` · 그 전 2주 ${st.p.s}/${st.p.d}`:''}</small></div>`:''}</div>
        ${bpChart(B,'s','di',50,180,[120,80])}
        ${st.since?`<p class="small" style="margin:6px 0 0">처음 다섯 번(${fmtDay(st.since.from)}~) ${st.since.s0}/${st.since.d0} → 최근 다섯 번 ${st.since.s1}/${st.since.d1}${st.since.s1<st.since.s0-2?' · 내려가고 있어요 👍':''}</p>`:''}
        ${last.s>=180||last.di>=110?'<p class="bp-warn small">⚠️ 마지막 값이 아주 높아요. 오늘은 운동하지 말고 다시 재 보고, 그래도 높으면 병원에 가요.</p>':''}`; } }
  else { const G=st.G.slice(-30), last=G[G.length-1];
    if(!last) body='<p class="small muted" style="margin:6px 0 0">8시간 넘게 굶은 아침에 잰 혈당을 남겨 보세요.</p>';
    else { const c=glCat(last.g);
      body=`<div class="bp-top"><div class="bp-big ${c[1]}"><b>${last.g}<i> mg/dL</i></b><small>${fmtDay(last.d)} · ${c[0]}</small></div>${st.r.g?`<div class="bp-big ${glCat(st.r.g)[1]}"><b>${st.r.g}</b><small>최근 2주 평균${st.p.g?` · 그 전 ${st.p.g}`:''}</small></div>`:''}</div>${bpChart(G,'g','',60,180,[100,126])}`; } }
  const rec=L.slice(-4).reverse();
  return `<div class="card bp-card">${head}${seg}${form}${body}${rec.length?`<details class="bp-h"><summary class="small">최근 기록 ${L.length}개</summary>${rec.map(x => `<div class="bp-hr small"><span>${fmtDay(x.d)} ${x.tm||''}</span><span>${x.s?`${x.s}/${x.di}${x.hr?' · '+x.hr:''}`:''}${x.g?`혈당 ${x.g}`:''}</span><button class="btn sm ghost" data-bpx="${x.id}" aria-label="지우기">✕</button></div>`).join('')}</details>`:''}</div>`; }
function bpRedraw(){ const el=document.querySelector('.bp-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=bpCardHtml(); el.replaceWith(w.firstElementChild); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-bp],[data-bpm],[data-bpx]'); if(!b) return;
  if(b.dataset.bpm){ BP_MODE=b.dataset.bpm; return bpRedraw(); }
  if(b.dataset.bpx){ if(b.dataset.sure!=='1'){ b.dataset.sure='1'; b.textContent='지울까요?'; return; } LS.set('bp', bpL().filter(x => x.id!==b.dataset.bpx)); return bpRedraw(); }
  const a=b.dataset.bp; if(a==='new') BP_FORM=true; else if(a==='cancel') BP_FORM=false;
  else if(a==='save'){ const d=$('#bpDt').value||today(), tm=$('#bpTm').value||''; if(d>today()) return toast('앞으로의 날은 고를 수 없어요'); const x={id:uid(),d,tm,at:Date.now()};
    if(BP_MODE==='bp'){ const sv=+$('#bpS').value, dv=+$('#bpD').value, hv=+$('#bpH').value; if(!(sv>=60&&sv<=260&&dv>=30&&dv<=160&&sv>dv)) return toast('혈압을 다시 확인해 주세요 (예: 120 / 80)'); x.s=sv; x.di=dv; if(hv>=30&&hv<=220) x.hr=hv; }
    else { const g=+$('#bpG').value; if(!(g>=40&&g<=500)) return toast('혈당을 40~500 사이로 적어 주세요'); x.g=g; }
    const L=bpL(); L.push(x); LS.set('bp', L.slice(-300)); BP_FORM=false; toast(x.s?`${x.s}/${x.di} · ${bpCat(x.s,x.di)[0]}`:`혈당 ${x.g} · ${glCat(x.g)[0]}`); }
  bpRedraw(); });
window.__bp={list:bpL, cat:bpCat, gcat:glCat, stats:bpStats, html:bpCardHtml};
/* ---------- 체성분(인바디) 기록: 체중·골격근량·체지방량·체지방률·내장지방·기초대사 → 지난번·처음 대비, 근육/지방 두 줄 그래프, 변화 유형(리컴프 등), 몸무게·FFMI에 함께 넣기. gym.ibd [{id,d,w,smm,fat,pbf,vf,bmr,memo}] 60 ---------- */
const IBD_K=[['w','체중','kg',0],['smm','골격근량','kg',1],['fat','체지방량','kg',-1],['pbf','체지방률','%',-1],['vf','내장지방','레벨',-1],['bmr','기초대사','kcal',1]];
var IBD_OPEN=false;
function ibdList(){ return (LS.get('ibd',[])||[]).slice().sort((a,b) => a.d<b.d?-1:1); }
function ibdType(a,b){ if(!a||!b||a.smm==null||b.smm==null||b.fat==null||a.fat==null) return null; const dm=Math.round((b.smm-a.smm)*10)/10, df=Math.round((b.fat-a.fat)*10)/10;
  if(dm>=.3&&df<=-.3) return ['🏆','근육은 늘고 지방은 줄었어요(바디 리컴프). 가장 좋은 흐름이에요.','g'];
  if(dm>=.3&&df>.3) return ['💪','근육과 지방이 함께 늘었어요. 근육을 키우는 시기라면 괜찮아요. 지방이 근육보다 많이 늘면 열량을 조금 줄여요.', df>dm*1.5?'o':'g'];
  if(dm<-.3&&df<=-.3) return ['⚖️','근육과 지방이 함께 줄었어요. 단백질(체중×1.6g)과 근력 운동을 챙기면 근육을 지킬 수 있어요.','o'];
  if(dm<-.3&&df>.3) return ['⚠️','근육은 줄고 지방은 늘었어요. 근력 운동 횟수와 잠·단백질을 다시 살펴봐요.','r'];
  if(df<=-.3) return ['📉','근육은 지키면서 지방이 줄었어요. 잘하고 있어요.','g'];
  if(dm>=.3) return ['📈','지방은 그대로, 근육이 늘었어요.','g'];
  return ['➖','큰 변화는 없어요. 물·식사 시각에 따라 ±0.3kg은 흔한 차이예요.','n']; }
function ibdChart(L){ const P=L.filter(x => x.smm!=null||x.fat!=null).slice(-12); if(P.length<2) return '';
  const vs=P.flatMap(x => [x.smm,x.fat]).filter(v => v!=null), lo=Math.min(...vs)-1, hi=Math.max(...vs)+1, W=300, H=110, X=i => 14+i*(W-28)/(P.length-1), Y=v => 10+(hi-v)/(hi-lo)*(H-26);
  const line=(k,c) => { const pts=P.map((x,i) => x[k]!=null?`${X(i).toFixed(1)},${Y(x[k]).toFixed(1)}`:null).filter(Boolean); return pts.length>1?`<polyline points="${pts.join(' ')}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round"/>${P.map((x,i) => x[k]!=null?`<circle cx="${X(i).toFixed(1)}" cy="${Y(x[k]).toFixed(1)}" r="3" fill="${c}"><title>${x.d} ${x[k]}kg</title></circle>`:'').join('')}`:''; };
  return `<svg viewBox="0 0 ${W} ${H}" class="ibd-svg">${line('smm','#0A84FF')}${line('fat','#FF9F0A')}${P.map((x,i) => i===0||i===P.length-1?`<text x="${X(i).toFixed(1)}" y="${H-3}" text-anchor="${i?'end':'start'}" class="ibd-ax">${x.d.slice(2).replace(/-/g,'.')}</text>`:'').join('')}</svg>
    <div class="row small" style="gap:12px;margin-top:2px"><span><i class="ibd-dot" style="background:#0A84FF"></i>골격근량</span><span><i class="ibd-dot" style="background:#FF9F0A"></i>체지방량</span></div>`; }
function ibdForm(){ const L=ibdList(), last=L[L.length-1]||{};
  return `<div class="ibd-form"><div class="ibd-f"><label>날짜<input type="date" id="ibdD" value="${today()}" max="${today()}"></label>${IBD_K.map(([k,n,u]) => `<label>${n} <small>${u}</small><input type="number" id="ibd_${k}" step="${k==='vf'||k==='bmr'?1:.1}" inputmode="decimal" placeholder="${last[k]!=null?last[k]:''}"></label>`).join('')}</div>
    <label class="small" style="display:flex;gap:6px;align-items:center;margin-top:6px"><input type="checkbox" id="ibdSync" checked style="width:auto">몸무게 기록·근육량 지수(FFMI)에도 넣기</label>
    <div class="row" style="gap:6px;margin-top:8px"><button class="btn sm primary" data-ibd="save">저장</button><button class="btn sm ghost" data-ibd="cancel">닫기</button></div></div>`; }
function ibdCardHtml(){ const L=ibdList(), last=L[L.length-1], prev=L[L.length-2], first=L[0];
  const head=`<div class="spread"><h2>체성분(인바디) 기록 ${tip('헬스장·보건소의 체성분 측정기(인바디 등) 결과지를 옮겨 적어요. 골격근량과 체지방량이 어떻게 움직였는지 지난번·처음과 견주고, 근육·지방 변화로 흐름을 알려 줘요. 측정기는 몸의 물 양에 민감해서, 같은 시각(아침 공복·운동 전)·같은 기계로 4주마다 재면 비교가 정확해요. 진단이 아니라 참고용이에요.')}</h2>${L.length?`<button class="btn sm ghost" data-ibd="open">＋ 결과 적기</button>`:''}</div>`;
  if(!L.length) return `<div class="card ibd-card">${head}<p class="small muted" style="margin:4px 0 8px">체성분 결과지가 있으면 적어 보세요. 근육과 지방이 어떻게 바뀌는지 따로 볼 수 있어요.</p>${ibdForm()}</div>`;
  const dd=Math.round((parseYmd(today())-parseYmd(last.d))/864e5), T=prev?ibdType(prev,last):null, TF=L.length>2?ibdType(first,last):null;
  const cell=([k,n,u,good]) => { if(last[k]==null) return ''; const dv=prev&&prev[k]!=null?Math.round((last[k]-prev[k])*10)/10:null, cl=dv==null||!dv||!good?'':(dv*good>0?'up':'dn');
    return `<div><small>${n}</small><b>${k==='bmr'?num(last[k]):last[k]}<em>${u}</em></b>${dv!=null?`<i class="${cl}">${dv>0?'▲':dv<0?'▼':'–'} ${Math.abs(dv)}</i>`:''}</div>`; };
  return `<div class="card ibd-card">${head}${IBD_OPEN?ibdForm():''}
    <p class="small muted" style="margin:2px 0 8px">${last.d.slice(2).replace(/-/g,'.')} 측정${prev?` · 지난번(${prev.d.slice(5).replace('-','.')})과 비교`:''} · ${dd>=28?'<b style="color:#FF9F0A">다시 잴 때예요</b>':`다음 측정까지 ${28-dd}일`}</p>
    <div class="ibd-g">${IBD_K.map(cell).join('')}</div>
    ${T?`<p class="small ibd-t ${T[2]}">${T[0]} ${T[1]}</p>`:''}
    ${TF?`<p class="small muted" style="margin:4px 0 0">처음(${first.d.slice(2).replace(/-/g,'.')}) 대비 골격근 ${first.smm!=null&&last.smm!=null?`${last.smm-first.smm>=0?'+':''}${(last.smm-first.smm).toFixed(1)}kg`:'-'} · 체지방 ${first.fat!=null&&last.fat!=null?`${last.fat-first.fat>=0?'+':''}${(last.fat-first.fat).toFixed(1)}kg`:'-'}</p>`:''}
    ${ibdChart(L)}
    <details class="small" style="margin-top:8px"><summary>지난 측정 ${L.length}번</summary>${L.slice().reverse().map(x => `<div class="ibd-h"><span>${x.d.slice(2).replace(/-/g,'.')}</span><span>${x.w!=null?x.w+'kg':''}${x.smm!=null?` · 근 ${x.smm}`:''}${x.fat!=null?` · 지방 ${x.fat}`:''}${x.pbf!=null?` · ${x.pbf}%`:''}</span><button class="btn sm ghost" data-ibdx="${x.id}" aria-label="지우기">✕</button></div>`).join('')}</details></div>`; }
function ibdRedraw(){ const el=document.querySelector('.ibd-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=ibdCardHtml(); el.replaceWith(w.firstElementChild); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-ibd]'); if(b){ const a=b.dataset.ibd;
    if(a==='open'){ IBD_OPEN=true; return ibdRedraw(); } if(a==='cancel'){ IBD_OPEN=false; return ibdRedraw(); }
    if(a==='save'){ const d=$('#ibdD').value, o={id:uid(), d}; if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||d>today()) return toast('날짜를 다시 봐 주세요');
      for(const [k,n] of IBD_K){ const v=parseFloat($('#ibd_'+k).value); if(isFinite(v)) o[k]=k==='vf'||k==='bmr'?Math.round(v):Math.round(v*10)/10; }
      if(o.pbf==null&&o.fat!=null&&o.w) o.pbf=Math.round(o.fat/o.w*1000)/10; if(o.fat==null&&o.pbf!=null&&o.w) o.fat=Math.round(o.w*o.pbf/10)/10;
      if(o.smm==null&&o.fat==null&&o.w==null) return toast('골격근량이나 체지방량을 적어 주세요');
      if((o.w!=null&&(o.w<20||o.w>300))||(o.smm!=null&&(o.smm<5||o.smm>80))||(o.pbf!=null&&(o.pbf<2||o.pbf>70))) return toast('숫자를 다시 봐 주세요');
      const L=(LS.get('ibd',[])||[]).filter(x => x.d!==d); L.push(o); L.sort((a,b2) => a.d<b2.d?-1:1); LS.set('ibd', L.slice(-60));
      if($('#ibdSync')&&$('#ibdSync').checked){ if(o.w){ S.weights=S.weights.filter(x => x.date!==d).concat({date:d, kg:o.w}).sort((a,b2) => a.date<b2.date?-1:1); LS.set('weights', S.weights); }
        if(o.pbf!=null){ const F=LS.get('ffmi',{}), man=(F.man||[]).filter(x => x.d!==d); man.push({d, bf:o.pbf}); man.sort((a,b2) => a.d<b2.d?-1:1); F.man=man.slice(-30); LS.set('ffmi', F); } }
      IBD_OPEN=false; const L2=ibdList(), i=L2.findIndex(x => x.id===o.id), T=i>0?ibdType(L2[i-1],L2[i]):null; ibdRedraw(); return toast(T?`${T[0]} 저장했어요`:'체성분을 저장했어요'); } }
  const x=ev.target.closest('[data-ibdx]'); if(x){ if(x.dataset.sure!=='1'){ x.dataset.sure='1'; x.textContent='지울까요?'; return; } LS.set('ibd', (LS.get('ibd',[])||[]).filter(y => y.id!==x.dataset.ibdx)); ibdRedraw(); } });
window.__ibd={list:ibdList, type:ibdType, html:ibdCardHtml};
function measureCardHtml(){ const L=S.measure, last=L[L.length-1], first=L[0], ht=+settings.height||0;
  const lv=k => { for(let i=L.length-1;i>=0;i--) if(L[i][k]!=null) return L[i][k]; return null; }, wa=lv('waist'), hp=lv('hip'), whr=wa&&hp?wa/hp:null, whtr=wa&&ht?wa/ht:null;
  const rows=MS_K.map(([k,n]) => { const vs=L.map(x => x[k]).filter(x => x!=null), cur=vs[vs.length-1], d=vs.length>1?Math.round((cur-vs[0])*10)/10:null;
    return `<div class="ms-row"><span>${n}</span><b>${cur!=null?cur+'<em>cm</em>':'-'}</b>${msSpark(L.map(x => x[k]))}<small class="${d==null||!d?'':(['waist','hip'].includes(k)?d<0:d>0)?'dn':'up'}">${d==null?'':(d>0?'+':'')+d+'cm'}</small></div>`; }).join('');
  return `<div class="card ms-card"><div class="spread"><h2>몸 치수 ${tip('줄자로 같은 자리를 2~4주마다 재면 몸무게로는 안 보이는 변화가 보여요. 허리는 배꼽 높이, 엉덩이는 가장 넓은 곳, 팔·허벅지는 가장 굵은 곳을 재요. 이 기기에만 저장돼요.')}</h2><button class="btn sm primary" id="msAdd">${ico('plus')}재기</button></div>
    ${L.length?`<div class="ms-rows">${rows}</div>
      <p class="small muted" style="margin:8px 0 0">${fmtDay(last.date)} 기록${first!==last?` · 처음(${fmtDay(first.date)})과 비교`:''}${whtr?` · 허리/키 ${whtr.toFixed(2)} ${whtr<.5?'(건강 범위)':'(0.5 아래가 좋아요)'}`:''}${whr?` · 허리/엉덩이 ${whr.toFixed(2)}`:''}</p>`
      :'<p class="small muted" style="margin:6px 0 0">처음 한 번 재 두면 다음부터 얼마나 변했는지 보여 줘요.</p>'}${bfHtml()}</div>`; }
/* ---------- 체지방률 어림: 몸 치수(허리·목·여성은 엉덩이)와 키로 미 해군 둘레 공식. 그날 몸무게로 지방·제지방 kg ---------- */
const BF_CAT={m:[[6,'필수 지방'],[14,'운동선수'],[18,'탄탄함'],[25,'보통'],[99,'높음']], f:[[14,'필수 지방'],[21,'운동선수'],[25,'탄탄함'],[32,'보통'],[99,'높음']]};
function bfCalc(wa,nk,hp,ht,sex){ if(!wa||!nk||!ht) return null; let v;
  if(sex==='f'){ if(!hp||wa+hp-nk<=0) return null; v=495/(1.29579-.35004*Math.log10(wa+hp-nk)+.221*Math.log10(ht))-450; }
  else { if(wa-nk<=0) return null; v=495/(1.0324-.19077*Math.log10(wa-nk)+.15456*Math.log10(ht))-450; }
  return v>2&&v<60?Math.round(v*10)/10:null; }
function bfKgAt(d){ let w=null; S.weights.forEach(x => { if(x.date<=d) w=x.kg; }); if(w==null){ const f=S.weights.find(x => x.date>d); w=f&&f.date<=addDays(d,7)?f.kg:null; } return w; }
function bfSeries(){ const ht=+settings.height||0, sex=settings.sex==='f'?'f':'m', cur={}, out=[];
  S.measure.forEach(r => { ['waist','neck','hip'].forEach(k => { if(r[k]!=null) cur[k]=r[k]; }); if(r.waist==null&&r.neck==null&&r.hip==null) return;
    const v=bfCalc(cur.waist,cur.neck,cur.hip,ht,sex); if(v!=null){ const kg=bfKgAt(r.date); out.push({d:r.date, v, kg, fat:kg?Math.round(kg*v/10)/10:null, lean:kg?Math.round(kg*(100-v)/10)/10:null}); } });
  return out; }
/* ---------- 근육량 지수(FFMI): 제지방(kg)/키(m)² + 6.1×(1.8−키) 보정. 체지방률은 몸 치수 어림(bfSeries) 또는 인바디 등 직접 적은 값(gym.ffmi.man [{d,bf}] 30), 몸무게는 bfKgAt. FF_CAT 남/여 대략 구간 ---------- */
const FF_CAT={m:[[18,'평균 아래'],[20,'평균'],[22,'좋음'],[23.5,'아주 좋음'],[25,'뛰어남'],[99,'최상위']], f:[[15,'평균 아래'],[17,'평균'],[18.5,'좋음'],[20,'아주 좋음'],[21.5,'뛰어남'],[99,'최상위']]};
function ffSeries(){ const ht=(+settings.height||0)/100; if(!ht) return []; const man=(LS.get('ffmi',{}).man)||[], pts={};
  bfSeries().forEach(x => { if(x.kg) pts[x.d]={d:x.d, bf:x.v, kg:x.kg, src:'둘레'}; });
  man.forEach(x => { const kg=bfKgAt(x.d)||(+settings.weight||0); if(kg && x.bf>2 && x.bf<60) pts[x.d]={d:x.d, bf:+x.bf, kg, src:'직접'}; });
  return Object.values(pts).sort((a,b) => a.d<b.d?-1:1).map(x => { const lean=x.kg*(1-x.bf/100), f=lean/(ht*ht); return {...x, lean:Math.round(lean*10)/10, ff:Math.round(f*10)/10, adj:Math.round((f+6.1*(1.8-ht))*10)/10}; }); }
function ffCat(v){ const C=FF_CAT[settings.sex==='f'?'f':'m']; for(let i=0;i<C.length;i++) if(v<C[i][0]) return i; return C.length-1; }
/* ---------- 몸 변화 속도 기대치: 운동 경력(첫 근력 기록 또는 직접 고름 gym.mgr.lv)별 한 달 근육 증가 어림(몸무게의 1~1.5%/0.5~1%/0.25~0.5%, 여성 ×0.5), 감량 안전 속도 주 0.5~1%, 지금 몸무게 흐름 wTrend·제지방 흐름 ffSeries와 견줌 */
const MGR_LV={b:['처음 1년',[1,1.5]],i:['1~3년',[.5,1]],a:['3년 넘게',[.25,.5]]};
function mgrAuto(){ const L=S.logs.filter(l => (l.items||[]).some(it => (it.sets||[]).some(x => +x.kg>0))).map(l => l.date).sort(); if(!L.length) return {lv:'b',mo:0}; const mo=Math.max(0,(parseYmd(today())-parseYmd(L[0]))/864e5/30.4); return {lv:mo<12?'b':mo<36?'i':'a',mo}; }
function mgrCardHtml(){ const kg=bw(), f=settings.sex==='f', g=LS.get('mgr',null)||{}, A=mgrAuto(), lv=g.lv&&MGR_LV[g.lv]?g.lv:A.lv, R=MGR_LV[lv][1].map(r => kg*r/100*(f?.5:1)), loss=[kg*.005,kg*.01], T=wTrend(28), goal=settings.goal||'fit';
  const fm=x => x<1?x.toFixed(2):x.toFixed(1); let msg='', cls='';
  if(T){ const pw=T.perWeek, pm=pw*4.35;
    if(pw<-loss[1]*1.05){ msg=`몸무게가 주 ${fm(-pw)}kg씩 줄고 있어요. 안전 범위(주 ${fm(loss[0])}~${fm(loss[1])}kg)보다 빨라 근육도 함께 빠질 수 있어요. 단백질을 챙기고 조금 더 먹어요.`; cls='warn'; }
    else if(pw<-loss[0]*.6){ msg=`주 ${fm(-pw)}kg씩 줄고 있어요. 근육을 지키며 빼기 좋은 속도예요 👍`; }
    else if(pm>R[1]*1.6&&pm>.4){ msg=`한 달에 약 ${fm(pm)}kg씩 늘고 있어요. 근육만으로는 한 달 ${fm(R[0])}~${fm(R[1])}kg이 보통이라, 나머지는 지방일 가능성이 커요.${goal==='muscle'||goal==='strength'?' 하루 열량을 200kcal쯤 줄여 봐요.':''}`; cls='warn'; }
    else if(pm>.15){ msg=`한 달에 약 ${fm(pm)}kg씩 늘고 있어요. 근육이 느는 속도(${fm(R[0])}~${fm(R[1])}kg)와 잘 맞아요 👍`; }
    else msg=`몸무게가 거의 그대로예요(주 ${pw>=0?'+':''}${fm(pw)}kg).${goal==='muscle'?' 근육을 늘리려면 조금 더 먹어야 해요.':' 운동을 꾸준히 하면 몸무게가 같아도 몸 구성은 바뀔 수 있어요.'}`; }
  else msg='몸무게를 4주 동안 3번 넘게 적으면 지금 흐름과 견줘 드려요.';
  const FF=ffSeries(), f0=FF.length>=2?FF[0]:null, f1=FF.length>=2?FF[FF.length-1]:null, days=f0?(parseYmd(f1.d)-parseYmd(f0.d))/864e5:0, ffLine=f0&&days>=28?(() => { const m=(f1.lean-f0.lean)/(days/30.4); return `<p class="small" style="margin:6px 0 0">💪 제지방(근육 등)이 한 달에 <b>${m>=0?'+':''}${fm(m)}kg</b> 바뀌었어요(${f0.d.slice(5)}~${f1.d.slice(5)}, 둘레·체지방 기록 기준). 기대 범위 ${fm(R[0])}~${fm(R[1])}kg${m>=R[0]?' 안에 들거나 넘었어요 👏':'보다 느려요. 운동량·단백질·잠을 살펴봐요.'}</p>`; })():'';
  return `<div class="card mgr-card"><div class="spread"><h2>몸 변화 속도 기대치 ${tip('운동 경력에 따라 한 달에 늘 수 있는 근육량은 대략 정해져 있어요(처음 1년은 몸무게의 1~1.5%, 1~3년은 0.5~1%, 그 뒤는 0.25~0.5%, 여성은 대략 그 절반). 살을 뺄 때는 주에 몸무게의 0.5~1%가 근육을 지키기 좋은 속도예요. 연구로 알려진 어림값이라 사람마다 다르고, 진단이 아니에요.')}</h2><select id="mgrLv" aria-label="운동 경력" style="width:auto">${[['','자동'],...Object.entries(MGR_LV).map(([k,v]) => [k,v[0]])].map(([k,n]) => `<option value="${k}"${(g.lv||'')===k?' selected':''}>${n}${k===''?` (${MGR_LV[A.lv][0]})`:''}</option>`).join('')}</select></div>
    <div class="mgr-t"><div><b>${fm(R[0])}~${fm(R[1])}</b><small>한 달 근육 kg</small></div><div><b>${fm(R[0]*12*(lv==='b'?.8:1))}~${fm(R[1]*12*(lv==='b'?.8:1))}</b><small>1년 근육 kg</small></div><div><b>${fm(loss[0])}~${fm(loss[1])}</b><small>감량 주 kg</small></div></div>
    <p class="mgr-msg ${cls}">${msg}</p>${ffLine}
    <p class="small muted" style="margin:6px 0 0">몸무게 ${kg}kg · 운동 ${A.mo>=1?Math.floor(A.mo)+'개월째':'시작'} 기준. 1년 값은 근육이 늘수록 느려지는 걸 어림한 거예요.</p></div>`; }
function mgrRedraw(){ const el=document.querySelector('.mgr-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=mgrCardHtml(); el.replaceWith(w.firstElementChild); }
document.addEventListener('change', ev => { if(ev.target&&ev.target.id==='mgrLv'){ const g=LS.get('mgr',null)||{}; g.lv=ev.target.value||null; LS.set('mgr',g); setTimeout(mgrRedraw); } });
window.__mgr={auto:mgrAuto, html:mgrCardHtml};
function ffCardHtml(){ const ht=+settings.height||0, L=ffSeries(), sex=settings.sex==='f'?'f':'m', C=FF_CAT[sex];
  const form=`<div class="row ff-in" style="gap:6px;margin-top:8px"><span class="small muted">체지방률 직접</span><input type="number" id="ffBf" min="3" max="59" step="0.1" placeholder="예: 18.5" inputmode="decimal" style="width:90px"><span class="small">%</span><button class="btn sm" data-ffadd="1">적기</button></div>`;
  const head=`<h2>근육량 지수(FFMI) ${tip('키에 비해 근육(정확히는 지방을 뺀 몸무게)이 얼마나 많은지 보는 지수예요. 제지방 kg ÷ 키(m)²이고, 키가 다른 사람끼리 견주려고 보정값도 함께 보여요. 체지방률은 몸 치수(식단 탭) 어림이나 인바디 같은 기계 값을 직접 적은 것을 써요. 구간은 운동하는 성인을 위한 대략값이에요.')}</h2>`;
  if(!ht) return `<div class="card ff-card">${head}<p class="small muted" style="margin:0">키를 설정에 넣으면 계산해요.</p></div>`;
  if(!L.length) return `<div class="card ff-card">${head}<p class="small muted" style="margin:0">식단 탭 몸 치수에 허리·목${sex==='f'?'·엉덩이':''}를 재거나, 인바디 체지방률을 적으면 보여요.</p>${form}</div>`;
  const last=L[L.length-1], first=L[0], ci=ffCat(last.adj), lo=sex==='f'?12:15, hi=sex==='f'?24:27, pos=v => Math.max(0, Math.min(100, (v-lo)/(hi-lo)*100)).toFixed(1);
  let prev=lo; const segs=C.map(([u],i) => { const a=pos(prev), b=pos(Math.min(u,hi)); prev=u; return `<i class="bf-s f${i}" style="left:${a}%;width:${(b-a).toFixed(1)}%"></i>`; }).join('');
  const dl=L.length>1?Math.round((last.lean-first.lean)*10)/10:null, nx=C[ci+1]?C[ci][0]:null, need=nx?Math.max(.1, Math.round(((nx-last.adj)*(ht/100)**2)*10)/10):null;
  return `<div class="card ff-card">${head}
    <div class="bf-top"><b class="bf-v">${last.adj}</b><span class="bf-c ff-c f${ci}">${C[ci][1]}</span><span class="small muted">보정 전 ${last.ff} · 제지방 ${last.lean}kg · ${fmtDay(last.d)} ${last.src}</span></div>
    <div class="bf-bar">${segs}<b class="bf-m" style="left:${pos(last.adj)}%"></b></div>
    <div class="bf-lb"><span>${lo}</span><span>${sex==='f'?'여성':'남성'} · 운동 없이 오래 가기 어려운 선 ≈${sex==='f'?22:25}</span><span>${hi}</span></div>
    <p class="small" style="margin:8px 0 0">${L.length>1?`처음(${fmtDay(first.d)})보다 ${last.adj-first.adj>=0?'+':''}${Math.round((last.adj-first.adj)*10)/10} · 제지방 ${dl>=0?'+':''}${dl}kg. `:''}${need?`"${C[ci+1][1]}"까지 제지방 약 ${need}kg 더예요.`:'아주 높은 편이에요. 지금 근육을 지키는 데 집중해요.'}</p>
    ${L.length>=2?`<div class="ff-sp">${L.slice(-8).map(x => `<i style="height:${Math.round(4+Math.max(0, Math.min(1,(x.adj-lo)/(hi-lo)))*30)}px" title="${fmtDay(x.d)} ${x.adj}"></i>`).join('')}</div>`:''}${form}</div>`; }
function ffRedraw(){ const el=document.querySelector('.ff-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=ffCardHtml(); el.replaceWith(w.firstElementChild); }
document.addEventListener('click', ev => { if(!ev.target.closest('[data-ffadd]')) return; const v=+($('#ffBf')||{}).value; if(!(v>2&&v<60)) return toast('체지방률을 3~59% 사이로 적어 주세요');
  const F=LS.get('ffmi',{}), man=(F.man||[]).filter(x => x.d!==today()); man.push({d:today(), bf:Math.round(v*10)/10}); F.man=man.slice(-30); LS.set('ffmi', F); toast('체지방률을 적었어요'); ffRedraw(); });
document.addEventListener('keydown', ev => { if(ev.key==='Enter' && ev.target && ev.target.id==='ffBf'){ const b=document.querySelector('[data-ffadd]'); b && b.click(); } });
window.__ff={series:ffSeries, cat:ffCat, html:ffCardHtml};
function bfCat(v){ const C=BF_CAT[settings.sex==='f'?'f':'m']; for(let i=0;i<C.length;i++) if(v<C[i][0]) return i; return C.length-1; }
function bfHtml(){ const L=bfSeries(), sex=settings.sex==='f'?'f':'m', ht=+settings.height||0;
  const need=[]; if(!ht) need.push('키(설정)'); if(!S.measure.some(r => r.neck!=null)) need.push('목'); if(!S.measure.some(r => r.waist!=null)) need.push('허리'); if(sex==='f'&&!S.measure.some(r => r.hip!=null)) need.push('엉덩이');
  const head=`<div class="bf-hd"><b>체지방률 어림</b> ${tip('미 해군이 쓰는 둘레 공식으로 어림해요. 남성은 허리·목·키, 여성은 허리·엉덩이·목·키를 써요. 목은 울대 바로 아래, 허리는 남성은 배꼽 높이·여성은 가장 가는 곳을 재요. 체지방계·DEXA와 3~4%쯤 다를 수 있지만 같은 방법으로 꾸준히 재면 흐름은 잘 보여요.')}</div>`;
  if(!L.length) return `<div class="bf">${head}<p class="small muted" style="margin:4px 0 0">${need.length?need.join('·')+'까지 채우면':'치수를 다시 재면'} 체지방률을 어림해 드려요.</p></div>`;
  const last=L[L.length-1], first=L[0], C=BF_CAT[sex], ci=bfCat(last.v), lo=sex==='f'?8:3, hi=sex==='f'?42:35;
  const pos=v => Math.max(0, Math.min(100, (v-lo)/(hi-lo)*100)).toFixed(1);
  let prev=lo; const segs=C.map(([u,n],i) => { const a=pos(prev), b=pos(Math.min(u,hi)); prev=u; return `<i class="bf-s s${i}" style="left:${a}%;width:${(b-a).toFixed(1)}%" title="${n}"></i>`; }).join('');
  const dv=L.length>1?Math.round((last.v-first.v)*10)/10:null;
  let chg=''; if(L.length>1){ chg=`처음(${fmtDay(first.d)})보다 ${dv>0?'+':''}${dv}%p`; if(first.lean!=null&&last.lean!=null){ const dl=Math.round((last.lean-first.lean)*10)/10, df=Math.round((last.fat-first.fat)*10)/10; chg+=` · 지방 ${df>0?'+':''}${df}kg · 제지방 ${dl>0?'+':''}${dl}kg`; } }
  const tgt=ci>=3?C[2][0]-.1:null;
  const goal=tgt&&last.kg?` "${C[2][1]}"(${C[2][0]}% 아래)까지 지방 약 ${Math.max(.1, Math.round(last.kg*(last.v-tgt)/(100-tgt)*10)/10)}kg이에요(근육은 그대로일 때).`:'';
  return `<div class="bf">${head}
    <div class="bf-top"><b class="bf-v">${last.v}<em>%</em></b><span class="bf-c c${ci}">${C[ci][1]}</span>${last.kg?`<span class="small muted">지방 ${last.fat}kg · 제지방 ${last.lean}kg</span>`:'<span class="small muted">몸무게를 적으면 지방 kg도 보여요</span>'}</div>
    <div class="bf-bar">${segs}<b class="bf-m" style="left:${pos(last.v)}%"></b></div>
    <div class="bf-lb"><span>${lo}%</span><span>${sex==='f'?'여성':'남성'} 기준</span><span>${hi}%</span></div>
    ${L.length>1?`<div class="bf-tr">${msSpark(L.map(x => x.v))}<small class="${dv<0?'dn':dv>0?'up':''}">${chg}</small></div>`:''}
    ${goal?`<p class="small muted" style="margin:4px 0 0">${goal}</p>`:''}</div>`; }
window.__bf={calc:bfCalc, series:bfSeries, html:bfHtml};
function measureSheet(){ const last=S.measure[S.measure.length-1]||{}, d=today();
  openSheet(`<h2>몸 치수 재기</h2><p class="sub">${fmtDay(d)} · 모르는 칸은 비워 둬도 돼요</p><div class="ms-form">${MS_K.map(([k,n]) => `<label class="f"><span class="lt">${n} cm</span><input type="number" inputmode="decimal" step="0.1" min="10" max="250" data-ms="${k}" placeholder="${last[k]!=null?last[k]:''}"></label>`).join('')}</div>
    <div class="foot"><button class="btn ghost" id="msX">닫기</button><button class="btn primary" id="msOk">${ico('check')}저장</button></div>`, sh => {
    $('#msX',sh).onclick=closeSheet;
    $('#msOk',sh).onclick=() => { const o={date:d}; let any=false; $$('[data-ms]',sh).forEach(i => { const v=parseFloat(i.value); if(v>=10&&v<=250){ o[i.dataset.ms]=Math.round(v*10)/10; any=true; } });
      if(!any) return toast('한 칸 이상 적어 주세요'); const prev=S.measure.find(x => x.date===d); S.measure=S.measure.filter(x => x.date!==d).concat(prev?{...prev, ...o}:o).sort((a,b) => a.date<b.date?-1:1); LS.set('measure', S.measure); closeSheet(); renderFood(); toast('몸 치수를 적었어요'); }; }); }

/* ---------- 유연성 점검: 4가지 간단한 자가 테스트를 2~4주마다. gym.flex [{date, sr, sh, ank, sq}] ---------- */
const FLX=[
  {k:'sr', n:'앉아 윗몸 굽히기', u:'cm', how:'다리를 펴고 앉아 두 손을 겹쳐 발끝 쪽으로 천천히 뻗어요. 발끝을 0으로, 넘어가면 +, 못 미치면 − 로 적어요.', min:-40, max:40, lv:v => v>=6?2:v>=-5?1:0, mv:['hamstretch','catcow'], mob:'night', part:'허벅지 뒤·허리'},
  {k:'sh', n:'등 뒤 손 맞잡기', u:'cm', how:'한 손은 어깨 위로, 다른 손은 허리 뒤로 돌려 등 가운데서 손끝을 맞대요. 손끝 사이 거리를 적고, 닿거나 겹치면 0이에요. 잘 안 되는 쪽으로 재요.', min:0, max:40, lv:v => v<=0?2:v<=10?1:0, low:true, mv:['catcow'], mob:'desk', part:'어깨'},
  {k:'ank', n:'무릎 벽 대기', u:'cm', how:'벽을 보고 서서 뒤꿈치를 바닥에 붙인 채 무릎을 벽에 대요. 무릎이 닿는 가장 먼 엄지발가락~벽 거리예요. 안 되는 쪽으로 재요.', min:0, max:25, lv:v => v>=10?2:v>=7?1:0, mv:['goblet'], mob:'morning', part:'발목'},
  {k:'sq', n:'깊게 쪼그려 앉기', u:'초', how:'발을 어깨너비로 벌리고 뒤꿈치를 붙인 채 엉덩이를 끝까지 내려 버틴 시간이에요. 뒤꿈치가 뜨면 거기서 멈춰요.', min:0, max:300, lv:v => v>=30?2:v>=10?1:0, mv:['hipopen','goblet'], mob:'morning', part:'고관절·발목'},
];
const FLX_LV=['더 늘려요','보통','좋아요'];
S.flex=LS.get('flex', []);
function flexLast(k){ for(let i=S.flex.length-1;i>=0;i--) if(S.flex[i][k]!=null) return S.flex[i]; return null; }
function flexCardHtml(){ const L=S.flex, last=L[L.length-1];
  const rows=FLX.map(f => { const vs=L.map(x => x[f.k]).filter(x => x!=null), cur=vs[vs.length-1]; if(cur==null) return `<div class="fx-row"><span>${f.n}</span><b>-</b><i></i><small></small></div>`;
    const lv=f.lv(cur), d=vs.length>1?Math.round((cur-vs[0])*10)/10:null, better=d==null||!d?null:(f.low?d<0:d>0);
    return `<div class="fx-row"><span>${f.n}</span><b>${cur>0&&f.k==='sr'?'+':''}${cur}<em>${f.u}</em></b><i class="fx-lv l${lv}">${FLX_LV[lv]}</i><small class="${better==null?'':better?'dn':'up'}">${d==null||!d?'':(d>0?'+':'')+d+f.u}</small></div>`; }).join('');
  const weak=FLX.map(f => { const r=flexLast(f.k); return r?{f, lv:f.lv(r[f.k])}:null; }).filter(x => x&&x.lv<2).sort((a,b) => a.lv-b.lv).slice(0,2);
  const age=last?Math.round((parseYmd(today())-parseYmd(last.date))/864e5):0;
  return `<div class="card fx-card"><div class="spread"><h2>유연성 점검 ${tip('도구 없이 하는 4가지 간단한 자가 테스트예요. 2~4주마다 같은 방법으로 재면 스트레칭이 얼마나 효과가 있는지 보여요. 아프면 거기서 멈추고, 이 기기에만 저장돼요.')}</h2><button class="btn sm primary" id="fxAdd">${ico('plus')}재기</button></div>
    ${L.length?`<div class="fx-rows">${rows}</div>
      <p class="small muted" style="margin:8px 0 0">${fmtDay(last.date)} 기록${L.length>1?` · 처음(${fmtDay(L[0].date)})과 비교`:''}${age>=28?' · <b>다시 잴 때가 됐어요</b>':''}</p>
      ${weak.length?`<div class="fx-weak">${weak.map(w => `<div class="fx-w"><b>${w.f.part}</b><span>${w.f.mv.filter(k => EXK[k]).map(k => `<button class="chip" data-move="${k}">${esc(EXK[k].n)}</button>`).join('')}<button class="chip" data-fxmob="${w.f.mob}">${MOB[w.f.mob].ico} ${MOB[w.f.mob].n}</button></span></div>`).join('')}</div>`:'<p class="small" style="margin:6px 0 0">네 가지 모두 좋아요. 지금처럼 몸 풀기를 이어 가요.</p>'}`
      :'<p class="small muted" style="margin:6px 0 0">5분이면 재요. 한 번 재 두면 어느 부위를 더 풀면 좋을지 알려 주고, 다음부터 변화를 보여 줘요.</p>'}</div>`; }
function flexSheet(){ const d=today();
  openSheet(`<h2>유연성 점검</h2><p class="sub">${fmtDay(d)} · 몸을 2~3분 데운 뒤, 반동 없이 천천히. 못 한 칸은 비워 둬요</p><div class="fx-form">${FLX.map(f => { const r=flexLast(f.k);
    return `<label class="f"><span class="lt">${f.n} (${f.u})</span><small class="muted">${f.how}</small><input type="number" inputmode="decimal" step="${f.u==='초'?1:0.5}" min="${f.min}" max="${f.max}" data-fx="${f.k}" placeholder="${r?'지난번 '+r[f.k]:''}"></label>`; }).join('')}</div>
    <div class="foot"><button class="btn ghost" id="fxX">닫기</button><button class="btn primary" id="fxOk">${ico('check')}저장</button></div>`, sh => {
    $('#fxX',sh).onclick=closeSheet;
    $('#fxOk',sh).onclick=() => { const o={date:d}; let any=false; $$('[data-fx]',sh).forEach(i => { if(i.value==='') return; const f=FLX.find(x => x.k===i.dataset.fx), v=parseFloat(i.value); if(isFinite(v)&&v>=f.min&&v<=f.max){ o[f.k]=Math.round(v*10)/10; any=true; } });
      if(!any) return toast('한 칸 이상 적어 주세요'); const prev=S.flex.find(x => x.date===d); S.flex=S.flex.filter(x => x.date!==d).concat(prev?{...prev, ...o}:o).sort((a,b) => a.date<b.date?-1:1); LS.set('flex', S.flex);
      closeSheet(); renderRecord(); gymBadges(); toast('유연성 점검을 적었어요'); }; }); }
function bindFlex(v){ const b=$('#fxAdd',v); if(b) b.onclick=flexSheet;
  $$('.fx-card [data-move]',v).forEach(x => x.onclick = () => openMove(x.dataset.move));
  $$('.fx-card [data-fxmob]',v).forEach(x => x.onclick = () => mobRun(x.dataset.fxmob)); }

/* ---------- 쉬는 심박: 맥박에 맞춰 화면을 두드려 재거나 숫자로 적기. gym.rhr [{date, bpm}] · 심박 구간은 카르보넨(여유 심박) 방식 ---------- */
const HRZ=[['1','회복',.5,.6,'#8E8E93'],['2','지방 연소',.6,.7,'#34C759'],['3','유산소',.7,.8,'#007AFF'],['4','역치',.8,.9,'#FF9500'],['5','최대',.9,1,'#FF3B30']];
S.rhr=LS.get('rhr', []);
const hrMax=() => Math.round(208-.7*(+settings.age||30));
function rhrStat(){ const L=S.rhr, t=today(); if(!L.length) return null;
  const win=(a,b) => { const v=L.filter(x => x.date>addDays(t,-a) && x.date<=addDays(t,-b)).map(x => x.bpm); return v.length?v.reduce((p,q) => p+q,0)/v.length:null; };
  const last=L[L.length-1], base=(() => { const v=L.filter(x => x.date<t && x.date>addDays(t,-15)).map(x => x.bpm); return v.length>=3?v.reduce((p,q) => p+q,0)/v.length:null; })();
  return {last, now7:win(7,0), then7:win(35,28), base, high:last.date===t && base && last.bpm-base>=7}; }
function rhrTodayLine(){ const r=rhrStat(); if(!r||!r.high) return ''; return `<p class="small ld-line warn">♥ 오늘 쉬는 심박이 평소보다 ${Math.round(r.last.bpm-r.base)}회 높아요. 잠이 모자라거나 피곤할 때 그래요. 오늘은 가볍게 해도 좋아요.</p>`; }
function rhrCardHtml(){ const L=S.rhr, r=rhrStat(), mx=hrMax();
  const rest=r?Math.round(r.now7||r.last.bpm):null, res=rest?mx-rest:null;
  const word=b => b<60?'아주 좋아요':b<70?'좋아요':b<80?'보통':'조금 높아요';
  return `<div class="card hr-card"><div class="spread"><h2>쉬는 심박 ${tip('아침에 일어나 앉아서 1분 쉰 뒤 재면 가장 정확해요. 꾸준히 운동하면 몇 주에 걸쳐 조금씩 내려가요. 평소보다 확 높은 날은 피로나 감기 신호일 수 있어요. 의료용 측정이 아니에요.')}</h2><button class="btn sm primary" id="hrAdd">${ico('plus')}재기</button></div>
    ${r?`<div class="hr-top"><b>${r.last.bpm}<em>회/분</em></b><span>${fmtDay(r.last.date)} · ${word(r.last.bpm)}${r.now7&&L.length>=3?` · 최근 7일 평균 ${Math.round(r.now7)}`:''}${r.now7&&r.then7?` · 4주 전보다 ${Math.round(r.now7-r.then7)>0?'+':''}${Math.round(r.now7-r.then7)}`:''}</span></div>
      ${msSpark(L.slice(-30).map(x => x.bpm)).replace('<svg ','<svg preserveAspectRatio="none" ')}
      ${r.high?'<p class="small" style="margin:6px 0 0;color:var(--warn)">오늘은 평소보다 높아요. 무리하지 말아요.</p>':''}
      <div class="hr-z"><div class="small muted" style="margin:10px 0 6px">내 심박 구간 · 최대 심박 약 ${mx}회 (나이 ${+settings.age||30}세 기준)</div>${HRZ.map(z => `<div class="hr-zr"><i style="background:${z[4]}"></i><b>${z[0]} ${z[1]}</b><span>${Math.round(rest+res*z[2])}~${Math.round(rest+res*z[3])}회</span></div>`).join('')}
        <p class="small muted" style="margin:6px 0 0">인터벌의 빠른 구간은 4구간, 천천히 구간은 2구간이 알맞아요.</p></div>${vo2Html(rest)}`
      :'<p class="small muted" style="margin:6px 0 0">20초 동안 맥박에 맞춰 화면을 두드리면 쉬는 심박을 재 줘요. 재 두면 내 몸에 맞는 운동 심박 구간도 알려 줘요.</p>'}</div>`; }
/* ---------- 심폐 나이: 최대 산소 섭취량 추정(Uth: 15.3×최대 심박/쉬는 심박) → 같은 나이 평균과 비교해 '심폐 나이'. 달마다 쉬는 심박 평균으로 흐름 ---------- */
const vo2Of=rest => rest?15.3*hrMax()/rest:null;
const vo2Avg=age => settings.sex==='f'?47-.33*age:56-.4*age;
const vo2Age=v => Math.round(Math.max(18, Math.min(85, settings.sex==='f'?(47-v)/.33:(56-v)/.4)));
function vo2Months(){ const by={}; S.rhr.forEach(x => { const m=x.date.slice(0,7); (by[m]=by[m]||[]).push(x.bpm); }); return Object.keys(by).sort().slice(-6).map(m => { const v=by[m], r=v.reduce((a,b) => a+b,0)/v.length; return {m, rest:r, age:vo2Age(vo2Of(r))}; }); }
function vo2Html(rest){ if(!rest) return ''; const age=+settings.age||30, v=vo2Of(rest), fa=vo2Age(v), d=fa-age, M=vo2Months();
  const goalRest=Math.max(45, rest-5), gfa=vo2Age(vo2Of(goalRest));
  const word=d<=-5?['또래보다 젊어요','ok']:d<=2?['또래와 비슷해요','mid']:['또래보다 높아요','low'];
  const mx=Math.max(...M.map(x => x.age), age)+3, mn=Math.min(...M.map(x => x.age), age)-3;
  return `<div class="vo2"><div class="small muted" style="margin:12px 0 6px">심폐 나이 ${tip('쉬는 심박과 나이로 최대 산소 섭취량(VO₂max, 심폐 체력의 대표 값)을 어림하고, 같은 나이·성별 평균과 견줘서 몇 살 몸과 비슷한지 보여 줘요. 공식 하나로 어림한 값이라 몇 살 정도 오차가 있어요. 쉬는 심박이 내려갈수록 젊어져요. 의료용이 아니에요.')}</div>
    <div class="stats"><div class="stat"><small>심폐 나이</small><b class="vo2-${word[1]}">${fa}<em>세</em></b><small>${word[0]} (실제 ${age}세)</small></div><div class="stat"><small>최대 산소 섭취량 어림</small><b>${v.toFixed(1)}<em>ml/kg/분</em></b><small>${settings.sex==='f'?'여성':'남성'} ${age}세 평균 ${vo2Avg(age).toFixed(0)}</small></div></div>
    ${M.length>1?`<div class="vo2-tr">${M.map(x => `<div><i style="height:${Math.round(6+(mx-x.age)/(mx-mn||1)*54)}px" class="vo2-${x.age-age<=-5?'ok':x.age-age<=2?'mid':'low'}"></i><b>${x.age}</b><small>${+x.m.slice(5)}월</small></div>`).join('')}</div><p class="small muted" style="margin:2px 0 0">막대가 높을수록 젊은 심장이에요 · 달마다 쉬는 심박 평균으로 계산</p>`:''}
    ${gfa<fa?`<p class="small" style="margin:8px 0 0">쉬는 심박을 ${goalRest}회까지 내리면 심폐 나이가 약 <b>${gfa<=18?'18세 이하':gfa+'세'}</b>가 돼요. 주 3번 30분씩 2구간(편하게 대화할 수 있는 빠르기) 유산소가 가장 효과적이에요.</p>`:''}</div>`; }
function rhrSave(bpm){ const d=today(); S.rhr=S.rhr.filter(x => x.date!==d).concat({date:d, bpm}).sort((a,b) => a.date<b.date?-1:1); LS.set('rhr', S.rhr); }
function rhrSheet(){ const st={taps:[], t0:0, iv:null, dur:20};
  openSheet(`<h2>쉬는 심박 재기</h2><p class="sub">앉아서 1분 쉰 뒤, 손목 안쪽(엄지 쪽)이나 목 옆에 두 손가락을 대요. 맥박이 뛸 때마다 아래 동그라미를 두드려요.</p>
    <button class="hr-tap" id="hrTap" type="button"><b id="hrBpm">♥</b><small id="hrSub">눌러서 시작</small></button>
    <div class="hr-bar"><i id="hrFill"></i></div>
    <button class="btn" id="hrCam" type="button" style="margin-top:10px;width:100%">📷 손가락을 카메라에 대고 재기</button>
    <label class="f" style="margin-top:12px"><span class="lt">아니면 숫자로 적기 (회/분)</span><input type="number" inputmode="numeric" min="35" max="130" id="hrNum" placeholder="${S.rhr.length?S.rhr[S.rhr.length-1].bpm:''}"></label>
    <div class="foot"><button class="btn ghost" id="hrX">닫기</button><button class="btn primary" id="hrOk">${ico('check')}저장</button></div>`, sh => {
    const calc=() => { const T=st.taps; if(T.length<6) return null; const g=[]; for(let i=1;i<T.length;i++) g.push(T[i]-T[i-1]); g.sort((a,b) => a-b); const m=g[g.length>>1], ok=g.filter(x => Math.abs(x-m)<m*.35); const avg=ok.reduce((a,b) => a+b,0)/ok.length; return Math.round(60000/avg); };
    const stop=() => { clearInterval(st.iv); st.iv=null; const b=calc(); $('#hrSub',sh).textContent=b?'다 쟀어요 · 저장을 눌러요':'두드린 횟수가 적어요 · 다시 눌러 시작'; if(b){ $('#hrBpm',sh).textContent=b; $('#hrNum',sh).value=b; } st.done=true; };
    $('#hrTap',sh).onpointerdown=e => { e.preventDefault(); const now=performance.now();
      if(!st.iv){ if(st.done){ st.done=false; } st.taps=[now]; st.t0=now; $('#hrSub',sh).textContent='계속 두드려요'; $('#hrBpm',sh).textContent='…';
        st.iv=setInterval(() => { const p=Math.min(1,(performance.now()-st.t0)/(st.dur*1000)); $('#hrFill',sh).style.width=(p*100)+'%'; if(p>=1) stop(); }, 100); return; }
      st.taps.push(now); const b=calc(); if(b) $('#hrBpm',sh).textContent=b; const el=$('#hrTap',sh); el.classList.remove('beat'); void el.offsetWidth; el.classList.add('beat'); navigator.vibrate&&navigator.vibrate(15); };
    $('#hrCam',sh).onclick=() => { clearInterval(st.iv); st.iv=null; ppgRun(b => { if(!document.body.contains(sh)) return; $('#hrBpm',sh).textContent=b; $('#hrNum',sh).value=b; $('#hrSub',sh).textContent='카메라로 쟀어요 · 저장을 눌러요'; $('#hrFill',sh).style.width='100%'; }); };
    $('#hrX',sh).onclick=() => { clearInterval(st.iv); closeSheet(); };
    $('#hrOk',sh).onclick=() => { const v=Math.round(+$('#hrNum',sh).value||calc()||0); if(!(v>=35&&v<=130)) return toast('35~130 사이로 재거나 적어 주세요'); clearInterval(st.iv); rhrSave(v); closeSheet(); renderRecord(); gymBadges(); toast(`쉬는 심박 ${v}회를 적었어요`); }; }); }
function bindRhr(v){ const b=$('#hrAdd',v); if(b) b.onclick=rhrSheet; }

/* ---------- 러닝: 최근 8주 가장 좋은 달리기로 기록 예측(리겔 공식 T2=T1×(D2/D1)^1.06)·훈련 페이스·8주 거리·페이스 계산기 ---------- */
const RUN_D=[[5,'5km'],[10,'10km'],[21.0975,'하프'],[42.195,'풀코스']];
const hms=sec => { sec=Math.round(sec); const h=Math.floor(sec/3600), m=Math.floor(sec%3600/60), x=sec%60; return h?`${h}:${pad(m)}:${pad(x)}`:`${m}:${pad(x)}`; };
function runBase(){ const t=today(), L=spLogs('run').filter(l => !(l.sp||{}).walk && l.date>addDays(t,-56) && +(l.sp||{}).dist>=1.5 && l.dur>0);
  let best=null; L.forEach(l => { const d=+l.sp.dist, T=l.dur*60, t5=T*Math.pow(5/d,1.06); if(!best||t5<best.t5) best={d, T, t5, date:l.date}; }); return best; }
/* ---------- 러닝화 수명: 신발마다 신기 시작한 날부터 달리기·걷기 기록(sport 'run' sp.dist)을 더해 교체 시기 안내. 날짜가 겹치면 가장 늦게 신기 시작한 신발로 셈. gym.shoes [{id,n,start,end,base,life}] ---------- */
let SHOE_ADD=false,SHOE_DEL=null;
function shoeKm(){ const L=LS.get('shoes',[]), km={}; L.forEach(x => km[x.id]=+x.base||0);
  spLogs('run').forEach(l => { const d=+(l.sp||{}).dist||0; if(!d) return; const c=L.filter(x => x.start<=l.date && (!x.end || l.date<=x.end)).sort((a,b) => a.start<b.start?1:-1)[0]; if(c) km[c.id]+=d; });
  return km; }
function shoeCardHtml(){ const L=LS.get('shoes',[]), km=shoeKm(), act=L.filter(x => !x.end), old=L.filter(x => x.end).slice(-3);
  const row=x => { const k=Math.round(km[x.id]*10)/10, life=+x.life||600, p=k/life, cls=p>=1?'bad':p>=.8?'warn':'ok';
    return `<div class="shoe-r ${x.end?'old':''}"><div class="grow"><b>👟 ${esc(x.n)}</b><small>${fmtDay(x.start)}부터${x.end?` ~ ${fmtDay(x.end)}`:''} · ${k}km / ${life}km</small><div class="progress shoe-p ${cls}"><i style="width:${Math.min(100,Math.round(p*100))}%"></i></div>
      ${!x.end?`<small class="shoe-m ${cls}">${p>=1?'바꿀 때가 지났어요. 쿠션이 꺼지면 무릎·정강이에 무리가 가요.':p>=.8?`${Math.max(0,Math.round(life-k))}km 남았어요. 새 신발을 미리 준비해 두면 좋아요.`:'아직 넉넉해요.'}</small>`:''}</div>
      ${!x.end?`<button class="btn sm ghost" data-shoeend="${x.id}">그만 신기</button>`:`<button class="btn sm ghost ${SHOE_DEL===x.id?'warn':''}" data-shoedel="${x.id}">${SHOE_DEL===x.id?'지울까요?':'✕'}</button>`}</div>`; };
  return `<div class="card shoe-card"><div class="spread"><h2>러닝화 수명 ${tip('러닝화는 보통 500~800km쯤 달리면 쿠션이 많이 줄어요. 신발마다 신기 시작한 날부터 GPS·직접 기록한 달리기와 걷기 거리를 더해요. 여러 켤레를 같은 기간에 신으면 가장 최근에 신기 시작한 신발로 세요.')}</h2><button class="btn sm" data-shoeadd="1">${ico('plus')}신발 더하기</button></div>
    ${SHOE_ADD?`<div class="shoe-form"><input type="text" id="shoeN" maxlength="24" placeholder="이름(예: 파란 쿠션화)"><label class="f"><span class="lt">신기 시작한 날</span><input type="date" id="shoeS" value="${today()}" max="${today()}"></label><label class="f"><span class="lt">이미 달린 거리(km)</span><input type="number" id="shoeB" min="0" step="1" value="0" inputmode="numeric"></label><label class="f"><span class="lt">수명(km)</span><select id="shoeL">${[400,500,600,700,800].map(v => `<option value="${v}" ${v===600?'selected':''}>${v}km</option>`).join('')}</select></label><button class="btn sm primary" id="shoeSave">저장</button></div>`:''}
    ${act.length?act.map(row).join(''):(!SHOE_ADD?'<p class="small muted" style="margin:6px 0 0">달릴 때 신는 신발을 더하면 몇 km 신었는지 저절로 세요.</p>':'')}
    ${old.length?`<details class="shoe-old"><summary class="small muted">그만 신은 신발 ${old.length}켤레</summary>${old.map(row).join('')}</details>`:''}</div>`; }
document.addEventListener('click', ev => { const a=ev.target.closest('[data-shoeadd]'), sv=ev.target.closest('#shoeSave'), en=ev.target.closest('[data-shoeend]'), dl=ev.target.closest('[data-shoedel]'); if(!a&&!sv&&!en&&!dl) return;
  if(a){ SHOE_ADD=!SHOE_ADD; return renderSport(); }
  if(sv){ const n=$('#shoeN').value.trim()||'내 러닝화', st=$('#shoeS').value||today(); if(st>today()) return toast('오늘까지의 날짜로 골라 주세요'); const L=LS.get('shoes',[]); L.push({id:Date.now().toString(36), n, start:st, base:Math.max(0,+$('#shoeB').value||0), life:+$('#shoeL').value||600}); LS.set('shoes', L.slice(-30)); SHOE_ADD=false; toast(`${n} 더했어요`); return renderSport(); }
  if(en){ const L=LS.get('shoes',[]), x=L.find(y => y.id===en.dataset.shoeend); if(x){ x.end=today(); LS.set('shoes', L); toast('수고한 신발이에요! 기록은 남겨 둘게요'); } return renderSport(); }
  if(dl){ const id=dl.dataset.shoedel; if(SHOE_DEL!==id){ SHOE_DEL=id; return renderSport(); } LS.set('shoes', LS.get('shoes',[]).filter(y => y.id!==id)); SHOE_DEL=null; renderSport(); } });
window.__shoe={km:shoeKm};
function runCardHtml(){ const b=runBase(), t=today(), wk=[]; for(let i=7;i>=0;i--){ const st=addDays(t,-((parseYmd(t).getDay()+6)%7)-i*7), en=addDays(st,6); wk.push({st, km:spLogs('run').filter(l => l.date>=st&&l.date<=en&&!(l.sp||{}).walk).reduce((a,l) => a+(+(l.sp||{}).dist||0),0)}); }
  const mx=Math.max(5,...wk.map(w => w.km)), p5=b?b.t5/5:0, p10=b?b.t5*Math.pow(2,1.06)/10:0;
  const zones=b?[['쉬운 달리기','대화할 수 있는 빠르기',p5+60,p5+90],['템포','조금 힘든, 20~30분 버틸 빠르기',p10+5,p10+15],['인터벌','400m~1km 빠르게',p5-10,p5-3]]:[];
  return `<div class="card run-card"><h2>기록 예측과 훈련 페이스 ${tip('최근 8주 달리기 중 가장 좋은 기록으로 다른 거리 기록을 어림해요(리겔 공식). 그 거리를 위해 훈련했을 때 기준이라, 먼 거리일수록 실제보다 빠르게 나올 수 있어요.')}</h2>
    <div class="gps-go"><button class="btn primary" id="gpsGo">${ico('play')}GPS로 달리기·걷기</button><small class="muted">폰을 들고 밖에서 달리면 거리·페이스·1km 구간을 저절로 재서 기록해요${(() => { const g=LS.get('gpsRuns',{n:0}); return g.n?` · ${g.n}번 함께 달림`:''; })()}</small></div>
    ${b?`<p class="small muted" style="margin:0 0 8px">기준: ${fmtDay(b.date)} ${b.d}km ${hms(b.T)} (${paceTxt(b.T/b.d)}/km)</p>
      <div class="run-pr">${RUN_D.map(([d,n]) => { const T=b.T*Math.pow(d/b.d,1.06); return `<div><small>${n}</small><b>${hms(T)}</b><span>${paceTxt(T/d)}/km</span></div>`; }).join('')}</div>
      <div class="run-z">${zones.map(z => `<div class="run-zr"><b>${z[0]}</b><small>${z[1]}</small><span>${paceTxt(z[2])}~${paceTxt(z[3])}<em>/km</em></span></div>`).join('')}</div>`
      :'<p class="small muted" style="margin:0 0 8px">1.5km 넘게 달리고 거리와 시간을 기록하면 5km·10km·하프·풀코스 예상 기록과 훈련 빠르기를 알려 줘요.</p>'}
    <div class="small muted" style="margin:12px 0 6px">주마다 달린 거리</div>
    <div class="run-wk">${wk.map((w,i) => `<div data-tip="${parseYmd(w.st).getMonth()+1}/${parseYmd(w.st).getDate()} 주: ${Math.round(w.km*10)/10}km"><i style="height:${Math.max(2,w.km/mx*100)}%" class="${i===7?'now':''}"></i><small>${i===7?'이번 주':Math.round(w.km)||''}</small></div>`).join('')}</div>
    <details class="run-calc"><summary>${ico('timer')}페이스 계산기</summary>
      <div class="run-cf"><label class="f"><span class="lt">거리</span><select id="rcD">${[[5,'5km'],[10,'10km'],[21.0975,'하프'],[42.195,'풀코스'],[0,'직접(km)']].map(([d,n]) => `<option value="${d}">${n}</option>`).join('')}</select></label>
        <label class="f" id="rcKmW" hidden><span class="lt">km</span><input id="rcKm" type="number" inputmode="decimal" step="0.1" min="0.4" max="100" value="3"></label>
        <label class="f"><span class="lt">목표 시간 (시:분:초 또는 분:초)</span><input id="rcT" type="text" inputmode="numeric" placeholder="${b?hms(b.t5):'30:00'}" value="${b?hms(b.t5):'30:00'}"></label></div>
      <p class="run-out" id="rcOut"></p></details></div>`; }
function bindRun(v){ const gb=$('#gpsGo',v); if(gb) gb.onclick=() => gpsRun(); const out=$('#rcOut',v); if(!out) return;
  const calc=() => { const sel=+$('#rcD',v).value; $('#rcKmW',v).hidden=sel!==0; const d=sel||+$('#rcKm',v).value; const p=$('#rcT',v).value.trim().split(':').map(Number);
    if(!(d>0)||p.some(x => !isFinite(x))||!p.length||p.length>3){ out.textContent='시간을 30:00이나 1:45:00처럼 적어 주세요'; return; }
    const T=p.reduce((a,x) => a*60+x,0); if(!(T>0)){ out.textContent=''; return; } const pc=T/d, kmh=d/(T/3600);
    out.innerHTML=`1km마다 <b>${paceTxt(pc)}</b> · 러닝머신 <b>${kmh.toFixed(1)}km/h</b> · 400m ${paceTxt(pc*.4)}${d>=10?` · 5km 지점 ${hms(pc*5)}`:''}`; };
  ['#rcD','#rcKm','#rcT'].forEach(q => $(q,v).addEventListener('input', calc)); calc(); }

/* ---------- 기초 체력 측정: 근지구력·코어·하체·균형 4가지를 4~6주마다. gym.fit [{date, pu, pl, sts, bal}] · 기준은 나이·성별로 조정한 대략값 ---------- */
const FIT=[
  {k:'pu', n:'팔굽혀펴기', u:'회', how:'쉬지 않고 바른 자세로 할 수 있는 만큼. 힘들면 무릎 대고 해도 돼요(그날은 같은 방식으로 계속).', tm:null, max:150, ref:a => (settings.sex==='f'?.55:1)*Math.max(12, 36-(a-20)*.45), part:'상체 근지구력', mv:['pushup','kneepush']},
  {k:'pl', n:'플랭크 버티기', u:'초', how:'팔꿈치를 어깨 아래, 몸을 일직선으로. 허리가 처지면 멈춰요.', tm:'up', max:900, ref:a => Math.max(50, 130-(a-20)*1.1), part:'코어', mv:['plank','deadbug']},
  {k:'sts', n:'30초 앉았다 일어서기', u:'회', how:'의자에 팔짱 끼고 앉았다가 무릎을 다 펴고 일어서기를 30초 동안 몇 번 하는지 세요. [30초]를 누르고 폰을 두 손으로 가슴에 붙이면 폰이 저절로 세 줘요.', tm:'down30', max:60, ref:a => Math.max(12, 22-(a-20)*.16), part:'하체', mv:['squat','lunge']},
  {k:'bal', n:'한 발 서기 (눈 감고)', u:'초', how:'손을 허리에, 한 발을 들고 눈을 감아요. 발이 움직이거나 눈을 뜨면 멈춰요. 잘 안 되는 쪽으로 재요.', tm:'up', max:300, ref:a => Math.max(6, 32-(a-20)*.55), part:'균형', mv:['lunge','bulgarian']},
];
S.fit=LS.get('fit', []);
const fitAge=() => +settings.age||30;
const fitPct=(f,v) => Math.max(0, Math.min(130, Math.round(v/f.ref(fitAge())*100)));
function fitScore(r){ const L=FIT.filter(f => r[f.k]!=null); return L.length?Math.round(L.reduce((a,f) => a+Math.min(100,fitPct(f,r[f.k])),0)/L.length):null; }
function fitCardHtml(){ const L=S.fit, last=L[L.length-1];
  const lv=p => p>=100?['좋아요','l2']:p>=70?['보통','l1']:['더 키워요','l0'];
  const rows=FIT.map(f => { const vs=L.map(x => x[f.k]).filter(x => x!=null), cur=vs[vs.length-1]; if(cur==null) return `<div class="ft-row"><span>${f.n}</span><b>-</b><i class="ft-bar"></i><small></small></div>`;
    const p=fitPct(f,cur), d=vs.length>1?cur-vs[0]:null, [w,c]=lv(p);
    return `<div class="ft-row"><span>${f.n}</span><b>${cur}<em>${f.u}</em></b><i class="ft-bar"><u style="width:${Math.min(100,p/1.3)}%" class="${c}"></u><s style="left:${100/1.3}%"></s></i><small class="${d==null||!d?'':d>0?'dn':'up'}">${d==null||!d?w:(d>0?'+':'')+d+f.u}</small></div>`; }).join('');
  const sc=last?fitScore(last):null, prev=L.length>1?fitScore(L[L.length-2]):null, age=last?Math.round((parseYmd(today())-parseYmd(last.date))/864e5):0;
  const weak=last?FIT.filter(f => last[f.k]!=null).map(f => ({f, p:fitPct(f,last[f.k])})).filter(x => x.p<100).sort((a,b) => a.p-b.p).slice(0,2):[];
  return `<div class="card ft-card"><div class="spread"><h2>기초 체력 측정 ${tip('도구 없이 하는 4가지 측정이에요. 막대의 세로 선이 내 나이·성별에 맞춘 대략적인 "좋음" 기준이에요(정식 체력 검사 기준은 아니에요). 4~6주마다 같은 방법으로 재면 변화가 보여요. 아프면 멈추고, 이 기기에만 저장돼요.')}</h2><button class="btn sm primary" id="ftAdd">${ico('plus')}재기</button></div>
    ${L.length?`${sc!=null?`<div class="ft-sc"><b>${sc}<em>점</em></b><span>${fmtDay(last.date)}${prev!=null?` · 지난번 ${prev}점 ${sc>prev?'▲':sc<prev?'▼':''}`:''}${age>=42?' · <b>다시 잴 때가 됐어요</b>':''}</span></div>`:''}<div class="ft-rows">${rows}</div>
      ${weak.length?`<div class="fx-weak">${weak.map(w => `<div class="fx-w"><b>${w.f.part}</b><span>${w.f.mv.filter(k => EXK[k]).map(k => `<button class="chip" data-move="${k}">${esc(EXK[k].n)}</button>`).join('')}</span></div>`).join('')}</div>`:''}`
      :'<p class="small muted" style="margin:6px 0 0">10분이면 재요. 타이머가 함께 있어요. 재 두면 어느 쪽을 더 키우면 좋을지 알려 주고, 다음부터 변화를 보여 줘요.</p>'}${fitxHtml()}</div>`; }
function fitSheet(){ const d=today(), st={iv:null};
  openSheet(`<h2>기초 체력 측정</h2><p class="sub">${fmtDay(d)} · 몸을 3~5분 데운 뒤, 측정 사이에 1~2분 쉬어요. 못 한 칸은 비워 둬요</p><div class="fx-form">${FIT.map(f => { const r=[...S.fit].reverse().find(x => x[f.k]!=null);
    return `<label class="f"><span class="lt">${f.n} (${f.u})</span><small class="muted">${f.how}</small><span class="ft-in"><input type="number" inputmode="numeric" min="0" max="${f.max}" data-ft="${f.k}" placeholder="${r?'지난번 '+r[f.k]:''}">${f.tm?`<button type="button" class="btn sm" data-ftt="${f.k}">${ico('timer')}${f.tm==='down30'?'30초':'재기'}</button>`:''}</span></label>`; }).join('')}</div>
    <div class="foot"><button class="btn ghost" id="ftX">닫기</button><button class="btn primary" id="ftOk">${ico('check')}저장</button></div>`, sh => {
    const motionOff=() => { if(st.mh){ window.removeEventListener('devicemotion', st.mh); st.mh=null; } };
    const motionOn=async inp => { try{ if(window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission==='function') await Promise.race([DeviceMotionEvent.requestPermission(), new Promise(ok => setTimeout(() => ok('granted'), 2500))]); }catch(er){}
      const det=snDetector({thr:1.3, gap:850, k:(settings.snK&&settings.snK.squat)||1}); st.reps=0;
      st.mh=ev => { const a=ev.accelerationIncludingGravity; if(!a||a.x==null||!st.iv) return; if(det.feed(a.x, a.y||0, a.z||0, performance.now())){ st.reps++; inp.value=st.reps; inp.classList.add('ft-auto'); try{ actx=actx||new (window.AudioContext||window.webkitAudioContext)(); const o=actx.createOscillator(), g=actx.createGain(), t=actx.currentTime; o.frequency.value=1100; g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(.25,t+.005); g.gain.exponentialRampToValueAtTime(.0001,t+.08); o.connect(g).connect(actx.destination); o.start(t); o.stop(t+.09); }catch(er){} navigator.vibrate&&navigator.vibrate(15); } };
      window.addEventListener('devicemotion', st.mh); };
    const stop=() => { motionOff(); clearInterval(st.iv); st.iv=null; $$('[data-ftt]',sh).forEach(b => { b.classList.remove('on'); b.innerHTML=`${ico('timer')}${FIT.find(f => f.k===b.dataset.ftt).tm==='down30'?'30초':'재기'}`; }); };
    $$('[data-ftt]',sh).forEach(b => b.onclick = () => { const f=FIT.find(x => x.k===b.dataset.ftt), inp=$(`[data-ft="${f.k}"]`,sh);
      if(st.iv&&st.k===f.k){ const sec=Math.round((Date.now()-st.t0)/1000); stop(); if(f.tm==='up') inp.value=sec; return; }
      stop(); st.k=f.k; st.t0=Date.now(); b.classList.add('on'); navigator.vibrate&&navigator.vibrate(30); if(f.k==='sts'){ inp.value=''; motionOn(inp); }
      st.iv=setInterval(() => { const e=(Date.now()-st.t0)/1000;
        if(f.tm==='down30'){ const left=Math.max(0, 30-e); b.textContent=`${Math.ceil(left)}초 · 멈춤`; if(left<=0){ const auto=st.reps||0; stop(); navigator.vibrate&&navigator.vibrate([80,60,80]); toast(auto?`30초 끝! 폰이 ${auto}회 셌어요. 다르면 고쳐 주세요`:'30초 끝! 센 횟수를 적어 주세요'); inp.focus(); } }
        else { b.textContent=`${Math.floor(e)}초 · 멈춤`; inp.value=Math.floor(e); } }, 200); });
    $('#ftX',sh).onclick=() => { stop(); closeSheet(); };
    $('#ftOk',sh).onclick=() => { const o={date:d}; let any=false; $$('[data-ft]',sh).forEach(i => { if(i.value==='') return; const f=FIT.find(x => x.k===i.dataset.ft), v=Math.round(+i.value); if(v>=0&&v<=f.max){ o[f.k]=v; any=true; } });
      if(!any) return toast('한 칸 이상 적어 주세요'); stop(); const prev=S.fit.find(x => x.date===d); S.fit=S.fit.filter(x => x.date!==d).concat(prev?{...prev, ...o}:o).sort((a,b) => a.date<b.date?-1:1); LS.set('fit', S.fit);
      closeSheet(); renderRecord(); gymBadges(); toast('기초 체력을 적었어요'); }; }); }
/* ---------- 매달리기·악력 버티기: 철봉 두 손·한 손(왼/오) 매달리기, 물병·덤벨 들고 버티기를 초시계로 재요. 두 손은 성별 대략 기준, 한 손은 좌우 차이, 들고 버티기는 kg×초. gym.hang {m,list[{id,d,m,sec,kg}] 200} ---------- */
const HNG_M=[['two','🙌','두 손 매달리기'],['l','✋','한 손 · 왼손'],['r','🤚','한 손 · 오른손'],['hold','🪣','들고 버티기']];
const HNG_REF={m:[30,60,90], f:[15,30,60]}, HNG_LV=['시작','보통','좋음','아주 좋음'];
const HNG={t0:0, iv:0};
function hngSt(){ const v=LS.get('hang',{}); return {m:HNG_M.some(x => x[0]===v.m)?v.m:'two', kg:+v.kg||5, list:Array.isArray(v.list)?v.list:[]}; }
function hngBest(L,m){ const A=L.filter(x => x.m===m); if(!A.length) return null; return A.reduce((b,x) => (m==='hold'?x.sec*x.kg>b.sec*b.kg:x.sec>b.sec)?x:b, A[0]); }
function hngLv(sec){ const R=HNG_REF[settings.sex==='f'?'f':'m']; let i=0; R.forEach((t,j) => { if(sec>=t) i=j+1; }); return i; }
function hngFmt(s){ return s>=60?`${Math.floor(s/60)}분 ${String(Math.round(s%60)).padStart(2,'0')}초`:`${(Math.round(s*10)/10).toFixed(1)}초`; }
function hngCardHtml(){ const C=hngSt(), L=C.list, m=C.m, A=L.filter(x => x.m===m), last=A[A.length-1], best=hngBest(L,m), run=!!HNG.t0, M=HNG_M.find(x => x[0]===m);
  const bars=A.slice(-10), mx=Math.max(1,...bars.map(x => m==='hold'?x.sec*x.kg:x.sec));
  const bl=hngBest(L,'l'), br=hngBest(L,'r'); let bal='';
  if(bl && br){ const lo=bl.sec<br.sec?['왼손',bl,br]:['오른손',br,bl], df=Math.round((lo[2].sec-lo[1].sec)/Math.max(lo[2].sec,.1)*100); bal=`<p class="small ${df>=15?'hng-warn':''}" style="margin:8px 0 0">좌우: 왼손 최고 ${hngFmt(bl.sec)} · 오른손 ${hngFmt(br.sec)}${df>=15?` — <b>${lo[0]}</b>이 ${df}% 짧아요. 약한 손을 먼저, 한 번 더 해요.`:' — 고르게 버텨요. 👍'}</p>`; }
  let ref='';
  if(m==='two' && best){ const i=hngLv(best.sec), R=HNG_REF[settings.sex==='f'?'f':'m']; ref=`<div class="hng-lv">${HNG_LV.map((n,j) => `<span class="${j===i?'on':''}">${n}<small>${j?R[j-1]+'초+':''}</small></span>`).join('')}</div>`; }
  const tip2=best?(m==='hold'?`다음 목표: ${best.kg}kg으로 ${Math.round(best.sec+10)}초, 또는 ${best.kg+2}kg으로 ${Math.round(best.sec)}초.`:`연습: 최고의 60~70%(${Math.round(best.sec*.6)}~${Math.round(best.sec*.7)}초)씩 3번, 주 2~3번이면 늘어요.`):'';
  return `<div class="card hng-card"><h2>매달리기·악력 버티기 ${tip('손힘(악력)은 전체 근력과 건강을 잘 보여 주는 지표예요. 철봉에 팔을 펴고 매달리거나, 물병·덤벨을 양손에 들고 서서 놓기 직전까지 버틴 시간을 재요. 두 손 매달리기 기준은 성별에 따른 대략값이에요. 어깨가 아프면 멈추세요.')}</h2>
    <div class="chips">${HNG_M.map(x => `<button class="chip ${x[0]===m?'on':''}" data-hngm="${x[0]}" ${run?'disabled':''}>${x[1]} ${x[2]}</button>`).join('')}</div>
    ${m==='hold'?`<div class="row" style="gap:6px;margin-top:8px"><span class="small muted">한 손에</span><button class="btn sm ghost" data-hngkg="-1" ${run?'disabled':''}>−</button><b>${C.kg}kg</b><button class="btn sm ghost" data-hngkg="1" ${run?'disabled':''}>＋</button><span class="small muted">물 2L 병 ≈ 2kg</span></div>`:''}
    <div class="hng-clock ${run?'run':''}" id="hngClock">${run?hngFmt((performance.now()-HNG.t0)/1000):last?hngFmt(last.sec):'0.0초'}</div>
    <div class="row" style="justify-content:center;gap:8px">${run?`<button class="btn primary" data-hngend="1">내려왔어요 · 저장</button><button class="btn ghost" data-hngx="1">취소</button>`:`<button class="btn primary" data-hngst="1">${M[1]} 시작</button>`}</div>
    ${best?`<p class="small" style="margin:10px 0 0">최고 <b>${hngFmt(best.sec)}</b>${m==='hold'?` (${best.kg}kg)`:''} · ${fmtDay(best.d)}${last&&last!==best?` · 지난번 ${hngFmt(last.sec)}`:''} · ${A.length}번 잼</p>`:`<p class="small muted" style="margin:10px 0 0">${m==='hold'?'양손에 같은 무게를 들고 서서, 놓기 직전까지 버텨요.':'팔을 쭉 펴고 매달린 순간 시작을 누르고, 내려오면 바로 눌러요.'}</p>`}
    ${ref}
    ${bars.length>=2?`<div class="hng-bars">${bars.map(x => { const v=m==='hold'?x.sec*x.kg:x.sec; return `<i style="height:${Math.max(6,v/mx*100).toFixed(0)}%" class="${x===best?'b':''}" title="${fmtDay(x.d)} ${hngFmt(x.sec)}"></i>`; }).join('')}</div>`:''}
    ${tip2?`<p class="small muted" style="margin:6px 0 0">${tip2}</p>`:''}${m==='l'||m==='r'?bal:''}</div>`; }
/* ---------- 심폐 체력 재기: 쿠퍼 12분 달리기(거리)·록포트 1.6km 걷기(시간·끝 심박)·쉬는 심박(Uth)으로 최대 산소 섭취량(VO2max) 어림. gym.vo2 [{id,d,k,v,raw}] 40, gym.vo2k ---------- */
const CFT_K=[['cooper','🏃 12분 달리기','12분 동안 평평한 곳(운동장 트랙이 좋아요)에서 최대한 멀리 달리거나 걸어요. 앱 달리기 기록이나 트랙 바퀴 수로 거리를 적어요.'],['rock','🚶 1.6km 빠르게 걷기','1.6km(트랙 4바퀴)를 뛰지 말고 최대한 빠르게 걸어요. 끝나자마자 15초 맥박×4로 심박을 적어요. 달리기가 부담될 때 좋아요.'],['uth','♥ 쉬는 심박으로','아침에 일어나 잰 쉬는 심박과 나이로 어림해요. 가장 덜 정확하지만 운동 없이 바로 알 수 있어요.']];
const CFT_N={m:[[33,37,42,46],[31,35,40,44],[29,33,37,42],[26,30,35,39],[22,26,31,35]],f:[[28,32,36,40],[26,30,34,38],[24,28,32,36],[21,25,29,33],[19,22,26,30]]};
const CFT_L=['낮음','조금 낮음','보통','좋음','아주 좋음'], CFT_C=['#FF453A','#FF9F0A','#8E8E93','#30D158','#0A84FF'];
const CFT={t0:0,iv:0};
function cftRow(){ const a=+settings.age||30, i=a<30?0:a<40?1:a<50?2:a<60?3:4; return CFT_N[settings.sex==='f'?'f':'m'][i]; }
function cftCat(v){ const r=cftRow(); let c=0; r.forEach(x => { if(v>=x) c++; }); return c; }
function cftRhr(){ try{ const r=rhrStat(); return r?Math.round(r.now7||r.last.bpm):0; }catch(e){ return 0; } }
function cftCalc(k){ const g=id => (document.getElementById(id)||{}).value||'';
  if(k==='cooper'){ const m=+g('cftM'); if(!(m>=800&&m<=5000)) return {err:'거리를 800~5000m 사이로 적어 주세요'}; return {v:(m-504.9)/44.73, raw:`${Math.round(m)}m`}; }
  if(k==='rock'){ const t=String(g('cftT')).trim(), mm=t.match(/^(\d{1,2})(?:[:.](\d{1,2}))?$/), hr=+g('cftHr'); if(!mm) return {err:'걸린 시간을 분:초로 적어 주세요 (예 14:30)'};
    const min=+mm[1]+(+(mm[2]||0))/60; if(!(min>=8&&min<=40)) return {err:'걸린 시간이 8~40분 사이여야 해요'}; if(!(hr>=60&&hr<=220)) return {err:'끝난 직후 심박을 60~220 사이로 적어 주세요'};
    const lb=(bodyKg()||+settings.weight||65)*2.2046, v=132.853-.0769*lb-.3877*(+settings.age||30)+6.315*(settings.sex==='f'?0:1)-3.2649*min-.1565*hr; return {v, raw:`${mm[1]}:${String(mm[2]||0).padStart(2,'0')} · ${hr}회`}; }
  const r=cftRhr(); if(!(r>=35&&r<=110)) return {err:'쉬는 심박 기록이 먼저 필요해요 (기록 탭 쉬는 심박 카드)'}; return {v:15.3*hrMax()/r, raw:`쉬는 심박 ${r}`}; }
function cftF(v){ return (Math.round(v*10)/10).toFixed(1); }
function cftCardHtml(){ const L=LS.get('vo2',[]), k=LS.get('vo2k','cooper'), K=CFT_K.find(x => x[0]===k)||CFT_K[0], last=L[L.length-1], first=L[0], row=cftRow(), run=!!CFT.t0;
  let top='';
  if(last){ const c=cftCat(last.v), nx=row[c], lo=Math.min(15,row[0]-8), hi=row[3]+10, P=v => Math.max(0,Math.min(100,(v-lo)/(hi-lo)*100));
    top=`<div class="cf-top"><div><b class="cf-v">${cftF(last.v)}</b><small> mL/kg/분</small></div><span class="cf-cat" style="background:${CFT_C[c]}33;color:${CFT_C[c]}">${CFT_L[c]}</span></div>
      <div class="cf-band">${[lo,...row].map((x,i) => `<i style="left:${P(x)}%;width:${P(i<4?row[i]:hi)-P(x)}%;background:${CFT_C[i]}"></i>`).join('')}<b style="left:${P(last.v)}%"></b></div>
      <div class="spread small muted"><span>${+settings.age||30}세 ${settings.sex==='f'?'여성':'남성'} 대략 기준${nx!=null?` · ${CFT_L[c+1]}까지 +${cftF(nx-last.v)}`:''}</span><span>${L.length>1?`처음보다 ${last.v-first.v>=0?'+':''}${cftF(last.v-first.v)}`:''}</span></div>`; }
  const mx=Math.max(...L.map(x => x.v),40);
  const hist=L.length>1?`<div class="cf-hist">${L.slice(-8).map(x => `<div title="${esc(x.raw||'')}"><i style="height:${Math.max(6,x.v/mx*56).toFixed(0)}px;background:${CFT_C[cftCat(x.v)]}"></i><small>${+x.d.slice(5,7)}/${+x.d.slice(8)}</small></div>`).join('')}</div>`:'';
  const form=k==='cooper'?`<div class="row"><input id="cftM" type="number" inputmode="numeric" placeholder="달린 거리 m (예 2400)" aria-label="12분 동안 간 거리"><button class="btn sm${run?' primary':''}" data-cfttm="1">${run?'■ 멈추기':'⏱ 12분 재기'}</button></div>${run?`<div class="cf-clk" id="cftClk">12:00</div>`:''}`
    :k==='rock'?`<div class="row"><input id="cftT" type="text" inputmode="decimal" placeholder="걸린 시간 (예 14:30)" aria-label="걸린 시간"><input id="cftHr" type="number" inputmode="numeric" placeholder="끝 심박" aria-label="끝난 직후 심박" style="max-width:110px"></div>`
    :`<p class="small" style="margin:4px 0">요즘 쉬는 심박 <b>${cftRhr()||'—'}</b>회 · 최대 심박 약 ${hrMax()}회</p>`;
  return `<div class="card cf-card"><h2>🫁 심폐 체력 재기 ${tip('최대 산소 섭취량(VO2max)은 심폐 체력을 가장 잘 보여 주는 숫자예요. 실험실 측정 대신 쉽게 어림하는 방법이라 ±10% 정도 오차가 있어요. 같은 방법으로 2~3달마다 재서 흐름을 보는 게 좋아요. 기준표는 대략적인 참고용이고 진단이 아니에요. 가슴 통증·어지러움이 있으면 바로 멈추고, 지병이 있으면 의사와 먼저 상의하세요.')}</h2>
    ${top||'<p class="small muted" style="margin:4px 0 8px">아직 잰 적이 없어요. 셋 중 편한 방법으로 한 번 재 보세요.</p>'}${hist}
    <div class="seg cf-seg">${CFT_K.map(x => `<button class="${x[0]===k?'on':''}" data-cftk="${x[0]}">${x[1]}</button>`).join('')}</div>
    <p class="small muted" style="margin:6px 0">${K[2]}</p>${form}
    <div class="row" style="margin-top:6px"><button class="btn sm primary" data-cftsave="1">결과 저장</button></div>
    ${L.length?`<details class="cf-list"><summary class="small">지난 기록 ${L.length}</summary>${L.slice().reverse().map(x => `<div class="spread small"><span>${fmtDay(x.d)} · ${(CFT_K.find(y => y[0]===x.k)||['','',''])[1]} · ${esc(x.raw||'')}</span><span><b>${cftF(x.v)}</b> <button class="btn sm ghost" data-cftx="${x.id}">✕</button></span></div>`).join('')}</details>`:''}</div>`; }
function cftRedraw(){ const el=document.querySelector('.cf-card'); if(!el) return; const op=el.querySelector('details[open]'); const w=document.createElement('div'); w.innerHTML=cftCardHtml(); const n=w.firstElementChild; if(op&&n.querySelector('details')) n.querySelector('details').open=true; el.replaceWith(n); }
function cftTick(){ const c=document.getElementById('cftClk'), left=Math.max(0,720-(Date.now()-CFT.t0)/1000);
  if(c) c.textContent=`${Math.floor(left/60)}:${String(Math.floor(left%60)).padStart(2,'0')}`;
  if(left<=0){ clearInterval(CFT.iv); CFT.t0=0; try{ navigator.vibrate&&navigator.vibrate([300,150,300]); }catch(e){} toast('12분 끝! 간 거리를 적어 주세요'); cftRedraw(); } }
document.addEventListener('click', ev => { const t=ev.target;
  const kb=t.closest('[data-cftk]'); if(kb){ LS.set('vo2k', kb.dataset.cftk); return cftRedraw(); }
  if(t.closest('[data-cfttm]')){ if(CFT.t0){ clearInterval(CFT.iv); CFT.t0=0; return cftRedraw(); } CFT.t0=Date.now(); cftRedraw(); CFT.iv=setInterval(cftTick, 500); return; }
  if(t.closest('[data-cftsave]')){ const k=LS.get('vo2k','cooper'), r=cftCalc(k); if(r.err) return toast(r.err); if(!(r.v>=10&&r.v<=90)) return toast('계산 값이 너무 벗어나요. 숫자를 다시 확인해 주세요');
    const L=LS.get('vo2',[]), prev=L[L.length-1]; L.push({id:uid(), d:today(), k, v:Math.round(r.v*10)/10, raw:r.raw}); LS.set('vo2', L.slice(-40));
    if(CFT.t0){ clearInterval(CFT.iv); CFT.t0=0; } cftRedraw(); return toast(prev&&r.v>prev.v?`심폐 체력 ${cftF(r.v)} · 지난번보다 +${cftF(r.v-prev.v)} 👏`:`심폐 체력 ${cftF(r.v)} 저장했어요`); }
  const x=t.closest('[data-cftx]'); if(x){ if(!x.classList.contains('arm')){ x.classList.add('arm'); x.textContent='지우기?'; return setTimeout(() => { x.classList.remove('arm'); x.textContent='✕'; }, 2500); }
    LS.set('vo2', LS.get('vo2',[]).filter(r => r.id!==x.dataset.cftx)); cftRedraw(); } });
window.__cft={cftCalc, cftCat, cftRow, cftCardHtml, CFT};
function hngRedraw(){ const el=document.querySelector('.hng-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=hngCardHtml(); el.replaceWith(w.firstElementChild); }
function hngStop(save){ const sec=HNG.t0?(performance.now()-HNG.t0)/1000:0; clearInterval(HNG.iv); HNG.t0=0; HNG.iv=0;
  if(save){ if(sec<2){ toast('2초가 안 돼서 저장하지 않았어요'); } else { const C=hngSt(), prev=hngBest(C.list,C.m), r={id:Date.now().toString(36)+Math.random().toString(36).slice(2,5), d:today(), m:C.m, sec:Math.round(sec*10)/10}; if(C.m==='hold') r.kg=C.kg;
    C.list.push(r); C.list=C.list.slice(-200); LS.set('hang', C); const nb=prev && (C.m==='hold'?r.sec*r.kg>prev.sec*prev.kg:r.sec>prev.sec);
    toast(nb?`🏆 새 최고! ${hngFmt(r.sec)}`:`${hngFmt(r.sec)} 저장했어요`); if(nb){ try{ navigator.vibrate && navigator.vibrate([60,40,60]); }catch(e){} } } }
  hngRedraw(); }
document.addEventListener('click', ev => { const t=ev.target; let b;
  if((b=t.closest('[data-hngm]'))){ if(HNG.t0) return; const C=hngSt(); C.m=b.dataset.hngm; LS.set('hang', C); return hngRedraw(); }
  if((b=t.closest('[data-hngkg]'))){ const C=hngSt(); C.kg=Math.max(1, Math.min(40, C.kg+(+b.dataset.hngkg))); LS.set('hang', C); return hngRedraw(); }
  if(t.closest('[data-hngst]')){ HNG.t0=performance.now(); clearInterval(HNG.iv); HNG.iv=setInterval(() => { const c=document.getElementById('hngClock'); if(!c){ clearInterval(HNG.iv); HNG.iv=0; HNG.t0=0; return; } c.textContent=hngFmt((performance.now()-HNG.t0)/1000); }, 100); return hngRedraw(); }
  if(t.closest('[data-hngend]')) return hngStop(true);
  if(t.closest('[data-hngx]')) return hngStop(false); });
window.__hng={st:hngSt, best:hngBest, lv:hngLv, html:hngCardHtml, stop:hngStop, H:HNG};
function bindFit(v){ const b=$('#ftAdd',v); if(b) b.onclick=fitSheet; $$('.ft-card [data-move]',v).forEach(x => x.onclick = () => openMove(x.dataset.move)); }

/* ---------- 6주 도전 프로그램: 처음 최대 기록에 맞춰 주 3번 × 6주 세트를 짜 줘요. gym.chal {id, base, start, done:[날짜], maxes:[{d,v}]}, 끝낸 것 gym.chalDone ---------- */
const CHAL={
  pushup:{n:'푸시업 50개', k:'pushup', goal:50, u:'회', ico:'💪', d:'쉬지 않고 50개', min:3},
  squat:{n:'스쿼트 100개', k:'squat', goal:100, u:'회', ico:'🦵', d:'쉬지 않고 100개', min:8},
  plank:{n:'플랭크 3분', k:'plank', goal:180, u:'초', ico:'🧱', d:'3분 버티기', min:15},
  pullup:{n:'턱걸이 10개', k:'pullup', goal:10, u:'회', ico:'🧗', d:'반동 없이 10개', min:1, tier:1},
};
// 주차별 세트 비율(마지막 세트는 '할 수 있는 만큼', 최소 비율 표시)
const CH_W=[[.5,.6,.5,.5,.6],[.6,.7,.6,.55,.7],[.65,.75,.65,.6,.8],[.7,.8,.7,.65,.85],[.75,.85,.75,.7,.9],[.8,.9,.8,.75,1]];
function chalNow(){ const c=LS.get('chal',null); if(!c||!CHAL[c.id]) return null; const P=CHAL[c.id], n=c.done.length, wk=Math.min(5, Math.floor(n/3)), cur=(c.maxes[c.maxes.length-1]||{}).v||c.base;
  const b=Math.max(c.base, cur*.9), grow=1+.05*wk, sets=CH_W[wk].map((r,i) => Math.max(P.k==='plank'?10:1, Math.round(b*grow*r))); return {c, P, n, wk, sets, cur, total:18, doneToday:c.done.includes(today())}; }
function chalCardHtml(){ const x=chalNow(), fin=LS.get('chalDone',[]);
  if(!x) return `<div class="card ch-card"><h2>6주 도전 ${tip('처음에 한 번 최대 기록을 재면 그에 맞춰 주 3번, 6주 동안 세트를 짜 줘요. 매번 마지막 세트는 할 수 있는 만큼 하고, 그 기록으로 다음 주가 조금씩 올라가요.')}</h2>
    <div class="ch-pick">${Object.entries(CHAL).filter(([,p]) => EXK[p.k] && EXK[p.k].t<=settings.tier).map(([id,p]) => `<button class="ch-b" data-chal="${id}"><span>${p.ico}</span><b>${p.n}</b><small>${p.d}${fin.some(f => f.id===id)?' · 완주 ✓':''}</small></button>`).join('')}</div></div>`;
  const {c,P,n,wk,sets,cur,doneToday}=x, pct=Math.min(100, cur/P.goal*100), last=c.done[c.done.length-1], gap=last?Math.round((parseYmd(today())-parseYmd(last))/864e5):9;
  return `<div class="card ch-card"><div class="spread"><h2>${P.ico} ${P.n} 도전</h2><button class="btn sm ghost" id="chQuit" data-tip="도전을 그만두고 다른 도전을 고를 수 있어요.">그만두기</button></div>
    <div class="ch-prog"><div class="ch-bar"><i style="width:${pct}%"></i></div><small>지금 최고 <b>${cur}${P.u}</b> / 목표 ${P.goal}${P.u} · ${wk+1}주차 ${n%3+1}번째 (${n}/18)</small></div>
    <div class="ch-sets">${sets.map((r,i) => `<span class="${i===4?'max':''}">${i===4?`${r}${P.u}+`:r+P.u}</span>`).join('')}</div>
    <p class="small muted" style="margin:6px 0 10px">${doneToday?'오늘 도전은 끝냈어요. 하루 쉬고 다음에 이어 가요.':gap<1?'':'세트 사이 1분 쉬어요. 마지막 세트는 할 수 있는 만큼.'}</p>
    ${doneToday?'':`<button class="btn primary" id="chGo">${ico('play')}오늘 도전 하기</button>`}</div>`; }
function chalStart(id){ const P=CHAL[id], e=EXK[P.k];
  openSheet(`<h2>${P.ico} ${P.n} 도전</h2><p class="sub">먼저 지금 최대 기록을 재요. ${P.u==='초'?'바른 자세로 버틸 수 있는 만큼':'바른 자세로 쉬지 않고 할 수 있는 만큼'} 한 다음 적어 주세요.</p>
    <label class="f"><span class="lt">${esc(e?e.n:P.n)} 최대 (${P.u})</span><input id="chBase" type="number" inputmode="numeric" min="${P.min}" max="${P.goal*2}"></label>
    <p class="small muted">${DEMO.has(P.k)?'동작 화면에서 3D 시범을 먼저 볼 수 있어요. ':''}목표에 이미 가까우면 더 높은 도전을 골라도 좋아요.</p>
    <div class="foot"><button class="btn ghost" id="chX">닫기</button>${DEMO.has(P.k)?`<button class="btn" id="chDemo">${ico('moves')}시범 보기</button>`:''}<button class="btn primary" id="chOk">${ico('check')}시작</button></div>`, sh => {
    $('#chX',sh).onclick=closeSheet; $('#chDemo',sh) && ($('#chDemo',sh).onclick=() => { closeSheet(); openMove(P.k); });
    $('#chOk',sh).onclick=() => { const v=Math.round(+$('#chBase',sh).value); if(!(v>=P.min)) return toast(`${P.min}${P.u} 이상 적어 주세요. 아직 어렵다면 더 쉬운 동작부터 해 봐요`); if(v>=P.goal) return toast('이미 목표를 넘었어요! 다른 도전을 골라 보세요');
      LS.set('chal', {id, base:v, start:today(), done:[], maxes:[{d:today(), v}]}); closeSheet(); render(); toast(`${P.n} 도전을 시작했어요`); }; }); }
function chalRun(){ const x=chalNow(); if(!x) return; const {c,P,sets}=x, e=EXK[P.k], st={i:0, t0:Date.now(), rest:0, iv:null, got:[]};
  openSheet(`<h2>${P.ico} ${P.n} · ${x.wk+1}주차</h2><p class="sub" id="chSub"></p><div class="ch-run" id="chRun"></div><div class="ch-big" id="chBig"></div>
    <label class="f" id="chMaxW" hidden><span class="lt">마지막 세트 기록 (${P.u})</span><input id="chMax" type="number" inputmode="numeric" min="0" max="${P.goal*3}"></label>
    <div class="foot"><button class="btn ghost" id="chX">닫기</button><button class="btn primary" id="chNext"></button></div>`, sh => {
    const draw=() => { $('#chRun',sh).innerHTML=sets.map((r,i) => `<span class="${i<st.i?'ok':i===st.i?'cur':''}">${i===4?r+'+':r}</span>`).join('');
      const last=st.i===4; $('#chMaxW',sh).hidden=!last||st.rest>0; if(last&&st.rest<=0) $('#chMax',sh).placeholder=`${sets[4]} 이상이면 좋아요`;
      if(st.rest>0){ $('#chBig',sh).innerHTML=`<b>${st.rest}</b><small>초 쉬기</small>`; $('#chSub',sh).textContent=`다음 ${st.i+1}세트: ${sets[st.i]}${P.u}${st.i===4?' 이상, 할 수 있는 만큼':''}`; $('#chNext',sh).textContent='바로 시작'; }
      else { $('#chBig',sh).innerHTML=`<b>${sets[st.i]}${st.i===4?'+':''}</b><small>${P.u} · ${st.i+1}/5세트</small>`; $('#chSub',sh).textContent=st.i===4?'마지막 세트! 할 수 있는 만큼 하고 기록을 적어요':`${esc(e?e.n:P.n)} ${sets[st.i]}${P.u} 한 다음 눌러요`; $('#chNext',sh).textContent=st.i===4?'저장':'세트 끝'; } };
    const tick=() => { st.rest--; if(st.rest<=0){ clearInterval(st.iv); st.iv=null; navigator.vibrate&&navigator.vibrate([60,40,60]); } draw(); };
    $('#chX',sh).onclick=() => { clearInterval(st.iv); closeSheet(); };
    $('#chNext',sh).onclick=() => { if(st.rest>0){ clearInterval(st.iv); st.iv=null; st.rest=0; return draw(); }
      if(st.i<4){ st.got.push(sets[st.i]); st.i++; st.rest=60; st.iv=setInterval(tick, 1000); return draw(); }
      const mx=Math.round(+$('#chMax',sh).value); if(!(mx>=0)||$('#chMax',sh).value==='') return toast('마지막 세트 기록을 적어 주세요'); st.got.push(mx); clearInterval(st.iv);
      const now=Date.now(), min=Math.max(1, Math.round((now-st.t0)/60000)), item={k:P.k, sets:st.got.map(r => ({kg:'', reps:String(r), done:true}))};
      S.logs.push({id:uid(), date:today(), type:'chal', name:`${P.n} 도전 ${x.wk+1}주차`, start:st.t0, end:now, dur:min, vol:0, kcal:Math.round(((e&&e.met)||4)*bw()*min/60), items:[item]}); saveLogs(); syncLink();
      c.done.push(today()); const best=Math.max(...c.maxes.map(m => m.v)); if(mx>best) c.maxes.push({d:today(), v:mx});
      let msg=mx>best?`새 최고 ${mx}${P.u}!`:`오늘 ${mx}${P.u}`;
      if(mx>=P.goal){ const F=LS.get('chalDone',[]); F.push({id:c.id, d:today(), base:c.base, v:mx}); LS.set('chalDone', F); LS.set('chal', null); msg=`🎉 목표 ${P.goal}${P.u} 달성! 도전 완주`; }
      else if(c.done.length>=18){ LS.set('chal', {...c, done:c.done.slice(-3), base:Math.max(c.base, mx)}); msg+=' · 6주가 끝났어요. 지금 기록으로 마지막 주를 한 번 더 이어 가요'; }
      else LS.set('chal', c);
      closeSheet(); render(); gymBadges(); toast(msg, 4000); };
    draw(); }); }
function bindChal(v){ $$('[data-chal]',v).forEach(b => b.onclick=() => chalStart(b.dataset.chal)); const g=$('#chGo',v); if(g) g.onclick=chalRun;
  const q=$('#chQuit',v); if(q) q.onclick=() => { if(q.dataset.sure){ LS.set('chal', null); render(); toast('도전을 그만뒀어요'); } else { q.dataset.sure=1; q.textContent='한 번 더 누르면 그만둬요'; } }; }

/* ---------- 여행 모드: 며칠 동안 기구 없이(호텔 방) 또는 호텔 헬스장 기구로만 오늘의 운동을 짜요. settings.away {kind:'room'|'gym', until} ---------- */
const AWAY={room:{n:'호텔 방', ico:'🧳', d:'맨몸 동작만 (매트 정도)'}, gym:{n:'호텔 헬스장', ico:'🏨', d:'덤벨·러닝머신·자전거 정도'}};
const AWAY_GEAR=new Set('pullup negpull kbswing goblet'.split(' ')), AWAY_NOGYM=new Set('legcurl legext kneeraise chestpress hipkick'.split(' '));
function awayNow(){ const a=settings.away; if(!a||!AWAY[a.kind]) return null; if(a.until<today()){ delete settings.away; saveSettings(); return null; } return a; }
function tierOK(e){ if(e&&e.mine&&(!e.auto||e.hide)) return false; const a=awayNow(); if(!a) return e.t<=settings.tier;
  return a.kind==='room' ? e.t===0 && !e.w && !AWAY_GEAR.has(e.k) : e.t<=2 && !BAR_MOVES.has(e.k) && !AWAY_NOGYM.has(e.k); }
function awayHtml(){ const a=awayNow();
  if(!a) return `<div class="cond away"><span class="small muted">여행 중 ${tip('출장·여행 중에는 집 기구가 없죠. 며칠 동안 호텔 방(맨몸) 또는 호텔 헬스장 기구로만 오늘의 운동을 짜요. 날짜가 지나면 저절로 원래대로 돌아와요.')}</span><div class="chips"><button class="chip" data-away="room">🧳 호텔 방</button><button class="chip" data-away="gym">🏨 호텔 헬스장</button></div></div>`;
  const left=Math.round((parseYmd(a.until)-parseYmd(today()))/864e5);
  return `<div class="away-on"><span>${AWAY[a.kind].ico} <b>${AWAY[a.kind].n}</b> 모드 · ${left?`${parseYmd(a.until).getMonth()+1}/${parseYmd(a.until).getDate()}까지 (${left+1}일)`:'오늘까지'} · ${AWAY[a.kind].d}</span><button class="btn sm ghost" id="awayOff">집으로</button></div>`; }
function awaySheet(kind){ const A=AWAY[kind];
  openSheet(`<h2>${A.ico} ${A.n} 모드</h2><p class="sub">${A.d}로 오늘의 운동을 다시 짜요. 며칠 동안 쓸까요?</p>
    <div class="chips" id="awD" style="flex-wrap:wrap;gap:8px">${[1,2,3,5,7,14].map(n => `<button class="chip ${n===3?'on':''}" data-n="${n}">${n===1?'오늘만':n+'일'}</button>`).join('')}</div>
    <div class="foot"><button class="btn ghost" id="awX">닫기</button><button class="btn primary" id="awOk">${ico('check')}켜기</button></div>`, sh => {
    let n=3; $$('#awD [data-n]',sh).forEach(b => b.onclick=() => { n=+b.dataset.n; $$('#awD .chip',sh).forEach(x => x.classList.toggle('on', x===b)); });
    $('#awX',sh).onclick=closeSheet;
    $('#awOk',sh).onclick=() => { settings.away={kind, until:addDays(today(), n-1)}; saveSettings(); LS.set('awayN', (LS.get('awayN',0)||0)+1); closeSheet(); render(); toast(`${A.n} 동작으로 오늘의 운동을 다시 짰어요`); }; }); }
function bindAway(v){ $$('[data-away]',v).forEach(b => b.onclick=() => awaySheet(b.dataset.away)); const o=$('#awayOff',v); if(o) o.onclick=() => { delete settings.away; saveSettings(); render(); toast('집 기구로 돌아왔어요'); }; }

/* ---------- 목표 몸무게: settings.wGoal {kg, from, start}. 최근 28일 직선 추세로 도달 예상일, 주당 변화가 안전 범위(몸무게의 0.25~1%)인지 ---------- */
function wTrend(days=28){ const t=today(), W=(S.weights||[]).filter(w => w.date>=addDays(t,-days)); if(W.length<3) return null;
  const xs=W.map(w => (parseYmd(w.date)-parseYmd(t))/864e5), ys=W.map(w => +w.kg), mx=xs.reduce((a,b) => a+b,0)/xs.length, my=ys.reduce((a,b) => a+b,0)/ys.length, sxx=xs.reduce((s,x) => s+(x-mx)**2,0);
  if(!(sxx>0) || xs[xs.length-1]-xs[0]<7) return null; const k=xs.reduce((s,x,i) => s+(x-mx)*(ys[i]-my),0)/sxx; return {perWeek:k*7, now:my+k*(0-mx)}; }
function wgoalHtml(){ const g=settings.wGoal, last=S.weights[S.weights.length-1];
  if(!g) return `<div class="wg-none"><span class="small muted">목표 몸무게를 정하면 지금 빠르기로 언제쯤 닿을지 알려 줘요.</span><button class="btn sm" id="wgSet">${ico('plus')}목표 정하기</button></div>`;
  const tr=wTrend(), cur=tr?tr.now:(last?+last.kg:+settings.weight), dir=Math.sign(g.kg-g.from)||-1, left=(g.kg-cur)*dir, done=(cur-g.from)*dir, tot=Math.abs(g.kg-g.from)||1, pct=Math.max(0,Math.min(100,done/tot*100));
  const wk=tr?tr.perWeek:null, rate=wk!=null?wk*dir:null, safeHi=cur*.01, safeLo=cur*.0025;
  let eta='', note='';
  if(left<=0.1) note='🎉 목표에 닿았어요! 이제 유지하거나 새 목표를 정해 봐요.';
  else if(rate==null) note='3번 넘게, 1주 이상 적으면 도달 예상일을 계산해요.';
  else if(rate<=0.02) note=dir<0?'최근 4주는 거의 그대로이거나 늘었어요. 식단 탭 열량 수지를 함께 봐요.':'최근 4주는 거의 그대로이거나 줄었어요. 조금 더 먹어 봐요.';
  else { const d=Math.ceil(left/rate*7); eta=addDays(today(), d); note=dir<0&&rate>safeHi?'빠르게 빠지고 있어요. 근육을 지키려면 주에 몸무게의 1% 안쪽이 좋아요.':rate<safeLo?'천천히 가고 있어요. 꾸준히 하면 닿아요.':'알맞은 빠르기예요.'; }
  return `<div class="wg"><div class="spread"><b>목표 ${g.kg}kg</b><button class="btn sm ghost" id="wgSet">바꾸기</button></div>
    <div class="wg-bar"><i style="width:${pct}%"></i></div>
    <div class="wg-row"><span>시작 ${g.from}kg</span><span>지금 ${cur.toFixed(1)}kg${tr?' (추세)':''}</span><span>${left>0.1?`${left.toFixed(1)}kg 남음`:'도착'}</span></div>
    <p class="small" style="margin:6px 0 0">${wk!=null?`최근 4주 주당 ${wk>0?'+':''}${wk.toFixed(2)}kg · `:''}${eta?`이대로면 <b>${parseYmd(eta).getFullYear()!==parseYmd(today()).getFullYear()?parseYmd(eta).getFullYear()+'년 ':''}${parseYmd(eta).getMonth()+1}월 ${parseYmd(eta).getDate()}일</b>쯤 · `:''}${note}</p></div>`; }
function wgoalSheet(){ const last=S.weights[S.weights.length-1], tr=wTrend(), cur=tr?Math.round(tr.now*10)/10:last?+last.kg:+settings.weight, g=settings.wGoal;
  openSheet(`<h2>목표 몸무게</h2><p class="sub">지금 ${cur}kg 기준이에요. 빼는 목표라면 한 주에 몸무게의 0.5~1%(약 ${(cur*.005).toFixed(1)}~${(cur*.01).toFixed(1)}kg)가 알맞아요.</p>
    <label class="f"><span class="lt">목표 (kg)</span><input id="wgKg" type="number" step="0.1" inputmode="decimal" min="30" max="250" value="${g?g.kg:''}" placeholder="${(cur*.95).toFixed(1)}"></label>
    <div class="foot">${g?'<button class="btn ghost" id="wgDel">목표 지우기</button>':''}<button class="btn ghost" id="wgX">닫기</button><button class="btn primary" id="wgOk">${ico('check')}저장</button></div>`, sh => {
    $('#wgX',sh).onclick=closeSheet; $('#wgDel',sh) && ($('#wgDel',sh).onclick=() => { delete settings.wGoal; saveSettings(); closeSheet(); renderFood(); });
    $('#wgOk',sh).onclick=() => { const kg=parseFloat($('#wgKg',sh).value); if(!(kg>=30&&kg<=250)) return toast('목표를 kg으로 적어 주세요'); if(Math.abs(kg-cur)<0.3) return toast('지금 몸무게와 거의 같아요');
      settings.wGoal={kg:Math.round(kg*10)/10, from:g&&Math.sign(g.kg-g.from)===Math.sign(kg-cur)?g.from:cur, start:g?g.start:today()}; saveSettings(); closeSheet(); renderFood(); toast('목표 몸무게를 정했어요'); }; }); }
function bindWgoal(v){ const b=$('#wgSet',v); if(b) b.onclick=wgoalSheet; }
/* ---------- 호흡 코치: 원이 커지고 작아지는 박자에 맞춰 숨쉬기 (기기에만 저장 gym.breath) ---------- */
const BR={
  box:{n:'박스 호흡', ico:'🧘', d:'운동 전 집중·긴장 풀기', P:[['들이쉬기',4,1],['참기',4,1],['내쉬기',4,0],['참기',4,0]]},
  calm:{n:'4-7-8 호흡', ico:'🌙', d:'자기 전·마음 가라앉히기', P:[['들이쉬기',4,1],['참기',7,1],['내쉬기',8,0]]},
  rec:{n:'회복 호흡', ico:'💚', d:'운동 뒤 심박 내리기', P:[['들이쉬기',4,1],['내쉬기',6,0]]}};
function brWeek(){ const b=LS.get('breath',{days:{}}), d0=addDays(today(),-6); return Object.entries(b.days||{}).filter(([d]) => d>=d0).reduce((a,[,m]) => a+m,0); }
/* ---------- 운동 음악 템포: 곡 빠르기(BPM)를 손가락으로 두드려 재고 모아 두면 오늘 운동 시간에 맞춰 준비→본 운동→마무리 순서로 곡을 골라 줘요. gym.songs [{id,t,bpm,min}] 60곡 ---------- */
const SG_PH=[['warm','준비',95,120,.15],['main','본 운동',120,150,.75],['cool','마무리',60,95,.10]];
let SG_TAPS=[], SG_T=0;
function sgCat(b){ return b<95?'cool':b<120?'warm':'main'; }
function sgMix(min, run){ const L=LS.get('songs',[]); if(!L.length) return null; const used=new Set(), out=[];
  SG_PH.forEach(([k,n,lo,hi,f]) => { let need=Math.max(3, min*f), got=0; const want=run&&k==='main'?[160,185]:[lo,hi];
    const pool=L.filter(x => !used.has(x.id) && ((x.bpm>=want[0]&&x.bpm<want[1]) || (run&&k==='main'&&x.bpm*2>=want[0]&&x.bpm*2<want[1]))).sort((a,b) => k==='cool'?b.bpm-a.bpm:a.bpm-b.bpm);
    const ph={k,n,lo:want[0],hi:want[1],need:Math.round(need),list:[]}; for(const x of pool){ if(got>=need) break; used.add(x.id); ph.list.push(x); got+=x.min||3.5; } ph.got=Math.round(got); out.push(ph); });
  return out; }
function sgInner(plan, type, tsp){ const L=LS.get('songs',[]), run=(tsp||[]).includes('run'), min=type&&plan?plan.min:run?30:20, M=sgMix(min, run);
  const bpm=SG_TAPS.length>=4?Math.round(60000/sgMed()):0;
  return `<div class="spread"><h2>🎵 운동 음악 템포 ${tip('곡을 틀고 박자에 맞춰 "두드리기"를 8번쯤 누르면 BPM을 재요. 준비 운동은 95~120, 근력·본 운동은 120~150, 마무리는 95 아래가 잘 맞아요. 러닝 날은 1분 걸음 수(160~185)에 맞는 곡이나 그 절반 빠르기 곡을 골라요. 곡 목록은 이 기기에만 저장돼요.')}</h2><span class="small muted">${L.length}곡</span></div>
    <div class="sg-tap"><button class="btn" data-sgtap>👆 두드리기</button><div class="sg-bpm"><b>${bpm||'—'}</b><small>${SG_TAPS.length?`${SG_TAPS.length}번 누름`:'BPM'}</small></div></div>
    <div class="row" style="gap:6px;margin-top:8px"><input type="text" id="sgT" maxlength="30" placeholder="곡 이름" style="flex:1;min-width:0" aria-label="곡 이름"><input type="number" id="sgB" min="50" max="220" placeholder="BPM" value="${bpm||''}" style="width:70px" aria-label="BPM"><input type="number" id="sgM" min="1" max="15" step="0.5" placeholder="분" value="3.5" style="width:58px" aria-label="길이(분)"><button class="btn sm" data-sgadd>담기</button></div>
    ${M?`<div class="sg-mix"><div class="small" style="margin:10px 0 4px"><b>오늘 ${min}분 ${run&&!(type&&plan)?'러닝':'운동'} 순서</b></div>${M.map(p => `<div class="sg-ph sg-${p.k}"><div class="spread small"><b>${p.n}</b><span class="muted">${p.lo}~${p.hi} BPM · ${p.got}/${p.need}분</span></div>${p.list.length?p.list.map(x => `<div class="sg-it"><span>${esc(x.t)}</span><small>${x.bpm} BPM · ${x.min}분</small><i data-sgdel="${x.id}" role="button" aria-label="${esc(x.t)} 빼기">✕</i></div>`).join(''):`<div class="small muted" style="padding:4px 0">맞는 곡이 없어요. <a href="https://www.youtube.com/results?search_query=${encodeURIComponent(`운동 음악 ${Math.round((p.lo+p.hi)/2)} BPM`)}" target="_blank" rel="noopener">${Math.round((p.lo+p.hi)/2)} BPM 곡 찾아보기</a></div>`}</div>`).join('')}</div>`
      :'<p class="small muted" style="margin:8px 0 0">좋아하는 운동 곡의 빠르기를 재서 담아 두면, 오늘 운동 시간에 맞춰 순서를 짜 드려요.</p>'}
    ${L.length?`<details class="sg-all"><summary class="small">담은 곡 모두 보기</summary>${L.slice().sort((a,b) => a.bpm-b.bpm).map(x => `<div class="sg-it"><span>${esc(x.t)}</span><small>${x.bpm} BPM · ${({warm:'준비',main:'본 운동',cool:'마무리'})[sgCat(x.bpm)]}</small><i data-sgdel="${x.id}" role="button" aria-label="${esc(x.t)} 빼기">✕</i></div>`).join('')}</details>`:''}`; }
function sgMed(){ const d=SG_TAPS.slice(1).map((t,i) => t-SG_TAPS[i]).sort((a,b) => a-b); return d[Math.floor(d.length/2)]||500; }
let SG_ARGS=null;
function sgCardHtml(plan, type, tsp){ SG_ARGS=[plan,type,tsp]; return `<div class="card sg-card" id="sgCard">${sgInner(plan,type,tsp)}</div>`; }
function sgRedraw(keep){ const el=document.getElementById('sgCard'); if(!el||!SG_ARGS) return; const v={t:($('#sgT')||{}).value, m:($('#sgM')||{}).value}; el.innerHTML=sgInner(...SG_ARGS); if(keep){ if(v.t) $('#sgT').value=v.t; if(v.m) $('#sgM').value=v.m; } }
document.addEventListener('click', ev => { const tp=ev.target.closest('[data-sgtap]'), ad=ev.target.closest('[data-sgadd]'), dl=ev.target.closest('[data-sgdel]'); if(!tp && !ad && !dl) return;
  if(tp){ const now=performance.now(); if(now-SG_T>2000) SG_TAPS=[]; SG_T=now; SG_TAPS.push(now); if(SG_TAPS.length>16) SG_TAPS.shift(); if(navigator.vibrate) try{ navigator.vibrate(10); }catch(e){}
    const b=document.querySelector('.sg-bpm'); if(b){ const bpm=SG_TAPS.length>=4?Math.round(60000/sgMed()):0; b.innerHTML=`<b>${bpm||'—'}</b><small>${SG_TAPS.length}번 누름</small>`; if(bpm){ const i=document.getElementById('sgB'); if(i) i.value=bpm; } } return; }
  const L=LS.get('songs',[]);
  if(ad){ const t=($('#sgT').value||'').trim().slice(0,30), bpm=Math.round(+$('#sgB').value||0), min=Math.min(15, Math.max(1, +$('#sgM').value||3.5)); if(!t){ toast('곡 이름을 적어 주세요'); return; } if(bpm<50||bpm>220){ toast('BPM을 재거나 50~220 사이로 적어 주세요'); return; }
    if(L.length>=60){ toast('곡은 60개까지 담을 수 있어요'); return; } const ex=L.find(x => x.t===t); if(ex){ ex.bpm=bpm; ex.min=min; } else L.push({id:'s'+Date.now().toString(36), t, bpm, min}); LS.set('songs', L); SG_TAPS=[]; toast(`"${t}" ${bpm} BPM · ${({warm:'준비',main:'본 운동',cool:'마무리'})[sgCat(bpm)]}에 담았어요`); sgRedraw(false); return; }
  if(dl){ LS.set('songs', L.filter(x => x.id!==dl.dataset.sgdel)); sgRedraw(true); } });
window.__sg={mix:sgMix, cat:sgCat};
/* ---------- 운동 상식 한 줄: 흔한 오해 30가지를 하루 하나씩(날짜 순환), 다음·이전으로 넘겨 보고 "알았어요"로 읽은 수 세기. gym.myth {seen:[i],i} ---------- */
const MYTH=[
 ['근육통이 있어야 운동이 잘된 거다','근육통은 새 동작이나 낯선 강도에서 잘 생길 뿐, 효과와 꼭 비례하지 않아요. 기록(무게·횟수)이 느는지가 더 좋은 지표예요.'],
 ['뱃살은 윗몸일으키기로 뺀다','특정 부위만 살을 빼는 건 어려워요. 체지방은 몸 전체에서 줄어요. 식단과 전신 운동이 먼저예요.'],
 ['여성이 무게를 들면 몸이 우락부락해진다','근육이 크게 자라려면 오랜 기간 많은 운동량과 식사가 필요해요. 근력 운동은 탄탄함과 뼈 건강에 좋아요.'],
 ['운동 전에 오래 정적 스트레칭을 해야 한다','운동 직전엔 가볍게 몸을 데우는 동적 준비 운동이 더 맞아요. 오래 버티는 스트레칭은 운동 뒤나 따로 하는 게 좋아요.'],
 ['땀을 많이 흘릴수록 살이 빠진다','땀은 체온을 식히는 물이에요. 빠진 무게는 물을 마시면 돌아와요. 열량 수지가 살을 결정해요.'],
 ['매일 같은 부위를 해야 빨리 는다','근육은 쉬는 동안 회복하며 자라요. 같은 부위는 보통 48시간쯤 쉬어 주는 게 좋아요.'],
 ['유산소를 하면 근육이 다 빠진다','적당한 유산소는 근력 운동과 함께 해도 괜찮아요. 단백질과 근력 운동을 이어 가면 근육은 지킬 수 있어요.'],
 ['단백질은 운동 직후 30분 안에 꼭 먹어야 한다','하루 전체 단백질 양이 더 중요해요. 끼니마다 나눠 먹으면 충분하고, 시간 창은 생각보다 넓어요.'],
 ['가벼운 무게로는 근육이 안 큰다','힘들 때까지(실패에 가깝게) 하면 가벼운 무게로 많이 해도 근육은 자라요. 다만 힘을 키우려면 무거운 무게가 필요해요.'],
 ['스쿼트할 때 무릎이 발끝을 넘으면 안 된다','발목이 굽혀지면 무릎은 자연스럽게 앞으로 나가요. 발 전체로 바닥을 누르고 무릎이 발 방향을 따르는 게 더 중요해요.'],
 ['나이가 들면 근력 운동은 위험하다','알맞게 시작하면 나이 들수록 근력 운동이 더 중요해요. 넘어짐을 막고 뼈와 혈당 관리에 도움이 돼요.'],
 ['많이 할수록 무조건 좋다','회복할 수 있는 만큼이 알맞은 양이에요. 잠·컨디션이 나쁜데 운동량만 늘리면 다치기 쉬워요.'],
 ['공복 유산소가 지방을 훨씬 많이 태운다','하루 전체로 보면 공복 여부보다 총 열량과 꾸준함이 더 중요해요. 편한 때에 하면 돼요.'],
 ['근육이 지방으로 바뀐다','근육과 지방은 다른 조직이라 서로 바뀌지 않아요. 운동을 쉬면 근육은 줄고, 먹는 양이 그대로면 지방이 늘 수 있을 뿐이에요.'],
 ['플랭크는 오래 버틸수록 좋다','바른 자세를 지킬 수 있는 시간까지가 의미 있어요. 허리가 처지면 멈추고, 짧게 여러 번이 더 나아요.'],
 ['운동하면 마음껏 먹어도 된다','30분 운동으로 쓰는 열량은 밥 한 공기 정도일 때가 많아요. 운동과 식단은 함께 가야 해요.'],
 ['숨은 참고 들어야 힘이 세진다','아주 무거운 한두 번이 아니라면 내리면서 들이쉬고 힘줄 때 내쉬는 게 안전해요. 혈압이 높다면 숨 참기는 피하세요.'],
 ['체중계 숫자가 그대로면 변화가 없는 거다','근육이 늘고 지방이 줄면 몸무게는 비슷해도 몸은 달라져요. 허리둘레·사진·기록도 함께 보세요.'],
 ['걷기는 운동이 아니다','빠르게 걷기는 훌륭한 유산소예요. 하루 걸음 수를 늘리는 것만으로도 건강 지표가 좋아져요.'],
 ['스트레칭하면 근육통이 안 생긴다','운동 뒤 스트레칭이 근육통을 크게 줄이진 못해요. 서서히 강도를 올리고 잘 자는 게 더 효과적이에요.'],
 ['머신은 프리웨이트보다 효과가 없다','머신도 근육을 충분히 자극해요. 처음엔 자세를 잡기 쉬워 오히려 좋을 수 있어요. 목표와 편함에 맞게 고르면 돼요.'],
 ['아침 운동이 저녁보다 낫다','가장 좋은 운동 시간은 꾸준히 할 수 있는 시간이에요. 저녁에 힘이 더 나는 사람도 많아요.'],
 ['물은 목마를 때만 마시면 된다','운동 중엔 목마름이 늦게 와요. 운동 전후와 중간에 조금씩 마셔 주세요. 오래 땀 흘린 날엔 전해질도 챙겨요.'],
 ['허리가 아프면 무조건 쉬어야 한다','심한 통증이 아니면 가볍게 걷고 움직이는 게 회복에 더 좋을 때가 많아요. 저림·마비가 있으면 꼭 진료를 받으세요.'],
 ['코어 운동은 복근 운동이다','코어는 배·옆구리·허리·엉덩이까지 몸통 전체예요. 버티기, 들어 올리기, 한쪽으로 들고 걷기도 코어 운동이에요.'],
 ['근육은 운동하는 동안 자란다','운동은 자극이고, 근육은 쉬고 먹고 자는 동안 회복하며 자라요. 잠이 부족하면 효과도 줄어요.'],
 ['하루 빠지면 다 망친 거다','한두 번 쉬어도 근력과 체력은 쉽게 줄지 않아요. 중요한 건 다시 돌아오는 거예요.'],
 ['초보는 무조건 가볍게 많이 해야 한다','초보도 자세를 지킬 수 있는 선에서 조금 무겁게 해도 괜찮아요. 목표 횟수에서 2~3개 남을 정도면 알맞아요.'],
 ['보충제 없이는 근육이 안 큰다','보충제는 편하게 먹으려는 음식일 뿐이에요. 고기·생선·달걀·콩·우유로 단백질을 채우면 충분해요.'],
 ['빨리 들수록 효과가 좋다','특히 내릴 때 천천히 조절하면 근육이 더 오래 일해요. 들 때는 힘차게, 내릴 때는 2~3초가 흔한 기준이에요.']];
function mythIdx(){ const M=LS.get('myth',{}); if(M.d===today() && M.i!=null) return M.i; const d=parseYmd(today()), n=Math.floor(d.getTime()/864e5); return ((n%MYTH.length)+MYTH.length)%MYTH.length; }
function mythInner(){ const M=LS.get('myth',{seen:[]}), i=mythIdx(), [q,a]=MYTH[i], seen=new Set(M.seen||[]);
  return `<div class="spread"><h2>💡 운동 상식 한 줄</h2><span class="small muted">${seen.size}/${MYTH.length} 읽음</span></div>
    <div class="my-q"><span class="my-x">오해</span>${esc(q)}</div><div class="my-a"><span class="my-o">사실</span>${esc(a)}</div>
    <div class="row" style="gap:6px;margin-top:8px"><button class="btn sm ghost" data-myth="-1" aria-label="이전">‹</button><button class="btn sm ${seen.has(i)?'ghost':'primary'}" data-mythok="${i}">${seen.has(i)?'✓ 읽었어요':'알았어요'}</button><button class="btn sm ghost" data-myth="1" aria-label="다음">›</button><span class="small muted" style="margin-left:auto">${i+1}번</span></div>`; }
/* ---------- 그때의 나: 1년·반년·3달·한 달·1주 전 이맘때 운동을 꺼내 같은 동작의 지금 기록과 견줌. 저장 없음(기록만 읽음) ---------- */
const TBK_P=[[365,'1년 전',7],[182,'반년 전',5],[91,'3달 전',4],[30,'한 달 전',3],[7,'1주 전',1]];
function tbkFmt(b,e){ return !b?'—':e.w&&b.kg>0?`${num(b.kg)}kg×${b.reps}`:`${b.reps}${e.u==='sec'?'초':e.u==='min'?'분':'회'}`; }
function tbkData(){ const t=today(), L=(S.logs||[]).filter(l => l.type!=='test'&&l.date<t), used=new Set(), out=[];
  TBK_P.forEach(([days,lab,win]) => { const tg=addDays(t,-days); let best=null, bd=1e9; L.forEach(l => { if(used.has(l)) return; const dd=Math.abs((parseYmd(l.date)-parseYmd(tg))/864e5); if(dd<=win&&dd<bd){ bd=dd; best=l; } }); if(!best) return; used.add(best);
    const r={lab, l:best, d:best.date, since:L.filter(x => x.date>best.date).length+((S.logs||[]).some(x => x.date===t&&x.type!=='test')?1:0)};
    if(best.type!=='sport'){ const its=(best.items||[]).filter(it => EXK[it.k]&&(it.sets||[]).some(x => +x.reps>0)).sort((a,b) => (b.sets||[]).length-(a.sets||[]).length);
      for(const it of its){ const e=EXK[it.k], then=bestSetOf({sets:it.sets.filter(x => x.done!==false)}, e.w); if(!then||!(then.v>0)) continue; let now=null;
        (S.logs||[]).forEach(x => { if(x.date<=best.date||x.date<addDays(t,-45)||x.type==='test') return; (x.items||[]).forEach(j => { if(j.k!==it.k) return; const b=bestSetOf({sets:(j.sets||[]).filter(z => z.done!==false)}, e.w); if(b&&(!now||b.v>now.v)) now=b; }); });
        r.mv={e, then, now, pct:now?Math.round((now.v/then.v-1)*100):null}; break; } }
    out.push(r); });
  return out.slice(0,3); }
function tbkCardHtml(){ const R=tbkData(); if(!R.length) return '';
  const row=r => { const l=r.l, m=r.mv; let cmp='';
    if(m){ cmp=m.now?`<span class="tbk-mv">${esc(m.e.n)} ${tbkFmt(m.then,m.e)} → 지금 <b>${tbkFmt(m.now,m.e)}</b> <em class="${m.pct>0?'up':m.pct<0?'dn':''}">${m.pct?`${m.pct>0?'+':''}${m.pct}%`:'그대로'}</em></span>`:`<span class="tbk-mv">${esc(m.e.n)} ${tbkFmt(m.then,m.e)} · 요즘은 안 하고 있어요</span>`; }
    else if(l.type==='sport') cmp=`<span class="tbk-mv">${esc(l.sub||'')}</span>`;
    return `<button class="tbk-r" data-tbk="${l.date}"><span class="tbk-lab">${r.lab}</span><span class="grow"><b>${l.date.slice(0,4)!==today().slice(0,4)?l.date.slice(0,4)+'년 ':''}${fmtDay(l.date)} · ${esc(l.name||'운동')}${l.dur?` ${l.dur}분`:''}</b>${cmp}${l.note?`<small class="tbk-note">“${esc(String(l.note).slice(0,40))}”</small>`:''}<small>그 뒤로 ${r.since}번 더 운동했어요</small></span><span class="tbk-go">›</span></button>`; };
  const ups=R.filter(r => r.mv&&r.mv.pct!=null&&r.mv.pct>0).length;
  return `<div class="card tbk-card"><h2>⏳ 그때의 나 ${tip('1년·반년·3달·한 달·1주 전 이맘때 했던 운동을 꺼내 보여 줘요. 그날 가장 많이 한 동작을 최근 45일 안의 가장 좋은 세트와 견줘요(무게 동작은 추정 1RM 기준). 누르면 그날 기록이 열려요. 기록을 읽기만 하고 따로 저장하지 않아요.')}</h2>
    ${ups?`<p class="small" style="margin:0 0 6px">${ups===R.filter(r => r.mv&&r.mv.pct!=null).length?'그때보다 모두 좋아졌어요. 👏':'그때보다 좋아진 동작이 있어요.'}</p>`:''}<div class="tbk-list">${R.map(row).join('')}</div></div>`; }
document.addEventListener('click', ev => { const b=ev.target.closest('.tbk-card [data-tbk]'); if(b) dayDetail(b.dataset.tbk); });
window.__tbk={data:tbkData, html:tbkCardHtml};
function mythCardHtml(){ return `<div class="card my-card" id="mythCard">${mythInner()}</div>`; }
document.addEventListener('click', ev => { const nv=ev.target.closest('[data-myth]'), ok=ev.target.closest('[data-mythok]'); if(!nv && !ok) return; const M=LS.get('myth',{seen:[]});
  if(nv){ M.i=(mythIdx()+(+nv.dataset.myth)+MYTH.length)%MYTH.length; M.d=today(); }
  if(ok){ const i=+ok.dataset.mythok, S2=new Set(M.seen||[]); S2.has(i)?S2.delete(i):S2.add(i); M.seen=[...S2]; if(S2.size===MYTH.length && !M.all){ M.all=today(); toast('운동 상식 30개를 모두 읽었어요! 🎓'); } }
  LS.set('myth', M); const el=document.getElementById('mythCard'); if(el) el.innerHTML=mythInner(); });
window.__myth={list:MYTH, idx:mythIdx};
function brCardHtml(){ const b=LS.get('breath',{n:{},days:{}}), wk=brWeek(), cnt=b.n||{};
  return `<div class="card br-card"><h2>호흡 코치 ${tip('원이 커질 때 코로 들이쉬고, 작아질 때 입으로 천천히 내쉬어요. 박스 호흡은 운동 전 긴장을 풀 때, 4-7-8은 잠들기 전, 회복 호흡은 내쉬는 숨을 길게 해서 운동 뒤 심박을 빨리 내릴 때 좋아요. 어지러우면 바로 멈추고 평소처럼 숨쉬어요.')}</h2>
    <p class="sub" style="margin:-4px 0 10px">${wk?`이번 주 ${Math.round(wk*10)/10}분 숨 골랐어요`:'2~6분이면 충분해요'}</p>
    <div class="mob-grid">${Object.entries(BR).map(([k,c]) => `<button class="mob-b" data-br="${k}"><span class="mob-i">${c.ico}</span><b>${c.n}</b><small>${c.P.map(p => p[1]).join('-')}초 · ${c.d}${cnt[k]?` · ${cnt[k]}번`:''}</small></button>`).join('')}</div></div>`; }
function brRun(k){ const c=BR[k], cyc=c.P.reduce((a,p) => a+p[1],0); let mins=settings.brMin||(k==='calm'?2:3), iv=null, t0=0, pi=0, left=0, done=0;
  openSheet(`<h2>${c.ico} ${c.n}</h2><p class="sub">${c.d}</p>
    <div class="br-stage"><div class="br-ring" id="brRing"><div class="br-dot" id="brDot"></div></div><div class="br-txt"><b id="brPh">준비</b><span id="brS"></span></div></div>
    <div class="br-pat">${c.P.map((p,j) => `<span data-bp="${j}">${p[0]} ${p[1]}초</span>`).join('')}</div>
    <div class="seg br-min" id="brMin" role="group">${[2,4,6].map(m => `<button data-bm="${m}" class="${m===mins?'on':''}">${m}분</button>`).join('')}</div>
    <p class="sub" id="brLeft" style="text-align:center;margin:8px 0 0">한 바퀴 ${cyc}초 · 약 ${Math.round(mins*60/cyc)}바퀴</p>
    <div class="foot"><button class="btn" id="brClose">닫기</button><button class="btn primary" id="brGo">${ico('play')}시작</button></div>`, sh => {
    const ring=$('#brRing',sh), phase=j => { pi=j; const p=c.P[j]; left=p[1]; $('#brPh',sh).textContent=p[0]; $('#brS',sh).textContent=left;
      ring.style.transitionDuration=p[1]+'s'; ring.classList.toggle('big', !!p[2]); ring.classList.toggle('hold', p[0]==='참기');
      $$('[data-bp]',sh).forEach(x => x.classList.toggle('on', +x.dataset.bp===j)); navigator.vibrate && navigator.vibrate(p[0]==='참기'?[20]:[40]); };
    const finish=full => { clearInterval(iv); iv=null; const sec=(Date.now()-t0)/1000; if(t0 && sec>=60){ const b=LS.get('breath',{n:{},days:{}}); b.n=b.n||{}; b.days=b.days||{}; b.n[k]=(b.n[k]||0)+1; const m=Math.round(sec/6)/10; b.days[today()]=Math.round(((b.days[today()]||0)+m)*10)/10; LS.set('breath', b);
        try{ gymBadges(); }catch(e){} toast(full?`${c.n} ${Math.round(sec/60)}분 끝! 수고했어요`:`${Math.round(sec/60)}분 기록했어요`); } else if(t0) toast('1분 넘게 하면 기록에 넣어 드려요'); };
    $$('[data-bm]',sh).forEach(b => b.onclick=() => { if(iv) return; mins=+b.dataset.bm; settings.brMin=mins; saveSettings(); $$('[data-bm]',sh).forEach(x => x.classList.toggle('on', x===b)); $('#brLeft',sh).textContent=`한 바퀴 ${cyc}초 · 약 ${Math.round(mins*60/cyc)}바퀴`; });
    $('#brClose',sh).onclick=() => { const was=!!iv; finish(false); closeSheet(); if(was||t0) renderToday(); };
    $('#brGo',sh).onclick=() => { if(iv){ finish(false); closeSheet(); renderToday(); return; } t0=Date.now(); done=0; $('#brGo',sh).innerHTML='■ 그만하기'; $('#brMin',sh).hidden=true; phase(0);
      iv=setInterval(() => { if(!document.body.contains(ring)){ clearInterval(iv); iv=null; return; } left--; const el=Math.round((Date.now()-t0)/1000), rem=Math.max(0, mins*60-el);
        $('#brLeft',sh).textContent=`남은 시간 ${Math.floor(rem/60)}:${String(rem%60).padStart(2,'0')}`;
        if(left<=0){ const nx=(pi+1)%c.P.length; if(nx===0){ done++; if(el>=mins*60){ finish(true); closeSheet(); renderToday(); return; } } phase(nx); } else $('#brS',sh).textContent=left; }, 1000); }; }); }
/* ---------- 근육 힘 줬다 풀기(점진적 근육 이완): 부위마다 5초 힘 주고 10~12초 풀기를 원·음성으로 안내. 짧게 6곳/온몸 10곳, 시작 전·끝난 뒤 긴장 1~5, gym.pmr {n,hist[{d,c,sec,b,a}] 60,days{날:분}}. 다음 날 아침 잠(gym.sleep[d+1])과 견주기 ---------- */
const PMR_P=[['✊','손·아래팔','두 주먹을 꽉 쥐어요'],['💪','위팔','팔꿈치를 굽혀 알통에 힘을 줘요'],['🤷','어깨','어깨를 귀 쪽으로 끌어올려요'],['😣','얼굴','눈을 꼭 감고 얼굴을 찡그려요'],['🙆','목','턱을 가슴 쪽으로 살짝 당겨 버텨요'],['🫁','가슴·등','숨을 크게 들이쉬고 어깨뼈를 모아요'],['🎯','배','배꼽을 등 쪽으로 당겨 단단히 해요'],['🍑','엉덩이','엉덩이를 꽉 조여요'],['🦵','허벅지','무릎을 펴고 허벅지 앞에 힘을 줘요'],['🦶','종아리·발','발가락을 몸 쪽으로 당겨요']];
const PMR_C={short:{n:'짧게 6곳',ico:'🌙',d:'잠들기 전 3분',ps:[0,2,3,6,8,9],t:5,r:10},full:{n:'온몸 10곳',ico:'😌',d:'긴장 많은 날 5분',ps:[0,1,2,3,4,5,6,7,8,9],t:5,r:12}};
function pmrSt(){ const p=LS.get('pmr',null)||{}; p.n=p.n||0; p.hist=Array.isArray(p.hist)?p.hist:[]; p.days=p.days||{}; return p; }
function pmrStats(){ const p=pmrSt(), d0=addDays(today(),-6), wk=Object.entries(p.days).filter(([d]) => d>=d0).reduce((a,[,m]) => a+m,0), ba=p.hist.filter(h => h.b&&h.a).slice(0,10), drop=ba.length>=2?ba.reduce((a,h) => a+(h.b-h.a),0)/ba.length:null;
  const Z=LS.get('sleep',{}), on=[], off=[]; for(let i=1;i<=30;i++){ const d=addDays(today(),-i), z=Z[addDays(d,1)]; if(!z) continue; (p.days[d]?on:off).push(z); } const av=a => a.reduce((x,y) => x+y,0)/a.length;
  return {p, wk:Math.round(wk*10)/10, drop, sleep:on.length>=3&&off.length>=3?{on:av(on),off:av(off),n:on.length}:null}; }
function pmrCardHtml(){ const S0=pmrStats(), p=S0.p, r1=v => Math.round(v*10)/10;
  const info=[S0.wk?`이번 주 ${S0.wk}분`:'', S0.drop!=null?`긴장 평균 ${S0.drop>0?'−':'+'}${r1(Math.abs(S0.drop))}`:'', S0.sleep?`한 날 밤 잠 ${r1(S0.sleep.on)}시간 · 안 한 날 ${r1(S0.sleep.off)}시간`:''].filter(Boolean);
  return `<div class="card pmr-card"><h2>😌 근육 힘 줬다 풀기 ${tip('점진적 근육 이완이에요. 한 부위에 5초 동안 70% 정도로 힘을 꽉 줬다가, 한꺼번에 풀고 10초쯤 풀린 느낌을 느껴요. 손에서 발끝까지 차례로 하면 몸의 긴장이 줄고 잠들기 쉬워진다고 알려져 있어요. 누워서 해도 돼요. 아픈 곳이나 쥐가 나는 곳은 힘을 약하게 주거나 건너뛰어요. 시작 전·끝난 뒤 긴장 정도를 고르면 효과를 모아 보여 주고, 잠 기록이 있으면 한 날 밤과 안 한 날 밤의 잠을 견줘요. 치료가 아니에요.')}</h2>
    <p class="sub" style="margin:-4px 0 10px">${info.length?info.join(' · '):'힘을 줬다 풀면 풀린 느낌이 더 또렷해져요'}</p>
    <div class="mob-grid">${Object.entries(PMR_C).map(([k,c]) => `<button class="mob-b" data-pmr="${k}"><span class="mob-i">${c.ico}</span><b>${c.n}</b><small>${c.d} · 힘 ${c.t}초·풀기 ${c.r}초${p.hist.filter(h => h.c===k).length?` · ${p.hist.filter(h => h.c===k).length}번`:''}</small></button>`).join('')}</div></div>`; }
function pmrRun(k){ const c=PMR_C[k], steps=c.ps.map(i => PMR_P[i]), total=steps.length*(c.t+c.r); let iv=null, t0=0, si=0, ph='', left=0, before=0, after=0;
  const lv=(id,cur) => `<div class="seg pmr-lv" id="${id}" role="group">${[1,2,3,4,5].map(n => `<button data-pl="${n}" class="${n===cur?'on':''}">${n}</button>`).join('')}</div>`;
  openSheet(`<h2>${c.ico} 근육 힘 줬다 풀기 · ${c.n}</h2><p class="sub">편하게 앉거나 누워요. 힘은 70%쯤만, 아프면 약하게.</p>
    <div class="pmr-pre" id="pmrPre"><p class="small" style="margin:6px 0">지금 몸이 얼마나 굳어 있나요? <span class="muted">(1 편함 ~ 5 많이 굳음, 건너뛰어도 돼요)</span></p>${lv('pmrB',0)}</div>
    <div class="br-stage"><div class="br-ring" id="pmrRing"></div><div class="br-txt"><b id="pmrPh">준비</b><span id="pmrS"></span></div></div>
    <div class="pmr-now" id="pmrNow"><b>${steps[0][0]} ${steps[0][1]}</b><span>${steps[0][2]}</span></div>
    <div class="pmr-dots">${steps.map((x,j) => `<i data-pd="${j}" title="${esc(x[1])}">${x[0]}</i>`).join('')}</div>
    <p class="sub" id="pmrLeft" style="text-align:center;margin:8px 0 0">${steps.length}곳 · 약 ${Math.round(total/6)/10}분</p>
    <div class="pmr-post" id="pmrPost" hidden><p class="small" style="margin:6px 0">끝! 지금은 얼마나 굳어 있나요?</p>${lv('pmrA',0)}</div>
    <div class="foot"><button class="btn" id="pmrClose">닫기</button><button class="btn primary" id="pmrGo">${ico('play')}시작</button></div>`, sh => {
    const ring=$('#pmrRing',sh), say=t => { try{ ivSay(t); }catch(e){} };
    const save=() => { const sec=Math.round((Date.now()-t0)/1000); if(!t0||sec<60) return false; const p=pmrSt(); p.n++; p.hist.unshift({d:today(),c:k,sec,b:before||0,a:after||0}); p.hist=p.hist.slice(0,60); p.days[today()]=Math.round(((p.days[today()]||0)+sec/60)*10)/10;
      const ks=Object.keys(p.days).sort(); if(ks.length>120) ks.slice(0,ks.length-120).forEach(x => delete p.days[x]); LS.set('pmr', p); t0=0; return true; };
    const show=j => { si=j; const x=steps[j]; $('#pmrNow',sh).innerHTML=`<b>${x[0]} ${esc(x[1])}</b><span>${esc(x[2])}</span>`; $$('[data-pd]',sh).forEach(d => { d.classList.toggle('on', +d.dataset.pd===j); d.classList.toggle('done', +d.dataset.pd<j); }); };
    const phase=(j,w) => { show(j); ph=w; left=w==='t'?c.t:c.r; $('#pmrPh',sh).textContent=w==='t'?'힘 주기':'풀기'; $('#pmrS',sh).textContent=left;
      ring.style.transitionDuration=(w==='t'?1.2:2.5)+'s'; ring.classList.toggle('pmr-t', w==='t'); ring.classList.toggle('big', w==='r');
      navigator.vibrate && navigator.vibrate(w==='t'?[60]:[20,60,20]); say(w==='t'?`${steps[j][1]}, ${steps[j][2]}`:'후, 풀어요. 풀린 느낌을 느껴요'); };
    const end=() => { clearInterval(iv); iv=null; ring.classList.remove('pmr-t'); ring.classList.add('big'); $('#pmrPh',sh).textContent='끝!'; $('#pmrS',sh).textContent=''; $$('[data-pd]',sh).forEach(d => d.classList.add('done'));
      $('#pmrPost',sh).hidden=false; $('#pmrGo',sh).innerHTML=`${ico('check')}저장`; $('#pmrLeft',sh).textContent='천천히 숨 쉬며 잠시 그대로 있어요'; say('끝났어요. 천천히 숨 쉬어요'); };
    sh.addEventListener('click', e => { const b=e.target.closest('[data-pl]'); if(!b) return; const g=b.closest('.pmr-lv'), n=+b.dataset.pl, on=b.classList.contains('on'); $$('[data-pl]',g).forEach(x => x.classList.remove('on')); if(!on) b.classList.add('on'); if(g.id==='pmrB') before=on?0:n; else after=on?0:n; });
    $('#pmrClose',sh).onclick=() => { const was=!!iv||!!t0; clearInterval(iv); iv=null; const ok=save(); try{ speechSynthesis.cancel(); }catch(e){} closeSheet(); if(ok) toast('기록했어요'); if(was) renderToday(); };
    $('#pmrGo',sh).onclick=() => { if(!iv&&t0){ const ok=save(); closeSheet(); toast(ok?(before&&after?`긴장 ${before} → ${after}${after<before?' · 한결 풀렸어요':''}`:'근육 이완 기록했어요'):'1분 넘게 하면 기록에 넣어 드려요'); renderToday(); return; }
      if(iv){ clearInterval(iv); iv=null; end(); return; }
      t0=Date.now(); $('#pmrPre',sh).hidden=true; $('#pmrGo',sh).innerHTML='■ 끝내기'; phase(0,'t');
      iv=setInterval(() => { if(!document.body.contains(ring)){ clearInterval(iv); iv=null; return; } left--; const el=Math.round((Date.now()-t0)/1000), rem=Math.max(0,total-el); $('#pmrLeft',sh).textContent=`남은 시간 ${Math.floor(rem/60)}:${String(rem%60).padStart(2,'0')}`;
        if(left<=0){ if(ph==='t') phase(si,'r'); else if(si+1<steps.length) phase(si+1,'t'); else end(); } else $('#pmrS',sh).textContent=left; }, 1000); }; }); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-pmr]'); if(b&&PMR_C[b.dataset.pmr]) pmrRun(b.dataset.pmr); });
window.__pmr={PMR_P,PMR_C,pmrSt,pmrStats,pmrCardHtml,pmrRun};
/* ---------- GPS 달리기: watchPosition으로 거리·페이스·1km 구간. 정확도 35m 넘는 점·순간 이동(초속 12m 넘음)은 버림. 위치는 기기 밖으로 안 나감 ---------- */
let gpsState=null;
function gpsDist(a,b){ const R=6371000, r=x => x*Math.PI/180, dLa=r(b.la-a.la), dLo=r(b.lo-a.lo), h=Math.sin(dLa/2)**2+Math.cos(r(a.la))*Math.cos(r(b.la))*Math.sin(dLo/2)**2; return 2*R*Math.asin(Math.sqrt(h)); }
function gpsAdd(st, p){ // p {la,lo,acc,t} → 거리 누적, 반환: 쓴 점이면 true
  if(p.acc>35) return false; const last=st.pts[st.pts.length-1]; if(!last){ st.pts.push(p); return true; }
  const d=gpsDist(last,p), dt=(p.t-last.t)/1000; if(dt<=0) return false; if(d/dt>12) return false; if(d<Math.max(3, p.acc*.25)) return false;
  st.pts.push(p); if(!st.paused){ st.m+=d; st.trail.push({m:st.m, t:st.run()}); } return true; }
function gpsPaceNow(st){ const tr=st.trail, now=st.run(); for(let i=tr.length-1;i>=0;i--){ if(st.m-tr[i].m>=250 || now-tr[i].t>=60){ const dm=st.m-tr[i].m, dt=now-tr[i].t; return dm>30?dt/(dm/1000):0; } } return 0; }
function gpsRun(){ if(gpsState) return; if(!navigator.geolocation){ toast('이 기기는 위치를 쓸 수 없어요'); return; }
  const el=document.createElement('div'); el.className='ivl gps'; document.body.appendChild(el); document.documentElement.classList.add('nr-hide');
  const st=gpsState={el, pts:[], trail:[], m:0, acc:null, t0:0, pauseAt:0, paused:false, pausedMs:0, kind:'달리기', splits:[], wid:null, iv:null, wl:null, started:false,
    run:() => st.started ? ((st.paused?st.pauseAt:Date.now())-st.t0-st.pausedMs)/1000 : 0};
  const draw=() => { const sec=st.run(), km=st.m/1000, avg=km>.05?sec/km:0, now=gpsPaceNow(st), accTxt=st.acc==null?'위치 찾는 중…':st.acc<=15?'GPS 좋음':st.acc<=35?'GPS 보통':'GPS 약함 · 하늘이 트인 곳으로';
    el.innerHTML=`<div class="gps-top"><span class="gps-acc ${st.acc!=null&&st.acc<=15?'ok':st.acc!=null&&st.acc<=35?'mid':'bad'}">● ${accTxt}${st.acc!=null?` (±${Math.round(st.acc)}m)`:''}</span>
        <div class="seg gps-kind">${['달리기','걷기'].map(k => `<button data-gk="${k}" class="${st.kind===k?'on':''}" ${st.started?'disabled':''}>${k}</button>`).join('')}</div></div>
      <div class="gps-main"><small>거리</small><b>${km.toFixed(2)}<em>km</em></b></div>
      <div class="gps-row"><div><small>시간</small><b>${hms(sec)}</b></div><div><small>평균 페이스</small><b>${avg?paceTxt(avg):'-:--'}</b></div><div><small>지금 페이스</small><b>${now?paceTxt(now):'-:--'}</b></div></div>
      <div class="gps-splits">${st.splits.length?st.splits.map((x,i) => `<div><span>${i+1}km</span><b>${paceTxt(x)}</b><i style="width:${Math.min(100, Math.round(Math.min(...st.splits)/x*100))}%"></i></div>`).reverse().join(''):`<p class="muted">${st.started?'1km마다 구간 기록이 여기 쌓여요':'GPS가 "좋음·보통"이 되면 시작해요. 화면은 켜 둔 채로 두면 더 정확해요.'}</p>`}</div>
      <div class="gps-foot">${!st.started?`<button class="btn ghost" data-g="x">닫기</button><button class="btn primary" data-g="go" ${st.acc==null?'disabled':''}>${ico('play')}시작</button>`
        :`<button class="btn ghost" data-g="pause">${st.paused?'계속':'잠깐 멈춤'}</button><button class="btn primary" data-g="end">끝내고 저장</button>`}</div>
      ${st.paused?'<div class="gps-paused">멈춤 중이에요</div>':''}`; };
  const close=() => { clearInterval(st.iv); if(st.wid!=null) navigator.geolocation.clearWatch(st.wid); st.wl && st.wl.release().catch(()=>{}); el.remove(); gpsState=null; document.documentElement.classList.remove('nr-hide'); try{ speechSynthesis.cancel(); }catch(e){} };
  const save=() => { const sec=st.run(), km=Math.round(st.m/10)/100; if(km<.2||sec<60){ if(!confirmLite('200m·1분이 안 돼서 저장하지 않아요. 그래도 닫을까요?')) return; close(); return; }
    const dur=Math.max(1, Math.round(sec/60)), walk=st.kind==='걷기', kmh=km/(sec/3600), met=walk?Math.max(2.8, kmh*.75):Math.max(6, kmh);
    const sp2={kind:'야외', dist:Math.round(km*100)/100, gps:1, splits:st.splits.map(x => Math.round(x)), memo:walk?'GPS 걷기':'GPS 기록', ...(walk?{walk:1}:{})}, o={...sp2, dur}, SPR=SPK.run;
    const sub=walk?`GPS 걷기 · ${sp2.dist}km · ${hms(sec)}`:(SPR?spSummaryLine(SPR, o):`러닝 ${sp2.dist}km`)+' · GPS';
    S.logs.push({id:uid(), date:today(), type:'sport', sport:'run', name:walk?'걷기':'러닝', sub, start:st.t0, end:Date.now(), dur, vol:0, kcal:Math.round(met*bw()*sec/3600), items:[], sp:sp2});
    saveLogs(); const g=LS.get('gpsRuns',{n:0,km:0,best1k:0}); g.n++; g.km=Math.round((g.km+km)*100)/100; if(st.splits.length&&!walk){ const b=Math.min(...st.splits); if(!g.best1k||b<g.best1k) g.best1k=Math.round(b); } LS.set('gpsRuns', g);
    try{ syncLink(); }catch(e){} try{ gymBadges(); }catch(e){} close(); toast(`${walk?'걷기':'달리기'} ${sp2.dist}km 저장했어요`); try{ renderSport(); }catch(e){} };
  const confirmLite=msg => { if(st.ask && Date.now()-st.ask<4000) return true; st.ask=Date.now(); toast(msg+' (한 번 더 누르면 닫혀요)'); return false; };
  el.addEventListener('click', e => { const g=e.target.closest('[data-g]'), k=e.target.closest('[data-gk]');
    if(k && !st.started){ st.kind=k.dataset.gk; draw(); return; } if(!g) return; const a=g.dataset.g;
    if(a==='x') return close();
    if(a==='go'){ st.started=true; st.t0=Date.now(); st.m=0; st.trail=[{m:0,t:0}]; st.pts=st.pts.slice(-1); try{ navigator.wakeLock && navigator.wakeLock.request('screen').then(w => st.wl=w).catch(()=>{}); }catch(e){} ivSay(st.kind==='걷기'?'걷기를 시작해요':'달리기를 시작해요'); navigator.vibrate&&navigator.vibrate(80); draw(); return; }
    if(a==='pause'){ if(st.paused){ st.pausedMs+=Date.now()-st.pauseAt; st.paused=false; st.pts=st.pts.slice(-1); ivSay('다시 시작해요'); } else { st.pauseAt=Date.now(); st.paused=true; ivSay('잠깐 멈춰요'); } draw(); return; }
    if(a==='end') return save(); });
  st.wid=navigator.geolocation.watchPosition(pos => { const c=pos.coords; st.acc=c.accuracy; const before=st.m; gpsAdd(st, {la:c.latitude, lo:c.longitude, acc:c.accuracy, t:Date.now()});
      if(st.started && !st.paused){ const k=Math.floor(st.m/1000); while(st.splits.length<k){ const tr=st.trail, sec=st.run(), prevT=st.splits.reduce((a,x) => a+x,0); const sp=sec-prevT; st.splits.push(sp);
          navigator.vibrate&&navigator.vibrate([100,80,100]); ivSay(`${st.splits.length}킬로미터. 이번 구간 ${Math.floor(sp/60)}분 ${Math.round(sp%60)}초`); } }
      if(st.m!==before || !st.started) draw(); },
    err => { st.acc=null; toast(err.code===1?'위치 권한이 꺼져 있어요. 브라우저 설정에서 위치를 허용해 주세요':'위치를 아직 못 찾았어요. 밖으로 나가 잠시 기다려 주세요'); draw(); },
    {enableHighAccuracy:true, maximumAge:0, timeout:20000});
  st.iv=setInterval(() => { if(!document.body.contains(el)) return clearInterval(st.iv); if(st.started) draw(); }, 1000); draw(); }
window.__gps={add:gpsAdd, dist:gpsDist, st:() => gpsState};
/* ---------- 단백질 장보기: 하루 목표 단백질(targets().p) 중 정한 몫(50~90%)을 고른 식품(최대 5)으로 나눠 1주일 살 양(개·g·모·스쿱), 이번 주 체크. gym.shop {pick[],pct,days,chk{주:{id:1}}} ---------- */
const SHOP_F=[['egg','🥚','계란',6,1,'개'],['chick','🍗','닭가슴살',23,100,'g'],['tofu','🧈','두부',24,300,'모'],['greek','🥣','그릭요거트',10,100,'g'],['milk','🥛','우유',6.5,200,'ml'],['tuna','🐟','참치캔',20,100,'g'],['beef','🥩','소고기 우둔',21,100,'g'],['pork','🐖','돼지 안심',22,100,'g'],['salmon','🍣','연어',20,100,'g'],['mack','🐟','고등어',20,100,'g'],['shake','🥤','단백질 쉐이크',24,1,'스쿱'],['bean','🫘','콩·병아리콩(삶은)',9,100,'g']];
function shopSt(){ const C=LS.get('shop',{}); C.pick=C.pick||['egg','chick','greek']; C.pct=C.pct||70; C.days=C.days||7; C.chk=C.chk||{}; return C; }
function shopAmt(f, g){ const [,, , p, per, u]=f, n=g/p; if(u==='개'||u==='스쿱') return {v:Math.ceil(n*per), u};
  if(u==='모') return {v:Math.ceil(n), u, sub:`${Math.ceil(n)*300}g`}; const amt=Math.ceil(n*per/50)*50; return amt>=1000&&u==='g'?{v:(amt/1000).toFixed(amt%1000?1:0), u:'kg'}:amt>=1000&&u==='ml'?{v:(amt/1000).toFixed(amt%1000?1:0), u:'L'}:{v:amt, u}; }
function shopCardHtml(){ const C=shopSt(), P=targets().p, wk=isoWeek(today()), ck=C.chk[wk]||{}, per=P*C.pct/100*C.days, picks=SHOP_F.filter(f => C.pick.includes(f[0])), each=picks.length?per/picks.length:0;
  const rows=picks.map(f => { const a=shopAmt(f, each); return `<label class="sh-r${ck[f[0]]?' ok':''}"><input type="checkbox" data-shck="${f[0]}"${ck[f[0]]?' checked':''}><span>${f[1]} ${f[2]}</span><b>${a.v}${a.u}</b><small>${a.sub?a.sub+' · ':''}단백질 ${Math.round(each)}g</small></label>`; }).join('');
  const done=picks.filter(f => ck[f[0]]).length;
  return `<div class="card sh-card"><div class="spread"><h2>단백질 장보기 ${tip('하루 목표 단백질 중 끼니에서 따로 챙길 몫을 고른 식품으로 나눠 일주일에 살 양을 계산해요. 밥·국 같은 평소 식사에서도 단백질이 들어오니 70% 정도가 알맞아요. 식품 단백질 양은 대략적인 값이에요.')}</h2><span class="small muted">${picks.length?`${done}/${picks.length} 샀어요`:''}</span></div>
    <p class="small" style="margin:2px 0 8px">하루 목표 <b>${P}g</b> 중 <select id="shPct" aria-label="장보기로 채울 몫">${[50,60,70,80,90].map(v => `<option value="${v}"${v===C.pct?' selected':''}>${v}%</option>`).join('')}</select> × <select id="shDays" aria-label="며칠 치">${[3,5,7].map(v => `<option value="${v}"${v===C.days?' selected':''}>${v}일</option>`).join('')}</select> = <b>${Math.round(per)}g</b></p>
    <div class="sh-pick">${SHOP_F.map(f => `<button class="chip ${C.pick.includes(f[0])?'on':''}" data-shp="${f[0]}">${f[1]} ${f[2]}</button>`).join('')}</div>
    ${picks.length?`<div class="sh-list">${rows}</div><div class="row" style="justify-content:flex-end;gap:6px;margin-top:8px"><button class="btn sm" data-shcopy="1">목록 복사</button></div>`:'<p class="small muted">식품을 1~5개 골라 주세요.</p>'}</div>`; }
/* ---------- 다음 끼니 추천: 오늘 남은 열량·단백질에 맞는 1~3가지 음식 조합(D.FOODS)을 상황(집밥·편의점·외식·가볍게)별로 골라 주고, 눌러서 끼니에 바로 넣기. gym.nxm {sc} */
const NXM_SC=[['home','🍚 집밥',['곡류','단백질','채소','한식','과일','유제품']],['cvs','🏪 편의점',['간편식','유제품','과일','간식'],['훈제 닭가슴살 1팩','달걀 1개','삶은 달걀 흰자 3개','참치캔 1개(100g)']],['out','🍽 외식',['한식','외식']],['lite','🥗 가볍게',['과일','유제품','채소','간식','단백질']]];
function nxmSlot(){ const h=new Date().getHours(); return h<10?'b':h<15?'l':h<21?'d':'s'; }
function nxmRole(f){ return (f.cat==='곡류'||f.c>=50)?'main':(f.cat==='단백질'||(f.cat==='유제품'&&f.p>=8)||(['한식','외식','간편식'].includes(f.cat)&&f.p>=15))?'prot':'side'; }
function nxmPick(rem,needP,sc){ const S0=NXM_SC.find(x => x[0]===sc)||NXM_SC[0], tg=targets(); let pool=D.FOODS.filter(f => S0[2].includes(f.cat) || (S0[3]||[]).includes(f.n)).filter(f => f.cat!=='음료');
  if(sc==='lite') pool=pool.filter(f => f.kcal<=250 && nxmRole(f)!=='main'); const T=sc==='lite'?Math.min(rem,300):Math.min(rem, Math.max(450, tg.kcal/3)), pn=Math.max(10, Math.min(needP||10, tg.p/3*1.2)), maxN=sc==='out'?1:sc==='lite'?2:3, out=[], n=pool.length;
  const add=ids => { const it=ids.map(i => pool[i]); if(it.length>maxN) return; const r={main:0,prot:0,side:0}; it.forEach(f => r[nxmRole(f)]++); if(r.main>1||r.prot>1||r.side>1) return;
    if(sc==='home' && (!r.main || !r.prot || it.some(f => (nxmRole(f)==='main' && !/밥/.test(f.n)) || /쉐이크|프로틴/.test(f.n)))) return; if(sc==='out' && r.side) return;
    const kcal=it.reduce((a,f) => a+f.kcal,0), p=it.reduce((a,f) => a+f.p,0); if(kcal>rem || kcal<T*.4) return;
    out.push({it, kcal, p, s:Math.min(p,pn)/pn*50 + Math.max(0,1-Math.abs(T-kcal)/T)*40 + (r.side&&sc!=='out'?4:0)}); };
  for(let a=0;a<n;a++){ add([a]); for(let b=a+1;b<n;b++){ add([a,b]); for(let c=b+1;c<n;c++) add([a,b,c]); } }
  out.sort((x,y) => y.s-x.s); const used=new Set(), res=[]; for(const o of out){ const key=o.it.filter(f => sc==='lite'||nxmRole(f)!=='side').map(f => f.k); if(key.some(k => used.has(k))) continue; key.forEach(k => used.add(k)); res.push(o); if(res.length>=3) break; } return res; }
function nxmCardHtml(d){ const st=LS.get('nxm',{}), sc=st.sc||'home', t=foodTotals(d), tg=targets(), rem=Math.round(tg.kcal-t.kcal), needP=Math.max(0,Math.round(tg.p-t.p)), sl=d===today()?nxmSlot():'s', sn=(SLOTS.find(x => x[0]===sl)||SLOTS[3])[1];
  const head=`<div class="card nxm-card"><h2>다음 끼니 추천 ${tip('오늘 목표에서 남은 열량과 단백질을 채우기 좋은 조합을 식단 목록에서 골라 줘요. 상황을 고르고, 마음에 드는 조합을 누르면 끼니에 바로 들어가요. 값은 1인분 기준 어림값이에요.')}</h2>`;
  if(rem<120) return head+`<p class="small muted" style="margin:4px 0 0">오늘 목표 열량을 거의 채웠어요${needP>10?`. 단백질이 ${needP}g 남았다면 흰자나 그릭요거트처럼 가벼운 것이 좋아요`:''}.</p></div>`;
  const L=nxmPick(rem,needP,sc);
  return head+`<p class="small" style="margin:2px 0 8px">남은 열량 <b>${num(rem)}kcal</b> · 단백질 <b>${needP}g</b></p>
    <div class="chips nxm-sc">${NXM_SC.map(x => `<button class="chip ${x[0]===sc?'on':''}" data-nxmsc="${x[0]}">${x[1]}</button>`).join('')}</div>
    ${L.length?`<div class="nxm-list">${L.map((o,i) => `<button class="nxm-it" data-nxm="${o.it.map(f => f.k).join(',')}" data-nxmslot="${sl}"><span class="grow"><b>${o.it.map(f => esc(f.n)).join(' + ')}</b><small>${num(o.kcal)}kcal · 단백질 ${num(o.p)}g${needP>0&&o.p>=needP?' · 단백질 채움 ✓':''}</small></span><em>${esc(sn)}에 넣기</em></button>`).join('')}</div>`:'<p class="small muted">이 상황에 맞는 조합이 없어요. 다른 상황을 골라 보세요.</p>'}</div>`; }
function nxmRedraw(){ const el=document.querySelector('.nxm-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=nxmCardHtml(S.foodDay); el.replaceWith(w.firstElementChild); }
document.addEventListener('click', e => { const c=e.target.closest('[data-nxmsc]'); if(c){ LS.set('nxm',{sc:c.dataset.nxmsc}); nxmRedraw(); return; }
  const b=e.target.closest('[data-nxm]'); if(!b) return; const d=S.foodDay, ks=b.dataset.nxm.split(',').filter(k => FOODK[k]); if(!ks.length) return;
  ks.forEach(k => (S.meals[d]=S.meals[d]||[]).push({slot:b.dataset.nxmslot||'s', k, q:1})); saveMeals(); renderFood(); toast(`${(SLOTS.find(x => x[0]===b.dataset.nxmslot)||SLOTS[3])[1]}에 ${ks.length}가지를 넣었어요`); });
window.__nxm={pick:nxmPick, html:nxmCardHtml};
/* ---------- 식단 빨리 적기: 최근 30일 먹은 음식 횟수(같은 끼니면 가산) 상위 12개 '자주' 칩 + 어제 같은 끼니 그대로 넣기. 직접 적은 음식(custom)도 이름으로 묶어 다시 고를 수 있음 */
function foodFreq(slot){ const C=new Map(), t=S.foodDay||today(); for(let i=0;i<30;i++){ const d=addDays(t,-i); (S.meals[d]||[]).forEach(m => { const f=foodOf(m); if(!f) return; const key=m.k||('c:'+(m.custom&&m.custom.n)); const o=C.get(key)||{m, f, n:0, s:0, slot:false}; o.n++; o.s+=1+(m.slot===slot?1.5:0)+(i<7?.5:0); if(m.slot===slot) o.slot=true; if(!C.has(key)) C.set(key,o); }); }
  return [...C.values()].sort((a,b) => b.s-a.s).slice(0,12); }
window.__ffq={freq:foodFreq};
function shopRedraw(){ const el=document.querySelector('.sh-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=shopCardHtml(); el.replaceWith(w.firstElementChild); }
document.addEventListener('click', ev => { const t=ev.target, b=t.closest('[data-shp]'); if(b){ const C=shopSt(), k=b.dataset.shp; if(C.pick.includes(k)) C.pick=C.pick.filter(x => x!==k); else { if(C.pick.length>=5) return toast('5개까지 고를 수 있어요'); C.pick.push(k); } LS.set('shop', C); return shopRedraw(); }
  if(t.closest('[data-shcopy]')){ const C=shopSt(), P=targets().p, per=P*C.pct/100*C.days, picks=SHOP_F.filter(f => C.pick.includes(f[0])), each=per/picks.length;
    const txt=`단백질 장보기 (${C.days}일 치)\n`+picks.map(f => { const a=shopAmt(f, each); return `- ${f[2]} ${a.v}${a.u}`; }).join('\n'); return shareText(txt); } });
document.addEventListener('change', ev => { const t=ev.target; if(!t) return;
  if(t.dataset && t.dataset.shck){ const C=shopSt(), wk=isoWeek(today()); const ck=C.chk[wk]=C.chk[wk]||{}; if(t.checked) ck[t.dataset.shck]=1; else delete ck[t.dataset.shck];
    const ks=Object.keys(C.chk).sort(); while(ks.length>8) delete C.chk[ks.shift()]; LS.set('shop', C); return setTimeout(shopRedraw); }
  if(t.id==='shPct'||t.id==='shDays'){ const C=shopSt(); C.pct=+$('#shPct').value; C.days=+$('#shDays').value; LS.set('shop', C); setTimeout(shopRedraw); } });
window.__shop={st:shopSt, amt:shopAmt, html:shopCardHtml};

/* ---------- 고단백 간단 레시피: RCP 16가지 [id,아이콘,이름,갈래 b아침/s간식/m식사,도구 none/mw/pan/af,분,kcal,p,c,f,[재료],[만드는 법]]. 그날 남은 단백질·열량에 맞는 것 먼저, 펼쳐서 재료·방법, 끼니 골라 식단에 넣기(custom). gym.rcp {fav[],made{id:n},n} ---------- */
const RCP=[
 ['yog','🥣','그릭요거트 오트 볼','b','none',3,290,18,40,6,['그릭요거트 150g','오트밀 20g','바나나 ½개','꿀 조금'],['그릇에 요거트를 담아요','오트밀과 썬 바나나를 올려요','꿀을 살짝 뿌려요']],
 ['egg','🥚','전자레인지 달걀찜','b','mw',5,190,19,2,11,['달걀 2개','달걀흰자 2개','물 50ml','소금·파 조금'],['달걀·흰자·물·소금을 잘 풀어요','랩을 씌우고 구멍을 몇 개 내요','전자레인지에 2분 30초, 30초씩 더 보며 익혀요']],
 ['ovn','🫙','단백질 오버나이트 오트','b','none',5,380,32,45,8,['오트밀 40g','우유 200ml','단백질 파우더 1스쿱','베리 한 줌'],['통에 오트밀·우유·파우더를 섞어요','냉장고에서 하룻밤 불려요','아침에 베리를 올려 먹어요']],
 ['toa','🍞','달걀 치즈 토스트','b','pan',8,390,22,32,18,['식빵 2장','달걀 2개','슬라이스 치즈 1장'],['팬에 달걀을 스크램블해요','빵 위에 달걀·치즈를 올려요','뚜껑 덮고 약불에 1분 녹여요']],
 ['shk','🥤','바나나 단백질 쉐이크','s','none',2,280,27,35,4,['단백질 파우더 1스쿱','바나나 1개','우유 또는 물 250ml','얼음'],['모두 믹서에 넣어요','30초 갈아요','운동 끝나고 30분 안에 마시면 좋아요']],
 ['tof','🍳','두부 스크램블','s','pan',10,260,22,6,16,['두부 반 모(150g)','달걀 1개','양파·파프리카 조금','간장 1작은술'],['두부 물기를 빼고 으깨요','채소를 볶다가 두부를 넣어요','달걀을 풀어 넣고 간장으로 간해요']],
 ['sdu','🍲','순두부 달걀국','s','pan',10,200,16,6,12,['순두부 1봉(350g) 반','달걀 1개','대파','국간장'],['물 300ml에 국간장을 넣고 끓여요','순두부를 숟가락으로 떠 넣어요','달걀을 풀어 두르고 대파를 넣어요']],
 ['shr','🦐','새우 달걀 볶음','s','pan',10,300,30,5,17,['냉동 새우 100g','달걀 2개','대파','소금·후추'],['새우를 해동해 물기를 닦아요','팬에 새우를 먼저 익혀요','달걀을 부어 부드럽게 섞어 볶아요']],
 ['atf','🧈','에어프라이어 두부 구이','s','af',20,330,20,25,16,['두부 1모 반(200g)','전분 1큰술','간장·올리고당 소스'],['두부를 깍둑 썰어 전분을 묻혀요','에어프라이어 190도 15분, 중간에 뒤집어요','소스에 버무려요']],
 ['kfr','🍚','닭가슴살 김치볶음밥','m','pan',15,520,38,65,11,['밥 1공기','닭가슴살 100g','김치 한 줌','달걀 1개'],['김치와 썬 닭가슴살을 볶아요','밥을 넣고 고루 볶아요','달걀 프라이를 올려요']],
 ['tun','🍙','참치마요 주먹밥(가볍게)','m','none',10,420,26,55,10,['밥 1공기','참치캔 ½(기름 뺌)','그릭요거트 1큰술','김'],['참치 기름을 꼭 짜요','요거트와 섞어 마요 대신 써요','밥에 넣고 뭉쳐 김을 둘러요']],
 ['wrp','🌯','닭가슴살 또띠아 랩','m','pan',10,430,35,40,13,['또띠아 1장','닭가슴살 100g','양상추·토마토','머스터드'],['닭가슴살을 데워 찢어요','또띠아를 팬에 살짝 데워요','채소·닭·소스를 올려 말아요']],
 ['bef','🥩','소고기 우둔 덮밥','m','pan',15,520,35,70,9,['밥 1공기','소고기 우둔 100g','양파 ½개','간장·설탕 조금'],['양파를 볶아요','고기를 넣고 간장·설탕으로 졸여요','밥 위에 올려요']],
 ['sal','🐟','연어 포케','m','none',10,560,32,60,20,['밥 ⅔공기','연어 100g','아보카도 ¼개','오이·간장'],['연어·아보카도·오이를 깍둑 썰어요','밥 위에 올려요','간장 조금과 참깨를 뿌려요']],
 ['pas','🍝','닭가슴살 샐러드 파스타','m','pan',15,480,36,55,11,['파스타 60g','닭가슴살 100g','방울토마토·루콜라','올리브유 1작은술'],['파스타를 삶아 찬물에 헹궈요','닭가슴살·채소를 썰어 넣어요','올리브유·소금·후추로 버무려요']],
 ['box','🍠','고구마 닭가슴살 도시락','m','mw',5,400,30,50,5,['고구마 1개(150g)','훈제 닭가슴살 1팩','브로콜리 한 줌'],['고구마를 전자레인지에 5분 익혀요','닭가슴살을 1분 데워요','데친 브로콜리와 담아요']]];
const RCP_T={none:'불 없이',mw:'전자레인지',pan:'팬',af:'에어프라이어'}, RCP_C=[['rec','✨ 추천'],['fav','☆ 저장'],['b','아침'],['s','간식'],['m','식사'],['quick','10분 안']];
let RCP_CAT='rec', RCP_OPEN=null;
function rcpSt(){ const v=LS.get('rcp',{}); return {fav:Array.isArray(v.fav)?v.fav:[], made:v.made||{}, n:+v.n||0}; }
function rcpLeft(d){ const tg=targets(), t=foodTotals(d||S.foodDay||today()); return {p:Math.max(0,Math.round(tg.p-t.p)), kcal:Math.round(tg.kcal-t.kcal)}; }
function rcpRec(d){ const L=rcpLeft(d), h=new Date().getHours(), tag=h<10?'b':h>=20?'s':'m';
  const sc=r => { let v=r[7]/r[6]*100; if(L.kcal>0 && r[6]>L.kcal+150) v-=8; if(L.p>0 && r[7]>L.p+25) v-=2; if(r[3]===tag) v+=2; return v; };
  return RCP.slice().sort((a,b) => sc(b)-sc(a)).slice(0,6); }
function rcpList(){ const C=rcpSt(); if(RCP_CAT==='rec') return rcpRec(); if(RCP_CAT==='fav') return RCP.filter(r => C.fav.includes(r[0])); if(RCP_CAT==='quick') return RCP.filter(r => r[5]<=10); return RCP.filter(r => r[3]===RCP_CAT); }
function rcpSlotNow(){ const h=new Date().getHours(); return h<10?'b':h<15?'l':h<21?'d':'s'; }
/* ---------- 음식 눈치 퀴즈: 두 음식 중 단백질·열량·단백질 비율이 더 큰 쪽 고르기 8문제(D.FOODS) ---------- */
const FDQ_N=8, FDQ_T=[['p','단백질이 더 많은 쪽은?',f => f.p,'g'],['kcal','열량이 더 높은 쪽은?',f => f.kcal,'kcal'],['r','열량에 비해 단백질이 더 많은 쪽은?',f => f.kcal?f.p/f.kcal*100:0,'g/100kcal']];
let FDQ=null;
function fdqMake(){ const F=D.FOODS.filter(f => f.kcal>0), wr=(LS.get('fdq',{}).wrong)||{}, qs=[], used=new Set();
  for(let g=0; qs.length<FDQ_N && g<400; g++){ const t=FDQ_T[Math.floor(Math.random()*FDQ_T.length)], wk=Object.keys(wr).filter(k => FOODK[k]);
    const a=(wk.length&&Math.random()<.3)?FOODK[wk[Math.floor(Math.random()*wk.length)]]:F[Math.floor(Math.random()*F.length)], b=F[Math.floor(Math.random()*F.length)];
    if(!a||!b||a.k===b.k||used.has(a.k+b.k)) continue; const va=t[2](a), vb=t[2](b), hi=Math.max(va,vb); if(hi<=0||Math.abs(va-vb)/hi<.2) continue;
    used.add(a.k+b.k); used.add(b.k+a.k); qs.push({t:t[0],a:a.k,b:b.k,ans:va>vb?a.k:b.k,pick:null}); }
  return {qs,i:0}; }
function fdqVal(t,f){ const T=FDQ_T.find(x => x[0]===t); const v=T[2](f); return t==='r'?`${v.toFixed(1)} ${T[3]}`:`${Math.round(v)}${T[3]}`; }
function fdqInner(){ const h=LS.get('fdq',{best:0,hist:[]});
  if(!FDQ) return `<p class="small muted" style="margin:4px 0 8px">두 음식 중 단백질이나 열량이 더 많은 쪽을 골라요. 장보기·외식 때 눈대중이 좋아져요.</p><div class="row" style="gap:8px;align-items:center"><button class="btn primary" data-fdq="go">시작</button>${h.hist&&h.hist.length?`<span class="small muted">최고 ${h.best}/${FDQ_N} · ${h.hist.length}번 함</span>`:''}</div>`;
  if(FDQ.i>=FDQ.qs.length){ const ok=FDQ.qs.filter(q => q.pick===q.ans).length; return `<div class="fdq-end"><b>${ok} / ${FDQ.qs.length}</b><span>${ok>=7?'음식 고수예요! 🥇':ok>=5?'눈대중이 좋아요 👍':'틀린 음식은 다음에 더 자주 나와요'}</span></div><div class="row" style="gap:8px"><button class="btn primary" data-fdq="go">다시 하기</button><button class="btn ghost" data-fdq="close">닫기</button></div>`; }
  const q=FDQ.qs[FDQ.i], T=FDQ_T.find(x => x[0]===q.t), A=FOODK[q.a], B=FOODK[q.b], done=q.pick!=null;
  const op=f => `<button class="fdq-o ${done?(f.k===q.ans?'ok':f.k===q.pick?'no':''):''}" data-fdqa="${f.k}" ${done?'disabled':''}><b>${esc(f.n)}</b><small>${esc(f.cat)}</small>${done?`<em>${fdqVal(q.t,f)}</em>`:''}</button>`;
  return `<div class="spread small muted" style="margin:4px 0 6px"><span>${FDQ.i+1} / ${FDQ.qs.length}</span><span>맞힘 ${FDQ.qs.filter(x => x.pick!=null&&x.pick===x.ans).length}</span></div>
    <p class="fdq-q">${T[1]}</p><div class="fdq-ops">${op(A)}<span class="fdq-vs">vs</span>${op(B)}</div>
    ${done?`<p class="small" style="margin:8px 0">${q.pick===q.ans?'맞았어요!':'아쉬워요.'} ${esc(A.n)} 단백질 ${A.p}g·${A.kcal}kcal, ${esc(B.n)} 단백질 ${B.p}g·${B.kcal}kcal</p><button class="btn primary" data-fdq="next">${FDQ.i+1>=FDQ.qs.length?'결과 보기':'다음'}</button>`:''}`; }
/* ---------- 운동 전후 먹기: 오늘 운동 시각 기준 식사(2~3시간 전)·간식(30~60분 전)·회복(끝나고 2시간 안) 때와 몸무게에 맞춘 탄수·단백질 양, D.FOODS 조합 추천, 먹었어요 체크 14일 ---------- */
const PWF_PH=[['meal','🍚','든든한 식사',-180,-120],['pre','🍌','가벼운 간식',-60,-30],['work','🏋️','운동',0,0],['post','🥛','회복 먹기',0,120]];
function pwfAt(){ const P=LS.get('pwf',{}), t=today(); if(P.at&&P.at.d===t&&/^\d\d:\d\d$/.test(P.at.v)) return P.at.v;
  const l=S.logs.filter(x => x.date===t&&x.start).slice(-1)[0]; if(l&&typeof l.start==='number'){ const z=new Date(l.start); return `${pad(z.getHours())}:${pad(z.getMinutes())}`; } if(l&&/^\d\d:\d\d/.test(l.start)) return String(l.start).slice(0,5); return settings.time||'19:00'; }
const pwfMin = v => { const [h,m]=String(v).split(':').map(Number); return h*60+(m||0); };
const pwfHM = m => { m=((Math.round(m)%1440)+1440)%1440; return `${pad(Math.floor(m/60))}:${pad(m%60)}`; };
function pwfNeed(){ const bw=+settings.weight||65, g=settings.goal||'fit', lose=g==='lose';
  return { pre:{c:Math.round(Math.min(50,Math.max(20,bw*(lose?.3:.5)))), p:10},
    post:{p:Math.round(Math.min(40,Math.max(20,bw*.3))), c:Math.round(Math.min(90,Math.max(15,bw*(lose?.3:g==='muscle'||g==='strength'?1:.6))))} }; }
function pwfPick(kind){ const N=pwfNeed()[kind], F=D.FOODS.filter(f => !['음료','외식'].includes(f.cat)&&f.n.indexOf('라면')<0&&(kind==='post'||(f.f<=7&&['곡류','과일','유제품','간식','단백질'].includes(f.cat)))&&f.kcal<=(kind==='pre'?250:650));
  const sc=L => { const t={kcal:0,p:0,c:0,f:0}; L.forEach(f => ['kcal','p','c','f'].forEach(x => t[x]+=f[x])); const e=kind==='pre'
      ? Math.abs(t.c-N.c)/N.c+Math.abs(t.p-N.p)/25+(t.f>10?(t.f-10)/10:0)+(t.kcal>300?(t.kcal-300)/150:0)
      : Math.abs(t.p-N.p)/N.p*1.3+Math.abs(t.c-N.c)/Math.max(30,N.c)+(t.f>20?(t.f-20)/15:0); return {L,t,e:e+L.length*.06}; };
  const R=[]; F.forEach((a,i) => { R.push(sc([a])); F.slice(i+1).forEach(b => { if(a.cat!==b.cat||a.cat==='단백질') R.push(sc([a,b])); }); });
  R.sort((a,b) => a.e-b.e); const out=[], seen=new Set(); for(const r of R){ const k=r.L[0].k; if(seen.has(k)) continue; seen.add(k); out.push(r); if(out.length>=3) break; } return out; }
function pwfSlot(min){ return min<630?'b':min<900?'l':min<1200?'d':'s'; }
function pwfCardHtml(){ const P=LS.get('pwf',{eat:{}}), t=today(), at=pwfAt(), W=pwfMin(at), dur=+settings.minutes||45, now=new Date(), nm=now.getHours()*60+now.getMinutes(), N=pwfNeed(), E=(P.eat||{})[t]||{};
  const ph=nm<W-180?['wait',`운동 ${Math.round((W-nm)/60)}시간쯤 전이에요. ${pwfHM(W-180)}~${pwfHM(W-120)}에 든든하게 먹어 두면 좋아요.`]
    :nm<W-120?['meal','지금이 식사하기 좋을 때예요. 밥·고기처럼 든든하게 먹어요.']
    :nm<W-60?['gap',`${pwfHM(W-60)}부터 가벼운 간식을 먹어요. 배가 부르면 건너뛰어도 돼요.`]
    :nm<W-15?['pre','지금 가벼운 간식을 먹을 때예요. 소화 잘 되는 탄수 위주로 조금만.']
    :nm<W+dur?['work','운동 시간이에요. 1시간 넘게 하면 물을 15~20분마다 조금씩 마셔요.']
    :nm<W+dur+120?['post','운동 끝! 2시간 안에 단백질을 챙겨 먹어요.']:['done','오늘 운동 전후 먹기 시간은 지났어요. 내일도 챙겨 봐요.'];
  const span=[W-200,W+dur+140], X=m => Math.max(0,Math.min(100,(m-span[0])/(span[1]-span[0])*100));
  const bars=PWF_PH.map(([k,ic,n,a,b]) => { const s0=k==='work'?W:k==='post'?W+dur:W+a, e0=k==='work'?W+dur:k==='post'?W+dur+b:W+b;
    return `<div class="pwf-b ${k}${ph[0]===k?' on':''}" style="left:${X(s0)}%;width:${Math.max(4,X(e0)-X(s0))}%" title="${n} ${pwfHM(s0)}~${pwfHM(e0)}">${ic}</div>`; }).join('');
  const nowM=nm>=span[0]&&nm<=span[1]?`<i class="pwf-now" style="left:${X(nm)}%"></i>`:'';
  const combo=(kind,lab,need) => { const L=pwfPick(kind); return `<div class="pwf-sec"><div class="spread"><b>${lab}</b><button class="btn sm${E[kind]?' on':''}" data-pwfck="${kind}">${E[kind]?'✓ 먹었어요':'먹었어요'}</button></div>
      <p class="small muted" style="margin:2px 0 6px">${need}</p>${L.map((r,i) => `<button class="pwf-c" data-pwfadd="${kind}:${i}"><span>${r.L.map(f => esc(f.n)).join(' + ')}</span><small>탄수 ${Math.round(r.t.c)}g · 단백질 ${Math.round(r.t.p)}g · ${num(r.t.kcal)}kcal</small><em>+ 담기</em></button>`).join('')}</div>`; };
  const days=Array.from({length:14},(_,i) => addDays(t,i-13)), dots=days.map(d => { const e=(P.eat||{})[d]||{}; return `<i class="${e.pre&&e.post?'b':e.pre||e.post?'h':''}" title="${d}"></i>`; }).join('');
  let st=0; for(let i=0;i<60;i++){ const e=(P.eat||{})[addDays(t,-i)]||{}; if(e.post) st++; else if(i>0) break; }
  return `<div class="card pwf-card"><div class="spread"><h2>운동 전후 먹기 ${tip('운동 2~3시간 전에는 평소 식사, 30~60분 전에는 소화 잘 되는 탄수 위주 간식을 조금, 끝나고 2시간 안에는 단백질(몸무게 1kg당 약 0.3g)과 탄수를 함께 먹으면 힘을 내고 회복하는 데 도움이 돼요. 양은 몸무게와 목표로 어림한 값이에요. 추천 조합의 "담기"를 누르면 오늘 식단에 들어가요. 당뇨 등 질환이 있으면 의사·영양사와 먼저 상의하세요.')}</h2>
      <label class="small pwf-at">운동 <input type="time" id="pwfAt" value="${at}"></label></div>
    <p class="pwf-msg">${ph[1]}</p>
    <div class="pwf-line">${bars}${nowM}</div>
    <div class="pwf-ax small muted"><span>${pwfHM(W-180)}</span><span>${pwfHM(W)}</span><span>${pwfHM(W+dur+120)}</span></div>
    ${combo('pre','🍌 운동 전 간식',`${pwfHM(W-60)}~${pwfHM(W-30)} · 탄수 ${N.pre.c}g 안팎 + 단백질 조금, 기름진 건 피해요`)}
    ${combo('post','🥛 운동 뒤 회복',`${pwfHM(W+dur)}~${pwfHM(W+dur+120)} · 단백질 ${N.post.p}g + 탄수 ${N.post.c}g 안팎`)}
    <div class="pwf-dots"><span class="small muted">14일</span>${dots}<span class="small muted">${st>=2?`회복 먹기 ${st}일 연속`:''}</span></div></div>`; }
function pwfRedraw(){ const c=$('.pwf-card'); if(c){ const n=document.createElement('div'); n.innerHTML=pwfCardHtml(); c.replaceWith(n.firstElementChild); } }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-pwfck],[data-pwfadd]'); if(!b||!b.closest('.pwf-card')) return; const P=LS.get('pwf',{eat:{}}), t=today(); P.eat=P.eat||{};
  if(b.dataset.pwfck){ const e=P.eat[t]=P.eat[t]||{}, k=b.dataset.pwfck; if(e[k]) delete e[k]; else e[k]=1; if(!Object.keys(e).length) delete P.eat[t];
    const ks=Object.keys(P.eat).sort(); while(ks.length>90) delete P.eat[ks.shift()]; LS.set('pwf',P); pwfRedraw(); return; }
  const [kind,i]=b.dataset.pwfadd.split(':'), r=pwfPick(kind)[+i]; if(!r) return; const W=pwfMin(pwfAt()), slot=kind==='pre'?'s':pwfSlot(W+(+settings.minutes||45)+30), d=today();
  r.L.forEach(f => (S.meals[d]=S.meals[d]||[]).push({slot, k:f.k, q:1})); saveMeals(); toast(`${(SLOTS.find(x => x[0]===slot)||SLOTS[3])[1]}에 ${r.L.length}가지를 담았어요`); renderFood(); });
document.addEventListener('change', ev => { if(ev.target.id!=='pwfAt') return; const v=ev.target.value; if(!/^\d\d:\d\d$/.test(v)) return; const P=LS.get('pwf',{eat:{}}); P.at={d:today(),v}; LS.set('pwf',P); setTimeout(pwfRedraw); });
window.__pwf={need:pwfNeed, pick:pwfPick, at:pwfAt, html:pwfCardHtml};
/* ---------- 영양 성분표로 적기: 포장 음식 뒷면 표(기준량 g·열량·탄수·당류·단백질·지방·나트륨)를 옮겨 적고 먹은 양(g)만큼 바로 계산해 끼니에 넣기. 적은 표는 다시 쓰게 저장. gym.lbl {list[{id,n,base,k,c,su,p,f,na,used,at}] 40} ---------- */
const LBL_F=[['k','열량','kcal'],['c','탄수화물','g'],['su','당류','g'],['p','단백질','g'],['f','지방','g'],['na','나트륨','mg']];
let LBL_D={n:'',base:100,k:'',c:'',su:'',p:'',f:'',na:'',eat:100,id:null};
function lblSt(){ const v=LS.get('lbl',{}); v.list=Array.isArray(v.list)?v.list:[]; return v; }
function lblCalc(o){ const base=+o.base>0?+o.base:100, r=(+o.eat>0?+o.eat:base)/base, g=k => (+o[k]||0)*r;
  const R={r, k:Math.round(g('k')), c:Math.round(g('c')*10)/10, su:Math.round(g('su')*10)/10, p:Math.round(g('p')*10)/10, f:Math.round(g('f')*10)/10, na:Math.round(g('na'))};
  const K=Math.max(1,+o.k||0), tags=[];
  if(+o.k>0){ if((+o.p||0)*4/K>=.3) tags.push(['good','고단백']); if((+o.su||0)*4/K>=.25) tags.push(['warn','당 많음']); if((+o.f||0)*9/K>=.5) tags.push(['warn','지방 많음']); if((+o.na||0)/K*100>=300) tags.push(['warn','짠 편']); if((+o.p||0)*4/K<.1&&(+o.su||0)*4/K>=.15) tags.push(['warn','단백질 적음']); }
  R.tags=tags; return R; }
function lblCardHtml(){ const v=lblSt(), D=LBL_D, R=lblCalc(D), tg=targets(), sn=rcpSlotNow(), ok=+D.k>0;
  const pc=(a,b) => b>0?Math.round(a/b*100):0;
  return `<div class="card lbl-card"><div class="spread"><h2>🏷️ 영양 성분표로 적기 ${tip('과자·음료·도시락처럼 포장된 음식은 뒷면 "영양정보" 표를 그대로 옮겨 적으면 정확해요. 표의 기준량(예: 총 내용량 200g, 100g당, 1회 30g)과 숫자를 넣고, 실제로 먹은 양(g·ml)을 적으면 그만큼 계산해서 끼니에 넣어요. 적은 표는 아래에 저장돼 다음엔 눌러서 바로 써요. 당류·나트륨 하루 기준은 대략 50g·2,000mg으로 잡았어요.')}</h2><span class="small muted">${v.list.length?`저장 ${v.list.length}`:''}</span></div>
    ${v.list.length?`<div class="lbl-saved">${v.list.slice().sort((a,b) => (b.at||0)-(a.at||0)).slice(0,12).map(x => `<span class="lbl-sv${D.id===x.id?' on':''}"><button data-lblu="${x.id}">${esc(x.n)}<small>${x.k}kcal/${x.base}g</small></button><button class="lbl-x" data-lblx="${x.id}" aria-label="${esc(x.n)} 지우기">✕</button></span>`).join('')}</div>`:''}
    <div class="lbl-form">
      <label class="lbl-wide"><span>이름</span><input type="text" id="lblN" maxlength="24" placeholder="예: 단백질 바, 컵라면" value="${esc(D.n)}"></label>
      <label><span>기준량 g·ml</span><input type="number" inputmode="decimal" min="1" id="lblBase" data-lbf="base" value="${esc(String(D.base))}"></label>
      ${LBL_F.map(([k,n,u]) => `<label><span>${n} ${u}</span><input type="number" inputmode="decimal" min="0" step="any" data-lbf="${k}" value="${esc(String(D[k]))}"></label>`).join('')}
    </div>
    <div class="lbl-eat"><span class="small">먹은 양</span><input type="number" inputmode="decimal" min="1" id="lblEat" data-lbf="eat" value="${esc(String(D.eat))}" aria-label="먹은 양 g"><span class="small">g·ml</span>
      ${[.5,1,2].map(m => `<button class="chip" data-lblm="${m}">${m===1?'기준량':m===.5?'절반':'2배'}</button>`).join('')}</div>
    <div id="lblOut" class="lbl-out">${ok?`<div class="lbl-big"><b>${num(R.k)}</b> kcal<span>단백질 <b>${R.p}</b>g · 탄수 ${R.c}g · 지방 ${R.f}g</span></div>
      <div class="lbl-bars">${[['열량',R.k,tg.kcal,'kcal'],['단백질',R.p,tg.p,'g'],['당류',R.su,50,'g'],['나트륨',R.na,2000,'mg']].map(([n,a,b,u]) => `<div class="lbl-b"><span>${n}</span><i><em style="width:${Math.min(100,pc(a,b))}%" class="${n==='당류'||n==='나트륨'?(pc(a,b)>=40?'hi':''):''}"></em></i><small>${pc(a,b)}%</small></div>`).join('')}</div>
      <div class="small muted" style="margin-top:4px">막대는 하루 기준 대비예요(열량·단백질은 내 목표).</div>
      ${R.tags.length?`<div class="lbl-tags">${R.tags.map(([c,t]) => `<span class="lbl-t ${c}">${t}</span>`).join('')}</div>`:''}`
      :'<p class="small muted">기준량과 열량을 넣으면 먹은 만큼 계산해요.</p>'}</div>
    <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><select id="lblSlot" data-native aria-label="끼니" style="width:auto">${SLOTS.map(([k,n]) => `<option value="${k}" ${k===sn?'selected':''}>${n}</option>`).join('')}</select><button class="btn sm primary" data-lbl="add" ${ok?'':'disabled'}>${ico('plus')}${S.foodDay===today()?'오늘':esc(S.foodDay.slice(5).replace('-','/'))} 식단에 넣기</button>${D.id||D.n||D.k!==''?'<button class="btn sm ghost" data-lbl="clear">새로 적기</button>':''}</div></div>`; }
function lblRedraw(keep){ const el=document.querySelector('.lbl-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=lblCardHtml(); el.replaceWith(w.firstElementChild);
  if(keep){ const i=document.querySelector(keep); if(i){ i.focus(); try{ const L=i.value.length; i.setSelectionRange&&i.type==='text'&&i.setSelectionRange(L,L); }catch(_){} } } }
function lblOutRedraw(){ const el=document.querySelector('.lbl-card #lblOut'); if(!el) return; const w=document.createElement('div'); w.innerHTML=lblCardHtml(); const o=w.querySelector('#lblOut'); if(o) el.innerHTML=o.innerHTML;
  const b=document.querySelector('.lbl-card [data-lbl="add"]'); if(b) b.disabled=!(+LBL_D.k>0); }
document.addEventListener('input', ev => { const t=ev.target; if(!t.closest||!t.closest('.lbl-card')) return;
  if(t.id==='lblN'){ LBL_D.n=t.value; return; }
  const k=t.dataset.lbf; if(!k) return; LBL_D[k]=t.value; if(k==='base'&&!LBL_D._eatSet) { LBL_D.eat=t.value; const e=document.getElementById('lblEat'); if(e) e.value=t.value; } if(k==='eat') LBL_D._eatSet=1; lblOutRedraw(); });
document.addEventListener('click', ev => { const t=ev.target; if(!t.closest) return; let b;
  if((b=t.closest('.lbl-card [data-lblm]'))){ const base=+LBL_D.base>0?+LBL_D.base:100; LBL_D.eat=Math.round(base*+b.dataset.lblm*10)/10; LBL_D._eatSet=1; return lblRedraw(); }
  if((b=t.closest('.lbl-card [data-lblu]'))){ const x=lblSt().list.find(y => y.id===b.dataset.lblu); if(!x) return; LBL_D={n:x.n, base:x.base, k:x.k, c:x.c??'', su:x.su??'', p:x.p??'', f:x.f??'', na:x.na??'', eat:x.eat||x.base, id:x.id, _eatSet:1}; return lblRedraw(); }
  if((b=t.closest('.lbl-card [data-lblx]'))){ if(b.dataset.conf!=='1'){ b.dataset.conf='1'; b.textContent='지울까요?'; setTimeout(() => { if(b.isConnected){ b.dataset.conf=''; b.textContent='✕'; } }, 2500); return; }
    const v=lblSt(); v.list=v.list.filter(y => y.id!==b.dataset.lblx); LS.set('lbl', v); if(LBL_D.id===b.dataset.lblx) LBL_D.id=null; return lblRedraw(); }
  if((b=t.closest('.lbl-card [data-lbl]'))){ const a=b.dataset.lbl;
    if(a==='clear'){ LBL_D={n:'',base:100,k:'',c:'',su:'',p:'',f:'',na:'',eat:100,id:null}; return lblRedraw('#lblN'); }
    if(a==='add'){ const D=LBL_D; if(!(+D.k>0)) return toast('열량을 적어 주세요'); const n=(D.n||'').trim()||'포장 음식', R=lblCalc(D), sl=($('#lblSlot')||{}).value||rcpSlotNow(), d=S.foodDay||today();
      (S.meals[d]=S.meals[d]||[]).push({slot:sl, q:1, custom:{n:`${n} ${Math.round(+D.eat||+D.base)}g`, kcal:R.k, p:Math.round(R.p), c:Math.round(R.c), f:Math.round(R.f)}}); saveMeals();
      const v=lblSt(), base=+D.base>0?+D.base:100, rec={n, base, k:+D.k||0, c:+D.c||0, su:+D.su||0, p:+D.p||0, f:+D.f||0, na:+D.na||0, eat:+D.eat||base, at:Date.now()};
      let x=v.list.find(y => y.id===D.id)||v.list.find(y => y.n===n&&y.base===base);
      if(x){ Object.assign(x, rec); x.used=(x.used||0)+1; } else { x=Object.assign({id:uid(), used:1}, rec); v.list.push(x); }
      if(v.list.length>40) v.list=v.list.sort((a,b) => (b.at||0)-(a.at||0)).slice(0,40); LS.set('lbl', v); LBL_D.id=x.id;
      toast(`${SLOTS.find(y => y[0]===sl)[1]}에 ${n} ${R.k}kcal 넣었어요`); renderFood(); } } });
window.__lbl={calc:lblCalc, st:lblSt, html:lblCardHtml, D:() => LBL_D};
function fdqCardHtml(){ return `<div class="card fdq-card"><div class="spread"><h2>음식 눈치 퀴즈 ${tip('식단 탭 음식 목록에서 두 가지를 골라 단백질·열량·열량 대비 단백질을 견줘요. 값은 1회 분량 기준 어림값이에요. 틀린 음식은 다음 판에 더 자주 나와요.')}</h2><span class="small muted">${FDQ_N}문제</span></div><div id="fdqBox">${fdqInner()}</div></div>`; }
function fdqRedraw(){ const el=$('#fdqBox'); if(el) el.innerHTML=fdqInner(); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-fdq],[data-fdqa]'); if(!b) return;
  if(b.dataset.fdqa){ if(!FDQ) return; const q=FDQ.qs[FDQ.i]; if(!q||q.pick!=null) return; q.pick=b.dataset.fdqa; if(q.pick!==q.ans){ const h=LS.get('fdq',{best:0,hist:[],wrong:{}}); h.wrong=h.wrong||{}; [q.a,q.b].forEach(k => h.wrong[k]=(h.wrong[k]||0)+1); const ks=Object.keys(h.wrong); if(ks.length>30) delete h.wrong[ks[0]]; LS.set('fdq',h); } return fdqRedraw(); }
  const a=b.dataset.fdq; if(a==='go') FDQ=fdqMake(); else if(a==='close') FDQ=null;
  else if(a==='next'){ FDQ.i++; if(FDQ.i>=FDQ.qs.length){ const ok=FDQ.qs.filter(q => q.pick===q.ans).length, h=LS.get('fdq',{best:0,hist:[],wrong:{}}), first=!(h.days||{})[today()];
    FDQ.qs.filter(q => q.pick===q.ans).forEach(q => { if(h.wrong){ [q.a,q.b].forEach(k => { if(h.wrong[k]>1) h.wrong[k]--; else delete h.wrong[k]; }); } });
    h.best=Math.max(h.best||0,ok); h.hist=[{d:today(),ok}].concat(h.hist||[]).slice(0,30); h.days=h.days||{}; h.days[today()]=1; LS.set('fdq',h); if(first&&ok>0){ wkgPoints(3); toast(`${ok}/${FDQ_N} 맞혔어요 · 누크 포인트 +3`); } } }
  fdqRedraw(); });
window.__fdq={make:fdqMake, html:fdqCardHtml, get:() => FDQ};
function rcpCardHtml(){ const C=rcpSt(), L=rcpLeft(), list=rcpList(), sn=rcpSlotNow();
  const row=r => { const op=RCP_OPEN===r[0], fv=C.fav.includes(r[0]), m=C.made[r[0]]||0;
    return `<div class="rcp-r ${op?'op':''}"><button class="rcp-h" data-rcpo="${r[0]}" aria-expanded="${op}"><span class="rcp-i">${r[1]}</span><span class="grow"><b>${esc(r[2])}</b><small>${r[6]}kcal · 단백질 ${r[7]}g · ${r[5]}분 · ${RCP_T[r[4]]}${m?` · ${m}번 만듦`:''}</small></span><span class="rcp-p">${Math.round(r[7]/r[6]*100)}<small>g/100kcal</small></span></button>
      ${op?`<div class="rcp-d"><div class="chips">${r[10].map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div><ol>${r[11].map(x => `<li>${esc(x)}</li>`).join('')}</ol>
        <p class="small muted" style="margin:0 0 8px">탄수 ${r[8]}g · 지방 ${r[9]}g · 1인분 대략 값이에요.</p>
        <div class="row" style="gap:6px;flex-wrap:wrap"><select id="rcpSlot" aria-label="끼니">${SLOTS.map(([k,n]) => `<option value="${k}" ${k===sn?'selected':''}>${n}</option>`).join('')}</select><button class="btn sm primary" data-rcpadd="${r[0]}">${ico('plus')}${S.foodDay===today()?'오늘':fmtDay(S.foodDay)} 식단에 넣기</button><button class="btn sm ghost" data-rcpfav="${r[0]}" aria-pressed="${fv}">${fv?'★ 저장됨':'☆ 저장'}</button></div></div>`:''}</div>`; };
  return `<div class="card rcp-card"><h2>🍳 고단백 간단 레시피 ${tip('집에서 10~20분이면 만드는 단백질 많은 음식이에요. 숫자는 1인분 대략 값이고, 오른쪽 숫자는 100kcal당 단백질(g)이라 클수록 가볍게 단백질을 채워요. "추천"은 보고 있는 날 남은 단백질·열량과 지금 시간에 맞춰 골라요.')}</h2>
    <p class="small" style="margin:0 0 8px">${L.p>0?`${S.foodDay===today()?'오늘':fmtDay(S.foodDay)} 단백질 <b>${L.p}g</b> 남았어요${L.kcal>0?` · 열량 ${num(L.kcal)}kcal 여유`:' · 열량은 다 찼어요'}.`:'단백질 목표를 채웠어요. 👍 내일 끼니를 미리 골라 둬도 좋아요.'}</p>
    <div class="chips rcp-cats">${RCP_C.map(([k,n]) => `<button class="chip ${RCP_CAT===k?'on':''}" data-rcpc="${k}">${n}${k==='fav'&&C.fav.length?` ${C.fav.length}`:''}</button>`).join('')}</div>
    <div class="rcp-list">${list.length?list.map(row).join(''):`<p class="small muted">${RCP_CAT==='fav'?'레시피를 펼쳐 ☆ 저장을 누르면 여기 모여요.':'맞는 레시피가 없어요.'}</p>`}</div></div>`; }
function rcpRedraw(){ const el=document.querySelector('.rcp-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=rcpCardHtml(); el.replaceWith(w.firstElementChild); }
document.addEventListener('click', ev => { const t=ev.target; let b;
  if((b=t.closest('[data-rcpc]'))){ RCP_CAT=b.dataset.rcpc; RCP_OPEN=null; return rcpRedraw(); }
  if((b=t.closest('[data-rcpo]'))){ RCP_OPEN=RCP_OPEN===b.dataset.rcpo?null:b.dataset.rcpo; return rcpRedraw(); }
  if((b=t.closest('[data-rcpfav]'))){ const C=rcpSt(), k=b.dataset.rcpfav; C.fav=C.fav.includes(k)?C.fav.filter(x => x!==k):[...C.fav,k].slice(-16); LS.set('rcp', C); return rcpRedraw(); }
  if((b=t.closest('[data-rcpadd]'))){ const r=RCP.find(x => x[0]===b.dataset.rcpadd); if(!r) return; const sl=($('#rcpSlot')||{}).value||rcpSlotNow(), d=S.foodDay||today();
    (S.meals[d]=S.meals[d]||[]).push({slot:sl, q:1, custom:{n:r[2], kcal:r[6], p:r[7], c:r[8], f:r[9]}}); saveMeals();
    const C=rcpSt(); C.made[r[0]]=(C.made[r[0]]||0)+1; C.n++; LS.set('rcp', C); RCP_OPEN=null; toast(`${josa(r[2],"을","를")} ${SLOTS.find(x => x[0]===sl)[1]}에 넣었어요`); renderFood(); } });
window.__rcp={RCP, rec:rcpRec, left:rcpLeft, html:rcpCardHtml};
/* ---------- 이번 주 식물 30가지: 채소·과일·곡물·콩·견과·허브를 주(월~일)마다 몇 가지 먹었는지. 식단 기록에서 자동으로 찾고 직접도 체크. gym.plant {wk:{월요일:{k:날}},cust:[{k,n,g}],paid:{월요일:1}} ---------- */
const PLN_G=[['veg','🥦','채소'],['fruit','🍎','과일'],['grain','🌾','통곡물'],['leg','🫘','콩'],['nut','🥜','견과·씨앗'],['herb','🌿','허브·양념']];
const PLN=[['broc','브로콜리','veg',['브로콜리']],['cab','양배추','veg',['양배추']],['nap','배추(김치)','veg',['배추','김치']],['spin','시금치','veg',['시금치']],['let','상추','veg',['상추','쌈']],['carr','당근','veg',['당근']],['onion','양파','veg',['양파']],['tom','토마토','veg',['토마토']],['pap','파프리카','veg',['파프리카','피망']],['cuc','오이','veg',['오이']],['zuc','애호박','veg',['애호박','호박']],['mush','버섯','veg',['버섯']],['rad','무','veg',['무생채','깍두기','뭇국']],['pot','감자','veg',['감자']],['swp','고구마','veg',['고구마']],['ksp','깻잎','veg',['깻잎']],['sprout','콩나물','veg',['콩나물']],['sea','김·미역','veg',['미역','다시마','김밥']],['egp','가지','veg',['가지']],['corn','옥수수','veg',['옥수수']],
  ['ban','바나나','fruit',['바나나']],['app','사과','fruit',['사과']],['berry','블루베리','fruit',['블루베리','베리']],['straw','딸기','fruit',['딸기']],['tang','귤·오렌지','fruit',['귤','오렌지','한라봉']],['grape','포도','fruit',['포도']],['kiwi','키위','fruit',['키위']],['pear','배','fruit',['배 1','배즙']],['pers','감','fruit',['단감','홍시','곶감']],['avo','아보카도','fruit',['아보카도']],['wmel','수박·참외','fruit',['수박','참외','멜론']],['peach','복숭아','fruit',['복숭아']],
  ['brown','현미','grain',['현미']],['oat','귀리','grain',['오트','귀리']],['wheat','통밀','grain',['통밀']],['barley','보리','grain',['보리']],['multi','잡곡','grain',['잡곡']],['quinoa','퀴노아','grain',['퀴노아']],['buck','메밀','grain',['메밀']],
  ['soy','대두(두부·된장)','leg',['두부','된장','두유','청국장','콩자반']],['chick','병아리콩','leg',['병아리콩','후무스']],['bean','강낭콩·검은콩','leg',['강낭콩','검은콩','서리태']],['lent','렌틸콩','leg',['렌틸']],['peas','완두콩','leg',['완두']],['edam','풋콩(에다마메)','leg',['에다마메','풋콩']],
  ['alm','아몬드','nut',['아몬드']],['wal','호두','nut',['호두']],['pea','땅콩','nut',['땅콩']],['cash','캐슈너트','nut',['캐슈']],['ses','참깨·들깨','nut',['참깨','들깨']],['chia','치아씨드','nut',['치아']],['flax','아마씨','nut',['아마씨']],['pump','호박씨','nut',['호박씨']],
  ['gar','마늘','herb',['마늘']],['gin','생강','herb',['생강']],['scal','파','herb',['대파','쪽파']],['chili','고추·고춧가루','herb',['고추','고춧가루','떡볶이','제육']],['pep','후추','herb',['후추']],['cin','계피','herb',['계피','시나몬']],['basil','바질·허브','herb',['바질','허브','파슬리']],['curry','강황(카레)','herb',['카레','강황']]];
let PLN_TAB='veg';
function plnSt(){ const P=Object.assign({wk:{},cust:[],paid:{}}, LS.get('plant',{})); P.wk=P.wk||{}; P.cust=P.cust||[]; P.paid=P.paid||{}; return P; }
function plnAll(P){ return PLN.concat((P||plnSt()).cust.map(c => [c.k,c.n,c.g,[]])); }
function plnAuto(ws){ const out={}, L=PLN.filter(p => p[3].length); for(let i=0;i<7;i++){ const d=addDays(ws,i); if(d>today()) break; (S.meals[d]||[]).forEach(m => { const f=foodOf(m); if(!f||!f.n) return; L.forEach(p => { if(!out[p[0]]&&p[3].some(w => f.n.indexOf(w)>=0)) out[p[0]]=d; }); }); } return out; }
function plnWeek(ws, P){ P=P||plnSt(); const man=P.wk[ws]||{}, auto=plnAuto(ws), all=plnAll(P), got={}; all.forEach(p => { if(man[p[0]]) got[p[0]]={d:man[p[0]],m:1}; else if(auto[p[0]]) got[p[0]]={d:auto[p[0]],a:1}; });
  let n=0; all.forEach(p => { if(got[p[0]]) n+=p[2]==='herb'?.25:1; }); return {got, n:Math.round(n*4)/4, auto}; }
function plnPay(){ const ws=weekStart(today()), P=plnSt(), W=plnWeek(ws,P); if(W.n>=30&&!P.paid[ws]){ P.paid[ws]=1; LS.set('plant',P); wkgPoints(10); toast('이번 주 식물 30가지 달성! 누크 포인트 +10'); } }
function plnCardHtml(){ const P=plnSt(), ws=weekStart(today()), W=plnWeek(ws,P), all=plnAll(P), pct=Math.min(100,W.n/30*100);
  const by={}; PLN_G.forEach(g => by[g[0]]=all.filter(p => p[2]===g[0]).filter(p => W.got[p[0]]).length);
  const hist=Array.from({length:8},(_,i) => { const w=addDays(ws,-7*(7-i)); return {w, n:i===7?W.n:plnWeek(w,P).n}; }), mx=Math.max(30,...hist.map(h => h.n));
  const bars=hist.map(h => `<div class="pln-b${h.w===ws?' now':''}" title="${fmtDay(h.w)}주 ${h.n}가지"><i style="height:${Math.max(2,Math.round(h.n/mx*44))}px" class="${h.n>=30?'ok':''}"></i><small>${h.n?Math.round(h.n):''}</small></div>`).join('');
  const chips=all.filter(p => p[2]===PLN_TAB).map(p => { const g=W.got[p[0]]; return `<button class="chip pln-c${g?' on':''}${g&&g.a?' auto':''}" data-pln="${p[0]}" ${g&&g.a?'title="식단 기록에서 찾았어요"':''}>${g?(g.a?'🍽 ':'✓ '):''}${esc(p[1])}</button>`; }).join('');
  const miss=PLN_G.filter(g => g[0]!=='herb'&&!by[g[0]]).map(g => g[2]), dn=Math.max(1,Math.min(7,(parseYmd(today())-parseYmd(ws))/864e5+1)), pace=Math.round(W.n/dn*7);
  return `<div class="card pln-card"><div class="spread"><h2>🥗 이번 주 식물 30가지 ${tip('채소·과일·통곡물·콩·견과·허브를 일주일(월~일)에 서로 다른 30가지 먹어 보는 도전이에요. 여러 가지 식물을 먹을수록 장 속 미생물이 다양해진다는 연구(American Gut Project)에서 나온 목표예요. 같은 식물은 여러 번 먹어도 한 가지, 허브·양념은 ¼가지로 쳐요. 식단에 적은 음식 이름에서 찾을 수 있는 건 저절로 체크돼요(🍽 표시). 진단이나 치료 목적이 아니에요.')}</h2><span class="small muted">${fmtDay(ws)}~</span></div>
    <div class="pln-top"><b>${W.n}</b><span>/ 30가지</span><div class="pln-bar"><i style="width:${pct}%"></i></div></div>
    <p class="small" style="margin:6px 0 8px">${W.n>=30?'🎉 이번 주 30가지를 채웠어요!':`${dn<7?`지금 속도면 일요일에 약 ${pace}가지예요. `:''}${miss.length?`아직 ${josa(miss.join('·'),'이','가')} 없어요.`:'모든 갈래를 골고루 먹고 있어요.'}`}</p>
    <div class="chips pln-tabs">${PLN_G.map(g => `<button class="chip${PLN_TAB===g[0]?' on':''}" data-plng="${g[0]}">${g[1]} ${g[2]}${by[g[0]]?` <b>${by[g[0]]}</b>`:''}</button>`).join('')}</div>
    <div class="chips pln-list">${chips}</div>
    <div class="row" style="gap:6px;margin-top:8px"><input id="plnIn" maxlength="14" placeholder="목록에 없는 ${PLN_G.find(g => g[0]===PLN_TAB)[2]} 더하기" style="flex:1;min-width:0"><button class="btn sm" data-plnadd="1">${ico('plus')}더하기</button></div>
    <div class="pln-hist">${bars}</div><p class="small muted" style="margin:2px 0 0">최근 8주 · 30가지 넘은 주는 초록</p></div>`; }
function plnRedraw(){ const el=document.querySelector('.pln-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=plnCardHtml(); el.replaceWith(w.firstElementChild); }
function plnAdd(){ const inp=$('#plnIn'); if(!inp) return; const n=inp.value.trim(); if(!n) return; const P=plnSt(); if(plnAll(P).some(p => p[1]===n)){ toast('이미 목록에 있어요'); return; }
  const k='c'+uid(); P.cust=[...P.cust,{k,n,g:PLN_TAB}].slice(-30); const ws=weekStart(today()); (P.wk[ws]=P.wk[ws]||{})[k]=today(); LS.set('plant',P); plnPay(); plnRedraw(); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-pln],[data-plng],[data-plnadd]'); if(!b||!b.closest('.pln-card')) return;
  if(b.dataset.plng){ PLN_TAB=b.dataset.plng; return plnRedraw(); } if(b.dataset.plnadd) return plnAdd();
  const k=b.dataset.pln, P=plnSt(), ws=weekStart(today()), W=plnWeek(ws,P); if(W.got[k]&&W.got[k].a){ toast('식단 기록에서 찾은 거라 식단에서 빼면 지워져요'); return; }
  const m=P.wk[ws]=P.wk[ws]||{}; if(m[k]) delete m[k]; else m[k]=today(); const ks=Object.keys(P.wk).sort(); while(ks.length>12) delete P.wk[ks.shift()]; Object.keys(P.paid).forEach(w => { if(w<addDays(ws,-84)) delete P.paid[w]; });
  LS.set('plant',P); plnPay(); plnRedraw(); });
document.addEventListener('keydown', ev => { if(ev.key==='Enter'&&ev.target.id==='plnIn'){ ev.preventDefault(); plnAdd(); } });
setTimeout(() => { try{ plnPay(); }catch(e){} }, 1600);
window.__pln={PLN, week:plnWeek, auto:plnAuto, html:plnCardHtml, st:plnSt};
/* ---------- 도시락 미리 만들기(밀프렙): 단백질·탄수·채소 고르면 내 목표(끼니당 30%)에 맞춘 한 통 구성·장보기 생 무게·만드는 순서, 끼니에 담기. gym.mpr {days,per,pr,cb,vg,oil,n} ---------- */
const MPR_P=[['chk','닭가슴살',165,31,0,3.6,1.33,'오븐 200℃ 20분 또는 삶기 15분'],['beef','소고기 우둔',180,30,0,6,1.4,'팬에 센 불 3~4분씩'],['pork','돼지 안심',143,26,0,3.5,1.35,'팬에 중불 5분씩, 속까지 익히기'],['salmon','연어',206,22,0,13,1.25,'오븐 200℃ 12분'],['tofu','두부(구이)',110,11,2,6.5,1.1,'물기 빼고 팬에 노릇하게'],['egg','삶은 계란',155,13,1,11,1,'끓는 물 10분 → 찬물']];
const MPR_C=[['rice','현미밥',150,3,32,1,.42,'쌀','밥솥(현미 모드)'],['swp','고구마(찐)',86,1.6,20,.1,1,'생','찜기 30분 또는 오븐 200℃ 40분'],['pasta','통밀 파스타',150,6,30,1,.4,'마른 면','끓는 물 9~10분'],['pot','감자(찐)',87,2,20,.1,1,'생','찜기 25분'],['oat','오트밀(익힌)',71,2.5,12,1.5,.17,'마른 귀리','우유·물 넣고 전자레인지 2분']];
const MPR_V=[['broc','브로콜리',35,2.4,7,.4,'끓는 물 1분 데치기'],['cab','양배추',25,1.3,6,.1,'채 썰어 생으로·쪄서'],['pap','파프리카',31,1,6,.3,'썰어서 생으로'],['spin','시금치',23,2.9,3.6,.4,'데쳐서 물기 꼭'],['tom','방울토마토',18,.9,3.9,.2,'씻어서 그대로']];
function mprSt(){ return Object.assign({days:5,per:1,pr:'chk',cb:'rice',vg:'broc',oil:1,n:0}, LS.get('mpr',{})); }
function mprCalc(st){ const tg=targets(), K=tg.kcal*.3, Pt=tg.p*.3, P=MPR_P.find(x => x[0]===st.pr)||MPR_P[0], C=MPR_C.find(x => x[0]===st.cb)||MPR_C[0], V=MPR_V.find(x => x[0]===st.vg)||MPR_V[0], vg=100, oil=st.oil?10:0;
  let cg=150, pg=120; for(let k=0;k<3;k++){ pg=Math.max(60, Math.min(300, (Pt-C[3]*cg/100-V[3])/P[3]*100)); const rem=K-P[2]*pg/100-V[2]-oil*8.8; cg=Math.max(50, Math.min(300, rem/C[2]*100)); }
  { const short=K-(P[2]*pg/100+C[2]*cg/100+V[2]+oil*8.8); if(short>40) pg=Math.min(300, pg+short/P[2]*100); }
  pg=Math.round(pg/10)*10; cg=Math.round(cg/10)*10; const tot={kcal:P[2]*pg/100+C[2]*cg/100+V[2]+oil*8.8, p:P[3]*pg/100+C[3]*cg/100+V[3], c:P[4]*pg/100+C[4]*cg/100+V[4], f:P[5]*pg/100+C[5]*cg/100+V[5]+oil};
  const boxes=st.days*st.per; return {P,C,V,pg,cg,vg,oil,tot,K,Pt,boxes}; }
function mprCardHtml(){ const st=mprSt(), R=mprCalc(st), pick=(L,k,key) => `<div class="mpr-ch">${L.map(x => `<button class="chip${x[0]===k?' on':''}" data-mpr="${key}:${x[0]}">${x[1]}</button>`).join('')}</div>`;
  const raw=g => g>=1000?`${(g/1000).toFixed(1)}kg`:`${Math.round(g/10)*10}g`, eggs=R.P[0]==='egg'?Math.ceil(R.pg*R.boxes/50):0;
  const steps=[[R.C[8]||'', R.C[1]],[R.P[7], R.P[1]],[R.V[6], R.V[1]]].filter(x => x[0]);
  return `<div class="card mpr-card"><div class="spread"><h2>🍱 도시락 미리 만들기 ${tip('주말에 며칠 치 도시락을 한 번에 만들어 두는 방법(밀프렙)이에요. 고른 재료로 내 목표 열량·단백질의 30%(한 끼)에 맞춰 한 통 구성을 계산해요. 무게는 익힌 뒤 기준이고, 장보기 양은 익히기 전(생·마른) 무게로 어림했어요. 냉장은 3일 안에 먹고, 그 뒤 날 것은 바로 냉동했다가 전날 밤 냉장실로 옮겨 녹여요.')}</h2><span class="small muted">한 통 ${num(R.tot.kcal)}kcal</span></div>
    <div class="row small" style="gap:8px;align-items:center;flex-wrap:wrap;margin:4px 0 6px"><select id="mprDays" style="width:auto">${[3,4,5,6,7].map(n => `<option value="${n}"${n===st.days?' selected':''}>${n}일 치</option>`).join('')}</select><select id="mprPer" style="width:auto"><option value="1"${st.per===1?' selected':''}>하루 1통(점심)</option><option value="2"${st.per===2?' selected':''}>하루 2통(점심·저녁)</option></select><label style="display:flex;gap:4px;align-items:center"><input type="checkbox" id="mprOil"${st.oil?' checked':''} style="width:auto">올리브유 1큰술</label></div>
    <div class="small muted">단백질</div>${pick(MPR_P,st.pr,'pr')}<div class="small muted">탄수화물</div>${pick(MPR_C,st.cb,'cb')}<div class="small muted">채소</div>${pick(MPR_V,st.vg,'vg')}
    <div class="mpr-box"><div class="mpr-it"><b>${R.P[1]}</b><span>${R.pg}g</span></div><div class="mpr-it"><b>${R.C[1]}</b><span>${R.cg}g</span></div><div class="mpr-it"><b>${R.V[1]}</b><span>${R.vg}g</span></div>${R.oil?'<div class="mpr-it"><b>올리브유</b><span>1큰술</span></div>':''}</div>
    <p class="small" style="margin:6px 0 0">한 통 열량 <b>${num(R.tot.kcal)}</b>kcal · 단백질 <b>${Math.round(R.tot.p)}</b>g · 탄수 ${Math.round(R.tot.c)}g · 지방 ${Math.round(R.tot.f)}g <span class="muted">(한 끼 목표 ${num(R.K)}kcal·단백질 ${Math.round(R.Pt)}g)</span></p>
    <div class="mpr-shop"><b class="small">🛒 ${R.boxes}통 장보기(익히기 전 무게)</b><ul class="small"><li>${R.P[1]} ${eggs?`${eggs}개`:raw(R.pg*R.P[6]*R.boxes)}</li><li>${R.C[7]==='생'?R.C[1].replace(/\(.*\)/,''):`${R.C[1].replace(/\(.*\)/,'')} ${R.C[7]}`} ${raw(R.cg*R.C[6]*R.boxes)}</li><li>${R.V[1]} ${raw(R.vg*R.boxes)}</li><li>도시락 통 ${R.boxes}개</li></ul></div>
    <div class="mpr-shop"><b class="small">👩‍🍳 만드는 순서(약 1시간)</b><ol class="small">${steps.map(([how,n]) => `<li>${n}: ${how}</li>`).join('')}<li>한 김 식힌 뒤 통에 나눠 담기 · ${st.days>3?`${st.days-3}일 치는 바로 냉동`:'모두 냉장'}</li></ol></div>
    <div class="row" style="gap:8px;margin-top:8px"><button class="btn sm primary" data-mpradd="l">오늘 점심에 한 통 담기</button><button class="btn sm ghost" data-mpradd="d">저녁에 담기</button></div></div>`; }
function mprRedraw(){ const el=document.querySelector('.mpr-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=mprCardHtml(); el.replaceWith(w.firstElementChild); }
function mprPut(o){ LS.set('mpr', Object.assign(mprSt(), o)); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-mpr]'); if(b){ const [k,v]=b.dataset.mpr.split(':'); mprPut({[k]:v}); return mprRedraw(); }
  const a=ev.target.closest('[data-mpradd]'); if(a){ const st=mprSt(), R=mprCalc(st), d=S.foodDay||today(), sl=a.dataset.mpradd;
    (S.meals[d]=S.meals[d]||[]).push({slot:sl, q:1, custom:{n:`도시락(${R.P[1]}·${R.C[1].replace(/\(.*\)/,'')})`, kcal:Math.round(R.tot.kcal), p:Math.round(R.tot.p), c:Math.round(R.tot.c), f:Math.round(R.tot.f)}}); saveMeals(); mprPut({n:st.n+1});
    toast(`도시락을 ${sl==='l'?'점심':'저녁'}에 넣었어요`); renderFood(); } });
document.addEventListener('change', ev => { const t=ev.target; if(t.id==='mprDays') mprPut({days:+t.value}); else if(t.id==='mprPer') mprPut({per:+t.value}); else if(t.id==='mprOil') mprPut({oil:t.checked?1:0}); else return; setTimeout(mprRedraw); });
window.__mpr={calc:mprCalc, st:mprSt, html:mprCardHtml};
/* ---------- 단백질 나눠 먹기: 끼니마다 몸무게×0.4g 안팎이면 근육 만들기에 좋다는 연구 기준으로 끼니별 막대 ---------- */
function protSplitHtml(d){ const per=Math.round(bw()*.4), by=SLOTS.map(([k,n]) => [n, Math.round(mealsOf(d).filter(m => m.slot===k).reduce((a,m) => a+((foodOf(m)||{}).p||0)*(m.q||1),0))]), tot=by.reduce((a,x) => a+x[1],0);
  if(!tot) return ''; const ok=by.filter(x => x[1]>=per*.8).length, mx=Math.max(per*1.6,...by.map(x => x[1]));
  const msg=ok>=3?'끼니마다 고르게 잘 나눠 먹었어요':by.some(x => x[1]>per*2)?'한 끼에 몰려 있어요. 조금 덜어 다른 끼니로 옮기면 더 좋아요':`${by.filter(x => x[1]<per*.8&&x[0]!=='간식').map(x => x[0]).join('·')||'다른 끼니'}에 단백질을 조금 더해 보세요`;
  return `<div class="card ps-card"><h2>단백질 나눠 먹기 ${tip(`한 번에 많이 먹는 것보다 끼니마다 몸무게 1kg당 0.4g쯤(지금 ${per}g) 나눠 먹으면 근육 만드는 데 더 도움이 된다는 연구가 많아요. 하루 3~4번이 흔한 방법이에요.`)}</h2>
    <div class="ps-bars">${by.map(([n,p]) => `<div class="ps-b"><small>${n}</small><div class="ps-t"><i style="width:${Math.min(100,p/mx*100)}%" class="${p>=per*.8?'ok':''}"></i><em style="left:${per/mx*100}%"></em></div><b>${p}g</b></div>`).join('')}</div>
    <p class="small muted" style="margin:8px 0 0">${msg} · 끼니 기준선 ${per}g</p></div>`; }
/* ---------- 영양제·보충제 체크: gym.supp {items[{id,n,dose}], log{날짜:[id]}} 기기에만 ---------- */
const SUPP_PRE=[['크레아틴','5g'],['단백질 보충제','1스쿱'],['비타민 D','1정'],['오메가3','1정'],['마그네슘','1정'],['종합비타민','1정']];
function suppData(){ return LS.get('supp',{items:[],log:{}}); }
function suppStreak(S2, id){ let n=0, d=today(); if(!(S2.log[d]||[]).includes(id)) d=addDays(d,-1); while((S2.log[d]||[]).includes(id)){ n++; d=addDays(d,-1); } return n; }
function suppCardHtml(d){ const S2=suppData(), took=S2.log[d]||[], days=Array.from({length:14},(_,i) => addDays(today(), i-13));
  return `<div class="card sp-card2"><div class="spread"><h2>영양제·보충제 ${tip('먹는 영양제를 넣어 두고 매일 눌러 체크해요. 빠뜨린 날이 한눈에 보여요. 무엇을 얼마나 먹을지는 의사·약사와 상의해요. 이 기록은 이 기기에만 저장돼요.')}</h2><button class="btn sm" id="suppAdd">${ico('plus')}추가</button></div>
    ${S2.items.length?`<div class="supp-list">${S2.items.map(it => { const on=took.includes(it.id), st=suppStreak(S2, it.id);
        return `<div class="supp-row"><button class="supp-chk ${on?'on':''}" data-supp="${it.id}" aria-pressed="${on}">${on?'✓':''}</button><div class="grow"><b>${esc(it.n)}</b><small>${esc(it.dose||'')}${st>1?` · ${st}일 연속`:''}</small></div>
          <div class="supp-dots" aria-hidden="true">${days.map(x => `<i class="${(S2.log[x]||[]).includes(it.id)?'on':''}${x===d?' cur':''}"></i>`).join('')}</div><button class="link" data-suppdel="${it.id}" aria-label="${esc(it.n)} 빼기">빼기</button></div>`; }).join('')}</div>
      <p class="small muted" style="margin:8px 0 0">점은 최근 14일이에요${took.length===S2.items.length?' · 오늘 모두 챙겼어요':''}</p>`
      :`<p class="small muted" style="margin:6px 0 10px">자주 먹는 걸 눌러 넣어요.</p><div class="chips">${SUPP_PRE.map(([n,ds]) => `<button class="chip" data-supppre="${esc(n)}|${esc(ds)}">${esc(n)}</button>`).join('')}</div>`}</div>`; }
function bindSupp(v, d){ const save=S2 => { LS.set('supp', S2); try{ gymBadges(); }catch(e){} renderFood(); };
  $$('[data-supp]',v).forEach(b => b.onclick=() => { const S2=suppData(), L=S2.log[d]=S2.log[d]||[], id=b.dataset.supp, i=L.indexOf(id); if(i>=0) L.splice(i,1); else { L.push(id); navigator.vibrate&&navigator.vibrate(15); } if(!L.length) delete S2.log[d]; save(S2); });
  $$('[data-suppdel]',v).forEach(b => b.onclick=() => { const S2=suppData(); S2.items=S2.items.filter(x => x.id!==b.dataset.suppdel); save(S2); });
  const add=(n,ds) => { const S2=suppData(); if(S2.items.length>=10) return toast('10개까지 넣을 수 있어요'); if(S2.items.some(x => x.n===n)) return toast('이미 있어요'); S2.items.push({id:'s'+Date.now().toString(36)+S2.items.length, n:n.slice(0,20), dose:(ds||'').slice(0,20)}); save(S2); };
  $$('[data-supppre]',v).forEach(b => b.onclick=() => { const [n,ds]=b.dataset.supppre.split('|'); add(n,ds); });
  $('#suppAdd',v) && ($('#suppAdd',v).onclick=() => openSheet(`<h2>영양제·보충제 추가</h2><div class="fgrid"><label class="f"><span class="lt">이름</span><input id="spN" type="text" maxlength="20" placeholder="예: 비타민 C"></label><label class="f"><span class="lt">먹는 양(선택)</span><input id="spD" type="text" maxlength="20" placeholder="예: 1정, 아침"></label></div>
      <div class="chips" style="margin-top:10px">${SUPP_PRE.map(([n,ds]) => `<button class="chip" data-pp="${esc(n)}|${esc(ds)}">${esc(n)}</button>`).join('')}</div>
      <div class="foot"><button class="btn ghost" id="spX">닫기</button><button class="btn primary" id="spOk">${ico('check')}넣기</button></div>`, sh => {
      $$('[data-pp]',sh).forEach(b => b.onclick=() => { const [n,ds]=b.dataset.pp.split('|'); $('#spN',sh).value=n; $('#spD',sh).value=ds; });
      $('#spX',sh).onclick=closeSheet; $('#spOk',sh).onclick=() => { const n=$('#spN',sh).value.trim(); if(!n) return toast('이름을 적어 주세요'); const ds=$('#spD',sh).value.trim(); closeSheet(); add(n, ds); }; })); }
function suppFullDays(){ const S2=suppData(); if(!S2.items.length) return 0; const ids=S2.items.map(x => x.id); let n=0, d=today(); if(!ids.every(id => (S2.log[d]||[]).includes(id))) d=addDays(d,-1); while(ids.every(id => (S2.log[d]||[]).includes(id))){ n++; d=addDays(d,-1); } return n; }
/* ---------- 템포 반복 코치: 내리기-아래 멈춤-올리기-위 멈춤 초를 소리·음성으로. 세트에 x.tempo 저장, gym.tempo {n, tut} ---------- */
const TEMPO_PRE=[['3-1-1-0','근육 키우기','천천히 내리고 아래서 1초'],['2-0-1-0','기본','부드럽게 리듬 있게'],['4-2-1-1','느린 통제','자세 익히기·부상 뒤'],['2-1-X-0','힘 기르기','올릴 때 최대한 빠르게']];
let tempoState=null;
function tempoTick(hi){ try{ actx=actx||new (window.AudioContext||window.webkitAudioContext)(); const o=actx.createOscillator(), g=actx.createGain(), t=actx.currentTime; o.frequency.value=hi?1320:760; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(hi?.22:.12,t+.005); g.gain.exponentialRampToValueAtTime(.001,t+.09); o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t+.1); }catch(e){} }
function tempoRun(i){ if(tempoState||!S.session) return; const it=S.session.items[i]; if(!it) return; const e=EXK[it.k], j=it.sets.findIndex(x => !x.done); if(j<0) return toast('이 동작은 세트를 다 했어요');
  const set=it.sets[j], target=+set.reps||rx(e).target||10; let tp=settings.tempo||'3-1-1-0';
  const parse=t => t.split('-').map(x => x==='X'?0.6:+x), PH=['내려요','멈춰요','올려요','위에서'];
  const el=document.createElement('div'); el.className='ivl tempo'; el.setAttribute('role','dialog'); el.setAttribute('aria-label', e.n+' 템포');
  document.body.appendChild(el); document.documentElement.classList.add('nr-hide');
  const st=tempoState={el, i, j, n:0, ph:-1, left:0, tut:0, id:0, run:false, paused:false, t0:0};
  const close=() => { clearInterval(st.id); el.remove(); tempoState=null; document.documentElement.classList.remove('nr-hide'); try{ speechSynthesis.cancel(); }catch(er){} };
  const draw=() => { const T=parse(tp), ph=st.ph<0?null:st.ph, cyc=T.reduce((a,b) => a+b,0);
    el.innerHTML=`<header class="ivl-top"><button class="icon-btn" data-tq="x" aria-label="닫기">✕</button><b>${esc(e.n)}</b><span class="ivl-tot">${j+1}세트 / ${it.sets.length}${set.kg?` · ${set.kg}kg`:''}</span></header>
      ${st.run?'':`<div class="tq-pre">${TEMPO_PRE.map(([k,n,d]) => `<button data-tp="${k}" class="${k===tp?'on':''}"><b>${k}</b><small>${n} · ${d}</small></button>`).join('')}</div><p class="tq-note">숫자는 초예요: 내리기 - 아래 멈춤 - 올리기 - 위 멈춤. X는 최대한 빠르게. 한 번에 약 ${Math.round(cyc*10)/10}초, ${target}회면 버티는 시간 ${Math.round(cyc*target)}초예요.</p>`}
      <div class="tq-main"><div class="tq-ring ph${ph??'n'}"><span>${st.run?(ph==null?'준비':PH[ph]):'시작을 눌러요'}</span><b>${st.run&&ph!=null?Math.ceil(st.left):''}</b></div>
        <div class="tq-steps">${T.map((x,k) => `<span class="${k===ph?'on':''}">${PH[k]} ${tp.split('-')[k]}</span>`).join('')}</div>
        <div class="tq-n"><b>${st.n}</b> / ${target}회 <small>· 버틴 시간 ${Math.round(st.tut)}초</small></div></div>
      <div class="ivl-foot">${st.run?`<button class="btn" data-tq="pause">${st.paused?'이어서':'잠깐 멈춤'}</button><button class="btn primary" data-tq="done">${ico('check')}여기까지 저장</button>`:`<button class="btn primary" data-tq="go">${ico('play')}시작</button>`}</div>`; };
  const save=() => { const n=Math.max(1, st.n); close(); set.reps=n; set.done=true; set.tempo=tp; saveSession(); const g=LS.get('tempo',{n:0,tut:0}); g.n++; g.tut=Math.round(g.tut+st.tut); LS.set('tempo', g);
    try{ gymBadges(); }catch(er){} restThen(i); renderToday(); toast(`${j+1}세트 ${n}회 · 템포 ${tp} · 버틴 시간 ${Math.round(st.tut)}초`); };
  const step=() => { const T=parse(tp); let k=st.ph; do{ k=(k+1)%4; if(k===0 && st.ph>=0){ st.n++; if(st.n>=target){ ivSay('끝! 잘했어요'); navigator.vibrate&&navigator.vibrate([120,60,120]); clearInterval(st.id); draw(); setTimeout(() => { if(tempoState===st) save(); }, 900); return false; } ivSay(KO_NUM[st.n]||String(st.n)); } }while(!T[k]);
    st.ph=k; st.left=T[k]; tempoTick(true); if(st.n===0||k!==0) setTimeout(() => { if(tempoState===st && st.ph===k) ivSay(PH[k].replace('위에서','위')); }, st.n===0&&k===0?0:30); return true; };
  el.addEventListener('click', ev => { const p=ev.target.closest('[data-tp]'); if(p && !st.run){ tp=p.dataset.tp; settings.tempo=tp; saveSettings(); draw(); return; }
    const b=ev.target.closest('[data-tq]'); if(!b) return; const a=b.dataset.tq;
    if(a==='x') return close();
    if(a==='pause'){ st.paused=!st.paused; draw(); return; }
    if(a==='done'){ if(st.n<1) return toast('아직 1회도 안 했어요'); return save(); }
    if(a==='go'){ st.run=true; draw(); let c=3; ivSay('셋'); const cd=setInterval(() => { if(tempoState!==st) return clearInterval(cd); c--; if(c>0){ ivSay(c===2?'둘':'하나'); tempoTick(false); return; } clearInterval(cd); st.t0=Date.now(); step(); draw();
        st.id=setInterval(() => { if(st.paused||tempoState!==st) return; st.left-=.25; if(st.ph===0||st.ph===1||st.ph===2) st.tut+=.25; if(st.left<=0){ if(!step()) return; } else if(Math.abs(st.left-Math.round(st.left))<.01) tempoTick(false); draw(); }, 250); }, 1000); } });
  draw(); }
/* ---------- 폰으로 횟수 세기: 가속도(devicemotion)로 크게 움직인 봉우리를 셈. 기기에만, gym.sensor {n, reps} ---------- */
const SN={
  squat:{ico:'🦵', hold:'폰을 두 손으로 가슴에 붙이고', thr:1.3, gap:900},
  lunge:{ico:'🚶', hold:'폰을 가슴에 붙이고 양쪽 번갈아', thr:1.2, gap:1000},
  burpee:{ico:'🔥', hold:'폰을 바지 주머니에 깊이 넣고', thr:3.2, gap:1800},
  jack:{ico:'⭐', hold:'폰을 바지 주머니에 넣고', thr:4.0, gap:330}};
function snCardHtml(){ const g=LS.get('sensor',{n:0,reps:0}), ok=Object.keys(SN).filter(k => EXK[k]);
  if(!ok.length) return '';
  return `<div class="card sn-card"><h2>폰으로 횟수 세기 ${tip('카메라 없이 폰의 움직임 센서로 횟수를 세요. 폰을 단단히 붙이거나 주머니에 넣고 크게 움직여요. 잘 안 세지면 민감도를 바꿔 보세요. 참고용이라 실제와 한두 번 다를 수 있어요. 움직임 값은 이 기기 밖으로 나가지 않아요.')}</h2>
    <p class="sub" style="margin:-4px 0 10px">${g.n?`지금까지 ${g.n}번 · ${num(g.reps)}회 셌어요`:'화면을 보지 않아도 소리로 세 줘요'}</p>
    <div class="mob-grid">${ok.map(k => `<button class="mob-b" data-sn="${k}"><span class="mob-i">${SN[k].ico}</span><b>${esc(EXK[k].n)}</b><small>${SN[k].hold}</small></button>`).join('')}</div></div>`; }
function snDetector(cfg){ // 반환: feed(x,y,z,tMs) → 셌으면 true
  const st={base:null, sm:0, armed:true, last:-1e9, peak:0, k:cfg.k||1};
  st.feed=(x,y,z,t) => { const m=Math.sqrt(x*x+y*y+z*z); if(st.base==null) st.base=m; st.base+=(m-st.base)*.02; const d=Math.max(0, m-st.base); st.sm+=(d-st.sm)*.35; st.peak=Math.max(st.peak*.97, st.sm);
    const thr=cfg.thr*st.k; if(!st.armed && st.sm<thr*.35) st.armed=true;
    if(st.armed && st.sm>thr && t-st.last>=cfg.gap){ st.armed=false; st.last=t; return true; } return false; };
  return st; }
let snState=null;
function snRun(k){ if(snState) return; const e=EXK[k], c=SN[k]; if(!e||!c) return; const sec=e.u==='sec';
  const el=document.createElement('div'); el.className='ivl sn'; el.setAttribute('role','dialog'); el.setAttribute('aria-label', e.n+' 폰으로 세기'); document.body.appendChild(el); document.documentElement.classList.add('nr-hide');
  const st=snState={el, k, n:0, on:false, t0:0, det:snDetector({...c, k:settings.snK&&settings.snK[k]||1}), lastEv:0, wl:null, h:null, lv:0, iv:0};
  const close=() => { st.on=false; clearInterval(st.iv); st.h && window.removeEventListener('devicemotion', st.h); st.wl && st.wl.release().catch(()=>{}); el.remove(); snState=null; document.documentElement.classList.remove('nr-hide'); try{ speechSynthesis.cancel(); }catch(er){} };
  const kTxt=() => { const v=st.det.k; return v<.8?'민감하게':v>1.25?'둔하게':'보통'; };
  const draw=() => { const el2=(Date.now()-st.t0)/1000;
    el.innerHTML=`<header class="ivl-top"><button class="icon-btn" data-sq="x" aria-label="닫기">✕</button><b>${esc(e.n)}</b><span class="ivl-tot">폰으로 세기</span></header>
      <div class="sn-main"><p class="sn-hold">${c.hold} ${st.on?'움직여요':'시작을 누른 뒤 3초 안에 자세를 잡아요'}</p>
        <b class="sn-n" id="snN">${st.n}</b><small>${st.on?`${sec?'번 · ':'회 · '}${hms(el2)}`:'회'}</small>
        <div class="sn-lv"><i id="snLv" style="width:0%"></i><em style="left:${Math.min(95, 100/2.4)}%"></em></div><p class="sn-tip">막대가 세로선을 넘을 때마다 1회예요</p>
        <div class="seg sn-k">${[['.65','민감하게'],['1','보통'],['1.4','둔하게']].map(([v,n]) => `<button data-snk="${v}" class="${n===kTxt()?'on':''}">${n}</button>`).join('')}</div></div>
      <div class="ivl-foot">${st.on?`<button class="btn primary" data-sq="save">${ico('check')}끝내고 저장</button>`:`<button class="btn primary" data-sq="go">${ico('play')}시작</button>`}</div>`; };
  const onCount=() => { st.n++; const n=$('#snN',el); n && (n.textContent=st.n, n.classList.remove('pop'), void n.offsetWidth, n.classList.add('pop')); ivSay(KO_NUM[st.n]||String(st.n)); navigator.vibrate&&navigator.vibrate(25); };
  const save=() => { const n=st.n, secs=Math.max(1, Math.round((Date.now()-st.t0)/1000)); if(n<1){ toast('아직 1회도 못 셌어요'); return; } close();
    const reps=sec?secs:n, now=Date.now(), item={k, sets:[{kg:0, reps, done:true, sensor:1, ...(sec?{cnt:n}:{})}]}, ss=sessionStats({start:st.t0, end:now, items:[item]});
    S.logs.push({id:uid(), date:today(), type:'pace', name:`${e.n} 폰으로 세기`, start:st.t0, end:now, dur:Math.max(1, Math.round(secs/60)), vol:ss.vol, kcal:ss.kcal, items:[item]}); saveLogs();
    const g=LS.get('sensor',{n:0,reps:0}); g.n++; g.reps+=n; LS.set('sensor', g); try{ syncLink(); }catch(er){} try{ gymBadges(); }catch(er){} render(); toast(`${e.n} ${n}${sec?`번 (${secs}초)`:'회'} 기록했어요`); };
  const start=async () => { try{ if(window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission==='function'){ const r=await Promise.race([DeviceMotionEvent.requestPermission(), new Promise(ok => setTimeout(() => ok('granted'), 2500))]); if(r==='denied'){ toast('움직임 센서 권한이 꺼져 있어요. 브라우저 설정에서 허용해 주세요'); $$('[data-sq="go"]',el).forEach(x => x.disabled=false); return; } } }catch(er){}
    st.h=ev => { const a=ev.accelerationIncludingGravity||ev.acceleration; if(!a||a.x==null) return; st.lastEv=Date.now(); const hit=st.det.feed(a.x,a.y||0,a.z||0, ev.timeStamp||performance.now()); if(!st.on) return;
      const lv=$('#snLv',el); lv && (lv.style.width=Math.min(100, st.det.sm/(SN[k].thr*st.det.k)/2.4*100)+'%'); if(hit) onCount(); };
    window.addEventListener('devicemotion', st.h); try{ navigator.wakeLock && navigator.wakeLock.request('screen').then(w => st.wl=w).catch(()=>{}); }catch(er){}
    let cd=3; ivSay('셋'); const t=setInterval(() => { if(snState!==st) return clearInterval(t); cd--; if(cd>0){ ivSay(cd===2?'둘':'하나'); return; } clearInterval(t); st.on=true; st.t0=Date.now(); st.det.last=-1e9; st.det.armed=true; ivSay('시작'); draw();
      st.iv=setInterval(() => { if(snState!==st) return clearInterval(st.iv); const sm=$('.sn-main small',el); sm && (sm.textContent=`${sec?'번 · ':'회 · '}${hms((Date.now()-st.t0)/1000)}`); if(Date.now()-st.lastEv>3000 && Date.now()-st.t0>3000){ const h=$('.sn-hold',el); h && (h.textContent='움직임 센서 신호가 없어요. 폰에서 열어 주세요'); } }, 1000); }, 1000); };
  el.addEventListener('click', ev => { const kb=ev.target.closest('[data-snk]'); if(kb){ st.det.k=+kb.dataset.snk; settings.snK=settings.snK||{}; settings.snK[k]=st.det.k; saveSettings(); $$('[data-snk]',el).forEach(x => x.classList.toggle('on', x===kb)); return; }
    const b=ev.target.closest('[data-sq]'); if(!b) return; const a=b.dataset.sq; if(a==='x') return close(); if(a==='save') return save(); if(a==='go'){ b.disabled=true; start(); } });
  draw(); }
window.__sn={det:snDetector, st:() => snState};
/* ---------- 줄넘기 소리로 세기: 마이크로 줄이 바닥을 치는 '탁' 소리를 세요. 소리는 이 기기 밖으로 나가지 않아요 ---------- */
const RP_GOAL=[{id:'free',n:'자유롭게'},{id:'c100',n:'100회',c:100},{id:'c300',n:'300회',c:300},{id:'s60',n:'1분',s:60},{id:'s180',n:'3분',s:180}];
function rpDetector(cfg){ // feed(최대 진폭, ms) → 셌으면 true. 주변 소음(floor)을 따라가며 그보다 크게 튀는 소리만 세요
  const st={floor:.01, armed:true, last:-1e9, env:0, k:cfg.k||1, gap:cfg.gap||180};
  st.thr=() => Math.max(.035*st.k, st.floor*5*st.k);
  st.feed=(m,t) => { st.env=m; st.floor+=(m-st.floor)*(m<st.floor?.2:.004); st.floor=Math.max(.002, st.floor); const thr=st.thr();
    if(!st.armed && m<thr*.5) st.armed=true;
    if(st.armed && m>thr && t-st.last>=st.gap){ st.armed=false; st.last=t; return true; } return false; };
  return st; }
function rpWeek(){ const g=LS.get('rope',{}), D0=g.days||{}; let s=0; for(let i=0;i<7;i++) s+=D0[addDays(today(), -i)]||0; return s; }
function rpCardHtml(){ const g=LS.get('rope',{n:0,total:0,best:0,rpm:0}), wk=rpWeek();
  return `<div class="card rp-card"><h2>줄넘기 소리로 세기 ${tip('폰을 앞쪽 바닥(1~2m 안)에 세워 두고 뛰면, 줄이 바닥을 칠 때 나는 소리로 횟수를 세요. 시작 전 3초 동안 주변 소음을 듣고 맞춰요. 시끄러운 곳이면 민감도를 "둔하게"로 바꿔 보세요. 참고용이라 실제와 조금 다를 수 있어요. 소리는 녹음하거나 기기 밖으로 보내지 않아요.')}</h2>
    <p class="sub" style="margin:-4px 0 10px">${g.n?`지금까지 ${num(g.total)}회 · 한 번에 최고 ${num(g.best)}회${g.rpm?` · 최고 빠르기 분당 ${g.rpm}회`:''}${wk?` · 최근 7일 ${num(wk)}회`:''}`:'화면을 안 봐도 줄 소리로 세 줘요'}</p>
    <div class="chips">${RP_GOAL.map(o => `<button class="chip" data-rp="${o.id}">${o.n}</button>`).join('')}</div></div>`; }
let rpState=null;
function rpRun(gid){ if(rpState) return; const G0=RP_GOAL.find(o => o.id===gid)||RP_GOAL[0];
  const el=document.createElement('div'); el.className='ivl sn rp'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','줄넘기 소리로 세기'); document.body.appendChild(el); document.documentElement.classList.add('nr-hide');
  const st=rpState={el, G0, n:0, on:false, t0:0, hits:[], pk:0, det:rpDetector({k:settings.rpK||1}), ac:null, an:null, stream:null, raf:0, iv:0, wl:null, cd:0};
  const close=() => { st.on=false; cancelAnimationFrame(st.raf); clearInterval(st.iv); clearInterval(st.cd); try{ st.stream && st.stream.getTracks().forEach(t => t.stop()); }catch(er){} try{ st.ac && st.ac.close(); }catch(er){} st.wl && st.wl.release().catch(()=>{}); el.remove(); rpState=null; document.documentElement.classList.remove('nr-hide'); try{ speechSynthesis.cancel(); }catch(er){} };
  const kTxt=() => { const v=st.det.k; return v<.8?'민감하게':v>1.25?'둔하게':'보통'; };
  const rpm=() => { const now=performance.now(), r=st.hits.filter(t => now-t<6000); return r.length<5 ? 0 : Math.round((r.length-1)/((r[r.length-1]-r[0])/60000)); };
  const goalTxt=() => { const sec=st.on?(Date.now()-st.t0)/1000:0; return G0.c?`목표 ${G0.c}회 · ${hms(sec)}`:G0.s?`남은 시간 ${hms(Math.max(0, G0.s-sec))}`:hms(sec); };
  const draw=() => {
    el.innerHTML=`<header class="ivl-top"><button class="icon-btn" data-rq="x" aria-label="닫기">✕</button><b>줄넘기</b><span class="ivl-tot">${esc(G0.n)}</span></header>
      <div class="sn-main"><p class="sn-hold" id="rpHold">${st.on?'뛰어요! 줄이 바닥을 칠 때마다 셉니다':'폰을 앞쪽 바닥에 세워 두고 시작을 눌러요. 3초 동안 주변 소리를 들어요'}</p>
        <b class="sn-n" id="rpN">${st.n}</b><small id="rpT">${st.on?goalTxt():'회'}</small>
        ${G0.c?`<div class="rp-bar"><i id="rpG" style="width:${Math.min(100, st.n/G0.c*100)}%"></i></div>`:''}
        <p class="rp-rpm" id="rpR">${st.on?'빠르기 재는 중…':''}</p>
        <div class="sn-lv"><i id="rpLv" style="width:0%"></i><em style="left:${100/2.4}%"></em></div><p class="sn-tip">막대가 세로선을 넘을 때마다 1회예요</p>
        <div class="seg sn-k">${[['.65','민감하게'],['1','보통'],['1.4','둔하게']].map(([v,n]) => `<button data-rpk="${v}" class="${n===kTxt()?'on':''}">${n}</button>`).join('')}</div></div>
      <div class="ivl-foot">${st.on?`<button class="btn primary" data-rq="save">${ico('check')}끝내고 저장</button>`:`<button class="btn primary" data-rq="go">${ico('play')}시작</button>`}</div>`; };
  const save=() => { const n=st.n, secs=Math.max(1, Math.round((Date.now()-st.t0)/1000)), pk=st.pk; if(n<1){ toast('아직 1회도 못 셌어요'); return; } close();
    const min=secs/60, avg=Math.round(n/min), met=avg>=100?11.8:8.8, now=Date.now();
    S.logs.push({id:uid(), date:today(), type:'rope', name:`줄넘기 ${n}회`, start:now-secs*1000, end:now, dur:Math.max(1, Math.round(min)), vol:0, kcal:Math.round(met*bw()*min/60), items:[], rope:{n, sec:secs, rpm:avg, pk}}); saveLogs();
    const g=LS.get('rope',{n:0,total:0,best:0,rpm:0,days:{}}), first=!g.n, nb=n>(g.best||0); g.n=(g.n||0)+1; g.total=(g.total||0)+n; g.best=Math.max(g.best||0, n); g.rpm=Math.max(g.rpm||0, pk||0); g.days=g.days||{}; g.days[today()]=(g.days[today()]||0)+n;
    const ks=Object.keys(g.days).sort(); while(ks.length>60) delete g.days[ks.shift()]; LS.set('rope', g);
    try{ syncLink(); }catch(er){} try{ gymBadges(); }catch(er){} render(); toast(`줄넘기 ${n}회 (${hms(secs)}) 기록했어요${nb&&!first?' · 한 번에 최고 기록!':''}`); };
  const onHit=t => { st.n++; st.hits.push(t); if(st.hits.length>60) st.hits.shift(); const nEl=$('#rpN',el); nEl && (nEl.textContent=st.n, nEl.classList.remove('pop'), void nEl.offsetWidth, nEl.classList.add('pop'));
    const gb=$('#rpG',el); gb && G0.c && (gb.style.width=Math.min(100, st.n/G0.c*100)+'%'); if(G0.c && st.n>=G0.c){ beep && beep(880, .25); save(); } };
  const start=async () => {
    try{ st.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false, noiseSuppression:false, autoGainControl:false}}); }catch(er){ toast('마이크를 쓸 수 없어요. 브라우저에서 마이크를 허용해 주세요'); $$('[data-rq="go"]',el).forEach(x => x.disabled=false); return; }
    if(rpState!==st){ try{ st.stream.getTracks().forEach(t => t.stop()); }catch(er){} return; }
    const AC=window.AudioContext||window.webkitAudioContext; st.ac=new AC(); try{ st.ac.resume(); }catch(er){} const src=st.ac.createMediaStreamSource(st.stream); st.an=st.ac.createAnalyser(); st.an.fftSize=1024; src.connect(st.an); const buf=new Float32Array(st.an.fftSize);
    try{ navigator.wakeLock && navigator.wakeLock.request('screen').then(w => st.wl=w).catch(()=>{}); }catch(er){}
    const loop=() => { if(rpState!==st) return; st.an.getFloatTimeDomainData(buf); let m=0; for(let i=0;i<buf.length;i++){ const a=buf[i]<0?-buf[i]:buf[i]; if(a>m) m=a; } const t=performance.now(), hit=st.det.feed(m, t);
      if(st.on){ const lv=$('#rpLv',el); lv && (lv.style.width=Math.min(100, m/st.det.thr()/2.4*100)+'%'); if(hit) onHit(t); } if(rpState===st) st.raf=requestAnimationFrame(loop); };
    loop();
    let cd=3; ivSay('셋'); const h=$('#rpHold',el); h && (h.textContent='주변 소리를 듣는 중… 줄을 잡고 준비해요');
    st.cd=setInterval(() => { if(rpState!==st) return clearInterval(st.cd); cd--; if(cd>0){ ivSay(cd===2?'둘':'하나'); return; } clearInterval(st.cd); ivSay('시작');
      setTimeout(() => { if(rpState!==st) return; st.on=true; st.t0=Date.now(); st.det.armed=true; st.det.last=-1e9; draw();
        st.iv=setInterval(() => { if(rpState!==st) return clearInterval(st.iv); const T=$('#rpT',el); T && (T.textContent=goalTxt()); const r=rpm(); if(r){ st.pk=Math.max(st.pk, r); } const R=$('#rpR',el); R && (R.textContent=r?`지금 분당 ${r}회${st.pk>r?` · 최고 ${st.pk}회`:''}`:(st.n?'빠르기 재는 중…':'아직 소리가 안 들려요. 폰을 더 가까이 두세요'));
          if(G0.s && Date.now()-st.t0>=G0.s*1000){ beep && beep(880, .25); save(); } }, 500); }, 600); }, 1000); };
  el.addEventListener('click', ev => { const kb=ev.target.closest('[data-rpk]'); if(kb){ st.det.k=+kb.dataset.rpk; settings.rpK=st.det.k; saveSettings(); $$('[data-rpk]',el).forEach(x => x.classList.toggle('on', x===kb)); return; }
    const b=ev.target.closest('[data-rq]'); if(!b) return; const a=b.dataset.rq; if(a==='x') return close(); if(a==='save') return save(); if(a==='go'){ b.disabled=true; start(); } });
  draw(); }
window.__rp={det:rpDetector, st:() => rpState};
/* ---------- 균형 흔들림 재기: 폰을 가슴에 대고 30초 서 있으면 움직임 센서로 몸의 흔들림을 재요. gym.bsway {n, last{자세:{sc,sw,d}}, best{자세}, hist} ---------- */
const BS=[{k:'feet', n:'두 발 모으기', ico:'🦶', d:'발을 붙이고 서요'}, {k:'tandem', n:'일자로 서기', ico:'👣', d:'한 발 뒤꿈치를 다른 발 앞꿈치에'}, {k:'oneL', n:'왼발로 서기', ico:'🦩', d:'오른발을 살짝 들어요'}, {k:'oneR', n:'오른발로 서기', ico:'🦩', d:'왼발을 살짝 들어요'}, {k:'eyes', n:'눈 감고 두 발', ico:'🙈', d:'소리로 알려 드려요'}];
const BS_SEC=30;
const bsScore = sw => Math.max(0, Math.min(100, Math.round(100-(sw-.05)*160)));
function bsSway(){ // 반환: feed(x,y,z) → {dx,dz,d}. 느린 평균(중력)과의 차이로 흔들림
  const st={g:null, sum:0, n:0, peak:0};
  st.feed=(x,y,z) => { if(!st.g) st.g=[x,y,z]; const g=st.g; for(let i=0;i<3;i++) g[i]+=([x,y,z][i]-g[i])*.03; const dx=x-g[0], dy=y-g[1], dz=z-g[2], d=Math.sqrt(dx*dx+dy*dy+dz*dz); st.sum+=d; st.n++; st.peak=Math.max(st.peak*.9, d); return {dx, dz, d}; };
  st.mean=() => st.n?st.sum/st.n:0; return st; }
function bsCardHtml(){ const g=LS.get('bsway',{n:0,last:{},best:{}}), L=g.last||{}, l=L.oneL, r=L.oneR;
  const diff=l&&r&&Math.abs(l.sc-r.sc)>=12?`<p class="small cond-msg">${l.sc<r.sc?'왼발':'오른발'}로 설 때 더 흔들려요(${Math.abs(l.sc-r.sc)}점 차이). 약한 쪽을 한 번 더 해 보세요.</p>`:'';
  return `<div class="card bs-card"><h2>균형 흔들림 재기 ${tip('폰을 두 손으로 가슴 가운데에 대고 30초 동안 자세를 지켜요. 움직임 센서가 몸이 얼마나 흔들리는지 재서 점수로 보여 줘요(흔들림이 작을수록 높아요). 발을 디디면 그때까지만 재요. 넘어지지 않게 벽이나 의자 옆에서 하세요. 움직임 값은 이 기기 밖으로 나가지 않아요.')}</h2>
    <p class="sub" style="margin:-4px 0 10px">${g.n?`지금까지 ${g.n}번 쟀어요`:'폰을 가슴에 대고 30초 서 있기만 하면 돼요'}</p>
    <div class="mob-grid">${BS.map(p => { const x=L[p.k]; return `<button class="mob-b" data-bs="${p.k}"><span class="mob-i">${p.ico}</span><b>${p.n}</b><small>${x?`지난번 ${x.sc}점${(g.best||{})[p.k]>x.sc?` · 최고 ${g.best[p.k]}`:''}`:esc(p.d)}</small></button>`; }).join('')}</div>${diff}</div>`; }
let bsState=null;
function bsRun(k){ if(bsState) return; const p=BS.find(x => x.k===k); if(!p) return;
  const el=document.createElement('div'); el.className='ivl sn bs'; el.setAttribute('role','dialog'); el.setAttribute('aria-label', p.n+' 균형 재기'); document.body.appendChild(el); document.documentElement.classList.add('nr-hide');
  const st=bsState={el, p, on:false, t0:0, sw:bsSway(), iv:0, cd:0, h:null, wl:null, lastEv:0, fell:0, x:0, z:0};
  const close=() => { st.on=false; clearInterval(st.iv); clearInterval(st.cd); st.h && window.removeEventListener('devicemotion', st.h); st.wl && st.wl.release().catch(()=>{}); el.remove(); bsState=null; document.documentElement.classList.remove('nr-hide'); };
  const draw=(res) => {
    el.innerHTML=`<header class="ivl-top"><button class="icon-btn" data-bq="x" aria-label="닫기">✕</button><b>${esc(p.n)}</b><span class="ivl-tot">균형 재기</span></header>
      <div class="sn-main">${res?`<p class="sn-hold">${res.fell?`${res.sec}초에 발을 디뎠어요`:'30초 끝까지 버텼어요'}</p><b class="sn-n">${res.sc}</b><small>점 · 흔들림 ${res.sw.toFixed(2)}</small><p class="bs-msg">${esc(res.msg)}</p>`
        :`<p class="sn-hold" id="bsHold">${st.on?esc(p.d):'폰을 두 손으로 가슴 가운데에 대고 시작을 눌러요'}</p>
        <div class="bs-lvl"><i></i><b id="bsDot"></b></div><b class="bs-t" id="bsT">${st.on?BS_SEC:''}</b><small id="bsS">${st.on?'흔들림 재는 중':'가운데 원 안에 점을 두면 잘하고 있는 거예요'}</small>`}</div>
      <div class="ivl-foot">${res?`<button class="btn" data-bq="again">한 번 더</button><button class="btn primary" data-bq="x">${ico('check')}닫기</button>`:st.on?`<button class="btn" data-bq="stop">그만하기</button>`:`<button class="btn primary" data-bq="go">${ico('play')}시작</button>`}</div>`; };
  const finish=(fell) => { if(!st.on) return; st.on=false; clearInterval(st.iv); st.h && window.removeEventListener('devicemotion', st.h); st.h=null;
    const sec=Math.min(BS_SEC, Math.round((Date.now()-st.t0)/1000)); if(sec<5){ toast('5초 넘게 서 있어야 잴 수 있어요'); draw(); return; }
    const sw=st.sw.mean(), base=bsScore(sw), sc=fell?Math.round(base*sec/BS_SEC):base, g=LS.get('bsway',{n:0,last:{},best:{},hist:[]}), prev=(g.last||{})[k], better=sc>((g.best||{})[k]||0);
    g.n=(g.n||0)+1; g.last=g.last||{}; g.best=g.best||{}; g.last[k]={sc, sw:+sw.toFixed(3), d:today()}; if(better) g.best[k]=sc; g.hist=[{d:today(), k, sc, sec}, ...(g.hist||[])].slice(0,60); LS.set('bsway', g);
    const msg=fell?'버틴 시간만큼만 점수에 넣었어요. 벽 옆에서 버티는 시간을 조금씩 늘려 보세요.':prev?(sc>prev.sc?`지난번보다 ${sc-prev.sc}점 올랐어요${better?' · 최고 기록!':''}`:sc<prev.sc?`지난번(${prev.sc}점)보다 조금 흔들렸어요. 발가락으로 바닥을 꾹 누르고 배에 힘을 줘 보세요.`:'지난번과 같아요'):(sc>=80?'아주 안정적이에요! 다음엔 더 어려운 자세로 해 보세요.':sc>=50?'괜찮아요. 시선을 한 점에 두면 덜 흔들려요.':'흔들림이 커요. 벽 옆에서 자주 연습하면 금방 좋아져요.');
    try{ ivSay(fell?'끝':`끝. ${sc}점`); }catch(er){} beep(); try{ gymBadges(); }catch(er){} draw({sc, sw, sec, fell, msg}); };
  const start=async () => { try{ if(window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission==='function'){ const r=await Promise.race([DeviceMotionEvent.requestPermission(), new Promise(ok => setTimeout(() => ok('granted'), 2500))]); if(r==='denied'){ toast('움직임 센서 권한이 꺼져 있어요. 브라우저 설정에서 허용해 주세요'); $$('[data-bq="go"]',el).forEach(x => x.disabled=false); return; } } }catch(er){}
    st.sw=bsSway(); st.h=ev => { const a=ev.accelerationIncludingGravity||ev.acceleration; if(!a||a.x==null) return; st.lastEv=Date.now(); const r=st.sw.feed(a.x, a.y||0, a.z||0); if(!st.on){ st.sw.sum=0; st.sw.n=0; return; }
      st.x+=(r.dx-st.x)*.25; st.z+=(r.dz-st.z)*.25; const dot=$('#bsDot',el); dot && (dot.style.transform=`translate(${Math.max(-80,Math.min(80,st.x*160))}px, ${Math.max(-80,Math.min(80,st.z*160))}px)`, dot.classList.toggle('far', Math.hypot(st.x,st.z)>.25));
      if(r.d>3.2 && Date.now()-st.t0>1500) finish(true); };
    window.addEventListener('devicemotion', st.h); try{ navigator.wakeLock && navigator.wakeLock.request('screen').then(w => st.wl=w).catch(()=>{}); }catch(er){}
    let cd=3; ivSay(k==='eyes'?'자세를 잡고 눈을 감아요. 셋':'셋'); const h=$('#bsHold',el); h && (h.textContent=`${p.d} · 자세를 잡아요`);
    st.cd=setInterval(() => { if(bsState!==st) return clearInterval(st.cd); cd--; if(cd>0){ ivSay(cd===2?'둘':'하나'); return; } clearInterval(st.cd); ivSay('시작'); st.on=true; st.t0=Date.now(); st.sw.sum=0; st.sw.n=0; draw();
      st.iv=setInterval(() => { if(bsState!==st || !st.on) return clearInterval(st.iv); const left=BS_SEC-Math.floor((Date.now()-st.t0)/1000), T=$('#bsT',el); T && (T.textContent=Math.max(0,left)); if(left===10) ivSay('10초'); if(left<=0) return finish(false);
        const S2=$('#bsS',el); S2 && (S2.textContent=Date.now()-st.lastEv>2500?'움직임 센서 신호가 없어요. 폰에서 열어 주세요':`지금 ${bsScore(st.sw.mean())}점 정도예요`); }, 250); }, 1000); };
  el.addEventListener('click', ev => { const b=ev.target.closest('[data-bq]'); if(!b) return; const a=b.dataset.bq; if(a==='x'){ close(); render(); return; } if(a==='stop'){ close(); return; } if(a==='again'){ close(); render(); bsRun(k); return; } if(a==='go'){ b.disabled=true; start(); } });
  draw(); }
window.__bs={sway:bsSway, score:bsScore, st:() => bsState};
/* ---------- 민첩성: 풋워크 신호 훈련(무작위 방향을 화면·음성으로, 40초×4세트) + 반응 속도 재기(5번 평균). gym.agil {n, sig}, gym.react {best, hist} ---------- */
const AG_DIRS=[['앞 왼쪽','↖',0],['앞 오른쪽','↗',2],['왼쪽','←',3],['오른쪽','→',5],['뒤 왼쪽','↙',6],['뒤 오른쪽','↘',8]];
const AG_SPD={slow:{n:'느리게', gap:2.6}, mid:{n:'보통', gap:1.9}, fast:{n:'빠르게', gap:1.3}};
const AG_WORK=40, AG_REST=20, AG_SETS=4;
function agCardHtml(){ const g=LS.get('agil',{n:0,sig:0}), r=LS.get('react',{best:0,hist:[]});
  return `<div class="card ag-card"><h2>민첩성 훈련 ${tip('풋워크 신호 훈련: 화면과 음성이 알려 주는 방향으로 재빨리 한 걸음 내디뎠다가 가운데로 돌아와요. 40초 하고 20초 쉬기를 4번 해요. 배드민턴·테니스·탁구처럼 발이 빨라야 하는 운동에 좋아요. 폰을 앞쪽에 세워 두세요. 반응 속도 재기는 화면이 초록으로 바뀌는 순간 눌러서 5번 평균을 재요.')}</h2>
    <p class="sub" style="margin:-4px 0 10px">${g.n||r.best?[g.n?`풋워크 ${g.n}번 · 신호 ${num(g.sig)}개`:'', r.best?`반응 최고 ${r.best}ms`:''].filter(Boolean).join(' · '):'4분이면 발이 가벼워져요'}</p>
    <div class="chips">${Object.entries(AG_SPD).map(([k,o]) => `<button class="chip" data-ag="${k}">👣 ${o.n}</button>`).join('')}<button class="chip" data-ag="react">⚡ 반응 속도 재기</button></div></div>`; }
let agState=null;
function agRun(spd){ if(agState) return; const S0=AG_SPD[spd]||AG_SPD.mid;
  const el=document.createElement('div'); el.className='ivl ag'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','풋워크 신호 훈련'); document.body.appendChild(el); document.documentElement.classList.add('nr-hide');
  const st=agState={el, set:1, ph:'ready', left:3, sig:0, cur:-1, iv:0, next:0, t0:Date.now(), wl:null};
  try{ navigator.wakeLock && navigator.wakeLock.request('screen').then(w => st.wl=w).catch(()=>{}); }catch(er){}
  const close=() => { clearInterval(st.iv); st.wl && st.wl.release().catch(()=>{}); el.remove(); agState=null; document.documentElement.classList.remove('nr-hide'); try{ speechSynthesis.cancel(); }catch(er){} };
  const save=() => { const sec=Math.round((Date.now()-st.t0)/1000), work=Math.min(sec, (st.set-(st.ph==='work'?1:0))*AG_WORK+(st.ph==='work'?AG_WORK-st.left:0)); close(); if(work<20){ toast('20초 넘게 해야 기록해요'); return; }
    const min=sec/60, now=Date.now(); S.logs.push({id:uid(), date:today(), type:'agil', name:`풋워크 신호 훈련 (${S0.n})`, start:now-sec*1000, end:now, dur:Math.max(1, Math.round(min)), vol:0, kcal:Math.round(8*bw()*(work/60)/60+2.5*bw()*((sec-work)/60)/60), items:[], agil:{sig:st.sig, sets:Math.min(AG_SETS, st.set), spd}}); saveLogs();
    const g=LS.get('agil',{n:0,sig:0}); g.n++; g.sig+=st.sig; LS.set('agil', g); try{ syncLink(); }catch(er){} try{ gymBadges(); }catch(er){} render(); toast(`풋워크 ${st.sig}번 움직였어요 · 기록했어요`); };
  const cell=i => { const d=AG_DIRS.find(x => x[2]===i); return `<div class="ag-c${d?'':' mid'}${st.cur===i?' on':''}">${d?`<b>${d[1]}</b><small>${d[0]}</small>`:'<i></i>'}</div>`; };
  const draw=() => { const work=st.ph==='work';
    el.innerHTML=`<header class="ivl-top"><button class="icon-btn" data-aq="x" aria-label="닫기">✕</button><b>풋워크 신호</b><span class="ivl-tot">${st.ph==='ready'?'준비':`${Math.min(st.set,AG_SETS)} / ${AG_SETS}세트`}</span></header>
      <div class="ag-main"><p class="ag-ph ${work?'go':''}">${st.ph==='ready'?'가운데에서 무릎을 살짝 굽히고 준비':work?'신호 쪽으로 한 걸음! 그리고 가운데로':'쉬어요 · 숨을 고르세요'}</p>
        <div class="ag-grid ${work?'':'dim'}">${[0,1,2,3,4,5,6,7,8].map(cell).join('')}</div>
        <b class="ag-t" id="agT">${st.left}</b><small class="ag-n">움직인 횟수 ${st.sig}</small></div>
      <div class="ivl-foot"><button class="btn primary" data-aq="save">${ico('check')}끝내고 저장</button></div>`; };
  const signal=() => { let i; do{ i=AG_DIRS[Math.floor(Math.random()*AG_DIRS.length)][2]; } while(i===st.cur && Math.random()<.85); st.cur=i; st.sig++; const d=AG_DIRS.find(x => x[2]===i); try{ ivSay(d[0]); }catch(er){} navigator.vibrate && navigator.vibrate(30); draw(); };
  let tick=0; st.iv=setInterval(() => { if(agState!==st) return clearInterval(st.iv); tick++;
    if(st.ph==='work'){ if(Date.now()>=st.next){ signal(); st.next=Date.now()+S0.gap*1000*(.8+Math.random()*.4); } }
    if(tick%10) return; st.left--; const T=$('#agT',el); T && (T.textContent=st.left);
    if(st.ph!=='work' && st.left>0 && st.left<=3) try{ ivSay(['','하나','둘','셋'][st.left]); }catch(er){}
    if(st.left>0) return;
    if(st.ph==='work'){ if(st.set>=AG_SETS){ try{ ivSay('끝! 잘했어요'); }catch(er){} beep(); return save(); } st.ph='rest'; st.left=AG_REST; st.cur=-1; try{ ivSay(`${st.set}세트 끝. 쉬어요`); }catch(er){} st.set++; draw(); }
    else { st.ph='work'; st.left=AG_WORK; st.next=Date.now()+600; try{ ivSay('시작'); }catch(er){} draw(); } }, 100);
  el.addEventListener('click', ev => { const b=ev.target.closest('[data-aq]'); if(!b) return; if(b.dataset.aq==='x') return close(); if(b.dataset.aq==='save') return save(); });
  draw(); try{ ivSay('준비'); }catch(er){} }
let rtState=null;
function rtRun(){ if(rtState) return; const el=document.createElement('div'); el.className='ivl rt'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','반응 속도 재기'); document.body.appendChild(el); document.documentElement.classList.add('nr-hide');
  const st=rtState={el, ph:'idle', res:[], tm:0, t0:0, early:0};
  const close=() => { clearTimeout(st.tm); el.remove(); rtState=null; document.documentElement.classList.remove('nr-hide'); };
  const draw=(msg) => { const done=st.ph==='done', avg=st.res.length?Math.round(st.res.reduce((a,x) => a+x,0)/st.res.length):0;
    el.innerHTML=`<header class="ivl-top"><button class="icon-btn" data-rq2="x" aria-label="닫기">✕</button><b>반응 속도</b><span class="ivl-tot">${Math.min(5, st.res.length+(done?0:1))} / 5</span></header>
      <button class="rt-pad ${st.ph}" data-rq2="tap" type="button"><b>${st.ph==='go'?'지금!':st.ph==='wait'?'기다려요…':done?`${avg}ms`:'눌러서 시작'}</b><small>${esc(msg||(done?rtMsg(avg):st.ph==='wait'?'초록으로 바뀌면 바로 눌러요':'화면이 초록으로 바뀌는 순간 누르세요'))}</small></button>
      <div class="rt-list">${st.res.map(x => `<span>${x}ms</span>`).join('')}</div>
      <div class="ivl-foot">${done?`<button class="btn" data-rq2="again">다시</button><button class="btn primary" data-rq2="x">닫기</button>`:''}</div>`; };
  const rtMsg=a => a<230?'아주 빨라요! 운동선수 수준이에요':a<280?'빠른 편이에요':a<350?'보통이에요':'조금 느려요. 잠이 모자라거나 피곤하면 느려져요';
  const arm=() => { st.ph='wait'; draw(); clearTimeout(st.tm); st.tm=setTimeout(() => { if(rtState!==st) return; st.ph='go'; st.t0=performance.now(); draw(); }, 1500+Math.random()*2500); };
  const finish=() => { st.ph='done'; const avg=Math.round(st.res.reduce((a,x) => a+x,0)/st.res.length), r=LS.get('react',{best:0,hist:[]}), better=!r.best||avg<r.best; if(better) r.best=avg; r.hist=[{d:today(), ms:avg}, ...(r.hist||[])].slice(0,40); LS.set('react', r); draw(better&&r.hist.length>1?`새 최고 기록! ${rtMsg(avg)}`:''); };
  el.addEventListener('pointerdown', ev => { const b=ev.target.closest('[data-rq2]'); if(!b) return; const a=b.dataset.rq2; if(a==='x'){ close(); render(); return; } if(a==='again'){ st.res=[]; arm(); return; }
    if(a!=='tap') return; ev.preventDefault();
    if(st.ph==='idle') return arm();
    if(st.ph==='wait'){ clearTimeout(st.tm); st.early++; st.ph='idle'; draw('너무 빨랐어요! 초록이 될 때까지 기다려요'); setTimeout(() => { if(rtState===st && st.ph==='idle') arm(); }, 1200); return; }
    if(st.ph==='go'){ const ms=Math.round(performance.now()-st.t0); st.res.push(ms); if(st.res.length>=5) return finish(); st.ph='idle'; draw(`${ms}ms`); setTimeout(() => { if(rtState===st && st.ph==='idle') arm(); }, 900); } });
  draw(); }
window.__ag={st:() => agState, rt:() => rtState};
/* ---------- 제자리 점프 높이: 폰을 쥐고 뛰면 공중에 뜬 시간(가속도가 0에 가까운 구간 → 착지 충격)으로 높이 = g·t²/8. gym.jump {best, hist[{d,cm,n}]} ---------- */
function jpDetector(){ const st={ph:'ground', t0:0, lowN:0, last:-1e9};
  st.feed=(x,y,z,t) => { const m=Math.sqrt(x*x+y*y+z*z);
    if(st.ph==='ground'){ if(m<3.2 && t-st.last>700){ st.lowN++; if(st.lowN>=2){ st.ph='air'; st.t0=t-16; } } else st.lowN=0; return null; }
    if(st.ph==='air'){ if(t-st.t0>1100){ st.ph='ground'; st.lowN=0; return {err:'long'}; } if(m>14){ const ft=(t-st.t0)/1000; st.ph='ground'; st.lowN=0; st.last=t; if(ft<.16) return null; if(ft>.95) return {err:'long'}; return {ft, cm:Math.round(9.81*ft*ft/8*1000)/10}; } }
    return null; };
  return st; }
const jpLevel = cm => { const f=settings.sex==='f', a=[[f?20:28,'처음 단계'],[f?28:38,'보통'],[f?36:48,'좋아요'],[f?45:58,'아주 좋아요']]; let w='더 키워요'; for(const [v,n] of a) if(cm>=v) w=n; return w; };
function jpCardHtml(){ const g=LS.get('jump',{best:0,hist:[]}), h=g.hist||[], last=h[0], first=h[h.length-1];
  return `<div class="card jp-card"><h2>제자리 점프 높이 ${tip('폰을 두 손으로 가슴 앞에 꼭 쥐고 제자리에서 위로 뛰어요. 공중에 떠 있는 시간을 움직임 센서로 재서 높이를 계산해요(무릎을 굽힌 채 착지하면 실제보다 높게 나와요. 발끝으로 똑바로 착지하세요). 5번까지 뛰고 가장 높은 기록을 남겨요. 미끄럽지 않은 곳에서 하세요.')}</h2>
    <p class="sub" style="margin:-4px 0 10px">${g.best?`최고 ${g.best}cm · ${jpLevel(g.best)}${last&&h.length>1?` · 처음 ${first.cm}cm → 지난번 ${last.cm}cm`:''}`:'하체 순발력을 폰 하나로 재요'}</p>
    <button class="btn" data-jp>⤒ 점프 재기</button></div>`; }
let jpState=null;
function jpRun(){ if(jpState) return; const el=document.createElement('div'); el.className='ivl sn jp'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','점프 높이 재기'); document.body.appendChild(el); document.documentElement.classList.add('nr-hide');
  const st=jpState={el, on:false, res:[], det:jpDetector(), h:null, lastEv:0, iv:0, msg:''};
  const close=() => { st.on=false; clearInterval(st.iv); st.h && window.removeEventListener('devicemotion', st.h); el.remove(); jpState=null; document.documentElement.classList.remove('nr-hide'); };
  const best=() => st.res.length?Math.max(...st.res):0;
  const draw=() => { const b=best();
    el.innerHTML=`<header class="ivl-top"><button class="icon-btn" data-jq="x" aria-label="닫기">✕</button><b>점프 높이</b><span class="ivl-tot">${st.res.length} / 5번</span></header>
      <div class="sn-main"><p class="sn-hold">${st.on?'폰을 가슴 앞에 꼭 쥐고 위로 뛰어요':'폰을 두 손으로 가슴 앞에 쥐고 시작을 눌러요'}</p>
        <b class="sn-n" id="jpN">${st.res.length?st.res[st.res.length-1]:'–'}</b><small>cm${b?` · 최고 ${b}cm`:''}</small>
        <div class="jp-list">${st.res.map(x => `<span class="${x===b?'best':''}">${x}</span>`).join('')}</div><p class="sn-tip" id="jpMsg">${esc(st.msg)}</p></div>
      <div class="ivl-foot">${st.on?`<button class="btn primary" data-jq="save" ${st.res.length?'':'disabled'}>${ico('check')}끝내고 저장</button>`:`<button class="btn primary" data-jq="go">${ico('play')}시작</button>`}</div>`; };
  const save=() => { const b=best(); if(!b){ close(); return; } close(); const g=LS.get('jump',{best:0,hist:[]}), better=b>(g.best||0); if(better) g.best=b; g.hist=[{d:today(), cm:b, n:st.res.length}, ...(g.hist||[])].slice(0,40); LS.set('jump', g);
    try{ gymBadges(); }catch(er){} try{ syncLink(); }catch(er){} render(); toast(`점프 ${b}cm 기록했어요${better&&g.hist.length>1?' · 최고 기록!':''}`); };
  const start=async () => { try{ if(window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission==='function'){ const r=await Promise.race([DeviceMotionEvent.requestPermission(), new Promise(ok => setTimeout(() => ok('granted'), 2500))]); if(r==='denied'){ toast('움직임 센서 권한이 꺼져 있어요. 브라우저 설정에서 허용해 주세요'); $$('[data-jq="go"]',el).forEach(x => x.disabled=false); return; } } }catch(er){}
    st.on=true; st.msg='준비되면 뛰어요'; draw(); try{ ivSay('준비되면 뛰어요'); }catch(er){}
    st.h=ev => { const a=ev.accelerationIncludingGravity; if(!a||a.x==null) return; st.lastEv=Date.now(); const r=st.det.feed(a.x, a.y||0, a.z||0, ev.timeStamp||performance.now()); if(!r||!st.on) return;
      if(r.err){ st.msg='너무 오래 떠 있었어요. 폰을 던지지 말고 꼭 쥐어 주세요'; const m=$('#jpMsg',el); m && (m.textContent=st.msg); return; }
      st.res.push(r.cm); st.msg=`${r.cm}cm · ${jpLevel(r.cm)}`; navigator.vibrate && navigator.vibrate(40); try{ ivSay(`${Math.round(r.cm)}센티`); }catch(er){} draw(); const n=$('#jpN',el); n && n.classList.add('pop');
      if(st.res.length>=5){ setTimeout(() => { if(jpState===st) save(); }, 1500); } };
    window.addEventListener('devicemotion', st.h);
    st.iv=setInterval(() => { if(jpState!==st) return clearInterval(st.iv); if(Date.now()-st.lastEv>3000){ const m=$('#jpMsg',el); m && (m.textContent='움직임 센서 신호가 없어요. 폰에서 열어 주세요'); } }, 1000); };
  el.addEventListener('click', ev => { const b=ev.target.closest('[data-jq]'); if(!b) return; const a=b.dataset.jq; if(a==='x') return close(); if(a==='save') return save(); if(a==='go'){ b.disabled=true; start(); } });
  draw(); }
window.__jp={det:jpDetector, st:() => jpState};
/* ---------- 카메라 심박(PPG): 손가락으로 뒤 카메라·플래시를 가리면 피가 뛸 때마다 바뀌는 빨간 밝기로 맥박을 세요. 영상은 저장하지 않아요. gym.ppg {n} ---------- */
function ppgBpm(S0){ // S0: [{t(ms), v}] → {bpm, q(0~1)} 또는 null
  if(S0.length<60) return null; const t=S0.map(x => x.t), v=S0.map(x => x.v), n=v.length, dt=(t[n-1]-t[0])/(n-1); if(!(dt>0)) return null;
  const w=Math.max(3, Math.round(1000/dt)), d=v.map((x,i) => { let s=0,c=0; for(let j=Math.max(0,i-w); j<=Math.min(n-1,i+w); j++){ s+=v[j]; c++; } return x-s/c; });
  const k=Math.max(1, Math.round(90/dt)), sm=d.map((x,i) => { let s=0,c=0; for(let j=Math.max(0,i-k); j<=Math.min(n-1,i+k); j++){ s+=d[j]; c++; } return s/c; });
  const sd=Math.sqrt(sm.reduce((a,x) => a+x*x,0)/n)||1, pk=[]; let last=-1e9;
  for(let i=2;i<n-2;i++){ if(sm[i]>sm[i-1] && sm[i]>=sm[i+1] && sm[i]>sm[i-2] && sm[i]>=sm[i+2] && sm[i]>sd*.3 && t[i]-last>=330){ pk.push(t[i]); last=t[i]; } }
  if(pk.length<5) return null; const iv=[]; for(let i=1;i<pk.length;i++) iv.push(pk[i]-pk[i-1]); const srt=iv.slice().sort((a,b) => a-b), med=srt[srt.length>>1], ok=iv.filter(x => Math.abs(x-med)<med*.25);
  const bpm=Math.round(60000/(ok.reduce((a,x) => a+x,0)/ok.length)); if(bpm<40||bpm>180) return null; return {bpm, q:ok.length/iv.length}; }
let ppgState=null;
function ppgRun(onDone){ if(ppgState) return; const el=document.createElement('div'); el.className='ivl ppg'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','카메라로 심박 재기'); document.body.appendChild(el); document.documentElement.classList.add('nr-hide');
  const DUR=20, st=ppgState={el, stream:null, video:null, cv:null, raf:0, S:[], t0:0, on:false, finger:false, fingerT:0, torch:false};
  const close=() => { st.on=false; cancelAnimationFrame(st.raf); try{ st.stream && st.stream.getTracks().forEach(t => t.stop()); }catch(er){} el.remove(); ppgState=null; document.documentElement.classList.remove('nr-hide'); };
  el.innerHTML=`<header class="ivl-top"><button class="icon-btn" data-pq="x" aria-label="닫기">✕</button><b>카메라로 심박</b><span class="ivl-tot" id="ppgT"></span></header>
    <div class="sn-main"><p class="sn-hold" id="ppgMsg">뒤쪽 카메라와 플래시를 검지 끝으로 살짝 덮어요. 누르지 말고 가만히 대요.</p>
      <div class="ppg-heart" id="ppgH">♥</div><b class="sn-n" id="ppgN">–</b><small>회/분</small>
      <canvas class="ppg-wave" id="ppgW" width="320" height="80"></canvas><div class="sn-lv"><i id="ppgP" style="width:0%"></i></div></div>
    <div class="ivl-foot"><button class="btn primary" data-pq="go">${ico('play')}시작</button></div>`;
  const msg=x => { const m=$('#ppgMsg',el); m && (m.textContent=x); };
  const finish=r => { st.on=false; const b=r&&r.bpm; if(!b){ msg('맥박을 잘 못 잡았어요. 손가락을 덜 누르고, 밝은 곳에서 다시 해 보세요'); const f=$('.ivl-foot',el); f && (f.innerHTML=`<button class="btn primary" data-pq="go">${ico('play')}다시</button>`); try{ st.stream && st.stream.getTracks().forEach(t => t.stop()); }catch(er){} st.stream=null; return; }
    const g=LS.get('ppg',{n:0}); g.n++; LS.set('ppg', g); try{ gymBadges(); }catch(er){} close(); onDone && onDone(b); toast(`심박 ${b}회/분${r.q<.7?' · 흔들림이 있어 참고만 해 주세요':''}`); };
  const loop=() => { if(ppgState!==st || !st.on) return; const v=st.video, c=st.cv, g=c.getContext('2d', {willReadFrequently:true});
    if(v.readyState>=2){ g.drawImage(v, 0, 0, 40, 30); const d=g.getImageData(10, 7, 20, 16).data; let r=0, gr=0; for(let i=0;i<d.length;i+=4){ r+=d[i]; gr+=d[i+1]; } r/=d.length/4; gr/=d.length/4; const now=performance.now();
      const fin=r>80 && r>gr*1.6; if(fin!==st.finger){ st.finger=fin; st.fingerT=now; msg(fin?'좋아요, 그대로 가만히 있어요':'손가락으로 카메라와 플래시를 다 덮어요'); }
      if(fin){ if(!st.t0 && now-st.fingerT>1500){ st.t0=now; st.S=[]; } if(st.t0){ st.S.push({t:now, v:r}); } } else if(st.t0 && now-st.fingerT>1500){ st.t0=0; st.S=[]; }
      const W=$('#ppgW',el); if(W && st.S.length>10){ const w=W.getContext('2d'), L=st.S.slice(-90).map(x => x.v), mn=Math.min(...L), mx=Math.max(...L)||1; w.clearRect(0,0,320,80); w.strokeStyle='#FF375F'; w.lineWidth=2.5; w.beginPath(); L.forEach((y,i) => { const X=i/(L.length-1)*320, Y=70-((y-mn)/(mx-mn||1))*60; i?w.lineTo(X,Y):w.moveTo(X,Y); }); w.stroke(); }
      if(st.t0){ const p=(now-st.t0)/1000, P=$('#ppgP',el), T=$('#ppgT',el); P && (P.style.width=Math.min(100,p/DUR*100)+'%'); T && (T.textContent=`${Math.max(0,Math.ceil(DUR-p))}초`);
        if(st.S.length%15===0){ const r1=ppgBpm(st.S.slice(-Math.round(st.S.length))); if(r1){ const N=$('#ppgN',el); N && (N.textContent=r1.bpm); const H=$('#ppgH',el); H && (H.style.animationDuration=(60/r1.bpm)+'s', H.classList.add('on')); } }
        if(p>=DUR) return finish(ppgBpm(st.S)); } }
    st.raf=requestAnimationFrame(loop); };
  const start=async () => { msg('카메라를 켜는 중…');
    try{ st.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}, width:{ideal:320}, height:{ideal:240}, frameRate:{ideal:30}}, audio:false}); }catch(er){ msg('카메라를 쓸 수 없어요. 브라우저에서 카메라를 허용해 주세요'); const f=$('.ivl-foot',el); f && (f.innerHTML=`<button class="btn primary" data-pq="go">${ico('play')}다시</button>`); return; }
    if(ppgState!==st){ st.stream.getTracks().forEach(t => t.stop()); return; }
    const tr=st.stream.getVideoTracks()[0]; try{ const cap=tr.getCapabilities&&tr.getCapabilities(); if(cap&&cap.torch){ await tr.applyConstraints({advanced:[{torch:true}]}); st.torch=true; } }catch(er){}
    st.video=document.createElement('video'); st.video.muted=true; st.video.playsInline=true; st.video.srcObject=st.stream; try{ await st.video.play(); }catch(er){}
    st.cv=document.createElement('canvas'); st.cv.width=40; st.cv.height=30; st.on=true; st.t0=0; st.finger=false; st.fingerT=performance.now();
    msg(st.torch?'손가락으로 카메라와 플래시를 덮어요':'손가락으로 카메라를 덮고 밝은 곳(전등 아래)을 향해요'); const f=$('.ivl-foot',el); f && (f.innerHTML='<button class="btn" data-pq="x">그만하기</button>'); loop(); };
  el.addEventListener('click', ev => { const b=ev.target.closest('[data-pq]'); if(!b) return; if(b.dataset.pq==='x') return close(); if(b.dataset.pq==='go'){ b.disabled=true; start(); } }); }
window.__ppg={bpm:ppgBpm, st:() => ppgState};
/* ---------- 폰 도구함: 폰 센서·마이크로 하는 도구 5가지를 한 카드에 모아 고르기(settings.toolTab) ---------- */
const TOOLS=[['sn','📱','횟수 세기',() => snCardHtml()],['wc','🧮','무게 계산',() => wcCardHtml()],['rp','🪢','줄넘기',() => rpCardHtml()],['bs','🦩','균형',() => bsCardHtml()],['ag','👣','민첩성',() => agCardHtml()],['jp','⤒','점프',() => jpCardHtml()],['pk','🧱','플랭크',() => pkCardHtml()],['gt','🚶','걸음 리듬',() => gtCardHtml()],['rom','📐','가동 범위',() => romCardHtml()],['hrr','💓','심박 회복',() => hrrCardHtml()],['pos','🧍','옆모습 자세',() => posCardHtml()],['step','🪜','스텝 테스트',() => stepCardHtml()],['dly','🎥','지연 거울',() => dlyCardHtml()]];
/* ---------- 무게 계산기(폰 도구함): 든 무게 × 횟수 → 추정 1RM(10회 이하 Epley·Brzycki 평균), 퍼센트별 무게·대략 횟수, kg↔lb, 바벨 한쪽 원판. gym.wcalc {kg,reps,u:'kg'|'lb',bar} ---------- */
const WC_LB=2.20462, WC_P=[[100,1],[95,2],[90,4],[85,6],[80,8],[75,10],[70,12],[65,15],[60,18]];
function wcGet(){ const w=LS.get('wcalc',null)||{}; return {kg:+w.kg||60, reps:+w.reps||8, u:w.u==='lb'?'lb':'kg', bar:[0,10,15,20].includes(+w.bar)?+w.bar:20}; }
function wcOut(){ const w=wcGet(), kg=w.u==='lb' ? w.kg/WC_LB : w.kg, e=amE1(kg, w.reps), f=v => w.u==='lb' ? `${Math.round(v*WC_LB)}lb` : `${Math.round(v*2)/2}kg`, alt=v => w.u==='lb' ? `${Math.round(v*2)/2}kg` : `${Math.round(v*WC_LB)}lb`;
  if(!(e>0)) return '<p class="small muted">무게와 횟수를 적어 주세요.</p>';
  const rows=WC_P.map(([p,r]) => { const v0=e*p/100, v=w.bar&&w.u==='kg' ? Math.max(w.bar, Math.round(v0/2.5)*2.5) : v0, pl=w.bar&&w.u==='kg' ? platesFor(v, w.bar) : null;
    return `<tr><td>${p}%</td><td><b>${f(v)}</b><small>${alt(v)}</small></td><td>약 ${r}회</td><td class="wc-pl">${pl&&pl.out.length?`한쪽 ${pl.out.join('+')}`:''}</td></tr>`; }).join('');
  return `<div class="wc-e"><small>추정 1회 최대(1RM)</small><b>${f(e)}</b><span>${alt(e)}${w.reps>10?' · 10회 넘으면 덜 정확해요':''}</span></div>
    <table class="wc-t"><thead><tr><th>강도</th><th>무게</th><th>할 수 있는 횟수</th><th>${w.bar&&w.u==='kg'?`바 ${w.bar}kg`:''}</th></tr></thead><tbody>${rows}</tbody></table>`; }
function wcCardHtml(){ const w=wcGet();
  return `<div class="card wc-card"><h2>무게 계산기 ${tip('방금 든 무게와 횟수로 1회 최대 무게(1RM)를 어림하고, 강도별로 몇 kg을 몇 번 들 수 있는지 보여 줘요. 파운드(lb) 원판 헬스장이면 lb로 바꿔요. 바벨 원판은 가진 원판 설정을 따라요.')}</h2>
    <div class="wc-in"><label>무게<input type="number" inputmode="decimal" step="0.5" min="0" id="wcKg" value="${w.kg}"></label><div class="seg wc-u"><button class="${w.u==='kg'?'on':''}" data-wcu="kg">kg</button><button class="${w.u==='lb'?'on':''}" data-wcu="lb">lb</button></div>
      <label>횟수<input type="number" inputmode="numeric" min="1" max="30" id="wcR" value="${w.reps}"></label><label>바<select id="wcBar">${[0,10,15,20].map(b => `<option value="${b}" ${b===w.bar?'selected':''}>${b?b+'kg':'없음'}</option>`).join('')}</select></label></div>
    <div id="wcOut">${wcOut()}</div></div>`; }
function wcSave(p){ LS.set('wcalc', Object.assign(wcGet(), p)); const o=document.getElementById('wcOut'); if(o) o.innerHTML=wcOut(); }
document.addEventListener('input', e => { const t=e.target; if(t.id==='wcKg') wcSave({kg:Math.max(0, +t.value||0)}); else if(t.id==='wcR') wcSave({reps:Math.max(1, Math.min(30, Math.round(+t.value||1)))}); });
document.addEventListener('change', e => { if(e.target.id==='wcBar') wcSave({bar:+e.target.value}); });
document.addEventListener('click', e => { const b=e.target.closest('[data-wcu]'); if(!b) return; const w=wcGet(), u=b.dataset.wcu; if(u===w.u) return;
  const kg=u==='lb' ? Math.round(w.kg*WC_LB) : Math.round(w.kg/WC_LB*2)/2; wcSave({u, kg}); const i=document.getElementById('wcKg'); if(i) i.value=kg; document.querySelectorAll('[data-wcu]').forEach(x => x.classList.toggle('on', x===b)); });
window.__wc={out:wcOut, get:wcGet};
/* ---------- 지연 거울(폰 도구함): 카메라 화면을 몇 초 늦게 보여 줘서 한 회를 마치고 고개를 들면 방금 내 자세가 보여요. 멈추면 지난 몇 초를 느리게 돌려 봐요. 영상은 저장·전송하지 않아요. gym.dly {d,cam,n} ---------- */
const DLY_D=[3,5,8,10], DLY_FPS=12;
let dlyState=null;
function dlyGet(){ const g=LS.get('dly',{}); return {d:DLY_D.includes(+g.d)?+g.d:5, cam:g.cam==='front'?'front':'back', n:+g.n||0}; }
function dlyCardHtml(){ const g=dlyGet();
  return `<div class="card dly-card"><h2>🎥 지연 거울 ${tip('폰을 옆이나 앞에 세워 두고 시작하면, 화면이 정한 초만큼 늦게 나와요. 스쿼트 한 번 하고 일어나 폰을 보면 방금 내 자세가 보여요. ⏸ 멈추면 지난 몇 초를 느리게 돌려 보고 한 장면씩 넘겨 볼 수 있어요. 영상은 폰 메모리에만 잠깐 있고 저장하거나 보내지 않아요.')}</h2>
    <p class="small muted" style="margin:0 0 8px">거울 없이도 옆모습·뒷모습을 볼 수 있어요. 폰을 2~3m 떨어진 곳에 세워요.</p>
    <div class="dly-opt"><span class="small">늦게 보기</span><div class="seg">${DLY_D.map(d => `<button class="${d===g.d?'on':''}" data-dlyd="${d}">${d}초</button>`).join('')}</div></div>
    <div class="dly-opt"><span class="small">카메라</span><div class="seg"><button class="${g.cam==='back'?'on':''}" data-dlyc="back">뒤 카메라</button><button class="${g.cam==='front'?'on':''}" data-dlyc="front">앞 카메라</button></div></div>
    <button class="btn primary" data-dlygo style="margin-top:10px">${ico('play')}지연 거울 켜기</button>${g.n?`<span class="small muted" style="margin-left:8px">${g.n}번 써 봤어요</span>`:''}</div>`; }
function dlyStop(){ const st=dlyState; if(!st) return; dlyState=null; clearInterval(st.cap); cancelAnimationFrame(st.raf); st.stream && st.stream.getTracks().forEach(t => t.stop()); st.wl && st.wl.release().catch(()=>{}); st.el.remove(); document.documentElement.classList.remove('nr-hide'); document.removeEventListener('visibilitychange', st.vis); }
async function dlyRun(){ if(dlyState) return; const g=dlyGet(); if(!navigator.mediaDevices?.getUserMedia) return toast('이 브라우저는 카메라를 쓸 수 없어요');
  const el=document.createElement('div'); el.className='ivl dly'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','지연 거울'); document.body.appendChild(el); document.documentElement.classList.add('nr-hide');
  el.innerHTML=`<header class="ivl-top"><button class="icon-btn" data-dlyq="x" aria-label="닫기">✕</button><b>지연 거울 · ${g.d}초 늦게</b><span class="ivl-tot" id="dlyTag">준비 중</span></header>
    <div class="dly-main"><canvas id="dlyCv" width="320" height="240"></canvas><video id="dlyV" playsinline muted autoplay></video><p class="dly-wait" id="dlyWait"></p></div>
    <div class="dly-scrub" id="dlyScrub" hidden><input type="range" id="dlyR" min="0" max="0" value="0" aria-label="장면 고르기"><div class="dly-sb"><button class="btn sm" data-dlyq="prev" aria-label="한 장면 뒤로">◀</button><button class="btn sm" data-dlyq="slow">▶ 느리게 ×0.5</button><button class="btn sm" data-dlyq="slow4">×0.25</button><button class="btn sm" data-dlyq="next" aria-label="한 장면 앞으로">▶</button></div></div>
    <div class="ivl-foot"><button class="btn" data-dlyq="pause" id="dlyP">⏸ 멈추고 돌려 보기</button></div>`;
  const st=dlyState={el, g, buf:[], pool:[], max:Math.min(200,(g.d+6)*DLY_FPS), paused:false, idx:0, play:0, t0:Date.now(), cap:0, raf:0, stream:null, wl:null, vis:null};
  st.vis=() => { if(document.hidden) dlyStop(); }; document.addEventListener('visibilitychange', st.vis);
  try{ st.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:g.cam==='front'?'user':{ideal:'environment'}, width:{ideal:640}, height:{ideal:480}}, audio:false}); }
  catch(er){ dlyStop(); return toast('카메라를 켜지 못했어요. 주소창의 카메라 허용을 확인해 주세요'); }
  if(dlyState!==st){ st.stream.getTracks().forEach(t => t.stop()); return; }
  try{ st.wl=await navigator.wakeLock?.request('screen'); }catch(er){}
  const v=$('#dlyV',el), cv=$('#dlyCv',el), cx=cv.getContext('2d'); v.srcObject=st.stream; v.play().catch(()=>{});
  const L=dlyGet(); L.n++; LS.set('dly', L);
  const show=f => { if(!f) return; if(cv.width!==f.c.width){ cv.width=f.c.width; cv.height=f.c.height; } cx.save(); if(g.cam==='front'){ cx.translate(cv.width,0); cx.scale(-1,1); } cx.drawImage(f.c,0,0); cx.restore(); };
  st.cap=setInterval(() => { if(st.paused||!v.videoWidth) return; const w=320, h=Math.round(320*v.videoHeight/v.videoWidth);
    let c=st.buf.length>=st.max ? st.buf.shift().c : (st.pool.pop()||document.createElement('canvas')); if(c.width!==w||c.height!==h){ c.width=w; c.height=h; }
    c.getContext('2d').drawImage(v,0,0,w,h); st.buf.push({c, t:Date.now()}); }, 1000/DLY_FPS);
  const tick=() => { if(dlyState!==st) return; st.raf=requestAnimationFrame(tick); const tag=$('#dlyTag',el), wait=$('#dlyWait',el);
    if(st.paused){ if(st.play){ const now=performance.now(); if(now-st.pl0>=1000/DLY_FPS/st.play){ st.pl0=now; if(st.idx<st.buf.length-1){ st.idx++; $('#dlyR',el).value=st.idx; show(st.buf[st.idx]); dlyLab(); } else st.play=0; } } return; }
    const tgt=Date.now()-g.d*1000; let f=null; for(let i=st.buf.length-1;i>=0;i--) if(st.buf[i].t<=tgt){ f=st.buf[i]; break; }
    if(f){ show(f); wait.textContent=''; tag.textContent=`${g.d}초 전 모습`; } else { const left=Math.max(1, Math.ceil(g.d-(Date.now()-st.t0)/1000)); wait.textContent=`${left}초 뒤부터 보여요. 자리를 잡아요`; tag.textContent='모으는 중'; } };
  const dlyLab=() => { const f=st.buf[st.idx], last=st.buf[st.buf.length-1]; if(f&&last) $('#dlyTag',el).textContent=`멈춤 · ${((last.t-f.t)/1000).toFixed(1)}초 전`; };
  st.raf=requestAnimationFrame(tick);
  el.addEventListener('input', e => { if(e.target.id!=='dlyR') return; st.play=0; st.idx=+e.target.value; show(st.buf[st.idx]); dlyLab(); });
  el.addEventListener('click', e => { const b=e.target.closest('[data-dlyq]'); if(!b) return; const a=b.dataset.dlyq;
    if(a==='x') return dlyStop();
    if(a==='pause'){ st.paused=!st.paused; st.play=0; const sc=$('#dlyScrub',el), r=$('#dlyR',el);
      if(st.paused){ if(!st.buf.length){ st.paused=false; return toast('아직 모은 장면이 없어요'); } r.max=st.buf.length-1; const tgt=Date.now()-g.d*1000; st.idx=Math.max(0, st.buf.findIndex(x => x.t>tgt)-1); if(st.idx<0) st.idx=st.buf.length-1; r.value=st.idx; sc.hidden=false; b.textContent='▶ 다시 지연 거울로'; show(st.buf[st.idx]); dlyLab(); }
      else { sc.hidden=true; b.textContent='⏸ 멈추고 돌려 보기'; st.t0=Date.now(); } return; }
    if(!st.paused) return;
    if(a==='prev'||a==='next'){ st.play=0; st.idx=Math.max(0, Math.min(st.buf.length-1, st.idx+(a==='next'?1:-1))); $('#dlyR',el).value=st.idx; show(st.buf[st.idx]); dlyLab(); }
    if(a==='slow'||a==='slow4'){ if(st.idx>=st.buf.length-1) st.idx=0; st.play=a==='slow'?.5:.25; st.pl0=performance.now(); } }); }
document.addEventListener('click', e => { const t=e.target, d=t.closest('[data-dlyd]'), c=t.closest('[data-dlyc]');
  if(d||c){ const g=dlyGet(); if(d) g.d=+d.dataset.dlyd; if(c) g.cam=c.dataset.dlyc; LS.set('dly', g); const card=t.closest('.dly-card'); if(card){ const w=document.createElement('div'); w.innerHTML=dlyCardHtml(); card.replaceWith(w.firstElementChild); } return; }
  if(t.closest('[data-dlygo]')) dlyRun(); });
window.__dly={get:dlyGet, run:dlyRun, stop:dlyStop, st:() => dlyState};
/* 다시 잴 때가 된 측정 도구: 마지막 측정이 28일 넘으면 탭에 점·위에 칩 */
const TOOL_DUE_D=28;
function toolLast(){ const ms=d => d?parseYmd(d).getTime():0, h=k => ((LS.get(k,{}).hist)||[])[0], r=LS.get('rom',{});
  return {jp:ms(h('jump')&&h('jump').d), bs:ms(h('bsway')&&h('bsway').d), rom:Math.max(0,...Object.values(r).map(x => (x&&x.t)||0)), gt:(h('gait')&&h('gait').t)||0, hrr:ms(h('hrr')&&h('hrr').d), pos:ms(h('posture')&&h('posture').d), step:ms(h('step')&&h('step').d)}; }
function toolDue(){ const L=toolLast(), now=Date.now(); return Object.entries(L).filter(([,t]) => t&&(now-t)/864e5>=TOOL_DUE_D).map(([k,t]) => ({k, days:Math.floor((now-t)/864e5)})).sort((a,b) => b.days-a.days); }
function toolsHtml(){ const k=TOOLS.some(t => t[0]===settings.toolTab)?settings.toolTab:'sn', cur=TOOLS.find(t => t[0]===k); let due=[]; try{ due=toolDue(); }catch(er){}
  const dueK=new Set(due.map(x => x.k)), TN=Object.fromEntries(TOOLS.map(t => [t[0], t[2]]));
  let inner=''; try{ inner=cur[3]()||''; }catch(er){ inner=''; }
  inner=inner.replace(/^<div class="card /, '<div class="tool-body ');
  return `<div class="card tools-card"><h2>폰 도구함 ${tip('폰의 움직임 센서·마이크·화면으로 하는 운동 도구예요. 위에서 골라 쓰고, 마지막으로 고른 도구가 다음에도 열려요. 센서 값과 소리는 이 기기 밖으로 나가지 않아요.')}</h2>
    ${due.length?`<div class="tool-due"><span class="small muted">다시 잴 때가 됐어요</span>${due.slice(0,4).map(x => `<button class="chip" data-tool="${x.k}">${TN[x.k]} · ${x.days}일 전</button>`).join('')}</div>`:''}
    <div class="tool-tabs" role="tablist">${TOOLS.map(t => `<button role="tab" aria-selected="${t[0]===k}" class="${t[0]===k?'on':''}${dueK.has(t[0])?' due':''}" data-tool="${t[0]}"><span>${t[1]}</span>${t[2]}</button>`).join('')}</div>
    ${inner||'<p class="small muted">이 도구는 지금 쓸 수 없어요.</p>'}</div>`; }
/* ---------- 폰 플랭크 코치: 폰을 허리 위에 올리고 버티면 처음 기울기에서 얼마나 벗어나는지 재서 음성으로 바로잡아 줘요. gym.plankc {n, best, last{sec,good}} ---------- */
const PK_TOL=7, PK_FALL=25;
function pkAngle(a,b){ const la=Math.hypot(...a)||1, lb=Math.hypot(...b)||1; const c=(a[0]*b[0]+a[1]*b[1]+a[2]*b[2])/la/lb; return Math.acos(Math.max(-1,Math.min(1,c)))*180/Math.PI; }
function pkCardHtml(){ const g=LS.get('plankc',{n:0,best:0}), ok=!!EXK.plank;
  if(!ok) return '';
  return `<div class="card pk-card"><h2>폰 플랭크 코치 ${tip('플랭크 자세를 잡고 폰을 화면이 위로 오게 허리(엉덩이 바로 위) 가운데에 올려 두세요. 처음 2초의 기울기를 기준으로, 엉덩이가 처지거나 솟아서 몸이 기울면 음성으로 알려 줘요. 무릎을 대거나 크게 무너지면 자동으로 끝나고 버틴 시간을 플랭크 기록으로 남겨요.')}</h2>
    <p class="sub" style="margin:-4px 0 10px">${g.n?`최고 ${hms(g.best)} 버팀${g.last?` · 지난번 ${hms(g.last.sec)}, 바른 자세 ${g.last.good}%`:''}`:'화면을 안 봐도 자세를 소리로 잡아 줘요'}</p>
    <div class="chips"><button class="chip" data-pk="0">⏱ 끝까지</button><button class="chip" data-pk="30">30초</button><button class="chip" data-pk="60">1분</button><button class="chip" data-pk="90">1분 30초</button></div></div>`; }
let pkState=null;
function pkRun(goalS){ if(pkState) return; goalS=+goalS||0; const e=EXK.plank; if(!e) return;
  const el=document.createElement('div'); el.className='ivl sn pk'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','폰 플랭크 코치'); document.body.appendChild(el); document.documentElement.classList.add('nr-hide');
  const st=pkState={el, ph:'idle', g:null, base:null, cal:[], t0:0, good:0, tot:0, dev:0, badT:0, lastSay:0, fallT:0, iv:0, cd:0, h:null, wl:null, lastEv:0};
  const close=() => { clearInterval(st.iv); clearInterval(st.cd); st.h && window.removeEventListener('devicemotion', st.h); st.wl && st.wl.release().catch(()=>{}); el.remove(); pkState=null; document.documentElement.classList.remove('nr-hide'); try{ speechSynthesis.cancel(); }catch(er){} };
  const draw=() => { const run=st.ph==='run', sec=run?(Date.now()-st.t0)/1000:0;
    el.innerHTML=`<header class="ivl-top"><button class="icon-btn" data-kq="x" aria-label="닫기">✕</button><b>플랭크 코치</b><span class="ivl-tot">${goalS?`목표 ${hms(goalS)}`:'끝까지'}</span></header>
      <div class="sn-main"><p class="sn-hold" id="pkMsg">${st.ph==='idle'?'플랭크 자세를 잡고, 폰을 화면이 위로 오게 허리 가운데에 올려요':st.ph==='cal'?'그대로! 기준 자세를 재는 중':'몸을 일직선으로 버텨요'}</p>
        <div class="pk-lvl"><i></i><b id="pkDot"></b></div><b class="sn-n" id="pkT">${hms(sec)}</b><small id="pkG">${run?'바른 자세 100%':''}</small></div>
      <div class="ivl-foot">${st.ph==='idle'?`<button class="btn primary" data-kq="go">${ico('play')}시작 (5초 뒤)</button>`:`<button class="btn primary" data-kq="save">${ico('check')}끝내고 저장</button>`}</div>`; };
  const save=(auto) => { const sec=st.ph==='run'?Math.round((Date.now()-st.t0)/1000):0; const good=st.tot?Math.round(st.good/st.tot*100):0; close();
    if(sec<10){ toast('10초 넘게 버텨야 기록해요'); return; }
    const now=Date.now(), item={k:'plank', sets:[{kg:0, reps:sec, done:true, sensor:1, form:good}]}, ss=sessionStats({start:now-sec*1000, end:now, items:[item]});
    S.logs.push({id:uid(), date:today(), type:'pace', name:'플랭크 코치', start:now-sec*1000, end:now, dur:Math.max(1, Math.round(sec/60)), vol:ss.vol, kcal:ss.kcal, items:[item]}); saveLogs();
    const g=LS.get('plankc',{n:0,best:0}), better=sec>(g.best||0); g.n++; g.best=Math.max(g.best||0, sec); g.last={sec, good}; LS.set('plankc', g);
    try{ syncLink(); }catch(er){} try{ gymBadges(); }catch(er){} render(); toast(`플랭크 ${hms(sec)} · 바른 자세 ${good}%${auto?' (자세가 무너져 끝냈어요)':''}${better&&g.n>1?' · 최고 기록!':''}`); };
  const onMotion=ev => { const a=ev.accelerationIncludingGravity; if(!a||a.x==null) return; st.lastEv=Date.now(); const v=[a.x,a.y||0,a.z||0]; if(!st.g) st.g=v.slice(); for(let i=0;i<3;i++) st.g[i]+=(v[i]-st.g[i])*.15;
    if(st.ph==='cal'){ st.cal.push(st.g.slice()); return; } if(st.ph!=='run') return;
    const dev=pkAngle(st.g, st.base); st.dev=dev; st.tot++; if(dev<=PK_TOL) st.good++; const now=Date.now();
    const dot=$('#pkDot',el); if(dot){ const dx=Math.max(-70,Math.min(70,(st.g[0]-st.base[0])*18)), dy=Math.max(-70,Math.min(70,(st.g[1]-st.base[1])*18)); dot.style.transform=`translate(${dx}px,${dy}px)`; dot.classList.toggle('far', dev>PK_TOL); }
    if(dev>PK_TOL){ if(!st.badT) st.badT=now; if(now-st.badT>800 && now-st.lastSay>3500){ st.lastSay=now; try{ ivSay(dev>14?'몸이 많이 기울었어요. 처음 자세로':'일직선으로'); }catch(er){} navigator.vibrate && navigator.vibrate(60); } } else st.badT=0;
    if(dev>PK_FALL){ if(!st.fallT) st.fallT=now; if(now-st.fallT>1500){ try{ ivSay('끝'); }catch(er){} save(true); } } else st.fallT=0; };
  const start=async () => { try{ if(window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission==='function'){ const r=await Promise.race([DeviceMotionEvent.requestPermission(), new Promise(ok => setTimeout(() => ok('granted'), 2500))]); if(r==='denied'){ toast('움직임 센서 권한이 꺼져 있어요. 브라우저 설정에서 허용해 주세요'); $$('[data-kq="go"]',el).forEach(x => x.disabled=false); return; } } }catch(er){}
    st.h=onMotion; window.addEventListener('devicemotion', st.h); try{ navigator.wakeLock && navigator.wakeLock.request('screen').then(w => st.wl=w).catch(()=>{}); }catch(er){}
    let cd=5; try{ ivSay('자세를 잡고 폰을 허리에 올려요'); }catch(er){} const m=$('#pkMsg',el); m && (m.textContent='5초 안에 자세를 잡고 폰을 허리에 올려요');
    st.cd=setInterval(() => { if(pkState!==st) return clearInterval(st.cd); cd--; const T=$('#pkT',el); T && (T.textContent=cd>0?`${cd}`:'0:00'); if(cd>0){ if(cd<=3) try{ ivSay(['','하나','둘','셋'][cd]); }catch(er){} return; }
      clearInterval(st.cd); st.ph='cal'; st.cal=[]; draw();
      setTimeout(() => { if(pkState!==st) return; if(st.cal.length<5){ const mm=$('#pkMsg',el); mm && (mm.textContent='움직임 센서 신호가 없어요. 폰에서 열어 주세요'); st.ph='idle'; return; }
        const L=st.cal.slice(-20); st.base=[0,1,2].map(i => L.reduce((s,x) => s+x[i],0)/L.length); st.ph='run'; st.t0=Date.now(); st.good=0; st.tot=0; try{ ivSay('시작'); }catch(er){} draw();
        st.iv=setInterval(() => { if(pkState!==st || st.ph!=='run') return clearInterval(st.iv); const sec=(Date.now()-st.t0)/1000, T2=$('#pkT',el), G2=$('#pkG',el); T2 && (T2.textContent=hms(sec)); G2 && (G2.textContent=`바른 자세 ${st.tot?Math.round(st.good/st.tot*100):100}% · 기울기 ${Math.round(st.dev)}°`);
          const s=Math.floor(sec); if(s && s%30===0 && s!==st.saidS){ st.saidS=s; try{ ivSay(`${s/60>=1?`${Math.floor(s/60)}분${s%60?' 30초':''}`:'30초'}`); }catch(er){} }
          if(goalS && sec>=goalS){ try{ ivSay('목표 달성! 끝'); }catch(er){} beep(); save(false); } }, 250); }, 2000); }, 1000); };
  el.addEventListener('click', ev => { const b=ev.target.closest('[data-kq]'); if(!b) return; const a=b.dataset.kq; if(a==='x') return close(); if(a==='save') return st.ph==='run'?save(false):close(); if(a==='go'){ b.disabled=true; start(); } });
  draw(); }
window.__pk={st:() => pkState, angle:pkAngle};
/* ---------- 걸음 리듬: 폰을 주머니에 넣고 1분 걷거나 뛰면 분당 걸음(케이던스)·리듬 고르기·좌우 차이를 재요. 박자 소리로 목표 케이던스 연습. gym.gait {n, hist[{t,mode,spm,steps,cv,asym}]} ---------- */
const GT_SEC=60, GT_WARM=5, GT_MODES={walk:{n:'걷기', bpm:[0,110,120], ok:[100,130]}, run:{n:'달리기', bpm:[0,160,170,180], ok:[165,190]}};
function gtDetector(){ // feed(가속 크기, ms) → 걸음이면 true. 중력(느린 평균)을 빼고, 최근 봉우리 높이의 45%를 넘어 올라갈 때 한 걸음
  const d={lp:null, up:false, pk:[], last:-1e9, cur:0};
  d.feed=(m, t) => { if(d.lp==null) d.lp=m; d.lp+=(m-d.lp)*.04; const h=m-d.lp, avg=d.pk.length?d.pk.reduce((a,b) => a+b,0)/d.pk.length:2.2, thr=Math.max(1.1, avg*.45);
    if(d.up){ d.cur=Math.max(d.cur,h); if(h<thr*.3){ d.up=false; d.pk.push(d.cur); if(d.pk.length>8) d.pk.shift(); } return false; }
    if(h>thr && t-d.last>=250){ d.up=true; d.cur=h; d.last=t; return true; } return false; };
  return d; }
function gtStats(ts){ const iv=[]; for(let i=1;i<ts.length;i++) iv.push(ts[i]-ts[i-1]); if(iv.length<10) return null;
  const sorted=iv.slice().sort((a,b) => a-b), med=sorted[sorted.length>>1], ok=iv.map(x => x>med*.6 && x<med*1.6);
  const good=iv.filter((x,i) => ok[i]), mean=good.reduce((a,b) => a+b,0)/good.length, sd=Math.sqrt(good.reduce((a,b) => a+(b-mean)*(b-mean),0)/good.length);
  const odd=iv.filter((x,i) => ok[i] && i%2===0), even=iv.filter((x,i) => ok[i] && i%2===1), av=a => a.reduce((x,y) => x+y,0)/(a.length||1);
  return {spm:Math.round(60000/mean), cv:+(sd/mean).toFixed(3), asym:+(Math.abs(av(odd)-av(even))/mean*100).toFixed(1), steps:ts.length}; }
function gtTips(r, mode){ const M=GT_MODES[mode], t=[];
  if(mode==='run'){ if(r.spm<M.ok[0]) t.push(`분당 ${r.spm}걸음은 조금 느려요. 보폭을 줄이고 발을 더 자주 내디디면 무릎 부담이 줄어요. 박자 소리를 ${Math.min(180, Math.ceil((r.spm+8)/5)*5)}에 맞춰 보세요.`); else if(r.spm>195) t.push('아주 빠른 발놀림이에요. 힘이 들면 보폭을 조금 늘려도 돼요.'); }
  else if(r.spm<M.ok[0]) t.push('걸음이 느긋해요. 운동으로 걸을 땐 분당 100걸음 넘게(조금 숨이 찰 만큼) 걸어 보세요.');
  if(r.cv>.06) t.push('걸음 간격이 들쭉날쭉해요. 박자 소리를 켜고 일정하게 맞춰 보세요.');
  if(r.asym>6) t.push(`양발 사이 시간이 ${r.asym}% 차이 나요. 한쪽 다리가 약하거나 불편하면 생길 수 있어요. 한 발 서기·런지로 좌우를 같이 키워요.`);
  if(!t.length) t.push('고르고 좋은 리듬이에요!'); return t.join(' '); }
function gtCardHtml(){ const g=LS.get('gait',{n:0,hist:[]}), last=m => (g.hist||[]).find(x => x.mode===m);
  const row=m => { const l=last(m); return l?`<div class="stat"><small>${GT_MODES[m].n} · 고르기 ${Math.max(0,Math.round(100-l.cv*500))} · 좌우 ${l.asym}%</small><b>${l.spm}<em>걸음/분</em></b></div>`:''; };
  const sel=settings.gtBpm||{}, chips=m => GT_MODES[m].bpm.map(b => `<button class="chip ${(+sel[m]||0)===b?'on':''}" data-gtb="${m}:${b}">${b?`♪ ${b}`:'박자 끔'}</button>`).join('');
  return `<div class="card gt-card"><h2>걸음 리듬 ${tip('폰을 바지 앞주머니(또는 허리)에 넣고 1분 동안 걷거나 뛰면 분당 걸음 수(케이던스), 걸음 간격이 얼마나 고른지, 양발 사이 시간 차이를 재요. 달리기는 분당 165~180걸음이 무릎에 부담이 적다고 알려져 있어요. 박자를 고르면 그 빠르기로 딸깍 소리를 내 줘요. 센서 값은 이 기기 밖으로 나가지 않아요.')}</h2>
    <p class="sub" style="margin:-4px 0 10px">${g.n?`${g.n}번 쟀어요`:'폰을 주머니에 넣고 1분 걸어 보세요'}</p>
    ${row('walk')||row('run')?`<div class="stats" style="margin-bottom:10px">${row('walk')}${row('run')}</div>`:''}
    <div class="gt-sel"><span class="small muted">걷기 박자</span><div class="chips">${chips('walk')}</div><span class="small muted">달리기 박자</span><div class="chips">${chips('run')}</div></div>
    <div class="chips" style="margin-top:10px"><button class="chip" data-gt="walk">🚶 1분 걷기</button><button class="chip" data-gt="run">🏃 1분 달리기</button></div></div>`; }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-gtb]'); if(!b) return; const [m,v]=b.dataset.gtb.split(':'); settings.gtBpm=Object.assign({}, settings.gtBpm, {[m]:+v}); saveSettings(); $$(`[data-gtb^="${m}:"]`).forEach(x => x.classList.toggle('on', x===b)); });
let gtState=null;
function gtClick(st){ if(!st.bpm) return; try{ actx=actx||new (window.AudioContext||window.webkitAudioContext)(); const sp=60/st.bpm; if(st.nextT<actx.currentTime) st.nextT=actx.currentTime+.05;
  while(st.nextT<actx.currentTime+.25){ const o=actx.createOscillator(), g=actx.createGain(), t=st.nextT; o.frequency.value=1500; g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(.3,t+.004); g.gain.exponentialRampToValueAtTime(.0001,t+.05); o.connect(g).connect(actx.destination); o.start(t); o.stop(t+.06); st.nextT+=sp; } }catch(er){} }
function gtRun(mode){ if(gtState) return; mode=GT_MODES[mode]?mode:'walk'; const M=GT_MODES[mode];
  const el=document.createElement('div'); el.className='ivl sn gt'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','걸음 리듬'); document.body.appendChild(el); document.documentElement.classList.add('nr-hide');
  const st=gtState={el, mode, ph:'idle', det:gtDetector(), ts:[], t0:0, iv:0, cd:0, h:null, wl:null, n:0, bpm:+((settings.gtBpm||{})[mode])||0, nextT:0, clk:0};
  const close=() => { clearInterval(st.iv); clearInterval(st.cd); clearInterval(st.clk); st.h && window.removeEventListener('devicemotion', st.h); st.wl && st.wl.release().catch(()=>{}); el.remove(); gtState=null; document.documentElement.classList.remove('nr-hide'); try{ speechSynthesis.cancel(); }catch(er){} };
  const draw=(res) => { el.innerHTML=`<header class="ivl-top"><button class="icon-btn" data-gq="x" aria-label="닫기">✕</button><b>걸음 리듬 · ${M.n}</b><span class="ivl-tot">${st.bpm?`♪ ${st.bpm}`:'박자 끔'}</span></header>
      <div class="sn-main">${res?`<p class="sn-hold">${res.spm}걸음/분</p><div class="stats gt-res"><div class="stat"><small>걸음</small><b>${res.steps}</b></div><div class="stat"><small>고르기</small><b>${Math.max(0,Math.round(100-res.cv*500))}</b></div><div class="stat"><small>좌우 차이</small><b>${res.asym}<em>%</em></b></div></div><p class="small gt-tip">${esc(gtTips(res, mode))}</p>`
        :`<p class="sn-hold" id="gtMsg">${st.ph==='idle'?`폰을 주머니에 넣고 시작을 누른 뒤 ${M.n}를 시작해요`:'계속 같은 빠르기로'}</p><b class="sn-n" id="gtN">${st.ph==='run'?st.n:'-'}</b><small id="gtS">걸음</small><div class="gt-p"><i id="gtP" style="width:0%"></i></div>`}</div>
      <div class="ivl-foot">${res?`<button class="btn primary" data-gq="x">${ico('check')}닫기</button>`:st.ph==='idle'?`<button class="btn primary" data-gq="go">${ico('play')}시작 (5초 뒤)</button>`:`<button class="btn" data-gq="x">그만하기</button>`}</div>`; };
  const finish=() => { clearInterval(st.iv); clearInterval(st.clk); st.h && window.removeEventListener('devicemotion', st.h); st.h=null; const r=gtStats(st.ts); try{ ivSay('끝'); }catch(er){} beep();
    if(!r){ st.ph='idle'; draw(); const m=$('#gtMsg',el); m && (m.textContent='걸음이 잘 안 잡혔어요. 폰을 주머니에 단단히 넣고 다시 해 봐요'); return; }
    const g=LS.get('gait',{n:0,hist:[]}); g.n=(g.n||0)+1; g.hist=[{t:Date.now(), mode, ...r}, ...(g.hist||[])].slice(0,30); LS.set('gait', g);
    try{ gymBadges(); }catch(er){} st.ph='done'; draw(r); render(); };
  const onMotion=ev => { const a=ev.accelerationIncludingGravity; if(!a||a.x==null) return; const now=performance.now(), m=Math.hypot(a.x, a.y||0, a.z||0);
    if(st.det.feed(m, now) && st.ph==='run'){ const t=(Date.now()-st.t0)/1000; if(t>=0){ st.ts.push(now); st.n++; const N=$('#gtN',el); N && (N.textContent=st.n); } } };
  const start=async () => { try{ if(window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission==='function'){ const r=await Promise.race([DeviceMotionEvent.requestPermission(), new Promise(ok => setTimeout(() => ok('granted'), 2500))]); if(r==='denied'){ toast('움직임 센서 권한이 꺼져 있어요. 브라우저 설정에서 허용해 주세요'); $$('[data-gq="go"]',el).forEach(x => x.disabled=false); return; } } }catch(er){}
    st.h=onMotion; window.addEventListener('devicemotion', st.h); try{ navigator.wakeLock && navigator.wakeLock.request('screen').then(w => st.wl=w).catch(()=>{}); }catch(er){}
    let cd=5; try{ ivSay(`폰을 주머니에 넣고 ${M.n}를 시작해요`); }catch(er){} if(st.bpm){ st.clk=setInterval(() => gtClick(st), 100); gtClick(st); }
    const m=$('#gtMsg',el); m && (m.textContent=`5초 뒤부터 재요. 지금 ${M.n}를 시작해요`);
    st.cd=setInterval(() => { if(gtState!==st) return clearInterval(st.cd); cd--; const N=$('#gtN',el); N && (N.textContent=cd>0?cd:'0'); if(cd>0) return;
      clearInterval(st.cd); st.ph='run'; st.t0=Date.now(); st.ts=[]; st.n=0; try{ ivSay('지금부터 1분'); }catch(er){} draw();
      st.iv=setInterval(() => { if(gtState!==st || st.ph!=='run') return clearInterval(st.iv); const sec=(Date.now()-st.t0)/1000, P=$('#gtP',el), S=$('#gtS',el); P && (P.style.width=Math.min(100, sec/GT_SEC*100)+'%');
        const r=st.ts.length>=6?gtStats(st.ts.slice(-20).length>=11?st.ts.slice(-20):st.ts):null; S && (S.textContent=r?`걸음 · 지금 분당 ${r.spm}`:'걸음');
        if(sec>=GT_SEC) finish(); }, 250); }, 1000); };
  el.addEventListener('click', ev => { const b=ev.target.closest('[data-gq]'); if(!b) return; const a=b.dataset.gq; if(a==='x') return close(); if(a==='go'){ b.disabled=true; start(); } });
  draw(); }
window.__gt={st:() => gtState, stats:gtStats, det:gtDetector};
/* ---------- 가동 범위 재기: 폰을 팔·다리에 대고 시작 자세 기울기를 기준으로 끝까지 움직여 0.4초 버틴 가장 큰 각도. gym.rom {k:{L,R,t,h[{t,s,v}]}} ---------- */
const ROM=[
  {k:'shf', n:'어깨 앞으로 올리기', put:'폰을 위팔 바깥쪽에 화면이 밖으로 오게 대고, 팔을 몸통 옆에 내린 채 시작해요. 팔꿈치를 펴고 앞으로 머리 위까지 올려요.', norm:180, ok:160, tip:'벽에 손을 짚고 가슴을 내리는 어깨 스트레칭, 폼롤러 위 등 펴기를 해 보세요.'},
  {k:'sha', n:'어깨 옆으로 올리기', put:'폰을 위팔 바깥쪽에 대고, 팔을 몸통 옆에 내린 채 시작해요. 손바닥을 위로 돌려 옆으로 머리 위까지 올려요.', norm:180, ok:160, tip:'문틀 가슴 스트레칭, 옆구리 늘리기를 해 보세요.'},
  {k:'slr', n:'누워서 다리 들기', put:'바르게 누워 폰을 허벅지 위(무릎 바로 위)에 올리고 시작해요. 무릎을 편 채 다리를 천천히 들어요.', norm:90, ok:70, tip:'햄스트링(허벅지 뒤)이 짧아요. 수건을 발에 걸고 누워서 다리 당기기를 매일 30초씩 해 보세요.'},
  {k:'knf', n:'엎드려 무릎 굽히기', put:'엎드려 폰을 종아리(정강이 뒤) 위에 올리고 시작해요. 발뒤꿈치를 엉덩이 쪽으로 굽혀요.', norm:135, ok:120, tip:'허벅지 앞이 짧아요. 선 채 발목 잡고 허벅지 앞 늘리기를 해 보세요.'},
  {k:'ank', n:'발목 굽히기 (무릎 앞으로)', put:'폰을 정강이 앞에 세로로 대고 똑바로 서서 시작해요. 뒤꿈치를 바닥에 붙인 채 무릎을 앞으로 밀어요.', norm:45, ok:35, tip:'발목이 뻣뻣하면 스쿼트 때 뒤꿈치가 들려요. 벽 앞 무릎 밀기·종아리 늘리기를 해 보세요.'}];
const romSide=x => x==='L'?'왼쪽':'오른쪽';
function romCardHtml(){ const r=LS.get('rom',{});
  const row=t => { const d=r[t.k]||{}, cell=sd => { const v=d[sd]; return `<button class="rom-cell ${v==null?'':v>=t.ok?'ok':'low'}" data-rom="${t.k}:${sd}"><small>${romSide(sd)}</small><b>${v==null?'재기':v+'°'}</b></button>`; };
    const diff=d.L!=null&&d.R!=null?Math.abs(d.L-d.R):0;
    return `<div class="rom-row"><div class="rom-name"><b>${t.n}</b><small>보통 ${t.ok}~${t.norm}°${diff>=10?` · <span class="warn-t">좌우 ${diff}° 차이</span>`:''}</small></div>${cell('L')}${cell('R')}</div>`; };
  const low=ROM.filter(t => { const d=r[t.k]||{}; return [d.L,d.R].some(v => v!=null&&v<t.ok); });
  return `<div class="card rom-card"><h2>가동 범위 재기 ${tip('폰의 기울기 센서로 관절이 얼마나 움직이는지 재요(각도기처럼). 시작 자세에서 폰을 몸에 대고 가만히 있으면 기준을 잡고, 천천히 끝까지 움직여 0.4초 버틴 가장 큰 각도를 남겨요. 통증이 있으면 거기서 멈춰요. 보통 범위는 성인의 대략적인 참고값이에요.')}</h2>
    <p class="sub" style="margin:-4px 0 10px">칸을 눌러 왼쪽·오른쪽을 따로 재요</p>
    <div class="rom-list">${ROM.map(row).join('')}</div>
    ${low.length?`<p class="small rom-tip">${esc(low.slice(0,2).map(t => `${t.n}: ${t.tip}`).join(' '))}</p>`:''}</div>`; }
let romState=null;
function romRun(k, side){ if(romState) return; const T=ROM.find(t => t.k===k); if(!T) return; side=side==='R'?'R':'L';
  const el=document.createElement('div'); el.className='ivl sn rom'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','가동 범위 재기'); document.body.appendChild(el); document.documentElement.classList.add('nr-hide');
  const st=romState={el, ph:'idle', g:null, base:null, buf:[], cd:0, h:null, wl:null, ang:0, best:0, win:[], stillT:0};
  const close=() => { clearInterval(st.cd); st.h && window.removeEventListener('devicemotion', st.h); st.wl && st.wl.release().catch(()=>{}); el.remove(); romState=null; document.documentElement.classList.remove('nr-hide'); try{ speechSynthesis.cancel(); }catch(er){} };
  const draw=() => { el.innerHTML=`<header class="ivl-top"><button class="icon-btn" data-rq="x" aria-label="닫기">✕</button><b>${T.n} · ${romSide(side)}</b><span class="ivl-tot">보통 ${T.ok}~${T.norm}°</span></header>
      <div class="sn-main"><p class="sn-hold" id="romMsg">${st.ph==='idle'?esc(T.put):st.ph==='base'?'시작 자세로 가만히…':'천천히 끝까지 움직이고 잠깐 버텨요'}</p>
        <svg class="rom-arc" viewBox="-110 -110 220 220" aria-hidden="true"><circle r="96" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="10"/><path id="romArc" fill="none" stroke="var(--accent)" stroke-width="10" stroke-linecap="round" d=""/><path id="romOk" fill="none" stroke="rgba(52,199,89,.55)" stroke-width="3" d="${romArcD(T.ok,104,T.norm,T.norm*1.1)}"/></svg>
        <b class="sn-n" id="romA">${st.ph==='run'?Math.round(st.ang)+'°':'-'}</b><small id="romB">${st.ph==='run'?`가장 크게 ${st.best}°`:''}</small></div>
      <div class="ivl-foot">${st.ph==='idle'?`<button class="btn primary" data-rq="go">${ico('play')}시작 (3초 뒤)</button>`:st.ph==='run'?`<button class="btn primary" data-rq="save">${ico('check')}끝내고 저장</button>`:''}</div>`; };
  const save=() => { const v=st.best; close(); if(v<5){ toast('움직임이 너무 작아요. 다시 재 봐요'); return; }
    const r=LS.get('rom',{}), d=r[k]||{h:[]}; const prev=d[side]; d[side]=v; d.t=Date.now(); d.h=[{t:Date.now(), s:side, v}, ...(d.h||[])].slice(0,20); r[k]=d; LS.set('rom', r);
    try{ gymBadges(); }catch(er){} render(); toast(`${T.n} ${romSide(side)} ${v}°${prev!=null?` · 지난번 ${prev}°`:''}${v>=T.ok?' · 보통 범위예요':' · 조금 뻣뻣해요'}`); };
  const onMotion=ev => { const a=ev.accelerationIncludingGravity; if(!a||a.x==null) return; const v=[a.x,a.y||0,a.z||0]; if(!st.g) st.g=v.slice(); for(let i=0;i<3;i++) st.g[i]+=(v[i]-st.g[i])*.2; const now=performance.now();
    if(st.ph==='base'){ st.buf.push(st.g.slice()); if(st.buf.length>30) st.buf.shift(); const m=st.buf.length>=20&&st.buf.every(x => pkAngle(x, st.buf[0])<2);
      if(m){ st.base=st.buf.slice(-10).reduce((s,x) => s.map((y,i) => y+x[i]/10),[0,0,0]); st.ph='run'; st.best=0; st.win=[]; try{ ivSay('좋아요. 천천히 끝까지'); }catch(er){} draw(); } return; }
    if(st.ph!=='run') return; st.ang=pkAngle(st.g, st.base); st.win.push([now, st.ang]); while(st.win.length && now-st.win[0][0]>400) st.win.shift();
    if(st.win.length>=5 && now-st.win[0][0]>300){ const held=Math.round(Math.min(...st.win.map(x => x[1]))); if(held>st.best){ st.best=held; } }
    const A=$('#romA',el), B=$('#romB',el), arc=$('#romArc',el); A && (A.textContent=Math.round(st.ang)+'°'); B && (B.textContent=`가장 크게 ${st.best}°`); arc && arc.setAttribute('d', romArcD(0,96,Math.min(T.norm*1.1, st.ang), T.norm*1.1)); };
  const start=async () => { try{ if(window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission==='function'){ const r=await Promise.race([DeviceMotionEvent.requestPermission(), new Promise(ok => setTimeout(() => ok('granted'), 2500))]); if(r==='denied'){ toast('움직임 센서 권한이 꺼져 있어요. 브라우저 설정에서 허용해 주세요'); $$('[data-rq="go"]',el).forEach(x => x.disabled=false); return; } } }catch(er){}
    st.h=onMotion; window.addEventListener('devicemotion', st.h); try{ navigator.wakeLock && navigator.wakeLock.request('screen').then(w => st.wl=w).catch(()=>{}); }catch(er){}
    let cd=3; try{ ivSay('시작 자세로 폰을 대요'); }catch(er){}
    st.cd=setInterval(() => { if(romState!==st) return clearInterval(st.cd); cd--; const A=$('#romA',el); A && (A.textContent=cd>0?cd:'…'); if(cd>0) return; clearInterval(st.cd); st.ph='base'; st.buf=[]; draw();
      setTimeout(() => { if(romState===st && st.ph==='base' && !st.buf.length){ const m=$('#romMsg',el); m && (m.textContent='움직임 센서 신호가 없어요. 폰에서 열어 주세요'); } }, 2500); }, 1000); };
  el.addEventListener('click', ev => { const b=ev.target.closest('[data-rq]'); if(!b) return; const a=b.dataset.rq; if(a==='x') return close(); if(a==='save') return save(); if(a==='go'){ b.disabled=true; start(); } });
  draw(); }
function romArcD(a0, R, a1, full){ full=full||a1; const sc=270/Math.max(full,1), p=d => { const t=(-225+d*sc)*Math.PI/180; return `${(R*Math.cos(t)).toFixed(1)} ${(R*Math.sin(t)).toFixed(1)}`; }; if(a1-a0<.5) return ''; return `M ${p(a0)} A ${R} ${R} 0 ${(a1-a0)*sc>180?1:0} 1 ${p(a1)}`; }
window.__rom={st:() => romState};
/* ---------- 7가지 체력 지도(기초 체력 측정 카드 안): 폰 도구·기록에 흩어진 값을 7가지(근력·순발력·균형·코어·유연성·반응·심폐)로 0~100 환산, 레이더+달마다 남기기. gym.fit [{d, v{k:점수}}] ---------- */
const FITX=[['str','근력'],['pow','순발력'],['bal','균형'],['core','코어'],['flex','유연성'],['rea','반응'],['car','심폐']];
const fitxC=v => Math.max(0, Math.min(100, Math.round(v)));
function fitxScores(){ const f=settings.sex==='f', out={};
  const L=Object.keys(LV_STD).map(lvFor).filter(x => x&&!x.none); const man=k => { const r=[...S.fit].reverse().find(x => x[k]!=null); return r?{v:r[k], p:Math.min(100, fitPct(FIT.find(f => f.k===k), r[k]))}:null; };
  const pu=man('pu'); out.str=L.length?{v:fitxC(L.reduce((a,x) => a+((x.i+1)+x.frac)/5*100,0)/L.length), t:`${L.length}가지 동작 수준`}:pu?{v:pu.p, t:`팔굽혀펴기 ${pu.v}회`}:{go:'lv', t:'팔굽혀펴기 측정이나 스쿼트·벤치 기록으로 채워져요'};
  const j=LS.get('jump',{best:0}); out.pow=j.best?{v:fitxC(((j.best/(f?.75:1))-10)/50*100), t:`제자리 점프 ${j.best}cm`}:{go:'jp', t:'폰 점프로 재요'};
  const b=LS.get('bsway',{best:{}}), bv=Object.values(b.best||{}); const mb=man('bal'); out.bal=bv.length?{v:fitxC(bv.reduce((a,x) => a+x,0)/bv.length), t:`폰 균형 ${bv.length}가지 자세 평균`}:mb?{v:mb.p, t:`눈 감고 한 발 ${mb.v}초`}:{go:'bs', t:'폰 균형 재기로 재요'};
  const p=LS.get('plankc',{best:0}), mp=man('pl'), ps=Math.max(p.best||0, mp?mp.v:0); out.core=ps?{v:fitxC(ps/120*100), t:`플랭크 ${hms(ps)}`}:{go:'pk', t:'폰 플랭크 코치로 재요'};
  const r=LS.get('rom',{}), rv=[]; ROM.forEach(t => { const d=r[t.k]; if(!d) return; ['L','R'].forEach(sd => { if(d[sd]!=null) rv.push(Math.min(1, d[sd]/t.norm)*100); }); });
  out.flex=rv.length?{v:fitxC(rv.reduce((a,x) => a+x,0)/rv.length), t:`가동 범위 ${rv.length}곳`}:{go:'rom', t:'폰 가동 범위로 재요'};
  const q=LS.get('react',{best:0}); out.rea=q.best?{v:fitxC((400-q.best)/2), t:`반응 ${q.best}ms`}:{go:'rt', t:'반응 속도 재기로 재요'};
  const h=rhrStat(), bpm=h?Math.round(h.now7||h.last.bpm):0, hr=(LS.get('hrr',{hist:[]}).hist||[]).slice(0,3), hd=hr.length?Math.round(hr.reduce((a,x) => a+x.drop,0)/hr.length):0;
  const cs=[], ct=[]; if(bpm){ cs.push(fitxC((90-bpm)*2.5)); ct.push(`쉬는 심박 ${bpm}회/분`); } if(hd){ cs.push(fitxC((hd-5)/25*100)); ct.push(`심박 회복 −${hd}회`); } const sp=((LS.get('step',{hist:[]}).hist)||[])[0]; if(sp){ cs.push(fitxC((6-sp.lv)/6*100)); ct.push(`스텝 테스트 ${STEP_LV[sp.lv][0]}`); }
  out.car=cs.length?{v:Math.round(cs.reduce((a,x) => a+x,0)/cs.length), t:ct.join(' · ')+(cs.length<2?(bpm?' (심박 회복도 재면 더 정확해요)':' (쉬는 심박도 재면 더 정확해요)'):'')}:{go:'hr', t:'쉬는 심박이나 심박 회복을 재요'};
  return FITX.map(([k,n]) => Object.assign({k,n}, out[k])); }
function fitxRadar(A, B){ const N=A.length, R=74, pt=(i,v) => { const a=-Math.PI/2+i*2*Math.PI/N, rr=R*(v||0)/100; return `${(rr*Math.cos(a)).toFixed(1)},${(rr*Math.sin(a)).toFixed(1)}`; };
  const ring=[25,50,75,100].map(v => `<polygon points="${A.map((_,i) => pt(i,v)).join(' ')}" fill="none" stroke="var(--line-soft)" stroke-width="1"/>`).join('');
  const lab=A.map((x,i) => { const a=-Math.PI/2+i*2*Math.PI/N; return `<text x="${(92*Math.cos(a)).toFixed(1)}" y="${(92*Math.sin(a)+4).toFixed(1)}" text-anchor="middle" font-size="11" fill="var(--txt-2)">${x.n}</text>`; }).join('');
  const poly=(L,cls) => `<polygon class="${cls}" points="${L.map((x,i) => pt(i,x.v==null?0:x.v)).join(' ')}"/>`;
  return `<svg class="fit-radar" viewBox="-110 -105 220 210" aria-hidden="true">${ring}${B?poly(B,'fit-old'):''}${poly(A,'fit-now')}${lab}</svg>`; }
function fitxHtml(){ let L; try{ L=fitxScores(); }catch(er){ return ''; } const have=L.filter(x => x.v!=null); if(!have.length) return '';
  const all=Math.round(have.reduce((a,x) => a+x.v,0)/have.length), H=LS.get('fitx',[]), prev=H.length?H[H.length-1]:null, prevL=prev?L.map(x => ({n:x.n, v:prev.v[x.k]})):null;
  const lowest=have.slice().sort((a,b) => a.v-b.v)[0], due=!prev||(Date.now()-parseYmd(prev.d).getTime())/864e5>=28;
  const rows=L.map(x => { const d=prev&&prev.v[x.k]!=null&&x.v!=null?x.v-prev.v[x.k]:null;
    return `<div class="fit-row"><span>${x.n}</span>${x.v!=null?`<i class="fit-bar"><u style="width:${Math.max(3,x.v)}%"></u></i><b>${x.v}${d?`<em class="${d>0?'up':'dn'}">${d>0?'+':''}${d}</em>`:''}</b>`:`<button class="chip fit-go" data-fit="${x.go}">재기</button>`}<small>${esc(x.t)}</small></div>`; }).join('');
  return `<div class="fit-card"><h3 class="fit-h">7가지 체력 지도 ${tip('폰 도구와 운동 기록에 있는 값을 일곱 가지 체력으로 모아 0~100으로 보여 줘요. 기준은 일반 성인을 위한 대략적인 참고값이라 순위가 아니라 나의 변화를 보는 데 써요. 위 측정값과 폰 도구(점프·균형·플랭크·가동 범위·반응·심박) 값을 함께 써요. 4주마다 [이번 달 남기기]를 누르면 지난번과 비교돼요.')}</h3>
    <div class="fit-top">${fitxRadar(L, prevL)}<div class="fit-sum"><b>${all}</b><small>채운 ${have.length}/7가지 평균</small>${prev?`<small class="muted">점선 = ${prev.d.slice(5).replace('-','/')} 기록</small>`:''}</div></div>
    <div class="fit-list">${rows}</div>
    <p class="small muted" style="margin-top:8px">${lowest?`가장 키울 곳: <b>${lowest.n}</b>. `:''}${due?'이번 달 점검을 남겨 두면 다음 달에 얼마나 늘었는지 보여 줘요.':`다음 점검은 ${addDays(prev.d,28).slice(5).replace('-','/')} 쯤이에요.`}</p>
    <div class="row" style="margin-top:8px"><button class="btn ${due?'primary':''}" data-fit="save">${ico('check')}이번 달 남기기</button><button class="btn" data-fit="share">${ico('share')}이미지로 저장</button></div></div>`; }
async function fitxShare(){ const L=fitxScores(), have=L.filter(x => x.v!=null); if(!have.length) return toast('먼저 한 가지 이상 재 주세요');
  const all=Math.round(have.reduce((a,x) => a+x.v,0)/have.length), H=LS.get('fitx',[]), prev=H.length?H[H.length-1]:null;
  const pa=prev?(() => { const v=Object.values(prev.v); return v.length?Math.round(v.reduce((a,x) => a+x,0)/v.length):null; })():null;
  const srt=have.slice().sort((a,b) => b.v-a.v), lo=srt[srt.length-1];
  const ups=prev?have.filter(x => prev.v[x.k]!=null).map(x => [x, x.v-prev.v[x.k]]).sort((a,b) => b[1]-a[1]):[];
  const rows=(ups.length?ups.slice(0,3).map(([x,d]) => [x.n, x.t, `${x.v}점 ${d>=0?'+':''}${d}`]):srt.slice(0,3).map(x => [x.n, x.t, `${x.v}점`]));
  try{ const r=await NookShare.save({room:'운동방', title:'7가지 체력 지도', sub:`${today().replace(/-/g,'.')} · 채운 ${have.length}/7가지`, file:`gym-fitmap-${today()}`,
    stats:[['종합', all+'점', pa!=null?`${all-pa>=0?'+':''}${all-pa}점`:''], ['가장 강한 곳', srt[0].n, srt[0].v+'점'], ['키울 곳', lo.n, lo.v+'점'], ['점검 횟수', H.length+'번', '']],
    rowsTitle: ups.length?'지난 점검보다':'잘하는 체력', rows, barsTitle:'체력별 점수(0~100)', bars: srt.slice(0,6).map(x => [x.n, x.v])});
    if(r==='saved') toast('이미지를 저장했어요'); }catch(e){ toast(e.message); } }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-fit]'); if(!b) return; const k=b.dataset.fit;
  if(k==='save'){ const L=fitxScores(), v={}; L.forEach(x => { if(x.v!=null) v[x.k]=x.v; }); const H=LS.get('fitx',[]).filter(x => x.d!==today()); H.push({d:today(), v}); LS.set('fitx', H.slice(-24)); try{ gymBadges(); }catch(er){} render(); toast('이번 달 체력 점검을 남겼어요'); return; }
  if(k==='share') return fitxShare(); if(k==='rt') return rtRun(); if(k==='hr') return rhrSheet(); if(k==='lv'){ toast('오늘 탭에서 스쿼트·벤치프레스·푸시업 같은 운동을 기록하면 채워져요'); return; }
  settings.toolTab=k; saveSettings(); go('today'); setTimeout(() => { const c=$('.tools-card'); c && c.scrollIntoView({behavior:'smooth', block:'start'}); }, 120); });
/* ---------- 심박 회복: 힘든 운동 직후 카메라 심박 → 1분 쉬고 → 다시 재서 떨어진 정도(HRR). gym.hrr {hist[{d,b1,b2,drop,gap}]} ---------- */
const HRR_WAIT=60;
const hrrLv=d => d>=20?['좋아요','ok']:d>=12?['보통','mid']:['낮아요','low'];
function hrrCardHtml(){ const g=LS.get('hrr',{hist:[]}), H=g.hist||[], l=H[0], best=H.length?Math.max(...H.map(x => x.drop)):0;
  const trend=H.slice(0,8).reverse();
  return `<div class="card hrr-card"><h2>심박 회복 ${tip('인터벌·계단 오르기처럼 숨이 찬 운동을 막 끝냈을 때 카메라로 심박을 재고, 1분 동안 가만히 쉰 뒤 다시 재요. 1분 동안 심박이 얼마나 내려갔는지(심박 회복)는 심폐 체력이 좋아질수록 커져요. 대략 20회 넘게 내려가면 좋고, 12회 아래면 낮은 편이에요. 몸이 아프거나 어지러우면 바로 쉬세요.')}</h2>
    ${l?`<div class="stats" style="margin-bottom:8px"><div class="stat"><small>지난번 · ${l.d.slice(5).replace('-','/')}</small><b>−${l.drop}<em>회/1분</em></b></div><div class="stat"><small>${l.b1} → ${l.b2}회/분</small><b class="hrr-${hrrLv(l.drop)[1]}">${hrrLv(l.drop)[0]}</b></div></div>
      ${trend.length>1?`<div class="hrr-trend">${trend.map(x => `<i style="height:${Math.max(8,Math.min(100,x.drop/35*100))}%" class="hrr-${hrrLv(x.drop)[1]}" title="${x.d} −${x.drop}"></i>`).join('')}</div><p class="small muted" style="margin:4px 0 8px">최근 ${trend.length}번 · 최고 −${best}회</p>`:''}`
      :'<p class="sub" style="margin:-4px 0 10px">숨이 찬 운동을 끝낸 바로 그때 눌러요</p>'}
    <button class="btn primary" data-hrr="go">${ico('play')}지금 재기 (운동 직후)</button></div>`; }
let hrrState=null;
function hrrRun(){ if(hrrState) return; const el=document.createElement('div'); el.className='ivl sn hrr'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','심박 회복 재기'); document.body.appendChild(el); document.documentElement.classList.add('nr-hide');
  const st=hrrState={el, ph:'b1', b1:0, b2:0, t1:0, iv:0};
  const close=() => { clearInterval(st.iv); el.remove(); hrrState=null; document.documentElement.classList.remove('nr-hide'); };
  const draw=() => { const res=st.ph==='done', drop=st.b1-st.b2, lv=hrrLv(drop);
    el.innerHTML=`<header class="ivl-top"><button class="icon-btn" data-hq="x" aria-label="닫기">✕</button><b>심박 회복</b><span class="ivl-tot">${st.ph==='b1'?'1/2':st.ph==='done'?'끝':'2/2'}</span></header>
      <div class="sn-main">${st.ph==='b1'?`<p class="sn-hold">운동을 막 끝냈다면 바로 첫 심박을 재요. 카메라에 검지를 대고 20초예요.</p><div class="ppg-heart">♥</div>`
        :st.ph==='wait'?`<p class="sn-hold">첫 심박 <b>${st.b1}회/분</b>. 이제 앉거나 선 채로 가만히 숨을 고르세요.</p><b class="sn-n" id="hrrT">${HRR_WAIT}</b><small>초 뒤에 다시 재요</small><div class="sn-lv"><i id="hrrP" style="width:0%"></i></div>`
        :st.ph==='b2'?`<p class="sn-hold">1분이 지났어요. 다시 카메라에 검지를 대요.</p><div class="ppg-heart">♥</div>`
        :`<p class="sn-hold">${st.b1} → ${st.b2}회/분</p><b class="sn-n">−${drop}</b><small>1분 동안 내려간 심박</small><p class="hrr-big hrr-${lv[1]}">${lv[0]}</p><p class="small gt-tip">${drop>=20?'심장이 빨리 돌아와요. 지금 운동 강도를 잘 견디고 있어요.':drop>=12?'보통이에요. 일주일에 2~3번 숨찬 운동(인터벌)을 꾸준히 하면 더 빨리 돌아와요.':'회복이 느린 편이에요. 잠이 모자라거나 피곤해도 그래요. 가벼운 유산소를 자주 하고, 계속 낮으면 무리하지 마세요.'}</p>`}</div>
      <div class="ivl-foot">${st.ph==='b1'?`<button class="btn primary" data-hq="cam">${ico('play')}첫 심박 재기</button>`:st.ph==='b2'?`<button class="btn primary" data-hq="cam">${ico('play')}두 번째 재기</button>`:st.ph==='done'?`<button class="btn primary" data-hq="x">${ico('check')}닫기</button>`:''}</div>`; };
  const wait=() => { st.ph='wait'; st.t1=Date.now(); draw(); try{ ivSay('가만히 숨을 고르세요'); }catch(er){}
    st.iv=setInterval(() => { if(hrrState!==st) return clearInterval(st.iv); const e=(Date.now()-st.t1)/1000, T=$('#hrrT',el), P=$('#hrrP',el); T && (T.textContent=Math.max(0,Math.ceil(HRR_WAIT-e))); P && (P.style.width=Math.min(100,e/HRR_WAIT*100)+'%');
      if(e>=HRR_WAIT){ clearInterval(st.iv); st.ph='b2'; beep(); navigator.vibrate && navigator.vibrate([150,80,150]); try{ ivSay('다시 재요'); }catch(er){} draw(); } }, 250); };
  const done=() => { const drop=st.b1-st.b2; st.ph='done'; const g=LS.get('hrr',{hist:[]}); g.hist=[{d:today(), b1:st.b1, b2:st.b2, drop, gap:Math.round((Date.now()-st.t1)/1000)}, ...(g.hist||[])].slice(0,30); LS.set('hrr', g); try{ gymBadges(); }catch(er){} draw(); render(); };
  el.addEventListener('click', ev => { const b=ev.target.closest('[data-hq]'); if(!b) return; const a=b.dataset.hq; if(a==='x') return close();
    if(a==='cam'){ const ph=st.ph; ppgRun(bpm => { if(hrrState!==st||!bpm) return; if(ph==='b1'){ st.b1=bpm; wait(); } else { st.b2=bpm; done(); } }); } });
  draw(); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-hrr]'); if(b) hrrRun(); });
window.__hrr={st:() => hrrState};
/* ---------- 3분 스텝 테스트: 계단 한 칸(약 30cm)을 박자 96(올-올-내-내)에 맞춰 3분 → 바로 앉아 카메라 심박. 나이·성별 기준표로 등급. 주머니 폰이 걸음 빠르기 확인. gym.step {hist[{d,bpm,lv,spm,steps}]} ---------- */
const STEP_BPM=96, STEP_SEC=180;
const STEP_NORM={m:[[25,76,84,93,100,107,119],[35,76,85,94,102,110,121],[45,76,88,98,105,113,124],[55,82,93,101,111,119,126],[65,77,94,100,109,117,128],[200,81,92,102,110,118,126]],
  f:[[25,81,93,102,110,120,131],[35,80,92,101,110,119,129],[45,84,96,104,112,120,132],[55,91,101,110,118,124,132],[65,92,103,111,118,127,135],[200,92,101,111,121,126,133]]};
const STEP_LV=[['아주 좋음','ok'],['좋음','ok'],['평균 이상','ok'],['평균','mid'],['평균 아래','mid'],['낮음','low'],['아주 낮음','low']];
function stepLv(bpm){ const age=+settings.age||30, row=STEP_NORM[settings.sex==='f'?'f':'m'].find(r => age<=r[0]); const i=row.slice(1).findIndex(x => bpm<=x); return i<0?6:i; }
function stepCardHtml(){ const H=(LS.get('step',{hist:[]}).hist)||[], l=H[0], tr=H.slice(0,8).reverse();
  return `<div class="card step-card"><h2>3분 스텝 테스트 ${tip('계단 한 칸(높이 약 30cm)이나 튼튼한 받침을 박자 96에 맞춰 올라-올라-내려-내려로 3분 동안 오르내려요. 끝나면 바로 앉아 카메라로 심박을 재요. 같은 운동 뒤 심박이 낮을수록 심폐 체력이 좋아요. 나이·성별 기준표(YMCA 스텝 테스트)로 대략의 등급을 보여 줘요. 원래는 1분 동안 세는데, 여기서는 끝나자마자 20초를 재서 조금 높게 나올 수 있어요. 가슴이 아프거나 어지러우면 바로 멈추세요.')}</h2>
    ${l?`<div class="stats" style="margin-bottom:8px"><div class="stat"><small>지난번 · ${l.d.slice(5).replace('-','/')}</small><b>${l.bpm}<em>회/분</em></b></div><div class="stat"><small>${+settings.age||30}세 ${settings.sex==='f'?'여성':'남성'} 기준</small><b class="hrr-${STEP_LV[l.lv][1]}">${STEP_LV[l.lv][0]}</b></div></div>
      ${tr.length>1?`<div class="hrr-trend">${tr.map(x => `<i style="height:${Math.max(8,Math.min(100,(150-x.bpm)/80*100))}%" class="hrr-${STEP_LV[x.lv][1]}" title="${x.d} ${x.bpm}"></i>`).join('')}</div><p class="small muted" style="margin:4px 0 8px">최근 ${tr.length}번 · 막대가 높을수록 심박이 낮아요(좋아요)</p>`:''}`
      :'<p class="sub" style="margin:-4px 0 10px">계단 한 칸만 있으면 돼요. 폰을 주머니에 넣으면 박자를 잘 지켰는지도 봐 줘요.</p>'}
    <button class="btn primary" data-stp="go">${ico('play')}테스트 시작</button></div>`; }
let stepState=null;
function stepRun(){ if(stepState) return; const el=document.createElement('div'); el.className='ivl sn step'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','3분 스텝 테스트'); document.body.appendChild(el); document.documentElement.classList.add('nr-hide');
  const st=stepState={el, ph:'idle', det:gtDetector(), ts:[], t0:0, iv:0, clk:0, h:null, wl:null, n:0, bpm:STEP_BPM, nextT:0, res:null};
  const stopSensors=() => { clearInterval(st.iv); clearInterval(st.clk); st.h && window.removeEventListener('devicemotion', st.h); st.h=null; st.wl && st.wl.release().catch(()=>{}); st.wl=null; };
  const close=() => { stopSensors(); el.remove(); stepState=null; document.documentElement.classList.remove('nr-hide'); try{ speechSynthesis.cancel(); }catch(er){} };
  const draw=() => { const r=st.res;
    el.innerHTML=`<header class="ivl-top"><button class="icon-btn" data-sq="x" aria-label="닫기">✕</button><b>3분 스텝 테스트</b><span class="ivl-tot">♪ ${STEP_BPM}</span></header>
      <div class="sn-main">${st.ph==='idle'?`<p class="sn-hold">계단 앞에 서요. 박자 하나에 발 하나: 올라-올라-내려-내려. 시작하면 5초 뒤 박자가 나와요.</p><div class="step-feet"><span>올라</span><span>올라</span><span>내려</span><span>내려</span></div>`
        :st.ph==='run'?`<p class="sn-hold" id="stMsg">박자에 맞춰 계속</p><b class="sn-n" id="stT">3:00</b><small id="stS">${st.n?`걸음 ${st.n}`:''}</small><div class="gt-p"><i id="stP" style="width:0%"></i></div><div class="step-feet" id="stF"><span>올라</span><span>올라</span><span>내려</span><span>내려</span></div>`
        :st.ph==='cam'?`<p class="sn-hold">끝! 바로 앉아서 검지를 카메라에 대요.</p><div class="ppg-heart">♥</div>${st.spm?`<p class="small muted">걸음 빠르기 ${st.spm}걸음/분 (목표 ${STEP_BPM})</p>`:''}`
        :`<p class="sn-hold">운동 직후 심박</p><b class="sn-n">${r.bpm}</b><small>회/분</small><p class="hrr-big hrr-${STEP_LV[r.lv][1]}">${STEP_LV[r.lv][0]}</p>${r.spm?`<p class="small muted">걸음 빠르기 ${r.spm}걸음/분 · ${Math.abs(r.spm-STEP_BPM)<=8?'박자를 잘 지켰어요':r.spm<STEP_BPM?'박자보다 느려서 실제보다 좋게 나왔을 수 있어요':'박자보다 빨랐어요'}</p>`:''}<p class="small gt-tip">${r.lv<=2?'심폐 체력이 좋아요. 지금 운동을 꾸준히 이어 가요.':r.lv<=4?'보통이에요. 주 3번 30분 빠르게 걷기나 인터벌을 하면 몇 주 안에 숫자가 내려가요.':'심박이 높게 나왔어요. 가벼운 유산소부터 자주 해요. 잠이 모자라거나 피곤해도 높게 나와요.'}</p>`}</div>
      <div class="ivl-foot">${st.ph==='idle'?`<button class="btn primary" data-sq="go">${ico('play')}시작 (5초 뒤)</button>`:st.ph==='run'?`<button class="btn" data-sq="x">그만하기</button>`:st.ph==='cam'?`<button class="btn primary" data-sq="cam">${ico('play')}심박 재기</button>`:`<button class="btn primary" data-sq="x">${ico('check')}닫기</button>`}</div>`; };
  const onMotion=ev => { const a=ev.accelerationIncludingGravity; if(!a||a.x==null) return; const now=performance.now(), m=Math.hypot(a.x, a.y||0, a.z||0);
    if(st.det.feed(m, now) && st.ph==='run' && Date.now()>=st.t0){ st.ts.push(now); st.n++; const S=$('#stS',el); S && (S.textContent=`걸음 ${st.n}`); } };
  const finish=() => { stopSensors(); beep(); navigator.vibrate && navigator.vibrate([200,100,200]); try{ ivSay('끝. 바로 앉아서 심박을 재요'); }catch(er){}
    const T=st.ts.slice(2); st.spm=T.length>=20?Math.round((T.length-1)/((T[T.length-1]-T[0])/60000)):0; st.ph='cam'; draw(); };
  const start=async () => { try{ if(window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission==='function'){ await Promise.race([DeviceMotionEvent.requestPermission(), new Promise(ok => setTimeout(() => ok('granted'), 2500))]); } }catch(er){}
    st.h=onMotion; window.addEventListener('devicemotion', st.h); try{ navigator.wakeLock && navigator.wakeLock.request('screen').then(w => st.wl=w).catch(()=>{}); }catch(er){}
    st.ph='run'; st.t0=Date.now()+5000; st.nextT=0; draw(); try{ ivSay('5초 뒤에 시작해요'); }catch(er){}
    setTimeout(() => { if(stepState!==st||st.ph!=='run') return; st.clk=setInterval(() => gtClick(st), 100); gtClick(st); }, 5000);
    st.iv=setInterval(() => { if(stepState!==st) return clearInterval(st.iv); const e=(Date.now()-st.t0)/1000, T=$('#stT',el), P=$('#stP',el), M=$('#stMsg',el);
      if(e<0){ T && (T.textContent=Math.ceil(-e)); M && (M.textContent='곧 시작해요'); return; }
      const left=Math.max(0, STEP_SEC-e); T && (T.textContent=`${Math.floor(left/60)}:${String(Math.floor(left%60)).padStart(2,'0')}`); P && (P.style.width=Math.min(100,e/STEP_SEC*100)+'%'); M && (M.textContent=e<10?'올라-올라-내려-내려':left<=30?'거의 다 왔어요!':'박자에 맞춰 계속');
      const k=Math.floor(e*STEP_BPM/60)%4; $$('#stF span',el).forEach((x,i) => x.classList.toggle('on', i===k));
      if(Math.abs(e-60)<.13||Math.abs(e-120)<.13){ try{ ivSay(e<90?'1분 지났어요':'1분 남았어요'); }catch(er){} }
      if(e>=STEP_SEC) finish(); }, 100); };
  const save=bpm => { const lv=stepLv(bpm); st.res={bpm, lv, spm:st.spm}; const g=LS.get('step',{hist:[]}); g.hist=[{d:today(), bpm, lv, spm:st.spm||0, steps:st.n}, ...(g.hist||[])].slice(0,30); LS.set('step', g); st.ph='done'; try{ gymBadges(); }catch(er){} draw(); render(); };
  el.addEventListener('click', ev => { const b=ev.target.closest('[data-sq]'); if(!b) return; const a=b.dataset.sq; if(a==='x') return close();
    if(a==='go'){ b.disabled=true; start(); } if(a==='cam') ppgRun(bpm => { if(stepState!==st||!bpm) return; save(bpm); }); });
  draw(); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-stp]'); if(b) stepRun(); });
window.__step={st:() => stepState, lv:stepLv};
/* ---------- 좌우·자세 점검 모음: 가동 범위 좌우 차이, 한 발 균형 좌우, 걸음 좌우 차이, 옆모습 목 각도를 한곳에. 찾은 것마다 바로 해 볼 동작 ---------- */
const BC_FIX={shf:['catcow','superman'], sha:['lateral','catcow'], slr:['hamstretch','rdl'], knf:['lunge','hipopen'], ank:['goblet','lunge'], bal:['bulgarian','lunge'], gait:['lunge','bridge'], neck:['superman','catcow'], low:['hipopen','hamstretch']};
function bcFind(){ const out=[], r=LS.get('rom',{});
  ROM.forEach(t => { const d=r[t.k]; if(!d) return; const L=d.L, R=d.R;
    if(L!=null&&R!=null&&Math.abs(L-R)>=10){ const weak=L<R?'L':'R', df=Math.abs(L-R); out.push({lv:df>=20?2:1, t:`${romSide(weak)} ${t.n} ${df}° 덜 돼요`, s:`${L}° / ${R}° · 좌우 차이가 크면 한쪽에 부담이 몰려요. 약한 쪽을 한 번 더 늘려요.`, fix:BC_FIX[t.k]}); }
    else { const lo=[L,R].filter(v => v!=null&&v<t.ok); if(lo.length) out.push({lv:1, t:`${t.n} 범위가 좁아요`, s:`${Math.min(...lo)}° (기준 ${t.ok}°↑) · ${t.tip||''}`, fix:BC_FIX[t.k]}); } });
  const b=(LS.get('bsway',{}).last)||{}; if(b.oneL&&b.oneR&&Math.abs(b.oneL.sc-b.oneR.sc)>=12){ const df=Math.abs(b.oneL.sc-b.oneR.sc); out.push({lv:df>=25?2:1, t:`${b.oneL.sc<b.oneR.sc?'왼발':'오른발'}로 설 때 더 흔들려요`, s:`한 발 균형 ${b.oneL.sc} / ${b.oneR.sc}점 · 발목·엉덩이 옆 근육이 약하면 생겨요.`, fix:BC_FIX.bal}); }
  const g=((LS.get('gait',{}).hist)||[]).find(x => x.mode==='walk'); if(g&&g.asym>6) out.push({lv:g.asym>10?2:1, t:`걸을 때 양발 리듬이 ${g.asym}% 달라요`, s:'한쪽 다리가 약하거나 불편할 때 생겨요. 아픈 곳이 있으면 먼저 쉬어요.', fix:BC_FIX.gait});
  const p=((LS.get('posture',{}).hist)||[])[0]; if(p&&p.cva<52) out.push({lv:p.cva<45?2:1, t:`머리가 앞으로 나와 있어요(목 각도 ${Math.round(p.cva)}°)`, s:'52° 아래면 거북목 쪽이에요. 턱 당기기와 등 펴기 운동을 자주 해요.', fix:BC_FIX.neck});
  return out.sort((a,b) => b.lv-a.lv); }
function bcCardHtml(){ const have=['rom','bsway','gait','posture'].filter(k => { const v=LS.get(k,null); return v&&(v.hist?v.hist.length:Object.keys(v).length); }); if(!have.length) return '';
  const F=bcFind(), miss=[['rom','가동 범위'],['bsway','균형'],['gait','걸음 리듬'],['posture','옆모습 자세']].filter(([k]) => !have.includes(k));
  return `<div class="card bc-card"><h2>좌우·자세 점검 ${tip('폰 도구함의 가동 범위, 균형(한 발), 걸음 리듬, 옆모습 자세 기록에서 좌우 차이와 자세 문제를 모아 보여 줘요. 차이가 크면(빨강) 먼저 챙겨요. 동작 이름을 누르면 시범을 볼 수 있어요. 통증이 있으면 운동보다 쉬기와 전문가 상담이 먼저예요.')}</h2>
    ${F.length?F.slice(0,5).map(x => `<div class="bc-row bc-${x.lv}"><i></i><div class="grow"><b>${esc(x.t)}</b><small>${esc(x.s)}</small>${x.fix?`<div class="bc-fix">${x.fix.filter(k => EXK[k]).map(k => `<button class="chip" data-bc="${k}">${esc(EXK[k].n)}</button>`).join('')}</div>`:''}</div></div>`).join(''):`<p class="small" style="color:var(--ok);margin:0 0 6px">${ico('check')} 잰 것 중에서는 좌우 차이와 자세 문제가 보이지 않아요.</p>`}
    ${miss.length?`<p class="small muted" style="margin:8px 0 0">아직 안 잰 것: ${miss.map(([k,n]) => `<button class="chip" data-bcgo="${k==='bsway'?'bs':k==='gait'?'gt':k==='posture'?'pos':'rom'}">${n}</button>`).join(' ')}</p>`:''}</div>`; }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-bc]'); if(b) return openMove(b.dataset.bc); const g=ev.target.closest('[data-bcgo]'); if(!g) return;
  settings.toolTab=g.dataset.bcgo; saveSettings(); go('today'); setTimeout(() => { const c=$('.tools-card'); c && c.scrollIntoView({behavior:'smooth', block:'start'}); }, 120); });
window.__bc=bcFind;
/* ---------- 최대 반복 측정(AMRAP 테스트): 정한 무게로 바른 자세가 무너지기 직전까지 반복 → 추정 1회 최대·무게표. gym.amrap [{k,d,kg,reps,e1}] ---------- */
const AM_DUE=42;
function amList(k){ return LS.get('amrap', []).filter(x => !k || x.k===k); }
function amE1(kg, r){ if(!(kg>0) || !(r>0)) return 0; const ep=kg*(1+r/30); return r<=10 ? (ep + kg*36/(37-r))/2 : ep; }
function amRound(kg){ const st=kg<20?1:2.5; return Math.max(0, Math.round(kg/st)*st); }
function amHtml(k){
  const e=EXK[k]; if(!e || e.u!=='reps') return '';
  const l=amList(k), last=l[l.length-1], days=last ? Math.round((parseYmd(today())-parseYmd(last.d))/864e5) : 0;
  const lastTxt=!last ? '아직 측정하지 않았어요. 지금 실력을 한 번 재 두면, 알맞은 운동 무게와 횟수를 바로 알려 줘요.'
    : e.w ? `지난 측정 ${fmtDay(last.d)} · ${last.kg}kg × ${last.reps}회 → 추정 1회 최대 <b>${Math.round(last.e1)}kg</b>${days>=AM_DUE?` · <span class="am-due">${days}일 지났어요. 다시 재 볼 때예요</span>`:''}`
    : `지난 측정 ${fmtDay(last.d)} · 쉬지 않고 <b>${last.reps}회</b>${days>=AM_DUE?` · <span class="am-due">${days}일 지났어요. 다시 재 볼 때예요</span>`:''}`;
  return `<div class="am-card"><div class="spread"><b>최대 반복 측정</b><button class="btn sm ${last&&days<AM_DUE?'':'primary'}" id="amGo">${ico('flame')}측정하기</button></div><p class="small" style="margin:6px 0 0">${lastTxt}</p>${e.w&&last?pgHtml(k):''}</div>`;
}
/* 오늘 계획에서 재 볼 동작: 측정한 지 6주 넘었거나 프로그램을 마친 무게 동작(프로그램 중이면 빼요) */
function amDueToday(k){ const e=EXK[k]; if(!e || !e.w || e.u!=='reps' || pgNow(k)) return false; const l=amList(k), last=l[l.length-1], p=pgRaw(k);
  if(p && pgWeek(p)>=PG_W.length) return true; if(!last) return false; return (parseYmd(today())-parseYmd(last.d))/864e5>=AM_DUE; }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-amnow]'); if(b){ ev.preventDefault(); amSheet(b.dataset.amnow); } });
/* ---------- 4주 근력 프로그램: 최대 반복 측정의 트레이닝 기준(추정 1회 최대 × 0.9)으로 주마다 무게·횟수를 바꿔요. gym.prog {k:{tm,start,e1}} ---------- */
const PG_W=[[.70,8,3,'쌓기'],[.75,6,3,'올리기'],[.82,4,3,'최고'],[.60,8,2,'쉬어 가기']];
function pgRaw(k){ return LS.get('prog',{})[k]||null; }
function pgWeek(p){ return Math.floor((parseYmd(today())-parseYmd(p.start))/864e5/7); }
function pgNow(k){ const p=pgRaw(k); if(!p) return null; const wk=pgWeek(p); if(wk<0||wk>=PG_W.length) return null; const w=PG_W[wk]; return {wk, kg:amRound(p.tm*w[0]), reps:w[1], sets:w[2], name:w[3], tm:p.tm}; }
function pgStart(k, e1){ const P=LS.get('prog',{}); P[k]={tm:Math.round(e1*.9*10)/10, start:today(), e1}; LS.set('prog', P); LS.set('progN', (LS.get('progN',0)||0)+1); }
function pgStop(k){ const P=LS.get('prog',{}); delete P[k]; LS.set('prog', P); }
function pgHtml(k){ const p=pgRaw(k), l=amList(k), last=l[l.length-1];
  if(!p) return `<div class="pg-box"><div class="spread"><span><b>4주 근력 프로그램</b><small>측정값으로 주마다 무게·횟수를 바꿔 줘요</small></span><button class="btn sm" id="pgGo" data-e1="${last.e1}">시작</button></div></div>`;
  const wk=pgWeek(p);
  if(wk>=PG_W.length) return `<div class="pg-box done"><div class="spread"><span><b>4주 프로그램을 마쳤어요</b><small>다시 측정해서 얼마나 늘었는지 확인해 보세요</small></span><button class="btn sm" id="pgEnd">닫기</button></div></div>`;
  return `<div class="pg-box"><div class="spread"><b>4주 근력 프로그램 · ${wk+1}주차</b><button class="btn sm ghost" id="pgEnd">그만두기</button></div>
    <div class="pg-wks">${PG_W.map((w,i) => `<div class="pg-w ${i===wk?'on':i<wk?'past':''}"><small>${i+1}주차</small><b>${amRound(p.tm*w[0])}kg</b><span>${w[2]}×${w[1]}회</span><small class="muted">${w[3]}</small></div>`).join('')}</div>
    <p class="small muted" style="margin:6px 0 0">트레이닝 기준 ${p.tm}kg(추정 1회 최대의 90%). 운동 화면 세트·무게 제안이 이 표를 따라가요.</p></div>`; }
function pgBind(s, k){ const g=$('#pgGo',s); g && (g.onclick = () => { pgStart(k, +g.dataset.e1); toast('4주 프로그램을 시작했어요'); openMove(k); gymBadges(); });
  const e=$('#pgEnd',s); e && (e.onclick = () => { pgStop(k); openMove(k); }); }
function amSheet(k){
  const e=EXK[k], l=amList(k), last=l[l.length-1], b=bestE1(k);
  let kg=e.w ? (last ? last.kg : b ? amRound(b*.75) : (suggestKg(e)||20)) : 0, reps=0;
  openSheet(`<h2>${esc(e.n)} 최대 반복 측정</h2>
    <p class="sub">${e.w?'준비 세트 2~3번으로 몸을 데운 뒤, 정한 무게로 바른 자세를 지킬 수 있을 때까지 반복해요.':'충분히 몸을 푼 뒤, 쉬지 않고 바른 자세로 할 수 있는 만큼 반복해요.'} 자세가 무너지기 직전 1회를 남기고 멈춰요.</p>
    <div class="note warn">${e.w?'무거운 동작은 안전바나 도와줄 사람이 있을 때 하세요. 통증이 있으면 바로 멈춰요.':'통증이 있으면 바로 멈춰요.'}</div>
    ${e.w?`<div class="am-row"><span>무게</span><button class="btn sm" data-amkg="-1" aria-label="무게 줄이기">−</button><b id="amKg">${kg}kg</b><button class="btn sm" data-amkg="1" aria-label="무게 늘리기">+</button></div><p class="small muted am-wu" id="amWu"></p>`:''}
    <div class="am-count"><button class="am-minus" id="amMinus" aria-label="한 번 빼기">−1</button><button class="am-big" id="amPlus" aria-label="한 번 더하기"><b id="amReps">0</b><small>한 번 할 때마다 눌러요</small></button></div>
    <div class="foot"><button class="btn ghost" id="amX">닫기</button><button class="btn primary" id="amSave" disabled>${ico('check')}결과 보기</button></div>`, s => {
    const draw = () => { $('#amReps',s).textContent=reps; const kk=$('#amKg',s); kk && (kk.textContent=kg+'kg'); $('#amSave',s).disabled=!(reps>0);
      const wu=$('#amWu',s); if(wu){ const L=wuPlan(k, kg); wu.textContent=L.length ? '준비 세트: '+L.map(x => `${x.bar?'빈 바':x.kg+'kg'}×${x.reps}`).join(' → ')+' → 측정' : ''; } };
    $$('[data-amkg]',s).forEach(bt => bt.onclick = () => { const st=kg<10?1:2.5; kg=Math.max(0, +(kg + (+bt.dataset.amkg)*st).toFixed(1)); draw(); });
    $('#amPlus',s).onclick = () => { reps++; navigator.vibrate && navigator.vibrate(20); draw(); };
    $('#amMinus',s).onclick = () => { reps=Math.max(0, reps-1); draw(); };
    $('#amX',s).onclick = closeSheet;
    $('#amSave',s).onclick = () => amSave(k, kg, reps); draw();
  });
}
function amSave(k, kg, reps){
  const e=EXK[k], all=LS.get('amrap', []), prev=all.filter(x => x.k===k).pop(), e1=e.w ? Math.round(amE1(kg, reps)*10)/10 : 0;
  all.push({k, d:today(), kg, reps, e1}); LS.set('amrap', all.slice(-200));
  const now=Date.now(); S.logs.push({id:uid(), date:today(), type:'test', name:`${e.n} 최대 반복`, start:now-180000, end:now, dur:3, vol:Math.round(kg*reps), kcal:Math.round(5*bw()*3/60), items:[{k, sets:[{kg:kg||'', reps, done:true}]}]}); saveLogs(); syncLink();
  const up=prev ? (e.w ? e1-prev.e1 : reps-prev.reps) : null;
  let body;
  if(e.w){
    const rows=[3,5,8,10,12].map(r => `<tr><td>${r}회</td><td><b>${amRound(e1/(1+r/30))}kg</b></td><td class="muted">${r<=5?'힘':r<=8?'힘·근육':'근육'}</td></tr>`).join('');
    body=`<div class="am-res"><b>${Math.round(e1)}kg</b><small>추정 1회 최대${up!=null?` · 지난번보다 <span class="${up>=0?'am-up':'am-dn'}">${up>=0?'+':''}${Math.round(up*10)/10}kg</span>`:''}</small></div>
      ${reps>15?'<p class="small muted">횟수가 많아서 추정이 조금 덜 정확해요. 다음엔 무게를 올려 5~10회 안에서 재 보세요.</p>':''}
      <h3>알맞은 운동 무게</h3><table class="am-tbl"><tbody>${rows}</tbody></table>
      <p class="am-next">다음 ${esc(josa(e.n,'은','는'))} <b>${amRound(e1/(1+((rx(e).target||8)+2)/30))}kg × ${rx(e).target||8}회</b>로 시작해요. 운동 화면 무게 제안에도 바로 들어가요.</p>
      <p class="small muted">한 세트를 이 횟수로 꽉 채울 수 있는 무게예요. 평소엔 1~2회 여유를 남기도록 한 칸 가볍게 시작하세요. 트레이닝 기준(90%) <b>${amRound(e1*.9)}kg</b>.</p>`;
  } else {
    const t=Math.max(3, Math.round(reps*.65));
    body=`<div class="am-res"><b>${reps}회</b><small>쉬지 않고 최대${up!=null?` · 지난번보다 <span class="${up>=0?'am-up':'am-dn'}">${up>=0?'+':''}${up}회</span>`:''}</small></div>
      <h3>다음 운동 목표</h3><p style="margin:4px 0">3세트 × <b>${t}회</b> <span class="muted small">(최대의 약 65%)</span></p>
      <p class="small muted">세트마다 2~3회 여유를 남기는 횟수예요. 쉽게 끝나면 한 회씩 늘려요.</p>`;
  }
  openSheet(`<h2>${esc(e.n)} 측정 결과</h2>${body}<p class="small muted">${AM_DUE/7}주쯤 지나 다시 재면 얼마나 늘었는지 볼 수 있어요. 기록에도 저장했어요.</p>${e.w&&e1>0?`<div class="pg-box"><div class="spread"><span><b>이 측정으로 4주 프로그램</b><small>${PG_W.map(w => `${amRound(e1*.9*w[0])}kg ${w[2]}×${w[1]}`).join(' → ')}</small></span><button class="btn sm" id="pgNew">${pgRaw(k)?'새로 시작':'시작'}</button></div></div>`:''}<div class="foot"><button class="btn ghost" id="amBack">동작 보기</button><button class="btn primary" id="amOk">확인</button></div>`, s => {
    $('#amOk',s).onclick=closeSheet; $('#amBack',s).onclick=() => openMove(k);
    const pn=$('#pgNew',s); pn && (pn.onclick = () => { pgStart(k, e1); toast('4주 프로그램을 시작했어요'); openMove(k); gymBadges(); }); });
  gymBadges();
}
/* ---------- 옆모습 자세 점검: 앞 카메라로 옆으로 선 모습을 자세 인식기로 잡아 목 각도(귀-어깨, 거북목)·어깨-골반·골반-발목 앞뒤 어긋남. 사진은 저장 안 함. gym.posture {hist[{d,cva,sh,hip,side}]} ---------- */
const POS_L={l:[7,11,23,25,27], r:[8,12,24,26,28]};
const posCvaLv=v => v>=52?['좋아요','ok']:v>=45?['조금 앞으로','mid']:['머리가 많이 앞으로','low'];
const posOffLv=(v,a,b) => Math.abs(v)<8?['곧아요','ok']:v>0?[a,'mid']:[b,'mid'];
function posMeasure(lm, W, H){ if(!lm||lm.length<29) return null; const vis=i => lm[i].visibility==null?1:lm[i].visibility;
  const sv=k => POS_L[k].reduce((a,i) => a+vis(i),0)/5, side=sv('l')>=sv('r')?'l':'r'; if(sv(side)<.5) return null;
  const P=i => ({x:lm[i].x*W, y:lm[i].y*H}), [ear,sh,hip,knee,ank]=POS_L[side].map(P), nose=P(0), fwd=Math.sign(nose.x-ear.x)||1;
  const torso=Math.hypot(sh.x-hip.x, sh.y-hip.y), leg=Math.hypot(hip.x-ank.x, hip.y-ank.y); if(torso<20||leg<20) return null;
  const width=Math.abs(lm[11].x-lm[12].x)*W/torso; const dx=(ear.x-sh.x)*fwd, cva=dx<=0?90:Math.atan2(sh.y-ear.y, dx)*180/Math.PI;
  const ang=(a,b,c) => { const v1=[a.x-b.x,a.y-b.y], v2=[c.x-b.x,c.y-b.y]; return Math.acos(Math.max(-1,Math.min(1,(v1[0]*v2[0]+v1[1]*v2[1])/(Math.hypot(...v1)*Math.hypot(...v2)||1))))*180/Math.PI; };
  return {side, cva, knee:ang(hip,knee,ank), sh:(sh.x-hip.x)*fwd/torso*100, hip:(hip.x-ank.x)*fwd/leg*100, width, pts:{ear,sh,hip,knee,ank,nose}}; }
function posCardHtml(){ const H=(LS.get('posture',{hist:[]}).hist||[]), l=H[0];
  const row=(n,v,lv,u) => `<div class="pos-row"><span>${n}</span><b class="hrr-${lv[1]}">${lv[0]}</b><small>${v}${u}</small></div>`;
  return `<div class="card pos-card"><h2>옆모습 자세 ${tip('폰을 허리 높이에 세워 두고 2~3m 떨어져 옆으로 서면, 자세 인식기가 귀·어깨·골반·발목을 찾아 목이 앞으로 나왔는지(목 각도: 귀와 어깨를 이은 선이 수평과 이루는 각, 클수록 바름), 어깨·골반이 앞뒤로 어긋났는지 재요. 사진은 저장하지 않고 숫자만 이 기기에 남겨요. 의료 진단이 아니라 참고용이에요.')}</h2>
    ${l?`<div class="pos-list">${row('목 각도', Math.round(l.cva), posCvaLv(l.cva), '°')}${row('어깨-골반', (l.sh>0?'+':'')+Math.round(l.sh), posOffLv(l.sh,'어깨가 앞으로','상체가 뒤로'), '%')}${row('골반-발목', (l.hip>0?'+':'')+Math.round(l.hip), posOffLv(l.hip,'골반이 앞으로','골반이 뒤로'), '%')}</div>
      ${H.length>1?`<p class="small muted" style="margin:6px 0 8px">목 각도 흐름 ${H.slice(0,6).reverse().map(x => Math.round(x.cva)+'°').join(' → ')}</p>`:''}`:'<p class="sub" style="margin:-4px 0 10px">폰을 세워 두고 옆으로 서면 거북목·굽은 등을 살펴봐요</p>'}
    <button class="btn primary" data-pos="go">${ico('play')}카메라로 점검</button></div>`; }
let posState=null;
function posTips(r){ const t=[]; if(r.cva<52) t.push('머리가 어깨보다 앞에 있어요. 턱을 뒤로 당기는 "턱 당기기"를 10번씩 자주 하고, 화면을 눈높이로 올려요.');
  if(r.sh>8) t.push('어깨·등이 앞으로 굽었어요. 가슴 펴기 스트레칭과 등 운동(로우·풀어파트)을 늘려요.'); else if(r.sh<-8) t.push('상체가 뒤로 젖혀졌어요. 배에 살짝 힘을 주고 갈비뼈를 내려요.');
  if(r.hip>8) t.push('골반이 발목보다 앞으로 나왔어요. 엉덩이 근육 운동(브리지·힙 힌지)과 엉덩이 앞쪽 늘리기를 해 보세요.'); else if(r.hip<-8) t.push('골반이 뒤로 빠졌어요. 무릎을 살짝 풀고 몸무게를 발 가운데로 옮겨요.');
  return t.length?t.join(' '):'옆에서 본 몸이 곧게 서 있어요!'; }
async function posRun(){ if(posState) return; const el=document.createElement('div'); el.className='ivl pos'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','옆모습 자세 점검'); document.body.appendChild(el); document.documentElement.classList.add('nr-hide');
  const st=posState={el, stream:null, lmk:null, raf:0, buf:[], okT:0, res:null, on:true, lastSay:0};
  const close=() => { st.on=false; cancelAnimationFrame(st.raf); try{ st.stream && st.stream.getTracks().forEach(t => t.stop()); }catch(er){} el.remove(); posState=null; document.documentElement.classList.remove('nr-hide'); try{ speechSynthesis.cancel(); }catch(er){} };
  el.innerHTML=`<header class="ivl-top"><button class="icon-btn" data-po="x" aria-label="닫기">✕</button><b>옆모습 자세</b><span class="ivl-tot" id="posT"></span></header>
    <div class="pos-stage"><video id="posV" playsinline muted></video><canvas id="posC"></canvas></div><p class="pos-msg" id="posMsg">카메라를 켜는 중…</p><div class="pos-res" id="posR"></div>
    <div class="ivl-foot" id="posF"></div>`;
  el.addEventListener('click', ev => { const b=ev.target.closest('[data-po]'); if(!b) return; const a=b.dataset.po; if(a==='x') return close();
    if(a==='save'&&st.res){ const r=st.res, g=LS.get('posture',{hist:[]}); g.hist=[{d:today(), cva:+r.cva.toFixed(1), sh:+r.sh.toFixed(1), hip:+r.hip.toFixed(1), side:r.side}, ...(g.hist||[])].slice(0,30); LS.set('posture', g); try{ gymBadges(); }catch(er){} close(); render(); toast(`목 각도 ${Math.round(r.cva)}° 기록했어요`); }
    if(a==='again'){ st.res=null; st.buf=[]; st.okT=0; $('#posR',el).innerHTML=''; $('#posF',el).innerHTML=''; $('#posV',el).style.visibility='visible'; loop(); } });
  const msg=t => { const m=$('#posMsg',el); m && (m.innerHTML=t); };
  let mp; try{ mp=await import('../shared/pose/mp.js'); st.stream=await mp.openCamera('user'); }catch(er){ msg(mp?mp.camErrorText(er):'카메라를 켜지 못했어요'); return; }
  if(!st.on){ st.stream.getTracks().forEach(t => t.stop()); return; }
  const v=$('#posV',el), c=$('#posC',el), g=c.getContext('2d'); v.srcObject=st.stream; try{ await v.play(); }catch(er){}
  msg('자세 인식기를 불러오는 중…'); try{ st.lmk=await mp.landmarker(); }catch(er){ msg(mp.camErrorText(er)); return; }
  try{ ivSay('폰에서 두세 걸음 떨어져 옆으로 서세요'); }catch(er){}
  const say=t => { const n=Date.now(); if(n-st.lastSay>4000){ st.lastSay=n; try{ ivSay(t); }catch(er){} } };
  const draw=(r, W, H) => { c.width=W; c.height=H; g.clearRect(0,0,W,H); if(!r) return; const p=r.pts, L=[[p.ear,p.sh],[p.sh,p.hip],[p.hip,p.knee],[p.knee,p.ank]];
    g.lineWidth=Math.max(3,W/160); g.strokeStyle='rgba(120,190,255,.95)'; L.forEach(([a,b]) => { g.beginPath(); g.moveTo(a.x,a.y); g.lineTo(b.x,b.y); g.stroke(); });
    g.setLineDash([8,6]); g.strokeStyle='rgba(255,255,255,.7)'; g.beginPath(); g.moveTo(p.ank.x, p.ank.y); g.lineTo(p.ank.x, p.ear.y-20); g.stroke(); g.beginPath(); g.moveTo(p.sh.x-60, p.sh.y); g.lineTo(p.sh.x+60, p.sh.y); g.stroke(); g.setLineDash([]);
    [p.ear,p.sh,p.hip,p.knee,p.ank].forEach(q => { g.fillStyle='#fff'; g.beginPath(); g.arc(q.x,q.y,Math.max(5,W/110),0,7); g.fill(); }); };
  const finish=() => { const B=st.buf.slice(-12), av=k => B.reduce((a,x) => a+x[k],0)/B.length, last=B[B.length-1];
    const r={...last, cva:av('cva'), sh:av('sh'), hip:av('hip')}; st.res=r; cancelAnimationFrame(st.raf);
    const W=v.videoWidth, H=v.videoHeight; draw(r,W,H); g.globalCompositeOperation='destination-over'; g.drawImage(v,0,0,W,H); g.globalCompositeOperation='source-over'; v.style.visibility='hidden';
    try{ ivSay('찍었어요'); }catch(er){} beep(); msg('찍었어요. 결과를 확인해요');
    const lv=posCvaLv(r.cva), a=posOffLv(r.sh,'어깨가 앞으로','상체가 뒤로'), b=posOffLv(r.hip,'골반이 앞으로','골반이 뒤로');
    $('#posR',el).innerHTML=`<div class="stats pos-stats"><div class="stat"><small>목 각도</small><b>${Math.round(r.cva)}<em>°</em></b><small class="hrr-${lv[1]}">${lv[0]}</small></div><div class="stat"><small>어깨-골반</small><b>${r.sh>0?'+':''}${Math.round(r.sh)}<em>%</em></b><small class="hrr-${a[1]}">${a[0]}</small></div><div class="stat"><small>골반-발목</small><b>${r.hip>0?'+':''}${Math.round(r.hip)}<em>%</em></b><small class="hrr-${b[1]}">${b[0]}</small></div></div><p class="small gt-tip">${esc(posTips(r))}</p>`;
    $('#posF',el).innerHTML=`<button class="btn" data-po="again">다시 찍기</button><button class="btn primary" data-po="save">${ico('check')}숫자 저장</button>`; };
  const loop=() => { if(!st.on||st.res) return; st.raf=requestAnimationFrame(loop); if(v.readyState<2) return; const W=v.videoWidth, H=v.videoHeight; let lm=null;
    try{ const out=st.lmk.detectForVideo(v, performance.now()); lm=out&&out.landmarks&&out.landmarks[0]; }catch(er){}
    const r=lm?posMeasure(lm, W, H):null; draw(r, W, H); const now=performance.now(), T=$('#posT',el);
    if(!r){ st.okT=0; st.buf=[]; msg('몸 전체(머리~발)가 화면에 들어오게 서요'); say('머리부터 발까지 보이게 서세요'); T && (T.textContent=''); return; }
    if(r.width>.45){ st.okT=0; st.buf=[]; msg('<b>옆으로</b> 돌아서요 (어깨가 화면과 직각이 되게)'); say('옆으로 돌아서세요'); return; }
    if(Math.abs(r.sh)>45||r.knee<150){ st.okT=0; st.buf=[]; msg('허리와 무릎을 펴고 <b>똑바로 편하게</b> 서요'); say('똑바로 편하게 서세요'); return; }
    const prev=st.buf[st.buf.length-1]; st.buf.push(r); if(st.buf.length>30) st.buf.shift();
    if(prev && Math.hypot(r.pts.sh.x-prev.pts.sh.x, r.pts.sh.y-prev.pts.sh.y)>W*.02){ st.okT=now; }
    if(!st.okT) st.okT=now; const left=2-(now-st.okT)/1000; msg(`좋아요, 평소처럼 편하게 서 있어요… <b>${Math.max(0,Math.ceil(left))}</b>`); T && (T.textContent=`${Math.max(0,Math.ceil(left))}초`);
    if(left<=0 && st.buf.length>=8) finish(); };
  loop(); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-pos]'); if(b) posRun(); });
window.__pos={st:() => posState, measure:posMeasure};
/* ---------- 몸 변화 사진: IndexedDB(gym-photos)에만 저장, 긴 변 1000px JPEG로 줄여요. 처음↔최근 밀어서 비교 ---------- */
const PH={db:null};
function phDb(){ if(PH.db) return Promise.resolve(PH.db); return new Promise((ok, no) => { const r=indexedDB.open('gym-photos', 1); r.onupgradeneeded=() => r.result.createObjectStore('p', {keyPath:'id'}); r.onsuccess=() => { PH.db=r.result; ok(PH.db); }; r.onerror=() => no(r.error); }); }
async function phAll(){ const db=await phDb(); return new Promise((ok, no) => { const q=db.transaction('p').objectStore('p').getAll(); q.onsuccess=() => ok(q.result.sort((a,b) => a.id<b.id?-1:1)); q.onerror=() => no(q.error); }); }
async function phPut(o){ const db=await phDb(); return new Promise((ok, no) => { const t=db.transaction('p', 'readwrite'); t.objectStore('p').put(o); t.oncomplete=ok; t.onerror=() => no(t.error); }); }
async function phDel(id){ const db=await phDb(); return new Promise((ok, no) => { const t=db.transaction('p', 'readwrite'); t.objectStore('p').delete(id); t.oncomplete=ok; t.onerror=() => no(t.error); }); }
async function phShrink(file){ const url=URL.createObjectURL(file); try{ const im=await new Promise((ok, no) => { const i=new Image(); i.onload=() => ok(i); i.onerror=no; i.src=url; });
    const k=Math.min(1, 1000/Math.max(im.naturalWidth, im.naturalHeight)), c=document.createElement('canvas'); c.width=Math.round(im.naturalWidth*k); c.height=Math.round(im.naturalHeight*k);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return await new Promise(r => c.toBlob(r, 'image/jpeg', .85)); } finally { URL.revokeObjectURL(url); } }
const phKg = d => { const w=S.weights.filter(x => x.date<=d).slice(-1)[0]; return w?w.kg:null; };
const phUrls=[]; function phUrl(b){ const u=URL.createObjectURL(b); phUrls.push(u); return u; }
async function phLoad(v){ const body=$('#phBody', v), inp=$('#phIn', v); if(!body) return;
  inp && (inp.onchange = async () => { const f=inp.files&&inp.files[0]; if(!f) return; try{ const b=await phShrink(f); const d=today(); await phPut({id:d+'-'+Date.now(), date:d, blob:b, kg:phKg(d)}); toast('사진을 넣었어요'); phLoad(v); }catch(e){ toast('사진을 넣지 못했어요'); } inp.value=''; });
  let L=[]; try{ L=await phAll(); }catch(e){ body.innerHTML='<p class="small muted">이 브라우저에서는 사진을 저장할 수 없어요.</p>'; return; }
  while(phUrls.length) URL.revokeObjectURL(phUrls.pop());
  if(!L.length){ body.innerHTML='<div class="empty"><b>첫 사진을 넣어 보세요</b>두 장부터 처음과 지금을 밀어서 비교할 수 있어요.</div>'; return; }
  const a=L[0], z=L[L.length-1], days=Math.round((parseYmd(z.date)-parseYmd(a.date))/864e5);
  body.innerHTML=`<div class="ph-grid">${L.slice(-6).reverse().map(x => `<button class="ph-th" data-ph="${x.id}"><img src="${phUrl(x.blob)}" alt=""><small>${fmtDay(x.date).replace(/ \(.\)$/, '')}${x.kg?` · ${x.kg}kg`:''}</small></button>`).join('')}</div>
    ${L.length>1?`<div class="row" style="gap:6px;margin-top:10px;flex-wrap:wrap"><button class="btn sm" id="phCmp">처음과 지금 비교 · ${days}일 사이</button>${L.length>=3?`<button class="btn sm" id="phLap">🎞️ 타임랩스 ${L.length}장</button>`:''}</div>`:''}<p class="small muted" style="margin:8px 0 0">${L.length}장 · 이 기기에만 저장돼요</p>`;
  $$('[data-ph]', body).forEach(b => b.onclick = () => phView(L, L.findIndex(x => x.id===b.dataset.ph), v));
  $('#phCmp', body) && ($('#phCmp', body).onclick = () => phCompare(a, z));
  $('#phLap', body) && ($('#phLap', body).onclick = () => phLapse(L));
}
/* ---------- 몸 사진 타임랩스: 모은 사진을 날짜순으로 이어 보기(날짜·며칠째·몸무게 글자), 속도·멈춤, 캔버스를 webm 영상으로 저장(기기 안에서만). gym.phLapse {spd,n} ---------- */
const LAP_SPD=[[1.2,'느리게'],[.7,'보통'],[.35,'빠르게']];
async function phLapse(L0){ const L=L0.length>80?L0.filter((_,i) => i%Math.ceil(L0.length/80)===0||i===L0.length-1):L0.slice(), cfg=LS.get('phLapse',{}); let spd=LAP_SPD.some(x => x[0]===cfg.spd)?cfg.spd:.7;
  openSheet(`<h2>🎞️ 몸 변화 타임랩스</h2><p class="sub">${L.length}장 · ${fmtDay(L[0].date)} → ${fmtDay(L[L.length-1].date)}</p><canvas id="lapCv" class="lap-cv" width="360" height="480"></canvas>
    <div class="row lap-ctl"><button class="btn sm" id="lapP">⏸</button><div class="seg">${LAP_SPD.map(([v,n]) => `<button data-lapspd="${v}" class="${v===spd?'on':''}">${n}</button>`).join('')}</div></div>
    <div class="foot">${window.MediaRecorder&&HTMLCanvasElement.prototype.captureStream?'<button class="btn" id="lapRec">🎬 영상으로 저장</button>':''}<button class="btn primary" id="lapOk">닫기</button></div>`, async sh => {
    const cv=$('#lapCv', sh), cx=cv.getContext('2d'); let ims=[];
    try{ ims=await Promise.all(L.map(x => createImageBitmap(x.blob))); }catch(e){ toast('사진을 열지 못했어요'); return; }
    const W=ims[0].width, H=ims[0].height, sc=Math.min(1, 720/Math.max(W,H)); cv.width=Math.round(W*sc); cv.height=Math.round(H*sc);
    const d0=parseYmd(L[0].date), st={i:0, t:performance.now(), play:true, raf:0, rec:null};
    const cover=(im, a) => { const r=Math.max(cv.width/im.width, cv.height/im.height), w=im.width*r, h=im.height*r; cx.globalAlpha=a; cx.drawImage(im, (cv.width-w)/2, (cv.height-h)/2, w, h); cx.globalAlpha=1; };
    const label=i => { const x=L[i], dn=Math.round((parseYmd(x.date)-d0)/864e5), fs=Math.max(14, Math.round(cv.width/22)); cx.fillStyle='rgba(0,0,0,.55)'; cx.fillRect(0, cv.height-fs*2.6, cv.width, fs*2.6);
      cx.fillStyle='#fff'; cx.font=`700 ${fs}px Pretendard, sans-serif`; cx.fillText(`${x.date.replace(/-/g,'.')}${x.kg?` · ${x.kg}kg`:''}`, fs*.7, cv.height-fs*1.35); cx.font=`${Math.round(fs*.8)}px Pretendard, sans-serif`; cx.fillText(dn?`${dn}일째`:'처음', fs*.7, cv.height-fs*.45);
      const p=(i+1)/L.length; cx.fillStyle='#0A84FF'; cx.fillRect(0, cv.height-4, cv.width*p, 4); };
    const draw=now => { if(!document.body.contains(cv)){ cancelAnimationFrame(st.raf); return; } st.raf=requestAnimationFrame(draw); if(!st.play) return;
      const dur=spd*1000, fade=Math.min(250, dur*.35), el=now-st.t; if(el>=dur){ st.t=now; if(st.i>=L.length-1){ if(st.rec){ st.rec.stop(); st.rec=null; } st.i=0; } else st.i++; }
      const e2=now-st.t, a=st.i>0&&e2<fade?e2/fade:1; cx.fillStyle='#000'; cx.fillRect(0,0,cv.width,cv.height); if(a<1) cover(ims[st.i-1], 1); cover(ims[st.i], a); label(st.i); };
    st.raf=requestAnimationFrame(draw); phLapse.st=st;
    $('#lapP', sh).onclick=e => { st.play=!st.play; e.target.textContent=st.play?'⏸':'▶'; st.t=performance.now(); };
    $$('[data-lapspd]', sh).forEach(b => b.onclick=() => { spd=+b.dataset.lapspd; $$('[data-lapspd]', sh).forEach(x => x.classList.toggle('on', x===b)); const c=LS.get('phLapse',{}); c.spd=spd; LS.set('phLapse',c); });
    $('#lapOk', sh).onclick=() => { if(st.rec){ try{ st.rec.onstop=null; st.rec.stop(); }catch(e){} st.rec=null; } cancelAnimationFrame(st.raf); closeSheet(); };
    const rb=$('#lapRec', sh); if(rb) rb.onclick=() => { if(st.rec) return; const types=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm','video/mp4'], mt=types.find(t => MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t));
      let rec; try{ rec=new MediaRecorder(cv.captureStream(30), mt?{mimeType:mt, videoBitsPerSecond:2500000}:undefined); }catch(e){ return toast('이 브라우저에서는 영상으로 저장할 수 없어요'); }
      const ch=[]; rec.ondataavailable=e => e.data.size&&ch.push(e.data); rec.onstop=() => { rb.disabled=false; rb.textContent='🎬 영상으로 저장'; const ty=rec.mimeType||'video/webm', b=new Blob(ch, {type:ty}), a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=`nook-body-timelapse-${today()}.${/mp4/.test(ty)?'mp4':'webm'}`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); const c=LS.get('phLapse',{}); c.n=(+c.n||0)+1; LS.set('phLapse',c); toast('타임랩스 영상을 받았어요'); };
      st.i=0; st.t=performance.now(); st.play=true; $('#lapP', sh).textContent='⏸'; rec.start(500); st.rec=rec; rb.disabled=true; rb.textContent='녹화 중… 한 바퀴 돌면 저장'; }; }); }
window.__lap={run:phLapse};
function phView(L, i, v){ const x=L[i]; openSheet(`<h2>${fmtDay(x.date)}</h2>${x.kg?`<p class="sub">몸무게 ${x.kg}kg</p>`:''}<img class="ph-big" src="${phUrl(x.blob)}" alt="">
  <div class="foot"><button class="btn" id="phDel">지우기</button>${L.length>1&&i>0?'<button class="btn" id="phVs">처음과 비교</button>':''}<button class="btn primary" id="phOk">닫기</button></div>`, sh => {
  $('#phOk', sh).onclick=closeSheet; $('#phVs', sh) && ($('#phVs', sh).onclick=() => phCompare(L[0], x));
  $('#phDel', sh).onclick=async () => { if($('#phDel', sh).dataset.sure!=='1'){ $('#phDel', sh).dataset.sure='1'; $('#phDel', sh).textContent='한 번 더 누르면 지워요'; return; } await phDel(x.id); closeSheet(); toast('사진을 지웠어요'); phLoad(v); }; }); }
function phCompare(a, z){ const dk=a.kg&&z.kg?Math.round((z.kg-a.kg)*10)/10:null;
  openSheet(`<h2>처음과 지금</h2><p class="sub">${fmtDay(a.date)} → ${fmtDay(z.date)}${dk!=null?` · 몸무게 ${dk>0?'+':''}${dk}kg`:''}</p>
    <div class="ph-cmp" id="phBox"><img src="${phUrl(a.blob)}" alt="처음"><div class="ph-top" id="phTop"><img src="${phUrl(z.blob)}" alt="지금"></div><i class="ph-bar" id="phBar"></i><span class="ph-l">처음</span><span class="ph-r">지금</span></div>
    <input type="range" id="phR" min="0" max="100" value="50" aria-label="비교 위치" style="width:100%;margin-top:10px">
    <div class="foot"><button class="btn primary" id="phOk">닫기</button></div>`, sh => {
    const set=p => { $('#phTop', sh).style.clipPath=`inset(0 0 0 ${p}%)`; $('#phBar', sh).style.left=p+'%'; };
    $('#phR', sh).oninput=e => set(+e.target.value); set(50); $('#phOk', sh).onclick=closeSheet;
    const box=$('#phBox', sh); box.onpointerdown=e => { const mv=ev => { const r=box.getBoundingClientRect(), p=Math.max(0, Math.min(100, (ev.clientX-r.left)/r.width*100)); $('#phR', sh).value=p; set(p); }; mv(e); box.setPointerCapture(e.pointerId); box.onpointermove=mv; box.onpointerup=() => { box.onpointermove=null; }; }; }); }
/* ---------- 몸무게 추세선: 날짜 축 그래프 + 지수 이동 평균(하루 20%)으로 매일의 출렁임(물·음식) 걸러 보기. 기간 gym.wRange 30/90/365 ---------- */
function wtTrend(){ const W=S.weights||[]; if(!W.length) return []; const by={}; W.forEach(w => by[w.date]=+w.kg); const out=[]; let t=+W[0].kg, d=W[0].date; const end=today();
  for(let i=0;i<800 && d<=end;i++){ if(by[d]!=null) t=t+.2*(by[d]-t); out.push({d, t:Math.round(t*100)/100, w:by[d]}); d=addDays(d,1); } return out; }
function wtAvg(from, to){ const L=(S.weights||[]).filter(w => w.date>=from && w.date<=to).map(w => +w.kg); return L.length?L.reduce((a,b) => a+b,0)/L.length:null; }
function wtChartHtml(){ const W0=S.weights||[]; if(W0.length<2) return '<p class="small muted" style="margin:6px 0 0">두 번 이상 적으면 변화 그래프와 추세선이 보여요.</p>';
  const R=+LS.get('wRange',90)||90, t=today(), from=addDays(t,-R+1), TR=wtTrend(), T=TR.filter(x => x.d>=from), P=T.filter(x => x.w!=null);
  const chips=`<div class="wt-rg">${[[30,'30일'],[90,'90일'],[365,'1년']].map(([v,n]) => `<button class="chip ${v===R?'on':''}" data-wtr="${v}">${n}</button>`).join('')}</div>`;
  if(P.length<1) return chips+'<p class="small muted" style="margin:6px 0 0">이 기간에 적은 몸무게가 없어요. 기간을 늘려 봐요.</p>';
  const g=settings.wGoal, vals=[...P.map(x => x.w), ...T.map(x => x.t)], gk=g?+g.kg:null; let mn=Math.min(...vals), mx=Math.max(...vals); if(gk!=null && gk>=mn-3 && gk<=mx+3){ mn=Math.min(mn,gk); mx=Math.max(mx,gk); } mn-=.4; mx+=.4;
  const Wd=320, H=130, L=30, x=d => L+(parseYmd(d)-parseYmd(from))/864e5/Math.max(1,R-1)*(Wd-L-8), y=k => 8+(mx-k)/(mx-mn)*(H-26);
  const line=T.map(p => `${x(p.d).toFixed(1)},${y(p.t).toFixed(1)}`).join(' '), ticks=[mx-.4, (mx+mn)/2, mn+.4].map(v => `<text x="${L-4}" y="${(y(v)+3).toFixed(1)}" text-anchor="end" font-size="9" fill="currentColor" opacity=".55">${v.toFixed(1)}</text><line x1="${L}" x2="${Wd-4}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="currentColor" opacity=".08"/>`).join('');
  const mon=[]; for(let i=0;i<R;i+=R<=30?7:R<=90?30:91){ const d=addDays(from,i); mon.push(`<text x="${x(d).toFixed(1)}" y="${H-3}" font-size="9" fill="currentColor" opacity=".55">${+d.slice(5,7)}/${+d.slice(8)}</text>`); }
  const goal=gk!=null && gk>=mn && gk<=mx?`<line x1="${L}" x2="${Wd-4}" y1="${y(gk).toFixed(1)}" y2="${y(gk).toFixed(1)}" stroke="#34C759" stroke-dasharray="4 3" opacity=".8"/><text x="${Wd-6}" y="${(y(gk)-3).toFixed(1)}" text-anchor="end" font-size="9" fill="#34C759">목표 ${gk}</text>`:'';
  const last=TR[TR.length-1], a7=wtAvg(addDays(t,-6),t), p7=wtAvg(addDays(t,-13),addDays(t,-7)), lastW=W0[W0.length-1], wr=wTrend(), nowT=wr?wr.now:last.t, gap=Math.round((lastW.kg-nowT)*10)/10;
  const t7=TR.find(x => x.d===addDays(t,-7)), d7=t7?Math.round((last.t-t7.t)*10)/10:null;
  return chips+`<svg viewBox="0 0 ${Wd} ${H}" class="wchart wt-svg" role="img" aria-label="몸무게 추세">${ticks}${mon.join('')}${goal}
    ${P.map(p => `<circle cx="${x(p.d).toFixed(1)}" cy="${y(p.w).toFixed(1)}" r="2.6" fill="var(--chart-1)" opacity=".45"><title>${p.d} ${p.w}kg</title></circle>`).join('')}
    <polyline points="${line}" fill="none" stroke="var(--chart-1)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(last.d).toFixed(1)}" cy="${y(last.t).toFixed(1)}" r="4" fill="var(--chart-1)"/></svg>
    <div class="wt-st"><div><b>${nowT.toFixed(1)}</b><small>추세 kg</small></div><div><b>${wr?(wr.perWeek>0?'+':'')+wr.perWeek.toFixed(2):d7==null?'-':(d7>0?'+':'')+d7.toFixed(1)}</b><small>주당 변화</small></div><div><b>${a7!=null?a7.toFixed(1):'-'}</b><small>7일 평균${a7!=null&&p7!=null?` (${a7-p7>0?'+':''}${(a7-p7).toFixed(1)})`:''}</small></div></div>
    <p class="small muted" style="margin:6px 0 0">점은 그날 잰 값, 선은 출렁임을 걸러 낸 추세예요.${Math.abs(gap)>=.6?` 마지막 잰 값이 추세보다 ${gap>0?gap+'kg 높아요(물·짠 음식일 때가 많아요)':(-gap)+'kg 낮아요'}.`:''}</p>`; }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-wtr]'); if(!b) return; LS.set('wRange', +b.dataset.wtr); const box=$('#wtBox'); if(box) box.innerHTML=wtChartHtml(); });
window.__wt={trend:wtTrend, html:wtChartHtml};
function weightChart(ws){ const W=320, H=110, xs=ws.map((_,i) => 10+i*(W-20)/Math.max(1,ws.length-1)), ks=ws.map(w => w.kg), mn=Math.min(...ks)-.5, mx=Math.max(...ks)+.5, y=k => H-14-(k-mn)/(mx-mn)*(H-28);
  const pts=xs.map((x,i) => `${x.toFixed(1)},${y(ks[i]).toFixed(1)}`).join(' '), last=ws[ws.length-1], diff=last.kg-ws[0].kg;
  return `<svg viewBox="0 0 ${W} ${H}" class="wchart" role="img" aria-label="몸무게 변화"><polyline points="${pts}" fill="none" stroke="var(--chart-1)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${xs.map((x,i) => `<circle cx="${x.toFixed(1)}" cy="${y(ks[i]).toFixed(1)}" r="${i===xs.length-1?4:2.5}" fill="var(--chart-1)"><title>${ws[i].date} ${ws[i].kg}kg</title></circle>`).join('')}</svg>
    <p class="small muted" style="margin:4px 0 0">${last.kg}kg · ${ws.length}번 적은 동안 ${diff>0?'+':''}${diff.toFixed(1)}kg</p>`; }
function addFoodSheet(slot){
  const FQ=foodFreq(slot), Y=mealsOf(addDays(S.foodDay,-1)).filter(m => m.slot===slot && foodOf(m)), sn=SLOTS.find(s => s[0]===slot)[1];
  let cat=FQ.length?'자주':'전체'; const cats=[...(FQ.length?['자주']:[]), '전체',...new Set(D.FOODS.map(f => f.cat))];
  openSheet(`<h2>${sn}에 추가</h2>${Y.length?`<button class="ffq-y" id="ffqY"><span>↺ 어제 ${esc(sn)} 그대로</span><small>${Y.map(m => esc(foodOf(m).n)).slice(0,3).join(', ')}${Y.length>3?` 외 ${Y.length-3}가지`:''} · ${num(Math.round(Y.reduce((a,m) => a+(foodOf(m).kcal||0)*(m.q||1),0)))}kcal</small></button>`:''}<input type="search" id="fq" placeholder="음식 찾기"><div class="chips" id="fc" style="margin-top:8px"></div>
    <div class="fgrid" style="margin-top:8px"><label class="f"><span class="lt">양</span><select id="fqty">${[.5,1,1.5,2,3].map(q => `<option value="${q}" ${q===1?'selected':''}>${q}인분</option>`).join('')}</select></label></div>
    <div class="moves" id="fl" style="max-height:40vh;overflow:auto"></div>
    <details style="margin-top:10px"><summary class="small">목록에 없는 음식 직접 적기</summary><div class="fgrid" style="margin-top:8px"><label class="f full"><span class="lt">이름</span><input type="text" id="cn" maxlength="30"></label><label class="f"><span class="lt">열량 kcal</span><input type="number" id="ck"></label><label class="f"><span class="lt">단백질 g</span><input type="number" id="cp"></label><label class="f"><span class="lt">탄수 g</span><input type="number" id="cc"></label><label class="f"><span class="lt">지방 g</span><input type="number" id="cf"></label></div><button class="btn sm primary" id="cadd" style="margin-top:8px">넣기</button></details>
    <div class="foot"><button class="btn ghost" id="fx">닫기</button></div>`, s => {
    const add = m => { (S.meals[S.foodDay]=S.meals[S.foodDay]||[]).push(Object.assign({slot, q:+$('#fqty',s).value}, m)); saveMeals(); closeSheet(); renderFood(); };
    const draw = () => { const q=$('#fq',s).value.trim();
      $('#fc',s).innerHTML=cats.map(c => `<button class="chip ${c===cat?'on':''}" data-c="${c}">${c}</button>`).join('');
      $('#fl',s).innerHTML=cat==='자주'&&!q ? FQ.map((x,i) => { const f=x.f; return `<button class="mv" data-ffq="${i}"><span class="grow"><b>${esc(f.n)}</b><small>${f.kcal}kcal · 단백질 ${f.p||0}g${x.slot?' · 이 끼니에 자주':''}</small></span><em class="ffq-n">${x.n}번</em></button>`; }).join('')
        : D.FOODS.filter(f => (cat==='전체'||cat==='자주'||f.cat===cat) && (!q||f.n.includes(q))).map(f => `<button class="mv" data-f="${f.k}"><span class="grow"><b>${esc(f.n)}</b><small>${f.kcal}kcal · 단백질 ${f.p}g · 탄수 ${f.c}g · 지방 ${f.f}g</small></span></button>`).join('')
          + (q ? FQ.filter(x => x.m.custom && x.f.n.includes(q)).map(x => `<button class="mv" data-ffq="${FQ.indexOf(x)}"><span class="grow"><b>${esc(x.f.n)}</b><small>${x.f.kcal}kcal · 직접 적은 음식</small></span></button>`).join('') : '');
      $$('[data-c]',s).forEach(b => b.onclick = () => { cat=b.dataset.c; draw(); }); $$('[data-f]',s).forEach(b => b.onclick = () => add({k:b.dataset.f}));
      $$('[data-ffq]',s).forEach(b => b.onclick = () => { const x=FQ[+b.dataset.ffq]; if(!x) return; add(x.m.custom?{custom:Object.assign({},x.m.custom)}:{k:x.m.k}); }); };
    $('#ffqY',s) && ($('#ffqY',s).onclick = () => { const L=(S.meals[S.foodDay]=S.meals[S.foodDay]||[]); Y.forEach(m => L.push(Object.assign({slot, q:m.q||1}, m.custom?{custom:Object.assign({},m.custom)}:{k:m.k}))); saveMeals(); closeSheet(); renderFood(); toast(`어제 ${sn} ${Y.length}가지를 넣었어요`); });
    $('#fq',s).oninput=draw; $('#fx',s).onclick=closeSheet; draw();
    $('#cadd',s).onclick = () => { const n=$('#cn',s).value.trim(), k=+$('#ck',s).value; if(!n||!(k>=0)) return toast('이름과 열량을 적어 주세요'); add({custom:{n, kcal:k, p:+$('#cp',s).value||0, c:+$('#cc',s).value||0, f:+$('#cf',s).value||0}}); };
  });
}
function openBody(){ const s=settings;
  openSheet(`<h2>내 몸 정보</h2><p class="sub">식단 목표와 소모 열량 계산에만 쓰고, 이 기기에만 저장해요.</p>
    <div class="fgrid"><label class="f"><span class="lt">성별</span><select id="bs"><option value="m" ${s.sex==='m'?'selected':''}>남</option><option value="f" ${s.sex==='f'?'selected':''}>여</option></select></label>
    <label class="f"><span class="lt">나이</span><input type="number" id="ba" value="${s.age}"></label><label class="f"><span class="lt">키 cm</span><input type="number" id="bh" value="${s.height}"></label><label class="f"><span class="lt">몸무게 kg</span><input type="number" id="bw" step="0.1" value="${s.weight}"></label>
    <label class="f full"><span class="lt">평소 활동량</span><select id="bact">${D.ACTS.map(a => `<option value="${a.k}" ${+s.act===a.k?'selected':''}>${a.n}</option>`).join('')}</select></label></div>
    <div class="foot"><button class="btn ghost" id="bx">닫기</button><button class="btn primary" id="bok">저장</button></div>`, sh => {
    $('#bx',sh).onclick=closeSheet; $('#bok',sh).onclick = () => { Object.assign(settings, {sex:$('#bs',sh).value, age:+$('#ba',sh).value||30, height:+$('#bh',sh).value||170, weight:+$('#bw',sh).value||65, act:+$('#bact',sh).value, bodySet:true}); saveSettings(); closeSheet(); render(); toast('저장했어요'); }; }); }

/* ---------- 기록 ---------- */
/* ---------- 배지: shared/nook-badges.js, 받은 날은 gym.badges ---------- */
const gDays=() => new Set(S.logs.map(l => l.date)).size, gGood=() => S.cam.reduce((a,c) => a+(c.good||0), 0), gVol=() => S.logs.reduce((a,l) => a+(l.vol||0), 0);
const gHour=f => S.logs.some(l => l.start && f(new Date(l.start).getHours()));
const GYM_BADGES=[
  {id:'breath10', g:'숨', n:'숨 고르기', d:'호흡 코치 10번', ok:() => Object.values(LS.get('breath',{n:{}}).n||{}).reduce((a,b) => a+b,0)>=10, p:() => [Object.values(LS.get('breath',{n:{}}).n||{}).reduce((a,b) => a+b,0), 10]},
  {id:'gps5', g:'길', n:'바깥 러너', d:'GPS로 5번 달리기·걷기', ok:() => (LS.get('gpsRuns',{n:0}).n||0)>=5, p:() => [LS.get('gpsRuns',{n:0}).n||0, 5]},
  {id:'supp14', g:'약', n:'꼬박꼬박', d:'영양제 모두 14일 연속 챙기기', ok:() => suppFullDays()>=14, p:() => [suppFullDays(), 14]},
  {id:'tempo10', g:'박', n:'느리게 강하게', d:'템포로 10세트', ok:() => (LS.get('tempo',{n:0}).n||0)>=10, p:() => [LS.get('tempo',{n:0}).n||0, 10]},
  {id:'sensor100', g:'폰', n:'주머니 코치', d:'폰으로 100회 세기', ok:() => (LS.get('sensor',{reps:0}).reps||0)>=100, p:() => [Math.min(100, LS.get('sensor',{reps:0}).reps||0), 100]},
  {id:'rope1000', g:'줄', n:'줄넘기 천 번', d:'줄넘기 소리로 누적 1,000회', ok:() => (LS.get('rope',{total:0}).total||0)>=1000, p:() => [Math.min(1000, LS.get('rope',{total:0}).total||0), 1000]},
  {id:'bal20', g:'균', n:'흔들리지 않는 몸', d:'균형 흔들림 재기 20번', ok:() => (LS.get('bsway',{n:0}).n||0)>=20, p:() => [Math.min(20, LS.get('bsway',{n:0}).n||0), 20]},
  {id:'agil5', g:'민', n:'날쌘 발', d:'풋워크 신호 훈련 5번', ok:() => (LS.get('agil',{n:0}).n||0)>=5, p:() => [Math.min(5, LS.get('agil',{n:0}).n||0), 5]},
  {id:'jump40', g:'뛰', n:'용수철 다리', d:'제자리 점프 40cm 넘기기', ok:() => (LS.get('jump',{best:0}).best||0)>=40, p:() => [Math.min(40, Math.round(LS.get('jump',{best:0}).best||0)), 40]},
  {id:'ppg5', g:'맥', n:'손끝 심박', d:'카메라로 심박 5번 재기', ok:() => (LS.get('ppg',{n:0}).n||0)>=5, p:() => [Math.min(5, LS.get('ppg',{n:0}).n||0), 5]},
  {id:'gait5', g:'걸', n:'리듬 있는 걸음', d:'걸음 리듬을 5번 재기', ok:() => (LS.get('gait',{n:0}).n||0)>=5, p:() => [Math.min(5, LS.get('gait',{n:0}).n||0), 5]},
  {id:'rom5', g:'각', n:'몸 구석구석', d:'가동 범위 다섯 가지를 양쪽 모두 재기', ok:() => { const r=LS.get('rom',{}); return ['shf','sha','slr','knf','ank'].every(k => r[k]&&r[k].L!=null&&r[k].R!=null); }, p:() => { const r=LS.get('rom',{}); return [['shf','sha','slr','knf','ank'].filter(k => r[k]&&r[k].L!=null&&r[k].R!=null).length, 5]; }},
  {id:'fit7', g:'체', n:'온몸 점검', d:'7가지 체력 지도를 모두 채우기', ok:() => { try{ return fitxScores().filter(x => x.v!=null).length>=7; }catch(er){ return false; } }},
  {id:'hrr20', g:'회', n:'빨리 돌아오는 심장', d:'운동 뒤 1분 만에 심박이 20회 넘게 내려가기', ok:() => (LS.get('hrr',{hist:[]}).hist||[]).some(x => x.drop>=20)},
  {id:'pos3', g:'목', n:'바른 옆모습', d:'옆모습 자세 점검을 3번 하기', ok:() => (LS.get('posture',{hist:[]}).hist||[]).length>=3, p:() => [Math.min(3,(LS.get('posture',{hist:[]}).hist||[]).length),3]},
  {id:'young5', g:'♥', n:'젊은 심장', d:'심폐 나이가 실제 나이보다 5살 이상 젊기', ok:() => { const r=rhrStat(); const rest=r?Math.round(r.now7||r.last.bpm):0; return !!rest&&vo2Age(vo2Of(rest))<=(+settings.age||30)-5; }},
  {id:'step1', g:'계', n:'계단 위의 심장', d:'3분 스텝 테스트에서 \'좋음\' 이상', ok:() => ((LS.get('step',{hist:[]}).hist)||[]).some(x => x.lv<=1)},
  {id:'ready7', g:'준', n:'준비된 몸', d:'오늘 준비도 7일 기록하기', ok:() => Object.keys(LS.get('ready',{})).length>=7, p:() => [Math.min(7, Object.keys(LS.get('ready',{})).length), 7]},
  {id:'bal0', g:'⚖', n:'좌우 고른 몸', d:'가동 범위·균형·걸음·자세를 모두 재고 좌우·자세 점검이 깨끗하기', ok:() => ['rom','bsway','gait','posture'].every(k => { const v=LS.get(k,null); return v&&(v.hist?v.hist.length:Object.keys(v).length); }) && !bcFind().length},
  {id:'pq8', g:'부', n:'부위 박사', d:'어느 부위 운동일까? 8문제 모두 맞히기', ok:() => (LS.get('pq',{}).best||0)>=8, p:() => [LS.get('pq',{}).best||0, 8]},
  {id:'stair262', g:'층', n:'남산 정복', d:'계단으로 누적 262m 오르기', ok:() => stData().m>=262, p:() => [Math.min(262, Math.round(stData().m)), 262]},
  {id:'snk30', g:'간', n:'자주 움직이는 몸', d:'움직임 간식 30번', ok:() => Object.values(LS.get('snk',{})).reduce((a,l) => a+l.length,0)>=30, p:() => [Math.min(30, Object.values(LS.get('snk',{})).reduce((a,l) => a+l.length,0)), 30]},
  {id:'try10', g:'탐', n:'동작 탐험가', d:'서로 다른 동작 10가지 해 보기', ok:() => Object.keys(exFirsts()).length>=10, p:() => [Math.min(10, Object.keys(exFirsts()).length), 10]},
  {id:'tryall', g:'탐', n:'내 기구 정복', d:'지금 기구로 되는 동작 모두 한 번씩 해 보기', ok:() => { const xf=exFirsts(), p=exPool(); return p.length>0 && p.every(e => xf[e.k]); }, p:() => { const xf=exFirsts(), p=exPool(); return [p.filter(e => xf[e.k]).length, p.length]; }},
  {id:'amrap1', g:'측', n:'내 실력 재기', d:'최대 반복 측정 한 번 하기', ok:() => LS.get('amrap',[]).length>=1},
  {id:'amrapUp', g:'측', n:'다시 재니 늘었다', d:'같은 동작을 다시 재서 기록 늘리기', ok:() => { const a=LS.get('amrap',[]), m={}; return a.some(x => { const p=m[x.k]; m[x.k]=x; return p && (x.e1>0 ? x.e1>p.e1 : x.reps>p.reps); }); }},
  {id:'bal4', g:'균', n:'고른 힘', d:'근력 균형 4가지 비율 모두 기준 안', ok:() => { const R=ratioScan(); return R.every(x => !x.none && x.st==='ok'); }},
  {id:'prog1', g:'계', n:'계획대로', d:'4주 근력 프로그램 시작하기', ok:() => (LS.get('progN',0)||0)>=1},
  {id:'pr10', g:'🏆', n:'신기록 열 번', d:'동작별 최고 기록을 열 번 넘기기', ok:() => prEvents().length>=10, p:() => [Math.min(10, prEvents().length), 10]},
  {id:'plank120', g:'판', n:'흔들림 없는 판자', d:'폰 플랭크 코치로 2분 버티기', ok:() => (LS.get('plankc',{best:0}).best||0)>=120, p:() => [Math.min(120, LS.get('plankc',{best:0}).best||0), 120]},
  {id:'mob10', g:'풀', n:'유연한 하루', d:'몸 풀기 코스 10번', ok:() => Object.values(LS.get('mob',{})).reduce((a,b) => a+b,0)>=10, p:() => [Object.values(LS.get('mob',{})).reduce((a,b) => a+b,0), 10]},
  {id:'lvmid', g:'중', n:'중급 근력', d:'근력 수준에서 중급 하나 이상', ok:() => Object.keys(LV_STD).some(k => { const x=lvFor(k); return x&&!x.none&&x.i>=2; })},
  {id:'flex3', g:'유', n:'유연성 점검 3번', d:'유연성 점검을 세 날 기록', ok:() => LS.get('flex',[]).length>=3, p:() => [LS.get('flex',[]).length, 3]},
  {id:'rhr7', g:'♥', n:'내 심장 알기', d:'쉬는 심박 7일 재기', ok:() => LS.get('rhr',[]).length>=7, p:() => [LS.get('rhr',[]).length, 7]},
  {id:'fit3', g:'력', n:'체력 측정 3번', d:'기초 체력 측정을 세 날 기록', ok:() => LS.get('fit',[]).length>=3, p:() => [LS.get('fit',[]).length, 3]},
  {id:'chal1', g:'🏁', n:'도전 완주', d:'6주 도전 프로그램 하나 끝내기', ok:() => (LS.get('chalDone',[])||[]).length>=1},
  {id:'plat1', g:'↗', n:'정체기 돌파', d:'제자리였던 동작에서 다시 신기록', ok:() => LS.get('platBreak',0)>=1},
  {id:'goal1', g:'🎯', n:'목표 달성', d:'동작 목표 하나 이루기', ok:() => Object.values(S.goals||{}).some(G => G.done)},
  {id:'first', g:'1', n:'첫 운동', d:'운동을 한 번 마쳐요', ok:() => S.logs.length>0},
  {id:'d10', g:'10', n:'열흘 운동', d:'운동한 날 10일', ok:() => gDays()>=10, p:() => [gDays(), 10]},
  {id:'d30', g:'30', n:'한 달치 땀', d:'운동한 날 30일', ok:() => gDays()>=30, p:() => [gDays(), 30]},
  {id:'d100', g:'100', n:'백일 운동', d:'운동한 날 100일', ok:() => gDays()>=100, p:() => [gDays(), 100]},
  {id:'st7', g:'7', n:'한 주 연속', d:'연속 기록 7일', ok:() => streakInfo().best>=7, p:() => [streakInfo().best, 7]},
  {id:'st30', g:'30', n:'한 달 연속', d:'연속 기록 30일', ok:() => streakInfo().best>=30, p:() => [streakInfo().best, 30]},
  {id:'cam1', g:'캠', n:'카메라 코치', d:'카메라로 따라 하기 1번', ok:() => S.cam.length>0},
  {id:'cam100', g:'자', n:'바른 자세 100', d:'카메라가 센 바른 자세 100회', ok:() => gGood()>=100, p:() => [gGood(), 100]},
  {id:'cam1k', g:'자', n:'바른 자세 1000', d:'바른 자세 1,000회', ok:() => gGood()>=1000, p:() => [gGood(), 1000]},
  {id:'form90', g:'90', n:'모범 자세', d:'자세 점수 90점 이상', ok:() => S.cam.some(c => c.score>=90)},
  {id:'vol10t', g:'t', n:'10톤 들기', d:'모은 운동량 10,000kg', ok:() => gVol()>=10000, p:() => [gVol(), 10000]},
  {id:'vol100t', g:'t', n:'100톤 들기', d:'모은 운동량 100,000kg', ok:() => gVol()>=100000, p:() => [gVol(), 100000]},
  {id:'lgup', g:'↑', n:'승급', d:'주간 리그에서 한 단계 올라가요', ok:() => (lgState().hist||[]).some(h => h.move>0)},
  {id:'sport', g:'종', n:'종목 연습', d:'종목 연습을 한 번 기록해요', ok:() => S.logs.some(l => l.type==='sport')},
  {id:'early', g:'아', n:'아침형', d:'아침 7시 전에 운동 시작', ok:() => gHour(h => h>=4 && h<7)},
  {id:'warm10', g:'준', n:'준비 운동 습관', d:'준비 운동 10번', ok:() => (LS.get('warm',0)||0)>=10, p:() => [LS.get('warm',0)||0, 10]},
  {id:'night', g:'밤', n:'밤 운동', d:'밤 10시 넘어 운동 시작', ok:() => gHour(h => h>=22)}
];
function gymBadges(){ if(!window.NookBadges) return; const f=NookBadges.check('gym.badges', GYM_BADGES); if(f.length){ toast(f.length>1?`배지 ${f.length}개를 받았어요: ${f.map(b => b.n).join(', ')}`:`배지를 받았어요: ${f[0].n}`); const b=$('#nbBody'); b && (b.innerHTML=NookBadges.html('gym.badges', GYM_BADGES)); } }
/* 이번 주 돌아보기: 요일별 분 막대, 지난주 대비, 이번 주 신기록·많이 한 동작, 이미지 저장 */
function wkData(){ const t=today(), mon=addDays(t, -((parseYmd(t).getDay()+6)%7)), days=Array.from({length:7}, (_,i) => addDays(mon,i));
  const L=S.logs.filter(l => l.date>=mon && l.date<=t), min=days.map(d => L.filter(l => l.date===d).reduce((a,l) => a+(+l.dur||0),0));
  const prev=weekStats(addDays(mon,-1)), cur=weekStats(t), prN=prEvents().filter(x => x.d>=mon).length;
  const cnt={}; L.forEach(l => (l.items||[]).forEach(it => { if(EXK[it.k]) cnt[it.k]=(cnt[it.k]||0)+it.sets.length; }));
  const top=Object.entries(cnt).sort((a,b) => b[1]-a[1]).slice(0,3);
  return {mon, days, min, prev, cur, prN, top}; }
/* ---------- 친구와 이번 주 비교: 서버 없이 '누크주간:' 코드(이름·주·운동한 날·분·세트·연속)를 메시지로 주고받아 붙여 넣으면 나란히 막대 비교. gym.friends [{n,w,d,m,s,k,at}] 8명, gym.frName ---------- */
const FR_TAG='누크주간:';
function frMine(){ const t=today(), L=weekLogs(t), sets=L.reduce((a,l) => a+(l.items||[]).reduce((b,it) => b+(it.sets||[]).filter(x => x.done!==false).length,0),0);
  let k=0; try{ k=(typeof streakInfo==='function'?streakInfo().n:0)||0; }catch(e){}
  return {n:LS.get('frName','')||'나', w:isoWeek(t), d:new Set(L.map(l => l.date)).size, m:Math.round(L.reduce((a,l) => a+(+l.dur||0),0)), s:sets, k}; }
function frCode(o){ const j=JSON.stringify(o); return FR_TAG+btoa(String.fromCharCode(...new TextEncoder().encode(j))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }
function frDecode(t){ const m=String(t||'').match(/누크주간:([A-Za-z0-9_-]+)/); if(!m) return null;
  try{ const b=m[1].replace(/-/g,'+').replace(/_/g,'/'), bin=atob(b+'==='.slice((b.length+3)%4)), o=JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
    const N=(v,mx) => Math.max(0,Math.min(mx,Math.round(+v||0))); if(!/^\d{4}-\d{2}$/.test(o.w||'')) return null;
    return {n:String(o.n||'친구').slice(0,12), w:o.w, d:N(o.d,7), m:N(o.m,6000), s:N(o.s,2000), k:N(o.k,3650)}; }catch(e){ return null; } }
function frCardHtml(){ const me=frMine(), F=LS.get('friends',[]), cur=F.filter(f => f.w===me.w), old=F.filter(f => f.w!==me.w);
  const all=[{...me, me:1}, ...cur].sort((a,b) => b.m-a.m), mxM=Math.max(30,...all.map(x => x.m)), mxS=Math.max(10,...all.map(x => x.s));
  return `<div class="card fr-card"><div class="spread"><h2>친구와 이번 주 ${tip('서버에 올리지 않고, 이번 주 기록을 짧은 코드로 만들어 메시지로 보내요. 친구가 보낸 코드를 붙여 넣으면 나란히 비교해요. 코드에는 이름, 운동한 날, 시간, 세트 수, 연속 기록만 들어가요.')}</h2><button class="btn sm" data-frsend="1">내 코드 보내기</button></div>
    <div class="fr-me small">내 이름 <input type="text" id="frName" maxlength="12" value="${esc(LS.get('frName',''))}" placeholder="나" aria-label="친구에게 보일 이름"></div>
    <div class="fr-rows">${all.map((x,i) => `<div class="fr-r${x.me?' me':''}"><b class="fr-rk">${i+1}</b><div class="fr-n"><span>${esc(x.n)}${x.me?' (나)':''}</span><small>${x.d}일 · 세트 ${x.s}${x.k?` · 연속 ${x.k}일`:''}</small></div>
      <div class="fr-bars"><i class="m" style="width:${(x.m/mxM*100).toFixed(0)}%"></i><i class="s" style="width:${(x.s/mxS*100).toFixed(0)}%"></i></div><em>${x.m}분</em>${x.me?'':`<button class="fr-x" data-frx="${esc(x.n)}" aria-label="${esc(x.n)} 지우기">✕</button>`}</div>`).join('')}</div>
    <div class="small muted fr-lg"><span><i class="m"></i>운동 시간</span><span><i class="s"></i>세트</span></div>
    ${old.length?`<p class="small muted" style="margin:6px 0 0">${old.map(f => esc(f.n)).join(', ')}의 코드는 다른 주 기록이에요. 이번 주 코드를 다시 받아 보세요.</p>`:''}
    <div class="row fr-in"><input type="text" id="frIn" placeholder="친구가 보낸 메시지를 통째로 붙여 넣기" aria-label="친구 코드"><button class="btn sm primary" id="frAdd">비교</button></div></div>`; }
/* ---------- 친구 도전장: 내가 해 본 동작의 최고 세트를 '누크도전:' 코드로 보내고, 친구 코드를 붙여 넣으면 기한 안에 그 세트를 넘는지 기록으로 자동 판정. gym.duel {list[{id,from,k,kg,r,dl,d,won,wonAt}] 12} ---------- */
const DZ_TAG='누크도전:', DZ_DL=[3,7,14];
function dzDays(a,b){ return Math.round((parseYmd(b)-parseYmd(a))/864e5); }
function dzMoves(){ const c={}; S.logs.forEach(l => { if(l.type==='sport') return; (l.items||[]).forEach(it => { const e=EXK[it.k]; if(!e||e.u!=='reps') return;
    (it.sets||[]).forEach(s => { if(s.done===false||!(+s.reps>0)) return; const o=c[it.k]||(c[it.k]={k:it.k,n:0,kg:0,r:0,e1:0}); o.n++;
      const kg=+s.kg||0, r=+s.reps||0; if(kg>0){ const v=e1rm(kg,r); if(v>o.e1){ o.e1=v; o.kg=kg; o.r=r; } } else if(!o.e1 && r>o.r){ o.r=r; } }); }); });
  return Object.values(c).sort((a,b) => b.n-a.n).slice(0,12); }
function dzCode(o){ const j=JSON.stringify(o); return DZ_TAG+btoa(String.fromCharCode(...new TextEncoder().encode(j))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }
function dzDecode(t){ const m=String(t||'').match(/누크도전:([A-Za-z0-9_-]+)/); if(!m) return null;
  try{ const b=m[1].replace(/-/g,'+').replace(/_/g,'/'), bin=atob(b+'==='.slice((b.length+3)%4)), o=JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
    if(!EXK[o.k]) return null; const kg=Math.max(0,Math.min(500,Math.round((+o.kg||0)*4)/4)), r=Math.max(1,Math.min(200,Math.round(+o.r||0)));
    return {n:String(o.n||'친구').slice(0,12), k:o.k, kg, r, dl:DZ_DL.includes(+o.dl)?+o.dl:7}; }catch(e){ return null; } }
function dzBestSince(c){ let best=null; S.logs.forEach(l => { if(l.date<c.d) return; (l.items||[]).forEach(it => { if(it.k!==c.k) return; (it.sets||[]).forEach(s => { if(s.done===false) return;
    const kg=+s.kg||0, r=+s.reps||0; if(!(r>0)) return; const v=c.kg>0?(kg>0?e1rm(kg,r):0):r; if(!best||v>best.v) best={v,kg,r,d:l.date};
    if(!c.won){ const ok=c.kg>0?(kg>0&&((kg>=c.kg&&r>=c.r)||e1rm(kg,r)>=e1rm(c.kg,c.r)-1e-9)):r>=c.r; if(ok && l.date<=addDays(c.d,c.dl)){ c.won=l.date; c.wonAt=Date.now(); c.ws={kg,r}; } } }); }); });
  return best; }
function dzSync(){ const g=LS.get('duel',{list:[]}); let nw=[]; (g.list||[]).forEach(c => { const was=c.won; c.best=dzBestSince(c); if(c.won&&!was) nw.push(c); });
  if(nw.length){ LS.set('duel',{...g, list:g.list.map(c => { const {best,...r}=c; return r; })}); nw.forEach(c => { toast(`🏆 ${c.n}의 도전을 이겼어요!`); wkgPoints(5); }); }
  return g.list||[]; }
function dzTgt(c){ return c.kg>0?`${(+c.kg).toString()}kg × ${c.r}회`:`${c.r}회`; }
function dzCardHtml(){ const mv=dzMoves(); const L=dzSync(), t=today(); if(!mv.length && !L.length) return '';
  const sel=LS.get('duelPick','')||(mv[0]&&mv[0].k)||'', me=mv.find(x => x.k===sel)||mv[0], dl=LS.get('duelDl',7);
  const rows=L.slice().sort((a,b) => (a.won?1:0)-(b.won?1:0) || b.at-a.at).map(c => { const end=addDays(c.d,c.dl), left=dzDays(t,end), lost=!c.won&&left<0, e=EXK[c.k];
    const st=c.won?`<b class="dz-st win">이김 ✓</b>`:lost?`<b class="dz-st lose">기한 지남</b>`:`<b class="dz-st on">${left===0?'오늘까지':'D-'+left}</b>`;
    const b=c.best, pg=b?(c.kg>0?Math.min(100,b.v/e1rm(c.kg,c.r)*100):Math.min(100,b.r/c.r*100)):0;
    const bt=b?(c.kg>0?`받은 뒤 최고 ${b.kg}kg × ${b.r}회`:`받은 뒤 최고 ${b.r}회`):'받은 뒤 아직 기록 없음';
    return `<div class="dz-r${c.won?' win':lost?' lose':''}"><div class="dz-h"><span><b>${esc(c.n)}</b>의 도전 · <button class="dz-mv" data-move="${c.k}">${esc(e?e.n:c.k)}</button></span>${st}</div>
      <div class="dz-t small">목표 <b>${dzTgt(c)}</b> · ${fmtDay(end)}까지</div>
      <div class="dz-bar"><i style="width:${(c.won?100:pg).toFixed(0)}%"></i></div><div class="spread small muted"><span>${c.won?`${fmtDay(c.won)}에 ${c.ws?(c.kg>0?c.ws.kg+'kg × '+c.ws.r+'회':c.ws.r+'회'):''}로 넘었어요`:bt}</span>
      <span>${(c.won||lost)?`<button class="btn sm" data-dzrep="${c.id}">결과 보내기</button> `:''}<button class="btn sm ghost" data-dzx="${c.id}">✕</button></span></div></div>`; }).join('');
  return `<div class="card dz-card"><h2>⚔️ 친구 도전장 ${tip('내 최고 세트를 코드로 보내 친구에게 도전해요. 친구가 보낸 코드를 붙여 넣으면, 받은 날부터 기한 안에 같은 무게·횟수(또는 같은 1RM 어림)를 넘는 세트를 했는지 기록에서 자동으로 판정해요. 서버에 올리지 않아요. 무리하지 말고 자세가 먼저예요.')}</h2>
    ${me?`<div class="dz-mk"><div class="row"><select id="dzK" aria-label="도전할 동작" style="width:auto;flex:1">${mv.map(x => `<option value="${x.k}"${x.k===me.k?' selected':''}>${esc(EXK[x.k].n)}</option>`).join('')}</select>
      <select id="dzDl" aria-label="기한" style="width:auto">${DZ_DL.map(d => `<option value="${d}"${d===+dl?' selected':''}>${d}일 안에</option>`).join('')}</select></div>
      <div class="spread"><span class="small">내 최고 세트 <b>${me.kg>0?`${me.kg}kg × ${me.r}회`:`${me.r}회`}</b></span><button class="btn sm primary" data-dzsend="1">도전장 보내기</button></div></div>`:''}
    ${rows?`<div class="dz-list">${rows}</div>`:`<p class="small muted" style="margin:6px 0">받은 도전장이 없어요. 친구에게 먼저 보내 보세요.</p>`}
    <div class="row fr-in"><input type="text" id="dzIn" placeholder="친구가 보낸 도전장 메시지를 붙여 넣기" aria-label="도전장 코드"><button class="btn sm" id="dzAdd">받기</button></div></div>`; }
function dzRedraw(){ const el=document.querySelector('.dz-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=dzCardHtml(); const n=w.firstElementChild; if(!n) return el.remove(); el.replaceWith(n); n.querySelectorAll('[data-move]').forEach(b => b.onclick = () => openMove(b.dataset.move)); }
document.addEventListener('change', ev => { const t=ev.target; if(t.id==='dzK'){ LS.set('duelPick', t.value); setTimeout(dzRedraw); } if(t.id==='dzDl'){ LS.set('duelDl', +t.value); } });
document.addEventListener('click', ev => { const t=ev.target;
  if(t.closest('[data-dzsend]')){ const k=($('#dzK')||{}).value, me=dzMoves().find(x => x.k===k); if(!me) return; const dl=+(($('#dzDl')||{}).value)||7, n=LS.get('frName','')||'친구';
    const o={n, k, kg:me.kg, r:me.r, dl}; return shareText(`⚔️ ${n}의 도전장! ${EXK[k].n} ${dzTgt(o)}, ${dl}일 안에 넘어 볼래요? 운동방 '친구 도전장'에 붙여 넣어요.\n${dzCode(o)}`); }
  if(t.closest('#dzAdd')){ const o=dzDecode(($('#dzIn')||{}).value); if(!o) return toast('누크도전: 로 시작하는 코드를 찾지 못했어요');
    const g=LS.get('duel',{list:[]}); if((g.list||[]).some(c => c.n===o.n&&c.k===o.k&&c.kg===o.kg&&c.r===o.r&&!c.won&&dzDays(today(),addDays(c.d,c.dl))>=0)) return toast('이미 받은 도전장이에요');
    g.list=(g.list||[]).concat({id:uid(), from:o.n, ...o, d:today(), at:Date.now()}).slice(-12); LS.set('duel', g); dzRedraw(); return toast(`${o.n}의 도전장을 받았어요`); }
  const r=t.closest('[data-dzrep]'); if(r){ const c=(LS.get('duel',{list:[]}).list||[]).find(x => x.id===r.dataset.dzrep); if(!c) return; const e=EXK[c.k], n=LS.get('frName','')||'나';
    return shareText(c.won?`🏆 ${n}: 네 도전(${e.n} ${dzTgt(c)}) 넘었어! ${c.ws?(c.kg>0?c.ws.kg+'kg × '+c.ws.r+'회':c.ws.r+'회'):''}`:`😅 ${n}: ${e.n} ${dzTgt(c)} 도전은 이번엔 못 넘었어. 다음엔 꼭!`); }
  const x=t.closest('[data-dzx]'); if(x){ if(!x.classList.contains('arm')){ x.classList.add('arm'); x.textContent='지우기?'; return setTimeout(() => { x.classList.remove('arm'); x.textContent='✕'; }, 2500); }
    const g=LS.get('duel',{list:[]}); g.list=(g.list||[]).filter(c => c.id!==x.dataset.dzx); LS.set('duel', g); dzRedraw(); } });
window.__dz={dzMoves, dzCode, dzDecode, dzSync, dzCardHtml};
function frRedraw(){ const el=document.querySelector('.fr-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=frCardHtml(); el.replaceWith(w.firstElementChild); }
document.addEventListener('click', ev => { const t=ev.target;
  if(t.closest('[data-frsend]')){ const me=frMine(); return shareText(`이번 주 운동 ${me.d}일 · ${me.m}분 · ${me.s}세트! 운동방 '친구와 이번 주'에 붙여 넣어 비교해요.\n${frCode(me)}`); }
  if(t.closest('#frAdd')){ const o=frDecode(($('#frIn')||{}).value); if(!o) return toast('누크주간: 로 시작하는 코드를 찾지 못했어요');
    if(o.w!==isoWeek(today())) return (LS.set('friends', LS.get('friends',[]).filter(f => f.n!==o.n).concat({...o, at:Date.now()}).slice(-8)), frRedraw(), toast('다른 주 코드예요. 이번 주 코드를 받으면 비교돼요'));
    const F=LS.get('friends',[]).filter(f => f.n!==o.n); F.push({...o, at:Date.now()}); LS.set('friends', F.slice(-8)); frRedraw(); return toast(`${o.n} 기록을 넣었어요`); }
  const x=t.closest('[data-frx]'); if(x){ LS.set('friends', LS.get('friends',[]).filter(f => f.n!==x.dataset.frx)); frRedraw(); } });
document.addEventListener('change', ev => { if(ev.target && ev.target.id==='frName'){ LS.set('frName', ev.target.value.trim().slice(0,12)); setTimeout(frRedraw); } });
window.__fr={mine:frMine, code:frCode, decode:frDecode, html:frCardHtml};
/* ---------- 전체 기록 보기: 시트에서 이름·동작 찾기, 갈래(근력·종목·유산소·몸 풀기·측정) 칩, 달마다 묶음과 합계, 줄 누르면 dayDetail ---------- */
const HS_G=[['all','전체'],['str','근력'],['sport','종목'],['cardio','유산소'],['mob','몸 풀기'],['test','측정']];
function hsKind(l){ const t=l.type||''; if(t==='sport') return 'sport'; if(t==='mob') return 'mob'; if(t==='test') return 'test'; if(['ivl','rope','agil','emom'].includes(t)) return 'cardio';
  const it=l.items||[]; if(it.length && it.every(x => { const e=EXK[x.k]; return e && (e.u==='min' || e.p==='cardio'); })) return 'cardio'; return 'str'; }
let HS={g:'all', q:''};
function hsRows(){ const q=HS.q.trim().toLowerCase(), L=S.logs.filter(l => (HS.g==='all'||hsKind(l)===HS.g) && (!q || String(l.name||'').toLowerCase().includes(q) || String(l.sub||'').toLowerCase().includes(q) || (l.items||[]).some(x => EXK[x.k] && EXK[x.k].n.toLowerCase().includes(q)))).slice().reverse();
  if(!L.length) return '<div class="empty"><b>맞는 기록이 없어요</b></div>'; const by={}; L.forEach(l => (by[l.date.slice(0,7)]=by[l.date.slice(0,7)]||[]).push(l));
  return `<p class="small muted" style="margin:0 0 6px">${L.length}번 · ${num(L.reduce((a,l) => a+(+l.dur||0),0))}분 · ${new Set(L.map(l => l.date)).size}일</p>`+Object.entries(by).map(([ym,a]) => `<div class="hs-m"><div class="hs-mh"><b>${+ym.slice(0,4)}년 ${+ym.slice(5)}월</b><small>${a.length}번 · ${num(a.reduce((s,l) => s+(+l.dur||0),0))}분</small></div>
    ${a.map(l => { const k=hsKind(l), mv=(l.items||[]).map(x => EXK[x.k]&&EXK[x.k].n).filter(Boolean); return `<button class="hs-r" data-hsday="${l.date}"><span class="hs-k ${k}">${HS_G.find(g => g[0]===k)[1]}</span><div><b>${esc(l.name||'운동')}</b><small>${fmtDay(l.date)}${l.dur?` · ${l.dur}분`:''}${l.vol?` · ${num(l.vol)}kg`:''}${l.type==='sport'&&l.sub?' · '+esc(l.sub):''}</small>${mv.length?`<small class="hs-mv">${esc(mv.slice(0,4).join(', '))}${mv.length>4?` 외 ${mv.length-4}`:''}</small>`:''}</div>${l.mood?`<em>${moodOf(l.mood)[1]}</em>`:''}</button>`; }).join('')}</div>`).join(''); }
function hsOpen(){ HS={g:'all', q:''}; openSheet(`<h2>전체 기록</h2><input type="search" id="hsQ" placeholder="운동 이름·동작 찾기 (예: 스쿼트)" aria-label="기록 찾기">
  <div class="chips hs-g" style="margin:8px 0">${HS_G.map(([k,n]) => `<button class="chip ${k==='all'?'on':''}" data-hsg="${k}">${n}</button>`).join('')}</div><div id="hsList" class="hs-list">${hsRows()}</div><div class="foot"><button class="btn" id="hsClose">닫기</button></div>`); }
document.addEventListener('click', ev => { const t=ev.target;
  if(t.closest('#hsOpen')) return hsOpen();
  if(t.closest('#hsClose')) return closeSheet();
  const g=t.closest('[data-hsg]'); if(g){ HS.g=g.dataset.hsg; $$('[data-hsg]').forEach(b => b.classList.toggle('on', b===g)); const L=$('#hsList'); if(L) L.innerHTML=hsRows(); return; }
  const r=t.closest('[data-hsday]'); if(r){ dayDetail(r.dataset.hsday); } });
document.addEventListener('input', ev => { if(ev.target && ev.target.id==='hsQ'){ HS.q=ev.target.value; const L=$('#hsList'); if(L) L.innerHTML=hsRows(); } });
window.__hs={kind:hsKind, rows:hsRows, open:hsOpen};
function wkReviewHtml(){ const w=wkData(); if(!w.cur.n && !w.prev.n) return ''; const mx=Math.max(30,...w.min), WDK=['월','화','수','목','금','토','일'];
  const dv=(a,b,u) => !b ? '' : a===b ? '같음' : `<span class="${a>b?'am-up':'am-dn'}">${a>b?'+':''}${num(a-b)}${u}</span>`;
  return `<div class="wk-bars">${w.days.map((d,i) => `<span class="${d===today()?'now':''} ${d>today()?'fut':''}"><i style="height:${Math.max(3,Math.round(w.min[i]/mx*46))}px"></i><small>${WDK[i]}</small></span>`).join('')}</div>
    <p class="small" style="margin:8px 0 0">${w.prev.n?`지난주보다 시간 ${dv(w.cur.min,w.prev.min,'분')} · 운동 ${dv(w.cur.n,w.prev.n,'회')}`:'지난주 기록이 없어요.'}${w.prN?` · 🏆 신기록 ${w.prN}번`:''}</p>
    ${w.top.length?`<p class="small muted" style="margin:4px 0 0">많이 한 동작: ${w.top.map(([k,n]) => `${esc(EXK[k].n)} ${n}세트`).join(' · ')}</p>`:''}`; }
async function wkShare(){ if(!window.NookShare) return toast('잠시 뒤 다시 눌러 주세요'); const w=wkData(), WDK=['월','화','수','목','금','토','일'];
  try{ const r=await NookShare.save({room:'운동방', title:'이번 주 운동', sub:`${fmtDay(w.mon)}부터 · ${LG_TIERS[lgState().tier]} 리그`, file:`gym-week-${w.mon}`,
    stats:[['운동', w.cur.n+'회', w.prev.n?`지난주 ${w.prev.n}회`:''], ['시간', w.cur.min+'분', w.prev.n?`지난주 ${w.prev.min}분`:''], ['운동량', num(w.cur.vol)+'kg', ''], ['신기록', w.prN+'번', '']],
    rowsTitle:'많이 한 동작', rows:w.top.map(([k,n]) => [EXK[k].n, `${n}세트`, '']), barsTitle:'요일별 운동 시간(분)', bars:w.days.map((d,i) => [WDK[i], w.min[i]]).filter((_,i) => w.days[i]<=today())});
    if(r==='saved') toast('이미지를 저장했어요'); }catch(e){ toast(e.message); } }
window.wkShare=wkShare;
/* 지금까지 나의 운동: 전체 기록 합계(횟수·시간·들어 올린 무게·횟수·열량)를 친숙한 비유로, 다음 이정표까지 */
const LF_KG=[['🚗 승용차',1500,'대'],['🐘 코끼리',6000,'마리'],['🚌 버스',12000,'대'],['✈️ 여객기',80000,'대'],['🐋 대왕고래',150000,'마리']];
const LF_MS=[1,10,25,50,100,150,200,300,365,500,750,1000];
/* ---------- 미래의 나에게: 30·60·90·180일 뒤에 열리는 편지 + 쓸 때 기록 스냅숏(운동 수·4주 횟수·몸무게·큰 동작 1RM) → 열면 그때와 지금 비교, 답장 쓰기. gym.ltr [{id,at,open,txt,snap,opened}] 20 ---------- */
const LTR_D=[30,60,90,180]; let LTR_NEW=false, LTR_OPEN=null;
function ltrSnap(){ const t=today(), L=S.logs.filter(l => l.type!=='test'), c={};
  L.forEach(l => (l.items||[]).forEach(it => { const e=EXK[it.k]; if(e&&e.u==='reps'&&e.w!==0&&(it.sets||[]).some(x => +x.kg>0)) c[it.k]=(c[it.k]||0)+1; }));
  const top=Object.entries(c).sort((a,b) => b[1]-a[1]).slice(0,3).map(([k]) => [k, Math.round(bestE1(k)*2)/2]).filter(x => x[1]>0);
  const w=(S.weights||[]).slice(-1)[0];
  return {n:L.length, m4:new Set(L.filter(l => l.date>addDays(t,-28)).map(l => l.date)).size, kg:w?+w.kg:null, top, st:(streakInfo()||{}).n||0}; }
function ltrList(){ return LS.get('ltr',[]); }
function ltrCmp(a,b){ const row=(n,x,y,u,dec,nt) => { const d=x!=null&&y!=null?Math.round((y-x)*(dec?10:1))/(dec?10:1):null; return `<tr><td>${n}</td><td>${x==null?'-':x+u}</td><td>${y==null?'-':y+u}</td><td class="${nt?'':d>0?'up':d<0?'dn':''}">${d==null||d===0?'':(d>0?'+':'')+d+u}</td></tr>`; };
  const ks=[...new Set([...(a.top||[]).map(x => x[0])])];
  return `<table class="ltr-t"><tr><th></th><th>그때</th><th>지금</th><th></th></tr>${row('운동한 횟수',a.n,b.n,'번')}${row('최근 4주 운동한 날',a.m4,b.m4,'일')}${row('몸무게',a.kg,b.kg,'kg',1,1)}${ks.map(k => row(esc((EXK[k]||{}).n||k)+' 1RM',((a.top||[]).find(x => x[0]===k)||[])[1]??null, Math.round(bestE1(k)*2)/2||null,'kg',1)).join('')}</table>`; }
function ltrCardHtml(){ const L=ltrList(), t=today(), ready=L.filter(x => !x.opened&&x.open<=t), seal=L.filter(x => !x.opened&&x.open>t).sort((a,b) => a.open<b.open?-1:1), done=L.filter(x => x.opened).sort((a,b) => a.open<b.open?1:-1);
  if(!L.length&&S.logs.length<3&&!LTR_NEW) return '';
  const dd=d => Math.round((parseYmd(d)-parseYmd(t))/864e5);
  const form=LTR_NEW||!L.length?`<div class="ltr-form"><textarea id="ltrTxt" maxlength="500" rows="4" placeholder="지금 왜 운동을 하는지, 그때의 나는 어떤 모습이면 좋겠는지 적어 보세요."></textarea>
      <div class="row" style="gap:6px;flex-wrap:wrap"><span class="small muted">열리는 날</span>${LTR_D.map((d,i) => `<button class="chip${i===1?' on':''}" data-ltrd="${d}">${d}일 뒤</button>`).join('')}</div>
      <div class="row" style="gap:6px;margin-top:8px"><button class="btn primary" data-ltr="save">봉투에 넣기</button>${L.length?'<button class="btn" data-ltr="cancel">닫기</button>':''}</div></div>`:'';
  const rd=ready.map(x => `<div class="ltr-env ready"><div class="spread"><b>💌 ${x.at.slice(0,10).replace(/-/g,'.')}의 내가 보낸 편지가 왔어요</b></div><button class="btn primary" data-ltro="${x.id}">열어 보기</button></div>`).join('');
  const sl=seal.map(x => `<div class="ltr-env"><span>✉️ ${x.at.slice(0,10).replace(/-/g,'.')}에 쓴 편지</span><b>D-${dd(x.open)}</b><button class="btn sm" data-ltre="${x.id}">지금 열기</button></div>`).join('');
  const op=done.slice(0,3).map(x => `<details class="ltr-op"${x.id===LTR_OPEN?' open':''}><summary>📖 ${x.at.slice(0,10).replace(/-/g,'.')} → ${x.open.replace(/-/g,'.')}</summary><p class="ltr-txt">${esc(x.txt).replace(/\n/g,'<br>')}</p>${ltrCmp(x.snap||{}, x.now||ltrSnap())}<button class="btn sm" data-ltrx="${x.id}">지우기</button></details>`).join('');
  return `<div class="card ltr-card"><div class="spread"><h2>미래의 나에게 ${tip('지금의 마음을 편지로 적어 봉투에 넣어 두면 정한 날(30~180일 뒤)에 열려요. 쓸 때의 운동 횟수·최근 4주 운동한 날·몸무게·많이 한 무게 동작의 1RM을 함께 담아 두었다가, 열 때 지금 기록과 나란히 보여 줘요. 급하면 "지금 열기"를 두 번 눌러 먼저 열 수도 있어요.')}</h2>${!LTR_NEW&&L.length?'<button class="btn sm" data-ltr="new">새 편지</button>':''}</div>
    ${rd}${form}${sl}${op}${done.length>3?`<p class="small muted">지난 편지 ${done.length-3}통 더 있어요</p>`:''}</div>`; }
function ltrRedraw(){ const c=$('.ltr-card'), h=ltrCardHtml(); if(!c) return render(); if(!h) return c.remove(); const n=document.createElement('div'); n.innerHTML=h; c.replaceWith(n.firstElementChild); }
function ltrOpen(id){ const L=ltrList(), x=L.find(y => y.id===id); if(!x) return; x.opened=today(); x.now=ltrSnap(); LS.set('ltr',L); LTR_OPEN=id; try{ wkgPoints(5); }catch(e){} toast('편지를 열었어요 · 누크 포인트 +5'); ltrRedraw(); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-ltr],[data-ltrd],[data-ltro],[data-ltre],[data-ltrx]'); if(!b||!b.closest('.ltr-card')) return;
  if(b.dataset.ltrd){ b.parentNode.querySelectorAll('[data-ltrd]').forEach(x => x.classList.toggle('on', x===b)); return; }
  if(b.dataset.ltr==='new'){ LTR_NEW=true; return ltrRedraw(); }
  if(b.dataset.ltr==='cancel'){ LTR_NEW=false; return ltrRedraw(); }
  if(b.dataset.ltr==='save'){ const txt=($('#ltrTxt').value||'').trim(); if(txt.length<5) return toast('다섯 글자 넘게 적어 주세요'); const on=b.closest('.ltr-card').querySelector('[data-ltrd].on'), days=on?+on.dataset.ltrd:60;
    const L=ltrList(); L.push({id:uid(), at:new Date().toISOString(), open:addDays(today(),days), txt:txt.slice(0,500), snap:ltrSnap()}); while(L.length>20) L.shift(); LS.set('ltr',L); LTR_NEW=false; toast(`${days}일 뒤에 열려요`); return ltrRedraw(); }
  if(b.dataset.ltro) return ltrOpen(b.dataset.ltro);
  if(b.dataset.ltre){ if(b.dataset.sure!=='1'){ b.dataset.sure='1'; b.textContent='한 번 더 누르면 열어요'; return; } return ltrOpen(b.dataset.ltre); }
  if(b.dataset.ltrx){ if(b.dataset.sure!=='1'){ b.dataset.sure='1'; b.textContent='한 번 더 누르면 지워요'; return; } LS.set('ltr', ltrList().filter(x => x.id!==b.dataset.ltrx)); return ltrRedraw(); } });
window.__ltr={snap:ltrSnap, list:ltrList, open:ltrOpen, html:ltrCardHtml};
function lifeData(){ const L=S.logs.filter(l => l.type!=='test');
  const n=L.length, days=new Set(L.map(l => l.date)).size, min=L.reduce((a,l) => a+(+l.dur||0),0), vol=L.reduce((a,l) => a+(+l.vol||0),0), kcal=L.reduce((a,l) => a+(+l.kcal||0),0);
  let reps=0, sets=0; L.forEach(l => (l.items||[]).forEach(it => { const e=EXK[it.k]; (it.sets||[]).forEach(x => { sets++; if(!e||e.u==='reps') reps+=+x.reps||0; }); }));
  const first=L.map(l => l.date).sort()[0]||null, since=first?Math.round((parseYmd(today())-parseYmd(first))/864e5)+1:0;
  return {n, days, min, vol, kcal, reps, sets, first, since}; }
function lifeKg(vol){ const big=LF_KG.filter(x => vol>=x[1]).pop(); if(!big) return vol>0?`${num(Math.round(vol))}kg, 승용차(1.5t)까지 ${num(Math.round(1500-vol))}kg`:''; const k=vol/big[1]; return `${big[0]} ${k>=10?Math.round(k):Math.round(k*10)/10}${big[2]}만큼`; }
function lifeCardHtml(){ const d=lifeData(); if(d.n<3) return '';
  const nx=LF_MS.find(m => m>d.days), pr=LF_MS.filter(m => m<=d.days).pop()||0, pct=nx?Math.round((d.days-pr)/(nx-pr)*100):100;
  const hr=d.min>=60?`${Math.floor(d.min/60)}시간${d.min%60?` ${d.min%60}분`:''}`:`${d.min}분`;
  return `<div class="card lf-card"><div class="spread"><h2>지금까지 나의 운동 ${tip('처음 기록한 날부터 지금까지 모든 운동을 더했어요. 운동량은 무게 × 횟수의 합이에요.')}</h2><button class="btn sm ghost" id="lfImg" data-tip="지금까지 기록을 한 장짜리 이미지로 저장해요.">이미지로 저장</button></div>
    <p class="small muted" style="margin:0 0 8px">${fmtDay(d.first)}에 시작해서 ${num(d.since)}일째예요.</p>
    <div class="stats"><div class="stat"><small>운동한 날</small><b>${num(d.days)}<em>일</em></b></div><div class="stat"><small>시간</small><b style="font-size:20px">${hr}</b></div><div class="stat"><small>세트</small><b>${num(d.sets)}</b></div><div class="stat"><small>열량</small><b>${num(Math.round(d.kcal))}<em>kcal</em></b></div></div>
    <div class="lf-lines">${d.vol>0?`<p>🏋️ 들어 올린 무게 <b>${num(Math.round(d.vol))}kg</b> · ${lifeKg(d.vol)}</p>`:''}${d.reps?`<p>🔁 반복 <b>${num(d.reps)}회</b></p>`:''}${d.kcal>=500?`<p>🍜 라면 <b>${num(Math.floor(d.kcal/500))}그릇</b>만큼 태웠어요</p>`:''}</div>
    ${nx?`<div class="lf-ms"><div class="spread small"><span>다음 이정표: 운동한 날 <b>${nx}일</b></span><span class="muted">${nx-d.days}일 남음</span></div><div class="progress" style="margin-top:6px"><i style="width:${pct}%"></i></div></div>`:''}</div>`; }
async function lifeShare(){ if(!window.NookShare) return toast('잠시 뒤 다시 눌러 주세요'); const d=lifeData();
  const ms=[]; for(let i=5;i>=0;i--){ const dt=new Date(); dt.setDate(1); dt.setMonth(dt.getMonth()-i); const ym=ymd(dt).slice(0,7); ms.push([`${+ym.slice(5)}월`, new Set(S.logs.filter(l => l.type!=='test' && l.date.slice(0,7)===ym).map(l => l.date)).size]); }
  try{ const r=await NookShare.save({room:'운동방', title:'지금까지 나의 운동', sub:`${fmtDay(d.first)}부터 ${num(d.since)}일째`, file:'gym-lifetime',
    stats:[['운동한 날', num(d.days)+'일', ''], ['시간', Math.round(d.min/60)+'시간', ''], ['세트', num(d.sets), ''], ['열량', num(Math.round(d.kcal))+'kcal', '']],
    rowsTitle:'기록', rows:[d.vol>0?['들어 올린 무게', num(Math.round(d.vol))+'kg', lifeKg(d.vol)]:null, d.reps?['반복', num(d.reps)+'회', '']:null].filter(Boolean), barsTitle:'달마다 운동한 날', bars:ms});
    if(r==='saved') toast('이미지를 저장했어요'); }catch(e){ toast(e.message); } }
window.lifeShare=lifeShare; window.lifeData=lifeData;
/* ---------- 한 해 운동 결산: 12월 1일~다음 해 1월 15일(또는 gym.yrOpen 고른 해)에 그해 기록을 모아 보여 주고 이미지로 저장. 달마다 운동한 날·가장 많이 한 동작·신기록·가장 긴 연속·요일 ---------- */
function yrYear(){ const t=today(), y=+t.slice(0,4), md=t.slice(5); return md>='12-01'?y:md<='01-15'?y-1:null; }
function yrData(y){ const L=S.logs.filter(l => l.type!=='test' && l.date.slice(0,4)===String(y)); if(L.length<5) return null;
  const dset=new Set(L.map(l => l.date)), days=dset.size, min=L.reduce((a,l) => a+(+l.dur||0),0), vol=L.reduce((a,l) => a+(+l.vol||0),0), kcal=L.reduce((a,l) => a+(+l.kcal||0),0);
  const mo=Array(12).fill(0); dset.forEach(d => mo[+d.slice(5,7)-1]++);
  const mv={}; let sets=0; L.forEach(l => (l.items||[]).forEach(it => { const n=(it.sets||[]).filter(x => x.done!==false).length; sets+=n; if(EXK[it.k]) mv[it.k]=(mv[it.k]||0)+n; }));
  const top=Object.entries(mv).sort((a,b) => b[1]-a[1]).slice(0,3);
  const wd=Array(7).fill(0); dset.forEach(d => wd[parseYmd(d).getDay()]++); const bw=wd.indexOf(Math.max(...wd));
  const ds=[...dset].sort(); let run=0, best=0, prev=null; ds.forEach(d => { run=prev&&addDays(prev,1)===d?run+1:1; best=Math.max(best,run); prev=d; });
  let prs=[]; try{ prs=prEvents().filter(e => e.d.slice(0,4)===String(y)); }catch(e){}
  const bm=mo.indexOf(Math.max(...mo)), sp=L.filter(l => l.type==='sport').length;
  return {y, n:L.length, days, min, vol, kcal, sets, mo, bm, top, bw, best, prs:prs.length, first:ds[0], sp}; }
function yrCardHtml(){ const y=+(LS.get('yrOpen',0)||0)||yrYear(); if(!y) return ''; const d=yrData(y); if(!d) return '';
  const hr=Math.round(d.min/60), mx=Math.max(1,...d.mo), WDN='일월화수목금토';
  return `<div class="card yr-card"><div class="spread"><h2>${y}년 운동 결산 ${tip('그해 1월 1일부터 지금까지의 기록을 모았어요. 12월부터 다음 해 1월 중순까지 보여요. 이미지로 저장해 한 해를 돌아봐요.')}</h2><button class="btn sm ghost" id="yrImg">이미지로 저장</button></div>
    <p class="small muted" style="margin:0 0 8px">${fmtDay(d.first)}에 첫 운동, 모두 ${num(d.n)}번 운동했어요.</p>
    <div class="stats"><div class="stat"><small>운동한 날</small><b>${num(d.days)}<em>일</em></b></div><div class="stat"><small>시간</small><b>${num(hr)}<em>시간</em></b></div><div class="stat"><small>세트</small><b>${num(d.sets)}</b></div><div class="stat"><small>신기록</small><b>${num(d.prs)}<em>번</em></b></div></div>
    <div class="yr-mo">${d.mo.map((v,i) => `<div class="${i===d.bm?'on':''}" title="${i+1}월 ${v}일"><i style="height:${Math.max(v?6:2, v/mx*100).toFixed(0)}%"></i><small>${i+1}</small></div>`).join('')}</div>
    <div class="lf-lines"><p>📅 가장 열심히 한 달은 <b>${d.bm+1}월</b>(${d.mo[d.bm]}일), 가장 자주 한 요일은 <b>${WDN[d.bw]}요일</b>이에요.</p>
      <p>🔥 가장 길게 이어 간 연속 운동 <b>${d.best}일</b></p>
      ${d.top.length?`<p>💪 가장 많이 한 동작 ${d.top.map(([k,n]) => `<button class="chip" data-move="${k}">${esc(EXK[k].n)} ${n}세트</button>`).join(' ')}</p>`:''}
      ${d.vol>0?`<p>🏋️ 들어 올린 무게 <b>${num(Math.round(d.vol))}kg</b> · ${lifeKg(d.vol)}</p>`:''}${d.kcal>=500?`<p>🍜 라면 <b>${num(Math.floor(d.kcal/500))}그릇</b>만큼 태웠어요</p>`:''}</div></div>`; }
async function yrShare(){ if(!window.NookShare) return toast('잠시 뒤 다시 눌러 주세요'); const y=+(LS.get('yrOpen',0)||0)||yrYear(), d=y&&yrData(y); if(!d) return;
  const bars=[0,2,4,6,8,10].map(i => [`${i+1}~${i+2}월`, d.mo[i]+d.mo[i+1]]);
  try{ const r=await NookShare.save({room:'운동방', title:`${y}년 운동 결산`, sub:`운동한 날 ${d.days}일 · 가장 긴 연속 ${d.best}일`, file:`gym-${y}-recap`,
    stats:[['운동한 날', num(d.days)+'일', ''], ['시간', num(Math.round(d.min/60))+'시간', ''], ['세트', num(d.sets), ''], ['신기록', num(d.prs)+'번', '']],
    rowsTitle:'가장 많이 한 동작', rows:d.top.map(([k,n]) => [EXK[k].n, n+'세트', '']), barsTitle:'두 달마다 운동한 날', bars});
    if(r==='saved') toast('이미지를 저장했어요'); LS.set('yrShareN', (LS.get('yrShareN',0)||0)+1); }catch(e){ toast(e.message); } }
document.addEventListener('click', ev => { if(ev.target.closest('#yrImg')) yrShare(); });
window.__yr={data:yrData, year:yrYear, html:yrCardHtml};

/* 기록 탭 빠른 이동: 카드가 많아서 맨 위에 카드 제목 칩을 늘어놓고 누르면 그 카드로 스크롤(제목은 h2의 글자만, 물음표·단추 제외) */
function recNav(v){ const cards=[...v.querySelectorAll(':scope > .card, :scope > .grid2 .card, :scope > div > .card')].filter(c => c.querySelector('h2')); const seen=new Set(), L=[];
  cards.forEach((c,i) => { const h=c.querySelector('h2'); const t=[...h.childNodes].filter(n => n.nodeType===3).map(n => n.textContent).join('').trim(); if(!t||seen.has(t)) return; seen.add(t); c.id=c.id||'rc-'+i; L.push([c.id,t]); });
  if(L.length<6) return; const nav=document.createElement('div'); nav.className='rc-nav'; nav.setAttribute('aria-label','기록 카드 바로 가기');
  nav.innerHTML=L.map(([id,t]) => `<button class="chip" data-rcgo="${id}">${esc(t)}</button>`).join('');
  const hello=v.querySelector('.hello'); hello?hello.after(nav):v.prepend(nav);
  nav.querySelectorAll('[data-rcgo]').forEach(b => b.onclick = () => { const c=document.getElementById(b.dataset.rcgo); if(!c) return; const y=c.getBoundingClientRect().top+scrollY-(nav.offsetHeight+(parseFloat(getComputedStyle(nav).top)||0))-12; b.scrollIntoView({inline:'center',block:'nearest'}); scrollTo({top:y,behavior:'smooth'}); c.classList.add('rc-flash'); setTimeout(() => c.classList.remove('rc-flash'),1200); }); }
function renderRecord(){
  try{ gymBadges(); }catch(e){}
  const v=$('#v-record'), st=weekStats(), weeks=[7,6,5,4,3,2,1,0].map(i => { const d=addDays(weekStart(today()), -7*i); return {d, ...weekStats(d)}; }), mx=Math.max(1, ...weeks.map(w => w.vol));
  const prs={}; S.logs.forEach(l => l.items.forEach(it => { const e=EXK[it.k]; if(!e||!e.w) return; it.sets.forEach(s => { const v1=e1rm(+s.kg||0, +s.reps||0); if(+s.kg>0 && (!prs[it.k]||v1>prs[it.k].v)) prs[it.k]={v:v1, kg:+s.kg, reps:+s.reps, date:l.date}; }); }));
  const prl=Object.entries(prs).sort((a,b) => b[1].v-a[1].v).slice(0,8);
  v.innerHTML = `<div class="hello"><h1>기록과 랭킹</h1><p>내 운동 기록은 이 기기에, 주간 합계만 랭킹에 올라가요.</p></div>
  <div class="grid2"><div>
    <div class="card"><div class="spread"><h2>이번 주</h2>${st.n?'<button class="btn sm ghost" id="wkImg" data-tip="이번 주 운동을 한 장짜리 이미지로 저장해요.">이미지로 저장</button>':''}</div><div class="stats"><div class="stat"><small>운동</small><b>${st.n}<em>회</em></b></div><div class="stat"><small>시간</small><b>${st.min}<em>분</em></b></div><div class="stat"><small>운동량</small><b>${num(st.vol)}<em>kg</em></b></div><div class="stat"><small>열량</small><b>${num(st.kcal)}<em>kcal</em></b></div></div>${wkReviewHtml()}</div>
    ${frCardHtml()}
    ${dzCardHtml()}
    ${monthCardHtml()}
    ${yearCardHtml()}
    <div class="card"><h2>8주 운동량 ${tip('주마다 들어 올린 무게 × 횟수의 합이에요. 막대 위에 손을 올리면 숫자가 보여요.')}</h2>
      <div class="bars8">${weeks.map((w,i) => `<div class="b8" data-tip="${parseYmd(w.d).getMonth()+1}/${parseYmd(w.d).getDate()} 주: ${num(w.vol)}kg, ${w.n}회, ${w.min}분"><i style="height:${Math.max(2, w.vol/mx*100)}%" class="${i===7?'now':''}"></i><small>${i===7?'이번 주':(parseYmd(w.d).getMonth()+1)+'/'+parseYmd(w.d).getDate()}</small></div>`).join('')}</div></div>
    <div class="card"><h2>최고 기록 ${tip('동작마다 가장 좋은 세트로 계산한 1회 최대 무게 추정치 순서예요.')}</h2>${prl.length?`<div class="list">${prl.map(([k,p]) => `<div class="li"><div class="grow"><b>${esc(EXK[k].n)}</b><small>${p.kg}kg × ${p.reps} · ${fmtDay(p.date)}</small></div><b>${Math.round(p.v)}kg</b></div>`).join('')}</div>`:'<div class="empty"><b>아직 무게 기록이 없어요</b>운동을 마치면 여기에 쌓여요.</div>'}</div>
    <div class="card"><div class="spread"><h2>최근 운동</h2>${S.logs.length>3?`<button class="btn sm" id="hsOpen">전체 기록 ${S.logs.length}</button>`:''}</div>${S.logs.length?`<div class="list">${S.logs.slice(-8).reverse().map(l => `<button class="li" data-day="${l.date}"><div class="grow"><b>${esc(l.name)}</b><small>${fmtDay(l.date)} · ${l.dur}분 · ${l.type==='sport'?esc(l.sub||''):num(l.vol)+'kg'}</small></div></button>`).join('')}</div>`:'<div class="empty"><b>아직 기록이 없어요</b></div>'}</div>
  </div><div>
    ${lgCardHtml()}
    ${loadCardHtml()}
    ${yrCardHtml()}${lifeCardHtml()}${ltrCardHtml()}
    ${goalsCardHtml()}${prTlCardHtml()}
    ${levelCardHtml()}${ffCardHtml()}${mgrCardHtml()}${ratioCardHtml()}${b3CardHtml()}${rrCardHtml()}${amLogCardHtml()}
    ${fitCardHtml()}
    ${hngCardHtml()}
    ${cftCardHtml()}
    ${bcCardHtml()}
    ${flexCardHtml()}
    ${rhrCardHtml()}
    ${progCardHtml()}
    ${plateauCardHtml()}
    ${whmCardHtml()}
    ${weekSetsCardHtml()}
    ${lpCardHtml()}${mvbCardHtml()}${injCardHtml()}${rcvCardHtml()}
    ${streakCardHtml()}
    ${condCardHtml()}
    ${moodCardHtml()}${gnCardHtml()}
    ${dropCardHtml()}
    ${hourCardHtml()}
    ${sleepCardHtml()}
    ${formCardHtml()}
    <div class="card nb-card"><h2>배지 ${tip('운동 기록으로 저절로 받아요. 회색 배지 아래 막대는 지금까지 얼마나 왔는지예요.')}</h2><div id="nbBody">${window.NookBadges?NookBadges.html('gym.badges', GYM_BADGES):''}</div></div>
    <div class="card"><div class="spread"><h2>랭킹 ${tip('게임방과 같은 누크 공용 랭킹판이에요. 한 사람의 가장 높은 기록만 보여요. 운동량은 직접 적은 값이라 너무 큰 값은 운영자가 숨겨요.')}</h2><button class="btn sm" id="rkUp">${ico('upload')}내 기록 올리기</button></div>
      <div class="seg" id="rkSeg">${[['vol','주간 운동량'],['min','주간 운동 시간'],['form','바른 자세 횟수'],['days','이번 달 운동한 날']].map(([k,n]) => `<button data-r="${k}" class="${S.rankBoard===k?'on':''}">${n}</button>`).join('')}</div>
      <div id="rkBody" style="margin-top:12px"><p class="sub">불러오는 중이에요</p></div>
      <label class="chip ${settings.autoRank?'on':''}" id="autoRk" style="margin-top:12px" data-tip="로그인했을 때 운동을 마치면 이번 주 합계를 자동으로 올려요."><span>운동 마치면 자동으로 올리기</span></label></div>
  </div></div>`;
  try{ recNav(v); }catch(e){}
  $$('[data-day]',v).forEach(b => b.onclick = () => dayDetail(b.dataset.day));
  $$('#rkSeg button',v).forEach(b => b.onclick = () => { S.rankBoard=b.dataset.r; renderRecord(); });
  $('#autoRk',v).onclick = () => { settings.autoRank=!settings.autoRank; saveSettings(); renderRecord(); };
  $('#rkUp',v).onclick = async () => { const u=await sbUser(); if(!u){ toast('랭킹은 로그인하고 올릴 수 있어요'); return sbLogin(); } try{ await submitRank(); toast('이번 주 기록을 올렸어요'); loadBoard(); } catch(e){ toast(e.message); } };
  loadBoard(); lgLoad();
  $('#mShare',v) && ($('#mShare',v).onclick = () => shareText(monthShareText()));
  $('#mImg',v) && ($('#mImg',v).onclick = monthImage);
  $$('[data-fgo]',v).forEach(b => b.onclick = () => followMove(b.dataset.fgo, null, {}));
  $$('.gy-card [data-yd]',v).forEach(r => r.addEventListener('click', () => dayDetail(r.dataset.yd)));
  const gw=$('.gy-wrap',v); if(gw) gw.scrollLeft=gw.scrollWidth;
  $$('.gl-card [data-move]',v).forEach(b => b.onclick = () => openMove(b.dataset.move));
  $$('.dz-card [data-move],.rr-card [data-move],.yr-card [data-move],.mvb-card [data-move]',v).forEach(b => b.onclick = () => openMove(b.dataset.move));
  $$('.ws-card [data-move]',v).forEach(b => b.onclick = () => openMove(b.dataset.move));
  $$('.plat-card [data-move]',v).forEach(b => b.onclick = () => openMove(b.dataset.move));
  bindFlex(v); bindRhr(v); bindFit(v);
  $$('.pg-card [data-move]',v).forEach(b => b.onclick = () => openMove(b.dataset.move));
  $$('[data-dl]',v).forEach(b => b.onclick = () => { const d=LS.get('deload',{}); d[b.dataset.dl]=addDays(today(), 6); LS.set('deload', d); toast('일주일 동안 추천 무게를 10% 낮출게요'); renderRecord(); });
  $$('[data-dlx]',v).forEach(b => b.onclick = () => { const d=LS.get('deload',{}); delete d[b.dataset.dlx]; LS.set('deload', d); renderRecord(); });
}
const boardKey = k => k==='days' ? `month:${today().slice(0,7)}:days` : `week:${isoWeek(today())}:${k}`;
const boardUnit = {vol:'kg', min:'분', form:'회', days:'일'};
async function loadBoard(){
  const body=$('#rkBody'); if(!body) return;
  if(!sbOn()){ body.innerHTML='<div class="empty"><b>랭킹을 준비하고 있어요</b></div>'; return; }
  try {
    const u=await sbUser(), rows=await sbReq(`/rest/v1/game_best?select=user_id,nickname,score,created_at&game=eq.gym&board=eq.${encodeURIComponent(boardKey(S.rankBoard))}&order=score.desc,created_at.asc&limit=50`, {auth:false});
    if(!rows.length){ body.innerHTML='<div class="empty"><b>아직 올라온 기록이 없어요</b>첫 번째로 올려 보세요.</div>'; return; }
    body.innerHTML = `<div class="list">${rows.map((r,i) => `<div class="li ${u&&r.user_id===u.id?'me':''}"><span class="rankno ${i<3?'tp':''}">${i+1}</span><div class="grow"><b>${esc(r.nickname)}</b></div><b>${num(r.score)}${boardUnit[S.rankBoard]}</b></div>`).join('')}</div>`;
  } catch(e){ body.innerHTML=`<div class="empty"><b>${esc(e instanceof TypeError?'랭킹을 불러오지 못했어요':e.message)}</b>${e instanceof TypeError?'인터넷 연결을 확인하고 다시 열어 주세요.':''}</div>`; }
}

/* ---------- 주간 리그 · 연속 기록 ----------
   리그 점수 = 운동 시간(분) + 카메라가 센 바른 자세 횟수 × 0.5 + 운동한 날 × 10. 무거운 무게보다 꾸준함이 이기게 했어요.
   단계 5개. 같은 단계 사람들을 주마다 섞어 30명씩 한 조, 위 5명 올라가고 아래 5명 내려가요(조가 10명 이상일 때만).
   새 표 없이 game_scores(game='gym', board 'weeklg:YYYY-WW:t<단계>')를 써요. 단계는 이 기기에 저장해요. */
const LG_TIERS = ['브론즈','실버','골드','플래티넘','다이아'];
const LG_GROUP = 30, LG_UP = 5, LG_DOWN = 5;
function lgState(){ return Object.assign({tier:0, best:0, hist:[], seen:''}, LS.get('league', {})); }
function lgSave(s){ LS.set('league', s); }
function lgScoreOf(s=today()){ const st=weekStats(s), ws=weekStart(s), we=addDays(ws, 6);
  const cam=S.cam.filter(c => c.date>=ws && c.date<=we).reduce((a,c) => a+(c.pts||0), 0);
  return Math.round(st.min + cam*0.5 + st.days*10); }
const lgBoard = (wk, t) => `weeklg:${wk}:t${t}`; // week로 시작하면 라운지 순위 소식이 따로 생기지 않아요
function lgHash(str){ let h=2166136261; for(let i=0;i<str.length;i++){ h^=str.charCodeAt(i); h=Math.imul(h, 16777619); } return h>>>0; }
function lgGroup(rows, uid, wk){ // 같은 단계 안에서 주마다 섞어 30명씩
  const sorted=[...rows].sort((a,b) => lgHash(a.user_id+wk)-lgHash(b.user_id+wk) || (a.user_id<b.user_id?-1:1));
  const i=sorted.findIndex(r => r.user_id===uid); if(i<0) return {rows:[], idx:-1};
  const g=Math.floor(i/LG_GROUP), n=Math.ceil(sorted.length/LG_GROUP);
  let from=g*LG_GROUP, to=Math.min(sorted.length, from+LG_GROUP);
  if(g===n-1 && n>1 && to-from<10){ from=(g-1)*LG_GROUP; } // 마지막 조가 너무 작으면 앞 조와 합쳐요
  const grp=sorted.slice(from, to).sort((a,b) => b.score-a.score || (a.created_at<b.created_at?-1:1));
  return {rows:grp, idx:grp.findIndex(r => r.user_id===uid)};
}
async function lgFetch(wk, t){ return sbReq(`/rest/v1/game_best?select=user_id,nickname,score,created_at&game=eq.gym&board=eq.${encodeURIComponent(lgBoard(wk, t))}&order=score.desc,created_at.asc&limit=1000`, {auth:false}); }
// 지난주 결과로 단계 오르내리기(주마다 한 번)
async function lgSettle(){ const s=lgState(), wk=isoWeek(today()), prev=isoWeek(addDays(weekStart(today()), -1));
  if(s.seen===wk || !sbOn()) return s; const u=await sbUser(); if(!u) return s;
  if(s.joined===prev){ try{ const rows=await lgFetch(prev, s.tier), g=lgGroup(rows, u.id, prev);
      if(g.idx>=0){ const n=g.rows.length, rank=g.idx+1; let move=0;
        if(rank<=LG_UP && s.tier<LG_TIERS.length-1 && n>=2) move=1; else if(n>=10 && rank>n-LG_DOWN && s.tier>0) move=-1;
        s.hist=[{wk:prev, tier:s.tier, rank, n, move}, ...(s.hist||[])].slice(0,12); s.tier+=move; s.last={wk:prev, rank, n, move}; } }
    catch(e){ return s; } }
  s.seen=wk; lgSave(s); return s; }
function lgRow(u){ const sc=lgScoreOf(); if(sc<=0) return null; const s=lgState(); s.joined=isoWeek(today()); s.best=Math.max(s.best||0, sc); lgSave(s);
  return {game:'gym', board:lgBoard(isoWeek(today()), s.tier), nickname:nickOf(u), score:Math.min(sc, 5000), detail:{tier:s.tier}}; }
function lgLeft(){ const end=parseYmd(addDays(weekStart(today()), 7)), ms=end-Date.now(), d=Math.floor(ms/864e5), h=Math.floor(ms%864e5/36e5); return d?`${d}일 ${h}시간 남음`:`${Math.max(0,h)}시간 남음`; }
function lgCardHtml(){ const s=lgState(), sc=lgScoreOf();
  const last=s.last&&s.last.wk===isoWeek(addDays(weekStart(today()), -1))?s.last:null;
  return `<div class="card lg-card" id="lgCard"><div class="spread"><h2>주간 리그 ${tip('리그 점수 = 운동 시간(분) + 카메라가 센 바른 자세 횟수 × 0.5 + 운동한 날 × 10이에요. 같은 단계 사람들과 30명씩 한 조가 돼서, 일요일 밤에 위 5명은 한 단계 올라가고 아래 5명은 내려가요. 무거운 무게보다 꾸준히 한 사람이 이겨요.')}</h2><span class="tag acc">${esc(LG_TIERS[s.tier])}</span></div>
    <div class="lg-tiers">${LG_TIERS.map((n,i) => `<span class="${i===s.tier?'on':i<s.tier?'past':''}">${n}</span>`).join('')}</div>
    ${last?`<p class="small lg-last">지난주 ${last.n}명 중 ${last.rank}위 · ${last.move>0?`<b class="up">${esc(LG_TIERS[s.tier])}로 올라갔어요</b>`:last.move<0?`<b class="down">${esc(LG_TIERS[s.tier])}로 내려왔어요</b>`:'단계 그대로예요'}</p>`:''}
    <div class="stats"><div class="stat"><small>이번 주 점수</small><b>${num(sc)}<em>점</em></b></div><div class="stat"><small>조 순위</small><b id="lgRank">-</b></div><div class="stat"><small>마감</small><b style="font-size:15px">${lgLeft()}</b></div></div>
    <div id="lgBody" style="margin-top:10px"><p class="sub">조를 불러오는 중이에요</p></div></div>`; }
async function lgLoad(){ const body=$('#lgBody'); if(!body) return;
  if(!sbOn()){ body.innerHTML='<p class="sub">랭킹을 준비하고 있어요</p>'; return; }
  const u=await sbUser(); if(!u){ body.innerHTML=`<p class="sub">로그인하면 같은 단계 30명과 한 주씩 겨뤄요.</p><button class="btn sm primary" id="lgLogin">구글로 로그인</button>`; $('#lgLogin').onclick=sbLogin; return; }
  try{ const seen0=lgState().seen; await lgSettle(); if(lgState().seen!==seen0 && $('#lgCard')){ $('#lgCard').outerHTML=lgCardHtml(); return lgLoad(); }
    const s=lgState(), wk=isoWeek(today()); const rows=await lgFetch(wk, s.tier), g=lgGroup(rows, u.id, wk);
    if(g.idx<0){ body.innerHTML=`<p class="sub">이번 주는 아직 리그에 오르지 않았어요. 운동을 마치면 저절로 올라가요.</p>${lgScoreOf()>0?'<button class="btn sm primary" id="lgJoin">지금 점수로 참가하기</button>':''}`; $('#lgJoin') && ($('#lgJoin').onclick=async () => { try{ await submitRank(); toast('리그에 참가했어요'); lgLoad(); }catch(e){ toast(e.message); } }); return; }
    const n=g.rows.length; try{ window.NookLink && NookLink.putWeek('gym', {wk, tier:LG_TIERS[s.tier], score:lgScoreOf(), rank:g.idx+1, n}); }catch(e){}
    $('#lgRank').innerHTML=`${g.idx+1}<em>/${n}</em>`;
    const keep=i => n<=14 || i<LG_UP || Math.abs(i-g.idx)<=2 || i>=n-LG_DOWN; let gap=false;
    body.innerHTML=`<div class="list lg-list">${g.rows.map((r,i) => { if(!keep(i)){ if(gap) return ''; gap=true; return '<div class="li lg-gap"><small>⋯</small></div>'; } gap=false; const zone=i<LG_UP&&s.tier<LG_TIERS.length-1&&n>=2?'up':(n>=10&&i>=n-LG_DOWN&&s.tier>0?'down':''); return `<div class="li ${r.user_id===u.id?'me':''} ${zone}"><span class="rankno ${i<3?'tp':''}">${i+1}</span><div class="grow"><b>${esc(r.nickname)}</b>${zone==='up'?'<small>올라가는 자리</small>':zone==='down'?'<small>내려가는 자리</small>':''}</div><b>${num(r.score)}점</b></div>`; }).join('')}</div>${n<10?'<p class="small" style="margin-top:8px">조가 10명이 되기 전에는 내려가지 않아요.</p>':''}`;
  }catch(e){ body.innerHTML=`<p class="sub">${esc(e instanceof TypeError?'리그를 불러오지 못했어요':e.message)}</p>`; } }

// 연속 기록: 운동한 날을 이어 세요. 한 주(월~일)에 쉬는 날을 max(2, 7-계획한 날 수)번까지는 끊기지 않게 지켜 줘요. 오늘은 아직 안 했어도 끊기지 않아요.
const stRestAllow = () => Math.max(2, 7-(settings.days||[]).length);
function streakInfo(){ const did=new Set(S.logs.map(l => l.date)), t=today(), allow=stRestAllow(), AW=awyList(), off=x => AW.some(a => a.from<=x && x<=a.to);
  let n=0, d=t, restUsed={}, broke=false; const wkOf=x => weekStart(x), first=S.logs.reduce((a,l) => l.date<a?l.date:a, t);
  if(!did.has(t)) d=addDays(t, -1);
  for(let i=0;i<730;i++){ if(did.has(d)) n++; else if(off(d)){} else { const w=wkOf(d); restUsed[w]=(restUsed[w]||0)+1; if(restUsed[w]>allow){ broke=true; break; } } d=addDays(d, -1); if(d<first) break; }
  const tw=weekStart(t); let usedNow=0; for(let i=0;i<7;i++){ const x=addDays(tw,i); if(x>=t) break; if(!did.has(x) && !off(x)) usedNow++; }
  const s=lgState(); if(n>(s.bestStreak||0)){ s.bestStreak=n; lgSave(s); }
  try{ window.NookLink && NookLink.putWeek('gym', {wk:isoWeek(t), tier:LG_TIERS[s.tier], score:lgScoreOf(), streak:n}); }catch(e){}
  return {n, best:Math.max(n, s.bestStreak||0), allow, left:Math.max(0, allow-usedNow), doneToday:did.has(t)}; }
/* ---------- 이번 주 내 목표: 월요일마다 지난주 기록·계획으로 세 가지(운동한 날·운동 시간·세트)를 짜고, 채우면 누크 포인트(nook.home.v1 points, 연습실과 같은 곳) */
function wkgPoints(n){ try{ let h=JSON.parse(localStorage.getItem('nook.home.v1')||'null'); if(!h||typeof h!=='object') h={v:1,rooms:[],points:0}; h.points=(+h.points||0)+n; h.updated=Date.now(); localStorage.setItem('nook.home.v1', JSON.stringify(h)); }catch(e){} }
function wkgSets(L){ return L.filter(l => l.type!=='sport' && l.type!=='test').reduce((a,l) => a+(l.items||[]).reduce((b,it) => b+(it.sets||[]).filter(x => x.done!==false && (x.reps||x.kg)).length, 0), 0); }
function wkgPlan(wk){ const lw=addDays(today(),-7), L=weekLogs(lw), pd=new Set(L.map(l => l.date)).size, pm=L.reduce((a,l) => a+(l.dur||0),0), ps=wkgSets(L), plan=settings.days.length||3;
  const days=Math.min(7, Math.max(2, Math.min(plan, pd+1) || plan)), min=Math.min(900, Math.max(40, Math.round(Math.max(pm*1.1, days*(settings.minutes||45)*.7)/10)*10)), sets=Math.min(200, Math.max(12, Math.round(Math.max(ps*1.1, days*10)/5)*5));
  return {wk, goals:[{id:'days',target:days},{id:'min',target:min},{id:'sets',target:sets}], claimed:{}, bonus:false}; }
function wkgState(){ const wk=isoWeek(today()); let st=LS.get('wkgoals', null); if(!st || st.wk!==wk){ st=wkgPlan(wk); LS.set('wkgoals', st); } return st; }
function wkgProg(g){ const L=weekLogs(today()); return g.id==='days' ? new Set(L.map(l => l.date)).size : g.id==='min' ? L.reduce((a,l) => a+(l.dur||0),0) : wkgSets(L); }
const WKG_N={days:['일','운동한 날'], min:['분','운동 시간'], sets:['세트','마친 세트']};
function wkgCardHtml(){ const st=wkgState(); let got=0;
  const rows=st.goals.map(g => { const v=wkgProg(g), ok=v>=g.target; if(ok && !st.claimed[g.id]){ st.claimed[g.id]=1; wkgPoints(10); got+=10; }
    const [u,n]=WKG_N[g.id]; return `<div class="wkg-r ${ok?'ok':''}"><span class="wkg-ic">${ok?ico('check'):u}</span><div class="grow"><b>${n} ${g.target}${u}</b><div class="bar"><i style="width:${Math.min(100, v/g.target*100).toFixed(0)}%"></i></div><small>${ok?'채웠어요 · 포인트 +10':`${num(v)}/${num(g.target)}${u} · ${num(g.target-v)}${u} 남음`}</small></div></div>`; }).join('');
  const all=st.goals.every(g => st.claimed[g.id]); if(all && !st.bonus){ st.bonus=true; wkgPoints(20); got+=20; LS.set('wkgWeeks', (LS.get('wkgWeeks',0)||0)+1); }
  LS.set('wkgoals', st); if(got) setTimeout(() => toast(all&&got>=20?`이번 주 목표를 모두 채웠어요! 누크 포인트 +${got}`:`목표를 채웠어요! 누크 포인트 +${got}`), 400);
  const wks=LS.get('wkgWeeks',0)||0, left=7-((new Date().getDay()+6)%7);
  return `<div class="card wkg-card"><div class="spread"><h2>이번 주 내 목표 ${tip('월요일마다 지난주 기록과 운동 계획을 보고 조금 넘는 목표를 세 가지 짜요. 하나 채울 때마다 누크 포인트 10, 모두 채우면 20을 더 받아요(꾸미기 소품에 써요).')}</h2><span class="small muted">${all?'모두 채웠어요 · 보너스 +20':`${left}일 남음`}${wks?` · 완주 ${wks}주`:''}</span></div>${rows}</div>`; }
window.wkgState=wkgState;
function streakCardHtml(){ const k=streakInfo();
  return `<div class="card st-card"><div class="spread"><h2>연속 기록 ${tip(`운동한 날을 이어 세요. 한 주에 ${k.allow}번까지는 쉬어도 끊기지 않아요(계획한 날 수에 맞췄어요). 오늘 아직 안 했어도 끊기지 않아요.`)}</h2>${k.doneToday?`<span class="tag ok">${ico('check')}오늘 완료</span>`:''}</div>
    <div class="st-row"><div class="st-big">${ico('flame')}<b>${k.n}</b><span>일</span></div><div class="grow"><div class="st-shield">${Array.from({length:k.allow}, (_,i) => `<i class="${i<k.left?'on':''}"></i>`).join('')}</div><small>이번 주 쉬는 날 보호 ${k.left}/${k.allow}번 남음 · 최고 ${k.best}일</small></div></div></div>`; }

/* ---------- 이달의 기록: 이번 달 합계·지난달 비교·이달 최고 기록·리그 흐름 (기기 안 기록만) ---------- */
function monthStats(ym, upto){ const inM=d => d.slice(0,7)===ym && (!upto || +d.slice(8,10)<=upto); const L=S.logs.filter(l => inM(l.date)), cam=S.cam.filter(c => inM(c.date));
  return {n:L.length, days:new Set(L.map(l => l.date)).size, min:L.reduce((a,l) => a+(l.dur||0), 0), vol:L.reduce((a,l) => a+(l.vol||0), 0), kcal:L.reduce((a,l) => a+(l.kcal||0), 0), good:cam.reduce((a,c) => a+(c.good||0), 0)}; }
function monthPRs(ym){ const best={}, before={}; S.logs.forEach(l => l.items.forEach(it => { const e=EXK[it.k]; if(!e||!e.w) return; it.sets.forEach(x => { const v=e1rm(+x.kg||0, +x.reps||0); if(!(+x.kg>0)) return; const tgt=l.date.slice(0,7)===ym?best:(l.date.slice(0,7)<ym?before:null); if(tgt && (!tgt[it.k]||v>tgt[it.k])) tgt[it.k]=v; }); }));
  return Object.keys(best).filter(k => !before[k] || best[k]>before[k]).map(k => ({k, v:Math.round(best[k]), up:before[k]?Math.round(best[k]-before[k]):null})).sort((a,b) => b.v-a.v).slice(0,4); }
function monthCardHtml(){ const t=today(), ym=t.slice(0,7), d=parseYmd(t); const pd=new Date(d.getFullYear(), d.getMonth()-1, 1), pym=`${pd.getFullYear()}-${pad(pd.getMonth()+1)}`;
  const m=monthStats(ym), p=monthStats(pym, d.getDate()), prs=monthPRs(ym), hist=(lgState().hist||[]).slice(0,4).reverse(), k=streakInfo();
  const diff=(a,b,u) => b? `<em class="${a>=b?'up':'down'}">${a>=b?'+':''}${num(a-b)}${u}</em>`:'';
  return `<div class="card mo-card"><div class="spread"><h2>${d.getMonth()+1}월 기록 ${tip('이번 달 합계와 지난달 같은 기간(1일~오늘 날짜) 비교예요. 이달 최고 기록은 지난달까지보다 좋아진 동작만 보여요.')}</h2><div class="row" style="gap:6px"><button class="btn sm" id="mImg">이미지로 저장</button><button class="btn sm" id="mShare">${ico('share')}공유</button></div></div>
    <div class="stats"><div class="stat"><small>운동한 날</small><b>${m.days}<em>일</em></b>${diff(m.days,p.days,'일')}</div><div class="stat"><small>시간</small><b>${num(m.min)}<em>분</em></b>${diff(m.min,p.min,'분')}</div><div class="stat"><small>바른 자세</small><b>${num(m.good)}<em>회</em></b>${diff(m.good,p.good,'회')}</div><div class="stat"><small>최고 연속</small><b>${k.best}<em>일</em></b></div></div>
    ${prs.length?`<h3 class="mo-h">이달 최고 기록</h3><div class="list">${prs.map(x => `<div class="li"><div class="grow"><b>${esc(EXK[x.k].n)}</b><small>1회 최대 추정</small></div><b>${x.v}kg${x.up?` <em class="up">+${x.up}</em>`:' <em class="up">첫 기록</em>'}</b></div>`).join('')}</div>`:''}
    ${hist.length?`<h3 class="mo-h">리그 흐름</h3><div class="mo-lg">${hist.map(h => `<span class="${h.move>0?'up':h.move<0?'down':''}"><small>${h.wk.slice(5)}주</small><b>${esc(LG_TIERS[h.tier])}</b><small>${h.rank}/${h.n}위</small></span>`).join('')}</div>`:''}</div>`; }
async function monthImage(){ if(!window.NookShare) return toast('잠시 뒤 다시 눌러 주세요'); const t=today(), ym=t.slice(0,7), d=parseYmd(t);
  const pd=new Date(d.getFullYear(), d.getMonth()-1, 1), m=monthStats(ym), p=monthStats(`${pd.getFullYear()}-${pad(pd.getMonth()+1)}`, d.getDate()), k=streakInfo(), prs=monthPRs(ym), L=formTrend();
  const df=(a,b,u) => b?`${a>=b?'+':''}${num(a-b)}${u} (지난달 같은 기간)`:'';
  const rows=prs.length? prs.slice(0,3).map(x => [EXK[x.k].n, '1회 최대 추정', x.up?`${x.v}kg +${x.up}`:`${x.v}kg`]) : L.filter(x => x.up!=null).slice(0,3).map(x => [EXK[x.k].n, `자세 ${x.n}번 · 최고 ${x.best}점`, `${x.up>=0?'+':''}${x.up}점`]);
  const bars=[]; for(let i=5;i>=0;i--){ const q=new Date(d.getFullYear(), d.getMonth()-i, 1); bars.push([`${q.getMonth()+1}월`, monthStats(`${q.getFullYear()}-${pad(q.getMonth()+1)}`).min]); }
  try{ const r=await NookShare.save({room:'운동방', title:`${d.getMonth()+1}월 운동 기록`, sub:`${d.getFullYear()}년 ${d.getMonth()+1}월 1~${d.getDate()}일 · ${LG_TIERS[lgState().tier]} 리그`, file:`gym-${ym}`,
    stats:[['운동한 날', m.days+'일', df(m.days,p.days,'일')], ['운동 시간', num(m.min)+'분', df(m.min,p.min,'분')], ['바른 자세', num(m.good)+'회', df(m.good,p.good,'회')], ['최고 연속', k.best+'일', '']],
    rowsTitle: prs.length?'이달 최고 기록':'자세가 좋아진 동작', rows, barsTitle:'6달 운동 시간(분)', bars});
    if(r==='saved') toast('이미지를 저장했어요'); }catch(e){ toast(e.message); } }
function monthShareText(){ const ym=today().slice(0,7), m=monthStats(ym); return `${+ym.slice(5)}월 운동 기록: ${m.days}일, ${num(m.min)}분, 바른 자세 ${num(m.good)}회 · 블레스 누크 운동방`; }

/* ---------- 부위별 회복 지도: 최근 4일 기록의 세트 수를 날짜만큼 줄여 더해 부위마다 피로도(0~1). 앞·뒤 몸 그림에 색으로 ---------- */
const REC_G=['chest','back','shoulder','arm','core','legs','glute'];
function recovery(t=today()){ const f=Object.fromEntries(REC_G.map(g => [g, 0])), W=[1, .65, .35, .15];
  S.logs.forEach(l => { const d=Math.round((parseYmd(t)-parseYmd(l.date))/864e5); if(d<0||d>3) return;
    (l.items||[]).forEach(it => { const e=EXK[it.k]; if(!e) return; const n=(it.sets||[]).length*W[d]; const add=(g,m) => { if(g in f) f[g]+=n*m; };
      add(e.g, 1); if(e.p==='push'){ add('shoulder', .4); add('arm', .3); } if(e.p==='pull') add('arm', .4); if(['squat','hinge','lunge'].includes(e.p)){ add('glute', .6); add('legs', e.g==='glute'?.6:0); } if(e.p==='hinge') add('back', .3); }); });
  for(const g in f) f[g]=Math.min(1, f[g]/8);
  // 내가 알려 준 뻐근함(gym.sore {날짜:{부위:1 조금|2 많이}}): 오늘 그대로, 어제 것은 절반만
  const SO=LS.get('sore',{}), sd=SO[t]||{}, sy=SO[addDays(t,-1)]||{}; for(const g in f){ const v=Math.max(sd[g]===2?.85:sd[g]===1?.45:0, sy[g]===2?.4:sy[g]===1?.2:0); if(v>f[g]) f[g]=v; }
  return f; }
const soreToday = () => (LS.get('sore',{})[today()]||{});
const josa=(w,a,b) => { const c=w.charCodeAt(w.length-1)-0xAC00; return w+(c>=0&&c<11172&&c%28?a:b); };
function recColor(v){ return v>=.6?'var(--danger)':v>=.25?'var(--warn)':'var(--ok)'; }
function recBody(f, back){ const c=g => `fill="${recColor(f[g])}" fill-opacity="${(.22+f[g]*.6).toFixed(2)}" data-g="${g}"`;
  return `<svg viewBox="0 0 120 214" class="rec-body" aria-hidden="true"><circle cx="60" cy="22" r="14" class="rb-n"/>
    <circle cx="36" cy="58" r="11" ${c('shoulder')}/><circle cx="84" cy="58" r="11" ${c('shoulder')}/>
    <rect x="21" y="68" width="12" height="52" rx="6" ${c('arm')}/><rect x="87" y="68" width="12" height="52" rx="6" ${c('arm')}/>
    ${back?`<rect x="44" y="48" width="32" height="54" rx="9" ${c('back')}/><rect x="44" y="104" width="32" height="20" rx="8" ${c('glute')}/>`
      :`<rect x="44" y="48" width="32" height="26" rx="9" ${c('chest')}/><rect x="46" y="77" width="28" height="44" rx="8" ${c('core')}/>`}
    <rect x="44" y="127" width="14" height="80" rx="7" ${c('legs')}/><rect x="62" y="127" width="14" height="80" rx="7" ${c('legs')}/></svg>`; }
function recoveryCardHtml(plan){ const f=recovery(), any=Object.values(f).some(v => v>0);
  const tired=REC_G.filter(g => f[g]>=.6), fresh=REC_G.filter(g => f[g]<.25);
  try{ window.NookLink && NookLink.putWeek('gym', {rec:{d:today(), tired:tired.map(g => D.GROUPS[g]), fresh:fresh.map(g => D.GROUPS[g])}}); }catch(e){}
  const planG=[...new Set(((plan&&plan.items)||[]).map(x => EXK[x.k] && EXK[x.k].g))].filter(g => tired.includes(g));
  const msg=!any?'최근 4일 기록이 없어서 모든 부위가 개운해요. 오늘 짜 둔 운동을 마음껏 해 보세요.'
    : planG.length?`오늘 짜 둔 ${planG.map(g => D.GROUPS[g]).join('·')} 운동은 아직 피로가 남아 있어요. 무게를 조금 낮추거나 마지막 세트를 줄여 보세요.`
    : tired.length?`${josa(tired.map(g => D.GROUPS[g]).join('·'),'은','는')} 쉬어 가는 중이에요. ${fresh.length?`${josa(fresh.slice(0,3).map(g => D.GROUPS[g]).join('·'),'은','는')} 개운해요.`:''}`
    : `모든 부위가 괜찮아요. ${fresh.length?`특히 ${josa(fresh.slice(0,3).map(g => D.GROUPS[g]).join('·'),'이','가')} 개운해요.`:''}`;
  return `<div class="card rec-card"><h2>부위별 회복 ${tip('최근 4일 동안 마친 세트를 부위마다 더했어요. 어제 한 세트는 오늘의 65%, 사흘 전은 15%만 셉니다. 빨강은 쉬어 가요, 주황은 회복 중, 초록은 개운해요.')}</h2>
    <div class="rec-wrap"><figure>${recBody(f,false)}<figcaption>앞</figcaption></figure><figure>${recBody(f,true)}<figcaption>뒤</figcaption></figure>
      <ul class="rec-list" role="none">${REC_G.map(g => `<li data-rg="${g}" role="button" tabindex="0" aria-label="${D.GROUPS[g]} 운동 고르기"><i style="background:${recColor(f[g])};opacity:${(.35+f[g]*.65).toFixed(2)}"></i>${D.GROUPS[g]}<b>${f[g]>=.6?'쉬어 가요':f[g]>=.25?'회복 중':'개운해요'}</b></li>`).join('')}</ul></div>
    <p class="small rec-msg">${esc(msg)}</p>${soreHtml()}<p class="small muted rec-hint">부위를 누르면 그 부위 짧은 운동을 바로 시작할 수 있어요.</p></div>`; }
function soreHtml(){ const so=soreToday(), n=Object.keys(so).length;
  return `<div class="sore"><span class="small muted">뻐근한 곳 ${tip('근육이 뻐근하거나 당기는 곳을 눌러 알려 주세요. 한 번 누르면 조금, 두 번 누르면 많이, 세 번이면 지워요. 회복 지도와 오늘 추천 무게에 반영되고, 어제 알려 준 것은 오늘 절반만 셉니다.')}</span><div class="chips">${REC_G.map(g => `<button class="chip ${so[g]?'on':''} ${so[g]===2?'sore2':''}" data-sore="${g}">${D.GROUPS[g]}${so[g]===2?' 많이':so[g]?' 조금':''}</button>`).join('')}</div>${n?`<p class="small muted" style="margin:6px 0 0">알려 준 곳은 회복 지도에 빨강·주황으로 반영돼요.${Object.values(so).includes(2)?' 많이 뻐근한 부위 동작은 추천 무게를 10% 낮췄어요.':''}</p>`:''}</div>`; }
/* ---------- 바깥 운동 날씨: Open-Meteo(키 없음) 날씨·미세먼지로 지금 바깥 운동 괜찮은지, 12시간 안 가장 좋은 시간. gym.wx {loc{la,lo,n},at,d} ---------- */
const WX_CITY=[['서울',37.57,126.98],['부산',35.18,129.08],['인천',37.46,126.71],['대구',35.87,128.6],['대전',36.35,127.38],['광주',35.16,126.85],['울산',35.54,129.31],['제주',33.5,126.53]];
let wxBusy=false;
const WX_CODE=c => c==null?'':c===0?'맑음':c<=2?'구름 조금':c===3?'흐림':c<=48?'안개':c<=57?'이슬비':c<=67?'비':c<=77?'눈':c<=82?'소나기':c<=86?'눈 소나기':'뇌우';
const wxPmLv=(pm10,pm25) => { const a=pm10==null?0:pm10<=30?0:pm10<=80?1:pm10<=150?2:3, b=pm25==null?0:pm25<=15?0:pm25<=35?1:pm25<=75?2:3; return Math.max(a,b); };
const WX_PM=['좋음','보통','나쁨','매우 나쁨'];
function wxJudge(d){ const c=d.cur||{}, r=[]; let lv=0; const up=(n,t) => { lv=Math.max(lv,n); r.push(t); };
  const at=c.apparent_temperature, code=c.weather_code, pm=wxPmLv(d.pm10,d.pm25);
  if((c.precipitation||0)>0.2 || (code>=51 && code<=99)) up(2, `${WX_CODE(code)} 와요`);
  if(at!=null){ if(at<=-12) up(2,`체감 ${Math.round(at)}°로 아주 추워요`); else if(at<=-3) up(1,`체감 ${Math.round(at)}°라 몸을 충분히 데우고 나가요`); else if(at>=35) up(2,`체감 ${Math.round(at)}°로 너무 더워요`); else if(at>=31) up(1,`체감 ${Math.round(at)}°라 물을 자주 마셔요`); }
  if((c.wind_speed_10m||0)>=10) up(1, `바람이 초속 ${Math.round(c.wind_speed_10m)}m로 세요`);
  if(pm>=2) up(2, `미세먼지 ${WX_PM[pm]}`); else if(pm===1 && (d.pm25||0)>25) up(1, '미세먼지 보통(조금 높은 편)');
  if((d.uv||0)>=8) up(1, `자외선 ${Math.round(d.uv)}(매우 높음), 그늘·선크림`);
  return {lv, r}; }
function wxBest(d){ const H=d.hours||[]; let best=null;
  H.forEach(h => { if(h.at==null) return; const hr=+h.t.slice(11,13); if(hr<6 || hr>21) return; const pm=wxPmLv(h.pm10,h.pm25);
    const sc=100-Math.abs(h.at-15)*2.2-(h.pp||0)*.6-pm*25; if(pm>=2 || (h.pp||0)>=60) return; if(!best || sc>best.sc) best={...h, sc, pm}; });
  return best; }
function wxHourName(t){ const d=t.slice(0,10), h=+t.slice(11,13); return `${d===today()?'오늘':'내일'} ${h<12?'오전':'오후'} ${h%12||12}시`; }
async function wxFetch(force){ const W=LS.get('wx',{}); if(!W.loc || wxBusy) return; if(!force && W.d && Date.now()-W.at<30*60e3) return;
  wxBusy=true; const {la,lo}=W.loc, q=`latitude=${la.toFixed(2)}&longitude=${lo.toFixed(2)}&timezone=auto&forecast_days=2`;
  try{ const f=await fetch(`https://api.open-meteo.com/v1/forecast?${q}&wind_speed_unit=ms&current=temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&hourly=apparent_temperature,precipitation_probability,uv_index`).then(r => r.ok?r.json():Promise.reject(r.status));
    let a=null; try{ a=await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?${q}&hourly=pm10,pm2_5`).then(r => r.ok?r.json():null); }catch(e){}
    const cur=f.current||{}, ht=(f.hourly&&f.hourly.time)||[], key=(cur.time||'').slice(0,13), i0=Math.max(0, ht.findIndex(t => t.slice(0,13)===key));
    const ai=a&&a.hourly?a.hourly.time.findIndex(t => t.slice(0,13)===key):-1, aq=(k,i) => a&&a.hourly&&a.hourly[k]&&i>=0?a.hourly[k][i]:null;
    const hours=ht.slice(i0, i0+13).map((t,j) => ({t, at:f.hourly.apparent_temperature[i0+j], pp:f.hourly.precipitation_probability?f.hourly.precipitation_probability[i0+j]:0, pm10:aq('pm10', ai>=0?ai+j:-1), pm25:aq('pm2_5', ai>=0?ai+j:-1)}));
    W.d={cur, uv:f.hourly.uv_index?f.hourly.uv_index[i0]:null, pm10:aq('pm10',ai), pm25:aq('pm2_5',ai), hours}; W.at=Date.now(); W.err=0; LS.set('wx', W);
  }catch(e){ W.err=Date.now(); LS.set('wx', W); }
  wxBusy=false; const b=document.getElementById('wxBody'); if(b) b.innerHTML=wxInner(); }
function wxInner(){ const W=LS.get('wx',{});
  if(!W.loc) return `<p class="small" style="margin:6px 0 8px">지금 바깥에서 뛰거나 걸어도 괜찮은지 날씨·체감 온도·미세먼지·자외선으로 알려 줘요. 위치는 이 기기에만 저장해요.</p>
    <button class="btn sm primary" data-wx="geo">${ico('sun')}내 위치로 보기</button><div class="chips" style="margin-top:8px">${WX_CITY.map((c,i) => `<button class="chip" data-wxc="${i}">${c[0]}</button>`).join('')}</div>`;
  if(!W.d) return `<p class="small muted" style="margin:8px 0">${W.err?'날씨를 못 불러왔어요. 인터넷 연결을 확인해 주세요.':'날씨를 불러오는 중이에요…'}</p>${W.err?'<button class="btn sm" data-wx="re">다시 불러오기</button>':''}`;
  const d=W.d, c=d.cur, j=wxJudge(d), bt=wxBest(d), pm=wxPmLv(d.pm10,d.pm25), age=Math.round((Date.now()-W.at)/60e3);
  const head=[['바깥 운동하기 좋아요','ok'],['나가도 되지만 조심해요','warn'],['오늘은 실내 운동을 추천해요','bad']][j.lv];
  return `<div class="wx-top ${head[1]}"><b>${head[0]}</b><span>${esc(W.loc.n||'내 위치')} · ${WX_CODE(c.weather_code)} ${c.temperature_2m!=null?Math.round(c.temperature_2m)+'°':''}</span></div>
    <div class="wx-g"><span><small>체감</small><b>${c.apparent_temperature!=null?Math.round(c.apparent_temperature)+'°':'-'}</b></span><span><small>바람</small><b>${c.wind_speed_10m!=null?Math.round(c.wind_speed_10m)+'m/s':'-'}</b></span><span><small>미세먼지</small><b class="pm${pm}">${d.pm10==null&&d.pm25==null?'-':WX_PM[pm]}</b></span><span><small>자외선</small><b>${d.uv!=null?Math.round(d.uv):'-'}</b></span></div>
    ${j.r.length?`<p class="small" style="margin:8px 0 4px">${j.r.map(esc).join(' · ')}</p>`:''}
    ${bt?`<p class="small wx-best">${ico('timer')} 12시간 안 가장 좋은 때: <b>${wxHourName(bt.t)}</b> (체감 ${Math.round(bt.at)}°, 비 ${bt.pp||0}%${bt.pm10!=null||bt.pm25!=null?`, 미세먼지 ${WX_PM[bt.pm]}`:''})</p>`:''}
    <div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap">${j.lv<2?`<button class="btn sm primary" data-wx="run">${ico('play')}바깥에서 GPS 달리기</button>`:`<span class="small muted">오늘 짜 둔 운동이나 몸 풀기 코스를 실내에서 해 보세요.</span>`}<button class="btn sm ghost" data-wx="re" data-tip="지금 날씨로 다시 불러와요.">${ico('swap')}${age<1?'방금':age+'분 전'}</button><button class="btn sm ghost" data-wx="loc">위치 바꾸기</button></div>`; }
/* ---------- 운동 가방 챙기기: 오늘 계획(헬스장·종목·바벨·긴 운동)과 날씨로 챙길 것 목록, 체크는 그날만. gym.bag {cust:[{id,n}],chk:{날짜:[id]},full:{날짜:1},skip:{날짜:1}} ---------- */
const BAG_GYM=[['g:shoe','실내 운동화'],['g:towel','수건'],['g:bottle','물병'],['g:wear','운동복·여벌 옷'],['g:lock','락커 열쇠·자물쇠'],['g:ear','이어폰']];
const BAG_SP={run:[['run:shoe','러닝화'],['run:belt','러닝 벨트·폰 밴드'],['run:cap','모자']],swim:[['swim:suit','수영복'],['swim:gog','수경'],['swim:cap','수모'],['swim:wash','샤워용품']],golf:[['golf:glove','골프 장갑'],['golf:ball','공·티'],['golf:shoe','골프화']],
  tennis:[['ten:rk','라켓'],['ten:ball','공'],['ten:shoe','테니스화']],badminton:[['bad:rk','라켓'],['bad:sh','셔틀콕'],['bad:shoe','실내화']],pingpong:[['pp:rk','라켓'],['pp:ball','공'],['pp:shoe','실내화']],
  climb:[['cl:shoe','암벽화'],['cl:chalk','초크']],boxing:[['bx:wrap','핸드랩'],['bx:glove','글러브'],['bx:rope','줄넘기']],baseball:[['bb:glove','배팅 장갑'],['bb:bat','배트']]};
let BAG_ARGS=null;
function bagItems(plan, type, tsp){ const L=[]; const add=(id,n,w) => { if(!L.some(x => x.id===id)) L.push({id,n,w}); };
  if(type && settings.tier===3) BAG_GYM.forEach(([id,n]) => add(id,n,'헬스장'));
  (tsp||[]).forEach(k => { (BAG_SP[k]||[]).forEach(([id,n]) => add('s:'+id,n,(SPK[k]&&SPK[k].n)||'종목')); add('g:bottle','물병',(SPK[k]&&SPK[k].n)||'종목'); add('g:towel','수건',(SPK[k]&&SPK[k].n)||'종목'); });
  const items=(type&&plan&&plan.items)||[];
  if(settings.tier===3 && items.some(x => BAR_MOVES.has(x.k))) add('p:chalk','초크·스트랩(있으면)','바벨 운동');
  if(type && plan && plan.min>=60) add('p:snack','간식(바나나 등)',`${plan.min}분 운동`);
  const W=LS.get('wx',{}), d=W.d; if(d && Date.now()-W.at<6*3600e3 && (settings.tier===3 || (tsp||[]).length)){ const H=d.hours||[], pp=Math.max(0,...H.map(h => h.pp||0)), at=d.cur&&d.cur.apparent_temperature;
    if(pp>=50 || ((d.cur||{}).precipitation||0)>0.2) add('w:umb','우산',`비 ${pp}%`);
    if((d.uv||0)>=6 && (tsp||[]).some(k => /run|golf|tennis|baseball/.test(k))) add('w:sun','선크림',`자외선 ${Math.round(d.uv)}`);
    if(at!=null && at<=3) add('w:warm','장갑·넥워머',`체감 ${Math.round(at)}°`); if(at!=null && at>=28) add('w:water','여분 물',`체감 ${Math.round(at)}°`); }
  const B=LS.get('bag',{}); if(L.length) (B.cust||[]).forEach(c => add(c.id,c.n,'내가 넣음'));
  return L; }
function bagInner(){ const a=BAG_ARGS; if(!a) return ''; const L=bagItems(a.plan,a.type,a.tsp), B=LS.get('bag',{}), t=today(), on=new Set((B.chk||{})[t]||[]), got=L.filter(x => on.has(x.id)).length;
  const all=L.length && got===L.length;
  return `<div class="spread"><h2>운동 가방 챙기기 ${tip('오늘 계획(헬스장 가는 날·종목 연습·바벨 운동·긴 운동)과 날씨(비·자외선·추위·더위)를 보고 챙길 것을 골라 줘요. 체크는 오늘만 남고 내일은 새로 시작해요. 아래 칸에 늘 챙기는 것을 넣어 둘 수 있어요.')}</h2><span class="small ${all?'':'muted'}" style="${all?'color:var(--ok);font-weight:600':''}">${all?'다 챙겼어요 ✓':`${got}/${L.length}`}</span></div>
    <div class="bag-list">${L.map(x => `<button class="bag-it ${on.has(x.id)?'on':''}" data-bag="${x.id}" aria-pressed="${on.has(x.id)}"><span class="bx">${on.has(x.id)?'✓':''}</span><span class="grow">${esc(x.n)}<small>${esc(x.w)}</small></span>${x.id.startsWith('c:')?`<i data-bagdel="${x.id}" role="button" aria-label="${esc(x.n)} 빼기">✕</i>`:''}</button>`).join('')}</div>
    <div class="row" style="gap:6px;margin-top:8px"><input type="text" id="bagIn" maxlength="20" placeholder="늘 챙기는 것 (예: 무릎 보호대)" style="flex:1;min-width:0" aria-label="늘 챙기는 것 더하기"><button class="btn sm" data-bagadd>더하기</button><button class="btn sm ghost" data-bagskip data-tip="오늘은 이 카드를 숨겨요.">오늘 숨기기</button></div>`; }
function bagCardHtml(plan, type, tsp){ BAG_ARGS={plan,type,tsp}; const B=LS.get('bag',{}); if((B.skip||{})[today()]) return ''; if(!bagItems(plan,type,tsp).length) return '';
  return `<div class="card bag-card" id="bagCard">${bagInner()}</div>`; }
function bagRedraw(){ const el=document.getElementById('bagCard'); if(el) el.innerHTML=bagInner(); }
document.addEventListener('click', ev => { const it=ev.target.closest('[data-bag]'), del=ev.target.closest('[data-bagdel]'), ad=ev.target.closest('[data-bagadd]'), sk=ev.target.closest('[data-bagskip]'); if(!it && !ad && !sk) return;
  const B=LS.get('bag',{}), t=today(); B.chk=B.chk||{};
  if(del){ ev.stopPropagation(); B.cust=(B.cust||[]).filter(c => c.id!==del.dataset.bagdel); LS.set('bag', B); bagRedraw(); return; }
  if(it){ const on=new Set(B.chk[t]||[]), id=it.dataset.bag; on.has(id)?on.delete(id):on.add(id); B.chk[t]=[...on];
    Object.keys(B.chk).sort().slice(0,-14).forEach(k => delete B.chk[k]);
    const L=bagItems(BAG_ARGS.plan,BAG_ARGS.type,BAG_ARGS.tsp); if(L.length && L.every(x => on.has(x.id)) && !(B.full||{})[t]){ B.full=B.full||{}; B.full[t]=1; Object.keys(B.full).sort().slice(0,-120).forEach(k => delete B.full[k]); toast('가방 다 챙겼어요! 잘 다녀와요 💪'); }
    LS.set('bag', B); bagRedraw(); return; }
  if(ad){ const inp=document.getElementById('bagIn'), n=(inp&&inp.value||'').trim().slice(0,20); if(!n) return; B.cust=B.cust||[]; if(B.cust.length>=12){ toast('늘 챙기는 것은 12개까지예요'); return; } if(!B.cust.some(c => c.n===n)) B.cust.push({id:'c:'+Date.now().toString(36), n}); LS.set('bag', B); bagRedraw(); return; }
  if(sk){ B.skip=B.skip||{}; B.skip[t]=1; Object.keys(B.skip).sort().slice(0,-30).forEach(k => delete B.skip[k]); LS.set('bag', B); const el=document.getElementById('bagCard'); if(el) el.remove(); toast('오늘은 가방 카드를 숨겼어요'); } });
document.addEventListener('keydown', ev => { if(ev.key==='Enter' && ev.target && ev.target.id==='bagIn'){ ev.preventDefault(); const b=document.querySelector('[data-bagadd]'); if(b) b.click(); } });
window.__bag={items:bagItems, html:bagCardHtml};
function wxCardHtml(){ setTimeout(() => wxFetch(false), 0); return `<div class="card wx-card"><h2>바깥 운동 날씨 ${tip('Open-Meteo의 날씨·대기질 예보로 판단해요. 비·눈, 체감 온도(−12° 이하·35° 이상은 실내), 초속 10m 넘는 바람, 미세먼지(PM10 80·초미세 35 넘으면 나쁨), 자외선 8 이상을 봐요. 30분마다 새로 불러와요.')}</h2><div id="wxBody">${wxInner()}</div></div>`; }
function wxSetLoc(loc){ const W=LS.get('wx',{}); W.loc=loc; W.d=null; W.at=0; W.err=0; LS.set('wx', W); const b=document.getElementById('wxBody'); if(b) b.innerHTML=wxInner(); wxFetch(true); }
document.addEventListener('click', ev => { const c=ev.target.closest('[data-wxc]'), b=ev.target.closest('[data-wx]'); if(!c && !b) return;
  if(c){ const x=WX_CITY[+c.dataset.wxc]; return wxSetLoc({la:x[1], lo:x[2], n:x[0]}); }
  const m=b.dataset.wx;
  if(m==='geo'){ if(!navigator.geolocation) return toast('이 기기는 위치를 쓸 수 없어요. 도시를 골라 주세요');
    navigator.geolocation.getCurrentPosition(p => wxSetLoc({la:p.coords.latitude, lo:p.coords.longitude, n:'내 위치'}), () => toast('위치를 못 받았어요. 아래 도시를 골라 주세요'), {timeout:10000, maximumAge:6e5}); }
  else if(m==='re') wxFetch(true);
  else if(m==='loc'){ const W=LS.get('wx',{}); delete W.loc; W.d=null; LS.set('wx', W); const el=document.getElementById('wxBody'); if(el) el.innerHTML=wxInner(); }
  else if(m==='run'){ try{ gpsRun(); }catch(er){ toast('GPS 달리기를 열 수 없어요'); } } });
window.__wx={judge:wxJudge, best:wxBest, fetch:wxFetch};
/* 회복 지도에서 부위를 누르면: 내 기구로 되는 그 부위 동작 3개를 골라 짧은 운동으로 시작 */
function partMoves(g){ const P={chest:['push'], back:['pull','hinge'], legs:['squat','lunge'], glute:['hinge','squat','lunge']};
  return D.EX.filter(e => tierOK(e) && !hurts(e.k) && e.u!=='min' && e.p!=='mob' && e.g!=='mobility' && e.g!=='cardio' && (e.g===g || (g==='glute' && e.g==='legs' && ['hinge','lunge'].includes(e.p)) || (g==='legs' && e.g==='glute')))
    .map(e => ({e, sc:(DEMO.has(e.k)?3:0)+(CAM.has(e.k)?2:0)+(e.w?1.5:0)+((P[g]||[]).includes(e.p)?1:0)+(bestE1(e.k)||bestReps(e.k)?1.2:0)})).sort((a,b) => b.sc-a.sc).map(x => x.e); }
function openPartSheet(g){ if(S.session) return toast('지금 하는 운동을 먼저 마쳐요'); const f=recovery(), v=f[g]||0, list=partMoves(g); if(!list.length) return toast('지금 기구로 할 수 있는 동작이 없어요');
  const pick=new Set(); const ps=new Set(); for(const e of list){ if(pick.size>=3) break; if(ps.has(e.p) && list.filter(x => !ps.has(x.p)).length) continue; pick.add(e.k); ps.add(e.p); } for(const e of list){ if(pick.size>=3) break; pick.add(e.k); }
  const warn=v>=.6?`<p class="small" style="color:var(--danger)">${D.GROUPS[g]}에 아직 피로가 많이 남아 있어요. 오늘은 가볍게 하거나 다른 부위를 추천해요.</p>`:v>=.25?`<p class="small muted">${josa(D.GROUPS[g],'은','는')} 회복 중이에요. 무게를 조금 낮춰도 좋아요.</p>`:`<p class="small muted">${josa(D.GROUPS[g],'이','가')} 개운해요. 마음껏 해 봐요.</p>`;
  const draw = sh => { $('#ptList',sh).innerHTML=list.slice(0,10).map(e => { const r=rx(e), on=pick.has(e.k); return `<button class="pt-mv ${on?'on':''}" data-ptk="${e.k}" aria-pressed="${on}"><span class="grow"><b>${esc(e.n)}</b><small>${D.TIERS[e.t].short} · ${r.sets}세트 × ${r.target}${r.unit}${DEMO.has(e.k)?' · 3D 시범':''}${CAM.has(e.k)?' · 카메라':''}</small></span><i>${on?'✓':'+'}</i></button>`; }).join('');
    const n=pick.size, min=Math.round([...pick].reduce((a,k) => a+exMin(EXK[k], rx(EXK[k])), 0)); $('#ptSum',sh).textContent=n?`${n}동작 · 약 ${min}분`:'동작을 골라요'; $('#ptGo',sh).disabled=!n; $('#ptGo2',sh).disabled=!n;
    $$('[data-ptk]',sh).forEach(b => b.onclick = () => { const k=b.dataset.ptk; if(pick.has(k)) pick.delete(k); else if(pick.size<5) pick.add(k); else toast('5개까지 골라요'); draw(sh); }); };
  openSheet(`<h2>${D.GROUPS[g]} 짧은 운동</h2>${warn}<div class="pt-list" id="ptList"></div><p class="small muted" id="ptSum"></p>
    <div class="foot"><button class="btn" id="ptGo2">직접 체크하며</button><button class="btn primary" id="ptGo">${ico('play')}자세 도우미로 시작</button></div>`, sh => {
    draw(sh); const plan = () => ({type:'custom', name:`${D.GROUPS[g]} 짧은 운동`, items:[...pick].map(k => ({k}))});
    $('#ptGo',sh).onclick = () => { closeSheet(); LS.set('part', LS.get('part',0)+1); startGuided(plan()); };
    $('#ptGo2',sh).onclick = () => { closeSheet(); LS.set('part', LS.get('part',0)+1); startSession(plan()); }; }); }
document.addEventListener('click', ev => { const so=ev.target.closest('[data-sore]'); if(so){ const SO=LS.get('sore',{}), t=today(), g=so.dataset.sore; Object.keys(SO).forEach(d => { if(d<addDays(t,-7)) delete SO[d]; }); const m=SO[t]||{}; m[g]=((m[g]||0)+1)%3; if(!m[g]) delete m[g]; SO[t]=m; LS.set('sore', SO); LS.set('soreN', (LS.get('soreN',0)||0)+1); return render(); } });
/* ---------- 부위별 마지막 운동: 부위마다 마지막으로 세트를 한 날·며칠 전·28일 동안 한 날 수, 8일+ 쉰 부위는 주황, 누르면 그 부위 짧은 운동 ---------- */
function lpGroupsOf(k){ const e=EXK[k]; if(!e || e.p==='mob' || e.g==='mobility' || e.g==='cardio') return []; const g=[e.g]; if(e.g==='legs' && ['hinge','lunge'].includes(e.p)) g.push('glute'); if(e.g==='glute') g.push('legs'); return g.filter(x => REC_G.includes(x)); }
function lpData(){ const t=today(), from=addDays(t,-27), last={}, days={};
  S.logs.forEach(l => { if(l.type==='test' || l.type==='sport') return; const gs=new Set(); (l.items||[]).forEach(it => { if((it.sets||[]).some(x => x.done!==false && ((+x.reps||0)>0 || (+x.sec||0)>0 || (+x.min||0)>0))) lpGroupsOf(it.k).forEach(g => gs.add(g)); });
    gs.forEach(g => { if(!last[g] || l.date>last[g]) last[g]=l.date; if(l.date>=from){ (days[g]=days[g]||new Set()).add(l.date); } }); });
  return REC_G.map(g => ({g, last:last[g]||null, ago:last[g]?Math.round((parseYmd(t)-parseYmd(last[g]))/864e5):null, n:days[g]?days[g].size:0})); }
/* ---------- 부상 회복 일지: 다친 곳·날마다 통증 0~10·복귀 단계, 무릎·허리·어깨·손목은 '아픈 곳 피하기'와 이어짐 ---------- */
const INJ_P=[['knee','무릎'],['back','허리'],['shoulder','어깨'],['wrist','손목'],['ankle','발목'],['elbow','팔꿈치'],['hip','엉덩이·고관절'],['neck','목'],['ham','허벅지 뒤'],['calf','종아리'],['etc','다른 곳']];
const INJ_S={l:'왼쪽',r:'오른쪽',b:'양쪽',n:''};
let INJ_FORM=false;
function injL(){ const a=LS.get('inj',[]); return Array.isArray(a)?a.filter(x => x&&x.id&&x.p):[]; }
function injSave(L){ LS.set('inj', L.slice(-30)); }
function injName(x){ const p=(INJ_P.find(y => y[0]===x.p)||INJ_P[INJ_P.length-1])[1]; return (INJ_S[x.side]?INJ_S[x.side]+' ':'')+p; }
function injDays(x, t){ return Math.round((parseYmd(t||today())-parseYmd(x.start))/864e5)+1; }
function injStat(x){ const t=today(), E=Object.entries(x.log||{}).filter(([d]) => d<=t).sort((a,b) => a[0]<b[0]?-1:1), v=E.map(e => +e[1]);
  const last=E.length?E[E.length-1]:null, a3=v.slice(-3), b3=v.slice(-6,-3), avg=A => A.length?A.reduce((s,n) => s+n,0)/A.length:null;
  const ok3=a3.length===3&&a3.every(n => n<=2), tr=(a3.length&&b3.length)?avg(a3)-avg(b3):null;
  const now=last?+last[1]:null, stage=now==null?null:ok3?'back':now<=2?'easy':now<=5?'rest':'stop';
  return {E,last,now,stage,tr,ok3,peak:v.length?Math.max(...v):null,today:(x.log||{})[t]}; }
const INJ_G={back:['🟢','복귀 단계','사흘 연속 통증 2 이하예요. 그 부위 운동을 평소 무게의 절반으로 시작해 주마다 10~20%씩 올려요. 다시 아프면 한 단계 내려요.'],
  easy:['🟡','가볍게','통증 없는 범위에서 가볍게 움직여도 좋아요. 아픈 동작은 빼고, 다음 날 더 아프지 않은지 살펴요.'],
  rest:['🟠','그 부위는 쉬기','그 부위는 쉬고 다른 부위나 걷기만 해요. 붓거나 열이 나면 얼음찜질을 해요.'],
  stop:['🔴','쉬기','오늘은 쉬어요. 통증이 사흘 넘게 이어지거나 붓기·저림이 있으면 병원에서 진료를 받아요.']};
function injSpark(x){ const t=today(), cells=[]; for(let i=20;i>=0;i--){ const d=addDays(t,-i), v=(x.log||{})[d], ok=d>=x.start; cells.push(`<i class="${v==null?(ok?'e':'o'):''}" style="${v!=null?`height:${4+v*2.6}px;background:${v<=2?'#30D158':v<=5?'#FF9F0A':'#FF453A'}`:''}" title="${fmtDay(d)}${v!=null?' · '+v:''}"></i>`); } return `<div class="inj-sp">${cells.join('')}</div>`; }
function injRow(x){ const st=injStat(x), g=st.stage?INJ_G[st.stage]:null, tv=st.today;
  const tr=st.tr==null?'':st.tr<=-1?' · 나아지는 중 ↘':st.tr>=1?' · 더 아파지는 중 ↗':' · 비슷해요';
  return `<div class="inj-r"><div class="spread"><div><b>${esc(injName(x))}</b> <small class="muted">${injDays(x)}일째${x.memo?' · '+esc(x.memo):''}</small></div><span class="inj-bt"><button class="btn sm" data-injdone="${x.id}">다 나았어요</button><button class="btn sm ghost" data-injx="${x.id}" aria-label="지우기">✕</button></span></div>
    <div class="small" style="margin:6px 0 4px">오늘 통증 ${tv!=null?`<b>${tv}</b>`:'<span class="muted">눌러서 남겨요</span>'}${st.peak!=null?` · 가장 셀 때 ${st.peak}`:''}${tr}</div>
    <div class="inj-pn">${[0,1,2,3,4,5,6,7,8,9,10].map(n => `<button class="${tv===n?'on':''} ${n<=2?'g':n<=5?'y':'r'}" data-injp="${x.id}:${n}">${n}</button>`).join('')}</div>
    ${injSpark(x)}${g?`<p class="inj-g small"><b>${g[0]} ${g[1]}</b> ${g[2]}</p>`:''}${x.pain?`<p class="small muted" style="margin:4px 0 0">'아픈 곳 피하기'에 ${josa(JN[x.p],'을','를')} 넣어 계획에서 부담 큰 동작을 빼고 있어요.</p>`:''}</div>`; }
function injCardHtml(){ const L=injL(), on=L.filter(x => !x.done), past=L.filter(x => x.done).slice(-5).reverse();
  const head=`<div class="spread"><h2>부상 회복 일지 ${tip('다친 곳과 날마다 통증(0 없음 ~ 10 아주 심함)을 남기면 나아지는 흐름과 지금 해도 되는 운동 정도를 알려 줘요. 무릎·허리·어깨·손목은 오늘 탭의 \'아픈 곳 피하기\'와 이어져 계획에서 그 관절에 부담 큰 동작이 빠져요. 의료 진단이 아니니 심하거나 오래가면 병원에 가 보세요.')}</h2>${INJ_FORM?'':'<button class="btn sm" data-inj="new">+ 다친 곳</button>'}</div>`;
  const form=INJ_FORM?`<div class="inj-f"><select id="injP" style="width:auto">${INJ_P.map(([k,n]) => `<option value="${k}">${n}</option>`).join('')}</select><select id="injS" style="width:auto"><option value="n">쪽 없음</option><option value="l">왼쪽</option><option value="r">오른쪽</option><option value="b">양쪽</option></select>
    <label class="small">다친 날 <input type="date" id="injD" value="${today()}" max="${today()}"></label><input type="text" id="injM" maxlength="30" placeholder="어떻게 (예: 데드리프트 하다 삐끗)">
    <label class="small"><input type="checkbox" id="injAv" checked> 무릎·허리·어깨·손목이면 계획에서 빼기</label><div class="row" style="gap:6px;justify-content:flex-end;width:100%"><button class="btn sm" data-inj="cancel">닫기</button><button class="btn sm primary" data-inj="save">남기기</button></div></div>`:'';
  if(!L.length&&!INJ_FORM) return `<div class="card inj-card">${head}<p class="small muted" style="margin:4px 0 0">다치거나 삐끗했을 때 남겨 두면 회복 흐름을 보며 무리하지 않게 돌아올 수 있어요.</p></div>`;
  return `<div class="card inj-card">${head}${form}${on.map(injRow).join('')}${!on.length&&!INJ_FORM?'<p class="small muted" style="margin:4px 0 0">지금 낫는 중인 곳이 없어요 👍</p>':''}
    ${past.length?`<details class="inj-past"><summary class="small">지난 부상 ${L.filter(x => x.done).length}번</summary>${past.map(x => `<div class="inj-pr small"><span>${esc(injName(x))}</span><span class="muted">${fmtDay(x.start)} · ${injDays(x,x.done)}일 만에 나음</span></div>`).join('')}</details>`:''}</div>`; }
function injRedraw(){ const el=document.querySelector('.inj-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=injCardHtml(); el.replaceWith(w.firstElementChild); }
function injPainSync(){ const L=injL(), want=new Set(L.filter(x => !x.done&&x.pain).map(x => x.p)), own=new Set(LS.get('injPain',[])||[]), P=new Set(painSet());
  for(const j of own) if(!want.has(j)) P.delete(j); for(const j of want) P.add(j); settings.pain=[...P]; saveSettings(); LS.set('injPain',[...want]); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-inj],[data-injp],[data-injdone],[data-injx]'); if(!b) return;
  if(b.dataset.injp){ const [id,n]=b.dataset.injp.split(':'), L=injL(), x=L.find(y => y.id===id); if(!x) return; x.log=x.log||{}; const t=today(); if(x.log[t]===+n) delete x.log[t]; else x.log[t]=+n; injSave(L); return injRedraw(); }
  if(b.dataset.injdone){ const L=injL(), x=L.find(y => y.id===b.dataset.injdone); if(!x) return; x.done=today(); injSave(L); injPainSync(); toast(`${injName(x)} 회복을 축하해요! 천천히 돌아가요`); return injRedraw(); }
  if(b.dataset.injx){ if(b.dataset.sure!=='1'){ b.dataset.sure='1'; b.textContent='지울까요?'; return; } injSave(injL().filter(y => y.id!==b.dataset.injx)); injPainSync(); return injRedraw(); }
  const a=b.dataset.inj; if(a==='new') INJ_FORM=true; else if(a==='cancel') INJ_FORM=false;
  else if(a==='save'){ const p=$('#injP').value, d=$('#injD').value||today(); if(d>today()) return toast('앞으로의 날은 고를 수 없어요');
    const x={id:uid(), p, side:$('#injS').value, start:d, memo:$('#injM').value.trim().slice(0,30), log:{}, pain:!!(JOINT[p]&&$('#injAv').checked), at:Date.now()};
    const L=injL(); L.push(x); injSave(L); if(x.pain) injPainSync(); INJ_FORM=false; toast(x.pain?`${JN[p]}에 부담 큰 동작을 계획에서 뺐어요`:'남겼어요. 날마다 통증을 눌러 주세요'); }
  injRedraw(); });
window.__inj={list:injL, stat:injStat, html:injCardHtml, sync:injPainSync};
/* ---------- 회복 루틴 기록: 사우나·냉수·반신욕·마사지·낮잠 분 기록, 주간 합계·4주 막대·근력 운동 날 냉수 안내 ---------- */
const RCV_K=[['sauna','🧖','사우나',15,'주 2~3번, 한 번에 15~20분이면 충분해요. 술 마신 뒤나 어지러울 땐 하지 말고, 나와서 물을 꼭 마셔요.'],
  ['cold','🧊','냉수·얼음물',3,'짧게 1~3분이면 돼요. 근력 운동 바로 뒤에 하면 근육이 자라는 신호가 줄 수 있다는 연구가 있어, 근육을 키우는 날엔 몇 시간 띄워요.'],
  ['bath','🛁','반신욕',15,'38~40도 물에 10~20분, 잠들기 1~2시간 전에 하면 잠드는 데 도움이 돼요.'],
  ['massage','💆','마사지·마사지건',10,'뭉친 곳을 부위마다 1~2분씩, 아플 만큼 세게 하지 않아요.'],
  ['nap','😴','낮잠',20,'20분 안쪽으로 짧게, 오후 3시 전에 자면 밤잠을 덜 방해해요.'],
  ['walk','🚶','가벼운 산책',20,'운동 다음 날 가볍게 걸으면 뻐근함이 빨리 풀려요.']];
let RCV_K0='sauna';
function rcvL(){ const a=LS.get('rcv',[]); return Array.isArray(a)?a.filter(x => x&&x.d&&x.k&&x.min>0):[]; }
function rcvAdd(k,min,d){ const L=rcvL(); L.push({id:uid(),d:d||today(),k,min:Math.round(min),t:Date.now()}); LS.set('rcv',L.slice(-400)); }
function rcvWeek(off){ const ws=addDays(weekStart(today()),-7*(off||0)), we=addDays(ws,6), by={}; let tot=0, days=new Set();
  for(const x of rcvL()) if(x.d>=ws&&x.d<=we){ by[x.k]=(by[x.k]||0)+x.min; tot+=x.min; days.add(x.d); } return {ws,by,tot,days:days.size}; }
function rcvColdWarn(){ const t=today(), c=rcvL().filter(x => x.d===t&&x.k==='cold'); if(!c.length) return '';
  const str=S.logs.filter(l => l.date===t&&l.type!=='sport'&&l.type!=='test'&&(l.items||[]).some(it => (it.sets||[]).some(z => +z.kg>0)));
  return str.length?'<p class="rcv-warn small">💡 오늘 무게 운동을 했어요. 근육을 키우는 게 목표라면 냉수는 운동 직후보다 몇 시간 뒤가 나아요.</p>':''; }
function rcvCardHtml(){ const L=rcvL(), W=rcvWeek(0), P=rcvWeek(1), K=RCV_K.find(x => x[0]===RCV_K0)||RCV_K[0], t=today();
  const head=`<div class="spread"><h2>회복 루틴 기록 ${tip('운동만큼 쉬는 것도 몸을 만들어요. 사우나·냉수·반신욕·마사지·낮잠·가벼운 산책을 한 시간만 남기면 주마다 얼마나 회복에 시간을 썼는지 보여 줘요. 심장·혈압 질환이 있거나 임신 중이면 사우나·냉수 전에 의사와 상담하세요.')}</h2><span class="small muted">이번 주 ${W.tot}분</span></div>`;
  const pick=`<div class="rcv-k">${RCV_K.map(([k,ic,n]) => `<button class="chip ${k===K[0]?'on':''}" data-rcvk="${k}">${ic} ${n}${W.by[k]?` <small>${W.by[k]}</small>`:''}</button>`).join('')}</div>
    <div class="rcv-add"><span class="small">${K[1]} ${K[2]}</span>${[...new Set([Math.max(1,Math.round(K[3]/2)),K[3],K[3]*2])].map(m => `<button class="btn sm" data-rcvm="${m}">+${m}분</button>`).join('')}<input type="number" id="rcvMin" min="1" max="240" placeholder="분" inputmode="numeric"><button class="btn sm primary" data-rcvm="in">남기기</button></div>
    <p class="rcv-tip small muted">${K[4]}</p>`;
  const wk=[3,2,1,0].map(o => rcvWeek(o)), mx=Math.max(30,...wk.map(w => w.tot));
  const bars=`<div class="rcv-bars">${wk.map((w,i) => `<div><span class="rcv-b" style="height:${Math.round(w.tot/mx*52)+2}px">${RCV_K.filter(k => w.by[k[0]]).map(k => `<i class="rk-${k[0]}" style="flex:${w.by[k[0]]}"></i>`).join('')}</span><small>${i===3?'이번 주':`${3-i}주 전`}</small><b>${w.tot}분</b></div>`).join('')}</div>`;
  const cmp=P.tot||W.tot?`<p class="small" style="margin:6px 0 0">이번 주 ${W.days}일 회복에 시간을 썼어요${P.tot?` · 지난주 ${P.tot}분${W.tot>P.tot?' 보다 많아요 👍':W.tot<P.tot?'보다 적어요':'과 같아요'}`:''}</p>`:'';
  const todays=L.filter(x => x.d===t).slice(-4).reverse();
  const tl=todays.length?`<div class="rcv-td">${todays.map(x => { const k=RCV_K.find(y => y[0]===x.k)||RCV_K[0]; return `<span class="chip">${k[1]} ${k[2]} ${x.min}분 <button class="rcv-x" data-rcvx="${x.id}" aria-label="빼기">✕</button></span>`; }).join('')}</div>`:'';
  return `<div class="card rcv-card">${head}${pick}${tl}${rcvColdWarn()}${L.length?bars+cmp:''}</div>`; }
function rcvRedraw(){ const el=document.querySelector('.rcv-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=rcvCardHtml(); el.replaceWith(w.firstElementChild); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-rcvk],[data-rcvm],[data-rcvx]'); if(!b) return;
  if(b.dataset.rcvk){ RCV_K0=b.dataset.rcvk; return rcvRedraw(); }
  if(b.dataset.rcvx){ LS.set('rcv', rcvL().filter(x => x.id!==b.dataset.rcvx)); return rcvRedraw(); }
  let m=b.dataset.rcvm==='in'?+($('#rcvMin')||{}).value:+b.dataset.rcvm; if(!(m>=1&&m<=240)) return toast('1~240분 사이로 적어 주세요');
  rcvAdd(RCV_K0,m); const k=RCV_K.find(x => x[0]===RCV_K0); toast(`${k[2]} ${Math.round(m)}분 남겼어요`); rcvRedraw(); });
document.addEventListener('keydown', ev => { if(ev.key==='Enter'&&ev.target&&ev.target.id==='rcvMin'){ const b=document.querySelector('[data-rcvm="in"]'); if(b) b.click(); } });
window.__rcv={list:rcvL, add:rcvAdd, week:rcvWeek, html:rcvCardHtml};
/* ---------- 움직임 균형: 최근 28일 끝낸 세트를 움직임 갈래(p)로 — 밀기:당기기(당기기가 같거나 많게), 스쿼트:힌지, 위·아래(상체 밀기+당기기+어깨 vs 하체), 코어. 모자란 쪽 동작 추천(tierOK·!hurts·prefOf≥0) ---------- */
const MVB_N={push:'밀기',pull:'당기기',squat:'스쿼트',hinge:'힌지(엉덩이 접기)',lunge:'런지',shoulder:'어깨',arm:'팔',core:'코어'};
function mvbData(){ const t=today(), from=addDays(t,-27), c={}; let n=0;
  S.logs.forEach(l => { if(l.date<from||l.type==='test'||l.type==='sport') return; (l.items||[]).forEach(it => { const e=EXK[it.k]; if(!e||!MVB_N[e.p]) return; const k=(it.sets||[]).filter(x => x.done!==false&&(+x.reps>0||+x.kg>0)).length; if(k){ c[e.p]=(c[e.p]||0)+k; n+=k; } }); });
  const g=k => c[k]||0, up=g('push')+g('pull')+g('shoulder'), low=g('squat')+g('hinge')+g('lunge'), tips=[];
  const pair=(a,b,lab,ideal,why) => { const A=g(a), B=g(b); if(A+B<6) return null; const r=B/Math.max(1,A); return {a,b,lab,A,B,r,ideal,why}; };
  const P=[pair('push','pull','밀기 : 당기기',[1,1.5],'당기기가 모자라면 어깨가 앞으로 말리기 쉬워요'),pair('squat','hinge','스쿼트 : 힌지',[.7,1.4],'힌지가 모자라면 엉덩이·햄스트링이 약해져요'),
    up+low>=6?{a:'up',b:'low',lab:'상체 : 하체',A:up,B:low,r:low/Math.max(1,up),ideal:[.6,1.6],why:'하체를 빼먹으면 걷기·계단 힘이 덜 늘어요'}:null].filter(Boolean);
  P.forEach(x => { x.ok=x.r>=x.ideal[0]&&x.r<=x.ideal[1]; x.need=x.ok?null:(x.r<x.ideal[0]?x.b:x.a); });
  const coreR=n?g('core')/n:0; return {c,n,P,coreR}; }
function mvbPick(need){ const ps=need==='up'?['pull','push','shoulder']:need==='low'?['hinge','squat','lunge']:[need];
  return D.EX.filter(e => ps.includes(e.p)&&tierOK(e)&&!hurts(e.k)&&(typeof prefOf!=='function'||prefOf(e.k)>=0)).sort((a,b) => ps.indexOf(a.p)-ps.indexOf(b.p)).slice(0,3); }
function mvbCardHtml(){ const M=mvbData(); if(M.n<12) return ''; const mx=Math.max(...Object.values(M.c),1);
  const bars=Object.keys(MVB_N).map(k => `<div class="mvb-b"><span>${MVB_N[k]}</span><i style="width:${Math.round((M.c[k]||0)/mx*100)}%"></i><b>${M.c[k]||0}</b></div>`).join('');
  const rows=M.P.map(x => { const L=x.need?mvbPick(x.need):[], nm=k => k==='up'?'상체':k==='low'?'하체':MVB_N[k];
    return `<div class="mvb-p ${x.ok?'ok':'no'}"><div class="spread"><b>${x.lab}</b><span>${x.A} : ${x.B} ${x.ok?'✓ 좋아요':'⚠️'}</span></div>${x.ok?'':`<p class="small" style="margin:4px 0">${nm(x.need)} 쪽이 모자라요. ${x.why}.</p>${L.length?`<div class="chips">${L.map(e => `<button class="chip" data-move="${e.k}">${esc(e.n)}</button>`).join('')}</div>`:''}`}</div>`; }).join('');
  const core=M.coreR<.08?`<p class="small" style="margin:8px 0 0">코어 세트가 ${Math.round(M.coreR*100)}%예요. 운동 끝에 플랭크·데드버그를 2세트씩 더해 봐요.</p>`:'';
  return `<div class="card mvb-card"><h2>움직임 균형 ${tip('최근 4주 동안 끝낸 세트를 움직임 갈래로 나눠 세요. 밀기(벤치·푸시업)보다 당기기(로우·턱걸이)를 같거나 조금 더, 스쿼트와 힌지(데드리프트·브릿지)는 비슷하게 하면 자세와 관절에 좋아요. 종목·측정 기록은 빼요.')}</h2>
    <div class="mvb-bars">${bars}</div>${rows||'<p class="small muted">비교할 만큼 세트가 쌓이면 균형을 알려 줘요.</p>'}${core}</div>`; }
window.__mvb={data:mvbData, pick:mvbPick, html:mvbCardHtml};
function lpCardHtml(){ const L=lpData(); if(!L.some(x => x.last)) return ''; const mx=14, old=L.filter(x => x.ago==null || x.ago>=8).sort((a,b) => (b.ago==null?999:b.ago)-(a.ago==null?999:a.ago));
  return `<div class="card lp-card"><h2>부위별 마지막 운동 ${tip('부위마다 마지막으로 세트를 한 날이 며칠 전인지 보여 줘요. 막대가 길수록 오래 쉰 거예요. 한 부위를 8일 넘게 안 하면 힘이 조금씩 빠지기 시작해요. 줄을 누르면 그 부위 짧은 운동을 바로 시작할 수 있어요. 종목 연습과 측정은 빼요.')}</h2>
    <div class="lp-list">${L.map(x => { const w=x.ago==null?100:Math.min(100, x.ago/mx*100), cls=x.ago==null?'none':x.ago>=8?'old':x.ago<=3?'fresh':'mid';
      return `<button class="lp-r ${cls}" data-lpg="${x.g}"><span class="lp-n">${D.GROUPS[x.g]}</span><span class="lp-b"><i style="width:${Math.max(4,w).toFixed(0)}%"></i></span><span class="lp-a">${x.ago==null?'기록 없음':x.ago===0?'오늘':x.ago===1?'어제':x.ago+'일 전'}</span><small>${x.n?`4주 ${x.n}번`:''}</small></button>`; }).join('')}</div>
    <p class="small ${old.length?'':'muted'}" style="margin:8px 0 0">${old.length?`오래 쉰 부위: <b>${old.slice(0,3).map(x => D.GROUPS[x.g]).join('·')}</b>. 다음 운동에 한두 동작 넣어 봐요.`:'모든 부위를 일주일 안에 골고루 했어요. 👍'}</p></div>`; }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-lpg]'); if(b) openPartSheet(b.dataset.lpg); });
window.__lp={data:lpData, html:lpCardHtml};
document.addEventListener('click', ev => { const t=ev.target.closest('.rec-card [data-g], .rec-card [data-rg]'); if(!t) return; openPartSheet(t.dataset.g||t.dataset.rg); });
document.addEventListener('keydown', ev => { if(ev.key!=='Enter') return; const t=ev.target.closest && ev.target.closest('.rec-card [data-rg]'); if(t) openPartSheet(t.dataset.rg); });

/* ---------- 근력 수준: 몸무게 대비 추정 1RM(바벨)·한 세트 최고 횟수(맨몸)를 흔히 쓰는 대략적 기준 5단계와 비교 ---------- */
const LV_N=['입문','초급','중급','상급','최상급'];
const LV_STD={ // [남 기준 5개, 여 기준 5개], 바벨은 몸무게 배수, 맨몸은 횟수
  squatbb:{m:[.75,1.25,1.5,2,2.5], f:[.5,.75,1.1,1.5,1.9]}, benchbb:{m:[.5,.75,1,1.5,1.9], f:[.25,.5,.7,1,1.3]},
  deadlift:{m:[1,1.5,2,2.5,3], f:[.6,1,1.35,1.75,2.2]}, ohp:{m:[.35,.55,.75,1,1.25], f:[.2,.35,.5,.7,.9]},
  pushup:{m:[5,15,30,45,60], f:[1,5,15,25,35], reps:true}, pullup:{m:[1,5,10,16,22], f:[0,1,4,8,12], reps:true}};
function bodyKg(){ const w=S.weights.slice(-1)[0]; return w?w.kg:(+settings.weight||70); }
function lvFor(k){ const st=LV_STD[k], e=EXK[k]; if(!st||!e) return null; const sx=settings.sex==='f'?'f':'m', th=st[sx], bw=bodyKg();
  let v=0; if(st.reps){ S.logs.forEach(l => (l.items||[]).forEach(it => { if(it.k!==k) return; it.sets.forEach(x => { if(x.done!==false) v=Math.max(v, +x.reps||0); }); })); }
  else v=bestE1(k)||0; if(!v) return {k, n:e.n, none:true, reps:!!st.reps};
  const r=st.reps?v:v/bw; let i=-1; th.forEach((t,j) => { if(r>=t) i=j; });
  const nxt=th[i+1], prev=i>=0?th[i]:0, frac=nxt==null?1:Math.max(0, Math.min(1, (r-prev)/(nxt-prev)));
  const need=nxt==null?null:st.reps?Math.ceil(nxt):Math.ceil(nxt*bw/2.5)*2.5;
  return {k, n:e.n, reps:!!st.reps, v:Math.round(v), r, i, frac, need, bw}; }
function levelCardHtml(){ const L=Object.keys(LV_STD).map(lvFor).filter(Boolean), have=L.filter(x => !x.none);
  if(!have.length) return '';
  const row=x => { if(x.none) return `<div class="lv-row none"><span class="lv-n">${esc(x.n)}</span><span class="small muted">기록이 쌓이면 보여요</span></div>`;
    const w=Math.min(100, (x.i+1+(x.need==null?0:x.frac))/LV_N.length*100);
    return `<div class="lv-row"><div class="spread"><span class="lv-n">${esc(x.n)}</span><b class="lv-tag l${Math.max(0,x.i)}">${x.i<0?'시작 단계':LV_N[x.i]}</b></div>
      <div class="lv-bar">${LV_N.map((_,j) => `<span style="left:${(j+1)/LV_N.length*100}%"></span>`).join('')}<i style="width:${w.toFixed(1)}%"></i></div>
      <small class="muted">${x.reps?`한 세트 최고 ${x.v}회`:`추정 1회 최대 ${x.v}kg (몸무게 ${x.r.toFixed(2)}배)`}${x.need!=null?` · 다음 ${LV_N[x.i+1]}까지 <b>${x.need}${x.reps?'회':'kg'}</b>`:' · 최상급이에요!'}</small></div>`; };
  return `<div class="card lv-card"><h2>내 근력 수준 ${tip(`몸무게(${bodyKg()}kg)와 성별 설정으로 흔히 쓰이는 대략적인 기준과 비교했어요. 바벨은 추정 1회 최대 무게가 몸무게의 몇 배인지, 맨몸은 한 세트에 몇 회 했는지로 봐요. 나이·키·경력에 따라 다르니 참고만 하세요.`)}</h2>
    <div class="lv-scale">${LV_N.map((n,j) => `<span style="left:${(j+1)/LV_N.length*100}%">${n}</span>`).join('')}</div>${L.map(row).join('')}</div>`; }

/* ---------- 근력 균형: 큰 동작끼리 추정 1회 최대 비율을 흔한 기준 비율과 비교(±15% 안이면 균형) ---------- */
const RT_PAIRS=[ // [위 동작, 아래 동작, 기준 비율, 이름]
  ['bench','squat',.75,'벤치프레스 ÷ 스쿼트'],['deadlift','squat',1.2,'데드리프트 ÷ 스쿼트'],['ohp','bench',.65,'어깨 프레스 ÷ 벤치프레스'],['bbrow','bench',.75,'바벨 로우 ÷ 벤치프레스']];
const RT_LIFT={squat:['스쿼트',[['squatbb',1],['smithsq',.9]]], bench:['벤치프레스',[['benchbb',1]]], deadlift:['데드리프트',[['deadlift',1]]], ohp:['어깨 프레스',[['ohp',1]]], bbrow:['바벨 로우',[['bbrow',1]]]};
function rtLift(id){ const [n,ks]=RT_LIFT[id]; let v=0, k=null; ks.forEach(([kk,f]) => { if(!EXK[kk]) return; const b=bestE1(kk)*f; if(b>v){ v=b; k=kk; } }); return v>0 ? {id, n, v:Math.round(v*10)/10, k:k||ks[0][0]} : {id, n, v:0, k:ks.find(([kk]) => EXK[kk])?.[0]||null}; }
function ratioScan(){ const L={}; Object.keys(RT_LIFT).forEach(id => L[id]=rtLift(id));
  return RT_PAIRS.map(([a,b,ideal,name]) => { const A=L[a], B=L[b]; if(!(A.v>0 && B.v>0)) return {name, a:A, b:B, none:true, ideal};
    const r=A.v/B.v, lo=ideal*.85, hi=ideal*1.15, st=r<lo?'low':r>hi?'high':'ok';
    const weak=st==='low'?A:st==='high'?B:null, need=st==='low'?Math.round((ideal*.9*B.v-A.v)*2)/2:st==='high'?Math.round((A.v/(ideal*1.1)-B.v)*2)/2:0;
    return {name, a:A, b:B, r, ideal, lo, hi, st, weak, need}; }); }
/* ---------- 반복 횟수 구간: 최근 4주 횟수 동작 세트를 1~5(힘)·6~12(근육)·13~20(근지구력)·21+로 나눠 목표(G().reps)와 비교, 세트 느낌(쉬움·딱 좋음·힘듦) 비율, 동작별 평균 횟수. 드롭 세트 제외 ---------- */
const RR_B=[[1,5,'1~5회','힘','#FF3B30'],[6,12,'6~12회','근육','#FF9500'],[13,20,'13~20회','근지구력','#34C759'],[21,999,'21회+','지구력','#5AC8FA']];
function rrData(days=28){ const t0=addDays(today(), -days+1), cnt=RR_B.map(() => 0), feel={1:0,2:0,3:0}, by={}; let n=0, inGoal=0; const [lo,hi]=G().reps||[8,12];
  S.logs.filter(l => l.date>=t0 && l.type!=='sport' && l.type!=='test').forEach(l => (l.items||[]).forEach(it => { const e=EXK[it.k]; if(!e || e.u!=='reps') return;
    (it.sets||[]).forEach(x => { if(x.done===false || x.drop || !(x.reps>0)) return; const r=x.reps, b=RR_B.findIndex(q => r>=q[0] && r<=q[1]); cnt[b]++; n++; if(r>=lo-1 && r<=hi+1) inGoal++; if(x.rpe) feel[x.rpe]=(feel[x.rpe]||0)+1;
      const o=by[it.k]=by[it.k]||{k:it.k,s:0,r:0}; o.s++; o.r+=r; }); }));
  const top=Object.values(by).sort((a,b) => b.s-a.s).slice(0,4).map(o => ({...o, avg:Math.round(o.r/o.s)}));
  return {cnt, n, inGoal, feel, top, lo, hi}; }
function rrCardHtml(){ const R=rrData(); if(R.n<12) return ''; const pct=i => Math.round(R.cnt[i]/R.n*100), gp=Math.round(R.inGoal/R.n*100), fn=R.feel[1]+R.feel[2]+R.feel[3];
  const easy=fn>=6?Math.round(R.feel[1]/fn*100):null, hard=fn>=6?Math.round(R.feel[3]/fn*100):null, gname=G().n;
  const msg=gp>=60?`목표 "${gname}"에 맞는 ${R.lo}~${R.hi}회 근처 세트가 ${gp}%예요. 잘 맞추고 있어요.`
    : R.lo<=6 && pct(0)+pct(1)<50 ? `"${gname}"에는 무겁게 ${R.lo}~${R.hi}회가 좋아요. 지금은 가벼운 무게로 많이 하는 세트가 많아요. 무게를 한 칸 올려 보세요.`
    : R.lo>=12 && pct(0)+pct(1)>50 ? `"${gname}"에는 ${R.lo}~${R.hi}회처럼 조금 가볍게 많이 하는 게 좋아요. 무게를 살짝 낮춰 보세요.`
    : `목표 횟수(${R.lo}~${R.hi}회) 근처 세트가 ${gp}%예요. 세트마다 이 구간에 들도록 무게를 맞춰 보세요.`;
  const fmsg=easy!=null&&easy>=50?'세트 절반 넘게 "쉬움"이에요. 무게나 횟수를 올릴 때예요.':hard!=null&&hard>=50?'"힘듦"이 절반을 넘어요. 쉬는 시간을 늘리거나 한 칸 가볍게 해도 좋아요.':'';
  return `<div class="card rr-card"><h2>반복 횟수 구간 ${tip('최근 4주 동안 끝낸 횟수 동작 세트를 횟수별로 나눠요. 흔히 1~5회는 힘, 6~12회는 근육 키우기, 13~20회는 근지구력에 좋다고 해요. 목표에 맞는 구간(±1회)에 든 세트 비율과, 쉬는 시간 카드에서 고른 세트 느낌도 함께 봐요. 드롭 세트는 빼요.')}</h2>
    <p class="small muted" style="margin:0 0 6px">최근 4주 ${R.n}세트 · 목표 ${esc(gname)} ${R.lo}~${R.hi}회</p>
    <div class="rr-bar">${RR_B.map((b,i) => R.cnt[i]?`<i style="width:${pct(i)}%;background:${b[4]}" title="${b[2]} ${R.cnt[i]}세트"></i>`:'').join('')}</div>
    <div class="rr-lg">${RR_B.map((b,i) => `<span style="--c:${b[4]}"><b>${pct(i)}%</b> ${b[2]} <small>${b[3]}</small></span>`).join('')}</div>
    <p class="small" style="margin:8px 0 0">${esc(msg)}</p>
    ${fn>=6?`<div class="rr-feel"><span>세트 느낌</span><i style="flex:${R.feel[1]||0}" class="e" title="쉬움 ${R.feel[1]}"></i><i style="flex:${R.feel[2]||0}" class="m" title="딱 좋음 ${R.feel[2]}"></i><i style="flex:${R.feel[3]||0}" class="h" title="힘듦 ${R.feel[3]}"></i><small>쉬움 ${easy}% · 힘듦 ${hard}%</small></div>${fmsg?`<p class="small muted" style="margin:4px 0 0">${fmsg}</p>`:''}`:''}
    <div class="rr-top">${R.top.map(o => { const ok=o.avg>=R.lo-1 && o.avg<=R.hi+1; return `<button class="rr-mv" data-move="${o.k}"><span>${esc(EXK[o.k].n)}</span><small>${o.s}세트 · 평균 ${o.avg}회</small><em class="${ok?'ok':o.avg<R.lo?'lo':'hi'}">${ok?'목표 안':o.avg<R.lo?'횟수 적음':'횟수 많음'}</em></button>`; }).join('')}</div></div>`; }
window.__rr={data:rrData, html:rrCardHtml};
/* ---------- 3대 운동 합계: 스쿼트·벤치·데드 추정 1RM(rtLift) 합계, DOTS 점수(몸무게·성별), 대략 단계, 목표 합계 gym.b3.goal, 달마다 합계 흐름(그때까지 최고). 기록 없는 종목은 동작 칩 [data-b3mv] */
const B3_IDS=['squat','bench','deadlift'];
const B3_LV=[[0,'입문'],[200,'초보'],[280,'중급'],[360,'상급'],[440,'고급'],[520,'엘리트']];
function b3Dots(total,bwKg,f){ const C=f?[-57.96288,13.6175032,-0.1126655495,0.0005158568,-0.0000010706]:[-307.75076,24.0900756,-0.1918759221,0.0007391293,-0.000001093], w=Math.min(f?150:210,Math.max(40,bwKg)); const den=C[0]+C[1]*w+C[2]*w*w+C[3]*w**3+C[4]*w**4; return den>0?total*500/den:0; }
function b3Hist(){ const best={}, out={}, L=S.logs.filter(l => l.items&&l.items.length).slice().sort((a,b) => a.date<b.date?-1:1);
  L.forEach(l => { l.items.forEach(it => B3_IDS.forEach(id => { const f=(RT_LIFT[id][1].find(([kk]) => kk===it.k)||[])[1]; if(!f) return; it.sets.forEach(x => { if(+x.kg>0&&x.done!==false) best[id]=Math.max(best[id]||0, e1rm(+x.kg,+x.reps)*f); }); }));
    if(B3_IDS.every(id => best[id])) out[l.date.slice(0,7)]=Math.round(B3_IDS.reduce((a,id) => a+best[id],0)); });
  return Object.entries(out).slice(-12); }
function b3CardHtml(){ const L=B3_IDS.map(id => rtLift(id)); if(!L.some(x => x.v>0)) return ''; const tot=Math.round(L.reduce((a,x) => a+x.v,0)), full=L.every(x => x.v>0), f=settings.sex==='f', kg=bw(), dots=full?b3Dots(tot,kg,f):0;
  const g=LS.get('b3',null)||{}, goal=g.goal||Math.max(100,Math.ceil((tot+1)/50)*50), pct=Math.min(100,tot/goal*100), lv=[...B3_LV].reverse().find(x => dots>=x[0])||B3_LV[0], H=b3Hist();
  let spark=''; if(H.length>=2){ const W=280,Hh=56, mn=Math.min(...H.map(x => x[1])), mx=Math.max(...H.map(x => x[1]),mn+1), X=i => 8+i/(H.length-1)*(W-16), Y=v => Hh-8-(v-mn)/(mx-mn)*(Hh-20);
    spark=`<svg viewBox="0 0 ${W} ${Hh}" class="b3-sp" aria-hidden="true"><polyline points="${H.map((x,i) => `${X(i).toFixed(1)},${Y(x[1]).toFixed(1)}`).join(' ')}" fill="none" stroke="#0A84FF" stroke-width="2.2" stroke-linejoin="round"/>${H.map((x,i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(x[1]).toFixed(1)}" r="2.6" fill="#0A84FF"/>`).join('')}<text x="8" y="${Hh-1}" font-size="9" fill="currentColor" opacity=".6">${H[0][0].slice(2).replace('-','.')}</text><text x="${W-8}" y="${Hh-1}" font-size="9" fill="currentColor" opacity=".6" text-anchor="end">${H[H.length-1][0].slice(2).replace('-','.')}</text></svg>`; }
  return `<div class="card b3-card"><div class="spread"><h2>3대 운동 합계 ${tip('스쿼트·벤치프레스·데드리프트의 추정 1RM(여러 번 든 기록으로 어림한 한 번 최대 무게)을 더했어요. 스미스머신 스쿼트는 90%로 쳐요. DOTS는 몸무게가 다른 사람끼리 견줄 수 있게 바꾼 점수로, 단계는 대략적인 참고예요. 실제 1RM 도전은 보조자와 안전바를 꼭 갖추고 해요.')}</h2><label class="small" style="display:flex;gap:4px;align-items:center;white-space:nowrap">목표 <input id="b3Goal" type="number" inputmode="numeric" min="50" max="1000" step="10" value="${goal}" style="width:76px">kg</label></div>
    <div class="b3-top"><div><b>${num(tot)}</b><small>합계 kg${full?'':' (일부)'}</small></div>${full?`<div><b>${Math.round(dots)}</b><small>DOTS · ${lv[1]}</small></div><div><b>${(tot/kg).toFixed(1)}</b><small>몸무게의 배</small></div>`:''}</div>
    <div class="b3-lifts">${L.map(x => x.v>0?`<div><span>${x.n}</span><b>${x.v}kg</b></div>`:`<div class="none"><span>${x.n}</span>${x.k&&EXK[x.k]?`<button class="btn sm ghost" data-b3mv="${x.k}">기록 없음 · 보기</button>`:'<small>기구 없음</small>'}</div>`).join('')}</div>
    <div class="b3-goal"><div class="b3-bar"><i style="width:${pct.toFixed(1)}%"></i></div><span class="small muted">${tot>=goal?'목표를 넘었어요! 🎉 새 목표를 정해 봐요':`목표 ${num(goal)}kg까지 ${num(goal-tot)}kg`}</span></div>
    ${spark?`<p class="small muted" style="margin:10px 0 2px">달마다 합계(그때까지의 최고)</p>${spark}`:''}</div>`; }
function b3Redraw(){ const el=document.querySelector('.b3-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=b3CardHtml(); const n=w.firstElementChild; if(n) el.replaceWith(n); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-b3mv]'); if(b&&b.closest('.b3-card')) openMove(b.dataset.b3mv); });
document.addEventListener('change', ev => { if(ev.target&&ev.target.id==='b3Goal'){ const v=Math.round(+ev.target.value||0); if(v<50||v>1000) return; const g=LS.get('b3',null)||{}; g.goal=v; LS.set('b3',g); setTimeout(b3Redraw); } });
window.__b3={dots:b3Dots, hist:b3Hist, html:b3CardHtml};
function ratioCardHtml(){ const R=ratioScan(), have=R.filter(x => !x.none); if(!have.length) return '';
  const weak={}; have.forEach(x => { if(x.weak) weak[x.weak.id]=x.weak; });
  const row=x => { if(x.none) return `<div class="rt-row none"><span>${esc(x.name)}</span><small class="muted">${esc((x.a.v?x.b:x.a).n)} 기록이 생기면 보여요</small></div>`;
    const sc=v => Math.max(0, Math.min(100, v/(x.ideal*2)*100));
    return `<div class="rt-row ${x.st}"><div class="spread"><span>${esc(x.name)}</span><b>${x.r.toFixed(2)} <small class="muted">기준 ${x.ideal}</small></b></div>
      <div class="rt-bar"><span class="rt-band" style="left:${sc(x.lo)}%;width:${sc(x.hi)-sc(x.lo)}%"></span><i style="left:${sc(x.r)}%"></i></div>
      <small class="muted">${esc(x.a.n)} ${x.a.v}kg · ${esc(x.b.n)} ${x.b.v}kg${x.st==='ok'?' · 균형이 좋아요':` · <span class="rt-weak">${esc(x.weak.n)}</span>${josa(x.weak.n,'이','가').slice(x.weak.n.length)} 상대적으로 약해요${x.need>0?` (약 ${x.need}kg 더 들면 균형)`:''}`}</small></div>`; };
  const ws=Object.values(weak);
  return `<div class="card rt-card"><h2>근력 균형 ${tip('큰 동작끼리 추정 1회 최대 무게의 비율을 흔히 쓰는 기준과 비교해요. 초록 띠(기준 ±15%) 안이면 균형이 좋아요. 한쪽이 많이 약하면 자세가 무너지거나 다치기 쉬워서, 약한 동작을 먼저 키우면 좋아요. 기록이 적은 동작은 값이 흔들릴 수 있어요.')}</h2>
    ${R.map(row).join('')}
    ${ws.length?`<p class="small" style="margin:10px 0 6px">먼저 키울 동작</p><div class="bc-fix">${ws.filter(w => w.k&&EXK[w.k]).map(w => `<button class="chip" data-bc="${w.k}">${esc(EXK[w.k].n)}</button>`).join('')}</div>`:have.length>=2?'<p class="small rt-good">큰 동작들이 고르게 강해요. 지금처럼 같이 키워요.</p>':''}</div>`; }
/* ---------- 근력 측정 기록: 동작별 최대 반복 측정 흐름·4주 프로그램 상태·다시 잴 때, 아직 안 잰 자주 하는 무게 동작 ---------- */
function amMini(vals){ if(vals.length<2) return ''; const W=96, H=28, mn=Math.min(...vals), mx=Math.max(...vals), x=i => 3+i*(W-6)/(vals.length-1), y=v => H-4-(v-mn)/((mx-mn)||1)*(H-8);
  return `<svg class="am-mini" viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline points="${vals.map((v,i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}"/><circle cx="${x(vals.length-1).toFixed(1)}" cy="${y(vals[vals.length-1]).toFixed(1)}" r="2.6"/></svg>`; }
/* 신기록 연대기: 기록을 날짜순으로 훑어 동작별 최고(무게=추정 1RM, 맨몸=횟수/초)를 넘은 순간을 모아요. 첫 기록은 기준이라 빼요 */
function prEvents(){
  const best={}, out=[], L=S.logs.slice().sort((a,b) => a.date<b.date?-1:a.date>b.date?1:0);
  L.forEach(l => { if(l.type==='sport') return; (l.items||[]).forEach(it => { const e=EXK[it.k]; if(!e || e.u==='min') return; let v=0, w=false;
    (it.sets||[]).forEach(x => { if(x.done===false) return; if(+x.kg>0){ const q=e1rm(+x.kg, +x.reps||0); if(q>v){ v=q; w=true; } } else if(!w) v=Math.max(v, +x.reps||0); });
    if(!(v>0)) return; const b=best[it.k];
    if(!b || b.w!==w){ best[it.k]={v,w}; return; }
    if(v > b.v + (w?0.4:0.5)){ out.push({d:l.date, k:it.k, v, prev:b.v, w, u:w?'kg':e.u==='sec'?'초':'회'}); b.v=v; } }); });
  return out;
}
function prTlCardHtml(){
  const ev=prEvents(); if(!ev.length) return '';
  const t=parseYmd(today()), ym=d => d.slice(0,7), months=[];
  for(let i=5;i>=0;i--){ const d=new Date(t.getFullYear(), t.getMonth()-i, 1); months.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`); }
  const cnt=months.map(m => ev.filter(x => ym(x.d)===m).length), mx=Math.max(1,...cnt), cur=cnt[5], prv=cnt[4];
  const moves=new Set(ev.map(x => x.k)).size, rnd=x => Math.round(x*10)/10;
  const last=ev.slice(-5).reverse();
  const head=cur>prv ? `이번 달 신기록 ${cur}번, 지난달(${prv}번)보다 많아요.` : cur ? `이번 달 신기록 ${cur}번이에요.` : `이번 달은 아직 신기록이 없어요. 지난 기록에서 한 회만 더 해 보세요.`;
  return `<div class="card prt-card"><h2>신기록 연대기 ${tip('기록을 날짜순으로 훑어서 동작마다 그전 최고를 넘은 날을 모았어요. 무게 동작은 추정 1회 최대 무게, 맨몸 동작은 횟수나 초로 따져요. 동작의 첫 기록은 기준이라 세지 않아요.')}</h2>
    <p class="small muted" style="margin:0 0 8px">모두 ${ev.length}번 · ${moves}개 동작 · ${head}</p>
    <div class="prt-bars">${months.map((m,i) => `<span class="${i===5?'now':''}"><i style="height:${Math.round(cnt[i]/mx*70)}%"></i><b>${cnt[i]||''}</b><small>${+m.slice(5)}월</small></span>`).join('')}</div>
    <div class="am-lrows" style="margin-top:10px">${last.map(x => `<button class="am-lrow" data-bc="${x.k}"><span class="prt-ic">🏆</span><span class="grow"><b>${esc(EXK[x.k].n)}</b><small>${fmtDay(x.d)} · ${x.w?'추정 1회 최대 ':''}${rnd(x.prev)} → <span class="am-up">${rnd(x.v)}${x.u}</span></small></span></button>`).join('')}</div></div>`;
}
/* 오늘 계획에서 신기록이 손에 닿는 동작 표시: 추천 무게로 몇 회면 지난 최고(추정 1RM/횟수)를 넘는지 */
function prHint(e, kg, r){
  if(!e || e.u==='min' || condToday()===1 || isDeload(e.k) || (prHint.n||0)>=2) return '';
  const top=(r.target||0)+2, lo=r.lo||r.target||0;
  if(e.w && kg>0){ const b=bestE1(e.k); if(!b) return ''; const need=Math.max(1, Math.floor(30*(b/kg-1)+1e-9)+1);
    if(e1rm(kg,need)<=b) return ''; if(need<lo-1 || need>top) return ''; prHint.n=(prHint.n||0)+1; return `<br><span class="pr-hint">🏆 ${kg}kg × ${need}회면 신기록</span>`; }
  if(!e.w){ const b=bestReps(e.k); if(!b) return ''; const need=b+1; if(need<lo || need>top+1) return ''; prHint.n=(prHint.n||0)+1; return `<br><span class="pr-hint">🏆 ${need}${e.u==='sec'?'초':'회'}면 신기록</span>`; }
  return '';
}
function amLogCardHtml(){
  const all=LS.get('amrap',[]), by={}; all.forEach(x => { if(EXK[x.k]) (by[x.k]||(by[x.k]=[])).push(x); });
  const cnt={}; S.logs.forEach(l => { if(l.type==='test') return; (l.items||[]).forEach(it => { const e=EXK[it.k]; if(e && e.w && e.u==='reps' && e.t<=settings.tier && it.sets.some(x => x.done!==false && +x.kg>0)) cnt[it.k]=(cnt[it.k]||0)+1; }); });
  const untested=Object.entries(cnt).filter(([k,n]) => n>=3 && !by[k]).sort((a,b) => b[1]-a[1]).slice(0,4).map(([k]) => k);
  const ks=Object.keys(by); if(!ks.length && !untested.length) return '';
  const rows=ks.map(k => { const e=EXK[k], L=by[k], last=L[L.length-1], first=L[0], v=x => e.w ? x.e1 : x.reps, d=v(last)-v(first), days=Math.round((parseYmd(today())-parseYmd(last.d))/864e5), pg=e.w?pgNow(k):null;
    const chip=pg?`<span class="tag acc">프로그램 ${pg.wk+1}주차</span>`:days>=AM_DUE?'<span class="tag warn">다시 잴 때</span>':'';
    return {k, days, html:`<button class="am-lrow" data-bc="${k}"><span class="grow"><b>${esc(e.n)}</b><small>${e.w?`추정 1회 최대 ${Math.round(last.e1)}kg`:`최대 ${last.reps}회`} · ${fmtDay(last.d)}${L.length>1?` · 처음보다 <span class="${d>=0?'am-up':'am-dn'}">${d>=0?'+':''}${Math.round(d*10)/10}${e.w?'kg':'회'}</span>`:''}</small></span>${amMini(L.map(v))}${chip}</button>`}; })
    .sort((a,b) => b.days-a.days);
  const due=rows.filter(r => r.days>=AM_DUE).length;
  return `<div class="card am-log"><h2>근력 측정 기록 ${tip('동작 화면의 "최대 반복 측정" 결과를 모아 봐요. 6주가 지나면 다시 재 보라고 알려 주고, 4주 프로그램 중이면 몇 주차인지 보여 줘요.')}</h2>
    ${ks.length?`<p class="small muted" style="margin:0 0 8px">${ks.length}개 동작 측정${due?` · <span class="am-due">${due}개는 다시 잴 때예요</span>`:''}</p><div class="am-lrows">${rows.map(r => r.html).join('')}</div>`:'<p class="small muted" style="margin:0 0 8px">아직 측정한 동작이 없어요.</p>'}
    ${untested.length?`<p class="small" style="margin:12px 0 6px">자주 하는데 아직 안 잰 동작</p><div class="bc-fix">${untested.map(k => `<button class="chip" data-bc="${k}">${esc(EXK[k].n)}</button>`).join('')}</div>`:''}</div>`;
}
/* ---------- 1년 운동 지도: 날마다 운동 시간(분)을 53주 칸으로, 종목은 주황, 요일별 횟수 ---------- */
function yearCardHtml(){ const t=today(), end=parseYmd(t), start=parseYmd(t); start.setDate(start.getDate()-364-((start.getDay()+6)%7));
  const by={}; S.logs.forEach(l => { const o=by[l.date]||(by[l.date]={min:0, sp:false, n:0}); o.min+=l.dur||0; o.n++; if(l.type==='sport') o.sp=true; });
  const days=[]; for(const d=new Date(start); d<=end; d.setDate(d.getDate()+1)){ const k=ymd(d); days.push({k, dow:(d.getDay()+6)%7, m:d.getMonth(), dd:d.getDate(), o:by[k]}); }
  const lv=o => !o?0:o.min<20?1:o.min<40?2:o.min<60?3:4, C=13, X0=26, Y0=16; let cells='', mon='', lastM=-1, run=0, best=0, act=0, tot=0; const dc=[0,0,0,0,0,0,0];
  days.forEach((d,i) => { const w=Math.floor(i/7), L=lv(d.o); cells+=`<rect rx="2" class="${d.o&&d.o.sp&&!d.o.min?'sp':'l'+L}${d.k===t?' td':''}" x="${X0+w*C}" y="${Y0+d.dow*C}" width="${C-2.5}" height="${C-2.5}" data-yd="${d.k}"><title>${d.m+1}월 ${d.dd}일${d.o?` · ${d.o.n}번 · ${d.o.min}분`:' · 쉰 날'}</title></rect>`;
    if(d.dow===0&&d.m!==lastM){ lastM=d.m; mon+=`<text x="${X0+w*C}" y="10">${d.m+1}월</text>`; }
    if(d.o){ run++; act++; best=Math.max(best, run); tot+=d.o.min; dc[d.dow]++; } else run=0; });
  const W=X0+Math.ceil(days.length/7)*C+4, H=Y0+7*C+2, lab=['월','','수','','금','','일'].map((x,i) => x?`<text x="4" y="${Y0+i*C+9}">${x}</text>`:'').join('');
  const mx=Math.max(1, ...dc), top=dc.indexOf(Math.max(...dc)), DN=['월','화','수','목','금','토','일'];
  return `<div class="card gy-card"><div class="spread"><h2>1년 운동 지도 ${tip('최근 1년 동안 운동한 날을 칸으로 보여 줘요. 진할수록 오래 했어요. 칸을 누르면 그날 기록이 열려요.')}</h2></div>
    <div class="stats"><div class="stat"><small>운동한 날</small><b>${act}<em>일</em></b></div><div class="stat"><small>모은 시간</small><b>${tot>=600?num(Math.round(tot/60)):num(tot)}<em>${tot>=600?'시간':'분'}</em></b></div><div class="stat"><small>가장 긴 연속</small><b>${best}<em>일</em></b></div></div>
    <div class="gy-wrap"><svg class="gy-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="최근 1년 운동한 날">${mon}${lab}${cells}</svg></div>
    <div class="gy-dow">${dc.map((v,i) => `<div class="${i===top&&v?'top':''}"><span>${v}</span><i style="height:${Math.max(2, v/mx*36)}px"></i>${DN[i]}</div>`).join('')}</div>
    <p class="small muted" style="margin:6px 0 0">${act?`${DN[top]}요일에 가장 자주 운동해요.`:'운동을 마치면 날마다 한 칸씩 채워져요.'}</p></div>`; }
/* ---------- 훈련 부하: 최근 7일 운동 시간 ÷ 최근 28일 주 평균(급성:만성 비율). 0.8~1.3 알맞음, 1.5 넘으면 다칠 위험 ↑ ---------- */
function loadOn(d){ return S.logs.filter(l => l.date===d).reduce((a,l) => a+(l.dur||0), 0); }
function acwr(t=today()){ let a=0, c=0; for(let i=0;i<28;i++){ const v=loadOn(addDays(t, -i)); if(i<7) a+=v; c+=v; } const ch=c/4, first=S.logs.reduce((m,l) => l.date<m?l.date:m, '9999'), enough=first<=addDays(t, -21); return {acute:a, chronic:Math.round(ch), r:ch>0&&enough?a/ch:null}; }
function acwrZone(r){ return r==null?{k:'na', n:'기록 쌓는 중'}:r<.8?{k:'low', n:'가벼운 주'}:r<=1.3?{k:'ok', n:'알맞아요'}:r<=1.5?{k:'warn', n:'조금 많아요'}:{k:'high', n:'너무 갑자기 늘었어요'}; }
function loadCardHtml(){ const cur=acwr(), z=acwrZone(cur.r), weeks=[7,6,5,4,3,2,1,0].map(i => acwr(addDays(today(), -7*i)).r);
  if(S.logs.length<3) return '';
  const W=300, H=70, P=8, y=r => H-P-Math.min(2, r)/2*(H-2*P), x=i => P+i*(W-2*P)/7;
  const pts=weeks.map((r,i) => r==null?null:`${x(i).toFixed(1)},${y(r).toFixed(1)}`).filter(Boolean).join(' ');
  const pos=cur.r==null?0:Math.min(100, cur.r/2*100);
  const msg=z.k==='na'?'4주 넘게 기록이 쌓이면 더 정확해져요.':z.k==='low'?'평소보다 적게 했어요. 쉬어 가는 주라면 괜찮고, 아니라면 조금씩 늘려 봐요.':z.k==='ok'?'평소 하던 만큼 꾸준히 하고 있어요. 다치지 않고 늘기 좋은 범위예요.':z.k==='warn'?'평소보다 꽤 많이 했어요. 잠을 충분히 자고, 다음 운동은 강도를 조금 낮춰도 좋아요.':'한 주 사이에 운동량이 크게 늘었어요. 이럴 때 다치기 쉬워요. 하루이틀 쉬거나 가볍게 해요.';
  return `<div class="card ld-card"><div class="spread"><h2>훈련 부하 ${tip('최근 7일 운동 시간을 최근 4주 주 평균과 비교해요(급성:만성 비율). 0.8~1.3이면 알맞고, 1.5를 넘으면 갑자기 늘어 다치기 쉬운 구간이에요. 종목 연습도 함께 셉니다.')}</h2><b class="ld-tag ${z.k}">${z.n}</b></div>
    <div class="ld-gauge"><span class="z1"></span><span class="z2"></span><span class="z3"></span><span class="z4"></span>${cur.r!=null?`<i style="left:${pos.toFixed(1)}%"></i>`:''}</div>
    <div class="ld-ax"><span>0</span><span style="left:40%">0.8</span><span style="left:65%">1.3</span><span style="left:75%">1.5</span><span style="left:100%">2</span></div>
    <p class="small" style="margin:10px 0 6px"><b>${cur.r==null?'-':cur.r.toFixed(2)}</b> · 최근 7일 ${cur.acute}분 / 4주 주 평균 ${cur.chronic}분</p>
    <p class="small muted" style="margin:0">${esc(msg)}</p>
    ${pts?`<svg class="ld-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="8주 훈련 부하 흐름"><rect x="0" y="${y(1.3)}" width="${W}" height="${y(.8)-y(1.3)}" class="ld-ok"/><polyline points="${pts}"/>${weeks.map((r,i) => r==null?'':`<circle cx="${x(i).toFixed(1)}" cy="${y(r).toFixed(1)}" r="${i===7?4:2.5}" class="${acwrZone(r).k}"><title>${r.toFixed(2)}</title></circle>`).join('')}</svg><small class="muted">8주 흐름 · 초록 띠가 알맞은 범위</small>`:''}</div>`; }
function tminHtml(plan){ const m=tminToday(), O=[15,20,30,45,60].filter(x => x!==settings.minutes);
  return `<div class="cond tmin"><span class="small muted">오늘 시간</span><div class="chips"><button class="chip ${!m?'on':''}" data-tmin="0">평소 ${settings.minutes}분</button>${O.map(x => `<button class="chip ${m===x?'on':''}" data-tmin="${x}">${x}분</button>`).join('')}</div></div>
    ${m?`<p class="small cond-msg">${m<settings.minutes?`오늘은 ${m}분만 해요. 뒤쪽 동작을 덜어 ${plan.items.length}개로 줄였어요${shortDay()&&G().sets+lvl().d>2&&condToday()!==1?'. 세트도 하나씩 줄였어요':''}${shortDay()&&plan.items.some(x => EXK[x.k].u==='min')?'. 유산소는 짧게 했어요':''}. 내일은 다시 평소대로예요.`:`오늘은 ${m}분 여유가 있어요. 평소 동작을 그대로 하고, 시간이 남으면 마지막 세트에 한두 개 더 도전해 봐요.`}</p>`:''}`; }
/* 어젯밤 잠(gym.sleep {날짜:시간}): 5시간 이하면 가볍게 하는 날을 권하고, 기록 탭에서 잠과 운동량을 비교해요 */
const SLEEP_O=[[5,'5↓'],[6,'6'],[7,'7'],[8,'8'],[9,'9↑']];
/* ---------- 오늘 건강 습관 5: 운동·물·단백질·걸음·잠을 이미 적은 기록으로 한 줄에 체크, 14일 점과 4개+ 연속. 누르면 그 카드로 ---------- */
const HB=[['move','🏋️','운동'],['water','💧','물 8잔'],['prot','🥚','단백질'],['walk','👟','걸음'],['sleep','😴','잠 7시간']];
function hbDay(d){ const tg=targets(), L=S.logs.filter(l => l.date===d), ft=mealsOf(d).length?foodTotals(d):null, W=LS.get('walk',{}), H=(S.health||[]).find(h => h.date===d), steps=W[d]!=null?W[d]:(H&&H.steps)||0, goal=+LS.get('walkGoal',7000)||7000, sl=(LS.get('sleep',{})[d])||0, cups=(S.water||{})[d]||0;
  const v={move:[L.length?1:0, L.length?`${L.reduce((a,l) => a+(l.dur||0),0)}분`:'아직'], water:[Math.min(1,cups/8), `${cups}/8잔`], prot:[ft?Math.min(1,ft.p/(tg.p*.9)):0, ft?`${Math.round(ft.p)}/${tg.p}g`:'안 적음'], walk:[Math.min(1,steps/goal), steps?`${num(steps)}보`:'안 적음'], sleep:[sl?Math.min(1,sl/7):0, sl?`${sl>=9?'9+':sl}시간`:'안 적음']};
  const n=Object.values(v).filter(x => x[0]>=1).length; return {v, n}; }
function hbCardHtml(){ const t=today(), D=hbDay(t), past=Array.from({length:14},(_,i) => { const d=addDays(t,i-13); return [d, d===t?D.n:hbDay(d).n]; });
  let streak=0; for(let i=past.length-1;i>=0;i--){ if(past[i][1]>=4) streak++; else if(past[i][0]!==t) break; }
  return `<div class="card hb-card"><div class="spread"><h2>오늘 건강 습관 ${tip('이미 적은 기록으로 저절로 체크해요. 운동(몸 풀기 포함), 물 8잔, 단백질 목표 90%, 하루 걸음 목표, 어젯밤 잠 7시간. 다섯 중 넷 이상 채운 날이 이어지면 연속으로 세요. 칸을 누르면 적는 곳으로 가요.')}</h2><span class="small muted">${D.n}/5${streak>1?` · ${streak}일 연속`:''}</span></div>
    <div class="hb-row">${HB.map(([k,ic,n]) => { const [p,txt]=D.v[k]; return `<button class="hb-i${p>=1?' ok':''}" data-hbgo="${k}" style="--p:${Math.round(p*100)}"><span class="hb-ring"><i>${ic}</i></span><b>${n}</b><small>${txt}</small></button>`; }).join('')}</div>
    <div class="hb-dots" aria-label="최근 14일">${past.map(([d,n]) => `<i class="n${n}${d===t?' td':''}" title="${d} ${n}/5"></i>`).join('')}<small>14일</small></div></div>`; }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-hbgo]'); if(!b) return; const k=b.dataset.hbgo, scroll=sel => setTimeout(() => { const el=document.querySelector(sel); if(el){ el.scrollIntoView({behavior:'smooth', block:'center'}); el.classList.add('rc-flash'); setTimeout(() => el.classList.remove('rc-flash'), 1400); } }, 60);
  if(k==='water'||k==='prot'){ go('food'); scroll(k==='water'?'.cups':'#v-food .card'); }
  else if(k==='walk') scroll('.wlk-card'); else if(k==='sleep') scroll('.cond.sleep'); else scroll('#startBtn'); });
window.__hb={day:hbDay, html:hbCardHtml};
const sleepToday = () => (LS.get('sleep',{})[today()]||0);
function sleepHtml(){ const h=sleepToday(), lite=h && h<=5 && condToday()!==1;
  return `<div class="cond sleep"><span class="small muted">어젯밤 잠(시간)</span><div class="chips">${SLEEP_O.map(([v,n]) => `<button class="chip ${h===v?'on':''}" data-sleep="${v}">${n}</button>`).join('')}</div></div>
    ${lite?`<p class="small cond-msg">잠이 모자랐어요. 오늘은 가볍게 하는 게 다치지 않고 오래 가는 길이에요. <button class="btn sm" data-sleeplite style="margin-left:6px">가볍게 하기</button></p>`:h>=7&&!condToday()?'<p class="small cond-msg good">푹 잤네요! 오늘은 힘을 내기 좋은 날이에요.</p>':''}`; }
function sleepCardHtml(){ const Z=LS.get('sleep',{}), keys=Object.keys(Z).sort(); if(keys.length<3) return '';
  const days=Array.from({length:14}, (_,i) => addDays(today(), i-13)), W=300, bw=W/14, mx=10;
  const bars=days.map((d,i) => { const v=Z[d]; if(!v) return `<rect x="${i*bw+3}" y="58" width="${bw-6}" height="2" rx="1" fill="currentColor" opacity=".2"/>`; const hh=v/mx*56; return `<rect x="${i*bw+3}" y="${60-hh}" width="${bw-6}" height="${hh}" rx="3" fill="${v<=5?'#FF9F0A':v>=7?'#34C759':'var(--accent,#007AFF)'}"/>`; }).join('');
  const rec=keys.slice(-14).map(k => Z[k]), avg=rec.reduce((a,x) => a+x,0)/rec.length;
  const L=S.logs.filter(l => Z[l.date] && l.type!=='sport' && l.type!=='mob'), good=L.filter(l => Z[l.date]>=7), bad=L.filter(l => Z[l.date]<7);
  const av=a => Math.round(a.reduce((s,l) => s+(+l.vol||0),0)/a.length), cmp=good.length>=2&&bad.length>=2 ? [av(good),av(bad)] : null, pct=cmp&&cmp[1]>0 ? Math.round((cmp[0]/cmp[1]-1)*100) : null;
  return `<div class="card sl-card"><h2>잠과 운동 ${tip('오늘 탭에서 고른 어젯밤 잠 시간이에요. 7시간 이상 잔 날과 덜 잔 날의 평균 운동량을 비교해요. 각각 두 번 이상 운동한 기록이 있어야 비교해요.')}</h2>
    <p class="small muted" style="margin:0 0 6px">최근 기록 ${rec.length}일 평균 <b>${avg.toFixed(1)}시간</b> · 7시간 넘긴 날 ${rec.filter(x => x>=7).length}일</p>
    <svg viewBox="0 0 ${W} 72" class="sl-svg" aria-label="최근 14일 잠"><line x1="0" y1="${60-7/mx*56}" x2="${W}" y2="${60-7/mx*56}" stroke="#34C759" stroke-dasharray="3 3" opacity=".6"/>${bars}<text x="${W-2}" y="${60-7/mx*56-3}" text-anchor="end" font-size="9" fill="currentColor" opacity=".6">7시간</text><text x="2" y="71" font-size="9" fill="currentColor" opacity=".55">2주 전</text><text x="${W-2}" y="71" text-anchor="end" font-size="9" fill="currentColor" opacity=".55">오늘</text></svg>
    ${cmp?`<p class="small" style="margin:6px 0 0">7시간 넘게 잔 날 평균 운동량 <b>${num(cmp[0])}kg</b>, 덜 잔 날 <b>${num(cmp[1])}kg</b>${pct!=null?` (${pct>=0?pct+'% 많아요':(-pct)+'% 적어요'})`:''}. ${pct>=10?'잘 잔 날 확실히 더 잘 돼요.':'잠이 짧아도 꾸준히 해내고 있어요.'}</p>`:'<p class="small" style="margin:6px 0 0">잠 기록과 운동 기록이 더 쌓이면 잘 잔 날과 비교해 줘요.</p>'}</div>`; }
const QT_TIP=['발뒤꿈치로 쿵 내려오지 말고 발 앞쪽으로 살며시 디뎌요','덤벨·케틀벨은 매트 위에 무릎 높이에서 내려놓아요','점프 대신 한 발씩 옆으로 딛는 걸음(조용한 점핑잭)으로 바꿔요','두꺼운 매트(1.5cm 이상)나 요가 매트 두 겹이면 울림이 많이 줄어요','버피는 뛰지 말고 일어서서 팔만 위로 뻗어요','런지는 앞으로 내딛지 말고 제자리(스플릿 스쿼트)로 해요'];
function quietHtml(){ const q=settings.quiet||0, on=quietNow(), n=on?D.EX.filter(e => e.t<=settings.tier && QUIET_X.includes(e.k)).length:0, ti=QT_TIP[(new Date().getDate())%QT_TIP.length];
  return `<div class="cond qt-row"><span class="small muted">조용히 ${tip('아파트·원룸처럼 층간소음이 걱정될 때 켜요. 버피·점핑잭처럼 뛰는 동작과 러닝머신·로잉머신을 빼고 다른 동작으로 골라요. "밤에만"은 운동 시간이나 지금 시각이 밤 9시~아침 8시일 때만 켜져요.')}</span><div class="chips">${[[0,'끔'],['night','밤에만'],['on','항상']].map(([k,t]) => `<button class="chip ${q===k?'on':''}" data-quiet="${k}">${t}</button>`).join('')}</div></div>
    ${on?`<p class="small cond-msg qt-msg">🤫 조용한 운동${n?` · 뛰는 동작 ${n}개를 뺐어요`:''}. ${ti}.</p>`:''}`; }
window.__qt={now:quietNow, html:quietHtml};
function painHtml(){ const P=painSet(), n=P.length?D.EX.filter(e => e.t<=settings.tier && hurts(e.k)).length:0;
  return `<div class="cond pain"><span class="small muted">아픈 곳 ${tip('관절이 아프면 눌러 두세요. 그 관절에 부담이 큰 동작은 오늘의 운동·서킷·부위 운동에서 빼고 다른 동작으로 골라요. 다시 누르면 풀려요. 날마다 지워지지 않고 풀 때까지 이어져요.')}</span><div class="chips">${Object.keys(JOINT).map(j => `<button class="chip ${P.includes(j)?'on':''}" data-pain="${j}">${JN[j]}</button>`).join('')}</div></div>
    ${P.length?`<p class="small cond-msg">${P.map(j => JN[j]).join('·')}에 부담이 큰 동작 ${n}개는 빼고 골랐어요. 아픈 동작은 억지로 하지 말고, 통증이 며칠 넘게 가면 쉬면서 전문가와 상의해요.</p>`:''}`; }
/* ---------- 오늘 준비도: 잠·컨디션·쉬는 심박·최근 운동량(ACWR)·오늘 할 부위 피로를 0~100 하나로. 날마다 gym.ready {날짜:점수} ---------- */
function readyCalc(plan){ const F=[]; let sc=75;
  const h=sleepToday(); if(h){ const d=h>=7?8:h>=6?0:-15; sc+=d; F.push([`잠 ${h>=9?'9시간+':h<=5?'5시간 이하':h+'시간'}`, d]); }
  const c=condToday(); if(c){ const d=c===3?10:c===1?-20:0; sc+=d; F.push([c===3?'컨디션 좋음':c===1?'컨디션 힘듦':'컨디션 보통', d]); }
  const r=rhrStat(); if(r&&r.last.date===today()&&r.base){ const df=Math.round(r.last.bpm-r.base), d=df>=7?-15:df>=4?-7:df<=-2?5:0; sc+=d; F.push([`쉬는 심박 ${df>0?'+':''}${df}`, d]); }
  const a=acwr(); if(a.r!=null){ const d=a.r>1.5?-15:a.r>1.3?-8:a.r<.8?4:0; sc+=d; F.push([`최근 운동량 ${a.r.toFixed(1)}배`, d]); }
  const f=recovery(), G=[...new Set(((plan&&plan.items)||[]).map(x => EXK[x.k]&&EXK[x.k].g).filter(g => g in f))];
  if(G.length){ const mx=Math.max(...G.map(g => f[g])), worst=G.find(g => f[g]===mx), d=mx>=.7?-12:mx>=.5?-6:mx<.15?3:0; if(d) { sc+=d; F.push([d<0?`${D.GROUPS[worst]} 아직 뻐근`:'오늘 할 부위 쌩쌩', d]); } }
  return {sc:Math.max(0, Math.min(100, Math.round(sc))), F, n:F.length}; }
const readyLv=v => v>=80?['힘껏 해도 좋아요','ok']:v>=60?['평소대로 해요','mid']:v>=40?['가볍게 해요','warn']:['쉬어 가는 날','high'];
function readyHtml(plan){ let R; try{ R=readyCalc(plan); }catch(e){ return ''; }
  if(R.n<2) return `<p class="small muted rd-hint">아래에서 컨디션·잠을 눌러 주면 오늘 준비도를 알려 줘요.</p>`;
  const Z=LS.get('ready',{}); if(Z[today()]!==R.sc){ Z[today()]=R.sc; const k=Object.keys(Z).sort().slice(-60), o={}; k.forEach(x => o[x]=Z[x]); LS.set('ready', o); }
  const lv=readyLv(R.sc), C=2*Math.PI*22, wk=[]; for(let i=6;i>=0;i--){ const d=addDays(today(),-i); wk.push([d, Z[d]]); }
  const tipTxt=R.sc>=80?'몸이 준비됐어요. 오늘은 무게나 횟수를 한 칸 올려 봐도 좋아요.':R.sc>=60?'짜 둔 대로 하면 딱 좋아요.':R.sc>=40?'세트를 하나씩 줄이거나 무게를 10% 낮춰요. 컨디션에서 "힘들어요"를 누르면 자동으로 가볍게 바꿔 줘요.':'오늘은 걷기·스트레칭·몸 풀기 코스처럼 가볍게 움직이고 푹 쉬어요.';
  return `<div class="rd-card rd-${lv[1]}"><svg viewBox="0 0 56 56" class="rd-ring" aria-hidden="true"><circle cx="28" cy="28" r="22" class="rd-bg"/><circle cx="28" cy="28" r="22" class="rd-fg" stroke-dasharray="${(C*R.sc/100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 28 28)"/><text x="28" y="33" text-anchor="middle">${R.sc}</text></svg>
    <div class="grow"><b>오늘 준비도 · ${lv[0]}</b> ${tip('잠, 컨디션, 오늘 잰 쉬는 심박(평소와 차이), 최근 7일 운동량(평소 4주 대비), 오늘 할 부위의 피로를 모아 0~100으로 보여 줘요. 75에서 시작해 좋은 신호는 더하고 나쁜 신호는 빼요. 의료 판단이 아니라 오늘 강도를 고르는 참고예요.')}
      <div class="rd-f">${R.F.map(([n,d]) => `<span class="${d>0?'up':d<0?'dn':''}">${esc(n)}${d?` ${d>0?'+':''}${d}`:''}</span>`).join('')}</div>
      <p class="small rd-tip">${tipTxt}${R.sc<60&&condToday()!==1?` <button class="btn sm" data-sleeplite style="margin-left:4px">가볍게 바꾸기</button>`:''}</p>
      <div class="rd-wk">${wk.map(([d,v]) => `<i class="${v==null?'':'rd-'+readyLv(v)[1]}" title="${d}${v!=null?' '+v:''}"><u>${'일월화수목금토'[parseYmd(d).getDay()]}</u></i>`).join('')}</div></div></div>`; }
window.__ready=readyCalc;

function condHtml(){ const c=condToday(), O=[[1,'😫','힘들어요'],[2,'🙂','보통'],[3,'💪','좋아요']];
  return `<div class="cond"><span class="small muted">오늘 컨디션</span><div class="chips">${O.map(([v,i,n]) => `<button class="chip ${c===v?'on':''}" data-cond="${v}">${i} ${n}</button>`).join('')}</div></div>
    ${c===1?'<p class="small cond-msg">가볍게 하는 날이에요. 세트를 하나 줄이고(최소 2세트) 추천 무게·유산소 시간을 낮췄어요. 끝까지 하는 것만으로 충분해요.</p>':c===3?'<p class="small cond-msg good">컨디션 좋은 날이에요! 마지막 세트에서 한두 개 더 도전해 봐요.</p>':''}`; }
function condStats(){ const C=LS.get('cond',{}), by={1:[],2:[],3:[]}; S.logs.forEach(l => { const c=C[l.date]; if(c && l.type!=='sport' && l.type!=='mob') by[c].push(l); });
  return Object.entries(by).map(([c,L]) => ({c:+c, n:L.length, vol:L.length?Math.round(L.reduce((s,l) => s+(+l.vol||0),0)/L.length):0, dur:L.length?Math.round(L.reduce((s,l) => s+(+l.dur||0),0)/L.length):0})); }
function condCardHtml(){ const C=LS.get('cond',{}), days=Object.keys(C).length, R=condStats(), ok=R.filter(x => x.n>=2); if(days<3) return '';
  const nm={1:'😫 힘든 날',2:'🙂 보통인 날',3:'💪 좋은 날'}, mx=Math.max(1,...R.map(x => x.vol)), cnt=[1,2,3].map(v => Object.values(C).filter(x => x===v).length);
  const lo=R.find(x => x.c===1), hi=R.find(x => x.c===3), diff=lo&&hi&&lo.n>=2&&hi.n>=2&&lo.vol>0 ? Math.round((hi.vol/lo.vol-1)*100) : null;
  return `<div class="card cd-card"><h2>컨디션과 운동 ${tip('오늘 탭에서 고른 컨디션별로 그날 운동의 평균 운동량·시간을 비교해요. 두 번 이상 기록된 컨디션만 막대로 보여요.')}</h2>
    <p class="small muted" style="margin:0 0 8px">${days}일 기록 · 힘듦 ${cnt[0]} · 보통 ${cnt[1]} · 좋음 ${cnt[2]}</p>
    ${ok.length?ok.map(x => `<div class="cd-row"><span>${nm[x.c]}</span><div class="cd-bar"><i style="width:${Math.max(4,x.vol/mx*100)}%" class="c${x.c}"></i></div><small>${num(x.vol)}kg · ${x.dur}분</small></div>`).join(''):'<p class="small">운동한 날의 컨디션이 더 쌓이면 비교해 줘요.</p>'}
    ${diff!=null?`<p class="small" style="margin:8px 0 0">컨디션 좋은 날 운동량이 힘든 날보다 <b>${diff>=0?diff+'% 많아요':(-diff)+'% 적어요'}</b>. ${diff>=20?'잘 자고 잘 먹은 날 더 잘 돼요.':'힘든 날에도 꾸준히 해내고 있어요 👍'}</p>`:''}</div>`; }
function loadTodayLine(){ const c=acwr(); if(S.logs.length<6||c.r==null||c.r<=1.3) return ''; return `<p class="small ld-line ${c.r>1.5?'high':'warn'}">⚠ 최근 7일 운동량이 평소의 ${c.r.toFixed(1)}배예요. ${c.r>1.5?'오늘은 가볍게 하거나 쉬어 가요.':'강도를 조금 낮춰도 좋아요.'}</p>`; }
/* ---------- 이번 주 부위별 세트: 근육마다 주 10~20세트가 알맞다는 흔한 기준과 비교. 주 근육 1세트, 보조 근육 0.5세트 ---------- */
const WS_G=['chest','back','shoulder','arm','legs','glute','core'], WS_LO=10, WS_HI=20;
function weekSets(s=today()){ const f=Object.fromEntries(WS_G.map(g => [g, 0])), pp={push:0, pull:0};
  weekLogs(s).forEach(l => (l.items||[]).forEach(it => { const e=EXK[it.k]; if(!e) return; const n=(it.sets||[]).filter(x => x.done!==false).length; if(!n) return;
    const add=(g,m) => { if(g in f) f[g]+=n*m; };
    add(e.g, 1); if(e.p==='push'){ add('shoulder', .5); add('arm', .5); pp.push+=n; } if(e.p==='pull'){ add('arm', .5); pp.pull+=n; }
    if(['squat','lunge'].includes(e.p)) add(e.g==='glute'?'legs':'glute', .5); if(e.p==='hinge'){ add(e.g==='glute'?'legs':'glute', .5); add('back', .5); } }));
  for(const g in f) f[g]=Math.round(f[g]*2)/2; return {f, pp}; }
function wsPick(g){ return D.EX.filter(e => e.g===g && e.t<=settings.tier && e.u!=='min').sort((a,b) => (b.t-a.t) || (bestE1(b.k)||0)-(bestE1(a.k)||0)).slice(0,2); }
/* ---------- 주간 권장 운동량: 세계보건기구(WHO) 성인 기준 중강도 유산소 주 150분(격렬하면 1분=2분, 300분이면 더 좋음) + 근력 운동 주 2일. whmWeek(월요일): 종목·인터벌·분 단위 동작을 MET(기록 kcal÷몸무게·시간)로 중강도 3~6/격렬 6+ 나눔, 근력은 무게·맨몸 동작 세트가 있는 날. 8주 막대·연속 주, 65세+ 균형 운동 안내 ---------- */
function whmMet(l, mins){ if(l.kcal&&mins>0) return l.kcal/(bw()*mins/60); return 5; }
function whmWeek(ws){ const we=addDays(ws,6), L=S.logs.filter(l => l.date>=ws&&l.date<=we&&l.type!=='test'&&l.type!=='mob'); let mod=0, vig=0; const sd=new Set();
  L.forEach(l => { const its=l.items||[];
    if(l.type==='sport'||l.type==='ivl'){ const m=+l.dur||0, met=whmMet(l,m); if(met>=6) vig+=m; else if(met>=3) mod+=m; return; }
    let cm=0, cmet=0, st=false; its.forEach(it => { const e=EXK[it.k]; if(!e) return; const ds=(it.sets||[]).filter(x => x.done!==false&&(+x.reps>0));
      if(e.u==='min'||e.p==='cardio'){ const m=e.u==='min'?ds.reduce((a,x) => a+(+x.reps||0),0):0; cm+=m; cmet=Math.max(cmet,e.met||5); }
      else if(e.p!=='mob'&&e.g!=='mobility'&&ds.length) st=true; });
    if(cm){ if(cmet>=6) vig+=cm; else mod+=cm; } if(st) sd.add(l.date); });
  return {ws, mod:Math.round(mod), vig:Math.round(vig), eq:Math.round(mod+vig*2), sd:sd.size}; }
function whmData(){ const w0=weekStart(today()), W=[]; for(let i=7;i>=0;i--) W.push(whmWeek(addDays(w0,-7*i))); const cur=W[W.length-1], ok=w => w.eq>=150&&w.sd>=2;
  let streak=0; for(let i=W.length-2;i>=0;i--){ if(ok(W[i])) streak++; else break; } if(ok(cur)) streak++;
  const first=S.logs.length?S.logs.reduce((a,l) => l.date<a?l.date:a, today()):today(), W2=W.filter(w => addDays(w.ws,6)>=first);
  return {W:W2.length?W2:[cur], cur, streak, okN:W2.slice(0,-1).filter(ok).length, past:Math.max(0,W2.length-1), ok}; }
function whmCardHtml(){ if(S.logs.length<2) return ''; const D=whmData(), c=D.cur, dow=(parseYmd(today()).getDay()+6)%7, left=6-dow, a=Math.min(100,c.eq/150*100), sp=Math.min(100,c.sd/2*100);
  const needA=Math.max(0,150-c.eq), needS=Math.max(0,2-c.sd), age=+settings.age||0;
  let msg; if(D.ok(c)) msg=c.eq>=300?'이번 주 권장량을 넉넉히 채웠어요. 더 큰 건강 효과 구간(300분+)이에요.':'이번 주 권장량을 채웠어요! 남은 날은 가볍게 움직이거나 쉬어도 좋아요.';
    else msg=`${needA?`유산소 ${needA}분${left?` (남은 ${left+1}일, 하루 약 ${Math.ceil(needA/(left+1))}분 · 빠르게 걷기도 돼요)`:''}`:''}${needA&&needS?', ':''}${needS?`근력 운동 ${needS}번`:''}만 더 하면 이번 주 권장량이에요.`;
  const mx=Math.max(300, ...D.W.map(w => w.eq)), bars=D.W.map(w => `<div class="whm-b${D.ok(w)?' ok':''}${w===c?' cur':''}" title="${w.ws.slice(5).replace('-','/')} 주 · 유산소 ${w.eq}분 · 근력 ${w.sd}일"><i style="height:${Math.max(3,Math.min(100,w.eq/mx*100)).toFixed(0)}%"></i><span>${'●'.repeat(Math.min(3,w.sd))||'·'}</span></div>`).join('');
  return `<div class="card whm-card"><div class="spread"><h2>주간 권장 운동량 ${tip('세계보건기구(WHO)는 성인에게 한 주에 중간 강도 유산소 150~300분(숨이 차지만 말은 할 수 있는 정도), 또는 격렬한 유산소 75~150분과 큰 근육을 쓰는 근력 운동 2일 이상을 권해요. 여기서는 격렬한 운동 1분을 2분으로 쳐요. 종목·인터벌·러닝머신 같은 분 단위 기록을 기록된 열량으로 강도를 나눠 세고, 근력은 무게·맨몸 동작을 한 날을 세요. 걸음 수는 넣지 않았어요.')}</h2><span class="small muted">${D.streak?`${D.streak}주 연속 채움`:`지난 ${D.past}주 중 ${D.okN}주`}</span></div>
    <div class="whm-rows"><div><div class="spread small"><span>🫀 유산소 (중강도 환산)</span><b>${c.eq} / 150분</b></div><div class="whm-bar${c.eq>=150?' ok':''}"><i style="width:${a.toFixed(1)}%"></i></div><small class="muted">중강도 ${c.mod}분${c.vig?` · 격렬 ${c.vig}분(×2)`:''}</small></div>
      <div><div class="spread small"><span>💪 근력 운동</span><b>${c.sd} / 2일</b></div><div class="whm-bar${c.sd>=2?' ok':''}"><i style="width:${sp.toFixed(1)}%"></i></div></div></div>
    <p class="small" style="margin:8px 0 6px">${msg}${age>=65?' 65세 이상은 균형 운동도 주 3일 넣으면 넘어짐을 막는 데 좋아요.':''}</p>
    ${D.W.length>1?`<div class="whm-wk">${bars}</div><div class="small muted" style="font-size:11px">막대 = 유산소 분 · 점 = 근력 운동 날 · 초록 = 둘 다 채운 주</div>`:''}</div>`; }
window.__whm={week:whmWeek, data:whmData, html:whmCardHtml};
function weekSetsCardHtml(){ const {f, pp}=weekSets(), prev=weekSets(addDays(weekStart(today()), -7)).f, any=WS_G.some(g => f[g]>0);
  const dow=(parseYmd(today()).getDay()+6)%7, left=6-dow;
  const low=WS_G.filter(g => f[g]<WS_LO).sort((a,b) => f[a]-f[b]), high=WS_G.filter(g => f[g]>WS_HI);
  const mx=Math.max(24, ...WS_G.map(g => f[g]));
  const x=v => (Math.min(v, mx)/mx*100).toFixed(1);
  const ratio=pp.push+pp.pull>=6 ? pp.push/Math.max(1, pp.pull) : null;
  const rmsg=ratio==null?'':ratio>1.5?`밀기 ${pp.push}세트 · 당기기 ${pp.pull}세트예요. 등 운동을 조금 더 하면 어깨가 편해져요.`:ratio<.67?`당기기 ${pp.pull}세트 · 밀기 ${pp.push}세트예요. 가슴·어깨 미는 운동도 챙겨 보세요.`:`밀기 ${pp.push} · 당기기 ${pp.pull}세트로 균형이 좋아요.`;
  const pick=low.slice(0,2).map(g => ({g, ex:wsPick(g)})).filter(o => o.ex.length);
  const msg=!any?'이번 주 기록이 아직 없어요. 운동을 마치면 부위마다 몇 세트 했는지 여기에 쌓여요.'
    : !low.length?'모든 부위가 이번 주 알맞은 양을 채웠어요. 잘하고 있어요!'
    : left<=0?`${josa(low.slice(0,3).map(g => D.GROUPS[g]).join('·'),'이','가')} 이번 주에 조금 모자랐어요. 다음 주에 먼저 챙겨 봐요.`
    : `${josa(low.slice(0,3).map(g => D.GROUPS[g]).join('·'),'이','가')} 아직 모자라요. 남은 ${left}일 동안 채워 볼까요?`;
  return `<div class="card ws-card"><h2>이번 주 부위별 세트 ${tip('근육마다 한 주에 10~20세트를 하면 잘 자란다는 흔한 기준과 비교했어요. 그 부위가 주인공인 동작은 1세트, 거드는 부위는 0.5세트로 셉니다(예: 벤치 프레스는 가슴 1, 어깨·팔 0.5). 초록 띠가 알맞은 범위, 세로 점선은 지난주예요.')}</h2>
    <div class="ws-rows">${WS_G.map(g => { const v=f[g], c=v>WS_HI?'hi':v>=WS_LO?'ok':'lo';
      return `<div class="ws-row"><span class="ws-n">${D.GROUPS[g]}</span><div class="ws-bar"><span class="ws-zone" style="left:${x(WS_LO)}%;width:${(x(WS_HI)-x(WS_LO)).toFixed(1)}%"></span><i class="${c}" style="width:${x(v)}%"></i>${prev[g]>0?`<span class="ws-prev" style="left:${x(prev[g])}%" data-tip="지난주 ${prev[g]}세트"></span>`:''}</div><b class="${c}">${v}</b></div>`; }).join('')}</div>
    <p class="small ws-msg">${esc(msg)}${high.length?` ${josa(high.map(g => D.GROUPS[g]).join('·'),'은','는')} 20세트를 넘었어요. 회복도 챙겨요.`:''}</p>
    ${rmsg?`<p class="small ws-msg">${esc(rmsg)}</p>`:''}
    ${left>0&&pick.length?`<div class="ws-pick">${pick.map(o => `<div><small>${D.GROUPS[o.g]} 채우기 · ${Math.max(1, Math.ceil(WS_LO-f[o.g]))}세트</small>${o.ex.map(e => `<button class="chip" data-move="${e.k}">${esc(e.n)}</button>`).join('')}</div>`).join('')}</div>`:''}</div>`; }

/* ---------- 자세 점수 흐름: 카메라 따라 하기(S.cam)의 동작별 점수 변화. 최근 쓴 동작 4개, 최근 10번 선, 처음 3번 평균 대비 최근 3번 평균 ---------- */
function formTrend(){ const by={}; S.cam.forEach((c,i) => { if(!(c.score>0) || !EXK[c.k]) return; (by[c.k]||(by[c.k]={k:c.k, v:[], last:0})).v.push(c.score); by[c.k].last=i; });
  const avg=a => a.reduce((x,y) => x+y, 0)/a.length;
  return Object.values(by).sort((a,b) => b.last-a.last).slice(0,4).map(o => { const v=o.v.slice(-10), n=o.v.length;
    const up=n>=4 ? Math.round(avg(o.v.slice(-3))-avg(o.v.slice(0,3))) : null; return {k:o.k, v, n, now:v[v.length-1], best:Math.max(...o.v), up}; }); }
function formCardHtml(){ const L=formTrend(); if(!L.length) return `<div class="card fm-card"><h2>자세 점수 흐름</h2><div class="empty"><b>카메라로 따라 하면 쌓여요</b>동작마다 자세 점수가 어떻게 좋아지는지 보여 줘요.</div></div>`;
  const weak=L.filter(x => x.n>=2).sort((a,b) => a.now-b.now)[0];
  return `<div class="card fm-card"><h2>자세 점수 흐름 ${tip('카메라 따라 하기에서 받은 자세 점수예요. 선은 최근 10번, 오른쪽 숫자는 처음 세 번 평균보다 최근 세 번 평균이 얼마나 좋아졌는지예요(4번 넘게 하면 보여요).')}</h2>
    <div class="list">${L.map(x => `<div class="li"><div class="grow"><b>${esc(EXK[x.k].n)}</b><small>${x.n}번 · 최고 ${x.best}점</small></div>${spark(x.v)}<b class="fm-now ${x.now>=75?'ok':'warn'}"><span>${x.now}<em>점</em></span>${x.up!=null?`<small class="${x.up>=0?'up':'down'}">${x.up>=0?'+':''}${x.up}</small>`:''}</b></div>`).join('')}</div>
    ${weak&&weak.now<75?`<div class="fm-tip"><span>${esc(EXK[weak.k].n)} 자세가 가장 아쉬워요. 거울 보며 한 번 더 해 볼까요?</span><button class="btn sm" data-fgo="${weak.k}">${ico('cam')}다시 해 보기</button></div>`:''}</div>`; }

/* ---------- 이번 주 도전 동작: 월요일마다 맨몸 동작 하나, 카메라가 센 바른 자세 횟수(버티기는 초)를 한 주 동안 더해 겨뤄요 ----------
   공용 game_scores(game='gym', board 'week:YYYY-WW:chl:<동작>'). week로 시작해 라운지 순위 소식은 안 생겨요. 기구 없이 누구나 할 수 있는 동작만 돌려요. */
const CHL_MOVES = ['squat','pushup','lunge','jack','bridge','crunch','plank','kneepush'];
function chlMove(){ const wk=isoWeek(today()), [y,w]=wk.split('-').map(Number); return CHL_MOVES[(y*53+w)%CHL_MOVES.length]; }
const chlBoard = () => `week:${isoWeek(today())}:chl:${chlMove()}`;
function chlMine(){ const ws=weekStart(today()), k=chlMove(); return S.cam.filter(c => c.date>=ws && c.k===k).reduce((a,c) => a+(c.good||0), 0); }
async function chlSubmit(){ const u=await sbUser(); if(!u) return false; const v=chlMine(); if(v<=0) return false;
  await sbReq('/rest/v1/game_scores', {method:'POST', headers:{'Content-Type':'application/json', Prefer:'return=minimal'}, body:JSON.stringify([{game:'gym', board:chlBoard(), nickname:nickOf(u), score:Math.min(v, 20000), detail:{k:chlMove()}}])}); return true; }
/* ---------- 이달의 운동 빙고: 달마다 섞이는 4×4 칸, 기록으로 저절로 채워지고(직접 칸은 눌러서) 줄마다 포인트 ---------- */
const BNG_POOL=[
  ['w3','📅','한 주에 3번',m => { const W={}; m.L.forEach(l => { const w=weekStart(l.date); (W[w]=W[w]||new Set()).add(l.date); }); return Object.values(W).some(x => x.size>=3); }],
  ['ten','🔟','이달 10번 운동',m => m.days.size>=10],
  ['new','✨','처음 해 본 동작',m => { const f=exFirsts(); return Object.values(f).some(d => d>=m.from&&d<=m.to); }],
  ['pr','🏆','신기록 하나',m => prEvents().some(e => e.d>=m.from&&e.d<=m.to)],
  ['long','⏱️','60분 넘게 운동',m => m.L.some(l => +l.dur>=60)],
  ['early','🌅','아침 9시 전 운동',m => m.L.some(l => l.start&&new Date(l.start).getHours()<9)],
  ['mob','🧘','몸 풀기 코스',m => m.A.some(l => l.type==='mob')],
  ['sport','🏸','종목 운동',m => m.A.some(l => l.type==='sport')],
  ['run5','🏃','5km 달리기',m => m.A.some(l => l.type==='sport'&&l.sport==='run'&&+((l.sp||{}).dist)>=5)],
  ['steps','👟','하루 만 걸음',m => { const w=LS.get('walk',{})||{}; return Object.entries(w).some(([d,v]) => d>=m.from&&d<=m.to&&+v>=10000); }],
  ['stairs','🪜','하루 계단 20층',m => { const w=LS.get('stairs',{})||{}; return Object.entries(w).some(([d,v]) => d>=m.from&&d<=m.to&&+v>=20); }],
  ['weekend','🎉','주말 운동',m => m.L.some(l => { const g=parseYmd(l.date).getDay(); return g===0||g===6; })],
  ['streak3','🔥','사흘 연속',m => { const D=[...m.days].sort(); for(let i=2;i<D.length;i++) if(addDays(D[i-2],2)===D[i]&&addDays(D[i-1],1)===D[i]) return true; return false; }],
  ['mood','😊','개운한 운동 3번',m => m.L.filter(l => +l.mood===3).length>=3],
  ['vid','📺','영상 따라 하기',m => m.A.some(l => l.vid)],
  ['rcv','🧖','회복 루틴 60분',m => { const r=LS.get('rcv',[])||[]; return r.filter(x => x.d>=m.from&&x.d<=m.to).reduce((a,x) => a+(+x.min||0),0)>=60; }],
  ['sets100','💪','이달 세트 100개',m => m.L.reduce((a,l) => a+(l.items||[]).reduce((b,it) => b+(it.sets||[]).filter(z => z.done!==false).length,0),0)>=100],
  ['m:friend','🤝','친구·가족과 함께',null],['m:place','📍','새 장소에서 운동',null],['m:stretch','🌙','자기 전 스트레칭',null],['m:stairs','🏢','엘리베이터 대신 계단',null],['m:water','💧','하루 물 2L',null],['m:photo','📸','운동 인증 사진',null],['m:outdoor','🌳','밖에서 운동',null]];
function bngYm(d){ return (d||today()).slice(0,7); }
function bngSeed(ym){ let h=2166136261; for(const c of 'bingo'+ym){ h^=c.charCodeAt(0); h=Math.imul(h,16777619); } return ()=>{ h^=h<<13; h^=h>>>17; h^=h<<5; return ((h>>>0)%10000)/10000; }; }
function bngTiles(ym){ const r=bngSeed(ym), auto=BNG_POOL.filter(x => x[3]), man=BNG_POOL.filter(x => !x[3]), sh=A => A.map(x => [r(),x]).sort((a,b) => a[0]-b[0]).map(x => x[1]);
  const pick=[...sh(auto).slice(0,12), ...sh(man).slice(0,4)]; return sh(pick); }
function bngState(ym){ ym=ym||bngYm(); const from=ym+'-01', [Y,M]=ym.split('-').map(Number), to=`${ym}-${pad(new Date(Y,M,0).getDate())}`;
  const A=S.logs.filter(l => l.date>=from&&l.date<=to), L=A.filter(l => l.type!=='test'), m={from,to,A,L,days:new Set(L.map(l => l.date))}, G=LS.get('bingo',{})||{}, g=G[ym]||{};
  const T=bngTiles(ym).map(x => ({id:x[0],ic:x[1],n:x[2],man:!x[3],ok:x[3]?(()=>{ try{ return !!x[3](m); }catch(e){ return false; } })():!!(g.man||{})[x[0]]}));
  const lines=[]; for(let i=0;i<4;i++){ lines.push([0,1,2,3].map(j => i*4+j)); lines.push([0,1,2,3].map(j => j*4+i)); } lines.push([0,5,10,15],[3,6,9,12]);
  const done=lines.filter(l => l.every(i => T[i].ok)); return {ym,T,lines:done,n:T.filter(t => t.ok).length,paid:+g.paid||0}; }
function bngPay(st){ if(st.lines.length<=st.paid) return 0; const G=LS.get('bingo',{})||{}, g=G[st.ym]||(G[st.ym]={}), add=st.lines.length-(+g.paid||0); g.paid=st.lines.length;
  for(const k of Object.keys(G)) if(k<bngYm(addDays(today(),-370))) delete G[k]; LS.set('bingo',G); wkgPoints(10*add); return add; }
function bngCardHtml(){ const st=bngState(), M=+st.ym.slice(5), left=new Date(+st.ym.slice(0,4),M,0).getDate()-parseYmd(today()).getDate();
  const add=bngPay(st); if(add) setTimeout(() => toast(`빙고 ${add}줄! 누크 포인트 +${10*add}`),300);
  const inLine=new Set(st.lines.flat());
  return `<div class="card bng-card"><div class="spread"><h2>${M}월 운동 빙고 ${tip('달마다 새로 섞이는 16칸이에요. 운동 기록·걸음·계단 같은 걸로 저절로 채워지는 칸이 12개, 내가 눌러 채우는 칸(점선)이 4개예요. 가로·세로·대각선 한 줄을 채울 때마다 누크 포인트 10점을 받아요.')}</h2><span class="small muted">${st.n}/16 · 빙고 ${st.lines.length}줄</span></div>
    <div class="bng-g">${st.T.map((t,i) => `<${t.man?`button data-bngm="${t.id}"`:'div'} class="bng-c${t.ok?' ok':''}${t.man?' man':''}${inLine.has(i)?' ln':''}" title="${esc(t.n)}"><span>${t.ic}</span><small>${esc(t.n)}</small>${t.ok?'<i>✓</i>':''}</${t.man?'button':'div'}>`).join('')}</div>
    <p class="small muted" style="margin:8px 0 0">${st.lines.length>=10?'모든 줄을 채웠어요! 🎉':st.n>=12?'거의 다 왔어요!':left<=7?`이달이 ${left+1}일 남았어요`:'점선 칸은 직접 눌러 채워요'}</p></div>`; }
function bngRedraw(){ const el=document.querySelector('.bng-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=bngCardHtml(); el.replaceWith(w.firstElementChild); }
document.addEventListener('click', ev => { const b=ev.target.closest('[data-bngm]'); if(!b) return; const ym=bngYm(), G=LS.get('bingo',{})||{}, g=G[ym]||(G[ym]={}); g.man=g.man||{};
  if(g.man[b.dataset.bngm]) delete g.man[b.dataset.bngm]; else g.man[b.dataset.bngm]=today(); LS.set('bingo',G); bngRedraw(); });
window.__bng={state:bngState, tiles:bngTiles, html:bngCardHtml};
/* ---------- 나만의 30일 도전: 맨몸 동작 하나를 정해 날마다 조금씩 늘리기(7일째마다 쉬기 선택), 한 날은 운동 기록에도 남김. gym.thd {cur{k,start,base,inc,rest,log{날:{n,id}}},hist[] 10} ---------- */
let THD_EDIT=false;
function thdMoves(){ return D.EX.filter(e => e.t===0&&!e.w&&(e.u==='reps'||e.u==='sec')&&e.p!=='mob'); }
function thdSt(){ return Object.assign({cur:null,hist:[]}, LS.get('thd',{})); }
function thdIdx(c,d){ return Math.round((parseYmd(d)-parseYmd(c.start))/864e5); }
function thdRest(c,i){ return !!c.rest&&i%7===6; }
function thdTarget(c,i){ let n=0; for(let j=0;j<i;j++) if(!thdRest(c,j)) n++; return c.base+c.inc*n; }
function thdInfo(c){ const t=today(), ti=thdIdx(c,t), cells=[]; let done=0, need=0, streak=0, run=0;
  for(let i=0;i<30;i++){ const d=addDays(c.start,i), r=thdRest(c,i), L=c.log[d], tg=thdTarget(c,i); let st=r?'rest':L?(L.n>=tg?'ok':'part'):d<t?'miss':d===t?'now':'fut';
    if(!r&&d<=t){ need+=d<t||L?1:0; } if(st==='ok'||st==='part') done++; cells.push({i,d,st,tg,n:L?L.n:0}); }
  for(let i=Math.min(29,ti);i>=0;i--){ const x=cells[i]; if(x.st==='rest') continue; if(x.st==='ok'||x.st==='part'){ streak++; } else if(x.st==='now') continue; else break; }
  const total=cells.filter(x => x.st!=='rest').length; return {cells, ti, done, total, streak, over:ti>29}; }
function thdFinish(st, why){ const c=st.cur; if(!c) return; const I=thdInfo(c), pct=Math.round(I.done/I.total*100), last=c.base+c.inc*(I.total-1);
  st.hist=[{k:c.k, start:c.start, end:today(), done:I.done, total:I.total, top:Math.max(0,...Object.values(c.log).map(x => x.n)), goal:last, why}].concat(st.hist||[]).slice(0,10); st.cur=null; LS.set('thd',st);
  if(why==='end'&&pct>=80){ wkgPoints(20); toast(`30일 도전 ${pct}% 완주! 누크 포인트 +20`); } }
function thdForm(){ const L=thdMoves(), k0=(L.find(e => e.k==='pushup')||L[0]).k;
  return `<div class="thd-f"><label class="w2">동작<select id="thdK">${L.map(e => `<option value="${e.k}"${e.k===k0?' selected':''}>${esc(e.n)}${e.u==='sec'?' (초)':''}</option>`).join('')}</select></label>
    <label>첫날 목표<input type="number" id="thdB" min="1" max="300" value="10" inputmode="numeric"></label><label>날마다 더하기<select id="thdI"><option value="1">+1</option><option value="2" selected>+2</option><option value="3">+3</option><option value="5">+5</option><option value="10">+10</option></select></label>
    <label class="w2 thd-ck"><input type="checkbox" id="thdR" checked> 7일째마다 쉬기(쉬는 날은 늘리지 않아요)</label><p class="small muted w2" id="thdPrev" style="margin:0">${thdPrevTxt(k0,10,2,true)}</p>
    <div class="row w2" style="gap:6px;justify-content:flex-end">${thdSt().cur?'<button class="btn sm ghost" data-thd="cancel">취소</button>':''}<button class="btn sm primary" data-thd="start">오늘 시작</button></div></div>`; }
function thdPrevTxt(k,b,inc,r){ if(k==null){ k=($('#thdK')||{}).value; b=+(($('#thdB')||{}).value)||0; inc=+(($('#thdI')||{}).value)||1; r=($('#thdR')||{}).checked; } const e=EXK[k]; if(!e||!b) return ''; const c={base:b,inc,rest:r?1:0}, last=thdTarget(c,29), u=e.u==='sec'?'초':'회';
  return `30일째 목표 ${last}${u}${last>(e.u==='sec'?300:150)?' · 꽤 많아요. 더하기를 줄여 봐요':''}`; }
function thdCardHtml(){ const st=thdSt(), c=st.cur;
  const head=`<div class="spread"><h2>📅 나만의 30일 도전 ${tip('맨몸 동작 하나를 골라 첫날 목표와 날마다 더할 수를 정해요. 30일 동안 하루 목표가 조금씩 올라가요. "7일째마다 쉬기"를 켜면 일곱째 날마다 쉬고 그날은 늘리지 않아요. 한 날을 누르면 운동 기록에도 남아요. 못 한 날이 있어도 다음 날 목표는 그대로 올라가니 할 수 있는 만큼만 해요. 30일 중 80% 넘게 하면 누크 포인트 20점을 받아요. 아프면 쉬어요.')}</h2>${c&&!THD_EDIT?'<button class="btn sm ghost" data-thd="new">바꾸기</button>':''}</div>`;
  if(!c||THD_EDIT){ const H=(st.hist||[])[0]; return `<div class="card thd-card">${head}${!c?'<p class="small" style="margin:0 0 6px">하루 몇 분이면 되는 작은 도전으로 30일을 채워 봐요.</p>':''}${thdForm()}${H?`<p class="small muted" style="margin:8px 0 0">지난 도전: ${esc((EXK[H.k]||{}).n||H.k)} ${H.done}/${H.total}일 · 최고 ${H.top}${(EXK[H.k]||{}).u==='sec'?'초':'회'}</p>`:''}</div>`; }
  const e=EXK[c.k]||{n:c.k,u:'reps'}, u=e.u==='sec'?'초':'회', I=thdInfo(c), t=today();
  if(I.over){ thdFinish(st,'end'); return thdCardHtml(); }
  const ti=I.ti, rest=thdRest(c,ti), tg=thdTarget(c,ti), L=c.log[t];
  const now=rest?`<div class="thd-now rest"><b>오늘은 쉬는 날 🌿</b><small>내일 목표 ${thdTarget(c,ti+1)}${u}</small></div>`
    :L?`<div class="thd-now ok"><b>${ti+1}일째 ${L.n}${u} 했어요 ✓</b><small>${L.n>=tg?'목표 달성!':`목표 ${tg}${u} 중 ${L.n}${u}`} · 내일 ${thdTarget(c,ti+1)}${u}</small><button class="btn sm ghost" data-thd="undo">↺ 되돌리기</button></div>`
    :`<div class="thd-now"><div class="grow"><small>${ti+1}일째 오늘 목표</small><b>${esc(e.n)} ${tg}${u}</b>${e.u!=='sec'&&tg>=30?`<small>${Math.ceil(tg/Math.min(25,Math.ceil(tg/3)))}세트로 나눠도 돼요</small>`:''}</div><div class="thd-in"><input type="number" id="thdN" min="1" max="999" value="${tg}" inputmode="numeric" aria-label="한 ${u==='초'?'초':'횟수'}"><button class="btn primary" data-thd="done">✓ 했어요</button></div></div>`;
  const grid=I.cells.map(x => `<i class="thd-c ${x.st}${x.i===ti?' td':''}" title="${x.i+1}일째 ${x.st==='rest'?'쉬는 날':`목표 ${x.tg}${u}${x.n?` · ${x.n}${u}`:''}`}">${x.st==='rest'?'·':x.i+1}</i>`).join('');
  return `<div class="card thd-card">${head}<p class="small muted" style="margin:0 0 6px">${esc(e.n)} · 첫날 ${c.base}${u}, 날마다 +${c.inc}${u}${c.rest?' · 7일째 쉼':''} · ${I.done}/${I.total}일 했어요${I.streak>=2?` · ${I.streak}일 연속 🔥`:''}</p>${now}<div class="thd-grid">${grid}</div>
    <div class="row" style="justify-content:flex-end;margin-top:6px"><button class="btn sm ghost" data-thd="quit">${THD_QUIT?'한 번 더 누르면 그만둬요':'그만두기'}</button></div></div>`; }
let THD_QUIT=false;
function thdRedraw(){ const el=document.querySelector('.thd-card'); if(!el) return; const w=document.createElement('div'); w.innerHTML=thdCardHtml(); el.replaceWith(w.firstElementChild); const p=$('#thdPrev'); if(p) p.textContent=thdPrevTxt(); }
document.addEventListener('click', ev => { const b=ev.target.closest('.thd-card [data-thd]'); if(!b) return; const a=b.dataset.thd, st=thdSt(), c=st.cur; if(a!=='quit') THD_QUIT=false;
  if(a==='new'){ THD_EDIT=true; return thdRedraw(); } if(a==='cancel'){ THD_EDIT=false; return thdRedraw(); }
  if(a==='start'){ const k=$('#thdK').value, base=Math.round(+$('#thdB').value||0), inc=+$('#thdI').value||1; if(!EXK[k]) return; if(!(base>=1&&base<=300)) return toast('첫날 목표를 1~300 사이로 적어 주세요');
    if(c) thdFinish(st,'change'); const s2=thdSt(); s2.cur={k, start:today(), base, inc, rest:$('#thdR').checked?1:0, log:{}}; LS.set('thd',s2); THD_EDIT=false; toast('30일 도전을 시작했어요! 오늘부터 하루씩'); return thdRedraw(); }
  if(!c) return; const t=today(), e=EXK[c.k];
  if(a==='done'){ const n=Math.round(+(($('#thdN')||{}).value)||0); if(!(n>=1&&n<=999)) return toast('한 만큼 숫자로 적어 주세요'); const sec=e.u==='sec'?n:n*3, min=Math.max(1,Math.round(sec/60)), now=Date.now(), id=uid();
    S.logs.push({id, date:t, type:'ivl', name:`30일 도전 · ${e.n}`, sub:`${thdIdx(c,t)+1}일째`, start:now-sec*1000, end:now, dur:min, vol:0, kcal:Math.round((e.met||4)*bw()*sec/3600), items:[{k:c.k, sets:[{kg:'', reps:String(n), done:true}]}]});
    saveLogs(); try{ syncLink(); }catch(er){} c.log[t]={n,id}; LS.set('thd',st); const tg=thdTarget(c,thdIdx(c,t)); toast(n>=tg?`${thdIdx(c,t)+1}일째 성공! 💪`:'기록했어요. 할 수 있는 만큼이 최고예요'); return thdRedraw(); }
  if(a==='undo'){ const L=c.log[t]; if(!L) return; S.logs=S.logs.filter(l => l.id!==L.id); saveLogs(); delete c.log[t]; LS.set('thd',st); return thdRedraw(); }
  if(a==='quit'){ if(!THD_QUIT){ THD_QUIT=true; return thdRedraw(); } THD_QUIT=false; thdFinish(st,'quit'); return thdRedraw(); } });
document.addEventListener('input', ev => { if(['thdK','thdB','thdI','thdR'].includes(ev.target.id)){ const p=$('#thdPrev'); if(p) p.textContent=thdPrevTxt(); } });
document.addEventListener('change', ev => { if(['thdK','thdI','thdR'].includes(ev.target.id)){ const p=$('#thdPrev'); if(p) p.textContent=thdPrevTxt(); } });
window.__thd={st:thdSt, info:thdInfo, target:thdTarget, html:thdCardHtml};
function chlCardHtml(){ const k=chlMove(), e=EXK[k], unit=e&&e.u==='sec'?'초':'회', mine=chlMine();
  return `<div class="card chl-card" id="chlCard"><div class="spread"><h2>이번 주 도전 동작 ${tip('월요일마다 바뀌어요. 카메라로 따라 하면 바른 자세로 한 횟수(버티기는 초)만 세서 한 주 동안 더해요. 맨몸 동작이라 누구나 같은 조건으로 겨뤄요.')}</h2><span class="tag acc">${esc(lgLeft())}</span></div>
    <div class="chl-row"><div class="grow"><b class="chl-move">${esc(e?e.n:k)}</b><small>내 기록 <b>${num(mine)}${unit}</b> · 바른 자세만 세요</small></div><button class="btn primary" id="chlGo">${ico('cam')}도전하기</button></div>
    <div id="chlTop" class="chl-top"></div></div>`; }
async function chlLoad(){ const box=$('#chlTop'); if(!box) return; const go=$('#chlGo'); go && (go.onclick=() => followMove(chlMove(), null, {}));
  if(!sbOn()){ box.innerHTML=''; return; }
  try{ const u=await sbUser(), k=chlMove(), unit=EXK[k]&&EXK[k].u==='sec'?'초':'회';
    const rows=await sbReq(`/rest/v1/game_best?select=user_id,nickname,score,created_at&game=eq.gym&board=eq.${encodeURIComponent(chlBoard())}&order=score.desc,created_at.asc&limit=100`, {auth:false});
    const mi=u?rows.findIndex(r => r.user_id===u.id):-1;
    try{ window.NookLink && NookLink.putWeek('gym', {wk:isoWeek(today()), chl:{name:EXK[k]?EXK[k].n:k, mine:chlMine(), unit, rank:mi+1, n:rows.length}}); }catch(e){}
    box.innerHTML = rows.length ? `<div class="list">${rows.slice(0,3).map((r,i) => `<div class="li ${u&&r.user_id===u.id?'me':''}"><span class="rankno ${i<3?'tp':''}">${i+1}</span><div class="grow"><b>${esc(r.nickname)}</b></div><b>${num(r.score)}${unit}</b></div>`).join('')}</div><p class="small" style="margin:6px 0 0">${rows.length}명 도전${mi>=0?` · 나는 ${mi+1}위`:u?'':' · 로그인하면 내 기록도 올라가요'}</p>` : `<p class="small" style="margin:6px 0 0">이번 주 첫 기록의 주인공이 되어 보세요.</p>`;
  }catch(e){ box.innerHTML=''; } }

/* ---------- 랭킹 (Supabase, 연습실·옷장·게임방과 같은 로그인) ---------- */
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
  const st=weekStats(), month=S.logs.filter(l => l.date.slice(0,7)===today().slice(0,7)), days=new Set(month.map(l => l.date)).size;
  const rows=[['vol', Math.min(st.vol, 300000)], ['min', Math.min(st.min, 3000)], ['form', Math.min(camWeek(), 20000)], ['days', days]].filter(([,v]) => v>0)
    .map(([k,v]) => ({game:'gym', board:boardKey(k), nickname:nickOf(u), score:Math.round(v), detail:{n:st.n, tier:settings.tier}}));
  const lr=lgRow(u); if(lr) rows.push(lr);
  if(!rows.length) throw new Error('이번 주 기록이 아직 없어요');
  await sbReq('/rest/v1/game_scores', {method:'POST', headers:{'Content-Type':'application/json', Prefer:'return=minimal'}, body:JSON.stringify(rows)});
}
async function renderUser(){ const b=$('#userBtn'), u=await sbUser();
  const pic = u && u.user_metadata && (u.user_metadata.avatar_url || u.user_metadata.picture);
  b.innerHTML = pic ? `<img src="${esc(pic)}" alt="" referrerpolicy="no-referrer">` : ico('user');
  b.setAttribute('aria-label', u ? '내 계정' : '로그인'); b.dataset.tip = u ? '로그인했어요. 연습실·옷장과 같은 계정이에요.' : '구글로 로그인하면 운동 기록을 랭킹에 올릴 수 있어요. 연습실·옷장과 같은 계정이에요.';
}
$('#userBtn').onclick = async () => { const u=await sbUser();
  openSheet(`<h2>${u?'내 계정':'로그인'}</h2><p class="sub">${u ? '구글 계정으로 로그인했어요. 연습실·옷장과 같은 계정이에요.' : '구글 계정으로 로그인하면 주간 운동량을 랭킹에 올릴 수 있어요. 운동 기록과 식단은 로그인과 상관없이 이 기기에만 저장돼요.'}</p>
    <h3>닉네임 ${tip('랭킹에 보이는 이름이에요. 실명 대신 별명을 써 주세요.')}</h3><input type="text" id="nk" maxlength="20" value="${esc(settings.nick)}" placeholder="랭킹에 보일 이름">
    <div class="foot">${u?'<button class="btn danger" id="lo">로그아웃</button>':''}<button class="btn ghost" id="ux">닫기</button>${!u&&sbOn()?`<button class="btn primary" id="li">구글로 로그인</button>`:''}</div>`, s => {
    $('#nk',s).onchange = e => { settings.nick=e.target.value.trim(); saveSettings(); };
    $('#ux',s).onclick = closeSheet; $('#lo',s) && ($('#lo',s).onclick = () => { closeSheet(); sbLogout(); }); $('#li',s) && ($('#li',s).onclick = sbLogin);
  }); };

/* ---------- 연결: 다른 방, 캘린더, 건강 앱 ---------- */
function syncLink(){ if(!NL) return;
  if(!settings.share){ NL.putEvents('gym', []); return; }
  const t=today(), ty=todayType(), did=S.logs.filter(l => l.date===t);
  NL.putEvents('gym', planEvents());
  NL.publishToday('gym', {title:'운동방', line: did.length ? `오늘 ${did.some(l => l.type==='sport')?[...new Set(did.filter(l => l.type==='sport').map(l => (SPK[l.sport]||{}).n))].join('·')+' 포함 ':''}운동 ${did.reduce((a,l) => a+l.dur, 0)}분 완료` : ty ? `오늘 ${D.DAYS[ty].n} ${settings.time}` : '오늘은 쉬는 날', href:'/places/gym/#today', sport:!!ty});
  NL.setProfile({weightKg:+settings.weight||undefined});
}
function linkTodayCard(){ if(!NL) return ''; const t=NL.today(), others=Object.entries(t).filter(([k]) => k!=='gym'); const ev=NL.events().filter(e => e.room!=='gym' && (e.start||'').slice(0,10)===today());
  if(!others.length && !ev.length) return '';
  return `<div class="card"><h2>다른 방 오늘 ${tip('같은 기기에서 쓰는 블레스 누크 방들이 남긴 오늘 소식이에요. 서버로 보내지 않아요.')}</h2><div class="list">${others.map(([k,c]) => `<a class="li" href="${esc(c.href||NL.ROOMS[k]?.href||'#')}"><div class="grow"><b>${esc((NL.ROOMS[k]||{}).n||c.title||k)}</b><small>${esc(c.line||'')}</small></div></a>`).join('')}${ev.map(e => `<div class="li"><div class="grow"><b>${esc(e.title)}</b><small>${esc((e.start||'').slice(11,16))} · ${esc((NL.ROOMS[e.room]||{}).n||e.room)}</small></div></div>`).join('')}</div></div>`; }
function renderLink(){
  const v=$('#v-link'), hs=S.health.slice(-7), steps=hs.filter(h => h.steps).map(h => h.steps), avg=steps.length?Math.round(steps.reduce((a,b) => a+b, 0)/steps.length):0;
  const rooms=Object.entries(NL?NL.today():{}).filter(([k]) => k!=='gym');
  v.innerHTML = `<div class="hello"><h1>연결</h1><p>앱이 많아져도 한곳처럼 쓰도록, 방끼리는 기기 안에서 바로 나누고 밖의 앱과는 표준 파일로 주고받아요.</p></div>
  <div class="card"><h2>추천 연결 방식 ${tip('1) 같은 주소(places)에 있는 방들은 기기 안 공용 저장소 "누크 링크"로 일정·오늘 소식·몸무게를 바로 나눠요. 2) 누크 OS, 구글·애플 캘린더처럼 주소가 다른 앱과는 .ics 일정 파일로 주고받아요. 3) 삼성 헬스·애플 건강은 웹에서 직접 못 읽어서 지금은 CSV로 가져오고, 안드로이드 앱 버전에서 헬스 커넥트를 붙여요.')}</h2>
    <div class="flow"><div><b>누크 링크</b><small>연습실·옷장·운동방·게임방이 기기 안에서 일정과 오늘 소식을 나눠요</small></div><div><b>.ics 일정</b><small>누크 OS, 구글·애플 캘린더, 옷장 방 일정과 주고받아요</small></div><div><b>건강 앱</b><small>지금은 CSV 가져오기, 앱 버전에서 헬스 커넥트</small></div></div></div>
  <div class="grid2"><div>
    <div class="card"><div class="spread"><h2>누크 링크 ${tip('운동 요일·시간과 오늘 운동 여부를 다른 방이 볼 수 있게 남겨요. 예를 들어 옷장 방이 운동 날에 운동복 코디를 먼저 추천할 수 있어요.')}</h2><label class="chip ${settings.share?'on':''}" id="shareT"><span>${settings.share?'나누는 중':'꺼짐'}</span></label></div>
      ${rooms.length?`<div class="list">${rooms.map(([k,c]) => `<a class="li" href="${esc(c.href||'#')}"><div class="grow"><b>${esc((NL.ROOMS[k]||{}).n||k)}</b><small>${esc(c.line||'')}</small></div></a>`).join('')}</div>`:'<p class="small muted" style="margin:0">아직 오늘 소식을 남긴 다른 방이 없어요. 다른 방도 곧 누크 링크를 쓰게 돼요.</p>'}
      <div class="row" style="margin-top:12px">${CFG.rooms&&CFG.rooms.practice?`<a class="btn sm" href="${esc(CFG.rooms.practice)}">${ico('door')}연습실</a>`:''}${CFG.rooms&&CFG.rooms.closet?`<a class="btn sm" href="${esc(CFG.rooms.closet)}">${ico('door')}옷장</a>`:''}${CFG.rooms&&CFG.rooms.home?`<a class="btn sm" href="${esc(CFG.rooms.home)}">${ico('door')}블레스 누크 홈</a>`:''}</div></div>
    <div class="card"><h2>캘린더·누크 OS ${tip('운동 일정을 .ics로 받아 캘린더 앱이나 누크 OS 일정에서 열어요. 반대로 내 캘린더를 .ics로 내보내 가져오면 운동 일정과 겹치는 날을 알려 줘요.')}</h2>
      <div class="row"><button class="btn primary sm" id="lkIcs">${ico('download')}운동 일정 .ics 받기</button><button class="btn sm" id="lkIcsIn">${ico('upload')}내 일정 가져오기</button></div></div>
    <div class="card"><h2>3D 운동방 꾸미기</h2><p class="sub" style="margin-top:0">지금 기구 단계 "${esc(tierName())}"와 같은 규모의 방을 실제 판매 기구로 볼 수 있어요. 예산을 넣으면 맨몸 운동부터 대형 헬스장까지 맞는 규모를 추천해요.</p>
      ${CFG.studio?`<a class="btn sm" href="${esc(studioHref())}" target="_blank" rel="noopener">${ico('cube')}3D 스튜디오 열기</a>`:''}</div>
  </div><div>
    <div class="card"><h2>건강 앱 데이터 ${tip('삼성 헬스: 설정 > 개인 데이터 다운로드로 받은 CSV, 애플 건강: 단축어로 내보낸 CSV, 스마트 체중계 앱의 CSV를 넣을 수 있어요. 날짜·걸음 수·체중·열량 열을 자동으로 찾아요.')}</h2>
      <div class="row"><button class="btn sm" id="csvBtn">${ico('upload')}CSV 가져오기</button><span class="tag">헬스 커넥트는 앱 버전에서</span></div>
      ${hs.length?`<div class="stats" style="margin-top:12px"><div class="stat"><small>7일 평균 걸음</small><b>${num(avg)}</b></div><div class="stat"><small>가져온 날</small><b>${S.health.length}<em>일</em></b></div></div>`:''}</div>
    <div class="card imp-card"><h2>다른 운동 앱 기록 가져오기 ${tip('Strong·Hevy 같은 운동 기록 앱에서 내보낸 CSV 파일이나, 이 방의 "세트 기록 CSV"를 넣으면 지난 운동을 그대로 옮겨 와요. 동작 이름은 자동으로 맞추고, 못 맞춘 것은 직접 고르거나 건너뛸 수 있어요. 이미 가져온 운동은 다시 넣지 않아요. 파일은 이 기기 안에서만 읽어요.')}</h2>
      <p class="small muted" style="margin:0 0 8px">Strong·Hevy 앱 설정의 데이터 내보내기(Export data)로 받은 CSV를 넣어요</p>
      <div class="row"><button class="btn sm" id="impBtn">${ico('upload')}운동 기록 CSV 고르기</button>${impCount()?`<span class="tag">가져온 운동 ${impCount()}개</span>`:''}</div><input type="file" id="impIn" accept=".csv,text/csv,text/plain" hidden></div>
    <div class="card"><h2>나누기와 백업</h2><div class="row"><button class="btn sm" id="shareWk">${ico('share')}이번 주 나누기</button><button class="btn sm" id="bkOut">${ico('download')}백업 파일 저장</button><button class="btn sm" id="bkIn">${ico('upload')}백업 불러오기</button></div>
      <div class="row" style="margin-top:8px"><button class="btn sm" id="csvSets" data-tip="세트마다 한 줄씩(날짜·동작·무게·횟수·느낌) 엑셀이나 구글 시트에서 바로 열 수 있게 저장해요.">${ico('download')}세트 기록 CSV</button><button class="btn sm" id="csvWeeks" data-tip="주마다 운동한 날·시간·운동량·열량·부위별 세트를 한 줄로 저장해요.">${ico('download')}주별 요약 CSV</button></div>
      <p class="small muted" style="margin:10px 0 0">운동·식단 기록은 이 기기에만 있어요. 기기를 바꿀 때 백업 파일로 옮겨요.</p>${gbkInfoHtml()}<div id="gbkPanel" class="gbk-panel" hidden></div></div>
  </div></div>`;
  $('#shareT',v).onclick = () => { settings.share=!settings.share; saveSettings(); renderLink(); };
  $('#lkIcs',v).onclick = exportICS; $('#lkIcsIn',v).onclick = () => $('#icsIn').click();
  $('#csvBtn',v).onclick = () => $('#csvIn').click();
  $('#impBtn',v).onclick = () => $('#impIn',v).click(); $('#impIn',v).onchange = e => { const f=e.target.files[0]; e.target.value=''; if(f) impFile(f); };
  $('#shareWk',v).onclick = () => { const st=weekStats(); shareText(`블레스 누크 운동방 이번 주: ${st.n}회, ${st.min}분, 운동량 ${num(st.vol)}kg`); };
  $('#bkOut',v).onclick = () => { const ls=gbkKeys(); const data={app:'nook-gym', v:2, at:new Date().toISOString(), ls, settings, rhr:S.rhr, flex:S.flex, fit:S.fit, supp:LS.get('supp',null), logs:S.logs, meals:S.meals, water:S.water, weights:S.weights, health:S.health, sportCam:S.sportCam}; const txt=JSON.stringify(data); NL.download(`운동방-백업-${today()}.json`, txt, 'application/json'); localStorage.setItem('gym.bkAt', String(Date.now())); toast(`백업 파일을 저장했어요 (${gbkKB(txt.length)})`); const el=$('#gbkInfo'); if(el) el.outerHTML=gbkInfoHtml(); };
  $('#bkIn',v).onclick = () => $('#backupIn').click();
  $('#csvSets',v).onclick = () => exportSetsCSV();
  $('#csvWeeks',v).onclick = () => exportWeeksCSV();
}
/* 기록 CSV 내보내기: 엑셀에서 한글이 깨지지 않게 BOM을 붙여요 */
const csvCell = x => { const t=String(x==null?'':x); return /[",\n]/.test(t) ? '"'+t.replace(/"/g,'""')+'"' : t; };
const csvOut = (name, rows) => { NL.download(name, '\ufeff'+rows.map(r => r.map(csvCell).join(',')).join('\r\n'), 'text/csv;charset=utf-8'); LS.set('csvN', (LS.get('csvN',0)||0)+1); };
/* ---------- 다른 운동 앱 기록 가져오기: Strong·Hevy·누크 세트 CSV → 지난 운동(type custom, imp 키로 중복 막음). 동작 이름 맞춤 gym.impMap {원래 이름:키|''} ---------- */
const IMP_RX=[[/smith.*squat|스미스.*스쿼트/,'smithsq'],[/goblet|고블릿/,'goblet'],[/bulgarian|split squat|불가리안/,'bulgarian'],[/(air|bodyweight) squat|맨몸 스쿼트/,'squat'],[/squat|스쿼트/,'squatbb'],
 [/romanian|rdl|stiff|루마니안/,'rdl'],[/deadlift|데드리프트/,'deadlift'],[/(dumbbell|db).*bench|bench.*dumbbell|덤벨 벤치/,'dbbench'],[/chest press|체스트 ?프레스/,'chestpress'],[/bench|벤치/,'benchbb'],
 [/(shoulder|overhead) press.*dumbbell|dumbbell.*(shoulder|overhead) press|arnold|덤벨 숄더/,'dbpress'],[/overhead press|military|shoulder press|^ohp|오버헤드/,'ohp'],[/lateral raise|레터럴/,'lateral'],
 [/(barbell|ez).*curl|curl.*(barbell|ez)|바벨 컬/,'bbcurl'],[/leg curl|hamstring curl|레그 ?컬/,'legcurl'],[/curl|컬/,'curl'],[/tricep|skull|트라이셉/,'triext'],[/leg extension|레그 익스텐션/,'legext'],
 [/rowing machine|rower|ergometer|로잉/,'row'],[/(dumbbell|one arm|single arm).*row|원암|덤벨 로우/,'dbrow'],[/row|로우/,'bbrow'],[/negative pull|네거티브/,'negpull'],[/pull ?-?up|chin ?-?up|턱걸이|풀업/,'pullup'],
 [/knee push|무릎 푸시/,'kneepush'],[/push ?-?up|푸시업|팔굽혀/,'pushup'],[/side plank|사이드 플랭크/,'sideplank'],[/plank|플랭크/,'plank'],[/crunch|sit ?-?up|크런치|윗몸/,'crunch'],
 [/hanging knee|knee raise|니레이즈/,'kneeraise'],[/leg raise|레그레이즈/,'legraise'],[/lunge|런지/,'lunge'],[/hip thrust|glute bridge|브릿지/,'bridge'],[/kettlebell swing|케틀벨 스윙/,'kbswing'],
 [/burpee|버피/,'burpee'],[/mountain climber|클라이머/,'climber'],[/jumping jack|점핑잭/,'jack'],[/treadmill|running|run\b|러닝|달리기/,'tread'],[/cycling|bike|bicycle|자전거/,'bike'],[/dead ?bug|데드버그/,'deadbug'],
 [/superman|슈퍼맨/,'superman'],[/kickback|hip kick|킥백/,'hipkick'],[/cat.?cow|고양이/,'catcow']];
let IMP=null;
function impCount(){ return S.logs.filter(l => l.imp).length; }
function impGuess(n){ const t=String(n||'').toLowerCase().trim(), m=LS.get('impMap',{}); if(m[n]!=null) return m[n]; const ex=D.EX.find(e => e.n===n||e.n.toLowerCase()===t); if(ex&&EXK[ex.k]) return ex.k; for(const [rx,k] of IMP_RX) if(rx.test(t)&&EXK[k]) return k; return ''; }
function impCsv(txt){ txt=String(txt).replace(/^﻿/,''); const first=txt.split(/\r?\n/)[0]||'', dl=(first.split(';').length>first.split(',').length)?';':','; const rows=[]; let row=[], f='', q=false;
  for(let i=0;i<txt.length;i++){ const c=txt[i]; if(q){ if(c==='"'){ if(txt[i+1]==='"'){ f+='"'; i++; } else q=false; } else f+=c; continue; }
    if(c==='"') q=true; else if(c===dl){ row.push(f); f=''; } else if(c==='\n'||c==='\r'){ if(c==='\r'&&txt[i+1]==='\n') i++; row.push(f); f=''; if(row.some(x => x!=='')) rows.push(row); row=[]; } else f+=c; }
  row.push(f); if(row.some(x => x!=='')) rows.push(row); return rows; }
function impDate(v){ v=String(v||'').trim(); let m=v.match(/(\d{4})[-./](\d{1,2})[-./](\d{1,2})(?:[ T,]+(\d{1,2}):(\d{2}))?/);
  if(m){ const d=new Date(+m[1], +m[2]-1, +m[3], +(m[4]||0), +(m[5]||0)); return isNaN(d)?null:d; }
  const d=new Date(v.replace(',', '')); return isNaN(d)?null:d; }
function impDurMin(v){ v=String(v||''); if(!v) return 0; if(/^\d+$/.test(v)) return +v>600?Math.round(+v/60):+v; const h=v.match(/(\d+)\s*h/), mm=v.match(/(\d+)\s*m(?!s)/), sec=v.match(/(\d+)\s*s/); return (h?+h[1]*60:0)+(mm?+mm[1]:0)+(sec&&!h&&!mm?Math.round(+sec[1]/60):0); }
function impParse(txt){ const R=impCsv(txt); if(R.length<2) return {err:'표 형식의 CSV가 아니에요'}; const H=R[0].map(h => h.trim().toLowerCase()), ix=(...ns) => { for(const n of ns){ const i=H.indexOf(n); if(i>=0) return i; } return -1; };
  let fmt, c;
  if(ix('exercise_title')>=0){ fmt='Hevy'; c={d:ix('start_time'), e:ix('end_time'), w:ix('title'), ex:ix('exercise_title'), kg:ix('weight_kg'), lb:ix('weight_lbs'), r:ix('reps'), sec:ix('duration_seconds'), ty:ix('set_type'), rpe:ix('rpe')}; }
  else if(ix('exercise name')>=0){ fmt='Strong'; c={d:ix('date'), w:ix('workout name'), ex:ix('exercise name'), kg:ix('weight'), r:ix('reps'), sec:ix('seconds'), dur:ix('duration'), rpe:ix('rpe'), unit:ix('weight unit')}; }
  else if(ix('동작')>=0&&ix('날짜')>=0){ fmt='누크'; c={d:ix('날짜'), w:ix('운동'), ex:ix('동작'), kg:ix('무게(kg)'), r:ix('횟수/초/분'), unit2:ix('단위'), dur:ix('운동 시간(분)')}; }
  else return {err:'Strong·Hevy·누크 세트 CSV 형식을 찾지 못했어요'};
  const W={}, names={}; let warm=0;
  R.slice(1).forEach(r => { const g=i => i>=0?(r[i]||'').trim():''; const d=impDate(g(c.d)); const ex=g(c.ex); if(!d||!ex) return;
    if(c.ty>=0&&/warm/i.test(g(c.ty))){ warm++; return; }
    const key=`${fmt}|${g(c.d)}|${g(c.w)}`; const w=W[key]||(W[key]={key, d, name:g(c.w)||'가져온 운동', end:c.e>=0?impDate(g(c.e)):null, dur:c.dur>=0?impDurMin(g(c.dur)):0, ex:{}});
    let kg=parseFloat(g(c.kg).replace(',', '.'))||0; if(c.lb>=0&&!kg) kg=(parseFloat(g(c.lb))||0)*.4536;
    const reps=Math.round(parseFloat(g(c.r))||0), sec=Math.round(parseFloat(g(c.sec))||0);
    (w.ex[ex]||(w.ex[ex]=[])).push({kg:Math.round(kg*100)/100, reps, sec}); names[ex]=(names[ex]||0)+1; });
  const L=Object.values(W).sort((a,b) => a.d-b.d); if(!L.length) return {err:'가져올 세트를 찾지 못했어요'};
  return {fmt, list:L, names, warm, lb:fmt==='Strong'}; }
function impBuild(P, map, lb){ const have=new Set(S.logs.filter(l => l.imp).map(l => l.imp)); let skip=0; const out=[];
  P.list.forEach(w => { if(have.has(w.key)){ skip++; return; } const items=[];
    Object.entries(w.ex).forEach(([n,sets]) => { const k=map[n]; if(!k||!EXK[k]) return; const e=EXK[k];
      const ss=sets.map(x => { const kg=lb?Math.round(x.kg*.4536*4)/4:x.kg; const v=e.u==='sec'?(x.sec||x.reps):e.u==='min'?(x.sec?Math.max(1,Math.round(x.sec/60)):x.reps):x.reps; return {kg:e.w?kg:0, reps:v, done:true}; }).filter(x => x.reps>0);
      if(ss.length){ const it=items.find(i => i.k===k); if(it) it.sets.push(...ss); else items.push({k, sets:ss}); } });
    if(!items.length) return; if(P.fmt==='누크'&&S.logs.some(l => !l.imp&&l.date===`${w.d.getFullYear()}-${String(w.d.getMonth()+1).padStart(2,'0')}-${String(w.d.getDate()).padStart(2,'0')}`&&l.name===w.name)){ skip++; return; } const nset=items.reduce((a,i) => a+i.sets.length,0);
    const dur=Math.max(1, Math.min(600, w.dur || (w.end?Math.round((w.end-w.d)/60000):0) || Math.round(nset*2.5)));
    const st=sessionStats({items, start:0, end:dur*60000}), ymd=`${w.d.getFullYear()}-${String(w.d.getMonth()+1).padStart(2,'0')}-${String(w.d.getDate()).padStart(2,'0')}`;
    out.push({id:uid(), date:ymd, start:+w.d, end:+w.d+dur*60000, name:String(w.name).slice(0,30), type:'custom', dur, vol:st.vol, kcal:st.kcal, items, manual:1, imp:w.key}); });
  return {out, skip}; }
function impFile(f){ if(f.size>8e6) return toast('파일이 너무 커요(8MB까지)'); const rd=new FileReader(); rd.onload=() => { const P=impParse(rd.result); if(P.err) return toast(P.err); IMP={P, map:{}, lb:false}; Object.keys(P.names).forEach(n => IMP.map[n]=impGuess(n)); impSheet(); }; rd.readAsText(f); }
function impSheet(){ const {P,map}=IMP, names=Object.entries(P.names).sort((a,b) => b[1]-a[1]), B=impBuild(P, map, IMP.lb), ok=names.filter(([n]) => map[n]).length;
  const d0=P.list[0].d, d1=P.list[P.list.length-1].d, f=d => `${d.getFullYear()}.${d.getMonth()+1}.${d.getDate()}`;
  const opts=k => `<option value="">건너뛰기</option>`+D.EX.filter(e => EXK[e.k]).map(e => `<option value="${e.k}" ${e.k===k?'selected':''}>${esc(e.n)}</option>`).join('');
  openSheet(`<h2>${esc(P.fmt)} 기록 가져오기</h2><p class="sub">${f(d0)} ~ ${f(d1)} · 운동 ${P.list.length}번 · 동작 ${names.length}가지${P.warm?` · 준비 세트 ${P.warm}개는 뺐어요`:''}</p>
    ${P.lb?`<div class="row imp-u"><span class="small">무게 단위</span><button class="chip ${IMP.lb?'':'on'}" data-impu="kg">kg</button><button class="chip ${IMP.lb?'on':''}" data-impu="lb">lb</button></div>`:''}
    <div class="imp-st"><div><b>${B.out.length}</b><small>넣을 운동</small></div><div><b>${ok}/${names.length}</b><small>맞춘 동작</small></div><div><b>${B.skip}</b><small>이미 있음</small></div></div>
    <h3 class="imp-h">동작 맞추기</h3><div class="imp-list">${names.map(([n,c],i) => `<div class="imp-r ${map[n]?'':'no'}"><div class="grow"><b>${esc(n)}</b><small>${c}세트</small></div><select data-impm="${i}" data-native aria-label="${esc(n)} 동작">${opts(map[n])}</select></div>`).join('')}</div>
    <div class="row" style="justify-content:flex-end;gap:8px;margin-top:12px"><button class="btn" id="impNo">취소</button><button class="btn primary" id="impGo" ${B.out.length?'':'disabled'}>운동 ${B.out.length}번 넣기</button></div>`, sh => {
    sh.querySelectorAll('[data-impm]').forEach(x => x.onchange=() => { const n=names[+x.dataset.impm][0]; IMP.map[n]=x.value; const m=LS.get('impMap',{}); m[n]=x.value; const ks=Object.keys(m); if(ks.length>200) delete m[ks[0]]; LS.set('impMap',m); impSheet(); });
    sh.querySelectorAll('[data-impu]').forEach(x => x.onclick=() => { IMP.lb=x.dataset.impu==='lb'; impSheet(); });
    sh.querySelector('#impNo').onclick=() => { IMP=null; closeSheet(); };
    sh.querySelector('#impGo').onclick=() => { const R=impBuild(IMP.P, IMP.map, IMP.lb); if(!R.out.length) return; S.logs.push(...R.out); S.logs.sort((a,b) => a.date<b.date?-1:a.date>b.date?1:(a.start||0)-(b.start||0)); saveLogs(); IMP=null; closeSheet(); try{ syncLink(); }catch(e){} render(); toast(`지난 운동 ${R.out.length}번을 가져왔어요`); }; }); }
window.__imp={parse:impParse, build:impBuild, guess:impGuess, csv:impCsv, file:impFile};
function exportSetsCSV(){ const FEEL={1:'쉬움',2:'딱 좋음',3:'힘듦'}, rows=[['날짜','운동','동작','부위','세트','무게(kg)','횟수/초/분','단위','느낌','신기록','운동 시간(분)']]; let n=0;
  [...S.logs].sort((a,b) => a.date<b.date?-1:a.date>b.date?1:0).forEach(l => (l.items||[]).forEach(it => { const e=EXK[it.k]; (it.sets||[]).filter(x => x.done!==false).forEach((x,j) => { n++;
    rows.push([l.date, l.name||'', e?e.n:it.k, e?D.GROUPS[e.g]:'', j+1, x.kg===''||x.kg==null?'':x.kg, x.reps, e?(e.u==='min'?'분':e.u==='sec'?'초':'회'):'', FEEL[x.rpe]||'', x.pr?'O':'', l.dur||'']); }); }));
  if(!n) return toast('내보낼 세트 기록이 없어요'); csvOut(`운동방-세트-${today()}.csv`, rows); toast(`세트 ${n}줄을 저장했어요`); }
function exportWeeksCSV(){ const W={}; S.logs.forEach(l => { const w=isoWeek(l.date); const o=W[w]||(W[w]={days:new Set(), dur:0, vol:0, kcal:0, n:0, g:{}}); o.days.add(l.date); o.dur+=+l.dur||0; o.vol+=+l.vol||0; o.kcal+=+l.kcal||0; o.n++;
    (l.items||[]).forEach(it => { const e=EXK[it.k]; if(!e) return; const c=(it.sets||[]).filter(x => x.done!==false).length; o.g[e.g]=(o.g[e.g]||0)+c; }); });
  const keys=Object.keys(W).sort(); if(!keys.length) return toast('내보낼 기록이 없어요'); const G=Object.keys(D.GROUPS);
  const rows=[['주','운동한 날','운동 횟수','시간(분)','운동량(kg)','열량(kcal)', ...G.map(g => D.GROUPS[g]+' 세트')], ...keys.map(w => { const o=W[w]; return [w, o.days.size, o.n, Math.round(o.dur), Math.round(o.vol), Math.round(o.kcal), ...G.map(g => o.g[g]||0)]; })];
  csvOut(`운동방-주별-${today()}.csv`, rows); toast(`${keys.length}주 요약을 저장했어요`); }
$('#csvIn').onchange = async e => { const f=e.target.files[0]; e.target.value=''; if(!f) return; const n=importCSV(await f.text()); toast(n?`${n}일치 건강 데이터를 가져왔어요`:'날짜 열을 찾지 못했어요. 첫 줄에 열 이름이 있는 CSV인지 봐 주세요'); render(); };
function importCSV(text){
  const lines=text.replace(/^﻿/,'').split(/\r?\n/).filter(l => l.trim()); if(lines.length<2) return 0;
  let hi=lines.findIndex(l => /date|날짜|day_time|start_time|time/i.test(l)); if(hi<0) return 0;
  const split = l => l.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map(x => x.replace(/,$/,'').replace(/^"|"$/g,'').trim()).slice(0,-0||undefined);
  const H=split(lines[hi]).map(h => h.toLowerCase()), find = re => H.findIndex(h => re.test(h));
  const ci={d:find(/date|날짜|day_time|start_time|^time/), s:find(/step|걸음/), w:find(/weight|체중|몸무게/), k:find(/calorie|kcal|열량|칼로리/)}; if(ci.d<0) return 0;
  const map=new Map(S.health.map(h => [h.date, h]));
  lines.slice(hi+1).forEach(l => { const c=split(l), raw=c[ci.d]||''; let d=null; const m=raw.match(/(\d{4})[-./](\d{1,2})[-./](\d{1,2})/); if(m) d=`${m[1]}-${pad(m[2])}-${pad(m[3])}`; else if(/^\d{12,13}$/.test(raw)) d=ymd(new Date(+raw)); if(!d) return;
    const h=map.get(d)||{date:d}; const s=ci.s>=0?parseFloat(c[ci.s]):NaN, w=ci.w>=0?parseFloat(c[ci.w]):NaN, k=ci.k>=0?parseFloat(c[ci.k]):NaN;
    if(s>=0) h.steps=(h.steps||0)+Math.round(s); if(w>20&&w<300) h.kg=w; if(k>=0) h.kcal=Math.round(k); map.set(d, h); });
  S.health=[...map.values()].sort((a,b) => a.date<b.date?-1:1).slice(-400); LS.set('health', S.health);
  S.health.filter(h => h.kg).forEach(h => { if(!S.weights.some(w => w.date===h.date)) S.weights.push({date:h.date, kg:h.kg}); }); S.weights.sort((a,b) => a.date<b.date?-1:1); LS.set('weights', S.weights);
  return map.size;
}
function shareText(t){ if(navigator.share) navigator.share({text:t, url:'https://show0963-sudo.github.io/places/gym/'}).catch(() => {}); else (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(() => toast('복사했어요'), () => toast(t)); }
$('#backupIn').onchange = async e => { const f=e.target.files[0]; e.target.value=''; if(!f) return; try { const d=JSON.parse(await f.text()); if(d.app!=='nook-gym') throw 0;
  if(d.v>=2 && d.ls && typeof d.ls==='object'){ gbkPreview(d); return; }
  Object.assign(settings, d.settings||{}); saveSettings(); ['logs','meals','water','weights','health','sportCam','rhr','flex','fit','supp'].forEach(k => { if(d[k]){ S[k]=d[k]; LS.set(k, d[k]); } }); toast('백업을 불러왔어요'); render(); } catch(_){ toast('운동방 백업 파일이 아니에요'); } };

/* ---------- 전체 백업: 이 기기의 운동방 기록(gym.* 모든 칸: 루틴·목표·회원권·신발·저금통·카드 정리 등)을 한 파일로. 불러오기는 미리 보기 → 바꾸기(파일에 있는 칸만 덮고 새로고침). 몸 변화 사진(IndexedDB)은 빠짐, 예전 파일은 옛 방식 */
function gbkKeys(){ const o={}; for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if(k && k.startsWith('gym.') && k!=='gym.bkAt') o[k]=localStorage.getItem(k); } return o; }
function gbkKB(n){ return n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB'; }
function gbkInfoHtml(){ const ks=gbkKeys(), n=Object.keys(ks).length, sz=Object.values(ks).reduce((a,v) => a+(v?v.length:0),0), at=+localStorage.getItem('gym.bkAt')||0, d=at?Math.floor((Date.now()-at)/864e5):-1, old=(d<0||d>30)&&S.logs.length>=10;
  return `<p class="small gbk-info" id="gbkInfo"><span class="${old?'gbk-old':''}">${d<0?'아직 백업한 적 없어요':d<1?'마지막 백업 오늘':`마지막 백업 ${d}일 전`}</span> · 기록 칸 ${n}개(${gbkKB(sz)})<br><span class="muted">백업 파일에는 운동·식단 기록과 루틴·목표·회원권·러닝화 같은 모든 운동방 설정이 들어가요. 몸 변화 사진은 빠져요.</span></p>`; }
let GBK_PEND=null;
function gbkPreview(d){ const p=$('#gbkPanel'); if(!p){ toast('연결 탭에서 다시 불러와 주세요'); return; } GBK_PEND=d; const cur=gbkKeys(), ks=Object.keys(d.ls).filter(k => k.startsWith('gym.'));
  const cnt=k => { try{ const v=JSON.parse(d.ls[k]||'null'); return Array.isArray(v)?v.length:v&&typeof v==='object'?Object.keys(v).length:0; }catch(e){ return 0; } };
  const nl=cnt('gym.logs'), days=(() => { try{ return new Set(JSON.parse(d.ls['gym.logs']||'[]').map(l => l.date)).size; }catch(e){ return 0; } })(), chg=ks.filter(k => k in cur && cur[k]!==d.ls[k]).length, add=ks.filter(k => !(k in cur)).length;
  p.hidden=false; p.innerHTML=`<b>${d.at?new Date(d.at).toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric'}):''} 백업 미리 보기</b>
  <div class="gbk-g"><span>운동 기록<b>${nl}번</b></span><span>운동한 날<b>${days}일</b></span><span>루틴<b>${cnt('gym.routines')}개</b></span><span>기록 칸<b>${ks.length}개</b></span></div>
  <p class="small muted">이 기기와 다른 칸 ${chg}개는 백업 내용으로 바뀌고, 새 칸 ${add}개가 더해져요. 백업에 없는 칸과 몸 변화 사진은 그대로 둬요.</p>
  <div class="row"><button class="btn sm primary" data-gbk="ok">이 백업으로 바꾸기</button><button class="btn sm ghost" data-gbk="no">그만두기</button></div>`;
  p.scrollIntoView({block:'nearest', behavior:'smooth'}); }
document.addEventListener('click', e => { const t=e.target.closest('[data-gbk]'); if(!t) return; const p=$('#gbkPanel');
  if(t.dataset.gbk==='no' || !GBK_PEND){ GBK_PEND=null; if(p){ p.hidden=true; p.innerHTML=''; } return; }
  try{ Object.entries(GBK_PEND.ls).forEach(([k,v]) => { if(k.startsWith('gym.') && typeof v==='string') localStorage.setItem(k,v); }); GBK_PEND=null; toast('불러왔어요, 새로고침해요'); setTimeout(() => location.reload(), 800); }
  catch(err){ toast('기기 저장 공간이 모자라 다 불러오지 못했어요'); } });
window.__gbk={keys:gbkKeys, preview:gbkPreview};

/* ---------- 처음 설정 ---------- */
function openSetup(){
  const s=Object.assign({}, settings);
  const draw = sh => {
    sh.innerHTML = `<h2>${settings.ready?'기구와 목표':'운동방을 시작해요'}</h2><p class="sub">집에 있는 기구와 목표를 고르면 오늘의 운동을 맞춰 짜 드려요. 언제든 바꿀 수 있어요.</p>
      <h3>내 운동방 기구</h3><div class="tiers">${D.TIERS.map(t => `<button class="tier ${s.tier===t.k?'on':''}" data-tier="${t.k}"><b>${esc(t.name)}</b><small>${esc(t.has)}</small></button>`).join('')}</div>
      <h3>목표</h3><div class="chips">${Object.entries(D.GOALS).map(([k,g]) => `<button class="chip ${s.goal===k?'on':''}" data-goal="${k}">${g.n}</button>`).join('')}</div>
      <h3>운동 경험</h3><div class="chips">${Object.entries(D.LEVELS).map(([k,l]) => `<button class="chip ${s.level===k?'on':''}" data-lv="${k}">${l.n}</button>`).join('')}</div>
      <h3>운동하는 요일</h3><div class="chips">${[1,2,3,4,5,6,0].map(d => `<button class="chip ${s.days.includes(d)?'on':''}" data-d="${d}">${WD[d]}</button>`).join('')}</div>
      <h3>한 번에</h3><div class="chips">${[20,30,45,60,90].map(m => `<button class="chip ${s.minutes===m?'on':''}" data-m="${m}">${m}분</button>`).join('')}</div>
      <div class="foot">${settings.ready?'<button class="btn ghost" id="sx">닫기</button>':''}<button class="btn primary" id="sok">${settings.ready?'저장':'시작하기'}</button></div>`;
    $$('[data-tier]',sh).forEach(b => b.onclick = () => { s.tier=+b.dataset.tier; draw(sh); });
    $$('[data-goal]',sh).forEach(b => b.onclick = () => { s.goal=b.dataset.goal; draw(sh); });
    $$('[data-lv]',sh).forEach(b => b.onclick = () => { s.level=b.dataset.lv; draw(sh); });
    $$('[data-d]',sh).forEach(b => b.onclick = () => { const d=+b.dataset.d; s.days=s.days.includes(d)?s.days.filter(x => x!==d):[...s.days,d].sort(); draw(sh); });
    $$('[data-m]',sh).forEach(b => b.onclick = () => { s.minutes=+b.dataset.m; draw(sh); });
    $('#sx',sh) && ($('#sx',sh).onclick = closeSheet);
    $('#sok',sh).onclick = () => { if(!s.days.length) return toast('운동하는 요일을 하루 이상 골라 주세요'); Object.assign(settings, s, {ready:true}); S.swaps={}; LS.set('swaps', {}); saveSettings(); closeSheet(); render(); toast('운동을 맞춰 짰어요'); };
  };
  openSheet('', draw);
}

/* ---------- 시작 ---------- */
function start(){
  renderTheme(); renderTabs();
  const first=(location.hash||'').slice(1); go(TABS.some(t => t[0]===first) ? first : 'today');
  if(!settings.ready) openSetup();
  syncLink(); renderUser(); applyBake(); renderDeco();
  NH && NH.onChange(() => { applyBake(); renderDeco(); if(S.tab==='today') render(); });
  NL && NL.onChange(() => { if(S.tab==='today'||S.tab==='link') render(); });
  if('serviceWorker' in navigator && location.protocol==='https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
window.__gym = {weekSets, mobRun, acwr, rtPlan, lvFor, goalEta, goalCheck, S, settings, buildPlan, todayType, targets, isoWeek, importCSV, sessionStats, demo:() => coach, go, addDays, weekStart, today, streakInfo, lgState, lgScoreOf, chlMove, chlMine, formTrend, monthImage, recovery, coolDown, finishSession, startSession, phAll, gymBadges, warmPlan, warmUp, openMove, moveGrowth, platesFor, intervalPlan, tabataPlan, openInterval, iv:() => ivState};   // 점검용
start();
})();

document.addEventListener('click', ev => { if(ev.target.closest('#wkImg')) window.wkShare(); if(ev.target.closest('#lfImg')) window.lifeShare(); });
