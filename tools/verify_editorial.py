"""Local-only production checks for the editorial presentation.

Runs against a fixed loopback URL in an isolated test browser, never the user's
browser session and never an external asset-download page.
"""
from pathlib import Path
import json, math, re, statistics, subprocess
import fitz
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parent.parent
OUT=ROOT/'artifacts/editorial'
TITLE='Towards Resource-Aware 3D Gaussian Splatting for Photorealistic Food Menu Rendering on Mobile WebAR'
BAD=[r'RESEARCH-AWARE',r'exprience',r'convicing',r'\bAAR\b',r'\.ksplat',r'React \+ Three\.js',r'\bCOLMAP\b',r'19\.2M',r'5\.5 MB',r'factor-of-ten',r'SYSTEM SYSTEMATIC',r'\b4 it/s\b',r'Verify the actual',r'not fully documented',r'\\sigma\(\\alpha']

def static_checks():
    source='\n'.join(p.read_text(encoding='utf-8') for p in (ROOT/'src').rglob('*') if p.suffix in ['.ts','.tsx'])
    for bad in BAD:assert not re.search(bad,source,re.I),bad
    # Protect the actual per-dish measurements while allowing requested editorial changes.
    code="""const fs=require('fs'),ts=require('typescript'),vm=require('vm');
const baseline=JSON.parse(fs.readFileSync('artifacts/studio/scientific-content-baseline.json','utf8')).data_text;
function load(s){const exports={};vm.runInNewContext(ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports});return exports;}
const before=load(baseline),after=load(fs.readFileSync('src/data/slides.ts','utf8'));
for(const key of ['GLOMAP_TABLE','EXP1_TABLE','PRODUCTION_TABLE','SH_TABLE'])if(JSON.stringify(before[key])!==JSON.stringify(after[key]))throw Error(key+' changed');
fs.writeFileSync('artifacts/editorial/content-data.json',JSON.stringify(after,null,2));console.log('Measured tables preserved');"""
    result=subprocess.run(['node','-e',code],cwd=ROOT,capture_output=True,text=True);assert result.returncode==0,result.stderr
    data=json.loads((OUT/'content-data.json').read_text());assert data['BASELINE_TABLE'][-1]['psnr']=='31.4–34.3 dB'
    assert len(data['SLIDES'])==18
    pdf=fitz.open(ROOT/'Towards_Resource_Aware_3D_Gaussian_Splatting_for_Photorealistic.pdf');assert TITLE in ' '.join(pdf[0].get_text().split())
    return data

