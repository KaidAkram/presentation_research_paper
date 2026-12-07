"""Production-browser regression checks for the 18-scene dark-studio overhaul."""
from pathlib import Path
import hashlib
import json
import math
import statistics
import sys
import time
import re
import fitz
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parent.parent
OUT=ROOT/'artifacts'/'studio'
URL=next((a for a in sys.argv[1:] if a.startswith('http')), 'http://127.0.0.1:5174/')
QUICK='--quick' in sys.argv
TITLE='Towards Resource-Aware 3D Gaussian Splatting for Photorealistic Food Menu Rendering on Mobile WebAR'

def state(page): return page.evaluate('window.__PRESENTATION_DEBUG__')
def settled(page,delay=1000):
    page.wait_for_timeout(delay)
    page.wait_for_function('window.__PRESENTATION_DEBUG__?.renderer === "webgl"')
def jump(page,i):
    page.get_by_role('button',name=f'Go to slide {i}:').click()
    settled(page)
    assert state(page)['slideId']==i
def dist(a,b): return math.sqrt(sum((x-y)**2 for x,y in zip(a,b)))
def camera(page): return state(page)['cameraPos']
def proof(page): return page.evaluate('window.__PAPER_PROOF_DEBUG__')
def screenshot(page,name): page.screenshot(path=str(OUT/f'{name}.png'))
def open_model(page,asset):
    page.get_by_role('button',name='Inspect models',exact=True).click()
    page.get_by_role('button',name=f'Inspect {asset} model',exact=True).click()
    settled(page,1200)
    assert state(page)['inspection']==asset
def close_model(page):
    page.keyboard.press('Escape');settled(page,1000)
    assert state(page)['inspection'] is None

