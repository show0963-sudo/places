/* AI 반주자: 악보를 열고 → 마이크로 연주를 듣고 → 그 빠르기에 맞춰 피아노 반주를 들려줘요.
   따라가기 방식(간단한 악보 추적):
   - 독주 음 j(다음에 나올 음)를 기다리다, 그 음(또는 1~3음 뒤)이 들리면 맞춘 것으로 보고
   - 최근 맞춘 음 4개로 빠르기를 다시 재고, 반주 위치를 0.35초 동안 부드럽게 당기거나 늦춰요.
   - 연주자가 멈추면 반주는 다음 독주 음 바로 뒤에서 기다려요(첫 음은 딱 그 자리에서). */
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const QS=new URLSearchParams(location.search),SELFTEST=QS.has('selftest'),BLEED=+(QS.get('bleed')||0.15);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const LS={get(k,d){try{const v=localStorage.getItem('acc.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('acc.'+k,JSON.stringify(v))}catch(e){}}};
const settings=Object.assign({speed:100,mode:'follow',vol:80,gate:10,kind:'voice'},LS.get('settings',{}));
const saveSettings=()=>LS.set('settings',settings);
let toastT=0;function toast(msg,ms=2800){const t=$('#toast');t.textContent=msg;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),ms)}
const NOTE=['도','도#','레','레#','미','파','파#','솔','솔#','라','라#','시'];
const noteName=m=>NOTE[((m%12)+12)%12]+(Math.floor(m/12)-1);

/* ====== 저장(내 기기 IndexedDB): 연 악보와 연습 횟수 ====== */
const DB={db:null,mem:new Map(),
  open(){return new Promise(res=>{try{const r=indexedDB.open('nook-accompanist',1);r.onupgradeneeded=()=>r.result.createObjectStore('scores',{keyPath:'id'});
    r.onsuccess=()=>{this.db=r.result;res()};r.onerror=()=>res()}catch(e){res()}})},
  tx(mode,fn){return new Promise((res,rej)=>{const t=this.db.transaction('scores',mode);const r=fn(t.objectStore('scores'));t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error)})},
  put(v){return this.db?this.tx('readwrite',o=>o.put(v)):(this.mem.set(v.id,v),Promise.resolve())},
  get(k){return this.db?this.tx('readonly',o=>o.get(k)):Promise.resolve(this.mem.get(k))},
  all(){return this.db?this.tx('readonly',o=>o.getAll()):Promise.resolve([...this.mem.values()])},
  del(k){return this.db?this.tx('readwrite',o=>o.delete(k)):(this.mem.delete(k),Promise.resolve())}};

/* ====== 소리 ====== */
let ac=null,master=null,testBus=null;
function ensureAudio(){if(ac){if(ac.state==='suspended')ac.resume();return}
  ac=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
  const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=3;comp.connect(ac.destination);
  master=ac.createGain();master.gain.value=settings.vol/100;master.connect(comp)}
const midiToFreq=m=>440*Math.pow(2,(m-69)/12);
/* 연습실 pianoTone과 같은 피아노 소리(세 겹 배음 + 감쇠) */
function pianoTone(when,m,dur,pk){const f=midiToFreq(m),end=when+Math.max(0.15,dur*0.95),dec=Math.max(0.6,3.2-(m-48)*0.04);
  for(const[h,a,t]of[[1,1,'triangle'],[2,0.35,'sine'],[3,0.12,'sine']]){const o=ac.createOscillator(),g=ac.createGain();o.type=t;o.frequency.value=f*h;
    g.gain.setValueAtTime(0.0001,when);g.gain.exponentialRampToValueAtTime(pk*a,when+0.005);g.gain.exponentialRampToValueAtTime(pk*a*0.35,when+Math.min(dec*0.3,Math.max(0.01,dur)));g.gain.setTargetAtTime(0.0001,end,0.08);
    o.connect(g).connect(master);if(SELFTEST&&testBus&&h===1&&BLEED){const b=ac.createGain();b.gain.value=BLEED;g.connect(b).connect(testBus)}o.start(when);o.stop(end+0.6)}}

/* ====== 마이크 ====== */
let analyser=null,anBuf=null;
async function ensureMic(){ensureAudio();if(analyser)return true;const an=ac.createAnalyser();an.fftSize=2048;
  if(SELFTEST){testBus=ac.createGain();testBus.gain.value=1;testBus.connect(an);analyser=an;anBuf=new Float32Array(an.fftSize);return true}
  try{const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:false}});
    ac.createMediaStreamSource(st).connect(an);analyser=an;anBuf=new Float32Array(an.fftSize);return true}
  catch(e){toast('마이크를 쓸 수 없어요. 주소창의 자물쇠를 눌러 마이크를 허용해 주세요');return false}}

