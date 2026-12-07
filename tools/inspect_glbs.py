"""Render visual inspection sheets of all 18 generated GLBs in Chromium Three.js."""
from __future__ import annotations

import http.server
import json
import os
import socketserver
import sys
import threading
from typing import List, Tuple

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def log_message(self, format, *args):
        pass


ALL_MODELS: List[Tuple[str, str]] = [
    ('public/assets/models/dish_pizza.glb', 'iso'),
    ('public/assets/models/dish_pasta.glb', 'iso'),
    ('public/assets/models/dish_sandwich.glb', 'iso'),
    ('public/assets/models/rtx_gpu.glb', 'iso'),
    ('public/assets/models/webar_smartphone.glb', 'front'),
    ('public/assets/models/printed_menu.glb', 'front'),
    ('public/assets/models/camera_mini.glb', 'iso'),
    ('public/assets/models/turntable_studio_rig.glb', 'iso'),
    ('public/assets/models/boxing_ring.glb', 'iso'),
    ('public/assets/models/balance_scale.glb', 'front'),
    ('public/assets/models/pointer_hand.glb', 'iso'),
    ('public/assets/models/pointer_hand.glb', 'front'),
    ('public/assets/models/paper_page_1.glb', 'front'),
    ('public/assets/models/paper_page_2.glb', 'front'),
    ('public/assets/models/paper_page_3.glb', 'front'),
    ('public/assets/models/paper_page_4.glb', 'front'),
    ('public/assets/models/paper_page_5.glb', 'front'),
    ('public/assets/models/paper_page_6.glb', 'front'),
    ('public/assets/models/research_paper_stack.glb', 'iso'),
]


def build_contact_sheet(paths: List[Tuple[str, str]], out_path: str, cols: int = 3) -> None:
    cw, ch = 560, 420
    rows = (len(paths) + cols - 1) // cols
    sheet = Image.new('RGB', (cw * cols, ch * rows), (15, 23, 42))
    draw = ImageDraw.Draw(sheet)
    for idx, (label, img_path) in enumerate(paths):
        r, c = divmod(idx, cols)
        im = Image.open(img_path).resize((cw, ch), Image.LANCZOS)
        sheet.paste(im, (c * cw, r * ch))
        draw.rectangle((c * cw + 6, r * ch + 6, c * cw + 260, r * ch + 28), fill=(10, 15, 28))
        draw.text((c * cw + 12, r * ch + 10), label, fill=(241, 245, 249))
    sheet.save(out_path, quality=92)


def main():
    custom = sys.argv[1:]
    if custom:
        targets = [
            (t, 'front' if ('printed_menu' in t or 'paper_page' in t or 'webar_smartphone' in t) else 'iso')
            for t in custom
        ]
    else:
        targets = ALL_MODELS

    out_dir = os.path.join(ROOT, 'artifacts', 'asset_inspect')
    os.makedirs(out_dir, exist_ok=True)

    with socketserver.TCPServer(('127.0.0.1', 0), QuietHandler) as httpd:
        port = httpd.server_address[1]
        t = threading.Thread(target=httpd.serve_forever, daemon=True)
        t.start()

        rendered: List[Tuple[str, str]] = []
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                args=[
                    '--enable-webgl',
                    '--use-gl=angle',
                    '--use-angle=swiftshader',
                    '--enable-unsafe-swiftshader',
                ],
            )
            page = browser.new_page(viewport={'width': 800, 'height': 600})
            console_errors: List[str] = []
            page.on('console', lambda m: console_errors.append(m.text) if m.type == 'error' else None)
            page.on('pageerror', lambda e: console_errors.append(str(e)))

            for rel_path, angle in targets:
                norm_path = '/' + rel_path.replace('\\', '/').lstrip('/')
                base = os.path.splitext(os.path.basename(rel_path))[0]
                url = f'http://127.0.0.1:{port}/tools/inspect_viewer.html?model={norm_path}&angle={angle}'
                page.goto(url)
                page.wait_for_function('() => window.__READY === true', timeout=25000)
                err = page.evaluate('() => window.__ERROR || null')
                meta = page.evaluate('() => window.__MODEL_META || null')
                out_png = os.path.join(out_dir, f'{base}_{angle}.png')
                page.screenshot(path=out_png)
                label = f'{base} ({angle})'
                rendered.append((label, out_png))
                print(label, 'err=', err, 'meta=', json.dumps(meta))
            if console_errors:
                print('CONSOLE_ERRORS:', console_errors)
            browser.close()
        httpd.shutdown()

    # Save 3 compact high-res contact sheets for rapid full visual audit
    if not custom:
        build_contact_sheet(rendered[0:9], os.path.join(out_dir, 'sheet_dishes_hardware.jpg'), cols=3)
        build_contact_sheet(rendered[9:13], os.path.join(out_dir, 'sheet_props_scale_hand.jpg'), cols=2)
        build_contact_sheet(rendered[13:], os.path.join(out_dir, 'sheet_paper_pages.jpg'), cols=3)
        print('Saved contact sheets in artifacts/asset_inspect/')


if __name__ == '__main__':
    main()
