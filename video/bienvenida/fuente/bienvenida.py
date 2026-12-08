# Bienvenida de Don Barajón: escenas y línea de tiempo.
# Uso:  python3 bienvenida.py todo        -> escenas + guion.json + bienvenida.mp4 (baja resolución, con música)
#       python3 bienvenida.py cuadros s3:2.0 s5:6.1   -> cuadros de prueba
# Cada frase tiene un tiempo estimado (letras / VEL). El reproductor (index.html) usa guion.json para que
# la voz del celular diga cada frase; si la voz va más lenta, pausa el video hasta que termine.
import sys, os, json, subprocess, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dibujo import *

VOZ = os.environ.get('VOZ_DON') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'voz')   # grabaciones de Don (voz_don.py)
VEL = 17.0          # letras por segundo de la voz (aprox., con velocidad 1.15)
HUECO = 0.12        # pausa entre frases

def don_hash(s):  # igual que huella() de voz.js y donHash() de Solo
    import re
    b = re.sub(r'\s+', ' ', str(s).strip()).encode('utf-8')
    a, c = 0x811c9dc5, 0x9747b28c
    for x in b:
        a = ((a ^ x) * 0x01000193) & 0xFFFFFFFF
        c = ((c ^ x) * 0x01000193) & 0xFFFFFFFF
    return '%08x%08x' % (a, c)

def archivo_voz(hab): return os.path.join(VOZ, don_hash(hab) + '.mp3')

def dur_audio(p):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], capture_output=True, text=True)
    return float(r.stdout.strip())

# Con la grabación de Don, la frase dura lo que dura el audio; sin ella, se estima.
def est(txt, hab=None):
    p = archivo_voz(hab or txt)
    if os.path.exists(p): return dur_audio(p) + 0.1
    return len(txt) / VEL + 0.25

# (texto en pantalla, texto hablado o None = igual)
ESCENAS = [
    ('s1', 0.4, 0.3, [("¡Buenas, buenas! Qué gusto tenerle en mi mesa. Yo soy Don Barajón.", None)]),
    ('s2', 0.25, 0.25, [("Esto es el Cuarenta: nació en Ecuador y se juega donde haya buenos amigos y una baraja.", None)]),
    ('s3', 0.25, 0.45, [("Es sencillo: bota una carta y levanta las iguales…", None),
                        ("…o las que sumen lo mismo.", "o las que sumen lo mismo.")]),
    ('s4', 0.25, 0.25, [("Las caídas y las limpias dan puntos,", None),
                        ("y el primero que llega a 40, gana.", "y el primero que llega a cuarenta, gana."),
                        ("Lo demás se lo voy enseñando sobre la marcha.", None)]),
    ('s5', 0.25, 0.3, [("Cada partida que me gane le da estrellas.", None),
                       ("Con ellas se lleva el As de Bronce, luego el de Plata…", None),
                       ("…y el de Oro, si es que puede.", "y el de Oro, si es que puede.")]),
    ('s6', 0.25, 0.5, [("Y cuando quiera, invite a sus amigos: de dos o de cuatro.", None)]),
    ('s7', 0.25, 1.4, [("¡Siéntese, que ya reparto!", None)]),
]

def tiempos(esc):
    nombre, lead, tail, lineas = esc
    t, out = lead, []
    for txt, hab in lineas:
        d = est(txt, hab)
        out.append((t, t + d, txt, hab or txt))
        t += d + HUECO
    return out, t - HUECO + tail

TL = {e[0]: tiempos(e) for e in ESCENAS}
def L(nombre, i): return TL[nombre][0][i][0]

def decir(f, T, nombre, y=1360):
    lineas, dur = TL[nombre]
    for i, (s, e, txt, _) in enumerate(lineas):
        cps = len(txt) / max(0.6, (e - s) * 0.75)
        if i == len(lineas) - 1: e = dur + 0.3   # la última frase se queda hasta el final de la escena
        if s <= T <= e + 0.05:
            bubble(f, txt, T - s, e - s + 0.05, y=y, cps=cps)

# ---------------- escenas ----------------
def s1(T):
    f = BG_DARK.copy()
    rays(f, W / 2, 700, T, alpha=ease(T / 1.0))
    glow(f, W / 2, 700, 420, (255, 190, 90), 0.25 * ease(T / 0.8))
    dust(f, T)
    put(f, card('don-barajon-oro', 460), W / 2, 700 + 10 * math.sin(T * 1.6), scale=lerp(0.86, 1, eout(T / 1.2)), alpha=ease(T / 0.7))
    text_center(f, 'CUARENTA', 210, font(F_ANTON, 120), GOLD + (255,), a=ease((T - 0.2) / 0.5))
    decir(f, T, 's1')
    return f

