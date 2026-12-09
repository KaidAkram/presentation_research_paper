"""Repeatable cold-start and navigation measurements against the local production build."""
import json
import statistics
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT=Path('artifacts/performance')
URL='http://127.0.0.1:5174/presentation_research_paper/'

def summary(samples):
    ordered=sorted(samples)
    return {'frames':len(samples),'median_ms':round(statistics.median(samples),2),
            'p95_ms':round(ordered[int(len(ordered)*.95)],2),'max_ms':round(max(samples),2),
            'frames_over_33ms':sum(x>33.4 for x in samples)}

def main():
    OUT.mkdir(exist_ok=True,parents=True)
    name=sys.argv[1] if len(sys.argv)>1 else 'measurement'
    result={'errors':[],'warnings':[],'transitions':{},'steady':{}}
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=['--enable-gpu','--use-angle=d3d11','--enable-webgl'])
        page=browser.new_page(viewport={'width':1440,'height':900},device_scale_factor=1.5)
        page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('http://127.0.0.1:5174/','data:','blob:')) else r.abort())
        page.on('pageerror',lambda e:result['errors'].append(str(e)))
        page.on('console',lambda m:result['warnings'].append(m.text) if m.type in ['warning','error'] else None)
        page.add_init_script("""window.__FRAME_AUDIT__={frames:[],previous:performance.now()};
        function sample(now){const a=window.__FRAME_AUDIT__;a.frames.push(now-a.previous);a.previous=now;requestAnimationFrame(sample)}requestAnimationFrame(sample);""")
        page.goto(URL,wait_until='domcontentloaded')
        page.wait_for_function('window.__PRESENTATION_DEBUG__?.getExhibitTargets().some(x=>x.asset==="phone")',timeout=30000)
        result['slide1_ready_ms']=round(page.evaluate('performance.now()'),1)
        result['first_paint_ms']=page.evaluate('performance.getEntriesByName("first-contentful-paint")[0]?.startTime')
        result['startup_requests']=page.evaluate('performance.getEntriesByType("resource").filter(x=>x.name.includes(".glb")).map(x=>({url:x.name,bytes:x.transferSize,start:x.startTime,end:x.responseEnd}))')
        result['canvas_count']=page.locator('canvas[data-r3f-stage]').count()
        page.wait_for_timeout(1600)
        for i in range(2,19):
            page.evaluate('window.__FRAME_AUDIT__.frames=[]')
            page.get_by_role('button',name=f'Go to slide {i}:').click()
            page.wait_for_timeout(700)
            result['transitions'][i]=summary(page.evaluate('window.__FRAME_AUDIT__.frames'))
        result['cache_after_cold_navigation']=page.evaluate('window.__STAGE_CACHE__')
        started=time.monotonic()
        while not page.evaluate('window.__STAGE_CACHE__?.complete') and time.monotonic()-started<120:
            page.wait_for_timeout(3000)
            print('Cache',page.evaluate('window.__STAGE_CACHE__'),flush=True)
        result['warmup_complete_ms']=round(page.evaluate('performance.now()'),1)
        result['cache']=page.evaluate('window.__STAGE_CACHE__')
        result['warm_transitions']={}
        for i in range(1,19):
            page.evaluate('window.__FRAME_AUDIT__.frames=[]')
            page.get_by_role('button',name=f'Go to slide {i}:').click()
            page.wait_for_timeout(450)
            result['warm_transitions'][i]=summary(page.evaluate('window.__FRAME_AUDIT__.frames'))
        page.evaluate('window.__FRAME_AUDIT__.frames=[]')
        for i in [3,9,2,17,5,18,11,4,13,1]:
            page.get_by_role('button',name=f'Go to slide {i}:').click()
            page.wait_for_timeout(100)
        result['rapid_scrubbing']=summary(page.evaluate('window.__FRAME_AUDIT__.frames'))
        for i in [1,4,5,6,7,11,12,18]:
            page.get_by_role('button',name=f'Go to slide {i}:').click()
            page.wait_for_timeout(1500)
            page.evaluate('window.__FRAME_AUDIT__.frames=[]')
            page.wait_for_timeout(1800)
            result['steady'][i]=summary(page.evaluate('window.__FRAME_AUDIT__.frames'))
        result['memory']=page.evaluate('window.__PRESENTATION_DEBUG__')
        page.screenshot(path=str(OUT/(name+'-closing.png')))
        browser.close()
    (OUT/(name+'.json')).write_text(json.dumps(result,indent=2),encoding='utf-8')
    print(json.dumps(result,indent=2))

if __name__=='__main__':main()
