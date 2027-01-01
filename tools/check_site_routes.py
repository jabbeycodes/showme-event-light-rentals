import collections,re,sys,json
from pathlib import Path
import xml.etree.ElementTree as ET
from urllib.parse import urljoin,urlsplit,unquote,parse_qs
from lxml import html
root=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parents[1]
HOST='rentals.showmeworld.app'
BASE='https://'+HOST
known_worker={'/pickup','/pickup-form'}
sources={p.relative_to(root).as_posix():p for p in root.rglob('*.html') if '.git' not in p.parts}
docs={f:html.fromstring(p.read_text()) for f,p in sources.items()}
redirects={}
for line in (root/'_redirects').read_text().splitlines():
 if line.strip() and not line.startswith('#'):
  a,b,status=line.split()[:3];redirects[a]=(b,status)
def route(f):return '/' if f=='index.html' else '/'+f.removesuffix('.html')
def file_target(path):
 path=unquote(path).rstrip('/') or '/'
 if path=='/':return 'index.html'
 if path.endswith('.html') and path[1:] in docs:return path[1:]
 if path[1:]+'.html' in docs:return path[1:]+'.html'
 if (root/path.lstrip('/')).is_file():return path[1:]
 return None
def walk_redirect(path):
 trail=set()
 while path in redirects:
  if path in trail:return None
  trail.add(path);path=urlsplit(redirects[path][0]).path
 return path
c=collections.Counter(); issues=[]; asset_paths=set();target_paths=set();frag_pairs=set(); hrefs=set(); redirects_used=collections.Counter();ext=collections.Counter();byfile=collections.defaultdict(list)
def validate(f,key,v,base=None,fragment=True):
 if not v:return
 if v.startswith(('#','/')) or v.startswith('https://') or not urlsplit(v).scheme:
  try:u=urlsplit(urljoin(base or BASE+route(f),v))
  except Exception as e:issues.append((f,key,v,'parse'));return
 else:
  ext[urlsplit(v).scheme]+=1;return
 if u.hostname not in (HOST,'www.'+HOST):
  ext[u.hostname]+=1;return
 # Previews not used in source; empty fragment means page top.
 p=u.path or '/'
 if key in ('href','xlink:href'): hrefs.add((p,u.query,u.fragment));c['href occurrences']+=1
 if p in redirects: redirects_used[p]+=1
 rp=walk_redirect(p)
 if rp is None: issues.append((f,key,v,'redirect loop'));return
 if rp in known_worker:
  c['worker occurrences']+=1;target_paths.add(rp);return
 tf=file_target(rp)
 if not tf:issues.append((f,key,v,'missing target')); return
 if tf in docs:
  target_paths.add(rp)
  if u.fragment and fragment:
   frag=unquote(u.fragment)
   frag_pairs.add((tf,frag))
   if len(docs[tf].xpath('//*[@id=$id or (self::a and @name=$id)]',id=frag))!=1:
    issues.append((f,key,v,'missing/duplicate fragment'))
 else:asset_paths.add(tf)
 c['valid occurrences']+=1
 for occurrence in [(key,v)]:byfile[f].append(occurrence)
