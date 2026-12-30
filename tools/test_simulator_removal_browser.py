"""Local-only regression: item identities, seat and budget removal, quote undo and clean mode.
Membership endpoints are mocked; no real records, email, booking, or WhatsApp requests.
"""
import os,pathlib,threading,urllib.parse,json
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
OUT=pathlib.Path(os.environ.get('REMOVAL_QA_OUTPUT','/tmp/showme-removal-qa'));OUT.mkdir(exist_ok=True)
class H(SimpleHTTPRequestHandler):
 def __init__(self,*a,**k):super().__init__(*a,directory=str(ROOT),**k)
 def log_message(self,*a):pass
 def do_GET(self):
  u=urllib.parse.urlsplit(self.path)
  if u.path=='/pickup/api/simulator/me':
   d=json.dumps({'ok':True,'member':True,'kind':'vendor','hint':'0000','plans':[]}).encode()
   self.send_response(200);self.send_header('Content-Type','application/json');self.end_headers();self.wfile.write(d);return
  if u.path=='/pickup/api/vendor-resources':
   self.send_response(200);self.send_header('Content-Type','text/html');self.end_headers();self.wfile.write(b'<section id="quote"></section><section id="q-print"></section><section id="profit"></section><section id="checklists"></section><section id="templates"></section>');return
  if u.path.startswith('/pickup/api/'):
   self.send_response(401);self.end_headers();return
  if u.path=='/event-day-simulator':self.path='/event-day-simulator.html'
  super().do_GET()
 def do_POST(self):self.send_response(403);self.end_headers()
s=ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=s.serve_forever,daemon=True).start();base='http://127.0.0.1:'+str(s.server_port)
def items(page,kind):return page.locator(f'#sim-plan .pl[data-kind="{kind}"]').evaluate_all('(els)=>els.map(e=>({id:e.dataset.id,transform:e.getAttribute("transform")}))')
def open_section(page,id):
 if not page.locator(id).evaluate('e=>e.open'):page.locator(id+' > summary').click()
def count(page,id):return int(page.locator(id).text_content())
def assert_fit(page,width):
 assert page.evaluate('document.documentElement.scrollWidth===innerWidth'),(width,'page overflow')
with sync_playwright() as p:
 opts={'headless':True,'args':['--no-sandbox','--disable-dev-shm-usage']}
 if os.environ.get('CHROMIUM_EXECUTABLE'):opts['executable_path']=os.environ['CHROMIUM_EXECUTABLE']
 b=p.chromium.launch(**opts)
 for w in [320,390,768,1440]:
  c=b.new_context(viewport={'width':w,'height':900},is_mobile=w<500,has_touch=w<500,reduced_motion='reduce')
  c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) and r.request.method=='GET' else r.abort())
  c.add_init_script("localStorage.setItem('showme-vendor-access',JSON.stringify({token:'local-fake-vendor-token'}));")
  page=c.new_page();page.set_default_timeout(10000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  assert page.goto(base+'/event-day-simulator',wait_until='domcontentloaded').status==200
  page.locator('#sim-plan .pl').first.wait_for()
  assert_fit(page,w);open_section(page,'#s-items');page.locator('#add-kind').select_option('stage')
  initial=items(page,'stage')
  page.locator('#add').click();page.locator('#add').click()
  two=items(page,'stage');assert len(two)==len(initial)+2 and count(page,'#kind-count')==len(two)
  assert page.locator('#kind-instance-label').is_visible()
  first,second=two[-2],two[-1]
  assert page.locator('#kind-instance').input_value()==second['id']
  assert 'Stage or platform' in page.locator('#kind-remove-hint').inner_text()
  if w in [390,1440]:
   page.locator('#s-items').scroll_into_view_if_needed();page.screenshot(path=str(OUT/f'items-{w}.png'),timeout=15000)
  # Choose and remove the older of the two exact objects, not all objects or the newest one.
  page.locator('#kind-instance').select_option(first['id']);page.locator('#remove-kind').click()
  now=items(page,'stage');assert first not in now and second in now and len(now)==len(two)-1
  assert count(page,'#kind-count')==len(now)
  page.locator('#kind-undo').click();assert items(page,'stage')==two
  # Lock the selected object, verify both removal actions blocked, unlock and remove only that object.
  page.locator('#kind-instance').select_option(second['id']);page.locator('#kind-edit').click()
  assert page.locator('#item').input_value()==second['id'];page.locator('#item-lock').click()
  assert page.locator('#item-delete').is_disabled() and page.locator('#remove-kind').is_disabled()
  page.locator('#item-lock').click();page.locator('#item-delete').click()
  assert items(page,'stage')==[x for x in two if x['id']!=second['id']]
  page.locator('#kind-undo').click();assert items(page,'stage')==two
  # One seating unit removal preserves every remaining unit and updates seat totals immediately.
  open_section(page,'#s-seating');seating=page.locator('#f-seating').input_value();before=items(page,seating);prev=int(page.locator('[data-out="seats"]').first.inner_text())
  page.locator('#remove-seat').click();after=items(page,seating)
  assert len(after)==len(before)-1 and set(x['id'] for x in after).issubset(set(x['id'] for x in before))
  assert int(page.locator('[data-out="seats"]').first.inner_text())<prev
  page.locator('#seat-undo').click();assert items(page,seating)==before
  # Clean view does not offer edits, returning to edit doesn't lose the layout.
  page.locator('#edit').click();assert not page.locator('#remove-kind').is_visible()
  page.locator('#edit').click();open_section(page,'#s-items');assert items(page,'stage')==two
  # Budget use mock member: add, remove, restore an exact custom item and its amount.
  page.locator('#sim[data-member="yes"]').wait_for();open_section(page,'#budget')
  page.locator('#b-own-name').fill('QA rig labour');page.locator('#b-own-qty').fill('2');page.locator('#b-own-unit').fill('123');page.locator('#b-own button[type="submit"]').click()
  # The input's property is set by the renderer, use actual value to identify its containing row.
  row=page.locator('.b-row[data-line^="own"]').last;row.locator('input.b-own-name').wait_for()
  assert row.locator('input.b-own-name').input_value()=='QA rig labour'
  row.get_by_role('button',name='Remove budget item QA rig labour').click();assert page.locator('.b-row[data-line^="own"]').count()==0
  page.locator('#b-own-undo').click();row=page.locator('.b-row[data-line^="own"]').last
  assert row.locator('input.b-own-name').input_value()=='QA rig labour'
  assert row.locator('.b-qty input').input_value()=='2' and row.locator('.b-unit input').input_value()=='123'
  # Vendor quote editor: restore one exact deleted line without changing other rows.
  page.locator('[data-mode-to=vendor]').click();page.locator('#vendor-open').wait_for()
  old_rows=page.locator('#q-lines .q-line').count();page.locator('#q-add').click();q=page.locator('#q-lines .q-line').last
  q.locator('.q-name').fill('QA table flowers');q.locator('.q-qty').fill('3');q.locator('.q-price').fill('80')
  q.locator('.q-drop').click();assert page.locator('#q-lines .q-line').count()==old_rows
  page.locator('#q-undo').click();q=page.locator('#q-lines .q-line').last
  assert q.locator('.q-name').input_value()=='QA table flowers' and q.locator('.q-qty').input_value()=='3' and q.locator('.q-price').input_value()=='80'
  assert not errors,(w,errors);assert_fit(page,w)
  print('PASS',w,'exact stages, lock, undo, seats, clean view, budget and quote removal/restore',flush=True)
  c.close()
 b.close()
s.shutdown()
