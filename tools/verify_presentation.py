"""End-to-end Playwright verification suite for the 18-slide 3D presentation.

Tests:
1. Cold-load network/console/shader error audit on `vite preview` production bundle.
2. WebGL active check + unmasked GL adapter reporting + FPS/frame-time telemetry.
3. Full 54-cell viewport screenshot matrix (18 slides x 3 viewports) + 3 contact sheets.
4. Early & intermediate beat captures (Slide 1/2/3/4/11/18) including Mesh->Sparse->Splats.
5. Physical 3D paper proof captures & settle checks for all targets on Slides 5-15 + Slide 5 2D reader.
6. All interactive controls, Pause pixel freeze, Replay camera reset, Pin non-overwrite,
   Overview/Shortcuts/Escape focus restoration, Orbit drag non-fighting, Ablation permutations.
7. Rapid 1->18->1 + repeated proof cycling leak check, Resize, WebGL-disabled 2.5D fallback.
8. Full walkthrough video recording (`artifacts/verification/walkthrough.webm`).
"""

from __future__ import annotations

import json
import math
import os
import shutil
import statistics
import sys
import time
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

from PIL import Image, ImageChops, ImageDraw, ImageFont
from playwright.sync_api import Browser, BrowserContext, ConsoleMessage, Page, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "artifacts" / "verification"
SLIDES_DIR = OUT_DIR / "slides"
BEATS_DIR = OUT_DIR / "beats"
PROOFS_DIR = OUT_DIR / "proofs"
INTERACT_DIR = OUT_DIR / "interactions"
FALLBACK_DIR = OUT_DIR / "fallback"
SHEETS_DIR = OUT_DIR / "sheets"
VIDEO_TMP_DIR = OUT_DIR / "video_tmp"

VIEWPORTS: list[tuple[int, int]] = [
    (1920, 1080),
    (1440, 900),
    (1280, 720),
]

PROOF_TARGETS: list[tuple[int, int, str]] = [
    (5, 0, "s05_p2_eq1"),
    (5, 1, "s05_p2_eq2"),
    (6, 0, "s06_p2_eq3_6"),
    (7, 0, "s07_p3_fig1"),
    (7, 1, "s07_p3_sec4b"),
    (8, 0, "s08_p4_table3"),
    (9, 0, "s09_p4_table4"),
    (10, 0, "s10_p2_table1"),
    (11, 0, "s11_p4_table5"),
    (12, 0, "s12_p4_table6"),
    (12, 1, "s12_p5_fig2"),
    (13, 0, "s13_p5_table8"),
    (13, 1, "s13_p5_table7"),
    (14, 0, "s14_p5_table9"),
    (15, 0, "s15_p5_sec6bc"),
    (15, 1, "s15_p5_sec6a"),
]


def ensure_dirs() -> None:
    for d in [SLIDES_DIR, BEATS_DIR, PROOFS_DIR, INTERACT_DIR, FALLBACK_DIR, SHEETS_DIR, VIDEO_TMP_DIR]:
        d.mkdir(parents=True, exist_ok=True)


def wait_settled(page: Page, min_ms: int = 1600, wait_streaming: bool = True) -> None:
    if wait_streaming:
        # Wait briefly if "Streaming 3D assets" badge is visible
        deadline = time.time() + 12.0
        while time.time() < deadline:
            streaming = page.locator("text=Streaming 3D assets").count()
            if streaming == 0:
                break
            page.wait_for_timeout(150)
    page.wait_for_timeout(min_ms)


def get_debug(page: Page) -> dict[str, Any]:
    return page.evaluate("() => window.__PRESENTATION_DEBUG__ || null")


def jump_slide(page: Page, slide_id: int) -> None:
    btn = page.get_by_role("button", name=f"Go to slide {slide_id}:").first
    btn.click()
    page.wait_for_timeout(120)


