import http from "node:http";
import { createHmac, timingSafeEqual } from "node:crypto";
import { verifySupabaseUser, issueSessionTokens, isProviderKeyValid } from "./session-auth.mjs";
import { WebSocketServer, WebSocket } from "ws";

const PORT = Number(process.env.PORT || 8787);
const SECRET = process.env.WARWORLD_SIGNALING_SECRET || "";
const PROVIDER_KEY = process.env.WARWORLD_PROVIDER_KEY || "";
const SUPABASE_URL = process.env.SUPABASE_URL || "";
const SUPABASE_PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || "";
const PUBLIC_SIGNALING_URL = (process.env.WARWORLD_PUBLIC_SIGNALING_URL || "").replace(/\/$/, "");
const TURN_URLS = (process.env.WARWORLD_TURN_URLS || "").split(",").map(x=>x.trim()).filter(Boolean);
const TURN_SECRET = process.env.WARWORLD_TURN_SHARED_SECRET || "";
const TURN_TTL = Math.min(3600, Math.max(300, Number(process.env.WARWORLD_TURN_TTL_SECONDS || 1800)));
const ORIGINS = new Set((process.env.WARWORLD_SIGNALING_ORIGINS || "").split(",").map(x=>x.trim()).filter(Boolean));
const MAX_BYTES = 16 * 1024;
const MAX_PEERS = 2;
const rooms = new Map();
const counters = new Map();
const sessionTimers = new Map();

