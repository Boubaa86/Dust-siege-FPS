import { WarworldWebRTCPlayer } from "./webrtc-player.mjs";
import { WarworldWebSocketSignaling } from "./websocket-signaling.mjs";

export class WarworldCloudController {
  constructor({
    gatewayUrl,
    getAccessToken,
    video,
    onState = () => {},
    onError = () => {},
    fetchImpl = globalThis.fetch,
    WebSocketImpl = globalThis.WebSocket,
    rtcFactory
  } = {}) {
    if (!gatewayUrl) throw new TypeError("Cloud gateway URL is required");
    if (typeof getAccessToken !== "function") throw new TypeError("A signed-in access-token callback is required");
    if (!video) throw new TypeError("A video element is required");
    if (typeof fetchImpl !== "function") throw new TypeError("Fetch is not available");
    this.gatewayUrl = new URL(gatewayUrl).origin;
    this.getAccessToken = getAccessToken;
    this.video = video;
    this.onState = onState;
    this.onError = onError;
    this.fetchImpl = fetchImpl;
    this.WebSocketImpl = WebSocketImpl;
    this.rtcFactory = rtcFactory;
    this.player = null;
    this.sessionId = null;
    this.accessToken = null;
    this.busy = false;
  }

  async request(url, options = {}) {
    const response = await this.fetchImpl(url, {
      ...options,
      signal: options.signal || AbortSignal.timeout(12000)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Warworld Cloud request failed");
    return data;
  }

  async start({ client = "web", quality = "auto" } = {}) {
    if (this.busy || this.sessionId) throw new Error("A cloud session is already starting or active");
    this.busy = true;
    this.onState("starting");
    try {
      const accessToken = await this.getAccessToken();
      if (typeof accessToken !== "string" || accessToken.length < 20) {
        throw new Error("Connecte-toi à ton compte WARWORLD avant de lancer le cloud.");
      }
      this.accessToken = accessToken;
      const session = await this.request(this.gatewayUrl + "/api/cloud/sessions", {
        method: "POST",
        headers: {
          authorization: "Bearer " + accessToken,
          "content-type": "application/json"
        },
        body: JSON.stringify({
          client: client === "android" ? "android" : "web",
          quality: ["auto", "1080p60"].includes(quality) ? quality : "auto"
        })
      });
      if (!session.sessionId || !/^wss:\/\//i.test(String(session.signalingUrl || "")) ||
          typeof session.sessionToken !== "string" || session.sessionToken.length < 24) {
        throw new Error("Le fournisseur cloud a renvoyé une session incomplète.");
      }
      this.sessionId = session.sessionId;
      const signalingHttpOrigin = new URL(session.signalingUrl.replace(/^wss:/i, "https:")).origin;
      const ice = await this.request(signalingHttpOrigin + "/v1/ice-config", {
        headers: { authorization: "Bearer " + session.sessionToken }
      });
      const signaling = new WarworldWebSocketSignaling(session.signalingUrl, {
        WebSocketImpl: this.WebSocketImpl
      });
      this.player = new WarworldWebRTCPlayer(this.video, signaling, {
        onState: state => this.onState(state),
        onError: error => this.onError(error),
        rtcFactory: this.rtcFactory
      });
      await this.player.start({
        sessionToken: session.sessionToken,
        iceServers: Array.isArray(ice.iceServers) ? ice.iceServers : []
      });
      this.onState("connecting");
      return { sessionId: this.sessionId, expiresAt: session.expiresAt || null };
    } catch (error) {
      await this.cleanupFailedStart();
      this.onError(error);
      throw error;
    } finally {
      this.busy = false;
    }
  }

  async cleanupFailedStart() {
    try { await this.player?.stop(); } catch {}
    this.player = null;
    if (this.sessionId && this.accessToken) {
      try {
        await this.request(this.gatewayUrl + "/api/cloud/sessions/" + encodeURIComponent(this.sessionId), {
          method: "DELETE",
          headers: { authorization: "Bearer " + this.accessToken }
        });
      } catch {}
    }
    this.sessionId = null;
    this.onState("closed");
  }

  sendInput(input) {
    return this.player?.sendInput(input) || false;
  }

  async stop() {
    if (this.busy) throw new Error("Cloud session is still starting");
    if (!this.sessionId) return;
    this.busy = true;
    const sessionId = this.sessionId;
    try {
      await this.player?.stop();
      this.player = null;
      await this.request(this.gatewayUrl + "/api/cloud/sessions/" + encodeURIComponent(sessionId), {
        method: "DELETE",
        headers: { authorization: "Bearer " + this.accessToken }
      });
      this.sessionId = null;
      this.onState("closed");
    } catch (error) {
      this.onError(error);
      throw error;
    } finally {
      this.busy = false;
    }
  }
}