/* ====== 악보 ====== */
let osmd=null,piece=null,S=null,soloIdx=0,steps=[],stepIdx=0;
function binStr(buf){const u=new Uint8Array(buf);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return s}
function dataFromBuffer(buf){const u=new Uint8Array(buf,0,2);return u[0]===0x50&&u[1]===0x4B?binStr(buf):new TextDecoder().decode(buf)}
function titleOf(data,fallback){if(typeof data==='string'&&data.charCodeAt(0)!==0x50){const m=data.match(/<work-title>([^<]+)<\/work-title>/)||data.match(/<movement-title>([^<]+)<\/movement-title>/);if(m)return m[1].trim()}return fallback}
const hashId=s=>{let h=2166136261;for(let i=0;i<s.length;i+=Math.max(1,s.length>>12))h=Math.imul(h^s.charCodeAt(i),16777619);return 'a'+(h>>>0).toString(36)+s.length.toString(36)};

async function openData(data,name,extra){const id=(extra&&extra.id)||hashId(data);const old=await DB.get(id).catch(()=>null);
  const rec=Object.assign({id,name,data,added:Date.now(),plays:0,secs:0},old||{},extra||{},{last:Date.now()});await DB.put(rec).catch(()=>{});openPiece(rec)}

async function openPiece(rec){stop();piece=rec;show('play');
  $('#pTitle').textContent=rec.name;$('#pSub').textContent='악보를 읽는 중…';
  if(!window.opensheetmusicdisplay){$('#pSub').textContent='악보 그리기 도구를 불러오지 못했어요. 인터넷 연결을 확인해 주세요';return}
  if(!osmd){osmd=new opensheetmusicdisplay.OpenSheetMusicDisplay($('#score'),{autoResize:false,backend:'svg',drawTitle:true,drawSubtitle:false,drawComposer:true,drawPartNames:true,autoBeam:true,followCursor:false,cursorsOptions:[{type:0,color:'#0A84FF',alpha:0.4,follow:false}]});
    try{osmd.EngravingRules.DefaultFontFamily='Pretendard Variable, Pretendard, sans-serif'}catch(e){}}
  try{await osmd.load(rec.data)}catch(e){console.error(e);$('#pSub').textContent='악보를 읽지 못했어요: '+e.message;return}
  const insts=osmd.Sheet.Instruments;const KEYS=/piano|pianoforte|klavier|clavier|harp|organ|피아노|harpsichord|cembalo/i;
  if(rec.partIdx==null||rec.partIdx>=insts.length){const i=insts.findIndex(x=>!KEYS.test(x.Name||''));rec.partIdx=i<0?0:i}
  soloIdx=rec.partIdx;
  $('#partSel').innerHTML=insts.map((x,i)=>`<option value="${i}">${esc(x.Name||('파트 '+(i+1)))}</option>`).join('');$('#partSel').value=soloIdx;
  build();
  try{const ph=innerWidth<760;osmd.setOptions({drawTitle:!ph,drawComposer:!ph,cursorsOptions:[{type:0,color:'#0A84FF',alpha:0.4,follow:false}]});osmd.zoom=ph?0.7:0.9;osmd.render()}catch(e){console.error(e);toast('악보 그리기 실패: '+e.message)}
  buildSteps();
  $('#fromM').max=S.measures.length;$('#fromM').value=1;
  renderRecent()}
function build(){S=AccEngine.extract(osmd.Sheet,soloIdx);
  const insts=osmd.Sheet.Instruments;const accNames=insts.filter((_,i)=>i!==soloIdx).map(x=>x.Name).filter(Boolean).join('·');
  $('#pSub').textContent=`${S.measures.length}마디 · 악보 빠르기 ${S.baseBpm} BPM`+(accNames?` · 반주: ${accNames}`:'');
  if(!S.acc.length)toast('반주 파트가 없는 악보예요. 독주 + 피아노 악보를 열어 주세요',4200);
  if(!S.solo.length)toast('고른 파트에 음이 없어요. 내 파트를 바꿔 주세요',4200)}
