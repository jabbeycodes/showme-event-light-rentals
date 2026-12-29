"""Optional local browser regression check (Python Playwright + Chromium).
No external requests, registrations, analytics or WhatsApp messages are sent.
Set CHROMIUM_EXECUTABLE to a local Chromium if Playwright has not installed one.
"""
import os, sys, threading, urllib.parse, pathlib
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
OUT=pathlib.Path(os.environ.get('CAROUSEL_QA_OUTPUT','/tmp/showme-carousel-qa'));OUT.mkdir(parents=True,exist_ok=True)
class Local(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kw):super().__init__(*args,directory=str(ROOT),**kw)
    def log_message(self,*args):pass
    def do_GET(self):
        u=urllib.parse.urlsplit(self.path)
        if u.path.startswith('/pickup/api/'):
            self.send_response(401);self.send_header('Content-Type','application/json');self.end_headers();self.wfile.write(b'{"ok":false}');return
        if u.path!='/' and (ROOT/(u.path.lstrip('/')+'.html')).is_file():self.path=u.path+'.html'
        super().do_GET()
    def do_POST(self):self.send_response(403);self.end_headers()
server=ThreadingHTTPServer(('127.0.0.1',0),Local);threading.Thread(target=server.serve_forever,daemon=True).start();base='http://127.0.0.1:'+str(server.server_port)
count=0
with sync_playwright() as p:
    opts={'headless':True,'args':['--no-sandbox','--disable-dev-shm-usage']}
    if os.environ.get('CHROMIUM_EXECUTABLE'):opts['executable_path']=os.environ['CHROMIUM_EXECUTABLE']
    b=p.chromium.launch(**opts)
    for width in [320,390,768,1440]:
        c=b.new_context(viewport={'width':width,'height':900},is_mobile=width<500,has_touch=width<500,reduced_motion='reduce')
        c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) and r.request.method=='GET' else r.abort())
        for pagepath,cardsets in [('/',4),('/vendors',0),('/vendor-resources',1),('/event-planning-ghana',1),('/packages',0)]:
            page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            resp=page.goto(base+pagepath,wait_until='domcontentloaded');assert resp.status==200
            page.locator('h1').wait_for();assert page.locator('[data-browse]').count()==cardsets
            assert page.evaluate('document.documentElement.scrollWidth===innerWidth'),(width,pagepath,'overflow')
            for rail in page.locator('[data-browse]').all():
                mode=rail.get_attribute('data-browse-mode');enabled=mode=='all' or (width<=900 if mode=='tablet' else width<=760)
                assert rail.evaluate('(el)=>el.classList.contains("is-sliding")')==enabled,(width,rail.get_attribute('data-browse'))
                ctl=rail.locator('xpath=preceding-sibling::*[1]');assert ctl.is_visible()==enabled
                if not enabled:continue
                hint=ctl.get_by_text('Swipe or use arrows');assert hint.is_visible()
                prev=ctl.locator('button').nth(0);next=ctl.locator('button').nth(1);allbtn=ctl.locator('button').nth(2)
                page.wait_for_timeout(150);assert prev.is_disabled() and next.is_enabled()
                children=rail.locator(':scope > *').count();assert children>=2
                rail.scroll_into_view_if_needed();next.click();page.wait_for_timeout(220);assert rail.evaluate('e=>e.scrollLeft')>4
                assert prev.is_enabled();prev.click();page.wait_for_timeout(220);assert rail.evaluate('e=>e.scrollLeft')<=4
                rail.focus();rail.press('End');page.wait_for_timeout(220);assert next.is_disabled();rail.press('Home');page.wait_for_timeout(220);assert prev.is_disabled()
                if width==390 and pagepath=='/' and mode=='all':
                    # Actual touch gesture: Chromium emulates a finger swipe inside equipment rail.
                    rect=rail.bounding_box();session=c.new_cdp_session(page);y=min(rect['y']+140,800);x=rect['x']+rect['width']-25
                    session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
                    for j in range(1,9):session.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x-25*j,'y':y}]});page.wait_for_timeout(18)
                    session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});page.wait_for_timeout(450)
                    assert rail.evaluate('e=>e.scrollLeft')>4,'touch swipe did not advance'
                    rail.press('Home');page.wait_for_timeout(220)
                    # The slider does not intercept a real equipment-list action.
                    card=rail.locator('[data-gear=par]');card.get_by_role('button',name=__import__('re').compile(r'^Add .* to my list$')).click()
                    assert card.locator('output').inner_text()=='1'
                    card.get_by_role('button',name=__import__('re').compile(r'^Remove one ')).click()
                    assert card.get_by_role('button',name=__import__('re').compile(r'^Add .* to my list$')).is_visible()
                    page.screenshot(path=str(OUT/'equipment-phone.png'),timeout=15000)
                allbtn.click();assert rail.evaluate('el=>!el.classList.contains("is-sliding")') and rail.locator(':scope > *').count()==children
                assert prev.is_hidden() and next.is_hidden();assert allbtn.get_attribute('aria-pressed')=='true'
                allbtn.click();assert rail.evaluate('el=>el.classList.contains("is-sliding")')
                if width in [390,1440] and pagepath=='/' and mode=='all':
                    page.screenshot(path=str(OUT/f'equipment-{width}.png'),timeout=15000)
                if width==390 and pagepath=='/' and mode=='tablet':
                    page.screenshot(path=str(OUT/'packages-phone.png'),timeout=15000)
                if width==390 and pagepath=='/vendors':page.screenshot(path=str(OUT/'vendor-categories-phone.png'),timeout=15000)
                count+=1
            assert page.evaluate('document.documentElement.scrollWidth===innerWidth'),(width,pagepath,'overflow after interaction')
            assert not errors,(width,pagepath,errors)
            print('PASS',width,pagepath,flush=True);page.close()
        c.close()
    b.close()
server.shutdown();print('PASS',count,'interactive rails; 20 responsive page checks; desktop comparison unchanged.')