for f,t in docs.items():
 for e in t.iter():
  for k in ['href','xlink:href','src','poster','action','data-share-url','data-src','data-href','data-url']:
   if k in e.attrib:validate(f,k,e.get(k),fragment=e.tag!='link')
  for k in ['srcset','imagesrcset']:
   if k in e.attrib:
    for item in e.get(k).split(','):
     toks=item.strip().split()
     if toks:validate(f,k,toks[0])
  if e.tag=='meta':
   prop=e.get('property') or e.get('name') or ''
   content=e.get('content') or ''
   if prop in ('og:url','og:image','og:video','og:image:secure_url','twitter:image'):validate(f,prop,content,fragment=False)
   if (e.get('http-equiv') or '').lower()=='refresh':
    m=re.search(r'url\s*=\s*(.*)',content,re.I)
    if m:validate(f,'refresh',m[1].strip())
  if e.tag=='script' and e.get('type')=='application/ld+json':
   try:j=json.loads(e.text or '')
   except:issues.append((f,'schema','','invalid JSON'));continue
   def recurse(o):
    if isinstance(o,dict):
     for k,v in o.items():
      if isinstance(v,str) and k in ('url','image','logo','mainEntityOfPage','item') and HOST in v:
       validate(f,'schema '+k,v,fragment=False)
      elif isinstance(v,(list,dict)):recurse(v)
    elif isinstance(o,list):
     for x in o:recurse(x)
   recurse(j)
  if e.tag=='script' and not e.get('src') and e.text:
   for m in re.finditer(r'location\.replace\(\s*["\']([^"\']+)["\']',e.text):validate(f,'js redirect',m[1])
 for m in re.finditer(r'url\(\s*["\']?([^"\')]+)',sources[f].read_text()):
  v=m[1].strip()
  if v and not v.startswith(('data:','var(','#','%23')): validate(f,'css url inline',v)
for p in root.glob('*.css'):
 for m in re.finditer(r'url\(\s*["\']?([^"\')]+)',p.read_text()):
  v=m[1].strip()
  if v and not v.startswith(('data:','var(','#','%23')):validate(p.name,'css url',v,base=BASE+'/'+p.name)
# Feed XML, LLMS text URLs; canonical sitemap coverage
sitemap=ET.parse(root/'sitemap.xml')
locs=[x.text for x in sitemap.findall('.//{*}loc')]
for u in locs:validate('sitemap.xml','loc',u,base=BASE+'/sitemap.xml')
t=ET.parse(root/'feed.xml')
for n in t.getroot().iter():
 if n.tag in ('link','guid','{http://www.w3.org/2005/Atom}link'):
  v=n.get('href') or (n.text or '').strip()
  if v.startswith(('http','/')):validate('feed.xml','feed '+n.tag,v,base=BASE+'/feed.xml')
for v in re.findall(r'https://'+re.escape(HOST)+r'[^\s),]*',(root/'llms.txt').read_text()):validate('llms.txt','llms',v,base=BASE+'/llms.txt')
for a,(b,status) in redirects.items():validate('_redirects','redirect target',b,base=BASE+'/_redirects')
canonical={}
for f,t in docs.items():
 canon=t.xpath('//link[@rel="canonical"]/@href');robots=t.xpath('//meta[@name="robots"]/@content')
 if canon:
  canonical[f]=canon[0]
  correct=BASE+route(f)
  if len(canon)!=1 or canon[0]!=correct:issues.append((f,'canonical',','.join(canon),'expected '+correct))
 if f.startswith('share/') or f in ('404.html','vendor-edit.html','vendor.html','invite.html','invite-manage.html'):continue
 if not canon:issues.append((f,'canonical','','missing canonical'))
 if canon and canon[0] not in locs:issues.append((f,'sitemap',canon[0],'canonical absent'))
 if any('noindex' in r for r in robots) and canon and canon[0] in locs:issues.append((f,'sitemap',canon[0],'noindex in sitemap'))
for u in locs:
 p=urlsplit(u).path;f=file_target(p)
 if canonical.get(f)!=u:issues.append(('sitemap.xml','canonical',u,'not matching target canonical'))
 if p in redirects:issues.append(('sitemap.xml','redirect',u,'redirecting sitemap entry'))
if len(locs)!=len(set(locs)):issues.append(('sitemap.xml','duplicate','','duplicate loc'))
print('HTML files',len(docs),'Sitemap URLs',len(locs),'Canonical',len(canonical),'redirects',len(redirects))
print('Counters',dict(c),'unique href path/query/fragment',len(hrefs),'unique href paths',len({x[0] for x in hrefs}),'target HTML/worker paths',len(target_paths),'asset paths',len(asset_paths),'fragment targets',len(frag_pairs),'external scheme/host counts',dict(ext),'redirect usages',dict(redirects_used))
print('Issues',len(issues))
for i in issues[:150]: print(i)

sys.exit(1 if issues else 0)
