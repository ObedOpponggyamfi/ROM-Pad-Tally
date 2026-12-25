// What both the clerk app and the web dashboard need to know about a tally
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const CONS=['Rabotec','BLOJ','AKL'],PRE={Rabotec:'TT',BLOJ:'BJ-TT',AKL:'AK-TT'};
const MATS={Abore:['AB1','AB2','AB3','AB4','AB5','AB6','AB7','AB8'],Esaase:['ES2','ES3','ES8','ES8A','ES9A','ES10A','EMLG10A']};
const WHY=['Queue at Obotan ROM pad','Blasting','No stockpile released','Excavator down','Dust','Rain or fog','Equipment escort','Community','Safety meeting','Other'];
const roster=c=>(window.NAMES?.C[c]?.list||'').split('|').filter(Boolean).map(x=>{const i=x.indexOf(' ');return{no:x.slice(0,i),driver:x.slice(i+1),shop:false}});
const byT=(a,b)=>a.t-b.t||String(a.id).localeCompare(String(b.id),'en',{numeric:true});
const siteOf=(m,d='')=>Object.keys(MATS).find(k=>MATS[k].includes(m))||(/^E/.test(m)?'Esaase':/^A/.test(m)?'Abore':d);
// All phones of one contractor on one day read as one crew: one count, one list of trucks
function crew(con,ph,fixes=[]){
  const T=roster(con),get=(no,driver='')=>{let t=T.find(x=>x.no===no);if(!t)T.push(t={no,driver,shop:false});return t};
  ph.forEach(p=>(p.added||[]).forEach(a=>get(a.no,a.driver)));
  const L=ph.flatMap(p=>(p.trips||[]).map(x=>({...x,p:p.key,clerk:p.clerk}))).sort(byT);
  // A supervisor's corrections sit on top; the clerk's own entry is never overwritten
  fixes.slice().sort((a,b)=>(a.at||0)-(b.at||0)).forEach(f=>{const i=L.findIndex(x=>x.p===f.sheet&&String(x.id)===String(f.trip));
    if(f.kind==='add')L.push({id:f.id,p:'fix',no:f.no,driver:f.driver,mat:f.mat,t:f.t,clerk:f.name,fixed:true});
    else if(i>=0&&f.kind==='remove')L.splice(i,1);else if(i>=0)Object.assign(L[i],{no:f.no,t:f.t,driver:f.driver,mat:f.mat,fixed:true})});
  L.sort(byT);
  const ev=[...L.map(x=>({no:x.no,driver:x.driver,shop:false,t:x.t})),...ph.flatMap(p=>[...(p.ev||[]),...(p.ev?[]:(p.shop||[]).map(no=>({no,shop:true,t:p.trips?.at(-1)?.t||0})))])].sort((a,b)=>a.t-b.t);
  ev.forEach(e=>{const t=get(e.no);if('driver'in e)t.driver=e.driver;if('shop'in e)t.shop=e.shop;if('gone'in e)t.gone=e.gone});const ran=new Set(L.map(x=>x.no));
  const st=[];ph.flatMap(p=>(p.stops||[]).map(x=>({...x,mats:[p.mat]}))).sort((a,b)=>a.a-b.a).forEach(x=>{const y=st.find(y=>y.why===x.why&&(y.note||'')===(x.note||'')&&(!y.b||x.a<=y.b));if(y){y.b=!y.b||!x.b?null:Math.max(y.b,x.b);if(!y.mats.includes(x.mats[0]))y.mats.push(x.mats[0])}else st.push(x)});
  const M=[...new Set(ph.map(p=>p.mat))];st.forEach(x=>{if(x.mats.length<M.length)x.only=x.mats.join(', ')});
  const mats=[...new Set([...L.map(x=>x.mat),...M])],sites=[...new Set(mats.map(m=>siteOf(m,ph[0]?.site)))].filter(Boolean),U=new Map();ph.forEach(p=>(p.units||'').split(/[,&]/).map(x=>x.trim()).filter(Boolean).forEach(x=>U.set(x.toUpperCase().replace(/\s/g,''),x)));
  return{con,ph,trucks:T.filter(t=>!t.gone||ran.has(t.no)),every:T,L,stops:st,log:[...ph.flatMap(p=>p.log||[]),...fixes.map(f=>`${f.text} ${f.reason}. By ${f.name}, supervisor.`)],site:sites.join('/'),units:[...U.values()]}}
const tm=(t,sfx=true)=>{const d=new Date(t),h=d.getHours();return(h%12||12)+':'+String(d.getMinutes()).padStart(2,'0')+(sfx?(h<12?' am':' pm'):'')};
const hm=t=>{const d=new Date(t);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const pid=(con,no)=>(PRE[con]??'')+' '+no;
const dur=ms=>{const m=Math.max(0,Math.round(ms/6e4));return m<60?m+' min':Math.floor(m/60)+' h '+(m%60?m%60+' min':'')};
function matCount(L){const m={};L.forEach(x=>m[x.mat]=(m[x.mat]||0)+1);return Object.entries(m)}
const stopText=x=>`${x.why}${x.note?' ('+x.note+')':''}${x.only?' at '+x.only:''}: ${tm(x.a)} ${x.b?'to '+tm(x.b)+' ('+dur(x.b-x.a).trim()+')':'till now'}`;
function sheets(con,L,cell){return matCount(L).map(([m,n])=>`<h3>${esc(m)}, ${n} trip${n===1?'':'s'}</h3><div class="sheet"><table>${sheet(con,L.filter(x=>x.mat===m),cell)}</table></div>`).join('')||'<p class="mute">No trips yet.</p>'}
function sheet(con,L,cell=x=>(x.fixed?'<u>'+tm(x.t,false)+'</u>':tm(x.t,false))){
  const rows=[];L.forEach(x=>{let r=rows.find(r=>r.no===x.no&&r.driver===x.driver);if(!r)rows.push(r={no:x.no,driver:x.driver,t:[]});r.t.push(x)});
  const w=Math.max(1,...rows.map(r=>r.t.length)),I=[...Array(w).keys()];
  return `<thead><tr><th>Truck</th><th>Total</th><th>Driver</th>${I.map(i=>`<th>${i+1}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr><td><b>${esc(pid(con,r.no))}</b></td><td><b>${r.t.length}</b></td><td>${esc(r.driver)}</td>${I.map(i=>`<td class="p">${r.t[i]?cell(r.t[i]):''}</td>`).join('')}</tr>`).join('')}<tr><td><b>Total</b></td><td><b>${L.length}</b></td><td></td>${I.map(i=>`<td><b>${rows.filter(r=>r.t[i]).length}</b></td>`).join('')}</tr></tbody>`;
}
const ymd=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