def verify_live_controls(page, jump):
    jump(4)
    for label in ['02 / Covariance volumes','03 / Gaussian splats','01 / Sparse points']:
        page.get_by_role('button',name=label,exact=True).click()
    for label in ['3D center','Shape and orientation','Opacity','View-dependent color']:
        page.get_by_role('button',name=label,exact=False).hover()
    jump(5)
    page.mouse.move(1000,330)
    page.wait_for_timeout(400)
    before=page.evaluate('window.__PROJECTION_DEBUG__.covariance')
    page.mouse.move(1250,610)
    page.wait_for_timeout(600)
    after=page.evaluate('window.__PROJECTION_DEBUG__.covariance')
    assert math.dist(before,after)>.01
    jump(6)
    for label in ['Spherical harmonics','Alpha compositing','Training objective']:
        page.get_by_role('button',name=re.compile(label,re.I)).click()
    jump(7)
    camera=lambda:page.evaluate('window.__PRESENTATION_DEBUG__.cameraPos')
    start=camera()
    page.get_by_role('button',name='06',exact=False).filter(has_text='WEB DEPLOYMENT').click()
    page.wait_for_timeout(1100)
    assert math.dist(start,camera())>.5
    jump(9)
    cache=page.get_by_role('button',name='uint8 Cache:',exact=False)
    cache.click()
    assert 'OFF' in cache.inner_text().upper()
    cache.click()
    assert 'ON' in cache.inner_text().upper()
    jump(10)
    slider=page.get_by_role('slider',name='Opacity pruning threshold alpha')
    slider.focus()
    stats=lambda:page.evaluate('window.__SPLAT_STATS__')
    slider.press('Home')
    page.wait_for_timeout(350)
    full=stats()
    slider.press('End')
    page.wait_for_timeout(350)
    pruned=stats()
    assert pruned['count']<full['count'] and pruned['mb']<full['mb']
    page.get_by_role('button',name='SH-0',exact=True).click()
    page.wait_for_timeout(350)
    sh0=stats()['mb']
    page.get_by_role('button',name='SH-3',exact=True).click()
    page.wait_for_timeout(350)
    assert stats()['mb']>sh0
    jump(13)
    page.keyboard.press('p')
    page.wait_for_timeout(1000)
    with fitz.open(ROOT/'Towards_Resource_Aware_3D_Gaussian_Splatting_for_Photorealistic.pdf') as pdf:
        for number,expected,other in [('VIII','BASELINE ANALYSIS','PIPELINE ARCHITECTURE'),('VII','PIPELINE ARCHITECTURE','BASELINE ANALYSIS')]:
            if number=='VII':
                page.get_by_role('button',name='Table VII Evolution',exact=True).click()
                page.wait_for_timeout(850)
            proof=page.evaluate('window.__PAPER_PROOF_DEBUG__')
            sheet=pdf[proof['page']-1]
            x,y,X,Y=proof['focusRect']
            w,h=sheet.rect.width,sheet.rect.height
            excerpt=sheet.get_text(clip=fitz.Rect(x*w,y*h,X*w,Y*h))
            assert expected in excerpt and other not in excerpt
    page.keyboard.press('Escape')
    return {'pruning_full_count':full['count'],'pruning_threshold_count':pruned['count'],
            'projection_responds':True,'table_viii_and_vii_pdf_crops_verified':True}

