"""Source/SEO/contract audit for the preview. Does not contact any backend."""
from pathlib import Path
from bs4 import BeautifulSoup,Comment
from urllib.parse import urlsplit,urljoin
import subprocess,json,re
routes=json.loads(Path('localization/routes.json').read_text());root=Path('.')
base=lambda f:subprocess.check_output(['git','show','origin/main:'+f]).decode()
for f in ['website-analytics.js','onboarding-config.js','onboarding-client.js','flow-international.js','flow-international-config.js','signup-language-handoff.js','pricing-tabs.js','robots.txt','edge/visitor-country.js']:
 assert Path(f).read_text()==base(f),f+' protected source changed'
for f in ['termos-de-uso/index.html','politica-de-privacidade/index.html','en/terms/index.html','en/privacy/index.html','es/terms/index.html','es/privacy/index.html']:
 body=lambda s:re.search(r'<body\b[^>]*>([\s\S]*)</body>',s).group(1).strip()
 assert body(Path(f).read_text())==body(base(f)),f+' approved legal body changed'
s=Path('onboarding.js').read_text();old=base('onboarding.js')
for start,end in [('  form?.addEventListener("submit"','  document.querySelector("[data-return-home]")'),('  function resetTurnstileToken','  document.querySelectorAll("[data-lang]")')]:
 assert s[s.index(start):s.index(end)]==old[old.index(start):old.index(end)],'protected signup/challenge behavior changed'
original=BeautifulSoup(base('flow/index.html'),'html.parser');current=BeautifulSoup(Path('flow/index.html').read_text(),'html.parser')
assert str(original.select_one('#trial-signup-form'))==str(current.select_one('#trial-signup-form')),'Brazilian form changed'
for lang in ['pt','en','es']:
 f=routes['/cases/'][lang].strip('/')+'/index.html'
 soup=BeautifulSoup(Path(f).read_text(),'html.parser')
 links=lambda s:[a['href'] for a in s.select('a[href]') if urlsplit(a['href']).netloc=='cases.medipath-ai.com']
 assert links(soup)==links(BeautifulSoup(base('cases/index.html'),'html.parser')),'Cases auth/UTM links changed'
# Preserve Portuguese editorial wording and the approved Flow hero/layout sources.
for f in ['index.html','cases/index.html','solucoes/index.html','suporte/index.html','recursos/index.html',*map(str,Path('recursos').glob('*/index.html'))]:
 main=lambda html:re.search(r'<main\b[\s\S]*?</main>',html).group()
 assert main(Path(f).read_text())==main(base(f)),f+' Portuguese marketing/editorial content changed'
hero=lambda html:re.search(r'<section class="section flow-intro"[\s\S]*?</section>',html).group()
assert hero(Path('flow/index.html').read_text())==hero(base('flow/index.html'))
assert Path('flow-preview.css').read_text()==base('flow-preview.css')
count=0
for original,group in routes.items():
 for lang,route in group.items():
  p=Path('.'+route+'index.html');assert p.exists(),route
  s=BeautifulSoup(p.read_text(),'html.parser')
  for a in s.select('[src],[poster],link[rel=stylesheet]'):
   value=a.get('src') or a.get('poster') or a.get('href');u=urlsplit(urljoin('https://medipath-ai.com'+route,value))
   if u.netloc=='medipath-ai.com':assert Path('.'+u.path).exists(),str(p)+' broken asset '+value
  if original not in ['/flow/international/','/comece/','/termos-de-uso/','/politica-de-privacidade/']:
   assert s.select_one('link[rel=canonical]')['href']=='https://medipath-ai.com'+route
   for l,r in group.items():assert s.select_one('link[hreflang="'+('pt-BR' if l=='pt' else l)+'"]')['href']=='https://medipath-ai.com'+r
  if original.startswith('/recursos/') and original!='/recursos/':
   assert 'https://medipath-ai.com'+route in Path('sitemap.xml').read_text()
  count+=1
print(f'PASS {count} static pages: legal wording, protected signup/Turnstile, Cases auth/UTMs, assets, canonicals, reciprocal hreflang and resource sitemap entries')

for group in routes.values():
 for route in group.values():
  soup=BeautifulSoup(Path('.'+route+'index.html').read_text(),'html.parser')
  for a in soup.select('a[href]'):
   url=urlsplit(urljoin('https://medipath-ai.com'+route,a['href']))
   if url.netloc!='medipath-ai.com' or not url.fragment:continue
   target=Path('.'+url.path)/'index.html' if url.path.endswith('/') else Path('.'+url.path)
   if target.exists() and target.suffix=='.html':assert BeautifulSoup(target.read_text(),'html.parser').find(id=url.fragment),str(target)+' missing #'+url.fragment
print('PASS localized internal anchor targets')

copy=json.loads(Path('localization/copy.json').read_text())
for original,group in routes.items():
 if original in ['/termos-de-uso/','/politica-de-privacidade/']:continue
 for lang in ['en','es']:
  soup=BeautifulSoup(Path('.'+group[lang]+'index.html').read_text(),'html.parser')
  for node in soup.find_all(string=True):
   if any(e.name in ['script','style','svg'] for e in node.parents):continue
   text=re.sub(r'\s+',' ',str(node)).strip()
   if text in copy:assert copy[text][lang]==text,group[lang]+' untranslated text: '+text
print('PASS static translation coverage for non-invariant source text')
