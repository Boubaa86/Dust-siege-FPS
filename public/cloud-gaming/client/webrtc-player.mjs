const INPUT_KINDS = new Set(["move", "look", "button", "key", "touch"]);
const MAX_INPUT_BYTES = 2048;

export class WarworldWebRTCPlayer {
  constructor(video, signaling, { onState = () => {}, onError = () => {}, rtcFactory } = {}) {
    if (!video) throw new TypeError("A video element is required");
    if (!signaling || typeof signaling.connect !== "function" ||
        typeof signaling.send !== "function" || typeof signaling.onMessage !== "function") {
      throw new TypeError("A compatible signaling adapter is required");
    }
    this.video = video;
    this.signaling = signaling;
    this.onState = onState;
    this.onError = onError;
    this.rtcFactory = rtcFactory || ((config) => new RTCPeerConnection(config));
    this.pc = null;
    this.inputChannel = null;
    this.closed = false;
    this.remoteDescriptionReady = false;
    this.pendingCandidates = [];
    this.unsubscribe = null;
  }

  async start({ sessionToken, iceServers = [] } = {}) {
    if (!sessionToken || typeof sessionToken !== "string") {
      throw new TypeError("A short-lived session token is required");
    }
    if (this.pc) throw new Error("Player already started");
    this.closed = false;
    try {
      await this.signaling.connect({ sessionToken });
      this.pc = this.rtcFactory({ iceServers });
      this.pc.ontrack = (event) => {
        const stream = event.streams && event.streams[0];
        if (stream) {
          this.video.srcObject = stream;
          const playResult = this.video.play?.();
          if (playResult && typeof playResult.catch === "function") {
            playResult.catch((error) => this.onError(error));
          }
        }
      };
      this.pc.onicecandidate = ({ candidate }) => {
        if (candidate && !this.closed) {
          this.signaling.send({ type: "ice-candidate", candidate });
        }
      };
      this.pc.onconnectionstatechange = () => {
        this.onState(this.pc?.connectionState || "closed");
      };
      this.inputChannel = this.pc.createDataChannel("warworld-input", { ordered: true });
      this.unsubscribe = this.signaling.onMessage((message) => {
        this.handleSignal(message).catch((error) => this.onError(error));
      });
      this.onState("connecting");
    } catch (error) {
      await this.stop();
      throw error;
    }
  }

  async handleSignal(message) {
    if (!this.pc || this.closed || !message || typeof message.type !== "string") return;
    if (message.type === "offer" || message.type === "answer") {
      if (!message.description || !["offer", "answer"].includes(message.description.type)) {
        throw new TypeError("Invalid WebRTC session description");
      }
      await this.pc.setRemoteDescription(message.description);
      this.remoteDescriptionReady = true;
      for (const candidate of this.pendingCandidates.splice(0)) {
        await this.pc.addIceCandidate(candidate);
      }
      if (message.description.type === "offer") {
        const answer = await this.pc.createAnswer();
        await this.pc.setLocalDescription(answer);
        await this.signaling.send({ type: "answer", description: this.pc.localDescription });
      }
      return;
    }
    if (message.type === "ice-candidate" && message.candidate) {
      if (this.remoteDescriptionReady) await this.pc.addIceCandidate(message.candidate);
      else this.pendingCandidates.push(message.candidate);
    }
  }

  sendInput(input) {
    if (!input || typeof input !== "object" || !INPUT_KINDS.has(input.kind)) return false;
    let encoded;
    try { encoded = JSON.stringify(input); } catch { return false; }
    if (encoded.length > MAX_INPUT_BYTES || !this.inputChannel || this.inputChannel.readyState !== "open") {
      return false;
    }
    this.inputChannel.send(encoded);
    return true;
  }

  async stop() {
    this.closed = true;
    if (typeof this.unsubscribe === "function") this.unsubscribe();
    this.unsubscribe = null;
    try { this.inputChannel?.close(); } catch {}
    this.inputChannel = null;
    if (this.pc) {
      this.pc.ontrack = null;
      this.pc.onicecandidate = null;
      this.pc.onconnectionstatechange = null;
      try { this.pc.close(); } catch {}
    }
    this.pc = null;
    this.remoteDescriptionReady = false;
    this.pendingCandidates = [];
    this.video.srcObject = null;
    try { await this.signaling.close?.(); } catch (error) { this.onError(error); }
    this.onState("closed");
  }
}