function buildSteps(){steps=[];stepIdx=0;try{const c=osmd.cursor;c.show();c.reset();let g=0;while(!c.Iterator.EndReached&&g++<30000){steps.push(c.Iterator.currentTimeStamp.RealValue*4);c.next()}c.reset()}catch(e){}}
let lastTop=-1;
function cursorToQ(q){if(!steps.length)return;let lo=0,hi=steps.length-1;while(lo<hi){const mid=(lo+hi+1)>>1;if(steps[mid]<=q+1e-6)lo=mid;else hi=mid-1}
  const c=osmd.cursor;if(lo<stepIdx){c.reset();stepIdx=0}let g=0;while(stepIdx<lo&&g++<400){c.next();stepIdx++}
  const el=c.cursorElement;if(el){const top=el.offsetTop;if(Math.abs(top-lastTop)>20){lastTop=top;const r=el.getBoundingClientRect();if(r.top<120||r.bottom>innerHeight-40)el.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}}}

/* ====== 따라가기 + 반주 예약 ====== */
const R={on:false};
const LA=0.12; // 미리 예약하는 시간(초)
function posAt(t){const m=R.m;if(t<=m.t1)return m.s0+(t-m.t0)*m.r0;return m.s0+(m.t1-m.t0)*m.r0+(t-m.t1)*m.r1}
function timeAt(s){const m=R.m,s1=m.s0+(m.t1-m.t0)*m.r0;if(s<=s1)return m.t0+(s-m.s0)/m.r0;return m.t1+(s-s1)/m.r1}
function setMap(t,s,r0,dur,r1){R.m={t0:t,s0:s,r0,t1:t+dur,r1}}
function follow(){return R.mode==='follow'}
/* 반주가 앞서 나갈 수 있는 끝: 다음 독주 음 + 0.35박. 첫 음, 긴 음·쉼 뒤(1.5박 넘게 빈 뒤)에는 연주자가 들어올 때까지 딱 그 자리에서 기다려요 */
function limit(){if(!follow())return Infinity;const e=S.solo[R.j];if(!e)return Infinity;const beat=60/S.bpmAt(e.q),pv=S.solo[R.j-1];
  const free=R.heard&&pv&&e.s-pv.s<=1.5*beat;return e.s+(free?0.35*beat:0)}

async function start(){if(!S||R.on)return;ensureAudio();
  const mode=settings.mode;if(mode==='follow'&&!(await ensureMic()))return;
  const fm=clamp((+$('#fromM').value||1)-1,0,S.measures.length-1),q0=S.measures[fm].q,s0=S.secAt(q0),now=ac.currentTime;
  const rate=settings.speed/100;
  Object.assign(R,{on:true,mode,rate,startRate:rate,j:S.solo.findIndex(e=>e.q>=q0-1e-6),ap:S.acc.findIndex(a=>a.q>=q0-1e-6),heard:0,pts:[],recent:[],plog:[],truth:[],dbg:[],
    startedAt:Date.now(),miss:0,waiting:false,D:{cand:null,n:0,t:0,pm:0,last:null,hi:0,lo:1,dip:false,lastNote:null},sStart:s0});
  if(R.j<0)R.j=S.solo.length;if(R.ap<0)R.ap=S.acc.length;
  setMap(now+0.25,s0,rate,0,rate);
  if(SELFTEST)selfPerform(now+0.25,s0);
  R.timer=setInterval(tick,20);R.raf=requestAnimationFrame(frame);
  $('#playBtn').textContent='멈춤';$('#playBtn').classList.add('stop');try{navigator.wakeLock&&navigator.wakeLock.request('screen').then(w=>R.wake=w).catch(()=>{})}catch(e){}}
function stop(done){if(!R.on)return;R.on=false;clearInterval(R.timer);cancelAnimationFrame(R.raf);
  try{master.gain.cancelScheduledValues(ac.currentTime);master.gain.setTargetAtTime(0,ac.currentTime,0.05);setTimeout(()=>{if(!R.on)master.gain.value=settings.vol/100},400)}catch(e){}
  try{R.wake&&R.wake.release()}catch(e){}
  $('#playBtn').textContent='시작';$('#playBtn').classList.remove('stop');$('#live').className='live';$('#lvState').textContent=done?'끝까지 연주했어요':'멈춤';
  const secs=Math.round((Date.now()-R.startedAt)/1000);
  if(piece&&secs>=5){piece.plays=(piece.plays||0)+1;piece.secs=(piece.secs||0)+secs;piece.partIdx=soloIdx;DB.put(piece).catch(()=>{});renderRecent()}}

