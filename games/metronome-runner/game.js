/* 메트로놈 러너 · 게임방 4호작
   박자에 맞춰 뛰고(아래 줄) 음표를 터뜨리는(위 줄) 두 줄 리듬 러너.
   음악과 악보를 같은 리듬 격자에서 함께 만들어서, 들리는 소리와 블록이 늘 맞아요. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;
function resize(){ DPR = Math.min(window.AutoQ ? AutoQ.cap('metronome') : 2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); }
addEventListener('resize', resize); resize();
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
function rng(a){ return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const J = (w, a, b) => { w = String(w); const c = w.charCodeAt(w.length - 1); const has = c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 > 0 : '013678'.includes(w.slice(-1)); return w + (has ? a : b); };

/* ───────── 저장 ───────── */
const KEY = 'metrorun.v1';
const DEF = () => ({coins:0, best:{}, owned:{skin:['blue'], trail:['none']}, skin:'blue', trail:'none', perk:{shoe:0, water:0}, ach:{},
  stats:{plays:0, notes:0, perfect:0, passed:0, fc:0, maraBars:0, maraBpm:0, maraScore:0, dailyLast:'', dailyStreak:0, dailyDays:0, tempoBest:0, maxCombo:0},
  set:{music:true, sfx:true, vib:true, speed:1, offset:0}, lastStage:0, lastDiff:1});
let save = DEF();
try{ const s = JSON.parse(localStorage.getItem(KEY)); if(s) save = Object.assign(DEF(), s, {stats:Object.assign(DEF().stats, s.stats), set:Object.assign(DEF().set, s.set), perk:Object.assign(DEF().perk, s.perk)}); }catch(e){}
function persist(){ try{ localStorage.setItem(KEY, JSON.stringify(save)); }catch(e){} }

/* ───────── 무대와 곡 ───────── */
const STAGES = [
  {name:'연습실', desc:'메트로놈이 처음 깨어나는 방. 천천히 몸을 풀어요.', acc:'#007AFF', soft:'#EAF3FF', wall:['#F4F8FF', '#E6EEFB'], ground:'#D7E2F4', theme:0, songs:[
    {id:'s0a', style:0, lay:0, name:'첫 박자', bpm:92, key:60, minor:false},
    {id:'s0b', style:2, lay:2, name:'활 올리기', bpm:100, key:62, minor:false},
    {id:'s0c', style:1, lay:0, name:'졸린 메트로놈', bpm:104, key:57, minor:true, boss:true, shift:120}]},
  {name:'긴 복도', desc:'문마다 다른 발소리가 새어 나와요.', acc:'#7A5AF8', soft:'#F0ECFE', wall:['#F7F5FD', '#ECE8FA'], ground:'#DCD6F2', theme:1, songs:[
    {id:'s1a', style:3, lay:1, name:'복도 끝 문', bpm:108, key:65, minor:false},
    {id:'s1b', style:1, lay:2, name:'발소리 리듬', bpm:114, key:62, minor:true},
    {id:'s1c', style:4, lay:0, name:'문지기 시계', bpm:118, key:64, minor:true, boss:true, shift:134}]},
  {name:'옥상 정원', desc:'바람과 화분 사이로 박자가 빨라져요.', acc:'#1F9E8A', soft:'#E4F6F2', wall:['#EEF9F6', '#DDF1EB'], ground:'#CBE6DE', theme:2, songs:[
    {id:'s2a', style:2, lay:1, name:'햇빛 물주기', bpm:124, key:67, minor:false},
    {id:'s2b', style:0, lay:2, name:'바람개비', bpm:130, key:64, minor:false},
    {id:'s2c', style:3, lay:0, name:'구름 지휘자', bpm:132, key:62, minor:true, boss:true, shift:150}]},
  {name:'비 오는 거리', desc:'빗방울이 엇박으로 떨어져요.', acc:'#E8743B', soft:'#FDEEE6', wall:['#F2F4F8', '#E3E7EF'], ground:'#D3D9E4', theme:3, songs:[
    {id:'s3a', style:3, lay:1, name:'빗방울 계단', bpm:140, key:63, minor:true},
    {id:'s3b', style:2, lay:2, name:'우산 셔플', bpm:146, key:65, minor:false},
    {id:'s3c', style:4, lay:0, name:'번개 템포', bpm:150, key:61, minor:true, boss:true, shift:168}]},
  {name:'콘서트홀', desc:'큰 무대. 거대 메트로놈이 기다려요.', acc:'#D6455D', soft:'#FCEBEE', wall:['#FFF8F2', '#F8EADF'], ground:'#EBD7C8', theme:4, songs:[
    {id:'s4a', style:4, lay:1, name:'막이 오르면', bpm:156, key:62, minor:false},
    {id:'s4b', style:3, lay:1, name:'앙코르 러시', bpm:164, key:64, minor:true},
    {id:'s4c', style:0, lay:0, name:'거대 메트로놈', bpm:168, key:60, minor:true, boss:true, shift:184}]},
  {name:'별빛 천문대', desc:'커튼콜 뒤의 비밀 무대. 별빛 음표는 다가올수록 희미해져요.', acc:'#3D5AFE', soft:'#E9EDFF', wall:['#EEF1FF', '#DCE2FA'], ground:'#CDD5F2', theme:5, songs:[
    {id:'s5a', style:2, lay:2, name:'망원경 왈츠', bpm:172, key:66, minor:false},
    {id:'s5b', style:1, lay:1, name:'유성 셔플', bpm:178, key:63, minor:true},
    {id:'s5c', style:4, lay:0, name:'별자리 지휘자', bpm:180, key:61, minor:true, boss:true, shift:196}]}
];
const DIFFS = ['쉬움', '보통', '어려움'];
const ALL_SONGS = STAGES.flatMap((s, si) => s.songs.map((g, gi) => ({...g, si, gi})));
const songKey = (id, d) => id + ':' + d;
function songPassed(id){ return [0, 1, 2].some(d => save.best[songKey(id, d)]?.pass); }
function songUnlocked(si, gi){ if(si === 0 && gi === 0) return true; const prev = gi > 0 ? STAGES[si].songs[gi - 1] : STAGES[si - 1].songs[2]; return songPassed(prev.id); }
function stageUnlocked(si){ return songUnlocked(si, 0); }
function totalStars(){ return Object.values(save.best).reduce((a, b) => a + (b.stars || 0), 0); }

/* ───────── 꾸미기 ───────── */
const SKINS = [
  {id:'blue', name:'후드 러너', col:'#007AFF', cost:0},
  {id:'mint', name:'금발 러너', col:'#1F9E8A', cost:40},
  {id:'sunset', name:'수염 대장', col:'#E8743B', cost:60},
  {id:'violet', name:'모자 마법사', col:'#7A5AF8', cost:90},
  {id:'mono', name:'투구 기사', col:'#2E2F33', cost:120},
  {id:'gold', name:'금빛 후드', col:'#D4A017', cost:300}
];
const TRAILS = [
  {id:'none', name:'없음', cost:0}, {id:'note', name:'음표 꼬리', cost:60}, {id:'ring', name:'박자 고리', cost:100}, {id:'rainbow', name:'무지개 띠', cost:180},
  // 사지 않고 기록으로 여는 꼬리
  {id:'shooting', name:'별똥 꼬리', cost:0, req:{stars:60}, how:'별 60개 모으기'},
  {id:'flame', name:'피버 불꽃', cost:0, req:{ach:'fev3'}, how:'피버 ×3 업적'},
  {id:'comet', name:'혜성 꼬리', cost:0, req:{ach:'b5'}, how:'별자리 지휘자 완주'}
];
function trailOpen(t){ if(!t.req) return true; if(t.req.stars) return totalStars() >= t.req.stars; if(t.req.ach) return !!save.ach[t.req.ach]; return false; }
// 새로 열린 꼬리는 가방에 넣고 결과 화면에 알려 줘요
function checkTrailUnlocks(){ const out = []; for(const t of TRAILS) if(t.req && trailOpen(t) && !save.owned.trail.includes(t.id)){ save.owned.trail.push(t.id); out.push(t); } if(out.length) persist(); return out; }
const PERKS = [
  {id:'shoe', name:'튼튼한 운동화', desc:'놓칠 때 줄어드는 체력 -12%', cost:[50, 110, 200]},
  {id:'water', name:'물병', desc:'완벽할 때 차오르는 체력 +50%', cost:[50, 110, 200]}
];

/* ───────── 업적 ───────── */
const ACH = [
  {id:'first', name:'첫 무대', desc:'곡 하나를 끝까지 달려요'},
  {id:'pass5', name:'다섯 곡', desc:'서로 다른 곡 5개 완주'},
  {id:'pass15', name:'모든 곡', desc:'15곡 모두 완주'},
  {id:'b0', name:'졸음 깨우기', desc:'연습실 보스 곡 완주'},
  {id:'b1', name:'문을 열어요', desc:'긴 복도 보스 곡 완주'},
  {id:'b2', name:'구름 위로', desc:'옥상 정원 보스 곡 완주'},
  {id:'b3', name:'번개보다 빠르게', desc:'비 오는 거리 보스 곡 완주'},
  {id:'b4', name:'커튼콜', desc:'거대 메트로놈 완주'},
  {id:'b5', name:'별을 잇다', desc:'별자리 지휘자 완주'},
  {id:'pass18', name:'천문대의 손님', desc:'18곡 모두 완주'},
  {id:'ghost50', name:'별빛 손끝', desc:'별빛 음표 50개를 완벽으로'},
  {id:'bossBreak', name:'시계 멈추기', desc:'보스 곡에서 태엽 막대를 끝까지 풀어요'},
  {id:'modPass', name:'눈보다 귀', desc:'도전 옵션을 켜고 곡을 완주해요'},
  {id:'mirror1', name:'거울 속 박자', desc:'거울 악보를 켜고 곡을 완주해요'},
  {id:'mirrorS', name:'뒤집힌 손끝', desc:'거울 악보를 켜고 S 등급'},
  {id:'accent30', name:'힘 있게', desc:'강세 음표를 누적 30번 완벽으로 눌러요'},
  {id:'snail20', name:'느긋하게, 정확하게', desc:'달팽이 음표를 누적 20번 완벽으로 눌러요'},
  {id:'snail6', name:'달팽이 조련사', desc:'한 곡에서 달팽이 음표 6개를 완벽으로 눌러요'},
  {id:'shield10', name:'든든한 방패', desc:'방패 음표의 방패로 놓침을 누적 10번 막아요'},
  {id:'shieldBig', name:'콤보 지킴이', desc:'50콤보 넘게 이어 가다 방패로 놓침을 막아요'},
  {id:'accent10', name:'또렷한 첫 박', desc:'한 곡에서 강세 음표 10개를 완벽으로 눌러요'},
  {id:'blinds1', name:'틈새로 보기', desc:'블라인드를 켜고 곡을 완주해요'},
  {id:'blindsS', name:'가려도 보여요', desc:'블라인드를 켜고 S 등급을 받아요'},
  {id:'dim1', name:'스포트라이트', desc:'어두운 무대를 켜고 곡을 완주해요'},
  {id:'quake1', name:'흔들려도 달린다', desc:'쿵쿵 무대를 켜고 곡을 완주해요'},
  {id:'quakeS', name:'지진 속 정확도', desc:'쿵쿵 무대를 켜고 S 등급을 받아요'},
  {id:'drain1', name:'새는 모래시계', desc:'흘러내리는 체력을 켜고 곡을 완주해요'},
  {id:'drainS', name:'모래보다 빠르게', desc:'흘러내리는 체력을 켜고 S 등급을 받아요'},
  {id:'shadow1', name:'진짜를 찾아서', desc:'그림자 악보를 켜고 곡을 완주해요'},
  {id:'shadowS', name:'그림자에 안 속아', desc:'그림자 악보를 켜고 S 등급을 받아요'},
  {id:'half1', name:'반쪽으로도 충분', desc:'반쪽 체력을 켜고 곡을 완주해요'},
  {id:'front1', name:'앞박에 붙여서', desc:'늦장 금지를 켜고 곡을 완주해요'},
  {id:'quiet1', name:'귀로 듣는 판정', desc:'조용한 판정을 켜고 곡을 완주해요'},
  {id:'quietS', name:'말없이 완벽', desc:'조용한 판정을 켜고 S 등급을 받아요'},
  {id:'rush1', name:'느긋한 손끝', desc:'서두름 금지를 켜고 곡을 완주해요'},
  {id:'rushS', name:'뒤에 붙여도 완벽', desc:'서두름 금지를 켜고 S 등급을 받아요'},
  {id:'chop1', name:'뚝뚝 끊겨도', desc:'끊기는 흐름을 켜고 곡을 완주해요'},
  {id:'chopS', name:'정지 화면 사이로', desc:'끊기는 흐름을 켜고 S 등급을 받아요'},
  {id:'bare1', name:'눈금 없이도', desc:'맨 무대를 켜고 곡을 완주해요'},
  {id:'candle1', name:'심지가 짧아도', desc:'꺼져 가는 촛불을 켜고 곡을 완주해요'},
  {id:'scar1', name:'흉터도 훈장', desc:'흉터 무대를 켜고 곡을 완주해요'},
  {id:'cloud1', name:'구름 너머로', desc:'구름 무대를 켜고 곡을 완주해요'},
  {id:'cloudS', name:'구름 위의 박자', desc:'구름 무대를 켜고 S 등급을 받아요'},
  {id:'splat1', name:'먹물을 헤치고', desc:'먹물 얼룩 무대를 켜고 곡을 완주해요'},
  {id:'splatS', name:'얼룩 한 점 없이', desc:'먹물 얼룩 무대를 켜고 S 등급을 받아요'},
  {id:'mist1', name:'안개를 기다린 손', desc:'걷히는 아침 안개를 켜고 곡을 완주해요'},
  {id:'mistS', name:'새벽부터 또렷하게', desc:'걷히는 아침 안개를 켜고 S 등급을 받아요'},
  {id:'fog1', name:'안개 속 발걸음', desc:'짙어지는 안개를 켜고 곡을 완주해요'},
  {id:'fogS', name:'안개를 걷는 귀', desc:'짙어지는 안개를 켜고 S 등급을 받아요'},
  {id:'wane1', name:'닳은 연필', desc:'닳아 가는 판정을 켜고 곡을 완주해요'},
  {id:'waneS', name:'끝까지 또렷이', desc:'닳아 가는 판정을 켜고 S 등급을 받아요'},
  {id:'tame1', name:'길들인 연필', desc:'길들어 가는 판정을 켜고 곡을 완주해요'},
  {id:'tameS', name:'첫 마디부터 또렷이', desc:'길들어 가는 판정을 켜고 S 등급을 받아요'},
  {id:'sprout1', name:'떡잎부터 끝까지', desc:'자라는 새싹을 켜고 곡을 완주해요'},
  {id:'sproutS', name:'활짝 핀 새싹', desc:'자라는 새싹을 켜고 S 등급을 받아요'},
  {id:'breath1', name:'고른 숨', desc:'숨 쉬는 판정을 켜고 곡을 완주해요'},
  {id:'breathS', name:'숨결까지 완벽', desc:'숨 쉬는 판정을 켜고 S 등급을 받아요'},
  {id:'picky1', name:'까다로운 손님', desc:'까다로운 상자를 켜고 곡을 완주해요'},
  {id:'pickyS', name:'상자도 만족', desc:'까다로운 상자를 켜고 S 등급을 받아요'},
  {id:'nerve1', name:'떨려도 끝까지', desc:'떨리는 손을 켜고 곡을 완주해요'},
  {id:'nerveS', name:'강심장', desc:'떨리는 손을 켜고 S 등급을 받아요'},
  {id:'rattle1', name:'다시 다잡기', desc:'흔들린 마음을 켜고 곡을 완주해요'},
  {id:'rattleS', name:'흔들려도 S', desc:'흔들린 마음을 켜고 S 등급을 받아요'},
  {id:'dense1', name:'빽빽해도 차분히', desc:'빽빽한 판정을 켜고 곡을 완주해요'},
  {id:'denseS', name:'벌떼 지휘자', desc:'빽빽한 판정을 켜고 S 등급을 받아요'},
  {id:'rest1', name:'쉼 뒤에도 또박또박', desc:'쉼 뒤 판정을 켜고 곡을 완주해요'},
  {id:'restS', name:'쉼표 지휘자', desc:'쉼 뒤 판정을 켜고 S 등급을 받아요'},
  {id:'loosen1', name:'손끝 풀기', desc:'풀려 가는 판정을 켜고 곡을 완주해요'},
  {id:'loosenS', name:'좁은 문부터 열기', desc:'풀려 가는 판정을 켜고 S 등급을 받아요'},
  {id:'decel1', name:'낙하산 펼치기', desc:'점점 느리게를 켜고 곡을 완주해요'},
  {id:'decelS', name:'급출발도 거뜬히', desc:'점점 느리게를 켜고 S 등급을 받아요'},
  {id:'cool1', name:'식혀 가며 달리기', desc:'식어 가는 흐름을 켜고 곡을 완주해요'},
  {id:'coolS', name:'차분한 박자', desc:'식어 가는 흐름을 켜고 S 등급을 받아요'},
  {id:'heat1', name:'불붙은 손끝', desc:'달아오르는 흐름을 켜고 곡을 완주해요'},
  {id:'heatS', name:'타오르는 박자', desc:'달아오르는 흐름을 켜고 S 등급을 받아요'},
  {id:'phantom1', name:'유령과 함께', desc:'유령 무대를 켜고 곡을 완주해요'},
  {id:'phantomS', name:'보이지 않는 박자', desc:'유령 무대를 켜고 S 등급을 받아요'},
  {id:'patch1', name:'한쪽 눈으로', desc:'안대 무대를 켜고 곡을 완주해요'},
  {id:'patchS', name:'안대 너머', desc:'안대 무대를 켜고 S 등급을 받아요'},
  {id:'scarS', name:'흉터 없는 무대', desc:'흉터 무대를 켜고 S 등급을 받아요'},
  {id:'brake1', name:'끝에서 멈칫', desc:'브레이크 흐름을 켜고 곡을 완주해요'},
  {id:'brakeS', name:'급정거의 달인', desc:'브레이크 흐름을 켜고 S 등급을 받아요'},
  {id:'silent1', name:'머릿속 반주', desc:'무음 무대를 켜고 곡을 완주해요'},
  {id:'silentS', name:'고요 속의 박자', desc:'무음 무대를 켜고 S 등급을 받아요'},
  {id:'candleS', name:'마지막 불꽃까지', desc:'꺼져 가는 촛불을 켜고 S 등급을 받아요'},
  {id:'bareS', name:'몸이 기억하는 박자', desc:'맨 무대를 켜고 S 등급을 받아요'},
  {id:'squeeze1', name:'조여 오는 손끝', desc:'조여 오는 판정을 켜고 곡을 완주해요'},
  {id:'squeezeS', name:'좁은 문 통과', desc:'조여 오는 판정을 켜고 S 등급을 받아요'},
  {id:'ramp1', name:'점점 빠르게', desc:'점점 빠르게를 켜고 곡을 완주해요'},
  {id:'rampS', name:'끝까지 따라잡기', desc:'점점 빠르게를 켜고 S 등급을 받아요'},
  {id:'lowspeed1', name:'느긋한 강물', desc:'느린 흐름을 켜고 곡을 완주해요'},
  {id:'lowspeedS', name:'빽빽한 악보 읽기', desc:'느린 흐름을 켜고 S 등급을 받아요'},
  {id:'steel1', name:'강철 사슬', desc:'강철 콤보를 켜고 곡을 완주해요'},
  {id:'steelS', name:'녹슬지 않는 손', desc:'강철 콤보를 켜고 S 등급을 받아요'},
  {id:'lowstart1', name:'바닥에서 일어서기', desc:'바닥 출발을 켜고 곡을 완주해요'},
  {id:'lowstartS', name:'역전의 달리기', desc:'바닥 출발을 켜고 S 등급을 받아요'},
  {id:'frontS', name:'한 치도 늦지 않게', desc:'늦장 금지를 켜고 S 등급을 받아요'},
  {id:'halfS', name:'아슬아슬 명연주', desc:'반쪽 체력을 켜고 S 등급을 받아요'},
  {id:'gray1', name:'모양으로 읽기', desc:'흑백 악보를 켜고 곡을 완주해요'},
  {id:'grayS', name:'흑백 영화 주인공', desc:'흑백 악보를 켜고 S 등급을 받아요'},
  {id:'clean1', name:'꼭 필요할 때만', desc:'헛손질 금지를 켜고 곡을 완주해요'},
  {id:'cleanS', name:'깔끔한 손끝', desc:'헛손질 금지를 켜고 S 등급을 받아요'},
  {id:'brittle1', name:'유리 사슬', desc:'깨지는 콤보를 켜고 곡을 완주해요'},
  {id:'brittleS', name:'한 번도 안 깨뜨려', desc:'깨지는 콤보를 켜고 S 등급을 받아요'},
  {id:'sting1', name:'따끔해도 괜찮아', desc:'따끔 판정을 켜고 곡을 완주해요'},
  {id:'stingS', name:'찔릴 틈이 없어', desc:'따끔 판정을 켜고 S 등급을 받아요'},
  {id:'tilt1', name:'시소 위의 러너', desc:'기울어진 무대를 켜고 곡을 완주해요'},
  {id:'tiltS', name:'기울어도 똑바로', desc:'기울어진 무대를 켜고 S 등급을 받아요'},
  {id:'glass1', name:'깨지기 쉬운 몸', desc:'유리 몸을 켜고 곡을 완주해요'},
  {id:'glassS', name:'금 하나 없이', desc:'유리 몸을 켜고 S 등급을 받아요'},
  {id:'dry1', name:'물 한 모금 없이', desc:'목마른 달리기를 켜고 곡을 완주해요'},
  {id:'dryS', name:'사막의 정확도', desc:'목마른 달리기를 켜고 S 등급을 받아요'},
  {id:'pulse1', name:'두근두근 완주', desc:'두근 흐름을 켜고 곡을 완주해요'},
  {id:'pulseS', name:'심장은 뛰어도', desc:'두근 흐름을 켜고 S 등급을 받아요'},
  {id:'tiny1', name:'콩알 눈썰미', desc:'작은 음표를 켜고 곡을 완주해요'},
  {id:'tinyS', name:'작아도 정확히', desc:'작은 음표를 켜고 S 등급을 받아요'},
  {id:'bolt20', name:'번쩍 콤보', desc:'번개 음표를 완벽으로 누적 20번 눌러 콤보를 껑충 올려요'},
  {id:'bolt5', name:'천둥 한 곡', desc:'한 곡에서 번개 음표 5개를 완벽으로 눌러요'},
  {id:'blaze10', name:'불씨 지킴이', desc:'불꽃 음표를 누적 10번 완벽으로 눌러요'},
  {id:'cracker10', name:'축제의 밤', desc:'폭죽 음표를 완벽으로 누적 10번 터뜨려요'},
  {id:'crackerBig', name:'하늘 가득 폭죽', desc:'폭죽 음표 한 번으로 1,500점 넘게 받아요 (콤보 150 이상)'},
  {id:'dice10', name:'주사위 굴리는 손', desc:'주사위 음표를 누적 10번 완벽으로 눌러요'},
  {id:'chime10', name:'바람이 지나간 자리', desc:'풍경 음표를 누적 10번 완벽으로 울려요'},
  {id:'chimeFull', name:'맑은 울림', desc:'앞 8개를 모두 완벽으로 친 뒤 풍경 음표도 완벽으로 울려요'},
  {id:'gem10', name:'반짝이 모으기', desc:'보석 음표를 누적 10번 완벽으로 캐요'},
  {id:'clock10', name:'째깍째깍', desc:'시계 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'lily10', name:'백합 다발', desc:'백합 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'libra10', name:'저울 한 접시', desc:'저울 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'pearl10', name:'진주 꿰기', desc:'진주 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'mirror10', name:'거울 보기', desc:'거울 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'sunrise10', name:'해 맞이', desc:'해돋이 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'stacc10', name:'톡톡 끊기', desc:'스타카토 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'staccSnap', name:'번개 손가락', desc:'스타카토 음표를 완벽으로 누르고 0.08초 안에 떼 1,500점을 받아요'},
  {id:'tumble10', name:'다시 일어서기', desc:'오뚝이 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'swing10', name:'그네 타기', desc:'그네 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'shower10', name:'소나기 맞기', desc:'소나기 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'showerTop', name:'장대비 속으로', desc:'2초 안에 음표 여섯 개를 맞힌 뒤 소나기 음표를 완벽으로 맞혀 1,500점을 받아요'},
  {id:'turtle10', name:'느긋한 걸음', desc:'거북 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'turtleTop', name:'뒷박의 달인', desc:'거북 음표를 박자보다 살짝 늦게(0.025초 둘레) 딱 맞혀 1,400점 넘게 받아요'},
  {id:'hare10', name:'날랜 발', desc:'토끼 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'hareTop', name:'앞박의 달인', desc:'토끼 음표를 박자보다 살짝 일찍(0.025초 둘레) 딱 맞혀 1,400점 넘게 받아요'},
  {id:'ten10', name:'끝까지 누르기', desc:'테누토 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'tenFull', name:'음을 끝까지', desc:'테누토 음표를 완벽으로 누르고 0.35초 넘게 붙들어 1,500점을 받아요'},
  {id:'dew10', name:'아침 이슬', desc:'이슬 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'dewTop', name:'첫 이슬', desc:'곡 첫머리의 이슬 음표를 완벽으로 맞혀 1,400점 넘게 받아요'},
  {id:'bench10', name:'쉼터 단골', desc:'쉼터 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'benchLong', name:'긴 쉼 앞에서', desc:'다음 음표까지 0.75초 넘게 쉬는 쉼터 음표를 완벽으로 맞혀 1,500점을 받아요'},
  {id:'swingTop', name:'높이 높이', desc:'뛰기·터뜨리기 줄을 번갈아 여섯 번 이어 맞힌 뒤 그네 음표를 완벽으로 맞혀 1,500점을 받아요'},
  {id:'decade10', name:'열 번째 딸깍', desc:'십 단위 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'decadeTop', name:'딱 떨어지는 콤보', desc:'콤보가 10의 배수가 되는 순간 십 단위 음표를 완벽으로 맞혀 1,500점을 받아요'},
  {id:'nest10', name:'둥지 지킴이', desc:'둥지 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'nestTop', name:'한 줄 둥지', desc:'같은 줄에서 앞 음표 6개를 이어 맞힌 뒤 둥지 음표를 완벽으로 맞혀 1,500점을 받아요'},
  {id:'tumbleTop', name:'넘어져도 바로', desc:'놓치거나 괜찮아요 바로 다음에 오뚝이 음표를 완벽으로 맞혀 1,500점을 받아요'},
  {id:'breeze10', name:'순풍에 돛 달고', desc:'순풍 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'breezeTop', name:'한결같은 바람', desc:'바로 앞 판정 7개가 모두 한쪽(이르게 또는 늦게)으로 이어진 채 순풍 음표를 맞혀 1,500점을 받아요'},
  {id:'pend10', name:'똑딱 진자', desc:'진자 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'pendTop', name:'진자의 끝', desc:'바로 앞 판정 6개가 이르게·늦게 번갈아 흔들린 채 진자 음표를 맞혀 1,500점을 받아요'},
  {id:'ladder10', name:'한 칸씩 위로', desc:'사다리 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'ladderTop', name:'사다리 꼭대기', desc:'바로 앞 판정 6개가 한 번도 박자에서 멀어지지 않은 채 사다리 음표를 맞혀 1,500점을 받아요'},
  {id:'ice10', name:'얼음 손끝', desc:'고드름 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'iceTop', name:'녹지 않는 고드름', desc:'완벽만 30번 넘게 이어 온 채 고드름 음표를 맞혀 1,500점을 받아요'},
  {id:'calm10', name:'고요한 손', desc:'고요 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'calmPure', name:'흔들림 없는 마음', desc:'이번 곡에 헛손질 없이 고요 음표를 완벽으로 맞혀 1,500점을 받아요'},
  {id:'bamboo10', name:'대숲 소리', desc:'대나무 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'bambooStraight', name:'곧은 마디', desc:'바로 앞 판정들이 고르게 맞은 채로 대나무 음표를 완벽으로 맞혀 1,400점 넘게 받아요'},
  {id:'sunriseNoon', name:'한낮의 해', desc:'곡 끝자락의 해돋이 음표를 완벽으로 맞혀 1,200점 넘게 받아요'},
  {id:'mirrorTwin', name:'꼭 닮은 박자', desc:'바로 앞 음표와 거의 같은 박자로 맞혀 거울 음표로 1,400점 넘게 받아요'},
  {id:'pearlShine', name:'영롱한 한 알', desc:'완벽 비율을 높게 지켜 진주 음표로 1,400점 넘게 받아요'},
  {id:'compass10', name:'나침반 한 바퀴', desc:'나침반 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'compassTrue', name:'정북 맞춤', desc:'이른 손·늦은 손 없이 고르게 쳐서 나침반 음표로 1,400점 넘게 받아요'},
  {id:'libraEven', name:'수평 맞춤', desc:'두 줄을 똑같이 맞혀 저울 음표로 1,500점을 받아요'},
  {id:'lilyPure', name:'얼룩 없는 백합', desc:'그 곡에서 놓침·괜찮아요가 하나도 없을 때 백합 음표를 맞혀 1,500점을 받아요'},
  {id:'needle10', name:'바늘귀 꿰기', desc:'바늘 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'needleBull', name:'한가운데', desc:'바늘 음표를 판정선 한가운데에 꽂아 한 번에 1,400점 넘게 받아요'},
  {id:'hop10', name:'징검다리 건너기', desc:'징검다리 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'hopLeap', name:'폴짝폴짝', desc:'줄을 바꿔 오는 징검다리 음표를 완벽으로 누적 5번 맞혀 1,200점씩 받아요'},
  {id:'torch10', name:'횃불 들기', desc:'횃불 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'torchHot', name:'활활 타오르는 횃불', desc:'콤보 127 넘게 이어 온 채 횃불 음표를 완벽으로 맞혀 2,000점을 받아요'},
  {id:'sand10', name:'모래 세기', desc:'모래시계 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'sandLong', name:'긴 숨 한 번', desc:'앞 음표와 1.5초 넘게 떨어진 모래시계 음표를 완벽으로 맞혀 1,500점을 받아요'},
  {id:'kite10', name:'연 날리기', desc:'연 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'kiteHigh', name:'하늘 끝까지', desc:'체력이 가득 찬 채 연 음표를 완벽으로 맞혀 1,400점을 받아요'},
  {id:'snow10', name:'눈사람 만들기', desc:'눈덩이 음표를 누적 10번 완벽으로 맞혀요'},
  {id:'snowBig', name:'큰 눈덩이', desc:'한 곡에서 눈덩이 음표를 4번 이어 완벽으로 맞혀 눈덩이를 4단까지 굴려요'},
  {id:'clockLate', name:'막바지 종소리', desc:'곡의 마지막 10% 안에서 시계 음표를 완벽으로 맞혀요'},
  {id:'gemFever', name:'불꽃 속 보석', desc:'가장 센 피버(3단계)에서 보석 음표를 완벽으로 캐요'},
  {id:'tuner10', name:'귀가 맑아요', desc:'조율 음표를 누적 10번 완벽으로 울려요'},
  {id:'tunerFine', name:'정확한 조율', desc:'앞 판정 평균 어긋남 15ms 안에서 조율 음표를 완벽으로 울려요'},
  {id:'feather10', name:'가벼운 손끝', desc:'깃털 음표를 누적 10번 완벽으로 잡아요'},
  {id:'featherBig', name:'벼랑 끝 깃털', desc:'체력 40 이하에서 깃털 음표를 완벽으로 잡아 3,000점 넘게 받아요'},
  {id:'lantern10', name:'등불지기', desc:'등불 음표를 누적 10번 완벽으로 켜요'},
  {id:'lanternSave20', name:'등불 덕분에', desc:'등불이 켜진 동안 넉넉해진 판정으로 완벽을 누적 20번 받아요'},
  {id:'bull10', name:'명사수', desc:'과녁 음표의 정중앙을 누적 10번 맞혀요'},
  {id:'bullSong', name:'한 곡에 세 발', desc:'한 곡에서 과녁 음표 정중앙을 3번 맞혀요'},
  {id:'crown10', name:'왕관 수집가', desc:'왕관 음표를 완벽으로 눌러 왕관을 누적 10번 써요'},
  {id:'crownKing', name:'왕좌의 리듬', desc:'왕관을 쓴 채 완벽을 20번 이어 가요'},
  {id:'keyOpen1', name:'딸깍', desc:'열쇠 음표와 자물쇠 음표를 둘 다 완벽으로 눌러 자물쇠를 열어요'},
  {id:'key10', name:'열쇠 꾸러미', desc:'자물쇠 음표를 누적 10번 열어요'},
  {id:'diceSix', name:'여섯 눈 대박', desc:'주사위 음표에서 6이 나와 +1000을 받아요'},
  {id:'rose15', name:'장미 정원사', desc:'장미 음표를 누적 15번 완벽으로 눌러요'},
  {id:'roseClean', name:'가시 하나 없이', desc:'장미 음표가 3개 넘게 나온 곡에서 모두 완벽으로 눌러요'},
  {id:'seed10', name:'씨앗 모으는 손', desc:'씨앗 음표를 누적 10번 완벽으로 눌러요'},
  {id:'seedBloom', name:'박자 꽃밭', desc:'씨앗을 완벽 10번으로 키워 꽃을 피워요'},
  {id:'blazeFull', name:'활활 타는 손끝', desc:'불꽃 음표로 켠 두 배 8번을 모두 완벽으로 이어 가요'},
  {id:'magnet20', name:'끌어당기는 손', desc:'자석 음표로 좋아요를 완벽으로 누적 20번 바꿔요'},
  {id:'magnetNote10', name:'자석 수집가', desc:'자석 음표를 누적 10번 좋아요 이상으로 눌러요'},
  {id:'bob1', name:'파도타기', desc:'출렁 음표를 켜고 곡을 완주해요'},
  {id:'bobS', name:'흔들려도 정확히', desc:'출렁 음표를 켜고 S 등급을 받아요'},
  {id:'dimS', name:'어둠 속 주인공', desc:'어두운 무대를 켜고 S 등급을 받아요'},
  {id:'strobe1', name:'번쩍번쩍 무대', desc:'번쩍 조명을 켜고 곡을 완주해요'},
  {id:'strobeS', name:'어둠 속 박자', desc:'번쩍 조명을 켜고 S 등급을 받아요'},
  {id:'gaps1', name:'마음속 메트로놈', desc:'구멍 난 반주를 켜고 곡을 완주해요'},
  {id:'gapsS', name:'고요 속의 박자', desc:'구멍 난 반주를 켜고 S 등급을 받아요'},
  {id:'shuffle1', name:'뒤죽박죽', desc:'섞인 악보를 켜고 곡을 완주해요'},
  {id:'shuffleS', name:'섞여도 정확하게', desc:'섞인 악보를 켜고 S 등급을 받아요'},
  {id:'one1', name:'외줄 타기', desc:'한 번에 끝을 켜고 곡을 완주해요'},
  {id:'oneBoss', name:'숨 참고 끝까지', desc:'한 번에 끝을 켜고 보스 곡을 완주해요'},
  {id:'hispeed1', name:'급류 타기', desc:'빠른 흐름을 켜고 곡을 완주해요'},
  {id:'hispeedS', name:'번개 눈썰미', desc:'빠른 흐름을 켜고 S 등급'},
  {id:'release20', name:'깔끔한 손끝', desc:'떼기 음표를 박자에 맞춰 떼기 누적 20번'},
  {id:'release8', name:'떼는 것도 연주', desc:'한 곡에서 떼기 음표 8번을 박자에 맞춰 떼기'},
  {id:'gliss10', name:'미끄러지는 활', desc:'글리산도 음표를 끝까지 이어 누르기 누적 10번'},
  {id:'sof15', name:'흐름을 타는 귀', desc:'변속 구간을 놓침 없이 누적 15번 지나요'},
  {id:'trill10', name:'떨리는 손끝', desc:'트릴 음표를 목표만큼 번갈아 두드리기 누적 10번'},
  {id:'roll15', name:'북채 장인', desc:'연타 음표를 목표만큼 두드리기 누적 15번'},
  {id:'rollMad', name:'불타는 손목', desc:'연타 음표를 목표의 두 배 넘게 두드려요'},
  {id:'wave1', name:'출렁이는 무대', desc:'울렁 흐름을 켜고 곡을 완주해요'},
  {id:'drift1', name:'움직이는 결승선', desc:'흔들 판정선을 켜고 곡을 완주해요'},
  {id:'driftS', name:'어디서든 정확히', desc:'흔들 판정선을 켜고 S 등급을 받아요'},
  {id:'req1', name:'신청곡 받습니다', desc:'관객 신청곡을 하나 들려줘요'},
  {id:'reqAll', name:'오늘의 무대 완성', desc:'그날 신청곡을 모두 들려줘요'},
  {id:'req30', name:'단골 연주자', desc:'관객 신청곡을 누적 30곡 들려줘요'},
  {id:'waveS', name:'멀미는 없어요', desc:'울렁 흐름을 켜고 S 등급을 받아요'},
  {id:'echo30', name:'메아리 받아치기', desc:'메아리 음표를 앞 음표와 함께 완벽으로 누적 30번 쳐요'},
  {id:'tight1', name:'바늘구멍', desc:'좁은 판정을 켜고 곡을 완주해요'},
  {id:'tightS', name:'정확한 손끝', desc:'좁은 판정을 켜고 S 등급'},
  {id:'comet20', name:'혜성 사냥꾼', desc:'혜성 음표 20개를 완벽으로'},
  {id:'fadeS', name:'보이지 않는 박자', desc:'사라지는 음표를 켜고 S 등급을 받아요'},
  {id:'pair30', name:'두 손 화음', desc:'쌍음을 30번 함께 맞혀요'},
  {id:'fc', name:'한 번도 안 놓쳤어요', desc:'첫 풀 콤보'},
  {id:'fc10', name:'풀 콤보 열 번', desc:'풀 콤보 10번'},
  {id:'ap', name:'완벽한 연주', desc:'모든 음표를 완벽으로'},
  {id:'hard', name:'어려움 도전', desc:'어려움 악보 첫 완주'},
  {id:'hardAll', name:'어려움 정복', desc:'어려움 악보 15곡 완주'},
  {id:'s1', name:'S 등급', desc:'처음으로 S 등급'},
  {id:'s10', name:'S 수집가', desc:'S 등급 악보 10개'},
  {id:'c100', name:'콤보 100', desc:'한 곡에서 100 콤보'},
  {id:'c300', name:'콤보 300', desc:'한 곡에서 300 콤보'},
  {id:'m16', name:'마라톤 입문', desc:'마라톤에서 16마디 버티기'},
  {id:'m64', name:'지치지 않는 다리', desc:'마라톤에서 64마디 버티기'},
  {id:'m180', name:'180 BPM', desc:'마라톤에서 BPM 180 도달'},
  {id:'d1', name:'오늘의 곡', desc:'오늘의 곡 완주'},
  {id:'d7', name:'일주일 연습', desc:'오늘의 곡 7일 완주'},
  {id:'t90', name:'몸속 메트로놈', desc:'박자 훈련 정확도 90% 이상'},
  {id:'calib', name:'귀를 맞췄어요', desc:'박자 맞추기 완료'},
  {id:'n1k', name:'천 개의 박자', desc:'음표 1,000개 처리'},
  {id:'n10k', name:'만 개의 박자', desc:'음표 10,000개 처리'},
  {id:'shop', name:'새 옷', desc:'꾸미기에서 처음 사기'},
  {id:'st60', name:'별 60개', desc:'별 60개 모으기'},
  {id:'stAll', name:'별을 모두', desc:'별 135개 모두 모으기'},
  {id:'fev1', name:'첫 피버', desc:'30 콤보로 피버에 들어가기'},
  {id:'fev3', name:'피버 ×3', desc:'100 콤보로 가장 높은 피버'},
  {id:'fevBoss', name:'보스 앞의 축제', desc:'보스 곡에서 피버 ×3'},
  {id:'steady', name:'정박 장인', desc:'평균 오차 ±10ms, 흔들림 35ms 안으로 곡을 완주해요'},
  {id:'tuneUp', name:'귀를 다듬어요', desc:'연주 분석을 보고 박자 보정을 적용해요'},
  {id:'practice', name:'구간 연습생', desc:'흔들린 구간만 골라 연습해요'},
  {id:'practiceClean', name:'고친 구간', desc:'구간 연습에서 놓침 없이 95% 이상'},
  {id:'chain1', name:'첫 별자리', desc:'별자리 음표 셋을 모두 좋아요 이상으로 이어요'},
  {id:'chain30', name:'밤하늘 지도', desc:'별자리를 누적 30개 이어요'},
  {id:'goldBar10', name:'황금 박자', desc:'황금 마디를 모두 완벽으로 누적 10번 연주해요'},
  {id:'paceWin', name:'어제의 나를 넘어', desc:'최고 기록 페이스와 겨뤄 새 최고 기록을 세워요'},
  {id:'heart25', name:'두근두근', desc:'하트 음표를 좋아요 이상으로 누적 25개 눌러요'},
  {id:'heartSave', name:'기사회생', desc:'체력이 30% 아래일 때 하트 음표로 살아나요'},
  {id:'gold30', name:'금화 연주', desc:'금화 음표를 완벽으로 누적 30개 눌러요'},
  {id:'encore10', name:'앵콜 박수', desc:'관객을 끝까지 달아오르게 해서 앵콜을 누적 10번 받아요'}
];
let newAch = [];
function grant(id){ if(save.ach[id]) return; save.ach[id] = Date.now(); newAch.push(id); const a = ACH.find(x => x.id === id); if(a && state === 'play') toast('업적: ' + a.name); persist(); }

/* ───────── 소리 ───────── */
let actx = null, master = null, musicBus = null, sfxBus = null, noiseBuf = null;
function audio(){
  if(actx) { if(actx.state === 'suspended' && state !== 'pause') actx.resume(); return actx; }
  try{
    actx = new (window.AudioContext || window.webkitAudioContext)({latencyHint:'interactive'});
    const comp = actx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master = actx.createGain(); master.gain.value = .8; master.connect(comp).connect(actx.destination);
    musicBus = actx.createGain(); musicBus.connect(master); sfxBus = actx.createGain(); sfxBus.connect(master);
    const n = actx.sampleRate; noiseBuf = actx.createBuffer(1, n, n); const d = noiseBuf.getChannelData(0); for(let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    applyAudio();
  }catch(e){ actx = null; }
  return actx;
}
function applyAudio(){ if(!actx) return; if(T) T.gapMute = null; musicBus.gain.value = save.set.music ? .9 : 0; sfxBus.gain.value = save.set.sfx ? .7 : 0; }
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function osc(bus, type, f, t, d, v, f2){
  const o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if(f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .005); g.gain.exponentialRampToValueAtTime(.0008, t + d);
  o.connect(g).connect(bus); o.start(t); o.stop(t + d + .05);
}
function noise(bus, t, d, v, type, f, q){
  const s = actx.createBufferSource(), fl = actx.createBiquadFilter(), g = actx.createGain(); s.buffer = noiseBuf; fl.type = type; fl.frequency.value = f; fl.Q.value = q || 1;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(fl).connect(g).connect(bus); s.start(t, Math.random() * .5); s.stop(t + d + .05);
}
function playEvent(e, t){
  const b = musicBus;
  switch(e.k){
    case 'kick': osc(b, 'sine', 150, t, .28, .9, 42); noise(b, t, .02, .15, 'lowpass', 2000); break;
    case 'snare': noise(b, t, .16, .32, 'bandpass', 1900, .8); osc(b, 'triangle', 200, t, .08, .25, 140); break;
    case 'hat': noise(b, t, e.open ? .12 : .035, e.v || .09, 'highpass', 8000); break;
    case 'bass': { const o = actx.createOscillator(), f = actx.createBiquadFilter(), g = actx.createGain(); o.type = 'sawtooth'; o.frequency.value = mtof(e.n); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(220, t + e.d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + e.d); o.connect(f).connect(g).connect(b); o.start(t); o.stop(t + e.d + .05); break; }
    case 'pad': padLog.push({t, n:e.n}); if(padLog.length > 6) padLog.shift(); for(const n of e.n){ const o = actx.createOscillator(), g = actx.createGain(); o.type = 'triangle'; o.frequency.value = mtof(n); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.045, t + .25); g.gain.linearRampToValueAtTime(0, t + e.d); o.connect(g).connect(b); o.start(t); o.stop(t + e.d + .05); } break;
    case 'lead': osc(b, 'square', mtof(e.n), t, Math.min(.5, e.d), .07); osc(b, 'triangle', mtof(e.n + 12), t, Math.min(.3, e.d), .05); break;
    case 'arp': osc(b, 'triangle', mtof(e.n), t, .14, .06); break;
    case 'click': osc(b, 'sine', e.acc ? 1760 : 1180, t, .06, e.acc ? .5 : .35); break;
  }
}
// 지금 울리는 화음(누름 소리를 곡의 조에 맞춰요)
let padLog = [];
function chordNow(t){ let c = null; for(const p of padLog) if(p.t <= t + .02) c = p.n; return c || [60, 64, 67]; }
function sfx(k, lane, j){
  const a = audio(); if(!a || !save.set.sfx) return; const t = a.currentTime, B = sfxBus;
  switch(k){
    case 'tap': {
      const ch = chordNow(t), root = ch[0] % 12 + 48, fv = fever || 0;
      if(!lane){ // 상자 뛰기: 나무 '톡' + 낮은 몸통(화음 뿌리음)
        osc(B, 'sine', mtof(root) * 2, t, .16, .32, mtof(root)); noise(B, t, .03, .22, 'bandpass', 2400, 3); osc(B, 'triangle', mtof(root + 12), t, .1, .1);
      } else { // 풍선 팡: 소음 터짐 + 밝은 화음음 (콤보 따라 한 칸씩 올라가요)
        const n = ch[combo % ch.length] % 12 + 72 + (combo % 6 >= 3 ? 12 : 0);
        noise(B, t, .06, .3, 'highpass', 1800); noise(B, t, .02, .25, 'bandpass', 5000, 2); osc(B, 'triangle', mtof(n), t, .18, .14); osc(B, 'sine', mtof(n + 12), t + .005, .12, .05);
      }
      if(j === 'p') osc(B, 'sine', mtof(ch[1 % ch.length] % 12 + 96), t + .01, .22, .035 + fv * .01);
      if(fv >= 2) osc(B, 'square', mtof(root + 24), t, .08, .025);
      break; }
    case 'empty': noise(B, t, .03, .06, 'bandpass', lane ? 3000 : 900, 2); break;
    case 'flip': osc(B, 'triangle', lane ? 520 : 780, t, .09, .07, lane ? 1040 : 390); break;
    case 'miss': osc(B, 'sawtooth', 150, t, .2, .08, 70); noise(B, t, .18, .1, 'lowpass', 500); break;
    case 'fever': { const ch = chordNow(t); noise(B, t, .5, .14, 'highpass', 6000); ch.concat(ch.map(n => n + 12)).forEach((n, i) => osc(B, 'triangle', mtof(n), t + i * .035, .4, .07)); osc(B, 'sine', 55, t, .4, .4, 40); break; }
    case 'combo': { const ch = chordNow(t); [0, 1, 2].forEach(i => osc(B, 'sine', mtof(ch[i % ch.length] + 24), t + i * .05, .25, .06)); break; }
    case 'ui': osc(B, 'triangle', 880, t, .05, .09); osc(B, 'sine', 1320, t + .025, .05, .05); break;
    case 'win': [523, 659, 784, 1047, 1319].forEach((f, i) => { osc(B, 'triangle', f, t + i * .09, .45, .14); osc(B, 'sine', f / 2, t + i * .09, .4, .08); }); noise(B, t + .4, .8, .06, 'highpass', 7000); break;
    case 'fail': [392, 330, 262].forEach((f, i) => osc(B, 'triangle', f, t + i * .14, .4, .12)); osc(B, 'sine', 60, t + .42, .7, .3, 40); break;
    case 'buy': [784, 1175, 1568].forEach((f, i) => osc(B, 'triangle', f, t + i * .06, .25, .11)); break;
  }
}
function vib(p){ if(save.set.vib && navigator.vibrate) try{ navigator.vibrate(p); }catch(e){} }

/* ───────── 음악 + 악보 만들기 ───────── */
const SCALES = {maj:[0, 2, 4, 5, 7, 9, 11], min:[0, 2, 3, 5, 7, 8, 10]};
const PROGS = {maj:[[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 4, 4], [5, 3, 0, 4], [0, 2, 3, 4]], min:[[0, 5, 2, 6], [0, 3, 4, 0], [0, 6, 5, 4], [0, 5, 3, 4], [0, 2, 5, 4]]};
const KICKS = [[0, 8], [0, 6, 8], [0, 8, 10], [0, 4, 8, 12], [0, 3, 8, 11], [0, 6, 10], [0, 7, 8, 14], [0, 10]];
const SNARES = [[4, 12], [4, 12, 15], [4, 10, 12], [4, 12, 14], [4, 11, 12], [4, 12, 13]];
const LEADS = [ // 두 마디(32칸) 리듬: [칸, 길이]
  [[0, 4], [4, 2], [6, 2], [8, 6], [16, 2], [18, 2], [20, 4], [24, 8]],
  [[0, 2], [2, 2], [4, 4], [10, 2], [12, 4], [16, 6], [22, 2], [24, 4], [28, 4]],
  [[0, 6], [6, 2], [8, 4], [12, 4], [16, 3], [19, 3], [22, 2], [24, 8]],
  [[2, 2], [4, 2], [6, 6], [12, 4], [18, 2], [20, 2], [22, 2], [24, 6], [30, 2]],
  [[0, 3], [3, 3], [6, 2], [8, 8], [16, 3], [19, 3], [22, 2], [24, 4], [28, 2], [30, 2]]
];
function newTrack(o){
  const T = {o, rnd:rng(o.seed), seg:[{beat:0, bpm:o.bpm, time:0}], events:[], notes:[], rests:[], ri:0, bars:0, ei:0, ni:0, last:[-9, -9], holdEnd:[-9, -9], heads:0, holds:0, deg:2};
  const r = T.rnd, m = o.minor ? 'min' : 'maj';
  T.scale = SCALES[m]; T.prog = PROGS[m][Math.floor(r() * PROGS[m].length)];
  T.kickA = KICKS[Math.floor(r() * 3)]; T.kickB = KICKS[3 + Math.floor(r() * 5)]; T.snare = SNARES[Math.floor(r() * SNARES.length)];
  T.leadA = LEADS[Math.floor(r() * LEADS.length)]; T.leadB = LEADS[Math.floor(r() * LEADS.length)];
  T.motif = null; T.frnd = rng(o.seed * 31 + 7); // 새 장애물용 난수(기존 악보는 그대로)
  return T;
}
function beatTime(T, b){ let s = T.seg[0]; for(const x of T.seg) if(x.beat <= b) s = x; else break; return s.time + (b - s.beat) * 60 / s.bpm; }
function timeBeat(T, t){ let s = T.seg[0]; for(const x of T.seg) if(x.time <= t) s = x; else break; return s.beat + (t - s.time) * s.bpm / 60; }
function bpmAt(T, b){ let s = T.seg[0]; for(const x of T.seg) if(x.beat <= b) s = x; else break; return s.bpm; }
function setTempo(T, bpm){ const b = T.bars * 4; if(bpmAt(T, b) === bpm) return; T.seg.push({beat:b, bpm, time:beatTime(T, b)}); }
const ev = (T, beat, k, x) => T.events.push(Object.assign({t:beatTime(T, beat), k, beat}, x));
function noteName(T, deg){ const o = Math.floor(deg / 7), i = ((deg % 7) + 7) % 7; return T.o.key + T.scale[i] + o * 12; }
/* 한 마디 더하기. kind: count(세기), play(연주), tempo(박자 훈련) */
function addBar(T, kind, energy, sectionBar, sectionLen){
  const bar = T.bars, b0 = bar * 4, r = T.rnd, d = T.o.diff;
  const st = s => b0 + s / 4;
  const cands = [];
  if(kind === 'count' || kind === 'tempo'){
    for(let i = 0; i < 4; i++) ev(T, b0 + i, 'click', {acc:i === 0});
    if(kind === 'tempo') for(let i = 0; i < 4; i++) cands.push({s:i * 4, lane:0, w:3, hidden:T.o.hideFrom !== undefined && b0 + i >= T.o.hideFrom});
    T.bars++;
    if(kind === 'tempo') for(const c of cands){ const beat = st(c.s); T.notes.push({beat, t:beatTime(T, beat), lane:0, len:0, tl:0, hidden:c.hidden}); T.heads++; }
    return;
  }
  const chordDeg = T.prog[bar % 4], root = T.o.key - 24 + T.scale[chordDeg % 7];
  const triad = [0, 2, 4].map(x => noteName(T, chordDeg + x) - 12);
  const fill = sectionBar === sectionLen - 1 && energy >= 2;
  // 드럼
  const sty = T.style || 0;
  let kick = energy === 1 ? [0, 8] : (bar % 2 ? T.kickB : T.kickA);
  if(sty === 1) kick = energy === 1 ? [0] : bar % 2 ? [0, 3, 10] : [0, 10];
  if(sty === 3 && energy >= 2) kick = bar % 2 ? [0, 6, 10, 11] : [0, 10];
  if(sty === 4 && energy >= 2) kick = [0, 4, 8, 12];
  for(const s of kick){ if(fill && s >= 12) continue; ev(T, st(s), 'kick'); cands.push({s, lane:0, w:sty === 4 && s % 8 === 4 ? 1 : 3}); }
  let sn = energy === 1 ? [4, 12] : T.snare;
  if(sty === 1) sn = energy === 3 ? [8, 15] : [8];
  if(sty === 3 && energy >= 2) sn = bar % 2 ? [4, 9, 12] : [4, 12, 15];
  if(sty === 2 && energy >= 2){ for(const s of [2, 6, 10, 14]){ ev(T, st(s), 'arp', {n:triad[s % 3] + 12}); cands.push({s, lane:1, w:2}); } }
  for(const s of sn){ if(fill && s >= 12) continue; ev(T, st(s), 'snare'); cands.push({s, lane:1, w:3}); }
  if(fill){ for(const s of energy === 3 ? [12, 13, 14, 15] : [12, 14]){ ev(T, st(s), 'snare'); cands.push({s, lane:s % 2 ? 0 : 1, w:2, fill:true}); } }
  const hatStep = energy === 3 ? 2 : energy === 2 ? 2 : 4;
  for(let s = 0; s < 16; s += hatStep) ev(T, st(s), 'hat', {v:s % 4 ? .05 : .09, open:energy === 3 && s % 8 === 6});
  // 베이스와 화음
  let bassP = energy === 1 ? [0, 8] : energy === 2 ? [0, 6, 8, 14] : [0, 3, 6, 8, 11, 14];
  if(sty === 4 && energy >= 2) bassP = [0, 2, 4, 6, 8, 10, 12, 14];
  if(sty === 1 && energy >= 2) bassP = [0, 7, 10];
  for(const s of bassP){ ev(T, st(s), 'bass', {n:root + (s === 6 || s === 14 ? 12 : 0), d:.18}); if(d === 2 || (d === 1 && energy === 3)) cands.push({s, lane:0, w:1}); }
  ev(T, b0, 'pad', {n:triad, d:beatTime(T, b0 + 4) - beatTime(T, b0)});
  // 선율
  if(energy >= 2 || (energy === 1 && sectionBar >= 4)){
    if(sectionBar % 2 === 0) T.motif = makeMotif(T, energy === 3 ? T.leadB : T.leadA, chordDeg);
    const half = sectionBar % 2;
    for(const [s, len, deg] of T.motif){
      if(Math.floor(s / 16) !== half) continue;
      const ss = s % 16; let dg = deg; if(half && sectionBar === sectionLen - 1 && ss >= 8) dg = chordDeg + 7;
      const n = noteName(T, dg), dur = beatTime(T, st(ss) + len / 4) - beatTime(T, st(ss));
      ev(T, st(ss), 'lead', {n, d:dur});
      cands.push({s:ss, lane:dg - chordDeg >= 3 ? 1 : 0, w:energy === 3 ? 2 : 1, len, lead:true});
    }
  }
  if(energy === 3) for(let s = 2; s < 16; s += 4){ ev(T, st(s), 'arp', {n:triad[(s / 4 | 0) % 3] + 24}); if(d === 2) cands.push({s, lane:1, w:1}); }
  T.bars++;
  chart(T, cands, b0, energy, d);
}
function makeMotif(T, rhythm, chordDeg){
  const r = T.rnd; let deg = chordDeg + [0, 2, 4][Math.floor(r() * 3)] ; const out = [];
  for(const [s, len] of rhythm){
    if(s % 8 === 0) deg = chordDeg + [0, 2, 4, 7][Math.floor(r() * 4)];
    else deg += [-2, -1, 1, 2, 1, -1][Math.floor(r() * 6)];
    deg = clamp(deg, -1, 9); out.push([s, len, deg]);
  }
  return out;
}
/* 후보 소리 중에서 난이도에 맞게 골라 악보로 */
function chart(T, cands, b0, energy, d){
  const bpm = bpmAt(T, b0), spb = 60 / bpm;
  const fastEasy = d === 0 && bpm > 125, oddBar = (b0 / 4) % 2 === 1;
  const grid = [4, 2, 1][d], minGap = d === 0 ? (fastEasy ? spb * .95 : Math.min(.46, spb * .95)) : [.46, .22, .125][d];
  const allow = c => {
    if(c.s % grid) return false;
    if(d === 0 && energy === 1 && c.s % 8 && !fastEasy) return false;
    if(fastEasy && !(oddBar ? [4, 12] : [0, 8, 10]).includes(c.s)) return false;
    if(d === 0 && c.lead) return false;
    if(d === 1 && energy === 1 && c.lead) return false;
    return true;
  };
  const list = cands.filter(allow).sort((a, b) => a.s - b.s || b.w - a.w);
  const usedStep = {}, usedNote = {};
  const holdOk = c => d >= 1 && c.lead && c.len >= 6 && energy >= 2;
  for(const c of list){
    const beat = b0 + c.s / 4, t = beatTime(T, beat);
    const other = 1 - c.lane;
    const un = usedNote[c.s];
    if(un && !un.len && holdOk(c) && T.rnd() < (d === 1 ? .6 : .75)){
      un.len = (c.len - 1) / 4; un.tl = beatTime(T, un.beat + un.len); T.holds++; T.holdEnd[un.lane] = un.tl; T.last[un.lane] = un.tl; continue;
    }
    if(usedStep[c.s] !== undefined){
      // 같은 칸에 두 줄 동시: 어려움, 강한 구간, 마디 첫 박에서만
      if(!(d === 2 && energy === 3 && c.s === 0 && usedStep[c.s] !== c.lane && T.bars % 2 === 0)) continue;
    }
    if(t - T.last[c.lane] < minGap || t - T.last[other] < minGap * (d === 2 ? .5 : 1)) { if(usedStep[c.s] === undefined) continue; }
    if(t < T.holdEnd[c.lane] + .08) continue;
    if(d < 2 && t < Math.max(T.holdEnd[0], T.holdEnd[1]) + .08) continue;
    let len = 0;
    if(holdOk(c) && T.rnd() < (d === 1 ? .55 : .7)) len = (c.len - 1) / 4;
    const tl = len ? beatTime(T, beat + len) : 0;
    const note = {beat, t, lane:c.lane, len, tl}; T.notes.push(note); if(usedStep[c.s] === undefined) usedNote[c.s] = note;
    T.heads++; if(len){ T.holds++; T.holdEnd[c.lane] = tl; }
    T.last[c.lane] = len ? tl : t; usedStep[c.s] = c.lane;
  }
  gimmicks(T, b0, energy, d);
}
/* 새 장애물: 시소 음표(마지막 순간 줄이 바뀜, 옥상 정원부터), 쉼표(누르면 안 됨, 긴 복도부터) */
function gimmicks(T, b0, energy, d){
  const fe = T.feat; if(!fe || energy < 2 || d < 1) return;
  const r = T.frnd, inBar = T.notes.filter(n => n.beat >= b0 && n.beat < b0 + 4);
  if(fe.stage >= 2 && r() < (d === 1 ? .3 : .45)){
    const c = inBar.filter(n => !n.len && !n.echoOf && !n.echoSrc && !inBar.some(o => o !== n && Math.abs(o.t - n.t) < .2));
    if(c.length){ const n = c[Math.floor(r() * c.length)]; n.flip = true; T.flips = (T.flips || 0) + 1; }
  }
  if(fe.stage >= 5){ // 별빛 음표: 다가올수록 희미해져요. 박자를 몸으로 기억해야 해요
    const c = inBar.filter(n => !n.len && !n.flip && !n.echoOf);
    const k = Math.min(c.length, d === 1 ? (r() < .55 ? 1 : 0) : 1 + Math.floor(r() * 2));
    for(let j = 0; j < k; j++){ const n = c.splice(Math.floor(r() * c.length), 1)[0]; if(n){ n.ghost = true; T.ghosts = (T.ghosts || 0) + 1; } }
  }
  if(fe.stage >= 3 && r() < (d === 1 ? .28 : .42)){ // 쌍음: 두 줄을 한꺼번에 눌러요
    const c = inBar.filter(n => !n.len && !n.flip && !n.ghost && !n.mate && !n.echoOf && !n.echoSrc);
    for(let tries = 0; tries < 4 && c.length; tries++){
      const n = c.splice(Math.floor(r() * c.length), 1)[0], l = 1 - n.lane;
      if(T.notes.some(o => o !== n && ((o.lane === l && Math.abs(o.t - n.t) < .38) || (o.len && o.t - .1 < n.t && o.tl + .1 > n.t) || (o.mate && Math.abs(o.t - n.t) < .8)))) continue;
      const m = {...n, lane:l, mate:n}; delete m.j; n.mate = m; T.notes.push(m); T.notes.sort((a, b) => a.t - b.t); T.pairs = (T.pairs || 0) + 1; break;
    }
  }
  if(fe.stage >= 3){ // 연타 음표: 긴 음표 일부가 북 띠로 바뀌어요. 누르고 있지 말고 끝날 때까지 두드려요
    for(const n of inBar){ if(n.len >= .75 && !n.roll && !n.mate && !n.flip){ const h = Math.abs(Math.sin(n.beat * 12.9898 + T.notes.length * .1) * 43758.5453) % 1; if(h < (d === 1 ? .3 : .42)){ n.roll = true; n.rollN = 0; n.rollNeed = Math.max(3, Math.round((n.tl - n.t) * 5)); T.rolls = (T.rolls || 0) + 1; } } }
    if(fe.stage >= 4) for(const n of inBar){ if(!n.roll || n.trill) continue; const h = Math.abs(Math.sin(n.beat * 78.233 + 3.1) * 43758.5453) % 1; if(h >= (d === 1 ? .35 : .5)) continue; // 트릴: 연타 일부는 두 줄을 번갈아 두드려요(그동안 반대 줄 음표 없을 때만)
      if(T.notes.some(o => o !== n && o.lane !== n.lane && o.t > n.t - .25 && o.t < n.tl + .25)) continue; n.trill = true; n.trillLast = n.lane; n.rollNeed = Math.max(4, Math.round((n.tl - n.t) * 6)); }
  }
  if(fe.stage >= 4) for(const n of inBar){ if(!n.len || n.len < 1 || n.roll || n.mate || n.flip || n.gliss || n.echoOf || n.echoSrc) continue; const h = Math.abs(Math.sin(n.beat * 53.17 + 7.7) * 43758.5453) % 1; if(h >= (d === 1 ? .3 : .42)) continue; // 글리산도: 긴 음표가 가운데서 반대 줄로 미끄러져요(r() 안 씀)
    const gt = n.t + (n.tl - n.t) * .5, gl = 1 - n.lane; if(T.notes.some(o => o !== n && o.lane === gl && o.t > gt - .35 && o.t < n.tl + .3) || T.notes.some(o => o !== n && o.lane === n.lane && o.t > n.t && o.t < n.tl + .3)) continue; n.gliss = true; n.gt = gt; n.glane = gl; }
  if(fe.stage >= 3) for(const n of inBar){ if(!n.len || n.len < .5 || n.roll || n.mate || n.flip || n.gliss || n.echoOf || n.echoSrc) continue; const h = Math.abs(Math.sin(n.beat * 71.31 + 2.9) * 43758.5453) % 1; if(h >= (d === 1 ? .28 : .4)) continue; // 떼기 음표: 긴 음표 끝을 박자에 맞춰 손을 떼요(r() 안 씀)
    if(T.notes.some(o => o !== n && o.lane === n.lane && o.t > n.tl - .05 && o.t < n.tl + .35)) continue; n.rel = true; }
  if(fe.stage >= 3 && b0 >= 8 && b0 % 8 === 0){ const h = Math.abs(Math.sin(b0 * 31.71 + 5.3) * 43758.5453) % 1; // 변속 구간: 네 박 동안 흐름만 느려지거나 빨라져요(판정 시간은 그대로, r() 안 씀)
    if(h < (d === 1 ? .3 : .42) && !(T.sofs || []).some(z => z.b0 > b0 - 12)){ (T.sofs = T.sofs || []).push({b0, t0:beatTime(T, b0), t1:beatTime(T, b0 + 4), k:h < (d === 1 ? .15 : .21) ? SOF_SLOW : SOF_FAST}); } }
  if(fe.stage >= 4 && r() < (d === 1 ? .22 : .32)){ // 별자리: 번호 붙은 음표 셋을 모두 좋아요 이상으로 이으면 큰 점수
    const c = inBar.filter(n => !n.len && !n.flip && !n.ghost && !n.mate && !n.chain && !n.echoOf && !n.echoSrc).sort((a, b) => a.t - b.t);
    if(c.length >= 3){ const s0 = Math.floor(r() * (c.length - 2)), trio = c.slice(s0, s0 + 3);
      if(trio[2].t - trio[0].t < 3){ const ch = {id:(T.chainN = (T.chainN || 0) + 1), m:trio}; trio.forEach((n, k) => { n.chain = ch; n.ck = k; }); } }
  }
  if(fe.stage >= 1 && r() < (d === 1 ? .3 : .4)){
    const steps = [0, 4, 8, 12].sort(() => r() - .5), lanes = r() < .5 ? [0, 1] : [1, 0];
    for(const st of steps){
      const beat = b0 + st / 4, t = beatTime(T, beat); let done = false;
      for(const l of lanes){
        if(T.notes.some(n => (n.lane === l && Math.abs(n.t - t) < .38) || Math.abs(n.t - t) < .18 || (n.len && n.t - .1 < t && n.tl + .1 > t))) continue;
        T.rests.push({beat, t, lane:l}); done = true; break;
      }
      if(done) break;
    }
  }
  if(fe.stage >= 3){ // 메아리 음표: 앞 음표를 치는 순간에야 같은 줄 다음 음표가 모습을 드러내요(난수 안 씀)
    const plain = n => !n.len && !n.flip && !n.ghost && !n.mate && !n.chain && !n.roll && !n.comet && !n.heart && !n.echoOf && !n.echoSrc;
    for(const n of inBar){ if(!plain(n)) continue; const m = T.notes.find(o => o.lane === n.lane && o.t - n.t > .22 && o.t - n.t < .85); if(!m || !plain(m)) continue;
      if(T.notes.some(o => o.lane === n.lane && o.t > n.t && o.t < m.t)) continue; const h = Math.abs(Math.sin(n.t * 57.3 + b0 * 7.1) * 43758.5453) % 1;
      if(h < (d === 1 ? .12 : .18)){ m.echoOf = n; n.echoSrc = true; T.echoes = (T.echoes || 0) + 1; } }
  }
  // 금화 음표: 난수를 쓰지 않아 악보가 그대로예요. 완벽으로 누르면 동전 +1
  for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold) continue; const h = Math.sin(n.t * 91.7 + b0 * 13.3) * 43758.5453; if(h - Math.floor(h) < (d === 1 ? .05 : .07)) n.gold = true; }
  // 황금 마디: 가끔 한 마디가 금빛으로 빛나요. 그 안의 완벽은 점수 두 배, 모두 완벽이면 보너스
  if(b0 >= 16 && inBar.length >= 3 && (T.lastGB == null || b0 - T.lastGB >= 24)){ const h = Math.sin(b0 * 12.9898 + T.notes.length * .37) * 43758.5453; if(h - Math.floor(h) < .09){ T.lastGB = b0; const gb = {b0, t0:beatTime(T, b0), t1:beatTime(T, b0 + 4), n:inBar.length, p:0, miss:false}; (T.gbars = T.gbars || []).push(gb); inBar.forEach(n => n.gbar = gb); } }
  // 혜성 음표: 멀리서 빠르게 날아오다 판정선 앞에서 확 느려져요. 눈에 속지 말고 박자대로
  if(fe.stage >= 2){ for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || T.notes.some(o => o !== n && o.lane === n.lane && o.t > n.t && o.t - n.t < 1.3)) continue; const h = Math.sin(n.t * 37.3 + b0 * 5.1) * 31337.77; if(h - Math.floor(h) < (d === 1 ? .14 : .18)) n.comet = true; } }
  // 하트 음표: 좋아요 이상이면 체력이 차요. 금화처럼 난수 없이 정해져요
  for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart) continue; const h = Math.sin(n.t * 53.1 + b0 * 7.9) * 24634.6345; if(h - Math.floor(h) < (d === 1 ? .035 : .028)) n.heart = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || Math.abs(n.beat % 4) > .01) continue; const h = Math.abs(Math.sin(n.beat * 61.37 + 4.4) * 43758.5453) % 1; if(h < (d === 1 ? .3 : .38)) n.accent = true; } // 강세 음표: 마디 첫 박 일부에 > 표시, 완벽으로 누르면 +200
  // 방패 음표: 좋아요 이상으로 누르면 방패가 생겨 다음 한 번 놓쳐도 콤보와 체력을 지켜 줘요(난수 안 씀)
  // 달팽이 음표: 멀리서는 느릿느릿 오다가 판정선 앞에서 확 빨라져요(혜성의 반대). 눈에 속지 말고 박자대로
  if(fe.stage >= 3) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.roll || T.notes.some(o => o !== n && o.lane === n.lane && o.t < n.t && n.t - o.t < 1.15)) continue; const h = Math.abs(Math.sin(n.t * 29.17 + b0 * 4.3) * 21911.7) % 1; if(h < (d === 1 ? .2 : .3)) n.snail = true; }
  if(fe.stage >= 3) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll) continue; const h = Math.abs(Math.sin(n.t * 47.77 + b0 * 3.3) * 27183.1) % 1; if(h < (d === 1 ? .025 : .035)) n.shield = true; }
  // 자석 음표: 좋아요 이상으로 누르면 다음 '좋아요' 세 번을 '완벽'으로 끌어당겨요(난수 안 씀)
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail) continue; const h = Math.abs(Math.sin(n.t * 41.93 + b0 * 2.7) * 19937.3) % 1; if(h < (d === 1 ? .03 : .04)) n.magnet = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet) continue; const h = Math.abs(Math.sin(n.t * 53.11 + b0 * 1.9) * 31337.7) % 1; if(h < (d === 1 ? .035 : .045)) n.bolt = true; } // 번개 음표: 완벽이면 콤보 +BOLT_N
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt) continue; const h = Math.abs(Math.sin(n.t * 37.73 + b0 * 5.1) * 27183.1) % 1; if(h < (d === 1 ? .02 : .03)) n.blaze = true; } // 불꽃 음표: 완벽이면 다음 BLAZE_N번 점수 두 배
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze) continue; const h = Math.abs(Math.sin(n.t * 43.19 + b0 * 6.7) * 24151.3) % 1; if(h < (d === 1 ? .025 : .035)) n.cracker = true; } // 폭죽 음표: 완벽이면 지금 콤보 × CRACK_K 점수
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker) continue; const h = Math.abs(Math.sin(n.t * 59.41 + b0 * 3.9) * 22717.9) % 1; if(h < (d === 1 ? .025 : .035)) n.seed = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed) continue; const h = Math.abs(Math.sin(n.t * 67.29 + b0 * 2.3) * 26417.3) % 1; if(h < (d === 1 ? .03 : .04)) n.rose = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose) continue; const h = Math.abs(Math.sin(n.t * 71.83 + b0 * 4.1) * 31873.7) % 1; if(h < (d === 1 ? .025 : .035)) n.dice = true; } // 주사위 음표: 완벽이면 주사위를 굴려 점수·체력·콤보 중 하나, 6이면 +DICE_SIX // 장미 음표: 완벽이면 +ROSE_P, 좋아요 이하면 가시에 찔려 체력 -ROSE_THORN // 씨앗 음표: 완벽이면 씨앗을 심고, 이어지는 완벽 SEED_N번에 꽃이 피어요
  // 열쇠·자물쇠 음표: 열쇠 음표를 완벽으로 누르면 세 음표 뒤 자물쇠 음표가 열릴 준비. 자물쇠도 완벽이면 +KEY_PTS
  if(fe.stage >= 2){ const sp = n => n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock; for(let i = 0; i + 3 < inBar.length; i++){ const n = inBar[i], m = inBar[i + 3]; if(sp(n) || sp(m)) continue; const h = Math.abs(Math.sin(n.t * 83.17 + b0 * 2.9) * 31873.7) % 1; if(h < (d === 1 ? .03 : .04)){ n.key = true; m.lock = true; m.keyT = n.t; m.keyL = n.lane; i += 3; } } }
  // 왕관 음표: 완벽으로 누르면 왕관을 써요. 쓰고 있는 동안 완벽마다 +CROWN_P, 완벽이 아니거나 놓치면 왕관이 떨어져요
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock) continue; const h = Math.abs(Math.sin(n.t * 89.41 + b0 * 3.3) * 31873.7) % 1; if(h < (d === 1 ? .02 : .03)) n.crown = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown) continue; const h = Math.abs(Math.sin(n.t * 97.13 + b0 * 5.7) * 31873.7) % 1; if(h < (d === 1 ? .02 : .03)) n.bull = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull) continue; const h = Math.abs(Math.sin(n.t * 103.71 + b0 * 2.7) * 27183.1) % 1; if(h < (d === 1 ? .02 : .03)) n.lantern = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern) continue; const h = Math.abs(Math.sin(n.t * 109.37 + b0 * 4.3) * 31415.9) % 1; if(h < (d === 1 ? .02 : .03)) n.chime = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime) continue; const h = Math.abs(Math.sin(n.t * 113.71 + b0 * 6.1) * 27182.8) % 1; if(h < (d === 1 ? .02 : .03)) n.feather = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather) continue; const h = Math.abs(Math.sin(n.t * 127.31 + b0 * 7.7) * 16180.3) % 1; if(h < (d === 1 ? .02 : .03)) n.tuner = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner) continue; const h = Math.abs(Math.sin(n.t * 131.77 + b0 * 8.3) * 16180.3) % 1; if(h < (d === 1 ? .02 : .03)) n.gem = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem) continue; const h = Math.abs(Math.sin(n.t * 137.29 + b0 * 9.1) * 16180.3) % 1; if(h < (d === 1 ? .02 : .03)) n.clock = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock) continue; const h = Math.abs(Math.sin(n.t * 149.83 + b0 * 10.3) * 16180.3) % 1; if(h < (d === 1 ? .02 : .03)) n.snow = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow) continue; const h = Math.abs(Math.sin(n.t * 157.61 + b0 * 11.7) * 16180.3) % 1; if(h < (d === 1 ? .02 : .03)) n.kite = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite) continue; const h = Math.abs(Math.sin(n.t * 163.39 + b0 * 12.9) * 16180.3) % 1; if(h < (d === 1 ? .02 : .03)) n.sand = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite || n.sand) continue; const h = Math.abs(Math.sin(n.t * 169.13 + b0 * 13.7) * 16180.3) % 1; if(h < (d === 1 ? .02 : .03)) n.torch = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite || n.sand || n.torch) continue; const h = Math.abs(Math.sin(n.t * 173.57 + b0 * 14.3) * 16180.3) % 1; if(h < (d === 1 ? .02 : .03)) n.hop = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite || n.sand || n.torch || n.hop) continue; const h = Math.abs(Math.sin(n.t * 181.43 + b0 * 15.1) * 16180.3) % 1; if(h < (d === 1 ? .02 : .03)) n.needle = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite || n.sand || n.torch || n.hop || n.needle) continue; const h = Math.abs(Math.sin(n.t * 187.21 + b0 * 15.9) * 16180.3) % 1; if(h < (d === 1 ? .02 : .03)) n.lily = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite || n.sand || n.torch || n.hop || n.needle || n.lily) continue; const h = Math.abs(Math.sin(n.t * 193.37 + b0 * 16.7) * 16180.3) % 1; if(h < (d === 1 ? .02 : .03)) n.libra = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite || n.sand || n.torch || n.hop || n.needle || n.lily || n.libra) continue; const h = Math.abs(Math.sin(n.t * 199.13 + b0 * 17.3) * 16180.3) % 1; if(h < (d === 1 ? .02 : .03)) n.compass = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite || n.sand || n.torch || n.hop || n.needle || n.lily || n.libra || n.compass) continue; const h = Math.abs(Math.sin(n.t * 211.71 + b0 * 18.9) * 16180.3) % 1; if(h < (d === 1 ? .02 : .03)) n.pearl = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite || n.sand || n.torch || n.hop || n.needle || n.lily || n.libra || n.compass || n.pearl) continue; const h = Math.abs(Math.sin(n.t * 223.47 + b0 * 19.7) * 16180.3) % 1; if(h < (d === 1 ? .02 : .03)) n.mirror = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite || n.sand || n.torch || n.hop || n.needle || n.lily || n.libra || n.compass || n.pearl || n.mirror) continue; const h = Math.abs(Math.sin(n.t * 229.83 + b0 * 20.3) * 16180.3) % 1; if(h < (d === 1 ? .02 : .03)) n.sunrise = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite || n.sand || n.torch || n.hop || n.needle || n.lily || n.libra || n.compass || n.pearl || n.mirror || n.sunrise) continue; const h = Math.abs(Math.sin(n.t * 233.17 + b0 * 21.1) * 16180.3) % 1; if(h < (d === 1 ? .02 : .03)) n.bamboo = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite || n.sand || n.torch || n.hop || n.needle || n.lily || n.libra || n.compass || n.pearl || n.mirror || n.sunrise || n.bamboo) continue; const h = Math.abs(Math.sin(n.t * 237.53 + b0 * 21.9) * 16180.3) % 1; if(h < (d === 1 ? .02 : .03)) n.stacc = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite || n.sand || n.torch || n.hop || n.needle || n.lily || n.libra || n.compass || n.pearl || n.mirror || n.sunrise || n.bamboo || n.stacc) continue; const h = Math.abs(Math.sin(n.t * 241.19 + b0 * 22.7) * 16180.3) % 1; if(h < (d === 1 ? .02 : .03)) n.calm = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite || n.sand || n.torch || n.hop || n.needle || n.lily || n.libra || n.compass || n.pearl || n.mirror || n.sunrise || n.bamboo || n.stacc || n.calm) continue; const h = Math.abs(Math.sin(n.t * 247.31 + b0 * 23.5) * 16180.3) % 1; if(h < (d === 1 ? .02 : .03)) n.icicle = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite || n.sand || n.torch || n.hop || n.needle || n.lily || n.libra || n.compass || n.pearl || n.mirror || n.sunrise || n.bamboo || n.stacc || n.calm || n.icicle) continue; const h = Math.abs(Math.sin(n.t * 251.83 + b0 * 24.1) * 16180.3) % 1; if(h < (d === 1 ? .02 : .03)) n.ladder = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite || n.sand || n.torch || n.hop || n.needle || n.lily || n.libra || n.compass || n.pearl || n.mirror || n.sunrise || n.bamboo || n.stacc || n.calm || n.icicle || n.ladder) continue; const h = Math.abs(Math.sin(n.t * 257.71 + b0 * 24.9) * 16180.3) % 1; if(h < (d === 1 ? .03 : .04)) n.pend = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite || n.sand || n.torch || n.hop || n.needle || n.lily || n.libra || n.compass || n.pearl || n.mirror || n.sunrise || n.bamboo || n.stacc || n.calm || n.icicle || n.ladder || n.pend) continue; const h = Math.abs(Math.sin(n.t * 263.29 + b0 * 25.7) * 16180.3) % 1; if(h < (d === 1 ? .03 : .04)) n.breeze = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite || n.sand || n.torch || n.hop || n.needle || n.lily || n.libra || n.compass || n.pearl || n.mirror || n.sunrise || n.bamboo || n.stacc || n.calm || n.icicle || n.ladder || n.pend || n.breeze) continue; const h = Math.abs(Math.sin(n.t * 269.17 + b0 * 26.3) * 16180.3) % 1; if(h < (d === 1 ? .03 : .04)) n.tumble = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite || n.sand || n.torch || n.hop || n.needle || n.lily || n.libra || n.compass || n.pearl || n.mirror || n.sunrise || n.bamboo || n.stacc || n.calm || n.icicle || n.ladder || n.pend || n.breeze || n.tumble) continue; const h = Math.abs(Math.sin(n.t * 273.41 + b0 * 27.1) * 16180.3) % 1; if(h < (d === 1 ? .03 : .04)) n.nest = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite || n.sand || n.torch || n.hop || n.needle || n.lily || n.libra || n.compass || n.pearl || n.mirror || n.sunrise || n.bamboo || n.stacc || n.calm || n.icicle || n.ladder || n.pend || n.breeze || n.tumble || n.nest) continue; const h = Math.abs(Math.sin(n.t * 277.63 + b0 * 27.9) * 16180.3) % 1; if(h < (d === 1 ? .03 : .04)) n.decade = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite || n.sand || n.torch || n.hop || n.needle || n.lily || n.libra || n.compass || n.pearl || n.mirror || n.sunrise || n.bamboo || n.stacc || n.calm || n.icicle || n.ladder || n.pend || n.breeze || n.tumble || n.nest || n.decade) continue; const h = Math.abs(Math.sin(n.t * 283.17 + b0 * 28.7) * 16180.3) % 1; if(h < (d === 1 ? .03 : .04)) n.swing = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite || n.sand || n.torch || n.hop || n.needle || n.lily || n.libra || n.compass || n.pearl || n.mirror || n.sunrise || n.bamboo || n.stacc || n.calm || n.icicle || n.ladder || n.pend || n.breeze || n.tumble || n.nest || n.decade || n.swing) continue; const h = Math.abs(Math.sin(n.t * 289.43 + b0 * 29.3) * 16180.3) % 1; if(h < (d === 1 ? .03 : .04)) n.shower = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite || n.sand || n.torch || n.hop || n.needle || n.lily || n.libra || n.compass || n.pearl || n.mirror || n.sunrise || n.bamboo || n.stacc || n.calm || n.icicle || n.ladder || n.pend || n.breeze || n.tumble || n.nest || n.decade || n.swing || n.shower) continue; const h = Math.abs(Math.sin(n.t * 293.71 + b0 * 30.1) * 16180.3) % 1; if(h < (d === 1 ? .03 : .04)) n.turtle = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite || n.sand || n.torch || n.hop || n.needle || n.lily || n.libra || n.compass || n.pearl || n.mirror || n.sunrise || n.bamboo || n.stacc || n.calm || n.icicle || n.ladder || n.pend || n.breeze || n.tumble || n.nest || n.decade || n.swing || n.shower || n.turtle) continue; const h = Math.abs(Math.sin(n.t * 297.13 + b0 * 30.9) * 16180.3) % 1; if(h < (d === 1 ? .03 : .04)) n.hare = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite || n.sand || n.torch || n.hop || n.needle || n.lily || n.libra || n.compass || n.pearl || n.mirror || n.sunrise || n.bamboo || n.stacc || n.calm || n.icicle || n.ladder || n.pend || n.breeze || n.tumble || n.nest || n.decade || n.swing || n.shower || n.turtle || n.hare) continue; const h = Math.abs(Math.sin(n.t * 301.97 + b0 * 31.7) * 16180.3) % 1; if(h < (d === 1 ? .03 : .04)) n.tenuto = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite || n.sand || n.torch || n.hop || n.needle || n.lily || n.libra || n.compass || n.pearl || n.mirror || n.sunrise || n.bamboo || n.stacc || n.calm || n.icicle || n.ladder || n.pend || n.breeze || n.tumble || n.nest || n.decade || n.swing || n.shower || n.turtle || n.hare || n.tenuto) continue; const h = Math.abs(Math.sin(n.t * 306.31 + b0 * 32.5) * 16180.3) % 1; if(h < (d === 1 ? .03 : .04)) n.dew = true; }
  if(fe.stage >= 2) for(const n of inBar){ if(n.len || n.flip || n.ghost || n.mate || n.chain || n.gold || n.heart || n.comet || n.echoOf || n.echoSrc || n.accent || n.roll || n.shield || n.snail || n.magnet || n.bolt || n.blaze || n.cracker || n.seed || n.rose || n.dice || n.key || n.lock || n.crown || n.bull || n.lantern || n.chime || n.feather || n.tuner || n.gem || n.clock || n.snow || n.kite || n.sand || n.torch || n.hop || n.needle || n.lily || n.libra || n.compass || n.pearl || n.mirror || n.sunrise || n.bamboo || n.stacc || n.calm || n.icicle || n.ladder || n.pend || n.breeze || n.tumble || n.nest || n.decade || n.swing || n.shower || n.turtle || n.hare || n.tenuto || n.dew) continue; const h = Math.abs(Math.sin(n.t * 311.73 + b0 * 33.1) * 16180.3) % 1; if(h < (d === 1 ? .03 : .04)) n.bench = true; }
}
const SONG_SECS = [['A', 1, 8], ['B', 2, 8], ['A', 2, 8], ['C', 3, 8], ['E', 1, 4]];
const SONG_LAYS = [SONG_SECS, [['A', 1, 4], ['B', 2, 8], ['C', 3, 8], ['B', 2, 8], ['C', 3, 8], ['E', 1, 4]], [['A', 1, 8], ['B', 2, 8], ['C', 3, 4], ['B', 2, 8], ['C', 3, 8], ['E', 1, 4]]];
const BOSS_SECS = [['A', 1, 8], ['B', 2, 8], ['C', 3, 8], ['D', 3, 8], ['B', 2, 8], ['C', 3, 8], ['E', 1, 4]];
function buildSong(song, diff, seed){
  const T = newTrack({seed, bpm:song.bpm, key:song.key, minor:song.minor, diff});
  T.feat = {stage:parseInt(String(song.id || '').slice(1, 2)) || 0};
  T.style = song.style !== undefined ? song.style : seed % 5;
  addBar(T, 'count'); addBar(T, 'count');
  const secs = song.boss ? BOSS_SECS : SONG_LAYS[song.lay !== undefined ? song.lay : seed % 3];
  secs.forEach(([nm, e, len], i) => {
    if(song.boss && nm === 'D'){ setTempo(T, song.shift); T.shiftAt = beatTime(T, T.bars * 4); }
    if(song.boss && i === 4) setTempo(T, song.bpm);
    if(nm === 'C' || nm === 'D'){ T.kickB = KICKS[3 + Math.floor(T.rnd() * 5)]; }
    for(let b = 0; b < len; b++) addBar(T, 'play', e, b, len);
  });
  T.end = beatTime(T, T.bars * 4) + .8;
  return T;
}
function buildTempo(bpm){
  const T = newTrack({seed:1, bpm, key:60, minor:false, diff:0, hideFrom:4 + 8});
  addBar(T, 'count');
  for(let i = 0; i < 8; i++) addBar(T, 'tempo');
  T.end = beatTime(T, T.bars * 4) + .6; T.tempo = true;
  return T;
}
function buildMarathon(seed){
  const T = newTrack({seed, bpm:100, key:60, minor:false, diff:1});
  T.endless = true; T.chunk = 0;
  addBar(T, 'count'); addBar(T, 'count');
  extendMarathon(T); extendMarathon(T);
  return T;
}
function extendMarathon(T){
  const c = T.chunk++, bpm = Math.min(210, 100 + c * 6);
  setTempo(T, bpm);
  const keys = [60, 62, 65, 57, 64, 67, 63];
  T.o.key = keys[c % keys.length]; T.o.minor = c % 3 === 2; const m = T.o.minor ? 'min' : 'maj'; T.scale = SCALES[m];
  T.prog = PROGS[m][Math.floor(T.rnd() * PROGS[m].length)];
  T.kickA = KICKS[Math.floor(T.rnd() * 3)]; T.kickB = KICKS[3 + Math.floor(T.rnd() * 5)]; T.leadA = LEADS[Math.floor(T.rnd() * LEADS.length)]; T.leadB = LEADS[Math.floor(T.rnd() * LEADS.length)];
  T.o.diff = c < 1 ? 0 : c < 4 ? 1 : 2; T.style = c % 5;
  const e = c === 0 ? 1 : c % 4 === 3 ? 3 : 2;
  for(let b = 0; b < 8; b++) addBar(T, 'play', e, b, 8);
}

/* ───────── 진행 상태 ───────── */
let state = 'menu', T = null, mode = 'song', cur = null, startAt = 0, pausedAt = 0, useAudio = false, perfBase = 0;
let pressed = [false, false], judge = null, life = 100, combo = 0, maxCombo = 0, counts = null, wsum = 0, judged = 0, pts = 0;
let fever = 0, feverK = 0, ripples = [], pops = [], bossRage = 0, bossHp = 0, bossBroken = false, bossHitT = 0, bossBrokeAt = 0;
let hitLog = [], goldC = 0, heartC = 0, crowd = {hype:0, enc:false, jump:0}; // 연주 분석: [음표 시각, 오차(초)|null, 판정]
let fx = [], texts = [], hop = 0, land = 0, swing = 0, flash = [0, 0], shake = 0, missFlash = 0, auto = false, lastBeatInt = -99, tempoDevs = [];
const WIN = {p:.055, g:.1, o:.15}, TIGHT_K = .7;
function clock(){ return useAudio ? actx.currentTime : (performance.now() - perfBase) / 1000; }
function songNow(){
  if(!T) return 0;
  const lat = useAudio ? (actx.outputLatency || actx.baseLatency || 0) : 0;
  return (state === 'pause' ? pausedAt : clock()) - startAt - lat - save.set.offset / 1000;
}
function speedPx(){ return (W < 700 ? 380 : 540) * save.set.speed * (state === 'play' && modOn('hispeed') ? 1.5 : 1) * (state === 'play' && modOn('lowspeed') ? LOWSPEED_K : 1) * (state === 'play' && modOn('ramp') ? rampK() : 1) * (state === 'play' && modOn('heat') ? heatK() : 1) * (state === 'play' && modOn('cool') ? coolK() : 1) * (state === 'play' && modOn('decel') ? decelK() : 1); }
const HEAT_K = .35, HEAT_C = 100; // 달아오르는 흐름: 콤보가 쌓일수록 음표가 빨라져 콤보 100에 1.35배, 콤보가 끊기면 제 속도로
const COOL_K = .35, COOL_C = 100; // 식어 가는 흐름: 콤보 0일 때 음표가 1.35배로 빠르다가 콤보가 쌓일수록 식어 콤보 100에 제 속도, 놓치면 다시 빨라져요 (달아오르는 흐름의 반대)
function coolK(){ return 1 + COOL_K * (1 - Math.min(1, (combo || 0) / COOL_C)); }
function heatK(){ return 1 + HEAT_K * Math.min(1, (combo || 0) / HEAT_C); }
const RAMP_K = .4; // 점점 빠르게: 곡이 흐를수록 음표가 빨라져 마지막 음표 땐 1.4배
const DECEL_K = .4; // 점점 느리게: 곡 처음엔 음표가 1.4배로 달려오다 곡이 흐를수록 느려져 마지막 음표 땐 제 속도 — 점점 빠르게(ramp)의 반대
function decelK(){ const end = T && T.notes.length ? T.notes[T.notes.length - 1].t : 1; return 1 + DECEL_K * (1 - Math.max(0, Math.min(1, songNow() / Math.max(1, end)))); }
function rampK(){ const end = T && T.notes.length ? T.notes[T.notes.length - 1].t : 1; return 1 + RAMP_K * Math.max(0, Math.min(1, songNow() / Math.max(1, end))); }
const LOWSPEED_K = .65; // 느린 흐름: 음표가 0.65배로 느리게 와서 간격이 좁아지고 빽빽하게 겹쳐 보여요

function startSong(si, gi, diff){
  const song = STAGES[si].songs[gi]; save.lastStage = si; save.lastDiff = diff;
  cur = {si, gi, diff, song, stage:STAGES[si], key:songKey(song.id, diff)};
  mode = 'song'; cur.build = () => buildSong(song, diff, hashStr(song.id) * 7 + diff * 101); cur.from = 'song';
  begin(cur.build());
  if((save.stats.plays || 0) < 3){ const touch = matchMedia('(pointer:coarse)').matches; toast(touch ? '파란 상자가 선에 오면 왼쪽 뛰기, 주황 풍선이 오면 오른쪽 터뜨리기' : '파란 상자는 F(뛰기), 주황 풍선은 J(터뜨리기). 박자 선에 닿을 때 눌러요', true); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('on'), 4200); }
}
function startDaily(){
  const day = todayKey(), seed = hashStr('daily' + day), r = rng(seed);
  const si = Math.floor(r() * 4), base = STAGES[si].songs[Math.floor(r() * 2)];
  const song = {id:'daily', name:'오늘의 곡 · ' + day.slice(5).replace('-', '월 ') + '일', bpm:110 + Math.floor(r() * 9) * 5, key:base.key + Math.floor(r() * 5) - 2, minor:r() < .5};
  cur = {si, gi:-1, diff:1, song, stage:STAGES[si], daily:day};
  mode = 'daily'; cur.build = () => buildSong(song, 1, seed); cur.from = 'daily'; begin(cur.build());
}
function startMarathon(){
  const si = 0; cur = {si, gi:-1, diff:1, song:{name:'메트로놈 마라톤', bpm:100}, stage:STAGES[0]};
  mode = 'marathon'; begin(buildMarathon(Math.floor(Math.random() * 1e9)));
}
function startTempo(bpm){
  cur = {si:0, gi:-1, diff:0, song:{name:'박자 훈련 · ' + bpm + ' BPM', bpm}, stage:STAGES[0], bpm};
  mode = 'tempo'; begin(buildTempo(bpm));
}
const RUSH_EARLY = .03; // 서두름 금지: 0.03초 넘게 이른 완벽은 좋아요
const FRONT_LATE = .03; // 늦장 금지: 0.03초 넘게 늦은 완벽은 좋아요
const SQZ_MIN = .6, SQZ_C = 150; // 조여 오는 판정: 콤보가 쌓일수록 완벽 판정 폭이 줄어 콤보 150에 0.6배
const TAME_K = .35; // 길들어 가는 판정: 곡 처음엔 완벽 판정 폭이 0.65배로 좁다가 곡이 흐를수록 넓어져 끝에 제 폭 — 닳아 가는 판정의 반대(시간 기준)
const RST_K = .6, RST_GAP = 1.5, RST_MIN = 6; // 쉼 뒤 판정: 바로 앞 음표와의 간격이 그 곡 보통 간격(가운데값)의 1.5배보다 넓은, 쉼 뒤에 오는 음표만 완벽 판정 폭 0.6배 — 빽빽한 판정(바짝 붙은 음표)의 반대
function restK(n){ if(state !== 'play' || !modOn('rest') || !T || !n) return 1; const i = T.notes.indexOf(n); return i > 0 && n.t - T.notes[i - 1].t > dnsMed() * RST_GAP ? RST_K : 1; }
function restN(){ if(T.rstN === undefined){ const m = dnsMed(); T.rstN = 0; for(let i = 1; i < T.notes.length; i++) if(T.notes[i].t - T.notes[i - 1].t > m * RST_GAP) T.rstN++; } return T.rstN; }
const DNS_K = .6, DNS_GAP = .75, DNS_MIN = 10; // 빽빽한 판정: 바로 앞 음표와의 간격이 그 곡의 보통 간격(가운데값)의 0.75배보다 좁은, 몰려 오는 음표만 완벽 판정 폭 0.6배 — 까다로운 상자(줄)·흔들린 마음(실수 뒤)과 달리 악보 간격으로 좁아져요
function dnsMed(){ if(T.dnsMed === undefined){ const g = []; for(let i = 1; i < T.notes.length; i++) g.push(T.notes[i].t - T.notes[i - 1].t); g.sort((a, b) => a - b); T.dnsMed = g.length ? g[g.length >> 1] : 0; T.dnsN = 0; for(let i = 1; i < T.notes.length; i++) if(T.notes[i].t - T.notes[i - 1].t < T.dnsMed * DNS_GAP) T.dnsN++; } return T.dnsMed; }
function denseK(n){ if(state !== 'play' || !modOn('dense') || !T || !n) return 1; const i = T.notes.indexOf(n); return i > 0 && n.t - T.notes[i - 1].t < dnsMed() * DNS_GAP ? DNS_K : 1; }
const RTL_K = .6, RTL_N = 3; // 흔들린 마음: 완벽이 아닌 판정(좋아요 이하·놓침) 뒤 다음 음표 3개는 완벽 판정 폭 0.6배 — 떨리는 손(체력)과 달리 바로 앞 실수 하나에 흔들려요
function rtlK(){ return state === 'play' && modOn('rattle') && T && T.rtlN > 0 ? RTL_K : 1; }
const NERVE_K = .4; // 떨리는 손: 체력이 줄수록 완벽 판정 폭이 좁아져 체력 0이면 0.6배 — 콤보(조여 오는)·시간(닳아 가는)이 아니라 체력을 보는 첫 판정 MOD
function nervK(){ if(!(state === 'play' && modOn('nerve'))) return 1; return 1 - NERVE_K * (1 - Math.max(0, Math.min(100, life)) / 100); }
const PICKY_K = .6; // 까다로운 상자: 뛰기 줄(파란 상자, lane 0) 음표만 완벽 판정 폭이 0.6배 — 줄마다 판정이 다른 첫 MOD
function pickyK(n){ return state === 'play' && modOn('picky') && n && n.lane === 0 ? PICKY_K : 1; }
const BRT_K = .35, BRT_P = 8; // 숨 쉬는 판정: 8초마다 숨을 들이쉬고 내쉬듯 완벽 판정 폭이 1배→0.65배→1배로 오가요 — 시간·콤보로 한쪽으로만 변하던 판정들과 달리 되풀이돼요
function brtK(){ if(!(state === 'play' && modOn('breath'))) return 1; return 1 - BRT_K * (1 - Math.cos(2 * Math.PI * Math.max(0, songNow()) / BRT_P)) / 2; }
function tmeK(){ if(!(state === 'play' && modOn('tame'))) return 1; const end = T && T.notes.length ? T.notes[T.notes.length - 1].t : 1; return 1 - TAME_K * (1 - Math.max(0, Math.min(1, songNow() / Math.max(1, end)))); }
const WANE_K = .35; // 닳아 가는 판정: 곡이 흐를수록 완벽 판정 폭이 줄어 곡 끝에 0.65배 — 콤보와 상관없이 시간으로만 좁아져요(조여 오는 판정은 콤보 기준)
function wneK(){ if(!(state === 'play' && modOn('wane'))) return 1; const end = T && T.notes.length ? T.notes[T.notes.length - 1].t : 1; return 1 - WANE_K * Math.max(0, Math.min(1, songNow() / Math.max(1, end))); }
const LSN_MIN = .6, LSN_C = 100; // 풀려 가는 판정: 콤보 0이면 완벽 판정 폭 0.6배, 콤보가 쌓일수록 넓어져 콤보 100에 제 폭 — 조여 오는 판정의 반대
function lsnK(){ return state === 'play' && modOn('loosen') ? LSN_MIN + (1 - LSN_MIN) * Math.min(1, combo / LSN_C) : 1; }
function sqzK(){ return state === 'play' && modOn('squeeze') ? 1 - (1 - SQZ_MIN) * Math.min(1, combo / SQZ_C) : 1; }
function setWin(lk){ const tk = (modOn('tight') ? TIGHT_K : 1) * lk; WIN.p = .055 * tk; WIN.g = .1 * tk; WIN.o = .15 * tk; }
const CHIME_BACK = 8, CHIME_P = 150; // 풍경 음표: 완벽이면 방금까지 8개 판정 중 완벽 수 × 150점
function drawChimeIcon(x, y, r){ ctx.save(); ctx.translate(x, y); const sw = Math.sin(performance.now() / 240) * .18; ctx.strokeStyle = '#4A5A6E'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(0, -r * 1.2); ctx.lineTo(0, -r * .8); ctx.stroke(); ctx.fillStyle = '#3A6E8C'; ctx.fillRect(-r, -r * .85, r * 2, r * .25);
  const xs = [-r * .65, 0, r * .65], ls = [r * 1.1, r * 1.5, r * .9]; for(let i = 0; i < 3; i++){ ctx.save(); ctx.translate(xs[i], -r * .6); ctx.rotate(sw * (i === 1 ? -1 : 1)); ctx.strokeStyle = '#4A5A6E'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, r * .25); ctx.stroke(); const g = ctx.createLinearGradient(-r * .2, 0, r * .2, 0); g.addColorStop(0, '#9FD8F0'); g.addColorStop(1, '#E8F7FF'); ctx.fillStyle = g; ctx.strokeStyle = '#3A6E8C'; ctx.lineWidth = 1; roundRect(-r * .18, r * .25, r * .36, ls[i], r * .12); ctx.fill(); ctx.stroke(); ctx.restore(); }
  ctx.restore(); }
const TUNE_BACK = 16, TUNE_MS = 55, TUNE_K = 25; // 조율 음표: 완벽이면 앞 16번 판정의 평균 어긋남(ms)이 작을수록 (55 - 평균) × 25점
function tunePts(){ const back = hitLog.slice(-TUNE_BACK).filter(h => h[1] != null); if(!back.length) return [0, 99]; const avg = back.reduce((a, h) => a + Math.abs(h[1]) * 1000, 0) / back.length; return [Math.max(0, Math.round((TUNE_MS - avg) * TUNE_K)), avg]; }
function drawTunerIcon(x, y, r){ ctx.save(); ctx.translate(x, y); const v = Math.sin(performance.now() / 50) * r * .06; ctx.strokeStyle = '#3A6E5A'; ctx.lineWidth = r * .28; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-r * .45 - v, -r * 1.1); ctx.lineTo(-r * .45, r * .1); ctx.quadraticCurveTo(-r * .45, r * .55, 0, r * .55); ctx.quadraticCurveTo(r * .45, r * .55, r * .45, r * .1); ctx.lineTo(r * .45 + v, -r * 1.1); ctx.stroke();
  ctx.strokeStyle = '#7FD6B4'; ctx.lineWidth = r * .12; ctx.beginPath(); ctx.moveTo(-r * .45 - v, -r * 1.1); ctx.lineTo(-r * .45, r * .1); ctx.moveTo(r * .45 + v, -r * 1.1); ctx.lineTo(r * .45, r * .1); ctx.stroke(); ctx.strokeStyle = '#3A6E5A'; ctx.lineWidth = r * .22; ctx.beginPath(); ctx.moveTo(0, r * .55); ctx.lineTo(0, r * 1.25); ctx.stroke(); ctx.restore(); }
const CLOCK_MAX = 1500, CLOCK_MIN = 100; // 시계 음표: 완벽이면 곡이 흘러간 만큼(0~100%) 최대 1500점 — 끝으로 갈수록 크게
function clockPts(t){ const end = T && T.notes.length ? T.notes[T.notes.length - 1].t : 1, k = Math.max(0, Math.min(1, t / Math.max(1, end))); return [Math.max(CLOCK_MIN, Math.round(CLOCK_MAX * k)), k]; }
const SNOW_P = 300; // 눈덩이 음표: 완벽이면 300 × 이 곡에서 이어 맞힌 눈덩이 수(1, 2, 3…) — 눈덩이를 완벽 말고 맞히거나 놓치면 다시 1부터
function snowHit(k){ if(k !== 'p'){ T.snowN = 0; return 0; } T.snowN = (T.snowN || 0) + 1; return SNOW_P * T.snowN; }
const TORCH_K = 15, TORCH_MIN = 100, TORCH_MAX = 2000; // 횃불 음표: 완벽이면 지금 콤보 × 15 + 100점(최대 2,000) — 콤보를 길게 이어 왔을수록 활활
function torchPts(){ return Math.min(TORCH_MAX, TORCH_MIN + combo * TORCH_K); }
function drawTorchIcon(x, y, r){ ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#8A5A2B'; ctx.strokeStyle = '#5C3A17'; ctx.lineWidth = r * .14; ctx.beginPath(); ctx.moveTo(-r * .22, -r * .1); ctx.lineTo(r * .22, -r * .1); ctx.lineTo(r * .12, r * 1.1); ctx.lineTo(-r * .12, r * 1.1); ctx.closePath(); ctx.fill(); ctx.stroke(); const f = 1 + Math.sin(performance.now() / 90) * .08; ctx.fillStyle = '#FF9F1C'; ctx.beginPath(); ctx.moveTo(0, -r * 1.25 * f); ctx.quadraticCurveTo(r * .75, -r * .45, 0, -r * .05); ctx.quadraticCurveTo(-r * .75, -r * .45, 0, -r * 1.25 * f); ctx.fill(); ctx.fillStyle = '#FFE066'; ctx.beginPath(); ctx.moveTo(0, -r * .85 * f); ctx.quadraticCurveTo(r * .35, -r * .4, 0, -r * .12); ctx.quadraticCurveTo(-r * .35, -r * .4, 0, -r * .85 * f); ctx.fill(); ctx.restore(); }
const SAND_K = 1000, SAND_MIN = 100, SAND_MAX = 1500; // 모래시계 음표: 완벽이면 바로 앞 음표와 떨어진 시간(초) × 1,000점(100~1,500) — 오래 쉬었다 오는 음표일수록 커요
const LILY_P = 1500, LILY_K = 250, LILY_LOW = 100; // 백합 음표: 그 곡에서 지금까지 놓침·괜찮아요가 적을수록 큰 점수(하나마다 -250)
const LIBRA_P = 1500, LIBRA_LOW = 100; // 저울 음표: 지금까지 맞힌 뛰기 줄·터뜨리기 줄 수가 고를수록 큰 점수(적은 쪽/많은 쪽 × 1,500)
function libraPts(){ const a = (T.lnN || [0, 0])[0], b = (T.lnN || [0, 0])[1], hi = Math.max(a, b); return hi ? Math.max(LIBRA_LOW, Math.round(LIBRA_P * Math.min(a, b) / hi)) : LIBRA_LOW; }
const COMPASS_P = 1500, COMPASS_W = .03, COMPASS_LOW = 100, COMPASS_TRUE = 1400; // 나침반 음표: 지금까지 맞힌 음표의 평균 어긋남(이르면 -, 늦으면 +)이 0에 가까울수록 큰 점수(평균 30ms 넘게 치우치면 최소)
const PEARL_P = 1500, PEARL_LOW = 100, PEARL_SHINE = 1400; // 진주 음표: 지금까지 판정 중 완벽 비율의 제곱 × 1500(최저 100)
const SUN_P = 1500, SUN_LOW = 100, SUN_NOON = 1200; // 해돋이 음표: 곡이 얼마나 지났는지(음표 시각 / 마지막 음표 시각) × 1,500점(최저 100) — 곡 끝에 가까울수록 해가 높이
const STACC_P = 1500, STACC_OK = .08, STACC_END = .35, STACC_LOW = 100; // 스타카토 음표: 완벽으로 누른 뒤 손을 뗄 때까지 걸린 시간이 짧을수록 큰 점수(0.08초 안이면 1,500, 0.35초면 최저)
function staccPts(held){ return Math.max(STACC_LOW, Math.round(STACC_P * (1 - Math.max(0, held - STACC_OK) / (STACC_END - STACC_OK)))); }
function staccDone(){ const q = T.stq; T.stq = null; const held = Math.max(0, songNow() - q.at), b = staccPts(held); pts += b; save.stats.staccNotes = (save.stats.staccNotes || 0) + 1; save.stats.staccPts = (save.stats.staccPts || 0) + b; if(save.stats.staccNotes >= 10) grant('stacc10'); if(b >= STACC_P) grant('staccSnap'); pops.push({s:(b >= STACC_P ? '✂️ 톡! 짧게 끊었어요 · +' : '✂️ 스타카토 ' + Math.round(held * 1000) + 'ms · +') + b, t:.9, max:.9}); }
const ICE_P = 1500, ICE_K = 50, ICE_LOW = 100, ICE_TOP = 1500; // 고드름 음표: 바로 앞까지 완벽만 이어 온 수 × 50점(30번이면 1,500, 최저 100) — 좋아요·괜찮아요·놓침이면 고드름이 녹아 0부터
const LAD_W = 6, LAD_TOL = .02, LAD_K = 250, LAD_LOW = 100, LAD_TOP = 1500; // 사다리 음표: 바로 앞 판정들이 한 칸도 박자에서 멀어지지 않은(|어긋남|이 줄거나 0.02초 넘게 늘지 않은) 계단 수 × 250점(6칸이면 1,500, 최저 100) — 놓침이 끼면 거기서 끊겨요
const PEND_W = 6, PEND_K = 250, PEND_LOW = 100, PEND_TOP = 1500; // 진자 음표: 바로 앞 판정들이 이르게·늦게 번갈아 흔들린 칸 수(놓침에서 끊김, 최대 6) × 250점 (사다리 음표는 어긋남 크기, 진자는 방향)
function pendN(){ const v = hitLog.slice(-(PEND_W + 1)); let n = 0; for(let i = v.length - 1; i >= 1; i--){ const a = v[i - 1], b = v[i]; if(a[2] === 'm' || b[2] === 'm' || !isFinite(a[1]) || !isFinite(b[1]) || !a[1] || !b[1]) break; if(Math.sign(a[1]) === -Math.sign(b[1])) n++; else break; } return n; }
const BRZ_W = 6, BRZ_K = 250, BRZ_LOW = 100, BRZ_TOP = 1500; // 순풍 음표: 바로 앞 판정들이 한쪽(모두 이르게 또는 모두 늦게)으로 이어진 칸 수(놓침·딱 0에서 끊김, 최대 6) × 250점 — 진자 음표(번갈아 흔들림)의 반대
function breezeN(){ const v = hitLog.slice(-(BRZ_W + 1)); let n = 0; for(let i = v.length - 1; i >= 1; i--){ const a = v[i - 1], b = v[i]; if(a[2] === 'm' || b[2] === 'm' || !isFinite(a[1]) || !isFinite(b[1]) || !a[1] || !b[1]) break; if(Math.sign(a[1]) === Math.sign(b[1])) n++; else break; } return n; }
const TUM_W = 6, TUM_K = 250, TUM_LOW = 100, TUM_TOP = 1500; // 오뚝이 음표: 바로 앞 6번 판정 안에 놓침·괜찮아요가 있으면 가까울수록 큰 점수(바로 앞 1,500, 한 칸 멀어질 때마다 -250), 없으면 100 — 백합 음표(실수 적을수록)의 반대
function tumbleN(){ const v = hitLog.slice(-(TUM_W + 1), -1); for(let j = 1; j <= v.length; j++){ const h = v[v.length - j]; if(h[2] === 'm' || h[2] === 'o') return j; } return 0; }
function tumblePts(){ const j = tumbleN(); return j ? Math.max(TUM_LOW, Math.min(TUM_TOP, TUM_TOP - TUM_K * (j - 1))) : TUM_LOW; }
const SWING_W = 6, SWING_K = 250, SWING_LOW = 100, SWING_TOP = 1500; // 그네 음표: 바로 앞부터 줄을 번갈아(뛰기↔터뜨리기) 이어 맞힌 수(놓침·같은 줄에서 끊김, 최대 6)만큼 250점씩 — 둥지 음표(같은 줄)의 반대, 징검다리(바로 앞 하나)보다 긴 흐름
function swingN(n){ const i = T.notes.indexOf(n); let c = 0, ln = n.lane; for(let j = i - 1; j >= 0 && c < SWING_W; j--){ const pv = T.notes[j]; if(pv.lane === ln || !pv.okHit) break; c++; ln = pv.lane; } return c; }
function swingPts(n){ return Math.max(SWING_LOW, Math.min(SWING_TOP, SWING_K * swingN(n))); }
const SHW_SEC = 2, SHW_W = 6, SHW_K = 250, SHW_LOW = 100, SHW_TOP = 1500; // 소나기 음표: 바로 앞 2초 안에 맞힌(okHit) 음표 수(놓친 건 안 셈, 최대 6)만큼 250점씩 — 줄·판정이 아니라 '촘촘함'을 봐요
function showerN(n){ const i = T.notes.indexOf(n); let c = 0; for(let j = i - 1; j >= 0 && c < SHW_W; j--){ const pv = T.notes[j]; if(n.t - pv.t > SHW_SEC) break; if(pv.okHit) c++; } return c; }
const TTL_AT = .025, TTL_W = .03, TTL_TOP = 1500, TTL_LOW = 100; // 거북 음표: 박자보다 0.025초 늦게(뒷박) 맞힐수록 큰 점수, 0.03초 벗어나면 100점 — 바늘(한가운데)과 달리 '살짝 늦게'가 과녁
const HARE_AT = -.025, HARE_W = .03, HARE_TOP = 1500, HARE_LOW = 100; // 토끼 음표: 박자보다 0.025초 일찍(앞박) 맞힐수록 큰 점수, 0.03초 벗어나면 100점 — 거북 음표(뒷박)의 반대
function harePts(dt){ return Math.max(HARE_LOW, Math.round(HARE_TOP * (1 - Math.min(1, Math.abs((dt || 0) - HARE_AT) / HARE_W)))); }
function drawHareIcon(x, y, r){ ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#F783AC'; ctx.beginPath(); ctx.ellipse(-r * .18, -r * .75, r * .14, r * .45, -.15, 0, TAU); ctx.ellipse(r * .18, -r * .75, r * .14, r * .45, .15, 0, TAU); ctx.fill(); ctx.fillStyle = '#FFF0F6'; ctx.strokeStyle = '#E64980'; ctx.lineWidth = r * .1; ctx.beginPath(); ctx.arc(0, 0, r * .55, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.arc(-r * .2, -r * .08, r * .08, 0, TAU); ctx.arc(r * .2, -r * .08, r * .08, 0, TAU); ctx.fill(); ctx.fillStyle = '#E64980'; ctx.beginPath(); ctx.arc(0, r * .14, r * .08, 0, TAU); ctx.fill(); ctx.restore(); }
function turtlePts(dt){ return Math.max(TTL_LOW, Math.round(TTL_TOP * (1 - Math.min(1, Math.abs((dt || 0) - TTL_AT) / TTL_W)))); }
function drawTurtleIcon(x, y, r){ ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#2B8A3E'; ctx.beginPath(); ctx.ellipse(0, 0, r * .75, r * .55, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#69DB7C'; ctx.beginPath(); ctx.arc(r * .85, -r * .15, r * .22, 0, TAU); ctx.fill(); ctx.fillRect(-r * .55, 0, r * .22, r * .25); ctx.fillRect(r * .3, 0, r * .22, r * .25); ctx.strokeStyle = '#D3F9D8'; ctx.lineWidth = r * .1; ctx.beginPath(); ctx.moveTo(-r * .35, -r * .05); ctx.lineTo(-r * .15, -r * .4); ctx.lineTo(r * .2, -r * .4); ctx.lineTo(r * .38, -r * .05); ctx.stroke(); ctx.restore(); }
function showerPts(n){ return Math.max(SHW_LOW, Math.min(SHW_TOP, SHW_K * showerN(n))); }
function drawShowerIcon(x, y, r){ ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#4C6EF5'; ctx.beginPath(); ctx.arc(-r * .35, -r * .35, r * .42, 0, TAU); ctx.arc(r * .15, -r * .5, r * .5, 0, TAU); ctx.arc(r * .55, -r * .25, r * .35, 0, TAU); ctx.fill(); ctx.fillRect(-r * .75, -r * .35, r * 1.4, r * .4); ctx.strokeStyle = '#74C0FC'; ctx.lineWidth = r * .13; ctx.lineCap = 'round'; const k = (performance.now() / 400) % 1; for(const dx of [-.45, 0, .45]){ const o = ((k + dx + 1) % 1) * r * .4; ctx.beginPath(); ctx.moveTo(dx * r, r * .2 + o); ctx.lineTo(dx * r - r * .12, r * .5 + o); ctx.stroke(); } ctx.restore(); }
function drawSwingIcon(x, y, r){ ctx.save(); ctx.translate(x, y); const a = Math.sin(performance.now() / 260) * .35; ctx.strokeStyle = '#E64980'; ctx.lineWidth = r * .14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-r * .9, -r); ctx.lineTo(r * .9, -r); ctx.stroke(); ctx.rotate(a); ctx.lineWidth = r * .1; ctx.beginPath(); ctx.moveTo(-r * .45, -r); ctx.lineTo(-r * .45, r * .55); ctx.moveTo(r * .45, -r); ctx.lineTo(r * .45, r * .55); ctx.stroke(); ctx.fillStyle = '#F783AC'; ctx.beginPath(); ctx.roundRect(-r * .65, r * .45, r * 1.3, r * .3, r * .1); ctx.fill(); ctx.restore(); }
const DEC_K = 300, DEC_LOW = 100, DEC_TOP = 1500; // 십 단위 음표: 맞힌 뒤 콤보가 10의 배수에서 몇 칸 떨어졌나(d=0~5) — 딱 맞으면 1,500, 한 칸마다 -300(최소 100) · 콤보를 세며 맞혀요
function decadeD(){ const r = combo % 10; return Math.min(r, 10 - r); }
function decadePts(){ return Math.max(DEC_LOW, DEC_TOP - DEC_K * decadeD()); }
function drawDecadeIcon(x, y, r){ ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#F8F9FA'; ctx.strokeStyle = '#1971C2'; ctx.lineWidth = r * .14; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#1971C2'; ctx.font = `800 ${Math.round(r * 1.05)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('10', 0, r * .06); ctx.textBaseline = 'alphabetic'; ctx.restore(); }
const NEST_W = 6, NEST_K = 250, NEST_LOW = 100, NEST_TOP = 1500; // 둥지 음표: 바로 앞에 같은 줄 음표를 이어서 맞힌 수(놓침에서 끊김, 최대 6)만큼 250점씩 — 징검다리 음표(줄 바꾸기)의 반대
function nestN(n){ const i = T.notes.indexOf(n); let c = 0; for(let j = i - 1; j >= 0 && c < NEST_W; j--){ const pv = T.notes[j]; if(pv.lane !== n.lane || !pv.okHit) break; c++; } return c; }
function nestPts(n){ return Math.max(NEST_LOW, Math.min(NEST_TOP, NEST_K * nestN(n))); }
function drawNestIcon(x, y, r){ ctx.save(); ctx.translate(x, y); ctx.strokeStyle = '#8B5A2B'; ctx.lineWidth = r * .14; ctx.lineCap = 'round'; for(let i = 0; i < 4; i++){ ctx.beginPath(); ctx.ellipse(0, r * .3, r * (1 - i * .06), r * .45, (i - 1.5) * .12, 0, Math.PI); ctx.stroke(); } ctx.fillStyle = '#F1F3F5'; ctx.strokeStyle = '#ADB5BD'; ctx.lineWidth = r * .08; for(const dx of [-.38, 0, .38]){ ctx.beginPath(); ctx.ellipse(dx * r, r * .1, r * .22, r * .3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); } ctx.restore(); }
function drawTumbleIcon(x, y, r){ ctx.save(); ctx.translate(x, y + r * .5); ctx.rotate(Math.sin(performance.now() / 220) * .35); ctx.fillStyle = '#E8590C'; ctx.beginPath(); ctx.arc(0, -r * .1, r * .75, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#FFD8A8'; ctx.beginPath(); ctx.arc(0, -r * 1.05, r * .45, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.arc(-r * .15, -r * 1.1, r * .07, 0, Math.PI * 2); ctx.arc(r * .15, -r * 1.1, r * .07, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = r * .1; ctx.beginPath(); ctx.arc(0, -r * .1, r * .45, Math.PI * .15, Math.PI * .85); ctx.stroke(); ctx.restore(); }
function breezePts(){ return Math.max(BRZ_LOW, Math.min(BRZ_TOP, BRZ_K * breezeN())); }
function drawBreezeIcon(x, y, r){ ctx.save(); ctx.translate(x, y); const o = (performance.now() / 300) % 1; ctx.strokeStyle = '#1098AD'; ctx.lineCap = 'round'; ctx.lineWidth = r * .16; for(let i = 0; i < 3; i++){ const yy = (i - 1) * r * .55, xx = (i === 1 ? -r * .2 : 0) + o * r * .3; ctx.globalAlpha = .55 + .15 * i; ctx.beginPath(); ctx.moveTo(-r + xx, yy); ctx.lineTo(r * .4 + xx, yy); ctx.quadraticCurveTo(r * .95 + xx, yy, r * .8 + xx, yy - r * .35); ctx.stroke(); } ctx.globalAlpha = 1; ctx.fillStyle = '#15AABF'; ctx.beginPath(); ctx.moveTo(r * 1.05, 0); ctx.lineTo(r * .7, -r * .25); ctx.lineTo(r * .7, r * .25); ctx.closePath(); ctx.fill(); ctx.restore(); }
function pendPts(){ return Math.max(PEND_LOW, Math.min(PEND_TOP, PEND_K * pendN())); }
function drawPendIcon(x, y, r){ ctx.save(); ctx.translate(x, y - r); const a = Math.sin(performance.now() / 260) * .5; ctx.strokeStyle = '#5F3DC4'; ctx.lineWidth = r * .14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-r * .45, 0); ctx.lineTo(r * .45, 0); ctx.stroke(); ctx.rotate(a); ctx.lineWidth = r * .12; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, r * 1.5); ctx.stroke(); ctx.fillStyle = '#7950F2'; ctx.beginPath(); ctx.arc(0, r * 1.6, r * .42, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(-r * .12, r * 1.48, r * .12, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
function ladderN(){ const v = hitLog.slice(-(LAD_W + 1)); let n = 0; for(let i = v.length - 1; i >= 1; i--){ const a = v[i - 1], b = v[i]; if(a[2] === 'm' || b[2] === 'm' || !isFinite(a[1]) || !isFinite(b[1])) break; if(Math.abs(b[1]) <= Math.abs(a[1]) + LAD_TOL) n++; else break; } return n; }
function ladderPts(){ return Math.max(LAD_LOW, Math.min(LAD_TOP, LAD_K * ladderN())); }
function drawLadderIcon(x, y, r){ ctx.save(); ctx.translate(x, y); ctx.strokeStyle = '#8D6E63'; ctx.lineWidth = r * .16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-r * .5, r); ctx.lineTo(-r * .3, -r); ctx.moveTo(r * .5, r); ctx.lineTo(r * .3, -r); for(let i = 0; i < 4; i++){ const yy = r * (.75 - i * .5), w = .48 - i * .05; ctx.moveTo(-r * w, yy); ctx.lineTo(r * w, yy); } ctx.stroke(); ctx.fillStyle = '#FAB005'; ctx.beginPath(); ctx.arc(0, -r * 1.15, r * .22, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
function icePts(){ return Math.max(ICE_LOW, Math.min(ICE_P, ICE_K * (T.pPrev || 0))); }
function drawIceIcon(x, y, r){ ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#74C0FC'; ctx.strokeStyle = '#1C7ED6'; ctx.lineWidth = r * .12; ctx.beginPath(); ctx.moveTo(-r, -r * .7); ctx.lineTo(r, -r * .7); ctx.lineTo(r * .55, -r * .2); ctx.lineTo(r * .3, r * .3); ctx.lineTo(0, r * 1.1); ctx.lineTo(-r * .3, r * .1); ctx.lineTo(-r * .6, -r * .25); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(-r * .5, -r * .6, r * .18, r * .45); ctx.restore(); }
const CALM_P = 1500, CALM_K = 250, CALM_LOW = 100; // 고요 음표: 이번 곡에서 음표 없을 때 누른 헛손질 수가 적을수록 큰 점수(0번이면 1,500, 한 번마다 -250)
function calmPts(){ return Math.max(CALM_LOW, CALM_P - CALM_K * (T.emptyN || 0)); }
function drawCalmIcon(x, y, r){ ctx.save(); ctx.translate(x, y); ctx.strokeStyle = '#1098AD'; ctx.lineWidth = r * .16; for(const k of [.35, .7, 1]){ ctx.globalAlpha = 1.15 - k; ctx.beginPath(); ctx.ellipse(0, r * .25, r * k, r * k * .4, 0, 0, Math.PI * 2); ctx.stroke(); } ctx.globalAlpha = 1; ctx.fillStyle = '#1098AD'; ctx.beginPath(); ctx.moveTo(0, -r * .9); ctx.quadraticCurveTo(r * .45, -r * .2, 0, r * .05); ctx.quadraticCurveTo(-r * .45, -r * .2, 0, -r * .9); ctx.fill(); ctx.restore(); }
const TEN_P = 1500, TEN_FULL = .35, TEN_LOW = 100; // 테누토 음표: 완벽으로 누른 뒤 손을 붙든 시간이 길수록 큰 점수(0.35초면 1,500, 바로 떼면 100) — 스타카토 음표의 반대
function tenPts(held){ return Math.max(TEN_LOW, Math.round(TEN_P * Math.min(1, Math.max(0, held) / TEN_FULL))); }
function tenDone(){ const q = T.tnq; T.tnq = null; const held = Math.max(0, songNow() - q.at), b = tenPts(held); pts += b; save.stats.tenNotes = (save.stats.tenNotes || 0) + 1; save.stats.tenPts = (save.stats.tenPts || 0) + b; if(save.stats.tenNotes >= 10) grant('ten10'); if(b >= TEN_P) grant('tenFull'); pops.push({s:`➖ ${Math.round(Math.min(held, TEN_FULL) * 1000)}ms · +${b}`, t:.7, max:.7}); }
const DEW_P = 1500, DEW_LOW = 100, DEW_TOP = 1400; // 이슬 음표: 곡 앞쪽에 나올수록 큰 점수(첫머리 1,500 → 끝 100) — 해돋이 음표(끝으로 갈수록)의 반대
function dewPts(n){ const end = T.notes.length ? T.notes[T.notes.length - 1].t : 0; return end > 0 ? Math.max(DEW_LOW, Math.round(DEW_P * (1 - Math.min(1, Math.max(0, n.t) / end)))) : DEW_P; }
function drawDewIcon(x, y, r){ ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#D0EBFF'; ctx.strokeStyle = '#1C7ED6'; ctx.lineWidth = r * .12; ctx.beginPath(); ctx.moveTo(0, -r * .8); ctx.bezierCurveTo(r * .2, -r * .4, r * .6, -r * .05, r * .6, r * .25); ctx.arc(0, r * .25, r * .6, 0, Math.PI); ctx.bezierCurveTo(-r * .6, -r * .05, -r * .2, -r * .4, 0, -r * .8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-r * .2, r * .15, r * .14, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
function drawTenIcon(x, y, r){ ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#E7F5FF'; ctx.strokeStyle = '#1971C2'; ctx.lineWidth = r * .12; ctx.beginPath(); ctx.arc(0, 0, r * .6, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#1971C2'; ctx.fillRect(-r * .42, -r * .1, r * .84, r * .2); ctx.restore(); }
function drawStaccIcon(x, y, r){ ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.arc(0, 0, r * .42, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = r * .14; ctx.beginPath(); ctx.arc(0, 0, r * .42, 0, Math.PI * 2); ctx.stroke(); ctx.strokeStyle = '#212529'; ctx.lineWidth = r * .16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-r * .8, r * .85); ctx.lineTo(r * .8, r * .85); ctx.stroke(); ctx.restore(); }
const BAMBOO_P = 1500, BAMBOO_W = .02, BAMBOO_BACK = 8, BAMBOO_MIN = 3, BAMBOO_LOW = 100, BAMBOO_STRAIGHT = 1400; // 대나무 음표: 바로 앞 판정 8개(놓침 빼고)의 어긋남이 얼마나 고른지(표준편차 0이면 1,500, 20ms 넘으면 최저) — 늘 조금 늦어도 고르면 만점
function bambooSd(){ const v = hitLog.slice(0, -1).filter(h => h[2] !== 'm' && isFinite(h[1])).slice(-BAMBOO_BACK).map(h => h[1]); if(v.length < BAMBOO_MIN) return null; const m = v.reduce((a, b) => a + b, 0) / v.length; return Math.sqrt(v.reduce((a, b) => a + (b - m) * (b - m), 0) / v.length); }
function bambooPts(){ const sd = bambooSd(); return sd === null ? BAMBOO_LOW : Math.max(BAMBOO_LOW, Math.round(BAMBOO_P * (1 - sd / BAMBOO_W))); }
function drawBambooIcon(x, y, r){ ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#40C057'; ctx.strokeStyle = '#2B8A3E'; ctx.lineWidth = r * .12; ctx.fillRect(-r * .22, -r, r * .44, r * 2); ctx.strokeRect(-r * .22, -r, r * .44, r * 2); for(const k of [-.35, .3]){ ctx.beginPath(); ctx.moveTo(-r * .3, r * k); ctx.lineTo(r * .3, r * k); ctx.stroke(); } ctx.fillStyle = '#69DB7C'; ctx.beginPath(); ctx.ellipse(r * .5, -r * .55, r * .38, r * .14, -.5, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
function sunPts(n){ const end = T.notes.length ? T.notes[T.notes.length - 1].t : 0; return end > 0 ? Math.max(SUN_LOW, Math.round(SUN_P * Math.min(1, n.t / end))) : SUN_LOW; }
function drawSunIcon(x, y, r){ ctx.save(); ctx.translate(x, y); ctx.strokeStyle = '#F08C00'; ctx.lineWidth = r * .16; ctx.lineCap = 'round'; for(let i = 0; i < 5; i++){ const a = Math.PI + Math.PI * (i + .5) / 5; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * .72, Math.sin(a) * r * .72 + r * .2); ctx.lineTo(Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05 + r * .2); ctx.stroke(); } ctx.fillStyle = '#FFD43B'; ctx.beginPath(); ctx.arc(0, r * .2, r * .55, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#E67700'; ctx.lineWidth = r * .12; ctx.stroke(); ctx.beginPath(); ctx.moveTo(-r, r * .2); ctx.lineTo(r, r * .2); ctx.stroke(); ctx.restore(); }
const MIRROR_P = 1500, MIRROR_W = .03, MIRROR_LOW = 100, MIRROR_TWIN = 1400; // 거울 음표: 바로 앞에 맞힌 음표와 어긋남(ms)이 똑같을수록 큰 점수(30ms 넘게 다르면 최소, 앞 음표를 놓쳤으면 최소)
function mirrorDiff(dt){ const p = hitLog[hitLog.length - 2]; if(!p || p[2] === 'm' || !isFinite(p[1]) || !isFinite(dt)) return null; return Math.abs(dt - p[1]); }
function mirrorPts(dt){ const d = mirrorDiff(dt); return d === null ? MIRROR_LOW : Math.max(MIRROR_LOW, Math.round(MIRROR_P * (1 - d / MIRROR_W))); }
function drawMirrorIcon(x, y, r){ ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#E7F5FF'; ctx.strokeStyle = '#4C6EF5'; ctx.lineWidth = r * .14; ctx.beginPath(); ctx.ellipse(0, -r * .15, r * .72, r * .85, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#4C6EF5'; ctx.fillRect(-r * .12, r * .65, r * .24, r * .5); ctx.globalAlpha = .5 + .4 * Math.sin(performance.now() / 240); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = r * .16; ctx.beginPath(); ctx.moveTo(-r * .35, -r * .35); ctx.lineTo(r * .05, -r * .75); ctx.stroke(); ctx.restore(); }
function pearlRate(){ const t = counts.p + counts.g + counts.o + counts.m; return t ? counts.p / t : 1; }
function pearlPts(){ const r = pearlRate(); return Math.max(PEARL_LOW, Math.round(PEARL_P * r * r)); }
function drawPearlIcon(x, y, r){ ctx.save(); ctx.translate(x, y); const g = ctx.createRadialGradient(-r * .35, -r * .35, r * .1, 0, 0, r); g.addColorStop(0, '#FFFFFF'); g.addColorStop(.6, '#F1E9F7'); g.addColorStop(1, '#C9B8DA'); ctx.fillStyle = g; ctx.strokeStyle = '#9C88B5'; ctx.lineWidth = r * .12; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.globalAlpha = .6 + .4 * Math.sin(performance.now() / 260); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-r * .35, -r * .35, r * .22, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
function compassMean(){ const v = hitLog.filter(h => h[2] !== 'm' && isFinite(h[1])).map(h => h[1]); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; }
function compassPts(){ return Math.max(COMPASS_LOW, Math.round(COMPASS_P * (1 - Math.abs(compassMean()) / COMPASS_W))); }
function drawCompassIcon(x, y, r){ ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#F8F9FA'; ctx.strokeStyle = '#495057'; ctx.lineWidth = r * .14; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.rotate(Math.sin(performance.now() / 420) * .35); ctx.fillStyle = '#E03131'; ctx.beginPath(); ctx.moveTo(0, -r * .8); ctx.lineTo(r * .25, 0); ctx.lineTo(-r * .25, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#868E96'; ctx.beginPath(); ctx.moveTo(0, r * .8); ctx.lineTo(r * .25, 0); ctx.lineTo(-r * .25, 0); ctx.closePath(); ctx.fill(); ctx.restore(); }
function drawLibraIcon(x, y, r){ ctx.save(); ctx.translate(x, y); const tl = Math.sin(performance.now() / 300) * .18; ctx.strokeStyle = '#8D6E3F'; ctx.fillStyle = '#E9C46A'; ctx.lineWidth = r * .14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, r * .9); ctx.lineTo(0, -r * .7); ctx.moveTo(-r * .45, r * .9); ctx.lineTo(r * .45, r * .9); ctx.stroke(); ctx.rotate(tl); ctx.beginPath(); ctx.moveTo(-r, -r * .6); ctx.lineTo(r, -r * .6); ctx.stroke(); for(const sx of [-1, 1]){ ctx.beginPath(); ctx.moveTo(sx * r - r * .4, -r * .1); ctx.lineTo(sx * r + r * .4, -r * .1); ctx.lineTo(sx * r, -r * .6); ctx.closePath(); ctx.globalAlpha = .9; ctx.fill(); ctx.globalAlpha = 1; } ctx.restore(); }
function lilyPts(){ return Math.max(LILY_LOW, LILY_P - LILY_K * ((counts.m || 0) + (counts.o || 0))); }
function drawLilyIcon(x, y, r){ ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#E9A23B'; ctx.lineWidth = r * .1; for(let i = 0; i < 3; i++){ ctx.save(); ctx.rotate(i * Math.PI * 2 / 3 - Math.PI / 2); ctx.beginPath(); ctx.ellipse(0, -r * .45, r * .28, r * .55, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore(); } ctx.fillStyle = '#F59F00'; ctx.beginPath(); ctx.arc(0, 0, r * .18, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
const NEEDLE_P = 1500, NEEDLE_W = .04, NEEDLE_LOW = 100; // 바늘 음표: 판정선 한가운데에 가까울수록 큰 점수(어긋남 40ms면 최소)
function needlePts(dt){ return Math.max(NEEDLE_LOW, Math.round(NEEDLE_P * (1 - Math.min(1, Math.abs(dt || 0) / NEEDLE_W)))); }
function drawNeedleIcon(x, y, r){ ctx.save(); ctx.translate(x, y); ctx.rotate(-.7); ctx.strokeStyle = '#495057'; ctx.lineWidth = r * .22; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(0, r * .9); ctx.stroke(); ctx.fillStyle = '#F8F9FA'; ctx.beginPath(); ctx.ellipse(0, -r * .62, r * .07, r * .2, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#E03131'; ctx.lineWidth = r * .14; ctx.beginPath(); ctx.moveTo(0, -r * .62); ctx.quadraticCurveTo(r * .9, -r * .9, r * .7, r * .1); ctx.stroke(); ctx.restore(); }
const HOP_P = 1200, HOP_LOW = 200; // 징검다리 음표: 바로 앞 음표와 다른 줄이면 1,200점, 같은 줄이면 200점
function hopPts(n){ const i = T.notes.indexOf(n), pv = i > 0 ? T.notes[i - 1] : null; const sw = !!pv && pv.lane !== n.lane; return [sw ? HOP_P : HOP_LOW, sw]; }
function drawHopIcon(x, y, r){ ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#868E96'; ctx.strokeStyle = '#495057'; ctx.lineWidth = r * .12; ctx.beginPath(); ctx.ellipse(-r * .55, r * .35, r * .5, r * .3, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(r * .55, -r * .35, r * .5, r * .3, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#1C7ED6'; ctx.lineWidth = r * .16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-r * .55, r * .05); ctx.quadraticCurveTo(0, -r * 1.05, r * .5, -r * .7); ctx.stroke(); ctx.restore(); }
const BEN_K = 2000, BEN_MIN = 100, BEN_MAX = 1500; // 쉼터 음표: 완벽이면 바로 다음 음표까지 남은 시간(초) × 2,000점(100~1,500, 곡 마지막이면 1,500) — 모래시계(앞 음표와 떨어진 시간)의 반대, 앞을 내다보는 음표
function benchPts(n){ const i = T.notes.indexOf(n); let nx = null; for(let k = i + 1; k < T.notes.length; k++) if(T.notes[k].t > n.t + .01){ nx = T.notes[k]; break; } const gap = nx ? nx.t - n.t : 9; return [Math.max(BEN_MIN, Math.min(BEN_MAX, Math.round(gap * BEN_K))), gap]; }
function drawBenchIcon(x, y, r){ ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#E8C9A0'; ctx.strokeStyle = '#8B5E3C'; ctx.lineWidth = r * .14; ctx.beginPath(); ctx.roundRect(-r * .8, -r * .15, r * 1.6, r * .32, r * .08); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.roundRect(-r * .8, -r * .7, r * 1.6, r * .26, r * .08); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-r * .6, r * .17); ctx.lineTo(-r * .6, r * .75); ctx.moveTo(r * .6, r * .17); ctx.lineTo(r * .6, r * .75); ctx.moveTo(-r * .6, -r * .44); ctx.lineTo(-r * .6, -r * .15); ctx.moveTo(r * .6, -r * .44); ctx.lineTo(r * .6, -r * .15); ctx.stroke(); ctx.restore(); }
function sandPts(n){ const i = T.notes.indexOf(n), gap = i > 0 ? n.t - T.notes[i - 1].t : 0; return [Math.max(SAND_MIN, Math.min(SAND_MAX, Math.round(gap * SAND_K))), gap]; }
function drawSandIcon(x, y, r){ ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#FFF4D6'; ctx.strokeStyle = '#A0732A'; ctx.lineWidth = r * .16; ctx.beginPath(); ctx.moveTo(-r * .7, -r); ctx.lineTo(r * .7, -r); ctx.lineTo(r * .1, 0); ctx.lineTo(r * .7, r); ctx.lineTo(-r * .7, r); ctx.lineTo(-r * .1, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); const k = (performance.now() / 1500) % 1; ctx.fillStyle = '#E0A93A'; ctx.beginPath(); ctx.moveTo(-r * .5 * (1 - k), -r * .85 + r * .75 * k); ctx.lineTo(r * .5 * (1 - k), -r * .85 + r * .75 * k); ctx.lineTo(0, -r * .1); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(-r * .55 * k, r * .9 - r * .6 * k); ctx.lineTo(r * .55 * k, r * .9 - r * .6 * k); ctx.lineTo(r * .6, r * .9); ctx.lineTo(-r * .6, r * .9); ctx.closePath(); ctx.fill(); ctx.restore(); }
const KITE_LIFE = 80, KITE_P = 800, KITE_K = 30, KITE_LOW = 100; // 연 음표: 완벽이면 체력 80 이상일 때 800 + (체력-80)×30(가득 차면 1,400), 아니면 100 — 깃털 음표의 반대
function kitePts(lf){ return lf >= KITE_LIFE ? KITE_P + Math.round((Math.min(100, lf) - KITE_LIFE) * KITE_K) : KITE_LOW; }
function drawKiteIcon(x, y, r){ ctx.save(); ctx.translate(x, y + Math.sin(performance.now() / 300) * r * .15); ctx.fillStyle = '#FF6B8A'; ctx.strokeStyle = '#B23A5A'; ctx.lineWidth = r * .14; ctx.beginPath(); ctx.moveTo(0, -r * 1.1); ctx.lineTo(r * .75, -r * .1); ctx.lineTo(0, r * 1.1); ctx.lineTo(-r * .75, -r * .1); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -r * 1.1); ctx.lineTo(0, r * 1.1); ctx.moveTo(-r * .75, -r * .1); ctx.lineTo(r * .75, -r * .1); ctx.stroke(); ctx.strokeStyle = '#7A8BA0'; ctx.lineWidth = r * .1; ctx.beginPath(); ctx.moveTo(0, r * 1.1); ctx.quadraticCurveTo(r * .6, r * 1.6, 0, r * 2.1); ctx.stroke(); ctx.restore(); }
function drawSnowIcon(x, y, r, n){ ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#7FA7C9'; ctx.lineWidth = r * .16; ctx.beginPath(); ctx.arc(0, r * .25, r * .8, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -r * .7, r * .55, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#2E3A4A'; ctx.beginPath(); ctx.arc(-r * .18, -r * .78, r * .09, 0, Math.PI * 2); ctx.arc(r * .18, -r * .78, r * .09, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#FF8A3D'; ctx.beginPath(); ctx.moveTo(0, -r * .66); ctx.lineTo(r * .32, -r * .6); ctx.lineTo(0, -r * .54); ctx.fill(); if(n > 0){ ctx.fillStyle = '#3A6EA5'; ctx.font = `800 ${Math.round(r * .9)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('×' + (n + 1), r * 1.5, r * .5); } ctx.restore(); }
function drawClockIcon(x, y, r){ ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#FFF7E6'; ctx.strokeStyle = '#B5651D'; ctx.lineWidth = r * .18; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#B5651D'; ctx.fillRect(-r * .25, -r * 1.45, r * .5, r * .3); const a = performance.now() / 400; ctx.lineCap = 'round'; ctx.lineWidth = r * .16; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r * .6); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r * .75, Math.sin(a) * r * .75); ctx.stroke(); ctx.restore(); }
const GEM_P = 400; // 보석 음표: 완벽이면 400 × (피버 단계 + 1)점 — 피버가 셀수록 크게
function drawGemIcon(x, y, r){ ctx.save(); ctx.translate(x, y); const s = 1 + Math.sin(performance.now() / 160) * .06; ctx.scale(s, s); ctx.fillStyle = '#5AC8FA'; ctx.strokeStyle = '#1E6FA8'; ctx.lineWidth = r * .14; ctx.beginPath(); ctx.moveTo(-r, -r * .3); ctx.lineTo(-r * .55, -r * .85); ctx.lineTo(r * .55, -r * .85); ctx.lineTo(r, -r * .3); ctx.lineTo(0, r); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = r * .1; ctx.beginPath(); ctx.moveTo(-r, -r * .3); ctx.lineTo(r, -r * .3); ctx.moveTo(-r * .3, -r * .85); ctx.lineTo(0, r); ctx.lineTo(r * .3, -r * .85); ctx.stroke(); ctx.restore(); }
const FEATHER_MIN = 100, FEATHER_K = 60; // 깃털 음표: 완벽이면 (100 - 체력) × 60점(최소 100) — 체력이 낮을수록 크게
function featherPts(lf){ return Math.max(FEATHER_MIN, Math.round((100 - lf) * FEATHER_K)); }
function drawFeatherIcon(x, y, r){ ctx.save(); ctx.translate(x, y); ctx.rotate(-.5 + Math.sin(performance.now() / 300) * .15); const g = ctx.createLinearGradient(0, -r * 1.3, 0, r * 1.3); g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#C9D8FF'); ctx.fillStyle = g; ctx.strokeStyle = '#6B7FB8'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -r * 1.3); ctx.quadraticCurveTo(r * .8, -r * .2, 0, r * 1.1); ctx.quadraticCurveTo(-r * .8, -r * .2, 0, -r * 1.3); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -r * 1.1); ctx.lineTo(0, r * 1.4); ctx.stroke(); ctx.lineWidth = .8; for(let i = -2; i <= 2; i++){ const yy = i * r * .35; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(r * .45, yy - r * .25); ctx.moveTo(0, yy); ctx.lineTo(-r * .45, yy - r * .25); ctx.stroke(); } ctx.restore(); }
const LAN_N = 8, LAN_K = 1.3; // 등불 음표: 완벽이면 다음 8개 음표 동안 판정 폭 1.3배
function lanTick(){ if(!(T.lanN > 0)) return; T.lanN--; if(T.lanN <= 0){ T.lanN = 0; setWin(1); pops.push({s:'🏮 등불이 꺼졌어요', t:.6, max:.6}); } }
const REL_WIN = .15; // 떼기 음표 허용 폭(초)
function begin(track){
  audio(); T = track; T.ei = 0; T.ni = 0;
  setWin(1); // 좁은 판정: 판정 폭 0.7배 (등불 음표는 잠시 1.3배)
  const flipN = n => { n.lane = 1 - n.lane; if(n.glane != null) n.glane = 1 - n.glane; if(n.trillLast != null) n.trillLast = 1 - n.trillLast; }; // 글리산도·트릴 줄도 같이 뒤집어요
  if(modOn('mirror')) for(const n of T.notes) flipN(n); // 거울 악보: 뛰기·터뜨리기가 서로 바뀌어요
  if(modOn('shuffle')) for(const n of T.notes){ const bar = Math.floor((n.beat || 0) / 4), h = Math.abs(Math.sin(bar * 78.233 + 4.1) * 43758.5453) % 1; if(h < .5) flipN(n); } // 섞인 악보: 마디마다 반쯤 줄이 바뀌어요
  useAudio = !!(actx && actx.state === 'running');
  perfBase = performance.now();
  startAt = clock() + .5;
  life = modOn('lowstart') ? LOWSTART_L : 100; combo = 0; maxCombo = 0; counts = {p:0, g:0, o:0, m:0}; wsum = 0; judged = 0; pts = 0; fx = []; texts = []; tempoDevs = []; hitLog = []; goldC = 0; heartC = 0; crowd = {hype:0, enc:false, jump:0}; newAch = []; fever = 0; feverK = 0; ripples = []; pops = []; bossRage = 0; bossHp = cur.song.boss ? 1 : 0; bossBroken = false; bossHitT = 0;
  pressed = [false, false]; lastBeatInt = -99; missFlash = 0;
  paceRec = []; paceBest = null; paceShow = 0; paceTick.on = false; if(mode === 'song' && !learner()){ try{ paceBest = JSON.parse(localStorage.getItem('metrorun.pace.' + cur.key) || 'null'); }catch(e){} }
  state = 'play';
  SCREENS.forEach(s => $(s).classList.remove('on'));
  $('hud').hidden = false; $('taps').hidden = H > W * 1.15 || IS_TOUCH; $('taps').classList.remove('fade');
  setTimeout(() => $('taps').classList.add('fade'), 4500);
  $('hSong').textContent = cur.song.name; $('hDiff').textContent = mode === 'song' ? DIFFS[cur.diff] : mode === 'marathon' ? 'BPM 100' : mode === 'daily' ? '보통' : '';
  if(cur.song.boss){ toast('보스 곡이에요. 중간에 박자가 빨라져요', true); pops.push({s:'보스 곡 · ' + cur.song.name, t:2.4, max:2.4, big:true, boss:true}); }
  updateHud();
}
// 구간 연습: 연주 분석에서 가장 흔들린 곳을 앞뒤로 넉넉히 잘라 다시 쳐요. 실패 없음, 기록·동전 없음
function startPractice(t0, t1){
  if(!cur || !cur.build) return;
  cur.sec = [t0, t1]; mode = 'practice';
  const track = cur.build(); begin(track);
  const from = Math.max(0, t0 - 2.2); startAt -= from;
  for(const n of T.notes) if(n.t < t0 - .05){ n.j = 'skip'; n.tailDone = true; }
  for(const r of T.rests) if(r.t < t0) r.done = 'skip';
  while(T.ri < T.rests.length && T.rests[T.ri].done) T.ri++;
  while(T.ni < T.notes.length && T.notes[T.ni].j) T.ni++;
  if(useAudio) while(T.ei < T.events.length && T.events[T.ei].t < from) T.ei++;
  T.end = t1 + .8; cur.secNotes = T.notes.filter(n => n.t >= t0 - .05 && n.t <= t1).length;
  $('hDiff').textContent = '구간 연습';
  pops.push({s:'구간 연습 · ' + fmtT(t0) + '~' + fmtT(t1), t:1.8, max:1.8, big:true});
}
const fmtT = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
function hashStr(s){ let h = 2166136261; for(const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
function todayKey(){ const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }

/* ───────── 입력과 판정 ───────── */
const CLEAN_L = 3; // 헛손질 금지: 음표 없는 빈 누름마다 체력 -3(최소 1)
function press(lane){
  if(state !== 'play') return;
  if(pressed[lane]) return; pressed[lane] = true;
  flash[lane] = 1; if(lane === 0) hop = 1; else swing = 1;
  const now = songNow();
  let best = null, bd = 9;
  for(let i = T.ni; i < T.notes.length; i++){
    const n = T.notes[i]; if(n.t - now > WIN.o) break;
    if(n.lane !== lane || n.j) continue;
    const dd = Math.abs(n.t - now); if(dd <= WIN.o && dd < bd){ best = n; bd = dd; }
  }
  if(!best){
    const rl = T.notes.find(n => n.roll && n.holding && (n.trill || n.lane === lane) && now < n.tl + .05);
    if(rl && rl.trill){ if(lane === rl.trillLast){ sfx('empty', lane); return; } rl.trillLast = lane; }
    if(rl){ rl.rollN++; pts += 60 + rl.rollN * 4; sfx('tap', lane, 'g'); vib(6); if(rl.rollN === rl.rollNeed) pops.push({s:'연타 성공!', t:.6, max:.6}); return; }
    const rs = T.rests.find(q => q.lane === lane && !q.done && Math.abs(q.t - now) <= WIN.g);
    if(rs){ rs.done = 'hit'; restHit(rs); return; }
    sfx('empty', lane); if(now > 0) T.emptyN = (T.emptyN || 0) + 1; if(modOn('clean') && now > 0){ life = Math.max(1, life - CLEAN_L); save.stats.cleanSlips = (save.stats.cleanSlips || 0) + 1; pops.push({s:'헛손질 · 체력 -' + CLEAN_L, t:.5, max:.5}); } return;
  }
  const dt = now - best.t;
  if(mode === 'tempo') tempoDevs.push(dt);
  let k = bd <= WIN.p * sqzK() * lsnK() * wneK() * tmeK() * brtK() * pickyK(best) * nervK() * rtlK() * denseK(best) * restK(best) ? 'p' : bd <= WIN.g ? 'g' : 'o'; if(k === 'g' && bd <= WIN.p && modOn('squeeze')) save.stats.squeezeSlips = (save.stats.squeezeSlips || 0) + 1; if(k === 'g' && bd <= WIN.p && modOn('loosen')) save.stats.loosenSlips = (save.stats.loosenSlips || 0) + 1; if(k === 'g' && bd <= WIN.p && modOn('wane')) save.stats.waneSlips = (save.stats.waneSlips || 0) + 1; if(k === 'g' && bd <= WIN.p && modOn('tame')) save.stats.tameSlips = (save.stats.tameSlips || 0) + 1; if(k === 'g' && bd <= WIN.p && modOn('breath')) save.stats.breathSlips = (save.stats.breathSlips || 0) + 1; if(k === 'g' && bd <= WIN.p && modOn('picky')) save.stats.pickySlips = (save.stats.pickySlips || 0) + 1; if(k === 'g' && bd <= WIN.p && modOn('nerve')) save.stats.nerveSlips = (save.stats.nerveSlips || 0) + 1; if(k === 'g' && bd <= WIN.p && rtlK() < 1) save.stats.rattleSlips = (save.stats.rattleSlips || 0) + 1; if(k === 'g' && bd <= WIN.p && denseK(best) < 1) save.stats.denseSlips = (save.stats.denseSlips || 0) + 1; if(k === 'g' && bd <= WIN.p && restK(best) < 1) save.stats.restSlips = (save.stats.restSlips || 0) + 1;
  if(k === 'p' && modOn('rush') && dt < -RUSH_EARLY){ k = 'g'; save.stats.rushSlips = (save.stats.rushSlips || 0) + 1; if(!T.rushTold){ T.rushTold = true; pops.push({s:'서두름 금지 · 조금 일러서 좋아요', t:.6, max:.6}); } }
  if(k === 'p' && modOn('front') && dt > FRONT_LATE){ k = 'g'; save.stats.frontSlips = (save.stats.frontSlips || 0) + 1; if(!T.frontTold){ T.frontTold = true; pops.push({s:'늦장 금지 · 조금 늦어서 좋아요', t:.6, max:.6}); } }
  if(k === 'g' && T.magN > 0 && !best.len){ k = 'p'; T.magN--; save.stats.magnetUps = (save.stats.magnetUps || 0) + 1; if(save.stats.magnetUps >= 20) grant('magnet20'); pops.push({s:'🧲 완벽으로 끌어당김!', t:.6, max:.6}); fx.push({ring:true, x:hitX(), y:laneY(best.lane), t:.3, max:.3, c:'#FF3B30'}); }
  if(modOn('rattle')){ if(k === 'p'){ if(T.rtlN > 0) T.rtlN--; } else T.rtlN = RTL_N; }
  best.j = k; best.dt = dt;
  hit(best, k, dt);
  if(best.len){ best.holding = true; }
}
function release(lane){ pressed[lane] = false; if(T && T.stq && T.stq.lane === lane && state === 'play') staccDone(); if(T && T.tnq && T.tnq.lane === lane && state === 'play') tenDone(); }
const LABEL = {p:'완벽', g:'좋아요', o:'괜찮아요', m:'놓침'};
const WEIGHT = {p:1, g:.7, o:.4, m:0};
function flipLead(n){ return Math.max(.5, 60 / bpmAt(T, n.beat) * 1.5); }
// 보스 곡: 맞힐 때마다 거대 시계의 태엽이 풀려요. 다 풀면 시계가 멈춰요
function bossDamage(k){
  if(!cur.song.boss || bossBroken || mode !== 'song') return;
  bossHp -= ({p:1.3, g:.85, o:.35}[k] || 0) / Math.max(1, T.notes.length); bossHitT = .18;
  if(bossHp <= 0){ bossHp = 0; bossBroken = true; bossBrokeAt = performance.now() / 1000; shake = Math.max(shake, .8); ripples.push({t:1.2, max:1.2, big:true}); sfx('fever'); vib(60);
    pops.push({s:'시계를 멈췄어요!', t:2.2, max:2.2, big:true, boss:true});
    for(let i = 0; i < 60; i++){ const a = Math.random() * TAU, sp = 120 + Math.random() * 380; fx.push({x:W * .66, y:groundY() * .55, vx:Math.cos(a) * sp, vy:Math.sin(a) * sp - 120, t:1.2, max:1.2, c:['#FFD23F', '#FF9F1C', '#FFFFFF', cur.stage.acc][i % 4], r:3 + Math.random() * 3}); }
    save.stats.bossBreaks = (save.stats.bossBreaks || 0) + 1; grant('bossBreak'); }
}
function chainBreak(ch){ if(ch.broken || ch.done) return; ch.broken = true; }
function chainDone(ch){
  ch.done = true; const bonus = Math.round(1200 * (1 + Math.min(combo, 200) / 200)); pts += bonus;
  save.stats.chains = (save.stats.chains || 0) + 1; grant('chain1'); if(save.stats.chains >= 30) grant('chain30');
  pops.push({s:`별자리 완성! +${bonus.toLocaleString()}`, t:1.1, max:1.1}); sfx('fever'); ripples.push({t:.6, max:.6});
  const x = hitX(); for(let i = 0; i < 22; i++){ const a = Math.random() * TAU, sp = 90 + Math.random() * 260; fx.push({x, y:(laneY(0) + laneY(1)) / 2, vx:Math.cos(a) * sp, vy:Math.sin(a) * sp, t:.9, max:.9, c:['#FFE27A', '#FFFFFF', '#9DB0FF'][i % 3], r:2 + Math.random() * 3}); }
}
function chainY(n, gy){ return n.lane === 0 ? gy - 66 : laneY(1) - 36; }
function drawChains(now, hx, sp, gy, ahead){
  const seen = new Set();
  for(let i = T.ni; i < T.notes.length; i++){ const n = T.notes[i]; if(n.t - now > ahead) break; if(!n.chain || seen.has(n.chain)) continue; const ch = n.chain; seen.add(ch); if(ch.broken || ch.done) continue;
    const pts2 = ch.m.map(o => [hx + flowDt(o.t - now) * sp, chainY(o, gy), o]);
    ctx.save(); ctx.lineCap = 'round';
    for(let k = 0; k < 2; k++){ const [x1, y1] = pts2[k], [x2, y2] = pts2[k + 1]; const lit = pts2[k][2].okHit;
      ctx.strokeStyle = lit ? 'rgba(255,226,122,.95)' : 'rgba(157,176,255,.7)'; ctx.lineWidth = lit ? 3.5 : 2; ctx.setLineDash(lit ? [] : [5, 6]); ctx.lineDashOffset = -now * 30;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
    ctx.setLineDash([]);
    for(const [x, y, o] of pts2){ const tw = 1 + Math.sin(now * 8 + o.ck) * .12, r = (o.okHit ? 17 : 15) * tw;
      ctx.fillStyle = o.okHit ? '#FFD23F' : '#FFFFFF'; ctx.strokeStyle = o.okHit ? '#E0A800' : '#7D8BFF'; ctx.lineWidth = 2;
      ctx.beginPath(); for(let j = 0; j < 10; j++){ const a = -Math.PI / 2 + j * Math.PI / 5, rr2 = j % 2 ? r * .45 : r; ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = o.okHit ? '#5A3B00' : '#3D47B8'; ctx.font = '900 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.ck + 1, x, y + 1); ctx.textBaseline = 'alphabetic'; }
    ctx.restore();
    if(!T.chainTold && pts2[0][0] - hx < sp * 2.2){ T.chainTold = true; if(!save.stats.chainSeen){ save.stats.chainSeen = 1; pops.push({s:'번호 별자리 음표 셋을 모두 좋아요 이상으로 이어요', t:2.2, max:2.2}); } }
  }
}
function hit(n, k, dt){
  if(!n.lantern && T.lanN > 0){ if(k === 'p' && Math.abs(dt || 0) > .055 * (modOn('tight') ? TIGHT_K : 1)){ save.stats.lanternSaves = (save.stats.lanternSaves || 0) + 1; if(save.stats.lanternSaves >= 20) grant('lanternSave20'); } lanTick(); }
  T.pPrev = T.pStreak || 0; T.pStreak = k === 'p' ? T.pPrev + 1 : 0;
  counts[k]++; judged++; T.lnN = T.lnN || [0, 0]; T.lnN[n.lane ? 1 : 0]++; wsum += WEIGHT[k]; bossDamage(k); n.okHit = true; hitLog.push([n.t, dt, k]);
  if(n.mate && n.mate.okHit){ save.stats.pairs = (save.stats.pairs || 0) + 1; if(save.stats.pairs >= 30) grant('pair30'); pops.push({s:'쌍음!', t:.7, max:.7}); fx.push({ring:true, x:hitX(), y:(laneY(0) + laneY(1)) / 2, t:.35, max:.35, c:'#FFD23F'}); }
  if(n.echoOf && k === 'p' && n.echoOf.j === 'p'){ pts += 300; save.stats.echoP = (save.stats.echoP || 0) + 1; if(save.stats.echoP >= 30) grant('echo30'); pops.push({s:'메아리! +300', t:.6, max:.6}); fx.push({ring:true, x:hitX(), y:laneY(n.lane), t:.35, max:.35, c:'#00B3A4'}); }
  if(n.chain && !n.chain.broken){ if(k === 'o') chainBreak(n.chain); else if(n.chain.m.every(o => o.okHit)) chainDone(n.chain); }
  combo++; if(n.bolt && k === 'p'){ combo += BOLT_N - 1; save.stats.boltNotes = (save.stats.boltNotes || 0) + 1; if(save.stats.boltNotes >= 20) grant('bolt20'); T.boltN = (T.boltN || 0) + 1; if(T.boltN >= 5) grant('bolt5'); pops.push({s:'번개! 콤보 +' + BOLT_N, t:.6, max:.6}); fx.push({ring:true, x:hitX(), y:laneY(n.lane), t:.35, max:.35, c:'#FFCC00'}); } maxCombo = Math.max(maxCombo, combo);
  if(modOn('steel') && k !== 'p' && combo > 1){ combo = 0; save.stats.steelBreaks = (save.stats.steelBreaks || 0) + 1; pops.push({s:'⛓ 강철 콤보가 끊겼어요', t:.5, max:.5}); }
  if(modOn('brittle') && k === 'o' && combo > 1){ combo = 0; save.stats.brittleBreaks = (save.stats.brittleBreaks || 0) + 1; pops.push({s:'쨍! 콤보가 깨졌어요', t:.5, max:.5}); }
  const water = 1 + save.perk.water * .5;
  const tire = mode === 'marathon' ? Math.max(.3, 1 - maraPressure(n) * .035) : 1;
  if(modOn('sting') && k !== 'p'){ const d = k === 'g' ? STING_G : STING_O; life = Math.max(1, life - d); T.stingN = (T.stingN || 0) + 1; save.stats.stingPricks = (save.stats.stingPricks || 0) + 1; if(k === 'o') pops.push({s:'따끔! 체력 -' + STING_O, t:.5, max:.5}); }
  life = Math.min(100, life + (k === 'p' ? 1.2 * water : k === 'g' ? .5 : 0) * tire * (modOn('dry') ? 0 : 1));
  if(modOn('half') && life > HALF_MAX) life = HALF_MAX;
  if(modOn('candle') && state === 'play' && life > candleMax()) life = candleMax();
  if(modOn('sprout') && state === 'play' && life > sproutMax()) life = sproutMax();
  if(modOn('scar') && state === 'play' && life > scarMax()) life = scarMax();
  pts += Math.round((k === 'p' ? 300 : k === 'g' ? 200 : 100) * (1 + Math.min(combo, 200) / 100) * (mode === 'marathon' ? bpmAt(T, n.beat) / 100 : 1));
  sfx('tap', n.lane, k); vib(k === 'p' ? 12 : 8);
  const x = hitX(), y = laneY(n.lane);
  if(T.blazeN > 0 && !n.blaze){ pts += Math.round((k === 'p' ? 300 : k === 'g' ? 200 : 100) * (1 + Math.min(combo, 200) / 100)); T.blazeN--; save.stats.blazeHits = (save.stats.blazeHits || 0) + 1; if(k !== 'p') T.blazeBad = true; if(T.blazeN === 0 && !T.blazeBad){ save.stats.blazeFull = (save.stats.blazeFull || 0) + 1; grant('blazeFull'); pops.push({s:'불꽃 완주! 모두 완벽', t:.7, max:.7}); } }
  if(T.seedN > 0 && !n.seed){ if(k === 'p'){ T.seedN++; if(T.seedN > SEED_N){ T.seedN = 0; pts += SEED_BLOOM; save.stats.seedBlooms = (save.stats.seedBlooms || 0) + 1; grant('seedBloom'); pops.push({s:'꽃이 피었어요! +' + SEED_BLOOM.toLocaleString(), t:.9, max:.9}); for(let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; fx.push({x:hitX(), y:laneY(n.lane) - 50, vx:Math.cos(a) * 150, vy:Math.sin(a) * 150, t:.6, max:.6, c:['#34C759', '#FF8FB8', '#FFD23F'][i % 3], r:3}); } fx.push({ring:true, x:hitX(), y:laneY(n.lane), t:.4, max:.4, c:'#34C759'}); } } else seedWither(); }
  if(n.cracker && k === 'p'){ const b = Math.min(CRACK_MAX, combo * CRACK_K); pts += b; save.stats.crackerNotes = (save.stats.crackerNotes || 0) + 1; save.stats.crackerPts = (save.stats.crackerPts || 0) + b; if(save.stats.crackerNotes >= 10) grant('cracker10'); if(b >= 1500) grant('crackerBig'); pops.push({s:`폭죽! 콤보 ${combo} × ${CRACK_K} = +${b.toLocaleString()}`, t:.8, max:.8}); for(let i = 0; i < 14; i++){ const a = i / 14 * Math.PI * 2, v = 140 + Math.random() * 120; fx.push({x, y:y - 60, vx:Math.cos(a) * v, vy:Math.sin(a) * v, t:.7, max:.7, c:['#FF4FA3', '#FFD23F', '#5AC8FA', '#B07CFF'][i % 4], r:3}); } fx.push({ring:true, x, y, t:.4, max:.4, c:'#FF4FA3'}); }
  if(n.dice && k === 'p'){ const v = 1 + Math.floor(Math.random() * 6); save.stats.diceNotes = (save.stats.diceNotes || 0) + 1; if(save.stats.diceNotes >= 10) grant('dice10'); let msg = '';
    if(v === 6){ pts += DICE_SIX; save.stats.diceSix = (save.stats.diceSix || 0) + 1; grant('diceSix'); msg = '🎲 6! 대박 +' + DICE_SIX; } else if(v === 5){ combo += DICE_COMBO; msg = '🎲 5 · 콤보 +' + DICE_COMBO; } else if(v >= 3){ life = Math.min(100, life + DICE_LIFE); msg = '🎲 ' + v + ' · 체력 +' + DICE_LIFE; } else { pts += DICE_PTS; msg = '🎲 ' + v + ' · +' + DICE_PTS; }
    T.diceLast = v; pops.push({s:msg, t:.7, max:.7}); }
  if(T.crownN > 0 && !n.crown){ if(k === 'p'){ T.crownN++; pts += CROWN_P; save.stats.crownPts = (save.stats.crownPts || 0) + CROWN_P; if(T.crownN >= 21) grant('crownKing'); } else crownDrop(); }
  if(n.chime && k === 'p'){ const back = hitLog.slice(-CHIME_BACK), np = back.filter(h => h[2] === 'p').length, b = np * CHIME_P; pts += b; save.stats.chimeNotes = (save.stats.chimeNotes || 0) + 1; save.stats.chimePts = (save.stats.chimePts || 0) + b; if(save.stats.chimeNotes >= 10) grant('chime10');
    const full = back.length >= CHIME_BACK && np >= CHIME_BACK; if(full){ save.stats.chimeFull = (save.stats.chimeFull || 0) + 1; grant('chimeFull'); } pops.push({s:'🎐 풍경! 완벽 ' + np + '/' + back.length + ' · +' + b + (full ? ' 맑은 울림!' : ''), t:.8, max:.8}); fx.push({ring:true, x, y, t:.4, max:.4, c:'#9FD8F0'}); }
  if(n.feather && k === 'p'){ const lf = life, b = featherPts(lf); pts += b; save.stats.featherNotes = (save.stats.featherNotes || 0) + 1; save.stats.featherPts = (save.stats.featherPts || 0) + b; if(save.stats.featherNotes >= 10) grant('feather10'); if(lf <= 40 && b >= 3000) grant('featherBig'); pops.push({s:'🪶 깃털! 체력 ' + Math.round(lf) + ' · +' + b.toLocaleString(), t:.8, max:.8}); fx.push({ring:true, x, y, t:.4, max:.4, c:'#C9D8FF'}); }
  if(n.snow){ const b = snowHit(k); if(b > 0){ pts += b; save.stats.snowNotes = (save.stats.snowNotes || 0) + 1; save.stats.snowPts = (save.stats.snowPts || 0) + b; save.stats.snowBest = Math.max(save.stats.snowBest || 0, T.snowN); if(save.stats.snowNotes >= 10) grant('snow10'); if(T.snowN >= 4) grant('snowBig'); pops.push({s:'⛄ 눈덩이 ' + T.snowN + '단! +' + b.toLocaleString(), t:.8, max:.8}); fx.push({ring:true, x, y, t:.4, max:.4, c:'#BFD9F2'}); } else pops.push({s:'⛄ 눈덩이가 부서졌어요', t:.6, max:.6}); }
  if(n.torch && k === 'p'){ const b = torchPts(); pts += b; save.stats.torchNotes = (save.stats.torchNotes || 0) + 1; save.stats.torchPts = (save.stats.torchPts || 0) + b; if(save.stats.torchNotes >= 10) grant('torch10'); if(b >= TORCH_MAX) grant('torchHot'); pops.push({s:'🔥 횃불 콤보 ' + combo + ' · +' + b.toLocaleString(), t:.7, max:.7}); }
  if(n.stacc && k === 'p'){ if(T.stq) staccDone(); T.stq = {lane:n.lane, at:songNow()}; }
  if(n.bench && k === 'p'){ const [b] = benchPts(n); pts += b; save.stats.benchNotes = (save.stats.benchNotes || 0) + 1; save.stats.benchPts = (save.stats.benchPts || 0) + b; if(save.stats.benchNotes >= 10) grant('bench10'); if(b >= BEN_MAX) grant('benchLong'); pops.push({s:`🪑 쉼터 +${b}`, t:.7, max:.7}); }
  if(n.dew && k === 'p'){ const b = dewPts(n); pts += b; save.stats.dewNotes = (save.stats.dewNotes || 0) + 1; save.stats.dewPts = (save.stats.dewPts || 0) + b; if(save.stats.dewNotes >= 10) grant('dew10'); if(b >= DEW_TOP) grant('dewTop'); pops.push({s:`💧 이슬 +${b}`, t:.7, max:.7}); }
  if(n.tenuto && k === 'p'){ if(T.tnq) tenDone(); T.tnq = {lane:n.lane, at:songNow()}; }
  if(n.hare && k === 'p'){ const b = harePts(dt); pts += b; save.stats.hareNotes = (save.stats.hareNotes || 0) + 1; save.stats.harePts = (save.stats.harePts || 0) + b; if(save.stats.hareNotes >= 10) grant('hare10'); if(b >= 1400) grant('hareTop'); pops.push({s:`🐇 ${dt >= 0 ? '+' : ''}${Math.round((dt || 0) * 1000)}ms · +${b}`, t:.7, max:.7}); }
  if(n.turtle && k === 'p'){ const b = turtlePts(dt); pts += b; save.stats.turtleNotes = (save.stats.turtleNotes || 0) + 1; save.stats.turtlePts = (save.stats.turtlePts || 0) + b; if(save.stats.turtleNotes >= 10) grant('turtle10'); if(b >= 1400) grant('turtleTop'); pops.push({s:`🐢 ${dt >= 0 ? '+' : ''}${Math.round((dt || 0) * 1000)}ms · +${b}`, t:.7, max:.7}); }
  if(n.shower && k === 'p'){ const c = showerN(n), b = showerPts(n); pts += b; save.stats.showerNotes = (save.stats.showerNotes || 0) + 1; save.stats.showerPts = (save.stats.showerPts || 0) + b; if(save.stats.showerNotes >= 10) grant('shower10'); if(b >= SHW_TOP) grant('showerTop'); pops.push({s:c ? `🌧️ 2초 안에 ${c}개 맞힘 · +${b}` : `🌧️ 소나기 · +${b}`, t:.7, max:.7}); }
  if(n.swing && k === 'p'){ const c = swingN(n), b = swingPts(n); pts += b; save.stats.swingNotes = (save.stats.swingNotes || 0) + 1; save.stats.swingPts = (save.stats.swingPts || 0) + b; if(save.stats.swingNotes >= 10) grant('swing10'); if(b >= SWING_TOP) grant('swingTop'); pops.push({s:c ? `🎠 줄 번갈아 ${c}개 이어 옴 · +${b}` : `🎠 그네 · +${b}`, t:.7, max:.7}); }
  if(n.decade && k === 'p'){ const d = decadeD(), b = decadePts(); pts += b; save.stats.decadeNotes = (save.stats.decadeNotes || 0) + 1; save.stats.decadePts = (save.stats.decadePts || 0) + b; if(save.stats.decadeNotes >= 10) grant('decade10'); if(b >= DEC_TOP) grant('decadeTop'); pops.push({s:d ? `🔟 콤보 ${combo} · 10의 배수까지 ${d}칸 · +${b}` : `🔟 콤보 ${combo} 딱! · +${b}`, t:.7, max:.7}); }
  if(n.nest && k === 'p'){ const c = nestN(n), b = nestPts(n); pts += b; save.stats.nestNotes = (save.stats.nestNotes || 0) + 1; save.stats.nestPts = (save.stats.nestPts || 0) + b; if(save.stats.nestNotes >= 10) grant('nest10'); if(b >= NEST_TOP) grant('nestTop'); pops.push({s:c ? `🪺 같은 줄 ${c}개 이어 옴 · +${b}` : `🪺 둥지 · +${b}`, t:.7, max:.7}); }
  if(n.tumble && k === 'p'){ const j = tumbleN(), b = tumblePts(); pts += b; save.stats.tumbleNotes = (save.stats.tumbleNotes || 0) + 1; save.stats.tumblePts = (save.stats.tumblePts || 0) + b; if(save.stats.tumbleNotes >= 10) grant('tumble10'); if(b >= TUM_TOP) grant('tumbleTop'); pops.push({s:j ? `🪆 ${j}칸 전 실수에서 일어섬 · +${b}` : `🪆 오뚝이 · +${b}`, t:.7, max:.7}); }
  if(n.breeze && k === 'p'){ const st = breezeN(), b = breezePts(); pts += b; save.stats.breezeNotes = (save.stats.breezeNotes || 0) + 1; save.stats.breezePts = (save.stats.breezePts || 0) + b; if(save.stats.breezeNotes >= 10) grant('breeze10'); if(b >= BRZ_TOP) grant('breezeTop'); pops.push({s:`🌬️ 순풍 ${st}번 이어짐 · +${b}`, t:.7, max:.7}); }
  if(n.pend && k === 'p'){ const st = pendN(), b = pendPts(); pts += b; save.stats.pendNotes = (save.stats.pendNotes || 0) + 1; save.stats.pendPts = (save.stats.pendPts || 0) + b; if(save.stats.pendNotes >= 10) grant('pend10'); if(b >= PEND_TOP) grant('pendTop'); pops.push({s:`🕰️ 진자 ${st}번 흔들림 · +${b}`, t:.7, max:.7}); }
  if(n.ladder && k === 'p'){ const st = ladderN(), b = ladderPts(); pts += b; save.stats.ladderNotes = (save.stats.ladderNotes || 0) + 1; save.stats.ladderPts = (save.stats.ladderPts || 0) + b; if(save.stats.ladderNotes >= 10) grant('ladder10'); if(b >= LAD_TOP) grant('ladderTop'); pops.push({s:`🪜 사다리 ${st}칸 · +${b}`, t:.7, max:.7}); }
  if(n.icicle && k === 'p'){ const b = icePts(); pts += b; save.stats.iceNotes = (save.stats.iceNotes || 0) + 1; save.stats.icePts = (save.stats.icePts || 0) + b; if(save.stats.iceNotes >= 10) grant('ice10'); if(b >= ICE_TOP) grant('iceTop'); pops.push({s:`🧊 고드름 ${T.pPrev || 0}겹 · +${b}`, t:.9, max:.9}); }
  if(n.calm && k === 'p'){ const b = calmPts(); pts += b; save.stats.calmNotes = (save.stats.calmNotes || 0) + 1; save.stats.calmPts = (save.stats.calmPts || 0) + b; if(save.stats.calmNotes >= 10) grant('calm10'); if(b >= CALM_P) grant('calmPure'); pops.push({s:(b >= CALM_P ? '💧 고요해요! 헛손질 0 · +' : '💧 고요 음표 · 헛손질 ' + (T.emptyN || 0) + '번 · +') + b, t:.9, max:.9}); }
  if(n.bamboo && k === 'p'){ const sd = bambooSd(), b = bambooPts(); pts += b; save.stats.bambooNotes = (save.stats.bambooNotes || 0) + 1; save.stats.bambooPts = (save.stats.bambooPts || 0) + b; if(save.stats.bambooNotes >= 10) grant('bamboo10'); if(b >= BAMBOO_STRAIGHT) grant('bambooStraight'); pops.push({s:(b >= BAMBOO_STRAIGHT ? '🎋 곧게 뻗었어요! · +' : '🎋 대나무 ' + (sd === null ? '마디 부족' : '흔들림 ' + Math.round(sd * 1000) + 'ms') + ' · +') + b, t:1, max:1}); }
  if(n.sunrise && k === 'p'){ const b = sunPts(n); pts += b; save.stats.sunriseNotes = (save.stats.sunriseNotes || 0) + 1; save.stats.sunrisePts = (save.stats.sunrisePts || 0) + b; if(save.stats.sunriseNotes >= 10) grant('sunrise10'); if(b >= SUN_NOON) grant('sunriseNoon'); pops.push({s:(b >= SUN_NOON ? '🌅 해가 높이 떴어요! · +' : '🌅 해돋이 ' + Math.round(b / SUN_P * 100) + '% · +') + b, t:1, max:1}); }
  if(n.mirror && k === 'p'){ const b = mirrorPts(dt), md = mirrorDiff(dt); pts += b; save.stats.mirrorNotes = (save.stats.mirrorNotes || 0) + 1; save.stats.mirrorPts = (save.stats.mirrorPts || 0) + b; if(save.stats.mirrorNotes >= 10) grant('mirror10'); if(b >= MIRROR_TWIN) grant('mirrorTwin'); pops.push({s:(b >= MIRROR_TWIN ? '🪞 꼭 닮은 박자! · +' : md === null ? '🪞 거울 · 앞 음표를 놓쳤어요 · +' : `🪞 거울 차이 ${Math.round(md * 1000)}ms · +`) + b, t:1, max:1}); }
  if(n.pearl && k === 'p'){ const b = pearlPts(), pc = Math.round(pearlRate() * 100); pts += b; save.stats.pearlNotes = (save.stats.pearlNotes || 0) + 1; save.stats.pearlPts = (save.stats.pearlPts || 0) + b; if(save.stats.pearlNotes >= 10) grant('pearl10'); if(b >= PEARL_SHINE) grant('pearlShine'); pops.push({s:(b >= PEARL_SHINE ? '🦪 영롱한 진주! · +' : `🦪 진주 완벽 ${pc}% · +`) + b, t:1, max:1}); }
  if(n.compass && k === 'p'){ const b = compassPts(), ms = Math.round(compassMean() * 1000); pts += b; save.stats.compassNotes = (save.stats.compassNotes || 0) + 1; save.stats.compassPts = (save.stats.compassPts || 0) + b; if(save.stats.compassNotes >= 10) grant('compass10'); if(b >= COMPASS_TRUE) grant('compassTrue'); pops.push({s:(b >= COMPASS_TRUE ? '🧭 정북! · +' : `🧭 나침반 ${ms > 0 ? '늦은 쪽 ' : ms < 0 ? '이른 쪽 ' : ''}${Math.abs(ms)}ms · +`) + b, t:1, max:1}); }
  if(n.libra && k === 'p'){ const b = libraPts(); pts += b; save.stats.libraNotes = (save.stats.libraNotes || 0) + 1; save.stats.libraPts = (save.stats.libraPts || 0) + b; if(save.stats.libraNotes >= 10) grant('libra10'); if(b >= LIBRA_P) grant('libraEven'); pops.push({s:(b >= LIBRA_P ? '⚖️ 수평! · +' : '⚖️ 저울 · +') + b.toLocaleString() + ` (${T.lnN[0]}:${T.lnN[1]})`, t:.7, max:.7}); }
  if(n.lily && k === 'p'){ const b = lilyPts(); pts += b; save.stats.lilyNotes = (save.stats.lilyNotes || 0) + 1; save.stats.lilyPts = (save.stats.lilyPts || 0) + b; if(save.stats.lilyNotes >= 10) grant('lily10'); if(b >= LILY_P) grant('lilyPure'); pops.push({s:(b >= LILY_P ? '🌸 얼룩 없는 백합 · +' : '🌸 백합 · +') + b.toLocaleString(), t:.7, max:.7}); }
  if(n.needle && k === 'p'){ const b = needlePts(dt); pts += b; save.stats.needleNotes = (save.stats.needleNotes || 0) + 1; save.stats.needlePts = (save.stats.needlePts || 0) + b; if(save.stats.needleNotes >= 10) grant('needle10'); if(b >= 1400) grant('needleBull'); pops.push({s:'🪡 ' + Math.round(Math.abs(dt || 0) * 1000) + 'ms · +' + b.toLocaleString(), t:.7, max:.7}); }
  if(n.hop && k === 'p'){ const [b, sw] = hopPts(n); pts += b; save.stats.hopNotes = (save.stats.hopNotes || 0) + 1; save.stats.hopPts = (save.stats.hopPts || 0) + b; if(sw) save.stats.hopSwitch = (save.stats.hopSwitch || 0) + 1; if(save.stats.hopNotes >= 10) grant('hop10'); if((save.stats.hopSwitch || 0) >= 5) grant('hopLeap'); pops.push({s:(sw ? '🪨 징검다리 건넜어요 · +' : '🪨 같은 줄 · +') + b.toLocaleString(), t:.7, max:.7}); }
  if(n.sand && k === 'p'){ const [b, gap] = sandPts(n); pts += b; save.stats.sandNotes = (save.stats.sandNotes || 0) + 1; save.stats.sandPts = (save.stats.sandPts || 0) + b; if(save.stats.sandNotes >= 10) grant('sand10'); if(b >= SAND_MAX) grant('sandLong'); pops.push({s:'⏳ 모래시계 ' + gap.toFixed(1) + '초 · +' + b.toLocaleString(), t:.7, max:.7}); }
  if(n.kite && k === 'p'){ const b = kitePts(life); pts += b; save.stats.kiteNotes = (save.stats.kiteNotes || 0) + 1; save.stats.kitePts = (save.stats.kitePts || 0) + b; if(save.stats.kiteNotes >= 10) grant('kite10'); if(b >= KITE_P + (100 - KITE_LIFE) * KITE_K) grant('kiteHigh'); pops.push({s:(b > KITE_LOW ? '🪁 연이 높이 떴어요! +' : '🪁 바람이 약해요 · +') + b.toLocaleString(), t:.7, max:.7}); }
  if(n.clock && k === 'p'){ const [b, kk] = clockPts(n.t); pts += b; save.stats.clockNotes = (save.stats.clockNotes || 0) + 1; save.stats.clockPts = (save.stats.clockPts || 0) + b; if(save.stats.clockNotes >= 10) grant('clock10'); if(kk >= .9) grant('clockLate'); pops.push({s:'⏰ 시계! ' + Math.round(kk * 100) + '% · +' + b, t:.7, max:.7}); }
  if(n.gem && k === 'p'){ const b = GEM_P * (fever + 1); pts += b; save.stats.gemNotes = (save.stats.gemNotes || 0) + 1; save.stats.gemPts = (save.stats.gemPts || 0) + b; if(save.stats.gemNotes >= 10) grant('gem10'); if(fever >= 3) grant('gemFever'); pops.push({s:'💎 보석! 피버 ' + fever + '단계 · +' + b, t:.8, max:.8}); fx.push({ring:true, x, y, t:.4, max:.4, c:'#5AC8FA'}); }
  if(n.tuner && k === 'p'){ const [b, avg] = tunePts(); pts += b; save.stats.tunerNotes = (save.stats.tunerNotes || 0) + 1; save.stats.tunerPts = (save.stats.tunerPts || 0) + b; if(save.stats.tunerNotes >= 10) grant('tuner10'); if(avg <= 15) grant('tunerFine'); pops.push({s:'🎚 조율! 평균 ' + Math.round(avg) + 'ms · +' + b, t:.8, max:.8}); fx.push({ring:true, x, y, t:.4, max:.4, c:'#7FD6B4'}); }
  if(n.lantern && k === 'p'){ T.lanN = LAN_N; setWin(LAN_K); save.stats.lanternNotes = (save.stats.lanternNotes || 0) + 1; if(save.stats.lanternNotes >= 10) grant('lantern10'); pops.push({s:'🏮 등불! 다음 ' + LAN_N + '개 판정이 넉넉해요', t:.8, max:.8}); fx.push({ring:true, x:hitX(), y:laneY(n.lane), t:.45, max:.45, c:'#FF9F1C'}); }
  if(n.bull && k === 'p'){ const ex = Math.abs(dt || 0) <= WIN.p * BULL_IN; save.stats.bullNotes = (save.stats.bullNotes || 0) + 1; if(ex){ pts += BULL_PTS; T.bullE = (T.bullE || 0) + 1; save.stats.bullEyes = (save.stats.bullEyes || 0) + 1; if(save.stats.bullEyes >= 10) grant('bull10'); if(T.bullE >= 3) grant('bullSong'); pops.push({s:'🎯 정중앙! +' + BULL_PTS, t:.7, max:.7}); fx.push({ring:true, x:hitX(), y:laneY(n.lane), t:.4, max:.4, c:'#E0352B'}); } else { pts += BULL_NEAR; pops.push({s:'🎯 과녁 +' + BULL_NEAR + ' · 조금만 더 가운데', t:.6, max:.6}); } }
  if(n.crown && k === 'p'){ if(!(T.crownN > 0)){ T.crownN = 1; save.stats.crownNotes = (save.stats.crownNotes || 0) + 1; if(save.stats.crownNotes >= 10) grant('crown10'); pops.push({s:'👑 왕관! 완벽마다 +' + CROWN_P, t:.8, max:.8}); fx.push({ring:true, x:hitX(), y:laneY(n.lane), t:.4, max:.4, c:'#FFC233'}); } }
  else if(n.crown && T.crownN > 0) crownDrop();
  if(n.key && k === 'p'){ const lk = T.notes.find(o => o.lock && o.keyT === n.t && o.keyL === n.lane && !o.j); if(lk){ lk.armed = true; save.stats.keyNotes = (save.stats.keyNotes || 0) + 1; pops.push({s:'🔑 열쇠! 세 음표 뒤 자물쇠도 완벽으로', t:.8, max:.8}); fx.push({ring:true, x:hitX(), y:laneY(n.lane), t:.4, max:.4, c:'#E0A800'}); } }
  if(n.lock && n.armed && !n.opened){ if(k === 'p'){ n.opened = true; pts += KEY_PTS; save.stats.keyOpens = (save.stats.keyOpens || 0) + 1; grant('keyOpen1'); if(save.stats.keyOpens >= 10) grant('key10'); pops.push({s:'🔓 자물쇠가 열렸어요! +' + KEY_PTS.toLocaleString(), t:.9, max:.9}); for(let i = 0; i < 10; i++){ const a = Math.random() * TAU; fx.push({x:hitX(), y:laneY(n.lane), vx:Math.cos(a) * 180, vy:Math.sin(a) * 180, t:.5, max:.5, c:'#FFD23F'}); } } else pops.push({s:'자물쇠가 안 열렸어요', t:.6, max:.6}); }
  if(n.rose){ T.roseN = (T.roseN || 0) + 1; if(k === 'p'){ pts += ROSE_P; T.roseP = (T.roseP || 0) + 1; save.stats.roseP = (save.stats.roseP || 0) + 1; if(save.stats.roseP >= 15) grant('rose15'); pops.push({s:'장미! +' + ROSE_P, t:.6, max:.6}); for(let i = 0; i < 8; i++){ const a = i / 8 * Math.PI * 2; fx.push({x:hitX(), y:laneY(n.lane) - 40, vx:Math.cos(a) * 110, vy:Math.sin(a) * 110 - 40, t:.6, max:.6, c:i % 2 ? '#FF4F7B' : '#FF9DB5', r:3}); } }
    else { life = Math.max(1, life - ROSE_THORN); save.stats.rosePricks = (save.stats.rosePricks || 0) + 1; pops.push({s:'가시에 찔렸어요 · 체력 -' + ROSE_THORN, t:.7, max:.7}); } }
  if(n.seed && k === 'p'){ T.seedN = 1; save.stats.seedNotes = (save.stats.seedNotes || 0) + 1; if(save.stats.seedNotes >= 10) grant('seed10'); pops.push({s:'씨앗! 완벽 ' + SEED_N + '번 더 이으면 꽃이 펴요', t:.8, max:.8}); fx.push({ring:true, x:hitX(), y:laneY(n.lane), t:.4, max:.4, c:'#34C759'}); }
  if(n.blaze && k === 'p'){ T.blazeN = BLAZE_N; T.blazeBad = false; save.stats.blazeNotes = (save.stats.blazeNotes || 0) + 1; if(save.stats.blazeNotes >= 10) grant('blaze10'); pops.push({s:'불꽃! 다음 ' + BLAZE_N + '번 점수 ×2', t:.7, max:.7}); fx.push({ring:true, x, y, t:.4, max:.4, c:'#FF7A1A'}); }
  if(n.magnet && k !== 'o'){ T.magN = MAG_N; save.stats.magnetNotes = (save.stats.magnetNotes || 0) + 1; if(save.stats.magnetNotes >= 10) grant('magnetNote10'); pops.push({s:'자석 준비 ×' + MAG_N, t:.7, max:.7}); fx.push({ring:true, x, y, t:.4, max:.4, c:'#FF3B30'}); }
  if(n.shield && k !== 'o'){ if(!T.shield){ T.shield = 1; pops.push({s:'방패 준비!', t:.7, max:.7}); fx.push({ring:true, x, y, t:.4, max:.4, c:'#3AA0FF'}); } save.stats.shieldNotes = (save.stats.shieldNotes || 0) + 1; }
  if(n.accent && k === 'p'){ pts += 200; save.stats.accents = (save.stats.accents || 0) + 1; if(save.stats.accents >= 30) grant('accent30'); T.accN = (T.accN || 0) + 1; if(T.accN >= 10) grant('accent10'); pops.push({s:'강세! +200', t:.5, max:.5}); fx.push({ring:true, x, y, t:.32, max:.32, c:'#FF6B3D'}); }
  if(n.gold && k === 'p'){ goldC++; save.stats.goldP = (save.stats.goldP || 0) + 1; if(save.stats.goldP >= 30) grant('gold30'); pops.push({s:'금화 +1', t:.6, max:.6}); for(let i = 0; i < 8; i++){ const a = -Math.PI * (.2 + Math.random() * .6), v = 160 + Math.random() * 160; fx.push({x, y:y - 46, vx:Math.cos(a) * v, vy:Math.sin(a) * v, t:.7, max:.7, c:i % 2 ? '#FFD23F' : '#FFF3B0', r:3}); } }
  else if(n.gold && !n.goldLost){ n.goldLost = true; }
  if(n.gbar){ const gb = n.gbar; if(k === 'p'){ pts += Math.round(300 * (1 + Math.min(combo, 200) / 100)); gb.p++; save.stats.goldBarP = (save.stats.goldBarP || 0) + 1; fx.push({ring:true, x, y, t:.3, max:.3, c:'#FFD23F'}); } else gb.miss = true;
    if(!gb.miss && gb.p >= gb.n && !gb.done){ gb.done = true; const bonus = 2000; pts += bonus; save.stats.goldBars = (save.stats.goldBars || 0) + 1; if(save.stats.goldBars >= 10) grant('goldBar10'); pops.push({s:`황금 마디 완벽! +${bonus.toLocaleString()}`, t:1.1, max:1.1, big:true}); ripples.push({t:.7, max:.7, big:true}); sfx('fever'); } }
  if(n.heart && k !== 'o' && !n.healed){ n.healed = true; const was = life; life = Math.min(100, life + 18); heartC++; save.stats.hearts = (save.stats.hearts || 0) + 1; if(save.stats.hearts >= 25) grant('heart25'); if(was < 30){ save.stats.heartSaves = (save.stats.heartSaves || 0) + 1; grant('heartSave'); }
    pops.push({s:was < 100 ? `체력 +${Math.round(life - was)}` : '하트!', t:.7, max:.7}); fx.push({ring:true, x, y:(n.lane === 0 ? laneY(1) - 70 : y - 40), t:.4, max:.4, c:'#FF6B8A'}); for(let i = 0; i < 9; i++){ const a = -Math.PI * (.15 + Math.random() * .7), v = 120 + Math.random() * 150; fx.push({x, y:y - 46, vx:Math.cos(a) * v, vy:Math.sin(a) * v, t:.75, max:.75, c:i % 2 ? '#FF6B8A' : '#FFD0DA', r:3}); } }
  if(n.snail && k === 'p'){ save.stats.snailP = (save.stats.snailP || 0) + 1; if(save.stats.snailP >= 20) grant('snail20'); T.snailN = (T.snailN || 0) + 1; if(T.snailN >= 6) grant('snail6'); pops.push({s:'달팽이 명중!', t:.6, max:.6}); }
  if(n.comet && k === 'p'){ save.stats.cometP = (save.stats.cometP || 0) + 1; if(save.stats.cometP >= 20) grant('comet20'); pops.push({s:'혜성 명중!', t:.6, max:.6}); for(let i = 0; i < 10; i++){ const a = Math.random() * TAU; fx.push({x, y, vx:Math.cos(a) * 200, vy:Math.sin(a) * 200, t:.5, max:.5, c:i % 2 ? '#82C8FF' : '#FFFFFF', r:2.5}); } }
  if(n.ghost && k === 'p'){ save.stats.ghostP = (save.stats.ghostP || 0) + 1; if(save.stats.ghostP >= 50) grant('ghost50'); for(let i = 0; i < 6; i++){ const a = Math.random() * TAU; fx.push({x, y, vx:Math.cos(a) * 160, vy:Math.sin(a) * 160, t:.6, max:.6, c:'#9DB0FF', r:3}); } }
  for(let i = 0; i < (k === 'p' ? 14 : 8); i++){ const a = Math.random() * TAU, s = 80 + Math.random() * 220; fx.push({x, y, vx:Math.cos(a) * s, vy:Math.sin(a) * s - 60, t:.5, max:.5, c:n.lane ? '#FF9F1C' : cur.stage.acc, r:2 + Math.random() * 3}); }
  fx.push({ring:true, x, y, t:.3, max:.3, c:k === 'p' ? cur.stage.acc : '#9A9DA5'});
  if(k !== 'o') fx.push({star:true, x, y, t:.22, max:.22, c:n.lane ? '#FFB547' : cur.stage.acc, s:k === 'p' ? 1 : .7, rot:Math.random()});
  if(n.lane === 0){ // 상자가 조각나 흩어져요
    for(let i = 0; i < 7; i++){ const a = -Math.PI * (.15 + Math.random() * .7), s2 = 160 + Math.random() * 260; fx.push({shard:true, x:x + (Math.random() - .5) * 20, y:groundY() - 22 + (Math.random() - .5) * 26, vx:Math.cos(a) * s2 + 120, vy:Math.sin(a) * s2, t:.6, max:.6, c:i % 3 ? cur.stage.acc : '#FFFFFF', r:5 + Math.random() * 6, rot:Math.random() * 6, vr:(Math.random() - .5) * 18}); }
  } else { // 풍선이 터지며 색종이
    for(let i = 0; i < 10; i++){ const a = Math.random() * TAU, s2 = 120 + Math.random() * 220; fx.push({conf:true, x, y, vx:Math.cos(a) * s2, vy:Math.sin(a) * s2 - 80, t:.8, max:.8, c:['#FF9F1C', '#FFD27A', '#FF6B8B', cur.stage.acc, '#FFFFFF'][i % 5], rot:Math.random() * 6, vr:(Math.random() - .5) * 20}); }
  }
  const lv = combo >= 100 ? 3 : combo >= 60 ? 2 : combo >= 30 ? 1 : 0;
  if(lv > fever && mode !== 'tempo'){ fever = lv; grant('fev1'); if(lv >= 3){ grant('fev3'); if(cur && cur.song && cur.song.boss) grant('fevBoss'); } sfx('fever'); pops.push({s:['', '피버!', '피버 ×2', '피버 ×3'][lv], t:1.1, max:1.1, big:true}); shake = Math.max(shake, .25); ripples.push({t:.8, max:.8, big:true}); }
  if(combo > 0 && combo % 25 === 0 && mode !== 'tempo'){ if(lv <= fever) sfx('combo'); if(!modOn('quiet')){ pops.push({s:combo + ' 콤보!', t:.9, max:.9}); ripples.push({t:.6, max:.6}); } }
  if(modOn('quiet') && mode !== 'tempo') save.stats.quietHits = (save.stats.quietHits || 0) + 1; else texts.push({x, y:y - 46, s:LABEL[k] + (k !== 'p' && mode !== 'tempo' ? (dt < 0 ? ' · 빨라요' : ' · 늦어요') : ''), t:.55, c:k === 'p' ? cur.stage.acc : k === 'g' ? '#248A3D' : '#9A5800'});
  if(combo === 100) grant('c100'); if(combo === 300) grant('c300');
}
function restHit(rs){
  combo = 0; missFlash = .3; if(fever) pops.push({s:'피버 끝', t:.6, max:.6, dim:true}); fever = 0;
  life -= (cur.diff === 2 ? 6 : 4) * (1 - save.perk.shoe * .12);
  if(learner() && life < 12) life = 12;
  sfx('miss'); vib(30); shake = Math.max(shake, .15);
  texts.push({x:hitX(), y:laneY(rs.lane) - 46, s:'쉼표예요!', t:.7, c:'#E0352B'});
  if(life <= 0 && mode !== 'tempo'){ life = 0; end(false); }
}
function restPass(rs){
  pts += 50; texts.push({x:hitX(), y:laneY(rs.lane) - 40, s:'쉿, 참았어요', t:.6, c:'#6E7380'});
  save.stats.rests = (save.stats.rests || 0) + 1;
  for(let i = 0; i < 6; i++){ const a = Math.random() * TAU; fx.push({x:hitX(), y:laneY(rs.lane), vx:Math.cos(a) * 60, vy:Math.sin(a) * 60 - 30, t:.4, max:.4, c:'rgba(160,165,175,.9)', r:2 + Math.random() * 2}); }
}
function miss(n, isTail){
  if(modOn('rattle') && !isTail) T.rtlN = RTL_N;
  if(!isTail && !n.lantern) lanTick();
  if(cur.song.boss && !bossBroken && bossHp > 0) bossHp = Math.min(1, bossHp + .5 / Math.max(1, T.notes.length));
  if(!isTail) hitLog.push([n.t, null, 'm']);
  if(!isTail && modOn('splat') && state === 'play'){ splatAdd(n); pops.push({s:'🖤 먹물이 튀었어요', t:.5, max:.5}); }
  if(!isTail && modOn('scar') && state === 'play'){ T.scarN = (T.scarN || 0) + 1; save.stats.scarMarks = (save.stats.scarMarks || 0) + 1; pops.push({s:`🩹 흉터 · 최대 체력 ${scarMax()}`, t:.7, max:.7}); }
  if(!isTail && n.snow && T.snowN > 0){ T.snowN = 0; pops.push({s:'⛄ 눈덩이가 부서졌어요', t:.6, max:.6}); }
  if(n.gbar) n.gbar.miss = true;
  if(T.seedN > 0) seedWither();
  if(T.crownN > 0) crownDrop();
  if(T.shield && !isTail && !modOn('one')){ T.shield = 0; counts.m++; judged++; save.stats.shieldSaves = (save.stats.shieldSaves || 0) + 1; if(save.stats.shieldSaves >= 10) grant('shield10'); if(combo >= 50) grant('shieldBig'); sfx('miss'); texts.push({x:hitX(), y:laneY(n.lane) - 46, s:'방패가 막았어요', t:.7, c:'#3AA0FF'}); fx.push({ring:true, x:hitX(), y:laneY(n.lane), t:.45, max:.45, c:'#3AA0FF'}); return; }
  T.pStreak = 0; counts.m++; judged++; combo = 0; missFlash = .35; if(fever) pops.push({s:'피버 끝', t:.6, max:.6, dim:true}); fever = 0;
  const shoe = 1 - save.perk.shoe * .12;
  const base = mode === 'tempo' ? 0 : isTail ? 5 : cur.diff === 0 ? 6 : cur.diff === 1 ? 9 : 11;
  life -= base * shoe * (mode === 'marathon' ? 1 + maraPressure(n) * .08 : 1) * (modOn('glass') ? GLASS_K : 1);
  if(learner() && life < 12){ life = 12; if(!cur.learnTold){ cur.learnTold = true; pops.push({s:'연습 판이라 실패하지 않아요', t:1.6, max:1.6, dim:true}); } }
  sfx('miss'); vib(30);
  texts.push({x:hitX(), y:laneY(n.lane) - 46, s:'놓침', t:.55, c:'#E0352B'});
  if(modOn('one') && !learner() && life > 0){ life = 0; pops.push({s:'한 번에 끝 · 놓쳤어요', t:1.2, max:1.2}); }
  if(life <= 0 && mode !== 'tempo'){ life = 0; end(false); }
}
/* 마라톤: 템포가 끝까지 오른 뒤에는 '압박'이 쌓여 놓칠 때 더 아프고 회복이 줄어요 */
function maraChunk(beat){ return Math.max(0, Math.floor((beat / 4 - 2) / 8)); }
function maraPressure(n){ return Math.max(0, maraChunk(n.beat) - 18); }
// 처음 두 판: 실패 없음 + 누를 때 알려 주기
function learner(){ return mode === 'practice' || ((save.stats.plays || 0) < 2 && mode === 'song'); }
function cueK(l){
  if(!T || state !== 'play' || (save.stats.plays || 0) >= 3) return 0;
  const now = songNow();
  for(let i = T.ni; i < T.notes.length; i++){ const n = T.notes[i]; if(n.t - now > .7) break; if(n.lane !== l || n.j) continue; const d = n.t - now; if(d < -.12) continue; return d < .09 ? 1 : 1 - d / .7 * .8; }
  return 0;
}
const DRIFT_A = .09, DRIFT_P = 6; // 흔들 판정선: 화면 폭 9%(최대 80px)만큼 6초 주기로 앞뒤로
function hitX(){ const b = Math.max(90, Math.min(W * .24, 260)); return state === 'play' && modOn('drift') ? b + Math.min(80, W * DRIFT_A) * Math.sin(performance.now() / 1000 * TAU / DRIFT_P) : b; }
const IS_TOUCH = matchMedia('(pointer:coarse)').matches;
function groundY(){ if(state === 'menu' && H > W * 1.15) return Math.round(H * .4); return Math.round(H * (H > W * 1.15 ? .6 : .7)); }
function laneY(l){ return l ? groundY() - Math.min(150, H * .17) : groundY() - 26; }

function update(dt){
  if(state !== 'play') return;
  const now = songNow();
  if(T.tnq && now - T.tnq.at >= TEN_FULL) tenDone();
  // 음악 예약
  if(useAudio){ const lim = actx.currentTime + .18 - startAt; while(T.ei < T.events.length && T.events[T.ei].t < lim){ const e = T.events[T.ei++]; if(e.t + startAt >= actx.currentTime - .02) playEvent(e, Math.max(actx.currentTime, e.t + startAt)); } }
  else while(T.ei < T.events.length && T.events[T.ei].t < now) T.ei++;
  if(T.endless && T.bars * 4 - timeBeat(T, Math.max(0, now)) < 24) extendMarathon(T);
  if(modOn('half') && life > HALF_MAX) life = HALF_MAX;
  if(modOn('candle') && state === 'play' && life > candleMax()) life = candleMax();
  if(modOn('sprout') && state === 'play' && life > sproutMax()) life = sproutMax();
  if(modOn('scar') && state === 'play' && life > scarMax()) life = scarMax();
  if(modOn('drain') && now > 0 && life > DRAIN_MIN){ life = Math.max(DRAIN_MIN, life - DRAIN_R * dt); }
  // 자동 연주 (점검용)
  if(auto) for(let i = T.ni; i < T.notes.length; i++){ const n = T.notes[i]; if(n.t > now) break; if(!n.j){ pressed[n.lane] = false; press(n.lane); } }
  // 놓친 것, 길게 누르기
  for(let i = T.ni; i < T.notes.length; i++){
    const n = T.notes[i]; if(n.t - now > WIN.o) break;
    if(!n.j && now - n.t > WIN.o){ n.j = 'm'; if(n.chain) chainBreak(n.chain); miss(n); if(n.len){ n.tailDone = true; miss(n, true); } if(state !== 'play') return; }
    if(n.holding && n.roll){ // 연타: 떼도 괜찮아요. 끝날 때 두드린 수로 판정
      if(now >= n.tl){ n.holding = false; n.tailDone = true; const ok = n.rollN >= n.rollNeed; hit({...n}, ok ? 'p' : 'g', 0);
        if(ok){ pts += 500; save.stats.rolls = (save.stats.rolls || 0) + 1; if(save.stats.rolls >= 15) grant('roll15'); if(n.rollN >= n.rollNeed * 2) grant('rollMad'); if(n.trill){ save.stats.trills = (save.stats.trills || 0) + 1; if(save.stats.trills >= 10) grant('trill10'); } pops.push({s:`${n.trill ? '트릴' : '연타'} ${n.rollN}번 · +500`, t:.9, max:.9}); }
        else pops.push({s:`연타 ${n.rollN}/${n.rollNeed}`, t:.7, max:.7}); }
      continue; }
    if(n.holding && n.rel){ // 떼기 음표: 끝 박자 ±REL_WIN 안에 떼면 완벽 떼기, 너무 일찍 떼면 놓침, 끝까지 붙들면 좋아요
      let held = pressed[n.lane]; if(auto){ held = now < n.tl; pressed[n.lane] = held; }
      if(!held){ n.holding = false; n.tailDone = true;
        if(now < n.tl - REL_WIN){ miss(n, true); if(state !== 'play') return; }
        else { hit({...n, beat:n.beat}, 'p', 0); pts += 300; save.stats.releases = (save.stats.releases || 0) + 1; if(save.stats.releases >= 20) grant('release20'); T.relN = (T.relN || 0) + 1; if(T.relN >= 8) grant('release8'); pops.push({s:'깔끔한 떼기! +300', t:.7, max:.7}); fx.push({ring:true, x:hitX(), y:laneY(n.lane), t:.35, max:.35, c:'#34C759'}); } }
      else if(now >= n.tl + REL_WIN){ n.holding = false; n.tailDone = true; hit({...n}, 'g', 0); pops.push({s:'조금 늦게 뗐어요', t:.6, max:.6}); }
      continue; }
    if(n.holding){
      const cl = n.gliss && now >= n.gt ? n.glane : n.lane, held = pressed[cl] || (n.gliss && now >= n.gt && now < n.gt + GLISS_GRACE && pressed[n.lane]) || (n.gliss && now < n.gt && now > n.gt - GLISS_GRACE && pressed[n.glane]);
      if(auto){ pressed[n.lane] = cl === n.lane; pressed[n.glane ?? 1 - n.lane] = n.gliss && cl !== n.lane; }
      if(now >= n.tl){ n.holding = false; n.tailDone = true; hit({...n, beat:n.beat}, 'p', 0); if(auto){ pressed[0] = pressed[1] = false; }
        if(n.gliss){ pts += 300; save.stats.glisses = (save.stats.glisses || 0) + 1; if(save.stats.glisses >= 10) grant('gliss10'); pops.push({s:'글리산도! +300', t:.7, max:.7}); fx.push({ring:true, x:hitX(), y:laneY(n.glane), t:.35, max:.35, c:'#00A6D6'}); } }
      else if(!held && now < n.tl - .12){ n.holding = false; n.tailDone = true; miss(n, true); if(state !== 'play') return; }
      else if(!held){ n.holding = false; n.tailDone = true; hit({...n}, 'g', 0); }
    }
  }
  while(T.ri < T.rests.length && now - T.rests[T.ri].t > WIN.g){ const rs = T.rests[T.ri++]; if(!rs.done){ rs.done = 'ok'; restPass(rs); } }
  for(let i = T.ni; i < T.notes.length; i++){ const n = T.notes[i]; if(n.t - now > 3) break; if(n.flip && !n.flipped && n.t - now < flipLead(n)){ n.flipped = true; sfx('flip', n.lane); const x = hitX() + flowDt(n.t - now) * speedPx(); for(let k = 0; k < 8; k++){ const a = Math.random() * TAU; fx.push({x, y:(laneY(0) + laneY(1)) / 2, vx:Math.cos(a) * 120, vy:Math.sin(a) * 120, t:.35, max:.35, c:'#B79BFF', r:2 + Math.random() * 3}); } } }
  while(T.ni < T.notes.length && T.notes[T.ni].j && (!T.notes[T.ni].len || T.notes[T.ni].tailDone)) T.ni++;
  // 박자 변화 알림
  if(T.shiftAt && !T.shiftWarned && now > T.shiftAt - beatTime(T, 4) + beatTime(T, 0) - 2){ T.shiftWarned = true; toast('박자가 빨라져요', true); pops.push({s:'경고! 박자가 빨라져요', t:1.4, max:1.4, warn:true}); }
  if(T.shiftAt && !T.shiftHit && now >= T.shiftAt){ T.shiftHit = true; shake = Math.max(shake, .6); ripples.push({t:1, max:1, big:true}); pops.push({s:'BPM ' + cur.song.bpm + ' → ' + cur.song.shift, t:1.6, max:1.6, big:true}); bossRage = 1; }
  const bi = Math.floor(timeBeat(T, Math.max(0, now)));
  if(bi !== lastBeatInt){ lastBeatInt = bi; if(mode === 'marathon'){ const bpm = bpmAt(T, bi); const pr = Math.max(0, maraChunk(bi) - 18); $('hDiff').textContent = 'BPM ' + bpm + (pr ? ' · 압박 ' + pr : ''); if(pr === 1 && !T.prToast){ T.prToast = 1; toast('최고 템포예요. 이제부터 압박이 쌓여요', true); } } }
  if(!T.endless && now > T.end) end(true);
  if(hop > 0 && hop - dt * 4.5 <= 0){ land = 1; for(let i = 0; i < 6; i++) fx.push({x:hitX() - 10 + Math.random() * 20, y:groundY() - 2, vx:(i < 3 ? -1 : 1) * (40 + Math.random() * 60), vy:-20 - Math.random() * 30, t:.35, max:.35, r:3 + Math.random() * 3, c:'rgba(255,255,255,.75)'}); }
  land = Math.max(0, land - dt * 6);
  hop = Math.max(0, hop - dt * 4.5); swing = Math.max(0, swing - dt * 5); flash[0] = Math.max(0, flash[0] - dt * 5); flash[1] = Math.max(0, flash[1] - dt * 5);
  missFlash = Math.max(0, missFlash - dt); bossHitT = Math.max(0, bossHitT - dt); shake = Math.max(0, shake - dt * 3);
  updateHud();
}
let hudT = 0;
function updateHud(){
  if(!T) return; const now = songNow();
  $('hScore').textContent = (mode === 'tempo' ? tempoAcc().toFixed(1) + '%' : (mode === 'marathon' ? pts : currentScore()).toLocaleString());
  $('hLife').style.width = life + '%'; { const cap = Math.min(state === 'play' && modOn('candle') ? candleMax() : 100, state === 'play' && modOn('sprout') ? sproutMax() : 100, state === 'play' && modOn('scar') ? scarMax() : 100); $('hLife').parentElement.style.backgroundImage = cap < 100 ? `linear-gradient(90deg, transparent ${cap}%, rgba(184,110,0,.28) ${cap}%)` : ''; } $('hLife').parentElement.classList.toggle('low', life < 30);
  $('hProg').style.width = (T.endless ? 100 : clamp(now / T.end * 100, 0, 100)) + '%';
  $('vig').style.opacity = clamp(missFlash * 2, 0, 1) * .8 + (life < 25 && mode !== 'tempo' ? .35 : 0);
}
function totalJudge(){ return T.heads + T.holds; }
// 최고 기록 페이스: 마디마다 점수를 남겨 두고, 다음 판에서 같은 마디의 내 최고 기록과 겨뤄요
let paceRec = [], paceBest = null, paceShow = 0;
function paceTick(beat, dt){
  if(mode !== 'song' || state !== 'play' || !totalJudge()) return; const bi = Math.floor(beat / 4); if(bi < 0) return;
  paceRec[bi] = Math.round(currentScore() / 100) * 100;
  if(paceBest){ let j = Math.min(bi, paceBest.length - 1); while(j > 0 && paceBest[j] == null) j--; const b = paceBest[j]; if(b != null){ const d = paceRec[bi] - b; paceShow += (d - paceShow) * Math.min(1, dt * 6); paceTick.on = true; } }
}
const MOD_CHIPS = [['mirror', '⇅ 거울 악보', 'rgba(175,82,222,.13)', 'rgba(175,82,222,.5)', '#8E3FC0'], ['hispeed', '≫ 빠른 흐름 ×1.5', 'rgba(255,149,0,.13)', 'rgba(255,149,0,.55)', '#C46A00'], ['one', '❶ 한 번에 끝 · 놓치면 실패', 'rgba(224,53,43,.12)', 'rgba(224,53,43,.5)', '#C0281F'], ['tight', '◎ 좁은 판정 ×0.7', 'rgba(0,150,136,.12)', 'rgba(0,150,136,.5)', '#00796B'], ['wave', '〰 울렁 흐름', 'rgba(47,128,237,.12)', 'rgba(47,128,237,.5)', '#1F5FB8'], ['mist', '🌅 걷히는 아침 안개', 'rgba(255,169,77,.13)', 'rgba(255,169,77,.55)', '#D9480F'], ['fog', '🌫️ 짙어지는 안개', 'rgba(134,142,150,.14)', 'rgba(134,142,150,.55)', '#495057'], ['drift', '↔ 흔들 판정선', 'rgba(52,199,89,.13)', 'rgba(52,199,89,.55)', '#1E8E3E'], ['shuffle', '⤨ 섞인 악보', 'rgba(255,45,85,.11)', 'rgba(255,45,85,.45)', '#C2185B'], ['gaps', '🔇 구멍 난 반주', 'rgba(90,100,120,.12)', 'rgba(90,100,120,.45)', '#4A5568'], ['blinds', '▤ 블라인드', 'rgba(52,120,90,.12)', 'rgba(52,120,90,.45)', '#2E7D5B'], ['strobe', '✺ 번쩍 조명', 'rgba(255,204,0,.14)', 'rgba(230,170,0,.55)', '#A67C00'], ['dim', '◐ 어두운 무대', 'rgba(40,44,70,.14)', 'rgba(40,44,70,.5)', '#2E3350'], ['bob', '〰 출렁 음표', 'rgba(0,179,164,.13)', 'rgba(0,179,164,.5)', '#00897D'], ['tiny', '• 작은 음표', 'rgba(255,45,85,.11)', 'rgba(255,45,85,.45)', '#D0204A'], ['pulse', '♥ 두근 흐름', 'rgba(255,99,71,.12)', 'rgba(255,99,71,.5)', '#C2410C'], ['quake', '≋ 쿵쿵 무대', 'rgba(140,100,60,.13)', 'rgba(140,100,60,.5)', '#7A5230'], ['dry', '◌ 목마른 달리기', 'rgba(47,111,159,.12)', 'rgba(47,111,159,.5)', '#2F6F9F'], ['glass', '◇ 유리 몸', 'rgba(90,200,250,.13)', 'rgba(90,200,250,.55)', '#1C8FC0'], ['tilt', '⟋ 기울어진 무대', 'rgba(52,199,89,.12)', 'rgba(52,199,89,.5)', '#1F8A3E'], ['drain', '⏳ 흘러내리는 체력', 'rgba(200,120,40,.12)', 'rgba(200,120,40,.5)', '#9A5A12'], ['brittle', '🧊 깨지는 콤보', 'rgba(90,200,250,.13)', 'rgba(90,200,250,.55)', '#1F7FA8'], ['clean', '✋ 헛손질 금지', 'rgba(255,149,0,.13)', 'rgba(255,149,0,.55)', '#C46A00'], ['sting', '🌵 따끔 판정', 'rgba(52,170,90,.12)', 'rgba(52,170,90,.5)', '#1F7A44'], ['shadow', '👥 그림자 악보', 'rgba(88,86,214,.12)', 'rgba(88,86,214,.5)', '#4B49B8'], ['half', '◐ 반쪽 체력', 'rgba(255,59,48,.1)', 'rgba(255,59,48,.45)', '#C4271C'], ['front', '⇤ 늦장 금지', 'rgba(52,199,89,.12)', 'rgba(52,199,89,.5)', '#1E8E3E'], ['quiet', '🤫 조용한 판정', 'rgba(142,142,147,.14)', 'rgba(142,142,147,.55)', '#5A5A60'], ['gray', '🎞 흑백 악보', 'rgba(60,60,67,.12)', 'rgba(60,60,67,.45)', '#3C3C43'], ['rush', '⇥ 서두름 금지', 'rgba(88,86,214,.12)', 'rgba(88,86,214,.5)', '#4B49B8'], ['lowstart', '▁ 바닥 출발', 'rgba(255,94,58,.12)', 'rgba(255,94,58,.5)', '#C2410C'], ['steel', '⛓ 강철 콤보', 'rgba(110,120,140,.14)', 'rgba(110,120,140,.55)', '#4A5568'], ['lowspeed', '≪ 느린 흐름 ×0.65', 'rgba(52,170,220,.13)', 'rgba(52,170,220,.55)', '#1F7FA8'], ['squeeze', '⊐⊏ 조여 오는 판정', 'rgba(88,86,214,.12)', 'rgba(88,86,214,.5)', '#4B49B8'], ['bare', '◌ 맨 무대', 'rgba(142,142,147,.13)', 'rgba(142,142,147,.5)', '#636366'], ['candle', '🕯 꺼져 가는 촛불', 'rgba(255,179,64,.14)', 'rgba(255,179,64,.55)', '#B86E00'], ['silent', '🤫 무음 무대', 'rgba(73,80,87,.12)', 'rgba(73,80,87,.45)', '#495057'], ['brake', '⏬ 브레이크 흐름', 'rgba(240,62,62,.12)', 'rgba(240,62,62,.45)', '#C92A2A'], ['scar', '🩹 흉터 무대', 'rgba(230,119,0,.12)', 'rgba(230,119,0,.45)', '#D9480F'], ['patch', '🏴‍☠️ 안대 무대', 'rgba(52,58,64,.1)', 'rgba(52,58,64,.45)', '#343A40'], ['cloud', '☁️ 구름 무대', 'rgba(116,192,252,.13)', 'rgba(116,192,252,.55)', '#1C7ED6'], ['decel', '🪂 점점 느리게', 'rgba(32,201,151,.13)', 'rgba(32,201,151,.55)', '#087F5B'], ['loosen', '🎚️ 풀려 가는 판정', 'rgba(250,176,5,.14)', 'rgba(250,176,5,.55)', '#B07A00'], ['wane', '✏️ 닳아 가는 판정', 'rgba(134,142,150,.14)', 'rgba(134,142,150,.55)', '#5C636A'], ['tame', '🪶 길들어 가는 판정', 'rgba(32,201,151,.13)', 'rgba(32,201,151,.5)', '#0B7A5C'], ['breath', '🌬️ 숨 쉬는 판정', 'rgba(240,101,149,.13)', 'rgba(240,101,149,.5)', '#C2255C'], ['picky', '📦 까다로운 상자', 'rgba(51,154,240,.13)', 'rgba(51,154,240,.5)', '#1864AB'], ['nerve', '🫨 떨리는 손', 'rgba(250,82,82,.12)', 'rgba(250,82,82,.5)', '#C92A2A'], ['rattle', '😰 흔들린 마음', 'rgba(132,94,247,.12)', 'rgba(132,94,247,.5)', '#5F3DC4'], ['dense', '🐝 빽빽한 판정', 'rgba(250,176,5,.14)', 'rgba(250,176,5,.55)', '#E67700'], ['rest', '🪷 쉼 뒤 판정', 'rgba(12,166,120,.12)', 'rgba(12,166,120,.5)', '#087F5B'], ['sprout', '🌱 자라는 새싹', 'rgba(64,192,87,.13)', 'rgba(64,192,87,.5)', '#2B8A3E'], ['cool', '🧊 식어 가는 흐름', 'rgba(77,171,247,.13)', 'rgba(77,171,247,.55)', '#1971C2'], ['heat', '🔥 달아오르는 흐름', 'rgba(250,82,82,.12)', 'rgba(250,82,82,.55)', '#E03131'], ['phantom', '👻 유령 무대', 'rgba(132,94,247,.1)', 'rgba(132,94,247,.45)', '#6741D9'], ['chop', '▚ 끊기는 흐름', 'rgba(52,199,89,.12)', 'rgba(52,199,89,.5)', '#248A3D'], ['splat', '🖤 먹물 얼룩 무대', 'rgba(33,37,41,.1)', 'rgba(33,37,41,.45)', '#212529'], ['ramp', '↗ 점점 빠르게 ×1.4', 'rgba(255,59,48,.12)', 'rgba(255,59,48,.5)', '#C42B22']];
function drawPace(){
  if(state === 'play'){ let y = 74; // 켠 도전 옵션 칩을 왼쪽 위에 차례로 쌓아요
    for(const [id, txt, bg, ln, fg] of MOD_CHIPS){ if(!modOn(id)) continue; ctx.font = '800 13px ' + FONT; const w = ctx.measureText(txt).width + 26, x = 16;
      ctx.fillStyle = bg; roundRect(x, y, w, 26, 13); ctx.fill(); ctx.strokeStyle = ln; ctx.lineWidth = 1.2; roundRect(x, y, w, 26, 13); ctx.stroke();
      ctx.fillStyle = fg; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x + 13, y + 13.5); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center'; y += 32; } }
  if(!paceBest || !paceTick.on || state !== 'play') return; const d = Math.round(paceShow / 100) * 100, up = d >= 0;
  const txt = `${up ? '▲' : '▼'} 최고 기록보다 ${up ? '+' : '−'}${Math.abs(d).toLocaleString()}`; ctx.font = '800 13px ' + FONT; const w = ctx.measureText(txt).width + 26, x = W - w - 16, y = 74;
  ctx.fillStyle = up ? 'rgba(52,199,89,.14)' : 'rgba(224,53,43,.12)'; roundRect(x, y, w, 26, 13); ctx.fill(); ctx.strokeStyle = up ? 'rgba(52,199,89,.5)' : 'rgba(224,53,43,.45)'; ctx.lineWidth = 1.2; roundRect(x, y, w, 26, 13); ctx.stroke();
  ctx.fillStyle = up ? '#1E8E3E' : '#C62D23'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x + 13, y + 13.5); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center';
}
function currentScore(){ const tot = totalJudge(); if(!tot) return 0; return Math.round(900000 * wsum / tot + 100000 * maxCombo / tot); }
function tempoAcc(){ if(!tempoDevs.length) return 0; const avg = tempoDevs.reduce((a, b) => a + Math.abs(b), 0) / tempoDevs.length; const missRate = counts.m / Math.max(1, T.heads); return clamp(100 - avg * 1000 / 1.5 - missRate * 100, 0, 100); }
function gradeOf(s){ return s >= 990000 ? 'S+' : s >= 950000 ? 'S' : s >= 900000 ? 'A' : s >= 800000 ? 'B' : s >= 700000 ? 'C' : 'D'; }
function starsOf(g){ return g.startsWith('S') ? 3 : g === 'A' ? 2 : g === 'B' || g === 'C' ? 1 : 0; }

/* ───────── 끝 ───────── */
function end(pass){
  if(state !== 'play') return;
  state = 'end'; $('hud').hidden = true; $('taps').hidden = true; pressed = [false, false];
  if(useAudio) musicBus.gain.setTargetAtTime(0, actx.currentTime, .08), setTimeout(applyAudio, 600);
  const notesDone = counts.p + counts.g + counts.o + counts.m;
  save.stats.plays++; save.stats.notes += notesDone; save.stats.perfect += counts.p; save.stats.maxCombo = Math.max(save.stats.maxCombo, maxCombo);
  if(save.stats.notes >= 1000) grant('n1k'); if(save.stats.notes >= 10000) grant('n10k');
  const score = currentScore(), grade = gradeOf(score);
  const unl = [];
  let resPrev = 0;
  let coins = 0, sub = null, head = '', title = cur.song.name, gradeTxt = grade, failed = !pass;
  const fc = pass && counts.m === 0, ap = fc && counts.g === 0 && counts.o === 0;
  if(mode === 'song'){
    const k = cur.key, old = save.best[k] || {score:0, stars:0}; resPrev = old.score || 0;
    const stars = pass ? starsOf(grade) : 0, wasPassed = songPassed(cur.song.id);
    if(pass){
      grant('first'); save.stats.passed++;
      { const rn = T.notes.filter(n => n.rose).length; if(rn > 3 && (T.roseP || 0) >= rn) grant('roseClean'); }
      const rec = {score:Math.max(old.score, score), stars:Math.max(old.stars || 0, stars), pass:true, fc:old.fc || fc, ap:old.ap || ap, grade:score >= old.score ? grade : old.grade};
      save.best[k] = rec;
      if(score > old.score){ if(paceBest && old.score){ save.stats.paceWins = (save.stats.paceWins || 0) + 1; grant('paceWin'); unl.push('최고 기록 페이스를 넘어섰어요'); } try{ localStorage.setItem('metrorun.pace.' + k, JSON.stringify(paceRec.map(v => v == null ? null : v))); }catch(e){} }
      coins = Math.floor(score / 25000) + stars * 4 + (wasPassed ? 0 : 20) + (cur.song.boss ? 10 : 0);
      if(cur.song.boss) grant('b' + cur.si);
      coins += checkReqs(grade, fc, unl);
      if(goldC){ coins += goldC; unl.push(`금화 음표 ${goldC}개 · 동전 +${goldC}`); }
      if(cur.song.boss && bossBroken){ coins += 15; unl.push('보스 시계를 멈췄어요 · 동전 +15'); }
      { const on = Object.keys(MODS).filter(modOn); if(on.length){ const mk = on.reduce((a, id) => a + MODS[id].k, 0), add = Math.round(coins * mk); coins += add; unl.push(`도전 옵션 · 동전 +${add}`); grant('modPass'); if(modOn('fade') && grade.startsWith('S')) grant('fadeS'); if(modOn('hispeed')){ save.stats.hispeedPasses = (save.stats.hispeedPasses || 0) + 1; grant('hispeed1'); if(grade.startsWith('S')) grant('hispeedS'); } if(modOn('drift')){ save.stats.driftPasses = (save.stats.driftPasses || 0) + 1; grant('drift1'); if(grade.startsWith('S')) grant('driftS'); } if(modOn('mist')){ save.stats.mistPasses = (save.stats.mistPasses || 0) + 1; grant('mist1'); if(grade.startsWith('S')) grant('mistS'); } if(modOn('fog')){ save.stats.fogPasses = (save.stats.fogPasses || 0) + 1; grant('fog1'); if(grade.startsWith('S')) grant('fogS'); } if(modOn('wave')){ save.stats.wavePasses = (save.stats.wavePasses || 0) + 1; grant('wave1'); if(grade.startsWith('S')) grant('waveS'); } if(modOn('tight')){ save.stats.tightPasses = (save.stats.tightPasses || 0) + 1; grant('tight1'); if(grade.startsWith('S')) grant('tightS'); } if(modOn('one')){ save.stats.onePasses = (save.stats.onePasses || 0) + 1; grant('one1'); if(cur.song && cur.song.boss) grant('oneBoss'); } if(modOn('blinds')){ save.stats.blindPasses = (save.stats.blindPasses || 0) + 1; grant('blinds1'); if(grade.startsWith('S')) grant('blindsS'); } if(modOn('quake')){ save.stats.quakePasses = (save.stats.quakePasses || 0) + 1; grant('quake1'); if(grade.startsWith('S')) grant('quakeS'); } if(modOn('glass')){ save.stats.glassPasses = (save.stats.glassPasses || 0) + 1; grant('glass1'); if(grade.startsWith('S')) grant('glassS'); } if(modOn('drain')){ save.stats.drainPasses = (save.stats.drainPasses || 0) + 1; grant('drain1'); if(grade.startsWith('S')) grant('drainS'); } if(modOn('shadow')){ save.stats.shadowPasses = (save.stats.shadowPasses || 0) + 1; grant('shadow1'); if(grade.startsWith('S')) grant('shadowS'); } if(modOn('half')){ save.stats.halfPasses = (save.stats.halfPasses || 0) + 1; grant('half1'); if(grade.startsWith('S')) grant('halfS'); } if(modOn('rush')){ save.stats.rushPasses = (save.stats.rushPasses || 0) + 1; grant('rush1'); if(grade.startsWith('S')) grant('rushS'); } if(modOn('lowspeed')){ save.stats.lowspeedPasses = (save.stats.lowspeedPasses || 0) + 1; grant('lowspeed1'); if(grade.startsWith('S')) grant('lowspeedS'); } if(modOn('chop')){ save.stats.chopPasses = (save.stats.chopPasses || 0) + 1; grant('chop1'); if(grade.startsWith('S')) grant('chopS'); } if(modOn('silent')){ save.stats.silentPasses = (save.stats.silentPasses || 0) + 1; grant('silent1'); if(grade.startsWith('S')) grant('silentS'); } if(modOn('brake')){ save.stats.brakePasses = (save.stats.brakePasses || 0) + 1; grant('brake1'); if(grade.startsWith('S')) grant('brakeS'); } if(modOn('phantom')){ save.stats.phantomPasses = (save.stats.phantomPasses || 0) + 1; grant('phantom1'); if(grade.startsWith('S')) grant('phantomS'); } if(modOn('cloud')){ save.stats.cloudPasses = (save.stats.cloudPasses || 0) + 1; grant('cloud1'); if(grade.startsWith('S')) grant('cloudS'); } if(modOn('wane')){ save.stats.wanePasses = (save.stats.wanePasses || 0) + 1; grant('wane1'); if(grade.startsWith('S')) grant('waneS'); } if(modOn('tame')){ save.stats.tamePasses = (save.stats.tamePasses || 0) + 1; grant('tame1'); if(grade.startsWith('S')) grant('tameS'); } if(modOn('sprout')){ save.stats.sproutPasses = (save.stats.sproutPasses || 0) + 1; grant('sprout1'); if(grade.startsWith('S')) grant('sproutS'); } if(modOn('breath')){ save.stats.breathPasses = (save.stats.breathPasses || 0) + 1; grant('breath1'); if(grade.startsWith('S')) grant('breathS'); } if(modOn('picky')){ save.stats.pickyPasses = (save.stats.pickyPasses || 0) + 1; grant('picky1'); if(grade.startsWith('S')) grant('pickyS'); } if(modOn('nerve')){ save.stats.nervePasses = (save.stats.nervePasses || 0) + 1; grant('nerve1'); if(grade.startsWith('S')) grant('nerveS'); } if(modOn('rattle')){ save.stats.rattlePasses = (save.stats.rattlePasses || 0) + 1; grant('rattle1'); if(grade.startsWith('S')) grant('rattleS'); } if(modOn('rest') && restN() >= RST_MIN){ save.stats.restPasses = (save.stats.restPasses || 0) + 1; grant('rest1'); if(grade.startsWith('S')) grant('restS'); } if(modOn('dense') && (dnsMed(), T.dnsN >= DNS_MIN)){ save.stats.densePasses = (save.stats.densePasses || 0) + 1; grant('dense1'); if(grade.startsWith('S')) grant('denseS'); } if(modOn('loosen')){ save.stats.loosenPasses = (save.stats.loosenPasses || 0) + 1; grant('loosen1'); if(grade.startsWith('S')) grant('loosenS'); } if(modOn('decel')){ save.stats.decelPasses = (save.stats.decelPasses || 0) + 1; grant('decel1'); if(grade.startsWith('S')) grant('decelS'); } if(modOn('cool')){ save.stats.coolPasses = (save.stats.coolPasses || 0) + 1; grant('cool1'); if(grade.startsWith('S')) grant('coolS'); } if(modOn('heat')){ save.stats.heatPasses = (save.stats.heatPasses || 0) + 1; grant('heat1'); if(grade.startsWith('S')) grant('heatS'); } if(modOn('patch')){ save.stats.patchPasses = (save.stats.patchPasses || 0) + 1; grant('patch1'); if(grade.startsWith('S')) grant('patchS'); } if(modOn('scar')){ save.stats.scarPasses = (save.stats.scarPasses || 0) + 1; grant('scar1'); if(grade.startsWith('S')) grant('scarS'); } if(modOn('candle')){ save.stats.candlePasses = (save.stats.candlePasses || 0) + 1; grant('candle1'); if(grade.startsWith('S')) grant('candleS'); } if(modOn('bare')){ save.stats.barePasses = (save.stats.barePasses || 0) + 1; grant('bare1'); if(grade.startsWith('S')) grant('bareS'); } if(modOn('squeeze')){ save.stats.squeezePasses = (save.stats.squeezePasses || 0) + 1; grant('squeeze1'); if(grade.startsWith('S')) grant('squeezeS'); } if(modOn('ramp')){ save.stats.rampPasses = (save.stats.rampPasses || 0) + 1; grant('ramp1'); if(grade.startsWith('S')) grant('rampS'); } if(modOn('steel')){ save.stats.steelPasses = (save.stats.steelPasses || 0) + 1; grant('steel1'); if(grade.startsWith('S')) grant('steelS'); } if(modOn('lowstart')){ save.stats.lowstartPasses = (save.stats.lowstartPasses || 0) + 1; grant('lowstart1'); if(grade.startsWith('S')) grant('lowstartS'); } if(modOn('quiet')){ save.stats.quietPasses = (save.stats.quietPasses || 0) + 1; grant('quiet1'); if(grade.startsWith('S')) grant('quietS'); } if(modOn('front')){ save.stats.frontPasses = (save.stats.frontPasses || 0) + 1; grant('front1'); if(grade.startsWith('S')) grant('frontS'); } if(modOn('gray')){ save.stats.grayPasses = (save.stats.grayPasses || 0) + 1; grant('gray1'); if(grade.startsWith('S')) grant('grayS'); } if(modOn('clean')){ save.stats.cleanPasses = (save.stats.cleanPasses || 0) + 1; grant('clean1'); if(grade.startsWith('S')) grant('cleanS'); } if(modOn('brittle')){ save.stats.brittlePasses = (save.stats.brittlePasses || 0) + 1; grant('brittle1'); if(grade.startsWith('S')) grant('brittleS'); } if(modOn('sting')){ save.stats.stingPasses = (save.stats.stingPasses || 0) + 1; grant('sting1'); if(grade.startsWith('S')) grant('stingS'); } if(modOn('tilt')){ save.stats.tiltPasses = (save.stats.tiltPasses || 0) + 1; grant('tilt1'); if(grade.startsWith('S')) grant('tiltS'); } if(modOn('dry')){ save.stats.dryPasses = (save.stats.dryPasses || 0) + 1; grant('dry1'); if(grade.startsWith('S')) grant('dryS'); } if(modOn('pulse')){ save.stats.pulsePasses = (save.stats.pulsePasses || 0) + 1; grant('pulse1'); if(grade.startsWith('S')) grant('pulseS'); } if(modOn('tiny')){ save.stats.tinyPasses = (save.stats.tinyPasses || 0) + 1; grant('tiny1'); if(grade.startsWith('S')) grant('tinyS'); } if(modOn('bob')){ save.stats.bobPasses = (save.stats.bobPasses || 0) + 1; grant('bob1'); if(grade.startsWith('S')) grant('bobS'); } if(modOn('dim')){ save.stats.dimPasses = (save.stats.dimPasses || 0) + 1; grant('dim1'); if(grade.startsWith('S')) grant('dimS'); } if(modOn('strobe')){ save.stats.strobePasses = (save.stats.strobePasses || 0) + 1; grant('strobe1'); if(grade.startsWith('S')) grant('strobeS'); } if(modOn('gaps')){ save.stats.gapPasses = (save.stats.gapPasses || 0) + 1; grant('gaps1'); if(grade.startsWith('S')) grant('gapsS'); } if(modOn('shuffle')){ save.stats.shufflePasses = (save.stats.shufflePasses || 0) + 1; grant('shuffle1'); if(grade.startsWith('S')) grant('shuffleS'); } if(modOn('splat')){ save.stats.splatPasses = (save.stats.splatPasses || 0) + 1; grant('splat1'); if(grade.startsWith('S')) grant('splatS'); } if(modOn('mirror')){ save.stats.mirrorPasses = (save.stats.mirrorPasses || 0) + 1; grant('mirror1'); if(grade.startsWith('S')) grant('mirrorS'); } save.stats.modPasses = (save.stats.modPasses || 0) + 1; } }
      if(fc){ save.stats.fc++; grant('fc'); if(save.stats.fc >= 10) grant('fc10'); }
      if(ap) grant('ap');
      if(cur.diff === 2){ grant('hard'); if(ALL_SONGS.filter(s => save.best[songKey(s.id, 2)]?.pass).length >= 15) grant('hardAll'); }
      if(grade.startsWith('S')){ grant('s1'); if(Object.values(save.best).filter(b => b.grade && b.grade.startsWith('S')).length >= 10) grant('s10'); }
      const nPass = ALL_SONGS.filter(s => songPassed(s.id)).length; if(nPass >= 5) grant('pass5'); if(nPass >= 15) grant('pass15'); if(nPass >= ALL_SONGS.length) grant('pass18');
      const ts = totalStars(); if(ts >= 60) grant('st60'); if(ts >= 135) grant('stAll');
      if(!wasPassed){ const nx = nextSong(); if(nx) unl.push(`${J(nx.name, '이', '가')} 열렸어요`); }
      head = score > old.score && old.score ? '새 최고 기록' : fc ? (ap ? '완벽한 연주' : '풀 콤보') : '완주';
      if(window.GameRank) sub = {entries:[{board:'song:' + cur.song.id + ':' + cur.diff, score, detail:{g:grade, c:maxCombo, d:cur.diff}}], label:`${cur.song.name} · ${DIFFS[cur.diff]} · ${score.toLocaleString()}`};
    } else head = '다시 해 봐요';
  } else if(mode === 'daily'){
    if(pass){
      coins = Math.floor(score / 20000) + 10;
      if(save.stats.dailyLast !== cur.daily){ const y = new Date(Date.now() - 864e5); const yk = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`; save.stats.dailyStreak = save.stats.dailyLast === yk ? save.stats.dailyStreak + 1 : 1; save.stats.dailyLast = cur.daily; save.stats.dailyDays++; }
      grant('d1'); if(save.stats.dailyDays >= 7) grant('d7');
      head = `오늘의 곡 · 연속 ${save.stats.dailyStreak}일`;
      if(window.GameRank) sub = {entries:[{board:'daily:' + cur.daily, score, detail:{g:grade, c:maxCombo}}], label:`오늘의 곡 · ${score.toLocaleString()}`};
    } else head = '다시 해 봐요';
  } else if(mode === 'practice'){
    failed = false; const acc = judged ? wsum / judged * 100 : 0; title = cur.song.name;
    head = `구간 연습 ${fmtT(cur.sec[0])}~${fmtT(cur.sec[1])}`; gradeTxt = Math.round(acc) + '%';
    const prev = cur.secBest || 0; cur.secBest = Math.max(prev, acc); if(prev && acc > prev) unl.push(`지난번보다 ${Math.round(acc - prev)}%p 좋아졌어요`);
    save.stats.practice = (save.stats.practice || 0) + 1; grant('practice'); if(acc >= 95 && counts.m === 0) grant('practiceClean');
  } else if(mode === 'marathon'){
    failed = false; resPrev = save.stats.maraScore || 0; const now = songNow(); const bars = Math.max(0, Math.floor(timeBeat(T, Math.max(0, now)) / 4) - 2), bpm = bpmAt(T, timeBeat(T, Math.max(0, now)));
    save.stats.maraBars = Math.max(save.stats.maraBars, bars); save.stats.maraBpm = Math.max(save.stats.maraBpm, bpm); save.stats.maraScore = Math.max(save.stats.maraScore, pts);
    if(bars >= 16) grant('m16'); if(bars >= 64) grant('m64'); if(bpm >= 180) grant('m180');
    coins = Math.floor(bars / 2) + Math.floor(pts / 20000);
    head = `${bars}마디 · BPM ${bpm}`; gradeTxt = bars + ''; title = '메트로놈 마라톤';
    if(window.GameRank && pts > 0) sub = {entries:[{board:'marathon', score:pts, detail:{b:bars, bpm}}, {board:'mara-week:' + GameRank.weekKey(), score:pts, detail:{b:bars, bpm}}], label:`${bars}마디 · ${pts.toLocaleString()}점`};
  } else if(mode === 'tempo'){
    failed = false; const acc = tempoAcc(); const avg = tempoDevs.length ? tempoDevs.reduce((a, b) => a + b, 0) / tempoDevs.length * 1000 : 0;
    save.stats.tempoBest = Math.max(save.stats.tempoBest, acc); if(acc >= 90) grant('t90');
    coins = Math.floor(acc / 10);
    head = tempoDevs.length ? `평균 ${Math.abs(avg).toFixed(0)}ms ${avg < 0 ? '빨라요' : '늦어요'}` : '박자 훈련';
    gradeTxt = acc.toFixed(1) + '%';
    if(window.GameRank && cur.bpm >= 60 && acc > 0) sub = {entries:[{board:'tempo', score:Math.round(acc * 100), detail:{bpm:cur.bpm}}], label:`박자 훈련 ${cur.bpm} BPM · ${acc.toFixed(1)}%`};
  }
  save.coins += coins; persist();
  // 화면
  sfx(failed ? 'fail' : 'win');
  $('endEyebrow').textContent = head; $('endTitle').textContent = title;
  const g = $('endGrade'); g.textContent = failed ? 'F' : gradeTxt; g.classList.toggle('fail', failed);
  g.style.fontSize = gradeTxt.length > 3 ? '48px' : '';
  { const lb = $('rScore').parentNode.firstChild; if(lb && lb.nodeType === 3) lb.textContent = mode === 'practice' ? '정확도 ' : '점수 '; }
  $('rScore').textContent = (mode === 'practice' ? Math.round(judged ? wsum / judged * 100 : 0) : mode === 'marathon' ? pts : mode === 'tempo' ? Math.round(tempoAcc() * 100) : score).toLocaleString();
  if(window.ResultKit && (mode === 'song' || mode === 'marathon')) ResultKit.show($('rScore'), mode === 'marathon' ? pts : score, resPrev); else { const o = document.querySelector('.rk-cmp'); if(o) o.hidden = true; }
  $('rP').textContent = counts.p; $('rG').textContent = counts.g; $('rO').textContent = counts.o; $('rM').textContent = counts.m;
  $('rEarn').innerHTML = `<span class="coin"></span> 음표 조각 <b>+${coins}</b> · 최대 콤보 <b>${maxCombo}</b>`;
  $('rankSubmit').innerHTML = '';
  if(sub && window.GameRank) GameRank.renderSubmit($('rankSubmit'), sub);
  const newTrails = checkTrailUnlocks();
  $('rUnlocks').innerHTML = unl.concat(newAch.map(id => '업적: ' + ACH.find(a => a.id === id).name)).map(s => `<div>${s}</div>`).join('')
    + newTrails.map(t => `<div class="trail-unlock"><canvas width="120" height="44" data-trail="${t.id}"></canvas><span><small>새 꼬리 해금</small><b>${t.name}</b></span><button class="wear" data-trail="${t.id}">바로 달기</button></div>`).join('');
  if(newTrails.length){ sfx('fever'); document.querySelectorAll('#rUnlocks canvas[data-trail]').forEach(c => trailPreview(c, c.dataset.trail)); document.querySelectorAll('#rUnlocks .wear').forEach(b => b.onclick = () => { save.trail = b.dataset.trail; persist(); b.textContent = '달았어요'; b.disabled = true; sfx('buy'); }); }
  const nx = mode === 'song' && pass ? nextSong() : null;
  $('nextBtn').hidden = !nx; $('nextBtn').textContent = nx ? '다음 곡 · ' + nx.name : '다음 곡';
  $('toStageBtn').textContent = mode === 'song' || (mode === 'practice' && cur.from === 'song') ? '곡 고르기' : '처음으로';
  $('againBtn').textContent = mode === 'practice' ? '이 구간 한 번 더' : '다시 하기';
  showScreen('scrEnd', true);
  requestAnimationFrame(() => renderAnalysis(pass));
}
// 결과 화면의 연주 분석: 빠름·늦음 분포, 곡 흐름에서 놓친 곳, 보정 추천
function timingStats(){
  const ds = hitLog.filter(h => h[1] !== null).map(h => h[1] * 1000);
  if(!ds.length) return null;
  const avg = ds.reduce((a, b) => a + b, 0) / ds.length, sd = Math.sqrt(ds.reduce((a, b) => a + (b - avg) ** 2, 0) / ds.length);
  return {ds, avg, sd, early:ds.filter(d => d < -WIN.p * 1000).length, late:ds.filter(d => d > WIN.p * 1000).length};
}
function renderAnalysis(pass){
  const box = $('rAnalysis'); if(!box) return;
  const S = timingStats();
  if(!S || S.ds.length < 12 || mode === 'tempo'){ box.hidden = true; return; }
  box.hidden = false;
  if(mode === 'song' && pass && S.ds.length >= 50 && Math.abs(S.avg) <= 10 && S.sd <= 35) grant('steady');
  const c = $('anCv'), cw = c.clientWidth || 300, ch = 112, dpr = Math.min(2, devicePixelRatio || 1); c.width = cw * dpr; c.height = ch * dpr;
  const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, cw, ch);
  const acc = cur && cur.stage ? cur.stage.acc : '#007AFF', R = WIN.o * 1000, NB = 21, bins = new Array(NB).fill(0);
  for(const d of S.ds) bins[clamp(Math.round((d + R) / (2 * R) * (NB - 1)), 0, NB - 1)]++;
  const mx = Math.max(...bins), hx = x => 8 + (x + R) / (2 * R) * (cw - 16), top = 6, hh = 54;
  g.fillStyle = hexA(acc, .08); g.fillRect(hx(-WIN.p * 1000), top, hx(WIN.p * 1000) - hx(-WIN.p * 1000), hh); // 완벽 구간
  const bw = (cw - 16) / NB;
  bins.forEach((v, i) => { const x = 8 + i * bw, h = v / mx * (hh - 4), mid = i - (NB - 1) / 2; g.fillStyle = Math.abs(mid) <= 3 ? acc : mid < 0 ? '#5AC8FA' : '#FF9F1C'; g.beginPath(); g.roundRect ? g.roundRect(x + 1, top + hh - h, bw - 2, Math.max(2, h), 3) : g.rect(x + 1, top + hh - h, bw - 2, Math.max(2, h)); g.fill(); });
  g.strokeStyle = 'rgba(23,23,25,.55)'; g.lineWidth = 1.5; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(hx(0), top - 2); g.lineTo(hx(0), top + hh + 2); g.stroke(); g.setLineDash([]);
  g.strokeStyle = '#E0352B'; g.lineWidth = 2; g.beginPath(); g.moveTo(hx(clamp(S.avg, -R, R)), top - 2); g.lineTo(hx(clamp(S.avg, -R, R)), top + hh + 2); g.stroke();
  g.font = '600 11px Pretendard, sans-serif'; g.fillStyle = 'rgba(55,56,60,.72)'; g.textBaseline = 'top';
  g.textAlign = 'left'; g.fillText('빨라요', 8, top + hh + 4); g.textAlign = 'right'; g.fillText('늦어요', cw - 8, top + hh + 4); g.textAlign = 'center'; g.fillText('정박', hx(0), top + hh + 4);
  // 곡 흐름: 구간마다 정확도 색
  const t0 = hitLog.reduce((a, h) => Math.min(a, h[0]), 1e9), t1 = hitLog.reduce((a, h) => Math.max(a, h[0]), 0), NS = 32, seg = Array.from({length:NS}, () => [0, 0]);
  for(const h of hitLog){ const i = clamp(Math.floor((h[0] - t0) / Math.max(.01, t1 - t0) * NS), 0, NS - 1); seg[i][0] += WEIGHT[h[2]]; seg[i][1]++; }
  const sy = top + hh + 22, sw = (cw - 16) / NS; let worst = -1, wv = 2;
  seg.forEach(([w, n], i) => { const q = n ? w / n : -1; if(n >= 3 && q < wv){ wv = q; worst = i; } g.fillStyle = q < 0 ? 'rgba(112,115,124,.15)' : q >= .9 ? '#34C759' : q >= .7 ? '#A6D86B' : q >= .45 ? '#FFCC00' : '#FF3B30'; g.beginPath(); g.roundRect ? g.roundRect(8 + i * sw + .5, sy, sw - 1, 14, 3) : g.rect(8 + i * sw + .5, sy, sw - 1, 14); g.fill(); });
  if(worst >= 0 && wv < .7){ g.strokeStyle = '#171719'; g.lineWidth = 2; g.strokeRect(8 + worst * sw, sy - 2, sw, 18); }
  g.fillStyle = 'rgba(55,56,60,.72)'; g.textAlign = 'left'; g.fillText('곡 처음', 8, sy + 18); g.textAlign = 'right'; g.fillText('끝', cw - 8, sy + 18);
  // 말로 풀어 주기
  const a = Math.round(S.avg), side = Math.abs(a) < 6 ? '박자에 딱 붙어 있어요' : a < 0 ? `평균 ${-a}ms 빨라요` : `평균 ${a}ms 늦어요`;
  const lean = S.early > S.late * 1.6 ? '앞서 누르는 편' : S.late > S.early * 1.6 ? '뒤따라 누르는 편' : '고르게 흩어져 있어요';
  const wt = worst >= 0 && wv < .7 ? (() => { const s0 = t0 + (t1 - t0) * worst / NS, s1 = t0 + (t1 - t0) * (worst + 1) / NS, f = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'); return ` · 가장 흔들린 곳 ${f(Math.max(0, s0))}~${f(s1)}`; })() : '';
  const pb = $('anPractice'); cur.worst = null;
  if(worst >= 0 && wv < .85 && cur.build){ const s0 = t0 + (t1 - t0) * worst / NS, s1 = t0 + (t1 - t0) * (worst + 1) / NS; cur.worst = [Math.max(0, s0 - 2), s1 + 2]; }
  pb.hidden = !cur.worst; if(cur.worst){ pb.textContent = `${fmtT(cur.worst[0])}~${fmtT(cur.worst[1])} 구간만 연습하기`; pb.onclick = () => { startPractice(cur.worst[0], cur.worst[1]); }; }
  $('anTxt').innerHTML = `<b>${side}</b> · 흔들림 ±${Math.round(S.sd)}ms · ${lean}${wt}`;
  const btn = $('anFix'), sug = clamp(Math.round(S.avg / 5) * 5, -60, 60);
  btn.hidden = !(Math.abs(S.avg) >= 15 && S.ds.length >= 20 && sug !== 0);
  btn.disabled = false; btn.textContent = `박자 보정 ${sug > 0 ? '+' : ''}${sug}ms 적용 (지금 ${(save.set.offset > 0 ? '+' : '') + save.set.offset}ms)`;
  btn.onclick = () => { save.set.offset = clamp(save.set.offset + sug, -200, 200); persist(); grant('tuneUp'); btn.disabled = true; btn.textContent = `보정을 ${(save.set.offset > 0 ? '+' : '') + save.set.offset}ms로 바꿨어요`; sfx('buy'); };
}
function nextSong(){
  if(!cur || cur.gi < 0) return null;
  const s = cur.gi < 2 ? STAGES[cur.si].songs[cur.gi + 1] : STAGES[cur.si + 1]?.songs[0];
  return s && songUnlocked(cur.gi < 2 ? cur.si : cur.si + 1, cur.gi < 2 ? cur.gi + 1 : 0) ? s : null;
}
function retry(){
  if(mode === 'practice') startPractice(cur.sec[0], cur.sec[1]);
  else if(mode === 'song') startSong(cur.si, cur.gi, cur.diff);
  else if(mode === 'daily') startDaily();
  else if(mode === 'marathon') startMarathon();
  else startTempo(cur.bpm);
}

/* ───────── 그리기 ───────── */
function roundRect(x, y, w, h, r){ ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
function drawBg(now, beat, stage, sp){
  const gy = groundY(), pulse = Math.pow(1 - (((beat % 1) + 1) % 1), 3);
  const g = ctx.createLinearGradient(0, 0, 0, gy); g.addColorStop(0, stage.wall[0]); g.addColorStop(1, stage.wall[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, gy);
  { // 무대 색을 진하게: 위쪽 색 번짐 + 지평선 빛
    const ag = ctx.createLinearGradient(0, 0, 0, gy); ag.addColorStop(0, hexA(stage.acc, .2)); ag.addColorStop(.55, hexA(stage.acc, .03)); ag.addColorStop(1, hexA(stage.acc, .14)); ctx.fillStyle = ag; ctx.fillRect(0, 0, W, gy);
    const hz = ctx.createRadialGradient(W * .62, gy, 0, W * .62, gy, W * .55); hz.addColorStop(0, hexA('#FFD9A8', .35 + pulse * .1)); hz.addColorStop(1, 'rgba(255,217,168,0)'); ctx.fillStyle = hz; ctx.fillRect(0, 0, W, gy); }
  { const lg = ctx.createRadialGradient(W * .3, gy * .15, 10, W * .3, gy * .15, Math.max(W, gy) * .8); lg.addColorStop(0, 'rgba(255,255,255,.55)'); lg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = lg; ctx.fillRect(0, 0, W, gy); }
  { const wb = ctx.createLinearGradient(0, gy - 60, 0, gy); wb.addColorStop(0, 'rgba(20,20,60,0)'); wb.addColorStop(1, 'rgba(20,20,60,.07)'); ctx.fillStyle = wb; ctx.fillRect(0, gy - 60, W, 60); }
  const off = now * sp;
  ctx.save();
  for(let pass = 0; pass < (stage.theme === 3 ? 1 : 2); pass++) switch(stage.theme){
    case 0: { // 연습실: 창문과 보면대
      for(let i = -1; i < W / 260 + 2; i++){ const x = i * 260 - (off * .2) % 260; ctx.fillStyle = 'rgba(255,255,255,.75)'; roundRect(x + 40, gy * .2, 130, gy * .42, 16); ctx.fill(); ctx.strokeStyle = 'rgba(0,122,255,.10)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 105, gy * .2); ctx.lineTo(x + 105, gy * .62); ctx.moveTo(x + 40, gy * .41); ctx.lineTo(x + 170, gy * .41); ctx.stroke(); }
      for(let i = -1; i < W / 340 + 2; i++){ const x = i * 340 - (off * .5) % 340 + 120; ctx.strokeStyle = 'rgba(46,47,51,.13)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x, gy - 90); ctx.moveTo(x - 22, gy); ctx.lineTo(x, gy - 30); ctx.lineTo(x + 22, gy); ctx.stroke(); ctx.fillStyle = 'rgba(46,47,51,.10)'; roundRect(x - 34, gy - 128, 68, 44, 6); ctx.fill(); }
      break; }
    case 1: { // 복도: 문
      for(let i = -1; i < W / 200 + 2; i++){ const x = i * 200 - (off * .45) % 200; ctx.fillStyle = 'rgba(122,90,248,.08)'; roundRect(x + 50, gy - 170, 90, 170, 10); ctx.fill(); ctx.fillStyle = 'rgba(122,90,248,.22)'; ctx.beginPath(); ctx.arc(x + 124, gy - 84, 5, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.6)'; roundRect(x + 64, gy - 156, 62, 36, 6); ctx.fill(); }
      ctx.fillStyle = 'rgba(122,90,248,.05)'; for(let i = -1; i < W / 120 + 2; i++){ const x = i * 120 - (off * .2) % 120; ctx.fillRect(x, 30, 4, gy - 30); }
      break; }
    case 2: { // 옥상 정원: 도시와 화분
      for(let i = -1; i < W / 90 + 2; i++){ const x = i * 90 - (off * .12) % 90, h = 60 + ((i * 53 + Math.floor((off * .12) / 90) * 53) % 7 + 7) % 7 * 18; ctx.fillStyle = 'rgba(31,158,138,.08)'; ctx.fillRect(x, gy * .7 - h, 70, h + gy * .3); }
      for(let i = -1; i < W / 230 + 2; i++){ const x = i * 230 - (off * .5) % 230 + 60; ctx.fillStyle = 'rgba(31,158,138,.22)'; ctx.beginPath(); ctx.arc(x, gy - 62, 30 + pulse * 3, 0, TAU); ctx.arc(x + 26, gy - 48, 22, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(232,116,59,.25)'; roundRect(x - 20, gy - 34, 48, 34, 6); ctx.fill(); }
      break; }
    case 3: { // 비 오는 거리: 가로등과 비
      for(let i = -1; i < W / 300 + 2; i++){ const x = i * 300 - (off * .5) % 300 + 80; ctx.strokeStyle = 'rgba(46,47,51,.16)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x, gy - 180); ctx.quadraticCurveTo(x, gy - 200, x + 26, gy - 200); ctx.stroke(); ctx.fillStyle = `rgba(255,176,32,${.25 + pulse * .35})`; ctx.beginPath(); ctx.arc(x + 30, gy - 192, 12 + pulse * 6, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = 'rgba(80,110,160,.18)'; ctx.lineWidth = 1.5; const rt = now * 900; ctx.beginPath();
      for(let i = 0; i < 70; i++){ const x = ((i * 137.5 + rt * .2) % (W + 40)) - 20, y = ((i * 91.3 + rt) % (gy + 20)) - 20; ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 16); }
      ctx.stroke(); break; }
    case 5: { // 별빛 천문대: 둥근 지붕·망원경·별자리
      if(pass === 0){ for(let i = 0; i < 46; i++){ const x = ((i * 97.3 - off * .05) % (W + 20) + W + 20) % (W + 20) - 10, y = (i * 53.1) % (gy * .6) + 10, tw = .35 + .45 * Math.abs(Math.sin(now * 1.3 + i * 1.7)) + pulse * .2;
          ctx.fillStyle = `rgba(61,90,254,${tw * .5})`; ctx.beginPath(); ctx.arc(x, y, 1 + (i % 4) * .6, 0, TAU); ctx.fill(); }
        ctx.strokeStyle = 'rgba(61,90,254,.16)'; ctx.lineWidth = 1.5;
        for(let c = -1; c < W / 420 + 2; c++){ const ox = c * 420 - (off * .08) % 420; const pts = [[40, 50], [90, 30], [140, 70], [200, 45], [250, 90]]; ctx.beginPath(); pts.forEach(([a, b], k) => k ? ctx.lineTo(ox + a, b + 20) : ctx.moveTo(ox + a, b + 20)); ctx.stroke();
          ctx.fillStyle = `rgba(61,90,254,${.35 + pulse * .3})`; for(const [a, b] of pts){ ctx.beginPath(); ctx.arc(ox + a, b + 20, 2.6, 0, TAU); ctx.fill(); } } }
      else { for(let i = -1; i < W / 380 + 2; i++){ const x = i * 380 - (off * .4) % 380 + 90;
          ctx.fillStyle = 'rgba(61,90,254,.10)'; ctx.beginPath(); ctx.arc(x, gy - 70, 70, Math.PI, TAU); ctx.fill(); ctx.fillRect(x - 70, gy - 70, 140, 70);
          ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(x - 8, gy - 138, 16, 50);
          ctx.save(); ctx.translate(x + 120, gy - 54); ctx.rotate(-.55 + Math.sin(beat * Math.PI * .5) * .06); ctx.fillStyle = 'rgba(46,47,51,.16)'; roundRect(-6, -8, 70, 16, 6); ctx.fill(); ctx.fillStyle = 'rgba(61,90,254,.25)'; roundRect(56, -10, 14, 20, 4); ctx.fill(); ctx.restore();
          ctx.strokeStyle = 'rgba(46,47,51,.14)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 120, gy - 54); ctx.lineTo(x + 104, gy); ctx.moveTo(x + 120, gy - 54); ctx.lineTo(x + 138, gy); ctx.stroke(); } }
      break; }
    case 4: { // 콘서트홀: 커튼과 조명
      ctx.fillStyle = 'rgba(214,69,93,.14)'; for(let i = 0; i < 9; i++){ const x = i * 26; ctx.beginPath(); ctx.ellipse(x, gy * .5, 14, gy * .6, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(W - x, gy * .5, 14, gy * .6, 0, 0, TAU); ctx.fill(); }
      for(let i = 0; i < 3; i++){ const x = W * (.3 + i * .2); ctx.fillStyle = `rgba(255,214,120,${.10 + pulse * .12})`; ctx.beginPath(); ctx.moveTo(x - 10, 0); ctx.lineTo(x + 10, 0); ctx.lineTo(x + 90, gy); ctx.lineTo(x - 90, gy); ctx.fill(); }
      break; }
  }
  // 박자에 맞춰 움직이는 무대 소품
  { const bf = ((beat % 1) + 1) % 1, bi = Math.floor(beat), th = stage.theme;
    if(th === 0){ // 보면대에서 음표가 박마다 하나씩 피어올라요
      ctx.font = '800 28px Pretendard Variable, sans-serif'; ctx.textAlign = 'center';
      for(let i = -1; i < W / 340 + 2; i++){ const x = i * 340 - (off * .5) % 340 + 120; for(let k = 0; k < 3; k++){ const ph = (bf + k) / 3; const y = gy - 100 - ph * 120, a = (1 - ph) * .75; ctx.fillStyle = hexA(stage.acc, a); ctx.fillText((bi - k + i) % 2 ? '♪' : '♩', x + Math.sin(ph * 6 + i) * 14, y); } } }
    else if(th === 1){ // 박마다 문틈으로 빛이 새어 나와요
      for(let i = -1; i < W / 200 + 2; i++){ const x = i * 200 - (off * .45) % 200; const on = (bi + i) % 4 === 0 ? pulse : pulse * .25; if(on < .02) continue;
        const lg = ctx.createLinearGradient(x + 95, gy - 170, x + 95, gy); lg.addColorStop(0, `rgba(255,226,160,${on * .9})`); lg.addColorStop(1, 'rgba(255,236,190,0)');
        ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(x + 56, gy - 164); ctx.lineTo(x + 56 + on * 30, gy - 164); ctx.lineTo(x + 56 + on * 30 + 60, gy); ctx.lineTo(x + 40, gy); ctx.closePath(); ctx.fill(); } }
    else if(th === 2){ // 나비가 박자에 맞춰 날갯짓해요
      for(let i = 0; i < 3; i++){ const x = ((i * 0.37 + now * .03 * (1 + i * .3)) % 1.2 - .1) * W, y = gy * (.35 + i * .12) + Math.sin(now * 2 + i * 2) * 20, f = .25 + Math.abs(Math.cos(beat * Math.PI)) * .75;
        ctx.save(); ctx.translate(x, y); ctx.fillStyle = ['rgba(255,159,28,.7)', 'rgba(255,107,139,.65)', 'rgba(31,158,138,.65)'][i];
        for(const sg of [-1, 1]){ ctx.beginPath(); ctx.ellipse(sg * 7 * f, -3, 8 * f, 10, sg * .5, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(sg * 5 * f, 6, 5 * f, 6, sg * .3, 0, TAU); ctx.fill(); }
        ctx.fillStyle = 'rgba(46,47,51,.6)'; ctx.fillRect(-1, -7, 2, 15); ctx.restore(); } }
    else if(th === 3){ // 박마다 웅덩이에 파문이 퍼져요
      ctx.lineWidth = 1.5;
      for(let i = -1; i < W / 150 + 2; i++){ const x = i * 150 - (off * .9) % 150 + 40; for(let k = 0; k < 2; k++){ const ph = (bf + k) / 2, r = 6 + ph * 34; ctx.strokeStyle = `rgba(90,120,180,${(1 - ph) * .6})`; ctx.beginPath(); ctx.ellipse(x + (i % 2) * 50, gy - 3, r, r * .2, 0, Math.PI, TAU); ctx.stroke(); if(ph < .3){ ctx.fillStyle = `rgba(90,120,180,${(1 - ph / .3) * .6})`; for(const sg of [-1, 1]){ ctx.beginPath(); ctx.arc(x + (i % 2) * 50 + sg * (4 + ph * 30), gy - 4 - Math.sin(ph / .3 * Math.PI) * 12, 2, 0, TAU); ctx.fill(); } } } } }
    else if(th === 5){ // 마디마다 유성이 하나씩 떨어져요
      const bk = ((beat / 2) % 1 + 1) % 1, sn = Math.floor(beat / 2); if(bk < .6){ const k = bk / .6, sx = W * (.2 + ((sn * 37) % 60) / 100), sy = gy * .08;
        const x1 = sx + k * 180, y1 = sy + k * 110; const lg = ctx.createLinearGradient(x1 - 70, y1 - 43, x1, y1); lg.addColorStop(0, 'rgba(157,176,255,0)'); lg.addColorStop(1, `rgba(120,140,255,${(1 - k) * .9})`);
        ctx.strokeStyle = lg; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1 - 70, y1 - 43); ctx.lineTo(x1, y1); ctx.stroke(); ctx.lineCap = 'butt'; ctx.fillStyle = `rgba(255,255,255,${1 - k})`; ctx.beginPath(); ctx.arc(x1, y1, 3, 0, TAU); ctx.fill(); } }
    else if(th === 4){ // 객석의 머리들이 박자에 맞춰 들썩여요
      for(let i = 0; i < W / 26 + 1; i++){ const x = i * 26 + 6, hop = Math.max(0, Math.sin((beat + (i % 2) * .5) * Math.PI * 2)) * 6 * (cur.song.boss ? 1.6 : 1);
        ctx.fillStyle = `rgba(60,30,50,${.16 + (i % 3) * .03})`; ctx.beginPath(); ctx.arc(x, gy - 6 - hop, 9, 0, TAU); ctx.fill(); ctx.fillRect(x - 11, gy - 2 - hop, 22, 12); if(i % 5 === 2 && hop > 3){ ctx.strokeStyle = 'rgba(60,30,50,.2)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + 6, gy - 8 - hop); ctx.lineTo(x + 14, gy - 26 - hop); ctx.stroke(); } } }
  }
  ctx.restore();
  // 큰 메트로놈
  const boss = cur.song.boss, mx = W * .66, my = gy - 8, mh = Math.min(gy * .62, boss ? 300 : 230), mwid = mh * .5;
  ctx.save(); ctx.globalAlpha = boss ? .78 : .22;
  { const mg = ctx.createLinearGradient(mx - mwid / 2, 0, mx + mwid / 2, 0); mg.addColorStop(0, shadeC(stage.acc, .25)); mg.addColorStop(.5, stage.acc); mg.addColorStop(1, shadeC(stage.acc, -.3)); ctx.fillStyle = mg; }
  ctx.beginPath(); ctx.moveTo(mx - mwid / 2, my); ctx.lineTo(mx - mwid * .16, my - mh); ctx.lineTo(mx + mwid * .16, my - mh); ctx.lineTo(mx + mwid / 2, my); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(mx - mwid * .3, my - mh * .12); ctx.lineTo(mx - mwid * .1, my - mh * .9); ctx.lineTo(mx + mwid * .1, my - mh * .9); ctx.lineTo(mx + mwid * .3, my - mh * .12); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.5; for(let k = 1; k < 9; k++){ const yy = my - mh * (.18 + k * .08), hw = mwid * (.08 + (1 - k / 9) * .1); ctx.beginPath(); ctx.moveTo(mx - hw, yy); ctx.lineTo(mx - hw + 6, yy); ctx.stroke(); }
  ctx.globalAlpha = boss ? .9 : .5; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  const ang = (boss && bossBroken) ? Math.sin(performance.now() / 1000 * 9) * .12 * Math.max(0, 1 - (performance.now() / 1000 - bossBrokeAt) * .5) : Math.sin(beat * Math.PI) * .55, px = mx, py = my - mh * .14, L = mh * .78;
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.sin(ang) * L, py - Math.cos(ang) * L); ctx.stroke();
  ctx.fillStyle = '#fff'; roundRect(px + Math.sin(ang) * L * .62 - 10, py - Math.cos(ang) * L * .62 - 7, 20, 14, 4); ctx.fill();
  if(boss){ // 태엽 막대와 금
    const bw = mwid * 1.5, bx = mx - bw / 2, by = my - mh - 30; ctx.save(); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(23,23,25,.55)'; roundRect(bx - 4, by - 4, bw + 8, 16, 8); ctx.fill();
    ctx.fillStyle = bossBroken ? '#FFD23F' : bossHitT > 0 ? '#FFFFFF' : '#E0352B'; roundRect(bx, by, Math.max(0, bw * bossHp), 8, 4); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '800 12px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(bossBroken ? '멈췄어요!' : '태엽 ' + Math.ceil(bossHp * 100) + '%', mx, by - 8);
    const cr = bossBroken ? 3 : bossHp < .34 ? 2 : bossHp < .67 ? 1 : 0; ctx.strokeStyle = 'rgba(23,23,25,.75)'; ctx.lineWidth = 2;
    for(let c = 0; c < cr; c++){ const cx0 = mx + (c - 1) * mwid * .18, cy0 = my - mh * (.55 + c * .1); ctx.beginPath(); ctx.moveTo(cx0, cy0); ctx.lineTo(cx0 + 8, cy0 + 14); ctx.lineTo(cx0 - 3, cy0 + 26); ctx.lineTo(cx0 + 6, cy0 + 40); ctx.stroke(); }
    ctx.restore(); }
  if(boss){ const ey = my - mh * .42, rage = (typeof bossRage !== 'undefined' ? bossRage : 0) && !bossBroken;
    if(rage){ const gl = ctx.createRadialGradient(mx, ey, 0, mx, ey, mwid * .6); gl.addColorStop(0, `rgba(255,60,60,${.35 + pulse * .3})`); gl.addColorStop(1, 'rgba(255,60,60,0)'); ctx.globalAlpha = 1; ctx.fillStyle = gl; ctx.fillRect(mx - mwid, ey - mwid, mwid * 2, mwid * 2); }
    ctx.globalAlpha = .85; ctx.fillStyle = rage ? '#E0352B' : '#171719';
    for(const s of [-1, 1]){ if(bossBroken){ ctx.strokeStyle = '#171719'; ctx.lineWidth = 3; const ex = mx + s * mwid * .12; ctx.beginPath(); ctx.moveTo(ex - 6, ey - 6); ctx.lineTo(ex + 6, ey + 6); ctx.moveTo(ex + 6, ey - 6); ctx.lineTo(ex - 6, ey + 6); ctx.stroke(); continue; } ctx.beginPath(); ctx.arc(mx + s * mwid * .12, ey, 6 + pulse * 2, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#171719'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(mx + s * mwid * .2, ey - 14 - (rage ? 4 : 0)); ctx.lineTo(mx + s * mwid * .04, ey - 10 + (rage ? 4 : 0)); ctx.stroke(); }
    // 마디 첫 박마다 받침에서 충격파
    const bk2 = ((beat / 4) % 1 + 1) % 1; if(bk2 < .35){ const k3 = bk2 / .35; ctx.globalAlpha = (1 - k3) * .6; ctx.strokeStyle = rage ? '#E0352B' : stage.acc; ctx.lineWidth = 4 * (1 - k3) + 1; ctx.beginPath(); ctx.ellipse(mx, my, mwid * (.6 + k3 * 1.6), mwid * (.6 + k3 * 1.6) * .18, 0, 0, TAU); ctx.stroke(); }
  }
  ctx.restore();
  // 떠다니는 먼지 (박자에 반짝)
  for(let i = 0; i < 26; i++){ const sx2 = ((i * 151.3 - off * (.15 + (i % 3) * .1)) % (W + 40) + W + 40) % (W + 40) - 20, sy2 = (i * 67.7 % (gy * .9)) + Math.sin(now * .7 + i) * 8; ctx.fillStyle = `rgba(255,255,255,${.35 + pulse * .45})`; ctx.beginPath(); ctx.arc(sx2, sy2, 1.2 + (i % 3) * .7, 0, TAU); ctx.fill(); }
  // 바닥: 원근 줄무늬 + 윤기 + 박자 빛
  const fgrd = ctx.createLinearGradient(0, gy, 0, H); fgrd.addColorStop(0, shadeC(stage.ground, .25)); fgrd.addColorStop(.25, stage.ground); fgrd.addColorStop(1, shadeC(stage.ground, -.12)); ctx.fillStyle = fgrd; ctx.fillRect(0, gy, W, H - gy);
  { const fa = ctx.createLinearGradient(0, gy, 0, H); fa.addColorStop(0, hexA(stage.acc, .16)); fa.addColorStop(1, hexA(stage.acc, .04)); ctx.fillStyle = fa; ctx.fillRect(0, gy, W, H - gy); }
  ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(0, gy, W, 2.5);
  ctx.fillStyle = 'rgba(20,20,40,.06)'; ctx.fillRect(0, gy + 2.5, W, 3);
  const vx = W * .62, depth = Math.min(H - gy, 120); ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.5; ctx.beginPath();
  const step = 70, o2 = off % step; for(let x = -step * 6 - o2; x < W + step * 6; x += step){ const t2 = (x - vx) * 2.4; ctx.moveTo(x, gy + 3); ctx.lineTo(vx + t2, gy + depth); } ctx.stroke();
  for(let k = 1; k < 5; k++){ const yy = gy + depth * Math.pow(k / 5, 1.6); ctx.fillStyle = `rgba(255,255,255,${.22 - k * .03})`; ctx.fillRect(0, yy, W, 1.5); }
  { const bx = hitX(), bg2 = ctx.createRadialGradient(bx, gy + 6, 0, bx, gy + 6, 90 + pulse * 30); bg2.addColorStop(0, hexA(stage.acc, .18 + pulse * .25)); bg2.addColorStop(1, hexA(stage.acc, 0)); ctx.fillStyle = bg2; ctx.fillRect(bx - 130, gy + 2, 260, 130); }
}
// 도전 옵션: 음표가 늦게 나타나거나(갑자기), 선 앞에서 사라져요(사라지는). 점수는 그대로, 동전이 더 붙어요
const LOWSTART_L = 25; // 바닥 출발: 체력 25에서 곡을 시작해요
const CANDLE_MIN = 40; // 꺼져 가는 촛불: 곡이 흐를수록 최대 체력이 100에서 40까지 줄어요
const SCAR_K = 6, SCAR_MIN = 40; // 흉터 무대: 놓칠 때마다 최대 체력 -6(40까지)
function scarMax(){ return Math.max(SCAR_MIN, 100 - SCAR_K * ((T && T.scarN) || 0)); }
const SPROUT_MIN = 40; // 자라는 새싹: 곡 처음엔 최대 체력이 40이다가 곡이 흐를수록 100까지 자라요 — 꺼져 가는 촛불의 반대
function sproutMax(){ const end = T && T.notes.length ? T.notes[T.notes.length - 1].t : 1; return SPROUT_MIN + (100 - SPROUT_MIN) * Math.max(0, Math.min(1, songNow() / Math.max(1, end))); }
function candleMax(){ const end = T && T.notes.length ? T.notes[T.notes.length - 1].t : 1; return 100 - (100 - CANDLE_MIN) * Math.max(0, Math.min(1, songNow() / Math.max(1, end))); }
const HALF_MAX = 50; // 반쪽 체력: 체력이 50까지만 차요
const MODS = {sudden:{name:'갑자기 음표', d:'음표가 화면 가운데쯤에서 나타나요 · 동전 +20%', k:.2}, fade:{name:'사라지는 음표', d:'음표가 선에 닿기 전에 사라져요 · 동전 +30%', k:.3}, mirror:{name:'거울 악보', d:'파란 상자와 주황 풍선이 서로 바뀌어요 · 손이 기억한 악보를 뒤집어요 · 동전 +25%', k:.25}, one:{name:'한 번에 끝', d:'하나라도 놓치면 바로 실패해요 · 괜찮아까지는 버텨요 · 동전 +40%', k:.4}, gaps:{name:'구멍 난 반주', d:'다섯째 마디부터 네 마디마다 두 마디씩 반주가 뚝 끊겨요 · 머릿속 박자로 이어 가요 · 동전 +20%', k:.2}, blinds:{name:'블라인드', d:'음표가 블라인드 틈으로만 보여요 · 판정선 바로 앞은 보여요 · 동전 +25%', k:.25}, dim:{name:'어두운 무대', d:'무대가 어두워 판정선 둘레만 조명이 비춰요 · 박자마다 조명이 살짝 커져요 · 동전 +25%', k:.25}, bob:{name:'출렁 음표', d:'하늘 풍선 음표가 위아래로 출렁이며 다가오다 판정선 앞에서 제자리로 돌아와요 · 동전 +20%', k:.2}, strobe:{name:'번쩍 조명', d:'조명이 번쩍일 때만 음표가 보여요(0.6초마다) · 판정선 바로 앞은 보여요 · 동전 +25%', k:.25}, shuffle:{name:'섞인 악보', d:'마디마다 절반쯤 뛰기·터뜨리기 줄이 서로 바뀌어요 · 외운 악보 대신 눈을 믿어요 · 동전 +25%', k:.25}, hispeed:{name:'빠른 흐름', d:'음표가 1.5배 빠르게 흘러와요 · 간격이 넓어져 눈이 바빠져요 · 동전 +15%', k:.15}, tight:{name:'좁은 판정', d:'완벽·좋아요·괜찮아요 판정 폭이 0.7배로 좁아져요 · 동전 +30%', k:.3}, drift:{name:'흔들 판정선', d:'판정선과 러너가 앞뒤로 천천히 오가요 · 음표는 선에 닿을 때 누르면 그대로예요 · 동전 +20%', k:.2}, tiny:{name:'작은 음표', d:'음표가 콩알만 하게 다가오다 판정선 바로 앞에서 제 크기로 커져요 · 긴 음표는 그대로예요 · 동전 +20%', k:.2}, quake:{name:'쿵쿵 무대', d:'박자마다 무대가 쿵 흔들려 음표와 판정선이 함께 들썩여요 · 동전 +15%', k:.15}, glass:{name:'유리 몸', d:'놓칠 때 깎이는 체력이 두 배예요 · 동전 +20%', k:.2}, dry:{name:'목마른 달리기', d:'잘 맞혀도 체력이 다시 차지 않아요 · 하트 음표만 채워 줘요 · 동전 +20%', k:.2}, pulse:{name:'두근 흐름', d:'박자마다 음표 줄이 두근 늘어났다 돌아와요 · 판정선 바로 앞에선 제자리예요, 긴 음표는 그대로 · 동전 +20%', k:.2}, drain:{name:'흘러내리는 체력', d:'체력이 1초에 1.2씩 모래처럼 흘러내려요(20 아래로는 안 내려가요) · 계속 맞혀서 채워요 · 동전 +15%', k:.15}, brittle:{name:'깨지는 콤보', d:'보통 판정도 콤보를 끊어요 · 좋아요 이상으로만 이어 가요 · 동전 +15%', k:.15}, sting:{name:'따끔 판정', d:'완벽이 아니면 따끔해요 · 좋아요는 체력 -2, 보통은 체력 -5 · 동전 +20%', k:.2}, tilt:{name:'기울어진 무대', d:'무대가 판정선을 축으로 시소처럼 천천히 기울었다 돌아와요 · 판정선 위치는 그대로예요 · 동전 +20%', k:.2}, clean:{name:'헛손질 금지', d:'음표가 없는데 누르면 체력이 3 깎여요 · 박자 맞춰 꼭 필요할 때만 눌러요 · 동전 +15%', k:.15}, shadow:{name:'그림자 악보', d:'음표마다 흐린 그림자가 조금 앞서 달려와요 · 그림자 말고 진한 진짜 음표에 맞춰 눌러요 · 동전 +20%', k:.2}, half:{name:'반쪽 체력', d:'체력이 50까지만 차요 · 하트 음표로도 50을 넘지 못하니 놓침을 아껴요 · 동전 +20%', k:.2}, gray:{name:'흑백 악보', d:'음표의 색이 모두 빠져 흑백으로 다가와요 · 상자와 풍선, 특별 음표를 모양과 높이로 알아봐요 · 동전 +15%', k:.15}, quiet:{name:'조용한 판정', d:'판정 글자와 콤보 숫자가 보이지 않아요 · 소리와 손맛만으로 박자를 믿어요 · 동전 +10%', k:.1}, front:{name:'늦장 금지', d:'박자보다 0.03초 넘게 늦은 완벽은 좋아요가 돼요 · 박자 앞쪽에 붙여 눌러요 · 동전 +15%', k:.15}, rush:{name:'서두름 금지', d:'박자보다 0.03초 넘게 이른 완벽은 좋아요가 돼요 · 서두르지 말고 박자 뒤쪽에 붙여 눌러요 · 동전 +15%', k:.15}, lowstart:{name:'바닥 출발', d:'체력 25에서 곡을 시작해요 · 처음 몇 마디를 잘 맞혀 체력을 끌어올려요 · 동전 +15%', k:.15}, steel:{name:'강철 콤보', d:'완벽만 콤보를 이어 가요 · 좋아요나 보통이 나오면 콤보가 끊겨요 · 깨지는 콤보보다 한 단계 더 단단한 도전 · 동전 +25%', k:.25}, squeeze:{name:'조여 오는 판정', d:'콤보가 쌓일수록 완벽 판정 폭이 좁아져 콤보 150에 0.6배가 돼요 · 콤보가 끊기면 다시 넓어져요 · 동전 +20%', k:.2}, ramp:{name:'점점 빠르게', d:'곡이 흐를수록 음표가 조금씩 빨라져 마지막엔 1.4배로 달려와요 · 처음 느긋할 때 손을 풀어 둬요 · 동전 +20%', k:.2}, lowspeed:{name:'느린 흐름', d:'음표가 0.65배로 느리게 흘러와요 · 간격이 좁아져 음표가 빽빽하게 붙어 보여요 · 빠른 흐름의 반대 · 동전 +15%', k:.15}, chop:{name:'끊기는 흐름', d:'음표가 1초에 8번만 뚝뚝 움직여요 · 움직임 대신 박자 소리를 믿고 눌러요 · 동전 +15%', k:.15}, bare:{name:'맨 무대', d:'박자선과 판정 목표 고리가 사라져요 · 러너 발밑과 박자 소리를 기준 삼아 눌러요 · 동전 +15%', k:.15}, cloud:{name:'구름 무대', d:'흐름 한가운데에 구름 띠가 떠 있어 음표가 구름 뒤로 잠깐 숨었다 다시 나와요 · 숨은 동안의 박자를 이어 세요 · 동전 +15%', k:.15}, wane:{name:'닳아 가는 판정', d:'곡이 흐를수록 연필심이 닳듯 완벽 판정 폭이 좁아져 곡 끝에는 0.65배가 돼요 · 콤보와 상관없이 시간으로만 좁아지니 끝까지 집중해요 · 동전 +15%', k:.15}, loosen:{name:'풀려 가는 판정', d:'콤보가 없을 땐 완벽 판정 폭이 0.6배로 좁다가, 콤보가 쌓일수록 넓어져 콤보 100이면 제 폭이 돼요 · 첫 콤보를 쌓기까지가 고비예요 · 조여 오는 판정의 반대 · 동전 +15%', k:.15}, decel:{name:'점점 느리게', d:'곡 처음엔 음표가 1.4배로 빠르게 달려오다가 곡이 흐를수록 느려져 마지막엔 제 속도가 돼요 · 처음 몇 마디에 정신을 바짝 차려요 · 점점 빠르게의 반대 · 동전 +15%', k:.15}, cool:{name:'식어 가는 흐름', d:'콤보가 없을 땐 음표가 1.35배로 빠르게 달려오다가 콤보가 쌓일수록 식어 콤보 100에 제 속도가 돼요 · 놓쳐서 콤보가 끊기면 다시 빨라져요 · 달아오르는 흐름의 반대 · 동전 +15%', k:.15}, heat:{name:'달아오르는 흐름', d:'콤보가 쌓일수록 음표가 점점 빨라져 콤보 100이면 1.35배로 달려와요 · 놓쳐서 콤보가 끊기면 제 속도로 돌아와요 · 잘할수록 어려워져요 · 동전 +15%', k:.15}, phantom:{name:'유령 무대', d:'음표 다섯 개 중 하나쯤이 유령이 되어 판정선 바로 앞에서야 나타나요 · 어느 음표가 숨을지 몰라요 · 박자 소리를 믿어요 · 동전 +20%', k:.2}, patch:{name:'안대 무대', d:'네 마디마다 안대가 뛰기 줄과 터뜨리기 줄을 번갈아 가려요 · 가린 줄 음표는 판정선 바로 앞에서야 보여요 · 동전 +20%', k:.2}, scar:{name:'흉터 무대', d:'놓칠 때마다 흉터가 남아 최대 체력이 6씩 줄어요(40까지) · 하트 음표로도 흉터는 낫지 않으니 처음부터 놓치지 않게 · 동전 +20%', k:.2}, brake:{name:'브레이크 흐름', d:'음표가 멀리서는 쏜살같이 달려오다 판정선 앞 0.8초부터 브레이크를 밟아 절반 아래 속도로 느려져요 · 눈에 보이는 속도 말고 박자를 믿어요 · 동전 +15%', k:.15}, silent:{name:'무음 무대', d:'첫 네 마디만 반주가 들리고 그 뒤로는 끝날 때까지 반주가 꺼져요 · 음표 소리와 머릿속 박자로 이어 가요 · 구멍 난 반주보다 한 단계 더 조용한 도전 · 동전 +20%', k:.2}, candle:{name:'꺼져 가는 촛불', d:'곡이 흐를수록 최대 체력이 100에서 40까지 줄어들어요 · 끝으로 갈수록 놓침 몇 번이 치명적이에요 · 동전 +20%', k:.2}, splat:{name:'먹물 얼룩 무대', d:'놓칠 때마다 흐름 한가운데 어딘가에 먹물이 튀어 4초 동안 그 자리를 지나는 음표가 가려져요(최대 3개) · 놓치지 않으면 무대가 깨끗해요 · 동전 +15%', k:.15}, mist:{name:'걷히는 아침 안개', d:'곡 처음엔 짙은 아침 안개 때문에 음표가 흐름의 앞 35%에서야 보이다가, 곡이 흐를수록 안개가 걷혀 끝에는 다 보여요 · 첫 마디들을 박자로 버텨요 · 짙어지는 안개의 반대 · 동전 +15%', k:.15}, fog:{name:'짙어지는 안개', d:'곡이 흐를수록 안개가 판정선 쪽으로 다가와, 끝에는 음표가 흐름의 앞 40%에서야 보여요 · 판정은 그대로 · 동전 +20%', k:.2}, tame:{name:'길들어 가는 판정', d:'곡 처음엔 새로 깎은 연필처럼 완벽 판정 폭이 0.65배로 좁다가, 곡이 흐를수록 길들어 넓어져 끝에는 제 폭이 돼요 · 첫 마디들을 또렷이 맞혀요 · 닳아 가는 판정의 반대 · 동전 +15%', k:.15}, breath:{name:'숨 쉬는 판정', d:'8초마다 숨을 들이쉬고 내쉬듯 완벽 판정 폭이 제 폭에서 0.65배까지 좁아졌다 다시 넓어져요 · 숨을 내쉴 때 더 또렷이 맞혀요 · 동전 +15%', k:.15}, picky:{name:'까다로운 상자', d:'파란 상자(뛰기) 음표만 완벽 판정 폭이 0.6배로 좁아요 · 주황 풍선(터뜨리기)은 그대로예요 · 상자 박자를 더 또렷이 · 동전 +15%', k:.15}, nerve:{name:'떨리는 손', d:'체력이 줄수록 손이 떨려 완벽 판정 폭이 좁아져요(체력 50이면 0.8배, 바닥이면 0.6배) · 놓침이 놓침을 부르니 체력을 높게 지켜요 · 동전 +15%', k:.15}, rattle:{name:'흔들린 마음', d:'완벽이 아닌 판정(좋아요 이하·놓침)이 나오면 다음 음표 3개는 완벽 판정 폭이 0.6배로 좁아져요 · 한 번 흔들리면 금방 다시 다잡아요 · 동전 +15%', k:.15}, dense:{name:'빽빽한 판정', d:'바로 앞 음표와 그 곡 보통 간격보다 훨씬 바짝(0.75배 안) 붙어 오는 음표는 완벽 판정 폭이 0.6배로 좁아요 · 연타 구간에서 서두르지 말고 또박또박 · 몰려 오는 음표가 10개 넘는 곡이어야 완주로 쳐요 · 동전 +15%', k:.15}, rest:{name:'쉼 뒤 판정', d:'바로 앞 음표와 그 곡 보통 간격보다 한참(1.5배 넘게) 떨어져 쉼 뒤에 오는 음표는 완벽 판정 폭이 0.6배로 좁아요 · 쉬는 동안 박자를 속으로 세어요(빽빽한 판정의 반대) · 쉼 뒤 음표가 6개 넘는 곡이어야 완주로 쳐요 · 동전 +15%', k:.15}, sprout:{name:'자라는 새싹', d:'곡 처음엔 최대 체력이 40뿐이다가 곡이 흐를수록 새싹처럼 자라 끝에는 100이 돼요 · 첫 마디들의 놓침이 가장 아파요 · 꺼져 가는 촛불의 반대 · 동전 +15%', k:.15}, wave:{name:'울렁 흐름', d:'음표가 빨라졌다 느려졌다 출렁이며 흘러와요 · 눈 말고 박자를 믿어요 · 동전 +25%', k:.25}};
const modOn = id => mode === 'song' && !!(save.mods && save.mods[id]);
const PATCH_SAFE = .16, PATCH_BARS = 4; // 안대 무대: 네 마디마다 가리는 줄(뛰기 0·터뜨리기 1)이 번갈아 바뀌고, 그 줄 음표는 판정선 앞 16%까지만 보여요
const PHANTOM_P = .2, PHANTOM_SAFE = .14; // 유령 무대: 음표마다 정해진 해시로 약 20%가 판정선 앞 14%까지 안 보여요
const CLOUD_LO = .3, CLOUD_HI = .55, CLOUD_E = .05; // 구름 무대: 흐름의 30%~55% 자리를 지나는 동안 음표가 구름 뒤로 숨어요(가장자리 5%는 흐려짐)
const FOG_MIN = .4, FOG_E = .08; // 짙어지는 안개: 음표가 보이는 거리(흐름 비율)가 곡 처음 1 → 끝 0.4로 줄어요
const SPLAT_LO = .3, SPLAT_HI = .7, SPLAT_W = .07, SPLAT_E = .03, SPLAT_T = 4, SPLAT_MAX = 3; // 먹물 얼룩 무대: 놓칠 때마다 흐름 30~70% 어딘가 폭 14% 얼룩이 4초 동안 음표를 가려요
function splatAdd(n){ if(!T) return; const now = songNow(); T.splats = (T.splats || []).filter(o => o.until > now); if(T.splats.length >= SPLAT_MAX) T.splats.shift(); const h = Math.abs(Math.sin(n.t * 131.71 + (n.lane || 0) * 3.7) * 43758.5453) % 1; T.splats.push({c: SPLAT_LO + (SPLAT_HI - SPLAT_LO) * h, until: now + SPLAT_T, s: h}); save.stats.splatMarks = (save.stats.splatMarks || 0) + 1; }
function splatA(f, now){ let a = 1; for(const o of (T && T.splats) || []){ if(o.until <= now) continue; const d = Math.abs(f - o.c); a *= d >= SPLAT_W + SPLAT_E ? 1 : d > SPLAT_W ? (d - SPLAT_W) / SPLAT_E : 0; } return a; }
function fogEdge(){ const end = T && T.notes.length ? T.notes[T.notes.length - 1].t : 1; return 1 - (1 - FOG_MIN) * Math.max(0, Math.min(1, songNow() / Math.max(1, end))); }
const MIST_MIN = .35; // 걷히는 아침 안개: 보이는 거리가 곡 처음 0.35 → 끝 1로 늘어요 (짙어지는 안개의 반대)
function mistEdge(){ const end = T && T.notes.length ? T.notes[T.notes.length - 1].t : 1; return MIST_MIN + (1 - MIST_MIN) * Math.max(0, Math.min(1, songNow() / Math.max(1, end))); }
function mistA(f){ const e = mistEdge(); return f >= e ? 0 : f > e - FOG_E ? (e - f) / FOG_E : 1; }
function fogA(f){ const e = fogEdge(); return f >= e ? 0 : f > e - FOG_E ? (e - f) / FOG_E : 1; }
function cloudA(f){ if(f <= CLOUD_LO - CLOUD_E || f >= CLOUD_HI + CLOUD_E) return 1; if(f < CLOUD_LO) return (CLOUD_LO - f) / CLOUD_E; if(f > CLOUD_HI) return (f - CLOUD_HI) / CLOUD_E; return 0; }
function phantomN(n){ return Math.abs(Math.sin(n.t * 97.31 + (n.lane || 0) * 7.13) * 43758.5453) % 1 < PHANTOM_P; }
function patchLane(n){ return Math.floor(Math.floor((n.beat || 0) / 4) / PATCH_BARS) % 2; }
function modAlpha(n, now, ahead){
  const f = (n.t - now) / ahead; let a = shdPass ? SHD_A : 1;
  if(modOn('sudden')) a *= f > .62 ? 0 : f > .52 ? (.62 - f) / .1 : 1;
  if(modOn('fade')) a *= f < .2 ? 0 : f < .36 ? (f - .2) / .16 : 1;
  if(modOn('blinds') && f > BLIND_SAFE){ const b = ((f - BLIND_SAFE) * BLIND_N) % 1; a *= b < .5 ? 1 : b < .58 ? 1 - (b - .5) / .08 : b > .92 ? (b - .92) / .08 : 0; } // 블라인드: 틈(반)만 보이고 살대 뒤는 가려져요
  if(modOn('patch') && f > PATCH_SAFE && n.lane === patchLane(n)) a *= f < PATCH_SAFE + .06 ? 1 - (f - PATCH_SAFE) / .06 : 0; // 안대 무대: 네 마디마다 한 줄씩 번갈아 판정선 앞까지 가려요
  if(modOn('mist')) a *= mistA(f); // 걷히는 아침 안개: 곡이 흐를수록 보이는 거리가 늘어요
  if(modOn('fog')) a *= fogA(f); // 짙어지는 안개: 곡이 흐를수록 보이는 거리가 줄어요
  if(modOn('splat')) a *= splatA(f, now); // 먹물 얼룩 무대: 놓친 뒤 4초 동안 얼룩 자리를 지나는 음표가 가려져요
  if(modOn('cloud')) a *= cloudA(f); // 구름 무대: 가운데 띠를 지나는 동안 숨어요
  if(modOn('phantom') && f > PHANTOM_SAFE && phantomN(n)) a *= f < PHANTOM_SAFE + .06 ? 1 - (f - PHANTOM_SAFE) / .06 : 0; // 유령 무대: 다섯에 하나쯤 판정선 앞까지 숨어요
  if(modOn('strobe') && f > STROBE_SAFE){ const q = ((now % STROBE_P) + STROBE_P) % STROBE_P / STROBE_P; a *= q < STROBE_ON ? 1 : q < STROBE_ON + .1 ? 1 - (q - STROBE_ON) / .1 : 0; } // 번쩍 조명: 주기마다 앞쪽만 켜져요
  return a;
}
function drawShieldIcon(x, y, r, c){ ctx.fillStyle = c; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r * .9, y - r * .6); ctx.quadraticCurveTo(x + r * .85, y + r * .6, x, y + r * 1.1); ctx.quadraticCurveTo(x - r * .85, y + r * .6, x - r * .9, y - r * .6); ctx.closePath(); ctx.fill(); ctx.stroke(); }
const BULL_IN = .5, BULL_PTS = 600, BULL_NEAR = 150; // 과녁 음표: 완벽 폭의 가운데 절반 안이면 정중앙 +600, 그 밖 완벽은 +150
const CROWN_P = 100; // 왕관 음표: 왕관을 쓰고 있는 동안 완벽마다 +100
function crownDrop(){ if(!T || !(T.crownN > 0)) return; const n = T.crownN - 1; T.crownN = 0; save.stats.crownBest = Math.max(save.stats.crownBest || 0, n); pops.push({s:'왕관이 떨어졌어요 · 완벽 ' + n + '번 이어 갔어요', t:.7, max:.7}); }
function drawLanternIcon(x, y, r){ ctx.save(); ctx.translate(x, y + Math.sin(performance.now() / 260) * 1.2); ctx.fillStyle = '#5A3A1A'; ctx.fillRect(-r * .35, -r * 1.15, r * .7, r * .22); ctx.fillRect(-r * .35, r * .9, r * .7, r * .22); const g = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 1.6); g.addColorStop(0, 'rgba(255,200,80,.55)'); g.addColorStop(1, 'rgba(255,200,80,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 1.6, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#E8452C'; ctx.beginPath(); ctx.ellipse(0, 0, r * .8, r, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#9A2A14'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.strokeStyle = 'rgba(255,220,150,.8)'; ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(0, r); ctx.moveTo(-r * .45, -r * .85); ctx.quadraticCurveTo(-r * .7, 0, -r * .45, r * .85); ctx.moveTo(r * .45, -r * .85); ctx.quadraticCurveTo(r * .7, 0, r * .45, r * .85); ctx.stroke(); ctx.restore(); }
function drawBullIcon(x, y, r){ ctx.save(); ctx.translate(x, y); const c = ['#E0352B', '#FFFFFF', '#E0352B', '#FFFFFF']; for(let i = 0; i < 4; i++){ ctx.fillStyle = c[i]; ctx.beginPath(); ctx.arc(0, 0, r * (1 - i * .24), 0, Math.PI * 2); ctx.fill(); } ctx.strokeStyle = '#8A1A12'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = '#FFC233'; ctx.beginPath(); ctx.arc(0, 0, r * .18, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
function drawCrownIcon(x, y, r){ ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(performance.now() / 320) * .12); ctx.fillStyle = '#FFC233'; ctx.strokeStyle = '#B07A00'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-r, r * .55); ctx.lineTo(-r, -r * .35); ctx.lineTo(-r * .5, r * .1); ctx.lineTo(0, -r * .7); ctx.lineTo(r * .5, r * .1); ctx.lineTo(r, -r * .35); ctx.lineTo(r, r * .55); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#E0352B'; ctx.beginPath(); ctx.arc(0, r * .2, r * .16, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
const KEY_PTS = 1500; // 열쇠·자물쇠 음표: 열쇠·자물쇠 둘 다 완벽이면 +1500
const DICE_PTS = 200, DICE_LIFE = 5, DICE_COMBO = 3, DICE_SIX = 1000; // 주사위 음표: 완벽이면 1~2 +200 · 3~4 체력 +5 · 5 콤보 +3 · 6 +1000
function drawDiceIcon(x, y, r){ ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(performance.now() / 300) * .25); ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#3A3F55'; ctx.lineWidth = 1.6; roundRect(-r, -r, r * 2, r * 2, r * .35); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#E0352B'; for(const [px, py] of [[-.5, -.5], [.5, .5], [0, 0], [.5, -.5], [-.5, .5]]){ ctx.beginPath(); ctx.arc(px * r, py * r, r * .17, 0, TAU); ctx.fill(); } ctx.restore(); }
const ROSE_P = 400, ROSE_THORN = 6; // 장미 음표: 완벽이면 +400, 좋아요 이하면 체력 -6(콤보는 그대로)
function drawKeyIcon(x, y, r){ ctx.save(); ctx.translate(x, y); ctx.rotate(-.6 + Math.sin(performance.now() / 260) * .15); ctx.strokeStyle = '#B07A00'; ctx.fillStyle = '#FFD23F'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(-r * .45, 0, r * .45, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-r * .45, 0, r * .16, 0, TAU); ctx.fill();
  ctx.fillStyle = '#FFD23F'; ctx.fillRect(0, -r * .13, r, r * .26); ctx.strokeRect(0, -r * .13, r, r * .26); ctx.fillRect(r * .6, r * .1, r * .18, r * .3); ctx.fillRect(r * .85, r * .1, r * .15, r * .22); ctx.restore(); }
function drawLockIcon(x, y, r, on){ ctx.save(); ctx.translate(x, y); ctx.strokeStyle = on ? '#B07A00' : '#7A8094'; ctx.lineWidth = r * .22; ctx.beginPath(); ctx.arc(0, -r * .2, r * .45, Math.PI, 0); ctx.stroke(); ctx.fillStyle = on ? '#FFD23F' : '#C9CEDB'; ctx.lineWidth = 1.6; roundRect(-r * .7, -r * .2, r * 1.4, r * 1.05, r * .2); ctx.fill(); ctx.stroke(); ctx.fillStyle = on ? '#8A5A00' : '#5A6074'; ctx.beginPath(); ctx.arc(0, r * .25, r * .16, 0, TAU); ctx.fill(); ctx.fillRect(-r * .06, r * .25, r * .12, r * .32); ctx.restore(); }
function drawRoseIcon(x, y, r){ ctx.save(); ctx.strokeStyle = '#2E9E4A'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y + r * .2); ctx.lineTo(x, y + r * 1.1); ctx.stroke(); ctx.fillStyle = '#34C759'; ctx.beginPath(); ctx.ellipse(x + r * .35, y + r * .75, r * .32, r * .15, -.5, 0, TAU); ctx.fill();
  ctx.fillStyle = '#FF4F7B'; for(let i = 0; i < 5; i++){ const a = i / 5 * TAU - Math.PI / 2; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * .38, y - r * .1 + Math.sin(a) * r * .38, r * .38, 0, TAU); ctx.fill(); } ctx.fillStyle = '#C21E4B'; ctx.beginPath(); ctx.arc(x, y - r * .1, r * .3, 0, TAU); ctx.fill(); ctx.restore(); }
const SEED_N = 10, SEED_BLOOM = 2000; // 씨앗 음표: 완벽이면 심고, 그 뒤 완벽 10번 이으면 꽃 +2000, 그 전에 좋아요 이하·놓침이면 시들어요
function seedWither(){ if(!T || !(T.seedN > 0)) return; T.seedN = 0; save.stats.seedWither = (save.stats.seedWither || 0) + 1; pops.push({s:'씨앗이 시들었어요', t:.6, max:.6}); }
function drawSeedIcon(x, y, r, g){ ctx.save(); ctx.fillStyle = '#8B5A2B'; ctx.beginPath(); ctx.ellipse(x, y + r * .45, r * .55, r * .4, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#2E9E4A'; ctx.lineWidth = 2; ctx.lineCap = 'round'; const h = r * (.5 + (g || 0) * .9); ctx.beginPath(); ctx.moveTo(x, y + r * .2); ctx.lineTo(x, y + r * .2 - h); ctx.stroke(); ctx.fillStyle = '#34C759'; ctx.beginPath(); ctx.ellipse(x - r * .38, y + r * .2 - h * .75, r * .4, r * .2, -.5, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(x + r * .38, y + r * .2 - h * .95, r * .4, r * .2, .5, 0, TAU); ctx.fill(); ctx.restore(); }
function drawSeedHud(now){ if(!T || !(T.seedN > 0)) return; const x = hitX() - 86, y = laneY(0) - 140 + Math.sin(now * 4) * 2; drawSeedIcon(x, y, 9, (T.seedN - 1) / SEED_N); ctx.save(); ctx.fillStyle = '#1F7A36'; ctx.font = '800 12px ' + FONT; ctx.textAlign = 'left'; ctx.fillText('🌱 ' + (T.seedN - 1) + '/' + SEED_N, x + 12, y + 5); ctx.restore(); }
const CRACK_K = 10, CRACK_MAX = 3000; // 폭죽 음표: 완벽이면 지금 콤보 × 10 점수(최대 3000)
function drawCrackerIcon(x, y, r, now){ ctx.save(); ctx.translate(x, y); ctx.rotate(-.5); ctx.fillStyle = '#FF4FA3'; ctx.strokeStyle = '#B0206B'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(-r * .38, -r * .6, r * .76, r * 1.5, 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-r * .38, -r * .05, r * .76, r * .22);
  ctx.strokeStyle = '#8A5A2B'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(0, -r * .6); ctx.quadraticCurveTo(r * .3, -r * .95, r * .1, -r * 1.15); ctx.stroke(); const tw = .6 + .4 * Math.sin(now * 20); ctx.fillStyle = '#FFD23F'; ctx.beginPath(); ctx.arc(r * .1, -r * 1.2, r * .22 * tw + 1, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
const BLAZE_N = 8; // 불꽃 음표: 완벽이면 다음 8번 맞힐 때 점수 두 배
function drawBlazeIcon(x, y, r){ ctx.save(); ctx.fillStyle = '#FF7A1A'; ctx.strokeStyle = '#B23A00'; ctx.lineWidth = 1.5; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x, y - r * 1.1); ctx.quadraticCurveTo(x + r * .95, y - r * .1, x + r * .55, y + r * .65); ctx.quadraticCurveTo(x, y + r * 1.05, x - r * .55, y + r * .65); ctx.quadraticCurveTo(x - r * .9, y, x - r * .2, y - r * .35); ctx.quadraticCurveTo(x - r * .1, y - r * .75, x, y - r * 1.1); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#FFE14D'; ctx.beginPath(); ctx.ellipse(x, y + r * .35, r * .3, r * .42, 0, 0, TAU); ctx.fill(); ctx.restore(); }
function drawBlazeHud(now){ if(!T || !(T.blazeN > 0)) return; const x = hitX() - 86, y = laneY(0) - 110 + Math.sin(now * 5) * 3; drawBlazeIcon(x, y, 9); ctx.save(); ctx.fillStyle = '#C24A00'; ctx.font = '800 12px ' + FONT; ctx.textAlign = 'left'; ctx.fillText('×2 · ' + T.blazeN, x + 12, y + 5); ctx.restore(); }
const BOLT_N = 5; // 번개 음표: 완벽이면 콤보가 한 번에 +5(제 몫 포함)
function drawBoltIcon(x, y, r){ ctx.save(); ctx.fillStyle = '#FFCC00'; ctx.strokeStyle = '#A67C00'; ctx.lineWidth = 1.5; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x + r * .25, y - r); ctx.lineTo(x - r * .55, y + r * .15); ctx.lineTo(x - r * .02, y + r * .15); ctx.lineTo(x - r * .3, y + r); ctx.lineTo(x + r * .6, y - r * .2); ctx.lineTo(x + r * .05, y - r * .2); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
const MAG_N = 3; // 자석 음표: 다음 '좋아요' 3번을 '완벽'으로
function drawMagnetIcon(x, y, r){ ctx.save(); ctx.lineCap = 'butt'; ctx.strokeStyle = '#FF3B30'; ctx.lineWidth = r * .7; ctx.beginPath(); ctx.arc(x, y, r, Math.PI, 0, false); ctx.stroke(); ctx.strokeStyle = '#E8ECF2'; ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x - r, y + r * .6); ctx.moveTo(x + r, y); ctx.lineTo(x + r, y + r * .6); ctx.stroke(); ctx.restore(); }
function drawMagnetHud(now){ if(!T || !(T.magN > 0)) return; const x = hitX() + 34, y = laneY(0) - 96 + Math.sin(now * 4 + 1) * 3; ctx.save(); drawMagnetIcon(x, y, 9); ctx.fillStyle = '#C62D23'; ctx.font = '800 12px ' + FONT; ctx.textAlign = 'left'; ctx.fillText('×' + T.magN, x + 12, y + 5); ctx.restore(); }
function drawShieldHud(now){ if(!T || !T.shield) return; const x = hitX(), y = laneY(0) - 96 + Math.sin(now * 4) * 3; ctx.save(); ctx.globalAlpha = .9; const gl = ctx.createRadialGradient(x, y, 2, x, y, 26); gl.addColorStop(0, 'rgba(58,160,255,.45)'); gl.addColorStop(1, 'rgba(58,160,255,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y, 26, 0, TAU); ctx.fill(); drawShieldIcon(x, y, 13, '#3AA0FF'); ctx.restore(); }
function drawDim(beat){ // 어두운 무대: 판정선 둘레만 조명이 비추고 박자마다 살짝 넓어져요
  const cx = hitX() + W * .08, cy = H * .55, pulse = 1 - (beat % 1); const R = Math.min(W, 900) * (DIM_R + .04 * pulse * pulse);
  ctx.save(); const g = ctx.createRadialGradient(cx, cy, R * .55, cx, cy, R); g.addColorStop(0, 'rgba(10,12,24,0)'); g.addColorStop(1, 'rgba(10,12,24,.93)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore(); }
const DIM_R = .36;
const GLASS_K = 2; // 유리 몸: 놓칠 때 체력 피해 두 배
const STING_G = 2, STING_O = 5; // 따끔 판정: 좋아요·보통 판정마다 체력이 줄어요(1 아래로는 안 내려가요)
const DRAIN_R = 1.2, DRAIN_MIN = 20; // 흘러내리는 체력: 곡이 흐르는 동안 1초에 1.2씩, 20 아래로는 안 줄어요
const TILT_A = .13, TILT_P = 7; // 기울어진 무대: 판정선을 축으로 최대 0.13라디안(약 7.5도), 7초에 한 번 시소처럼
const SHD_DX = 38, SHD_A = .3; // 그림자 악보: 흐린 그림자가 38px(±12) 앞서 달려와요
let shdPass = false;
function shadowDx(now){ return SHD_DX + Math.sin(now * TAU / 5.3) * 12; }
function drawGray(){ const x0 = Math.max(0, hitX() - 70), y0 = Math.max(0, laneY(1) - 80), y1 = groundY() + 24; ctx.save(); ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = '#808080'; ctx.fillRect(x0, y0, W - x0, y1 - y0); ctx.restore(); } // 흑백 악보: 음표 띠의 색을 빼요
function tiltAng(now){ return Math.sin(now * TAU / TILT_P) * TILT_A + Math.sin(now * TAU / (TILT_P * .37)) * TILT_A * .25; }
const QUAKE_A = 9; // 쿵쿵 무대: 박자마다 최대 9px 흔들렸다 가라앉아요
function quakeOff(now){ const q = ((timeBeat(T, now) % 1) + 1) % 1, p = Math.pow(1 - q, 2.5); return [Math.sin(now * 47) * QUAKE_A * p, Math.cos(now * 39) * QUAKE_A * .7 * p]; }
const PULSE_A = .16, PULSE_NEAR = .08, PULSE_FAR = .3; // 두근 흐름: 박자마다 판정선에서 먼 음표일수록 16%까지 밀려났다 돌아와요
function pulseX(x, hx, n, now, ahead){ const f = (n.t - now) / ahead, k = Math.max(0, Math.min(1, (f - PULSE_NEAR) / (PULSE_FAR - PULSE_NEAR))); if(!k) return x; const q = ((timeBeat(T, now) % 1) + 1) % 1, p = Math.pow(1 - q, 3); return hx + (x - hx) * (1 + PULSE_A * p * k); }
const TINY_S = .45, TINY_NEAR = .05, TINY_FAR = .14; // 작은 음표: 판정선 앞 14%까지는 0.45배, 5%에서 제 크기
function tinyK(n, now, ahead){ const f = (n.t - now) / ahead; return f <= TINY_NEAR ? 1 : f >= TINY_FAR ? TINY_S : 1 - (1 - TINY_S) * (f - TINY_NEAR) / (TINY_FAR - TINY_NEAR); }
const BOB_A = 26, BOB_W = 4.2; // 출렁 음표: 최대 26px, 판정선 앞 10%부터는 제자리
function bobY(n, now, ahead){ const f = (n.t - now) / ahead, k = Math.max(0, Math.min(1, (f - .1) / .3)); return Math.sin(now * BOB_W + n.t * 2.7) * BOB_A * k; }
const STROBE_P = .6, STROBE_ON = .4, STROBE_SAFE = .14;
const SNAIL_K = .5, SNAIL_V = .42; // 달팽이 음표: 판정 .5초 전까지는 0.42배 느리게
const COMET_K = .55, COMET_V = 2.4, BLIND_SAFE = .14, BLIND_N = 5;
// 울렁 흐름: 판정선에서 0이고 늘 앞으로만 가지만, 거리마다 빨라졌다 느려졌다 해요(기울기 0.42~1.58)
const BRK_NEAR = .45, BRK_D = .8; // 브레이크 흐름: 판정선 앞 0.8초 안은 기울기 0.45에서 1.55로, 그 밖은 그대로(값은 이어짐)
function brakeDt(d){ const a = Math.abs(d); return a >= BRK_D ? d : d * (BRK_NEAR + (1 - BRK_NEAR) * a / BRK_D); }
const WAVE_A = .18, WAVE_W = 3.2, CHOP_HZ = 8; // 끊기는 흐름: 음표 위치를 1/8초 단위로만 갱신(실제 판정 시각은 그대로)
function flowDt(dt){ let d = dt; if(state === 'play' && modOn('chop')) d += frameNow - Math.floor(frameNow * CHOP_HZ) / CHOP_HZ;
  if(state === 'play' && T && T.sofs && T.sofs.length){ const lo = Math.min(frameNow, frameNow + dt), hi = Math.max(frameNow, frameNow + dt); for(const z of T.sofs){ const ov = Math.min(hi, z.t1) - Math.max(lo, z.t0); if(ov > 0) d += Math.sign(dt) * ov * (z.k - 1); } }
  if(state === 'play' && modOn('brake')) d = brakeDt(d);
  return state === 'play' && modOn('wave') ? d + WAVE_A * Math.sin(d * WAVE_W) : d; }
const SOF_SLOW = .55, SOF_FAST = 1.6, GLISS_GRACE = .16; let frameNow = 0;
// 구멍 난 반주: 다섯째 마디부터 네 마디마다 뒤쪽 두 마디는 반주가 쉬어요. 음표는 그대로 와요
function gapTick(){
  if(!T || state !== 'play' || !(modOn('gaps') || modOn('silent')) || !useAudio || !actx || !save.set.music) return;
  const n = T.notes[Math.max(0, T.ni - 1)], bar = n ? Math.floor((n.beat || 0) / 4) : 0, mute = bar >= 4 && (modOn('silent') || bar % 4 >= 2);
  if(mute !== T.gapMute){ T.gapMute = mute; musicBus.gain.setTargetAtTime(mute ? 0 : .9, actx.currentTime, .06);
    if(mute && modOn('silent') && !T.gapTold){ T.gapTold = true; T.silentAt = songNow(); pops.push({s:'🤫 이제부터 반주가 꺼져요 · 머릿속 박자로!', t:1.8, max:1.8}); }
    if(mute && !T.gapTold){ T.gapTold = true; pops.push({s:'🔇 반주가 쉬어요 · 박자는 그대로!', t:1.6, max:1.6}); } }
}
function sofTick(now){ if(!T || !T.sofs || state !== 'play') return; // 변속 구간을 놓침 없이 지나면 기록
  for(const z of T.sofs){ if(!z.told && z.t0 - now < 2.2){ z.told = true; if(!save.stats.sofSeen){ save.stats.sofSeen = 1; pops.push({s:'🐢🐇 띠는 변속 구간이에요 · 흐름만 바뀌고 박자는 그대로예요', t:2.4, max:2.4}); } }
    if(!z.done && now > z.t1 + .25){ z.done = true; const ns = T.notes.filter(n => n.t >= z.t0 - .01 && n.t < z.t1); if(ns.length && ns.every(n => n.j && n.j !== 'm')){ save.stats.sofZones = (save.stats.sofZones || 0) + 1; if(save.stats.sofZones >= 15) grant('sof15'); pops.push({s:z.k < 1 ? '느린 흐름 통과!' : '빠른 흐름 통과!', t:.7, max:.7}); } } } }
function cometDt(n, dt){ if(n.snail) return dt > SNAIL_K ? SNAIL_K + (dt - SNAIL_K) * SNAIL_V : dt; return n.comet && dt > COMET_K ? COMET_K + (dt - COMET_K) * COMET_V : dt; }
function drawCometTail(x, y, n, now, sp){ // 빠를수록 긴 꼬리
  const dt = n.t - now, v = dt > COMET_K ? COMET_V : 1, len = 40 + (v - 1) * 90;
  ctx.save(); const g = ctx.createLinearGradient(x, 0, x + len, 0); g.addColorStop(0, 'rgba(130,200,255,.8)'); g.addColorStop(1, 'rgba(130,200,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.lineTo(x + len, y - 3); ctx.lineTo(x + len, y + 3); ctx.lineTo(x, y + 14); ctx.closePath(); ctx.fill();
  for(let k = 0; k < 4; k++){ const px = x + 10 + ((now * 260 + k * 37) % len), py = y + Math.sin(now * 20 + k * 2) * 8; ctx.fillStyle = 'rgba(255,255,255,' + (.8 - (px - x) / len * .8).toFixed(2) + ')'; ctx.beginPath(); ctx.arc(px, py, 2.2, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = 'rgba(90,170,255,.9)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, 27, 0, TAU); ctx.stroke(); ctx.restore();
}
function drawNotes(now, sp, stage){
  const hx = hitX(), gy = groundY(), ahead = (W - hx) / sp + .2, aheadK = T.sofs && T.sofs.length ? 1 / SOF_SLOW + .1 : 1;
  if(T.sofs) for(const z of T.sofs){ if(z.t1 < now - .5 || z.t0 - now > ahead * aheadK) continue; const x0 = Math.max(hx - 40, hx + flowDt(z.t0 - now) * sp), x1 = Math.min(W + 10, hx + flowDt(z.t1 - now) * sp); if(x1 <= x0) continue; // 변속 구간 띠
    const slow = z.k < 1, top = laneY(1) - 44, h = gy - top + 12; ctx.fillStyle = slow ? 'rgba(52,199,89,.10)' : 'rgba(255,59,48,.08)'; ctx.fillRect(x0, top, x1 - x0, h); ctx.fillStyle = slow ? 'rgba(52,199,89,.55)' : 'rgba(255,59,48,.5)'; ctx.fillRect(x0, top, 2, h); ctx.fillRect(x1 - 2, top, 2, h);
    ctx.font = '800 12px ' + FONT; ctx.textAlign = 'left'; ctx.fillStyle = slow ? '#1E8E3E' : '#C62D23'; ctx.fillText(slow ? '🐢 느리게 ×' + z.k : '🐇 빠르게 ×' + z.k, Math.max(x0 + 6, 8), top - 6); ctx.textAlign = 'center'; }
  // 박자선 (맨 무대 MOD면 박자선·판정 목표를 그리지 않아요)
  const bareOn = state === 'play' && modOn('bare');
  const b0 = Math.ceil(timeBeat(T, Math.max(0, now - .3)));
  if(!bareOn) for(let b = b0; b < b0 + 40; b++){ const t = beatTime(T, b); if(t - now > ahead * aheadK) break; const x = hx + flowDt(t - now) * sp; ctx.fillStyle = b % 4 === 0 ? 'rgba(46,47,51,.12)' : 'rgba(46,47,51,.05)'; ctx.fillRect(x - 1, gy - Math.min(190, H * .22), 2, Math.min(190, H * .22)); }
  // 판정 목표
  if(!bareOn) for(const l of [0, 1]){ const y = laneY(l), ck = cueK(l); ctx.strokeStyle = l ? 'rgba(255,159,28,.55)' : stage.acc; ctx.globalAlpha = .35 + Math.max(flash[l], ck) * .6; ctx.lineWidth = 3 + ck * 2; ctx.beginPath(); ctx.arc(hx, y, 24 + flash[l] * 6 + ck * 6, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
    if(ck >= 1 && !IS_TOUCH){ ctx.textAlign = 'center'; ctx.fillStyle = l ? '#E07A00' : stage.acc; ctx.font = '900 18px ' + FONT; ctx.fillText(l ? 'J!' : 'F!', hx, y - 34); } }
  if(state === 'play' && modOn('mist') && mistEdge() < .99){ const x0 = hx + (mistEdge() - FOG_E) * ahead * sp, top = laneY(1) - 60, bot = gy + 6; ctx.save(); // 걷히는 아침 안개: 멀어져 가는 노을빛 안개 벽
    const g = ctx.createLinearGradient(x0, 0, x0 + 90, 0); g.addColorStop(0, 'rgba(255,224,190,0)'); g.addColorStop(1, 'rgba(255,224,190,.9)'); ctx.fillStyle = g; ctx.fillRect(x0, top, 90, bot - top); ctx.fillStyle = 'rgba(255,224,190,.9)'; ctx.fillRect(x0 + 90, top, Math.max(0, W - x0 - 90), bot - top);
    ctx.fillStyle = 'rgba(217,72,15,.75)'; ctx.font = '800 13px ' + FONT; ctx.textAlign = 'left'; ctx.fillText('🌅 안개가 걷혀요', Math.min(W - 150, x0 + 100), top - 6); ctx.restore(); }
  if(state === 'play' && modOn('fog')){ const x0 = hx + (fogEdge() - FOG_E) * ahead * sp, top = laneY(1) - 60, bot = gy + 6; ctx.save(); // 짙어지는 안개: 판정선 쪽으로 다가오는 잿빛 안개 벽
    const g = ctx.createLinearGradient(x0, 0, x0 + 90, 0); g.addColorStop(0, 'rgba(206,212,218,0)'); g.addColorStop(1, 'rgba(206,212,218,.9)'); ctx.fillStyle = g; ctx.fillRect(x0, top, 90, bot - top); ctx.fillStyle = 'rgba(206,212,218,.9)'; ctx.fillRect(x0 + 90, top, Math.max(0, W - x0 - 90), bot - top);
    ctx.fillStyle = 'rgba(73,80,87,.7)'; ctx.font = '800 13px ' + FONT; ctx.textAlign = 'left'; ctx.fillText('🌫️ 안개가 다가와요', Math.min(W - 150, x0 + 100), top - 6); ctx.restore(); }
  if(state === 'play' && modOn('splat') && T.splats){ ctx.save(); const top = laneY(1) - 50, bot = gy + 2; for(const o of T.splats){ const left = o.until - now; if(left <= 0) continue; const cx = hx + o.c * ahead * sp, w = SPLAT_W * ahead * sp; ctx.globalAlpha = Math.min(1, left / .5) * .93; ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.ellipse(cx, (top + bot) / 2, w, (bot - top) / 2, 0, 0, Math.PI * 2); ctx.fill(); for(let k = 0; k < 6; k++){ const a = k * 1.05 + o.s * 6, r = 6 + 5 * ((o.s * 7 + k * .37) % 1); ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (w + 8), (top + bot) / 2 + Math.sin(a) * ((bot - top) / 2 + 6), r, 0, Math.PI * 2); ctx.fill(); } } ctx.globalAlpha = .75; ctx.fillStyle = '#212529'; ctx.font = '800 13px ' + FONT; ctx.textAlign = 'center'; const o0 = T.splats.find(o => o.until > now); if(o0) ctx.fillText('🖤 먹물 뒤에도 박자는 그대로', hx + o0.c * ahead * sp, top - 22); ctx.restore(); } // 먹물 얼룩 무대: 놓친 자리마다 검은 얼룩
  if(state === 'play' && modOn('cloud')){ const x0 = hx + CLOUD_LO * ahead * sp, x1 = hx + CLOUD_HI * ahead * sp, top = laneY(1) - 60, bot = gy + 6, tt = now * .6; ctx.save(); // 구름 무대: 흐름 가운데 뭉게구름 띠
    const g = ctx.createLinearGradient(x0 - 30, 0, x1 + 30, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.18, 'rgba(255,255,255,.92)'); g.addColorStop(.82, 'rgba(255,255,255,.92)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(x0 - 30, top, x1 - x0 + 60, bot - top);
    ctx.fillStyle = 'rgba(255,255,255,.95)'; for(let k = 0; k < 7; k++){ const cx = x0 + (x1 - x0) * (k + .5) / 7, r = 26 + 8 * Math.sin(k * 1.7 + tt); ctx.beginPath(); ctx.arc(cx, top + 8 + 6 * Math.sin(k + tt), r, 0, Math.PI * 2); ctx.arc(cx + 12, bot - 10 - 5 * Math.cos(k * 1.3 + tt), r * .8, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = 'rgba(28,126,214,.55)'; ctx.font = '800 13px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('☁️ 구름 속에서도 박자는 그대로', (x0 + x1) / 2, top - 6); ctx.restore(); }
  const tinyOn = modOn('tiny'), pulseOn = modOn('pulse'), baseTf = ctx.getTransform();
  for(let i = T.ni; i < T.notes.length; i++){
    const n = T.notes[i]; if(n.t - now > ahead * aheadK) break;
    if(n.j && !n.holding && (!n.len || n.tailDone)) continue;
    let x = hx + cometDt(n, flowDt(n.t - now)) * sp; if(pulseOn && !n.len && !n.holding) x = pulseX(x, hx, n, now, ahead); const y = laneY(n.lane) + (modOn('bob') ? bobY(n, now, ahead) : 0);
    if(tinyOn){ ctx.setTransform(baseTf); if(!n.len && !n.holding){ const k = tinyK(n, now, ahead); if(k < 1){ ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-x, -y); } } }
    if(n.hidden && !n.j) continue;
    if(n.comet && x > W + 60) continue;
    const mA = n.holding && !shdPass ? 1 : modAlpha(n, now, ahead); if(mA <= .02 && !n.holding) continue; ctx.globalAlpha = mA;
    if(n.len && n.roll){ // 연타 띠: 북 무늬 + 남은 횟수
      const x2 = hx + flowDt(n.tl - now) * sp, xs = n.holding ? hx : x, ok = n.rollN >= n.rollNeed;
      ctx.fillStyle = ok ? 'rgba(52,199,89,.35)' : 'rgba(255,59,48,.22)'; roundRect(xs, y - 13, Math.max(0, x2 - xs), 26, 13); ctx.fill();
      ctx.strokeStyle = ok ? '#34C759' : '#FF3B30'; ctx.lineWidth = 2; ctx.setLineDash([3, 6]); ctx.beginPath(); ctx.moveTo(xs, y); ctx.lineTo(x2, y); ctx.stroke(); ctx.setLineDash([]);
      for(let bx = xs + 14; bx < x2 - 6; bx += 22){ ctx.fillStyle = ok ? '#34C759' : '#FF6B5B'; ctx.beginPath(); ctx.arc(bx, y, 3, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#fff'; ctx.strokeStyle = ok ? '#34C759' : '#FF3B30'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x2, y, 10, 0, TAU); ctx.fill(); ctx.stroke();
      const lbl = n.holding ? (ok ? `✓ ${n.rollN}` : `${n.rollN}/${n.rollNeed}`) : (n.trill ? `⇅ 트릴 ${n.rollNeed}` : `연타 ${n.rollNeed}`); ctx.font = '800 13px ' + FONT; ctx.fillStyle = ok ? '#1E8E3E' : n.trill ? '#8E3FC0' : '#C0281F'; ctx.textAlign = 'center'; ctx.fillText(lbl, Math.max(xs + 30, Math.min(x2 - 20, (xs + x2) / 2)), y - 18);
      if(n.trill){ const y2 = laneY(1 - n.lane); ctx.fillStyle = 'rgba(175,82,222,.16)'; roundRect(xs, y2 - 11, Math.max(0, x2 - xs), 22, 11); ctx.fill(); ctx.strokeStyle = 'rgba(175,82,222,.55)'; ctx.lineWidth = 2; ctx.beginPath(); for(let bx = xs; bx < x2; bx += 22){ ctx.moveTo(bx, y); ctx.lineTo(Math.min(x2, bx + 11), y2); ctx.lineTo(Math.min(x2, bx + 22), y); } ctx.stroke();
        if(n.holding){ ctx.fillStyle = '#AF52DE'; ctx.beginPath(); ctx.arc(hx, n.trillLast === n.lane ? y2 : y, 7, 0, TAU); ctx.fill(); } }
      if(n.holding){ ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx, y, 12, 0, TAU); ctx.fill(); continue; }
    }
    else if(n.len && n.gliss){ // 글리산도: 줄을 따라가다 가운데서 반대 줄로 비스듬히 미끄러져요
      const x2 = hx + flowDt(n.tl - now) * sp, xg = hx + flowDt(n.gt - now) * sp, y2 = laneY(n.glane), xs = n.holding ? hx : x, past = now >= n.gt;
      ctx.strokeStyle = 'rgba(0,166,214,.38)'; ctx.lineWidth = 18; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
      if(!past){ ctx.moveTo(xs, y); ctx.lineTo(Math.max(xs, xg - 22), y); ctx.lineTo(xg + 22, y2); ctx.lineTo(x2, y2); } else { ctx.moveTo(xs, y2); ctx.lineTo(x2, y2); } ctx.stroke();
      ctx.strokeStyle = '#00A6D6'; ctx.lineWidth = 3; ctx.setLineDash([6, 6]); ctx.beginPath(); if(!past){ ctx.moveTo(Math.max(xs, xg - 22), y); ctx.lineTo(xg + 22, y2); } ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#00A6D6'; ctx.beginPath(); ctx.arc(x2, y2, 9, 0, TAU); ctx.fill(); if(!past){ ctx.font = '800 12px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('글리산도', xg, Math.min(y, y2) - 16); }
      if(n.holding){ ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx, past ? y2 : y, 12, 0, TAU); ctx.fill(); continue; }
    }
    else if(n.len){
      const x2 = hx + flowDt(n.tl - now) * sp, xs = n.holding ? hx : x;
      ctx.fillStyle = n.lane ? 'rgba(255,159,28,.35)' : hexA(stage.acc, .3); roundRect(xs, y - 9, Math.max(0, x2 - xs), 18, 9); ctx.fill();
      ctx.fillStyle = n.lane ? '#FF9F1C' : stage.acc; ctx.beginPath(); ctx.arc(x2, y, 9, 0, TAU); ctx.fill();
      if(n.rel){ ctx.fillStyle = '#fff'; ctx.strokeStyle = '#34C759'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x2, y, 12, 0, TAU); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#1E8E3E'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x2, y + 5); ctx.lineTo(x2, y - 5); ctx.moveTo(x2 - 4, y - 1); ctx.lineTo(x2, y - 5); ctx.lineTo(x2 + 4, y - 1); ctx.stroke(); }
      if(n.holding){ ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx, y, 12, 0, TAU); ctx.fill(); continue; }
    }
    if(n.j) continue;
    if(n.mate && n.lane === 0 && !n.mate.j){ // 쌍음: 두 음표를 잇는 금빛 현
      const y1 = laneY(1), wv = Math.sin(now * 30 + i) * 2; ctx.lineCap = 'round'; for(const [w, c] of [[11, 'rgba(255,200,60,.25)'], [5, 'rgba(255,196,40,.95)'], [1.6, 'rgba(255,255,230,.95)']]){ ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, gy - 46); ctx.quadraticCurveTo(x + wv, (gy - 46 + y1) / 2, x, y1 + 20); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(255,196,40,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, gy + 2, 30, 7, 0, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#FFD23F'; ctx.beginPath(); ctx.arc(x, (gy - 46 + y1) / 2, 7, 0, TAU); ctx.fill(); }
    let eA = 1; if(n.echoOf){ if(!n.echoOf.j) eA = .1; else { if(!n.echoRev){ n.echoRev = now; if(!save.stats.echoSeen){ save.stats.echoSeen = 1; persist(); pops.push({s:'메아리 음표 · 앞 음표를 치면 나타나요', t:1.4, max:1.4}); } } eA = Math.min(1, .3 + (now - n.echoRev) * 6); }
      ctx.save(); ctx.globalAlpha = mA * (n.echoOf.j ? Math.max(0, 1 - (now - (n.echoRev || now)) * 2.2) : .55); ctx.strokeStyle = '#00B3A4'; ctx.lineWidth = 2.5; ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.arc(x, y, 22 + (n.echoOf.j ? (now - n.echoRev) * 40 : Math.sin(now * 6 + i) * 2), 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); }
    if(n.echoSrc && !n.j){ ctx.save(); ctx.globalAlpha = mA * .85; ctx.strokeStyle = '#00B3A4'; ctx.lineWidth = 2; for(let q = 1; q <= 3; q++){ ctx.globalAlpha = mA * (.9 - q * .22); ctx.beginPath(); ctx.arc(x + 4, y, 10 + q * 5, -.7, .7); ctx.stroke(); } ctx.restore(); }
    ctx.globalAlpha = (n.ghost ? ghostA(n, now) : 1) * mA * eA;
    if(n.ghost) drawGhostSpark(x, y, n, now, i);
    if(n.shield && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); ctx.save(); drawShieldIcon(x, cy, 10, '#3AA0FF'); ctx.restore(); }
    if(n.magnet && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawMagnetIcon(x, cy, 9); }
    if(n.bolt && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawBoltIcon(x, cy, 10); }
    if(n.cracker && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40) + Math.sin(now * 8 + i) * 2; drawCrackerIcon(x, cy, 10, now); }
    if(n.blaze && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40) + Math.sin(now * 8 + i) * 2; drawBlazeIcon(x, cy, 10); }
    if(n.dice && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40) + Math.sin(now * 7 + i) * 2; drawDiceIcon(x, cy, 11); }
    if(n.chime && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40) + Math.sin(now * 5 + i) * 2; drawChimeIcon(x, cy, 10); }
    if(n.feather && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40) + Math.sin(now * 4 + i) * 3; drawFeatherIcon(x, cy, 10); }
    if(n.sand && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawSandIcon(x, cy, 9); }
    if(n.torch && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawTorchIcon(x, cy, 9); }
    if(n.lily && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawLilyIcon(x, cy, 10); }
    if(n.libra && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawLibraIcon(x, cy, 10); }
    if(n.pearl && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawPearlIcon(x, cy, 9); }
    if(n.sunrise && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawSunIcon(x, cy, 10); }
    if(n.bamboo && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawBambooIcon(x, cy, 10); }
    if(n.stacc && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawStaccIcon(x, cy, 10); }
    if(n.breeze && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawBreezeIcon(x, cy, 10); }
    if(n.swing && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawSwingIcon(x, cy, 10); }
    if(n.shower && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawShowerIcon(x, cy, 10); }
    if(n.bench && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawBenchIcon(x, cy, 10); }
    if(n.dew && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawDewIcon(x, cy, 10); }
    if(n.tenuto && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawTenIcon(x, cy, 10); }
    if(n.hare && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawHareIcon(x, cy, 10); }
    if(n.turtle && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawTurtleIcon(x, cy, 10); }
    if(n.decade && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawDecadeIcon(x, cy, 10); }
    if(n.nest && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawNestIcon(x, cy, 10); }
    if(n.tumble && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawTumbleIcon(x, cy, 10); }
    if(n.pend && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawPendIcon(x, cy, 10); }
    if(n.ladder && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawLadderIcon(x, cy, 10); }
    if(n.icicle && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawIceIcon(x, cy, 10); }
    if(n.calm && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawCalmIcon(x, cy, 10); }
    if(n.mirror && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawMirrorIcon(x, cy, 10); }
    if(n.compass && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawCompassIcon(x, cy, 10); }
    if(n.needle && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawNeedleIcon(x, cy, 10); }
    if(n.hop && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawHopIcon(x, cy, 9); }
    if(n.kite && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawKiteIcon(x, cy, 9); }
    if(n.clock && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawClockIcon(x, cy, 9); }
    if(n.snow && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawSnowIcon(x, cy, 10, T.snowN || 0); }
    if(n.gem && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40) + Math.sin(now * 5 + i) * 2; drawGemIcon(x, cy, 10); }
    if(n.tuner && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40) + Math.sin(now * 5 + i) * 2; drawTunerIcon(x, cy, 10); }
    if(n.lantern && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40) + Math.sin(now * 5 + i) * 2; drawLanternIcon(x, cy, 10); }
    if(n.bull && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40) + Math.sin(now * 5 + i) * 2; drawBullIcon(x, cy, 10); }
    if(n.crown && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40) + Math.sin(now * 6 + i) * 2; drawCrownIcon(x, cy, 11); }
    if(n.key && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40) + Math.sin(now * 7 + i) * 2; drawKeyIcon(x, cy, 11); }
    if(n.lock && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); drawLockIcon(x, cy, 10, !!n.armed); }
    if(n.rose && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40) + Math.sin(now * 8 + i) * 2; drawRoseIcon(x, cy, 11); }
    if(n.seed && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40) + Math.sin(now * 8 + i) * 2; drawSeedIcon(x, cy, 14, .35); }
    if(n.accent && !n.j){ const cy = (n.lane === 0 ? gy - 70 : y - 40); ctx.save(); ctx.strokeStyle = '#FF6B3D'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x - 9, cy - 7); ctx.lineTo(x + 9, cy); ctx.lineTo(x - 9, cy + 7); ctx.stroke(); ctx.restore(); }
    if(n.gold){ const cy = (n.lane === 0 ? gy - 70 : y - 40) + Math.sin(now * 5 + i) * 3, sq = Math.abs(Math.cos(now * 4 + i)); ctx.save(); ctx.globalAlpha *= .9;
      const gl = ctx.createRadialGradient(x, cy, 2, x, cy, 22); gl.addColorStop(0, 'rgba(255,220,90,.55)'); gl.addColorStop(1, 'rgba(255,220,90,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, cy, 22, 0, TAU); ctx.fill();
      ctx.fillStyle = '#E8A800'; ctx.beginPath(); ctx.ellipse(x + 1.5, cy, 11 * Math.max(.18, sq), 11, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#FFD23F'; ctx.beginPath(); ctx.ellipse(x, cy, 11 * Math.max(.15, sq), 11, 0, 0, TAU); ctx.fill();
      if(sq > .45){ ctx.fillStyle = '#B07A00'; ctx.font = '800 12px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('₩', x, cy + 1); ctx.textBaseline = 'alphabetic'; } ctx.restore(); }
    if(n.heart && !n.healed){ const cy = (n.lane === 0 ? gy - 78 : y - 62) + Math.sin(now * 6 + i) * 3, pu = 1 + Math.max(0, Math.sin(now * 9 + i)) * .12; ctx.save(); ctx.globalAlpha *= .95;
      const gl = ctx.createRadialGradient(x, cy, 2, x, cy, 24); gl.addColorStop(0, 'rgba(255,107,138,.5)'); gl.addColorStop(1, 'rgba(255,107,138,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, cy, 24, 0, TAU); ctx.fill();
      ctx.translate(x, cy); ctx.scale(pu, pu); const hp = r => { ctx.beginPath(); ctx.moveTo(0, r * .9); ctx.bezierCurveTo(-r * 1.4, -r * .1, -r * .7, -r * 1.1, 0, -r * .45); ctx.bezierCurveTo(r * .7, -r * 1.1, r * 1.4, -r * .1, 0, r * .9); ctx.closePath(); };
      hp(16); ctx.fillStyle = '#D93D63'; ctx.fill(); ctx.translate(-1, -1); hp(14.5); ctx.fillStyle = '#FF6B8A'; ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(-6, -6, 3.4, 2.3, -.6, 0, TAU); ctx.fill(); ctx.restore(); }
    if(n.snail && !n.j){ const sy = n.lane === 0 ? groundY() - 58 : y - 34, far = n.t - now > SNAIL_K; ctx.save(); ctx.globalAlpha *= far ? .95 : .6; ctx.fillStyle = '#C9A0FF'; ctx.beginPath(); ctx.arc(x, sy, 9, 0, TAU); ctx.fill(); ctx.strokeStyle = '#7A4FD0'; ctx.lineWidth = 2; ctx.beginPath(); for(let a2 = 0; a2 < 10; a2 += .4) ctx.lineTo(x + Math.cos(a2 + now * (far ? 1 : 6)) * a2 * .8, sy + Math.sin(a2 + now * (far ? 1 : 6)) * a2 * .8); ctx.stroke(); if(!far){ ctx.strokeStyle = 'rgba(122,79,208,.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 14, sy); ctx.lineTo(x + 34, sy); ctx.stroke(); } ctx.restore(); }
    if(n.comet && !n.j) drawCometTail(x, n.lane === 0 ? groundY() - 22 : y, n, now, sp);
    if(n.flip && !n.flipped){ drawSeesaw(x, laneY(1 - n.lane), n, now, i); continue; }
    if(n.lane === 0){ // 박자 블록: 윗면·옆면이 있는 입체 상자
      ctx.fillStyle = 'rgba(20,20,40,.12)'; ctx.beginPath(); ctx.ellipse(x + 4, gy + 2, 25, 5, 0, 0, TAU); ctx.fill();
      const d = 9, bw = 38, bh = 44, bx = x - bw / 2, by = gy - bh;
      ctx.fillStyle = shadeC(stage.acc, -.3); ctx.beginPath(); ctx.moveTo(bx + bw, by); ctx.lineTo(bx + bw + d, by - d * .7); ctx.lineTo(bx + bw + d, gy - d * .7); ctx.lineTo(bx + bw, gy); ctx.closePath(); ctx.fill();
      ctx.fillStyle = shadeC(stage.acc, .35); ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + d, by - d * .7); ctx.lineTo(bx + bw + d, by - d * .7); ctx.lineTo(bx + bw, by); ctx.closePath(); ctx.fill();
      const fg = ctx.createLinearGradient(0, by, 0, gy); fg.addColorStop(0, shadeC(stage.acc, .12)); fg.addColorStop(1, shadeC(stage.acc, -.12)); ctx.fillStyle = fg; ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = 'rgba(255,255,255,.92)'; roundRect(x - 11, by + 9, 22, 5, 2.5); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.4)'; roundRect(x - 11, by + 19, 22, 4, 2); ctx.fill(); roundRect(x - 11, by + 27, 14, 4, 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.strokeRect(bx + .5, by + .5, bw - 1, bh - 1);
    } else { // 음표 풍선: 윤기 + 끈
      const bob = Math.sin(now * 6 + i) * 3, by = y + bob;
      ctx.strokeStyle = 'rgba(120,80,30,.35)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, by + 18); ctx.quadraticCurveTo(x - 6 + Math.sin(now * 4 + i) * 4, by + 32, x - 2, by + 44); ctx.stroke();
      const bg = ctx.createRadialGradient(x - 6, by - 7, 2, x, by, 20); bg.addColorStop(0, '#FFD27A'); bg.addColorStop(.6, '#FF9F1C'); bg.addColorStop(1, '#E07800'); ctx.fillStyle = bg;
      ctx.beginPath(); ctx.ellipse(x, by, 18, 19, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#E07800'; ctx.beginPath(); ctx.moveTo(x - 3, by + 18); ctx.lineTo(x + 3, by + 18); ctx.lineTo(x, by + 22); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(x - 7, by - 8, 5, 3, -.6, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + 5, by + 6); ctx.lineTo(x + 5, by - 10); ctx.quadraticCurveTo(x + 11, by - 6, x + 12, by - 2); ctx.stroke(); ctx.lineCap = 'butt';
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x - 1, by + 6, 6, 4.5, -.4, 0, TAU); ctx.fill();
    }
  }
  if(tinyOn) ctx.setTransform(baseTf);
  ctx.globalAlpha = 1;
  drawChains(now, hx, sp, gy, ahead);
  for(let i = T.ri; i < T.rests.length; i++){
    const rs = T.rests[i]; if(rs.t - now > ahead) break; if(rs.done === 'hit') continue;
    drawRest(hx + flowDt(rs.t - now) * sp, rs, now, i);
    if(!T.restTold && rs.t - now < 2.2){ T.restTold = true; if(!save.stats.restSeen){ save.stats.restSeen = 1; pops.push({s:'쉼표는 누르지 말고 지나가요', t:1.8, max:1.8}); } }
  }
  for(let i = T.ni; i < T.notes.length; i++){ const n = T.notes[i]; if(n.t - now > 2.6) break; if(n.ghost && !T.ghostTold){ T.ghostTold = true; if(!save.stats.ghostSeen){ save.stats.ghostSeen = 1; pops.push({s:'별빛 음표는 사라져도 박자대로 눌러요', t:2, max:2}); } } }
  for(let i = T.ni; i < T.notes.length; i++){ const n = T.notes[i]; if(n.t - now > 2.4) break; if(n.flip && !T.flipTold){ T.flipTold = true; if(!save.stats.flipSeen){ save.stats.flipSeen = 1; pops.push({s:'보라 시소 음표는 마지막에 반대 줄로 뒤집혀요', t:2, max:2}); } } }
  for(let i = T.ni; i < T.notes.length; i++){ const n = T.notes[i]; if(n.t - now > 2.4) break; if(n.snail && !T.snailTold){ T.snailTold = true; if(!save.stats.snailSeen){ save.stats.snailSeen = 1; pops.push({s:'보라 달팽이 음표 · 느리게 오다 판정선 앞에서 확 빨라져요', t:2, max:2}); } } if(n.cracker && !T.crackTold){ T.crackTold = true; if(!save.stats.crackerSeen){ save.stats.crackerSeen = 1; pops.push({s:'분홍 폭죽 음표 · 완벽으로 누르면 지금 콤보 × 10 점수가 터져요', t:2.2, max:2.2}); } } if(n.chime && !T.chimeTold){ T.chimeTold = true; if(!save.stats.chimeSeen){ save.stats.chimeSeen = 1; pops.push({s:'풍경 음표 · 완벽으로 치면 바로 앞 ' + CHIME_BACK + '개 판정 중 완벽 수만큼 점수가 울려요', t:2.4, max:2.4}); } } if(n.feather && !T.featherTold){ T.featherTold = true; if(!save.stats.featherSeen){ save.stats.featherSeen = 1; pops.push({s:'깃털 음표 · 완벽으로 잡으면 체력이 낮을수록 큰 점수(최대 6,000)', t:2.4, max:2.4}); } } if(n.snow && !T.snowTold){ T.snowTold = true; if(!save.stats.snowSeen){ save.stats.snowSeen = 1; pops.push({s:'눈덩이 음표 · 완벽으로 이어 맞힐수록 300, 600, 900…점으로 커져요 · 놓치면 다시 처음부터', t:2.4, max:2.4}); } } if(n.hop && !T.hopTold){ T.hopTold = true; if(!save.stats.hopSeen){ save.stats.hopSeen = 1; pops.push({s:'징검다리 음표 · 바로 앞 음표와 다른 줄이면 1,200점, 같은 줄이면 200점 · 줄을 건너뛰며 맞혀요', t:2.4, max:2.4}); } } if(n.bench && !T.benchTold){ T.benchTold = true; if(!save.stats.benchSeen){ save.stats.benchSeen = 1; pops.push({s:'쉼터 음표 · 다음 음표까지 쉬는 시간이 길수록 큰 점수(0.75초면 1,500) · 모래시계의 반대', t:2.4, max:2.4}); } } if(n.dew && !T.dewTold){ T.dewTold = true; if(!save.stats.dewSeen){ save.stats.dewSeen = 1; pops.push({s:'이슬 음표 · 곡 앞쪽에 나올수록 큰 점수(첫머리면 1,500) · 해돋이의 반대', t:2.4, max:2.4}); } } if(n.tenuto && !T.tenTold){ T.tenTold = true; if(!save.stats.tenSeen){ save.stats.tenSeen = 1; pops.push({s:'테누토 음표 · 완벽으로 누르고 손을 붙들수록 큰 점수(0.35초면 1,500) · 스타카토의 반대', t:2.4, max:2.4}); } } if(n.hare && !T.hareTold){ T.hareTold = true; if(!save.stats.hareSeen){ save.stats.hareSeen = 1; pops.push({s:'토끼 음표 · 박자보다 살짝 일찍(앞박) 맞힐수록 큰 점수(최대 1,500)', t:2.4, max:2.4}); } } if(n.turtle && !T.turtleTold){ T.turtleTold = true; if(!save.stats.turtleSeen){ save.stats.turtleSeen = 1; pops.push({s:'거북 음표 · 박자보다 살짝 늦게(뒷박) 맞힐수록 큰 점수(최대 1,500)', t:2.4, max:2.4}); } } if(n.shower && !T.showerTold){ T.showerTold = true; if(!save.stats.showerSeen){ save.stats.showerSeen = 1; pops.push({s:'소나기 음표 · 바로 앞 2초 안에 맞힌 음표가 많을수록 큰 점수(최대 1,500)', t:2.4, max:2.4}); } } if(n.swing && !T.swingTold){ T.swingTold = true; if(!save.stats.swingSeen){ save.stats.swingSeen = 1; pops.push({s:'그네 음표 · 앞 음표들을 뛰기·터뜨리기 번갈아 이어 맞힐수록 큰 점수(최대 1,500)', t:2.4, max:2.4}); } } if(n.decade && !T.decTold){ T.decTold = true; if(!save.stats.decadeSeen){ save.stats.decadeSeen = 1; pops.push({s:'십 단위 음표 · 맞힌 뒤 콤보가 10의 배수(10·20·30…)에 딱 맞을수록 큰 점수(최대 1,500)', t:2.4, max:2.4}); } } if(n.nest && !T.nestTold){ T.nestTold = true; if(!save.stats.nestSeen){ save.stats.nestSeen = 1; pops.push({s:'둥지 음표 · 바로 앞 같은 줄 음표를 이어 맞힐수록 큰 점수(6개면 1,500)', t:2.4, max:2.4}); } } if(n.tumble && !T.tumbleTold){ T.tumbleTold = true; if(!save.stats.tumbleSeen){ save.stats.tumbleSeen = 1; pops.push({s:'오뚝이 음표 · 바로 앞에 실수했을수록 큰 점수(최대 1,500)', t:2.4, max:2.4}); } } if(n.breeze && !T.breezeTold){ T.breezeTold = true; if(!save.stats.breezeSeen){ save.stats.breezeSeen = 1; pops.push({s:'순풍 음표 · 앞 판정들이 한쪽으로(늘 이르게·늘 늦게) 이어질수록 큰 점수(최대 1,500)', t:2.4, max:2.4}); } } if(n.pend && !T.pendTold){ T.pendTold = true; if(!save.stats.pendSeen){ save.stats.pendSeen = 1; pops.push({s:'진자 음표 · 바로 앞 판정들이 이르게·늦게 번갈아 흔들릴수록 큰 점수(6번이면 1,500)', t:2.4, max:2.4}); } } if(n.ladder && !T.ladTold){ T.ladTold = true; if(!save.stats.ladderSeen){ save.stats.ladderSeen = 1; pops.push({s:'사다리 음표 · 바로 앞 판정들이 박자에서 멀어지지 않고 이어질수록 큰 점수(6칸이면 1,500)', t:2.4, max:2.4}); } } if(n.icicle && !T.iceTold){ T.iceTold = true; if(!save.stats.iceSeen){ save.stats.iceSeen = 1; pops.push({s:'고드름 음표 · 바로 앞까지 완벽만 이어 온 수가 많을수록 큰 점수(30번이면 1,500)', t:2.4, max:2.4}); } } if(n.calm && !T.calmTold){ T.calmTold = true; if(!save.stats.calmSeen){ save.stats.calmSeen = 1; pops.push({s:'고요 음표 · 이번 곡에 헛손질(음표 없을 때 누르기)이 적을수록 큰 점수(최대 1,500)', t:2.4, max:2.4}); } } if(n.stacc && !T.staccTold){ T.staccTold = true; if(!save.stats.staccSeen){ save.stats.staccSeen = 1; pops.push({s:'스타카토 음표 · 완벽으로 누르고 바로 톡 뗄수록 큰 점수(최대 1,500)', t:2.4, max:2.4}); } } if(n.bamboo && !T.bambooTold){ T.bambooTold = true; if(!save.stats.bambooSeen){ save.stats.bambooSeen = 1; pops.push({s:'대나무 음표 · 바로 앞 음표들을 고르게(늘 같은 만큼 어긋나게) 맞힐수록 큰 점수(최대 1,500)', t:2.4, max:2.4}); } } if(n.sunrise && !T.sunTold){ T.sunTold = true; if(!save.stats.sunriseSeen){ save.stats.sunriseSeen = 1; pops.push({s:'해돋이 음표 · 곡 끝에 가까이 나올수록 큰 점수(최대 1,500)', t:2.4, max:2.4}); } } if(n.mirror && !T.mirrorTold){ T.mirrorTold = true; if(!save.stats.mirrorSeen){ save.stats.mirrorSeen = 1; pops.push({s:'거울 음표 · 바로 앞 음표와 똑같은 박자 어긋남으로 맞힐수록 큰 점수(최대 1,500)', t:2.4, max:2.4}); } } if(n.pearl && !T.pearlTold){ T.pearlTold = true; if(!save.stats.pearlSeen){ save.stats.pearlSeen = 1; pops.push({s:'진주 음표 · 지금까지 완벽 비율이 높을수록 큰 점수(최대 1,500)', t:2.4, max:2.4}); } } if(n.compass && !T.compassTold){ T.compassTold = true; if(!save.stats.compassSeen){ save.stats.compassSeen = 1; pops.push({s:'나침반 음표 · 지금까지 친 박자가 이르지도 늦지도 않게 고를수록 큰 점수(최대 1,500)', t:2.4, max:2.4}); } } if(n.libra && !T.libraTold){ T.libraTold = true; if(!save.stats.libraSeen){ save.stats.libraSeen = 1; pops.push({s:'저울 음표 · 지금까지 맞힌 두 줄(뛰기·터뜨리기) 수가 고를수록 큰 점수(최대 1,500)', t:2.4, max:2.4}); } } if(n.lily && !T.lilyTold){ T.lilyTold = true; if(!save.stats.lilySeen){ save.stats.lilySeen = 1; pops.push({s:'백합 음표 · 그 곡에서 놓침·괜찮아요가 없을수록 큰 점수(최대 1,500) · 하나마다 250점씩 줄어요', t:2.4, max:2.4}); } } if(n.needle && !T.needleTold){ T.needleTold = true; if(!save.stats.needleSeen){ save.stats.needleSeen = 1; pops.push({s:'바늘 음표 · 판정선 한가운데에 꽂을수록 큰 점수(최대 1,500) · 40ms 어긋나면 100점', t:2.4, max:2.4}); } } if(n.torch && !T.torchTold){ T.torchTold = true; if(!save.stats.torchSeen){ save.stats.torchSeen = 1; pops.push({s:'횃불 음표 · 지금까지 이어 온 콤보가 길수록 큰 점수(최대 2,000) · 끊기지 않게 이어 와요', t:2.4, max:2.4}); } } if(n.sand && !T.sandTold){ T.sandTold = true; if(!save.stats.sandSeen){ save.stats.sandSeen = 1; pops.push({s:'모래시계 음표 · 앞 음표와 오래 떨어져 올수록 큰 점수(최대 1,500) · 쉬는 박자를 세며 기다려요', t:2.4, max:2.4}); } } if(n.kite && !T.kiteTold){ T.kiteTold = true; if(!save.stats.kiteSeen){ save.stats.kiteSeen = 1; pops.push({s:'연 음표 · 체력이 80 넘을 때 완벽으로 띄우면 800~1,400점 · 체력이 낮으면 100점', t:2.4, max:2.4}); } } if(n.clock && !T.clockTold){ T.clockTold = true; if(!save.stats.clockSeen){ save.stats.clockSeen = 1; pops.push({s:'시계 음표 · 완벽으로 맞히면 곡이 흘러간 만큼 점수 · 끝으로 갈수록 최대 1,500', t:2.4, max:2.4}); } } if(n.gem && !T.gemTold){ T.gemTold = true; if(!save.stats.gemSeen){ save.stats.gemSeen = 1; pops.push({s:'보석 음표 · 완벽으로 캐면 400점, 피버가 셀수록 두 배·세 배·네 배', t:2.4, max:2.4}); } } if(n.tuner && !T.tunerTold){ T.tunerTold = true; if(!save.stats.tunerSeen){ save.stats.tunerSeen = 1; pops.push({s:'조율 음표 · 완벽으로 치면 앞 ' + TUNE_BACK + '번 판정이 정확할수록 큰 점수가 울려요', t:2.4, max:2.4}); } } if(n.lantern && !T.lanTold){ T.lanTold = true; if(!save.stats.lanternSeen){ save.stats.lanternSeen = 1; pops.push({s:'등불 음표 · 완벽으로 켜면 다음 ' + LAN_N + '개 음표 판정 폭이 넉넉해져요', t:2.4, max:2.4}); } } if(n.bull && !T.bullTold){ T.bullTold = true; if(!save.stats.bullSeen){ save.stats.bullSeen = 1; pops.push({s:'과녁 음표 · 완벽 가운데에 딱 맞추면 정중앙 +' + BULL_PTS, t:2.4, max:2.4}); } }
  if(n.crown && !T.crownTold){ T.crownTold = true; if(!save.stats.crownSeen){ save.stats.crownSeen = 1; pops.push({s:'왕관 음표 · 완벽이면 왕관을 써요 · 쓰고 있는 동안 완벽마다 +' + CROWN_P + ' · 완벽이 아니면 떨어져요', t:2.4, max:2.4}); } }
    if(n.key && !T.keyTold){ T.keyTold = true; if(!save.stats.keySeen){ save.stats.keySeen = 1; pops.push({s:'열쇠 음표 · 완벽이면 세 음표 뒤 자물쇠가 금빛으로 · 자물쇠도 완벽이면 +' + KEY_PTS.toLocaleString(), t:2.4, max:2.4}); } }
    if(n.dice && !T.diceTold){ T.diceTold = true; if(!save.stats.diceSeen){ save.stats.diceSeen = 1; pops.push({s:'주사위 음표 · 완벽이면 주사위를 굴려요 · 점수, 체력, 콤보 중 하나 · 6이면 +1000', t:2.4, max:2.4}); } } if(n.rose && !T.roseTold){ T.roseTold = true; if(!save.stats.roseSeen){ save.stats.roseSeen = 1; pops.push({s:'분홍 장미 음표 · 완벽이면 +400, 좋아요 이하면 가시에 찔려 체력이 조금 줄어요', t:2.4, max:2.4}); } } if(n.seed && !T.seedTold){ T.seedTold = true; if(!save.stats.seedSeen){ save.stats.seedSeen = 1; pops.push({s:'초록 씨앗 음표 · 완벽으로 심고 완벽 10번을 이으면 꽃이 펴요(+2,000)', t:2.4, max:2.4}); } } if(n.blaze && !T.blazeTold){ T.blazeTold = true; if(!save.stats.blazeSeen){ save.stats.blazeSeen = 1; pops.push({s:'주황 불꽃 음표 · 완벽으로 누르면 다음 8번 점수가 두 배', t:2.2, max:2.2}); } } if(n.bolt && !T.boltTold){ T.boltTold = true; if(!save.stats.boltSeen){ save.stats.boltSeen = 1; pops.push({s:'노란 번개 음표 · 완벽으로 누르면 콤보가 한 번에 +5', t:2.2, max:2.2}); } } if(n.magnet && !T.magTold){ T.magTold = true; if(!save.stats.magSeen){ save.stats.magSeen = 1; pops.push({s:'빨간 자석 음표 · 좋아요 이상이면 다음 좋아요 세 번이 완벽이 돼요', t:2.4, max:2.4}); } } if(n.shield && !T.shieldTold){ T.shieldTold = true; if(!save.stats.shieldSeen){ save.stats.shieldSeen = 1; pops.push({s:'파란 방패 음표 · 좋아요 이상이면 다음 한 번 놓쳐도 지켜 줘요', t:2, max:2}); } } if(n.roll && !T.rollTold){ T.rollTold = true; if(!save.stats.rollSeen){ save.stats.rollSeen = 1; pops.push({s:'빨간 띠는 연타 음표예요 · 끝날 때까지 여러 번 두드려요', t:2.4, max:2.4}); } } if(n.rel && !T.relTold){ T.relTold = true; if(!save.stats.relSeen){ save.stats.relSeen = 1; pops.push({s:'초록 화살표 끝은 떼기 음표예요 · 끝 박자에 맞춰 손을 떼요', t:2.4, max:2.4}); } } if(n.gliss && !T.glissTold){ T.glissTold = true; if(!save.stats.glissSeen){ save.stats.glissSeen = 1; pops.push({s:'파란 비스듬한 띠는 글리산도예요 · 누르고 있다가 꺾이는 곳에서 반대 줄로 옮겨 눌러요', t:2.6, max:2.6}); } } if(n.trill && !T.trillTold){ T.trillTold = true; if(!save.stats.trillSeen){ save.stats.trillSeen = 1; pops.push({s:'보라 띠는 트릴이에요 · 두 줄을 번갈아 두드려요', t:2.4, max:2.4}); } } if(n.accent && !T.accTold){ T.accTold = true; if(!save.stats.accSeen){ save.stats.accSeen = 1; pops.push({s:'주황 > 표시는 강세 음표예요 · 완벽으로 누르면 +200', t:2.2, max:2.2}); } } if(n.comet && !T.cometTold){ T.cometTold = true; if(!save.stats.cometSeen){ save.stats.cometSeen = 1; pops.push({s:'혜성 음표는 빠르게 오다 확 느려져요 · 박자대로 눌러요', t:2.2, max:2.2}); } } if(n.heart && !T.heartTold){ T.heartTold = true; if(!save.stats.heartSeen){ save.stats.heartSeen = 1; pops.push({s:'하트 음표를 좋아요 이상으로 누르면 체력이 차요', t:2, max:2}); } } if(n.mate && !T.pairTold){ T.pairTold = true; if(!save.stats.pairSeen){ save.stats.pairSeen = 1; pops.push({s:'금빛 현으로 이어진 쌍음은 두 줄을 함께 눌러요', t:2, max:2}); } } }
}
// 별빛 음표: 1.3초 전부터 흐려져서 0.45초 전엔 거의 안 보여요(맞히는 순간 다시 반짝)
function ghostA(n, now){ const left = n.t - now; return left > 1.3 ? 1 : left < .45 ? .1 : .1 + (left - .45) / .85 * .9; }
function drawGhostSpark(x, y, n, now, i){
  const a = ctx.globalAlpha; ctx.save(); ctx.globalAlpha = Math.max(.25, a);
  ctx.fillStyle = '#9DB0FF'; ctx.font = '900 14px ' + FONT; ctx.textAlign = 'center';
  for(let k = 0; k < 3; k++){ const an = now * 2 + k * 2.1 + i; ctx.fillText('✦', x + Math.cos(an) * 26, y - 6 + Math.sin(an) * 22); }
  ctx.restore(); ctx.globalAlpha = a;
}
// 시소 음표: 지금 보이는 줄의 반대로 뒤집힐 음표. 받침대 위 판자가 반대쪽으로 기울어 있어요
function drawSeesaw(x, y, n, now, i){
  const left = n.t - now - flipLead(n), k = Math.max(0, Math.min(1, 1 - left / .6)), wob = Math.sin(now * (10 + k * 30)) * (1 + k * 3);
  ctx.save(); ctx.translate(x + wob * .4, y);
  const g = ctx.createLinearGradient(0, -22, 0, 22); g.addColorStop(0, '#CDB9FF'); g.addColorStop(1, '#7A5AF8');
  ctx.shadowColor = 'rgba(122,90,248,.45)'; ctx.shadowBlur = 10 + k * 10;
  ctx.fillStyle = g; roundRect(-20, -20, 40, 40, 12); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,.5)'; roundRect(-14, -16, 28, 7, 3.5); ctx.fill();
  // 위아래 화살표: 가야 할 쪽이 더 굵게 깜빡여요
  const up = n.lane === 1, a = .6 + .4 * Math.sin(now * 12);
  ctx.strokeStyle = '#fff'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(0, 11); ctx.stroke();
  ctx.globalAlpha = up ? a : .55; ctx.lineWidth = up ? 4 : 3; ctx.beginPath(); ctx.moveTo(-7, -4); ctx.lineTo(0, -12); ctx.lineTo(7, -4); ctx.stroke();
  ctx.globalAlpha = up ? .55 : a; ctx.lineWidth = up ? 3 : 4; ctx.beginPath(); ctx.moveTo(-7, 4); ctx.lineTo(0, 12); ctx.lineTo(7, 4); ctx.stroke();
  ctx.globalAlpha = 1; ctx.lineCap = 'butt';
  // 받침 판자
  const tilt = (up ? -1 : 1) * (.18 + k * .2);
  ctx.translate(0, 30); ctx.fillStyle = 'rgba(80,60,160,.35)'; ctx.beginPath(); ctx.moveTo(-6, 4); ctx.lineTo(6, 4); ctx.lineTo(0, -4); ctx.fill();
  ctx.rotate(tilt); ctx.fillStyle = '#9C84FA'; roundRect(-22, -7, 44, 5, 2.5); ctx.fill();
  ctx.restore();
}
// 쉼표: 누르면 안 되는 표지판 (땅 줄은 돌 표지, 위 줄은 회색 구름)
function drawRest(x, rs, now, i){
  const y = laneY(rs.lane), ok = rs.done === 'ok', fade = ok ? .35 : 1;
  ctx.save(); ctx.globalAlpha = fade;
  if(rs.lane === 0){
    const gy = groundY();
    ctx.fillStyle = 'rgba(20,20,40,.12)'; ctx.beginPath(); ctx.ellipse(x + 3, gy + 2, 20, 4.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8E939E'; ctx.fillRect(x - 2.5, gy - 16, 5, 16);
    const sg = ctx.createLinearGradient(0, gy - 60, 0, gy - 16); sg.addColorStop(0, '#FFFFFF'); sg.addColorStop(1, '#E3E6EC');
    ctx.fillStyle = sg; roundRect(x - 19, gy - 60, 38, 44, 10); ctx.fill();
    ctx.strokeStyle = '#E0352B'; ctx.lineWidth = 3; ctx.setLineDash([5, 4]); roundRect(x - 17.5, gy - 58.5, 35, 41, 9); ctx.stroke(); ctx.setLineDash([]);
    restGlyph(x, gy - 38, 1);
  } else {
    const by = y + Math.sin(now * 3 + i) * 3;
    ctx.fillStyle = 'rgba(232,234,240,.95)';
    ctx.beginPath(); ctx.arc(x - 11, by + 3, 11, 0, TAU); ctx.arc(x + 11, by + 3, 11, 0, TAU); ctx.arc(x, by - 5, 15, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(224,53,43,.7)'; ctx.lineWidth = 2.5; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(x, by, 23, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    restGlyph(x, by - 1, .9);
  }
  if(!ok){ ctx.fillStyle = '#E0352B'; ctx.font = '800 12px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('쉿', x, (rs.lane ? y - 28 : groundY() - 66)); }
  ctx.restore();
}
function restGlyph(x, y, k){ // 4분 쉼표 모양 지그재그
  ctx.strokeStyle = '#2E2F33'; ctx.lineWidth = 3.4 * k; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x - 3 * k, y - 13 * k); ctx.lineTo(x + 5 * k, y - 5 * k); ctx.lineTo(x - 4 * k, y + 3 * k); ctx.lineTo(x + 4 * k, y + 9 * k); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 4 * k, y + 9 * k); ctx.quadraticCurveTo(x - 6 * k, y + 6 * k, x - 1 * k, y + 15 * k); ctx.stroke();
  ctx.lineCap = 'butt';
}
function hexA(h, a){ const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; }
function shadeC(hex, p){ const n = parseInt(hex.slice(1), 16); const f = v => Math.max(0, Math.min(255, Math.round(v + (p > 0 ? (255 - v) * p : v * p)))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; }
// 달리는 지휘자: 두 마디 팔다리, 음영 옷, 신발, 머리카락, 헤드폰
function limb(x1, y1, a1, a2, l1, l2, w, col, end){
  const kx = x1 + Math.sin(a1) * l1, ky = y1 + Math.cos(a1) * l1, ex = kx + Math.sin(a1 + a2) * l2, ey = ky + Math.cos(a1 + a2) * l2;
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(kx, ky); ctx.lineTo(ex, ey); ctx.stroke();
  if(end){ ctx.fillStyle = end; ctx.beginPath(); ctx.ellipse(ex + 3, ey + 1, 6.5, 3.8, 0, 0, TAU); ctx.fill(); }
  return [ex, ey];
}
// 구운 3D 캐릭터 (KayKit CC0, tools/bake.js) — 없으면 아래 그림으로 그려요
const ART = {img:null, map:null, ok:false};
(() => { const im = new Image(); im.src = 'art/atlas.webp';
  fetch('art/art.json').then(r => r.json()).then(j => { ART.map = j; const ok = () => { ART.img = im; ART.ok = true; }; im.decode ? im.decode().then(ok).catch(() => { im.onload = ok; }) : (im.onload = ok); }).catch(() => {}); })();
function spr(name, x, y, u){
  const m = ART.map && ART.map[name]; if(!m) return false;
  const [sx, sy, w, h, gx, gy, ppu] = m, k = u / ppu;
  ctx.drawImage(ART.img, sx, sy, w, h, x - gx * k, y - gy * k, w * k, h * k); return true;
}
function drawRunner(x, gy, beat, skinId, scale = 1, jump = 0, sw = 0){
  if(ART.ok){
    const id = SKINS.some(s => s.id === skinId) ? skinId : 'blue', air = jump > 4;
    const sh = Math.max(.35, 1 - jump / 90);
    ctx.fillStyle = `rgba(20,20,40,${.18 * sh})`; ctx.beginPath(); ctx.ellipse(x, gy + 2, 22 * scale * sh, 5.5 * scale * sh, 0, 0, TAU); ctx.fill();
    if(state === 'play'){ ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; for(let i = 0; i < 3; i++){ const yy = gy - 70 * scale + i * 18 * scale + ((beat * 7 + i) % 1) * 4; ctx.globalAlpha = .5 - i * .12; ctx.beginPath(); ctx.moveTo(x - 30 * scale - i * 6, yy); ctx.lineTo(x - 50 * scale - i * 10, yy); ctx.stroke(); } ctx.globalAlpha = 1; }
    const f = sw > 0 ? `${id}_swing_${Math.min(2, Math.floor((1 - sw) * 3))}` : air ? `${id}_jump_${hop > .5 ? 0 : 1}` : `${id}_run_${Math.floor(((beat % 1) + 1) % 1 * 8)}`;
    const bob = air ? 0 : Math.abs(Math.sin(beat * Math.PI * 2)) * 2 * scale;
    // 몸 늘이기·찌그러짐: 도약 때 길게, 착지 때 납작, 휘두를 때 앞으로, 놓치면 비틀
    let sx = 1, sy = 1, rot = 0, ox = 0;
    if(air){ const p = 1 - hop; const st = p < .2 ? .2 - p : Math.abs(Math.cos(Math.min(1, hop) * Math.PI)) * .12; sy += st; sx -= st * .7; rot = (p - .5) * -.12; }
    else { const step = Math.abs(Math.cos(beat * Math.PI * 2)); sy -= .04 * step; sx += .03 * step; }
    if(land > 0){ const e = Math.sin(land * Math.PI * .5); sy -= .22 * e; sx += .2 * e; }
    if(sw > 0){ const e = Math.sin(sw * Math.PI); rot += .16 * e; sx += .06 * e; ox += 6 * e * scale; }
    if(state === 'play' && missFlash > 0){ const m = missFlash / .35; rot += Math.sin(missFlash * 46) * .16 * m - .1 * m; ox -= 8 * m * scale; }
    ctx.save(); ctx.translate(x + ox, gy - jump - bob); ctx.rotate(rot); ctx.scale(sx, sy);
    const okS = spr(f, 0, 0, 90 * scale); ctx.restore();
    if(okS){
      if(sw > 0){ const tx = x + 26 * scale, ty = gy - jump - 70 * scale + (1 - sw) * 30 * scale; const gl = ctx.createRadialGradient(tx, ty, 0, tx, ty, 18 * scale); gl.addColorStop(0, `rgba(255,230,140,${.9 * sw})`); gl.addColorStop(1, 'rgba(255,230,140,0)'); ctx.fillStyle = gl; ctx.fillRect(tx - 18 * scale, ty - 18 * scale, 36 * scale, 36 * scale); }
      return;
    }
  }
  drawRunnerFlat(x, gy, beat, skinId, scale, jump, sw);
}
function skinThumb(id){
  const m = ART.map && ART.map[id + '_run_1']; if(!m) return '';
  const [sx, sy, w, h] = m, k = 40 / Math.max(w, h);
  return `<i style="display:block;margin:auto;width:${w * k}px;height:${h * k}px;background:url(art/atlas.webp) ${-sx * k}px ${-sy * k}px/${1024 * k}px auto no-repeat"></i>`;
}
function drawRunnerFlat(x, gy, beat, skinId, scale = 1, jump = 0, sw = 0){
  const skin = SKINS.find(s => s.id === skinId) || SKINS[0], C = skin.col, dark = shadeC(C, -.35), lite = shadeC(C, .3);
  const ph = beat * Math.PI, run = Math.sin(ph), y = gy - jump - Math.abs(run) * 4 * scale, air = jump > 4;
  // 바닥 그림자 (뛰면 작아져요)
  const sh = Math.max(.35, 1 - jump / 90);
  ctx.fillStyle = `rgba(20,20,40,${.16 * sh})`; ctx.beginPath(); ctx.ellipse(x, gy + 2, 20 * scale * sh, 5 * scale * sh, 0, 0, TAU); ctx.fill();
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // 속도선
  if(state === 'play'){ ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; for(let i = 0; i < 3; i++){ const yy = -60 + i * 16 + ((beat * 7 + i) % 1) * 4; ctx.globalAlpha = .5 - i * .12; ctx.beginPath(); ctx.moveTo(-26 - i * 6, yy); ctx.lineTo(-44 - i * 10, yy); ctx.stroke(); } ctx.globalAlpha = 1; }
  const A = air ? .9 : run * .85, B = air ? -.9 : -run * .85;
  // 뒷다리·뒷팔 (진하게)
  limb(-2, -24, air ? -.9 : B, air ? 1.6 : Math.max(0, -B) * 1.4 + .15, 12, 12, 6.5, '#23242A', '#F2F3F7');
  limb(-4, -46, -A * .9, -.9, 10, 10, 5.5, dark);
  // 몸통: 재킷 그라데이션 + 지퍼 + 칼라
  const tg = ctx.createLinearGradient(-13, -52, 13, -20); tg.addColorStop(0, lite); tg.addColorStop(.55, C); tg.addColorStop(1, dark);
  ctx.fillStyle = tg; roundRect(-12, -52, 25, 32, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(4, -50); ctx.lineTo(4, -22); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.28)'; roundRect(-9, -48, 5, 20, 2.5); ctx.fill();
  ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(-6, -52); ctx.lineTo(4, -46); ctx.lineTo(10, -52); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#23242A'; roundRect(-12, -24, 25, 6, 3); ctx.fill(); // 허리띠
  // 앞다리
  limb(3, -24, air ? .7 : A, air ? .9 : Math.max(0, -A) * 1.4 + .15, 12, 12, 7, '#2E2F36', '#FFFFFF');
  // 머리
  ctx.fillStyle = '#FFE0C2'; ctx.beginPath(); ctx.arc(1, -66, 13.5, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(230,150,120,.35)'; ctx.beginPath(); ctx.arc(8, -61, 3, 0, TAU); ctx.fill();
  ctx.fillStyle = '#2A2B31'; ctx.beginPath(); ctx.moveTo(-13, -64); ctx.quadraticCurveTo(-14, -82, 2, -81); ctx.quadraticCurveTo(15, -81, 15, -68); ctx.quadraticCurveTo(7, -74, -2, -71); ctx.quadraticCurveTo(-6, -66, -13, -64); ctx.fill();
  ctx.fillStyle = '#2A2B31'; ctx.beginPath(); ctx.moveTo(-12, -72); ctx.lineTo(-20, -76 + run * 2); ctx.lineTo(-13, -67); ctx.fill(); // 뻗친 머리
  ctx.fillStyle = '#171719'; ctx.beginPath(); ctx.ellipse(7.5, -66, 1.8, 2.4, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(8, -67, .7, 0, TAU); ctx.fill();
  // 헤드폰
  ctx.strokeStyle = C; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(1, -66, 15, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  ctx.fillStyle = dark; roundRect(-6, -70, 8, 11, 3); ctx.fill(); ctx.fillStyle = lite; roundRect(-5, -68, 3, 7, 1.5); ctx.fill();
  // 앞팔과 지휘봉
  const armA = sw > 0 ? -2.6 + (1 - sw) * 1.6 : A * .9;
  const [hx2, hy2] = limb(6, -46, armA, sw > 0 ? .3 : -.9, 10, 10, 6, C);
  ctx.fillStyle = '#FFE0C2'; ctx.beginPath(); ctx.arc(hx2, hy2, 3.4, 0, TAU); ctx.fill();
  if(sw > 0){ const a = armA + .3; const tx = hx2 + Math.sin(a) * 22, ty = hy2 + Math.cos(a) * 22;
    ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(hx2, hy2); ctx.lineTo(tx, ty); ctx.stroke();
    const gl = ctx.createRadialGradient(tx, ty, 0, tx, ty, 14); gl.addColorStop(0, 'rgba(255,230,140,.9)'); gl.addColorStop(1, 'rgba(255,230,140,0)'); ctx.fillStyle = gl; ctx.fillRect(tx - 14, ty - 14, 28, 28); }
  ctx.restore();
}
let trailT = 0;
// 판정 별빛: 네 갈래 반짝임
function drawStarFx(x, y, c, s, k, rot){
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot * .5); ctx.globalAlpha = Math.min(1, k * 1.6);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 46 * s); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.3, hexA(c, .5)); g.addColorStop(1, hexA(c, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 46 * s, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff'; for(let i = 0; i < 4; i++){ const L = (i % 2 ? 30 : 48) * s; ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, -L); ctx.lineTo(3.2 * s, 0); ctx.lineTo(0, 6 * s); ctx.lineTo(-3.2 * s, 0); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
// 무대 연출: 박자마다 바닥 물결, 마디마다 빛 지나감, 피버 띠와 속도선
// 관객: 화면 아래 실루엣이 박자에 맞춰 들썩이고, 콤보가 쌓이면 응원봉을 흔들어요. 끝까지 달아오르면 앵콜!
function drawCrowd(now, beat, stage, dt){
  if(mode === 'tempo' || mode === 'practice') return;
  const want = Math.min(1, combo / 100); crowd.hype += (want - crowd.hype) * Math.min(1, dt * (want < crowd.hype ? 6 : 1.5));
  if(state === 'play' && combo >= 100 && !crowd.enc){ crowd.enc = true; crowd.jump = 1; setTimeout(() => { if(state === 'play') pops.push({s:'앵콜! 관객이 일어섰어요', t:1.3, max:1.3, big:true}); }, 1200); save.stats.encores = (save.stats.encores || 0) + 1; if(save.stats.encores >= 10) grant('encore10'); sfx('fever'); }
  crowd.jump = Math.max(0, crowd.jump - dt * .6);
  const n = Math.ceil(W / 34) + 1, base = H + 6, bf = ((beat % 1) + 1) % 1, pulse = Math.pow(1 - bf, 3), sad = missFlash > 0 ? 1 : 0, hy = crowd.hype;
  ctx.save();
  for(let i = 0; i < n; i++){
    const seed = Math.sin(i * 91.3) * 43758.5, rnd = seed - Math.floor(seed), x = i * 34 + (rnd - .5) * 10, hgt = 34 + rnd * 14;
    const bob = (pulse * (4 + hy * 10) + (crowd.jump > 0 ? Math.abs(Math.sin(now * 9 + i)) * 14 * crowd.jump : 0)) * (1 - sad * .8) * (.6 + rnd * .5) - sad * 4;
    const y = base - hgt + 18 - bob;
    ctx.fillStyle = `rgba(28,24,48,${.5 + hy * .25})`;
    ctx.beginPath(); ctx.arc(x, y, 10 + rnd * 2, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y + 26, 15 + rnd * 3, 18, 0, 0, TAU); ctx.fill();
    if(hy > .35 && rnd > .35){ // 응원봉
      const up = sad ? .2 : 1, a = Math.sin(now * 5 + i * 1.7) * .5 * up, side = rnd > .67 ? 1 : -1, sx = x + side * 11, sy = y + 18, ex = sx + Math.sin(a + side * .3) * 24 * up, ey = sy - Math.cos(a) * 26 * up;
      ctx.strokeStyle = `rgba(28,24,48,${.5 + hy * .25})`; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
      const c = i % 3 === 0 ? '#FFD23F' : stage.acc; ctx.globalAlpha = Math.min(1, (hy - .35) * 2.2); ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(ex, ey, 4 + pulse * 2, 0, TAU); ctx.fill(); ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}
function drawStageFx(now, beat, stage, sp, dt){
  const gy = groundY(), hx = hitX(), bf = ((beat % 1) + 1) % 1, bar = Math.floor(beat / 4);
  feverK += ((fever ? 1 : 0) - feverK) * Math.min(1, dt * 4);
  if(state === 'play' && now > 0){
    if(drawStageFx.lb !== Math.floor(beat)){ drawStageFx.lb = Math.floor(beat); ripples.push({t:.5, max:.5, down:Math.floor(beat) % 4 === 0}); }
  }
  for(const r of ripples){ r.t -= dt; const k = 1 - r.t / r.max, rw = (r.big ? 520 : r.down ? 300 : 180) * k;
    ctx.strokeStyle = hexA(stage.acc, (r.big ? .55 : r.down ? .35 : .18) * (1 - k)); ctx.lineWidth = r.big ? 4 : 2.5;
    ctx.beginPath(); ctx.ellipse(hx, gy + 8, rw, rw * .16, 0, 0, TAU); ctx.stroke(); }
  ripples = ripples.filter(r => r.t > 0);
  // 마디 첫 박: 위에서 아래로 빛줄기가 훑고 지나가요
  const bk = ((beat / 4) % 1 + 1) % 1;
  if(bk < .25 && state === 'play'){ const a = (1 - bk / .25) * (.10 + feverK * .14), x = W * (1 - bk / .25 * 1.4) + 100;
    const lg = ctx.createLinearGradient(x - 160, 0, x + 160, 0); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(.5, `rgba(255,255,255,${a * 3})`); lg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(x - 100, 0); ctx.lineTo(x + 60, 0); ctx.lineTo(x - 40, gy); ctx.lineTo(x - 200, gy); ctx.fill(); }
  // 황금 마디: 무대가 금빛으로 물들고 위에 띠가 떠요
  if(T && T.gbars && state === 'play'){ const g = T.gbars.find(g => now > g.t0 - .6 && now < g.t1 + .3); if(g){ const k = clamp(Math.min((now - g.t0 + .6) / .6, (g.t1 + .3 - now) / .3), 0, 1), ok = !g.miss;
      const gg = ctx.createLinearGradient(0, 0, 0, gy); gg.addColorStop(0, `rgba(255,200,50,${.42 * k})`); gg.addColorStop(.6, `rgba(255,215,90,${.06 * k})`); gg.addColorStop(1, `rgba(255,185,30,${.32 * k})`); ctx.fillStyle = gg; ctx.fillRect(0, 0, W, gy);
      for(let i = 0; i < 14; i++){ const sx = (i * 137 + now * 60) % W, sy = (i * 71 + now * 40 * (1 + i % 3)) % gy; ctx.fillStyle = `rgba(255,236,150,${.55 * k})`; ctx.beginPath(); ctx.arc(sx, gy - sy, 2 + i % 3, 0, TAU); ctx.fill(); }
      ctx.save(); ctx.globalAlpha = k; ctx.font = '800 15px Pretendard, sans-serif'; ctx.textAlign = 'center'; const tx = W / 2, ty = 104, label = ok ? `✦ 황금 마디 · 완벽 ×2  ${g.p}/${g.n}` : '황금 마디 · 아쉬워요'; const tw = ctx.measureText(label).width + 30;
      ctx.fillStyle = ok ? 'rgba(255,196,40,.92)' : 'rgba(120,120,130,.7)'; roundRect(tx - tw / 2, ty - 18, tw, 30, 15); ctx.fill(); ctx.fillStyle = ok ? '#5A3B00' : '#fff'; ctx.fillText(label, tx, ty + 2); ctx.restore(); } }
  if(feverK > .02){
    // 무대 위아래 색 띠 + 박자 따라 커지는 막대(이퀄라이저)
    const fb = ctx.createLinearGradient(0, 0, 0, gy); fb.addColorStop(0, hexA(stage.acc, .22 * feverK)); fb.addColorStop(.5, hexA(stage.acc, 0)); fb.addColorStop(1, hexA('#FF9F1C', .12 * feverK)); ctx.fillStyle = fb; ctx.fillRect(0, 0, W, gy);
    const n = Math.ceil(W / 26), pulse = Math.pow(1 - bf, 2);
    for(let i = 0; i < n; i++){ const h = (18 + (Math.sin(i * 1.7 + bar * 2.3) * .5 + .5) * 70) * (.45 + pulse * .55) * feverK; ctx.fillStyle = hexA(i % 2 ? stage.acc : '#FFFFFF', .34); roundRect(i * 26 + 4, gy - h, 16, h, 5); ctx.fill(); }
    ctx.strokeStyle = `rgba(255,255,255,${.5 * feverK})`; ctx.lineWidth = 2;
    ctx.beginPath(); for(let i = 0; i < 14; i++){ const y = (i * 53.7 % (gy - 30)) + 15, x = W - ((now * sp * 1.8 + i * 211) % (W + 300)); ctx.moveTo(x, y); ctx.lineTo(x + 60 + (i % 3) * 40, y); } ctx.stroke();
  }
  // 놓쳤을 때 붉은 숨결은 그대로(vig), 체력이 낮으면 박자에 맞춰 심장처럼
}
function render(dt){
  ctx.clearRect(0, 0, W, H);
  if(!T || state === 'menu'){ drawMenuScene(dt); return; }
  const now = songNow(), sp = speedPx(), beat = timeBeat(T, Math.max(0, now)) + Math.min(0, now) * T.o.bpm / 60;
  const stage = cur.stage; frameNow = now; sofTick(now); gapTick();
  ctx.save(); if(shake > 0) ctx.translate((Math.random() - .5) * shake * 10, (Math.random() - .5) * shake * 10);
  drawBg(now, beat, stage, sp);
  drawStageFx(now, beat, stage, sp, dt);
  { const qk = state === 'play' && modOn('quake'), tk = state === 'play' && modOn('tilt'); if(qk){ const [qx, qy] = quakeOff(now); ctx.save(); ctx.translate(qx, qy); } if(tk){ const cx = hitX(), cy = (laneY(0) + laneY(1)) / 2; ctx.save(); ctx.translate(cx, cy); ctx.rotate(tiltAng(now)); ctx.translate(-cx, -cy); } if(state === 'play' && modOn('shadow')){ ctx.save(); shdPass = true; ctx.translate(-shadowDx(now), 0); drawNotes(now, sp, stage); shdPass = false; ctx.restore(); } drawNotes(now, sp, stage); if(tk) ctx.restore(); if(state === 'play' && modOn('gray')) drawGray(); if(qk) ctx.restore(); } if(state === 'play' && modOn('dim')) drawDim(beat); if(state === 'play'){ drawShieldHud(now); drawMagnetHud(now); drawBlazeHud(now); drawSeedHud(now); } paceTick(beat, dt);
  drawCrowd(now, beat, stage, dt);
  const gy = groundY(), hx = hitX();
  // 꼬리
  trailT += dt;
  if(save.trail !== 'none' && state === 'play' && trailT > .05){ trailT = 0; fx.push({trail:save.trail, x:hx - 16, y:gy - 40 - hop * 50, vx:-sp * .5, vy:(Math.random() - .5) * 30, t:.6, max:.6, hue:(now * 200) % 360}); }
  for(const f of fx){
    f.t -= dt; const k = f.t / f.max;
    if(f.ring){ ctx.strokeStyle = f.c; ctx.globalAlpha = k; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y, 24 + (1 - k) * 34, 0, TAU); ctx.stroke(); ctx.lineWidth = 1.5; ctx.globalAlpha = k * .6; ctx.beginPath(); ctx.arc(f.x, f.y, 24 + (1 - k) * 60, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; continue; }
    if(f.star){ drawStarFx(f.x, f.y, f.c, f.s * (1.2 - k * .4) * (k > .7 ? (1 - k) / .3 * 1 + .3 : 1), k, f.rot); continue; }
    if(f.shard || f.conf){ f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 900 * dt; f.vx *= .985; f.rot += f.vr * dt; if(f.shard && f.y > groundY() - 4){ f.y = groundY() - 4; f.vy *= -.35; f.vx *= .7; }
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.globalAlpha = Math.min(1, k * 2.2); ctx.fillStyle = f.c;
      if(f.shard){ ctx.beginPath(); ctx.moveTo(-f.r, -f.r * .6); ctx.lineTo(f.r * .8, -f.r); ctx.lineTo(f.r * .5, f.r * .8); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(-f.r * .4, -f.r * .5, f.r * .5, f.r * .25); }
      else { ctx.scale(1, Math.abs(Math.sin(f.rot * 1.7)) * .8 + .2); ctx.fillRect(-4, -2.5, 8, 5); }
      ctx.restore(); continue; }
    f.x += f.vx * dt; f.y += f.vy * dt; if(!f.trail) f.vy += 500 * dt;
    ctx.globalAlpha = Math.max(0, k);
    if(f.trail === 'note'){ ctx.fillStyle = cur.stage.acc; ctx.beginPath(); ctx.ellipse(f.x, f.y, 5, 4, -.4, 0, TAU); ctx.fill(); ctx.fillRect(f.x + 3, f.y - 12, 2, 12); }
    else if(f.trail === 'ring'){ ctx.strokeStyle = cur.stage.acc; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(f.x, f.y, 4 + (1 - k) * 10, 0, TAU); ctx.stroke(); }
    else if(f.trail === 'rainbow'){ ctx.fillStyle = `hsl(${f.hue},85%,62%)`; roundRect(f.x - 8, f.y - 4, 16, 8, 4); ctx.fill(); }
    else if(f.trail) drawTrailBit(f, k);
    else { ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  fx = fx.filter(f => f.t > 0);
  const jump = Math.sin(Math.min(1, hop) * Math.PI) * 54;
  if(feverK > .02){ // 피버: 주인공 뒤에서 빛나는 오라
    const ax = hx, ay = gy - 50 - jump, ar = 70 + Math.sin(now * 10) * 6;
    const ag = ctx.createRadialGradient(ax, ay, 0, ax, ay, ar); ag.addColorStop(0, hexA(stage.acc, .45 * feverK)); ag.addColorStop(.6, hexA('#FFD27A', .18 * feverK)); ag.addColorStop(1, hexA(stage.acc, 0));
    ctx.fillStyle = ag; ctx.fillRect(ax - ar, ay - ar, ar * 2, ar * 2);
  }
  drawRunner(hx, gy, beat, save.skin, W < 500 ? .95 : 1.1, jump, swing);
  // 세로 화면: 바닥 아래에 두 누름판
  ctx.textAlign = 'center';
  if(H > W * 1.15 && state === 'play'){
    const top = gy + 46, bh = Math.min(H - top - 28, 220), pw = (W - 36) / 2;
    if(bh > 70) for(const l of [0, 1]){
      const x = 12 + l * (pw + 12);
      ctx.fillStyle = `rgba(255,255,255,${.5 + flash[l] * .4})`; roundRect(x, top, pw, bh, 22); ctx.fill();
      const ck = cueK(l); ctx.strokeStyle = l ? hexA('#FF9F1C', .25 + Math.max(flash[l], ck) * .6) : hexA(stage.acc, .25 + Math.max(flash[l], ck) * .6); ctx.lineWidth = 2 + ck * 4; ctx.stroke();
      const cx = x + pw / 2, cy = top + bh / 2 - 10;
      if(ck >= 1){ ctx.fillStyle = l ? '#E07A00' : stage.acc; ctx.font = '900 22px ' + FONT; ctx.fillText('지금!', cx, top + 30); }
      if(l === 0){ ctx.fillStyle = stage.acc; roundRect(cx - 14, cy - 16, 28, 32, 8); ctx.fill(); }
      else { ctx.fillStyle = '#FF9F1C'; ctx.beginPath(); ctx.arc(cx, cy, 15, 0, TAU); ctx.fill(); }
      ctx.fillStyle = 'rgba(46,47,51,.75)'; ctx.font = '700 15px ' + FONT; ctx.fillText(l ? '터뜨리기' : '뛰기', cx, cy + 40);
    }
  }
  // 가로 화면(터치): 아래 양쪽 모서리에 둥근 누름판
  else if(IS_TOUCH && state === 'play'){
    const r = Math.max(36, Math.min(H * .13, 62, (H - gy - 14) / 2)), y = H - 10 - r;
    for(const l of [0, 1]){
      const cx = l ? W - 22 - r : 76 + r;
      ctx.fillStyle = `rgba(255,255,255,${.42 + flash[l] * .45})`; ctx.beginPath(); ctx.arc(cx, y, r, 0, TAU); ctx.fill();
      const ck = cueK(l); ctx.strokeStyle = l ? hexA('#FF9F1C', .35 + Math.max(flash[l], ck) * .6) : hexA(stage.acc, .35 + Math.max(flash[l], ck) * .6); ctx.lineWidth = 2.5 + ck * 4; ctx.stroke();
      if(ck >= 1){ ctx.fillStyle = l ? '#E07A00' : stage.acc; ctx.font = '900 18px ' + FONT; ctx.fillText('지금!', cx, y - r - 8); }
      if(l === 0){ ctx.fillStyle = stage.acc; roundRect(cx - 11, y - 20, 22, 25, 7); ctx.fill(); }
      else { ctx.fillStyle = '#FF9F1C'; ctx.beginPath(); ctx.arc(cx, y - 8, 12, 0, TAU); ctx.fill(); }
      ctx.fillStyle = 'rgba(46,47,51,.75)'; ctx.font = '700 13px ' + FONT; ctx.fillText(l ? '터뜨리기' : '뛰기', cx, y + 24);
    }
  }
  // 판정 글자
  for(const t of texts){ t.t -= dt; const k = t.t / .55; ctx.globalAlpha = clamp(k * 2, 0, 1); ctx.fillStyle = t.c; ctx.font = '700 17px ' + FONT; ctx.fillText(t.s, t.x, t.y - (1 - k) * 18); ctx.globalAlpha = 1; }
  texts = texts.filter(t => t.t > 0);
  let popY = 0; // 여러 문구가 한꺼번에 뜨면 겹치지 않게 아래로 차례로 쌓아요
  for(const p of pops){ p.t -= dt; const k = 1 - p.t / p.max, sc = k < .15 ? .6 + k / .15 * .55 : k < .3 ? 1.15 - (k - .15) / .15 * .15 : 1;
    ctx.save(); ctx.translate(W / 2, H * (p.big ? .2 : .22) - k * 16 + popY); popY += (p.big ? (W < 500 ? 40 : 54) : (W < 500 ? 28 : 36)); ctx.scale(sc, sc); ctx.globalAlpha = k > .7 ? (1 - k) / .3 : 1;
    ctx.font = '900 ' + (p.big ? (W < 500 ? 34 : 46) : (W < 500 ? 22 : 28)) + 'px ' + FONT; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.strokeText(p.s, 0, 0);
    ctx.fillStyle = p.dim ? 'rgba(55,56,60,.7)' : p.warn ? '#E0352B' : p.boss ? '#171719' : p.big ? stage.acc : '#FF9F1C'; ctx.fillText(p.s, 0, 0); ctx.restore(); }
  pops = pops.filter(p => p.t > 0);
  drawPace();
  // 콤보
  if(combo >= 5 && mode !== 'tempo' && !modOn('quiet')){ ctx.fillStyle = 'rgba(23,23,25,.82)'; ctx.font = '800 ' + (W < 500 ? 34 : 44) + 'px ' + FONT; ctx.fillText(combo, W / 2, H * .3); ctx.font = '600 13px ' + FONT; ctx.fillStyle = 'rgba(55,56,60,.7)'; ctx.fillText('콤보', W / 2, H * .3 + 20); }
  // 세기
  if(now < beatTime(T, T.tempo ? 4 : 8)){ const left = Math.ceil((beatTime(T, T.tempo ? 4 : 8) - now) * T.o.bpm / 60); if(now > -.3 && left > 0 && left <= 8){ ctx.fillStyle = hexA(stage.acc, .9); ctx.font = '800 54px ' + FONT; ctx.fillText(left > 4 ? '준비' : left, W / 2, H * .44); } }
  if(T.tempo && now > beatTime(T, T.o.hideFrom) - .5 && now < beatTime(T, T.o.hideFrom + 2)){ ctx.fillStyle = 'rgba(55,56,60,.8)'; ctx.font = '700 18px ' + FONT; ctx.fillText('이제 소리만 들려요. 계속 뛰어요', W / 2, H * .44); }
  ctx.restore();
}
const FONT = '"Pretendard Variable",Pretendard,system-ui,sans-serif';
let menuT = 0;
function drawMenuScene(dt){
  menuT += dt; const st = STAGES[save.lastStage] || STAGES[0];
  const fake = {song:{boss:false}, stage:st}; const keep = cur; cur = fake;
  const beat = menuT * 100 / 60;
  drawBg(menuT, beat, st, 200);
  const gy = groundY();
  for(let i = 0; i < 5; i++){ const x = ((i * 220 - menuT * 200) % (W + 220) + W + 220) % (W + 220) - 60; if(i % 2){ ctx.fillStyle = st.acc; roundRect(x - 20, gy - 46, 40, 46, 10); ctx.fill(); } else { ctx.fillStyle = '#FF9F1C'; ctx.beginPath(); ctx.arc(x, laneY(1), 18, 0, TAU); ctx.fill(); } }
  drawRunner(hitX() + 20, gy, beat, save.skin, 1.2, Math.max(0, Math.sin(beat * Math.PI)) * 30 * (Math.floor(beat) % 4 === 1 ? 1 : 0), 0);
  cur = keep;
}

/* ───────── 화면 ───────── */
const SCREENS = ['scrTitle', 'scrStage', 'scrPause', 'scrEnd', 'scrTempo', 'scrShop', 'scrRank', 'scrRecords', 'scrSettings', 'scrCalib'];
function showScreen(id, overlay){
  if(!overlay) SCREENS.forEach(s => $(s).classList.remove('on'));
  $(id).classList.add('on');
  ({scrTitle:renderTitle, scrStage:renderStage, scrTempo:renderTempo, scrShop:renderShop, scrRank:renderRank, scrRecords:renderRecords, scrSettings:renderSettings})[id]?.();
}
let toastTimer = 0;
function toast(msg, big){ const t = $('toast'); t.textContent = msg; t.classList.toggle('big', !!big); t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), big ? 2400 : 1600); }
function toMenu(){ state = 'menu'; T = null; $('hud').hidden = true; $('taps').hidden = true; }
function renderTitle(){ $('coinTxt').textContent = save.coins.toLocaleString(); $('starTxt').textContent = totalStars(); }
let selStage = save.lastStage || 0, selDiff = save.stats.plays ? (save.lastDiff ?? 1) : 0; // 처음이면 쉬움부터
const lockSvg = '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10.5V8a4 4 0 018 0v2.5" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
// 관객 신청곡: 날마다 연 곡 가운데 셋(열린 곡이 적으면 그만큼)을 조건과 함께 신청받아요. 하나마다 동전 +15, 모두 하면 +30 더
const REQ_NEED = {pass:'완주', A:'A 이상', fc:'풀 콤보', mod:'도전 옵션 켜고 완주'}, REQ_COIN = 15;
function ensureReqs(){
  const dk = todayKey(); if(save.reqs && save.reqs.d === dk) return save.reqs;
  const open = []; STAGES.forEach((st, si) => st.songs.forEach((g, gi) => { if(songUnlocked(si, gi)) open.push([si, gi]); }));
  let h = 0; for(const c of dk) h = (h * 31 + c.charCodeAt(0)) >>> 0; const rnd = () => (h = (h * 1103515245 + 12345) >>> 0) / 4294967296;
  const pool = open.slice(), list = [], needs = ['pass', 'A', 'fc', 'mod'];
  while(pool.length && list.length < 3){ const [si, gi] = pool.splice(Math.floor(rnd() * pool.length), 1)[0]; let need = needs[Math.floor(rnd() * needs.length)]; if(need === 'mod' && totalStars() < 12) need = 'A';
    list.push({si, gi, id:STAGES[si].songs[gi].id, diff:need === 'pass' ? 2 : Math.floor(rnd() * 2) + (need === 'fc' ? 0 : 1), need, done:false}); }
  save.reqs = {d:dk, list}; persist(); return save.reqs;
}
function checkReqs(grade, fc, unl){ // 곡 완주 뒤에 불러요. 받은 동전을 돌려줘요
  const R = save.reqs; if(!R || R.d !== todayKey() || mode !== 'song' || learner()) return 0; let add = 0;
  for(const r of R.list){ if(r.done || r.id !== cur.song.id || r.diff !== cur.diff) continue;
    const ok = r.need === 'pass' || (r.need === 'A' && starsOf(grade) >= 2) || (r.need === 'fc' && fc) || (r.need === 'mod' && Object.keys(MODS).some(modOn)); if(!ok) continue;
    r.done = true; add += REQ_COIN; save.stats.requests = (save.stats.requests || 0) + 1; grant('req1'); if(save.stats.requests >= 30) grant('req30'); unl.push(`🎟 관객 신청곡 「${cur.song.name}」 ${REQ_NEED[r.need]} · 동전 +${REQ_COIN}`); }
  if(add && R.list.every(r => r.done)){ add += 30; save.stats.reqDays = (save.stats.reqDays || 0) + 1; grant('reqAll'); unl.push(`🎟 오늘 신청곡 ${R.list.length}곡을 모두 들려줬어요 · 동전 +30`); }
  return add;
}
function renderReqs(){
  let box = $('reqBox'); if(!box){ box = document.createElement('div'); box.id = 'reqBox'; box.className = 'req-box'; $('songList').before(box); }
  const R = ensureReqs(); if(!R.list.length){ box.hidden = true; return; } box.hidden = false; const n = R.list.filter(r => r.done).length;
  box.innerHTML = `<div class="req-h"><b>🎟 오늘의 관객 신청곡</b><span>${n}/${R.list.length} · 하나마다 동전 +${REQ_COIN}</span></div>` + R.list.map((r, i) => { const g = STAGES[r.si].songs[r.gi];
    return `<button class="req${r.done ? ' done' : ''}" data-r="${i}"><span class="rn" style="background:${STAGES[r.si].acc}">${r.si + 1}-${r.gi + 1}</span><span class="rt"><b>${g.name}</b><i>${DIFFS[r.diff]} · ${REQ_NEED[r.need]}</i></span><span class="rc">${r.done ? '✓' : '▶'}</span></button>`; }).join('');
  box.querySelectorAll('.req').forEach(b => b.onclick = () => { const r = R.list[+b.dataset.r]; if(r.done){ toast('오늘 이 신청곡은 들려줬어요'); return; } sfx('ui'); selStage = r.si; selDiff = r.diff; save.lastStage = r.si; save.lastDiff = r.diff; startSong(r.si, r.gi, r.diff); });
}
function renderStage(){
  renderReqs();
  $('stageStars').textContent = `별 ${totalStars()}/${ALL_SONGS.length * 9}`;
  $('stageTabs').innerHTML = STAGES.map((s, i) => `<button class="stab${i === selStage ? ' on' : ''}${stageUnlocked(i) ? '' : ' locked'}" data-s="${i}">${stageUnlocked(i) ? '' : lockSvg}${i + 1} ${s.name}</button>`).join('');
  $('stageTabs').querySelectorAll('.stab').forEach(b => b.onclick = () => { const i = +b.dataset.s; if(!stageUnlocked(i)){ toast('앞 무대의 보스 곡을 완주하면 열려요'); return; } selStage = i; save.lastStage = i; sfx('ui'); renderStage(); });
  const st = STAGES[selStage];
  $('stageDesc').textContent = st.desc;
  $('diffRow').innerHTML = DIFFS.map((d, i) => `<button class="dbtn${i === selDiff ? ' on' : ''}" data-d="${i}">${d}</button>`).join('');
  $('diffRow').querySelectorAll('.dbtn').forEach(b => b.onclick = () => { selDiff = +b.dataset.d; save.lastDiff = selDiff; sfx('ui'); renderStage(); });
  const mr = $('modRow'); if(mr){ save.mods = save.mods || {}; const open = totalStars() >= 12;
    mr.innerHTML = '<span class="mlab">도전 옵션</span>' + Object.entries(MODS).map(([id, m]) => `<button class="mbtn${save.mods[id] ? ' on' : ''}${open ? '' : ' locked'}" data-m="${id}" title="${m.d}">${m.name}</button>`).join('');
    mr.querySelectorAll('.mbtn').forEach(b => b.onclick = () => { if(!open){ toast('별 12개를 모으면 도전 옵션이 열려요'); return; } const id = b.dataset.m; save.mods[id] = !save.mods[id]; persist(); sfx('ui'); if(save.mods[id]) toast(MODS[id].d); renderStage(); }); }
  $('songList').innerHTML = st.songs.map((g, gi) => {
    const un = songUnlocked(selStage, gi), b = save.best[songKey(g.id, selDiff)];
    const stars = b?.stars || 0;
    return `<button class="srow${un ? '' : ' locked'}" data-g="${gi}"><div class="no" style="background:${un ? st.acc : '#B8BBC2'}">${un ? selStage + 1 + '-' + (gi + 1) : lockSvg}</div>
      <div class="tx"><b>${g.name}${g.boss ? '<em class="boss-tag">보스</em>' : ''}</b><span>${g.bpm}${g.boss ? '→' + g.shift : ''} BPM · ${un ? (b?.pass ? (b.ap ? '완벽한 연주' : b.fc ? '풀 콤보' : '완주') : '아직 안 했어요') : '앞 곡을 완주하면 열려요'}</span></div>
      <div class="best">${b ? `<b>${b.grade || '-'}</b><span>${b.score.toLocaleString()}</span>` : ''}<div class="stars">${[0, 1, 2].map(i => `<i class="${i < stars ? 'on' : ''}"></i>`).join('')}</div></div></button>`;
  }).join('');
  $('songList').querySelectorAll('.srow').forEach(b => b.onclick = () => { const gi = +b.dataset.g; if(!songUnlocked(selStage, gi)){ toast('앞 곡을 완주하면 열려요'); return; } sfx('ui'); startSong(selStage, gi, selDiff); });
}
function renderTempo(){ const v = +$('bpmRange').value; $('bpmTxt').textContent = v; $('tempoBest').textContent = save.stats.tempoBest ? `최고 정확도 ${save.stats.tempoBest.toFixed(1)}%` : '정확도는 평균 어긋남으로 계산해요.'; }
$('bpmRange').oninput = renderTempo;
document.querySelectorAll('[data-bpm]').forEach(b => b.onclick = () => { $('bpmRange').value = b.dataset.bpm; renderTempo(); sfx('ui'); });
$('tempoStart').onclick = () => startTempo(+$('bpmRange').value);
// 기록으로 여는 꼬리 그림(게임·결과 화면 미리 보기 같이 써요)
function drawTrailBit(f, k, X = ctx){
  if(f.trail === 'shooting'){ const r = 3 + k * 4; X.fillStyle = '#FFD23F'; X.beginPath(); for(let i = 0; i < 10; i++){ const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; X.lineTo(f.x + Math.cos(a + f.hue * .02) * rr, f.y + Math.sin(a + f.hue * .02) * rr); } X.closePath(); X.fill(); X.fillStyle = 'rgba(255,255,255,.8)'; X.beginPath(); X.arc(f.x, f.y, r * .3, 0, TAU); X.fill(); }
  else if(f.trail === 'flame'){ const r = 4 + k * 7; const g = X.createRadialGradient(f.x, f.y, 0, f.x, f.y, r); g.addColorStop(0, '#FFF3B0'); g.addColorStop(.45, '#FF9F1C'); g.addColorStop(1, 'rgba(224,53,43,0)'); X.fillStyle = g; X.beginPath(); X.ellipse(f.x, f.y - r * .2, r * .8, r, 0, 0, TAU); X.fill(); }
  else if(f.trail === 'comet'){ const r = 3 + k * 5; X.fillStyle = `rgba(61,90,254,${.25 * k})`; X.beginPath(); X.ellipse(f.x - r * 1.6, f.y, r * 2.4, r * .6, 0, 0, TAU); X.fill(); X.fillStyle = '#9DB0FF'; X.beginPath(); X.arc(f.x, f.y, r * .7, 0, TAU); X.fill(); X.fillStyle = '#fff'; X.beginPath(); X.arc(f.x + r * .15, f.y - r * .15, r * .3, 0, TAU); X.fill(); }
}
function trailPreview(c, id){ const g = c.getContext('2d'); let tt = 0; const draw = () => { if(!c.isConnected) return; g.clearRect(0, 0, c.width, c.height); for(let i = 0; i < 9; i++){ const k = 1 - i / 9; g.globalAlpha = k; drawTrailBit({trail:id, x:c.width - 14 - i * 12, y:c.height / 2 + Math.sin(tt * 6 - i * .7) * 6, hue:tt * 200 + i * 20}, k, g); } g.globalAlpha = 1; tt += 1 / 60; requestAnimationFrame(draw); }; draw(); }
function renderShop(){
  $('shopCoin').textContent = save.coins.toLocaleString();
  const mk = (list, kind) => list.map(it => {
    const own = save.owned[kind].includes(it.id), on = save[kind] === it.id;
    const sw = kind === 'skin' ? `<div class="sw" style="background:${it.col}22">${skinThumb(it.id)}</div>` : `<div class="sw" style="background:var(--accent-soft)"><svg viewBox="0 0 24 24" width="22" height="22"><circle cx="8" cy="16" r="3.5" fill="#007AFF"/><path d="M11 16V5l7 2" stroke="#007AFF" stroke-width="2.2" fill="none"/></svg></div>`;
    if(it.req && !own) return `<div class="shop locked">${sw}<div class="tx"><b>${it.name}</b><span>🔒 ${it.how}</span></div><button class="buy" disabled>잠김</button></div>`;
    return `<div class="shop${on ? ' on' : ''}">${sw}<div class="tx"><b>${it.name}</b><span>${on ? '입고 있어요' : own ? '가지고 있어요' : it.cost + '조각'}</span></div><button class="buy" data-k="${kind}" data-id="${it.id}" ${!own && save.coins < it.cost ? 'disabled' : ''}>${on ? '사용 중' : own ? '쓰기' : '사기'}</button></div>`;
  }).join('');
  $('shopSkin').innerHTML = mk(SKINS, 'skin'); $('shopTrail').innerHTML = mk(TRAILS, 'trail');
  $('shopPerk').innerHTML = PERKS.map(p => { const lv = save.perk[p.id], max = lv >= p.cost.length; return `<div class="shop"><div class="sw" style="background:var(--ok-bg)"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 20s-7-4.3-8.8-8.5C2 8.5 4 5.2 7.2 5.2c1.9 0 3.3 1 4.8 2.8 1.5-1.8 2.9-2.8 4.8-2.8 3.2 0 5.2 3.3 4 6.3C19 15.7 12 20 12 20z" fill="#248A3D"/></svg></div><div class="tx"><b>${p.name} ${lv}/${p.cost.length}</b><span>${p.desc}</span></div><button class="buy" data-perk="${p.id}" ${max || save.coins < p.cost[lv] ? 'disabled' : ''}>${max ? '최대' : p.cost[lv] + '조각'}</button></div>`; }).join('');
  document.querySelectorAll('#scrShop .buy').forEach(b => b.onclick = () => {
    if(b.dataset.perk){ const p = PERKS.find(x => x.id === b.dataset.perk), lv = save.perk[p.id]; if(lv >= p.cost.length || save.coins < p.cost[lv]) return; save.coins -= p.cost[lv]; save.perk[p.id]++; grant('shop'); sfx('buy'); persist(); renderShop(); return; }
    const kind = b.dataset.k, id = b.dataset.id, list = kind === 'skin' ? SKINS : TRAILS, it = list.find(x => x.id === id);
    if(!save.owned[kind].includes(id)){ if(save.coins < it.cost) return; save.coins -= it.cost; save.owned[kind].push(id); grant('shop'); sfx('buy'); } else sfx('ui');
    save[kind] = id; persist(); renderShop();
  });
}
let rankKind = 'main';
function renderRank(){
  document.querySelectorAll('[data-rk]').forEach(b => { b.classList.toggle('sel', b.dataset.rk === rankKind); b.onclick = () => { rankKind = b.dataset.rk; sfx('ui'); renderRank(); }; });
  const sel = $('rankSong'); sel.hidden = rankKind !== 'song';
  if(!window.GameRank){ $('rankBoard').innerHTML = '<p class="desc">랭킹을 불러오지 못했어요.</p>'; return; }
  if(rankKind === 'main'){
    GameRank.renderBoard($('rankBoard'), {boards:[{id:'daily:' + todayKey(), label:'오늘의 곡'}, {id:'mara-week:' + GameRank.weekKey(), label:'이번 주 마라톤'}, {id:'marathon', label:'마라톤 최고'}, {id:'tempo', label:'박자 훈련'}],
      fmt:r => { const d = r.detail || {}; if(d.b !== undefined) return {score:Number(r.score).toLocaleString(), sub:`${d.b}마디 · BPM ${d.bpm}`}; if(d.bpm !== undefined) return {score:(r.score / 100).toFixed(1) + '%', sub:d.bpm + ' BPM'}; return {score:Number(r.score).toLocaleString(), sub:[d.g, d.c && d.c + ' 콤보'].filter(Boolean).join(' · ')}; }});
  } else {
    if(!sel.options.length) sel.innerHTML = ALL_SONGS.map(s => `<option value="${s.id}">${s.si + 1}-${s.gi + 1} ${s.name}</option>`).join('');
    const draw = () => GameRank.renderBoard($('rankBoard'), {boards:DIFFS.map((d, i) => ({id:'song:' + sel.value + ':' + i, label:d})), fmt:r => { const d = r.detail || {}; return {score:Number(r.score).toLocaleString(), sub:[d.g, d.c && d.c + ' 콤보'].filter(Boolean).join(' · ')}; }});
    sel.onchange = draw; draw();
  }
}
function renderRecords(){
  const s = save.stats;
  $('recStats').innerHTML = [[s.plays, '연주'], [ALL_SONGS.filter(g => songPassed(g.id)).length + '/' + ALL_SONGS.length, '완주한 곡'], [totalStars() + '/' + ALL_SONGS.length * 9, '별'], [s.notes.toLocaleString(), '처리한 음표'], [s.maxCombo, '최대 콤보'], [s.maraBars + '마디', '마라톤 최고'], [s.dailyStreak + '일', '오늘의 곡 연속'], [s.tempoBest ? s.tempoBest.toFixed(1) + '%' : '-', '박자 훈련']].map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('');
  $('achCount').textContent = `${ACH.filter(a => save.ach[a.id]).length}/${ACH.length}`;
  const ck = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  $('achList').innerHTML = ACH.map(a => `<div class="ach${save.ach[a.id] ? ' done' : ''}"><div class="m">${save.ach[a.id] ? ck : lockSvg}</div><div><b>${a.name}</b><span>${a.desc}</span></div></div>`).join('');
}
function renderSettings(){
  for(const [id, k] of [['setMusic', 'music'], ['setSfx', 'sfx'], ['setVib', 'vib']]){ const el = $(id); el.checked = !!save.set[k]; el.onchange = () => { save.set[k] = el.checked; persist(); audio(); applyAudio(); sfx('ui'); }; }
  const sp = $('setSpeed'), of = $('setOffset');
  sp.value = save.set.speed; of.value = save.set.offset;
  const lab = () => { $('speedTxt').textContent = (+save.set.speed).toFixed(1); $('offTxt').textContent = (save.set.offset > 0 ? '+' : '') + save.set.offset + 'ms'; };
  sp.oninput = () => { save.set.speed = +sp.value; lab(); persist(); }; of.oninput = () => { save.set.offset = +of.value; lab(); persist(); };
  lab();
}
let resetArm = 0;
$('resetBtn').onclick = () => { if(Date.now() - resetArm > 3000){ resetArm = Date.now(); $('resetBtn').textContent = '한 번 더 누르면 지워져요'; setTimeout(() => $('resetBtn').textContent = '기록 모두 지우기', 3000); return; } const set = save.set; save = DEF(); save.set = set; persist(); toast('기록을 지웠어요'); renderSettings(); };

/* 박자 맞추기 */
let calib = null;
$('calibBtn').onclick = () => {
  const a = audio(); if(!a){ toast('이 브라우저는 소리를 낼 수 없어요'); return; }
  if(a.state !== 'running') a.resume();
  calib = {t0:a.currentTime + 1, bpm:100, taps:[], n:16, timer:0};
  $('calibDots').innerHTML = Array.from({length:16}, () => '<i></i>').join('');
  $('calibTxt').textContent = '들어요'; $('calibSub').textContent = '딸깍에 맞춰 눌러요';
  for(let i = 0; i < 16; i++) playEvent({k:'click', acc:i % 4 === 0}, calib.t0 + i * .6);
  showScreen('scrCalib', true);
  calib.timer = setTimeout(finishCalib, (1 + 16 * .6 + .6) * 1000);
};
function calibTap(){
  if(!calib) return; const t = actx.currentTime - (actx.outputLatency || actx.baseLatency || 0);
  const i = Math.round((t - calib.t0) / .6); if(i < 0 || i >= 16) return;
  calib.taps.push(t - (calib.t0 + i * .6));
  const dots = $('calibDots').children; if(dots[i]) dots[i].classList.add('on');
  $('calibTxt').textContent = calib.taps.length + '/16';
}
function finishCalib(){
  if(!calib) return;
  const tp = calib.taps.slice(2).sort((a, b) => a - b);
  if(tp.length < 6){ $('calibTxt').textContent = '다시 해요'; $('calibSub').textContent = '눌린 횟수가 적어요'; calib = null; return; }
  const med = tp[Math.floor(tp.length / 2)] * 1000;
  save.set.offset = clamp(Math.round(med / 5) * 5, -200, 200); persist(); grant('calib');
  $('calibTxt').textContent = (save.set.offset > 0 ? '+' : '') + save.set.offset + 'ms'; $('calibSub').textContent = save.set.offset > 0 ? '조금 늦게 들리는 기기예요. 보정했어요' : save.set.offset < 0 ? '조금 일찍 누르는 편이에요. 보정했어요' : '딱 맞아요';
  calib = null; renderSettings();
}
$('calibTap').addEventListener('pointerdown', e => { e.preventDefault(); calibTap(); });
$('calibClose').onclick = () => { clearTimeout(calib?.timer); calib = null; $('scrCalib').classList.remove('on'); renderSettings(); };

/* 버튼 */
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { audio(); sfx('ui'); showScreen(b.dataset.go); }));
$('playBtn').onclick = () => { audio(); sfx('ui'); selStage = clamp(save.lastStage || 0, 0, STAGES.length - 1); if(!stageUnlocked(selStage)) selStage = 0; showScreen('scrStage'); };
$('dailyBtn').onclick = () => { audio(); startDaily(); };
$('marathonBtn').onclick = () => { audio(); startMarathon(); };
function pause(){ if(state !== 'play') return; if(window.PauseKit) $('pauseGoals').innerHTML = PauseKit.goals(ACH, save.ach); pauseSound(); pausedAt = clock(); state = 'pause'; if(useAudio) actx.suspend(); $('pauseInfo').textContent = `${cur.song.name} · 콤보 ${combo} · 체력 ${Math.round(life)}`; showScreen('scrPause', true); }
function pauseSound(){ $('pMusic').textContent = save.set.music ? '음악 켜짐' : '음악 꺼짐'; $('pSfx').textContent = save.set.sfx ? '효과음 켜짐' : '효과음 꺼짐'; }
$('pMusic').onclick = () => { save.set.music = !save.set.music; applyAudio(); persist(); pauseSound(); };
$('pSfx').onclick = () => { save.set.sfx = !save.set.sfx; applyAudio(); persist(); pauseSound(); };
function resume(){
  if(state !== 'pause') return; $('scrPause').classList.remove('on');
  const go = () => { if(!useAudio){ const gap = clock() - pausedAt; perfBase += gap * 1000; } state = 'play'; pressed = [false, false]; };
  if(useAudio) actx.resume().then(go); else go();
}
$('pauseBtn').onclick = pause; $('resumeBtn').onclick = resume;
$('retryBtn').onclick = () => { $('scrPause').classList.remove('on'); if(useAudio) actx.resume(); state = 'play'; retry(); };
$('quitBtn').onclick = () => { if(useAudio) actx.resume(); toMenu(); showScreen(mode === 'song' ? 'scrStage' : 'scrTitle'); };
$('againBtn').onclick = () => retry();
$('nextBtn').onclick = () => { const nx = nextSong(); if(!nx) return; const si = cur.gi < 2 ? cur.si : cur.si + 1, gi = cur.gi < 2 ? cur.gi + 1 : 0; startSong(si, gi, cur.diff); };
$('toStageBtn').onclick = () => { const m = mode === 'practice' ? cur.from : mode; toMenu(); if(m === 'song'){ selStage = cur.si; showScreen('scrStage'); } else showScreen('scrTitle'); };
document.addEventListener('visibilitychange', () => { if(document.hidden) pause(); });

/* 입력 */
const K0 = ['KeyF', 'KeyD', 'KeyS', 'Space', 'ArrowLeft', 'ArrowDown'], K1 = ['KeyJ', 'KeyK', 'KeyL', 'Enter', 'ArrowRight', 'ArrowUp'];
addEventListener('keydown', e => {
  if($('scrCalib').classList.contains('on') && (e.code === 'Space' || e.code === 'Enter')){ e.preventDefault(); if(!e.repeat) calibTap(); return; }
  if(e.code === 'Escape' || e.code === 'KeyP'){ if(state === 'play') pause(); else if(state === 'pause') resume(); return; }
  if(state !== 'play' || e.repeat) return;
  if(K0.includes(e.code)){ e.preventDefault(); press(0); } else if(K1.includes(e.code)){ e.preventDefault(); press(1); }
});
addEventListener('keyup', e => { if(K0.includes(e.code)) release(0); else if(K1.includes(e.code)) release(1); });
const ptr = new Map();
cv.addEventListener('pointerdown', e => { if(state !== 'play') return; e.preventDefault(); const l = e.clientX < W / 2 ? 0 : 1; ptr.set(e.pointerId, l); press(l); });
const up = e => { const l = ptr.get(e.pointerId); if(l === undefined) return; ptr.delete(e.pointerId); if(![...ptr.values()].includes(l)) release(l); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', up);

/* 루프 */
let last = performance.now();
function loop(t){ document.documentElement.classList.toggle('nr-hide', state === 'play'); if(window.AutoQ) AutoQ.frame('metronome', t - last, resize); const dt = Math.min(.05, (t - last) / 1000); last = t; update(dt); render(dt); requestAnimationFrame(loop); }
requestAnimationFrame(loop);
renderTitle();
if(window.GameRank) GameRank.init('metronome').then(r => { if(!r) return; showScreen('scrRank'); if(r.error) toast(r.error); else toast(`랭킹에 올렸어요${r.rank ? ' · ' + r.rank + '위' : ''}`); });

window.__mr = {restK, restN, benchPts, denseK, dewPts, rtlK, tenPts, nervK, harePts, pickyK, turtlePts, brtK, showerN, showerPts, sproutMax, swingN, swingPts, tmeK, decadeD, decadePts, set combo(v){ combo = v; }, wneK, nestN, lsnK, tumbleN, decelK, coolK, breezeN, pendN, mistEdge, mistA, ladderN, get hitLog(){ return hitLog; }, splatA, splatAdd, fogEdge, fogA, heatK, speedPx, cloudA, flowDt, scarMax, modAlpha, patchLane, phantomN, get state(){ return state; }, get bossHp(){ return bossHp; }, get bossBroken(){ return bossBroken; }, get T(){ return T; }, get counts(){ return counts; }, get life(){ return life; }, set life(v){ life = v; }, set auto(v){ auto = v; }, startSong, startDaily, startMarathon, startTempo, press, release, songNow, speedPx, get save(){ return save; }, currentScore, end, buildSong, STAGES, get pts(){ return pts; }};
})();
