# Herramientas de dibujo del video de bienvenida (1080x1920). Las escenas están en bienvenida.py.
import sys, os, math, subprocess, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS = 1080, 1920, 30
REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'cartas') + '/'
OUT = os.environ.get('SALIDA', '/tmp/bienvenida/esc/')
LOOK = os.environ.get('LOOK', '/tmp/bienvenida/look/')
os.makedirs(OUT, exist_ok=True)
GF = '/usr/share/fonts/truetype/google-fonts/ofl/'
F_ANTON = GF + 'anton/Anton-Regular.ttf'
F_SPEECH = GF + 'crimsontext/CrimsonText-SemiBold.ttf'
F_SPEECH_I = GF + 'crimsontext/CrimsonText-SemiBoldItalic.ttf'
GOLD = (236, 208, 156)
GOLD2 = (198, 155, 96)
CREAM = (243, 234, 217)

_fc = {}
def font(path, size):
    k = (path, size)
    if k not in _fc: _fc[k] = ImageFont.truetype(path, size)
    return _fc[k]

def clamp(x, a=0, b=1): return max(a, min(b, x))
def ease(x): x = clamp(x); return x * x * (3 - 2 * x)
def eout(x): x = clamp(x); return 1 - (1 - x) ** 3
def back(x):
    x = clamp(x); c = 1.6
    return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2
def lerp(a, b, t): return a + (b - a) * t

# ---------- recursos ----------
def rounded(img, r):
    img = img.convert('RGBA')
    m = Image.new('L', img.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, img.size[0] - 1, img.size[1] - 1], r, fill=255)
    a = img.getchannel('A')
    from PIL import ImageChops
    img.putalpha(ImageChops.multiply(a, m))
    return img

CARD_W = 210
_cards = {}
def card(name, w=CARD_W):
    k = (name, w)
    if k not in _cards:
        im = Image.open(REPO + name + '.webp').convert('RGBA')
        h = round(im.size[1] * w / im.size[0])
        im = im.resize((w, h), Image.LANCZOS)
        if name.startswith('don-'): im = rounded(im, int(w * 0.05))
        _cards[k] = im
    return _cards[k]

_shadow = {}
def shadow_for(im):
    k = im.size
    if k not in _shadow:
        pad = 40
        s = Image.new('RGBA', (k[0] + pad * 2, k[1] + pad * 2), (0, 0, 0, 0))
        ImageDraw.Draw(s).rounded_rectangle([pad, pad, pad + k[0], pad + k[1]], 14, fill=(0, 0, 0, 150))
        _shadow[k] = s.filter(ImageFilter.GaussianBlur(14))
    return _shadow[k]

def put(frame, im, cx, cy, scale=1.0, angle=0.0, alpha=1.0, shadow=True):
    if alpha <= 0.01: return
    if abs(scale - 1) > 0.002:
        im = im.resize((max(1, round(im.size[0] * scale)), max(1, round(im.size[1] * scale))), Image.BILINEAR)
    if shadow:
        sh = shadow_for(im)
        if angle: sh = sh.rotate(angle, resample=Image.BILINEAR, expand=True)
        if alpha < 1: sh = fade(sh, alpha)
        frame.alpha_composite(sh, (int(cx - sh.size[0] / 2 + 8), int(cy - sh.size[1] / 2 + 14)))
    if angle: im = im.rotate(angle, resample=Image.BICUBIC, expand=True)
    if alpha < 1: im = fade(im, alpha)
    frame.alpha_composite(im, (int(cx - im.size[0] / 2), int(cy - im.size[1] / 2)))

def fade(im, a):
    im = im.copy()
    im.putalpha(im.getchannel('A').point(lambda v: int(v * a)))
    return im