function verifyToken(token) {
  if (!SECRET || typeof token !== "string" || token.length > 4096) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  const expected = createHmac("sha256", SECRET).update(payload).digest("base64url");
  const a = Buffer.from(signature), b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a,b)) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload,"base64url").toString("utf8"));
    if (!claims || typeof claims.sessionId !== "string" || !/^[A-Za-z0-9_-]{1,100}$/.test(claims.sessionId)) return null;
    if (!["player", "host"].includes(claims.peerId)) return null;
    if (!Number.isInteger(claims.exp) || claims.exp <= Math.floor(Date.now()/1000) || claims.exp > Math.floor(Date.now()/1000)+3600) return null;
    if (!sessionTimers.has(claims.sessionId)) return null;
    return claims;
  } catch { return null; }
}
function send(ws, data) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
}
function allowedOrigin(origin) {
  return !origin || ORIGINS.has(origin) || /^http:\/\/(127\.0\.0\.1|localhost):3210$/.test(origin);
}
function rateOk(key) {
  const now=Date.now(), item=counters.get(key);
  if (!item || now-item.start>60000) { counters.set(key,{start:now,count:1}); return true; }
  item.count++; return item.count<=90;
}
function sendHttp(res,status,data,origin) {
  const headers={"content-type":"application/json","cache-control":"no-store","x-content-type-options":"nosniff"};
  if(origin && ORIGINS.has(origin)) { headers["access-control-allow-origin"]=origin; headers.vary="Origin"; }
  res.writeHead(status,headers); res.end(JSON.stringify(data));
}
function bearer(req) {
  const value=String(req.headers.authorization||"");
  return /^Bearer\s+/i.test(value) ? value.replace(/^Bearer\s+/i,"").trim() : "";
}
function signalingUrl() {
  try {
    const publicUrl = new URL(PUBLIC_SIGNALING_URL);
    if (publicUrl.protocol !== "https:") return null;
    publicUrl.protocol = "wss:";
    return publicUrl.origin + "/signal";
  } catch { return null; }
}
function createProviderSession(userId) {
  if (!SECRET || !PUBLIC_SIGNALING_URL) return null;
  const url = signalingUrl();
  if (!url) return null;
  const tokens = issueSessionTokens({ userId, secret: SECRET, ttlSeconds: 1800 });
  const timer = setTimeout(() => revokeProviderSession(tokens.sessionId), Math.max(1000, (tokens.expiresAt * 1000) - Date.now()));
  timer.unref?.();
  sessionTimers.set(tokens.sessionId, timer);
  return {
    sessionId: tokens.sessionId,
    signalingUrl: url,
    playerToken: tokens.playerToken,
    hostToken: tokens.hostToken,
    expiresAt: tokens.expiresAt,
    userId
  };
}
function revokeProviderSession(sessionId) {
  const timer = sessionTimers.get(sessionId);
  if (timer) clearTimeout(timer);
  sessionTimers.delete(sessionId);
  const room = rooms.get(sessionId);
  if (room) {
    for (const peer of room.values()) {
      try { peer.close(4001, "Session ended"); } catch {}
    }
    rooms.delete(sessionId);
  }
  return true;
}
function readJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", chunk => {
      size += chunk.length;
      if (size > 4096) {
        reject(new Error("Request body too large"));
        req.destroy();
      } else chunks.push(chunk);
    });
    req.on("end", () => {
      try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {}); }
      catch { reject(new Error("Invalid JSON")); }
    });
    req.on("error", reject);
  });
}
function makeIceServers(claims) {
  const servers=[{urls:["stun:stun.l.google.com:19302"]}];
  if(TURN_URLS.length && TURN_SECRET) {
    const expires=Math.floor(Date.now()/1000)+TURN_TTL;
    const username=expires+":"+claims.sessionId;
    const credential=createHmac("sha1",TURN_SECRET).update(username).digest("base64");
    servers.push({urls:TURN_URLS,username,credential});
  }
  return {iceServers:servers,turnAvailable:TURN_URLS.length>0 && Boolean(TURN_SECRET),expiresInSeconds:TURN_TTL};
}
const server=http.createServer(async(req,res)=>{
  const origin=req.headers.origin;
  if(origin && !allowedOrigin(origin)) return sendHttp(res,403,{error:"Origin not allowed"});
  if(req.method==="OPTIONS") {
    if(origin) res.setHeader("access-control-allow-origin",origin);
    res.setHeader("access-control-allow-methods","GET, POST, OPTIONS");
    res.setHeader("access-control-allow-headers","authorization, content-type, x-warworld-provider-key");
    res.setHeader("access-control-max-age","600");
    res.writeHead(204,{"cache-control":"no-store"}); return res.end();
  }
  if(req.method==="GET" && req.url==="/health") {
    return sendHttp(res,200,{ok:true,service:"warworld-signaling",rooms:rooms.size},origin);
  }
  if(req.method==="POST" && req.url==="/v1/sessions") {
    if(!isProviderKeyValid(req.headers["x-warworld-provider-key"],PROVIDER_KEY)) {
      return sendHttp(res,401,{error:"Provider authentication required"},origin);
    }
    const accessToken=bearer(req);
    const user=await verifySupabaseUser(accessToken,{url:SUPABASE_URL,publishableKey:SUPABASE_PUBLISHABLE_KEY});
    if(!user) return sendHttp(res,401,{error:"Invalid or expired Warworld login"},origin);
    if(!SECRET || !PUBLIC_SIGNALING_URL) return sendHttp(res,503,{error:"Session signing or public signaling URL is not configured"},origin);
    let signalingUrl;
    try {
      const publicUrl=new URL(PUBLIC_SIGNALING_URL);
      if(publicUrl.protocol!=="https:") throw new Error("HTTPS required");
      publicUrl.protocol="wss:";
      signalingUrl=publicUrl.origin+"/signal";
    } catch { return sendHttp(res,503,{error:"Public signaling URL must be a valid HTTPS URL"},origin); }
    const session=createProviderSession(user.id);
    if(!session) return sendHttp(res,503,{error:"Session signing or public signaling URL is not configured"},origin);
    return sendHttp(res,201,session,origin);
  }
  if(req.method==="POST" && req.url==="/v1/provider-sessions") {
    if(!isProviderKeyValid(req.headers["x-warworld-provider-key"],PROVIDER_KEY)) {
      return sendHttp(res,401,{error:"Provider authentication required"},origin);
    }
    let input;
    try { input=await readJson(req); } catch { return sendHttp(res,400,{error:"Invalid or oversized JSON body"},origin); }
    const userId=String(input.userId||"");
    if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) {
      return sendHttp(res,400,{error:"Verified Supabase user ID is required"},origin);
    }
    const session=createProviderSession(userId);
    if(!session) return sendHttp(res,503,{error:"Session signing or public signaling URL is not configured"},origin);
    return sendHttp(res,201,session,origin);
  }
  const revokeMatch=req.url?.match(/^\/v1\/provider-sessions\/([0-9a-f-]{36})$/i);
  if(req.method==="DELETE" && revokeMatch) {
    if(!isProviderKeyValid(req.headers["x-warworld-provider-key"],PROVIDER_KEY)) {
      return sendHttp(res,401,{error:"Provider authentication required"},origin);
    }
    revokeProviderSession(revokeMatch[1]);
    return sendHttp(res,200,{ok:true,sessionId:revokeMatch[1]},origin);
  }
  if(req.method==="GET" && req.url==="/v1/ice-config") {
    const claims=verifyToken(bearer(req));
    if(!claims) return sendHttp(res,401,{error:"Valid cloud session token required"},origin);
    return sendHttp(res,200,makeIceServers(claims),origin);
  }
  return sendHttp(res,404,{error:"Not found"},origin);
});
const wss=new WebSocketServer({noServer:true,maxPayload:MAX_BYTES,perMessageDeflate:false});
server.on("upgrade",(req,socket,head)=>{
  const url=new URL(req.url||"/","http://localhost");
  if(url.pathname!=="/signal" || !allowedOrigin(req.headers.origin)) { socket.write("HTTP/1.1 403 Forbidden\r\n\r\n"); return socket.destroy(); }
  wss.handleUpgrade(req,socket,head,ws=>wss.emit("connection",ws,req));
});
wss.on("connection",ws=>{
  let claims=null, room=null, peerKey=null;
  const authTimer=setTimeout(()=>ws.close(4401,"Authentication timeout"),8000);
  ws.on("message",(raw)=>{
    if(!rateOk(ws._socket?.remoteAddress||"unknown")) return ws.close(4429,"Rate limit");
    if(raw.length>MAX_BYTES) return ws.close(4400,"Message too large");
    let msg; try { msg=JSON.parse(raw.toString()); } catch { return ws.close(4400,"Invalid JSON"); }
    if(!claims) {
      if(msg?.type!=="authenticate") return ws.close(4401,"Authenticate first");
      claims=verifyToken(msg.sessionToken);
      if(!claims) return ws.close(4401,"Invalid session token");
      room=rooms.get(claims.sessionId)||new Map();
      peerKey=claims.peerId;
      if(room.has(peerKey) || room.size>=MAX_PEERS) return ws.close(4409,"Session full");
      rooms.set(claims.sessionId,room); room.set(peerKey,ws); clearTimeout(authTimer);
      ws._warworldClaims=claims;
      send(ws,{type:"authenticated",ok:true,peers:room.size});
      if(room.size===2) for(const [id,peer] of room) if(peer!==ws) send(peer,{type:"peer-joined"});
      return;
    }
    if(msg?.type==="ping") { send(ws,{type:"pong",timestamp:Date.now()}); return; }
    if(msg?.type==="pong") return;
    if(!["offer","answer","ice-candidate"].includes(msg?.type)) return ws.close(4400,"Unsupported message");
    if(msg.type==="offer" || msg.type==="answer") {
      const d=msg.description;
      if(!d || d.type!==msg.type || typeof d.sdp!=="string" || d.sdp.length>12000) return ws.close(4400,"Invalid description");
    }
    if(msg.type==="ice-candidate" && (!msg.candidate || typeof msg.candidate!=="object")) return ws.close(4400,"Invalid ICE candidate");
    for(const [id,peer] of room) if(id!==peerKey) send(peer,msg);
  });
  ws.on("close",()=>{
    clearTimeout(authTimer);
    if(room && peerKey && room.get(peerKey)===ws) {
      room.delete(peerKey);
      for(const peer of room.values()) send(peer,{type:"peer-left"});
      if(room.size===0) rooms.delete(claims.sessionId);
    }
  });
  ws.on("error",()=>{});
});
server.listen(PORT,"0.0.0.0",()=>console.log("Warworld signaling listening on "+PORT));
