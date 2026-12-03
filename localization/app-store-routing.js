(() => {
 const badge=document.querySelector('.flow-app-store-badge');
 if(!badge)return;
 const policy=window.MedipathCommercial.appStore;
 const message={pt:'Disponível na App Store brasileira. A disponibilidade internacional ainda não foi ativada.',en:'Available in the Brazilian App Store. International availability has not been activated.',es:'Disponible en la App Store brasileña. La disponibilidad internacional aún no está activada.'}[window.MedipathLocale?.language||'pt'];
 function update(country){
  const available=policy.globalAvailabilityActivated||policy.verifiedCountries.includes(country);
  badge.setAttribute('aria-disabled',String(!available));
  const trial=document.querySelector('.flow-hero-copy .flow-trial-note');
  if(trial)trial.textContent=available?'14 dias de teste grátis nas duas opções':'14 dias de teste grátis. Sem cartão de crédito.';
  if(available){badge.href=policy.globalAvailabilityActivated?policy.countryNeutralUrl:policy.brazilUrl;badge.removeAttribute('title');}
  else {badge.removeAttribute('href');badge.title=message;}
 }
 badge.addEventListener('click',e=>{if(badge.getAttribute('aria-disabled')==='true')e.preventDefault();});
 update(document.querySelector("[name=practiceCountry]")?.value||null);
 window.addEventListener('medipath-practice-country',e=>update(e.detail.country));
})();
