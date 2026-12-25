// Phone storage, logins, live link (Firebase Realtime Database over REST), PDF, Excel and sharing.
window.RP=(()=>{
const $=i=>document.getElementById(i),A=window.Android,UI=()=>window.RPUI;
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
const ROLE={admin:'App admin',asanko:'Asanko management',geology:'Asanko geology',supervisor:'supervisor',clerk:'tally clerk',off:'Access removed'};
const ID='https://identitytoolkit.googleapis.com/v1/accounts:',TK='https://securetoken.googleapis.com/v1/token?key=';
const TEST=!!window.RP_TEST;let cfg=get('rp-cfg',null),me=get('rp-me',null),tok='',exp=0,skew=0;
const all=()=>!!me&&['admin','asanko','geology'].includes(me.role),con=()=>me&&!all()?me.con||'':'',canTally=()=>!me||['admin','supervisor','clerk'].includes(me.role);
const fail=(code,m)=>Object.assign(new Error(m||code),{code});
// ---------- logins
const mail=u=>{u=u.trim().toLowerCase();return u.includes('@')?u:u.replace(/[^a-z0-9._-]/g,'')+'@example.com'};
async function idp(what,body){
  let r,j;try{r=await fetch(ID+what+'?key='+encodeURIComponent(cfg.key),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,returnSecureToken:true})});j=await r.json()}catch(e){throw fail('unavailable','No internet connection. Try again when it is back.')}
  if(r.ok)return j;const m=j?.error?.message||'';
  throw fail('auth',/INVALID_LOGIN|EMAIL_NOT_FOUND|INVALID_PASSWORD/.test(m)?'That user name or password is not right.':/EMAIL_EXISTS/.test(m)?'That user name is already taken.':/WEAK_PASSWORD/.test(m)?'Use a password of at least 6 characters.':/USER_DISABLED/.test(m)?'This account has been switched off.':/TOO_MANY/.test(m)?'Too many tries. Wait a few minutes.':/OPERATION_NOT_ALLOWED|CONFIGURATION_NOT_FOUND/.test(m)?'Email and password sign-in is not switched on in Firebase yet.':/API key/i.test(m)?'The web API key is not right.':'Sign-in failed: '+m);
}
async function token(force){
  if(!me)throw fail('revoked');if(!force&&tok&&Date.now()<exp)return tok;
  let r,j;try{r=await fetch(TK+encodeURIComponent(cfg.key),{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(me.refresh)});j=await r.json()}catch(e){throw fail('unavailable')}
  if(!r.ok){if(r.status>=500)throw fail('unavailable');out('Your sign-in has ended. Sign in again.');throw fail('revoked')}
  tok=j.id_token;exp=Date.now()+(+j.expires_in-120)*1000;me.refresh=j.refresh_token;put('rp-me',me);return tok}
// ---------- test mode: the same database calls, kept in this browser so two tabs can work together
const TDB='rp-test-db',ears=new Set(),tat=(o,p)=>p.split('/').filter(Boolean).reduce((a,k)=>a?.[k],o)??null,stamp=v=>v&&typeof v==='object'?v['.sv']?Date.now():Array.isArray(v)?v.map(stamp):Object.fromEntries(Object.entries(v).filter(x=>x[1]!=null).map(([k,x])=>[k,stamp(x)])):v;
async function tapi(method,path,body){
  let o=get(TDB,{});if(method==='GET')return tat(o,path);
  const m=path.match(/^days\/(\w+)\/([\d-]+)\/(sheets|fixes)/);if(m&&tat(o,`days/${m[1]}/${m[2]}/sign/now`)?.on)throw fail('invalid_argument');
  if(method==='PUT')o=setAt(o,path,body===null?null:stamp(body));else for(const k in body)o=setAt(o,path+'/'+k,body[k]===null?null:stamp(body[k]));
  if(!put(TDB,o))throw fail('quota_exceeded','This browser has no space left for test data.');setTimeout(()=>ears.forEach(f=>f()),0);return tat(o,path)}