function tick(){if(!R.on)return;const now=ac.currentTime;
  if(SELFTEST&&R.vs)selfTick(now);
  if(follow())listen(now);
  const L=limit();
  if(posAt(now)>L){setMap(now,L,R.rate,0,R.rate);R.waiting=true}else R.waiting=false;
  const sAhead=Math.min(posAt(now+LA),L),lat=ac.outputLatency||ac.baseLatency||0,vol=0.2;
  while(R.ap<S.acc.length&&S.acc[R.ap].s<sAhead-1e-6){const a=S.acc[R.ap++];
    let when=timeAt(a.s);if(when<now-0.06&&a.s<posAt(now)-0.2)continue; // 너무 늦은 음은 건너뛰어요
    const dur=Math.max(0.08,(a.se-a.s)/R.rate);
    R.plog.push({s:a.s,t:when});
    when=Math.max(now+0.005,when-lat);pianoTone(when,a.midi,dur,vol);R.recent.push({m:a.midi,t:when+lat});}
  if(R.recent.length>40)R.recent.splice(0,R.recent.length-40);
  const p=posAt(now);
  if(p>=S.endS+0.3||(R.ap>=S.acc.length&&R.j>=S.solo.length&&p>=(S.acc.length?S.acc[S.acc.length-1].se:0)+0.5))stop(true)}

/* 소리 듣기: 같은 음높이가 2번(약 40ms) 이어지면 새 음의 시작으로 봐요. 소리가 끊기거나 활을 바꿔 세기가 다시 오르면 같은 음도 새로 셉니다 */
function listen(now){analyser.getFloatTimeDomainData(anBuf);const gate=settings.gate/1000;
  const r=AccEngine.detectPitch(anBuf,ac.sampleRate,gate,60),D=R.D,tf=now-anBuf.length/ac.sampleRate*0.5;
  D.hi=Math.max(r.rms,D.hi*0.99);
  if(r.rms<D.hi*0.45){D.dip=true;D.lo=Math.min(D.lo,r.rms)}
  if(D.dip&&r.rms>Math.max(D.lo*2,gate*2)&&r.rms>D.hi*0.7){D.last=null;D.dip=false;D.lo=1}
  if(!(r.f>0&&r.cl>0.85)){D.n=0;D.cand=null;if(r.rms<gate)D.last=null;R.heardNote=null;return}
  const pm=69+12*Math.log2(r.f/440),k=Math.round(pm);R.heardNote=k;
  if(k===D.cand){D.n++;D.pm=(D.pm*(D.n-1)+pm)/D.n}else{D.cand=k;D.n=1;D.t=tf;D.pm=pm}
  if(D.n===2&&k!==D.last){D.last=k;D.hi=r.rms;onOnset(D.pm,D.t)}}

const near=(pm,m)=>Math.abs(pm-m)<0.6||Math.abs(pm-m-12)<0.6||Math.abs(pm-m+12)<0.6;
function onOnset(pm,t,forced){if(!R.on||!follow())return;
  // 스피커에서 막 나온 반주 음과 같은 높이면, 바로 다음 음(k=0)일 때만 받아요(앞질러 건너뛰지 않게)
  const bleed=!forced&&R.recent.some(x=>Math.abs(x.t-t)<0.12&&near(pm,x.m));
  let hit=-1;
  for(let k=0;k<4;k++){const e=S.solo[R.j+k];if(!e)break;
    if(forced||e.midis.some(m=>near(pm,m))){
      const early=R.waiting?0:timeAt(e.s)-t; // 반주 기준으로 몇 초 일찍 들렸나(전주에 같은 선율이 나와도 속지 않게)
      if(!forced&&(early>Math.max(1.0,1.5*60/S.bpmAt(e.q)/R.rate)||(bleed&&(k>0||early>0.25))))continue;hit=R.j+k;break}}
  if(SELFTEST)R.dbg.push({pm:+pm.toFixed(2),t:+t.toFixed(3),j:R.j,hit,bleed,w:R.waiting});
  if(hit<0){R.miss++;return}
  R.miss=0;const e=S.solo[hit];if(hit>R.j||R.waiting)R.pts=[];R.j=hit+1;R.heard++;matched(e.s,t)}
