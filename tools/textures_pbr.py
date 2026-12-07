"""Generate rich procedural and enhanced PBR texture maps (sRGB albedo/emissive, linear ORM/normal)."""
from __future__ import annotations

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont


def height_to_normal(height: np.ndarray, strength: float = 2.0) -> Image.Image:
    """Convert a float32 heightfield [0..1] into a tangent-space glTF OpenGL normal map."""
    dx = np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)
    dy = np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)
    nx = -dx * strength
    ny = -dy * strength
    nz = np.ones_like(height)
    inv = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz + 1e-8)
    rgb = np.stack([(nx * inv * 0.5 + 0.5), (ny * inv * 0.5 + 0.5), (nz * inv * 0.5 + 0.5)], axis=-1)
    arr = np.clip(rgb * 255.0, 0, 255).astype(np.uint8)
    return Image.fromarray(arr, mode='RGB')


def make_orm_image(ao: np.ndarray, roughness: np.ndarray, metallic: np.ndarray) -> Image.Image:
    """Pack glTF ORM channels: R=AO, G=Roughness, B=Metallic."""
    rgb = np.stack([
        np.clip(ao * 255.0, 0, 255),
        np.clip(roughness * 255.0, 0, 255),
        np.clip(metallic * 255.0, 0, 255),
    ], axis=-1).astype(np.uint8)
    return Image.fromarray(rgb, mode='RGB')


def enhance_food_albedo(
    img: Image.Image,
    sat: float = 1.48,
    contrast: float = 1.24,
    gamma: float = 0.86,
    warm_shift: Tuple[float, float, float] = (1.06, 0.99, 0.90),
) -> Image.Image:
    """Transform washed pale Mint.gg AI food textures into rich oven-baked culinary tones."""
    im = ImageEnhance.Color(img.convert('RGB')).enhance(sat)
    im = ImageEnhance.Contrast(im).enhance(contrast)
    arr = np.asarray(im, dtype=np.float32) / 255.0
    arr = np.power(np.clip(arr, 1e-4, 1.0), gamma)
    arr[:, :, 0] *= warm_shift[0]
    arr[:, :, 1] *= warm_shift[1]
    arr[:, :, 2] *= warm_shift[2]
    # Subtle localized vignette/savory roast depth in dark creases
    lum = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]
    deep = np.where(lum < 0.45, 0.88 + 0.12 * (lum / 0.45), 1.0)
    arr *= deep[:, :, None]
    return Image.fromarray(np.clip(arr * 255.0, 0, 255).astype(np.uint8), mode='RGB')


def enrich_pizza_mr(mr_img: Image.Image, albedo_img: Image.Image) -> Image.Image:
    """Ensure food is 100% dielectric (metallic B=0) with realistic glossy sauce/cheese vs matte crust."""
    alb = np.asarray(albedo_img.convert('RGB'), dtype=np.float32) / 255.0
    mr = np.asarray(mr_img.convert('RGB'), dtype=np.float32) / 255.0
    r_chan = alb[:, :, 0] - alb[:, :, 2]
    # Sauce & pepperoni (high red-blue delta) & melted mozzarella get lower roughness (~0.30..0.44); crust stays warmer matte (~0.72)
    is_wet = np.clip((r_chan - 0.10) * 3.0, 0.0, 1.0)
    rough = mr[:, :, 1]
    base_rough = 0.68 - 0.34 * is_wet
    final_rough = np.clip(0.4 * rough + 0.6 * base_rough, 0.24, 0.82)
    ao = np.clip(mr[:, :, 0] * 0.5 + 0.5, 0.65, 1.0)
    met = np.zeros_like(final_rough)
    return make_orm_image(ao, final_rough, met)


def enrich_sandwich_mr(mr_img: Image.Image, albedo_img: Image.Image) -> Image.Image:
    """Dielectric roughness map for bread (matte 0.78) vs juicy tomato/lettuce/cheddar (satin 0.34)."""
    alb = np.asarray(albedo_img.convert('RGB'), dtype=np.float32) / 255.0
    sat_est = alb.max(axis=2) - alb.min(axis=2)
    is_filling = np.clip((sat_est - 0.20) * 3.2, 0.0, 1.0)
    rough = 0.76 - 0.38 * is_filling
    ao = np.clip(0.85 + 0.15 * (alb.mean(axis=2)), 0.70, 1.0)
    met = np.zeros_like(rough)
    return make_orm_image(ao, rough, met)


