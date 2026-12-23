import json,re
from pathlib import Path
routes=json.loads(Path('localization/routes.json').read_text())
for group in routes.values():
 for lang,route in group.items():
  p=Path('.'+route+'index.html')
  if not p.exists():continue
  s=p.read_text()
  if '/localization/website-locale.js' not in s:s=s.replace('</head>','<script src="/localization/website-locale.js?v=20261203"></script></head>',1)
  if '/flow/signup/' not in route and route!='/flow/international/' and '/terms/' not in route and '/privacy/' not in route and route not in ['/termos-de-uso/','/politica-de-privacidade/','/comece/','/en/get-started/','/es/primeros-pasos/']:
   s=re.sub(r'<link\b(?=[^>]*\bhreflang=)[^>]*>','',s)
   links=''.join(f'<link rel="alternate" hreflang="{("pt-BR" if l=="pt" else l)}" href="https://medipath-ai.com{r}" />' for l,r in group.items())+f'<link rel="alternate" hreflang="x-default" href="https://medipath-ai.com{group["pt"]}" />'
   s=s.replace('</head>',links+'</head>',1)
  p.write_text("\n".join(line.rstrip() for line in s.splitlines())+"\n")
p=Path('sitemap.xml');s=p.read_text();new=[]
for group in routes.values():
 for lang,route in group.items():
  if '/flow/signup/' in route or route=='/flow/international/' or lang=='pt' or '/terms/' in route or '/privacy/' in route or route in ['/en/get-started/','/es/primeros-pasos/'] or '<loc>https://medipath-ai.com'+route+'</loc>' in s:continue
  new.append('<url><loc>https://medipath-ai.com'+route+'</loc></url>')
if new:s=s.replace('</urlset>','\n'.join(new)+'\n</urlset>')
s=re.sub(r'\n+(?=</urlset>)','\n',s);p.write_text(s)

# Keep the runtime route table reproducible from the same catalog.
p=Path('localization/website-locale.js')
s=p.read_text()
s=re.sub(r'  const routes = \{[\s\S]*?\n\};','  const routes = '+json.dumps(routes,indent=2)+';',s,count=1)
p.write_text(s)

# A coherent version prevents stale translation/pricing scripts from mixing with new HTML.
from urllib.parse import urlsplit, urlunsplit
changed={'family.js','site-i18n.js','onboarding.js','global-signup-ux.js','flow-international.css','cases-carousel.js','guide.js'}
for p in Path('.').rglob('index.html'):
 s=p.read_text()
 def version(m):
  value=m.group(2)
  if value.startswith(('https:','http:')):return m.group(0)
  u=urlsplit(value)
  if u.path.rsplit('/',1)[-1] not in changed:return m.group(0)
  return m.group(1)+urlunsplit(('', '',u.path,'v=20261203-global',u.fragment))+'"'
 s=re.sub(r'((?:src|href)=")([^"\n]+)"',version,s)
 p.write_text('\n'.join(line.rstrip() for line in s.splitlines())+'\n')

# Apply the shared marketing footer link after localized HTML is generated.
import runpy
runpy.run_path('localization/about-footer.py', run_name='__main__')

runpy.run_path('localization/flow-dashboard.py', run_name='__main__')
