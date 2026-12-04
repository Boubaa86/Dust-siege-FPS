import http from "node:http";
import { createHmac, timingSafeEqual } from "node:crypto";
import { WebSocketServer, WebSocket } from "ws";

const PORT = Number(process.env.PORT || 8787);
const SECRET = process.env.WARWORLD_SIGNALING_SECRET || "";
const ORIGINS = new Set((process.env.WARWORLD_SIGNALING_ORIGINS || "").split(",").map(x=>x.trim()).filter(Boolean));
const MAX_BYTES = 16 * 1024;
const MAX_PEERS = 2;
const rooms = new Map();
const counters = new Map();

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
    if (typeof claims.peerId !== "string" || !/^[A-Za-z0-9_-]{1,80}$/.test(claims.peerId)) return null;
    if (!Number.isInteger(claims.exp) || claims.exp <= Math.floor(Date.now()/1000) || claims.exp > Math.floor(Date.now()/1000)+3600) return null;
    return claims;
  } catch { return null; }
}
function send(ws, data) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
}
function allowedOrigin(origin) {
  return !origin || ORIGINS.has(origin);
}
function rateOk(key) {
  const now=Date.now(), item=counters.get(key);
  if (!item || now-item.start>60000) { counters.set(key,{start:now,count:1}); return true; }
  item.count++; return item.count<=90;
}
const server=http.createServer((req,res)=>{
  if (req.method==="GET" && req.url==="/health") {
    res.writeHead(200,{"content-type":"application/json","cache-control":"no-store"});
    return res.end(JSON.stringify({ok:true,service:"warworld-signaling",rooms:rooms.size}));
  }
  res.writeHead(404,{"content-type":"application/json"}); res.end(JSON.stringify({error:"Not found"}));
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
