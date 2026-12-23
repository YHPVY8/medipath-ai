"""Select the approved localized Flow dashboard on the six marketing pages."""
import re
from pathlib import Path

COPY = {
    'pt': {
        'home': 'No iPhone (App Store brasileira): seus 3 primeiros procedimentos são grátis, sem limite de tempo.',
        'alt': 'Painel do Medipath Flow com navegação para Dashboard, Pendentes, Agendados e Concluídos',
    },
    'en': {
        'home': 'On iPhone (Brazilian App Store): your first 3 procedures are free, with no time limit.',
        'alt': 'Medipath Flow dashboard with Dashboard, Pending, Scheduled and Completed navigation',
        'hero': 'Your first 3 procedures are free.',
        'video': 'The walkthrough is in Brazilian Portuguese.',
    },
    'es': {
        'home': 'En iPhone (App Store de Brasil): tus primeros 3 procedimientos son gratis, sin límite de tiempo.',
        'alt': 'Panel de Medipath Flow con navegación para Panel, Pendientes, Programados y Completados',
        'hero': 'Tus primeros 3 procedimientos son gratis.',
        'video': 'El video de demostración está en portugués de Brasil.',
    },
}

for locale, copy in COPY.items():
    root = Path('.') if locale == 'pt' else Path(locale)
    for page in (root / 'index.html', root / 'flow/index.html'):
        html = page.read_text()
        def dashboard(match):
            tag = match.group()
            tag = re.sub(r'dashboard(?:-pt|-en|-es)?\.(?:png|webp)', f'dashboard-{locale}.png', tag)
            for attr, value in [('alt', copy['alt']), ('width', '792'), ('height', '1620')]:
                tag = re.sub(fr'{attr}="[^"]*"', f'{attr}="{value}"', tag)
            return tag

        html, count = re.subn(r'<img\b[^>]+/assets/flow-v2/dashboard(?:-pt|-en|-es)?\.(?:png|webp)[^>]*>', dashboard, html)
        if count != 1:
            raise ValueError(f'Expected exactly one Flow dashboard in {page}, found {count}')
        if page == root / 'index.html':
            html = re.sub(
                r'<small\b[^>]*>(?:14 dias de teste\. Sem cartão de crédito\.|14-day trial\. No credit card required\.|14 días de prueba\. Sin tarjeta de crédito\.)</small>|<small data-flow-iphone-offer(?:="")?>[^<]+</small>',
                f'<small data-flow-iphone-offer>{copy["home"]}</small>', html,
            )
        elif 'video' in copy:
            if 'class="flow-apple-headline"' in html:
                html = re.sub(
                    r'<p class="flow-apple-headline">[^<]*</p>',
                    f'<p class="flow-apple-headline">{copy["hero"]}</p>',
                    html,
                    count=1,
                )
            else:
                html = html.replace(
                    '<div class="flow-hero-actions">',
                    f'<div class="flow-hero-actions">\n            <p class="flow-apple-headline">{copy["hero"]}</p>',
                    1,
                )
            html = re.sub(r'<figcaption class="international-media-caption">[^<]*</figcaption>', '', html)
            if 'id="flow-walkthrough-language"' not in html:
                html = html.replace(
                    '<button class="flow-video-launch"',
                    f'<p id="flow-walkthrough-language">{copy["video"]}</p>\n          <button class="flow-video-launch" aria-describedby="flow-walkthrough-language"',
                    1,
                )
        page.write_text(html)
