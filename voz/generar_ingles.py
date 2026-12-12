#!/usr/bin/env python3
"""Graba con Fish Audio la voz en inglés de Don Barajón (V2.80): una voz estadounidense, sin acento latino.
Lee voz/catalogo-ingles.json (las frases en inglés que Don dice en Solo, la Ayuda y Amigos; salen de idioma/en.js).
Graba solo las que todavía no tengan archivo en audio/en/ y al final pone sus huellas en audio/en/index.js.
La llave de API NO está aquí: se toma de FISH_AUDIO_API_KEY (si existe) y se pasa a curl por la entrada estándar;
si no existe, el entorno debe inyectarla en las peticiones a api.fish.audio.
Uso (desde la carpeta del repositorio):  python3 voz/generar_ingles.py [--dry]"""
import json, os, re, subprocess, sys, time
AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, '..'))
OUT = os.path.join(RAIZ, 'audio', 'en')
CAT = json.load(open(os.path.join(AQUI, 'catalogo-ingles.json'), encoding='utf-8'))
VOICE = CAT['voz']

def don_hash(s):  # idéntica a huella() de voz.js y donHash() de Solo
    b = re.sub(r'\s+', ' ', str(s).strip()).encode('utf-8')
    a, c = 0x811c9dc5, 0x9747b28c
    for x in b:
        a = ((a ^ x) * 0x01000193) & 0xFFFFFFFF
        c = ((c ^ x) * 0x01000193) & 0xFFFFFFFF
    return '%08x%08x' % (a, c)

def tts(text, path):
    body = json.dumps({'text': text, 'reference_id': VOICE, 'format': 'mp3', 'mp3_bitrate': 64, 'latency': 'normal'})
    llave = os.environ.get('FISH_AUDIO_API_KEY', '').strip()
    conf = 'header = "Authorization: Bearer %s"\n' % llave if llave else ''
    for intento in range(4):
        r = subprocess.run(['curl', '-sS', '-K', '-', '-m', '120', '-o', path, '-w', '%{http_code}', '-X', 'POST', 'https://api.fish.audio/v1/tts',
                            '-H', 'Content-Type: application/json', '-H', 'model: s1', '-d', body], input=conf, capture_output=True, text=True)
        if r.stdout.strip() == '200' and os.path.exists(path) and os.path.getsize(path) > 2000: return True
        time.sleep(2 + intento * 3)
    if os.path.exists(path): os.remove(path)
    return False

def main():
    os.makedirs(OUT, exist_ok=True)
    frases = list(dict.fromkeys(CAT['frases']))
    faltan = [(don_hash(t), t) for t in frases if not os.path.exists(f'{OUT}/{don_hash(t)}.mp3')]
    chars = sum(len(t.encode('utf-8')) for _, t in faltan)
    print('frases en inglés', len(frases), '| por grabar', len(faltan), '| caracteres', chars, '| costo aprox USD', round(chars * 15 / 1e6, 4))
    if '--dry' in sys.argv: return
    fallos = []
    for i, (h, t) in enumerate(faltan):
        if not tts(t, f'{OUT}/{h}.mp3'): fallos.append(t)
        if i % 50 == 49: print('  ...', i + 1, flush=True)
    ids = sorted({don_hash(t) for t in frases if os.path.exists(f'{OUT}/{don_hash(t)}.mp3')})
    open(os.path.join(OUT, 'index.js'), 'w', encoding='utf-8').write(
        "// Voz en inglés de Don Barajón (Fish Audio, voz %s). Lista generada por voz/generar_ingles.py: no editar a mano.\n"
        "window.DON_AUDIO_EN={voice:'%s',ids:'%s'};\n" % (VOICE, VOICE, ','.join(ids)))
    print('grabadas', len(faltan) - len(fallos), '| fallos', len(fallos))
    for t in fallos: print('  FALLO:', t)

main()
