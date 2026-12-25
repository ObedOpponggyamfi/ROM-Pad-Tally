import re,os,json
H=os.path.dirname(os.path.abspath(__file__))+'/'; W=H+'../app/www/'
rd=lambda p:open(p,encoding='utf8').read()
page,cloud,model,names,rules=rd(H+'page.html'),rd(W+'cloud.js'),rd(W+'model.js'),rd(W+'names.js'),rd(W+'rules.json')
GF='<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Sofia+Sans:wght@400;600;700&family=Sofia+Sans+Condensed:wght@800&display=swap">'
shim='''window.WEB=true;window.RULES=RULESTEXT;
// The browser's versions of sharing, saving and printing
window.Android={share:t=>navigator.clipboard.writeText(t).then(()=>RPUI.say('Copied'),()=>RPUI.say('Could not copy.')),buzz(){},
  async file(n,m,b){const u=Uint8Array.from(atob(b),c=>c.charCodeAt(0)),x=new Blob([u],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
    if(window.claude?.use){const d=await claude.use('downloads');if(d)return d.save({filename:n,data:x}).catch(()=>{});return RPUI.say('Downloads are not available here.')}
    const a=document.createElement('a');a.href=URL.createObjectURL(x);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9e3)},
  print(t,h){if(window.claude?.use)return RPUI.say('Printing works in the real dashboard, not in this preview.');document.getElementById('pf')?.remove();const f=document.createElement('iframe');f.id='pf';f.style.cssText='position:fixed;width:0;height:0;border:0';f.srcdoc=h;f.onload=()=>{f.contentWindow.focus();f.contentWindow.print()};document.body.append(f)}};'''
S=lambda *a:''.join('<script>\n'+x.replace('</script','<\\/script')+'\n</script>\n' for x in a)
def make(out,withnames):
    p=page.replace('<!--FONT-->',GF).replace('<!--SCRIPTS-->\n',S(shim.replace('RULESTEXT',json.dumps(rules)),*([names] if withnames else []),model,cloud))
    p=p.replace('<!--SEARCH-->','<meta name="claude:search" content="Example of a web dashboard for ore haulage from two mine ROM pads. Managers see three contractors side by side with live trips, stoppages and last truck; a supervisor corrects and signs off their own tally sheets; geology opens stockpiles. Has a stacked daily trips chart, tables and Excel files. White screen with an earth-orange band. Also called a haulage monitoring board.">' if withnames else '<meta name="robots" content="noindex">')
    open(out,'w',encoding='utf8').write(p)
D=H+'../docs/index.html'; os.makedirs(H+'../docs',exist_ok=True); make(D,False); make(H+'preview.html',True)
# The file that goes online must not carry any driver's name or trip figures
out=rd(D); leaks=[w for w in set(re.findall(r'\d+ ([A-Z][\w.-]+ [A-Z][\w. -]+?)(?=[|\'])',names)) if w in out]
assert not leaks and not re.search(r'AB\d:\d{2}',out), leaks
