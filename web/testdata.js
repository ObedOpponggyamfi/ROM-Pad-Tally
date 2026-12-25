// Test mode only: made-up trucks, drivers and trips. No real names or figures.
window.NAMES=(()=>{
const list=(from,pre)=>({list:[...Array(12).keys()].map(i=>`${from+i} ${pre} Driver ${i+1}`).join('|')});
const C={Rabotec:list(101,'Sample'),BLOJ:list(1101,'Sample'),AKL:list(2101,'Sample')};
const EX={Rabotec:'6:10 7:20',BLOJ:'6:05 7:12',AKL:'6:02 8:10'},EXI={Rabotec:['Abore','AB6','EX 1','Sample clerk'],BLOJ:['Abore','AB6','EX 2','Sample clerk'],AKL:['Esaase','EMLG10A','EX 3','Sample clerk']};
return{C,EX,EXI}})();
window.SAMPLE=(con,date,until)=>{
  let n=[...(con+date)].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);const rnd=()=>(n=(n*1664525+1013904223)>>>0)/4294967296;
  const [site,mat,units,clerk]=NAMES.EXI[con],T=NAMES.C[con].list.split('|').map(x=>{const i=x.indexOf(' ');return{no:x.slice(0,i),driver:x.slice(i+1)}}),D=+new Date(date+'T00:00'),min=6e4,gap={Rabotec:78,BLOJ:68,AKL:122}[con];
  const s0=D+(690+Math.floor(rnd()*60))*min,s1=s0+(20+Math.floor(rnd()*30))*min,why=['Blasting','Queue at Obotan ROM pad','Dust'][Math.floor(rnd()*3)],trips=[];
  T.forEach((t,i)=>{for(let x=D+(362+i*4+rnd()*4)*min;x<D+1035*min;x+=(gap+rnd()*26-10)*min)if(x<s0||x>s1)trips.push({no:t.no,driver:t.driver,mat,t:Math.round(x/min)*min,ore:false})});
  trips.sort((a,b)=>a.t-b.t).forEach((x,i)=>x.id=i+1);
  return{con,site,mat,units,clerk,date,ended:until>=D+1050*min,ev:[],added:[],log:[],stops:s0<=until?[{why,note:'',a:s0,b:s1<=until?s1:null}]:[],trips:trips.filter(x=>x.t<=until)}};
