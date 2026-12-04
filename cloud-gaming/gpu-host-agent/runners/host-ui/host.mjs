const status = document.getElementById("status");
const panel = document.getElementById("panel");
const startButton = document.getElementById("start");
const gameFrame = document.getElementById("game");
const bootstrapResponse = await fetch("/api/bootstrap", { cache: "no-store" });
if (!bootstrapResponse.ok) throw new Error("Session hôte indisponible ou déjà utilisée");
const bootstrap = await bootstrapResponse.json();
const gameOrigin = new URL(bootstrap.gameUrl).origin;
gameFrame.src = bootstrap.gameUrl;

const secretBytes = new Uint8Array(24);
crypto.getRandomValues(secretBytes);
const controlSecret = Array.from(secretBytes, byte => byte.toString(16).padStart(2, "0")).join("");
let gameReady = false;
const pendingInputs = [];
function initGameFrame() {
  if (!gameFrame.contentWindow) return;
  gameFrame.contentWindow.postMessage({ type: "warworld-host-init", secret: controlSecret }, gameOrigin);
}
gameFrame.addEventListener("load", () => {
  gameReady = false;
  initGameFrame();
  let attempts = 0;
  const retry = setInterval(() => {
    if (gameReady || attempts++ > 20) return clearInterval(retry);
    initGameFrame();
  }, 300);
});
window.addEventListener("message", event => {
  if (event.source !== gameFrame.contentWindow || event.origin !== gameOrigin) return;
  if (event.data?.type === "warworld-host-ready" && event.data.secret === controlSecret) {
    gameReady = true;
    while (pendingInputs.length) sendInputToGame(pendingInputs.shift());
    status.textContent = "Jeu prêt. En attente du joueur distant…";
  }
});
function sendInputToGame(input) {
  if (!gameReady) {
    if (pendingInputs.length < 64) pendingInputs.push(input);
    return;
  }
  gameFrame.contentWindow.postMessage({
    type: "warworld-cloud-input",
    secret: controlSecret,
    input
  }, gameOrigin);
}

let socket = null;
let peer = null;
let stream = null;
let peerReady = false;
let streamStarted = false;
let offerSent = false;
let queuedIce = [];
function sendSignal(message) {
  if (socket && socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
}
function ensurePeer() {
  if (peer) return peer;
  peer = new RTCPeerConnection({ iceServers: bootstrap.iceServers || [] });
  peer.onicecandidate = event => {
    if (event.candidate) sendSignal({ type: "ice-candidate", candidate: event.candidate });
  };
  peer.ondatachannel = event => {
    const channel = event.channel;
    channel.onmessage = messageEvent => {
      try {
        const input = JSON.parse(messageEvent.data);
        if (input && ["key", "look", "move", "button", "touch"].includes(input.kind)) sendInputToGame(input);
      } catch {}
    };
  };
  peer.onconnectionstatechange = () => {
    status.textContent = "WebRTC : " + peer.connectionState;
  };
  return peer;
}
async function maybeCreateOffer() {
  if (!streamStarted || !peerReady || offerSent) return;
  const pc = ensurePeer();
  offerSent = true;
  try {
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    sendSignal({ type: "offer", sdp: pc.localDescription.sdp });
    status.textContent = "Offre envoyée. Connexion du joueur…";
  } catch (error) {
    offerSent = false;
    status.textContent = error.message || "Impossible de démarrer WebRTC.";
  }
}

socket = new WebSocket(bootstrap.signalingUrl);
socket.addEventListener("open", () => {
  socket.send(JSON.stringify({ type: "authenticate", sessionToken: bootstrap.hostToken }));
});
socket.addEventListener("message", async event => {
  let message;
  try { message = JSON.parse(event.data); } catch { return; }
  if (message.type === "authenticated") {
    peerReady = Number(message.peerCount || 0) >= 2;
    status.textContent = peerReady ? "Joueur connecté. Appuie sur démarrer." : "Hôte connecté. En attente du joueur…";
    await maybeCreateOffer();
  } else if (message.type === "peer-joined") {
    peerReady = true;
    status.textContent = "Joueur trouvé. Préparation du stream…";
    await maybeCreateOffer();
  } else if (message.type === "answer" && peer) {
    await peer.setRemoteDescription({ type: "answer", sdp: message.sdp });
    for (const candidate of queuedIce) await peer.addIceCandidate(candidate);
    queuedIce = [];
    status.textContent = "Le joueur est connecté.";
  } else if (message.type === "ice-candidate" && peer && message.candidate) {
    if (peer.remoteDescription) await peer.addIceCandidate(message.candidate);
    else queuedIce.push(message.candidate);
  } else if (message.type === "closed") {
    status.textContent = "Session terminée.";
  }
});
socket.addEventListener("close", () => { status.textContent = "Connexion de signalisation fermée."; });
socket.addEventListener("error", () => { status.textContent = "Erreur de connexion au serveur de signalisation."; });

startButton.addEventListener("click", async () => {
  startButton.disabled = true;
  status.textContent = "Choisis cet onglet dans la fenêtre de partage…";
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: { ideal: 60, max: 60 } },
      audio: false
    });
    const pc = ensurePeer();
    for (const track of stream.getTracks()) pc.addTrack(track, stream);
    streamStarted = true;
    stream.getVideoTracks()[0].addEventListener("ended", () => {
      status.textContent = "Le partage d’écran est arrêté. Relance le partage pour continuer.";
      streamStarted = false;
    });
    panel.style.display = "none";
    await maybeCreateOffer();
    status.textContent = peerReady ? "Partage actif. Connexion WebRTC…" : "Partage actif. En attente du joueur distant…";
  } catch (error) {
    startButton.disabled = false;
    status.textContent = error.message || "Le partage d’écran a été annulé.";
  }
});
