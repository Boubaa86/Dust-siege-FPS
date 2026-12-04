import assert from "node:assert/strict";
import { WarworldCloudController } from "./warworld-cloud-controller.mjs";

class FakeChannel {
  readyState = "open";
  sent = [];
  send(value) { this.sent.push(value); }
  close() { this.readyState = "closed"; }
}
class FakePeer {
  connectionState = "new";
  channel = new FakeChannel();
  createDataChannel() { return this.channel; }
  async setRemoteDescription(value) { this.remote = value; }
  async createAnswer() { return { type: "answer", sdp: "test-answer" }; }
  async setLocalDescription(value) { this.localDescription = value; }
  async addIceCandidate() {}
  close() { this.connectionState = "closed"; }
}
class FakeWebSocket {
  static instances = [];
  constructor(url) {
    this.url = url;
    this.readyState = 0;
    this.listeners = {};
    this.sent = [];
    FakeWebSocket.instances.push(this);
    queueMicrotask(() => {
      this.readyState = 1;
      this.emit("open");
      this.message({ type: "authenticated", ok: true });
    });
  }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  emit(type, event = {}) { for (const fn of this.listeners[type] || []) fn(event); }
  send(value) { this.sent.push(value); }
  close() { this.readyState = 3; this.emit("close"); }
  message(value) { this.emit("message", { data: JSON.stringify(value) }); }
}

const calls = [];
const fetchImpl = async (url, options = {}) => {
  calls.push({ url: String(url), options });
  if (String(url).endsWith("/api/cloud/sessions") && options.method === "POST") {
    return new Response(JSON.stringify({
      sessionId: "123e4567-e89b-42d3-a456-426614174000",
      signalingUrl: "wss://signal.example.test/signal",
      sessionToken: "a-valid-player-peer-token-with-sufficient-length",
      expiresAt: "2030-01-01T00:00:00.000Z"
    }), { status: 201, headers: { "content-type": "application/json" } });
  }
  if (String(url).endsWith("/v1/ice-config")) {
    return new Response(JSON.stringify({ iceServers: [{ urls: ["stun:stun.example.test:3478"] }] }), { status: 200 });
  }
  if (String(url).includes("/api/cloud/sessions/")) {
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }
  return new Response(JSON.stringify({ error: "Unexpected test request" }), { status: 404 });
};

const video = { srcObject: null, play: async () => {} };
const peer = new FakePeer();
const controller = new WarworldCloudController({
  gatewayUrl: "https://gateway.example.test",
  getAccessToken: async () => "valid-supabase-access-token-for-test",
  video,
  fetchImpl,
  WebSocketImpl: FakeWebSocket,
  rtcFactory: () => peer
});
const started = await controller.start({ client: "web", quality: "auto" });
assert.ok(started.sessionId);
assert.equal(calls[0].options.headers.authorization, "Bearer valid-supabase-access-token-for-test");
assert.equal(calls[1].url, "https://signal.example.test/v1/ice-config");
assert.equal(controller.sendInput({ kind: "look", x: 1, y: -1 }), true);
assert.equal(controller.sendInput({ kind: "root" }), false);
await controller.stop();
assert.equal(controller.sessionId, null);
assert.equal(calls.at(-1).options.method, "DELETE");
assert.equal(video.srcObject, null);
console.log("Warworld cloud controller tests passed with mocked gateway, signaling and WebRTC.");
