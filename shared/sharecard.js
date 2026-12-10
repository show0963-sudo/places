/* 누크 공유 카드: 방들의 기록 카드를 1080×1350 이미지로 그려 공유하거나 저장해요.
   NookShare.save({room, title, sub, stats:[[이름, 값, 변화]], rows:[[제목, 설명, 배지]], bars:[[이름, 값]], file})
   외부 라이브러리 없이 캔버스만 써요. Glass 라이트 색, Pretendard(없으면 기본 글꼴). */
(function(){
  const C={bg:'#F2F2F7',card:'rgba(255,255,255,.86)',ink:'#1C1C1E',sub:'#6E6E73',acc:'#007AFF',ok:'#248A3D',line:'rgba(60,60,67,.12)',tile:'#F7F7FA',bar:'#C7DDF8'};
  const F=(w,s)=>`${w} ${s}px "Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif`;
  function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
  function fit(g,t,w){t=String(t);if(g.measureText(t).width<=w)return t;while(t.length>1&&g.measureText(t+'…').width>w)t=t.slice(0,-1);return t+'…'}
  function draw(o){const W=1080,H=1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
    // 바탕: 연한 회색 + 파란 빛 두 개
    g.fillStyle=C.bg;g.fillRect(0,0,W,H);
    [[180,120,520,'rgba(0,122,255,.16)'],[960,1250,560,'rgba(88,86,214,.12)']].forEach(([x,y,r,c])=>{const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,c);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,W,H)});
    g.save();g.shadowColor='rgba(0,0,0,.08)';g.shadowBlur=40;g.shadowOffsetY=12;rr(g,60,60,W-120,H-120,44);g.fillStyle=C.card;g.fill();g.restore();
    const X=110,IW=W-220;let y=150;
    g.fillStyle=C.acc;g.font=F(700,30);g.fillText(o.room||'블레스 누크',X,y);y+=74;
    g.fillStyle=C.ink;g.font=F(800,64);g.fillText(fit(g,o.title||'',IW),X,y);y+=48;
    if(o.sub){g.fillStyle=C.sub;g.font=F(500,28);g.fillText(fit(g,o.sub,IW),X,y);y+=24}
    y+=36;
    const st=(o.stats||[]).slice(0,4);if(st.length){const cols=st.length>2?2:st.length,gap=24,tw=(IW-gap*(cols-1))/cols,th=150;
      st.forEach((s,i)=>{const cx=X+(i%cols)*(tw+gap),cy=y+Math.floor(i/cols)*(th+gap);rr(g,cx,cy,tw,th,28);g.fillStyle=C.tile;g.fill();
        g.fillStyle=C.sub;g.font=F(600,26);g.fillText(fit(g,s[0],tw-60),cx+30,cy+50);g.fillStyle=C.ink;g.font=F(800,58);g.fillText(fit(g,s[1],tw-60),cx+30,cy+108);
        if(s[2]){g.fillStyle=/^-/.test(s[2])?C.sub:C.ok;g.font=F(700,24);g.fillText(s[2],cx+30,cy+136)}});
      y+=Math.ceil(st.length/cols)*(th+gap)+16}
    const rows=(o.rows||[]).slice(0,Math.min(8,o.rowsMax||3));if(rows.length){g.fillStyle=C.ink;g.font=F(700,32);g.fillText(o.rowsTitle||'',X,y+10);y+=40;
      rows.forEach(r=>{if(o.bars&&o.bars.length&&y+96>H-420)return;if(y+96>H-150)return;g.strokeStyle=C.line;g.lineWidth=2;g.beginPath();g.moveTo(X,y);g.lineTo(X+IW,y);g.stroke();
        let bw=0;if(r[2]){g.font=F(700,26);bw=g.measureText(r[2]).width+36;rr(g,X+IW-bw,y+24,bw,46,23);g.fillStyle='rgba(52,199,89,.16)';g.fill();g.fillStyle=C.ok;g.fillText(r[2],X+IW-bw+18,y+56)}
        g.fillStyle=C.ink;g.font=F(700,32);g.fillText(fit(g,r[0],IW-bw-30),X,y+46);g.fillStyle=C.sub;g.font=F(500,24);g.fillText(fit(g,r[1]||'',IW-bw-30),X,y+80);y+=96});
      y+=20}
    const bars=(o.bars||[]).slice(-6);if(bars.length){y=Math.max(y,H-400);g.fillStyle=C.ink;g.font=F(700,32);g.fillText(o.barsTitle||'',X,y+10);y+=40;
      const bh=H-200-y-50,mx=Math.max(1,...bars.map(b=>b[1])),bw=IW/bars.length;
      bars.forEach((b,i)=>{const h=Math.max(6,b[1]/mx*(bh-40)),bx=X+i*bw+bw*.2,by=y+bh-h;rr(g,bx,by,bw*.6,h,Math.min(12,h/2));g.fillStyle=i===bars.length-1?C.acc:C.bar;g.fill();
        g.textAlign='center';g.fillStyle=C.sub;g.font=F(600,22);g.fillText(b[0],bx+bw*.3,y+bh+32);if(b[1]){g.fillStyle=C.ink;g.font=F(700,22);g.fillText(String(b[1]),bx+bw*.3,by-10)}g.textAlign='left'})}
    g.fillStyle=C.sub;g.font=F(600,26);g.fillText('블레스 누크 · blessbannatt.com',X,H-110);
    return cv}
  async function save(o){try{await (document.fonts&&document.fonts.ready)}catch(e){}
    const cv=draw(o),blob=await new Promise(r=>cv.toBlob(r,'image/png'));if(!blob)throw new Error('이미지를 만들지 못했어요');
    const name=(o.file||'nook-record')+'.png',file=new File([blob],name,{type:'image/png'});
    if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],text:o.text||''});return 'shared'}catch(e){if(e&&e.name==='AbortError')return 'cancel'}}
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);return 'saved'}
  window.NookShare={draw,save};
})();
