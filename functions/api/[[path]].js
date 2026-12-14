import {defaults} from '../../server/defaults.js';
const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const json=(value,status=200,extra={})=>new Response(JSON.stringify(value),{status,headers:{...headers,...extra}});
const fail=(msg,status=400)=>{throw Object.assign(new Error(msg),{status})};
const encode=new TextEncoder();
async function hash(s){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',encode.encode(s)))].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function equal(a,b){return await hash(a)===await hash(b)}
async function sign(value,secret){const key=await crypto.subtle.importKey('raw',encode.encode('park-session:'+secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return [...new Uint8Array(await crypto.subtle.sign('HMAC',key,encode.encode(value)))].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function auth(req,env){const token=(req.headers.get('Cookie')||'').match(/(?:^|;\s*)park_session=([^;]+)/)?.[1];if(!token||!env.ADMIN_PASSWORD)return false;const [expiry,nonce,sig]=token.split('.');return Number(expiry)>Date.now()&&!!nonce&&!!sig&&await equal(sig,await sign(expiry+'.'+nonce,env.ADMIN_PASSWORD))}
async function body(req){if(Number(req.headers.get('Content-Length')||0)>16000)fail('Richiesta troppo grande',413);const text=await req.text();if(text.length>16000)fail('Richiesta troppo grande',413);try{return JSON.parse(text)}catch{fail('Dati non validi')}}
async function schema(db){await db.batch([
 db.prepare('CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY CHECK(id=1), value TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1)'),
 db.prepare("CREATE TABLE IF NOT EXISTS bookings (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL, pass_id TEXT NOT NULL, pass_name TEXT NOT NULL, qty INTEGER NOT NULL, unit_cents INTEGER NOT NULL, total_cents INTEGER NOT NULL, workshops TEXT NOT NULL, notes TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'confirmed', paid INTEGER NOT NULL DEFAULT 0, arrived INTEGER NOT NULL DEFAULT 0)"),
 db.prepare('CREATE TABLE IF NOT EXISTS rate_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL)')]);}
async function rate(db,key,limit,seconds){const slot=Math.floor(Date.now()/1000/seconds),k=key+':'+slot;await db.prepare('INSERT INTO rate_limits (key,count,expires) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1').bind(k,(slot+1)*seconds).run();const r=await db.prepare('SELECT count FROM rate_limits WHERE key=?').bind(k).first();if(r.count>limit)fail('Troppi tentativi. Riprova tra qualche minuto.',429)}
async function config(db) {
  const row = await db.prepare('SELECT value, revision FROM settings WHERE id=1').first();
  if (!row) return null;
  const current = JSON.parse(row.value);
  if (current.eventDate === defaults.eventDate) return {config: current, revision: row.revision};

  const next = {...current, ...defaults, open: current.open};
  await db.prepare('UPDATE settings SET value=?,revision=revision+1 WHERE id=1 AND revision=?')
    .bind(JSON.stringify(next), row.revision).run();
  return config(db);
}
function validate(c){if(!c||typeof c.open!=='boolean'||!Array.isArray(c.stages)||c.stages.length>30||!Array.isArray(c.passes)||c.passes.length<1||c.passes.length>10)fail('Configurazione non valida');const str=(s,n=200)=>typeof s==='string'&&s.length>0&&s.length<=n;const ids=new Set();for(const s of c.stages){if(!str(s.id,50)||!str(s.title)||!str(s.time,80)||!str(s.teacher)||!str(s.type,40)||ids.has(s.id))fail('Controlla gli stage');ids.add(s.id)}const ps=new Set();for(const p of c.passes){if(!str(p.id,50)||!str(p.name,80)||typeof p.desc!=='string'||p.desc.length>500||!Number.isFinite(p.price)||p.price<0||p.price>1000||Math.abs(p.price*100-Math.round(p.price*100))>.00001||!Array.isArray(p.items)||p.items.length>15||p.items.some(i=>!str(i))||!Array.isArray(p.stages)||p.stages.some(id=>!ids.has(id))||ps.has(p.id))fail('Controlla i pacchetti');ps.add(p.id)}return c}
export async function onRequest({request:req,env}){try{
 const path=new URL(req.url).pathname.replace(/\/$/,'');const method=req.method;
 if(!['GET','POST','PATCH','PUT','DELETE'].includes(method))return json({error:'Metodo non consentito'},405);
 if(method!=='GET'&&req.headers.get('Origin')!==new URL(req.url).origin)fail('Origine non autorizzata',403);
 if(path==='/api/config'&&method==='GET'){if(!env.DB||!env.ADMIN_PASSWORD)return json({config:{...defaults,open:false},ready:false});try{const c=await config(env.DB);return json(c?{...c,ready:true}:{config:{...defaults,open:false},ready:false})}catch{return json({config:{...defaults,open:false},ready:false})}}
 if(!env.DB||!env.ADMIN_PASSWORD||env.ADMIN_PASSWORD.length<12)fail('Configurazione Cloudflare incompleta: collega DB e imposta ADMIN_PASSWORD di almeno 12 caratteri.',503);
 const ip=await hash(req.headers.get('CF-Connecting-IP')||'local');
 if(path==='/api/login'&&method==='POST'){await schema(env.DB);await rate(env.DB,'login:'+ip,8,900);const b=await body(req);if(typeof b.password!=='string'||!await equal(b.password,env.ADMIN_PASSWORD))fail('Password non corretta',401);await env.DB.prepare('INSERT OR IGNORE INTO settings (id,value,revision) VALUES (1,?,1)').bind(JSON.stringify({...defaults,open:false})).run();await env.DB.prepare('DELETE FROM rate_limits WHERE expires < ?').bind(Math.floor(Date.now()/1000)-86400).run();const value=String(Date.now()+8*3600000)+'.'+crypto.randomUUID(),token=value+'.'+await sign(value,env.ADMIN_PASSWORD);return json({ok:true},200,{'Set-Cookie':'park_session='+token+'; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=28800'})}
 if(path==='/api/logout'&&method==='POST')return json({ok:true},200,{'Set-Cookie':'park_session=; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=0'});
 if(path==='/api/bookings'&&method==='POST'){
  const c=await config(env.DB);if(!c?.config.open)fail('Le prenotazioni sono chiuse.',409);await rate(env.DB,'booking:'+ip,12,900);const b=await body(req);if(!/^[a-f0-9-]{36}$/i.test(b.id||''))fail('Codice richiesta non valido');if(typeof b.name!=='string'||b.name.trim().length<2||b.name.length>100||typeof b.phone!=='string'||!/^\+?[0-9 ()-]{6,24}$/.test(b.phone)||!Number.isInteger(b.qty)||b.qty<1||b.qty>20||typeof b.notes!=='string'||b.notes.length>500||b.accepted!==true||b.website)fail('Controlla nome, telefono, partecipanti e conferma.');const p=c.config.passes.find(p=>p.id===b.pass);if(!p)fail('Pacchetto non disponibile');if(!Array.isArray(b.workshops)||new Set(b.workshops).size!==b.workshops.length||b.workshops.some(id=>!p.stages.includes(id)))fail('Seleziona gli stage previsti dal pass');const cents=Math.round(p.price*100),total=cents*b.qty;if(b.total_cents!==total||b.revision!==c.revision)fail('Prezzi o programma aggiornati. Ricarica la pagina prima di prenotare.',409);
  const record={id:b.id,created_at:new Date().toISOString(),name:b.name.trim(),phone:b.phone.trim(),pass_id:p.id,pass_name:p.name,qty:b.qty,unit_cents:cents,total_cents:total,workshops:JSON.stringify(b.workshops.map(id=>({id,title:c.config.stages.find(s=>s.id===id).title}))),notes:b.notes.trim()};
  await env.DB.prepare('INSERT OR IGNORE INTO bookings (id,created_at,name,phone,pass_id,pass_name,qty,unit_cents,total_cents,workshops,notes) VALUES (?,?,?,?,?,?,?,?,?,?,?)').bind(...Object.values(record)).run();const saved=await env.DB.prepare('SELECT id,name,phone,pass_id,qty,total_cents FROM bookings WHERE id=?').bind(b.id).first();if(saved.name!==record.name||saved.phone!==record.phone||saved.pass_id!==record.pass_id||saved.qty!==record.qty||saved.total_cents!==record.total_cents)fail('Richiesta già utilizzata. Ricarica la pagina.',409);return json({ok:true,id:saved.id,total_cents:saved.total_cents},201)
 }
 if(!await auth(req,env))fail('Accedi alla pagina admin.',401);
 if(path==='/api/admin/session')return json({ok:true});
 if(path==='/api/admin/config'&&method==='GET')return json(await config(env.DB));
 if(path==='/api/admin/config'&&method==='PUT'){const b=await body(req),c=validate(b.config);const r=await env.DB.prepare('UPDATE settings SET value=?,revision=revision+1 WHERE id=1 AND revision=?').bind(JSON.stringify(c),b.revision).run();if(!r.meta.changes)fail('Configurazione modificata da un altro dispositivo. Ricarica.',409);return json(await config(env.DB))}
 if(path==='/api/admin/bookings'&&method==='GET'){const {results}=await env.DB.prepare('SELECT * FROM bookings ORDER BY created_at DESC LIMIT 10001').all();return json({bookings:results.slice(0,10000),truncated:results.length>10000})}
 if(path==='/api/admin/bookings'&&method==='DELETE'){const b=await body(req);if(typeof b.id!=='string'||!b.id||b.confirm!==true)fail('Conferma la cancellazione definitiva.');const r=await env.DB.prepare("DELETE FROM bookings WHERE id=? AND status='deleted'").bind(b.id).run();if(!r.meta.changes){const existing=await env.DB.prepare('SELECT id FROM bookings WHERE id=?').bind(b.id).first();if(existing)fail('Puoi eliminare definitivamente solo una prenotazione nel cestino.',409);return json({ok:true,alreadyDeleted:true})}return json({ok:true})}
 if(path==='/api/admin/bookings'&&method==='PATCH'){const b=await body(req);if(typeof b.id!=='string'||!['confirmed','cancelled','deleted'].includes(b.status)||typeof b.paid!=='boolean'||typeof b.arrived!=='boolean')fail('Dati non validi');const r=await env.DB.prepare('UPDATE bookings SET status=?,paid=?,arrived=? WHERE id=?').bind(b.status,+b.paid,+b.arrived,b.id).run();if(!r.meta.changes)fail('Prenotazione non trovata',404);return json({ok:true})}
 return json({error:'Pagina non trovata'},404);
 }catch(e){return json({error:e.status?e.message:'Servizio temporaneamente non disponibile. Riprova più tardi.'},e.status||503)}}



