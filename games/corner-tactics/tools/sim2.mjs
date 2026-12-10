// 캠페인 흐름 점검: 레벨·장비가 붙은 원정대로 9개 전장을 차례로 (AI 대 AI)
import { Battle } from '../js/battle.js';
import { MAPS, HEROES, SKILLS } from '../js/data.js';
import * as G from '../js/gear.js';
const save = { heroes: {}, bag: [], unlocked: ['harin', 'isol', 'seoha', 'garam'], party: ['harin', 'isol', 'seoha', 'garam'] };
for(const h of HEROES){ save.heroes[h.id] = { lv: 1, xp: 0, eq: {}, star: 1, br: {} }; G.STARTER[h.id].forEach((b, i) => { if(!b) return; const it = G.makeItem(b, 0, 1); save.bag.push(it); save.heroes[h.id].eq[G.SLOTS[i].id] = it.uid; }); }
const equipBest = () => { for(const h of HEROES){ for(const s of G.SLOTS){ const c = save.bag.filter(it => it.slot === s.id && G.canWear(h, it) && !Object.entries(save.heroes).some(([id, p]) => id !== h.id && p.eq[s.id] === it.uid)).sort((a, b) => G.itemPower(b) - G.itemPower(a))[0]; if(c) save.heroes[h.id].eq[s.id] = c.uid; } } };
const EVC = {};
const parties = { 0: ['harin', 'isol', 'seoha', 'garam'] };
for(let i = 0; i < MAPS.length; i++){
  const m = MAPS[i]; equipBest();
  const party = save.unlocked.length >= 37 ? ['mirinae', 'haedeun', 'isol', 'nuri'] : save.unlocked.length >= 36 ? ['hanbit', 'haedeun', 'isol', 'nuri'] : save.unlocked.length >= 35 ? ['daon', 'haedeun', 'isol', 'nuri'] : save.unlocked.length >= 34 ? ['chorong', 'haedeun', 'isol', 'nuri'] : save.unlocked.length >= 33 ? ['sori', 'haedeun', 'isol', 'nuri'] : save.unlocked.length >= 32 ? ['bomi', 'haedeun', 'isol', 'nuri'] : save.unlocked.length >= 31 ? ['siu', 'haedeun', 'isol', 'nuri'] : save.unlocked.length >= 30 ? ['goun', 'haedeun', 'isol', 'nuri'] : save.unlocked.length >= 29 ? ['saegil', 'haedeun', 'isol', 'nuri'] : save.unlocked.length >= 28 ? ['hanui', 'haedeun', 'isol', 'nuri'] : save.unlocked.length >= 27 ? ['danbi', 'haedeun', 'isol', 'nuri'] : save.unlocked.length >= 26 ? ['dodam', 'haedeun', 'isol', 'nuri'] : save.unlocked.length >= 25 ? ['darae', 'haedeun', 'isol', 'nuri'] : save.unlocked.length >= 24 ? ['chaei', 'haedeun', 'isol', 'nuri'] : save.unlocked.length >= 23 ? ['narae', 'haedeun', 'isol', 'nuri'] : save.unlocked.length >= 22 ? ['onyul', 'haedeun', 'isol', 'nuri'] : save.unlocked.length >= 21 ? ['ieum', 'haedeun', 'isol', 'nuri'] : save.unlocked.length >= 20 ? ['dana', 'haedeun', 'isol', 'nuri'] : save.unlocked.length >= 19 ? ['haedeun', 'hwayun', 'isol', 'nuri'] : save.unlocked.length >= 18 ? ['hwayun', 'yuri', 'isol', 'nuri'] : save.unlocked.length >= 17 ? ['yunseul', 'yuri', 'isol', 'nuri'] : save.unlocked.length >= 16 ? ['yunseul', 'saebyeok', 'isol', 'nuri'] : save.unlocked.length >= 15 ? ['saebyeok', 'harang', 'isol', 'nuri'] : save.unlocked.length >= 14 ? ['harang', 'dasom', 'isol', 'nuri'] : save.unlocked.length >= 13 ? ['dasom', 'hangyeol', 'isol', 'nuri'] : save.unlocked.length >= 12 ? ['hangyeol', 'seola', 'isol', 'nuri'] : save.unlocked.length >= 11 ? ['seola', 'isol', 'seran', 'nuri'] : save.unlocked.length >= 10 ? ['seran', 'taeo', 'haneul', 'nuri'] : save.unlocked.length >= 9 ? ['haneul', 'nuri', 'isol', 'harin'] : save.unlocked.length >= 8 ? ['harin', 'raon', 'isol', 'taeo'] : save.unlocked.length >= 6 ? ['harin', 'isol', 'garam', 'nuri'] : save.unlocked.length >= 5 ? ['harin', 'doyun', 'isol', 'seoha'] : save.party;
  let win = 0, rounds = 0, dead = 0; const N = 12;
  for(let seed = 1; seed <= N; seed++){
    const b = new Battle(m, party, { seed, mods: G.battleMods(save), elv: m.lv }); let t = 0;
    while(!b.over && t < 500){ const u = b.nextTurn(); if(!u) break; t++; const pl = b.aiPlan(u); if(pl.move && (pl.move.q !== u.q || pl.move.r !== u.r)) b.move(u, pl.move.q, pl.move.r); if(pl.sid) b.use(u, pl.sid, pl.q, pl.r); b.endTurn(u); for(const e of b.flush()) if(e.t === "phase" || e.t === "tele" || e.t === "teleHit") EVC[e.t] = (EVC[e.t] || 0) + 1; }
    if(b.over === 'win') win++; rounds += b.round / N; dead += b.units.filter(u => u.side === 'ally' && !u.alive).length / N;
  }
  const lv = party.map(id => save.heroes[id].lv + '★' + save.heroes[id].star).join('/');
  console.log(m.id.padEnd(5), m.name.split(' · ')[1].padEnd(10), 'lv', lv.padEnd(12), 'win', String(win).padStart(2) + '/' + N, 'rounds', rounds.toFixed(1), 'dead', dead.toFixed(1));
  // 보상(이겼다고 치고, 별 2개 가정, 실패 재도전으로 1.5판 분량 경험치)
  const base = Math.round((50 + m.lv * 22) * 1.2) * 1.5;
  for(const h of HEROES){ if(!save.unlocked.includes(h.id)) continue; const p = save.heroes[h.id]; p.xp += party.includes(h.id) ? base : base / 2; while(p.lv < G.lvCap(p.star) && p.xp >= G.xpNeed(p.lv)){ p.xp -= G.xpNeed(p.lv); p.lv++; } if(p.lv >= G.lvCap(p.star) && p.star < (m.act >= 14 ? 6 : m.act >= 8 ? 5 : 4)) p.star++; while(G.skillPoints(p) > 0){ const id = h.skills.find((x, i) => G.skillOpen(p, i) && (p.br[x] || []).length < 3); if(!id) break; const t = (p.br[id] || []).length; const o = G.branchOpts(SKILLS[id], t); p.br[id] = (p.br[id] || []).concat(o[Math.floor(Math.random() * o.length)].id); } }
  save.bag.push(...G.rollLoot(m, 2, true, Math.random, { party, owned: save.bag.filter(i => i.ex).map(i => i.ex) }));
  if(m.reward && m.reward.hero){ save.unlocked.push(m.reward.hero); const avg = Math.round(save.party.reduce((a, id) => a + save.heroes[id].lv, 0) / 4); save.heroes[m.reward.hero].lv = Math.max(1, avg - 1); save.heroes[m.reward.hero].star = Math.ceil(save.heroes[m.reward.hero].lv / 5); }
}
console.log("boss events", EVC);