function tstream(path,on){let was;const f=()=>{const v=tat(get(TDB,{}),path)||{},j=JSON.stringify(v);if(j!==was){was=j;on(v)}},s={stop(){ears.delete(f);streams.delete(s)},kick:f};ears.add(f);streams.add(s);setTimeout(()=>ears.has(f)&&f(),0);return s}
if(TEST)addEventListener('storage',e=>{if(e.key!==TDB)return;if(e.newValue===null)location.reload();else ears.forEach(f=>f())});
function sampleDays(){ // past week once, today up to the present minute
  const now=Date.now();let o=get(TDB,null)||{};const before=JSON.stringify(o);
  if(!o.setup){const M={};Object.entries(MATS).forEach(([site,a])=>a.forEach(m=>M[m]={site,open:Object.fromEntries(Object.entries({Rabotec:['AB6','AB7'],BLOJ:['AB6','AB7'],AKL:['ES8A','EMLG10A']}).filter(x=>x[1].includes(m)).map(x=>[x[0],true]))}));o.setup={materials:M,trucks:Object.fromEntries(CONS.map(c=>[c,Object.fromEntries(roster(c).map(t=>['n'+t.no,{driver:t.driver,at:1}]))]))}}
  for(let i=0;i<7;i++){const d=ymd(now-i*864e5);CONS.forEach(c=>{const p=`days/${c}/${d}`,key=d+'_'+c+'_sample';if(i&&tat(o,p+'/sheets/'+key)||tat(o,p+'/sign/now')?.on)return;
    const x=SAMPLE(c,d,now);if(!x.trips.length)return;const{trips,...m}=x;o=setAt(o,p+'/sheets/'+key,{...m,at:now,trips:Object.fromEntries(trips.map(t=>['t'+t.id,t]))});
    if(i>1)o=setAt(o,p+'/sign/now',{on:true,uid:'sample',name:'Sample supervisor',at:+new Date(d+'T17:45'),total:trips.length})})}
  if(JSON.stringify(o)!==before){put(TDB,o);ears.forEach(f=>f())}}
function testAs(role,c){me={uid:'test-'+role+(c||''),name:role==='clerk'?'':'Test '+(c?c+' ':'')+ROLE[role],role,con:c||''};UI().attach(link());setup0()}
function testClear(){Object.keys(localStorage).filter(k=>k===TDB||/^rp-(set|roster-(Rabotec|BLOJ|AKL)|doc-\d{4}-\d\d-\d\d_(Rabotec|BLOJ|AKL)_\w+)$/.test(k)||/^rompad-tally-1(-out|-me)?$/.test(k)).forEach(k=>localStorage.removeItem(k));location.reload()}
async function api(method,path,body,again){
  if(TEST)return tapi(method,path,body);
  const t=await token(again);let r;try{r=await fetch(`${cfg.url}/${path}.json?auth=${t}`,{method,body:body===undefined?undefined:JSON.stringify(body)})}catch(e){throw fail('unavailable')}
  if(r.status===401||r.status===403){if(!again)return api(method,path,body,true);throw fail('invalid_argument','You do not have access to that.')}
  if(!r.ok)throw fail('unavailable');return r.json()}
function use(j){tok=j.idToken;exp=Date.now()+(+j.expiresIn-120)*1000;me={uid:j.localId,refresh:j.refreshToken,role:'off'}}
async function profile(){
  const p=await api('GET','users/'+me.uid);const was=me.role+me.con;
  if(!p||p.role==='off'){out(p?'Your access has been removed. Ask the app admin.':'This account has no role yet. Ask the app admin to add you.');throw fail('revoked')}
  Object.assign(me,{name:p.name,role:p.role,con:p.con||''});put('rp-me',me);if(was!==me.role+me.con)UI().attach(link());setup0();if(me.role==='admin'&&window.NAMES)seed()}
async function signIn(u,p){use(await idp('signInWithPassword',{email:mail(u),password:p}));try{await profile()}catch(e){me=null;tok='';throw e.code==='revoked'?fail('auth','This account has no access. Ask the app admin.'):e}put('rp-me',me);UI().attach(link());setup0()}
async function first(name,u,p){let j;try{j=await idp('signUp',{email:mail(u),password:p})}catch(e){if(!/taken/.test(e.message))throw e;j=await idp('signInWithPassword',{email:mail(u),password:p})}
  use(j);const user={name,role:'admin',user:u.trim().toLowerCase()};try{await api('PUT','users/'+me.uid,user)}catch(e){me=null;tok='';throw e.code==='invalid_argument'?fail('auth','This database already has an admin, or its rules are not in place yet.'):e}
  Object.assign(me,{name,role:'admin',con:''});put('rp-me',me);await seed();UI().attach(link());setup0()}
