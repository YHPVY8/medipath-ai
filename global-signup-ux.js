// Marketing-page visibility. Registration and billing authorization remain in the existing handlers.
const country = document.querySelector('[name=practiceCountry]');
const webOffer = document.querySelectorAll('[data-flow-web-offer], [data-brazil-pricing], [data-brazil-inline]');
const appleOffer = document.querySelectorAll('[data-flow-apple-offer]');
const prelaunch = document.querySelector('[data-flow-prelaunch]');
const status = document.querySelector('[data-global-price]');
const countryPrompt = document.querySelector('[data-flow-country-prompt]');
const config = window.MedipathCommercial;
const language = document.documentElement.lang.slice(0, 2);
const messages = {
  pt: { checking: 'Consultando a disponibilidade na web…', unavailable: 'A oferta na web está indisponível no momento.' },
  en: { checking: 'Checking web availability…', unavailable: 'The web offer is currently unavailable.' },
  es: { checking: 'Consultando la disponibilidad web…', unavailable: 'La oferta web no está disponible en este momento.' },
}[language];

const badge = document.querySelector('.flow-app-store-badge');
const details = badge.closest('.flow-access-option').querySelector('.flow-access-description');
const original = [badge.href, badge.getAttribute('aria-label'), details.textContent];
const localized = {
  pt: ['Baixar na App Store','Consulte o preço mensal na App Store antes de assinar.'],
  en: ['Download on the App Store','Check the monthly price in the App Store before subscribing.'],
  es: ['Descargar en el App Store','Consulta el precio mensual en el App Store antes de suscribirte.']
}[language];
const webCTA = document.querySelector('.flow-access-option[data-flow-web-offer]');
const webCTAButton = webCTA.querySelector('a');
const originalWebCTA = Array.from(webCTAButton.childNodes, node => node.cloneNode(true));
const originalWebCTALabel = webCTAButton.getAttribute('aria-label');
const freeCTA = {pt:'Criar conta gratuita na web', en:'Create free web account', es:'Crear cuenta gratuita en la web'}[language];
document.addEventListener('medipath-international-web-ready', event => {
  if (country.value === 'BR') return;
  const ready = Boolean(event.detail && event.detail === country.value);
  webCTA.hidden = !ready;
  if (ready) {
    webCTAButton.textContent = freeCTA;
    webCTAButton.setAttribute('aria-label', freeCTA);
  }
});
let pendingQuote;
async function update() {
  pendingQuote?.abort();
  const selected = country.value;
  const brazil = selected === 'BR';
  webCTAButton.replaceChildren(...originalWebCTA.map(node => node.cloneNode(true)));
  if (originalWebCTALabel === null) webCTAButton.removeAttribute('aria-label');
  else webCTAButton.setAttribute('aria-label', originalWebCTALabel);

  for (const element of webOffer) element.hidden = true;
  const appleAvailable = Boolean(selected) && config.appStore.verifiedCountries.includes(selected) &&
    (brazil || window.MEDIPATH_INTERNATIONAL?.verifiedAppleLinks?.[selected] === true);
  if (brazil || !appleAvailable) {
    badge.href = original[0];
    badge.setAttribute('aria-label', original[1]);
    details.textContent = original[2];
  } else {
    badge.href = 'https://apps.apple.com/app/id6824710389';
    badge.setAttribute('aria-label', localized[0]);
    details.textContent = localized[1];
  }
  for (const element of appleOffer) element.hidden = !appleAvailable;
  countryPrompt.hidden = Boolean(selected);
  prelaunch.hidden = !selected || brazil || appleAvailable;
  status.hidden = !brazil;
  status.textContent = brazil ? messages.checking : '';
  if (!brazil) return;

  const request = new AbortController();
  pendingQuote = request;
  try {
    const response = await fetch(config.pricingUrl, {
      cache: 'no-store',
      credentials: 'include',
      signal: request.signal,
    });
    if (!response.ok) throw new Error('Quote unavailable');
    const quote = await response.json();
    if (request.signal.aborted) return;
    if (quote.websiteVisible !== true || quote.emergencyPaused !== false ||
        !Number.isFinite(quote.standardDisplayedPrice) || quote.standardDisplayedPrice <= 0 ||
        quote.accessModel !== "procedure_allowance") {
      throw new Error('Quote unavailable');
    }
    window.dispatchEvent(new CustomEvent('medipath-pricing-display', { detail: quote }));
    for (const element of webOffer) element.hidden = false;
    status.hidden = true;
  } catch {
    if (!request.signal.aborted) status.textContent = messages.unavailable;
  }
}

let countryChanged = false;
country.addEventListener('change', () => {
  countryChanged = true;
  void update();
});
countryPrompt.addEventListener('click', event => {
  event.preventDefault();
  country.focus();
  country.scrollIntoView({ block: 'center' });
});
void update();

// The visitor lookup suggests an editable default only when no country is already selected.
window.MedipathLocale?.countryPromise.then(suggested => {
  if (countryChanged || country.value || !suggested ||
      !Array.from(country.options).some(option => option.value === suggested)) return;
  country.value = suggested;
  country.dispatchEvent(new Event('change'));
});
