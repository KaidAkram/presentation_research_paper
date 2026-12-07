"""Verify local presentation navigation, safe zones and retained food identity."""
from pathlib import Path
import json
import statistics
from playwright.sync_api import sync_playwright

OUT=Path('artifacts/polish')

def main():
    result={'errors':[],'warnings':[],'navigation':[],'performance':{}}
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=['--enable-gpu','--use-angle=d3d11','--enable-webgl'])
        page=browser.new_page(viewport={'width':1440,'height':900},device_scale_factor=2)
        page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('http://127.0.0.1:5174/','data:','blob:')) else r.abort())
        page.on('pageerror',lambda e:result['errors'].append(str(e)))
        page.on('console',lambda m:result['warnings'].append(m.text) if m.type in ['warning','error'] else None)
        page.goto('http://127.0.0.1:5174/')
        page.wait_for_timeout(4500)
        state=lambda:page.evaluate('window.__PRESENTATION_DEBUG__')
        def jump(i,delay=500):
            page.get_by_role('button',name=f'Go to slide {i}:').click()
            page.wait_for_timeout(delay)
            assert state()['slideId']==i
        for i in range(1,19):
            jump(i)
            page.wait_for_function('window.__PRESENTATION_DEBUG__?.cameraOwner !== "choreography"',timeout=5000)
            result['navigation'].append(i)
            page.wait_for_timeout(550)
            page.evaluate('window.__PRESENTATION_DEBUG__.resetPerfSamples()')
            page.wait_for_timeout(850)
            a=state()['frameSamplesMs']
            result['performance'][i]={'median_ms':statistics.median(a),'p95_ms':sorted(a)[int(len(a)*.95)]}
        for i in [3,8,2,17,9,1]:
            jump(i,50)
        page.wait_for_timeout(500)
        assert state()['slideId']==1 and state()['cameraOwner']!='choreography'
        canvas=page.locator('canvas[data-r3f-stage]')
        assert canvas.evaluate('(e)=>e.width/e.clientWidth')<=1.51
        for width,height in [(1440,900),(1280,720),(1024,768)]:
            page.set_viewport_size({'width':width,'height':height})
            for i in [5,6,9,11,15,17]:
                jump(i,1200 if i!=11 else 8500)
                page.screenshot(path=str(OUT/f'slide-{i}-{width}.png'))
                if i==9:
                    gpu=next(t for t in page.evaluate('window.__PRESENTATION_DEBUG__.getExhibitTargets()') if t['asset']=='gpu')
                    top=(1-max(gpu['bounds'][1],gpu['bounds'][3]))*.5*height
                    assert top>=110,(width,top)
                    result.setdefault('gpu_safe_zone',{})[width]=top
            if width==1440:
                jump(6)
                for label in ['Spherical harmonics','Training objective']:
                    import re
                    page.get_by_role('button',name=re.compile(label,re.I)).click()
                    page.wait_for_timeout(800)
                    page.screenshot(path=str(OUT/(label+'.png')))
        page.set_viewport_size({'width':1440,'height':900})
        jump(12,1200)
        target=next(t for t in page.evaluate('window.__PRESENTATION_DEBUG__.getExhibitTargets()') if t['asset']=='pizza')
        page.mouse.click(target['x'],target['y'])
        page.wait_for_timeout(1200)
        assert state()['inspection']=='pizza'
        page.screenshot(path=str(OUT/'pizza-exhibit.png'))
        page.keyboard.press('Escape')
        jump(13,1000)
        page.keyboard.press('p')
        page.wait_for_timeout(1300)
        page.screenshot(path=str(OUT/'proof.png'))
        assert page.evaluate('window.__PAPER_PROOF_DEBUG__.targetId')=='s13-table8'
        browser.close()
    (OUT/'verification.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
    assert not result['errors'] and not result['warnings'],result
    print(json.dumps(result,indent=2))

if __name__=='__main__':main()
