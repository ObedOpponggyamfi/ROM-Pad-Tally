const T=require('targaryen'),R=require('../rules.json');
const users={A:{name:'Ad',role:'admin'},M:{name:'Mgr',role:'asanko'},S:{name:'Sup',role:'supervisor',con:'BLOJ'},C:{name:'Mary',role:'clerk',con:'Rabotec'},X:{name:'Gone',role:'off',con:'Rabotec'},G:{name:'Geo',role:'geology'},R:{name:'RSup',role:'supervisor',con:'Rabotec'}};
const db=T.database(R,{users,days:{Rabotec:{'2026-12-25':{sheets:{k:{con:'Rabotec'}},fixes:{f1:{uid:'R',kind:'edit',reason:'Wrong time'}}},'2026-12-24':{sheets:{k:{con:'Rabotec'}},sign:{now:{on:true,uid:'R'}}}}}}),empty=T.database(R,{});let bad=0;
const t=(n,want,res)=>{const ok=res.allowed===want;if(!ok){bad++;console.log('WRONG',n)}};
const rd=(u,p,w)=>t(`${u} read ${p}`,w,db.as(u?{uid:u}:null).read(p)),wr=(u,p,v,w)=>t(`${u} write ${p}`,w,db.as(u?{uid:u}:null).write(p,v));
for(const c of['Rabotec','BLOJ','AKL']){rd('A','/days/'+c,true);rd('M','/days/'+c,true);rd('S','/days/'+c+'/2026-12-25',c==='BLOJ');rd('C','/days/'+c+'/2026-12-25',c==='Rabotec');rd('X','/days/'+c,false);rd(null,'/days/'+c,false);rd('Z','/days/'+c,false);
 const p='/days/'+c+'/2026-12-25/sheets/new',v={con:c};wr('A',p,v,true);wr('M',p,v,false);wr('S',p,v,c==='BLOJ');wr('C',p,v,c==='Rabotec');wr('X',p,v,false);wr(null,p,v,false);wr('Z',p,v,false)}
wr('C','/days/Rabotec/2026-12-25/sheets/k',null,false);rd('C','/users',false);rd('A','/users',true);rd('C','/users/C',true);rd('C','/users/A',false);rd('S','/days',false);
wr('C','/users/C',{name:'Mary',role:'admin'},false);wr('Z','/users/Z',{name:'Z',role:'admin'},false);wr('A','/users/N',{name:'N',role:'clerk',con:'AKL'},true);wr('A','/users/N',{name:'N',role:'boss'},false);
t('first admin',true,empty.as({uid:'F'}).write('/users/F',{name:'F',role:'admin'}));t('first for other',false,empty.as({uid:'F'}).write('/users/G',{name:'F',role:'admin'}));
const fx=(uid,r='Wrong time')=>({uid,kind:'edit',reason:r}),day='/days/Rabotec/2026-12-25/fixes/',on=uid=>({uid,on:true});
wr('R',day+'n',fx('R'),true);for(const u of['A','M','G','S','C','X'])wr(u,day+'n',fx(u),false);wr('R',day+'n',fx('C'),false);wr('R',day+'n',fx('R',''),false);wr('R',day+'f1',fx('R'),false);wr('R',day+'f1',null,false);wr('R','/days/Rabotec/2026-12-24/fixes/n',fx('R'),false);
for(const u of['A','M','G','S','C','X'])wr(u,'/days/Rabotec/2026-12-25/sign/now',on(u),false);wr('R','/days/Rabotec/2026-12-25/sign/now',on('R'),true);wr('R','/days/BLOJ/2026-12-25/sign/now',on('R'),false);wr('R','/days/Rabotec/2026-12-25/sign/now',on('S'),false);
wr('C','/days/Rabotec/2026-12-24/sheets/k',{con:'Rabotec'},false);wr('A','/days/Rabotec/2026-12-24/sheets/k',{con:'Rabotec'},false);wr('R','/days/Rabotec/2026-12-24/sign/now',{uid:'R',on:false},true);
wr('G','/setup/materials/AB6',{site:'Abore'},true);wr('A','/setup/materials/AB6',{site:'Abore'},true);for(const u of['M','R','C','X'])wr(u,'/setup/materials/AB6',{site:'Abore'},false);rd('C','/setup/materials',true);rd('X','/setup/materials',false);rd('Z','/setup/materials',false);
wr('R','/setup/trucks/Rabotec/n1',{driver:'x'},true);wr('S','/setup/trucks/Rabotec/n1',{driver:'x'},false);wr('C','/setup/trucks/Rabotec/n1',{driver:'x'},false);wr('G','/days/AKL/2026-12-25/sheets/z',{con:'AKL'},false);rd('G','/days/AKL',true);rd('M','/days/AKL',true);rd('S','/days/Rabotec',false);rd('S','/days/Rabotec',false);
t('multi-path sign-off',true,db.as({uid:'R'}).update('/days/Rabotec/2026-12-25/sign',{now:on('R'),'log/a':on('R')}));t('clerk multi-path sign-off',false,db.as({uid:'C'}).update('/days/Rabotec/2026-12-25/sign',{now:on('C'),'log/a':on('C')}));
console.log(bad?bad+' wrong':'rules: all checks right');
