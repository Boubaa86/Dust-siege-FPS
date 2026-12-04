import assert from "node:assert/strict";
import { WarworldWebRTCPlayer } from "./webrtc-player.mjs";

class FakeChannel {
  readyState = "open";
  sent = [];
  send(value) { this.sent.push(value); }
  close() { this.readyState = "closed"; }
}
class FakePeer {
  connectionState = "new";
  localDescription = null;
  added = [];
  channel = new FakeChannel();
  createDataChannel() { return this.channel; }
  async setRemoteDescription(value) { this.remote = value; }
  async createAnswer() { return { type: "answer", sdp: "fake-answer" }; }
  async setLocalDescription(value) { this.localDescription = value; }
  async addIceCandidate(value) { this.added.push(value); }
  close() { this.connectionState = "closed"; }
}
const peer = new FakePeer();
let receive;
let connected = false;
let signalingClosed = false;
const sent = [];
const video = { srcObject: null, play: async () => {} };
const player = new WarworldWebRTCPlayer(video, {
  async connect({ sessionToken }) { connected = sessionToken === "synthetic-session-token"; },
  async send(message) { sent.push(message); },
  onMessage(handler) { receive = handler; return () => { receive = null; }; },
  async close() { signalingClosed = true; }
}, { rtcFactory: () => peer });

await assert.rejects(() => player.start(), /session token/);
await player.start({ sessionToken: "synthetic-session-token" });
assert.equal(connected, true);
receive({ type: "ice-candidate", candidate: { candidate: "candidate:1" } });
receive({ type: "offer", description: { type: "offer", sdp: "fake-offer" } });
await new Promise((resolve) => setImmediate(resolve));
assert.equal(peer.added.length, 1, "ICE candidate is queued until the remote offer arrives");
assert.equal(sent[0].type, "answer");
assert.equal(player.sendInput({ kind: "look", x: 0.2, y: -0.1 }), true);
assert.equal(peer.channel.sent.length, 1);
assert.equal(player.sendInput({ kind: "admin-command" }), false);
assert.equal(player.sendInput({ kind: "move", data: "x".repeat(3000) }), false);
await player.stop();
assert.equal(video.srcObject, null);
assert.equal(signalingClosed, true);
assert.equal(peer.channel.readyState, "closed");
console.log("Warworld WebRTC player tests passed (mocked RTC only).");
