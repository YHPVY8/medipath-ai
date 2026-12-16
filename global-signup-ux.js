// Presentation state never grants signup eligibility or supplies a Stripe price.
import {countries} from './flow-international-countries.js';
const country = document.querySelector('[name=practiceCountry]');
const legacy = document.querySelector('[data-brazil-inline]');
const body = document.querySelector('[data-global-fields]');
const price = document.querySelector('[data-global-price]');
const language = document.documentElement.lang.startsWith('en') ? 'en-US' : document.documentElement.lang==='es'?'es':'pt-BR';
const messages={
 'pt-BR':{neutral:'Selecione seu país para consultar o plano.',unavailable:'Preço indisponível no momento.',month:' / mês'},
 'en-US':{neutral:'Choose your country to view the plan.',unavailable:'Pricing is currently unavailable.',month:' / month'},
 es:{neutral:'Selecciona tu país para consultar el plan.',unavailable:'Precio no disponible por ahora.',month:' / mes'},
}[language];
price.textContent=messages.neutral;
let manual = false, revision = 0;
async function update() {
 const current = ++revision, selected=country.value;
 // Switching country changes presentation only; preserve both modes' drafts.
 const pairs=[['doctorName','full_name'],['email','email'],['city','city'],['state','state'],['specialty','specialty']];
 const from=selected==='BR'?document.querySelector('[data-international-form]'):legacy;
 const to=selected==='BR'?legacy:document.querySelector('[data-international-form]');
 for(const [internationalName,brazilName]of pairs){
  const source=from.querySelector(`[name="${selected==='BR'?internationalName:brazilName}"]`);
  const target=to.querySelector(`[name="${selected==='BR'?brazilName:internationalName}"]`);
  if(source?.value && target && !target.value && (internationalName!=='state' || selected!=='BR' || /^[a-z]{2}$/i.test(source.value)))target.value=source.value;
 }
 legacy.hidden=selected!=='BR';body.hidden=selected==='BR';
 document.querySelector('[data-signup-status]').hidden=selected==='BR';
 document.querySelector('[data-brazil-pricing]').hidden=selected!=='BR';
 document.querySelector('[data-international-pricing]').hidden=selected==='BR';
 price.textContent=messages.neutral;
 window.dispatchEvent(new CustomEvent('medipath-practice-country',{detail:{country:selected}}));
 if(!selected)return;
 try {
  const config=window.MedipathCommercial;
  const url=selected==='BR'?config.pricingUrl:`${config.internationalOfferPath}?country=${encodeURIComponent(selected)}`;
  const response=await fetch(url,{cache:'no-store',...(selected==='BR'?{credentials:'include'}:{})});if(!response.ok)throw Error();
  const quote=await response.json();if(current!==revision)return;
  if(selected==='BR') {
   if(quote.websiteVisible!==true || quote.emergencyPaused || !Number.isFinite(quote.standardDisplayedPrice) || quote.standardDisplayedPrice<=0)throw Error();
   window.dispatchEvent(new CustomEvent('medipath-pricing-display',{detail:quote}));
  } else {
   if(quote.available!==true || quote.currency!=='USD' || quote.monthlyAmountMinor!==2400 || (quote.trialDays!==14 && quote.accessModel!=="procedure_allowance"))throw Error();
   price.textContent=new Intl.NumberFormat(language,{style:'currency',currency:'USD',currencyDisplay:'code'}).format(quote.monthlyAmountMinor/100)+messages.month;
  }
 } catch { if(current===revision) price.textContent=messages.unavailable; }
}
country.addEventListener('change',()=>{manual=true;void update();});
void update();
// The shared trusted country signal is a suggestion; it never replaces a manual choice.
const initial=country.value;
(window.MedipathLocale?.countryPromise||Promise.resolve(null)).then(suggested=>{
 if(manual||initial||country.value||!Object.hasOwn(countries,suggested))return;
 country.value=suggested;country.dispatchEvent(new Event('change'));
});