function matched(s,t){const now=ac.currentTime;R.pts.push({s,t});if(R.pts.length>4)R.pts.shift();
  const P=R.pts;
  if(P.length>=3){let mt=0,ms=0;for(const p of P){mt+=p.t;ms+=p.s}mt/=P.length;ms/=P.length;let c=0,v=0;for(const p of P){c+=(p.t-mt)*(p.s-ms);v+=(p.t-mt)*(p.t-mt)}
    if(v>0.02){const r=clamp(c/v,0.4,2.5);R.rate=R.rate*0.35+r*0.65}}
  const pred=s+(now-t)*R.rate,cur=posAt(now),e=pred-cur;
  if(R.heard===1||Math.abs(e)>1.2)setMap(now,pred,R.rate,0,R.rate);
  else{const T=0.35;setMap(now,cur,Math.max(R.rate*0.15,R.rate+e/T),T,R.rate)}}
function tap(){if(!R.on){start();return}if(!follow())return;onOnset(0,ac.currentTime,true)}

function frame(){if(!R.on)return;const now=ac.currentTime,p=Math.max(R.sStart,posAt(now)),q=S.qAt(p);
  cursorToQ(q);
  let mi=0;while(mi<S.measures.length-1&&S.measures[mi+1].q<=q+1e-6)mi++;
  $('#lvBar').textContent=(mi+1)+' / '+S.measures.length;
  $('#lvBpm').textContent=Math.round(S.bpmAt(q)*R.rate)+' BPM';
  $('#lvNote').textContent=R.heardNote!=null?noteName(R.heardNote):'–';
  const waitFirst=follow()&&!R.heard&&R.waiting;
  $('#lvState').textContent=!follow()?'일정하게 반주 중':waitFirst?'첫 음을 기다려요':R.waiting?'연주를 기다려요':R.heard?'따라가는 중':'반주 시작';
  $('#live').className='live '+(R.waiting?'wait':'go');
  R.raf=requestAnimationFrame(frame)}

/* ====== 자동 시험(?selftest): 빠르기가 흔들리는 가상 연주자를 마이크 대신 넣어요 ====== */
function selfPerform(t0,s0){const amp=+(QS.get('amp')||0.18),per=+(QS.get('per')||10),base=R.rate;
  R.vs={i:S.solo.findIndex(e=>e.s>=s0-1e-6),t0,s0,prevT:null,speed:s=>base*(1+amp*Math.sin(2*Math.PI*(s-s0)/per))};if(R.vs.i<0)R.vs.i=S.solo.length}
function selfTick(now){const V=R.vs;
  while(V.i<S.solo.length){const e=S.solo[V.i],pv=S.solo[V.i-1],beat=60/S.bpmAt(e.q);let at;
    const afterRest=!pv||V.prevT==null||(S.secAt(pv.q+pv.dq)<e.s-beat*0.99);
    if(afterRest){ // 쉼 뒤: 사람처럼 반주를 듣고 들어와요(앞선 음이 없으면 시작 시각)
      if(V.prevT==null&&e.s<=V.s0+1e-6)at=V.t0+0.4;else{if(posAt(now+0.3)<e.s)break;at=timeAt(e.s)+(Math.random()-0.5)*0.06}}
    else{let t=V.prevT,ss=pv.s;while(ss<e.s-1e-9){const ds=Math.min(0.01,e.s-ss);t+=ds/V.speed(ss);ss+=ds}at=t}
    if(at>now+0.3)break;at=Math.max(at,now+0.01);
    const nx=S.solo[V.i+1],end=at+(S.secAt(e.q+e.dq)-e.s)/V.speed(e.s)-0.035;
    R.truth.push({s:e.s,t:at});V.prevT=at;V.i++;
    const o=ac.createOscillator(),lp=ac.createBiquadFilter(),g=ac.createGain(),stop=Math.max(at+0.05,end);o.type='sawtooth';o.frequency.value=midiToFreq(Math.max(...e.midis));lp.type='lowpass';lp.frequency.value=2500;
    g.gain.setValueAtTime(0.0001,at);g.gain.exponentialRampToValueAtTime(0.3,at+0.02);g.gain.setValueAtTime(0.3,stop-0.02);g.gain.linearRampToValueAtTime(0.0001,stop);
    o.connect(lp).connect(g).connect(testBus);o.start(at);o.stop(stop+0.02)}}
