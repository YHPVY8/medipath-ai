// Focused browser regression against the fixture preview. Never submits signup.
const assert = require('node:assert/strict');
const {mkdir, writeFile} = require('node:fs/promises');
const {join} = require('node:path');
const {chromium} = require('playwright');
const routes = require('../localization/routes.json');

const base = process.env.PREVIEW_URL || 'http://127.0.0.1:4196';
const output = process.env.REVIEW_OUTPUT || '/private/tmp/medipath-global-review';
const notice = {
  en: 'Medipath Cases is coming soon in English. Check back for updates.',
  es: 'Medipath Cases estará disponible próximamente en español. Vuelve pronto para conocer las novedades.',
};
const explicitKey = 'medipath-explicit-language';
const originKey = 'medipath-language-origin';
const pages = ['/flow/', '/cases/', '/solucoes/', '/recursos/', '/suporte/'];
const report = [];

async function assertLocale(page, route, locale) {
  await page.waitForURL(base + routes[route][locale]);
  assert.equal((await page.locator('html').getAttribute('lang')).split('-')[0], locale);
}

async function withBrowserContext(browser, options, test) {
  const {country = 'BR', lookup = 'normal', storage = {}, width = 390} = options;
  const context = await browser.newContext({
    viewport: {width, height: width === 1440 ? 900 : 844},
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
  });
  try {
    await context.addCookies([
      {name: 'medipath_review_country', value: country, url: base},
      {name: 'medipath_internal', value: '1', url: base},
    ]);
    await context.addInitScript(({host, storage}) => {
      if (location.origin !== host || sessionStorage.getItem('locale-test-seeded')) return;
      for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value);
      sessionStorage.setItem('locale-test-seeded', 'true');
    }, {host: base, storage});
    await context.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== base || route.request().method() !== 'GET') return route.abort();
      if (url.pathname === '/api/public/visitor-country') {
        if (lookup === 'failure') return route.fulfill({status: 503});
        if (lookup === 'timeout') {
          await new Promise(resolve => setTimeout(resolve, 2300));
          return route.fulfill({json: {country: 'BR'}}).catch(() => {});
        }
      }
      return route.continue();
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await test(page);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

async function switchLanguage(page, locale) {
  await page.locator('[data-lang="' + locale + '"]').click();
  await assertLocale(page, '/', locale);
  assert.equal(await page.locator('[data-lang="' + locale + '"]').getAttribute('aria-pressed'), 'true');
}

