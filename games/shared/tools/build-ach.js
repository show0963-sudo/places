// 게임마다 game.js 안의 ACH 목록(이름·설명)을 모아 shared/ach-list.js로 만들어요. 허브가 업적 이름을 보여 줄 때 써요.
// 다시 만들기: node games/shared/tools/build-ach.js
const fs = require('fs'), path = require('path');
const G = path.join(__dirname, '..', '..');
const SRC = {
  'starshard.save.v1': 'starshard-squad/js/data.js',
  'inkgarden.v2': 'week01-ink-garden/game.js',
  'onestroke.v1': 'one-stroke-tidy/game.js',
  'workshop.v1': 'workshop-quest/game.js',
  'metrorun.v1': 'metronome-runner/game.js',
  'stringecho.v1': 'string-echo/game.js',
  'ignition.v1': 'ignition-orbit/data.js',
};
const out = {};
for(const [key, f] of Object.entries(SRC)){
  const s = fs.readFileSync(path.join(G, f), 'utf8');
  const a = s.indexOf('const ACH = ['); if(a < 0) throw new Error('ACH 없음: ' + f);
  let i = s.indexOf('[', a), depth = 0, e = i;
  for(; e < s.length; e++){ if(s[e] === '[') depth++; else if(s[e] === ']' && --depth === 0) break; }
  const body = s.slice(i, e + 1), list = [];
  const re = /\{\s*id:\s*'([^']+)'\s*,\s*name:\s*'([^']*)'\s*,\s*desc:\s*'([^']*)'/g; let m;
  while((m = re.exec(body))) list.push([m[1], m[2], m[3]]);
  out[key] = list; console.log(f, list.length);
}
fs.writeFileSync(path.join(G, 'shared', 'ach-list.js'), '// 자동 생성: node games/shared/tools/build-ach.js (게임 업적을 고치면 다시 만들어요)\nwindow.GAME_ACH = ' + JSON.stringify(out) + ';\n');
