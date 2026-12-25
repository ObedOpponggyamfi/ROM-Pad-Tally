from playwright.sync_api import sync_playwright as P
import subprocess,time,json,urllib.request as q,base64,sys
srv=subprocess.Popen(['node','test/mock.js'],stderr=subprocess.PIPE);web=subprocess.Popen(['python3','-m','http.server','8788','-d','www'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
er=[];bad=[]
def ck(n,c):
    print('ok  ' if c else 'BAD ',n); 
    if not c: bad.append(n)
def hit(p,b=b'0'): return json.loads(q.urlopen(q.Request('http://127.0.0.1:8787'+p,data=b)).read())
try:
  with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def phone(n):
        c=b.new_context(viewport={'width':390,'height':844},timezone_id='Africa/Accra')
        c.add_init_script("window.Android={share:t=>{window.__s=t},file:(n,m,d)=>{window.__f=[n,m,d]},print:(t,h)=>{window.__p=h},buzz(){window.__b=(window.__b||0)+1}};const F=fetch;window.fetch=(u,o)=>F(String(u).replace('https://identitytoolkit.googleapis.com/v1/accounts:','http://127.0.0.1:8787/idp/').replace('https://securetoken.googleapis.com/v1/token','http://127.0.0.1:8787/tk'),o)")
        g=c.new_page();g.on('pageerror',lambda e:er.append(n+': '+str(e)));g.goto('http://127.0.0.1:8788/');g.wait_for_timeout(200);return g
    W=lambda g,t=250:g.wait_for_timeout(t)
    def sheet(g,m,clerk=None,con=None):
        g.select_option('#gm',m)
        if con:g.click(f'[data-c={con}]')
        if clerk:g.fill('#gk',clerk)
        g.click('#gGo');W(g)
    # ---- not connected
    s=phone('solo');ck('opens on material question',s.is_visible('#gm') and not s.is_visible('#gMore'))
    s.screenshot(path='test/1.png');sheet(s,'AB6','Mary','Rabotec');ck('truck list',s.locator('.t').count()==37)
    for n in('39','41','78'):s.click(f'[data-go="{n}"]')
    s.click('[data-more="80"]');s.click('#gone');ck('truck off list',s.locator('.t').count()==36)
    s.click('[data-more="86"]');s.fill('#drv','New Man');s.press('#drv','Tab');s.click('#dx')
    ck('vibrates',s.evaluate('__b')==3);s.click('nav [data-v=report]');s.click('[data-copy=msgRep]');ck('share text',"Total Trips ...... 3" in s.evaluate('__s'))
    s.click('#report [data-exp=pdf]');h=s.evaluate('__p');ck('pdf page','Material: <b>AB6</b>' in h and 'Total trips: <b>3</b>' in h)
    s.click('#report [data-exp=xls]');f=s.evaluate('__f');open('test/t.xlsx','wb').write(base64.b64decode(f[2]));ck('xlsx name',f[0].startswith('Rabotec tally 20') and f[0].endswith('.xlsx'))
    s.reload();W(s);ck('kept after restart',s.inner_text('#total')=='3' and not s.is_visible('#gate'))
    s.click('#newShift');sheet(s,'AB7','Francisca');ck('second clerk same phone, count shared',s.inner_text('#total')=='3');ck('remembers list and driver',s.locator('.t').count()==36 and 'New Man' in s.inner_text('[data-go="86"]'))
    s.click('nav [data-v=live]');ck('live shows own sheets',s.locator('.ph').count()==2);
    # ---- first admin
    a=phone('admin');a.click('#acct button');a.click('#aS');a.click('#aR');W(a);ck('rules shared','"days"' in a.evaluate('__s'))
    for k,v in dict(su='http://127.0.0.1:8787',sk='AIzaTestKey123',sn='Boss',sm='boss',sp='secret1').items():a.fill('#'+k,v)
    a.click('#aG');W(a,600);ck('admin made','People' in a.inner_text('#db h2'))
    for n,u,r,c in(('Mary','mary','clerk','Rabotec'),('Francisca','fran','clerk','Rabotec'),('Alfred','alf','clerk','BLOJ'),('Sup','sup','supervisor','BLOJ'),('Manager','mm','asanko',None)):
        a.click('#aN');a.fill('#pn',n);a.fill('#pu',u);a.fill('#pp','secret1');a.select_option('#pr',r)
        if c:a.select_option('#pc',c)
        a.click('#aG');W(a,300)
    ck('five people added',a.locator('[data-u]').count()==5);a.screenshot(path='test/2.png');a.click('#dx');a.click('#acct button');a.click('#aC');code=a.evaluate('__s');a.click('#dx')
    def join(n,u,pw='secret1'):
        g=phone(n);g.click('#acct button');g.fill('#cc',code);g.click('#aG');g.fill('#lu',u);g.fill('#lp',pw);g.click('#aG');W(g,500);return g
    x=join('wrong','mary','nope12');ck('wrong password message','not right' in x.inner_text('#aErr'));x.close()
    m=join('mary','mary');f=join('fran','fran');al=join('alf','alf');sp=join('sup','sup');mm=join('mgr','mm')
    m.select_option('#gm','AB6');ck('clerk locked to contractor',m.locator('#gc button').count()==1 and m.input_value('#gk')=='Mary');m.click('#gGo');sheet(f,'AB7');sheet(al,'AB6')
    for n in('39','41'):m.click(f'[data-go="{n}"]')
    f.click('[data-go="77"]');al.click('[data-go="1105"]');W(m,500)
    ck('two phones one count',m.inner_text('#total')=='3' and f.inner_text('#total')=='3');ck('other contractor hidden',al.inner_text('#total')=='1')
    ck('manager opens on live, all contractors',mm.is_visible('#live') and mm.locator('.lane h2').all_inner_texts()==['Rabotec','BLOJ'] and mm.inner_text('#total')=='4' and not mm.is_visible('nav'))
    sp.click('nav [data-v=live]');ck('supervisor sees own only',sp.locator('.lane h2').all_inner_texts()==['BLOJ'] and not sp.is_visible('#as'))
    mm.select_option('#as','Rabotec');ck('manager can filter',mm.inner_text('#total')=='3');mm.select_option('#as','');mm.screenshot(path='test/3.png')
    m.click('#undo');W(m,400);ck('undo reaches manager',mm.inner_text('#total')=='3')
    # ---- offline
    hit('/_down',b'1');f.click('[data-go="78"]');f.click('[data-go="79"]') ;W(f,400)
    if f.is_visible('#dlg'):f.click('#yes')
    ck('offline keeps counting',f.inner_text('#total')=='4' and 'Waiting' in f.inner_text('#exText'));hit('/_down',b'0');W(f,14000);ck('catches up',mm.inner_text('#total')=='5' and 'Live' in f.inner_text('#exText'))
    hit('/_revoke');W(f,4500);al.click('[data-go="1120"]');W(al,700);ck('login refresh keeps live',mm.inner_text('#total')=='6')
    d=hit('/_data');ck('stored trips',sum(len(x['trips']) for c in d['days'].values() for y in c.values() for x in y['sheets'].values())==6)
    mm.click('[data-sheet=Rabotec]');mm.click('#db [data-exp=pdf]');ck('manager pdf has both sheets','AB6' in mm.evaluate('__p') and 'AB7' in mm.evaluate('__p'));open('test/p.html','w').write(mm.evaluate('__p'));mm.click('#dx')
    # ---- removed access
    a.click('#acct button');a.click('#aP');W(a);a.locator('.li',has_text='Alfred').locator('button').click();a.select_option('#pr','off');a.click('#aG');W(a);al.reload();W(al,700);ck('removed clerk signed out',al.evaluate("localStorage.getItem('rp-me')")is None)
    # ---- example and back key
    s.evaluate("RPUI.back()");ck('back goes to tally',s.evaluate("document.body.dataset.v")=='tally');s.click('#newShift');s.click('#gEx');s.click('#yes');W(s);ck('example',s.inner_text('#total')=='134')
    s.set_viewport_size({'width':360,'height':700});ck('fits 360',s.evaluate('document.documentElement.scrollWidth')==360)
    g=b.new_page();g.set_content(open('test/p.html').read());g.pdf(path='test/p.pdf',prefer_css_page_size=True)
    m.screenshot(path='test/4.png')
finally: srv.kill();web.kill();print('errors',er,'| failed',bad)
