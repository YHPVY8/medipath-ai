const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const routes = JSON.parse(fs.readFileSync('localization/routes.json', 'utf8'));
const labels = {
  pt: ['Sobre nós', 'Termos de Uso', 'Política de Privacidade', 'Recursos', 'Suporte'],
  en: ['About us', 'Terms of Use', 'Privacy Policy', 'Resources', 'Support'],
  es: ['Sobre nosotros', 'Términos de uso', 'Política de privacidad', 'Recursos', 'Soporte'],
};
const excluded = new Set(['/politica-de-privacidade/', '/termos-de-uso/', '/flow/international/', '/comece/']);
const pages = [];
for (const [canonical, localized] of Object.entries(routes)) {
  if (excluded.has(canonical)) continue;
  for (const [locale, route] of Object.entries(localized)) {
    const file = route === '/' ? 'index.html' : path.join(route.slice(1), 'index.html');
    if (fs.existsSync(file)) pages.push({ canonical, locale, file });
  }
}

function footerOf(html) {
  return html.match(/<footer\b[\s\S]*?<\/footer>/i)?.[0] ?? '';
}

function textLinks(nav) {
  return [...nav.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)]
    .map((match) => match[1].replace(/<[^>]+>/g, '').trim());
}

test('localized marketing footers keep the approved social row and information-link order', () => {
  assert.ok(pages.length >= 20, `expected localized marketing routes, got ${pages.length}`);
  for (const { file, locale } of pages) {
    const html = fs.readFileSync(file, 'utf8');
    const footer = footerOf(html);
    assert.ok(footer, `${file}: footer exists`);

    const social = footer.match(/<div\b[^>]*class="footer-social-row"[^>]*>[\s\S]*?<\/div>/i)?.[0] ?? '';
    assert.ok(social, `${file}: social row exists`);
    assert.ok(social.indexOf('aria-label="Instagram Medipath"') < social.indexOf('aria-label="WhatsApp Medipath"'), `${file}: Instagram precedes WhatsApp`);
    assert.match(social, /href="https:\/\/www\.instagram\.com\/medipath\.ai\/"/i, `${file}: Instagram destination preserved`);
    assert.match(social, /target="_blank"/i, `${file}: social links open in a new tab`);
    assert.match(social, /rel="noopener noreferrer"/i, `${file}: social links use safe new-tab behavior`);

    const nav = footer.match(/<(?:nav|div)\b[^>]*class="footer-links"[^>]*>[\s\S]*?<\/(?:nav|div)>/i)?.[0] ?? '';
    assert.deepEqual(textLinks(nav), labels[locale], `${file}: localized informational order`);
    assert.ok(footer.indexOf(social) < footer.indexOf(nav), `${file}: social row precedes information links`);
    assert.match(footer, /data-about-link/, `${file}: About page is linked from the footer`);
    assert.doesNotMatch(html.match(/<header\b[\s\S]*?<\/header>/i)?.[0] ?? '', /data-about-link|Sobre nós|About us|Sobre nosotros/, `${file}: About is not in the header`);

    const usesLocaleScript = html.includes('site-i18n.js');
    const whatsapp = social.match(/<a\b[^>]*aria-label="WhatsApp Medipath"[^>]*>/i)?.[0] ?? '';
    if (usesLocaleScript) {
      assert.match(whatsapp, /data-contact-whatsapp/i, `${file}: existing localized contact binding is preserved`);
      assert.match(fs.readFileSync('site-i18n.js', 'utf8'), /previewContactUrl\s*=\s*["']https:\/\/wa\.me\/5581986990144["']/i, `${file}: runtime contact destination is preserved`);
    }
    else assert.match(whatsapp, /href="https:\/\/wa\.me\/5581986990144"/i, `${file}: direct official contact link is present`);
  }
});
