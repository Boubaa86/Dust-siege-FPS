// Higher-resolution biome and grass textures are validated above without increasing mobile instance counts.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const html = readFileSync(new URL('../warworld-v26.2-index.html', import.meta.url), 'utf8');
const hub = readFileSync(new URL('../dust-siege-hub/index.html', import.meta.url), 'utf8');
const graphicsTextureIds = ['ww-ultra-realism','ww-cinematic-grade','ww-dynamic-weather','ww-night-operations','ww-golden-hour'];
const modCatalog = JSON.parse(readFileSync(new URL('../dust-siege-hub/mods/catalog.json', import.meta.url), 'utf8'));
const graphicsTextureFiles = graphicsTextureIds.map(id => ({
  id,
  source: readFileSync(new URL('../dust-siege-hub/mods/' + id + '.wwmod.svg', import.meta.url), 'utf8')
}));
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
  ['Hub has a dedicated Mods navigation route and page title', hub.includes('href="#mods"') && hub.includes("mods:'BIBLIOTHÈQUE MODS WARWORLD'")],
  ['Mods hub publishes 200 mods split into 100 free and 100 premium', modCatalog.total===200 && modCatalog.items.length===200 && modCatalog.free===100 && modCatalog.premium===100 && modCatalog.items.filter(x=>x.free).length===100 && modCatalog.items.filter(x=>!x.free).length===100 && hub.includes('mods/catalog.json') && hub.includes('wwmods-search')],
  ['five graphics texture assets are valid 2048px packs close to 2 MB', graphicsTextureFiles.length===5 && graphicsTextureFiles.every(({id,source}) => Buffer.byteLength(source,'utf8')>=1900000 && Buffer.byteLength(source,'utf8')<=2000000 && source.startsWith('<svg') && source.includes('data-id="'+id+'"') && source.includes('width="2048"') && source.includes('height="2048"') && !/<script\b|<foreignObject\b|javascript:/i.test(source))],
  ['mod importer supports up to 200 installed mods', html.includes('const MAX_INSTALLED = 200;') && html.includes('Limite atteinte : 200 mods maximum.')],
  ['main menu exposes the in-game Mods manager', html.includes('id="wwModsOpen"') && html.includes('id="wwModsPanel"') && html.includes('id="wwModsImport"')],
  ['mod importer keeps 64 KB JSON manifests and accepts 2 MB SVG texture packs', html.includes("raw.format !== 'warworld-mod'") && html.includes('raw.schemaVersion !== 1') && html.includes('MAX_JSON_BYTES = 65536') && html.includes('MAX_TEXTURE_BYTES = 2000000') && html.includes("name.endsWith('.wwmod.svg')")],
  ['mod importer accepts only UI themes or five whitelisted graphics profiles', html.includes("['ui-theme','graphics-preset'].includes(raw.type)") && html.includes("ALLOWED_THEME_KEYS = ['accent','panel','text','muted']") && html.includes("ALLOWED_GRAPHIC_PROFILES = ['ultra-realism','cinematic-grade','dynamic-weather','night-operations','golden-hour']") && html.includes("graphicKeys[0] !== 'profile'")],
  ['five graphics packs are seeded once and can coexist with one active UI theme', html.includes("GRAPHICS_SEED_KEY = 'warworld_graphics_seed_v1'") && html.includes('function seedGraphicsMods()') && html.includes('async function applyActiveGraphics()') && html.includes('entry.manifest.type === target.manifest.type')],
  ['graphics mods drive reversible renderer, fog, lighting, night and rain effects', html.includes('window.dsApplyGraphicsMod=function(manifest,textureSource)') && html.includes('function wwRestoreGraphicsBaseline(keepBaseline)') && html.includes('wwForceRainMod||wave>=3')],
  ['graphics packs use strict SVG allowlists and IndexedDB asset storage', html.includes('function validateTexturePackage(source)') && html.includes('const allowedTags = new Set') && html.includes('const allowedAttrs = new Set') && html.includes('warworld_mod_assets_v1') && html.includes('storeGraphicAsset(manifest.id,textureSource)')],
  ['graphics packs apply a reversible high-resolution ground map and bump texture', html.includes('function wwLoadGroundTexture(source,profile)') && html.includes('mG.map=texture;mG.bumpMap=texture') && html.includes('wwResetGroundTexture()') && html.includes('window.dsApplyGraphicsMod=function(manifest,textureSource)')],
  ['imported mod data is never executed as JavaScript', (() => { const start = html.indexOf('<script id="warworld-mod-loader-v1">'); const end = start >= 0 ? html.indexOf('</script>', start) : -1; const source = start >= 0 && end > start ? html.slice(start, end) : ''; return !!source && !/\beval\s*\(|new Function|\bimport\s*\(/.test(source); })()],
  ['nearby vehicle candidates are cached instead of rebuilt every frame', /const dsVehicleTargets=\[\{group:jeep,wheels:\[\],name:'Blindé APC'\},\{\.\.\.dsCars\[0\],name:'4×4'\},\{\.\.\.dsCars\[1\],name:'Camion'\}\]/.test(html) && /function dsNearestVehicle\(\)\{let best=null,dist=4\.8;for\(const v of dsVehicleTargets\)/.test(html)],
  ['HUD and proximity UI refresh are throttled to 200 ms', /dsUiRefreshAt=0/.test(html) && /if\(t-dsUiRefreshAt>=200\)\{dsUiRefreshAt=t;document\.body\.classList\.toggle/.test(html) && !/U\.value=t\/1000;if\(typeof dsActionDock/.test(html)],
  ['combat radar canvas refresh is throttled to 10 Hz without disabling its visuals', /let dsRadarAccumulator=0;/.test(html) && /dsRadarAccumulator\+=dt;if\(dsRadarAccumulator>=\.1\)\{dsRadarAccumulator%=\.1;radar\(\)\}/.test(html)],
  ['enemy world matrices update only when an enemy fires, not every frame', /klr=e;e\.g\.updateMatrixWorld\(true\);const o=e\.g\.position\.clone\(\)/.test(html) && !/g\.rotation\.z=Math\.sin\(e\.ph\*\.5\)\*\.012\*moving;\s*g\.updateMatrixWorld\(\);/.test(html)],
  ['wave enemy counts avoid per-frame array allocations', /let alive=0,dyingNow=false;for\(let i=0;i<en\.length;i\+\+\)\{if\(!en\[i\]\.dead\)alive\+\+;else if\(en\[i\]\.dead<\.01\)dyingNow=true;\}/.test(html) && /toSpawn==0&&alive==0&&!dyingNow/.test(html)],
  ['full-quality textures, instanced grass and post-processing remain enabled', /new T\.InstancedMesh\(bladeGeo,grassMat,patchCapacity\)/.test(html) && /comp\.passes\[1\]\.enabled=!low/.test(html) && /new T\.CanvasTexture\(grassCanvas\)/.test(html)],
  ['mobile viewport allows browser zoom', /<meta name="viewport" content="[^"]*viewport-fit=cover[^"]*">/.test(mainHead) && !/maximum-scale\s*=|user-scalable\s*=\s*no/i.test(mainHead)],
  ['page description exists', /<meta name="description" content="[^"]+">/.test(html)],
  ['keyboard focus indicator exists', /:focus-visible\s*\{[^}]*outline:/s.test(html)],
  ['reduced-motion preference is respected', /prefers-reduced-motion:\s*reduce/.test(html)],
  ['dynamic resolution lowers render scale only after sustained slow frames', /dsDynamicScale=Math\.max\(\.72,dsDynamicScale-\.08\)/.test(html) && /dsAvgFrameMs>dsSlowFrameMs/.test(html)],
  ['dynamic resolution restores quality gradually after sustained stable frames', /dsDynamicStable>=6/.test(html) && /dsDynamicScale=Math\.min\(1,dsDynamicScale\+\.08\)/.test(html)],
  ['dynamic resolution preserves the selected quality preset base DPR', /dsBasePixelRatio=low\?\.9:Math\.min\(devicePixelRatio\|\|1,wwMobile\?1:1\.5\)/.test(html) && /dsApplyDynamicResolution\(\)/.test(html)],
  ['main WebGL renderer caps touch DPR', /ren\.setPixelRatio\(Math\.min\(devicePixelRatio\|\|1,wwMobile\?1:1\.5\)\)/.test(html)],
  ['mobile shadows are disabled initially', /ren\.shadowMap\.enabled=!wwMobile/.test(html)],
  ['quality changes keep the mobile DPR cap', /function quality\(v\)[\s\S]{0,500}wwMobile\?1:1\.5/.test(html)],
  ['map state exists before early quality callbacks', html.indexOf('var MAPS=[];let mapI=0;') < html.indexOf('function quality(v)')],
  ['instanced grass and flowers follow the selected biome and low-quality setting', html.includes('function syncVegetationVisibility(){const currentMap=MAPS[mapI];const visible=!!(currentMap&&currentMap.gr)&&!lowQ;for(const mesh of grassPatches)mesh.visible=visible;flowerStem.visible=visible;flowerPetals.visible=visible}')],
  ['quality and map changes refresh instanced vegetation', html.includes('lowQ=low;syncVegetationVisibility()') && html.includes('scene.fog.color.set(night?0x0a1020:m.fog);syncVegetationVisibility()')],
  ['city map hides instanced grass and flowers', html.includes('mapI=3;gr.material=cityMat;scene.fog.color.set(night?0x0a1020:0x777b7e);syncVegetationVisibility();layers.forEach')],
  ['urban city is generated lazily only when city map is selected', /setMap=function\(i\)\{\s*if\(i===3&&!cityOn\)buildCity\(\);/.test(html) && !html.includes('// Build the city once at startup so every native game mode shares the same urban district.\\nif(!cityOn)buildCity();')],
  ['ground cone-shaped decorative props are removed while tree and mountain cones remain', !html.includes('new T.ConeGeometry(.42,1.15,5)') && !html.includes('new T.ConeGeometry(.32,1.3,6)') && !html.includes('new T.ConeGeometry(.4,1.3,5)') && !html.includes('new T.ConeGeometry(.12,.8,4)') && !html.includes('new T.ConeGeometry(.28,1.2,5)') && html.includes('new T.ConeGeometry((2.2-i*.38)*s,h*.35,9)') && html.includes('new T.ConeGeometry(30+R()*30,45+R()*50,6)')],
  ['vegetation is refreshed after all map slots are registered', html.lastIndexOf('syncVegetationVisibility();') > html.indexOf('MAPS.push({g:dsCreativeMat')],
  ['avatar preview keeps the mobile DPR cap', /avRenderer\.setPixelRatio\(Math\.min\(devicePixelRatio\|\|1,\('ontouchstart' in window\)\?1\.1:1\.5\)\)/.test(html)],

  ['mobile frame budget adapts to measured refresh rate without forcing 40 FPS on slower devices', /wwRafAverage=16\.7,wwPerfDecisionAt=0,wwPerfTargetFps=30/.test(html) && /wwPerfTargetFps=wwRafAverage<=10\.5\?40:30/.test(html) && /playing\?1000\/wwPerfTargetFps/.test(html)],
  ['mobile ground texture anisotropy improves from 2x to up to 4x without changing desktop quality', /t\.anisotropy=Math\.min\(wwMobile\?4:12,ren\.capabilities\.getMaxAnisotropy\(\)\)/.test(html)],
  ['biome ground textures use higher resolution with capped anisotropy and mipmapped filtering', /const size=wwMobile\?384:768,c=document\.createElement\('canvas'\)/.test(html) && /t\.anisotropy=Math\.min\(wwMobile\?4:8,ren\.capabilities\.getMaxAnisotropy\(\)\);t\.generateMipmaps=true;t\.minFilter=T\.LinearMipmapLinearFilter;t\.magFilter=T\.LinearFilter/.test(html)],
  ['grass card texture gains detail without increasing mobile grass instance count', /grassCanvas\.width=wwMobile\?320:384;grassCanvas\.height=wwMobile\?240:288/.test(html) && /grassCount=wwMobile\?1800:5200/.test(html)],
  ['mobile avatar and menu rendering use separate frame budgets', /frameLimit=wwMobile\?\(playing\?1000\/wwPerfTargetFps:\(av&&av\.style\.display==='flex'\?1000\/24:1000\/12\)\):0/.test(html)],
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

// Exercise the real authenticated API helper with a fake transport. This catches
// malformed RequestInit serialization and missing Supabase Bearer tokens.
{
  const apiHelper = html.match(/async function api\(p,options\)\{[\s\S]*?\n\}/);
  assert.ok(apiHelper, "authenticated game API helper must exist");
  const calls = [];
  const fakeFetch = async (url, init) => {
    calls.push({url, init});
    return {ok:true,status:200,json:async()=>({ok:true})};
  };
  const runApi = new Function("apiBase","cloudSession","did","fetch",
    "return (async()=>{" + apiHelper[0] +
    "; await api('/api/player/codes/redeem',{method:'POST',body:JSON.stringify({code:'TEST123'})});" +
    " await api('/api/sauvegarde'); })()");
  await runApi(() => "https://api.example", {access_token:"test-access-token"}, "device-1", fakeFetch);
  assert.equal(calls.length, 2, "both authenticated API calls must be sent");
  assert.equal(calls[0].init.method, "POST", "redeem must remain POST");
  assert.equal(calls[0].init.headers.Authorization, "Bearer test-access-token", "POST must carry the signed-in token");
  assert.deepEqual(JSON.parse(calls[0].init.body), {code:"TEST123"}, "request JSON must not be wrapped in a RequestInit object");
  assert.equal(calls[1].init.headers.Authorization, "Bearer test-access-token", "GET must carry the signed-in token");
  assert.equal(calls[1].init.cache, "no-store", "authenticated game data must not be cached");
}



// Execute the actual mobile joystick handlers against the actual player movement
// block. This catches regressions that a source-marker-only test cannot detect.
{
  const joystickScript = html.match(/<script id="warworld-mobile-movement-pad">([\s\S]*?)<\/script>/);
  const movementSetter = html.match(/window\.__wwSetMove=\(x,y\)=>\{[^}]+\};/);
  const setterPosition = html.indexOf("window.__wwSetMove=(x,y)=>");
  const updatePosition = html.indexOf("function update(dt){", setterPosition);
  const movementEndToken = "push(pos,.45)}";
  const movementEnd = html.indexOf(movementEndToken, updatePosition);

  assert.ok(joystickScript, "actual mobile joystick script must exist");
  assert.ok(movementSetter, "actual mobile movement setter must exist");
  assert.ok(setterPosition >= 0 && updatePosition > setterPosition, "player update must follow the movement setter");
  assert.ok(movementEnd > updatePosition, "player update movement block must be discoverable");

  const mobileMove = { x: 0, y: 0 };
  const windowHandlers = Object.create(null);
  const padHandlers = Object.create(null);
  const documentHandlers = Object.create(null);
  const pad = {
    capturedPointer: null,
    getBoundingClientRect() { return { left: 10, top: 20, width: 142, height: 142 }; },
    addEventListener(name, callback) {
      (padHandlers[name] ||= []).push(callback);
    },
    setPointerCapture(pointerId) {
      this.capturedPointer = pointerId;
    },
  };
  const knob = { style: { transform: "" } };
  const windowMock = {
    __wwSetMove: undefined,
    addEventListener(name, callback) {
      (windowHandlers[name] ||= []).push(callback);
    },
  };
  const documentMock = {
    hidden: false,
    getElementById(id) {
      if (id === "wwMovePad") return pad;
      if (id === "wwMoveKnob") return knob;
      return null;
    },
    addEventListener(name, callback) {
      (documentHandlers[name] ||= []).push(callback);
    },
  };

  new Function("window", "mobileMove", movementSetter[0])(windowMock, mobileMove);
  new Function("window", "document", joystickScript[1])(windowMock, documentMock);

  const makeEvent = (values = {}) => ({
    ...values,
    prevented: false,
    stopped: false,
    preventDefault() { this.prevented = true; },
    stopImmediatePropagation() { this.stopped = true; },
    stopPropagation() { this.stopped = true; },
  });
  const makeTouch = (identifier, clientX, clientY) => ({ identifier, clientX, clientY });
  const padTarget = { closest(selector) { return selector === "#wwMovePad"; } };
  const outsideTarget = { closest() { return false; } };
  const dispatch = (registry, name, event) => {
    for (const callback of registry[name] || []) callback(event);
  };
  const closeTo = (actual, expected, message) => {
    assert.ok(Math.abs(actual - expected) < 0.002, message + ": expected " + expected + ", received " + actual);
  };

  const Vector3Mock = class {
    constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  };
  const movementBody = html.slice(
    updatePosition + "function update(dt){".length,
    movementEnd + movementEndToken.length,
  );
  const executePlayerMovement = new Function(
    "keys", "joy", "mobileMove", "yaw", "spx", "drv", "dro",
    "dpos", "pitch", "pos", "vel", "T", "push", "dt",
    movementBody + "\nreturn { f, s, tv };",
  );

  const runActualMovement = () => {
    const pos = { x: 0, z: 0 };
    const vel = {
      x: 0, y: 0, z: 0,
      lerp(target, alpha) {
        this.x += (target.x - this.x) * alpha;
        this.y += (target.y - this.y) * alpha;
        this.z += (target.z - this.z) * alpha;
        return this;
      },
    };
    executePlayerMovement(
      {}, { x: 0, y: 0 }, mobileMove, 0, 1, false, 0,
      { x: 0, z: 0 }, 0, pos, vel, { Vector3: Vector3Mock }, () => {}, 0.1,
    );
    return pos;
  };

  const directions = [
    ["forward", 81, 43, (pos) => Math.abs(pos.x) < 0.002 && Math.abs(pos.z + 0.6) < 0.002],
    ["backward", 81, 139, (pos) => Math.abs(pos.x) < 0.002 && Math.abs(pos.z - 0.6) < 0.002],
    ["right", 129, 91, (pos) => Math.abs(pos.x - 0.6) < 0.002 && Math.abs(pos.z) < 0.002],
    ["left", 33, 91, (pos) => Math.abs(pos.x + 0.6) < 0.002 && Math.abs(pos.z) < 0.002],
    ["diagonal", 81 + 48 / Math.sqrt(2), 91 - 48 / Math.sqrt(2),
      (pos) => Math.abs(Math.hypot(pos.x, pos.z) - 0.6) < 0.002],
  ];

  let touchId = 100;
  for (const [direction, x, y, isExpectedPosition] of directions) {
    const id = touchId++;
    const start = makeEvent({ target: padTarget, changedTouches: [makeTouch(id, x, y)] });
    dispatch(windowHandlers, "touchstart", start);
    assert.ok(start.prevented && start.stopped, direction + ": touchstart must be captured");
    const pos = runActualMovement();
    assert.ok(isExpectedPosition(pos), direction + ": actual player position must change correctly");
    const finish = makeEvent({ changedTouches: [makeTouch(id, x, y)] });
    dispatch(windowHandlers, "touchend", finish);
    assert.equal(mobileMove.x, 0, direction + ": horizontal input must reset after touchend");
    assert.equal(mobileMove.y, 0, direction + ": vertical input must reset after touchend");
  }

  // A second finger must not steal or end the active joystick gesture.
  const activeId = touchId++;
  dispatch(windowHandlers, "touchstart", makeEvent({
    target: padTarget,
    changedTouches: [makeTouch(activeId, 105, 91)],
  }));
  dispatch(windowHandlers, "touchmove", makeEvent({ changedTouches: [makeTouch(touchId++, 300, 300)] }));
  closeTo(mobileMove.x, 0.5, "unrelated finger must not replace joystick input");
  dispatch(windowHandlers, "touchend", makeEvent({ changedTouches: [makeTouch(touchId++, 300, 300)] }));
  closeTo(mobileMove.x, 0.5, "unrelated finger must not reset joystick input");

  // A held finger can travel beyond the pad and the vector stays clamped.
  const drag = makeEvent({ changedTouches: [makeTouch(activeId, 300, 91)] });
  dispatch(windowHandlers, "touchmove", drag);
  assert.ok(drag.prevented && drag.stopped, "drag outside the pad must remain captured");
  closeTo(mobileMove.x, 1, "drag outside the pad must clamp to the maximum input");
  dispatch(windowHandlers, "touchend", makeEvent({ changedTouches: [makeTouch(activeId, 300, 91)] }));
  assert.equal(mobileMove.x, 0, "touchend must reset the joystick");

  // Touches elsewhere must never activate the movement pad.
  dispatch(windowHandlers, "touchstart", makeEvent({
    target: outsideTarget,
    changedTouches: [makeTouch(touchId++, 81, 43)],
  }));
  assert.equal(mobileMove.x, 0, "touch outside the movement pad must be ignored");

  // Cancellation, browser focus loss and hidden tabs must all release movement.
  const cancelId = touchId++;
  dispatch(windowHandlers, "touchstart", makeEvent({
    target: padTarget,
    changedTouches: [makeTouch(cancelId, 129, 91)],
  }));
  dispatch(windowHandlers, "touchcancel", makeEvent({ changedTouches: [makeTouch(cancelId, 129, 91)] }));
  assert.equal(mobileMove.x, 0, "touchcancel must reset the joystick");

  dispatch(windowHandlers, "touchstart", makeEvent({
    target: padTarget,
    changedTouches: [makeTouch(touchId++, 129, 91)],
  }));
  dispatch(windowHandlers, "blur", makeEvent());
  assert.equal(mobileMove.x, 0, "window blur must reset the joystick");

  dispatch(windowHandlers, "touchstart", makeEvent({
    target: padTarget,
    changedTouches: [makeTouch(touchId++, 129, 91)],
  }));
  documentMock.hidden = true;
  dispatch(documentHandlers, "visibilitychange", makeEvent());
  assert.equal(mobileMove.x, 0, "hidden tab must reset the joystick");
  documentMock.hidden = false;

  // Mouse and stylus work through Pointer Events; touch is never double-read.
  dispatch(padHandlers, "pointerdown", makeEvent({
    pointerType: "mouse", pointerId: 7, clientX: 105, clientY: 91,
  }));
  assert.equal(pad.capturedPointer, 7, "mouse pointer must be captured");
  closeTo(mobileMove.x, 0.5, "mouse pointerdown must set movement");
  dispatch(padHandlers, "pointermove", makeEvent({
    pointerType: "mouse", pointerId: 7, clientX: 81, clientY: 43,
  }));
  closeTo(mobileMove.y, -1, "mouse pointermove must update movement");
  dispatch(padHandlers, "pointerup", makeEvent({ pointerId: 7 }));
  assert.equal(mobileMove.x, 0, "pointerup must reset horizontal movement");
  assert.equal(mobileMove.y, 0, "pointerup must reset vertical movement");

  dispatch(padHandlers, "pointerdown", makeEvent({
    pointerType: "touch", pointerId: 8, clientX: 129, clientY: 91,
  }));
  assert.equal(mobileMove.x, 0, "touch Pointer Events must not duplicate native Touch Events");
  console.log("PASS integrated joystick-to-player simulation: five directions, multitouch, drag, cancellation, focus, visibility and mouse/stylus.");
}
