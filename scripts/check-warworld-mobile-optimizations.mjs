import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const html = readFileSync(new URL('../warworld-v26.2-index.html', import.meta.url), 'utf8');
const mainHead = html.slice(0, html.indexOf('</head>') + 7);
const realWorldStart = html.indexOf('<script id="ds-real-world-integration">');
const realWorldClose = realWorldStart >= 0 ? html.indexOf('</script>', realWorldStart) + 9 : -1;
const movementPadPosition = html.indexOf('<div id="wwMovePad"');
const movementPadScriptPosition = html.indexOf('<script id="warworld-mobile-movement-pad">');
const movementSetterPosition = html.indexOf('window.__wwSetMove=(x,y)=>');
const embeddedLiteral = html.match(/const mapDocument=("(?:\\.|[^"\\])*");\s*let mapLoaded=/);
let embeddedMap = '';
let embeddedScriptsSyntaxOk = false;
if (embeddedLiteral) {
  try {
    embeddedMap = JSON.parse(embeddedLiteral[1]);
    const embeddedScripts = [...embeddedMap.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
    embeddedScriptsSyntaxOk = embeddedScripts.length > 0 && embeddedScripts.every((match) => {
      if (/\bsrc\s*=/.test(match[1]) || /\btype\s*=\s*["'](?:application\/json|application\/ld\+json|importmap)["']/.test(match[1])) return true;
      try { new Function(match[2]); return true; } catch { return false; }
    });
  } catch {
    embeddedMap = '';
  }
}

const adminOps = readFileSync(new URL('../admin-site/ops.html', import.meta.url), 'utf8');
const aiApi = readFileSync(new URL('../warworld-ai-api/server.js', import.meta.url), 'utf8');

const checks = [
  ['mobile viewport allows browser zoom', /<meta name="viewport" content="[^"]*viewport-fit=cover[^"]*">/.test(mainHead) && !/maximum-scale\s*=|user-scalable\s*=\s*no/i.test(mainHead)],
  ['page description exists', /<meta name="description" content="[^"]+">/.test(html)],
  ['keyboard focus indicator exists', /:focus-visible\s*\{[^}]*outline:/s.test(html)],
  ['reduced-motion preference is respected', /prefers-reduced-motion:\s*reduce/.test(html)],
  ['main WebGL renderer caps touch DPR', /ren\.setPixelRatio\(Math\.min\(devicePixelRatio\|\|1,wwMobile\?1:1\.5\)\)/.test(html)],
  ['mobile shadows are disabled initially', /ren\.shadowMap\.enabled=!wwMobile/.test(html)],
  ['quality changes keep the mobile DPR cap', /function quality\(v\)[\s\S]{0,500}wwMobile\?1:1\.5/.test(html)],
  ['map state exists before early quality callbacks', html.indexOf('var MAPS=[];let mapI=0;') < html.indexOf('function quality(v)')],
  ['instanced grass and flowers follow the selected biome and low-quality setting', html.includes('function syncVegetationVisibility(){const currentMap=MAPS[mapI];const visible=!!(currentMap&&currentMap.gr)&&!lowQ;for(const mesh of grassPatches)mesh.visible=visible;flowerStem.visible=visible;flowerPetals.visible=visible}')],
  ['quality and map changes refresh instanced vegetation', html.includes('lowQ=low;syncVegetationVisibility()') && html.includes('scene.fog.color.set(night?0x0a1020:m.fog);syncVegetationVisibility()')],
  ['city map hides instanced grass and flowers', html.includes('mapI=3;gr.material=cityMat;scene.fog.color.set(night?0x0a1020:0x777b7e);syncVegetationVisibility();layers.forEach')],
  ['vegetation is refreshed after all map slots are registered', html.lastIndexOf('syncVegetationVisibility();') > html.indexOf('MAPS.push({g:dsCreativeMat')],
  ['avatar preview keeps the mobile DPR cap', /avRenderer\.setPixelRatio\(Math\.min\(devicePixelRatio\|\|1,\('ontouchstart' in window\)\?1\.1:1\.5\)\)/.test(html)],
  ['mobile avatar and menu rendering use separate frame budgets', /frameLimit=wwMobile\?\(playing\?1000\/30:\(av&&av\.style\.display==='flex'\?1000\/24:1000\/12\)\):0/.test(html)],
  ['instanced grass cards use mobile-aware density', /grassCount=wwMobile\?1800:5200/.test(html) && /new T\.InstancedMesh\(bladeGeo,grassMat,patchCapacity\)/.test(html)],
  ['grass cards draw varied curved blades', /blades=5\+Math\.floor\(R\(\)\*7\)/.test(html) && /grassCtx\.quadraticCurveTo/.test(html)],
  ['grass shader animates on two wind axes', /transformed\.x\+=sin\(wwWindPhase/.test(html) && /transformed\.z\+=cos\(wwWindPhase/.test(html)],
  ['grass is split into four frustum-culled sectors', /grassPatches=\[\],patchCapacity=Math\.ceil\(grassCount\/4\*1\.25\)/.test(html) && /mesh\.frustumCulled=true/.test(html)],
  ['wildflowers use instanced meshes', /wildflowerCount=wwMobile\?64:210/.test(html) && /new T\.InstancedMesh\(new T\.SphereGeometry\(\.026/.test(html)],
  ['3D render loop skips hidden tabs', /function loop\(t\)\{requestAnimationFrame\(loop\);[\s\S]{0,100}if\(document\.hidden\)\{last=t;lastFrame=t;return\}/.test(html)],
  ['main menu is a named main landmark', /id="menu" role="main" aria-label="Menu principal de WARWORLD"/.test(html)],
  ['game modes are an accessible named group', /id="modes" role="group" aria-label="Choisir un mode de jeu"/.test(html)],
  ['WebGL canvas has an accessible description', /ren\.domElement\.setAttribute\('aria-label','Scène de jeu 3D de WARWORLD'\)/.test(html)],
  ['core Three.js game engine remains present', /new T\.WebGLRenderer/.test(html) && /function quality\(v\)/.test(html)],
  ['Supabase integration remains present', /supabase-js@2/.test(html)],
  ['existing game modes UI remains present', /id="modes"/.test(html)],
  ['mobile movement pad is in the main game page, not the Real World iframe', realWorldClose > 0 && movementPadPosition > realWorldClose && movementPadPosition < html.lastIndexOf('</body>') && !embeddedMap.includes('wwMovePad')],
  ['mobile movement pad uses window-capture Android Touch Events and mouse/stylus Pointer Events', movementSetterPosition >= 0 && movementSetterPosition < movementPadScriptPosition && html.includes("window.addEventListener('touchstart'") && html.includes("window.addEventListener('touchmove'") && html.includes("window.addEventListener('touchend'") && html.includes('e.stopImmediatePropagation()') && html.includes("pad.addEventListener('pointerdown'") && html.includes("e.pointerType==='touch'")],
  ['mobile joystick vector reaches the player movement engine directly', /mobileMove=\{x:0,y:0\}/.test(html) && /mobileMove\.x=Math\.max\(-1,Math\.min\(1,Number\(x\)\|\|0\)\)/.test(html) && /-joy\.y-mobileMove\.y/.test(html) && /\+joy\.x\+mobileMove\.x/.test(html)],
  ['legacy touch joystick sends one movement vector without double-applying axes', /window\.__wwSetMove\(dx\/m,dy\/m\)/.test(html) && !/joy\.x=dx\/m;joy\.y=dy\/m;if\(typeof window\.__wwSetMove/.test(html)],
  ['global touch controls do not hijack joystick touches or rotate the camera', /addEventListener\('touchstart',e=>\{for\(const t of e\.changedTouches\)\{if\(t\.target&&t\.target\.closest&&t\.target\.closest\('#wwMovePad'\)\)continue;const id=t\.identifier,el=t\.target\.id;/.test(html)],
  ['embedded Real World page scripts compile successfully', embeddedScriptsSyntaxOk],
  ['notification preference requests use the current authenticated API', /NAPI\(\)\+'\/api\/player\/notification-preferences'/.test(html) && !/NAPI\(\)\+'\/api\/notifs'/.test(html)],
  ['notification test email uses the opted-in authenticated server endpoint', /NAPI\(\)\+'\/api\/player\/notification-email-test'/.test(html) && !/NAPI\(\)\+'\/api\/notifs\/test'/.test(html) && !/NAPI\(\)\+'\/api\/player\/notifications\/test-email'/.test(html)],
  ['email preference can be enabled or disabled with server sync', html.includes('nprefs.email=!!on;const ok=await pushPrefs()')],
  ['Command Center includes the WARWORLD game audit panel', adminOps.includes('id="runGameAudit"') && adminOps.includes('id="gameAuditSummary"')],
  ['Command Center can request an AI game diagnosis', adminOps.includes('id="analyzeGameAudit"') && adminOps.includes('/api/admin/ops/ai-game-diagnostics')],
  ['game audit checks live source and mobile movement markers', aiApi.includes('collectGameAudit') && aiApi.includes('wwMovePad') && aiApi.includes('mobileMove')],
  ['AI game diagnostics remain behind the admin API and never auto-patch', aiApi.includes('resource === "ai-game-diagnostics"') && aiApi.includes('ai.game_diagnostics') && aiApi.includes('Ne modifie et ne déploie rien')],
];

let failed = 0;
for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
  if (!passed) failed++;
}
assert.equal(failed, 0, `${failed} Warworld mobile optimization check(s) failed`);
