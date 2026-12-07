"""Focused browser checks for model inspection and responsive exhibit composition."""
import json
import math
import statistics
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'artifacts' / 'realism'
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:5174/'


def debug(page):
    return page.evaluate('window.__PRESENTATION_DEBUG__')


def distance(a, b):
    return math.sqrt(sum((x-y)**2 for x, y in zip(a, b)))


def jump(page, slide):
    page.get_by_role('button', name=f'Go to slide {slide}:').click()
    page.wait_for_timeout(1400)
    assert debug(page)['slideId'] == slide


def inspect(page, asset):
    page.get_by_role('button', name='Inspect models', exact=True).click()
    page.get_by_role('button', name=f'Inspect {asset} model', exact=True).click()
    page.wait_for_timeout(1600)
    assert debug(page)['inspection'] == asset


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    report = {'url': URL, 'errors': [], 'slides': [], 'checks': []}
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--enable-webgl'])
        page = browser.new_page(viewport={'width': 1440, 'height': 900})
        page.on('pageerror', lambda e: report['errors'].append(str(e)))
        page.on('console', lambda m: report['errors'].append(m.text) if m.type == 'error' else None)
        page.on('response', lambda r: report['errors'].append(f'HTTP {r.status}: {r.url}') if r.status >= 400 else None)
        page.goto(URL)
        page.wait_for_function('window.__PRESENTATION_DEBUG__?.renderer === "webgl"')
        page.wait_for_timeout(3500)
        page.screenshot(path=str(OUT / 'title-1440.png'))
        # The object itself is an entry point; a drag must remain a gesture.
        page.mouse.click(260, 435)
        page.wait_for_timeout(1500)
        assert debug(page)['inspection'] == 'gpu', 'Direct model selection did not open GPU'
        report['checks'].append('Direct model click opens inspection')
        start = debug(page)['cameraPos']
        page.get_by_role('button', name='Zoom in', exact=True).click()
        page.wait_for_timeout(400)
        zoomed = debug(page)['cameraPos']
        assert distance(zoomed, [0, 0, 0]) < distance(start, [0, 0, 0]) - 0.3
        page.get_by_role('button', name='Zoom out', exact=True).click()
        page.wait_for_timeout(400)
        assert distance(debug(page)['cameraPos'], [0, 0, 0]) > distance(zoomed, [0, 0, 0]) + 0.3
        report['checks'].append('Zoom controls change camera distance in both directions')
        page.mouse.move(780, 460); page.mouse.down(); page.mouse.move(1060, 510, steps=25); page.mouse.up()
        page.wait_for_timeout(800)
        assert distance(debug(page)['cameraPos'], start) > 0.5
        page.keyboard.press('r'); page.wait_for_timeout(1400)
        assert distance(debug(page)['cameraPos'], start) < 0.08
        report['checks'].append('Orbit works and R restores the composed model view')
        page.screenshot(path=str(OUT / 'gpu-viewer.png'))
        page.get_by_role('button', name='Close model viewer', exact=True).focus()
        page.keyboard.press('Shift+Tab')
        assert page.get_by_role('button', name='Reset model view', exact=True).evaluate('(el) => el === document.activeElement')
        page.keyboard.press('ArrowRight'); page.wait_for_timeout(100)
        assert debug(page)['slideId'] == 1, 'Viewer arrow key leaked to presentation'
        page.keyboard.press('Escape'); page.wait_for_timeout(1400)
        assert debug(page)['inspection'] is None and debug(page)['slideId'] == 1
        report['checks'].append('Focus stays in viewer, slide shortcuts are isolated, Escape restores slide')
        page.mouse.move(760, 500); page.mouse.down(); page.mouse.move(1140, 610, steps=25); page.mouse.up()
        page.wait_for_timeout(600)
        assert debug(page)['inspection'] is None, 'Dragging accidentally selected an object'
        page.keyboard.press('r'); page.wait_for_timeout(1000)
        report['checks'].append('Stage drag does not open the viewer')
        for slide in range(1, 19):
            jump(page, slide)
            d = debug(page)
            assert d['renderer'] == 'webgl'
            report['slides'].append({'slide': slide, 'drawCalls': d['drawCalls'], 'triangles': d['triangles']})
            if slide in [1, 2, 3, 4, 7, 10, 12, 18]:
                page.screenshot(path=str(OUT / f'slide-{slide:02d}-1440.png'))
        jump(page, 2)
        for asset in ['pizza', 'phone', 'menu']:
            inspect(page, asset)
            page.screenshot(path=str(OUT / f'{asset}-viewer.png'))
            page.keyboard.press('Escape'); page.wait_for_timeout(1100)
        jump(page, 12)
        for asset in ['pasta', 'sandwich']:
            inspect(page, asset)
            page.screenshot(path=str(OUT / f'{asset}-viewer.png'))
            page.keyboard.press('Escape'); page.wait_for_timeout(1000)
        report['checks'].append('All six model types open and close successfully')
        for width, height in [(1920, 1080), (1280, 720), (1024, 768)]:
            page.set_viewport_size({'width': width, 'height': height})
            for slide in [1, 2, 7, 12, 18]:
                jump(page, slide)
                page.screenshot(path=str(OUT / f'slide-{slide:02d}-{width}.png'))
        report['checks'].append('Exhibits captured at 1920×1080, 1440×900, 1280×720 and 1024×768')
        jump(page, 1)
        page.set_viewport_size({'width': 390, 'height': 844})
        inspect(page, 'gpu')
        page.screenshot(path=str(OUT / 'gpu-viewer-mobile.png'))
        page.keyboard.press('Escape')
        page.set_viewport_size({'width': 1440, 'height': 900})
        page.goto(URL + '?fallback2d=1')
        page.wait_for_timeout(1200)
        assert page.locator('canvas[data-r3f-stage]').count() == 0
        assert page.get_by_role('button', name='Next slide', exact=True).is_visible()
        report['checks'].append('WebGL-disabled presentation fallback remains available')
        browser.close()
    (OUT / 'verification.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
    print(json.dumps(report, indent=2))
    assert not report['errors'], report['errors']


if __name__ == '__main__':
    main()