def radial(size, inner, outer, center=None, rad=None, power=1.0):
    w, h = size
    small = Image.new('RGB', (w // 8, h // 8))
    px = small.load()
    cx, cy = (center or (w / 2, h / 2))
    cx /= 8; cy /= 8
    R = (rad or math.hypot(w, h) / 2) / 8
    for y in range(small.size[1]):
        for x in range(small.size[0]):
            d = clamp(math.hypot(x - cx, y - cy) / R) ** power
            px[x, y] = tuple(int(lerp(inner[i], outer[i], d)) for i in range(3))
    return small.resize((w, h), Image.BICUBIC).convert('RGBA')

BG_DARK = radial((W, H), (58, 40, 18), (10, 9, 8), center=(W / 2, H * 0.36), rad=1150, power=0.9)

def felt_bg():
    bg = radial((W, H), (32, 44, 36), (9, 12, 10), center=(W / 2, H * 0.4), rad=1200)
    x0, y0, x1, y1 = 60, 230, W - 60, 1110
    wood = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(wood)
    d.rounded_rectangle([x0 - 22, y0 - 22, x1 + 22, y1 + 22], 70, fill=(59, 41, 30, 255))
    d.rounded_rectangle([x0 - 22, y0 - 22, x1 + 22, y1 + 22], 70, outline=(193, 154, 91, 120), width=3)
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle([x0 - 10, y0 + 10, x1 + 30, y1 + 50], 70, fill=(0, 0, 0, 170))
    bg.alpha_composite(sh.filter(ImageFilter.GaussianBlur(25)))
    bg.alpha_composite(wood)
    felt = radial((x1 - x0, y1 - y0), (36, 107, 76), (12, 57, 41), rad=620, power=1.2)
    m = Image.new('L', felt.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, felt.size[0] - 1, felt.size[1] - 1], 52, fill=255)
    felt.putalpha(m)
    # textura de paño
    noise = Image.effect_noise(felt.size, 18).convert('L')
    tex = Image.merge('RGBA', [noise, noise, noise, noise.point(lambda v: 14)])
    felt.alpha_composite(tex)
    felt.putalpha(m)
    bg.alpha_composite(felt, (x0, y0))
    d = ImageDraw.Draw(bg)
    f = font(F_ANTON, 26)
    txt = 'M E S A'
    tw = d.textlength(txt, font=f)
    return bg

BG_FELT = felt_bg()

# Polvo dorado que flota
random.seed(4)
DUST = [(random.uniform(0, W), random.uniform(0, H), random.uniform(1.5, 4.5), random.uniform(8, 30), random.uniform(0, 6.28)) for _ in range(70)]
def dust(frame, T, strength=1.0):
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    for x, y, r, sp, ph in DUST:
        yy = (y - sp * T) % H
        xx = x + 14 * math.sin(T * 0.6 + ph)
        a = int((90 + 80 * math.sin(T * 1.7 + ph)) * strength)
        d.ellipse([xx - r, yy - r, xx + r, yy + r], fill=(255, 214, 140, max(0, a)))
    frame.alpha_composite(ov)

def rays(frame, cx, cy, T, alpha=1.0, color=(255, 200, 110)):
    ov = Image.new('RGBA', (W // 2, H // 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    c = (cx / 2, cy / 2)
    for i in range(14):
        a0 = T * 0.12 + i * 2 * math.pi / 14
        a1 = a0 + 0.12
        R = 900
        d.polygon([c, (c[0] + R * math.cos(a0), c[1] + R * math.sin(a0)), (c[0] + R * math.cos(a1), c[1] + R * math.sin(a1))], fill=color + (int(34 * alpha),))
    ov = ov.filter(ImageFilter.GaussianBlur(10)).resize((W, H), Image.BILINEAR)
    m = radial((W, H), (255, 255, 255), (0, 0, 0), center=(cx, cy), rad=800).getchannel('R')
    from PIL import ImageChops
    ov.putalpha(ImageChops.multiply(ov.getchannel('A'), m))
    frame.alpha_composite(ov)

def glow(frame, cx, cy, r, color, a):
    ov = Image.new('RGBA', (W // 4, H // 4), (0, 0, 0, 0))
    ImageDraw.Draw(ov).ellipse([(cx - r) / 4, (cy - r) / 4, (cx + r) / 4, (cy + r) / 4], fill=color + (int(255 * a),))
    ov = ov.filter(ImageFilter.GaussianBlur(r / 10)).resize((W, H), Image.BILINEAR)
    frame.alpha_composite(ov)

# ---------- globo de diálogo ----------
def wrap(d, text, f, maxw):
    words, lines, cur = text.split(' '), [], ''
    for w_ in words:
        t = (cur + ' ' + w_).strip()
        if d.textlength(t, font=f) <= maxw: cur = t
        else: lines.append(cur); cur = w_
    lines.append(cur)
    return lines

def bubble(frame, text, t, dur, y=1360, cps=34):
    """Globo de Don con texto que se escribe. t = tiempo desde que aparece."""
    if t < 0 or t > dur: return
    a = ease(t / 0.25) * (1 - ease((t - (dur - 0.25)) / 0.25))
    if a <= 0: return
    ov = Image.new('RGBA', (W, 560), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    f = font(F_SPEECH, 62)
    lines = wrap(d, text, f, W - 230)
    lh = 76
    bh = 110 + lh * len(lines)
    x0, x1 = 70, W - 70
    top = 40
    sh = Image.new('RGBA', ov.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle([x0, top + 14, x1, top + bh + 14], 34, fill=(0, 0, 0, 160))
    ov.alpha_composite(sh.filter(ImageFilter.GaussianBlur(16)))
    d = ImageDraw.Draw(ov)
    d.rounded_rectangle([x0, top, x1, top + bh], 34, fill=(245, 234, 212, 250), outline=(185, 149, 94, 255), width=5)
    # etiqueta con el nombre
    fn = font(F_ANTON, 34)
    lab = 'DON BARAJÓN'
    lw = d.textlength(lab, font=fn)
    d.rounded_rectangle([x0 + 40, top - 26, x0 + 40 + lw + 44, top + 26], 26, fill=(23, 18, 12, 255), outline=(198, 155, 96, 255), width=3)
    d.text((x0 + 62, top - 23), lab, font=fn, fill=GOLD)
    # texto que se escribe
    shown = int(max(0, t - 0.1) * cps)
    y0 = top + 52
    n = 0
    for ln in lines:
        part = ln[: max(0, shown - n)]
        n += len(ln) + 1
        d.text((x0 + 55, y0), part, font=f, fill=(33, 24, 15, 255))
        y0 += lh
    ov = fade(ov, a)
    frame.alpha_composite(ov, (0, int(y + 18 * (1 - a))))

def say(frame, T, lines, y=1360):
    """lines = [(inicio, fin, texto)]"""
    for s, e, txt in lines:
        bubble(frame, txt, T - s, e - s, y=y)

def text_center(frame, txt, y, f, fill, a=1.0, shadow=True, stroke=0, stroke_fill=None, scale=1.0):
    if a <= 0: return
    tmp = Image.new('RGBA', (W, f.size * 2 + 40), (0, 0, 0, 0))
    d = ImageDraw.Draw(tmp)
    tw = d.textlength(txt, font=f)
    if shadow:
        d.text((W / 2 - tw / 2 + 4, 26), txt, font=f, fill=(0, 0, 0, 170), stroke_width=stroke, stroke_fill=(0, 0, 0, 170))
        tmp = tmp.filter(ImageFilter.GaussianBlur(5)); d = ImageDraw.Draw(tmp)
    d.text((W / 2 - tw / 2, 20), txt, font=f, fill=fill, stroke_width=stroke, stroke_fill=stroke_fill)
    if scale != 1:
        tmp = tmp.resize((int(W * scale), int(tmp.size[1] * scale)), Image.BILINEAR)
    tmp = fade(tmp, a)
    frame.alpha_composite(tmp, (int(W / 2 - tmp.size[0] / 2), int(y - tmp.size[1] / 2)))

def popup(frame, txt, t, y, size=120, color=(255, 228, 168), dur=1.4):
    if t < 0 or t > dur: return
    k = t / dur
    sc = 0.5 + 0.65 * eout(k / 0.25) if k < 0.25 else 1.15 - 0.1 * (k - 0.25)
    a = ease(k / 0.15) * (1 - ease((k - 0.75) / 0.25))
    glow(frame, W / 2, y, 260, (230, 169, 78), 0.45 * a)
    text_center(frame, txt, y, font(F_ANTON, size), color + (255,), a=a, scale=sc, stroke=3, stroke_fill=(90, 50, 10, 255))

def star(d, cx, cy, r, fill, outline=None, width=0):
    pts = []
    for i in range(10):
        ang = -math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * 0.45
        pts.append((cx + rr * math.cos(ang), cy + rr * math.sin(ang)))
    d.polygon(pts, fill=fill, outline=outline, width=width)

def blackfade(frame, T, dur, fin=0.35, fout=0.35):
    a = max(1 - clamp(T / fin) if fin else 0, clamp((T - (dur - fout)) / fout) if fout else 0)
    if a > 0:
        frame.alpha_composite(Image.new('RGBA', (W, H), (0, 0, 0, int(255 * a))))

