from html.parser import HTMLParser
from pathlib import Path
import subprocess
import tempfile
import zipfile
import json
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
GAME_HTML = ROOT / "warworld-v26.2-index.html"
ARCHIVE = ROOT / "WARWORLD-V25-Historique-Render-Postgres.zip"
failures = 0

class HtmlScripts(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.scripts = []
        self.current = None
        self.ids = []
        self.local_refs = []
    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if values.get("id"):
            self.ids.append(values["id"])
        for attr in ("src", "href"):
            value = (values.get(attr) or "").strip()
            if value:
                self.local_refs.append((tag.lower(), attr, value))
        if tag.lower() == "script":
            self.current = {"attrs": dict(attrs), "parts": []}
            self.scripts.append(self.current)
    def handle_data(self, data):
        if self.current is not None:
            self.current["parts"].append(data)
    def handle_endtag(self, tag):
        if tag.lower() == "script":
            self.current = None

def check_js(source, label, module=False):
    global failures
    suffix = ".mjs" if module else ".js"
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", suffix=suffix) as tmp:
        tmp.write(source)
        tmp.flush()
        result = subprocess.run(["node", "--check", tmp.name], capture_output=True, text=True)
    if result.returncode:
        failures += 1
        print("FAIL JavaScript:", label)
        print((result.stderr or result.stdout).strip())
    else:
        print("PASS JavaScript:", label)

def parse_html(path, text):
    global failures
    parser = HtmlScripts()
    parser.feed(text)
    duplicates = sorted({value for value in parser.ids if parser.ids.count(value) > 1})
    if duplicates:
        failures += 1
        print("FAIL duplicate HTML IDs:", path, ", ".join(duplicates))
    else:
        print("PASS unique HTML IDs:", path)
    page = ROOT / path
    archive_members = set()
    if ARCHIVE.is_file():
        try:
            with zipfile.ZipFile(ARCHIVE) as game_archive:
                archive_members = set(game_archive.namelist())
        except zipfile.BadZipFile:
            pass
    site_root = ROOT / path.parts[0] if path.parts and path.parts[0] in ("admin-site", "public", "dust-siege-hub") else ROOT
    for tag, attr, value in parser.local_refs:
        if value.startswith(("#", "http://", "https://", "//", "data:", "mailto:", "tel:", "javascript:")):
            continue
        parsed = urlsplit(value)
        if parsed.path.startswith("/"):
            relative = parsed.path.lstrip("/") or "index.html"
            target = (site_root / relative).resolve()
        else:
            target = (page.parent / parsed.path).resolve()
        if parsed.path and not target.is_file():
            # The live game pages load versioned scripts from the Render archive.
            archive_name = parsed.path.lstrip("./")
            if attr == "src" and archive_name in archive_members:
                continue
            failures += 1
            print("FAIL broken local HTML reference:", path, f"{tag}[{attr}]={value}")
    for index, item in enumerate(parser.scripts):
        attrs = item["attrs"]
        if attrs.get("src"):
            continue
        if attrs.get("type", "").lower() in ("application/json", "application/ld+json", "importmap"):
            continue
        code = "".join(item["parts"]).strip()
        if code:
            check_js(code, f"{path} inline script #{index + 1}", attrs.get("type", "").lower() == "module")
    return parser.scripts

# Verify the mobile-specific performance safeguards without disabling game modes or systems.
if GAME_HTML.is_file():
    game_source = GAME_HTML.read_text(encoding="utf-8")
    mobile_markers = (
        "const wwMobile=('ontouchstart' in window)",
        "grassCount=wwMobile?1800:5200",
        "patchCapacity=Math.ceil(grassCount/4*1.25)",
        "wwWindPhase",
        "wildflowerCount=wwMobile?64:210",
        "const size=wwMobile?256:512",
        "const mottleCount=wwMobile?1000:4000,grainCount=wwMobile?3000:12000",
        "count=Math.max(1,Math.round(count*(wwMobile?.65:1)))",
        "wwPerfTargetFps=wwRafAverage<=10.5?40:30",
        "frameLimit=wwMobile?(playing?1000/wwPerfTargetFps:(av&&av.style.display==='flex'?1000/24:1000/12)):0",
        "sun.castShadow=!wwMobile",
        "ren.shadowMap.enabled=!mobile&&v==='high'",
        "state.graphics==='high'?1.1:1",
    )
    missing_mobile = [marker for marker in mobile_markers if marker not in game_source]
    if missing_mobile:
        failures += 1
        print("FAIL deep mobile optimization safeguards missing:", ", ".join(missing_mobile))
    else:
        print("PASS deep mobile optimization safeguards are present")
    if "new T.PMREMGenerator(ren)" not in game_source or "if(!wwMobile){try{const pm=" not in game_source:
        failures += 1
        print("FAIL mobile startup still generates the expensive PMREM environment")
    else:
        print("PASS expensive PMREM environment generation is skipped on mobile")

# Keep the initial network critical path limited to the engine, model loader, and auth SDK.
if GAME_HTML.is_file():
    game_source = GAME_HTML.read_text(encoding="utf-8")
    unused_three_addons = (
        "examples/js/shaders/CopyShader.js",
        "examples/js/shaders/LuminosityHighPassShader.js",
        "examples/js/postprocessing/EffectComposer.js",
        "examples/js/postprocessing/MaskPass.js",
        "examples/js/postprocessing/RenderPass.js",
        "examples/js/postprocessing/ShaderPass.js",
        "examples/js/postprocessing/UnrealBloomPass.js",
    )
    loaded_unused = [name for name in unused_three_addons if name in game_source]
    if loaded_unused:
        failures += 1
        print("FAIL unused Three.js add-ons are still blocking startup:", ", ".join(loaded_unused))
    else:
        print("PASS unused Three.js add-ons are not loaded during startup")
    if 'rel="preload"' not in game_source or 'as="style" onload=' not in game_source:
        failures += 1
        print("FAIL Google Fonts stylesheet is render-blocking")
    else:
        print("PASS Google Fonts stylesheet is loaded without blocking first paint")

# Verify that the blocking game dependencies are fetched in parallel before parser execution.
if GAME_HTML.is_file():
    game_source = GAME_HTML.read_text(encoding="utf-8")
    critical_preloads = (
        '<link rel="preload" as="script" href="https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js" crossorigin="anonymous" fetchpriority="high">',
        '<link rel="preload" as="script" href="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js" crossorigin="anonymous" fetchpriority="high">',
        '<link rel="preload" as="script" href="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2" crossorigin="anonymous" fetchpriority="low">',
    )
    missing_preloads = [item for item in critical_preloads if item not in game_source]
    if missing_preloads:
        failures += 1
        print("FAIL critical startup libraries are not preloaded:", len(missing_preloads))
    else:
        print("PASS Three.js, GLTFLoader and Supabase startup libraries are preloaded")
    critical_script_tags = (
        '<script crossorigin="anonymous" src="https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js"',
        '<script crossorigin="anonymous" src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js"',
        '<script crossorigin="anonymous" src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"',
    )
    for script_tag in critical_script_tags:
        if script_tag not in game_source:
            failures += 1
            print("FAIL preload/fetch CORS mode mismatch:", script_tag)
        else:
            print("PASS preload/fetch CORS mode matches:", script_tag.split("src=")[-1])

# Ensure the heavy V6 environment pass does not monopolize the startup thread.
if GAME_HTML.is_file():
    game_source = GAME_HTML.read_text(encoding="utf-8")
    required_mobile_yields = (
        "const size=wwMobile?384:768,c=document.createElement('canvas')",
        "for(let i=0;i<1500;i++){const col=colors[(rnd()*colors.length)|0]",
        "for(let i=0;i<120;i++){x.strokeStyle=colors[(rnd()*colors.length)|0]",
        "(async()=>{",
        "async function pbrGround(",
        "const size=wwMobile?256:512",
        "if(i%(wwMobile?250:1000)===(wwMobile?249:999))await new Promise(resolve=>setTimeout(resolve,0))",
        "const p=await pbrGround(...groundDefs[i])",
    )
    missing = [marker for marker in required_mobile_yields if marker not in game_source]
    if missing:
        failures += 1
        print("FAIL V6 mobile startup work is not chunked:", ", ".join(missing))
    else:
        print("PASS V6 mobile startup work is asynchronous and chunked")

# Detect the V6 callback shape that returns an inner function instead of coordinates.
if GAME_HTML.is_file():
    game_source = GAME_HTML.read_text(encoding="utf-8")
    if "()=>{(i)=>{" in game_source or "()=>{ (i)=>{" in game_source or "()=>{(i) =>" in game_source:
        failures += 1
        print("FAIL V6 instanced placement callback returns a function instead of coordinates")
    elif "function makeInst(" not in game_source or "const p=arr[i];return{x:p.x" not in game_source:
        failures += 1
        print("FAIL V6 instanced placement callback coordinate mapping is incomplete")
    else:
        print("PASS V6 instanced placement callbacks return coordinate objects")

# Verify the in-game inbox reads and acknowledges server notifications through authenticated routes.
if GAME_HTML.is_file():
    game_source = GAME_HTML.read_text(encoding="utf-8")
    stale_notification_calls = (
        "NAPI()+'/api/notifs'",
        "NAPI()+'/api/notifs/test'",
        "NAPI()+'/news'",
    )
    stale = [endpoint for endpoint in stale_notification_calls if endpoint in game_source]
    required_notification_calls = (
        "/api/player/notifications",
        "/api/player/notifications/",
        "/api/player/notification-preferences",
        "/api/player/notification-email-test",
    )
    missing = [endpoint for endpoint in required_notification_calls if endpoint not in game_source]
    if stale or missing:
        failures += 1
        print("FAIL notification API contract:", {"stale": stale, "missing": missing})
    else:
        print("PASS notification API calls match the current server routes")

# Parse every tracked JavaScript source file.
for path in sorted(ROOT.rglob("*")):
    if not path.is_file() or path.suffix not in (".js", ".mjs"):
        continue
    if ".git" in path.parts or "node_modules" in path.parts:
        continue
    check_js(path.read_text(encoding="utf-8"), str(path.relative_to(ROOT)), path.suffix == ".mjs")

# Parse inline scripts in every tracked HTML page.
for path in sorted(ROOT.rglob("*.html")):
    # The Titan Engine landing page is a separate project, outside the WARWORLD game audit.
    if path.relative_to(ROOT).parts[0] == "engine-site":
        continue
    if ".git" in path.parts or "node_modules" in path.parts:
        continue
    parse_html(path.relative_to(ROOT), path.read_text(encoding="utf-8"))

# Render unpacks this archive into public/ before copying the current game HTML.
# Verify that every local script referenced by the current game is actually present.
if not ARCHIVE.is_file():
    failures += 1
    print("FAIL game archive missing:", ARCHIVE.name)
else:
    with zipfile.ZipFile(ARCHIVE) as archive:
        bad_member = archive.testzip()
        if bad_member:
            failures += 1
            print("FAIL archive CRC:", bad_member)
        else:
            print("PASS archive integrity")
        names = archive.namelist()
        members = set(names)
        # Keep the login-overlay patch workflow aligned with the archive actually
        # used by Render, and ensure its target file exists exactly once.
        login_workflow = ROOT / ".github" / "workflows" / "patch-login-overlay.yml"
        if login_workflow.is_file():
            workflow_source = login_workflow.read_text(encoding="utf-8")
            if 'Path("WARWORLD-V25-Historique-Render-Postgres.zip")' not in workflow_source:
                failures += 1
                print("FAIL login overlay workflow targets the wrong game archive")
            elif "Dust-Siege-Ultimate-War-Project-V23_2-CORRIGE.zip" in workflow_source:
                failures += 1
                print("FAIL stale login overlay archive path remains in workflow")
            elif sum(1 for name in archive.namelist() if name == "v20_login_fix.js") != 1:
                failures += 1
                print("FAIL current Render archive does not contain exactly one v20_login_fix.js")
            else:
                print("PASS login overlay workflow targets the current Render archive")
        html = GAME_HTML.read_text(encoding="utf-8")
        scripts = parse_html(GAME_HTML.relative_to(ROOT), html)
        for item in scripts:
            src = item["attrs"].get("src", "")
            if not src or src.startswith(("http://", "https://", "//", "data:")):
                continue
            local = src.split("?", 1)[0].split("#", 1)[0].lstrip("./")
            if local not in members:
                failures += 1
                print("FAIL game script missing from Render archive:", src)
                continue
            if local.lower().endswith((".js", ".mjs")):
                check_js(archive.read(local).decode("utf-8"), f"archive/{local}", local.lower().endswith(".mjs"))

# Validate package manifests and execute the isolated cloud gateway smoke test.
for package_path in (ROOT / "cloud-gaming/gateway/package.json", ROOT / "warworld-ai-api/package.json"):
    if package_path.is_file():
        try:
            manifest = json.loads(package_path.read_text(encoding="utf-8"))
            if not isinstance(manifest.get("scripts", {}), dict):
                raise ValueError("scripts must be an object")
            print("PASS package manifest:", package_path.relative_to(ROOT))
        except Exception as error:
            failures += 1
            print("FAIL package manifest:", package_path.relative_to(ROOT), error)

gateway = ROOT / "cloud-gaming/gateway"
if (gateway / "test-smoke.mjs").is_file():
    result = subprocess.run(["node", "test-smoke.mjs"], cwd=gateway, capture_output=True, text=True, timeout=30)
    if result.returncode:
        failures += 1
        print("FAIL cloud gateway smoke test")
        print((result.stderr or result.stdout).strip())
    else:
        print("PASS cloud gateway smoke test")
        print((result.stdout or "").strip())

if failures:
    raise SystemExit(f"{failures} WARWORLD audit check(s) failed")
print("WARWORLD repository audit passed.")
