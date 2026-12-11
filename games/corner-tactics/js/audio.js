// 소리: 효과음과 짧은 배경 음악을 Web Audio로 직접 만들어요 (별조각 원정대 소리 엔진을 이어 씀)
let ac = null, master = null, sfxBus = null, musBus = null, noiseBuf = null, verb = null;
let musicOn = true, sfxOn = true, musicTimer = null, musicIdx = -1, nextBeat = 0, step = 0;
const last = {};

export function initAudio(){
  if(ac) { if(ac.state === 'suspended') ac.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if(!C) return;
  ac = new C();
  master = ac.createGain(); master.gain.value = 0.8;
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
  master.connect(comp); comp.connect(ac.destination);
  sfxBus = ac.createGain(); sfxBus.gain.value = sfxOn ? 0.7 : 0; sfxBus.connect(master);
  musBus = ac.createGain(); musBus.gain.value = musicOn ? 0.32 : 0; musBus.connect(master);
  // 울림: 효과음·음악이 같은 공간에 있는 것처럼
  const n = Math.floor(ac.sampleRate * 1.4), ir = ac.createBuffer(2, n, ac.sampleRate);
  for(let c = 0; c < 2; c++){ const x = ir.getChannelData(c); for(let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
  const cv = ac.createConvolver(); cv.buffer = ir; verb = ac.createGain(); verb.gain.value = 0.28; verb.connect(cv); cv.connect(master);
  const sv = ac.createGain(); sv.gain.value = 0.35; sfxBus.connect(sv); sv.connect(verb);
  const mv = ac.createGain(); mv.gain.value = 0.5; musBus.connect(mv); mv.connect(verb);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = noiseBuf.getChannelData(0); for(let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
export function setMusic(on){ musicOn = on; if(musBus) musBus.gain.setTargetAtTime(on ? 0.32 : 0, ac.currentTime, 0.1); }
export function setSfx(on){ sfxOn = on; if(sfxBus) sfxBus.gain.setTargetAtTime(on ? 0.7 : 0, ac.currentTime, 0.05); }

function tone(freq, dur, { type = 'sine', vol = 0.3, slide = 0, at = 0, bus = sfxBus, attack = 0.005 } = {}){
  if(!ac) return; const t = ac.currentTime + at;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if(bus === sfxBus) o.detune.value = (Math.random() - .5) * 120; if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, { vol = 0.3, freq = 1200, q = 1, type = 'bandpass', at = 0, slide = 0, bus = sfxBus } = {}){
  if(!ac) return; const t = ac.currentTime + at;
  const s = ac.createBufferSource(); s.buffer = noiseBuf;
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if(slide) f.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
  const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random() * 1.3); s.stop(t + dur);
}
// 같은 소리가 너무 겹치지 않게
// 묵직한 몸통 소리(음높이가 뚝 떨어지는 사인)
const thump = (f, d, v, at = 0) => tone(f, d, { type: 'sine', vol: v, slide: 0.3, at, attack: 0.003 });
function gate(k, ms){ const n = performance.now(); if(last[k] && n - last[k] < ms) return false; last[k] = n; return true; }

export const sfx = {
  _ac(){ return ac; },
  swing(){ if(gate('sw', 40)) noise(0.16, { vol: 0.25, freq: 900, slide: 2.5, q: 0.8 }); },
  roar(){ noise(1.1, { vol: 0.08, freq: 300, type: 'lowpass', slide: 0.5 }); tone(70, 0.9, { type: 'sawtooth', vol: 0.03, slide: 1.4 }); },
  coin(){ [1568, 2093, 2637].forEach((f, i) => tone(f, 0.12, { type: 'triangle', vol: 0.02, at: i * 0.05 })); },
  buzz(){ tone(220, 0.5, { type: 'sawtooth', vol: 0.025, slide: 1.05 }); tone(233, 0.5, { type: 'sawtooth', vol: 0.02, slide: 0.97 }); },
  pound(){ if(gate('pd', 90)) noise(0.18, { vol: 0.22, freq: 180, type: 'lowpass' }); },
  bubble(){ if(gate('bubble', 150)){ tone(700, 0.08, { type: 'sine', vol: 0.05, slide: 0.6 }); tone(980, 0.08, { type: 'sine', vol: 0.04, at: 0.07, slide: 0.5 }); } },
  baa(){ if(gate('baa', 300)){ tone(520, 0.35, { type: 'sawtooth', vol: 0.03, slide: -0.15 }); tone(530, 0.35, { type: 'triangle', vol: 0.04, slide: -0.15, at: 0.02 }); } },
  clack(){ noise(0.05, { vol: 0.06, freq: 2400, type: 'bandpass' }); tone(900, 0.04, { type: 'triangle', vol: 0.03 }); },
  heavy(){ if(gate('hv', 60)) { noise(0.28, { vol: 0.34, freq: 420, slide: 3, q: 0.9 }); thump(110, 0.2, 0.2, 0.08); } },
  hit(crit){ if(!gate('hit', 30)) return; noise(0.07, { vol: 0.35, freq: crit ? 3200 : 1900, q: 1.3, slide: 0.45 }); thump(crit ? 190 : 160, crit ? 0.18 : 0.12, crit ? 0.42 : 0.3); tone(crit ? 520 : 300, 0.08, { type: 'square', vol: 0.08, slide: 0.5 }); if(crit){ tone(1500, 0.3, { type: 'square', vol: 0.03, at: 0.01 }); tone(2250, 0.25, { vol: 0.05, at: 0.01 }); } },
  bone(){ if(!gate('bone', 50)) return; for(let i = 0; i < 3; i++) noise(0.05, { vol: 0.22, freq: 2400 + i * 500, q: 6, at: i * 0.045 }); },
  hurt(){ if(!gate('hurt', 120)) return; thump(130, 0.25, 0.45); tone(220, 0.2, { type: 'sawtooth', vol: 0.12, slide: 0.5 }); noise(0.14, { vol: 0.22, freq: 700, type: 'lowpass', slide: 0.3 }); },
  roll(){ noise(0.22, { vol: 0.16, freq: 400, slide: 0.5, type: 'lowpass' }); },
  coin(){ if(!gate('coin', 45)) return; tone(1320, 0.07, { type: 'square', vol: 0.06 }); tone(1760, 0.12, { type: 'square', vol: 0.06, at: 0.05 }); },
  heart(){ tone(660, 0.1, { vol: 0.15 }); tone(990, 0.2, { vol: 0.15, at: 0.08 }); },
  magic(){ if(!gate('mg', 50)) return; tone(880, 0.18, { type: 'triangle', vol: 0.14, slide: 1.8 }); tone(1320, 0.12, { type: 'sine', vol: 0.08, at: 0.03 }); },
  shoot(){ if(gate('sh', 60)) { noise(0.1, { vol: 0.18, freq: 2600, slide: 0.5, q: 2 }); } },
  boom(){ if(!gate('boom', 70)) return; noise(0.7, { vol: 0.55, freq: 2200, slide: 0.05, type: 'lowpass' }); thump(95, 0.6, 0.6); tone(48, 0.8, { type: 'sine', vol: 0.35, slide: 0.7 }); noise(0.15, { vol: 0.15, freq: 5000, type: 'highpass' }); },
  skill(){ noise(0.35, { vol: 0.24, freq: 350, slide: 8, q: 1.6 }); tone(392, 0.16, { type: 'triangle', vol: 0.16 }); tone(587, 0.24, { type: 'triangle', vol: 0.16, at: 0.06 }); tone(784, 0.3, { vol: 0.08, at: 0.1 }); thump(140, 0.18, 0.25, 0.04); },
  spawn(){ if(gate('sp', 90)) noise(0.4, { vol: 0.12, freq: 200, slide: 3, type: 'lowpass' }); },
  warn(){ if(gate('warn', 150)) tone(740, 0.12, { type: 'square', vol: 0.06 }); },
  bless(){ [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, { type: 'triangle', vol: 0.14, at: i * 0.07 })); },
  legend(){ [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.4, { type: 'triangle', vol: 0.15, at: i * 0.06 })); },
  clear(){ [392, 523, 659, 784].forEach((f, i) => tone(f, 0.3, { type: 'square', vol: 0.07, at: i * 0.09 })); },
  roar(){ thump(70, 1.2, 0.6); [110, 165, 208].forEach(f => tone(f, 1.3, { type: 'sawtooth', vol: 0.09, slide: 0.85, attack: 0.08 })); noise(1.1, { vol: 0.3, freq: 1500, slide: 0.12, type: 'lowpass' }); },
  click(){ tone(900, 0.04, { type: 'square', vol: 0.05 }); },
  ach(){ [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.3, { type: 'sine', vol: 0.12, at: i * 0.08 })); },
  lose(){ [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, { type: 'triangle', vol: 0.14, at: i * 0.16 })); },
  freeze(){ tone(1600, 0.2, { type: 'sine', vol: 0.08, slide: 0.6 }); },
  blizzard(){ noise(1.6, { vol: 0.32, freq: 500, slide: 3.5, q: 0.6 }); noise(1.4, { vol: 0.18, freq: 2600, slide: 0.6, q: 1.5, at: 0.2 }); tone(220, 1.2, { type: 'sine', vol: 0.05, slide: 1.4, attack: 0.3 }); },
  icewall(){ [1568, 2093, 2637].forEach((f, i) => tone(f, 0.5, { type: 'sine', vol: 0.09, at: i * 0.04 })); noise(0.25, { vol: 0.22, freq: 5200, q: 3, slide: 0.6 }); thump(180, 0.2, 0.2); },
  shatter(){ for(let i = 0; i < 6; i++) tone(1800 + Math.random() * 2200, 0.18, { type: 'triangle', vol: 0.06, at: i * 0.025 }); noise(0.35, { vol: 0.3, freq: 4200, q: 1.2, slide: 0.4 }); thump(120, 0.25, 0.35); },
  crystal(){ [880, 1109, 1319, 1760, 2217].forEach((f, i) => tone(f, 0.9, { type: 'sine', vol: 0.07, at: i * 0.06, attack: 0.02 })); tone(440, 1.0, { type: 'triangle', vol: 0.05, attack: 0.1 }); },
  dawn(){ [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.9, { type: 'sine', vol: 0.06, at: i * 0.12 })); noise(1.0, { vol: 0.05, freq: 5000, type: 'highpass', at: 0.1 }); },
  ember(){ noise(0.9, { vol: 0.18, freq: 2400, type: 'bandpass', q: 0.8, slide: 0.5 }); for(let i = 0; i < 6; i++) noise(0.04, { vol: 0.1, freq: 3000 + i * 400, q: 6, at: 0.1 + i * 0.11 }); tone(220, 0.6, { type: 'sawtooth', vol: 0.04, slide: 0.6 }); },
  flag(){ noise(0.35, { vol: 0.14, freq: 1200, type: 'bandpass', q: 1.2, slide: 1.4 }); [392, 523, 659].forEach((f, i) => tone(f, 0.35, { type: 'triangle', vol: 0.07, at: 0.08 + i * 0.07 })); thump(80, 0.3, 0.3); },
  rumble(){ noise(1.3, { vol: 0.35, freq: 90, type: 'lowpass', slide: 1.5 }); thump(55, 1.0, 0.35); for(let i = 0; i < 4; i++) noise(0.06, { vol: 0.12, freq: 1600, q: 4, at: 0.2 + i * 0.18 }); },
  rockfall(){ for(let i = 0; i < 3; i++){ thump(90 - i * 12, 0.4, 0.4, i * 0.09); noise(0.3, { vol: 0.3, freq: 900 - i * 200, type: 'lowpass', at: i * 0.09 }); } noise(0.5, { vol: 0.12, freq: 3000, type: 'highpass', at: 0.15 }); },
  bossIn(){ thump(48, 1.6, 0.7); [73.4, 110, 146.8].forEach((f, i) => tone(f, 1.8, { type: 'sawtooth', vol: 0.08, attack: 0.25 + i * 0.05 })); [220, 277, 330].forEach((f, i) => tone(f, 1.2, { type: 'square', vol: 0.03, at: 0.45 + i * 0.12, attack: 0.08 })); noise(1.4, { vol: 0.2, freq: 300, slide: 0.3, type: 'lowpass' }); },
  beam(){ tone(220, 1.2, { type: 'sawtooth', vol: 0.05, attack: 0.05, slide: 2 }); [660, 880, 1320].forEach((f, i) => tone(f, 0.8, { type: 'sine', vol: 0.06, at: 0.05 + i * 0.07 })); noise(0.9, { vol: 0.16, freq: 2400, slide: 0.5, q: 0.7 }); thump(70, 0.5, 0.3, 0.05); },
  horn(){ [146.8, 147.6].forEach(f => tone(f, 1.4, { type: 'sawtooth', vol: 0.06, attack: 0.2 })); tone(220, 1.1, { type: 'triangle', vol: 0.05, at: 0.25, attack: 0.2 }); },
  splash(){ noise(0.7, { vol: 0.32, freq: 1200, slide: 0.4, q: 0.6 }); thump(60, 0.5, 0.4); for(let i = 0; i < 5; i++) tone(900 + Math.random() * 900, 0.08, { type: 'sine', vol: 0.04, at: 0.15 + i * 0.07 }); },
  tick(){ for(let i = 0; i < 4; i++) tone(i % 2 ? 1760 : 1320, 0.04, { type: 'square', vol: 0.05, at: i * 0.16 }); },
  flip(){ noise(0.9, { vol: 0.22, freq: 1800, slide: 0.35, q: 0.8 }); [880, 660, 440].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.08, at: 0.1 + i * 0.09 })); tone(1320, 0.5, { type: 'sine', vol: 0.06, at: 0.4, slide: 1.5 }); },
  chain(){ for(let i = 0; i < 7; i++){ tone(1800 + (i % 3) * 400, 0.05, { type: 'square', vol: 0.035, at: i * 0.07 }); noise(0.04, { vol: 0.08, freq: 4000, q: 3, at: i * 0.07 }); } thump(80, 0.4, 0.3, 0.5); },
  mirror(){ [1568, 2093, 2637, 3136].forEach((f, i) => tone(f, 0.5, { type: 'sine', vol: 0.05, at: i * 0.06, slide: 0.98 })); noise(0.5, { vol: 0.08, freq: 6000, type: 'highpass', at: 0.05 }); tone(523, 0.9, { type: 'triangle', vol: 0.05, at: 0.1, attack: 0.1 }); },
  reflect(){ tone(2400, 0.15, { type: 'square', vol: 0.05, slide: 0.5 }); noise(0.15, { vol: 0.12, freq: 5000, q: 2 }); tone(1200, 0.25, { type: 'sine', vol: 0.06, at: 0.08, slide: 1.6 }); },
  wind(){ noise(1.5, { vol: 0.28, freq: 700, slide: 2.2, q: 0.5 }); noise(1.2, { vol: 0.12, freq: 1800, slide: 0.5, q: 2, at: 0.25 }); tone(330, 0.9, { type: 'sine', vol: 0.04, slide: 1.3, attack: 0.25 }); },
  fall(){ tone(880, 0.55, { type: 'triangle', vol: 0.09, slide: 0.25 }); noise(0.5, { vol: 0.14, freq: 1400, slide: 0.3, q: 1.2 }); thump(70, 0.5, 0.35, 0.45); },
  cloud(){ [1047, 1319, 1568].forEach((f, i) => tone(f, 0.35, { type: 'sine', vol: 0.05, at: i * 0.06, slide: 0.92 })); noise(0.7, { vol: 0.1, freq: 900, slide: 0.6, q: 0.6 }); },
  dream(){ [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.5, { type: 'sine', vol: 0.06, at: i * 0.09 })); noise(0.6, { vol: 0.05, freq: 5000, q: 0.5, at: 0.05 }); },
  splash(){ noise(0.4, { vol: 0.12, freq: 900, type: 'lowpass', slide: 0.5 }); [523, 659, 784].forEach((f, i) => tone(f, 0.18, { type: 'sine', vol: 0.05, at: 0.05 + i * 0.05 })); },
  fruit(){ [784, 659, 523].forEach((f, i) => tone(f, 0.12, { type: 'sine', vol: 0.06, at: i * 0.06 })); noise(0.15, { vol: 0.1, freq: 300, type: 'lowpass', at: 0.2 }); },
  bloom(){ [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.3, { type: 'sine', vol: 0.04, at: i * 0.07 })); },
  anvil(){ [1568, 2350, 3136].forEach((f, i) => tone(f, 0.25 - i * 0.05, { type: 'triangle', vol: 0.05 - i * 0.01, at: i * 0.005 })); noise(0.08, { vol: 0.1, freq: 3000, type: 'highpass' }); },
  rustle(){ noise(0.5, { vol: 0.08, freq: 1800, type: 'bandpass', slide: 0.6 }); },
  prism(){ [523, 587, 659, 698, 784, 880, 988].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.04, at: i * 0.05 })); },
  thread(){ [1320, 1760, 2093].forEach((f, i) => tone(f, 0.25, { type: 'triangle', vol: 0.05, at: i * 0.04 })); noise(0.35, { vol: 0.09, freq: 3200, q: 2, at: 0.02 }); },
  anchor(){ tone(330, 0.3, { type: 'square', vol: 0.05 }); tone(660, 0.4, { type: 'sine', vol: 0.05, at: 0.06 }); noise(0.2, { vol: 0.06, freq: 800 }); },
  wave(){ noise(0.9, { vol: 0.18, freq: 600, type: 'lowpass', slide: 2 }); noise(0.6, { vol: 0.08, freq: 2400, at: 0.3 }); },
  gear(){ for(let i = 0; i < 4; i++){ noise(0.05, { vol: 0.16, freq: 2600 - i * 200, q: 3, at: i * 0.11 }); tone(380 - i * 30, 0.06, { type: 'square', vol: 0.04, at: i * 0.11 }); } thump(110, 0.25, 0.25, 0.42); },
  tick(){ noise(0.04, { vol: 0.12, freq: 3200, q: 4 }); tone(1200, 0.04, { type: 'square', vol: 0.03, at: 0.25 }); noise(0.04, { vol: 0.1, freq: 2600, q: 4, at: 0.25 }); },
  spray(){ noise(0.5, { vol: 0.06, freq: 2400, q: 0.8, slide: -0.3 }); tone(880, 0.25, { type: 'sine', vol: 0.025, at: 0.05 }); },
  upstream(){ noise(1.0, { vol: 0.08, freq: 600, type: 'lowpass', slide: 1.5 }); tone(196, 0.8, { type: 'triangle', vol: 0.04 }); tone(392, 0.8, { type: 'sine', vol: 0.03, at: 0.2 }); },
  breath(){ noise(1.2, { vol: 0.05, freq: 300, type: 'lowpass', slide: 0.6 }); tone(98, 1.0, { type: 'sine', vol: 0.035 }); },
  palm(){ noise(0.6, { vol: 0.07, freq: 200, type: 'lowpass', slide: -0.5 }); tone(73, 0.9, { type: 'triangle', vol: 0.05 }); tone(110, 0.6, { type: 'sine', vol: 0.03, at: 0.15 }); },
  wind(){ for(let i = 0; i < 4; i++) tone(1400 + i * 120, 0.05, { type: 'square', vol: 0.012, at: i * 0.06 }); },
  orgel(){ [1047, 1319, 1568, 2093, 1568, 1319].forEach((f, i) => tone(f, 0.5, { type: 'sine', vol: 0.03, at: i * 0.11 })); },
  discord(){ tone(466, 0.6, { type: 'triangle', vol: 0.04 }); tone(494, 0.6, { type: 'triangle', vol: 0.04, at: 0.05 }); tone(523, 0.5, { type: 'sawtooth', vol: 0.02, at: 0.1 }); },
  boing(){ tone(220, 0.35, { type: 'sine', vol: 0.05, slide: 2.2 }); tone(330, 0.25, { type: 'triangle', vol: 0.02, at: 0.05, slide: 1.8 }); },
  tent(){ noise(0.8, { vol: 0.06, freq: 500, type: 'lowpass', slide: -0.4 }); [523, 659, 784].forEach((f, i) => tone(f, 0.3, { type: 'square', vol: 0.015, at: i * 0.08 })); },
  rain(){ noise(1.2, { vol: 0.05, freq: 2400, type: 'highpass', slide: -0.2 }); noise(0.9, { vol: 0.03, freq: 700, type: 'bandpass', at: 0.1 }); },
  swing(){ noise(0.7, { vol: 0.05, freq: 900, type: 'bandpass', slide: 0.6 }); tone(180, 0.5, { type: 'triangle', vol: 0.03, slide: 0.6 }); },
  belt(){ for(let i = 0; i < 4; i++) noise(0.07, { vol: 0.04, freq: 700 + (i % 2) * 300, q: 2, at: i * 0.09 }); tone(330, 0.2, { type: 'triangle', vol: 0.03 }); },
  stampede(){ tone(220, 0.5, { type: 'sawtooth', vol: 0.04 }); tone(330, 0.6, { type: 'square', vol: 0.025, at: 0.1 }); for(let i = 0; i < 6; i++) noise(0.08, { vol: 0.05, freq: 500, q: 1.5, at: i * 0.08 }); },
  coral(){ tone(660, 0.3, { type: 'sine', vol: 0.04 }); tone(990, 0.4, { type: 'sine', vol: 0.03, at: 0.08 }); noise(0.3, { vol: 0.025, freq: 900, type: 'lowpass' }); },
  trench(){ tone(110, 0.9, { type: 'sawtooth', vol: 0.05 }); noise(0.9, { vol: 0.07, freq: 400, type: 'lowpass', slide: 0.5 }); },
  dial(){ for(let i = 0; i < 3; i++) tone(880 - i * 110, 0.18, { type: 'triangle', vol: 0.035, at: i * 0.09 }); noise(0.15, { vol: 0.02, freq: 3000, q: 2 }); },
  noon(){ tone(523, 0.8, { type: 'sine', vol: 0.05 }); tone(784, 0.8, { type: 'sine', vol: 0.04, at: 0.12 }); tone(1046, 1.0, { type: 'triangle', vol: 0.035, at: 0.24 }); },
  flies(){ for(let i = 0; i < 5; i++) tone(1400 + i * 180, 0.12, { type: 'sine', vol: 0.025, at: i * 0.05 }); },
  sting(){ tone(1760, 0.15, { type: 'square', vol: 0.03 }); noise(0.2, { vol: 0.05, freq: 3500, q: 3 }); },
  lake(){ tone(988, 0.35, { type: 'sine', vol: 0.04 }); tone(1319, 0.5, { type: 'triangle', vol: 0.03, at: 0.1 }); noise(0.25, { vol: 0.03, freq: 2500, q: 1.5 }); },
  lakestrike(){ for(const [i, f] of [1319, 988, 659, 494].entries()) tone(f, 0.6, { type: 'triangle', vol: 0.045, at: i * 0.07 }); noise(0.8, { vol: 0.06, freq: 1400, type: 'lowpass', slide: 0.4 }); },
  lamp(){ tone(784, 0.3, { type: 'sine', vol: 0.05 }); tone(1175, 0.4, { type: 'sine', vol: 0.035, at: 0.08 }); noise(0.1, { vol: 0.04, freq: 4000, q: 2 }); },
  dreamtide(){ for(const [i, f] of [523, 659, 784, 659, 523].entries()) tone(f, 0.9, { type: 'sine', vol: 0.045, at: i * 0.16 }); noise(1.2, { vol: 0.05, freq: 900, type: 'lowpass', slide: 0.6 }); },
  meteor(){ noise(0.9, { vol: 0.14, freq: 4000, slide: 0.15, q: 0.7 }); tone(1500, 0.6, { type: 'sine', vol: 0.03, slide: 0.3 }); thump(70, 0.5, 0.35, 0.75); noise(0.5, { vol: 0.18, freq: 700, type: 'lowpass', at: 0.75 }); },
  scope(){ tone(660, 0.12, { type: 'triangle', vol: 0.05 }); tone(990, 0.18, { type: 'triangle', vol: 0.04, at: 0.1 }); noise(0.08, { vol: 0.06, freq: 3000, q: 3, at: 0.05 }); },
  crack(){ noise(0.08, { vol: 0.22, freq: 3200, q: 2 }); noise(0.15, { vol: 0.12, freq: 1600, q: 1.5, at: 0.06 }); tone(220, 0.12, { type: 'square', vol: 0.03, at: 0.02 }); },
  plunge(){ noise(0.3, { vol: 0.25, freq: 2400, slide: 0.3, q: 0.8 }); thump(90, 0.4, 0.3, 0.12); noise(0.6, { vol: 0.1, freq: 800, type: 'lowpass', at: 0.2 }); },
  aurora(){ for(const [i, f] of [392, 494, 587, 740, 880].entries()){ tone(f, 1.2, { type: 'sine', vol: 0.04, at: i * 0.12 }); tone(f * 2, 0.9, { type: 'triangle', vol: 0.015, at: 0.1 + i * 0.12 }); } noise(1.0, { vol: 0.03, freq: 5000, slide: 0.5, q: 0.5 }); },
  glare(){ tone(1760, 0.5, { type: 'sine', vol: 0.05 }); tone(2640, 0.6, { type: 'sine', vol: 0.035, at: 0.05 }); tone(3520, 0.5, { type: 'triangle', vol: 0.02, at: 0.12 }); noise(0.3, { vol: 0.04, freq: 6000, slide: 0.8, q: 0.6 }); },
  firework(){ noise(0.25, { vol: 0.08, freq: 1800, slide: 2.2, q: 0.6 }); noise(0.5, { vol: 0.12, freq: 900, slide: 0.4, q: 0.5, at: 0.28 }); tone(1320, 0.3, { type: 'triangle', vol: 0.05, at: 0.3 }); tone(1760, 0.35, { type: 'sine', vol: 0.04, at: 0.38 }); },
  echo(){ tone(880, 0.25, { type: 'sine', vol: 0.06 }); tone(880, 0.25, { type: 'sine', vol: 0.035, at: 0.14 }); tone(880, 0.25, { type: 'sine', vol: 0.018, at: 0.28 }); },
  song(){ for(const [i, f] of [523, 659, 784, 1047].entries()){ tone(f, 0.7, { type: 'triangle', vol: 0.06, at: i * 0.07 }); tone(f, 0.6, { type: 'sine', vol: 0.025, at: 0.35 + i * 0.07 }); } noise(0.4, { vol: 0.05, freq: 3000, slide: 0.6, q: 0.8 }); },
  harvest(){ noise(0.35, { vol: 0.12, freq: 2600, slide: 0.5, q: 0.7 }); tone(660, 0.25, { type: 'triangle', vol: 0.07 }); tone(880, 0.3, { type: 'triangle', vol: 0.06, at: 0.08 }); tone(1320, 0.4, { type: 'sine', vol: 0.05, at: 0.16 }); },
  toll(){ tone(392, 1.6, { type: 'sine', vol: 0.1 }); tone(196, 2.0, { type: 'sine', vol: 0.08 }); tone(588, 1.2, { type: 'triangle', vol: 0.04, at: 0.02 }); },
  spout(){ noise(0.7, { vol: 0.18, freq: 1800, slide: 0.4, q: 0.5 }); tone(130, 0.6, { type: 'sine', vol: 0.08 }); tone(98, 0.8, { type: 'sine', vol: 0.06, at: 0.1 }); },
  whistle(){ tone(880, 0.5, { type: 'square', vol: 0.05 }); tone(1108, 0.5, { type: 'square', vol: 0.04 }); tone(880, 0.35, { type: 'square', vol: 0.05, at: 0.6 }); tone(1108, 0.35, { type: 'square', vol: 0.04, at: 0.6 }); },
  train(){ for(let i = 0; i < 6; i++) noise(0.12, { vol: 0.14, freq: 500, q: 0.8, at: i * 0.16 }); noise(1.0, { vol: 0.08, freq: 300, slide: 0.5, q: 0.5 }); tone(740, 0.4, { type: 'square', vol: 0.04 }); },
  gust(){ noise(0.5, { vol: 0.16, freq: 900, slide: 2.4, q: 0.6 }); noise(0.3, { vol: 0.08, freq: 2600, slide: 0.6, q: 0.8, at: 0.15 }); },
  page(){ noise(0.18, { vol: 0.12, freq: 3000, slide: 0.5, q: 0.7 }); tone(660, 0.12, { type: 'triangle', vol: 0.07, at: 0.05 }); },
  zap(){ if(gate('zap', 60)) noise(0.12, { vol: 0.2, freq: 4000, q: 0.5 }); },
};

