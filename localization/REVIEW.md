# International website candidate — review only

Date: 2026-12-03. Repository: YHPVY8/medipath-ai.

- Baseline: `957d52fd8dfd8b0360e204fa0516b79595f13d4e` (current remote main when work began).
- Branch: `codex/international-website-consistency-preview`.
- Candidate prepared for commit and push to this isolated review branch only. No merge or production deployment is authorized.
- Private preview: http://127.0.0.1:4195/ . Gallery: http://127.0.0.1:4195/__review/ .

## Language behavior

Saved manual choice takes precedence over country detection and persists in local storage. An explicitly localized URL retains its language when there is no saved manual choice. Known crawlers are not redirected, preserving crawlable canonical pages. Existing legacy saved choices are honored for continuity. Language does not grant commercial eligibility.

Initial language: Portuguese for BR/PT/AO/MZ/CV/GW/ST/TL/GQ; Spanish for ES/MX/AR/BO/CL/CO/CR/CU/DO/EC/SV/GT/HN/NI/PA/PY/PE/PR/UY/VE; English otherwise, including unknown country. The existing trusted Cloudflare visitor-country endpoint is reused. No precise device location is requested. Late detection cannot overwrite a manual choice.

26 static EN/ES pages cover Home, Cases, Solutions, Support, Resources and all seven existing articles, plus the guide interface. Existing Flow translations and approved legal documents are retained. Internal links, dynamic carousel captions, guide controls and dynamic pricing text follow the current language. Solutions no longer returns English visitors to Portuguese.

`routes.json` records equivalent routes. Portuguese indexed URLs and canonical values remain intact. New translations have self-canonicals, reciprocal hreflang and sitemap entries where indexable. Legal and legacy noindex policies are preserved. The private preview additionally sends noindex headers.

## Pricing, forms and store routing

The existing practice-country control is reused on Portuguese Flow. No new business field or registration contract is introduced. The original six-field Brazilian form is unchanged; the existing seven-field international form is reused unchanged. Country chooses the form and authoritative quote; language chooses labels and formatting. Existing drafts transfer between the same form branches.

Brazil: R$99 standard and the current eligible R$49 founder offer. Portugal, Angola, US, Mexico, Spain, Japan and Germany: public endpoints currently quote USD 24/month and a 14-day trial. All queried international responses have `signupAvailable: false`. The website international configuration remains disabled. This assignment does not activate international registration.

Brazil quote reads reuse the existing app-origin public pricing endpoint, correcting the website-origin 404 without changing the backend. International quote reads use the existing website endpoint. No subscriptions, Stripe prices, billing flags, workspaces or Auth settings were changed.

The existing App Store badge, Web App CTA and Android note remain. The Brazilian link is active for the Brazilian path. The same badge is disabled for unverified countries; it does not route them to a misleading Brazilian availability claim. The country-neutral URL is prepared behind a disabled availability flag. It currently returns 404 and must be reverified after Apple activates the relevant storefronts. Apple public lookup returned the app in Brazil and no result in PT/AO/US/MX/ES/JP/DE. No Apple settings, native code or Build 30 were changed.

Product screenshots, videos, guide images and Instagram destination remain unchanged. Portuguese text inside these approved images is intentionally retained; new media localization is not part of this candidate.

## Acceptance evidence

- `node --test`: 28 passing tests, including analytics/onboarding/Turnstile/SEO and both signup field contracts.
- `PYTHONPATH=/private/tmp/medipath-website-python python3 localization/audit.py`: 51 static routes audited; approved legal bodies, Portuguese editorial text, Flow hero/CSS, Cases auth/UTM links, assets, canonicals, alternates and article anchors protected. Static translation coverage checked.
- `NODE_PATH=<path containing playwright> node localization/qualification.cjs`: 144 passing browser scenarios at 375/390/430/1440px, nine fresh-country scenarios (including unknown), manual persistence, navigation, pricing independent of language, guide/carousel interaction, practice-country/draft continuity through language switches and synthetic local HTTP 202 signup in PT/EN/ES. No production accounts created.
- Source worker, analytics tracker, onboarding API client/config, international submission module/config, signup handoff, robots and assets remain unchanged.

The local preview uses synthetic country and quote responses, and Cloudflare’s official public dummy sitekey for localhost rendering (https://developers.cloudflare.com/turnstile/troubleshooting/testing/). The production sitekey file remains unchanged. All signup POSTs are blocked by its server. Automated signup tests intercept requests locally with synthetic identities and a synthetic Turnstile token. No tests create production users or clinical records. Public production quote/storefront verification was read-only.

## Reproducing and release gate

Install the build-only parser from `requirements.txt` into an isolated environment. Run `python localization/build.py` to reproduce static translations and SEO/routing metadata, then the audit and browser checks above. `copy.json` is the translated copy catalog; the TSV and source-unit inventory support editorial review. The existing Flow browser-test entry point delegates to the broader qualification.

Run `node test-support/global-preview-server.cjs` for the private fixture preview. It is bound to localhost only and is not a production hosting configuration.

Publication requires owner approval. International web signup activation and global Apple availability are independent release requirements and do not block publishing these qualified localization corrections. Current signup restrictions and the operational Brazilian App Store link remain in place; no broken neutral link is exposed. No backend, database, native app, Cases app, Supabase, Stripe, DNS, hosting migration or Replit changes occurred.

## Final publication preparation

Final visual review reused the qualified 390px mobile and 1440px desktop evidence. The approved layout, typography, colors, spacing, original media and controls remain preserved; no additional product edits were made during preparation. PT/EN/ES marketing-interface consistency is qualified, with unchanged Portuguese text inside approved product media. The existing 144 browser scenarios, 28 website tests and 51-route audit were reused without repeating qualification.

GitHub Pages was confirmed to publish the root of `main` through the existing legacy Pages build. This isolated review branch does not publish production. Remote main was reverified as the baseline above before candidate commit.
