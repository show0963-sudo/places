// 자동 대전: 양쪽 모두 같은 AI로 싸워서 규칙 오류·전투 길이를 확인
import { Battle } from '../js/battle.js';
import { MAPS, HEROES } from '../js/data.js';
const parties=[['harin','isol','garam','nuri'],['doyun','seoha','isol','garam'],['harin','doyun','seoha','nuri']];
let res={};
for(const m of MAPS) for(const p of parties) for(let seed=1;seed<=10;seed++){
  const b=new Battle(m,p,{seed}); let turns=0;
  while(!b.over && turns<400){ const u=b.nextTurn(); if(!u) break; turns++;
    const pl=b.aiPlan(u); if(pl.move && (pl.move.q!==u.q||pl.move.r!==u.r)) b.move(u,pl.move.q,pl.move.r);
    if(pl.sid) { const ok=b.use(u,pl.sid,pl.q,pl.r); if(!ok) {/* after move target may change */} }
    b.endTurn(u); b.flush(); }
  const k=m.id+' '+p.join('/'); res[k]=res[k]||{win:0,lose:0,none:0,rounds:0,turns:0,chain:0,boom:0};
  const r=res[k]; r[b.over||'none']++; r.rounds+=b.round/10; r.turns+=turns/10; r.chain=Math.max(r.chain,b.maxChain); r.boom+=b.boomKills/10;
}
console.table(res);
