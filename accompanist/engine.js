/* AI 반주자 엔진
   연습실(violin/index.html)의 음높이 검출(McLeod NSDF), 악보 음 읽기(OSMD), 피아노 소리를 옮겨 와
   "연주자를 따라가는 반주"에 맞게 다듬었어요. 화면 코드와 섞지 않으려고 따로 둬요. */
(function(){
'use strict';
let nsdf=null;
/* 연습실 detectPitch와 같은 방식. gate: 이보다 작은 소리는 무시(0~1 RMS), minHz: 가장 낮은 음 */
function detectPitch(buf,sr,gate,minHz){
  const n=buf.length;let ss=0;for(let i=0;i<n;i++)ss+=buf[i]*buf[i];const rms=Math.sqrt(ss/n);
  if(rms<gate)return{f:0,cl:0,rms};
  const maxLag=Math.min(Math.floor(sr/(minHz||60)),n>>1),minLag=Math.floor(sr/2700),W=n-maxLag;
  if(!nsdf||nsdf.length<maxLag+2)nsdf=new Float32Array(maxLag+2);
  for(let t=0;t<=maxLag;t++){let a=0,m=0;for(let i=0;i<W;i++){const x=buf[i],y=buf[i+t];a+=x*y;m+=x*x+y*y}nsdf[t]=m>0?2*a/m:0}
  const peaks=[];let t=1,maxP=0;while(t<maxLag&&nsdf[t]>0)t++;
  while(t<maxLag){while(t<maxLag&&nsdf[t]<=0)t++;let bt=-1,bv=-1;while(t<maxLag&&nsdf[t]>0){if(nsdf[t]>bv){bv=nsdf[t];bt=t}t++}
    if(bt>0&&bt<maxLag){peaks.push([bt,bv]);if(bv>maxP)maxP=bv}}
  const pk=peaks.find(p=>p[0]>=minLag&&p[1]>=0.9*maxP);if(!pk)return{f:0,cl:0,rms};
  const T=pk[0],a=nsdf[T-1],b=nsdf[T],c=nsdf[T+1],den=a-2*b+c,sh=den?0.5*(a-c)/den:0;
  return{f:sr/(T+sh),cl:b,rms}}

/* 연습실 noteMidi와 같음: 이조 악기는 소리 높이로 */
function noteMidi(n){const p=n.Pitch;let sh=0;try{sh=n.ParentStaffEntry.ParentStaff.ParentInstrument.PlaybackTranspose||0}catch(e){}
  if(p&&p.Frequency)return Math.round(12*Math.log2(p.Frequency/440)+69)+sh;return n.halfTone+12+sh}

/* 악보에서 독주 음(같은 박에 화음이면 한 묶음)과 반주 음(다른 모든 파트), 빠르기 지도를 뽑아요.
   q = 4분음표 단위 박, s = 악보 빠르기 그대로 칠 때의 초 */
function extract(sheet,soloIdx){
  const insts=sheet.Instruments,solo=insts[soloIdx];const soloAt=new Map(),acc=[],openS=new Map(),openA=new Map();
  const sms=sheet.SourceMeasures;
  sms.forEach(sm=>{const base=sm.AbsoluteTimestamp.RealValue*4;
    for(const vc of sm.VerticalSourceStaffEntryContainers){const ts=base+vc.Timestamp.RealValue*4;
      for(const se of vc.StaffEntries){if(!se)continue;const ins=se.ParentStaff&&se.ParentStaff.ParentInstrument;if(!ins)continue;const isSolo=ins===solo;
        for(const ve of se.VoiceEntries){if(ve.IsGrace)continue;for(const n of ve.Notes){if(!n.Pitch||(n.isRest&&n.isRest()))continue;
          const m=noteMidi(n),d=n.Length.RealValue*4,tie=n.NoteTie,open=isSolo?openS:openA;
          if(tie&&tie.StartNote&&tie.StartNote!==n){const e=open.get(tie.StartNote);if(e)e.dq=Math.max(e.dq,ts+d-e.q);continue}
          let e;
          if(isSolo){const k=Math.round(ts*480);e=soloAt.get(k);if(!e){e={q:ts,dq:d,midis:[]};soloAt.set(k,e)}if(!e.midis.includes(m))e.midis.push(m);e.dq=Math.max(e.dq,d)}
          else{e={q:ts,dq:d,midi:m};acc.push(e)}
          if(tie&&tie.StartNote===n)open.set(n,e)}}}}});
  const soloEv=[...soloAt.values()].sort((a,b)=>a.q-b.q);acc.sort((a,b)=>a.q-b.q);
  // 빠르기 지도
  let bpm=sms[0]&&sms[0].TempoInBPM||sheet.DefaultStartTempoInBpm||100;const tempo=[{q:0,bpm,s:0}];
  sms.forEach(sm=>{const b=sm.TempoInBPM,q=sm.AbsoluteTimestamp.RealValue*4;if(b>0&&Math.abs(b-tempo[tempo.length-1].bpm)>0.01)tempo.push({q,bpm:b,s:0})});
  for(let i=1;i<tempo.length;i++){const p=tempo[i-1];tempo[i].s=p.s+(tempo[i].q-p.q)*60/p.bpm}
  const seg=q=>{let i=tempo.length-1;while(i>0&&tempo[i].q>q+1e-9)i--;return tempo[i]};
  const secAt=q=>{const t=seg(q);return t.s+(q-t.q)*60/t.bpm};
  const bpmAt=q=>seg(q).bpm;
  const qAt=s=>{let i=tempo.length-1;while(i>0&&tempo[i].s>s+1e-9)i--;const t=tempo[i];return t.q+(s-t.s)*t.bpm/60};
  for(const e of soloEv)e.s=secAt(e.q);for(const e of acc){e.s=secAt(e.q);e.se=secAt(e.q+e.dq)}
  const measures=sms.map((sm,i)=>({q:sm.AbsoluteTimestamp.RealValue*4,dq:sm.Duration.RealValue*4,n:i+1}));
  const endQ=measures.length?measures[measures.length-1].q+measures[measures.length-1].dq:0;
  return{solo:soloEv,acc,tempo,measures,secAt,qAt,bpmAt,endQ,endS:secAt(endQ),baseBpm:Math.round(tempo[0].bpm)}}

window.AccEngine={detectPitch,noteMidi,extract};
})();
