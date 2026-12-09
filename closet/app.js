/* 블레스 누크 옷장: 일정·날씨 코디 추천, 옷장 정리, 관리법, 구매 기록, 코디 랭킹
   데이터와 사진은 이 기기(IndexedDB)에만 저장. 랭킹에 올린 코디 사진만 서버(Supabase)로 가요. */
(function(){
'use strict';
const D = window.CL_DATA, CFG = window.CL_CONFIG || {};
const $ = (s, r=document) => r.querySelector(s), $$ = (s, r=document) => [...r.querySelectorAll(s)];
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36)+Math.random().toString(36).slice(2));
const LS = {get(k,d){try{const v=localStorage.getItem('cl.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}}, set(k,v){try{localStorage.setItem('cl.'+k,JSON.stringify(v))}catch(e){}}};
const pad = n => String(n).padStart(2,'0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const parseYmd = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate()+n); return ymd(d); };
const daysBetween = (a, b) => Math.round((parseYmd(b) - parseYmd(a)) / 864e5);
const WD = ['일','월','화','수','목','금','토'];
const fmtDay = s => { const d = parseYmd(s); return `${d.getMonth()+1}월 ${d.getDate()}일 (${WD[d.getDay()]})`; };
const won = n => (Math.round(n)||0).toLocaleString('ko-KR') + '원';
const SUB = Object.fromEntries(D.SUBS.map(s => [s.k, s]));
const CAT = Object.fromEntries(D.CATS.map(c => [c.k, c]));
const COL = Object.fromEntries(D.COLORS.map(c => [c.k, c]));
const MAT = Object.fromEntries(D.MATS.map(m => [m.k, m]));
const OCC = Object.fromEntries(D.OCC.map(o => [o.k, o]));
const ST_NAME = {c:'캐주얼', s:'단정', f:'격식', a:'운동'};

/* ---------- 아이콘 (선 그림, 이모지 대신) ---------- */
const P = {
  today:'<path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/><circle cx="12" cy="12" r="4"/>',
  closet:'<path d="M12 6a2 2 0 1 1 2 2c-1 .4-2 1-2 2"/><path d="M12 10 3.5 15.5A1.5 1.5 0 0 0 4.3 18h15.4a1.5 1.5 0 0 0 .8-2.5L12 10z"/>',
  plan:'<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
  care:'<path d="M4 7h16l-1.5 11a2 2 0 0 1-2 1.7h-9a2 2 0 0 1-2-1.7L4 7z"/><path d="M4 7c2-2 4 1 6-1s4 1 6-1 3 1 4 1"/>',
  buy:'<path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  rank:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  image:'<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="m4 18 5-5 4 4 3-3 4 4"/>',
  heart:'<path d="M12 20s-7-4.4-8.5-9A4.8 4.8 0 0 1 12 6.5 4.8 4.8 0 0 1 20.5 11C19 15.6 12 20 12 20z"/>',
  refresh:'<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4"/>',
  check:'<path d="m5 12 4.5 4.5L19 7"/>',
  pin:'<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  umbrella:'<path d="M3 12a9 9 0 0 1 18 0H3zM12 12v7a2 2 0 0 1-4 0"/>',
  wash:'<path d="M4 7h16l-1.5 11a2 2 0 0 1-2 1.7h-9a2 2 0 0 1-2-1.7L4 7z"/><path d="M4 7c2-2 4 1 6-1s4 1 6-1 3 1 4 1"/>',
  upload:'<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  more:'<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  cloud:'<path d="M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 9.5 4.3 4.3 0 0 1 17.5 18H7z"/>',
  rain:'<path d="M7 15a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 6.5 4.3 4.3 0 0 1 17.5 15H7z"/><path d="M8 18l-1 2M12 18l-1 2M16 18l-1 2"/>',
  snow:'<path d="M7 14a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 5.5 4.3 4.3 0 0 1 17.5 14H7z"/><path d="M8 18h.01M12 19h.01M16 18h.01M10 21h.01M14 21h.01"/>',
  storm:'<path d="M7 14a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 5.5 4.3 4.3 0 0 1 17.5 14H7z"/><path d="m12 14-2 4h4l-2 4"/>',
  fog:'<path d="M4 9h16M3 13h18M5 17h14"/>',
  partly:'<circle cx="8" cy="8" r="3"/><path d="M8 2v1.5M2 8h1.5M3.8 3.8l1 1M12.2 3.8l-1 1"/><path d="M9 19a4 4 0 0 1-.5-8 5 5 0 0 1 9.5 1.5A3.3 3.3 0 0 1 17.5 19H9z"/>',
  sparkle:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
  trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  sound:'<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/>',
  mute:'<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="m17 9 5 6M22 9l-5 6"/>',
  palette:'<path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-1.2-1-1.6-1-2.6 0-.9.7-1.5 1.6-1.5H17a4 4 0 0 0 4-4C21 6.7 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="15" cy="7.2" r="1.2"/>',
  brush:'<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
  mirror:'<rect x="7" y="2.5" width="10" height="17" rx="5"/><path d="M9 22h6M10 7l-1 2M12.5 6.5 10 11"/>',
  fit:'<circle cx="12" cy="4.5" r="2"/><path d="M8 21l1-7-3-1 2-6h8l2 6-3 1 1 7"/><path d="M10 7l2 3 2-3"/>',
  door:'<path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17M3 21h18"/><circle cx="15" cy="12" r="1"/>'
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
function openSheet(html, onMount){ const w=$('#sheetWrap'), s=$('#sheet'); s.innerHTML=html; w.hidden=false; document.body.style.overflow='hidden'; onMount && onMount(s); const f=s.querySelector('input,select,button'); f && f.focus({preventScroll:true}); }
function closeSheet(){ $('#sheetWrap').hidden=true; $('#sheet').innerHTML=''; document.body.style.overflow=''; }
$('#sheetWrap').addEventListener('click', e => { if(e.target.id==='sheetWrap') closeSheet(); });
addEventListener('keydown', e => { if(e.key==='Escape' && !$('#sheetWrap').hidden) closeSheet(); });

/* ---------- 기기 안 저장소 ---------- */
const DB = (() => {
  let dbp;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('nook-closet', 1);
    r.onupgradeneeded = () => { const db=r.result; ['items','events','wears'].forEach(n => db.objectStoreNames.contains(n) || db.createObjectStore(n, {keyPath:'id'})); db.objectStoreNames.contains('photos') || db.createObjectStore('photos'); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const tx = async (store, mode, fn) => { const db=await open(); return new Promise((res, rej) => { const t=db.transaction(store, mode), s=t.objectStore(store); const out=fn(s); t.oncomplete=()=>res(out && out.result!==undefined ? out.result : out); t.onerror=()=>rej(t.error); }); };
  return {
    all: s => tx(s, 'readonly', st => st.getAll()),
    put: (s, v, k) => tx(s, 'readwrite', st => k===undefined ? st.put(v) : st.put(v, k)),
    get: (s, k) => tx(s, 'readonly', st => st.get(k)),
    del: (s, k) => tx(s, 'readwrite', st => st.delete(k)),
    clear: s => tx(s, 'readwrite', st => st.clear())
  };
})();

/* ---------- 상태 ---------- */
const S = { items:[], events:[], wears:[], wx:null, place:LS.get('place', CFG.defaultPlace || {name:'서울',lat:37.5665,lon:126.978}), day:today(), occ:null, seed:0, filter:'all', sort:'new', q:'', drafts:[], tab:'today', rankScope:'week' };
const settings = Object.assign({nick:'', ai:false, manualTemp:null}, LS.get('settings', {}));
const saveSettings = () => LS.set('settings', settings);
const active = () => S.items.filter(i => !i.archived);
const forMe = i => { const b=LS.get('body', null); return !(b && b.g==='m' && (catOf(i)==='dress' || ['skirt','longskirt'].includes(i.sub))); };
const subOf = i => SUB[i.sub] || {name:'옷', cat:i.cat||'top', w:2, st:['c']};
const catOf = i => subOf(i).cat;
const styleOf = i => (i.st && i.st.length ? i.st : subOf(i).st);
const warmOf = i => Math.max(0, Math.min(5, subOf(i).w + (i.thick||0) + (i.mat==='wool'||i.mat==='cashmere' ? (catOf(i)==='top'?0.5:0) : 0)));
const matOf = i => i.mat || D.SUB_MAT[i.sub] || D.DEFAULT_MAT[catOf(i)] || 'cotton';
const washEvery = i => { const m=MAT[matOf(i)]; if(m && m.every!==undefined) return m.every; return (CAT[catOf(i)]||{}).wash||0; };
const needsWash = i => washEvery(i)>0 && (i.sinceWash||0) >= washEvery(i);
const itemName = i => i.name || `${(COL[i.color]||{}).name||''} ${subOf(i).name}`.trim();

/* ---------- 사진: 줄이기, 색 찾기, 그림 대신 실루엣 ---------- */
function loadImg(src){ return new Promise((res, rej) => { const im=new Image(); if(/^https?:/.test(src)) im.crossOrigin='anonymous'; im.onload=()=>res(im); im.onerror=rej; im.src=src; }); }
async function shrink(file, max=900){
  const url = URL.createObjectURL(file);
  try { const im=await loadImg(url); const k=Math.min(1, max/Math.max(im.naturalWidth, im.naturalHeight));
    const c=document.createElement('canvas'); c.width=Math.round(im.naturalWidth*k); c.height=Math.round(im.naturalHeight*k);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .84));
    return {blob, color: detectColor(c)};
  } finally { URL.revokeObjectURL(url); }
}
const hex2rgb = h => [1,3,5].map(i => parseInt(h.slice(i, i+2), 16));
function rgb2hsl(r,g,b){ r/=255; g/=255; b/=255; const mx=Math.max(r,g,b), mn=Math.min(r,g,b); let h=0, s=0; const l=(mx+mn)/2;
  if(mx!==mn){ const d=mx-mn; s=l>.5? d/(2-mx-mn) : d/(mx+mn); h = mx===r ? (g-b)/d+(g<b?6:0) : mx===g ? (b-r)/d+2 : (r-g)/d+4; h*=60; } return [h, s, l]; }
// 가장자리(배경)와 다른, 가운데에서 가장 많이 보이는 색을 고른다
function detectColor(canvas){
  const n=48, c=document.createElement('canvas'); c.width=n; c.height=n; const x=c.getContext('2d'); x.drawImage(canvas, 0, 0, n, n);
  const px=x.getImageData(0, 0, n, n).data, at=(i,j)=>{ const o=(j*n+i)*4; return [px[o],px[o+1],px[o+2]]; };
  const edge=[]; for(let i=0;i<n;i++){ edge.push(at(i,0), at(i,n-1), at(0,i), at(n-1,i)); }
  const bg = edge.reduce((a,p)=>[a[0]+p[0],a[1]+p[1],a[2]+p[2]],[0,0,0]).map(v=>v/edge.length);
  const near = (p,q,t) => Math.hypot(p[0]-q[0], p[1]-q[1], p[2]-q[2]) < t;
  const votes = {};
  for(let j=Math.floor(n*.18); j<n*.82; j++) for(let i=Math.floor(n*.18); i<n*.82; i++){ const p=at(i,j); if(near(p, bg, 38)) continue; const k=nearestColor(p); votes[k]=(votes[k]||0)+1; }
  const best = Object.entries(votes).sort((a,b)=>b[1]-a[1])[0];
  return best ? best[0] : nearestColor(at(n>>1, n>>1));
}
function nearestColor(p){
  let best='grey', bd=1e9; const [h1,s1,l1]=rgb2hsl(...p);
  for(const c of D.COLORS){ if(c.kind==='p') continue; const q=hex2rgb(c.hex), [h2,s2,l2]=rgb2hsl(...q);
    const dh=Math.min(Math.abs(h1-h2), 360-Math.abs(h1-h2))/180, sat=Math.min(s1,s2);
    const d = Math.hypot(p[0]-q[0], p[1]-q[1], p[2]-q[2]) + dh*120*sat + Math.abs(l1-l2)*40;
    if(d<bd){ bd=d; best=c.k; } }
  return best;
}
// 사진 없는 옷(예시 옷, 사진 안 넣은 옷)은 종류별 실루엣을 그린다
const silCache = {};
function silhouette(sub, color){
  const key = sub+'|'+color; if(silCache[key]) return silCache[key];
  const c=document.createElement('canvas'); c.width=c.height=240; const x=c.getContext('2d');
  const dark = document.documentElement.dataset.theme==='dark';
  const g=x.createLinearGradient(0,0,240,240); g.addColorStop(0, dark?'#2C2C2E':'#F4F5F8'); g.addColorStop(1, dark?'#1F1F22':'#E7E9EF'); x.fillStyle=g; x.fillRect(0,0,240,240);
  const col=(COL[color]||COL.grey).hex; x.fillStyle=col; x.strokeStyle='rgba(0,0,0,.18)'; x.lineWidth=2; x.lineJoin='round';
  const cat=(SUB[sub]||{}).cat||'top', p=new Path2D();
  const poly = pts => { p.moveTo(pts[0], pts[1]); for(let i=2;i<pts.length;i+=2) p.lineTo(pts[i], pts[i+1]); p.closePath(); };
  if(cat==='top'){ const long=['longtee','shirt','blouse','sweat','hoodie','knit','turtle'].includes(sub), sl=sub==='sleeveless';
    sl ? poly([90,50,150,50,160,80,165,200,75,200,80,80]) : long ? poly([92,48,148,48,196,80,210,180,186,186,170,104,168,200,72,200,70,104,54,186,30,180,44,80]) : poly([92,48,148,48,196,76,180,110,164,100,166,200,74,200,76,100,60,110,44,76]);
    if(sub==='hoodie'){ p.moveTo(100,48); p.quadraticCurveTo(120,20,140,48); } }
  else if(cat==='bottom'){ if(['skirt','longskirt'].includes(sub)) poly([82,44,158,44,sub==='skirt'?186:196,sub==='skirt'?150:206,sub==='skirt'?54:44,sub==='skirt'?150:206]); else if(sub==='shorts') poly([78,50,162,50,172,140,128,146,120,96,112,146,68,140]); else poly([80,40,160,40,sub==='wide'?184:170,206,sub==='wide'?132:132,206,120,96,108,206,sub==='wide'?56:70,206]); }
  else if(cat==='dress'){ poly([96,34,144,34,150,70,140,96,190,206,50,206,100,96,90,70]); }
  else if(cat==='outer'){ const len = ['coat','trench','padding'].includes(sub) ? 214 : 180; poly([92,40,148,40,200,70,214,len-10,190,len-4,176,100,176,len,64,len,64,100,50,len-4,26,len-10,40,70]); }
  else if(cat==='shoes'){ if(sub==='boots') poly([80,60,124,60,128,150,186,166,188,190,72,190]); else if(sub==='heels') poly([60,170,90,120,130,150,180,150,182,170,170,170,166,196,158,196,156,172,90,172,78,196,62,196]); else poly([50,150,96,120,130,130,180,150,194,172,190,186,52,186]); }
  else if(cat==='bag'){ if(sub==='backpack'){ p.roundRect(70,64,100,140,26); } else if(sub==='clutch'){ p.roundRect(52,96,136,70,14); } else { p.roundRect(56,92,128,104,14); p.moveTo(90,92); p.bezierCurveTo(90,40,150,40,150,92); } }
  else { if(sub==='watch'){ p.roundRect(104,40,32,160,12); p.moveTo(150,120); p.arc(120,120,30,0,7); } else if(['necklace','earring','ring'].includes(sub)){ p.moveTo(170,90); p.arc(120,90,50,0,Math.PI); p.moveTo(132,160); p.arc(120,160,12,0,7); } else if(sub==='cap'||sub==='beanie'){ p.moveTo(60,150); p.bezierCurveTo(60,60,180,60,180,150); p.lineTo(sub==='cap'?212:180,sub==='cap'?160:150); p.lineTo(60,150); } else if(sub==='sunglasses'){ p.roundRect(52,100,58,40,16); p.roundRect(130,100,58,40,16); p.rect(108,108,24,6); } else { p.roundRect(60,90,120,60,30); } }
  x.fill(p); x.stroke(p);
  return silCache[key] = c.toDataURL('image/png');
}
const urlCache = new Map();
async function photoUrl(item){
  if(!item.photo) return item.photoUrl || silhouette(item.sub, item.color);
  if(urlCache.has(item.photo)) return urlCache.get(item.photo);
  const b = await DB.get('photos', item.photo); if(!b) return silhouette(item.sub, item.color);
  const u = URL.createObjectURL(b); urlCache.set(item.photo, u); return u;
}
// 화면에 그린 뒤 img[data-ph]에 사진을 채운다
async function fillPhotos(root=document){ for(const im of $$('img[data-ph]', root)){ const it=S.items.find(i=>i.id===im.dataset.ph); if(it) im.src = await photoUrl(it); im.removeAttribute('data-ph'); } }

/* ---------- 날씨 (Open-Meteo, 키 없이 무료) ---------- */
const WX = c => c===0?['맑음','sun'] : c<=2?['구름 조금','partly'] : c===3?['흐림','cloud'] : c<=48?['안개','fog'] : c<=57?['이슬비','rain'] : c<=67?['비','rain'] : c<=77?['눈','snow'] : c<=82?['소나기','rain'] : c<=86?['눈','snow'] : ['뇌우','storm'];
async function loadWeather(force){
  const p=S.place, cache=LS.get('wx', null);
  if(!force && cache && cache.lat===p.lat && cache.lon===p.lon && Date.now()-cache.at < 30*60e3){ S.wx=cache.data; return; }
  const q = `latitude=${p.lat}&longitude=${p.lon}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_probability_max,uv_index_max,wind_speed_10m_max&timezone=auto&forecast_days=7`;
  try { const r=await fetch('https://api.open-meteo.com/v1/forecast?'+q); if(!r.ok) throw new Error(r.status); const j=await r.json();
    const d=j.daily, days={};
    d.time.forEach((t, k) => days[t] = {date:t, code:d.weather_code[k], tmax:d.temperature_2m_max[k], tmin:d.temperature_2m_min[k], amax:d.apparent_temperature_max[k], amin:d.apparent_temperature_min[k], pop:d.precipitation_probability_max[k]||0, uv:d.uv_index_max[k]||0, wind:d.wind_speed_10m_max[k]||0});
    S.wx = {cur:{t:j.current.temperature_2m, at:j.current.apparent_temperature, code:j.current.weather_code, wind:j.current.wind_speed_10m, hum:j.current.relative_humidity_2m}, days};
    LS.set('wx', {lat:p.lat, lon:p.lon, at:Date.now(), data:S.wx});
  } catch(e){ S.wx = cache && cache.data || null; }
}
function dayWx(date){
  const w = S.wx && S.wx.days[date];
  if(w) return w;
  const t = settings.manualTemp!=null ? settings.manualTemp : 15;   // 예보가 없으면 직접 넣은 기온
  return {date, code:1, tmax:t+3, tmin:t-3, amax:t+3, amin:t-3, pop:0, uv:3, wind:2, manual:true};
}
function feels(w, hour){
  const lo=w.amin, hi=w.amax, h = hour==null ? 13 : hour;
  const t = h<9 ? lo+(hi-lo)*.25 : h<18 ? hi-(hi-lo)*.2 : lo+(hi-lo)*.35;
  return Math.round(t);
}

/* ---------- 코디 추천 ---------- */
function harmony(a, b){
  const A=COL[a], B=COL[b]; if(!A||!B) return 0;
  if(A.kind==='p' && B.kind==='p') return -1.5;
  if(A.kind==='p' || B.kind==='p') return (A.kind==='n'||B.kind==='n') ? 1 : -.3;
  if(A.kind==='n' || B.kind==='n') return a===b && a==='black' ? 1.2 : 1.6;
  if(A.kind==='e' && B.kind==='e') return 1.4;
  if(A.kind==='e' || B.kind==='e') { const h=(A.hue??B.hue); return (h>=0&&h<60)||h>330||(h>=120&&h<170) ? .8 : .2; }
  const d = Math.min(Math.abs(A.hue-B.hue), 360-Math.abs(A.hue-B.hue));
  return d<=30 ? 1 : d>=150 ? .3 : -1;
}
function outfitHarmony(list){
  const cs = list.filter(Boolean).map(i => i.color).filter(Boolean); if(cs.length<2) return {s:0, label:''};
  let s=0, n=0; for(let i=0;i<cs.length;i++) for(let j=i+1;j<cs.length;j++){ s+=harmony(cs[i], cs[j]); n++; }
  const loud = new Set(cs.filter(c => COL[c] && (COL[c].kind==='h'||COL[c].kind==='p'))).size;
  s = s/n - Math.max(0, loud-1)*1.2;
  const neu = cs.every(c => COL[c] && COL[c].kind==='n'), earth = cs.every(c => COL[c] && (COL[c].kind==='e'||COL[c].kind==='n'));
  const label = neu ? '무채색으로 깔끔하게' : loud===1 ? `${COL[cs.find(c=>COL[c].kind==='h'||COL[c].kind==='p')].name} 하나로 포인트` : earth ? '차분한 흙빛 톤' : loud>=2 ? '색이 많은 편' : '';
  return {s, label};
}
function rng(seed){ let x = seed*2654435761 % 4294967296 || 1; return () => (x = (x*1664525 + 1013904223) % 4294967296) / 4294967296; }
function itemScore(i, ctx){
  const st=styleOf(i), want=ctx.occ.st; let s = st.includes(want[0]) ? 2 : want.some(w=>st.includes(w)) ? 1 : -3;
  if(ctx.occ.k==='perform' && ['black','charcoal','navy'].includes(i.color)) s += 1;
  if(ctx.occ.k==='formal' && i.color==='white' && ['top','dress'].includes(catOf(i)) && catOf(i)==='dress') s -= 3;
  if(ctx.occ.k==='interview' && ['black','charcoal','navy','white','grey'].includes(i.color)) s += .7;
  if(i.lastWorn){ const dd=daysBetween(i.lastWorn, ctx.date); s += dd<=1 ? -1.6 : dd<=4 ? -.5 : dd>30 ? .7 : .2; } else s += .5;
  if(i.fav) s += .4;
  if(ctx.prof){ const se=D.SEASONS[ctx.prof.season]||{best:[],avoid:[]}, st=D.STYLES[ctx.prof.style], st2=ctx.prof.style2&&D.STYLES[ctx.prof.style2], near=['top','dress','outer'].includes(catOf(i))||['scarf','necklace','earring'].includes(i.sub)?1:.4;
    if(se.best.includes(i.color)) s += .9*near; else if(se.avoid.includes(i.color)) s -= .9*near;
    if(st.subs.includes(i.sub)) s += .7; else if(st2 && st2.subs.includes(i.sub)) s += .35; }
  const m=matOf(i);
  if(ctx.wet){ if(m==='suede'||i.sub==='sandals'||(catOf(i)==='shoes'&&(i.color==='white'||m==='canvas'))) s-=2; if(i.sub==='boots') s+=1; if(m==='suede'||m==='silk') s-=.8; }
  if(ctx.t>=27 && (m==='wool'||m==='cashmere'||m==='leather')) s -= 1.5;
  return s + ctx.r()*.9;
}
const warmFit = (w, range) => !range ? 0 : w<range[0] ? -(range[0]-w)*1.6 : w>range[1] ? -(w-range[1])*1.6 : .6;
function gapFor(cat, range, occ){
  const c = D.SUBS.filter(s => s.cat===cat && (!range || (s.w>=range[0]-.01 && s.w<=range[1]+.01)));
  const best = c.find(s => s.st.includes(occ.st[0])) || c.find(s => occ.st.some(x=>s.st.includes(x))) || c[0];
  return best ? {gap:true, cat, sub:best.k, label:best.name} : null;
}
function recommend(date, occK, hour, seed){
  const prof=PROFILE(), w=dayWx(date), t=feels(w, hour) - (prof&&prof.cold||0), band=D.BANDS.find(b => t>=b.min), occ=OCC[occK]||OCC.daily;
  const wet = w.pop>=50 || [51,53,55,61,63,65,80,81,82,95].includes(w.code), snow=[71,73,75,77,85,86].includes(w.code);
  const ctx = {date, t, occ, prof, wet:wet||snow, r:rng((seed||0)*7919 + parseYmd(date).getDate()*31 + occK.length)};
  const pool = active().filter(forMe), by = cat => pool.filter(i => catOf(i)===cat);
  const rank = (cat, range, n) => by(cat).map(i => ({i, s:itemScore(i, ctx) + warmFit(warmOf(i), range)})).sort((a,b)=>b.s-a.s).slice(0, n);
  const tops=rank('top', band.top, 6), bottoms=rank('bottom', band.bottom, 6), dresses=rank('dress', [band.top[0], band.top[1]+1], 4);
  const outerNeed = !!band.outer, outers = outerNeed ? rank('outer', band.outer, 6) : [];
  const shoes = rank('shoes', null, 6), bags = rank('bag', null, 6).filter(x => x.s>-2);
  const bases = [];
  tops.forEach(a => bottoms.forEach(b => bases.push({parts:[a.i, b.i], s:a.s+b.s})));
  dresses.forEach(d => bases.push({parts:[d.i], s:d.s*2 - .4}));
  if(!bases.length){ // 옷이 부족해도 빈칸으로 무엇이 필요한지 알려 준다
    const parts=[]; tops[0] ? parts.push(tops[0].i) : parts.push(gapFor('top', band.top, occ)); bottoms[0] ? parts.push(bottoms[0].i) : parts.push(gapFor('bottom', band.bottom, occ));
    bases.push({parts, s:0});
  }
  // 상·하의 조합을 먼저 고르고, 겉옷·신발은 앞 추천과 겹치지 않게 고른다
  bases.forEach(b => { const h=outfitHarmony(b.parts.filter(p => !p.gap)); b.v = b.s + h.s*2.2; });
  bases.sort((a,b) => b.v-a.v);
  const chosen=[], usedTop=new Set();
  for(const b of bases){ const k=b.parts[0] && (b.parts[0].id || b.parts[0].sub); if(usedTop.has(k) && bases.length>3) continue; usedTop.add(k); chosen.push(b); if(chosen.length===3) break; }
  const used = new Map(), reuse = i => (used.get(i.id)||0)*1.4, mark = i => i && !i.gap && used.set(i.id, (used.get(i.id)||0)+1);
  const picked = chosen.map(b => {
    const real = b.parts.filter(p => !p.gap);
    let outer=null;
    if(outerNeed){ let best=null; for(const o of outers){ const v=o.s - reuse(o.i) + outfitHarmony([...real, o.i]).s*1.2; if(!best||v>best.v) best={o:o.i, v}; }
      if(best && (best.v>-1.5 || !band.opt)) outer=best.o; else if(!band.opt) outer=gapFor('outer', band.outer, occ); }
    let shoe=null; { let best=null; for(const x of shoes){ const v=x.s - reuse(x.i) + outfitHarmony([...real, outer&&!outer.gap?outer:null, x.i]).s; if(!best||v>best.v) best={x:x.i, v}; } shoe = best ? best.x : gapFor('shoes', null, occ); }
    mark(outer); mark(shoe);
    return {parts:b.parts, outer, shoe, h:outfitHarmony([...b.parts, outer, shoe].filter(p => p && !p.gap))};
  });
  // 액세서리: 일정 + 날씨
  const wantAcc = [...occ.acc]; const tips = [];
  if(t<=5) wantAcc.unshift('scarf', 'gloves'); if(t<=0) wantAcc.unshift('beanie');
  if(t>=22 && w.uv>=6 && !['formal','interview','meeting','perform'].includes(occK)) wantAcc.unshift('sunglasses', 'cap');
  if(wet) tips.push({k:'umbrella', text:`비 올 확률 ${w.pop}%예요. 우산을 챙기고 스웨이드·흰 운동화는 피해요.`});
  if(snow) tips.push({k:'snow', text:'눈 소식이 있어요. 미끄럼 덜한 부츠가 좋아요.'});
  if(w.tmax - w.tmin >= 10) tips.push({k:'cloud', text:`일교차가 ${Math.round(w.tmax-w.tmin)}도예요. 벗고 입기 쉬운 겉옷을 챙겨요.`});
  if(w.wind>=30) tips.push({k:'fog', text:'바람이 강해요. 바람막이나 목을 덮는 옷이 좋아요.'});
  for(const L of picked){
    const real=[...L.parts, L.outer, L.shoe].filter(p => p && !p.gap);
    const acc=[], miss=[];
    const bag = bags.length ? bags.map(x => ({i:x.i, v:x.s - reuse(x.i) + outfitHarmony([...real, x.i]).s + (occ.acc.includes(x.i.sub)?1.2:0)})).sort((a,b)=>b.v-a.v)[0] : null;
    if(bag) acc.push(bag.i);
    for(const k of [...new Set(wantAcc)]){
      if(k===(bag&&bag.i.sub) || SUB[k].cat==='bag') { if(!bag && SUB[k].cat==='bag' && !miss.length) miss.push(SUB[k].name); continue; }
      const have = pool.filter(i => i.sub===k && !acc.includes(i)).map(i => ({i, v:outfitHarmony([...real, i]).s - reuse(i)*.5})).sort((a,b)=>b.v-a.v)[0];
      if(have){ if(acc.length<3) acc.push(have.i); } else if(miss.length<2) miss.push(SUB[k].name);
    }
    acc.forEach(mark); L.acc=acc; L.miss=miss;
    L.why=[{cls:'acc', t:`체감 ${t}도 · ${band.label}`, tip:`${band.tip} 날씨에 맞는 두께로 골랐어요.${prof&&prof.cold?` 추위·더위 진단에 맞춰 ${prof.cold>0?'2도 낮게':'2도 높게'} 봤어요.`:''}`}, {cls:'', t:occ.name, tip:occ.note}];
    if(L.h.label) L.why.push({cls:L.h.s>=.8?'ok':L.h.s<0?'warn':'', t:L.h.label, tip:'무채색은 어디에나 어울리고, 강한 색은 한 가지만 쓰면 깔끔해요.'});
    if(prof && prof.season){ const se=D.SEASONS[prof.season], good=real.filter(i => ['top','dress','outer'].includes(catOf(i)) && se.best.includes(i.color)); if(good.length) L.why.push({cls:'ok', t:`${se.name}에 맞는 색`, tip:`${good.map(itemName).join(', ')}은(는) 나에게 어울리는 색이에요.`}); }
    const fresh = real.find(i => !i.lastWorn || daysBetween(i.lastWorn, date)>30); if(fresh) L.why.push({cls:'', t:'오래 안 입은 옷 활용', tip:`${itemName(fresh)}을(를) 한동안 안 입었어요.`});
  }
  return {date, t, band, occ, w, wet, looks:picked, tips};
}


/* ---------- 나 알아보기: 스타일 성향 · 퍼스널 컬러 · 추위 ---------- */
const PCOL = () => LS.get('pcolor', null);
const PROFILE = () => { const p=LS.get('profile', null), c=PCOL(); if(!p && !c) return null;
  const o = Object.assign({style:'casual', style2:null, cold:0}, p||{}); o.season = c ? c.season : null; return o; };
const QZ = D.QUIZ.filter(q => q.sec!=='color');
function scoreQuiz(ans){
  const st={}, se={spring:0,summer:0,autumn:0,winter:0}; let w=0, d=0, cold=0;
  QZ.forEach((q, i) => { const a=q.a[ans[i]]; if(!a) return; const v=a[1];
    for(const k in v.s||{}) st[k]=(st[k]||0)+v.s[k]; w+=v.w||0; d+=v.d||0; if(v.cold!=null) cold=v.cold; if(v.se) se[v.se]+=3; });
  se.spring += (w>0?w:0) + (d<0?-d:0); se.autumn += (w>0?w:0) + (d>0?d:0); se.summer += (w<0?-w:0) + (d<0?-d:0); se.winter += (w<0?-w:0) + (d>0?d:0);
  const style = Object.entries(st).sort((a,b) => b[1]-a[1]), season = Object.entries(se).sort((a,b) => b[1]-a[1])[0][0];
  return {style:style[0]?style[0][0]:'casual', style2:style[1]&&style[1][1]>=2?style[1][0]:null, season, warm:w, cold, at:new Date().toISOString(), ans};
}
function openQuiz(first){
  let i=0; const ans=[];
  const sw = cs => cs && cs.length ? `<span class="row" style="gap:3px">${cs.map(c => `<i class="sw" style="background:${COL[c].hex}"></i>`).join('')}</span>` : '';
  const SEC = {style:'스타일 성향', color:'어울리는 색', body:'몸의 온도'};
  const step = () => {
    if(i===0 && first && !ans.length) return intro();
    if(i>=QZ.length) return result();
    const q=QZ[i];
    openSheet(`<div class="quiz"><div class="spread"><span class="tag acc">${SEC[q.sec]} · ${i+1}/${QZ.length}</span><button class="btn sm ghost" id="qz">나중에 하기</button></div>
      <div class="progress" style="margin:12px 0 16px"><i style="width:${i/QZ.length*100}%"></i></div>
      <h2>${esc(q.q)} ${q.tip?tip(q.tip):''}</h2>
      <div class="qopts">${q.a.map((a,k) => `<button class="qopt ${ans[i]===k?'on':''}" data-k="${k}">${sw(a[2])}<span>${esc(a[0])}</span></button>`).join('')}</div>
      <div class="foot">${i>0?'<button class="btn ghost" id="qb">이전</button>':''}</div></div>`, s => {
      $('#qz',s).onclick = () => { LS.set('profileSkip', true); closeSheet(); };
      $('#qb',s) && ($('#qb',s).onclick = () => { i--; step(); });
      $$('.qopt',s).forEach(b => b.onclick = () => { ans[i]=+b.dataset.k; b.classList.add('on'); setTimeout(() => { i++; step(); }, 180); });
    });
  };
  const intro = () => openSheet(`<div class="quiz"><span class="tag acc">옷장을 시작하기 전에</span><h2 style="margin-top:10px">1분 만에 나를 알아봐요</h2>
    <p class="sub">스타일 성향과 추위를 타는 정도를 5개 질문으로 알아봐요. 어울리는 색은 다음에 얼굴 사진 한 장으로 찾아요. 결과는 코디 추천과 살 것 추천에 반영돼요. 이 기기에만 저장돼요.</p>
    <div class="qintro">${['스타일 성향 4문항','추위·더위 1문항','퍼스널 컬러는 사진으로'].map(t => `<div class="li">${ico('check')}<div class="grow small">${t}</div></div>`).join('')}</div>
    <div class="foot"><button class="btn ghost" id="qz">나중에 하기</button><button class="btn primary" id="qs">시작하기</button></div></div>`, s => {
    $('#qz',s).onclick = () => { LS.set('profileSkip', true); closeSheet(); }; $('#qs',s).onclick = () => { ans.length=0; ans.push(undefined); ans.length=0; first=false; step(); }; });
  const result = () => { const p=scoreQuiz(ans); LS.set('profile', p); const se=D.SEASONS[p.season], st=D.STYLES[p.style];
    openSheet(`<div class="quiz"><span class="tag acc">나의 결과</span>${profileHtml(p)}
      <div class="foot"><button class="btn ghost" id="qr">다시 하기</button><button class="btn primary" id="qd">${PCOL()?ico('closet')+'옷장 시작하기':ico('palette')+'사진으로 내 컬러 찾기'}</button></div></div>`, s => {
      $('#qr',s).onclick = () => { i=0; ans.length=0; step(); }; $('#qd',s).onclick = () => { closeSheet(); if(!PCOL()) go('color'); else render(); }; }); };
  step();
}
function profileHtml(p, compact){
  const se=D.SEASONS[p.season]||{name:'사진으로 찾기',best:[],avoid:[],desc:''}, st=D.STYLES[p.style], chips = ks => ks.map(k => `<span class="chip" style="cursor:default"><i class="sw" style="background:${COL[k].hex}"></i>${COL[k].name}</span>`).join('');
  return `<div class="prof"><div class="prof-row"><div><small class="muted">어울리는 색</small><b>${se.name}</b></div><div><small class="muted">스타일</small><b>${st.name}${p.style2?' + '+D.STYLES[p.style2].name:''}</b></div><div><small class="muted">체감 조정</small><b>${p.cold>0?'추위 탐 (-2°)':p.cold<0?'더위 탐 (+2°)':'보통'}</b></div></div>
    ${compact ? `<div class="chips" style="margin-top:10px">${chips(se.best.slice(0,6))}</div>` : `
    <p class="small" style="margin:12px 0 6px">${esc(se.desc)}</p><div class="chips">${chips(se.best)}</div>
    <p class="small muted" style="margin:10px 0 6px">얼굴 가까이에는 피하면 좋은 색</p><div class="chips">${chips(se.avoid)}</div>
    <p class="small" style="margin:14px 0 6px">${esc(st.desc)}</p><p class="small muted" style="margin:0">잘 맞는 옷: ${st.subs.slice(0,6).map(k => SUB[k].name).join(', ')}</p>
    `}</div>`;
}
function profileCard(){
  const p=PROFILE();
  if(!p) return `<div class="card"><h2>나 알아보기</h2><p class="sub">스타일 성향과 어울리는 색을 알면 코디가 더 정확해져요. 1분이면 돼요.</p><button class="btn primary sm" id="quizBtn">${ico('palette')}진단 시작하기</button></div>`;
  return `<div class="card"><div class="spread"><h2>나의 스타일</h2><button class="btn sm ghost" id="quizBtn">다시 하기</button></div>${profileHtml(p, true)}</div>`;
}

/* ---------- 렌더링: 공통 ---------- */
const TABS = [['today','오늘','today'],['closet','옷장','closet'],['color','컬러','palette'],['fit','피팅','fit'],['plan','일정','plan'],['buy','구매','buy'],['rank','랭킹','rank']];
function renderTabs(){
  const h = TABS.map(([k,n,i]) => `<button data-go="${k}" class="${S.tab===k?'on':''}">${n}</button>`).join('');
  $('#tabsTop').innerHTML = h;
  $('#tabsBottom').innerHTML = TABS.map(([k,n,i]) => `<button data-go="${k}" class="${S.tab===k?'on':''}">${ico(i)}<span>${n}</span></button>`).join('');
}
addEventListener('storage', e => { if(e.key===HOME_KEY && ['today','closet'].includes(S.tab)) render(S.tab); });
function go(tab){ if(!TABS.some(t=>t[0]===tab)) tab='today'; if(tab!=='closet' && ST){ ST.dispose(); ST=null; } if(tab==='closet' && S.tab!=='closet') S.closetIntro=true; S.tab=tab; $$('.view').forEach(v => v.classList.toggle('on', v.id==='v-'+tab)); renderTabs(); render(tab); if(location.hash!=='#'+tab) history.replaceState(null, '', '#'+tab); scrollTo({top:0}); }
document.addEventListener('click', e => { const g=e.target.closest('[data-go]'); if(g){ e.preventDefault(); go(g.dataset.go); } });
function render(tab=S.tab){ if(tab!=='today') S.occDay=null; else if(S.evSig!==S.events.length){ S.evSig=S.events.length; S.occDay=null; }
   ({today:renderToday, closet:renderCloset, fit:renderFit, plan:renderPlan, color:renderColor, buy:renderBuy, rank:renderRank})[tab](); }
function renderTheme(){ const d=document.documentElement.dataset.theme==='dark'; $('#themeBtn').innerHTML = ico(d?'sun':'moon'); }
$('#themeBtn').onclick = () => { const d=document.documentElement.dataset.theme==='dark'?'light':'dark'; document.documentElement.dataset.theme=d; try{localStorage.setItem('nook-theme', d)}catch(e){} for(const k in silCache) delete silCache[k]; renderTheme(); render(); };
addEventListener('nook-theme', () => { renderTheme(); render(); }); // 기기 설정은 따르지 않고 누크 테마(기본 라이트)를 따라요

const pieceHtml = (p, label) => p.gap
  ? `<button class="piece gap" data-gap="${p.sub}" data-tip="옷장에 맞는 옷이 없어요. 이런 옷이 있으면 좋아요."><span class="ph">${ico('plus')}</span><span>${esc(p.label)}<small>${esc(label)} · 없음</small></span></button>`
  : `<button class="piece" data-item="${p.id}"><img class="ph" data-ph="${p.id}" alt=""><span>${esc(itemName(p))}<small>${esc(label)}</small></span></button>`;
function lookHtml(L, idx, opts={}){
  const parts = [...L.parts.map(p => [p, p.gap ? CAT[p.cat].name : CAT[catOf(p)].name]), ...(L.outer?[[L.outer,'겉옷']]:[]), ...(L.shoe?[[L.shoe,'신발']]:[]), ...L.acc.map(a => [a, subOf(a).name])];
  return `<div class="look" data-look="${idx}">
    <div class="look-head"><b>${opts.title || ['추천 1','추천 2','추천 3'][idx]}</b>${idx===0&&!opts.title?'<span class="tag acc">가장 잘 맞아요</span>':''}</div>
    <div class="pieces">${parts.map(([p,l]) => pieceHtml(p, l)).join('')}</div>
    ${L.miss && L.miss.length ? `<div class="small muted" style="margin-top:8px">있으면 더 좋아요: ${L.miss.map(esc).join(', ')}</div>` : ''}
    <div class="why">${L.why.map(w => `<span class="tag ${w.cls}" data-tip="${esc(w.tip)}">${esc(w.t)}</span>`).join('')}</div>
    ${opts.actions===false ? '' : `<div class="look-actions">
      ${opts.isToday ? `<button class="btn primary sm" data-wear="${idx}">${ico('check')}오늘 이걸로 입기</button>` : `<button class="btn primary sm" data-plan="${idx}">${ico('plan')}이 날 코디로 저장</button>`}
      ${opts.isToday ? `<button class="btn sm" data-try="${idx}" data-tip="내 사진에 이 코디를 입혀 봐요.">${ico('fit')}입어 보기</button>` : ''}
      <button class="btn sm" data-share="${idx}" data-tip="코디 사진을 모아 랭킹에 올려요. 다른 사람들이 좋아요를 눌러 순위가 정해져요.">${ico('rank')}랭킹에 올리기</button>
    </div>`}
  </div>`;
}
function bindPieces(root){
  $$('[data-item]', root).forEach(b => b.onclick = () => openItem(S.items.find(i => i.id===b.dataset.item)));
  $$('[data-gap]', root).forEach(b => b.onclick = () => { const s=SUB[b.dataset.gap]; openSheet(`<h2>${esc(s.name)}이(가) 있으면 좋아요</h2><p class="sub">지금 옷장에는 이 날씨·일정에 맞는 ${esc(CAT[s.cat].name)}이 없어요. 갖고 있다면 사진을 올려 주세요. 사려고 한다면 [구매] 탭의 "살 것"에 담겨 있어요.</p><div class="foot"><button class="btn" id="gx">닫기</button><button class="btn primary" id="ga">${ico('upload')}사진 올리기</button></div>`, s2 => { $('#gx',s2).onclick=closeSheet; $('#ga',s2).onclick=()=>{closeSheet(); go('closet'); $('#fileIn').click();}; }); });
  fillPhotos(root);
}

/* ---------- 내 집(nook.home.v1): 옷장 구역과 놓인 가구 ----------
   3D 스튜디오가 쓰는 공용 저장소를 읽기만 해요. 옷장 앱은 옷장(closet) 구역에 놓인 가구만 봐요.
   전신거울 → 오늘 코디 전신 미리보기, 행거·옷장 칸 수 → 옷장 정리 칸. */
const HOME_KEY = 'nook.home.v1';
const STUDIO = CFG.studioUrl || 'https://os.blessbannatt.com/#/studio';
const RE_MIRROR = /mirror|거울/, RE_RAIL = /pax|rail|rack|hanger|wardrobe|closet|행거|옷장|옷걸이|드레스룸/;
function homeRead(){ try { const v=JSON.parse(localStorage.getItem(HOME_KEY)); return v && Array.isArray(v.rooms) ? v : null; } catch(e){ return null; } }
const furnText = it => [it.sku, it.prop, it.name, it.n, it.kind, it.type].filter(Boolean).join(' ').toLowerCase();
function railCols(it){
  if(+it.cols > 0) return Math.round(+it.cols);
  const w = +it.w || +it.unit || 0; if(w > 0) return Math.max(1, Math.round((w > 10 ? w/100 : w) / .5));
  const m = furnText(it).match(/(\d{2,3})\s*(cm)?/); if(m && +m[1] >= 50) return Math.max(1, Math.round(+m[1]/50));
  return 1;
}
function closetHome(){
  const h = homeRead(); if(!h) return {home:null, room:null, items:[], mirror:false, rails:0};
  const rooms = h.rooms.filter(r => (r.zones||[]).some(z => z.app==='closet'));
  const room = rooms.find(r => r.kind!=='virtual') || rooms[0] || null;
  if(!room) return {home:h, room:null, items:[], mirror:false, rails:0};
  const zid = new Set(room.zones.filter(z => z.app==='closet').map(z => z.id));
  const items = (room.items||[]).filter(it => zid.has(it.zone));
  const mirror = items.some(it => RE_MIRROR.test(furnText(it)));
  const rails = items.filter(it => !RE_MIRROR.test(furnText(it)) && RE_RAIL.test(furnText(it))).reduce((n, it) => n + railCols(it), 0);
  return {home:h, room, items, mirror, rails, bake: typeof room.bake==='string' && /^(https?:|data:image|\/|\.)/.test(room.bake) ? room.bake : ''};
}
function studioHref(H){ if(window.NookHome) return NookHome.studioHref('closet',''); const inOS=location.hostname!=='show0963-sudo.github.io'&&location.pathname.indexOf('/places/')===0; return (inOS?'':'https://os.blessbannatt.com')+'/#/room/space?'+encodeURIComponent('?room=closet'); }
function roomHero(H, o){
  const name = H.room ? `${esc(H.room.name||'내 방')} · 옷장 구역` : '내 방';
  const look = o.look, lookLine = look ? [...look.parts, look.outer, look.shoe].filter(Boolean).filter(p => !p.gap).slice(0,3).map(itemName).map(esc).join(' · ') : '';
  const next = o.evs.find(e => e.time) || o.evs[0];
  return `<div class="room-hero${H.bake?' baked':''}"${H.bake?` style="--bake:url('${esc(H.bake).replace(/'/g,'%27')}')"`:''}>
    <div class="rh-top">
      <div class="rh-title"><small>${name}</small><h1>${o.title}</h1><p>${o.sub}</p></div>
      <a class="icon-btn glass rh-deco" href="${esc(studioHref(H))}" target="_top" data-tip="${H.room ? '이 방을 꾸며요. 옷장 구역에 놓은 가구에 따라 기능이 켜져요.' : '스튜디오에서 내 방을 만들고 옷장 구역을 칠하면, 이 화면 뒤에 내 방이 깔려요.'}" aria-label="꾸미기">${ico('brush')}</a>
    </div>
    <div class="rh-cards">
      ${lookLine ? `<button class="rh-card glass" data-rh="look"><small>오늘 코디</small><b>${lookLine}</b></button>` : `<button class="rh-card glass" data-go="closet"><small>옷장</small><b>옷을 올리면 코디를 골라 드려요</b></button>`}
      ${next ? `<button class="rh-card glass" data-rh="ev"><small>${next.time||'종일'} 일정</small><b>${esc(next.title)}</b></button>` : ''}
      ${H.mirror ? `<button class="rh-card glass on" data-rh="mirror"><small>${ico('mirror')}전신거울</small><b>오늘 코디 전신으로 보기</b></button>`
        : `<span class="rh-card glass off" data-tip="스튜디오에서 옷장 구역에 전신거울을 놓으면, 오늘 코디를 전신으로 미리 보는 거울이 켜져요."><small>${ico('mirror')}전신거울</small><b>놓으면 켜져요</b></span>`}
    </div>
  </div>`;
}
function openMirror(L){
  if(!L) return;
  const top = L.outer || L.parts.find(p => !p.gap && ['top','dress'].includes(catOf(p)));
  const inner = L.outer ? L.parts.find(p => !p.gap && ['top','dress'].includes(catOf(p))) : null;
  const bottom = L.parts.find(p => !p.gap && catOf(p)==='bottom');
  const rows = [top, bottom, L.shoe].filter(Boolean);
  openSheet(`<h2>${ico('mirror')} 전신거울</h2><p class="sub">오늘 코디를 위에서 아래로 겹쳐 봤어요. 진짜 내 모습은 사진으로 입어 보기에서 볼 수 있어요.</p>
    <div class="mirror"><div class="mirror-in">
      ${rows.map((p,i) => `<div class="mr-row mr-${i===0?'top':p===L.shoe?'shoe':'bottom'}"><img class="ph" data-ph="${p.id}" alt=""></div>`).join('')}
      ${inner ? `<div class="mr-inner"><img class="ph" data-ph="${inner.id}" alt=""><small>안에 ${esc(itemName(inner))}</small></div>` : ''}
      <i class="mr-shine"></i></div></div>
    <div class="foot"><button class="btn primary" id="mrFit">${ico('fit')}사진으로 입어 보기</button><button class="btn ghost" id="mrX">닫기</button></div>`, sh => {
    $('#mrX', sh).onclick = closeSheet;
    $('#mrFit', sh).onclick = () => { closeSheet(); fitFromLook(L); go('fit'); };
    fillPhotos(sh);
  });
}
const HANG = ['outer','dress','top','bottom'];
function railPlan(n){
  const its = active().filter(i => HANG.includes(catOf(i))).sort((a,b) => HANG.indexOf(catOf(a))-HANG.indexOf(catOf(b)) || D.COLORS.findIndex(c=>c.k===a.color)-D.COLORS.findIndex(c=>c.k===b.color));
  if(!its.length || n < 1) return [];
  const per = Math.ceil(its.length / n), out = [];
  for(let k=0; k<n; k++){ const part = its.slice(k*per, (k+1)*per); if(!part.length) break;
    const by = {}; part.forEach(i => { const c=catOf(i); by[c]=(by[c]||0)+1; });
    out.push({k:k+1, n:part.length, cats:Object.entries(by).map(([c,m]) => `${CAT[c].name} ${m}`).join(' · '), cols:[...new Set(part.map(i => i.color))].slice(0,6), first:part[0], last:part[part.length-1]}); }
  return out;
}
function railCard(H){
  if(!H.rails) return '';
  const plan = railPlan(H.rails); if(!plan.length) return '';
  const left = active().filter(i => HANG.includes(catOf(i))).length;
  return `<div class="card rail-plan"><div class="spread"><h2>내 행거 ${H.rails}칸 정리 ${tip('스튜디오에서 옷장 구역에 놓은 행거·옷장 폭으로 칸 수를 셌어요(50cm에 1칸). 겉옷 → 원피스 → 상의 → 하의, 같은 종류는 색 순서로 나눴어요.')}</h2><small class="muted">걸 옷 ${left}벌 · 칸마다 약 ${Math.ceil(left/H.rails)}벌</small></div>
    <div class="rp-row">${plan.map(c => `<div class="rp-slot"><b>${c.k}칸</b><span>${esc(c.cats)}</span><div class="dots">${c.cols.map(k => `<i class="sw" style="background:${(COL[k]||COL.grey).hex}"></i>`).join('')}</div></div>`).join('')}</div></div>`;
}

/* ---------- 오늘 ---------- */
let lastRec = null;
function eventsOn(date){ return S.events.filter(e => e.date===date).sort((a,b) => (a.time||'99').localeCompare(b.time||'99')); }
function renderToday(){
  const v=$('#v-today'), date=S.day, evs=eventsOn(date), isToday = date===today();
  if(!S.occ || S.occDay!==date){ S.occ = evs[0] ? evs[0].occ : (isToday && [0,6].includes(new Date().getDay()) ? 'daily' : 'daily'); S.occDay=date; }
  const hour = (() => { const e=evs.find(e => e.occ===S.occ && e.time); return e ? +e.time.slice(0,2) : null; })();
  const rec = lastRec = recommend(date, S.occ, hour, S.seed), w=rec.w, wx=S.wx;
  const hr=new Date().getHours(), greet = hr<11 ? '좋은 아침이에요' : hr<17 ? '좋은 오후예요' : '오늘 하루 수고했어요';
  const planned = evs.find(e => e.look && e.look.length);
  const days = wx ? Object.keys(wx.days) : [today()];
  const [wl, wi] = WX(isToday && wx ? wx.cur.code : w.code);
  const H = closetHome();
  v.innerHTML = `
  ${roomHero(H, {title: isToday ? greet : fmtDay(date), sub: `${isToday ? fmtDay(date)+' · ' : ''}${esc(S.place.name)} 날씨와 일정에 맞춰 골랐어요.`, look: planned ? plannedLook(planned, rec) : rec.looks[0], evs})}
  <div class="grid2"><div>
    <div class="card">
      <div class="spread"><h2>날씨 ${tip('Open-Meteo 무료 예보를 써요. 체감 기온은 일정 시간에 맞춰 계산해요(아침·저녁은 더 낮게).')}</h2>
        <button class="btn ghost sm" id="placeBtn">${ico('pin')}${esc(S.place.name)}</button></div>
      ${w.manual ? `<p class="sub">예보를 불러오지 못했어요. 기온을 직접 정하면 그 기준으로 골라요.</p><div class="row pc-set"><input type="number" id="manT" aria-label="직접 정하는 기온(도)" value="${settings.manualTemp??15}" style="width:90px"> <span>도</span><button class="btn sm" id="manBtn">적용</button><button class="btn sm ghost" id="wxRetry">${ico('refresh')}다시 불러오기</button></div>` : `
      <div class="wx"><div class="wx-ico">${ico(wi)}</div>
        <div><div class="wx-now">${Math.round(isToday && wx ? wx.cur.t : w.tmax)}°</div><div class="small muted">${wl} · 체감 ${rec.t}°</div></div>
        <div class="wx-meta"><span>최고 ${Math.round(w.tmax)}° · 최저 ${Math.round(w.tmin)}°</span><span>비 올 확률 ${w.pop}%</span><span>자외선 ${Math.round(w.uv)} · 바람 ${Math.round(w.wind)}km/h</span></div></div>`}
      <div class="days">${days.map(d => { const x=dayWx(d), [, ic]=WX(x.code), has=eventsOn(d).length; return `<button class="day ${d===date?'on':''}" data-day="${d}"><span>${d===today()?'오늘':WD[parseYmd(d).getDay()]}</span>${ico(ic)}<b>${Math.round(x.tmax)}°</b><span>${Math.round(x.tmin)}°</span>${has?'<i class="ev"></i>':''}</button>`; }).join('')}</div>
    </div>
  </div><div>
    <div class="card"><h2>${isToday?'오늘':'이 날'} 일정</h2>
      ${evs.length ? `<div class="list">${evs.map(e => `<div class="li"><div class="when"><b>${e.time||'종일'}</b></div><div class="grow"><b>${esc(e.title)}</b><small>${OCC[e.occ].name}</small></div><button class="btn sm" data-ev="${e.id}">수정</button></div>`).join('')}</div>` : '<p class="sub">일정이 없어요.</p>'}
      <button class="btn sm" id="addEv" style="margin-top:6px">${ico('plus')}일정 추가</button>
    </div>
    ${rec.tips.length ? `<div class="card"><h2>챙길 것</h2><div class="list">${rec.tips.map(t => `<div class="li">${ico(t.k==='umbrella'?'umbrella':t.k)}<div class="grow small">${esc(t.text)}</div></div>`).join('')}</div></div>` : ''}
    ${colorCard()}
    ${todoCard()}
  </div></div>
    <div class="card">
      <div class="spread"><h2>${isToday?'오늘':'이 날'} 코디</h2><button class="btn ghost sm" id="reroll">${ico('refresh')}다른 조합</button></div>
      <p class="sub">어디에 가나요? 일정이 있으면 자동으로 골라 둬요.</p>
      <div class="chips" id="occChips" style="margin-bottom:14px">${D.OCC.map(o => `<button class="chip ${o.k===S.occ?'on':''}" data-occ="${o.k}">${o.name}</button>`).join('')}</div>
      ${active().length ? '' : `<div class="empty"><b>옷장이 비어 있어요</b>옷 사진을 올리면 내 옷으로 골라 드려요. 먼저 예시 옷장으로 둘러봐도 돼요.<div class="row" style="justify-content:center;margin-top:12px"><button class="btn primary" data-go="closet">${ico('upload')}옷 올리러 가기</button><button class="btn" id="sampleBtn">예시 옷장으로 보기</button></div></div>`}
      ${planned ? lookHtml(plannedLook(planned, rec), 0, {title:`저장한 코디 · ${esc(planned.title)}`, isToday}) : ''}
      <div class="looks wide" style="${planned?'margin-top:12px':''}">${rec.looks.map((L,i) => lookHtml(L, i, {isToday})).join('')}</div>
    </div>
`;
  $$('[data-day]', v).forEach(b => b.onclick = () => { S.day=b.dataset.day; S.seed=0; renderToday(); });
  $$('[data-occ]', v).forEach(b => b.onclick = () => { S.occ=b.dataset.occ; S.seed=0; renderToday(); });
  $('#reroll', v).onclick = () => { S.seed++; renderToday(); };
  $$('[data-rh]', v).forEach(b => b.onclick = () => {
    const L = planned ? plannedLook(planned, rec) : rec.looks[0];
    if(b.dataset.rh==='mirror') openMirror(L);
    else if(b.dataset.rh==='look') { const el=$('.look', v); el && el.scrollIntoView({behavior:'smooth', block:'center'}); }
    else { const el=$('[data-ev]', v); el && el.scrollIntoView({behavior:'smooth', block:'center'}); }
  });
  $('#placeBtn', v) && ($('#placeBtn', v).onclick = openPlace);
  $('#manBtn', v) && ($('#manBtn', v).onclick = () => { settings.manualTemp = +$('#manT').value; saveSettings(); renderToday(); });
  $('#wxRetry', v) && ($('#wxRetry', v).onclick = async () => { await loadWeather(true); renderToday(); });
  $('#sampleBtn', v) && ($('#sampleBtn', v).onclick = addSamples);
  $('#addEv', v).onclick = () => openEvent({date});
  $('#quizBtn', v) && ($('#quizBtn', v).onclick = () => openQuiz(false));
  $('#pcGo', v) && ($('#pcGo', v).onclick = () => go('color'));
  pcFaceFill(v);
  $$('[data-ev]', v).forEach(b => b.onclick = () => openEvent(S.events.find(e => e.id===b.dataset.ev)));
  const looksOf = idx => planned ? (idx==='p' ? null : rec.looks[idx]) : rec.looks[idx];
  $$('.look', v).forEach((el, n) => {
    const L = planned && n===0 ? plannedLook(planned, rec) : rec.looks[planned ? n-1 : n];
    const w=$('[data-wear]', el), p=$('[data-plan]', el), s=$('[data-share]', el), tr=$('[data-try]', el);
    tr && (tr.onclick = () => { fitFromLook(L); go('fit'); });
    w && (w.onclick = () => wearLook(L));
    p && (p.onclick = () => planLook(L, date));
    s && (s.onclick = () => openShare(L, rec));
  });
  bindPieces(v);
}
function plannedLook(ev, rec){
  const its = ev.look.map(id => S.items.find(i => i.id===id)).filter(Boolean);
  const main = its.filter(i => ['top','bottom','dress'].includes(catOf(i)));
  return {parts:main, outer:its.find(i=>catOf(i)==='outer')||null, shoe:its.find(i=>catOf(i)==='shoes')||null, acc:its.filter(i=>['bag','acc'].includes(catOf(i))), miss:[], h:outfitHarmony(its), why:[{cls:'acc', t:`체감 ${rec.t}도`, tip:'저장해 둔 코디예요. 날씨가 바뀌었으면 아래 추천도 함께 봐요.'}]};
}
const lookItems = L => [...L.parts, L.outer, L.shoe, ...(L.acc||[])].filter(p => p && !p.gap);
async function wearLook(L){
  const its = lookItems(L); if(!its.length) return toast('옷장에 있는 옷이 없어요');
  const d=today();
  for(const i of its){ if(i.lastWorn!==d){ i.wears=(i.wears||0)+1; i.sinceWash=(i.sinceWash||0)+1; } i.lastWorn=d; await DB.put('items', i); }
  const rec = {id:uid(), date:d, items:its.map(i=>i.id), occ:S.occ, t:lastRec ? lastRec.t : null};
  S.wears = S.wears.filter(w => w.date!==d); S.wears.push(rec); await DB.put('wears', rec);
  for(const w of (await DB.all('wears'))) if(w.date===d && w.id!==rec.id) await DB.del('wears', w.id);
  toast('오늘 입은 옷으로 기록했어요'); renderToday();
}
async function planLook(L, date){
  const its = lookItems(L); if(!its.length) return toast('옷장에 있는 옷이 없어요');
  let ev = eventsOn(date).find(e => e.occ===S.occ) || eventsOn(date)[0];
  if(!ev){ ev = {id:uid(), date, time:'', title:OCC[S.occ].name, occ:S.occ}; S.events.push(ev); }
  ev.look = its.map(i => i.id); await DB.put('events', ev); toast(`${fmtDay(date)} 코디로 저장했어요`); renderToday();
}
function todoCard(){
  const sleep = active().filter(i => ['top','bottom','dress','outer'].includes(catOf(i)) && (!i.lastWorn ? (i.added && daysBetween(i.added.slice(0,10), today())>60) : daysBetween(i.lastWorn, today())>90));
  if(!sleep.length) return '';
  return `<div class="card"><h2>옷장 알림</h2><div class="list">
    ${sleep.length ? `<div class="li">${ico('closet')}<div class="grow"><b>석 달 넘게 안 입은 옷 ${sleep.length}벌</b><small>추천에 조금 더 자주 넣어 드릴게요.</small></div><button class="btn sm" data-go="buy">보기</button></div>` : ''}
  </div></div>`;
}
function openPlace(){
  openSheet(`<h2>날씨 기준 위치</h2><p class="sub">도시나 동네 이름을 찾거나, 지금 위치를 써요. 위치는 이 기기에만 저장돼요.</p>
    <div class="row"><input type="search" id="pq" placeholder="예: 부산, 판교, Tokyo" style="flex:1"><button class="btn" id="pfind">찾기</button></div>
    <div class="list" id="pres" style="margin-top:8px"></div>
    <div class="foot"><button class="btn" id="pgeo">${ico('pin')}지금 위치 쓰기</button><button class="btn ghost" id="px">닫기</button></div>`, s => {
    const pick = async (name, lat, lon) => { S.place={name, lat:+lat, lon:+lon}; LS.set('place', S.place); closeSheet(); await loadWeather(true); renderToday(); };
    $('#px',s).onclick = closeSheet;
    const find = async () => { const q=$('#pq',s).value.trim(); if(!q) return; $('#pres',s).innerHTML='<p class="sub">찾는 중이에요</p>';
      try { const r=await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=6&language=ko&name=${encodeURIComponent(q)}`); const j=await r.json();
        $('#pres',s).innerHTML = (j.results||[]).map(p => `<div class="li"><div class="grow"><b>${esc(p.name)}</b><small>${esc([p.admin1,p.country].filter(Boolean).join(', '))}</small></div><button class="btn sm" data-p="${esc(p.name)}|${p.latitude}|${p.longitude}">고르기</button></div>`).join('') || '<p class="sub">찾지 못했어요. 다른 이름으로 해 봐요.</p>';
        $$('[data-p]', s).forEach(b => b.onclick = () => pick(...b.dataset.p.split('|')));
      } catch(e){ $('#pres',s).innerHTML='<p class="sub">지금은 찾을 수 없어요. 인터넷 연결을 확인해 주세요.</p>'; } };
    $('#pfind',s).onclick = find; $('#pq',s).onkeydown = e => e.key==='Enter' && find();
    $('#pgeo',s).onclick = () => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => pick('내 위치', p.coords.latitude.toFixed(3), p.coords.longitude.toFixed(3)), () => toast('위치 권한이 없어요. 이름으로 찾아 주세요'), {timeout:8000}) : toast('이 기기는 위치를 쓸 수 없어요');
  });
}

/* ---------- 옷장 ---------- */
function renderCloset(){
  const v=$('#v-closet'), all=active();
  const q=S.q.trim(), list = all.filter(i => (S.filter==='all' || catOf(i)===S.filter) && (!q || (itemName(i)+' '+(i.brand||'')+' '+(i.store||'')).includes(q)));
  const sorters = {new:(a,b)=>(b.added||'').localeCompare(a.added||''), most:(a,b)=>(b.wears||0)-(a.wears||0), old:(a,b)=>(a.lastWorn||'0').localeCompare(b.lastWorn||'0'), color:(a,b)=>D.COLORS.findIndex(c=>c.k===a.color)-D.COLORS.findIndex(c=>c.k===b.color)};
  list.sort(sorters[S.sort]);
  const counts = Object.fromEntries(D.CATS.map(c => [c.k, all.filter(i => catOf(i)===c.k).length]));
  const card = i => `<button class="item" data-item="${i.id}"><img class="ph" data-ph="${i.id}" alt="" loading="lazy"><div class="meta"><b>${esc(itemName(i))}</b><small class="dots"><i class="sw" style="background:${(COL[i.color]||COL.grey).hex}"></i>${esc(subOf(i).name)} · ${i.wears||0}번 입음</small></div></button>`;
  const view = all.length ? LS.get('closetView', 'store') : 'list';
  v.innerHTML = `
  <div class="hello spread"><div><h1>내 옷장</h1><p>${all.length}벌 · 사진을 올리면 종류와 색을 정리해 드려요.</p></div>${all.length ? `<div class="seg" id="viewSeg"><button data-v="store" class="${view==='store'?'on':''}">매장 보기</button><button data-v="list" class="${view==='list'?'on':''}">목록</button></div>` : ''}</div>
  ${all.length ? railCard(closetHome()) : ''}
  ${view==='store' ? `<div class="card store-card"><div class="store-box">
    <canvas id="stCv" aria-label="내 옷장 3D 매장"></canvas>
    <div class="st-load" id="stLoad"><span class="spin"></span>옷장을 펼치는 중이에요</div>
    <div class="st-search glass"><div class="st-q"><input type="search" id="stQ" placeholder="옷 찾기 (예: 네이비 니트, 코트)" autocomplete="off"><button class="icon-btn sm" id="stX" aria-label="지우기" hidden>${ico('plus','style="transform:rotate(45deg)"')}</button></div><div class="st-sug" id="stSug" hidden></div></div>
    <div class="st-tools"><div class="seg glass" id="stColor"><button data-c="0" class="${LS.get('closetReal', false)?'':'on'}">모형</button><button data-c="1" class="${LS.get('closetReal', false)?'on':''}">실제 색</button></div><button class="icon-btn sm glass" id="stHome" aria-label="전체 보기" data-tip="매장 전체 보기">${ico('closet')}</button></div>
    <div class="st-card glass" id="stCard" hidden></div>
  </div></div>` : ''}
  <div class="card wardrobe">
    <div class="toolbar">
      <button class="btn primary" id="upBtn">${ico('upload')}사진 올리기</button>
      <button class="btn" id="camBtn">${ico('camera')}찍기</button>
      <button class="btn" id="buyBtn" data-tip="영수증 사진이나 쇼핑몰 상품 주소로 산 옷을 넣어요. 가격·산 곳·산 날이 같이 기록돼요.">${ico('buy')}산 옷 넣기</button>
      <button class="btn ghost" id="addBtn">${ico('plus')}사진 없이 추가</button>
      <button class="btn ghost sm" id="sndBtn" style="margin-left:auto" data-tip="옷장을 열 때 옷걸이가 레일을 따라 미끄러지는 소리를 내요.">${ico(settings.sound===false?'mute':'sound')}소리 ${settings.sound===false?'꺼짐':'켜짐'}</button>
    </div>
    <div id="draftBox"></div>
    ${view==='store' ? '' : `<div class="toolbar">
      <div class="seg" id="catSeg"><button data-c="all" class="${S.filter==='all'?'on':''}">전체 ${all.length}</button>${D.CATS.map(c => `<button data-c="${c.k}" class="${S.filter===c.k?'on':''}">${c.name} ${counts[c.k]}</button>`).join('')}</div>
      <input type="search" id="qIn" placeholder="이름·브랜드 찾기" value="${esc(S.q)}">
      <select id="sortSel" style="width:auto">${[['new','최근 추가'],['most','많이 입은'],['old','오래 안 입은'],['color','색깔별']].map(([k,n]) => `<option value="${k}" ${S.sort===k?'selected':''}>${n}</option>`).join('')}</select>
    </div>
    ${!all.length ? `<div class="empty"><b>아직 옷이 없어요</b>갖고 있는 옷을 찍어 올리거나, 예시 옷장으로 먼저 둘러봐요.<div class="row" style="justify-content:center;margin-top:12px"><button class="btn" id="sampleBtn2">예시 옷장으로 보기</button></div></div>`
      : S.filter==='all' && !q && S.sort==='new' ? D.CATS.filter(c => counts[c.k]).map(c => `<div class="catgroup"><h3>${c.name} <span class="tag">${counts[c.k]}</span></h3><div class="rail"></div><div class="items">${list.filter(i => catOf(i)===c.k).map(card).join('')}</div></div>`).join('')
      : list.length ? `<div class="rail"></div><div class="items">${list.map(card).join('')}</div>` : '<div class="empty">맞는 옷이 없어요.</div>'}`}
    ${S.items.some(i => i.sample) ? `<div class="row" style="margin-top:14px"><span class="small muted">예시 옷이 들어 있어요.</span><button class="btn sm ghost" id="clearSample">예시 옷 지우기</button></div>` : ''}
  </div>`;
  $('#upBtn',v).onclick = () => $('#fileIn').click();
  $('#camBtn',v).onclick = () => $('#camIn').click();
  $('#addBtn',v).onclick = () => openItem(null);
  $('#buyBtn',v).onclick = () => openImport('receipt');
  $('#sndBtn',v).onclick = () => { settings.sound = settings.sound===false; saveSettings(); renderCloset(); if(settings.sound) slideSound(6); };
  $$('#viewSeg button',v).forEach(b => b.onclick = () => { LS.set('closetView', b.dataset.v); renderCloset(); });
  if(view==='store'){ $('#sampleBtn2',v) && ($('#sampleBtn2',v).onclick = addSamples); $('#clearSample',v) && ($('#clearSample',v).onclick = clearSamples); mountStore(v, all); renderDrafts(); return; }
  $$('#catSeg button',v).forEach(b => b.onclick = () => { S.filter=b.dataset.c; renderCloset(); });
  $('#qIn',v).oninput = e => { S.q=e.target.value; clearTimeout(S.qT); S.qT=setTimeout(() => { renderCloset(); const el=$('#qIn'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); }, 250); };
  $('#sortSel',v).onchange = e => { S.sort=e.target.value; renderCloset(); };
  $('#sampleBtn2',v) && ($('#sampleBtn2',v).onclick = addSamples);
  $('#clearSample',v) && ($('#clearSample',v).onclick = clearSamples);
  renderDrafts();
  bindPieces(v);
  if(S.closetIntro){ S.closetIntro=false; playWardrobe(v); }
}
/* ---------- 내 옷장: 미니어처 매장 3D 보기 ---------- */
let ST = null;
const matchItem = (i, q) => { const t = [itemName(i), subOf(i).name, CAT[catOf(i)].name, (COL[i.color]||{}).name||'', i.brand||'', i.store||''].join(' '); return q.split(/\s+/).filter(Boolean).every(w => t.includes(w)); };
async function mountStore(v, all){
  if(ST){ ST.dispose(); ST = null; }
  const cv = $('#stCv', v), load = $('#stLoad', v);
  const sel = id => {
    const it = id && S.items.find(i => i.id===id); const card = $('#stCard', v);
    if(ST) ST.focus(it ? it.id : null);
    if(!it){ card.hidden = true; return; }
    const c = COL[it.color] || COL.grey;
    card.innerHTML = `<button class="icon-btn sm st-close" aria-label="닫기">${ico('plus','style="transform:rotate(45deg)"')}</button>
      <div class="st-ph"><img data-ph="${it.id}" alt=""></div>
      <div class="st-meta">${it.price ? `<small>${won(it.price)}${it.store ? ' · '+esc(it.store) : ''}</small>` : it.store ? `<small>${esc(it.store)}</small>` : ''}<b>${esc(itemName(it))}</b><span class="dots"><i class="sw" style="background:${c.hex}"></i>${esc(c.name)} · ${esc(subOf(it).name)} · ${it.wears||0}번 입음</span></div>
      <div class="st-act"><button class="btn sm" data-open>자세히</button>${['top','bottom','dress','outer','shoes'].includes(catOf(it)) ? `<button class="btn sm primary" data-try>${ico('fit')}입혀 보기</button>` : ''}</div>`;
    card.hidden = false; card.classList.remove('in'); void card.offsetWidth; card.classList.add('in');
    fillPhotos(card);
    $('.st-close', card).onclick = () => sel(null);
    $('[data-open]', card).onclick = () => openItem(it);
    const tr = $('[data-try]', card);
    if(tr) tr.onclick = () => { S.fit = Object.assign({}, S.fit||{}, {[catOf(it)]: it.id}); if(catOf(it)==='dress'){ S.fit.top=null; S.fit.bottom=null; } else if(['top','bottom'].includes(catOf(it))) S.fit.dress=null; go('fit'); };
  };
  // 찾기: 추천 목록에 사진과 이름
  const q = $('#stQ', v), sug = $('#stSug', v), clr = $('#stX', v);
  const showSug = () => { const t = q.value.trim(); clr.hidden = !t; if(!t){ sug.hidden = true; return; }
    const hits = all.filter(i => matchItem(i, t)).slice(0, 6);
    sug.innerHTML = `<small class="muted">${hits.length ? '찾은 옷' : '맞는 옷이 없어요'}</small>` + hits.map(i => `<button data-s="${i.id}"><img class="ph" data-ph="${i.id}" alt=""><span>${esc(itemName(i))}</span><i class="sw" style="background:${(COL[i.color]||COL.grey).hex}"></i></button>`).join('');
    sug.hidden = false; fillPhotos(sug);
    $$('[data-s]', sug).forEach(b => b.onclick = () => { sug.hidden = true; q.blur(); sel(b.dataset.s); }); };
  q.oninput = showSug; q.onfocus = showSug;
  q.onkeydown = e => { if(e.key==='Enter'){ const f = $('[data-s]', sug); if(f) f.click(); } if(e.key==='Escape'){ q.value=''; showSug(); } };
  clr.onclick = () => { q.value=''; showSug(); sel(null); };
  $$('#stColor button', v).forEach(b => b.onclick = () => { const r = b.dataset.c==='1'; LS.set('closetReal', r); $$('#stColor button', v).forEach(y => y.classList.toggle('on', y===b)); if(ST) ST.setReal(r); });
  $('#stHome', v).onclick = () => sel(null);
  try{
    const mod = await import('./store/store.js');
    if(!cv.isConnected) return;
    const look = () => { if(!S.items.length) return null; const r = lastRec || recommend(today(), S.occ||'daily', null, 0); return r.looks.slice(0, 2).map(L => { const top = L.parts.find(p => !p.gap && ['top','dress'].includes(catOf(p))), bot = L.parts.find(p => !p.gap && ['bottom','dress'].includes(catOf(p))); return {top:(COL[(top||{}).color]||{}).hex || '#f4f4f6', bottom:(COL[(bot||{}).color]||{}).hex || '#dedee2'}; }); };
    ST = mod.createStore(cv, {items:all, catOf, colorOf:i => (COL[i.color]||COL.grey).hex, onPick:sel, look, calm:calm(), real:LS.get('closetReal', false)});
    load.hidden = true;
  }catch(e){ console.error(e); load.innerHTML = '3D 화면을 열지 못했어요. [목록]으로 볼 수 있어요.'; }
}
// 옷장 열기: 유리 문이 양쪽으로 열리고, 옷걸이가 레일을 따라 드르륵 미끄러져 나온다
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function playWardrobe(v){
  const card=$('.wardrobe', v); if(!card || calm() || !active().length) return;
  const doors=document.createElement('div'); doors.className='doors'; doors.innerHTML='<i class="door l"><b></b></i><i class="door r"><b></b></i>';
  card.appendChild(doors);
  let k=0; const rows=$$('.items', card);
  rows.forEach((row, r) => $$('.item', row).forEach((it, j) => { it.style.setProperty('--d', (380 + r*110 + j*55)+'ms'); if(r<3) k++; }));
  $$('.rail', card).forEach((rl, r) => rl.style.setProperty('--d', (300 + r*110)+'ms'));
  card.classList.add('opening');
  requestAnimationFrame(() => requestAnimationFrame(() => doors.classList.add('open')));
  if(settings.sound!==false) setTimeout(() => slideSound(Math.min(k, 14)), 300);
  setTimeout(() => { card.classList.remove('opening'); doors.remove(); }, 2600);
}
// 소리: 문 열리는 낮은 울림 + 옷걸이 고리가 레일에 부딪히는 짧은 금속음이 점점 느려지게
let actx=null;
function slideSound(n){
  try { actx = actx || new (window.AudioContext||window.webkitAudioContext)(); if(actx.state==='suspended') actx.resume(); } catch(e){ return; }
  const c=actx, t0=c.currentTime+.02, out=c.createGain(); out.gain.value=.5; out.connect(c.destination);
  const noise=(dur)=>{ const b=c.createBuffer(1, Math.ceil(c.sampleRate*dur), c.sampleRate), d=b.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; const s=c.createBufferSource(); s.buffer=b; return s; };
  // 레일 위를 구르는 소리
  const roll=noise(1.1), bp=c.createBiquadFilter(), g=c.createGain(); bp.type='bandpass'; bp.frequency.setValueAtTime(900, t0); bp.frequency.exponentialRampToValueAtTime(380, t0+1); bp.Q.value=1.2;
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.16, t0+.08); g.gain.exponentialRampToValueAtTime(.001, t0+1.05);
  roll.connect(bp).connect(g).connect(out); roll.start(t0); roll.stop(t0+1.1);
  // 고리 딸깍 소리
  let t=t0+.05;
  for(let i=0;i<Math.max(4,n);i++){ const o=c.createOscillator(), f=c.createBiquadFilter(), e=c.createGain();
    o.type='triangle'; o.frequency.value=2400+Math.random()*900; f.type='highpass'; f.frequency.value=1500;
    e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(.09*(1-i/(n+6)), t+.004); e.gain.exponentialRampToValueAtTime(.0001, t+.06);
    o.connect(f).connect(e).connect(out); o.start(t); o.stop(t+.07);
    t += .045 + i*.012 + Math.random()*.02; }
}
const subOptions = sel => D.CATS.map(c => `<optgroup label="${c.name}">${D.SUBS.filter(s => s.cat===c.k).map(s => `<option value="${s.k}" ${s.k===sel?'selected':''}>${s.name}</option>`).join('')}</optgroup>`).join('');
const colorChips = (sel, name='color') => `<div class="chips" data-colors="${name}">${D.COLORS.map(c => `<button type="button" class="chip ${c.k===sel?'on':''}" data-col="${c.k}"><i class="sw" style="background:${c.hex}"></i>${c.name}</button>`).join('')}</div>`;
function bindColorChips(root, onPick){ $$('[data-col]', root).forEach(b => b.onclick = () => { $$('[data-col]', b.parentElement).forEach(x => x.classList.toggle('on', x===b)); onPick(b.dataset.col); }); }

// 사진 여러 장 → 확인 대기 목록(종류·색 자동 채움) → 확인하고 저장
async function onPhotos(files){
  files = [...files].filter(f => /^image\//.test(f.type)); if(!files.length) return;
  go('closet'); toast(`사진 ${files.length}장을 정리하고 있어요`);
  for(const f of files){
    try { const {blob, color} = await shrink(f); S.drafts.push({id:uid(), blob, url:URL.createObjectURL(blob), color, sub:'', guess:null}); }
    catch(e){ toast('읽을 수 없는 사진이 있어요'); }
  }
  renderDrafts();
  if(settings.ai) classifyDrafts();
}
$('#fileIn').onchange = e => { onPhotos(e.target.files); e.target.value=''; };
$('#camIn').onchange = e => { onPhotos(e.target.files); e.target.value=''; };
function renderDrafts(){
  const box=$('#draftBox'); if(!box) return;
  if(!S.drafts.length){ box.innerHTML=''; return; }
  box.innerHTML = `<div class="card" style="background:var(--accent-soft);box-shadow:none"><div class="spread"><h2>정리할 사진 ${S.drafts.length}장</h2><div class="row"><button class="btn sm" id="dropAll">모두 버리기</button><button class="btn primary sm" id="saveAll">종류 고른 것 모두 저장</button></div></div>
    <p class="sub">색은 사진에서 찾아 두었어요. 종류를 고르고 저장해 주세요.</p>
    <div id="aiProg"></div>
    <div class="drafts">${S.drafts.map(d => `<div class="draft" data-d="${d.id}"><img src="${d.url}" alt="">
      <div style="display:flex;flex-direction:column;gap:8px;min-width:0">
        <div class="row"><select data-dsub style="flex:1;min-width:140px"><option value="">종류 고르기</option>${subOptions(d.sub)}</select>${d.guess?`<span class="tag acc" data-tip="AI 확신 정도 ${Math.round(d.guess.p*100)}%">AI 추천</span>`:''}</div>
        ${d.name||d.price ? `<div class="row small"><input type="text" data-dname value="${esc(d.name)}" placeholder="이름" style="flex:2;min-width:120px"><input type="number" data-dprice value="${d.price||''}" placeholder="가격" style="flex:1;min-width:90px"><span class="muted">${esc([d.store, d.bought].filter(Boolean).join(' · '))}</span></div>` : ''}
        ${colorChips(d.color)}
        <div class="row"><button class="btn primary sm" data-dsave>저장</button><button class="btn sm ghost" data-ddrop>버리기</button></div>
      </div></div>`).join('')}</div></div>`;
  $$('.draft', box).forEach(el => { const d=S.drafts.find(x => x.id===el.dataset.d);
    $('[data-dsub]', el).onchange = e => { d.sub=e.target.value; if(!d.blob && !d.remote){ d.url=silhouette(d.sub, d.color); $('img', el).src=d.url; } };
    $('[data-dname]', el) && ($('[data-dname]', el).oninput = e => d.name=e.target.value);
    $('[data-dprice]', el) && ($('[data-dprice]', el).oninput = e => d.price=+e.target.value||0);
    bindColorChips(el, c => d.color=c);
    $('[data-dsave]', el).onclick = () => saveDraft(d);
    $('[data-ddrop]', el).onclick = () => dropDraft(d); });
  $('#saveAll').onclick = async () => { const ready=S.drafts.filter(d => d.sub); if(!ready.length) return toast('먼저 종류를 골라 주세요'); for(const d of ready) await saveDraft(d, true); toast(`${ready.length}벌을 옷장에 넣었어요`); renderCloset(); };
  $('#dropAll').onclick = () => { S.drafts.forEach(d => URL.revokeObjectURL(d.url)); S.drafts=[]; renderDrafts(); };
}
function dropDraft(d){ if(d.blob) URL.revokeObjectURL(d.url); S.drafts=S.drafts.filter(x => x!==d); renderDrafts(); }
async function saveDraft(d, quiet){
  if(!d.sub) return toast('종류를 골라 주세요');
  let pid=null; if(d.blob){ pid=uid(); await DB.put('photos', d.blob, pid); urlCache.set(pid, d.url); }
  const it = {id:uid(), sub:d.sub, color:d.color, photo:pid, added:new Date().toISOString(), wears:0, sinceWash:0};
  if(d.remote) it.photoUrl=d.remote; if(d.name) it.name=d.name; if(d.price) it.price=d.price; if(d.store) it.store=d.store; if(d.bought) it.bought=d.bought; if(d.mat) it.mat=d.mat; if(d.link) it.link=d.link;
  S.items.push(it); await DB.put('items', it); S.drafts=S.drafts.filter(x => x!==d);
  if(!quiet){ toast(`${itemName(it)}을(를) 넣었어요`); renderCloset(); }
}
// 기기 안 AI(CLIP)로 종류 맞히기: 사용자가 켰을 때만, 처음 한 번 모델을 받아 브라우저에 보관
let clipP = null;
async function classifyDrafts(){
  const prog = () => $('#aiProg');
  try {
    if(!clipP){ clipP = (async () => {
      const T = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');
      return T.pipeline('zero-shot-image-classification', 'Xenova/clip-vit-base-patch32', {dtype:'q8', progress_callback: p => { const el=prog(); if(el && p.status==='progress' && p.total>1e6) el.innerHTML=`<div class="small muted">AI 준비 중 ${Math.round(p.progress||0)}% (처음 한 번만)</div><div class="progress"><i style="width:${p.progress||0}%"></i></div>`; }});
    })(); }
    const clf = await clipP; const el=prog(); el && (el.innerHTML='');
    const labels = D.SUBS.map(s => 'a photo of '+s.en);
    for(const d of S.drafts.filter(x => !x.sub && !x.guess)){
      const out = await clf(d.url, labels); const top = out[0]; const s = D.SUBS[labels.indexOf(top.label)];
      if(s){ d.guess={k:s.k, p:top.score}; d.sub=s.k; }
    }
    renderDrafts();
  } catch(e){ clipP=null; const el=prog(); el && (el.innerHTML=`<div class="small muted">AI를 불러오지 못했어요. 종류를 직접 골라 주세요.</div>`); }
}

function openItem(it){
  const isNew=!it; it = it ? {...it} : {sub:'tee', color:'white', st:null, added:new Date().toISOString(), wears:0, sinceWash:0};
  const m = MAT[matOf(it)];
  openSheet(`<h2>${isNew?'옷 추가':esc(itemName(it))}</h2>
    <img class="photo-big" id="ip" alt="">
    <div class="row" style="margin-bottom:12px"><button class="btn sm" id="iPhoto">${ico('image')}${it.photo?'사진 바꾸기':'사진 넣기'}</button>${!isNew?`<span class="small muted">${it.wears||0}번 입음${it.lastWorn?` · 마지막 ${fmtDay(it.lastWorn)}`:''}</span>`:''}</div>
    <div class="fgrid">
      <label class="f">종류<select id="iSub">${subOptions(it.sub)}</select></label>
      <label class="f">이름(선택)<input type="text" id="iName" maxlength="40" value="${esc(it.name||'')}" placeholder="${esc(itemName({...it, name:''}))}"></label>
      <div class="full"><label class="f">색</label>${colorChips(it.color)}</div>
      <label class="f"><span class="lt">소재 ${tip('소재에 맞는 세탁·보관법을 [관리] 탭에서 알려 드려요.')}</span><select id="iMat">${D.MATS.map(x => `<option value="${x.k}" ${x.k===matOf(it)?'selected':''}>${x.name}</option>`).join('')}</select></label>
      <label class="f">두께<select id="iThick">${[[-1,'얇아요'],[0,'보통'],[1,'두꺼워요']].map(([k,n]) => `<option value="${k}" ${(it.thick||0)==k?'selected':''}>${n}</option>`).join('')}</select></label>
      <div class="full"><label class="f"><span class="lt">어울리는 자리 ${tip('비워 두면 종류에 맞게 자동으로 정해요.')}</span></label><div class="chips" id="iSt">${Object.entries(ST_NAME).map(([k,n]) => `<button type="button" class="chip ${styleOf(it).includes(k)?'on':''}" data-st="${k}">${n}</button>`).join('')}</div></div>
      <label class="f">브랜드<input type="text" id="iBrand" maxlength="40" value="${esc(it.brand||'')}"></label>
      <label class="f">산 곳<input type="text" id="iStore" maxlength="40" value="${esc(it.store||'')}" placeholder="예: 무신사, 백화점"></label>
      <label class="f">산 날<input type="date" id="iDate" value="${esc(it.bought||'')}"></label>
      <label class="f">가격(원)<input type="number" id="iPrice" min="0" step="1000" value="${it.price||''}"></label>
      <label class="f full">메모<input type="text" id="iNote" maxlength="120" value="${esc(it.note||'')}" placeholder="사이즈, 수선, 어울리는 옷 등"></label>
      <label class="row small full"><input type="checkbox" id="iFav" ${it.fav?'checked':''}> 아끼는 옷(추천에 조금 더 자주)</label>
    </div>
    <div class="foot">${!isNew?`<button class="btn danger" id="iDel">${ico('trash')}삭제</button>`:''}<button class="btn ghost" id="iX">닫기</button><button class="btn primary" id="iSave">저장</button></div>`, async s => {
    let newBlob=null, color=it.color, st=it.st ? [...it.st] : null;
    const show = async () => { $('#ip',s).src = newBlob ? URL.createObjectURL(newBlob) : await photoUrl({...it, color, sub:$('#iSub',s).value}); };
    show();
    bindColorChips(s, c => { color=c; if(!it.photo && !newBlob) show(); });
    $('#iSub',s).onchange = () => { if(!st) $$('[data-st]',s).forEach(b => b.classList.toggle('on', SUB[$('#iSub',s).value].st.includes(b.dataset.st))); const k=$('#iSub',s).value; $('#iMat',s).value = D.SUB_MAT[k] || D.DEFAULT_MAT[SUB[k].cat]; if(!it.photo && !newBlob) show(); };
    $$('[data-st]',s).forEach(b => b.onclick = () => { b.classList.toggle('on'); st = $$('[data-st].on',s).map(x => x.dataset.st); });
    $('#iPhoto',s).onclick = () => { const f=document.createElement('input'); f.type='file'; f.accept='image/*'; f.onchange = async () => { if(!f.files[0]) return; const r=await shrink(f.files[0]); newBlob=r.blob; color=r.color; $$('[data-col]',s).forEach(x => x.classList.toggle('on', x.dataset.col===color)); show(); }; f.click(); };
    $('#iX',s).onclick = closeSheet;
    $('#iDel',s) && ($('#iDel',s).onclick = async () => { if(!confirmInline($('#iDel',s), '정말 삭제할까요?')) return; await DB.del('items', it.id); if(it.photo) await DB.del('photos', it.photo); S.items=S.items.filter(x => x.id!==it.id); closeSheet(); toast('삭제했어요'); render(); });
    $('#iSave',s).onclick = async () => {
      const o = isNew ? {id:uid(), ...it} : S.items.find(x => x.id===it.id);
      Object.assign(o, {sub:$('#iSub',s).value, color, mat:$('#iMat',s).value, thick:+$('#iThick',s).value, st: st && st.length ? st : null, name:$('#iName',s).value.trim(), brand:$('#iBrand',s).value.trim(), store:$('#iStore',s).value.trim(), bought:$('#iDate',s).value, price:+$('#iPrice',s).value||0, note:$('#iNote',s).value.trim(), fav:$('#iFav',s).checked});
      if(o.sample) delete o.sample;
      if(newBlob){ const pid=uid(); await DB.put('photos', newBlob, pid); if(o.photo) await DB.del('photos', o.photo); o.photo=pid; }
      if(isNew) S.items.push(o); await DB.put('items', o); closeSheet(); toast('저장했어요'); render();
    };
  });
}
// 확인 창 대신: 한 번 더 누르면 실행
function confirmInline(btn, msg){ if(btn.dataset.armed) return true; btn.dataset.armed='1'; const t=btn.innerHTML; btn.textContent=msg; setTimeout(() => { delete btn.dataset.armed; btn.innerHTML=t; }, 3000); return false; }


/* ---------- 산 옷 넣기: 영수증 사진 · 상품 주소 · 쇼핑앱에서 공유 ---------- */
const findIn = (t, L) => { for(const [re, k] of L) if(re.test(t)) return k; return ''; };
function draftFrom(o){ // 확인 대기 목록에 넣는다(사진 없으면 실루엣)
  const sub=o.sub||findIn(o.name||'', D.SUB_WORDS), color=o.color||findIn(o.name||'', D.COLOR_WORDS)||'grey';
  const d={id:uid(), blob:o.blob||null, url:o.url || (sub ? silhouette(sub, color) : silhouette('tee', color)), remote:o.remote||null, color, sub, name:(o.name||'').slice(0,40), price:o.price||0, store:o.store||'', bought:o.bought||'', mat:o.mat||findIn(o.name||'', D.MAT_WORDS)||'', link:o.link||''};
  S.drafts.push(d); return d;
}
// 영수증 글자 → 상품 줄 찾기
const RX_SKIP = /합계|총액|총\s*금액|부가세|과세|면세|카드|결제|승인|받은|거스름|할인|포인트|적립|현금|잔액|합\s*계|소계|봉투|쇼핑백|배송비|사업자|대표|전화|tel|주소|영수증|매출|일시|금액|단가|수량|품명/i;
function parseReceipt(text){
  const lines = text.split(/\n/).map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const dm = text.match(/(20\d{2})\s*[.\-\/년]\s*(\d{1,2})\s*[.\-\/월]\s*(\d{1,2})/); const bought = dm ? `${dm[1]}-${pad(+dm[2])}-${pad(+dm[3])}` : today();
  const store = (lines.find(l => /점|매장|몰|스토어|아울렛|백화점|store|shop/i.test(l) && !RX_SKIP.test(l)) || lines[0] || '').replace(/[^\p{L}\p{N} ()&.-]/gu, '').slice(0, 30);
  const out=[];
  for(const l of lines){
    if(RX_SKIP.test(l)) continue;
    const toN = a => a.map(m => +m[0].replace(/[,.]/g, '')).filter(n => n>=1000 && n<=5000000);
    let nums = toN([...l.matchAll(/\d{1,3}(?:[,.]\d{3})+/g)]); if(!nums.length) nums = toN([...l.matchAll(/\d{4,7}/g)]);
    const name = l.replace(/[\d,.\s원₩x×*@#-]+$/,'').replace(/^\d+\s*/,'').trim();
    if(!nums.length || name.length<2 || !/[가-힣a-zA-Z]{2}/.test(name)) continue;
    out.push({name, price:nums[nums.length-1], store, bought, sub:findIn(name, D.SUB_WORDS)});
  }
  // 수량 숫자가 금액에 붙어 읽힌 경우(229,800 = 2 + 29,800): 합계와 맞춰 고친다
  const tl = lines.find(l => /합\s*계|총\s*액|결제\s*금액|total/i.test(l)), tm = tl && tl.match(/\d{1,3}(?:[,.]\d{3})+/g), total = tm ? +tm[tm.length-1].replace(/[,.]/g,'') : 0;
  if(total){ let sum = out.reduce((a,o) => a+o.price, 0);
    for(let k=0;k<out.length;k++){ let best=null;
      for(const o of out){ const str=String(o.price); if(str.length<6) continue; const alt=+str.slice(1), gain=Math.abs(sum-total)-Math.abs(sum-o.price+alt-total); if(alt>=1000 && gain>0 && (!best||gain>best.gain)) best={o, alt, gain}; }
      if(!best) break; sum = sum-best.o.price+best.alt; best.o.price=best.alt; } }
  // 옷 같은 줄이 있으면 그것만, 없으면 전부
  const clothes = out.filter(o => o.sub);
  return {items: clothes.length ? clothes : out, store, bought};
}
let ocrP=null;
async function ocr(file, prog){
  if(!ocrP) ocrP = (async () => { const T = await import('https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.esm.min.js'); const mod = T.default || T;
    return mod.createWorker(['kor','eng'], 1, {logger: m => m.status==='recognizing text' ? prog(`글자를 읽는 중 ${Math.round(m.progress*100)}%`) : prog('글자 인식 준비 중(처음 한 번 약 15MB)')}); })().catch(e => { ocrP=null; throw e; });
  const w = await ocrP; const {data} = await w.recognize(file); return data.text || '';
}
async function linkInfo(url){ // 상품 페이지의 제목·사진(공개 미리보기 정보)을 가져온다
  const r = await fetch('https://api.microlink.io/?url='+encodeURIComponent(url)); if(!r.ok) throw new Error(r.status); const j = await r.json(); if(j.status!=='success') throw new Error('fail');
  const d=j.data||{}; return {title:(d.title||'').replace(/\s*[|\-–:]\s*[^|\-–:]*$/,'').trim() || d.title || '', image:d.image&&d.image.url, site:d.publisher||new URL(url).hostname.replace(/^www\./,''), desc:d.description||''};
}
function openImport(tab='receipt', preset){
  const T = {receipt:'영수증 사진', link:'상품 주소', mail:'지메일 주문 메일'};
  openSheet(`<h2>산 옷 넣기</h2><p class="sub">영수증이나 상품 주소로 넣으면 이름, 가격, 산 곳, 산 날이 같이 기록돼요. 넣기 전에 한 번 확인해요.</p>
    <div class="seg" id="impSeg">${Object.entries(T).map(([k,n]) => `<button data-t="${k}" class="${k===tab?'on':''}">${n}</button>`).join('')}</div>
    <div id="impBody" style="margin-top:14px"></div><div class="foot"><button class="btn ghost" id="impX">닫기</button></div>`, s => {
    $('#impX',s).onclick = closeSheet;
    const show = t => { $$('#impSeg button',s).forEach(b => b.classList.toggle('on', b.dataset.t===t)); const B=$('#impBody',s);
      if(t==='receipt'){ B.innerHTML = `<p class="small">종이 영수증이나 쇼핑몰 주문 내역 화면을 찍거나 캡처해서 올려요. 글자는 이 기기 안에서 읽고 밖으로 보내지 않아요. ${tip('처음 한 번 한국어 글자 인식 자료(약 15MB)를 받아요. 밝은 곳에서 영수증을 평평하게 찍으면 더 잘 읽어요.')}</p>
          <div class="row"><button class="btn primary" id="rcPick">${ico('image')}영수증·주문 내역 고르기</button><button class="btn" id="rcCam">${ico('camera')}찍기</button></div><div id="rcMsg" class="small muted" style="margin-top:10px"></div>`;
        const run = async f => { if(!f) return; const msg=$('#rcMsg',s); msg.textContent='영수증을 읽는 중이에요';
          try { const text = await ocr(f, t => msg.textContent=t); const r = parseReceipt(text);
            if(!r.items.length){ msg.innerHTML = '상품 줄을 찾지 못했어요. 더 밝게 다시 찍거나, 옷 사진으로 넣어 주세요.'; return; }
            r.items.forEach(o => draftFrom(o)); closeSheet(); go('closet'); toast(`${r.items.length}개를 찾았어요. 종류와 색을 확인하고 저장해요`);
          } catch(e){ msg.textContent='글자 인식을 불러오지 못했어요. 인터넷 연결을 확인하거나 옷 사진으로 넣어 주세요.'; } };
        const pick = cap => { const f=document.createElement('input'); f.type='file'; f.accept='image/*'; if(cap) f.capture='environment'; f.onchange=() => run(f.files[0]); f.click(); };
        $('#rcPick',s).onclick = () => pick(false); $('#rcCam',s).onclick = () => pick(true); }
      else if(t==='link'){ B.innerHTML = `<p class="small">쇼핑몰 상품 페이지 주소를 붙여 넣어요. 상품명과 사진으로 종류와 색을 채워요. ${tip('폰에서는 쇼핑 앱의 [공유] 단추로 옷장을 고르면 바로 이 화면이 열려요(옷장을 홈 화면에 추가했을 때).')}</p>
          <form class="row" id="lkF"><input type="url" id="lkIn" placeholder="https://… 상품 주소" style="flex:1" value="${esc(preset||'')}"><button class="btn primary">가져오기</button></form>
          <div class="fgrid" style="margin-top:10px"><label class="f">가격(원, 선택)<input type="number" id="lkP" min="0" step="1000"></label><label class="f">산 날<input type="date" id="lkD" value="${today()}"></label></div>
          <div id="lkMsg" class="small muted" style="margin-top:10px"></div>`;
        const go2 = async () => { const url=$('#lkIn',s).value.trim(), msg=$('#lkMsg',s); if(!/^https?:\/\//.test(url)) return msg.textContent='https로 시작하는 주소를 넣어 주세요';
          msg.textContent='상품 정보를 가져오는 중이에요';
          let info=null; try { info = await linkInfo(url); } catch(e){}
          if(!info || !info.title){ msg.innerHTML = `이 쇼핑몰은 정보를 못 가져왔어요. 상품명을 적어 주세요.<div class="row" style="margin-top:8px"><input type="text" id="lkName" placeholder="예: 울 블렌드 코트 카멜" style="flex:1"><button class="btn sm" id="lkOk">넣기</button></div>`;
            $('#lkOk',s).onclick = () => { const n=$('#lkName',s).value.trim(); if(!n) return; draftFrom({name:n, price:+$('#lkP',s).value||0, bought:$('#lkD',s).value, store:new URL(url).hostname.replace(/^www\./,''), link:url}); closeSheet(); go('closet'); }; return; }
          let blob=null, color='', u=null;
          if(info.image){ try { const r=await fetch(info.image); if(r.ok){ const b=await r.blob(); const sh=await shrink(b); blob=sh.blob; color=sh.color; u=URL.createObjectURL(blob); } } catch(e){} }
          draftFrom({name:info.title, price:+$('#lkP',s).value||0, bought:$('#lkD',s).value, store:info.site, link:url, blob, url:u || info.image, remote: blob ? null : info.image, color: findIn(info.title, D.COLOR_WORDS) || color});
          closeSheet(); go('closet'); toast('상품을 가져왔어요. 확인하고 저장해요'); };
        $('#lkF',s).onsubmit = e => { e.preventDefault(); go2(); }; if(preset) go2(); }
      else { B.innerHTML = `<p class="small">지메일에서 쇼핑몰 주문·배송 메일을 찾아 옷만 골라 드려요. 메일은 이 브라우저 안에서만 읽고 어디에도 보내거나 저장하지 않아요. ${tip('구글 계정에 "메일 읽기" 권한을 한 번 물어봐요. 무신사, 29CM, 쿠팡, W컨셉, 지그재그, 에이블리, SSG, 유니클로 등 최근 1년 주문 메일을 찾아요. 권한은 구글 계정 설정에서 언제든 끊을 수 있어요.')}</p>
          <div class="row"><button class="btn primary" id="gmGo">${ico('upload')}지메일에서 찾기</button><select id="gmRange" style="width:auto">${[['3m','최근 3개월'],['1y','최근 1년'],['2y','최근 2년']].map(([k,n]) => `<option value="${k}" ${k==='1y'?'selected':''}>${n}</option>`).join('')}</select></div>
          <div id="gmMsg" class="small muted" style="margin-top:10px"></div>`;
        $('#gmGo',s).onclick = async () => { const msg=$('#gmMsg',s), btn=$('#gmGo',s); btn.disabled=true;
          try { const r = await gmailImport($('#gmRange',s).value, t => msg.textContent=t);
            if(!r.length){ msg.textContent='옷 주문을 찾지 못했어요. 기간을 늘려 보거나 영수증 사진으로 넣어 주세요.'; btn.disabled=false; return; }
            r.forEach(o => draftFrom(o)); closeSheet(); go('closet'); toast(`주문 메일에서 옷 ${r.length}개를 찾았어요. 확인하고 저장해요`);
          } catch(e){ msg.textContent = e.message || '지메일을 읽지 못했어요'; btn.disabled=false; } }; }
    };
    $$('#impSeg button',s).forEach(b => b.onclick = () => show(b.dataset.t)); show(tab);
  });
}


/* ---------- 지메일 주문 메일에서 옷 찾기 (브라우저 안에서만 처리) ---------- */
const GOOGLE_CLIENT_ID = CFG.googleClientId || '';
const SHOPS = ['musinsa','29cm','coupang','wconcept','zigzag','kakaostyle','a-bly','ably','ssg','lotteon','hmall','uniqlo','zara','hm.com','kream','cmall','gsshop','11st','gmarket','auction','spao','topten','8seconds','cos.com','arket','nike','adidas','무신사','쿠팡','지그재그','에이블리','더블유컨셉','유니클로'];
let gTok = null;
function gmailToken(){
  return new Promise((res, rej) => {
    if(gTok && gTok.exp > Date.now()+60e3) return res(gTok.t);
    if(!GOOGLE_CLIENT_ID) return rej(new Error('지메일 연결을 준비하고 있어요'));
    const go2 = () => { try { google.accounts.oauth2.initTokenClient({client_id:GOOGLE_CLIENT_ID, scope:'https://www.googleapis.com/auth/gmail.readonly', prompt:'',
        callback: r => { if(r.error || !r.access_token) return rej(new Error('지메일 권한을 받지 못했어요')); gTok={t:r.access_token, exp:Date.now()+(+r.expires_in||3600)*1000}; res(gTok.t); },
        error_callback: e => rej(new Error(e && e.type==='popup_closed' ? '구글 창이 닫혔어요. 다시 눌러 주세요' : '구글 창을 열지 못했어요. 팝업 차단을 꺼 주세요')) }).requestAccessToken(); } catch(e){ rej(new Error('구글 로그인을 불러오지 못했어요')); } };
    if(window.google && google.accounts && google.accounts.oauth2) return go2();
    const sc=document.createElement('script'); sc.src='https://accounts.google.com/gsi/client'; sc.onload=go2; sc.onerror=() => rej(new Error('구글 로그인을 불러오지 못했어요')); document.head.appendChild(sc);
  });
}
const b64 = d => { try { const bin=atob(d.replace(/-/g,'+').replace(/_/g,'/')); return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))); } catch(e){ return ''; } };
function mailBody(part){ let html='', text='';
  (function walk(p){ if(!p) return; if(p.mimeType==='text/html' && p.body && p.body.data) html += b64(p.body.data); else if(p.mimeType==='text/plain' && p.body && p.body.data) text += b64(p.body.data); (p.parts||[]).forEach(walk); })(part);
  return {html, text}; }
function htmlLines(html){
  const doc = new DOMParser().parseFromString(html, 'text/html'); doc.querySelectorAll('style,script,head').forEach(n => n.remove());
  const imgs = [...doc.querySelectorAll('img')].map(im => ({alt:(im.getAttribute('alt')||'').trim(), src:im.getAttribute('src')||'', w:+(im.getAttribute('width')||0)})).filter(i => /^https:/.test(i.src) && !/logo|icon|banner|sns|facebook|insta|kakao|youtube|spacer|pixel|track/i.test(i.src+i.alt) && (i.w===0 || i.w>=50));
  doc.querySelectorAll('br,p,div,tr,li,td,h1,h2,h3,h4,table').forEach(n => n.insertAdjacentText('afterend', '\n'));
  return {lines:(doc.body ? doc.body.textContent : '').split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean), imgs};
}
// 메일 한 통에서 옷 줄 찾기: 상품명(종류 단어) + 가까운 줄의 가격·색
function parseOrderMail(lines, imgs, meta){
  const out=[], seen=new Set(), skip=/배송비|쿠폰|적립|포인트|할인|합계|총|결제|주문번호|배송지|연락처|고객센터|추천|광고|이벤트|수신거부|약관|개인정보|무료배송|혜택/;
  for(let i=0;i<lines.length;i++){ const l=lines[i];
    if(l.length<4 || l.length>90 || skip.test(l)) continue;
    const sub=findIn(l, D.SUB_WORDS); if(!sub) continue;
    const name=l.replace(/^\[[^\]]*\]\s*/,'').replace(/\s*\d{1,3}(,\d{3})+\s*원.*$/,'').trim(); if(seen.has(name)) continue;
    let price=0, color='', opt='';
    for(let k=i;k<Math.min(lines.length,i+6);k++){ const t=lines[k];
      if(!price){ const m=t.match(/(\d{1,3}(?:,\d{3})+)\s*원/); if(m && !/배송|할인|적립|쿠폰/.test(t)) price=+m[1].replace(/,/g,''); }
      if(!color){ const c=findIn(k===i?name:t, D.COLOR_WORDS); if(c && (k===i || /옵션|색상|컬러|color|\//i.test(t))) { color=c; if(k!==i) opt=t; } } }
    const img = imgs.find(im => im.alt && (name.includes(im.alt) || im.alt.includes(name.slice(0,12))));
    seen.add(name); out.push({name:name.slice(0,40), sub, color:color||findIn(name, D.COLOR_WORDS), price, store:meta.store, bought:meta.date, mat:findIn(name+' '+opt, D.MAT_WORDS), url:img?img.src:null, remote:img?img.src:null});
  }
  return out;
}
async function gmailImport(range, prog){
  const tok = await gmailToken(); const api = p => fetch('https://gmail.googleapis.com/gmail/v1/users/me/'+p, {headers:{Authorization:'Bearer '+tok}}).then(r => { if(r.status===401){ gTok=null; throw new Error('권한이 끝났어요. 다시 눌러 주세요'); } if(r.status===403) throw new Error('지메일 읽기 권한이 없어요. 권한 창에서 체크해 주세요'); if(!r.ok) throw new Error('지메일 오류 '+r.status); return r.json(); });
  const q = `(${['주문','결제완료','배송','구매','order','shipped'].map(w => `subject:${w}`).join(' OR ')}) (${SHOPS.map(x => `from:${x}`).join(' OR ')}) newer_than:${range}`;
  prog('주문 메일을 찾는 중이에요');
  let ids=[], page=''; do { const r=await api(`messages?maxResults=100&q=${encodeURIComponent(q)}${page?'&pageToken='+page:''}`); ids=ids.concat((r.messages||[]).map(m => m.id)); page=r.nextPageToken; } while(page && ids.length<200);
  const all=[], have=new Set(S.items.map(i => (i.name||'')+'|'+(i.bought||'')));
  for(let n=0;n<ids.length;n++){ prog(`주문 메일 ${n+1}/${ids.length}통을 읽는 중이에요`);
    try { const m=await api(`messages/${ids[n]}?format=full`); const H=Object.fromEntries((m.payload.headers||[]).map(h => [h.name.toLowerCase(), h.value]));
      const from=(H.from||'').replace(/<.*>/,'').replace(/"/g,'').trim(), store = from || (H.from||'').split('@')[1] || '', date = ymd(new Date(+m.internalDate));
      const {html, text} = mailBody(m.payload); const {lines, imgs} = html ? htmlLines(html) : {lines:text.split('\n').map(l => l.trim()).filter(Boolean), imgs:[]};
      for(const o of parseOrderMail(lines, imgs, {store:store.slice(0,30), date})){ const k=o.name+'|'+o.bought; if(have.has(k) || all.some(x => x.name===o.name)) continue; all.push(o); }
    } catch(e){ if(/권한/.test(e.message)) throw e; }
  }
  return all.slice(0,60);
}

/* ---------- 일정 ---------- */
function guessOcc(title){ for(const [re,k] of D.OCC_WORDS) if(re.test(title)) return k; return 'daily'; }
function renderPlan(){
  const v=$('#v-plan'), from=today(), list=S.events.filter(e => e.date>=from).sort((a,b) => (a.date+(a.time||'')).localeCompare(b.date+(b.time||''))), past=S.events.filter(e => e.date<from).length;
  const groups = {}; list.forEach(e => (groups[e.date] = groups[e.date] || []).push(e));
  v.innerHTML = `<div class="hello"><h1>일정</h1><p>일정마다 그날 날씨에 맞춘 코디를 미리 골라 둬요.</p></div>
  <div class="grid2"><div><div class="card">
    <div class="spread"><h2>다가오는 일정</h2><div class="row"><button class="btn sm" id="icsBtn" data-tip="구글 캘린더·아이폰 캘린더에서 내보낸 .ics 파일을 넣으면 일정을 한 번에 가져와요. 이 기기에만 저장돼요.">${ico('upload')}캘린더 파일 가져오기</button><button class="btn primary sm" id="addEv2">${ico('plus')}일정 추가</button></div></div>
    ${list.length ? Object.entries(groups).map(([d, es]) => `<h3>${d===from?'오늘 · ':''}${fmtDay(d)} ${S.wx && S.wx.days[d] ? `<span class="tag">${Math.round(S.wx.days[d].tmax)}° / ${Math.round(S.wx.days[d].tmin)}°</span>` : ''}</h3>
      <div class="list">${es.map(e => `<div class="li"><div class="when"><b>${e.time||'종일'}</b></div><div class="grow"><b>${esc(e.title)}</b><small>${OCC[e.occ].name}${e.look&&e.look.length?' · 코디 저장됨':''}</small></div><button class="btn sm" data-see="${e.id}">코디 보기</button><button class="btn sm ghost" data-ev="${e.id}">수정</button></div>`).join('')}</div>`).join('')
      : '<div class="empty"><b>다가오는 일정이 없어요</b>일정을 넣으면 그날 날씨와 자리에 맞춰 코디를 골라 드려요.</div>'}
    ${past ? `<p class="small muted" style="margin-top:12px">지난 일정 ${past}개는 숨겨 두었어요. <button class="btn sm ghost" id="clearPast">지난 일정 지우기</button></p>` : ''}
  </div></div><div>
    <div class="card"><h2>입은 기록</h2><p class="sub">[오늘 이걸로 입기]를 누른 날이 쌓여요. 같은 옷을 연달아 추천하지 않는 데 써요.</p>
      ${S.wears.length ? `<div class="list">${[...S.wears].sort((a,b) => b.date.localeCompare(a.date)).slice(0,10).map(w => { const its=w.items.map(id => S.items.find(i => i.id===id)).filter(Boolean); return `<div class="li"><div class="when"><b>${parseYmd(w.date).getDate()}</b><small>${parseYmd(w.date).getMonth()+1}월</small></div><div class="grow"><b>${esc(its.slice(0,3).map(itemName).join(' · ')||'지운 옷')}</b><small>${w.occ?OCC[w.occ].name:''}${w.t!=null?` · 체감 ${w.t}°`:''}</small></div></div>`; }).join('')}</div>` : '<p class="sub">아직 기록이 없어요.</p>'}
    </div>
  </div></div>`;
  $('#addEv2',v).onclick = () => openEvent({date:today()});
  $('#icsBtn',v).onclick = () => $('#icsIn').click();
  $$('[data-ev]',v).forEach(b => b.onclick = () => openEvent(S.events.find(e => e.id===b.dataset.ev)));
  $$('[data-see]',v).forEach(b => b.onclick = () => { const e=S.events.find(x => x.id===b.dataset.see); S.day = S.wx && S.wx.days[e.date] ? e.date : S.day; if(S.wx && S.wx.days[e.date]){ S.occ=e.occ; S.occDay=e.date; S.evSig=S.events.length; S.seed=0; go('today'); } else seeFar(e); });
  $('#clearPast',v) && ($('#clearPast',v).onclick = async () => { for(const e of S.events.filter(e => e.date<today())) await DB.del('events', e.id); S.events=S.events.filter(e => e.date>=today()); renderPlan(); });
}
function seeFar(e){ // 7일 넘게 남은 일정: 예보가 없어서 지금 기온 기준으로 미리 보기
  const hour = e.time ? +e.time.slice(0,2) : null, rec = recommend(e.date, e.occ, hour, 0);
  openSheet(`<h2>${esc(e.title)} · ${fmtDay(e.date)}</h2><p class="sub">아직 예보가 나오기 전이라 체감 ${rec.t}도 기준으로 골랐어요. 일주일 전부터는 실제 예보로 바뀌어요.</p><div class="looks">${rec.looks.slice(0,1).map((L,i) => lookHtml(L, i, {title:'미리 보는 코디'})).join('')}</div><div class="foot"><button class="btn" id="fx">닫기</button></div>`, s => {
    $('#fx',s).onclick = closeSheet; const L=rec.looks[0]; const p=$('[data-plan]',s); p && (p.onclick = async () => { const its=lookItems(L); e.look=its.map(i => i.id); await DB.put('events', e); closeSheet(); toast('코디를 저장했어요'); renderPlan(); });
    const sh=$('[data-share]',s); sh && (sh.onclick = () => openShare(L, rec)); bindPieces(s); });
}
function openEvent(e){
  const isNew = !e || !e.id; e = {date:today(), time:'', title:'', occ:'daily', ...(e||{})};
  openSheet(`<h2>${isNew?'일정 추가':'일정 수정'}</h2>
    <div class="fgrid"><label class="f full">무엇을 하나요<input type="text" id="eT" maxlength="60" value="${esc(e.title)}" placeholder="예: 팀 회의, 친구 결혼식, 레슨"></label>
    <label class="f">날짜<input type="date" id="eD" value="${e.date}"></label><label class="f">시간(선택)<input type="time" id="eH" value="${e.time||''}"></label>
    <div class="full"><label class="f"><span class="lt">어떤 자리 ${tip('제목을 쓰면 자동으로 골라 둬요. 자리에 따라 옷의 격식과 액세서리가 달라져요.')}</span></label><div class="chips" id="eO">${D.OCC.map(o => `<button type="button" class="chip ${o.k===e.occ?'on':''}" data-o="${o.k}">${o.name}</button>`).join('')}</div></div></div>
    <div class="foot">${!isNew?`<button class="btn danger" id="eDel">${ico('trash')}삭제</button>`:''}<button class="btn ghost" id="eX">닫기</button><button class="btn primary" id="eS">저장</button></div>`, s => {
    let occ=e.occ, touched=!isNew;
    const pick = k => { occ=k; $$('[data-o]',s).forEach(b => b.classList.toggle('on', b.dataset.o===k)); };
    $$('[data-o]',s).forEach(b => b.onclick = () => { touched=true; pick(b.dataset.o); });
    $('#eT',s).oninput = ev => { if(!touched) pick(guessOcc(ev.target.value)); };
    $('#eX',s).onclick = closeSheet;
    $('#eDel',s) && ($('#eDel',s).onclick = async () => { await DB.del('events', e.id); S.events=S.events.filter(x => x.id!==e.id); closeSheet(); render(); });
    $('#eS',s).onclick = async () => { const t=$('#eT',s).value.trim(); if(!t) return toast('무엇을 하는지 적어 주세요'); const d=$('#eD',s).value||today();
      const o = isNew ? {id:uid()} : S.events.find(x => x.id===e.id); Object.assign(o, {title:t, date:d, time:$('#eH',s).value, occ});
      if(isNew) S.events.push(o); await DB.put('events', o); closeSheet(); toast('일정을 저장했어요'); render(); };
  });
}
// .ics 가져오기: 오늘부터 60일 안의 일정만
$('#icsIn').onchange = async ev => { const f=ev.target.files[0]; ev.target.value=''; if(!f) return;
  const txt=(await f.text()).replace(/\r?\n[ \t]/g, ''); const blocks=txt.split('BEGIN:VEVENT').slice(1); let n=0; const lim=addDays(today(), 60);
  for(const b of blocks){ const get=k => { const m=b.match(new RegExp('^'+k+'[^:\\n]*:(.*)$', 'm')); return m ? m[1].trim() : ''; };
    const ds=get('DTSTART'), title=get('SUMMARY').replace(/\\,/g, ',').replace(/\\n/g, ' ').replace(/\\;/g, ';'); if(!ds||!title) continue;
    let dt; if(/Z$/.test(ds)){ const m=ds.match(/(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})/); dt=new Date(Date.UTC(+m[1], m[2]-1, +m[3], +m[4], +m[5])); } else { const m=ds.match(/(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/); if(!m) continue; dt=new Date(+m[1], m[2]-1, +m[3], +(m[4]||0), +(m[5]||0)); }
    const date=ymd(dt), allDay=!/T\d/.test(ds); if(date<today() || date>lim) continue;
    if(S.events.some(e => e.date===date && e.title===title)) continue;
    const e={id:uid(), date, time: allDay ? '' : `${pad(dt.getHours())}:${pad(dt.getMinutes())}`, title:title.slice(0,60), occ:guessOcc(title)}; S.events.push(e); await DB.put('events', e); n++; }
  toast(n ? `일정 ${n}개를 가져왔어요` : '가져올 새 일정이 없어요(오늘부터 60일 안)'); render(); };

/* ---------- 구매 기록 · 활용 순위 ---------- */
function renderBuy(){
  const v=$('#v-buy'), all=active(), bought=all.filter(i => i.price || i.bought), total=bought.reduce((s,i) => s+(i.price||0), 0);
  const y=String(new Date().getFullYear()), yearSum=bought.filter(i => (i.bought||'').startsWith(y)).reduce((s,i) => s+(i.price||0), 0);
  const wearsSum = bought.reduce((s,i) => s+(i.wears||0), 0), cpw = wearsSum ? total/wearsSum : 0;
  const months=[]; for(let k=11;k>=0;k--){ const d=new Date(); d.setDate(1); d.setMonth(d.getMonth()-k); const key=`${d.getFullYear()}-${pad(d.getMonth()+1)}`; months.push({key, m:d.getMonth()+1, sum:bought.filter(i => (i.bought||'').startsWith(key)).reduce((s,i) => s+(i.price||0), 0)}); }
  const mx=Math.max(1, ...months.map(m => m.sum));
  const worn=[...all].filter(i => i.wears).sort((a,b) => b.wears-a.wears).slice(0,5);
  const sleep=all.filter(i => ['top','bottom','dress','outer','shoes'].includes(catOf(i)) && (!i.lastWorn || daysBetween(i.lastWorn, today())>90)).slice(0,6);
  const wish = buildWish();
  v.innerHTML = `<div class="hello"><h1>구매·활용</h1><p>산 옷을 기록하면 한 번 입을 때 드는 비용과 잘 입는 옷이 보여요.</p></div>
  <div class="stats"><div class="stat"><small>옷장 전체</small><b>${all.length}벌</b></div><div class="stat"><small>기록한 구매 금액</small><b>${won(total)}</b></div><div class="stat"><small>${y}년 구매</small><b>${won(yearSum)}</b></div><div class="stat" data-tip="가격을 넣은 옷의 총 금액을 입은 횟수로 나눈 값이에요. 자주 입을수록 내려가요."><small>한 번 입는 비용</small><b>${cpw?won(cpw):'-'}</b></div></div>
  <div class="grid2"><div>
    <div class="card"><h2>달마다 쓴 돈</h2><div class="bars">${months.map(m => `<div class="bar" data-tip="${m.key.replace('-','년 ')}월 ${won(m.sum)}"><i style="height:${m.sum/mx*100}%"></i><small>${m.m}</small></div>`).join('')}</div></div>
    <div class="card"><div class="spread"><h2>구매 기록</h2><button class="btn sm" id="impBtn2">${ico('plus')}산 옷 넣기</button></div>
      ${bought.length ? `<div class="list">${[...bought].sort((a,b) => (b.bought||'').localeCompare(a.bought||'')).map(i => `<div class="li" data-item="${i.id}" style="cursor:pointer"><img class="th" data-ph="${i.id}" alt=""><div class="grow"><b>${esc(itemName(i))}</b><small>${esc([i.bought, i.store, i.brand].filter(Boolean).join(' · '))}</small></div><div style="text-align:right"><b class="small">${i.price?won(i.price):''}</b><br><small class="muted">${i.price&&i.wears?'1회 '+won(i.price/i.wears):i.wears?i.wears+'번 입음':'아직 안 입음'}</small></div></div>`).join('')}</div>` : '<p class="sub">옷을 열어 산 날·가격·산 곳을 적으면 여기에 모여요.</p>'}
    </div>
  </div><div>
    <div class="card"><h2>내가 많이 입은 옷 ${tip('입은 기록으로 매긴 내 옷장 순위예요.')}</h2>
      ${worn.length ? `<div class="list">${worn.map((i,n) => `<div class="li" data-item="${i.id}" style="cursor:pointer"><span class="rankno ${n<3?'lead':''}">${n+1}</span><img class="th" data-ph="${i.id}" alt=""><div class="grow"><b>${esc(itemName(i))}</b><small>${i.wears}번 입음</small></div></div>`).join('')}</div>` : '<p class="sub">[오늘 이걸로 입기]를 누르면 순위가 생겨요.</p>'}</div>
    <div class="card"><h2>살 것 추천 ${tip('지금 계절과 일정에 필요한데 옷장에 없는 종류예요.')}</h2>
      ${wish.length ? `<div class="list">${wish.map(w => `<div class="li"><div class="grow"><b>${esc(w.name)}</b><small>${esc(w.why)}</small></div></div>`).join('')}</div>` : '<p class="sub">지금은 부족한 게 없어요.</p>'}</div>
    <div class="card"><h2>잠자는 옷</h2><p class="sub">석 달 넘게 안 입었어요. 추천에 더 넣어 드리고, 계속 안 입으면 나눔이나 중고 판매도 좋아요.</p>
      ${sleep.length ? `<div class="list">${sleep.map(i => `<div class="li" data-item="${i.id}" style="cursor:pointer"><img class="th" data-ph="${i.id}" alt=""><div class="grow"><b>${esc(itemName(i))}</b><small>${i.lastWorn?'마지막 '+fmtDay(i.lastWorn):'아직 안 입음'}</small></div></div>`).join('')}</div>` : '<p class="sub">없어요.</p>'}</div>
  </div></div>`;
  $('#impBtn2',v).onclick = () => openImport('receipt');
  bindPieces(v);
}
function buildWish(){
  const out=[], all=active(), has=(cat, f=() => true) => all.some(i => catOf(i)===cat && f(i));
  const w=dayWx(today()), band=D.BANDS.find(b => feels(w)>=b.min);
  if(band.outer && !has('outer', i => warmOf(i)>=band.outer[0]-.5)) out.push({name:gapFor('outer', band.outer, OCC.daily).label, why:`요즘 체감 ${feels(w)}도에 맞는 겉옷이 없어요.`});
  const occs=new Set(S.events.filter(e => e.date>=today()).map(e => e.occ));
  if([...occs].some(o => ['formal','interview','meeting','perform'].includes(o))){
    if(!has('shoes', i => styleOf(i).includes('f'))) out.push({name:'로퍼·구두', why:'격식 있는 일정이 있는데 단정한 신발이 없어요.'});
    if(!has('top', i => styleOf(i).includes('f')) && !has('dress', i => styleOf(i).includes('f'))) out.push({name:'셔츠나 블라우스', why:'격식 있는 자리에 입을 상의가 없어요.'});
  }
  if(occs.has('sport') && !has('top', i => styleOf(i).includes('a'))) out.push({name:'운동복 상의', why:'운동 일정이 있어요. 땀 잘 마르는 옷이 좋아요.'});
  if(!has('bottom', i => ['black','charcoal','navy','grey','beige','denim'].includes(i.color))) all.length && out.push({name:'무채색 바지', why:'어떤 상의와도 어울리는 기본 바지가 있으면 코디가 쉬워져요.'});
  return out.slice(0,5);
}

/* ---------- 코디 랭킹 (Supabase, 연습실과 같은 로그인) ---------- */
const SB = {url:(CFG.supabaseUrl||'').replace(/\/+$/, ''), key:CFG.supabaseKey||''};
const sbOn = () => !!(SB.url && SB.key);
const AUTH = { get s(){ try{ return JSON.parse(localStorage.getItem('vp.sbSession')); }catch(e){ return null; } }, set s(v){ try{ v ? localStorage.setItem('vp.sbSession', JSON.stringify(v)) : localStorage.removeItem('vp.sbSession'); }catch(e){} }, user:null };
(function takeAuthFromHash(){ if(!/access_token=/.test(location.hash)) return; const h=new URLSearchParams(location.hash.slice(1));
  AUTH.s={access_token:h.get('access_token'), refresh_token:h.get('refresh_token'), expires_at:Math.floor(Date.now()/1000)+(+h.get('expires_in')||3600)};
  history.replaceState(null, '', location.pathname+'#rank'); })();
function sbHeaders(extra={}, auth=true){ const h={apikey:SB.key, ...extra}, s=AUTH.s; if(auth && s && s.access_token) h.Authorization='Bearer '+s.access_token; else if(!SB.key.startsWith('sb_')) h.Authorization='Bearer '+SB.key; return h; }
async function sbFresh(){ const s=AUTH.s; if(!s) return null; if(s.expires_at-60 > Date.now()/1000) return s;
  try { const r=await fetch(`${SB.url}/auth/v1/token?grant_type=refresh_token`, {method:'POST', headers:sbHeaders({'Content-Type':'application/json'}, false), body:JSON.stringify({refresh_token:s.refresh_token})}); if(!r.ok) throw 0; const j=await r.json();
    AUTH.s={access_token:j.access_token, refresh_token:j.refresh_token, expires_at:Math.floor(Date.now()/1000)+(j.expires_in||3600)}; return AUTH.s; } catch(e){ AUTH.s=null; AUTH.user=null; return null; } }
async function sbUser(){ if(AUTH.user) return AUTH.user; if(!sbOn() || !(await sbFresh())) return null; try { const r=await fetch(`${SB.url}/auth/v1/user`, {headers:sbHeaders()}); if(!r.ok) throw 0; return AUTH.user=await r.json(); } catch(e){ return null; } }
const sbLogin = () => { (window.nookGo||(u=>location.href=u))(`${SB.url}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(location.origin+location.pathname)}`); };
function sbLogout(){ if(AUTH.s) fetch(`${SB.url}/auth/v1/logout`, {method:'POST', headers:sbHeaders()}).catch(() => {}); AUTH.s=null; AUTH.user=null; renderUser(); render(); }
async function sbReq(path, opt={}){ await sbFresh(); const r=await fetch(`${SB.url}${path}`, {...opt, headers:sbHeaders(opt.headers||{}, opt.auth!==false)}); if(!r.ok){ const t=await r.text(); const e=new Error(sbErr(t, r.status)); e.status=r.status; e.raw=t; throw e; } return r.status===204 ? null : r.json(); }
function sbErr(t, st){ if(/too many/.test(t)) return '잠시 뒤에 다시 올려 주세요(1시간에 5번까지)'; if(/duplicate key/.test(t)) return '이미 눌렀어요'; if(/JWT|row-level/.test(t) || st===401) return '로그인이 끝났어요. 다시 로그인해 주세요'; if(/closet_|42P01|PGRST20/.test(t) || st===404) return '랭킹을 준비하고 있어요'; return (t||String(st)).slice(0,140); }
const lookImg = p => `${SB.url}/storage/v1/object/public/looks/${p}`;
async function renderUser(){ const b=$('#userBtn'), u=await sbUser();
  const pic = u && u.user_metadata && (u.user_metadata.avatar_url || u.user_metadata.picture);
  b.innerHTML = pic ? `<img src="${esc(pic)}" alt="" referrerpolicy="no-referrer">` : ico('user');
  b.setAttribute('aria-label', u ? '내 계정' : '로그인'); b.dataset.tip = u ? '로그인했어요. 연습실과 같은 계정이에요.' : '구글로 로그인하면 코디 랭킹에 올리고 좋아요를 누를 수 있어요. 연습실과 같은 계정이에요.';
}
$('#userBtn').onclick = async () => { const u=await sbUser();
  openSheet(`<h2>${u?'내 계정':'로그인'}</h2><p class="sub">${u ? esc(u.email||'구글 계정')+'으로 로그인했어요. 연습실과 같은 계정이에요.' : '구글 계정으로 로그인하면 코디를 랭킹에 올리고 좋아요를 누를 수 있어요. 옷장 사진과 기록은 로그인과 상관없이 이 기기에만 저장돼요.'}</p>
    <h3>닉네임</h3><input type="text" id="nk" maxlength="20" value="${esc(settings.nick)}" placeholder="랭킹에 보일 이름">
    <h3>백업 ${tip('옷장·일정·사진을 파일 하나로 저장하거나, 다른 기기에서 불러와요. 기기를 바꿀 때 써요.')}</h3>
    <div class="row"><button class="btn sm" id="bkOut">${ico('upload')}백업 파일 저장</button><button class="btn sm" id="bkIn">백업 불러오기</button></div>
    <h3>다른 방</h3><div class="row">${CFG.rooms&&CFG.rooms.practice?`<a class="btn sm" href="${esc(CFG.rooms.practice)}">${ico('door')}연습실</a>`:''}${CFG.rooms&&CFG.rooms.home?`<a class="btn sm" href="${esc(CFG.rooms.home)}">${ico('door')}블레스 누크 홈</a>`:''}</div>
    <div class="foot">${u?'<button class="btn danger" id="lo">로그아웃</button>':''}<button class="btn ghost" id="ux">닫기</button>${!u&&sbOn()?`<button class="btn primary" id="li">구글로 로그인</button>`:''}</div>`, s => {
    $('#nk',s).onchange = e => { settings.nick=e.target.value.trim(); saveSettings(); };
    $('#ux',s).onclick = closeSheet; $('#lo',s) && ($('#lo',s).onclick = () => { closeSheet(); sbLogout(); }); $('#li',s) && ($('#li',s).onclick = sbLogin);
    $('#bkOut',s).onclick = exportBackup; $('#bkIn',s).onclick = () => $('#backupIn').click();
  }); };
let likedSet = new Set();
async function renderRank(){
  const v=$('#v-rank');
  v.innerHTML = `<div class="hello"><h1>코디 랭킹</h1><p>사람들이 올린 코디에 좋아요를 눌러요. 좋아요가 많은 코디가 위로 올라가요.</p></div>
  <div class="card"><div class="spread"><div class="seg" id="rkSeg">${[['week','이번 주'],['all','전체'],['mine','내 코디']].map(([k,n]) => `<button data-r="${k}" class="${S.rankScope===k?'on':''}">${n}</button>`).join('')}</div>
    <button class="btn primary sm" data-go="today" data-tip="[오늘] 탭의 추천 코디에서 [랭킹에 올리기]를 눌러요.">${ico('upload')}내 코디 올리기</button></div>
    <div id="rkBody" style="margin-top:14px"><p class="sub">불러오는 중이에요</p></div></div>
  <div class="card"><h2>랭킹 규칙 ${tip('한 사람이 한 코디에 좋아요 한 번. 이번 주 순위는 최근 7일 동안 받은 좋아요로 매겨요. 부적절한 사진은 운영자가 숨겨요.')}</h2><p class="small muted" style="margin:0">얼굴이나 개인 정보가 보이지 않는 옷 사진만 올려 주세요. 올린 코디는 누구나 볼 수 있어요.</p></div>`;
  $$('#rkSeg button',v).forEach(b => b.onclick = () => { S.rankScope=b.dataset.r; renderRank(); });
  const body=$('#rkBody',v);
  if(!sbOn()){ body.innerHTML='<div class="empty"><b>랭킹을 준비하고 있어요</b></div>'; return; }
  const u = await sbUser();
  try {
    let q = 'select=id,created_at,nickname,title,occasion,temp,image_path,user_id,likes,likes_week&limit=40';
    q += S.rankScope==='week' ? '&created_at=gte.'+new Date(Date.now()-30*864e5).toISOString()+'&order=likes_week.desc,created_at.desc' : '&order=likes.desc,created_at.desc';
    if(S.rankScope==='mine'){ if(!u){ body.innerHTML=`<div class="empty"><b>로그인하면 내가 올린 코디가 보여요</b><div class="row" style="justify-content:center;margin-top:10px"><button class="btn primary" id="rkLogin">구글로 로그인</button></div></div>`; $('#rkLogin').onclick=sbLogin; return; } q += '&user_id=eq.'+u.id; }
    const rows = await sbReq('/rest/v1/closet_look_board?'+q, {auth:false});
    if(u){ try { const mine=await sbReq(`/rest/v1/closet_likes?select=look_id&user_id=eq.${u.id}&limit=1000`); likedSet=new Set(mine.map(r => r.look_id)); } catch(e){} }
    if(!rows.length){ body.innerHTML='<div class="empty"><b>아직 올라온 코디가 없어요</b>첫 번째로 올려 보세요.</div>'; return; }
    const lk = r => S.rankScope==='week' ? r.likes_week : r.likes;
    body.innerHTML = `<div class="board">${rows.map((r,n) => `<div class="post"><div class="imgw"><img src="${esc(lookImg(r.image_path))}" alt="${esc(r.title||'코디')}" loading="lazy">${n<3&&lk(r)>0?`<span class="medal">${n+1}위</span>`:''}</div>
      <div class="pm"><b>${esc(r.title||'오늘의 코디')}</b><span class="small muted">${esc(r.nickname)} · ${OCC[r.occasion]?OCC[r.occasion].name:''}${r.temp!=null?` · ${r.temp}°`:''}</span>
      <div class="spread"><button class="likebtn ${likedSet.has(r.id)?'on':''}" data-like="${r.id}">${ico('heart')}<span>${lk(r)}</span></button>${u&&r.user_id===u.id?`<button class="btn sm ghost" data-del="${r.id}">지우기</button>`:''}</div></div></div>`).join('')}</div>`;
    $$('[data-like]', body).forEach(b => b.onclick = () => toggleLike(+b.dataset.like, b));
    $$('[data-del]', body).forEach(b => b.onclick = async () => { if(!confirmInline(b, '지울까요?')) return; try { await sbReq(`/rest/v1/closet_looks?id=eq.${b.dataset.del}`, {method:'DELETE'}); toast('지웠어요'); renderRank(); } catch(e){ toast(e.message); } });
  } catch(e){ body.innerHTML = `<div class="empty"><b>${esc(e.message)}</b>${e.status===404||/준비/.test(e.message)?'운영자가 랭킹 표를 만들면 바로 열려요.':''}</div>`; }
}
async function toggleLike(id, btn){
  const u=await sbUser(); if(!u){ toast('좋아요는 로그인하고 누를 수 있어요'); return sbLogin(); }
  const on=likedSet.has(id), num=$('span', btn); btn.disabled=true;
  try { if(on){ await sbReq(`/rest/v1/closet_likes?look_id=eq.${id}&user_id=eq.${u.id}`, {method:'DELETE'}); likedSet.delete(id); num.textContent=+num.textContent-1; }
    else { await sbReq('/rest/v1/closet_likes', {method:'POST', headers:{'Content-Type':'application/json', Prefer:'return=minimal'}, body:JSON.stringify({look_id:id})}); likedSet.add(id); num.textContent=+num.textContent+1; }
    btn.classList.toggle('on', !on);
  } catch(e){ toast(e.message); } finally { btn.disabled=false; }
}
// 코디 사진 모음(3:4)을 그려서 올린다
async function collage(L, rec){
  const its=lookItems(L), c=document.createElement('canvas'); c.width=720; c.height=960; const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,720,960); g.addColorStop(0,'#F7F9FC'); g.addColorStop(1,'#E6ECF5'); x.fillStyle=g; x.fillRect(0,0,720,960);
  const n=its.length, cols=n<=2?1:2, cellW=cols===1?560:320, rows=Math.ceil(n/cols), cellH=Math.min(cols===1?380:260, (800-(rows-1)*16)/rows);
  const ox=(720-(cols*cellW+(cols-1)*16))/2;
  for(let k=0;k<n;k++){ const im=await loadImg(await photoUrl(its[k])).catch(() => null); const cx=ox+(k%cols)*(cellW+16), cy=40+Math.floor(k/cols)*(cellH+16);
    x.save(); x.beginPath(); x.roundRect(cx, cy, cellW, cellH, 24); x.clip(); x.fillStyle='#fff'; x.fillRect(cx, cy, cellW, cellH);
    if(im){ const s=Math.max(cellW/im.width, cellH/im.height), w=im.width*s, h=im.height*s; x.drawImage(im, cx+(cellW-w)/2, cy+(cellH-h)/2, w, h); } x.restore(); }
  x.fillStyle='#171719'; x.font='700 30px Pretendard, sans-serif'; x.fillText(`${rec.occ.name} · 체감 ${rec.t}°`, 40, 905);
  x.fillStyle='rgba(55,56,60,.72)'; x.font='500 22px Pretendard, sans-serif'; x.textAlign='right'; x.fillText('블레스 누크 옷장', 680, 905);
  return new Promise(r => c.toBlob(r, 'image/jpeg', .82));
}
async function openShare(L, rec){
  if(!lookItems(L).length) return toast('옷장에 있는 옷으로 된 코디만 올릴 수 있어요');
  if(!sbOn()) return toast('랭킹을 준비하고 있어요');
  const u=await sbUser();
  if(!u){ openSheet(`<h2>랭킹에 올리려면 로그인해요</h2><p class="sub">구글 계정으로 로그인하면 코디를 올리고 좋아요를 받을 수 있어요. 연습실과 같은 계정이에요.</p><div class="foot"><button class="btn ghost" id="sx">닫기</button><button class="btn primary" id="sl">구글로 로그인</button></div>`, s => { $('#sx',s).onclick=closeSheet; $('#sl',s).onclick=sbLogin; }); return; }
  const blob=await collage(L, rec), url=URL.createObjectURL(blob);
  openSheet(`<h2>코디 랭킹에 올리기</h2><img class="photo-big" src="${url}" alt="">
    <div class="fgrid"><label class="f">닉네임<input type="text" id="sn" maxlength="20" value="${esc(settings.nick)}"></label><label class="f">한 줄 제목(선택)<input type="text" id="st" maxlength="40" placeholder="예: 비 오는 출근길"></label></div>
    <p class="small muted">이 사진과 닉네임은 누구나 볼 수 있어요. 얼굴이나 개인 정보가 보이지 않는지 확인해 주세요.</p>
    <div class="foot"><button class="btn ghost" id="sx">닫기</button><button class="btn primary" id="ss">${ico('upload')}올리기</button></div>`, s => {
    $('#sx',s).onclick = () => { URL.revokeObjectURL(url); closeSheet(); };
    $('#ss',s).onclick = async () => { const nick=$('#sn',s).value.trim(); if(!nick) return toast('닉네임을 적어 주세요'); settings.nick=nick; saveSettings(); const btn=$('#ss',s); btn.disabled=true; btn.textContent='올리는 중이에요';
      try { const path=`${u.id}/${Date.now().toString(36)}${Math.random().toString(36).slice(2,6)}.jpg`;
        await sbFresh(); const r=await fetch(`${SB.url}/storage/v1/object/looks/${path}`, {method:'POST', headers:sbHeaders({'Content-Type':'image/jpeg', 'x-upsert':'false'}), body:blob});
        if(!r.ok) throw new Error(sbErr(await r.text(), r.status));
        await sbReq('/rest/v1/closet_looks', {method:'POST', headers:{'Content-Type':'application/json', Prefer:'return=minimal'}, body:JSON.stringify({nickname:nick, title:$('#st',s).value.trim(), occasion:rec.occ.k, temp:rec.t, image_path:path})});
        URL.revokeObjectURL(url); closeSheet(); toast('랭킹에 올렸어요'); S.rankScope='mine'; go('rank');
      } catch(e){ toast(e.message); btn.disabled=false; btn.textContent='올리기'; } };
  });
}

/* ---------- 백업 ---------- */
const blobToData = b => new Promise(r => { const f=new FileReader(); f.onload=() => r(f.result); f.readAsDataURL(b); });
async function exportBackup(){
  const photos={}; for(const i of S.items) if(i.photo){ const b=await DB.get('photos', i.photo); if(b) photos[i.photo]=await blobToData(b); }
  const data={app:'nook-closet', v:1, at:new Date().toISOString(), items:S.items, events:S.events, wears:S.wears, photos};
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([JSON.stringify(data)], {type:'application/json'})); a.download=`nook-closet-${today()}.json`; a.click(); toast('백업 파일을 저장했어요');
}
$('#backupIn').onchange = async ev => { const f=ev.target.files[0]; ev.target.value=''; if(!f) return;
  try { const d=JSON.parse(await f.text()); if(d.app!=='nook-closet') throw 0;
    for(const [k, u] of Object.entries(d.photos||{})){ const b=await (await fetch(u)).blob(); await DB.put('photos', b, k); }
    for(const i of d.items||[]) await DB.put('items', i); for(const e of d.events||[]) await DB.put('events', e); for(const w of d.wears||[]) await DB.put('wears', w);
    await loadAll(); closeSheet(); toast('백업을 불러왔어요'); render();
  } catch(e){ toast('옷장 백업 파일이 아니에요'); } };

/* ---------- 예시 옷장 ---------- */
// 예시 옷장: 종류별 10벌(실사 사진 samples/*.jpg) + 구매 기록 + 입은 기록
async function addSamples(){
  if(S.items.some(i => i.sample)) await clearSamples(true);
  toast('예시 옷장을 채우고 있어요');
  let list; try { list = await (await fetch('samples/demo.json')).json(); } catch(e){ return toast('예시 옷장을 불러오지 못했어요'); }
  const r = rng(20261208), pick = a => a[Math.floor(r()*a.length)];
  for(const d of list){
    let photo=null; try { const res=await fetch(`samples/${d.id}.jpg`); if(res.ok){ const b=await res.blob(); photo='sample-'+d.id; await DB.put('photos', b, photo); urlCache.delete(photo); } } catch(e){}
    const ago = 20 + Math.floor(r()*340), wears = Math.floor(r()*14);
    const it = {id:uid(), sub:d.sub, color:d.color, mat:d.mat, photo, price:d.price, store:d.store, bought:addDays(today(), -ago), added:new Date(Date.now()-ago*864e5).toISOString(), wears, sinceWash:Math.floor(r()*3), sample:true};
    if(wears) it.lastWorn = addDays(today(), -(1 + Math.floor(r()*Math.min(ago, 60))));
    if(r()<.12) it.fav = true;
    S.items.push(it); await DB.put('items', it);
  }
  if(!S.events.some(e => e.date>=today())){ const evs=[{date:today(), time:'10:00', title:'팀 회의'}, {date:addDays(today(),1), time:'19:00', title:'친구와 저녁 약속'}, {date:addDays(today(),3), time:'14:00', title:'바이올린 레슨'}, {date:addDays(today(),5), time:'12:00', title:'친구 결혼식'}, {date:addDays(today(),6), time:'07:00', title:'아침 러닝'}];
    for(const e of evs){ const o={id:uid(), ...e, occ:guessOcc(e.title), sample:true}; S.events.push(o); await DB.put('events', o); } }
  S.evSig=null; toast(`예시 옷 ${list.length}벌을 채웠어요. [옷장] 아래에서 언제든 지울 수 있어요`); render();
}
async function clearSamples(quiet){ for(const i of S.items.filter(i => i.sample)){ await DB.del('items', i.id); if(i.photo) await DB.del('photos', i.photo); } for(const e of S.events.filter(e => e.sample)) await DB.del('events', e.id); S.items=S.items.filter(i => !i.sample); S.events=S.events.filter(e => !e.sample); if(quiet) return; toast('예시를 지웠어요'); render(); }

/* ---------- 내 컬러: 얼굴 사진 → 퍼스널 컬러 → 어울리는 색 → 그 색으로 코디 ----------
   사진은 이 기기 안에서만 읽어요. 캔버스로 피부 색(밝기·노란 기)과 머리·눈썹과의 대비를 재고,
   천 대 보기(드레이프)로 사용자가 직접 확인해 고르면 그걸 따라요. 서버로 보내지 않아요. */
const PAL = {
  spring:[['아이보리','#F6EBD3'],['피치','#F9B79A'],['코랄','#F2836B'],['살구','#F6A96B'],['버터','#F5D77A'],['연두','#B5D56A'],['아쿠아','#7FD1C7'],['하늘','#8EC5EB'],['카멜','#C6955A'],['웜 베이지','#E3C9A0'],['토마토','#E5533D'],['밀크 브라운','#A87A55']],
  summer:[['소프트 화이트','#F4F4F6'],['라벤더','#C3B5DD'],['로즈 핑크','#E8A6B6'],['파우더 블루','#A9C4E3'],['민트 그레이','#B4D3CB'],['라이트 그레이','#C9CBD0'],['모브','#B28EA6'],['스카이','#8FB4D8'],['쿨 베이지','#D9CFC7'],['라즈베리','#C25A7C'],['그레이 네이비','#4E5A75'],['소라','#9DBBC9']],
  autumn:[['크림','#EFE3C8'],['머스터드','#C99A2E'],['카멜','#B0814A'],['테라코타','#C0603E'],['올리브','#6F7140'],['카키','#7A7650'],['브릭','#9C3F2B'],['초콜릿','#5A3A28'],['딥 틸','#2F5D5A'],['버건디','#6E2A2E'],['골드','#C8A04A'],['모카','#8A6A50']],
  winter:[['퓨어 화이트','#FFFFFF'],['블랙','#111114'],['네이비','#1C2A55'],['로열 블루','#2446B8'],['푸시아','#C2185B'],['트루 레드','#D0202E'],['에메랄드','#0F8A6A'],['아이시 핑크','#F4D6E4'],['아이시 블루','#D6E6F7'],['차콜','#3A3B40'],['퍼플','#6A2C91'],['실버 그레이','#A9ADB4']]
};
const DRAPE = {spring:['#F2836B','#F5D77A','#7FD1C7'], summer:['#C3B5DD','#E8A6B6','#A9C4E3'], autumn:['#C99A2E','#6F7140','#9C3F2B'], winter:['#C2185B','#2446B8','#111114']};
const SE_ORDER = ['spring','summer','autumn','winter'];
const SE_SUB = {spring:'밝고 따뜻한 색', summer:'부드럽고 시원한 색', autumn:'깊고 따뜻한 색', winter:'선명하고 차가운 색'};
const NEAR = i => ['top','dress','outer'].includes(catOf(i)) || ['scarf','necklace','earring'].includes(i.sub);

function srgbLab(r, g, b){
  const f = c => { c/=255; return c<=.04045 ? c/12.92 : Math.pow((c+.055)/1.055, 2.4); }, R=f(r), G=f(g), B=f(b);
  const h = t => t>.008856 ? Math.cbrt(t) : 7.787*t + 16/116;
  const x=h((R*.4124+G*.3576+B*.1805)/.95047), y=h(R*.2126+G*.7152+B*.0722), z=h((R*.0193+G*.1192+B*.9505)/1.08883);
  return [116*y-16, 500*(x-y), 200*(y-z)];
}
const hex2 = n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2,'0');
async function pcAnalyze(blob){
  const bmp = await createImageBitmap(blob), W=360, H=Math.max(1, Math.round(bmp.height*W/bmp.width)), sc=bmp.width/W;
  const cv=document.createElement('canvas'); cv.width=W; cv.height=H; const cx=cv.getContext('2d', {willReadFrequently:true}); cx.drawImage(bmp, 0, 0, W, H);
  const d=cx.getImageData(0, 0, W, H).data;
  // 조명 색이 한쪽으로 쏠렸으면 절반만 바로잡기(회색 세계 가정)
  let mr=0, mg=0, mb=0, m=0; for(let i=0; i<d.length; i+=16){ mr+=d[i]; mg+=d[i+1]; mb+=d[i+2]; m++; }
  mr/=m; mg/=m; mb/=m; const gy=(mr+mg+mb)/3, kr=Math.sqrt(gy/Math.max(mr,1)), kg=Math.sqrt(gy/Math.max(mg,1)), kb=Math.sqrt(gy/Math.max(mb,1));
  const px = i => [Math.min(255, d[i]*kr), Math.min(255, d[i+1]*kg), Math.min(255, d[i+2]*kb)];
  const xs=[], ys=[], Ls=[], As=[], Bs=[]; let R=0, G=0, B=0;
  for(let y=Math.floor(H*.05); y<H*.95; y+=2) for(let x=Math.floor(W*.1); x<W*.9; x+=2){
    const [r,g,b]=px((y*W+x)*4), Y=.299*r+.587*g+.114*b, cb=128-.168736*r-.331264*g+.5*b, cr=128+.5*r-.418688*g-.081312*b;
    if(Y>55 && Y<245 && cr>=136 && cr<=175 && cb>=80 && cb<=128 && r>g && r>b && r-b>12){
      xs.push(x); ys.push(y); const l=srgbLab(r,g,b); Ls.push(l[0]); As.push(l[1]); Bs.push(l[2]); R+=r; G+=g; B+=b; }
  }
  if(xs.length < 150) return null;
  const srt = a => [...a].sort((p,q) => p-q), pct = (a, q) => { const t=srt(a); return t[Math.floor((t.length-1)*q)]; };
  const L=pct(Ls,.5), A=pct(As,.5), Bb=pct(Bs,.5), n=xs.length;
  const fx0=pct(xs,.08), fx1=pct(xs,.92), fy0=pct(ys,.04), fy1=pct(ys,.85), fw=fx1-fx0, fh=fy1-fy0;
  const dark=[];
  for(let y=Math.max(0, Math.floor(fy0-fh*.35)); y<Math.min(H, fy0+fh*.55); y+=2) for(let x=Math.max(0, Math.floor(fx0-fw*.1)); x<Math.min(W, fx1+fw*.1); x+=2){ const [r,g,b]=px((y*W+x)*4); dark.push(srgbLab(r,g,b)[0]); }
  const darkL = pct(dark, .06), hue=Math.atan2(Bb, A)*180/Math.PI, contrast=L-darkL;
  const warm = (hue-56)/5 + (Bb-17)/5, depth = (contrast-48)/10 - (L-64)/9;
  const season = warm>=0 ? (depth>0 ? 'autumn' : 'spring') : (depth>0 ? 'winter' : 'summer');
  const mx=(fx0+fx1)/2, my=(fy0+fy1)/2 - fh*.06, side=Math.max(fw, fh)*1.6;
  const fc=document.createElement('canvas'); fc.width=fc.height=360; const g2=fc.getContext('2d'); g2.fillStyle='#e9e9ee'; g2.fillRect(0,0,360,360);
  g2.drawImage(bmp, (mx-side/2)*sc, (my-side/2)*sc, side*sc, side*sc, 0, 0, 360, 360);
  const face = await new Promise(r => fc.toBlob(r, 'image/jpeg', .9));
  return {season, auto:season, warm:+warm.toFixed(2), depth:+depth.toFixed(2), L:+L.toFixed(1), hue:+hue.toFixed(1), contrast:+contrast.toFixed(1), skin:'#'+hex2(R/n)+hex2(G/n)+hex2(B/n), face};
}
let pcUrl = null;
async function pcFaceUrl(){ if(pcUrl!==null) return pcUrl; const b=await getBlob('pc:face'); return pcUrl = b ? URL.createObjectURL(b) : ''; }
async function pcFaceFill(root=document){ const els=$$('img[data-pcface]', root); if(!els.length) return; const u=await pcFaceUrl(); els.forEach(e => { if(u) e.src=u; else e.parentElement.classList.add('none'); }); }
function pcPick(capture){
  const f=document.createElement('input'); f.type='file'; f.accept='image/*'; if(capture) f.capture='user';
  f.onchange = async () => { const file=f.files[0]; if(!file) return;
    const box=$('#pcBusy'); box && (box.hidden=false);
    try {
      const r = await pcAnalyze(file);
      if(!r){ toast('얼굴을 찾지 못했어요. 밝은 곳에서 정면으로 찍은 사진을 넣어 주세요'); return; }
      await DB.put('photos', r.face, 'pc:face'); if(pcUrl) URL.revokeObjectURL(pcUrl); pcUrl=null;
      const {face, ...c} = r; c.at=new Date().toISOString(); LS.set('pcolor', c);
      renderColor(); setTimeout(() => { const el=$('#pcRes'); el && el.classList.add('pop'); }, 30);
    } catch(e){ toast('사진을 읽지 못했어요. 다른 사진으로 해 주세요'); }
    finally { box && (box.hidden=true); }
  };
  f.click();
}
function pcLooks(season){
  const se=D.SEASONS[season], its=active().filter(forMe), good=i => se.best.includes(i.color), neutral=i => (COL[i.color]||{}).kind==='n', bad=i => se.avoid.includes(i.color);
  const tops = its.filter(i => ['top','dress'].includes(catOf(i)) && good(i)).sort((a,b) => (a.wears||0)-(b.wears||0));
  const bottoms = its.filter(i => catOf(i)==='bottom' && !bad(i)), outers = its.filter(i => catOf(i)==='outer' && (good(i)||neutral(i)));
  const shoes = its.filter(i => catOf(i)==='shoes'), bags = its.filter(i => catOf(i)==='bag' && !bad(i)), at=(a,k) => a.length ? a[k%a.length] : null;
  const out=[], used=new Set();
  for(let k=0; k<tops.length && out.length<3; k++){
    const t=tops[k]; if(out.some(o => o.top.color===t.color) && tops.length>3) continue;
    const bt = catOf(t)==='dress' ? null : (bottoms.find(b => good(b) && b.color!==t.color && !used.has(b.id)) || bottoms.find(b => neutral(b) && !used.has(b.id)) || at(bottoms, k));
    bt && used.add(bt.id);
    out.push({top:t, bottom:bt, outer: out.length!==1 ? at(outers.filter(o => o.color!==t.color), k) : null, shoe:at(shoes, k), bag:at(bags, k+1)});
  }
  return out;
}
const pcAsLook = o => ({parts:[o.top, o.bottom].filter(Boolean), outer:o.outer, shoe:o.shoe, acc:o.bag?[o.bag]:[], miss:[], why:[], h:{}});
function renderColor(){
  const v=$('#v-color'), c=PCOL(), se=c && D.SEASONS[c.season];
  S.drIdx = S.drIdx || {};
  const thumbs = (list, n) => `<div class="pc-strip">${list.slice(0, n).map(i => `<button class="pc-th" data-item="${i.id}" data-tip="${esc(itemName(i))}"><img class="ph" data-ph="${i.id}" alt=""></button>`).join('')}${list.length>n?`<span class="pc-more">+${list.length-n}</span>`:''}</div>`;
  let body = '';
  if(c){
    const looks = pcLooks(c.season), its=active();
    const good = its.filter(i => se.best.includes(i.color)), bad = its.filter(i => se.avoid.includes(i.color) && NEAR(i)), mid = its.length - good.length - bad.length;
    const have = new Set(its.map(i => i.color)), miss = se.best.filter(k => !have.has(k));
    body = `
    <div class="card"><div class="spread"><h2>천 대 보기 ${tip('얼굴 아래 색 천을 대 보는 방법이에요. 어울리는 색에서는 피부가 맑고 밝아 보이고, 안 맞는 색에서는 그늘이 져 보여요. 가장 화사한 걸 누르면 그 컬러로 바꿔요.')}</h2><small class="muted">가장 화사한 걸 눌러요</small></div>
      <div class="drapes">${SE_ORDER.map(k => `<button class="drape ${k===c.season?'on':''}" data-dr="${k}" style="--dc:${DRAPE[k][S.drIdx[k]||0]}">
        <span class="dr-face"><img data-pcface alt=""></span><span class="dr-cape"></span>
        <span class="dr-lab"><b>${D.SEASONS[k].name}</b>${k===c.auto?'<small>사진 결과</small>':''}</span>
        <span class="dr-dots">${DRAPE[k].map((h,j) => `<i data-dd="${k}:${j}" class="${(S.drIdx[k]||0)===j?'on':''}" style="background:${h}"></i>`).join('')}</span></button>`).join('')}</div></div>
    <div class="card"><div class="spread"><h2>내 컬러로 입기</h2><small class="muted">내 옷장 옷으로 골랐어요</small></div>
      ${looks.length ? `<div class="pc-looks">${looks.map((o, k) => `<div class="pc-look">
        <div class="pl-board${o.outer?' has-outer':''}${o.bottom?'':' no-bottom'}">
          <span class="pl-face"><img data-pcface alt=""></span>
          <img class="pl-top ph" data-ph="${o.top.id}" alt="">${o.outer ? `<img class="pl-outer ph" data-ph="${o.outer.id}" alt="">` : ''}
          ${o.bottom ? `<img class="pl-bottom ph" data-ph="${o.bottom.id}" alt="">` : ''}<span class="pl-acc">${o.shoe ? `<img class="ph" data-ph="${o.shoe.id}" alt="">` : ''}${o.bag ? `<img class="ph" data-ph="${o.bag.id}" alt="">` : ''}</span>
        </div>
        <div class="pl-sw">${[o.top, o.outer, o.bottom, o.shoe].filter(Boolean).map(p => `<i style="background:${(COL[p.color]||COL.grey).hex}" class="${se.best.includes(p.color)?'best':''}"></i>`).join('')}<span>${esc(itemName(o.top))}</span></div>
        <div class="row pl-act"><button class="btn sm primary" data-plw="${k}">${ico('check')}오늘 이걸로</button><button class="btn sm" data-plt="${k}">${ico('fit')}입어 보기</button></div>
      </div>`).join('')}</div>` : `<div class="empty"><b>내 컬러에 맞는 상의가 아직 없어요</b>아래 "채우면 좋은 색"부터 하나 더해 보세요.</div>`}
    </div>
    <div class="grid2"><div class="card"><h2>내 옷장과 맞춰 보기</h2>
      <div class="pc-bar"><i class="g" style="flex:${good.length||.01}"></i><i class="m" style="flex:${mid||.01}"></i><i class="b" style="flex:${bad.length||.01}"></i></div>
      <div class="pc-leg"><span><i class="g"></i>잘 맞아요 ${good.length}</span><span><i class="m"></i>무난해요 ${mid}</span><span><i class="b"></i>얼굴에서 멀리 ${bad.length}</span></div>
      ${good.length ? `<h3>잘 맞아요</h3>${thumbs(good, 12)}` : ''}
      ${bad.length ? `<h3>얼굴에서 먼 곳에 ${tip('이 옷들은 얼굴 가까이 입으면 안색이 칙칙해 보일 수 있어요. 하의로 입거나, 목에 내 컬러 스카프·셔츠 깃을 두르면 괜찮아요.')}</h3>${thumbs(bad, 12)}` : ''}
    </div>
    <div class="card"><h2>채우면 좋은 색</h2>
      ${miss.length ? `<div class="pc-miss">${miss.map(k => `<div><i style="background:${COL[k].hex}"></i><b>${COL[k].name}</b><small>상의·스카프로</small></div>`).join('')}</div>` : '<p class="sub">내 컬러를 고루 갖고 있어요.</p>'}
      <h3 style="margin-top:16px">피하면 좋은 색</h3><div class="pc-miss avoid">${se.avoid.map(k => `<div><i style="background:${COL[k].hex}"></i><b>${COL[k].name}</b></div>`).join('')}</div>
    </div></div>
    <div class="row" style="justify-content:center;margin:6px 0 20px"><button class="btn ghost sm" id="quizBtn">스타일 진단 ${PROFILE()&&LS.get('profile',null)?'다시 하기':'하기'}</button></div>`;
  }
  v.innerHTML = `
  <div class="hello"><h1>내 컬러</h1><p>얼굴 사진 한 장으로 어울리는 색을 찾고, 그 색으로 코디를 골라요.</p></div>
  <div class="card pc-hero">
    <div class="pc-face">${c ? `<span class="pc-face-img" style="--dc:${PAL[c.season][2][1]}"><img data-pcface alt="내 얼굴"></span>` : `<span class="pc-face-img empty">${ico('user','style="width:52px;height:52px"')}</span>`}
      <div class="row pc-face-act"><button class="btn sm ${c?'':'primary'}" id="pcUp">${ico('image')}${c?'다른 사진':'사진 올리기'}</button><button class="btn sm" id="pcCam">${ico('camera')}찍기</button></div>
      <div class="pc-busy" id="pcBusy" hidden><span class="spin"></span>색을 재는 중이에요</div></div>
    <div class="pc-res" id="pcRes">${c ? `<small>내 컬러</small><h2 class="pc-name">${se.name}</h2><p class="pc-sub">${SE_SUB[c.season]}이 얼굴을 살려요</p>
      <div class="pc-pal">${PAL[c.season].map(([n,h]) => `<i style="background:${h}" data-tip="${n}"></i>`).join('')}</div>
      <div class="pc-meta"><span><i class="sw" style="background:${c.skin}"></i>피부 ${c.warm>=0?'노란 기':'붉은·푸른 기'}</span><span>${c.depth>0?'또렷한 대비':'부드러운 대비'}</span>${c.picked&&c.picked!==c.auto?'<span>천 대 보기로 골랐어요</span>':''}</div>`
      : `<h2 class="pc-name sm">얼굴 사진 한 장이면 돼요</h2>
      <div class="pc-how">${[['sun','창가 자연광'],['user','정면, 화장은 가볍게'],['image','머리카락까지 보이게']].map(([i,t]) => `<div>${ico(i)}<span>${t}</span></div>`).join('')}</div>
      <div class="pc-pal teaser">${SE_ORDER.map(k => PAL[k].slice(1,4).map(([n,h]) => `<i style="background:${h}"></i>`).join('')).join('')}</div>
      <p class="small muted" style="margin:10px 0 0">사진은 이 기기 안에서만 봐요.</p>`}</div>
  </div>${body}`;
  $('#pcUp', v).onclick = () => pcPick(false);
  $('#pcCam', v).onclick = () => pcPick(true);
  $('#quizBtn', v) && ($('#quizBtn', v).onclick = () => openQuiz(false));
  $$('[data-dd]', v).forEach(el => el.onclick = e => { e.stopPropagation(); const [k,j]=el.dataset.dd.split(':'); S.drIdx[k]=+j; const b=el.closest('.drape'); b.style.setProperty('--dc', DRAPE[k][+j]); $$('i', el.parentElement).forEach(x => x.classList.toggle('on', x===el)); });
  $$('[data-dr]', v).forEach(b => b.onclick = () => { const c2=PCOL(); if(!c2 || c2.season===b.dataset.dr) return; c2.season=b.dataset.dr; c2.picked=b.dataset.dr; LS.set('pcolor', c2); renderColor(); toast(`${D.SEASONS[c2.season].name}으로 바꿨어요`); });
  const looks = c ? pcLooks(c.season) : [];
  $$('[data-plw]', v).forEach(b => b.onclick = () => wearLook(pcAsLook(looks[+b.dataset.plw])));
  $$('[data-plt]', v).forEach(b => b.onclick = () => { fitFromLook(pcAsLook(looks[+b.dataset.plt])); go('fit'); });
  bindPieces(v); pcFaceFill(v);
}
function colorCard(){
  const c=PCOL();
  if(!c) return `<div class="card pc-mini"><div class="pc-mini-pal">${SE_ORDER.map(k => PAL[k].slice(1,4).map(([n,h]) => `<i style="background:${h}"></i>`).join('')).join('')}</div>
    <h2>내 컬러 찾기</h2><p class="sub">얼굴 사진 한 장으로 어울리는 색을 찾아요.</p><button class="btn primary sm" id="pcGo">${ico('palette')}사진으로 찾기</button></div>`;
  return `<div class="card pc-mini"><div class="row"><span class="pc-mini-face"><img data-pcface alt=""></span><div class="grow"><small class="muted">내 컬러</small><b>${D.SEASONS[c.season].name}</b></div><button class="btn sm ghost" id="pcGo">보기</button></div>
    <div class="pc-mini-pal">${PAL[c.season].map(([n,h]) => `<i style="background:${h}"></i>`).join('')}</div></div>`;
}

/* ---------- 피팅: 내 사진에 옷장 옷 입혀 보기 (사진 기반) ----------
   - 내 사진·결과 사진은 이 기기(IndexedDB photos: 'fit:me', 'fit:r:<id>')에만 저장해요.
   - 입혀 볼 때만 내 사진과 옷 사진을 누크 서버를 거쳐 이미지 생성 서비스(Meshy)로 보내고, 서버는 사진을 저장하지 않아요.
   - 구독자 전용, 누크 OS AI와 같은 누크 토큰에서 차감(1장 1,800토큰, 서버가 셈). 치수는 cl.body(구독 시 내 클라우드 백업에만). */
const BODY = () => LS.get('body', null);
const BODY_FIELDS = [
  ['shoulder','어깨너비','cm','어깨 끝에서 반대쪽 어깨 끝까지 등 쪽으로 잰 길이예요.',30,60],
  ['chest','가슴둘레','cm','겨드랑이 바로 아래, 가장 두꺼운 곳을 한 바퀴 잰 길이예요.',60,150],
  ['waist','허리둘레','cm','배꼽 높이, 가장 잘록한 곳을 한 바퀴 잰 길이예요.',50,150],
  ['hip','엉덩이둘레','cm','엉덩이에서 가장 튀어나온 곳을 한 바퀴 잰 길이예요.',60,160],
  ['thigh','허벅지둘레','cm','가랑이 바로 아래 허벅지를 한 바퀴 잰 길이예요.',35,90],
  ['neck','목둘레','cm','목 아래쪽(셔츠 깃 닿는 곳)을 한 바퀴 잰 길이예요.',25,55],
  ['inseam','다리 길이','cm','가랑이에서 바닥까지, 다리 안쪽으로 잰 길이예요(바지 안쪽 솔기).',55,100],
  ['arm','팔 길이','cm','어깨 끝에서 손목 뼈까지 잰 길이예요.',45,75],
  ['foot','발 길이','mm','신발 사이즈와 같아요(예: 245, 270).',200,320]
];
const FIT_POSES = [['keep','사진 그대로'],['walk','걷는 모습'],['pocket','주머니에 손'],['side','옆모습'],['sit','앉은 모습']];
const FIT_SLOTS = [['top','상의'],['bottom','하의'],['dress','원피스'],['outer','겉옷'],['shoes','신발']];
const FIT_API = (CFG.nookApi || 'https://os.blessbannatt.com').replace(/\/+$/, '');
const bodyOk = b => b && b.h>=120 && b.h<=220 && b.w>=30 && b.w<=200;
function sizeHint(b){
  const out=[]; if(!bodyOk(b)) return out;
  const m=b.g==='m', bmi=b.w/((b.h/100)**2), chest=b.chest || (m ? 92 + (bmi - 22)*2.6 : 84 + (bmi - 21)*2.4);
  const tops = m ? [[88,'90(S)'],[93,'95(M)'],[98,'100(L)'],[103,'105(XL)'],[999,'110(XXL)']] : [[80,'80(XS)'],[84,'85(S)'],[89,'90(M)'],[94,'95(L)'],[999,'100(XL)']];
  out.push(['상의', tops.find(t => chest < t[0])[1], b.chest ? '가슴둘레 기준' : '키·몸무게로 어림']);
  if(b.waist) out.push(['하의', `허리 ${Math.round(b.waist/2.54)}인치`, '허리둘레 기준']);
  else out.push(['하의', `허리 ${Math.round(((m ? 78 : 66) + (bmi - 21.5)*2.8) / 2.54)}인치 안팎`, '키·몸무게로 어림']);
  if(b.foot) out.push(['신발', `${Math.round(b.foot/5)*5}mm`, '발 길이 기준']);
  if(b.inseam) out.push(['바지 기장', `${b.inseam}cm`, '다리 길이 그대로']);
  return out;
}
function fitFromLook(L){
  const f={}; [...L.parts, L.outer, L.shoe].forEach(p => { if(!p || p.gap) return; const c=catOf(p); if(['top','bottom','dress','outer','shoes'].includes(c)) f[c]=p.id; });
  S.fit=f;
}
const fitItems = () => { const f=S.fit||{}; return FIT_SLOTS.map(([k]) => f[k]).filter(Boolean).map(id => S.items.find(i => i.id===id)).filter(Boolean).filter(i => !(catOf(i)==='dress' && (f.top || f.bottom))); };
const FITR = () => LS.get('fitResults', []);
async function shrinkBlob(b, max){ const r = await shrink(new File([b], 'x.jpg', {type:b.type||'image/jpeg'}), max); return r.blob; }
const fitUrls = new Map();
const getBlob = async key => { const b=await DB.get('photos', key); return b instanceof Blob ? b : null; };
async function fitPhoto(key){ if(fitUrls.has(key)) return fitUrls.get(key); const b=await getBlob(key); if(!b) return null; const u=URL.createObjectURL(b); fitUrls.set(key, u); return u; }
function fitDrop(key){ const u=fitUrls.get(key); if(u){ URL.revokeObjectURL(u); fitUrls.delete(key); } }
async function fitApi(path, opt={}){
  const s = await sbFresh(); if(!s) { const e=new Error('auth'); e.code='auth'; throw e; }
  const r = await fetch(FIT_API + path, {...opt, headers:{'Content-Type':'application/json', Authorization:'Bearer '+s.access_token, ...(opt.headers||{})}});
  if(path.endsWith('/image')){ if(!r.ok) throw new Error('image'); return r.blob(); }
  const j = await r.json().catch(() => ({}));
  if(!r.ok){ const e=new Error(j.error||'error'); e.code=j.error||'error'; e.quota=j.quota; throw e; }
  return j;
}
const FIT_ERR = {auth:'로그인하면 쓸 수 있어요.', plan:'사진 피팅은 구독자 전용이에요. 구독이 열리면 바로 쓸 수 있어요.', nokey:'사진 피팅을 준비하고 있어요. 조금만 기다려 주세요.', quota:'이번 달 누크 토큰을 다 썼어요. 다음 달 1일에 다시 채워져요(사진 1장에 1,800토큰).', person:'내 사진을 다시 올려 주세요.', garments:'사진이 있는 옷을 하나 이상 골라 주세요.', upstream:'이미지 서버가 바빠요. 잠시 뒤 다시 해 주세요.', failed:'만들지 못했어요. 다른 사진이나 옷으로 다시 해 주세요.'};
let fitJob = null;
async function renderFit(){
  const v=$('#v-fit'), b=BODY(), ok=bodyOk(b);
  if(!S.fit && S.fitLook){ fitFromLook(S.fitLook); S.fitLook=null; }
  if(!S.fit){ const r = lastRec || (S.items.length ? recommend(today(), S.occ||'daily', null, 0) : null); if(r && r.looks[0]) fitFromLook(r.looks[0]); else S.fit={}; }
  const recs = S.items.length ? (lastRec || recommend(today(), S.occ||'daily', null, 0)) : null;
  const opts = slot => `<option value="">안 입기</option>` + S.items.filter(i => !i.gone && catOf(i)===slot).map(i => `<option value="${i.id}" ${S.fit[slot]===i.id?'selected':''}>${esc(itemName(i))}${i.photo?'':' (사진 없음)'}</option>`).join('');
  const me = await fitPhoto('fit:me'), res = FITR(), cur = S.fitView && res.find(r => r.id===S.fitView) ? S.fitView : (res[0] && res[0].id);
  const curUrl = cur ? await fitPhoto('fit:r:'+cur) : null;
  const hints = sizeHint(b);
  v.innerHTML = `<div class="fit-grid">
    <div class="card fit-stage">
      <div class="spread"><h2><span class="lt">사진으로 입어 보기 ${tip('내 전신 사진에 옷장 옷 사진을 입혀서 실제로 입은 모습을 만들어요. 내 사진과 결과는 이 기기에만 저장되고, 만들 때만 이미지 생성 서비스로 보내요(서버에 남기지 않아요).')}</span></h2><span class="small muted" id="fitLeft"></span></div>
      <div class="fit-pair">
        <div class="fit-me">${me ? `<img src="${me}" alt="내 사진">` : `<div class="fit-ph">${ico('user','style="width:40px;height:40px;opacity:.35"')}<b>내 전신 사진</b><span class="small muted">정면, 머리부터 발끝까지, 몸에 붙는 옷이면 더 정확해요</span></div>`}
          <div class="fit-me-act"><button class="btn sm primary" id="meCam" data-tip="자세를 맞추면 3초 뒤 저절로 찍혀요. 영상은 이 기기 안에서만 봐요.">${ico('camera')}카메라로 찍기</button><button class="btn sm" id="meUp">${ico('image')}${me?'다른 사진':'사진 올리기'}</button>${ok ? `<button class="btn sm ghost" id="meGen" data-tier="plus" data-tier-what="치수로 내 모델 만들기" data-tip="사진 대신 내 키·몸무게·둘레로 비슷한 체형의 모델 사진을 만들어요(900토큰).">${ico('palette')}치수로 만들기</button>` : ''}</div>
        </div>
        <div class="fit-out">${curUrl ? `<img src="${curUrl}" alt="입은 모습">` : `<div class="fit-ph">${ico('fit','style="width:40px;height:40px;opacity:.35"')}<b>입은 모습</b><span class="small muted">옷을 고르고 [입혀 보기]를 눌러요</span></div>`}
          <div class="fit-prog" id="fitProg" hidden><span class="spin"></span><span id="fitProgT">만드는 중이에요</span></div>
          ${curUrl ? `<div class="fit-out-act"><button class="icon-btn sm" id="outSave" aria-label="사진 저장" data-tip="기기에 사진으로 저장">${ico('upload')}</button><button class="icon-btn sm" id="outDel" aria-label="지우기" data-tip="이 결과 지우기">${ico('trash')}</button></div>` : ''}
        </div>
      </div>
      <div class="pose-row" id="poseRow">${FIT_POSES.map(([k,n]) => `<button class="chip ${(S.fitPose||'keep')===k?'on':''}" data-pose="${k}">${n}</button>`).join('')}</div>
      <button class="btn primary fit-go" id="fitGo" data-tier="plus" data-tier-what="사진 피팅">${ico('fit')}입혀 보기</button>
      ${res.length > 1 ? `<div class="fit-strip">${res.map(r => `<button class="${r.id===cur?'on':''}" data-rv="${r.id}" aria-label="결과 보기"><img data-fk="fit:r:${r.id}" alt=""></button>`).join('')}</div>` : ''}
    </div>
    <div class="fit-side">
      <div class="card"><div class="spread"><h2>입힐 옷</h2>${recs ? `<div class="chips">${recs.looks.map((L,i) => `<button class="chip" data-tlook="${i}">추천 ${i+1}</button>`).join('')}</div>` : ''}</div>
        ${S.items.length ? `<div class="fgrid fit-slots">${FIT_SLOTS.map(([k,n]) => `<label class="f">${n}<select data-slot="${k}">${opts(k)}</select></label>`).join('')}</div><p class="small muted" style="margin:10px 0 0">옷 사진이 있어야 입힐 수 있어요. 상품 사진처럼 옷만 찍힌 사진이 가장 잘 돼요.</p>`
          : `<p class="sub">옷장에 옷 사진을 올리면 여기서 골라 입혀 볼 수 있어요.</p><button class="btn sm" data-go="closet">${ico('upload')}옷 올리러 가기</button>`}
      </div>
      <div class="card"><div class="spread"><h2><span class="lt">내 치수 ${tip('치수는 이 기기에만 저장돼요. 구독 중이면 내 클라우드 백업에만 함께 올라가요. 추천 사이즈와 "치수로 만들기"에 써요.')}</span></h2>${ok ? `<button class="btn sm ghost" id="bodyEdit">고치기</button>` : ''}</div>
        ${ok ? `<div class="body-sum">${[['키',b.h,'cm'],['몸무게',b.w,'kg'],...BODY_FIELDS.filter(f => b[f[0]]).map(f => [f[1], b[f[0]], f[2]])].map(([n,val,u]) => `<div><small>${n}</small><b>${val}<i>${u}</i></b></div>`).join('')}</div>` : bodyForm(b || {g:'f'}, true)}
      </div>
      ${hints.length ? `<div class="card"><h2><span class="lt">추천 사이즈 ${tip('일반적인 국내 사이즈표 기준이에요. 브랜드마다 조금씩 달라서 상품의 실측표와 함께 봐 주세요.')}</span></h2><div class="size-row">${hints.map(([k,val,why]) => `<div><small>${k}</small><b>${esc(val)}</b><span class="muted">${why}</span></div>`).join('')}</div></div>` : ''}
    </div>
  </div>`;
  for(const im of $$('img[data-fk]', v)) im.src = await fitPhoto(im.dataset.fk) || '';
  if(!ok) bindBodyForm(v, () => renderFit());
  else $('#bodyEdit', v).onclick = () => openSheet(`<h2>내 치수</h2><p class="sub">넣은 만큼 추천 사이즈와 "치수로 만들기"가 정확해져요.</p>${bodyForm(b)}`, s => bindBodyForm(s, () => { closeSheet(); renderFit(); }));
  $$('[data-slot]', v).forEach(sel => sel.onchange = () => { const k=sel.dataset.slot; S.fit[k]=sel.value||null; if(k==='dress' && sel.value){ S.fit.top=S.fit.bottom=null; $$('[data-slot=top],[data-slot=bottom]', v).forEach(x => x.value=''); } else if((k==='top'||k==='bottom') && sel.value){ S.fit.dress=null; const d=$('[data-slot=dress]', v); d && (d.value=''); } });
  $$('[data-tlook]', v).forEach(bt => bt.onclick = () => { fitFromLook(recs.looks[+bt.dataset.tlook]); renderFit(); });
  $$('[data-pose]', v).forEach(bt => bt.onclick = () => { S.fitPose=bt.dataset.pose; $$('[data-pose]', v).forEach(x => x.classList.toggle('on', x===bt)); });
  $$('[data-rv]', v).forEach(bt => bt.onclick = () => { S.fitView=bt.dataset.rv; renderFit(); });
  $('#meCam', v).onclick = async () => {
    try { const m = await import('../shared/pose/capture.js');
      m.openPoseCapture({ title:'입어 보기용 전신 사진', sub:'정면으로 서서 머리부터 발끝까지 보이면 3초 뒤 찍혀요', onShot:async blob => { const r=await shrink(new File([blob], 'me.jpg', {type:'image/jpeg'}), 1280); await DB.put('photos', r.blob, 'fit:me'); fitDrop('fit:me'); toast('내 전신 사진을 이 기기에 저장했어요'); renderFit(); } });
    } catch(e){ toast('카메라 화면을 열지 못했어요. 사진 올리기로 넣어 주세요'); }
  };
  $('#meUp', v).onclick = () => { const inp=document.createElement('input'); inp.type='file'; inp.accept='image/*'; inp.onchange = async () => { const f=inp.files[0]; if(!f) return; const r=await shrink(f, 1280); await DB.put('photos', r.blob, 'fit:me'); fitDrop('fit:me'); toast('내 사진을 이 기기에 저장했어요'); renderFit(); }; inp.click(); };
  const g=$('#meGen', v); g && (g.onclick = () => fitRun('model'));
  $('#fitGo', v).onclick = () => fitRun('tryon');
  const sv=$('#outSave', v); sv && (sv.onclick = () => { const a=document.createElement('a'); a.href=curUrl; a.download=`nook-fit-${today()}.png`; a.click(); });
  const dl=$('#outDel', v); dl && (dl.onclick = async () => { LS.set('fitResults', FITR().filter(r => r.id!==cur)); await DB.del('photos', 'fit:r:'+cur); fitDrop('fit:r:'+cur); S.fitView=null; renderFit(); });
  if(fitJob) fitShowProg(fitJob.label);
  fitQuotaText();
}
async function fitQuotaText(){
  const el=$('#fitLeft'); if(!el || !(AUTH.s)) return;
  try{ const j=await fitApi('/api/fit/usage'); if(!el.isConnected) return; const t=j.quota.tokens; el.textContent = t && t.total ? `남은 토큰 ${t.left.toLocaleString('ko-KR')} (약 ${j.quota.left}장)` : (j.quota.total ? `약 ${j.quota.left}장 남았어요` : '구독자 전용'); }catch(e){ /* 조용히 */ }
}
function fitShowProg(t){ const p=$('#fitProg'); if(p){ p.hidden=false; $('#fitProgT').textContent=t; } const g=$('#fitGo'); g && (g.disabled=true); }
function fitConsent(){
  if(LS.get('fitConsent', false)) return Promise.resolve(true);
  return new Promise(res => openSheet(`<h2>사진 피팅 전에 알려 드려요</h2>
    <div class="consent"><p>${ico('check')}<span>입혀 볼 때 <b>내 사진과 고른 옷 사진</b>이 누크 서버를 거쳐 이미지 생성 서비스(Meshy, 그 안의 AI 모델)로 보내져요.</span></p>
    <p>${ico('check')}<span>누크 서버는 사진을 저장하지 않고, 결과 사진은 <b>이 기기에만</b> 저장돼요.</span></p>
    <p>${ico('check')}<span>얼굴이 나온 사진이 싫으면 [치수로 만들기]로 모델 사진을 써도 돼요.</span></p></div>
    <div class="foot"><button class="btn ghost" id="cx">다음에</button><button class="btn primary" id="cy">동의하고 계속</button></div>`, s => {
      $('#cx', s).onclick = () => { closeSheet(); res(false); };
      $('#cy', s).onclick = () => { LS.set('fitConsent', true); closeSheet(); res(true); };
    }));
}
async function fitRun(mode){
  if(fitJob) return;
  if(!sbOn() || !(await sbUser())){ openSheet(`<h2>로그인이 필요해요</h2><p class="sub">사진 피팅은 구독자 전용이라 누크 계정(구글)으로 로그인해야 해요.</p><div class="foot"><button class="btn ghost" id="lx">닫기</button><button class="btn primary" id="ly">구글로 로그인</button></div>`, s => { $('#lx', s).onclick=closeSheet; $('#ly', s).onclick=sbLogin; }); return; }
  if(!(await fitConsent())) return;
  let body;
  if(mode==='model'){ body={mode:'model', body:BODY()}; }
  else {
    const meB = await getBlob('fit:me'); if(!meB){ toast('먼저 내 전신 사진을 올리거나 [치수로 만들기]를 눌러 주세요'); return; }
    const its = fitItems().filter(i => i.photo); if(!its.length){ toast(FIT_ERR.garments); return; }
    const garments = [];
    for(const it of its.slice(0, 4)){ const pb=await getBlob(it.photo); if(!pb) continue; garments.push({img: await blobToData(await shrinkBlob(pb, 768)), label:`${subOf(it).en || 'garment'}, color ${(COL[it.color]||{}).hex || ''}`}); }
    if(!garments.length){ toast(FIT_ERR.garments); return; }
    body={mode:'tryon', person: await blobToData(await shrinkBlob(meB, 1024)), garments, pose:S.fitPose||'keep'};
    body.items = its.map(i => i.id);
  }
  const label = mode==='model' ? '치수로 모델 사진을 만드는 중이에요' : '옷을 입히는 중이에요';
  fitJob = {label}; fitShowProg(label);
  try{
    const {id} = await fitApi('/api/fit/start', {method:'POST', body:JSON.stringify(body)});
    let t0=Date.now(), st;
    while(true){ await new Promise(r => setTimeout(r, 3000)); st = await fitApi('/api/fit/job/'+id);
      if(st.ready) break; if(st.status==='FAILED' || st.status==='CANCELED'){ const e=new Error('failed'); e.code='failed'; throw e; }
      if(Date.now()-t0 > 180000){ const e=new Error('failed'); e.code='upstream'; throw e; }
      const p=$('#fitProgT'); p && (p.textContent = `${label} ${Math.min(99, st.progress||0)}%`); }
    const img = await fitApi('/api/fit/job/'+id+'/image');
    if(mode==='model'){ await DB.put('photos', img, 'fit:me'); fitDrop('fit:me'); toast('치수로 만든 모델 사진을 내 사진으로 넣었어요'); }
    else {
      const rid=uid(); await DB.put('photos', img, 'fit:r:'+rid);
      let list=[{id:rid, at:Date.now(), items:body.items, pose:body.pose}, ...FITR()];
      for(const old of list.slice(12)){ await DB.del('photos', 'fit:r:'+old.id); fitDrop('fit:r:'+old.id); }
      LS.set('fitResults', list.slice(0, 12)); S.fitView=rid; toast('입은 모습을 만들었어요');
    }
  }catch(e){ console.error(e); toast(FIT_ERR[e.code] || '만들지 못했어요. 잠시 뒤 다시 해 주세요.'); }
  finally{ fitJob=null; if(S.tab==='fit') renderFit(); }
}
function bodyForm(b, inline){
  const num = (k, n, u, help, mn, mx, req) => `<label class="f"><span class="lt">${n}${req?'':' <i class="muted">(선택)</i>'} ${help?tip(help):''}</span><span class="unit"><input type="number" inputmode="decimal" data-b="${k}" min="${mn}" max="${mx}" step="${u==='kg'?'0.1':'1'}" value="${b[k]||''}" ${req?'required':''}><em>${u}</em></span></label>`;
  const g=b.g==='m'?'m':'f';
  return `<div class="body-form">
    <div class="f"><span class="lt">체형 기준 ${tip('추천 사이즈표와 "치수로 만들기" 모델의 기준이에요.')}</span><div class="seg" id="bG"><button type="button" data-g="f" class="${g==='f'?'on':''}">여성</button><button type="button" data-g="m" class="${g==='m'?'on':''}">남성</button></div></div>
    <div class="fgrid">${num('h','키','cm','',120,220,true)}${num('w','몸무게','kg','',30,200,true)}</div>
    <details ${inline?'':'open'}><summary>더 자세히 넣기 <span class="muted small">둘레·길이 9가지</span></summary>
      <div class="fgrid">${BODY_FIELDS.map(f => num(f[0], f[1], f[2], f[3], f[4], f[5])).join('')}</div>
    </details>
    <div class="foot">${inline?'':'<button type="button" class="btn ghost" id="bX">닫기</button>'}<button type="button" class="btn primary" id="bSave">저장</button></div>
  </div>`;
}
function bindBodyForm(root, done){
  const cur = Object.assign({g:'f'}, BODY() || {});
  $$('#bG button', root).forEach(bt => bt.onclick = () => { cur.g=bt.dataset.g; $$('#bG button', root).forEach(x => x.classList.toggle('on', x===bt)); });
  const x=$('#bX', root); x && (x.onclick = closeSheet);
  $('#bSave', root).onclick = () => {
    const val = {g:cur.g}; let bad=null;
    $$('[data-b]', root).forEach(inp => { const k=inp.dataset.b, n=parseFloat(inp.value); if(inp.value==='' || isNaN(n)) return; if(n<+inp.min || n>+inp.max){ bad=bad||inp; return; } val[k] = k==='w' ? Math.round(n*10)/10 : Math.round(n); });
    if(!val.h || !val.w){ toast('키와 몸무게를 먼저 넣어 주세요'); return; }
    if(bad){ bad.focus(); toast(`${bad.closest('label').querySelector('.lt').textContent.replace('(선택)','').trim()} 값이 범위를 벗어났어요`); return; }
    val.at = Date.now(); LS.set('body', val); toast('치수를 이 기기에 저장했어요'); done && done();
  };
}

/* ---------- 시작 ---------- */
async function loadAll(){ [S.items, S.events, S.wears] = await Promise.all([DB.all('items'), DB.all('events'), DB.all('wears')]); }
async function start(){
  renderTheme(); renderTabs();
  try { await loadAll(); } catch(e){ toast('이 브라우저는 기기 저장을 쓸 수 없어요(비공개 창이면 일반 창으로 열어 주세요)'); }
  const first = (location.hash||'').slice(1); go(TABS.some(t => t[0]===first) ? first : 'today');
  const sp=new URLSearchParams(location.search), shared=sp.get('url') || ((sp.get('text')||'').match(/https?:\/\/\S+/)||[])[0];
  if(shared){ history.replaceState(null, '', location.pathname+'#closet'); go('closet'); setTimeout(() => openImport('link', shared), 300); }
  if(first==='demo' && !S.items.some(i => i.sample && i.photo)) addSamples();   // 주소 끝 #demo: 예시 옷장 바로 채우기
  loadWeather().then(() => { if(['today','plan','buy'].includes(S.tab)) render(); });
  renderUser();
  if(!PROFILE() && !LS.get('profileSkip', false)) setTimeout(() => $('#sheetWrap').hidden && openQuiz(true), 600);
  if('serviceWorker' in navigator && location.protocol==='https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
window.__closet = {S, recommend, harmony, nearestColor, guessOcc, feels};   // 점검용
start();
})();
