/* 점화 궤도 — 소리 (Web Audio로 직접 만든 효과음과 음악) */
'use strict';
const Snd = (() => {
  let ac = null, master, sfxBus, musBus, comp, noiseBuf, boostSrc = null, boostGain, boostFilt;
  let sfxOn = true, musOn = true;
  const last = {};
  function init(){
    if(ac) { if(ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if(!AC) return;
    ac = new AC();
    comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.attack.value = .003; comp.release.value = .18;
    master = ac.createGain(); master.gain.value = .8; comp.connect(master); master.connect(ac.destination);
    sfxBus = ac.createGain(); sfxBus.gain.value = sfxOn ? .9 : 0; sfxBus.connect(comp);
    musBus = ac.createGain(); musBus.gain.value = musOn ? .42 : 0; musBus.connect(comp);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for(let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // 부스트 소리: 계속 도는 소음을 거르고 크기만 바꿔요
    boostSrc = ac.createBufferSource(); boostSrc.buffer = noiseBuf; boostSrc.loop = true;
    boostFilt = ac.createBiquadFilter(); boostFilt.type = 'bandpass'; boostFilt.frequency.value = 380; boostFilt.Q.value = .8;
    boostGain = ac.createGain(); boostGain.gain.value = 0;
    boostSrc.connect(boostFilt); boostFilt.connect(boostGain); boostGain.connect(sfxBus); boostSrc.start();
  }
  const now = () => ac.currentTime;
  function env(g, t, a, peak, dec){ g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
  function tone(type, f0, f1, dur, vol, bus, t){
    t = t || now(); const o = ac.createOscillator(), g = ac.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t); if(f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, .004, vol, dur); o.connect(g); g.connect(bus || sfxBus); o.start(t); o.stop(t + dur + .05);
  }
  function noise(dur, vol, type, f0, f1, q, t, bus){
    t = t || now(); const s = ac.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = .7 + Math.random() * .6;
    const f = ac.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.setValueAtTime(f0 || 2000, t); if(f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur); f.Q.value = q || .7;
    const g = ac.createGain(); env(g, t, .004, vol, dur); s.connect(f); f.connect(g); g.connect(bus || sfxBus); s.start(t, Math.random()); s.stop(t + dur + .05);
  }
  function gate(k, ms){ const t = performance.now(); if(last[k] && t - last[k] < ms) return false; last[k] = t; return true; }
  function sfx(k, a){
    if(!ac || !sfxOn) return;
    switch(k){
      case 'shot': if(!gate(k, 70)) return; tone('square', 1300, 700, .035, .018); break;
      case 'hit': if(!gate(k, 35)) return; tone('triangle', 900 + Math.random() * 300, 500, .04, .05); break;
      case 'pop': if(!gate(k, 30)) return; noise(.16, .22, 'lowpass', 3200, 300); tone('sine', 220, 60, .14, .25); break;
      case 'boom': noise(.5, .5, 'lowpass', 2400, 120); tone('sine', 120, 35, .45, .6); tone('sawtooth', 90, 40, .3, .12); break;
      case 'mega': noise(1.3, .6, 'lowpass', 3000, 80); tone('sine', 90, 25, 1.2, .8); tone('sawtooth', 70, 30, .9, .2); noise(.6, .25, 'highpass', 4000, 1500, .5, now() + .08); break;
      case 'missile': if(!gate(k, 60)) return; noise(.28, .12, 'bandpass', 900, 3200, 2); break;
      case 'zap': noise(.18, .2, 'highpass', 5000, 1500, 1); tone('sawtooth', 1600, 200, .16, .08); break;
      case 'fire': noise(.4, .18, 'lowpass', 900, 300); break;
      case 'graze': if(!gate(k, 45)) return; tone('sine', 2400 + (a || 0) * 20, 2600, .05, .045); break;
      case 'pick': tone('triangle', 880, 880, .08, .12); tone('triangle', 1320, 1320, .12, .12, null, now() + .07); break;
      case 'part': if(!gate(k, 40)) return; tone('sine', 1500 + Math.random() * 400, 2200, .05, .05); break;
      case 'power': [523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, f, .14, .12, null, now() + i * .06)); break;
      case 'hurt': noise(.35, .4, 'lowpass', 1800, 200); tone('square', 300, 80, .3, .12); break;
      case 'shield': tone('sine', 600, 1200, .2, .15); break;
      case 'bomb': noise(1.1, .6, 'lowpass', 5000, 100); tone('sine', 160, 30, 1, .7); [0, .1, .2].forEach(d => tone('sawtooth', 400 - d * 600, 60, .5, .06, null, now() + d)); break;
      case 'over': [0, .08, .16, .24].forEach((d, i) => tone('sawtooth', 200 * (i + 1), 600 * (i + 1), .4, .06, null, now() + d)); noise(.9, .3, 'bandpass', 400, 4000, 1.2); break;
      case 'ignite': noise(.35, .35, 'bandpass', 300, 2600, 1.4); tone('sawtooth', 120, 420, .25, .12); break;
      case 'sep': noise(.25, .3, 'highpass', 2000, 600); tone('square', 260, 90, .2, .1); break;
      case 'overheat': [0, .15, .3].forEach(d => tone('square', 880, 880, .08, .07, null, now() + d)); break;
      case 'alarm': [0, .45, .9, 1.35].forEach(d => { tone('sawtooth', 520, 880, .35, .09, null, now() + d); }); break;
      case 'laser': noise(.8, .2, 'bandpass', 1200, 600, 3); tone('sawtooth', 220, 180, .8, .06); break;
      case 'charge': tone('sine', 300, 1400, .7, .06); break;
      case 'clear': [523, 659, 784, 1046, 1318].forEach((f, i) => tone('triangle', f, f, .3, .13, null, now() + i * .09)); break;
      case 'buy': tone('triangle', 660, 660, .07, .12); tone('triangle', 990, 990, .14, .12, null, now() + .06); break;
      case 'ui': tone('sine', 700, 900, .05, .06); break;
      case 'deny': tone('square', 200, 160, .12, .06); break;
    }
  }
  function boost(level, pitch){
    if(!ac) return; const t = now();
    boostGain.gain.setTargetAtTime(sfxOn ? level * .32 : 0, t, .05);
    boostFilt.frequency.setTargetAtTime(260 + (pitch || 0) * 900, t, .08);
  }

  /* 음악: 구역마다 조와 빠르기가 달라요. 앞을 살짝 미리 예약하는 방식 */
  const SONGS = [
    {bpm:132, root:45, scale:[0, 2, 4, 7, 9], prog:[0, 5, 3, 4], arp:'square', lead:'triangle'},
    {bpm:138, root:43, scale:[0, 2, 3, 7, 8], prog:[0, 3, 4, 2], arp:'triangle', lead:'square'},
    {bpm:126, root:41, scale:[0, 3, 5, 7, 10], prog:[0, 4, 5, 3], arp:'sine', lead:'triangle'},
    {bpm:144, root:44, scale:[0, 2, 3, 7, 9], prog:[0, 6, 5, 4], arp:'square', lead:'sawtooth'},
    {bpm:140, root:40, scale:[0, 1, 5, 7, 8], prog:[0, 1, 5, 4], arp:'triangle', lead:'square'},
    {bpm:152, root:42, scale:[0, 3, 5, 6, 7, 10], prog:[0, 3, 5, 4], arp:'sawtooth', lead:'square'},
  ];
  const BOSS = {bpm:160, root:38, scale:[0, 1, 3, 5, 7, 8], prog:[0, 1, 0, 6], arp:'sawtooth', lead:'square'};
  let mus = null;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  function musicPlay(i, boss){
    if(!ac) return; musicStop();
    const S = boss ? BOSS : SONGS[i % SONGS.length];
    mus = {S, step:0, next:now() + .08, id:setInterval(tick, 40), boss, seed:i * 7 + 3};
  }
  function musicStop(){ if(mus){ clearInterval(mus.id); mus = null; } }
  function nt(type, m, t, dur, vol, cut){
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = mtof(m);
    let node = o;
    if(cut){ const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(Math.max(120, cut * .25), t + dur); o.connect(f); node = f; }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    node.connect(g); g.connect(musBus); o.start(t); o.stop(t + dur + .05);
  }
  function drum(k, t){
    if(k === 'k'){ const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + .14); g.gain.setValueAtTime(.7, t); g.gain.exponentialRampToValueAtTime(0.0001, t + .2); o.connect(g); g.connect(musBus); o.start(t); o.stop(t + .25); }
    else if(k === 's') noise(.14, .28, 'bandpass', 1800, 900, .8, t, musBus);
    else noise(.03, .08, 'highpass', 8000, 7000, .5, t, musBus);
  }
  function tick(){
    if(!mus || !ac) return;
    const S = mus.S, spb = 60 / S.bpm / 4;
    while(mus.next < now() + .14){
      const st = mus.step, t = mus.next, bar = Math.floor(st / 16) % S.prog.length, b = st % 16;
      const deg = S.prog[bar], sc = S.scale, root = S.root + sc[deg % sc.length] + (deg >= sc.length ? 12 : 0);
      // 드럼
      if(b % 4 === 0) drum('k', t); if(mus.boss && b % 4 === 2 && b !== 14) drum('k', t);
      if(b === 4 || b === 12) drum('s', t); if(b % 2 === 1) drum('h', t);
      // 베이스
      if(b % 2 === 0) nt('sawtooth', root - 12 + (b % 8 === 6 ? 12 : 0), t, spb * 1.8, .16, 900);
      // 아르페지오
      const arpN = [0, 2, 4, 2, 1, 3, 4, 3][b % 8], m = root + 12 + sc[arpN % sc.length] + (arpN >= sc.length ? 12 : 0);
      nt(S.arp, m, t, spb * .9, .045, 3200);
      // 멜로디: 마디마다 정해진 무늬(씨앗) — 같은 구역은 늘 같은 노래
      const h = Math.sin((Math.floor(st / 2) + mus.seed) * 12.9898) * 43758.5453; const r = h - Math.floor(h);
      if(b % 2 === 0 && r < .55 && Math.floor(st / 64) % 2 === 1){ const k = Math.floor(r * 10) % sc.length; nt(S.lead, root + 24 + sc[k], t, spb * (r < .2 ? 3.6 : 1.7), .05, 4200); }
      mus.step++; mus.next += spb;
    }
  }
  return {
    init, sfx, boost, musicPlay, musicStop,
    setSfx(v){ sfxOn = v; if(sfxBus) sfxBus.gain.value = v ? .9 : 0; if(!v && boostGain) boostGain.gain.value = 0; },
    setMusic(v){ musOn = v; if(musBus) musBus.gain.value = v ? .42 : 0; },
    get ctx(){ return ac; },
  };
})();