def s2(T):
    f = BG_FELT.copy()
    dust(f, T, 0.5)
    names = ['A.0', '7.1', 'K.3', '3.2', 'Q.1', '5.0', 'J.2', '2.3', '6.1', '4.0']
    for i, nm in enumerate(names):
        tt = (T - 0.15 - i * 0.1) / 0.55
        if tt <= 0: continue
        k = back(tt)
        ang = -50 + 100 * i / (len(names) - 1)
        tx = W / 2 + 470 * math.sin(math.radians(ang)); ty = 1160 - 470 * math.cos(math.radians(ang))
        put(f, card(nm, 170), lerp(W / 2, tx, k), lerp(1060, ty, k), angle=-ang * k + 2 * math.sin(T + i), alpha=ease(tt * 3))
    decir(f, T, 's2')
    return f

def s3(T):
    f = BG_FELT.copy()
    dust(f, T, 0.4)
    a0, a1 = L('s3', 0), L('s3', 1)
    p1, g1 = (T - (a0 + 1.0)) / 0.6, (T - (a0 + 2.3)) / 0.55
    p2, g2 = (T - a1) / 0.6, (T - (a1 + 1.4)) / 0.55
    HY = 1205
    hand = ['4.1', '5.2', 'K.0', '7.3', 'Q.2']
    hx = [W / 2 + (i - 2) * 150 for i in range(5)]
    table = {'4c': ('4.2', 300, 560), '2s': ('2.0', 560, 720), '3h': ('3.1', 790, 720)}
    pile = (W - 150, 330)
    def gather(x, y, g):
        k = ease(g)
        return lerp(x, pile[0], k), lerp(y, pile[1], k), 1 - 0.5 * k, 1 - ease((g - 0.7) / 0.3)
    for key, (nm, x, y) in table.items():
        g = g1 if key == '4c' else g2
        if g > 0:
            x, y, sc, a = gather(x, y, g); put(f, card(nm, 180), x, y, scale=sc, alpha=a)
        else:
            put(f, card(nm, 180), x, y)
    for i, nm in enumerate(hand):
        x, y, ang, sc, a = hx[i], HY + 40, (i - 2) * 5, 0.85, 1
        if i == 0 and p1 > 0:
            k = eout(p1); x = lerp(hx[0], 380, k); y = lerp(HY + 40, 600, k); ang = lerp(-10, 6, k); sc = lerp(0.85, 1, k)
            if g1 > 0: x, y, s2_, a = gather(x, y, g1); sc *= s2_
        if i == 1 and p2 > 0:
            k = eout(p2); x = lerp(hx[1], 675, k); y = lerp(HY + 40, 600, k); ang = lerp(-5, -3, k); sc = lerp(0.85, 1, k)
            if g2 > 0: x, y, s2_, a = gather(x, y, g2); sc *= s2_
        put(f, card(nm, 180), x, y, scale=sc, angle=ang, alpha=a)
    popup(f, 'IGUAL', T - (a0 + 1.5), 420, size=90, dur=1.0)
    popup(f, '2 + 3 = 5', T - (a1 + 0.5), 420, size=110, dur=1.4)
    decir(f, T, 's3')
    return f

def s4(T):
    f = BG_FELT.copy()
    dust(f, T, 0.4)
    a0, a1 = L('s4', 0), L('s4', 1)
    tr, tp, tg = 0.05, a0 + 0.35, a0 + 1.5
    if T < tg:
        k = eout((T - tr) / 0.5)
        put(f, card('6.0', 190), lerp(W / 2, 470, k), lerp(120, 650, k), angle=lerp(30, -4, k), alpha=ease((T - tr) / 0.2))
        kk = eout((T - tp) / 0.5)
        put(f, card('6.1', 190), lerp(W / 2, 620, kk), lerp(1400, 660, kk), angle=lerp(-10, 5, kk), alpha=ease((T - tp) / 0.2))
    else:
        g = ease((T - tg) / 0.45)
        put(f, card('6.0', 190), lerp(470, W - 150, g), lerp(650, 330, g), scale=1 - 0.5 * g, alpha=1 - g, angle=-4)
        put(f, card('6.1', 190), lerp(620, W - 150, g), lerp(660, 330, g), scale=1 - 0.5 * g, alpha=1 - g, angle=5)
    popup(f, '¡CAÍDA!  +2', T - (a0 + 0.8), 520, size=110, dur=1.2)
    popup(f, '¡LIMPIA!  +2', T - (a0 + 1.7), 700, size=110, dur=1.2)
    tc = a1 + 0.3
    m = (T - tc) / 1.3
    if m > 0:
        _, dur = TL['s4']
        val = int(lerp(4, 40, ease(m)))
        a = ease(m * 3) * (1 - ease((T - (dur - 0.5)) / 0.3))
        sc = 1 + 0.12 * math.sin(clamp((T - tc - 1.3) / 0.4) * math.pi)
        glow(f, W / 2, 660, 300, (230, 169, 78), 0.35 * a * (0.5 + 0.5 * clamp(T - tc - 1.3)))
        text_center(f, str(val), 640, font(F_ANTON, 300), GOLD + (255,), a=a, scale=sc, stroke=4, stroke_fill=(70, 40, 10, 255))
        text_center(f, 'PUNTOS', 860, font(F_ANTON, 60), (217, 203, 168, 230), a=a)
    decir(f, T, 's4')
    return f

