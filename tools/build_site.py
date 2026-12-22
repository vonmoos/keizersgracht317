#!/usr/bin/env python3
"""Bouwt de publieke site (public/) uit de ontwerppagina's.

Stappen:
1. design/build.py maakt de ontwerppagina's (zoals op het canvas) in design/out/.
2. Dit script zet ze om naar gewone pagina's: beelden naar /img, links naar
   de echte adressen, en rendert de eerste weergave vooraf (tools/prerender.js).
"""
import json, os, re, subprocess, sys, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DESIGN = os.environ.get('DESIGN_DIR', os.path.join(ROOT, 'design'))
PUB = os.path.join(ROOT, 'public')
NAMES = json.load(open(os.path.join(ROOT, 'tools', 'images.json')))
CFG = json.load(open(os.path.join(ROOT, 'tools', 'site.json')))

PAGES = [
    ('Main.dc.html', 'index.html', 'home', 'De Wildeman · Keizersgracht 317, Amsterdam',
     'Te koop: De Wildeman, rijksmonument aan de Keizersgracht 317 in De 9 Straatjes. Voorhuis aan de gracht, zalen uit 1761 en een tuinhuis uit 1712.'),
    ('Geschiedenis-vlucht.dc.html', 'geschiedenis/index.html', 'geschiedenis', 'Geschiedenis · De Wildeman, Keizersgracht 317',
     'Vier eeuwen wonen en werken achter één gevel: van de kavel in 1615 tot nu, met Johan de Witt, Christoffel Brants, Peter de Grote en Gustav Mahler.'),
    ('Rondleiding-paneel.dc.html', 'rondleiding/index.html', 'rondleiding', 'Rondleiding · De Wildeman, Keizersgracht 317',
     'Loop door De Wildeman: kies een plek in het zijaanzicht en bekijk de foto’s en 360°-opnames van voorhuis, trappenhuis, achterhuis, tuin en tuinhuis.'),
    ('Fotos-per-ruimte.dc.html', 'fotos/index.html', 'fotos', 'Foto’s · De Wildeman, Keizersgracht 317',
     'Alle foto’s van De Wildeman per ruimte: gevel en gracht, voorhuis, trappenhuis, achterhuis, tuin en tuinhuis.'),
    ('Fotos-lightbox.dc.html', 'fotos/groot/index.html', 'fotos-groot', 'Foto’s groot · De Wildeman',
     'De foto’s van De Wildeman, Keizersgracht 317, in grote weergave.'),
    ('Privacy.dc.html', 'privacy/index.html', 'privacy', 'Privacy · De Wildeman', 'Hoe deze website omgaat met uw gegevens.'),
]
ROUTES = {
    'Main.dc.html': '/', 'Geschiedenis-vlucht.dc.html': '/geschiedenis/', 'Rondleiding-paneel.dc.html': '/rondleiding/',
    'Rondleiding.dc.html': '/rondleiding/', 'Fotos-per-ruimte.dc.html': '/fotos/', 'Fotos-lightbox.dc.html': '/fotos/groot/',
    'Privacy.dc.html': '/privacy/',
}


def blobs(s):
    def rep(m):
        k = m.group(1)
        if k not in NAMES:
            sys.exit('beeld ontbreekt: ' + k)
        return NAMES[k]
    return re.sub(r'/_blob/([0-9a-f]{32})', rep, s)


def links(s):
    for f, r in ROUTES.items():
        s = s.replace(f'"{f}"', f'"{r}"').replace(f'"{f}?', f'"{r}?').replace(f'"{f}#', f'"{r}#').replace(f"'{f}", f"'{r}")
    s = s.replace('href="#contact"', 'href="#bezichtiging"').replace('href="#privacy"', 'href="/privacy/"')
    # taalkeuze komt later, met de Engelse versie
    s = re.sub(r'<span style="color: [^"]*; letter-spacing: \.08em"><a href="#"[^>]*>NL</a> / <a href="#"[^>]*>EN</a></span>\s*', '', s)
    s = re.sub(r'<div style="margin-top: 20px; display: flex; justify-content: center; gap: 8px;[^"]*"><a href="#"[^>]*>NL</a>/<a href="#"[^>]*>EN</a></div>', '', s)
    return s


