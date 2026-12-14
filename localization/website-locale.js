// Display language is independent of practice country, pricing and signup authorization.
(() => {
  'use strict';
  const routes = {
  "/": {
    "pt": "/",
    "en": "/en/",
    "es": "/es/"
  },
  "/flow/": {
    "pt": "/flow/",
    "en": "/en/flow/",
    "es": "/es/flow/"
  },
  "/cases/": {
    "pt": "/cases/",
    "en": "/en/cases/",
    "es": "/es/cases/"
  },
  "/solucoes/": {
    "pt": "/solucoes/",
    "en": "/en/solutions/",
    "es": "/es/solutions/"
  },
  "/suporte/": {
    "pt": "/suporte/",
    "en": "/en/support/",
    "es": "/es/support/"
  },
  "/recursos/": {
    "pt": "/recursos/",
    "en": "/en/resources/",
    "es": "/es/resources/"
  },
  "/termos-de-uso/": {
    "pt": "/termos-de-uso/",
    "en": "/en/terms/",
    "es": "/es/terms/"
  },
  "/politica-de-privacidade/": {
    "pt": "/politica-de-privacidade/",
    "en": "/en/privacy/",
    "es": "/es/privacy/"
  },
  "/flow/international/": {
    "pt": "/flow/international/",
    "en": "/en/flow/signup/",
    "es": "/es/flow/signup/"
  },
  "/comece/": {
    "pt": "/comece/",
    "en": "/en/get-started/",
    "es": "/es/primeros-pasos/"
  },
  "/recursos/aplicativo-casos-clinicos/": {
    "pt": "/recursos/aplicativo-casos-clinicos/",
    "en": "/en/resources/aplicativo-casos-clinicos/",
    "es": "/es/resources/aplicativo-casos-clinicos/"
  },
  "/recursos/inteligencia-artificial-medicos-aplicacoes-praticas/": {
    "pt": "/recursos/inteligencia-artificial-medicos-aplicacoes-praticas/",
    "en": "/en/resources/inteligencia-artificial-medicos-aplicacoes-praticas/",
    "es": "/es/resources/inteligencia-artificial-medicos-aplicacoes-praticas/"
  },
  "/recursos/organizar-casos-clinicos/": {
    "pt": "/recursos/organizar-casos-clinicos/",
    "en": "/en/resources/organizar-casos-clinicos/",
    "es": "/es/resources/organizar-casos-clinicos/"
  },
  "/recursos/organizar-documentos-pacientes/": {
    "pt": "/recursos/organizar-documentos-pacientes/",
    "en": "/en/resources/organizar-documentos-pacientes/",
    "es": "/es/resources/organizar-documentos-pacientes/"
  },
  "/recursos/organizar-pacientes-internados/": {
    "pt": "/recursos/organizar-pacientes-internados/",
    "en": "/en/resources/organizar-pacientes-internados/",
    "es": "/es/resources/organizar-pacientes-internados/"
  },
  "/recursos/organizar-procedimentos-medicos/": {
    "pt": "/recursos/organizar-procedimentos-medicos/",
    "en": "/en/resources/organizar-procedimentos-medicos/",
    "es": "/es/resources/organizar-procedimentos-medicos/"
  },
  "/recursos/questionario-pre-consulta/": {
    "pt": "/recursos/questionario-pre-consulta/",
    "en": "/en/resources/questionario-pre-consulta/",
    "es": "/es/resources/questionario-pre-consulta/"
  },
  "/sobre/": {
    "pt": "/sobre/",
    "en": "/en/about/",
    "es": "/es/sobre/"
  }
};
  const supported=['pt','en','es'];
  const normalize=value=>supported.includes(value)?value:null;
  const read=key=>{try{return localStorage.getItem(key);}catch{return null;}};
  const write=(key,value)=>{try{localStorage.setItem(key,value);}catch{}};
  const path=location.pathname.endsWith('/')?location.pathname:location.pathname+'/';
  const group=Object.values(routes).find(r=>Object.values(r).includes(path));
  const routeLocale=path.startsWith('/en/')?'en':path.startsWith('/es/')?'es':null;
  const savedPreference=normalize(read('medipath-explicit-language'));
  const legacy=!savedPreference&&!read('medipath-language-origin')?normalize(read('medipath-language')):null;
  // The old site stored its default PT on load, in the same key as manual choices.
  // An unmarked PT value is ambiguous. Leave it in storage but do not promote it.
  const migrated=legacy==='pt'?null:legacy;
  let preference=savedPreference||migrated;
  if(migrated)write('medipath-explicit-language',migrated);
  write('medipath-language-origin',preference?'manual':'auto');
  const portuguese=new Set(['BR','PT','AO','MZ','CV','GW','ST','TL','GQ']);
  const spanish=new Set(['ES','MX','AR','BO','CL','CO','CR','CU','DO','EC','SV','GT','HN','NI','PA','PY','PE','PR','UY','VE']);
  function languageForCountry(country){return portuguese.has(country)?'pt':spanish.has(country)?'es':'en';}
  const routeLanguage=routeLocale||'pt';
  if(document.documentElement.lang.split('-')[0]!==routeLanguage)
    document.documentElement.lang=routeLanguage==='pt'?'pt-BR':routeLanguage;
  // One trusted country-only request; query strings and browser languages are not country evidence.
  const countryPromise=Promise.race([
    fetch('/api/public/visitor-country',{cache:'no-store',credentials:'same-origin'}).then(r=>r.ok?r.json():null).then(v=>/^[A-Z]{2}$/.test(v?.country||'')&&v.country!=='XX'?v.country:null).catch(()=>null),
    new Promise(resolve=>setTimeout(()=>resolve(null),1800)),
  ]);
  const localized=(value,locale)=>{
    const url=new URL(value,location.origin);
    if(url.origin!==location.origin)return url;
    const candidate=url.pathname.endsWith("/")?url.pathname:url.pathname+"/";
    const match=Object.values(routes).find(r=>Object.values(r).includes(candidate));
    if(match){
      url.pathname=match[locale];
      if(match.pt==='/flow/'&&url.hash==='#teste-gratuito'&&locale!=='pt')url.hash='international-signup';
      if(match.pt==='/flow/'&&url.hash==='#international-signup'&&locale==='pt')url.hash='teste-gratuito';
    }
    return url;
  };
  function choose(locale){
    if(!normalize(locale))return;
    preference=locale;
    write('medipath-explicit-language',locale);write('medipath-language',locale);write('medipath-language-origin','manual');
    const url=localized(location.href,locale);
    if(url.hash==='#teste-gratuito'&&locale!=='pt')url.hash='international-signup';
    if(url.hash==='#international-signup'&&locale==='pt')url.hash='teste-gratuito';
    if(url.href!==location.href)location.assign(url.href);
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-lang]');
    if(button){event.preventDefault();event.stopImmediatePropagation();choose(button.dataset.lang);return;}
    const link=event.target.closest('a[lang]');const target=link?.getAttribute('lang')?.split('-')[0];
    if(normalize(target)){write('medipath-explicit-language',target);write('medipath-language',target);write('medipath-language-origin','manual');}
  },true);
  document.addEventListener('change',event=>{
    if(!event.target.matches('[data-flow-language]'))return;
    const value=event.target.value;const locale=value.startsWith('/en/')?'en':value.startsWith('/es/')?'es':'pt';
    // Existing handoff retains its draft fields, attribution and navigation behavior.
    write('medipath-explicit-language',locale);write('medipath-language',locale);write('medipath-language-origin','manual');
  },true);
  document.addEventListener('DOMContentLoaded',()=>{
    for(const a of document.querySelectorAll('a[href]')){
      if(a.hasAttribute('lang')||a.getAttribute('href')?.startsWith('#'))continue;
      const current=new URL(a.href);const target=localized(a.href,routeLanguage);
      if(target.pathname!==current.pathname||target.hash!==current.hash)a.href=target.href;
    }
  });
  window.MedipathLocale={language:routeLanguage,countryPromise,languageForCountry,choose};
  // A requested localized URL wins for this visit without changing the saved choice.
  if(group&&!routeLocale&&!/bot|crawler|spider/i.test(navigator.userAgent)){
    const select=country=>{
      const language=normalize(read('medipath-explicit-language'))||preference||languageForCountry(country);
      const target=localized(location.href,language);
      if(target.href!==location.href)location.replace(target.href);
    };
    if(preference)select(null);else countryPromise.then(select);
  }
})();