METAL = {'bronce': ((184, 104, 48), 'AS DE BRONCE'), 'plata': ((214, 214, 222), 'AS DE PLATA'), 'oro': ((255, 214, 64), 'AS DE ORO')}
_ace = {}
def ace(metal, w=240):
    if metal in _ace: return _ace[metal]
    col = METAL[metal][0]
    base = card('A.1', w)
    fr = Image.new('RGBA', (w + 28, base.size[1] + 28), (0, 0, 0, 0))
    d = ImageDraw.Draw(fr)
    d.rounded_rectangle([0, 0, fr.size[0] - 1, fr.size[1] - 1], 22, fill=tuple(int(c * 0.45) for c in col) + (255,))
    d.rounded_rectangle([4, 4, fr.size[0] - 5, fr.size[1] - 5], 19, outline=col + (255,), width=5)
    fr.alpha_composite(base, (14, 14))
    ImageDraw.Draw(fr).rounded_rectangle([12, 12, fr.size[0] - 13, fr.size[1] - 13], 14, outline=col + (255,), width=3)
    _ace[metal] = fr
    return fr

def s5(T):
    f = BG_DARK.copy()
    dust(f, T, 0.8)
    a0, a1, a2 = L('s5', 0), L('s5', 1), L('s5', 2)
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    st = [a0 + 0.9 + i * 0.3 for i in range(5)]
    for i in range(5):
        cx = W / 2 + (i - 2) * 170
        star(d, cx, 330, 62, (60, 48, 30, 255), outline=(150, 120, 70, 255), width=3)
        on = (T - st[i]) / 0.3
        if on > 0: star(d, cx, 330, 62 * back(on), (255, 210, 100, 255), outline=(255, 240, 190, 255), width=3)
    for i in range(5):
        on = (T - st[i]) / 0.3
        if 0 < on < 2.5: glow(f, W / 2 + (i - 2) * 170, 330, 130, (255, 200, 90), 0.5 * (1 - clamp(on / 2.5)))
    f.alpha_composite(ov)
    xs = {'bronce': 230, 'plata': W / 2, 'oro': W - 230}
    starts = {'bronce': a1 + 1.6, 'plata': a1 + 2.8, 'oro': a2 + 0.4}
    for m in ['bronce', 'plata', 'oro']:
        tt = (T - starts[m]) / 0.55
        if tt <= 0: continue
        col = METAL[m][0]
        if m == 'oro':
            glow(f, xs[m], 800, 300, (255, 196, 80), 0.45 * ease(tt) * (0.8 + 0.2 * math.sin(T * 4)))
            rays(f, xs[m], 800, T, alpha=ease(tt) * 0.9, color=(255, 210, 120))
        put(f, ace(m), xs[m], 800 - 60 * (1 - ease(tt)), scale=0.6 + 0.4 * back(tt), alpha=ease(tt * 2), angle=(1 - ease(tt)) * 12)
        fl = font(F_ANTON, 46)
        tmp = Image.new('RGBA', (360, 80), (0, 0, 0, 0))
        dd = ImageDraw.Draw(tmp)
        tw = dd.textlength(METAL[m][1], font=fl)
        dd.text((180 - tw / 2, 10), METAL[m][1], font=fl, fill=col + (255,))
        f.alpha_composite(fade(tmp, ease((tt - 0.5) * 2)), (int(xs[m] - 180), 1040))
    decir(f, T, 's5')
    return f