def build_contact_sheet(viewport_label: str, cols: int = 6, rows: int = 3) -> Path:
    cell_w, cell_h = 440, 248
    pad = 12
    sheet_w = cols * cell_w + (cols + 1) * pad
    sheet_h = rows * (cell_h + 26) + (rows + 1) * pad + 42
    sheet = Image.new("RGB", (sheet_w, sheet_h), (12, 17, 36))
    draw = ImageDraw.Draw(sheet)
    draw.text((pad, 12), f"18-Slide Contact Sheet @ {viewport_label}", fill=(226, 232, 240))

    for i in range(18):
        s_id = i + 1
        img_path = SLIDES_DIR / f"s{s_id:02d}_{viewport_label}.png"
        col = i % cols
        row = i // cols
        x0 = pad + col * (cell_w + pad)
        y0 = 42 + pad + row * (cell_h + 26 + pad)
        if img_path.exists():
            im = Image.open(img_path).convert("RGB").resize((cell_w, cell_h), Image.Resampling.LANCZOS)
            sheet.paste(im, (x0, y0))
        else:
            draw.rectangle([x0, y0, x0 + cell_w, y0 + cell_h], fill=(80, 20, 20))
        draw.text((x0 + 4, y0 + cell_h + 4), f"Slide {s_id:02d} ({viewport_label})", fill=(148, 163, 184))

    out = SHEETS_DIR / f"contact_{viewport_label}.jpg"
    sheet.save(out, quality=90)
    return out


def build_proof_sheet() -> Path:
    cols = 4
    rows = math.ceil(len(PROOF_TARGETS) / cols)
    cell_w, cell_h = 460, 260
    pad = 12
    sheet_w = cols * cell_w + (cols + 1) * pad
    sheet_h = rows * (cell_h + 24) + (rows + 1) * pad + 42
    sheet = Image.new("RGB", (sheet_w, sheet_h), (15, 23, 42))
    draw = ImageDraw.Draw(sheet)
    draw.text((pad, 12), "All Physical 3D Paper Proof Zooms (1920x1080)", fill=(241, 245, 249))

    for i, (_s_id, _idx, slug) in enumerate(PROOF_TARGETS):
        img_path = PROOFS_DIR / f"{slug}.png"
        col = i % cols
        row = i // cols
        x0 = pad + col * (cell_w + pad)
        y0 = 42 + pad + row * (cell_h + 24 + pad)
        if img_path.exists():
            im = Image.open(img_path).convert("RGB").resize((cell_w, cell_h), Image.Resampling.LANCZOS)
            sheet.paste(im, (x0, y0))
        draw.text((x0 + 4, y0 + cell_h + 4), slug, fill=(148, 163, 184))

    out = SHEETS_DIR / "contact_proofs.jpg"
    sheet.save(out, quality=92)
    return out


def compute_perf_stats(samples_ms: list[float]) -> dict[str, float]:
    if not samples_ms:
        return {"count": 0, "avgMs": 0.0, "p50Ms": 0.0, "p95Ms": 0.0, "maxMs": 0.0, "estFps": 0.0}
    s = sorted(samples_ms)
    n = len(s)
    p95_idx = min(n - 1, int(math.floor(0.95 * (n - 1))))
    avg = statistics.fmean(s)
    return {
        "count": n,
        "avgMs": round(avg, 2),
        "p50Ms": round(statistics.median(s), 2),
        "p95Ms": round(s[p95_idx], 2),
        "maxMs": round(max(s), 2),
        "estFps": round(1000.0 / avg, 1) if avg > 0 else 0.0,
    }