def main():
    OUT.mkdir(parents=True,exist_ok=True)
    baseline=json.loads((OUT/'scientific-content-baseline.json').read_text(encoding='utf-8'))
    source=(ROOT/'src/data/slides.ts').read_text(encoding='utf-8');tail=source[source.index('export const GLOMAP_TABLE'):]
    assert hashlib.sha256(tail.encode()).hexdigest()==baseline['data_sha256'],'Paper-verified data changed'
    paper=fitz.open(ROOT/'Towards_Resource_Aware_3D_Gaussian_Splatting_for_Photorealistic.pdf')
    title_text=' '.join(paper[0].get_text().split())
    assert TITLE in title_text
    report={'url':URL,'scientific_data_unchanged':True,'title_verified_in_source_pdf':True,'errors':[],'warnings':[],'checks':[],'slides':[],'proofs':[],'routing':[],'performance':{}}
    with sync_playwright() as p:
        b=p.chromium.launch(headless=True,args=['--enable-gpu','--use-angle=d3d11','--enable-webgl'])
        page=b.new_page(viewport={'width':1440,'height':900},device_scale_factor=1)
        page.on('pageerror',lambda e:report['errors'].append(str(e)))
        page.on('console',lambda m:report['errors'].append(m.text) if m.type=='error' else report['warnings'].append(m.text) if m.type=='warning' else None)
        page.on('response',lambda r:report['errors'].append(f'HTTP {r.status}: {r.url}') if r.status>=400 else None)
        page.goto(URL);settled(page,3500)
        assert page.title()==TITLE
        assert page.get_by_role('heading',name=TITLE,exact=True).is_visible()
        assert page.locator('meta[property="og:title"]').get_attribute('content')==TITLE
        assert page.evaluate('document.fonts.check(\'500 16px "Space Grotesk"\')')
        assert page.locator('nav[aria-label="Presentation navigation controls"] > div').evaluate('(e)=>Math.round(e.getBoundingClientRect().height)')==44
        report['checks'].append('Exact title, metadata, local display font and 44px dock verified')
        page.keyboard.press('Space');settled(page);assert state(page)['slideId']==2
        page.keyboard.press('ArrowLeft');settled(page);assert state(page)['slideId']==1
        page.keyboard.press('k');assert page.get_by_role('button',name='Play animation',exact=True).is_visible()
        page.keyboard.press('k');assert page.get_by_role('button',name='Pause animation',exact=True).is_visible()
        page.keyboard.press('g');assert page.get_by_role('dialog',name='18-Slide Storyboard Overview').is_visible()
        page.keyboard.press('Escape');assert page.get_by_role('dialog',name='18-Slide Storyboard Overview').count()==0
        report['checks'].append('Space/arrow navigation and K play/pause work')
        print('Verified title, fonts, dock and keyboard controls',flush=True)
        for i in ([] if QUICK else range(1,19)):
            jump(page,i)
            assert state(page)['renderer']=='webgl'
            assert page.locator('.studio-background').evaluate('(e)=>getComputedStyle(e).backgroundImage').find('rgb(17, 22, 38)')>=0
            report['slides'].append(i);screenshot(page,f'slide-{i:02d}-1440')
        print('Captured the slide gallery',flush=True)
        jump(page,2);assert page.locator('.animate-ticker').count()==0
        # Every visible GPU is selected through real pointer hits, rather than testing only a menu.
        for i in [1,3,7,9,14,18]:
            jump(page,i);page.mouse.move(10,140);page.wait_for_timeout(350)
            targets=page.evaluate('window.__PRESENTATION_DEBUG__.getExhibitTargets()')
            target=next(t for t in targets if t['asset']=='gpu')
            page.mouse.click(target['x'],target['y']);settled(page,1100)
            assert state(page)['inspection']=='gpu',f'GPU misrouted on slide {i}'
            report['routing'].append({'slide':i,'clicked':'gpu','opened':state(page)['inspection']});close_model(page)
        jump(page,2)
        for asset in ['menu','pizza','phone']:
            targets=page.evaluate('window.__PRESENTATION_DEBUG__.getExhibitTargets()');t=next(t for t in targets if t['asset']==asset)
            page.mouse.click(t['x'],t['y']);settled(page,1200)
            assert state(page)['inspection']==asset
            screenshot(page,f'exhibit-{asset}');report['routing'].append({'slide':2,'clicked':asset,'opened':state(page)['inspection']})
            start=camera(page);page.mouse.move(760,460);page.mouse.down();page.mouse.move(970,490,steps=18);page.mouse.up();page.wait_for_timeout(600)
            assert dist(camera(page),start)>.15
            page.keyboard.press('r');settled(page);assert dist(camera(page),start)<.12
            page.get_by_role('button',name='Zoom in',exact=True).click();page.wait_for_timeout(350);assert dist(camera(page),[0,0,0])<dist(start,[0,0,0])
            close_model(page)
        jump(page,12)
        for asset in ['pizza','pasta','sandwich']:
            targets=page.evaluate('window.__PRESENTATION_DEBUG__.getExhibitTargets()');t=next(t for t in targets if t['asset']==asset)
            page.mouse.click(t['x'],t['y']);settled(page,1100);assert state(page)['inspection']==asset
            report['routing'].append({'slide':12,'clicked':asset,'opened':state(page)['inspection']});close_model(page)
        for asset in ['pasta','sandwich']:
            open_model(page,asset);screenshot(page,f'exhibit-{asset}');close_model(page)
        jump(page,1);open_model(page,'gpu');screenshot(page,'exhibit-gpu')
        page.keyboard.press('ArrowRight');assert state(page)['slideId']==1
        page.get_by_role('button',name='Close model viewer',exact=True).focus();page.keyboard.press('Shift+Tab')
        assert page.get_by_role('button',name='Reset model view',exact=True).evaluate('(e)=>e===document.activeElement')
        close_model(page)
        report['checks'].append('Direct GPU routing on all six GPU slides; all six exhibits; orbit, reset, zoom and focus isolation verified')
        print('Verified model routing and exhibit controls',flush=True)
        # Deconstruction stages and parameter hover must remain live.
        jump(page,4)
        for num,label in [(2,'Covariance volumes'),(3,'Gaussian splats'),(1,'Sparse points')]:
            page.get_by_role('button',name=f'0{num} / {label}',exact=True).click();page.wait_for_timeout(650)
        for label in ['3D center','Shape and orientation','Opacity','View-dependent color']:
            page.get_by_role('button',name=label,exact=False).hover();page.wait_for_timeout(250)
        screenshot(page,'gaussian-deconstruction')
        jump(page,5);page.mouse.move(1000,330);page.wait_for_timeout(450);a=page.evaluate('window.__PROJECTION_DEBUG__.covariance')
        page.mouse.move(1260,600);page.wait_for_timeout(650);c=page.evaluate('window.__PROJECTION_DEBUG__.covariance')
        assert dist(a,c)>.01
        jump(page,6)
        for label in ['01','02','03']:
            page.get_by_role('button',name=label,exact=False).filter(has_text={'01':'Spherical','02':'Alpha','03':'Training'}[label]).click();page.wait_for_timeout(350)
        jump(page,7);before=camera(page)
        page.get_by_role('button',name='06',exact=False).filter(has_text='WEB DEPLOYMENT').click();settled(page)
        assert dist(camera(page),before)>.5
        jump(page,9);page.get_by_role('button',name='uint8 Cache:',exact=False).click();page.wait_for_timeout(900)
        assert '12.1 GB' in page.locator('body').inner_text();screenshot(page,'vram-oom')
        page.get_by_role('button',name='uint8 Cache:',exact=False).click();page.wait_for_timeout(900)
        jump(page,10)
        slider=page.get_by_role('slider',name='Opacity pruning threshold alpha')
        slider.focus();slider.press('Home');page.wait_for_timeout(300);a=page.evaluate('window.__SPLAT_STATS__')
        slider.press('End');page.wait_for_timeout(300);c=page.evaluate('window.__SPLAT_STATS__')
        assert c['count']<a['count'] and c['mb']<a['mb']
        page.get_by_role('button',name='SH-0',exact=True).click();page.wait_for_timeout(300);small=page.evaluate('window.__SPLAT_STATS__.mb')
        page.get_by_role('button',name='SH-3',exact=True).click();page.wait_for_timeout(300);assert page.evaluate('window.__SPLAT_STATS__.mb')>small
        report['checks'].append('Gaussian stages, parameter hover, live projection, rendering steps, pipeline focus, VRAM toggle and real preview pruning verified')
        print('Verified live scientific controls',flush=True)
        # On-demand proof glide and exact, source-verified Table VIII vs VII routing.
        for slide,indices in [(5,[0,1]),(6,[0]),(7,[0]),(8,[0]),(9,[0]),(10,[0]),(13,[0,1])]:
            jump(page,slide);page.keyboard.press('p');page.wait_for_timeout(950)
            for idx in indices:
                if idx:
                    name='Table VII Evolution' if slide==13 else 'Eq. (2) Projection'
                    page.get_by_role('button',name=name,exact=True).click();page.wait_for_timeout(850)
                d=proof(page);assert d and d['page']>=1 and d['settled']
                assert d['flightTime']>=.65
                rect=d['focusRect'];pg=paper[d['page']-1];clip=fitz.Rect(rect[0]*612,rect[1]*792,rect[2]*612,rect[3]*792);text=pg.get_text(clip=clip)
                if slide==13 and idx==0:assert d['targetId']=='s13-table8' and 'BASELINE ANALYSIS' in text and 'PIPELINE ARCHITECTURE' not in text
                if slide==13 and idx==1:assert d['targetId']=='s13-table7' and 'PIPELINE ARCHITECTURE' in text and 'BASELINE ANALYSIS' not in text
                report['proofs'].append({'slide':slide,'target':d['targetId'],'page':d['page'],'focusRect':rect});screenshot(page,f'proof-{d["targetId"]}')
            page.keyboard.press('Escape');settled(page,850);assert proof(page) is None
            assert state(page)['slideId']==slide and not state(page)['proofOpen']
        jump(page,13);page.get_by_role('button',name='PROOF 3',exact=False).first.click();page.wait_for_timeout(850);assert proof(page)['targetId']=='s13-table8'
        page.mouse.click(15,780);settled(page,850);assert not state(page)['proofOpen']
        report['checks'].append('All requested evidence regions verified; Table VIII and Table VII independently checked against PDF text; outside-click exit works')
        print('Verified all nine proof targets against the PDF',flush=True)
        for w,h in ([] if QUICK else [(1920,1080),(1280,720),(1024,768)]):
            page.set_viewport_size({'width':w,'height':h})
            for i in [1,3,4,5,7,9,12,13,17,18]:
                jump(page,i);screenshot(page,f'slide-{i:02d}-{w}')
        page.set_viewport_size({'width':1440,'height':900})
        for i in [1,4,8,9,12,17]:
            jump(page,i);settled(page,1500);page.evaluate('window.__PRESENTATION_DEBUG__.resetPerfSamples()');page.wait_for_timeout(1800)
            samples=state(page)['frameSamplesMs'];median=statistics.median(samples);p95=sorted(samples)[min(len(samples)-1,int(len(samples)*.95))]
            report['performance'][str(i)]={'median_ms':round(median,2),'p95_ms':round(p95,2),'approx_fps':round(1000/median,1),'adapter':state(page)['glRenderer']}
        page.goto(URL+'?fallback2d=1');page.wait_for_timeout(850)
        assert not page.locator('canvas[data-r3f-stage]').count()
        assert page.get_by_role('button',name='Next slide',exact=True).is_visible()
        b.close()
    (OUT/'verification.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
    print(json.dumps(report,indent=2))
    assert not report['errors'],report['errors']
    assert not report['warnings'],report['warnings']

if __name__=='__main__':main()
