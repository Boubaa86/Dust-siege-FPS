import http from 'node:http';

const PORT=Number(process.env.PORT||3000);
const API_BASE=(process.env.TITAN_AI_API_BASE||'https://api.openai.com/v1').replace(/\/+$/,'');
const MODEL=process.env.TITAN_AI_MODEL||'gpt-4o-mini';
const API_KEY=process.env.TITAN_AI_API_KEY||'';
const ALLOWED_ORIGINS=new Set((process.env.TITAN_ALLOWED_ORIGINS||'https://warworld-engine-studio.onrender.com,https://appassets.androidplatform.net').split(',').map(x=>x.trim()).filter(Boolean));
const WINDOW_MS=60_000, MAX_REQUESTS=18, MAX_BODY=32_000;
const rate=new Map();
const json=(res,status,data)=>{res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});res.end(JSON.stringify(data));};
const system=`Tu es TITAN AI, le copilote intégré à TITAN ENGINE, un éditeur 3D indépendant. Réponds en français, avec des étapes concrètes et adaptées à un jeune créateur. Sois clair, positif et précis. Aide sur la création de jeux, modélisation 3D, matériaux PBR, shaders, éclairage, personnages, environnements, optimisation mobile, import GLB et organisation de projet. Ne prétends jamais qu'une opération a été effectuée dans l'éditeur si elle ne l'a pas été. N'invente pas de résultat de génération de maillage : ce service est un assistant textuel et ne produit pas directement de fichier GLB. Donne des recommandations non destructives et demande confirmation avant toute action irréversible.`;
function allowed(origin){return !origin||ALLOWED_ORIGINS.has(origin);}
function rateLimit(ip){const now=Date.now(),entry=rate.get(ip)||{start:now,count:0};if(now-entry.start>WINDOW_MS){entry.start=now;entry.count=0;}entry.count++;rate.set(ip,entry);return entry.count<=MAX_REQUESTS;}
const server=http.createServer(async(req,res)=>{
 const origin=req.headers.origin;
 if(!allowed(origin)){json(res,403,{error:'Origin not allowed'});return;}
 if(origin)res.setHeader('access-control-allow-origin',origin);
 res.setHeader('vary','Origin');res.setHeader('access-control-allow-methods','GET,POST,OPTIONS');res.setHeader('access-control-allow-headers','content-type');
 if(req.method==='OPTIONS'){res.writeHead(204);res.end();return;}
 const url=new URL(req.url,'http://localhost');
 if(req.method==='GET'&&url.pathname==='/health'){json(res,200,{service:'TITAN AI Gateway',status:'online',configured:Boolean(API_KEY),provider:API_KEY?'OpenAI-compatible':'not-configured',model:MODEL,capabilities:['assistant','prompt-refinement','material-guidance','character-design','scene-planning','asset-analysis']});return;}
 if(req.method!=='POST'||url.pathname!=='/api/chat'){json(res,404,{error:'Not found'});return;}
 if(!origin){json(res,403,{error:'Browser origin required'});return;}
 const ip=(req.headers['x-forwarded-for']||req.socket.remoteAddress||'unknown').toString().split(',')[0].trim();
 if(!rateLimit(ip)){json(res,429,{error:'Trop de requêtes. Réessaie dans une minute.'});return;}
 if(!API_KEY){json(res,503,{error:'TITAN AI attend la configuration sécurisée de la clé API sur le serveur.'});return;}
 let raw='';try{for await(const chunk of req){raw+=chunk;if(raw.length>MAX_BODY){json(res,413,{error:'Message trop volumineux.'});return;}}}catch{json(res,400,{error:'Requête illisible.'});return;}
 let body;try{body=JSON.parse(raw);}catch{json(res,400,{error:'JSON invalide.'});return;}
 const messages=Array.isArray(body.messages)?body.messages.slice(-12):[];
 if(!messages.length||messages.some(m=>!m||!['user','assistant'].includes(m.role)||typeof m.content!=='string'||m.content.length>6000)){json(res,400,{error:'Messages invalides.'});return;}
 const task=typeof body.task==='string'?body.task.slice(0,40):'assistant';
 const context=typeof body.context==='string'?body.context.slice(0,3000):'';
 const taskHint={prompt:'Aide à améliorer un prompt de création 3D. Donne un prompt final détaillé, puis des paramètres techniques utiles.',material:'Propose un matériau PBR cohérent, ses valeurs indicatives et comment le régler dans un éditeur 3D.',character:'Aide à concevoir un personnage modulaire : silhouette, proportions, matériaux, pièces, rig et LOD.',scene:'Aide à planifier une scène 3D avec composition, éclairage, assets et budget de performance.',analysis:'Analyse les informations fournies, distingue les faits des suppositions et propose des corrections non destructives.'}[task]||'Réponds à la demande de l’utilisateur.';
 try{
  const upstream=await fetch(API_BASE+'/chat/completions',{method:'POST',headers:{'authorization':'Bearer '+API_KEY,'content-type':'application/json'},body:JSON.stringify({model:MODEL,temperature:0.65,max_tokens:1100,messages:[{role:'system',content:system+'\nContexte de l’outil : '+taskHint+'\nContexte du projet : '+context},...messages] }),signal:AbortSignal.timeout(45_000)});
  const data=await upstream.json().catch(()=>({}));
  if(!upstream.ok){json(res,502,{error:'Le fournisseur IA a refusé la requête ('+upstream.status+'). Vérifie sa configuration côté serveur.'});return;}
  const answer=data.choices?.[0]?.message?.content;
  if(typeof answer!=='string'||!answer.trim()){json(res,502,{error:'Le fournisseur IA a renvoyé une réponse vide.'});return;}
  json(res,200,{answer,model:data.model||MODEL,usage:data.usage||null});
 }catch(error){json(res,502,{error:error.name==='TimeoutError'?'Le fournisseur IA met trop de temps à répondre.':'Connexion au fournisseur IA impossible.'});}
});
server.listen(PORT,'0.0.0.0',()=>process.stdout.write('TITAN AI Gateway listening on '+PORT+'\n'));