def person(d, cx, cy, s, col, fill):
    d.ellipse([cx - 34 * s, cy - 92 * s, cx + 34 * s, cy - 24 * s], fill=fill, outline=col, width=5)
    d.rounded_rectangle([cx - 62 * s, cy - 14 * s, cx + 62 * s, cy + 70 * s], 50 * s, fill=fill, outline=col, width=5)

def s6(T):
    f = BG_FELT.copy()
    dust(f, T, 0.4)
    a0 = L('s6', 0)
    A = (236, 208, 156); B = (128, 200, 160)
    t2, t4 = a0 + 2.5, a0 + 3.2
    seats = [(W / 2, 1000, '1', A, 0.2), (W / 2, 440, '2', B, 0.4), (200, 720, '3', A, t4 - 0.1), (W - 200, 720, '4', B, t4 + 0.1)]
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for x, y, num, col, s0 in seats:
        tt = (T - s0) / 0.45
        if tt <= 0: continue
        s = back(tt)
        lay = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        dl = ImageDraw.Draw(lay)
        person(dl, x, y, 1.7 * s, col, (20, 30, 24, 235))
        fn = font(F_ANTON, 44)
        dl.ellipse([x + 60, y - 175, x + 130, y - 105], fill=col)
        tw = dl.textlength(num, font=fn)
        dl.text((x + 95 - tw / 2, y - 172), num, font=fn, fill=(20, 20, 20))
        ov.alpha_composite(fade(lay, ease(tt * 2)))
    f.alpha_composite(ov)
    text_center(f, 'DE 2', 700, font(F_ANTON, 130), GOLD + (255,), a=ease((T - t2) / 0.25) * (1 - ease((T - t4 + 0.15) / 0.2)))
    text_center(f, 'DE 4', 700, font(F_ANTON, 130), GOLD + (255,), a=ease((T - t4) / 0.25), scale=1 + 0.05 * math.sin(clamp((T - t4) / 0.5) * math.pi))
    decir(f, T, 's6')
    return f

def s7(T):
    f = BG_DARK.copy()
    rays(f, W / 2, 620, T + 3)
    glow(f, W / 2, 620, 420, (255, 190, 90), 0.25)
    dust(f, T + 10)
    for i, nm in enumerate(['K.1', 'Q.0', 'J.3', '7.2', 'A.0']):
        tt = (T - 0.05 - i * 0.06) / 0.5
        if tt <= 0: continue
        ang = (-56 + 28 * i) * back(tt)
        put(f, card(nm, 190), W / 2 + 300 * math.sin(math.radians(ang)), 780 - 300 * math.cos(math.radians(ang)), angle=-ang, alpha=ease(tt * 2))
    put(f, card('don-barajon-oro', 400), W / 2, 640 + 8 * math.sin(T * 1.6), alpha=ease(T / 0.4))
    decir(f, T, 's7', y=1150)
    bt = (T - (L('s7', 0) + 1.0)) / 0.4
    if bt > 0:
        a = ease(bt)
        pulse = (1 + 0.05 * math.sin(bt * 2)) * back(bt) ** 0.5
        bw, bh = 640, 150
        lay = Image.new('RGBA', (bw + 80, bh + 80), (0, 0, 0, 0))
        dl = ImageDraw.Draw(lay)
        dl.rounded_rectangle([40, 40, 40 + bw, 40 + bh], 26, fill=(198, 155, 96, 255), outline=(255, 230, 180, 255), width=4)
        fb = font(F_ANTON, 80)
        tw = dl.textlength('¡A JUGAR!', font=fb)
        dl.text((40 + bw / 2 - tw / 2, 62), '¡A JUGAR!', font=fb, fill=(23, 18, 12))
        lay = lay.resize((int(lay.size[0] * pulse), int(lay.size[1] * pulse)), Image.BILINEAR)
        glow(f, W / 2, 1640, 380, (230, 169, 78), 0.35 * a)
        f.alpha_composite(fade(lay, a), (int(W / 2 - lay.size[0] / 2), int(1640 - lay.size[1] / 2)))
    return f

# Resolución de salida: ALTA=1 -> 1080x1920 (la del juego); si no, 540x960 (borradores rápidos).
ALTA = os.environ.get('ALTA') == '1'
RES_W, RES_H, CRF = (1080, 1920, '27') if ALTA else (540, 960, '24')

FN = {'s1': s1, 's2': s2, 's3': s3, 's4': s4, 's5': s5, 's6': s6, 's7': s7}

