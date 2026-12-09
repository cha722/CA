from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess,json,os
uid='YLJDBp1UooQ9A3GAlczvI7SQB8V2'
url='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-coach/accounts'
payload={'localId':uid,'email':'coachahmed@gymoyifdsc3567w883ewy.com','password':'emulator-only-password','emailVerified':True}; print(subprocess.check_output(['curl','--noproxy','*','-sS','-X','POST',url,'-H','Authorization: Bearer owner','-H','Content-Type: application/json','-d',json.dumps(payload)]).decode()[:200],flush=True)
import http.server,threading,functools
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=os.environ['CA_TEST_WEB']))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CA_CHROMIUM'),args=['--no-sandbox','--disable-gpu']);p=b.new_page(viewport={'width':390,'height':844})
 p.on('pageerror',lambda e: print('PAGE ERROR',e,flush=True))
 p.goto('http://127.0.0.1:'+str(server.server_port));assert p.evaluate("""async () => (await Promise.all(['main.png','fitness.png','achievement.png','welcome.png','main.webp','fitness.webp','achievement.webp','welcome.webp'].map(src => new Promise(resolve => {const img=new Image();img.onload=()=>resolve(img.naturalWidth>0 && img.naturalHeight>0);img.onerror=()=>resolve(false);img.src='assets/'+src;})))).every(Boolean)"""),'A coach image could not decode';p.locator('.gate img').wait_for();assert p.locator('.gate img').evaluate("""img => {const r=img.getBoundingClientRect();return img.complete && img.naturalWidth>0 && getComputedStyle(img).objectFit==='contain' && Math.abs(r.width/r.height-img.naturalWidth/img.naturalHeight)<0.02 && r.left>=0 && r.right<=innerWidth;}"""),'Login artwork must fit fully on mobile';p.get_by_label('Coach password').fill('emulator-only-password');p.get_by_role('button',name='Open workspace').click();p.get_by_text('Today’s schedule',exact=True).wait_for(timeout=20000)
 def page(route):p.evaluate("hash=>location.hash=hash",route);p.wait_for_timeout(150)
 def btn(n):return p.get_by_role('button',name=n,exact=True)
 def form():return p.locator('dialog[open]')
 def submit(n='Save'):form().get_by_role('button',name=n,exact=True).click();p.wait_for_timeout(350);assert not form().count(),p.locator('dialog').inner_text()
 assert p.locator('.quick-actions').get_by_text('0 clients',exact=True).is_visible();page('clients');btn('Add client').click();form().get_by_label('Name',exact=True).fill('Test athlete');submit()
 page('schedule');assert p.locator('.timetable.day').is_visible();p.locator('[name=calendarView]').select_option('week');assert p.locator('.calendar-day-head').count()==7;p.locator('[name=calendarView]').select_option('month');assert p.locator('.month-date').count()==42;p.locator('[name=calendarView]').select_option('day');p.locator('[data-act=bookSlot]').first.click();assert form().locator('[name=start]').input_value()=='07:00';form().get_by_role('button',name='Close').click();btn('Book session').click();form().locator('[name=client]').select_option(label='Test athlete');submit();btn('Record').click();btn('Add exercise').wait_for()
 btn('Add exercise').click();form().get_by_label('Find exercise').fill('Bench Press');p.locator('.exercise-option').first.click();submit('Add exercise')
 def value(k,v):p.locator('[data-set="0"][data-key="'+k+'"]').fill(v);p.locator('[data-set="0"][data-key="'+k+'"]').press('Tab');p.wait_for_timeout(350)
 value('weight','50');value('reps','8');p.locator('[data-set="0"][data-key=done]').check();p.wait_for_timeout(450);btn('Save session').click();submit('Save session');p.reload();p.get_by_text('50 kg × 8 · working').wait_for();p.get_by_role('link',name='‹ Client profile').click();p.get_by_role('heading',name='Test athlete',exact=True).wait_for();p.get_by_text('Strength progress',exact=True).wait_for();assert '50 kg × 8' in p.locator('main').inner_text();btn('Log body weight').click();form().get_by_label('Body weight').fill('75');assert form().locator('[name=unit] option').count()==2;submit();p.locator('.metric').get_by_text('75 kg',exact=True).wait_for();p.get_by_role('link',name='All exercise progress').click();p.reload();p.get_by_text('Personal records',exact=True).wait_for()
 page('progress');p.locator('[name=filterClient]').select_option(label='Test athlete');p.get_by_text('Personal records',exact=True).wait_for();assert '50 kg × 8' in p.locator('main').inner_text()
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 p.set_viewport_size({'width':1366,'height':880});page('home');p.get_by_text('Today’s schedule',exact=True).wait_for();assert p.evaluate('document.documentElement.scrollWidth<=innerWidth');assert p.locator('.side nav a').count()==5;assert p.evaluate('Promise.all(Array.from(document.images,i=>i.decode().then(()=>i.naturalWidth>0))).then(a=>a.every(Boolean))')
 print('PASS authenticated dashboard, client, booking, workout, 50 kg × 8, finish, refresh, progress, mobile and desktop.',flush=True)
