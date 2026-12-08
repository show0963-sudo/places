// node games/one-stroke-tidy/tools/bake.js && python3 games/workshop-quest/tools/pack.py /tmp/osbake games/one-stroke-tidy/art
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..'), T = {'.html':'text/html', '.js':'text/javascript', '.glb':'model/gltf-binary'};
(async () => {
  const b = await chromium.launch({args:['--use-gl=angle', '--ignore-gpu-blocklist']}); const ctx = await b.newContext();
  await ctx.route('http://local.test/**', r => { const p = path.join(ROOT, decodeURIComponent(new URL(r.request().url()).pathname)); if(!fs.existsSync(p)) return r.fulfill({status:404}); r.fulfill({body:fs.readFileSync(p), contentType:T[path.extname(p)] || 'application/octet-stream'}); });
  const pg = await ctx.newPage(); pg.on('pageerror', e => console.log('[err]', e.message));
  await pg.goto('http://local.test/games/one-stroke-tidy/tools/bake.html'); await pg.waitForFunction('window.ready', null, {timeout:30000});
  const out = await pg.evaluate(() => window.bake()); const D = '/tmp/osbake'; fs.mkdirSync(D, {recursive:true}); const meta = {};
  for(const k in out.items){ const o = out.items[k], n = 'item_' + k; fs.writeFileSync(path.join(D, n + '.png'), Buffer.from(o.d.split(',')[1], 'base64')); meta[n] = {ppu:o.size / (2 * o.span), gx:o.size / 2, gy:o.size / 2 + o.cy * Math.cos(58 * Math.PI / 180) / o.span * o.size / 2}; }
  fs.writeFileSync(path.join(D, 'meta.json'), JSON.stringify(meta)); await b.close();
})();
