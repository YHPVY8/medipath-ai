"""Generate the localized About link and consistent public marketing footers."""
import json
import re
from pathlib import Path

routes = json.loads(Path('localization/routes.json').read_text())
about = routes['/sobre/']
labels = {
    'pt': {'about': 'Sobre nós', 'terms': 'Termos de Uso', 'privacy': 'Política de Privacidade', 'resources': 'Recursos', 'support': 'Suporte', 'home': 'Conheça a Medipath.AI', 'aria': 'Links informativos'},
    'en': {'about': 'About us', 'terms': 'Terms of Use', 'privacy': 'Privacy Policy', 'resources': 'Resources', 'support': 'Support', 'home': 'Explore Medipath.AI', 'aria': 'Information links'},
    'es': {'about': 'Sobre nosotros', 'terms': 'Términos de uso', 'privacy': 'Política de privacidad', 'resources': 'Recursos', 'support': 'Soporte', 'home': 'Conoce Medipath.AI', 'aria': 'Enlaces informativos'},
}
excluded = {'/politica-de-privacidade/', '/termos-de-uso/', '/flow/international/', '/comece/'}

def anchors(source):
    return list(re.finditer(r'<a\b[^>]*>[\s\S]*?</a>', source, re.I))

def div_block(source, class_name):
    start = re.search(r'<div\b[^>]*class=["\'][^"\']*\b' + re.escape(class_name) + r'\b[^"\']*["\'][^>]*>', source, re.I)
    if not start:
        return None
    depth = 0
    for token in re.finditer(r'<div\b[^>]*>|</div\s*>', source[start.start():], re.I):
        if token.group().lower().startswith('</div'):
            depth -= 1
            if depth == 0:
                end = start.start() + token.end()
                return (start.start(), end, source[start.start():end])
        else:
            depth += 1
    raise ValueError(f'Unclosed div for {class_name}')

def href(tag):
    match = re.search(r'\bhref=["\']([^"\']+)', tag, re.I)
    return match.group(1) if match else ''

def category(tag):
    target = href(tag).lower()
    if 'data-about-link' in tag or '/about/' in target or '/sobre/' in target:
        return 'about'
    if '/terms' in target or 'termos-de-uso' in target:
        return 'terms'
    if '/privacy' in target or 'privacidade' in target:
        return 'privacy'
    if '/resources' in target or '/recursos/' in target:
        return 'resources'
    if '/support' in target or '/suporte/' in target:
        return 'support'
    return None

def canonical_link(language, kind):
    return f'<a href="{about[language]}" data-about-link="">{labels[language][kind]}</a>' if kind == 'about' else {
        'terms': f'<a href="{routes["/termos-de-uso/"][language]}">{labels[language][kind]}</a>',
        'privacy': f'<a href="{routes["/politica-de-privacidade/"][language]}">{labels[language][kind]}</a>',
        'resources': f'<a href="{routes["/recursos/"][language]}">{labels[language][kind]}</a>',
        'support': f'<a href="{routes["/suporte/"][language]}">{labels[language][kind]}</a>',
    }[kind]

def social_templates(language):
    home = Path(routes['/'][language].lstrip('/')) / 'index.html'
    source = home.read_text()
    footer = re.search(r'<footer\b[^>]*>[\s\S]*?</footer>', source, re.I).group()
    found = {}
    for match in anchors(footer):
        tag = match.group()
        if 'instagram.com/medipath.ai' in tag:
            found['instagram'] = tag
        if 'footer-whatsapp' in tag or 'data-contact-whatsapp' in tag or 'aria-label="WhatsApp Medipath"' in tag:
            found['whatsapp'] = tag
    if set(found) != {'instagram', 'whatsapp'}:
        raise ValueError(f'Could not find both localized social templates for {language}')
    return found

templates = {language: social_templates(language) for language in ('pt', 'en', 'es')}

def social_markup(language, found, runtime_contact=False):
    instagram = found.get('instagram', templates[language]['instagram'])
    whatsapp = found.get('whatsapp', templates[language]['whatsapp'])
    if not runtime_contact:
        whatsapp = re.sub(r'\bhref=["\'][^"\']*["\']', 'href="https://wa.me/5581986990144"', whatsapp, count=1, flags=re.I)
        whatsapp = re.sub(r'\sdata-contact-whatsapp(?:=["\'][^"\']*["\'])?', '', whatsapp, flags=re.I)
    whatsapp = '\n'.join(line.rstrip() for line in whatsapp.splitlines())
    return f'<div class="footer-social-row">{instagram}{whatsapp}</div>'

def ordered_links(language, found):
    items = []
    for kind in ('about', 'terms', 'privacy', 'resources', 'support'):
        link = found.get(kind, canonical_link(language, kind))
        opening = re.match(r'<a\b[^>]*>', link, re.I)
        if opening and re.search(r'</a\s*>$', link, re.I):
            link = opening.group() + labels[language][kind] + '</a>'
        items.append(link)
    return '<nav class="footer-links" aria-label="' + labels[language]['aria'] + '">' + ''.join(items) + '</nav>'

