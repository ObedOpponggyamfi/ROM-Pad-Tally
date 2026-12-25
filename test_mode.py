# The online test version: clerk and dashboard in two tabs, no database
from playwright.sync_api import sync_playwright as P
import subprocess,time
w=subprocess.Popen(['python3','-m','http.server','8792','-d','.'],stdout=-3,stderr=-3);time.sleep(1);er=[];bad=[]
def ck(n,c):
    print('ok  ' if c else 'BAD ',n)
    if not c:bad.append(n)
try:
  with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);c=b.new_context(viewport={'width':1280,'height':860},timezone_id='Africa/Accra',accept_downloads=True)
    c.on('page',lambda g:(g.on('pageerror',lambda e:er.append(str(e))),g.set_default_timeout(6000)))
    d=c.new_page();calls=[];c.on('request',lambda r:calls.append(r.url) if 'firebase' in r.url or 'googleapis.com/v1' in r.url else None)
    d.goto('http://127.0.0.1:8792/index.html');d.evaluate("localStorage.setItem('rp-other-app','keep')");d.wait_for_timeout(700)
    ck('opens without connecting',d.is_visible('#live') and not d.is_visible('#gate') and d.locator('.lane').count()==3);t0=int(d.inner_text('#total'));print('trips so far',t0);d.screenshot(path='s1.png')
    with c.expect_page() as x:d.click('#tClerk')
    k=x.value;k.set_viewport_size({'width':390,'height':844});k.wait_for_timeout(600)
    ck('clerk screen asks for material, no connect',k.is_visible('#gm') and 'Connect' not in k.inner_text('body') and not k.is_visible('#gEx'));k.screenshot(path='s2.png')
    k.select_option('#gm','AB7');k.click('[data-c=Rabotec]');k.fill('#gk','Tester');k.wait_for_timeout(200);ck('tells who else is on',"Sample clerk is on AB6" in k.inner_text('#gWho'));k.click('#gGo');k.wait_for_timeout(300)
    r0=int(k.inner_text('#total'));k.click('#addTruck');k.fill('#an','199');k.fill('#drv','Test Driver');k.click('#yes');k.click('[data-go="199"]');k.wait_for_timeout(500);ck('trip reaches dashboard',int(d.inner_text('#total'))==t0+1 and 'TT 199' in d.inner_text('#feed') and int(k.inner_text('#total'))==r0+1)
    k.screenshot(path='s3.png');k.click('nav [data-v=live]');k.wait_for_timeout(150);ck('clerk sees own contractor',k.locator('.lane h2').all_inner_texts()==['Rabotec']);k.click('nav [data-v=tally]')
    d.click('[data-p=sheets]');ck('manager cannot sign',not d.locator('#sgn').count());d.select_option('#as','supervisor-Rabotec');d.wait_for_timeout(300)
    d.locator('[data-t]').first.click();d.select_option('#fr','Recorded twice');d.click('#del');d.wait_for_timeout(400);ck('correction reaches clerk',int(k.inner_text('#total'))==r0)
    d.click('#sgn');d.click('#ok');d.wait_for_timeout(400);ck('signed',d.inner_text('.sign').startswith('Signed off by'));k.click('.go >> nth=0');ck('clerk locked','signed off' in k.inner_text('#db h2'));k.click('#no')
    d.click('#reo');d.fill('#rr','Testing');d.click('#ok');d.wait_for_timeout(400);ck('reopened',d.locator('#sgn').count()==1)
    d.select_option('#as','geology');d.click('[data-p=setup]');d.wait_for_timeout(200);d.check('[data-m=AB5][data-k=Rabotec]');k.click('#matBtn');ck('stockpile reaches clerk','AB5' in k.inner_text('#cm'));k.click('#dx')
    d.select_option('#as','asanko');d.wait_for_timeout(300);d.click('[data-p=reports]');d.wait_for_timeout(300);print(d.inner_text('#rHead'));ck('week report',d.locator('.col').count()==7);d.select_option('#as','supervisor-BLOJ');d.wait_for_timeout(400);ck('report follows viewer',d.locator('.col').count()==7 and 'Loading' not in d.inner_text('#rHead'));d.select_option('#as','asanko');d.wait_for_timeout(300);d.screenshot(path='s4.png')
    with d.expect_download() as dl:d.click('#rxls')
    ck('excel',dl.value.suggested_filename.endswith('.xlsx'))
    d.reload();d.wait_for_timeout(600);ck('kept after reload','TT 199' in d.inner_text('#feed'))
    d.click('#tClear');d.click('#ok');d.wait_for_timeout(900);k.wait_for_timeout(500);ck('start again',abs(int(d.inner_text('#total'))-t0)<=3 and 'TT 199' not in d.inner_text('#feed') and k.is_visible('#gm'));ck('other sites on the address untouched',d.evaluate("localStorage.getItem('rp-other-app')")=='keep')
    ck('nothing sent out',calls==[])
finally:
    w.kill();print('errors',er,'| failed',bad)