(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  });
  await mkdir(output, {recursive: true});
  try {
    for (const [country, locale, lookup] of [
      ['BR', 'pt'], ['PT', 'pt'], ['AO', 'pt'], ['MX', 'es'], ['US', 'en'],
      ['XX', 'en'], ['BR', 'en', 'failure'], ['BR', 'en', 'timeout'],
    ]) {
      await withBrowserContext(browser, {country, lookup}, async page => {
        await page.goto(base + '/');
        await assertLocale(page, '/', locale);
        if (lookup === 'timeout') {
          // Let the late country response arrive and confirm it cannot redirect back.
          await new Promise(resolve => setTimeout(resolve, 850));
          await assertLocale(page, '/', locale);
        }
        assert.equal(await page.evaluate(key => localStorage.getItem(key), explicitKey), null);
      });
      report.push({check: 'default', country, lookup: lookup || 'normal', locale});
    }

    await withBrowserContext(browser, {
      country: 'US',
      storage: {'medipath-language': 'pt', 'unrelated-test-preference': 'keep'},
    }, async page => {
      await page.goto(base + '/');
      await assertLocale(page, '/', 'en');
      assert.equal(await page.evaluate(key => localStorage.getItem(key), explicitKey), null);
      assert.equal(await page.evaluate(() => localStorage.getItem('medipath-language')), 'pt');
      assert.equal(await page.evaluate(() => localStorage.getItem('unrelated-test-preference')), 'keep');
      await switchLanguage(page, 'pt');
      await page.reload();
      await assertLocale(page, '/', 'pt');
    });
    report.push({check: 'legacy PT uses country and can be explicitly reselected'});

    for (const [country, pref] of [['US', 'pt'], ['BR', 'en'], ['US', 'es']]) {
      await withBrowserContext(browser, {country}, async page => {
        await page.goto(base + '/');
        await assertLocale(page, '/', country === 'BR' ? 'pt' : 'en');
        await switchLanguage(page, pref);
        await page.reload();
        await assertLocale(page, '/', pref);
        assert.equal(await page.evaluate(key => localStorage.getItem(key), originKey), 'manual');
        // Start a fresh tab with the same browser storage and use the neutral URL.
        const returning = await page.context().newPage();
        await returning.goto(base + '/');
        await assertLocale(returning, '/', pref);
      });
      report.push({check: 'manual preference persists', locale: pref});
    }

    await withBrowserContext(browser, {
      country: 'US',
      storage: {[explicitKey]: 'pt', 'medipath-language': 'en'},
    }, async page => {
      for (const locale of ['en', 'es']) {
        await page.goto(base + routes['/'][locale]);
        await assertLocale(page, '/', locale);
        await page.goto(base + routes['/cases/'][locale]);
        await assertLocale(page, '/cases/', locale);
        assert.equal(await page.evaluate(key => localStorage.getItem(key), explicitKey), 'pt');
      }
      await page.goto(base + '/');
      await assertLocale(page, '/', 'pt');
    });
    await withBrowserContext(browser, {country: 'MX', storage: {'medipath-language': 'en'}}, async page => {
      await page.goto(base + '/');
      await assertLocale(page, '/', 'en');
    });
    report.push({check: 'direct localized URLs override saved PT without replacing it, legacy EN is retained'});

    for (const sequence of [['pt', 'en', 'es'], ['en', 'pt', 'es']]) {
      await withBrowserContext(browser, {country: 'BR'}, async page => {
        await page.goto(base + '/');
        for (const locale of sequence) {
          await switchLanguage(page, locale);
          for (const key of pages) {
            const pathname = routes[key][locale];
            const link = page.locator('a[href="' + pathname + '"],a[href="' + base + pathname + '"]').first();
            await link.click();
            await assertLocale(page, key, locale);
            await page.goBack();
            await assertLocale(page, '/', locale);
          }
        }
      });
      report.push({check: 'localized navigation', sequence});
    }

    for (const [country, practice, path] of [['BR', 'BR', '/flow/'], ['BR', 'PT', '/flow/']]) {
      await withBrowserContext(browser, {country}, async page => {
        await page.goto(base + path);
        const countryField = page.locator('[name="practiceCountry"]');
        await countryField.selectOption(practice);
        for (const locale of ['en', 'es', 'pt']) {
          await page.locator('[data-flow-language]').selectOption(routes['/flow/'][locale]);
          await assertLocale(page, '/flow/', locale);
          assert.equal(await countryField.inputValue(), practice);
          if (practice === 'BR') {
            await page.locator('[data-pricing-price]').filter({hasText: /49/}).waitFor();
            assert.match(await page.locator('[data-pricing-price]').innerText(), /R\$/);
            assert.match(await page.locator('[data-pricing-standard]').innerText(), /99/);
            assert.equal(await page.locator('#trial-signup-form input:not([type="hidden"])').count(), 6);
            assert.ok(await page.locator('#trial-signup-form').isVisible());
          } else {
            await page.locator('[data-global-price]').filter({hasText: /24/}).waitFor();
            assert.match(await page.locator('[data-global-price]').innerText(), /USD/);
            assert.ok(await page.locator('[data-international-form] button[type="submit"]').isDisabled());
            assert.ok(await page.locator('[data-signup-status]').isVisible());
            assert.ok(!(await page.locator('#trial-signup-form').isVisible()));
          }
        }
      });
      report.push({check: 'practice country, pricing and signup survive language switches', practice});
    }

    for (const width of [375, 390, 430, 1440]) {
      for (const locale of ['pt', 'en', 'es']) {
        await withBrowserContext(browser, {width}, async page => {
          await page.goto(base + routes['/cases/'][locale]);
          await assertLocale(page, '/cases/', locale);
          const banners = page.locator('.cases-availability');
          assert.equal(await banners.count(), locale === 'pt' ? 0 : 1);
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
          const dots = page.locator('[data-carousel-dot]');
          assert.equal(await dots.first().getAttribute('aria-current'), 'true');
          if (notice[locale]) {
            assert.equal(await banners.innerText(), notice[locale]);
            assert.equal(await banners.evaluate(node => node.previousElementSibling.className), 'lead');
            await page.evaluate(() => document.fonts.ready);
            const position = await banners.boundingBox();
            await page.locator('.hero-product img').evaluateAll(images =>
              Promise.all(images.map(image => image.decode())),
            );
            assert.deepEqual(await banners.boundingBox(), position, 'Notice shifted after screenshot images loaded');
            if (width === 390 || width === 1440) {
              await page.screenshot({path: join(output, 'language-notice-' + locale + '-' + width + '.png')});
            }
          }
          await dots.nth(1).click();
          await page.locator('[data-carousel-dot][aria-current="true"]').waitFor();
          assert.equal(await dots.nth(1).getAttribute('aria-current'), 'true');
          const panels = page.locator('[data-cases-tabs]');
          await panels.getByRole('tab').nth(1).click();
          assert.equal(await panels.getByRole('tab').nth(1).getAttribute('aria-selected'), 'true');
          for (const cta of await page.locator('.hero-actions a').all()) {
            assert.ok(await cta.isVisible());
            assert.match(await cta.getAttribute('href'), /^https:\/\/cases\.medipath-ai\.com\/\?.*utm_campaign=cases_launch/);
          }
        });
        report.push({check: 'Cases notice, carousel, tabs, destinations and no overflow', locale, width});
      }
    }

    await writeFile(join(output, 'language-default-results.json'), JSON.stringify(report, null, 2) + '\n');
    console.log('PASS', report.length, 'focused scenarios');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
