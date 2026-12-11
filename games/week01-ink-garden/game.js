/* 잉크 정원 v2 — 번지는 잉크를 지우고 꽃을 피우는 서바이벌 액션
   단일 파일, 외부 라이브러리 없음. 저장은 이 기기 브라우저(localStorage). */
(() => {
'use strict';

/* ───────── 기본 ───────── */
const $ = id => document.getElementById(id);
const cv = $('cv'); let ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1, zoom = 1;
function resize(){
  DPR = Math.min(window.devicePixelRatio || 1, window.AutoQ ? AutoQ.cap('ink') : 2);
  W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  zoom = Math.max(0.76, Math.min(1, Math.min(W, H) / 560));
}
addEventListener('resize', resize); resize();
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const TAU = Math.PI * 2;

/* ───────── 저장 ───────── */
const SAVE_KEY = 'inkgarden.v2';
const DEFAULT_SAVE = () => ({ink:0, shop:{}, ach:{}, best:{}, stats:{kills:0, runs:0, bosses:0, evolves:0, time:0},
  set:{music:true, sfx:true, shake:true, nums:true, vib:true}, lastChar:'blue', lastStage:0});
let save;
try{ save = Object.assign(DEFAULT_SAVE(), JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); }catch(e){ save = DEFAULT_SAVE(); }
save.set = Object.assign(DEFAULT_SAVE().set, save.set); save.stats = Object.assign(DEFAULT_SAVE().stats, save.stats);
// 분위기: day(종이) · night(밤의 잉크 정원) · sumi(먹과 한지). 주소 ?theme= 로 미리 보기
const THEMES = ['day', 'night', 'sumi'];
let TH = (() => { const q = new URLSearchParams(location.search).get('theme'); return THEMES.includes(q) ? q : THEMES.includes(save.set.theme) ? save.set.theme : 'night'; })();
function applyTheme(){ document.documentElement.classList.remove('th-day', 'th-night', 'th-sumi'); document.documentElement.classList.add('th-' + TH); }
applyTheme();
const NIGHT_BG = ['#0D111C', '#14101A', '#08141E'], SUMI_FLOWERS = ['#C8102E', '#D9465A', '#B0122C', '#E06A78'];
const bgOf = st => !st ? (TH === 'night' ? '#0D111C' : TH === 'sumi' ? '#EEE7D8' : '#F2F2F7') : TH === 'night' ? NIGHT_BG[st.id % 3] : TH === 'sumi' ? ['#EEE7D8', '#E9E1D0', '#E6E4DA'][st.id % 3] : st.bg;
const flowersOf = st => TH === 'sumi' ? SUMI_FLOWERS : st.flowers;
// 1주차 첫 버전 기록을 이어받기
try{ const old = JSON.parse(localStorage.getItem('inkgarden.best') || 'null'); if(old && !save.migrated){ save.ink += 50; save.migrated = true; } }catch(e){}
function persist(){ try{ localStorage.setItem(SAVE_KEY, JSON.stringify(save)); }catch(e){} }

/* ───────── 아이콘 ───────── */
const ICON = {
  tape:'<circle cx="10" cy="12" r="6.5" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="10" cy="12" r="2.5" fill="currentColor"/><path d="M16 12h5v4h-5" fill="currentColor"/>',
  glue:'<path d="M9 3h6v4l2 3v10a1 1 0 01-1 1H8a1 1 0 01-1-1V10l2-3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 14h6" stroke="currentColor" stroke-width="2"/>',
  pen:'<path d="M4 20l4-1 11-11-3-3L5 16l-1 4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M14 6l3 3" stroke="currentColor" stroke-width="2"/>',
  orbit:'<circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="4 3"/><rect x="16" y="9.5" width="6" height="5" rx="1.5" fill="currentColor"/>',
  wave:'<circle cx="12" cy="12" r="3" fill="currentColor"/><circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="10.5" fill="none" stroke="currentColor" stroke-width="1.4" opacity=".5"/>',
  stamp:'<rect x="8" y="3" width="8" height="8" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 11v2h4v-2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="4" y="14" width="16" height="5" rx="1.5" fill="currentColor"/>',
  brush:'<path d="M20 4c-4 1-8 5-10 9l2 2c4-2 8-6 9-10z" fill="currentColor"/><path d="M9 14c-3 0-5 2-5 6 3 0 6-1 6-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  laser:'<path d="M3 21L15 9" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><rect x="14" y="3" width="6" height="9" rx="1.5" transform="rotate(45 17 7.5)" fill="currentColor"/>',
  rain:'<path d="M7 14a4 4 0 010-8 5 5 0 019.6-1A3.5 3.5 0 0117 14H7z" fill="currentColor"/><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  umbrella:'<path d="M3 12a9 9 0 0118 0H3z" fill="currentColor"/><path d="M12 12v6a2 2 0 004 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  plane:'<path d="M3 11l18-7-6 17-3.5-6.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M11.5 14.5L21 4" stroke="currentColor" stroke-width="1.6"/>',
  thorn:'<circle cx="12" cy="12" r="4.2" fill="currentColor"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.5 3.5M15.5 15.5L19 19M19 5l-3.5 3.5M8.5 15.5L5 19" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  shield:'<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z" fill="currentColor"/><circle cx="12" cy="11" r="3.2" fill="#fff" opacity=".85"/>',
  still:'<circle cx="12" cy="12" r="3" fill="currentColor"/><circle cx="12" cy="12" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".6"/>',
  palette:'<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 1.6-2.1-.5-1.3.4-2.4 1.7-2.4H18a3 3 0 0 0 3-3c0-5.5-4-10.5-9-10.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="7.5" cy="11" r="1.4" fill="currentColor"/><circle cx="10.5" cy="7" r="1.4" fill="currentColor"/><circle cx="15" cy="7.5" r="1.4" fill="currentColor"/>',
  hourglass:'<path d="M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  quill:'<path d="M20 3C11 5 6 11 5 19l2 1c2-6 6-10 13-17z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M5 19l-2 2M9 13l4 1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  wing:'<path d="M12 13C9 6 5 4 2 5c1 4 4 8 10 8zM12 13c3-7 7-9 10-8-1 4-4 8-10 8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 13v7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  bookmark:'<path d="M7 3h10v18l-5-4-5 4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  seep:'<path d="M12 3c3 5 6 8 6 11a6 6 0 0 1-12 0c0-3 3-6 6-11z" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="9" cy="20.5" r="1.3" fill="currentColor"/><circle cx="15" cy="21" r="1" fill="currentColor"/>',
  flowb:'<path d="M4 18c3-1 4-6 7-6s3 4 6 3 3-6 3-8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="4" cy="18" r="1.8" fill="currentColor"/>',
  blotter:'<rect x="4" y="8" width="16" height="9" rx="4.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8V4M9 4h6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M8 12.5h8" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2 2"/>',
  loupe:'<circle cx="10" cy="10" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M14.5 14.5L20 20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M7.5 8a3 3 0 0 1 3-2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity=".6"/>',
  spyglass:'<path d="M3 15l11-6 2 4-11 6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M15 8.5l4-2 1.5 3-4 2M8 18l-1 3M10 17l2 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  starch:'<rect x="5" y="4" width="14" height="16" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 9h8M8 13h8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity=".6"/><path d="M17 2l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill="currentColor"/>',
  comb:'<path d="M4 7h16v4H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M6 11v7M9 11v7M12 11v7M15 11v7M18 11v7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  inkwell:'<path d="M7 9h10l1 10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M9 9V6h6v3M7 15h10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  ribbon:'<path d="M12 12c-3-5-8-6-8-2s5 3 8 2c3 1 8 2 8-2s-5-3-8 2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M11 13l-3 7M13 13l3 7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  boat:'<path d="M3 14h18l-3 5H6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 4v10M12 5l6 8h-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  pencase:'<rect x="3.5" y="9" width="17" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M7 9V4.5M11 9V3.5M15 9V5M18 9V6.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M3.5 13h17" stroke="currentColor" stroke-width="1.4"/>',
  shears:'<circle cx="7" cy="17" r="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17" cy="17" r="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.8 15.2L16 4M15.2 15.2L8 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  thimble:'<path d="M7 20V10a5 5 0 0110 0v10z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M5.5 20h13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="10" cy="12" r=".9" fill="currentColor"/><circle cx="14" cy="12" r=".9" fill="currentColor"/><circle cx="12" cy="15" r=".9" fill="currentColor"/>',
  envelope:'<path d="M4 7h16v11H4z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M4 7l8 6 8-6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" opacity=".7"/>',
  sachet:'<path d="M8 9h8l2 11H6z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M9 9c0-2 1-3 3-3s3 1 3 3M12 3v3M10 13c1 1 3 1 4 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity=".65"/>',
  lotus:'<path d="M12 20c-3-2-5-5-5-9 2 1 4 3 5 6 1-3 3-5 5-6 0 4-2 7-5 9z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 17c-1.5-3-1.5-7 0-11 1.5 4 1.5 8 0 11zM4 20h16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity=".65"/>',
  match:'<path d="M12 3c2 3 4 5 4 8a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-7z" fill="currentColor"/><path d="M11 15h2v6h-2z" fill="currentColor" opacity=".6"/>',
  stepst:'<ellipse cx="6" cy="17" rx="3.5" ry="2.2" fill="currentColor" opacity=".35" stroke="currentColor" stroke-width="1.6"/><ellipse cx="12.5" cy="12" rx="3.5" ry="2.2" fill="currentColor" opacity=".35" stroke="currentColor" stroke-width="1.6"/><ellipse cx="18.5" cy="7" rx="3" ry="2" fill="currentColor" opacity=".35" stroke="currentColor" stroke-width="1.6"/>',
  doll:'<circle cx="12" cy="6" r="3" fill="currentColor" opacity=".3" stroke="currentColor" stroke-width="1.8"/><path d="M12 9v7M6 11.5h12M12 16l-3.5 5M12 16l3.5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  label:'<path d="M4 8.5 9.5 3H20v10.5L14.5 19z" fill="currentColor" opacity=".3" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="15.5" cy="7.5" r="1.6" fill="currentColor"/><path d="M9 13.5l3-3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  egg:'<path d="M12 3c3.6 0 6 5.2 6 9.4A6 6 0 0 1 6 12.4C6 8.2 8.4 3 12 3z" fill="currentColor" opacity=".3" stroke="currentColor" stroke-width="1.8"/><path d="M12 9v4l2.5 1.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  setsq:'<path d="M4 20L20 4v16z" fill="currentColor" opacity=".3"/><path d="M4 20L20 4v16z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M14 14h3v3" fill="none" stroke="currentColor" stroke-width="1.4"/>',
  graph:'<rect x="4" y="4" width="16" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16" stroke="currentColor" stroke-width="1.2"/>',
  easel:'<path d="M12 3v3M7 21l5-15 5 15M9 15h6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><rect x="6" y="5" width="12" height="8" rx="1.5" fill="currentColor" opacity=".35"/>',
  mirror:'<ellipse cx="12" cy="9" rx="6" ry="7" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M12 16v5M9 21h6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M9.5 6.5l3-2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity=".6"/>',
  inkstone:'<rect x="4" y="6" width="16" height="13" rx="3" fill="currentColor" opacity=".3"/><rect x="4" y="6" width="16" height="13" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><ellipse cx="12" cy="10.5" rx="5" ry="2.2" fill="currentColor"/><path d="M8 15.5h8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  anchor:'<circle cx="12" cy="5" r="2.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7.2V20M8 11h8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M5 14c0 4 3 6 7 6s7-2 7-6" fill="currentColor" fill-opacity=".3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  kite:'<rect x="6" y="3" width="12" height="14" rx="1" fill="currentColor" opacity=".3"/><rect x="6" y="3" width="12" height="14" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="10" r="2.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 17c-1.5 2 1.5 2.5 0 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  net:'<circle cx="14" cy="9" r="6" fill="currentColor" opacity=".3"/><circle cx="14" cy="9" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10 13L3 21M11 6l6 6M14 3v12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  doormat:'<rect x="3" y="8" width="18" height="10" rx="2" fill="currentColor" opacity=".35"/><path d="M6 11h12M6 15h12M12 3v4M10 5l2 2 2-2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  sketch:'<rect x="4" y="4" width="16" height="17" rx="2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M7 2v4M11 2v4M15 2v4M8 16c2-4 4-4 5-1s3 1 4-3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  carbon:'<rect x="6" y="3" width="12" height="15" rx="1.5" fill="currentColor" opacity=".3"/><rect x="4" y="6" width="12" height="15" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7 11h6M7 15h6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  lastpage:'<path d="M5 4h9l5 5v11H5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M14 4v5h5" fill="currentColor" opacity=".35"/><path d="M8 13h8M8 16.5h5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  paddle:'<circle cx="10" cy="10" r="6.5" fill="currentColor" opacity=".35" stroke="currentColor" stroke-width="1.8"/><path d="M14.5 14.5l5 5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="18.5" cy="5.5" r="2" fill="currentColor"/>',
  spring:'<path d="M5 19c0-3 4-3 4-6s-4-3-4-6 4-3 4-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M12 6h7M12 12h7M12 18h7" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".6"/>',
  quiet:'<circle cx="12" cy="12" r="3" fill="currentColor"/><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 3" opacity=".6"/>',
  aged:'<circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v5l3 2M9 3h6" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>',
  diary:'<path d="M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M9 3v18M12 8h4M12 12h4M12 16h3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity=".65"/>',
  coat:'<path d="M5 18l9-9 3 3-9 9H5z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M14 9l3-5 3 3-5 3M9 6h6M7 3h6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" opacity=".6"/>',
  tack:'<circle cx="12" cy="8" r="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 13v8M8 13h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  crumple:'<path d="M5 6l5-2 4 3 5-1-1 6 2 5-6 2-4-2-5 1 1-6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M10 4l1 6-6 2M14 7l-3 3 4 4M18 12l-7-2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
  dew:'<path d="M12 3c3 5 6 8 6 12a6 6 0 0 1-12 0c0-4 3-7 6-12z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9.5 15a2.5 2.5 0 0 0 2.5 2.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  tally:'<path d="M5 5h14M12 5v14M12 12h5M7 11v8M4 19h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  fresh:'<path d="M6 3h9l4 4v14H6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M15 3v4h4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M10 12l1.2 2.4L14 15l-2.8.6L10 18l-1.2-2.4L6 15l2.8-.6z" fill="currentColor" opacity=".7"/>',
  period:'<circle cx="12" cy="15" r="4" fill="currentColor"/><path d="M5 6h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".5"/>',
  lamp:'<path d="M9 3h6l3 8H6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 11v7M8 21h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M7 14l-2 2M17 14l2 2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  trail:'<ellipse cx="8" cy="15" rx="3" ry="4.5" fill="currentColor"/><ellipse cx="16" cy="8" rx="3" ry="4.5" fill="currentColor"/><circle cx="5" cy="9" r="1.3" fill="currentColor"/><circle cx="13" cy="2.6" r="1.3" fill="currentColor"/>',
  sharpen:'<path d="M4 20l3-7 9-9 4 4-9 9z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M4 20l3-1.2L5.2 17z" fill="currentColor"/><path d="M14 6l4 4" stroke="currentColor" stroke-width="1.6"/>',
  compass:'<circle cx="12" cy="4.5" r="1.8" fill="currentColor"/><path d="M12 6L6.5 20M12 6l5.5 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M4 15.5a9 9 0 0016 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2 2.4"/>',
  bottle:'<path d="M10 3h4v4l3 3v9a2 2 0 01-2 2H9a2 2 0 01-2-2v-9l3-3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M7 14h10v5a2 2 0 01-2 2H9a2 2 0 01-2-2z" fill="currentColor"/>',
  wind:'<path d="M3 8h11a3 3 0 10-3-3M3 12h15a3 3 0 11-3 3M3 16h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  ruler:'<rect x="3" y="8" width="18" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 8v3M11 8v4M15 8v3M19 8v2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  staple:'<path d="M4 9h13a3 3 0 013 3v1H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M4 16h16M7 13v3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  clip:'<path d="M8 7v9a4 4 0 008 0V6a2.5 2.5 0 00-5 0v9a1 1 0 002 0V8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  power:'<path d="M12 3c3 4.5 6 7.6 6 11a6 6 0 01-12 0c0-3.4 3-6.5 6-11z" fill="currentColor"/>',
  heart:'<path d="M12 20s-7-4.3-8.8-8.5C2 8.5 4 5.2 7.2 5.2c1.9 0 3.3 1 4.8 2.8 1.5-1.8 2.9-2.8 4.8-2.8 3.2 0 5.2 3.3 4 6.3C19 15.7 12 20 12 20z" fill="currentColor"/>',
  magnet:'<path d="M6 4v8a6 6 0 0012 0V4h-4v8a2 2 0 01-4 0V4H6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  area:'<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v10M7 12h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  speed:'<path d="M5 12h11M12 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  haste:'<circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 9v4l3 2M9 2h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  luck:'<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z" fill="currentColor"/>',
  growth:'<path d="M12 20V9M7 13l5-5 5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 4h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  reroll:'<path d="M20 11a8 8 0 10-2.3 5.7M20 5v6h-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  revive:'<path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3.3 5 6.8 5c2 0 3.6 1.1 5.2 3 1.6-1.9 3.2-3 5.2-3 3.5 0 5.6 3.6 4.3 6.8C19.5 16.4 12 21 12 21z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 9v6M9 12h6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  chest:'<rect x="3" y="9" width="18" height="11" rx="2.5" fill="#007AFF"/><path d="M3 11.5A5 5 0 018 6.5h8a5 5 0 015 5" fill="#3395FF"/><rect x="10" y="11" width="4" height="5" rx="1" fill="#fff"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  lock:'<rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10.5V8a4 4 0 018 0v2.5" fill="none" stroke="currentColor" stroke-width="2"/>'
};
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k] || ''}</svg>`;

/* ───────── 데이터 ───────── */
const CHARS = [
  {id:'blue',   name:'파랑', title:'만년필 정령', color:'#007AFF', weapon:'pen',   hp:100, speed:1.00, perk:'잉크탄 피해 +10%', desc:'자동으로 잉크탄을 쏴요. 처음 하기 좋아요.', unlock:null},
  {id:'eraser', name:'지우', title:'지우개 정령', color:'#FF2D55', weapon:'orbit', hp:135, speed:0.92, perk:'최대 체력 +35', desc:'몸 주변을 도는 지우개로 버텨요.', unlock:'survive3'},
  {id:'brush',  name:'붓결', title:'붓 정령',     color:'#34C759', weapon:'brush', hp:90,  speed:1.12, perk:'이동 속도 +12%', desc:'바라보는 쪽을 붓으로 크게 쓸어요.', unlock:'kills500'},
  {id:'cloud',  name:'비구름', title:'먹구름 정령', color:'#5E5CE6', weapon:'rain', hp:105, speed:0.98, perk:'비 맞은 얼룩이 더 느려져요', desc:'얼룩 위로 먹구름을 띄워 비를 뿌려요.', unlock:'evolve'},
  {id:'marker', name:'형광', title:'형광펜 정령', color:'#FF9500', weapon:'laser', hp:100, speed:1.00, perk:'쿨타임 -8%', desc:'멀리 뻗는 형광 광선으로 줄을 그어요.', unlock:'clear0'}
];
const STAGES = [
  {id:0, name:'종이 정원', desc:'하얀 종이 위의 첫 정원', bg:'#F2F2F7', grid:'dots', hp:1.0, boss:'king', unlock:null,
   flowers:['#69A5FF','#FF8FA8','#FFD45C','#8FDDA5'], kinds:['blot','drop','big']},
  {id:1, name:'신문지 거리', desc:'잉크를 뱉는 얼룩, 돌진하는 얼룩, 물방울을 낳는 잉크병', bg:'#F5F2EB', grid:'news', hp:1.55, boss:'king', unlock:'clear0',
   flowers:['#FF9F6B','#FFD45C','#69A5FF','#C59BFF'], kinds:['blot','drop','big','spit','dash','pot','eraser','thief','balloon']},
  {id:2, name:'수채화 호수', desc:'번지며 갈라지는 물감, 끈적이를 남기는 달팽이와 여왕', bg:'#EEF4FA', grid:'wash', hp:2.2, boss:'queen', unlock:'clear1',
   flowers:['#69A5FF','#7FE0E0','#C59BFF','#FF8FA8'], kinds:['blot','drop','big','spit','dash','mist','snail','pot','eraser','thief','fuse','twin','split','vortex','mender','leech','shell','trick','balloon','nib','lead','snip','stamp','ripple','prism','boomer','spider','moon','lasso','seeker','mortar','cross','sweep','pinwheel','cone','parasol','checker','tracer','search','tide','pincer','bouncer','tagger','iris','statue','signpost','fence','blinds','tracks','scope','leash','quadrant','gaze','hurdle','drum','carousel','hoop','compass','zigzag','tiptoe','wink','glutton','peekaboo','shade','dare','crowd','flee','loop','bead']},
  {id:3, name:'먹 서재', desc:'붓글씨가 살아 움직이는 한지 서재, 모든 얼룩과 붓을 든 서예가', bg:'#F4EFE4', grid:'hanji', hp:3.0, boss:'scribe', unlock:'clear2',
   flowers:['#E0352B','#B05FD0','#FFB52B','#3A5BD9'], kinds:['blot','drop','big','spit','dash','mist','snail','pot','seal','eraser','thief','fuse','twin','split','vortex','mender','shell','trick','balloon','nib','lead','snip','stamp','ripple','prism','boomer','spider','moon','lasso','seeker','mortar','cross','sweep','pinwheel','cone','parasol','checker','tracer','search','tide','pincer','bouncer','tagger','iris','statue','signpost','fence','blinds','tracks','scope','leash','quadrant','gaze','hurdle','drum','carousel','hoop','compass','zigzag','tiptoe','wink','glutton','peekaboo','shade','dare','crowd','flee','loop','bead']}
];
const RUN_LEN = 600; // 10분 뒤 보스

const WEAPONS = {
  pen:   {name:'잉크탄', evo:'만년필 폭풍', pair:'power', desc:['가장 가까운 얼룩에 잉크탄을 쏴요','한 번에 2발','더 세고 빨라요','한 번에 3발','얼룩을 뚫고 지나가요'], evoDesc:'잉크탄이 얼룩을 따라가며 쏟아져요'},
  orbit: {name:'지우개 고리', evo:'지우개 폭풍', pair:'heart', desc:['몸 주변을 도는 지우개 2개','지우개 +1','더 넓고 세게','지우개 +1','지우개 +1, 더 빠르게'], evoDesc:'큰 지우개 8개가 쉬지 않고 돌아요'},
  wave:  {name:'물결 번짐', evo:'밀물', pair:'magnet', desc:['주기적으로 물결이 퍼져 얼룩을 밀어내요','더 넓게','더 자주','더 세게','두 겹으로 퍼져요'], evoDesc:'큰 물결이 조각까지 끌어와요'},
  stamp: {name:'도장 낙하', evo:'대형 직인', pair:'area', desc:['얼룩 위에 도장이 떨어져요','도장 +1','더 넓게','도장 +1','더 세고 자주'], evoDesc:'거대한 직인이 찍힌 자리에 잉크 웅덩이가 남아요'},
  brush: {name:'붓 휘두르기', evo:'회오리 붓', pair:'speed', desc:['바라보는 쪽을 붓으로 쓸어요','더 길게','뒤쪽도 쓸어요','더 세게','더 넓고 빠르게'], evoDesc:'붓이 온 사방을 휘감아요'},
  laser: {name:'형광 광선', evo:'형광 폭주', pair:'haste', desc:['가까운 얼룩 쪽으로 긴 광선을 그어요','더 굵게','반대쪽에도 한 줄','더 세게','세 줄로 그어요'], evoDesc:'광선 세 줄이 빙글빙글 돌아요'},
  rain:  {name:'먹구름', evo:'장대비', pair:'umbrella', desc:['얼룩 위로 먹구름이 따라가며 비를 뿌려요','더 넓게','먹구름 +1','더 세고 자주','먹구름 +1'], evoDesc:'커다란 먹구름에서 번개가 내리쳐요'},
  tape:  {name:'마스킹 테이프', evo:'끈끈이 미로', pair:'glue', desc:['지나간 자리에 테이프를 붙여 얼룩을 붙잡아요','테이프가 더 오래 남아요','더 넓게','더 세게','테이프 두 줄'], evoDesc:'테이프가 오래 남고, 떨어질 때 톡 터져요'},
  plane: {name:'종이비행기', evo:'종이학 떼', pair:'wind', desc:['접은 종이비행기가 크게 돌며 얼룩을 꿰뚫어요','더 세게','비행기 +1','더 오래 날아요','비행기 +1'], evoDesc:'종이학 네 마리가 쉬지 않고 날며 얼룩을 쪼아요'},
  bottle:{name:'먹물병', evo:'먹물 호수', pair:'sharpen', desc:['얼룩 무리에 먹물병을 던져 깨뜨리고 웅덩이를 남겨요','더 세게','병 +1','웅덩이가 더 넓고 오래가요','병 +1, 더 자주'], evoDesc:'웅덩이가 크게 번져 얼룩을 느리게 하며 계속 지워요'},
  compass:{name:'컴퍼스', evo:'완벽한 원', pair:'trail', desc:['얼룩 무리 한가운데에 바늘을 꽂고 펜 끝으로 커다란 원을 그려요','더 세게','원이 더 커져요','원 +1','더 세고 자주'], evoDesc:'안팎 두 겹 원을 그리고, 원이 닫히면 안쪽 얼룩을 한가운데로 끌어모아요'},
  staple:{name:'스테이플러', evo:'철심 비', pair:'still', desc:['가까운 얼룩 쪽으로 철심 3발을 부채꼴로 박아 잠깐 꼼짝 못 하게 해요','철심 +2','더 오래 묶어요','얼룩 하나를 뚫고 지나가요','더 세고 빠르게'], evoDesc:'철심 9발이 사방으로 쏟아지고 1.2초 묶어요'},
  ruler: {name:'30cm 자', evo:'각도기 쓸기', pair:'lamp', desc:['가까운 얼룩 쪽으로 긴 자를 탁! 내리쳐 한 줄을 모두 때려요','더 길게','더 세게','반대쪽에도 한 번','더 세고 자주'], evoDesc:'네 방향으로 커다란 자를 한꺼번에 내리쳐요'},
  clip:  {name:'종이 클립', evo:'클립 소용돌이', pair:'luck', desc:['던지면 돌아오는 클립','클립 +1','더 멀리','클립 +1','더 세고 빠르게'], evoDesc:'클립이 몸 주변을 휘돌며 돌아와요'}
};
const PASSIVES = {
  power: {name:'진한 잉크', desc:'모든 공격 피해 +12%'},
  heart: {name:'두꺼운 종이', desc:'최대 체력 +20, 조금씩 회복'},
  magnet:{name:'자석 펜촉', desc:'조각을 끄는 거리 +35%'},
  area:  {name:'넓은 붓끝', desc:'공격 범위 +10%'},
  speed: {name:'가벼운 발걸음', desc:'이동 속도 +10%'},
  haste: {name:'빠른 손', desc:'쿨타임 -8%'},
  luck:  {name:'네잎 클로버', desc:'치명타와 상자 운 +'},
  umbrella:{name:'종이 우산', desc:'받는 피해 -8%'},
  glue:  {name:'물풀', desc:'얼룩 이동 속도 -5%'},
  wind:  {name:'순풍', desc:'날아가는 무기 속도 +12%, 이동 속도 +3%'},
  sharpen:{name:'연필깎이', desc:'얼룩을 지우면 가끔 연필밥이 터져 둘레 얼룩도 깎아요 (레벨마다 확률 +5%)'},
  shield:{name:'인주 방패', desc:'몇 초마다 붉은 인주 막이 생겨 한 번 맞는 걸 막고, 둘레 얼룩을 밀쳐 내요 (레벨마다 더 자주)'},
  thorn: {name:'먹물 가시', desc:'맞으면 몸에서 먹물 가시가 터져 둘레 얼룩을 되갚아 밀쳐 내요 (레벨마다 더 넓고 세게, 받은 피해만큼 더 아파요)'},
  still: {name:'고요한 먹', desc:'잠깐 멈춰 서면 발밑에 먹물 샘이 번져 둘레 얼룩을 지우고 체력을 조금 채워요 (레벨마다 넓고 세게)'},
  trail: {name:'먹물 발자국', desc:'대시한 자리에 먹 자국이 남아 밟은 얼룩을 지워요 (레벨마다 피해·크기 +)'},
  palette:{name:'물감 팔레트', desc:'조각을 주울 때마다 팔레트가 차요. 가득 차면 둘레에 무지개 물감 파동이 퍼져 얼룩을 지우고 밀쳐 내요 (레벨마다 빨리 차고 더 세게)'},
  hourglass:{name:'모래시계', desc:'얼룩을 지울 때마다 모래가 쌓여요. 가득 차면 2.5초 동안 모든 얼룩이 절반 속도로 느려져요 (레벨마다 더 빨리 차고 더 오래)'},
  wing:{name:'종이 날개', desc:'체력이 40% 아래면 종이 날개가 펼쳐져 이동 속도 +16%, 대시 대기 -25% (레벨마다 이동 +4%)'},
  bookmark:{name:'빨간 책갈피', desc:'체력이 25% 아래로 떨어지면 책갈피가 끼워져 체력 25%를 채우고 둘레 얼룩을 밀쳐 내요 (90초마다, 레벨마다 더 자주·더 많이)'},
  seep:{name:'스미는 먹', desc:'때릴 때 가끔 먹이 얼룩 속으로 스며들어요. 스민 얼룩은 3초 동안 0.5초마다 조금씩 지워져요 (확률 10%, 레벨마다 확률 +3%·더 아프게)'},
  flowb:{name:'흐르는 붓', desc:'얼룩을 쉬지 않고 이어 지우면 붓에 탄력이 붙어요. 1.2초 안에 이어 지울 때마다 피해 +1% (최대 20%, 레벨마다 최대 +5%)'},
  blotter:{name:'압지', desc:'몇 초마다 둘레로 날아오는 먹물 탄을 한꺼번에 빨아들여요. 빨아들인 탄마다 체력을 조금 채워요 (레벨마다 더 넓고 자주)'},
  quill: {name:'깃털 펜', desc:'대시한 뒤 1.5초 동안 모든 공격 피해 +25% (레벨마다 +8%) · 대시로 파고들어 몰아치는 손을 위한 보조'},
  loupe:{name:'돋보기', desc:'큰 얼룩(정예·보스)에게 주는 피해 +17%, 레벨마다 +7% · 큰 얼룩을 지우면 조각이 하나 더 피어나요'},
  spyglass:{name:'망원경', desc:'멀리(220 넘게) 있는 얼룩에게 주는 피해 +14%, 레벨마다 +6% · 멀리서 지운 얼룩은 가끔 조각을 하나 더 떨어뜨려요'},
  starch:{name:'풀 먹인 종이', desc:'내 체력이 90% 넘게 남아 있으면 모든 공격 피해 +18%, 레벨마다 +6% · 맞지 않고 싸우는 손을 위한 빳빳한 보조'},
  comb:{name:'참빗', desc:'둘레(150 안)에 얼룩이 많을수록 세져요. 한 마리마다 피해 +3%, 레벨마다 +1% (최대 8마리) · 얼룩 떼 한가운데서 빗질하는 손을 위한 보조'},
  boat:{name:'종이배', desc:'달리는 동안 내가 가는 쪽 앞(좌우 45도 안) 얼룩에게 피해 +16%, 레벨마다 +6% · 멈추지 않고 밀고 나가는 손을 위한 보조'},
  inkwell:{name:'가득 찬 잉크병', desc:'필살기 게이지가 가득 찬 동안 모든 공격 피해 +20%, 레벨마다 +6% · 필살기를 아껴 두고 버티는 손을 위한 보조'},
  ribbon:{name:'리본 끈', desc:'바로 전과 다른 무기로 맞힌 얼룩에게 피해 +17%, 레벨마다 +6% · 무기를 번갈아 엮어 때리는 손을 위한 보조'},
  pencase:{name:'꽉 찬 필통', desc:'가진 무기 한 가지마다 모든 공격 피해 +4%, 레벨마다 가지당 +1% · 무기를 여러 갈래로 모으는 손을 위한 보조'},
  shears:{name:'전지가위', desc:'갓 돋은 얼룩(나온 지 4초 안)에게 주는 피해 +18%, 레벨마다 +7% · 얼룩이 자리 잡기 전에 싹둑 자르는 보조'},
  thimble:{name:'은 골무', desc:'바로 곁(110 안)에 붙은 얼룩에게 주는 피해 +20%, 레벨마다 +6% · 얼룩 무리 속으로 파고드는 손을 위한 보조'},
  envelope:{name:'편지 봉투', desc:'레벨이 오를 때마다 8초 동안 축하 편지가 날아와 모든 공격 피해 +24%, 레벨마다 +8% · 조각을 부지런히 모아 자주 레벨을 올리는 손을 위한 보조'},
  sachet:{name:'꽃향 주머니', desc:'필살기 꽃폭풍을 쓴 뒤 6초 동안 꽃향이 남아 모든 공격 피해 +25%, 레벨마다 +8% · 필살기를 아끼지 않고 터뜨려 몰아치는 손을 위한 보조'},
  lotus:{name:'연꽃잎', desc:'맞지 않고 버틴 10초마다 연꽃잎 한 장(최대 5장), 장마다 모든 공격 피해 +4%, 레벨마다 장당 +1% · 맞으면 꽃잎이 모두 져요 · 안 맞고 오래 싸우는 손을 위한 보조'},
  diary:{name:'정원 일기장', desc:'이번 판을 버틴 1분마다 일기 한 장, 장마다 모든 공격 피해 +2%(최대 10장), 레벨마다 장당 +0.5% · 오래 버틸수록 세지는 보조'},
  coat:{name:'덧칠 붓', desc:'같은 얼룩을 때릴 때마다 덧칠이 한 겹씩 쌓여(최대 5겹) 겹마다 피해 +4%, 레벨마다 겹당 +1% · 한 얼룩을 끝까지 칠하는 손을 위한 보조'},
  tack:{name:'압정', desc:'둘레(90 안)에 다른 얼룩이 없는 외톨이 얼룩에게 피해 +18%, 레벨마다 +7% · 떨어져 나온 얼룩부터 콕 찍어 지우는 손을 위한 보조'},
  crumple:{name:'구김 종이', desc:'맞으면 종이가 구겨지며 독이 올라 3초 동안 모든 공격 피해 +25%, 레벨마다 +8% · 맞고 나서 바로 되갚는 손을 위한 보조'},
  dew:{name:'아침 이슬', desc:'조각을 주우면 2초 동안 모든 공격 피해 +20%, 레벨마다 +6% · 주울 때마다 다시 2초 · 조각을 쓸어 담으며 싸우는 손을 위한 보조'},
  tally:{name:'바를 정', desc:'때릴 때마다 正 자를 한 획씩 긋고, 다섯 번째 획마다 그 한 방이 피해 ×1.65(레벨마다 +0.15) · 꾸준히 몰아치는 손을 위한 셈 보조'},
  fresh:{name:'새 종이', desc:'아직 한 번도 안 맞은(체력이 가득한) 얼룩에게 주는 피해 +20%, 레벨마다 +7% · 첫 획 한 번에 지우면 조각이 반짝 피어나요'},
  period:{name:'마침표', desc:'체력이 4분의 1 아래로 남은 얼룩에게 주는 피해 +28%, 레벨마다 +8% · 다 쓴 문장에 콕 찍는 마무리'},
  match:{name:'성냥', desc:'내 체력이 절반 아래로 떨어지면 성냥불이 붙어 모든 공격 피해 +22%, 레벨마다 +6% · 위기에서 더 뜨겁게 맞서는 손을 위해'},
  stepst:{name:'징검돌', desc:'골무보다 멀고 망원경보다 가까운 가운데 거리(110~220)에 있는 얼룩에게 주는 피해 +18%, 레벨마다 +6% · 너무 붙지도 멀지도 않게 한 걸음 사이를 지켜요'},
  doll:{name:'종이 인형', desc:'얼룩의 남은 체력 비율이 내 남은 체력 비율보다 높으면 그 얼룩에게 주는 피해 +20%, 레벨마다 +6% · 다친 몸으로 성한 얼룩에 맞서요'},
  label:{name:'이름표', desc:'바로 전에 지운 얼룩과 같은 종류의 얼룩에게 주는 피해 +24%, 레벨마다 +6% · 같은 얼룩을 줄줄이 지워 나가요'},
  egg:{name:'달걀 타이머', desc:'8초마다 띵! 울리는 마지막 2초 동안 모든 공격 피해 +22%, 레벨마다 +6% · 타이머가 울리는 때에 맞춰 몰아쳐요'},
  setsq:{name:'삼각자', desc:'나와 대각선으로 비스듬히 선(45도 사선 좌우 12도 안) 얼룩에게 주는 피해 +18%, 레벨마다 +6% · 모눈종이의 반대, 사선으로 비켜 서서 지워요'},
  graph:{name:'모눈종이', desc:'나와 가로·세로로 반듯하게 줄을 선(좌우·위아래 12도 안) 얼룩에게 주는 피해 +18%, 레벨마다 +6% · 모눈 칸 따라 반듯하게 몰아 세워 지워요'},
  easel:{name:'이젤', desc:'멈춰 선 얼룩(예고하느라 서 있거나 안 움직이는 얼룩)에게 주는 피해 +20%, 레벨마다 +6% · 가만히 선 모델은 그리기 쉬워요'},
  mirror:{name:'손거울', desc:'내가 보는 쪽 반대편(뒤쪽 좌우 45도 안) 얼룩에게 주는 피해 +20%, 레벨마다 +6% · 등 뒤로 몰래 다가오는 얼룩을 거울로 비춰 봐요'},
  kite:{name:'방패연', desc:'멈추지 않고 2초 넘게 달리면 연이 바람을 타 모든 공격 피해 +18%, 레벨마다 +6% · 멈추면 연이 내려앉아요 · 쉬지 않고 정원을 누비는 손을 위한 보조'},
  inkstone:{name:'벼루', desc:'대시하지 않고 버틴 시간만큼 먹이 갈려 모든 공격 피해가 늘어요. 6초면 가득 차 +20%, 레벨마다 +6% · 대시하면 먹이 처음부터 · 깃털 펜의 반대, 차분히 버티는 손을 위한 보조'},
  anchor:{name:'작은 닻', desc:'1초 넘게 멈춰 서 있으면 닻이 내려 모든 공격 피해 +20%, 레벨마다 +6% · 움직이면 닻이 올라가요 · 자리를 지키고 버티는 손을 위한 보조'},
  net:{name:'잠자리채', desc:'나에게서 달아나는 얼룩(멀어지는 쪽 좌우 45도 안으로 움직이는)에게 주는 피해 +20%, 레벨마다 +6% · 도망가는 얼룩을 휙 낚아채요'},
  doormat:{name:'현관 매트', desc:'나에게 다가오는 얼룩(이쪽으로 달려오는 좌우 45도 안)에게 주는 피해 +20%, 레벨마다 +6% · 어서 오세요, 문 앞에서 맞이해요'},
  sketch:{name:'스케치북', desc:'이번 판에 지운 얼룩 종류 하나마다 모든 공격 피해 +2%(최대 10종), 레벨마다 종류당 +0.5% · 처음 보는 얼룩을 지우면 스케치북에 한 장 그려요'},
  carbon:{name:'먹지', desc:'그 얼룩을 바로 전에 때린 무기와 같은 무기로 또 맞히면 피해 +20%, 레벨마다 +6% · 한 무기로 같은 자리를 꾹꾹 눌러 베껴요'},
  lastpage:{name:'마지막 장', desc:'경험치 막대가 4분의 3 넘게 찼을 때(레벨업 직전) 모든 공격 피해 +20%, 레벨마다 +6% · 다음 장을 넘기기 직전의 두근거림'},
  paddle:{name:'탁구채', desc:'방금 맞고 뒤로 밀려나는(튕겨 가는) 얼룩에게 주는 피해 +20%, 레벨마다 +6% · 밀쳐 낸 얼룩을 곧장 한 번 더'},
  spring:{name:'용수철 공책', desc:'대시한 뒤 1.2초 동안 모든 공격 피해 +20%, 레벨마다 +6% · 휙 파고들자마자 몰아쳐요(벼루의 반대)'},
  quiet:{name:'조용한 책상', desc:'내 둘레(260 안)에 얼룩이 둘 넘지 않으면 모든 공격 피해 +20%, 레벨마다 +6% · 몰려오기 전에 한 놈씩 정리해요(참빗의 반대)'},
  aged:{name:'묵은 먹', desc:'나온 지 12초 넘게 버틴 묵은 얼룩에게 주는 피해 +18%, 레벨마다 +6% · 오래 남은 얼룩부터 걷어 내요(전지가위의 반대)'},
  lamp:  {name:'스탠드 불빛', desc:'가까이 비춘 얼룩이 받는 피해 +10%, 레벨마다 +6% · 불빛 안에서 지운 얼룩은 조각을 조금 더 떨어뜨려요'},
};
const MAX_W = 5, MAX_P = 5, SLOTS_W = 4, SLOTS_P = 4;

const SHOP = [
  {id:'power',  name:'잉크 농도',   desc:'피해 +5%', max:5, base:60, icon:'power'},
  {id:'hp',     name:'종이 두께',   desc:'최대 체력 +10%', max:5, base:60, icon:'heart'},
  {id:'speed',  name:'발걸음',      desc:'이동 속도 +4%', max:5, base:50, icon:'speed'},
  {id:'magnet', name:'자석',        desc:'끄는 거리 +10%', max:5, base:40, icon:'magnet'},
  {id:'growth', name:'성장',        desc:'경험치 +6%', max:5, base:70, icon:'growth'},
  {id:'luck',   name:'행운',        desc:'치명타·상자 운 +', max:3, base:90, icon:'luck'},
  {id:'reroll', name:'다시 고르기', desc:'판마다 +1회', max:3, base:120, icon:'reroll'},
  {id:'revive', name:'두 번째 기회', desc:'쓰러지면 한 번 부활', max:1, base:500, icon:'revive'}
];
const shopCost = (it, l) => Math.round(it.base * Math.pow(1.7, l));

const ACH = [
  {id:'first',    name:'첫 정원',          desc:'게임을 한 판 끝내요', ink:20},
  {id:'survive3', name:'3분의 정원사',      desc:'한 판에서 3분 버텨요', ink:40, reward:'지우 해금'},
  {id:'kills500', name:'잉크 청소부',       desc:'누적 500마리 처치', ink:50, reward:'붓결 해금'},
  {id:'evolve',   name:'첫 진화',          desc:'무기를 진화시켜요', ink:60, reward:'비구름 해금'},
  {id:'storm',    name:'장대비',            desc:'먹구름을 장대비로 진화시켜요', ink:80},
  {id:'maze',     name:'끈끈이 미로',       desc:'마스킹 테이프를 끈끈이 미로로 진화시켜요', ink:80},
  {id:'lv25',     name:'무르익은 정령',     desc:'한 판에서 레벨 25', ink:60},
  {id:'run1000',  name:'천 송이 꽃',        desc:'한 판에서 1000마리 처치', ink:80},
  {id:'nohit',    name:'잉크 한 점 없이',   desc:'2분 동안 한 번도 안 맞아요', ink:60},
  {id:'clear0',   name:'종이 정원 되찾기',  desc:'종이 정원 보스를 물리쳐요', ink:150, reward:'형광, 신문지 거리 해금'},
  {id:'clear1',   name:'신문지 거리 되찾기', desc:'신문지 거리 보스를 물리쳐요', ink:220, reward:'수채화 호수 해금'},
  {id:'clear2',   name:'수채화 호수 되찾기', desc:'여왕을 물리쳐요', ink:320, reward:'먹 서재 해금'},
  {id:'clear3',   name:'먹 서재 되찾기', desc:'먹 서재의 서예가를 물리쳐요', ink:450},
  {id:'stroke30', name:'획 사이로',        desc:'서예가의 붓 획을 누적 30번 피해요', ink:80},
  {id:'flawless', name:'일필휘지 견디기',  desc:'서예가의 일필휘지를 한 획도 안 맞고 넘겨요', ink:120},
  {id:'allchar',  name:'정령 친구들',       desc:'정령 4명을 모두 만나요', ink:100},
  {id:'rich',     name:'잉크 부자',         desc:'잉크 방울 2000개 모으기(누적)', ink:100},
  {id:'endless',  name:'끝없는 정원',       desc:'끝없는 정원 방식 열기', ink:30},
  {id:'endless20',name:'스무 해의 정원',    desc:'끝없는 정원에서 20분 버티기', ink:200},
  {id:'endless40',name:'영원한 정원사',     desc:'끝없는 정원에서 40분 버티기', ink:500},
  {id:'score50k', name:'오만 점',           desc:'한 판에서 5만 점', ink:80},
  {id:'score200k',name:'이십만 점',         desc:'한 판에서 20만 점', ink:250},
  {id:'evolve3',  name:'세 갈래 진화',      desc:'한 판에서 무기 3개 진화', ink:120},
  {id:'chest20',  name:'보물 사냥꾼',       desc:'상자 누적 20개 열기', ink:80},
  {id:'boss5',    name:'군주 사냥',         desc:'보스 누적 5번 물리치기', ink:150},
  {id:'c_blue',   name:'파랑의 정원',       desc:'파랑으로 보스 물리치기', ink:60},
  {id:'c_eraser', name:'지우의 정원',       desc:'지우로 보스 물리치기', ink:80},
  {id:'c_brush',  name:'붓결의 정원',       desc:'붓결로 보스 물리치기', ink:80},
  {id:'c_marker', name:'형광의 정원',       desc:'형광으로 보스 물리치기', ink:80},
  {id:'shopmax',  name:'단골손님',          desc:'상점 항목 하나를 최대로', ink:60},
  {id:'kills10k', name:'만 송이 정원',      desc:'누적 1만 마리 처치', ink:300},
  {id:'seal20',   name:'낙관 피하기',      desc:'낙관 도장이 찍는 자리를 누적 20번 피해요', ink:60},
  {id:'pot20',    name:'잉크병 마개 따기', desc:'잉크병 얼룩을 누적 20개 깨요', ink:60},
  {id:'plane500', name:'종이 하늘',       desc:'종이비행기·종이학으로 얼룩을 누적 500번 맞혀요', ink:80},
  {id:'crane',    name:'천 마리 종이학',   desc:'종이비행기를 종이학 떼로 진화시켜요', ink:80},
  {id:'eraser15', name:'지우개 줍기',      desc:'지우개 얼룩을 누적 15마리 잡아요', ink:40},
  {id:'eraserClean', name:'꽃 한 송이도 못 줘', desc:'꽃을 먹기 전에 지우개 얼룩을 누적 8마리 잡아요', ink:50},
  {id:'awaken20', name:'정령 각성',       desc:'네 번째마다 오는 각성 기술을 누적 20번 써요', ink:60},
  {id:'fuse40', name:'불꽃놀이', desc:'먹물 폭죽 폭발로 얼룩을 누적 40마리 날려요', ink:60},
  {id:'fuseChain', name:'연쇄 폭죽', desc:'먹물 폭죽 한 번으로 얼룩 5마리를 한꺼번에 날려요', ink:60},
  {id:'thief5',   name:'자루 되찾기',     desc:'조각을 8개 넘게 담은 조각 도둑을 누적 5마리 잡아요', ink:60},
  {id:'shield30', name:'붉은 인주', desc:'인주 방패로 공격을 누적 30번 막기'},
  {id:'shell12', name:'거북 사냥', desc:'먹 등딱지 거북을 누적 12마리 지우기'},
  {id:'shellBack60', name:'뒤로 돌아가기', desc:'먹 등딱지 거북의 등 뒤를 누적 60번 때리기'},
  {id:'period600', name:'또박또박 마무리', desc:'마침표로 거의 지워진 얼룩을 누적 600번 때려요', ink:60},
  {id:'periodKill', name:'문장 끝', desc:'한 판에 마침표로 얼룩 150마리를 마무리해요', ink:80},
  {id:'loupe300', name:'자세히 들여다보기', desc:'돋보기로 정예·보스 얼룩을 누적 300번 때려요', ink:60},
  {id:'loupeKill', name:'큰 얼룩 사냥꾼', desc:'돋보기로 정예·보스 얼룩을 누적 25마리 지워요', ink:80},
  {id:'spy800', name:'먼 곳까지 또렷이', desc:'망원경으로 멀리 있는 얼룩을 누적 800번 때려요', ink:60},
  {id:'starch800', name:'빳빳하게', desc:'풀 먹인 종이로 누적 800번 때려요', ink:60},
  {id:'starchKill', name:'구김 없는 판', desc:'한 판에 풀 먹인 종이로 얼룩 200마리를 지워요', ink:80},
  {id:'comb600', name:'촘촘한 빗질', desc:'참빗이 6마리 이상 둘러싸인 채 누적 600번 때려요', ink:60},
  {id:'combKill', name:'한가운데서', desc:'한 판에 참빗이 8마리 꽉 찬 채 얼룩 80마리를 지워요', ink:80},
  {id:'crumple400', name:'구겨져도 꿋꿋', desc:'구김 종이가 켜진 채 누적 400번 때려요', ink:60},
  {id:'boat500', name:'순풍에 돛 단 배', desc:'종이배로 앞쪽 얼룩을 누적 500번 때려요', ink:60},
  {id:'inkwell500', name:'넘칠 듯 말 듯', desc:'가득 찬 잉크병으로 게이지가 가득 찬 채 얼룩을 누적 500번 때려요', ink:60},
  {id:'inkwellKill', name:'한 방울도 안 흘려', desc:'가득 찬 잉크병으로 얼룩을 누적 150마리 지워요', ink:80},
  {id:'ribbon500', name:'고운 매듭', desc:'리본 끈으로 다른 무기를 번갈아 얼룩을 누적 500번 때려요', ink:60},
  {id:'ribbonKill', name:'선물 포장 끝', desc:'리본 끈으로 얼룩을 누적 150마리 지워요', ink:80},
  {id:'boatKill', name:'뱃길 내기', desc:'종이배로 앞쪽 얼룩을 누적 150마리 지워요', ink:80},
  {id:'tack500', name:'콕 찍기', desc:'압정으로 외톨이 얼룩을 누적 500번 때려요', ink:60},
  {id:'coat500', name:'다섯 번 덧칠', desc:'덧칠 붓으로 5겹 쌓인 얼룩을 누적 500번 때려요', ink:60},
  {id:'pencase500', name:'필통 가득', desc:'꽉 찬 필통으로 무기 4가지 이상 든 채 누적 500번 때려요'},
  {id:'pencaseKill', name:'연장 총동원', desc:'꽉 찬 필통으로 무기 4가지 이상 든 채 얼룩을 누적 150마리 지워요'},
  {id:'shears500', name:'새순 다듬기', desc:'전지가위로 갓 돋은 얼룩을 누적 500번 때려요'},
  {id:'shearsKill', name:'싹부터 싹둑', desc:'전지가위로 갓 돋은 얼룩을 누적 150마리 지워요'},
  {id:'thimble500', name:'바늘 끝 버티기', desc:'은 골무로 바로 곁 얼룩을 누적 500번 때려요'},
  {id:'thimbleKill', name:'코앞 정리', desc:'은 골무로 바로 곁 얼룩을 누적 150마리 지워요'},
  {id:'envelope400', name:'축하 편지 더미', desc:'편지 봉투가 켜진 채 누적 400번 때려요'},
  {id:'envelopeKill', name:'답장은 먹물로', desc:'편지 봉투가 켜진 채 얼룩을 누적 150마리 지워요'},
  {id:'sachet400', name:'꽃향 가득', desc:'꽃향 주머니가 켜진 채 누적 400번 때려요'},
  {id:'sachetKill', name:'향기로운 정원', desc:'꽃향 주머니가 켜진 채 얼룩을 누적 150마리 지워요'},
  {id:'lotus500', name:'다섯 장 연꽃', desc:'연꽃잎 5장을 다 피운 채 누적 500번 때려요', ink:60},
  {id:'lotusKill', name:'연못의 정원사', desc:'연꽃잎 5장을 다 피운 채 얼룩을 누적 150마리 지워요', ink:80},
  {id:'match500', name:'꺼지지 않는 불', desc:'성냥불이 붙은 채 누적 500번 때려요'},
  {id:'matchKill', name:'불씨 정리', desc:'성냥불이 붙은 채 얼룩을 누적 150마리 지워요'},
  {id:'doll500', name:'작아도 맞선다', desc:'종이 인형이 힘을 낼 때 얼룩을 누적 500번 때려요', ink:60},
  {id:'dollKill', name:'종이 인형의 용기', desc:'종이 인형이 힘을 낼 때 얼룩을 누적 150마리 지워요', ink:80},
  {id:'label500', name:'같은 이름, 또 만났네', desc:'이름표가 맞는 얼룩을 누적 500번 때려요', ink:60},
  {id:'labelKill', name:'이름표 정리 끝', desc:'이름표가 맞는 얼룩을 누적 150마리 지워요', ink:80},
  {id:'egg500', name:'띵! 지금이야', desc:'달걀 타이머가 울리는 동안 얼룩을 누적 500번 때려요', ink:60},
  {id:'eggKill', name:'잘 익은 타이밍', desc:'달걀 타이머가 울리는 동안 얼룩을 누적 150마리 지워요', ink:80},
  {id:'stepst500', name:'한 걸음 사이', desc:'징검돌로 가운데 거리의 얼룩을 누적 500번 때려요', ink:60},
  {id:'stepstKill', name:'징검다리 건너기', desc:'징검돌로 가운데 거리의 얼룩을 누적 150마리 지워요', ink:80},
  {id:'setsq500', name:'비스듬한 눈금', desc:'삼각자로 대각선에 선 얼룩을 누적 500번 때려요', ink:60},
  {id:'setsqKill', name:'사선 정리', desc:'삼각자로 대각선에 선 얼룩을 누적 150마리 지워요', ink:80},
  {id:'graph500', name:'반듯한 모눈', desc:'모눈종이로 가로·세로 줄 선 얼룩을 누적 500번 때려요'},
  {id:'graphKill', name:'칸칸이 정리', desc:'모눈종이로 가로·세로 줄 선 얼룩을 누적 150마리 지워요'},
  {id:'mirror500', name:'뒤통수에도 눈', desc:'손거울로 등 뒤 얼룩을 누적 500번 때려요'},
  {id:'mirrorKill', name:'거울 속 대청소', desc:'손거울로 등 뒤 얼룩을 누적 150마리 지워요'},
  {id:'easel500', name:'정물화', desc:'이젤로 멈춰 선 얼룩을 누적 500번 때려요'},
  {id:'easelKill', name:'붓을 놓을 때', desc:'이젤로 멈춰 선 얼룩을 누적 150마리 지워요'},
  {id:'kite500', name:'연이 높이 떴어요', desc:'방패연이 바람을 탄 채 얼룩을 누적 500번 때려요', ink:60},
  {id:'inkstone500', name:'먹을 다 갈았어요', desc:'벼루가 가득 찬 채 얼룩을 누적 500번 때려요', ink:60},
  {id:'inkstoneKill', name:'진한 먹 한 획', desc:'벼루가 가득 찬 채 얼룩을 누적 150마리 지워요', ink:80},
  {id:'anchor500', name:'닻을 단단히', desc:'작은 닻을 내린 채 얼룩을 누적 500번 때려요', ink:60},
  {id:'anchorKill', name:'한 자리 지킴이', desc:'작은 닻을 내린 채 얼룩을 누적 150마리 지워요', ink:80},
  {id:'kiteKill', name:'연줄 끊김 없이', desc:'방패연이 바람을 탄 채 얼룩을 누적 150마리 지워요', ink:80},
  {id:'net500', name:'휙 낚아채기', desc:'잠자리채로 달아나는 얼룩을 누적 500번 때려요'},
  {id:'netKill', name:'채집 상자 가득', desc:'잠자리채로 달아나는 얼룩을 누적 150마리 지워요'},
  {id:'doormat500', name:'어서 오세요', desc:'현관 매트로 다가오는 얼룩을 누적 500번 때려요'},
  {id:'doormatKill', name:'문 앞 손님맞이', desc:'현관 매트로 다가오는 얼룩을 누적 150마리 지워요'},
  {id:'sketch500', name:'여섯 장 스케치', desc:'스케치북에 얼룩 6종 넘게 그린 채 누적 500번 때려요', ink:60},
  {id:'sketchKill', name:'정원 도감 완성', desc:'스케치북 10종을 꽉 채운 채 얼룩을 누적 150마리 지워요', ink:80},
  {id:'carbon500', name:'눌러 쓴 자국', desc:'먹지로 같은 무기를 거듭 맞혀 얼룩을 누적 500번 때려요', ink:60},
  {id:'carbonKill', name:'베껴 쓴 정원', desc:'먹지로 얼룩을 누적 150마리 지워요', ink:80},
  {id:'page500', name:'책장 넘기기 직전', desc:'마지막 장이 펼쳐진 채 얼룩을 누적 500번 때려요', ink:60},
  {id:'pageKill', name:'다음 장으로', desc:'마지막 장이 펼쳐진 채 얼룩을 누적 150마리 지워요', ink:80},
  {id:'paddle500', name:'핑퐁 랠리', desc:'탁구채로 밀려나는 얼룩을 누적 500번 때려요', ink:60},
  {id:'paddleKill', name:'스매시!', desc:'탁구채로 밀려나는 얼룩을 누적 150마리 지워요', ink:80},
  {id:'spring500', name:'통통 튀는 붓', desc:'용수철 공책이 튀는 동안 얼룩을 누적 500번 때려요', ink:60},
  {id:'springKill', name:'튀어 올라 한 획', desc:'용수철 공책이 튀는 동안 얼룩을 누적 150마리 지워요', ink:80},
  {id:'quiet500', name:'고요 속의 붓질', desc:'조용한 책상이 고요한 동안 얼룩을 누적 500번 때려요', ink:60},
  {id:'quietKill', name:'소리 없이 한 획', desc:'조용한 책상이 고요한 동안 얼룩을 누적 150마리 지워요', ink:80},
  {id:'aged500', name:'묵은 때 벗기기', desc:'묵은 먹으로 오래 버틴 얼룩을 누적 500번 때려요', ink:60},
  {id:'agedKill', name:'해묵은 얼룩 정리', desc:'묵은 먹으로 오래 버틴 얼룩을 누적 150마리 지워요', ink:80},
  {id:'diary500', name:'다섯 장째 일기', desc:'정원 일기장이 5장 넘게 쌓인 채 누적 500번 때려요', ink:60},
  {id:'diaryKill', name:'일기장 가득', desc:'정원 일기장 10장을 꽉 채운 채 얼룩을 누적 150마리 지워요', ink:80},
  {id:'coatKill', name:'꼼꼼한 마무리', desc:'덧칠 붓 5겹 얼룩을 누적 150마리 지워요', ink:80},
  {id:'tackKill', name:'외톨이 정리', desc:'압정으로 외톨이 얼룩을 누적 150마리 지워요', ink:80},
  {id:'crumpleKill', name:'구김 반격', desc:'한 판에 구김 종이가 켜진 채 얼룩 50마리를 지워요', ink:80},
  {id:'dew500', name:'이슬 맺힌 붓', desc:'아침 이슬이 켜진 채 누적 500번 때려요', ink:60},
  {id:'dewKill', name:'이슬 머금은 정원', desc:'한 판에 아침 이슬이 켜진 채 얼룩 120마리를 지워요', ink:80},
  {id:'tally300', name:'正正正', desc:'바를 정 다섯째 획으로 누적 300번 때려요', ink:60},
  {id:'tallyKill', name:'획 하나로 끝', desc:'바를 정 다섯째 획으로 얼룩을 누적 100마리 지워요', ink:80},
  {id:'fresh500', name:'첫 획의 힘', desc:'새 종이로 체력이 가득한 얼룩을 누적 500번 때려요', ink:60},
  {id:'freshKill', name:'한 획에 끝', desc:'새 종이로 체력이 가득한 얼룩을 한 방에 누적 150마리 지워요', ink:80},
  {id:'spyKill', name:'저 멀리 대청소', desc:'한 판에 망원경으로 멀리 있는 얼룩 100마리를 지워요', ink:80},
  {id:'lamp1500', name:'밤샘 작업등', desc:'스탠드 불빛 안의 얼룩을 누적 1500번 때려요', ink:60},
  {id:'lampKill', name:'불빛 아래 대청소', desc:'한 판에 스탠드 불빛 안에서 얼룩 150마리를 지워요', ink:80},
  {id:'quill500', name:'깃펜 돌격대', desc:'깃털 펜이 켜진 채 누적 500번 때려요', ink:60},
  {id:'quillKill', name:'한 획에 몰아치기', desc:'한 판에 깃털 펜이 켜진 채 얼룩 60마리를 지워요', ink:80},
  {id:'palette40', name:'무지개 화가', desc:'물감 팔레트 파동을 누적 40번 퍼뜨려요', ink:60},
  {id:'seep300', name:'번지는 먹물', desc:'스미는 먹으로 얼룩을 누적 300번 조금씩 지워요', ink:60},
  {id:'seepKill60', name:'스며 지우기', desc:'스미는 먹의 마지막 한 방울로 얼룩을 누적 60마리 지워요', ink:80},
  {id:'flowPeak10', name:'멈추지 않는 붓', desc:'흐르는 붓으로 50번 이어 지우기를 누적 10번 해요', ink:60},
  {id:'flow150', name:'한 호흡 150', desc:'흐르는 붓으로 한 번에 150번 이어 지워요', ink:80},
  {id:'hourglass30', name:'모래 시간', desc:'모래시계로 얼룩을 누적 30번 느리게 해요', ink:60},
  {id:'hgKills300', name:'느린 세상의 붓', desc:'모래시계로 느려진 동안 얼룩을 누적 300마리 지워요', ink:80},
  {id:'wing50', name:'종이 비행', desc:'종이 날개가 펼쳐진 채 대시를 누적 50번 해요', ink:60},
  {id:'wing60', name:'벼랑 끝 날갯짓', desc:'한 판에 종이 날개를 펼친 채 60초 동안 날아다녀요', ink:80},
  {id:'bookmark5', name:'읽던 곳 기억하기', desc:'빨간 책갈피로 위기를 누적 5번 버텨요', ink:60},
  {id:'bookmark3', name:'세 번 끼운 책갈피', desc:'한 판에 빨간 책갈피로 3번 버텨요', ink:80},
  {id:'blot100', name:'잉크 한 방울도 안 남게', desc:'압지로 먹물 탄을 누적 100발 빨아들여요', ink:60},
  {id:'blotBig', name:'한 장 가득', desc:'압지 한 번에 먹물 탄 6발 이상 빨아들여요', ink:80},
  {id:'palBig', name:'한 폭의 그림', desc:'물감 팔레트 파동 한 번에 얼룩 12마리 이상 맞히기', ink:80},
  {id:'still200', name:'고요한 마음', desc:'고요한 먹 샘으로 얼룩을 누적 200번 지우기'},
  {id:'stillHeal', name:'움직이지 않는 산', desc:'한 판에 고요한 먹으로 체력 30 채우기'},
  {id:'thorn150', name:'먹물 가시', desc:'먹물 가시로 얼룩을 누적 150번 되갚기'},
  {id:'thornBig', name:'고슴도치', desc:'먹물 가시 한 번에 얼룩 8마리 이상 맞히기'},
  {id:'trail300', name:'먹물 발자국', desc:'먹물 발자국으로 얼룩을 누적 300번 맞히기'},
  {id:'split60',  name:'갈래갈래', desc:'갈래 먹방울 조각을 누적 60개 지우기'},
  {id:'balloon15', name:'풍선 터뜨리기', desc:'먹물 풍선을 누적 15개 터뜨리기'},
  {id:'balloonFar', name:'멀찍이서 펑', desc:'먹물 풍선을 멀리서 누적 20개 터뜨리기'},
  {id:'leadDodge25', name:'두더지 잡기 놀이', desc:'흑연 두더지가 솟아오르는 자리를 누적 25번 피하기'},
  {id:'lead15', name:'연필심 부러뜨리기', desc:'흑연 두더지를 누적 15마리 지우기'},
  {id:'boomer12', name:'부메랑 압수', desc:'부메랑 얼룩을 누적 12마리 지우기', ink:60},
  {id:'spider12', name:'거미줄 청소', desc:'먹실 거미를 누적 12마리 지우기', ink:60},
  {id:'spiderCut15', name:'싹둑 대시', desc:'먹실에 묶인 채 대시로 실을 누적 15번 끊기', ink:60},
  {id:'seeker12', name:'발사대 철거', desc:'유도탄 얼룩을 누적 12마리 지우기', ink:60},
  {id:'seekDodge20', name:'꼬리 떼기', desc:'유도 먹물탄을 대시로 따돌리거나 끝까지 피해 누적 20번 넘겨요', ink:60},
  {id:'pinwheel12', name:'바람개비 접기', desc:'바람개비 얼룩을 누적 12마리 지우기', ink:60},
  {id:'pinDodge20', name:'빙글빙글 사이로', desc:'바람개비 얼룩의 나선 먹물탄을 하나도 안 맞고 누적 20번 견뎌요', ink:60},
  {id:'sweep12', name:'붓대 꺾기', desc:'휘두름 얼룩을 누적 12마리 지우기', ink:60},
  {id:'sweepDodge20', name:'붓질 밖으로', desc:'휘두름 얼룩의 먹선을 안 맞고 누적 20번 피해요', ink:60},
  {id:'tide12', name:'물때 지난 바다', desc:'밀물 얼룩을 누적 12마리 지우기', ink:60},
  {id:'scope12', name:'조준경 깨기', desc:'조준경 얼룩을 누적 12마리 지우기', ink:60},
  {id:'quadrant12', name:'네 칸 정리', desc:'사분면 얼룩을 누적 12마리 지우기', ink:60},
  {id:'quadrantSafe20', name:'안전한 한 칸', desc:'사분면 얼룩이 터질 때 초록 칸에 들어가 누적 20번 피하기', ink:80},
  {id:'hurdle12', name:'허들 치우기', desc:'허들 얼룩을 누적 12마리 지우기'},
  {id:'hurdleJump20', name:'가볍게 넘기', desc:'허들 얼룩이 세운 허들을 대시로 누적 20번 넘기'},
  {id:'peekaboo12', name:'숨바꼭질 끝', desc:'숨바꼭질 얼룩을 누적 12마리 지우기'},
  {id:'bead12', name:'구슬 꿰기', desc:'구슬 얼룩을 누적 12마리 지우기'},
  {id:'beadGrab20', name:'구슬 줍기 명수', desc:'구슬 얼룩이 "주워 와!" 할 때 굴러간 구슬 하나를 밟아 누적 20번 버티기'},
  {id:'loop12', name:'빙글빙글 풀기', desc:'맴돌이 얼룩을 누적 12마리 지우기'},
  {id:'loopRun20', name:'한 바퀴 휘이', desc:'맴돌이 얼룩이 "돌아 봐!" 할 때 얼룩 둘레를 빙 돌아 누적 20번 버티기'},
  {id:'flee12', name:'술래 잡기', desc:'술래 얼룩을 누적 12마리 지우기'},
  {id:'fleeRun20', name:'걸음아 날 살려라', desc:'술래 얼룩이 "잡는다!" 할 때 얼룩에게서 달아나 누적 20번 버티기'},
  {id:'crowd12', name:'인파 흩기', desc:'인파 얼룩을 누적 12마리 지우기'},
  {id:'crowdHide20', name:'군중 속의 붓', desc:'인파 얼룩이 "찾았다!" 할 때 다른 얼룩 바로 곁에 섞여 누적 20번 숨기'},
  {id:'dare12', name:'맞불 끄기', desc:'맞불 얼룩을 누적 12마리 지우기'},
  {id:'dareCharge20', name:'겁 없는 붓', desc:'맞불 얼룩이 "덤벼!" 할 때 얼룩 쪽으로 달려들어 누적 20번 버티기'},
  {id:'shade12', name:'해 가리개 걷기', desc:'그늘 얼룩을 누적 12마리 지우기'},
  {id:'shadeHide20', name:'그늘 속 낮잠', desc:'그늘 얼룩이 "그늘로!" 할 때 얼룩 등 뒤 그늘에 들어가 누적 20번 피하기'},
  {id:'peekabooHide20', name:'꼭꼭 숨어라', desc:'숨바꼭질 얼룩이 "숨어!" 할 때 다른 얼룩 뒤로 숨어 누적 20번 피하기'},
  {id:'glutton12', name:'배불리 먹이기', desc:'먹보 얼룩을 누적 12마리 지우기'},
  {id:'gluttonFed20', name:'한 그릇 뚝딱', desc:'먹보 얼룩이 "배고파!" 할 때 제때 다른 얼룩을 지워 누적 20번 달래기'},
  {id:'wink12', name:'윙크 받아 주기', desc:'윙크 얼룩을 누적 12마리 지우기'},
  {id:'winkMeet20', name:'눈 맞춤 답장', desc:'윙크 얼룩이 "나를 봐!" 할 때 제때 그쪽을 바라봐 누적 20번 버티기'},
  {id:'tiptoe12', name:'발끝 얼룩 재우기', desc:'발끝 얼룩을 누적 12마리 지우기'},
  {id:'tiptoeQuiet20', name:'살금살금', desc:'발끝 얼룩이 "살금살금…" 할 때 대시를 참고 누적 20번 버티기'},
  {id:'zigzag12', name:'흔들기 멈추기', desc:'갈지자 얼룩을 누적 12마리 지우기'},
  {id:'zigzagSway20', name:'갈지자 걸음', desc:'갈지자 얼룩 앞에서 제때 좌우로 흔들어 누적 20번 피하기'},
  {id:'compass12', name:'바늘 멈추기', desc:'나침반 얼룩을 누적 12마리 지우기'},
  {id:'compassGo20', name:'바늘 따라 걷기', desc:'나침반 얼룩이 가리킨 쪽으로 제때 걸어 누적 20번 피하기'},
  {id:'hoop12', name:'후프 내려놓기', desc:'훌라후프 얼룩을 누적 12마리 지우기'},
  {id:'hoopIn20', name:'후프 속으로 쏙', desc:'훌라후프 얼룩이 "후프 안으로!" 할 때 후프 띠 위에 서서 누적 20번 피하기'},
  {id:'carousel12', name:'목마 멈추기', desc:'회전목마 얼룩을 누적 12마리 지우기'},
  {id:'carouselRide20', name:'한 바퀴 빙글', desc:'회전목마 얼룩이 "돌아!" 할 때 둘레를 크게 돌아 누적 20번 피하기'},
  {id:'drum12', name:'북 찢기', desc:'북 얼룩을 누적 12마리 지우기'},
  {id:'drumBeat20', name:'먼저 두드리기', desc:'북 얼룩이 "두드려!" 할 때 제때 세 번 때려 누적 20번 잠재우기'},
  {id:'gaze12', name:'눈 감기기', desc:'눈맞춤 얼룩을 누적 12마리 지우기', ink:60},
  {id:'gazeAvoid20', name:'고개 돌려', desc:'눈맞춤 얼룩이 노려볼 때 한 번도 안 마주치고 누적 20번 버티기', ink:80},
  {id:'leash12', name:'목줄 풀기', desc:'목줄 얼룩을 누적 12마리 지우기', ink:60},
  {id:'leashHold20', name:'얌전히 제자리', desc:'목줄 얼룩의 목줄을 한 번도 안 끊고 누적 20번 버티기', ink:80},
  {id:'scopeDodge20', name:'과녁 밖으로', desc:'조준경 얼룩의 저격을 한 번도 안 맞고 누적 20번 피하기', ink:80},
  {id:'tracks12', name:'발자국 지우기', desc:'발자국 얼룩을 누적 12마리 지우기', ink:60},
  {id:'tracksDodge20', name:'제자리 금지', desc:'발자국 얼룩이 내 발자국마다 터뜨리는 먹을 한 번도 안 맞고 누적 20번 피하기', ink:80},
  {id:'blinds12', name:'블라인드 걷기', desc:'블라인드 얼룩을 누적 12마리 지우기', ink:60},
  {id:'blindsDodge20', name:'줄 사이 건너기', desc:'블라인드 얼룩의 두 번 내리치는 먹 줄을 한 번도 안 맞고 누적 20번 피하기', ink:80},
  {id:'fence12', name:'울타리 걷기', desc:'울타리 얼룩을 누적 12마리 지우기', ink:60},
  {id:'fenceDodge20', name:'방향 틀기', desc:'울타리 얼룩이 앞길에 세운 먹 울타리를 한 번도 안 닿고 누적 20번 피하기', ink:80},
  {id:'signpost12', name:'이정표 뽑기', desc:'이정표 얼룩을 누적 12마리 지우기', ink:60},
  {id:'signFollow20', name:'화살표 따라', desc:'이정표 얼룩이 가리킨 쪽으로 제때 달려 누적 20번 피하기', ink:80},
  {id:'statue12', name:'얼음 땡', desc:'얼음땡 얼룩을 누적 12마리 지우기', ink:60},
  {id:'statueStill20', name:'꼼짝 마!', desc:'얼음땡 얼룩이 노려보는 동안 한 번도 안 움직이고 누적 20번 버티기', ink:80},
  {id:'iris12', name:'조리개 열기', desc:'조리개 얼룩을 누적 12마리 지우기', ink:60},
  {id:'irisDodge20', name:'바큇살 사이로', desc:'조리개 얼룩의 오므라드는 먹방울을 한 번도 안 맞고 누적 20번 피하기', ink:80},
  {id:'tagger12', name:'꼬리표 떼기', desc:'꼬리표 얼룩을 누적 12마리 지우기', ink:60},
  {id:'tagPass20', name:'술래 넘기기', desc:'꼬리표 폭탄을 다른 얼룩에게 넘겨 누적 20번 터뜨려요', ink:60},
  {id:'bouncer12', name:'공 압수', desc:'튕김 얼룩을 누적 12마리 지우기', ink:60},
  {id:'bouncerDodge20', name:'벽 튕김 피하기', desc:'튕김 얼룩의 먹공을 한 번도 안 맞고 누적 20번 피해요', ink:60},
  {id:'pincer12', name:'집게 풀기', desc:'집게 얼룩을 누적 12마리 지우기', ink:60},
  {id:'pincerDodge20', name:'틈새 탈출', desc:'집게 얼룩의 오므라드는 두 먹줄을 한 번도 안 맞고 누적 20번 빠져나가요', ink:60},
  {id:'tideDodge20', name:'파도 옆으로', desc:'밀물 얼룩의 먹물 파도를 한 번도 안 맞고 누적 20번 비켜요', ink:60},
  {id:'search12', name:'불 끈 탐조등', desc:'탐조등 얼룩을 누적 12마리 지우기', ink:60},
  {id:'searchDodge20', name:'불빛 밖으로', desc:'탐조등 얼룩의 먹빛 줄기를 한 번도 안 맞고 누적 20번 따돌려요', ink:60},
  {id:'tracer12', name:'발자취 지우기', desc:'발자취 얼룩을 누적 12마리 지우기', ink:60},
  {id:'traceDodge20', name:'뒤돌아보지 않기', desc:'발자취 얼룩이 터뜨리는 먹물을 한 번도 안 맞고 누적 20번 피해요', ink:60},
  {id:'checker12', name:'바둑판 접기', desc:'바둑판 얼룩을 누적 12마리 지우기', ink:60},
  {id:'checkerDodge20', name:'흰 칸 디딤', desc:'바둑판 얼룩의 진한 칸 먹물을 안 맞고 누적 20번 피해요', ink:60},
  {id:'parasol12', name:'양산 접기', desc:'양산 얼룩을 누적 12마리 지우기', ink:60},
  {id:'parasolDodge20', name:'비 그친 자리', desc:'양산 얼룩의 먹비를 안 맞고 누적 20번 피해요', ink:60},
  {id:'parasolShelter10', name:'함께 쓰는 우산', desc:'양산 얼룩의 양산 밑에 파고들어 먹비를 누적 10번 피해요', ink:60},
  {id:'cone12', name:'부채 접기', desc:'부채꼴 얼룩을 누적 12마리 지우기', ink:60},
  {id:'coneDodge20', name:'부채 밖으로', desc:'부채꼴 얼룩의 먹물 부채를 안 맞고 누적 20번 피해요', ink:60},
  {id:'cross12', name:'십자 지우개', desc:'십자 먹줄 얼룩을 누적 12마리 지우기', ink:60},
  {id:'crossDodge20', name:'줄 사이로 쏙', desc:'십자 먹줄 얼룩의 먹줄을 안 맞고 누적 20번 피해요', ink:60},
  {id:'mortar12', name:'포대 철거', desc:'박격 얼룩을 누적 12마리 지우기', ink:60},
  {id:'mortarDodge20', name:'떨어지는 먹 피하기', desc:'박격 얼룩의 먹물 포탄 세 발을 한 발도 안 맞고 누적 20번 피해요', ink:60},
  {id:'lasso12', name:'올가미 풀기', desc:'올가미 얼룩을 누적 12마리 지우기', ink:60},
  {id:'lassoDodge20', name:'올가미 빠져나가기', desc:'조여 오는 올가미 고리에 한 번도 안 걸리고 누적 20번 빠져나가요', ink:60},
  {id:'moon12', name:'달 따기', desc:'먹달 얼룩을 누적 12마리 지우기', ink:60},
  {id:'moonDodge20', name:'달무리 피하기', desc:'먹달 얼룩의 달이 멀리 돌 때 한 번도 안 맞고 누적 20번 넘겨요', ink:60},
  {id:'boomDodge20', name:'갔다 와도 괜찮아', desc:'부메랑 얼룩의 부메랑을 오가는 길 모두 피해 누적 20번 넘겨요', ink:60},
  {id:'prism12', name:'빛을 거두다', desc:'프리즘 얼룩을 누적 12마리 지우기', ink:60},
  {id:'prismDodge20', name:'무지개 뚫기', desc:'프리즘 얼룩의 도는 빛줄기를 대시로 누적 20번 뚫어요', ink:60},
  {id:'ripDodge20', name:'물결 타기', desc:'동심원 얼룩의 물결 고리를 누적 20번 넘겨요', ink:60},
  {id:'ripple12', name:'잔잔한 호수', desc:'동심원 얼룩을 누적 12마리 지우기', ink:60},
  {id:'stampDodge20', name:'도장 피하기', desc:'도장 얼룩의 쾅을 누적 20번 피하기', ink:60},
  {id:'stamp12', name:'결재 반려', desc:'도장 얼룩을 누적 12마리 지우기', ink:60},
  {id:'stampDaze10', name:'멍할 때 한 방', desc:'떨어진 뒤 멍한 도장 얼룩을 누적 10번 지우기', ink:60},
  {id:'snipDodge20', name:'가위바위보', desc:'가위 얼룩의 싹둑 십자를 누적 20번 피하기', ink:60},
  {id:'snip12', name:'가위 걷기', desc:'가위 얼룩을 누적 12마리 지우기', ink:60},
  {id:'nibDodge20', name:'조준선 밖으로', desc:'펜촉 저격수의 먹줄을 누적 20번 피하기'},
  {id:'nibBreak8', name:'쏘기 전에', desc:'조준 중인 펜촉 저격수를 누적 8마리 지우기'},
  {id:'trick12', name:'요술 끝', desc:'먹 요술사를 누적 12마리 지우기'},
  {id:'trickWipe10', name:'진짜는 너', desc:'분신이 둘 이상 남은 채로 먹 요술사를 누적 10번 지우기'},
  {id:'mender15', name:'풀 떼기', desc:'풀칠 수선공을 누적 15마리 지우기'},
  {id:'vortex15', name:'소용돌이 잠재우기', desc:'먹물 소용돌이를 누적 15마리 지우기'},
  {id:'splitWipe5', name:'한 가족 정리', desc:'갈래 먹방울 한 가족 일곱 조각을 5초 안에 모두 지우기 5번'},
  {id:'twin10',   name:'쌍둥이 한꺼번에', desc:'먹줄 쌍둥이를 1.5초 안에 둘 다 잡기를 누적 10번 해요', ink:60},
  {id:'shave100', name:'연필밥 소나기', desc:'연필깎이 연필밥으로 얼룩을 누적 100마리 지워요', ink:60},
  {id:'bottle400', name:'먹물 소나기', desc:'먹물병으로 얼룩을 누적 400번 맞혀요', ink:60},
  {id:'shake20', name:'탈탈 털기', desc:'달라붙은 먹물 거머리를 대시로 누적 20마리 털어 내요', ink:50},
  {id:'shake3', name:'한꺼번에 탈탈탈', desc:'먹물 거머리 셋을 한 번의 대시로 털어 내요', ink:40},
  {id:'compass300', name:'원 그리기 장인', desc:'컴퍼스 펜 끝으로 얼룩을 누적 300번 맞혀요', ink:60},
  {id:'staple400', name:'철컥철컥', desc:'스테이플러 철심으로 얼룩을 누적 400번 맞혀요', ink:60},
  {id:'pin60', name:'꼼짝 마', desc:'철심에 묶인 얼룩을 누적 60마리 지워요', ink:60},
  {id:'stapleEvo', name:'철심 비', desc:'스테이플러를 철심 비로 진화시켜요', ink:80},
  {id:'ruler400', name:'반듯하게 탁!', desc:'30cm 자로 얼룩을 누적 400번 때려요', ink:60},
  {id:'ruler6', name:'한 줄 정리', desc:'자를 한 번 내리쳐 얼룩 6개를 한꺼번에 맞혀요', ink:60},
  {id:'rulerEvo', name:'각도기 쓸기', desc:'30cm 자를 각도기 쓸기로 진화시켜요', ink:80},
  {id:'circle', name:'완벽한 원', desc:'컴퍼스를 완벽한 원으로 진화시켜요', ink:80},
  {id:'lake', name:'먹물 호수', desc:'먹물병을 먹물 호수로 진화시켜요', ink:80},
  {id:'gold5',    name:'금빛 날갯짓',      desc:'도망치는 금빛 나비를 누적 5마리 잡아요', ink:60},
  {id:'goo0',     name:'끈적이 피하기',    desc:'수채화 호수에서 끈적이를 한 번도 밟지 않고 5분 버텨요', ink:80},
];
ACH.find(a => a.id === 'clear0').reward = '형광, 신문지 거리, 끝없는 정원 해금';
const unlocked = key => !key || !!save.ach[key];

/* ───────── 소리: 합성음과 배경 음악 ───────── */
let actx = null, master = null, musicGain = null, sfxGain = null, sfxVerb = null, noiseBuf = null;
function audio(){
  if(actx) return actx;
  try{
    actx = new (window.AudioContext || window.webkitAudioContext)();
    const comp = actx.createDynamicsCompressor(); comp.threshold.value = -15; comp.ratio.value = 4; comp.attack.value = .003; comp.release.value = .2; comp.connect(actx.destination);
    master = actx.createGain(); master.gain.value = .9; master.connect(comp);
    musicGain = actx.createGain(); musicGain.gain.value = save.set.music ? .55 : 0; musicGain.connect(master);
    sfxGain = actx.createGain(); sfxGain.gain.value = save.set.sfx ? 1 : 0; sfxGain.connect(master);
    // 효과음 울림(정원의 넓은 공기)
    const n = Math.floor(actx.sampleRate * 1.6), ir = actx.createBuffer(2, n, actx.sampleRate);
    for(let c = 0; c < 2; c++){ const d = ir.getChannelData(c); for(let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.8); }
    const cv = actx.createConvolver(); cv.buffer = ir; sfxVerb = actx.createGain(); sfxVerb.gain.value = .25; sfxVerb.connect(cv).connect(sfxGain);
    const nl = actx.sampleRate * 2; noiseBuf = actx.createBuffer(1, nl, actx.sampleRate); const x = noiseBuf.getChannelData(0); for(let i = 0; i < nl; i++) x[i] = Math.random() * 2 - 1;
  }catch(e){ actx = null; }
  return actx;
}
function tone(freq, dur, type, vol, dest, when, slide, wet){
  const a = audio(); if(!a) return;
  const t = when || a.currentTime, o = a.createOscillator(), g = a.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
  if(slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol || .05, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(dest || sfxGain); if(wet && sfxVerb && !dest){ const w = a.createGain(); w.gain.value = wet; g.connect(w).connect(sfxVerb); }
  o.start(t); o.stop(t + dur + .02);
}
// 붓·종이 느낌의 거른 소음 (f → f2 훑기)
function noise(dur, vol, freq, type, f2, when, q, wet){
  const a = audio(); if(!a || !save.set.sfx) return;
  const t = when || a.currentTime, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = noiseBuf; f.type = type || 'lowpass'; f.frequency.setValueAtTime(freq || 900, t); if(f2) f.frequency.exponentialRampToValueAtTime(f2, t + dur); f.Q.value = q || 1;
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol || .1, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f).connect(g).connect(sfxGain); if(wet && sfxVerb){ const w = a.createGain(); w.gain.value = wet; g.connect(w).connect(sfxVerb); }
  s.start(t, Math.random() * 1.5); s.stop(t + dur + .03);
}
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
let pickStep = 0, pickT = 0;
const lastSfx = {};
function sfx(name){
  if(!save.set.sfx) return;
  const now = performance.now(); if(now - (lastSfx[name] || 0) < ({pick:40, hit:35, shoot:60, kill:45}[name] || 0)) return; lastSfx[name] = now;
  if(!audio()) return;
  const t = actx.currentTime, r = 1 + (Math.random() - .5) * .1;
  switch(name){
    case 'pick': { // 연달아 주우면 음이 올라가는 유리 종
      pickStep = now - pickT < 400 ? Math.min(pickStep + 1, PENTA.length - 1) : 0; pickT = now;
      const f = mtof(81 + PENTA[pickStep]); tone(f, .12, 'sine', .022, null, null, null, .5); tone(f * 2.01, .07, 'sine', .006); break; }
    case 'shoot': noise(.06, .03, 2400 * r, 'bandpass', 1200, null, 2); tone(700 * r, .05, 'triangle', .008, null, null, 420); break;
    case 'hit':   noise(.04, .04, 1600 * r, 'bandpass', 700, null, 1.5); tone(200 * r, .05, 'sine', .03, null, null, 90); break;
    case 'kill':  noise(.12, .05, 3000 * r, 'bandpass', 800, null, 1.2, .3); tone((420 + Math.random() * 140), .09, 'sine', .028, null, null, 200, .3); break;
    case 'hurt':  tone(150, .22, 'sine', .14, null, null, 50); noise(.16, .08, 900, 'lowpass', 200); tone(240, .14, 'sawtooth', .02, null, null, 110); break;
    case 'level': [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(f, .35, 'triangle', .04, null, t + i * .06, null, .6); tone(f * 2, .2, 'sine', .012, null, t + i * .06 + .01, null, .6); }); noise(.8, .03, 3000, 'highpass', 9000, t + .25, 1, .5); break;
    case 'pickup':tone(880, .14, 'sine', .045, null, null, 1320, .5); tone(1760, .2, 'sine', .015, null, t + .08, null, .6); break;
    case 'wave':  tone(220, .5, 'triangle', .04, null, null, 440, .6); noise(.5, .04, 300, 'bandpass', 2000, null, 2, .5); break;
    case 'stamp': tone(110, .3, 'sine', .2, null, null, 40); noise(.25, .18, 1800, 'lowpass', 150, null, 1, .4); noise(.05, .06, 4000, 'highpass'); break;
    case 'laser': tone(1400, .25, 'sawtooth', .012, null, null, 600, .4); noise(.25, .04, 5000, 'bandpass', 1500, null, 3); break;
    case 'bolt': noise(.35, .12, 200, 'lowpass', 1400, null, 1, .6); tone(90, .3, 'sawtooth', .08, null, null, 40); break;
    case 'swing': noise(.16, .08, 400, 'bandpass', 3200, null, 1.8, .3); break;
    case 'chest': [392, 523, 659, 784, 1047, 1319].forEach((f, i) => { tone(f, .3, 'triangle', .045, null, t + i * .07, null, .6); }); noise(.9, .03, 4000, 'highpass', 9000, t + .3, 1, .6); break;
    case 'evo':   noise(.6, .06, 300, 'bandpass', 4000, null, 2, .5); [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) => tone(f, .5, 'triangle', .05, null, t + .25 + i * .07, null, .7)); tone(65, 1, 'sine', .15, null, t + .25, 45); break;
    case 'elite': tone(110, .7, 'sawtooth', .04, null, null, 70, .5); tone(55, .8, 'sine', .14, null, null, 40); break;
    case 'boss':  tone(70, 1.4, 'sine', .28, null, null, 34); noise(1.1, .14, 1400, 'lowpass', 100, null, 1, .6); [98, 147, 185].forEach(f => tone(f, 1.6, 'sawtooth', .02, null, t + .03, f * .97, .7)); break;
    case 'bigkill': tone(120, .45, 'sine', .22, null, null, 40); noise(.5, .16, 2000, 'lowpass', 120, null, 1, .5); [784, 988, 1175].forEach((f, i) => tone(f, .25, 'triangle', .025, null, t + .1 + i * .05, null, .6)); break;
    case 'win':   [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(f, .6, 'triangle', .05, null, t + i * .12, null, .7); tone(f / 2, .6, 'sine', .03, null, t + i * .12); }); break;
    case 'lose':  [392, 330, 262, 196].forEach((f, i) => tone(f, .55, 'triangle', .05, null, t + i * .16, null, .6)); tone(65, 1, 'sine', .14, null, t + .64, 40); break;
    case 'ui':    tone(740, .04, 'sine', .028); tone(1110, .05, 'sine', .016, null, t + .025); break;
    case 'buy':   tone(660, .08, 'sine', .045, null, null, null, .4); tone(990, .16, 'sine', .045, null, t + .07, null, .5); break;
  }
}
// 배경 음악: 박자에 맞춰 스케줄링하는 짧은 루프
// 배경 음악: 오르골·칼림바·부드러운 패드 + 잔향. 보스는 북과 긴장감 있는 반복
const Music = {
  on:false, step:0, next:0, timer:null, mode:'calm', intensity:0, bus:null, wet:null, dly:null,
  // 화음(루트 기준 반음)과 멜로디(5음계 칸, -1 쉼)
  calm:{root:50, prog:[[0, 3, 7, 10, 14], [-4, 0, 3, 7, 10], [3, 7, 10, 14, 17], [-2, 2, 5, 9, 12]],
    mel:[[12, -1, 10, 7, 10, -1, 12, 14, 15, -1, 14, 12, 10, -1, -1, -1], [7, -1, 8, 10, 12, -1, 10, 8, 7, -1, 3, -1, 5, -1, -1, -1], [10, -1, 12, 15, 17, -1, 15, 14, 12, -1, 10, 12, 14, -1, -1, -1], [9, -1, 10, 12, 14, 12, 10, 9, 7, -1, -1, -1, 2, -1, -1, -1]]},
  boss:{root:45, prog:[[0, 3, 7, 12], [1, 5, 8, 13], [-2, 3, 7, 10], [0, 3, 6, 9]],
    mel:[[12, 13, 12, -1, 15, -1, 13, 12, 10, -1, 12, -1, 8, -1, 7, -1], [13, -1, 15, 13, 12, -1, 10, -1, 8, 10, 12, -1, 13, -1, -1, -1], [10, -1, 12, -1, 15, 17, 15, -1, 12, -1, 10, 8, 7, -1, -1, -1], [12, 15, 18, 15, 12, -1, 9, -1, 6, -1, 9, -1, 12, -1, -1, -1]]},
  setup(){
    if(this.bus || !actx) return;
    const a = actx; this.bus = a.createGain(); this.bus.gain.value = .9; this.bus.connect(musicGain);
    // 잔향: 짧게 만든 소음 응답
    const len = a.sampleRate * 2.4, ir = a.createBuffer(2, len, a.sampleRate);
    for(let c = 0; c < 2; c++){ const d = ir.getChannelData(c); for(let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    const conv = a.createConvolver(); conv.buffer = ir; this.wet = a.createGain(); this.wet.gain.value = .5; this.wet.connect(conv); conv.connect(musicGain);
    // 메아리
    const dl = a.createDelay(1); dl.delayTime.value = .375; const fb = a.createGain(); fb.gain.value = .32; const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(this.wet); lp.connect(this.bus); this.dly = a.createGain(); this.dly.gain.value = .4; this.dly.connect(dl);
  },
  out(g, wet, dly){ g.connect(this.bus); if(wet) { const w = actx.createGain(); w.gain.value = wet; g.connect(w); w.connect(this.wet); } if(dly){ const d = actx.createGain(); d.gain.value = dly; g.connect(d); d.connect(this.dly); } },
  env(g, t, a, peak, dec){ g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); },
  hz(n){ return 440 * Math.pow(2, (n - 69) / 12); },
  bell(n, t, v){ const a = actx, g = a.createGain(); this.env(g, t, .004, v, 1.6); for(const [m, k] of [[1, 1], [2.76, .35], [5.4, .12]]){ const o = a.createOscillator(); o.type = 'sine'; o.frequency.value = this.hz(n) * m; const og = a.createGain(); og.gain.value = k; o.connect(og); og.connect(g); o.start(t); o.stop(t + 1.8); } this.out(g, .6, .35); },
  pluck(n, t, v){ const a = actx, o = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter(); o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = this.hz(n); o2.frequency.value = this.hz(n) * 2; f.type = 'lowpass'; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(500, t + .5); this.env(g, t, .003, v, .7); o.connect(f); o2.connect(f); f.connect(g); o.start(t); o2.start(t); o.stop(t + .8); o2.stop(t + .8); this.out(g, .35, .5); },
  pad(ch, t, dur, v){ const a = actx, g = a.createGain(), f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700 + this.intensity * 500; f.Q.value = .6; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + dur * .35); g.gain.linearRampToValueAtTime(0.0001, t + dur * 1.05); for(const n of ch) for(const det of [-7, 7]){ const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = this.hz(n); o.detune.value = det; o.connect(f); o.start(t); o.stop(t + dur * 1.1); } f.connect(g); this.out(g, .7, 0); },
  bass(n, t, dur, v){ const a = actx, o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = this.hz(n); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + .03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); o.start(t); o.stop(t + dur + .05); this.out(g, 0, 0); },
  kick(t, v){ const a = actx, o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + .18); this.env(g, t, .002, v, .3); o.connect(g); o.start(t); o.stop(t + .35); this.out(g, .1, 0); },
  tom(n, t, v){ const a = actx, o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(this.hz(n) * 1.6, t); o.frequency.exponentialRampToValueAtTime(this.hz(n), t + .12); this.env(g, t, .002, v, .45); o.connect(g); o.start(t); o.stop(t + .5); this.out(g, .3, 0); },
  noiseHit(t, v, f, d, type){ const a = actx, n = Math.floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), x = b.getChannelData(0); for(let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; const src = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); src.buffer = b; fl.type = type || 'highpass'; fl.frequency.value = f; this.env(g, t, .002, v, d); src.connect(fl); fl.connect(g); src.start(t); this.out(g, .25, 0); },
  start(){ if(!audio()) return; if(this.timer) return; this.setup(); this.on = true; this.step = 0; this.next = actx.currentTime + .15; this.timer = setInterval(() => this.tick(), 40); },
  stop(){ clearInterval(this.timer); this.timer = null; this.on = false; },
  tick(){
    if(!actx || !this.on) return;
    const boss = this.mode === 'boss', S = boss ? this.boss : this.calm, I = this.intensity;
    const bpm = boss ? 128 : 84 + I * 16, spb = 60 / bpm / 4; // 16분음표
    while(this.next < actx.currentTime + .2){
      const st = this.step, bar = Math.floor(st / 16) % 4, b16 = st % 16, t = this.next, ch = S.prog[bar], R = S.root;
      if(b16 === 0){ this.pad(ch.slice(0, 4).map(n => R + 12 + n), t, spb * 16, boss ? .016 : .02); this.bass(R + ch[0] - 12, t, spb * 7, boss ? .11 : .09); }
      if(b16 === 8) this.bass(R + ch[0] - 12 + (boss ? 0 : 7), t, spb * 6, .07);
      // 칼림바 아르페지오(강도에 따라 촘촘)
      const arpEvery = boss ? 1 : I > .45 ? 2 : 4;
      if(b16 % arpEvery === 0){ const k = [0, 2, 1, 3, 4, 2, 3, 1][(b16 / arpEvery) % 8]; this.pluck(R + 24 + ch[k % ch.length], t, boss ? .035 : .045); }
      // 오르골 멜로디: 두 바퀴째부터, 4마디마다 쉬기도
      const ph = Math.floor(st / 64);
      if(ph % 3 !== 0 || boss){ const m = S.mel[bar][b16]; if(m >= 0) this.bell(R + 24 + m, t, boss ? .05 : .06); }
      // 타악
      if(boss){ if(b16 % 4 === 0) this.kick(t, .32); if(b16 === 6 || b16 === 14) this.tom(R - 5, t, .22); if(b16 === 11) this.tom(R - 10, t, .2); if(b16 % 2 === 1) this.noiseHit(t, .025, 7000, .04); if(b16 === 4 || b16 === 12) this.noiseHit(t, .07, 1800, .16, 'bandpass'); }
      else if(I > .25){ if(b16 === 0 || b16 === 10) this.kick(t, .18 + I * .1); if(b16 % 4 === 2) this.noiseHit(t, .012 + I * .012, 8000, .05); if(I > .6 && (b16 === 4 || b16 === 12)) this.noiseHit(t, .04, 1500, .2, 'bandpass'); }
      this.step++; this.next += spb;
    }
  }
};
function applyAudioSettings(){
  if(musicGain) musicGain.gain.value = save.set.music ? .55 : 0;
  if(sfxGain) sfxGain.gain.value = save.set.sfx ? 1 : 0;
}
const vibrate = ms => { if(save.set.vib && navigator.vibrate) try{ navigator.vibrate(ms); }catch(e){} };

/* ───────── 기술: 대시 · 정령 기술 · 꽃폭풍 ───────── */
const SKILL = {
  blue:  {name:'잉크 폭우', cd:9,  icon:'pen'},
  eraser:{name:'대청소',   cd:10, icon:'orbit'},
  brush: {name:'큰 붓질',  cd:8,  icon:'brush'},
  marker:{name:'형광 십자', cd:9,  icon:'laser'},
  cloud: {name:'소나기',   cd:10, icon:'rain'}
};
const COMB_R = 150, COMB_MAX = 8, COMB_K0 = .02; // 참빗: 둘레 150 안 얼룩 한 마리마다 피해 +(2+1×레벨)% (최대 8마리)
function combN(){ if(P.combAt !== time){ P.combAt = time; let n = 0; const r2 = COMB_R * COMB_R; for(const o of enemies){ if(o.dead) continue; const dx = o.x - P.x, dy = o.y - P.y; if(dx * dx + dy * dy < r2 && ++n >= COMB_MAX) break; } P.combN = n; } return P.combN; }
const BOAT_A = Math.PI / 4, BOAT_K0 = .1, BOAT_MOVE = .15; // 종이배: 달리는 중(마지막 이동 0.15초 안) 가는 쪽 ±45도 앞 얼룩에게 피해 +(10+6×레벨)%
const INKWELL_K0 = .14; // 가득 찬 잉크병: 필살기 게이지가 가득 찬 동안 피해 +(14+6×레벨)%
function inkwellOn(){ return !!(P && P.p && P.p.inkwell && P.ult >= ULT_NEED && !(P.ultLock > 0)); }
const RIBBON_K0 = .11; // 리본 끈: 그 얼룩을 바로 전에 때린 무기와 다른 무기로 맞히면 피해 +(11+6×레벨)%
const AGED_T = 12, AGED_K0 = .12; // 묵은 먹: 나온 지 12초 넘은 얼룩에게 피해 +(12+6×레벨)% — 전지가위(4초 안 갓 돋은 얼룩)의 반대
const agedOn = e => !!(P && P.p && P.p.aged) && e.born != null && time - e.born >= AGED_T;
const QUIET_R = 260, QUIET_N = 2, QUIET_K0 = .14; // 조용한 책상: 내 둘레 260 안 살아 있는 얼룩이 2마리 이하면 모든 공격 피해 +(14+6×레벨)% — 참빗(둘레 얼룩이 많을수록)의 반대
function quietN(){ let n = 0; for(const o of enemies){ if(o.dead) continue; if(Math.hypot(o.x - P.x, o.y - P.y) < QUIET_R) n++; } return n; }
const quietOn = () => !!(P.p && P.p.quiet) && quietN() <= QUIET_N;
const SPRING_T = 1.2, SPRING_K0 = .14; // 용수철 공책: 대시(P.dashAt)한 뒤 1.2초 동안 모든 공격 피해 +(14+6×레벨)% — 벼루(대시 안 하고 버티기)의 반대
const springOn = () => !!(P.p && P.p.spring) && time - (P.dashAt ?? -9) < SPRING_T;
const PADDLE_V = 120, PADDLE_K0 = .14; // 탁구채: 밀려나는 속도(넉백) 120 넘게 튕겨 가는 얼룩에게 피해 +(14+6×레벨)% — 별조각 '밀려난 놈 쫓기'의 잉크판, 이번 타의 넉백은 뒤에 붙어 안 셈
const paddleOn = e => !!(P.p && P.p.paddle) && !e.boss && Math.hypot(e.kx || 0, e.ky || 0) >= PADDLE_V;
const PAGE_AT = .75, PAGE_K0 = .14; // 마지막 장: 경험치가 다음 레벨의 75% 넘게 찼으면 피해 +(14+6×레벨)% — 레벨업 직후 켜지는 편지 봉투의 반대
const pageOn = () => !!(P.p && P.p.lastpage) && P.next > 0 && P.xp / P.next >= PAGE_AT;
const CARBON_K0 = .14; // 먹지: 그 얼룩을 바로 전에 때린 무기와 같은 무기로 맞히면 피해 +(14+6×레벨)% — 리본 끈의 반대
function carbonSame(e, src){ return !!(P.p && P.p.carbon) && !!src && src !== 'seep' && e.lastSrc === src; }
function ribbonSwap(e, src){ if(!src || src === 'seep') return false; const was = e.lastSrc; e.lastSrc = src; return !!was && was !== src; }
const MIRROR_A = Math.PI / 4, MIRROR_K0 = .14; // 손거울: 보는 쪽(P.face) 반대 ±45도 뒤 얼룩에게 피해 +(14+6×레벨)%
const MATCH_HP = .5, MATCH_K0 = .16; // 성냥: 내 체력이 절반 아래면 모든 공격 피해 +(16+6×레벨)%
const EASEL_V = 12, EASEL_K0 = .14; // 이젤: 멈춰 선(이번 프레임 이동 속도 12 아래) 얼룩에게 피해 +(14+6×레벨)%
const DOOR_V = 20, DOOR_COS = .707, DOOR_K0 = .14; // 현관 매트: 이번 프레임 속도 20 넘게 나에게 다가오는(진행 방향이 나 쪽 좌우 45도 안) 얼룩에게 피해 +(14+6×레벨)%
const KITE_T = 2, KITE_K0 = .12; // 방패연: 멈추지 않고 2초 넘게 달리면(P.kiteT) 모든 공격 피해 +(12+6×레벨)% — 멈추면 0부터
const INKSTONE_T = 6, INKSTONE_K0 = .14; // 벼루: 마지막 대시(P.dashAt, 없으면 판 시작)에서 지난 시간 / 6초만큼 모든 공격 피해 +(14+6×레벨)%까지 — 대시하면 0부터 (깃털 펜의 반대)
function inkstoneK(){ if(!(P.p && P.p.inkstone)) return 0; return Math.max(0, Math.min(1, (time - (P.dashAt ?? 0)) / INKSTONE_T)); }
const ANCHOR_T = 1, ANCHOR_K0 = .14; // 작은 닻: 1초 넘게 멈춰 서면(P.anchT) 모든 공격 피해 +(14+6×레벨)% — 움직이거나 대시하면 0부터 (방패연의 반대)
function anchorOn(){ return !!(P.p && P.p.anchor) && (P.anchT || 0) >= ANCHOR_T; }
function kiteOn(){ return !!(P.p && P.p.kite) && (P.kiteT || 0) >= KITE_T; }
const NET_V = 20, NET_COS = .707, NET_K0 = .14; // 잠자리채: 이번 프레임 속도 20 넘게 나에게서 멀어지는(진행 방향이 나 반대쪽 좌우 45도 안) 얼룩에게 피해 +(14+6×레벨)% — 현관 매트의 반대
function netOn(e){ if(!(P.p && P.p.net) || e.boss || !((e.mv ?? 0) >= NET_V)) return false; const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy) || 1; return (e.mvx * dx + e.mvy * dy) / (e.mv * d) > NET_COS; }
function doormatOn(e){ if(!(P.p && P.p.doormat) || e.boss || !((e.mv ?? 0) >= DOOR_V)) return false; const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1; return (e.mvx * dx + e.mvy * dy) / (e.mv * d) > DOOR_COS; }
function easelOn(e){ return !!(P.p && P.p.easel) && !e.boss && (e.mv ?? 99) < EASEL_V; }
function matchOn(){ return !!(P.p && P.p.match) && P.hp <= P.maxHp * MATCH_HP && P.hp > 0; }
const GRAPH_A = Math.PI / 15, GRAPH_K0 = .12; // 모눈종이: 나→얼룩 방향이 가로·세로 축에서 ±12도 안이면 피해 +(12+6×레벨)%
const SETSQ_A = Math.PI / 15, SETSQ_K0 = .12; // 삼각자: 나→얼룩 방향이 45도 사선(네 방향)에서 ±12도 안이면 피해 +(12+6×레벨)% — 모눈종이(가로·세로 축)의 반대
const DOLL_K0 = .14; // 종이 인형: 얼룩 체력 비율 > 내 체력 비율이면 그 얼룩에게 +(14+6×레벨)% — 내 체력만 보는 성냥·풀 먹인 종이와 달리 둘을 견줘요
function dollUp(e){ return !!(P.p && P.p.doll) && P.maxHp > 0 && e.maxHp > 0 && e.hp / e.maxHp > P.hp / P.maxHp; }
const LABEL_K0 = .18; // 이름표: 바로 전에 지운 얼룩과 같은 종류(kind)면 피해 +(18+6×레벨)% — 위치·체력이 아닌 '종류'를 보는 첫 보조
function labelOn(e){ return !!(P.p && P.p.label) && !!P.lastKind && e.kind === P.lastKind; }
const EGG_P = 8, EGG_W = 2, EGG_K0 = .16; // 달걀 타이머: 판 시간 8초 주기의 마지막 2초(띵! 울림) 동안 모든 공격 피해 +(16+6×레벨)% — 시간 주기로 켜지는 보조
function eggOn(){ return !!(P.p && P.p.egg) && (time % EGG_P) >= EGG_P - EGG_W; }
const STEPST_K0 = .12; // 징검돌: 나와 가장자리 거리가 THIM_R 110~SPY_R 220(가운데 거리)인 얼룩에게 피해 +(12+6×레벨)% — 은 골무(가까이)·망원경(멀리) 사이
function stepstMid(e){ const d = Math.hypot(e.x - P.x, e.y - P.y) - (e.r || 0); return d >= THIM_R && d <= SPY_R; }
function setsqDiag(e){ const a = Math.abs(Math.atan2(e.y - P.y, e.x - P.x)); return Math.min(Math.abs(a - Math.PI / 4), Math.abs(a - Math.PI * 3 / 4)) <= SETSQ_A; }
function graphAxis(e){ const a = Math.abs(Math.atan2(e.y - P.y, e.x - P.x)); const d = Math.min(a, Math.abs(a - Math.PI / 2), Math.abs(Math.PI - a)); return d <= GRAPH_A; }
function mirrorBack(e){ let d = Math.atan2(e.y - P.y, e.x - P.x) - P.face - Math.PI; d = Math.atan2(Math.sin(d), Math.cos(d)); return Math.abs(d) <= MIRROR_A; }
function boatFront(e){ if(!(time - (P.movAt ?? -9) < BOAT_MOVE)) return false; let d = Math.atan2(e.y - P.y, e.x - P.x) - P.face; d = Math.atan2(Math.sin(d), Math.cos(d)); return Math.abs(d) <= BOAT_A; }
const PCASE_K0 = .03, PCASE_FULL = 4; // 꽉 찬 필통: 가진 무기 가짓수 × (3+1×레벨)% 피해, 4가지 이상이면 기록
function pencaseN(){ return P && P.p && P.p.pencase && P.w ? Object.keys(P.w).filter(k => P.w[k] > 0).length : 0; }
const SHEAR_T = 4, SHEAR_K0 = .11; // 전지가위: 나온 지 4초 안 얼룩에게 피해 +(11+7×레벨)%
const shearsOn = e => P && P.p && P.p.shears && e.born != null && time - e.born < SHEAR_T;
const THIM_R = 110, THIM_K0 = .14; // 은 골무: 나와 가장자리 거리 110 안 얼룩에게 피해 +(14+6×레벨)%
const thimbleNear = e => P && P.p && P.p.thimble && Math.hypot(e.x - P.x, e.y - P.y) - (e.r || 0) < THIM_R;
const ENV_T = 8, ENV_K0 = .16; // 편지 봉투: 레벨이 오르면 8초 동안 피해 +(16+8×레벨)%
const envOn = () => P && P.p && P.p.envelope && P.envT > 0;
const SACHET_T = 6, SACHET_K0 = .17; // 꽃향 주머니: 꽃폭풍 뒤 6초 동안 피해 +(17+8×레벨)%
const sachetOn = () => P && P.p && P.p.sachet && P.sachetT > 0;
const LOTUS_T = 10, LOTUS_MAX = 5, LOTUS_K0 = .03; // 연꽃잎: 안 맞고 버틴 10초마다 한 장(최대 5), 장마다 피해 +(3+1×레벨)%
const lotusN = () => (P && P.p && P.p.lotus) ? Math.max(0, Math.min(LOTUS_MAX, Math.floor(((time || 0) - (P.lotusAt || 0)) / LOTUS_T))) : 0;
const DIARY_MAX = 10, DIARY_K0 = .015; // 정원 일기장: 판 시간 1분마다 한 장(최대 10장), 장마다 피해 +(1.5+0.5×레벨)%
const SKETCH_MAX = 10, SKETCH_FULL = 6, SKETCH_K0 = .015; // 스케치북: 이번 판에 지운 얼룩 종류 × (1.5+0.5×레벨)%
const sketchN = () => Math.min(SKETCH_MAX, (P && P.skN) || 0);
const diaryN = () => Math.min(DIARY_MAX, Math.floor((time || 0) / 60));
const COAT_MAX = 5, COAT_K0 = .03; // 덧칠 붓: 같은 얼룩을 때릴 때마다 한 겹(최대 5), 겹마다 피해 +(3+1×레벨)%
const TACK_R = 90, TACK_K0 = .11; // 압정: 둘레 90 안에 다른 얼룩이 없으면 피해 +(11+7×레벨)%
function tackLone(e){ const r2 = TACK_R * TACK_R; for(const o of enemies){ if(o === e || o.dead) continue; const dx = o.x - e.x, dy = o.y - e.y; if(dx * dx + dy * dy < r2) return false; } return true; }
const CRUMPLE_T = 3, CRUMPLE_K0 = .17; // 구김 종이: 맞은 뒤 3초 동안 피해 +(17+8×레벨)%
const crumpleOn = () => P.p && P.p.crumple && P.crumpleT > 0;
const DEW_T = 2, DEW_K0 = .14; // 아침 이슬: 조각 주운 뒤 2초 동안 피해 +(14+6×레벨)%
const dewOn = () => P.p && P.p.dew && P.dewT > 0;
const QUILL_T = 1.5, QUILL_K0 = .17; // 깃털 펜: 대시 뒤 1.5초 동안 피해 +(17+8×레벨)%
const quillOn = () => P.p && P.p.quill && P.quillT > 0;
const WING_LOW = .4, WING_SPD0 = .12, WING_CD = .75; // 종이 날개: 체력 40% 아래면 이동 +(12+4×레벨)%, 대시 대기 ×0.75
const wingOn = () => P.p && P.p.wing && state === 'play' && P.hp > 0 && P.hp < P.maxHp * WING_LOW;
const DASH_CD = 2.6, ULT_NEED = 100;
const skScale = () => { const t = time / 60; return 1 + t * .42 + t * t * .035; }; // 적 체력이 느는 만큼 기술도 세져요
let skQueue = [];
function doDash(){
  if(state !== 'play' || P.dashCd > 0) return;
  let dx = 0, dy = 0;
  if(keys.KeyA || keys.ArrowLeft) dx -= 1; if(keys.KeyD || keys.ArrowRight) dx += 1;
  if(keys.KeyW || keys.ArrowUp) dy -= 1; if(keys.KeyS || keys.ArrowDown) dy += 1;
  if(stick.on){ const sx = stick.x - stick.ox, sy = stick.y - stick.oy; if(Math.hypot(sx, sy) > 6){ dx = sx; dy = sy; } }
  if(!dx && !dy){ dx = Math.cos(P.face); dy = Math.sin(P.face); }
  const l = Math.hypot(dx, dy); P.dvx = dx / l * 950; P.dvy = dy / l * 950;
  { const att = enemies.filter(o => o.att && !o.dead); if(att.length){ for(const o of att){ const a = o.att.a; o.att = null; o.noAtt = time + 1.5; o.kx = Math.cos(a) * 520; o.ky = Math.sin(a) * 520; damage(o, 8 + P.lv, 0, 0, 'shake'); }
      save.stats.leechShake = (save.stats.leechShake || 0) + att.length; if(save.stats.leechShake >= 20) grantAch('shake20'); if(att.length >= 3) grantAch('shake3'); texts.push({x:P.x, y:P.y - 34, v:att.length >= 3 ? '탈탈탈!' : '털어 냈어요!', t:.7, crit:att.length >= 3}); puff(P.x, P.y, '#5A1F3A', 10, 220); } }
  { const tied = enemies.filter(o => o.kind === 'spider' && o.tie > 0 && !o.dead); if(tied.length){ for(const o of tied) o.tie = 0; save.stats.spiderCut = (save.stats.spiderCut || 0) + 1; if(save.stats.spiderCut >= 15) grantAch('spiderCut15'); texts.push({x:P.x, y:P.y - 34, v:'싹둑!', t:.7, crit:true}); puff(P.x, P.y, '#6A5A8A', 8, 160); } }
  P.dashT = .16; P.inv = Math.max(P.inv, .34); P.dashCd = DASH_CD * P.cdMul * (wingOn() ? WING_CD : 1); P.dashHit = new Set();
  if(P.p && P.p.quill) P.quillT = QUILL_T;
  if(P.p && P.p.inkstone && inkstoneK() >= 1){ save.stats.inkstoneSpent = (save.stats.inkstoneSpent || 0) + 1; } P.dashAt = time;
  if(wingOn()){ save.stats.wingDashes = (save.stats.wingDashes || 0) + 1; if(save.stats.wingDashes >= 50) grantAch('wing50'); }
  sfx('swing'); vibrate(15);
}
function doSkill(){
  if(state !== 'play' || P.skCd > 0) return;
  P.skN = (P.skN || 0) + 1; const aw = P.skN % 4 === 0; // 네 번째 기술마다 각성: 1.7배
  const S = skScale() * (aw ? 1.7 : 1), id = CH.id; P.skCd = SKILL[id].cd * P.cdMul;
  if(aw){ parts.push({ring:true, x:P.x, y:P.y, r:30, max:320 * P.areaMul, t:.5, col:'#FFC83D'}); parts.push({flash:true, x:P.x, y:P.y, r:260, t:.3, max:.3, col:'#FFE8A3'}); texts.push({x:P.x, y:P.y - 46, v:'각성!', t:1, crit:true}); shake = Math.max(shake, .3);
    save.stats.awakens = (save.stats.awakens || 0) + 1; if(save.stats.awakens >= 20) grantAch('awaken20'); if(!save.stats.awakenSeen){ save.stats.awakenSeen = 1; toast('정령 기술 네 번째마다 각성해요 · 1.7배 세져요'); } }
  if(id === 'blue'){
    const wave = off => { for(let i = 0; i < 18; i++){ const a = i / 18 * TAU + off; bullets.push({x:P.x, y:P.y, vx:Math.cos(a) * 520, vy:Math.sin(a) * 520, t:1.1, dmg:13 * S, pierce:2, hitIds:[], homing:false, r:7}); } };
    wave(0); skQueue.push({t:.22, f:() => wave(TAU / 36)});
    parts.push({ring:true, x:P.x, y:P.y, r:20, max:260, t:.35, col:CH.color}); parts.push({flash:true, x:P.x, y:P.y, r:180, t:.25, max:.25, col:CH.color});
  } else if(id === 'eraser'){
    const R0 = 240 * P.areaMul;
    for(const e of enemies){ if(e.dead) continue; const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy) || 1; if(d < R0 + e.r) damage(e, 30 * S, dx / d * 520, dy / d * 520, 'orbit'); }
    eshots.length = 0;
    parts.push({ring:true, x:P.x, y:P.y, r:30, max:R0, t:.4, col:CH.color}); parts.push({flash:true, x:P.x, y:P.y, r:R0, t:.3, max:.3, col:'#FFFFFF'}); shake = Math.max(shake, .35);
    for(let i = 0; i < 24; i++){ const a = Math.random() * TAU, sp = rnd(300, 620); parts.push({x:P.x, y:P.y, vx:Math.cos(a) * sp, vy:Math.sin(a) * sp, r:rnd(3, 6), t:rnd(.3, .55), col:i % 2 ? '#FF2D55' : '#FFFFFF'}); }
  } else if(id === 'brush'){
    const R0 = 210 * P.areaMul;
    for(const e of enemies){ if(e.dead) continue; const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy) || 1; if(d < R0 + e.r) damage(e, 34 * S, dx / d * 300, dy / d * 300, 'brush'); }
    for(let i = 0; i < 3; i++) parts.push({ring:true, x:P.x, y:P.y, r:20 + i * 30, max:R0, t:.3 + i * .08, col:CH.color});
    swings.push({a:P.face, range:R0, arc:TAU, t:.32, max:.32, dmg:0, hit:new Set(enemies.map(e => e.id)), full:true, big:true});
    puff(P.x, P.y, CH.color, 30, 420); shake = Math.max(shake, .3);
  } else if(id === 'cloud'){ // 소나기: 주변이 3초 동안 큰 비에 잠기고 번개 6번
    const R0 = 230 * P.areaMul; let n = 0;
    const tickRain = () => { if(!P) return; for(const e of enemies){ if(e.dead) continue; const d = Math.hypot(e.x - P.x, e.y - P.y); if(d < R0 + e.r){ damage(e, 7 * S, 0, 0, 'rain'); e.wet = 2.5; } } parts.push({ring:true, x:P.x, y:P.y, r:R0 * .3, max:R0, t:.3, col:CH.color}); if(++n % 2 === 0){ const vs = enemies.filter(e => !e.dead && Math.hypot(e.x - P.x, e.y - P.y) < R0 * 1.3); const e = vs[Math.floor(Math.random() * vs.length)]; if(e){ damage(e, 30 * S, 0, 0, 'rain'); parts.push({bolt:true, x:e.x, y:e.y, t:.22, max:.22, seed:Math.random() * 99}); sfx('bolt'); shake = Math.max(shake, .15); } } };
    for(let k = 0; k < 12; k++) skQueue.push({t:k * .25, f:tickRain});
    parts.push({flash:true, x:P.x, y:P.y, r:R0, t:.35, max:.35, col:CH.color});
  } else if(id === 'marker'){
    for(let k = 0; k < 4; k++) fireBeam(P.face + k * Math.PI / 2, 760, 30, 24 * S, .4);
    skQueue.push({t:.25, f:() => { for(let k = 0; k < 4; k++) fireBeam(P.face + Math.PI / 4 + k * Math.PI / 2, 760, 22, 16 * S, .35); }});
  }
  hitstop = Math.max(hitstop, .04); sfx('evo'); vibrate(25);
}
function doUlt(){
  if(state !== 'play' || P.ult < ULT_NEED) return;
  P.ult = 0; P.inv = Math.max(P.inv, 1.2); P.ultLock = 1.5;
  if(P.p.sachet){ P.sachetT = SACHET_T; save.stats.sachets = (save.stats.sachets || 0) + 1; }
  const S = skScale();
  for(const e of enemies){ if(e.dead) continue; const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy) || 1;
    if(e.boss) damage(e, e.maxHp * .05 / P.dmgMul, 0, 0, 'ult'); else if(d < 560) damage(e, (e.elite ? 120 : 45) * S, dx / d * 420, dy / d * 420, 'ult'); }
  eshots.length = 0;
  for(let i = 0; i < 4; i++) parts.push({ring:true, x:P.x, y:P.y, r:20 + i * 40, max:720, t:.5 + i * .1, col:i % 2 ? '#FF9EDB' : '#FFD23F'});
  for(let i = 0; i < 24; i++){ const a = Math.random() * TAU, r = rnd(40, 420); bloom(P.x + Math.cos(a) * r, P.y + Math.sin(a) * r, false); }
  for(let i = 0; i < 70; i++){ const a = Math.random() * TAU, sp = rnd(160, 620); parts.push({petal:true, x:P.x + Math.cos(a) * 20, y:P.y + Math.sin(a) * 20, vx:Math.cos(a + .9) * sp, vy:Math.sin(a + .9) * sp, r:rnd(4, 8), t:rnd(.8, 1.4), max:1.4, col:i % 2 ? '#FF9EDB' : '#FFD23F', spin:rnd(-8, 8), rot:a}); }
  parts.push({flash:true, x:P.x, y:P.y, r:700, t:.45, max:.45, col:'#FFE6F4'});
  sfx('bigkill'); shake = 1; hitstop = .12; vibrate([60, 40, 120]); toast('꽃폭풍', true);
}
function updateSkills(dt){
  if(P.p.shield && !P.shieldOn){ P.shieldT = (P.shieldT || 0) + dt; if(P.shieldT >= 14 - P.p.shield * 1.6){ P.shieldOn = true; P.shieldT = 0; bfx.push({ring:true, x:P.x, y:P.y, t:0, max:.3, r:40, col:'#E0352B', w:3}); } }
  P.dashCd = Math.max(0, (P.dashCd || 0) - dt); P.skCd = Math.max(0, (P.skCd || 0) - dt); P.ultLock = Math.max(0, (P.ultLock || 0) - dt);
  if(P.dashT > 0){
    P.dashT -= dt; P.x += P.dvx * dt; P.y += P.dvy * dt;
    if(P.p.trail){ const lv = P.p.trail; P.trailAcc = (P.trailAcc || 0) + Math.hypot(P.dvx, P.dvy) * dt; while(P.trailAcc >= 24){ P.trailAcc -= 24; const pt = .9 + lv * .15; pools.push({x:P.x + rnd(-4, 4), y:P.y + rnd(-4, 4), r:18 + lv * 2.5, t:pt, max:pt, tick:0, ink:true, dmg:5 + lv * 3 + P.lv * .4, trail:true}); } }
    if(Math.random() < .8) parts.push({x:P.x + rnd(-6, 6), y:P.y + rnd(-6, 6), vx:0, vy:0, r:rnd(4, 8), t:.35, col:CH.color});
    P.ghostT = (P.ghostT || 0) - dt; if(P.ghostT <= 0){ P.ghostT = .03; parts.push({ghost:true, x:P.x, y:P.y, r:P.r, t:.28, max:.28, col:CH.color}); }
    for(const e of enemies){ if(e.dead || P.dashHit.has(e)) continue; if(Math.hypot(e.x - P.x, e.y - P.y) < e.r + P.r + 10){ P.dashHit.add(e); damage(e, 8 * skScale(), P.dvx * .4, P.dvy * .4, 'dash'); } }
  }
  for(let i = skQueue.length - 1; i >= 0; i--){ const q = skQueue[i]; q.t -= dt; if(q.t <= 0){ skQueue.splice(i, 1); q.f(); } }
}
const skPrev = {};
function skillHud(){
  const set = (id, k, num, cls) => { const el = $(id); el.style.setProperty(id === 'skUlt' ? '--u' : '--k', k.toFixed(3)); const n = el.querySelector('.cdn'); if(n) n.textContent = num || '';
    if(id !== 'skUlt') el.classList.toggle('cooling', k > .001); if(cls) for(const c in cls) el.classList.toggle(c, cls[c]); };
  const pop = id => { const el = $(id); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); };
  const mk = SKILL[CH.id].cd * P.cdMul, sk = P.skCd / mk;
  if(skPrev.sk > 0 && sk === 0) pop('skMain'); skPrev.sk = sk;
  set('skMain', sk, P.skCd > 0 ? Math.ceil(P.skCd) + '' : '', {aw:(P.skN || 0) % 4 === 3});
  const pn = (P.skN || 0) % 4; if(skPrev.pn !== pn){ skPrev.pn = pn; const el = $('skMain').querySelector('.awp'); if(el) el.innerHTML = [0, 1, 2].map(i => `<b class="${i < pn ? 'on' : ''}"></b>`).join(''); }
  set('skDash', P.dashCd / (DASH_CD * P.cdMul));
  const u = Math.min(1, P.ult / ULT_NEED); if(skPrev.u < 1 && u >= 1) pop('skUlt'); skPrev.u = u;
  set('skUlt', u, '', {ready:u >= 1});
}
function skillIcons(){
  $('skDash').querySelector('.ic').innerHTML = svg('speed');
  $('skMain').querySelector('.ic').innerHTML = svg(SKILL[CH.id].icon);
  $('skUlt').querySelector('.ic').innerHTML = svg('luck');
  $('skName').textContent = SKILL[CH.id].name;
}
const tapBtn = (id, fn) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); });
tapBtn('skDash', () => doDash()); tapBtn('skMain', () => doSkill()); tapBtn('skUlt', () => doUlt());

/* ───────── 입력 ───────── */
const keys = {};
addEventListener('keydown', e => {
  keys[e.code] = true;
  if(e.code === 'Escape' || e.code === 'KeyP'){ if(state === 'play') pause(); else if(state === 'pause') resume(); }
  if(state === 'level' && /^Digit[1-4]$/.test(e.code)){ const b = $('cards').children[+e.code.slice(5) - 1]; if(b) b.click(); }
  if(state === 'level' && e.code === 'KeyR') $('rerollBtn').click();
  if(state === 'chest' && (e.code === 'Enter' || e.code === 'Space')) $('chestOk').click();
  else if(state === 'play' && !e.repeat){ if(e.code === 'Space' || e.code === 'KeyK' || e.code === 'ShiftLeft'){ e.preventDefault(); doDash(); } if(e.code === 'KeyL' || e.code === 'KeyE' || e.code === 'KeyJ') doSkill(); if(e.code === 'KeyQ' || e.code === 'KeyI') doUlt(); }
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for(const k in keys) keys[k] = false; if(state === 'play') pause(); });
document.addEventListener('visibilitychange', () => { if(document.hidden && state === 'play') pause(); });
const stick = {on:false, id:null, ox:0, oy:0, x:0, y:0};
cv.addEventListener('pointerdown', e => {
  if(state !== 'play' || stick.on) return;
  stick.on = true; stick.id = e.pointerId; stick.ox = stick.x = e.clientX; stick.oy = stick.y = e.clientY;
  try{ cv.setPointerCapture(e.pointerId); }catch(_){}
  $('hint').style.opacity = 0;
});
cv.addEventListener('pointermove', e => { if(stick.on && e.pointerId === stick.id){ stick.x = e.clientX; stick.y = e.clientY; } });
const endStick = e => { if(e.pointerId === stick.id){ stick.on = false; stick.id = null; } };
cv.addEventListener('pointerup', endStick); cv.addEventListener('pointercancel', endStick);

/* ───────── 게임 상태 ───────── */
let state = 'menu';
let tapes = [], tapeLast = null;
let P, CH, ST, enemies, bullets, eshots, gems, parts, flowers, texts, pools, chests, beams, swings, clips, goo = [], rains = [], planes = [], bottles = [], compasses = [], staples = [], rulers = [];
let bfx = [];
let time, kills, spawnAcc, nextId, shake, hitstop, pendingLv, rerolls, events, boss, lastHitAt, run;

function lvlOf(k){ return P.w[k] || P.p[k] || 0; }
function recalc(){
  const s = save.shop, pv = k => P.p[k] || 0;
  P.dmgMul = (1 + .05 * (s.power || 0)) * (1 + .12 * pv('power'));
  P.areaMul = 1 + .1 * pv('area');
  P.cdMul = Math.pow(.92, pv('haste')) * (CH.id === 'marker' ? .92 : 1);
  P.speed = 170 * CH.speed * (1 + .04 * (s.speed || 0)) * (1 + .1 * pv('speed')) * (1 + .03 * pv('wind'));
  P.projMul = 1 + .12 * pv('wind');
  P.magnet = 100 * (1 + .1 * (s.magnet || 0)) * (1 + .35 * pv('magnet'));
  P.xpMul = 1 + .06 * (s.growth || 0);
  P.crit = .05 + .03 * (s.luck || 0) + .04 * pv('luck');
  P.luck = (s.luck || 0) + pv('luck');
  const maxHp = Math.round(CH.hp * (1 + .1 * (s.hp || 0)) + 20 * pv('heart'));
  if(P.maxHp) P.hp += Math.max(0, maxHp - P.maxHp);
  P.maxHp = maxHp; P.hp = Math.min(P.hp || maxHp, maxHp);
  P.regen = .3 + .5 * pv('heart');
}

function newRun(charId, stageId){
  CH = CHARS.find(c => c.id === charId) || CHARS[0];
  ST = STAGES[stageId] || STAGES[0];
  P = {x:0, y:0, r:14, hp:0, maxHp:0, lv:1, xp:0, next:xpNeed(1), inv:0, face:0, fx:1, fy:0, w:{}, p:{}, evo:{}, cd:{}, orbA:0, regenT:0,
       revive:save.shop.revive ? 1 : 0, moved:0};
  P.w[CH.weapon] = 1;
  recalc(); P.hp = P.maxHp;
  critters = []; enemies = []; stains = []; splats = []; bullets = []; eshots = []; gems = []; parts = []; flowers = []; texts = []; pools = []; goo = []; tapes = []; tapeLast = null; chests = []; bottles = []; staples = []; rulers = []; compasses = []; beams = []; swings = []; clips = []; rains = []; planes = [];
  time = 0; kills = 0; spawnAcc = 0; nextId = 1; shake = 0; hitstop = 0; pendingLv = 0; boss = null; lastHitAt = 0; bfx = [];
  rerolls = save.shop.reroll || 0;
  run = {charId:CH.id, stage:ST.id, evolved:0, noHitBest:0, win:false, chestsOpened:0, bosses:0};
  run.endless = selMode === 'endless'; run.cycle = 0;
  events = makeEvents(0);
}
function makeEvents(base){
  return [
    {t:60, f:() => ring(16, 'blot'), msg:'얼룩이 둘러싸요'},
    {t:120, f:() => spawnEnemy('elite'), msg:'정예 얼룩이 다가와요', big:true},
    {t:180, f:() => stream(28), msg:'잉크가 쏟아져요'},
    {t:240, f:() => spawnEnemy('elite'), msg:'정예 얼룩이 다가와요', big:true},
    {t:300, f:() => ring(30, 'big'), msg:'큰 얼룩 무리예요'},
    {t:360, f:() => { spawnEnemy('elite'); spawnEnemy('elite'); }, msg:'정예 얼룩 둘이 와요', big:true},
    {t:420, f:() => stream(44), msg:'잉크가 쏟아져요'},
    {t:480, f:() => { spawnEnemy('elite'); ring(24, ST.kinds.includes('dash') ? 'dash' : 'drop'); }, msg:'정예와 돌격대', big:true},
    {t:540, f:() => ring(40, 'blot'), msg:'마지막 1분이에요'},
    {t:RUN_LEN, f:spawnBoss, msg:ST.boss === 'queen' ? '번짐 여왕이 나타났어요' : ST.boss === 'scribe' ? '묵향 서예가가 붓을 들었어요' : '먹물 군주가 나타났어요', big:true}
  ].map(e => Object.assign(e, {t:e.t + base}));
}
function xpNeed(lv){ return Math.floor(4 + lv * 3 + Math.pow(lv, 1.6)); }

/* ───────── 적 ───────── */
const ENEMY = {
  blot:  {r:13, hp:10, spd:72,  dmg:9,  xp:1, col:'#2B2D33'},
  drop:  {r:9,  hp:6,  spd:122, dmg:7,  xp:1, col:'#46474C'},
  big:   {r:23, hp:42, spd:54,  dmg:15, xp:4, col:'#1F2026'},
  spit:  {r:14, hp:18, spd:66,  dmg:8,  xp:2, col:'#3A2F55'},
  dash:  {r:15, hp:24, spd:60,  dmg:14, xp:3, col:'#4A2B2B'},
  mist:  {r:16, hp:14, spd:84,  dmg:8,  xp:2, col:'#2E4A66', alpha:.75},
  snail: {r:17, hp:34, spd:46,  dmg:10, xp:3, col:'#23343F'},
  pot:   {r:20, hp:80, spd:30,  dmg:12, xp:6, col:'#1E3554'},
  seal:  {r:19, hp:60, spd:40,  dmg:10, xp:5, col:'#3B1715'},
  eraser:{r:16, hp:36, spd:96,  dmg:8,  xp:4, col:'#5A2E3E'},
  thief: {r:16, hp:26, spd:118, dmg:6,  xp:3, col:'#2B2440'},
  fuse:  {r:15, hp:22, spd:92,  dmg:6,  xp:3, col:'#3A1F1A'},
  twin:  {r:14, hp:26, spd:80,  dmg:7,  xp:3, col:'#1F2A44'},
  split: {r:21, hp:34, spd:58,  dmg:9,  xp:2, col:'#24304A'},
  vortex:{r:21, hp:70, spd:36,  dmg:9,  xp:6, col:'#2A1F4A'},
  leech: {r:12, hp:30, spd:104, dmg:3,  xp:4, col:'#5A1F3A'},
  shell: {r:18, hp:95, spd:58, dmg:9, xp:8, col:'#2F4A3A'},
  mender:{r:15, hp:46, spd:62,  dmg:6,  xp:7, col:'#3F8F5A'},
  trick: {r:16, hp:58, spd:70,  dmg:7,  xp:9, col:'#3A2A5A'},
  balloon:{r:17, hp:40, spd:44, dmg:6, xp:6, col:'#3A2F55'},
  nib:   {r:15, hp:44, spd:64,  dmg:6,  xp:7, col:'#1C2A44'},
  snip:  {r:16, hp:52, spd:88,  dmg:7,  xp:7, col:'#3A4250'},
  lead:  {r:16, hp:50, spd:96,  dmg:6,  xp:7, col:'#3A3D45'},
  stamp: {r:17, hp:56, spd:70,  dmg:7,  xp:7, col:'#7A1F1A'},
  ripple:{r:17, hp:54, spd:60,  dmg:6,  xp:7, col:'#2A4A6A'},
  prism:{r:17, hp:56, spd:58,  dmg:6,  xp:7, col:'#4A3A7A'},
  boomer:{r:16, hp:52, spd:66,  dmg:6,  xp:7, col:'#3A5A4A'},
  spider:{r:15, hp:50, spd:74,  dmg:6,  xp:7, col:'#2E2A3E'},
  moon:  {r:16, hp:54, spd:62,  dmg:6,  xp:7, col:'#2A3350'},
  seeker:{r:15, hp:48, spd:60,  dmg:6,  xp:7, col:'#3B2A5C'},
  lasso: {r:15, hp:52, spd:64,  dmg:6,  xp:7, col:'#6B3A1E'},
  mortar:{r:16, hp:50, spd:56,  dmg:6,  xp:7, col:'#3E4A2A'},
  sweep:{r:16, hp:52, spd:60,  dmg:6,  xp:7, col:'#2A4A5A'},
  pinwheel:{r:15, hp:50, spd:58,  dmg:6,  xp:7, col:'#5A3A7A'},
  cross:{r:15, hp:50, spd:62,  dmg:6,  xp:7, col:'#5A2A3E'},
  cone:{r:15, hp:52, spd:60,  dmg:6,  xp:7, col:'#3E4A2A'},
  parasol:{r:16, hp:54, spd:58,  dmg:6,  xp:7, col:'#2E5A6E'},
  checker:{r:15, hp:52, spd:60,  dmg:6,  xp:7, col:'#3A3A48'},
  search:{r:16, hp:52, spd:58,  dmg:6,  xp:7, col:'#3A4F8A'},
  tide:{r:16, hp:54, spd:56,  dmg:6,  xp:7, col:'#2E7FA8'},
  bouncer:{r:16, hp:52, spd:58,  dmg:6,  xp:7, col:'#0E8A7E'},
  tagger:{r:16, hp:50, spd:60,  dmg:6,  xp:7, col:'#D9480F'},
  iris:{r:16, hp:52, spd:58,  dmg:6,  xp:7, col:'#5F3DC4'},
  statue:{r:16, hp:54, spd:56,  dmg:6,  xp:7, col:'#1098AD'},
  signpost:{r:16, hp:52, spd:58,  dmg:6,  xp:7, col:'#E8590C'},
  fence:{r:16, hp:54, spd:56,  dmg:6,  xp:7, col:'#5C940D'},
  blinds:{r:16, hp:52, spd:58,  dmg:6,  xp:7, col:'#1864AB'},
  tracks:{r:16, hp:52, spd:58,  dmg:6,  xp:7, col:'#5F3DC4'},
  scope:{r:16, hp:52, spd:58,  dmg:6,  xp:7, col:'#E8590C'},
  leash:{r:16, hp:52, spd:58,  dmg:6,  xp:7, col:'#0B7285'},
  quadrant:{r:16, hp:52, spd:58,  dmg:6,  xp:7, col:'#5F3DC4'},
  gaze:{r:16, hp:52, spd:58,  dmg:6,  xp:7, col:'#C2255C'},
  hurdle:{r:16, hp:52, spd:58,  dmg:6,  xp:7, col:'#E67700'},
  carousel:{r:16, hp:56, spd:56,  dmg:6,  xp:7, col:'#AE3EC9'},
  compass:{r:16, hp:54, spd:56,  dmg:6,  xp:7, col:'#1971C2'},
  zigzag:{r:16, hp:54, spd:56,  dmg:6,  xp:7, col:'#F08C00'},
  tiptoe:{r:16, hp:54, spd:56,  dmg:6,  xp:7, col:'#6741D9'},
  peekaboo:{r:16, hp:54, spd:56,  dmg:6,  xp:7, col:'#0C8599'},
  shade:{r:16, hp:54, spd:56,  dmg:6,  xp:7, col:'#E67700'},
  dare:{r:16, hp:54, spd:56,  dmg:6,  xp:7, col:'#C2255C'},
  crowd:{r:16, hp:54, spd:56,  dmg:6,  xp:7, col:'#5F3DC4'},
  flee:{r:16, hp:54, spd:56,  dmg:6,  xp:7, col:'#0C8599'},
  loop:{r:16, hp:54, spd:56,  dmg:6,  xp:7, col:'#D9480F'},
  bead:{r:16, hp:54, spd:56,  dmg:6,  xp:7, col:'#AE3EC9'},
  glutton:{r:17, hp:56, spd:54,  dmg:6,  xp:7, col:'#D9480F'},
  wink:{r:16, hp:54, spd:56,  dmg:6,  xp:7, col:'#E64980'},
  hoop:{r:16, hp:54, spd:56,  dmg:6,  xp:7, col:'#0CA678'},
  drum:{r:17, hp:60, spd:54,  dmg:6,  xp:7, col:'#C92A2A'},
  pincer:{r:16, hp:54, spd:58,  dmg:6,  xp:7, col:'#C2410C'},
  tracer:{r:15, hp:50, spd:62,  dmg:6,  xp:7, col:'#5B3A7A'},
  decoy: {r:16, hp:1,  spd:96,  dmg:5,  xp:0, col:'#3A2A5A'},
  elite: {r:34, hp:320, spd:64, dmg:22, xp:30, col:'#17181C', elite:true},
  king:  {r:62, hp:9000, spd:55, dmg:30, xp:0, col:'#111216', boss:true, name:'먹물 군주'},
  queen: {r:58, hp:9000, spd:62, dmg:30, xp:0, col:'#1D2F4A', boss:true, name:'번짐 여왕'},
  scribe:{r:60, hp:9000, spd:50, dmg:30, xp:0, col:'#1A1410', boss:true, name:'묵향 서예가'}
};
const FOE_TIP = {bead:'구슬 얼룩: 멈춰서 "주워 와!" 하고 외치면 내 둘레 세 곳(150쯤 떨어진 곳)으로 보라 구슬이 굴러가요. 2.2초 안에 그중 하나를 밟으면 버티고 조각도 생겨요 · 못 밟으면 먹물이 터져요(이정표·나침반처럼 방향이 아니라 고를 수 있는 자리 셋)', loop:'맴돌이 얼룩: 멈춰서 "돌아 봐!" 하고 외치면 2.4초 동안 둘레에 주황 점선 고리를 그려요. 그동안 얼룩 둘레를 한쪽으로 빙 돌아 90도 넘게 돌면 버텨요 · 멈춰 있거나 곧장 오가기만 하면 맞아요(얼룩 쪽·반대쪽이 아니라 옆으로 도는 판정)', flee:'술래 얼룩: 멈춰서 "잡는다!" 하고 외치면 1.6초 뒤 먹물 손을 쭉 뻗어요. 그 순간 얼룩에게서 멀어지는 쪽으로 달리고 있으면(뒤쪽 좌우 45도 안) 손이 닿지 않아요 · 멈춰 있거나 얼룩 쪽으로 달리면 맞아요(맞불 얼룩의 반대)', crowd:'인파 얼룩: 멈춰서 "어디 있니?" 하고 두리번거리다 2초 뒤 "찾았다!" 하며 먹물을 던져요. 그 순간 다른 얼룩 바로 곁(몸 둘레 70 안)에 섞여 있으면 못 찾고 지나가요 · 혼자 떨어져 있으면 맞아요', dare:'맞불 얼룩: 멈춰서 "덤벼!" 하고 외치면 1.6초 뒤 불꽃 먹물을 뿜어요. 그 순간 얼룩 쪽으로 달려들고 있으면(앞쪽 좌우 45도 안) 기세에 눌려 버텨요 · 멈춰 있거나 도망치면 맞아요', shade:'그늘 얼룩: "그늘로!" 하면 해를 등지고 서서 제 등 뒤(나와 반대쪽)에 부채꼴 그늘을 드리워요. 2.4초 안에 얼룩을 빙 돌아 그 그늘(150 안) 속에 들어가 있으면 안전해요 · 그늘 밖이면 햇볕 먹물이 쏟아져요', peekaboo:'숨바꼭질 얼룩: "숨어!" 하면 나를 향해 점선 눈길을 그어요. 2.2초 뒤 눈길이 쏘아질 때 다른 얼룩이 그 사이를 가리고 있으면 안전해요 · 다른 얼룩 뒤로 숨어요(얼룩이 없으면 멀리 피해요)', glutton:'먹보 얼룩: "배고파!" 하면 3초 동안 입을 벌려요. 그동안 아무 얼룩이나 하나 지워 주면 배불러 잠잠해져요 · 하나도 못 지우면 먹물을 토해요(먹보 자신을 지워도 끝나요)', wink:'윙크 얼룩: "나를 봐!" 하면 1.6초 뒤 윙크를 날려요. 그 순간 얼룩 쪽을 바라보고 있어야(내가 향한 쪽이 얼룩과 맞아야) 버텨요 · 등을 돌리고 있으면 먹물이 터져요(눈맞춤 얼룩의 반대)', tiptoe:'발끝 얼룩: "살금살금…" 하면 2.4초 동안 귀를 쫑긋 세워요. 그동안 대시하면 쿵 소리에 먹물이 터져요 · 걸어서 피하는 건 괜찮으니 대시를 꾹 참아요', zigzag:'갈지자 얼룩: "흔들어!" 하면 2.2초 동안 왼쪽·오른쪽으로 방향을 두 번 바꿔 갈지자로 걸어야 해요(한쪽으로 24 넘게 갔다 되돌기) · 가만히 있거나 한쪽으로만 가면 둘레(460 안)에 먹물이 퍼져요', compass:'나침반 얼룩: "이쪽으로!" 하면 머리 위 바늘이 동서남북 한쪽을 가리켜요. 1.5초 안에 그 쪽으로 80 넘게 걸어가야 해요 · 가만히 있거나 다른 쪽으로 가면 둘레(460 안)에 먹물이 퍼져요', hoop:'훌라후프 얼룩: "후프 안으로!" 하면 제 둘레에 초록 후프 띠(150~210)를 그려요. 1.4초 뒤 후프 띠만 빼고 둘레(460 안)에 먹물이 확 퍼지니, 띠 안으로 쏙 들어가 서요 · 너무 가까워도, 띠 밖이어도 맞아요', carousel:'회전목마 얼룩: "돌아!" 하면 3초 동안 제자리에서 빙글 돌아요. 그 안에 회전목마 얼룩 둘레를 3/4바퀴(270°) 넘게 돌면 멈추고, 못 돌면 목마가 튕겨 나와 아파요(400 안) · 멀어지지 말고 둘레를 빙 돌아요', drum:'북 얼룩: "두드려!" 하면 2.5초 동안 북이 울릴 준비를 해요. 그 안에 북 얼룩을 세 번 맞히면 잠잠해지고, 못 맞히면 둥! 하고 둘레(360 안)에 큰 울림이 퍼져 아파요 · 다른 얼룩과 반대로 다가가 때려야 피해요', hurdle:'허들 얼룩: "뛰어!" 하면 내 발밑에 주황 허들을 세워요. 2초 안에 대시로 한 번 넘어야 해요. 끝까지 대시하지 않으면 허들에 걸려 먹물이 터지니, 대시를 아껴 두었다가 넘어요', gaze:'눈맞춤 얼룩: "보지 마!" 하고 커다란 눈을 뜨면 1.4초 동안 나를 노려봐요. 그동안 얼룩 쪽을 바라보면(내가 향한 쪽이 얼룩과 맞으면) 눈이 마주쳐 먹물이 터지니, 얼룩 반대쪽으로 걸어 고개를 돌려요', quadrant:'사분면 얼룩: "네 칸!" 하면 내 자리를 가운데로 십자 선을 긋고 둘레를 네 칸으로 나눠요. 1초 뒤 초록 한 칸만 빼고 세 칸이 터지니, 가운데를 벗어나 초록 칸으로 옮기거나 원 밖으로 멀리 빠져요', leash:'목줄 얼룩: "묶어라!" 하면 내 자리에 청록 말뚝을 박고 목줄을 걸어요. 2.5초 동안 말뚝에서 90 넘게 멀어지면 목줄이 끊어지며 아프니, 원 안에서 버티며 다른 얼룩을 피해요', scope:'조준경 얼룩: 멈춰서 "겨냥!" 하면 주황 조준선이 내 자리에 생겨 2초 동안 천천히 나를 따라와요. 그 뒤 0.45초 멈췄다가 그 자리를 쏘니, 계속 움직여 조준선을 떼어 놓아요', tracks:'발자국 얼룩: 멈춰서 "따라간다!" 하고 외치면 2.4초 동안 내가 밟은 자리마다 보라 발자국을 찍어요. 발자국은 0.8초 뒤 터지니 멈추지 말고 계속 걸어요. 왔던 길로 되돌아가도 맞아요', blinds:'블라인드 얼룩: 멈춰서 내 둘레에 가로 줄 일곱 개를 그어요. 진한 점선 줄이 먼저 내리치고, 곧바로 그 사이 줄이 이어서 내리쳐요. 첫 줄이 칠 땐 사이 줄에, 다음엔 첫 줄 자리로 한 칸 옮겨요', fence:'울타리 얼룩: 멈춰서 내가 달려가는 앞쪽에 가로로 긴 점선을 그어요. 0.8초 뒤 그 자리에 2.5초 동안 먹 울타리가 서요. 닿으면 먹물이 묻으니 점선이 보이면 방향을 틀어요', signpost:'이정표 얼룩: 멈춰서 내 머리 위에 커다란 화살표를 띄워요. 화살표가 굳으면 1.1초 안에 그쪽으로 달려가야 해요. 제자리에 있거나 다른 쪽으로 가면 먹물이 터져요 · 대시해도 돼요', statue:'얼음땡 얼룩: 멈춰서 커다란 눈을 뜨고 “얼음!” 하고 외친 뒤, 1.2초 동안 나를 노려봐요. 노려보는 동안 움직이면 먹물이 터져요 · 눈이 감길 때까지 그 자리에 딱 멈춰요', iris:'조리개 얼룩: 멈춰서 내 둘레에 커다란 점선 원과 바큇살 여덟 줄을 그린 뒤, 원 위의 먹방울 여덟 개를 가운데로 오므려요. 가운데에 서 있으면 반드시 맞으니, 바큇살 사이 빈틈으로 비키거나 원 밖으로 빠져요', tagger:'꼬리표 얼룩: 멈춰서 점선 끈을 내게 걸면 3초짜리 먹물 폭탄 꼬리표가 붙어요. 터지기 전에 다른 얼룩 곁으로 달려가 스치면 폭탄이 그 얼룩에게 넘어가 터져요. 꼬리표 얼룩을 지워도 떼어져요', bouncer:'튕김 얼룩: 내 둘레에 초록 점선 상자를 그린 뒤 먹공을 쏘아 보내요. 먹공은 상자 벽에 네 번 튕기며 돌아다녀요. 상자 밖으로 빠져나가면 안전해요', pincer:'집게 얼룩: 내 양옆에 평행한 점선 두 줄을 긋고, 두 먹줄이 가운데로 오므라들어요. 줄 사이에 있으면 반드시 걸리니 줄 끝 밖으로 앞뒤로 빠지거나 옆으로 멀리 나가요', tide:'밀물 얼룩: 나를 향해 가로로 긴 점선 띠를 그린 뒤 먹물 파도를 밀어 보내요. 파도는 넓지만 끝이 있으니 옆으로 크게 비키거나, 대시로 파도를 뚫고 지나가요.', search:'탐조등 얼룩: 가는 점선으로 나를 겨눈 뒤 2초 동안 긴 먹빛 줄기를 내뿜어요. 줄기는 나를 천천히 따라 도니, 줄기가 도는 방향 반대로 크게 돌아 달아나요.', tracer:'발자취 얼룩: 2초 동안 내가 지나간 자리에 보라 점선 동그라미를 남기고, 조금 뒤 그 자리마다 먹물이 차례로 터져요. 왔던 길로 되돌아가지 말고 앞으로 계속 움직여요.', checker:'바둑판 얼룩: 멈춰서 내 둘레에 바둑판 무늬를 그려요. 1초 뒤 진한 칸에서만 먹물이 솟아요. 밝은 칸으로 옮겨 서거나 바둑판 밖으로 빠져요.', parasol:'양산 얼룩: 멈춰서 양산을 펴면 둘레에 넓은 점선 고리가 생기고, 1초 뒤 고리 안에 먹비가 쏟아져요. 양산 바로 밑(안쪽 작은 원)만 비가 안 와요. 고리 밖으로 멀리 빠지거나, 거꾸로 품으로 파고들어 피해요.', cone:'부채꼴 얼룩: 멈춰서 나를 향해 부채꼴 점선을 펼친 뒤 먹물을 확 뿜어요. 부채는 가까울수록 좁으니, 점선이 보이면 옆으로 크게 돌아 부채 밖으로 빠져요', pinwheel:'바람개비 얼룩: 멈춰서 날개를 빙글 돌린 뒤 두 줄 나선으로 먹물탄을 뿌려요. 나선은 천천히 돌아가니, 탄 줄 사이 빈틈을 따라 같은 쪽으로 돌며 빠져요', sweep:'휘두름 얼룩: 멈춰서 반원 점선을 그린 뒤 긴 먹선을 반 바퀴 휘둘러요. 점선 반원 밖으로 물러나거나, 먹선이 지나간 쪽으로 돌아 들어가요', cross:'십자 먹줄 얼룩: 멈춰서 내 자리에 가로·세로 점선 십자를 그은 뒤 먹줄을 탁 튕겨요. 점선이 보이면 줄 사이 빈 칸으로 비스듬히 빠져요', mortar:'박격 얼룩: 멈춰서 몸을 떨다가 먹물 포탄 세 발을 높이 쏘아 올려요. 포탄은 내가 가는 쪽을 앞질러 떨어지니, 바닥 원이 보이면 방향을 확 꺾어요', seeker:'유도탄 얼룩: 멈춰서 보라 점을 깜빡인 뒤 나를 따라오는 먹물탄을 쏴요. 탄은 3.5초 동안 쫓아오니, 가까이 왔을 때 대시하면 놓치고 곧게 날아가 버려요', lasso:'올가미 얼룩: 멈춰서 내 둘레에 갈색 점선 원을 그려요. 0.8초 뒤 그 원이 밧줄 고리가 되어 안쪽으로 조여 와요. 점선이 보일 때 원 밖으로 걸어 나가거나, 조여 올 때 대시로 고리를 뚫고 나가요', moon:'먹달 얼룩: 둘레를 먹달 둘이 돌아요. 점선 고리가 보이면 곧 달이 멀리까지 돌아 나와요. 고리 밖으로 물러서거나 대시로 지나가요', spider:'먹실 거미: 멈춰서 가는 점선을 겨눈 뒤 먹실을 쏴요. 걸리면 2.5초 동안 거미 쪽으로 끌려가고 멀리 못 가요. 대시로 실을 끊거나 거미를 지워요', boomer:'부메랑 얼룩: 멈춰서 초록 점선을 그린 뒤 먹물 부메랑을 던져요. 부메랑은 끝까지 갔다가 되돌아오니 두 번 피해요. 날아가는 동안 얼룩을 지우면 부메랑도 사라져요', prism:'프리즘 얼룩: 멈춰서 점선 빛줄기를 그린 뒤 무지개 빛줄기를 빙그르르 한 바퀴 돌려요. 빛줄기가 다가오면 대시로 뚫고 넘거나, 줄기 끝보다 멀리 물러나요', ripple:'동심원 얼룩: 멈춰서 파란 원을 그린 뒤 둥근 물결을 바깥으로 퍼뜨려요. 물결 고리가 지나갈 때 대시로 넘거나, 원 밖으로 멀리 벗어나요', stamp:'도장 얼룩: 내 발밑에 빨간 원을 찍고 0.8초 동안 높이 뛰어올라 쾅! 원 밖으로 비키면 헛찍어요. 떨어진 뒤 잠깐 멍해서 때리기 좋아요', snip:'가위 얼룩: 가까이 오면 멈춰서 나를 지나는 빨간 십자를 그려요. 0.7초 뒤 십자 줄을 따라 싹둑! 줄 밖으로 비스듬히 비키거나 대시로 빠져나가요', lead:'흑연 두더지: 땅속 흙더미로 다가와 발밑에서 빨간 원을 그리고 솟아올라요. 원 밖으로 비키면 한동안 땅 위에 머물러요 · 그때 지워요', nib:'펜촉 저격수: 멀리 서서 빨간 조준선을 그려요. 선이 굳으면 곧 먹줄이 쭉 날아오니 옆으로 비키거나 대시로 빠져나가요', balloon:'먹물 풍선: 둥실둥실 다가와요. 터지면 사방으로 먹물 방울 여덟 개가 튀어요. 멀리서 터뜨리거나 대시로 피해요', trick:'먹 요술사: 멀찍이 맴돌며 자기와 똑같은 분신을 셋 불러내요. 분신은 살짝 비쳐 보이고 한 대면 사라져요. 진짜를 잡으면 분신이 한꺼번에 사라져요', shell:'먹 등딱지 거북: 늘 나를 향해 몸을 돌려요. 앞에서 때리면 등딱지가 막아 "팅!" 하고, 등 뒤로 돌아가면 크게 들어가요. 대시로 빙 돌아가요', leech:'먹물 거머리: 닿으면 몸에 달라붙어 발이 느려지고 체력을 조금씩 빨아요. 대시하면 한꺼번에 털어 내요', mender:'풀칠 수선공: 멀찍이 떨어져 다친 얼룩을 풀로 붙여 고쳐 줘요. 초록 실이 보이면 먼저 쫓아가 지우세요', vortex:'먹물 소용돌이: 가까이 가면 빙글빙글 몸이 빨려 들어가요. 대시하면 끌림을 벗어나고, 쓰러뜨리면 주변 얼룩까지 휩쓸어요', split:'갈래 먹방울: 터뜨리면 두 갈래로 나뉘고, 한 번 더 나뉘어요. 일곱 조각을 5초 안에 모두 지우면 조각을 더 줘요', twin:'먹줄 쌍둥이: 둘이 먹줄로 이어져 다녀요. 줄에 닿으면 아파요. 대시로 줄을 끊거나, 1.5초 안에 둘 다 잡으면 조각을 더 줘요', fuse:'먹물 폭죽: 가까이 오면 심지에 불이 붙어 1초 뒤 터져요. 물러서거나, 먼저 터뜨려 둘레 얼룩을 함께 날려요', thief:'조각 도둑: 떨어진 조각을 주워 자루에 담고 도망쳐요. 잡으면 담은 조각을 1.5배로 돌려줘요', eraser:'지우개 얼룩: 피운 꽃을 지우며 커져요. 꽃을 먹기 전에 잡으면 꽃이 돌아와요', snail:'번짐 달팽이: 지나간 자리에 끈적한 잉크를 남겨요. 밟으면 느려져요', pot:'잉크병 얼룩: 멈춰 서서 물방울 얼룩을 낳아요. 먼저 깨요', seal:'낙관 도장: 붉은 원이 보이면 그 자리로 뛰어내려 찍어요. 원 밖으로 피해요'};
function makeEnemy(kind, x, y){
  const d = ENEMY[kind], t = time / 60;
  const hpScale = ST.hp * (1 + t * .42 + t * t * .035) * (d.boss ? 1 / (1 + t * .42 + t * t * .035) : 1);
  const e = Object.assign({}, d, {id:nextId++, kind, x, y, hp:d.hp * hpScale, xp:d.boss ? d.xp : d.xp * (1 + t * .15), spd:d.spd * (d.boss || d.elite ? 1 : 1 + t * .04), hit:0, kx:0, ky:0,
    wob:Math.random() * TAU, seed:Math.random() * 100, cd:rnd(1, 3), st:0, ohit:0});
  e.maxHp = e.hp; e.born = time;
  if(FOE_TIP[kind] && !(save.seenFoe || {})[kind]){ save.seenFoe = save.seenFoe || {}; save.seenFoe[kind] = 1; const wait = Math.max(900, (makeEnemy.tipAt || 0) - performance.now()); makeEnemy.tipAt = performance.now() + wait + 3200; setTimeout(() => toast(FOE_TIP[kind], true), wait); }
  enemies.push(e); return e;
}
function edgePoint(extra){
  const a = Math.random() * TAU, d = Math.hypot(W, H) / zoom / 2 + (extra || 60);
  return [P.x + Math.cos(a) * d, P.y + Math.sin(a) * d];
}
function spawnEnemy(kind){ const [x, y] = edgePoint(); return makeEnemy(kind, x, y); }
// 먹줄 쌍둥이: 두 마리가 먹줄로 이어져 플레이어 양옆으로 벌어지며 다가와요
function spawnTwins(){ const [x, y] = edgePoint(); const a = makeEnemy('twin', x, y), b = makeEnemy('twin', x + rnd(-40, 40), y + rnd(-40, 40)); a.mate = b; b.mate = a; a.side = 1; b.side = -1; return [a, b]; }
// 갈래 먹방울: 쓰러지면 두 갈래로 나뉘어 튀어 나가요(두 번까지). 한 가족 일곱 조각을 5초 안에 지우면 보너스
function splitBlob(e){
  save.stats.splits = (save.stats.splits || 0) + 1; if(save.stats.splits >= 60) grantAch('split60');
  const f = e.fam || {left:1, t0:time}; if(f.t0 == null) f.t0 = time; f.left--;
  if(f.left <= 0 && time - f.t0 <= 5){ save.stats.splitWipes = (save.stats.splitWipes || 0) + 1; if(save.stats.splitWipes >= 5) grantAch('splitWipe5');
    for(let i = 0; i < 5; i++) gems.push({x:e.x + rnd(-24, 24), y:e.y + rnd(-24, 24), v:3, big:true}); texts.push({x:e.x, y:e.y - 26, v:'갈래 정리!', t:1, crit:true}); puff(e.x, e.y, '#9FC3FF', 16, 220); }
  const g = e.gen || 0; if(g >= 2) return;
  const a0 = Math.random() * TAU;
  for(let i = 0; i < 2; i++){ const a = a0 + i * Math.PI, c = makeEnemy('split', e.x + Math.cos(a) * e.r * .6, e.y + Math.sin(a) * e.r * .6);
    c.gen = g + 1; c.fam = f; c.r = g === 0 ? 14 : 9; c.hp = c.maxHp = e.maxHp * .42; c.spd = e.spd * (g === 0 ? 1.3 : 1.7); c.dmg = Math.max(4, e.dmg * .7); c.xp = e.xp * .6; c.kx = Math.cos(a) * 260; c.ky = Math.sin(a) * 260; c.hit = .12; }
  puff(e.x, e.y, '#6F8FC9', 8, 160);
}
function twinLine(e){ const m = e.mate; return m && !m.dead && !e.cut && !m.cut && e.id < m.id ? m : null; }
function ring(n, kind){ const d = Math.hypot(W, H) / zoom / 2 + 30; for(let i = 0; i < n; i++){ const a = i / n * TAU; makeEnemy(kind, P.x + Math.cos(a) * d, P.y + Math.sin(a) * d); } }
function stream(n){
  const a = Math.random() * TAU, d = Math.hypot(W, H) / zoom / 2 + 40;
  for(let i = 0; i < n; i++){ const e = makeEnemy('drop', P.x + Math.cos(a) * d + rnd(-80, 80), P.y + Math.sin(a) * d + rnd(-80, 80)); e.spd *= 1.3; }
}
const BOSS_SUB = {king:'먹물을 다스리는 검은 왕', queen:'물감을 번지게 하는 여왕', scribe:'붓 한 획으로 정원을 가르는 서예가'};
function spawnBoss(){
  const ba = Math.random() * TAU, x = P.x + Math.cos(ba) * 280, y = P.y + Math.sin(ba) * 220;
  boss = makeEnemy(ST.boss, x, y); boss.rise = boss.riseMax = 1.6;
  bfx.push({pool:true, x, y, t:0, max:2.2, r:boss.r * 2.4});
  for(let i = 0; i < 3; i++) bfx.push({ring:true, x, y, t:-i * .25, max:.8, r:boss.r * 4, col:'#E0352B'});
  const bc = $('bossCard'); if(bc){ $('bcName').textContent = boss.name; $('bcSub').textContent = BOSS_SUB[ST.boss] || ''; bc.classList.remove('on'); void bc.offsetWidth; bc.classList.add('on'); }
  boss.hp = boss.maxHp = 9000 * ST.hp * Math.pow(2.2, run.cycle || 0);
  $('bossName').textContent = boss.name; $('bossBar').hidden = false;
  Music.mode = 'boss'; sfx('boss'); shake = Math.max(shake, .6);
  // 잔챙이 정리
  for(const e of enemies) if(!e.boss && !e.elite && Math.random() < .6){ e.dead = true; puff(e.x, e.y, e.col, 4); }
  $('goal').textContent = '보스를 물리쳐요';
}
function nearestEnemy(x, y, maxD){
  let best = null, bd = maxD * maxD;
  for(const e of enemies){ if(e.dead || (e.kind === 'lead' && leadHidden(e))) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if(d < bd){ bd = d; best = e; } }
  return best;
}
const SHELL_TURN = 1.25, SHELL_ARC = 1.05;
const HG_N0 = 22, HG_T0 = 2.5, HG_SLOW = .5; // 모래시계: 22마리(레벨마다 -3)마다 2.5초(레벨마다 +.5) 얼룩 절반 속도
const FLOWB_GAP = 1.2, FLOWB_CAP0 = 15, FLOWB_PEAK = 50; // 흐르는 붓: 1.2초 안에 이어 지우면 +1%씩(최대 15+5×레벨%), 50 이으면 한 번 셈
const SEEP_P0 = .07, SEEP_T = 3, SEEP_TICK = .5, SEEP_DMG0 = 3; // 스미는 먹: 맞힐 때 (7+3×레벨)% 확률로 3초 동안 0.5초마다 (3+레벨) 피해
const flowbOn = () => P.p && P.p.flowb && P.flowN > 0 && time - P.flowAt <= FLOWB_GAP;
const BM_LOW = .25, BM_CD0 = 90; // 책갈피: 체력 25% 아래로 떨어지면 버팀(90초, 레벨마다 -12초)
const BLOT_R0 = 90, BLOT_CD0 = 5; // 압지: 둘레 먹물 탄 흡수
function blotR(){ return (BLOT_R0 + (P.p.blotter || 1) * 12) * (P.areaMul || 1); }
const STILL_WAIT = .7, STILL_R0 = 70; // 고요한 먹: 0.7초 멈추면 샘이 번져요
const BALLOON_N = 8, BALLOON_SAFE = 170; // 먹물 풍선: 터지면 방울 8개, 170 밖에서 터뜨리면 안전
const TRICK_CD = 6.5, TRICK_N = 3, DECOY_LIFE = 9; // 먹 요술사: 분신 셋, 분신은 9초 뒤 사라짐
const SNIP_CD = 3.2, SNIP_WARN = .7, SNIP_NEAR = 130, SNIP_LEN = 230, SNIP_W = 12, SNIP_DMG = 14; // 가위 얼룩
const STAMP_CD = 4.2, STAMP_NEAR = 300, STAMP_T = .8, STAMP_R = 60, STAMP_DMG = 13, STAMP_DAZE = 1.2; // 도장 얼룩
const SPIDER_CD = 5, SPIDER_NEAR = 260, SPIDER_WARN = .6, SPIDER_T = 2.5, SPIDER_LEN = 150, SPIDER_REEL = 70; // 먹실 거미: 점선 예고 → 먹실에 묶이면 2.5초 동안 150 밖으로 못 가고 70씩 끌려가요, 대시로 끊어요
const MOON_CD = 4.5, MOON_NEAR = 230, MOON_WARN = .6, MOON_T = 1.8, MOON_IN = 40, MOON_FAR = 150, MOON_OR = 11, MOON_DMG = 10, MOON_SPIN = 2.4, MOON_HITCD = .8; // 먹달 얼룩: 달 둘이 둘레를 돌다가 점선 예고 → 1.8초 동안 150까지 넓게 돌아요
const PIN_CD = 5.5, PIN_NEAR = 300, PIN_WARN = .6, PIN_T = 1.8, PIN_GAP = .1, PIN_SPD = 150, PIN_DMG = 6; // 바람개비 얼룩: 두 갈래 나선 먹물탄을 1.8초 동안
const SWEEP_CD = 5, SWEEP_NEAR = 220, SWEEP_WARN = .7, SWEEP_T = .9, SWEEP_LEN = 230, SWEEP_W = 12, SWEEP_DMG = 10; // 휘두름 얼룩: 나를 가운데 둔 반원(±90°)을 0.9초에 쓸어요
const sweepAng = e => e.sa + e.sdir * (-Math.PI / 2 + Math.PI * (1 - Math.max(0, e.ss) / SWEEP_T));
const CROSS_CD = 4.8, CROSS_NEAR = 300, CROSS_WARN = .75, CROSS_T = .3, CROSS_W = 14, CROSS_LEN = 260, CROSS_DMG = 10; // 십자 먹줄 얼룩: 내 자리에 십자 예고 뒤 가로·세로 먹줄(폭 ±14, 길이 ±260)
const TIDE_CD = 6, TIDE_NEAR = 260, TIDE_WARN = .8, TIDE_T = 1, TIDE_LEN = 360, TIDE_HW = 100, TIDE_TH = 16, TIDE_DMG = 10; // 밀물 얼룩: 점선 띠 예고 → 1초 동안 폭 200 먹물 파도가 나를 향해 360까지 밀려와요(한 번 10)
const TAG_CD = 7, TAG_NEAR = 240, TAG_WARN = .7, TAG_T = 3, TAG_PASS = 34, TAG_DMG = 10, TAG_BOOM = 30; // 꼬리표 얼룩: 점선 끈 .7초 → 내게 3초 폭탄 꼬리표, 다른 얼룩(몸 + 34 안)에 스치면 넘겨 그 얼룩이 30 피해, 시간 끝나면 내가 10 피해
const KB_CD = 6, KB_NEAR = 280, KB_WARN = .7, KB_W = 170, KB_H = 130, KB_N = 4, KB_SPD = 280, KB_DMG = 9, KB_T = 5; // 튕김 얼룩: 내 자리 둘레 340×260 점선 상자 → 먹공이 상자 벽에 4번 튕기며 돌아요(맞으면 9)
const BLIND_CD = 7, BLIND_NEAR = 300, BLIND_WARN = .8, BLIND_GAP = .7, BLIND_W = 48, BLIND_K = 3, BLIND_HALF = 320, BLIND_DMG = 10; // 블라인드 얼룩: 내 둘레 가로 줄 7개(폭 48) 예고 → 0.8초에 짝수 줄, 0.7초 뒤 홀수 줄이 내리침(한 번만 맞음)
const QD_CD = 7, QD_NEAR = 280, QD_WARN = 1, QD_R = 170, QD_MID = 14, QD_DMG = 10; // 사분면 얼룩: 1초 예고(내 자리 중심 십자·초록 안전 칸 하나) → 반지름 170 안 나머지 세 칸(가운데 14 포함) 한 번 터짐
const GZ_CD = 7, GZ_NEAR = 300, GZ_WARN = .8, GZ_T = 1.4, GZ_A = Math.PI * 5 / 18, GZ_R = 460, GZ_DMG = 10; // 눈맞춤 얼룩: 0.8초 예고 → 1.4초 동안 내가 바라보는 쪽(P.face)이 얼룩 쪽 ±50도면(460 안) 한 번 피해, 끝까지 안 마주치면 gazeAvoid
const PB_CD = 8, PB_NEAR = 300, PB_WARN = .7, PB_T = 2.2, PB_DMG = 10, PB_FAR = 460, PB_PAD = 14; // 숨바꼭질 얼룩: 0.7초 예고 → 2.2초 뒤 얼룩→나 사이를 다른 얼룩이 가리고 있으면(선분까지 거리 < 그 얼룩 반지름+14) 버팀(peekabooHide), 아니면 460 안 한 번 피해
function pbCover(e){ const ax = e.x, ay = e.y, bx = P.x - ax, by = P.y - ay, L2 = bx * bx + by * by; if(L2 < 1) return null; for(const o of enemies){ if(o === e || o.dead) continue; const t = ((o.x - ax) * bx + (o.y - ay) * by) / L2; if(t <= .05 || t >= .95) continue; const qx = ax + bx * t - o.x, qy = ay + by * t - o.y; if(qx * qx + qy * qy < (o.r + PB_PAD) * (o.r + PB_PAD)) return o; } return null; }
const BD_CD = 8, BD_NEAR = 300, BD_WARN = .7, BD_T = 2.2, BD_DMG = 10, BD_FAR = 460, BD_D = 150, BD_R = 34; // 구슬 얼룩: 0.7초 예고 → 내 둘레 세 곳(150, 120° 간격·무작위 회전)에 구슬, 2.2초 안에 하나라도 34 안에 들면 버팀(beadGrab, 조각 +2), 아니면 460 안 한 번 피해
function beadSpots(){ const a0 = Math.random() * TAU, out = []; for(let i = 0; i < 3; i++){ const a = a0 + i * TAU / 3; out.push({x:P.x + Math.cos(a) * BD_D, y:P.y + Math.sin(a) * BD_D}); } return out; }
function beadTouch(e){ if(e.bdGot || !e.bdS) return false; for(const b of e.bdS){ if(Math.hypot(P.x - b.x, P.y - b.y) < BD_R + P.r){ e.bdGot = true; gems.push({x:b.x, y:b.y, v:2}); puff(b.x, b.y, '#AE3EC9', 8, 120); sfx('pick'); texts.push({x:b.x, y:b.y - 20, v:'구슬 주웠어요!', t:.6}); return true; } } return false; }
const LP_CD = 8, LP_NEAR = 300, LP_WARN = .7, LP_T = 2.4, LP_DMG = 10, LP_FAR = 460, LP_ARC = Math.PI / 2; // 맴돌이 얼룩: 0.7초 예고 → 2.4초 동안 얼룩 둘레로 내가 돈 각도를 모아(e.lpS), 끝날 때 |합| ≥ 90°면 버팀(loopRun), 아니면 460 안 한 번 피해 — 술래(달아나기)·맞불(다가가기)과 달리 옆으로 돌기, 별조각 맴돌이 해골의 잉크판
function loopStep(e){ const a = Math.atan2(P.y - e.y, P.x - e.x); if(e.lpA !== undefined){ let d = a - e.lpA; d = Math.atan2(Math.sin(d), Math.cos(d)); e.lpS = (e.lpS || 0) + d; } e.lpA = a; }
function loopOn(e){ return Math.abs(e.lpS || 0) >= LP_ARC; }
const FL_CD = 8, FL_NEAR = 300, FL_WARN = .7, FL_T = 1.6, FL_DMG = 10, FL_FAR = 460, FL_A = Math.PI / 4, FL_MOVE = .15; // 술래 얼룩: 0.7초 예고 → 1.6초 뒤 그 순간 얼룩 반대쪽(±45°)으로 달리고 있으면 버팀(fleeRun), 아니면 460 안 한 번 피해 — 맞불 얼룩의 반대, 현의 메아리 페르덴도시 여우의 잉크판
function fleeOn(e){ if(!(time - (P.movAt ?? -9) < FL_MOVE)) return false; let d = Math.atan2(P.y - e.y, P.x - e.x) - (P.face || 0); d = Math.atan2(Math.sin(d), Math.cos(d)); return Math.abs(d) <= FL_A; }
const CW_CD = 8, CW_NEAR = 300, CW_WARN = .7, CW_T = 2, CW_DMG = 10, CW_FAR = 460, CW_R = 70; // 인파 얼룩: 0.7초 예고 → 2초 뒤 그 순간 다른 얼룩 몸 둘레 70 안에 섞여 있으면 숨음(crowdHide), 아니면 460 안 한 번 피해 — 숨바꼭질(사이에 가림)·꼬리표(폭탄 넘기기)와 달리 '곁에 섞이기'
function crowdMate(e){ let best = null, bd = 1e9; for(const o of enemies){ if(o === e || o.dead || o.hp <= 0) continue; const d = Math.hypot(o.x - P.x, o.y - P.y) - o.r; if(d < bd){ bd = d; best = o; } } return bd < CW_R ? best : null; }
const DF_CD = 8, DF_NEAR = 300, DF_WARN = .7, DF_T = 1.6, DF_DMG = 10, DF_FAR = 460, DF_A = Math.PI / 4, DF_MOVE = .15; // 맞불 얼룩: 0.7초 예고 → 1.6초 뒤 그 순간 얼룩 쪽(±45°)으로 달리고 있으면 버팀(dareCharge), 아니면 460 안 한 번 피해 — 현의 메아리 아우다체 오소리의 잉크판(윙크는 보기만, 맞불은 달려들기)
function dareOn(e){ if(!(time - (P.movAt ?? -9) < DF_MOVE)) return false; let d = Math.atan2(e.y - P.y, e.x - P.x) - (P.face || 0); d = Math.atan2(Math.sin(d), Math.cos(d)); return Math.abs(d) <= DF_A; }
const SD_CD = 8, SD_NEAR = 300, SD_WARN = .7, SD_T = 2.4, SD_DMG = 10, SD_FAR = 460, SD_R = 150, SD_A = Math.PI / 3; // 그늘 얼룩: 0.7초 예고 때 얼룩→나 방향(sdA)을 정하고 → 2.4초 뒤 내가 얼룩 등 뒤 부채꼴(반지름 150, 반대 방향 ±60°) 안이면 버팀(shadeHide), 아니면 460 안 한 번 피해 — 별조각 그늘 해골의 잉크판
function shadeIn(e){ const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy); if(d > SD_R + P.r) return false; let da = Math.atan2(dy, dx) - (e.sdA + Math.PI); while(da > Math.PI) da -= TAU; while(da < -Math.PI) da += TAU; return Math.abs(da) <= SD_A; }
const GL_CD = 8, GL_NEAR = 300, GL_WARN = .7, GL_T = 3, GL_DMG = 10, GL_FAR = 460; // 먹보 얼룩: 0.7초 예고 → 3초 안에 다른 얼룩을 하나라도 지우면(kills 증가) 버팀(gluttonFed), 못 하면 460 안 한 번 피해 — 북 얼룩(그 얼룩을 때림)과 달리 다른 얼룩을 지워야 해요
const WK_CD = 7, WK_NEAR = 300, WK_WARN = .7, WK_T = 1.6, WK_DMG = 10; // 윙크 얼룩: 0.7초 예고 → 1.6초 뒤 윙크, 그 순간 얼룩 쪽을 보고 있으면(gazeMeet, 460 안) 버팀(winkMeet), 아니면 460 안 한 번 피해 — 눈맞춤 얼룩의 반대
const TT_CD = 7, TT_NEAR = 300, TT_WARN = .7, TT_T = 2.4, TT_FAR = 460, TT_DMG = 10; // 발끝 얼룩: 0.7초 예고 → 2.4초 동안 대시(P.dashT)하면 한 번 피해(tiptoeHits), 끝까지 참으면 tiptoeQuiet — 허들 얼룩(대시해야 피함)의 반대
const ZZ_CD = 7, ZZ_NEAR = 300, ZZ_WARN = 2.2, ZZ_STEP = 24, ZZ_N = 2, ZZ_FAR = 460, ZZ_DMG = 10; // 갈지자 얼룩: 2.2초 안에 좌우 방향을 2번 바꾸면(한쪽 24+ 뒤 반대쪽 24+) 안전(zigzagSway), 못 하면 460 안 한 번 피해
function zzTrack(e){ const dx = P.x - e.zzPx; e.zzPx = P.x; if(!dx) return; if(e.zzAcc && Math.sign(dx) !== Math.sign(e.zzAcc)) e.zzAcc = 0; e.zzAcc += dx; if(Math.abs(e.zzAcc) >= ZZ_STEP){ const sg = Math.sign(e.zzAcc); if(e.zzS && sg !== e.zzS) e.zzN++; e.zzS = sg; e.zzAcc = 0; } }
const CP_CD = 7, CP_NEAR = 300, CP_WARN = 1.5, CP_MOVE = 80, CP_FAR = 460, CP_DMG = 10, CP_DIRS = [[1, 0, '동쪽 →'], [0, 1, '남쪽 ↓'], [-1, 0, '← 서쪽'], [0, -1, '↑ 북쪽']]; // 나침반 얼룩: 1.5초 예고 동안 바늘 쪽으로 80 넘게 가면 안전(compassGo), 아니면 460 안 한 번 피해
const HP_CD = 7, HP_NEAR = 300, HP_WARN = 1.4, HP_R0 = 150, HP_R1 = 210, HP_FAR = 460, HP_DMG = 10; // 훌라후프 얼룩: 1.4초 예고 → 얼룩 둘레 150~210 띠 위면 안전(hoopIn), 아니고 460 안이면 한 번 피해
const CG_CD = 7, CG_NEAR = 300, CG_WARN = .7, CG_T = 3, CG_ARC = Math.PI * 1.5, CG_R = 400, CG_DMG = 10; // 회전목마 얼룩: 0.7초 예고 → 3초 안에 얼룩 둘레를 270° 넘게 돌면(각도 변화 합) 멈춤(carouselRide), 못 돌고 400 안이면 한 번 피해
const DR_CD = 7, DR_NEAR = 300, DR_WARN = .7, DR_T = 2.5, DR_HITS = 3, DR_R = 360, DR_DMG = 10; // 북 얼룩: 0.7초 예고 → 2.5초 안에 북 얼룩을 3번 맞히면 잠잠(drumBeat), 못 하면 둘레 360 안의 나에게 한 번 피해
const HD_CD = 7, HD_NEAR = 300, HD_WARN = .7, HD_T = 2, HD_DMG = 10; // 허들 얼룩: 0.7초 예고 → 2초 안에 대시(P.dashT)를 한 번 하면 넘음(hurdleJump), 끝까지 안 하면 한 번 피해 — 다른 얼룩과 반대로 '대시해야' 피함
function gazeMeet(e){ if(Math.hypot(e.x - P.x, e.y - P.y) > GZ_R) return false; let d = Math.atan2(e.y - P.y, e.x - P.x) - (P.face || 0); d = Math.atan2(Math.sin(d), Math.cos(d)); return Math.abs(d) <= GZ_A; }
function quadIn(e){ const dx = P.x - e.qdX, dy = P.y - e.qdY, dd = Math.hypot(dx, dy); if(dd > QD_R + P.r * .5) return false; if(dd < QD_MID) return true; const q = (dx >= 0 ? 0 : 1) + (dy >= 0 ? 0 : 2); return q !== e.qdA; }
const LS_CD = 7, LS_NEAR = 280, LS_WARN = .6, LS_T = 2.5, LS_R = 90, LS_DMG = 10; // 목줄 얼룩: 0.6초 예고 → 내 자리에 말뚝, 2.5초 동안 말뚝에서 90 넘게 멀어지면 목줄이 끊어지며 한 번 피해(그 뒤 풀림), 끝까지 버티면 leashHold
const SC_CD = 7, SC_NEAR = 300, SC_WARN = .6, SC_T = 2, SC_SPD = 120, SC_LOCK = .45, SC_R = 30, SC_DMG = 10; // 조준경 얼룩: 0.6초 예고 → 내 자리에 조준선, 2초 동안 초당 120으로 나를 따라옴 → 0.45초 멈춤 → 반지름 30 저격
const TRK_CD = 7, TRK_NEAR = 280, TRK_WARN = .6, TRK_T = 2.4, TRK_DROP = .25, TRK_FUSE = .8, TRK_R = 26, TRK_DMG = 8; // 발자국 얼룩: 0.6초 예고 → 2.4초 동안 0.25초마다 내 자리에 발자국, 0.8초 뒤 반지름 26 터짐(한 번만 맞음)
function tracksTick(e, dt){ for(const q of e.tkP){ q.t -= dt; if(q.t <= 0 && !q.done){ q.done = true; puff(q.x, q.y, '#7048E8', 5, 90); if(!e.tkHit && P.inv <= 0 && state === 'play' && Math.hypot(P.x - q.x, P.y - q.y) < TRK_R + P.r * .5){ e.tkHit = true; hurtPlayer(TRK_DMG); save.stats.tracksHits = (save.stats.tracksHits || 0) + 1; texts.push({x:P.x, y:P.y - 34, v:'발자국이 터졌어요!', t:.6}); } } } e.tkP = e.tkP.filter(q => q.t > -.15); }
function blindBand(e){ if(Math.abs(P.x - e.bx) > BLIND_HALF) return null; const k = Math.round((P.y - e.by) / BLIND_W); return Math.abs(k) <= BLIND_K ? k : null; }
function blindStrike(e, odd){ const k = blindBand(e); if(!e.bHit && k != null && Math.abs(k % 2) === (odd ? 1 : 0) && P.inv <= 0 && state === 'play'){ e.bHit = true; hurtPlayer(BLIND_DMG); save.stats.blindsHits = (save.stats.blindsHits || 0) + 1; puff(P.x, P.y, '#1864AB', 8, 140); texts.push({x:P.x, y:P.y - 34, v:'블라인드에 맞았어요!', t:.6}); } sfx('laser'); }
const FENCE_CD = 7, FENCE_NEAR = 300, FENCE_WARN = .8, FENCE_T = 2.5, FENCE_AHEAD = 90, FENCE_HL = 120, FENCE_DMG = 10; // 울타리 얼룩: 내 앞 90에 길이 240 울타리 예고 → 2.5초 동안 닿으면 한 번 피해
function fenceSeg(e){ const c = Math.cos(e.fa), sn = Math.sin(e.fa), cx = e.fx + c * FENCE_AHEAD, cy = e.fy + sn * FENCE_AHEAD; return [cx - sn * FENCE_HL, cy + c * FENCE_HL, cx + sn * FENCE_HL, cy - c * FENCE_HL]; }
function fenceDist(e){ const [ax, ay, bx, by] = fenceSeg(e), dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((P.x - ax) * dx + (P.y - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(P.x - ax - dx * t, P.y - ay - dy * t); }
const SIGN_CD = 7, SIGN_NEAR = 300, SIGN_WARN = .8, SIGN_T = 1.1, SIGN_DIST = 70, SIGN_DMG = 10; // 이정표 얼룩: 화살표 예고 뒤 1.1초 안에 그쪽으로 70 넘게 가야 안전
const STAT_CD = 7, STAT_NEAR = 300, STAT_WARN = .8, STAT_T = 1.2, STAT_DMG = 10, STAT_MOVE = .06; // 얼음땡 얼룩: '얼음!' 예고 뒤 1.2초 동안 움직이면 한 번 피해
const IRIS_CD = 6, IRIS_NEAR = 260, IRIS_WARN = .8, IRIS_T = .7, IRIS_R = 220, IRIS_N = 8, IRIS_SR = 9, IRIS_DMG = 10; // 조리개 얼룩: 내 자리 둘레 반지름 220 원 위 먹방울 8개가 0.7초 동안 가운데로 오므라듦
function irisPts(e){ const k = e.it > 0 ? 1 - e.it / IRIS_T : 0, rad = IRIS_R * (1 - k), out = []; for(let i = 0; i < IRIS_N; i++){ const a = e.ia0 + i * TAU / IRIS_N; out.push([e.ix + Math.cos(a) * rad, e.iy + Math.sin(a) * rad]); } return out; }
const PINC_CD = 6, PINC_NEAR = 260, PINC_WARN = .8, PINC_T = .6, PINC_W = 130, PINC_LEN = 160, PINC_TH = 10, PINC_DMG = 10; // 집게 얼룩: 내 자리 양옆(±130) 평행 점선 두 줄(길이 ±160) → 0.6초 동안 가운데로 오므라들어요(줄이 지나가면 한 번 10)
function pincerGap(e){ return e.jt > 0 ? PINC_W * e.jt / PINC_T : PINC_W; }
function pincerLocal(e){ const ux = Math.cos(e.ja), uy = Math.sin(e.ja), dx = P.x - e.jx, dy = P.y - e.jy; return [dx * ux + dy * uy, dx * -uy + dy * ux]; }
function tideFront(e){ return e.tt > 0 ? TIDE_LEN * (1 - e.tt / TIDE_T) : 0; }
const SEARCH_CD = 6, SEARCH_NEAR = 260, SEARCH_WARN = .6, SEARCH_T = 2, SEARCH_LEN = 280, SEARCH_W = 12, SEARCH_TURN = .9, SEARCH_DMG = 5, SEARCH_HIT_CD = .6; // 탐조등 얼룩: 점선 겨눔 → 2초 동안 먹빛 줄기가 초당 0.9 라디안씩 나를 따라 돌아요(0.6초마다 5)
const TRACE_CD = 6, TRACE_NEAR = 300, TRACE_T = 2, TRACE_GAP = .2, TRACE_DELAY = .9, TRACE_R = 26, TRACE_DMG = 9; // 발자취 얼룩: 2초 동안 0.2초마다 내 자리를 찍고, 0.9초 뒤 그 자리에서 먹물(반지름 26)
const CHK_CD = 5.5, CHK_NEAR = 260, CHK_WARN = 1, CHK_T = .3, CHK_C = 56, CHK_N = 5, CHK_DMG = 10; // 바둑판 얼룩: 내 자리 둘레 5×5칸(한 칸 56) 바둑판, 진한 칸에서 먹물이 솟아요
const chkCell = e => { const h = CHK_C * CHK_N / 2, gx = Math.floor((P.x - (e.gx - h)) / CHK_C), gy = Math.floor((P.y - (e.gy - h)) / CHK_C); if(gx < 0 || gy < 0 || gx >= CHK_N || gy >= CHK_N) return -1; return (gx + gy) % 2 === e.gp ? 1 : 0; };
const PARA_CD = 5.5, PARA_NEAR = 230, PARA_WARN = 1, PARA_T = .35, PARA_SAFE = 52, PARA_R = 210, PARA_DMG = 10; // 양산 얼룩: 둘레 고리(PARA_SAFE~PARA_R)에 먹비, 양산 밑만 안전
const paraZone = e => { const d = Math.hypot(P.x - e.x, P.y - e.y); return d < PARA_R + P.r * .5 && d > PARA_SAFE - P.r * .5; };
const CONE_CD = 5, CONE_NEAR = 250, CONE_WARN = .7, CONE_T = .35, CONE_A = .5, CONE_LEN = 240, CONE_DMG = 10; // 부채꼴 얼룩: 나를 향해 부채꼴(반각 0.5) 예고 뒤 먹물 분사
const coneOn = e => { const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy); if(d > CONE_LEN + P.r * .5) return false; if(d < e.r + P.r) return true; let da = Math.atan2(dy, dx) - e.ka; da = Math.atan2(Math.sin(da), Math.cos(da)); return Math.abs(da) < CONE_A + Math.asin(Math.min(1, P.r * .5 / Math.max(d, 1))); };
const crossOn = e => { const dx = Math.abs(P.x - e.cx), dy = Math.abs(P.y - e.cy); return (dy < CROSS_W + P.r * .5 && dx < CROSS_LEN) || (dx < CROSS_W + P.r * .5 && dy < CROSS_LEN); };
const MORT_CD = 5.2, MORT_NEAR = 320, MORT_WARN = .5, MORT_FLY = 1, MORT_GAP = .2, MORT_R = 34, MORT_DMG = 9; // 박격 얼룩: 예고 뒤 포탄 세 발(0.2초 간격, 1초 비행). 지금 자리·반 앞·한 번 앞을 노려요
const SEEK_CD = 5, SEEK_NEAR = 300, SEEK_WARN = .6, SEEK_T = 3.5, SEEK_SPD = 150, SEEK_TURN = 2.6, SEEK_R = 9, SEEK_DMG = 11, SEEK_LOSE = 140; // 유도탄 얼룩: 예고 뒤 3.5초 동안 나를 쫓는 먹물탄, 가까이서 대시하면 놓쳐요
const LASSO_CD = 4.8, LASSO_NEAR = 240, LASSO_WARN = .8, LASSO_T = .9, LASSO_R = 100, LASSO_W = 12, LASSO_DMG = 11; // 올가미 얼룩: 내 자리에 점선 원 예고 → .9초 동안 밧줄 고리가 안쪽으로 조여요(고리에 닿으면 아파요)
const moonRad = e => { if(!(e.mw2 > 0)) return MOON_IN; const k = 1 - e.mw2 / MOON_T, f = k < .25 ? k / .25 : k > .75 ? (1 - k) / .25 : 1; return MOON_IN + (MOON_FAR - MOON_IN) * f; };
const moonPos = (e, i) => { const a = (e.ma || 0) + i * Math.PI, r = moonRad(e); return [e.x + Math.cos(a) * r, e.y + Math.sin(a) * r]; };
const BOOM_CD = 5, BOOM_NEAR = 280, BOOM_WARN = .55, BOOM_T = 1.7, BOOM_LEN = 270, BOOM_R = 15, BOOM_DMG = 11; // 부메랑 얼룩: 점선 예고 → 270까지 갔다 되돌아오는 부메랑, 지날 때마다 한 번씩 맞을 수 있어요
const boomPos = e => { const k = Math.sin(Math.PI * Math.min(1, e.bt)); return [e.bx0 + Math.cos(e.ba) * BOOM_LEN * k, e.by0 + Math.sin(e.ba) * BOOM_LEN * k]; };
const PRISM_CD = 5.5, PRISM_NEAR = 260, PRISM_WARN = .7, PRISM_T = 2.6, PRISM_SPIN = 2.6, PRISM_LEN = 270, PRISM_HW = 9, PRISM_DMG = 12, PRISM_HITCD = .8; // 프리즘 얼룩: 2.6초 동안 빛줄기 한 바퀴(약 2.6rad/s)
const RIP_CD = 4.6, RIP_NEAR = 240, RIP_WARN = .6, RIP_T = .7, RIP_R = 230, RIP_W = 16, RIP_DMG = 12; // 동심원 얼룩
const NIB_CD = 4.6, NIB_AIM = 1, NIB_LOCK = .35, NIB_LEN = 760, NIB_W = 9, NIB_DMG = 16; // 펜촉 저격수
const PERIOD_LOW = .25; // 마침표: 체력이 이 비율 아래인 얼룩에게 피해 +(20+8×레벨)%
const STARCH_HP = .9, STARCH_K0 = .12; // 풀 먹인 종이: 내 체력이 90% 넘으면 피해 +(12+6×레벨)%
const starchOn = () => P.p && P.p.starch && P.hp > P.maxHp * STARCH_HP;
const TALLY_N = 5, TALLY_K0 = 1.5; // 바를 정: 다섯 번째 공격마다 ×(1.5+.15×레벨)
const FRESH_K0 = .13; // 새 종이: 체력이 가득한 얼룩에게 피해 +(13+7×레벨)%
const LOUPE_K0 = .1; // 돋보기: 정예·보스에게 피해 +(10+7×레벨)%
const SPY_R = 220; // 망원경: 이보다 먼 얼룩에게 피해 +(8+6×레벨)%
const LAMP_R0 = 130; const lampR = () => (LAMP_R0 + (P.p.lamp || 0) * 12) * (P.areaMul || 1); // 스탠드 불빛: 플레이어 둘레 따뜻한 빛
const LEAD_WARN = .75, LEAD_R = 52, LEAD_DMG = 15, LEAD_UP = 2.4;
const leadHidden = e => e.under !== false || e.pop > 0;
function damage(e, amt, kx, ky, src){
  if(e.dead) return;
  if(e.kind === 'drum' && e.drT > 0) e.drN = (e.drN || 0) + 1; // 북 얼룩: 울릴 준비 중 맞은 횟수
  if(e.kind === 'lead' && leadHidden(e)) return; // 땅속에 있을 땐 안 맞아요
  if(e.kind === 'shell' && e.face != null){ let da = Math.atan2(P.y - e.y, P.x - e.x) - e.face; while(da > Math.PI) da -= TAU; while(da < -Math.PI) da += TAU;
    if(Math.abs(da) < SHELL_ARC){ amt *= .2; kx *= .2; ky *= .2; if(!(e.tink > time)){ e.tink = time + .35; texts.push({x:e.x, y:e.y - e.r - 6, v:'팅!', t:.4}); sfx('pick'); } }
    else if(Math.abs(da) > Math.PI - 1.2){ amt *= 1.6; save.stats.shellBack = (save.stats.shellBack || 0) + 1; if(save.stats.shellBack >= 60) grantAch('shellBack60'); if(!(e.tink > time)){ e.tink = time + .5; texts.push({x:e.x, y:e.y - e.r - 6, v:'등 뒤!', t:.5, crit:true}); } } }
  let crit = Math.random() < P.crit;
  amt *= P.dmgMul * (crit ? 2 : 1) * (src === 'pen' && CH.id === 'blue' ? 1.1 : 1);
  if(flowbOn()){ amt *= 1 + Math.min(P.flowN, FLOWB_CAP0 + 5 * P.p.flowb) / 100; if(P.flowN >= 5){ save.stats.flowHits = (save.stats.flowHits || 0) + 1; } }
  if(P.p && P.p.comb){ const n = combN(); if(n){ amt *= 1 + n * (COMB_K0 + .01 * P.p.comb); if(n >= 6){ save.stats.combHits = (save.stats.combHits || 0) + 1; if(save.stats.combHits >= 600) grantAch('comb600'); } if(n >= COMB_MAX) e.combAt = time; } }
  if(matchOn()){ amt *= 1 + MATCH_K0 + .06 * P.p.match; e.mtAt = time; save.stats.matchHits = (save.stats.matchHits || 0) + 1; if(save.stats.matchHits >= 500) grantAch('match500'); }
  if(dollUp(e)){ amt *= 1 + DOLL_K0 + .06 * P.p.doll; e.dollAt = time; save.stats.dollHits = (save.stats.dollHits || 0) + 1; if(save.stats.dollHits >= 500) grantAch('doll500'); }
  if(labelOn(e)){ amt *= 1 + LABEL_K0 + .06 * P.p.label; e.lblAt = time; save.stats.labelHits = (save.stats.labelHits || 0) + 1; if(save.stats.labelHits >= 500) grantAch('label500'); }
  if(eggOn()){ amt *= 1 + EGG_K0 + .06 * P.p.egg; e.eggAt = time; save.stats.eggHits = (save.stats.eggHits || 0) + 1; if(save.stats.eggHits >= 500) grantAch('egg500'); }
  if(P.p && P.p.stepst && stepstMid(e)){ amt *= 1 + STEPST_K0 + .06 * P.p.stepst; e.stepAt = time; save.stats.stepstHits = (save.stats.stepstHits || 0) + 1; if(save.stats.stepstHits >= 500) grantAch('stepst500'); }
  if(P.p && P.p.setsq && setsqDiag(e)){ amt *= 1 + SETSQ_K0 + .06 * P.p.setsq; e.ssqAt = time; save.stats.setsqHits = (save.stats.setsqHits || 0) + 1; if(save.stats.setsqHits >= 500) grantAch('setsq500'); }
  if(P.p && P.p.graph && graphAxis(e)){ amt *= 1 + GRAPH_K0 + .06 * P.p.graph; e.grAt = time; save.stats.graphHits = (save.stats.graphHits || 0) + 1; if(save.stats.graphHits >= 500) grantAch('graph500'); }
  { const ik = inkstoneK(); if(ik > 0){ amt *= 1 + ik * (INKSTONE_K0 + .06 * P.p.inkstone); if(ik >= 1){ e.inkstAt = time; save.stats.inkstoneHits = (save.stats.inkstoneHits || 0) + 1; if(save.stats.inkstoneHits >= 500) grantAch('inkstone500'); } } }
  if(anchorOn()){ amt *= 1 + ANCHOR_K0 + .06 * P.p.anchor; e.anchAt = time; save.stats.anchorHits = (save.stats.anchorHits || 0) + 1; if(save.stats.anchorHits >= 500) grantAch('anchor500'); }
  if(kiteOn()){ amt *= 1 + KITE_K0 + .06 * P.p.kite; e.kiteAt = time; save.stats.kiteHits = (save.stats.kiteHits || 0) + 1; if(save.stats.kiteHits >= 500) grantAch('kite500'); }
  if(netOn(e)){ amt *= 1 + NET_K0 + .06 * P.p.net; e.netAt = time; save.stats.netHits = (save.stats.netHits || 0) + 1; if(save.stats.netHits >= 500) grantAch('net500'); }
  if(doormatOn(e)){ amt *= 1 + DOOR_K0 + .06 * P.p.doormat; e.dmAt = time; save.stats.doormatHits = (save.stats.doormatHits || 0) + 1; if(save.stats.doormatHits >= 500) grantAch('doormat500'); }
  if(easelOn(e)){ amt *= 1 + EASEL_K0 + .06 * P.p.easel; e.esAt = time; save.stats.easelHits = (save.stats.easelHits || 0) + 1; if(save.stats.easelHits >= 500) grantAch('easel500'); }
  if(P.p && P.p.mirror && mirrorBack(e)){ amt *= 1 + MIRROR_K0 + .06 * P.p.mirror; e.mirAt = time; save.stats.mirrorHits = (save.stats.mirrorHits || 0) + 1; if(save.stats.mirrorHits >= 500) grantAch('mirror500'); }
  if(P.p && P.p.boat && boatFront(e)){ amt *= 1 + BOAT_K0 + .06 * P.p.boat; e.boatAt = time; save.stats.boatHits = (save.stats.boatHits || 0) + 1; if(save.stats.boatHits >= 500) grantAch('boat500'); }
  if(inkwellOn()){ amt *= 1 + INKWELL_K0 + .06 * P.p.inkwell; e.inkwellAt = time; save.stats.inkwellHits = (save.stats.inkwellHits || 0) + 1; if(save.stats.inkwellHits >= 500) grantAch('inkwell500'); }
  if(agedOn(e)){ amt *= 1 + AGED_K0 + .06 * P.p.aged; e.agedAt = time; save.stats.agedHits = (save.stats.agedHits || 0) + 1; if(save.stats.agedHits >= 500) grantAch('aged500'); }
  if(quietOn()){ amt *= 1 + QUIET_K0 + .06 * P.p.quiet; e.qtAt = time; save.stats.quietHits = (save.stats.quietHits || 0) + 1; if(save.stats.quietHits >= 500) grantAch('quiet500'); }
  if(springOn()){ amt *= 1 + SPRING_K0 + .06 * P.p.spring; e.sprAt = time; save.stats.springHits = (save.stats.springHits || 0) + 1; if(save.stats.springHits >= 500) grantAch('spring500'); }
  if(paddleOn(e)){ amt *= 1 + PADDLE_K0 + .06 * P.p.paddle; e.pdAt = time; P.pdFlash = time; save.stats.paddleHits = (save.stats.paddleHits || 0) + 1; if(save.stats.paddleHits >= 500) grantAch('paddle500'); }
  if(pageOn()){ amt *= 1 + PAGE_K0 + .06 * P.p.lastpage; e.pgAt = time; save.stats.pageHits = (save.stats.pageHits || 0) + 1; if(save.stats.pageHits >= 500) grantAch('page500'); }
  if(carbonSame(e, src)){ amt *= 1 + CARBON_K0 + .06 * P.p.carbon; e.cbAt = time; save.stats.carbonHits = (save.stats.carbonHits || 0) + 1; if(save.stats.carbonHits >= 500) grantAch('carbon500'); }
  if(ribbonSwap(e, src) && P.p && P.p.ribbon){ amt *= 1 + RIBBON_K0 + .06 * P.p.ribbon; e.ribbonAt = time; save.stats.ribbonHits = (save.stats.ribbonHits || 0) + 1; if(save.stats.ribbonHits >= 500) grantAch('ribbon500'); }
  if(P.p && P.p.pencase){ const n = pencaseN(); if(n){ amt *= 1 + n * (PCASE_K0 + .01 * P.p.pencase); if(n >= PCASE_FULL){ e.pcAt = time; save.stats.pencaseHits = (save.stats.pencaseHits || 0) + 1; if(save.stats.pencaseHits >= 500) grantAch('pencase500'); } } }
  if(shearsOn(e)){ amt *= 1 + SHEAR_K0 + .07 * P.p.shears; e.shearAt = time; save.stats.shearsHits = (save.stats.shearsHits || 0) + 1; if(save.stats.shearsHits >= 500) grantAch('shears500'); }
  if(P.p && P.p.sketch){ const n = sketchN(); if(n){ amt *= 1 + n * (SKETCH_K0 + .005 * P.p.sketch); e.skAt = time; if(n >= SKETCH_FULL){ save.stats.sketchHits = (save.stats.sketchHits || 0) + 1; if(save.stats.sketchHits >= 500) grantAch('sketch500'); } } }
  if(thimbleNear(e)){ amt *= 1 + THIM_K0 + .06 * P.p.thimble; e.thimAt = time; save.stats.thimbleHits = (save.stats.thimbleHits || 0) + 1; if(save.stats.thimbleHits >= 500) grantAch('thimble500'); }
  if(envOn()){ amt *= 1 + ENV_K0 + .08 * P.p.envelope; e.envAt = time; save.stats.envHits = (save.stats.envHits || 0) + 1; if(save.stats.envHits >= 400) grantAch('envelope400'); }
  if(sachetOn()){ amt *= 1 + SACHET_K0 + .08 * P.p.sachet; e.sachetAt = time; save.stats.sachetHits = (save.stats.sachetHits || 0) + 1; if(save.stats.sachetHits >= 400) grantAch('sachet400'); }
  if(P.p && P.p.lotus){ const n = lotusN(); if(n > 0){ amt *= 1 + n * (LOTUS_K0 + .01 * P.p.lotus); e.lotusAt = time; if(n >= LOTUS_MAX){ save.stats.lotusHits = (save.stats.lotusHits || 0) + 1; if(save.stats.lotusHits >= 500) grantAch('lotus500'); } } }
  if(P.p && P.p.diary){ const n = diaryN(); if(n > 0){ amt *= 1 + n * (DIARY_K0 + .005 * P.p.diary); e.diaryAt = time; if(n >= 5){ save.stats.diaryHits = (save.stats.diaryHits || 0) + 1; if(save.stats.diaryHits >= 500) grantAch('diary500'); } } }
  if(P.p && P.p.coat && src !== 'seep'){ const n = e.coatN || 0; if(n > 0){ amt *= 1 + n * (COAT_K0 + .01 * P.p.coat); e.coatAt = time; if(n >= COAT_MAX){ save.stats.coatHits = (save.stats.coatHits || 0) + 1; if(save.stats.coatHits >= 500) grantAch('coat500'); } } e.coatN = Math.min(COAT_MAX, n + 1); }
  if(P.p && P.p.tack && tackLone(e)){ amt *= 1 + TACK_K0 + .07 * P.p.tack; e.tackAt = time; save.stats.tackHits = (save.stats.tackHits || 0) + 1; if(save.stats.tackHits >= 500) grantAch('tack500'); }
  if(crumpleOn()){ amt *= 1 + CRUMPLE_K0 + .08 * P.p.crumple; e.crumpleAt = time; save.stats.crumpleHits = (save.stats.crumpleHits || 0) + 1; if(save.stats.crumpleHits >= 400) grantAch('crumple400'); }
  if(dewOn()){ amt *= 1 + DEW_K0 + .06 * P.p.dew; e.dewAt = time; save.stats.dewHits = (save.stats.dewHits || 0) + 1; if(save.stats.dewHits >= 500) grantAch('dew500'); }
  if(quillOn()){ amt *= 1 + QUILL_K0 + .08 * P.p.quill; e.quillAt = time; save.stats.quillHits = (save.stats.quillHits || 0) + 1; if(save.stats.quillHits >= 500) grantAch('quill500'); }
  if(P.p && P.p.period && e.maxHp && e.hp < e.maxHp * PERIOD_LOW){ amt *= 1.2 + .08 * P.p.period; e.perAt = time; save.stats.periodHits = (save.stats.periodHits || 0) + 1; if(save.stats.periodHits >= 600) grantAch('period600'); }
  if(starchOn()){ amt *= 1 + STARCH_K0 + .06 * P.p.starch; e.starchAt = time; save.stats.starchHits = (save.stats.starchHits || 0) + 1; if(save.stats.starchHits >= 800) grantAch('starch800'); }
  if(P.p && P.p.tally && src !== 'seep'){ P.tallyN = ((P.tallyN || 0) + 1) % TALLY_N; if(P.tallyN === 0){ amt *= TALLY_K0 + .15 * P.p.tally; e.tallyAt = time; save.stats.tallyHits = (save.stats.tallyHits || 0) + 1; if(save.stats.tallyHits >= 300) grantAch('tally300'); texts.push({x:e.x, y:e.y - e.r - 14, v:'正', t:.45}); } }
  if(P.p && P.p.fresh && e.maxHp && e.hp >= e.maxHp){ amt *= 1 + FRESH_K0 + .07 * P.p.fresh; e.freshAt = time; save.stats.freshHits = (save.stats.freshHits || 0) + 1; if(save.stats.freshHits >= 500) grantAch('fresh500'); }
  if(P.p && P.p.loupe && (e.elite || e.boss)){ amt *= 1 + LOUPE_K0 + .07 * P.p.loupe; e.loupeAt = time; save.stats.loupeHits = (save.stats.loupeHits || 0) + 1; if(save.stats.loupeHits >= 300) grantAch('loupe300'); }
  if(P.p && P.p.spyglass && (e.x - P.x) ** 2 + (e.y - P.y) ** 2 > SPY_R ** 2){ amt *= 1.08 + .06 * P.p.spyglass; e.spyAt = time; save.stats.spyHits = (save.stats.spyHits || 0) + 1; if(save.stats.spyHits >= 800) grantAch('spy800'); }
  if(P.p && P.p.lamp && (e.x - P.x) ** 2 + (e.y - P.y) ** 2 < lampR() ** 2){ amt *= 1.04 + .06 * P.p.lamp; e.lit = time; save.stats.lampHits = (save.stats.lampHits || 0) + 1; if(save.stats.lampHits >= 1500) grantAch('lamp1500'); }
  if(P.p && P.p.seep && src !== 'seep' && !(e.seepT > 0) && Math.random() < SEEP_P0 + .03 * P.p.seep){ e.seepT = SEEP_T; e.seepAcc = 0; save.stats.seeps = (save.stats.seeps || 0) + 1; }
  if(src === 'seep'){ save.stats.seepTicks = (save.stats.seepTicks || 0) + 1; if(save.stats.seepTicks >= 300) grantAch('seep300'); if(e.hp - amt <= 0){ save.stats.seepKills = (save.stats.seepKills || 0) + 1; if(save.stats.seepKills >= 60) grantAch('seepKill60'); } }
  e.hp -= amt; e.hit = .08;
  if(kx || ky){ const k = e.boss ? .05 : e.elite ? .25 : 1; e.kx += kx * k; e.ky += ky * k; }
  if(save.set.nums && (crit || Math.random() < .3 || e.boss || e.elite)) texts.push({x:e.x + rnd(-8, 8), y:e.y - e.r, v:Math.round(amt), t:.7, crit});
  sfx('hit');
  if(e.hp <= 0) killEnemy(e);
}
// 먹물 폭죽이 터져요: 둘레 얼룩을 함께 날리고, 스스로 터졌을 때만 플레이어도 다쳐요
function fuseBoom(e, self){
  e.boomed = true; const R = 92; let n = 0;
  for(let i = 0; i < 3; i++) bfx.push({ring:true, x:e.x, y:e.y, t:-i * .08, max:.45, r:R * (1 + i * .15), col:i % 2 ? '#FFD23F' : '#FF7A3D', w:9 - i * 2});
  puff(e.x, e.y, '#FF7A3D', 16, 260); puff(e.x, e.y, '#FFD23F', 10, 200); if(save.set.shake) shake = Math.max(shake, .22); sfx('hit');
  if(self && Math.hypot(P.x - e.x, P.y - e.y) < R + P.r) hurtPlayer(16);
  else if(self){ save.stats.fuseDodge = (save.stats.fuseDodge || 0) + 1; }
  for(const o of enemies){ if(o === e || o.dead || o.boss) continue; const od = Math.hypot(o.x - e.x, o.y - e.y); if(od < R + o.r){ const was = o.dead; damage(o, o.maxHp * .5 + 40, (o.x - e.x) / (od || 1) * 260, (o.y - e.y) / (od || 1) * 260, 'fuse'); if(o.dead && !was) n++; } }
  if(n){ save.stats.fuseKills = (save.stats.fuseKills || 0) + n; if(save.stats.fuseKills >= 40) grantAch('fuse40'); if(n >= 5) grantAch('fuseChain'); texts.push({x:e.x, y:e.y - 30, v:'펑! ×' + n, t:.9, crit:true}); }
}
function puff(x, y, col, n, spd){
  for(let i = 0; i < n; i++){ const a = Math.random() * TAU, s = rnd(40, spd || 170); parts.push({x, y, vx:Math.cos(a) * s, vy:Math.sin(a) * s, r:rnd(2, 6), t:rnd(.3, .7), col}); }
}
const FLOWER_CAP = 140;
function sparkleOut(f){ const n = 3; for(let i = 0; i < n; i++){ const a = -Math.PI / 2 + rnd(-1, 1); parts.push({star:true, x:f.x, y:f.y, vx:Math.cos(a) * rnd(20, 60), vy:Math.sin(a) * rnd(40, 90), r:rnd(2.2, 3.6) * (f.s / 4), t:rnd(.7, 1.1), max:1.1, col:f.c, spin:rnd(-4, 4)}); } }
function bloom(x, y, big){
  const n = big ? 7 : 1;
  for(let i = 0; i < n; i++){
    flowers.push({x:x + (big ? rnd(-40, 40) : rnd(-4, 4)), y:y + (big ? rnd(-40, 40) : rnd(-4, 4)), c:pick(flowersOf(ST)), s:rnd(3.2, 5.5) * (big ? 1.4 : 1), rot:Math.random() * TAU, g:0, petals:Math.random() < .5 ? 5 : 6, life:rnd(3.2, 4.6)});
  }
  // 너무 많으면 오래된 꽃부터 서둘러 흩어져요
  if(flowers.length > FLOWER_CAP) for(let i = 0; i < flowers.length - FLOWER_CAP; i++) flowers[i].life = Math.min(flowers[i].life, .5);
}
// 연필깎이: 얼룩을 지우면 가끔 둘레로 연필밥이 튀어요. 연쇄는 한 번까지만
let shaving = 0;
function shave(e){
  shaving++; const R = 74 + (P.p.sharpen || 0) * 6, dmg = 14 + P.lv * 1.6 + (P.p.sharpen || 0) * 4; let n = 0;
  for(const o of enemies){ if(o === e || o.dead || o.boss) continue; const d = Math.hypot(o.x - e.x, o.y - e.y); if(d < R + o.r){ const was = o.dead; damage(o, dmg, (o.x - e.x) / (d || 1) * 180, (o.y - e.y) / (d || 1) * 180, 'shave'); if(o.dead && !was) n++; } }
  bfx.push({ring:true, x:e.x, y:e.y, t:0, max:.4, r:R, col:'#D99A3E', w:6}); if(shaving === 1) texts.push({x:e.x, y:e.y - 24, v:'사각사각!', t:.7, crit:true});
  for(let i = 0; i < 12; i++){ const a = Math.random() * TAU, sp = 120 + Math.random() * 160; parts.push({x:e.x, y:e.y, vx:Math.cos(a) * sp, vy:Math.sin(a) * sp, t:.5, max:.5, col:i % 3 ? '#D99A3E' : '#F7E2B5', r:rnd(3, 6)}); }
  save.stats.shaves = (save.stats.shaves || 0) + 1; if(n){ save.stats.shaveKills = (save.stats.shaveKills || 0) + n; if(save.stats.shaveKills >= 100) grantAch('shave100'); }
  shaving--;
}
// 물감 팔레트: 조각을 주우면 팔레트가 차고, 가득 차면 무지개 파동
const PAL_COL = ['#FF5A7A', '#FFB52B', '#FFE14D', '#4CD08A', '#3FA7FF', '#9B6BFF'];
const palNeed = () => Math.max(14, 34 - (P.p.palette || 0) * 4);
function palFill(v){
  P.pal = (P.pal || 0) + Math.min(3, v || 1); if(P.pal < palNeed()) return; P.pal = 0;
  const lv = P.p.palette, R = (150 + lv * 12) * (P.areaMul || 1), dmg = 14 + lv * 8 + P.lv * 1.2; let n = 0;
  PAL_COL.forEach((c, i) => bfx.push({ring:true, x:P.x, y:P.y, t:-i * .04, max:.5, r:R * (.6 + i * .08), col:c, w:5}));
  for(let i = 0; i < 18; i++){ const a = i / 18 * TAU; parts.push({x:P.x, y:P.y, vx:Math.cos(a) * R * 2.6, vy:Math.sin(a) * R * 2.6, t:.35, max:.35, col:PAL_COL[i % 6], r:4}); }
  for(const e of enemies){ if(e.dead) continue; const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy) || 1; if(d < R + e.r){ damage(e, e.boss ? dmg * .5 : dmg, dx / d * 380, dy / d * 380, 'palette'); n++; } }
  save.stats.palWaves = (save.stats.palWaves || 0) + 1; if(save.stats.palWaves >= 40) grantAch('palette40');
  if(n){ save.stats.palHits = (save.stats.palHits || 0) + n; if(n >= 12) grantAch('palBig'); }
  texts.push({x:P.x, y:P.y - 40, v:n ? '무지개 ×' + n : '무지개!', t:.8, crit:n >= 8}); sfx('pickup');
}
function killEnemy(e){
  if(e.kind === 'decoy'){ e.dead = true; puff(e.x, e.y, '#B49BFF', 6, 140); return; } // 분신은 보상 없이 사라져요
  e.dead = true; kills++; addStain(e);
  if(P.p && P.p.match && e.mtAt > time - .3){ run.matchKills = (run.matchKills || 0) + 1; save.stats.matchKills = (save.stats.matchKills || 0) + 1; if(save.stats.matchKills >= 150) grantAch('matchKill'); }
  if(P.p && P.p.doll && e.dollAt > time - .3){ save.stats.dollKills = (save.stats.dollKills || 0) + 1; if(save.stats.dollKills >= 150) grantAch('dollKill'); }
  if(P.p && P.p.label && e.lblAt > time - .3){ save.stats.labelKills = (save.stats.labelKills || 0) + 1; if(save.stats.labelKills >= 150) grantAch('labelKill'); }
  if(P.lastKind !== e.kind){ P.lastKind = e.kind; if(P.p && P.p.label) P.lblFlash = time; }
  if(P.p && P.p.egg && e.eggAt > time - .3){ save.stats.eggKills = (save.stats.eggKills || 0) + 1; if(save.stats.eggKills >= 150) grantAch('eggKill'); }
  if(P.p && P.p.stepst && e.stepAt > time - .3){ save.stats.stepstKills = (save.stats.stepstKills || 0) + 1; if(save.stats.stepstKills >= 150) grantAch('stepstKill'); }
  if(P.p && P.p.setsq && e.ssqAt > time - .3){ save.stats.setsqKills = (save.stats.setsqKills || 0) + 1; if(save.stats.setsqKills >= 150) grantAch('setsqKill'); }
  if(P.p && P.p.graph && e.grAt > time - .3){ run.graphKills = (run.graphKills || 0) + 1; save.stats.graphKills = (save.stats.graphKills || 0) + 1; if(save.stats.graphKills >= 150) grantAch('graphKill'); }
  if(P.p && P.p.inkstone && e.inkstAt > time - .3){ save.stats.inkstoneKills = (save.stats.inkstoneKills || 0) + 1; if(save.stats.inkstoneKills >= 150) grantAch('inkstoneKill'); }
  if(P.p && P.p.anchor && e.anchAt > time - .3){ run.anchorKills = (run.anchorKills || 0) + 1; save.stats.anchorKills = (save.stats.anchorKills || 0) + 1; if(save.stats.anchorKills >= 150) grantAch('anchorKill'); }
  if(P.p && P.p.kite && e.kiteAt > time - .3){ run.kiteKills = (run.kiteKills || 0) + 1; save.stats.kiteKills = (save.stats.kiteKills || 0) + 1; if(save.stats.kiteKills >= 150) grantAch('kiteKill'); }
  if(P.p && P.p.net && e.netAt > time - .3){ run.netKills = (run.netKills || 0) + 1; save.stats.netKills = (save.stats.netKills || 0) + 1; if(save.stats.netKills >= 150) grantAch('netKill'); }
  if(P.p && P.p.doormat && e.dmAt > time - .3){ run.doormatKills = (run.doormatKills || 0) + 1; save.stats.doormatKills = (save.stats.doormatKills || 0) + 1; if(save.stats.doormatKills >= 150) grantAch('doormatKill'); }
  if(P.p && P.p.easel && e.esAt > time - .3){ run.easelKills = (run.easelKills || 0) + 1; save.stats.easelKills = (save.stats.easelKills || 0) + 1; if(save.stats.easelKills >= 150) grantAch('easelKill'); }
  if(P.p && P.p.mirror && e.mirAt > time - .3){ run.mirrorKills = (run.mirrorKills || 0) + 1; save.stats.mirrorKills = (save.stats.mirrorKills || 0) + 1; if(save.stats.mirrorKills >= 150) grantAch('mirrorKill'); }
  if(P.p && P.p.sketch && e.skAt > time - .3 && sketchN() >= SKETCH_MAX){ run.sketchKills = (run.sketchKills || 0) + 1; save.stats.sketchKills = (save.stats.sketchKills || 0) + 1; if(save.stats.sketchKills >= 150) grantAch('sketchKill'); }
  P.skK = P.skK || {}; if(!P.skK[e.kind]){ P.skK[e.kind] = 1; P.skN = (P.skN || 0) + 1; if(P.p && P.p.sketch && P.skN <= SKETCH_MAX){ save.stats.sketchPages = (save.stats.sketchPages || 0) + 1; texts.push({x:P.x, y:P.y - 52, v:'📓 새 그림 ' + P.skN + (P.skN >= SKETCH_MAX ? ' · 도감 완성!' : ''), t:1.1, c:'#5F3DC4'}); } }
  if(P.p.flowb){ P.flowN = time - (P.flowAt ?? -9) <= FLOWB_GAP ? (P.flowN || 0) + 1 : 1; P.flowAt = time; if(P.flowN > (P.flowMax || 0)) P.flowMax = P.flowN;
    if(P.flowN === FLOWB_PEAK){ save.stats.flowPeaks = (save.stats.flowPeaks || 0) + 1; if(save.stats.flowPeaks >= 10) grantAch('flowPeak10'); texts.push({x:P.x, y:P.y - 44, v:'붓놀림 50!', t:.9, c:'#D9822B'}); sfx('pickup'); }
    if(P.flowN >= 150) grantAch('flow150'); }
  if(P.p.hourglass){ if(P.hgT > 0){ save.stats.hgKills = (save.stats.hgKills || 0) + 1; if(save.stats.hgKills >= 300) grantAch('hgKills300'); }
    else { P.hgN = (P.hgN || 0) + 1; const need = Math.max(8, HG_N0 - 3 * P.p.hourglass); if(P.hgN >= need){ P.hgN = 0; P.hgT = HG_T0 + .5 * (P.p.hourglass - 1); sfx('warn'); texts.push({x:P.x, y:P.y - 40, v:'모래시계! 느려져요', t:.9, c:'#B8862E'}); save.stats.hgSlows = (save.stats.hgSlows || 0) + 1; if(save.stats.hgSlows >= 30) grantAch('hourglass30'); } } }
  if(!e.boss && splats.length < 50) splats.push({x:e.x, y:e.y, r:e.r, col:e.col, seed:e.seed, t0:time});
  if(!e.boss && !(P.ultLock > 0)) P.ult = Math.min(ULT_NEED, (P.ult || 0) + (e.elite ? 5 : .4));
  puff(e.x, e.y, e.col, e.boss ? 60 : e.elite ? 26 : 7, e.boss ? 400 : 170);
  if(Math.random() < (e.elite || e.boss ? 1 : .55)) bloom(e.x, e.y, e.elite || e.boss);
  if(P.p && P.p.comb && e.combAt > time - .3){ run.combKills = (run.combKills || 0) + 1; save.stats.combKills = (save.stats.combKills || 0) + 1; if(run.combKills >= 80) grantAch('combKill'); }
  if(P.p && P.p.boat && e.boatAt > time - .3){ run.boatKills = (run.boatKills || 0) + 1; save.stats.boatKills = (save.stats.boatKills || 0) + 1; if(save.stats.boatKills >= 150) grantAch('boatKill'); }
  if(P.p && P.p.inkwell && e.inkwellAt > time - .3){ run.inkwellKills = (run.inkwellKills || 0) + 1; save.stats.inkwellKills = (save.stats.inkwellKills || 0) + 1; if(save.stats.inkwellKills >= 150) grantAch('inkwellKill'); }
  if(P.p && P.p.aged && e.agedAt > time - .3){ run.agedKills = (run.agedKills || 0) + 1; save.stats.agedKills = (save.stats.agedKills || 0) + 1; if(save.stats.agedKills >= 150) grantAch('agedKill'); }
  if(P.p && P.p.quiet && e.qtAt > time - .3){ run.quietKills = (run.quietKills || 0) + 1; save.stats.quietKills = (save.stats.quietKills || 0) + 1; if(save.stats.quietKills >= 150) grantAch('quietKill'); }
  if(P.p && P.p.spring && e.sprAt > time - .3){ run.springKills = (run.springKills || 0) + 1; save.stats.springKills = (save.stats.springKills || 0) + 1; if(save.stats.springKills >= 150) grantAch('springKill'); }
  if(P.p && P.p.paddle && e.pdAt > time - .3){ run.paddleKills = (run.paddleKills || 0) + 1; save.stats.paddleKills = (save.stats.paddleKills || 0) + 1; if(save.stats.paddleKills >= 150) grantAch('paddleKill'); }
  if(P.p && P.p.lastpage && e.pgAt > time - .3){ run.pageKills = (run.pageKills || 0) + 1; save.stats.pageKills = (save.stats.pageKills || 0) + 1; if(save.stats.pageKills >= 150) grantAch('pageKill'); }
  if(P.p && P.p.carbon && e.cbAt > time - .3){ run.carbonKills = (run.carbonKills || 0) + 1; save.stats.carbonKills = (save.stats.carbonKills || 0) + 1; if(save.stats.carbonKills >= 150) grantAch('carbonKill'); }
  if(P.p && P.p.ribbon && e.ribbonAt > time - .3){ run.ribbonKills = (run.ribbonKills || 0) + 1; save.stats.ribbonKills = (save.stats.ribbonKills || 0) + 1; if(save.stats.ribbonKills >= 150) grantAch('ribbonKill'); }
  if(P.p && P.p.pencase && e.pcAt > time - .3){ run.pencaseKills = (run.pencaseKills || 0) + 1; save.stats.pencaseKills = (save.stats.pencaseKills || 0) + 1; if(save.stats.pencaseKills >= 150) grantAch('pencaseKill'); }
  if(P.p && P.p.shears && e.shearAt > time - .3){ run.shearsKills = (run.shearsKills || 0) + 1; save.stats.shearsKills = (save.stats.shearsKills || 0) + 1; if(save.stats.shearsKills >= 150) grantAch('shearsKill'); }
  if(P.p && P.p.thimble && e.thimAt > time - .3){ run.thimbleKills = (run.thimbleKills || 0) + 1; save.stats.thimbleKills = (save.stats.thimbleKills || 0) + 1; if(save.stats.thimbleKills >= 150) grantAch('thimbleKill'); }
  if(P.p && P.p.envelope && e.envAt > time - .3 && envOn()){ run.envKills = (run.envKills || 0) + 1; save.stats.envKills = (save.stats.envKills || 0) + 1; if(save.stats.envKills >= 150) grantAch('envelopeKill'); }
  if(P.p && P.p.sachet && e.sachetAt > time - .3 && sachetOn()){ run.sachetKills = (run.sachetKills || 0) + 1; save.stats.sachetKills = (save.stats.sachetKills || 0) + 1; if(save.stats.sachetKills >= 150) grantAch('sachetKill'); }
  if(P.p && P.p.lotus && e.lotusAt > time - .3 && lotusN() >= LOTUS_MAX){ run.lotusKills = (run.lotusKills || 0) + 1; save.stats.lotusKills = (save.stats.lotusKills || 0) + 1; if(save.stats.lotusKills >= 150) grantAch('lotusKill'); }
  if(P.p && P.p.diary && e.diaryAt > time - .3 && diaryN() >= DIARY_MAX){ run.diaryKills = (run.diaryKills || 0) + 1; save.stats.diaryKills = (save.stats.diaryKills || 0) + 1; if(save.stats.diaryKills >= 150) grantAch('diaryKill'); }
  if(P.p && P.p.coat && e.coatAt > time - .3 && e.coatN >= COAT_MAX){ run.coatKills = (run.coatKills || 0) + 1; save.stats.coatKills = (save.stats.coatKills || 0) + 1; if(save.stats.coatKills >= 150) grantAch('coatKill'); }
  if(P.p && P.p.tack && e.tackAt > time - .3){ run.tackKills = (run.tackKills || 0) + 1; save.stats.tackKills = (save.stats.tackKills || 0) + 1; if(save.stats.tackKills >= 150) grantAch('tackKill'); }
  if(e.crumpleAt > time - .3 && crumpleOn()){ run.crumpleKills = (run.crumpleKills || 0) + 1; save.stats.crumpleKills = (save.stats.crumpleKills || 0) + 1; if(run.crumpleKills >= 50) grantAch('crumpleKill'); }
  if(P.p && P.p.dew && e.dewAt > time - .3 && dewOn()){ run.dewKills = (run.dewKills || 0) + 1; save.stats.dewKills = (save.stats.dewKills || 0) + 1; if(run.dewKills >= 120) grantAch('dewKill'); }
  if(P.p && P.p.quill && e.quillAt > time - .3 && quillOn()){ run.quillKills = (run.quillKills || 0) + 1; save.stats.quillKills = (save.stats.quillKills || 0) + 1; if(run.quillKills >= 60) grantAch('quillKill'); }
  if(P.p && P.p.starch && e.starchAt > time - .3){ run.starchKills = (run.starchKills || 0) + 1; save.stats.starchKills = (save.stats.starchKills || 0) + 1; if(run.starchKills >= 200) grantAch('starchKill'); }
  if(P.p && P.p.tally && e.tallyAt === time){ run.tallyKills = (run.tallyKills || 0) + 1; save.stats.tallyKills = (save.stats.tallyKills || 0) + 1; if(save.stats.tallyKills >= 100) grantAch('tallyKill'); }
  if(P.p && P.p.fresh && e.freshAt === time){ run.freshKills = (run.freshKills || 0) + 1; save.stats.freshKills = (save.stats.freshKills || 0) + 1; if(save.stats.freshKills >= 150) grantAch('freshKill'); if(Math.random() < .35) bloom(e.x + rnd(-10, 10), e.y + rnd(-10, 10), false); texts.push({x:e.x, y:e.y - e.r - 12, v:'✨ 한 획!', t:.6}); }
  if(P.p && P.p.period && e.perAt > time - .6){ run.periodKills = (run.periodKills || 0) + 1; save.stats.periodKills = (save.stats.periodKills || 0) + 1; if(run.periodKills >= 150) grantAch('periodKill'); }
  if(P.p && P.p.loupe && (e.elite || e.boss) && e.loupeAt > time - .6){ run.loupeKills = (run.loupeKills || 0) + 1; save.stats.loupeKills = (save.stats.loupeKills || 0) + 1; if(save.stats.loupeKills >= 25) grantAch('loupeKill'); bloom(e.x + rnd(-14, 14), e.y + rnd(-14, 14), false); texts.push({x:e.x, y:e.y - e.r - 14, v:'🔍 찾았다!', t:.7}); }
  if(P.p && P.p.spyglass && e.spyAt > time - .6){ run.spyKills = (run.spyKills || 0) + 1; save.stats.spyKills = (save.stats.spyKills || 0) + 1; if(run.spyKills >= 100) grantAch('spyKill'); if(Math.random() < .1 + .03 * P.p.spyglass) bloom(e.x + rnd(-14, 14), e.y + rnd(-14, 14), false); }
  if(P.p && P.p.lamp && e.lit > time - .6){ run.lampKills = (run.lampKills || 0) + 1; if(run.lampKills >= 150) grantAch('lampKill'); if(Math.random() < .12 + .04 * P.p.lamp) bloom(e.x + rnd(-14, 14), e.y + rnd(-14, 14), false); }
  if(e.kind === 'eraser'){ save.stats.erasers = (save.stats.erasers || 0) + 1; if(save.stats.erasers >= 15) grantAch('eraser15'); const ate = e.ate || 0;
    if(!ate){ save.stats.eraserClean = (save.stats.eraserClean || 0) + 1; if(save.stats.eraserClean >= 8) grantAch('eraserClean'); }
    for(let i = 0; i < Math.min(4, 1 + Math.ceil(ate / 4)); i++) bloom(e.x + rnd(-20, 20), e.y + rnd(-20, 20), true); puff(e.x, e.y, '#FF9BB0', 12, 200); }
  if(e.kind === 'balloon'){ save.stats.balloons = (save.stats.balloons || 0) + 1; if(save.stats.balloons >= 15) grantAch('balloon15'); const a0 = Math.random() * TAU;
    for(let i = 0; i < BALLOON_N; i++){ const a = a0 + i / BALLOON_N * TAU; eshots.push({x:e.x, y:e.y, vx:Math.cos(a) * 160, vy:Math.sin(a) * 160, r:7, t:2.2, dmg:7}); }
    bfx.push({ring:true, x:e.x, y:e.y, t:0, max:.35, r:46, col:'#7A5FD0', w:5}); puff(e.x, e.y, '#7A5FD0', 14, 240);
    if(Math.hypot(e.x - P.x, e.y - P.y) > BALLOON_SAFE){ save.stats.balloonFar = (save.stats.balloonFar || 0) + 1; if(save.stats.balloonFar >= 20) grantAch('balloonFar'); } }
  if(e.kind === 'lead'){ save.stats.leads = (save.stats.leads || 0) + 1; if(save.stats.leads >= 15) grantAch('lead15'); }
  if(e.kind === 'seeker'){ save.stats.seekers = (save.stats.seekers || 0) + 1; if(save.stats.seekers >= 12) grantAch('seeker12'); if(e.sw > 0 || (e.hm && !e.hm.lost)){ save.stats.seekBreak = (save.stats.seekBreak || 0) + 1; texts.push({x:e.x, y:e.y - e.r - 10, v:'발사 취소!', t:.7, crit:true}); } e.hm = null; }
  if(e.kind === 'pinwheel'){ save.stats.pinwheels = (save.stats.pinwheels || 0) + 1; if(save.stats.pinwheels >= 12) grantAch('pinwheel12'); if(e.pw > 0 || e.ps > 0){ save.stats.pinBreak = (save.stats.pinBreak || 0) + 1; texts.push({x:e.x, y:e.y - e.r - 10, v:'날개 멈춤!', t:.6}); } }
  if(e.kind === 'sweep'){ save.stats.sweepers = (save.stats.sweepers || 0) + 1; if(save.stats.sweepers >= 12) grantAch('sweep12'); if(e.sw2 > 0 || e.ss > 0){ save.stats.sweepBreak = (save.stats.sweepBreak || 0) + 1; texts.push({x:e.x, y:e.y - e.r - 10, v:'붓 멈춤!', t:.6}); } }
  if(e.kind === 'tagger'){ save.stats.taggers = (save.stats.taggers || 0) + 1; if(save.stats.taggers >= 12) grantAch('tagger12'); if(e.gw > 0 || (P.tagBy === e && P.tagT > 0)){ save.stats.tagBreak = (save.stats.tagBreak || 0) + 1; texts.push({x:e.x, y:e.y - 30, v:'꼬리표 떼짐!', t:.7}); } if(P.tagBy === e){ P.tagBy = null; P.tagT = 0; } }
  if(e.kind === 'bouncer'){ save.stats.bouncers = (save.stats.bouncers || 0) + 1; if(save.stats.bouncers >= 12) grantAch('bouncer12'); if(e.kw > 0 || (e.kBall && e.kBall.t > 0)){ save.stats.bouncerBreak = (save.stats.bouncerBreak || 0) + 1; texts.push({x:e.x, y:e.y - e.r - 10, v:'공 멈춤!', t:.7}); if(e.kBall) e.kBall.t = 0; } }
  if(e.kind === 'quadrant'){ save.stats.quadrants = (save.stats.quadrants || 0) + 1; if(save.stats.quadrants >= 12) grantAch('quadrant12'); if(e.qdW > 0){ save.stats.quadrantBreak = (save.stats.quadrantBreak || 0) + 1; e.qdW = 0; texts.push({x:e.x, y:e.y - e.r - 10, v:'칸이 풀렸어요!', t:.7}); } }
  if(e.kind === 'bead'){ save.stats.beads = (save.stats.beads || 0) + 1; if(save.stats.beads >= 12) grantAch('bead12'); if(e.bdW > 0 || e.bdT > 0){ save.stats.beadBreak = (save.stats.beadBreak || 0) + 1; e.bdW = e.bdT = 0; e.bdS = null; texts.push({x:e.x, y:e.y - e.r - 10, v:'구슬이 흩어졌어요!', t:.7}); } }
  if(e.kind === 'loop'){ save.stats.loops = (save.stats.loops || 0) + 1; if(save.stats.loops >= 12) grantAch('loop12'); if(e.lpW > 0 || e.lpT > 0){ save.stats.loopBreak = (save.stats.loopBreak || 0) + 1; e.lpW = e.lpT = 0; texts.push({x:e.x, y:e.y - e.r - 10, v:'어지러워 쓰러졌어요!', t:.7}); } }
  if(e.kind === 'flee'){ save.stats.flees = (save.stats.flees || 0) + 1; if(save.stats.flees >= 12) grantAch('flee12'); if(e.flW > 0 || e.flT > 0){ save.stats.fleeBreak = (save.stats.fleeBreak || 0) + 1; e.flW = e.flT = 0; texts.push({x:e.x, y:e.y - e.r - 10, v:'술래가 넘어졌어요!', t:.7}); } }
  if(e.kind === 'crowd'){ save.stats.crowds = (save.stats.crowds || 0) + 1; if(save.stats.crowds >= 12) grantAch('crowd12'); if(e.cwW > 0 || e.cwT > 0){ save.stats.crowdBreak = (save.stats.crowdBreak || 0) + 1; e.cwW = e.cwT = 0; texts.push({x:e.x, y:e.y - e.r - 10, v:'술래가 사라졌어요!', t:.7}); } }
  if(e.kind === 'dare'){ save.stats.dares = (save.stats.dares || 0) + 1; if(save.stats.dares >= 12) grantAch('dare12'); if(e.dfW > 0 || e.dfT > 0){ save.stats.dareBreak = (save.stats.dareBreak || 0) + 1; e.dfW = e.dfT = 0; texts.push({x:e.x, y:e.y - e.r - 10, v:'불씨가 꺼졌어요!', t:.7}); } }
  if(e.kind === 'shade'){ save.stats.shades = (save.stats.shades || 0) + 1; if(save.stats.shades >= 12) grantAch('shade12'); if(e.sdW > 0 || e.sdT > 0){ save.stats.shadeBreak = (save.stats.shadeBreak || 0) + 1; e.sdW = e.sdT = 0; texts.push({x:e.x, y:e.y - e.r - 10, v:'해가 졌어요!', t:.7}); } }
  if(e.kind === 'peekaboo'){ save.stats.peekaboos = (save.stats.peekaboos || 0) + 1; if(save.stats.peekaboos >= 12) grantAch('peekaboo12'); if(e.pbW > 0 || e.pbT > 0){ save.stats.peekabooBreak = (save.stats.peekabooBreak || 0) + 1; e.pbW = e.pbT = 0; texts.push({x:e.x, y:e.y - e.r - 10, v:'찾기 놀이 끝!', t:.7}); } }
  if(e.kind === 'glutton'){ save.stats.gluttons = (save.stats.gluttons || 0) + 1; if(save.stats.gluttons >= 12) grantAch('glutton12'); if(e.glW > 0 || e.glT > 0){ save.stats.gluttonBreak = (save.stats.gluttonBreak || 0) + 1; e.glW = e.glT = 0; texts.push({x:e.x, y:e.y - e.r - 10, v:'입을 다물었어요!', t:.7}); } }
  if(e.kind === 'wink'){ save.stats.winks = (save.stats.winks || 0) + 1; if(save.stats.winks >= 12) grantAch('wink12'); if(e.wkW > 0 || e.wkT > 0){ save.stats.winkBreak = (save.stats.winkBreak || 0) + 1; e.wkW = e.wkT = 0; texts.push({x:e.x, y:e.y - e.r - 10, v:'윙크를 거뒀어요!', t:.7}); } }
  if(e.kind === 'tiptoe'){ save.stats.tiptoes = (save.stats.tiptoes || 0) + 1; if(save.stats.tiptoes >= 12) grantAch('tiptoe12'); if(e.ttW > 0 || e.ttT > 0){ save.stats.tiptoeBreak = (save.stats.tiptoeBreak || 0) + 1; e.ttW = e.ttT = 0; texts.push({x:e.x, y:e.y - e.r - 10, v:'귀를 내렸어요!', t:.7}); } }
  if(e.kind === 'zigzag'){ save.stats.zigzags = (save.stats.zigzags || 0) + 1; if(save.stats.zigzags >= 12) grantAch('zigzag12'); if(e.zzW > 0){ save.stats.zigzagBreak = (save.stats.zigzagBreak || 0) + 1; e.zzW = 0; texts.push({x:e.x, y:e.y - e.r - 10, v:'흔들기가 멈췄어요!', t:.7}); } }
  if(e.kind === 'compass'){ save.stats.compasses = (save.stats.compasses || 0) + 1; if(save.stats.compasses >= 12) grantAch('compass12'); if(e.cpW > 0){ save.stats.compassBreak = (save.stats.compassBreak || 0) + 1; e.cpW = 0; texts.push({x:e.x, y:e.y - e.r - 10, v:'바늘이 멈췄어요!', t:.7}); } }
  if(e.kind === 'hoop'){ save.stats.hoops = (save.stats.hoops || 0) + 1; if(save.stats.hoops >= 12) grantAch('hoop12'); if(e.hpW > 0){ save.stats.hoopBreak = (save.stats.hoopBreak || 0) + 1; e.hpW = 0; texts.push({x:e.x, y:e.y - e.r - 10, v:'후프가 떨어졌어요!', t:.7}); } }
  if(e.kind === 'carousel'){ save.stats.carousels = (save.stats.carousels || 0) + 1; if(save.stats.carousels >= 12) grantAch('carousel12'); if(e.cgW > 0 || e.cgT > 0){ save.stats.carouselBreak = (save.stats.carouselBreak || 0) + 1; e.cgW = e.cgT = 0; texts.push({x:e.x, y:e.y - e.r - 10, v:'목마가 멈췄어요!', t:.7}); } }
  if(e.kind === 'drum'){ save.stats.drums = (save.stats.drums || 0) + 1; if(save.stats.drums >= 12) grantAch('drum12'); if(e.drW > 0 || e.drT > 0){ save.stats.drumBreak = (save.stats.drumBreak || 0) + 1; e.drW = e.drT = 0; texts.push({x:e.x, y:e.y - e.r - 10, v:'북이 찢어졌어요!', t:.7}); } }
  if(e.kind === 'hurdle'){ save.stats.hurdles = (save.stats.hurdles || 0) + 1; if(save.stats.hurdles >= 12) grantAch('hurdle12'); if(e.hdW > 0 || e.hdT > 0){ save.stats.hurdleBreak = (save.stats.hurdleBreak || 0) + 1; e.hdW = e.hdT = 0; texts.push({x:e.x, y:e.y - e.r - 10, v:'허들이 쓰러졌어요!', t:.7}); } }
  if(e.kind === 'gaze'){ save.stats.gazes = (save.stats.gazes || 0) + 1; if(save.stats.gazes >= 12) grantAch('gaze12'); if(e.gzW > 0 || e.gzT > 0){ save.stats.gazeBreak = (save.stats.gazeBreak || 0) + 1; e.gzW = e.gzT = 0; texts.push({x:e.x, y:e.y - e.r - 10, v:'눈을 감았어요!', t:.7}); } }
  if(e.kind === 'leash'){ save.stats.leashes = (save.stats.leashes || 0) + 1; if(save.stats.leashes >= 12) grantAch('leash12'); if(e.lsW > 0 || e.lsT > 0){ save.stats.leashBreak = (save.stats.leashBreak || 0) + 1; e.lsW = e.lsT = 0; texts.push({x:e.x, y:e.y - e.r - 10, v:'목줄 풀림!', t:.7}); } }
  if(e.kind === 'scope'){ save.stats.scopes = (save.stats.scopes || 0) + 1; if(save.stats.scopes >= 12) grantAch('scope12'); if(e.scW > 0 || e.scT > 0 || e.scL > 0){ save.stats.scopeBreak = (save.stats.scopeBreak || 0) + 1; e.scW = e.scT = e.scL = 0; texts.push({x:e.x, y:e.y - e.r - 10, v:'조준 해제!', t:.7}); } }
  if(e.kind === 'tracks'){ save.stats.tracks = (save.stats.tracks || 0) + 1; if(save.stats.tracks >= 12) grantAch('tracks12'); if(e.tkW > 0 || e.tkT > 0 || (e.tkP && e.tkP.length)){ save.stats.tracksBreak = (save.stats.tracksBreak || 0) + 1; e.tkW = e.tkT = 0; e.tkP = []; texts.push({x:e.x, y:e.y - e.r - 10, v:'발자국 멈춤!', t:.7}); } }
  if(e.kind === 'blinds'){ save.stats.blinds = (save.stats.blinds || 0) + 1; if(save.stats.blinds >= 12) grantAch('blinds12'); if(e.bt > 0){ save.stats.blindsBreak = (save.stats.blindsBreak || 0) + 1; e.bt = 0; texts.push({x:e.x, y:e.y - e.r - 10, v:'블라인드 걷힘!', t:.7}); } }
  if(e.kind === 'fence'){ save.stats.fences = (save.stats.fences || 0) + 1; if(save.stats.fences >= 12) grantAch('fence12'); if(e.fw > 0 || e.ft > 0){ save.stats.fenceBreak = (save.stats.fenceBreak || 0) + 1; e.fw = e.ft = 0; texts.push({x:e.x, y:e.y - e.r - 10, v:'울타리 무너짐!', t:.7}); } }
  if(e.kind === 'signpost'){ save.stats.signposts = (save.stats.signposts || 0) + 1; if(save.stats.signposts >= 12) grantAch('signpost12'); if(e.nw > 0 || e.nt > 0){ save.stats.signBreak = (save.stats.signBreak || 0) + 1; e.nw = e.nt = 0; texts.push({x:e.x, y:e.y - e.r - 10, v:'이정표 뽑힘!', t:.7}); } }
  if(e.kind === 'statue'){ save.stats.statues = (save.stats.statues || 0) + 1; if(save.stats.statues >= 12) grantAch('statue12'); if(e.zw > 0 || e.zt > 0){ save.stats.statueBreak = (save.stats.statueBreak || 0) + 1; e.zw = e.zt = 0; texts.push({x:e.x, y:e.y - e.r - 10, v:'땡!', t:.7}); } }
  if(e.kind === 'iris'){ save.stats.irises = (save.stats.irises || 0) + 1; if(save.stats.irises >= 12) grantAch('iris12'); if(e.iw > 0 || e.it > 0){ save.stats.irisBreak = (save.stats.irisBreak || 0) + 1; e.iw = e.it = 0; texts.push({x:e.x, y:e.y - e.r - 10, v:'조리개 닫힘!', t:.7}); } }
  if(e.kind === 'pincer'){ save.stats.pincers = (save.stats.pincers || 0) + 1; if(save.stats.pincers >= 12) grantAch('pincer12'); if(e.jw > 0 || e.jt > 0){ save.stats.pincerBreak = (save.stats.pincerBreak || 0) + 1; texts.push({x:e.x, y:e.y - e.r - 10, v:'집게 풀림!', t:.7}); } }
  if(e.kind === 'tide'){ save.stats.tides = (save.stats.tides || 0) + 1; if(save.stats.tides >= 12) grantAch('tide12'); if(e.tw > 0 || e.tt > 0){ save.stats.tideBreak = (save.stats.tideBreak || 0) + 1; texts.push({x:e.x, y:e.y - e.r - 10, v:'파도 잠잠!', t:.7}); } }
  if(e.kind === 'search'){ save.stats.searchers = (save.stats.searchers || 0) + 1; if(save.stats.searchers >= 12) grantAch('search12'); if(e.qw > 0 || e.qt > 0){ save.stats.searchBreak = (save.stats.searchBreak || 0) + 1; texts.push({x:e.x, y:e.y - e.r - 10, v:'불빛 꺼짐!', t:.7}); } }
  if(e.kind === 'tracer'){ save.stats.tracers = (save.stats.tracers || 0) + 1; if(save.stats.tracers >= 12) grantAch('tracer12'); if(e.trT > 0 || (e.trPts && e.trPts.some(q => !q.b))){ save.stats.traceBreak = (save.stats.traceBreak || 0) + 1; texts.push({x:e.x, y:e.y - e.r - 10, v:'발자취 끊김!', t:.6}); } }
  if(e.kind === 'checker'){ save.stats.checkers = (save.stats.checkers || 0) + 1; if(save.stats.checkers >= 12) grantAch('checker12'); if(e.cw2 > 0 || e.cs2 > 0){ save.stats.checkerBreak = (save.stats.checkerBreak || 0) + 1; texts.push({x:e.x, y:e.y - e.r - 10, v:'바둑판 접힘!', t:.6}); } }
  if(e.kind === 'parasol'){ save.stats.parasols = (save.stats.parasols || 0) + 1; if(save.stats.parasols >= 12) grantAch('parasol12'); if(e.pw2 > 0 || e.ps2 > 0){ save.stats.parasolBreak = (save.stats.parasolBreak || 0) + 1; texts.push({x:e.x, y:e.y - e.r - 10, v:'양산 접힘!', t:.6}); } }
  if(e.kind === 'cone'){ save.stats.cones = (save.stats.cones || 0) + 1; if(save.stats.cones >= 12) grantAch('cone12'); if(e.kw > 0 || e.ks > 0){ save.stats.coneBreak = (save.stats.coneBreak || 0) + 1; texts.push({x:e.x, y:e.y - e.r - 10, v:'부채 접힘!', t:.6}); } }
  if(e.kind === 'cross'){ save.stats.crosses = (save.stats.crosses || 0) + 1; if(save.stats.crosses >= 12) grantAch('cross12'); if(e.cw > 0 || e.cs > 0){ save.stats.crossBreak = (save.stats.crossBreak || 0) + 1; texts.push({x:e.x, y:e.y - e.r - 10, v:'먹줄 끊김!', t:.6}); } }
  if(e.kind === 'mortar'){ save.stats.mortars = (save.stats.mortars || 0) + 1; if(save.stats.mortars >= 12) grantAch('mortar12'); if(e.mw > 0 || (e.shells && e.shells.some(sh => !sh.done))){ save.stats.mortarBreak = (save.stats.mortarBreak || 0) + 1; texts.push({x:e.x, y:e.y - e.r - 10, v:'포대 멈춤!', t:.6}); } }
  if(e.kind === 'lasso'){ save.stats.lassos = (save.stats.lassos || 0) + 1; if(save.stats.lassos >= 12) grantAch('lasso12'); if(e.lw > 0 || e.lt >= 0){ save.stats.lassoBreak = (save.stats.lassoBreak || 0) + 1; texts.push({x:e.x, y:e.y - e.r - 10, v:'올가미 끊기!', t:.7, crit:true}); } }
  if(e.kind === 'moon'){ save.stats.moons = (save.stats.moons || 0) + 1; if(save.stats.moons >= 12) grantAch('moon12'); if(e.mw > 0 || e.mw2 > 0){ save.stats.moonBreak = (save.stats.moonBreak || 0) + 1; texts.push({x:e.x, y:e.y - e.r - 10, v:'달 지우기!', t:.7, crit:true}); } }
  if(e.kind === 'spider'){ save.stats.spiders = (save.stats.spiders || 0) + 1; if(save.stats.spiders >= 12) grantAch('spider12'); if(e.tie > 0 || e.sw > 0){ save.stats.spiderFree = (save.stats.spiderFree || 0) + 1; texts.push({x:e.x, y:e.y - e.r - 10, v:e.tie > 0 ? '풀려났어요!' : '실 끊기!', t:.7, crit:true}); } e.tie = 0; }
  if(e.kind === 'boomer'){ save.stats.boomers = (save.stats.boomers || 0) + 1; if(save.stats.boomers >= 12) grantAch('boomer12'); if(e.bw > 0 || (e.bt != null && e.bt < 1)){ save.stats.boomBreak = (save.stats.boomBreak || 0) + 1; texts.push({x:e.x, y:e.y - e.r - 10, v:'부메랑 끊기!', t:.7, crit:true}); } }
  if(e.kind === 'prism'){ save.stats.prisms = (save.stats.prisms || 0) + 1; if(save.stats.prisms >= 12) grantAch('prism12'); if(e.pw > 0 || e.ps > 0){ save.stats.prismBreak = (save.stats.prismBreak || 0) + 1; texts.push({x:e.x, y:e.y - e.r - 10, v:'빛 끊기!', t:.7, crit:true}); } }
  if(e.kind === 'ripple'){ save.stats.ripples = (save.stats.ripples || 0) + 1; if(save.stats.ripples >= 12) grantAch('ripple12'); if(e.rip > 0 || e.ripW >= 0){ save.stats.ripBreak = (save.stats.ripBreak || 0) + 1; texts.push({x:e.x, y:e.y - e.r - 10, v:'물결 전에!', t:.7, crit:true}); } }
  if(e.kind === 'stamp'){ save.stats.stamps = (save.stats.stamps || 0) + 1; if(save.stats.stamps >= 12) grantAch('stamp12'); if(e.daze > 0){ save.stats.stampDaze = (save.stats.stampDaze || 0) + 1; if(save.stats.stampDaze >= 10) grantAch('stampDaze10'); texts.push({x:e.x, y:e.y - e.r - 10, v:'멍할 때!', t:.7, crit:true}); } }
  if(e.kind === 'snip'){ save.stats.snips = (save.stats.snips || 0) + 1; if(save.stats.snips >= 12) grantAch('snip12'); if(e.snip > 0){ save.stats.snipBreak = (save.stats.snipBreak || 0) + 1; texts.push({x:e.x, y:e.y - e.r - 10, v:'자르기 전에!', t:.7, crit:true}); } }
  if(e.kind === 'nib'){ save.stats.nibs = (save.stats.nibs || 0) + 1; if(e.aim > 0){ save.stats.nibBreak = (save.stats.nibBreak || 0) + 1; if(save.stats.nibBreak >= 8) grantAch('nibBreak8'); texts.push({x:e.x, y:e.y - e.r - 10, v:'쏘기 전에!', t:.7, crit:true}); } }
  if(e.kind === 'trick'){ save.stats.tricks = (save.stats.tricks || 0) + 1; if(save.stats.tricks >= 12) grantAch('trick12'); let n = 0;
    for(const o of enemies){ if(o.dead || o.kind !== 'decoy' || o.master !== e) continue; o.dead = true; n++; puff(o.x, o.y, '#B49BFF', 10, 200); bfx.push({ring:true, x:o.x, y:o.y, t:0, max:.35, r:34, col:'#B49BFF', w:4}); }
    if(n >= 2){ save.stats.trickWipes = (save.stats.trickWipes || 0) + 1; if(save.stats.trickWipes >= 10) grantAch('trickWipe10'); texts.push({x:e.x, y:e.y - e.r - 10, v:'진짜를 찾았다! ×' + n, t:1, crit:true}); for(let i = 0; i < n; i++) gems.push({x:e.x + rnd(-24, 24), y:e.y + rnd(-24, 24), v:3, big:true}); } }
  if(e.kind === 'shell'){ save.stats.shells = (save.stats.shells || 0) + 1; if(save.stats.shells >= 12) grantAch('shell12'); }
  if(e.kind === 'leech'){ save.stats.leeches = (save.stats.leeches || 0) + 1; }
  if(e.kind === 'mender'){ save.stats.menders = (save.stats.menders || 0) + 1; if(save.stats.menders >= 15) grantAch('mender15'); if(!e.mended){ save.stats.menderQuick = (save.stats.menderQuick || 0) + 1; } }
  if(e.kind === 'vortex'){ save.stats.vortexes = (save.stats.vortexes || 0) + 1; if(save.stats.vortexes >= 15) grantAch('vortex15'); let n = 0;
    for(const o of enemies){ if(o === e || o.dead || o.boss || o.elite) continue; if(Math.hypot(o.x - e.x, o.y - e.y) < 150){ damage(o, 40 + P.lv * 2, (o.x - e.x) * 2, (o.y - e.y) * 2, 'vortex'); n++; } }
    bfx.push({ring:true, x:e.x, y:e.y, t:0, max:.5, r:150, col:'#8A6BFF', w:5}); puff(e.x, e.y, '#8A6BFF', 14, 260); if(n) texts.push({x:e.x, y:e.y - 26, v:'휩쓸기 ×' + n, t:.9, crit:true}); }
  if(e.kind === 'thief'){ save.stats.thieves = (save.stats.thieves || 0) + 1; if((e.loot || 0) >= 8){ save.stats.thiefRich = (save.stats.thiefRich || 0) + 1; if(save.stats.thiefRich >= 5) grantAch('thief5'); }
    const back = Math.ceil((e.loot || 0) * 1.5); for(let i = 0; i < Math.min(12, back); i++) gems.push({x:e.x + rnd(-30, 30), y:e.y + rnd(-30, 30), v:Math.ceil(back / Math.min(12, back)), big:true}); if(back) texts.push({x:e.x, y:e.y - e.r - 10, v:'조각 ×1.5', t:.9, crit:true}); puff(e.x, e.y, '#8E7BD0', 10, 200); }
  if(e.kind === 'fuse' && !e.boomed) fuseBoom(e, false);
  if(e.kind === 'split') splitBlob(e);
  if(P.p.sharpen && !e.boss && shaving < 2 && Math.random() < .05 * P.p.sharpen) shave(e);
  if(e.kind === 'twin'){ save.stats.twins = (save.stats.twins || 0) + 1; const m = e.mate;
    if(m && m.dead && m.diedAt != null && time - m.diedAt < 1.5){ save.stats.twinPairs = (save.stats.twinPairs || 0) + 1; if(save.stats.twinPairs >= 10) grantAch('twin10');
      for(let i = 0; i < 4; i++) gems.push({x:e.x + rnd(-24, 24), y:e.y + rnd(-24, 24), v:3, big:true}); texts.push({x:e.x, y:e.y - e.r - 12, v:'쌍둥이 한꺼번에!', t:1, crit:true}); bfx.push({ring:true, x:e.x, y:e.y, t:0, max:.5, r:70, col:'#6A86C8', w:5}); }
    e.diedAt = time; }
  if(e.kind === 'seal'){ save.stats.seals = (save.stats.seals || 0) + 1; puff(e.x, e.y, '#E0352B', 12, 220); }
  if(e.kind === 'pot'){ run.pots = (run.pots || 0) + 1; save.stats.pots = (save.stats.pots || 0) + 1; if(save.stats.pots >= 20) grantAch('pot20'); bloom(e.x, e.y, true); puff(e.x, e.y, '#2F5C8F', 16, 260); goo.push({x:e.x, y:e.y, r:30, t:2.5, max:2.5, seed:e.seed, blue:true}); }
  if(e.kind === 'big'){ for(let i = 0; i < 2; i++){ const c = makeEnemy('blot', e.x + rnd(-10, 10), e.y + rnd(-10, 10)); c.kx = rnd(-140, 140); c.ky = rnd(-140, 140); } }
  if(e.kind === 'mist' && !e.child){ for(let i = 0; i < 2; i++){ const c = makeEnemy('mist', e.x + rnd(-8, 8), e.y + rnd(-8, 8)); c.r = 10; c.hp = c.maxHp = c.maxHp * .35; c.child = true; c.kx = rnd(-160, 160); c.ky = rnd(-160, 160); } }
  if(e.boss){
    sfx('bigkill'); shake = 1; hitstop = .35; vibrate([60, 40, 120]);
    for(let i = 0; i < 4; i++) bfx.push({ring:true, x:e.x, y:e.y, t:-i * .15, max:.9, r:e.r * (5 + i * 2), col:i % 2 ? '#FFD23F' : '#FFFFFF', w:10 - i * 2});
    bfx.push({flashW:true, x:e.x, y:e.y, t:0, max:.5});
    chests.push({x:e.x, y:e.y, big:true, t:0});
    for(let i = 0; i < 30; i++) gems.push({x:e.x + rnd(-80, 80), y:e.y + rnd(-80, 80), v:5, big:true});
    boss = null; $('bossBar').hidden = true;
    run.win = true; run.bosses++; save.stats.bosses++;
    grantAch('clear' + ST.id); grantAch('c_' + CH.id); if(save.stats.bosses >= 5) grantAch('boss5');
    for(const o of enemies) if(!o.dead){ o.dead = true; puff(o.x, o.y, o.col, 5); bloom(o.x, o.y); }
    if(run.endless){
      run.cycle++; events = makeEvents(time - 30); Music.mode = 'calm';
      $('goal').textContent = `${run.cycle + 1}번째 보스 ${fmt(time + RUN_LEN - 30)}`;
      toast(`정원을 지켰어요. ${run.cycle + 1}번째 밤이 와요`, true);
      return;
    }
    setTimeout(() => { if(state === 'play' || state === 'chest') endRun(true); }, 2600);
    toast('정원을 되찾았어요', true);
    return;
  }
  if(e.elite){
    sfx('bigkill'); hitstop = .08; shake = Math.max(shake, .35);
    chests.push({x:e.x, y:e.y, t:0});
    for(let i = 0; i < 10; i++) gems.push({x:e.x + rnd(-30, 30), y:e.y + rnd(-30, 30), v:3, big:true});
    gems.push({x:e.x + 20, y:e.y, heal:true});
    return;
  }
  sfx('kill');
  gems.push({x:e.x, y:e.y, v:e.xp, big:ENEMY[e.kind].xp > 1});
  const r = Math.random();
  if(r < .005) gems.push({x:e.x + 8, y:e.y, heal:true});
  else if(r < .008) gems.push({x:e.x - 8, y:e.y, mag:true});
  else if(r < .0095) gems.push({x:e.x, y:e.y + 8, bomb:true});
}
function hurtPlayer(dmg){
  if(P.inv > 0 || state !== 'play') return;
  if(P.shieldOn){ P.shieldOn = false; P.shieldT = 0; P.inv = .5; save.stats.shieldBlocks = (save.stats.shieldBlocks || 0) + 1; if(save.stats.shieldBlocks >= 30) grantAch('shield30');
    bfx.push({ring:true, x:P.x, y:P.y, t:0, max:.45, r:130, col:'#E0352B', w:6}); puff(P.x, P.y, '#E0352B', 12, 240); texts.push({x:P.x, y:P.y - 30, v:'막았어요!', t:.8, crit:true}); sfx('stamp');
    for(const e of enemies){ if(e.dead || e.boss) continue; const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy) || 1; if(d < 130 + e.r) damage(e, 12 + P.lv * 1.2, dx / d * 420, dy / d * 420, 'shield'); }
    return; }
  dmg *= Math.pow(.92, P.p.umbrella || 0);
  P.hp -= dmg; P.inv = .6; lastHitAt = time;
  if(P.p.lotus){ if(lotusN() >= 2) texts.push({x:P.x, y:P.y - 58, v:'꽃잎이 졌어요', t:.8}); P.lotusAt = time; }
  if(P.p.crumple && P.hp > 0){ if(!(P.crumpleT > 0)) save.stats.crumples = (save.stats.crumples || 0) + 1; P.crumpleT = CRUMPLE_T; texts.push({x:P.x, y:P.y - 46, v:'구김! 반격', t:.7}); }
  if(P.p.bookmark && P.hp < P.maxHp * BM_LOW && (P.bmCd || 0) <= 0){ const lv = P.p.bookmark; P.hp = Math.max(0, P.hp) + P.maxHp * (.2 + .05 * lv); P.inv = 1.5; P.bmCd = BM_CD0 - 12 * lv; // 책갈피: 위험할 때 한 번 버텨요
    bfx.push({ring:true, x:P.x, y:P.y, t:0, max:.5, r:160, col:'#E0352B', w:5}); texts.push({x:P.x, y:P.y - 40, v:'책갈피!', t:1, crit:true}); sfx('evo');
    for(const e of enemies){ if(e.dead || e.boss) continue; const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy) || 1; if(d < 160){ e.kx += dx / d * 600; e.ky += dy / d * 600; } }
    save.stats.bookmarkSaves = (save.stats.bookmarkSaves || 0) + 1; if(save.stats.bookmarkSaves >= 5) grantAch('bookmark5'); run.bmSaves = (run.bmSaves || 0) + 1; if(run.bmSaves >= 3) grantAch('bookmark3'); }
  if(P.p.thorn && P.hp > 0){ const lv = P.p.thorn, R = 110 + lv * 14, td = 10 + lv * 8 + P.lv * 1.2 + dmg * .8; let n = 0; // 먹물 가시: 맞은 만큼 되갚아요
    bfx.push({ring:true, x:P.x, y:P.y, t:0, max:.35, r:R, col:'#5A3FD0', w:5}); puff(P.x, P.y, '#5A3FD0', 10 + lv * 2, 300);
    for(let i = 0; i < 12; i++){ const a = i / 12 * TAU; parts.push({x:P.x + Math.cos(a) * 14, y:P.y + Math.sin(a) * 14, vx:Math.cos(a) * R * 3.2, vy:Math.sin(a) * R * 3.2, t:.28, max:.28, col:'#5A3FD0', r:3.5}); }
    for(const e of enemies){ if(e.dead) continue; const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy) || 1; if(d < R + e.r){ damage(e, e.boss ? td * .5 : td, dx / d * 360, dy / d * 360, 'thorn'); n++; } }
    if(n){ save.stats.thornHits = (save.stats.thornHits || 0) + n; if(save.stats.thornHits >= 150) grantAch('thorn150'); if(n >= 8) grantAch('thornBig'); texts.push({x:P.x, y:P.y - 44, v:'가시 ×' + n, t:.8}); } }
  if(save.set.shake) shake = Math.max(shake, .25);
  sfx('hurt'); vibrate(30);
  if(P.hp <= 0){
    if(P.revive > 0){
      P.revive--; P.hp = P.maxHp * .5; P.inv = 2.5;
      for(const e of enemies) if(!e.boss){ const d = Math.hypot(e.x - P.x, e.y - P.y); if(d < 300){ e.kx += (e.x - P.x) / (d || 1) * 900; e.ky += (e.y - P.y) / (d || 1) * 900; } }
      parts.push({ring:true, x:P.x, y:P.y, r:20, max:300, t:.6, col:'#007AFF'});
      toast('두 번째 기회로 일어났어요', true); sfx('evo');
    } else { P.hp = 0; endRun(false); }
  }
}

/* ───────── 무기 ───────── */
const cdReady = (k, base) => { P.cd[k] = (P.cd[k] || 0) - DT; if(P.cd[k] <= 0){ P.cd[k] = base * P.cdMul; return true; } return false; };
let DT = 0;
function weapons(dt){
  DT = dt;
  const A = P.areaMul;
  // 잉크탄
  if(P.w.pen){
    const l = P.w.pen, evo = P.evo.pen;
    const rate = evo ? .32 : [0, .7, .66, .6, .54, .48][l];
    if((P.cd.pen = (P.cd.pen || 0) - dt) <= 0){
      const tgt = nearestEnemy(P.x, P.y, 560);
      if(tgt){
        P.cd.pen = rate * P.cdMul;
        const n = evo ? 5 : [0, 1, 2, 2, 3, 3][l], spread = evo ? .3 : .15, base = Math.atan2(tgt.y - P.y, tgt.x - P.x);
        for(let i = 0; i < n; i++){
          const a = base + (i - (n - 1) / 2) * spread, s = evo ? 480 : 440;
          bullets.push({x:P.x, y:P.y, vx:Math.cos(a) * s, vy:Math.sin(a) * s, t:1.4, dmg:evo ? 17 : [0, 10, 10, 12, 13, 15][l], pierce:evo ? 3 : l >= 5 ? 1 : 0, hitIds:[], homing:evo, r:evo ? 6 : 5});
        }
        sfx('shoot');
      }
    }
  }
  // 지우개 고리
  P.orbs = [];
  if(P.w.orbit){
    const l = P.w.orbit, evo = P.evo.orbit;
    const n = evo ? 8 : [0, 2, 3, 3, 4, 5][l], R = (evo ? 92 : 58 + l * 5) * A, size = (evo ? 15 : 10 + (l >= 3 ? 2 : 0)) * A;
    P.orbA += dt * (evo ? 3.6 : 2.4 + (l >= 5 ? .8 : 0));
    for(let i = 0; i < n; i++){ const a = P.orbA + i * TAU / n; P.orbs.push({x:P.x + Math.cos(a) * R, y:P.y + Math.sin(a) * R, r:size}); }
    const dmg = evo ? 24 : 6 + l * 3;
    for(const o of P.orbs) for(const e of enemies){
      if(e.dead || e.ohit > 0) continue;
      const dx = e.x - o.x, dy = e.y - o.y;
      if(dx * dx + dy * dy < (e.r + o.r) ** 2){ const d = Math.hypot(dx, dy) || 1; e.ohit = .3; damage(e, dmg, dx / d * 220, dy / d * 220, 'orbit'); }
    }
  }
  // 물결
  if(P.w.wave){
    const l = P.w.wave, evo = P.evo.wave;
    if(cdReady('wave', evo ? 1.7 : [0, 3.4, 3.1, 2.6, 2.4, 2.2][l])){
      const max = (evo ? 270 : 110 + l * 20) * A, dmg = evo ? 28 : 8 + l * 3;
      parts.push({wave:true, x:P.x, y:P.y, r:10, max, dmg, hit:new Set(), t:9, pull:evo, seed:Math.random() * 9});
      for(let i = 0; i < 16; i++){ const a = i / 16 * TAU + rnd(-.1, .1), sp = rnd(260, 400); parts.push({x:P.x, y:P.y, vx:Math.cos(a) * sp, vy:Math.sin(a) * sp, r:rnd(2, 4), t:rnd(.3, .5), col:'#7FC8FF'}); }
      if(l >= 5 || evo) setTimeout(() => { if(P) parts.push({wave:true, x:P.x, y:P.y, r:10, max:max * .8, dmg:dmg * .7, hit:new Set(), t:9}); }, 220);
      sfx('wave');
    }
  }
  // 도장
  if(P.w.stamp){
    const l = P.w.stamp, evo = P.evo.stamp;
    if(cdReady('stamp', evo ? 1.4 : [0, 2.3, 2.1, 1.9, 1.8, 1.5][l]) && enemies.length){
      const n = evo ? 4 : 1 + Math.floor(l / 2);
      const near = enemies.filter(e => !e.dead && Math.abs(e.x - P.x) < W / zoom / 2 && Math.abs(e.y - P.y) < H / zoom / 2);
      for(let i = 0; i < n && near.length; i++){
        const e = near.splice(Math.floor(Math.random() * near.length), 1)[0];
        parts.push({stamp:true, x:e.x, y:e.y, r:(evo ? 92 : 40 + l * 7) * A, t:.95, fall:.34, fall0:.34, dmg:evo ? 50 : 15 + l * 6, done:false, pool:evo});
      }
    }
  }
  // 붓
  if(P.w.brush){
    const l = P.w.brush, evo = P.evo.brush;
    if(cdReady('brush', evo ? .85 : [0, 1.3, 1.2, 1.1, 1.0, .9][l])){
      const range = (evo ? 150 : 88 + l * 12) * A, dmg = evo ? 34 : 12 + l * 4;
      const dirs = evo ? [0] : l >= 3 ? [P.face, P.face + Math.PI] : [P.face];
      for(const d of dirs) swings.push({a:d, range, arc:evo ? TAU : (l >= 5 ? 2.4 : 2.0), t:.22, max:.22, dmg, hit:new Set(), full:evo});
      sfx('swing');
    }
  }
  // 형광 광선
  if(P.w.laser){
    const l = P.w.laser, evo = P.evo.laser;
    if(evo){
      P.laserA = (P.laserA || 0) + dt * 1.4;
      if(cdReady('laser', .12)){ for(let i = 0; i < 3; i++) fireBeam(P.laserA + i * TAU / 3, 340 * A, 16 * A, 9, .14); }
    } else if(cdReady('laser', [0, 2.4, 2.2, 2.0, 1.8, 1.6][l])){
      const tgt = nearestEnemy(P.x, P.y, 600), base = tgt ? Math.atan2(tgt.y - P.y, tgt.x - P.x) : P.face;
      const angs = l >= 5 ? [base, base + TAU / 3, base - TAU / 3] : l >= 3 ? [base, base + Math.PI] : [base];
      for(const a of angs) fireBeam(a, 520 * A, (10 + (l >= 2 ? 6 : 0)) * A, l >= 4 ? 30 : 18 + l * 2, .3);
      sfx('laser');
    }
  }
  // 종이비행기: 앞으로 날아가다 가까운 얼룩 쪽으로 크게 휘어 돌며 꿰뚫어요. 진화하면 종이학이 계속 날아다녀요
  if(P.w.plane){
    const l = P.w.plane, evo = P.evo.plane, pm = P.projMul || 1;
    if(evo){ while(planes.filter(q => q.crane).length < 4){ const a = Math.random() * TAU; planes.push({crane:true, x:P.x, y:P.y, a, spd:300 * pm, t:1e9, dmg:22, hit:new Map(), wob:Math.random() * 9}); } }
    else if(cdReady('plane', [0, 2.2, 2.0, 1.9, 1.8, 1.6][l])){
      const n = l >= 5 ? 3 : l >= 3 ? 2 : 1, tgt = nearestEnemy(P.x, P.y, 520), base = tgt ? Math.atan2(tgt.y - P.y, tgt.x - P.x) : P.face;
      for(let i = 0; i < n; i++) planes.push({x:P.x, y:P.y, a:base + (i - (n - 1) / 2) * .7, spd:330 * pm, t:(l >= 4 ? 2.8 : 2.1), dmg:[0, 12, 15, 16, 18, 20][l], hit:new Map(), wob:Math.random() * 9});
      sfx('swing');
    }
  } else if(planes.length) planes.length = 0;
  // 클립
  if(P.w.clip){
    const l = P.w.clip, evo = P.evo.clip;
    if(cdReady('clip', evo ? 1.2 : [0, 1.8, 1.7, 1.6, 1.5, 1.3][l])){
      const n = evo ? 6 : [0, 1, 2, 2, 3, 3][l], tgt = nearestEnemy(P.x, P.y, 500);
      const base = tgt ? Math.atan2(tgt.y - P.y, tgt.x - P.x) : P.face;
      for(let i = 0; i < n; i++){
        const a = evo ? base + i * TAU / n : base + (i - (n - 1) / 2) * .5;
        clips.push({x:P.x, y:P.y, a, dist:0, max:(evo ? 220 : 170 + (l >= 3 ? 70 : 0)) * A, out:true, spd:evo ? 520 : 420 + (l >= 5 ? 100 : 0), dmg:evo ? 26 : 10 + l * 3, hit:new Map(), spin:0, curve:evo});
      }
    }
  }
}
// 먹물병: 얼룩 무리에 포물선으로 던져 깨지면 둘레를 치고 먹물 웅덩이를 남겨요. 진화하면 큰 호수가 얼룩을 느리게 해요
function bottleWeapon(){
  if(!P.w.bottle) return; const l = P.w.bottle, evo = P.evo.bottle, A = P.areaMul;
  if(!cdReady('bottle', evo ? 1.7 : [0, 2.6, 2.4, 2.3, 2.1, 1.9][l])) return;
  const n = evo ? 4 : [0, 1, 1, 2, 2, 3][l], near = enemies.filter(e => !e.dead && Math.hypot(e.x - P.x, e.y - P.y) < 420);
  for(let i = 0; i < n; i++){ const t = near.length ? near[Math.floor(Math.random() * near.length)] : null; const a = Math.random() * TAU, tx = t ? t.x + rnd(-20, 20) : P.x + Math.cos(a) * 160, ty = t ? t.y + rnd(-20, 20) : P.y + Math.sin(a) * 160;
    bottles.push({x0:P.x, y0:P.y, x:P.x, y:P.y, tx, ty, t:0, max:.55 + i * .06, spin:rnd(-12, 12), dmg:(evo ? 34 : 14 + l * 5), r:(evo ? 64 : 42 + (l >= 4 ? 14 : 0)) * A, pr:(evo ? 92 : 40 + (l >= 4 ? 16 : 0)) * A, pt:evo ? 4 : l >= 4 ? 3 : 2.2, evo}); }
  sfx('pick');
}
// 컴퍼스: 얼룩 무리 한가운데 바늘을 꽂고, 펜 끝이 0.7초에 한 바퀴 돌며 원 위의 얼룩을 한 번씩 맞혀요
function compassWeapon(){
  if(!P.w.compass) return; const l = P.w.compass, evo = P.evo.compass, A = P.areaMul;
  if(!cdReady('compass', evo ? 2.2 : [0, 3.4, 3.2, 3.0, 2.9, 2.5][l])) return;
  const n = evo ? 2 : l >= 4 ? 2 : 1, near = enemies.filter(e => !e.dead && Math.hypot(e.x - P.x, e.y - P.y) < 380);
  for(let i = 0; i < n; i++){ let cx = P.x, cy = P.y;
    if(near.length){ const t = near[Math.floor(Math.random() * near.length)]; let sx = 0, sy = 0, c = 0; for(const e of near) if(Math.hypot(e.x - t.x, e.y - t.y) < 140){ sx += e.x; sy += e.y; c++; } cx = sx / c; cy = sy / c; }
    else { const a = Math.random() * TAU; cx = P.x + Math.cos(a) * 120; cy = P.y + Math.sin(a) * 120; }
    const R = (evo ? 120 : 70 + (l >= 3 ? 22 : 0)) * A;
    compasses.push({x:cx, y:cy, R, t:-i * .18, max:.7, a0:Math.random() * TAU, dmg:evo ? 30 : 12 + l * 4 + (l >= 5 ? 6 : 0), hit:new Set(), evo}); }
  sfx('pick');
}
// 스테이플러: 가까운 얼룩 쪽 부채꼴로 철심을 박아 잠깐 묶어요(e.pinT). 진화하면 사방 9발
function stapleWeapon(){
  if(!P.w.staple) return; const l = P.w.staple, evo = P.evo.staple;
  if(!cdReady('staple', evo ? 1.3 : [0, 2.2, 2.0, 1.9, 1.8, 1.6][l])) return;
  const tgt = nearestEnemy(P.x, P.y, 460), base = tgt ? Math.atan2(tgt.y - P.y, tgt.x - P.x) : P.face, n = evo ? 9 : l >= 2 ? 5 : 3, sp = evo ? TAU / n : .2;
  for(let i = 0; i < n; i++){ const a = base + (evo ? i * sp : (i - (n - 1) / 2) * sp), v = (evo ? 700 : 600 + (l >= 5 ? 90 : 0)) * (1 + .12 * (P.p.wind || 0));
    staples.push({x:P.x, y:P.y, vx:Math.cos(a) * v, vy:Math.sin(a) * v, a, t:STAPLE_LIFE, dmg:evo ? 22 : 8 + l * 3 + (l >= 5 ? 5 : 0), pin:evo ? 1.2 : l >= 3 ? .85 : .6, pierce:evo ? 3 : l >= 4 ? 1 : 0, hit:new Set()}); }
  sfx('pick');
}
// 30cm 자: 가까운 얼룩 쪽에 그림자가 비치고 .18초 뒤 탁! 한 줄(길이 len, 폭 RULER_W)을 모두 때려요
const RULER_W = 36, RULER_DROP = .18;
function rulerWeapon(){
  if(!P.w.ruler) return; const l = P.w.ruler, evo = P.evo.ruler;
  if(!cdReady('ruler', evo ? 1.6 : [0, 2.4, 2.2, 2.0, 1.9, 1.7][l])) return;
  const tgt = nearestEnemy(P.x, P.y, 420); if(!tgt && !evo) return; const base = tgt ? Math.atan2(tgt.y - P.y, tgt.x - P.x) : P.face;
  const dirs = evo ? [0, 1, 2, 3].map(i => base + i * Math.PI / 2) : l >= 4 ? [base, base + Math.PI] : [base];
  const len = (evo ? 320 : 220 + (l >= 2 ? 50 : 0) + l * 8) * (P.areaMul || 1), dmg = evo ? 32 : 14 + (l >= 3 ? 8 : 0) + l * 3 + (l >= 5 ? 6 : 0);
  for(const a of dirs) rulers.push({x:P.x, y:P.y, a, len, dmg, t:RULER_DROP + .3, hitDone:false});
}
function stepRulers(dt){
  for(const r of rulers){ r.t -= dt; if(r.t <= 0){ r.done = true; continue; }
    if(!r.hitDone && r.t <= .3){ r.hitDone = true; const ca = Math.cos(r.a), sa = Math.sin(r.a); let n = 0;
      for(const e of enemies){ if(e.dead) continue; const px = e.x - r.x, py = e.y - r.y, t = px * ca + py * sa, side = -px * sa + py * ca; if(t < -e.r || t > r.len + e.r || Math.abs(side) > RULER_W / 2 + e.r) continue;
        const sg = side >= 0 ? 1 : -1; damage(e, r.dmg, -sa * sg * 70, ca * sg * 70, 'ruler'); n++; }
      if(n){ save.stats.rulerHits = (save.stats.rulerHits || 0) + n; if(save.stats.rulerHits >= 400) grantAch('ruler400'); if(n >= 6){ grantAch('ruler6'); texts.push({x:r.x + ca * r.len / 2, y:r.y + sa * r.len / 2 - 20, v:'한 줄 정리! ×' + n, t:.8, crit:true}); } }
      shake = Math.max(shake, .25); sfx('stamp'); for(let i = 0; i < 6; i++){ const k = Math.random(); puff(r.x + ca * r.len * k, r.y + sa * r.len * k, '#E8C46A', 2, 90); } } }
  rulers = rulers.filter(r => !r.done);
}
function drawRulers(){
  for(const r of rulers){ ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.a); const drop = r.t > .3, k = drop ? 1 - (r.t - .3) / RULER_DROP : 1, fade = drop ? 1 : r.t / .3;
    if(drop){ ctx.fillStyle = `rgba(30,30,40,${.12 + .18 * k})`; ctx.fillRect(0, -RULER_W / 2, r.len, RULER_W); }
    const lift = drop ? (1 - k) * 26 : 0; ctx.globalAlpha = drop ? .35 + .65 * k : fade; ctx.translate(0, -lift);
    ctx.fillStyle = TH === 'night' ? '#D9B85C' : '#F2CC66'; ctx.fillRect(0, -RULER_W / 2, r.len, RULER_W); ctx.strokeStyle = '#9A7420'; ctx.lineWidth = 2; ctx.strokeRect(0, -RULER_W / 2, r.len, RULER_W);
    ctx.strokeStyle = 'rgba(80,58,16,.75)'; ctx.lineWidth = 1.4; ctx.beginPath(); for(let x = 8, i = 0; x < r.len - 4; x += 10, i++){ const h = i % 5 === 0 ? 12 : 6; ctx.moveTo(x, -RULER_W / 2); ctx.lineTo(x, -RULER_W / 2 + h); } ctx.stroke();
    ctx.restore(); }
}
function stepStaples(dt){
  for(const s of staples){ s.t -= dt; s.x += s.vx * dt; s.y += s.vy * dt; if(s.t <= 0){ s.done = true; continue; }
    for(const e of enemies){ if(e.dead || s.hit.has(e.id)) continue; if((e.x - s.x) ** 2 + (e.y - s.y) ** 2 < (e.r + 6) ** 2){ s.hit.add(e.id); const was = e.pinT > 0; e.pinT = Math.max(e.pinT || 0, e.boss ? s.pin * .35 : s.pin); damage(e, s.dmg, s.vx * .04, s.vy * .04, 'staple');
      save.stats.stapleHits = (save.stats.stapleHits || 0) + 1; if(save.stats.stapleHits >= 400) grantAch('staple400'); if(e.dead && was){ save.stats.pinKills = (save.stats.pinKills || 0) + 1; if(save.stats.pinKills >= 60) grantAch('pin60'); }
      if(s.pierce-- <= 0){ s.done = true; break; } } } }
  staples = staples.filter(s => !s.done);
}
const STAPLE_LIFE = .55;
function stepCompasses(dt){
  for(const c of compasses){ c.t += dt; if(c.t < 0) continue; const k = Math.min(1, c.t / c.max), a = c.a0 + k * TAU, rs = c.evo ? [c.R, c.R * .55] : [c.R];
    for(const r of rs){ const tx = c.x + Math.cos(a) * r, ty = c.y + Math.sin(a) * r;
      if(Math.random() < .5) parts.push({x:tx, y:ty, vx:rnd(-20, 20), vy:rnd(-20, 20), t:.35, max:.35, col:c.evo ? '#FFB52B' : '#3A5BD9', r:2.2});
      for(const e of enemies){ if(e.dead || c.hit.has(e.id * 2 + (r === c.R ? 0 : 1))) continue; if(Math.hypot(e.x - tx, e.y - ty) < e.r + 16){ c.hit.add(e.id * 2 + (r === c.R ? 0 : 1)); const d = Math.hypot(e.x - c.x, e.y - c.y) || 1; damage(e, c.dmg, (e.x - c.x) / d * 60, (e.y - c.y) / d * 60, 'compass'); c.hits = (c.hits || 0) + 1; } } }
    if(k >= 1 && !c.done){ c.done = true; save.stats.compassHits = (save.stats.compassHits || 0) + (c.hits || 0); if(save.stats.compassHits >= 300) grantAch('compass300');
      if(c.evo){ for(const e of enemies){ if(e.dead || e.boss) continue; const d = Math.hypot(e.x - c.x, e.y - c.y); if(d < c.R + e.r && d > 1){ const pull = e.elite ? 120 : 420; e.kx -= (e.x - c.x) / d * pull; e.ky -= (e.y - c.y) / d * pull; } } shake = Math.max(shake, .12); }
      c.fade = .35; }
    if(c.done) c.fade -= dt; }
  compasses = compasses.filter(c => !c.done || c.fade > 0);
}
function stepBottles(dt){
  for(const b of bottles){ b.t += dt; const k = Math.min(1, b.t / b.max); b.x = b.x0 + (b.tx - b.x0) * k; b.y = b.y0 + (b.ty - b.y0) * k; b.h = Math.sin(k * Math.PI) * 90;
    if(k >= 1 && !b.done){ b.done = true; let n = 0; for(const e of enemies){ if(e.dead) continue; const d = Math.hypot(e.x - b.tx, e.y - b.ty); if(d < b.r + e.r){ damage(e, b.dmg, (e.x - b.tx) / (d || 1) * 160, (e.y - b.ty) / (d || 1) * 160, 'bottle'); n++; } }
      save.stats.bottleHits = (save.stats.bottleHits || 0) + n; if(save.stats.bottleHits >= 400) grantAch('bottle400');
      pools.push({x:b.tx, y:b.ty, r:b.pr, t:b.pt, max:b.pt, tick:0, ink:true, dmg:b.evo ? 12 : 6 + P.w.bottle, slow:b.evo});
      for(let i = 0; i < 12; i++){ const a = Math.random() * TAU, sp = rnd(120, 300); parts.push({x:b.tx, y:b.ty, vx:Math.cos(a) * sp, vy:Math.sin(a) * sp, r:rnd(2, 5), t:rnd(.25, .45), col:i % 3 ? '#3B2A5A' : '#9DB8FF'}); }
      parts.push({ring:true, x:b.tx, y:b.ty, r:b.r * .3, max:b.r, t:.25, col:'#6A5AA8'}); sfx('stamp'); } }
  bottles = bottles.filter(b => !b.done);
}
// 먹구름: 가까운 얼룩 위로 떠가며 비를 뿌려요(맞은 얼룩은 젖어서 느려져요). 진화하면 번개
function rainWeapon(dt){
  if(!P.w.rain){ rains.length = 0; return; }
  const l = P.w.rain, evo = P.evo.rain, A = P.areaMul;
  const n = evo ? 4 : [0, 1, 1, 2, 2, 3][l], R = (evo ? 74 : 44 + (l >= 2 ? 12 : 0)) * A, tick = evo ? .22 : l >= 4 ? .28 : .34, dmg = evo ? 9 : 4 + l * 1.2;
  while(rains.length < n){ const a = rains.length * 2.1; rains.push({x:P.x + Math.cos(a) * 60, y:P.y + Math.sin(a) * 60, tk:Math.random() * tick, bolt:1 + rains.length * .5, seed:Math.random() * 9}); }
  rains.length = n;
  const taken = new Set();
  rains.forEach((c, i) => {
    // 목표: 아직 다른 구름이 맡지 않은 가까운 얼룩, 없으면 주인 곁
    let tgt = null, bd = 420 * 420; for(const e of enemies){ if(e.dead || taken.has(e.id)) continue; const d = (e.x - P.x) ** 2 + (e.y - P.y) ** 2; if(d < bd){ bd = d; tgt = e; } }
    if(tgt) taken.add(tgt.id);
    const tx = tgt ? tgt.x : P.x + Math.cos(time + i * 2.1) * 70, ty = tgt ? tgt.y : P.y + Math.sin(time + i * 2.1) * 50;
    const sp = (evo ? 230 : 170) * dt; const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy); if(d > 1){ c.x += dx / d * Math.min(d, sp); c.y += dy / d * Math.min(d, sp); }
    c.tk -= dt; if(c.tk <= 0){ c.tk = tick;
      for(const e of enemies){ if(e.dead) continue; if((e.x - c.x) ** 2 + (e.y - c.y) ** 2 < (R + e.r) ** 2){ damage(e, dmg, 0, 0, 'rain'); e.wet = 1.5; } }
      if(Math.random() < .5) parts.push({x:c.x + rnd(-R, R) * .7, y:c.y + rnd(-R, R) * .4, vx:0, vy:0, r:rnd(2, 4), t:.25, col:'rgba(94,92,230,.55)'});
    }
    if(evo){ c.bolt -= dt; if(c.bolt <= 0){ c.bolt = 2; const vs = enemies.filter(e => !e.dead && (e.x - c.x) ** 2 + (e.y - c.y) ** 2 < (R * 1.6) ** 2); const e = vs[Math.floor(Math.random() * vs.length)];
      if(e){ damage(e, 42, 0, 0, 'rain'); e.wet = 2; parts.push({bolt:true, x:e.x, y:e.y, t:.22, max:.22, seed:Math.random() * 99}); parts.push({flash:true, x:e.x, y:e.y, r:70, t:.18, max:.18, col:'#B9B8FF'}); sfx('bolt'); shake = Math.max(shake, .12); } } }
  });
}
function tapeWeapon(dt){
  if(!P.w.tape){ tapes.length = 0; tapeLast = null; return; }
  const l = P.w.tape, evo = P.evo.tape, A = P.areaMul, life = evo ? 5.5 : 2.4 + (l >= 2 ? 1 : 0), wd = (l >= 3 ? 13 : 9) * A, dmg = evo ? 9 : 3 + l * 1.4;
  if(!tapeLast) tapeLast = {x:P.x, y:P.y};
  const mv = Math.hypot(P.x - tapeLast.x, P.y - tapeLast.y);
  if(mv > 16){ const nx = -(P.y - tapeLast.y) / mv, ny = (P.x - tapeLast.x) / mv, a = Math.atan2(P.y - tapeLast.y, P.x - tapeLast.x);
    tapes.push({x1:tapeLast.x, y1:tapeLast.y, x2:P.x, y2:P.y, t:life, max:life, w:wd, a});
    if(l >= 5 || evo){ const o = 16 * A; tapes.push({x1:tapeLast.x + nx * o, y1:tapeLast.y + ny * o, x2:P.x + nx * o, y2:P.y + ny * o, t:life, max:life, w:wd * .8, a, b:1}); }
    tapeLast = {x:P.x, y:P.y}; if(tapes.length > 260) tapes.splice(0, tapes.length - 260); }
  for(const e of enemies){ if(e.dead) continue; e.tapeT = (e.tapeT || 0) - dt;
    let on = false; for(let i = tapes.length - 1; i >= 0 && !on; i--){ const g = tapes[i]; if(Math.abs(e.x - g.x1) > 60 || Math.abs(e.y - g.y1) > 60) continue; const vx = g.x2 - g.x1, vy = g.y2 - g.y1, L2 = vx * vx + vy * vy || 1; const k = Math.max(0, Math.min(1, ((e.x - g.x1) * vx + (e.y - g.y1) * vy) / L2)); const qx = g.x1 + vx * k - e.x, qy = g.y1 + vy * k - e.y; if(qx * qx + qy * qy < (g.w + e.r) ** 2) on = true; }
    if(on){ if(!e.boss) e.sticky = .35; if(e.tapeT <= 0){ e.tapeT = .32; damage(e, dmg, 0, 0, 'tape'); run.taped = (run.taped || 0) + 1; save.stats.tapeHits = (save.stats.tapeHits || 0) + 1; } } }
  for(let i = tapes.length - 1; i >= 0; i--){ const g = tapes[i]; g.t -= dt; if(g.t <= 0){ tapes.splice(i, 1);
    if(evo && !g.b && Math.random() < .35){ const cx = (g.x1 + g.x2) / 2, cy = (g.y1 + g.y2) / 2, R = 38 * A; for(const e of enemies){ if(!e.dead && (e.x - cx) ** 2 + (e.y - cy) ** 2 < (R + e.r) ** 2) damage(e, 14, 0, 0, 'tape'); } parts.push({flash:true, x:cx, y:cy, r:R, t:.16, max:.16, col:'#FFD9A8'}); for(let k = 0; k < 4; k++) parts.push({x:cx, y:cy, vx:rnd(-90, 90), vy:rnd(-90, 90), r:rnd(2, 3.5), t:.3, col:'rgba(240,180,110,.8)'}); } } }
}
function drawTapes(){
  if(!tapes.length) return;
  ctx.save(); ctx.lineCap = 'butt'; const evo = P.evo.tape;
  for(const g of tapes){ const al = .85 * Math.min(1, g.t / .5);
    ctx.globalAlpha = al; ctx.strokeStyle = evo ? '#F5B979' : '#F3D9A4'; ctx.lineWidth = g.w * 1.5; ctx.beginPath(); ctx.moveTo(g.x1, g.y1); ctx.lineTo(g.x2, g.y2); ctx.stroke();
    ctx.globalAlpha = al * .55; ctx.strokeStyle = 'rgba(160,110,50,.6)'; ctx.lineWidth = 1; const nx = -Math.sin(g.a) * g.w * .7, ny = Math.cos(g.a) * g.w * .7;
    ctx.beginPath(); ctx.moveTo(g.x1 + nx, g.y1 + ny); ctx.lineTo(g.x2 + nx, g.y2 + ny); ctx.moveTo(g.x1 - nx, g.y1 - ny); ctx.lineTo(g.x2 - nx, g.y2 - ny); ctx.stroke(); }
  ctx.restore();
}
function drawRains(){
  for(const c of rains){
    const R = (P.evo.rain ? 74 : 44 + ((P.w.rain || 0) >= 2 ? 12 : 0)) * P.areaMul, cy = c.y - 70, evo = P.evo.rain;
    // 땅의 젖은 원
    ctx.fillStyle = 'rgba(94,92,230,.08)'; ctx.beginPath(); ctx.ellipse(c.x, c.y, R, R * .55, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(94,92,230,.22)'; ctx.lineWidth = 1.2; ctx.beginPath(); for(let k = 0; k < 3; k++){ const ph = (time * 1.6 + k / 3 + c.seed) % 1, rr = R * .25 + ph * R * .7; ctx.moveTo(c.x + rr, c.y); ctx.ellipse(c.x, c.y, rr, rr * .5, 0, 0, TAU); } ctx.stroke();
    // 빗줄기
    ctx.strokeStyle = 'rgba(70,72,170,.5)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.beginPath();
    for(let k = 0; k < (evo ? 22 : 12); k++){ const fx = ((k * 37.7 + c.seed * 50) % (R * 1.6)) - R * .8, ph = (time * 2.4 + k * .37 + c.seed) % 1, y1 = cy + 10 + ph * (c.y - cy - 4); ctx.moveTo(c.x + fx, y1); ctx.lineTo(c.x + fx - 2, y1 + 9); }
    ctx.stroke(); ctx.lineCap = 'butt';
    // 구름 (그림자 + 몽글몽글 덩어리 + 윤기)
    const w = R * (evo ? 1.05 : .95), bob = Math.sin(time * 2 + c.seed) * 3;
    ctx.fillStyle = 'rgba(40,40,80,.1)'; ctx.beginPath(); ctx.ellipse(c.x, cy + 18 + bob, w, 10, 0, 0, TAU); ctx.fill();
    const g = ctx.createLinearGradient(0, cy - 26, 0, cy + 16); g.addColorStop(0, evo ? '#8E8CF0' : '#9DA3C8'); g.addColorStop(1, evo ? '#3C3A8A' : '#5A6088'); ctx.fillStyle = g;
    ctx.beginPath(); for(const [ox, oy, rr] of [[-.55, .1, .38], [-.2, -.2, .48], [.25, -.12, .44], [.6, .12, .34], [0, .18, .5]]) { ctx.moveTo(c.x + ox * w + rr * w, cy + oy * w * .6 + bob); ctx.arc(c.x + ox * w, cy + oy * w * .6 + bob, rr * w, 0, TAU); } ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(c.x - w * .25, cy - w * .2 + bob, w * .28, w * .1, -.3, 0, TAU); ctx.fill();
    // 눈 (귀여운 졸린 눈)
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(c.x - 8, cy + 2 + bob, 3.5, .2, Math.PI - .2); ctx.moveTo(c.x + 11.5, cy + 2 + bob); ctx.arc(c.x + 8, cy + 2 + bob, 3.5, .2, Math.PI - .2); ctx.stroke();
  }
}
function fireBeam(a, len, w, dmg, life){
  const x2 = P.x + Math.cos(a) * len, y2 = P.y + Math.sin(a) * len;
  beams.push({x1:P.x, y1:P.y, x2, y2, w, t:life, max:life});
  for(const e of enemies){
    if(e.dead) continue;
    // 점과 선분 거리
    const vx = x2 - P.x, vy = y2 - P.y, wx = e.x - P.x, wy = e.y - P.y;
    const c = clamp((wx * vx + wy * vy) / (vx * vx + vy * vy), 0, 1), dx = P.x + vx * c - e.x, dy = P.y + vy * c - e.y;
    if(dx * dx + dy * dy < (e.r + w / 2) ** 2) damage(e, dmg, Math.cos(a) * 60, Math.sin(a) * 60, 'laser');
  }
}

/* ───────── 업데이트 ───────── */
function update(dt){
  if(hitstop > 0){ hitstop -= dt; return; }
  time += dt;
  Music.intensity = clamp(time / RUN_LEN, 0, 1);
  // 이동
  let mx = 0, my = 0;
  if(keys.KeyA || keys.ArrowLeft) mx -= 1; if(keys.KeyD || keys.ArrowRight) mx += 1;
  if(keys.KeyW || keys.ArrowUp) my -= 1;   if(keys.KeyS || keys.ArrowDown) my += 1;
  if(stick.on){
    const dx = stick.x - stick.ox, dy = stick.y - stick.oy, d = Math.hypot(dx, dy);
    if(d > 6){ const m = Math.min(1, d / 48); mx = dx / d * m; my = dy / d * m; }
    if(d > 70){ stick.ox = stick.x - dx / d * 70; stick.oy = stick.y - dy / d * 70; }
  }
  const ml = Math.hypot(mx, my); if(ml > 1){ mx /= ml; my /= ml; }
  let stuck = false; for(const g of goo){ if(!g.blue && (P.x - g.x) ** 2 + (P.y - g.y) ** 2 < (g.r + P.r * .4) ** 2){ stuck = true; break; } }
  if(stuck){ run.gooHit = true; if(Math.random() < dt * 8 && ml > .1) parts.push({x:P.x + rnd(-8, 8), y:P.y + P.r * .6, vx:rnd(-20, 20), vy:rnd(-30, -10), r:rnd(2, 4), t:.4, col:'#23343F'}); if(!save.seenGoo){ save.seenGoo = 1; toast('끈적한 잉크를 밟으면 느려져요. 달팽이 얼룩을 먼저 지워요'); } }
  { const nl = enemies.filter(o => o.att && !o.dead).length; P.slowK = (stuck ? .58 : 1) * Math.pow(.8, nl); }
  { const wk = wingOn() ? 1 + WING_SPD0 + .04 * P.p.wing : 1; if(wk > 1 && ml > .1){ run.wingT = (run.wingT || 0) + dt; if(run.wingT >= 60) grantAch('wing60'); } P.x += mx * P.speed * P.slowK * wk * dt; P.y += my * P.speed * P.slowK * wk * dt; }
  if(ml > .1){ P.movAt = time; P.face = Math.atan2(my, mx); P.moved += ml * P.speed * dt; }
  if(ml > .1 || P.dashT > 0) P.anchT = 0; else { const was = anchorOn(); P.anchT = (P.anchT || 0) + dt; if(!was && anchorOn()){ save.stats.anchorDrops = (save.stats.anchorDrops || 0) + 1; texts.push({x:P.x, y:P.y - P.r - 30, v:'⚓ 닻을 내렸어요', t:.6}); } }
  if(ml > .1 || P.dashT > 0){ const was = kiteOn(); P.kiteT = (P.kiteT || 0) + dt; if(!was && kiteOn()){ save.stats.kiteLifts = (save.stats.kiteLifts || 0) + 1; texts.push({x:P.x, y:P.y - P.r - 30, v:'🪁 연이 떴어요', t:.6}); } } else P.kiteT = 0;
  if(P.p.still){ const lv = P.p.still; if(ml > .1 || P.dashT > 0){ P.stillT = 0; P.stillOn = false; } else { P.stillT = (P.stillT || 0) + dt; if(P.stillT >= STILL_WAIT && !P.stillOn){ P.stillOn = true; P.stillTick = 0; bfx.push({ring:true, x:P.x, y:P.y, t:0, max:.4, r:STILL_R0 + lv * 14, col:'#3A3F8F', w:4}); } }
    if(P.stillOn){ P.stillTick -= dt; if(P.stillTick <= 0){ P.stillTick = .5; const R = STILL_R0 + lv * 14, d0 = 6 + lv * 4 + P.lv * .6; let n = 0;
      for(const e of enemies){ if(e.dead) continue; const d = Math.hypot(e.x - P.x, e.y - P.y); if(d < R + e.r){ damage(e, e.boss ? d0 * .5 : d0, 0, 0, 'still'); n++; } }
      if(P.hp < P.maxHp){ const h = Math.min(P.maxHp - P.hp, .5 + lv * .15); P.hp += h; run.stillHeal = (run.stillHeal || 0) + h; if(run.stillHeal >= 30) grantAch('stillHeal'); }
      if(n){ save.stats.stillHits = (save.stats.stillHits || 0) + n; if(save.stats.stillHits >= 200) grantAch('still200'); }
      bfx.push({ring:true, x:P.x, y:P.y, t:0, max:.5, r:R, col:'rgba(58,63,143,.55)', w:3}); } } }
  P.inv = Math.max(0, P.inv - dt);
  updateSkills(dt);
  P.regenT += dt; if(P.regenT >= 1){ P.regenT = 0; P.hp = Math.min(P.maxHp, P.hp + P.regen); }
  run.noHitBest = Math.max(run.noHitBest, time - lastHitAt);

  // 사건
  while(events.length && time >= events[0].t){ const ev = events.shift(); ev.f(); toast(ev.msg, ev.big); if(ev.big) sfx('elite'); }
  // 생성
  if(!boss){
    const t = time / 60;
    const rate = (1 + t * 1.2 + t * t * .3) * (time < 60 ? 1.5 - time / 60 * .5 : 1); // 첫 1분은 심심하지 않게 더 자주
    spawnAcc += rate * dt;
    const cap = Math.min(340, 120 + t * 26);
    while(spawnAcc >= 1){
      spawnAcc -= 1;
      if(enemies.length > cap) continue;
      const k = ST.kinds, r = Math.random();
      let kind = 'blot';
      if(time > 30 && r < .22) kind = 'drop';
      else if(time > 70 && r < .32) kind = 'big';
      else if(k.includes('spit') && time > 50 && r < .42) kind = 'spit';
      else if(k.includes('dash') && time > 90 && r < .5) kind = 'dash';
      else if(k.includes('mist') && time > 40 && r < .62) kind = 'mist';
      else if(k.includes('pot') && time > 150 && r < .65) kind = 'pot';
      else if(k.includes('snail') && time > 60 && r < .71) kind = 'snail';
      else if(k.includes('seal') && time > 45 && r < .76) kind = 'seal';
      else if(k.includes('eraser') && time > 80 && r < .8 && enemies.filter(o => o.kind === 'eraser').length < 4) kind = 'eraser';
      else if(k.includes('fuse') && time > 70 && r < .815 && enemies.filter(o => o.kind === 'fuse').length < 5) kind = 'fuse';
      else if(k.includes('thief') && time > 60 && r < .835 && enemies.filter(o => o.kind === 'thief').length < 3) kind = 'thief';
      else if(k.includes('twin') && time > 65 && r < .855 && enemies.filter(o => o.kind === 'twin').length < 8) kind = 'twin';
      else if(k.includes('split') && time > 50 && r < .875 && enemies.filter(o => o.kind === 'split' && !o.gen).length < 4) kind = 'split';
      else if(k.includes('vortex') && time > 100 && r < .89 && enemies.filter(o => o.kind === 'vortex').length < 2) kind = 'vortex';
      else if(k.includes('leech') && time > 90 && r < .92 && enemies.filter(o => o.kind === 'leech').length < 4) kind = 'leech';
      else if(k.includes('shell') && time > 85 && r < .935 && enemies.filter(o => o.kind === 'shell').length < 3) kind = 'shell';
      else if(k.includes('balloon') && time > 60 && r < .96 && enemies.filter(o => o.kind === 'balloon').length < 4) kind = 'balloon';
      else if(k.includes('lead') && time > 70 && r < .968 && enemies.filter(o => o.kind === 'lead').length < 3) kind = 'lead';
      else if(k.includes('ripple') && time > 85 && r < .955 && enemies.filter(o => o.kind === 'ripple').length < 2) kind = 'ripple';
      else if(k.includes('moon') && time > 95 && r < .9587 && enemies.filter(o => o.kind === 'moon').length < 2) kind = 'moon';
      else if(k.includes('spider') && time > 90 && r < .9585 && enemies.filter(o => o.kind === 'spider').length < 2) kind = 'spider';
      else if(k.includes('boomer') && time > 95 && r < .959 && enemies.filter(o => o.kind === 'boomer').length < 2) kind = 'boomer';
      else if(k.includes('seeker') && time > 90 && r < .9591 && enemies.filter(o => o.kind === 'seeker').length < 2) kind = 'seeker';
      else if(k.includes('pinwheel') && time > 95 && r < .9598 && enemies.filter(o => o.kind === 'pinwheel').length < 2) kind = 'pinwheel';
      else if(k.includes('sweep') && time > 95 && r < .9597 && enemies.filter(o => o.kind === 'sweep').length < 2) kind = 'sweep';
      else if(k.includes('cross') && time > 95 && r < .9595 && enemies.filter(o => o.kind === 'cross').length < 2) kind = 'cross';
      else if(k.includes('cone') && time > 95 && r < .9594 && enemies.filter(o => o.kind === 'cone').length < 2) kind = 'cone';
      else if(k.includes('quadrant') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'quadrant').length < 2) kind = 'quadrant';
      else if(k.includes('bead') && time > 95 && r < .958 && enemies.filter(o => o.kind === 'bead').length < 2) kind = 'bead';
      else if(k.includes('loop') && time > 95 && r < .9582 && enemies.filter(o => o.kind === 'loop').length < 2) kind = 'loop';
      else if(k.includes('flee') && time > 95 && r < .9584 && enemies.filter(o => o.kind === 'flee').length < 2) kind = 'flee';
      else if(k.includes('crowd') && time > 95 && r < .9588 && enemies.filter(o => o.kind === 'crowd').length < 2) kind = 'crowd';
      else if(k.includes('dare') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'dare').length < 2) kind = 'dare';
      else if(k.includes('shade') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'shade').length < 2) kind = 'shade';
      else if(k.includes('peekaboo') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'peekaboo').length < 2) kind = 'peekaboo';
      else if(k.includes('glutton') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'glutton').length < 2) kind = 'glutton';
      else if(k.includes('wink') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'wink').length < 2) kind = 'wink';
      else if(k.includes('tiptoe') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'tiptoe').length < 2) kind = 'tiptoe';
      else if(k.includes('zigzag') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'zigzag').length < 2) kind = 'zigzag';
      else if(k.includes('compass') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'compass').length < 2) kind = 'compass';
      else if(k.includes('hoop') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'hoop').length < 2) kind = 'hoop';
      else if(k.includes('carousel') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'carousel').length < 2) kind = 'carousel';
      else if(k.includes('drum') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'drum').length < 2) kind = 'drum';
      else if(k.includes('hurdle') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'hurdle').length < 2) kind = 'hurdle';
      else if(k.includes('gaze') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'gaze').length < 2) kind = 'gaze';
      else if(k.includes('leash') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'leash').length < 2) kind = 'leash';
      else if(k.includes('scope') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'scope').length < 2) kind = 'scope';
      else if(k.includes('tracks') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'tracks').length < 2) kind = 'tracks';
      else if(k.includes('blinds') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'blinds').length < 2) kind = 'blinds';
      else if(k.includes('fence') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'fence').length < 2) kind = 'fence';
      else if(k.includes('signpost') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'signpost').length < 2) kind = 'signpost';
      else if(k.includes('statue') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'statue').length < 2) kind = 'statue';
      else if(k.includes('iris') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'iris').length < 2) kind = 'iris';
      else if(k.includes('tagger') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'tagger').length < 2) kind = 'tagger';
      else if(k.includes('bouncer') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'bouncer').length < 2) kind = 'bouncer';
      else if(k.includes('pincer') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'pincer').length < 2) kind = 'pincer';
      else if(k.includes('tide') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'tide').length < 2) kind = 'tide';
      else if(k.includes('search') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'search').length < 2) kind = 'search';
      else if(k.includes('tracer') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'tracer').length < 2) kind = 'tracer';
      else if(k.includes('checker') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'checker').length < 2) kind = 'checker';
      else if(k.includes('parasol') && time > 95 && r < .9592 && enemies.filter(o => o.kind === 'parasol').length < 2) kind = 'parasol';
      else if(k.includes('mortar') && time > 95 && r < .9593 && enemies.filter(o => o.kind === 'mortar').length < 2) kind = 'mortar';
      else if(k.includes('lasso') && time > 95 && r < .9589 && enemies.filter(o => o.kind === 'lasso').length < 2) kind = 'lasso';
      else if(k.includes('prism') && time > 90 && r < .957 && enemies.filter(o => o.kind === 'prism').length < 2) kind = 'prism';
      else if(k.includes('stamp') && time > 75 && r < .958 && enemies.filter(o => o.kind === 'stamp').length < 3) kind = 'stamp';
      else if(k.includes('snip') && time > 80 && r < .962 && enemies.filter(o => o.kind === 'snip').length < 2) kind = 'snip';
      else if(k.includes('nib') && time > 95 && r < .965 && enemies.filter(o => o.kind === 'nib').length < 2) kind = 'nib';
      else if(k.includes('trick') && time > 80 && r < .95 && enemies.filter(o => o.kind === 'trick').length < 2) kind = 'trick';
      else if(k.includes('mender') && time > 75 && r < .905 && enemies.filter(o => o.kind === 'mender').length < 2) kind = 'mender';
      if(kind === 'twin'){ spawnTwins(); continue; }
      if(kind === 'split'){ const e = spawnEnemy('split'); e.gen = 0; e.fam = {left:7, t0:null}; continue; }
      spawnEnemy(kind);
    }
  } else {
    spawnAcc += dt * 1.2; while(spawnAcc >= 1){ spawnAcc--; if(enemies.length < 60) spawnEnemy(Math.random() < .5 ? 'blot' : 'drop'); }
  }

  weapons(dt); rainWeapon(dt); tapeWeapon(dt); bottleWeapon(); stepBottles(dt); compassWeapon(); stepCompasses(dt); stapleWeapon(); stepStaples(dt); rulerWeapon(); stepRulers(dt);
  updateEnemies(dt);
  if(state !== 'play') return;
  updateProjectiles(dt); updateBossFx(dt);
  updatePickups(dt);

  while(P.xp >= P.next){ P.xp -= P.next; P.lv++; P.next = xpNeed(P.lv); pendingLv++; if(P.p && P.p.envelope){ P.envT = ENV_T; save.stats.envelopes = (save.stats.envelopes || 0) + 1; } }
  if(pendingLv > 0 && state === 'play'){ pendingLv--; openLevel(); }
  shake = Math.max(0, shake - dt * 1.6);
  $('vignette').style.opacity = P.hp / P.maxHp < .3 ? .6 + Math.sin(time * 6) * .3 : 0;
}

function updateEnemies(dt){
  const cell = 52, grid = new Map();
  for(const e of enemies){
    if(e.dead) continue;
    const k = ((e.x / cell) | 0) * 73856093 ^ ((e.y / cell) | 0) * 19349663;
    let a = grid.get(k); if(!a){ a = []; grid.set(k, a); } a.push(e);
  }
  const far = Math.hypot(W, H) / zoom;
  for(const e of enemies){
    if(e.dead) continue;
    e.ohit -= dt; e.hit = Math.max(0, e.hit - dt); e.wob += dt * 4; e.cd -= dt;
    if(e.seepT > 0){ e.seepT -= dt; e.seepAcc = (e.seepAcc || 0) + dt; if(e.seepAcc >= SEEP_TICK){ e.seepAcc -= SEEP_TICK; damage(e, SEEP_DMG0 + (P.p.seep || 1), 0, 0, 'seep'); if(e.dead) continue; } }
    if(e.rise > 0){ e.rise -= dt; e.cd = Math.max(e.cd, .9); if(e.rise <= 0){ shake = Math.max(shake, .9); hitstop = Math.max(hitstop, .12); sfx('bigkill'); bfx.push({ring:true, x:e.x, y:e.y, t:0, max:.6, r:e.r * 6, col:'#111216', w:10}); puff(e.x, e.y, e.col, 30, 380); } continue; }
    const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1;
    if(e.wet > 0) e.wet -= dt; if(e.sticky > 0) e.sticky -= dt; if(e.pinT > 0) e.pinT -= dt; const wk = (e.wet > 0 ? (CH.id === 'cloud' ? .6 : .75) : 1) * (e.sticky > 0 ? .5 : 1) * (e.pinT > 0 ? .06 : 1) * Math.pow(.95, P.p.glue || 0) * (P.hgT > 0 && !e.boss ? HG_SLOW : 1);
    let vx = dx / d * e.spd * wk, vy = dy / d * e.spd * wk;
    switch(e.kind){
      case 'shell': { // 먹 등딱지 거북: 천천히 몸을 돌려 나를 봐요. 앞에서 때리면 등딱지가 막고, 옆·뒤로 돌아가면 크게 들어가요
        if(e.face == null) e.face = Math.atan2(dy, dx); let da = Math.atan2(dy, dx) - e.face; while(da > Math.PI) da -= TAU; while(da < -Math.PI) da += TAU;
        e.face += Math.sign(da) * Math.min(Math.abs(da), SHELL_TURN * dt); vx = Math.cos(e.face) * e.spd * wk; vy = Math.sin(e.face) * e.spd * wk; break; }
      case 'drop': vx += Math.cos(e.wob * 1.3) * 34; vy += Math.sin(e.wob * 1.3) * 34; break;
      case 'mist': vx += Math.cos(e.wob * .8 + e.seed) * 60; vy += Math.sin(e.wob * .8 + e.seed) * 60; break;
      case 'spit':
        if(d < 230){ vx *= -.6; vy *= -.6; }
        if(e.cd <= 0 && d < 520){ e.cd = rnd(2.2, 3.2); const s = 190; eshots.push({x:e.x, y:e.y, vx:dx / d * s, vy:dy / d * s, r:7, t:4, dmg:8}); }
        break;
      case 'dash':
        if(e.st === 0 && e.cd <= 0 && d < 380){ e.st = 1; e.cd = .7; e.dx = dx / d; e.dy = dy / d; }
        else if(e.st === 1){ vx = vy = 0; if(e.cd <= 0){ e.st = 2; e.cd = .45; } }
        else if(e.st === 2){ vx = e.dx * 520; vy = e.dy * 520; if(e.cd <= 0){ e.st = 0; e.cd = rnd(2, 3); } }
        break;
      case 'snail': // 지나간 자리에 끈적한 잉크를 남겨요
        if(e.cd <= 0){ e.cd = .32; if(goo.length < 90) goo.push({x:e.x + rnd(-4, 4), y:e.y + rnd(-4, 4), r:rnd(18, 24), t:5, max:5, seed:Math.random() * 9}); }
        break;
      case 'pot': // 멀리 멈춰서 물방울 얼룩을 낳아요
        if(d < 430){ vx *= .1; vy *= .1; }
        e.pour = Math.max(0, (e.pour || 0) - dt);
        if(e.cd <= .6 && !e.pourWarn){ e.pourWarn = true; e.pour = .6; }
        if(e.cd <= 0){ e.cd = rnd(3.2, 4.2); e.pourWarn = false; if(enemies.length < 330){ for(let i = 0; i < 3; i++){ const a = Math.random() * TAU, c = makeEnemy('drop', e.x + Math.cos(a) * 22, e.y + Math.sin(a) * 22); c.kx = Math.cos(a) * 160; c.ky = Math.sin(a) * 160; } puff(e.x, e.y - e.r, '#2F5C8F', 8, 120); } }
        break;
      case 'trick': { // 먹 요술사: 260쯤 거리를 두고 맴돌다 분신 셋을 불러내요
        const sd = (e.seed || 1) > 50 ? 1 : -1; if(d < 230){ vx = -dx / d * e.spd * wk; vy = -dy / d * e.spd * wk; } else if(d < 360){ vx = -dy / d * e.spd * sd * wk; vy = dx / d * e.spd * sd * wk; }
        e.cast = Math.max(0, (e.cast || 0) - dt);
        if(e.cd <= 0 && d < 520 && enemies.length < 320){ e.cd = TRICK_CD; e.cast = .5; const a0 = Math.random() * TAU;
          for(let i = 0; i < TRICK_N; i++){ const a = a0 + i / TRICK_N * TAU, c = makeEnemy('decoy', e.x + Math.cos(a) * 46, e.y + Math.sin(a) * 46); c.master = e; c.seed = e.seed; c.life = DECOY_LIFE; c.alpha = .62; c.kx = Math.cos(a) * 200; c.ky = Math.sin(a) * 200; c.hp = c.maxHp = 1; c.xp = 0; }
          const ox = e.x, oy = e.y, sw = Math.floor(Math.random() * (TRICK_N + 1)); if(sw < TRICK_N){ const c = enemies[enemies.length - TRICK_N + sw]; e.x = c.x; e.y = c.y; c.x = ox; c.y = oy; } // 자리를 바꿔 헷갈리게
          puff(e.x, e.y, '#B49BFF', 14, 220); texts.push({x:e.x, y:e.y - e.r - 8, v:'분신술!', t:.7}); }
        break; }
      case 'lead': { // 흑연 두더지: 땅속으로 다가와(무적) 발밑에서 빨간 원 → 솟아오르며 찌르고, 한동안 땅 위에 머물러요
        if(e.under == null){ e.under = true; e.upT = 0; }
        if(e.pop > 0){ vx = vy = 0; e.pop -= dt; if(e.pop <= 0){ e.pop = 0; e.under = false; e.upT = LEAD_UP; puff(e.x, e.y, '#8A7A60', 12, 220); sfx('stamp'); shake = Math.max(shake, .15);
            if(Math.hypot(P.x - e.x, P.y - e.y) < LEAD_R + P.r && P.inv <= 0 && state === 'play') hurtPlayer(LEAD_DMG);
            else { save.stats.leadDodge = (save.stats.leadDodge || 0) + 1; if(save.stats.leadDodge >= 25) grantAch('leadDodge25'); texts.push({x:e.x, y:e.y - 30, v:'헛찌르기!', t:.6}); } } break; }
        if(!e.under){ vx = vy = 0; e.upT -= dt; if(e.upT <= 0){ e.under = true; e.cd = 1; puff(e.x, e.y, '#8A7A60', 8, 160); } break; }
        vx *= 1.35; vy *= 1.35; if(e.cd <= 0 && d < 34 && state === 'play'){ e.pop = LEAD_WARN; vx = vy = 0; sfx('warn'); }
        break; }
      case 'seeker': { // 유도탄 얼룩: 보라 점 예고 → 나를 쫓는 먹물탄 하나. 가까이서 대시하면 탄이 나를 놓쳐요
        const m = e.hm; if(m){ m.t -= dt;
          if(!m.lost){ const ta = Math.atan2(P.y - m.y, P.x - m.x); let da = ((ta - m.a + Math.PI * 3) % TAU) - Math.PI; m.a += clamp(da, -SEEK_TURN * dt, SEEK_TURN * dt);
            const md = Math.hypot(P.x - m.x, P.y - m.y); if(md < SEEK_LOSE) m.near = true;
            if(P.dashT > 0 && md < SEEK_LOSE){ m.lost = true; m.t = Math.min(m.t, .8); save.stats.seekDodge = (save.stats.seekDodge || 0) + 1; if(save.stats.seekDodge >= 20) grantAch('seekDodge20'); texts.push({x:P.x, y:P.y - 34, v:'따돌림!', t:.6}); } }
          m.x += Math.cos(m.a) * SEEK_SPD * (m.lost ? 1.3 : 1) * dt; m.y += Math.sin(m.a) * SEEK_SPD * (m.lost ? 1.3 : 1) * dt;
          if(!m.lost && state === 'play' && P.inv <= 0 && Math.hypot(P.x - m.x, P.y - m.y) < SEEK_R + P.r * .7){ hurtPlayer(SEEK_DMG); e.hm = null; e.cd = SEEK_CD; }
          else if(m.t <= 0){ if(!m.lost && m.near && state === 'play'){ save.stats.seekDodge = (save.stats.seekDodge || 0) + 1; if(save.stats.seekDodge >= 20) grantAch('seekDodge20'); texts.push({x:m.x, y:m.y - 20, v:'퍽 사라짐', t:.5}); } e.hm = null; e.cd = SEEK_CD; } }
        if(e.sw > 0){ vx = vy = 0; e.sw -= dt; if(e.sw <= 0){ e.sw = 0; e.hm = {x:e.x, y:e.y, a:Math.atan2(P.y - e.y, P.x - e.x), t:SEEK_T, lost:false, near:false}; sfx('laser'); } break; }
        if(!e.hm && e.cd <= 0 && d < SEEK_NEAR && d > 90 && state === 'play'){ e.sw = SEEK_WARN; vx = vy = 0; sfx('warn'); }
        break; }
      case 'pinwheel': { // 바람개비 얼룩: 날개 돌림 예고 → 두 갈래 나선 먹물탄
        if(e.pChk > 0){ e.pChk -= dt; if(e.pChk <= 0 && !e.pHit && e.pNear && state === 'play'){ save.stats.pinDodge = (save.stats.pinDodge || 0) + 1; if(save.stats.pinDodge >= 20) grantAch('pinDodge20'); texts.push({x:P.x, y:P.y - 34, v:'나선 사이로!', t:.6}); } }
        if(e.ps > 0){ vx = vy = 0; e.ps -= dt; e.pg -= dt; while(e.pg <= 0 && e.ps > 0){ e.pg += PIN_GAP; for(const o of [0, Math.PI]){ const a = e.pa + o; eshots.push({x:e.x, y:e.y, vx:Math.cos(a) * PIN_SPD, vy:Math.sin(a) * PIN_SPD, r:7, t:3, dmg:PIN_DMG, pin:e}); } e.pa += .25 * e.pdir; }
          if(e.ps <= 0){ e.ps = 0; e.cd = PIN_CD; e.pChk = 2; } break; }
        if(e.pw > 0){ vx = vy = 0; e.pw -= dt; if(e.pw <= 0){ e.pw = 0; e.ps = PIN_T; e.pg = 0; e.pHit = false; e.pNear = d < PIN_NEAR; e.pa = Math.atan2(P.y - e.y, P.x - e.x) + Math.PI / 2; sfx('laser'); } break; }
        if(e.cd <= 0 && d < PIN_NEAR && d > 80 && state === 'play'){ e.pw = PIN_WARN; e.pdir = Math.random() < .5 ? 1 : -1; vx = vy = 0; sfx('warn'); }
        break; }
      case 'sweep': { // 휘두름 얼룩: 반원 점선 예고 → 긴 먹선을 반 바퀴 휘둘러요
        if(e.ss > 0){ vx = vy = 0; e.ss -= dt; const a = sweepAng(e), pd = Math.hypot(P.x - e.x, P.y - e.y); if(pd < SWEEP_LEN + P.r) e.sNear = true;
          if(!e.sHit && P.inv <= 0 && state === 'play' && pd < SWEEP_LEN + P.r * .5){ const ux = Math.cos(a), uy = Math.sin(a), along = (P.x - e.x) * ux + (P.y - e.y) * uy, perp = Math.abs((P.x - e.x) * uy - (P.y - e.y) * ux); if(along > 0 && perp < SWEEP_W + P.r * .5){ hurtPlayer(SWEEP_DMG); e.sHit = true; } }
          if(e.ss <= 0){ e.ss = 0; if(!e.sHit && e.sNear && state === 'play'){ save.stats.sweepDodge = (save.stats.sweepDodge || 0) + 1; if(save.stats.sweepDodge >= 20) grantAch('sweepDodge20'); texts.push({x:P.x, y:P.y - 34, v:'붓질 밖으로!', t:.6}); } e.cd = SWEEP_CD; } break; }
        if(e.sw2 > 0){ vx = vy = 0; e.sw2 -= dt; if(e.sw2 <= 0){ e.sw2 = 0; e.ss = SWEEP_T; e.sHit = false; e.sNear = !!e.sNear0; sfx('laser'); } break; }
        if(e.cd <= 0 && d < SWEEP_NEAR && d > 60 && state === 'play'){ e.sw2 = SWEEP_WARN; e.sNear0 = d < SWEEP_LEN; e.sa = Math.atan2(P.y - e.y, P.x - e.x); e.sdir = Math.random() < .5 ? 1 : -1; vx = vy = 0; sfx('warn'); }
        break; }
      case 'quadrant': { // 사분면 얼룩: '네 칸!' 예고 → 내 자리 중심 네 칸 중 초록 한 칸만 빼고 터짐
        if(e.qdW > 0){ vx = vy = 0; e.qdW -= dt;
          if(e.qdW <= 0){ e.qdW = 0; e.cd = QD_CD; e.qdFx = .35; puff(e.qdX, e.qdY, '#5F3DC4', 14, 200); sfx('laser');
            if(state === 'play'){ if(quadIn(e)){ if(P.inv <= 0){ hurtPlayer(QD_DMG); save.stats.quadrantHits = (save.stats.quadrantHits || 0) + 1; } texts.push({x:P.x, y:P.y - 34, v:'칸이 터졌어요!', t:.6}); }
              else if(Math.hypot(P.x - e.qdX, P.y - e.qdY) < QD_R + 60){ save.stats.quadrantSafe = (save.stats.quadrantSafe || 0) + 1; if(save.stats.quadrantSafe >= 20) grantAch('quadrantSafe20'); texts.push({x:P.x, y:P.y - 34, v:'초록 칸 안전!', t:.7}); } } }
          break; }
        if(e.cd <= 0 && d < QD_NEAR && state === 'play'){ e.qdW = QD_WARN; e.qdX = P.x; e.qdY = P.y; e.qdA = Math.floor(Math.random() * 4); vx = vy = 0; sfx('warn'); texts.push({x:e.x, y:e.y - e.r - 26, v:'네 칸!', t:.8}); }
        break; }
      case 'bead': { // 구슬 얼룩: '주워 와!' 예고 → 내 둘레 구슬 셋, 2.2초 안에 하나라도 밟으면 버팀, 아니면 맞음
        if(e.bdFx > 0) e.bdFx -= dt;
        if(e.bdW > 0){ vx = vy = 0; e.bdW -= dt; if(e.bdW <= 0){ e.bdW = 0; e.bdT = BD_T; e.bdGot = false; e.bdS = beadSpots(); } break; }
        if(e.bdT > 0){ vx = vy = 0; e.bdT -= dt; beadTouch(e);
          if(e.bdT <= 0){ e.bdT = 0; e.cd = BD_CD; e.bdFx = .45; if(state === 'play' && d < BD_FAR){ if(e.bdGot){ save.stats.beadGrab = (save.stats.beadGrab || 0) + 1; if(save.stats.beadGrab >= 20) grantAch('beadGrab20'); texts.push({x:P.x, y:P.y - 34, v:'구슬 지켰어요! 🔮', t:.8}); } else { puff(P.x, P.y, '#AE3EC9', 12, 180); sfx('laser'); if(P.inv <= 0){ hurtPlayer(BD_DMG); save.stats.beadHits = (save.stats.beadHits || 0) + 1; } texts.push({x:P.x, y:P.y - 34, v:'구슬을 놓쳤어요!', t:.7}); } } e.bdS = null; }
          break; }
        if(e.cd <= 0 && d < BD_NEAR && state === 'play'){ e.bdW = BD_WARN; vx = vy = 0; sfx('warn'); texts.push({x:e.x, y:e.y - e.r - 26, v:'주워 와!', t:.8}); }
        break; }
      case 'loop': { // 맴돌이 얼룩: '돌아 봐!' 예고 → 2.4초 동안 얼룩 둘레를 90° 넘게 돌면 버팀, 아니면 맞음
        if(e.lpFx > 0) e.lpFx -= dt;
        if(e.lpW > 0){ vx = vy = 0; e.lpW -= dt; if(e.lpW <= 0){ e.lpW = 0; e.lpT = LP_T; e.lpS = 0; e.lpA = undefined; loopStep(e); } break; }
        if(e.lpT > 0){ vx = vy = 0; e.lpT -= dt; loopStep(e);
          if(e.lpT <= 0){ e.lpT = 0; e.cd = LP_CD; e.lpFx = .45; if(state === 'play' && d < LP_FAR){ if(loopOn(e)){ save.stats.loopRun = (save.stats.loopRun || 0) + 1; if(save.stats.loopRun >= 20) grantAch('loopRun20'); texts.push({x:P.x, y:P.y - 34, v:'빙글, 잘 돌았어요! 🌀', t:.8}); sfx('pick'); } else { puff(P.x, P.y, '#D9480F', 12, 180); sfx('laser'); if(P.inv <= 0){ hurtPlayer(LP_DMG); save.stats.loopHits = (save.stats.loopHits || 0) + 1; } texts.push({x:P.x, y:P.y - 34, v:'덜 돌았어요!', t:.7}); } } }
          break; }
        if(e.cd <= 0 && d < LP_NEAR && state === 'play'){ e.lpW = LP_WARN; vx = vy = 0; sfx('warn'); texts.push({x:e.x, y:e.y - e.r - 26, v:'돌아 봐!', t:.8}); }
        break; }
      case 'flee': { // 술래 얼룩: '잡는다!' 예고 → 1.6초 뒤 얼룩에게서 달아나고 있으면 버팀, 아니면 맞음
        if(e.flFx > 0) e.flFx -= dt;
        if(e.flW > 0){ vx = vy = 0; e.flW -= dt; if(e.flW <= 0){ e.flW = 0; e.flT = FL_T; } break; }
        if(e.flT > 0){ vx = vy = 0; e.flT -= dt;
          if(e.flT <= 0){ e.flT = 0; e.cd = FL_CD; e.flFx = .45; if(state === 'play' && d < FL_FAR){ if(fleeOn(e)){ save.stats.fleeRun = (save.stats.fleeRun || 0) + 1; if(save.stats.fleeRun >= 20) grantAch('fleeRun20'); texts.push({x:P.x, y:P.y - 34, v:'휴, 안 잡혔어요! 🏃', t:.8}); sfx('pick'); } else { puff(P.x, P.y, '#0C8599', 12, 180); sfx('laser'); if(P.inv <= 0){ hurtPlayer(FL_DMG); save.stats.fleeHits = (save.stats.fleeHits || 0) + 1; } texts.push({x:P.x, y:P.y - 34, v:'잡혔다!', t:.7}); } } }
          break; }
        if(e.cd <= 0 && d < FL_NEAR && state === 'play'){ e.flW = FL_WARN; vx = vy = 0; sfx('warn'); texts.push({x:e.x, y:e.y - e.r - 26, v:'잡는다!', t:.8}); }
        break; }
      case 'crowd': { // 인파 얼룩: '어디 있니?' 예고 → 2초 뒤 다른 얼룩 곁에 섞여 있으면 숨음, 아니면 맞음
        if(e.cwFx > 0) e.cwFx -= dt;
        if(e.cwW > 0){ vx = vy = 0; e.cwW -= dt; if(e.cwW <= 0){ e.cwW = 0; e.cwT = CW_T; } break; }
        if(e.cwT > 0){ vx = vy = 0; e.cwT -= dt;
          if(e.cwT <= 0){ e.cwT = 0; e.cd = CW_CD; e.cwFx = .45; if(state === 'play' && d < CW_FAR){ if(crowdMate(e)){ save.stats.crowdHide = (save.stats.crowdHide || 0) + 1; if(save.stats.crowdHide >= 20) grantAch('crowdHide20'); texts.push({x:P.x, y:P.y - 34, v:'군중 속에 쏙! 🫥', t:.8}); sfx('pick'); } else { puff(P.x, P.y, '#5F3DC4', 12, 180); sfx('laser'); if(P.inv <= 0){ hurtPlayer(CW_DMG); save.stats.crowdHits = (save.stats.crowdHits || 0) + 1; } texts.push({x:P.x, y:P.y - 34, v:'찾았다!', t:.7}); } } }
          break; }
        if(e.cd <= 0 && d < CW_NEAR && state === 'play'){ e.cwW = CW_WARN; vx = vy = 0; sfx('warn'); texts.push({x:e.x, y:e.y - e.r - 26, v:'어디 있니?', t:.8}); }
        break; }
      case 'dare': { // 맞불 얼룩: '덤벼!' 예고 → 1.6초 뒤 얼룩 쪽으로 달려들고 있으면 버팀, 아니면 맞음
        if(e.dfFx > 0) e.dfFx -= dt;
        if(e.dfW > 0){ vx = vy = 0; e.dfW -= dt; if(e.dfW <= 0){ e.dfW = 0; e.dfT = DF_T; } break; }
        if(e.dfT > 0){ vx = vy = 0; e.dfT -= dt;
          if(e.dfT <= 0){ e.dfT = 0; e.cd = DF_CD; e.dfFx = .45; if(state === 'play' && d < DF_FAR){ if(dareOn(e)){ save.stats.dareCharge = (save.stats.dareCharge || 0) + 1; if(save.stats.dareCharge >= 20) grantAch('dareCharge20'); texts.push({x:P.x, y:P.y - 34, v:'기세로 눌렀어요! 🔥', t:.8}); sfx('pick'); } else { puff(P.x, P.y, '#C2255C', 12, 180); sfx('laser'); if(P.inv <= 0){ hurtPlayer(DF_DMG); save.stats.dareHits = (save.stats.dareHits || 0) + 1; } texts.push({x:P.x, y:P.y - 34, v:'앗 뜨거!', t:.7}); } } }
          break; }
        if(e.cd <= 0 && d < DF_NEAR && state === 'play'){ e.dfW = DF_WARN; vx = vy = 0; sfx('warn'); texts.push({x:e.x, y:e.y - e.r - 26, v:'덤벼!', t:.8}); }
        break; }
      case 'shade': { // 그늘 얼룩: '그늘로!' 예고 → 2.4초 뒤 얼룩 등 뒤 그늘 안이면 버팀, 아니면 맞음
        if(e.sdFx > 0) e.sdFx -= dt;
        if(e.sdW > 0){ vx = vy = 0; e.sdW -= dt; if(e.sdW <= 0){ e.sdW = 0; e.sdT = SD_T; } break; }
        if(e.sdT > 0){ vx = vy = 0; e.sdT -= dt;
          if(e.sdT <= 0){ e.sdT = 0; e.cd = SD_CD; e.sdFx = .45; if(state === 'play' && d < SD_FAR){ if(shadeIn(e)){ save.stats.shadeHide = (save.stats.shadeHide || 0) + 1; if(save.stats.shadeHide >= 20) grantAch('shadeHide20'); texts.push({x:P.x, y:P.y - 34, v:'그늘에서 쉬었어요 ⛱', t:.8}); sfx('pick'); } else { puff(P.x, P.y, '#F59F00', 12, 180); sfx('laser'); if(P.inv <= 0){ hurtPlayer(SD_DMG); save.stats.shadeHits = (save.stats.shadeHits || 0) + 1; } texts.push({x:P.x, y:P.y - 34, v:'앗 뜨거!', t:.7}); } } }
          break; }
        if(e.cd <= 0 && d < SD_NEAR && state === 'play'){ e.sdW = SD_WARN; e.sdA = Math.atan2(P.y - e.y, P.x - e.x); vx = vy = 0; sfx('warn'); texts.push({x:e.x, y:e.y - e.r - 26, v:'그늘로!', t:.8}); }
        break; }
      case 'peekaboo': { // 숨바꼭질 얼룩: '숨어!' 예고 → 2.2초 뒤 다른 얼룩이 사이를 가리면 버팀, 아니면 맞음
        if(e.pbFx > 0) e.pbFx -= dt;
        if(e.pbW > 0){ vx = vy = 0; e.pbW -= dt; if(e.pbW <= 0){ e.pbW = 0; e.pbT = PB_T; } break; }
        if(e.pbT > 0){ vx = vy = 0; e.pbT -= dt;
          if(e.pbT <= 0){ e.pbT = 0; e.cd = PB_CD; e.pbFx = .45; if(state === 'play' && d < PB_FAR){ const c = pbCover(e); if(c){ save.stats.peekabooHide = (save.stats.peekabooHide || 0) + 1; if(save.stats.peekabooHide >= 20) grantAch('peekabooHide20'); puff(c.x, c.y, '#0C8599', 10, 140); texts.push({x:P.x, y:P.y - 34, v:'꼭꼭 숨었어요 🙈', t:.8}); sfx('pick'); } else { puff(P.x, P.y, '#0C8599', 12, 180); sfx('laser'); if(P.inv <= 0){ hurtPlayer(PB_DMG); save.stats.peekabooHits = (save.stats.peekabooHits || 0) + 1; } texts.push({x:P.x, y:P.y - 34, v:'찾았다!', t:.7}); } } }
          break; }
        if(e.cd <= 0 && d < PB_NEAR && state === 'play'){ e.pbW = PB_WARN; vx = vy = 0; sfx('warn'); texts.push({x:e.x, y:e.y - e.r - 26, v:'숨어!', t:.8}); }
        break; }
      case 'glutton': { // 먹보 얼룩: '배고파!' 예고 → 3초 안에 다른 얼룩을 지우면 버팀, 못 하면 맞음
        if(e.glFx > 0) e.glFx -= dt;
        if(e.glW > 0){ vx = vy = 0; e.glW -= dt; if(e.glW <= 0){ e.glW = 0; e.glT = GL_T; e.glK = kills; } break; }
        if(e.glT > 0){ vx = vy = 0; e.glT -= dt;
          if(kills > e.glK){ e.glT = 0; e.cd = GL_CD; e.glFx = .45; save.stats.gluttonFed = (save.stats.gluttonFed || 0) + 1; if(save.stats.gluttonFed >= 20) grantAch('gluttonFed20'); texts.push({x:e.x, y:e.y - e.r - 26, v:'냠냠, 배불러요 😋', t:.8}); sfx('pick'); break; }
          if(e.glT <= 0){ e.glT = 0; e.cd = GL_CD; e.glFx = .45; if(state === 'play' && d < GL_FAR){ puff(P.x, P.y, '#D9480F', 12, 180); sfx('laser'); if(P.inv <= 0){ hurtPlayer(GL_DMG); save.stats.gluttonHits = (save.stats.gluttonHits || 0) + 1; } texts.push({x:P.x, y:P.y - 34, v:'배고파서 토했어요', t:.7}); } }
          break; }
        if(e.cd <= 0 && d < GL_NEAR && state === 'play'){ e.glW = GL_WARN; vx = vy = 0; sfx('warn'); texts.push({x:e.x, y:e.y - e.r - 26, v:'배고파!', t:.8}); }
        break; }
      case 'wink': { // 윙크 얼룩: '나를 봐!' 예고 → 1.6초 뒤 그 순간 얼룩 쪽을 안 보고 있으면 맞음
        if(e.wkFx > 0) e.wkFx -= dt;
        if(e.wkW > 0){ vx = vy = 0; e.wkW -= dt; if(e.wkW <= 0){ e.wkW = 0; e.wkT = WK_T; } break; }
        if(e.wkT > 0){ vx = vy = 0; e.wkT -= dt;
          if(e.wkT <= 0){ e.wkT = 0; e.cd = WK_CD; e.wkFx = .45; if(state === 'play' && d < GZ_R){ if(gazeMeet(e)){ save.stats.winkMeet = (save.stats.winkMeet || 0) + 1; if(save.stats.winkMeet >= 20) grantAch('winkMeet20'); texts.push({x:P.x, y:P.y - 34, v:'눈 맞췄어요 😉', t:.7}); sfx('pick'); } else { puff(P.x, P.y, '#E64980', 12, 180); sfx('laser'); if(P.inv <= 0){ hurtPlayer(WK_DMG); save.stats.winkHits = (save.stats.winkHits || 0) + 1; } texts.push({x:P.x, y:P.y - 34, v:'윙크를 못 봤어요', t:.7}); } } }
          break; }
        if(e.cd <= 0 && d < WK_NEAR && state === 'play'){ e.wkW = WK_WARN; vx = vy = 0; sfx('warn'); texts.push({x:e.x, y:e.y - e.r - 26, v:'나를 봐!', t:.8}); }
        break; }
      case 'tiptoe': { // 발끝 얼룩: '살금살금…' 예고 → 2.4초 동안 대시하면 맞음
        if(e.ttFx > 0) e.ttFx -= dt;
        if(e.ttW > 0){ vx = vy = 0; e.ttW -= dt; if(e.ttW <= 0){ e.ttW = 0; e.ttT = TT_T; } break; }
        if(e.ttT > 0){ vx = vy = 0; e.ttT -= dt;
          if(state === 'play' && P.dashT > 0){ e.ttT = 0; e.cd = TT_CD; e.ttFx = .45; puff(P.x, P.y, '#6741D9', 12, 180); sfx('laser'); if(P.inv <= 0){ hurtPlayer(TT_DMG); save.stats.tiptoeHits = (save.stats.tiptoeHits || 0) + 1; } texts.push({x:P.x, y:P.y - 34, v:'쿵! 들켰어요', t:.7}); break; }
          if(e.ttT <= 0){ e.ttT = 0; e.cd = TT_CD; if(state === 'play' && d < TT_FAR){ save.stats.tiptoeQuiet = (save.stats.tiptoeQuiet || 0) + 1; if(save.stats.tiptoeQuiet >= 20) grantAch('tiptoeQuiet20'); texts.push({x:P.x, y:P.y - 34, v:'살금살금 성공!', t:.7}); sfx('pick'); } }
          break; }
        if(e.cd <= 0 && d < TT_NEAR && state === 'play'){ e.ttW = TT_WARN; vx = vy = 0; sfx('warn'); texts.push({x:e.x, y:e.y - e.r - 26, v:'살금살금…', t:.8}); }
        break; }
      case 'zigzag': { // 갈지자 얼룩: '흔들어!' 예고 동안 좌우 방향을 두 번 바꿔야 안전
        if(e.zzW > 0){ vx = vy = 0; e.zzW -= dt; zzTrack(e); const done = e.zzN >= ZZ_N; if(done || e.zzW <= 0){ e.zzW = 0; e.cd = ZZ_CD; e.zzFx = .45; if(state === 'play'){ puff(e.x, e.y, '#F08C00', 14, 240); if(done){ save.stats.zigzagSway = (save.stats.zigzagSway || 0) + 1; if(save.stats.zigzagSway >= 20) grantAch('zigzagSway20'); texts.push({x:P.x, y:P.y - 34, v:'갈지자로 쏙!', t:.7}); sfx('pick'); } else { sfx('laser'); if(d < ZZ_FAR && P.inv <= 0){ hurtPlayer(ZZ_DMG); save.stats.zigzagHits = (save.stats.zigzagHits || 0) + 1; texts.push({x:P.x, y:P.y - 34, v:'더 흔들어야 해요', t:.7}); } } } } break; }
        if(e.zzFx > 0) e.zzFx -= dt;
        if(e.cd <= 0 && d < ZZ_NEAR && state === 'play'){ e.zzW = ZZ_WARN; e.zzN = 0; e.zzS = 0; e.zzAcc = 0; e.zzPx = P.x; vx = vy = 0; sfx('warn'); texts.push({x:e.x, y:e.y - e.r - 26, v:'흔들어! ↔', t:.8}); }
        break; }
      case 'compass': { // 나침반 얼룩: '이쪽으로!' 예고 동안 바늘 쪽으로 80 넘게 걸어가야 안전
        if(e.cpW > 0){ vx = vy = 0; e.cpW -= dt; if(e.cpW <= 0){ e.cpW = 0; e.cd = CP_CD; e.cpFx = .45; if(state === 'play'){ const [ux, uy] = CP_DIRS[e.cpD], mv = (P.x - e.cpX) * ux + (P.y - e.cpY) * uy; puff(e.x, e.y, '#1971C2', 14, 240); sfx('laser'); if(mv >= CP_MOVE){ save.stats.compassGo = (save.stats.compassGo || 0) + 1; if(save.stats.compassGo >= 20) grantAch('compassGo20'); texts.push({x:P.x, y:P.y - 34, v:'바늘 따라 쏙!', t:.7}); } else if(d < CP_FAR && P.inv <= 0){ hurtPlayer(CP_DMG); save.stats.compassHits = (save.stats.compassHits || 0) + 1; texts.push({x:P.x, y:P.y - 34, v:'반대쪽이었어요', t:.7}); } } } break; }
        if(e.cpFx > 0) e.cpFx -= dt;
        if(e.cd <= 0 && d < CP_NEAR && state === 'play'){ e.cpW = CP_WARN; e.cpD = Math.floor(Math.random() * 4); e.cpX = P.x; e.cpY = P.y; vx = vy = 0; sfx('warn'); texts.push({x:e.x, y:e.y - e.r - 26, v:'이쪽으로! ' + CP_DIRS[e.cpD][2], t:.8}); }
        break; }
      case 'hoop': { // 훌라후프 얼룩: '후프 안으로!' 예고 → 끝날 때 둘레 띠(150~210) 위면 안전, 아니면 460 안 피해
        if(e.hpW > 0){ vx = vy = 0; e.hpW -= dt; if(e.hpW <= 0){ e.hpW = 0; e.cd = HP_CD; e.hpFx = .45; if(state === 'play'){ puff(e.x, e.y, '#0CA678', 16, 260); sfx('laser'); if(d >= HP_R0 && d <= HP_R1){ save.stats.hoopIn = (save.stats.hoopIn || 0) + 1; if(save.stats.hoopIn >= 20) grantAch('hoopIn20'); texts.push({x:P.x, y:P.y - 34, v:'후프 속 쏙!', t:.7}); } else if(d < HP_FAR && P.inv <= 0){ hurtPlayer(HP_DMG); save.stats.hoopHits = (save.stats.hoopHits || 0) + 1; texts.push({x:P.x, y:P.y - 34, v:'후프 밖이었어요', t:.7}); } } } break; }
        if(e.hpFx > 0) e.hpFx -= dt;
        if(e.cd <= 0 && d < HP_NEAR && state === 'play'){ e.hpW = HP_WARN; vx = vy = 0; sfx('warn'); texts.push({x:e.x, y:e.y - e.r - 26, v:'후프 안으로!', t:.8}); }
        break; }
      case 'carousel': { // 회전목마 얼룩: '돌아!' 예고 → 3초 안에 둘레를 270° 넘게 돌아야 함
        if(e.cgW > 0){ vx = vy = 0; e.cgW -= dt; if(e.cgW <= 0){ e.cgW = 0; e.cgT = CG_T; e.cgSum = 0; e.cgA = Math.atan2(P.y - e.y, P.x - e.x); } break; }
        if(e.cgT > 0){ vx = vy = 0; e.cgT -= dt; const a = Math.atan2(P.y - e.y, P.x - e.x); let da = a - e.cgA; while(da > Math.PI) da -= Math.PI * 2; while(da < -Math.PI) da += Math.PI * 2; e.cgSum += da; e.cgA = a;
          if(Math.abs(e.cgSum) >= CG_ARC){ e.cgT = 0; e.cd = CG_CD; save.stats.carouselRide = (save.stats.carouselRide || 0) + 1; if(save.stats.carouselRide >= 20) grantAch('carouselRide20'); texts.push({x:e.x, y:e.y - e.r - 26, v:'목마가 멈췄어요!', t:.7}); break; }
          if(e.cgT <= 0){ e.cgT = 0; e.cd = CG_CD; if(state === 'play'){ puff(e.x, e.y, '#AE3EC9', 14, 220); sfx('laser'); if(d < CG_R && P.inv <= 0){ hurtPlayer(CG_DMG); save.stats.carouselHits = (save.stats.carouselHits || 0) + 1; texts.push({x:P.x, y:P.y - 34, v:'목마에 부딪혔어요', t:.7}); } } }
          break; }
        if(e.cd <= 0 && d < CG_NEAR && state === 'play'){ e.cgW = CG_WARN; vx = vy = 0; sfx('warn'); texts.push({x:e.x, y:e.y - e.r - 26, v:'돌아!', t:.8}); }
        break; }
      case 'drum': { // 북 얼룩: '두드려!' 예고 → 2.5초 안에 3번 맞히면 잠잠, 아니면 둘레 360 울림
        if(e.drW > 0){ vx = vy = 0; e.drW -= dt; if(e.drW <= 0){ e.drW = 0; e.drT = DR_T; e.drN = 0; } break; }
        if(e.drT > 0){ vx = vy = 0; e.drT -= dt;
          if((e.drN || 0) >= DR_HITS){ e.drT = 0; e.cd = DR_CD; save.stats.drumBeat = (save.stats.drumBeat || 0) + 1; if(save.stats.drumBeat >= 20) grantAch('drumBeat20'); texts.push({x:e.x, y:e.y - e.r - 26, v:'북이 잠잠해졌어요!', t:.7}); break; }
          if(e.drT <= 0){ e.drT = 0; e.cd = DR_CD; if(state === 'play'){ puff(e.x, e.y, '#C92A2A', 16, 260); sfx('laser'); shake = Math.max(shake || 0, .25); if(d < DR_R && P.inv <= 0){ hurtPlayer(DR_DMG); save.stats.drumHits = (save.stats.drumHits || 0) + 1; texts.push({x:P.x, y:P.y - 34, v:'둥! 울림에 맞았어요', t:.7}); } } }
          break; }
        if(e.cd <= 0 && d < DR_NEAR && state === 'play'){ e.drW = DR_WARN; vx = vy = 0; sfx('warn'); texts.push({x:e.x, y:e.y - e.r - 26, v:'두드려!', t:.8}); }
        break; }
      case 'hurdle': { // 허들 얼룩: '뛰어!' 예고 → 2초 안에 대시로 넘어야 함
        if(e.hdW > 0){ vx = vy = 0; e.hdW -= dt; if(e.hdW <= 0){ e.hdW = 0; e.hdT = HD_T; e.hdOk = false; } break; }
        if(e.hdT > 0){ vx = vy = 0; e.hdT -= dt;
          if(!e.hdOk && state === 'play' && P.dashT > 0){ e.hdOk = true; e.hdT = 0; e.cd = HD_CD; save.stats.hurdleJump = (save.stats.hurdleJump || 0) + 1; if(save.stats.hurdleJump >= 20) grantAch('hurdleJump20'); texts.push({x:P.x, y:P.y - 34, v:'허들을 넘었어요!', t:.7}); break; }
          if(e.hdT <= 0){ e.hdT = 0; e.cd = HD_CD; if(!e.hdOk && state === 'play'){ puff(P.x, P.y, '#E67700', 10, 150); sfx('laser'); if(P.inv <= 0){ hurtPlayer(HD_DMG); save.stats.hurdleHits = (save.stats.hurdleHits || 0) + 1; } texts.push({x:P.x, y:P.y - 34, v:'허들에 걸렸어요', t:.7}); } }
          break; }
        if(e.cd <= 0 && d < HD_NEAR && state === 'play'){ e.hdW = HD_WARN; vx = vy = 0; sfx('warn'); texts.push({x:e.x, y:e.y - e.r - 26, v:'뛰어!', t:.8}); }
        break; }
      case 'gaze': { // 눈맞춤 얼룩: '보지 마!' 예고 → 1.4초 동안 얼룩 쪽을 바라보면 한 번 피해
        if(e.gzW > 0){ vx = vy = 0; e.gzW -= dt; if(e.gzW <= 0){ e.gzW = 0; e.gzT = GZ_T; e.gzHit = false; } break; }
        if(e.gzT > 0){ vx = vy = 0; e.gzT -= dt;
          if(!e.gzHit && state === 'play' && gazeMeet(e)){ e.gzHit = true; e.gzT = 0; e.cd = GZ_CD; puff(P.x, P.y, '#C2255C', 10, 150); sfx('laser'); if(P.inv <= 0){ hurtPlayer(GZ_DMG); save.stats.gazeHits = (save.stats.gazeHits || 0) + 1; } texts.push({x:P.x, y:P.y - 34, v:'눈이 마주쳤어요', t:.7}); break; }
          if(e.gzT <= 0){ e.gzT = 0; e.cd = GZ_CD; if(!e.gzHit && state === 'play'){ save.stats.gazeAvoid = (save.stats.gazeAvoid || 0) + 1; if(save.stats.gazeAvoid >= 20) grantAch('gazeAvoid20'); texts.push({x:P.x, y:P.y - 34, v:'눈길을 피했어요', t:.7}); } }
          break; }
        if(e.cd <= 0 && d < GZ_NEAR && state === 'play'){ e.gzW = GZ_WARN; vx = vy = 0; sfx('warn'); texts.push({x:e.x, y:e.y - e.r - 26, v:'보지 마!', t:.8}); }
        break; }
      case 'leash': { // 목줄 얼룩: 예고 → 내 자리에 말뚝, 2.5초 동안 원(반지름 90) 밖으로 나가면 끊어지며 아픔
        if(e.lsW > 0){ vx = vy = 0; e.lsW -= dt; if(e.lsW <= 0){ e.lsW = 0; e.lsT = LS_T; e.lsSnap = false; } break; }
        if(e.lsT > 0){ vx = vy = 0; e.lsT -= dt;
          if(!e.lsSnap && state === 'play' && Math.hypot(P.x - e.lsX, P.y - e.lsY) > LS_R){ e.lsSnap = true; e.lsT = 0; e.cd = LS_CD; puff(P.x, P.y, '#0B7285', 8, 120); sfx('laser'); if(P.inv <= 0){ hurtPlayer(LS_DMG); save.stats.leashHits = (save.stats.leashHits || 0) + 1; } texts.push({x:P.x, y:P.y - 34, v:'목줄이 끊어졌어요', t:.7}); break; }
          if(e.lsT <= 0){ e.lsT = 0; e.cd = LS_CD; if(!e.lsSnap && state === 'play'){ save.stats.leashHold = (save.stats.leashHold || 0) + 1; if(save.stats.leashHold >= 20) grantAch('leashHold20'); texts.push({x:P.x, y:P.y - 34, v:'목줄을 버텼어요', t:.7}); } }
          break; }
        if(e.cd <= 0 && d < LS_NEAR && state === 'play'){ e.lsW = LS_WARN; e.lsX = P.x; e.lsY = P.y; vx = vy = 0; sfx('warn'); texts.push({x:e.x, y:e.y - e.r - 26, v:'묶어라!', t:.8}); }
        break; }
      case 'scope': { // 조준경 얼룩: 예고 → 조준선이 2초 동안 느리게 나를 따라옴 → 잠깐 멈췄다 저격
        if(e.scW > 0){ vx = vy = 0; e.scW -= dt; if(e.scW <= 0){ e.scW = 0; e.scT = SC_T; e.scL = 0; } break; }
        if(e.scT > 0 || e.scL > 0){ vx = vy = 0;
          if(e.scT > 0){ e.scT -= dt; const dx = P.x - e.scX, dy = P.y - e.scY, dd = Math.hypot(dx, dy), stp = SC_SPD * dt; if(dd <= stp){ e.scX = P.x; e.scY = P.y; } else { e.scX += dx / dd * stp; e.scY += dy / dd * stp; } if(e.scT <= 0){ e.scT = 0; e.scL = SC_LOCK; sfx('warn'); } }
          else { e.scL -= dt; if(e.scL <= 0){ e.scL = 0; e.cd = SC_CD; puff(e.scX, e.scY, '#E8590C', 8, 120); sfx('laser');
            if(P.inv <= 0 && state === 'play' && Math.hypot(P.x - e.scX, P.y - e.scY) < SC_R + P.r * .5){ hurtPlayer(SC_DMG); save.stats.scopeHits = (save.stats.scopeHits || 0) + 1; }
            else if(state === 'play'){ save.stats.scopeDodge = (save.stats.scopeDodge || 0) + 1; if(save.stats.scopeDodge >= 20) grantAch('scopeDodge20'); texts.push({x:P.x, y:P.y - 34, v:'조준을 피했어요', t:.7}); } } }
          break; }
        if(e.cd <= 0 && d < SC_NEAR && state === 'play'){ e.scW = SC_WARN; e.scX = P.x; e.scY = P.y; vx = vy = 0; sfx('warn'); texts.push({x:e.x, y:e.y - e.r - 26, v:'겨냥!', t:.8}); }
        break; }
      case 'tracks': { // 발자국 얼룩: 예고 → 2.4초 동안 내 자리마다 발자국(0.8초 뒤 터짐)
        if(e.tkW > 0){ vx = vy = 0; e.tkW -= dt; if(e.tkW <= 0){ e.tkW = 0; e.tkT = TRK_T; e.tkD = 0; e.tkP = []; e.tkHit = false; } break; }
        if(e.tkT > 0 || (e.tkP && e.tkP.length)){ vx = vy = 0; if(e.tkT > 0){ e.tkT -= dt; e.tkD -= dt; if(e.tkD <= 0){ e.tkD += TRK_DROP; e.tkP.push({x:P.x, y:P.y, t:TRK_FUSE}); } if(e.tkT <= 0) e.tkT = 0; } tracksTick(e, dt);
          if(e.tkT <= 0 && !e.tkP.length){ e.cd = TRK_CD; if(!e.tkHit && e.tkNear && state === 'play'){ save.stats.tracksDodge = (save.stats.tracksDodge || 0) + 1; if(save.stats.tracksDodge >= 20) grantAch('tracksDodge20'); texts.push({x:P.x, y:P.y - 34, v:'발자국을 따돌렸어요', t:.7}); } } break; }
        if(e.cd <= 0 && d < TRK_NEAR && state === 'play'){ e.tkW = TRK_WARN; e.tkNear = true; vx = vy = 0; sfx('warn'); texts.push({x:e.x, y:e.y - e.r - 26, v:'따라간다!', t:.8}); }
        break; }
      case 'blinds': { // 블라인드 얼룩: 가로 줄 7개 예고 → 짝수 줄, 이어서 홀수 줄이 내리침
        if(e.bt > 0){ vx = vy = 0; const was = e.bt; e.bt -= dt;
          if(was > BLIND_GAP && e.bt <= BLIND_GAP) blindStrike(e, false);
          if(e.bt <= 0){ e.bt = 0; e.cd = BLIND_CD; blindStrike(e, true); if(!e.bHit && e.bNear && state === 'play'){ save.stats.blindsDodge = (save.stats.blindsDodge || 0) + 1; if(save.stats.blindsDodge >= 20) grantAch('blindsDodge20'); texts.push({x:P.x, y:P.y - 34, v:'줄 사이로 피했어요', t:.7}); } } break; }
        if(e.cd <= 0 && d < BLIND_NEAR && state === 'play'){ e.bt = BLIND_WARN + BLIND_GAP; e.bx = P.x; e.by = P.y; e.bHit = false; e.bNear = true; vx = vy = 0; sfx('warn'); texts.push({x:e.x, y:e.y - e.r - 26, v:'내려요!', t:.8}); }
        break; }
      case 'fence': { // 울타리 얼룩: 내 앞길에 점선 예고 → 2.5초 동안 먹 울타리, 닿으면 한 번 피해
        if(e.ft > 0){ vx = vy = 0; e.ft -= dt;
          if(!e.fHit && P.inv <= 0 && state === 'play' && fenceDist(e) < 8 + P.r){ e.fHit = true; hurtPlayer(FENCE_DMG); save.stats.fenceHits = (save.stats.fenceHits || 0) + 1; puff(P.x, P.y, '#5C940D', 8, 140); texts.push({x:P.x, y:P.y - 34, v:'울타리에 걸렸어요!', t:.6}); }
          if(e.ft <= 0){ e.ft = 0; e.cd = FENCE_CD; if(!e.fHit && e.fNear && state === 'play'){ save.stats.fenceDodge = (save.stats.fenceDodge || 0) + 1; if(save.stats.fenceDodge >= 20) grantAch('fenceDodge20'); texts.push({x:P.x, y:P.y - 34, v:'울타리 피했어요', t:.7}); } } break; }
        if(e.fw > 0){ vx = vy = 0; e.fw -= dt; if(e.fw <= 0){ e.fw = 0; e.ft = FENCE_T; e.fHit = false; e.fNear = Math.hypot(P.x - e.x, P.y - e.y) < FENCE_NEAR + 60; sfx('laser'); } break; }
        if(e.cd <= 0 && d < FENCE_NEAR && state === 'play'){ e.fw = FENCE_WARN; e.fx = P.x; e.fy = P.y; e.fa = P.face || 0; vx = vy = 0; sfx('warn'); texts.push({x:e.x, y:e.y - e.r - 26, v:'막아라!', t:.8}); }
        break; }
      case 'signpost': { // 이정표 얼룩: 내 머리 위 화살표 예고 → 1.1초 안에 그쪽으로 SIGN_DIST 넘게 가야 안전
        if(e.nt > 0){ vx = vy = 0; e.nt -= dt;
          if(e.nt <= 0){ e.nt = 0; e.cd = SIGN_CD; if(state === 'play'){ const go = (P.x - e.nx0) * Math.cos(e.na) + (P.y - e.ny0) * Math.sin(e.na);
            if(go >= SIGN_DIST){ if(e.nNear){ save.stats.signFollow = (save.stats.signFollow || 0) + 1; if(save.stats.signFollow >= 20) grantAch('signFollow20'); texts.push({x:P.x, y:P.y - 34, v:'화살표 따라 잘 갔어요', t:.7}); } }
            else if(P.inv <= 0){ hurtPlayer(SIGN_DMG); save.stats.signHits = (save.stats.signHits || 0) + 1; puff(P.x, P.y, '#E8590C', 8, 140); texts.push({x:P.x, y:P.y - 34, v:'그쪽이 아니에요!', t:.6}); } } } break; }
        if(e.nw > 0){ vx = vy = 0; e.nw -= dt; if(e.nw <= 0){ e.nw = 0; e.nt = SIGN_T; e.nx0 = P.x; e.ny0 = P.y; e.nNear = Math.hypot(P.x - e.x, P.y - e.y) < SIGN_NEAR + 60; sfx('laser'); } break; }
        if(e.cd <= 0 && d < SIGN_NEAR && state === 'play'){ e.nw = SIGN_WARN; e.na = Math.floor(Math.random() * 4) * TAU / 4; vx = vy = 0; sfx('warn'); texts.push({x:e.x, y:e.y - e.r - 26, v:'이쪽!', t:.8}); }
        break; }
      case 'statue': { // 얼음땡 얼룩: '얼음!' 예고 → 1.2초 동안 노려봄, 그동안 움직이면 한 번 피해
        if(e.zt > 0){ vx = vy = 0; e.zt -= dt; if(e.zt < 0) e.zt = 0;
          if(!e.zHit && P.inv <= 0 && state === 'play' && e.zt < STAT_T - .12 && time - (P.movAt ?? -9) < STAT_MOVE){ hurtPlayer(STAT_DMG); e.zHit = true; save.stats.statueHits = (save.stats.statueHits || 0) + 1; texts.push({x:P.x, y:P.y - 34, v:'움직였어요!', t:.6}); }
          if(e.zt <= 0){ e.cd = STAT_CD; if(!e.zHit && e.zNear && state === 'play'){ save.stats.statueStill = (save.stats.statueStill || 0) + 1; if(save.stats.statueStill >= 20) grantAch('statueStill20'); texts.push({x:P.x, y:P.y - 34, v:'땡! 잘 버텼어요', t:.7}); } } break; }
        if(e.zw > 0){ vx = vy = 0; e.zw -= dt; if(e.zw <= 0){ e.zw = 0; e.zt = STAT_T; e.zHit = false; e.zNear = Math.hypot(P.x - e.x, P.y - e.y) < STAT_NEAR + 60; sfx('laser'); } break; }
        if(e.cd <= 0 && d < STAT_NEAR && state === 'play'){ e.zw = STAT_WARN; vx = vy = 0; sfx('warn'); texts.push({x:e.x, y:e.y - e.r - 26, v:'얼음!', t:.8}); }
        break; }
      case 'iris': { // 조리개 얼룩: 큰 점선 원 + 바큇살 → 원 위 먹방울 8개가 가운데로 오므라듦
        if(e.it > 0){ vx = vy = 0; e.it -= dt; if(e.it < 0) e.it = 0;
          if(!e.iHit && P.inv <= 0 && state === 'play'){ for(const [qx, qy] of irisPts(e)){ if((qx - P.x) ** 2 + (qy - P.y) ** 2 < (IRIS_SR + P.r * .6) ** 2){ hurtPlayer(IRIS_DMG); e.iHit = true; save.stats.irisHits = (save.stats.irisHits || 0) + 1; break; } } }
          if(e.it <= 0){ e.cd = IRIS_CD; puff(e.ix, e.iy, '#5F3DC4', 8, 160); if(!e.iHit && e.iNear && state === 'play'){ save.stats.irisDodge = (save.stats.irisDodge || 0) + 1; if(save.stats.irisDodge >= 20) grantAch('irisDodge20'); texts.push({x:P.x, y:P.y - 34, v:'바큇살 사이로!', t:.6}); } } break; }
        if(e.iw > 0){ vx = vy = 0; e.iw -= dt; if(e.iw <= 0){ e.iw = 0; e.it = IRIS_T; e.iHit = false; e.iNear = Math.hypot(P.x - e.ix, P.y - e.iy) < IRIS_R + 40; sfx('laser'); } break; }
        if(e.cd <= 0 && d < IRIS_NEAR && state === 'play'){ e.iw = IRIS_WARN; e.ix = P.x; e.iy = P.y; e.ia0 = Math.random() * TAU; vx = vy = 0; sfx('warn'); }
        break; }
      case 'tagger': { // 꼬리표 얼룩: 점선 끈 → 내게 3초 먹물 폭탄 꼬리표 → 다른 얼룩에게 넘기거나 내가 맞음
        if(P.tagBy === e && P.tagT > 0){ P.tagT -= dt;
          const o = enemies.find(o => o !== e && !o.dead && !o.boss && (o.x - P.x) ** 2 + (o.y - P.y) ** 2 < (o.r + P.r + TAG_PASS) ** 2);
          if(o){ P.tagT = 0; P.tagBy = null; save.stats.tagPass = (save.stats.tagPass || 0) + 1; if(save.stats.tagPass >= 20) grantAch('tagPass20'); bfx.push({ring:true, x:o.x, y:o.y, t:0, max:.4, r:70, col:'#F76707', w:5}); texts.push({x:o.x, y:o.y - 30, v:'술래 넘김!', t:.7, crit:true}); sfx('stamp'); damage(o, TAG_BOOM, 0, 0, 'tag'); }
          else if(P.tagT <= 0){ P.tagT = 0; P.tagBy = null; if(state === 'play'){ save.stats.tagHits = (save.stats.tagHits || 0) + 1; bfx.push({ring:true, x:P.x, y:P.y, t:0, max:.4, r:60, col:'#F76707', w:5}); hurtPlayer(TAG_DMG); } } }
        if(e.gw > 0){ vx = vy = 0; e.gw -= dt; if(e.gw <= 0){ e.gw = 0; e.cd = TAG_CD; if(state === 'play' && d < TAG_NEAR + 80 && !(P.tagT > 0)){ P.tagT = TAG_T; P.tagBy = e; save.stats.tagGot = (save.stats.tagGot || 0) + 1; texts.push({x:P.x, y:P.y - 34, v:'꼬리표! 다른 얼룩에게 넘겨요', t:1}); sfx('warn'); } } break; }
        if(e.cd <= 0 && d < TAG_NEAR && !(P.tagT > 0) && state === 'play'){ e.gw = TAG_WARN; vx = vy = 0; sfx('warn'); }
        break; }
      case 'bouncer': { // 튕김 얼룩: 내 둘레 점선 상자 → 상자 벽에 튕기며 도는 먹공
        if(e.kBall){ const s = e.kBall, bx = e.kBox; if(s.t <= 0){ e.kBall = null; e.cd = KB_CD; if(!e.kHit && e.kNear && state === 'play'){ save.stats.bouncerDodge = (save.stats.bouncerDodge || 0) + 1; if(save.stats.bouncerDodge >= 20) grantAch('bouncerDodge20'); texts.push({x:P.x, y:P.y - 34, v:'먹공 피함!', t:.6}); } }
 }
        if(e.kw > 0){ vx = vy = 0; e.kw -= dt; if(e.kw <= 0){ e.kw = 0; const bx = e.kBox, cx = (bx.x0 + bx.x1) / 2, cy = (bx.y0 + bx.y1) / 2, sx = clamp(e.x, bx.x0 + 8, bx.x1 - 8), sy = clamp(e.y, bx.y0 + 8, bx.y1 - 8), a = Math.atan2(cy - sy, cx - sx) + rnd(-.35, .35);
            e.kHit = false; e.kNear = true; e.kBall = {x:sx, y:sy, vx:Math.cos(a) * KB_SPD, vy:Math.sin(a) * KB_SPD, r:9, t:KB_T, dmg:KB_DMG, box:bx, bn:KB_N, kb:e}; eshots.push(e.kBall); sfx('laser'); } break; }
        if(e.cd <= 0 && !e.kBall && d < KB_NEAR && state === 'play'){ e.kw = KB_WARN; e.kBox = {x0:P.x - KB_W, x1:P.x + KB_W, y0:P.y - KB_H, y1:P.y + KB_H}; vx = vy = 0; sfx('warn'); }
        break; }
      case 'pincer': { // 집게 얼룩: 내 양옆 평행 점선 두 줄 → 가운데로 오므라드는 두 먹줄
        if(e.jt > 0){ vx = vy = 0; const g0 = pincerGap(e); e.jt -= dt; const g1 = pincerGap(e), [al, pp] = pincerLocal(e), ap = Math.abs(pp);
          if(!e.jHit && P.inv <= 0 && state === 'play' && Math.abs(al) < PINC_LEN + P.r * .5 && ap <= g0 + PINC_TH + P.r * .5 && ap >= g1 - PINC_TH - P.r * .5){ hurtPlayer(PINC_DMG); e.jHit = true; save.stats.pincerHits = (save.stats.pincerHits || 0) + 1; }
          if(e.jt <= 0){ e.jt = 0; e.cd = PINC_CD; if(!e.jHit && e.jNear && state === 'play'){ save.stats.pincerDodge = (save.stats.pincerDodge || 0) + 1; if(save.stats.pincerDodge >= 20) grantAch('pincerDodge20'); texts.push({x:P.x, y:P.y - 34, v:'틈새로 쏙!', t:.6}); } } break; }
        if(e.jw > 0){ vx = vy = 0; e.jw -= dt; if(e.jw <= 0){ e.jw = 0; e.jt = PINC_T; e.jHit = false; const [al, pp] = pincerLocal(e); e.jNear = Math.abs(al) < PINC_LEN + 120 && Math.abs(pp) < PINC_W + 120; sfx('laser'); } break; }
        if(e.cd <= 0 && d < PINC_NEAR && state === 'play'){ e.jw = PINC_WARN; e.jx = P.x; e.jy = P.y; e.ja = Math.atan2(P.y - e.y, P.x - e.x); vx = vy = 0; sfx('warn'); }
        break; }
      case 'tide': { // 밀물 얼룩: 점선 띠 예고 → 나를 향해 밀려오는 넓은 먹물 파도
        if(e.tt > 0){ vx = vy = 0; e.tt -= dt; const s = tideFront(e), ux = Math.cos(e.ta), uy = Math.sin(e.ta), along = (P.x - e.x) * ux + (P.y - e.y) * uy, perp = Math.abs((P.x - e.x) * uy - (P.y - e.y) * ux);
          if(!e.tHit && P.inv <= 0 && state === 'play' && along > 0 && Math.abs(along - s) < TIDE_TH + P.r * .5 && perp < TIDE_HW + P.r * .5){ hurtPlayer(TIDE_DMG); e.tHit = true; save.stats.tideHits = (save.stats.tideHits || 0) + 1; }
          if(e.tt <= 0){ e.tt = 0; e.cd = TIDE_CD; if(!e.tHit && e.tNear && state === 'play'){ save.stats.tideDodge = (save.stats.tideDodge || 0) + 1; if(save.stats.tideDodge >= 20) grantAch('tideDodge20'); texts.push({x:P.x, y:P.y - 34, v:'파도 비킴!', t:.6}); } } break; }
        if(e.tw > 0){ vx = vy = 0; e.tw -= dt; if(e.tw <= 0){ e.tw = 0; e.tt = TIDE_T; e.tHit = false; e.tNear = Math.hypot(P.x - e.x, P.y - e.y) < TIDE_LEN; sfx('laser'); } break; }
        if(e.cd <= 0 && d < TIDE_NEAR && state === 'play'){ e.tw = TIDE_WARN; e.ta = Math.atan2(P.y - e.y, P.x - e.x); vx = vy = 0; sfx('warn'); }
        break; }
      case 'search': { // 탐조등 얼룩: 점선 겨눔 → 2초 동안 나를 천천히 따라 도는 먹빛 줄기
        if(e.qt > 0){ vx = vy = 0; e.qt -= dt; e.qcd -= dt; const want = Math.atan2(P.y - e.y, P.x - e.x); let da = want - e.qa; da = Math.atan2(Math.sin(da), Math.cos(da)); e.qa += Math.max(-SEARCH_TURN * dt, Math.min(SEARCH_TURN * dt, da));
          const pd = Math.hypot(P.x - e.x, P.y - e.y); if(pd < SEARCH_LEN + 40) e.qNear = true;
          if(e.qcd <= 0 && P.inv <= 0 && state === 'play' && pd < SEARCH_LEN + P.r * .5){ const ux = Math.cos(e.qa), uy = Math.sin(e.qa), along = (P.x - e.x) * ux + (P.y - e.y) * uy, perp = Math.abs((P.x - e.x) * uy - (P.y - e.y) * ux); if(along > 0 && perp < SEARCH_W + P.r * .5){ hurtPlayer(SEARCH_DMG); e.qHit = true; e.qcd = SEARCH_HIT_CD; save.stats.searchHits = (save.stats.searchHits || 0) + 1; } }
          if(e.qt <= 0){ e.qt = 0; e.cd = SEARCH_CD; if(!e.qHit && e.qNear && state === 'play'){ save.stats.searchDodge = (save.stats.searchDodge || 0) + 1; if(save.stats.searchDodge >= 20) grantAch('searchDodge20'); texts.push({x:P.x, y:P.y - 34, v:'불빛 따돌림!', t:.6}); } } break; }
        if(e.qw > 0){ vx = vy = 0; e.qw -= dt; if(e.qw <= 0){ e.qw = 0; e.qt = SEARCH_T; e.qcd = 0; e.qHit = false; e.qNear = false; sfx('laser'); } break; }
        if(e.cd <= 0 && d < SEARCH_NEAR && d > 60 && state === 'play'){ e.qw = SEARCH_WARN; e.qa = Math.atan2(P.y - e.y, P.x - e.x); vx = vy = 0; sfx('warn'); }
        break; }
      case 'tracer': { // 발자취 얼룩: 2초 동안 내 발자취를 찍고, 0.9초 뒤 그 자리마다 먹물이 터져요
        if(e.trPts){ let live = false; for(const q of e.trPts){ if(q.b) continue; q.t -= dt; if(q.t > 0){ live = true; continue; } q.b = true; q.fl = .25; for(let i = 0; i < 5; i++) parts.push({x:q.x + (Math.random() - .5) * 20, y:q.y + (Math.random() - .5) * 20, vx:(Math.random() - .5) * 60, vy:-80 - Math.random() * 60, t:.35, col:e.col, r:3 + Math.random() * 2});
              if(!e.trHit && P.inv <= 0 && state === 'play' && Math.hypot(P.x - q.x, P.y - q.y) < TRACE_R + 8){ e.trHit = true; hurtPlayer(TRACE_DMG); save.stats.traceHits = (save.stats.traceHits || 0) + 1; } }
          for(const q of e.trPts) if(q.fl > 0){ q.fl -= dt; live = true; }
          if(e.trT > 0){ vx *= .3; vy *= .3; e.trT -= dt; e.trG -= dt; live = true; if(e.trG <= 0){ e.trG = TRACE_GAP; e.trPts.push({x:P.x, y:P.y, t:TRACE_DELAY, b:false, fl:0}); } }
          if(!live){ if(!e.trHit && state === 'play'){ save.stats.traceDodge = (save.stats.traceDodge || 0) + 1; if(save.stats.traceDodge >= 20) grantAch('traceDodge20'); texts.push({x:P.x, y:P.y - 34, v:'발자취 따돌림!', t:.6}); } e.trPts = null; e.cd = TRACE_CD; }
          break; }
        if(e.cd <= 0 && d < TRACE_NEAR && state === 'play'){ e.trPts = []; e.trT = TRACE_T; e.trG = 0; e.trHit = false; sfx('warn'); }
        break; }
      case 'checker': { // 바둑판 얼룩: 내 둘레에 바둑판 예고 → 진한 칸에서 먹물이 솟아요
        if(e.cs2 > 0){ vx = vy = 0; e.cs2 -= dt; if(!e.chHit && chkCell(e) === 1 && P.inv <= 0 && state === 'play'){ hurtPlayer(CHK_DMG); e.chHit = true; save.stats.checkerHits = (save.stats.checkerHits || 0) + 1; }
          if(e.cs2 <= 0){ e.cs2 = 0; if(!e.chHit && e.chNear && state === 'play'){ save.stats.checkerDodge = (save.stats.checkerDodge || 0) + 1; if(save.stats.checkerDodge >= 20) grantAch('checkerDodge20'); texts.push({x:P.x, y:P.y - 34, v:chkCell(e) === 0 ? '흰 칸으로!' : '바둑판 밖으로!', t:.6}); } e.cd = CHK_CD; } break; }
        if(e.cw2 > 0){ vx = vy = 0; e.cw2 -= dt; if(e.cw2 <= 0){ e.cw2 = 0; e.cs2 = CHK_T; e.chHit = false; e.chNear = true; sfx('laser'); shake = Math.max(shake, .15); const h = CHK_C * CHK_N / 2;
            for(let i = 0; i < CHK_N; i++) for(let j = 0; j < CHK_N; j++){ if((i + j) % 2 !== e.gp) continue; const cx = e.gx - h + (i + .5) * CHK_C, cy = e.gy - h + (j + .5) * CHK_C; for(let k = 0; k < 2; k++) parts.push({x:cx + (Math.random() - .5) * CHK_C * .6, y:cy + (Math.random() - .5) * CHK_C * .6, vx:0, vy:-120 - Math.random() * 80, t:.35, col:e.col, r:3 + Math.random() * 2}); } } break; }
        if(e.cd <= 0 && d < CHK_NEAR && state === 'play'){ e.cw2 = CHK_WARN; e.gx = P.x; e.gy = P.y; e.gp = Math.random() < .5 ? 0 : 1; if(chkCell(e) !== 1) e.gp = 1 - e.gp; vx = vy = 0; sfx('warn'); }
        break; }
      case 'parasol': { // 양산 얼룩: 양산 펴기(넓은 고리 예고) → 고리 안 먹비, 양산 밑은 안전
        if(e.ps2 > 0){ vx = vy = 0; e.ps2 -= dt; if(!e.paHit && paraZone(e) && P.inv <= 0 && state === 'play'){ hurtPlayer(PARA_DMG); e.paHit = true; save.stats.parasolHits = (save.stats.parasolHits || 0) + 1; }
          if(e.ps2 <= 0){ e.ps2 = 0; if(!e.paHit && e.paNear && state === 'play'){ save.stats.parasolDodge = (save.stats.parasolDodge || 0) + 1; if(save.stats.parasolDodge >= 20) grantAch('parasolDodge20');
            const under = Math.hypot(P.x - e.x, P.y - e.y) <= PARA_SAFE; if(under){ save.stats.parasolShelter = (save.stats.parasolShelter || 0) + 1; if(save.stats.parasolShelter >= 10) grantAch('parasolShelter10'); }
            texts.push({x:P.x, y:P.y - 34, v:under ? '양산 밑으로!' : '비를 피했어요!', t:.6}); } e.cd = PARA_CD; } break; }
        if(e.pw2 > 0){ vx = vy = 0; e.pw2 -= dt; if(e.pw2 <= 0){ e.pw2 = 0; e.ps2 = PARA_T; e.paHit = false; e.paNear = !!e.paNear0; sfx('laser'); shake = Math.max(shake, .15); for(let i = 0; i < 18; i++){ const a = Math.random() * Math.PI * 2, rr = PARA_SAFE + Math.random() * (PARA_R - PARA_SAFE); parts.push({x:e.x + Math.cos(a) * rr, y:e.y + Math.sin(a) * rr - 30, vx:0, vy:260, t:.25, col:e.col, r:2 + Math.random() * 2}); } } break; }
        if(e.cd <= 0 && d < PARA_NEAR && state === 'play'){ e.pw2 = PARA_WARN; e.paNear0 = d < PARA_R; vx = vy = 0; sfx('warn'); }
        break; }
      case 'cone': { // 부채꼴 얼룩: 나를 향해 부채꼴 점선 예고 → 먹물 분사
        if(e.ks > 0){ vx = vy = 0; e.ks -= dt; if(!e.kHit && coneOn(e) && P.inv <= 0 && state === 'play'){ hurtPlayer(CONE_DMG); e.kHit = true; save.stats.coneHits = (save.stats.coneHits || 0) + 1; }
          if(e.ks <= 0){ e.ks = 0; if(!e.kHit && e.kNear && state === 'play'){ save.stats.coneDodge = (save.stats.coneDodge || 0) + 1; if(save.stats.coneDodge >= 20) grantAch('coneDodge20'); texts.push({x:P.x, y:P.y - 34, v:'부채 밖으로!', t:.6}); } e.cd = CONE_CD; } break; }
        if(e.kw > 0){ vx = vy = 0; e.kw -= dt; if(e.kw <= 0){ e.kw = 0; e.ks = CONE_T; e.kHit = false; e.kNear = !!e.kNear0; sfx('laser'); shake = Math.max(shake, .15); for(let i = 0; i < 10; i++){ const a = e.ka + (Math.random() * 2 - 1) * CONE_A, sp = 180 + Math.random() * 220; parts.push({x:e.x, y:e.y, vx:Math.cos(a) * sp, vy:Math.sin(a) * sp, t:.45, col:e.col, r:3 + Math.random() * 3}); } } break; }
        if(e.cd <= 0 && d < CONE_NEAR && d > 50 && state === 'play'){ e.kw = CONE_WARN; e.ka = Math.atan2(P.y - e.y, P.x - e.x); e.kNear0 = d < CONE_LEN; vx = vy = 0; sfx('warn'); }
        break; }
      case 'cross': { // 십자 먹줄 얼룩: 내 자리에 점선 십자 예고 → 가로·세로 먹줄을 튕겨요
        if(e.cs > 0){ vx = vy = 0; e.cs -= dt; if(!e.cHit && crossOn(e) && P.inv <= 0 && state === 'play'){ hurtPlayer(CROSS_DMG); e.cHit = true; }
          if(e.cs <= 0){ e.cs = 0; if(!e.cHit && e.cNear && state === 'play'){ save.stats.crossDodge = (save.stats.crossDodge || 0) + 1; if(save.stats.crossDodge >= 20) grantAch('crossDodge20'); texts.push({x:P.x, y:P.y - 34, v:'줄 사이로 쏙!', t:.6}); } e.cd = CROSS_CD; } break; }
        if(e.cw > 0){ vx = vy = 0; e.cw -= dt; if(e.cw <= 0){ e.cw = 0; e.cs = CROSS_T; e.cHit = false; e.cNear = Math.hypot(P.x - e.cx, P.y - e.cy) < CROSS_LEN; sfx('laser'); shake = Math.max(shake, .2); } break; }
        if(e.cd <= 0 && d < CROSS_NEAR && d > 70 && state === 'play'){ e.cw = CROSS_WARN; e.cx = P.x; e.cy = P.y; vx = vy = 0; sfx('warn'); }
        break; }
      case 'mortar': { // 박격 얼룩: 몸을 떨다 포탄 세 발을 쏘아 올려요. 내가 움직이는 쪽을 앞질러 떨어져요
        { const pvx = e.ppx == null ? 0 : (P.x - e.ppx) / Math.max(dt, 1e-3), pvy = e.ppy == null ? 0 : (P.y - e.ppy) / Math.max(dt, 1e-3); e.pvx = lerp(e.pvx || 0, clamp(pvx, -400, 400), Math.min(1, dt * 6)); e.pvy = lerp(e.pvy || 0, clamp(pvy, -400, 400), Math.min(1, dt * 6)); e.ppx = P.x; e.ppy = P.y; }
        if(e.shells){ let open = false; for(const sh of e.shells){ if(sh.done) continue; sh.t += dt; if(sh.t < 0){ open = true; continue; } if(sh.t >= MORT_FLY){ sh.done = true; const pd = Math.hypot(P.x - sh.x, P.y - sh.y); puff(sh.x, sh.y, e.col, 10, 140); sfx('pick');
              if(pd < MORT_R + P.r * .5 && P.inv <= 0 && state === 'play'){ hurtPlayer(MORT_DMG); e.mHit = true; } else if(pd < MORT_R + 240) e.mNear = true; } else open = true; }
          if(!open){ if(!e.mHit && e.mNear && state === 'play'){ save.stats.mortarDodge = (save.stats.mortarDodge || 0) + 1; if(save.stats.mortarDodge >= 20) grantAch('mortarDodge20'); texts.push({x:P.x, y:P.y - 34, v:'다 피했어요!', t:.6}); } e.shells = null; e.cd = MORT_CD; } }
        if(e.mw > 0){ vx = vy = 0; e.mw -= dt; if(e.mw <= 0){ e.mw = 0; e.mHit = false; e.mNear = false; e.shells = [0, .5, 1].map((k, i) => { const lead = (MORT_FLY + i * MORT_GAP) * k; return {x:P.x + e.pvx * lead, y:P.y + e.pvy * lead, t:-i * MORT_GAP, done:false, sx:e.x, sy:e.y}; }); sfx('laser'); } break; }
        if(!e.shells && e.cd <= 0 && d < MORT_NEAR && d > 80 && state === 'play'){ e.mw = MORT_WARN; vx = vy = 0; sfx('warn'); }
        break; }
      case 'lasso': { // 올가미 얼룩: 내 자리에 점선 원 → 밧줄 고리가 안쪽으로 조여요
        if(e.lt == null) e.lt = -1;
        if(e.lw > 0){ vx = vy = 0; e.lw -= dt; if(e.lw <= 0){ e.lw = 0; e.lt = 0; e.lGot = false; sfx('laser'); } break; }
        if(e.lt >= 0){ vx = vy = 0; const prev = e.lt; e.lt += dt / LASSO_T; const rr0 = LASSO_R * (1 - Math.min(1, prev)), rr = LASSO_R * (1 - Math.min(1, e.lt)), pd = Math.hypot(P.x - e.lx, P.y - e.ly);
          if(!e.lGot && state === 'play' && pd <= rr0 + LASSO_W + P.r * .5 && pd >= rr - LASSO_W - P.r * .5 && P.inv <= 0){ e.lGot = true; hurtPlayer(LASSO_DMG); texts.push({x:P.x, y:P.y - 34, v:'걸렸다!', t:.5}); }
          if(e.lt >= 1){ e.lt = -1; e.cd = LASSO_CD; if(!e.lGot && e.lIn && state === 'play'){ save.stats.lassoDodge = (save.stats.lassoDodge || 0) + 1; if(save.stats.lassoDodge >= 20) grantAch('lassoDodge20'); texts.push({x:P.x, y:P.y - 34, v:'올가미 빠져나감!', t:.6}); } }
          break; }
        if(e.cd <= 0 && d < LASSO_NEAR && state === 'play'){ e.lw = LASSO_WARN; e.lx = P.x; e.ly = P.y; e.lIn = true; vx = vy = 0; sfx('warn'); }
        break; }
      case 'moon': { // 먹달 얼룩: 달 둘이 늘 둘레를 돌고, 점선 고리 예고 뒤 1.8초 동안 멀리까지 넓게 돌아요
        e.ma = (e.ma || 0) + dt * MOON_SPIN * (e.mw2 > 0 ? 1.25 : 1); e.mHit = (e.mHit || 0) - dt;
        if(state === 'play' && P.inv <= 0 && e.mHit <= 0){ for(let i = 0; i < 2; i++){ const [mx, my] = moonPos(e, i); if(Math.hypot(P.x - mx, P.y - my) < MOON_OR + P.r * .7){ e.mHit = MOON_HITCD; if(e.mw2 > 0) e.mGot = true; hurtPlayer(MOON_DMG); break; } } }
        if(e.mw > 0){ vx = vy = 0; e.mw -= dt; if(e.mw <= 0){ e.mw = 0; e.mw2 = MOON_T; e.mGot = false; e.mNear = false; sfx('laser'); } break; }
        if(e.mw2 > 0){ vx *= .25; vy *= .25; if(state === 'play' && d < MOON_FAR + 60) e.mNear = true; e.mw2 -= dt;
          if(e.mw2 <= 0){ e.mw2 = 0; e.cd = MOON_CD; if(state === 'play' && e.mNear && !e.mGot){ save.stats.moonDodge = (save.stats.moonDodge || 0) + 1; if(save.stats.moonDodge >= 20) grantAch('moonDodge20'); texts.push({x:P.x, y:P.y - 34, v:'달무리 피하기!', t:.6}); } }
          break; }
        if(e.cd <= 0 && d < MOON_NEAR && state === 'play'){ e.mw = MOON_WARN; vx = vy = 0; sfx('warn'); }
        break; }
      case 'spider': { // 먹실 거미: 멈춰 가는 점선 예고 → 먹실로 나를 묶어 끌어당겨요. 대시로 끊어요
        if(e.sw > 0){ vx = vy = 0; e.sw -= dt; if(e.sw <= 0){ e.sw = 0; e.cd = SPIDER_CD;
            if(state === 'play' && d < SPIDER_NEAR + 40 && P.inv <= 0){ e.tie = SPIDER_T; save.stats.spiderTies = (save.stats.spiderTies || 0) + 1; sfx('laser'); texts.push({x:P.x, y:P.y - 34, v:'묶였어요! 대시로 끊기', t:.8}); }
            else if(state === 'play'){ save.stats.spiderDodge = (save.stats.spiderDodge || 0) + 1; texts.push({x:e.x, y:e.y - e.r - 10, v:'헛실!', t:.6}); } } break; }
        if(e.tie > 0){ vx = vy = 0; e.tie -= dt; if(state !== 'play'){ e.tie = 0; break; }
          const ux = (P.x - e.x) / (d || 1), uy = (P.y - e.y) / (d || 1); if(d > 40){ P.x -= ux * SPIDER_REEL * dt; P.y -= uy * SPIDER_REEL * dt; }
          const d2 = Math.hypot(P.x - e.x, P.y - e.y); if(d2 > SPIDER_LEN){ P.x = e.x + ux * SPIDER_LEN; P.y = e.y + uy * SPIDER_LEN; }
          if(e.tie <= 0) e.tie = 0; break; }
        if(e.cd <= 0 && d < SPIDER_NEAR && d > 60 && state === 'play'){ e.sw = SPIDER_WARN; vx = vy = 0; sfx('warn'); }
        break; }
      case 'boomer': { // 부메랑 얼룩: 멈춰 점선 예고 → 부메랑이 갔다가 돌아와요. 지날 때 맞아요
        if(e.bw > 0){ vx = vy = 0; e.bw -= dt; if(e.bw <= 0){ e.bw = 0; e.bt = 0; e.bx0 = e.x; e.by0 = e.y; e.bHit = [false, false]; e.bNear = false; sfx('laser'); } break; }
        if(e.bt != null && e.bt < 1){ vx = vy = 0; e.bt += dt / BOOM_T; const [bx, by] = boomPos(e), pd = Math.hypot(P.x - bx, P.y - by), leg = e.bt < .5 ? 0 : 1; e.spin = (e.spin || 0) + dt * 18;
          if(state === 'play' && pd < 70) e.bNear = true;
          if(state === 'play' && !e.bHit[leg] && pd < BOOM_R + P.r * .7 && P.inv <= 0){ e.bHit[leg] = true; hurtPlayer(BOOM_DMG); }
          if(e.bt >= 1){ e.bt = null; e.cd = BOOM_CD; if(state === 'play' && e.bNear && !e.bHit[0] && !e.bHit[1]){ save.stats.boomDodge = (save.stats.boomDodge || 0) + 1; if(save.stats.boomDodge >= 20) grantAch('boomDodge20'); texts.push({x:P.x, y:P.y - 34, v:'부메랑 피하기!', t:.6}); } }
          break; }
        if(e.cd <= 0 && d < BOOM_NEAR && state === 'play'){ e.bw = BOOM_WARN; e.ba = Math.atan2(P.y - e.y, P.x - e.x); vx = vy = 0; sfx('warn'); }
        break; }
      case 'prism': { // 프리즘 얼룩: 멈춰 점선 빛줄기 예고 → 무지개 빛줄기가 한 바퀴 돌아요. 줄기에 닿으면 아파요
        if(e.pw > 0){ vx = vy = 0; e.pw -= dt; if(e.pw <= 0){ e.pw = 0; e.ps = PRISM_T; e.pHit = 0; e.pAny = false; e.pDodge = false; sfx('laser'); } break; }
        if(e.ps > 0){ vx = vy = 0; e.ps -= dt; e.pa += PRISM_SPIN * e.pdir * dt; e.pHit -= dt;
          const ca = Math.cos(e.pa), sa = Math.sin(e.pa), px = P.x - e.x, py = P.y - e.y, along = px * ca + py * sa, side = Math.abs(-px * sa + py * ca);
          if(state === 'play' && along > e.r * .5 && along < PRISM_LEN && side < PRISM_HW + P.r * .6){ if(P.inv <= 0){ if(e.pHit <= 0){ e.pHit = PRISM_HITCD; e.pAny = true; hurtPlayer(PRISM_DMG); } }
            else if(!e.pDodge && !e.pAny){ e.pDodge = true; save.stats.prismDodge = (save.stats.prismDodge || 0) + 1; if(save.stats.prismDodge >= 20) grantAch('prismDodge20'); texts.push({x:P.x, y:P.y - 34, v:'빛 뚫기!', t:.5}); } }
          if(e.ps <= 0){ e.ps = 0; e.cd = PRISM_CD; } break; }
        if(e.cd <= 0 && d < PRISM_NEAR && state === 'play'){ e.pw = PRISM_WARN; e.pdir = Math.random() < .5 ? -1 : 1; e.pa = Math.atan2(P.y - e.y, P.x - e.x) - e.pdir * 1.1; vx = vy = 0; sfx('warn'); }
        break; }
      case 'ripple': { // 동심원 얼룩: 멈춰 파란 원 예고 → 물결 고리가 바깥으로 퍼져요. 고리가 지날 때 맞아요
        if(e.ripW == null) e.ripW = -1;
        if(e.rip > 0){ vx = vy = 0; e.rip -= dt; if(e.rip <= 0){ e.rip = 0; e.ripW = 0; e.ripHit = false; e.ripIn = d < RIP_R; sfx('laser'); } break; }
        if(e.ripW >= 0){ vx = vy = 0; const prev = e.ripW; e.ripW += dt / RIP_T; const rr0 = 30 + (RIP_R - 30) * Math.min(1, prev), rr = 30 + (RIP_R - 30) * Math.min(1, e.ripW);
          if(!e.ripHit && d > rr0 - RIP_W && d < rr + RIP_W && state === 'play'){ if(P.inv <= 0){ e.ripHit = true; hurtPlayer(RIP_DMG); } }
          if(e.ripW >= 1){ e.ripW = -1; e.cd = RIP_CD; if(!e.ripHit && e.ripIn && d < RIP_R + 40 && state === 'play'){ save.stats.ripDodge = (save.stats.ripDodge || 0) + 1; if(save.stats.ripDodge >= 20) grantAch('ripDodge20'); texts.push({x:P.x, y:P.y - 34, v:'물결 넘김!', t:.5}); } }
          break; }
        if(e.cd <= 0 && d < RIP_NEAR && state === 'play'){ e.rip = RIP_WARN; vx = vy = 0; sfx('warn'); }
        break; }
      case 'stamp': { // 도장 얼룩: 내 발밑에 빨간 원을 찍고 .8초 동안 뛰어올라 쾅, 떨어진 뒤 잠깐 멍해요
        if(e.mark > 0) e.mark -= dt;
        if(e.daze > 0){ vx = vy = 0; e.daze -= dt; break; }
        if(e.leap > 0){ vx = vy = 0; e.leap -= dt; const k = 1 - Math.max(0, e.leap) / STAMP_T; e.x = e.lx + (e.tx - e.lx) * k; e.y = e.ly + (e.ty - e.ly) * k;
          if(e.leap <= 0){ e.leap = 0; e.cd = STAMP_CD; e.daze = STAMP_DAZE; e.mark = 1.2; puff(e.x, e.y, '#E0352B', 14, 240); sfx('stamp'); shake = Math.max(shake, .25);
            if(Math.hypot(P.x - e.x, P.y - e.y) < STAMP_R + P.r){ if(P.inv <= 0 && state === 'play') hurtPlayer(STAMP_DMG); }
            else if(state === 'play'){ save.stats.stampDodge = (save.stats.stampDodge || 0) + 1; if(save.stats.stampDodge >= 20) grantAch('stampDodge20'); texts.push({x:e.x, y:e.y - 30, v:'헛찍기!', t:.6}); } }
          break; }
        if(e.cd <= 0 && d < STAMP_NEAR && state === 'play'){ e.leap = STAMP_T; e.lx = e.x; e.ly = e.y; e.tx = P.x; e.ty = P.y; vx = vy = 0; sfx('warn'); }
        break; }
      case 'snip': { // 가위 얼룩: 가까이 오면 멈춰 나를 지나는 십자를 그리고 .7초 뒤 싹둑
        if(e.cut > 0) e.cut -= dt;
        if(e.snip > 0){ vx = vy = 0; e.snip -= dt;
          if(e.snip <= 0){ e.snip = 0; e.cd = SNIP_CD; e.cut = .22; sfx('laser'); shake = Math.max(shake, .2); const px = P.x - e.x, py = P.y - e.y; let hit = false;
            for(const a of [e.snipA, e.snipA + Math.PI / 2]){ const ca = Math.cos(a), sa = Math.sin(a), t = px * ca + py * sa, off = Math.abs(-px * sa + py * ca); if(Math.abs(t) < SNIP_LEN && off < P.r + SNIP_W) hit = true; }
            if(hit && P.inv <= 0 && state === 'play') hurtPlayer(SNIP_DMG);
            else if(!hit && d < SNIP_LEN + 80){ save.stats.snipDodge = (save.stats.snipDodge || 0) + 1; if(save.stats.snipDodge >= 20) grantAch('snipDodge20'); texts.push({x:P.x, y:P.y - 34, v:'싹둑 피함!', t:.5}); } }
          break; }
        if(e.cd <= 0 && d < SNIP_NEAR && state === 'play'){ e.snip = SNIP_WARN; e.snipA = Math.atan2(dy, dx); sfx('warn'); }
        break; }
      case 'nib': { // 펜촉 저격수: 거리를 두고 서서 조준선을 그렸다가(.65초 따라오고 .35초 굳음) 먹줄을 쭉 그어요
        if(e.aim > 0){ vx = vy = 0; e.aim -= dt; if(e.aim > NIB_LOCK) e.aimA = Math.atan2(dy, dx);
          if(e.aim <= 0){ e.aim = 0; e.cd = NIB_CD; e.beam = .25; const ca = Math.cos(e.aimA), sa = Math.sin(e.aimA), px = P.x - e.x, py = P.y - e.y, t = px * ca + py * sa, off = Math.abs(-px * sa + py * ca);
            sfx('laser'); shake = Math.max(shake, .25);
            if(t > 0 && t < NIB_LEN && off < P.r + NIB_W && P.inv <= 0 && state === 'play') hurtPlayer(NIB_DMG);
            else if(d < NIB_LEN){ save.stats.nibDodge = (save.stats.nibDodge || 0) + 1; if(save.stats.nibDodge >= 20) grantAch('nibDodge20'); if(off < 120) texts.push({x:P.x, y:P.y - 34, v:'휙!', t:.5}); } } break; }
        if(e.beam > 0) e.beam -= dt;
        if(d < 280){ vx = -dx / d * e.spd * wk; vy = -dy / d * e.spd * wk; } else if(d < 440){ vx *= .1; vy *= .1; }
        if(e.cd <= 0 && d < 560 && state === 'play'){ e.aim = NIB_AIM; e.aimA = Math.atan2(dy, dx); }
        break; }
      case 'balloon': vx *= .9; vy = vy * .9 + Math.sin(e.wob * .9 + e.seed) * 26; break; // 먹물 풍선: 둥실둥실
      case 'decoy': // 분신: 빠르게 다가오고 9초 뒤 연기처럼 사라져요
        e.life -= dt; if(e.life <= 0 || !e.master || e.master.dead){ e.dead = true; puff(e.x, e.y, '#B49BFF', 6, 140); }
        break;
      case 'mender': { // 풀칠 수선공: 거리를 두고 맴돌다 2.6초마다 둘레 다친 얼룩을 풀로 고쳐요
        const far2 = 340, near = 230, sd = (e.seed || 1) > .5 ? 1 : -1;
        if(d < near){ vx = -dx / d * e.spd * 1.15 * wk; vy = -dy / d * e.spd * 1.15 * wk; }
        else if(d < far2){ vx = -dy / d * e.spd * .7 * sd * wk; vy = dx / d * e.spd * .7 * sd * wk; }
        e.mendFx = Math.max(0, (e.mendFx || 0) - dt);
        if(e.cd <= 0){ e.cd = 2.6; let n = 0; e.mendT = [];
          for(const o of enemies){ if(o === e || o.dead || o.kind === 'mender' || o.hp >= o.maxHp) continue; const od = Math.hypot(o.x - e.x, o.y - e.y); if(od > 190) continue;
            o.hp = Math.min(o.maxHp, o.hp + o.maxHp * (o.boss ? .03 : .3)); e.mendT.push(o); n++; if(n >= 5) break; }
          if(n){ e.mendFx = .5; e.mended = (e.mended || 0) + n; } }
        break; }
      case 'vortex': { // 먹물 소용돌이: 천천히 다가오며 주변의 플레이어를 빨아들여요. 대시 중엔 안 끌려요
        const R = 280; e.spinA = (e.spinA || 0) + dt * 5;
        if(d < R && d > e.r + P.r && P.dashT <= 0 && state === 'play'){ const k = (1 - d / R) * 95 + 25; P.x -= dx / d * k * dt; P.y -= dy / d * k * dt; e.pulling = true; save.stats.vortexT = (save.stats.vortexT || 0) + dt; } else e.pulling = false;
        break; }
      case 'seal': // 낙관 도장: 붉은 원을 찍어 두고 그 자리로 뛰어내려요
        if(e.st === 0){ if(e.cd <= 0 && d < 360){ e.st = 1; e.cd = .75; e.tx = P.x; e.ty = P.y; e.sx = e.x; e.sy = e.y; } }
        else if(e.st === 1){ vx = vy = 0; e.hopS = 1 - Math.sin((1 - e.cd / .75) * Math.PI) * .12; if(e.cd <= 0){ e.st = 2; e.cd = .5; } }
        else if(e.st === 2){ vx = vy = 0; const k = 1 - Math.max(0, e.cd) / .5; e.x = e.sx + (e.tx - e.sx) * k; e.y = e.sy + (e.ty - e.sy) * k; e.hopS = 1 + Math.sin(k * Math.PI) * .7;
          if(e.cd <= 0){ e.st = 0; e.cd = rnd(2.4, 3.4); e.hopS = 1; const R = 54, hit = Math.hypot(P.x - e.tx, P.y - e.ty) < R + P.r * .5;
            if(hit) hurtPlayer(14); else if(Math.hypot(P.x - e.tx, P.y - e.ty) < R * 2.6){ save.stats.stampDodge = (save.stats.stampDodge || 0) + 1; if(save.stats.stampDodge >= 20) grantAch('seal20'); }
            bfx.push({ring:true, x:e.tx, y:e.ty, t:0, max:.45, r:R * 1.5, col:'#E0352B', w:6}); addStain({x:e.tx, y:e.ty, r:26, col:'#C8322A', boss:false});
            puff(e.tx, e.ty, '#C8322A', 10, 200); shake = Math.max(shake, .22); sfx('stamp'); } }
        break;
      case 'eraser': { // 지우개 얼룩: 가까운 꽃으로 달려가 지워요. 먹을수록 커지고 단단해져요
        if(e.cd <= 0){ e.cd = .3; let best = null, bd = 340; for(const f of flowers){ if(f.gone) continue; const fd = Math.hypot(f.x - e.x, f.y - e.y); if(fd < bd){ bd = fd; best = f; } } e.tgt = best; }
        const f = e.tgt && !e.tgt.gone ? e.tgt : null;
        if(f){ const fx = f.x - e.x, fy = f.y - e.y, fd = Math.hypot(fx, fy) || 1; vx = fx / fd * e.spd * wk; vy = fy / fd * e.spd * wk;
          if(fd < e.r + 6){ f.gone = true; e.tgt = null; e.cd = 0; e.ate = (e.ate || 0) + 1; if(e.r < 30){ e.r += .9; e.maxHp += 5; e.hp += 5; } e.chew = .25; puff(f.x, f.y, f.c, 4, 90); if(Math.random() < .5) sfx('pick'); } }
        else { vx *= .55; vy *= .55; }
        if(e.chew > 0) e.chew -= dt;
        break; }
      case 'twin': { // 먹줄 쌍둥이: 플레이어 양옆을 노려 줄을 가로질러 펼쳐요
        const m = e.mate && !e.mate.dead ? e.mate : null;
        if(m && !e.cut){ const px = -dy / d, py = dx / d, off = Math.min(90, d * .5); const tx = P.x + px * off * e.side - e.x, ty = P.y + py * off * e.side - e.y, td = Math.hypot(tx, ty) || 1; vx = tx / td * e.spd * wk; vy = ty / td * e.spd * wk;
          const mx = m.x - e.x, my = m.y - e.y, md = Math.hypot(mx, my) || 1; if(md > 230){ vx += mx / md * 120; vy += my / md * 120; }
          if(e.id < m.id){ const f = {x1:e.x, y1:e.y, x2:m.x, y2:m.y};
            if(segD(P.x, P.y, f) < P.r + 3){ if(P.dashT > 0){ e.cut = m.cut = true; save.stats.twinCut = (save.stats.twinCut || 0) + 1; texts.push({x:(e.x + m.x) / 2, y:(e.y + m.y) / 2 - 16, v:'뚝!', t:.8, crit:true}); puff((e.x + m.x) / 2, (e.y + m.y) / 2, '#6A86C8', 10, 200); sfx('pick'); }
              else hurtPlayer(7); } } }
        else e.spd = ENEMY.twin.spd * 1.35 * (1 + time / 60 * .04); // 짝을 잃으면 화가 나 빨라져요
        break; }
      case 'fuse': { // 먹물 폭죽: 가까워지면 심지에 불이 붙고 1초 뒤 펑
        if(e.lit == null && d < 110){ e.lit = 1; sfx('pick'); }
        if(e.lit != null){ vx = 0; vy = 0; e.lit -= dt; if(e.lit <= 0){ fuseBoom(e, true); e.hp = 0; killEnemy(e); } }
        break; }
      case 'thief': { // 조각 도둑: 떨어진 조각을 주워 담고, 자루가 차면 플레이어에게서 도망쳐요
        e.loot = e.loot || 0;
        if(e.loot >= 8 && d < 320){ vx = -dx / (d || 1) * e.spd * 1.25 * wk; vy = -dy / (d || 1) * e.spd * 1.25 * wk; e.flee = true; break; }
        e.flee = false;
        if(e.cd <= 0){ e.cd = .35; let best = null, bd = 380; for(const g of gems){ if(g.got || g.heal || g.mag || g.bomb || g.pull) continue; const gd = Math.hypot(g.x - e.x, g.y - e.y); if(gd < bd){ bd = gd; best = g; } } e.tgt = best; }
        const g = e.tgt && !e.tgt.got && !e.tgt.pull ? e.tgt : null;
        if(g){ const gx = g.x - e.x, gy = g.y - e.y, gd = Math.hypot(gx, gy) || 1; vx = gx / gd * e.spd * wk; vy = gy / gd * e.spd * wk;
          if(gd < e.r + 6){ e.loot += Math.max(1, Math.round(g.v || 1)); g.got = true; g.v = 0; e.tgt = null; e.cd = 0; e.grab = .2; } }
        if(e.grab > 0) e.grab -= dt;
        break; }
      case 'elite':
        if(e.cd <= 0){ e.cd = 4; for(let i = 0; i < 10; i++){ const a = i / 10 * TAU + e.wob; eshots.push({x:e.x, y:e.y, vx:Math.cos(a) * 150, vy:Math.sin(a) * 150, r:7, t:4, dmg:10}); } }
        break;
      case 'king': case 'queen': case 'scribe': bossAI(e, dx, dy, d); vx = e.vx || vx; vy = e.vy || vy; break;
    }
    // 겹침 해소
    if(!e.boss){
      const cx = (e.x / cell) | 0, cy = (e.y / cell) | 0;
      for(let gx = cx - 1; gx <= cx + 1; gx++) for(let gy = cy - 1; gy <= cy + 1; gy++){
        const a = grid.get(gx * 73856093 ^ gy * 19349663); if(!a) continue;
        for(const o of a){
          if(o === e) continue;
          const ox = e.x - o.x, oy = e.y - o.y, od = ox * ox + oy * oy, rr = e.r + o.r;
          if(od < rr * rr && od > .01){ const q = Math.sqrt(od), f = (rr - q) / rr * 100; vx += ox / q * f; vy += oy / q * f; }
        }
      }
    }
    if(e.kind === 'leech' && e.att){ // 먹물 거머리: 달라붙은 자리에서 따라다니며 조금씩 빨아요
      e.x = P.x + Math.cos(e.att.a) * (P.r + e.r * .4); e.y = P.y + Math.sin(e.att.a) * (P.r + e.r * .4); e.att.t += dt;
      if(e.att.t > .7){ e.att.t = 0; P.hp -= 2 * Math.pow(.92, P.p.umbrella || 0); texts.push({x:e.x, y:e.y - 18, v:'-2', t:.45}); if(P.hp <= 0){ P.hp = 0; hurtPlayer(1); } }
      continue; }
    e.mv = Math.hypot(vx, vy); e.mvx = vx; e.mvy = vy; e.x += (vx + e.kx) * dt; e.y += (vy + e.ky) * dt;
    const damp = Math.pow(.015, dt); e.kx *= damp; e.ky *= damp;
    if(e.kind === 'leech' && d < e.r + P.r && !(e.noAtt > time) && !(P.dashT > 0) && !(P.inv > 0) && enemies.filter(o => o.att).length < 5){ e.att = {a:Math.atan2(e.y - P.y, e.x - P.x), t:0}; sfx('pick'); texts.push({x:P.x, y:P.y - 30, v:'찰싹!', t:.6}); continue; }
    if(d < e.r + P.r && e.st !== 2 && e.kind !== 'leech' && !(e.kind === 'lead' && leadHidden(e))) hurtPlayer(e.dmg);
    if(state !== 'play') return;
    if(d > far * 1.05 && !e.elite && !e.boss){
      const a = Math.atan2(-dy, -dx) + Math.PI + rnd(-.7, .7), r = far / 2 + 40;
      e.x = P.x + Math.cos(a) * r; e.y = P.y + Math.sin(a) * r;
    }
  }
  enemies = enemies.filter(e => !e.dead);
}

function bossAI(e, dx, dy, d){
  const hpR = e.hp / e.maxHp, phase2 = hpR < .5, sp = e.spd * (phase2 ? 1.35 : 1);
  e.vx = dx / d * sp; e.vy = dy / d * sp;
  if(e.st === 'dash'){ e.vx = e.dx * 560; e.vy = e.dy * 560; if(e.cd <= 0){ e.st = 0; e.cd = 1.5; } return; }
  if(e.st === 'tele'){ e.vx = e.vy = 0; if(e.cd <= 0){ e.st = 'dash'; e.cd = .55; sfx('swing'); } return; }
  if(e.st === 'charge'){ e.vx = e.vy = 0; if(e.cd <= 0){ const n = phase2 ? 28 : 18, a0 = Math.random() * TAU;
      for(let i = 0; i < n; i++){ const a = a0 + i / n * TAU; eshots.push({x:e.x, y:e.y, vx:Math.cos(a) * 170, vy:Math.sin(a) * 170, r:9, t:5, dmg:14}); }
      bfx.push({ring:true, x:e.x, y:e.y, t:0, max:.5, r:e.r * 3.2, col:'#111216', w:8}); shake = Math.max(shake, .35); e.st = 0; e.cd = phase2 ? 2.2 : 3; sfx('elite'); } return; }
  if(phase2 && !e.p2){ e.p2 = true; e.cd = 1.2; shake = Math.max(shake, .8); sfx('boss'); toast('보스가 화났어요! 공격이 빨라져요', true);
    for(let i = 0; i < 3; i++) bfx.push({ring:true, x:e.x, y:e.y, t:-i * .18, max:.7, r:e.r * 5, col:'#E0352B', w:8}); return; }
  if(e.cd > 0) return;
  e.pat = ((e.pat || 0) + 1) % (phase2 ? 5 : 4);
  if(e.pat === 4){ // 필살기: 군주는 먹물 비, 여왕은 번짐 파도, 서예가는 일필휘지
    if(e.kind === 'scribe'){
      toast('일필휘지 · 빨간 획이 그어지기 전에 옆으로 비켜요', true); sfx('elite');
      const set = {n:9, hit:0, done:0}; for(let i = 0; i < 9; i++) bfx.push({stroke:true, t:-i * .42, warn:.8, max:1.5, w:30, aim:true, set, e});
      e.cd = 5.2;
    } else if(e.kind === 'queen'){
      toast('번짐 파도 · 물결의 빈틈으로 빠져나가요', true); sfx('elite');
      const g0 = Math.atan2(P.y - e.y, P.x - e.x) + rnd(-1.2, 1.2);
      sfx('wave'); for(let i = 0; i < 3; i++) bfx.push({wave:true, x:e.x, y:e.y, t:-.5 - i * 1.0, max:2.2, r0:e.r, r1:720, gap:g0 + i * 2.1, gw:.55, hit:false});
      e.cd = 4.6;
    } else {
      toast('먹물 비 · 빨간 원 밖으로 피해요', true); sfx('elite');
      for(let i = 0; i < 9; i++){ const lead = i * .28; bfx.push({drop:true, x:0, y:0, t:-lead, max:1.0, r:66, aim:true}); }
      e.cd = 4.2;
    }
    for(let i = 0; i < 2; i++) bfx.push({ring:true, x:e.x, y:e.y, t:-i * .15, max:.6, r:e.r * 3.5, col:'#E0352B', w:6});
    shake = Math.max(shake, .4); return;
  }
  const a0 = Math.random() * TAU;
  if(e.pat === 0){ // 사방 탄: 먼저 먹물을 모으는 고리
    e.st = 'charge'; e.cd = .7; bfx.push({gather:true, x:e.x, y:e.y, t:0, max:.7, r:e.r * 3.4, follow:e});
  } else if(e.pat === 1 && e.kind === 'scribe'){ // 서예가: 낙관 도장을 찍어 불러내요
    const n = phase2 ? 5 : 3; for(let i = 0; i < n; i++){ const a = i / n * TAU + rnd(0, 1); bfx.push({mark:true, x:e.x + Math.cos(a) * 120, y:e.y + Math.sin(a) * 120, t:0, max:.7, kind:'seal'}); }
    e.cd = 2.6;
  } else if(e.pat === 3 && e.kind === 'scribe'){ // 서예가: 붓 획 세 줄
    const n = phase2 ? 4 : 3; for(let i = 0; i < n; i++) bfx.push({stroke:true, t:-i * .55, warn:.9, max:1.6, w:28, aim:true, e});
    sfx('swing'); e.cd = 3.6;
  } else if(e.pat === 1){ // 소환
    const n = phase2 ? 14 : 9, kind = e.kind === 'queen' ? 'mist' : 'blot';
    for(let i = 0; i < n; i++){ const a = i / n * TAU; bfx.push({mark:true, x:e.x + Math.cos(a) * 90, y:e.y + Math.sin(a) * 90, t:0, max:.6, kind}); }
    e.cd = 2.5;
  } else if(e.pat === 2){ // 돌진 예고
    e.st = 'tele'; e.cd = .8; e.dx = dx / d; e.dy = dy / d; e.tx = dx / d; e.ty = dy / d;
  } else { // 소용돌이 탄
    let k = 0; const n = phase2 ? 36 : 24;
    const iv = setInterval(() => {
      if(!boss || boss !== e || state === 'end'){ clearInterval(iv); return; }
      if(state !== 'play') return;
      const a = k * .45 + a0; eshots.push({x:e.x, y:e.y, vx:Math.cos(a) * 200, vy:Math.sin(a) * 200, r:8, t:5, dmg:12});
      if(e.kind === 'queen') eshots.push({x:e.x, y:e.y, vx:Math.cos(a + Math.PI) * 200, vy:Math.sin(a + Math.PI) * 200, r:8, t:5, dmg:12});
      if(++k >= n) clearInterval(iv);
    }, 60);
    e.cd = 3.4;
  }
}

// 보스 연출: 먹물 웅덩이, 퍼지는 고리, 모이는 고리, 소환 표시, 하얀 번쩍임
function updateBossFx(dt){
  for(const f of bfx){ f.t += dt; if(f.follow){ f.x = f.follow.x; f.y = f.follow.y; }
    if(f.mark && f.t >= f.max && !f.done){ f.done = true; makeEnemy(f.kind, f.x, f.y); puff(f.x, f.y, '#111216', 6, 120); }
    if(f.drop){ if(f.aim && f.t >= 0){ f.aim = false; f.x = P.x + (P.vx || 0) * .35 + rnd(-30, 30); f.y = P.y + (P.vy || 0) * .35 + rnd(-30, 30); }
      if(f.t >= f.max && !f.done){ f.done = true; if(Math.hypot(P.x - f.x, P.y - f.y) < f.r + P.r * .5) hurtPlayer(20); puff(f.x, f.y, '#111216', 14, 260); addStain({x:f.x, y:f.y, r:f.r * .55, col:'#111216', boss:false}); shake = Math.max(shake, .3); sfx('stamp'); } }
    if(f.wave && f.t >= 0 && !f.hit){ const k = f.t / f.max, wr = f.r0 + (f.r1 - f.r0) * (1 - Math.pow(1 - k, 1.6)), d = Math.hypot(P.x - f.x, P.y - f.y);
      if(Math.abs(d - wr) < 16 + P.r){ let da = Math.atan2(P.y - f.y, P.x - f.x) - f.gap; da = Math.atan2(Math.sin(da), Math.cos(da)); if(Math.abs(da) > f.gw){ f.hit = true; hurtPlayer(18); } } }
    if(f.stroke) strokeFx(f);
  }
  bfx = bfx.filter(f => f.t < f.max);
}
// 서예가의 붓 획: 플레이어를 지나는 긴 띠를 예고하고, 예고가 끝나면 먹물 획이 그어져요
function segD(px, py, f){ const vx = f.x2 - f.x1, vy = f.y2 - f.y1, L = vx * vx + vy * vy || 1, k = clamp(((px - f.x1) * vx + (py - f.y1) * vy) / L, 0, 1); return Math.hypot(px - f.x1 - vx * k, py - f.y1 - vy * k); }
function strokeFx(f){
  if(f.aim && f.t >= 0){ f.aim = false; const a = rnd(0, Math.PI), cx = P.x + (P.vx || 0) * .25, cy = P.y + (P.vy || 0) * .25, L = 640;
    f.x1 = cx - Math.cos(a) * L; f.y1 = cy - Math.sin(a) * L; f.x2 = cx + Math.cos(a) * L; f.y2 = cy + Math.sin(a) * L; f.seed = Math.random() * 9; sfx('swing'); }
  if(!f.aim && f.t >= f.warn && !f.done){ f.done = true;
    const d = segD(P.x, P.y, f), hit = d < f.w + P.r * .5;
    if(hit){ hurtPlayer(18); if(f.set) f.set.hit++; }
    else if(d < f.w * 4){ save.stats.strokeDodge = (save.stats.strokeDodge || 0) + 1; if(save.stats.strokeDodge >= 30) grantAch('stroke30'); }
    if(f.set && ++f.set.done >= f.set.n && !f.set.hit && f.e && !f.e.dead && state === 'play'){ grantAch('flawless'); toast('일필휘지를 한 획도 안 맞고 넘겼어요', false); }
    for(const o of enemies) if(!o.boss && !o.dead && segD(o.x, o.y, f) < f.w) damage(o, 30, 0, 0, 'stroke'); // 획은 얼룩도 베어요
    for(let i = 0; i < 8; i++){ const k = Math.random(); puff(f.x1 + (f.x2 - f.x1) * k, f.y1 + (f.y2 - f.y1) * k, '#111216', 3, 160); }
    shake = Math.max(shake, .3); sfx('stamp'); }
}
function drawBossFx(){
  for(const f of bfx){ if(f.t < 0) continue; const k = f.t / f.max;
    if(f.pool){ const r = f.r * Math.min(1, k * 2.5) * (1 + Math.sin(f.t * 6) * .03); ctx.globalAlpha = k > .75 ? (1 - k) / .25 : .85; ctx.fillStyle = TH === 'night' ? '#2A1838' : '#111216'; ctx.strokeStyle = 'rgba(224,53,43,.7)'; ctx.lineWidth = 3;
      ctx.beginPath(); for(let i = 0; i <= 24; i++){ const a = i / 24 * TAU, rr = r * (1 + Math.sin(a * 5 + f.t * 3) * .08); i ? ctx.lineTo(f.x + Math.cos(a) * rr, f.y + Math.sin(a) * rr * .55) : ctx.moveTo(f.x + Math.cos(a) * rr, f.y + Math.sin(a) * rr * .55); } ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1; }
    else if(f.ring){ const e2 = 1 - Math.pow(1 - k, 2.2); ctx.globalAlpha = 1 - k; ctx.strokeStyle = f.col; ctx.lineWidth = (f.w || 5) * (1 - k * .6); ctx.beginPath(); ctx.arc(f.x, f.y, f.r * e2, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
    else if(f.gather){ const r = f.r * (1 - k * .65); ctx.strokeStyle = `rgba(17,18,22,${.3 + k * .6})`; ctx.lineWidth = 3 + k * 6; ctx.setLineDash([10, 8]); ctx.lineDashOffset = f.t * 60; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      for(let i = 0; i < 8; i++){ const a = i / 8 * TAU + f.t * 2, rr = r * 1.2; ctx.fillStyle = '#111216'; ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * rr, f.y + Math.sin(a) * rr, 4 + k * 3, 0, TAU); ctx.fill(); } }
    else if(f.mark){ ctx.strokeStyle = `rgba(224,53,43,${.4 + k * .5})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y, 16 * (1.4 - k * .4), 0, TAU); ctx.stroke(); ctx.fillStyle = `rgba(17,18,22,${k * .6})`; ctx.beginPath(); ctx.arc(f.x, f.y, 14 * k, 0, TAU); ctx.fill(); }
    else if(f.drop){ const ra = f.r * (f.aim ? 0 : 1); ctx.strokeStyle = `rgba(224,53,43,${.45 + k * .5})`; ctx.lineWidth = 3; ctx.setLineDash([12, 8]); ctx.lineDashOffset = -f.t * 40; ctx.beginPath(); ctx.arc(f.x, f.y, ra, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = `rgba(224,53,43,${.08 + k * .16})`; ctx.beginPath(); ctx.arc(f.x, f.y, ra * k, 0, TAU); ctx.fill();
      const fy = f.y - (1 - k) * 520, dr = 10 + k * 14; ctx.fillStyle = TH === 'night' ? '#3A2450' : '#111216'; ctx.beginPath(); ctx.moveTo(f.x, fy - dr * 2.2); ctx.quadraticCurveTo(f.x + dr, fy - dr * .2, f.x, fy + dr); ctx.quadraticCurveTo(f.x - dr, fy - dr * .2, f.x, fy - dr * 2.2); ctx.fill(); }
    else if(f.wave){ const wr = f.r0 + (f.r1 - f.r0) * (1 - Math.pow(1 - k, 1.6)); ctx.globalAlpha = Math.min(1, (1 - k) * 2.5); ctx.strokeStyle = TH === 'night' ? '#6FA8FF' : '#2F5B8F'; ctx.lineWidth = 22 * (1 - k * .5); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(f.x, f.y, wr, f.gap + f.gw, f.gap - f.gw + TAU); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(f.x, f.y, wr - 6, f.gap + f.gw, f.gap - f.gw + TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(52,199,89,.8)'; ctx.lineWidth = 3; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(f.x, f.y, wr, f.gap - f.gw * .8, f.gap + f.gw * .8); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; ctx.lineCap = 'butt'; }
    else if(f.stroke && !f.aim){ ctx.save(); ctx.lineCap = 'round';
      if(f.t < f.warn){ const q = f.t / f.warn; ctx.fillStyle = `rgba(224,53,43,${.06 + q * .14})`; ctx.strokeStyle = `rgba(224,53,43,${.5 + q * .45})`; ctx.lineWidth = 2.5; ctx.setLineDash([14, 9]); ctx.lineDashOffset = -f.t * 60;
        const an = Math.atan2(f.y2 - f.y1, f.x2 - f.x1), nx = -Math.sin(an) * f.w, ny = Math.cos(an) * f.w;
        ctx.beginPath(); ctx.moveTo(f.x1 + nx, f.y1 + ny); ctx.lineTo(f.x2 + nx, f.y2 + ny); ctx.lineTo(f.x2 - nx, f.y2 - ny); ctx.lineTo(f.x1 - nx, f.y1 - ny); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
        const hx = f.x1 + (f.x2 - f.x1) * q, hy = f.y1 + (f.y2 - f.y1) * q; ctx.strokeStyle = 'rgba(224,53,43,.9)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(f.x1, f.y1); ctx.lineTo(hx, hy); ctx.stroke(); }
      else { const q = (f.t - f.warn) / (f.max - f.warn), sweep = Math.min(1, q * 6), col = TH === 'night' ? '#B9A6FF' : '#111216';
        ctx.globalAlpha = q > .55 ? (1 - q) / .45 : 1; ctx.fillStyle = col;
        const an = Math.atan2(f.y2 - f.y1, f.x2 - f.x1), c = Math.cos(an), sn = Math.sin(an), L = Math.hypot(f.x2 - f.x1, f.y2 - f.y1) * sweep;
        ctx.translate(f.x1, f.y1); ctx.rotate(an); ctx.beginPath(); ctx.moveTo(0, 0);
        for(let i = 0; i <= 24; i++){ const k = i / 24, wv = f.w * (k < .08 ? k / .08 : k > .85 ? Math.max(.15, (1 - k) / .15) : 1) * (1 + Math.sin(k * 17 + f.seed) * .12); ctx.lineTo(L * k, -wv); }
        for(let i = 24; i >= 0; i--){ const k = i / 24, wv = f.w * (k < .08 ? k / .08 : k > .85 ? Math.max(.15, (1 - k) / .15) : 1) * (1 + Math.cos(k * 13 + f.seed) * .12); ctx.lineTo(L * k, wv * .9); }
        ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 2; for(const o of [-.45, .1, .5]){ ctx.beginPath(); ctx.moveTo(L * .1, f.w * o); ctx.lineTo(L * .8, f.w * o * .8); ctx.stroke(); } }
      ctx.restore(); ctx.globalAlpha = 1; }
    else if(f.flashW){ ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = (1 - k) * .7; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore(); }
  }
}
function updateProjectiles(dt){
  for(const b of bullets){
    if(b.homing){
      const tg = nearestEnemy(b.x, b.y, 260);
      if(tg){ const a = Math.atan2(b.vy, b.vx), ta = Math.atan2(tg.y - b.y, tg.x - b.x); let da = ((ta - a + Math.PI * 3) % TAU) - Math.PI; const na = a + clamp(da, -6 * dt, 6 * dt), s = Math.hypot(b.vx, b.vy); b.vx = Math.cos(na) * s; b.vy = Math.sin(na) * s; }
    }
    b.x += b.vx * dt; b.y += b.vy * dt; b.t -= dt;
    for(const e of enemies){
      if(e.dead || b.hitIds.includes(e.id)) continue;
      if((e.x - b.x) ** 2 + (e.y - b.y) ** 2 < (e.r + b.r) ** 2){
        damage(e, b.dmg, b.vx * .3, b.vy * .3, 'pen'); b.hitIds.push(e.id);
        if(b.pierce-- <= 0){ b.t = 0; break; }
      }
    }
  }
  bullets = bullets.filter(b => b.t > 0);
  for(const s of eshots){
    s.x += s.vx * dt; s.y += s.vy * dt; s.t -= dt;
    if(s.box){ const b = s.box; if((s.x < b.x0 && s.vx < 0) || (s.x > b.x1 && s.vx > 0)){ s.vx *= -1; s.bn--; } if((s.y < b.y0 && s.vy < 0) || (s.y > b.y1 && s.vy > 0)){ s.vy *= -1; s.bn--; } if(s.bn < 0) s.t = 0; }
    if((s.x - P.x) ** 2 + (s.y - P.y) ** 2 < (s.r + P.r - 3) ** 2){ s.t = 0; if(s.pin && P.inv <= 0){ s.pin.pHit = true; save.stats.pinHits = (save.stats.pinHits || 0) + 1; } if(s.kb && P.inv <= 0){ s.kb.kHit = true; save.stats.bouncerHits = (save.stats.bouncerHits || 0) + 1; } hurtPlayer(s.dmg); if(state !== 'play') return; }
  }
  if(P.bmCd > 0) P.bmCd -= dt;
  if(P.hgT > 0) P.hgT -= dt;
  if(P.quillT > 0) P.quillT -= dt;
  if(P.dewT > 0) P.dewT -= dt;
  if(P.crumpleT > 0) P.crumpleT -= dt;
  if(P.sachetT > 0) P.sachetT -= dt;
  if(P.envT > 0) P.envT -= dt;
  if(P.p.blotter){ P.blotCd = (P.blotCd || 0) - dt; if(P.blotCd <= 0){ const lv = P.p.blotter, R = blotR(); let n = 0;
    for(const s of eshots){ if(s.t > 0 && (s.x - P.x) ** 2 + (s.y - P.y) ** 2 < R * R){ s.t = 0; n++; parts.push({x:s.x, y:s.y, vx:(P.x - s.x) * 3, vy:(P.y - s.y) * 3, r:3, t:.3, col:'#C9B48A'}); } }
    if(n){ P.blotCd = BLOT_CD0 - lv * .6; P.hp = Math.min(P.maxHp, P.hp + n * (.6 + lv * .2)); bfx.push({ring:true, x:P.x, y:P.y, t:0, max:.35, r:R, col:'#B89A62', w:4}); texts.push({x:P.x, y:P.y - 34, v:'압지 흡수 ×' + n, t:.8});
      save.stats.blotShots = (save.stats.blotShots || 0) + n; if(save.stats.blotShots >= 100) grantAch('blot100'); if(n >= 6) grantAch('blotBig'); } } }
  eshots = eshots.filter(s => s.t > 0);
  // 붓
  for(const sw of swings){
    sw.t -= dt;
    const prog = 1 - sw.t / sw.max;
    for(const e of enemies){
      if(e.dead || sw.hit.has(e.id)) continue;
      const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy);
      if(d > sw.range + e.r) continue;
      if(!sw.full){ let da = Math.abs(((Math.atan2(dy, dx) - sw.a + Math.PI * 3) % TAU) - Math.PI); if(da > sw.arc / 2 * Math.min(1, prog * 1.6) + .2) continue; }
      sw.hit.add(e.id); damage(e, sw.dmg, dx / (d || 1) * 260, dy / (d || 1) * 260, 'brush');
    }
  }
  swings = swings.filter(s => s.t > 0);
  for(const b of beams) b.t -= dt;
  beams = beams.filter(b => b.t > 0);
  // 클립
  for(const c of clips){
    c.spin += dt * 18;
    if(c.out){ c.dist += c.spd * dt; if(c.curve) c.a += dt * 2.2; if(c.dist >= c.max) c.out = false; c.x = P.x + Math.cos(c.a) * c.dist; c.y = P.y + Math.sin(c.a) * c.dist; c.ox = c.x; c.oy = c.y; }
    else { const dx = P.x - c.x, dy = P.y - c.y, d = Math.hypot(dx, dy); if(d < 18){ c.done = true; continue; } c.x += dx / d * c.spd * 1.15 * dt; c.y += dy / d * c.spd * 1.15 * dt; }
    for(const e of enemies){
      if(e.dead) continue;
      const last = c.hit.get(e.id) || -9;
      if(time - last < .35) continue;
      if((e.x - c.x) ** 2 + (e.y - c.y) ** 2 < (e.r + 11) ** 2){ c.hit.set(e.id, time); damage(e, c.dmg, 0, 0, 'clip'); }
    }
  }
  clips = clips.filter(c => !c.done);
  // 종이비행기
  const ptaken = new Set();
  for(const q of planes){
    q.t -= dt; q.wob += dt;
    let tg = null; if(q.crane){ let bd = 380 * 380; for(const e of enemies){ if(e.dead || ptaken.has(e.id)) continue; const d = (e.x - q.x) ** 2 + (e.y - q.y) ** 2; if(d < bd){ bd = d; tg = e; } } if(tg) ptaken.add(tg.id); } else tg = nearestEnemy(q.x, q.y, 300); let ta = q.a;
    if(tg) ta = Math.atan2(tg.y - q.y, tg.x - q.x); else if(q.crane){ ta = Math.atan2(P.y + Math.sin(q.wob) * 90 - q.y, P.x + Math.cos(q.wob) * 90 - q.x); }
    let da = Math.atan2(Math.sin(ta - q.a), Math.cos(ta - q.a)); q.a += clamp(da, -(q.crane ? 4.2 : 2.6) * dt, (q.crane ? 4.2 : 2.6) * dt);
    q.x += Math.cos(q.a) * q.spd * dt; q.y += Math.sin(q.a) * q.spd * dt;
    if(q.crane && Math.hypot(q.x - P.x, q.y - P.y) > 520){ q.x = P.x; q.y = P.y; }
    for(const e of enemies){ if(e.dead) continue; const last = q.hit.get(e.id) || -9; if(time - last < .45) continue;
      if((e.x - q.x) ** 2 + (e.y - q.y) ** 2 < (e.r + 10) ** 2){ q.hit.set(e.id, time); damage(e, q.dmg, Math.cos(q.a) * 120, Math.sin(q.a) * 120, 'plane'); save.stats.planeHits = (save.stats.planeHits || 0) + 1; if(save.stats.planeHits >= 500) grantAch('plane500'); } }
    if(Math.random() < dt * 14) parts.push({x:q.x, y:q.y, vx:0, vy:0, r:rnd(1.5, 2.5), t:.35, col:q.crane ? 'rgba(224,53,43,.5)' : 'rgba(120,130,150,.45)'});
  }
  planes = planes.filter(q => q.t > 0);
  // 효과 (도장, 물결, 웅덩이, 파편)
  for(const p of parts){
    p.t -= dt;
    if(p.stamp){
      p.fall -= dt;
      if(p.fall <= 0 && !p.done){
        p.done = true; p.t = Math.min(p.t, .6); if(save.set.shake) shake = Math.max(shake, .16); sfx('stamp'); hitstop = Math.max(hitstop, .025);
        for(let i = 0; i < 14; i++){ const a = Math.random() * TAU, sp = rnd(120, 340); parts.push({x:p.x + Math.cos(a) * p.r * .3, y:p.y + Math.sin(a) * p.r * .3, vx:Math.cos(a) * sp, vy:Math.sin(a) * sp, r:rnd(2, 5), t:rnd(.25, .5), col:TH === 'night' ? '#FF5A6E' : '#D81E3A'}); }
        for(const e of enemies){ const d = Math.hypot(e.x - p.x, e.y - p.y); if(d < p.r + e.r) damage(e, p.dmg, (e.x - p.x) / (d || 1) * 240, (e.y - p.y) / (d || 1) * 240, 'stamp'); }
        if(p.pool) pools.push({x:p.x, y:p.y, r:p.r * .8, t:2.4, tick:0});
      }
    } else if(p.wave){
      p.r += dt * 400;
      for(const e of enemies){
        if(e.dead || p.hit.has(e.id)) continue;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if(d < p.r + e.r && d > p.r - 30){ p.hit.add(e.id); damage(e, p.dmg, (e.x - p.x) / (d || 1) * 340, (e.y - p.y) / (d || 1) * 340, 'wave'); }
      }
      if(p.pull) for(const g of gems){ if(Math.hypot(g.x - p.x, g.y - p.y) < p.r) g.pull = true; }
      if(p.r >= p.max) p.t = 0;
    } else if(p.ring){ p.r += dt * 700; }
    else if(p.flash || p.ghost || p.bolt){ }
    else if(p.star){ p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .97; p.vy *= .97; p.vy -= 20 * dt; p.rot = (p.rot || 0) + p.spin * dt; }
    else if(p.petal){ p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .985; p.vy *= .985; p.rot = (p.rot || 0) + p.spin * dt; }
    else { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .9; p.vy *= .9; }
  }
  parts = parts.filter(p => p.t > 0);
  for(const pl of pools){
    pl.t -= dt; pl.tick -= dt;
    if(pl.tick <= 0){ pl.tick = .3; for(const e of enemies){ if(Math.hypot(e.x - pl.x, e.y - pl.y) < pl.r + e.r){ damage(e, pl.dmg || 8, 0, 0, pl.trail ? 'trail' : pl.ink ? 'bottle' : 'pool'); if(pl.slow) e.wet = Math.max(e.wet || 0, .6); if(pl.trail){ save.stats.trailHits = (save.stats.trailHits || 0) + 1; if(save.stats.trailHits >= 300) grantAch('trail300'); } } } }
  }
  pools = pools.filter(p => p.t > 0);
  for(const g of goo) g.t -= dt; goo = goo.filter(g => g.t > 0);
  for(const tx of texts){ tx.t -= dt; tx.y -= dt * 34; }
  texts = texts.filter(tx => tx.t > 0);
  for(const f of flowers){ if(f.g < 1 && f.life > .5) f.g = Math.min(1, f.g + dt * 2.5); if(f.life !== undefined){ f.life -= dt; if(f.life < .5) f.g = Math.max(0, f.life / .5); if(f.life <= 0){ sparkleOut(f); f.gone = true; } } }
  if(flowers.some(f => f.gone)) flowers = flowers.filter(f => !f.gone);
}

function updatePickups(dt){
  for(const g of gems){
    const dx = P.x - g.x, dy = P.y - g.y, d = Math.hypot(dx, dy);
    g.age = (g.age || 0) + dt;
    if(!g.pull && g.age > 4 && d < 520 && !g.heal && !g.bomb){ const s = Math.min(160, 40 + (g.age - 4) * 40); g.x += dx / (d || 1) * s * dt; g.y += dy / (d || 1) * s * dt; }
    if(g.pull || d < P.magnet){ g.pull = true; const s = Math.max(300, 700 - d); g.x += dx / (d || 1) * s * dt; g.y += dy / (d || 1) * s * dt; }
    if(d < P.r + 8){
      g.got = true;
      if(g.heal){ P.hp = Math.min(P.maxHp, P.hp + 30); toast('체력을 회복했어요'); sfx('pickup'); }
      else if(g.mag){ for(const o of gems) o.pull = true; toast('조각을 모두 끌어와요'); sfx('pickup'); }
      else if(g.bomb){
        sfx('bigkill'); shake = Math.max(shake, .5); parts.push({ring:true, x:P.x, y:P.y, r:20, max:600, t:.5, col:'#007AFF'});
        for(const e of enemies) if(!e.boss && !e.elite && Math.hypot(e.x - P.x, e.y - P.y) < 600) damage(e, 9999);
        toast('먹지 폭탄이 터졌어요');
      }
      else { P.xp += g.v * P.xpMul; sfx('pick'); if(P.p && P.p.palette) palFill(g.v); if(P.p && P.p.dew){ if(!(P.dewT > 0)) save.stats.dewDrops = (save.stats.dewDrops || 0) + 1; P.dewT = DEW_T; } }
    }
  }
  gems = gems.filter(g => !g.got);
  if(gems.length > 380){
    gems.sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y));
    const extra = gems.splice(280).filter(g => g.v); let sum = 0; for(const g of extra) sum += g.v;
    if(sum) gems.push({x:extra[0].x, y:extra[0].y, v:sum, big:true});
  }
  for(const c of chests){
    c.t += dt;
    if(Math.hypot(c.x - P.x, c.y - P.y) < P.r + 22){ c.got = true; openChest(c.big); break; }
  }
  chests = chests.filter(c => !c.got);
}

/* ───────── 레벨업 / 상자 ───────── */
function options(n){
  const pool = [];
  const wCount = Object.keys(P.w).length, pCount = Object.keys(P.p).length;
  for(const k in WEAPONS){
    if(P.evo[k]) continue;
    if(P.w[k]){ if(P.w[k] < MAX_W) pool.push({type:'w', k, wgt:3}); }
    else if(wCount < SLOTS_W) pool.push({type:'w', k, wgt:P.lv <= 6 ? 3 : 1.6, isNew:true});
  }
  for(const k in PASSIVES){
    if(P.p[k]){ if(P.p[k] < MAX_P) pool.push({type:'p', k, wgt:2}); }
    else if(pCount < SLOTS_P) pool.push({type:'p', k, wgt:1.6, isNew:true});
  }
  // 진화 짝이 맞는 패시브에 가중치
  for(const o of pool){ if(o.type === 'p'){ for(const w in P.w) if(WEAPONS[w].pair === o.k && !P.evo[w]) o.wgt += 1.5; } }
  const out = [];
  while(out.length < n && pool.length){
    const tot = pool.reduce((s, o) => s + o.wgt, 0); let r = Math.random() * tot, i = 0;
    for(; i < pool.length; i++){ r -= pool[i].wgt; if(r <= 0) break; }
    out.push(pool.splice(Math.min(i, pool.length - 1), 1)[0]);
  }
  return out;
}
function optCard(o, onPick){
  const isW = o.type === 'w', def = isW ? WEAPONS[o.k] : PASSIVES[o.k], cur = isW ? (P.w[o.k] || 0) : (P.p[o.k] || 0), nl = cur + 1, max = isW ? MAX_W : MAX_P;
  const b = document.createElement('button');
  b.className = 'card' + (isW ? '' : ' passive');
  const descTxt = isW ? def.desc[nl - 1] : def.desc;
  let pair = '';
  if(isW) pair = ` · 진화 짝: ${PASSIVES[def.pair].name}`;
  else { const w = Object.keys(WEAPONS).find(w => WEAPONS[w].pair === o.k); if(w) pair = ` · ${WEAPONS[w].name} 진화 짝`; }
  b.innerHTML = `<div class="ic">${svg(o.k)}</div><div style="flex:1;min-width:0"><b>${def.name}${cur ? `<em>Lv ${nl}</em>` : '<em>새로 얻기</em>'}</b><span>${descTxt}${pair}</span>
    <div class="pips">${Array.from({length:max}, (_, i) => `<i class="${i < cur ? 'on' : i === cur ? 'new' : ''}"></i>`).join('')}</div></div>`;
  b.onclick = () => onPick(o);
  return b;
}
function applyOpt(o){
  if(o.type === 'w') P.w[o.k] = (P.w[o.k] || 0) + 1; else P.p[o.k] = (P.p[o.k] || 0) + 1;
  recalc(); renderSlots();
}
function openLevel(){
  const opts = options(P.lv % 5 === 0 ? 4 : 3);
  if(!opts.length){ P.hp = Math.min(P.maxHp, P.hp + 25); save.ink += 2; return; }
  state = 'level'; stick.on = false; sfx('level');
  parts.push({ring:true, x:P.x, y:P.y, r:16, max:120, t:.4, col:'#007AFF'});
  $('lvEyebrow').textContent = '레벨 ' + P.lv + (opts.length === 4 ? ' · 보너스 선택지' : '');
  const box = $('cards'); box.innerHTML = '';
  opts.forEach(o => box.appendChild(optCard(o, o => { applyOpt(o); sfx('ui'); closeScreen('scrLevel'); state = 'play'; last = performance.now(); })));
  $('rerollBtn').hidden = rerolls <= 0;
  $('rerollBtn').textContent = `다시 고르기 (${rerolls}번 남음)`;
  showScreen('scrLevel', true);
  setTimeout(() => { const f = box.firstChild; if(f) f.focus({preventScroll:true}); }, 60);
}
$('rerollBtn').onclick = () => {
  if(rerolls <= 0) return; rerolls--; sfx('ui');
  const opts = options(3), box = $('cards'); box.innerHTML = '';
  opts.forEach(o => box.appendChild(optCard(o, o => { applyOpt(o); closeScreen('scrLevel'); state = 'play'; last = performance.now(); })));
  $('rerollBtn').hidden = rerolls <= 0; $('rerollBtn').textContent = `다시 고르기 (${rerolls}번 남음)`;
};
function openChest(big){
  state = 'chest'; stick.on = false; run.chestsOpened++; save.stats.chests = (save.stats.chests || 0) + 1; if(save.stats.chests >= 20) grantAch('chest20');
  sfx('chest'); vibrate([20, 30, 20]);
  const box = $('chestCards'); box.innerHTML = '';
  $('chestArt').innerHTML = svg('chest');
  // 진화 가능?
  const evoK = Object.keys(P.w).find(k => !P.evo[k] && P.w[k] >= MAX_W && P.p[WEAPONS[k].pair]);
  if(evoK){
    P.evo[evoK] = true; run.evolved++; save.stats.evolves++; if(evoK === 'rain') grantAch('storm'); if(evoK === 'tape') grantAch('maze'); if(evoK === 'plane') grantAch('crane'); if(evoK === 'bottle') grantAch('lake'); if(evoK === 'compass') grantAch('circle'); if(evoK === 'staple') grantAch('stapleEvo'); if(evoK === 'ruler') grantAch('rulerEvo');
    sfx('evo'); shake = Math.max(shake, .4);
    $('chestEyebrow').textContent = '무기 진화';
    $('chestTitle').textContent = WEAPONS[evoK].evo;
    const c = document.createElement('div'); c.className = 'card evo';
    c.innerHTML = `<div class="ic">${svg(evoK)}</div><div><b>${WEAPONS[evoK].name} → ${WEAPONS[evoK].evo}</b><span>${WEAPONS[evoK].evoDesc}</span></div>`;
    box.appendChild(c);
    grantAch('evolve'); if(run.evolved >= 3) grantAch('evolve3');
  } else {
    const n = big ? 5 : (Math.random() < .12 + P.luck * .08 ? 3 : 1);
    $('chestEyebrow').textContent = big ? '군주의 보물' : n > 1 ? '행운의 상자' : '보물 상자';
    $('chestTitle').textContent = n > 1 ? `능력 ${n}개가 올랐어요` : '능력이 올랐어요';
    let got = 0;
    for(let i = 0; i < n; i++){
      const owned = [...Object.keys(P.w).filter(k => P.w[k] < MAX_W && !P.evo[k]).map(k => ({type:'w', k})), ...Object.keys(P.p).filter(k => P.p[k] < MAX_P).map(k => ({type:'p', k}))];
      const o = owned.length ? pick(owned) : options(1)[0];
      if(!o) break;
      applyOpt(o); got++;
      const def = o.type === 'w' ? WEAPONS[o.k] : PASSIVES[o.k], lv = o.type === 'w' ? P.w[o.k] : P.p[o.k];
      const c = document.createElement('div'); c.className = 'card' + (o.type === 'p' ? ' passive' : '');
      c.innerHTML = `<div class="ic">${svg(o.k)}</div><div><b>${def.name}<em>Lv ${lv}</em></b><span>${o.type === 'w' ? def.desc[lv - 1] : def.desc}</span></div>`;
      box.appendChild(c);
    }
    if(!got){ const bonus = 30; save.ink += bonus; $('chestTitle').textContent = `잉크 방울 ${bonus}개를 얻었어요`; }
  }
  renderSlots();
  showScreen('scrChest', true);
}
$('chestOk').onclick = () => { closeScreen('scrChest'); if(state === 'chest'){ state = 'play'; last = performance.now(); } };

/* ───────── 그리기 ───────── */
function blobPath(x, y, r, wob, seed, n){
  n = n || 10;
  ctx.beginPath();
  for(let i = 0; i <= n; i++){
    const a = i / n * TAU;
    const rr = r * (1 + Math.sin(a * 3 + wob + seed) * .08 + Math.cos(a * 2 - wob * .7 + seed) * .06);
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
}
/* ───────── 그림 캐시: 종이 질감, 수채 번짐 얼룩, 잉크 자국, 반짝이는 조각 ───────── */
const ARTC = {};
function mkCanvas(w, h){ const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return [c, c.getContext('2d')]; }
function hexRGB(h){ const n = parseInt(h.slice(1, 7), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
function mixHex(h, to, k){ const a = hexRGB(h), b = hexRGB(to); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`; }
// 종이: 섬유 결 + 미세한 얼룩, 반복 무늬
function paperPattern(bg){
  const key = 'paper' + bg; if(ARTC[key]) return ARTC[key];
  const S = 320, [c, g] = mkCanvas(S, S); g.fillStyle = bg; g.fillRect(0, 0, S, S);
  let s = 9; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for(let i = 0; i < 900; i++){ const v = r() < .5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${.018 + r() * .025})`; g.fillRect(r() * S, r() * S, 1 + r() * 1.5, 1 + r() * 1.5); }
  g.lineWidth = .7; for(let i = 0; i < 70; i++){ g.strokeStyle = `rgba(120,110,95,${.035 + r() * .04})`; const x = r() * S, y = r() * S, a = r() * TAU, l = 6 + r() * 16; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + .6) * l * .5, y + Math.sin(a + .6) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for(let i = 0; i < 7; i++){ const x = r() * S, y = r() * S, rr = 30 + r() * 60; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(150,130,100,${.025 + r() * .02})`); gr.addColorStop(1, 'rgba(150,130,100,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  return ARTC[key] = ctx.createPattern(c, 'repeat');
}
function blobOn(g, x, y, r, seed, n, amp){ g.beginPath(); for(let i = 0; i <= n; i++){ const a = i / n * TAU; const rr = r * (1 + Math.sin(a * 3 + seed) * amp + Math.cos(a * 5 - seed * 1.3) * amp * .5); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); }
// 얼룩 몸: 바깥 번짐 → 몸 → 가장자리 진한 테(수채 고임) → 안쪽 알갱이 → 윤기
function inkSprite(col, r, v, white){
  const rb = Math.max(4, Math.round(r / 2) * 2), key = `ink${col}|${rb}|${v}|${white ? 1 : 0}`; if(ARTC[key]) return ARTC[key];
  const K = 2, pad = rb * .55 + 6, S = (rb + pad) * 2 * K, [c, g] = mkCanvas(S, S); g.scale(K, K); const o = rb + pad, seed = v * 2.3 + 1;
  let s = v * 977 + rb; const rn = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  g.fillStyle = mixHex(col, '#FFFFFF', .35); g.globalAlpha = .22; blobOn(g, o, o, rb * 1.16, seed + 1, 22, .07); g.fill();
  for(let i = 0; i < 4 + rb / 6; i++){ const a = rn() * TAU, d = rb * (1.15 + rn() * .4); g.beginPath(); g.arc(o + Math.cos(a) * d, o + Math.sin(a) * d, 1 + rn() * rb * .1, 0, TAU); g.globalAlpha = .55; g.fillStyle = col; g.fill(); }
  g.globalAlpha = 1; blobOn(g, o, o, rb, seed, 26, .06); const gr = g.createRadialGradient(o - rb * .35, o - rb * .4, rb * .1, o, o, rb * 1.05); gr.addColorStop(0, mixHex(col, '#FFFFFF', .22)); gr.addColorStop(.7, col); gr.addColorStop(1, mixHex(col, '#000000', .35)); g.fillStyle = gr; g.fill();
  g.save(); g.clip(); for(let i = 0; i < rb * 1.2; i++){ g.fillStyle = `rgba(255,255,255,${.03 + rn() * .05})`; g.beginPath(); g.arc(o + (rn() - .5) * rb * 1.8, o + (rn() - .5) * rb * 1.8, .6 + rn() * 1.6, 0, TAU); g.fill(); }
  g.lineWidth = Math.max(1.5, rb * .14); g.strokeStyle = 'rgba(0,0,0,.35)'; blobOn(g, o, o, rb, seed, 26, .06); g.stroke(); g.restore();
  g.fillStyle = 'rgba(255,255,255,.32)'; g.beginPath(); g.ellipse(o - rb * .38, o - rb * .45, rb * .32, rb * .17, -.55, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(o - rb * .5, o - rb * .52, Math.max(1, rb * .07), 0, TAU); g.fill();
  if(white){ g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(0, 0, S, S); }
  return ARTC[key] = {c, o, K};
}
// 얼룩이 지워진 자리의 잉크 자국
function stainSprite(col, r, v){
  const rb = Math.max(6, Math.round(r / 4) * 4), key = `st${col}|${rb}|${v}`; if(ARTC[key]) return ARTC[key];
  const K = 1.5, S = rb * 3.2 * K, [c, g] = mkCanvas(S, S); g.scale(K, K); const o = rb * 1.6;
  let s = v * 131 + rb; const rn = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  g.fillStyle = col; g.globalAlpha = .5; blobOn(g, o, o, rb * .8, v + 3, 24, .14); g.fill();
  g.globalAlpha = .35; g.lineWidth = 2; g.strokeStyle = col; g.stroke();
  for(let i = 0; i < 7; i++){ const a = rn() * TAU, d = rb * (.9 + rn() * .6), rr = 1 + rn() * rb * .14; g.globalAlpha = .45; g.beginPath(); g.arc(o + Math.cos(a) * d, o + Math.sin(a) * d, rr, 0, TAU); g.fill(); g.globalAlpha = .25; g.lineWidth = rr * .8; g.beginPath(); g.moveTo(o + Math.cos(a) * rb * .7, o + Math.sin(a) * rb * .7); g.lineTo(o + Math.cos(a) * d, o + Math.sin(a) * d); g.stroke(); }
  return ARTC[key] = {c, o, K};
}
// 밤: 검은 안개 몸 + 제 색 테두리 빛
function mistSprite(col, r, v, white){
  const rb = Math.max(4, Math.round(r / 2) * 2), key = `mist${col}|${rb}|${v}|${white ? 1 : 0}`; if(ARTC[key]) return ARTC[key];
  const K = 2, pad = rb * .9 + 8, S = (rb + pad) * 2 * K, [c, g] = mkCanvas(S, S); g.scale(K, K); const o = rb + pad, seed = v * 2.3 + 1;
  let s = v * 613 + rb; const rn = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const [cr, cg, cb] = hexRGB(col.length === 7 ? col : '#6A7CFF'), tint = (cr + cg + cb) < 200 ? [120, 130, 255] : [cr, cg, cb];
  const gl = g.createRadialGradient(o, o, rb * .6, o, o, rb * 1.75); gl.addColorStop(0, `rgba(${tint},.6)`); gl.addColorStop(.4, `rgba(${tint},.22)`); gl.addColorStop(1, `rgba(${tint},0)`); g.fillStyle = gl; g.fillRect(0, 0, S, S);
  for(let i = 0; i < 9; i++){ const a = rn() * TAU, d = rb * (.25 + rn() * .55), rr = rb * (.45 + rn() * .4), x = o + Math.cos(a) * d, y = o + Math.sin(a) * d; const w = g.createRadialGradient(x, y, 0, x, y, rr); w.addColorStop(0, 'rgba(4,5,10,.55)'); w.addColorStop(1, 'rgba(4,5,10,0)'); g.fillStyle = w; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  blobOn(g, o, o, rb * .92, seed, 26, .09); const body = g.createRadialGradient(o - rb * .2, o - rb * .3, rb * .1, o, o, rb); body.addColorStop(0, '#1C1F2C'); body.addColorStop(1, '#05060A'); g.fillStyle = body; g.fill();
  g.lineWidth = Math.max(1.5, rb * .09); g.strokeStyle = `rgba(${tint},.8)`; g.stroke();
  for(let i = 0; i < 5; i++){ const a = rn() * TAU; g.strokeStyle = 'rgba(8,9,16,.7)'; g.lineWidth = 1 + rn() * rb * .12; g.lineCap = 'round'; g.beginPath(); g.moveTo(o + Math.cos(a) * rb * .8, o + Math.sin(a) * rb * .8); g.quadraticCurveTo(o + Math.cos(a + .5) * rb * 1.2, o + Math.sin(a + .5) * rb * 1.2, o + Math.cos(a + .2) * rb * (1.35 + rn() * .3), o + Math.sin(a + .2) * rb * (1.35 + rn() * .3)); g.stroke(); }
  if(white){ g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(0, 0, S, S); }
  return ARTC[key] = {c, o, K};
}
function glowSprite(col, r){
  const key = `glow${col}|${r}`; if(ARTC[key]) return ARTC[key];
  const K = 1, S = r * 2, [c, g] = mkCanvas(S, S); const [cr, cg, cb] = hexRGB(col);
  const gr = g.createRadialGradient(r, r, 0, r, r, r); gr.addColorStop(0, `rgba(${cr},${cg},${cb},.55)`); gr.addColorStop(.35, `rgba(${cr},${cg},${cb},.18)`); gr.addColorStop(1, `rgba(${cr},${cg},${cb},0)`); g.fillStyle = gr; g.fillRect(0, 0, S, S);
  return ARTC[key] = {c, o:r, K};
}
function enemySprite(col, r, v, white){ return TH === 'night' ? mistSprite(col, r, v, white) : TH === 'sumi' ? inkSprite(col === '#FF3B30' || col === '#E0352B' ? '#8E1B1B' : '#1E1E22', r, v, white) : inkSprite(col, r, v, white); }
function gemSprite(big){
  const key = 'gem' + (big ? 1 : 0); if(ARTC[key]) return ARTC[key];
  const s = big ? 6.5 : 4.2, K = 3, S = 32 * K, [c, g] = mkCanvas(S, S); g.scale(K, K); const o = 16;
  const gl = g.createRadialGradient(o, o, 0, o, o, 14); gl.addColorStop(0, 'rgba(0,122,255,.35)'); gl.addColorStop(1, 'rgba(0,122,255,0)'); g.fillStyle = gl; g.fillRect(0, 0, 32, 32);
  g.beginPath(); g.moveTo(o, o - s * 1.25); g.quadraticCurveTo(o + s * .95, o, o, o + s); g.quadraticCurveTo(o - s * .95, o, o, o - s * 1.25); g.closePath();
  const gr = g.createLinearGradient(o - s, o - s, o + s, o + s); gr.addColorStop(0, big ? '#3D8BFF' : '#5AA2FF'); gr.addColorStop(1, big ? '#003E8A' : '#0058BA'); g.fillStyle = gr; g.fill();
  g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(o - s * .25, o - s * .2, s * .18, s * .32, .4, 0, TAU); g.fill();
  return ARTC[key] = {c, o, K};
}
function blit(sp, x, y, sx, sy, rot){ const w = sp.c.width / sp.K, h = sp.c.height / sp.K; if(rot || sx !== 1 || sy !== 1){ ctx.save(); ctx.translate(x, y); if(rot) ctx.rotate(rot); ctx.scale(sx, sy); ctx.drawImage(sp.c, -sp.o, -sp.o, w, h); ctx.restore(); } else ctx.drawImage(sp.c, x - sp.o, y - sp.o, w, h); }
let stains = [];
let splats = []; // 쓰러진 적: 납작하게 퍼지며 사라지는 먹물
function addStain(e){ if(!e) return; stains.push({x:e.x, y:e.y, r:e.r * (e.boss ? 1.1 : 1.35), col:e.col, v:Math.floor(Math.random() * 3), a:Math.random() * TAU, t:e.boss ? 60 : 22}); if(stains.length > 90) stains.shift(); }
function drawGround(x0, y0, vw, vh){
  ctx.fillStyle = paperPattern(bgOf(ST)); ctx.fillRect(x0 - 2, y0 - 2, vw + 4, vh + 4);
  const NT = TH === 'night';
  if(ST.grid === 'dots'){
    ctx.fillStyle = NT ? 'rgba(150,170,255,.09)' : 'rgba(112,115,124,.15)';
    const gs = 40;
    for(let gx = Math.floor(x0 / gs) * gs; gx < x0 + vw + gs; gx += gs) for(let gy = Math.floor(y0 / gs) * gs; gy < y0 + vh + gs; gy += gs) ctx.fillRect(gx - 1.2, gy - 1.2, 2.4, 2.4);
    ctx.strokeStyle = NT ? 'rgba(150,170,255,.05)' : 'rgba(112,115,124,.07)'; ctx.lineWidth = 1; ctx.beginPath();
    for(let gx = Math.floor(x0 / 240) * 240; gx < x0 + vw + 240; gx += 240){ ctx.moveTo(gx, y0); ctx.lineTo(gx, y0 + vh); }
    for(let gy = Math.floor(y0 / 240) * 240; gy < y0 + vh + 240; gy += 240){ ctx.moveTo(x0, gy); ctx.lineTo(x0 + vw, gy); }
    ctx.stroke();
  } else if(ST.grid === 'news'){
    // 신문 기사 칸과 글줄
    const cw = 220, ch = 300;
    for(let gx = Math.floor(x0 / cw) * cw; gx < x0 + vw + cw; gx += cw) for(let gy = Math.floor(y0 / ch) * ch; gy < y0 + vh + ch; gy += ch){
      const h = Math.abs(Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453) % 1;
      ctx.fillStyle = NT ? 'rgba(200,190,255,.07)' : 'rgba(60,50,40,.10)'; ctx.fillRect(gx + 14, gy + 16, cw * (.5 + h * .35), 9);
      ctx.fillStyle = NT ? 'rgba(200,190,255,.035)' : 'rgba(60,50,40,.055)';
      for(let i = 0; i < 12; i++) ctx.fillRect(gx + 14, gy + 40 + i * 18, cw - 28 - ((i * 37 + h * 100) % 40), 4);
      ctx.fillStyle = NT ? 'rgba(200,190,255,.05)' : 'rgba(60,50,40,.08)'; ctx.fillRect(gx + cw - 1, gy, 1, ch);
    }
  } else if(ST.grid === 'hanji'){
    // 한지 섬유와 흐린 붓글씨 획
    const cs = 300;
    for(let gx = Math.floor(x0 / cs) * cs; gx < x0 + vw + cs; gx += cs) for(let gy = Math.floor(y0 / cs) * cs; gy < y0 + vh + cs; gy += cs){
      const h = Math.abs(Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453) % 1, h2 = (h * 7.31) % 1, h3 = (h * 13.7) % 1;
      ctx.strokeStyle = NT ? 'rgba(220,210,255,.05)' : 'rgba(120,100,70,.10)'; ctx.lineWidth = 1;
      for(let i = 0; i < 14; i++){ const a = (h + i * .37) * TAU, fx = gx + ((h * 977 + i * 53) % cs), fy = gy + ((h2 * 613 + i * 71) % cs); ctx.beginPath(); ctx.moveTo(fx, fy); ctx.quadraticCurveTo(fx + Math.cos(a) * 9, fy + Math.sin(a + 1) * 9, fx + Math.cos(a) * 18, fy + Math.sin(a) * 18); ctx.stroke(); }
      if(h3 < .55){ const bx = gx + 40 + h * 140, by = gy + 50 + h2 * 140, ang = (h3 - .3) * 2.2, L = 90 + h * 80;
        ctx.save(); ctx.translate(bx, by); ctx.rotate(ang); ctx.fillStyle = NT ? 'rgba(200,190,255,.06)' : 'rgba(30,30,40,.07)';
        ctx.beginPath(); ctx.moveTo(0, -6); ctx.bezierCurveTo(L * .3, -14, L * .7, -10, L, -2); ctx.bezierCurveTo(L * .7, 6, L * .3, 8, 0, 9); ctx.quadraticCurveTo(-12, 2, 0, -6); ctx.fill();
        if(h2 > .5){ ctx.beginPath(); ctx.moveTo(L * .45, -8); ctx.bezierCurveTo(L * .5, 30, L * .42, 70, L * .3, 96); ctx.lineTo(L * .36, 98); ctx.bezierCurveTo(L * .56, 70, L * .6, 30, L * .55, -8); ctx.fill(); }
        ctx.restore(); }
      if(h2 > .82){ const sx = gx + cs - 70, sy = gy + cs - 70; ctx.strokeStyle = NT ? 'rgba(255,90,90,.22)' : 'rgba(200,40,35,.32)'; ctx.lineWidth = 2.5; ctx.strokeRect(sx, sy, 26, 26); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx + 7, sy + 6); ctx.lineTo(sx + 7, sy + 20); ctx.moveTo(sx + 13, sy + 6); ctx.lineTo(sx + 19, sy + 6); ctx.lineTo(sx + 19, sy + 13); ctx.lineTo(sx + 13, sy + 13); ctx.moveTo(sx + 13, sy + 20); ctx.lineTo(sx + 19, sy + 20); ctx.stroke(); }
    }
  } else {
    // 수채화 얼룩
    const cs = 260;
    for(let gx = Math.floor(x0 / cs) * cs; gx < x0 + vw + cs; gx += cs) for(let gy = Math.floor(y0 / cs) * cs; gy < y0 + vh + cs; gy += cs){
      const h = Math.abs(Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453) % 1, h2 = (h * 7.31) % 1;
      ctx.fillStyle = NT ? (h > .5 ? 'rgba(90,120,255,.07)' : 'rgba(80,220,220,.06)') : h > .5 ? 'rgba(105,165,255,.10)' : 'rgba(127,224,224,.10)';
      ctx.beginPath(); ctx.ellipse(gx + h * cs, gy + h2 * cs, 60 + h * 70, 40 + h2 * 50, h * 3, 0, TAU); ctx.fill();
    }
  }
}
function flowerSprite(col, petals){
  const key = `fl${col}|${petals}`; if(ARTC[key]) return ARTC[key];
  const K = 3, R = 12, S = R * 2 * K, [c, g] = mkCanvas(S, S); g.scale(K, K); const o = R;
  for(let i = 0; i < petals; i++){ const a = -Math.PI / 2 + i / petals * TAU, px = o + Math.cos(a) * 5, py = o + Math.sin(a) * 5;
    const gr = g.createRadialGradient(o, o, 1, px, py, 6); gr.addColorStop(0, mixHex(col, '#FFFFFF', .45)); gr.addColorStop(1, col); g.fillStyle = gr;
    g.beginPath(); g.ellipse(px, py, 4.8, 3.1, a, 0, TAU); g.fill(); g.strokeStyle = mixHex(col, '#000000', .25); g.lineWidth = .5; g.stroke(); }
  g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(o, o, 2.6, 0, TAU); g.fill(); g.fillStyle = '#FFC21A'; g.beginPath(); g.arc(o, o, 1.6, 0, TAU); g.fill();
  return ARTC[key] = {c, o:R, K};
}
// 정원에 사는 작은 생물: 종이학·종이 뭉치와 비둘기·잠자리, 꽃을 찾아오는 나비, 밤엔 반딧불
let critters = [];
function drawCritters(x0, y0, vw, vh){
  const dt = 1 / 60, sid = ST ? ST.id : 0, night = TH === 'night', ink = TH === 'sumi' ? '#2B2D33' : null;
  const want = {crane:sid === 0 || sid === 3 ? 3 : 0, ball:sid === 1 ? 2 : 0, pigeon:sid === 1 ? 2 : 0, fly:sid === 2 ? 3 : 0, bfly:Math.min(5, Math.floor(flowers.length / 6)), fire:night ? 10 : 0};
  const have = {}; for(const c of critters) have[c.k] = (have[c.k] || 0) + 1;
  // 금빛 나비: 가끔 나타나 플레이어를 피해 날아요. 닿으면 큰 보상
  if(state === 'play' && time > 40 && !have.gold && !(ST && ST.boss && boss) && Math.random() < dt / 55){
    const a = Math.random() * TAU; critters.push({k:'gold', t:0, ph:Math.random() * 9, x:P.x + Math.cos(a) * 260, y:P.y + Math.sin(a) * 260, vx:0, vy:0, life:9});
    if(!save.stats.goldSeen){ save.stats.goldSeen = 1; toast('✨ 금빛 나비! 도망가기 전에 닿아 보세요'); } else toast('✨ 금빛 나비가 나타났어요');
  }
  for(const k in want) if((have[k] || 0) < want[k] && Math.random() < .02){
    const side = Math.random() < .5 ? -1 : 1, c = {k, t:0, ph:Math.random() * 9};
    if(k === 'crane' || k === 'ball'){ c.x = side < 0 ? x0 - 40 : x0 + vw + 40; c.y = y0 + vh * (k === 'ball' ? .55 + Math.random() * .4 : .1 + Math.random() * .5); c.vx = -side * (k === 'crane' ? 55 : 70); c.vy = k === 'crane' ? -6 : 0; }
    else { c.x = x0 + Math.random() * vw; c.y = y0 + Math.random() * vh; c.vx = 0; c.vy = 0; }
    if(k === 'bfly' && flowers.length){ const f = flowers[Math.floor(Math.random() * flowers.length)]; c.x = f.x + rnd(-120, 120); c.y = f.y - 160; c.tg = f; c.col = (ST.flowers || ['#FF9F6B'])[Math.floor(Math.random() * 4) % (ST.flowers || [1]).length]; }
    critters.push(c);
  }
  for(const c of critters){
    c.t += dt;
    if(c.k === 'bfly'){ if(!c.tg || !flowers.includes(c.tg)){ c.tg = flowers.length ? flowers[Math.floor(Math.random() * flowers.length)] : null; if(!c.tg){ c.dead = true; continue; } }
      const dx = c.tg.x - c.x, dy = c.tg.y - 10 - c.y, d = Math.hypot(dx, dy) || 1; if(d > 14){ c.vx += dx / d * 140 * dt; c.vy += dy / d * 140 * dt; } else if(Math.random() < .01) c.tg = null;
      c.vx *= .96; c.vy *= .96; c.vx += Math.sin(c.t * 7 + c.ph) * 8; c.vy += Math.cos(c.t * 5 + c.ph) * 8; }
    else if(c.k === 'gold'){ if(state === 'play') c.life -= dt; const dx = c.x - P.x, dy = c.y - P.y, d = Math.hypot(dx, dy) || 1;
      if(state === 'play' && d < 34){ catchGold(c); c.dead = true; continue; }
      if(c.life <= 0){ c.vy -= 220 * dt; c.vx *= .98; if(c.life < -2.5) c.dead = true; }
      else { const flee = d < 200 ? 330 : 60; c.vx += dx / d * flee * dt + Math.sin(c.t * 3 + c.ph) * 30 * dt * 10; c.vy += dy / d * flee * dt + Math.cos(c.t * 2.3 + c.ph) * 30 * dt * 10;
        if(d > 340){ c.vx -= dx / d * 200 * dt; c.vy -= dy / d * 200 * dt; } // 너무 멀어지면 되돌아와요
        const sp = Math.hypot(c.vx, c.vy), mx = (P.speed || 200) * .82; if(sp > mx){ c.vx *= mx / sp; c.vy *= mx / sp; } }
      if(c.life > 0){ c.x += c.vx * dt; c.y += c.vy * dt; ctx.save(); ctx.translate(c.x, c.y); ctx.globalCompositeOperation = 'lighter'; const gs = glowSprite('#FFD45C', 30); ctx.globalAlpha = .55 + Math.sin(c.t * 6) * .2; ctx.drawImage(gs.c, -36, -36, 72, 72); ctx.restore();
        if(Math.random() < .3) parts.push({x:c.x + rnd(-6, 6), y:c.y + rnd(-6, 6), vx:rnd(-20, 20), vy:rnd(10, 40), t:.6, col:'#FFD45C', r:2}); c.x -= c.vx * dt; c.y -= c.vy * dt; } }
    else if(c.k === 'fire'){ c.vx = Math.sin(c.t * .7 + c.ph) * 18; c.vy = Math.cos(c.t * .5 + c.ph * 1.3) * 14; }
    else if(c.k === 'fly'){ if(Math.random() < .02){ c.vx = rnd(-160, 160); c.vy = rnd(-100, 100); } c.vx *= .97; c.vy *= .97; }
    else if(c.k === 'pigeon'){ if(Math.hypot(P.x - c.x, P.y - c.y) < 90 && !c.fly){ c.fly = 1; c.vx = (c.x - P.x) * 3; c.vy = -160; } if(c.fly){ c.vy -= 30 * dt; } else if(Math.random() < .02){ c.hop = .25; c.vx = rnd(-40, 40); } if(c.hop > 0){ c.hop -= dt; } else if(!c.fly){ c.vx = 0; } }
    c.x += c.vx * dt; c.y += c.vy * dt;
    if(c.x < x0 - 200 || c.x > x0 + vw + 200 || c.y < y0 - 200 || c.y > y0 + vh + 200) c.dead = true;
    if(c.x < x0 - 30 || c.x > x0 + vw + 30 || c.y < y0 - 30 || c.y > y0 + vh + 30) continue;
    ctx.save(); ctx.translate(c.x, c.y); if(c.k !== 'fire') ctx.scale(1.5, 1.5);
    if(c.k === 'crane'){ const f = Math.sin(c.t * 6 + c.ph); ctx.scale(c.vx > 0 ? 1 : -1, 1); ctx.fillStyle = ink || (night ? 'rgba(230,236,255,.85)' : '#FFFFFF'); ctx.strokeStyle = 'rgba(40,40,60,.35)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(12, -2); ctx.lineTo(16, -8); ctx.lineTo(14, 1); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-2, -1); ctx.lineTo(-8, -14 * f); ctx.lineTo(4, -1); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else if(c.k === 'ball'){ ctx.rotate(c.t * (c.vx > 0 ? 4 : -4)); ctx.fillStyle = ink || '#EDE6D6'; ctx.strokeStyle = 'rgba(60,50,40,.4)'; ctx.lineWidth = 1; ctx.beginPath(); for(let i = 0; i < 9; i++){ const a = i / 9 * TAU, r = 9 + (i % 2) * 3; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-5, -2); ctx.lineTo(4, 3); ctx.moveTo(-2, 5); ctx.lineTo(3, -5); ctx.stroke(); }
    else if(c.k === 'pigeon'){ const peck = !c.fly && Math.sin(c.t * 5 + c.ph) > .8 ? 3 : 0, flap = c.fly ? Math.sin(c.t * 20) * 8 : 0; ctx.scale(c.vx > 0 ? -1 : 1, 1); ctx.fillStyle = ink || '#8E93A3';
      ctx.beginPath(); ctx.ellipse(0, 0, 9, 6, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(-8, -5 + peck, 4, 0, TAU); ctx.fill(); ctx.fillStyle = '#E79A3B'; ctx.fillRect(-13, -5 + peck, 3, 1.5);
      ctx.fillStyle = ink || '#6E7384'; ctx.beginPath(); ctx.ellipse(2, -2 - flap, 6, 3, -.3, 0, TAU); ctx.fill(); }
    else if(c.k === 'fly'){ const f = Math.abs(Math.sin(c.t * 30)); ctx.rotate(Math.atan2(c.vy, c.vx)); ctx.fillStyle = ink || '#3D7BD9'; ctx.fillRect(-10, -1.2, 16, 2.4); ctx.fillStyle = `rgba(200,230,255,${.5 + f * .3})`; for(const sg of [-1, 1]){ ctx.beginPath(); ctx.ellipse(0, sg * 5 * f, 7, 2.5, 0, 0, TAU); ctx.fill(); } }
    else if(c.k === 'bfly'){ const f = .25 + Math.abs(Math.sin(c.t * 14 + c.ph)) * .75; ctx.fillStyle = ink || c.col || '#FF9F6B'; ctx.globalAlpha = .9;
      for(const sg of [-1, 1]){ ctx.beginPath(); ctx.ellipse(sg * 5 * f, -2, 6 * f, 7, sg * .4, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(sg * 3.5 * f, 4, 3.5 * f, 4, sg * .3, 0, TAU); ctx.fill(); }
      ctx.fillStyle = 'rgba(40,40,50,.8)'; ctx.fillRect(-.8, -5, 1.6, 10); }
    else if(c.k === 'gold'){ const f = .25 + Math.abs(Math.sin(c.t * 16 + c.ph)) * .75; ctx.scale(1.4, 1.4);
      for(const sg of [-1, 1]){ const gr = ctx.createLinearGradient(0, -8, sg * 10, 6); gr.addColorStop(0, '#FFF3B0'); gr.addColorStop(1, '#F2A900'); ctx.fillStyle = gr;
        ctx.beginPath(); ctx.ellipse(sg * 5 * f, -2, 6.5 * f, 7.5, sg * .4, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(sg * 3.5 * f, 4.5, 3.8 * f, 4.2, sg * .3, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(150,90,0,.6)'; ctx.lineWidth = .6; ctx.stroke(); }
      ctx.fillStyle = '#5A3A00'; ctx.fillRect(-.9, -5.5, 1.8, 11);
      if(c.life < 3 && c.life > 0){ ctx.globalAlpha = .5 + .5 * Math.sin(c.t * 18); } }
    else if(c.k === 'fire'){ const tw = .4 + .6 * Math.abs(Math.sin(c.t * 2 + c.ph)); ctx.globalCompositeOperation = 'lighter'; const gs = glowSprite('#D8FF8A', 16); ctx.globalAlpha = tw * .8; ctx.drawImage(gs.c, -12, -12, 24, 24); ctx.globalAlpha = tw; ctx.fillStyle = '#F4FFD0'; ctx.beginPath(); ctx.arc(0, 0, 1.8, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  if(critters.some(c => c.dead)) critters = critters.filter(c => !c.dead);
}
function catchGold(c){
  for(let i = 0; i < 14; i++) gems.push({x:c.x + rnd(-50, 50), y:c.y + rnd(-50, 50), v:4, big:true});
  P.hp = Math.min(P.maxHp, P.hp + 15); save.ink += 3;
  for(let i = 0; i < 26; i++){ const a = Math.random() * TAU, v = rnd(60, 220); parts.push({x:c.x, y:c.y, vx:Math.cos(a) * v, vy:Math.sin(a) * v, t:.8, col:i % 2 ? '#FFD45C' : '#FFF3B0', r:3}); }
  save.stats.goldBfly = (save.stats.goldBfly || 0) + 1; if(save.stats.goldBfly >= 5) grantAch('gold5');
  toast('✨ 금빛 나비를 잡았어요! 먹물 +3, 체력 +15'); sfx('pickup');
}
function drawFlower(f){
  const s = f.s * f.g; if(s < .3) return;
  if(TH === 'night'){ ctx.globalCompositeOperation = 'lighter'; const gs = glowSprite(f.c, 32); ctx.globalAlpha = .5 + Math.sin(time * 2 + f.x) * .15; ctx.drawImage(gs.c, f.x - s * 3.2, f.y - s * 3.2, s * 6.4, s * 6.4); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  const sp = flowerSprite(f.c, f.petals), k = s / 5; // 꽃잎 길이 5 = s
  ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.drawImage(sp.c, -12 * k, -12 * k, 24 * k, 24 * k); ctx.restore();
}
function drawStamp(p){
  const R = p.r, seal = TH === 'night' ? '#FF4D63' : '#D81E3A';
  if(!p.done){
    const k = Math.max(0, p.fall / p.fall0), land = 1 - k; // 0: 높이, 1: 닿음
    // 바닥 그림자: 가까워질수록 진하고 작아져요
    ctx.fillStyle = `rgba(10,10,20,${.12 + land * .28})`; ctx.beginPath(); ctx.ellipse(p.x, p.y, R * (.95 - land * .3), R * (.6 - land * .2), 0, 0, TAU); ctx.fill();
    // 겨냥 모서리
    ctx.strokeStyle = `rgba(216,30,58,${.45 + land * .45})`; ctx.lineWidth = 3; ctx.lineCap = 'round'; const q = R * .78, m = R * .28, rot = (1 - land) * .6;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(rot); for(let i = 0; i < 4; i++){ ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(q - m, -q); ctx.lineTo(q, -q); ctx.lineTo(q, -q + m); ctx.stroke(); } ctx.restore(); ctx.lineCap = 'butt';
    // 입체 도장: 위에 있을수록 크고 위쪽에
    const h = k * 150, sc = 1 + k * .35, bw = R * .62 * sc, bh = R * .24 * sc, x = p.x, y = p.y - h - bh * .2;
    const side = ctx.createLinearGradient(x - bw, 0, x + bw, 0); side.addColorStop(0, '#5A2E1A'); side.addColorStop(.5, '#8A4A2A'); side.addColorStop(1, '#4A2414');
    ctx.fillStyle = side; ctx.fillRect(x - bw, y - bh, bw * 2, bh * 1.3);              // 몸통 옆면
    ctx.fillStyle = seal; ctx.fillRect(x - bw, y + bh * .3, bw * 2, bh * .35);          // 인주 묻은 바닥
    ctx.fillStyle = '#A9643A'; ctx.beginPath(); ctx.ellipse(x, y - bh, bw, bh * .55, 0, 0, TAU); ctx.fill(); // 윗면
    const hg = ctx.createLinearGradient(x - bw * .3, 0, x + bw * .3, 0); hg.addColorStop(0, '#3E1F12'); hg.addColorStop(.45, '#7A4126'); hg.addColorStop(1, '#2E160C');
    ctx.fillStyle = hg; ctx.fillRect(x - bw * .22, y - bh - bh * 2.6, bw * .44, bh * 2.6); // 손잡이
    ctx.fillStyle = '#8C4E2E'; ctx.beginPath(); ctx.ellipse(x, y - bh - bh * 2.6, bw * .36, bh * .5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(x - bw * .9, y - bh * .9, bw * .25, bh * 1.1);
  } else {
    // 찍힌 자국: 붉은 네모 인장 + 퍼지는 충격
    const a = Math.max(0, p.t / .6) * .8, grow = 1 + (1 - a) * .08, s2 = R * .62 * grow;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(-.06); ctx.globalAlpha = Math.min(1, a * 1.4);
    ctx.fillStyle = seal; ctx.fillRect(-s2, -s2, s2 * 2, s2 * 2);
    ctx.fillStyle = TH === 'night' ? '#140A12' : '#FFF4F0'; ctx.fillRect(-s2 * .82, -s2 * .82, s2 * 1.64, s2 * 1.64);
    ctx.fillStyle = seal; ctx.font = `800 ${s2 * 1.25}px Pretendard Variable, Pretendard, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('印', 0, s2 * .06);
    ctx.restore(); ctx.globalAlpha = 1; ctx.textBaseline = 'alphabetic';
    const sh = 1 - a; ctx.strokeStyle = `rgba(216,30,58,${a * .7})`; ctx.lineWidth = 4 * a + 1; ctx.beginPath(); ctx.arc(p.x, p.y, R * (.9 + sh * .6), 0, TAU); ctx.stroke();
  }
}
function drawStar(x, y, r, rot){ ctx.beginPath(); for(let i = 0; i < 8; i++){ const a = rot + i * Math.PI / 4, rr = i % 2 ? r * .38 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
function drawSpirit(x, y, r, color, face, t, kind, scale){
  // 정령: 둥근 몸 + 눈 + 캐릭터별 소품
  ctx.save(); ctx.translate(x, y); if(scale) ctx.scale(scale, scale);
  ctx.fillStyle = color + '22'; ctx.beginPath(); ctx.arc(0, 0, r + 8 + Math.sin(t * 4) * 2, 0, TAU); ctx.fill();
  const bob = Math.sin(t * 6) * 1.2;
  ctx.fillStyle = 'rgba(40,30,20,.12)'; ctx.beginPath(); ctx.ellipse(r * .1, r * .95, r * .85, r * .26, 0, 0, TAU); ctx.fill();
  { const gr = ctx.createRadialGradient(-r * .35, -r * .4 + bob, r * .1, 0, bob, r * 1.05); gr.addColorStop(0, mixHex(color.slice(0, 7), '#FFFFFF', .35)); gr.addColorStop(.65, color); gr.addColorStop(1, mixHex(color.slice(0, 7), '#000000', .25)); ctx.fillStyle = gr; }
  ctx.beginPath(); ctx.ellipse(0, bob, r, r * .96, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = mixHex(color.slice(0, 7), '#000000', .35); ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(-r * .35, -r * .42 + bob, r * .33, r * .19, -.5, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(-r * .5, -r * .5 + bob, r * .08, 0, TAU); ctx.fill();
  const fx = Math.cos(face), fy = Math.sin(face);
  for(const s of [-1, 1]){
    const ex = fx * r * .3 - fy * s * r * .32, ey = fy * r * .3 + fx * s * r * .32 + bob;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey, r * .25, 0, TAU); ctx.fill();
    ctx.fillStyle = '#171719'; ctx.beginPath(); ctx.arc(ex + fx * r * .08, ey + fy * r * .08, r * .12, 0, TAU); ctx.fill();
  }
  // 소품
  ctx.strokeStyle = '#171719'; ctx.fillStyle = '#171719'; ctx.lineWidth = 2;
  if(kind === 'blue'){ ctx.beginPath(); ctx.moveTo(0, -r + bob); ctx.lineTo(-3, -r - 9 + bob); ctx.lineTo(3, -r - 9 + bob); ctx.closePath(); ctx.fill(); }
  else if(kind === 'eraser'){ ctx.fillStyle = '#fff'; ctx.fillRect(-r * .55, -r - 6 + bob, r * 1.1, 7); ctx.strokeStyle = color; ctx.strokeRect(-r * .55, -r - 6 + bob, r * 1.1, 7); }
  else if(kind === 'brush'){ ctx.beginPath(); ctx.moveTo(-2, -r + bob); ctx.quadraticCurveTo(-8, -r - 10 + bob, 2, -r - 14 + bob); ctx.quadraticCurveTo(4, -r - 6 + bob, 2, -r + bob); ctx.fill(); }
  else if(kind === 'cloud'){ ctx.fillStyle = '#C9CBEA'; for(const [ox, oy, rr] of [[-5, -r - 4, 5], [1, -r - 8, 6.5], [7, -r - 4, 5]]){ ctx.beginPath(); ctx.arc(ox, oy + bob, rr, 0, TAU); ctx.fill(); } ctx.strokeStyle = '#5E5CE6'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-3, -r + 2 + bob); ctx.lineTo(-4, -r + 6 + bob); ctx.moveTo(4, -r + 2 + bob); ctx.lineTo(3, -r + 6 + bob); ctx.stroke(); }
  else if(kind === 'marker'){ ctx.fillStyle = '#FFE066'; ctx.fillRect(-4, -r - 10 + bob, 8, 10); ctx.fillStyle = '#171719'; ctx.fillRect(-4, -r - 12 + bob, 8, 3); }
  ctx.restore();
}

let flash = 0;
const camY = () => state === 'menu' ? H * .3 : H / 2;
function draw(){
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = bgOf(ST); ctx.fillRect(0, 0, W, H);
  if(!P) return;
  const sk = save.set.shake ? shake : 0;
  const sx = sk > 0 ? rnd(-1, 1) * sk * 14 : 0, sy = sk > 0 ? rnd(-1, 1) * sk * 14 : 0;
  ctx.setTransform(DPR * zoom, 0, 0, DPR * zoom, DPR * (W / 2 - P.x * zoom + sx), DPR * (camY() - P.y * zoom + sy));
  const vw = W / zoom, vh = H / zoom, x0 = P.x - vw / 2, y0 = P.y - camY() / zoom;
  const vis = (x, y, m) => x > x0 - m && x < x0 + vw + m && y > y0 - m && y < y0 + vh + m;
  drawGround(x0, y0, vw, vh);
  // 지운 얼룩이 남긴 자국 (천천히 옅어져요)
  for(const st of stains){ st.t -= 1 / 60; if(!vis(st.x, st.y, st.r * 2)) continue; ctx.globalAlpha = Math.min(.55, st.t / 8) * (st.col === '#2B2D33' || st.col === '#46474C' ? .6 : .75); if(TH === 'night'){ ctx.globalAlpha *= .35; ctx.globalCompositeOperation = 'lighter'; blit(glowSprite(st.col.length === 7 && st.col !== '#2B2D33' && st.col !== '#46474C' ? st.col : '#6A7CFF', 48), st.x, st.y, st.r / 30, st.r / 30, 0); ctx.globalCompositeOperation = 'source-over'; } else blit(stainSprite(TH === 'sumi' ? '#1E1E22' : st.col, st.r, st.v), st.x, st.y, 1, 1, st.a); }
  ctx.globalAlpha = 1; if(stains.length && stains[0].t <= 0) stains = stains.filter(s => s.t > 0);
  // 정령이 지나간 붓 자국
  if(P.p && P.p.palette){ const k = Math.min(1, (P.pal || 0) / palNeed()); ctx.save(); ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.globalAlpha = .85; ctx.strokeStyle = 'rgba(0,0,0,.08)'; ctx.beginPath(); ctx.arc(P.x, P.y, 30, 0, TAU); ctx.stroke(); for(let i = 0; i < 6; i++){ const a0 = -Math.PI / 2 + i / 6 * TAU * k, a1 = -Math.PI / 2 + (i + 1) / 6 * TAU * k; ctx.strokeStyle = PAL_COL[i]; ctx.beginPath(); ctx.arc(P.x, P.y, 30, a0, a1); ctx.stroke(); } ctx.restore(); }
  if(starchOn()){ ctx.save(); ctx.strokeStyle = TH === 'night' ? 'rgba(255,255,255,.35)' : 'rgba(150,170,200,.45)'; ctx.lineWidth = 1.5; const rr = P.r + 9; ctx.beginPath(); for(let i = 0; i < 4; i++){ const a = time * 1.2 + i * TAU / 4; ctx.moveTo(P.x + Math.cos(a) * rr, P.y + Math.sin(a) * rr); ctx.arc(P.x, P.y, rr, a, a + .7); } ctx.stroke(); ctx.restore(); }
  if(P.p && P.p.tally){ ctx.save(); ctx.strokeStyle = TH === 'night' ? 'rgba(255,200,120,.75)' : 'rgba(200,60,40,.7)'; ctx.lineWidth = 2; ctx.lineCap = 'round'; const n = P.tallyN || 0, bx = P.x - 8, by = P.y - P.r - 22, segs = [[0, 0, 16, 0], [8, 0, 8, 16], [8, 8, 14, 8], [3, 7, 3, 16], [-1, 16, 17, 16]];
    for(let i = 0; i < n; i++){ const q = segs[i]; ctx.beginPath(); ctx.moveTo(bx + q[0], by + q[1]); ctx.lineTo(bx + q[2], by + q[3]); ctx.stroke(); } ctx.restore(); }
  if(P.p && P.p.pencase){ const n = pencaseN(); ctx.save(); const cols = ['#E03131', '#1971C2', '#2F9E44', '#F08C00', '#7048E8', '#0C8599', '#C2255C', '#495057']; for(let i = 0; i < n; i++){ const x = P.x - (n - 1) * 3.5 + i * 7, y = P.y + P.r + 12; ctx.fillStyle = cols[i % cols.length]; ctx.globalAlpha = n >= PCASE_FULL ? .85 : .55; ctx.fillRect(x - 1.5, y - 5, 3, 9); ctx.beginPath(); ctx.moveTo(x - 1.5, y + 4); ctx.lineTo(x + 1.5, y + 4); ctx.lineTo(x, y + 7); ctx.fill(); } ctx.restore(); }
  if(P.p && P.p.shears){ ctx.save(); ctx.strokeStyle = '#2F9E44'; ctx.lineWidth = 2; for(const e of enemies){ if(e.dead || !shearsOn(e)) continue; const k = 1 - (time - e.born) / SHEAR_T, x = e.x, y = e.y - e.r - 8; ctx.globalAlpha = .35 + .5 * k; ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.lineTo(x, y - 3); ctx.stroke(); ctx.fillStyle = '#69DB7C'; ctx.beginPath(); ctx.ellipse(x - 3, y - 3, 3, 1.6, -.5, 0, TAU); ctx.ellipse(x + 3, y - 4, 3, 1.6, .5, 0, TAU); ctx.fill(); } ctx.restore(); }
  if(P.p && P.p.thimble){ ctx.save(); ctx.strokeStyle = TH === 'night' ? 'rgba(206,212,218,.28)' : 'rgba(134,142,150,.3)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 9]); ctx.lineDashOffset = -time * 12; ctx.beginPath(); ctx.arc(P.x, P.y, THIM_R, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); }
  if(envOn()){ ctx.save(); const ex = P.x + Math.cos(time * 2.2) * 30, ey = P.y - 30 + Math.sin(time * 4.4) * 5; ctx.globalAlpha = Math.min(1, P.envT) * .9; ctx.translate(ex, ey); ctx.rotate(Math.sin(time * 3) * .25); ctx.fillStyle = '#FFF8E7'; ctx.strokeStyle = '#E8590C'; ctx.lineWidth = 1.6; ctx.fillRect(-8, -5.5, 16, 11); ctx.strokeRect(-8, -5.5, 16, 11); ctx.beginPath(); ctx.moveTo(-8, -5.5); ctx.lineTo(0, 1); ctx.lineTo(8, -5.5); ctx.stroke(); ctx.fillStyle = '#E03131'; ctx.beginPath(); ctx.arc(0, 1, 2, 0, TAU); ctx.fill(); ctx.restore(); }
  if(sachetOn()){ ctx.save(); for(let i = 0; i < 6; i++){ const a = time * 1.6 + i / 6 * TAU, rr = 26 + Math.sin(time * 4 + i) * 4; ctx.globalAlpha = Math.min(1, P.sachetT) * .7; ctx.fillStyle = i % 2 ? '#FF9EDB' : '#FFD23F'; ctx.beginPath(); ctx.arc(P.x + Math.cos(a) * rr, P.y + Math.sin(a) * rr - 4, 2.6, 0, TAU); ctx.fill(); } ctx.restore(); }
  if(P.p && P.p.lotus && lotusN() > 0){ ctx.save(); const n = lotusN(); for(let i = 0; i < n; i++){ const a = time * .6 + i / LOTUS_MAX * TAU; ctx.save(); ctx.translate(P.x + Math.cos(a) * 24, P.y + Math.sin(a) * 12 + 10); ctx.rotate(a + Math.PI / 2); ctx.globalAlpha = .85; ctx.fillStyle = n >= LOTUS_MAX ? '#FF7EB6' : '#FFB3D1'; ctx.beginPath(); ctx.ellipse(0, 0, 5, 2.4, 0, 0, TAU); ctx.fill(); ctx.restore(); } ctx.restore(); }
  if(P.p && P.p.sketch && sketchN() > 0){ ctx.save(); const n = sketchN(); ctx.globalAlpha = .8; ctx.fillStyle = TH === 'night' ? '#D0BFFF' : '#5F3DC4'; ctx.font = '700 10px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('📓 ' + n + (n >= SKETCH_MAX ? '★' : '종'), P.x, P.y + (P.p.diary ? 42 : 30)); ctx.restore(); }
  if(P.p && P.p.diary && diaryN() > 0){ ctx.save(); const n = diaryN(); ctx.globalAlpha = .8; ctx.fillStyle = TH === 'night' ? '#FFE9A8' : '#8A5A00'; ctx.font = '700 10px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('일기 ' + n + (n >= DIARY_MAX ? '★' : '장'), P.x, P.y + 30); ctx.restore(); }
  if(matchOn()){ ctx.save(); const fx0 = P.x + P.r * .9, fy0 = P.y - P.r - 6, fl = 1 + .15 * Math.sin(time * 18); ctx.fillStyle = '#8B5A2B'; ctx.fillRect(fx0 - 1.5, fy0, 3, 12); ctx.fillStyle = '#FF922B'; ctx.beginPath(); ctx.ellipse(fx0, fy0 - 4 * fl, 4, 7 * fl, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#FFE066'; ctx.beginPath(); ctx.ellipse(fx0, fy0 - 2 * fl, 2, 3.5 * fl, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  if(P.p && P.p.net){ ctx.save(); ctx.strokeStyle = TH === 'night' ? '#C5F6FA' : '#1098AD'; ctx.lineWidth = 1.6; ctx.globalAlpha = .7; for(const e of enemies){ if(e.dead || !netOn(e) || Math.hypot(e.x - P.x, e.y - P.y) > 700) continue; const a = Math.atan2(e.y - P.y, e.x - P.x), nx = e.x + Math.cos(a) * (e.r + 10), ny = e.y + Math.sin(a) * (e.r + 10); ctx.beginPath(); ctx.arc(nx, ny, 7, 0, TAU); ctx.moveTo(nx - 5, ny - 5); ctx.lineTo(nx + 5, ny + 5); ctx.moveTo(nx + 5, ny - 5); ctx.lineTo(nx - 5, ny + 5); ctx.stroke(); } ctx.restore(); }
  if(P.p && P.p.inkstone){ const ik = inkstoneK(); ctx.save(); const bx = P.x - P.r - 20, by = P.y + P.r - 4; ctx.globalAlpha = .9; ctx.fillStyle = TH === 'night' ? '#495057' : '#343A40'; ctx.beginPath(); ctx.roundRect(bx - 8, by - 6, 16, 12, 3); ctx.fill(); ctx.fillStyle = ik >= 1 ? '#212529' : '#868E96'; ctx.beginPath(); ctx.ellipse(bx, by - 1, 5, 2.4 * Math.max(.15, ik), 0, 0, TAU); ctx.fill(); if(ik >= 1){ ctx.strokeStyle = TH === 'night' ? '#DEE2E6' : '#FFFFFF'; ctx.globalAlpha = .5 + .3 * Math.sin(time * 4); ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(bx, by - 1, 6.5, 3.4, 0, 0, TAU); ctx.stroke(); } ctx.restore(); }
  if(anchorOn()){ ctx.save(); const ax = P.x, ay = P.y + P.r + 14; ctx.globalAlpha = .85; ctx.strokeStyle = TH === 'night' ? '#A5D8FF' : '#1864AB'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(ax, ay - 9, 2.6, 0, TAU); ctx.moveTo(ax, ay - 6.4); ctx.lineTo(ax, ay + 6); ctx.moveTo(ax - 5, ay - 3); ctx.lineTo(ax + 5, ay - 3); ctx.moveTo(ax - 8, ay + 1); ctx.quadraticCurveTo(ax - 7, ay + 7, ax, ay + 6); ctx.quadraticCurveTo(ax + 7, ay + 7, ax + 8, ay + 1); ctx.stroke(); ctx.globalAlpha = .25 + .1 * Math.sin(time * 3); ctx.beginPath(); ctx.ellipse(ax, ay + 7, 16, 5, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
  if(kiteOn()){ ctx.save(); const sw = Math.sin(time * 3) * 6, kx = P.x - Math.cos(P.face) * 46 + sw, ky = P.y - Math.sin(P.face) * 46 - 40; ctx.globalAlpha = .85; ctx.strokeStyle = TH === 'night' ? '#DEE2E6' : '#495057'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(P.x, P.y); ctx.quadraticCurveTo((P.x + kx) / 2 - sw, (P.y + ky) / 2 + 12, kx, ky + 9); ctx.stroke(); ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#E03131'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.rect(kx - 8, ky - 9, 16, 18); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(kx, ky, 3.5, 0, TAU); ctx.strokeStyle = '#1C7ED6'; ctx.stroke(); ctx.restore(); }
  if(P.p && P.p.doormat){ ctx.save(); ctx.fillStyle = TH === 'night' ? '#E9C46A' : '#B5835A'; ctx.globalAlpha = .55; for(const e of enemies){ if(e.dead || !doormatOn(e) || Math.hypot(e.x - P.x, e.y - P.y) > 700) continue; const a = Math.atan2(P.y - e.y, P.x - e.x); ctx.save(); ctx.translate(e.x + Math.cos(a) * (e.r + 8), e.y + Math.sin(a) * (e.r + 8)); ctx.rotate(a); ctx.fillRect(-4, -8, 8, 16); ctx.restore(); } ctx.restore(); }
  if(P.p && P.p.easel){ ctx.save(); ctx.strokeStyle = TH === 'night' ? '#FFD8A8' : '#A0662E'; ctx.lineWidth = 1.6; ctx.globalAlpha = .7; for(const e of enemies){ if(e.dead || !easelOn(e) || Math.hypot(e.x - P.x, e.y - P.y) > 700) continue; const bx = e.x, by = e.y + e.r + 3; ctx.beginPath(); ctx.moveTo(bx - 6, by + 9); ctx.lineTo(bx, by); ctx.lineTo(bx + 6, by + 9); ctx.moveTo(bx, by); ctx.lineTo(bx, by + 9); ctx.stroke(); } ctx.restore(); }
  if(P.p && P.p.doll){ const k = P.maxHp > 0 ? Math.max(0, P.hp / P.maxHp) : 1, x = P.x - 26, y = P.y - 30, c = TH === 'night' ? '#FFC9C9' : '#C92A2A'; ctx.save(); ctx.globalAlpha = .85; ctx.strokeStyle = c; ctx.fillStyle = TH === 'night' ? '#FFF5F5' : '#FFFFFF'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, y - 7, 3.2, 0, TAU); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 3); ctx.moveTo(x - 5, y - 1 - (1 - k) * 3); ctx.lineTo(x + 5, y - 1 - (1 - k) * 3); ctx.moveTo(x, y + 3); ctx.lineTo(x - 3, y + 8); ctx.moveTo(x, y + 3); ctx.lineTo(x + 3, y + 8); ctx.stroke();
    ctx.globalAlpha = .5; ctx.fillStyle = c; ctx.fillRect(x - 6, y + 10, 12 * k, 2); ctx.restore(); }
  if(P.p && P.p.label && P.lastKind){ const x = P.x, y = P.y + 30, c = (ENEMY[P.lastKind] && ENEMY[P.lastKind].col) || '#495057', f = P.lblFlash > time - .5 ? 1 + (P.lblFlash - time + .5) * .6 : 1; ctx.save(); ctx.globalAlpha = .85; ctx.translate(x, y); ctx.scale(f, f); ctx.fillStyle = TH === 'night' ? '#F8F9FA' : '#FFFFFF'; ctx.strokeStyle = TH === 'night' ? '#ADB5BD' : '#495057'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-9, -5); ctx.lineTo(7, -5); ctx.lineTo(11, 0); ctx.lineTo(7, 5); ctx.lineTo(-9, 5); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(-3, 0, 3, 0, TAU); ctx.fill(); ctx.fillStyle = TH === 'night' ? '#ADB5BD' : '#495057'; ctx.beginPath(); ctx.arc(7, 0, 1.1, 0, TAU); ctx.fill(); ctx.restore(); }
  if(P.p && P.p.egg){ const on = eggOn(), k = (time % EGG_P) / EGG_P, x = P.x + 26, y = P.y - 30; ctx.save(); ctx.globalAlpha = on ? .95 : .7; ctx.fillStyle = TH === 'night' ? '#FFF3BF' : '#FFF9DB'; ctx.strokeStyle = on ? '#F59F00' : '#ADB5BD'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(x, y, 6, 8, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.strokeStyle = on ? '#F08C00' : '#868E96'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y + 1, 4, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke(); if(on){ ctx.fillStyle = '#F08C00'; ctx.font = '800 10px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('띵!', x, y - 12 + Math.sin(time * 20) * 1.5); } ctx.restore(); }
  if(P.p && P.p.stepst){ ctx.save(); ctx.globalAlpha = .05; ctx.fillStyle = TH === 'night' ? '#C0EB75' : '#5C940D'; ctx.beginPath(); ctx.arc(P.x, P.y, SPY_R, 0, TAU); ctx.arc(P.x, P.y, THIM_R, 0, TAU, true); ctx.fill(); ctx.globalAlpha = .35; for(let i = 0; i < 6; i++){ const a = i * TAU / 6 + time * .2; ctx.beginPath(); ctx.ellipse(P.x + Math.cos(a) * 165, P.y + Math.sin(a) * 165, 7, 4.5, a, 0, TAU); ctx.fill(); } ctx.restore(); }
  if(P.p && P.p.setsq){ ctx.save(); ctx.globalAlpha = .16; ctx.strokeStyle = TH === 'night' ? '#FFD8A8' : '#E8590C'; ctx.lineWidth = 1; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.moveTo(P.x - 184, P.y - 184); ctx.lineTo(P.x + 184, P.y + 184); ctx.moveTo(P.x - 184, P.y + 184); ctx.lineTo(P.x + 184, P.y - 184); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); }
  if(P.p && P.p.graph){ ctx.save(); ctx.globalAlpha = .16; ctx.strokeStyle = TH === 'night' ? '#A5D8FF' : '#1C7ED6'; ctx.lineWidth = 1; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.moveTo(P.x - 260, P.y); ctx.lineTo(P.x + 260, P.y); ctx.moveTo(P.x, P.y - 260); ctx.lineTo(P.x, P.y + 260); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); }
  if(P.p && P.p.mirror){ ctx.save(); const a = P.face + Math.PI; ctx.translate(P.x + Math.cos(a) * 30, P.y + Math.sin(a) * 30); ctx.globalAlpha = .8; ctx.fillStyle = TH === 'night' ? 'rgba(200,230,255,.5)' : 'rgba(165,216,255,.6)'; ctx.strokeStyle = TH === 'night' ? '#D0EBFF' : '#4DABF7'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, 6, 8, a, 0, TAU); ctx.fill(); ctx.stroke(); ctx.globalAlpha = .25; ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 70, a - MIRROR_A, a + MIRROR_A); ctx.closePath(); ctx.fill(); ctx.restore(); }
  if(P.p && P.p.boat && time - (P.movAt ?? -9) < BOAT_MOVE){ ctx.save(); ctx.translate(P.x + Math.cos(P.face) * 34, P.y + Math.sin(P.face) * 34); ctx.rotate(P.face); ctx.globalAlpha = .85; ctx.fillStyle = TH === 'night' ? '#EAF4FF' : '#FFFFFF'; ctx.strokeStyle = '#5AA9E6'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-6, -7); ctx.lineTo(-3, 0); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
  if(inkwellOn()){ ctx.save(); const k = .5 + .5 * Math.sin(time * 5); ctx.globalAlpha = .35 + .3 * k; ctx.strokeStyle = TH === 'night' ? '#9FC4FF' : '#2D5BD0'; ctx.lineWidth = 2; ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.arc(P.x, P.y, P.r + 10 + k * 3, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); }
  if(P.p && P.p.aged){ ctx.save(); ctx.fillStyle = TH === 'night' ? '#CED4DA' : '#495057'; for(const e of enemies){ if(e.dead || !agedOn(e)) continue; const x = e.x, y = e.y - e.r - 8; ctx.globalAlpha = .55; ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = .9; ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 2.5); ctx.moveTo(x, y); ctx.lineTo(x + 2, y); ctx.stroke(); } ctx.restore(); }
  if(P.p && P.p.quiet){ const on = quietOn(), x = P.x + 24, y = P.y - 22; ctx.save(); ctx.globalAlpha = on ? .9 : .35; ctx.strokeStyle = on ? '#1971C2' : (TH === 'night' ? '#ADB5BD' : '#868E96'); ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 1.5; ctx.setLineDash([2, 2]); ctx.beginPath(); ctx.arc(x, y, 6 + (on ? Math.sin(time * 2) : 0), 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  if(P.p && P.p.spring){ const on = springOn(), k = on ? 1 - (time - P.dashAt) / SPRING_T : 0, x = P.x - 24, y = P.y + 22; ctx.save(); ctx.globalAlpha = on ? .95 : .45; ctx.strokeStyle = on ? '#2F9E44' : (TH === 'night' ? '#ADB5BD' : '#868E96'); ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); for(let i = 0; i <= 12; i++){ const yy = y + 7 - i * (on ? 1.3 + k * .4 : 1); const xx = x + (i % 2 ? 4 : -4); if(!i) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy); } ctx.stroke(); ctx.restore(); }
  if(P.p && P.p.paddle){ const on = (P.pdFlash || -9) > time - .35, x = P.x + 24, y = P.y + 22; ctx.save(); ctx.globalAlpha = on ? .95 : .45; ctx.fillStyle = on ? '#FA5252' : (TH === 'night' ? '#ADB5BD' : '#868E96'); ctx.beginPath(); ctx.arc(x, y, 5.5, 0, TAU); ctx.fill(); ctx.strokeStyle = TH === 'night' ? '#DEE2E6' : '#495057'; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + 3.5, y + 3.5); ctx.lineTo(x + 8, y + 8); ctx.stroke(); if(on){ ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(x - 9, y - 6, 2.2, 0, TAU); ctx.fill(); } ctx.restore(); }
  if(P.p && P.p.lastpage){ const k = P.next > 0 ? Math.min(1, P.xp / P.next) : 0, on = pageOn(), x = P.x - 24, y = P.y - 34; ctx.save(); ctx.globalAlpha = on ? .95 : .5; ctx.fillStyle = TH === 'night' ? '#F8F9FA' : '#FFFFFF'; ctx.strokeStyle = on ? '#F08C00' : (TH === 'night' ? '#ADB5BD' : '#868E96'); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(x - 5, y - 7); ctx.lineTo(x + 2, y - 7); ctx.lineTo(x + 5, y - 4); ctx.lineTo(x + 5, y + 7); ctx.lineTo(x - 5, y + 7); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = on ? '#F08C00' : '#ADB5BD'; ctx.fillRect(x - 3.5, y + 5.5 - 10 * k, 7, 10 * k); if(on){ ctx.globalAlpha = .5 + .4 * Math.sin(time * 8); ctx.beginPath(); ctx.arc(x, y, 10, 0, TAU); ctx.stroke(); } ctx.restore(); }
  if(P.p && P.p.carbon){ ctx.save(); for(const e of enemies){ if(e.dead || !(e.cbAt > time - .5)) continue; const x = e.x + e.r * .6, y = e.y - e.r - 10, k = 1 - (time - e.cbAt) / .5; ctx.globalAlpha = .45 + .45 * k; ctx.fillStyle = TH === 'night' ? '#868E96' : '#343A40'; ctx.fillRect(x - 3, y - 7, 9, 11); ctx.fillStyle = TH === 'night' ? '#F8F9FA' : '#FFFFFF'; ctx.strokeStyle = TH === 'night' ? '#ADB5BD' : '#495057'; ctx.lineWidth = 1; ctx.fillRect(x - 6, y - 4, 9, 11); ctx.strokeRect(x - 6, y - 4, 9, 11); ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x + 1, y); ctx.moveTo(x - 4, y + 3); ctx.lineTo(x + 1, y + 3); ctx.stroke(); } ctx.restore(); }
  if(P.p && P.p.ribbon){ ctx.save(); ctx.strokeStyle = '#E86FA8'; ctx.lineWidth = 2; for(const e of enemies){ if(e.dead || !(e.ribbonAt > time - .5)) continue; const x = e.x - e.r * .6, y = e.y - e.r - 9; ctx.beginPath(); ctx.ellipse(x - 4, y, 4, 2.6, -.3, 0, Math.PI * 2); ctx.ellipse(x + 4, y, 4, 2.6, .3, 0, Math.PI * 2); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 6); ctx.moveTo(x, y); ctx.lineTo(x + 3, y + 6); ctx.stroke(); } ctx.restore(); }
  if(P.p && P.p.coat){ ctx.save(); ctx.fillStyle = TH === 'night' ? '#FFC2E0' : '#C2185B'; for(const e of enemies){ if(e.dead || !(e.coatN > 1) || !(e.coatAt > time - 1)) continue; const n = e.coatN, w = 4, gap = 2, x0 = e.x - (n * w + (n - 1) * gap) / 2, y = e.y + e.r + 5; ctx.globalAlpha = .75; for(let i = 0; i < n; i++) ctx.fillRect(x0 + i * (w + gap), y, w, 3); } ctx.restore(); }
  if(P.p && P.p.tack){ ctx.save(); for(const e of enemies){ if(e.dead || !(e.tackAt > time - .6)) continue; const x = e.x + e.r * .6, y = e.y - e.r - 10; ctx.strokeStyle = TH === 'night' ? '#DDD' : '#555'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y + 3); ctx.lineTo(x, y + 10); ctx.stroke(); ctx.fillStyle = '#E8456B'; ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); }
  if(P.p && P.p.fresh){ ctx.save(); ctx.fillStyle = TH === 'night' ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.9)'; ctx.strokeStyle = TH === 'night' ? 'rgba(200,200,230,.5)' : 'rgba(120,120,140,.45)'; ctx.lineWidth = 1; for(const e of enemies){ if(e.dead || !e.maxHp || e.hp < e.maxHp) continue; const x = e.x - e.r * .9, y = e.y - e.r - 6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 5, y); ctx.lineTo(x + 7, y + 2); ctx.lineTo(x + 7, y + 7); ctx.lineTo(x, y + 7); ctx.closePath(); ctx.fill(); ctx.stroke(); } ctx.restore(); }
  if(P.p && P.p.period){ ctx.save(); ctx.fillStyle = TH === 'night' ? 'rgba(255,255,255,.75)' : 'rgba(30,30,40,.7)'; for(const e of enemies){ if(e.dead || !e.maxHp || e.hp >= e.maxHp * PERIOD_LOW) continue; ctx.beginPath(); ctx.arc(e.x + e.r * .9, e.y - e.r - 4, 2.6, 0, TAU); ctx.fill(); } ctx.restore(); }
  if(P.p && P.p.loupe){ ctx.save(); ctx.strokeStyle = TH === 'night' ? 'rgba(255,230,150,.55)' : 'rgba(150,110,30,.45)'; ctx.lineWidth = 2; for(const e of enemies){ if(e.dead || !(e.elite || e.boss)) continue; const rr = e.r + 7 + Math.sin(time * 3) * 1.5; ctx.beginPath(); ctx.arc(e.x, e.y, rr, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(e.x + rr * .71, e.y + rr * .71); ctx.lineTo(e.x + rr * .71 + 7, e.y + rr * .71 + 7); ctx.stroke(); } ctx.restore(); }
  if(P.p && P.p.spyglass){ ctx.save(); ctx.strokeStyle = TH === 'night' ? 'rgba(170,200,255,.16)' : 'rgba(60,90,160,.12)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 9]); ctx.lineDashOffset = -time * 12; ctx.beginPath(); ctx.arc(P.x, P.y, SPY_R, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); }
  if(P.p && P.p.lamp){ ctx.save(); const R = lampR(), g = ctx.createRadialGradient(P.x, P.y - 20, 10, P.x, P.y, R); g.addColorStop(0, TH === 'night' ? 'rgba(255,214,120,.16)' : 'rgba(255,196,80,.12)'); g.addColorStop(.75, TH === 'night' ? 'rgba(255,214,120,.06)' : 'rgba(255,196,80,.04)'); g.addColorStop(1, 'rgba(255,196,80,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(P.x, P.y, R, 0, TAU); ctx.fill(); ctx.restore(); }
  if(P.p && P.p.comb && state === 'play'){ const n = combN(); if(n >= 2){ ctx.save(); ctx.strokeStyle = TH === 'night' ? '#E8D2A8' : '#8A6A3A'; ctx.globalAlpha = .25 + .07 * n; ctx.lineWidth = 2; ctx.lineCap = 'round'; const w = 18, y = P.y - P.r - 16; ctx.beginPath(); ctx.moveTo(P.x - w / 2, y); ctx.lineTo(P.x + w / 2, y); for(let i = 0; i < n; i++){ const x = P.x - w / 2 + (i + .5) * w / COMB_MAX; ctx.moveTo(x, y); ctx.lineTo(x, y + 6); } ctx.stroke(); ctx.restore(); } }
  if(crumpleOn()){ ctx.save(); const k = P.crumpleT / CRUMPLE_T; ctx.globalAlpha = .3 + .5 * k; ctx.strokeStyle = TH === 'night' ? '#FFB38A' : '#C2542B'; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.beginPath(); for(let i = 0; i <= 10; i++){ const a = time * 1.5 + i * TAU / 10, rr = P.r + 6 + (i % 2 ? 5 : 0) + Math.sin(time * 9 + i) * 1.5; const x = P.x + Math.cos(a) * rr, y = P.y + Math.sin(a) * rr; if(i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); ctx.restore(); }
  if(dewOn()){ ctx.save(); const k = P.dewT / DEW_T; ctx.globalAlpha = .35 + .5 * k; ctx.fillStyle = TH === 'night' ? '#9FE3FF' : '#4FB6E8'; for(let i = 0; i < 3; i++){ const a = time * 2.2 + i * TAU / 3, x = P.x + Math.cos(a) * (P.r + 9), y = P.y + Math.sin(a) * (P.r + 9); ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.quadraticCurveTo(x + 3.5, y + 1, x, y + 3); ctx.quadraticCurveTo(x - 3.5, y + 1, x, y - 5); ctx.fill(); } ctx.restore(); }
  if(quillOn()){ ctx.save(); const k = P.quillT / QUILL_T, a = time * 5; ctx.translate(P.x + Math.cos(a) * (P.r + 10), P.y - P.r - 6 + Math.sin(a) * 4); ctx.rotate(-.7); ctx.globalAlpha = .45 + .55 * k; ctx.fillStyle = TH === 'night' ? '#E8E0FF' : '#5B4FC9'; ctx.beginPath(); ctx.ellipse(0, 0, 3.2, 10, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = TH === 'night' ? '#9D8CFF' : '#FFFFFF'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(0, 11); ctx.stroke(); ctx.restore(); }
  if(wingOn()){ ctx.save(); const fl = Math.sin(time * 14) * .35, wy = P.y - P.r * .2; ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.strokeStyle = 'rgba(120,130,150,.8)'; ctx.lineWidth = 1.4; for(const sd of [-1, 1]){ ctx.save(); ctx.translate(P.x + sd * P.r * .55, wy); ctx.rotate(sd * (-.5 + fl)); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sd * P.r * 1.3, -P.r * .9); ctx.lineTo(sd * P.r * 1.1, P.r * .1); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sd * P.r * 1.2, -P.r * .4); ctx.stroke(); ctx.restore(); } ctx.restore(); }
  if(P.p && P.p.bookmark && (P.bmCd || 0) <= 0){ ctx.save(); const bx = P.x + P.r * .7, by = P.y - P.r * 1.6; ctx.fillStyle = '#E0352B'; ctx.beginPath(); ctx.moveTo(bx - 4, by - 8); ctx.lineTo(bx + 4, by - 8); ctx.lineTo(bx + 4, by + 8); ctx.lineTo(bx, by + 4); ctx.lineTo(bx - 4, by + 8); ctx.closePath(); ctx.fill(); ctx.restore(); }
  if(flowbOn() && P.flowN >= 3){ const k = Math.min(1, P.flowN / (FLOWB_CAP0 + 5 * P.p.flowb)), left = 1 - (time - P.flowAt) / FLOWB_GAP; ctx.save(); ctx.textAlign = 'center'; ctx.font = '800 13px Pretendard, sans-serif'; ctx.fillStyle = k >= 1 ? '#D9822B' : '#B87A3A'; ctx.globalAlpha = .55 + .45 * left; ctx.fillText('〰 ' + P.flowN, P.x, P.y + P.r + 18); ctx.strokeStyle = '#D9822B'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(P.x - 14, P.y + P.r + 23); ctx.lineTo(P.x - 14 + 28 * left, P.y + P.r + 23); ctx.stroke(); ctx.restore(); }
  if(P.p && P.p.hourglass){ const need = Math.max(8, HG_N0 - 3 * P.p.hourglass), k = P.hgT > 0 ? 1 : (P.hgN || 0) / need, hx = P.x - P.r * 1.1, hy = P.y - P.r * 1.7; ctx.save(); ctx.strokeStyle = '#8A6420'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(hx - 5, hy - 8); ctx.lineTo(hx + 5, hy - 8); ctx.lineTo(hx - 5, hy + 8); ctx.lineTo(hx + 5, hy + 8); ctx.closePath(); ctx.stroke(); ctx.fillStyle = '#E8B931'; ctx.beginPath(); ctx.moveTo(hx - 5 * k, hy + 8 - 7 * k); ctx.lineTo(hx + 5 * k, hy + 8 - 7 * k); ctx.lineTo(hx + 5, hy + 8); ctx.lineTo(hx - 5, hy + 8); ctx.closePath(); ctx.fill();
    if(P.hgT > 0){ ctx.globalAlpha = .25; ctx.strokeStyle = '#E8B931'; ctx.lineWidth = 3; ctx.setLineDash([4, 10]); ctx.lineDashOffset = time * 30; ctx.beginPath(); ctx.arc(P.x, P.y, P.r * 3.2, 0, TAU); ctx.stroke(); } ctx.restore(); }
  if(P.p && P.p.blotter && (P.blotCd || 0) <= 0){ ctx.save(); ctx.strokeStyle = 'rgba(184,154,98,.35)'; ctx.lineWidth = 2; ctx.setLineDash([6, 8]); ctx.lineDashOffset = -time * 20; ctx.beginPath(); ctx.arc(P.x, P.y, blotR(), 0, TAU); ctx.stroke(); ctx.restore(); }
  if(P.stillOn){ ctx.save(); const R = STILL_R0 + (P.p.still || 1) * 14; const g = ctx.createRadialGradient(P.x, P.y, P.r, P.x, P.y, R); g.addColorStop(0, 'rgba(58,63,143,.28)'); g.addColorStop(1, 'rgba(58,63,143,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(P.x, P.y, R, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(58,63,143,.45)'; ctx.lineWidth = 2; for(let i = 0; i < 2; i++){ const k = (time * .8 + i * .5) % 1; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.arc(P.x, P.y, P.r + (R - P.r) * k, 0, TAU); ctx.stroke(); } ctx.restore(); }
  if(P.shieldOn){ ctx.save(); ctx.globalAlpha = .55 + Math.sin(time * 5) * .12; ctx.strokeStyle = '#E0352B'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(P.x, P.y, P.r + 10, 0, TAU); ctx.stroke(); ctx.globalAlpha = .12; ctx.fillStyle = '#E0352B'; ctx.fill(); ctx.globalAlpha = .8; ctx.setLineDash([4, 6]); ctx.lineDashOffset = -time * 20; ctx.beginPath(); ctx.arc(P.x, P.y, P.r + 15, 0, TAU); ctx.stroke(); ctx.restore(); }
  if(P.trail && P.trail.length > 1){ ctx.lineCap = 'round'; ctx.lineJoin = 'round'; for(let i = 1; i < P.trail.length; i++){ const a = P.trail[i - 1], b = P.trail[i], k = i / P.trail.length; ctx.strokeStyle = CH.color; ctx.globalAlpha = .07 * k; ctx.lineWidth = P.r * (.3 + k * .7); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } ctx.globalAlpha = 1; ctx.lineCap = 'butt'; }
  if(!P.trail) P.trail = []; const lt = P.trail[P.trail.length - 1]; if(!lt || Math.hypot(lt[0] - P.x, lt[1] - P.y) > 6){ P.trail.push([P.x, P.y]); if(P.trail.length > 26) P.trail.shift(); }
  for(const f of flowers) if(vis(f.x, f.y, 12)) drawFlower(f);
  drawCritters(x0, y0, vw, vh);
  // 웅덩이
  for(const g of goo){ if(!vis(g.x, g.y, g.r + 6)) continue; const a = Math.min(1, g.t / 1.2, (g.max - g.t) * 6 + .2);
    ctx.fillStyle = g.blue ? `rgba(47,92,143,${.35 * a})` : (TH === 'night' ? `rgba(120,150,190,${.32 * a})` : `rgba(30,42,52,${.42 * a})`); blobPath(g.x, g.y, g.r, time * .6, g.seed * 40, 10); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${.28 * a})`; ctx.beginPath(); ctx.ellipse(g.x - g.r * .3, g.y - g.r * .3, g.r * .32, g.r * .12, -.5, 0, TAU); ctx.fill(); }
  for(const pl of pools){ ctx.fillStyle = pl.ink ? `rgba(59,42,90,${(TH === 'night' ? .42 : .3) * Math.min(1, pl.t)})` : `rgba(0,122,255,${.18 * Math.min(1, pl.t)})`; blobPath(pl.x, pl.y, pl.r, time * 2, pl.x, 12); ctx.fill(); if(pl.ink){ ctx.strokeStyle = `rgba(157,184,255,${.35 * Math.min(1, pl.t)})`; ctx.lineWidth = 2; ctx.stroke(); } }
  // 물결·고리·섬광
  for(const p of parts){
    if(p.wave){ const k = 1 - p.r / p.max, band = 26 + p.r * .06;
      const gr = ctx.createRadialGradient(p.x, p.y, Math.max(0, p.r - band), p.x, p.y, p.r + 4); gr.addColorStop(0, 'rgba(60,150,255,0)'); gr.addColorStop(.75, `rgba(90,175,255,${.28 * k})`); gr.addColorStop(.93, `rgba(210,235,255,${.75 * k})`); gr.addColorStop(1, 'rgba(210,235,255,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 4, 0, TAU); ctx.fill();
      ctx.strokeStyle = `rgba(255,255,255,${.5 * k})`; ctx.lineWidth = 1.5; ctx.beginPath(); for(let a = 0; a <= TAU + .01; a += TAU / 48){ const rr = p.r - band * .45 + Math.sin(a * 7 + p.seed + p.r * .04) * 4; ctx.lineTo(p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr); } ctx.stroke(); }
    else if(p.ring){ const k = Math.max(0, p.t * 2.6), rr = Math.min(p.r, p.max), band = 18;
      ctx.globalCompositeOperation = TH === 'night' ? 'lighter' : 'source-over';
      const [cr, cg, cb] = hexRGB(p.col.slice(0, 7)); const gr = ctx.createRadialGradient(p.x, p.y, Math.max(0, rr - band), p.x, p.y, rr + 3); gr.addColorStop(0, `rgba(${cr},${cg},${cb},0)`); gr.addColorStop(.8, `rgba(${cr},${cg},${cb},${.45 * Math.min(1, k)})`); gr.addColorStop(1, `rgba(255,255,255,0)`);
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p.x, p.y, rr + 3, 0, TAU); ctx.fill();
      ctx.strokeStyle = `rgba(255,255,255,${.8 * Math.min(1, k)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, TAU); ctx.stroke(); ctx.globalCompositeOperation = 'source-over'; }
    else if(p.bolt){ const k = p.t / p.max; ctx.strokeStyle = `rgba(185,184,255,${k})`; ctx.lineWidth = 7 * k + 2; ctx.lineJoin = 'round'; ctx.beginPath(); let bx = p.x, by = p.y - 150; ctx.moveTo(bx, by); for(let q = 1; q <= 6; q++){ bx = p.x + Math.sin(p.seed + q * 2.3) * 16 * (1 - q / 6); by = p.y - 150 + q * 25; ctx.lineTo(bx, by); } ctx.stroke(); ctx.strokeStyle = `rgba(255,255,255,${k})`; ctx.lineWidth = 2; ctx.stroke(); }
    else if(p.flash){ const k = p.t / p.max; const [cr, cg, cb] = hexRGB(p.col.slice(0, 7)); ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); gr.addColorStop(0, `rgba(${cr},${cg},${cb},${.55 * k})`); gr.addColorStop(1, `rgba(${cr},${cg},${cb},0)`); ctx.fillStyle = gr; ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); ctx.globalCompositeOperation = 'source-over'; }
    else if(p.ghost){ ctx.globalAlpha = .35 * p.t / p.max; ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + (1 - p.t / p.max) * .3), 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  }
  // 조각
  for(const g of gems){
    if(!vis(g.x, g.y, 20)) continue;
    if(g.heal){ ctx.fillStyle = '#E0352B'; ctx.beginPath(); ctx.arc(g.x, g.y, 8, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(g.x - 4.5, g.y - 1.4, 9, 2.8); ctx.fillRect(g.x - 1.4, g.y - 4.5, 2.8, 9); continue; }
    if(g.mag){ ctx.strokeStyle = '#007AFF'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(g.x, g.y, 7, Math.PI, 0); ctx.stroke(); ctx.fillStyle = '#E0352B'; ctx.fillRect(g.x - 9, g.y, 4, 5); ctx.fillRect(g.x + 5, g.y, 4, 5); continue; }
    if(g.bomb){ ctx.fillStyle = '#171719'; ctx.beginPath(); ctx.arc(g.x, g.y, 8, 0, TAU); ctx.fill(); ctx.fillStyle = '#FF9500'; ctx.beginPath(); ctx.arc(g.x + 5, g.y - 7, 3 + Math.sin(time * 20), 0, TAU); ctx.fill(); continue; }
    blit(gemSprite(g.big), g.x, g.y + Math.sin(time * 4 + g.x) * 1.2, 1, 1, 0);
  }
  // 상자
  for(const c of chests){
    const b = Math.sin(c.t * 4) * 3, s = c.big ? 1.4 : 1;
    ctx.save(); ctx.translate(c.x, c.y + b); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,122,255,.18)'; ctx.beginPath(); ctx.arc(0, 0, 26 + Math.sin(c.t * 5) * 3, 0, TAU); ctx.fill();
    ctx.fillStyle = '#007AFF'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-14, -6, 28, 18, 4) : ctx.rect(-14, -6, 28, 18); ctx.fill();
    ctx.fillStyle = '#3395FF'; ctx.beginPath(); ctx.ellipse(0, -6, 14, 8, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(-3, -4, 6, 8);
    ctx.restore();
  }
  drawBossFx();
  // 도장: 위에서 떨어지는 입체 도장 → 붉은 인주 자국
  for(const p of parts){ if(p.stamp) drawStamp(p); }
  // 쓰러지는 적: 옆으로 퍼지며 눌렸다가 사라져요
  for(const sp of splats){ const k = (time - sp.t0) / .28; if(k >= 1 || !vis(sp.x, sp.y, sp.r * 2)) continue;
    ctx.globalAlpha = 1 - k * k; blit(enemySprite(sp.col, sp.r, Math.floor(sp.seed) % 3, k < .35), sp.x, sp.y + sp.r * k * .4, 1 + k * .9, Math.max(.06, 1 - k * .85), sp.seed % 6); ctx.globalAlpha = 1; }
  splats = splats.filter(sp => time - sp.t0 < .28 && time >= sp.t0);
  // 먹줄 쌍둥이를 잇는 먹줄: 출렁이는 선 + 가운데 매듭
  for(const e of enemies){ if(e.dead || e.kind !== 'twin') continue; const m = twinLine(e); if(!m) continue; const mx = (e.x + m.x) / 2, my = (e.y + m.y) / 2, sag = Math.sin(time * 5 + e.seed) * 8;
    ctx.strokeStyle = TH === 'night' ? 'rgba(160,190,255,.9)' : 'rgba(31,42,68,.85)'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.quadraticCurveTo(mx, my + sag, m.x, m.y); ctx.stroke();
    ctx.strokeStyle = 'rgba(106,134,200,.35)'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.quadraticCurveTo(mx, my + sag, m.x, m.y); ctx.stroke();
    ctx.fillStyle = '#6A86C8'; ctx.beginPath(); ctx.arc(mx, my + sag / 2, 4, 0, TAU); ctx.fill(); }
  // 적
  for(const e of enemies){
    if(!vis(e.x, e.y, e.r + 20) && !(e.kind === 'tracer' && e.trPts) && !(e.kind === 'statue' && e.zt > 0) && !(e.kind === 'signpost' && (e.nw > 0 || e.nt > 0)) && !(e.kind === 'fence' && (e.fw > 0 || e.ft > 0)) && !(e.kind === 'blinds' && e.bt > 0) && !(e.kind === 'scope' && (e.scT > 0 || e.scL > 0)) && !(e.kind === 'leash' && e.lsT > 0) && !(e.kind === 'gaze' && (e.gzW > 0 || e.gzT > 0)) && !(e.kind === 'hurdle' && (e.hdW > 0 || e.hdT > 0)) && !(e.kind === 'drum' && (e.drW > 0 || e.drT > 0)) && !(e.kind === 'carousel' && (e.cgW > 0 || e.cgT > 0)) && !(e.kind === 'compass' && (e.cpW > 0 || e.cpFx > 0)) && !(e.kind === 'zigzag' && (e.zzW > 0 || e.zzFx > 0)) && !(e.kind === 'tiptoe' && (e.ttW > 0 || e.ttT > 0 || e.ttFx > 0)) && !(e.kind === 'wink' && (e.wkW > 0 || e.wkT > 0 || e.wkFx > 0)) && !(e.kind === 'glutton' && (e.glW > 0 || e.glT > 0 || e.glFx > 0)) && !(e.kind === 'peekaboo' && (e.pbW > 0 || e.pbT > 0 || e.pbFx > 0)) && !(e.kind === 'shade' && (e.sdW > 0 || e.sdT > 0 || e.sdFx > 0)) && !(e.kind === 'dare' && (e.dfW > 0 || e.dfT > 0 || e.dfFx > 0)) && !(e.kind === 'crowd' && (e.cwW > 0 || e.cwT > 0 || e.cwFx > 0)) && !(e.kind === 'flee' && (e.flW > 0 || e.flT > 0 || e.flFx > 0)) && !(e.kind === 'loop' && (e.lpW > 0 || e.lpT > 0 || e.lpFx > 0)) && !(e.kind === 'bead' && (e.bdW > 0 || e.bdT > 0 || e.bdFx > 0)) && !(e.kind === 'hoop' && (e.hpW > 0 || e.hpFx > 0)) && !(e.kind === 'quadrant' && (e.qdW > 0 || e.qdFx > 0)) && !(e.kind === 'tracks' && (e.tkT > 0 || (e.tkP && e.tkP.length))) && !(e.kind === 'search' && (e.qw > 0 || e.qt > 0)) && !(e.kind === 'tide' && (e.tw > 0 || e.tt > 0)) && !(e.kind === 'pincer' && (e.jw > 0 || e.jt > 0)) && !(e.kind === 'tagger' && (e.gw > 0 || P.tagBy === e)) && !(e.kind === 'iris' && (e.iw > 0 || e.it > 0)) && !(e.kind === 'bouncer' && (e.kw > 0 || e.kBall))) continue;
    if(e.kind === 'lead' && leadHidden(e) && !e.dead){ // 흑연 두더지 땅속: 흙더미 + 솟기 전 빨간 원
      if(e.pop > 0){ const k = 1 - e.pop / LEAD_WARN; ctx.fillStyle = `rgba(224,53,43,${.1 + k * .18})`; ctx.beginPath(); ctx.arc(e.x, e.y, LEAD_R, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(224,53,43,.9)'; ctx.lineWidth = 3; ctx.setLineDash([9, 7]); ctx.lineDashOffset = -time * 40; ctx.beginPath(); ctx.arc(e.x, e.y, LEAD_R, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.arc(e.x, e.y, LEAD_R * k, 0, TAU); ctx.stroke(); }
      ctx.fillStyle = TH === 'night' ? '#6E6250' : '#8A7A60'; ctx.beginPath(); ctx.ellipse(e.x, e.y + 4, e.r * 1.1, e.r * .55, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = TH === 'night' ? '#4F4636' : '#6B5D46'; for(let i = 0; i < 4; i++){ const a = time * 3 + i * 1.7 + (e.seed || 0) * 9; ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * e.r * .9, e.y + 4 + Math.abs(Math.sin(a)) * 3, 2.4, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#2A2C33'; ctx.beginPath(); ctx.moveTo(e.x - 4, e.y - e.r * .25); ctx.lineTo(e.x + 4, e.y - e.r * .25); ctx.lineTo(e.x, e.y - e.r * .75 - Math.sin(time * 8) * 2); ctx.closePath(); ctx.fill();
      continue; }
    if(TH !== 'night'){ ctx.fillStyle = 'rgba(40,30,20,.10)'; ctx.beginPath(); ctx.ellipse(e.x + e.r * .12, e.y + e.r * .88, e.r * .95, e.r * .3, 0, 0, TAU); ctx.fill(); }
    if(e.kind === 'seal' && e.st > 0){ const R = 54, k = e.st === 1 ? 1 - e.cd / .75 : 1; ctx.fillStyle = `rgba(224,53,43,${.08 + k * .14})`; ctx.beginPath(); ctx.arc(e.tx, e.ty, R, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(224,53,43,.9)'; ctx.lineWidth = 3; ctx.setLineDash([10, 7]); ctx.lineDashOffset = -time * 40; ctx.beginPath(); ctx.arc(e.tx, e.ty, R, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(e.tx, e.ty, R * Math.max(.05, 1 - k), 0, TAU); ctx.stroke(); }
    if(e.kind === 'dash' && e.st === 1){ ctx.strokeStyle = 'rgba(224,53,43,.35)'; ctx.lineWidth = e.r * 1.6; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + e.dx * 240, e.y + e.dy * 240); ctx.stroke(); }
    if(e.boss && e.st === 'tele'){ ctx.strokeStyle = 'rgba(224,53,43,.22)'; ctx.lineWidth = e.r * 1.8; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + e.tx * 500, e.y + e.ty * 500); ctx.stroke();
      const an = Math.atan2(e.ty, e.tx); ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(an); ctx.strokeStyle = 'rgba(224,53,43,.85)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      for(let i = 0; i < 6; i++){ const xx = ((time * 420 + i * 85) % 510); ctx.globalAlpha = Math.min(1, (510 - xx) / 120); ctx.beginPath(); ctx.moveTo(xx - 18, -e.r * .55); ctx.lineTo(xx, 0); ctx.lineTo(xx - 18, e.r * .55); ctx.stroke(); }
      ctx.restore(); ctx.globalAlpha = 1; }
    ctx.globalAlpha = e.alpha || 1;
    if(e.boss && e.p2){ const pr = e.r * (1.6 + Math.sin(time * 8) * .08), ag = ctx.createRadialGradient(e.x, e.y, e.r * .8, e.x, e.y, pr); ag.addColorStop(0, 'rgba(224,53,43,.35)'); ag.addColorStop(1, 'rgba(224,53,43,0)'); ctx.fillStyle = ag; ctx.beginPath(); ctx.arc(e.x, e.y, pr, 0, TAU); ctx.fill(); }
    { const hk = e.hit > 0 ? e.hit / .08 : 0, sq = Math.sin(e.wob * 1.3) * .06 + hk * .2, rk = e.rise > 0 ? 1 - e.rise / e.riseMax : 1, rs = (e.rise > 0 ? Math.max(.05, rk < .8 ? rk / .8 * 1.15 : 1.15 - (rk - .8) / .2 * .15) : 1) * (e.hopS || 1); if(e.rise > 0) ctx.globalAlpha = Math.min(1, rk * 2);
      blit(enemySprite(e.col, e.r, Math.floor(e.seed) % 3, e.hit > 0), e.x, e.y - (e.rise > 0 ? (1 - rk) * e.r * .6 : 0), (1 + sq) * rs, (1 - sq) * rs, (e.seed % 6) + Math.sin(e.wob * .4) * .08); }
    if(e.seepT > 0 && !(e.rise > 0)){ ctx.save(); ctx.fillStyle = TH === 'night' ? 'rgba(190,150,255,.9)' : 'rgba(74,48,110,.75)'; for(let i = 0; i < 3; i++){ const a = e.seed + i * 2.1 + time * .7, ph = (time * 1.4 + i / 3) % 1; ctx.globalAlpha = (1 - ph) * .8; ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * e.r * .55, e.y + e.r * .2 + ph * e.r * .9, 3 + e.r * .14, 0, TAU); ctx.fill(); } ctx.restore(); }
    if(e.boss){ // 머리 장식: 왕관 또는 베일
      const hy = e.y - e.r * .95, k = e.rise > 0 ? Math.min(1, (1 - e.rise / e.riseMax) * 1.4) : 1; ctx.save(); ctx.globalAlpha *= k;
      if(e.kind === 'king'){ ctx.fillStyle = '#E8B33A'; ctx.strokeStyle = '#8A5A00'; ctx.lineWidth = 2; ctx.beginPath(); const cw = e.r * .9; ctx.moveTo(e.x - cw / 2, hy + 10); for(let i = 0; i <= 4; i++){ const xx = e.x - cw / 2 + cw * i / 4; ctx.lineTo(xx, hy - (i % 2 ? 2 : 18)); ctx.lineTo(xx + (i < 4 ? cw / 8 : 0), hy + 2); } ctx.lineTo(e.x + cw / 2, hy + 10); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#E0352B'; ctx.beginPath(); ctx.arc(e.x, hy - 4, 4, 0, TAU); ctx.fill(); }
      else if(e.kind === 'scribe'){ // 갓과 등에 멘 큰 붓
        ctx.save(); ctx.translate(e.x + e.r * .55, e.y - e.r * .2); ctx.rotate(.5 + Math.sin(time * 1.6) * .08); ctx.fillStyle = '#9B6B3A'; ctx.fillRect(-4, -e.r * 1.5, 8, e.r * 1.3); ctx.fillStyle = '#E8DCC0'; ctx.fillRect(-6, -e.r * 1.62, 12, 10);
        ctx.fillStyle = TH === 'night' ? '#C9B8FF' : '#111216'; ctx.beginPath(); ctx.moveTo(-7, -e.r * .2); ctx.quadraticCurveTo(-9, e.r * .25, 0, e.r * .55); ctx.quadraticCurveTo(9, e.r * .25, 7, -e.r * .2); ctx.closePath(); ctx.fill(); ctx.restore();
        ctx.fillStyle = 'rgba(20,16,12,.92)'; ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(e.x, hy + 6, e.r * .95, e.r * .2, 0, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(e.x - e.r * .34, hy + 6); ctx.lineTo(e.x - e.r * .28, hy - e.r * .42); ctx.quadraticCurveTo(e.x, hy - e.r * .5, e.x + e.r * .28, hy - e.r * .42); ctx.lineTo(e.x + e.r * .34, hy + 6); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#E0352B'; ctx.beginPath(); ctx.arc(e.x, hy - e.r * .1, 3, 0, TAU); ctx.fill(); }
      else { ctx.strokeStyle = 'rgba(120,170,230,.8)'; ctx.lineWidth = 3; for(let i = -2; i <= 2; i++){ ctx.beginPath(); ctx.moveTo(e.x + i * 8, hy); ctx.quadraticCurveTo(e.x + i * 14 + Math.sin(time * 2 + i) * 6, hy + e.r * .5, e.x + i * 18, hy + e.r * 1.1); ctx.stroke(); } ctx.fillStyle = '#9CC8FF'; ctx.beginPath(); ctx.arc(e.x, hy - 2, 6, 0, TAU); ctx.fill(); }
      ctx.restore(); }
    if(e.elite || e.boss){ ctx.strokeStyle = 'rgba(224,53,43,.85)'; ctx.lineWidth = e.boss ? 4 : 2.5; ctx.setLineDash([e.r * .5, e.r * .22]); ctx.lineDashOffset = -time * 30; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 1.18, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
    ctx.globalAlpha = 1;
    // 눈
    const fa = Math.atan2(P.y - e.y, P.x - e.x), er = Math.max(1.8, e.r * .15);
    for(const s of [-1, 1]){
      const ex = e.x + Math.cos(fa) * e.r * .35 + Math.cos(fa + Math.PI / 2) * s * e.r * .3;
      const ey = e.y + Math.sin(fa) * e.r * .35 + Math.sin(fa + Math.PI / 2) * s * e.r * .3;
      if(TH === 'night'){ ctx.globalCompositeOperation = 'lighter'; const gs = glowSprite(e.boss || e.elite ? '#FF5A4A' : '#FFE08A', 16); ctx.drawImage(gs.c, ex - er * 3, ey - er * 3, er * 6, er * 6); ctx.globalCompositeOperation = 'source-over'; }
      if(e.hit > 0 && !e.boss){ ctx.strokeStyle = TH === 'night' ? '#FFF1C2' : '#fff'; ctx.lineWidth = Math.max(1.5, er * .7); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ex - er, ey - er * s * .6); ctx.lineTo(ex + er * .2, ey); ctx.lineTo(ex - er, ey + er * s * .6); ctx.stroke(); continue; } // 맞으면 >< 눈
      ctx.fillStyle = e.boss || e.elite ? '#FF6A5C' : TH === 'night' ? '#FFF1C2' : '#fff'; ctx.beginPath(); ctx.arc(ex, ey, er, 0, TAU); ctx.fill();
      if(er > 2.4 && TH !== 'night'){ ctx.fillStyle = e.boss || e.elite ? '#5A0A05' : '#17181C'; ctx.beginPath(); ctx.arc(ex + Math.cos(fa) * er * .35, ey + Math.sin(fa) * er * .35, er * .5, 0, TAU); ctx.fill(); }
    }
    if(e.kind === 'snail'){ // 등껍질: 소용돌이 무늬
      const sx = e.x - e.r * .15, sy = e.y - e.r * .55, sr = e.r * .62; ctx.fillStyle = TH === 'night' ? '#4C6A80' : '#5D7A8C'; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.fill();
      ctx.strokeStyle = TH === 'night' ? '#BFE0FF' : '#E8F2F8'; ctx.lineWidth = 2; ctx.beginPath(); for(let k = 0; k < 40; k++){ const a = k * .32 + e.seed, rr = sr * .9 * (1 - k / 44); const px = sx + Math.cos(a) * rr, py = sy + Math.sin(a) * rr; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke();
      ctx.strokeStyle = e.col; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; for(const s2 of [-1, 1]){ ctx.beginPath(); ctx.moveTo(e.x + s2 * e.r * .3, e.y - e.r * .7); ctx.quadraticCurveTo(e.x + s2 * e.r * .5, e.y - e.r * 1.3, e.x + s2 * e.r * .62 + Math.sin(time * 3 + s2) * 2, e.y - e.r * 1.5); ctx.stroke(); ctx.fillStyle = e.col; ctx.beginPath(); ctx.arc(e.x + s2 * e.r * .62 + Math.sin(time * 3 + s2) * 2, e.y - e.r * 1.5, 3, 0, TAU); ctx.fill(); } }
    if(e.kind === 'twin'){ // 머리에 단 파란 리본, 짝을 잃으면 붉게
      const lone = !(e.mate && !e.mate.dead) || e.cut, rc = lone ? '#E0352B' : '#6A86C8', rx = e.x, ry = e.y - e.r * .95;
      ctx.fillStyle = rc; for(const s3 of [-1, 1]){ ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + s3 * e.r * .7, ry - e.r * .4); ctx.lineTo(rx + s3 * e.r * .7, ry + e.r * .3); ctx.closePath(); ctx.fill(); } ctx.beginPath(); ctx.arc(rx, ry, e.r * .2, 0, TAU); ctx.fill(); }
    if(e.kind === 'fuse'){ // 심지 + 불꽃, 불이 붙으면 붉게 깜빡이며 부풀어요
      const lit = e.lit != null, fl = lit && Math.sin(time * (14 + (1 - e.lit) * 30)) > 0, tx = e.x + e.r * .35, ty = e.y - e.r * 1.05;
      if(lit){ ctx.fillStyle = `rgba(255,90,60,${.1 + (1 - e.lit) * .2})`; ctx.beginPath(); ctx.arc(e.x, e.y, 92, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,90,60,.55)'; ctx.setLineDash([6, 6]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, 92, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
      if(fl){ ctx.fillStyle = 'rgba(255,120,80,.6)'; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 1.05, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#E0352B'; ctx.fillRect(e.x - e.r * .7, e.y - e.r * .15, e.r * 1.4, e.r * .3);
      ctx.strokeStyle = TH === 'night' ? '#E8D9C0' : '#7A5A3A'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(e.x + e.r * .1, e.y - e.r * .8); ctx.quadraticCurveTo(e.x + e.r * .45, e.y - e.r * 1.0, tx, ty); ctx.stroke();
      const sp = lit ? 1.6 : 1; ctx.fillStyle = '#FFD23F'; for(let i = 0; i < 5; i++){ const a = time * 9 + i * 1.3; ctx.beginPath(); ctx.arc(tx + Math.cos(a) * 4 * sp, ty + Math.sin(a) * 4 * sp, 1.6 * sp, 0, TAU); ctx.fill(); } ctx.fillStyle = '#FF7A3D'; ctx.beginPath(); ctx.arc(tx, ty, 3 * sp, 0, TAU); ctx.fill(); }
    if(e.kind === 'shell' && e.face != null){ // 먹 등딱지 거북: 앞쪽 반원에 두꺼운 등딱지 테, 뒤쪽은 말랑한 분홍 꼬리
      const f = e.face; ctx.lineCap = 'round';
      ctx.strokeStyle = TH === 'night' ? '#9FD8B0' : '#1F3A2A'; ctx.lineWidth = Math.max(4, e.r * .38); ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 1.02, f - SHELL_ARC, f + SHELL_ARC); ctx.stroke();
      ctx.strokeStyle = TH === 'night' ? 'rgba(200,255,215,.7)' : 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.6; for(let i = -2; i <= 2; i++){ const a = f + i * SHELL_ARC / 2.5; ctx.beginPath(); ctx.moveTo(e.x + Math.cos(a) * e.r * .82, e.y + Math.sin(a) * e.r * .82); ctx.lineTo(e.x + Math.cos(a) * e.r * 1.2, e.y + Math.sin(a) * e.r * 1.2); ctx.stroke(); }
      ctx.fillStyle = '#FF9DB8'; ctx.beginPath(); ctx.arc(e.x - Math.cos(f) * e.r * .95, e.y - Math.sin(f) * e.r * .95, e.r * .26, 0, TAU); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; for(const sd of [-1, 1]){ const a = f + sd * .45; ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * e.r * .55, e.y + Math.sin(a) * e.r * .55, e.r * .15, 0, TAU); ctx.fill(); } }
    if(e.kind === 'seeker'){ // 유도탄 얼룩: 예고 중 깜빡이는 보라 점 + 날아가는 유도탄(꼬리) + 등 위 작은 발사관
      const night = TH === 'night', mc = night ? '#D9C2FF' : '#6B3FB8';
      ctx.save(); ctx.fillStyle = night ? '#BFA8E8' : '#2A1E42'; ctx.fillRect(e.x - 3, e.y - e.r - 9, 6, 10); ctx.beginPath(); ctx.arc(e.x, e.y - e.r - 9, 4, 0, TAU); ctx.fill();
      if(e.sw > 0 && Math.sin(time * 30) > 0){ ctx.fillStyle = mc; ctx.beginPath(); ctx.arc(e.x, e.y - e.r - 14, 5, 0, TAU); ctx.fill(); }
      const m = e.hm; if(m){ ctx.globalAlpha = m.lost ? Math.max(0, m.t / .8) : 1; ctx.strokeStyle = night ? 'rgba(217,194,255,.5)' : 'rgba(107,63,184,.35)'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - Math.cos(m.a) * 26, m.y - Math.sin(m.a) * 26); ctx.stroke();
        ctx.fillStyle = mc; ctx.beginPath(); ctx.arc(m.x, m.y, SEEK_R, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(m.x - 2, m.y - 2, 3, 0, TAU); ctx.fill(); }
      ctx.restore(); }
    if(e.kind === 'pinwheel'){ // 바람개비 얼룩: 머리 위 네 날개 바람개비(예고 땐 빨리 돌고 점선 고리)
      const night = TH === 'night', sc = night ? '#D0B0F0' : '#5A3A7A', spin = time * (e.pw > 0 ? 18 : e.ps > 0 ? 12 : 2), hx = e.x, hy = e.y - e.r - 10;
      ctx.save(); ctx.strokeStyle = sc; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(e.x, e.y - e.r + 2); ctx.lineTo(hx, hy); ctx.stroke();
      const cols = ['#FF6A8A', '#FFC24A', '#5AC8FA', '#8BD45A']; for(let i = 0; i < 4; i++){ const a = spin + i * Math.PI / 2; ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + Math.cos(a) * 10, hy + Math.sin(a) * 10); ctx.lineTo(hx + Math.cos(a + .7) * 7, hy + Math.sin(a + .7) * 7); ctx.closePath(); ctx.fill(); }
      if(e.pw > 0){ const k = 1 - e.pw / PIN_WARN; ctx.strokeStyle = night ? `rgba(208,176,240,${.25 + .5 * k})` : `rgba(90,58,122,${.2 + .5 * k})`; ctx.lineWidth = 2; ctx.setLineDash([5, 6]); ctx.lineDashOffset = -time * 40; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 14 + 10 * k, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
      ctx.restore(); }
    if(e.kind === 'sweep'){ // 휘두름 얼룩: 등에 꽂힌 붓대 + 반원 점선 예고 + 휘두르는 긴 먹선과 잔상
      const night = TH === 'night', sc = night ? '#A8D0E0' : '#2A4A5A';
      ctx.save(); ctx.strokeStyle = sc; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(e.x - 4, e.y - e.r + 4); ctx.lineTo(e.x + 8, e.y - e.r - 12); ctx.stroke();
      if(e.sw2 > 0){ const k = 1 - e.sw2 / SWEEP_WARN; ctx.strokeStyle = night ? `rgba(168,208,224,${.25 + .5 * k})` : `rgba(42,74,90,${.2 + .5 * k})`; ctx.lineWidth = 2; ctx.setLineDash([7, 6]); ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.arc(e.x, e.y, SWEEP_LEN, e.sa - Math.PI / 2, e.sa + Math.PI / 2); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = night ? 'rgba(168,208,224,.07)' : 'rgba(42,74,90,.06)'; ctx.fill(); const a0 = e.sa - e.sdir * Math.PI / 2; ctx.strokeStyle = sc; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(a0) * SWEEP_LEN * k, e.y + Math.sin(a0) * SWEEP_LEN * k); ctx.stroke(); }
      if(e.ss > 0){ const a = sweepAng(e); for(let i = 4; i >= 0; i--){ const aa = a - e.sdir * i * .12; ctx.globalAlpha = i ? .12 * (5 - i) / 5 : 1; ctx.strokeStyle = sc; ctx.lineWidth = SWEEP_W * (i ? 1.4 : 1.1); ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(aa) * SWEEP_LEN, e.y + Math.sin(aa) * SWEEP_LEN); ctx.stroke(); } ctx.globalAlpha = 1; }
      ctx.restore(); }
    if(e.kind === 'tagger'){ // 꼬리표 얼룩: 머리 위 꼬리표 + 점선 끈 + 내 머리 위 폭탄
      const night = TH === 'night', cc = night ? '#FFB37A' : '#D9480F'; ctx.save(); ctx.fillStyle = cc; ctx.translate(e.x, e.y - e.r - 12); ctx.rotate(Math.sin(time * 4) * .3); ctx.fillRect(-6, -4, 12, 8); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-3, 0, 1.6, 0, TAU); ctx.fill(); ctx.restore(); ctx.save();
      if(e.gw > 0){ const k = 1 - e.gw / TAG_WARN; ctx.strokeStyle = cc; ctx.globalAlpha = .35 + .5 * k; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + (P.x - e.x) * k, e.y + (P.y - e.y) * k); ctx.stroke(); ctx.setLineDash([]); }
      if(P.tagBy === e && P.tagT > 0){ const bx = P.x, by = P.y - P.r - 22, pulse = 1 + .15 * Math.sin(time * (8 + (TAG_T - P.tagT) * 6)); ctx.globalAlpha = .3; ctx.strokeStyle = cc; ctx.lineWidth = 1.5; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
        ctx.fillStyle = night ? '#2A2A2E' : '#1F1F24'; ctx.beginPath(); ctx.arc(bx, by, 9 * pulse, 0, TAU); ctx.fill(); ctx.strokeStyle = cc; ctx.lineWidth = 2; ctx.stroke(); ctx.beginPath(); ctx.moveTo(bx + 5, by - 7); ctx.quadraticCurveTo(bx + 9, by - 13, bx + 13, by - 12); ctx.stroke(); ctx.fillStyle = '#FFD43B'; ctx.beginPath(); ctx.arc(bx + 13, by - 12, 2.5, 0, TAU); ctx.fill();
        ctx.fillStyle = '#FFFFFF'; ctx.font = '800 10px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(Math.ceil(P.tagT), bx, by + 3.5); }
      ctx.globalAlpha = 1; ctx.restore(); }
    if(e.kind === 'bouncer'){ // 튕김 얼룩: 머리 위 작은 공 + 점선 상자
      const night = TH === 'night', cc = night ? '#7FE0D2' : '#0E8A7E'; ctx.save(); ctx.fillStyle = cc; ctx.beginPath(); ctx.arc(e.x, e.y - e.r - 10 - Math.abs(Math.sin(time * 6)) * 6, 4, 0, TAU); ctx.fill();
      if(e.kBox && (e.kw > 0 || e.kBall)){ const b = e.kBox, k = e.kw > 0 ? 1 - e.kw / KB_WARN : 1; ctx.strokeStyle = cc; ctx.globalAlpha = e.kw > 0 ? .3 + .5 * k : .45; ctx.lineWidth = e.kw > 0 ? 2 : 3; ctx.setLineDash([9, 7]); ctx.strokeRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); ctx.setLineDash([]); }
      if(e.kBall && e.kBall.t > 0){ const s = e.kBall; ctx.globalAlpha = .25; ctx.strokeStyle = cc; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * .08, s.y - s.vy * .08); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.restore(); }
    if(e.kind === 'quadrant'){ // 사분면 얼룩: 머리 위 작은 십자 + 예고 땐 내 자리 네 칸(초록 안전 칸), 터진 뒤 잠깐 보라 칸
      const night = TH === 'night', cc = night ? '#B197FC' : '#5F3DC4', gc = night ? '#8CE99A' : '#2B8A3E'; ctx.save(); ctx.strokeStyle = cc; ctx.lineWidth = 2; const hx = e.x, hy = e.y - e.r - 12;
      ctx.strokeRect(hx - 6, hy - 6, 12, 12); ctx.beginPath(); ctx.moveTo(hx, hy - 6); ctx.lineTo(hx, hy + 6); ctx.moveTo(hx - 6, hy); ctx.lineTo(hx + 6, hy); ctx.stroke();
      if(e.qdFx > 0) e.qdFx -= 1 / 60;
      if(e.qdW > 0 || e.qdFx > 0){ const x = e.qdX, y = e.qdY, warn = e.qdW > 0;
        for(let q = 0; q < 4; q++){ const a0 = [0, Math.PI / 2, -Math.PI / 2, Math.PI][q], safe = q === e.qdA; if(!warn && safe) continue; // q: 0 오른아래, 1 왼아래, 2 오른위, 3 왼위
          const sa = q === 0 ? 0 : q === 1 ? Math.PI / 2 : q === 2 ? -Math.PI / 2 : Math.PI; ctx.globalAlpha = warn ? (safe ? .22 : .1 + .1 * Math.sin(time * 18)) : .35 * Math.max(0, e.qdFx / .35);
          ctx.fillStyle = safe ? gc : cc; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, QD_R, sa, sa + Math.PI / 2); ctx.closePath(); ctx.fill(); }
        if(warn){ ctx.globalAlpha = .75; ctx.setLineDash([7, 6]); ctx.beginPath(); ctx.arc(x, y, QD_R, 0, TAU); ctx.moveTo(x - QD_R, y); ctx.lineTo(x + QD_R, y); ctx.moveTo(x, y - QD_R); ctx.lineTo(x, y + QD_R); ctx.stroke(); ctx.setLineDash([]);
          const sa = e.qdA === 0 ? Math.PI / 4 : e.qdA === 1 ? Math.PI * 3 / 4 : e.qdA === 2 ? -Math.PI / 4 : -Math.PI * 3 / 4; ctx.globalAlpha = .95; ctx.fillStyle = gc; ctx.font = '800 14px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('안전', x + Math.cos(sa) * QD_R * .55, y + Math.sin(sa) * QD_R * .55 + 5);
          ctx.fillStyle = cc; ctx.fillText(e.qdW.toFixed(1), x, y - QD_R - 8); } }
      ctx.globalAlpha = 1; ctx.restore(); }
    if(e.kind === 'bead'){ // 구슬 얼룩: 머리 위 작은 구슬 셋, 창 땐 구슬 자리 셋(점선 원+구슬), 나→가장 가까운 구슬 점선, 문구와 시간 막대
      const night = TH === 'night', cc = night ? '#E599F7' : '#AE3EC9', on = e.bdW > 0 || e.bdT > 0; ctx.save();
      ctx.fillStyle = cc; for(let i = 0; i < 3; i++){ const a = time * 3 + i * TAU / 3; ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * 6, e.y - e.r - 12 + Math.sin(a) * 3, 2.6, 0, TAU); ctx.fill(); }
      if(on){ const ok = e.bdGot, k = e.bdT > 0 ? e.bdT / BD_T : 1, gc = ok ? (night ? '#8CE99A' : '#2F9E44') : cc;
        if(e.bdT > 0 && e.bdS && !ok){ let best = null, bd = 1e9; for(const b of e.bdS){ const dd = Math.hypot(P.x - b.x, P.y - b.y); if(dd < bd){ bd = dd; best = b; }
            ctx.globalAlpha = .6; ctx.strokeStyle = cc; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(b.x, b.y, BD_R, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
            ctx.globalAlpha = .95; ctx.fillStyle = cc; ctx.beginPath(); ctx.arc(b.x, b.y, 9 + Math.sin(time * 8) * 1.5, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(b.x - 3, b.y - 3, 3, 0, TAU); ctx.fill(); }
          if(best){ ctx.globalAlpha = .45; ctx.strokeStyle = cc; ctx.lineWidth = 1.5; ctx.setLineDash([3, 6]); ctx.beginPath(); ctx.moveTo(P.x, P.y); ctx.lineTo(best.x, best.y); ctx.stroke(); ctx.setLineDash([]); } }
        ctx.globalAlpha = 1; ctx.font = '800 12px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = gc; ctx.fillText(ok ? '좋아요, 구슬을 주웠어요!' : e.bdW > 0 ? '곧 구슬이 굴러가요' : '구슬 하나를 밟아요!', P.x, P.y - P.r - 22);
        if(e.bdT > 0){ ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40, 4); ctx.fillStyle = k < .3 ? '#E03131' : cc; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40 * k, 4); } }
      if(e.bdFx > 0){ ctx.globalAlpha = e.bdFx / .45 * .5; ctx.strokeStyle = cc; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + (1 - e.bdFx / .45) * 40, 0, TAU); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.restore(); }
    if(e.kind === 'loop'){ // 맴돌이 얼룩: 머리 위 작은 소용돌이, 창 땐 얼룩 둘레 점선 고리 + 내가 돈 만큼 채워지는 호(90°면 초록) + 문구와 시간 막대
      const night = TH === 'night', cc = night ? '#FFA94D' : '#D9480F', on = e.lpW > 0 || e.lpT > 0; ctx.save();
      ctx.strokeStyle = cc; ctx.lineWidth = 2; ctx.beginPath(); for(let i = 0; i <= 24; i++){ const t = i / 24 * TAU * 1.6 + time * 4, rr = 1 + i / 24 * 6; const x = e.x + Math.cos(t) * rr, y = e.y - e.r - 12 + Math.sin(t) * rr; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
      if(on){ const ok = e.lpT > 0 && loopOn(e), k = e.lpT > 0 ? e.lpT / LP_T : 1, R = Math.max(60, Math.min(200, Math.hypot(P.x - e.x, P.y - e.y))), gc = ok ? (night ? '#8CE99A' : '#2F9E44') : cc;
        ctx.globalAlpha = .5; ctx.strokeStyle = cc; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(e.x, e.y, R, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        if(e.lpT > 0 && e.lpA !== undefined){ const sw = Math.max(-LP_ARC, Math.min(LP_ARC, e.lpS || 0)); ctx.globalAlpha = .85; ctx.strokeStyle = gc; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(e.x, e.y, R, e.lpA - sw, e.lpA, sw < 0); ctx.stroke(); }
        ctx.globalAlpha = 1; ctx.font = '800 12px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = gc; ctx.fillText(ok ? '좋아요, 한 바퀴 돌았어요!' : e.lpW > 0 ? '곧 돌아요 · 옆으로!' : `얼룩 둘레를 돌아요 ${Math.round(Math.abs(e.lpS || 0) * 180 / Math.PI)}°/90°`, P.x, P.y - P.r - 22);
        if(e.lpT > 0){ ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40, 4); ctx.fillStyle = k < .3 ? '#E03131' : cc; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40 * k, 4); } }
      if(e.lpFx > 0){ ctx.globalAlpha = e.lpFx / .45 * .5; ctx.strokeStyle = cc; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + (1 - e.lpFx / .45) * 40, 0, TAU); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.restore(); }
    if(e.kind === 'flee'){ // 술래 얼룩: 머리 위 흔드는 작은 손, 창 땐 나에게서 얼룩 반대쪽으로 점선 화살(달아나면 초록) + 문구와 시간 막대
      const night = TH === 'night', cc = night ? '#66D9E8' : '#0C8599', on = e.flW > 0 || e.flT > 0; ctx.save();
      ctx.save(); ctx.translate(e.x, e.y - e.r - 13); ctx.rotate(Math.sin(time * 12) * .3); ctx.fillStyle = cc; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, TAU); ctx.fill(); for(let f = -2; f <= 1; f++) ctx.fillRect(f * 2.4 - .9, -9, 1.8, 6); ctx.restore();
      if(on){ const ok = e.flT > 0 && fleeOn(e), k = e.flT > 0 ? e.flT / FL_T : 1, a = Math.atan2(P.y - e.y, P.x - e.x), L = 70, gc = ok ? (night ? '#8CE99A' : '#2F9E44') : cc;
        ctx.globalAlpha = .65; ctx.strokeStyle = gc; ctx.lineWidth = 2.5; ctx.setLineDash([7, 5]); ctx.beginPath(); ctx.moveTo(P.x + Math.cos(a) * (P.r + 4), P.y + Math.sin(a) * (P.r + 4)); ctx.lineTo(P.x + Math.cos(a) * (P.r + 4 + L), P.y + Math.sin(a) * (P.r + 4 + L)); ctx.stroke(); ctx.setLineDash([]);
        const tx = P.x + Math.cos(a) * (P.r + 4 + L), ty = P.y + Math.sin(a) * (P.r + 4 + L); ctx.fillStyle = gc; ctx.beginPath(); ctx.moveTo(tx + Math.cos(a) * 8, ty + Math.sin(a) * 8); ctx.lineTo(tx + Math.cos(a + 2.5) * 8, ty + Math.sin(a + 2.5) * 8); ctx.lineTo(tx + Math.cos(a - 2.5) * 8, ty + Math.sin(a - 2.5) * 8); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
        ctx.font = '800 12px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = gc; ctx.fillText(ok ? '좋아요, 그대로 달아나요!' : '얼룩에게서 달아나요!', P.x, P.y - P.r - 22);
        if(e.flT > 0){ ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40, 4); ctx.fillStyle = k < .3 ? '#E03131' : cc; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40 * k, 4); } }
      if(e.flFx > 0){ ctx.globalAlpha = e.flFx / .45 * .5; ctx.strokeStyle = cc; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + (1 - e.flFx / .45) * 40, 0, TAU); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.restore(); }
    if(e.kind === 'crowd'){ // 인파 얼룩: 머리 위 두리번거리는 돋보기, 창 땐 가장 가까운 다른 얼룩 둘레에 숨을 자리 점선 원(들어가면 초록) + 문구와 시간 막대
      const night = TH === 'night', cc = night ? '#B197FC' : '#5F3DC4', on = e.cwW > 0 || e.cwT > 0; ctx.save(); const hx = e.x + Math.sin(time * 4) * 5, hy = e.y - e.r - 14;
      ctx.strokeStyle = cc; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hx, hy, 5, 0, TAU); ctx.moveTo(hx + 3.5, hy + 3.5); ctx.lineTo(hx + 8, hy + 8); ctx.stroke();
      if(on){ const m = crowdMate(e), ok = e.cwT > 0 && !!m, k = e.cwT > 0 ? e.cwT / CW_T : 1, gc = ok ? (night ? '#8CE99A' : '#2F9E44') : cc;
        let near = null, nd = 1e9; for(const o of enemies){ if(o === e || o.dead || o.hp <= 0) continue; const dd = Math.hypot(o.x - P.x, o.y - P.y); if(dd < nd){ nd = dd; near = o; } }
        if(near && nd < 600){ ctx.globalAlpha = .6; ctx.strokeStyle = gc; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.arc(near.x, near.y, near.r + CW_R, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
        ctx.font = '800 12px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = gc; ctx.fillText(ok ? '좋아요, 군중 속에 숨었어요!' : '다른 얼룩 곁으로 섞여요!', P.x, P.y - P.r - 22);
        if(e.cwT > 0){ ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40, 4); ctx.fillStyle = k < .3 ? '#E03131' : cc; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40 * k, 4); } }
      if(e.cwFx > 0){ ctx.globalAlpha = e.cwFx / .45 * .5; ctx.strokeStyle = cc; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + (1 - e.cwFx / .45) * 40, 0, TAU); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.restore(); }
    if(e.kind === 'dare'){ // 맞불 얼룩: 머리 위 작은 불꽃, 창 땐 나→얼룩 점선 화살(달려들면 초록) + 문구와 시간 막대
      const night = TH === 'night', cc = night ? '#FAA2C1' : '#C2255C', on = e.dfW > 0 || e.dfT > 0; ctx.save(); const hx = e.x, hy = e.y - e.r - 13, fl = 1 + .15 * Math.sin(time * 14);
      ctx.fillStyle = cc; ctx.beginPath(); ctx.moveTo(hx, hy - 8 * fl); ctx.quadraticCurveTo(hx + 6, hy - 1, hx, hy + 4); ctx.quadraticCurveTo(hx - 6, hy - 1, hx, hy - 8 * fl); ctx.fill(); ctx.fillStyle = night ? '#FFE066' : '#FAB005'; ctx.beginPath(); ctx.arc(hx, hy + 1, 2, 0, TAU); ctx.fill();
      if(on){ const ok = e.dfT > 0 && dareOn(e), k = e.dfT > 0 ? e.dfT / DF_T : 1, a = Math.atan2(e.y - P.y, e.x - P.x), L = Math.max(0, Math.hypot(e.x - P.x, e.y - P.y) - e.r - P.r - 10), gc = ok ? (night ? '#8CE99A' : '#2F9E44') : cc;
        ctx.globalAlpha = .65; ctx.strokeStyle = gc; ctx.lineWidth = 2.5; ctx.setLineDash([7, 5]); ctx.beginPath(); ctx.moveTo(P.x + Math.cos(a) * (P.r + 4), P.y + Math.sin(a) * (P.r + 4)); ctx.lineTo(P.x + Math.cos(a) * (P.r + 4 + L), P.y + Math.sin(a) * (P.r + 4 + L)); ctx.stroke(); ctx.setLineDash([]);
        const tx = P.x + Math.cos(a) * (P.r + 4 + L), ty = P.y + Math.sin(a) * (P.r + 4 + L); ctx.fillStyle = gc; ctx.beginPath(); ctx.moveTo(tx + Math.cos(a) * 8, ty + Math.sin(a) * 8); ctx.lineTo(tx + Math.cos(a + 2.5) * 8, ty + Math.sin(a + 2.5) * 8); ctx.lineTo(tx + Math.cos(a - 2.5) * 8, ty + Math.sin(a - 2.5) * 8); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
        ctx.font = '800 12px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = gc; ctx.fillText(ok ? '좋아요, 그대로 돌진!' : '얼룩 쪽으로 달려들어요!', P.x, P.y - P.r - 22);
        if(e.dfT > 0){ ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40, 4); ctx.fillStyle = k < .3 ? '#E03131' : cc; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40 * k, 4); } }
      if(e.dfFx > 0){ ctx.globalAlpha = e.dfFx / .45 * .5; ctx.strokeStyle = cc; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + (1 - e.dfFx / .45) * 40, 0, TAU); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.restore(); }
    if(e.kind === 'shade'){ // 그늘 얼룩: 머리 위 작은 해, 창 땐 등 뒤 부채꼴 그늘(안이면 초록) + '얼룩 등 뒤 그늘로!'와 시간 막대
      const night = TH === 'night', cc = night ? '#FFD43B' : '#E67700', on = e.sdW > 0 || e.sdT > 0; ctx.save(); const hx = e.x, hy = e.y - e.r - 12;
      ctx.fillStyle = cc; ctx.beginPath(); ctx.arc(hx, hy, 4.5, 0, TAU); ctx.fill(); ctx.strokeStyle = cc; ctx.lineWidth = 1.5; for(let i = 0; i < 8; i++){ const a = i * TAU / 8 + time; ctx.beginPath(); ctx.moveTo(hx + Math.cos(a) * 6.5, hy + Math.sin(a) * 6.5); ctx.lineTo(hx + Math.cos(a) * 9, hy + Math.sin(a) * 9); ctx.stroke(); }
      if(on && e.sdA != null){ const inn = shadeIn(e), k = e.sdT > 0 ? e.sdT / SD_T : 1, b = e.sdA + Math.PI; ctx.globalAlpha = inn ? .22 : .14 + .05 * Math.sin(time * 8); ctx.fillStyle = inn ? (night ? '#8CE99A' : '#2F9E44') : (night ? '#495057' : '#343A40'); ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.arc(e.x, e.y, SD_R, b - SD_A, b + SD_A); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = .6; ctx.strokeStyle = inn ? (night ? '#8CE99A' : '#2F9E44') : cc; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
        ctx.font = '800 12px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = inn ? (night ? '#8CE99A' : '#2F9E44') : cc; ctx.fillText(inn ? '좋아요, 그늘이에요' : '얼룩 등 뒤 그늘로!', P.x, P.y - P.r - 22);
        if(e.sdT > 0){ ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40, 4); ctx.fillStyle = k < .3 ? '#E03131' : cc; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40 * k, 4); } }
      if(e.sdFx > 0){ ctx.globalAlpha = e.sdFx / .45 * .5; ctx.strokeStyle = cc; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + (1 - e.sdFx / .45) * 40, 0, TAU); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.restore(); }
    if(e.kind === 'peekaboo'){ // 숨바꼭질 얼룩: 머리 위 두 손(눈 가림), 창 땐 나를 향한 점선 눈길(가리면 초록) + '다른 얼룩 뒤로 숨어요!'와 시간 막대
      const night = TH === 'night', cc = night ? '#66D9E8' : '#0C8599', on = e.pbW > 0 || e.pbT > 0; ctx.save(); const hx = e.x, hy = e.y - e.r - 12; ctx.fillStyle = cc;
      for(const sd of [-1, 1]){ ctx.beginPath(); ctx.ellipse(hx + sd * 6, hy, 5, 6.5, sd * .3, 0, TAU); ctx.fill(); }
      if(on){ const c = pbCover(e), k = e.pbT > 0 ? e.pbT / PB_T : 1; ctx.strokeStyle = c ? (night ? '#8CE99A' : '#2F9E44') : cc; ctx.globalAlpha = .7; ctx.lineWidth = 2.5; ctx.setLineDash([7, 6]); ctx.lineDashOffset = -time * 40; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(c ? c.x : P.x, c ? c.y : P.y); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
        ctx.font = '800 12px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = c ? (night ? '#8CE99A' : '#2F9E44') : cc; ctx.fillText(c ? '좋아요, 숨었어요' : '다른 얼룩 뒤로 숨어요!', P.x, P.y - P.r - 22);
        if(e.pbT > 0){ ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40, 4); ctx.fillStyle = k < .3 ? '#E03131' : cc; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40 * k, 4); } }
      if(e.pbFx > 0){ ctx.globalAlpha = e.pbFx / .45 * .5; ctx.strokeStyle = cc; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 40 * (1.5 - e.pbFx / .45), 0, TAU); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.restore(); }
    if(e.kind === 'glutton'){ // 먹보 얼룩: 머리 위 숟가락·그릇, 창 땐 크게 벌린 입 + '다른 얼룩을 지워요!'와 시간 막대
      const night = TH === 'night', cc = night ? '#FFA94D' : '#D9480F', on = e.glW > 0 || e.glT > 0; ctx.save(); const hx = e.x, hy = e.y - e.r - 12; ctx.strokeStyle = cc; ctx.fillStyle = cc; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(hx, hy - 2, 7, 0, Math.PI); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(hx + 9, hy - 12); ctx.lineTo(hx + 4, hy - 3); ctx.stroke(); ctx.beginPath(); ctx.ellipse(hx + 10, hy - 13, 2.2, 3, .5, 0, TAU); ctx.fill();
      if(on){ const k = e.glT > 0 ? e.glT / GL_T : 1; ctx.fillStyle = night ? '#2B0A00' : '#5C1A00'; ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * .25, e.r * .5, e.r * (e.glT > 0 ? .4 + .08 * Math.sin(time * 14) : .2), 0, 0, TAU); ctx.fill();
        ctx.font = '800 12px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = cc; ctx.fillText('다른 얼룩을 지워 줘요!', P.x, P.y - P.r - 22);
        if(e.glT > 0){ ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40, 4); ctx.fillStyle = k < .3 ? '#E03131' : cc; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40 * k, 4); } }
      if(e.glFx > 0){ ctx.globalAlpha = e.glFx / .45 * .5; ctx.strokeStyle = cc; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 40 * (1.5 - e.glFx / .45), 0, TAU); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.restore(); }
    if(e.kind === 'wink'){ // 윙크 얼룩: 머리 위 눈(평소 감음, 윙크 직전 하트) + 창 땐 나→얼룩 점선 화살(바라보면 초록)과 시간 막대
      const night = TH === 'night', cc = night ? '#F783AC' : '#E64980', on = e.wkW > 0 || e.wkT > 0; ctx.save(); const hx = e.x, hy = e.y - e.r - 12; ctx.strokeStyle = cc; ctx.fillStyle = cc; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      if(on && e.wkT > 0 && e.wkT < .4){ ctx.beginPath(); ctx.moveTo(hx, hy + 5); ctx.bezierCurveTo(hx - 9, hy - 2, hx - 4, hy - 9, hx, hy - 4); ctx.bezierCurveTo(hx + 4, hy - 9, hx + 9, hy - 2, hx, hy + 5); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(hx - 5, hy, 3.5, Math.PI * .15, Math.PI * .85); ctx.stroke(); if(on){ ctx.beginPath(); ctx.arc(hx + 5, hy, 3.2, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(hx + 5, hy, 1.4, 0, TAU); ctx.fill(); } else { ctx.beginPath(); ctx.arc(hx + 5, hy, 3.5, Math.PI * .15, Math.PI * .85); ctx.stroke(); } }
      if(on){ const ok = gazeMeet(e), k = e.wkT > 0 ? e.wkT / WK_T : 1, a = Math.atan2(e.y - P.y, e.x - P.x), L = Math.min(90, Math.hypot(e.x - P.x, e.y - P.y) - e.r - 6); ctx.globalAlpha = .9; ctx.strokeStyle = ok ? '#2F9E44' : '#E03131'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(P.x, P.y); ctx.lineTo(P.x + Math.cos(a) * L, P.y + Math.sin(a) * L); ctx.stroke(); ctx.setLineDash([]);
        ctx.font = '800 12px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = ok ? '#2F9E44' : cc; ctx.fillText(ok ? '좋아요, 그대로 봐요' : '얼룩 쪽을 바라봐요!', P.x, P.y - P.r - 22);
        if(e.wkT > 0){ ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40, 4); ctx.fillStyle = k < .35 ? '#E03131' : cc; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40 * k, 4); } }
      if(e.wkFx > 0){ ctx.globalAlpha = e.wkFx / .45 * .5; ctx.strokeStyle = cc; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 40 * (1.5 - e.wkFx / .45), 0, TAU); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.restore(); }
    if(e.kind === 'tiptoe'){ // 발끝 얼룩: 머리 위 쫑긋한 귀 둘(듣는 중엔 크게) + 창 땐 내 머리 위 '대시 금지' 표지와 남은 시간 막대
      const night = TH === 'night', cc = night ? '#B197FC' : '#6741D9', on = e.ttW > 0 || e.ttT > 0; ctx.save(); const hx = e.x, hy = e.y - e.r - 8, eh = on ? 12 : 6; ctx.fillStyle = cc;
      for(const sg of [-1, 1]){ ctx.beginPath(); ctx.ellipse(hx + sg * 6, hy - eh / 2, 3, eh / 2, sg * .25, 0, TAU); ctx.fill(); }
      if(on){ const k = e.ttT > 0 ? e.ttT / TT_T : 1, bx = P.x, by = P.y - P.r - 34; ctx.globalAlpha = e.ttT > 0 ? .95 : .45 + .4 * Math.sin(time * 20);
        ctx.strokeStyle = '#E03131'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(bx, by, 11, 0, TAU); ctx.stroke(); ctx.fillStyle = cc; ctx.beginPath(); ctx.moveTo(bx - 6, by - 4); ctx.lineTo(bx + 2, by - 4); ctx.lineTo(bx + 2, by - 7); ctx.lineTo(bx + 7, by); ctx.lineTo(bx + 2, by + 7); ctx.lineTo(bx + 2, by + 4); ctx.lineTo(bx - 6, by + 4); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(bx - 8, by + 8); ctx.lineTo(bx + 8, by - 8); ctx.stroke();
        ctx.font = '800 12px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = cc; ctx.fillText(e.ttT > 0 ? '대시 참기!' : '살금살금…', bx, by - 16);
        if(e.ttT > 0){ ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40, 4); ctx.fillStyle = k < .35 ? '#2F9E44' : cc; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40 * k, 4); } }
      if(e.ttFx > 0){ ctx.globalAlpha = e.ttFx / .45 * .5; ctx.strokeStyle = cc; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(P.x, P.y, 60 * (1.5 - e.ttFx / .45 * .5), 0, TAU); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.restore(); }
    if(e.kind === 'zigzag'){ // 갈지자 얼룩: 머리 위 지그재그 번개 + 예고 땐 내 발밑 좌우 화살·바꾼 칸 2개, 바깥 위험 원, 시간 막대
      const night = TH === 'night', cc = night ? '#FFC078' : '#F08C00'; ctx.save(); const hx = e.x, hy = e.y - e.r - 12, wob = e.zzW > 0 ? Math.sin(time * 18) * 3 : 0; ctx.strokeStyle = cc; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(hx - 10 + wob, hy - 4); ctx.lineTo(hx - 4 + wob, hy + 4); ctx.lineTo(hx + 2 + wob, hy - 4); ctx.lineTo(hx + 8 + wob, hy + 4); ctx.stroke();
      if(e.zzW > 0){ const k = e.zzW / ZZ_WARN; ctx.globalAlpha = .14; ctx.fillStyle = '#E03131'; ctx.beginPath(); ctx.arc(e.x, e.y, ZZ_FAR, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = .9; ctx.setLineDash([8, 6]); ctx.strokeStyle = '#E03131'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, ZZ_FAR, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        const px = P.x, py = P.y + 26; ctx.fillStyle = cc; for(const sg of [-1, 1]){ const lit = e.zzS === sg; ctx.globalAlpha = lit ? .95 : .4; ctx.beginPath(); ctx.moveTo(px + sg * 34, py); ctx.lineTo(px + sg * 20, py - 8); ctx.lineTo(px + sg * 20, py + 8); ctx.closePath(); ctx.fill(); }
        ctx.globalAlpha = .95; for(let i = 0; i < ZZ_N; i++){ ctx.beginPath(); ctx.arc(px - 6 + i * 12, py, 4, 0, Math.PI * 2); if(i < e.zzN){ ctx.fillStyle = '#2F9E44'; ctx.fill(); } else { ctx.strokeStyle = cc; ctx.lineWidth = 2; ctx.stroke(); } }
        ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40, 4); ctx.fillStyle = k < .35 ? '#E03131' : cc; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40 * k, 4); }
      if(e.zzFx > 0){ ctx.globalAlpha = e.zzFx / .45 * .4; ctx.strokeStyle = cc; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(e.x, e.y, ZZ_FAR * (1 - e.zzFx / .45 * .5), 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore(); }
    if(e.kind === 'compass'){ // 나침반 얼룩: 머리 위 둥근 나침반 + 예고 땐 내 발밑에서 바늘 쪽으로 뻗은 화살과 80 선, 바깥 위험 원, 시간 막대
      const night = TH === 'night', cc = night ? '#74C0FC' : '#1971C2'; ctx.save(); const hx = e.x, hy = e.y - e.r - 12, na = e.cpW > 0 ? Math.atan2(CP_DIRS[e.cpD][1], CP_DIRS[e.cpD][0]) : time * 2.5;
      ctx.fillStyle = night ? '#1B2B3A' : '#FFFFFF'; ctx.strokeStyle = cc; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hx, hy, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#E03131'; ctx.beginPath(); ctx.moveTo(hx + Math.cos(na) * 7, hy + Math.sin(na) * 7); ctx.lineTo(hx + Math.cos(na + 1.9) * 3, hy + Math.sin(na + 1.9) * 3); ctx.lineTo(hx + Math.cos(na - 1.9) * 3, hy + Math.sin(na - 1.9) * 3); ctx.closePath(); ctx.fill();
      if(e.cpW > 0){ const k = e.cpW / CP_WARN, [ux, uy] = CP_DIRS[e.cpD], mv = (P.x - e.cpX) * ux + (P.y - e.cpY) * uy, ok = mv >= CP_MOVE; ctx.globalAlpha = .14; ctx.fillStyle = '#E03131'; ctx.beginPath(); ctx.arc(e.x, e.y, CP_FAR, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = .9; ctx.setLineDash([8, 6]); ctx.strokeStyle = '#E03131'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, CP_FAR, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        const ax = e.cpX + ux * CP_MOVE, ay = e.cpY + uy * CP_MOVE; ctx.strokeStyle = ok ? '#2F9E44' : cc; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(e.cpX, e.cpY); ctx.lineTo(ax, ay); ctx.stroke(); ctx.fillStyle = ok ? '#2F9E44' : cc; ctx.beginPath(); ctx.moveTo(ax + ux * 14, ay + uy * 14); ctx.lineTo(ax - uy * 9, ay + ux * 9); ctx.lineTo(ax + uy * 9, ay - ux * 9); ctx.closePath(); ctx.fill();
        ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ax - uy * 22, ay + ux * 22); ctx.lineTo(ax + uy * 22, ay - ux * 22); ctx.stroke();
        ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40, 4); ctx.fillStyle = k < .35 ? '#E03131' : cc; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40 * k, 4); }
      if(e.cpFx > 0){ ctx.globalAlpha = e.cpFx / .45 * .4; ctx.strokeStyle = cc; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(e.x, e.y, CP_FAR * (1 - e.cpFx / .45 * .5), 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore(); }
    if(e.kind === 'hoop'){ // 훌라후프 얼룩: 허리에 도는 작은 후프 + 예고 땐 안전한 초록 띠(150~210)와 바깥 위험 원(460), 시간 막대
      const night = TH === 'night', cc = night ? '#63E6BE' : '#0CA678'; ctx.save(); ctx.strokeStyle = cc; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(e.x, e.y + 2, e.r + 7, 5, Math.sin(time * 9) * .25, 0, Math.PI * 2); ctx.stroke();
      if(e.hpW > 0){ const k = e.hpW / HP_WARN, rm = (HP_R0 + HP_R1) / 2; ctx.globalAlpha = .18; ctx.fillStyle = '#E03131'; ctx.beginPath(); ctx.arc(e.x, e.y, HP_FAR, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = .55 + .2 * Math.sin(time * 16); ctx.strokeStyle = cc; ctx.lineWidth = HP_R1 - HP_R0; ctx.beginPath(); ctx.arc(e.x, e.y, rm, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = .9; ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.strokeStyle = '#E03131'; ctx.beginPath(); ctx.arc(e.x, e.y, HP_FAR, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40, 4); ctx.fillStyle = k < .35 ? '#E03131' : cc; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40 * k, 4); }
      if(e.hpFx > 0){ ctx.globalAlpha = e.hpFx / .45 * .5; ctx.strokeStyle = cc; ctx.lineWidth = HP_R1 - HP_R0; ctx.beginPath(); ctx.arc(e.x, e.y, (HP_R0 + HP_R1) / 2, 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore(); }
    if(e.kind === 'carousel'){ // 회전목마 얼룩: 머리 위 작은 지붕 + 예고·창 땐 내가 도는 길(점선 원)과 돈 만큼 채운 호, 시간 막대
      const night = TH === 'night', cc = night ? '#E599F7' : '#AE3EC9'; ctx.save(); const hx = e.x, hy = e.y - e.r - 10;
      ctx.fillStyle = cc; ctx.beginPath(); ctx.moveTo(hx - 10, hy); ctx.lineTo(hx, hy - 9); ctx.lineTo(hx + 10, hy); ctx.closePath(); ctx.fill(); ctx.strokeStyle = cc; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(hx - 6, hy); ctx.lineTo(hx - 6, hy + 5); ctx.moveTo(hx + 6, hy); ctx.lineTo(hx + 6, hy + 5); ctx.stroke();
      if(e.cgW > 0 || e.cgT > 0){ const on = e.cgT > 0, k = on ? e.cgT / CG_T : 1, rr = Math.max(60, Math.min(260, Math.hypot(P.x - e.x, P.y - e.y))); ctx.globalAlpha = on ? .45 : .2 + .2 * Math.sin(time * 20); ctx.strokeStyle = cc; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.arc(e.x, e.y, rr, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        if(on){ const p = Math.min(1, Math.abs(e.cgSum || 0) / CG_ARC), a0 = e.cgA - (e.cgSum || 0); ctx.globalAlpha = .9; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(e.x, e.y, rr, Math.min(a0, e.cgA), Math.max(a0, e.cgA)); ctx.stroke();
          ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40, 4); ctx.fillStyle = k < .35 ? '#E03131' : cc; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40 * k, 4);
          ctx.globalAlpha = .95; ctx.font = '800 12px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = cc; ctx.fillText(`빙 돌아요 ${Math.round(p * 270)}°/270°`, e.x, e.y - e.r - 26); }
        else { ctx.globalAlpha = .95; ctx.font = '800 12px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = cc; ctx.fillText('돌아!', e.x, e.y - e.r - 26); } }
      ctx.globalAlpha = 1; ctx.restore(); }
    if(e.kind === 'drum'){ // 북 얼룩: 머리 위 작은 북 + 예고·창 땐 울림 범위 원과 맞힌 횟수
      const night = TH === 'night', cc = night ? '#FFA8A8' : '#C92A2A'; ctx.save(); const hx = e.x, hy = e.y - e.r - 12;
      ctx.fillStyle = cc; ctx.fillRect(hx - 8, hy - 4, 16, 9); ctx.fillStyle = '#FFF4E6'; ctx.beginPath(); ctx.ellipse(hx, hy - 4, 8, 2.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = cc; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(hx + 4, hy - 12); ctx.lineTo(hx + 1, hy - 5); ctx.stroke();
      if(e.drW > 0 || e.drT > 0){ const on = e.drT > 0, k = on ? e.drT / DR_T : 1; ctx.globalAlpha = on ? .35 + .25 * (1 - k) : .2 + .2 * Math.sin(time * 20); ctx.strokeStyle = cc; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.arc(e.x, e.y, DR_R, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        ctx.globalAlpha = .95; ctx.lineWidth = 1.5; for(let i = 0; i < DR_HITS; i++){ ctx.beginPath(); ctx.arc(e.x - 12 + i * 12, e.y - e.r - 34, 4.5, 0, Math.PI * 2); if(i < (e.drN || 0)){ ctx.fillStyle = cc; ctx.fill(); } else { ctx.strokeStyle = cc; ctx.stroke(); } }
        if(on){ ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40, 4); ctx.fillStyle = k < .35 ? '#E03131' : cc; ctx.fillRect(e.x - 20, e.y + e.r + 6, 40 * k, 4); }
        ctx.font = '800 12px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = cc; ctx.fillText(on ? '세 번 때려요!' : '두드려!', e.x, e.y - e.r - 44); }
      ctx.globalAlpha = 1; ctx.restore(); }
    if(e.kind === 'hurdle'){ // 허들 얼룩: 머리 위 작은 허들 + 예고·창 땐 내 발밑 주황 허들과 남은 시간 막대
      const night = TH === 'night', cc = night ? '#FFC078' : '#E67700'; ctx.save(); ctx.strokeStyle = cc; ctx.lineWidth = 2; const hx = e.x, hy = e.y - e.r - 12;
      ctx.beginPath(); ctx.moveTo(hx - 7, hy + 5); ctx.lineTo(hx - 7, hy - 4); ctx.moveTo(hx + 7, hy + 5); ctx.lineTo(hx + 7, hy - 4); ctx.moveTo(hx - 9, hy - 3); ctx.lineTo(hx + 9, hy - 3); ctx.stroke();
      if(e.hdW > 0 || e.hdT > 0){ const on = e.hdT > 0, k = on ? e.hdT / HD_T : 1, bx = P.x, by = P.y + P.r + 4; ctx.globalAlpha = on ? .9 : .4 + .4 * Math.sin(time * 20); ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(bx - 22, by + 8); ctx.lineTo(bx - 22, by - 6); ctx.moveTo(bx + 22, by + 8); ctx.lineTo(bx + 22, by - 6); ctx.stroke(); ctx.fillStyle = cc; for(let i = 0; i < 4; i++){ ctx.fillStyle = i % 2 ? '#FFFFFF' : cc; ctx.fillRect(bx - 24 + i * 12, by - 8, 12, 5); }
        if(on){ ctx.globalAlpha = .85; ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(bx - 24, by + 11, 48, 4); ctx.fillStyle = k < .35 ? '#E03131' : cc; ctx.fillRect(bx - 24, by + 11, 48 * k, 4); }
        ctx.globalAlpha = .95; ctx.font = '800 12px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = cc; ctx.fillText(on ? '대시로 넘어요!' : '뛰어!', P.x, P.y - P.r - 22); }
      ctx.globalAlpha = 1; ctx.restore(); }
    if(e.kind === 'gaze'){ // 눈맞춤 얼룩: 머리 위 눈(예고·노려볼 땐 크게 뜸) + 노려볼 땐 내가 보는 쪽 부채꼴(마주치면 빨강)
      const night = TH === 'night', cc = night ? '#F783AC' : '#C2255C', on = e.gzW > 0 || e.gzT > 0; ctx.save(); ctx.strokeStyle = cc; ctx.lineWidth = 2; const hx = e.x, hy = e.y - e.r - 12, ew = on ? 11 : 7, eh = on ? (e.gzT > 0 ? 7 : 3 + 4 * (1 - e.gzW / GZ_WARN)) : 2.5;
      ctx.fillStyle = night ? '#1B1B2A' : '#FFFFFF'; ctx.beginPath(); ctx.ellipse(hx, hy, ew, eh, 0, 0, TAU); ctx.fill(); ctx.stroke();
      if(on){ const a = Math.atan2(P.y - hy, P.x - hx); ctx.fillStyle = cc; ctx.beginPath(); ctx.arc(hx + Math.cos(a) * 3, hy + Math.sin(a) * Math.min(3, eh - 1), Math.min(3.5, eh), 0, TAU); ctx.fill(); }
      if(e.gzT > 0){ const meet = gazeMeet(e), f = P.face || 0; ctx.globalAlpha = .22; ctx.fillStyle = meet ? '#E03131' : (night ? '#8CE99A' : '#2B8A3E'); ctx.beginPath(); ctx.moveTo(P.x, P.y); ctx.arc(P.x, P.y, 80, f - GZ_A, f + GZ_A); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = .55; ctx.setLineDash([4, 6]); ctx.strokeStyle = cc; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(P.x, P.y); ctx.stroke(); ctx.setLineDash([]);
        ctx.globalAlpha = .95; ctx.font = '800 12px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = cc; ctx.fillText('👁 ' + e.gzT.toFixed(1), P.x, P.y - P.r - 22); }
      else if(e.gzW > 0){ ctx.globalAlpha = .5 + .4 * Math.sin(time * 20); ctx.font = '800 13px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = cc; ctx.fillText('🙈', P.x, P.y - P.r - 22); }
      ctx.globalAlpha = 1; ctx.restore(); }
    if(e.kind === 'leash'){ // 목줄 얼룩: 머리 위 작은 고리 + 말뚝·목줄·버틸 원
      const night = TH === 'night', cc = night ? '#66D9E8' : '#0B7285'; ctx.save(); ctx.strokeStyle = cc; ctx.lineWidth = 2; const hx = e.x, hy = e.y - e.r - 12;
      ctx.beginPath(); ctx.arc(hx, hy, 5, 0, TAU); ctx.moveTo(hx + 5, hy); ctx.quadraticCurveTo(hx + 12, hy - 8, hx + 14, hy + 2); ctx.stroke();
      if(e.lsW > 0){ ctx.globalAlpha = .4 + .4 * Math.sin(time * 20); ctx.font = '800 13px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = cc; ctx.fillText('🪢', P.x, P.y - P.r - 22); ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(e.lsX, e.lsY, LS_R, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
      if(e.lsT > 0){ const x = e.lsX, y = e.lsY, dd = Math.hypot(P.x - x, P.y - y), k = Math.min(1, dd / LS_R); ctx.globalAlpha = .12; ctx.fillStyle = cc; ctx.beginPath(); ctx.arc(x, y, LS_R, 0, TAU); ctx.fill();
        ctx.globalAlpha = .7; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, LS_R, 0, TAU); ctx.stroke(); ctx.fillStyle = cc; ctx.globalAlpha = .9; ctx.fillRect(x - 3, y - 10, 6, 14);
        ctx.strokeStyle = k > .8 ? '#E03131' : cc; ctx.lineWidth = 2 + k * 1.5; ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.quadraticCurveTo((x + P.x) / 2, (y + P.y) / 2 + 20 * (1 - k), P.x, P.y); ctx.stroke();
        ctx.font = '800 12px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = cc; ctx.fillText(e.lsT.toFixed(1), x, y + LS_R + 14); }
      ctx.restore(); }
    if(e.kind === 'scope'){ // 조준경 얼룩: 머리 위 작은 과녁 + 조준선(따라올 땐 점선, 멈추면 진하게 깜빡)
      const night = TH === 'night', cc = night ? '#FFA94D' : '#D9480F'; ctx.save(); ctx.strokeStyle = cc; ctx.lineWidth = 2; const hx = e.x, hy = e.y - e.r - 12;
      ctx.beginPath(); ctx.arc(hx, hy, 6, 0, TAU); ctx.moveTo(hx - 9, hy); ctx.lineTo(hx + 9, hy); ctx.moveTo(hx, hy - 9); ctx.lineTo(hx, hy + 9); ctx.stroke();
      if(e.scW > 0){ ctx.globalAlpha = .4 + .4 * Math.sin(time * 20); ctx.font = '800 13px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = cc; ctx.fillText('🎯', P.x, P.y - P.r - 22); }
      if(e.scT > 0 || e.scL > 0){ const x = e.scX, y = e.scY, lk = e.scL > 0; ctx.globalAlpha = lk ? .55 + .4 * Math.sin(time * 40) : .7; ctx.lineWidth = lk ? 3.5 : 2.5; ctx.setLineDash(lk ? [] : [6, 5]);
        ctx.beginPath(); ctx.arc(x, y, SC_R, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.moveTo(x - SC_R - 10, y); ctx.lineTo(x - 8, y); ctx.moveTo(x + 8, y); ctx.lineTo(x + SC_R + 10, y); ctx.moveTo(x, y - SC_R - 10); ctx.lineTo(x, y - 8); ctx.moveTo(x, y + 8); ctx.lineTo(x, y + SC_R + 10); ctx.stroke();
        if(lk){ ctx.globalAlpha = .18; ctx.fillStyle = cc; ctx.beginPath(); ctx.arc(x, y, SC_R, 0, TAU); ctx.fill(); }
        ctx.globalAlpha = .25; ctx.setLineDash([3, 6]); ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]); }
      ctx.restore(); }
    if(e.kind === 'tracks'){ // 발자국 얼룩: 머리 위 작은 발자국 둘 + 내 발자국(점점 진해지다 터짐)
      const night = TH === 'night', cc = night ? '#B197FC' : '#5F3DC4'; ctx.save(); ctx.fillStyle = cc; const hx = e.x, hy = e.y - e.r - 12;
      for(const [ox, oy, a] of [[-5, 2, -.3], [5, -3, .3]]){ ctx.beginPath(); ctx.ellipse(hx + ox, hy + oy, 3, 5, a, 0, TAU); ctx.fill(); }
      if(e.tkW > 0){ ctx.globalAlpha = .4 + .4 * Math.sin(time * 20); ctx.font = '800 13px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('👣', P.x, P.y - P.r - 22); }
      for(const q of (e.tkP || [])){ if(q.done){ ctx.globalAlpha = Math.max(0, .5 + q.t * 3); ctx.strokeStyle = cc; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(q.x, q.y, TRK_R * (1.1 - q.t * 2), 0, TAU); ctx.stroke(); continue; }
        const u = 1 - q.t / TRK_FUSE; ctx.globalAlpha = .12 + .3 * u; ctx.beginPath(); ctx.arc(q.x, q.y, TRK_R, 0, TAU); ctx.fill(); ctx.globalAlpha = .5 + .4 * u; ctx.beginPath(); ctx.ellipse(q.x - 4, q.y, 3.5, 6, -.2, 0, TAU); ctx.ellipse(q.x + 4, q.y - 3, 3.5, 6, .2, 0, TAU); ctx.fill(); }
      ctx.restore(); }
    if(e.kind === 'blinds'){ // 블라인드 얼룩: 머리 위 작은 가로줄 셋 + 내 둘레 가로 줄 7개(예고 점선 → 내리칠 때 진하게)
      const night = TH === 'night', cc = night ? '#74C0FC' : '#1864AB'; ctx.save(); ctx.fillStyle = cc; ctx.strokeStyle = cc; const hx = e.x, hy = e.y - e.r - 12;
      for(let i = 0; i < 3; i++) ctx.fillRect(hx - 9, hy - 7 + i * 5, 18, 2.5);
      if(e.bt > 0){ const ph = e.bt > BLIND_GAP ? 0 : 1, fl = ph ? Math.max(0, 1 - (BLIND_GAP - e.bt) / .25) : 0;
        for(let k = -BLIND_K; k <= BLIND_K; k++){ const odd = Math.abs(k % 2) === 1, y = e.by + k * BLIND_W, x0 = e.bx - BLIND_HALF, w = BLIND_HALF * 2;
          if(!odd && ph){ if(fl > 0){ ctx.globalAlpha = .5 * fl; ctx.fillRect(x0, y - BLIND_W / 2, w, BLIND_W); } continue; }
          const live = odd ? ph === 1 : ph === 0, urg = live ? (ph ? 1 - e.bt / BLIND_GAP : 1 - (e.bt - BLIND_GAP) / BLIND_WARN) : 0;
          ctx.globalAlpha = live ? .1 + .22 * urg : .05; ctx.fillRect(x0, y - BLIND_W / 2, w, BLIND_W);
          ctx.globalAlpha = live ? .45 + .4 * urg : .18; ctx.lineWidth = live ? 2.5 : 1.5; ctx.setLineDash([10, 8]); ctx.strokeRect(x0, y - BLIND_W / 2 + 2, w, BLIND_W - 4); ctx.setLineDash([]); } }
      ctx.globalAlpha = 1; ctx.restore(); }
    if(e.kind === 'fence'){ // 울타리 얼룩: 머리 위 작은 말뚝 + 예고 점선 / 먹 울타리(말뚝 줄)
      const night = TH === 'night', cc = night ? '#C0EB75' : '#5C940D'; ctx.save(); ctx.strokeStyle = cc; ctx.fillStyle = cc; ctx.lineWidth = 2; const hx = e.x, hy = e.y - e.r - 12;
      for(const ox of [-6, 0, 6]){ ctx.fillRect(hx + ox - 1.5, hy - 6, 3, 12); } ctx.beginPath(); ctx.moveTo(hx - 9, hy - 2); ctx.lineTo(hx + 9, hy - 2); ctx.stroke();
      if(e.fw > 0 || e.ft > 0){ const [ax, ay, bx, by] = fenceSeg(e), k = e.fw > 0 ? 1 - e.fw / FENCE_WARN : 1;
        if(e.fw > 0){ ctx.globalAlpha = .3 + .5 * k; ctx.setLineDash([9, 7]); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]); }
        else { ctx.globalAlpha = Math.min(1, e.ft * 2) * .9; ctx.lineWidth = 6; ctx.strokeStyle = night ? '#C0EB75' : '#2B4A0B'; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
          ctx.fillStyle = cc; for(let i = 0; i <= 8; i++){ const px = ax + (bx - ax) * i / 8, py = ay + (by - ay) * i / 8; ctx.fillRect(px - 3, py - 12, 6, 24); } } }
      ctx.globalAlpha = 1; ctx.restore(); }
    if(e.kind === 'signpost'){ // 이정표 얼룩: 머리 위 작은 팻말 + 내 머리 위 큰 화살표(예고 점선 → 굳으면 진하게 + 남은 시간)
      const night = TH === 'night', cc = night ? '#FFC078' : '#D9480F'; ctx.save(); ctx.strokeStyle = cc; ctx.fillStyle = cc; ctx.lineWidth = 2; const hx = e.x, hy = e.y - e.r - 12;
      ctx.beginPath(); ctx.moveTo(hx, hy + 8); ctx.lineTo(hx, hy - 6); ctx.stroke(); ctx.beginPath(); ctx.moveTo(hx - 7, hy - 9); ctx.lineTo(hx + 5, hy - 9); ctx.lineTo(hx + 9, hy - 5); ctx.lineTo(hx + 5, hy - 1); ctx.lineTo(hx - 7, hy - 1); ctx.closePath(); ctx.fill();
      if(e.nw > 0 || e.nt > 0){ const k = e.nw > 0 ? 1 - e.nw / SIGN_WARN : 1, ax = e.nt > 0 ? e.nx0 : P.x, ay = e.nt > 0 ? e.ny0 : P.y;
        ctx.translate(ax, ay); ctx.rotate(e.na); ctx.globalAlpha = e.nt > 0 ? .8 : .3 + .4 * k; ctx.lineWidth = 3; if(e.nw > 0) ctx.setLineDash([7, 6]);
        ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(SIGN_DIST + 18, 0); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.moveTo(SIGN_DIST + 34, 0); ctx.lineTo(SIGN_DIST + 14, -13); ctx.lineTo(SIGN_DIST + 14, 13); ctx.closePath(); if(e.nt > 0) ctx.fill(); else ctx.stroke();
        ctx.restore(); ctx.save();
        if(e.nt > 0){ ctx.globalAlpha = .95; ctx.fillStyle = cc; ctx.font = '800 15px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(['→', '↓', '←', '↑'][Math.round(e.na / (TAU / 4)) % 4] + ' ' + e.nt.toFixed(1), P.x + 40, P.y - P.r - 8);} }
      ctx.globalAlpha = 1; ctx.restore(); }
    if(e.kind === 'statue'){ // 얼음땡 얼룩: 머리 위 눈(예고 땐 뜨고, 노려볼 땐 크게) + 내 머리 위 얼음 표시
      const night = TH === 'night', cc = night ? '#99E9F2' : '#0B7285'; ctx.save(); const hx = e.x, hy = e.y - e.r - 13, open = e.zt > 0 ? 1 : e.zw > 0 ? 1 - e.zw / STAT_WARN : .12, ew = e.zt > 0 ? 12 : 8;
      ctx.fillStyle = night ? '#0B1F24' : '#FFFFFF'; ctx.strokeStyle = cc; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(hx, hy, ew, Math.max(1, ew * .6 * open), 0, 0, TAU); ctx.fill(); ctx.stroke();
      if(open > .3){ ctx.fillStyle = cc; ctx.beginPath(); ctx.arc(hx + Math.max(-ew * .4, Math.min(ew * .4, (P.x - e.x) * .02)), hy + Math.max(-2, Math.min(2, (P.y - e.y) * .01)), ew * .32, 0, TAU); ctx.fill(); }
      if(e.zt > 0){ ctx.globalAlpha = .35 + .2 * Math.sin(time * 14); ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(P.x, P.y); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = .95;
        ctx.fillStyle = cc; ctx.font = '800 15px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('❄ 얼음 ' + e.zt.toFixed(1), P.x, P.y - P.r - 22); }
      ctx.globalAlpha = 1; ctx.restore(); }
    if(e.kind === 'iris'){ // 조리개 얼룩: 머리 위 작은 조리개 + 큰 점선 원·바큇살 + 오므라드는 먹방울
      const night = TH === 'night', cc = night ? '#C5B3FF' : '#5F3DC4'; ctx.save(); ctx.strokeStyle = cc; ctx.lineWidth = 2; const hx = e.x, hy = e.y - e.r - 12; ctx.beginPath(); ctx.arc(hx, hy, 7, 0, TAU); ctx.stroke(); for(let i = 0; i < 6; i++){ const a = i * TAU / 6 + time * 2; ctx.beginPath(); ctx.moveTo(hx + Math.cos(a) * 7, hy + Math.sin(a) * 7); ctx.lineTo(hx + Math.cos(a + 2) * 3, hy + Math.sin(a + 2) * 3); ctx.stroke(); }
      if(e.iw > 0 || e.it > 0){ const pts = irisPts(e), k = e.iw > 0 ? 1 - e.iw / IRIS_WARN : 1;
        ctx.globalAlpha = .25 + .45 * k; ctx.setLineDash([8, 7]); ctx.beginPath(); ctx.arc(e.ix, e.iy, IRIS_R, 0, TAU); ctx.stroke(); ctx.setLineDash([3, 8]); ctx.lineWidth = 1.5;
        for(let i = 0; i < IRIS_N; i++){ const a = e.ia0 + i * TAU / IRIS_N; ctx.beginPath(); ctx.moveTo(e.ix + Math.cos(a) * IRIS_R, e.iy + Math.sin(a) * IRIS_R); ctx.lineTo(e.ix, e.iy); ctx.stroke(); } ctx.setLineDash([]);
        ctx.globalAlpha = .95; for(const [qx, qy] of pts){ ctx.fillStyle = e.it > 0 ? (night ? '#EDE5FF' : '#2B1A66') : 'rgba(0,0,0,0)'; ctx.lineWidth = 2.5; ctx.strokeStyle = cc; ctx.beginPath(); ctx.arc(qx, qy, IRIS_SR, 0, TAU); if(e.it > 0) ctx.fill(); ctx.stroke(); } }
      ctx.globalAlpha = 1; ctx.restore(); }
    if(e.kind === 'pincer'){ // 집게 얼룩: 머리 위 작은 집게 + 평행 점선 두 줄 + 오므라드는 먹줄
      const night = TH === 'night', cc = night ? '#FFB27A' : '#C2410C'; ctx.save(); ctx.strokeStyle = cc; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; const op = .35 + .25 * Math.sin(time * 8);
      for(const sg of [-1, 1]){ ctx.beginPath(); ctx.arc(e.x + sg * 5, e.y - e.r - 12, 7, sg > 0 ? Math.PI - op : -op, sg > 0 ? Math.PI + op : op, sg < 0); ctx.stroke(); }
      if(e.jw > 0 || e.jt > 0){ const ux = Math.cos(e.ja), uy = Math.sin(e.ja), nx = -uy, ny = ux, line = (off, a, w, dash) => { const cx = e.jx + nx * off, cy = e.jy + ny * off; ctx.globalAlpha = a; ctx.lineWidth = w; if(dash) ctx.setLineDash([8, 7]); ctx.beginPath(); ctx.moveTo(cx - ux * PINC_LEN, cy - uy * PINC_LEN); ctx.lineTo(cx + ux * PINC_LEN, cy + uy * PINC_LEN); ctx.stroke(); ctx.setLineDash([]); };
        if(e.jw > 0){ const k = 1 - e.jw / PINC_WARN; ctx.strokeStyle = cc; line(PINC_W, .3 + .5 * k, 2, true); line(-PINC_W, .3 + .5 * k, 2, true); ctx.globalAlpha = .15 + .2 * k; ctx.setLineDash([3, 9]); line(0, .15 + .25 * k, 1.5, true); }
        else { const gp = pincerGap(e); ctx.strokeStyle = cc; line(gp + 10, .2, PINC_TH * 2.2, false); line(-gp - 10, .2, PINC_TH * 2.2, false); ctx.strokeStyle = night ? '#FFF1E6' : '#7C2D12'; line(gp, .9, PINC_TH, false); line(-gp, .9, PINC_TH, false); } }
      ctx.globalAlpha = 1; ctx.restore(); }
    if(e.kind === 'tide'){ // 밀물 얼룩: 머리 위 물결 + 예고 점선 띠 + 밀려오는 먹물 파도
      const night = TH === 'night', cc = night ? '#9ED8F5' : '#2E7FA8'; ctx.save(); ctx.strokeStyle = cc; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.beginPath(); for(let i = 0; i <= 12; i++){ const xx = e.x - 10 + i * 20 / 12, yy = e.y - e.r - 10 + Math.sin(i * .9 + time * 6) * 3; if(i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); } ctx.stroke();
      const ux = Math.cos(e.ta || 0), uy = Math.sin(e.ta || 0), band = (s, a, w, dash) => { const cx = e.x + ux * s, cy = e.y + uy * s; ctx.globalAlpha = a; ctx.lineWidth = w; if(dash) ctx.setLineDash([8, 7]); ctx.beginPath(); ctx.moveTo(cx - uy * TIDE_HW, cy + ux * TIDE_HW); ctx.quadraticCurveTo(cx + ux * 14, cy + uy * 14, cx + uy * TIDE_HW, cy - ux * TIDE_HW); ctx.stroke(); ctx.setLineDash([]); };
      if(e.tw > 0){ const k = 1 - e.tw / TIDE_WARN; ctx.strokeStyle = cc; band(40, .3 + .5 * k, 2, true); band(TIDE_LEN, .25 + .3 * k, 1.5, true); ctx.globalAlpha = .3 + .4 * k; ctx.setLineDash([4, 8]); ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + ux * TIDE_LEN, e.y + uy * TIDE_LEN); ctx.stroke(); ctx.setLineDash([]); }
      if(e.tt > 0){ const s = tideFront(e); ctx.strokeStyle = cc; band(s - 14, .18, TIDE_TH * 2.4, false); ctx.strokeStyle = night ? '#E6F6FF' : '#1B4F6E'; band(s, .9, TIDE_TH * 1.1, false); }
      ctx.globalAlpha = 1; ctx.restore(); }
    if(e.kind === 'search'){ // 탐조등 얼룩: 머리 위 작은 등 + 겨눔 점선 + 도는 먹빛 줄기
      const night = TH === 'night', cc = night ? '#AFC4FF' : '#3A4F8A'; ctx.save(); ctx.fillStyle = cc; ctx.beginPath(); ctx.moveTo(e.x - 5, e.y - e.r - 6); ctx.lineTo(e.x + 5, e.y - e.r - 6); ctx.lineTo(e.x + 8, e.y - e.r - 14); ctx.lineTo(e.x - 8, e.y - e.r - 14); ctx.closePath(); ctx.fill();
      if(e.qw > 0){ const k = 1 - e.qw / SEARCH_WARN; ctx.globalAlpha = .3 + .6 * k; ctx.strokeStyle = cc; ctx.lineWidth = 1.5; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(e.qa) * SEARCH_LEN, e.y + Math.sin(e.qa) * SEARCH_LEN); ctx.stroke(); ctx.setLineDash([]); }
      if(e.qt > 0){ const ux = Math.cos(e.qa), uy = Math.sin(e.qa); ctx.globalAlpha = .18; ctx.strokeStyle = cc; ctx.lineWidth = SEARCH_W * 3.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + ux * SEARCH_LEN, e.y + uy * SEARCH_LEN); ctx.stroke(); ctx.globalAlpha = .85; ctx.strokeStyle = night ? '#E6ECFF' : '#1E2A55'; ctx.lineWidth = SEARCH_W * 1.2; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + ux * SEARCH_LEN, e.y + uy * SEARCH_LEN); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.restore(); }
    if(e.kind === 'tracer'){ // 발자취 얼룩: 머리 위 발바닥 + 찍힌 자리마다 점선 동그라미(터질 때가 가까울수록 진하게)
      const night = TH === 'night', cc = night ? '#D7B8FF' : '#5B3A7A'; ctx.save(); ctx.fillStyle = cc; const hx = e.x, hy = e.y - e.r - 12;
      ctx.beginPath(); ctx.ellipse(hx, hy + 2, 4, 5, 0, 0, TAU); ctx.fill(); for(let i = -1; i <= 1; i++){ ctx.beginPath(); ctx.arc(hx + i * 3.5, hy - 5 - (i === 0 ? 1.5 : 0), 1.6, 0, TAU); ctx.fill(); }
      if(e.trPts) for(const q of e.trPts){ if(q.b){ if(q.fl > 0){ ctx.globalAlpha = q.fl / .25 * .7; ctx.beginPath(); ctx.arc(q.x, q.y, TRACE_R, 0, TAU); ctx.fill(); } continue; }
        const k = 1 - q.t / TRACE_DELAY; ctx.globalAlpha = .25 + .55 * k; ctx.strokeStyle = cc; ctx.lineWidth = 1.5 + k; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(q.x, q.y, TRACE_R, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = .08 + .2 * k; ctx.beginPath(); ctx.arc(q.x, q.y, TRACE_R * k, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1; ctx.restore(); }
    if(e.kind === 'checker'){ // 바둑판 얼룩: 머리 위 작은 바둑판 + 예고(진한 칸 점점 진하게) + 솟는 먹물
      const night = TH === 'night', cc = night ? '#D8D8E8' : '#3A3A48'; ctx.save(); ctx.fillStyle = cc; const hx = e.x - 8, hy = e.y - e.r - 16;
      for(let i = 0; i < 3; i++) for(let j = 0; j < 3; j++) if((i + j) % 2 === 0) ctx.fillRect(hx + i * 5.4, hy + j * 5.4, 5.4, 5.4); ctx.strokeStyle = cc; ctx.lineWidth = 1; ctx.strokeRect(hx, hy, 16.2, 16.2);
      if(e.cw2 > 0 || e.cs2 > 0){ const k = e.cw2 > 0 ? 1 - e.cw2 / CHK_WARN : 1, h = CHK_C * CHK_N / 2;
        ctx.globalAlpha = e.cs2 > 0 ? .3 + .5 * (e.cs2 / CHK_T) : .06 + .2 * k; ctx.fillStyle = cc;
        for(let i = 0; i < CHK_N; i++) for(let j = 0; j < CHK_N; j++) if((i + j) % 2 === e.gp) ctx.fillRect(e.gx - h + i * CHK_C + 2, e.gy - h + j * CHK_C + 2, CHK_C - 4, CHK_C - 4);
        ctx.globalAlpha = .35 + .4 * k; ctx.setLineDash([6, 6]); ctx.lineDashOffset = -time * 30; ctx.lineWidth = 2; ctx.strokeStyle = cc; ctx.strokeRect(e.gx - h, e.gy - h, h * 2, h * 2); ctx.setLineDash([]); ctx.globalAlpha = 1; }
      ctx.restore(); }
    if(e.kind === 'parasol'){ // 양산 얼룩: 머리 위 작은 양산 + 예고 점선 고리(안쪽 안전 원) + 먹비
      const night = TH === 'night', cc = night ? '#A8D8EC' : '#2E5A6E', open = e.pw2 > 0 || e.ps2 > 0;
      ctx.save(); ctx.fillStyle = cc; ctx.strokeStyle = cc; ctx.lineWidth = 2; const hx = e.x, hy = e.y - e.r - (open ? 14 : 8), hw = open ? 14 : 8;
      ctx.beginPath(); ctx.moveTo(hx - hw, hy); ctx.quadraticCurveTo(hx, hy - hw * 1.1, hx + hw, hy); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx, hy + 9); ctx.stroke();
      if(e.pw2 > 0){ const k = 1 - e.pw2 / PARA_WARN; ctx.lineWidth = 2; ctx.setLineDash([8, 7]); ctx.lineDashOffset = -time * 30;
        ctx.strokeStyle = night ? `rgba(168,216,236,${.25 + .55 * k})` : `rgba(46,90,110,${.2 + .55 * k})`; ctx.beginPath(); ctx.arc(e.x, e.y, PARA_R, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = night ? 'rgba(255,240,170,.85)' : 'rgba(200,140,20,.85)'; ctx.beginPath(); ctx.arc(e.x, e.y, PARA_SAFE, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = night ? `rgba(168,216,236,${.05 + .1 * k})` : `rgba(46,90,110,${.04 + .08 * k})`; ctx.beginPath(); ctx.arc(e.x, e.y, PARA_R, 0, Math.PI * 2); ctx.arc(e.x, e.y, PARA_SAFE, 0, Math.PI * 2, true); ctx.fill(); }
      if(e.ps2 > 0){ ctx.globalAlpha = .2 + .45 * (e.ps2 / PARA_T); ctx.fillStyle = cc; ctx.beginPath(); ctx.arc(e.x, e.y, PARA_R, 0, Math.PI * 2); ctx.arc(e.x, e.y, PARA_SAFE, 0, Math.PI * 2, true); ctx.fill(); ctx.globalAlpha = 1; }
      ctx.restore(); }
    if(e.kind === 'cone'){ // 부채꼴 얼룩: 머리 위 작은 부채 + 예고 점선 부채꼴(점점 진하게) + 분사
      const night = TH === 'night', cc = night ? '#D4E8A8' : '#3E4A2A', ha = e.ka == null ? -Math.PI / 2 : e.ka;
      ctx.save(); ctx.fillStyle = cc; const hx = e.x, hy = e.y - e.r - 8; ctx.beginPath(); ctx.moveTo(hx, hy + 4); ctx.arc(hx, hy + 4, 9, -Math.PI / 2 - .6, -Math.PI / 2 + .6); ctx.closePath(); ctx.fill();
      if(e.kw > 0){ const k = 1 - e.kw / CONE_WARN; ctx.strokeStyle = night ? `rgba(212,232,168,${.25 + .55 * k})` : `rgba(62,74,42,${.2 + .55 * k})`; ctx.lineWidth = 2; ctx.setLineDash([8, 7]); ctx.lineDashOffset = -time * 30;
        ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.arc(e.x, e.y, CONE_LEN, ha - CONE_A, ha + CONE_A); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = night ? `rgba(212,232,168,${.06 + .1 * k})` : `rgba(62,74,42,${.05 + .08 * k})`; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.arc(e.x, e.y, CONE_LEN * k, ha - CONE_A, ha + CONE_A); ctx.closePath(); ctx.fill(); }
      if(e.ks > 0){ ctx.globalAlpha = .25 + .55 * (e.ks / CONE_T); ctx.fillStyle = cc; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.arc(e.x, e.y, CONE_LEN, ha - CONE_A, ha + CONE_A); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; }
      ctx.restore(); }
    if(e.kind === 'cross'){ // 십자 먹줄 얼룩: 머리 위 작은 십자 + 예고 점선 십자(점점 진하게) + 튕긴 먹줄
      const night = TH === 'night', cc = night ? '#F0B8CC' : '#5A2A3E';
      ctx.save(); ctx.strokeStyle = cc; ctx.lineWidth = 3; ctx.lineCap = 'round'; const hx = e.x, hy = e.y - e.r - 9; ctx.beginPath(); ctx.moveTo(hx - 6, hy); ctx.lineTo(hx + 6, hy); ctx.moveTo(hx, hy - 6); ctx.lineTo(hx, hy + 6); ctx.stroke();
      if(e.cw > 0){ const k = 1 - e.cw / CROSS_WARN; ctx.strokeStyle = night ? `rgba(240,184,204,${.25 + .55 * k})` : `rgba(90,42,62,${.2 + .55 * k})`; ctx.lineWidth = 2; ctx.setLineDash([8, 7]); ctx.lineDashOffset = -time * 30;
        ctx.beginPath(); ctx.moveTo(e.cx - CROSS_LEN, e.cy); ctx.lineTo(e.cx + CROSS_LEN, e.cy); ctx.moveTo(e.cx, e.cy - CROSS_LEN); ctx.lineTo(e.cx, e.cy + CROSS_LEN); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = night ? 'rgba(240,184,204,.12)' : 'rgba(90,42,62,.08)'; ctx.fillRect(e.cx - CROSS_LEN, e.cy - CROSS_W * k, CROSS_LEN * 2, CROSS_W * 2 * k); ctx.fillRect(e.cx - CROSS_W * k, e.cy - CROSS_LEN, CROSS_W * 2 * k, CROSS_LEN * 2); }
      if(e.cs > 0){ const a = e.cs / CROSS_T; ctx.globalAlpha = a; ctx.fillStyle = cc; ctx.fillRect(e.cx - CROSS_LEN, e.cy - CROSS_W * .6, CROSS_LEN * 2, CROSS_W * 1.2); ctx.fillRect(e.cx - CROSS_W * .6, e.cy - CROSS_LEN, CROSS_W * 1.2, CROSS_LEN * 2); ctx.globalAlpha = 1; }
      ctx.restore(); }
    if(e.kind === 'mortar'){ // 박격 얼룩: 등 위 짧은 포신 + 떨어질 자리 바닥 원(점점 차오름) + 날아가는 포탄(포물선)
      const night = TH === 'night', mc = night ? '#C8D8A8' : '#3E4A2A', sh0 = e.mw > 0 ? Math.sin(time * 50) * 1.5 : 0;
      ctx.save(); ctx.fillStyle = night ? '#A8B890' : '#2A321C'; ctx.save(); ctx.translate(e.x + sh0, e.y - e.r + 2); ctx.rotate(-.5); ctx.fillRect(-4, -14, 8, 14); ctx.restore();
      if(e.shells) for(const sh of e.shells){ if(sh.done) continue; const k = Math.max(0, sh.t) / MORT_FLY;
        ctx.strokeStyle = night ? 'rgba(200,216,168,.7)' : 'rgba(62,74,42,.55)'; ctx.lineWidth = 2; ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.arc(sh.x, sh.y, MORT_R, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = night ? 'rgba(200,216,168,.18)' : 'rgba(62,74,42,.14)'; ctx.beginPath(); ctx.arc(sh.x, sh.y, MORT_R * k, 0, TAU); ctx.fill();
        if(sh.t >= 0){ const bx = lerp(sh.sx, sh.x, k), by = lerp(sh.sy, sh.y, k) - Math.sin(Math.PI * k) * 140; ctx.fillStyle = mc; ctx.beginPath(); ctx.arc(bx, by, 7, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(bx - 2, by - 2, 2.2, 0, TAU); ctx.fill(); } }
      ctx.restore(); }
    if(e.kind === 'lasso'){ // 올가미 얼룩: 점선 원 예고 → 조여 오는 밧줄 고리 + 몸에서 고리로 이어진 밧줄 + 머리 위 작은 고리
      const night = TH === 'night', rc = night ? '#E8B98A' : '#8A5326', rl = night ? '#FFE2C2' : '#D9A066';
      if(e.lw > 0){ const k = 1 - e.lw / LASSO_WARN; ctx.save(); ctx.strokeStyle = night ? `rgba(232,185,138,${.3 + .5 * k})` : `rgba(138,83,38,${.25 + .55 * k})`; ctx.lineWidth = 2.2; ctx.setLineDash([7, 6]); ctx.beginPath(); ctx.arc(e.lx, e.ly, LASSO_R, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); }
      if(e.lt >= 0){ const rr = Math.max(2, LASSO_R * (1 - Math.min(1, e.lt))); ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = rc; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(e.lx, e.ly, rr, 0, TAU); ctx.stroke(); ctx.strokeStyle = rl; ctx.lineWidth = 2; ctx.setLineDash([5, 7]); ctx.lineDashOffset = -e.lt * 40; ctx.beginPath(); ctx.arc(e.lx, e.ly, rr, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        const a = Math.atan2(e.y - e.ly, e.x - e.lx); ctx.strokeStyle = rc; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.lx + Math.cos(a) * rr, e.ly + Math.sin(a) * rr); ctx.stroke(); ctx.restore(); }
      ctx.save(); ctx.strokeStyle = rl; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.ellipse(e.x, e.y - e.r - 6, e.r * .55, e.r * .3, 0, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(e.x, e.y - e.r - 3); ctx.lineTo(e.x, e.y - e.r * .5); ctx.stroke(); ctx.restore(); }
    if(e.kind === 'moon'){ // 먹달 얼룩: 점선 고리 예고 + 도는 먹달 둘 + 몸 위 초승달
      const night = TH === 'night';
      if(e.mw > 0){ const k = 1 - e.mw / MOON_WARN; ctx.save(); ctx.strokeStyle = night ? `rgba(200,210,255,${.3 + .5 * k})` : `rgba(42,51,80,${.25 + .5 * k})`; ctx.lineWidth = 2; ctx.setLineDash([6, 7]); ctx.beginPath(); ctx.arc(e.x, e.y, MOON_FAR, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); }
      ctx.save(); if(e.mw2 > 0){ ctx.strokeStyle = night ? 'rgba(200,210,255,.18)' : 'rgba(42,51,80,.12)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, moonRad(e), 0, TAU); ctx.stroke(); }
      for(let i = 0; i < 2; i++){ const [mx, my] = moonPos(e, i); ctx.fillStyle = night ? '#C9D2FF' : '#2A3350'; ctx.beginPath(); ctx.arc(mx, my, MOON_OR, 0, TAU); ctx.fill(); ctx.fillStyle = night ? 'rgba(255,255,255,.75)' : 'rgba(255,240,190,.85)'; ctx.beginPath(); ctx.arc(mx - 3, my - 3, MOON_OR * .35, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#FFE08A'; ctx.beginPath(); ctx.arc(e.x, e.y - e.r * .2, e.r * .42, 0, TAU); ctx.fill(); ctx.fillStyle = e.col || '#2A3350'; ctx.beginPath(); ctx.arc(e.x + e.r * .18, e.y - e.r * .3, e.r * .38, 0, TAU); ctx.fill(); ctx.restore(); }
    if(e.kind === 'spider'){ // 먹실 거미: 가는 점선 예고 + 팽팽한 먹실 + 몸 둘레 다리 여덟
      const lc = TH === 'night' ? '200,190,240' : '58,48,90';
      if(e.sw > 0){ const k = 1 - e.sw / SPIDER_WARN; ctx.save(); ctx.strokeStyle = `rgba(${lc},${.25 + .5 * k})`; ctx.lineWidth = 1.6; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(P.x, P.y); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); }
      if(e.tie > 0){ ctx.save(); ctx.strokeStyle = `rgba(${lc},.95)`; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(e.x, e.y); const mx = (e.x + P.x) / 2, my = (e.y + P.y) / 2 + Math.sin(time * 20) * 3; ctx.quadraticCurveTo(mx, my, P.x, P.y); ctx.stroke(); ctx.strokeStyle = `rgba(${lc},.3)`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(e.x, e.y, SPIDER_LEN, 0, TAU); ctx.stroke(); ctx.restore(); }
      ctx.save(); ctx.strokeStyle = TH === 'night' ? '#B9AEE0' : '#2E2A3E'; ctx.lineWidth = 2; ctx.lineCap = 'round'; for(let i = 0; i < 8; i++){ const sd = i < 4 ? -1 : 1, j = i % 4, a = (sd < 0 ? Math.PI : 0) + (j - 1.5) * .45 * sd + Math.sin(time * 9 + i) * .08; ctx.beginPath(); ctx.moveTo(e.x + Math.cos(a) * e.r * .7, e.y + Math.sin(a) * e.r * .7); ctx.quadraticCurveTo(e.x + Math.cos(a) * e.r * 1.3, e.y + Math.sin(a) * e.r * 1.3 - 6, e.x + Math.cos(a) * e.r * 1.55, e.y + Math.sin(a) * e.r * 1.55 + 3); ctx.stroke(); }
      ctx.fillStyle = '#FF5A7A'; for(const sx of [-.28, .28]){ ctx.beginPath(); ctx.arc(e.x + sx * e.r, e.y - e.r * .25, e.r * .13, 0, TAU); ctx.fill(); } ctx.restore(); }
    if(e.kind === 'boomer'){ // 부메랑 얼룩: 초록 점선 예고 + 도는 먹물 부메랑 + 몸 위 작은 부메랑 무늬
      if(e.bw > 0){ const k = 1 - e.bw / BOOM_WARN, ca = Math.cos(e.ba), sa = Math.sin(e.ba); ctx.save(); ctx.strokeStyle = `rgba(52,170,110,${.3 + .5 * k})`; ctx.lineWidth = 2.5; ctx.setLineDash([8, 7]); ctx.beginPath(); ctx.moveTo(e.x + ca * e.r, e.y + sa * e.r); ctx.lineTo(e.x + ca * BOOM_LEN, e.y + sa * BOOM_LEN); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = `rgba(52,170,110,${.4 + .4 * k})`; ctx.beginPath(); ctx.arc(e.x + ca * BOOM_LEN, e.y + sa * BOOM_LEN, 6, 0, TAU); ctx.fill(); ctx.restore(); }
      if(e.bt != null && e.bt < 1){ const [bx, by] = boomPos(e); ctx.save(); ctx.translate(bx, by); ctx.rotate(e.spin || 0); ctx.strokeStyle = '#1E6B47'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-BOOM_R, -BOOM_R * .5); ctx.quadraticCurveTo(0, -BOOM_R * .1, 0, 0); ctx.quadraticCurveTo(BOOM_R * .1, BOOM_R * .2, BOOM_R * .6, BOOM_R); ctx.stroke(); ctx.strokeStyle = '#7FE0A8'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore(); }
      ctx.save(); ctx.translate(e.x, e.y - e.r * .15); ctx.rotate(time * (e.bt != null && e.bt < 1 ? 0 : 1.2)); ctx.strokeStyle = 'rgba(127,224,168,.9)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-e.r * .45, -e.r * .2); ctx.quadraticCurveTo(0, 0, e.r * .25, e.r * .45); ctx.stroke(); ctx.restore(); }
    if(e.kind === 'prism'){ // 프리즘 얼룩: 예고(점선 빛줄기) + 도는 무지개 빛줄기 + 몸 위 삼각 프리즘
      const RB = ['#FF5A5F', '#FFB020', '#FFE14D', '#34C759', '#2F9BFF', '#9A5CFF'];
      if(e.pw > 0 || e.ps > 0){ const ca = Math.cos(e.pa), sa = Math.sin(e.pa), x0 = e.x + ca * e.r * .6, y0 = e.y + sa * e.r * .6, x1 = e.x + ca * PRISM_LEN, y1 = e.y + sa * PRISM_LEN; ctx.save(); ctx.lineCap = 'round';
        if(e.pw > 0){ const k = 1 - e.pw / PRISM_WARN; ctx.strokeStyle = `rgba(154,92,255,${.3 + .5 * k})`; ctx.lineWidth = 2; ctx.setLineDash([7, 7]); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]);
          ctx.strokeStyle = 'rgba(154,92,255,.25)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(e.x, e.y, PRISM_LEN, e.pa, e.pa + e.pdir * .7, e.pdir < 0); ctx.stroke(); }
        else { const nx = -sa, ny = ca, w = PRISM_HW * 2 / RB.length; ctx.globalAlpha = .85; for(let i = 0; i < RB.length; i++){ const o = (i - (RB.length - 1) / 2) * w; ctx.strokeStyle = RB[i]; ctx.lineWidth = w + .6; ctx.beginPath(); ctx.moveTo(x0 + nx * o * .3, y0 + ny * o * .3); ctx.lineTo(x1 + nx * o, y1 + ny * o); ctx.stroke(); }
          ctx.globalAlpha = .9; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
        ctx.restore(); }
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(time * .8); ctx.fillStyle = 'rgba(235,240,255,.85)'; ctx.strokeStyle = 'rgba(154,92,255,.9)'; ctx.lineWidth = 1.8; ctx.beginPath(); for(let i = 0; i < 3; i++){ const a = -Math.PI / 2 + i * TAU / 3; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * e.r * .62, Math.sin(a) * e.r * .62); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
    if(e.kind === 'ripple'){ // 동심원 얼룩: 예고(파란 점선 원) + 퍼지는 물결 고리 + 몸 위 동심원 무늬
      if(e.rip > 0){ const k = 1 - e.rip / RIP_WARN; ctx.save(); ctx.strokeStyle = `rgba(58,143,200,${.25 + .45 * k})`; ctx.lineWidth = 2; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.arc(e.x, e.y, RIP_R, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = `rgba(58,143,200,${.06 + .08 * k})`; ctx.fill(); ctx.restore(); }
      if(e.ripW >= 0){ const rr = 30 + (RIP_R - 30) * Math.min(1, e.ripW); ctx.save(); ctx.strokeStyle = `rgba(58,143,200,${.85 - .5 * e.ripW})`; ctx.lineWidth = RIP_W * 1.6; ctx.beginPath(); ctx.arc(e.x, e.y, rr, 0, TAU); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, rr, 0, TAU); ctx.stroke(); ctx.restore(); }
      ctx.save(); ctx.strokeStyle = 'rgba(160,210,255,.75)'; ctx.lineWidth = 1.6; for(let i = 1; i <= 3; i++){ const rr = (e.r * .3 * i + (time * 8) % (e.r * .3)) ; if(rr < e.r * .95){ ctx.beginPath(); ctx.arc(e.x, e.y, rr, 0, TAU); ctx.stroke(); } } ctx.restore(); }
    if(e.kind === 'stamp'){ // 도장 얼룩: 빨간 인주 원(예고) + 찍힌 자국 + 손잡이 달린 도장
      if(e.leap > 0){ const k = 1 - e.leap / STAMP_T; ctx.save(); ctx.strokeStyle = `rgba(224,53,43,${.35 + .5 * k})`; ctx.fillStyle = `rgba(224,53,43,${.08 + .14 * k})`; ctx.lineWidth = 2 + 2 * k; ctx.setLineDash(k > .6 ? [] : [10, 8]); ctx.beginPath(); ctx.arc(e.tx, e.ty, STAMP_R, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); }
      if(e.mark > 0){ ctx.save(); ctx.globalAlpha = Math.min(1, e.mark) * .55; ctx.strokeStyle = '#E0352B'; ctx.lineWidth = 4; ctx.strokeRect(e.x - STAMP_R * .6, e.y - STAMP_R * .6, STAMP_R * 1.2, STAMP_R * 1.2); ctx.fillStyle = '#E0352B'; ctx.font = `800 ${Math.round(STAMP_R * .7)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('쾅', e.x, e.y + 2); ctx.restore(); }
      ctx.save(); ctx.fillStyle = '#C8A06A'; ctx.strokeStyle = '#7A5A30'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(e.x, e.y - e.r * 1.25, e.r * .38, e.r * .3, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillRect(e.x - e.r * .16, e.y - e.r * 1.15, e.r * .32, e.r * .5); ctx.fillStyle = '#E0352B'; ctx.fillRect(e.x - e.r * .8, e.y + e.r * .55, e.r * 1.6, e.r * .28);
      if(e.daze > 0){ ctx.fillStyle = '#FFD23F'; ctx.font = `800 ${Math.round(e.r * .8)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('@', e.x + Math.sin(time * 8) * 6, e.y - e.r * 1.9); }
      ctx.restore(); }
    if(e.kind === 'snip'){ // 가위 얼룩: 벌어진 두 날 + 예고 십자(빨강) + 자른 자국
      if(e.snip > 0 || e.cut > 0){ ctx.save(); for(const a of [e.snipA, e.snipA + Math.PI / 2]){ const ca = Math.cos(a), sa = Math.sin(a);
        if(e.snip > 0){ const k = 1 - e.snip / SNIP_WARN; ctx.strokeStyle = `rgba(224,53,43,${.3 + .5 * k})`; ctx.lineWidth = 2 + k * 3; ctx.setLineDash(k > .55 ? [] : [10, 8]); }
        else { ctx.strokeStyle = TH === 'night' ? `rgba(220,225,255,${e.cut * 4})` : `rgba(30,34,48,${e.cut * 4})`; ctx.lineWidth = SNIP_W * 1.5; ctx.setLineDash([]); ctx.lineCap = 'round'; }
        ctx.beginPath(); ctx.moveTo(e.x - ca * SNIP_LEN, e.y - sa * SNIP_LEN); ctx.lineTo(e.x + ca * SNIP_LEN, e.y + sa * SNIP_LEN); ctx.stroke(); } ctx.restore(); }
      const a = e.snip > 0 ? e.snipA : Math.atan2(P.y - e.y, P.x - e.x), op = e.snip > 0 ? .55 * (e.snip / SNIP_WARN) : .18 + Math.abs(Math.sin(time * 6)) * .12;
      ctx.save(); ctx.fillStyle = '#C9D2DE'; ctx.strokeStyle = '#5A6372'; ctx.lineWidth = 1.5;
      for(const sd of [-1, 1]){ const b = a + sd * op; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(b) * e.r * 2 - Math.sin(b) * 4 * sd, e.y + Math.sin(b) * e.r * 2 + Math.cos(b) * 4 * sd); ctx.lineTo(e.x + Math.cos(b) * e.r * 2.1, e.y + Math.sin(b) * e.r * 2.1); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = '#E0352B'; for(const sd of [-1, 1]){ const b = a + Math.PI + sd * .5; ctx.beginPath(); ctx.arc(e.x + Math.cos(b) * e.r * .9, e.y + Math.sin(b) * e.r * .9, e.r * .32, 0, TAU); ctx.fill(); } ctx.restore(); }
    if(e.kind === 'nib'){ // 펜촉 저격수: 금빛 펜촉 + 조준선(따라올 땐 점선, 굳으면 진한 빨강) + 그은 먹줄
      const a = e.aim > 0 || e.beam > 0 ? e.aimA : Math.atan2(P.y - e.y, P.x - e.x), ca = Math.cos(a), sa = Math.sin(a);
      if(e.aim > 0){ const lock = e.aim <= NIB_LOCK; ctx.save(); ctx.strokeStyle = lock ? 'rgba(224,53,43,.85)' : 'rgba(224,53,43,.4)'; ctx.lineWidth = lock ? 3 : 2; ctx.setLineDash(lock ? [] : [10, 8]); ctx.beginPath(); ctx.moveTo(e.x + ca * e.r, e.y + sa * e.r); ctx.lineTo(e.x + ca * NIB_LEN, e.y + sa * NIB_LEN); ctx.stroke(); ctx.restore(); }
      if(e.beam > 0){ ctx.save(); ctx.strokeStyle = TH === 'night' ? `rgba(200,210,255,${e.beam * 3.6})` : `rgba(20,24,40,${e.beam * 3.6})`; ctx.lineWidth = NIB_W * 1.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + ca * NIB_LEN, e.y + sa * NIB_LEN); ctx.stroke(); ctx.restore(); }
      ctx.fillStyle = '#E8B931'; ctx.beginPath(); ctx.moveTo(e.x + ca * e.r * 1.7, e.y + sa * e.r * 1.7); ctx.lineTo(e.x + ca * e.r * .5 - sa * e.r * .45, e.y + sa * e.r * .5 + ca * e.r * .45); ctx.lineTo(e.x + ca * e.r * .5 + sa * e.r * .45, e.y + sa * e.r * .5 - ca * e.r * .45); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#7A5A10'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(e.x + ca * e.r * .6, e.y + sa * e.r * .6); ctx.lineTo(e.x + ca * e.r * 1.5, e.y + sa * e.r * 1.5); ctx.stroke(); }
    if(e.kind === 'lead' && !leadHidden(e)){ // 흑연 두더지 땅 위: 뾰족한 연필심 코 + 남은 시간 고리
      ctx.fillStyle = '#E8C9A0'; ctx.beginPath(); ctx.moveTo(e.x - 6, e.y - e.r * .7); ctx.lineTo(e.x + 6, e.y - e.r * .7); ctx.lineTo(e.x, e.y - e.r * 1.5); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#2A2C33'; ctx.beginPath(); ctx.moveTo(e.x - 2.5, e.y - e.r * 1.2); ctx.lineTo(e.x + 2.5, e.y - e.r * 1.2); ctx.lineTo(e.x, e.y - e.r * 1.5); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,200,60,.85)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 6, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0, e.upT / LEAD_UP)); ctx.stroke(); }
    if(e.kind === 'balloon'){ // 먹물 풍선: 반짝이는 하이라이트 + 묶은 매듭 + 아래로 늘어진 실
      ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(e.x - e.r * .35, e.y - e.r * .4, e.r * .22, e.r * .32, -.5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7A5FD0'; ctx.beginPath(); ctx.moveTo(e.x - 4, e.y + e.r * .95); ctx.lineTo(e.x + 4, e.y + e.r * .95); ctx.lineTo(e.x, e.y + e.r * .95 + 6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = TH === 'night' ? 'rgba(220,210,255,.7)' : 'rgba(58,47,85,.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(e.x, e.y + e.r + 6); ctx.quadraticCurveTo(e.x + Math.sin(time * 3 + e.seed) * 6, e.y + e.r + 16, e.x - 2, e.y + e.r + 26); ctx.stroke(); }
    if(e.kind === 'trick' || e.kind === 'decoy'){ // 먹 요술사·분신: 별 달린 고깔모자, 분신은 비쳐 보이고 아래가 연기처럼 흩어져요
      const hx = e.x, hy = e.y - e.r * .8; ctx.fillStyle = '#6A4FC8'; ctx.beginPath(); ctx.moveTo(hx - e.r * .62, hy + 2); ctx.lineTo(hx + e.r * .2, hy - e.r * 1.25); ctx.lineTo(hx + e.r * .62, hy + 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FFD45C'; ctx.beginPath(); for(let i = 0; i < 10; i++){ const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 2 : 4.5; ctx.lineTo(hx + e.r * .2 + Math.cos(a) * rr, hy - e.r * 1.25 + Math.sin(a) * rr); } ctx.closePath(); ctx.fill();
      if(e.kind === 'decoy'){ ctx.fillStyle = 'rgba(180,155,255,.35)'; for(let i = 0; i < 3; i++){ const a = time * 3 + i * 2.1 + e.seed; ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * e.r * .7, e.y + e.r * .7 + Math.sin(a * 1.3) * 3, 4, 0, TAU); ctx.fill(); } }
      else if(e.cast > 0){ ctx.strokeStyle = `rgba(180,155,255,${e.cast * 1.6})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * (1.2 + (.5 - e.cast) * 3), 0, TAU); ctx.stroke(); } }
    if(e.kind === 'leech'){ // 먹물 거머리: 마디 고리 셋 + 둥근 빨판 입, 달라붙으면 분홍으로 맥동
      const pul = e.att ? .5 + Math.sin(time * 10 + e.seed) * .5 : 0, a = e.att ? e.att.a + Math.PI : Math.atan2(P.y - e.y, P.x - e.x);
      ctx.strokeStyle = e.att ? `rgba(255,120,170,${.6 + pul * .4})` : (TH === 'night' ? 'rgba(255,180,210,.55)' : 'rgba(90,31,58,.5)'); ctx.lineWidth = 1.8;
      for(let i = 1; i <= 3; i++){ ctx.beginPath(); ctx.arc(e.x - Math.cos(a) * e.r * .35 * (i - 2), e.y - Math.sin(a) * e.r * .35 * (i - 2), e.r * (1.05 - i * .12), 0, TAU); ctx.stroke(); }
      const mx = e.x + Math.cos(a) * e.r * .75, my = e.y + Math.sin(a) * e.r * .75; ctx.fillStyle = e.att ? '#FF7AAA' : '#C24A7A'; ctx.beginPath(); ctx.arc(mx, my, e.r * (.38 + pul * .1), 0, TAU); ctx.fill();
      ctx.fillStyle = '#2A0E1C'; ctx.beginPath(); ctx.arc(mx, my, e.r * .18, 0, TAU); ctx.fill(); }
    if(e.kind === 'mender'){ // 풀칠 수선공: 머리에 풀통 + 고칠 때 초록 실이 이어져요
      ctx.strokeStyle = 'rgba(92,194,122,' + (.55 + Math.sin(time * 4 + e.seed) * .25) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 1.25, 0, TAU); ctx.stroke();
      const gx = e.x, gy = e.y - e.r * 1.05; ctx.fillStyle = '#F5F0D8'; ctx.fillRect(gx - e.r * .32, gy - e.r * .4, e.r * .64, e.r * .55); ctx.fillStyle = '#5CC27A'; ctx.fillRect(gx - e.r * .32, gy - e.r * .4, e.r * .64, e.r * .16); ctx.fillStyle = '#E0352B'; ctx.fillRect(gx - e.r * .12, gy - e.r * .62, e.r * .24, e.r * .22);
      ctx.strokeStyle = TH === 'night' ? '#C9F5D5' : '#FFFFFF'; ctx.lineWidth = Math.max(1.6, e.r * .12); ctx.beginPath(); ctx.moveTo(e.x - e.r * .45, e.y + e.r * .2); ctx.lineTo(e.x + e.r * .45, e.y + e.r * .2); ctx.stroke();
      for(let i = -1; i <= 1; i++){ ctx.beginPath(); ctx.moveTo(e.x + i * e.r * .3, e.y + e.r * .05); ctx.lineTo(e.x + i * e.r * .3, e.y + e.r * .35); ctx.stroke(); }
      if(e.mendFx > 0 && e.mendT){ ctx.save(); ctx.globalAlpha = Math.min(1, e.mendFx * 2.4); ctx.strokeStyle = '#5CC27A'; ctx.lineWidth = 3; ctx.setLineDash([5, 5]); ctx.lineDashOffset = -time * 60;
        for(const o of e.mendT){ if(o.dead) continue; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.quadraticCurveTo((e.x + o.x) / 2, (e.y + o.y) / 2 - 30, o.x, o.y); ctx.stroke(); ctx.fillStyle = '#7CFF9E'; ctx.font = '900 22px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('+', o.x, o.y - o.r - 8); }
        ctx.setLineDash([]); ctx.beginPath(); ctx.arc(e.x, e.y, 190 * (1 - e.mendFx * 1.2 + .4), 0, TAU); ctx.globalAlpha *= .3; ctx.stroke(); ctx.restore(); } }
    if(e.kind === 'vortex'){ // 먹물 소용돌이: 몸 위로 도는 나선 팔 세 개 + 끌어당길 때 바깥 점선 고리
      const a0 = e.spinA || 0; ctx.strokeStyle = TH === 'night' ? 'rgba(200,185,255,.9)' : 'rgba(138,107,255,.9)'; ctx.lineWidth = Math.max(2, e.r * .14); ctx.lineCap = 'round';
      for(let k = 0; k < 3; k++){ ctx.beginPath(); for(let i = 0; i <= 12; i++){ const t2 = i / 12, a = a0 + k * TAU / 3 + t2 * 2.6, rr2 = e.r * (.12 + t2 * .78); const px = e.x + Math.cos(a) * rr2, py = e.y + Math.sin(a) * rr2; if(i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.stroke(); }
      if(e.pulling){ ctx.save(); ctx.globalAlpha = .45; ctx.setLineDash([6, 8]); ctx.lineDashOffset = time * 40; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 2.6 + Math.sin(time * 6) * 4, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); } }
    if(e.kind === 'split'){ // 갈래 먹방울: 가운데 갈라지는 금 + 세대만큼 점, 곧 나뉠 듯 꿈틀
      const g = e.gen || 0, q = Math.sin(time * 6 + e.seed) * e.r * .06; ctx.strokeStyle = TH === 'night' ? 'rgba(190,210,255,.85)' : 'rgba(150,180,240,.9)'; ctx.lineWidth = Math.max(1.6, e.r * .12); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(e.x - e.r * .1, e.y - e.r * .75); ctx.lineTo(e.x + e.r * .12 + q, e.y - e.r * .25); ctx.lineTo(e.x - e.r * .08, e.y + e.r * .15); ctx.lineTo(e.x + e.r * .1 - q, e.y + e.r * .6); ctx.stroke();
      ctx.fillStyle = TH === 'night' ? '#DDE7FF' : '#9FC3FF'; for(let i = 0; i < 3 - g; i++){ ctx.beginPath(); ctx.arc(e.x + (i - (2 - g) / 2) * e.r * .42, e.y + e.r * 1.05, Math.max(2, e.r * .13), 0, TAU); ctx.fill(); } }
    if(e.kind === 'thief'){ // 눈가리개 띠 + 등에 멘 조각 자루(담은 만큼 커져요)
      const lo = e.loot || 0, br = Math.min(2, 1 + lo * .07), bx = e.x - (e.flee ? Math.sign(P.x - e.x) : -1) * e.r * .2, by = e.y - e.r * .9;
      ctx.fillStyle = TH === 'night' ? '#C9B8FF' : '#8E7BD0'; ctx.beginPath(); ctx.ellipse(bx, by, e.r * .55 * br, e.r * .5 * br, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = TH === 'night' ? '#EDE6FF' : '#5A4A99'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx - e.r * .2, by - e.r * .45 * br); ctx.lineTo(bx + e.r * .2, by - e.r * .45 * br); ctx.stroke();
      if(lo){ ctx.fillStyle = '#FFE27A'; ctx.font = `800 ${Math.round(10 + br * 3)}px Pretendard Variable, Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(lo, bx, by + 4); }
      ctx.fillStyle = TH === 'night' ? 'rgba(201,184,255,.55)' : 'rgba(10,10,20,.5)'; ctx.fillRect(e.x - e.r * 1.05, e.y - e.r * .3, e.r * 2.1, e.r * .4);
      if(e.flee && Math.sin(time * 20) > 0){ ctx.fillStyle = '#FFE27A'; ctx.font = '800 12px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('도망!', e.x, e.y + e.r + 14); } }
    if(e.kind === 'eraser'){ // 머리에 얹은 분홍·파랑 지우개, 먹을 때 오물오물
      const ch = e.chew > 0 ? Math.sin(time * 50) * 2 : 0, w = e.r * 1.3, h = e.r * .62; ctx.save(); ctx.translate(e.x, e.y - e.r * .82 + ch); ctx.rotate(-.18 + Math.sin(e.wob * .6) * .06);
      ctx.fillStyle = TH === 'night' ? '#FF8FAE' : '#FF9BB0'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-w / 2, -h / 2, w * .58, h, 4) : ctx.rect(-w / 2, -h / 2, w * .58, h); ctx.fill();
      ctx.fillStyle = TH === 'night' ? '#6FA8FF' : '#3A6FD9'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-w / 2 + w * .55, -h / 2, w * .45, h, 4) : ctx.rect(-w / 2 + w * .55, -h / 2, w * .45, h); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(-w / 2 + 3, -h / 2 + 2, w * .4, 2.5);
      ctx.restore();
      if(e.ate){ ctx.fillStyle = TH === 'night' ? '#FFD1DC' : '#D2557A'; ctx.font = `800 ${Math.round(9 + e.r * .25)}px Pretendard Variable, Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('🌸' + e.ate, e.x, e.y + e.r + 14); }
      if(e.chew > 0) for(let i = 0; i < 2; i++){ ctx.fillStyle = '#FFC2CF'; ctx.beginPath(); ctx.arc(e.x + rnd(-e.r, e.r), e.y + e.r * .5 + rnd(0, 6), 2, 0, TAU); ctx.fill(); } }
    if(e.kind === 'seal'){ // 붉은 낙관: 네모난 인주 도장 면
      const z = (e.hopS || 1), w = e.r * 1.2 * z, sy = e.y - e.r * .2 * z; ctx.save(); ctx.translate(e.x, sy); ctx.rotate(Math.sin(e.wob * .5) * .08);
      ctx.fillStyle = '#D93A2E'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-w / 2, -w / 2, w, w, 3) : ctx.rect(-w / 2, -w / 2, w, w); ctx.fill();
      ctx.strokeStyle = '#FFE9D6'; ctx.lineWidth = 1.6; ctx.strokeRect(-w / 2 + 3, -w / 2 + 3, w - 6, w - 6);
      ctx.fillStyle = '#FFE9D6'; ctx.font = `700 ${Math.round(w * .5)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('먹', 0, 1); ctx.restore(); }
    if(e.kind === 'pot'){ // 잉크병 목과 코르크, 쏟기 전 흔들림
      const shk = e.pour > 0 ? Math.sin(time * 60) * 2.5 : 0, ny = e.y - e.r * .95;
      ctx.fillStyle = TH === 'night' ? 'rgba(150,190,240,.55)' : 'rgba(30,53,84,.9)'; ctx.fillRect(e.x - e.r * .38 + shk, ny - e.r * .35, e.r * .76, e.r * .45);
      ctx.fillStyle = '#C69C6D'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(e.x - e.r * .3 + shk, ny - e.r * .62, e.r * .6, e.r * .32, 3) : ctx.rect(e.x - e.r * .3 + shk, ny - e.r * .62, e.r * .6, e.r * .32); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(e.x - e.r * .45, e.y - e.r * .25, e.r * .14, e.r * .4, -.2, 0, TAU); ctx.fill();
      if(e.pour > 0){ ctx.strokeStyle = `rgba(47,92,143,${.5 + Math.sin(time * 30) * .3})`; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 22, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
      const w = 40; ctx.fillStyle = 'rgba(112,115,124,.25)'; ctx.fillRect(e.x - w / 2, e.y - e.r - 26, w, 4); ctx.fillStyle = '#2F5C8F'; ctx.fillRect(e.x - w / 2, e.y - e.r - 26, w * Math.max(0, e.hp / e.maxHp), 4); }
    if(e.boss && e.kind !== 'scribe'){ // 왕관
      ctx.fillStyle = e.kind === 'queen' ? '#7FE0E0' : '#FFD45C';
      ctx.beginPath(); const cy = e.y - e.r - 4;
      ctx.moveTo(e.x - 22, cy + 10); ctx.lineTo(e.x - 22, cy - 6); ctx.lineTo(e.x - 11, cy + 3); ctx.lineTo(e.x, cy - 12); ctx.lineTo(e.x + 11, cy + 3); ctx.lineTo(e.x + 22, cy - 6); ctx.lineTo(e.x + 22, cy + 10); ctx.closePath(); ctx.fill();
    }
    if(e.elite){
      const w = 64; ctx.fillStyle = 'rgba(112,115,124,.25)'; ctx.fillRect(e.x - w / 2, e.y - e.r - 14, w, 5);
      ctx.fillStyle = '#E0352B'; ctx.fillRect(e.x - w / 2, e.y - e.r - 14, w * Math.max(0, e.hp / e.maxHp), 5);
    }
  }
  // 파편
  for(const p of parts){ if(p.stamp || p.wave || p.ring || p.flash || p.ghost || p.bolt) continue; ctx.globalAlpha = Math.min(1, p.t * 2);
    if(p.star){ const tw = .6 + .4 * Math.sin(time * 18 + p.x); ctx.globalCompositeOperation = 'lighter'; const g2 = glowSprite(p.col, 16); ctx.globalAlpha = Math.min(1, p.t * 1.6) * .8; ctx.drawImage(g2.c, p.x - p.r * 4, p.y - p.r * 4, p.r * 8, p.r * 8); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(1, p.t * 1.6); ctx.fillStyle = TH === 'night' ? '#FFFBEA' : p.col; drawStar(p.x, p.y, p.r * 1.6 * tw, p.rot || 0); }
    else if(p.petal){ ctx.fillStyle = p.col; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * .5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(-p.r * .3, -p.r * .1, p.r * .4, p.r * .15, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    else { ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill(); } }
  ctx.globalAlpha = 1;
  // 적 탄
  for(const s of eshots){ ctx.fillStyle = '#3A2F55'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill(); ctx.fillStyle = '#FF6A5C'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * .45, 0, TAU); ctx.fill(); }
  // 붓: 시작은 굵고 끝은 가늘어지는 획, 털 결, 끝에서 튀는 먹
  for(const sw of swings){
    const prog = 1 - sw.t / sw.max, R = sw.range * .7, wMax = sw.range * (sw.big ? .5 : .42), fade = 1 - Math.max(0, prog - .55) / .45;
    const a0 = sw.full ? prog * TAU * .6 : sw.a - sw.arc / 2, span = sw.full ? TAU * .95 : sw.arc * Math.min(1, prog * 1.7), N = 28;
    const ink = TH === 'night' ? mixHex(CH.color.slice(0, 7), '#FFFFFF', .2) : mixHex(CH.color.slice(0, 7), '#0A2A20', .25);
    ctx.globalCompositeOperation = TH === 'night' ? 'lighter' : 'source-over';
    const pts = []; for(let i = 0; i <= N; i++){ const u = i / N, a = a0 + span * u, w = wMax * Math.sin(Math.min(1, u * 1.15) * Math.PI) * (1 - u * .35); pts.push([a, w]); }
    ctx.fillStyle = ink; ctx.globalAlpha = .8 * fade; ctx.beginPath();
    for(const [a, w] of pts) ctx.lineTo(P.x + Math.cos(a) * (R + w / 2), P.y + Math.sin(a) * (R + w / 2));
    for(let i = pts.length - 1; i >= 0; i--){ const [a, w] = pts[i]; ctx.lineTo(P.x + Math.cos(a) * (R - w / 2), P.y + Math.sin(a) * (R - w / 2)); }
    ctx.closePath(); ctx.fill();
    // 털 결
    ctx.strokeStyle = TH === 'night' ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.4)'; ctx.lineWidth = 1.2; ctx.globalAlpha = fade;
    for(const off of [-.3, -.1, .15, .32]){ ctx.beginPath(); pts.forEach(([a, w], i) => { if(i < 2) return; const rr = R + w * off; ctx.lineTo(P.x + Math.cos(a) * rr, P.y + Math.sin(a) * rr); }); ctx.stroke(); }
    // 끝 먹 방울
    if(!sw.dots){ sw.dots = true; const ae = a0 + (sw.full ? TAU * .95 : sw.arc); for(let i = 0; i < 6; i++){ const sp = rnd(120, 280), aa = ae + Math.PI / 2 * (sw.full ? 1 : 1) + rnd(-.5, .5); parts.push({x:P.x + Math.cos(ae) * R, y:P.y + Math.sin(ae) * R, vx:Math.cos(aa) * sp, vy:Math.sin(aa) * sp, r:rnd(2, 4.5), t:rnd(.25, .45), col:ink}); } }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  // 광선: 형광펜 띠(빛 번짐) + 흰 심 + 반짝이
  for(const b of beams){
    const a = b.t / b.max, fl = .85 + Math.sin(time * 60 + b.x2) * .15, ang = Math.atan2(b.y2 - b.y1, b.x2 - b.x1), len = Math.hypot(b.x2 - b.x1, b.y2 - b.y1);
    ctx.save(); ctx.translate(b.x1, b.y1); ctx.rotate(ang); ctx.globalCompositeOperation = 'lighter';
    const w = b.w * (0.6 + a * .5) * fl;
    const gr = ctx.createLinearGradient(0, -w * 1.6, 0, w * 1.6); gr.addColorStop(0, 'rgba(255,214,10,0)'); gr.addColorStop(.5, `rgba(255,226,60,${.55 * a})`); gr.addColorStop(1, 'rgba(255,214,10,0)');
    ctx.fillStyle = gr; ctx.fillRect(0, -w * 1.6, len, w * 3.2);
    ctx.fillStyle = `rgba(255,240,120,${.7 * a})`; ctx.fillRect(0, -w * .5, len, w);
    ctx.fillStyle = `rgba(255,255,255,${.95 * a})`; ctx.fillRect(0, -w * .16, len, w * .32);
    const g0 = glowSprite('#FFE24A', 32); ctx.globalAlpha = a; ctx.drawImage(g0.c, -w * 2.5, -w * 2.5, w * 5, w * 5); ctx.drawImage(g0.c, len - w * 2, -w * 2, w * 4, w * 4);
    ctx.fillStyle = '#FFFBE0'; for(let i = 0; i < 6; i++){ const u = ((i * .173 + time * 1.7) % 1) * len; drawStar(u, Math.sin(i * 9 + time * 20) * w * .7, 2.5 + (i % 2) * 1.5, time * 4 + i); }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  // 탄
  for(const b of bullets){
    const a = Math.atan2(b.vy, b.vx);
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(a);
    ctx.fillStyle = 'rgba(0,122,255,.18)'; ctx.beginPath(); ctx.ellipse(-10, 0, 16, b.r * .9, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(0,122,255,.35)'; ctx.beginPath(); ctx.ellipse(-5, 0, 9, b.r * .7, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#007AFF'; ctx.beginPath(); ctx.moveTo(b.r + 5, 0); ctx.quadraticCurveTo(0, -b.r, -b.r, 0); ctx.quadraticCurveTo(0, b.r, b.r + 5, 0); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.ellipse(1, -b.r * .25, b.r * .5, b.r * .18, 0, 0, TAU); ctx.fill(); ctx.restore();
  }
  drawTapes(); drawRains();
  // 컴퍼스: 바늘·다리 두 개·그려지는 원
  drawRulers();
  for(const s of staples){ ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a); ctx.strokeStyle = TH === 'night' ? '#E6EAF2' : '#7D8794'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(5, -4); ctx.lineTo(5, 4); ctx.lineTo(-6, 4); ctx.stroke(); ctx.globalAlpha = .35; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-18, 0); ctx.stroke(); ctx.restore(); }
  for(const e of enemies){ if(e.dead || !(e.pinT > 0)) continue; ctx.save(); ctx.globalAlpha = Math.min(1, e.pinT * 3); ctx.strokeStyle = TH === 'night' ? '#E6EAF2' : '#5E6774'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; for(const sx of [-1, 1]){ ctx.beginPath(); ctx.moveTo(e.x + sx * e.r * .55 - 5, e.y - e.r * .2); ctx.lineTo(e.x + sx * e.r * .55 - 5, e.y - e.r * .2 - 6); ctx.lineTo(e.x + sx * e.r * .55 + 5, e.y - e.r * .2 - 6); ctx.lineTo(e.x + sx * e.r * .55 + 5, e.y - e.r * .2); ctx.stroke(); } ctx.restore(); }
  for(const c of compasses){ if(c.t < 0) continue; const k = Math.min(1, c.t / c.max), a = c.a0 + k * TAU, al = c.done ? Math.max(0, c.fade / .35) : 1, col = c.evo ? (TH === 'night' ? '#FFC94D' : '#E89A12') : (TH === 'night' ? '#8FB0FF' : '#3A5BD9');
    ctx.save(); ctx.globalAlpha = al; ctx.lineCap = 'round';
    for(const r of c.evo ? [c.R, c.R * .55] : [c.R]){ ctx.shadowColor = col; ctx.shadowBlur = 10; ctx.strokeStyle = col; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.arc(c.x, c.y, r, c.a0, a); ctx.stroke(); ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(c.x, c.y, r, c.a0, a); ctx.stroke(); }
    if(!c.done){ const tx = c.x + Math.cos(a) * c.R, ty = c.y + Math.sin(a) * c.R, hx = (c.x + tx) / 2 - Math.sin(a) * 0, hy = Math.min(c.y, ty) - c.R * .55;
      ctx.strokeStyle = TH === 'night' ? '#E8EEFF' : '#5B6478'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(hx, hy); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(hx, hy, 5, 0, TAU); ctx.fill(); ctx.fillStyle = TH === 'night' ? '#FFFFFF' : '#1F2026'; ctx.beginPath(); ctx.arc(tx, ty, 3.6, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(c.x, c.y, 2.4, 0, TAU); ctx.fill(); }
    ctx.restore(); }
  // 먹물병: 그림자 + 빙글 도는 병
  for(const b of bottles){ ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 4, 8, 3, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(b.x, b.y - (b.h || 0)); ctx.rotate(b.t * b.spin); ctx.fillStyle = TH === 'night' ? '#C9D6FF' : '#E8EEF8'; ctx.strokeStyle = '#3B2A5A'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-6, -6, 12, 14, 3); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#3B2A5A'; ctx.fillRect(-5, 1, 10, 6); ctx.fillRect(-3, -11, 6, 5); ctx.restore(); }
  // 종이비행기·종이학
  for(const q of planes){
    ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.a); ctx.scale(1.35, 1.35); const fl = Math.sin(q.wob * 14) * .25;
    if(q.crane){ ctx.fillStyle = TH === 'night' ? '#FFE9F0' : '#FFFFFF'; ctx.strokeStyle = '#E0352B'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(0, -3); ctx.lineTo(-11, -1); ctx.lineTo(0, 3); ctx.closePath(); ctx.fill(); ctx.stroke();
      for(const sd of [-1, 1]){ ctx.beginPath(); ctx.moveTo(3, 0); ctx.lineTo(-3, sd * (12 + fl * 10)); ctx.lineTo(-7, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = '#E0352B'; ctx.beginPath(); ctx.arc(11, -1, 1.6, 0, TAU); ctx.fill(); }
    else { ctx.fillStyle = TH === 'night' ? '#E8EEFF' : '#FFFFFF'; ctx.strokeStyle = TH === 'night' ? '#9DB0FF' : '#5B6070'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-9, -8); ctx.lineTo(-5, 0); ctx.lineTo(-9, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-5, 0); ctx.stroke(); }
    ctx.restore();
  }
  // 클립
  for(const c of clips){
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.spin);
    ctx.strokeStyle = '#46474C'; ctx.lineWidth = 3; ctx.beginPath();
    ctx.moveTo(-8, 4); ctx.lineTo(6, 4); ctx.arc(6, 0, 4, Math.PI / 2, -Math.PI / 2, true); ctx.lineTo(-6, -4); ctx.arc(-6, 0, 2.5, -Math.PI / 2, Math.PI / 2, true); ctx.lineTo(4, 1); ctx.stroke();
    ctx.restore();
  }
  // 지우개
  if(P.orbs) for(const o of P.orbs){
    ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(P.orbA * 2);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#FF2D55'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-o.r, -o.r * .7, o.r * 2, o.r * 1.4, 4) : ctx.rect(-o.r, -o.r * .7, o.r * 2, o.r * 1.4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#007AFF'; ctx.fillRect(-o.r, -o.r * .7, o.r * .7, o.r * 1.4);
    ctx.restore();
  }
  // 플레이어
  if(TH === 'night'){
    ctx.globalCompositeOperation = 'lighter';
    const cs = 170, ff = glowSprite('#D8FF8A', 14);
    for(let gx = Math.floor(x0 / cs) * cs; gx < x0 + vw + cs; gx += cs) for(let gy = Math.floor(y0 / cs) * cs; gy < y0 + vh + cs; gy += cs){
      const h = Math.abs(Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453) % 1; if(h > .55) continue;
      const fx2 = gx + (h * 7.3 % 1) * cs + Math.sin(time * .7 + h * 20) * 22, fy2 = gy + (h * 3.1 % 1) * cs + Math.cos(time * .9 + h * 13) * 18, a = .35 + .65 * Math.max(0, Math.sin(time * 2.2 + h * 40));
      ctx.globalAlpha = a; ctx.drawImage(ff.c, fx2 - 14, fy2 - 14, 28, 28); ctx.fillStyle = '#F4FFD0'; ctx.fillRect(fx2 - 1, fy2 - 1, 2, 2);
    }
    ctx.globalAlpha = .5; const pg = glowSprite(CH.color.slice(0, 7), 64); ctx.drawImage(pg.c, P.x - 150, P.y - 150, 300, 300);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  const blink = P.inv > 0 && Math.floor(P.inv * 20) % 2 === 0;
  if(!blink) drawSpirit(P.x, P.y, P.r, CH.color, P.face, time, CH.id);
  // 피해 숫자
  ctx.textAlign = 'center';
  for(const tx of texts){
    ctx.globalAlpha = Math.min(1, tx.t * 2.5);
    ctx.font = (tx.crit ? '800 17px ' : '700 13px ') + 'Pretendard Variable, Pretendard, sans-serif';
    ctx.lineWidth = 3; ctx.strokeStyle = TH === 'night' ? 'rgba(5,6,12,.8)' : 'rgba(255,255,255,.9)'; ctx.strokeText(tx.v, tx.x, tx.y);
    ctx.fillStyle = tx.crit ? '#FF9500' : TH === 'night' ? '#9CC8FF' : '#0058BA'; ctx.fillText(tx.v, tx.x, tx.y);
  }
  ctx.globalAlpha = 1;

  // 화면 고정 요소
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if(TH === 'night'){ const cx = W / 2, cy = camY(), gr = ctx.createRadialGradient(cx, cy, 110, cx, cy, Math.max(W, H) * .72); gr.addColorStop(0, 'rgba(2,3,8,0)'); gr.addColorStop(1, 'rgba(2,3,8,.62)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); }
  else { const k = Math.max(W, H); if(!ARTC.vig || ARTC.vigK !== k){ const [c, g] = mkCanvas(256, 256); const gr = g.createRadialGradient(128, 128, 60, 128, 128, 182); gr.addColorStop(0, 'rgba(90,70,40,0)'); gr.addColorStop(1, 'rgba(90,70,40,.16)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); ARTC.vig = c; ARTC.vigK = k; } ctx.drawImage(ARTC.vig, 0, 0, W, H); }
  if(stick.on && state === 'play'){
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.strokeStyle = 'rgba(0,0,0,.08)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(stick.ox, stick.oy, 52, 0, TAU); ctx.fill(); ctx.stroke();
    const dx = stick.x - stick.ox, dy = stick.y - stick.oy, d = Math.min(52, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
    ctx.fillStyle = CH.color; ctx.beginPath(); ctx.arc(stick.ox + Math.cos(a) * d, stick.oy + Math.sin(a) * d, 20, 0, TAU); ctx.fill();
  }
  // 화면 밖 정예·상자·보스 화살표
  const marks = [...enemies.filter(e => e.elite || e.boss).map(e => [e.x, e.y, '#E0352B']), ...chests.map(c => [c.x, c.y, '#007AFF'])];
  for(const [mx, my, col] of marks){
    const sx2 = (mx - P.x) * zoom + W / 2, sy2 = (my - P.y) * zoom + H / 2;
    if(sx2 > 0 && sx2 < W && sy2 > 0 && sy2 < H) continue;
    const a = Math.atan2(sy2 - H / 2, sx2 - W / 2), m = 26;
    const px = clamp(W / 2 + Math.cos(a) * W, m, W - m), py = clamp(H / 2 + Math.sin(a) * H, m + 120, H - m);
    ctx.save(); ctx.translate(px, py); ctx.rotate(a); ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-6, -9); ctx.lineTo(-6, 9); ctx.closePath(); ctx.fill(); ctx.restore();
  }
}

/* ───────── 첫 화면 배경 연출 ───────── */
let demo = null;
function setupDemo(){
  CH = CHARS.find(c => c.id === save.lastChar) || CHARS[0]; ST = STAGES[save.lastStage] || STAGES[0];
  P = {x:0, y:0, r:16, face:0, inv:0, orbs:[]};
  enemies = []; bullets = []; eshots = []; gems = []; parts = []; texts = []; pools = []; goo = []; tapes = []; tapeLast = null; chests = []; bottles = []; staples = []; rulers = []; compasses = []; beams = []; swings = []; clips = []; rains = []; planes = [];
  flowers = []; time = 0;
  for(let i = 0; i < 140; i++){ const a = Math.random() * TAU, d = rnd(60, 520); flowers.push({x:Math.cos(a) * d, y:Math.sin(a) * d * .8, c:pick(flowersOf(ST)), s:rnd(3, 6), rot:Math.random() * TAU, g:1, petals:5}); }
  demo = {blobs:Array.from({length:18}, (_, i) => ({a:i / 18 * TAU, d:rnd(200, 360), r:rnd(10, 24), seed:i * 3.1}))};
}
function drawDemo(dt){
  time += dt;
  P.face = Math.sin(time * .7) * 1.2 - Math.PI / 2; P.y = Math.sin(time) * 4;
  enemies = demo.blobs.map(b => {
    const d = b.d + Math.sin(time * .8 + b.seed) * 30;
    return {x:Math.cos(b.a + time * .08) * d, y:P.y + Math.sin(b.a + time * .08) * d * .75, r:b.r, wob:time * 3, seed:b.seed, col:'#2B2D33', hit:0, kind:'blot'};
  });
  if(Math.random() < dt * 1.4){ const b = pick(enemies); puff(b.x, b.y, '#2B2D33', 6); flowers.push({x:b.x, y:b.y, c:pick(flowersOf(ST)), s:rnd(4, 6), rot:0, g:0, petals:6}); if(flowers.length > 260) flowers.shift(); }
  for(const f of flowers) if(f.g < 1) f.g = Math.min(1, f.g + dt * 2);
  for(const p of parts){ p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .9; p.vy *= .9; }
  parts = parts.filter(p => p.t > 0);
  P.orbA = time * 2.2; P.orbs = [0, 1, 2].map(i => ({x:Math.cos(P.orbA + i * TAU / 3) * 52, y:P.y + Math.sin(P.orbA + i * TAU / 3) * 52, r:9}));
  P.inv = 0;
  draw();
}

/* ───────── HUD ───────── */
function renderSlots(){
  const el = $('slots'); if(!P || !P.w) return;
  let h = '';
  for(const k in P.w) h += `<div class="slot${P.evo[k] ? ' evo' : ''}" title="${P.evo[k] ? WEAPONS[k].evo : WEAPONS[k].name}">${svg(k)}<b>${P.evo[k] ? '진' : P.w[k]}</b></div>`;
  for(const k in P.p) h += `<div class="slot passive" title="${PASSIVES[k].name}">${svg(k)}<b>${P.p[k]}</b></div>`;
  el.innerHTML = h;
}
function buildHTML(){
  let h = '';
  for(const k in P.w) h += `<div class="slot${P.evo[k] ? ' evo' : ''}">${svg(k)}<b>${P.evo[k] ? '진' : P.w[k]}</b></div>`;
  for(const k in P.p) h += `<div class="slot passive">${svg(k)}<b>${P.p[k]}</b></div>`;
  return h;
}
let hudT = 0;
function hud(){
  $('lv').textContent = 'Lv ' + P.lv;
  $('xpb').style.width = Math.min(100, P.xp / P.next * 100) + '%';
  $('hpb').style.width = (P.hp / P.maxHp * 100) + '%';
  skillHud();
  $('kills').textContent = kills;
  $('timer').textContent = fmt(time);
  if(boss) $('bossHp').style.width = Math.max(0, boss.hp / boss.maxHp * 100) + '%';
}
let toastT = null;
function toast(msg, big){
  const t = $('toast'); t.textContent = msg; t.classList.toggle('big', !!big); t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), big ? 2600 : 1800);
}

/* ───────── 화면 전환 ───────── */
const SCREENS = ['scrTitle', 'scrSelect', 'scrShop', 'scrRecords', 'scrRank', 'scrSettings', 'scrLevel', 'scrChest', 'scrPause', 'scrEnd'];
function showScreen(id, overlay){
  if(!overlay) SCREENS.forEach(s => $(s).classList.remove('on'));
  $(id).classList.add('on');
  if(id === 'scrTitle') renderTitle();
  if(id === 'scrSelect') renderSelect();
  if(id === 'scrShop') renderShop();
  if(id === 'scrRecords') renderRecords();
  if(id === 'scrSettings') renderSettings();
  if(id === 'scrRank') renderRank();
}
function closeScreen(id){ $(id).classList.remove('on'); }
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { audio(); sfx('ui'); showScreen(b.dataset.go); }));

function renderTitle(){ $('inkTitle').textContent = save.ink.toLocaleString(); }
let selChar = save.lastChar, selStage = save.lastStage, selMode = save.lastMode || 'boss';
function charLockText(c){ const a = ACH.find(x => x.id === c.unlock); return a ? a.desc : ''; }
function renderSelect(){
  if(!unlocked(CHARS.find(c => c.id === selChar)?.unlock)) selChar = 'blue';
  if(!unlocked(STAGES[selStage]?.unlock)) selStage = 0;
  const cg = $('charGrid'); cg.innerHTML = '';
  for(const c of CHARS){
    const ok = unlocked(c.unlock);
    const b = document.createElement('button');
    b.className = 'pick' + (selChar === c.id ? ' sel' : '') + (ok ? '' : ' locked');
    b.innerHTML = `<canvas width="88" height="88"></canvas><b>${ok ? c.name : '???'}</b><span>${ok ? c.title + '<br>' + c.desc : charLockText(c)}</span>${ok ? `<span class="tag">${WEAPONS[c.weapon].name}</span>` : '<span class="lock">잠김</span>'}`;
    b.onclick = () => { if(!ok){ sfx('hurt'); return; } selChar = c.id; sfx('ui'); renderSelect(); };
    cg.appendChild(b);
    const cc = b.querySelector('canvas').getContext('2d');
    drawAvatar(cc, ok ? c : null, c);
  }
  if(selMode === 'endless' && !save.ach.clear0) selMode = 'boss';
  const mr = $('modeRow'); mr.innerHTML = '';
  for(const [id, nm, ds] of [['boss', '보스전', '10분 버티고 보스를 물리쳐요'], ['endless', '끝없는 정원', save.ach.clear0 ? '10분마다 보스, 쓰러질 때까지' : '종이 정원 보스를 물리치면 열려요']]){
    const ok = id === 'boss' || save.ach.clear0, b = document.createElement('button');
    b.className = 'mode' + (selMode === id ? ' sel' : '') + (ok ? '' : ' locked');
    b.innerHTML = `<b>${nm}</b><span>${ds}</span>`;
    b.onclick = () => { if(!ok){ sfx('hurt'); return; } selMode = id; sfx('ui'); renderSelect(); };
    mr.appendChild(b);
  }
  const sg = $('stageGrid'); sg.innerHTML = '';
  for(const s of STAGES){
    const ok = unlocked(s.unlock), best = save.best[s.id] && save.best[s.id].time !== undefined ? save.best[s.id] : null;
    const b = document.createElement('button');
    b.className = 'pick' + (selStage === s.id ? ' sel' : '') + (ok ? '' : ' locked');
    const thumb = `background:${s.bg};box-shadow:inset 0 0 0 1px rgba(0,0,0,.05);background-image:${s.grid === 'dots' ? 'radial-gradient(rgba(112,115,124,.3) 1.2px,transparent 1.4px);background-size:14px 14px' : s.grid === 'news' ? 'repeating-linear-gradient(180deg,rgba(60,50,40,.12) 0 3px,transparent 3px 9px)' : s.grid === 'hanji' ? 'linear-gradient(100deg,transparent 30%,rgba(30,30,40,.22) 31% 36%,transparent 37%),radial-gradient(circle at 82% 75%,rgba(224,53,43,.4) 0 6px,transparent 7px)' : 'radial-gradient(circle at 30% 40%,rgba(105,165,255,.3),transparent 40%),radial-gradient(circle at 75% 60%,rgba(127,224,224,.35),transparent 45%)'}`;
    b.innerHTML = `<div class="thumb" style="${thumb}"></div><b>${s.name}</b><span>${ok ? s.desc : (ACH.find(a => a.id === s.unlock)?.desc || '')}</span>${ok ? `<span class="tag">${best ? (best.win ? '되찾음 · ' : '') + '최고 ' + fmt(best.time) : '처음'}</span>` : '<span class="lock">잠김</span>'}`;
    b.onclick = () => { if(!ok){ sfx('hurt'); return; } selStage = s.id; sfx('ui'); renderSelect(); };
    sg.appendChild(b);
  }
}
function drawAvatar(c2, ch, raw){
  // drawSpirit는 전역 ctx를 쓰므로 잠시 바꿔요
  ctxSwap(c2, () => {
    c2.clearRect(0, 0, 88, 88);
    if(ch) drawSpirit(44, 50, 22, ch.color, Math.PI / 2 - .3, 0, ch.id);
    else { c2.fillStyle = '#E3E4E8'; c2.beginPath(); c2.arc(44, 46, 24, 0, TAU); c2.fill(); c2.fillStyle = '#9A9DA5'; c2.font = '700 22px sans-serif'; c2.textAlign = 'center'; c2.fillText('?', 44, 54); }
  });
}
function ctxSwap(c2, fn){ const keep = ctx; ctx = c2; try{ fn(); } finally { ctx = keep; } }
$('goBtn').onclick = () => { save.lastChar = selChar; save.lastStage = selStage; save.lastMode = selMode; persist(); startRun(); };

function renderShop(){
  $('inkShop').textContent = save.ink.toLocaleString();
  const box = $('shopList'); box.innerHTML = '';
  for(const it of SHOP){
    const l = save.shop[it.id] || 0, maxed = l >= it.max, cost = shopCost(it, l);
    const d = document.createElement('div'); d.className = 'shop';
    d.innerHTML = `<div class="ic">${svg(it.icon)}</div><div class="tx"><b>${it.name}</b><span>${it.desc}</span><div class="pips">${Array.from({length:it.max}, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</div></div>
      <button class="buy" ${maxed || save.ink < cost ? 'disabled' : ''}>${maxed ? '최대' : `<span class="drop"></span>${cost}`}</button>`;
    d.querySelector('.buy').onclick = () => { if(maxed || save.ink < cost) return; save.ink -= cost; save.shop[it.id] = l + 1; if(l + 1 >= it.max) grantAch('shopmax'); persist(); sfx('buy'); renderShop(); };
    box.appendChild(d);
  }
}
function renderRecords(){
  const s = save.stats;
  $('recStats').innerHTML = [[s.runs, '플레이'], [s.kills.toLocaleString(), '누적 처치'], [s.bosses, '보스 처치'], [fmt(s.time || 0).replace(/^(\d+):/, (m, a) => a + '분 ').replace(/분 (\d+)$/, '분'), '총 플레이']]
    .map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('');
  const done = ACH.filter(a => save.ach[a.id]).length;
  $('achCount').textContent = `${done}/${ACH.length}`;
  $('achList').innerHTML = ACH.map(a => `<div class="ach${save.ach[a.id] ? ' done' : ''}"><div class="m">${svg(save.ach[a.id] ? 'check' : 'lock')}</div><div><b>${a.name}</b><span>${a.desc}${a.reward ? ' · ' + a.reward : ''} · 방울 ${a.ink}</span></div></div>`).join('');
}
function renderSettings(){
  const tr = $('themeRow'); if(tr){ tr.innerHTML = [['day', '종이 낮'], ['night', '밤 정원'], ['sumi', '먹과 한지']].map(([k, n]) => `<button class="btn ${TH === k ? 'primary' : 'ghost'}" data-th="${k}">${n}</button>`).join(''); tr.querySelectorAll('button').forEach(b => b.onclick = () => { TH = b.dataset.th; save.set.theme = TH; persist(); applyTheme(); renderSettings(); sfx('ui'); }); }
  for(const [id, k] of [['setMusic', 'music'], ['setSfx', 'sfx'], ['setShake', 'shake'], ['setNums', 'nums'], ['setVib', 'vib']]){
    const el = $(id); el.checked = !!save.set[k];
    el.onchange = () => { save.set[k] = el.checked; persist(); applyAudioSettings(); if(k === 'music'){ if(el.checked) Music.start(); } sfx('ui'); };
  }
}
let resetArm = 0;
$('resetBtn').onclick = () => {
  if(Date.now() - resetArm > 3000){ resetArm = Date.now(); $('resetBtn').textContent = '한 번 더 누르면 지워져요'; setTimeout(() => $('resetBtn').textContent = '기록 모두 지우기', 3000); return; }
  const set = save.set; save = DEFAULT_SAVE(); save.set = set; persist(); $('resetBtn').textContent = '지웠어요'; selChar = 'blue'; selStage = 0;
};

const GameRankWeek = () => window.GameRank ? GameRank.weekKey() : '0';
function renderRank(){
  if(!window.GameRank){ $('rankBoard').innerHTML = '<p class="desc">랭킹을 불러오지 못했어요.</p>'; return; }
  const boards = [{id:'week:' + GameRankWeek(), label:'이번 주'}, ...STAGES.map(s => ({id:'all:' + s.id, label:s.name})), ...STAGES.map(s => ({id:'endless:' + s.id, label:'끝없는 ' + s.name}))];
  GameRank.renderBoard($('rankBoard'), {boards, fmt:r => { const d = r.detail || {}, c = CHARS.find(x => x.id === d.c); return {score:Number(r.score).toLocaleString(), sub:[c && c.name, d.t !== undefined && fmt(d.t), d.k !== undefined && d.k + '마리', d.b ? '보스 ' + d.b : ''].filter(Boolean).join(' · ')}; }});
}
/* ───────── 업적 ───────── */
let runUnlocks = [];
function grantAch(id){
  if(save.ach[id]) return;
  const a = ACH.find(x => x.id === id); if(!a) return;
  save.ach[id] = Date.now(); save.ink += a.ink; runUnlocks.push(a);
  if(state === 'play' || state === 'chest') toast(`업적: ${a.name}`);
  if(CHARS.every(c => unlocked(c.unlock))) grantAch('allchar');
  persist();
}

/* ───────── 흐름 ───────── */
let last = performance.now();
function loop(now){
  document.documentElement.classList.toggle('nr-hide', ['play','level','chest'].includes(state));
  if(window.AutoQ) AutoQ.frame('ink', now - last, resize);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if(state === 'menu') drawDemo(dt);
  else {
    if(state === 'play') update(dt);
    draw();
    if(state === 'play' || state === 'level' || state === 'chest'){ hudT -= dt; if(hudT <= 0){ hudT = .1; hud(); } }
    if(state === 'play'){
      if(time >= 180) grantAch('survive3');
      if(time >= 300 && ST.id === 2 && !run.gooHit) grantAch('goo0');
      if(P.lv >= 25) grantAch('lv25');
      if(kills >= 1000) grantAch('run1000');
      if(run.noHitBest >= 120) grantAch('nohit');
      if(save.stats.kills + kills >= 500) grantAch('kills500');
    }
  }
  requestAnimationFrame(loop);
}
function startRun(){
  audio(); if(actx && actx.state === 'suspended') actx.resume();
  newRun(selChar, selStage);
  runUnlocks = [];
  state = 'play'; last = performance.now();
  SCREENS.forEach(s => $(s).classList.remove('on'));
  skillIcons(); skQueue = []; Object.assign(P, {dashCd:0, skCd:0, ult:0, dashT:0});
  $('hud').hidden = false; $('bossBar').hidden = true; $('goal').textContent = '보스 10:00';
  renderSlots(); hud();
  const touch = matchMedia('(pointer:coarse)').matches;
  $('hint').textContent = (touch ? '화면을 누른 채 끌어서 움직여요' : 'WASD나 방향키로 움직여요') + ' · 공격은 자동이에요';
  $('hint').style.opacity = 1;
  setTimeout(() => { if(state === 'play'){ $('hint').textContent = '파란 조각을 모으면 레벨업, 10분 버티면 보스가 나와요'; } }, 3500);
  setTimeout(() => $('hint').style.opacity = 0, 7500);
  Music.mode = 'calm'; Music.intensity = 0; if(save.set.music) Music.start();
  sfx('level');
  // 시작하자마자 화면 안에서 먹물 방울이 번져 나와요(첫 1초부터 할 일이 보이게)
  setTimeout(() => { if(state !== 'play') return; const n = 6, r = Math.min(W, H) / zoom * .4; for(let i = 0; i < n; i++){ const a = -Math.PI * (.15 + i / (n - 1) * .7); bfx.push({mark:true, x:P.x + Math.cos(a) * r, y:P.y + Math.sin(a) * r, t:0, max:.7 + i * .06, kind:'blot'}); } }, 700);
}
function pause(){
  state = 'pause'; stick.on = false;
  $('pauseInfo').textContent = `${ST.name} · ${CH.name} · ${fmt(time)} · 레벨 ${P.lv} · ${kills}마리`;
  $('pauseBuild').innerHTML = buildHTML();
  if(window.PauseKit) $('pauseGoals').innerHTML = PauseKit.goals(ACH, save.ach);
  $('pMusic').textContent = save.set.music ? '음악 켜짐' : '음악 꺼짐';
  $('pSfx').textContent = save.set.sfx ? '효과음 켜짐' : '효과음 꺼짐';
  showScreen('scrPause', true);
}
function resume(){ closeScreen('scrPause'); state = 'play'; last = performance.now(); }
$('pauseBtn').onclick = () => { if(state === 'play') pause(); };
$('resumeBtn').onclick = resume;
$('pMusic').onclick = () => { save.set.music = !save.set.music; persist(); applyAudioSettings(); if(save.set.music) Music.start(); $('pMusic').textContent = save.set.music ? '음악 켜짐' : '음악 꺼짐'; };
$('pSfx').onclick = () => { save.set.sfx = !save.set.sfx; persist(); applyAudioSettings(); $('pSfx').textContent = save.set.sfx ? '효과음 켜짐' : '효과음 꺼짐'; };
let quitArm = 0;
$('quitBtn').onclick = () => {
  if(Date.now() - quitArm > 2500){ quitArm = Date.now(); $('quitBtn').textContent = '한 번 더 누르면 나가요'; setTimeout(() => $('quitBtn').textContent = '포기하고 나가기', 2500); return; }
  $('quitBtn').textContent = '포기하고 나가기'; closeScreen('scrPause'); endRun(false, true);
};
function runScore(){ return Math.round((kills * 10 + Math.floor(time) * 5 + run.bosses * 5000 * (ST.id + 1) + P.lv * 50) * (run.endless ? 1 : 1)); }
function endRun(win, quit){
  if(state === 'end') return;
  state = 'end'; stick.on = false; hud();
  Music.mode = 'calm'; Music.intensity = 0;
  const earned = Math.floor((kills / 7 + time / 8 + (win ? 120 + ST.id * 80 : 0)) * (1 + ST.id * .35));
  save.ink += earned; save.stats.runs++; save.stats.kills += kills; save.stats.time = (save.stats.time || 0) + Math.floor(time);
  save.stats.inkTotal = (save.stats.inkTotal || 0) + earned;
  if(run.endless) win = run.bosses > 0;
  const score = runScore();
  if(score >= 50000) grantAch('score50k'); if(score >= 200000) grantAch('score200k');
  if(run.endless && time >= 1200) grantAch('endless20'); if(run.endless && time >= 2400) grantAch('endless40');
  if(save.stats.kills >= 10000) grantAch('kills10k');
  if(save.ach.clear0) grantAch('endless');
  grantAch('first');
  if(save.stats.kills >= 500) grantAch('kills500');
  if((save.stats.inkTotal || 0) >= 2000) grantAch('rich');
  const bkey = run.endless ? 'e' + ST.id : ST.id;
  const prevB = save.best[bkey];
  const isNew = !prevB || score > (prevB.pts || 0);
  if(isNew) save.best[bkey] = {score, pts:score, time:Math.floor(time), kills, win, lv:P.lv, char:CH.id};
  persist();
  const modeName = run.endless ? ' · 끝없는 정원' : '';
  $('endEyebrow').textContent = (isNew ? '새 최고 기록 · ' : '') + ST.name + modeName;
  $('endTitle').textContent = run.endless ? `${run.bosses}번의 밤을 지켰어요` : win ? '정원을 되찾았어요' : quit ? '정원을 잠시 떠났어요' : '잉크에 덮였어요';
  $('rScore').textContent = score.toLocaleString();
  if(window.ResultKit) ResultKit.show($('rScore'), score, prevB ? prevB.pts || 0 : 0);
  const detail = {c:CH.id, t:Math.floor(time), k:kills, lv:P.lv, b:run.bosses};
  const entries = quit && time < 60 ? [] : [{board:(run.endless ? 'endless:' : 'all:') + ST.id, score, detail}, {board:'week:' + GameRankWeek(), score:Math.round(score * (1 + ST.id * .5)), detail:Object.assign({s:ST.id, e:run.endless ? 1 : 0}, detail)}];
  if(window.GameRank && entries.length) GameRank.renderSubmit($('rankSubmit'), {entries, label:'점수 ' + score.toLocaleString()}); else $('rankSubmit').innerHTML = '';
  $('rTime').textContent = fmt(time); $('rKills').textContent = kills.toLocaleString(); $('rLv').textContent = P.lv;
  $('rInk').textContent = '+' + earned.toLocaleString();
  const ul = [];
  for(const a of runUnlocks) ul.push(`업적 달성: ${a.name} (+${a.ink})${a.reward ? ' · ' + a.reward : ''}`);
  $('rUnlocks').innerHTML = ul.map(t => `<div>${t}</div>`).join('');
  $('endBuild').innerHTML = buildHTML();
  $('hud').hidden = true; $('vignette').style.opacity = 0;
  SCREENS.forEach(s => $(s).classList.remove('on'));
  showScreen('scrEnd', true);
  sfx(win ? 'win' : 'lose');
}
$('againBtn').onclick = () => startRun();
$('toTitleBtn').onclick = () => { state = 'menu'; setupDemo(); showScreen('scrTitle');
if(window.GameRank) GameRank.init('ink-garden').then(r => { if(!r) return; if(r.error) toast(r.error); else { toast(`랭킹에 올렸어요${r.rank ? ' · ' + r.rank + '위' : ''}`); showScreen('scrRank'); } }); };
$('shareBtn').onclick = async () => {
  const txt = `잉크 정원 · ${ST.name} · ${CH.name}: ${$('endTitle').textContent}. ${$('rTime').textContent} 버팀, ${$('rKills').textContent}마리, 레벨 ${$('rLv').textContent}. ${location.href}`;
  try{ await navigator.clipboard.writeText(txt); $('shareBtn').textContent = '복사했어요'; }catch(e){ $('shareBtn').textContent = '복사가 안 돼요'; }
  setTimeout(() => $('shareBtn').textContent = '결과 복사', 1600);
};
// 첫 터치에 소리 켜기 (브라우저 정책)
addEventListener('pointerdown', () => { audio(); if(actx && actx.state === 'suspended') actx.resume(); if(save.set.music && !Music.on) Music.start(); }, {once:true});

setupDemo(); showScreen('scrTitle');
requestAnimationFrame(loop);

// 시험용 훅
window.__ink = {agedOn, beadSpots, beadTouch, quietOn, quietN, loopOn, loopStep, springOn, fleeOn, crowdMate, doUlt, get time(){ return time; }, set time(v){ time = v; }, get staples(){ return staples; }, get eshots(){ return eshots; }, get rulers(){ return rulers; }, hurtPlayer, sfx, makeEnemy, damage, killEnemy, get critters(){ return critters; }, get flowers(){ return flowers; }, get tapes(){ return tapes; }, get bfx(){ return bfx; }, get goo(){ return goo; }, get state(){ return state; }, sizes:() => ({flowers:flowers.length, parts:parts.length, stains:stains.length, gems:gems.length, texts:texts.length, bullets:bullets.length, eshots:eshots.length, pools:pools.length, trail:(P.trail || []).length}), get gems(){ return gems; }, get compasses(){ return compasses; }, get P(){ return P; }, get enemies(){ return enemies; }, get save(){ return save; },
  get time(){ return time; }, set time(v){ time = v; while(events.length && events[0].t < v - 1) events.shift(); },
  get boss(){ return boss; }, start:(c, s) => { selChar = c || 'blue'; selStage = s || 0; startRun(); }, give:(k, n) => { for(let i = 0; i < (n || 1); i++){ if(WEAPONS[k]) P.w[k] = Math.min(MAX_W, (P.w[k] || 0) + 1); else P.p[k] = Math.min(MAX_P, (P.p[k] || 0) + 1); } recalc(); renderSlots(); },
  chest:() => openChest(false), unlockAll:() => { ACH.forEach(a => save.ach[a.id] = 1); persist(); }};
})();
