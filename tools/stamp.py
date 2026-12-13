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
(root / 'index.html').write_text(html)
print(f'stamped {len(imports)} modules')
