// node games/metronome-runner/tools/bake.js → /tmp/mrbake/*.png + meta.json
// 다음: python3 games/workshop-quest/tools/pack.py /tmp/mrbake games/metronome-runner/art
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..'), OUTD = '/tmp/mrbake', ELEV = 10;
const TYPES = {'.html':'text/html', '.js':'text/javascript', '.glb':'model/gltf-binary'};
(async () => {
  const b = await chromium.launch({args:['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist']}); const ctx = await b.newContext();
  await ctx.route('http://local.test/**', r => { const p = path.join(ROOT, decodeURIComponent(new URL(r.request().url()).pathname)); if(!fs.existsSync(p)) return r.fulfill({status:404}); r.fulfill({body:fs.readFileSync(p), contentType:TYPES[path.extname(p)] || 'application/octet-stream'}); });
  const pg = await ctx.newPage(); pg.on('pageerror', e => console.log('[err]', e.message));
  await pg.goto('http://local.test/games/metronome-runner/tools/bake.html'); await pg.waitForFunction('window.ready', null, {timeout:30000});
  const out = await pg.evaluate(() => window.bake());
  fs.mkdirSync(OUTD, {recursive:true}); const meta = {};
  for(const n in out){ const o = out[n]; fs.writeFileSync(path.join(OUTD, n + '.png'), Buffer.from(o.d.split(',')[1], 'base64')); meta[n] = {ppu:o.size / (2 * o.span), gx:o.size / 2, gy:o.size / 2 + o.cy * Math.cos(ELEV * Math.PI / 180) / o.span * o.size / 2}; }
  fs.writeFileSync(path.join(OUTD, 'meta.json'), JSON.stringify(meta)); console.log(Object.keys(meta).length, 'frames');
  await b.close();
})();