function report(){const out=[];for(const tr of R.truth){const p=R.plog.find(x=>Math.abs(x.s-tr.s)<1e-4);if(p)out.push(p.t-tr.t)}
  const a=out.map(Math.abs).sort((x,y)=>x-y);const q=f=>a.length?a[Math.min(a.length-1,Math.floor(f*a.length))]:null;
  return{n:out.length,truth:R.truth.length,heard:R.heard,median:q(0.5),p90:q(0.9),max:a[a.length-1]}}

/* ====== 화면 ====== */
function show(v){$('#v-home').hidden=v!=='home';$('#v-play').hidden=v!=='play';scrollTo(0,0)}
async function renderRecent(){const list=(await DB.all().catch(()=>[])).sort((a,b)=>(b.last||0)-(a.last||0)).slice(0,12);
  $('#recent').innerHTML=list.length?list.map(r=>`<div class="item"><div class="grow"><div class="name">${esc(r.name)}</div><div class="meta">${r.plays?`반주 ${r.plays}번 · ${Math.max(1,Math.round((r.secs||0)/60))}분`:'아직 연주 전'} · ${new Date(r.last).toLocaleDateString('ko-KR')}</div></div><button class="btn" data-open="${esc(r.id)}">열기</button><button class="btn ghost" data-del="${esc(r.id)}" aria-label="목록에서 지우기">✕</button></div>`).join('')
    :'<div class="empty">아직 연 악보가 없어요. 파일을 열거나 무료 악보로 시작해 보세요.</div>'}
$('#recent').onclick=async e=>{const o=e.target.closest('[data-open]'),d=e.target.closest('[data-del]');
  if(o){const r=await DB.get(o.dataset.open);if(r){r.last=Date.now();DB.put(r);openPiece(r)}}
  if(d){await DB.del(d.dataset.del);renderRecent()}};

/* 무료 악보: 연습실과 같은 목록(가곡 = OpenScore Lieder, 현악 + 피아노 = PDMX) */
let cat=null;
async function loadCat(){if(cat)return cat;const[a,b]=await Promise.all([fetch('../violin/catalog.json').then(r=>r.json()).catch(()=>[]),fetch('../violin/pdmx/catalog.json').then(r=>r.json()).catch(()=>[])]);
  cat=b.filter(r=>/\+piano/.test(r.i||'')).map(r=>Object.assign(r,{c:r.c==='Unknown'?'작곡가 미상':r.c,kind:(r.i||'').split('+')[0]}))
    .concat(a.filter(r=>r.s==='l'&&(!r.i||/piano/i.test(r.i))).map(r=>Object.assign(r,{kind:'voice'})));return cat}
const srcUrl=r=>r.s==='p'?new URL(`../violin/pdmx/${r.id}.mxl`,location.href).href:`https://raw.githubusercontent.com/OpenScore/Lieder/main/scores/${r.p.split('/').map(encodeURIComponent).join('/')}/lc${r.id}.mxl`;
const norm=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
async function renderSamples(){const box=$('#samples');if(!cat)box.innerHTML='<div class="empty">목록을 불러오는 중…</div>';
  const all=await loadCat();if(!all.length){box.innerHTML='<div class="empty">목록을 못 불러왔어요. 인터넷 연결을 확인해 주세요.</div>';return}
  const w=norm($('#sampleQ').value.trim()).split(/\s+/).filter(Boolean);
  const hit=all.filter(r=>r.kind===settings.kind&&w.every(x=>norm(r.c+' '+r.t).includes(x)));
  box.innerHTML=`<div class="hint">${hit.length}곡${hit.length>80?' · 앞 80곡만 보여요, 검색으로 좁혀 보세요':''}</div>`+hit.slice(0,80).map(r=>`<div class="item"><div class="grow"><div class="name">${esc(r.t)}</div><div class="meta">${esc(r.c)}${r.set?' · '+esc(r.set):''}</div></div><button class="btn" data-ci="${all.indexOf(r)}">열기</button></div>`).join('')}
$('#samples').onclick=async e=>{const b=e.target.closest('[data-ci]');if(!b)return;const r=cat[+b.dataset.ci];b.textContent='여는 중…';
  try{await openUrl(srcUrl(r),r.t+' · '+r.c,{id:'cat-'+r.s+r.id,src:srcUrl(r)})}catch(err){toast('악보를 가져오지 못했어요');b.textContent='열기'}};
