"""Real browser choreography, routing, identity, layout and frame-time checks."""
import json,re,statistics,time
from pathlib import Path
from playwright.sync_api import sync_playwright
OUT=Path('artifacts/carousel');OUT.mkdir(exist_ok=True)
URL='http://127.0.0.1:5174/presentation_research_paper/'
def stats(samples):
 samples=sorted(samples)
 return {'frames':len(samples),'median':round(statistics.median(samples),2),'p95':round(samples[int(len(samples)*.95)],2),'max':round(max(samples),2),'over33ms':sum(x>33.4 for x in samples)}
def main():
 result={'errors':[],'warnings':[],'stages':[],'entrance':[],'roll':[],'frames':{}}
 with sync_playwright() as p:
  browser=p.chromium.launch(headless=True,args=['--enable-gpu','--use-angle=d3d11','--enable-webgl'])
  page=browser.new_page(viewport={'width':1440,'height':900},device_scale_factor=1.5)
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('http://127.0.0.1:5174/','data:','blob:')) else r.abort())
  page.on('pageerror',lambda e:result['errors'].append(str(e)))
  page.on('console',lambda m:result['warnings'].append(m.text) if m.type in ['warning','error'] else None)
  page.add_init_script('window.__FRAMES__=[];let last=performance.now();function tick(t){window.__FRAMES__.push(t-last);last=t;requestAnimationFrame(tick)}requestAnimationFrame(tick);')
  page.goto(URL,wait_until='domcontentloaded')
  page.wait_for_function('window.__PRESENTATION_DEBUG__?.slideId===1',timeout=30000)
  def jump(n):page.get_by_role('button',name=f'Go to slide {n}:').click();page.wait_for_timeout(700)
  def state():return page.evaluate('window.__PIPELINE_DEBUG__')
  def shot(name):page.screenshot(path=str(OUT/(name+'.png')))
  jump(6)
  page.wait_for_function('window.__STAGE_CACHE__?.ready.includes(7)',timeout=60000)
  page.wait_for_timeout(600);shot('slide6-before')
  page.keyboard.press('ArrowRight')
  for delay in [140,380,450,630]:
   page.wait_for_timeout(delay);result['entrance'].append(state());shot('entrance-'+str(len(result['entrance'])))
  assert page.evaluate('window.__PRESENTATION_DEBUG__.slideId')==7
  page.wait_for_function('window.__PIPELINE_DEBUG__?.phase==="rest"')
  for stage in range(6):
   if stage:page.keyboard.press('ArrowRight')
   page.wait_for_timeout(700)
   assert state()['stage']==stage,state()
   shot('stage-'+str(stage+1));result['stages'].append(state());print('Stage',stage+1,flush=True)
   page.evaluate('window.__FRAMES__=[]');page.wait_for_timeout(700)
   result['frames'][stage]=stats(page.evaluate('window.__FRAMES__'))
   assert page.get_by_text(re.compile('Streaming 3D assets')).count()==0
  acquisition=state()['acquisitionUUID']
  page.keyboard.press('Space')
  for _ in range(16):
   page.wait_for_timeout(60);result['roll'].append(state())
  page.wait_for_function('window.__PRESENTATION_DEBUG__.slideId===8',timeout=5000)
  page.wait_for_timeout(500);shot('slide8-landed')
  result['landed']=state();assert state()['acquisitionUUID']==acquisition
  item=state()['objects'][0];assert abs(item['position'][0]+2.15)<.04,item
  assert abs(item['scale']-.84/.78)<.04,item
  assert all(x['opacity']<.01 for x in state()['objects'][1:])
  print('Shared rig landed',flush=True)
  page.keyboard.press('ArrowLeft');page.wait_for_timeout(600)
  assert state()['view']==7 and state()['stage']==5
  for _ in range(5):page.keyboard.press('ArrowLeft');page.wait_for_timeout(80)
  page.wait_for_timeout(400);assert state()['stage']==0
  page.keyboard.press('ArrowLeft');page.wait_for_timeout(500)
  assert page.evaluate('window.__PRESENTATION_DEBUG__.slideId')==6
  # Interrupt the entrance; stage selection must never wait on choreography.
  page.keyboard.press('ArrowRight');page.wait_for_timeout(80);page.keyboard.press('ArrowRight');page.wait_for_timeout(500)
  assert state()['stage']==1 and state()['phase']=='rest'
  # Click the immediate neighboring 3D object, not a 2D stage card.
  target=next(x for x in page.evaluate('window.__PIPELINE_DEBUG__.getTargets()') if x['index']==2)
  page.mouse.click(target['x'],target['y']);page.wait_for_timeout(600)
  assert state()['stage']==2,state()
  page.keyboard.press('ArrowRight');page.wait_for_timeout(600)
  gpu=next(x for x in page.evaluate('window.__PRESENTATION_DEBUG__.getExhibitTargets()') if x['asset']=='gpu')
  page.mouse.click(gpu['x'],gpu['y']);page.wait_for_timeout(700)
  assert page.evaluate('window.__PRESENTATION_DEBUG__.inspection')=='gpu'
  page.keyboard.press('Escape');page.wait_for_timeout(600)
  gpu=next(x for x in page.evaluate('window.__PRESENTATION_DEBUG__.getExhibitTargets()') if x['asset']=='gpu')
  page.mouse.click(gpu['x'],gpu['y']);page.wait_for_timeout(500)
  assert page.evaluate('window.__PRESENTATION_DEBUG__.inspection')=='gpu'
  page.keyboard.press('Escape');page.wait_for_timeout(450)
  page.get_by_role('button',name=re.compile('Select pipeline stage 6:')).click();page.wait_for_timeout(450)
  page.keyboard.press('Space');page.wait_for_timeout(80);page.keyboard.press('Space');page.wait_for_timeout(300)
  assert page.evaluate('window.__PRESENTATION_DEBUG__.slideId')==8
  jump(7);page.wait_for_timeout(1700)
  page.get_by_role('button',name=re.compile('FIG.*1')).click()
  page.wait_for_function('window.__PAPER_PROOF_DEBUG__?.settled',timeout=15000)
  result['proof']=page.evaluate('window.__PAPER_PROOF_DEBUG__');shot('proof-figure1')
  page.keyboard.press('Escape');page.wait_for_timeout(500)
  page.get_by_role('button',name='SEC. IV-B/C FILTERS').click()
  page.wait_for_function('window.__PAPER_PROOF_DEBUG__?.settled',timeout=15000)
  result['filters']=page.evaluate('window.__PAPER_PROOF_DEBUG__')
  page.keyboard.press('Escape');page.wait_for_timeout(500)
  for width,height in [(1280,720),(1024,768)]:
   page.set_viewport_size({'width':width,'height':height})
   for stage in [0,5]:
    page.get_by_role('button',name=re.compile(f'Select pipeline stage {stage+1}:')).click();page.wait_for_timeout(700);shot(f'stage-{stage+1}-{width}')
   jump(8);shot('capture-'+str(width));jump(7);page.wait_for_timeout(500)
  result['canvas_count']=page.locator('canvas[data-r3f-stage]').count()
  assert result['canvas_count']==1
  browser.close()
 (OUT/'verification.json').write_text(json.dumps(result,indent=2),encoding='utf8')
 assert not result['errors'] and not result['warnings'],result
 print('PASS',flush=True)
if __name__=='__main__':main()