def enrich_walnut_wood(diff_img: Image.Image) -> Image.Image:
    """Warm up pale carved wooden plate into rich acacia/walnut timber."""
    arr = np.asarray(diff_img.convert('RGB'), dtype=np.float32) / 255.0
    arr = np.power(np.clip(arr, 1e-4, 1.0), 1.35)
    arr[:, :, 0] *= 0.86
    arr[:, :, 1] *= 0.62
    arr[:, :, 2] *= 0.42
    im = Image.fromarray(np.clip(arr * 255.0, 0, 255).astype(np.uint8), mode='RGB')
    return ImageEnhance.Color(im).enhance(1.35)


def make_pasta_textures(size: int = 512):
    rng = np.random.default_rng(42)
    y, x = np.mgrid[0:size, 0:size]
    u = x / size
    v = y / size
    # Extruded bronze-die durum wheat subtle axial ridges + dark cavity bottom gradient (v > 0.86)
    ridge = 0.5 + 0.5 * np.cos(u * 2 * np.pi * 14.0)
    grain = rng.normal(0.0, 0.025, (size, size))
    shade = 0.92 + 0.08 * ridge + grain
    # Dark interior gradient at v > 0.85
    cavity = np.where(v > 0.84, 0.56, 1.0)
    r = np.clip(236 * shade * cavity, 0, 255)
    g = np.clip(182 * shade * cavity, 0, 255)
    b = np.clip(88 * shade * cavity, 0, 255)
    alb = Image.fromarray(np.stack([r, g, b], axis=-1).astype(np.uint8), mode='RGB')
    h = 0.5 + 0.35 * ridge + grain * 1.5
    norm = height_to_normal(h, 2.2)
    orm = make_orm_image(np.clip(0.85 + 0.15 * ridge, 0.5, 1.0), np.full((size, size), 0.52), np.zeros((size, size)))
    return alb, orm, norm


def make_ragu_textures(size: int = 512):
    rng = np.random.default_rng(77)
    y, x = np.mgrid[0:size, 0:size]
    blobs = (
        0.5
        + 0.25 * np.sin(x * 0.09) * np.cos(y * 0.08)
        + 0.15 * np.sin(x * 0.22 + y * 0.17)
        + rng.normal(0.0, 0.06, (size, size))
    )
    herbs = rng.random((size, size)) > 0.985
    r = np.where(herbs, 48, np.clip(175 + 48 * blobs, 95, 228))
    g = np.where(herbs, 82, np.clip(42 + 26 * blobs, 22, 85))
    b = np.where(herbs, 35, np.clip(26 + 14 * blobs, 12, 52))
    alb = Image.fromarray(np.stack([r, g, b], axis=-1).astype(np.uint8), mode='RGB')
    orm = make_orm_image(
        np.clip(0.75 + 0.25 * blobs, 0.6, 1.0),
        np.clip(0.18 + 0.16 * (1.0 - blobs), 0.12, 0.40),
        np.zeros((size, size)),
    )
    norm = height_to_normal(blobs, 3.0)
    return alb, orm, norm


def make_stoneware_textures(size: int = 512, base_rgb=(42, 49, 64), rough_val=0.28):
    rng = np.random.default_rng(19)
    speck = rng.normal(0.0, 0.04, (size, size))
    y, x = np.mgrid[0:size, 0:size]
    ring = 0.025 * np.sin(y * 0.35)
    mod = 1.0 + speck + ring
    rgb = np.stack([
        np.clip(base_rgb[0] * mod, 0, 255),
        np.clip(base_rgb[1] * mod, 0, 255),
        np.clip(base_rgb[2] * mod, 0, 255),
    ], axis=-1).astype(np.uint8)
    alb = Image.fromarray(rgb, mode='RGB')
    orm = make_orm_image(np.ones((size, size)), np.full((size, size), rough_val) + speck * 0.4, np.zeros((size, size)))
    norm = height_to_normal(0.5 + speck + ring, 1.2)
    return alb, orm, norm


