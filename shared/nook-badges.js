/* 누크 배지: 방마다 기록으로 저절로 받는 배지. 저장은 방 키(예: gym.badges, vp.badges)라 누크 싱크가 함께 맞춰요.
   NookBadges.check(key, list) → 새로 받은 배지 배열. list: [{id, n:이름, d:설명, g:그룹 글자, ok:()=>bool, p:()=>[지금, 목표]}]
   NookBadges.html(key, list, {title}) → 카드 안에 넣을 격자 HTML. 외부 라이브러리 없음. */
(function(){
  const get=k=>{try{return JSON.parse(localStorage.getItem(k)||'{}')||{}}catch(e){return{}}};
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function check(key,list){const have=get(key),fresh=[];
    for(const b of list){if(have[b.id])continue;let ok=false;try{ok=!!b.ok()}catch(e){}if(ok){have[b.id]=Date.now();fresh.push(b)}}
    if(fresh.length)try{localStorage.setItem(key,JSON.stringify(have))}catch(e){}return fresh}
  function html(key,list){const have=get(key),n=list.filter(b=>have[b.id]).length;
    const cells=list.map(b=>{const on=!!have[b.id];let pr='';if(!on&&b.p){try{const[a,t]=b.p();pr=`<i style="width:${Math.min(100,Math.round(a/t*100))}%"></i>`}catch(e){}}
      const when=on?new Date(have[b.id]):null;
      return `<div class="nb ${on?'on':''}" title="${esc(b.n+' · '+b.d)}"><span class="nb-ic">${esc(b.g||'★')}</span><b>${esc(b.n)}</b><small>${on?`${when.getMonth()+1}/${when.getDate()} 받음`:esc(b.d)}</small>${pr?`<span class="nb-bar">${pr}</span>`:''}</div>`}).join('');
    return `<div class="nb-head"><b>${n}</b> / ${list.length}</div><div class="nb-grid">${cells}</div>`}
  // 스타일은 한 번만 넣어요(방마다 색 토큰이 달라도 기본값으로 읽혀요)
  if(!document.getElementById('nb-css')){const st=document.createElement('style');st.id='nb-css';st.textContent=`
.nb-head{font-size:13px;color:var(--sub,var(--txt-3,#6E6E73));margin:-4px 0 10px}.nb-head b{font-size:18px;color:var(--ink,var(--txt,#1C1C1E))}
.nb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:8px}
.nb{position:relative;display:grid;justify-items:center;gap:3px;text-align:center;padding:12px 8px 10px;border-radius:16px;background:var(--bg-s2,var(--bg-s3,rgba(120,120,128,.12)));opacity:.62}
.nb.on{opacity:1;background:linear-gradient(160deg,rgba(0,122,255,.16),rgba(88,86,214,.10))}
.nb-ic{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;font-size:15px;font-weight:800;background:rgba(120,120,128,.22);color:var(--sub,#6E6E73)}
.nb.on .nb-ic{background:#007AFF;color:#fff;box-shadow:0 4px 12px rgba(0,122,255,.35)}
.nb b{font-size:12.5px;line-height:1.25}.nb small{font-size:11px;line-height:1.3;color:var(--sub,var(--txt-3,#6E6E73))}
.nb-bar{width:70%;height:4px;border-radius:99px;background:rgba(120,120,128,.25);overflow:hidden;margin-top:2px}.nb-bar i{display:block;height:100%;background:#007AFF}`;document.head.appendChild(st)}
  window.NookBadges={check,html};
})();
