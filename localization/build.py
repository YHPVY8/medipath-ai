"""Build faithful static marketing translations; never translate approved legal bodies."""
import json,re
from pathlib import Path
from urllib.parse import urljoin,urlsplit,urlunsplit
from bs4 import BeautifulSoup,Comment,Doctype
HOST='https://medipath-ai.com'
copy=json.loads(Path('localization/copy.json').read_text())
cases_availability = {
 'en': 'Medipath Cases is coming soon in English. Check back for updates.',
 'es': 'Medipath Cases estará disponible próximamente en español. Vuelve pronto para conocer las novedades.',
}
norm=lambda t:re.sub(r'\s+',' ',str(t)).strip()
files=['index.html','cases/index.html','solucoes/index.html','suporte/index.html','recursos/index.html','comece/index.html']+[str(p) for p in sorted(Path('recursos').glob('*/index.html'))]
routes={'/':{'pt':'/','en':'/en/','es':'/es/'},'/flow/':{'pt':'/flow/','en':'/en/flow/','es':'/es/flow/'},'/cases/':{'pt':'/cases/','en':'/en/cases/','es':'/es/cases/'},'/solucoes/':{'pt':'/solucoes/','en':'/en/solutions/','es':'/es/solutions/'},'/suporte/':{'pt':'/suporte/','en':'/en/support/','es':'/es/support/'},'/recursos/':{'pt':'/recursos/','en':'/en/resources/','es':'/es/resources/'},'/termos-de-uso/':{'pt':'/termos-de-uso/','en':'/en/terms/','es':'/es/terms/'},'/politica-de-privacidade/':{'pt':'/politica-de-privacidade/','en':'/en/privacy/','es':'/es/privacy/'}}
routes['/flow/international/']={'pt':'/flow/international/','en':'/en/flow/signup/','es':'/es/flow/signup/'}
routes['/comece/']={'pt':'/comece/','en':'/en/get-started/','es':'/es/primeros-pasos/'}
routes['/sobre/']={'pt': '/sobre/', 'en': '/en/about/', 'es': '/es/sobre/'}
for f in files:
 path='/'+f.removesuffix('index.html')
 if path.startswith('/recursos/') and path!='/recursos/':routes[path]={l:('/'+l+'/resources/'+path[len('/recursos/'):]) if l!='pt' else path for l in ['pt','en','es']}
Path('localization/routes.json').write_text(json.dumps(routes,indent=2)+'\n')
def translate(t,lang):
 v=copy.get(norm(t))
 if v:return v[lang]
 if 'Guia rápido' in t or 'página' in t or 'Página' in t or norm(t) in ['Progresso do guia','carrossel','Deslize para continuar','Próxima página']:
  for a,b in [('Guia rápido','Quick start guide' if lang=='en' else 'Guía rápida'),('Progresso do guia','Guide progress' if lang=='en' else 'Progreso de la guía'),('Guia de 14 páginas','14-page guide' if lang=='en' else 'Guía de 14 páginas'),('Página anterior','Previous page' if lang=='en' else 'Página anterior'),('Próxima página','Next page' if lang=='en' else 'Página siguiente'),('Página','Page' if lang=='en' else 'Página'),('página','page' if lang=='en' else 'página'),(' de 14',' of 14' if lang=='en' else ' de 14'),('Deslize para continuar','Swipe to continue' if lang=='en' else 'Desliza para continuar'),('carrossel','carousel' if lang=='en' else 'carrusel')]:t=t.replace(a,b)
  return t
 return t
for f in files:
 base='/'+f.removesuffix('index.html');src=Path(f).read_text()
 for lang in ['en','es']:
  s=BeautifulSoup(src,'html.parser');s.html['lang']=lang
  for n in list(s.find_all(string=True)):
   if isinstance(n,(Comment,Doctype)) or any(e.name in ['script','style','svg'] for e in n.parents):continue
   old=str(n);v=translate(old,lang)
   if v!=old:n.replace_with(re.match(r'^\s*',old)[0]+v+re.search(r'\s*$',old)[0])
  for e in s.find_all(True):
   for a in ['alt','aria-label','aria-valuetext','aria-roledescription','content']:
    if a in e.attrs:e[a]=translate(e[a],lang)
   for a in ['src','href','poster']:
    if a not in e.attrs or e[a].startswith(('#','mailto:','tel:','data:')):continue
    u=urlsplit(urljoin(HOST+base,e[a]));
    if u.netloc!='medipath-ai.com':continue
    path=u.path
    if a=='href' and e.name=='a' and path in routes:path=routes[path][lang]
    fragment=u.fragment
    if path==routes['/flow/'][lang] and fragment=='teste-gratuito':fragment='international-signup'
    e[a]=urlunsplit(('','',path,u.query,fragment))
   for a in ['data-family-en','data-i18n','data-i18n-aria']:e.attrs.pop(a,None)
  for e in s.select('script[src]'):
   if e['src'].split('?')[0] in ['/family.js','/site-i18n.js']:e.decompose()
  if base == '/cases/':
   lead = s.select_one('.hero-copy .lead')
   notice = s.new_tag('p', attrs={'class': 'cases-availability'})
   notice.string = cases_availability[lang]
   lead.insert_after('\n', notice)
  if base in {'/', '/solucoes/'}:
   # Retain the released static link on pages that do not load site-i18n.js.
   footer_contact = s.select_one('footer .footer-whatsapp[href="#"]')
   if footer_contact:
    footer_contact['href'] = 'https://wa.me/5581986990144'
  canonical=s.select_one('link[rel=canonical]')
  if canonical:canonical['href']=HOST+routes[base][lang]
  for e in s.select('meta[property="og:url"]'):e['content']=HOST+routes[base][lang]
  for e in s.select('meta[property="og:locale"]'):e['content']='en_US' if lang=='en' else 'es_ES'
  for el in s.select('script[type="application/ld+json"]'):
   def convert(v):
    if isinstance(v,dict):return {k:convert(x) for k,x in v.items()}
    if isinstance(v,list):return [convert(x) for x in v]
    if isinstance(v,str):return v.replace(HOST+base,HOST+routes[base][lang],1) if v.startswith(HOST+base) else translate(v,lang)
    return v
   try:el.string=json.dumps(convert(json.loads(el.string)),ensure_ascii=False)
   except (ValueError,TypeError):pass
  # Existing language control gains the third language in the same control.
  toggle=s.select_one('.language-toggle')
  if toggle:
   toggle.clear()
   for l in ['pt','en','es']:
    b=s.new_tag('button',type='button');b['data-lang']=l;b['aria-pressed']=str(l==lang).lower();b['class']=['active'] if l==lang else [];b.string=l.upper();toggle.append(b)
  target=Path('.'+routes[base][lang]+'index.html');target.parent.mkdir(parents=True,exist_ok=True);target.write_text(str(s)+'\n')
print('Generated',len(files)*2,'localized pages')

exec(compile(Path('localization/finalize.py').read_text(), 'localization/finalize.py', 'exec'))
