import gzip,json,base64
from pathlib import Path
from playwright.sync_api import sync_playwright
folder=Path('artifacts/performance/environment-bake')
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,args=['--enable-gpu','--use-angle=d3d11','--enable-webgl'])
 page=b.new_page()
 page.route('**/*',lambda r:r.fulfill(path=str(folder/('index.html' if r.request.url.endswith('/') else r.request.url.rsplit('/',1)[-1]))))
 page.goto('http://127.0.0.1:5174/environment-bake/')
 page.wait_for_function('window.__BAKED_ENV__',timeout=30000)
 data=page.evaluate('window.__BAKED_ENV__');b.close()
 pixels=base64.b64decode(data.pop('base64'))
 out=Path('public/assets/textures/studio')
 (out/'room-pmrem.dat').write_bytes(gzip.compress(pixels,compresslevel=9,mtime=0))
 (out/'room-pmrem.json').write_text(json.dumps(data))
 print(data,'compressed bytes',(out/'room-pmrem.dat').stat().st_size)
