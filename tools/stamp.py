#!/usr/bin/env python3
"""Stamp every script with a version so a deploy never mixes cached old files with new ones.

GitHub Pages lets browsers cache files for 10 minutes. ES modules import each other by plain path, so after
a deploy Safari could pair a new file with a cached old one and the page would stop at "Loading". This writes
an import map in index.html that points every module at `?v=<hash of its contents>`, and versions the entry
script. Run it before every commit that changes src/ (tools/stamp.py); test/sim.mjs doesn't need it.
"""
import hashlib, json, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
files = sorted(p for p in (root / 'src').rglob('*.js'))
imports = {}
for p in files:
    rel = './' + p.relative_to(root).as_posix()
    imports[rel] = rel + '?v=' + hashlib.sha1(p.read_bytes()).hexdigest()[:10]
html = (root / 'index.html').read_text()
block = '<script type="importmap" id="vmap">' + json.dumps({'imports': imports}, indent=1) + '</script>'
if 'id="vmap"' in html:
    html = re.sub(r'<script type="importmap" id="vmap">.*?</script>', lambda m: block, html, flags=re.S)
else:
    html = html.replace('<script type="module" src="src/app.js', block + '\n<script type="module" src="src/app.js', 1)
html = re.sub(r'<script type="module" src="src/app\.js[^"]*"', '<script type="module" src="' + imports['./src/app.js'][2:] + '"', html)
# A build id over every module and the stylesheet. index.html carries it; version.json is fetched fresh on each
# load, so a cached old page notices a newer deploy and reloads itself (Safari keeps pages for up to 10 minutes).
css = root / 'css' / 'app.css'
build = hashlib.sha1((''.join(imports.values()) + hashlib.sha1(css.read_bytes()).hexdigest()).encode()).hexdigest()[:10]
html = re.sub(r'<meta name="build" content="[^"]*">', f'<meta name="build" content="{build}">', html)
if '<meta name="build"' not in html:
    html = html.replace('<meta charset="utf-8">', f'<meta charset="utf-8">\n<meta name="build" content="{build}">', 1)
html = re.sub(r'href="css/app\.css[^"]*"', f'href="css/app.css?v={build}"', html)
(root / 'index.html').write_text(html)
(root / 'version.json').write_text(json.dumps({'build': build}) + '\n')
print(f'stamped {len(imports)} modules, build {build}')