def lazy(s):
    return re.sub(r'<img (?![^>]*\bloading=)', '<img loading="lazy" decoding="async" ', s)


def split(doc):
    helm = ''.join(re.findall(r'<helmet>(.*?)</helmet>', doc, re.S))
    body = doc[doc.index('<x-dc>') + 6: doc.index('</x-dc>')]
    body = re.sub(r'<helmet>.*?</helmet>', '', body, flags=re.S)
    m = re.search(r'<script type="text/x-dc"[^>]*>(.*?)</script>', doc, re.S)
    return helm, body.strip(), m.group(1)


def main():
    subprocess.run([sys.executable, os.path.join(DESIGN, 'build.py')], check=True, stdout=subprocess.DEVNULL)
    dialog = open(os.path.join(ROOT, 'tools', 'dialog.html')).read()
    os.makedirs(os.path.join(ROOT, 'tools', 'tmp'), exist_ok=True)
    for src, dst, name, title, desc in PAGES:
        doc = open(os.path.join(DESIGN, 'out', 'project', src)).read()
        helm, body, logic = split(doc)
        helm = re.sub(r'<link rel="(preconnect|stylesheet)" href="https://fonts[^>]*>\s*', '', helm)
        body = lazy(links(blobs(body)))
        if name == 'home':
            body = body.replace('<img loading="lazy" decoding="async" src="/img/hero_poster.jpg"', '<img fetchpriority="high" src="/img/hero_poster.jpg"')
        logic = links(blobs(logic))
        tp = os.path.join(ROOT, 'tools', 'tmp', name + '.tpl.html'); lp = os.path.join(ROOT, 'tools', 'tmp', name + '.js')
        open(tp, 'w').write(body); open(lp, 'w').write(logic)
        pre = subprocess.run(['node', os.path.join(ROOT, 'tools', 'prerender.js'), tp, lp], check=True, capture_output=True, text=True).stdout
        js = logic + "\nwindow.addEventListener('DOMContentLoaded', function () { DCLite.mount(document.getElementById('app'), document.getElementById('dc-tpl'), Component); });\n"
        open(os.path.join(PUB, 'js', 'pages', name + '.js'), 'w').write(js)
        url = CFG['origin'] + ROUTES[src]
        page = f'''<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{CFG['origin']}/img/ins005.jpg">
<meta name="theme-color" content="#2E4034">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&amp;family=Inter+Tight:wght@400;500;600&amp;display=swap">
<link rel="stylesheet" href="/css/site.css">
{helm.strip()}
</head>
<body>
<div id="app">{pre}</div>
<template id="dc-tpl">{body}</template>
{dialog}
<script src="/js/config.js"></script>
<script src="/js/morphdom.min.js" defer></script>
<script src="/js/dc-lite.js" defer></script>
<script src="/js/pages/{name}.js" defer></script>
<script src="/js/aanvraag.js" defer></script>
</body>
</html>
'''
        out = os.path.join(PUB, dst); os.makedirs(os.path.dirname(out), exist_ok=True)
        open(out, 'w').write(page)
        print(dst, len(page))


def bust():
    """Zet achter elk script en stylesheet een versie (?v=...), zodat browsers na een
    nieuwe versie nooit oude scripts combineren met nieuwe pagina's."""
    import hashlib
    def ver(path):
        f = os.path.join(PUB, path.lstrip('/'))
        return hashlib.md5(open(f, 'rb').read()).hexdigest()[:10] if os.path.exists(f) else None
    for dp, _, fs in os.walk(PUB):
        for fn in fs:
            if not fn.endswith('.html'): continue
            f = os.path.join(dp, fn); s = open(f).read()
            def rep(m):
                v = ver(m.group(2))
                return f'{m.group(1)}="{m.group(2)}?v={v}"' if v else m.group(0)
            t = re.sub(r'(src|href)="(/(?:js|css)/[^"?]+)"', rep, s)
            if t != s: open(f, 'w').write(t)


if __name__ == '__main__':
    main()
    bust()
