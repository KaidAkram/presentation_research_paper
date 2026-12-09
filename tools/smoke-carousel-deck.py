import json,re
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,args=['--enable-gpu','--use-angle=d3d11','--enable-webgl'])
 page=browser.new_page(viewport={'width':1440,'height':900},device_scale_factor=1.5)
 result={'errors':[],'warnings':[],'slides':[],'math_handoffs':[]}
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('http://127.0.0.1:5174/','data:','blob:')) else r.abort())
 page.on('pageerror',lambda e:result['errors'].append(str(e)))
 page.on('console',lambda m:result['warnings'].append(m.text) if m.type in ['warning','error'] else None)
 page.goto('http://127.0.0.1:5174/presentation_research_paper/')
 page.wait_for_function('window.__STAGE_CACHE__?.complete',timeout=120000)
 for slide in range(1,19):
  page.get_by_role('button',name=f'Go to slide {slide}:').click();page.wait_for_timeout(500)
  assert page.evaluate('window.__PRESENTATION_DEBUG__.slideId')==slide
  result['slides'].append(slide)
 for name in ['Spherical harmonics','Training objective']:
  page.get_by_role('button',name='Go to slide 6:').click();page.wait_for_timeout(500)
  page.get_by_role('button',name=re.compile(name,re.I)).click();page.wait_for_timeout(650)
  page.keyboard.press('ArrowRight');page.wait_for_timeout(1750)
  assert page.evaluate('window.__PIPELINE_DEBUG__.stage')==0
  assert page.evaluate('window.__PIPELINE_DEBUG__.phase')=='rest'
  result['math_handoffs'].append(name)
 page.keyboard.press('k');page.wait_for_timeout(600)
 first=page.evaluate('window.__PIPELINE_DEBUG__.objects[0].position')
 page.wait_for_timeout(500);second=page.evaluate('window.__PIPELINE_DEBUG__.objects[0].position')
 assert max(abs(a-b) for a,b in zip(first,second))<.001
 page.keyboard.press('k')
 browser.close()
 Path('artifacts/carousel/deck-smoke.json').write_text(json.dumps(result,indent=2))
 assert not result['errors'] and not result['warnings'],result
 print('PASS: all 18 slides, alternate Math II handoffs, pause/resume; no console errors.')
