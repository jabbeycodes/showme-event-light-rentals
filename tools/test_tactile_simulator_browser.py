"""Tactile simulator regression; use CHROMIUM_EXECUTABLE for local Chromium.
Only loopback HTTP; external requests and all POSTs blocked. Feedback uses stubs
for capability and invocation testing, not a claim about physical iOS haptics.
"""
import os, pathlib, threading, urllib.parse
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
OUT=pathlib.Path(os.environ.get('TACTILE_QA_OUTPUT','/tmp/showme-tactile-qa'));OUT.mkdir(parents=True,exist_ok=True)
class H(SimpleHTTPRequestHandler):
 def __init__(self,*a,**k):super().__init__(*a,directory=str(ROOT),**k)
 def log_message(self,*a):pass
 def do_GET(self):
  u=urllib.parse.urlsplit(self.path)
  if u.path.startswith('/pickup/api/'):
   self.send_response(401);self.send_header('Content-Type','application/json');self.end_headers();self.wfile.write(b'{"ok":false}');return
  if u.path=='/event-day-simulator':self.path='/event-day-simulator.html'
  super().do_GET()
 def do_POST(self):self.send_response(403);self.end_headers()
s=ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=s.serve_forever,daemon=True).start();base='http://127.0.0.1:'+str(s.server_port)
with sync_playwright() as p:
 opts={'headless':True,'args':['--no-sandbox','--disable-dev-shm-usage']}
 if os.environ.get('CHROMIUM_EXECUTABLE'):opts['executable_path']=os.environ['CHROMIUM_EXECUTABLE']
 b=p.chromium.launch(**opts)
 for width in [320,390,768,1440]:
  ctx=b.new_context(viewport={'width':width,'height':900},is_mobile=width<500,has_touch=width<500,reduced_motion='reduce');ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) and r.request.method=='GET' else r.abort())
  ctx.add_init_script('''window.__feedback={vibration:0,ticks:0,opened:0};Object.defineProperty(navigator,'vibrate',{configurable:true,value:n=>{if(n>0)window.__feedback.vibration++;return true;}});window.AudioContext=class {constructor(){this.currentTime=0;this.state='running';this.destination={};window.__feedback.opened++;}resume(){return Promise.resolve();}createOscillator(){return{frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},start(){window.__feedback.ticks++;},stop(){}};}createGain(){return{gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}};}};''')
  page=ctx.new_page();err=[];page.on('pageerror',lambda e:err.append(str(e)))
  resp=page.goto(base+'/event-day-simulator',wait_until='domcontentloaded');assert resp.status==200
  page.locator('#f-guests-range').wait_for();assert page.locator('.tactile-scale').count()==10
  assert page.evaluate('document.documentElement.scrollWidth===innerWidth'),(width,'overflow')
  assert page.evaluate('window.__feedback.opened')==0,'no audio before gesture'
  page.locator('#f-type').select_option(label='Engagement')
  # A true native range input (not a numeric text entry): index 11 is 120 guests.
  page.locator('#f-guests-range').fill('11');page.wait_for_timeout(180)
  assert page.locator('#f-guests').input_value()=='120'
  assert page.locator('#g-seating').input_value()=='120';assert page.locator('#g-budget').input_value()=='120'
  assert page.locator('[data-out=seats]').first.inner_text()=='120'
  assert page.locator('#f-guests-range').get_attribute('aria-valuetext')=='120 guests'
  page.locator('#f-target-range').fill('12');page.wait_for_timeout(280);assert page.locator('#f-target').input_value()=='60000';assert page.locator('#b-target').input_value()=='60000'
  page.get_by_role('button',name='Fit my plan',exact=True).click();page.wait_for_timeout(300);assert page.locator('#g-total').inner_text()=='GH₵60,500'
  if width==390:
   page.locator('#setup').scroll_into_view_if_needed();page.screenshot(path=str(OUT/'setup-phone.png'),timeout=15000)
  # Exact field remains precise even between range detents.
  page.locator('#f-guests').fill('127');page.locator('#f-guests').press('Tab');page.wait_for_timeout(100)
  assert page.locator('#f-guests-range').get_attribute('aria-valuetext')=='127 guests'
  assert page.locator('#g-seating').input_value()=='127'
  r=page.locator('#f-guests-range');r.focus();r.press('ArrowRight');page.wait_for_timeout(240)
  assert page.locator('#f-guests').input_value()=='140'
  after=page.evaluate('window.__feedback');assert after['vibration']>0 and after['ticks']>0,after
  # Physical finger drag in mobile Chromium. Desktop keyboard and pointer are tested elsewhere.
  if width==390:
   r.scroll_into_view_if_needed();box=r.bounding_box();client=ctx.new_cdp_session(page);x=box['x']+box['width']*.22;y=box['y']+box['height']/2
   client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
   for j in range(1,7):client.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+box['width']*.12*j/6,'y':y}]});page.wait_for_timeout(35)
   client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});page.wait_for_timeout(350)
   assert int(page.locator('#f-guests').input_value())>140
  # Mute stops feedback but state still updates.
  page.locator('#tactile-feedback').click();assert page.locator('#tactile-feedback').get_attribute('aria-pressed')=='false';before=page.evaluate('window.__feedback');r.focus();r.press('ArrowLeft');page.wait_for_timeout(200);assert page.evaluate('window.__feedback')==before
  # Dimensions respect canonical meters, including units switch.
  page.locator('#s-space summary').click();page.locator('#f-w-range').fill('24');page.wait_for_timeout(150);assert page.locator('#f-w').input_value()=='30';page.get_by_role('button',name='Feet',exact=True).click();assert page.locator('#f-w-range').get_attribute('aria-valuetext')=='98.4 ft'
  page.locator('#f-w-range').fill('25');page.wait_for_timeout(150);assert float(page.locator('#f-w').input_value())==101.7
  page.locator('#s-seating summary').click();page.locator('#g-seating-range').fill('11');page.wait_for_timeout(160);assert page.locator('#f-guests').input_value()=='120'
  page.locator('#f-aisle-range').fill('12');page.wait_for_timeout(120);assert page.locator('#f-aisle-range').get_attribute('aria-valuetext')=='5.9 ft'
  assert not err,(width,err);assert page.evaluate('document.documentElement.scrollWidth===innerWidth'),(width,'overflow after edits')
  page.wait_for_timeout(350);page.reload(wait_until='domcontentloaded');page.locator('#f-guests-range').wait_for();assert page.locator('#tactile-feedback').get_attribute('aria-pressed')=='false';assert page.locator('#f-guests').input_value()=='120'
  print('PASS',width,'guest/budget/venue range, exact input, feedback calls and mute, reload, no page overflow',flush=True);ctx.close()
 b.close()
s.shutdown()
