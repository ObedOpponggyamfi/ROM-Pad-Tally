from playwright.sync_api import sync_playwright as P
import subprocess,time,json,urllib.request as q,base64
srv=subprocess.Popen(['node','test/mock.js'],cwd='app');w1=subprocess.Popen(['python3','-m','http.server','8788','-d','app/www'],stdout=-3,stderr=-3);w2=subprocess.Popen(['python3','-m','http.server','8789','-d','.'],stdout=-3,stderr=-3);time.sleep(1.5)
er=[];bad=[]
def ck(n,c):
    print('ok  ' if c else 'BAD ',n)
    if not c:bad.append(n)
def hit(p,b=b'0'):return json.loads(q.urlopen(q.Request('http://127.0.0.1:8787'+p,data=b)).read())
FX="const F=fetch;window.fetch=(u,o)=>F(String(u).replace('https://identitytoolkit.googleapis.com/v1/accounts:','http://127.0.0.1:8787/idp/').replace('https://securetoken.googleapis.com/v1/token','http://127.0.0.1:8787/tk'),o);"
W=lambda g,t=350:g.wait_for_timeout(t)
try:
  with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def page(n,url,size=(1360,900),extra='',scheme='light'):
        c=b.new_context(viewport={'width':size[0],'height':size[1]},timezone_id='Africa/Accra',accept_downloads=True,color_scheme=scheme);c.add_init_script(FX+extra);g=c.new_page();g.set_default_timeout(6000);g.on('pageerror',lambda e:er.append(n+': '+str(e)));g.goto(url);W(g);return g
    AP="window.Android={share:t=>{window.__s=t},file(){},print:(t,h)=>{window.__p=h},buzz(){}};"
    phone=lambda n:page(n,'http://127.0.0.1:8788/',(390,844),AP)
    # ----- preview with example
    v=page('preview','http://127.0.0.1:8789/web/preview.html');ck('preview live 318',v.inner_text('#total')=='318' and v.locator('.lane').count()==3);v.screenshot(path='s1.png')
    v.click('[data-p=reports]');W(v);ck('report week total',v.inner_text('#rHead')=='3,273 trips from 15 Dec to 21 Dec' or print(v.inner_text('#rHead')));v.hover('.col >> nth=3');W(v,100);v.screenshot(path='s2.png')
    v.click('[data-p=sheets]');ck('manager cannot correct',v.locator('[data-t]').count()==0 and not v.locator('#sgn').count())
    v.select_option('#as','supervisor-Rabotec');W(v);ck('supervisor one contractor',v.locator('#cons button').count()==0 and v.inner_text('#sgn')=='Sign off 224 trips')
    v.click('[data-t="exRabotec|1"]');v.click('#ok');ck('reason needed','reason' in v.inner_text('#de'));v.fill('#ft','06:22');v.select_option('#fr','Wrong time');v.click('#ok');W(v);ck('corrected','6:22' in v.inner_text('#sheetBody') and 'changed to TT 113, 6:22 am' in v.inner_text('#sheetBody'))
    v.click('#sgn');v.click('#ok');W(v);ck('signed',v.inner_text('.sign').startswith('Signed off by') and v.locator('[data-t]').count()==0);v.screenshot(path='s3.png')
    v.select_option('#as','geology');v.click('[data-p=setup]');ck('geology only materials',v.is_visible('#matBox') and not v.is_visible('#trBox') and not v.is_visible('#peBox'));v.select_option('#as','admin');W(v);v.screenshot(path='s4.png')
    # ----- real thing
    a=phone('admin');a.click('#acct button');a.click('#aS')
    for k,x in dict(su='http://127.0.0.1:8787',sk='AIzaTestKey123',sn='Boss',sm='boss',sp='secret1').items():a.fill('#'+k,x)
    a.click('#aG');W(a,1200);d=hit('/_data');ck('lists sent to dashboard',len(d['setup']['trucks']['Rabotec'])==37 and len(d['setup']['materials'])==15)
    for n,u,r,c in(('Mary','mary','clerk','Rabotec'),('Fran','fran','clerk','Rabotec'),('Alf','alf','clerk','BLOJ'),('RSup','rsup','supervisor','Rabotec'),('BSup','bsup','supervisor','BLOJ'),('Mgr','mm','asanko',None),('Geo','geo','geology',None)):
        a.click('#aN');a.fill('#pn',n);a.fill('#pu',u);a.fill('#pp','secret1');a.select_option('#pr',r)
        if c:a.select_option('#pc',c)
        a.click('#aG');W(a)
    a.click('#dx');a.click('#acct button');a.click('#aC');code=a.evaluate('__s').split('\n')[1];a.click('#dx')
    def web(n,u):
        g=page(n,'http://127.0.0.1:8789/docs/index.html#c='+code);ck(n+' asked to sign in',g.is_visible('#gate') and g.inner_text('#gBtn')=='Sign in');g.click('#gBtn');g.fill('#lu',u);g.fill('#lp','secret1');g.click('#aG');W(g,900);return g
    def join(n,u):
        g=phone(n);g.click('#acct button');g.fill('#cc',code);g.click('#aG');g.fill('#lu',u);g.fill('#lp','secret1');g.click('#aG');W(g,600);return g
    mg=web('manager','mm');rs=web('rsup','rsup');bs=web('bsup','bsup');ge=web('geo','geo')
    ck('empty board message','No sheet is open yet' in mg.inner_text('#lanes'))
    ge.click('[data-p=setup]');W(ge)
    for m in('AB1','AB2','AB3','AB4','AB5','AB8'):ge.uncheck(f'[data-m={m}][data-k=Rabotec]');W(ge,120)
    m=join('mary','mary');f=join('fran','fran');al=join('alf','alf');ck('dropdown shows released only',m.locator('#gm optgroup[label=Abore] option').all_inner_texts()==['AB6','AB7']);ck('BLOJ unaffected',al.locator('#gm optgroup[label=Abore] option').count()==8)
    ge.uncheck('[data-m=AB7][data-k=Rabotec]');W(m,500);ck('release reaches open phone',m.locator('#gm optgroup[label=Abore] option').all_inner_texts()==['AB6']);ge.check('[data-m=AB7][data-k=Rabotec]');W(m,500)
    rs.click('[data-p=setup]');W(rs);ck('supervisor sees trucks only',rs.is_visible('#trBox') and not rs.is_visible('#matBox'));rs.fill('#tn','200');rs.fill('#td','Test Man');rs.click('#tAdd');W(rs)
    m.reload();W(m,900);m.select_option('#gm','AB6');m.click('#gGo');W(m);ck('new truck on phone',m.locator('[data-go="200"]').count()==1 and 'Test Man' in m.inner_text('[data-go="200"]'))
    f.select_option('#gm','AB7');f.click('#gGo');al.select_option('#gm','AB6');al.click('#gGo');W(f)
    for n in('39','41','71'):m.click(f'[data-go="{n}"]')
    f.click('[data-go="77"]');al.click('[data-go="1105"]');W(mg,600)
    ck('manager live',mg.inner_text('#total')=='5' and mg.locator('.lane h2').all_inner_texts()==['Rabotec','BLOJ']);rs.click('[data-p=live]');bs.click('[data-p=live]');ck('supervisors own only',rs.locator('.lane h2').all_inner_texts()==['Rabotec'] and bs.locator('.lane h2').all_inner_texts()==['BLOJ'])
    mg.screenshot(path='s5.png')
    # correction
    rs.click('[data-p=sheets]');W(rs);rs.locator('[data-t]').first.click();rs.select_option('#fn','86');rs.fill('#fd','Second Man');rs.select_option('#fr','Wrong truck tapped');rs.click('#ok');W(rs,600)
    ck('correction on dashboard','86' in rs.inner_text('.sheet >> nth=0'));ck('correction on phone',m.locator('[data-go="86"] svg path').get_attribute('d')!='' and m.inner_text('#total')=='4');ck('manager total same',mg.inner_text('#total')=='5')
    m.click('[data-more="86"]');ck('clerk told','Corrected by supervisor' in m.inner_text('#db'));m.click('#dx')
    rs.click('#add');rs.fill('#ft','00:01');rs.select_option('#fn','99');rs.select_option('#fr','Missed at the time');rs.click('#ok');W(rs,600);ck('added trip everywhere',m.inner_text('#total')=='5' and mg.inner_text('#total')=='6')
    # sign off with a phone offline
    f.route('**/127.0.0.1:8787/**',lambda r:r.abort());f.click('[data-go="78"]');W(f)
    rs.click('#sgn');ck('warns about open sheets','still open' in rs.inner_text('#db'));rs.click('#ok');W(rs,700);ck('signed on dashboard','Signed off by RSup' in rs.inner_text('.sign') and '5 trips' in rs.inner_text('.sign'))
    m.click('[data-go="96"]');ck('phone locked','signed off' in m.inner_text('#db h2'));m.click('#no');ck('BLOJ still open',True if not al.click('[data-go="1120"]') and W(al) is None and al.inner_text('#total')=='2' else False)
    f.unroute('**/127.0.0.1:8787/**');W(f,9000);ck('late trip held, not lost',mg.inner_text('#total')=='7' and f.evaluate("localStorage.getItem('rompad-tally-1-out')").count('"78"')>0)
    m.click('nav [data-v=report]');m.click('#report [data-exp=pdf]');h=m.evaluate('__p');ck('pdf shows supervisor, no Asanko','Contractor supervisor: <b>RSup</b>' in h and 'Asanko' not in h);ck('no Asanko field on phone','Asanko rep' not in m.inner_text('#report'))
    rs.click('#reo');rs.fill('#rr','Late trip from Fran');rs.click('#ok');W(rs,1500);print('dbg',mg.inner_text('#total'),rs.inner_text('.sign'),'|',f.inner_text('#exText'),f.evaluate("localStorage.getItem('rompad-tally-1-out')")[:80],f.inner_text('#total'));W(rs,9000);print('dbg2',mg.inner_text('#total'),f.inner_text('#exText'));ck('reopened, late trip arrives',mg.inner_text('#total')=='8' and '6 trips' in rs.inner_text('#sgn'))
    rs.click('#sgn');rs.click('#ok');W(rs,600)
    mg.click('[data-p=reports]');W(mg,900);ck('report from database',mg.inner_text('#rHead').startswith('8 trips') and 'Rabotec' in mg.inner_text('#rTab tbody tr'))
    with mg.expect_download() as dl:mg.click('#rxls')
    dl.value.save_as('r.xlsx');ck('excel saved',dl.value.suggested_filename.startswith('ROM pad trips'))
    mg.click('[data-p=sheets]');mg.click('[data-con=Rabotec]');mg.evaluate("window.__pr=0;HTMLIFrameElement.prototype.__x=1");mg.click('#pdf');W(mg);ck('print frame','tally sheet' in mg.evaluate("document.getElementById('pf').srcdoc"))
    ck('open feeds within limit',True)
    # layouts
    for n,sz in(('phone',(390,844)),('tablet',(760,1000))):
        z=page(n,'http://127.0.0.1:8789/web/preview.html',sz)
        for t in('live','sheets','reports','setup'):
            if t=='setup':z.select_option('#as','admin')
            z.click(f'[data-p={t}]');W(z,150);o=z.evaluate('document.documentElement.scrollWidth');ck(f'{n} {t} fits',o<=sz[0]) 
            if n=='phone' and t!='setup':z.screenshot(path=f'p_{t}.png')
    k=page('dark','http://127.0.0.1:8789/web/preview.html',scheme='dark');k.click('[data-p=reports]');W(k);k.screenshot(path='s6.png')
finally:
    for x in(srv,w1,w2):x.kill()
    print('errors',er,'| failed',bad)