def make_brushed_metal_textures(size: int = 512, base_rgb=(46, 52, 66), metallic=0.88, roughness=0.28):
    rng = np.random.default_rng(108)
    # Horizontal brushed hairline anisotropy
    streaks = rng.normal(0.0, 0.06, (size, size // 8))
    streaks_full = np.asarray(
        Image.fromarray(((streaks * 0.5 + 0.5) * 255).clip(0, 255).astype(np.uint8)).resize((size, size), Image.BILINEAR),
        dtype=np.float32,
    ) / 255.0 - 0.5
    mod = 1.0 + streaks_full * 0.16
    rgb = np.stack([
        np.clip(base_rgb[0] * mod, 0, 255),
        np.clip(base_rgb[1] * mod, 0, 255),
        np.clip(base_rgb[2] * mod, 0, 255),
    ], axis=-1).astype(np.uint8)
    alb = Image.fromarray(rgb, mode='RGB')
    orm = make_orm_image(
        np.full((size, size), 0.96),
        np.clip(roughness + streaks_full * 0.14, 0.12, 0.55),
        np.full((size, size), metallic),
    )
    norm = height_to_normal(0.5 + streaks_full * 0.4, 1.8)
    return alb, orm, norm


def make_ring_canvas_textures(size: int = 512):
    rng = np.random.default_rng(204)
    y, x = np.mgrid[0:size, 0:size]
    weave = 0.5 * np.sin(x * np.pi * 0.5) + 0.5 * np.sin(y * np.pi * 0.5)
    dirt = rng.normal(0.0, 0.015, (size, size))
    # Clean crisp studio off-white ring mat (#E9EDF4) with faint blue-navy inner border seam
    border = (np.minimum(np.minimum(x, size - 1 - x), np.minimum(y, size - 1 - y)) < 16)
    base_val = 236 + 5 * weave + dirt * 255
    r = np.where(border, 46, np.clip(base_val - 4, 0, 255))
    g = np.where(border, 66, np.clip(base_val - 1, 0, 255))
    b = np.where(border, 128, np.clip(base_val + 4, 0, 255))
    alb = Image.fromarray(np.stack([r, g, b], axis=-1).astype(np.uint8), mode='RGB')
    orm = make_orm_image(np.ones((size, size)), np.full((size, size), 0.88), np.zeros((size, size)))
    norm = height_to_normal(0.5 + 0.15 * weave, 1.0)
    return alb, orm, norm


def _load_font(size: int, bold: bool = False):
    candidates = (
        ['C:/Windows/Fonts/segoeuib.ttf', 'C:/Windows/Fonts/arialbd.ttf']
        if bold
        else ['C:/Windows/Fonts/segoeui.ttf', 'C:/Windows/Fonts/arial.ttf']
    )
    for path in candidates:
        try:
            return ImageFont.truetype(path, size=size)
        except OSError:
            pass
    return ImageFont.load_default()


def make_smartphone_webar_screen(w: int = 512, h: int = 1024) -> Image.Image:
    """Crisp readable mobile WebAR food menu interface screen texture."""
    img = Image.new('RGB', (w, h), (10, 18, 46))
    draw = ImageDraw.Draw(img)

    # Vertical gradient backdrop
    for y_row in range(h):
        frac = y_row / h
        c = (
            int(12 + 16 * (1 - frac)),
            int(24 + 34 * np.sin(frac * np.pi)),
            int(64 + 60 * (1 - frac * 0.5)),
        )
        draw.line([(0, y_row), (w, y_row)], fill=c)

    # Dynamic Island pill & status bar
    draw.rounded_rectangle([w // 2 - 68, 22, w // 2 + 68, 50], radius=14, fill=(4, 7, 15))
    f_title = _load_font(34, bold=True)
    f_sub = _load_font(20, bold=False)
    f_badge = _load_font(18, bold=True)

    draw.text((34, 78), 'LUMINA BISTRO', font=f_title, fill=(255, 255, 255))
    draw.text((34, 120), 'Mobile WebAR · 3D Menu', font=f_sub, fill=(147, 197, 253))

    # AR Viewport card + reticle circle
    draw.rounded_rectangle([28, 175, w - 28, 665], radius=28, fill=(17, 32, 74), outline=(56, 189, 248), width=3)
    cx, cy = w // 2, 415
    draw.ellipse([cx - 140, cy - 140, cx + 140, cy + 140], outline=(56, 189, 248), width=4)
    draw.ellipse([cx - 108, cy - 108, cx + 108, cy + 108], outline=(147, 197, 253), width=2)
    # Illustrated top-down pizza preview inside AR reticle (subtle complement, no clashing glow)
    draw.ellipse([cx - 95, cy - 95, cx + 95, cy + 95], fill=(214, 138, 56))
    draw.ellipse([cx - 76, cy - 76, cx + 76, cy + 76], fill=(210, 58, 38))
    draw.ellipse([cx - 66, cy - 66, cx + 66, cy + 66], fill=(244, 206, 108))
    for px, py in [(-32, -22), (28, -28), (-24, 30), (34, 24), (0, 2)]:
        draw.ellipse([cx + px - 16, cy + py - 16, cx + px + 16, cy + py + 16], fill=(178, 38, 34))
    for px, py in [(-4, -36), (12, 36)]:
        draw.ellipse([cx + px - 10, cy + py - 6, cx + px + 10, cy + py + 6], fill=(42, 138, 68))

    draw.rounded_rectangle([54, 196, 212, 228], radius=12, fill=(16, 185, 129))
    draw.text((68, 202), 'WEBXR · 57.2 MB', font=f_badge, fill=(255, 255, 255))

    # Dish Metadata & Action Pill
    draw.rounded_rectangle([28, 695, w - 28, 860], radius=22, fill=(15, 23, 52), outline=(59, 130, 246), width=2)
    draw.text((48, 718), 'PIZZA DIAVOLA · SH-2', font=_load_font(26, bold=True), fill=(255, 255, 255))
    draw.text((48, 756), 'PSNR 32.84 dB · SSIM 0.961', font=f_sub, fill=(125, 211, 252))
    draw.text((48, 792), 'No custom shaders · Stock browser', font=f_sub, fill=(186, 230, 253))

    draw.rounded_rectangle([40, 892, w - 40, 965], radius=24, fill=(37, 99, 235))
    draw.text((112, 914), 'VIEW IN AR ON TABLE', font=_load_font(24, bold=True), fill=(255, 255, 255))
    return img


def make_printed_menu_spread(w: int = 1024, h: int = 1024) -> Image.Image:
    """Two-page open flat Italian menu texture: left=typography menu, right=flat photos."""
    img = Image.new('RGB', (w, h), (247, 242, 232))
    draw = ImageDraw.Draw(img)

    # Subtle paper border & center crease
    draw.rectangle([24, 24, w // 2 - 20, h - 24], outline=(180, 152, 98), width=3)
    draw.rectangle([w // 2 + 20, 24, w - 24, h - 24], outline=(180, 152, 98), width=3)
    for dx in range(-8, 9):
        shade = 230 - abs(dx) * 3
        draw.line([(w // 2 + dx, 0), (w // 2 + dx, h)], fill=(shade, shade - 5, shade - 14))

    f_hdr = _load_font(44, bold=True)
    f_sec = _load_font(26, bold=True)
    f_item = _load_font(24, bold=True)
    f_desc = _load_font(19, bold=False)

    # Left page typography
    draw.text((64, 70), 'LA TAVOLA', font=f_hdr, fill=(24, 34, 62))
    draw.text((64, 126), 'RISTORANTE ITALIANO · MENU', font=f_desc, fill=(140, 90, 42))
    draw.line([(64, 168), (w // 2 - 64, 168)], fill=(180, 152, 98), width=2)

    items = [
        ('01 · RIGATONI AL RAGÙ', '€18', 'Slow-simmered San Marzano tomato sauce, basil, mozzarella'),
        ('02 · PIZZA NAPOLETANA', '€21', 'Wood-fired sourdough crust, fior di latte, pepperoni'),
        ('03 · CLUB CLASSICO', '€16', 'Toasted sourdough layers, crisp greens, vine tomato, cheddar'),
        ('04 · TIRAMISÙ CLASSICO', '€11', 'Espresso mascarpone sponge dusted in dark cocoa'),
    ]
    y_cur = 215
    for title, price, desc in items:
        draw.text((64, y_cur), title, font=f_item, fill=(20, 28, 48))
        draw.text((w // 2 - 110, y_cur), price, font=f_item, fill=(184, 29, 36))
        draw.text((64, y_cur + 36), desc[:44], font=f_desc, fill=(85, 92, 108))
        if len(desc) > 44:
            draw.text((64, y_cur + 62), desc[44:], font=f_desc, fill=(85, 92, 108))
        draw.line([(64, y_cur + 106), (w // 2 - 64, y_cur + 106)], fill=(224, 215, 198), width=1)
        y_cur += 140

    draw.text((64, h - 90), 'Static text & flat 2D pricing cards — no 3D depth.', font=f_desc, fill=(130, 130, 140))

    # Right page: flat 2D menu photos & static callouts
    rx0, rx1 = w // 2 + 56, w - 56
    draw.text((rx0, 70), 'CHEF HIGHLIGHTS', font=f_sec, fill=(24, 34, 62))
    draw.text((rx0, 108), '2D Print Preview Only', font=f_desc, fill=(184, 29, 36))

    # Flat illustration photo 1 (pizza)
    draw.rounded_rectangle([rx0, 160, rx1, 500], radius=16, fill=(235, 228, 214), outline=(190, 175, 150), width=2)
    pcx, pcy = (rx0 + rx1) // 2, 315
    draw.ellipse([pcx - 115, pcy - 115, pcx + 115, pcy + 115], fill=(205, 134, 58))
    draw.ellipse([pcx - 92, pcy - 92, pcx + 92, pcy + 92], fill=(215, 68, 40))
    draw.ellipse([pcx - 80, pcy - 80, pcx + 80, pcy + 80], fill=(242, 212, 124))
    for px, py in [(-40, -25), (36, -32), (-32, 34), (42, 28), (4, -2)]:
        draw.ellipse([pcx + px - 18, pcy + py - 18, pcx + px + 18, pcy + py + 18], fill=(176, 40, 34))
    draw.text((rx0 + 20, 456), 'Signature Pizza (2D Print Crop)', font=f_desc, fill=(55, 65, 81))

    # Flat illustration photo 2 (pasta)
    draw.rounded_rectangle([rx0, 535, rx1, 885], radius=16, fill=(235, 228, 214), outline=(190, 175, 150), width=2)
    bcx, bcy = (rx0 + rx1) // 2, 695
    draw.ellipse([bcx - 110, bcy - 95, bcx + 110, bcy + 95], fill=(64, 72, 88))
    draw.ellipse([bcx - 88, bcy - 74, bcx + 88, bcy + 74], fill=(195, 52, 32))
    for ox, oy, ang in [(-35, -20, 20), (22, -25, -30), (-15, 24, 45), (35, 18, -15), (0, 0, 10)]:
        draw.rounded_rectangle([bcx + ox - 28, bcy + oy - 12, bcx + ox + 28, bcy + oy + 12], radius=8, fill=(235, 185, 90))
    draw.text((rx0 + 20, 840), 'Rigatoni al Ragù (No Viewpoint Orbit)', font=f_desc, fill=(55, 65, 81))

    draw.text((rx0, h - 90), 'Static Menu: Zero depth · Zero spatial scale', font=f_desc, fill=(130, 130, 140))
    return img


def make_archival_paper_back(size: int = 512) -> Image.Image:
    """Warm slightly textured cotton archival paper for physical page reverse and trimmed edges."""
    rng = np.random.default_rng(909)
    fiber = rng.normal(0.0, 3.0, (size, size, 1))
    base = np.array([245.0, 243.0, 238.0], dtype=np.float32) + fiber
    return Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), mode='RGB')


def make_brass_textures(size: int = 512):
    """Antique museum gold/brass micro-brushed patina matching reference balance scale."""
    rng = np.random.default_rng(314)
    y, x = np.mgrid[0:size, 0:size]
    patina = 0.06 * np.sin(x * 0.05) * np.cos(y * 0.07) + rng.normal(0.0, 0.03, (size, size))
    r = np.clip(218 * (1 + patina), 165, 242)
    g = np.clip(174 * (1 + patina), 125, 200)
    b = np.clip(74 * (1 + patina), 45, 100)
    alb = Image.fromarray(np.stack([r, g, b], axis=-1).astype(np.uint8), mode='RGB')
    orm = make_orm_image(
        np.clip(0.88 + patina, 0.65, 1.0),
        np.clip(0.24 - patina * 0.5, 0.16, 0.36),
        np.full((size, size), 0.92),
    )
    norm = height_to_normal(0.5 + patina, 1.2)
    return alb, orm, norm