def render(nombre, fin, fout):
    dur = TL[nombre][1]
    n = round(dur * FPS)
    tmp = OUT + nombre + '.tmp.mp4'
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                          '-vf', f'scale={RES_W}:{RES_H}:flags=lanczos', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', CRF, '-pix_fmt', 'yuv420p', tmp], stdin=subprocess.PIPE)
    for i in range(n):
        T = i / FPS
        fr = FN[nombre](T)
        blackfade(fr, T, dur, fin, fout)
        p.stdin.write(fr.convert('RGB').tobytes())
    p.stdin.close()
    if p.wait() == 0: os.replace(tmp, OUT + nombre + '.mp4')
    return n / FPS

def leer_audio(p, sr=44100):
    import numpy as np
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 's16le', '-ac', '2', '-ar', str(sr), '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.int16).reshape(-1, 2).astype(np.float32) / 32768

def mezclar_voz(guion, dur, musica, salida, sr=44100):
    """Pone cada frase de Don en su segundo y baja la música mientras él habla."""
    import numpy as np, wave
    n = int(dur * sr) + sr
    voz = np.zeros((n, 2), np.float32)
    for f in guion:
        a = leer_audio(archivo_voz(f['texto']))
        i = int(f['t'] * sr); e = min(n, i + len(a)); voz[i:e] += a[: e - i]
    m = leer_audio(musica)[:n]
    m = np.pad(m, ((0, n - len(m)), (0, 0)))
    activo = (np.abs(voz).max(1) > 0.01).astype(np.float32)
    k = int(0.25 * sr)
    env = np.convolve(activo, np.ones(k) / k, mode='same')
    m *= (1 - 0.55 * np.clip(env * 3, 0, 1))[:, None]   # la música baja ~55 % con la voz
    mix = voz * 1.0 + m * 0.135   # música al 15 % del original (pedido del dueño: no debe tapar la voz)
    mix /= np.abs(mix).max() / 0.95   # volumen al máximo sin saturar
    mix = mix[: int(dur * sr)]
    with wave.open(salida, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((mix * 32767).astype(np.int16).tobytes())

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); os.makedirs(LOOK, exist_ok=True)
    if sys.argv[1] == 'portada':   # poster.jpg: Don y el título, sin globo (se ve antes de tocar ▶)
        globals()['decir'] = lambda *a, **k: None
        s1(1.6).convert('RGB').save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'poster.jpg'), quality=82)
        sys.exit()
    if sys.argv[1] == 'cuadros':
        for spec in sys.argv[2:]:
            nm, t = spec.split(':')
            FN[nm](float(t)).convert('RGB').save(f'{LOOK}{nm}_{t}.jpg', quality=88)
        sys.exit()
    aqui = os.path.dirname(os.path.abspath(__file__))
    destino = os.path.join(aqui, '..')
    off, guion = 0.0, []
    for i, e in enumerate(ESCENAS):
        nombre = e[0]
        fin = 0.4 if i == 0 else 0.15
        fout = 0.9 if i == len(ESCENAS) - 1 else 0.15
        if 'solo' not in sys.argv or nombre in sys.argv:
            render(nombre, fin, fout)
        for s, ee, txt, hab in TL[nombre][0]:
            guion.append({'t': round(off + s, 2), 'texto': hab})
        off += round(TL[nombre][1] * FPS) / FPS
    json.dump({'duracion': round(off, 2), 'frases': guion}, open(os.path.join(destino, 'guion.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    with open(OUT + 'lista.txt', 'w') as fh:
        for e in ESCENAS: fh.write(f"file '{OUT}{e[0]}.mp4'\n")
    subprocess.run(['python3', os.path.join(aqui, 'musica.py'), str(off), OUT + 'musica.wav'], check=True)
    con_voz = all(os.path.exists(archivo_voz(f['texto'])) for f in guion)
    if con_voz:
        mezclar_voz(guion, off, OUT + 'musica.wav', OUT + 'mezcla.wav')
        audio = OUT + 'mezcla.wav'
    else:
        print('Sin grabaciones de Don (falta voz/): el video sale solo con música.')
        audio = OUT + 'musica.wav'
    gj = json.load(open(os.path.join(destino, 'guion.json'), encoding='utf8'))
    gj['voz_grabada'] = con_voz
    json.dump(gj, open(os.path.join(destino, 'guion.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', OUT + 'lista.txt', '-c', 'copy', OUT + 'solo.mp4'], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', OUT + 'solo.mp4', '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
                    '-c:a', 'aac', '-b:a', '112k', '-shortest', '-movflags', '+faststart', os.path.join(destino, 'bienvenida.mp4')], check=True)
    print('duración', round(off, 2), 's')
