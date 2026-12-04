const MAX_MESSAGE_BYTES = 16 * 1024;
const ALLOWED_TYPES = new Set(["offer", "answer", "ice-candidate"]);

function isAllowedSignalingUrl(value) {
  let url;
  try { url = new URL(value); } catch { return false; }
  return url.protocol === "wss:" ||
    (url.protocol === "ws:" && ["localhost", "127.0.0.1", "::1"].includes(url.hostname));
}

export class WarworldWebSocketSignaling {
  constructor(url, { WebSocketImpl = globalThis.WebSocket, timeoutMs = 10000 } = {}) {
    if (!isAllowedSignalingUrl(url)) {
      throw new TypeError("Signaling URL must use WSS (WS is allowed only on localhost)");
    }
    if (typeof WebSocketImpl !== "function") throw new TypeError("WebSocket is not available");
    this.url = url;
    this.WebSocketImpl = WebSocketImpl;
    this.timeoutMs = Math.max(1000, Math.min(30000, Number(timeoutMs) || 10000));
    this.socket = null;
    this.handler = null;
    this.pendingMessages = [];
    this.openPromise = null;
    this.authenticated = false;
    this.heartbeatTimer = null;
  }

  connect({ sessionToken } = {}) {
    if (!sessionToken || typeof sessionToken !== "string" || sessionToken.length > 2048) {
      return Promise.reject(new TypeError("A valid short-lived session token is required"));
    }
    if (this.openPromise) return this.openPromise;
    this.openPromise = new Promise((resolve, reject) => {
      const socket = new this.WebSocketImpl(this.url);
      this.socket = socket;
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          try { socket.close(); } catch {}
          reject(new Error("Signaling connection timed out"));
        }
      }, this.timeoutMs);
      const cleanup = () => clearTimeout(timer);
      socket.addEventListener("open", () => {
        if (settled) return;
        try {
          socket.send(JSON.stringify({ type: "authenticate", sessionToken }));
        } catch (error) {
          settled = true;
          cleanup();
          reject(error);
        }
      });
      socket.addEventListener("message", (event) => {
        let message;
        try {
          if (typeof event.data !== "string" || event.data.length > MAX_MESSAGE_BYTES) {
            throw new Error("Invalid signaling message size");
          }
          message = JSON.parse(event.data);
        } catch (error) {
          if (!settled) {
            settled = true;
            cleanup();
            reject(error);
          } else if (this.handler) {
            this.handler({ type: "protocol-error", error: "Invalid signaling payload" });
          }
          return;
        }
        if (!settled && message?.type === "authenticated" && message.ok === true) {
          settled = true;
          this.authenticated = true;
          cleanup();
          this.heartbeatTimer = setInterval(() => {
            if (this.authenticated && this.socket && this.socket.readyState === 1) {
              try { this.socket.send(JSON.stringify({ type: "ping" })); } catch {}
            }
          }, 30000);
          resolve();
          return;
        }
        if (!settled && message?.type === "authenticated" && message.ok !== true) {
          settled = true;
          cleanup();
          reject(new Error("Signaling authentication rejected"));
          try { socket.close(); } catch {}
          return;
        }
        if (message?.type === "pong") return;
        if (ALLOWED_TYPES.has(message?.type)) {
          if (this.handler) this.handler(message);
          else if (this.pendingMessages.length < 32) this.pendingMessages.push(message);
        }
      });
      socket.addEventListener("error", () => {
        if (!settled) {
          settled = true;
          cleanup();
          reject(new Error("Signaling WebSocket failed"));
        }
      });
      socket.addEventListener("close", () => {
        this.authenticated = false;
        if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
        this.heartbeatTimer = null;
        this.openPromise = null;
        if (!settled) {
          settled = true;
          cleanup();
          reject(new Error("Signaling WebSocket closed before authentication"));
        }
        if (this.handler) this.handler({ type: "closed" });
      });
    });
    return this.openPromise;
  }

  send(message) {
    if (!this.authenticated || !this.socket || this.socket.readyState !== 1) {
      throw new Error("Signaling socket is not authenticated");
    }
    if (!message || !ALLOWED_TYPES.has(message.type)) {
      throw new TypeError("Unsupported signaling message");
    }
    const encoded = JSON.stringify(message);
    if (encoded.length > MAX_MESSAGE_BYTES) throw new RangeError("Signaling message too large");
    this.socket.send(encoded);
  }

  onMessage(handler) {
    if (typeof handler !== "function") throw new TypeError("Message handler must be a function");
    this.handler = handler;
    for (const message of this.pendingMessages.splice(0)) handler(message);
    return () => { if (this.handler === handler) this.handler = null; };
  }

  close() {
    this.authenticated = false;
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = null;
    this.handler = null;
    this.openPromise = null;
    if (this.socket) {
      const socket = this.socket;
      this.socket = null;
      try { socket.close(1000, "Session ended"); } catch {}
    }
  }
}
