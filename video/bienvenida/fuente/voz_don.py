#!/usr/bin/env python3
"""Graba con Fish Audio (la misma voz de Don Barajón del juego) las frases de la bienvenida que todavía no tengan archivo
en video/bienvenida/voz/, y después arma el video completo (imagen + voz de Don + música).
La llave de API NO está aquí: se toma de la variable de entorno FISH_AUDIO_API_KEY.
Uso (desde la carpeta del repositorio):
    FISH_AUDIO_API_KEY=... python3 video/bienvenida/fuente/voz_don.py          # graba lo que falte y arma el video
    python3 video/bienvenida/fuente/voz_don.py --dry                            # solo lista lo que falta
Necesita curl, ffmpeg y Python con Pillow y numpy."""
import json, os, subprocess, sys, time
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import bienvenida as B

VOICE = 'a61617f5c2e749e2a9f30bdc73678467'   # voz de Don (la misma de amigos/voz/generar_amigos.py)

def tts(text, path):
    body = json.dumps({'text': text, 'reference_id': VOICE, 'format': 'mp3', 'mp3_bitrate': 128, 'latency': 'normal'})
    llave = os.environ.get('FISH_AUDIO_API_KEY', '').strip()
    conf = 'header = "Authorization: Bearer %s"\n' % llave if llave else ''
    for intento in range(4):
        r = subprocess.run(['curl', '-sS', '-K', '-', '-m', '120', '-o', path, '-w', '%{http_code}', '-X', 'POST', 'https://api.fish.audio/v1/tts',
                            '-H', 'Content-Type: application/json', '-H', 'model: s1', '-d', body], input=conf, capture_output=True, text=True)
        if r.stdout.strip() == '200' and os.path.getsize(path) > 2000: return True
        print('  intento', intento + 1, 'falló:', r.stdout.strip(), r.stderr.strip()[:120])
        time.sleep(2 + intento * 3)
    if os.path.exists(path): os.remove(path)
    return False

def main():
    os.makedirs(B.VOZ, exist_ok=True)
    frases = [hab or txt for _, _, _, lineas in B.ESCENAS for txt, hab in lineas]
    faltan = [t for t in frases if not os.path.exists(B.archivo_voz(t))]
    print('frases', len(frases), '| por grabar', len(faltan), '| caracteres', sum(len(t) for t in faltan))
    if '--dry' in sys.argv:
        for t in faltan: print(' -', B.don_hash(t), t)
        return
    fallos = 0
    for t in faltan:
        ok = tts(t, B.archivo_voz(t)); fallos += not ok
        print('ok ' if ok else 'ERROR', t)
    if fallos:
        print('Faltan', fallos, 'grabaciones: no se arma el video.'); sys.exit(1)
    subprocess.run([sys.executable, os.path.join(AQUI, 'bienvenida.py'), 'todo'], check=True)

if __name__ == '__main__':
    main()
