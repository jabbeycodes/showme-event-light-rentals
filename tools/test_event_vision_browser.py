import http.server, threading, os, pathlib
from playwright.sync_api import sync_playwright
os.chdir(pathlib.Path(__file__).resolve().parent.parent)
output=pathlib.Path(os.environ.get('VISION_TEST_OUTPUT','/tmp/vision-test'));output.mkdir(parents=True,exist_ok=True)
class Handler(http.server.SimpleHTTPRequestHandler):
 def do_GET(self):
  if self.path.split('?')[0] in ('/event-vision','/vendor-resources','/vendors'): self.path=self.path.split('?')[0]+'.html'
  super().do_GET()
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 context=b.new_context(viewport={'width':1440,'height':1050},accept_downloads=True)
 page=context.new_page(); errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(f'http://127.0.0.1:{srv.server_port}/event-vision');page.wait_for_timeout(250);page.screenshot(path=str(output/'vision-desktop.png'),full_page=True)
 assert '250 / 250' in page.locator('#ev-seats').inner_text()
 assert '25 tables' in page.locator('#ev-tables').inner_text()
 assert page.locator('#ev-canvas').evaluate('(el)=>{const a=el.getContext("2d").getImageData(0,0,el.width,el.height).data;return new Set(Array.from(a.slice(0,160000))).size>12}') # raster varied
 start=page.locator('#ev-canvas').evaluate('(el)=>el.toDataURL()')
 page.locator('[data-moment=day]').click();page.wait_for_timeout(100);assert page.locator('#ev-mode-badge').inner_text()=='DAY SETUP • DAY'
 assert page.locator('#ev-canvas').evaluate('(el)=>el.toDataURL()') != start
 page.locator('#ev-right').click();page.wait_for_timeout(100)
 page.locator('#ev-plan-view').click();assert page.locator('#ev-edit').is_visible()
 page.screenshot(path=str(output/'vision-plan.png'),full_page=True)
 page.locator('#ev-selected').select_option('g0')
 # change dimensions to small and verify no overbooking
 page.locator('#ev-width').fill('9');page.locator('#ev-length').fill('12');page.locator('#ev-fit').click()
 assert 'not seated' in page.locator('#ev-layout-warning').inner_text()
 page.locator('#ev-reset').click()
 page.locator('#ev-event').select_option('engagement');page.locator('#ev-theme').select_option('rose');page.locator('#ev-guests').fill('120');page.locator('#ev-fit').click()
 assert '120 / 120' in page.locator('#ev-seats').inner_text()
 page.locator('#ev-save').click();assert 'saved' in page.locator('#ev-status').inner_text()
 page.locator('#ev-reset').click();page.locator('#ev-load').click();assert page.locator('#ev-event').input_value()=='engagement'
 page.locator('#ev-budget').fill('25000');page.locator('#ev-budget').press('Tab')
 page.locator('#ev-copy').click();link=page.locator('#ev-share-url').input_value();assert '#v1:' in link and 'engagement' in link and 'budget=0' in link
 page.locator('#ev-share-budget').check();page.locator('#ev-copy').click();assert 'budget=25000' in page.locator('#ev-share-url').input_value()
 page.locator('#ev-share-budget').uncheck()
 other=context.new_page();other.goto(link);assert other.locator('#ev-guests').input_value()=='120';assert other.locator('#ev-theme').input_value()=='rose';assert not other.locator('#ev-budget').input_value()
 with page.expect_download() as dl:page.locator('#ev-download').click()
 print('PNG export:',dl.value.suggested_filename);dl.value.save_as(str(output/'vision-export.png'))
 assert pathlib.Path(str(output/'vision-export.png')).read_bytes().startswith(b'\x89PNG')
 assert 'wa.me/233542087876' in page.locator('#ev-quote').get_attribute('href')
 print('browser errors',errors);assert not errors
 mobile=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2)
 m=mobile.new_page();m.goto(f'http://127.0.0.1:{srv.server_port}/event-vision');m.screenshot(path=str(output/'vision-mobile.png'),full_page=True)
 assert m.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
 assert m.locator('#ev-canvas').is_visible();m.locator('#ev-plan-view').click();assert m.locator('#ev-edit').is_visible()
 m.locator('#ev-event').select_option('corporate');m.locator('#ev-layout').select_option('theatre');m.locator('#ev-guests').fill('100');m.locator('#ev-fit').click()
 assert '100 / 100' in m.locator('#ev-seats').inner_text();m.screenshot(path=str(output/'vision-mobile-theatre.png'),full_page=True)
 with m.expect_download() as md:m.locator('#ev-download').click()
 md.value.save_as(str(output/'vision-mobile-export.png'))
 assert pathlib.Path(output/'vision-mobile-export.png').read_bytes().startswith(b'\x89PNG')
 page.pdf(path=str(output/'vision-print.pdf'),format='A4',print_background=True)
 assert pathlib.Path(output/'vision-print.pdf').read_bytes().startswith(b'%PDF')
 print('PASS: desktop and 390px mobile scene, live settings, presets, capacity, local save/restore, budget-sharing opt-in, export and quote')
 b.close()
srv.shutdown()
