import json,statistics
from pathlib import Path
from playwright.sync_api import sync_playwright

def summary(samples):
 samples=sorted(samples)
 return {'frames':len(samples),'median_ms':round(statistics.median(samples),2),'p95_ms':round(samples[int(len(samples)*.95)],2),'max_ms':round(max(samples),2),'over33ms':sum(t>33.4 for t in samples)}
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,args=['--enable-gpu','--use-angle=d3d11','--enable-webgl'])
 page=b.new_page(viewport={'width':1440,'height':900},device_scale_factor=1.5)
 result={'errors':[],'warnings':[],'switches':[]}
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('http://127.0.0.1:5174/','data:','blob:')) else r.abort())
 page.on('pageerror',lambda e:result['errors'].append(str(e)))
 page.on('console',lambda m:result['warnings'].append(m.text) if m.type in ['error','warning'] else None)
 page.add_init_script('window.__FRAMES__=[];let last=performance.now();function tick(t){window.__FRAMES__.push(t-last);last=t;requestAnimationFrame(tick)}requestAnimationFrame(tick);')
 page.goto('http://127.0.0.1:5174/presentation_research_paper/')
 page.get_by_role('button',name='Go to slide 6:').click()
 page.wait_for_function('window.__STAGE_CACHE__?.ready.includes(7)',timeout=60000)
 page.wait_for_timeout(1000)
 before=page.evaluate('performance.getEntriesByType("resource").filter(r=>r.name.includes(".glb")).map(r=>r.name)')
 page.evaluate('window.__FRAMES__=[]');page.keyboard.press('ArrowRight');page.wait_for_timeout(1800)
 result['entrance']=summary(page.evaluate('window.__FRAMES__'))
 result['glbs_before_switches']=page.evaluate('performance.getEntriesByType("resource").filter(r=>r.name.includes(".glb")).map(r=>r.name)')
 for direction in ['ArrowRight','ArrowLeft','ArrowRight']:
  for step in range(5):
   page.evaluate('window.__FRAMES__=[]');page.keyboard.press(direction);page.wait_for_timeout(500)
   result['switches'].append({'stage':page.evaluate('window.__PIPELINE_DEBUG__.stage'),'direction':direction,**summary(page.evaluate('window.__FRAMES__'))})
 result['glbs_after_switches']=page.evaluate('performance.getEntriesByType("resource").filter(r=>r.name.includes(".glb")).map(r=>r.name)')
 assert result['glbs_after_switches']==result['glbs_before_switches']
 page.evaluate('window.__FRAMES__=[]');page.keyboard.press('Space');page.wait_for_timeout(1500)
 result['exit']=summary(page.evaluate('window.__FRAMES__'))
 result['slide_after_exit']=page.evaluate('window.__PRESENTATION_DEBUG__.slideId')
 after=page.evaluate('performance.getEntriesByType("resource").filter(r=>r.name.includes(".glb")).map(r=>r.name)')
 # Preloading can resume on Slide 8; stage switching itself remains download-free.
 result['glbs_before']=before;result['glbs_after_exit']=after
 result['adapter']=page.evaluate('window.__PRESENTATION_DEBUG__.glRenderer')
 b.close()
 Path('artifacts/carousel/benchmark.json').write_text(json.dumps(result,indent=2))
 print(json.dumps({k:v for k,v in result.items() if not k.startswith('glbs')},indent=2))