def main():
    OUT.mkdir(exist_ok=True);data=static_checks()
    result={'errors':[],'warnings':[],'slides':[],'proofs':[],'routes':[],'performance':{},'protected_measurements_unchanged':True,'forbidden_strings':0}
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=['--enable-gpu','--use-angle=d3d11','--enable-webgl'])
        page=browser.new_page(viewport={'width':1440,'height':900},device_scale_factor=1)
        page.route('**/*',lambda route:route.continue_() if route.request.url.startswith(('http://127.0.0.1:5174/','data:','blob:')) else route.abort())
        page.on('pageerror',lambda e:result['errors'].append(str(e)))
        page.on('console',lambda m:result['errors'].append(m.text) if m.type=='error' else result['warnings'].append(m.text) if m.type=='warning' else None)
        page.on('response',lambda r:result['errors'].append(f'HTTP {r.status}: {r.url}') if r.status>=400 else None)
        page.goto('http://127.0.0.1:5174/');page.wait_for_timeout(4500);assert page.title()==TITLE
        def state():return page.evaluate('window.__PRESENTATION_DEBUG__')
        def jump(i,wait=1700):
            page.get_by_role('button',name=f'Go to slide {i}:').click();page.wait_for_timeout(wait);assert state()['slideId']==i
        def capture(name):page.screenshot(path=str(OUT/f'{name}.png'))
        for i in range(1,19):
            jump(i,3500 if i in [1,2,3,11,12,13,16,17,18] else 1600)
            text=' '.join(page.locator('body').inner_text().split())
            for bad in BAD:assert not re.search(bad,text,re.I),(i,bad)
            assert state()['renderer']=='webgl'
            heading=page.get_by_role('heading',level=1).first
            if heading.count():
                box=heading.bounding_box();assert box and box['y']>=0 and box['y']+box['height']<800,(i,box)
            if i==5:assert '2. 2D PROJECTION' in text
            if i==7:
                for term in ['GLOMAP (Global SfM)','Compressed PLY (SH-2)','PlayCanvas WebXR / SuperSplat']:assert term in text,term
            if i==8:assert 'reproj. error (px)' in text.lower()
            if i==11:assert '(non-linear scale)' in text
            if i==13:
                paper=page.evaluate('window.__PRESENTATION_DEBUG__.getPaperBounds()');assert paper and paper['textureWidth']==2048,paper
                assert paper['y']>box['y']+box['height']+20,(box,paper)
                result['paper_bounds']=paper
            if i==16:
                for term in ['Validated Scope','Current Limitations','Future Directions']:assert term in text
            if i==17:assert 'REPRODUCIBILITY VS. GENERALIZABILITY' in text and 'Pipeline Perturbation' in text
            if i==18:
                for term in ['5.5 GB','< 6 min','57.2–76.3 MB','31.4–34.3 dB','0.924–0.961','github.com/KaidAkram/WebAR-Menu-Pipeline']:assert term in text,term
            result['slides'].append(i);capture(f'slide-{i:02d}-1440');print('Slide',i,'verified',flush=True)
        jump(12)
        for asset in ['pasta','pizza','sandwich']:
            targets=page.evaluate('window.__PRESENTATION_DEBUG__.getExhibitTargets()');target=next(t for t in targets if t['asset']==asset)
            page.mouse.click(target['x'],target['y']);page.wait_for_timeout(1400);assert state()['inspection']==asset
            capture('exhibit-'+asset);result['routes'].append(asset);page.keyboard.press('Escape');page.wait_for_timeout(1000)
        hardware_routes = [(i, 'gpu') for i in [1,3,7,9,14,18]] + [(2,'menu'),(2,'phone'),(2,'pizza')]
        for i,asset in hardware_routes:
            jump(i)
            targets=page.evaluate('window.__PRESENTATION_DEBUG__.getExhibitTargets()')
            t=next(t for t in targets if t['asset']==asset)
            page.mouse.click(t['x'],t['y'])
            page.wait_for_timeout(1100)
            assert state()['inspection']==asset,(i,asset,state()['inspection'])
            result['routes'].append(f'{asset}-{i}')
            page.keyboard.press('Escape')
            page.wait_for_timeout(850)
        for i in [5,6,7,8,9,10,13]:
            jump(i);page.keyboard.press('p');page.wait_for_function('window.__PAPER_PROOF_DEBUG__?.settled',timeout=7000);d=page.evaluate('window.__PAPER_PROOF_DEBUG__');assert d and d['settled'];result['proofs'].append(d['targetId']);capture('proof-'+d['targetId'])
            if i in (5,13):
                if i==13:assert d['targetId']=='s13-table8'
                label,target=('Table VII Evolution','s13-table7') if i==13 else ('Eq. (2) Projection','s5-eq2')
                page.get_by_role('button',name=label,exact=True).click()
                page.wait_for_timeout(850)
                assert page.evaluate('window.__PAPER_PROOF_DEBUG__.targetId')==target
                result['proofs'].append(target)
                capture('proof-'+target)
            page.keyboard.press('Escape');page.wait_for_timeout(850)
        for w,h in [(1280,720),(1024,768)]:
            page.set_viewport_size({'width':w,'height':h})
            for i in [1,3,11,12,13,16,17,18]:
                jump(i,1800);capture(f'slide-{i:02d}-{w}')
                if i==13:
                    b=page.get_by_role('heading',level=1).first.bounding_box();q=page.evaluate('window.__PRESENTATION_DEBUG__.getPaperBounds()');assert q['y']>b['y']+b['height']+16
        page.set_viewport_size({'width':1440,'height':900})
        for i in [1,2,11,12,13]:
            jump(i,1600);page.evaluate('window.__PRESENTATION_DEBUG__.resetPerfSamples()');page.wait_for_timeout(1800);a=state()['frameSamplesMs'];result['performance'][str(i)]={'median_ms':round(statistics.median(a),2),'p95_ms':round(sorted(a)[int(len(a)*.95)],2),'adapter':state()['glRenderer']}
        result['live_controls']=verify_live_controls(page,jump)
        browser.close()
    (OUT/'verification.json').write_text(json.dumps(result,indent=2),encoding='utf-8');print(json.dumps(result,indent=2));assert not result['errors'] and not result['warnings']

if __name__=='__main__':main()
