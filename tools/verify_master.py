"""Local browser checks for supplied assets, choreography and conference layouts."""
from pathlib import Path
import json
import re
from playwright.sync_api import sync_playwright

OUT=Path('artifacts/master')
URL='http://127.0.0.1:5174/presentation_research_paper/'

def main():
    OUT.mkdir(parents=True,exist_ok=True)
    result={'errors':[],'warnings':[],'slides':[],'assets':[],'loop':[]}
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=['--enable-gpu','--use-angle=d3d11','--enable-webgl'])
        page=browser.new_page(viewport={'width':1440,'height':900},device_scale_factor=1)
        page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('http://127.0.0.1:5174/','blob:','data:')) else r.abort())
        page.on('pageerror',lambda e:result['errors'].append(str(e)))
        page.on('console',lambda m:result['warnings'].append(m.text) if m.type in ['error','warning'] else None)
        page.on('response',lambda r:result['errors'].append(f'{r.status} {r.url}') if r.status>=400 else result['assets'].append(r.url) if '/models/' in r.url else None)
        page.goto(URL);page.wait_for_function('window.__STAGE_CACHE__?.complete',timeout=120000)
        def jump(i,delay=1700):
            page.get_by_role('button',name=f'Go to slide {i}:').click()
            page.wait_for_timeout(delay)
            assert page.evaluate('window.__PRESENTATION_DEBUG__.slideId')==i
        def shot(name):page.screenshot(path=str(OUT/(name+'.png')))
        for i in range(1,19):
            jump(i)
            shot(f'slide-{i:02d}-1440')
            result['slides'].append(i)
            print('Slide',i,flush=True)
        jump(12)
        for asset in ['pasta','pizza','sandwich']:
            target=next(t for t in page.evaluate('window.__PRESENTATION_DEBUG__.getExhibitTargets()') if t['asset']==asset)
            page.mouse.click(target['x'],target['y']);page.wait_for_timeout(1700)
            assert page.evaluate('window.__PRESENTATION_DEBUG__.inspection')==asset
            shot('exhibit-'+asset)
            if asset=='pasta':
                # Generate the mathematical training illustration from the actual supplied scan.
                page.locator('canvas[data-r3f-stage]').screenshot(path=str(OUT/'pasta-canvas.png'))
            page.keyboard.press('Escape');page.wait_for_timeout(700)
        result['gpu_routes']=[]
        for slide in [1,3,7,9,14]:
            jump(slide)
            if slide==7:
                page.get_by_role('button',name=re.compile('Select pipeline stage 4:')).click();page.wait_for_timeout(650)
            target=next(t for t in page.evaluate('window.__PRESENTATION_DEBUG__.getExhibitTargets()') if t['asset']=='gpu')
            page.mouse.click(target['x'],target['y']);page.wait_for_timeout(800)
            assert page.evaluate('window.__PRESENTATION_DEBUG__.inspection')=='gpu',slide
            result['gpu_routes'].append(slide)
            print('GPU route',slide,flush=True)
            page.keyboard.press('Escape');page.wait_for_timeout(500)
        jump(4)
        for _ in range(19):
            page.wait_for_timeout(1000)
            result['loop'].append(page.evaluate('window.__RECONSTRUCTION_DEBUG__'))
        assert any(s['phase']=='Disintegration' for s in result['loop'])
        assert any(s['finalOpacity']>.99 for s in result['loop'])
        assert any(s['finalOpacity']==0 for s in result['loop'])
        jump(11,6300)
        assert page.get_by_text('HEDGEHOG ARTIFACT',exact=True).is_visible()
        assert page.evaluate('window.__STAMP_DEBUG__.impact')
        shot('stamp-impact')
        jump(17)
        page.mouse.click(250,420);page.wait_for_timeout(750)
        assert page.evaluate('window.__PAPER_INSPECT_DEBUG__.zoomed')
        shot('paper-title-inspect')
        page.mouse.click(250,420);page.wait_for_timeout(750)
        assert not page.evaluate('window.__PAPER_INSPECT_DEBUG__.zoomed')
        page.get_by_role('button',name='Click paper to inspect title & authors').click()
        page.keyboard.press('Escape');page.wait_for_timeout(500)
        assert not page.evaluate('window.__PAPER_INSPECT_DEBUG__.zoomed')
        for i in [5,6,15]:
            jump(i)
            page.keyboard.press('p')
            page.wait_for_function('window.__PAPER_PROOF_DEBUG__?.settled',timeout=10000)
            assert page.locator('.proof-math .katex').count()>0
            shot('proof-math-'+str(i))
            page.keyboard.press('Escape')
        jump(13)
        page.keyboard.press('p')
        page.wait_for_function('window.__PAPER_PROOF_DEBUG__?.settled',timeout=10000)
        result['table_viii_proof']=page.evaluate('window.__PAPER_PROOF_DEBUG__')
        assert result['table_viii_proof']['targetId']=='s13-table8'
        shot('proof-table-viii-optimized')
        page.keyboard.press('Escape')
        jump(6)
        for label in ['Spherical harmonics','Alpha compositing','Training objective']:
            page.get_by_role('button',name=re.compile(label,re.I)).click()
            page.wait_for_timeout(1000);shot('math-'+label.replace(' ','-'))
        for width,height in [(1280,720),(1024,768)]:
            page.set_viewport_size({'width':width,'height':height})
            for i in [3,5,6,7,9,11,12,13,16,17,18]:
                jump(i,1100);shot(f'slide-{i:02d}-{width}')
        browser.close()
    (OUT/'verification.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
    assert not result['errors'] and not result['warnings'],result
    print('PASS: 18 slides, dish/GPU routing, loop, stamp, paper, math and responsive layouts.',flush=True)

if __name__=='__main__':main()
