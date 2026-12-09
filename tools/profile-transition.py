import json
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,args=['--enable-gpu','--use-angle=d3d11','--enable-webgl'])
 page=b.new_page(viewport={'width':1440,'height':900},device_scale_factor=1.5)
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('http://127.0.0.1:5174/','blob:','data:')) else r.abort())
 page.add_init_script('window.__LONG_TASKS__=[];new PerformanceObserver(l=>window.__LONG_TASKS__.push(...l.getEntries().map(x=>({start:x.startTime,duration:x.duration})))).observe({type:"longtask",buffered:true});')
 page.goto('http://127.0.0.1:5174/presentation_research_paper/')
 page.wait_for_function('window.__STAGE_CACHE__?.complete',timeout=120000)
 c=page.context.new_cdp_session(page);c.send('Profiler.enable');c.send('Profiler.start')
 for i in [7,4,6,3,8,11,18,7]:
  page.get_by_role('button',name=f'Go to slide {i}:').click();page.wait_for_timeout(1100)
 result=c.send('Profiler.stop')
 Path('artifacts/performance/transition-profile.json').write_text(json.dumps(result))
 Path('artifacts/performance/longtasks.json').write_text(json.dumps(page.evaluate('window.__LONG_TASKS__'),indent=2))
 page.screenshot(path='artifacts/performance/warmed-pipeline.png')
 b.close()
