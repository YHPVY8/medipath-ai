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

let pendingQuote;
async function update() {
  pendingQuote?.abort();
  const selected = country.value;
  const brazil = selected === 'BR';

  for (const element of webOffer) element.hidden = true;
  const appleAvailable = brazil && config.appStore.verifiedCountries.includes(selected);
  for (const element of appleOffer) element.hidden = !appleAvailable;
  countryPrompt.hidden = Boolean(selected);
  prelaunch.hidden = !selected || brazil;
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
        !Number.isSafeInteger(quote.trialDays) || quote.trialDays <= 0) {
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
