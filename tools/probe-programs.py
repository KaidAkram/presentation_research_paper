import json
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,args=['--enable-gpu','--use-angle=d3d11','--enable-webgl'])
 page=b.new_page(viewport={'width':1440,'height':900},device_scale_factor=1.5)
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('http://127.0.0.1:5174/','blob:','data:')) else r.abort())
 page.goto('http://127.0.0.1:5174/presentation_research_paper/')
 page.wait_for_function('window.__STAGE_CACHE__?.complete',timeout=120000)
 result={'before':page.evaluate('window.__PRESENTATION_DEBUG__.getPrograms()')}
 for i in [4,11,4,11]:
  page.get_by_role('button',name=f'Go to slide {i}:').click();page.wait_for_timeout(1000)
  result[str(i)+'-'+str(len(result))]=page.evaluate('window.__PRESENTATION_DEBUG__.getPrograms()')
 Path('artifacts/performance/programs.json').write_text(json.dumps(result))
 b.close()
