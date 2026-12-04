import { WarworldCloudController } from "./warworld-cloud-controller.mjs";

const menu = document.getElementById("menu");
if (menu && window.parent === window && !document.getElementById("ww-cloud-play")) {
  const style = document.createElement("style");
  style.textContent = `
    #ww-cloud-play{width:min(720px,100%);background:linear-gradient(110deg,#24382d,#111b17);border:1px solid #9edb8a;color:#e9f4e3;border-radius:12px;padding:12px 18px;font:800 16px Arial,sans-serif;letter-spacing:1px;transform:none;margin:4px 0}
    #ww-cloud-status{width:min(720px,100%);font:12px/1.4 Arial,sans-serif;color:#cbd6c3;min-height:18px;margin:0}
    #ww-cloud-overlay{position:fixed;inset:0;z-index:2147483640;background:#050807;display:none;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:12px;box-sizing:border-box;color:#fff;font:14px Arial,sans-serif}
    #ww-cloud-video{width:100%;height:100%;max-height:calc(100dvh - 112px);object-fit:contain;background:#000;touch-action:none}
    #ww-cloud-toolbar{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;width:100%}
    #ww-cloud-toolbar button{transform:none;margin:0;border-radius:8px;padding:10px 14px;font:700 13px Arial,sans-serif;letter-spacing:.5px}
    #ww-cloud-close{background:#a83d35;color:white}
    #ww-cloud-overlay-status{max-width:95vw;text-align:center;color:#e6c982}
    @media(max-width:600px){#ww-cloud-video{max-height:calc(100dvh - 150px)}#ww-cloud-toolbar button{padding:12px 10px}}
  `;
  document.head.appendChild(style);

  const launch = document.createElement("button");
  launch.id = "ww-cloud-play";
  launch.type = "button";
  launch.textContent = "☁ JOUER EN CLOUD";
  const status = document.createElement("p");
  status.id = "ww-cloud-status";
  status.textContent = "Streaming distant : connexion à un serveur GPU nécessaire. Le jeu local reste disponible.";
  const modes = document.getElementById("modes");
  if (modes) menu.insertBefore(status, modes);
  if (modes) menu.insertBefore(launch, modes);
  else menu.append(launch, status);

  const overlay = document.createElement("section");
  overlay.id = "ww-cloud-overlay";
  overlay.setAttribute("aria-label", "Partie Warworld en cloud");
  const video = document.createElement("video");
  video.id = "ww-cloud-video";
  video.autoplay = true;
  video.playsInline = true;
  video.muted = true;
  const overlayStatus = document.createElement("div");
  overlayStatus.id = "ww-cloud-overlay-status";
  overlayStatus.textContent = "Préparation de la session…";
  const toolbar = document.createElement("div");
  toolbar.id = "ww-cloud-toolbar";
  const control = (label, kind, value) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.addEventListener("pointerdown", event => {
      event.preventDefault();
      cloud?.sendInput({ kind: "button", button: value, pressed: true });
    });
    const release = event => {
      event.preventDefault();
      cloud?.sendInput({ kind: "button", button: value, pressed: false });
    };
    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("pointerleave", release);
    return button;
  };
  toolbar.append(
    control("TIR", "button", "fire"),
    control("SAUT", "button", "jump"),
    control("RECHARGER", "button", "reload"),
    control("GRENADE", "button", "grenade")
  );
  const close = document.createElement("button");
  close.id = "ww-cloud-close";
  close.type = "button";
  close.textContent = "QUITTER LE CLOUD";
  toolbar.appendChild(close);
  overlay.append(video, overlayStatus, toolbar);
  document.body.appendChild(overlay);

  let cloud = null;
  let previousPointer = null;
  let keyHandler = null;
  let keyUpHandler = null;
  let pointerMoveHandler = null;
  let pointerDownHandler = null;
  let pointerUpHandler = null;

  function setStatus(message) {
    status.textContent = message;
    overlayStatus.textContent = message;
  }
  function detachInput() {
    if (keyHandler) window.removeEventListener("keydown", keyHandler);
    if (keyUpHandler) window.removeEventListener("keyup", keyUpHandler);
    if (pointerMoveHandler) video.removeEventListener("pointermove", pointerMoveHandler);
    if (pointerDownHandler) video.removeEventListener("pointerdown", pointerDownHandler);
    if (pointerUpHandler) video.removeEventListener("pointerup", pointerUpHandler);
    keyHandler = keyUpHandler = pointerMoveHandler = pointerDownHandler = pointerUpHandler = null;
    previousPointer = null;
    if (document.pointerLockElement === video) document.exitPointerLock?.();
  }
  function attachInput() {
    keyHandler = event => {
      if (["w","a","s","d","z","q","s","shift"," ","r","g","1","2","3"].includes(event.key.toLowerCase())) {
        event.preventDefault();
        cloud?.sendInput({ kind: "key", key: event.key.toLowerCase(), pressed: true });
      }
    };
    keyUpHandler = event => {
      cloud?.sendInput({ kind: "key", key: event.key.toLowerCase(), pressed: false });
    };
    pointerMoveHandler = event => {
      if (document.pointerLockElement === video) {
        if (event.movementX || event.movementY) cloud?.sendInput({ kind: "look", x: event.movementX / 120, y: event.movementY / 120 });
        return;
      }
      if (!previousPointer) { previousPointer = { x: event.clientX, y: event.clientY }; return; }
      const dx = event.clientX - previousPointer.x;
      const dy = event.clientY - previousPointer.y;
      previousPointer = { x: event.clientX, y: event.clientY };
      const rect = video.getBoundingClientRect();
      if (event.clientX < rect.left + rect.width * 0.45) {
        cloud?.sendInput({ kind: "move", x: Math.max(-1, Math.min(1, dx / 30)), y: Math.max(-1, Math.min(1, dy / 30)) });
      } else {
        cloud?.sendInput({ kind: "look", x: dx / 100, y: dy / 100 });
      }
    };
    pointerDownHandler = event => {
      previousPointer = { x: event.clientX, y: event.clientY };
      if (event.pointerType === "mouse" && !("ontouchstart" in window)) video.requestPointerLock?.();
    };
    pointerUpHandler = () => {
      previousPointer = null;
      cloud?.sendInput({ kind: "move", x: 0, y: 0 });
    };
    window.addEventListener("keydown", keyHandler, { passive: false });
    window.addEventListener("keyup", keyUpHandler);
    video.addEventListener("pointermove", pointerMoveHandler);
    video.addEventListener("pointerdown", pointerDownHandler);
    video.addEventListener("pointerup", pointerUpHandler);
  }

  async function stopCloud() {
    if (!cloud) { overlay.style.display = "none"; return; }
    close.disabled = true;
    setStatus("Arrêt de la session cloud…");
    detachInput();
    try {
      await cloud.stop();
      cloud = null;
      overlay.style.display = "none";
      setStatus("Session cloud terminée. Tu peux continuer en jeu local.");
    } catch (error) {
      setStatus(error.message || "Impossible d'arrêter la session. Réessaie.");
    } finally {
      close.disabled = false;
    }
  }

  launch.addEventListener("click", async () => {
    if (cloud) { overlay.style.display = "flex"; return; }
    const gatewayUrl = window.WARWORLD_CLOUD_GATEWAY_URL || "";
    if (!gatewayUrl) {
      setStatus("Le serveur Cloud n’est pas encore déployé. Le jeu local reste disponible.");
      return;
    }
    if (!window.WarworldCloudAuth?.getAccessToken) {
      setStatus("Connexion du compte indisponible. Le jeu local reste accessible.");
      return;
    }
    overlay.style.display = "flex";
    launch.disabled = true;
    setStatus("Connexion au serveur GPU…");
    try {
      cloud = new WarworldCloudController({
        gatewayUrl,
        getAccessToken: () => window.WarworldCloudAuth.getAccessToken(),
        video,
        onState: state => setStatus(state === "connected" ? "Connecté au serveur de jeu." : "État cloud : " + state),
        onError: error => setStatus(error.message || "Erreur de connexion cloud.")
      });
      const client = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) ? "android" : "web";
      await cloud.start({ client, quality: "auto" });
      attachInput();
      setStatus("Connecté. PC : ZQSD/WASD, souris, R, G. Mobile : glisse pour viser, boutons pour agir.");
    } catch (error) {
      cloud = null;
      overlay.style.display = "none";
      setStatus(error.message || "Serveur GPU indisponible. Le jeu local reste accessible.");
    } finally {
      launch.disabled = false;
    }
  });
  close.addEventListener("click", stopCloud);
}
