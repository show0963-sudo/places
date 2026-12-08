// node games/workshop-quest/tools/bake.js  → games/workshop-quest/art/*.png + art.json
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..'), OUT = path.resolve(__dirname, '../art');
const TYPES = {'.html':'text/html', '.js':'text/javascript', '.glb':'model/gltf-binary', '.png':'image/png'};
(async () => {
  const b = await chromium.launch({args:['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist']}); const ctx = await b.newContext();
  await ctx.route('http://local.test/**', r => { const p = path.join(ROOT, decodeURIComponent(new URL(r.request().url()).pathname)); if(!fs.existsSync(p)) return r.fulfill({status:404}); r.fulfill({body:fs.readFileSync(p), contentType:TYPES[path.extname(p)] || 'application/octet-stream'}); });
  const pg = await ctx.newPage(); pg.on('console', m => console.log('[page]', m.text())); pg.on('pageerror', e => console.log('[err]', e.message));
  await pg.goto('http://local.test/games/workshop-quest/tools/bake.html'); await pg.waitForFunction('window.ready', null, {timeout:30000});
  const out = await pg.evaluate(() => window.bake());
  const meta = {}; const save = (n, o) => { fs.writeFileSync(path.join('/tmp/wqbake', n + '.png'), Buffer.from(o.d.split(',')[1], 'base64')); meta[n] = {ppu:o.size / (2 * o.span), gx:o.size / 2, gy:o.size / 2 + o.cy * Math.cos(50 * Math.PI / 180) / o.span * o.size / 2}; };
  fs.mkdirSync('/tmp/wqbake', {recursive:true});
  for(const g of ['foes', 'hero', 'props']) for(const k in out[g]){ const v = out[g][k]; if(!v) continue; (Array.isArray(v) ? v : [v]).forEach((d, i) => save(`${g}_${k}_${i}`, d)); }
  fs.writeFileSync('/tmp/wqbake/meta.json', JSON.stringify(meta));
  console.log('props missing:', Object.keys(out.props).filter(k => !out.props[k]));
  fs.writeFileSync('/tmp/propnames.txt', out.propNames.join('\n'));
  await b.close();
})();
// 다음: python3 games/workshop-quest/tools/pack.py  (칸들을 한 장 atlas.webp + art.json으로 묶어요)