// 배경 음악: 섬마다 다른 코드 진행과 빠르기. 0~4 섬, 5 캠프, 6 보스
const SONGS = [
  // 0 편성 화면: 느긋한 행진  1 전투: 단조 행진  2 보스  3 승리 후
  { bpm: 88, root: 57, prog: [[0, 3, 7], [5, 8, 12], [3, 7, 10], [7, 10, 14]], scale: [0, 2, 3, 7, 8], lead: 'triangle' },
  { bpm: 100, root: 55, prog: [[0, 3, 7], [8, 12, 15], [3, 7, 10], [7, 11, 14]], scale: [0, 2, 3, 5, 7, 10], lead: 'triangle' },
  { bpm: 124, root: 53, prog: [[0, 3, 7], [0, 3, 7], [8, 12, 15], [7, 11, 14]], scale: [0, 3, 5, 6, 7, 10], lead: 'sawtooth' },
  { bpm: 92, root: 60, prog: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], scale: [0, 2, 4, 7, 9], lead: 'sine' },
];
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let melody = [];
export function playMusic(i){
  if(!ac || i === musicIdx) return; musicIdx = i; step = 0; nextBeat = ac.currentTime + 0.1;
  seed = 7 + i * 31; const s = SONGS[i];
  melody = Array.from({ length: 32 }, (_, k) => (rnd() < (k % 4 === 0 ? 0.85 : 0.45)) ? s.scale[Math.floor(rnd() * s.scale.length)] + (rnd() < 0.3 ? 12 : 0) : null);
  if(!musicTimer) musicTimer = setInterval(tick, 50);
}
export function stopMusic(){ musicIdx = -1; }
function tick(){
  if(!ac || musicIdx < 0) return;
  const s = SONGS[musicIdx], spb = 60 / s.bpm / 2; // 8분음표
  while(nextBeat < ac.currentTime + 0.2){
    const bar = Math.floor(step / 8) % 4, chord = s.prog[bar], b = step % 8, at = nextBeat - ac.currentTime;
    if(b === 0 || b === 4) tone(mtof(s.root - 24 + chord[0]), spb * 3.6, { type: 'triangle', vol: 0.22, at, bus: musBus });
    if(b % 2 === 0) chord.forEach(n => tone(mtof(s.root + n), spb * 1.4, { type: 'sine', vol: 0.045, at, bus: musBus }));
    const m = melody[step % 32]; if(m !== null) tone(mtof(s.root + 12 + m), spb * 1.8, { type: s.lead, vol: s.lead === 'sawtooth' || s.lead === 'square' ? 0.035 : 0.07, at, bus: musBus });
    if(b === 0 || b === 4) noise(0.12, { vol: 0.16, freq: 120, type: 'lowpass', at, bus: musBus });
    if(b === 2 || b === 6) noise(0.08, { vol: 0.07, freq: 2000, at, bus: musBus });
    if(musicIdx === 2) noise(0.03, { vol: 0.04, freq: 7000, type: 'highpass', at, bus: musBus });
    nextBeat += spb; step++;
  }
}