function out(msg){me=null;tok='';localStorage.removeItem('rp-me');streams.forEach(s=>s.stop());streams.clear();UI().attach(null);if(msg)UI().say(msg)}
// ---------- live link: users/<uid>, days/<contractor>/<date>/{sheets,fixes,sign}, setup/{materials,trucks}
const streams=new Set(),sent={},sentAt={};
const flat=d=>{const{trips,...m}=d,t={};(trips||[]).forEach(x=>t['t'+x.id]=x);return{m:{...m,by:me.uid},t}};
const signed={};
async function send(key,d){
  if(con()&&d.con!==con()||!canTally())return;if(signed[d.con+d.date])throw fail('locked');
  const p=`days/${d.con}/${d.date}/sheets/${key}`,n=flat(d),o=sent[key],at={'.sv':'timestamp'};sentAt[key]=Date.now();
  try{if(!o)await api('PUT',p,{...n.m,trips:n.t,at});
  else{const q={at,by:me.uid};for(const k in n.m)if(JSON.stringify(n.m[k])!==JSON.stringify(o.m[k]))q[k]=n.m[k]??null;
    for(const k in{...o.t,...n.t})if(JSON.stringify(n.t[k])!==JSON.stringify(o.t[k]))q['trips/'+k]=n.t[k]??null;
    await api('PATCH',p,q)}}
  catch(e){if(e.code==='invalid_argument'&&(await api('GET',`days/${d.con}/${d.date}/sign/now`))?.on){signed[d.con+d.date]=true;throw fail('locked')}throw e}
  sent[key]=n}
function setAt(root,path,v){const s=path.split('/').filter(Boolean);if(!s.length)return v||{};let o=root;s.slice(0,-1).forEach(k=>o=(o[k]??={}));if(v===null)delete o[s.at(-1)];else o[s.at(-1)]=v;return root}
function stream(path,on){
  if(TEST)return tstream(path,on);
  let es=null,dead=false,tree={},tries=0,timer=0,beat=0;
  const s={stop(){dead=true;es?.close();clearTimeout(timer);clearInterval(beat);streams.delete(s)}};streams.add(s);let heard=Date.now();
  const again=()=>{es?.close();es=null;if(dead)return;clearTimeout(timer);const d=[1,3,6,10][Math.min(tries++,3)]*1000;if(tries>1)UI().late();
    timer=setTimeout(async()=>{if(tries>2)try{tree=await api('GET',path)||{};on(tree)}catch(e){}open(tries>1)},d)};
  const open=async fresh=>{if(dead)return;let t;try{t=await token(fresh)}catch(e){return e.code==='revoked'?s.stop():again()}if(dead)return;
    es=new EventSource(`${cfg.url}/${path}.json?auth=${t}`);heard=Date.now();
    const got=f=>e=>{heard=Date.now();tries=0;const m=JSON.parse(e.data);if(m)f(m);on(tree)};
    es.addEventListener('put',got(m=>tree=setAt(tree,m.path,m.data)));
    es.addEventListener('patch',got(m=>{for(const k in m.data)tree=setAt(tree,m.path+'/'+k,m.data[k])}));
    es.addEventListener('keep-alive',()=>heard=Date.now());
    es.addEventListener('cancel',again);es.addEventListener('auth_revoked',()=>{exp=0;again()});es.onerror=again};
  beat=setInterval(()=>{if(es&&Date.now()-heard>80000)again()},10000);
  s.kick=()=>{if(!es){tries=0;clearTimeout(timer);open()}};open();return s}
addEventListener('online',()=>{streams.forEach(s=>s.kick());if(me&&!TEST)profile().catch(()=>{})});
// Everything about one day that this person may see: sheets, supervisor corrections and sign-offs.
// Today is a live feed per contractor (browsers allow few open feeds); other days are read again every 20 seconds.
function poll(path,on){let dead=false,timer=0;const s={stop(){dead=true;clearTimeout(timer);streams.delete(s)},kick(){clearTimeout(timer);go()}};streams.add(s);
  const go=async()=>{if(dead)return;try{const t=await api('GET',path)||{};if(!dead)on(t)}catch(e){if(e.code==='revoked')return s.stop()}timer=setTimeout(go,20000)};go();return s}
function watchDay(date,next){
  const cs=con()?[con()]:CONS,G={},live=TEST||date===ymd(Date.now());
  const ss=cs.map(c=>(live?stream:poll)(`days/${c}/${date}`,t=>{G[c]=t;signed[c+date]=t.sign?.now?.on===true;
    for(const i in t.sheets)if(sentAt[i]&&t.sheets[i].at){skew=sentAt[i]-t.sheets[i].at;delete sentAt[i]}
    if(Object.keys(G).length<cs.length)return;next(unpack(G))}));
  const stop=()=>ss.forEach(s=>s.stop());stop.again=()=>ss.forEach(s=>s.kick());return stop}
