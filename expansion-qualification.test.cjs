const {JSDOM}=require(process.env.DOM_PATH||'jsdom'),fs=require('fs'),assert=require('assert/strict'),read=f=>fs.readFileSync(f,'utf8'),countries=JSON.parse(read('flow-international-countries.js').split('export const countries = ')[1].split(';')[0]);
(async()=>{for(const path of ['flow/','en/flow/','es/flow/']){
 const {window:w}=new JSDOM(read(path+'index.html'),{url:'https://medipath-ai.com/'+path,runScripts:'outside-only'}),d=w.document,q=s=>d.querySelector(s),lang=d.documentElement.lang.startsWith('en')?'en':d.documentElement.lang
 const codes='AR CL UY PE PH PT ES IN MX'.split(' ')
 w.MEDIPATH_INTERNATIONAL={enabled:true,environment:'live',hostname:w.location.hostname,turnstileSiteKey:'fixture',agreements:{[lang]:{termsVersion:'1',privacyVersion:'1',termsUrl:'/terms',privacyUrl:'/privacy'}},verifiedAppleLinks:Object.fromEntries(codes.map(c=>[c,true]))}
 w.MedipathCommercial={appStore:{verifiedCountries:['BR',...codes]}}
 w.turnstile={render:(el,o)=>{o.callback('fixture');return 1},remove(){},reset(){}}
 let sent,trial=0
 w.fetch=async(url,opt)=>{if(opt?.method==='POST'){sent=JSON.parse(opt.body);return {status:202}}
 return {ok:true,json:async()=>({available:true,environment:'live',accessModel:'procedure_allowance',currency:'USD',monthlyAmountMinor:2400,trialDays:trial,signupAvailable:codes.includes(new URL(url,w.location.href).searchParams.get('country'))})}}
 w.countries=countries
 for(const f of ['flow-international.js','global-signup-ux.js'])w.eval('(()=>{'+read(f).replace(/^import .*$/m,'')+'})()')
 const practice=q('[name=practiceCountry]'),section=q('[data-global-fields]'),form=q('[data-international-form]'),badge=q('.flow-app-store-badge'),details=badge.parentElement.querySelector('.flow-access-description')
 async function select(c){practice.value=c;practice.dispatchEvent(new w.Event('change'));await new Promise(r=>setImmediate(r))}
 for(const c of codes){await select(c);assert(!section.hidden && !section.disabled,c);assert(!q('.flow-access-option[data-flow-web-offer]').hidden);assert(!q('[data-offer]').hidden);assert(!q('[data-signup-status]').hidden);assert(!details.textContent.includes('49'));assert(!badge.href.includes('/br/'));assert(!q('[name=countryConfirmed]').checked)}
 await Promise.all([select("IN"),select("FR")]);assert(section.hidden&&badge.parentElement.hidden)
 await select('BR');assert(section.hidden && details.textContent.includes('49')&&badge.href.includes('/br/'))
 await select('FR');assert(section.hidden&&badge.parentElement.hidden)
 trial=14;await select('IN');assert(section.hidden);trial=0
 await select('MX')
 for(const [k,v] of Object.entries({doctorName:'Test Fixture',email:'fixture@example.org',city:'Monterrey',whatsapp:'+528100000000'}))form.elements[k].value=v
 form.elements.agreements.checked=true
 const submit=()=>form.dispatchEvent(new w.Event('submit',{cancelable:true}))
 submit();assert(!sent);form.elements.countryConfirmed.click();submit();await new Promise(r=>setImmediate(r));if(!sent)console.log([...form.elements].filter(x=>x.validity&&!x.validity.valid).map(x=>x.name),q('[data-signup-feedback]').textContent);assert.equal(sent.practiceCountry,'MX');assert(sent.practiceCountryConfirmed&&sent.international.agreements.accepted&&form.hidden)
 console.log('PASS',lang,'9 countries, BR restore, FR closed, trial rejected, consent, mock 202')
 w.close()
}})()
