import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const html = readFileSync(new URL('../warworld-v26.2-index.html', import.meta.url), 'utf8');
const mainHead = html.slice(0, html.indexOf('</head>') + 7);

const checks = [
  ['mobile viewport allows browser zoom', /<meta name="viewport" content="[^"]*viewport-fit=cover[^"]*">/.test(mainHead) && !/maximum-scale\s*=|user-scalable\s*=\s*no/i.test(mainHead)],
  ['page description exists', /<meta name="description" content="[^"]+">/.test(html)],
  ['keyboard focus indicator exists', /:focus-visible\s*\{[^}]*outline:/s.test(html)],
  ['reduced-motion preference is respected', /prefers-reduced-motion:\s*reduce/.test(html)],
  ['main WebGL renderer caps touch DPR', /ren\.setPixelRatio\(Math\.min\(devicePixelRatio\|\|1,\('ontouchstart' in window\)\?1\.1:1\.5\)\)/.test(html)],
  ['mobile shadows are disabled initially', /ren\.shadowMap\.enabled=!\('ontouchstart' in window\)/.test(html)],
  ['quality changes keep the mobile DPR cap', /function quality\(v\)[\s\S]{0,500}ontouchstart' in window/.test(html)],
  ['map state exists before early quality callbacks', html.indexOf('var MAPS=[];let mapI=0;') < html.indexOf('function quality(v)')],
  ['quality callback tolerates maps before map definitions load', /gm\.visible=!low&&!!\(MAPS\[mapI\]&&MAPS\[mapI\]\.gr\)/.test(html)],
  ['avatar preview keeps the mobile DPR cap', /avRenderer\.setPixelRatio\(Math\.min\(devicePixelRatio\|\|1,\('ontouchstart' in window\)\?1\.1:1\.5\)\)/.test(html)],
  ['core Three.js game engine remains present', /new T\.WebGLRenderer/.test(html) && /function quality\(v\)/.test(html)],
  ['Supabase integration remains present', /supabase-js@2/.test(html)],
  ['existing game modes UI remains present', /id="modes"/.test(html)],
];

let failed = 0;
for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
  if (!passed) failed++;
}
assert.equal(failed, 0, `${failed} Warworld mobile optimization check(s) failed`);