function unpack(G){const x={shifts:{},fixes:{},signs:{}};for(const c in G){for(const id in G[c].sheets)x.shifts[id]={...G[c].sheets[id],trips:Object.values(G[c].sheets[id].trips||{})};x.fixes[c]=Object.entries(G[c].fixes||{}).map(([id,f])=>({...f,id}));x.signs[c]=G[c].sign||{}}return x}
const link=()=>!me||!cfg&&!TEST?null:{doc:p=>({set:d=>send(p.split('/')[1],d)}),watchDay};
const uid4=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const fix=(c,date,f)=>api('PUT',`days/${c}/${date}/fixes/${uid4()}`,{...f,uid:me.uid,name:me.name,at:{'.sv':'timestamp'}});
const sign=(c,date,on,x)=>{const v={on,uid:me.uid,name:me.name,at:{'.sv':'timestamp'},...x};return api('PATCH',`days/${c}/${date}/sign`,{now:v,['log/'+uid4()]:v})};
const range=async(c,a,b)=>{if(TEST)return Object.fromEntries(Object.entries(tat(get(TDB,{}),'days/'+c)||{}).filter(([d])=>d>=a&&d<=b).map(([d,v])=>[d,unpack({[c]:v})]));const t=await token();let r;try{r=await fetch(`${cfg.url}/days/${c}.json?orderBy=${encodeURIComponent('"$key"')}&startAt=${encodeURIComponent('"'+a+'"')}&endAt=${encodeURIComponent('"'+b+'"')}&auth=${t}`)}catch(e){throw fail('unavailable')}if(!r.ok)throw fail('unavailable');const o=await r.json()||{};return Object.fromEntries(Object.entries(o).map(([d,v])=>[d,unpack({[c]:v})]))};
// ---------- setup the dashboard manages: materials open to each contractor, trucks and drivers
let SET=get('rp-set',{materials:{},trucks:{}});
let mats0=null;
function setup0(){if(!me)return;mats0?.stop();const on=()=>{put('rp-set',SET);UI().setup?.()};
  mats0=stream('setup/materials',t=>{SET.materials=JSON.parse(JSON.stringify(t));on()});
  Promise.all((con()?[con()]:CONS).map(async c=>{const t=await api('GET','setup/trucks/'+c)||{};SET.trucks[c]=Object.fromEntries(Object.entries(t).map(([k,v])=>[k.replace(/^n/,''),v]))})).then(on,()=>{})}
async function seed(){const M={};Object.entries(MATS).forEach(([site,a])=>a.forEach(m=>M[m]={site,open:{Rabotec:true,BLOJ:true,AKL:true}}));
  try{if(!await api('GET','setup/materials'))await api('PUT','setup/materials',M);
    for(const c of CONS)if(!await api('GET','setup/trucks/'+c)){const T={};[...roster(c),...EXTRA[c].map(no=>({no,driver:''}))].forEach(t=>T['n'+t.no]={driver:t.driver,at:1});if(window.NAMES)await api('PUT','setup/trucks/'+c,T)}}catch(e){}}
const saveMat=(m,v)=>api('PUT','setup/materials/'+encodeURIComponent(m),v),saveTruck=async(c,no,v)=>{const x=await api('PUT',`setup/trucks/${c}/n${no}`,{...v,at:{'.sv':'timestamp'}});(SET.trucks[c]??={})[no]={...v,at:x?.at>1?x.at:Date.now()};put('rp-set',SET);UI().setup?.()};
function matsFor(c){const E=Object.entries(SET.materials);if(!E.length)return MATS;const o={};E.filter(([,v])=>v.open?.[c]).sort((a,b)=>a[0].localeCompare(b[0],'en',{numeric:true})).forEach(([m,v])=>(o[v.site||'Abore']??=[]).push(m));return o}
// ---------- this phone's own record
const DOC='rp-doc-';
function keep(key,d){put(DOC+key,d)}
function local(day){const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(DOC+day))o[k.slice(DOC.length)]=get(k,{})}return o}
function prune(){const old=new Date(Date.now()-45*864e5),d=old.getFullYear()+'-'+String(old.getMonth()+1).padStart(2,'0')+'-'+String(old.getDate()).padStart(2,'0');Object.keys(localStorage).filter(k=>/^\d{4}-\d\d-\d\d_(Rabotec|BLOJ|AKL)_/.test(k.slice(DOC.length))&&k.startsWith(DOC)&&k.slice(DOC.length,DOC.length+10)<d).forEach(k=>localStorage.removeItem(k))}
const EXTRA={Rabotec:['80','101','108','124'],BLOJ:['1012','1083','1107','6075','6090'],AKL:['2061','2110']};
function remember(c,T){const was=get('rp-roster-'+c,[]);put('rp-roster-'+c,T.map(({no,driver,gone})=>({no,driver,gone:!!gone,at:was.find(x=>x.no===no)?.at||0})))}
function start(c,R){const K=get('rp-roster-'+c,null)||[...R,...EXTRA[c].map(no=>({no,driver:''}))],t=new Date().setHours(0,0,0,0);
  Object.entries(SET.trucks[c]||{}).forEach(([no,s])=>{let k=K.find(x=>x.no===no);if(!k)K.push({no,driver:s.driver||'',at:s.at,gone:!!s.off});else if((s.at||0)>(k.at||0)){if(s.at>1)k.driver=s.driver||'';k.at=s.at;k.gone=!!s.off}});put('rp-roster-'+c,K);
  return{added:K.filter(x=>!R.some(y=>y.no===x.no)).map(({no,driver})=>({no,driver:driver||''})),ev:K.flatMap(x=>{const b=R.find(y=>y.no===x.no),e=[];if(b&&b.driver!==x.driver)e.push({no:x.no,t,driver:x.driver||''});if(x.gone)e.push({no:x.no,t,gone:true});return e})}}
