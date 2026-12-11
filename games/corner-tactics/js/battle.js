// 전투 규칙 (그림 없이 계산만). 화면은 events 목록을 받아 순서대로 보여 줘요.
import { DIRS, key, dist, neighbors, dirTo, offsetToAxial, line, area } from './hex.js';
import { SKILLS, HEROES, ENEMIES, CRESTS, DUOS } from './data.js';

const TILE = { '.': 'grass', h: 'hill', w: 'shallow', W: 'deep', f: 'forest', r: 'rock', '=': 'road', o: 'grass', b: 'grass', i: 'grass', q: 'quick', '*': 'grass', V: 'rock', X: 'rock', '~': 'void', '1': 'grass', '2': 'void', '>': 'grass', '<': 'grass', '^': 'rock', '|': 'grass', '&': 'rock', '%': 'grass', '@': 'rock', '+': 'grass', '$': 'grass', '!': 'grass', '?': 'grass', ';': 'grass', '}': 'grass', '#': 'grass', '"': 'grass', ':': 'grass', '-': 'grass', '(': 'grass', ')': 'grass' };
const opts_elv = b => b.elv >= 1 && b.scaled;
const BLOCK = t => t === 'deep' || t === 'rock' || t === 'void';
let UID = 1;
const MOD = (u, sid) => (u.skMod && u.skMod[sid]) || {};

export const ENEMY_CH = { m: 'minion', s: 'shield', x: 'archer', c: 'caster', B: 'warden', g: 'wraith', p: 'pyro', k: 'brute', K: 'sandking', d: 'drowned', z: 'zealot', e: 'eel', Q: 'tidequeen', n: 'starknight', y: 'seer', v: 'voidling', G: 'golem', S: 'starking', u: 'emberguard', a: 'ashcaller', t: 'cinder', M: 'magma', F: 'ashlord', j: 'frostguard', l: 'icewitch', D: 'tracker', T: 'frostgolem', C: 'frostqueen', H: 'abyssguard', O: 'gloombat', P: 'crystalseer', R: 'deepgolem', Z: 'abysslord', E: 'skyknight', N: 'stormcaller', U: 'galehawk', Y: 'thunderer', J: 'skylord', '3': 'sandsentinel', '4': 'mirage', '5': 'scarab', '6': 'timeeater', '7': 'hourking', '8': 'deckhand', '9': 'seawitch', '0': 'anchorbrute', I: 'harpooner', L: 'starcaptain' };

export const foeAt = (map, ch) => (map && map.legend && map.legend[ch]) || ENEMY_CH[ch];

export class Battle {
  constructor(map, partyIds, opts = {}){
    this.map = map; this.tiles = new Map(); this.units = []; this.ev = [];
    this.ticks = 0; this.round = 1; this.chain = 0; this.maxChain = 0; this.boomKills = 0; this.over = null;
    this.rand = mulberry(opts.seed || 7);
    this.mods = opts.mods || {}; this.elv = opts.elv || 1; this.scaled = !!opts.elv;
    this.stat = { shock: 0, freeze: 0, push: 0, swap: 0, back: 0, heal: 0, starHit: 0, shift: 0, erupt: 0, eruptHit: 0 };
    const spawnA = [];
    map.rows.forEach((row, ri) => [...row].forEach((ch, ci) => {
      const { q, r } = offsetToAxial(ci, ri);
      const t = TILE[ch] || 'grass';
      const tile = { q, r, t, h: t === 'hill' ? 1 : 0, surf: null, surfT: 0, barrel: ch === 'b', star: ch === '*', vent: ch === 'V', row: ri, wall: 0, crystal: ch === 'X' ? 99 : 0, cloud: ch === '1' ? 1 : ch === '2' ? 2 : 0, time: ch === '>' ? 1 : ch === '<' ? -1 : 0, light: ch === '^', mirror: ch === '|', throne: ch === '&', book: ch === '%' ? 1 : 0, hub: ch === '@', pool: ch === "'", fly: ch === '¤', flyHome: ch === '¤', flyCd: 0, dial: ch === '§', dialDir: (ci + ri) % 2 ? 0 : 3, coral: ch === '¶', belt: ch === '¦', beltDir: ri % 2 ? 3 : 0, fall: ch === '¬', knoll: ch === '°', orgel: ch === '♪', wind: 0, tramp: ch === '◎', umb: ch === '☂', saw: ch === '⚖', bal0: ch === '❀', gold: ch === '◈', candy: ch === '✦', hive: ch === '⬢', nectar: ch === '❁', dom: ch === '▮', dup: 1, spring: ch === '♨', scastle: ch === '♜', sown: 0, mortar: ch === '◉', sheep0: ch === '♈', pen: ch === '⊓', pot: ch === '⚱', kiln: ch === '⌂', top: ch === '◍', rip: ch === '◌', tub: ch === '⊙', gust: ch === '≋', tea: ch === '♧', perch: ch === '⚘', sled: ch === '◢', fish: ch === '⊚', cherry: ch === '✿', melon: ch === '◒' ? 1 : 0, melonAt: ch === '◒', bakAt: ch === '⊛', gamAt: ch === '♣', mailAt: ch === '✉', patAt: ch === '⊗', reelAt: ch === '⚐', canAt: ch === '❂', bmStart: ch === '⛆', swingAt: ch === '⊼', nestAt: ch === '⋈', drumAt: ch === '⊜', pmBeat: 0, circleAt: ch === '✪', mumAt: ch === '✾', frostR: 0, tubAt: ch === '❖', pileAt: ch === '⬣', roastAt: ch === '⛀', deskAt: ch === '⊞', sculptAt: ch === '⛋', gateAt: ch === '⛫', thawAt: ch === '⏚', burrowAt: ch === '⍥', halfAt: ch === '◐', pipeAt: ch === '♬', sproutAt: ch === '❦', ipaeAt: ch === '✽', millAt: ch === '⛭', reapAt: ch === '⚚', sunflowerAt: ch === '✺', hjSeed: ch === '✺' ? 1 : 0, eaveAt: ch === '⛁', nsN: 0, benchAt: ch === '⛾', cricketAt: ch === '⛬', coilAt: ch === '⍟', coilDir: ch === '⍟' ? -1 : 0, grapeAt: ch === '❧', memilAt: ch === '❋', bak: ch === '⊛' ? 1 : 0, bite: ch === '⊚' ? 1 : 0, leaf: ch === '♧' ? 1 : 0, up: ch === '°' ? (ri % 2 ? 0 : 1) : 0, dream: ch === '+' ? 1 : 0, anchor: ch === '$', fruit: ch === '}' ? 1 : 0, anvil: ch === '#', heat: ch === '#' ? 1 : 0, flower: ch === '"', crane: ch === ':', rail: ch === '-', hole: ch === '(', statue: ch === ')', seed: ch === ',', echo: ch === '{', stall: ch === '[' ? 1 : 0, mirage: ch === ']' ? 1 : 0, thin: ch === '_' ? 2 : 0, scope: ch === '/', lamp: ch === '`', lampOwn: null, vine: ch === ',', paint: ch === '!' ? 'r' : ch === '?' ? 'y' : ch === ';' ? 'b' : null, flag: 0, ci, ri };
      if(ch === 'o'){ tile.surf = 'oil'; tile.surfT = 99; }
      if(ch === 'i'){ tile.surf = 'ice'; tile.surfT = 99; }
      if(t === 'shallow'){ tile.surf = 'water'; tile.surfT = 999; }
      this.tiles.set(key(q, r), tile);
      if(ch === 'A') spawnA.push({ q, r });
      const en = foeAt(map, ch);
      if(en) this.addUnit('enemy', en, q, r);
    }));
    this.initLights(); this.coralZone(); this.fallAt = null; for(const t of this.tiles.values()) if(t.fall){ this.fallAt = this.fallAt || new Set(); for(const n of neighbors(t.q, t.r)) this.fallAt.add(key(n.q, n.r)); } this.beltAt = [...this.tiles.values()].some(t => t.belt) ? new Set([...this.tiles.values()].filter(t => t.belt).map(t => key(t.q, t.r))) : null; this.initGears(); this.initCranes(); this.initSaws(); this.initBalloons(); this.bookN = [...this.tiles.values()].filter(t => t.book).length; this.mirW = Math.max(...map.rows.map(r => r.length)); this.mirAt = null; this.dawnC = map.dawn ? this.mirW - 2 : 0;
    // 아군: 파티 순서대로 자리
    const heroes = partyIds.map(id => HEROES.find(h => h.id === id)).filter(Boolean);
    heroes.forEach((h, i) => { const s = spawnA[i]; if(s) this.addUnit('ally', h.id, s.q, s.r); });
    // 문장 시너지·리더
    const cnt = {}; heroes.forEach(h => cnt[h.crest] = (cnt[h.crest] || 0) + 1);
    this.crests = {}; for(const c in cnt) this.crests[c] = cnt[c] >= 4 ? 4 : cnt[c] >= 2 ? 2 : 0;
    this.leader = heroes[0] ? heroes[0].lead : null;
    const ids = heroes.map(h => h.id); this.duos = {}; for(const d of DUOS) if(d.pair.every(x => ids.includes(x))) this.duos[d.id] = true;
    this.lastRound = 1; this.wind = map.wind === undefined ? null : map.wind;
    for(const u of this.allies()){
      const L = this.leader; if(!L) break;
      const ok = L.all || L.crest === u.data.crest;
      if(!ok) continue;
      if(L.def) u.def += L.def; if(L.hp){ u.hp += L.hp; u.maxhp += L.hp; } if(L.atk) u.atk += L.atk; if(L.spd) u.spd += L.spd; if(L.mov) u.mov += L.mov;
      if(L.regen) u.regen = L.regen; if(L.elem) u.elem = L.elem; if(L.noBurn) u.noBurn = true; if(L.noEmber) u.noEmber = true; if(L.noVeil) this.noVeil = true; if(L.pageX) this.pageX = L.pageX; if(L.gearX) this.gearX = L.gearX; if(L.dreamR) this.dreamR = L.dreamR; if(L.threadX) this.threadX = L.threadX; if(L.paintX) this.paintX = L.paintX; if(L.fruitX) this.fruitX = L.fruitX; if(L.forgeX) this.forgeX = L.forgeX; if(L.bloomX) this.bloomX = L.bloomX; if(L.craneX) this.craneX = L.craneX; if(L.trainX) this.trainX = L.trainX; if(L.spoutX) this.spoutX = L.spoutX; if(L.rewX) this.rewX = L.rewX; if(L.vineX) this.vineX = L.vineX; if(L.echoX) this.echoX = L.echoX; if(L.festX) this.festX = L.festX; if(L.glareX) this.glareX = L.glareX; if(L.iceX) this.iceX = L.iceX; if(L.meteorX) this.meteorX = L.meteorX; if(L.lampX) this.lampX = L.lampX; if(L.lakeX) this.lakeX = L.lakeX; if(L.rainX) this.rainX = L.rainX; if(L.sawX) this.sawX = L.sawX; if(L.bagX) this.bagX = L.bagX; if(L.goldX) this.goldX = L.goldX; if(L.candyX) this.candyX = L.candyX; if(L.beeX) this.beeX = L.beeX; if(L.domX) this.domX = L.domX; if(L.springX) this.springX = L.springX; if(L.castleX) this.castleX = L.castleX; if(L.mochiX) this.mochiX = L.mochiX; if(L.woolX) this.woolX = L.woolX; if(L.potX) this.potX = L.potX; if(L.topX) this.topX = L.topX; if(L.rippleX) this.rippleX = L.rippleX; if(L.bubX) this.bubX = L.bubX; if(L.windX) this.windX = L.windX; if(L.teaX) this.teaX = L.teaX; if(L.dragX) this.dragX = L.dragX; if(L.sledX) this.sledX = L.sledX; if(L.fishX) this.fishX = L.fishX; if(L.sakX) this.sakX = L.sakX; if(L.melonX) this.melonX = L.melonX; if(L.bakX) this.bakX = L.bakX; if(L.gamX) this.gamX = L.gamX; if(L.mailX) this.mailX = L.mailX; if(L.patX) this.patX = L.patX; if(L.yeonX) this.yeonX = L.yeonX; if(L.jbX) this.jbX = L.jbX; if(L.bmX) this.bmX = L.bmX; if(L.swX) this.swX = L.swX; if(L.okX) this.okX = L.okX; if(L.pmX) this.pmX = L.pmX; if(L.ggX) this.ggX = L.ggX; if(L.gkX) this.gkX = L.gkX; if(L.kjX) this.kjX = L.kjX; if(L.sbX) this.sbX = L.sbX; if(L.grX) this.grX = L.grX; if(L.cjX) this.cjX = L.cjX; if(L.jgX) this.jgX = L.jgX; if(L.mnX) this.mnX = L.mnX; if(L.gsX) this.gsX = L.gsX; if(L.gcX) this.gcX = L.gcX; if(L.cbX) this.cbX = L.cbX; if(L.cmX) this.cmX = L.cmX; if(L.gwX) this.gwX = L.gwX; if(L.ipX) this.ipX = L.ipX; if(L.smX) this.smX = L.smX; if(L.mjX) this.mjX = L.mjX; if(L.hjX) this.hjX = L.hjX; if(L.nsX) this.nsX = L.nsX; if(L.psX) this.psX = L.psX; if(L.crX) this.crX = L.crX; if(L.mgX) this.mgX = L.mgX; if(L.bnX) this.bnX = L.bnX; if(L.mwX) this.mwX = L.mwX; if(L.flyX) this.flyX = L.flyX; if(L.dialX) this.dialX = L.dialX; if(L.coralX) this.coralX = L.coralX; if(L.beltX) this.beltX = L.beltX; if(L.fallX) this.fallX = L.fallX; if(L.knollX) this.knollX = L.knollX; if(L.orgelX) this.orgelX = L.orgelX; if(L.leapX) this.leapX = L.leapX; if(L.noSnow) u.noSnow = true; if(L.startGuard) u.st.guard = L.startGuard; if(L.noFall) u.noFall = true; if(L.noSlowT) u.noSlowT = true; if(L.noBeam) u.noBeam = true; if(L.mirGuard) u.mirGuard = true;
    }
    if(this.leader && this.leader.startCrystal){ const L = this.allies()[0]; const sp = L && neighbors(L.q, L.r).filter(h => this.passable(h.q, h.r) && !this.unitAt(h.q, h.r)).sort((a, b) => b.q - a.q)[0]; if(sp) this.tile(sp.q, sp.r).crystal = this.leader.startCrystal; }
    if(opts.rally) for(const u of this.allies()){ u.atk += 2 * opts.rally; u.def += opts.rally; u.maxhp += 8 * opts.rally; u.hp = u.maxhp; }
    if(this.crests.star) for(const u of this.allies()) u.gauge += 250;
    for(const u of this.allies()) if(u.startG) u.gauge += u.startG;
    for(const u of this.units) u.gauge += this.rand() * 60; // 같은 속도끼리 순서 섞기
    for(const u of this.units) u.face = u.side === 'ally' ? 0 : 3;
  }
  addUnit(side, id, q, r){
    const d = side === 'ally' ? HEROES.find(h => h.id === id) : ENEMIES[id];
    const u = { uid: UID++, side, id, data: d, name: d.name, hp: d.hp, maxhp: d.hp, atk: d.atk, def: d.def, spd: d.spd, mov: d.mov,
      q, r, face: 0, gauge: 0, cds: {}, st: {}, alive: true, moved: false, acted: false, skills: d.skills.slice(), boss: !!d.boss };
    if(side === 'ally'){
      const m = this.mods[id];
      if(m){ u.maxhp = u.hp = d.hp + (m.hp || 0); u.atk += m.atk || 0; u.def += m.def || 0; u.spd += m.spd || 0; u.mov += m.mov || 0;
        u.elemB = m.elem || 0; u.chainB = m.chainB || 0; u.backB = m.backB || 0; u.healB = m.healB || 0; u.skMod = m.skMod || {}; u.fireB = m.fireB || 0; u.startG = m.startG || 0; u.regen = Math.max(u.regen || 0, m.regen || 0); u.star = m.star || 1; if(m.skills) u.skills = m.skills.slice(); }
    } else if(opts_elv(this)){
      // 적 레벨: 원정대 장비(처음 장비 포함)를 감안해 1레벨부터 조금 단단하게
      const L = this.elv - 1; u.maxhp = u.hp = Math.round(d.hp * (d.boss ? 1 + 0.08 * L : 1.1 + 0.16 * L + (L >= 4 ? 0.06 * (L - 3) : 0))); u.atk = Math.round(d.atk + 1 + 1.1 * L + (L >= 4 ? 0.4 * (L - 3) : 0)); u.def += Math.floor(L / 3);
    }
    this.units.push(u); return u;
  }
  allies(){ return this.units.filter(u => u.side === 'ally' && u.alive); }
  enemies(){ return this.units.filter(u => u.side === 'enemy' && u.alive); }
  tile(q, r){ return this.tiles.get(key(q, r)); }
  unitAt(q, r){ return this.units.find(u => u.alive && u.q === q && u.r === r); }
  emit(e){ this.ev.push(e); }
  flush(){ const e = this.ev; this.ev = []; return e; }
  effSpd(u){ return u.spd * (u.st.haste ? 1.3 : 1) * (u.st.slow ? 0.7 : 1); }
  passable(q, r){ const t = this.tile(q, r); return t && !BLOCK(t.t) && !t.barrel && !t.wall && !t.crystal && !(t.thin < 0); }

  /* ---------- 차례 ---------- */
  nextTurn(){
    if(this.over) return null;
    let guard = 0;
    while(!this.units.some(u => u.alive && u.gauge >= 1000) && guard++ < 1000){
      for(const u of this.units) if(u.alive) u.gauge += this.effSpd(u) / 10;
      this.ticks++;
    }
    this.round = 1 + Math.floor(this.ticks / 100);
    if(this.round > this.lastRound){ this.lastRound = this.round; if(this.wind !== null && this.round % 3 === 0) this.storm(); if(this.map.tide && this.round % 2 === 0) this.tide(); if(this.map.starfield && this.round % 3 === 0) this.starShift(); if(this.map.vents){ if(this.round % 3 === 2) this.rumble(); else if(this.round % 3 === 0) this.erupt(); } if(this.map.abyss){ if(this.round % 3 === 2) this.dripWarn(); else if(this.round % 3 === 0) this.dripHit(); } if(this.map.blizzard){ if(this.round % 3 === 2) this.snowWarn(); else if(this.round % 3 === 0) this.snowHit(); } if(this.map.sky){ if(this.round % 3 === 2) this.cloudWarn(); else if(this.round % 3 === 0) this.cloudSwap(); } if(this.map.sands){ if(this.round % 3 === 2) this.emit({ t: 'timeWarn' }); else if(this.round % 3 === 0) this.timeFlip(); } if(this.lights.length){ if(this.round % 3 === 2) this.beamWarn(); else if(this.round % 3 === 0) this.beamHit(); } if(this.map.mirror){ if(this.round % 2 === 1) this.mirrorWarn(); else this.mirrorFlip(); } if(this.map.ashen){ if(this.round % 2 === 1) this.emberWarn(); else this.emberHit(); } if(this.map.dawn) this.dawnStep(); if(this.map.library && this.round % 3 === 0) this.bookShuffle(); if(this.gears.length){ if(this.round % 2 === 1) this.emit({ t: 'gearWarn', gears: this.gearState() }); else this.gearTurn(); } if(this.map.skyloom){ this.threadTick(); this.emitAnchors(); } if(this.map.prism){ if(this.round % 3 === 2) this.emit({ t: 'prismWarn' }); else if(this.round % 3 === 0) this.prismShift(); } if(this.map.wildwood){ if(this.round % 3 === 2) this.fruitWarn(); else if(this.round % 3 === 0) this.fruitDrop(); } if(this.map.forge){ this.heatTick(); if(this.round % 3 === 2) this.forgeWarn(); else if(this.round % 3 === 0) this.forgeBurst(); } if(this.map.greenhouse){ if(this.round % 3 === 2) this.moonWarn(); else if(this.round % 3 === 0) this.moonBloom(); } if(this.map.paper){ if(this.round % 3 === 2){ this.craneAt = new Set(this.craneList().map(h => key(h.q, h.r))); this.emit({ t: 'craneWarn', pairs: this.cranePairs() }); } else if(this.round % 3 === 0) this.craneGust(); } if(this.map.rail){ if(this.round % 3 === 2) this.trainWarn(); else if(this.round % 3 === 0) this.trainPass(); } if(this.map.whale){ if(this.round % 3 === 2) this.spoutWarn(); else if(this.round % 3 === 0) this.spout(); } if(this.map.sprout){ this.vineGrow(); if(this.round % 3 === 2) this.harvestWarn(); else if(this.round % 3 === 0) this.harvest(null, 'harvest'); else this.vineTick(); } if(this.map.stilled){ if(this.round % 3 === 2) this.tollWarn(); else if(this.round % 3 === 0) this.rewindAll(); } if(this.echoQ && this.echoQ.length) this.echoFlush(); if(this.map.cave){ if(this.round % 3 === 2) this.songWarn(); else if(this.round % 3 === 0) this.song(); } if(this.map.fest){ this.stallTick(); if(this.round % 3 === 2) this.festWarn(); else if(this.round % 3 === 0) this.festRelease(null, 'fest'); } if(this.map.glassdune){ this.mirageTick(); if(this.round % 3 === 2) this.glareWarn(); else if(this.round % 3 === 0) this.glare('glare'); } if(this.map.dreamisle){ if(this.round % 3 === 2) this.dreamWarnL(); else if(this.round % 3 === 0) this.dreamTide(null, 'tide'); } if(this.map.marsh && this.round >= 2) this.flyTick(); if(this.map.cloudgarden && this.round >= 2) this.dialTick(); if(this.map.coral && this.round >= 2) this.coralTick('tick'); if(this.map.desertrail && this.round >= 2) this.beltTick('tick'); if(this.map.upfall && this.round >= 2) this.sprayTick('tick'); if(this.map.giant && this.round >= 2) this.breathe('tick'); if(this.map.orgel && this.round >= 2) this.orgelTick('tick'); if(this.map.circus && this.round >= 2) this.leapTick('tick'); if(this.map.seesaw && this.round >= 2) this.sawTick('tick'); if(this.balloons.length && this.round >= 2) this.ballTick('tick'); if(this.map.hoard){ if(this.round >= 2) this.goldTick(); if(this.round % 3 === 2) this.breathWarn(); else if(this.round % 3 === 0) this.breathFire('fire'); } if(this.map.candy){ if(this.round >= 2) this.candyTick(); if(this.round % 3 === 2) this.rushWarn(); else if(this.round % 3 === 0) this.sugarRush('rush'); } if(this.map.bee && this.round >= 2) this.beeTick('tick'); if(this.map.toy && this.round >= 2) this.domTick('tick'); if(this.map.onsen && this.round >= 2) this.springTick('tick'); if(this.map.beach && this.round >= 2) this.sandTick('tick'); if(this.map.pasture && this.round >= 2) this.sheepTick('tick'); if(this.map.pottery && this.round % 2 === 0) this.kilnFire(); if(this.map.market && this.round >= 2) this.topTick('tick'); if(this.map.pond && this.round >= 2) this.rippleTick([this.rippleR()], 'tick'); if(this.map.laundry && this.round >= 2) this.soapTick('tick'); if(this.map.teafield && this.round >= 2) this.teaTick('tick'); if(this.map.maple && this.round >= 2) this.dragTick('tick'); if(this.map.sledhill && this.round >= 2) this.sledTick('tick'); if(this.map.icefish && this.round >= 2) this.fishTick('tick'); if(this.map.sakura && this.round >= 2) this.sakTick('tick'); if(this.map.melonfield && this.round >= 2) this.melonTick('tick'); if(this.map.sportsday && this.round >= 2) this.bakTick('tick'); if(this.map.persimmon && this.round >= 2) this.gamTick('tick'); if(this.map.snowpost && this.round >= 2) this.mailTick('tick'); if(this.map.dongji && this.round >= 2) this.patTick('tick'); if(this.map.seollal && this.round >= 2) this.yeonTick('tick'); if(this.map.daeboreum && this.round >= 2) this.jbTick('tick'); if(this.map.monae && this.round >= 2) this.bmTick('tick'); if(this.map.dano && this.round >= 2) this.swTick('tick'); if(this.map.chilseok && this.round >= 2) this.okTick('tick'); if(this.map.baekjung && this.round >= 2) this.pmTick('tick'); if(this.map.chuseok && this.round >= 2) this.ggTick('tick'); if(this.map.sanggang && this.round >= 2) this.gkTick('tick'); if(this.map.ipdong && this.round >= 2) this.kjTick('tick'); if(this.map.soseol && this.round >= 2) this.sbTick('tick'); if(this.map.daeseol && this.round >= 2) this.grTick('tick'); if(this.map.sohan && this.round >= 2) this.cjTick('tick'); if(this.map.daehan && this.round >= 2) this.jgTick('tick'); if(this.map.ipchun && this.round >= 2) this.mnTick('tick'); if(this.map.usu && this.round >= 2) this.gsTick('tick'); if(this.map.gyeongchip && this.round >= 2) this.gcTick('tick'); if(this.map.chunbun && this.round >= 2) this.cbTick('tick'); if(this.map.cheongmyeong && this.round >= 2) this.cmTick('tick'); if(this.map.gogu && this.round >= 2) this.gwTick('tick'); if(this.map.ipha && this.round >= 2) this.ipTick('tick'); if(this.map.soman && this.round >= 2) this.smTick('tick'); if(this.map.mangjong && this.round >= 2) this.mjTick('tick'); if(this.map.haji && this.round >= 2) this.hjTick('tick'); if(this.map.soseo && this.round >= 2) this.nsTick('tick'); if(this.map.gyegok && this.round >= 2) this.psTick('tick'); if(this.map.gaeul && this.round >= 2) this.crTick('tick'); if(this.map.cheoseo && this.round >= 2) this.mgTick('tick'); if(this.map.baengno && this.round >= 2) this.bnTick('tick'); if(this.map.chubun && this.round >= 2) this.mwTick('tick'); if(this.map.bamboo){ if(this.round >= 2 && this.round % 2 === 0) this.gustBlow(this.gustDir(), 'tick'); else this.emit({ t: 'gustWarn', rows: this.laneRows(), d: this.gustDir(1) }); } if(this.map.moonhill && this.round >= 2){ this.feastSoon = this.round % 3 === 2; if(this.feastSoon) this.emit({ t: 'mortars', list: this.mortarList(), warn: true, feasts: [], sticks: [], foeFeasts: [] }); else if(this.round % 3 === 0) this.feastTick('tick'); } if(this.map.rainy){ if(this.round % 3 === 2) this.rainWarn(); else if(this.round % 3 === 0) this.rainFall(null, 'fall'); } if(this.map.lakecastle){ if(this.round % 2 === 0) this.lakeWarn(); else if(this.round >= 3) this.lakeStrike(null, 'lake'); } if(this.map.observatory){ if(this.round % 3 === 2) this.meteorWarn(); else if(this.round % 3 === 0) this.meteorFall(null, 'meteor'); } if(this.map.glacier){ this.iceTick(); if(this.round % 3 === 2) this.auroraWarn(); else if(this.round % 3 === 0) this.aurora('aurora'); } for(const x of this.units) if(x.alive) x.r0 = { q: x.q, r: x.r }; this.wallTick(); if(this.over) return null; }
    const u = this.units.filter(x => x.alive && x.gauge >= 1000).sort((a, b) => b.gauge - a.gauge)[0];
    if(!u) return this.nextTurn();
    u.gauge -= 1000; u.moved = false; u.acted = false; this.cur = u;
    if(u.side === 'enemy'){ if(this.chain) this.emit({ t: 'chainEnd' }); this.chain = 0; }
    this.emit({ t: 'turn', uid: u.uid });
    // 차례 시작 효과
    if(u.regen && u.hp < u.maxhp) this.heal(u, u.regen);
    if(u.st.burn){ this.damage(u, 4, ['화상'], null); }
    this.starTouch(u);
    if(!u.alive){ this.endTurn(u, true); return this.nextTurn(); }
    for(const k in u.cds) if(u.cds[k] > 0) u.cds[k]--;
    if(u.boss && u.phase2){ if(u.tele) this.teleHit(u); if(this.over) return null; if(u.alive && !u.tele && --u.sigCd <= 0) this.teleSet(u); }
    if(u.st.stun || u.st.frozen){
      const why = u.st.stun ? '기절' : '빙결';
      this.emit({ t: 'text', uid: u.uid, txt: why + ' · 차례 건너뜀', color: '#FFCC00' });
      delete u.st.stun; if(u.st.frozen){ /* 빙결은 다음 피해까지 남음 → 차례만 1번 건너뜀 */ u.st.frozen = 0; delete u.st.frozen; this.emit({ t: 'status', uid: u.uid }); }
      this.endTurn(u, true); return this.nextTurn();
    }
    return u;
  }
  endTurn(u, skipped = false){
    u.pulled = false;
    for(const k in u.st){ if(k === 'frozen') continue; u.st[k]--; if(u.st[k] <= 0) delete u.st[k]; }
    if(u.taunt) u.taunt--;
    this.emit({ t: 'status', uid: u.uid });
    // 지형 효과 시간
    if(u.side === 'enemy' || true){
      for(const t of this.tiles.values()){
        if(t.surf && t.surfT < 99){ t.surfT -= 1 / Math.max(1, this.units.filter(x => x.alive).length) * 1.0; }
        if(t.surf && t.surfT <= 0){
          if(t.t === 'shallow'){ t.surf = 'water'; t.surfT = 999; } else t.surf = null;
          this.emit({ t: 'surf', q: t.q, r: t.r, surf: t.surf });
        }
      }
    }
    if(u.side === 'ally' && !skipped && this.crests.star === 4) for(const a of this.allies()) if(a !== u) a.gauge += 50;
    this.checkEnd();
  }
  forecast(n = 8){
    const g = this.units.filter(u => u.alive).map(u => ({ u, g: u.gauge }));
    const out = [];
    let guard = 0;
    while(out.length < n && guard++ < 5000){
      const ready = g.filter(x => x.g >= 1000).sort((a, b) => b.g - a.g)[0];
      if(ready){ out.push(ready.u); ready.g -= 1000; continue; }
      for(const x of g) x.g += this.effSpd(x.u) / 10;
    }
    return out;
  }

  /* ---------- 이동 ---------- */
  reachable(u){
    const out = new Map(); if(u.moved) return out;
    const start = key(u.q, u.r); const open = [{ q: u.q, r: u.r, c: 0, path: [] }]; const seen = new Map([[start, 0]]);
    while(open.length){
      open.sort((a, b) => a.c - b.c); const n = open.shift();
      for(const nb of neighbors(n.q, n.r)){
        const t = this.tile(nb.q, nb.r); if(!t || !this.passable(nb.q, nb.r)) continue;
        const occ = this.unitAt(nb.q, nb.r); if(occ && occ.side !== u.side) continue;
        const climb = t.h > this.tile(n.q, n.r).h ? 1 : 0;
        const c = n.c + 1 + climb + (t.t === 'shallow' ? 0.5 : 0);
        if(c > u.mov) continue;
        const k = key(nb.q, nb.r); if(seen.has(k) && seen.get(k) <= c) continue;
        seen.set(k, c);
        const path = [...n.path, { q: nb.q, r: nb.r }];
        if(!occ) out.set(k, { q: nb.q, r: nb.r, c, path });
        // 얼음 칸에서는 멈춰요(미끄러짐) → 더 못 감
        if(t.surf === 'ice' || t.t === 'quick') continue;
        open.push({ q: nb.q, r: nb.r, c, path });
      }
    }
    return out;
  }
  move(u, q, r){
    const reach = this.reachable(u); const dest = reach.get(key(q, r)); if(!dest) return false;
    const path = [];
    for(const p of dest.path){
      path.push(p);
      const t = this.tile(p.q, p.r);
      if(t.surf === 'fire' || t.surf === 'ice' || t.t === 'quick') break; // 불·얼음·모래 늪에 들어서면 멈춰요
    }
    const last = path[path.length - 1];
    u.face = dirTo(path.length > 1 ? path[path.length - 2] : u, last);
    u.q = last.q; u.r = last.r; u.moved = true;
    this.emit({ t: 'move', uid: u.uid, path });
    this.enter(u, true);
    if(this.map.skyloom) this.emitAnchors();
    return true;
  }
  enter(u, byMove){
    const t = this.tile(u.q, u.r); if(!t || !u.alive) return;
    if(t.surf === 'fire'){ this.applyUnit(u, 'fire', null); this.damage(u, 3, ['불길'], null); }
    else if(t.surf === 'water'){ this.applyUnit(u, 'water', null, true); }
    else if(t.surf === 'oil'){ this.setSt(u, 'oiled', 3); }
    if(t.t === 'quick'){ this.setSt(u, 'slow', 2); this.emit({ t: 'text', uid: u.uid, txt: '모래 늪!', color: '#C8A060' }); }
    this.starTouch(u);
    if(t.crane && !u._fly) this.craneFly(u);
    if(t.surf === 'ice' && byMove){ this.emit({ t: 'text', uid: u.uid, txt: '미끄러짐!', color: '#7FD3FF' }); }
  }

  /* ---------- 기술 ---------- */
  canUse(u, sid){
    const s = SKILLS[sid]; if(!s || u.acted) return false;
    if(u.cds[sid] > 0) return false;
    if(s.needMark && !this.enemies().some(e => e.st.mark)) return false;
    return true;
  }
  rangeOf(u, s){
    let [a, b] = s.range; const t = this.tile(u.q, u.r); if(s.target !== 'self') b += MOD(u, s.id).range || 0;
    if(b >= 2 && t && t.h > 0 && s.proj) b += 1; // 언덕 위 원거리 +1
    return [a, b];
  }
  // 이 기술로 고를 수 있는 칸
  targets(u, sid){
    const s = SKILLS[sid]; if(!this.canUse(u, sid)) return [];
    const [a, b] = this.rangeOf(u, s); const out = [];
    if(s.target === 'self') return [{ q: u.q, r: u.r }];
    for(const t of this.tiles.values()){
      const d = dist(u, t); if(d < a || d > b) continue;
      const v = this.unitAt(t.q, t.r);
      if(s.target === 'enemy' && !(v && v.side !== u.side)) continue;
      if(s.target === 'ally' && !(v && v.side === u.side && v !== u)) continue;
      if(s.target === 'unit' && !(v && v !== u && !v.boss)) continue;
      if(s.target === 'any' && !v && !t.surf) { if(BLOCK(t.t)) continue; }
      if(s.target === 'hex' && BLOCK(t.t) && t.t !== 'deep') continue;
      if(s.jump && (v || !this.passable(t.q, t.r))) continue;
      if((s.wall || s.plant) && (v || !this.passable(t.q, t.r))) continue;
      if(s.needMark && !(v && v.st.mark)) continue;
      if(s.proj && d > 1 && !this.los(u, t)) continue;
      out.push({ q: t.q, r: t.r });
    }
    return out;
  }
  los(a, b){
    const L = line(a, b);
    for(let i = 1; i < L.length - 1; i++){ const t = this.tile(L[i].q, L[i].r); if(!t || t.t === 'rock' || t.wall || t.crystal) return false; if(t.h > Math.max(this.tile(a.q, a.r).h, 0) ) return false; }
    return true;
  }
  aoeHexes(u, s, q, r){
    if(s.aoe === 'ring1') return neighbors(u.q, u.r).filter(h => this.tile(h.q, h.r));
    if(s.aoe === 'self2') return area(u, 2).filter(h => this.tile(h.q, h.r) && !(h.q === u.q && h.r === u.r));
    if(s.aoe === 'line') return line(u, { q, r }).slice(1).filter(h => this.tile(h.q, h.r) && !BLOCK(this.tile(h.q, h.r).t));
    if(s.aoe) return area({ q, r }, s.aoe).filter(h => this.tile(h.q, h.r));
    return [{ q, r }];
  }
  // 갈래 효과: 메아리(내 게이지)·바람 타기(가속)·함성(주변 아군 게이지)
  afterSkill(u, sid, hit){
    const M = MOD(u, sid); if(!u.alive) return;
    if(M.echo){ u.gauge += M.echo; this.emit({ t: 'text', uid: u.uid, txt: `메아리 +${M.echo / 10}%`, color: '#5AC8FA' }); }
    if(M.haste) this.setSt(u, 'haste', 1);
    if(M.rally) for(const v of (u.side === 'ally' ? this.allies() : this.units.filter(x => x.alive && x.side === u.side))) if(v !== u && dist(u, v) <= 2){ v.gauge += M.rally; }
  }
  // 피해 계산 (결과가 늘 같아요 · 확률 없음)
  calc(att, tgt, s, opt = {}){
    const tags = [];
    const M = MOD(att, s.id); let base = (s.pow || 0) + (M.pow || 0) + att.atk * (att.st.rage ? 1.3 : 1);
    let mult = 1;
    const from = opt.from || att;
    const melee = dist(from, tgt) <= 1 && !s.proj;
    if(dist(from, tgt) >= 1){
      const d = dirTo(tgt, from); const diff = (d - tgt.face + 6) % 6;
      if(diff === 3){ mult += (s.id === 'stab' || s.blink ? 0.75 : 0.5) + (att.backB || 0); tags.push('등 뒤'); }
      else if(diff === 2 || diff === 4){ mult += 0.25; tags.push('측면'); }
      if(tgt.data.front && (diff === 0 || diff === 1 || diff === 5)){ mult *= 1 - tgt.data.front * (M.pierce ? 0.5 : 1); tags.push(M.pierce ? '방패 관통' : '방패'); }
    }
    const ta = this.tile(from.q, from.r), tb = this.tile(tgt.q, tgt.r);
    if(s.proj && ta && tb && ta.h > tb.h){ mult += 0.2; tags.push('높은 곳'); }
    if(s.proj && dist(from, tgt) > 1 && tb && tb.t === 'forest'){ mult *= 0.75; tags.push('숲 엄폐'); }
    if(tgt.st.mark){ mult += 0.3; tags.push('표식'); }
    if(att.paint && att.paint === tgt.paint){ mult += (att.side === 'ally' ? (this.paintX || 0.4) + (this.duos.prismpair ? 0.2 : 0) : 0.4); tags.push('같은 색'); }
    if(this.map.onsen && ta && ta.spring){ mult += 0.25; tags.push('온천 기운'); }
    if(this.map.giant && ta && ta.knoll && ta.up){ mult += 0.25; tags.push('거인 어깨'); }
    if(att.st.starlit){ mult += 0.3; tags.push('별빛'); }
    if(att.side === 'ally' && this.duos.sandglass && (this.tile(att.q, att.r) || {}).time > 0){ mult += 0.2; tags.push('시간 가속'); }
    if(att.st.lit){ mult += 0.25 + (att.side === 'ally' && this.duos.lighthunt ? 0.15 : 0); tags.push('수정빛'); }
    if(tgt.st.frozen){ mult += s.shatter ? 1 : 0.5; tags.push('얼음 깨기'); }
    if(s.el === 'frost' && tgt.st.burn && att.side === 'ally' && this.duos.frostfire){ mult += 0.4; tags.push('열충격'); }
    if(s.el === 'bolt' && (tgt.st.wet || (tb && tb.surf === 'water'))){ mult += 0.5 + (att.side === 'ally' && this.duos.stormtide ? 0.25 : 0); tags.push('감전'); }
    if(s.el === 'fire' && tgt.st.oiled){ tags.push('기름 폭발'); }
    if(att.side === 'ally'){
      if(melee && this.crests.sun){ mult += this.crests.sun === 4 ? 0.3 : 0.15; }
      if(this.crests.moon === 4 && Object.keys(tgt.st).length){ mult += 0.2; }
      if(att.elem && s.el){ mult += att.elem; }
      if(att.elemB && s.el){ mult += att.elemB; }
      if(this.duos.wettarget && tgt.st.wet){ mult += 0.15; tags.push('젖은 표적'); }
      const lv = this.chain + 1; if(lv >= 2){ mult += (0.1 + (att.chainB || 0)) * (lv - 1); tags.push(`연계 ${lv}단`); }
    }
    if(tgt.st.guard){ mult *= 0.6; tags.push('수호'); }
    if(!s.pow && s.pow !== 0) return { amt: 0, tags };
    if(M.elemX && s.el){ mult += 0.25; }
    if(att.fireB && s.el === 'fire'){ mult += att.fireB; }
    const amt = Math.max(1, Math.round(base * mult - tgt.def * (M.pierce ? 0.5 : 1)));
    return { amt, tags };
  }
  // 미리보기: 누구에게 얼마, 어떤 연계
  preview(u, sid, q, r){
    const s = SKILLS[sid]; const hexes = this.aoeHexes(u, s, q, r); const hits = [];
    const from = s.jump ? { q, r } : s.blink ? this.behind(this.unitAt(q, r)) || u : u;
    for(const h of hexes){
      const v = this.unitAt(h.q, h.r); if(!v || v === u && s.aoe) continue;
      if(s.heal){ if(v.side === u.side) hits.push({ u: v, heal: s.heal + (u.healB || 0) + (MOD(u, sid).heal || 0), tags: [] }); else if(s.el) hits.push({ u: v, amt: 0, tags: ['젖음'] }); continue; }
      if(s.gaugeAll){ if(v.side === u.side) hits.push({ u: v, amt: 0, tags: [`게이지 +${s.gaugeAll / 10}%`] }); continue; }
      if(s.swap){ hits.push({ u: v, amt: 0, tags: ['자리 바꾸기'] }); continue; }
      if(v.side === u.side && s.target !== 'ally' && !(s.target === 'any' && s.dmgEnemyOnly)) continue;
      if(s.target === 'ally' || (s.dmgEnemyOnly && v.side === u.side)){ hits.push({ u: v, amt: 0, tags: s.gauge ? [`게이지 +${Math.round(s.gauge * (this.duos.starsignal && u.side === 'ally' ? 1.5 : 1) / 10)}%`] : ['젖음'] }); continue; }
      const c = this.calc(u, v, s, { from });
      if(s.pow === undefined) c.amt = 0;
      if(s.status) for(const k in s.status) c.tags.push(STN(k));
      if(s.push){ c.tags.push(`밀치기 ${s.push}`); const d = s.aoe === 'line' ? dirTo(u, { q, r }) : s.burst && !(v.q === q && v.r === r) ? dirTo({ q, r }, v) : dirTo(u, v); if(this.wouldFall(v, d, s.push + (MOD(u, sid).pushX || 0))){ c.tags.push('추락!'); c.amt = (c.amt || 0) + this.fallDmg(v, u); } else if(this.wouldSea(v, d, s.push + (MOD(u, sid).pushX || 0))){ c.tags.push('바다로!'); c.amt = (c.amt || 0) + this.seaDmg(u); } }
      if(s.pull){ c.tags.push('끌어오기'); const n = Math.min(s.pull, dist(u, v) - 1); if(n > 0 && this.wouldSea(v, dirTo(v, u), n)){ c.tags.push('바다로!'); c.amt = (c.amt || 0) + this.seaDmg(u); } }
      if(s.proj && dist(from, v) > 1 && (this.tile(v.q, v.r) || {}).mirror) c.tags.push('거울 반사!');
      if(s.el === 'frost' && v.st.wet) c.tags.push('빙결');
      if(s.el === 'bolt' && (v.st.wet || this.tile(v.q, v.r).surf === 'water')) c.tags.push('기절');
      hits.push({ u: v, ...c });
    }
    // 지형 연계 안내
    const notes = [];
    for(const h of hexes){
      const t = this.tile(h.q, h.r); if(!t) continue;
      if(s.el === 'fire' && (t.surf === 'oil' || t.barrel)) notes.push('폭발!');
      if(s.el === 'bolt' && t.surf === 'water') notes.push('물 감전');
      if(s.el === 'frost' && t.surf === 'water') notes.push('얼음');
      if(s.el === 'water' && t.surf === 'fire') notes.push('불 끄기');
    }
    return { hits, hexes, notes: [...new Set(notes)] };
  }
  behind(v){
    if(!v) return null;
    const d = (v.face + 3) % 6; const b = { q: v.q + DIRS[d][0], r: v.r + DIRS[d][1] };
    if(this.passable(b.q, b.r) && !this.unitAt(b.q, b.r)) return b;
    for(const nb of neighbors(v.q, v.r)) if(this.passable(nb.q, nb.r) && !this.unitAt(nb.q, nb.r)) return nb;
    return null;
  }
  use(u, sid, q, r){
    const s = SKILLS[sid]; if(!this.canUse(u, sid)) return false;
    if(!this.targets(u, sid).some(h => h.q === q && h.r === r)) return false;
    u.acted = true; if(s.cd) u.cds[sid] = s.cd + 1 - (MOD(u, sid).cd || 0) - (s.swap && u.side === 'ally' && this.duos.shadowswap ? 1 : 0);
    const tgtU = this.unitAt(q, r);
    if(!(q === u.q && r === u.r)) u.face = dirTo(u, { q, r });
    let landedHit = false;
    // 순간이동·도약
    if(s.blink){ const b = this.behind(tgtU); if(b){ u.q = b.q; u.r = b.r; u.face = dirTo(u, tgtU); this.emit({ t: 'blink', uid: u.uid, q: b.q, r: b.r, face: u.face }); } }
    if(s.jump){ const from = { q: u.q, r: u.r }; u.q = q; u.r = r; this.emit({ t: 'jump', uid: u.uid, from, q, r }); }
    this.emit({ t: 'anim', uid: u.uid, name: s.anim, face: u.face, sid, tq: q, tr: r });
    if(s.proj) this.emit({ t: 'proj', from: { q: u.q, r: u.r }, to: { q, r }, kind: s.proj });
    if(s.raise){ this.raise(u); }
    if(s.gauge && tgtU){ const gg = Math.round((s.gauge + (MOD(u, sid).gaugeX || 0)) * (this.duos.starsignal && u.side === 'ally' ? 1.5 : 1)); tgtU.gauge += gg; this.emit({ t: 'text', uid: tgtU.uid, txt: `게이지 +${Math.round(gg / 10)}%`, color: '#34C759' }); }
    if(s.taunt){ u.taunt = s.taunt; }
    if(s.swap && tgtU){
      const a = { q: u.q, r: u.r }; u.q = tgtU.q; u.r = tgtU.r; tgtU.q = a.q; tgtU.r = a.r; this.stat.swap++;
      this.emit({ t: 'blink', uid: u.uid, q: u.q, r: u.r, face: u.face }); this.emit({ t: 'blink', uid: tgtU.uid, q: tgtU.q, r: tgtU.r, face: tgtU.face });
      this.enter(u, false); this.enter(tgtU, false);
      if(tgtU.side !== u.side) this.setSt(tgtU, 'mark', 2 + (MOD(u, sid).ext ? 1 : 0));
      u.acted = true; this.afterSkill(u, sid, false); this.checkEnd(); return true;
    }
    if(s.selfStatus) for(const k in s.selfStatus) this.setSt(u, k, s.selfStatus[k]);
    if(s.gaugeAll){ for(const v of this.allies()) if(v !== u && dist(u, v) <= 2){ const ga = s.gaugeAll + (MOD(u, sid).gaugeX || 0); v.gauge += ga; this.emit({ t: 'text', uid: v.uid, txt: `게이지 +${ga / 10}%`, color: '#34C759' }); if(s.status) for(const k in s.status) this.setSt(v, k, s.status[k]); } this.checkEnd(); return true; }
    if(s.plant){ const t = this.tile(q, r); t.crystal = s.plant + (MOD(u, sid).ext ? 1 : 0); this.stat.crystals = (this.stat.crystals || 0) + 1; this.emit({ t: 'crystals', list: this.crystalList(), born: [{ q, r }] }); for(const v of this.units) if(v.alive && dist(v, t) <= 1) this.starTouch(v); this.afterSkill(u, sid, false); this.checkEnd(); return true; }
    if(s.wall){ const t = this.tile(q, r); t.wall = s.wall + (MOD(u, sid).ext ? 1 : 0); this.emit({ t: 'wall', q, r, on: true }); this.stat.walls = (this.stat.walls || 0) + 1; this.afterSkill(u, sid, false); this.checkEnd(); return true; }
    const hexes = this.aoeHexes(u, s, q, r);
    if(s.aurora){
      for(const v of [u, ...hexes.map(h => this.unitAt(h.q, h.r)).filter(x => x && x !== u)]){
        if(!v.alive) continue;
        if(v.side === u.side){ this.heal(v, s.heal + (u.healB || 0) + (MOD(u, sid).heal || 0)); delete v.st.burn; delete v.st.slow; delete v.st.frozen; this.setSt(v, 'guard', 2 + (MOD(u, sid).ext ? 1 : 0)); }
        else { this.applyUnit(v, 'frost', u); if(MOD(u, sid).pow){ const c = this.calc(u, v, Object.assign({}, s, { pow: 0 })); this.damage(v, c.amt, c.tags, u); } }
      }
      for(const h of hexes) this.applyHex(h.q, h.r, 'frost', u);
      this.afterSkill(u, sid, false); this.checkEnd(); return true;
    }
    const victims = [];
    for(const h of hexes){ const v = this.unitAt(h.q, h.r); if(v && v !== u) victims.push(v); }
    if(s.target === 'self' && !s.aoe) victims.push(u);
    if(s.target === 'ally' && tgtU) { if(!victims.includes(tgtU)) victims.push(tgtU); }
    for(const v of victims){
      if(!v.alive) continue;
      if(s.heal){ if(v.side === u.side){ this.heal(v, s.heal + (u.healB || 0) + (MOD(u, sid).heal || 0)); delete v.st.burn; if(MOD(u, sid).ward) this.setSt(v, 'guard', 1); } if(s.el) this.applyUnit(v, s.el, u); continue; }
      const enemy = v.side !== u.side;
      if(enemy && s.pow !== undefined){
        const c = this.calc(u, v, s);
        const tags = c.tags.filter(x => !/연계/.test(x));
        this.damage(v, c.amt, c.tags, u); landedHit = true; if(u.side === 'ally' && c.tags.includes('같은 색')) this.stat.colorHit = (this.stat.colorHit || 0) + 1; if(u.side === 'ally' && c.tags.includes('온천 기운')) this.stat.springHit = (this.stat.springHit || 0) + 1; if(u.side === 'ally' && v.alive && (this.tile(v.q, v.r) || {}).fruit > 0) this.fruitFall([{ q: v.q, r: v.r }], 'shake'); if(this.map.pottery && (this.tile(v.q, v.r) || {}).pot) this.potBreak(this.tile(v.q, v.r), u.side); if(u.side === 'ally' && v.alive && (this.tile(v.q, v.r) || {}).flower && !v.st.mark){ this.setSt(v, 'mark', this.bloomX ? 2 : 1); this.stat.pollen = (this.stat.pollen || 0) + 1; this.emit({ t: 'text', uid: v.uid, txt: '꽃가루 표식 🌸', color: '#D8C8FF' }); this.emit({ t: 'flowers', list: this.flowerList(), pollen: { q: v.q, r: v.r } }); } if(s.strip && v.alive && v.st.guard){ delete v.st.guard; this.stat.veilBreak = (this.stat.veilBreak || 0) + 1; this.emit({ t: 'veilBreak', uid: v.uid }); this.emit({ t: 'text', uid: v.uid, txt: '그림자 걷힘!', color: '#FFD27A' }); } if(s.proj && dist(u, v) > 1 && u.alive && (this.tile(v.q, v.r) || {}).mirror){ const rf = Math.max(1, Math.round(c.amt * (v.side === 'ally' && this.duos.kaleido ? 1 : 0.5))); this.emit({ t: 'reflect', from: { q: v.q, r: v.r }, to: { q: u.q, r: u.r } }); this.damage(u, rf, ['거울 반사'], v); if(v.side === 'ally') this.stat.reflect = (this.stat.reflect || 0) + 1; } if(u.side === 'ally' && u.st.starlit) this.stat.starHit++; if(u.side === 'ally' && u.st.lit) this.stat.litHit = (this.stat.litHit || 0) + 1; if(MOD(u, sid).leech && u.alive) this.heal(u, Math.max(1, Math.round(c.amt * MOD(u, sid).leech))); if(u.side === 'ally' && c.tags.includes('등 뒤')) this.stat.back++;
        if(v.alive && v.data.front === undefined && s.pow >= 0 && dist(u, v) <= 1 && v.st.guard) {}
        // 반격(수호)
        if(v.alive && v.st.guard && dist(u, v) <= 1 && !s.proj){ const back = Math.max(1, Math.round(v.atk * (this.crests.sun === 4 && v.side === 'ally' ? 1.2 : 0.6) - u.def)); this.emit({ t: 'anim', uid: v.uid, name: '1H_Melee_Attack_Slice_Horizontal', face: dirTo(v, u) }); this.damage(u, back, ['반격'], v); }
      }
      if(s.el && v.alive && (enemy || s.target === 'any' || s.target === 'ally')) this.applyUnit(v, s.el, u, false, s);
      if((s.paintFoe || s.paintAll) && v.alive && v !== u && (enemy || s.paintAll)) this.setPaint(v, u.paint || 'r', true);
      if(s.status && v.alive) for(const k in s.status) this.setSt(v, k, s.status[k] + (MOD(u, sid).ext ? 1 : 0) + (u.side === 'ally' && this.crests.moon && k !== 'guard' && k !== 'haste' ? 1 : 0));
      if(s.push && v.alive && enemy){ const d = s.aoe === 'line' ? dirTo(u, { q, r }) : s.burst && !(v.q === q && v.r === r) ? dirTo({ q, r }, v) : dirTo(u, v); this.push(v, d, s.push + (MOD(u, sid).pushX || 0), u); }
      if(s.vortex && v.alive && enemy && !(v.q === q && v.r === r)){ this.push(v, dirTo(v, { q, r }), s.vortex + (MOD(u, sid).pushX || 0), u); v.pulled = true; }
      if(s.pull && v.alive && enemy){ const n = Math.min(s.pull + (MOD(u, sid).pushX || 0), dist(u, v) - 1); if(n > 0){ this.push(v, dirTo(v, u), n, u); v.pulled = true; } }
    }
    // 칸 원소
    if(s.el){
      if(s.aoe) for(const h of hexes) this.applyHex(h.q, h.r, s.el, u);
      else if(s.target !== 'self') this.applyHex(q, r, s.el, u);
    }
    if(s.jump) this.enter(u, false);
    if(s.flip) this.timeFlip(true);
    if(s.makeDream){ const t = this.tile(q, r); if(t && !BLOCK(t.t) && t.t !== 'shallow' && t.t !== 'deep' && !t.dream){ t.dream = 1; this.emit({ t: 'dreams', list: this.dreamList(), born: { q, r } }); const v = this.unitAt(q, r); if(v) this.dreamTouch(v); } }
    if(s.makeAnchor){ const t = this.tile(q, r); if(t && !BLOCK(t.t) && t.t !== 'shallow' && t.t !== 'deep' && !t.anchor){ t.anchor = true; this.emitAnchors({ q, r }); } }
    if(s.threadNow) this.threadTick('ally', true);
    if(s.makeFruit){ const t = this.tile(q, r); if(t && !BLOCK(t.t) && t.t !== 'shallow' && t.t !== 'deep' && t.fruit <= 0){ t.fruit = 1; this.emitFruits({ born: { q, r } }); } }
    if(s.makeAnvil){ const t = this.tile(q, r); if(t && !BLOCK(t.t) && t.t !== 'shallow' && t.t !== 'deep' && !t.anvil){ t.anvil = true; t.heat = Math.min(3, 2 + (MOD(u, sid).ext ? 1 : 0)); this.emitAnvils({ born: { q, r } }); const v = this.unitAt(q, r); if(v && v.alive) this.anvilTouch(v); } }
    if(s.heatNear){ const hs = [...this.tiles.values()].filter(t => t.anvil && t.heat < 3 && dist(t, { q, r }) <= 1); if(hs.length){ for(const t of hs) t.heat++; this.emitAnvils({ heated: hs.map(t => ({ q: t.q, r: t.r })) }); } }
    if(s.forgeNow){ const hs = [...this.tiles.values()].filter(t => t.anvil && dist(t, { q, r }) <= (s.aoe || 0)); if(hs.length) this.forgeFire(hs, 'now'); }
    if(s.makeFlower){ const t = this.tile(q, r); if(t && !BLOCK(t.t) && t.t !== 'shallow' && t.t !== 'deep' && !t.flower && !t.anvil){ t.flower = true; this.emit({ t: 'flowers', list: this.flowerList(), born: { q, r } }); } }
    if(s.makeCrane){ const a = this.tile(u.q, u.r), b = this.tile(q, r); if(a && b && b !== a && !BLOCK(b.t) && b.t !== 'deep' && !a.crane && !b.crane){ a.crane = true; b.crane = true; a.cpair = key(b.q, b.r); b.cpair = key(a.q, a.r); this.emit({ t: 'cranes', pairs: this.cranePairs(), born: [{ q: a.q, r: a.r }, { q: b.q, r: b.r }] }); } }
    if(s.rewindFoe){ const v = this.unitAt(q, r); if(v && v.alive && v.side !== u.side && v.r0 && (v.r0.q !== v.q || v.r0.r !== v.r) && !this.unitAt(v.r0.q, v.r0.r)){ const from = { q: v.q, r: v.r }; v.q = v.r0.q; v.r = v.r0.r; this.emit({ t: 'rewind', moves: [{ uid: v.uid, from, to: { q: v.q, r: v.r } }], why: 'skill' }); this.emit({ t: 'blink', uid: v.uid, q: v.q, r: v.r, face: v.face }); this.damage(v, Math.round(8 * (this.rewX || 1)), ['되감기'], u); this.stat.rewindHit = (this.stat.rewindHit || 0) + 1; } }
    if(s.vineNow){ const born = []; for(const t of this.tiles.values()) if(!BLOCK(t.t) && !t.vine && dist(t, { q, r }) <= (s.aoe || 0)){ t.vine = true; born.push({ q: t.q, r: t.r }); } this.emitVines(born); }
    if(s.harvestNow) this.harvest(null, 'now');
    if(s.makeEcho){ const et = this.tile(q, r); if(et && !BLOCK(et.t) && !et.echo){ et.echo = true; this.emit({ t: 'echoes', list: this.echoList(), born: [{ q, r }] }); } }
    if(s.songNow) this.song('now');
    if(s.makeStall){ const et = this.tile(q, r); if(et && !BLOCK(et.t) && !et.stall && !this.unitAt(q, r)){ et.stall = 1; this.emitStalls([{ q, r }]); } }
    if(s.makeMirage){ const et = this.tile(q, r); if(et && !BLOCK(et.t) && !(et.mirage > 0)){ et.mirage = 1; this.emitMirages([], [{ q, r }]); } }
    if(s.glareNow) this.glare('now');
    if(s.makeIce){ const et = this.tile(q, r); if(et && !BLOCK(et.t) && !(et.thin > 0)){ et.thin = 2; this.emitIce({ born: [{ q, r }] }); } }
    if(s.crack){ const cv = this.unitAt(q, r); if(cv && cv.alive && cv.side !== u.side) this.crackAt(cv); }
    if(s.auroraNow) this.aurora('now');
    if(s.makeScope){ const et = this.tile(q, r); const ou = this.unitAt(q, r); if(et && !BLOCK(et.t) && !et.scope && (!ou || ou === u)){ et.scope = true; this.emit({ t: 'scopes', list: this.scopeList(), born: [{ q, r }] }); } }
    if(s.makeDial){ const et = this.tile(q, r); if(et && !BLOCK(et.t) && !et.dial){ et.dial = true; const e = this.enemiesOf(u).sort((a, b) => dist(a, et) - dist(b, et))[0]; et.dialDir = e ? dirTo(et, e) : 0; if(et.dialDir < 0 || et.dialDir === undefined) et.dialDir = 0; this.emitDials({ born: [{ q, r }] }); } }
    if(s.dialNow){ this.dialStrike(true, 'now'); }
    if(s.makeCoral){ const et = this.tile(q, r); if(et && !BLOCK(et.t) && !et.coral){ et.coral = true; this.emitCorals({ born: [{ q, r }] }); } }
    if(s.coralNow){ this.coralTick('now'); }
    if(s.makeBelt){ const et = this.tile(q, r); if(et && !BLOCK(et.t)){ let d = dirTo(u, et); if(d < 0 || d === undefined) d = 0; const born = []; for(const h of [{ q, r }, { q: q + DIRS[d][0], r: r + DIRS[d][1] }]){ const tt = this.tile(h.q, h.r); if(tt && !BLOCK(tt.t)){ tt.belt = true; tt.beltDir = d; born.push({ q: tt.q, r: tt.r }); } } this.emitBelts({ born }); } }
    if(s.beltNow){ this.beltTick('now'); }
    if(s.makeFall){ const et = this.tile(q, r); if(et && !BLOCK(et.t) && !et.fall){ et.fall = true; this.emitFalls({ born: [{ q, r }] }); } }
    if(s.fallNow){ this.sprayTick('now'); }
    if(s.makeKnoll){ const et = this.tile(q, r); if(et && !BLOCK(et.t) && !et.knoll){ et.knoll = true; et.up = 0; this.emitKnolls({ born: [{ q, r }] }); } }
    if(s.knollNow){ this.breathe('now'); }
    if(s.windOrgel){ const et = this.tile(q, r); if(et && !BLOCK(et.t)){ const born = !et.orgel; if(born){ et.orgel = true; et.wind = 1; } else et.wind = Math.min(3, et.wind + 2); this.emitOrgels({ born: born ? [{ q, r }] : [], wound: born ? [] : [{ q, r }] }); } }
    if(s.orgelNow){ this.orgelTick('now'); }
    if(s.makeTramp){ const et = this.tile(q, r); if(et && !BLOCK(et.t) && !et.tramp){ et.tramp = true; this.emitTramps({ born: [{ q, r }] }); } }
    if(s.leapNow){ this.leapTick('now'); }
    if(s.makeUmb){ const et = this.tile(q, r); if(et && !BLOCK(et.t) && !et.umb){ et.umb = true; this.emitUmbs({ born: [{ q, r }] }); } }
    if(s.rainNow){ this.rainFall(null, 'now'); }
    if(s.sawNow){ this.sawTick('now'); }
    if(s.makeBalloon){ const et = this.tile(q, r); if(et && this.balloons.length < 5 && !this.balloons.some(b => b.q === q && b.r === r)){ const f = this.units.filter(v => v.alive && v.side !== u.side).sort((a, b) => dist(a, et) - dist(b, et))[0]; const ft = f && this.tile(f.q, f.r); this.balloons.push({ id: this.balId++, q, r, ci: et.ci, ri: et.ri, dir: ft && ft.ci < et.ci ? -1 : 1 }); this.emitBalloons({ born: [{ q, r }] }); } }
    if(s.dropNow){ this.ballTick('now'); }
    if(s.makeGold){ const et = this.tile(q, r); if(et && !BLOCK(et.t) && !et.gold){ et.gold = true; this.emit({ t: 'golds', list: this.goldList(), grabs: [], born: [{ q, r }] }); } }
    if(s.breathNow){ this.breathFire('now'); }
    if(s.makeMemil){ const et = this.tile(q, r); const born = []; if(et && this.gwFree(et) && !this.unitAt(q, r)){ et.memilAt = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'memils', list: this.mwList(), beams: [], born }); }
    if(s.mwNow){ this.mwTick('now'); }
    if(s.makeGrape){ const et = this.tile(q, r); const born = []; if(et && this.gwFree(et) && !this.unitAt(q, r)){ et.grapeAt = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'grapes', list: this.bnList(), lashes: [], born }); }
    if(s.bnNow){ this.bnTick('now'); }
    if(s.makeCoil){ const et = this.tile(q, r); const born = []; if(et && this.gwFree(et) && !this.unitAt(q, r)){ et.coilAt = true; et.coilDir = this.mgBestDir(et); born.push({ q: et.q, r: et.r }); } this.emit({ t: 'coils', list: this.mgList(), puffs: [], born }); }
    if(s.mgNow){ this.mgTick('now'); }
    if(s.makeCricket){ const et = this.tile(q, r); const born = []; if(et && this.gwFree(et) && !this.unitAt(q, r)){ et.cricketAt = true; et.crId = (this.crSeq = (this.crSeq || 100) + 1); born.push({ q: et.q, r: et.r }); } this.emit({ t: 'crickets', list: this.crList(), songs: [], hops: [], born }); }
    if(s.crNow){ this.crTick('now'); }
    if(s.makeBench){ const et = this.tile(q, r); const born = []; if(et && this.gwFree(et) && !this.unitAt(q, r)){ et.benchAt = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'benches', list: this.psList(), throws: [], born }); }
    if(s.psNow){ this.psTick('now'); }
    if(s.makeEave){ const et = this.tile(q, r); const born = []; if(et && this.gwFree(et) && !this.unitAt(q, r)){ et.eaveAt = true; et.nsN = 0; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'eaves', list: this.nsList(), drops: [], born }); }
    if(s.nsNow){ this.nsTick('now'); }
    if(s.makeSunflower){ const et = this.tile(q, r); const born = []; if(et && this.gwFree(et) && !this.unitAt(q, r)){ et.sunflowerAt = true; et.hjSeed = 1; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'sunflowers', list: this.hjList(), shots: [], born }); }
    if(s.hjNow){ this.hjTick('now'); }
    if(s.makeReap){ const et = this.tile(q, r); const born = []; if(et && this.gwFree(et) && !this.unitAt(q, r)){ et.reapAt = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'reaps', list: this.mjList(), cuts: [], born }); }
    if(s.mjNow){ this.mjTick('now'); }
    if(s.makeMill){ const et = this.tile(q, r); const born = []; if(et && this.gwFree(et) && !this.unitAt(q, r)){ et.millAt = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'mills', list: this.smList(), grinds: [], born }); }
    if(s.smNow){ this.smTick('now'); }
    if(s.makeIpae){ const et = this.tile(q, r); const born = []; if(et && this.gwFree(et) && !et.ipaeAt && !this.unitAt(q, r)){ et.ipaeAt = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'ipaes', list: this.ipList(), blooms: [], born }); }
    if(s.ipNow){ this.ipTick('now'); }
    if(s.makeSprout){ const et = this.tile(q, r); const born = []; if(et && this.gwFree(et) && !this.unitAt(q, r)){ et.sproutAt = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'sprouts', list: this.gwList(), rains: [], born }); }
    if(s.gwNow){ this.gwTick('now'); }
    if(s.makePipe){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.pipeAt && !et.halfAt && !et.burrowAt && !et.thawAt && !et.gateAt && !et.sculptAt && !et.deskAt && !et.roastAt && !et.pileAt && !et.tubAt && !et.mumAt && !et.circleAt && !et.drumAt && !et.nestAt && !et.swingAt && !et.canAt && !et.reelAt && !et.patAt && !et.mailAt && !et.gamAt && !et.bakAt && !et.melonAt && !et.cherry && !this.unitAt(q, r)){ et.pipeAt = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'pipes', list: this.cmList(), tunes: [], born }); }
    if(s.cmNow){ this.cmTick('now'); }
    if(s.makeHalf){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.halfAt && !et.burrowAt && !et.thawAt && !et.gateAt && !et.sculptAt && !et.deskAt && !et.roastAt && !et.pileAt && !et.tubAt && !et.mumAt && !et.circleAt && !et.drumAt && !et.nestAt && !et.swingAt && !et.canAt && !et.reelAt && !et.patAt && !et.mailAt && !et.gamAt && !et.bakAt && !et.melonAt && !et.cherry && !this.unitAt(q, r)){ et.halfAt = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'halves', list: this.cbList(), shines: [], born }); }
    if(s.cbNow){ this.cbTick('now'); }
    if(s.makeBurrow){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.burrowAt && !et.thawAt && !et.gateAt && !et.sculptAt && !et.deskAt && !et.roastAt && !et.pileAt && !et.tubAt && !et.mumAt && !et.circleAt && !et.drumAt && !et.nestAt && !et.swingAt && !et.canAt && !et.reelAt && !et.patAt && !et.mailAt && !et.gamAt && !et.bakAt && !et.melonAt && !et.cherry && !this.unitAt(q, r)){ et.burrowAt = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'burrows', list: this.gcList(), leaps: [], born }); }
    if(s.gcNow){ this.gcTick('now'); }
    if(s.makeThaw){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.thawAt && !et.gateAt && !et.sculptAt && !et.deskAt && !et.roastAt && !et.pileAt && !et.tubAt && !et.mumAt && !et.circleAt && !et.drumAt && !et.nestAt && !et.swingAt && !et.canAt && !et.reelAt && !et.patAt && !et.mailAt && !et.gamAt && !et.bakAt && !et.melonAt && !et.cherry && !this.unitAt(q, r)){ et.thawAt = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'thaws', list: this.gsList(), flows: [], born }); }
    if(s.gsNow){ this.gsTick('now'); }
    if(s.makeGate){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.gateAt && !et.sculptAt && !et.deskAt && !et.roastAt && !et.pileAt && !et.tubAt && !et.mumAt && !et.circleAt && !et.drumAt && !et.nestAt && !et.swingAt && !et.canAt && !et.reelAt && !et.patAt && !et.mailAt && !et.gamAt && !et.bakAt && !et.melonAt && !et.cherry && !this.unitAt(q, r)){ et.gateAt = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'gates', list: this.mnList(), blesses: [], born }); }
    if(s.mnNow){ this.mnTick('now'); }
    if(s.makeSculpt){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.sculptAt && !et.deskAt && !et.roastAt && !et.pileAt && !et.tubAt && !et.mumAt && !et.circleAt && !et.drumAt && !et.nestAt && !et.swingAt && !et.canAt && !et.reelAt && !et.patAt && !et.mailAt && !et.gamAt && !et.bakAt && !et.melonAt && !et.cherry && !this.unitAt(q, r)){ et.sculptAt = true; et.jgStage = 2; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'sculpts', list: this.jgList(), carves: [], born }); }
    if(s.jgNow){ this.jgTick('now'); }
    if(s.makeDesk){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.deskAt && !et.roastAt && !et.pileAt && !et.tubAt && !et.mumAt && !et.circleAt && !et.drumAt && !et.nestAt && !et.swingAt && !et.canAt && !et.reelAt && !et.patAt && !et.mailAt && !et.gamAt && !et.bakAt && !et.melonAt && !et.cherry && !this.unitAt(q, r)){ et.deskAt = true; et.cjI = 0; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'desks', list: this.cjList(), reads: [], born }); }
    if(s.cjNow){ this.cjTick('now'); }
    if(s.makeRoast){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.roastAt && !et.pileAt && !et.tubAt && !et.mumAt && !et.circleAt && !et.drumAt && !et.nestAt && !et.swingAt && !et.canAt && !et.reelAt && !et.patAt && !et.mailAt && !et.gamAt && !et.bakAt && !et.melonAt && !et.cherry && !this.unitAt(q, r)){ et.roastAt = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'roasts', list: this.grList(), tosses: [], born }); }
    if(s.grNow){ this.grTick('now'); }
    if(s.makePile){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.pileAt && !et.tubAt && !et.mumAt && !et.circleAt && !et.drumAt && !et.nestAt && !et.swingAt && !et.canAt && !et.reelAt && !et.patAt && !et.mailAt && !et.gamAt && !et.bakAt && !et.melonAt && !et.cherry && !this.unitAt(q, r)){ et.pileAt = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'piles', list: this.sbList(), rolls: [], born }); }
    if(s.sbNow){ this.sbTick('now'); }
    if(s.makeTub){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.tubAt && !et.mumAt && !et.circleAt && !et.drumAt && !et.nestAt && !et.swingAt && !et.canAt && !et.reelAt && !et.patAt && !et.mailAt && !et.gamAt && !et.bakAt && !et.melonAt && !et.cherry && !this.unitAt(q, r)){ et.tubAt = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'tubs', list: this.kjList(), passes: [], born }); }
    if(s.kjNow){ this.kjTick('now'); }
    if(s.makeMum){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.mumAt && !et.circleAt && !et.drumAt && !et.nestAt && !et.swingAt && !et.canAt && !et.reelAt && !et.patAt && !et.mailAt && !et.gamAt && !et.bakAt && !et.melonAt && !et.cherry && !this.unitAt(q, r)){ et.mumAt = true; et.frostR = 1; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'mums', list: this.gkList(), blooms: [], born }); }
    if(s.gkNow){ this.gkTick('now'); }
    if(s.makeCircle){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.circleAt && !et.drumAt && !et.nestAt && !et.swingAt && !et.canAt && !et.reelAt && !et.patAt && !et.mailAt && !et.gamAt && !et.bakAt && !et.melonAt && !et.cherry && !this.unitAt(q, r)){ et.circleAt = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'circles', list: this.ggList(), spins: [], born }); }
    if(s.ggNow){ this.ggTick('now'); }
    if(s.makeDrum){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.drumAt && !et.nestAt && !et.swingAt && !et.canAt && !et.reelAt && !et.patAt && !et.mailAt && !et.gamAt && !et.bakAt && !et.melonAt && !et.cherry && !this.unitAt(q, r)){ et.drumAt = true; et.pmBeat = 1; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'drums', list: this.pmList(), beats: [], born }); }
    if(s.pmNow){ this.pmTick('now'); }
    if(s.makeNest){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.nestAt && !et.swingAt && !et.canAt && !et.reelAt && !et.patAt && !et.mailAt && !et.gamAt && !et.bakAt && !et.melonAt && !et.cherry && !this.unitAt(q, r)){ et.nestAt = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'nests', list: this.okList(), flights: [], born }); }
    if(s.okNow){ this.okTick('now'); }
    if(s.makeSwing){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.swingAt && !et.canAt && !et.reelAt && !et.patAt && !et.mailAt && !et.gamAt && !et.bakAt && !et.melonAt && !et.cherry){ et.swingAt = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'swings', list: this.swList(), swings: [], born }); }
    if(s.swNow){ this.swTick('now'); }
    if(s.makeCloud){ const cs = this.bmClouds(); const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && cs.length < 4 && !cs.some(c => c.q === et.q && c.r === et.r)){ cs.push({ id: cs.reduce((m, c) => Math.max(m, c.id), -1) + 1, q: et.q, r: et.r }); born.push({ q: et.q, r: et.r }); } this.emit({ t: 'bmrain', list: this.bmList(), rains: [], born }); }
    if(s.bmNow){ this.bmTick('now'); }
    if(s.makeCan){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.canAt && !et.reelAt && !et.patAt && !et.mailAt && !et.gamAt && !et.bakAt && !et.melonAt && !et.cherry && !this.unitAt(q, r)){ et.canAt = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'cans', list: this.jbList(), whirls: [], born }); }
    if(s.jbNow){ this.jbTick('now'); }
    if(s.makeReel){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.reelAt && !et.patAt && !et.mailAt && !et.gamAt && !et.bakAt && !et.melonAt && !et.cherry && !this.unitAt(q, r)){ et.reelAt = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'yeons', list: this.yeonList(), dives: [], born }); }
    if(s.yeonNow){ this.yeonTick('now'); }
    if(s.makePat){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.patAt && !et.mailAt && !et.gamAt && !et.bakAt && !et.melonAt && !et.cherry && !this.unitAt(q, r)){ et.patAt = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'pats', list: this.patList(), splashes: [], born }); }
    if(s.patNow){ this.patTick('now'); }
    if(s.makeMail){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.mailAt && !et.gamAt && !et.bakAt && !et.melonAt && !et.cherry && !this.unitAt(q, r)){ et.mailAt = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'mails', list: this.mailList(), sends: [], born }); }
    if(s.mailNow){ this.mailTick('now'); }
    if(s.makeGam){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.gamAt && !et.bakAt && !et.melonAt && !et.cherry && !this.unitAt(q, r)){ et.gamAt = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'gams', list: this.gamList(), marks: this.gamMarkList(), drops: [], born }); }
    if(s.gamNow){ this.gamTick('now'); }
    if(s.makeBak){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.bakAt && !et.melonAt && !et.cherry && !this.unitAt(q, r)){ et.bakAt = true; et.bak = 2; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'baks', list: this.bakList(), pops: [], born }); }
    if(s.bakNow){ this.bakTick('now'); }
    if(s.makeMelon){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.melonAt && !et.cherry && !this.unitAt(q, r)){ et.melonAt = true; et.melon = 1; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'melons', list: this.melonList(), harvests: [], steals: [], born }); }
    if(s.melonNow){ this.melonTick('now'); }
    if(s.makeCherry){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.cherry && !et.fish && !this.unitAt(q, r)){ et.cherry = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'sakuras', list: this.cherryList(), petals: this.sakPetalList(), lays: [], hits: [], rides: [], born }); }
    if(s.sakNow){ this.sakTick('now'); }
    if(s.makeFish){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.fish && !et.sled && !this.unitAt(q, r)){ et.fish = true; et.bite = 1; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'fishes', list: this.fishList(), catches: [], steals: [], born }); }
    if(s.fishNow){ this.fishTick('now'); }
    if(s.makeSled){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.sled && !et.perch && !et.tea){ et.sled = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'sleds', list: this.sledList(), rides: [], hits: [], born }); }
    if(s.sledNow){ this.sledTick('now', u); }
    if(s.makePerch){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.perch && !et.tea){ et.perch = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'drags', list: this.perchList(), dashes: [], born }); }
    if(s.dragNow){ this.dragTick('now'); }
    if(s.makeTea){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.tea){ et.tea = true; et.leaf = 2; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'teas', list: this.teaList(), picks: [], tramples: [], brews: [], born }); }
    if(s.teaNow){ this.teaTick('now'); }
    if(s.windLane){ const et = this.tile(q, r); if(et && !BLOCK(et.t)) et.gust = true; this.emit({ t: 'gustWarn', rows: this.laneRows(), d: this.gustDir(this.round % 2 === 0 ? 2 : 1), born: et ? et.row : null }); }
    if(s.galeNow){ const fe = this.units.filter(v => v.alive && v.side !== 'ally'); const east = fe.filter(v => v.q + v.r / 2 > u.q + u.r / 2).length; this.gustBlow(east >= fe.length - east ? 0 : 3, 'now'); this.checkEnd(); }
    if(s.makeBubble){ const born = []; const et = this.tile(q, r); if(et && !BLOCK(et.t) && !this.unitAt(q, r) && !this.soapAt(q, r)){ const b = { id: this.soapId = (this.soapId || 0) + 1, q, r, age: 0 }; this.suds().push(b); born.push({ id: b.id, q, r }); } this.emit({ t: 'soaps', list: this.soapList(), born, moves: [], pops: [] }); }
    if(s.popNow){ this.soapTick('now'); this.checkEnd(); }
    if(s.makeRipple){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.rip && !this.unitAt(q, r)){ et.rip = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'ripples', list: this.ripList(), born, rings: [], next: this.rippleR(1) }); }
    if(s.rippleNow){ this.rippleTick([1, 2], 'now'); this.checkEnd(); }
    if(s.makeTop){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.top && !this.unitAt(q, r)){ et.top = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'tops', list: this.topList(), born, spins: [] }); }
    if(s.spinNow){ this.topTick('now'); this.checkEnd(); }
    if(s.makePot){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.pot && !et.kiln){ et.pot = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'pots', list: this.potList(), born, breaks: [] }); }
    if(s.potNow){ const breaks = []; for(const t of [...this.tiles.values()]) if(t.pot) breaks.push(...this.potBreak(t, 'ally', true)); this.emit({ t: 'pots', list: this.potList(), born: [], breaks, why: 'now' }); this.checkEnd(); }
    if(s.makeSheep){ this.flock(); const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.pen && !this.unitAt(q, r) && !this.sheep.some(o => !o.wait && o.q === q && o.r === r)){ const id = this.sheep.length; this.sheep.push({ id, q, r, q0: q, r0: r, wait: 0 }); born.push({ id, q, r }); } this.emit({ t: 'sheep', list: this.sheepList(), moves: [], pens: [], born }); }
    if(s.herdNow){ this.sheepTick('now'); }
    if(s.makeMortar){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.mortar && !et.scastle && !et.spring && !et.dom){ et.mortar = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'mortars', list: this.mortarList(), warn: !!this.feastSoon, feasts: [], sticks: [], foeFeasts: [], born }); }
    if(s.moonNow){ this.feastTick('now'); }
    if(s.makeCastle){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.scastle && !et.spring && !et.dom){ et.scastle = true; et.sown = 1; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'sands', list: this.sandList(), claims: [], shots: [], born }); }
    if(s.castleNow){ this.sandTick('now'); }
    if(s.makeSpring){ const et = this.tile(q, r); const born = []; if(et && !BLOCK(et.t) && !et.spring && !et.dom){ et.spring = true; born.push({ q: et.q, r: et.r }); } this.emit({ t: 'springs', list: this.springList(), soak: [], chill: [], scald: [], born }); }
    if(s.springNow){ this.springTick('now'); }
    if(s.makeDomino){ const born = []; for(const dq of [-1, 0, 1]){ const et = this.tile(q + dq, r); if(et && !BLOCK(et.t) && !et.dom && !et.hive){ et.dom = true; et.dup = 1; born.push({ q: et.q, r: et.r }); } } this.emitDominos([], born); }
    if(s.domNow){ this.domTick('now'); }
    if(s.makeNectar){ const et = this.tile(q, r); if(et && !BLOCK(et.t) && !et.nectar && !et.hive){ et.nectar = true; this.emit({ t: 'bees', hives: this.hiveList(), nectars: this.nectarList(), picks: [], swarms: [], thieves: [], born: [{ q, r }], carry: this.carryList() }); } }
    if(s.swarmNow){ this.beeTick('now'); }
    if(s.makeCandy){ const et = this.tile(q, r); if(et && !BLOCK(et.t) && !et.candy){ et.candy = true; this.emit({ t: 'candies', list: this.candyList(), gets: [], born: [{ q, r }] }); } }
    if(s.rushNow){ for(const v of this.units) if(v.alive && v.side === u.side && !v.boss) v.sugar = Math.min(3, (v.sugar || 0) + 1); this.sugarRush('now', u.side); }
    if(s.makeFly){ const et = this.tile(q, r); if(et && !BLOCK(et.t) && !et.fly){ et.fly = true; this.emitFlies({ born: [{ q, r }] }); } }
    if(s.flyNow){ const st = []; for(const t of [...this.tiles.values()].filter(t => t.fly)){ const e = this.enemiesOf(u).filter(v => dist(v, t) <= 3).sort((a, b) => dist(a, t) - dist(b, t))[0]; if(e) st.push({ t, e }); } if(st.length) this.flySting(st, 'now'); }
    if(s.makePool){ const et = this.tile(q, r); if(et && !BLOCK(et.t) && !et.pool){ et.pool = true; this.emit({ t: 'pools', list: this.poolList(), born: [{ q, r }] }); } }
    if(s.lakeNow){ const sd = u.side === 'ally' ? 'ally' : 'enemy'; const pl = this.lakePlans().filter(p => p.side === sd); if(pl.length) this.lakeStrike(pl, 'now'); }
    if(s.makeLamp){ const et = this.tile(q, r); if(et && !BLOCK(et.t) && (!et.lamp || et.lampOwn !== u.side)){ et.lamp = true; et.lampOwn = u.side; this.emitLamps([{ q, r }]); } }
    if(s.dreamNow){ const ls = this.lampList().filter(l => l.own === u.side); if(ls.length) this.dreamTide(ls, 'now'); }
    if(s.meteorNow){ const pl = this.meteorPlans().filter(p => p.side === u.side); if(pl.length) this.meteorFall(pl, 'now'); }
    if(s.festNow){ for(const v of this.allies()) v.lantern = true; this.emitLanterns(); this.festRelease(this.festPlans('ally'), 'now'); }
    if(s.spoutNow){ const hs = [...this.tiles.values()].filter(t => t.hole && dist(t, { q, r }) <= (s.aoe || 0)); if(hs.length) this.spout(hs, 'now'); }
    if(s.trainNow){ const tt = this.tile(q, r); const tr = this.tracks(); if(tt && tr.length){ const row = tr.slice().sort((a, b) => Math.abs(a - tt.ri) - Math.abs(b - tt.ri))[0]; this.trainPass(row, 'now'); } }
    if(s.gustNow){ const hs = [...this.tiles.values()].filter(t => t.crane && dist(t, { q, r }) <= (s.aoe || 0)); if(hs.length) this.craneGust(hs); }
    if(s.bloomNow){ const hs = [...this.tiles.values()].filter(t => t.flower && dist(t, { q, r }) <= (s.aoe || 0)); if(hs.length) this.moonBloom(hs, 'now'); }
    if(s.fruitNow){ const hs = [...this.tiles.values()].filter(t => t.fruit > 0 && dist(t, { q, r }) <= (s.aoe || 0)).map(t => ({ q: t.q, r: t.r })); if(hs.length) this.fruitFall(hs, 'shake'); }
    if(s.paintHex){ const c = u.paint || 'r'; const hs = [{ q, r }, ...neighbors(q, r)]; for(const h of hs){ const t = this.tile(h.q, h.r); if(t && !BLOCK(t.t) && t.t !== 'shallow' && t.t !== 'deep'){ t.paint = c; const v = this.unitAt(h.q, h.r); if(v) this.setPaint(v, c, true); } } this.emitPaints({ splash: { q, r, c } }); }
    if(s.rewind && this.gears.length){ for(const g of this.gears) g.dir = -g.dir; this.gearTurn(true); }
    if(s.makeBook){ const t = this.tile(q, r); if(t && !BLOCK(t.t) && t.t !== 'shallow' && t.t !== 'deep'){ t.book = 1; this.emit({ t: 'books', list: this.bookList(), born: [{ q, r }] }); const v = this.unitAt(q, r); if(v) this.pageTouch(v); } }
    if(s.dawnNow) this.dawnStep(true);
    if(s.plantFlag){ const at = s.target === 'self' ? { q: u.q, r: u.r } : { q, r }; const t = this.tile(at.q, at.r); if(t && !BLOCK(t.t)){ t.flag = s.plantFlag + (MOD(u, sid).ext ? 1 : 0); this.stat.flags = (this.stat.flags || 0) + 1; for(const v of this.units) if(v.alive && v.side === u.side && dist(v, at) <= 1) this.setSt(v, 'guard', 1); this.emit({ t: 'flags', list: this.flagList(), born: [at] }); } }
    if(s.makeMirror){ const born = []; for(const h of neighbors(u.q, u.r)){ const t = this.tile(h.q, h.r); if(t && !BLOCK(t.t) && !t.mirror && t.t !== 'shallow'){ t.mirror = true; born.push(h); } } const t0 = this.tile(u.q, u.r); if(t0 && !t0.mirror){ t0.mirror = true; born.push({ q: u.q, r: u.r }); } this.emit({ t: 'mirrors', list: this.mirrorList(), born }); }
    if(s.trail){ const lit = hexes.filter(h => { const t = this.tile(h.q, h.r); return t && !BLOCK(t.t); }); for(const h of lit) this.beamLit.add(key(h.q, h.r)); this.emit({ t: 'beams', lights: this.lightState(), lit: this.litList(), trail: lit }); for(const a of this.allies()) if(a.alive) this.starTouch(a); }
    if(s.prism){ for(const c of this.crystalList()){ const tg = this.units.filter(x => x.alive && x.side !== u.side && dist(x, c) <= 3).sort((a, b) => dist(a, c) - dist(b, c))[0]; if(!tg) continue; this.emit({ t: 'proj', from: c, to: { q: tg.q, r: tg.r }, kind: 'bolt' }); const cc = this.calc(u, tg, { id: sid, pow: s.prism, proj: true }); this.damage(tg, cc.amt, [...cc.tags, '프리즘'], u); landedHit = true; } }
    if(s.makeStar){ const t = this.tile(q, r); if(t && !BLOCK(t.t) && !t.star){ t.star = true; this.emit({ t: 'stars', list: this.starList(), born: [{ q, r }] }); } }
    if(u.side === 'ally' && landedHit && MOD(u, sid).chainX) this.chain++;
    this.afterSkill(u, sid, landedHit);
    if(u.side === 'ally' && landedHit){ this.chain++; this.maxChain = Math.max(this.maxChain, this.chain); if(this.chain >= 2) this.emit({ t: 'combo', lv: this.chain }); }
    this.checkEnd();
    return true;
  }
  raise(u){
    const dead = this.units.filter(x => !x.alive && x.side === 'enemy' && !x.boss && x.id !== 'caster');
    const spots = neighbors(u.q, u.r).filter(h => this.passable(h.q, h.r) && !this.unitAt(h.q, h.r));
    if(!dead.length || !spots.length){ this.emit({ t: 'text', uid: u.uid, txt: '되살릴 뼈가 없어요', color: '#8E8E93' }); return; }
    const d = dead[0]; const s = spots[0];
    d.alive = true; d.hp = Math.ceil(d.maxhp / 2); d.q = s.q; d.r = s.r; d.st = {}; d.gauge = 0;
    this.emit({ t: 'spawn', uid: d.uid, q: s.q, r: s.r, hp: d.hp });
  }

  /* ---------- 보스 2단계 · 필살기 예고 ---------- */
  phase(v){
    const P = v.data.phase; v.phase2 = true; v.sigCd = 1;
    v.atk += P.atk || 3; v.spd += P.spd || 10; delete v.st.stun; delete v.st.frozen; delete v.st.slow;
    this.emit({ t: 'phase', uid: v.uid, name: P.name, line: P.line });
    for(let i = 0; i < (P.raise || 0); i++) this.raise(v);
    if(P.guard) this.setSt(v, 'guard', P.guard);
  }
  sigHexes(u){
    const P = u.data.phase; const foes = this.units.filter(x => x.alive && x.side !== u.side); const out = new Map(); const add = h => { const t = this.tile(h.q, h.r); if(t && !BLOCK(t.t)) out.set(key(h.q, h.r), { q: h.q, r: h.r }); };
    if(P.shape === 'ring'){ for(const t of this.tiles.values()){ const d = dist(t, u); if(d >= 2 && d <= 3) add(t); } }
    else if(P.shape === 'stars'){ const st = this.starList(); for(const t of st){ add(t); for(const h of neighbors(t.q, t.r)) add(h); } if(!st.length) for(const f of foes.slice(0, 3)) for(const h of area(f, 1)) add(h); }
    else if(P.shape === 'dark'){ for(const t of this.tiles.values()) if(!this.litAt(t.q, t.r) && dist(t, u) >= 1) add(t); }
    else if(P.shape === 'rows'){ const cnt = {}; for(const f of foes){ const t = this.tile(f.q, f.r); cnt[t.row] = (cnt[t.row] || 0) + 1; } const rows = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 2).map(Number); for(const t of this.tiles.values()) if(rows.includes(t.row) && dist(t, u) >= 1) add(t); }
    else if(P.shape === 'roots'){ const tg = foes.slice().sort((a, b) => dist(a, u) - dist(b, u)).slice(0, 2); for(const f of tg){ const tf = this.tile(f.q, f.r); for(const t of this.tiles.values()) if(t.ci === tf.ci && dist(t, u) >= 2) add(t); for(const h of neighbors(f.q, f.r)) add(h); } }
    else if(P.shape === 'afterimage'){ for(const f of foes.slice().sort((a, b) => dist(a, u) - dist(b, u)).slice(0, 2)){ const c = f.r0 || f; add(c); for(const n of neighbors(c.q, c.r)) add(n); } }
    else if(P.shape === 'donkeykick'){ for(const f of foes){ add(f); for(const d of [2, 3, 4]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'foxpounce'){ for(const f of foes){ add(f); for(const d of [0, 2, 4]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'stingtri'){ for(const f of foes){ add(f); for(const d of [1, 3, 5]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'mothwing'){ for(const f of foes){ add(f); for(const d of [2, 5]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); for(const d of [0, 3]) add({ q: f.q + DIRS[d][0] * 2, r: f.r + DIRS[d][1] * 2 }); } }
    else if(P.shape === 'fanblast'){ for(const f of foes){ add(f); for(const d of [1, 4]) for(const k of [1, 2, 3]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'toadsplash'){ for(const f of foes){ add(f); for(let d = 0; d < 6; d++) add({ q: f.q + DIRS[d][0] * 2, r: f.r + DIRS[d][1] * 2 }); } }
    else if(P.shape === 'heatwave'){ for(const f of foes){ add(f); for(const d of [0, 1, 2]) add({ q: f.q + DIRS[d][0], r: f.r + DIRS[d][1] }); for(const d of [3, 4, 5]) add({ q: f.q + DIRS[d][0] * 2, r: f.r + DIRS[d][1] * 2 }); } }
    else if(P.shape === 'scarecrowcross'){ for(const f of foes){ add(f); for(const d of [1, 2, 4, 5]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'millgrind'){ for(const f of foes){ add(f); for(const d of [1, 3, 5]) add({ q: f.q + DIRS[d][0], r: f.r + DIRS[d][1] }); for(const d of [0, 2, 4]) add({ q: f.q + DIRS[d][0] * 2, r: f.r + DIRS[d][1] * 2 }); } }
    else if(P.shape === 'banditslash'){ for(const f of foes){ add(f); for(const d of [0, 3]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'mistcoil'){ for(const f of foes){ add(f); for(const d of [0, 2, 4]) add({ q: f.q + DIRS[d][0], r: f.r + DIRS[d][1] }); for(const d of [1, 3, 5]) add({ q: f.q + DIRS[d][0] * 2, r: f.r + DIRS[d][1] * 2 }); } }
    else if(P.shape === 'dustswirl'){ for(const f of foes){ add(f); for(const d of [0, 1, 2, 3, 4, 5]) add({ q: f.q + DIRS[d][0], r: f.r + DIRS[d][1] }); } }
    else if(P.shape === 'bulgaering'){ for(const f of foes){ add(f); for(const d of [0, 1, 2, 3, 4, 5]) add({ q: f.q + DIRS[d][0] * 2, r: f.r + DIRS[d][1] * 2 }); } }
    else if(P.shape === 'snakestrike'){ for(const f of foes){ add(f); for(const d of [2, 5]) for(const k of [1, 2, 3]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'otterroll'){ for(const f of foes){ add(f); for(const d of [1, 3, 5]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'gatesweep'){ for(const f of foes){ add(f); for(const d of [0, 2, 4]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'shellspin'){ for(const f of foes){ add(f); for(const d of [1, 5]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'inksplash'){ for(const f of foes){ add(f); for(const d of [0, 4]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'tuskcharge'){ for(const f of foes){ add(f); for(const d of [3, 5]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'clawrake'){ for(const f of foes){ add(f); for(const d of [1, 3]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'leafslap'){ for(const f of foes){ add(f); for(const d of [0, 2]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'antlerfork'){ for(const f of foes){ add(f); for(const d of [2, 5]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'tailcross'){ for(const f of foes){ add(f); for(const d of [1, 4]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'hornsweep'){ for(const f of foes){ add(f); for(const d of [0, 1]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'eelcoil'){ for(const f of foes){ add(f); for(const d of [3, 4]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'tonguelash'){ for(const f of foes){ add(f); for(const d of [2, 3]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'beakjab'){ for(const f of foes){ add(f); for(const d of [0, 5]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'ironmaw'){ for(const f of foes){ add(f); for(const d of [1, 2]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'tailwhip'){ for(const f of foes){ add(f); for(const d of [4, 5]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'lidslam'){ for(const f of foes){ add(f); for(const d of [0, 3]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'yetistomp'){ for(const f of foes){ add(f); for(const d of [2, 3, 4]) add({ q: f.q + DIRS[d][0], r: f.r + DIRS[d][1] }); } }
    else if(P.shape === 'clubring'){ for(const f of foes){ add(f); for(const d of [0, 1, 5]) add({ q: f.q + DIRS[d][0], r: f.r + DIRS[d][1] }); } }
    else if(P.shape === 'hurdle'){ for(const f of foes){ add(f); for(const k of [1, 2]) add({ q: f.q + DIRS[0][0] * k, r: f.r + DIRS[0][1] * k }); add({ q: f.q + DIRS[3][0], r: f.r + DIRS[3][1] }); } }
    else if(P.shape === 'nightswoop'){ for(const f of foes){ add(f); for(const d of [2, 4]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'whisker'){ for(const f of foes){ add(f); for(const d of [0, 1, 5]) add({ q: f.q + DIRS[d][0], r: f.r + DIRS[d][1] }); add({ q: f.q + DIRS[0][0] * 2, r: f.r + DIRS[0][1] * 2 }); } }
    else if(P.shape === 'tuskslam'){ for(const f of foes){ add(f); for(const d of [0, 2, 3, 5]) add({ q: f.q + DIRS[d][0], r: f.r + DIRS[d][1] }); } }
    else if(P.shape === 'downroll'){ for(const f of foes){ add(f); for(const d of [4, 5]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'boarcharge'){ for(const f of foes){ add(f); for(const k of [1, 2, 3]) add({ q: f.q + DIRS[3][0] * k, r: f.r + DIRS[3][1] * k }); } }
    else if(P.shape === 'terraceslide'){ for(const f of foes){ add(f); for(const d of [1, 2]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'galeslash'){ for(const f of foes){ add(f); for(const d of [2, 5]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'beatline'){ for(const f of foes){ add(f); for(const dq of [-2, -1, 1, 2]) add({ q: f.q + dq, r: f.r }); } }
    else if(P.shape === 'splashring'){ for(const f of foes){ add(f); for(let d = 0; d < 6; d++) add({ q: f.q + DIRS[d][0] * 2, r: f.r + DIRS[d][1] * 2 }); } }
    else if(P.shape === 'whirl'){ for(const f of foes){ add(f); for(const d of [1, 3, 5]) add({ q: f.q + DIRS[d][0], r: f.r + DIRS[d][1] }); } }
    else if(P.shape === 'crackle'){ for(const f of foes){ add(f); for(const d of [0, 2, 4]) add({ q: f.q + DIRS[d][0] * 2, r: f.r + DIRS[d][1] * 2 }); } }
    else if(P.shape === 'woolstorm'){ for(const f of foes){ add(f); for(const d of [0, 2, 4]) add({ q: f.q + DIRS[d][0], r: f.r + DIRS[d][1] }); } }
    else if(P.shape === 'pounce'){ for(const f of foes){ add(f); for(const d of [1, 4]) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'pincer'){ for(const f of foes){ add(f); for(const d of [1, 2, 4, 5]) add({ q: f.q + DIRS[d][0], r: f.r + DIRS[d][1] }); } }
    else if(P.shape === 'avalanche'){ for(const f of foes){ add(f); add({ q: f.q - 1, r: f.r }); add({ q: f.q + 1, r: f.r }); } }
    else if(P.shape === 'march'){ for(const f of foes){ add(f); const d = dirTo(u, f); if(d >= 0) for(const k of [1, 2]) add({ q: f.q + DIRS[d][0] * k, r: f.r + DIRS[d][1] * k }); } }
    else if(P.shape === 'swarm'){ const hv = [...this.tiles.values()].filter(t => t.hive); const near = foes.filter(f => hv.some(h => dist(h, f) <= 3)); for(const f of (near.length ? near : foes)){ add(f); if(near.length) for(const n of neighbors(f.q, f.r)) add(n); } }
    else if(P.shape === 'sprinkle'){ for(const f of foes){ add(f); for(const [dq, dr] of DIRS) add({ q: f.q + dq * 2, r: f.r + dr * 2 }); } }
    else if(P.shape === 'hoard'){ for(const t of this.tiles.values()) if(t.gold){ add(t); for(const n of neighbors(t.q, t.r)){ const nt = this.tile(n.q, n.r); if(nt && !BLOCK(nt.t)) add(nt); } } if(!out.size) for(const f of foes) add(this.tile(f.q, f.r)); }
    else if(P.shape === 'bags'){ for(const f of foes) add(this.tile(f.q, f.r)); }
    else if(P.shape === 'swing'){ const fs = foes.slice().sort((a, b) => dist(a, u) - dist(b, u)); const f = fs[0]; if(f){ const rt = this.tile(f.q, f.r); for(const t of this.tiles.values()) if(t.ri === rt.ri && dist(t, f) <= 2 && !BLOCK(t.t)) add(t); if(fs[1]) add(this.tile(fs[1].q, fs[1].r)); } }
    else if(P.shape === 'raincloud'){ const fs = foes.slice().sort((a, b) => dist(a, u) - dist(b, u)); const f = fs[0]; if(f){ add(this.tile(f.q, f.r)); for(const n of neighbors(f.q, f.r)){ const t = this.tile(n.q, n.r); if(t && !BLOCK(t.t)) add(t); } if(fs[1]) add(this.tile(fs[1].q, fs[1].r)); } }
    else if(P.shape === 'tentcone'){ const f = foes.slice().sort((a, b) => dist(a, u) - dist(b, u))[0]; if(f){ add(this.tile(f.q, f.r)); const d = Math.max(0, dirTo(u, f)); const A = DIRS[d], C = DIRS[(d + 2) % 6]; for(let k = 1; k <= 2; k++) for(let j = 0; j <= k; j++){ const t = this.tile(f.q + A[0] * k + C[0] * j, f.r + A[1] * k + C[1] * j); if(t && !BLOCK(t.t)) add(t); } const g2 = foes.slice().sort((a, b) => dist(a, u) - dist(b, u))[1]; if(g2) add(this.tile(g2.q, g2.r)); } }
    else if(P.shape === 'notes'){ for(const f of foes.slice().sort((a, b) => dist(a, u) - dist(b, u)).slice(0, 3)){ add(this.tile(f.q, f.r)); const d = dirTo(f, u); if(d >= 0){ const t = this.tile(f.q + DIRS[d][0], f.r + DIRS[d][1]); if(t && !BLOCK(t.t)) add(t); const t2 = this.tile(f.q - DIRS[d][0], f.r - DIRS[d][1]); if(t2 && !BLOCK(t2.t)) add(t2); } } }
    else if(P.shape === 'palm'){ const fs = foes.slice().sort((a, b) => dist(a, u) - dist(b, u)); if(fs[0]){ add(this.tile(fs[0].q, fs[0].r)); for(const n of neighbors(fs[0].q, fs[0].r)){ const t = this.tile(n.q, n.r); if(t && !BLOCK(t.t)) add(t); } } if(fs[1]) add(this.tile(fs[1].q, fs[1].r)); }
    else if(P.shape === 'upstream'){ for(const f of foes.slice().sort((a, b) => dist(a, u) - dist(b, u)).slice(0, 2)){ const t0 = this.tile(f.q, f.r); if(t0) add(t0); for(const d of [1, 2]) for(let k = 1; k <= 1; k++){ const t = this.tile(f.q + DIRS[d][0] * k, f.r + DIRS[d][1] * k); if(t && !BLOCK(t.t)) add(t); } } }
    else if(P.shape === 'starsand'){ for(const f of foes.slice().sort((a, b) => dist(a, u) - dist(b, u)).slice(0, 3)){ const ft = this.tile(f.q, f.r); const d = ft && ft.belt ? ft.beltDir : (ft && ft.row % 2 ? 3 : 0); for(let k = 0; k <= 2; k++){ const t = this.tile(f.q + DIRS[d][0] * k, f.r + DIRS[d][1] * k); if(t && !BLOCK(t.t)) add(t); } } }
    else if(P.shape === 'trench'){ for(const f of foes.slice().sort((a, b) => dist(b, u) - dist(a, u)).slice(0, 2)){ for(const h of line(u, f)){ const t = this.tile(h.q, h.r); if(t && !BLOCK(t.t) && dist(t, u) >= 1) add(t); } const t = this.tile(f.q, f.r); if(t) add(t); } }
    else if(P.shape === 'gnomon'){ for(const f of foes.slice().sort((a, b) => dist(a, u) - dist(b, u)).slice(0, 2)){ const far = { q: f.q + (f.q - u.q) * 3, r: f.r + (f.r - u.r) * 3 }; for(const h of line(f, far)){ const t = this.tile(h.q, h.r); if(t && !BLOCK(t.t) && dist(t, f) <= 3) add(t); } for(const h of neighbors(f.q, f.r)){ const t = this.tile(h.q, h.r); if(t && !BLOCK(t.t)) add(t); } } }
    else if(P.shape === 'lure'){ for(const f of foes.slice().sort((a, b) => dist(a, u) - dist(b, u)).slice(0, 3)){ add(this.tile(f.q, f.r)); for(const h of neighbors(f.q, f.r)){ const t = this.tile(h.q, h.r); if(t && !BLOCK(t.t) && dist(t, u) > dist(f, u)) add(t); } } }
    else if(P.shape === 'reflect'){ for(const f of foes.slice().sort((a, b) => dist(a, u) - dist(b, u)).slice(0, 2)){ const tf = this.tile(f.q, f.r); add(tf); const c = this.lakeMirror(tf); for(const h of [c, ...neighbors(c.q, c.r)]){ const t = this.tile(h.q, h.r); if(t && !BLOCK(t.t)) add(t); } } }
    else if(P.shape === 'ripple'){ const f = foes.slice().sort((a, b) => dist(a, u) - dist(b, u))[0]; if(f) for(const t of this.tiles.values()){ const d = dist(t, f); if(d === 2 || d === 4) add(t); } }
    else if(P.shape === 'comet'){ const f = foes.slice().sort((a, b) => dist(a, u) - dist(b, u))[0]; if(f){ const far = { q: u.q + (f.q - u.q) * 8, r: u.r + (f.r - u.r) * 8 }; for(const h of line(u, far)){ const t = this.tile(h.q, h.r); if(t && dist(t, u) >= 1) add(t); } for(const h of neighbors(f.q, f.r)) add(h); } }
    else if(P.shape === 'curtain'){ const f = foes.slice().sort((a, b) => dist(a, u) - dist(b, u))[0]; if(f){ const tf = this.tile(f.q, f.r); for(const t of this.tiles.values()){ const want = tf.ri + Math.round(Math.sin((t.ci - tf.ci) * 0.9) * 1.2); if((t.ri === want || t.ri === want + 1) && dist(t, u) >= 1) add(t); } } }
    else if(P.shape === 'cross'){ const f = foes.slice().sort((a, b) => dist(a, u) - dist(b, u))[0]; if(f){ add(this.tile(f.q, f.r)); for(const [dq, dr] of [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]]) for(let k = 1; k <= 3; k++){ const t = this.tile(f.q + dq * k, f.r + dr * k); if(t) add(t); } } }
    else if(P.shape === 'sparkle'){ for(const f of foes) if(dist(f, u) <= 3) add(this.tile(f.q, f.r)); }
    else if(P.shape === 'chord'){ for(const f of foes.slice().sort((a, b) => dist(a, u) - dist(b, u)).slice(0, 2)){ const d = dist(f, u); for(const t of this.tiles.values()) if(dist(t, u) === d && dist(t, f) <= 2) add(t); } }
    else if(P.shape === 'scythe'){ const f = foes.slice().sort((a, b) => dist(a, u) - dist(b, u))[0]; if(f){ const d = dirTo(u, f); const ds = [d, d + 5, d + 1].map(x => x % 6); for(const t of this.tiles.values()){ const k = dist(t, u); if(k < 1 || k > 3) continue; if(ds.includes(dirTo(u, t))) add(t); } } }
    else if(P.shape === 'tail'){ const f = foes.slice().sort((a, b) => dist(a, u) - dist(b, u))[0]; if(f){ const d = dirTo(u, f); for(let k = 1; k <= 4; k++){ const D = DIRS[d % 6]; const c = { q: u.q + D[0] * k, r: u.r + D[1] * k }; add(c); if(k >= 2) for(const n of neighbors(c.q, c.r)) if(dist(n, u) === k) add(n); } } }
    else if(P.shape === 'express'){ const cnt = {}; for(const f of foes){ const t = this.tile(f.q, f.r); if(t) cnt[t.ri] = (cnt[t.ri] || 0) + 1; } const row = +Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0]; for(const t of this.tiles.values()) if(t.ri === row) add({ q: t.q, r: t.r }); }
    else if(P.shape === 'fan'){ const f = foes.slice().sort((a, b) => dist(b, u) - dist(a, u))[0]; if(f){ const d = dirTo(u, f); for(const dd of [d + 5, d, d + 1]){ const D = DIRS[dd % 6]; for(let k = 1; k <= 6; k++) add({ q: u.q + D[0] * k, r: u.r + D[1] * k }); } } }
    else if(P.shape === 'petals'){ const tg = foes.slice().sort((a, b) => dist(b, u) - dist(a, u)).slice(0, 2); for(const f of tg) for(const t of this.tiles.values()) if(dist(t, f) === 2 || (dist(t, f) === 0)) add(t); }
    else if(P.shape === 'anvils'){ const an = [...this.tiles.values()].filter(t => t.anvil && foes.some(f => dist(f, t) <= 2)); for(const t of an){ add(t); for(const h of neighbors(t.q, t.r)) add(h); } if(!an.length){ const f = foes.slice().sort((a, b) => dist(a, u) - dist(b, u))[0]; if(f) for(const h of area(f, 1)) add(h); } }
    else if(P.shape === 'palette'){ const cnt = {}; for(const f of foes) if(f.paint) cnt[f.paint] = (cnt[f.paint] || 0) + 1; const c = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] || ['r', 'y', 'b'][(this.round || 0) % 3]; for(const t of this.tiles.values()) if(t.paint === c && dist(t, u) >= 1) add(t); for(const f of foes) if(f.paint === c) for(const h of area(f, 1)) add(h); }
    else if(P.shape === 'bolt'){ const tg = foes.slice().sort((a, b) => dist(b, u) - dist(a, u)); for(const f of tg.slice(0, 2)){ const L = line(u, f); const d = dirTo(u, f); L.forEach((h, i) => { if(i === 0) return; add(h); if(i % 2 === 1){ const dd = DIRS[(d + (i % 4 === 1 ? 1 : 5)) % 6]; add({ q: h.q + dd[0], r: h.r + dd[1] }); } }); } }
    else if(P.shape === 'crescent'){ if(foes.length){ const c = foes.reduce((a, f) => ({ q: a.q + f.q / foes.length, r: a.r + f.r / foes.length }), { q: 0, r: 0 }); const cq = Math.round(c.q), cr = Math.round(c.r); const bp = { x: u.q + u.r / 2 - (cq + cr / 2), y: u.r - cr }; for(const t of this.tiles.values()){ const d = dist(t, { q: cq, r: cr }); if(d < 1 || d > 2) continue; const vx = t.q + t.r / 2 - (cq + cr / 2), vy = t.r - cr; if(vx * bp.x + vy * bp.y * 0.75 <= 0.1) add(t); } add({ q: cq, r: cr }); } }
    else if(P.shape === 'spokes'){ const d0 = (u.sigN = (u.sigN || 0) + 1) % 2; for(const d of [d0, d0 + 2, d0 + 4]){ let q = u.q, r = u.r; for(let k = 0; k < 7; k++){ q += DIRS[d][0]; r += DIRS[d][1]; add({ q, r }); for(const h of neighbors(q, r)) if(k % 3 === 2 && dist(h, u) > 1) add(h); } } }
    else if(P.shape === 'chapters'){ const k = (u.sigN = (u.sigN || 0) + 1) % 3; for(const t of this.tiles.values()) if(((t.ci + t.ri) % 3 + 3) % 3 === k && dist(t, u) >= 2) add(t); }
    else if(P.shape === 'sunrise'){ const cnt = {}; for(const f of foes){ const t = this.tile(f.q, f.r); cnt[t.ci] = (cnt[t.ci] || 0) + 1; } const cols = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 2).map(Number); for(const t of this.tiles.values()) if(cols.includes(t.ci) && dist(t, u) >= 1) add(t); }
    else if(P.shape === 'crown'){ for(const f of foes.slice().sort((a, b) => dist(a, u) - dist(b, u)).slice(0, 3)){ add(f); for(const h of area(f, 2)) if(dist(h, f) === 2) add(h); } }
    else if(P.shape === 'mirror'){ for(const f of foes){ const m = this.mirrorOf(f); add(f); if(m) for(const h of area(m, 1)) add(h); } }
    else if(P.shape === 'chain'){ for(const f of foes){ if(dist(f, u) > 9) continue; const far = { q: u.q + Math.round((f.q - u.q) * 1.3), r: u.r + Math.round((f.r - u.r) * 1.3) }; for(const h of line(u, far)) if(dist(h, u) >= 1) add(h); } }
    else if(P.shape === 'clock'){ const k = (u.sigN = (u.sigN || 0) + 1); for(const d of [k % 6, (k + 2) % 6, (k + 4) % 6]) for(let n = 1; n <= 7; n++){ const h = { q: u.q + DIRS[d][0] * n, r: u.r + DIRS[d][1] * n }; add(h); if(n >= 2){ const d2 = (d + 1) % 6; add({ q: h.q + DIRS[d2][0], r: h.r + DIRS[d2][1] }); } } }
    else if(P.shape === 'gale'){ const tg = foes.slice().sort((a, b) => dist(a, u) - dist(b, u)).slice(0, 3); for(const f of tg){ const far = { q: u.q + (f.q - u.q) * 4, r: u.r + (f.r - u.r) * 4 }; for(const h of line(u, far)){ if(dist(h, u) >= 1 && dist(h, u) <= 8) add(h); } } }
    else if(P.shape === 'star'){ for(let d = 0; d < 6; d++) for(let k = 1; k <= 5; k++) add({ q: u.q + DIRS[d][0] * k, r: u.r + DIRS[d][1] * k }); }
    else { // 'pits': 아군이 많이 모인 곳 3군데에 반경 1
      const cand = foes.map(f => ({ f, n: foes.filter(g => dist(f, g) <= 1).length })).sort((a, b) => b.n - a.n).slice(0, 3);
      for(const c of cand) for(const h of area(c.f, 1)) add(h);
    }
    return [...out.values()];
  }
  teleSet(u){
    const P = u.data.phase; const hexes = this.sigHexes(u);
    if(!hexes.length){ u.sigCd = 1; return; }
    u.tele = { hexes }; this.tele = u.tele;
    const ends = P.shape === 'chain' ? this.units.filter(x => x.alive && x.side !== u.side && dist(x, u) <= 9).map(f => ({ q: u.q + Math.round((f.q - u.q) * 1.3), r: u.r + Math.round((f.r - u.r) * 1.3) })) : null;
    this.emit({ t: 'tele', uid: u.uid, hexes, name: P.sig, color: P.color || 0xff3b30, ends });
  }
  teleHit(u){
    const P = u.data.phase; const T = u.tele; u.tele = null; this.tele = null; u.sigCd = P.every || 3;
    this.emit({ t: 'teleHit', uid: u.uid, hexes: T.hexes, name: P.sig, color: P.color || 0xff3b30 });
    let n = 0;
    for(const h of T.hexes){ const v = this.unitAt(h.q, h.r); if(!v || v.side === u.side) continue;
      const amt = Math.max(1, Math.round((P.pow + u.atk * 0.9) * (v.st.guard ? 0.6 : 1) - v.def)); this.damage(v, amt, [P.sig], u); n++;
      if(v.alive && P.status) for(const k in P.status) this.setSt(v, k, P.status[k]);
      if(v.alive && P.push) this.push(v, dirTo(u, v), P.push, u, true);
      if(v.alive && P.pull){ const n = Math.min(P.pull, dist(u, v) - 1); if(n > 0) this.push(v, dirTo(v, u), n, u, true); } }
    if(P.surf) for(const h of T.hexes){ const t = this.tile(h.q, h.r); if(t && t.t !== 'shallow' && t.t !== 'deep' && !this.unitAt(h.q, h.r)) { t.t = P.surf; this.emit({ t: 'retile', q: h.q, r: h.r, tt: P.surf }); } }
    if(!n) this.stat.dodge = (this.stat.dodge || 0) + 1;
    this.checkEnd();
  }
  inTele(q, r){ return !!(this.tele && this.tele.hexes.some(h => h.q === q && h.r === r)); }

  /* ---------- 피해·상태 ---------- */
  damage(v, amt, tags, src){
    if(!v.alive) return;
    if(src && src.side !== v.side && amt > 0){ const mt = this.tile(v.q, v.r); if(mt && mt.mirage > 0){ mt.mirage = -3; if(v.side === 'ally') this.stat.mirageDodge = (this.stat.mirageDodge || 0) + 1; this.emit({ t: 'text', uid: v.uid, txt: '🌫️ 신기루!', color: '#FFF0A0' }); this.emitMirages([{ q: v.q, r: v.r }]); return; } }
    if(src && src.side !== v.side && amt > 0 && !(tags || []).includes('메아리')){ const et = this.tile(v.q, v.r); if((this.map.cave && et && et.echo) || v.st.echo){ const k = src.side === 'ally' ? 0.5 * (this.echoX || 1) : 0.4; (this.echoQ || (this.echoQ = [])).push({ uid: v.uid, amt: Math.max(1, Math.round(amt * k)), ally: src.side === 'ally' }); } }
    if(v.st.frozen){ delete v.st.frozen; }
    v.hp = Math.max(0, v.hp - amt);
    this.emit({ t: 'dmg', uid: v.uid, amt, tags: tags || [], hp: v.hp, src: src ? src.uid : null });
    if(v.boss && v.hp > 0 && !v.phase2 && v.hp <= v.maxhp / 2 && v.data.phase) this.phase(v);
    if(v.hp <= 0){
      v.alive = false; this.emit({ t: 'die', uid: v.uid });
      if(tags && tags.some(x => /폭발/.test(x)) && v.side === 'enemy') this.boomKills++;
    }
    if(src && src.side !== v.side && amt > 0 && v.alive){ const ct = this.tile(v.q, v.r); if(ct && ct.thin > 0) this.crackAt(v); }
  }
  heal(v, n){ const before = v.hp; v.hp = Math.min(v.maxhp, v.hp + n); if(v.hp > before) this.emit({ t: 'heal', uid: v.uid, amt: v.hp - before, hp: v.hp }); }
  setSt(v, k, n){ if(k === 'burn' && v.noBurn) return; v.st[k] = Math.max(v.st[k] || 0, n); this.emit({ t: 'status', uid: v.uid, add: k }); }
  applyUnit(v, el, src, quiet, s){
    if(!v.alive) return;
    if(el === 'fire'){
      if(v.st.frozen){ delete v.st.frozen; this.emit({ t: 'text', uid: v.uid, txt: '녹음', color: '#7FD3FF' }); }
      if(v.st.oiled){ delete v.st.oiled; this.explode(v.q, v.r, src, 12); return; }
      if(v.st.wet){ delete v.st.wet; this.emit({ t: 'text', uid: v.uid, txt: '증발', color: '#C7D2DC' }); this.emit({ t: 'status', uid: v.uid }); return; }
      this.setSt(v, 'burn', 2 + (src && src.side === 'ally' && this.crests.moon ? 1 : 0));
    }
    if(el === 'water'){ if(v.st.burn){ delete v.st.burn; } this.setSt(v, 'wet', 2 + (src && src.side === 'ally' && this.crests.moon ? 1 : 0)); }
    if(el === 'frost'){
      if(v.st.wet){ delete v.st.wet; this.setSt(v, 'frozen', 1); this.emit({ t: 'text', uid: v.uid, txt: '얼어붙음!', color: '#7FD3FF' }); if(v.side === 'enemy') this.stat.freeze++; }
      else this.setSt(v, 'slow', 2);
      if(v.st.burn){ delete v.st.burn; this.emit({ t: 'status', uid: v.uid }); }
    }
    if(el === 'bolt'){
      const tb = this.tile(v.q, v.r);
      if(v.st.wet || (tb && tb.surf === 'water')){ delete v.st.wet; this.setSt(v, 'stun', 1); }
      // 젖은 적을 따라 튀기
      if(s && s.id === 'chain'){
        const hit = new Set([v.uid]); let cur = v;
        for(let i = 0; i < 3; i++){
          const nx = this.units.find(x => x.alive && x.side === v.side && !hit.has(x.uid) && dist(x, cur) <= 2 && (x.st.wet || this.tile(x.q, x.r).surf === 'water'));
          if(!nx) break; hit.add(nx.uid);
          this.emit({ t: 'proj', from: { q: cur.q, r: cur.r }, to: { q: nx.q, r: nx.r }, kind: 'bolt' });
          const c = this.calc(src, nx, s); this.damage(nx, c.amt, [...c.tags, '연쇄'], src);
          if(nx.alive){ delete nx.st.wet; this.setSt(nx, 'stun', 1); }
          cur = nx;
        }
      }
    }
    if(el === 'oil') this.setSt(v, 'oiled', 3);
  }
  setSurf(t, surf, T){
    if(!t || BLOCK(t.t) && surf !== null) { if(!(t && t.t === 'deep' && surf === 'ice')) return; }
    t.surf = surf; t.surfT = T; this.emit({ t: 'surf', q: t.q, r: t.r, surf });
  }
  applyHex(q, r, el, src){
    const t = this.tile(q, r); if(!t) return;
    if(el === 'fire'){
      if(t.barrel){ t.barrel = false; this.emit({ t: 'barrel', q, r }); this.explode(q, r, src, 14); return; }
      if(t.surf === 'oil'){ this.explode(q, r, src, 10); return; }
      if(t.surf === 'water'){ if(t.t !== 'shallow') this.setSurf(t, null, 0); this.emit({ t: 'steam', q, r }); return; }
      if(t.surf === 'ice'){ this.setSurf(t, t.t === 'shallow' ? 'water' : 'water', t.t === 'shallow' ? 999 : 3); return; }
      if(t.t === 'forest'){ this.setSurf(t, 'fire', 3); return; }
      if(!BLOCK(t.t)) this.setSurf(t, 'fire', 2);
    }
    if(el === 'water'){
      if(t.surf === 'fire'){ this.setSurf(t, null, 0); this.emit({ t: 'steam', q, r }); return; }
      if(t.surf !== 'ice' && !BLOCK(t.t)) this.setSurf(t, 'water', t.t === 'shallow' ? 999 : 4);
    }
    if(el === 'frost'){ if(t.surf === 'water') this.setSurf(t, 'ice', 4); else if(t.surf === 'fire') this.setSurf(t, null, 0); }
    if(el === 'oil'){ if(t.surf === 'fire'){ this.explode(q, r, src, 10); return; } if(!BLOCK(t.t) && t.t !== 'shallow') this.setSurf(t, 'oil', 99); }
    if(el === 'bolt' && t.surf === 'water') this.shock(q, r, src);
    if(el === 'quake' && t.surf === 'ice'){ this.setSurf(t, t.t === 'shallow' ? 'water' : null, t.t === 'shallow' ? 999 : 0); const v = this.unitAt(q, r); if(v && v.side !== (src && src.side)) this.damage(v, 4, ['얼음 파편'], src); }
  }
  shock(q, r, src){
    const seen = new Set([key(q, r)]); const qu = [{ q, r }]; const hexes = [];
    while(qu.length){ const h = qu.shift(); hexes.push(h); for(const nb of neighbors(h.q, h.r)){ const k = key(nb.q, nb.r); const t = this.tile(nb.q, nb.r); if(seen.has(k) || !t || t.surf !== 'water') continue; seen.add(k); qu.push(nb); } }
    this.emit({ t: 'shock', hexes });
    for(const h of hexes){ const v = this.unitAt(h.q, h.r); if(v && v.alive && v.side !== src.side){ this.damage(v, src.side === 'ally' && this.duos.steam ? 9 : 5, ['물 감전'], src); this.stat.shock++; if(v.alive) this.setSt(v, 'stun', 1); } }
  }
  explode(q, r, src, power){
    const qu = [{ q, r, p: power }]; const done = new Set();
    while(qu.length){
      const c = qu.shift(); const k = key(c.q, c.r); if(done.has(k)) continue; done.add(k);
      this.emit({ t: 'explode', q: c.q, r: c.r });
      const ct = this.tile(c.q, c.r); if(ct){ ct.surf = null; this.setSurf(ct, 'fire', 2); }
      for(const h of area(c, 1)){
        const t = this.tile(h.q, h.r); if(!t) continue;
        const v = this.unitAt(h.q, h.r);
        if(v && v.alive){ this.damage(v, Math.round(c.p * (src && src.side === 'ally' && this.duos.oilfire ? 1.3 : 1)), ['폭발'], src); if(v.alive){ if(v.st.oiled){ delete v.st.oiled; qu.push({ q: v.q, r: v.r, p: 12 }); } else this.setSt(v, 'burn', 2); } }
        if(t.barrel){ t.barrel = false; this.emit({ t: 'barrel', q: h.q, r: h.r }); qu.push({ q: h.q, r: h.r, p: 14 }); }
        else if(t.surf === 'oil' && !done.has(key(h.q, h.r))) qu.push({ q: h.q, r: h.r, p: 10 });
      }
    }
  }
  push(v, d, n, src, storm){
    if(src && src.side === 'ally' && this.duos.phalanx && !storm) n++;
    const path = []; let collided = null; let stuck = false;
    for(let i = 0; i < n; i++){
      const nq = v.q + DIRS[d][0], nr = v.r + DIRS[d][1]; const t = this.tile(nq, nr);
      const o = t && this.unitAt(nq, nr);
      if(!t || BLOCK(t.t) || o || t.barrel || t.wall){
        collided = { o, barrel: t && t.barrel, q: nq, r: nr, deep: t && t.t === 'deep', wall: t && t.wall, fall: !o && (t ? t.t === 'void' : !!this.map.sky) };
        break;
      }
      v.q = nq; v.r = nr; path.push({ q: nq, r: nr });
      if(t.t === 'quick'){ stuck = true; break; }
      if(t.surf === 'ice' && i === n - 1) n++; // 얼음 위에선 한 칸 더 미끄러져요
      if(n > 6) break;
    }
    this.emit({ t: 'push', uid: v.uid, path, d }); if(v.side === 'enemy' && !storm) this.stat.push++;
    if(stuck && v.alive){ this.setSt(v, 'stun', 1); this.emit({ t: 'text', uid: v.uid, txt: '모래에 빠짐!', color: '#C8A060' }); }
    if(collided){
      if(collided.deep){ this.emit({ t: 'splash', uid: v.uid, q: collided.q, r: collided.r }); this.damage(v, this.seaDmg(src), ['물에 빠짐'], src); if(v.side === 'enemy') this.stat.drown = (this.stat.drown || 0) + 1; }
      else if(collided.fall){ this.fall(v, src, d); }
      else { const cd = (src && src.side === 'ally' && this.duos.shieldaxe ? 10 : 6) + (collided.wall && src && src.side === 'ally' && this.duos.twowalls ? 6 : 0) + (src && src.side === 'ally' && this.duos.sandfist ? 4 : 0) + (src && src.side === 'ally' && this.duos.gravity && v.pulled ? 5 : 0); const pul = v.pulled || (collided.o && collided.o.pulled); this.damage(v, cd, ['충돌'], src); if(collided.o) this.damage(collided.o, cd, ['충돌'], src); if(pul && src && src.side === 'ally' && (!v.alive || (collided.o && !collided.o.alive))) this.stat.gravKill = (this.stat.gravKill || 0) + 1; if(collided.barrel){ const t = this.tile(collided.q, collided.r); t.barrel = false; this.emit({ t: 'barrel', q: collided.q, r: collided.r }); this.explode(collided.q, collided.r, src, 14); }
        if(collided.wall){ const t = this.tile(collided.q, collided.r); t.wall = 0; this.emit({ t: 'wall', q: collided.q, r: collided.r, on: false, shatter: true }); if(v.alive){ delete v.st.wet; this.setSt(v, 'frozen', 1); this.emit({ t: 'text', uid: v.uid, txt: '얼음벽에 얼어붙음!', color: '#7FD3FF' }); } if(v.side === 'enemy'){ this.stat.wallHit = (this.stat.wallHit || 0) + 1; this.stat.freeze++; } } }
    }
    if(v.alive && path.length) this.enter(v, false);
  }
  // 별빛 칸: 들어서거나 그 위에서 차례를 시작하면 이번 차례 피해 +30%
  starList(){ return [...this.tiles.values()].filter(t => t.star).map(t => ({ q: t.q, r: t.r })); }
  starTouch(u){ this.lampTouch(u); this.stallTouch(u); this.anvilTouch(u); this.paintTouch(u); this.timeTouch(u); this.pageTouch(u); this.dreamTouch(u); if(u.alive && u.side === 'ally' && !u.st.starlit && this.dawnAt(u.q, u.r)){ this.setSt(u, 'starlit', 1); this.emit({ t: 'text', uid: u.uid, txt: '새벽빛 ☀️', color: '#FFD27A' }); return; } if(u.alive && !u.st.starlit && this.beamLit && this.beamLit.has(key(u.q, u.r)) && u.side === 'ally'){ this.setSt(u, 'starlit', 1); this.emit({ t: 'text', uid: u.uid, txt: '등대 별빛 ✨', color: '#FFE08A' }); return; } if(u.alive && !u.st.lit && this.litAt(u.q, u.r)){ this.setSt(u, 'lit', 1); this.emit({ t: 'text', uid: u.uid, txt: '수정빛 💎', color: '#B8A0FF' }); } const t = this.tile(u.q, u.r); if(!t || !t.star || !u.alive || u.st.starlit) return; this.setSt(u, 'starlit', 1); this.emit({ t: 'text', uid: u.uid, txt: '별빛 ✨', color: '#B9A6FF' }); }
  // 별자리 이동: 3라운드마다 별빛 칸이 2~3칸 떨어진 빈 칸으로 옮겨 가요
  starShift(){
    const from = this.starList(); if(!from.length) return;
    const to = [];
    for(const f of from){ const t0 = this.tile(f.q, f.r); t0.star = false;
      const cand = [...this.tiles.values()].filter(t => !BLOCK(t.t) && !t.star && !t.barrel && t.t !== 'shallow' && dist(t, f) >= 2 && dist(t, f) <= 3 && !to.some(x => x.q === t.q && x.r === t.r));
      const pick = cand.length ? cand[Math.floor(this.rand() * cand.length)] : t0; pick.star = true; to.push({ q: pick.q, r: pick.r }); }
    this.stat.shift++;
    this.emit({ t: 'stars', list: this.starList(), shift: true, moves: from.map((f, i) => ({ from: f, to: to[i] })) });
  }
  // 분화구: 3라운드마다 달아오르고(예고) 다음 라운드에 둘레 1칸으로 용암을 뿜어요
  ventList(){ return [...this.tiles.values()].filter(t => t.vent).map(t => ({ q: t.q, r: t.r })); }
  ventHexes(){ const out = new Map(); for(const v of this.ventList()) for(const h of neighbors(v.q, v.r)){ const t = this.tile(h.q, h.r); if(t && !BLOCK(t.t)) out.set(key(h.q, h.r), { q: h.q, r: h.r }); } return [...out.values()]; }
  rumble(){ this.hot = new Set(this.ventHexes().map(h => key(h.q, h.r))); this.emit({ t: 'rumble', vents: this.ventList(), hexes: this.ventHexes() }); }
  // 눈보라: 3라운드마다 두 줄에 예고(파란 줄) → 다음 라운드에 몰아쳐요
  snowRows(){ const rows = [...new Set([...this.tiles.values()].map(t => t.row))].sort((a, b) => a - b); const pairs = []; for(let i = 0; i < rows.length - 1; i++) pairs.push([rows[i], rows[i + 1]]);
    // 아군이 가장 많이 선 두 줄을 노리되, 가끔은 무작위로
    const al = this.allies(); const score = p => al.filter(a => p.includes(this.tile(a.q, a.r).row)).length + this.rand() * 1.5;
    return pairs.sort((a, b) => score(b) - score(a))[0] || []; }
  snowHexes(){ return [...this.tiles.values()].filter(t => this.snowBand && this.snowBand.includes(t.row) && !BLOCK(t.t)).map(t => ({ q: t.q, r: t.r })); }
  snowWarn(){ this.snowBand = this.snowRows(); const hexes = this.snowHexes(); this.snow = new Set(hexes.map(h => key(h.q, h.r))); this.emit({ t: 'snowWarn', hexes, rows: this.snowBand }); }
  snowHit(){
    if(!this.snowBand) return; const hexes = this.snowHexes(); this.snow = null; this.snowBand = null; this.stat.snow = (this.stat.snow || 0) + 1;
    this.emit({ t: 'snowHit', hexes });
    for(const h of hexes){ const v = this.unitAt(h.q, h.r);
      if(v && v.alive && !v.noSnow){ this.damage(v, 6, ['눈보라'], null); if(v.alive) this.applyUnit(v, 'frost', null); if(v.side === 'enemy') this.stat.snowHit = (this.stat.snowHit || 0) + 1; }
      this.applyHex(h.q, h.r, 'frost', null); }
    this.checkEnd();
  }
  wallTick(){ let df = false; for(const t of this.tiles.values()) if(t.fruit < 0 && ++t.fruit === 0){ t.fruit = 1; df = true; } if(df) this.emitFruits({ regrow: true }); let dw = false; for(const t of this.tiles.values()) if(t.dream < 0 && ++t.dream === 0){ t.dream = 1; dw = true; } if(dw) this.emit({ t: 'dreams', list: this.dreamList(), rest: true });
    for(const t of this.tiles.values()){ if(t.wall > 0 && --t.wall <= 0){ t.wall = 0; this.emit({ t: 'wall', q: t.q, r: t.r, on: false }); } if(t.flag > 0 && --t.flag <= 0){ t.flag = 0; this.emit({ t: 'flags', list: this.flagList() }); } if(t.crystal > 0 && t.crystal < 99 && --t.crystal <= 0){ t.crystal = 0; this.emit({ t: 'crystals', list: this.crystalList(), gone: [{ q: t.q, r: t.r }] }); } } }
  // 빛 수정: 곁(1칸)은 수정빛(피해 +25%), 2칸 넘게 떨어진 곳은 어둠 → 3라운드마다 어둠에 종유석이 떨어져요
  crystalList(){ return [...this.tiles.values()].filter(t => t.crystal > 0).map(t => ({ q: t.q, r: t.r })); }
  litAt(q, r){ return this.crystalList().some(c => dist(c, { q, r }) <= 1); }
  darkAt(q, r){ return !this.crystalList().some(c => dist(c, { q, r }) <= 2); }
  dripWarn(){ const out = new Map(); const add = h => { const t = this.tile(h.q, h.r); if(t && this.passable(h.q, h.r) && this.darkAt(h.q, h.r)) out.set(key(h.q, h.r), { q: h.q, r: h.r }); };
    for(const a of this.allies()){ add(a); const nb = neighbors(a.q, a.r); add(nb[Math.floor(this.rand() * nb.length)]); }
    const dark = [...this.tiles.values()].filter(t => this.passable(t.q, t.r) && this.darkAt(t.q, t.r)); for(let i = 0; i < 4 && dark.length; i++) add(dark[Math.floor(this.rand() * dark.length)]);
    this.drips = [...out.values()].slice(0, 9); this.drip = new Set(this.drips.map(h => key(h.q, h.r))); this.emit({ t: 'dripWarn', hexes: this.drips }); }
  dripHit(){ if(!this.drips) return; const hexes = this.drips; this.drips = null; this.drip = null; this.emit({ t: 'dripHit', hexes });
    for(const h of hexes){ const v = this.unitAt(h.q, h.r); if(v && v.alive){ this.damage(v, 8, ['종유석'], null); if(v.alive) this.setSt(v, 'stun', 1); if(v.side === 'enemy') this.stat.dripHit = (this.stat.dripHit || 0) + 1; } }
    this.checkEnd(); }
  wallList(){ return [...this.tiles.values()].filter(t => t.wall > 0).map(t => ({ q: t.q, r: t.r })); }
  erupt(){
    this.hot = null; const hexes = this.ventHexes(); this.emit({ t: 'erupt', vents: this.ventList() }); this.stat.erupt++;
    for(const h of hexes){ const v = this.unitAt(h.q, h.r); if(v && v.alive){ this.damage(v, 7, ['분화'], null); if(v.alive) this.setSt(v, 'burn', 2); if(v.side === 'enemy') this.stat.eruptHit++; } this.applyHex(h.q, h.r, 'fire', null); }
    this.checkEnd();
  }
  // 시간의 사막: 빠른 시간 칸(가속)·느린 시간 칸(둔화), 3라운드마다 모래시계가 뒤집혀 서로 바뀌어요
  timeTouch(u){ const t = this.tile(u.q, u.r); if(!t || !t.time || !u.alive) return;
    if(t.time > 0 && !u.st.haste){ this.setSt(u, 'haste', 2); this.emit({ t: 'text', uid: u.uid, txt: '빠른 시간 ⏩', color: '#F0B840' }); if(u.side === 'ally') this.stat.timeFast = (this.stat.timeFast || 0) + 1; }
    else if(t.time < 0 && !u.noSlowT && !u.st.slow){ this.setSt(u, 'slow', 2); this.emit({ t: 'text', uid: u.uid, txt: '느린 시간 ⏪', color: '#7A8AB8' }); if(u.side === 'enemy') this.stat.timeSlow = (this.stat.timeSlow || 0) + 1; } }
  timeList(){ return [...this.tiles.values()].filter(t => t.time).map(t => ({ q: t.q, r: t.r, v: t.time })); }
  timeFlip(by){ for(const t of this.tiles.values()) if(t.time) t.time = -t.time; this.stat.timeFlip = (this.stat.timeFlip || 0) + 1; this.emit({ t: 'times', list: this.timeList(), flip: true, by: !!by }); for(const u of this.units) if(u.alive){ delete u.st.haste; delete u.st.slow; this.timeTouch(u); } }
  // 거울 숲: 거울 칸(|) 위에선 원거리 공격이 반사(절반), 2라운드마다 거울 칸 위 모두가 판 반대편(좌우 대칭) 자리로 옮겨져요 — 적은 기절, 아군은 (리더 효과로) 수호
  bookList(){ return [...this.tiles.values()].filter(t => t.book > 0).map(t => ({ q: t.q, r: t.r })); }
  pageTouch(u){ const t = this.tile(u.q, u.r); if(!t || !t.book || !u.alive) return; t.book = 0;
    if(u.side === 'ally'){ const x = this.pageX || 1; u.gauge += 200 * x; for(const k in u.cds) if(u.cds[k] > 0) u.cds[k] = Math.max(0, u.cds[k] - x); this.heal(u, 5 * x); this.stat.pages = (this.stat.pages || 0) + 1; if(this.duos.dawnread) this.setSt(u, 'starlit', 1); this.emit({ t: 'text', uid: u.uid, txt: '주문 페이지 📖 대기 −' + x, color: '#9FD8FF' }); }
    else { this.setSt(u, 'guard', 2); this.heal(u, 10); u.gauge += 300; this.emit({ t: 'text', uid: u.uid, txt: '페이지를 빼앗김', color: '#C8B8A0' }); }
    this.emit({ t: 'books', list: this.bookList(), took: { q: t.q, r: t.r, side: u.side } }); }
  bookShuffle(){ const n = Math.max(2, this.bookN || 0); const old = this.bookList(); for(const t of this.tiles.values()) t.book = 0;
    const free = [...this.tiles.values()].filter(t => t.t === 'grass' && this.passable(t.q, t.r) && !this.unitAt(t.q, t.r) && !t.mirror);
    const born = []; for(let i = 0; i < n && free.length; i++){ const k = Math.floor(this.rand() * free.length); const t = free.splice(k, 1)[0]; t.book = 1; born.push({ q: t.q, r: t.r }); }
    this.stat.shuffle = (this.stat.shuffle || 0) + 1; this.emit({ t: 'books', list: this.bookList(), born, old, shuffle: true }); }
  dawnAt(q, r){ if(!this.map.dawn) return false; const t = this.tile(q, r); return !!t && t.ci >= this.dawnC; }
  dawnStep(force){ const was = this.dawnC; this.dawnC = force ? 0 : Math.max(0, this.dawnC - 2); const lit = [], veil = [];
    for(const u of this.units){ if(!u.alive) continue; const on = this.dawnAt(u.q, u.r);
      if(u.side === 'ally' && on){ this.setSt(u, 'starlit', 1); lit.push(u.uid); this.stat.dawnLit = (this.stat.dawnLit || 0) + 1; if(this.duos.firstlight) this.heal(u, 4); }
      else if(u.side === 'enemy' && !on && !this.noVeil && !u.boss){ this.setSt(u, 'guard', 1); veil.push(u.uid); } }
    this.emit({ t: 'dawn', col: this.dawnC, from: was, w: this.mirW, lit, veil, force: !!force }); }
  thronePillars(){ return [...this.tiles.values()].filter(t => t.throne || t.flag > 0).map(t => ({ q: t.q, r: t.r, flag: t.flag > 0 })); }
  flagList(){ return [...this.tiles.values()].filter(t => t.flag > 0).map(t => ({ q: t.q, r: t.r, n: t.flag })); }
  throneList(){ return [...this.tiles.values()].filter(t => t.throne).map(t => ({ q: t.q, r: t.r })); }
  shelterAt(q, r){ return this.thronePillars().some(c => dist(c, { q, r }) <= 1); }
  emberWarn(){ const out = new Map(); const add = h => { if(!h) return; const t = this.tile(h.q, h.r); if(t && this.passable(h.q, h.r) && !this.shelterAt(h.q, h.r)) out.set(key(h.q, h.r), { q: h.q, r: h.r }); };
    for(const a of this.allies()){ add(a); const nb = neighbors(a.q, a.r); add(nb[Math.floor(this.rand() * nb.length)]); }
    const foes = this.units.filter(x => x.alive && x.side === 'enemy' && !x.boss); for(let i = 0; i < 2 && foes.length; i++) add(foes[Math.floor(this.rand() * foes.length)]);
    const open = [...this.tiles.values()].filter(t => this.passable(t.q, t.r) && !this.shelterAt(t.q, t.r)); for(let i = 0; i < 3 && open.length; i++) add(open[Math.floor(this.rand() * open.length)]);
    this.embers = [...out.values()].slice(0, 10); this.ember = new Set(this.embers.map(h => key(h.q, h.r))); this.emit({ t: 'emberWarn', hexes: this.embers }); }
  emberDmg(v){ return 8 + (v.side === 'enemy' && this.duos.ashmarch ? 6 : 0); }
  emberHit(){ if(!this.embers) return; const hexes = this.embers; this.embers = null; this.ember = null; this.emit({ t: 'emberHit', hexes });
    for(const a of this.allies()) if(a.alive && this.shelterAt(a.q, a.r)) this.stat.shelter = (this.stat.shelter || 0) + 1;
    for(const h of hexes){ const v = this.unitAt(h.q, h.r); if(v && v.alive){ if(this.shelterAt(v.q, v.r)) continue; if(v.noEmber){ this.emit({ t: 'text', uid: v.uid, txt: '깃발 아래 무사!', color: '#FFB070' }); continue; } this.damage(v, this.emberDmg(v), ['불씨 비'], null); if(v.alive && !v.noBurn) this.setSt(v, 'burn', 2); if(v.side === 'enemy') this.stat.emberHit = (this.stat.emberHit || 0) + 1; }
      else { const t = this.tile(h.q, h.r); if(t && t.t !== 'shallow' && t.t !== 'deep' && this.rand() < 0.5){ t.surf = 'fire'; t.surfT = 2; this.emit({ t: 'surf', q: t.q, r: t.r, surf: 'fire' }); } } }
    this.checkEnd(); }
  mirrorList(){ return [...this.tiles.values()].filter(t => t.mirror).map(t => ({ q: t.q, r: t.r })); }
  mirrorOf(h){ const t = this.tile(h.q, h.r); if(!t) return null; const ci = this.mirW - 1 - t.ci; const m = offsetToAxial(ci, t.ri); return this.tile(m.q, m.r) ? m : null; }
  mirrorWarn(){ const pairs = []; for(const u of this.units){ if(!u.alive) continue; const t = this.tile(u.q, u.r); if(!t || !t.mirror) continue; const m = this.mirrorOf(u); if(m) pairs.push({ uid: u.uid, from: { q: u.q, r: u.r }, to: m }); }
    this.mirAt = true; this.emit({ t: 'mirrorWarn', pairs, list: this.mirrorList() }); }
  mirrorFlip(){ this.mirAt = null; const moves = [];
    const movers = this.units.filter(u => u.alive && (this.tile(u.q, u.r) || {}).mirror);
    const taken = new Set(this.units.filter(u => u.alive && !movers.includes(u)).map(u => key(u.q, u.r)));
    for(const u of movers){ const m = this.mirrorOf(u); if(!m) continue; const k = key(m.q, m.r); if(taken.has(k) || !this.passable(m.q, m.r)) continue; taken.add(k); moves.push({ u, from: { q: u.q, r: u.r }, to: m }); }
    for(const mv of moves){ mv.u.q = mv.to.q; mv.u.r = mv.to.r; }
    this.emit({ t: 'mirrorFlip', moves: moves.map(mv => ({ uid: mv.u.uid, from: mv.from, to: mv.to })) });
    for(const { u } of moves){ this.stat.mirrorMove = (this.stat.mirrorMove || 0) + 1; if(u.side === 'enemy' && !u.boss){ this.setSt(u, 'stun', 1); this.emit({ t: 'text', uid: u.uid, txt: '거울에 갇힘!', color: '#C8B8FF' }); } else if(u.side === 'ally'){ if(u.mirGuard) this.setSt(u, 'guard', 1); this.emit({ t: 'text', uid: u.uid, txt: '거울 건너기 🪞', color: '#C8B8FF' }); } this.enter(u, false); }
    this.stat.mirrorFlip = (this.stat.mirrorFlip || 0) + 1; this.checkEnd(); }
  // 별바다 항구: 등대(^)가 3라운드마다 빛줄기를 쏴요 — 예고(주황) 다음 라운드에 그 줄 위 모두 피해+1칸 밀림, 지나간 자리엔 별빛(아군 피해 +30%)
  beamHexes(L, d){ const out = []; let q = L.q, r = L.r; for(let i = 0; i < 9; i++){ q += DIRS[d][0]; r += DIRS[d][1]; const t = this.tile(q, r); if(!t || t.t === 'rock' || t.t === 'void') break; out.push({ q, r }); } return out; }
  // 별의 시계탑: 톱니바퀴 축(@) 둘레 6칸은 2라운드마다 한 칸씩 돌아가요(축마다 방향이 달라요). 위에 선 아군은 태엽이 감겨 게이지, 적은 어지러워 둔화
  // 잠든 별의 바다: 잠든 별(+)을 밟으면 깨어나 둘레(반경 1, 리더 효과 2)의 상대가 잠들고(기절) 같은 편은 별빛, 별은 3라운드 쉬었다 다시 잠들어요
  dreamList(){ return [...this.tiles.values()].filter(t => t.dream).map(t => ({ q: t.q, r: t.r, on: t.dream > 0 })); }
  dreamTouch(u){ const t = this.tile(u.q, u.r); if(!t || t.dream <= 0 || !u.alive) return; t.dream = -3; const R = u.side === 'ally' ? (this.dreamR || 1) : 1; const slept = [], lit = [];
    for(const v of this.units){ if(!v.alive || dist(v, u) > R) continue; if(v.side !== u.side){ if(v.boss){ this.setSt(v, 'slow', 1); } else { this.setSt(v, 'stun', 1); slept.push(v.uid); } if(u.side === 'ally') this.stat.dreamSleep = (this.stat.dreamSleep || 0) + 1; } else { this.setSt(v, 'starlit', 1); lit.push(v.uid); if(this.duos.lullaby && v.side === 'ally') this.heal(v, 6); } }
    if(u.side === 'ally') this.stat.dreamWake = (this.stat.dreamWake || 0) + 1;
    this.emit({ t: 'dreams', list: this.dreamList(), woke: { q: t.q, r: t.r, side: u.side, R }, slept, lit });
    for(const id of slept){ const v = this.units.find(x => x.uid === id); if(v) this.emit({ t: 'text', uid: id, txt: '스르르… 💤', color: '#B8C8FF' }); } }
  // 무지개 협곡: 물감 칸(! 빨강 ? 노랑 ; 파랑)을 밟으면 그 색이 묻어요. 같은 색끼리 공격하면 피해 +40%. 3라운드마다 칸 색이 빨→노→파로 돌아요
  paintList(){ return [...this.tiles.values()].filter(t => t.paint).map(t => ({ q: t.q, r: t.r, c: t.paint })); }
  unitPaints(){ return this.units.filter(u => u.alive && u.paint).map(u => ({ uid: u.uid, c: u.paint })); }
  emitPaints(extra = {}){ this.emit(Object.assign({ t: 'paints', tiles: this.paintList(), units: this.unitPaints() }, extra)); }
  setPaint(v, c, quiet){ if(!v.alive || v.paint === c) return; v.paint = c; if(!quiet) this.emitPaints({ dye: { uid: v.uid, c } }); else this.emit({ t: 'paints', tiles: this.paintList(), units: this.unitPaints(), dye: { uid: v.uid, c } }); }
  paintTouch(u){ const t = this.tile(u.q, u.r); if(!t || !t.paint || !u.alive) return; if(u.paint !== t.paint){ this.setPaint(u, t.paint); if(u.side === 'ally') this.stat.dyed = (this.stat.dyed || 0) + 1; } }
  prismShift(){ const nx = { r: 'y', y: 'b', b: 'r' }; for(const t of this.tiles.values()) if(t.paint) t.paint = nx[t.paint]; this.emitPaints({ shift: true }); for(const u of this.units) if(u.alive) this.paintTouch(u); }
  // 거꾸로 숲: 하늘에 매달린 거꾸로 나무 밑(}) 열매 칸. 3라운드마다 열매가 떨어져 아군은 회복, 적은 맞고 기절. 아군이 열매 칸 위 적을 때리면 바로 떨어져요(2라운드 뒤 다시 열림)
  craneList(){ return [...this.tiles.values()].filter(t => t.crane).map(t => ({ q: t.q, r: t.r })); }
  initCranes(){ const cs = [...this.tiles.values()].filter(t => t.crane && !t.cpair).sort((a, b) => a.ci - b.ci || a.ri - b.ri); for(let i = 0; i + 1 < cs.length; i += 2){ cs[i].cpair = key(cs[i + 1].q, cs[i + 1].r); cs[i + 1].cpair = key(cs[i].q, cs[i].r); } for(const t of cs) if(!t.cpair) t.crane = false; }
  cranePairs(){ const out = [], seen = new Set(); for(const t of this.tiles.values()) if(t.crane && t.cpair && !seen.has(key(t.q, t.r))){ const p = this.tiles.get(t.cpair); if(!p) continue; seen.add(key(t.q, t.r)); seen.add(t.cpair); out.push({ a: { q: t.q, r: t.r }, b: { q: p.q, r: p.r } }); } return out; }
  landCrane(u, from){ const X = this.craneX || 1;
    if(u.side === 'ally'){ this.setSt(u, 'haste', 1); this.stat.craneFly = (this.stat.craneFly || 0) + 1; for(const h of neighbors(u.q, u.r)){ const v = this.unitAt(h.q, h.r); if(v && v.alive && v.side !== u.side){ this.damage(v, Math.round(9 * X) + (this.duos.foldwind ? 4 : 0), ['종이 바람'], u); this.stat.paperCut = (this.stat.paperCut || 0) + 1; } } this.emit({ t: 'text', uid: u.uid, txt: '종이학 비행 🕊️', color: '#FFE8C0' }); }
    else { this.setSt(u, 'slow', 1); this.emit({ t: 'text', uid: u.uid, txt: '종이학에 휩쓸림', color: '#C8B8A0' }); } }
  craneFly(u){ const t = this.tile(u.q, u.r); const p = t && t.cpair && this.tiles.get(t.cpair); if(!p || this.unitAt(p.q, p.r)) return; const from = { q: u.q, r: u.r };
    u.q = p.q; u.r = p.r; this.emit({ t: 'cranes', pairs: this.cranePairs(), fly: [{ uid: u.uid, from, to: { q: p.q, r: p.r } }] }); this.emit({ t: 'blink', uid: u.uid, q: u.q, r: u.r, face: u.face }); u._fly = true; this.enter(u, false); u._fly = false; this.landCrane(u, from); this.checkEnd(); }
  craneGust(list){ this.craneAt = null; const done = new Set(); const fly = [];
    for(const t of list || [...this.tiles.values()].filter(t => t.crane)){ const k = key(t.q, t.r); if(done.has(k) || !t.cpair) continue; done.add(k); done.add(t.cpair); const p = this.tiles.get(t.cpair); if(!p) continue;
      const a = this.unitAt(t.q, t.r), b = this.unitAt(p.q, p.r); if(a && a.alive){ a.q = p.q; a.r = p.r; fly.push({ u: a, from: { q: t.q, r: t.r } }); } if(b && b.alive && b !== a){ b.q = t.q; b.r = t.r; fly.push({ u: b, from: { q: p.q, r: p.r } }); } }
    this.emit({ t: 'cranes', pairs: this.cranePairs(), gust: true, fly: fly.map(f => ({ uid: f.u.uid, from: f.from, to: { q: f.u.q, r: f.u.r } })) });
    for(const f of fly){ this.emit({ t: 'blink', uid: f.u.uid, q: f.u.q, r: f.u.r, face: f.u.face }); }
    for(const f of fly) if(f.u.alive) this.landCrane(f.u, f.from); this.checkEnd(); }
  // 시간이 멈춘 성: 3라운드마다 성의 종이 울려(예고 뒤) 모두가 예고 때 서 있던 자리로 되감겨요. 되감긴 적은 시간 역류로 맞고 둔화, 아군은 회복+수호. 멈춘 시계 석상()) 위에 선 이는 되감기지 않고, 아군이면 별빛
  statueList(){ return [...this.tiles.values()].filter(t => t.statue).map(t => ({ q: t.q, r: t.r })); }
  tollWarn(){ this.tollPos = new Map(); const marks = []; for(const u of this.units) if(u.alive){ this.tollPos.set(u.uid, { q: u.q, r: u.r }); marks.push({ uid: u.uid, q: u.q, r: u.r, side: u.side }); } this.emit({ t: 'tollWarn', marks }); }
  rewindAll(){ const pos = this.tollPos; this.tollPos = null; if(!pos) return; const X = this.rewX || 1; const moves = [], held = [];
    const want = this.units.filter(u => u.alive && pos.has(u.uid)).map(u => ({ u, to: pos.get(u.uid) })).filter(o => o.to.q !== o.u.q || o.to.r !== o.u.r);
    for(const o of want){ const t = this.tile(o.u.q, o.u.r); if(t && t.statue){ held.push(o.u); continue; } const occ = this.unitAt(o.to.q, o.to.r); if(occ && occ !== o.u) continue; const from = { q: o.u.q, r: o.u.r }; o.u.q = o.to.q; o.u.r = o.to.r; moves.push({ u: o.u, from }); }
    for(const u of this.units){ if(!u.alive || u.side !== 'ally') continue; const t = this.tile(u.q, u.r); if(t && t.statue && !held.includes(u)) held.push(u); }
    this.emit({ t: 'rewind', moves: moves.map(m => ({ uid: m.u.uid, from: m.from, to: { q: m.u.q, r: m.u.r } })), held: held.map(u => u.uid), why: 'toll' });
    for(const m of moves) this.emit({ t: 'blink', uid: m.u.uid, q: m.u.q, r: m.u.r, face: m.u.face });
    for(const m of moves){ const v = m.u; if(!v.alive) continue; if(v.side !== 'ally'){ this.damage(v, Math.round(8 * X) + (this.duos.stillsand ? 5 : 0), ['시간 역류'], null); this.stat.rewindHit = (this.stat.rewindHit || 0) + 1; if(v.alive) this.setSt(v, 'slow', 1); } else { this.heal(v, 6); this.setSt(v, 'guard', 1); this.stat.rewindAlly = (this.stat.rewindAlly || 0) + 1; } }
    for(const u of held){ if(u.alive && u.side === 'ally'){ this.setSt(u, 'starlit', 1); this.stat.clockHold = (this.stat.clockHold || 0) + 1; this.emit({ t: 'text', uid: u.uid, txt: '멈춘 시계 ⏸️', color: '#F4E0A8' }); } }
    this.checkEnd(); }
  // 구름 고래 등: 고래 숨구멍(()은 3라운드마다(예고 뒤) 물기둥을 뿜어요. 구멍 위 적은 맞고 기절, 아군은 회복+별빛. 둘레 적은 바깥으로 밀려나며 젖어요
  // 별이 자라는 들판: 별 씨앗(,)에서 매 라운드 별 덩굴이 가까운 적 쪽으로 한 칸씩 뻗어요. 덩굴 위 적은 4 피해+둔화, 아군은 3 회복.
  // 3라운드마다(예고 뒤) 별 수확: 덩굴 위 적은 10 피해+기절, 아군은 별빛. 수확 뒤 덩굴은 씨앗만 남아요
  // 구름 정원의 시계: 해시계(§)마다 3칸 그림자가 드리워요. 매 라운드 시작에 그림자 위 적은 6×dialX 피해+둔화, 아군은 가속. 그 뒤 그림자가 시곗바늘처럼 한 칸(60°) 돌아요
  dialLine(t, d){ const out = []; const [dq, dr] = DIRS[((d % 6) + 6) % 6]; for(let k = 1; k <= 3; k++){ const tt = this.tile(t.q + dq * k, t.r + dr * k); if(!tt) break; if(!BLOCK(tt.t)) out.push({ q: tt.q, r: tt.r }); } return out; }
  dialList(){ return [...this.tiles.values()].filter(t => t.dial).map(t => ({ q: t.q, r: t.r, d: t.dialDir, nd: (t.dialDir + 5) % 6, hexes: this.dialLine(t, t.dialDir), next: this.dialLine(t, (t.dialDir + 5) % 6) })); }
  emitDials(x){ const L = this.dialList(); this.dialAt = new Set(L.flatMap(d => d.hexes.map(h => key(h.q, h.r)))); this.emit(Object.assign({ t: 'dials', list: L, hits: [], turned: false, born: [] }, x || {})); }
  dialStrike(both, why){ const X = this.dialX || 1; const hits = []; const seen = new Set();
    for(const t of [...this.tiles.values()].filter(t => t.dial)){ const hs = this.dialLine(t, t.dialDir).concat(both ? this.dialLine(t, t.dialDir + 3) : []); for(const h of hs){ const v = this.unitAt(h.q, h.r); if(!v || !v.alive || seen.has(v)) continue; seen.add(v); hits.push({ q: h.q, r: h.r, side: v.side === 'ally' ? 'ally' : 'enemy' });
        if(v.side === 'ally'){ this.setSt(v, 'haste', 1); this.stat.dialRide = (this.stat.dialRide || 0) + 1; } else { this.damage(v, Math.round(6 * X) + (this.duos.noonglass ? 4 : 0), ['해시계 그림자'], null); this.stat.dialHit = (this.stat.dialHit || 0) + 1; if(v.alive) this.setSt(v, 'slow', 1); } } }
    this.emitDials({ hits, why, both: !!both }); this.checkEnd(); }
  // 별빛 서커스 천막: 트램펄린(◎)은 라운드 시작마다 위에 선 이를 5칸 안 가장 가까운 상대 곁 빈 칸으로 튕겨 보내요. 아군이 내려앉으면 곁의 적 모두 6×leapX 피해+둔화(아군은 가속), 적이 내려앉으면 곁의 아군 4 피해
  trampList(){ return [...this.tiles.values()].filter(t => t.tramp).map(t => ({ q: t.q, r: t.r })); }
  emitTramps(x){ this.emit(Object.assign({ t: 'tramps', list: this.trampList(), leaps: [], hits: [], born: [] }, x || {})); }
  leapTick(why){ const X = this.leapX || 1; const leaps = [], hits = [];
    for(const t of [...this.tiles.values()].filter(t => t.tramp)){ const v = this.unitAt(t.q, t.r); if(!v || !v.alive || v.boss) continue; if(why === 'now' && v.side !== 'ally') continue;
      const foes = this.units.filter(e => e.alive && e.side !== v.side && dist(e, t) <= 6).sort((a, b) => dist(a, t) - dist(b, t)); let land = null, tgt = null;
      for(const e of foes){ const c = neighbors(e.q, e.r).filter(h => this.passable(h.q, h.r) && !this.unitAt(h.q, h.r) && dist(h, t) <= 5 && !(this.tile(h.q, h.r) || {}).tramp).sort((a, b) => dist(a, t) - dist(b, t))[0]; if(c){ land = c; tgt = e; break; } }
      if(!land) continue; const from = { q: v.q, r: v.r }; v.q = land.q; v.r = land.r; v.face = dirTo(v, tgt); leaps.push({ uid: v.uid, from, to: { q: v.q, r: v.r } }); this.emit({ t: 'blink', uid: v.uid, q: v.q, r: v.r, face: v.face });
      if(v.side === 'ally'){ this.setSt(v, 'haste', 1); this.stat.leapRide = (this.stat.leapRide || 0) + 1; for(const n of neighbors(v.q, v.r)){ const e = this.unitAt(n.q, n.r); if(!e || !e.alive || e.side === 'ally') continue; this.damage(e, Math.round(6 * X) + (this.duos.bigtop ? 4 : 0), ['공중제비'], null); this.stat.leapHit = (this.stat.leapHit || 0) + 1; if(e.alive) this.setSt(e, 'slow', 1); hits.push({ q: e.q, r: e.r }); } }
      else { for(const n of neighbors(v.q, v.r)){ const a = this.unitAt(n.q, n.r); if(!a || !a.alive || a.side !== 'ally') continue; this.damage(a, 4, ['공중제비'], null); hits.push({ q: a.q, r: a.r }); } } }
    this.emitTramps({ leaps, hits, why }); this.checkEnd(); }
  // 추분 낮과 밤이 같은 메밀꽃 들판: 메밀꽃 무리(❋) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 낮과 밤을 같게 맞춰요. 4칸 안에서 체력 비율이 가장 높은 적에게 달빛 꽃잎 4×mwX(+4 합동 chubun), 그 적이 4칸 안 가장 다친 아군보다 체력 비율이 0.3 넘게 높으면 기울어진 저울이라 두 배+둔화(보스는 피해만) stat.mwTip; stat.mwHit. 동시에 4칸 안 가장 다친 아군은 햇살 3회복 stat.mwHeal. 적이 곁에 더 많으면 곁 아군 2 피해. 'now'(메밀꽃 필 무렵)는 무리마다 4칸 안 적 모두에게 두 배로
  mwList(){ return [...this.tiles.values()].filter(t => t.memilAt).map(t => ({ q: t.q, r: t.r })); }
  mwHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  mwPick(t){ const R = v => v.hp / v.maxhp; const foes = this.units.filter(v => v.alive && v.side !== 'ally' && dist(v, t) <= 4).sort((a, b) => R(b) - R(a) || dist(a, t) - dist(b, t)); const allies = this.units.filter(v => v.alive && v.side === 'ally' && dist(v, t) <= 4).sort((a, b) => R(a) - R(b)); const foe = foes[0] || null, ally = allies[0] || null; return { foe, ally, foes, big: !!(foe && ally && R(foe) - R(ally) > 0.3) }; }
  mwTick(why){ const X = this.mwX || 1; const beams = []; const D = this.duos.chubun ? 4 : 0;
    for(const t of this.tiles.values()){ if(!t.memilAt) continue; const side = why === 'now' ? 'ally' : this.mwHold(t); if(!side) continue;
      if(side === 'ally'){ const P = this.mwPick(t); const tg = why === 'now' ? P.foes : P.foe ? [P.foe] : []; const heal = P.ally && P.ally.hp < P.ally.maxhp ? { q: P.ally.q, r: P.ally.r } : null;
        for(const v of tg){ const big = why === 'now' || P.big; const to = { q: v.q, r: v.r }; this.damage(v, Math.round(4 * X * (big ? 2 : 1)) + D, [big ? '기울어진 저울' : '달빛 꽃잎'], null); this.stat.mwHit = (this.stat.mwHit || 0) + 1; if(big){ this.stat.mwTip = (this.stat.mwTip || 0) + 1; if(v.alive && !v.boss) this.setSt(v, 'slow', 1); } beams.push({ q: t.q, r: t.r, side, to, big, kill: !v.alive }); }
        if(heal && P.ally){ this.heal(P.ally, 3); this.stat.mwHeal = (this.stat.mwHeal || 0) + 1; beams.push({ q: t.q, r: t.r, side, heal }); } }
      else { const hits = []; for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ hits.push({ q: v.q, r: v.r }); this.damage(v, 2, ['메밀 꽃가루'], null); } beams.push({ q: t.q, r: t.r, side, hits }); } }
    this.emit({ t: 'memils', list: this.mwList(), beams, born: [], why }); this.checkEnd(); }
  mwAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.memilAt || this.mwHold(t) !== 'ally') continue; const P = this.mwPick(t); if(!P.foe) continue; out.push({ q: t.q, r: t.r, to: { q: P.foe.q, r: P.foe.r }, heal: P.ally && P.ally.hp < P.ally.maxhp ? { q: P.ally.q, r: P.ally.r } : null, big: P.big }); } return out; }
  mwRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.memilAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 백로 이슬 맺힌 포도밭: 포도 시렁(❧) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 덩굴손이 4칸 안 적에게 뻗어 감아요(바위는 돌아감). 처음 감긴 적은 3×bnX+둔화(보스는 피해만), 이미 감겨 있던 적은 조여서 6×bnX+기절(보스는 둔화) 후 풀림 stat.bnSqueeze; 감긴 적을 먼저 골라요. 합동 baengno +4, stat.bnHit. 덩굴이 뻗으면 시렁 곁 아군은 이슬 2회복 stat.bnDew. 적이 곁에 더 많으면 곁 아군 2 피해. 'now'(백로 아침 이슬)는 시렁마다 5칸 안 적 셋까지 한꺼번에 조여요
  bnList(){ return [...this.tiles.values()].filter(t => t.grapeAt).map(t => ({ q: t.q, r: t.r })); }
  bnHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  bnPath(t, v){ const path = []; let c = { q: t.q, r: t.r }; for(let k = 0; k < 7 && dist(c, v) > 0; k++){ let best = null, bd = dist(c, v); for(const D of DIRS){ const n = { q: c.q + D[0], r: c.r + D[1] }; const nt = this.tile(n.q, n.r); if(!nt || BLOCK(nt.t)) continue; const d = dist(n, v); if(d < bd){ bd = d; best = n; } } if(!best) break; c = best; path.push(c); } return dist(c, v) === 0 ? path : null; }
  bnPick(t, R = 4, n = 1){ return this.units.filter(v => v.alive && v.side !== 'ally' && dist(v, t) <= R && this.bnPath(t, v)).sort((a, b) => (b.bnWrap ? 1 : 0) - (a.bnWrap ? 1 : 0) || dist(a, t) - dist(b, t) || a.hp - b.hp).slice(0, n); }
  bnTick(why){ const X = this.bnX || 1; const lashes = []; const D = this.duos.baengno ? 4 : 0;
    for(const t of this.tiles.values()){ if(!t.grapeAt) continue; const side = why === 'now' ? 'ally' : this.bnHold(t); if(!side) continue;
      if(side === 'ally'){ const tg = why === 'now' ? this.bnPick(t, 5, 3) : this.bnPick(t); if(!tg.length) continue;
        for(const v of tg){ const path = this.bnPath(t, v); const tight = why === 'now' || !!v.bnWrap; const to = { q: v.q, r: v.r };
          this.damage(v, Math.round((tight ? 6 : 3) * X) + D, [tight ? '덩굴 조이기' : '덩굴손'], null); this.stat.bnHit = (this.stat.bnHit || 0) + 1;
          if(tight){ this.stat.bnSqueeze = (this.stat.bnSqueeze || 0) + 1; v.bnWrap = 0; if(v.alive) this.setSt(v, v.boss ? 'slow' : 'stun', 1); } else { v.bnWrap = 1; if(v.alive && !v.boss) this.setSt(v, 'slow', 1); }
          lashes.push({ q: t.q, r: t.r, side, to, path, tight, kill: !v.alive }); }
        for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ this.heal(v, 2); this.stat.bnDew = (this.stat.bnDew || 0) + 1; } }
      else { const hits = []; for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ hits.push({ q: v.q, r: v.r }); this.damage(v, 2, ['포도 덩굴'], null); } lashes.push({ q: t.q, r: t.r, side, hits }); } }
    this.emit({ t: 'grapes', list: this.bnList(), lashes, born: [], why }); this.checkEnd(); }
  bnAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.grapeAt || this.bnHold(t) !== 'ally') continue; const v = this.bnPick(t)[0]; if(!v) continue; out.push({ q: t.q, r: t.r, to: { q: v.q, r: v.r }, path: this.bnPath(t, v), tight: !!v.bnWrap }); } return out; }
  bnRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.grapeAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 처서 모기 입 비뚤어지는 마당: 모기향(⍟, t.coilDir 0~5) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 연기를 피워요. 연기는 지금 방향(coilDir, 처음엔 적이 가장 많은 쪽)부터 세 줄로 3칸씩(바위에서 멈춤) 퍼지고, 그 안 적은 4×mgX(+4 합동 cheoseo)+둔화(보스는 피해만) stat.mgHit. 피운 뒤 모기향은 적이 많은(없으면 가까운) 쪽으로 한 칸씩만 빙글 돌아요. 적이 곁에 더 많으면 곁 아군 2 피해(그래도 돌아감). 'now'(처서 모깃불)는 모든 모기향이 여섯 방향 전부로 한꺼번에
  mgList(){ return [...this.tiles.values()].filter(t => t.coilAt).map(t => ({ q: t.q, r: t.r, d: this.mgDir(t) })); }
  mgDir(t){ return t.coilDir >= 0 ? t.coilDir : this.mgBestDir(t); }
  mgHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  mgFan(t, dirs){ const out = []; for(const d of dirs){ let c = { q: t.q, r: t.r }; for(let k = 1; k <= 5; k++){ c = { q: c.q + DIRS[d % 6][0], r: c.r + DIRS[d % 6][1] }; const nt = this.tile(c.q, c.r); if(!nt || BLOCK(nt.t)) break; out.push({ q: c.q, r: c.r }); } } return out; }
  mgBestDir(t){ const foes = this.units.filter(v => v.alive && v.side !== 'ally'); const near = foes.sort((x, y) => dist(x, t) - dist(y, t))[0]; let best = 0, bs = -1e9; for(let d = 0; d < 6; d++){ const n = this.mgFan(t, [d, d + 1, d + 2]).filter(h => { const v = this.unitAt(h.q, h.r); return v && v.alive && v.side !== 'ally'; }).length; const c = { q: t.q + DIRS[(d + 1) % 6][0] * 2, r: t.r + DIRS[(d + 1) % 6][1] * 2 }; const sc = n * 100 - (near ? dist(near, c) : 0); if(sc > bs){ bs = sc; best = d; } } return best; }
  mgTick(why){ const X = this.mgX || 1; const puffs = []; const D = this.duos.cheoseo ? 4 : 0;
    for(const t of this.tiles.values()){ if(!t.coilAt) continue; const side = why === 'now' ? 'ally' : this.mgHold(t); if(!side) continue; const d0 = this.mgDir(t);
      if(side === 'ally'){ const hexes = this.mgFan(t, why === 'now' ? [0, 1, 2, 3, 4, 5] : [d0, d0 + 1, d0 + 2]); const hits = [];
        for(const h of hexes){ const v = this.unitAt(h.q, h.r); if(!v || !v.alive || v.side === 'ally') continue; hits.push({ q: v.q, r: v.r }); this.damage(v, Math.round(4 * X) + D, ['모기향 연기'], null); this.stat.mgHit = (this.stat.mgHit || 0) + 1; if(v.alive && !v.boss) this.setSt(v, 'slow', 1); }
        puffs.push({ q: t.q, r: t.r, side, d: d0, hexes, hits }); }
      else { const hits = []; for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ hits.push({ q: v.q, r: v.r }); this.damage(v, 2, ['모기향 연기'], null); } puffs.push({ q: t.q, r: t.r, side, d: d0, hexes: [], hits }); }
      const bd = this.mgBestDir(t); t.coilDir = bd === d0 ? d0 : (d0 + (((bd - d0 + 6) % 6) <= 3 ? 1 : 5)) % 6; }
    this.emit({ t: 'coils', list: this.mgList(), puffs, born: [], why }); this.checkEnd(); }
  mgAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.coilAt || this.mgHold(t) !== 'ally') continue; const d0 = this.mgDir(t); const hexes = this.mgFan(t, [d0, d0 + 1, d0 + 2]); out.push({ q: t.q, r: t.r, d: d0, hexes, foes: hexes.filter(h => { const v = this.unitAt(h.q, h.r); return v && v.alive && v.side !== 'ally'; }) }); } return out; }
  mgRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.coilAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 입추 첫 귀뚜라미 우는 툇마루: 귀뚜라미(⛬, t.crId로 따라감) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 귀뚤귀뚤 울어요. 아군 편 귀뚜라미 3칸 안 적은 울음을 듣는데, 한 적에게 겹쳐 들린 귀뚜라미 수 k만큼 (2+2k)×crX(+4 합동 gaeul) stat.crHit, k≥2면 둔화+stat.crChorus, k≥3이면 기절(보스는 둔화). 아군 편 귀뚜라미는 울기 전에 가장 가까운 적 쪽 빈 칸으로 한 칸 폴짝 뛰어요. 적이 곁에 더 많으면 곁 아군 2 피해. 'now'(가을밤 합창)는 모든 귀뚜라미가 아군 편으로 바로
  crList(){ return [...this.tiles.values()].filter(t => t.cricketAt).map(t => ({ id: t.crId || key(t.q, t.r), q: t.q, r: t.r })); }
  crHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  crHear(cs){ const out = []; for(const v of this.units){ if(!v.alive || v.side === 'ally') continue; const k = cs.filter(t => dist(t, v) <= 3).length; if(k) out.push({ v, k }); } return out; }
  crTick(why){ const X = this.crX || 1; const songs = []; const hops = []; const D = this.duos.gaeul ? 4 : 0; const cs = [];
    for(const t of this.tiles.values()){ if(!t.cricketAt) continue; const side = why === 'now' ? 'ally' : this.crHold(t); if(!side) continue;
      if(side === 'ally') cs.push(t); else { const hits = []; for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ hits.push({ q: v.q, r: v.r }); this.damage(v, 2, ['귀뚜라미 울음'], null); } songs.push({ q: t.q, r: t.r, side, hits }); } }
    if(cs.length) for(const t of cs.slice()){ const nt = this.crHopPick(t); if(nt){ nt.cricketAt = true; nt.crId = t.crId; t.cricketAt = false; t.crId = 0; hops.push({ id: nt.crId, from: { q: t.q, r: t.r }, to: { q: nt.q, r: nt.r } }); cs[cs.indexOf(t)] = nt; } }
    if(cs.length){ const hits = []; for(const { v, k } of this.crHear(cs)){ hits.push({ q: v.q, r: v.r, k }); this.damage(v, Math.round((2 + 2 * k) * X) + D, ['귀뚜라미 울음'], null); this.stat.crHit = (this.stat.crHit || 0) + 1; if(k >= 2) this.stat.crChorus = (this.stat.crChorus || 0) + 1; if(v.alive && k >= 3) this.setSt(v, v.boss ? 'slow' : 'stun', 1); else if(v.alive && k >= 2) this.setSt(v, 'slow', 1); }
      for(const t of cs) songs.push({ q: t.q, r: t.r, side: 'ally', hits: hits.filter(h => dist(h, t) <= 3) }); }
    this.emit({ t: 'crickets', list: this.crList(), songs, hops, born: [], why }); this.checkEnd(); }
  crHopPick(t, taken){ const foes = this.units.filter(v => v.alive && v.side !== 'ally'); if(!foes.length) return null; const near = foes.sort((a, b) => dist(a, t) - dist(b, t))[0]; if(dist(near, t) <= 1) return null; let best = null;
    for(const n of neighbors(t.q, t.r)){ const nt = this.tile(n.q, n.r); if(!nt || !this.gwFree(nt) || this.unitAt(n.q, n.r) || (taken && taken.includes(nt))) continue; const dd = dist(n, near); if(dd < dist(t, near) && (!best || dd < best.d)) best = { t: nt, d: dd }; } return best && best.t; }
  crAim(){ const cs = []; for(const t of this.tiles.values()) if(t.cricketAt && this.crHold(t) === 'ally') cs.push(this.crHopPick(t, cs) || t); return cs.length ? this.crHear(cs).map(({ v, k }) => ({ q: v.q, r: v.r, k })) : []; }
  crRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.cricketAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 대서 무더위 피하는 계곡 평상: 평상(⛾) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 평상에서 납작 돌로 물수제비를 떠요. 4칸 안 가장 가까운 적을 먼저 맞히고, 거기서 2칸 안 다른 적에게 차례로 통통 튕겨요. 튕기는 횟수 = 1+평상 곁 아군 수(최대 4). 피해는 (5−순서)×psX(+4 합동 gyegok) stat.psHit, 세 번 넘게 튕긴 마지막 적은 기절(보스는 둔화) stat.psLong. 적이 곁에 더 많으면 곁 아군 2 피해. 'now'(계곡 물놀이)는 모든 평상이 아군 편으로 네 번 튕김
  psList(){ return [...this.tiles.values()].filter(t => t.benchAt).map(t => ({ q: t.q, r: t.r })); }
  psHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  psN(t){ let a = 0; for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1) a++; return Math.min(4, 1 + a); }
  psChain(t, n){ const hit = []; let cur = t; let range = 4; for(let i = 0; i < n; i++){ const nx = this.units.filter(v => v.alive && v.side !== 'ally' && !hit.includes(v) && dist(v, cur) <= range).sort((a, b) => dist(a, cur) - dist(b, cur) || a.hp - b.hp)[0]; if(!nx) break; hit.push(nx); cur = nx; range = 2; } return hit; }
  psTick(why){ const X = this.psX || 1; const throws = []; const D = this.duos.gyegok ? 4 : 0;
    for(const t of this.tiles.values()){ if(!t.benchAt) continue; const side = why === 'now' ? 'ally' : this.psHold(t); if(!side) continue;
      if(side === 'ally'){ const n = why === 'now' ? 4 : this.psN(t); const chain = this.psChain(t, n); const path = chain.map(v => ({ q: v.q, r: v.r }));
        chain.forEach((v, i) => { this.damage(v, Math.round((5 - i) * X) + D, ['물수제비'], null); this.stat.psHit = (this.stat.psHit || 0) + 1; if(v.alive && i >= 2 && i === chain.length - 1){ this.setSt(v, v.boss ? 'slow' : 'stun', 1); this.stat.psLong = (this.stat.psLong || 0) + 1; } });
        throws.push({ q: t.q, r: t.r, side, n, path }); }
      else { const hits = []; for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ hits.push({ q: v.q, r: v.r }); this.damage(v, 2, ['물수제비'], null); } throws.push({ q: t.q, r: t.r, side, n: 0, path: [], hits }); } }
    this.emit({ t: 'benches', list: this.psList(), throws, born: [], why }); this.checkEnd(); }
  psAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.benchAt || this.psHold(t) !== 'ally') continue; const path = this.psChain(t, this.psN(t)).map(v => ({ q: v.q, r: v.r })); if(path.length) out.push({ q: t.q, r: t.r, path }); } return out; }
  psRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.benchAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 소서 장맛비 쏟아지는 처마 밑: 처마 끝(⛁) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 낙숫물이 3칸 안 적 하나에 똑 떨어져요. 지난번과 같은 적이 아직 3칸 안이면 또 그 적에게 떨어져 방울(t.nsN)이 쌓이고(최대 4), 피해 (1+2×방울)×nsX(+4 합동 soseo) stat.nsHit. 3방울째는 둔화, 4방울째는 '댓돌 뚫기'로 기절(보스는 둔화) stat.nsDrill 뒤 0부터. 대상이 바뀌면 1부터. 적이 곁에 더 많으면 곁 아군 2 피해+방울 0. 'now'(장대비)는 모든 처마가 아군 편으로 4방울째를 바로
  nsList(){ return [...this.tiles.values()].filter(t => t.eaveAt).map(t => ({ q: t.q, r: t.r, n: t.nsN || 0 })); }
  nsHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  nsPick(t){ const foes = this.units.filter(v => v.alive && v.side !== 'ally' && dist(v, t) <= 3); if(!foes.length) return null; const prev = t.nsTgt && foes.find(v => v.uid === t.nsTgt); return prev || foes.sort((a, b) => dist(a, t) - dist(b, t) || a.hp - b.hp)[0]; }
  nsNext(t, v){ return t.nsTgt && t.nsTgt === v.uid ? Math.min(4, (t.nsN || 0) + 1) : 1; }
  nsTick(why){ const X = this.nsX || 1; const drops = []; const D = this.duos.soseo ? 4 : 0;
    for(const t of this.tiles.values()){ if(!t.eaveAt) continue; const side = why === 'now' ? 'ally' : this.nsHold(t); if(!side) continue;
      if(side === 'ally'){ const v = this.nsPick(t); if(!v){ drops.push({ q: t.q, r: t.r, side, to: null, n: t.nsN || 0 }); continue; }
        const n = why === 'now' ? 4 : this.nsNext(t, v); t.nsTgt = v.uid; t.nsN = n; const to = { q: v.q, r: v.r };
        this.damage(v, Math.round((1 + 2 * n) * X) + D, ['낙숫물'], null); this.stat.nsHit = (this.stat.nsHit || 0) + 1;
        if(v.alive && n >= 4) this.setSt(v, v.boss ? 'slow' : 'stun', 1); else if(v.alive && n >= 3) this.setSt(v, 'slow', 1);
        const drill = n >= 4; if(drill) this.stat.nsDrill = (this.stat.nsDrill || 0) + 1; if(drill || !v.alive){ t.nsN = 0; t.nsTgt = null; }
        drops.push({ q: t.q, r: t.r, side, to, n, drill, kill: !v.alive }); }
      else { t.nsN = 0; t.nsTgt = null; const hits = []; for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ hits.push({ q: v.q, r: v.r }); this.damage(v, 2, ['낙숫물'], null); } drops.push({ q: t.q, r: t.r, side, to: null, n: 0, hits }); } }
    this.emit({ t: 'eaves', list: this.nsList(), drops, born: [], why }); this.checkEnd(); }
  nsAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.eaveAt || this.nsHold(t) !== 'ally') continue; const v = this.nsPick(t); if(v) out.push({ q: t.q, r: t.r, n: this.nsNext(t, v), to: { q: v.q, r: v.r } }); } return out; }
  nsRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.eaveAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 하지 가장 긴 낮의 해바라기 언덕: 해바라기(✺, t.hjSeed 씨앗 0~3, 처음 1) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 해를 받아 씨앗이 하나 여물고(최대 3) 씨앗 수만큼 4칸 안 가까운 적에게 하나씩 톡 쏘아요. 한 알에 3×hjX(+4 합동 haji) stat.hjHit, stat.hjSeed(여문 씨앗). 적이 잡으면 씨앗 0+곁 아군 2. 'now'(가장 긴 낮)는 모든 해바라기 씨앗 3으로 바로
  hjList(){ return [...this.tiles.values()].filter(t => t.sunflowerAt).map(t => ({ q: t.q, r: t.r, n: t.hjSeed || 0 })); }
  hjHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  hjFoes(t, n){ return this.units.filter(v => v.alive && v.side !== 'ally' && dist(v, t) <= 4).sort((a, b) => dist(a, t) - dist(b, t)).slice(0, n); }
  hjTick(why){ const X = this.hjX || 1; const shots = []; const D = this.duos.haji ? 4 : 0;
    for(const t of this.tiles.values()){ if(!t.sunflowerAt) continue; const side = why === 'now' ? 'ally' : this.hjHold(t); if(!side) continue;
      if(side === 'ally'){ const before = t.hjSeed || 0; t.hjSeed = why === 'now' ? 3 : Math.min(3, before + 1); if(t.hjSeed > before) this.stat.hjSeed = (this.stat.hjSeed || 0) + (t.hjSeed - before); const hits = [];
        for(const v of this.hjFoes(t, t.hjSeed)){ hits.push({ q: v.q, r: v.r }); this.damage(v, Math.round(3 * X) + D, ['해바라기 씨'], null); this.stat.hjHit = (this.stat.hjHit || 0) + 1; }
        shots.push({ q: t.q, r: t.r, side, n: t.hjSeed, hits }); }
      else { t.hjSeed = 0; const hits = []; for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ hits.push({ q: v.q, r: v.r }); this.damage(v, 2, ['해바라기 씨'], null); } shots.push({ q: t.q, r: t.r, side, n: 0, hits }); } }
    this.emit({ t: 'sunflowers', list: this.hjList(), shots, born: [], why }); this.checkEnd(); }
  hjAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.sunflowerAt || this.hjHold(t) !== 'ally') continue; const n = Math.min(3, (t.hjSeed || 0) + 1); out.push({ q: t.q, r: t.r, n, foes: this.hjFoes(t, n).map(v => ({ q: v.q, r: v.r })) }); } return out; }
  hjRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.sunflowerAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 망종 모내기 한창인 들녘: 낫 꽂힌 볏단(⚚) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 낫이 휙 날아가 3칸 안 적 가운데 체력 비율이 가장 낮은 적(같으면 가까운 쪽)을 베어요. 5×mjX, 체력이 절반 아래면 '익은 보리'라 8×mjX(+4 합동 mangjong) stat.mjHit. 그 적이 쓰러지면 볏단 2칸 안 아군 2 회복+가속 stat.mjFeast. 적이 잡으면 곁 아군 2. 'now'(망종 한마당)는 모든 볏단에서 바로
  mjList(){ return [...this.tiles.values()].filter(t => t.reapAt).map(t => ({ q: t.q, r: t.r })); }
  mjHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  mjPick(t){ const foes = this.units.filter(v => v.alive && v.side !== 'ally' && dist(v, t) <= 3); return foes.sort((a, b) => (a.hp / a.maxhp - b.hp / b.maxhp) || (dist(a, t) - dist(b, t)))[0] || null; }
  mjTick(why){ const X = this.mjX || 1; const cuts = []; const D = this.duos.mangjong ? 4 : 0;
    for(const t of this.tiles.values()){ if(!t.reapAt) continue; const side = why === 'now' ? 'ally' : this.mjHold(t); if(!side) continue;
      if(side === 'ally'){ const v = this.mjPick(t); if(!v){ cuts.push({ q: t.q, r: t.r, side, to: null, ripe: false, kill: false, feast: [] }); continue; } const ripe = v.hp < v.maxhp / 2; const to = { q: v.q, r: v.r };
        this.damage(v, Math.round((ripe ? 8 : 5) * X) + D, ['낫'], null); this.stat.mjHit = (this.stat.mjHit || 0) + 1; const kill = !v.alive; const feast = [];
        if(kill) for(const a of this.units) if(a.alive && a.side === 'ally' && dist(a, t) <= 2){ this.heal(a, 2); this.setSt(a, 'haste', 1); feast.push({ q: a.q, r: a.r }); this.stat.mjFeast = (this.stat.mjFeast || 0) + 1; }
        cuts.push({ q: t.q, r: t.r, side, to, ripe, kill, feast }); }
      else { const hits = []; for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ hits.push({ q: v.q, r: v.r }); this.damage(v, 2, ['낫'], null); } cuts.push({ q: t.q, r: t.r, side, to: null, ripe: false, kill: false, feast: [], hits }); } }
    this.emit({ t: 'reaps', list: this.mjList(), cuts, born: [], why }); this.checkEnd(); }
  mjAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.reapAt || this.mjHold(t) !== 'ally') continue; const v = this.mjPick(t); if(v) out.push({ q: t.q, r: t.r, to: { q: v.q, r: v.r }, ripe: v.hp < v.maxhp / 2 }); } return out; }
  mjRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.reapAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 소만 보리 익는 물레방앗간: 맷돌(⛭) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 맷돌이 드르륵 돌아요. 2칸 안 적 모두 3×smX, 그중 맷돌 바로 곁 적은 6×smX+기절(보스는 피해만)(+4 합동 soman) stat.smHit. 곁 아군은 보리밥으로 2 회복 stat.smHeal. 적이 잡으면 곁 아군 2. 'now'(보리 타작 한마당)는 모든 맷돌에서 바로
  smList(){ return [...this.tiles.values()].filter(t => t.millAt).map(t => ({ q: t.q, r: t.r })); }
  smHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  smFoes(t){ return this.units.filter(v => v.alive && v.side !== 'ally' && dist(v, t) <= 2); }
  smTick(why){ const X = this.smX || 1; const grinds = []; const D = this.duos.soman ? 4 : 0;
    for(const t of this.tiles.values()){ if(!t.millAt) continue; const side = why === 'now' ? 'ally' : this.smHold(t); if(!side) continue;
      if(side === 'ally'){ const hits = [], heals = []; for(const v of this.smFoes(t)){ const big = dist(v, t) <= 1; hits.push({ q: v.q, r: v.r, big }); this.damage(v, Math.round((big ? 6 : 3) * X) + D, ['맷돌'], null); this.stat.smHit = (this.stat.smHit || 0) + 1; if(big && v.alive && !v.boss) this.setSt(v, 'stun', 1); }
        for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ this.heal(v, 2); heals.push({ q: v.q, r: v.r }); this.stat.smHeal = (this.stat.smHeal || 0) + 1; }
        grinds.push({ q: t.q, r: t.r, side, hits, heals }); }
      else { const hits = []; for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ hits.push({ q: v.q, r: v.r }); this.damage(v, 2, ['맷돌'], null); } grinds.push({ q: t.q, r: t.r, side, hits, heals: [] }); } }
    this.emit({ t: 'mills', list: this.smList(), grinds, born: [], why }); this.checkEnd(); }
  smAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.millAt || this.smHold(t) !== 'ally') continue; out.push({ q: t.q, r: t.r, foes: this.smFoes(t).map(v => ({ q: v.q, r: v.r, big: dist(v, t) <= 1 })) }); } return out; }
  smRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.millAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 입하 이팝꽃 흐드러진 고갯길: 이팝나무(✽) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 쌀밥 같은 이팝꽃이 흩날려요. 3칸 안 아군 모두 보호 1 stat.ipGuard, 3칸 안 적 가운데 아군 곁에 붙은 적 모두 4×ipX(+4 합동 ipha)+표식(보스는 피해만) stat.ipHit. 붙은 적이 없으면 3칸 안 가장 가까운 적 3×ipX. 적이 잡으면 곁 아군 2. 'now'(이팝꽃 눈보라)는 모든 나무에서 바로
  ipList(){ return [...this.tiles.values()].filter(t => t.ipaeAt).map(t => ({ q: t.q, r: t.r })); }
  ipHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  ipFoes(t){ const allies = this.units.filter(v => v.alive && v.side === 'ally'); const near = this.units.filter(v => v.alive && v.side !== 'ally' && dist(v, t) <= 3); const stuck = near.filter(v => allies.some(a => dist(a, v) <= 1)); if(stuck.length) return { foes: stuck, big: true }; const one = near.sort((a, b) => dist(a, t) - dist(b, t))[0]; return { foes: one ? [one] : [], big: false }; }
  ipTick(why){ const X = this.ipX || 1; const blooms = []; const D = this.duos.ipha ? 4 : 0;
    for(const t of this.tiles.values()){ if(!t.ipaeAt) continue; const side = why === 'now' ? 'ally' : this.ipHold(t); if(!side) continue;
      if(side === 'ally'){ const guards = []; for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 3){ this.setSt(v, 'guard', 1); guards.push({ q: v.q, r: v.r }); this.stat.ipGuard = (this.stat.ipGuard || 0) + 1; }
        const F = this.ipFoes(t); const hits = []; for(const v of F.foes){ hits.push({ q: v.q, r: v.r }); this.damage(v, Math.round((F.big ? 4 : 3) * X) + D, ['이팝꽃'], null); this.stat.ipHit = (this.stat.ipHit || 0) + 1; if(F.big && v.alive && !v.boss) this.setSt(v, 'mark', 1); }
        blooms.push({ q: t.q, r: t.r, side, hits, guards }); }
      else { const hits = []; for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ hits.push({ q: v.q, r: v.r }); this.damage(v, 2, ['이팝꽃'], null); } blooms.push({ q: t.q, r: t.r, side, hits, guards: [] }); } }
    this.emit({ t: 'ipaes', list: this.ipList(), blooms, born: [], why }); this.checkEnd(); }
  ipAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.ipaeAt || this.ipHold(t) !== 'ally') continue; const F = this.ipFoes(t); out.push({ q: t.q, r: t.r, foes: F.foes.map(v => ({ q: v.q, r: v.r })), guards: this.units.filter(v => v.alive && v.side === 'ally' && dist(v, t) <= 3).map(v => ({ q: v.q, r: v.r })) }); } return out; }
  ipRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.ipaeAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 곡우 봄비 머금은 차밭: 차나무 싹(❦) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 봄비 머금은 찻잎에서 빗방울이 튀어 2칸 안 적 모두 3×gwX(+4 합동 gogu)+젖음 1(보스는 피해만) stat.gwHit, 그리고 가장 가까운 적 쪽 빈 곁 칸에 새 싹이 돋아요(맵 전체 최대 6그루) stat.gwGrow. 적이 잡으면 곁 아군 2. 'now'(곡우 단비)는 모든 싹에서 바로
  gwList(){ return [...this.tiles.values()].filter(t => t.sproutAt).map(t => ({ q: t.q, r: t.r })); }
  gwFree(et){ return et && !BLOCK(et.t) && !et.sproutAt && !et.ipaeAt && !et.millAt && !et.reapAt && !et.sunflowerAt && !et.eaveAt && !et.benchAt && !et.cricketAt && !et.coilAt && !et.grapeAt && !et.memilAt && !et.pipeAt && !et.halfAt && !et.burrowAt && !et.thawAt && !et.gateAt && !et.sculptAt && !et.deskAt && !et.roastAt && !et.pileAt && !et.tubAt && !et.mumAt && !et.circleAt && !et.drumAt && !et.nestAt && !et.swingAt && !et.canAt && !et.reelAt && !et.patAt && !et.mailAt && !et.gamAt && !et.bakAt && !et.melonAt && !et.cherry; }
  gwHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  gwFoes(t){ return this.units.filter(v => v.alive && v.side !== 'ally' && dist(v, t) <= 2); }
  gwGrowPick(t, taken){ const foes = this.units.filter(v => v.alive && v.side !== 'ally'); if(!foes.length) return null; const near = foes.sort((a, b) => dist(a, t) - dist(b, t))[0]; let best = null;
    for(const n of neighbors(t.q, t.r)){ const et = this.tile(n.q, n.r); if(!this.gwFree(et) || this.unitAt(n.q, n.r) || (taken && taken.has(n.q + ',' + n.r))) continue; const d = dist(n, near); if(d >= dist(t, near)) continue; if(!best || d < best.d) best = { q: n.q, r: n.r, d }; } return best ? { q: best.q, r: best.r } : null; }
  gwTick(why){ const X = this.gwX || 1; const rains = []; const D = this.duos.gogu ? 4 : 0; const list = [...this.tiles.values()].filter(t => t.sproutAt); let count = list.length;
    for(const t of list){ const side = why === 'now' ? 'ally' : this.gwHold(t); if(!side) continue;
      if(side === 'ally'){ const hits = []; for(const v of this.gwFoes(t)){ hits.push({ q: v.q, r: v.r }); this.damage(v, Math.round(3 * X) + D, ['봄비 찻잎'], null); this.stat.gwHit = (this.stat.gwHit || 0) + 1; if(v.alive && !v.boss) this.setSt(v, 'wet', 1); }
        let grow = null; if(count < 6){ grow = this.gwGrowPick(t); if(grow){ this.tile(grow.q, grow.r).sproutAt = true; count++; this.stat.gwGrow = (this.stat.gwGrow || 0) + 1; } }
        rains.push({ q: t.q, r: t.r, side, hits, grow }); }
      else { const hits = []; for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ hits.push({ q: v.q, r: v.r }); this.damage(v, 2, ['봄비 찻잎'], null); } rains.push({ q: t.q, r: t.r, side, hits, grow: null }); } }
    this.emit({ t: 'sprouts', list: this.gwList(), rains, born: [], why }); this.checkEnd(); }
  gwAim(){ const out = []; const taken = new Set(); let count = [...this.tiles.values()].filter(t => t.sproutAt).length; for(const t of this.tiles.values()){ if(!t.sproutAt || this.gwHold(t) !== 'ally') continue; let grow = null; if(count < 6){ grow = this.gwGrowPick(t, taken); if(grow){ taken.add(grow.q + ',' + grow.r); count++; } } out.push({ q: t.q, r: t.r, foes: this.gwFoes(t).map(v => ({ q: v.q, r: v.r })), grow }); } return out; }
  gwRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.sproutAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 청명 버들피리 부는 들판: 버들피리(♬) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 피리 소리가 퍼져요. 3칸 안에서 곁 2칸에 다른 적이 가장 많은 적(보스 아닌 쪽 먼저, 같으면 가까운 쪽)이 소리에 홀려 가장 가까운 다른 적(2칸 안)에게 부딪쳐요: 부딪힌 적 5×cmX, 홀린 적 3×cmX+느려짐(+4 합동 cheongmyeong). 부딪칠 적이 없으면 홀린 적 4×cmX+느려짐. 곁 1칸 아군은 가속 stat.cmHit, stat.cmHaste. 적이 잡으면 곁 아군 2. 'now'(버들피리 합주)는 모든 피리에서 바로
  cmList(){ return [...this.tiles.values()].filter(t => t.pipeAt).map(t => ({ q: t.q, r: t.r })); }
  cmHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  cmPick(t){ const foes = this.units.filter(w => w.alive && w.side !== 'ally'); let best = null; for(const v of foes){ if(dist(v, t) > 3) continue; const n = foes.filter(w => w !== v && dist(w, v) <= 2).length; const sc = (v.boss ? 0 : 100) + n * 10 - dist(v, t); if(!best || sc > best.sc) best = { v, sc }; } if(!best) return null; const v = best.v; const w = foes.filter(w => w !== v && dist(w, v) <= 2).sort((a, b) => dist(a, v) - dist(b, v))[0] || null; return { v, w }; }
  cmTick(why){ const X = this.cmX || 1; const tunes = []; const D = this.duos.cheongmyeong ? 4 : 0;
    for(const t of this.tiles.values()){ if(!t.pipeAt) continue; const side = why === 'now' ? 'ally' : this.cmHold(t); if(!side) continue;
      if(side === 'ally'){ for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ this.setSt(v, 'haste', 1); this.stat.cmHaste = (this.stat.cmHaste || 0) + 1; }
        const P = this.cmPick(t); if(!P){ tunes.push({ q: t.q, r: t.r, side, v: null, w: null, hits: [] }); continue; } const v = { q: P.v.q, r: P.v.r }; const w = P.w ? { q: P.w.q, r: P.w.r } : null; const hits = [v];
        if(P.w){ hits.push(w); this.damage(P.w, Math.round(5 * X) + D, ['버들피리'], null); this.stat.cmHit = (this.stat.cmHit || 0) + 1; this.damage(P.v, Math.round(3 * X) + D, ['버들피리'], null); }
        else this.damage(P.v, Math.round(4 * X) + D, ['버들피리'], null);
        this.stat.cmHit = (this.stat.cmHit || 0) + 1; if(P.v.alive && !P.v.boss) this.setSt(P.v, 'slow', 1);
        tunes.push({ q: t.q, r: t.r, side, v, w, hits }); }
      else { const hits = []; for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ hits.push({ q: v.q, r: v.r }); this.damage(v, 2, ['버들피리'], null); } tunes.push({ q: t.q, r: t.r, side, v: null, w: null, hits }); } }
    this.emit({ t: 'pipes', list: this.cmList(), tunes, born: [], why }); this.checkEnd(); }
  cmAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.pipeAt || this.cmHold(t) !== 'ally') continue; const P = this.cmPick(t); if(P) out.push({ q: t.q, r: t.r, v: { q: P.v.q, r: P.v.r }, w: P.w ? { q: P.w.q, r: P.w.r } : null }); } return out; }
  cmRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.pipeAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 춘분 해와 달이 반반인 마당: 해달 장대(◐) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 해와 달이 번갈아 비춰요. 홀수 라운드 낮(해): 3칸 안 적 모두 4×cbX(+4 합동 chunbun)+표식. 짝수 라운드 밤(달): 3칸 안 적 모두 2×cbX+느려짐, 곁 1칸 아군 3 회복+보호(보스는 피해만) stat.cbHit, stat.cbHeal. 적이 잡으면 곁 아군 2. 'now'(춘분 낮밤 하나)는 낮과 밤을 한꺼번에
  cbList(){ return [...this.tiles.values()].filter(t => t.halfAt).map(t => ({ q: t.q, r: t.r })); }
  cbHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  cbFoes(t){ return this.units.filter(v => v.alive && v.side !== 'ally' && dist(v, t) <= 3); }
  cbPhase(r){ return r % 2 ? 'day' : 'night'; }
  cbTick(why){ const X = this.cbX || 1; const shines = []; const D = this.duos.chunbun ? 4 : 0; const ph = why === 'now' ? 'both' : this.cbPhase(this.round);
    for(const t of this.tiles.values()){ if(!t.halfAt) continue; const side = why === 'now' ? 'ally' : this.cbHold(t); if(!side) continue;
      if(side === 'ally'){ const hits = [], heals = [];
        for(const v of this.cbFoes(t)){ if(!v.alive) continue; hits.push({ q: v.q, r: v.r });
          if(ph !== 'night'){ this.damage(v, Math.round(4 * X) + D, ['해'], null); this.stat.cbHit = (this.stat.cbHit || 0) + 1; if(v.alive && !v.boss) this.setSt(v, 'mark', 1); }
          if(ph !== 'day' && v.alive){ this.damage(v, Math.round(2 * X) + D, ['달'], null); this.stat.cbHit = (this.stat.cbHit || 0) + 1; if(v.alive && !v.boss) this.setSt(v, 'slow', 1); } }
        if(ph !== 'day') for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ this.heal(v, 3); this.setSt(v, 'guard', 1); heals.push({ q: v.q, r: v.r }); this.stat.cbHeal = (this.stat.cbHeal || 0) + 1; }
        shines.push({ q: t.q, r: t.r, side, ph, hits, heals }); }
      else { const hits = []; for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ hits.push({ q: v.q, r: v.r }); this.damage(v, 2, ['그림자'], null); } shines.push({ q: t.q, r: t.r, side, ph, hits, heals: [] }); } }
    this.emit({ t: 'halves', list: this.cbList(), shines, born: [], why, ph }); this.checkEnd(); }
  cbAim(){ const ph = this.cbPhase(this.round + 1); const out = []; for(const t of this.tiles.values()){ if(!t.halfAt || this.cbHold(t) !== 'ally') continue; out.push({ q: t.q, r: t.r, ph, foes: this.cbFoes(t).map(v => ({ q: v.q, r: v.r })) }); } return out; }
  cbRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.halfAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 경칩 개구리 깨는 논두렁: 개구리 굴(⍥) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 겨울잠 깬 개구리가 폴짝 뛰어나가요. 굴 4칸 안에서 곁에 다른 적이 가장 많이 모인 적(같으면 가까운 쪽)에게 내려앉아 그 적 5×gcX(+4 합동 gyeongchip), 그 곁 1칸 다른 적 3×gcX, 모두 느려짐(보스는 피해만) stat.gcHit, stat.gcLeap. 적이 잡으면 곁 아군 2. 'now'(개구리 합창)는 모든 굴에서 바로
  gcList(){ return [...this.tiles.values()].filter(t => t.burrowAt).map(t => ({ q: t.q, r: t.r })); }
  gcHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  gcPick(t){ const foes = this.units.filter(w => w.alive && w.side !== 'ally'); let best = null; for(const v of foes){ if(dist(v, t) > 4) continue; const n = foes.filter(w => w !== v && dist(w, v) <= 1).length; const sc = n * 10 - dist(v, t); if(!best || sc > best.sc) best = { v, sc }; } if(!best) return null; return { v: best.v, splash: foes.filter(w => w !== best.v && dist(w, best.v) <= 1) }; }
  gcTick(why){ const X = this.gcX || 1; const leaps = [];
    for(const t of this.tiles.values()){ if(!t.burrowAt) continue; const side = why === 'now' ? 'ally' : this.gcHold(t); if(!side) continue;
      if(side === 'ally'){ const P = this.gcPick(t); if(!P){ leaps.push({ q: t.q, r: t.r, side, to: null, hits: [] }); continue; } const to = { q: P.v.q, r: P.v.r }; const hits = [to]; this.stat.gcLeap = (this.stat.gcLeap || 0) + 1; const D = this.duos.gyeongchip ? 4 : 0;
        this.damage(P.v, Math.round(5 * X) + D, ['개구리'], null); this.stat.gcHit = (this.stat.gcHit || 0) + 1; if(P.v.alive && !P.v.boss) this.setSt(P.v, 'slow', 1);
        for(const w of P.splash){ if(!w.alive) continue; hits.push({ q: w.q, r: w.r }); this.damage(w, Math.round(3 * X) + D, ['개구리'], null); this.stat.gcHit = (this.stat.gcHit || 0) + 1; if(w.alive && !w.boss) this.setSt(w, 'slow', 1); }
        leaps.push({ q: t.q, r: t.r, side, to, hits }); }
      else { const hits = []; for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ hits.push({ q: v.q, r: v.r }); this.damage(v, 2, ['개구리'], null); } leaps.push({ q: t.q, r: t.r, side, to: null, hits }); } }
    this.emit({ t: 'burrows', list: this.gcList(), leaps, born: [], why }); this.checkEnd(); }
  gcAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.burrowAt || this.gcHold(t) !== 'ally') continue; const P = this.gcPick(t); if(P) out.push({ q: t.q, r: t.r, to: { q: P.v.q, r: P.v.r }, splash: P.splash.map(w => ({ q: w.q, r: w.r })) }); } return out; }
  gcRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.burrowAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 우수 얼음 풀리는 개울: 얼음 풀린 물구멍(⏚) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 봄 개울물이 솟아요. 3칸 안 적 모두 3×gsX(+4 합동 usu)+젖음 2, 그중 2~3칸 적은 물살에 한 칸 끌려와요(보스 제외) stat.gsHit. 곁 1칸 아군은 화상·느려짐을 씻고 2 회복 stat.gsClean. 적이 잡으면 곁 아군 2. 'now'(봄 개울 넘치기)는 모든 물구멍에서 바로
  gsList(){ return [...this.tiles.values()].filter(t => t.thawAt).map(t => ({ q: t.q, r: t.r })); }
  gsHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  gsFoes(t){ return this.units.filter(w => w.alive && w.side !== 'ally' && dist(w, t) <= 3); }
  gsTick(why){ const X = this.gsX || 1; const flows = [];
    for(const t of this.tiles.values()){ if(!t.thawAt) continue; const side = why === 'now' ? 'ally' : this.gsHold(t); if(!side) continue; const hits = [], cleans = [];
      if(side === 'ally'){ for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ delete v.st.burn; delete v.st.slow; this.heal(v, 2); cleans.push({ q: v.q, r: v.r }); this.stat.gsClean = (this.stat.gsClean || 0) + 1; }
        for(const w of this.gsFoes(t)){ const from = { q: w.q, r: w.r }; this.damage(w, Math.round(3 * X) + (this.duos.usu ? 4 : 0), ['봄 개울'], null); this.stat.gsHit = (this.stat.gsHit || 0) + 1; if(w.alive && !w.boss){ this.setSt(w, 'wet', 2); if(dist(w, t) >= 2) this.push(w, dirTo(w, t), 1, null, true); } hits.push({ q: from.q, r: from.r, to: { q: w.q, r: w.r } }); }
        flows.push({ q: t.q, r: t.r, side, hits, cleans }); }
      else { for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ hits.push({ q: v.q, r: v.r, to: { q: v.q, r: v.r } }); this.damage(v, 2, ['봄 개울'], null); } flows.push({ q: t.q, r: t.r, side, hits, cleans }); } }
    this.emit({ t: 'thaws', list: this.gsList(), flows, born: [], why }); this.checkEnd(); }
  gsAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.thawAt || this.gsHold(t) !== 'ally') continue; out.push({ q: t.q, r: t.r, foes: this.gsFoes(t).map(w => ({ q: w.q, r: w.r, pull: !w.boss && dist(w, t) >= 2 })) }); } return out; }
  gsRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.thawAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 입춘 대길 붙이는 한옥 대문: 입춘첩 붙은 대문(⛫) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 봄 복을 나눠요. 대문 3칸 안에서 곁에 적이 가장 많이 붙은 아군(같으면 체력 비율 낮은 쪽)에게 복이 내려 막기(guard)+2 회복 stat.mnGuard, 그 아군 곁 1칸 적 모두 5×mnX(+4 합동 ipchun)+표식(보스는 피해만) stat.mnHit. 곁에 적이 붙은 아군이 없으면 대문에 가장 가까운 아군 2칸 안 적 하나. 적이 잡으면 곁 아군 2. 'now'(입춘대길 건양다경)는 모든 대문에서 바로, 회복 4
  mnList(){ return [...this.tiles.values()].filter(t => t.gateAt).map(t => ({ q: t.q, r: t.r })); }
  mnHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  mnPick(t){ const foes = this.units.filter(w => w.alive && w.side !== 'ally'); let best = null;
    for(const v of this.units){ if(!v.alive || v.side !== 'ally' || dist(v, t) > 3) continue; const adj = foes.filter(w => dist(w, v) <= 1); const sc = adj.length * 10 - v.hp / v.maxhp; if(!best || sc > best.sc) best = { v, sc, adj }; }
    if(!best) return null; if(best.adj.length) return { v: best.v, foes: best.adj };
    const near = foes.filter(w => dist(w, best.v) <= 2).sort((a, b) => dist(a, best.v) - dist(b, best.v) || a.hp - b.hp).slice(0, 1); return { v: best.v, foes: near }; }
  mnTick(why){ const X = this.mnX || 1; const blesses = [];
    for(const t of this.tiles.values()){ if(!t.gateAt) continue; const side = why === 'now' ? 'ally' : this.mnHold(t); if(!side) continue;
      if(side === 'ally'){ const P = this.mnPick(t); if(!P){ blesses.push({ q: t.q, r: t.r, side, to: null, hits: [] }); continue; } this.setSt(P.v, 'guard', 1); this.heal(P.v, why === 'now' ? 4 : 2); this.stat.mnGuard = (this.stat.mnGuard || 0) + 1; const hits = [];
        for(const w of P.foes){ if(!w.alive) continue; hits.push({ q: w.q, r: w.r }); this.damage(w, Math.round(5 * X) + (this.duos.ipchun ? 4 : 0), ['입춘 복'], null); this.stat.mnHit = (this.stat.mnHit || 0) + 1; if(w.alive && !w.boss) this.setSt(w, 'mark', 2); }
        blesses.push({ q: t.q, r: t.r, side, to: { q: P.v.q, r: P.v.r }, hits }); }
      else { const hits = []; for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ hits.push({ q: v.q, r: v.r }); this.damage(v, 2, ['입춘 복'], null); } blesses.push({ q: t.q, r: t.r, side, to: null, hits }); } }
    this.emit({ t: 'gates', list: this.mnList(), blesses, born: [], why }); this.checkEnd(); }
  mnAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.gateAt || this.mnHold(t) !== 'ally') continue; const P = this.mnPick(t); if(P) out.push({ q: t.q, r: t.r, to: { q: P.v.q, r: P.v.r }, foes: P.foes.map(w => ({ q: w.q, r: w.r })) }); } return out; }
  mnRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.gateAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 대한 얼음 축제 열린 강가: 얼음 조각상(⛋) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 조각을 깎아 단계 +1(곁 아군 둘 이상이면 +2, t.jgStage 처음 2). 3이 되면 와장창 깨져 3칸 안 가까운 적 셋에게 얼음 조각이 날아가 6×jgX(+4 합동 daehan)+느려짐(보스는 피해만) stat.jgHit, 단계 1로. 깎을 때 stat.jgCarve. 적이 잡으면 단계 −1+곁 아군 2. 'now'(얼음 축제 불꽃)는 모든 조각상을 바로 깸
  jgList(){ return [...this.tiles.values()].filter(t => t.sculptAt).map(t => ({ q: t.q, r: t.r, st: t.jgStage || 2 })); }
  jgHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? (a >= 2 ? 'ally2' : 'ally') : f > a ? 'enemy' : null; }
  jgRays(t){ return this.units.filter(w => w.alive && w.side !== 'ally' && dist(w, t) <= 3).sort((a, b) => dist(a, t) - dist(b, t) || a.hp - b.hp).slice(0, 3).map(v => ({ path: [{ q: v.q, r: v.r }], v })); }
  jgTick(why){ const X = this.jgX || 1; const carves = [];
    for(const t of this.tiles.values()){ if(!t.sculptAt) continue; const hold = why === 'now' ? 'ally' : this.jgHold(t); if(!hold) continue;
      if(hold !== 'enemy'){ if(why === 'now') t.jgStage = 3; else { t.jgStage = Math.min(3, (t.jgStage || 2) + (hold === 'ally2' ? 2 : 1)); this.stat.jgCarve = (this.stat.jgCarve || 0) + 1; }
        if(t.jgStage >= 3){ const rays = this.jgRays(t); const hits = [];
          for(const R of rays){ const v = R.v; if(!v.alive) continue; hits.push({ q: v.q, r: v.r, path: R.path }); this.damage(v, Math.round(6 * X) + (this.duos.daehan ? 4 : 0), ['얼음 조각'], null); this.stat.jgHit = (this.stat.jgHit || 0) + 1; if(v.alive && !v.boss) this.setSt(v, 'slow', 1); }
          t.jgStage = 1; carves.push({ q: t.q, r: t.r, side: 'ally', st: 3, burst: true, hits }); }
        else carves.push({ q: t.q, r: t.r, side: 'ally', st: t.jgStage, burst: false, hits: [] }); }
      else { t.jgStage = Math.max(1, (t.jgStage || 2) - 1); const hits = []; for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ hits.push({ q: v.q, r: v.r, path: [] }); this.damage(v, 2, ['얼음 조각'], null); } carves.push({ q: t.q, r: t.r, side: 'enemy', st: t.jgStage, burst: false, hits }); } }
    this.emit({ t: 'sculpts', list: this.jgList(), carves, born: [], why }); this.checkEnd(); }
  jgAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.sculptAt) continue; const h = this.jgHold(t); if(h !== 'ally' && h !== 'ally2') continue; const nx = Math.min(3, (t.jgStage || 2) + (h === 'ally2' ? 2 : 1)); if(nx < 3) continue; out.push({ q: t.q, r: t.r, rays: this.jgRays(t).map(R => ({ path: R.path, hit: { q: R.v.q, r: R.v.r } })) }); } return out; }
  jgRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.sculptAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 소한 글 읽는 서당: 서안(⊞) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 천자문 한 글자를 소리 내어 읽어요. 글자는 천→지→현 차례로 돌아요(t.cjI). 천(하늘): 2~3칸 떨어진 적 모두 4×cjX. 지(땅): 곁 1칸 적 5×cjX+느려짐(보스는 피해만). 현(검을): 5칸 안 가장 먼 적 하나 7×cjX+표식(보스는 피해만). 합동 sohan +4. stat.cjHit, stat.cjRead. 적이 잡으면 곁 아군 2. 'now'(천자문 떼기)는 모든 서안이 세 글자를 한꺼번에
  cjList(){ return [...this.tiles.values()].filter(t => t.deskAt).map(t => ({ q: t.q, r: t.r, i: t.cjI || 0 })); }
  cjHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  cjFoes(t, i){ const fs = this.units.filter(w => w.alive && w.side !== 'ally'); if(i === 0) return fs.filter(w => dist(w, t) === 2 || dist(w, t) === 3); if(i === 1) return fs.filter(w => dist(w, t) <= 1); const far = fs.filter(w => dist(w, t) <= 5).sort((a, b) => dist(b, t) - dist(a, t) || b.hp - a.hp); return far.slice(0, 1); }
  cjTick(why){ const X = this.cjX || 1; const reads = []; const P = [4, 5, 7];
    for(const t of this.tiles.values()){ if(!t.deskAt) continue; const side = why === 'now' ? 'ally' : this.cjHold(t); if(!side) continue;
      if(side === 'ally'){ const list = why === 'now' ? [0, 1, 2] : [t.cjI || 0]; for(const i of list){ const hits = [];
          for(const w of this.cjFoes(t, i)){ if(!w.alive) continue; hits.push({ q: w.q, r: w.r }); this.damage(w, Math.round(P[i] * X) + (this.duos.sohan ? 4 : 0), ['천자문'], null); this.stat.cjHit = (this.stat.cjHit || 0) + 1; if(w.alive && !w.boss){ if(i === 1) this.setSt(w, 'slow', 1); if(i === 2) this.setSt(w, 'mark', 2); } }
          this.stat.cjRead = (this.stat.cjRead || 0) + 1; reads.push({ q: t.q, r: t.r, side, i, hits }); }
        if(why !== 'now') t.cjI = ((t.cjI || 0) + 1) % 3; }
      else { const hits = []; for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ hits.push({ q: v.q, r: v.r }); this.damage(v, 2, ['천자문'], null); } reads.push({ q: t.q, r: t.r, side, i: -1, hits }); } }
    this.emit({ t: 'desks', list: this.cjList(), reads, born: [], why }); this.checkEnd(); }
  cjAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.deskAt || this.cjHold(t) !== 'ally') continue; const i = t.cjI || 0; out.push({ q: t.q, r: t.r, i, foes: this.cjFoes(t, i).map(w => ({ q: w.q, r: w.r })) }); } return out; }
  cjRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.deskAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 대설 군고구마 익는 장터: 군고구마 통(⛀) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 통에서 막 구운 군고구마를 4칸 안에서 체력이 가장 모자란 아군에게 던져 4 회복(now 6) stat.grHeal, 그 아군 3칸 안 가까운 적 둘에게 뜨거운 김 4×grX(+4 합동 daeseol)+화상 1(보스는 피해만) stat.grHit. 적이 곁에 더 많으면 곁 아군 2. 'now'(군고구마 한 솥)는 모든 통이 아군 편으로 바로
  grList(){ return [...this.tiles.values()].filter(t => t.roastAt).map(t => ({ q: t.q, r: t.r })); }
  grHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  grPick(t){ let best = null; for(const v of this.units){ if(!v.alive || v.side !== 'ally' || dist(v, t) > 4) continue; const k = v.hp / v.maxhp; if(!best || k < best.k || (k === best.k && dist(v, t) < dist(best.v, t))) best = { v, k }; } if(!best) return null; const v = best.v; const foes = this.units.filter(w => w.alive && w.side !== 'ally' && dist(w, v) <= 3).sort((a, b) => dist(a, v) - dist(b, v) || a.hp - b.hp).slice(0, 2); return { v, foes }; }
  grTick(why){ const X = this.grX || 1; const tosses = [];
    for(const t of this.tiles.values()){ if(!t.roastAt) continue; const side = why === 'now' ? 'ally' : this.grHold(t); if(!side) continue;
      if(side === 'ally'){ const P = this.grPick(t); if(!P){ tosses.push({ q: t.q, r: t.r, side, to: null, hits: [] }); continue; } this.heal(P.v, why === 'now' ? 6 : 4); this.stat.grHeal = (this.stat.grHeal || 0) + 1; const hits = [];
        for(const w of P.foes){ hits.push({ q: w.q, r: w.r }); this.damage(w, Math.round(4 * X) + (this.duos.daeseol ? 4 : 0), ['군고구마 김'], null); this.stat.grHit = (this.stat.grHit || 0) + 1; if(w.alive && !w.boss) this.setSt(w, 'burn', 1); }
        tosses.push({ q: t.q, r: t.r, side, to: { q: P.v.q, r: P.v.r }, hits }); }
      else { const hits = []; for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ hits.push({ q: v.q, r: v.r }); this.damage(v, 2, ['군고구마 김'], null); } tosses.push({ q: t.q, r: t.r, side, to: null, hits }); } }
    this.emit({ t: 'roasts', list: this.grList(), tosses, born: [], why }); this.checkEnd(); }
  grAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.roastAt || this.grHold(t) !== 'ally') continue; const P = this.grPick(t); if(P) out.push({ q: t.q, r: t.r, to: { q: P.v.q, r: P.v.r }, foes: P.foes.map(w => ({ q: w.q, r: w.r })) }); } return out; }
  grRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.roastAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 소설 첫눈 오는 기와 골목: 눈 더미(⬣) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 눈덩이를 굴려요. 여섯 방향 중 가장 가까이 적이 걸리는 줄(6칸, 바위에서 멈춤, 아군은 넘어감)로 굴러가 처음 만난 적에게 (2+굴러간 칸)×sbX(+4 합동 soseol) 피해, 4칸 넘게 구르면 기절(보스는 느려짐). 곁 아군 stat.sbRoll. 적이 곁에 더 많으면 아군 쪽으로 굴러 3 피해. 'now'(함박눈 눈싸움)는 모든 더미가 아군 편으로 바로
  sbList(){ return [...this.tiles.values()].filter(t => t.pileAt).map(t => ({ q: t.q, r: t.r })); }
  sbHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  sbLine(t, side){ let best = null; for(let d = 0; d < 6; d++){ const path = []; let c = { q: t.q, r: t.r }; for(let k = 1; k <= 6; k++){ const n = { q: c.q + DIRS[d][0], r: c.r + DIRS[d][1] }; const nt = this.tile(n.q, n.r); if(!nt || BLOCK(nt.t)) break; path.push(n); const u = this.unitAt(n.q, n.r); if(u && u.alive && (side === 'ally' ? u.side !== 'ally' : u.side === 'ally')){ if(!best || path.length < best.path.length) best = { d, path: [...path], v: u }; break; } c = n; } } return best; }
  sbTick(why){ const X = this.sbX || 1; const rolls = [];
    for(const t of this.tiles.values()){ if(!t.pileAt) continue; const side = why === 'now' ? 'ally' : this.sbHold(t); if(!side) continue; const L = this.sbLine(t, side);
      if(side === 'ally') for(const w of this.units) if(w.alive && w.side === 'ally' && dist(w, t) <= 1) this.stat.sbRoll = (this.stat.sbRoll || 0) + 1;
      if(!L){ rolls.push({ q: t.q, r: t.r, side, path: [], hit: null, n: 0 }); continue; } const v = L.v, n = L.path.length;
      if(side === 'ally'){ this.damage(v, Math.round((2 + n) * X) + (this.duos.soseol ? 4 : 0), ['눈덩이'], null); this.stat.sbHit = (this.stat.sbHit || 0) + 1; if(v.alive && n >= 4) this.setSt(v, v.boss ? 'slow' : 'stun', 1); }
      else this.damage(v, 3, ['눈덩이'], null);
      rolls.push({ q: t.q, r: t.r, side, path: L.path, hit: { q: v.q, r: v.r }, n }); }
    this.emit({ t: 'piles', list: this.sbList(), rolls, born: [], why }); this.checkEnd(); }
  sbAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.pileAt || this.sbHold(t) !== 'ally') continue; const L = this.sbLine(t, 'ally'); if(L) out.push({ q: t.q, r: t.r, path: L.path, hit: { q: L.v.q, r: L.v.r }, n: L.path.length }); } return out; }
  sbRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.pileAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 입동 김장하는 장독대: 김장 대야(❖) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 품앗이 줄이 김장 양념을 돌려요. 대야 곁 아군부터 서로 붙어 선 아군 줄(최대 4명)을 따라 양념이 건너가, 줄 아군에서 2칸 안 적마다 (2+줄 길이)×kjX(+4 합동 ipdong) 피해+화끈(화상 1, 보스는 피해만). 적이 곁에 더 많으면 곁 아군 2 피해. 'now'(김장 잔치)는 모든 대야가 줄 길이 4로 바로
  kjList(){ return [...this.tiles.values()].filter(t => t.tubAt).map(t => ({ q: t.q, r: t.r })); }
  kjHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  kjChain(t){ const al = this.units.filter(v => v.alive && v.side === 'ally'); const seen = new Set(); const q = al.filter(v => dist(v, t) <= 1); const out = []; for(const v of q){ seen.add(v.uid); }
    while(q.length && out.length < 4){ const v = q.shift(); out.push(v); for(const w of al) if(!seen.has(w.uid) && dist(w, v) <= 1){ seen.add(w.uid); q.push(w); } } return out; }
  kjFoes(chain, side){ const set = new Set(); const out = []; for(const c of chain) for(const v of this.units) if(v.alive && v.side !== side && dist(v, c) <= 2 && !set.has(v.uid)){ set.add(v.uid); out.push(v); } return out; }
  kjTick(why){ const X = this.kjX || 1; const passes = [];
    for(const t of this.tiles.values()){ if(!t.tubAt) continue; const side = why === 'now' ? 'ally' : this.kjHold(t); if(!side) continue; const hits = [];
      if(side === 'ally'){ const chain = this.kjChain(t); const n = why === 'now' ? 4 : chain.length; this.stat.kjChain = Math.max(this.stat.kjChain || 0, n);
        const fs = this.kjFoes(chain, 'ally'); if(why === 'now') for(const v of this.units) if(v.alive && v.side !== 'ally' && dist(v, t) <= 2 && !fs.includes(v)) fs.push(v);
        for(const v of fs){ hits.push({ q: v.q, r: v.r }); this.damage(v, Math.round((2 + n) * X) + (this.duos.ipdong ? 4 : 0), ['김장 양념'], null); this.stat.kjHit = (this.stat.kjHit || 0) + 1; if(v.alive && !v.boss) this.setSt(v, 'burn', 1); }
        passes.push({ q: t.q, r: t.r, side, n, chain: chain.map(c => ({ q: c.q, r: c.r })), hits }); }
      else { for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ hits.push({ q: v.q, r: v.r }); this.damage(v, 2, ['김장 양념'], null); } passes.push({ q: t.q, r: t.r, side, n: 0, chain: [], hits }); } }
    this.emit({ t: 'tubs', list: this.kjList(), passes, born: [], why }); this.checkEnd(); }
  kjAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.tubAt || this.kjHold(t) !== 'ally') continue; const chain = this.kjChain(t); out.push({ q: t.q, r: t.r, n: chain.length, chain: chain.map(c => ({ q: c.q, r: c.r })), foes: this.kjFoes(chain, 'ally').map(v => ({ q: v.q, r: v.r })) }); } return out; }
  kjRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.tubAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 상강 서리 내린 국화 정원: 서리 국화(✾) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 서리가 한 칸씩 넓게 퍼져요(반지름 1→2→3). 서리 범위 안(국화 칸 제외) 적 3×gkX(+4 합동 sanggang) 피해+느려짐(보스는 피해만), 범위 안 아군은 보호막. 적이 곁에 더 많으면 서리가 한 칸 녹아 줄고 곁 아군 2 피해. 'now'(서리꽃 만개)는 모든 국화가 반지름 3으로 바로
  gkList(){ return [...this.tiles.values()].filter(t => t.mumAt).map(t => ({ q: t.q, r: t.r, R: t.frostR || 0 })); }
  gkHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  gkTick(why){ const X = this.gkX || 1; const blooms = [];
    for(const t of this.tiles.values()){ if(!t.mumAt) continue; const side = why === 'now' ? 'ally' : this.gkHold(t); if(!side) continue; const hits = [], guards = [];
      if(side === 'ally'){ t.frostR = why === 'now' ? 3 : Math.min(3, (t.frostR || 0) + 1); const R = t.frostR;
        for(const v of this.units){ if(!v.alive || dist(v, t) > R || dist(v, t) < 1) continue;
          if(v.side === 'ally'){ this.setSt(v, 'guard', 1); guards.push({ q: v.q, r: v.r }); this.stat.gkGuard = (this.stat.gkGuard || 0) + 1; }
          else { hits.push({ q: v.q, r: v.r }); this.damage(v, Math.round(3 * X) + (this.duos.sanggang ? 4 : 0), ['서리'], null); this.stat.gkHit = (this.stat.gkHit || 0) + 1; if(v.alive && !v.boss) this.setSt(v, 'slow', 1); } }
        blooms.push({ q: t.q, r: t.r, side, R, hits, guards }); }
      else { t.frostR = Math.max(0, (t.frostR || 0) - 1); for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ hits.push({ q: v.q, r: v.r }); this.damage(v, 2, ['서리'], null); } blooms.push({ q: t.q, r: t.r, side, R: t.frostR, hits, guards }); } }
    this.emit({ t: 'mums', list: this.gkList(), blooms, born: [], why }); this.checkEnd(); }
  gkAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.mumAt || this.gkHold(t) !== 'ally') continue; const R = Math.min(3, (t.frostR || 0) + 1); const foes = this.units.filter(v => v.alive && v.side !== 'ally' && dist(v, t) <= R && dist(v, t) >= 1).map(v => ({ q: v.q, r: v.r })); out.push({ q: t.q, r: t.r, R, foes }); } return out; }
  gkRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.mumAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 추석 보름달 강강술래 언덕: 달맞이 원(✪) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 강강술래가 한 바퀴 돌아요. 원 2칸 안 적 4×ggX(+4 합동 chuseok) 피해+원을 따라 한 칸(60도) 빙글 옮겨져요(보스·막힌 칸은 제자리). 곁 아군은 빨라져요. 적이 곁에 더 많으면 곁 아군 3 피해. 'now'(강강술래 한마당)는 모든 원이 아군 편으로 바로
  ggList(){ return [...this.tiles.values()].filter(t => t.circleAt).map(t => ({ q: t.q, r: t.r })); }
  ggHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  ggRot(t, v){ const dq = v.q - t.q, dr = v.r - t.r; return { q: t.q - dr, r: t.r + dq + dr }; }
  ggTick(why){ const X = this.ggX || 1; const spins = [];
    for(const t of this.tiles.values()){ if(!t.circleAt) continue; const side = why === 'now' ? 'ally' : this.ggHold(t); if(!side) continue; const hits = [], dancers = [];
      if(side === 'ally'){ for(const w of this.units) if(w.alive && w.side === 'ally' && dist(w, t) <= 1){ this.setSt(w, 'haste', 1); dancers.push({ q: w.q, r: w.r }); this.stat.ggDance = (this.stat.ggDance || 0) + 1; }
        const foes = this.units.filter(v => v.alive && v.side !== 'ally' && dist(v, t) <= 2 && dist(v, t) >= 1);
        for(const v of foes){ const from = { q: v.q, r: v.r }; this.damage(v, Math.round(4 * X) + (this.duos.chuseok ? 4 : 0), ['강강술래'], null); this.stat.ggHit = (this.stat.ggHit || 0) + 1; let to = null;
          if(v.alive && !v.boss){ const n = this.ggRot(t, v); const nt = this.tile(n.q, n.r); if(nt && !BLOCK(nt.t) && !this.unitAt(n.q, n.r)){ v.face = dirTo(v, n); v.q = n.q; v.r = n.r; to = { q: n.q, r: n.r }; this.emit({ t: 'blink', uid: v.uid, q: v.q, r: v.r, face: v.face }); } }
          hits.push({ from, to }); } }
      else for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ hits.push({ from: { q: v.q, r: v.r }, to: null }); this.damage(v, 3, ['강강술래'], null); }
      spins.push({ q: t.q, r: t.r, side, hits, dancers }); }
    this.emit({ t: 'circles', list: this.ggList(), spins, born: [], why }); this.checkEnd(); }
  ggAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.circleAt || this.ggHold(t) !== 'ally') continue; const foes = this.units.filter(v => v.alive && v.side !== 'ally' && dist(v, t) <= 2 && dist(v, t) >= 1).map(v => { let to = null; if(!v.boss){ const n = this.ggRot(t, v); const nt = this.tile(n.q, n.r); if(nt && !BLOCK(nt.t) && !this.unitAt(n.q, n.r)) to = n; } return { q: v.q, r: v.r, to }; }); out.push({ q: t.q, r: t.r, foes }); } return out; }
  ggRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.circleAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 백중 호미씻이 잔치 마당: 풍물 북(⊜) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 장단이 한 마디씩 빨라져요(1→2→3). 2칸 안 적 (2+장단)×pmX(+4 합동 baekjung) 피해, 곁 아군 2 회복. 장단 3(한마당)이면 적 기절(보스 느려짐) 후 장단 1로. 적이 곁에 더 많으면 장단 0으로 끊기고 곁 아군 2 피해. 'now'(풍물 한마당)는 모든 북이 장단 3으로 바로
  pmList(){ return [...this.tiles.values()].filter(t => t.drumAt).map(t => ({ q: t.q, r: t.r, beat: t.pmBeat || 0 })); }
  pmHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  pmTick(why){ const X = this.pmX || 1; const beats = [];
    for(const t of this.tiles.values()){ if(!t.drumAt) continue; const side = why === 'now' ? 'ally' : this.pmHold(t); if(!side) continue; const hits = [], heals = [];
      if(side === 'ally'){ t.pmBeat = why === 'now' ? 3 : Math.min(3, (t.pmBeat || 0) + 1); const big = t.pmBeat >= 3;
        for(const v of this.units){ if(!v.alive || dist(v, t) > 2) continue;
          if(v.side === 'ally'){ if(dist(v, t) <= 1){ this.heal(v, 2); heals.push({ q: v.q, r: v.r }); this.stat.pmHeal = (this.stat.pmHeal || 0) + 1; } }
          else { hits.push({ q: v.q, r: v.r }); this.damage(v, Math.round((2 + t.pmBeat) * X) + (this.duos.baekjung ? 4 : 0), ['풍물'], null); this.stat.pmHit = (this.stat.pmHit || 0) + 1; if(big && v.alive) this.setSt(v, v.boss ? 'slow' : 'stun', 1); } }
        beats.push({ q: t.q, r: t.r, side, beat: t.pmBeat, big, hits, heals }); if(big) t.pmBeat = 1; }
      else { t.pmBeat = 0; for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ hits.push({ q: v.q, r: v.r }); this.damage(v, 2, ['풍물'], null); } beats.push({ q: t.q, r: t.r, side, beat: 0, big: false, hits, heals }); } }
    this.emit({ t: 'drums', list: this.pmList(), beats, born: [], why }); this.checkEnd(); }
  pmAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.drumAt || this.pmHold(t) !== 'ally') continue; const beat = Math.min(3, (t.pmBeat || 0) + 1); const zone = []; for(const u of this.tiles.values()) if(dist(u, t) <= 2 && dist(u, t) > 0 && !BLOCK(u.t)) zone.push({ q: u.q, r: u.r }); const foes = this.units.filter(v => v.alive && v.side !== 'ally' && dist(v, t) <= 2).map(v => ({ q: v.q, r: v.r })); out.push({ q: t.q, r: t.r, beat, zone, foes }); } return out; }
  pmRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.drumAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 칠석 오작교 은하수 강: 까치 둥지(⋈) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 까치 떼가 날아가 5칸 안(곁 1칸 밖) 가장 먼 적을 물어 와요. 5×okX(+4 합동 chilseok) 피해+둥지 쪽으로 2칸 끌어오기(보스는 피해만), 곁 아군은 보호막. 적이 곁에 더 많으면 가장 먼 아군 3 피해. 'now'(오작교 잇기)는 모든 둥지가 아군 편으로 바로
  okList(){ return [...this.tiles.values()].filter(t => t.nestAt).map(t => ({ q: t.q, r: t.r })); }
  okHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  okTarget(t, side){ const tg = this.units.filter(v => v.alive && (side === 'ally' ? v.side !== 'ally' : v.side === 'ally') && dist(v, t) >= 2 && dist(v, t) <= 5); if(!tg.length) return null; return tg.reduce((b, v) => (dist(v, t) > dist(b, t) || (dist(v, t) === dist(b, t) && v.hp > b.hp)) ? v : b); }
  okTick(why){ const X = this.okX || 1; const flights = [];
    for(const t of this.tiles.values()){ if(!t.nestAt) continue; const side = why === 'now' ? 'ally' : this.okHold(t); if(!side) continue; const v = this.okTarget(t, side); const guards = [];
      if(side === 'ally') for(const w of this.units) if(w.alive && w.side === 'ally' && dist(w, t) <= 1){ this.setSt(w, 'guard', 1); guards.push({ q: w.q, r: w.r }); this.stat.okGuard = (this.stat.okGuard || 0) + 1; }
      if(!v){ flights.push({ q: t.q, r: t.r, side, tgt: null, to: null, guards }); continue; } const from = { q: v.q, r: v.r };
      if(side === 'ally'){ this.damage(v, Math.round(5 * X) + (this.duos.chilseok ? 4 : 0), ['까치'], null); this.stat.okHit = (this.stat.okHit || 0) + 1; if(v.alive && !v.boss) this.push(v, dirTo(v, t), 2, null, true); }
      else this.damage(v, 3, ['까치'], null);
      flights.push({ q: t.q, r: t.r, side, tgt: from, to: { q: v.q, r: v.r }, guards }); }
    this.emit({ t: 'nests', list: this.okList(), flights, born: [], why }); this.checkEnd(); }
  okAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.nestAt || this.okHold(t) !== 'ally') continue; const v = this.okTarget(t, 'ally'); if(!v) continue; const path = []; if(!v.boss){ const d = dirTo(v, t); let c = { q: v.q, r: v.r }; for(let k = 0; k < 2; k++){ const n = { q: c.q + DIRS[d][0], r: c.r + DIRS[d][1] }; const nt = this.tile(n.q, n.r); if(!nt || BLOCK(nt.t) || this.unitAt(n.q, n.r)) break; path.push(n); c = n; } } out.push({ q: t.q, r: t.r, tgt: { q: v.q, r: v.r }, path }); } return out; }
  okRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.nestAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 단오 그네 뛰는 창포 마을: 그네(⊼) 곁 1칸(그네 위 포함)에 아군이 있고 적보다 적지 않으면 라운드마다 그네를 힘껏 밀어요. 그러면 그네 줄 따라 좌우(DIRS 0·3) 5칸(바위에서 멈춤) 안 적 4×swX(+4 합동 dano)+둔화(보스는 피해만), 곁 아군은 빨라짐. 적이 곁에 더 많으면 그 줄의 아군 3 피해. 'now'(단오 큰 그네)는 모든 그네가 아군 편으로 바로
  swHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  swLine(t){ const out = []; for(const d of [0, 3]) for(let k = 1; k <= 5; k++){ const h = { q: t.q + DIRS[d][0] * k, r: t.r + DIRS[d][1] * k }; const tt = this.tile(h.q, h.r); if(!tt || BLOCK(tt.t)) break; out.push({ q: h.q, r: h.r, d }); } return out; }
  swList(){ return [...this.tiles.values()].filter(t => t.swingAt).map(t => ({ q: t.q, r: t.r, ride: this.swHold(t) })); }
  swTick(why){ const X = this.swX || 1; const swings = [];
    for(const t of this.tiles.values()){ if(!t.swingAt) continue; const side = why === 'now' ? 'ally' : this.swHold(t); if(!side) continue; const hits = [];
      for(const h of this.swLine(t)){ const v = this.unitAt(h.q, h.r); if(!v || !v.alive) continue;
        if(side === 'ally' && v.side !== 'ally'){ hits.push({ q: v.q, r: v.r }); this.damage(v, Math.round(4 * X) + (this.duos.dano ? 4 : 0), ['그네'], null); this.stat.swHit = (this.stat.swHit || 0) + 1; if(v.alive && !v.boss) this.setSt(v, 'slow', 1); }
        else if(side === 'enemy' && v.side === 'ally'){ hits.push({ q: v.q, r: v.r }); this.damage(v, 3, ['그네'], null); } }
      if(side === 'ally') for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ this.setSt(v, 'haste', 1); this.stat.swRide = (this.stat.swRide || 0) + 1; }
      swings.push({ q: t.q, r: t.r, side, hits }); }
    this.emit({ t: 'swings', list: this.swList(), swings, born: [], why }); this.checkEnd(); }
  swAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.swingAt || this.swHold(t) !== 'ally') continue; const line = this.swLine(t); out.push({ q: t.q, r: t.r, line, foes: line.map(h => this.unitAt(h.q, h.r)).filter(w => w && w.alive && w.side !== 'ally').map(w => ({ q: w.q, r: w.r })) }); } return out; }
  swRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.swingAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 봄비 내리는 모내기 논: 비구름(⛆에서 시작, battle.bmClouds() 지연 생성)은 곁 1칸(구름 아래 포함)에 아군이 있고 적보다 적지 않으면 라운드마다 가장 가까운 적 쪽으로 한 칸 흘러가 봄비를 뿌려요. 구름 아래와 둘레 1칸 적 4×bmX(+4 합동 monae)+젖음+둔화(보스는 피해만), 아군 3 회복. 적이 곁에 더 많으면 가장 가까운 아군 쪽으로 흘러가 아군 2 피해. 'now'(봄비 한 줄기)는 모든 구름이 아군 편으로 바로
  bmClouds(){ if(!this._bmc){ this._bmc = []; let id = 0; for(const t of this.tiles.values()) if(t.bmStart) this._bmc.push({ id: id++, q: t.q, r: t.r }); } return this._bmc; }
  bmHold(c){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, c) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  bmStep(c, side){ if(!side) return { q: c.q, r: c.r }; const tg = this.units.filter(v => v.alive && (side === 'ally' ? v.side !== 'ally' : v.side === 'ally')); if(!tg.length) return { q: c.q, r: c.r }; const t = tg.reduce((b, v) => dist(v, c) < dist(b, c) ? v : b); if(dist(t, c) <= 1) return { q: c.q, r: c.r };
    let best = { q: c.q, r: c.r }, bd = dist(t, c); for(const n of neighbors(c.q, c.r)){ if(!this.tile(n.q, n.r)) continue; if(this.bmClouds().some(o => o !== c && o.q === n.q && o.r === n.r)) continue; const d = dist(t, n); if(d < bd){ bd = d; best = n; } } return { q: best.q, r: best.r }; }
  bmList(){ return this.bmClouds().map(c => ({ id: c.id, q: c.q, r: c.r, next: this.bmStep(c, this.bmHold(c)) })); }
  bmTick(why){ const X = this.bmX || 1; const rains = [];
    for(const c of this.bmClouds()){ const side = why === 'now' ? 'ally' : this.bmHold(c); if(!side) continue; const from = { q: c.q, r: c.r }; const st = this.bmStep(c, side); c.q = st.q; c.r = st.r; const hits = [], heals = [];
      for(const v of this.units.filter(v => v.alive && dist(v, c) <= 1)){
        if(side === 'ally'){ if(v.side === 'ally'){ this.heal(v, 3); heals.push({ q: v.q, r: v.r }); this.stat.bmHeal = (this.stat.bmHeal || 0) + 1; } else { hits.push({ q: v.q, r: v.r }); this.damage(v, Math.round(4 * X) + (this.duos.monae ? 4 : 0), ['봄비'], null); this.stat.bmHit = (this.stat.bmHit || 0) + 1; if(v.alive && !v.boss){ this.setSt(v, 'wet', 2); this.setSt(v, 'slow', 1); } } }
        else if(v.side === 'ally'){ hits.push({ q: v.q, r: v.r }); this.damage(v, 2, ['봄비'], null); } }
      rains.push({ id: c.id, from, q: c.q, r: c.r, side, hits, heals }); }
    this.emit({ t: 'bmrain', list: this.bmList(), rains, born: [], why }); this.checkEnd(); }
  bmAim(){ const out = []; for(const c of this.bmClouds()){ if(this.bmHold(c) !== 'ally') continue; const n = this.bmStep(c, 'ally'); out.push({ q: c.q, r: c.r, next: n, zone: [...this.tiles.values()].filter(z => dist(z, n) <= 1).map(z => ({ q: z.q, r: z.r })), foes: this.units.filter(v => v.alive && v.side !== 'ally' && dist(v, n) <= 1).map(v => ({ q: v.q, r: v.r })) }); } return out; }
  bmRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const c of this.bmClouds()) if(dist(c, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 정월 대보름 쥐불놀이 들판: 쥐불 깡통(❂) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 깡통이 빙빙 돌며 불 바퀴를 그려요. 반지름 R = 1 + 곁 아군 수(최대 3). R칸 안 적 4×jbX(+4 합동 daeboreum)+화상(보스는 피해만), 곁 아군은 보호막. 적이 곁에 더 많으면 곁 아군 2 피해+화상. 'now'(대보름 불 바퀴)는 모든 깡통이 반지름 3으로 바로
  jbList(){ return [...this.tiles.values()].filter(t => t.canAt).map(t => ({ q: t.q, r: t.r, R: this.jbHold(t) === 'ally' ? this.jbR(t) : 0 })); }
  jbHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  jbR(t){ return 1 + Math.min(2, this.units.filter(v => v.alive && !v.boss && v.side === 'ally' && dist(v, t) <= 1).length); }
  jbTick(why){ const X = this.jbX || 1; const whirls = [];
    for(const t of this.tiles.values()){ if(!t.canAt) continue; const side = why === 'now' ? 'ally' : this.jbHold(t); if(!side) continue; const R = why === 'now' ? 3 : side === 'ally' ? this.jbR(t) : 1; const hits = [], warms = [];
      if(side === 'ally'){ for(const v of this.units.filter(v => v.alive && v.side !== 'ally' && dist(v, t) <= R && !(v.q === t.q && v.r === t.r))){ hits.push({ q: v.q, r: v.r }); this.damage(v, Math.round(4 * X) + (this.duos.daeboreum ? 4 : 0), ['쥐불'], null); this.stat.jbHit = (this.stat.jbHit || 0) + 1; if(v.alive && !v.boss) this.setSt(v, 'burn', 2); }
        for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ this.setSt(v, 'guard', 1); warms.push({ q: v.q, r: v.r }); this.stat.jbWarm = (this.stat.jbWarm || 0) + 1; } }
      else for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ hits.push({ q: v.q, r: v.r }); this.damage(v, 2, ['쥐불'], null); if(v.alive) this.setSt(v, 'burn', 1); }
      whirls.push({ q: t.q, r: t.r, side, R, hits, warms }); }
    this.emit({ t: 'cans', list: this.jbList(), whirls, born: [], why }); this.checkEnd(); }
  jbAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.canAt || this.jbHold(t) !== 'ally') continue; const R = this.jbR(t); out.push({ q: t.q, r: t.r, R, zone: [...this.tiles.values()].filter(z => dist(z, t) <= R && dist(z, t) >= 1 && !BLOCK(z.t)).map(z => ({ q: z.q, r: z.r })), foes: this.units.filter(v => v.alive && v.side !== 'ally' && dist(v, t) <= R && dist(v, t) >= 1).map(v => ({ q: v.q, r: v.r })) }); } return out; }
  jbRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.canAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 2 : 1; return Math.max(-4, sc); }
  // 설날 연날리기 강둑: 얼레(⚐) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 방패연이 얼레에서 2칸 떨어진 자리로 내리꽂혀요. 연은 여섯 방향 두 칸 자리 중 적이 가장 많은 곳으로(같으면 DIRS[round%6]부터 시계 방향). 꽂힌 자리와 둘레 1칸의 적 5×yeonX(+4 합동 seollal)+둔화(보스는 피해만), 아군은 빨라짐. 적이 곁에 더 많으면 그 자리 아군 3 피해. 'now'(설날 연 잔치)는 모든 얼레가 지금 바로
  yeonSpot(t, rd, side){ let best = null, bn = -1; for(let i = 0; i < 6; i++){ const d = DIRS[(((rd + i) % 6) + 6) % 6]; const sp = { q: t.q + d[0] * 2, r: t.r + d[1] * 2 }; const n = side ? this.units.filter(v => v.alive && (side === 'ally' ? v.side !== 'ally' : v.side === 'ally') && dist(v, sp) <= 1).length : 0; if(n > bn){ bn = n; best = sp; } } return best; }
  yeonList(){ return [...this.tiles.values()].filter(t => t.reelAt).map(t => ({ q: t.q, r: t.r, next: this.yeonSpot(t, this.round + 1, this.yeonHold(t) || 'ally') })); }
  yeonHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  yeonTick(why){ const X = this.yeonX || 1; const dives = [];
    for(const t of this.tiles.values()){ if(!t.reelAt) continue; const side = why === 'now' ? 'ally' : this.yeonHold(t); if(!side) continue; const sp = this.yeonSpot(t, this.round, side); const hits = [], rides = [];
      for(const v of this.units.filter(v => v.alive && dist(v, sp) <= 1)){
        if(side === 'ally'){ if(v.side === 'ally'){ this.setSt(v, 'haste', 1); rides.push({ q: v.q, r: v.r }); this.stat.yeonRide = (this.stat.yeonRide || 0) + 1; } else { hits.push({ q: v.q, r: v.r }); this.damage(v, Math.round(5 * X) + (this.duos.seollal ? 4 : 0), ['방패연'], null); this.stat.yeonHit = (this.stat.yeonHit || 0) + 1; if(v.alive && !v.boss) this.setSt(v, 'slow', 1); } }
        else if(v.side === 'ally'){ hits.push({ q: v.q, r: v.r }); this.damage(v, 3, ['방패연'], null); } }
      dives.push({ q: t.q, r: t.r, spot: sp, side, hits, rides }); }
    this.emit({ t: 'yeons', list: this.yeonList(), dives, born: [], why }); this.checkEnd(); }
  yeonAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.reelAt || this.yeonHold(t) !== 'ally') continue; const sp = this.yeonSpot(t, this.round + 1, 'ally'); out.push({ q: t.q, r: t.r, spot: sp, zone: [...this.tiles.values()].filter(z => dist(z, sp) <= 1).map(z => ({ q: z.q, r: z.r })), foes: this.units.filter(v => v.alive && v.side !== 'ally' && dist(v, sp) <= 1).map(v => ({ q: v.q, r: v.r })) }); } return out; }
  yeonRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()){ if(!t.reelAt) continue; if(dist(t, p) <= 1) sc -= 1; if(u.side !== 'ally' && this.yeonHold(t) === 'ally' && dist(this.yeonSpot(t, this.round + 1, 'ally'), p) <= 1) sc += 2; } return Math.max(-3, sc); }
  // 동지 팥죽 끓는 부엌: 가마솥(⊗) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 팥죽을 휘휘 뿌려요. 2칸 안 적 4×patX(+4 합동 dongji)+솥에서 먼 쪽으로 1칸 밀기(보스는 피해만), 곁 1칸 아군 3 회복. 적이 곁에 더 많으면 곁 아군 2 피해. 'now'(동지 팥죽 잔치)는 모든 솥이 바로 뿌려요
  patList(){ return [...this.tiles.values()].filter(t => t.patAt).map(t => ({ q: t.q, r: t.r })); }
  patHold(t){ let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } return a > 0 && a >= f ? 'ally' : f > a ? 'enemy' : null; }
  patTick(why){ const X = this.patX || 1; const splashes = [];
    for(const t of this.tiles.values()){ if(!t.patAt) continue; const side = why === 'now' ? 'ally' : this.patHold(t); if(!side) continue; const hits = [], warms = [];
      if(side === 'ally'){ for(const v of this.units.filter(v => v.alive && v.side !== 'ally' && dist(v, t) <= 2 && !(v.q === t.q && v.r === t.r))){ hits.push({ q: v.q, r: v.r }); this.damage(v, Math.round(4 * X) + (this.duos.dongji ? 4 : 0), ['팥죽'], null); this.stat.patHit = (this.stat.patHit || 0) + 1; if(v.alive && !v.boss) this.push(v, dirTo(t, v), 1, null, true); }
        for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ this.heal(v, 3); warms.push({ q: v.q, r: v.r }); this.stat.patWarm = (this.stat.patWarm || 0) + 1; } }
      else for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ hits.push({ q: v.q, r: v.r }); this.damage(v, 2, ['팥죽'], null); }
      splashes.push({ q: t.q, r: t.r, side, hits, warms }); }
    this.emit({ t: 'pats', list: this.patList(), splashes, born: [], why }); this.checkEnd(); }
  patAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.patAt || this.patHold(t) !== 'ally') continue; out.push({ q: t.q, r: t.r, zone: [...this.tiles.values()].filter(z => dist(z, t) <= 2 && !BLOCK(z.t)).map(z => ({ q: z.q, r: z.r })), foes: this.units.filter(v => v.alive && v.side !== 'ally' && dist(v, t) <= 2 && !(v.q === t.q && v.r === t.r)).map(v => ({ q: v.q, r: v.r, d: v.boss ? -1 : dirTo(t, v) })) }); } return out; }
  patRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.patAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 3 : 1; return Math.max(-6, sc); }
  // 눈 내리는 우체국 언덕: 빨간 우체통(✉) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 편지가 날아가요. 5칸 안 가장 가까운 적을 맞힌 뒤, 그 적에게서 2칸 안 다음 적에게 튕겨 최대 3명까지(같은 적은 한 번). 맞을 때마다 4×mailX(+4 합동 snowletter)+표식(보스는 피해만). 적이 곁에 더 많으면 가까운 아군 하나에게 3. 'now'(눈송이 편지)는 모든 우체통이 바로 날려요
  mailList(){ return [...this.tiles.values()].filter(t => t.mailAt).map(t => ({ q: t.q, r: t.r })); }
  mailPath(t, side){ const path = []; let from = t; const used = new Set();
    for(let i = 0; i < (side === 'ally' ? 3 : 1); i++){ const R = i === 0 ? 5 : 2; let best = null; for(const v of this.units) if(v.alive && !used.has(v.uid) && (side === 'ally' ? v.side !== 'ally' : v.side === 'ally') && dist(v, from) <= R && (!best || dist(v, from) < dist(best, from))) best = v; if(!best) break; used.add(best.uid); path.push(best); from = best; }
    return path; }
  mailTick(why){ const X = this.mailX || 1; const sends = [];
    for(const t of this.tiles.values()){ if(!t.mailAt) continue; let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; }
      const side = why === 'now' || (a > 0 && a >= f) ? 'ally' : f > a ? 'enemy' : null; if(!side) continue; const path = this.mailPath(t, side); if(!path.length) continue; const hops = path.map(v => ({ q: v.q, r: v.r }));
      for(const v of path){ if(side === 'ally'){ this.damage(v, Math.round(4 * X) + (this.duos.snowletter ? 4 : 0), ['편지'], null); this.stat.mailHit = (this.stat.mailHit || 0) + 1; if(v.alive && !v.boss) this.setSt(v, 'mark', 1); } else this.damage(v, 3, ['편지'], null); }
      if(side === 'ally') this.stat.mailSend = (this.stat.mailSend || 0) + 1; sends.push({ q: t.q, r: t.r, side, hops }); }
    this.emit({ t: 'mails', list: this.mailList(), sends, born: [], why }); this.checkEnd(); }
  mailAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.mailAt) continue; let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } if(!(a > 0 && a >= f)) continue; const p = this.mailPath(t, 'ally'); if(p.length) out.push({ q: t.q, r: t.r, hops: p.map(v => ({ q: v.q, r: v.r })) }); } return out; }
  mailRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.mailAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 3 : 1; return Math.max(-6, sc); }
  // 감나무 마을 까치밥: 감나무(♣) 곁 1칸에 아군이 있고 적보다 적지 않으면 라운드마다 4칸 안 가장 가까운 적 자리에 홍시가 떨어질 자리를 찍어 둬요(예고). 다음 라운드 시작에 그 자리와 둘레 1칸에 홍시가 철퍼덕! 적 5×gamX(+4 합동 kkachibap)+둔화(보스는 피해만), 아군은 달콤하게 3 회복. 적이 곁에 더 많으면 가장 가까운 아군 자리를 찍어 아군 3 피해. 'now'(홍시 소나기)는 모든 감나무가 가까운 적에게 바로 떨어뜨려요
  gamList(){ return [...this.tiles.values()].filter(t => t.gamAt).map(t => ({ q: t.q, r: t.r })); }
  gamMarkList(){ return [...(this.gamMarks || new Map()).values()].map(m => ({ ...m })); }
  gamDrop(m){ const X = this.gamX || 1; const hits = [], eats = [];
    for(const v of this.units){ if(!v.alive || dist(v, { q: m.tq, r: m.tr }) > 1) continue;
      if(m.side === 'ally'){ if(v.side === 'ally'){ this.heal(v, 3); eats.push({ q: v.q, r: v.r }); this.stat.gamEat = (this.stat.gamEat || 0) + 1; } else { hits.push({ q: v.q, r: v.r }); this.damage(v, Math.round(5 * X) + (this.duos.kkachibap ? 4 : 0), ['홍시'], null); this.stat.gamHit = (this.stat.gamHit || 0) + 1; if(v.alive && !v.boss) this.setSt(v, 'slow', 1); } }
      else if(v.side === 'ally'){ hits.push({ q: v.q, r: v.r }); this.damage(v, 3, ['홍시'], null); } }
    return { ...m, hits, eats }; }
  gamAimAt(t, side){ let best = null; for(const v of this.units) if(v.alive && (side === 'ally' ? v.side !== 'ally' : v.side === 'ally') && dist(v, t) <= 4 && (!best || dist(v, t) < dist(best, t))) best = v; return best; }
  gamTick(why){ if(!this.gamMarks) this.gamMarks = new Map(); const drops = [];
    if(why !== 'now'){ for(const m of this.gamMarks.values()) drops.push(this.gamDrop(m)); this.gamMarks.clear(); }
    for(const t of this.tiles.values()){ if(!t.gamAt) continue; let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; }
      const side = why === 'now' ? 'ally' : (a > 0 && a >= f) ? 'ally' : f > a ? 'enemy' : null; if(!side) continue; const v = this.gamAimAt(t, side); if(!v) continue; const m = { q: t.q, r: t.r, tq: v.q, tr: v.r, side };
      if(why === 'now') drops.push(this.gamDrop(m)); else this.gamMarks.set(key(t.q, t.r), m); }
    this.emit({ t: 'gams', list: this.gamList(), marks: this.gamMarkList(), drops, born: [], why }); this.checkEnd(); }
  gamRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.gamAt && dist(t, p) <= 1) sc -= u.side === 'ally' ? 3 : 1; return Math.max(-6, sc); }
  // 가을 운동회 운동장: 박 바구니(⊛, 장대 위 박) 2칸 안에 아군이 있고 적보다 적지 않으면 라운드마다 오자미가 들어가요(아군 하나면 +1, 둘 이상이면 +2). 적이 더 많으면 하나 떨어져요(−1). 3개가 차면 박이 펑! 2칸 안 적 6×bakX(+4 합동 sportsday)+기절(보스는 둔화), 2칸 안 아군 4 회복+신속, 바구니는 0부터 다시. 'now'(박 터뜨리기)는 모든 박을 바로 터뜨려요
  bakList(){ return [...this.tiles.values()].filter(t => t.bakAt).map(t => ({ q: t.q, r: t.r, n: t.bak })); }
  bakTick(why){ const X = this.bakX || 1; const pops = [];
    for(const t of this.tiles.values()){ if(!t.bakAt) continue;
      let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 2) continue; if(v.side === 'ally') a++; else f++; }
      if(why === 'now') t.bak = 3; else if(a > 0 && a >= f){ t.bak = Math.min(3, t.bak + (a >= 2 ? 2 : 1)); this.stat.bakToss = (this.stat.bakToss || 0) + 1; } else if(f > a) t.bak = Math.max(0, t.bak - 1);
      if(t.bak < 3) continue; const hits = [], cheers = [];
      for(const v of this.units){ if(!v.alive || dist(v, t) > 2) continue;
        if(v.side === 'ally'){ this.heal(v, 4); this.setSt(v, 'haste', 1); cheers.push({ q: v.q, r: v.r }); }
        else { hits.push({ q: v.q, r: v.r }); this.damage(v, Math.round(6 * X) + (this.duos.sportsday ? 4 : 0), ['박 터뜨리기'], null); this.stat.bakHit = (this.stat.bakHit || 0) + 1; if(v.alive) this.setSt(v, v.boss ? 'slow' : 'stun', 1); } }
      this.stat.bakPop = (this.stat.bakPop || 0) + 1; t.bak = 0; pops.push({ q: t.q, r: t.r, hits, cheers }); }
    this.emit({ t: 'baks', list: this.bakList(), pops, born: [], why }); this.checkEnd(); }
  // 다음 라운드에 터질 박 → 2칸 범위와 맞을 적(미리 보기)
  bakAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.bakAt) continue; let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 2) continue; if(v.side === 'ally') a++; else f++; }
      if(!(a > 0 && a >= f && t.bak + (a >= 2 ? 2 : 1) >= 3)) continue; const zone = [...this.tiles.values()].filter(z => dist(z, t) <= 2 && !BLOCK(z.t)).map(z => ({ q: z.q, r: z.r }));
      out.push({ q: t.q, r: t.r, zone, foes: this.units.filter(v => v.alive && v.side !== 'ally' && dist(v, t) <= 2).map(v => ({ q: v.q, r: v.r })) }); } return out; }
  bakRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.bakAt && dist(t, p) <= 2) sc -= u.side === 'ally' ? (t.bak >= 2 ? 3 : 2) : 1; return Math.max(-6, sc); }
  // 여름밤 수박 원두막: 수박(◒)이 익어 있으면(melon 1) 라운드마다 곁 1칸에 아군이 있고 적보다 적지 않을 때 수박을 쪼개요: 곁 아군 4 회복, 4칸 안 가까운 적 셋에게 수박씨 퉤퉤 3×melonX(+3 합동 summernight)+둔화(보스는 피해만). 적이 곁에 더 많으면 서리당해 곁 적 5 회복. 쪼개거나 서리당한 수박은 2라운드 뒤 다시 익어요(melon −2→−1→1). 'now'(수박 잔치)는 익은 수박을 모두 바로 쪼개요
  melonList(){ return [...this.tiles.values()].filter(t => t.melonAt).map(t => ({ q: t.q, r: t.r, ripe: t.melon > 0 })); }
  melonTick(why){ const X = this.melonX || 1; const harvests = [], steals = [];
    for(const t of this.tiles.values()){ if(!t.melonAt) continue;
      if(t.melon < 0){ if(why !== 'now'){ t.melon++; if(t.melon === 0) t.melon = 1; } continue; }
      let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; }
      if(why === 'now' || (a > 0 && a >= f)){ const heals = [], seeds = []; for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ this.heal(v, 4); heals.push({ q: v.q, r: v.r }); }
        const fs = this.units.filter(v => v.alive && v.side !== 'ally' && dist(v, t) <= 4).sort((x, y) => dist(x, t) - dist(y, t)).slice(0, 3);
        for(const v of fs){ seeds.push({ q: v.q, r: v.r }); this.damage(v, Math.round(3 * X) + (this.duos.summernight ? 3 : 0), ['수박씨'], null); this.stat.seedHit = (this.stat.seedHit || 0) + 1; if(v.alive && !v.boss) this.setSt(v, 'slow', 1); }
        this.stat.melonSplit = (this.stat.melonSplit || 0) + 1; t.melon = -2; harvests.push({ q: t.q, r: t.r, heals, seeds }); }
      else if(f > a){ const who = []; for(const v of this.units) if(v.alive && v.side !== 'ally' && dist(v, t) <= 1){ this.heal(v, 5); who.push({ q: v.q, r: v.r }); } t.melon = -2; steals.push({ q: t.q, r: t.r, who }); } }
    this.emit({ t: 'melons', list: this.melonList(), harvests, steals, born: [], why }); this.checkEnd(); }
  // 다음 라운드에 쪼개질 익은 수박 → 수박씨 맞을 적 셋(미리 보기)
  melonAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.melonAt || t.melon <= 0) continue; let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; }
      if(!(a > 0 && a >= f)) continue; for(const v of this.units.filter(v => v.alive && v.side !== 'ally' && dist(v, t) <= 4).sort((x, y) => dist(x, t) - dist(y, t)).slice(0, 3)) out.push({ q: t.q, r: t.r, tq: v.q, tr: v.r }); } return out; }
  melonRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.melonAt && t.melon > 0 && dist(t, p) <= 1) sc -= u.side === 'ally' ? 3 : 1; return Math.max(-6, sc); }
  // 벚꽃 흩날리는 강둑: 벚나무(✿) 곁 1칸에 아군이 있고 적보다 적지 않으면, 라운드마다 꽃바람이 가장 가까운 적(6칸 안) 쪽으로 곧은 줄 4칸에 벚꽃잎 길을 깔아요(2라운드 남음). 꽃잎이 깔리는 순간과 라운드 시작에 꽃잎 위 적은 4×sakX(+4 합동 springriver)+둔화(보스는 피해만), 꽃잎 위 아군은 2 회복+신속. 'now'(꽃비)는 곁과 상관없이 모든 벚나무에서 깔아요
  cherryList(){ return [...this.tiles.values()].filter(t => t.cherry).map(t => ({ q: t.q, r: t.r })); }
  sakPetalList(){ return [...(this.sakPetals || new Map()).entries()].map(([k, n]) => { const [q, r] = k.split(',').map(Number); return { q, r, n }; }); }
  sakHitAt(q, r, hits, rides){ const v = this.unitAt(q, r); if(!v || !v.alive) return; if(v.side === 'ally'){ this.heal(v, 2); this.setSt(v, 'haste', 1); this.stat.sakRide = (this.stat.sakRide || 0) + 1; rides.push({ q, r }); }
    else { this.damage(v, Math.round(4 * (this.sakX || 1)) + (this.duos.springriver ? 4 : 0), ['벚꽃잎'], null); this.stat.sakHit = (this.stat.sakHit || 0) + 1; if(v.alive && !v.boss) this.setSt(v, 'slow', 1); hits.push({ q, r }); } }
  sakTick(why){ if(!this.sakPetals) this.sakPetals = new Map(); const hits = [], rides = [], lays = [];
    if(why !== 'now'){ for(const [k] of this.sakPetals){ const [q, r] = k.split(',').map(Number); this.sakHitAt(q, r, hits, rides); } for(const [k, n] of [...this.sakPetals]){ if(n <= 1) this.sakPetals.delete(k); else this.sakPetals.set(k, n - 1); } }
    for(const t of this.tiles.values()){ if(!t.cherry) continue; let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; }
      if(!(why === 'now' || (a > 0 && a >= f))) continue; let best = null; for(const v of this.units) if(v.alive && v.side !== 'ally' && dist(v, t) <= 6 && (!best || dist(v, t) < dist(best, t))) best = v; if(!best) continue;
      const d = dirTo(t, best); const line = []; for(let k = 1; k <= 4; k++){ const c = this.tile(t.q + DIRS[d][0] * k, t.r + DIRS[d][1] * k); if(!c || BLOCK(c.t)) break; line.push({ q: c.q, r: c.r }); this.sakPetals.set(key(c.q, c.r), 2); this.sakHitAt(c.q, c.r, hits, rides); }
      if(line.length) lays.push({ q: t.q, r: t.r, line }); }
    this.emit({ t: 'sakuras', list: this.cherryList(), petals: this.sakPetalList(), lays, hits, rides, born: [], why }); this.checkEnd(); }
  sakAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.cherry) continue; let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; }
      if(!(a > 0 && a >= f)) continue; let best = null; for(const v of this.units) if(v.alive && v.side !== 'ally' && dist(v, t) <= 6 && (!best || dist(v, t) < dist(best, t))) best = v; if(!best) continue;
      const d = dirTo(t, best); const line = []; for(let k = 1; k <= 4; k++){ const c = this.tile(t.q + DIRS[d][0] * k, t.r + DIRS[d][1] * k); if(!c || BLOCK(c.t)) break; line.push({ q: c.q, r: c.r }); } if(line.length) out.push({ q: t.q, r: t.r, line }); } return out; }
  sakRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.cherry && dist(t, p) <= 1) sc -= u.side === 'ally' ? 3 : 0; if(this.sakPetals && this.sakPetals.has(key(p.q, p.r))) sc += u.side === 'ally' ? -2 : 4; return Math.max(-6, sc); }
  // 얼음 낚시 호수: 얼음 구멍(⊚)은 지나갈 수 있는 낚시터. 라운드마다 구멍 곁 1칸에 아군이 있고 적보다 적지 않으면 입질 +1, 적이 더 많으면 미끼를 뺏겨 입질 0. 입질 2가 되면 월척! 물고기가 튀어 올라 5칸 안 체력이 가장 많은 적을 철썩 6×fishX(+4 합동 icefishing)+기절(보스는 둔화), 곁 아군 4 회복. 'now'(만선 낚시)는 입질과 상관없이 모든 구멍에서 바로 월척
  fishList(){ return [...this.tiles.values()].filter(t => t.fish).map(t => ({ q: t.q, r: t.r, bite: t.bite })); }
  fishTick(why){ const X = this.fishX || 1; const catches = [], steals = [];
    for(const t of this.tiles.values()){ if(!t.fish) continue; let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; }
      if(why === 'now') t.bite = 2; else if(a > 0 && a >= f) t.bite = Math.min(2, t.bite + 1); else if(f > a){ if(t.bite > 0) steals.push({ q: t.q, r: t.r }); t.bite = 0; }
      if(t.bite < 2) continue; let best = null; for(const v of this.units) if(v.alive && v.side !== 'ally' && dist(v, t) <= 5 && (!best || v.hp > best.hp)) best = v;
      if(!best) continue; t.bite = 0; this.damage(best, Math.round(6 * X) + (this.duos.icefishing ? 4 : 0), ['월척'], null); this.stat.fishHit = (this.stat.fishHit || 0) + 1; if(best.alive) this.setSt(best, best.boss ? 'slow' : 'stun', 1);
      const heals = []; for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 1){ this.heal(v, 4); heals.push({ q: v.q, r: v.r }); }
      catches.push({ q: t.q, r: t.r, tq: best.q, tr: best.r, heals }); }
    this.emit({ t: 'fishes', list: this.fishList(), catches, steals, born: [], why }); this.checkEnd(); }
  fishAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.fish) continue; let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; }
      if(!(a > 0 && a >= f && t.bite + 1 >= 2)) continue; let best = null; for(const v of this.units) if(v.alive && v.side !== 'ally' && dist(v, t) <= 5 && (!best || v.hp > best.hp)) best = v; if(best) out.push({ q: t.q, r: t.r, tq: best.q, tr: best.r }); } return out; }
  fishRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.fish && dist(t, p) <= 1) sc -= u.side === 'ally' ? 3 : 1; return Math.max(-6, sc); }
  // 눈썰매 타는 언덕: 썰매 출발대(◢) 위에서 라운드를 맞은 유닛(보스 제외)은 썰매를 타고 곧게 미끄러져요(아군은 동쪽, 적은 서쪽, 최대 6칸, 바위·유닛 앞에서 멈춤). 멈춘 앞 칸에 상대가 있으면 박치기: 아군이 받으면 (3+미끄러진 칸)×sledX(+4 합동 snowday)+기절(보스는 둔화), 적이 받으면 3+칸/2. 아군 썰매꾼은 신속. 'now'(눈사태 썰매)는 출발대 위 아군 모두와 시전자가 함께 미끄러져요
  sledList(){ return [...this.tiles.values()].filter(t => t.sled).map(t => ({ q: t.q, r: t.r })); }
  sledPeek(p, d){ let q = p.q, r = p.r, n = 0; while(n < 6){ const c = this.tile(q + DIRS[d][0], r + DIRS[d][1]); if(!c || BLOCK(c.t) || this.unitAt(c.q, c.r)) break; q = c.q; r = c.r; n++; } const nx = this.tile(q + DIRS[d][0], r + DIRS[d][1]); const hit = nx ? this.unitAt(nx.q, nx.r) : null; return { q, r, n, hit }; }
  sledTick(why, caster){ const X = this.sledX || 1; const rides = [], hits = []; const riders = [];
    for(const t of this.tiles.values()){ if(!t.sled) continue; const v = this.unitAt(t.q, t.r); if(!v || !v.alive || v.boss) continue; if(why === 'now' && v.side !== 'ally') continue; riders.push(v); }
    if(caster && caster.alive && !riders.includes(caster)) riders.push(caster);
    riders.sort((a, b) => (a.side === 'ally' ? -1 : 1) * ((b.q + b.r / 2) - (a.q + a.r / 2)));
    for(const v of riders){ if(!v.alive) continue; const ally = v.side === 'ally'; const d = ally ? 0 : 3; const P = this.sledPeek(v, d); const from = { q: v.q, r: v.r };
      if(P.n > 0){ v.q = P.q; v.r = P.r; v.face = d; this.emit({ t: 'blink', uid: v.uid, q: v.q, r: v.r, face: v.face }); }
      const e = P.hit && P.hit.alive && P.hit.side !== v.side ? P.hit : null;
      if(ally){ this.setSt(v, 'haste', 1); this.stat.sledRide = (this.stat.sledRide || 0) + 1; }
      if(e){ if(ally){ this.damage(e, Math.round((3 + P.n) * X) + (this.duos.snowday ? 4 : 0), ['눈썰매 박치기'], null); this.stat.sledHit = (this.stat.sledHit || 0) + 1; if(e.alive) this.setSt(e, e.boss ? 'slow' : 'stun', 1); }
        else this.damage(e, 3 + Math.floor(P.n / 2), ['눈썰매 박치기'], null); hits.push({ q: e.q, r: e.r, ally }); }
      rides.push({ uid: v.uid, from, to: { q: v.q, r: v.r }, n: P.n, ally }); }
    this.emit({ t: 'sleds', list: this.sledList(), rides, hits, born: [], why }); this.checkEnd(); }
  sledAim(){ return [...this.tiles.values()].filter(t => t.sled).map(t => { const v = this.unitAt(t.q, t.r); const who = v && !v.boss ? (v.side === 'ally' ? 'ally' : 'foe') : null; const d = who === 'foe' ? 3 : 0; const P = this.sledPeek(t, d); const hit = P.hit && who && P.hit.side !== v.side ? { q: P.hit.q, r: P.hit.r } : null; return { q: t.q, r: t.r, d, n: P.n, who, hit }; }); }
  sledRisk(p, u){ if(u.boss) return 0; const t = this.tile(p.q, p.r); if(!t || !t.sled) return 0; const P = this.sledPeek(p, u.side === 'ally' ? 0 : 3); return P.hit && P.hit.side !== u.side && P.hit !== u ? (u.side === 'ally' ? -6 : -2) : (u.side === 'ally' ? -1 : 0); }
  // 고추잠자리 단풍 들판: 갈대 횃대(⚘)마다 고추잠자리. 라운드마다 횃대 곁 1칸에 아군이 있고 적보다 적지 않으면, 잠자리가 6방향 중 적이 가장 많이 걸리는 곧은 줄(5칸, 바위·깊은 물에서 멈춤)로 돌진해 줄 위 적 모두 4×dragX(+4 합동 redwings)+표식. 적만 곁에 있으면 아군 쪽 줄로 돌진해 3 피해. 'now'(고추잠자리 떼)는 곁과 상관없이 모든 횃대에서 아군 돌진
  perchList(){ return [...this.tiles.values()].filter(t => t.perch).map(t => ({ q: t.q, r: t.r })); }
  dragLine(t, hitSide){ let best = null; for(let d = 0; d < 6; d++){ const hits = []; let len = 0; for(let k = 1; k <= 5; k++){ const c = this.tile(t.q + DIRS[d][0] * k, t.r + DIRS[d][1] * k); if(!c || BLOCK(c.t)) break; len = k; const v = this.unitAt(c.q, c.r); if(v && v.alive && (v.side === 'ally') === (hitSide === 'ally')) hits.push(v); }
      if(hits.length && (!best || hits.length > best.hits.length || (hits.length === best.hits.length && dist(hits[0], t) < dist(best.hits[0], t)))) best = { d, len, hits }; } return best; }
  dragTick(why){ const X = this.dragX || 1; const dashes = [];
    for(const t of this.tiles.values()){ if(!t.perch) continue; let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; }
      const mine = why === 'now' || (a > 0 && a >= f); if(!mine && !(f > a)) continue; const L = this.dragLine(t, mine ? 'enemy' : 'ally'); if(!L) continue;
      const end = L.hits[L.hits.length - 1]; const len = Math.max(dist(end, t), 1);
      for(const v of L.hits){ if(mine){ this.damage(v, Math.round(4 * X) + (this.duos.redwings ? 4 : 0), ['고추잠자리'], null); this.stat.dragHit = (this.stat.dragHit || 0) + 1; if(v.alive) this.setSt(v, 'mark', v.boss ? 1 : 2); } else this.damage(v, 3, ['고추잠자리'], null); }
      if(mine) this.stat.dragDash = (this.stat.dragDash || 0) + 1; dashes.push({ q: t.q, r: t.r, d: L.d, len, ally: mine, hits: L.hits.map(v => ({ q: v.q, r: v.r })) }); }
    this.emit({ t: 'drags', list: this.perchList(), dashes, born: [], why }); this.checkEnd(); }
  dragAim(){ const out = []; for(const t of this.tiles.values()){ if(!t.perch) continue; let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; }
      const mine = a > 0 && a >= f; if(!mine && !(f > a)) continue; const L = this.dragLine(t, mine ? 'enemy' : 'ally'); if(!L) continue; const end = L.hits[L.hits.length - 1];
      out.push({ q: t.q, r: t.r, d: L.d, len: Math.max(dist(end, t), 1), ally: mine, hits: L.hits.map(v => ({ q: v.q, r: v.r })) }); } return out; }
  dragRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.perch && dist(t, p) <= 1) sc -= u.side === 'ally' ? 3 : 1; return Math.max(-6, sc); }
  // 계단식 녹차 밭: 차나무(♧)마다 찻잎(0~3). 라운드마다 곁 1칸에 아군이 더 많으면 찻잎 +1(따기), 적이 더 많으면 −1(짓밟기). 찻잎 3이면 햇차를 우려 2칸 안 적 5×teaX(+4 합동 greentea)+둔화(보스는 피해만), 2칸 안 아군 3 회복+수호, 찻잎 0으로. 'now'(햇차 우리기)는 찻잎이 1 이상인 차나무를 모두 바로 우려요
  teaList(){ return [...this.tiles.values()].filter(t => t.tea).map(t => ({ q: t.q, r: t.r, leaf: t.leaf })); }
  teaTick(why){ const X = this.teaX || 1; const picks = [], tramples = [], brews = [];
    for(const t of this.tiles.values()){ if(!t.tea) continue;
      if(why === 'now'){ if(t.leaf < 1) continue; t.leaf = 3; }
      else { let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; }
        if(a > f && t.leaf < 3){ t.leaf++; this.stat.teaPick = (this.stat.teaPick || 0) + 1; picks.push({ q: t.q, r: t.r }); }
        else if(f > a && t.leaf > 0){ t.leaf--; tramples.push({ q: t.q, r: t.r }); } }
      if(t.leaf < 3) continue; t.leaf = 0; this.stat.teaBrew = (this.stat.teaBrew || 0) + 1; const hits = [], heals = [];
      for(const v of this.units){ if(!v.alive || dist(v, t) > 2) continue;
        if(v.side === 'ally'){ this.heal(v, 3); this.setSt(v, 'guard', 1); heals.push({ q: v.q, r: v.r }); }
        else { this.damage(v, Math.round(5 * X) + (this.duos.greentea ? 4 : 0), ['햇차 김'], null); this.stat.teaHit = (this.stat.teaHit || 0) + 1; if(v.alive && !v.boss) this.setSt(v, 'slow', 1); hits.push({ q: v.q, r: v.r }); } }
      brews.push({ q: t.q, r: t.r, hits, heals }); }
    this.emit({ t: 'teas', list: this.teaList(), picks, tramples, brews, born: [], why }); this.checkEnd(); }
  teaRisk(p, u){ if(u.boss) return 0; let sc = 0; for(const t of this.tiles.values()) if(t.tea && dist(t, p) <= 1) sc -= u.side === 'ally' ? 3 : 1; return Math.max(-6, sc); }
  // 대숲 바람 소리 길: 바람길(≋가 있는 가로줄)에 짝수 라운드마다 바람이 불어요(동쪽→서쪽 번갈아, 홀수 라운드에 예고). 바람길 위 적(보스 제외)은 바람 방향으로 최대 4칸 밀려나고, 대나무·바위·유닛에 부딪히면 충돌 피해에 더해 4×windX(+4 합동 bamboowind)+기절. 바람길 위 아군은 뒷바람을 타고 2 회복+신속
  laneRows(){ const rows = new Set(); for(const t of this.tiles.values()) if(t.gust) rows.add(t.row); return [...rows].sort((a, b) => a - b); }
  gustDir(ahead = 0){ return ((this.round + ahead) % 4 === 2) ? 0 : 3; }
  gustBlow(d, why){ const X = this.windX || 1; const rows = new Set(this.laneRows()); const pushes = [], crashes = [], rides = [];
    const onLane = this.units.filter(v => v.alive && rows.has((this.tile(v.q, v.r) || {}).row));
    onLane.sort((a, b) => (d === 0 ? -1 : 1) * ((a.q + a.r / 2) - (b.q + b.r / 2)));
    for(const v of onLane){ if(!v.alive) continue;
      if(v.side === 'ally'){ this.heal(v, 2); this.setSt(v, 'haste', 1); this.stat.gustRide = (this.stat.gustRide || 0) + 1; rides.push({ q: v.q, r: v.r }); continue; }
      if(v.boss) continue; const q0 = v.q, r0 = v.r; this.push(v, d, 4, null, true); const moved = (v.q !== q0 || v.r !== r0) ? (dist({ q: q0, r: r0 }, v)) : 0;
      if(moved < 4 && v.alive){ this.damage(v, Math.round(4 * X) + (this.duos.bamboowind ? 4 : 0), ['대숲 바람'], null); if(v.alive) this.setSt(v, 'stun', 1); this.stat.gustCrash = (this.stat.gustCrash || 0) + 1; crashes.push({ q: v.q, r: v.r }); }
      else { this.stat.gustPush = (this.stat.gustPush || 0) + 1; pushes.push({ q: v.q, r: v.r }); } }
    this.emit({ t: 'gusts', rows: [...rows], d, pushes, crashes, rides, why });
    this.emit({ t: 'gustWarn', rows: this.laneRows(), d: this.gustDir(2) }); }
  // 비눗방울 빨래터: 빨래통(⊙)은 라운드마다 곁 빈 칸에 비눗방울을 불어요(최대 6개). 비눗방울은 4칸 안 가장 가까운 적에게 한 칸씩 떠가다, 적 곁에 닿으면 톡 터져 6×bubX(+4 합동 bubblebath)+기절(보스는 둔화), 터진 칸 곁 아군은 2 회복. 3라운드가 지나면 저절로 터져요. 'now'는 모든 방울이 곁의 적에게 터져요(곁에 없으면 5칸 안 가장 가까운 적에게 날아가 터짐)
  suds(){ if(!this.soap) this.soap = []; return this.soap; }
  soapList(){ return this.suds().map(b => ({ id: b.id, q: b.q, r: b.r })); }
  soapAim(){ const out = []; for(const b of this.suds()){ let best = null, bd = 99; for(const v of this.units) if(v.alive && v.side !== 'ally' && dist(v, b) <= 4 && dist(v, b) < bd){ bd = dist(v, b); best = v; } if(best) out.push({ q: b.q, r: b.r, tq: best.q, tr: best.r }); } return out; }
  soapAt(q, r){ return this.suds().find(b => b.q === q && b.r === r); }
  soapPop(b, why){ const X = this.bubX || 1; const hits = [];
    for(const v of this.units){ if(!v.alive || dist(v, b) > 1) continue; if(v.side !== 'ally'){ this.damage(v, Math.round(6 * X) + (this.duos.bubblebath ? 4 : 0), ['비눗방울'], null); if(v.alive) this.setSt(v, v.boss ? 'slow' : 'stun', 1); this.stat.bubHit = (this.stat.bubHit || 0) + 1; hits.push({ q: v.q, r: v.r }); } else { this.heal(v, 2); } }
    if(hits.length) this.stat.bubPop = (this.stat.bubPop || 0) + 1; return { id: b.id, q: b.q, r: b.r, hits, why }; }
  soapTick(why){ const S0 = this.suds(); const born = [], moves = [], pops = [];
    const foeNear = (p, R) => { let best = null, bd = 99; for(const v of this.units) if(v.alive && v.side !== 'ally' && dist(v, p) <= R && dist(v, p) < bd){ bd = dist(v, p); best = v; } return best; };
    if(why === 'now'){ for(const b of S0.slice()){ if(!this.units.some(v => v.alive && v.side !== 'ally' && dist(v, b) <= 1)){ const f = foeNear(b, 5); if(f){ const from = { q: b.q, r: b.r }; b.q = f.q; b.r = f.r; moves.push({ id: b.id, from, to: { q: b.q, r: b.r } }); } } pops.push(this.soapPop(b, 'now')); } this.soap = [];
      this.emit({ t: 'soaps', list: [], born, moves, pops, why }); return; }
    for(const b of S0.slice()){ b.age++; const f = foeNear(b, 4);
      if(f && dist(f, b) > 1){ let best = null, bd = dist(f, b); for(const [dq, dr] of DIRS){ const nq = b.q + dq, nr = b.r + dr; const nt = this.tile(nq, nr); if(!nt || BLOCK(nt.t) || this.unitAt(nq, nr) || this.soapAt(nq, nr)) continue; const d = dist({ q: nq, r: nr }, f); if(d < bd){ bd = d; best = { q: nq, r: nr }; } } if(best){ moves.push({ id: b.id, from: { q: b.q, r: b.r }, to: best }); b.q = best.q; b.r = best.r; } }
      if(this.units.some(v => v.alive && v.side !== 'ally' && dist(v, b) <= 1)){ pops.push(this.soapPop(b, 'hit')); this.soap = this.soap.filter(x => x !== b); }
      else if(b.age >= 3){ pops.push({ id: b.id, q: b.q, r: b.r, hits: [], why: 'old' }); this.soap = this.soap.filter(x => x !== b); } }
    for(const t of this.tiles.values()){ if(!t.tub || this.soap.length >= 6) continue; const f = foeNear(t, 99); let best = null, bd = 99; for(const [dq, dr] of DIRS){ const nq = t.q + dq, nr = t.r + dr; const nt = this.tile(nq, nr); if(!nt || BLOCK(nt.t) || nt.tub || this.unitAt(nq, nr) || this.soapAt(nq, nr)) continue; const d = f ? dist({ q: nq, r: nr }, f) : 0; if(d < bd){ bd = d; best = { q: nq, r: nr }; } }
      if(best){ const b = { id: this.soapId = (this.soapId || 0) + 1, q: best.q, r: best.r, age: 0 }; this.soap.push(b); born.push({ id: b.id, q: b.q, r: b.r, tq: t.q, tr: t.r }); } }
    this.emit({ t: 'soaps', list: this.soapList(), born, moves, pops, why }); }
  // 연꽃 징검다리 연못: 물결 돌(◌)에서 라운드마다 물결이 1→2→3칸으로 번져요. 물결 고리 위의 적은 5×rippleX(+4 합동 pondfriends) 피해+둔화(보스는 피해만), 아군은 물결을 타고 3 회복+신속. 다음 라운드 고리는 미리 보여요
  ripList(){ return [...this.tiles.values()].filter(t => t.rip).map(t => ({ q: t.q, r: t.r })); }
  rippleR(ahead = 0){ return ((this.round + ahead - 2) % 3 + 3) % 3 + 1; }
  rippleRings(rs){ const rings = []; for(const c of this.tiles.values()){ if(!c.rip) continue; for(const R of rs){ const hexes = []; for(const t of this.tiles.values()) if(dist(t, c) === R && !BLOCK(t.t)) hexes.push({ q: t.q, r: t.r }); rings.push({ q: c.q, r: c.r, R, hexes }); } } return rings; }
  rippleTick(rs, why){ const X = this.rippleX || 1; const rings = this.rippleRings(rs); const seen = new Set(); const hits = [], rides = [];
    for(const g of rings) for(const h of g.hexes){ const k = h.q + ',' + h.r; if(seen.has(k)) continue; seen.add(k); const v = this.unitAt(h.q, h.r); if(!v || !v.alive) continue;
      if(v.side !== 'ally'){ this.damage(v, Math.round(5 * X) + (this.duos.pondfriends ? 4 : 0), ['물결'], null); if(v.alive && !v.boss) this.setSt(v, 'slow', 1); this.stat.rippleHit = (this.stat.rippleHit || 0) + 1; hits.push({ q: v.q, r: v.r }); }
      else { this.heal(v, 3); this.setSt(v, 'haste', 1); this.stat.rippleRide = (this.stat.rippleRide || 0) + 1; rides.push({ q: v.q, r: v.r }); } }
    this.emit({ t: 'ripples', list: this.ripList(), born: [], rings, hits, rides, why, next: this.rippleR(1) }); }
  // 팽이 도는 장날 마당: 팽이(◍) 곁 1칸에 아군이 적보다 많으면 가장 가까운 아군이 채찍질 → 팽이가 그 반대쪽으로 최대 4칸 굴러가다(최대 5칸, 적이 걸리는 방향을 골라요) 유닛에 부딪히면 멈춰요. 부딪힌 게 적이면 7×topX(+4 합동 topspin)+기절(보스는 둔화), 곁의 적이 더 많으면 반대로 아군을 향해 굴러 4 피해. 'now'면 모든 팽이를 아군이 채찍질
  topList(){ return [...this.tiles.values()].filter(t => t.top).map(t => ({ q: t.q, r: t.r })); }
  topPick(t0, why){
      const near = this.units.filter(v => v.alive && dist(v, t0) === 1); const al = near.filter(v => v.side === 'ally'), fo = near.filter(v => v.side !== 'ally' && !v.boss);
      let side = null; if(why === 'now') side = 'ally'; else if(al.length > fo.length) side = 'ally'; else if(fo.length > al.length) side = 'foe'; if(!side) return null;
      const roll = d => { let cur = t0, hit = null; const path = []; for(let k = 0; k < 5; k++){ const nq = cur.q + DIRS[d][0], nr = cur.r + DIRS[d][1]; const nt = this.tile(nq, nr); if(!nt || BLOCK(nt.t) || nt.top) break; const v = this.unitAt(nq, nr); if(v && v.alive){ hit = v; break; } cur = nt; path.push({ q: nq, r: nr }); } return { cur, hit, path }; };
      const ws = side === 'ally' ? al : fo; const cands = ws.map(w => [w, dirTo(w, t0)]).concat(DIRS.map((_, i) => [ws[0] || null, i]));
      let pick = null; for(const [w, dd] of cands){ const r0 = roll(dd); const good = r0.hit && (side === 'ally' ? r0.hit.side !== 'ally' : r0.hit.side === 'ally'); if(!pick || (good && !pick.good)) pick = Object.assign(r0, { w, good }); }
      if(!pick) return null; const whip = pick.w; const { cur, hit, path } = pick;
      return { side, whip, cur, hit, path };
    }
  topTick(why){ const X = this.topX || 1; const spins = []; const done = new Set();
    for(const t0 of [...this.tiles.values()]){ if(!t0.top || done.has(t0)) continue;
      const pk = this.topPick(t0, why); if(!pk) continue; const { side, whip, cur, hit, path } = pk;
      t0.top = false; cur.top = true; done.add(cur); const sp = { from: { q: t0.q, r: t0.r }, to: { q: cur.q, r: cur.r }, path, ally: side === 'ally', hit: null, whip: whip ? whip.id : null };
      if(hit){ if(side === 'ally' && hit.side !== 'ally'){ this.damage(hit, Math.round(7 * X) + (this.duos.topspin ? 4 : 0), ['팽이 박치기'], null); if(hit.alive) this.setSt(hit, hit.boss ? 'slow' : 'stun', 1); this.stat.topHit = (this.stat.topHit || 0) + 1; }
        else if(side !== 'ally' && hit.side === 'ally'){ this.damage(hit, 4, ['팽이 박치기'], null); }
        sp.hit = { q: hit.q, r: hit.r }; }
      if(side === 'ally') this.stat.topSpin = (this.stat.topSpin || 0) + 1; spins.push(sp); }
    this.emit({ t: 'tops', list: this.topList(), born: [], spins, why }); }
  topAim(){ const out = []; for(const t0 of this.tiles.values()){ if(!t0.top) continue; const pk = this.topPick(t0, 'tick'); if(!pk) continue; const path = pk.path.slice(); if(pk.hit) path.push({ q: pk.hit.q, r: pk.hit.r, hit: true }); if(path.length) out.push({ q: t0.q, r: t0.r, path, ally: pk.side === 'ally' }); } return out; }
  topRisk(p, u){ if(u.boss) return 0; let r = 0; for(const t of this.tiles.values()) if(t.top && dist(t, p) === 1) r += u.side === 'ally' ? -2 : 0; return r; }
  // 도자기 가마 마을: 도자기(⚱) 칸 위의 유닛이 공격을 맞으면 도자기가 깨져 조각이 튀어요. 아군이 깨면 그 칸과 곁의 적 모두 6×potX(+4 합동 potters) 피해+둔화(보스는 피해만), 적이 깨면 곁 아군 4 피해. 가마(⌂)는 2라운드마다 2칸 안 적이 선 칸(없으면 빈 칸)에 새 도자기를 구워 내요
  potList(){ return [...this.tiles.values()].filter(t => t.pot).map(t => ({ q: t.q, r: t.r })); }
  potBreak(t, side, quiet){ if(!t || !t.pot) return []; t.pot = false; const X = this.potX || 1; const hits = [];
    for(const v of this.units){ if(!v.alive || dist(v, t) > 1) continue; if(side === 'ally' && v.side !== 'ally'){ this.damage(v, Math.round(6 * X) + (this.duos.potters ? 4 : 0), ['도자기 조각'], null); this.stat.shardHit = (this.stat.shardHit || 0) + 1; if(v.alive && !v.boss) this.setSt(v, 'slow', 1); hits.push({ q: v.q, r: v.r }); }
      else if(side !== 'ally' && v.side === 'ally'){ this.damage(v, 4, ['도자기 조각'], null); hits.push({ q: v.q, r: v.r }); } }
    if(side === 'ally') this.stat.potBreak = (this.stat.potBreak || 0) + 1; const br = { q: t.q, r: t.r, ally: side === 'ally', hits };
    if(!quiet) this.emit({ t: 'pots', list: this.potList(), born: [], breaks: [br] }); return [br]; }
  kilnFire(){ const born = [];
    for(const k of this.tiles.values()){ if(!k.kiln) continue; let best = null, bs = -1e9;
      for(const t of this.tiles.values()){ if(BLOCK(t.t) || t.pot || t.kiln || dist(t, k) > (this.unitAt(t.q, t.r) ? 3 : 2) || dist(t, k) < 1) continue; const v = this.unitAt(t.q, t.r); const sc = (v && v.alive && v.side !== 'ally' ? 10 : v ? -10 : 0) - dist(t, k) + ((t.q * 7 + t.r * 3 + this.round) % 5) * 0.1; if(sc > bs){ bs = sc; best = t; } }
      if(best && bs > -5){ best.pot = true; born.push({ q: best.q, r: best.r, kq: k.q, kr: k.r }); } }
    this.emit({ t: 'pots', list: this.potList(), born, breaks: [], kiln: true }); }
  potRisk(p, u){ if(u.boss) return 0; const t = this.tile(p.q, p.r); return t && t.pot && u.side === 'ally' ? 1 : 0; }
  // 구름 양털 목장: 양(♈)은 늑대(적)를 무서워해 라운드마다 4칸 안 가장 가까운 적에게서 두 칸 달아나요(멀어지거나 같은 거리 중 우리에 가까운 쪽). 우리(⊓)에 들어가면 양털 선물: 아군 모두 6×woolX(+4 합동 cloudflock) 회복+수호, 양은 2라운드 뒤 처음 자리로 돌아와요. 'now'(양치기 피리)는 모든 양이 우리 쪽으로 두 칸
  flock(){ if(!this.sheep){ this.sheep = []; for(const t of this.tiles.values()) if(t.sheep0) this.sheep.push({ id: this.sheep.length, q: t.q, r: t.r, q0: t.q, r0: t.r, wait: 0 }); } return this.sheep; }
  sheepList(){ return this.flock().filter(s => !s.wait).map(s => ({ id: s.id, q: s.q, r: s.r })); }
  penList(){ return [...this.tiles.values()].filter(t => t.pen).map(t => ({ q: t.q, r: t.r })); }
  penDist(p){ let m = 99; for(const t of this.tiles.values()) if(t.pen){ const d = dist(t, p); if(d < m) m = d; } return m; }
  sheepTick(why){ const X = this.woolX || 1; const moves = [], pens = [];
    for(const sh of this.flock()){
      if(sh.wait){ sh.wait--; if(!sh.wait){ sh.q = sh.q0; sh.r = sh.r0; moves.push({ id: sh.id, q: sh.q, r: sh.r, spawn: true }); } continue; }
      for(let k = 0; k < 2; k++){ const best = this.sheepStep(sh, why); if(!best) break; sh.q = best.q; sh.r = best.r; moves.push({ id: sh.id, q: sh.q, r: sh.r });
        if(best.pen){ sh.wait = 2; this.stat.pen = (this.stat.pen || 0) + 1; pens.push({ id: sh.id, q: sh.q, r: sh.r }); for(const v of this.units) if(v.alive && v.side === 'ally'){ this.heal(v, Math.round(6 * X) + (this.duos.cloudflock ? 4 : 0)); this.setSt(v, 'guard', 1); } break; } } }
    this.emit({ t: 'sheep', list: this.sheepList(), moves, pens, why }); this.checkEnd(); }
  sheepStep(sh, why){ let near = null, nd = 99; for(const v of this.units){ if(!v.alive || v.side === 'ally') continue; const d = dist(v, sh); if(d < nd){ nd = d; near = v; } }
    if(why !== 'now' && (!near || nd > 4)) return null; let best = null, bs = -1e9;
    for(const [dq, dr] of DIRS){ const t = this.tile(sh.q + dq, sh.r + dr); if(!t || BLOCK(t.t) || this.unitAt(t.q, t.r) || this.sheep.some(o => o !== sh && !o.wait && o.q === t.q && o.r === t.r)) continue;
      let sc; if(why === 'now') sc = -this.penDist(t) * 10; else { const gain = dist(t, near) - nd; if(gain < 0) continue; sc = gain * 6 - this.penDist(t) * 4; } if(sc > bs){ bs = sc; best = t; } }
    return best; }
  sheepAim(){ const out = []; for(const sh of this.flock()){ if(sh.wait) continue; const q0 = sh.q, r0 = sh.r, path = []; for(let k = 0; k < 2; k++){ const b = this.sheepStep(sh, 'tick'); if(!b) break; path.push({ q: b.q, r: b.r, pen: !!b.pen }); sh.q = b.q; sh.r = b.r; if(b.pen) break; } sh.q = q0; sh.r = r0; if(path.length) out.push({ id: sh.id, q: q0, r: r0, path }); } return out; }
  sheepRisk(p, u){ if(u.side !== 'ally' || u.boss) return 0; const t = this.tile(p.q, p.r); return t && t.pen ? 3 : 0; }
  // 달토끼 떡방아 언덕: 3라운드마다 보름달이 차올라(예고) 다음 라운드에 떡방아 잔치. 떡방아(◉) 곁 1칸에 아군이 더 많으면 2칸 안 아군 5×mochiX 회복+별빛, 곁의 적은 찰떡에 붙어 4×mochiX 피해+기절(보스는 둔화). 적이 더 많으면 2칸 안 적 5 회복+수호. 'now'(보름달)는 모든 떡방아를 아군 잔치로
  mortarList(){ return [...this.tiles.values()].filter(t => t.mortar).map(t => ({ q: t.q, r: t.r })); }
  feastTick(why){ const X = this.mochiX || 1; const feasts = [], sticks = [], foeFeasts = []; this.feastSoon = false;
    for(const t of this.tiles.values()){ if(!t.mortar) continue; let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; }
      const win = why === 'now' ? 'ally' : a > f ? 'ally' : f > a ? 'foe' : null; if(!win) continue;
      if(win === 'ally'){ this.stat.feast = (this.stat.feast || 0) + 1; feasts.push({ q: t.q, r: t.r });
        for(const v of this.units) if(v.alive && v.side === 'ally' && dist(v, t) <= 2){ this.heal(v, Math.round(5 * X)); this.setSt(v, 'starlit', 1); }
        for(const v of this.units){ if(!v.alive || v.side === 'ally' || dist(v, t) > 1) continue; sticks.push({ q: v.q, r: v.r }); if(v.boss){ this.setSt(v, 'slow', 1); continue; } this.damage(v, Math.round(4 * X) + (this.duos.mooncake ? 4 : 0), ['찰떡'], null); this.stat.sticky = (this.stat.sticky || 0) + 1; if(v.alive) this.setSt(v, 'stun', 1); } }
      else { foeFeasts.push({ q: t.q, r: t.r }); for(const v of this.units) if(v.alive && v.side !== 'ally' && dist(v, t) <= 2){ this.heal(v, 5); this.setSt(v, 'guard', 1); } } }
    this.emit({ t: 'mortars', list: this.mortarList(), warn: false, feasts, sticks, foeFeasts, why }); this.checkEnd(); }
  mortarRisk(p, u){ if(u.boss) return 0; if(![...this.tiles.values()].some(t => t.mortar && dist(t, p) <= 1)) return 0; return this.feastSoon ? -6 : -1; }
  // 모래성 바닷가: 모래성(♜) 곁 1칸에 아군이 더 많으면 아군 성(파랑 깃발), 적이 더 많으면 적 성(빨강). 라운드마다 주인 있는 성은 4칸 안 가장 가까운 상대에게 조개 포탄: 아군 성 6×castleX(+4 합동 sandfort)+둔화(보스는 피해만), 적 성 4. 'now'(깃발 꽂기)는 모든 성을 아군 것으로 바꾸고 바로 쏴요
  sandList(){ return [...this.tiles.values()].filter(t => t.scastle).map(t => ({ q: t.q, r: t.r, own: t.sown })); }
  sandTick(why){ const X = this.castleX || 1; const claims = [], shots = [];
    for(const t of this.tiles.values()){ if(!t.scastle) continue;
      if(why === 'now'){ if(t.sown !== 1){ t.sown = 1; claims.push({ q: t.q, r: t.r, own: 1 }); } }
      else { let a = 0, f = 0; for(const v of this.units){ if(!v.alive || v.boss || dist(v, t) > 1) continue; if(v.side === 'ally') a++; else f++; } const o = a > f ? 1 : f > a ? -1 : t.sown; if(o !== t.sown){ t.sown = o; if(o === 1) this.stat.claim = (this.stat.claim || 0) + 1; claims.push({ q: t.q, r: t.r, own: o }); } }
      if(!t.sown) continue; const mine = t.sown === 1; let best = null, bd = 99;
      for(const v of this.units){ if(!v.alive || (v.side === 'ally') === mine) continue; const d = dist(v, t); if(d <= 4 && d < bd){ bd = d; best = v; } }
      if(!best) continue; shots.push({ fq: t.q, fr: t.r, tq: best.q, tr: best.r, ally: mine });
      if(mine){ this.damage(best, Math.round(6 * X) + (this.duos.sandfort ? 4 : 0), ['조개 포탄'], null); this.stat.shellHit = (this.stat.shellHit || 0) + 1; if(best.alive && !best.boss) this.setSt(best, 'slow', 1); }
      else this.damage(best, 4, ['조개 포탄'], null); }
    this.emit({ t: 'sands', list: this.sandList(), claims, shots, born: [], why }); this.checkEnd(); }
  sandRisk(p, u){ if(u.boss) return 0; const me = u.side === 'ally' ? 1 : -1; let sc = 0; for(const t of this.tiles.values()) if(t.scastle && dist(t, p) <= 1) sc += t.sown === me ? -1 : -4; return Math.max(-6, sc); }
  // 김 오르는 온천 골짜기: 온천(♨)에 들어가 라운드를 맞은 유닛은 회복(아군 4×springX, 적 3)하고 찬기가 풀려요. 온천 밖에서 라운드를 3번 맞으면 찬바람에 둔화(보스 제외). 온천 위에서 하는 공격은 +25% '온천 기운'. 'now'(끓어 넘침)는 온천 곁 적 모두 7×springX 피해+화상, 아군 전원 회복 4
  springList(){ return [...this.tiles.values()].filter(t => t.spring).map(t => ({ q: t.q, r: t.r })); }
  chillMap(){ return this.units.filter(v => v.alive && !v.boss && (v.chill || 0) >= 2).map(v => ({ uid: v.uid })); }
  springTick(why){ const X = this.springX || 1; const soak = [], chill = [], scald = []; const sp = [...this.tiles.values()].filter(t => t.spring);
    if(why === 'now'){ for(const v of this.units){ if(!v.alive || v.side === 'ally' || !sp.some(h => dist(h, v) <= 1)) continue;
        if(v.boss){ this.setSt(v, 'slow', 1); scald.push({ q: v.q, r: v.r }); continue; }
        this.damage(v, Math.round(7 * X) + (this.duos.moonbath ? 4 : 0), ['끓는 물'], null); this.stat.scald = (this.stat.scald || 0) + 1; if(v.alive) this.setSt(v, 'burn', 2); scald.push({ q: v.q, r: v.r }); }
      for(const v of this.units) if(v.alive && v.side === 'ally'){ v.chill = 0; this.heal(v, 4); soak.push({ q: v.q, r: v.r }); } }
    else for(const v of this.units){ if(!v.alive || v.boss) continue; const t = this.tile(v.q, v.r);
      if(t && t.spring){ v.chill = 0; this.heal(v, v.side === 'ally' ? Math.round(4 * X) : 3); if(v.side === 'ally') this.stat.soak = (this.stat.soak || 0) + 1; soak.push({ q: v.q, r: v.r }); }
      else { v.chill = (v.chill || 0) + 1; if(v.chill >= 3){ v.chill = 0; this.setSt(v, 'slow', 1); if(v.side !== 'ally') this.stat.chillSlow = (this.stat.chillSlow || 0) + 1; chill.push({ q: v.q, r: v.r }); } } }
    this.emit({ t: 'springs', list: this.springList(), soak, chill, scald, born: [], cold: this.chillMap(), why }); this.checkEnd(); }
  springRisk(p, u){ if(u.boss) return 0; const t = this.tile(p.q, p.r); if(!t || !t.spring) return 0; return (u.side === 'ally' ? -5 : -3) - ((u.chill || 0) >= 2 ? 3 : 0); }
  // 태엽 장난감 병정의 다락: 같은 가로줄로 이어진 도미노(▮, 2칸 이상)가 서 있을 때, 줄 끝에 선 유닛이 라운드마다 도미노를 밀어 넘겨요. 아군이 밀면 줄 위 적 8×domX+기절, 줄 곁 적 5×domX+둔화(보스는 둔화만), 적이 밀면 줄 위 아군 5 피해+둔화. 넘어진 줄은 2라운드 뒤 다시 서요
  domLines(){ const rows = new Map(); for(const t of this.tiles.values()) if(t.dom){ if(!rows.has(t.ri)) rows.set(t.ri, []); rows.get(t.ri).push(t); } const out = [];
    for(const list of rows.values()){ list.sort((a, b) => a.ci - b.ci); let cur = []; for(const t of list){ if(cur.length && t.ci !== cur[cur.length - 1].ci + 1){ if(cur.length >= 2) out.push(cur); cur = []; } cur.push(t); } if(cur.length >= 2) out.push(cur); } return out; }
  domList(){ return [...this.tiles.values()].filter(t => t.dom).map(t => ({ q: t.q, r: t.r, up: t.dup >= 1 })); }
  emitDominos(falls, born){ this.emit({ t: 'dominos', tiles: this.domList(), falls: falls || [], born: born || [] }); }
  domTick(why){ for(const t of this.tiles.values()) if(t.dom && t.dup < 1) t.dup++; const falls = []; const X = this.domX || 1;
    for(const line of this.domLines()){ if(!line.every(t => t.dup >= 1)) continue; let tr = null, from = 0;
      if(why === 'now'){ tr = { side: 'ally', q: line[0].q, r: line[0].r }; }
      else { const ends = [[line[0], 0], [line[line.length - 1], 1]].map(([t, i]) => [this.unitAt(t.q, t.r), i]).filter(([v]) => v && v.alive && !v.boss); const pick = ends.find(([v]) => v.side === 'ally') || ends[0]; if(pick){ tr = pick[0]; from = pick[1]; } }
      if(!tr) continue; const hits = [];
      const onL = new Set(line.map(t => key(t.q, t.r))); const side = new Set(); for(const t of line) for(const n of neighbors(t.q, t.r)){ const k = key(n.q, n.r); if(!onL.has(k)) side.add(k); }
      for(const v of this.units){ if(!v.alive || v === tr || v.side === tr.side) continue; const k = key(v.q, v.r); const on = onL.has(k); if(!on && !side.has(k)) continue;
        if(tr.side === 'ally'){ if(v.boss){ this.setSt(v, 'slow', 1); hits.push({ q: v.q, r: v.r }); continue; } this.damage(v, Math.round((on ? 8 : 5) * X) + (this.duos.tinparade ? 4 : 0), ['도미노'], null); this.stat.domHit = (this.stat.domHit || 0) + 1; if(v.alive) this.setSt(v, on ? 'stun' : 'slow', 1); hits.push({ q: v.q, r: v.r }); }
        else if(on){ this.damage(v, 5, ['도미노'], null); if(v.alive) this.setSt(v, 'slow', 1); hits.push({ q: v.q, r: v.r }); } }
      if(tr.side === 'ally') this.stat.topple = (this.stat.topple || 0) + 1;
      for(const t of line) t.dup = -1; falls.push({ line: line.map(t => ({ q: t.q, r: t.r })), from, ally: tr.side === 'ally', hits }); }
    this.emit({ t: 'dominos', tiles: this.domList(), falls, born: [], why }); this.checkEnd(); }
  domRisk(p, u){ if(u.boss) return 0; const t = this.tile(p.q, p.r); if(!t || !t.dom) return 0; const line = this.domLines().find(l => l.includes(t)); if(!line || !line.every(x => x.dup >= 1)) return 0;
    const isEnd = t === line[0] || t === line[line.length - 1]; const foesOn = line.filter(x => { const v = this.unitAt(x.q, x.r); return v && v.alive && v.side !== u.side && !v.boss; }).length;
    if(isEnd) return -2 - foesOn * (u.side === 'ally' ? 7 : 4); return u.side === 'ally' ? 2 : 4; }
  // 꿀벌 왕국의 벌집 성: 꽃(❁) 위에 선 아군은 꽃가루를 묻혀요. 꽃가루를 가진 아군이 벌집(⬢) 곁 1칸에 오면 배달! 벌 떼가 벌집 5칸 안 가장 가까운 적 둘에게 8×beeX 피해+둔화(보스는 둔화만), 벌집 곁 아군 4 회복. 아군 없이 벌집 곁에 선 적은 꿀을 훔쳐 4 회복
  hiveList(){ return [...this.tiles.values()].filter(t => t.hive).map(t => ({ q: t.q, r: t.r })); }
  nectarList(){ return [...this.tiles.values()].filter(t => t.nectar).map(t => ({ q: t.q, r: t.r })); }
  carryList(){ return this.units.filter(v => v.alive && v.pollen).map(v => v.uid); }
  swarmFrom(h, side){ const X = this.beeX || 1; const tg = this.units.filter(v => v.alive && v.side !== side && dist(v, h) <= 5).sort((a, b) => dist(a, h) - dist(b, h)).slice(0, 2); const out = [];
    for(const v of tg){ if(v.boss){ this.setSt(v, 'slow', 1); out.push({ q: v.q, r: v.r }); continue; } this.damage(v, Math.round(8 * X) + (this.duos.beehive ? 4 : 0), ['벌 떼'], null); this.stat.beeHit = (this.stat.beeHit || 0) + 1; if(v.alive) this.setSt(v, 'slow', 1); out.push({ q: v.q, r: v.r }); }
    for(const v of this.units) if(v.alive && v.side === side && dist(v, h) <= 1) this.heal(v, 4); return out; }
  beeTick(why){ const hives = [...this.tiles.values()].filter(t => t.hive); const picks = [], swarms = [], thieves = [];
    for(const v of this.units){ if(!v.alive || v.side !== 'ally' || v.pollen) continue; const t = this.tile(v.q, v.r); if(t && t.nectar){ v.pollen = true; this.stat.pollenGet = (this.stat.pollenGet || 0) + 1; picks.push({ q: v.q, r: v.r }); } }
    for(const h of hives){ const carriers = this.units.filter(v => v.alive && v.side === 'ally' && v.pollen && dist(v, h) <= 1);
      if(why === 'now' || carriers.length){ for(const c of carriers){ c.pollen = false; this.stat.deliver = (this.stat.deliver || 0) + 1; } swarms.push({ hq: h.q, hr: h.r, hits: this.swarmFrom(h, 'ally') }); continue; }
      if(why !== 'now' && !this.units.some(v => v.alive && v.side === 'ally' && dist(v, h) <= 1)) for(const v of this.units) if(v.alive && v.side !== 'ally' && !v.boss && dist(v, h) <= 1){ this.heal(v, 4); thieves.push({ q: v.q, r: v.r }); } }
    this.emit({ t: 'bees', hives: this.hiveList(), nectars: this.nectarList(), picks, swarms, thieves, born: [], carry: this.carryList(), why }); this.checkEnd(); }
  beeRisk(p, u){ if(u.boss) return 0; const t = this.tile(p.q, p.r); const hv = [...this.tiles.values()].filter(x => x.hive);
    if(u.side !== 'ally') return hv.some(h => dist(h, p) <= 1) ? -2 : 0;
    if(u.pollen) return hv.some(h => dist(h, p) <= 1) ? -9 : -Math.max(0, 5 - Math.min(...hv.map(h => dist(h, p)), 9));
    return t && t.nectar ? -6 : 0; }
  // 별사탕 과자 공장: 별사탕 기계(✦) 곁 1칸에 선 유닛은 라운드마다 별사탕 +1(최대 3, 보스 제외). 3라운드마다 기계가 덜컹이며 예고 → 다음 라운드에 슈거 러시: 별사탕을 가진 아군은 곁 적에게 3×개수×candyX 피해+자신 회복·가속, 별사탕을 가진 적은 곁 아군에게 2×개수. 그 뒤 모두 0
  candyList(){ return [...this.tiles.values()].filter(t => t.candy).map(t => ({ q: t.q, r: t.r })); }
  sugarMap(){ return this.units.filter(v => v.alive && v.sugar > 0).map(v => ({ uid: v.uid, n: v.sugar, ally: v.side === 'ally' })); }
  candyTick(){ const gets = []; const ms = [...this.tiles.values()].filter(t => t.candy); if(!ms.length) return;
    for(const v of this.units){ if(!v.alive || v.boss || (v.sugar || 0) >= 3) continue; const m = ms.find(t => dist(t, v) <= 1); if(!m) continue;
      v.sugar = (v.sugar || 0) + 1; if(v.side === 'ally') this.stat.sugarGet = (this.stat.sugarGet || 0) + 1; gets.push({ q: v.q, r: v.r, fq: m.q, fr: m.r, ally: v.side === 'ally' }); }
    this.emit({ t: 'candies', list: this.candyList(), gets, born: [], sugar: this.sugarMap() }); }
  rushWarn(){ this.rushOn = true; this.emit({ t: 'rushWarn', sugar: this.sugarMap(), list: this.candyList() }); }
  sugarRush(why, side){ this.rushOn = false; const X = this.candyX || 1; const bursts = [], hits = [];
    for(const v of this.units.filter(v => v.alive && v.sugar > 0 && (!side || v.side === side))){ const n = v.sugar; v.sugar = 0; bursts.push({ q: v.q, r: v.r, n, ally: v.side === 'ally' });
      for(const nb of neighbors(v.q, v.r)){ const w = this.unitAt(nb.q, nb.r); if(!w || !w.alive || w.side === v.side) continue;
        if(v.side === 'ally'){ if(w.boss){ this.setSt(w, 'slow', 1); hits.push({ q: w.q, r: w.r }); continue; } this.damage(w, Math.round(3 * n * X) + (this.duos.candyshop ? 4 : 0), ['슈거 러시'], null); this.stat.rushHit = (this.stat.rushHit || 0) + 1; hits.push({ q: w.q, r: w.r }); }
        else if(why !== 'now'){ this.damage(w, 2 * n, ['슈거 러시'], null); hits.push({ q: w.q, r: w.r }); } }
      if(v.side === 'ally' && v.alive){ this.heal(v, 2 * n); this.setSt(v, 'haste', 1); } }
    if(!side) for(const v of this.units) v.sugar = 0;
    this.emit({ t: 'rush', bursts, hits, why, sugar: this.sugarMap() }); this.checkEnd(); }
  candyRisk(p, u){ if(u.boss) return 0; let r = 0; if((u.sugar || 0) < 3 && [...this.tiles.values()].some(t => t.candy && dist(t, p) <= 1)) r -= 3;
    if(this.rushOn){ for(const nb of neighbors(p.q, p.r)){ const w = this.unitAt(nb.q, nb.r); if(!w || !w.alive || w === u || w.side === u.side) continue; if(u.sugar > 0) r -= u.side === 'ally' ? 3 : 2; if(w.sugar > 0) r += u.side === 'ally' ? 2 : 4; } }
    return r; }
  // 잠든 용의 보물 창고: 금화 더미(◈) 위 아군은 라운드마다 게이지 +150·별빛(공격 +30%), 적은 5 회복(욕심쟁이라 떠나지 않아요). 3라운드마다 용이 뒤척이며 예고 → 다음 라운드에 금화 더미와 그 곁 1칸에 불길: 적 9×goldX+화상(보스는 둔화), 아군 4+화상
  goldList(){ return [...this.tiles.values()].filter(t => t.gold).map(t => ({ q: t.q, r: t.r })); }
  goldZone(){ const z = new Set(); for(const t of this.tiles.values()) if(t.gold){ z.add(key(t.q, t.r)); for(const n of neighbors(t.q, t.r)){ const nt = this.tile(n.q, n.r); if(nt && !BLOCK(nt.t)) z.add(key(n.q, n.r)); } } return z; }
  goldTick(){ const grabs = []; for(const t of this.tiles.values()){ if(!t.gold) continue; const v = this.unitAt(t.q, t.r); if(!v || !v.alive) continue;
      if(v.side === 'ally'){ v.gauge += 150; this.setSt(v, 'starlit', 1); this.stat.goldGrab = (this.stat.goldGrab || 0) + 1; grabs.push({ q: t.q, r: t.r, ally: true }); } else { this.heal(v, 5); grabs.push({ q: t.q, r: t.r }); } }
    if(grabs.length) this.emit({ t: 'golds', list: this.goldList(), grabs, born: [] }); }
  breathWarn(){ this.breathAt = this.goldZone(); this.emit({ t: 'breathWarn', hexes: [...this.breathAt].map(k => { const [q, r] = k.split(',').map(Number); return { q, r }; }) }); }
  breathFire(why){ const z = this.goldZone(); this.breathAt = null; const X = this.goldX || 1; const hits = [], burns = [];
    for(const v of this.units.filter(v => v.alive && z.has(key(v.q, v.r)))){
      if(v.side === 'ally'){ if(why === 'now') continue; this.damage(v, 4, ['용의 숨결'], null); if(v.alive) this.setSt(v, 'burn', 1); burns.push({ q: v.q, r: v.r }); continue; }
      if(!v.boss){ this.damage(v, Math.round(9 * X) + (this.duos.hoard ? 4 : 0), ['용의 숨결'], null); this.stat.breathHit = (this.stat.breathHit || 0) + 1; if(v.alive) this.setSt(v, 'burn', 2); } else this.setSt(v, 'slow', 1); hits.push({ q: v.q, r: v.r }); }
    this.emit({ t: 'breath', hexes: [...z].map(k => { const [q, r] = k.split(',').map(Number); return { q, r }; }), hits, burns, why }); this.checkEnd(); }
  goldRisk(p, u){ const t = this.tile(p.q, p.r); const onG = t && t.gold; if(u.side !== 'ally') return onG && !u.boss ? -4 : 0; if(this.breathAt && this.breathAt.has(key(p.q, p.r))) return 9; return onG ? -4 : 0; }
  // 꽃잎 열기구 하늘길: 열기구(❀ 자리에서 출발)는 라운드 시작마다 자기 가로줄을 따라 한 칸 떠가다 끝에서 되돌아와요. 도착한 칸에 모래주머니를 떨어뜨려요: 적은 8×bagX 피해+기절(보스는 둔화), 아군은 보급 상자로 6 회복+가속
  initBalloons(){ this.balId = 0; this.balloons = []; const W = this.map.rows[0].length; for(const t of this.tiles.values()) if(t.bal0) this.balloons.push({ id: this.balId++, q: t.q, r: t.r, ci: t.ci, ri: t.ri, dir: t.ci < W / 2 ? 1 : -1 }); }
  ballNext(b){ const W = this.map.rows[0].length; let d = b.dir, nci = b.ci + d; let m = nci >= 0 && nci < W ? offsetToAxial(nci, b.ri) : null; if(!m || !this.tile(m.q, m.r)){ d = -d; nci = b.ci + d; m = offsetToAxial(nci, b.ri); if(!this.tile(m.q, m.r)) return { q: b.q, r: b.r, ci: b.ci, dir: d }; } return { q: m.q, r: m.r, ci: nci, dir: d }; }
  ballList(){ return this.balloons.map(b => { const n = this.ballNext(b); return { id: b.id, q: b.q, r: b.r, next: { q: n.q, r: n.r } }; }); }
  emitBalloons(x){ this.emit(Object.assign({ t: 'balloons', list: this.ballList(), drops: [], born: [] }, x || {})); }
  ballRisk(p, u){ let r = 0; for(const b of this.balloons){ const n = this.ballNext(b); if(n.q === p.q && n.r === p.r) r += u.side === 'ally' ? -6 : (u.boss ? 0 : 8); } return r; }
  ballTick(why){ const X = this.bagX || 1; const drops = [];
    for(const b of this.balloons){ if(why === 'tick'){ const n = this.ballNext(b); b.q = n.q; b.r = n.r; b.ci = n.ci; b.dir = n.dir; }
      const v = this.unitAt(b.q, b.r); if(!v || !v.alive){ drops.push({ q: b.q, r: b.r, kind: 'miss' }); continue; }
      if(v.side === 'ally'){ this.heal(v, 6); this.setSt(v, 'haste', 1); this.stat.bagGift = (this.stat.bagGift || 0) + 1; drops.push({ q: b.q, r: b.r, kind: 'gift' }); }
      else { this.damage(v, Math.round(8 * X) + (this.duos.petalsky ? 4 : 0), ['모래주머니'], null); this.stat.bagHit = (this.stat.bagHit || 0) + 1; if(v.alive) this.setSt(v, v.boss ? 'slow' : 'stun', 1); drops.push({ q: b.q, r: b.r, kind: 'hit' }); } }
    this.emitBalloons({ drops, why }); this.checkEnd(); }
  // 노을 진 거인 놀이터: 시소(⚖)는 같은 줄 두 칸이 한 쌍. 라운드 시작에 한쪽 끝에 아군이 서 있으면 쿵! 맞은편 끝 위 적은 2칸 튕겨 나가며 7×sawX 피해+기절, 맞은편 끝 곁의 적은 1칸 밀리며 5×sawX 피해+둔화(보스는 둔화만). 아군은 수호
  initSaws(){ const cs = [...this.tiles.values()].filter(t => t.saw && !t.smate).sort((a, b) => a.ri - b.ri || a.ci - b.ci); for(let i = 0; i + 1 < cs.length; i += 2){ cs[i].smate = { q: cs[i + 1].q, r: cs[i + 1].r }; cs[i + 1].smate = { q: cs[i].q, r: cs[i].r }; } for(const t of cs) if(!t.smate) t.saw = false; }
  sawList(){ const out = []; for(const t of this.tiles.values()) if(t.saw && t.smate && (t.q < t.smate.q || (t.q === t.smate.q && t.r < t.smate.r))) out.push({ a: { q: t.q, r: t.r }, b: { q: t.smate.q, r: t.smate.r }, down: t.sdown || 0 }); return out; }
  sawRisk(p, u){ let r = 0; if(u.side === 'ally'){ const t = this.tile(p.q, p.r); if(t && t.saw && t.smate){ r -= 1; for(const v of this.units) if(v.alive && v.side !== 'ally' && dist(v, t.smate) <= 1) r -= 5; } return r; }
    if(u.boss) return 0; for(const t of this.tiles.values()) if(t.saw && t.smate){ const a = this.unitAt(t.q, t.r); if(a && a.alive && a.side === 'ally' && dist(p, t.smate) <= 1) r += 7; } return r; }
  sawTick(why){ const X = this.sawX || 1; const flings = [], guards = []; const hit = new Set();
    for(const t of this.tiles.values()){ if(!t.saw || !t.smate) continue; const a = this.unitAt(t.q, t.r); if(!a || !a.alive || a.side !== 'ally') continue; const m = this.tile(t.smate.q, t.smate.r);
      const tg = this.units.filter(v => v.alive && v.side !== 'ally' && !hit.has(v) && dist(v, m) <= 1); if(!tg.length) continue;
      t.sdown = 1; m.sdown = 0; this.setSt(a, 'guard', 1); guards.push({ q: a.q, r: a.r }); this.stat.sawRide = (this.stat.sawRide || 0) + 1;
      for(const e of tg){ hit.add(e); const on = e.q === m.q && e.r === m.r; const from = { q: e.q, r: e.r };
        if(!e.boss){ const d = on ? dirTo(t, m) : dirTo(m, e); if(d >= 0) this.push(e, d, on ? 2 : 1, null, true); }
        if(e.alive){ this.damage(e, Math.round((on ? 7 : 5) * X) + (this.duos.seesaw ? 4 : 0), ['시소'], null); this.stat.sawHit = (this.stat.sawHit || 0) + 1; if(e.alive) this.setSt(e, e.boss || !on ? 'slow' : 'stun', 1); }
        flings.push({ uid: e.uid, from, to: { q: e.q, r: e.r }, c: { q: m.q, r: m.r } }); } }
    this.emit({ t: 'saws', list: this.sawList(), flings, guards, why }); this.checkEnd(); }
  // 비 내리는 우산 숲: 큰 우산(☂) 곁 1칸은 마른 땅. 3라운드마다 소나기 예고 → 다음 라운드에 쏟아져요. 젖은 칸 적은 7×rainX 피해+둔화(보스는 둔화만), 젖은 칸 아군은 3 피해, 우산 밑 아군은 5 회복+수호
  umbList(){ return [...this.tiles.values()].filter(t => t.umb).map(t => ({ q: t.q, r: t.r })); }
  emitUmbs(x){ this.emit(Object.assign({ t: 'umbs', list: this.umbList(), born: [] }, x || {})); }
  dry(p){ for(const t of this.tiles.values()) if(t.umb && dist(p, t) <= 1) return true; return false; }
  rainWarn(){ const hs = [...this.tiles.values()].filter(t => !BLOCK(t.t) && !this.dry(t)).map(t => ({ q: t.q, r: t.r })); this.rainAt = new Set(hs.map(h => key(h.q, h.r))); this.emit({ t: 'rainWarn', hexes: hs }); }
  rainFall(_, why){ this.rainAt = null; const X = this.rainX || 1; const hits = [], wets = [], shel = [];
    for(const v of this.units.filter(v => v.alive)){ const d = this.dry(v);
      if(v.side === 'ally'){ if(d){ this.heal(v, 5); this.setSt(v, 'guard', 1); shel.push({ q: v.q, r: v.r }); this.stat.rainShelter = (this.stat.rainShelter || 0) + 1; } else if(why !== 'now'){ this.damage(v, 3, ['소나기'], null); wets.push({ q: v.q, r: v.r }); } continue; }
      if(d) continue; if(!v.boss){ this.damage(v, Math.round(7 * X) + (this.duos.drizzle ? 4 : 0), ['소나기'], null); this.stat.rainHit = (this.stat.rainHit || 0) + 1; } if(v.alive) this.setSt(v, 'slow', 1); hits.push({ q: v.q, r: v.r }); }
    this.emit({ t: 'rain', hits, wets, shel, why, list: this.umbList() }); this.checkEnd(); }
  // 빛바랜 오르골 마을: 오르골(♪)은 라운드 시작마다 곁(1칸)에 아군이 있으면 태엽이 1칸 감기고, 적만 있으면 1칸 풀려요. 3칸이 다 감기면 연주: 2칸 안 적은 오르골 쪽으로 한 칸 끌려오며 6×orgelX 피해+둔화, 아군은 가속+4 회복
  orgelList(){ return [...this.tiles.values()].filter(t => t.orgel).map(t => ({ q: t.q, r: t.r, wind: t.wind })); }
  emitOrgels(x){ this.emit(Object.assign({ t: 'orgels', list: this.orgelList(), plays: [], pulls: [], hits: [], cheers: [], born: [], wound: [] }, x || {})); }
  orgelTick(why){ const X = this.orgelX || 1; const plays = [], pulls = [], hits = [], cheers = [], wound = []; const hitSet = new Set();
    for(const t of [...this.tiles.values()].filter(t => t.orgel)){
      if(why === 'tick'){ const near = this.units.filter(v => v.alive && dist(v, t) <= 1); if(near.some(v => v.side === 'ally')){ if(t.wind < 3){ t.wind++; wound.push({ q: t.q, r: t.r }); this.stat.windUp = (this.stat.windUp || 0) + 1; } } else if(near.length && t.wind > 0) t.wind--; if(t.wind < 3) continue; }
      else if(t.wind < 1) continue;
      plays.push({ q: t.q, r: t.r }); t.wind = 0; this.stat.orgelPlay = (this.stat.orgelPlay || 0) + 1;
      for(const v of this.units.filter(v => v.alive && dist(v, t) <= 2 && dist(v, t) >= 1)){
        if(v.side === 'ally'){ this.setSt(v, 'haste', 1); this.heal(v, 4); cheers.push({ q: v.q, r: v.r }); continue; }
        if(hitSet.has(v)) continue; hitSet.add(v); const from = { q: v.q, r: v.r }; if(!v.boss && dist(v, t) === 2){ const d = dirTo(v, t); if(d >= 0) this.push(v, d, 1, null, true); } pulls.push({ from, to: { q: v.q, r: v.r }, c: { q: t.q, r: t.r } });
        if(v.alive){ this.damage(v, Math.round(6 * X) + (this.duos.duet ? 4 : 0), ['오르골'], null); this.stat.orgelHit = (this.stat.orgelHit || 0) + 1; if(v.alive) this.setSt(v, 'slow', 1); hits.push({ q: v.q, r: v.r }); } } }
    this.emitOrgels({ plays, pulls, hits, cheers, wound, why }); this.checkEnd(); }
  // 잠든 거인의 정원: 숨 돌기(°)는 매 라운드 시작에 거인이 숨 쉬면 솟았다 가라앉았다 번갈아요. 솟은 돌기 위에서 치면 +25%, 막 솟는 돌기 위 적은 7×knollX 피해+기절, 아군은 수호
  orgelRisk(p, u){ let r = 0; for(const t of this.tiles.values()) if(t.orgel){ const d = dist(p, t); if(d === 1) r += u.side === 'ally' ? -2 : (t.wind >= 2 ? 2 : 0); if(u.side !== 'ally' && !u.boss && t.wind >= 2 && d === 2) r += 4; } return r; }
  knollList(){ return [...this.tiles.values()].filter(t => t.knoll).map(t => ({ q: t.q, r: t.r, up: t.up })); }
  emitKnolls(x){ this.emit(Object.assign({ t: 'knolls', list: this.knollList(), tosses: [], rises: [], born: [] }, x || {})); }
  breathe(why){ const X = this.knollX || 1; const tosses = [], rises = [];
    for(const t of [...this.tiles.values()].filter(t => t.knoll)){ t.up = t.up ? 0 : 1; if(!t.up) continue; const v = this.unitAt(t.q, t.r); if(!v || !v.alive) continue;
      if(v.side === 'ally'){ this.setSt(v, 'guard', 1); rises.push({ q: v.q, r: v.r }); this.stat.knollRise = (this.stat.knollRise || 0) + 1; }
      else { this.damage(v, Math.round(7 * X) + (this.duos.mossback ? 4 : 0), ['거인의 숨'], null); this.stat.knollToss = (this.stat.knollToss || 0) + 1; if(v.alive) this.setSt(v, v.boss ? 'slow' : 'stun', 1); tosses.push({ q: v.q, r: v.r }); } }
    this.emitKnolls({ tosses, rises, why }); this.checkEnd(); }
  // 거꾸로 흐르는 폭포: 폭포(¬)는 매 라운드 시작에 곁 1칸 적을 바깥으로 밀어내며 5×fallX 피해+둔화, 위에 선 아군은 6 회복
  fallList(){ return [...this.tiles.values()].filter(t => t.fall).map(t => ({ q: t.q, r: t.r })); }
  emitFalls(x){ this.fallAt = new Set(); for(const t of this.tiles.values()) if(t.fall) for(const n of neighbors(t.q, t.r)) this.fallAt.add(key(n.q, n.r)); if(!this.fallAt.size) this.fallAt = null; this.emit(Object.assign({ t: 'falls', list: this.fallList(), pushes: [], hits: [], heals: [], born: [] }, x || {})); }
  sprayTick(why){ const X = this.fallX || 1; const pushes = [], hits = [], heals = []; const n = why === 'now' ? 2 : 1; const done = new Set();
    for(const t of [...this.tiles.values()].filter(t => t.fall)){ const on = this.unitAt(t.q, t.r); if(on && on.alive && on.side === 'ally' && !done.has(on)){ done.add(on); this.heal(on, 6); heals.push({ q: on.q, r: on.r }); this.stat.sprayHeal = (this.stat.sprayHeal || 0) + 1; }
      for(const [d, [dq, dr]] of DIRS.entries()){ const v = this.unitAt(t.q + dq, t.r + dr); if(!v || !v.alive || v.side === 'ally' || done.has(v)) continue; done.add(v); const from = { q: v.q, r: v.r }; if(!v.boss) this.push(v, d, n, null, true); pushes.push({ from, to: { q: v.q, r: v.r }, c: { q: t.q, r: t.r } });
        if(v.alive){ this.damage(v, Math.round(5 * X) + (this.duos.twinfall ? 4 : 0), ['물보라'], null); this.stat.sprayHit = (this.stat.sprayHit || 0) + 1; if(v.alive) this.setSt(v, 'slow', 1); hits.push({ q: v.q, r: v.r }); } } }
    this.emitFalls({ pushes, hits, heals, why }); this.checkEnd(); }
  // 별빛 사막 기차: 화물칸(¦)은 매 라운드 시작에 위에 탄 모두를 beltDir로 한 칸 실어 나르고, 실려 간 적은 5×beltX 피해+둔화, 아군은 별빛
  beltList(){ return [...this.tiles.values()].filter(t => t.belt).map(t => ({ q: t.q, r: t.r, d: t.beltDir })); }
  emitBelts(x){ this.beltAt = new Set(this.beltList().map(b => key(b.q, b.r))); if(!this.beltAt.size) this.beltAt = null; this.emit(Object.assign({ t: 'belts', list: this.beltList(), moves: [], hits: [], born: [] }, x || {})); }
  beltTick(why){ const X = this.beltX || 1; const moves = []; const hits = []; const steps = why === 'now' ? 2 : 1; const rode = new Set();
    for(let st = 0; st < steps; st++){ const riders = this.units.filter(v => v.alive && this.tile(v.q, v.r) && this.tile(v.q, v.r).belt && !v.boss);
      riders.sort((a, b) => { const ta = this.tile(a.q, a.r), tb = this.tile(b.q, b.r); const pa = DIRS[ta.beltDir][0] * a.q + DIRS[ta.beltDir][1] * a.r, pb = DIRS[tb.beltDir][0] * b.q + DIRS[tb.beltDir][1] * b.r; return pb - pa; });
      for(const v of riders){ if(!v.alive) continue; const t = this.tile(v.q, v.r); if(!t || !t.belt) continue; const from = { q: v.q, r: v.r }; if(v.side === 'ally'){ const nt = this.tile(v.q + DIRS[t.beltDir][0], v.r + DIRS[t.beltDir][1]); if(!nt || BLOCK(nt.t) || this.unitAt(nt.q, nt.r)){ rode.add(v); continue; } } this.push(v, t.beltDir, 1, null, true); moves.push({ from, to: { q: v.q, r: v.r }, side: v.side === 'ally' ? 'ally' : 'enemy' }); rode.add(v); } }
    for(const v of rode){ if(!v.alive) continue; hits.push({ q: v.q, r: v.r, side: v.side === 'ally' ? 'ally' : 'enemy' });
      if(v.side === 'ally'){ this.setSt(v, 'starlit', 1); this.stat.beltRide = (this.stat.beltRide || 0) + 1; } else { this.damage(v, Math.round(5 * X) + (this.duos.starrail ? 4 : 0), ['별빛 화물칸'], null); this.stat.beltHit = (this.stat.beltHit || 0) + 1; if(v.alive) this.setSt(v, 'slow', 1); } }
    this.emitBelts({ moves, hits, why }); this.checkEnd(); }
  // 산호 등대 해구: 산호 등불(¶)은 매 라운드 3칸 안 가장 가까운 적(보스 제외)을 한 칸 끌어오고, 곁 1칸 적에게 6×coralX 피해+둔화, 곁 아군은 수호
  coralList(){ return [...this.tiles.values()].filter(t => t.coral).map(t => { const v = this.coralTarget(t); return { q: t.q, r: t.r, tq: v ? v.q : null, tr: v ? v.r : null }; }); }
  coralTarget(t){ return this.units.filter(v => v.alive && v.side !== 'ally' && !v.boss && dist(v, t) >= 2 && dist(v, t) <= 3).sort((a, b) => dist(a, t) - dist(b, t) || b.hp - a.hp)[0] || null; }
  coralZone(){ this.coralAt = new Set(); for(const t of this.tiles.values()) if(t.coral){ this.coralAt.add(key(t.q, t.r)); for(const n of neighbors(t.q, t.r)) this.coralAt.add(key(n.q, n.r)); } if(!this.coralAt.size) this.coralAt = null; }
  emitCorals(x){ const L = this.coralList(); this.coralZone(); this.emit(Object.assign({ t: 'corals', list: L, pulls: [], hits: [], born: [] }, x || {})); }
  coralTick(why){ const X = this.coralX || 1; const pulls = []; const hits = []; const corals = [...this.tiles.values()].filter(t => t.coral); const moved = new Set();
    for(const t of corals){ const vs = why === 'now' ? this.units.filter(v => v.alive && v.side !== 'ally' && dist(v, t) >= 2 && dist(v, t) <= 3) : [this.coralTarget(t)].filter(Boolean);
      for(const v of vs){ if(moved.has(v)) continue; const d = dirTo(v, t); if(d < 0 || d === undefined) continue; const from = { q: v.q, r: v.r }; this.push(v, d, 1, null, true); if(v.q !== from.q || v.r !== from.r){ moved.add(v); pulls.push({ from, to: { q: v.q, r: v.r }, c: { q: t.q, r: t.r } }); this.stat.coralPull = (this.stat.coralPull || 0) + 1; } } }
    const seen = new Set();
    for(const t of corals){ for(const h of [{ q: t.q, r: t.r }, ...neighbors(t.q, t.r)]){ const v = this.unitAt(h.q, h.r); if(!v || !v.alive || seen.has(v)) continue; seen.add(v); hits.push({ q: h.q, r: h.r, side: v.side === 'ally' ? 'ally' : 'enemy', c: { q: t.q, r: t.r } });
        if(v.side === 'ally'){ this.setSt(v, 'guard', 1); this.stat.coralGuard = (this.stat.coralGuard || 0) + 1; } else { this.damage(v, Math.round(6 * X) + (this.duos.reeflight ? 4 : 0), ['산호 등불'], null); this.stat.coralHit = (this.stat.coralHit || 0) + 1; if(v.alive) this.setSt(v, 'slow', 1); } } }
    this.emitCorals({ pulls, hits, why }); this.checkEnd(); }
  dialTick(){ this.dialStrike(false, 'tick'); for(const t of this.tiles.values()) if(t.dial) t.dialDir = (t.dialDir + 5) % 6; this.emitDials({ turned: true }); }
  // 반딧불 늪: 반딧불 떼(¤)는 매 라운드 가장 가까운 적 쪽으로 한 칸씩 날아가요(다음 칸 미리 표시). 적에게 닿으면 쏘고(6×flyX 피해+둔화) 흩어졌다가
  // 2라운드 뒤 처음 자리에 다시 모여요. 라운드 시작에 반딧불 떼 위에 선 아군은 4 회복+별빛
  enemiesOf(u){ return this.units.filter(v => v.alive && (v.side === 'ally') !== (u.side === 'ally')); }
  flyStep(t){ const foes = this.units.filter(v => v.alive && v.side !== 'ally'); const e = foes.sort((a, b) => dist(a, t) - dist(b, t))[0]; if(!e) return null; if(dist(e, t) <= 1) return { q: e.q, r: e.r, sting: true };
    let best = null, bd = dist(e, t); for(const h of neighbors(t.q, t.r)){ const tt = this.tile(h.q, h.r); if(!tt || BLOCK(tt.t) || tt.fly) continue; const d = dist(e, h); if(d < bd){ bd = d; best = h; } } return best ? { q: best.q, r: best.r } : null; }
  flyList(){ return [...this.tiles.values()].filter(t => t.fly).map(t => { const n = this.flyStep(t); return { q: t.q, r: t.r, nq: n ? n.q : t.q, nr: n ? n.r : t.r, sting: !!(n && n.sting) }; }); }
  emitFlies(x){ this.flyNext = new Set(this.flyList().map(f => key(f.nq, f.nr))); this.emit(Object.assign({ t: 'flies', list: this.flyList(), moves: [], stings: [], born: [] }, x || {})); }
  flySting(pairs, why){ const X = this.flyX || 1; const stings = []; for(const { t, e } of pairs){ t.fly = false; if(t.flyHome) t.flyCd = 2; else { const h = [...this.tiles.values()].find(x => x.flyHome && !x.fly && !x.flyCd); if(h) h.flyCd = 2; } stings.push({ q: e.q, r: e.r, from: { q: t.q, r: t.r } });
      this.damage(e, Math.round(6 * X) + (this.duos.wildglow ? 4 : 0), ['반딧불'], null); this.stat.flyHit = (this.stat.flyHit || 0) + 1; if(e.alive) this.setSt(e, 'slow', 1); }
    this.emitFlies({ stings, why }); this.checkEnd(); }
  flyTick(){ for(const t of this.tiles.values()){ if(!t.fly) continue; const v = this.unitAt(t.q, t.r); if(v && v.alive && v.side === 'ally'){ this.heal(v, 4); this.setSt(v, 'starlit', 1); this.stat.flyRest = (this.stat.flyRest || 0) + 1; } }
    const moves = [], pairs = []; for(const t of [...this.tiles.values()].filter(t => t.fly)){ const n = this.flyStep(t); if(!n) continue; if(n.sting){ const e = this.unitAt(n.q, n.r); if(e && e.alive) pairs.push({ t, e }); continue; } const nt = this.tile(n.q, n.r); if(nt.fly) continue; t.fly = false; nt.fly = true; moves.push({ from: { q: t.q, r: t.r }, to: { q: n.q, r: n.r } }); }
    const born = []; for(const t of this.tiles.values()){ if(t.flyCd > 0){ t.flyCd--; if(!t.flyCd && !t.fly && !this.unitAt(t.q, t.r)){ t.fly = true; born.push({ q: t.q, r: t.r }); } } }
    if(pairs.length) this.emitFlies({ moves, born }), this.flySting(pairs, 'tick'); else this.emitFlies({ moves, born }); }
  // 거울 호수의 성: 호수 거울(') 위에 선 이의 물그림자가 위아래가 뒤집힌 자리(같은 세로줄, 맨 아래−줄)에 비쳐요. 2라운드마다(예고 뒤) 그 자리와 둘레를 쳐요:
  // 비친 자리 2칸 안: 아군 물그림자면 적 9(바깥 고리 6)×lakeX 피해+둔화·아군 수호, 적 물그림자면 아군 6(바깥 4) 피해. 예고 때 자리는 고정돼요
  poolList(){ return [...this.tiles.values()].filter(t => t.pool).map(t => { const m = this.lakeMirror(t); return { q: t.q, r: t.r, mq: m.q, mr: m.r }; }); }
  lakeMirror(t){ const H = this.map.rows.length; return offsetToAxial(t.ci, H - 1 - t.ri); }
  lakePlans(){ const out = []; for(const t of this.tiles.values()){ if(!t.pool) continue; const v = this.unitAt(t.q, t.r); if(!v || !v.alive) continue; const c = this.lakeMirror(t); if(!this.tile(c.q, c.r)) continue;
      const hexes = [...this.tiles.values()].filter(tt => !BLOCK(tt.t) && dist(tt, c) <= 2).map(tt => ({ q: tt.q, r: tt.r, d: dist(tt, c) })); out.push({ from: { q: t.q, r: t.r }, to: { q: c.q, r: c.r }, side: v.side === 'ally' ? 'ally' : 'enemy', uid: v.uid, hexes }); } return out; }
  poolScore(t, u){ const c = this.lakeMirror(t); const n = this.units.filter(v => v.alive && v !== u && v.side !== u.side && dist(v, c) <= 1).length; return n ? n * (this.round % 2 === 1 ? 8 : 4) + 2 : -1; }
  lakeWarn(){ const pl = this.lakePlans(); this.lakeLock = pl; this.lakeAt = new Map(); for(const p of pl) for(const h of p.hexes){ const k = key(h.q, h.r); if(!this.lakeAt.has(k)) this.lakeAt.set(k, new Set()); this.lakeAt.get(k).add(p.side); } if(pl.length) this.emit({ t: 'lakeWarn', plans: pl }); }
  lakeStrike(plans, why = 'lake'){ const pl = plans || this.lakeLock || []; if(!plans){ this.lakeLock = null; this.lakeAt = null; } if(!pl.length) return; const X = this.lakeX || 1; this.emit({ t: 'lakeStrike', plans: pl, why }); const done = new Set();
    for(const p of pl) for(const h of p.hexes){ const v = this.unitAt(h.q, h.r); if(!v || !v.alive) continue; const vs = v.side === 'ally' ? 'ally' : 'enemy'; const dk = v.uid + ':' + p.side; if(done.has(dk)) continue; done.add(dk);
      if(p.side === 'ally'){ if(vs !== 'ally'){ this.damage(v, Math.round((h.d > 1 ? 6 : 9) * X) + (this.duos.twinlake ? 5 : 0), ['물그림자'], null); this.stat.lakeHit = (this.stat.lakeHit || 0) + 1; if(v.alive) this.setSt(v, 'slow', 1); } else { this.setSt(v, 'guard', 1); this.stat.lakeGuard = (this.stat.lakeGuard || 0) + 1; } }
      else if(vs === 'ally'){ this.damage(v, h.d > 1 ? 4 : 6, ['물그림자'], null); this.stat.lakeTaken = (this.stat.lakeTaken || 0) + 1; } }
    this.checkEnd(); }
  // 꿈꾸는 등대 섬: 꿈 등불(`)은 밟은 편의 빛이 돼요. 3라운드마다(예고 뒤) 주인 있는 등불 둘레 2칸에 꿈 물결:
  // 아군 등불이면 적 7×lampX 피해+기절·아군 5 회복+별빛, 적 등불이면 아군 5 피해+둔화·적 수호
  lampList(){ return [...this.tiles.values()].filter(t => t.lamp).map(t => ({ q: t.q, r: t.r, own: t.lampOwn })); }
  emitLamps(took){ this.emit({ t: 'lamps', list: this.lampList(), took: took || [] }); }
  lampTouch(u){ if(!this.map.dreamisle && !this.lampList().length) return; const t = this.tile(u.q, u.r); const sd = u.side === 'ally' ? 'ally' : 'enemy'; if(!t || !t.lamp || t.lampOwn === sd || !u.alive) return; t.lampOwn = sd; if(sd === 'ally') this.stat.lampTake = (this.stat.lampTake || 0) + 1; this.emit({ t: 'text', uid: u.uid, txt: sd === 'ally' ? '🏮 등불 밝힘!' : '🏮 등불 빼앗김', color: sd === 'ally' ? '#FFE08A' : '#C8A8FF' }); this.emitLamps([{ q: t.q, r: t.r }]); }
  dreamZones(ls){ return (ls || this.lampList().filter(l => l.own)).map(l => ({ q: l.q, r: l.r, own: l.own, hexes: [...this.tiles.values()].filter(t => !BLOCK(t.t) && dist(t, l) <= 2).map(t => ({ q: t.q, r: t.r })) })); }
  dreamWarnL(){ const zs = this.dreamZones(); this.lampAt = new Map(); for(const z of zs) for(const h of z.hexes){ const k = key(h.q, h.r); if(!this.lampAt.has(k)) this.lampAt.set(k, new Set()); this.lampAt.get(k).add(z.own); } if(zs.length) this.emit({ t: 'dreamWarn', zones: zs }); }
  dreamTide(ls, why = 'tide'){ this.lampAt = null; const zs = this.dreamZones(ls); if(!zs.length) return; const X = this.lampX || 1; this.emit({ t: 'dreamTide', zones: zs, why }); const done = new Set();
    for(const z of zs) for(const h of z.hexes){ const v = this.unitAt(h.q, h.r); if(!v || !v.alive) continue; const vs = v.side === 'ally' ? 'ally' : 'enemy'; const dk = v.uid + ':' + z.own; if(done.has(dk)) continue; done.add(dk);
      if(z.own === 'ally'){ if(vs !== 'ally'){ this.damage(v, Math.round(7 * X) + (this.duos.lullabylamp ? 5 : 0), ['꿈 물결'], null); this.stat.dreamHit = (this.stat.dreamHit || 0) + 1; if(v.alive){ if(v.boss) this.setSt(v, 'slow', 1); else this.setSt(v, 'stun', 1); } } else { this.heal(v, 5); this.setSt(v, 'starlit', 1); this.stat.dreamRest = (this.stat.dreamRest || 0) + 1; } }
      else { if(vs === 'ally'){ this.damage(v, 5, ['꿈 물결'], null); if(v.alive) this.setSt(v, 'slow', 1); this.stat.dreamTaken = (this.stat.dreamTaken || 0) + 1; } else this.setSt(v, 'guard', 1); } }
    this.checkEnd(); }
  // 유성우 천문대: 망원경(/) 위에 선 이는 가장 가까운 상대를 겨눠요. 3라운드마다(예고 뒤) 겨눈 자리(+둘레)에 유성이 떨어져요.
  // 아군이 겨눈 유성은 적 10×meteorX 피해+화상, 적이 겨눈 유성은 아군 6 피해. 예고 때 자리는 고정돼요
  scopeList(){ return [...this.tiles.values()].filter(t => t.scope).map(t => ({ q: t.q, r: t.r })); }
  meteorPlans(){ const out = []; for(const t of this.tiles.values()){ if(!t.scope) continue; const u = this.unitAt(t.q, t.r); if(!u || !u.alive) continue; const f = this.units.filter(v => v.alive && v.side !== u.side).sort((a, b) => dist(a, u) - dist(b, u))[0]; if(!f) continue;
      const hexes = [{ q: f.q, r: f.r }, ...neighbors(f.q, f.r).filter(h => { const tt = this.tile(h.q, h.r); return tt && !BLOCK(tt.t); })]; out.push({ from: { q: t.q, r: t.r }, to: { q: f.q, r: f.r }, side: u.side === 'ally' ? 'ally' : 'enemy', hexes }); } return out; }
  meteorWarn(){ const pl = this.meteorPlans(); this.meteorLock = pl; this.meteorAt = new Map(); for(const p of pl) for(const h of p.hexes){ const k = key(h.q, h.r); if(!this.meteorAt.has(k)) this.meteorAt.set(k, new Set()); this.meteorAt.get(k).add(p.side); } if(pl.length) this.emit({ t: 'meteorWarn', plans: pl }); }
  meteorFall(plans, why = 'meteor'){ const pl = plans || this.meteorLock || []; if(!plans){ this.meteorLock = null; this.meteorAt = null; } if(!pl.length) return; const X = this.meteorX || 1; this.emit({ t: 'meteors', plans: pl, why });
    for(const p of pl) for(const h of p.hexes){ const v = this.unitAt(h.q, h.r); if(!v || !v.alive) continue;
      if(p.side === 'ally' && v.side !== 'ally'){ this.damage(v, Math.round(10 * X) + (this.duos.starwatch ? 5 : 0), ['유성'], null); this.stat.meteorHit = (this.stat.meteorHit || 0) + 1; if(v.alive) this.setSt(v, 'burn', 1); }
      else if(p.side !== 'ally' && v.side === 'ally'){ this.damage(v, 6, ['유성'], null); this.stat.meteorTaken = (this.stat.meteorTaken || 0) + 1; } }
    this.checkEnd(); }
  // 오로라 빙하 정상: 얇은 얼음(_) 위에서 상대에게 맞으면 금이 가고, 두 번째에 깨져 빠져요(적 9×iceX 피해+기절, 아군 6+기절). 깨진 자리는 3라운드 크레바스.
  // 3라운드마다(예고 뒤) 오로라: 얼음 위 적은 얼음이 깨져 빠지고, 얼음 위 아군은 6 회복+별빛, 크레바스는 다시 얼어요
  iceList(){ return [...this.tiles.values()].filter(t => t.thin).map(t => ({ q: t.q, r: t.r, n: t.thin })); }
  emitIce(o = {}){ this.emit({ t: 'ice', list: this.iceList(), cracked: o.cracked || [], broke: o.broke || [], born: o.born || [] }); }
  crackAt(v){ const t = this.tile(v.q, v.r); if(!t || !(t.thin > 0)) return; t.thin--; if(t.thin > 0){ this.emit({ t: 'text', uid: v.uid, txt: '💢 쩍!', color: '#BFEAFF' }); this.emitIce({ cracked: [{ q: t.q, r: t.r }] }); return; }
    t.thin = -3; this.emitIce({ broke: [{ q: t.q, r: t.r }] }); this.emit({ t: 'text', uid: v.uid, txt: '🧊 풍덩!', color: '#9FE8FF' });
    if(v.side !== 'ally'){ this.stat.plunge = (this.stat.plunge || 0) + 1; this.damage(v, Math.round(9 * (this.iceX || 1)) + (this.duos.glacier ? 5 : 0), ['빙하 균열'], null); }
    else { this.stat.allyPlunge = (this.stat.allyPlunge || 0) + 1; this.damage(v, 4, ['빙하 균열'], null); }
    if(v.alive) this.setSt(v, v.side === 'ally' ? 'slow' : 'stun', 1); this.checkEnd(); }
  iceTick(){ let ch = false; for(const t of this.tiles.values()) if(t.thin < 0 && ++t.thin === 0){ t.thin = 2; ch = true; } if(ch) this.emitIce(); }
  auroraHexes(){ return [...this.tiles.values()].filter(t => t.thin).map(t => ({ q: t.q, r: t.r })); }
  auroraWarn(){ const hs = this.auroraHexes(); this.auroraAt = new Set(hs.map(h => key(h.q, h.r))); if(hs.length) this.emit({ t: 'auroraWarn', hexes: hs }); }
  aurora(why = 'aurora'){ this.auroraAt = null; const hs = this.auroraHexes(); if(!hs.length) return; this.emit({ t: 'aurora', hexes: hs, why });
    let ch = false; for(const t of this.tiles.values()) if(t.thin < 0 && !this.unitAt(t.q, t.r)){ t.thin = 2; ch = true; } if(ch) this.emitIce();
    for(const h of hs){ const t = this.tile(h.q, h.r); const v = this.unitAt(h.q, h.r); if(!(t.thin > 0) || !v || !v.alive) continue;
      if(v.side !== 'ally'){ t.thin = 1; this.stat.auroraHit = (this.stat.auroraHit || 0) + 1; this.crackAt(v); }
      else { this.heal(v, 6); this.setSt(v, 'starlit', 1); this.stat.auroraLit = (this.stat.auroraLit || 0) + 1; } }
    this.checkEnd(); }
  mirageList(){ return [...this.tiles.values()].filter(t => t.mirage).map(t => ({ q: t.q, r: t.r, on: t.mirage > 0 })); }
  emitMirages(gone, born){ this.emit({ t: 'mirages', list: this.mirageList(), gone: gone || [], born: born || [] }); }
  mirageTick(){ let ch = false; for(const t of this.tiles.values()) if(t.mirage < 0 && ++t.mirage === 0){ t.mirage = 1; ch = true; } if(ch) this.emitMirages(); }
  glareHexes(){ const on = [...this.tiles.values()].filter(t => t.mirage > 0); const out = []; for(const t of this.tiles.values()) if(!BLOCK(t.t) && !(t.mirage > 0) && on.some(m => dist(m, t) === 1)) out.push({ q: t.q, r: t.r }); return out; }
  glareWarn(){ const hs = this.glareHexes(); this.glareAt = new Set(hs.map(h => key(h.q, h.r))); if(hs.length) this.emit({ t: 'glareWarn', hexes: hs }); }
  glare(why = 'glare'){ this.glareAt = null; const hs = this.glareHexes(); if(!hs.length) return; const X = this.glareX || 1; this.emit({ t: 'glare', hexes: hs, mirages: this.mirageList().filter(m => m.on), why });
    for(const h of hs){ const v = this.unitAt(h.q, h.r); if(!v || !v.alive) continue;
      if(v.side !== 'ally'){ this.damage(v, Math.round(8 * X) + (this.duos.sunglass ? 5 : 0), ['눈부심'], null); this.stat.glareHit = (this.stat.glareHit || 0) + 1; if(v.alive) this.setSt(v, 'mark', 1); }
      else { this.setSt(v, 'starlit', 1); this.stat.glareLit = (this.stat.glareLit || 0) + 1; } }
    this.checkEnd(); }
  stallList(){ return [...this.tiles.values()].filter(t => t.stall).map(t => ({ q: t.q, r: t.r, lit: t.stall > 0 })); }
  emitStalls(born){ this.emit({ t: 'stalls', list: this.stallList(), born: born || [] }); }
  emitLanterns(){ this.emit({ t: 'lanterns', carriers: this.units.filter(u => u.alive && u.lantern).map(u => u.uid) }); }
  stallTouch(u){ if(!this.map.fest && !this.stallList().length) return; const t = this.tile(u.q, u.r); if(!t || !(t.stall > 0) || u.lantern || !u.alive) return; u.lantern = true; t.stall = -3; if(u.side === 'ally') this.stat.lanternGet = (this.stat.lanternGet || 0) + 1;
    this.emit({ t: 'text', uid: u.uid, txt: '🏮 등불!', color: '#FFB060' }); this.emitStalls([]); this.emitLanterns(); }
  stallTick(){ let ch = false; for(const t of this.tiles.values()) if(t.stall < 0 && ++t.stall === 0){ t.stall = 1; ch = true; } if(ch) this.emitStalls([]); }
  festPlans(only){ const out = []; for(const u of this.units){ if(!u.alive || !u.lantern || (only && u.side !== only)) continue; const foes = this.units.filter(v => v.alive && v.side !== u.side); if(!foes.length) continue;
      const f = foes.slice().sort((a, b) => dist(a, u) - dist(b, u))[0]; const hexes = [...this.tiles.values()].filter(t => !BLOCK(t.t) && dist(t, f) <= 1).map(t => ({ q: t.q, r: t.r })); out.push({ uid: u.uid, side: u.side, hexes }); } return out; }
  festWarn(){ const plans = this.festPlans(); this.festPlan = plans; this.festFoe = new Set(); this.festAlly = new Set(); for(const p of plans) for(const h of p.hexes) (p.side === 'ally' ? this.festFoe : this.festAlly).add(key(h.q, h.r));
    if(plans.length) this.emit({ t: 'festWarn', plans: plans.map(p => ({ side: p.side, hexes: p.hexes })) }); }
  festRelease(plans, why = 'fest'){ plans = plans || this.festPlan || []; this.festPlan = null; this.festFoe = null; this.festAlly = null; if(!plans.length) return; const X = this.festX || 1;
    this.emit({ t: 'fest', plans: plans.map(p => { const u = this.units.find(x => x.uid === p.uid); return { side: p.side, from: u ? { q: u.q, r: u.r } : p.hexes[0], hexes: p.hexes }; }), why });
    for(const p of plans){ const u = this.units.find(x => x.uid === p.uid); if(!u) continue; const was = u.lantern; u.lantern = false; if(!was) continue;
      for(const h of p.hexes){ const v = this.unitAt(h.q, h.r); if(!v || !v.alive || v.side === p.side) continue;
        if(p.side === 'ally'){ this.damage(v, Math.round(12 * X) + (this.duos.festival ? 5 : 0), ['풍등 불꽃'], null); this.stat.fireworkHit = (this.stat.fireworkHit || 0) + 1; if(v.alive) this.setSt(v, 'burn', 2); } else this.damage(v, 4, ['풍등 불꽃'], null); }
      if(u.alive && p.side === 'ally'){ this.heal(u, 6); this.setSt(u, 'starlit', 1); } }
    this.emitLanterns(); this.checkEnd(); }
  echoList(){ return [...this.tiles.values()].filter(t => t.echo).map(t => ({ q: t.q, r: t.r })); }
  echoFlush(){ const list = this.echoQ || []; this.echoQ = []; const hit = list.map(e => ({ e, v: this.units.find(x => x.uid === e.uid) })).filter(o => o.v && o.v.alive); if(!hit.length) return;
    this.emit({ t: 'echo', hexes: hit.map(o => ({ q: o.v.q, r: o.v.r })) });
    for(const { e, v } of hit){ if(!v.alive) continue; this.emit({ t: 'text', uid: v.uid, txt: '🔔 메아리', color: '#8AD8FF' }); this.damage(v, e.amt, ['메아리'], null); if(e.ally) this.stat.echoHit = (this.stat.echoHit || 0) + 1; } this.checkEnd(); }
  songHexes(){ const out = new Map(); const ech = [...this.tiles.values()].filter(t => t.echo); for(const t of this.tiles.values()) if(!BLOCK(t.t) && ech.some(e => dist(e, t) <= 1)) out.set(key(t.q, t.r), { q: t.q, r: t.r }); return [...out.values()]; }
  songWarn(){ const hs = this.songHexes(); this.songAt = new Set(hs.map(h => key(h.q, h.r))); this.emit({ t: 'songWarn', hexes: hs }); }
  song(why = 'song'){ this.songAt = null; const X = this.echoX || 1; const hs = this.songHexes(); this.emit({ t: 'song', hexes: hs, stones: this.echoList(), why });
    for(const h of hs){ const v = this.unitAt(h.q, h.r); if(!v || !v.alive) continue;
      if(v.side !== 'ally'){ this.damage(v, Math.round(7 * X) + (this.duos.chorus ? 5 : 0), ['동굴의 노래'], null); this.stat.songHit = (this.stat.songHit || 0) + 1; if(v.alive) this.setSt(v, v.boss ? 'slow' : 'stun', 1); }
      else { this.heal(v, 6); this.setSt(v, 'haste', 1); this.stat.songCheer = (this.stat.songCheer || 0) + 1; } }
    this.checkEnd(); }
  vineList(){ return [...this.tiles.values()].filter(t => t.vine).map(t => ({ q: t.q, r: t.r, seed: !!t.seed })); }
  emitVines(born){ this.emit({ t: 'vines', list: this.vineList(), born: born || [] }); }
  vineGrow(){ const born = []; const foes = this.units.filter(x => x.alive && x.side !== 'ally'); if(this.vineList().length >= 24){ this.emitVines([]); return; }
    for(const sd of [...this.tiles.values()].filter(t => t.seed)){ const front = [...this.tiles.values()].filter(t => t.vine && dist(t, sd) <= 4); let best = null, bs = 1e9;
      for(const v of front) for(const n of neighbors(v.q, v.r)){ const t = this.tile(n.q, n.r); if(!t || t.vine || BLOCK(t.t) || dist(t, sd) > 4) continue; const d = foes.length ? Math.min(...foes.map(f => dist(f, t))) : dist(t, sd); if(d < bs){ bs = d; best = t; } }
      if(best){ best.vine = true; born.push({ q: best.q, r: best.r }); } }
    this.emitVines(born); }
  vineTick(){ const X = this.vineX || 1; for(const u of this.units){ if(!u.alive) continue; const t = this.tile(u.q, u.r); if(!t || !t.vine) continue;
      if(u.side !== 'ally'){ this.damage(u, Math.round(4 * X), ['별 덩굴'], null); this.stat.vineHit = (this.stat.vineHit || 0) + 1; if(u.alive) this.setSt(u, 'slow', 1); } else { this.heal(u, 3); this.stat.vineHeal = (this.stat.vineHeal || 0) + 1; } } this.checkEnd(); }
  harvestWarn(){ this.harvestAt = new Set(this.vineList().map(h => key(h.q, h.r))); this.emit({ t: 'harvestWarn', hexes: this.vineList() }); }
  harvest(list, why = 'harvest'){ this.harvestAt = null; const X = this.vineX || 1; const vines = list || [...this.tiles.values()].filter(t => t.vine);
    this.emit({ t: 'harvest', hexes: vines.map(h => ({ q: h.q, r: h.r })), why });
    for(const h of vines){ const v = this.unitAt(h.q, h.r); if(!v || !v.alive) continue;
      if(v.side !== 'ally'){ this.damage(v, Math.round(10 * X) + (this.duos.starseed ? 5 : 0), ['별 수확'], null); this.stat.harvestHit = (this.stat.harvestHit || 0) + 1; if(v.alive) this.setSt(v, v.boss ? 'slow' : 'stun', 1); }
      else { this.setSt(v, 'starlit', 1); this.stat.harvestLit = (this.stat.harvestLit || 0) + 1; } }
    for(const t of this.tiles.values()) if(t.vine && !t.seed) t.vine = false; this.emitVines([]); this.checkEnd(); }
  holeList(){ return [...this.tiles.values()].filter(t => t.hole).map(t => ({ q: t.q, r: t.r })); }
  spoutWarn(){ const hs = this.holeList(); const at = new Set(); for(const h of hs){ at.add(key(h.q, h.r)); for(const n of neighbors(h.q, h.r)) if(this.tile(n.q, n.r)) at.add(key(n.q, n.r)); } this.spoutAt = at; this.emit({ t: 'spoutWarn', holes: hs }); }
  spout(list, why = 'spout'){ this.spoutAt = null; const holes = list || [...this.tiles.values()].filter(t => t.hole); const X = this.spoutX || 1; const pushed = [];
    this.emit({ t: 'spout', holes: holes.map(h => ({ q: h.q, r: h.r })), why });
    for(const h of holes){ const v = this.unitAt(h.q, h.r);
      if(v && v.alive){ if(v.side !== 'ally'){ this.damage(v, Math.round(10 * X) + (this.duos.whalewind ? 5 : 0), ['물기둥'], null); this.stat.spoutHit = (this.stat.spoutHit || 0) + 1; if(v.alive) this.setSt(v, v.boss ? 'slow' : 'stun', 1); } else { this.heal(v, Math.round(8 * X)); this.setSt(v, 'starlit', 1); this.stat.spoutRide = (this.stat.spoutRide || 0) + 1; this.emit({ t: 'text', uid: v.uid, txt: '물기둥 타기 🐋', color: '#BFE4FF' }); } }
      for(const n of neighbors(h.q, h.r)){ const w = this.unitAt(n.q, n.r); if(!w || !w.alive || w.side === 'ally' || pushed.includes(w)) continue; pushed.push(w); this.setSt(w, 'wet', 1); this.stat.spoutPush = (this.stat.spoutPush || 0) + 1; if(!w.boss) this.push(w, dirTo(h, w), 1, null, true); } }
    this.checkEnd(); }
  // 얼음 기차역: 선로(-) 줄을 따라 3라운드마다(경적 예고 뒤) 얼음 기차가 지나가요. 선로 위 적은 크게 맞고 기절, 아군은 조금 맞고 밀려나요. 선로 곁 아군은 기차 바람에 가속
  tracks(){ return [...new Set([...this.tiles.values()].filter(t => t.rail).map(t => t.ri))].sort((a, b) => a - b); }
  railList(){ return [...this.tiles.values()].filter(t => t.rail).map(t => ({ q: t.q, r: t.r })); }
  trackHexes(row){ return [...this.tiles.values()].filter(t => t.rail && t.ri === row).sort((a, b) => a.ci - b.ci); }
  trainWarn(){ const tr = this.tracks(); if(!tr.length) return; const row = tr[(this.trackI || 0) % tr.length]; this.trainRow = row; const hs = this.trackHexes(row); this.trainAt = new Set(hs.map(h => key(h.q, h.r))); this.emit({ t: 'trainWarn', row, hexes: hs.map(h => ({ q: h.q, r: h.r })) }); }
  trainPass(row, why = 'pass'){ const tr = this.tracks(); if(!tr.length) return; if(row === undefined) row = this.trainRow !== undefined && this.trainRow !== null ? this.trainRow : tr[(this.trackI || 0) % tr.length]; if(why !== 'now') this.trackI = (this.trackI || 0) + 1; this.trainAt = null; this.trainRow = null;
    const hs = this.trackHexes(row); const on = new Set(hs.map(h => key(h.q, h.r))); const X = this.trainX || 1; const hit = [], ride = [];
    for(const u of this.units) if(u.alive && u.side === 'ally' && !on.has(key(u.q, u.r)) && hs.some(h => dist(h, u) === 1)) ride.push(u);
    this.emit({ t: 'train', row, why, hexes: hs.map(h => ({ q: h.q, r: h.r })), dir: row % 2 ? -1 : 1 });
    for(const h of hs){ const v = this.unitAt(h.q, h.r); if(!v || !v.alive) continue; hit.push(v.uid);
      if(v.side !== 'ally'){ this.damage(v, Math.round(12 * X) + (this.duos.frostrail ? 6 : 0), ['얼음 기차'], null); this.stat.trainHit = (this.stat.trainHit || 0) + 1; if(v.alive) this.setSt(v, v.boss ? 'slow' : 'stun', 1); }
      else { this.damage(v, 6, ['얼음 기차'], null); }
      if(v.alive){ const d = [0, 1, 2, 3, 4, 5].find(d => { const t = this.tile(v.q + DIRS[d][0], v.r + DIRS[d][1]); return t && !t.rail && !BLOCK(t.t) && t.t !== 'deep' && !this.unitAt(t.q, t.r); }); if(d !== undefined) this.push(v, d, 1, null, true); } }
    for(const u of ride){ if(!u.alive) continue; this.setSt(u, 'haste', 1); this.stat.trainRide = (this.stat.trainRide || 0) + 1; this.emit({ t: 'text', uid: u.uid, txt: '기차 바람 🚂', color: '#CFE8FF' }); }
    this.checkEnd(); }
  flowerList(){ return [...this.tiles.values()].filter(t => t.flower).map(t => ({ q: t.q, r: t.r })); }
  moonWarn(){ const hs = this.flowerList(); this.moonAt = new Set(hs.map(h => key(h.q, h.r))); this.emit({ t: 'moonWarn', hexes: hs }); }
  moonBloom(list, why = 'bloom'){ this.moonAt = null; const fl = list || [...this.tiles.values()].filter(t => t.flower); const X = this.bloomX || 1; const hit = [];
    for(const t of fl){ const v = this.unitAt(t.q, t.r); hit.push({ q: t.q, r: t.r, side: v && v.alive ? v.side : null }); }
    this.emit({ t: 'flowers', list: this.flowerList(), bloom: hit, why });
    for(const h of hit){ const v = this.unitAt(h.q, h.r); if(!v || !v.alive) continue;
      if(v.side === 'ally'){ this.heal(v, Math.round(10 * X)); this.setSt(v, 'haste', 1); if(this.duos.moondew) this.setSt(v, 'starlit', 1); this.stat.moonHeal = (this.stat.moonHeal || 0) + 1; this.emit({ t: 'text', uid: v.uid, txt: '달꽃 이슬 🌙', color: '#BFD8FF' }); }
      else { this.heal(v, 8); this.setSt(v, 'guard', 1); this.emit({ t: 'text', uid: v.uid, txt: '달꽃을 빼앗김', color: '#A8A0C8' }); } } }
  anvilList(){ return [...this.tiles.values()].filter(t => t.anvil).map(t => ({ q: t.q, r: t.r, heat: t.heat })); }
  emitAnvils(extra = {}){ this.emit(Object.assign({ t: 'anvils', list: this.anvilList() }, extra)); }
  heatTick(){ let ch = false; for(const t of this.tiles.values()) if(t.anvil && t.heat < 3){ t.heat++; ch = true; } if(ch) this.emitAnvils({ tick: true }); }
  forgeWarn(){ const hs = []; for(const t of this.tiles.values()) if(t.anvil && t.heat >= 2){ hs.push({ q: t.q, r: t.r }); for(const h of neighbors(t.q, t.r)) hs.push(h); } this.forgeAt = new Set(hs.map(h => key(h.q, h.r))); this.emit({ t: 'forgeWarn', hexes: hs }); }
  forgeBurst(){ this.forgeAt = null; const hs = [...this.tiles.values()].filter(t => t.anvil && t.heat >= 3); if(hs.length) this.forgeFire(hs, 'burst'); }
  anvilTouch(u){ const t = this.tile(u.q, u.r); if(!t || !t.anvil || t.heat <= 0 || !u.alive) return; const h = t.heat; t.heat = 0;
    if(u.side === 'ally'){ const X = this.forgeX || 1; u.gauge += Math.round(90 * h * X); if(h >= 2) this.setSt(u, 'guard', 1); if(h >= 3) this.setSt(u, 'starlit', 1); if(this.duos.twinforge) this.heal(u, 4 * h); this.stat.temper = (this.stat.temper || 0) + 1; this.emit({ t: 'text', uid: u.uid, txt: '담금질 🔨 열기 ' + h, color: '#FFB060' }); }
    else { this.setSt(u, 'guard', h >= 3 ? 2 : 1); this.emit({ t: 'text', uid: u.uid, txt: '모루 열기를 빼앗김', color: '#C8A090' }); }
    this.emitAnvils({ took: { q: t.q, r: t.r, side: u.side, heat: h } }); }
  forgeFire(anvils, why){ const X = this.forgeX || 1; const hit = new Map(); const burst = [];
    for(const t of anvils){ t.heat = 0; burst.push({ q: t.q, r: t.r }); for(const h of [t, ...neighbors(t.q, t.r)]){ const v = this.unitAt(h.q, h.r); if(v && v.alive && v.side === 'enemy') hit.set(v.uid, v); } }
    this.emitAnvils({ burst, why });
    for(const v of hit.values()){ if(!v.alive) continue; this.damage(v, Math.round((why === 'now' ? 7 : 9) * X) + (this.duos.twinforge ? 5 : 0), ['모루 불꽃'], null); if(v.alive) this.setSt(v, 'burn', 1); this.stat.forgeHit = (this.stat.forgeHit || 0) + 1; }
    this.checkEnd(); }
  fruitList(){ return [...this.tiles.values()].filter(t => t.fruit).map(t => ({ q: t.q, r: t.r, ripe: t.fruit > 0 })); }
  emitFruits(extra = {}){ this.emit(Object.assign({ t: 'fruits', list: this.fruitList() }, extra)); }
  fruitWarn(){ const hs = [...this.tiles.values()].filter(t => t.fruit > 0).map(t => ({ q: t.q, r: t.r })); this.fruitAt = new Set(hs.map(h => key(h.q, h.r))); this.emit({ t: 'fruitWarn', hexes: hs }); }
  fruitDrop(){ this.fruitAt = null; const hs = [...this.tiles.values()].filter(t => t.fruit > 0).map(t => ({ q: t.q, r: t.r })); if(hs.length) this.fruitFall(hs, 'drop'); }
  fruitFall(hexes, why){ const X = this.fruitX || 1; const hit = [];
    for(const h of hexes){ const t = this.tile(h.q, h.r); if(!t || t.fruit <= 0) continue; t.fruit = -2; const v = this.unitAt(h.q, h.r); hit.push({ q: h.q, r: h.r, side: v && v.alive ? v.side : null }); }
    this.emitFruits({ fell: hit, why });
    for(const h of hit){ const v = this.unitAt(h.q, h.r); if(!v || !v.alive) continue;
      if(v.side === 'ally'){ this.heal(v, Math.round(8 * X)); if(v.alive && !v.st.starlit){ this.setSt(v, 'starlit', 1); this.emit({ t: 'text', uid: v.uid, txt: '단 열매 🍎', color: '#FFB86A' }); } this.stat.fruitEat = (this.stat.fruitEat || 0) + 1; }
      else { this.damage(v, Math.round((why === 'shake' ? 7 : 9) * X) + (this.duos.sunfruit ? 5 : 0), ['열매 낙하'], null); if(v.alive) this.setSt(v, why === 'shake' ? 'slow' : 'stun', 1); this.stat.fruitHit = (this.stat.fruitHit || 0) + 1; } }
    this.checkEnd(); }
  // 깨어난 하늘: 하늘 닻($) 두 개에 같은 편이 서면(6칸 안) 두 닻 사이에 하늘 실이 이어져, 실 위의 상대가 매 라운드 맞아요
  anchorList(){ return [...this.tiles.values()].filter(t => t.anchor).map(t => { const v = this.unitAt(t.q, t.r); return { q: t.q, r: t.r, occ: v ? v.side : null }; }); }
  threadPairs(){ const a = [...this.tiles.values()].filter(t => t.anchor); const out = []; for(let i = 0; i < a.length; i++) for(let j = i + 1; j < a.length; j++) if(dist(a[i], a[j]) >= 2 && dist(a[i], a[j]) <= 6) out.push([a[i], a[j]]); return out; }
  threadLines(side){ const out = []; for(const [a, b] of this.threadPairs()){ const u = this.unitAt(a.q, a.r), v = this.unitAt(b.q, b.r); if(!u || !v || u.side !== v.side || (side && u.side !== side)) continue; out.push({ a: { q: a.q, r: a.r }, b: { q: b.q, r: b.r }, side: u.side, hexes: line(a, b).slice(1, -1).map(h => ({ q: h.q, r: h.r })) }); } return out; }
  onThread(q, r, side){ return this.threadLines(side).some(L => L.hexes.some(h => h.q === q && h.r === r)); }
  threadDmg(side){ return side === 'ally' ? 10 + (this.threadX || 0) : 8; }
  emitAnchors(born){ this.emit({ t: 'anchors', list: this.anchorList(), pairs: this.threadPairs().map(([a, b]) => ({ a: { q: a.q, r: a.r }, b: { q: b.q, r: b.r } })), live: this.threadLines().map(L => ({ a: L.a, b: L.b, side: L.side })), born }); }
  threadTick(side, by){ const lines = this.threadLines(side); if(!lines.length) return; const hits = [];
    if(!by) for(const L of lines) if(L.side === 'ally') this.stat.threadLine = (this.stat.threadLine || 0) + 1;
    this.emit({ t: 'threads', lines, by: !!by });
    for(const L of lines){ for(const h of L.hexes){ const v = this.unitAt(h.q, h.r); if(!v || !v.alive || v.side === L.side || hits.includes(v.uid)) continue; hits.push(v.uid);
      this.damage(v, this.threadDmg(L.side) + (by ? 4 : 0), ['하늘 실'], null); if(v.alive){ this.setSt(v, 'slow', 1); if(L.side === 'ally' && this.duos.skyloom && !v.noBurn) this.setSt(v, 'burn', 2); } if(L.side === 'ally') this.stat.threadHit = (this.stat.threadHit || 0) + 1; } }
    this.checkEnd(); }
  initGears(){ this.gears = []; let i = 0; for(const t of this.tiles.values()) if(t.hub){ const ring = neighbors(t.q, t.r).map(h => this.tile(h.q, h.r)).filter(x => x && !BLOCK(x.t)); if(ring.length >= 2) this.gears.push({ q: t.q, r: t.r, dir: i % 2 ? -1 : 1, ring: ring.map(x => ({ q: x.q, r: x.r })) }); i++; } }
  gearState(){ return this.gears.map(g => ({ q: g.q, r: g.r, dir: g.dir, ring: g.ring })); }
  onGear(q, r){ return this.gears.some(g => g.ring.some(h => h.q === q && h.r === r)); }
  gearTurn(by){ const moves = []; const done = new Set();
    for(const g of this.gears){ const n = g.ring.length; const plan = [];
      for(let j = 0; j < n; j++){ const h = g.ring[j]; const u = this.unitAt(h.q, h.r); if(!u || done.has(u.uid)) continue; const to = g.ring[(j + g.dir + n) % n]; plan.push({ u, from: { q: h.q, r: h.r }, to }); }
      for(const m of plan){ m.u.q = m.to.q; m.u.r = m.to.r; done.add(m.u.uid); moves.push(m); } }
    this.stat.gearTurn = (this.stat.gearTurn || 0) + 1;
    this.emit({ t: 'gears', gears: this.gearState(), moves: moves.map(m => ({ uid: m.u.uid, from: m.from, to: m.to })), by: !!by });
    for(const { u } of moves){ if(!u.alive) continue; if(u.side === 'ally'){ const x = this.gearX || 1; u.gauge += 150 * x; this.stat.gearMove = (this.stat.gearMove || 0) + 1; if(this.duos.clockwork) this.setSt(u, 'haste', 1); this.emit({ t: 'text', uid: u.uid, txt: '태엽 감김 ⚙️ 게이지 +' + 15 * x + '%', color: '#C8B0FF' }); } else { if(!u.boss) this.setSt(u, 'slow', 1); this.stat.gearDizzy = (this.stat.gearDizzy || 0) + 1; this.emit({ t: 'text', uid: u.uid, txt: '어질어질 ⚙️', color: '#B8A0E8' }); } this.enter(u, false); } }
  initLights(){ this.lights = []; this.beamLit = new Set(); this.beam = null;
    for(const t of this.tiles.values()) if(t.light){ let best = 0, bd = 0; for(let d = 0; d < 6; d++){ const n = this.beamHexes(t, d).length; if(n > best){ best = n; bd = d; } } const L = { q: t.q, r: t.r, d: bd, next: null }; this.lights.push(L); for(const h of this.beamHexes(L, bd)) if(!BLOCK(this.tile(h.q, h.r).t)) this.beamLit.add(key(h.q, h.r)); } }
  lightState(){ return this.lights.map(L => ({ q: L.q, r: L.r, d: L.d, next: L.next })); }
  litList(){ return [...this.beamLit].map(k => { const [q, r] = k.split(',').map(Number); return { q, r }; }); }
  beamWarn(){ const hexes = []; for(const L of this.lights){ let nd = (L.d + 1) % 6; for(let k = 1; k <= 6; k++){ const d = (L.d + k) % 6; if(this.beamHexes(L, d).length >= 3){ nd = d; break; } } L.next = nd; hexes.push(...this.beamHexes(L, nd)); }
    this.beam = new Set(hexes.map(h => key(h.q, h.r))); this.emit({ t: 'beamWarn', lights: this.lightState(), hexes }); }
  beamHit(){ const all = []; const hit = [];
    for(const L of this.lights){ const d = L.next === null ? (L.d + 1) % 6 : L.next; L.d = d; L.next = null; const hx = this.beamHexes(L, d); all.push(...hx);
      for(const h of hx.slice().reverse()){ const v = this.unitAt(h.q, h.r); if(v && v.alive) hit.push({ v, d }); } }
    this.beamLit = new Set(all.filter(h => !BLOCK(this.tile(h.q, h.r).t)).map(h => key(h.q, h.r))); this.beam = null;
    this.emit({ t: 'beamHit', lights: this.lightState(), hexes: all, lit: this.litList() });
    for(const { v, d } of hit){ if(!v.alive) continue; if(v.noBeam){ this.emit({ t: 'text', uid: v.uid, txt: '빛을 등졌어요', color: '#FFE08A' }); continue; }
      this.damage(v, 8, ['등대 빛'], null); if(v.side === 'enemy') this.stat.beamHit = (this.stat.beamHit || 0) + 1; if(v.alive) this.push(v, d, 1, null, true); }
    this.checkEnd(); }
  seaDmg(src){ return 10 + (src && src.side === 'ally' && this.duos.harborstorm ? 8 : 0); }
  wouldSea(v, d, n){ let q = v.q, r = v.r; for(let i = 0; i < n; i++){ q += DIRS[d][0]; r += DIRS[d][1]; const t = this.tile(q, r); if(!t) return false; if(t.t === 'deep') return !this.unitAt(q, r); if(BLOCK(t.t) || t.barrel || t.wall || this.unitAt(q, r)) return false; } return false; }
  // 하늘 정원: 낭떠러지(빈 하늘)로 밀리면 추락 — 큰 피해와 기절, 가장자리에 매달려 버텨요
  fallDmg(v, src){ if(v.noFall) return 0; return 12 + (src && src.side === 'ally' && this.duos.skyfall ? 8 : 0); }
  wouldFall(v, d, n){ let q = v.q, r = v.r; for(let i = 0; i < n; i++){ q += DIRS[d][0]; r += DIRS[d][1]; const t = this.tile(q, r); if(!t) return !!this.map.sky; if(t.t === 'void') return true; if(BLOCK(t.t) || t.barrel || t.wall || this.unitAt(q, r)) return false; } return false; }
  fall(v, src, d){ const dm = this.fallDmg(v, src); this.emit({ t: 'text', uid: v.uid, txt: v.noFall ? '깃털처럼 사뿐' : '추락!', color: '#7FD0FF' }); this.emit({ t: 'fall', uid: v.uid, d: d === undefined ? -1 : d });
    if(dm){ this.damage(v, dm, ['추락'], src); if(v.alive && !v.boss) this.setSt(v, 'stun', 1); }
    if(v.side === 'enemy'){ this.stat.fallHit = (this.stat.fallHit || 0) + 1; } }
  cloudList(){ return [...this.tiles.values()].filter(t => t.cloud).map(t => ({ q: t.q, r: t.r, on: t.t !== 'void' })); }
  cloudWarn(){ const off = [], on = []; for(const t of this.tiles.values()){ if(!t.cloud) continue; (t.t === 'void' ? on : off).push({ q: t.q, r: t.r }); } this.fade = new Set(off.map(h => key(h.q, h.r))); this.emit({ t: 'cloudWarn', off, on }); }
  cloudSwap(){ const drop = [];
    for(const t of this.tiles.values()){ if(!t.cloud) continue; if(t.t === 'void'){ t.t = 'grass'; } else { t.t = 'void'; t.surf = null; t.surfT = 0; const v = this.unitAt(t.q, t.r); if(v) drop.push(v); } }
    this.fade = null; this.stat.cloudSwap = (this.stat.cloudSwap || 0) + 1;
    this.emit({ t: 'clouds', list: this.cloudList(), swap: true });
    for(const v of drop){ if(!v.alive) continue; const seen = new Set([key(v.q, v.r)]); const qu = [{ q: v.q, r: v.r }]; let dest = null;
      while(qu.length && !dest){ const h = qu.shift(); for(const nb of neighbors(h.q, h.r)){ const k = key(nb.q, nb.r); if(seen.has(k) || !this.tile(nb.q, nb.r)) continue; seen.add(k); if(this.passable(nb.q, nb.r) && !this.unitAt(nb.q, nb.r)){ dest = nb; break; } qu.push(nb); } }
      if(dest){ v.q = dest.q; v.r = dest.r; this.emit({ t: 'push', uid: v.uid, path: [dest], d: 0 }); }
      this.fall(v, null); if(v.side === 'enemy') this.stat.cloudFall = (this.stat.cloudFall || 0) + 1; }
    this.checkEnd(); }
  // 밀물: 물가에 닿은 마른 칸이 물웅덩이가 되고, 서 있던 이는 젖어요
  tide(){
    const wet = [];
    for(const t of this.tiles.values()){ if(BLOCK(t.t) || t.t === 'shallow' || t.surf) continue;
      if(neighbors(t.q, t.r).some(h => { const n = this.tile(h.q, h.r); return n && (n.t === 'shallow' || n.t === 'deep'); })) wet.push(t); }
    this.emit({ t: 'tide', n: wet.length });
    for(const t of wet){ t.surf = 'water'; t.surfT = 4; this.emit({ t: 'surf', q: t.q, r: t.r, surf: 'water' }); const v = this.unitAt(t.q, t.r); if(v) this.applyUnit(v, 'water', null, true); }
    this.stat.tide = (this.stat.tide || 0) + 1;
  }
  storm(){
    const d = this.wind; this.emit({ t: 'storm', d });
    // 바람 아래쪽부터 밀어야 서로 덜 부딪혀요
    const list = this.units.filter(u => u.alive && !u.boss).sort((a, b) => (b.q * DIRS[d][0] + b.r * DIRS[d][1]) - (a.q * DIRS[d][0] + a.r * DIRS[d][1]));
    for(const u of list) if(u.alive) this.push(u, d, 1, null, true);
    this.checkEnd();
  }
  checkEnd(){
    if(this.over) return;
    const bossMap = this.units.some(u => u.boss);
    if(!this.allies().length) this.over = 'lose';
    else if(bossMap ? !this.units.some(u => u.boss && u.alive) : !this.enemies().length) this.over = 'win';
    if(this.over) this.emit({ t: 'end', result: this.over });
  }
  stars(){
    const m = this.map; const s = [this.over === 'win'];
    const allAlive = this.units.filter(u => u.side === 'ally').every(u => u.alive);
    for(const label of m.stars.slice(1)){
      if(/전원 생존/.test(label)) s.push(this.over === 'win' && allAlive);
      else if(/라운드/.test(label)) s.push(this.over === 'win' && this.round <= m.roundLimit);
      else if(/폭발로 (\d)/.test(label)) s.push(this.over === 'win' && this.boomKills >= +label.match(/폭발로 (\d)/)[1]);
      else if(/연계 (\d)단/.test(label)) s.push(this.over === 'win' && this.maxChain >= +label.match(/연계 (\d)단/)[1]);
      else if(/감전 (\d)/.test(label)) s.push(this.over === 'win' && this.stat.shock >= +label.match(/감전 (\d)/)[1]);
      else if(/얼려 (\d)/.test(label)) s.push(this.over === 'win' && this.stat.freeze >= +label.match(/얼려 (\d)/)[1]);
      else if(/밀치기 (\d)/.test(label)) s.push(this.over === 'win' && this.stat.push >= +label.match(/밀치기 (\d)/)[1]);
      else if(/별빛으로 (\d)/.test(label)) s.push(this.over === 'win' && this.stat.starHit >= +label.match(/별빛으로 (\d)/)[1]);
      else if(/수정빛으로 (\d)/.test(label)) s.push(this.over === 'win' && (this.stat.litHit || 0) >= +label.match(/수정빛으로 (\d)/)[1]);
      else if(/눈보라로 (\d)/.test(label)) s.push(this.over === 'win' && (this.stat.snowHit || 0) >= +label.match(/눈보라로 (\d)/)[1]);
      else if(/얼음벽 (\d)/.test(label)) s.push(this.over === 'win' && (this.stat.wallHit || 0) >= +label.match(/얼음벽 (\d)/)[1]);
      else if(/시간 역류 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.rewindHit || 0) >= +label.match(/시간 역류 (\d+)/)[1]);
      else if(/메밀꽃 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.mwHit || 0) >= +label.match(/메밀꽃 (\d+)/)[1]);
      else if(/덩굴손 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.bnHit || 0) >= +label.match(/덩굴손 (\d+)/)[1]);
      else if(/모기향 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.mgHit || 0) >= +label.match(/모기향 (\d+)/)[1]);
      else if(/귀뚜라미 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.crHit || 0) >= +label.match(/귀뚜라미 (\d+)/)[1]);
      else if(/물수제비 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.psHit || 0) >= +label.match(/물수제비 (\d+)/)[1]);
      else if(/낙숫물 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.nsHit || 0) >= +label.match(/낙숫물 (\d+)/)[1]);
      else if(/해바라기 씨 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.hjHit || 0) >= +label.match(/해바라기 씨 (\d+)/)[1]);
      else if(/낫 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.mjHit || 0) >= +label.match(/낫 (\d+)/)[1]);
      else if(/맷돌 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.smHit || 0) >= +label.match(/맷돌 (\d+)/)[1]);
      else if(/이팝꽃 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.ipHit || 0) >= +label.match(/이팝꽃 (\d+)/)[1]);
      else if(/찻잎 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.gwHit || 0) >= +label.match(/찻잎 (\d+)/)[1]);
      else if(/버들피리 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.cmHit || 0) >= +label.match(/버들피리 (\d+)/)[1]);
      else if(/해와 달 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.cbHit || 0) >= +label.match(/해와 달 (\d+)/)[1]);
      else if(/개구리 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.gcHit || 0) >= +label.match(/개구리 (\d+)/)[1]);
      else if(/봄 개울 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.gsHit || 0) >= +label.match(/봄 개울 (\d+)/)[1]);
      else if(/입춘 복 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.mnHit || 0) >= +label.match(/입춘 복 (\d+)/)[1]);
      else if(/얼음 조각 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.jgHit || 0) >= +label.match(/얼음 조각 (\d+)/)[1]);
      else if(/천자문 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.cjHit || 0) >= +label.match(/천자문 (\d+)/)[1]);
      else if(/군고구마 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.grHit || 0) >= +label.match(/군고구마 (\d+)/)[1]);
      else if(/눈덩이 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.sbHit || 0) >= +label.match(/눈덩이 (\d+)/)[1]);
      else if(/김장 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.kjHit || 0) >= +label.match(/김장 (\d+)/)[1]);
      else if(/서리 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.gkHit || 0) >= +label.match(/서리 (\d+)/)[1]);
      else if(/강강술래 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.ggHit || 0) >= +label.match(/강강술래 (\d+)/)[1]);
      else if(/풍물 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.pmHit || 0) >= +label.match(/풍물 (\d+)/)[1]);
      else if(/까치 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.okHit || 0) >= +label.match(/까치 (\d+)/)[1]);
      else if(/그네 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.swHit || 0) >= +label.match(/그네 (\d+)/)[1]);
      else if(/봄비 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.bmHit || 0) >= +label.match(/봄비 (\d+)/)[1]);
      else if(/쥐불 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.jbHit || 0) >= +label.match(/쥐불 (\d+)/)[1]);
      else if(/방패연 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.yeonHit || 0) >= +label.match(/방패연 (\d+)/)[1]);
      else if(/팥죽 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.patHit || 0) >= +label.match(/팥죽 (\d+)/)[1]);
      else if(/편지 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.mailHit || 0) >= +label.match(/편지 (\d+)/)[1]);
      else if(/홍시 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.gamHit || 0) >= +label.match(/홍시 (\d+)/)[1]);
      else if(/박 터뜨리기 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.bakHit || 0) >= +label.match(/박 터뜨리기 (\d+)/)[1]);
      else if(/수박씨 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.seedHit || 0) >= +label.match(/수박씨 (\d+)/)[1]);
      else if(/벚꽃잎 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.sakHit || 0) >= +label.match(/벚꽃잎 (\d+)/)[1]);
      else if(/월척 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.fishHit || 0) >= +label.match(/월척 (\d+)/)[1]);
      else if(/썰매 박치기 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.sledHit || 0) >= +label.match(/썰매 박치기 (\d+)/)[1]);
      else if(/잠자리 돌진 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.dragHit || 0) >= +label.match(/잠자리 돌진 (\d+)/)[1]);
      else if(/차 우리기 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.teaBrew || 0) >= +label.match(/차 우리기 (\d+)/)[1]);
      else if(/바람 충돌 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.gustCrash || 0) >= +label.match(/바람 충돌 (\d+)/)[1]);
      else if(/비눗방울 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.bubHit || 0) >= +label.match(/비눗방울 (\d+)/)[1]);
      else if(/물결 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.rippleHit || 0) >= +label.match(/물결 (\d+)/)[1]);
      else if(/팽이 박치기 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.topHit || 0) >= +label.match(/팽이 박치기 (\d+)/)[1]);
      else if(/도자기 깨기 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.potBreak || 0) >= +label.match(/도자기 깨기 (\d+)/)[1]);
      else if(/양 몰이 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.pen || 0) >= +label.match(/양 몰이 (\d+)/)[1]);
      else if(/떡 잔치 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.feast || 0) >= +label.match(/떡 잔치 (\d+)/)[1]);
      else if(/조개 포탄 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.shellHit || 0) >= +label.match(/조개 포탄 (\d+)/)[1]);
      else if(/온천 기운 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.springHit || 0) >= +label.match(/온천 기운 (\d+)/)[1]);
      else if(/도미노 넘기기 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.topple || 0) >= +label.match(/도미노 넘기기 (\d+)/)[1]);
      else if(/벌 떼 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.beeHit || 0) >= +label.match(/벌 떼 (\d+)/)[1]);
      else if(/슈거 러시 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.rushHit || 0) >= +label.match(/슈거 러시 (\d+)/)[1]);
      else if(/용의 숨결 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.breathHit || 0) >= +label.match(/용의 숨결 (\d+)/)[1]);
      else if(/모래주머니 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.bagHit || 0) >= +label.match(/모래주머니 (\d+)/)[1]);
      else if(/시소 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.sawHit || 0) >= +label.match(/시소 (\d+)/)[1]);
      else if(/소나기 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.rainHit || 0) >= +label.match(/소나기 (\d+)/)[1]);
      else if(/공중제비 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.leapHit || 0) >= +label.match(/공중제비 (\d+)/)[1]);
      else if(/오르골 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.orgelHit || 0) >= +label.match(/오르골 (\d+)/)[1]);
      else if(/거인의 숨 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.knollToss || 0) >= +label.match(/거인의 숨 (\d+)/)[1]);
      else if(/물보라 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.sprayHit || 0) >= +label.match(/물보라 (\d+)/)[1]);
      else if(/화물칸 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.beltHit || 0) >= +label.match(/화물칸 (\d+)/)[1]);
      else if(/산호 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.coralHit || 0) >= +label.match(/산호 (\d+)/)[1]);
      else if(/해시계 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.dialHit || 0) >= +label.match(/해시계 (\d+)/)[1]);
      else if(/반딧불 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.flyHit || 0) >= +label.match(/반딧불 (\d+)/)[1]);
      else if(/물그림자 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.lakeHit || 0) >= +label.match(/물그림자 (\d+)/)[1]);
      else if(/꿈 물결 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.dreamHit || 0) >= +label.match(/꿈 물결 (\d+)/)[1]);
      else if(/유성 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.meteorHit || 0) >= +label.match(/유성 (\d+)/)[1]);
      else if(/얼음 깨기 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.plunge || 0) >= +label.match(/얼음 깨기 (\d+)/)[1]);
      else if(/눈부심 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.glareHit || 0) >= +label.match(/눈부심 (\d+)/)[1]);
      else if(/풍등 불꽃 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.fireworkHit || 0) >= +label.match(/풍등 불꽃 (\d+)/)[1]);
      else if(/메아리 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.echoHit || 0) >= +label.match(/메아리 (\d+)/)[1]);
      else if(/별 수확 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.harvestHit || 0) >= +label.match(/별 수확 (\d+)/)[1]);
      else if(/물기둥 (\d+)/.test(label)) s.push(this.over === 'win' && ((this.stat.spoutHit || 0) + (this.stat.spoutPush || 0)) >= +label.match(/물기둥 (\d+)/)[1]);
      else if(/얼음 기차 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.trainHit || 0) >= +label.match(/얼음 기차 (\d+)/)[1]);
      else if(/종이 바람 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.paperCut || 0) >= +label.match(/종이 바람 (\d+)/)[1]);
      else if(/꽃가루 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.pollen || 0) >= +label.match(/꽃가루 (\d+)/)[1]);
      else if(/모루 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.forgeHit || 0) >= +label.match(/모루 (\d+)/)[1]);
      else if(/열매 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.fruitHit || 0) >= +label.match(/열매 (\d+)/)[1]);
      else if(/같은 색 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.colorHit || 0) >= +label.match(/같은 색 (\d+)/)[1]);
      else if(/하늘 실 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.threadHit || 0) >= +label.match(/하늘 실 (\d+)/)[1]);
      else if(/별 깨우기 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.dreamWake || 0) >= +label.match(/별 깨우기 (\d+)/)[1]);
      else if(/태엽 감기 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.gearMove || 0) >= +label.match(/태엽 감기 (\d+)/)[1]);
      else if(/주문 페이지 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.pages || 0) >= +label.match(/주문 페이지 (\d+)/)[1]);
      else if(/새벽빛 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.dawnLit || 0) >= +label.match(/새벽빛 (\d+)/)[1]);
      else if(/그림자 걷기 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.veilBreak || 0) >= +label.match(/그림자 걷기 (\d+)/)[1]);
      else if(/왕좌 그늘 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.shelter || 0) >= +label.match(/왕좌 그늘 (\d+)/)[1]);
      else if(/불씨 비로 (\d+)/.test(label)) s.push(this.over === 'win' && (this.stat.emberHit || 0) >= +label.match(/불씨 비로 (\d+)/)[1]);
      else if(/거울 이동 (\d)/.test(label)) s.push(this.over === 'win' && (this.stat.mirrorMove || 0) >= +label.match(/거울 이동 (\d)/)[1]);
      else if(/거울 반사 (\d)/.test(label)) s.push(this.over === 'win' && (this.stat.reflect || 0) >= +label.match(/거울 반사 (\d)/)[1]);
      else if(/빛줄기 (\d)/.test(label)) s.push(this.over === 'win' && (this.stat.beamHit || 0) >= +label.match(/빛줄기 (\d)/)[1]);
      else if(/바다에 빠뜨리기 (\d)/.test(label)) s.push(this.over === 'win' && (this.stat.drown || 0) >= +label.match(/바다에 빠뜨리기 (\d)/)[1]);
      else if(/빠른 시간 (\d)/.test(label)) s.push(this.over === 'win' && (this.stat.timeFast || 0) >= +label.match(/빠른 시간 (\d)/)[1]);
      else if(/추락 (\d)/.test(label)) s.push(this.over === 'win' && (this.stat.fallHit || 0) >= +label.match(/추락 (\d)/)[1]);
      else if(/등 뒤 (\d)/.test(label)) s.push(this.over === 'win' && this.stat.back >= +label.match(/등 뒤 (\d)/)[1]);
      else s.push(false);
    }
    return s;
  }

  /* ---------- 적 생각 ---------- */
  aiPlan(u){
    const reach = [{ q: u.q, r: u.r, c: 0 }, ...this.reachable(u).values()];
    const allies = this.units.filter(x => x.alive && x.side !== u.side);
    const taunter = allies.find(a => a.taunt && dist(a, u) <= 2);
    let best = null;
    const ox = u.q, or = u.r;
    for(const p of reach){
      const t = this.tile(p.q, p.r);
      let hazard = (this.map.chubun ? this.mwRisk(p, u) : 0) + (this.map.baengno ? this.bnRisk(p, u) : 0) + (this.map.cheoseo ? this.mgRisk(p, u) : 0) + (this.map.gaeul ? this.crRisk(p, u) : 0) + (this.map.gyegok ? this.psRisk(p, u) : 0) + (this.map.soseo ? this.nsRisk(p, u) : 0) + (this.map.haji ? this.hjRisk(p, u) : 0) + (this.map.mangjong ? this.mjRisk(p, u) : 0) + (this.map.soman ? this.smRisk(p, u) : 0) + (this.map.ipha ? this.ipRisk(p, u) : 0) + (this.map.gogu ? this.gwRisk(p, u) : 0) + (this.map.cheongmyeong ? this.cmRisk(p, u) : 0) + (this.map.chunbun ? this.cbRisk(p, u) : 0) + (this.map.gyeongchip ? this.gcRisk(p, u) : 0) + (this.map.usu ? this.gsRisk(p, u) : 0) + (this.map.ipchun ? this.mnRisk(p, u) : 0) + (this.map.daehan ? this.jgRisk(p, u) : 0) + (this.map.sohan ? this.cjRisk(p, u) : 0) + (this.map.daeseol ? this.grRisk(p, u) : 0) + (this.map.soseol ? this.sbRisk(p, u) : 0) + (this.map.ipdong ? this.kjRisk(p, u) : 0) + (this.map.sanggang ? this.gkRisk(p, u) : 0) + (this.map.chuseok ? this.ggRisk(p, u) : 0) + (this.map.baekjung ? this.pmRisk(p, u) : 0) + (this.map.chilseok ? this.okRisk(p, u) : 0) + (this.map.dano ? this.swRisk(p, u) : 0) + (this.map.monae ? this.bmRisk(p, u) : 0) + (this.map.daeboreum ? this.jbRisk(p, u) : 0) + (this.map.seollal ? this.yeonRisk(p, u) : 0) + (this.map.dongji ? this.patRisk(p, u) : 0) + (this.map.snowpost ? this.mailRisk(p, u) : 0) + (this.map.persimmon ? this.gamRisk(p, u) : 0) + (this.map.sportsday ? this.bakRisk(p, u) : 0) + (this.map.melonfield ? this.melonRisk(p, u) : 0) + (this.map.sakura ? this.sakRisk(p, u) : 0) + (this.map.icefish ? this.fishRisk(p, u) : 0) + (this.map.sledhill ? this.sledRisk(p, u) : 0) + (this.map.maple ? this.dragRisk(p, u) : 0) + (this.map.teafield ? this.teaRisk(p, u) : 0) + (this.map.market ? this.topRisk(p, u) : 0) + (this.map.pottery ? this.potRisk(p, u) : 0) + (this.map.pasture ? this.sheepRisk(p, u) : 0) + (this.map.moonhill ? this.mortarRisk(p, u) : 0) + (this.map.beach ? this.sandRisk(p, u) : 0) + (this.map.onsen ? this.springRisk(p, u) : 0) + (this.map.toy ? this.domRisk(p, u) : 0) + (this.map.bee ? this.beeRisk(p, u) : 0) + (this.map.candy ? this.candyRisk(p, u) : 0) + (this.map.hoard ? this.goldRisk(p, u) : 0) + (this.balloons.length ? this.ballRisk(p, u) : 0) + (this.map.seesaw ? this.sawRisk(p, u) : 0) + (this.map.rainy ? (this.dry(p) ? (u.side === 'ally' ? (this.rainAt ? -6 : -1) : (this.rainAt ? -3 : 0)) : (this.rainAt && u.side !== 'ally' && !u.boss ? 6 : 0)) : 0) + (t.surf === 'fire' ? 10 : t.surf === 'oil' ? 4 : t.t === 'quick' ? 3 : 0) - (t.star ? 4 : 0) + (this.hot && this.hot.has(key(p.q, p.r)) ? 12 : 0) + (this.snow && this.snow.has(key(p.q, p.r)) ? 10 : 0) + (this.drip && this.drip.has(key(p.q, p.r)) ? 12 : 0) + (this.fruitAt && this.fruitAt.has(key(p.q, p.r)) ? (u.side === 'ally' ? -6 : 12) : 0) + (this.forgeAt && this.forgeAt.has(key(p.q, p.r)) && u.side !== 'ally' ? 12 : 0) - (t.flower ? (this.moonAt ? 6 : 2) : 0) - (t.crane && u.side === 'ally' ? 3 : 0) - (t.statue && this.tollPos ? (u.side === 'ally' ? 6 : 2) : 0) - (t.hole ? (u.side === 'ally' ? (this.spoutAt ? 8 : 3) : (this.spoutAt ? -10 : 0)) : 0) + (t.vine ? (u.side === 'ally' ? -2 : (this.harvestAt ? 9 : 4)) : 0) + (this.songAt && this.songAt.has(key(p.q, p.r)) ? (u.side === 'ally' ? -4 : 9) : 0) + (t.echo && u.side !== 'ally' ? 2 : 0) + (u.side !== 'ally' && this.festFoe && this.festFoe.has(key(p.q, p.r)) ? 9 : 0) + (t.stall > 0 && !u.lantern ? -4 : 0) + (u.side !== 'ally' && this.glareAt && this.glareAt.has(key(p.q, p.r)) ? 8 : 0) + (t.mirage > 0 ? -3 : 0) + (this.spoutAt && u.side !== 'ally' && !t.hole && this.spoutAt.has(key(p.q, p.r)) ? 5 : 0) + (this.trainAt && this.trainAt.has(key(p.q, p.r)) ? (u.side === 'ally' ? 10 : 14) : 0) - (this.trainAt && u.side === 'ally' && !this.trainAt.has(key(p.q, p.r)) && [...this.trainAt].some(k => { const [a, b] = k.split(',').map(Number); return dist({ q: a, r: b }, p) === 1; }) ? 3 : 0) - (t.anvil && t.heat > 0 ? t.heat * (u.side === 'ally' ? 2 : 1.5) : 0) - (t.fruit > 0 && u.side === 'ally' ? 2 : 0) + (this.ember && this.ember.has(key(p.q, p.r)) ? 12 : 0) - (t.book && u.side === 'ally' ? 6 : t.book ? 5 : 0) - (t.dream > 0 ? (u.side === 'ally' ? 6 : 4) : 0) - (t.paint && this.units.some(e => e.alive && e.side !== u.side && e.paint === t.paint && dist(e, p) <= 3) ? 4 : 0) - (t.anchor && !this.unitAt(p.q, p.r) ? (u.side === 'ally' ? 5 : 4) : 0) + (this.map.skyloom && this.onThread(p.q, p.r, u.side === 'ally' ? 'enemy' : 'ally') ? 8 : 0) - (this.gears.length && this.onGear(p.q, p.r) ? (u.side === 'ally' ? 3 : -2) : 0) - (this.map.dawn && (u.side === 'ally') === this.dawnAt(p.q, p.r) ? 2 : 0) - (this.map.ashen && this.ember && this.shelterAt(p.q, p.r) ? 3 : 0) + (this.fade && this.fade.has(key(p.q, p.r)) ? 14 : 0) + (t.time < 0 && !u.noSlowT ? 3 : t.time > 0 ? -3 : 0) + (this.beam && this.beam.has(key(p.q, p.r)) && !u.noBeam ? 12 : 0) + (this.mirAt && t.mirror ? 10 : 0) - (u.side === 'ally' && this.beamLit.has(key(p.q, p.r)) ? 3 : 0) - (this.map.abyss && this.litAt(p.q, p.r) ? 3 : 0) + (u.side === 'ally' && this.inTele(p.q, p.r) ? 30 : 0) + (t.lamp && t.lampOwn !== (u.side === 'ally' ? 'ally' : 'enemy') ? -7 : 0) - (t.pool ? this.poolScore(t, u) : 0) - (t.fly && u.side === 'ally' ? 1 : 0) + (this.dialAt && this.dialAt.has(key(p.q, p.r)) ? (u.side === 'ally' ? -2 : 3) : 0) + (this.fallAt && this.fallAt.has(key(p.q, p.r)) && u.side !== 'ally' ? (u.boss ? 1 : 3) : 0) - (t.fall && u.side === 'ally' ? 3 : 0) + (t.knoll ? (t.up ? -2 : (u.side === 'ally' ? -3 : (u.boss ? -1 : 6))) : 0) + (this.map.orgel ? this.orgelRisk(p, u) : 0) + (t.tramp && !this.unitAt(p.q, p.r) ? (u.side === 'ally' ? -3 : (u.boss ? 0 : -1)) : 0) + (this.beltAt && this.beltAt.has(key(p.q, p.r)) && !u.boss ? (u.side === 'ally' ? -2 : 2) : 0) + (this.coralAt && this.coralAt.has(key(p.q, p.r)) ? (u.side === 'ally' ? -3 : (u.boss ? 0 : 4)) : 0) + (this.lakeAt && this.lakeAt.has(key(p.q, p.r)) ? ([...this.lakeAt.get(key(p.q, p.r))].some(sd => sd !== (u.side === 'ally' ? 'ally' : 'enemy')) ? (u.side === 'ally' || u.boss ? 12 : 6) : -2) : 0) + (this.lampAt && this.lampAt.has(key(p.q, p.r)) ? ([...this.lampAt.get(key(p.q, p.r))].some(sd => sd !== (u.side === 'ally' ? 'ally' : 'enemy')) ? 12 : -4) : 0) - (t.scope ? (this.round % 3 === 1 ? 10 : 6) : 0) + (this.meteorAt && this.meteorAt.has(key(p.q, p.r)) && [...this.meteorAt.get(key(p.q, p.r))].some(sd => sd !== (u.side === 'ally' ? 'ally' : 'enemy')) ? 14 : 0) + (t.thin > 0 ? (this.auroraAt ? (u.side === 'ally' ? -6 : 12) : (u.side === 'ally' ? 3 : -1)) : 0);
      u.q = p.q; u.r = p.r;
      for(const sid of u.skills){
        if(!this.canUse(u, sid)) continue;
        for(const h of this.targets(u, sid)){
          const pv = this.preview(u, sid, h.q, h.r);
          let sc = 0;
          for(const hit of pv.hits){
            if(hit.u.side === u.side) continue;
            sc += (hit.amt || 0) + (hit.amt >= hit.u.hp ? 25 : 0) + (taunter && hit.u !== taunter ? -15 : 0);
            if(hit.u === taunter) sc += 8; if(this.map.pottery && u.side === 'ally' && hit.amt && hit.u.side !== u.side && (this.tile(hit.u.q, hit.u.r) || {}).pot) sc += 12;
          }
          if(SKILLS[sid].plant){ sc = this.units.filter(x => x.alive && x.side === u.side && dist(x, h) <= 1).length * 7 + (this.map.abyss ? this.units.filter(x => x.alive && x.side === u.side && dist(x, h) <= 2 && this.darkAt(x.q, x.r)).length * 4 : 0) - 6; }
          if(SKILLS[sid].wall){ sc = 0; for(const e of allies){ if(dist(e, h) !== 1) continue; const d = dirTo(e, h); const pq = e.q - DIRS[d][0], pr = e.r - DIRS[d][1]; const pu = this.units.find(x => x.alive && x.side === u.side && x !== u && x.q === pq && x.r === pr && x.skills.some(k => SKILLS[k].push && this.canUse(x, k))); if(pu) sc = Math.max(sc, 20); else if(this.units.some(x => x.alive && x.side === u.side && x !== u && dist(x, e) <= 2 && x.skills.some(k => SKILLS[k].push && this.canUse(x, k)))) sc = Math.max(sc, 9); } }
          if(SKILLS[sid].aurora){ sc = 0; for(const v of [u, ...this.units.filter(x => x.alive && x.side === u.side && x !== u && dist(x, u) <= 2)]) sc += Math.min(SKILLS[sid].heal, v.maxhp - v.hp) + (v.hp < v.maxhp * 0.5 ? 6 : 0); sc += this.units.filter(x => x.alive && x.side !== u.side && dist(x, u) <= 2).length * 3; sc -= 14; }
          if(SKILLS[sid].makeAnvil){ const tt = this.tile(h.q, h.r); sc = tt && !tt.anvil ? this.units.filter(x => x.alive && x.side !== u.side && dist(x, h) <= 1).length * 6 + (this.unitAt(h.q, h.r) && this.unitAt(h.q, h.r).side === u.side ? 8 : 0) - 3 : 0; }
          if(SKILLS[sid].rewindFoe){ const v = this.unitAt(h.q, h.r); sc += v && v.alive && v.side !== u.side && v.r0 && (v.r0.q !== v.q || v.r0.r !== v.r) && !this.unitAt(v.r0.q, v.r0.r) ? 14 : 0; }
          if(SKILLS[sid].dialNow){ for(const t2 of this.tiles.values()) if(t2.dial) for(const h2 of this.dialLine(t2, t2.dialDir).concat(this.dialLine(t2, t2.dialDir + 3))){ const v = this.unitAt(h2.q, h2.r); if(v && v.alive) sc += v.side !== u.side ? 12 : 2; } }
          if(SKILLS[sid].mwNow){ for(const t of this.tiles.values()) if(t.memilAt) sc += this.units.filter(v => v.alive && v.side !== u.side && dist(v, t) <= 4).length * 5; }
          if(SKILLS[sid].makeMemil){ const et = this.tile(h.q, h.r); if(et && !et.memilAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.memilAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 4)) sc += 3; }
          if(SKILLS[sid].bnNow){ for(const t of this.tiles.values()) if(t.grapeAt) sc += this.units.filter(v => v.alive && v.side !== u.side && dist(v, t) <= 5).length * 4; }
          if(SKILLS[sid].makeGrape){ const et = this.tile(h.q, h.r); if(et && !et.grapeAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.grapeAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 4)) sc += 3; }
          if(SKILLS[sid].mgNow){ for(const t of this.tiles.values()) if(t.coilAt) sc += this.mgFan(t, [0, 1, 2, 3, 4, 5]).filter(h => { const v = this.unitAt(h.q, h.r); return v && v.alive && v.side !== u.side; }).length * 5; }
          if(SKILLS[sid].makeCoil){ const et = this.tile(h.q, h.r); if(et && !et.coilAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.coilAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 3)) sc += 3; }
          if(SKILLS[sid].crNow){ const cs = [...this.tiles.values()].filter(t => t.cricketAt); if(cs.length) sc += this.crHear(cs).reduce((a, o) => a + 2 + 3 * o.k, 0); }
          if(SKILLS[sid].makeCricket){ const et = this.tile(h.q, h.r); if(et && !et.cricketAt && !this.unitAt(h.q, h.r) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 3)) sc += 3 + [...this.tiles.values()].filter(t => t.cricketAt && dist(t, h) <= 4).length; }
          if(SKILLS[sid].psNow){ for(const t of this.tiles.values()) if(t.benchAt) sc += this.psChain(t, 4).length * 5; }
          if(SKILLS[sid].makeBench){ const et = this.tile(h.q, h.r); if(et && !et.benchAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.benchAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 4)) sc += 3; }
          if(SKILLS[sid].nsNow){ for(const t of this.tiles.values()) if(t.eaveAt && this.nsPick(t)) sc += 4; }
          if(SKILLS[sid].makeEave){ const et = this.tile(h.q, h.r); if(et && !et.eaveAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.eaveAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 4)) sc += 3; }
          if(SKILLS[sid].hjNow){ for(const t of this.tiles.values()) if(t.sunflowerAt) sc += this.hjFoes(t, 3).length * 2; }
          if(SKILLS[sid].makeSunflower){ const et = this.tile(h.q, h.r); if(et && !et.sunflowerAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.sunflowerAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 5)) sc += 3; }
          if(SKILLS[sid].mjNow){ for(const t of this.tiles.values()) if(t.reapAt && this.mjPick(t)) sc += 4; }
          if(SKILLS[sid].makeReap){ const et = this.tile(h.q, h.r); if(et && !et.reapAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.reapAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 5)) sc += 3; }
          if(SKILLS[sid].smNow){ for(const t of this.tiles.values()) if(t.millAt) sc += 2 * this.smFoes(t).length; }
          if(SKILLS[sid].makeMill){ const et = this.tile(h.q, h.r); if(et && !et.millAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.millAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 4)) sc += 3; }
          if(SKILLS[sid].ipNow){ for(const t of this.tiles.values()) if(t.ipaeAt) sc += 2 * this.ipFoes(t).foes.length; }
          if(SKILLS[sid].makeIpae){ const et = this.tile(h.q, h.r); if(et && !et.ipaeAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.ipaeAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 5)) sc += 3; }
          if(SKILLS[sid].gwNow){ for(const t of this.tiles.values()) if(t.sproutAt) sc += 2 * this.gwFoes(t).length; }
          if(SKILLS[sid].makeSprout){ const et = this.tile(h.q, h.r); if(et && !et.sproutAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.sproutAt && dist(t, h) <= 1) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 4)) sc += 3; }
          if(SKILLS[sid].cmNow){ for(const t of this.tiles.values()) if(t.pipeAt && this.cmPick(t)) sc += 4; }
          if(SKILLS[sid].makePipe){ const et = this.tile(h.q, h.r); if(et && !et.pipeAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.pipeAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 5)) sc += 3; }
          if(SKILLS[sid].cbNow){ for(const t of this.tiles.values()) if(t.halfAt) sc += 2 * this.cbFoes(t).length; }
          if(SKILLS[sid].makeHalf){ const et = this.tile(h.q, h.r); if(et && !et.halfAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.halfAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 5)) sc += 3; }
          if(SKILLS[sid].gcNow){ for(const t of this.tiles.values()) if(t.burrowAt){ const P = this.gcPick(t); if(P) sc += 3 + 2 * P.splash.length; } }
          if(SKILLS[sid].makeBurrow){ const et = this.tile(h.q, h.r); if(et && !et.burrowAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.burrowAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 5)) sc += 3; }
          if(SKILLS[sid].gsNow){ for(const t of this.tiles.values()) if(t.thawAt) sc += 2 * this.gsFoes(t).length; }
          if(SKILLS[sid].makeThaw){ const et = this.tile(h.q, h.r); if(et && !et.thawAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.thawAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 5)) sc += 3; }
          if(SKILLS[sid].mnNow){ for(const t of this.tiles.values()) if(t.gateAt){ const P = this.mnPick(t); if(P) sc += 3 * P.foes.length; } }
          if(SKILLS[sid].makeGate){ const et = this.tile(h.q, h.r); if(et && !et.gateAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.gateAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 5)) sc += 3; }
          if(SKILLS[sid].jgNow){ for(const t of this.tiles.values()) if(t.sculptAt) sc += 3 * this.jgRays(t).length; }
          if(SKILLS[sid].makeSculpt){ const et = this.tile(h.q, h.r); if(et && !et.sculptAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.sculptAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 5)) sc += 3; }
          if(SKILLS[sid].cjNow){ for(const t of this.tiles.values()) if(t.deskAt) sc += 2 * [0, 1, 2].reduce((n, i) => n + this.cjFoes(t, i).length, 0); }
          if(SKILLS[sid].makeDesk){ const et = this.tile(h.q, h.r); if(et && !et.deskAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.deskAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 5)) sc += 3; }
          if(SKILLS[sid].grNow){ for(const t of this.tiles.values()) if(t.roastAt && this.grPick(t) && this.grPick(t).foes.length) sc += 5; }
          if(SKILLS[sid].makeRoast){ const et = this.tile(h.q, h.r); if(et && !et.roastAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.roastAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 5)) sc += 3; }
          if(SKILLS[sid].sbNow){ for(const t of this.tiles.values()) if(t.pileAt && this.sbLine(t, u.side === 'ally' ? 'ally' : 'enemy')) sc += 5; }
          if(SKILLS[sid].makePile){ const et = this.tile(h.q, h.r); if(et && !et.pileAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.pileAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 5)) sc += 3; }
          if(SKILLS[sid].kjNow){ for(const t of this.tiles.values()) if(t.tubAt) sc += 2 * this.units.filter(v => v.alive && v.side !== u.side && dist(v, t) <= 3).length; }
          if(SKILLS[sid].makeTub){ const et = this.tile(h.q, h.r); if(et && !et.tubAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.tubAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 3)) sc += 3; }
          if(SKILLS[sid].gkNow){ for(const t of this.tiles.values()) if(t.mumAt) sc += 2 * this.units.filter(v => v.alive && v.side !== u.side && dist(v, t) <= 3).length; }
          if(SKILLS[sid].makeMum){ const et = this.tile(h.q, h.r); if(et && !et.mumAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.mumAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 3)) sc += 3; }
          if(SKILLS[sid].ggNow){ for(const t of this.tiles.values()) if(t.circleAt) sc += 2 * this.units.filter(v => v.alive && v.side !== u.side && dist(v, t) <= 2).length; }
          if(SKILLS[sid].makeCircle){ const et = this.tile(h.q, h.r); if(et && !et.circleAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.circleAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 3)) sc += 3; }
          if(SKILLS[sid].pmNow){ for(const t of this.tiles.values()) if(t.drumAt) sc += 2 * this.units.filter(v => v.alive && v.side !== u.side && dist(v, t) <= 2).length; }
          if(SKILLS[sid].makeDrum){ const et = this.tile(h.q, h.r); if(et && !et.drumAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.drumAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 3)) sc += 3; }
          if(SKILLS[sid].okNow){ for(const t of this.tiles.values()) if(t.nestAt && this.okTarget(t, u.side === 'ally' ? 'ally' : 'enemy')) sc += 6; }
          if(SKILLS[sid].makeNest){ const et = this.tile(h.q, h.r); if(et && !et.nestAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.nestAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) >= 2 && dist(v, h) <= 5)) sc += 3; }
          if(SKILLS[sid].swNow){ for(const t of this.tiles.values()) if(t.swingAt) sc += Math.min(3, this.swLine(t).filter(h => { const w = this.unitAt(h.q, h.r); return w && w.alive && w.side !== u.side; }).length) * 4; }
          if(SKILLS[sid].makeSwing){ const et = this.tile(h.q, h.r); if(et && !et.swingAt && ![...this.tiles.values()].some(t => t.swingAt && dist(t, h) <= 2) && this.swLine(et).some(x => { const w = this.unitAt(x.q, x.r); return w && w.alive && w.side !== u.side; })) sc += 4; }
          if(SKILLS[sid].bmNow){ for(const c of this.bmClouds()){ const n = this.bmStep(c, u.side === 'ally' ? 'ally' : 'enemy'); sc += Math.min(3, this.units.filter(v => v.alive && v.side !== u.side && dist(v, n) <= 1).length) * 4; } }
          if(SKILLS[sid].makeCloud){ if(this.bmClouds().length < 4 && !this.bmClouds().some(c => dist(c, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 3)) sc += 3; }
          if(SKILLS[sid].jbNow){ for(const t of this.tiles.values()) if(t.canAt) sc += Math.min(3, this.units.filter(v => v.alive && v.side !== u.side && dist(v, t) <= 3).length) * 3; }
          if(SKILLS[sid].makeCan){ const et = this.tile(h.q, h.r); if(et && !et.canAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.canAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 3)) sc += 3; }
          if(SKILLS[sid].yeonNow){ for(const t of this.tiles.values()) if(t.reelAt){ const sp = this.yeonSpot(t, this.round, u.side === 'ally' ? 'ally' : 'enemy'); sc += Math.min(3, this.units.filter(v => v.alive && v.side !== u.side && dist(v, sp) <= 1).length) * 4; } }
          if(SKILLS[sid].makeReel){ const et = this.tile(h.q, h.r); if(et && !et.reelAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.reelAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 3)) sc += 3; }
          if(SKILLS[sid].patNow){ for(const t of this.tiles.values()) if(t.patAt) sc += Math.min(3, this.units.filter(v => v.alive && v.side !== u.side && dist(v, t) <= 2).length) * 3; }
          if(SKILLS[sid].makePat){ const et = this.tile(h.q, h.r); if(et && !et.patAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.patAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 3)) sc += 3; }
          if(SKILLS[sid].mailNow){ for(const t of this.tiles.values()) if(t.mailAt) sc += this.mailPath(t, u.side === 'ally' ? 'ally' : 'enemy').length * 2; }
          if(SKILLS[sid].makeMail){ const et = this.tile(h.q, h.r); if(et && !et.mailAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.mailAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 5)) sc += 3; }
          if(SKILLS[sid].gamNow){ for(const t of this.tiles.values()) if(t.gamAt && this.gamAimAt(t, u.side === 'ally' ? 'ally' : 'enemy')) sc += 4; }
          if(SKILLS[sid].makeGam){ const et = this.tile(h.q, h.r); if(et && !et.gamAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.gamAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 4)) sc += 3; }
          if(SKILLS[sid].bakNow){ for(const t of this.tiles.values()) if(t.bakAt) sc += Math.min(3, this.units.filter(v => v.alive && v.side !== u.side && dist(v, t) <= 2).length) * 3; }
          if(SKILLS[sid].makeBak){ const et = this.tile(h.q, h.r); if(et && !et.bakAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.bakAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 3)) sc += 3; }
          if(SKILLS[sid].melonNow){ for(const t of this.tiles.values()) if(t.melonAt && t.melon > 0) sc += Math.min(3, this.units.filter(v => v.alive && v.side !== u.side && dist(v, t) <= 4).length) * 2; }
          if(SKILLS[sid].makeMelon){ const et = this.tile(h.q, h.r); if(et && !et.melonAt && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.melonAt && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 4)) sc += 3; }
          if(SKILLS[sid].sakNow){ for(const t of this.tiles.values()) if(t.cherry && this.units.some(v => v.alive && v.side !== u.side && dist(v, t) <= 4)) sc += 4; }
          if(SKILLS[sid].makeCherry){ const et = this.tile(h.q, h.r); if(et && !et.cherry && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.cherry && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 4)) sc += 3; }
          if(SKILLS[sid].fishNow){ for(const t of this.tiles.values()) if(t.fish && t.bite < 2 && this.units.some(v => v.alive && v.side !== u.side && dist(v, t) <= 5)) sc += 4; }
          if(SKILLS[sid].makeFish){ const et = this.tile(h.q, h.r); if(et && !et.fish && !this.unitAt(h.q, h.r) && ![...this.tiles.values()].some(t => t.fish && dist(t, h) <= 2) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 5)) sc += 3; }
          if(SKILLS[sid].sledNow){ const rs = this.units.filter(v => v.alive && v.side === u.side && !v.boss && ((this.tile(v.q, v.r) || {}).sled || v === u)); for(const v of rs){ const P = this.sledPeek(v, u.side === 'ally' ? 0 : 3); if(P.hit && P.hit.side !== v.side) sc += 3 + P.n; } }
          if(SKILLS[sid].makeSled){ const et = this.tile(h.q, h.r); if(et && !et.sled && !this.unitAt(h.q, h.r)){ const P = this.sledPeek(h, u.side === 'ally' ? 0 : 3); if(P.hit && P.hit.side !== u.side) sc += 3; } }
          if(SKILLS[sid].dragNow){ for(const t of this.tiles.values()) if(t.perch){ const L = this.dragLine(t, u.side === 'ally' ? 'enemy' : 'ally'); if(L) sc += 4 * L.hits.length; } }
          if(SKILLS[sid].makePerch){ const et = this.tile(h.q, h.r); if(et && !et.perch && ![...this.tiles.values()].some(t => t.perch && dist(t, h) <= 1)){ const L = this.dragLine({ q: h.q, r: h.r }, u.side === 'ally' ? 'enemy' : 'ally'); if(L) sc += 3 + L.hits.length; } }
          if(SKILLS[sid].teaNow){ for(const t of this.tiles.values()) if(t.tea && t.leaf >= 1) for(const v of this.units) if(v.alive && v.side !== u.side && dist(v, t) <= 2) sc += 4; }
          if(SKILLS[sid].makeTea){ const et = this.tile(h.q, h.r); if(et && !et.tea && ![...this.tiles.values()].some(t => t.tea && dist(t, h) <= 1) && this.units.some(v => v.alive && v.side !== u.side && dist(v, h) <= 2)) sc += 4; }
          if(SKILLS[sid].galeNow){ const rows = new Set(this.laneRows()); for(const v of this.units) if(v.alive && v.side !== u.side && !v.boss && rows.has((this.tile(v.q, v.r) || {}).row)) sc += 6; }
          if(SKILLS[sid].windLane){ const et = this.tile(h.q, h.r); if(et && !this.laneRows().includes(et.row)){ for(const v of this.units) if(v.alive && v.side !== u.side && !v.boss && (this.tile(v.q, v.r) || {}).row === et.row) sc += 5; } }
          if(SKILLS[sid].popNow){ for(const b of this.suds()) if(this.units.some(v => v.alive && v.side !== u.side && dist(v, b) <= 5)) sc += 5; }
          if(SKILLS[sid].makeBubble){ const et = this.tile(h.q, h.r); if(et && !this.unitAt(h.q, h.r) && !this.soapAt(h.q, h.r)){ for(const v of this.units) if(v.alive && v.side !== u.side && dist(v, h) <= 2) sc += 4; } }
          if(SKILLS[sid].rippleNow){ for(const g of this.rippleRings([1, 2])) for(const h of g.hexes){ const v = this.unitAt(h.q, h.r); if(v && v.alive && v.side !== u.side) sc += 5; } }
          if(SKILLS[sid].makeRipple){ const et = this.tile(h.q, h.r); if(et && !et.rip && !this.unitAt(h.q, h.r)){ const R = this.rippleR(1); for(const v of this.units) if(v.alive && v.side !== u.side && dist(v, h) === R) sc += 5; } }
          if(SKILLS[sid].spinNow){ for(const t of this.tiles.values()) if(t.top) sc += 5; }
          if(SKILLS[sid].makeTop){ const et = this.tile(h.q, h.r); if(et && !et.top && !this.unitAt(h.q, h.r) && this.units.some(v => v.alive && v.side === u.side && dist(v, h) === 1)) sc += 6; }
          if(SKILLS[sid].potNow){ for(const t of this.tiles.values()) if(t.pot) for(const v of this.units) if(v.alive && v.side !== u.side && dist(v, t) <= 1) sc += 6; }
          if(SKILLS[sid].makePot){ const v = this.unitAt(h.q, h.r); const et = this.tile(h.q, h.r); if(et && !et.pot && v && v.alive && v.side !== u.side) sc += 6; }
          if(SKILLS[sid].herdNow){ for(const sh of this.flock()) if(!sh.wait && this.penDist(sh) <= 2) sc += 8; }
          if(SKILLS[sid].makeSheep){ if(!this.unitAt(h.q, h.r) && this.penDist(h) <= 3) sc += 4; }
          if(SKILLS[sid].moonNow){ for(const t of this.tiles.values()) if(t.mortar){ for(const v of this.units) if(v.alive && dist(v, t) <= 1 && v.side !== u.side && !v.boss) sc += 6; } }
          if(SKILLS[sid].makeMortar){ const et = this.tile(h.q, h.r); if(et && !et.mortar && ![...this.tiles.values()].some(t => t.mortar && dist(t, h) <= 2)) sc += 4; }
          if(SKILLS[sid].castleNow){ for(const t of this.tiles.values()) if(t.scastle && t.sown !== (u.side === 'ally' ? 1 : -1)) sc += 5; }
          if(SKILLS[sid].makeCastle){ const et = this.tile(h.q, h.r); if(et && !et.scastle && ![...this.tiles.values()].some(t => t.scastle && dist(t, h) <= 1)) sc += 4; }
          if(SKILLS[sid].springNow){ const sp = [...this.tiles.values()].filter(t => t.spring); for(const v of this.units) if(v.alive && v.side !== u.side && !v.boss && sp.some(t => dist(t, v) <= 1)) sc += 7; }
          if(SKILLS[sid].makeSpring){ const et = this.tile(h.q, h.r); if(et && !et.spring){ const v = this.unitAt(h.q, h.r); sc += v && v.side === u.side ? 6 : 2; } }
          if(SKILLS[sid].domNow){ for(const line of this.domLines()) if(line.every(t => t.dup >= 1)) for(const t of line){ const v = this.unitAt(t.q, t.r); if(v && v.alive && v.side !== u.side && !v.boss) sc += 8; } }
          if(SKILLS[sid].makeDomino){ for(const dq of [-1, 0, 1]){ const v = this.unitAt(h.q + dq, h.r); if(v && v.alive && v.side !== u.side && !v.boss) sc += 3; } }
          if(SKILLS[sid].swarmNow){ for(const h of this.hiveList()) sc += 4 * this.units.filter(v => v.alive && v.side !== u.side && !v.boss && dist(v, h) <= 5).slice(0, 2).length; }
          if(SKILLS[sid].makeNectar){ const et = this.tile(h.q, h.r); if(et && !et.nectar && !et.hive && !BLOCK(et.t)){ if(!this.units.some(v => v.alive && v.side === u.side && v.pollen)) sc += 4; } }
          if(SKILLS[sid].rushNow){ for(const v of this.units) if(v.alive && v.side === u.side && !v.boss) for(const nb of neighbors(v.q, v.r)){ const w = this.unitAt(nb.q, nb.r); if(w && w.alive && w.side !== u.side && !w.boss) sc += 3 * ((v.sugar || 0) + 1); } }
          if(SKILLS[sid].makeCandy){ const et = this.tile(h.q, h.r); if(et && !et.candy && !BLOCK(et.t)){ for(const v of this.units) if(v.alive && v.side === u.side && !v.boss && dist(v, h) <= 1) sc += 3; } }
          if(SKILLS[sid].breathNow){ const z = this.goldZone(); for(const v of this.units) if(v.alive && v.side !== u.side && !v.boss && z.has(key(v.q, v.r))) sc += 9; }
          if(SKILLS[sid].makeGold){ const et = this.tile(h.q, h.r); if(et && !et.gold && !BLOCK(et.t)){ for(const v of this.units) if(v.alive && v.side !== u.side && !v.boss && dist(v, h) <= 1) sc += 3; } }
          if(SKILLS[sid].dropNow){ for(const b of this.balloons){ const v = this.unitAt(b.q, b.r); if(v && v.alive) sc += v.side === u.side ? 3 : (v.boss ? 2 : 9); } }
          if(SKILLS[sid].makeBalloon){ if(this.balloons.length < 5 && !this.balloons.some(b => b.q === h.q && b.r === h.r)){ const v = this.unitAt(h.q, h.r); sc += v && v.alive ? (v.side === u.side ? 2 : 6) : 1; } }
          if(SKILLS[sid].sawNow){ for(const t2 of this.tiles.values()) if(t2.saw && t2.smate){ const a = this.unitAt(t2.q, t2.r); if(a && a.alive && a.side === u.side) for(const e of this.units) if(e.alive && e.side !== u.side && dist(e, t2.smate) <= 1) sc += 6; } }
          if(SKILLS[sid].rainNow){ for(const v of this.units) if(v.alive && v.side !== u.side && !v.boss && !this.dry(v)) sc += 8; }
          if(SKILLS[sid].makeUmb){ const et = this.tile(h.q, h.r); if(et && !et.umb && !BLOCK(et.t)){ for(const v of this.units) if(v.alive && v.side === u.side && dist(v, h) <= 1 && !this.dry(v)) sc += 4; } }
          if(SKILLS[sid].leapNow){ for(const t2 of this.tiles.values()) if(t2.tramp){ const v = this.unitAt(t2.q, t2.r); if(v && v.alive && v.side === u.side) sc += 10; } }
          if(SKILLS[sid].makeTramp){ const et = this.tile(h.q, h.r); const v = this.unitAt(h.q, h.r); if(et && !et.tramp && !BLOCK(et.t)) sc += v && v.alive && v.side === u.side ? 6 : (v ? 0 : 1); }
          if(SKILLS[sid].orgelNow){ for(const t2 of this.tiles.values()) if(t2.orgel && t2.wind >= 1) for(const v of this.units) if(v.alive && v.side !== u.side && dist(v, t2) <= 2 && dist(v, t2) >= 1) sc += 6 + t2.wind * 2; }
          if(SKILLS[sid].windOrgel){ const et = this.tile(h.q, h.r); if(et && !BLOCK(et.t)){ const foesNear = this.enemiesOf(u).filter(e => dist(e, h) <= 2).length; sc += et.orgel ? (et.wind >= 1 ? 4 + foesNear * 6 : 2 + foesNear * 2) : (this.unitAt(h.q, h.r) ? 0 : 1 + foesNear * 2); } }
          if(SKILLS[sid].knollNow){ for(const t2 of this.tiles.values()) if(t2.knoll && !t2.up){ const v = this.unitAt(t2.q, t2.r); if(v && v.alive) sc += v.side !== u.side ? 12 : 3; } }
          if(SKILLS[sid].makeKnoll){ const et = this.tile(h.q, h.r); const v = this.unitAt(h.q, h.r); if(et && !et.knoll && !BLOCK(et.t)) sc += v && v.alive ? (v.side !== u.side ? 10 : 2) : 1; }
          if(SKILLS[sid].fallNow){ for(const v of this.units) if(v.alive && v.side !== u.side && this.fallAt && this.fallAt.has(key(v.q, v.r))) sc += 8; }
          if(SKILLS[sid].makeFall){ const et = this.tile(h.q, h.r); if(et && !et.fall && !BLOCK(et.t) && !this.unitAt(h.q, h.r)) sc += 3 + this.enemiesOf(u).filter(e => dist(e, h) === 1).length * 8; }
          if(SKILLS[sid].beltNow){ for(const v of this.units) if(v.alive && !v.boss && this.beltAt && this.beltAt.has(key(v.q, v.r))) sc += v.side !== u.side ? 9 : 2; }
          if(SKILLS[sid].makeBelt){ const et = this.tile(h.q, h.r); if(et && !et.belt && !BLOCK(et.t)){ const v = this.unitAt(h.q, h.r); sc += 2 + (v && v.alive && v.side !== u.side && !v.boss ? 10 : 0) + this.enemiesOf(u).filter(e => dist(e, h) <= 1).length * 3; } }
          if(SKILLS[sid].coralNow){ for(const t2 of this.tiles.values()) if(t2.coral) for(const v of this.units) if(v.alive && dist(v, t2) <= 3) sc += v.side !== u.side ? 5 : 0; }
          if(SKILLS[sid].makeCoral){ const et = this.tile(h.q, h.r); if(et && !et.coral && !BLOCK(et.t)) sc += 3 + this.enemiesOf(u).filter(v => dist(v, h) <= 3).length * 5; }
          if(SKILLS[sid].makeDial){ const et = this.tile(h.q, h.r); if(et && !et.dial) sc += 3 + this.enemiesOf(u).filter(v => dist(v, h) <= 3).length * 5; }
          if(SKILLS[sid].flyNow){ for(const t2 of this.tiles.values()) if(t2.fly && this.enemiesOf(u).some(v => dist(v, t2) <= 3)) sc += 12; }
          if(SKILLS[sid].makeFly){ const et = this.tile(h.q, h.r); if(et && !et.fly) sc += 3 + this.enemiesOf(u).filter(v => dist(v, h) <= 2).length * 6; }
          if(SKILLS[sid].lakeNow){ const sd = u.side === 'ally' ? 'ally' : 'enemy'; for(const pl of this.lakePlans()) if(pl.side === sd) for(const h2 of pl.hexes){ const v = this.unitAt(h2.q, h2.r); if(v && v.alive) sc += v.side !== u.side ? 12 : 2; } }
          if(SKILLS[sid].makePool){ const et = this.tile(h.q, h.r); if(et && !et.pool && dist(h, u) === 0){ const c = this.lakeMirror(et); sc += 3 + this.units.filter(v => v.alive && v.side !== u.side && dist(v, c) <= 1).length * 7; } }
          if(SKILLS[sid].dreamNow){ for(const l of this.lampList()) if(l.own === u.side) for(const t2 of this.tiles.values()){ if(dist(t2, l) > 2) continue; const v = this.unitAt(t2.q, t2.r); if(v && v.alive) sc += v.side !== u.side ? 12 : 3; } }
          if(SKILLS[sid].makeLamp){ const et = this.tile(h.q, h.r); if(et && (!et.lamp || et.lampOwn !== u.side)) sc += (et.lamp ? 10 : 4) + this.units.filter(v => v.alive && v.side !== u.side && dist(v, h) <= 2).length * 3; }
          if(SKILLS[sid].meteorNow){ for(const pl of this.meteorPlans()) if(pl.side === u.side) for(const h2 of pl.hexes){ const v = this.unitAt(h2.q, h2.r); if(v && v.alive && v.side !== u.side) sc += 12; } }
          if(SKILLS[sid].makeScope){ const et = this.tile(h.q, h.r); const ou = this.unitAt(h.q, h.r); if(et && !et.scope && (!ou || ou === u) && dist(h, u) === 0) sc += 7; }
          if(SKILLS[sid].auroraNow){ for(const t2 of this.tiles.values()){ if(!(t2.thin > 0)) continue; const v = this.unitAt(t2.q, t2.r); if(v && v.alive) sc += v.side !== u.side ? 14 : 4; } }
          if(SKILLS[sid].makeIce){ const et = this.tile(h.q, h.r); const v = this.unitAt(h.q, h.r); if(et && !(et.thin > 0)) sc += v && v.alive && v.side !== u.side ? 9 : 0; }
          if(SKILLS[sid].crack){ const v = this.unitAt(h.q, h.r); const et = this.tile(h.q, h.r); if(v && v.alive && v.side !== u.side && et && et.thin > 0) sc += 10; }
          if(SKILLS[sid].glareNow){ for(const h2 of this.glareHexes()){ const v = this.unitAt(h2.q, h2.r); if(v && v.alive && v.side !== u.side) sc += 12; } }
          if(SKILLS[sid].makeMirage){ const et = this.tile(h.q, h.r); const v = this.unitAt(h.q, h.r); if(et && !(et.mirage > 0) && v && v.alive && v.side === u.side) sc += 6; }
          if(SKILLS[sid].festNow){ sc += 8 * this.units.filter(v => v.alive && v.side !== u.side).length; }
          if(SKILLS[sid].makeStall){ const et = this.tile(h.q, h.r); if(et && !et.stall && !this.unitAt(h.q, h.r) && this.units.some(v => v.alive && v.side === u.side && !v.lantern && dist(v, h) <= 2)) sc += 5; }
          if(SKILLS[sid].songNow){ for(const h2 of this.songHexes()){ const v = this.unitAt(h2.q, h2.r); if(v && v.alive) sc += v.side !== u.side ? 12 : 3; } }
          if(SKILLS[sid].makeEcho){ const et = this.tile(h.q, h.r); const v = this.unitAt(h.q, h.r); if(et && !et.echo && v && v.alive && v.side !== u.side) sc += 6; }
          if(SKILLS[sid].harvestNow){ for(const t of this.tiles.values()){ if(!t.vine) continue; const v = this.unitAt(t.q, t.r); if(v && v.alive) sc += v.side !== u.side ? 12 : 3; } }
          if(SKILLS[sid].vineNow){ for(const t of this.tiles.values()){ if(t.vine || dist(t, h) > (SKILLS[sid].aoe || 0)) continue; const v = this.unitAt(t.q, t.r); if(v && v.alive && v.side !== u.side) sc += 5; } }
          if(SKILLS[sid].spoutNow){ const hs = [...this.tiles.values()].filter(t => t.hole && dist(t, h) <= (SKILLS[sid].aoe || 0)); sc += hs.reduce((n, t) => { let m = 0; const v = this.unitAt(t.q, t.r); if(v && v.alive) m += v.side !== u.side ? 12 : 6; for(const nb of neighbors(t.q, t.r)){ const w = this.unitAt(nb.q, nb.r); if(w && w.alive && w.side !== u.side) m += 4; } return n + m; }, 0); }
          if(SKILLS[sid].trainNow){ const tt = this.tile(h.q, h.r); const tr = this.tracks(); if(tt && tr.length){ const row = tr.slice().sort((a, b) => Math.abs(a - tt.ri) - Math.abs(b - tt.ri))[0]; const hs = this.trackHexes(row); sc = hs.reduce((n, t) => { const v = this.unitAt(t.q, t.r); return n + (v && v.alive ? (v.side !== u.side ? 9 : -6) : 0); }, 0); } else sc = 0; }
          if(SKILLS[sid].makeCrane){ const tt = this.tile(h.q, h.r), tu = this.tile(u.q, u.r); sc = tt && tu && !tt.crane && !tu.crane && dist(u, h) >= 2 ? 4 + this.units.filter(x => x.alive && x.side !== u.side && dist(x, h) <= 1).length * 5 : 0; }
          if(SKILLS[sid].makeFlower){ const tt = this.tile(h.q, h.r); const ov = this.unitAt(h.q, h.r); sc = tt && !tt.flower ? (ov && ov.side !== u.side ? 14 : ov && ov.side === u.side ? 8 : 2) : 0; }
          if(SKILLS[sid].forgeNow) sc += [...this.tiles.values()].filter(t => t.anvil && dist(t, h) <= (SKILLS[sid].aoe || 0)).length * 5;
          if(SKILLS[sid].raise) sc = this.units.some(x => !x.alive && x.side === u.side && !x.boss && x.id !== 'caster') ? 22 : -1;
          if(sc <= 0) continue;
          if(u.data.ranged && allies.some(a => dist(a, p) <= 1)) sc -= 6;
          sc -= hazard; sc -= p.c * 0.1;
          if(!best || sc > best.sc) best = { sc, move: p, sid, q: h.q, r: h.r };
        }
      }
    }
    u.q = ox; u.r = or;
    if(best) return best;
    // 칠 수 없으면 가장 가까운 아군에게 다가가요
    let mv = null, bd = 1e9;
    for(const p of reach){
      const t = this.tile(p.q, p.r); const hz = (t.surf === 'fire' ? 6 : 0) + (u.side === 'ally' && this.inTele(p.q, p.r) ? 30 : 0);
      const d = Math.min(...allies.map(a => dist(a, p))) + hz + (u.data.ranged ? Math.abs(Math.min(...allies.map(a => dist(a, p))) - 4) : 0);
      if(d < bd){ bd = d; mv = p; }
    }
    return { move: mv, sid: null };
  }
}

const STN = k => ({ mark: '표식', guard: '수호', haste: '가속', wet: '젖음', burn: '화상', oiled: '기름', slow: '둔화', stun: '기절', frozen: '빙결' }[k] || k);
function mulberry(a){ return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