$$('#sampleKinds .chip').forEach(c=>{c.classList.toggle('on',c.dataset.k===settings.kind);c.onclick=()=>{settings.kind=c.dataset.k;saveSettings();$$('#sampleKinds .chip').forEach(x=>x.classList.toggle('on',x===c));renderSamples()}});
let sqT=0;$('#sampleQ').oninput=()=>{clearTimeout(sqT);sqT=setTimeout(renderSamples,200)};

async function openUrl(url,name,extra){const res=await fetch(url);if(!res.ok)throw new Error('HTTP '+res.status);const data=dataFromBuffer(await res.arrayBuffer());
  await openData(data,titleOf(data,name||decodeURIComponent(url.split('/').pop().replace(/\.(musicxml|xml|mxl)$/i,''))),Object.assign({src:url},extra||{}))}
$('#scoreFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;const data=dataFromBuffer(await f.arrayBuffer());e.target.value='';
  openData(data,titleOf(data,f.name.replace(/\.(musicxml|xml|mxl)$/i,'')))};
$('#scoreUrlBtn').onclick=()=>{const u=$('#scoreUrl').value.trim();if(!/^https?:\/\//.test(u))return toast('https://로 시작하는 주소를 넣어 주세요');openUrl(u).catch(()=>toast('그 주소에서 악보를 가져오지 못했어요'))};

$('#backHome').onclick=()=>{stop();show('home');history.replaceState(null,'',location.pathname+location.search)};
$('#partSel').onchange=()=>{stop();soloIdx=+$('#partSel').value;piece.partIdx=soloIdx;DB.put(piece).catch(()=>{});build()};
$$('#modeSeg button').forEach(b=>{b.classList.toggle('on',b.dataset.m===settings.mode);b.onclick=()=>{if(R.on)return toast('멈춘 뒤에 바꿔 주세요');settings.mode=b.dataset.m;saveSettings();$$('#modeSeg button').forEach(x=>x.classList.toggle('on',x===b));$('#tapBtn').hidden=settings.mode!=='follow'}});
$('#tapBtn').hidden=settings.mode!=='follow';
$('#speed').value=settings.speed;$('#speedVal').textContent=settings.speed+'%';
$('#speed').oninput=()=>{settings.speed=+$('#speed').value;$('#speedVal').textContent=settings.speed+'%';saveSettings()};
$('#vol').value=settings.vol;$('#vol').oninput=()=>{settings.vol=+$('#vol').value;saveSettings();if(master)master.gain.value=settings.vol/100};
$('#playBtn').onclick=()=>R.on?stop():start();
$('#tapBtn').onclick=tap;
addEventListener('keydown',e=>{if($('#v-play').hidden||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
  if(e.code==='Space'||e.code==='Enter'){e.preventDefault();tap()}else if(e.code==='Escape')stop()});

/* 연습실에서 "반주자로 열기": #v=<연습실 악보 id>&p=<파트>. 연습실 저장소(violin-practice)는 읽기만 해요 */
async function fromPractice(id,p){
  try{if(indexedDB.databases){const l=await indexedDB.databases();if(!l.some(d=>d.name==='violin-practice'))return false}}catch(e){}
  const rec=await new Promise(res=>{try{const r=indexedDB.open('violin-practice');r.onupgradeneeded=()=>{r.transaction.abort();res(null)};
    r.onsuccess=()=>{const db=r.result;try{const g=db.transaction('scores','readonly').objectStore('scores').get(id);g.onsuccess=()=>{res(g.result);db.close()};g.onerror=()=>{res(null);db.close()}}catch(e){res(null);db.close()}};r.onerror=()=>res(null)}catch(e){res(null)}});
  if(!rec||!rec.data)return false;await openData(rec.data,rec.name,{id:'v-'+id,partIdx:isNaN(p)?undefined:p,from:'practice'});return true}

(async()=>{await DB.open();renderRecent();renderSamples();
  const h=new URLSearchParams(location.hash.slice(1));
  if(h.get('v')){const ok=await fromPractice(h.get('v'),parseInt(h.get('p'),10));if(!ok)toast('연습실 악보를 찾지 못했어요. 이 기기에서 연습실로 악보를 먼저 열어 주세요',4200)}
  else if(QS.get('url'))openUrl(QS.get('url')).catch(()=>toast('악보를 가져오지 못했어요'))})();
window.__acc={R,get S(){return S},report,openUrl,start,stop,tap};
