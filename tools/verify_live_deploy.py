"""Playwright verification for subpath production preview and live GitHub Pages URL."""

from __future__ import annotations

import json
import sys
import time
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

from playwright.sync_api import ConsoleMessage, Page, sync_playwright

EXPECTED_TITLE = (
    "Towards Resource-Aware 3D Gaussian Splatting for Photorealistic Food Menu Rendering on Mobile WebAR"
)
REP_SLIDES = [1, 5, 6, 9, 11, 12, 13, 15, 17, 18]


def wait_streaming(page: Page, settle_ms: int = 1200) -> None:
    deadline = time.time() + 45.0
    while time.time() < deadline:
        if page.locator("text=Streaming 3D assets").count() == 0:
            break
        page.wait_for_timeout(200)
    try:
        page.evaluate("() => document.fonts.ready")
    except Exception:
        pass
    page.wait_for_timeout(settle_ms)


def jump_slide(page: Page, slide_id: int) -> None:
    page.get_by_role("button", name=f"Go to slide {slide_id}:").first.click()
    page.wait_for_timeout(120)


def launch_webgl(p: Any):
    for label, args in [
        ("angle-d3d11", ["--enable-webgl", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=d3d11"]),
        ("angle-swiftshader", ["--enable-webgl", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]),
    ]:
        try:
            browser = p.chromium.launch(headless=True, args=args)
            probe = browser.new_page()
            ok = probe.evaluate(
                "() => { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }"
            )
            probe.close()
            if ok:
                return browser, label
            browser.close()
        except Exception:
            continue
    raise RuntimeError("No Chromium WebGL backend available.")


def verify_url(target_url: str, out_dir: Path, report_file: Path) -> int:
    out_dir.mkdir(parents=True, exist_ok=True)
    console_errors: list[str] = []
    page_errors: list[str] = []
    failed_requests: list[str] = []
    bad_responses: list[str] = []
    mime_errors: list[str] = []
    asset_urls: dict[str, int] = {}

    parsed_base = urlparse(target_url)
    expected_prefix = parsed_base.path.rstrip("/") + "/"

    with sync_playwright() as p:
        browser, backend = launch_webgl(p)
        ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
        page = ctx.new_page()

        def on_console(msg: ConsoleMessage) -> None:
            if msg.type == "error":
                console_errors.append(msg.text)

        def on_response(resp: Any) -> None:
            url = resp.url
            status = resp.status
            ctype = (resp.headers.get("content-type") or "").lower()
            p_url = urlparse(url)
            if p_url.hostname == parsed_base.hostname:
                asset_urls[p_url.path] = status
                if status >= 400:
                    bad_responses.append(f"{status} {url}")
                if url.endswith(".js") and "javascript" not in ctype:
                    mime_errors.append(f"JS MIME '{ctype}' for {url}")
                elif url.endswith(".css") and "text/css" not in ctype:
                    mime_errors.append(f"CSS MIME '{ctype}' for {url}")
                elif url.endswith(".wasm") and "wasm" not in ctype:
                    mime_errors.append(f"WASM MIME '{ctype}' for {url}")

        page.on("console", on_console)
        page.on("pageerror", lambda e: page_errors.append(str(e)))
        page.on("requestfailed", lambda req: failed_requests.append(f"{req.url}: {req.failure}"))
        page.on("response", on_response)

        page.goto(target_url, wait_until="domcontentloaded", timeout=30000)
        page.wait_for_selector('canvas[data-r3f-stage="true"]', timeout=20000)
        wait_streaming(page, settle_ms=1600)

        actual_title = page.title()
        assert actual_title == EXPECTED_TITLE, f"Title mismatch: {actual_title}"

        dbg0 = page.evaluate("() => window.__PRESENTATION_DEBUG__ || null")
        assert dbg0 and dbg0.get("renderer") == "webgl", f"WebGL inactive: {dbg0}"

        theme_bg = page.evaluate("() => getComputedStyle(document.body).backgroundColor")

        # 1. Reach all 18 slides & capture representative slides
        reachable_slides: list[int] = []
        rep_shots: dict[int, str] = {}
        for s_id in range(1, 19):
            jump_slide(page, s_id)
            wait_ms = 1400 if s_id in REP_SLIDES else 450
            wait_streaming(page, settle_ms=wait_ms)
            dbg = page.evaluate("() => window.__PRESENTATION_DEBUG__ || {}")
            if dbg.get("slideId") == s_id:
                reachable_slides.append(s_id)
            if s_id == 10:
                shot10 = out_dir / "slide_10.png"
                page.screenshot(path=str(shot10), timeout=60000)
                rep_shots[10] = str(shot10)
            if s_id in REP_SLIDES:
                shot = out_dir / f"slide_{s_id:02d}.png"
                page.screenshot(path=str(shot), timeout=60000)
                rep_shots[s_id] = str(shot)
            print(f"[verify] Slide {s_id:02d}/18 ok (loaded={len(asset_urls)})", flush=True)

        # Verify Slide 10 Stage 2 card does not horizontally overflow its container
        jump_slide(page, 10)
        wait_streaming(page, settle_ms=600)
        s10_no_overflow = page.evaluate("""() => {
            const box = [...document.querySelectorAll('span')].find(el => el.textContent?.includes('STAGE 2'))?.closest('.rounded-2xl');
            if (!box) return false;
            const r = box.getBoundingClientRect();
            const katex = box.querySelector('.katex');
            if (!katex) return false;
            const kr = katex.getBoundingClientRect();
            return kr.right <= r.right + 1 && kr.left >= r.left - 1;
        }""")

        # Verify Slide 17 interactive Paper Title & Authors inspect toggle + Escape
        jump_slide(page, 17)
        wait_streaming(page, settle_ms=700)
        page.get_by_role("button", name="Click paper to inspect title & authors").click()
        page.wait_for_timeout(700)
        s17_zoomed = page.evaluate("() => !!window.__PAPER_INSPECT_DEBUG__?.zoomed")
        page.keyboard.press("Escape")
        page.wait_for_timeout(500)
        s17_restored = page.evaluate("() => !window.__PAPER_INSPECT_DEBUG__?.zoomed")

        # Check attribution file resolves under subpath
        attr_url = f"{parsed_base.scheme}://{parsed_base.netloc}{expected_prefix}models/ATTRIBUTION.md"
        attr_status = page.request.get(attr_url, timeout=30000).status

        # 2. Test clickable GPU exhibit on Slide 1 (click canvas hit target + fallback menu check)
        jump_slide(page, 1)
        wait_streaming(page, settle_ms=1100)
        gpu_target = page.evaluate(
            "() => (window.__PRESENTATION_DEBUG__?.getExhibitTargets?.() || []).find(t => t.asset === 'gpu') || null"
        )
        assert gpu_target, "GPU exhibit hit target missing on Slide 1"
        page.mouse.click(gpu_target["x"], gpu_target["y"])
        page.wait_for_timeout(600)
        gpu_direct_click = page.locator("[aria-label*='Consumer GPU model viewer']").count() > 0
        if not gpu_direct_click:
            page.get_by_role("button", name="Inspect models").click()
            page.get_by_role("button", name="Inspect gpu model").click()
            page.wait_for_timeout(500)
        gpu_opened = page.locator("[aria-label*='Consumer GPU model viewer']").count() > 0
        page.screenshot(path=str(out_dir / "exhibit_gpu.png"))
        page.keyboard.press("Escape")
        page.wait_for_timeout(450)
        gpu_closed = page.locator("[aria-label*='Consumer GPU model viewer']").count() == 0

        # 3. Test clickable Pizza exhibit on Slide 12 (or Slide 2)
        jump_slide(page, 12)
        wait_streaming(page, settle_ms=1200)
        pizza_target = page.evaluate(
            "() => (window.__PRESENTATION_DEBUG__?.getExhibitTargets?.() || []).find(t => t.asset === 'pizza') || null"
        )
        assert pizza_target, "Pizza exhibit hit target missing on Slide 12"
        page.mouse.click(pizza_target["x"], pizza_target["y"])
        page.wait_for_timeout(700)
        pizza_direct_click = page.locator("[aria-label*='Pizza model viewer']").count() > 0
        if not pizza_direct_click:
            page.get_by_role("button", name="Inspect models").click()
            page.get_by_role("button", name="Inspect pizza model").click()
            page.wait_for_timeout(600)
        pizza_opened = page.locator("[aria-label*='Pizza model viewer']").count() > 0
        page.screenshot(path=str(out_dir / "exhibit_pizza.png"))
        page.keyboard.press("Escape")
        page.wait_for_timeout(450)
        pizza_closed = page.locator("[aria-label*='Pizza model viewer']").count() == 0

        # 4. Verify Slide 13 Paper Proof defaults to Table VIII with Table VII separate + PDF check + close
        jump_slide(page, 13)
        wait_streaming(page, settle_ms=1100)
        page.locator("button:has-text('PROOF')").first.click()
        wait_streaming(page, settle_ms=1300)
        proof_open_ok = page.locator("[role='dialog'][aria-label*='3D Physical Paper Proof']").count() > 0
        default_table8 = page.locator("[role='dialog']").inner_text()
        default_is_table8 = "TABLE VIII" in default_table8.upper()
        page.screenshot(path=str(out_dir / "proof_s13_table8.png"))

        # Check PDF link href resolves under subpath and returns HTTP 200
        pdf_href = page.locator("[role='dialog'] a[href$='.pdf']").first.get_attribute("href")
        pdf_full_url = target_url.rstrip("/") + "/" + pdf_href.lstrip("/").replace(expected_prefix.lstrip("/"), "", 1)
        if pdf_href and pdf_href.startswith("/"):
            pdf_full_url = f"{parsed_base.scheme}://{parsed_base.netloc}{pdf_href}"
        pdf_resp = page.request.get(pdf_full_url, timeout=60000)
        pdf_status = pdf_resp.status

        # Switch to Table VII tab separately (exact match avoids matching Table VIII prefix!)
        table7_btn = page.get_by_role("button", name="Table VII Evolution", exact=True)
        table7_btn.click()
        wait_streaming(page, settle_ms=1100)
        after_t7_text = page.locator("[role='dialog']").inner_text()
        table7_switched = "TABLE VII — PIPELINE EVOLUTION" in after_t7_text.upper()
        page.screenshot(path=str(out_dir / "proof_s13_table7.png"), timeout=60000)

        # Open 2D Reader briefly to verify paper PNG loads cleanly too
        page.get_by_role("button", name="2D Reader").click()
        try:
            page.wait_for_function(
                "() => { const img = document.querySelector(\"[role='dialog'] img\"); return !!(img && img.complete && img.naturalWidth > 100); }",
                timeout=15000,
            )
            reader_img_ok = True
        except Exception:
            reader_img_ok = False
        page.get_by_role("button", name="Back to 3D Proof").click()
        page.wait_for_timeout(200)

        page.keyboard.press("Escape")
        page.wait_for_timeout(500)
        proof_closed_ok = page.locator("[role='dialog'][aria-label*='3D Physical Paper Proof']").count() == 0

        # Ensure every slide proof page/GLB loads by quickly visiting Slide 5 proof too
        jump_slide(page, 5)
        wait_streaming(page, settle_ms=800)
        page.locator("button:has-text('PROOF')").first.click()
        wait_streaming(page, settle_ms=1100)
        page.screenshot(path=str(out_dir / "proof_s05_eq1.png"))
        page.keyboard.press("Escape")
        page.wait_for_timeout(400)

        ctx.close()
        browser.close()

    # Check required categories under subpath
    loaded_paths = list(asset_urls.keys())
    checks = {
        "dracoJsLoaded": any("/decoders/draco/draco_wasm_wrapper.js" in p or "/decoders/draco/draco_decoder.js" in p for p in loaded_paths),
        "dracoWasmLoaded": any("/decoders/draco/draco_decoder.wasm" in p for p in loaded_paths),
        "foodGlbsLoaded": all(any(m in p for p in loaded_paths) for m in ("/models/pizza.glb", "/models/pasta_bowl_-_polycam.glb", "/models/e76432de58f045f2a4384b03bf2e1f6e.glb")),
        "splatBinsLoaded": all(any(f"/assets/splats/dish_{d}.splatbin" in p for p in loaded_paths) for d in ("pizza", "pasta", "sandwich")),
        "texturesLoaded": any("/assets/textures/pizza-albedo.png" in p for p in loaded_paths) and any("/assets/textures/dish-reference-pasta.jpg" in p for p in loaded_paths),
        "fontsLoaded": any(p.endswith(".woff2") for p in loaded_paths),
        "paperImgsLoaded": any("/assets/paper/page_5.png" in p for p in loaded_paths) and any("/assets/paper/title-authors.png" in p for p in loaded_paths),
        "allAssetsHaveExpectedPrefix": all(p.startswith(expected_prefix) for p in loaded_paths if p != expected_prefix.rstrip("/")),
    }

    summary = {
        "targetUrl": target_url,
        "expectedPrefix": expected_prefix,
        "webglBackend": backend,
        "glRenderer": dbg0.get("glRenderer"),
        "title": actual_title,
        "themeBodyBg": theme_bg,
        "reachableSlidesCount": len(reachable_slides),
        "reachableSlides": reachable_slides,
        "repShots": rep_shots,
        "gpuExhibit": {"opened": gpu_opened, "directCanvasClick": gpu_direct_click, "closed": gpu_closed},
        "pizzaExhibit": {"opened": pizza_opened, "directCanvasClick": pizza_direct_click, "closed": pizza_closed},
        "slide13Proof": {
            "opened": proof_open_ok,
            "defaultTable8": default_table8,
            "table7Switched": table7_switched,
            "pdfHref": pdf_href,
            "pdfStatus": pdf_status,
            "readerImgOk": reader_img_ok,
            "closed": proof_closed_ok,
        },
        "slide10NoMathOverflow": s10_no_overflow,
        "slide17PaperInspect": {"zoomed": s17_zoomed, "restored": s17_restored},
        "attributionStatus": attr_status,
        "subpathAssetChecks": checks,
        "loadedAssetCount": len(asset_urls),
        "consoleErrors": console_errors,
        "pageErrors": page_errors,
        "failedRequests": failed_requests,
        "badResponses": bad_responses,
        "mimeErrors": mime_errors,
    }
    report_file.parent.mkdir(parents=True, exist_ok=True)
    report_file.write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(json.dumps(summary, indent=2), flush=True)

    passed = (
        len(reachable_slides) == 18
        and gpu_opened and gpu_closed
        and pizza_opened and pizza_closed
        and s10_no_overflow
        and s17_zoomed and s17_restored
        and attr_status == 200
        and proof_open_ok and default_is_table8 and table7_switched and proof_closed_ok
        and pdf_status == 200 and reader_img_ok
        and all(checks.values())
        and not console_errors
        and not page_errors
        and not failed_requests
        and not bad_responses
        and not mime_errors
    )
    return 0 if passed else 1


if __name__ == "__main__":
    target = sys.argv[1]
    out = Path(sys.argv[2])
    rep = Path(sys.argv[3])
    raise SystemExit(verify_url(target, out, rep))
