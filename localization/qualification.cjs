// Isolated browser acceptance against the localhost preview; no production accounts or writes.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),base=process.env.PREVIEW_URL||'http://127.0.0.1:4195',output=process.env.REVIEW_OUTPUT||'/private/tmp/medipath-global-review';
const routes=require('./routes.json');
(async()=>{
 fs.mkdirSync(output,{recursive:true});const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});const report=[];
 async function context(country,width=390,pref){const c=await browser.newContext({viewport:{width,height:1100}});await c.addCookies([{name:'medipath_review_country',value:country||'XX',url:base},{name:'medipath_internal',value:'1',url:base}]);if(pref)await c.addInitScript(value=>{localStorage.setItem('medipath-explicit-language',value);localStorage.setItem('medipath-language-origin','manual');},pref);
 await c.route('https://challenges.cloudflare.com/**',r=>r.fulfill({contentType:'text/javascript',body:'window.turnstile={render:(el,o)=>{o.callback("synthetic-preview-token");return 1;},reset:()=>{},remove:()=>{}};'}));return c;}
 const scenarios=[['BR','pt'],['PT','pt'],['AO','pt'],['US','en'],['MX','es'],['ES','es'],['JP','en'],['DE','en'],[null,'en']];
 for(const [country,locale]of scenarios){const c=await context(country),p=await c.newPage();await p.goto(base+'/');await p.waitForURL(base+routes['/'][locale]);await p.waitForTimeout(200);assert.equal(await p.locator('html').getAttribute('lang'),locale==='pt'?'pt-BR':locale);report.push({kind:'fresh-incognito',country,locale,result:'PASS'});await p.goto(base+routes['/flow/'][locale]);await p.waitForTimeout(250);const selected=p.locator('[name=practiceCountry]');assert.equal(await selected.inputValue(),country||'');if(country==='BR'){await p.locator('[data-pricing-price]').filter({hasText:'49'}).waitFor();}else if(country){assert.match(await p.locator('[data-global-price]').innerText(),/24/);}report.push({kind:'visitor-country-pricing',country,locale,result:'PASS'});await c.close();}
 for(const width of [375,390,430,1440])for(const locale of ['pt','en','es']){
  const c=await context('US',width,locale),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  for(const key of ['/','/cases/','/solucoes/','/suporte/','/recursos/','/flow/','/termos-de-uso/','/politica-de-privacidade/']){
   const route=routes[key][locale];await p.goto(base+route);await p.waitForTimeout(220);
   assert.equal(await p.locator('html').getAttribute('lang'),locale==='pt'?'pt-BR':locale==='en'&&key==='/flow/'?'en-US':locale);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`overflow ${route} ${width}`);
   if(locale!=='pt'&&key!=='/politica-de-privacidade/'&&key!=='/termos-de-uso/')assert.doesNotMatch(await p.locator('body').innerText(),/Falar sobre um projeto|Sua rotina tem|Conhecer Cases|Condição especial|Preço padrão|Começar teste gratuito|Precisa de ajuda|Continue lendo|Sua biblioteca clínica/);
   for(const a of await p.locator('a[href]').all()){
    const href=await a.getAttribute('href');if(!href||href.startsWith('#'))continue;const url=new URL(href,base+route);if(url.origin!==base)continue;
    const pathname=url.pathname.endsWith('/')?url.pathname:url.pathname+'/';const target=Object.values(routes).find(r=>Object.values(r).includes(pathname));if(target&&!(await a.getAttribute('lang')))assert.equal(url.pathname,target[locale],`localized link ${route} -> ${href}`);
   }
   if(key==='/flow/'){
    const select=p.locator('[name=practiceCountry]');assert.equal(await select.count(),1);await select.selectOption('BR');await p.locator('[data-pricing-price]').filter({hasText:'49'}).waitFor();
    assert.equal(await p.locator('[data-brazil-pricing]').isVisible(),true);assert.match(await p.locator('[data-pricing-price]').innerText(),/49/);assert.match(await p.locator('[data-pricing-standard]').innerText(),/99/);if(locale!=='pt')assert.doesNotMatch(await p.locator('[data-brazil-pricing]').innerText(),/Condição especial|Preço padrão|por mês|dias grátis|Sem cartão/);
    assert.equal(await p.locator('#trial-signup-form input').count(),6);
    if(width===390)await p.screenshot({path:output+`/flow-${locale}-br-390.png`,fullPage:true});
    await select.selectOption('PT');await p.waitForTimeout(150);assert.equal(await p.locator('[data-brazil-inline]').isVisible(),false);assert.match(await p.locator('[data-global-price]').innerText(),/24/);assert.equal(await p.locator('[data-international-form] button[type=submit]').isDisabled(),true);
    await select.selectOption('US');await p.waitForTimeout(150);assert.match(await p.locator('[data-global-price]').innerText(),/24/);
    if(locale==='pt'){assert.equal(await p.locator('.flow-app-store-badge').getAttribute('aria-disabled'),'true');assert.equal(await p.locator('.flow-access-button').getAttribute('href'),'#teste-gratuito');}
   }
   if([390,1440].includes(width)&&['/','/cases/','/solucoes/','/flow/'].includes(key))await p.screenshot({path:output+`/${key==='/'?'home':key.slice(1,-1)}-${locale}-${width}.png`,fullPage:true});
   assert.deepEqual(errors,[],`${route} runtime errors`);report.push({kind:'page',route,width,result:'PASS'});
  }
  await c.close();
 }
 // Existing control: manual selection beats country, survives reloads and subsequent contexts.
 const c=await context('MX'),p=await c.newPage();await p.goto(base+'/en/');await p.locator('[data-lang=pt]').click();await p.waitForURL(base+'/');await p.waitForTimeout(200);await p.reload();assert.equal(await p.locator('html').getAttribute('lang'),'pt-BR');
 await p.locator('[data-lang=en]').click();await p.waitForURL(base+'/en/');await p.getByRole('navigation').first().getByText('Solutions',{exact:true}).click();await p.waitForURL(base+'/en/solutions/');assert.equal(await p.locator('html').getAttribute('lang'),'en');
 const state=await c.storageState();await c.close();const returning=await browser.newContext({storageState:state});const r=await returning.newPage();await r.goto(base+'/');await r.waitForURL(base+'/en/');await returning.close();report.push({kind:'manual-persistence-cross-navigation',result:'PASS'});
 // All article translations are static, keep links/assets and self-canonicals.
 const articles=Object.entries(routes).filter(([k])=>k.startsWith('/recursos/')&&k!=='/recursos/');
 const ac=await context('BR'),a=await ac.newPage();for(const [original,group]of articles)for(const locale of ['pt','en','es']){await a.goto(base+group[locale]);assert.equal(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'article mobile overflow');assert.equal(await a.locator('link[rel=canonical]').getAttribute('href'),'https://medipath-ai.com'+group[locale]);for(const el of await a.locator('a[href]').all()){const u=new URL(await el.getAttribute('href'),base+group[locale]);if(u.origin!==base)continue;const res=await ac.request.get(u.href);assert.ok(res.ok(),`broken link ${u.href}`);}report.push({kind:'article',route:group[locale],result:'PASS'});}await ac.close();


 // Captions and guide controls stay localized after interaction, not just initial render.
 for(const locale of ['pt','en','es']){
  const c=await context('BR',390,locale),p=await c.newPage();await p.goto(base+routes['/cases/'][locale]);await p.locator('[data-carousel-dot]').nth(1).click();await p.waitForTimeout(250);assert.match(await p.locator('[data-carousel-caption]').innerText(),locale==='pt'?/Compartilhe/:locale==='en'?/Share/:/Comparte/);await p.locator('[data-carousel-track]').press('ArrowRight');await p.waitForTimeout(250);assert.match(await p.locator('[data-carousel-caption]').innerText(),locale==='pt'?/Descubra/:locale==='en'?/Discover/:/Descubre/);
  await p.goto(base+routes['/comece/'][locale]);await p.keyboard.press('ArrowRight');assert.match(await p.locator('#page-status').innerText(),locale==='en'?/Page 2 of 14/:/Página 2 de 14/);report.push({kind:'carousel-and-guide-localization',locale,result:'PASS'});await c.close();
 }
 // A late country response must not overwrite a language selected while it was pending.
 const delayed=await context('US'),dp=await delayed.newPage();await delayed.route('**/api/public/visitor-country',async r=>{await new Promise(resolve=>setTimeout(resolve,1200));await r.fulfill({json:{country:'US'}});});await dp.goto(base+'/',{waitUntil:'domcontentloaded'});await dp.locator('[data-lang=pt]').click();await dp.waitForTimeout(1500);assert.equal(new URL(dp.url()).pathname,'/');assert.equal(await dp.locator('html').getAttribute('lang'),'pt-BR');await delayed.close();report.push({kind:'manual-choice-wins-late-country',result:'PASS'});

 // Display-language changes preserve practice country and the existing short-lived draft.
 const cc=await context('BR',390,'pt'),cp=await cc.newPage();await cp.goto(base+'/flow/');await cp.locator('[name=practiceCountry]').selectOption('PT');await cp.locator('[data-international-form] [name=doctorName]').fill('Synthetic Draft Doctor');await cp.locator('[data-international-form] [name=email]').fill('draft@example.invalid');
 for(const locale of ['en','es','pt']){await cp.locator('[data-flow-language]').selectOption(routes['/flow/'][locale]);await cp.waitForURL(base+routes['/flow/'][locale]);await cp.locator('[name=practiceCountry]').waitFor();await cp.waitForTimeout(200);assert.equal(await cp.locator('[name=practiceCountry]').inputValue(),'PT');assert.match(await cp.locator('[data-global-price]').innerText(),/24/);assert.equal(await cp.locator('[data-international-form] [name=doctorName]').inputValue(),'Synthetic Draft Doctor');await cp.reload();await cp.waitForTimeout(200);assert.equal(await cp.locator('[name=practiceCountry]').inputValue(),'PT');}
 await cc.close();report.push({kind:'practice-country-and-draft-through-language-switches',result:'PASS'});
 // Brazil signup remains the same contract in all three interface languages.
 for(const locale of ['pt','en','es']){
  const c=await context('BR',390,locale),p=await c.newPage();let sent;
  await c.route(base+'/api/public/doctors/onboard',r=>{sent=r.request().postDataJSON();return r.fulfill({status:202,json:{accepted:true}});});
  await p.goto(base+routes['/flow/'][locale]);await p.locator('[data-brazil-inline]').waitFor({state:'visible'});
  for(const [name,value]of Object.entries({full_name:'Synthetic Website Preview',email:'website-preview@example.invalid',city:'Recife',state:'PE',specialty:'Pneumologia',whatsapp:'81999991111'}))await p.locator('#trial-signup-form [name='+name+']').fill(value);
  await p.locator('#trial-signup-form button[type=submit]').click();await p.locator('#trial-confirmation').waitFor({state:'visible'});
  assert.deepEqual(Object.keys(sent).sort(),['city','doctorName','email','specialty','state','turnstileToken','whatsapp'].sort());assert.equal(sent.doctorName,'Synthetic Website Preview');assert.equal(sent.turnstileToken,'synthetic-preview-token');assert.equal(sent.whatsapp,'81999991111');
  report.push({kind:'synthetic-local-202-signup',locale,result:'PASS'});await c.close();
 }
 await browser.close();fs.writeFileSync(output+'/results.json',JSON.stringify(report,null,2));console.log(`PASS ${report.length} browser scenarios. Artifacts: ${output}`);
})().catch(e=>{console.error(e);process.exit(1)});
