#!/usr/bin/env python3
"""Arma idioma/en.js (traducciones al inglés, V2.80) a partir de los archivos de esta carpeta:
  ui-solo.tsv, ui-amigos.tsv  textos de la pantalla: «español<TAB>inglés», uno por línea (líneas con # se ignoran)
  don.tsv                     frases de Don (sin el nombre del jugador) y mensajes del día
  reglas.js                   reglas para textos con números, nombres o cartas
  ayuda.js                    la Ayuda completa en inglés (misma forma que HELP_ES de index.html)
Uso (desde la carpeta del repositorio):  python3 idioma/fuente/construir.py"""
import json, os
AQUI = os.path.dirname(os.path.abspath(__file__))
SAL = os.path.join(AQUI, '..', 'en.js')

def tsv(nombre):
    d = {}
    p = os.path.join(AQUI, nombre)
    if not os.path.exists(p): return d
    for n, l in enumerate(open(p, encoding='utf-8'), 1):
        l = l.rstrip('\n')
        if not l.strip() or l.startswith('#'): continue
        if l.count('\t') != 1: raise SystemExit(f'{nombre}:{n}: hace falta un solo TAB: {l[:60]}')
        a, b = l.split('\t')
        a = ' '.join(a.split())
        if a in d and d[a] != b: raise SystemExit(f'{nombre}:{n}: repetido con otra traducción: {a[:60]}')
        d[a] = b
    return d

ui = {}
for f in ('ui-solo.tsv', 'ui-amigos.tsv'):
    for k, v in tsv(f).items():
        if k in ui and ui[k] != v: raise SystemExit(f'{f}: «{k}» ya tiene otra traducción')
        ui[k] = v
don = tsv('don.tsv')
reglas = open(os.path.join(AQUI, 'reglas.js'), encoding='utf-8').read().strip()
ayuda = open(os.path.join(AQUI, 'ayuda.js'), encoding='utf-8').read().strip()
quitar = lambda s: '\n'.join(l for l in s.split('\n') if not l.startswith('//'))
js = ('/* CUARENTA · Don Barajón — traducciones al inglés (V2.80). ARCHIVO GENERADO: no se edita a mano.\n'
      '   Se arma con «python3 idioma/fuente/construir.py» desde idioma/fuente/ (ui-*.tsv, don.tsv, reglas.js, ayuda.js). */\n'
      'window.IDIOMA_EN={\n'
      'exact:' + json.dumps(ui, ensure_ascii=False, indent=0) + ',\n'
      'don:' + json.dumps(don, ensure_ascii=False, indent=0) + ',\n'
      'rules:' + quitar(reglas) + ',\n'
      'help:' + quitar(ayuda) + '\n'
      '};\n')
open(SAL, 'w', encoding='utf-8').write(js)
print('idioma/en.js:', len(ui), 'textos,', len(don), 'frases de Don,', reglas.count('[/^'), 'reglas,', len(js.encode()) // 1024, 'KB')