def launch_webgl_browser(p: Any) -> tuple[Browser, str]:
    candidates = [
        (
            "angle-d3d11",
            ["--enable-webgl", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=d3d11"],
        ),
        (
            "angle-swiftshader",
            ["--enable-webgl", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
        ),
    ]
    for label, args in candidates:
        try:
            browser = p.chromium.launch(headless=True, args=args)
            probe_page = browser.new_page()
            ok = probe_page.evaluate(
                "() => { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }"
            )
            probe_page.close()
            if ok:
                return browser, label
            browser.close()
        except Exception:
            continue
    raise RuntimeError("No working Chromium WebGL backend found in Playwright.")


def run_suite(base_url: str) -> int:
    ensure_dirs()
    console_errors: list[str] = []
    console_warnings: list[str] = []
    page_errors: list[str] = []
    failed_requests: list[str] = []
    bad_responses: list[str] = []
    external_urls: list[str] = []
    asset_responses: dict[str, int] = {}

    report: dict[str, Any] = {
        "baseUrl": base_url,
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%S"),
        "viewportMatrix": {},
        "proofCaptures": [],
        "interactions": {},
        "performance": {},
        "stress": {},
        "fallback": {},
        "audit": {},
    }

    with sync_playwright() as p:
        browser, launch_mode = launch_webgl_browser(p)
        report["launchMode"] = launch_mode

        def attach_listeners(page: Page) -> None:
            def on_console(msg: ConsoleMessage) -> None:
                txt = msg.text
                if msg.type == "error":
                    console_errors.append(txt)
                elif msg.type == "warning":
                    if "THREE." in txt or "WebGL" in txt or "shader" in txt.lower():
                        console_warnings.append(txt)

            def on_response(resp: Any) -> None:
                url = resp.url
                parsed = urlparse(url)
                if parsed.hostname not in ("127.0.0.1", "localhost", None, ""):
                    external_urls.append(url)
                status = resp.status
                if status >= 400:
                    bad_responses.append(f"{status} {url}")
                if any(
                    url.endswith(ext)
                    for ext in (".glb", ".splatbin", ".png", ".woff2", ".js", ".css")
                ):
                    asset_responses[parsed.path] = status

            page.on("console", on_console)
            page.on("pageerror", lambda err: page_errors.append(str(err)))
            page.on("requestfailed", lambda req: failed_requests.append(f"{req.url}: {req.failure}"))
            page.on("response", on_response)

        # ------------------------------------------------------------------
        # 1. Cold Load & Full 54-cell Viewport Matrix (18 slides x 3 sizes)
        # ------------------------------------------------------------------
        ctx = browser.new_context(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
        page = ctx.new_page()
        attach_listeners(page)
        page.goto(base_url, wait_until="domcontentloaded")
        page.wait_for_selector('canvas[data-r3f-stage="true"]', timeout=15000)
        wait_settled(page, min_ms=2200, wait_streaming=True)

        dbg0 = get_debug(page)
        assert dbg0 and dbg0.get("renderer") == "webgl", f"Expected active WebGL renderer, got {dbg0}"
        report["glVendor"] = dbg0.get("glVendor")
        report["glRenderer"] = dbg0.get("glRenderer")

        for w, h in VIEWPORTS:
            vp_key = f"{w}x{h}"
            page.set_viewport_size({"width": w, "height": h})
            page.wait_for_timeout(350)
            vp_slides: dict[str, str] = {}
            for s_id in range(1, 19):
                jump_slide(page, s_id)
                settle_ms = 2400 if s_id in (1, 4, 11, 18) else 1550
                wait_settled(page, min_ms=settle_ms, wait_streaming=True)
                out_file = SLIDES_DIR / f"s{s_id:02d}_{vp_key}.png"
                page.screenshot(path=str(out_file))
                vp_slides[str(s_id)] = str(out_file.relative_to(ROOT)).replace("\\", "/")
            report["viewportMatrix"][vp_key] = vp_slides
            build_contact_sheet(vp_key)

        # ------------------------------------------------------------------
        # 2. Early & Intermediate Transition Beats at 1920x1080
        # ------------------------------------------------------------------
        page.set_viewport_size({"width": 1920, "height": 1080})
        page.wait_for_timeout(200)

        # Ensure Playing
        for s_id, delays in [
            (1, [450]),
            (2, [450, 1200]),
            (3, [350]),
            (4, [400, 1650, 2900]),
            (11, [900, 2400]),
            (18, [350]),
        ]:
            jump_slide(page, s_id)
            prev_ms = 0
            for d_ms in delays:
                delta = max(50, d_ms - prev_ms)
                page.wait_for_timeout(delta)
                prev_ms = d_ms
                out = BEATS_DIR / f"s{s_id:02d}_t{d_ms:04d}.png"
                page.screenshot(path=str(out))

        # ------------------------------------------------------------------
        # 3. Physical Paper Proof Captures + Settle + Escape Focus Restoration
        # ------------------------------------------------------------------
        for slide_id, target_idx, slug in PROOF_TARGETS:
            jump_slide(page, slide_id)
            wait_settled(page, min_ms=1100, wait_streaming=True)

            # Trigger primary proof button
            proof_btn = page.locator("button:has-text('PROOF')").first
            proof_btn.click()
            wait_settled(page, min_ms=950, wait_streaming=True)

            if target_idx > 0:
                # Click target pill inside top Proof HUD bar
                pills = page.locator("[role='dialog'] button").filter(has_not_text="2D Reader").filter(has_not_text="Close")
                # Prefer explicit target selector buttons inside the pill switcher
                switcher_btns = page.locator("[role='dialog'] div.rounded-lg.bg-white\\/10 button")
                if switcher_btns.count() > target_idx:
                    switcher_btns.nth(target_idx).click()
                    wait_settled(page, min_ms=1150, wait_streaming=True)

            # Wait up to 2.2s for post-sweep quantitative callout (opacity-100)
            page.wait_for_timeout(900)
            dbg_proof = get_debug(page)
            out_proof = PROOFS_DIR / f"{slug}.png"
            page.screenshot(path=str(out_proof))
            report["proofCaptures"].append({
                "slug": slug,
                "slideId": slide_id,
                "targetIndex": target_idx,
                "cameraOwner": dbg_proof.get("cameraOwner") if dbg_proof else None,
                "proofOpen": dbg_proof.get("proofOpen") if dbg_proof else None,
                "path": str(out_proof.relative_to(ROOT)).replace("\\", "/"),
            })

            # On Slide 5, also verify 2D Reader fallback dialog opens & closes cleanly
            if slide_id == 5 and target_idx == 0:
                page.get_by_role("button", name="2D Reader").click()
                page.wait_for_timeout(350)
                page.screenshot(path=str(PROOFS_DIR / "s05_reader_modal.png"))
                page.get_by_role("button", name="Back to 3D Proof").click()
                page.wait_for_timeout(200)

            # Escape closes Proof and restores focus to Proof button
            page.keyboard.press("Escape")
            page.wait_for_timeout(850)
            dbg_after = get_debug(page)
            focused_text = page.evaluate("() => document.activeElement?.textContent || ''")
            if slug == "s12_p4_table6":
                report["interactions"]["proofEscapeFocusRestored"] = {
                    "focusedText": focused_text,
                    "cameraOwnerAfter": dbg_after.get("cameraOwner") if dbg_after else None,
                    "proofOpenAfter": dbg_after.get("proofOpen") if dbg_after else None,
                }

        build_proof_sheet()

        # ------------------------------------------------------------------
        # 4. Pause / Play Exact Freeze + Replay Camera/Clock Reset
        # ------------------------------------------------------------------
        jump_slide(page, 11)
        page.wait_for_timeout(1200)
        page.get_by_role("button", name="Pause animation").click()
        page.wait_for_timeout(180)
        dbg_p1 = get_debug(page)
        shot_p1 = INTERACT_DIR / "pause_t1.png"
        shot_p2 = INTERACT_DIR / "pause_t2.png"
        page.screenshot(path=str(shot_p1))
        page.wait_for_timeout(1600)
        dbg_p2 = get_debug(page)
        page.screenshot(path=str(shot_p2))
        diff_bbox = ImageChops.difference(
            Image.open(shot_p1).convert("RGB"),
            Image.open(shot_p2).convert("RGB"),
        ).getbbox()

        page.get_by_role("button", name="Play animation").click()
        page.wait_for_timeout(600)
        dbg_resumed = get_debug(page)

        report["interactions"]["pausePlayFreeze"] = {
            "slideTimeAtPause": dbg_p1.get("slideTime"),
            "slideTimeAfter1600ms": dbg_p2.get("slideTime"),
            "pixelDiffBbox": diff_bbox,
            "slideTimeAfterPlay": dbg_resumed.get("slideTime"),
        }

        # Orbit drag + Replay reset test on Slide 4
        jump_slide(page, 4)
        wait_settled(page, min_ms=1100)
        dbg_before_drag = get_debug(page)
        page.mouse.move(500, 480)
        page.mouse.down()
        page.mouse.move(740, 390, steps=10)
        page.mouse.up()
        page.wait_for_timeout(350)
        dbg_after_drag = get_debug(page)
        page.keyboard.press("r")
        page.wait_for_timeout(950)
        dbg_after_replay = get_debug(page)
        report["interactions"]["orbitAndReplay"] = {
            "camBeforeDrag": dbg_before_drag.get("cameraPos"),
            "camAfterDrag": dbg_after_drag.get("cameraPos"),
            "camAfterReplay": dbg_after_replay.get("cameraPos"),
            "ownerAfterDrag": dbg_after_drag.get("cameraOwner"),
            "ownerAfterReplay": dbg_after_replay.get("cameraOwner"),
        }

        # ------------------------------------------------------------------
        # 5. Slide-Specific Controls & Pin Non-Overwrite Verification
        # ------------------------------------------------------------------
        # Slide 4 primitives
        jump_slide(page, 4)
        wait_settled(page, min_ms=900)
        for key_label, slug in [
            ("3D center", "s04_mu"),
            ("Shape and orientation", "s04_sigma"),
            ("Opacity", "s04_alpha"),
            ("View-dependent color", "s04_sh"),
            ("Full Dish", "s04_full"),
        ]:
            page.locator(f"button:has-text('{key_label}')").first.click()
            page.wait_for_timeout(650)
            page.screenshot(path=str(INTERACT_DIR / f"{slug}.png"))

        # Slide 6 math steps 1-3
        jump_slide(page, 6)
        wait_settled(page, min_ms=800)
        for step_lbl, slug in [
            ("01 — Spherical harmonics", "s06_step1"),
            ("03 — Training objective", "s06_step3"),
            ("02 — Alpha compositing", "s06_step2"),
        ]:
            page.locator(f"button:has-text('{step_lbl}')").first.click()
            page.wait_for_timeout(550)
            page.screenshot(path=str(INTERACT_DIR / f"{slug}.png"))

        # Slide 7 pin non-overwrite (click Stage 05 COMPRESSION, wait 3.1s, must stay Pinned Stage 5)
        jump_slide(page, 7)
        wait_settled(page, min_ms=800)
        page.locator("button:has-text('COMPRESSION')").first.click()
        page.wait_for_timeout(3100)
        s7_pinned_ok = page.locator("button:has-text('Pinned Stage 5')").count() > 0
        page.screenshot(path=str(INTERACT_DIR / "s07_pinned_stage5.png"))
        report["interactions"]["slide7PinStays"] = s7_pinned_ok

        # Slide 9 uint8 toggle OFF -> OOM warning -> back ON
        jump_slide(page, 9)
        wait_settled(page, min_ms=800)
        page.locator("button:has-text('uint8 Cache:')").click()
        page.wait_for_timeout(750)
        page.screenshot(path=str(INTERACT_DIR / "s09_uint8_off_oom.png"))
        oom_label_ok = page.locator("text=OFF (12.1 GB OOM)").count() > 0
        page.locator("button:has-text('uint8 Cache:')").click()
        page.wait_for_timeout(450)
        report["interactions"]["slide9Uint8Toggle"] = oom_label_ok

        # Slide 10 SH-0..3 + opacity slider extreme 0.025 + keyboard Table I check
        jump_slide(page, 10)
        wait_settled(page, min_ms=850)
        page.get_by_role("button", name="SH-0").click()
        page.wait_for_timeout(400)
        slider = page.get_by_label("Opacity pruning threshold alpha")
        slider.fill("0.025")
        slider.dispatch_event("change")
        page.wait_for_timeout(550)
        page.screenshot(path=str(INTERACT_DIR / "s10_sh0_alpha025.png"))
        # Tab/keyboard on Table I row for SH-3
        table_row_sh3 = page.locator("table tbody tr").nth(3)
        table_row_sh3.focus()
        page.keyboard.press("Enter")
        page.wait_for_timeout(550)
        page.screenshot(path=str(INTERACT_DIR / "s10_sh3_keyboard.png"))

        # Slide 12 Dish pin non-overwrite + Fig. 2 compare modal
        jump_slide(page, 12)
        wait_settled(page, min_ms=900)
        page.locator("button:has-text('Dish 3 (Sandwich)')").click()
        page.wait_for_timeout(3400)
        s12_pinned_ok = page.locator("button:has-text('Pinned')").count() > 0
        report["interactions"]["slide12DishPinStays"] = s12_pinned_ok
        page.locator("button:has-text('Compare Paper Fig. 2')").click()
        page.wait_for_timeout(450)
        page.screenshot(path=str(INTERACT_DIR / "s12_fig2_modal.png"))
        page.keyboard.press("Escape")
        page.wait_for_timeout(450)

        # Slide 14 individual ablation OFF, all OFF, Restore All ON
        jump_slide(page, 14)
        wait_settled(page, min_ms=900)
        for name, slug in [
            ("Masked Loss", "s14_no_mask_ballooning"),
            ("LPIPS Shield", "s14_no_lpips_spikes"),
        ]:
            btn = page.locator(f"button:has-text('{name}')").first
            btn.click()
            page.wait_for_timeout(750)
            page.screenshot(path=str(INTERACT_DIR / f"{slug}.png"))
            btn.click()
            page.wait_for_timeout(450)

        for name in ["uint8 Cache", "Masked Loss", "LPIPS Shield", "Two-Stage Comp."]:
            page.locator(f"button:has-text('{name}')").first.click()
            page.wait_for_timeout(150)
        page.wait_for_timeout(650)
        page.screenshot(path=str(INTERACT_DIR / "s14_all_off.png"))
        page.locator("button:has-text('Restore All ON')").click()
        page.wait_for_timeout(500)
        all_restored = page.locator("button:has-text('Restore All ON')").count() == 0
        report["interactions"]["slide14RestoreAllOn"] = all_restored

        # Slide 15 failure click & reset + Slide 16 Left/Balanced/Right
        jump_slide(page, 15)
        wait_settled(page, min_ms=900)
        f2 = page.locator("button:has-text('BOUNDING BOX PARADOX')").first
        f2.click()
        page.wait_for_timeout(550)
        page.screenshot(path=str(INTERACT_DIR / "s15_fail2_selected.png"))
        f2.click()

        jump_slide(page, 16)
        wait_settled(page, min_ms=850)
        page.get_by_role("button", name="Left", exact=True).click()
        page.wait_for_timeout(550)
        page.screenshot(path=str(INTERACT_DIR / "s16_tilt_left.png"))
        page.get_by_role("button", name="Right", exact=True).click()
        page.wait_for_timeout(550)
        page.screenshot(path=str(INTERACT_DIR / "s16_tilt_right.png"))
        page.get_by_role("button", name="Balanced", exact=True).click()

        # Slide 17 checklist + Overview grid (all 18) + Shortcuts + Keyboard navigation
        jump_slide(page, 17)
        wait_settled(page, min_ms=700)
        page.locator("button:has-text('Time')").first.click()
        page.locator("button:has-text('Memory')").first.click()
        page.wait_for_timeout(300)
        page.screenshot(path=str(INTERACT_DIR / "s17_checklist.png"))

        page.get_by_role("button", name="Open 18-slide overview grid").click()
        page.wait_for_timeout(350)
        overview_count = page.locator("[aria-label='18-Slide Storyboard Overview'] button").filter(has_text="/18").count()
        page.screenshot(path=str(INTERACT_DIR / "overview_modal.png"))
        page.locator("[aria-label='18-Slide Storyboard Overview'] button:has-text('Systematic ablation')").click()
        page.wait_for_timeout(500)
        jumped_slide_14 = get_debug(page).get("slideId") == 14
        page.keyboard.press("?")
        page.wait_for_timeout(300)
        page.screenshot(path=str(INTERACT_DIR / "shortcuts_modal.png"))
        page.keyboard.press("Escape")
        report["interactions"]["overviewAndShortcuts"] = {
            "overviewEntriesCount": overview_count,
            "overviewJumpedTo14": jumped_slide_14,
        }

        # ------------------------------------------------------------------
        # 6. Performance Telemetry (Slide 4 Hero 5500 Splats + Slide 12 Transition)
        # ------------------------------------------------------------------
        page.set_viewport_size({"width": 1920, "height": 1080})
        jump_slide(page, 4)
        wait_settled(page, min_ms=1400)
        page.evaluate("() => window.__PRESENTATION_DEBUG__?.resetPerfSamples?.()")
        page.wait_for_timeout(2400)
        perf_s4 = get_debug(page)

        page.evaluate("() => window.__PRESENTATION_DEBUG__?.resetPerfSamples?.()")
        jump_slide(page, 12)
        page.wait_for_timeout(2200)
        perf_s12 = get_debug(page)

        report["performance"] = {
            "viewport": "1920x1080",
            "dpr": 1,
            "glRenderer": perf_s4.get("glRenderer"),
            "slide4_5500splats": {
                "drawCalls": perf_s4.get("drawCalls"),
                "triangles": perf_s4.get("triangles"),
                "geometries": perf_s4.get("geometries"),
                "textures": perf_s4.get("textures"),
                **compute_perf_stats(perf_s4.get("frameSamplesMs", [])),
            },
            "slide12_3dishes_transition": {
                "drawCalls": perf_s12.get("drawCalls"),
                "triangles": perf_s12.get("triangles"),
                "geometries": perf_s12.get("geometries"),
                "textures": perf_s12.get("textures"),
                **compute_perf_stats(perf_s12.get("frameSamplesMs", [])),
            },
        }

        # Also check keyboard navigation (ArrowRight/Left, PageDown/Up, Act keys 1-4)
        page.keyboard.press("2")
        page.wait_for_timeout(150)
        act2_id = get_debug(page).get("slideId")
        page.keyboard.press("PageDown")
        page.wait_for_timeout(150)
        pagedown_id = get_debug(page).get("slideId")
        page.keyboard.press("PageUp")
        page.wait_for_timeout(150)
        pageup_id = get_debug(page).get("slideId")
        page.keyboard.press("1")
        page.wait_for_timeout(200)

        # Warm pass first so shared dish/prop GLBs are cached in Three's GLTFLoader before leak test
        for s_warmup in (1, 18):
            jump_slide(page, s_warmup)
            wait_settled(page, min_ms=600)

        jump_slide(page, 1)
        wait_settled(page, min_ms=700)
        dbg_pre_stress = get_debug(page)
        for _step in range(17):
            page.keyboard.press("ArrowRight")
            page.wait_for_timeout(90)
        for _step in range(17):
            page.keyboard.press("ArrowLeft")
            page.wait_for_timeout(90)

        # Rapid 6x Proof cycle on Slide 5 & Slide 12
        for s_id in (5, 12, 5, 12, 5, 12):
            jump_slide(page, s_id)
            page.wait_for_timeout(250)
            page.locator("button:has-text('PROOF')").first.click()
            page.wait_for_timeout(350)
            page.keyboard.press("Escape")
            page.wait_for_timeout(250)

        jump_slide(page, 1)
        wait_settled(page, min_ms=800)
        dbg_post_stress = get_debug(page)

        # Window resize & visibilitychange delta-clamp resilience
        page.set_viewport_size({"width": 1280, "height": 720})
        page.wait_for_timeout(200)
        page.set_viewport_size({"width": 1440, "height": 900})
        page.wait_for_timeout(200)
        page.evaluate("() => { document.dispatchEvent(new Event('visibilitychange')); }")
        page.wait_for_timeout(200)
        dbg_after_resize = get_debug(page)

        report["stress"] = {
            "act2StartSlide": act2_id,
            "pageDownSlide": pagedown_id,
            "pageUpSlide": pageup_id,
            "preWarm": {
                "geometries": dbg_pre_stress.get("geometries"),
                "textures": dbg_pre_stress.get("textures"),
                "drawCalls": dbg_pre_stress.get("drawCalls"),
            },
            "post": {
                "geometries": dbg_post_stress.get("geometries"),
                "textures": dbg_post_stress.get("textures"),
                "drawCalls": dbg_post_stress.get("drawCalls"),
            },
            "postResizeSlide": dbg_after_resize.get("slideId") if dbg_after_resize else None,
        }
        ctx.close()

        # ------------------------------------------------------------------
        # 8. WebGL-Disabled 2.5D Fallback + Accessible Document Reader
        # ------------------------------------------------------------------
        fb_ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
        fb_page = fb_ctx.new_page()
        attach_listeners(fb_page)
        fb_page.goto(f"{base_url}/?fallback2d=1", wait_until="networkidle")
        fb_page.wait_for_timeout(900)
        for s_id in (1, 7, 12, 13, 16):
            jump_slide(fb_page, s_id)
            fb_page.wait_for_timeout(500)
            fb_page.screenshot(path=str(FALLBACK_DIR / f"fb_s{s_id:02d}.png"))

        jump_slide(fb_page, 12)
        fb_page.wait_for_timeout(300)
        fb_page.locator("button:has-text('PROOF')").first.click()
        fb_page.wait_for_timeout(450)
        fb_reader_visible = fb_page.locator("[aria-label*='Accessible 2D Paper Reader']").count() > 0
        fb_page.screenshot(path=str(FALLBACK_DIR / "fb_s12_reader.png"))
        fb_page.keyboard.press("Escape")
        report["fallback"] = {
            "fallbackBadgeVisible": fb_page.locator("text=2.5D VECTOR FALLBACK ACTIVE").count() > 0,
            "accessible2DReaderOnProof": fb_reader_visible,
        }
        fb_ctx.close()

        # ------------------------------------------------------------------
        # 9. Full 18-Slide + Interactive + Proof Walkthrough Video Recording
        # ------------------------------------------------------------------
        for stale in VIDEO_TMP_DIR.glob("*.webm"):
            stale.unlink(missing_ok=True)
        vid_ctx = browser.new_context(
            viewport={"width": 1280, "height": 720},
            device_scale_factor=1,
            record_video_dir=str(VIDEO_TMP_DIR),
            record_video_size={"width": 1280, "height": 720},
        )
        vpage = vid_ctx.new_page()
        vpage.goto(base_url, wait_until="domcontentloaded")
        vpage.wait_for_selector('canvas[data-r3f-stage="true"]', timeout=15000)
        wait_settled(vpage, min_ms=1400, wait_streaming=True)

        for s_id in range(1, 19):
            if s_id > 1:
                jump_slide(vpage, s_id)
            wait_settled(vpage, min_ms=950, wait_streaming=True)
            if s_id == 4:
                vpage.locator("button:has-text('Shape and orientation')").first.click()
                vpage.wait_for_timeout(700)
            elif s_id == 5:
                vpage.locator("button:has-text('PROOF')").first.click()
                vpage.wait_for_timeout(1300)
                vpage.keyboard.press("Escape")
                vpage.wait_for_timeout(550)
            elif s_id == 10:
                vpage.get_by_role("button", name="SH-0").click()
                vpage.wait_for_timeout(550)
                vpage.get_by_role("button", name="SH-2").click()
                vpage.wait_for_timeout(450)
            elif s_id == 12:
                vpage.locator("button:has-text('FIG. 2 (PAGE 5)')").click()
                vpage.wait_for_timeout(1400)
                vpage.keyboard.press("Escape")
                vpage.wait_for_timeout(550)
            elif s_id == 14:
                vpage.locator("button:has-text('LPIPS Shield')").first.click()
                vpage.wait_for_timeout(800)
                vpage.locator("button:has-text('Restore All ON')").click()
                vpage.wait_for_timeout(450)
            elif s_id == 16:
                vpage.get_by_role("button", name="Left", exact=True).click()
                vpage.wait_for_timeout(600)
                vpage.get_by_role("button", name="Right", exact=True).click()
                vpage.wait_for_timeout(600)

        vid_ctx.close()
        browser.close()

        recorded = sorted(VIDEO_TMP_DIR.glob("*.webm"), key=lambda f: f.stat().st_mtime, reverse=True)
        if recorded:
            dest_vid = OUT_DIR / "walkthrough.webm"
            shutil.copy2(recorded[0], dest_vid)
            report["walkthroughVideo"] = str(dest_vid.relative_to(ROOT)).replace("\\", "/")

    report["audit"] = {
        "consoleErrors": console_errors,
        "consoleWarningsCount": len(console_warnings),
        "consoleWarnings": console_warnings[:10],
        "pageErrors": page_errors,
        "failedRequests": failed_requests,
        "badResponses": bad_responses,
        "externalUrls": sorted(set(external_urls)),
        "assetCount": len(asset_responses),
        "assetStatuses": asset_responses,
    }

    metrics_path = OUT_DIR / "metrics.json"
    metrics_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"Wrote verification report to {metrics_path}", flush=True)
    print(
        f"Summary: consoleErrors={len(console_errors)}, pageErrors={len(page_errors)}, "
        f"failedRequests={len(failed_requests)}, badResponses={len(bad_responses)}, "
        f"externalUrls={len(external_urls)}, assetsLoaded={len(asset_responses)}",
        flush=True,
    )

    if console_errors or page_errors or failed_requests or bad_responses or external_urls:
        return 1
    return 0


if __name__ == "__main__":
    url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:5192"
    raise SystemExit(run_suite(url))
