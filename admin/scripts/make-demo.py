"""Makes one offline HTML file of the admin panel for checking a design change.

Usage: python3 -I scripts/make-demo.py <data.json> <out.html>
data.json holds table rows by table name (hotels, partner_listings, partner_owners, bookings, admin_actions…).
Run `npx vite build -c vite.demo.config.ts` first.
"""
import json, pathlib, re, sys

root = pathlib.Path(__file__).resolve().parent.parent
dist = root / 'demo-dist'
html = (dist / 'index.html').read_text()
data = json.loads(pathlib.Path(sys.argv[1]).read_text())

js_tag = re.search(r'<script type="module" crossorigin src="\./assets/([^"]+)"></script>', html)
css_tag = re.search(r'<link rel="stylesheet" crossorigin href="\./assets/([^"]+)">', html)
js = (dist / 'assets' / js_tag.group(1)).read_text().replace('</script', '<\\/script')
css = (dist / 'assets' / css_tag.group(1)).read_text()
payload = json.dumps(data, ensure_ascii=False).replace('</', '<\\/')

html = html.replace(css_tag.group(0), f'<style>{css}</style>')
html = html.replace(js_tag.group(0), '')
html = re.sub(r'<link rel="icon"[^>]*>', '', html)
html = html.replace('</body>', f'<script>window.__DEMO__={payload};</script>\n<script type="module">{js}</script>\n</body>')
pathlib.Path(sys.argv[2]).write_text(html)
print('wrote', sys.argv[2], len(html) // 1024, 'KB')