def process_site_footer(source, language):
    match = re.search(r'<footer\b[^>]*>[\s\S]*?</footer>', source, re.I)
    if not match:
        return source
    footer = match.group()
    if 'cases-footer' in footer or 'resource-footer' in footer:
        return source

    found = {}
    extras = []
    for item in anchors(footer):
        tag = item.group()
        if 'instagram.com/medipath.ai' in tag:
            found['instagram'] = tag
        elif 'footer-whatsapp' in tag or 'data-contact-whatsapp' in tag or 'aria-label="WhatsApp Medipath"' in tag:
            found['whatsapp'] = tag
        else:
            kind = category(tag)
            if kind:
                found[kind] = tag
            elif href(tag).startswith('mailto:'):
                extras.append(tag)

    # Rebuild only the footer shell so repeated generation is stable and markup stays balanced.
    opening = re.match(r'<footer\b[^>]*>', footer, re.I).group()
    brand_block = div_block(footer, 'footer-brand')
    legal_match = re.search(r'<p\b[^>]*class=["\'][^"\']*footer-legal[^"\']*["\'][^>]*>[\s\S]*?</p>', footer, re.I)
    if brand_block:
        brand = brand_block[2]
        legal = legal_match.group() if legal_match and not (brand_block[0] <= legal_match.start() < brand_block[1]) else ''
        if 'policy-footer' in footer and not legal_match:
            legal = '<p class="footer-legal">Medipath Tecnologia Ltda. · CNPJ 68.777.766/0001-10</p>'
    else:
        image = re.search(r'<img\b[^>]*>', footer, re.I)
        brand = '<div class="footer-brand">' + (image.group() if image else '') + '</div>'
        legal = legal_match.group() if legal_match else ('<p class="footer-legal">Medipath Tecnologia Ltda. · CNPJ 68.777.766/0001-10</p>' if 'policy-footer' in footer else '')
    social_title = re.search(r'<p\b[^>]*class=["\'][^"\']*footer-social-title[^"\']*["\'][^>]*>[\s\S]*?</p>', footer, re.I)
    social_copy = re.search(r'<p\b[^>]*class=["\'][^"\']*footer-social-copy[^"\']*["\'][^>]*>[\s\S]*?</p>', footer, re.I)
    social_intro = ''.join(x.group() for x in (social_title, social_copy) if x)
    social = '<div class="footer-social">' + social_intro + social_markup(language, found, runtime_contact='site-i18n.js' in source) + '</div>'
    contents = brand + social + ordered_links(language, found) + ''.join(extras)
    ending = legal + '</footer>'
    new_footer = opening + '<div class="footer-primary">' + contents + '</div>' + ending
    return source[:match.start()] + new_footer + source[match.end():]

def process_cases(source, language):
    match = re.search(r'<footer\b[^>]*class=["\'][^"\']*cases-footer[^"\']*["\'][^>]*>[\s\S]*?</footer>', source, re.I)
    if not match:
        return source
    footer = match.group()
    found = {}
    extras = []
    first_div = re.search(r'<div\b[^>]*>[\s\S]*?</div>', footer, re.I)
    brand = first_div.group() if first_div else ''
    legal_match = re.search(r'<p\b[^>]*class=["\'][^"\']*footer-legal[^"\']*["\'][^>]*>[\s\S]*?</p>', footer, re.I)
    legal = legal_match.group() if legal_match else ''
    for item in anchors(footer):
        tag = item.group()
        if 'instagram.com/medipath.ai' in tag:
            found['instagram'] = tag
        elif 'footer-whatsapp' in tag or 'data-contact-whatsapp' in tag or 'aria-label="WhatsApp Medipath"' in tag:
            found['whatsapp'] = tag
        else:
            kind = category(tag)
            if kind:
                found[kind] = tag
            elif tag != re.search(r'<a\b[^>]*>[\s\S]*?</a>', brand, re.I).group(0) if re.search(r'<a\b[^>]*>[\s\S]*?</a>', brand, re.I) else True:
                extras.append(tag)
    runtime_contact = 'site-i18n.js' in source
    content = f'<div class="cases-footer-content">{social_markup(language, found, runtime_contact=runtime_contact)}{ordered_links(language, found)}'
    if extras:
        content += '<nav class="cases-footer-extra" aria-label="' + labels[language]['home'] + '">' + ''.join(extras) + '</nav>'
    content += '</div>'
    new = '<footer class="cases-footer">' + brand + content + legal + '</footer>'
    return source[:match.start()] + new + source[match.end():]

def process_resource(source, language):
    match = re.search(r'<footer\b[^>]*class=["\'][^"\']*resource-footer[^"\']*["\'][^>]*>[\s\S]*?</footer>', source, re.I)
    if not match:
        return source
    footer = match.group()
    found = {}
    for item in anchors(footer):
        tag = item.group()
        kind = category(tag)
        if kind:
            found[kind] = tag
    brand = re.search(r'<span\b[^>]*>[\s\S]*?</span>', footer, re.I)
    brand_markup = brand.group() if brand else '<span>Medipath Tecnologia Ltda.</span>'
    runtime_contact = 'site-i18n.js' in source
    new = '<footer class="resource-footer">' + brand_markup + '<div class="resource-footer-content">' + social_markup(language, found, runtime_contact=runtime_contact) + ordered_links(language, found) + '</div></footer>'
    return source[:match.start()] + new + source[match.end():]

seen = set()
for canonical, localized in routes.items():
    if canonical in excluded:
        continue
    for language, route in localized.items():
        page = (Path(route.lstrip('/')) / 'index.html') if route != '/' else Path('index.html')
        if page in seen or not page.is_file():
            continue
        seen.add(page)
        source = page.read_text()
        source = process_resource(source, language)
        source = process_cases(source, language)
        source = process_site_footer(source, language)
        page.write_text(source)
