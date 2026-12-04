import assert from "node:assert/strict";
import { WarworldWebSocketSignaling } from "./websocket-signaling.mjs";

class FakeWebSocket {
  static instances = [];
  constructor(url) {
    this.url = url;
    this.readyState = 0;
    this.listeners = {};
    this.sent = [];
    FakeWebSocket.instances.push(this);
  }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  emit(type, event = {}) { for (const fn of this.listeners[type] || []) fn(event); }
  send(value) { this.sent.push(value); }
  close() { this.readyState = 3; this.emit("close"); }
  open() { this.readyState = 1; this.emit("open"); }
  message(value) { this.emit("message", { data: JSON.stringify(value) }); }
}

assert.throws(() => new WarworldWebSocketSignaling("ws://example.com", { WebSocketImpl: FakeWebSocket }), /WSS/);
assert.throws(() => new WarworldWebSocketSignaling("https://example.com", { WebSocketImpl: FakeWebSocket }), /WSS/);
const signal = new WarworldWebSocketSignaling("wss://signal.example.test/session", { WebSocketImpl: FakeWebSocket });
const received = [];
signal.onMessage((message) => received.push(message));
const connected = signal.connect({ sessionToken: "synthetic-short-lived-token" });
const socket = FakeWebSocket.instances.at(-1);
socket.open();
assert.equal(JSON.parse(socket.sent[0]).type, "authenticate");
socket.message({ type: "authenticated", ok: true });
await connected;
signal.send({ type: "offer", description: { type: "offer", sdp: "fake" } });
assert.equal(JSON.parse(socket.sent[1]).type, "offer");
socket.message({ type: "ice-candidate", candidate: { candidate: "candidate:1" } });
socket.message({ type: "admin-command", value: "ignored" });
assert.equal(received.length, 1);
assert.throws(() => signal.send({ type: "admin-command" }), /Unsupported/);
signal.close();
assert.equal(socket.readyState, 3);
console.log("Warworld WebSocket signaling adapter tests passed (mock socket only).");