// ---------- screens
const field=(i,l,x='')=>`<label for="${i}">${l}</label><input id="${i}" ${x}>`,go=(i,l)=>`<p class="err" id="aErr" hidden></p><button class="main" id="${i}" style="margin-top:18px;width:100%">${l}</button>`;
const busy=(b,f)=>async()=>{const e=$('aErr');e.hidden=true;$(b).disabled=true;try{await f()}catch(x){if($('aErr')){$('aErr').textContent=x.message;$('aErr').hidden=false}}if($(b))$(b).disabled=false};
const code=()=>btoa(cfg.url+'|'+cfg.key),clean=(u,k)=>{u=u.trim().replace(/\/+$/,'');if(!/^https:\/\/[\w.-]+\.(firebaseio\.com|firebasedatabase\.app)$/.test(u)&&!/^http:\/\/127\.0\.0\.1:\d+$/.test(u))throw fail('x','The database link should look like https://name-default-rtdb.firebaseio.com');if(k.trim().length<10)throw fail('x','Enter the web API key.');return{url:u,key:k.trim()}};
function account(){
  if(!cfg)return connect();if(!me)return login();
  UI().open(`<h2>${esc(me.name)}</h2><p class="mute" style="margin-top:6px">${esc((me.con?me.con+' ':'')+ROLE[me.role])}</p><div style="display:grid;gap:10px;margin-top:18px">${me.role==='admin'?`<button class="main" id="aP">People and access</button><button id="aC">${window.WEB?'Links for phones and computers':'Share connection code'}</button>`:''}<button id="aO">Sign out</button></div>`);
  if($('aP'))$('aP').onclick=people;if($('aC'))$('aC').onclick=()=>window.WEB?UI().links():share('ROM Pad Tally connection code:\n'+code());
  $('aO').onclick=()=>{UI().close();out()}}
