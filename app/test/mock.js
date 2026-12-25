// Stand-in for Firebase: REST + event stream, access decided by the real rules file
const http=require('http'),T=require('targaryen'),R=require('../rules.json');let data={},acc={},subs=[],n=0,down=false,toks={};
const J=(r,c,b)=>{r.writeHead(c,{'Access-Control-Allow-Origin':'*','Content-Type':'application/json'});r.end(JSON.stringify(b))};
const at=(o,p)=>p.reduce((a,k)=>a?.[k],o)??null;const setp=(p,v)=>{if(!p.length){data=v||{};return}let o=data;p.slice(0,-1).forEach(k=>o=(o[k]??={}));v===null?delete o[p.at(-1)]:o[p.at(-1)]=v};
const strip=v=>{if(Array.isArray(v)){return v.length?v.map(strip):undefined}if(v&&typeof v==='object'){if(v['.sv'])return Date.now();const o={};for(const k in v){const x=strip(v[k]);if(x!==undefined&&x!==null)o[k]=x}return Object.keys(o).length?o:undefined}return v??undefined};
const send=(s,ev,path,d)=>s.res.write(`event: ${ev}\ndata: ${JSON.stringify({path,data:d})}\n\n`);
const ok=(uid,p,op,v)=>{const d=T.database(R,JSON.parse(JSON.stringify(data))).as(uid?{uid}:null);return(op==='r'?d.read('/'+p.join('/')):d.write('/'+p.join('/'),v)).allowed};
http.createServer((q,r)=>{let b='';q.on('data',x=>b+=x);q.on('end',()=>{
 if(q.method==='OPTIONS'){r.writeHead(204,{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'*','Access-Control-Allow-Headers':'*'});return r.end()}
 const u=new URL(q.url,'http://x');if(u.pathname==='/_down'){down=b==='1';if(down){subs.forEach(s=>s.res.destroy());subs=[]}return J(r,200,down)}if(u.pathname==='/_data')return J(r,200,data);if(u.pathname==='/_revoke'){subs.forEach(s=>s.res.write('event: auth_revoked\ndata: "x"\n\n'));toks={};return J(r,200,1)}
 if(down)return q.socket.destroy();
 const give=uid=>{const t='tok'+(++n);toks[t]=uid;return t};
 if(u.pathname==='/idp/signUp'){const e=JSON.parse(b);if(acc[e.email])return J(r,400,{error:{message:'EMAIL_EXISTS'}});if(e.password.length<6)return J(r,400,{error:{message:'WEAK_PASSWORD'}});acc[e.email]={p:e.password,uid:'u'+(++n)};return J(r,200,{localId:acc[e.email].uid,idToken:give(acc[e.email].uid),refreshToken:'r-'+acc[e.email].uid,expiresIn:'3600'})}
 if(u.pathname==='/idp/signInWithPassword'){const e=JSON.parse(b),a=acc[e.email];if(!a||a.p!==e.password)return J(r,400,{error:{message:'INVALID_LOGIN_CREDENTIALS'}});return J(r,200,{localId:a.uid,idToken:give(a.uid),refreshToken:'r-'+a.uid,expiresIn:'3600'})}
 if(u.pathname==='/tk'){const uid=new URLSearchParams(b).get('refresh_token').slice(2);return J(r,200,{id_token:give(uid),refresh_token:'r-'+uid,expires_in:'3600'})}
 const p=u.pathname.replace(/\.json$/,'').split('/').filter(Boolean),uid=toks[u.searchParams.get('auth')];if(!uid)return J(r,401,{error:'Auth token is expired'});
 if(/event-stream/.test(q.headers.accept||'')){if(!ok(uid,p,'r'))return J(r,401,{error:'Permission denied'});r.writeHead(200,{'Content-Type':'text/event-stream','Access-Control-Allow-Origin':'*'});const s={res:r,p};subs.push(s);send(s,'put','/',at(data,p));q.socket.on('close',()=>subs=subs.filter(x=>x!==s));return}
 if(q.method==='GET')return ok(uid,p,'r')?J(r,200,(()=>{const v=at(data,p),a=u.searchParams.get('startAt'),b=u.searchParams.get('endAt');if(!a||!v)return v;return Object.fromEntries(Object.entries(v).filter(([k])=>k>=JSON.parse(a)&&k<=JSON.parse(b)))})()):J(r,401,{error:'Permission denied'});
 const v=JSON.parse(b);let next=v;if(q.method==='PATCH'){next=JSON.parse(JSON.stringify(at(data,p)||{}));for(const k in v){const s=k.split('/');let o=next;s.slice(0,-1).forEach(x=>o=(o[x]??={}));v[k]===null?delete o[s.at(-1)]:o[s.at(-1)]=v[k]}}
 next=strip(next)??null;const allowed=q.method==='PATCH'?(()=>{const up={};for(const k in v)up[k]=v[k]===null?null:strip(v[k])??null;return T.database(R,JSON.parse(JSON.stringify(data))).as({uid}).update('/'+p.join('/'),up).allowed})():ok(uid,p,'w',next);if(!allowed)return J(r,401,{error:'Permission denied'});setp(p,next);
 subs.forEach(s=>{if(s.p.every((k,i)=>p[i]===k)){const rel='/'+p.slice(s.p.length).join('/');if(q.method==='PATCH'){const o={};for(const k in v)o[k]=at(next,k.split('/'));send(s,'patch',rel,o)}else send(s,'put',rel,next)}});J(r,200,next)})}).listen(8787);
