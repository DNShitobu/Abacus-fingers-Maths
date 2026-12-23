// Renders the 10 hand poses (0-9) in 6 skin tones to PNG, then run convert.py to make WebP sprites.
// Usage: node render.js <outDir>   (needs playwright with chromium; software WebGL is fine)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const out = path.resolve(process.argv[2] || './out');
const TONES = [
  ['honey',    [0.74,0.50,0.35], 1.00],
  ['caramel',  [0.62,0.40,0.27], 1.00],
  ['chestnut', [0.50,0.31,0.20], 1.04],
  ['cocoa',    [0.40,0.235,0.16], 1.06],
  ['espresso', [0.31,0.18,0.125], 1.09],
  ['ebony',    [0.25,0.145,0.105], 1.12],
];
const PALM = [0.85,0.62,0.50];
const FINGER_REST = [1.0,1.0,0.97,0.94]; // how tightly each folded finger curls
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--use-gl=angle'] });
  const p = await b.newPage({ viewport: { width: 700, height: 900 } });
  await p.goto('file://' + path.join(__dirname, 'hand.html') + '?w=1120&h=1440');
  for (const [name, skin, expo] of TONES) {
    fs.mkdirSync(path.join(out, name), { recursive: true });
    const palm = skin.map((v, i) => v + (PALM[i] - v) * 0.2);
    for (let v = 0; v <= 9; v++) {
      const up = v >= 5 ? v - 5 : v, thumb = v >= 5 ? 1 : 0;      // thumb out = 5, each finger = 1
      const curl = [0,1,2,3].map(i => (i < up ? 0.0 : FINGER_REST[i]));
      const url = await p.evaluate(([c,t,s,pl,e]) => draw(c,t,s,2,pl,e), [curl, thumb, skin, palm, expo]);
      fs.writeFileSync(path.join(out, name, v + '.png'), Buffer.from(url.split(',')[1], 'base64'));
    }
    console.log('done', name);
  }
  await b.close();
})();