function connect(){
  UI().open(`<h2>Connect this phone</h2><p style="margin-top:8px">Paste the connection code from your app admin.</p><label for="cc">Connection code</label><textarea id="cc" rows="3"></textarea>${go('aG','Connect')}<button id="aS" style="margin-top:10px;width:100%">I am setting this up for the first time</button>`);
  $('aG').onclick=busy('aG',async()=>{let v;try{v=atob($('cc').value.trim().split(/\s+|#c=/).pop()).split('|')}catch(e){}if(v?.length!==2)throw fail('x','That code is not complete. Copy the whole code and try again.');cfg=clean(...v);put('rp-cfg',cfg);login()});
  $('aS').onclick=setup}
function setup(){
  UI().open(`<h2>Set up the live database</h2><ol style="padding-left:20px;margin:12px 0"><li>On a computer, open console.firebase.google.com and create a project.</li><li>Under Realtime Database, create a database in locked mode.</li><li>Open its Rules tab, replace everything with the rules below, and publish.</li><li>Under Authentication, switch on Email/Password.</li><li>Copy the database link, and the Web API key from Project settings.</li></ol><button id="aR">${window.WEB?'Copy the rules':'Send me the rules'}</button>${field('su','Database link','inputmode="url" placeholder="https://…firebaseio.com"')}${field('sk','Web API key','autocomplete="off"')}<h2 style="margin-top:22px;font-size:22px">First admin account</h2>${field('sn','Your name')}${field('sm','User name','autocapitalize="none"')}${field('sp','Password','type="password"')}${go('aG','Create admin and connect')}`);
  $('aR').onclick=async()=>share(window.RULES||await(await fetch('rules.json')).text());
  $('aG').onclick=busy('aG',async()=>{const c=clean($('su').value,$('sk').value),n=$('sn').value.trim();if(!n||!$('sm').value.trim())throw fail('x','Enter your name and a user name.');cfg=c;try{await first(n,$('sm').value,$('sp').value)}catch(e){cfg=null;throw e}put('rp-cfg',cfg);UI().say('Connected. Add your people next.');people()})}
function login(){
  UI().open(`<h2>Sign in</h2>${field('lu','User name','autocapitalize="none" autocomplete="username"')}${field('lp','Password','type="password" autocomplete="current-password"')}${go('aG','Sign in')}<button id="aX" style="margin-top:10px;width:100%">Use a different connection code</button>`);
  $('aG').onclick=busy('aG',async()=>{await signIn($('lu').value,$('lp').value);UI().close();UI().say('Signed in as '+me.name)});$('aX').onclick=()=>{cfg=null;localStorage.removeItem('rp-cfg');connect()}}
async function people(){
  UI().open('<h2>People and access</h2><p style="margin-top:10px">Loading…</p>');let U;try{U=await api('GET','users')||{}}catch(e){return UI().open('<h2>People and access</h2><p class="err">Could not load. Check the internet and try again.</p>')}
  const roles=r=>[['clerk','Tally clerk'],['supervisor','Contractor supervisor'],['asanko','Asanko management'],['geology','Asanko geology (releases stockpiles)'],['admin','App admin'],...(r?[['off','No access']]:[])].map(([v,l])=>`<option value="${v}"${v===r?' selected':''}>${l}</option>`).join(''),cons=c=>CONS.map(x=>`<option${x===c?' selected':''}>${x}</option>`).join('');
  UI().open(`<h2>People and access</h2><button class="main" id="aN" style="margin:14px 0;width:100%">Add a person</button>${Object.entries(U).sort((a,b)=>a[1].name.localeCompare(b[1].name)).map(([k,u])=>`<div class="li"><div><b>${esc(u.name)}</b><br><span class="mute">${esc((u.con?u.con+' ':'')+(ROLE[u.role]||u.role))}, ${esc(u.user)}</span></div>${k===me.uid?'':`<button data-u="${esc(k)}">Change</button>`}</div>`).join('')}`);
  const form=(u,k)=>{UI().open(`<h2>${u?esc(u.name):'Add a person'}</h2>${u?'':field('pn','Name')+field('pu','User name','autocapitalize="none" placeholder="mary.rabotec"')+field('pp','First password','autocapitalize="none"')}<label for="pr">Role</label><select id="pr">${roles(u?.role)}</select><div id="pcB"><label for="pc">Contractor</label><select id="pc">${cons(u?.con)}</select></div>${go('aG','Save')}`);
    const f=()=>$('pcB').hidden=!['clerk','supervisor'].includes($('pr').value);f();$('pr').onchange=f;
    $('aG').onclick=busy('aG',async()=>{const role=$('pr').value,c=['clerk','supervisor'].includes(role)?$('pc').value:null;let id=k,b;
      if(u)b={...u,role,con:c};else{const n=$('pn').value.trim(),us=$('pu').value.trim().toLowerCase();if(!n||!us)throw fail('x','Enter a name and a user name.');id=(await idp('signUp',{email:mail(us),password:$('pp').value})).localId;b={name:n,user:us,role,con:c}}
      await api('PUT','users/'+id,b);people()})};
  $('aN').onclick=()=>form();document.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>form(U[b.dataset.u],b.dataset.u))}
// ---------- sharing, PDF and Excel
const share=t=>A?A.share(t):navigator.clipboard?.writeText(t);
const nice=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const grid=L=>{const r=[];L.forEach(x=>{let q=r.find(q=>q.no===x.no&&q.driver===x.driver);if(!q)r.push(q={no:x.no,driver:x.driver,t:[]});q.t.push(x.t)});return r};
function pdfHtml(k,day,h){
  const mats=[...new Set(k.L.map(x=>x.mat))],sig=(l,w=[])=>`<svg viewBox="0 0 300 110" width="170" height="62">${l.map(s=>`<polyline fill="none" stroke="#1d3fb8" stroke-width="2.5" points="${s.map(p=>p[0]*300+','+p[1]).join(' ')}"/>`).join('')}</svg>`;
  return `<!DOCTYPE html><meta charset="utf-8"><title>${esc(k.con)} tally ${day}</title><style>@page{size:A4 landscape;margin:10mm}body{font:11px Arial,sans-serif;color:#000}section{page-break-after:always}section:last-child{page-break-after:auto}h1{font-size:18px;margin:0}p{margin:4px 0 8px;font-size:12px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #555;padding:3px 5px;text-align:left;white-space:nowrap}tr{page-break-inside:avoid}thead{display:table-header-group}.e{display:flex;gap:40px;margin-top:12px;align-items:flex-end;page-break-inside:avoid}</style>`+
  (mats.length?mats:['']).map(m=>{const L=k.L.filter(x=>x.mat===m),R=grid(L),w=Math.max(10,...R.map(r=>r.t.length)),I=[...Array(w).keys()],cl=[...new Set(L.map(x=>x.clerk).filter(Boolean))].join(', ');
    return `<section><h1>${esc(k.con)}: ${esc(h.site(m)||k.site)} ore rehandling tally sheet</h1><p>${nice(day)} &nbsp; Material: <b>${esc(m)}</b> &nbsp; Excavators: ${esc(k.units.join(', '))} &nbsp; Total trips: <b>${L.length}</b></p><table><thead><tr><th>No</th><th>Driver</th><th>Truck</th>${I.map(i=>`<th>${i+1}</th>`).join('')}<th>Total</th></tr></thead><tbody>${R.map((r,i)=>`<tr><td>${i+1}</td><td>${esc(r.driver)}</td><td>${esc(h.id(k.con,r.no))}</td>${I.map(j=>`<td>${r.t[j]?tm(r.t[j],false):''}</td>`).join('')}<td><b>${r.t.length}</b></td></tr>`).join('')}<tr><td></td><td><b>Total</b></td><td></td>${I.map(j=>`<td><b>${R.filter(r=>r.t[j]).length||''}</b></td>`).join('')}<td><b>${L.length}</b></td></tr></tbody></table>
    ${k.stops.length?`<p style="margin-top:10px"><b>Stoppages:</b> ${k.stops.map(x=>esc(h.stop(x))).join('; ')}</p>`:''}<div class="e"><div>Tally clerk: ${esc(cl||h.clerk)}<br>${sig(h.sig)}</div><div>Contractor supervisor: ${h.sign?.on?`<b>${esc(h.sign.name)}</b><br>Signed off ${esc(new Date(h.sign.at).toLocaleDateString('en-GB'))} at ${tm(h.sign.at)}`:'not signed off yet'}</div></div></section>`}).join('')}
const crcT=[...Array(256).keys()].map(n=>{for(let k=8;k--;)n=n&1?0xEDB88320^n>>>1:n>>>1;return n>>>0}),crc=b=>{let c=-1;for(const x of b)c=crcT[(c^x)&255]^c>>>8;return(c^-1)>>>0};
function zip(files){const E=new TextEncoder,parts=[],cd=[];let off=0;const h=(sig,n,b,o)=>{const c=o!==undefined,d=new DataView(new ArrayBuffer(c?46:30)),s=c?2:0;d.setUint32(0,sig,true);if(c)d.setUint16(4,20,true);d.setUint16(4+s,20,true);d.setUint16(12+s,0x5a21,true);d.setUint32(14+s,crc(b),true);d.setUint32(18+s,b.length,true);d.setUint32(22+s,b.length,true);d.setUint16(26+s,n.length,true);if(c)d.setUint32(42,o,true);return new Uint8Array(d.buffer)};
  for(const[n,t]of files){const nb=E.encode(n),b=E.encode(t);parts.push(h(0x04034b50,nb,b),nb,b);cd.push(h(0x02014b50,nb,b,off),nb);off+=30+nb.length+b.length}
  const cl=cd.reduce((a,x)=>a+x.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cl,true);e.setUint32(16,off,true);
  const all=[...parts,...cd,new Uint8Array(e.buffer)],o=new Uint8Array(all.reduce((a,x)=>a+x.length,0));let p=0;all.forEach(x=>{o.set(x,p);p+=x.length});return o}
function xlsx(sheets){const X='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',N='http://schemas.openxmlformats.org/',col=i=>String.fromCharCode(65+i);
  const cell=(v,i,r)=>v==null||v===''?'':v.f?`<c r="${col(i)}${r}"><f>${esc(v.f)}</f><v>${v.v}</v></c>`:v.time!==undefined?`<c r="${col(i)}${r}" s="2"><v>${v.time}</v></c>`:v.date!==undefined?`<c r="${col(i)}${r}" s="3"><v>${v.date}</v></c>`:typeof v==='number'?`<c r="${col(i)}${r}"><v>${v}</v></c>`:`<c r="${col(i)}${r}"${r===1?' s="1"':''} t="inlineStr"><is><t>${esc(v)}</t></is></c>`;
  return zip([['[Content_Types].xml',X+`<Types xmlns="${N}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
  ['_rels/.rels',X+`<Relationships xmlns="${N}package/2006/relationships"><Relationship Id="rId1" Type="${N}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
  ['xl/workbook.xml',X+`<workbook xmlns="${N}spreadsheetml/2006/main" xmlns:r="${N}officeDocument/2006/relationships"><sheets>${sheets.map((s,i)=>`<sheet name="${esc(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`],
  ['xl/_rels/workbook.xml.rels',X+`<Relationships xmlns="${N}package/2006/relationships">${sheets.map((s,i)=>`<Relationship Id="rId${i+1}" Type="${N}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId99" Type="${N}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
  ['xl/styles.xml',X+`<styleSheet xmlns="${N}spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="h:mm AM/PM"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf/><xf fontId="1" applyFont="1"/><xf numFmtId="164" applyNumberFormat="1"/><xf numFmtId="165" applyNumberFormat="1"/></cellXfs></styleSheet>`],
  ...sheets.map((s,i)=>[`xl/worksheets/sheet${i+1}.xml`,X+`<worksheet xmlns="${N}spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"${i?'':' tabSelected="1"'}><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${s.w.map((w,j)=>`<col min="${j+1}" max="${j+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${s.rows.map((r,y)=>`<row r="${y+1}">${r.map((v,x)=>cell(v,x,y+1)).join('')}</row>`).join('')}</sheetData></worksheet>`])])}
function book(k,day,h){
  const [y,m,d]=day.split('-').map(Number),D={date:Date.UTC(y,m-1,d)/864e5+25569},T=t=>{const x=new Date(t);return{time:(x.getHours()*60+x.getMinutes())/1440}},n=k.L.length;
  const by={};k.L.forEach(x=>{const q=by[x.no+'|'+x.mat]??={no:x.no,mat:x.mat,n:0};q.n++});const B=Object.values(by).sort((a,b)=>a.no-b.no||a.mat.localeCompare(b.mat));
  return xlsx([{name:'Trips',w:[12,12,10,12,14,24,12,18,22],rows:[['Date','Contractor','Site','Material','Truck','Driver','Departed','Clerk','Broke down with ore'],...k.L.map(x=>[D,k.con,h.site(x.mat)||k.site,x.mat,h.id(k.con,x.no),x.driver,T(x.t),x.clerk||'',x.ore?x.ore===true?'Yes':x.ore:''])]},
  {name:'Trips by truck',w:[14,12,10],rows:[['Truck','Material','Trips'],...B.map(b=>[h.id(k.con,b.no),b.mat,{f:`COUNTIFS(Trips!E:E,"${h.id(k.con,b.no)}",Trips!D:D,"${b.mat}")`,v:b.n}]),['Total','',{f:B.length?`SUM(C2:C${B.length+1})`:'0',v:n}]]},
  {name:'Stoppages',w:[28,24,12,12,16],rows:[['Reason','Note','Started','Ended','Material'],...k.stops.map(x=>[x.why,x.note||'',T(x.a),x.b?T(x.b):'Not ended',x.only||'All'])]},
  {name:'Corrections',w:[110],rows:[['Correction'],...k.log.map(x=>[x])]}])}
const b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)};
function exp_(kind,k,day,h){const name=`${k.con} tally ${day}`;if(kind==='pdf'){const x=pdfHtml(k,day,h);A?A.print(name,x):(window.__pdf=x)}else{const u=book(k,day,h);A?A.file(name+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',b64(u)):(window.__xlsx=b64(u))}}
function strip(){const e=$('acct');if(!e)return;if(TEST){e.innerHTML='<span>Test version. Trips stay in this browser.</span><a href="index.html#live" target="_blank">Open the dashboard</a>';document.body.dataset.role='own';return}e.innerHTML=me?`<span>${esc(me.name)}, ${esc((me.con?me.con+' ':'')+ROLE[me.role])}</span><button data-acct="1">Account</button>`:`<span>${cfg?'Not signed in. This phone keeps its own record.':'Not connected. This phone keeps its own record.'}</span><button data-acct="1">${cfg?'Sign in':'Connect'}</button>`;
  document.body.dataset.role=me?(all()?(canTally()?'admin':'viewer'):'own'):'none'}
document.addEventListener('click',e=>{if(e.target.closest('[data-acct]'))account()});
prune();
return{con,all,canTally,watchDay,fix,sign,range,matsFor,set:()=>SET,saveMat,saveTruck,people,xlsx,b64,pdfHtml,book,code:()=>cfg&&code(),connected:()=>!!cfg,useCode(v){try{const p=atob(v).split('|');cfg=clean(...p);put('rp-cfg',cfg);return true}catch(e){return false}},signOut:()=>out(),me:()=>me,link,keep,local,remember,start,share,strip,account,export:exp_,native:!!A,buzz:()=>A?.buzz(),
  clock:()=>Math.abs(skew)>120000?`This phone’s clock is ${Math.round(Math.abs(skew)/6e4)} min ${skew>0?'fast':'slow'}. Set it to automatic. `:'',
  test:TEST,testAs,testClear,sampleDays,
  begin(){if(TEST){sampleDays();return testAs(...(window.RP_TESTAS||['asanko']))}if(me){UI().attach(link());profile().catch(()=>{})}},_t:{mail,setAt}}
})();
