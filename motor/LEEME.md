# Motor del Nivel 4 «Leyenda» y simulador de torneos

El juego Solo (`index.html`) carga `motor/nivel4.js` para el Nivel 4 · Leyenda. El simulador sirve para comparar niveles con miles de partidas.

```
motor/
  reglas.js        Reglas copiadas tal cual del juego (V1.03.29): capturas, escalera, suma y conteo.
  nivel4.js        Nivel 4 «Leyenda». Funciona en el navegador y en Node.
simulador/
  niveles-actuales.js   Niveles 1, 2 y 3 copiados del juego, sin cambios de lógica.
  partida.js            Partida completa entre dos bots (ciclos, ronda, caída, limpia, conteo, 38 y 4 de falta).
  torneo.js             Torneo en paralelo, con los mismos repartos para los dos bots.
```

## Cómo juega el Nivel 4

1. Don **no mira tus cartas**. Arma muchas manos posibles para ti usando solo las cartas que todavía no se han visto.
2. Descarta las manos que no encajan con lo que ya pasó:
   - si reclamaste ronda, tu mano tenía un trío;
   - nadie tenía cuatro iguales (si no, la partida habría terminado);
   - si soltaste una carta sin levantar nada teniendo otra que sí levantaba, esa mano es poco creíble (se acepta solo 1 de cada 4 veces).
3. Con cada mano posible calcula **la sección completa hasta el final**: prueba todas las jugadas de los dos, suponiendo que ambos juegan lo mejor posible.
4. Mide cada jugada en **puntos reales**: caídas, limpias, bono de ronda, 4 de falta, conteo de cartas (exacto en la sección 4) y la posibilidad de llegar a 40.
5. Elige la jugada con mejor promedio. Piensa como máximo 1,2 s, y para antes si la mejor jugada ya está clara.

En el juego el cálculo va por tandas de 30 ms, así que la pantalla no se traba.

## Resultados del torneo (Nivel 4 contra Nivel 3)

Cada par de partidas usa el mismo reparto, con los bots cambiando de asiento.

| Prueba | Partidas | Gana el Nivel 4 | Intervalo 95 % |
|---|---|---|---|
| **Configuración final** | **1000** | **61,5 %** | **58,5 – 64,5 %** |
| Con «38 que no juegan» y «4 de falta» | 200 | 55,5 % | 48,6 – 62,4 % |

Referencia de los niveles actuales (300 partidas cada una): Nivel 3 gana al 2 el 70 % y al 1 el 83 %.

Lo que se aprendió al ajustar:
- **Más tiempo casi no ayuda.** Con 64 manos simuladas en vez de 24 ganó lo mismo (59 % frente a 60 %). La mejora viene de calcular la mano completa, no de pensar más.
- El valor de cada carta para el conteo va mejor entre 0,25 y 0,5. Con 0,1 baja al 52 %.
- Estimar el conteo final con una binomial no rindió mejor que un valor fijo por carta.
- Deducir tus cartas por tus jugadas sumó un poco (de 58,5 % a 59,8 % con los mismos repartos).

## Uso

```bash
cd simulador
node torneo.js 4 3 1000 '{"muestrasFijas":24}'          # Nivel 4 contra Nivel 3
R38=1 F4=1 node torneo.js 4 3 200 '{"muestrasFijas":24}' # con las reglas opcionales
node torneo.js 4 3 400 '{"muestrasFijas":24,"pesoCarta":0.25}'  # probar otro ajuste
```

## Niveles abiertos (V1.03.84)

Al empezar solo está abierto Normal. Cada as abre el nivel siguiente: Bronce → Avanzado, Plata → Experto, Oro → Leyenda.
Un as alto abre también los niveles de abajo, pero no regala los ases que faltan. Leyenda no da ni quita estrellas.
Con la clave de dueño todos los niveles están abiertos.

## Desempate (V2.71)

Si dos jugadas tienen el mismo valor calculado, Don elige la que da puntos ya (caída o limpia) y, si siguen iguales, la que levanta más cartas. Antes se quedaba con la primera de la lista: en una partida real (tanda 1, turno 31) botó 2♥ en vez de levantar J‑Q‑K con limpia, porque contra un rival perfecto las dos terminaban igual. Se apaga con `{"desempate":false}`.

Medición (1000 partidas, `muestrasFijas:24`): contra el Nivel 3 gana 60,0 % (57–63 %), igual que antes; contra la versión sin desempate, 51,0 % (47,9–54,1 %). No cambia la fuerza en promedio; evita perder puntos seguros cuando el rival se equivoca.

## Auditoría de decisiones (simulador)

`simulador/auditoria.js` juega partidas del Nivel 4 contra otro nivel y revisa cada jugada con más de una opción, mirando las cartas reales del rival (solo en el simulador; en el juego Don nunca las ve). Separa:
- **Errores seguros:** Don ya podía saber la mano del rival (todas las cartas no vistas eran suyas) y no eligió lo mejor. Son fallas del motor.
- **Apuestas perdidas:** con cartas ocultas, la jugada salió mal contra la mano real. Se agrupan por tipo para ver dónde pierde más.

```bash
cd simulador
node auditoria.js 1000 3 '{"muestrasFijas":24}' 8   # partidas, rival, config del Nivel 4, ejemplos a mostrar
```

Resultado (09-12-2026, V2.71, 1000 partidas contra el Nivel 3, gana 60,1 %):
- 45 712 decisiones; en el 81,6 % eligió la mejor aun viendo las cartas del rival (el Nivel 3: 75,7 %).
- Puntos perdidos frente a quien ve todo: 21,8 por partida (Nivel 3: 27,8). Se miden hasta el final de cada sección, sin el bono de llegar a 40.
- **Errores seguros: 0 de 10 545.** Con la información completa, Leyenda no se equivoca.
- Apuestas perdidas por tipo: elegir qué carta soltar 16,7 puntos por partida (77 %); levantar cuando convenía soltar 2,7; levantar con la captura equivocada 1,5; soltar pudiendo levantar 1,0.
- Con 96 manos simuladas en vez de 24 pierde casi lo mismo (21,3 frente a 21,7 en 200 partidas): pensar más no arregla la elección de la carta que se suelta.

## Pendiente

- `index.html` todavía tiene su propia copia de las reglas de captura; `motor/reglas.js` es una copia para el simulador.
  Si cambian las reglas del juego, hay que copiarlas también aquí.
- El resultado de una partida en Leyenda se guarda sin nivel, porque la base solo acepta Normal, Avanzado y Experto.
- El torneo es contra el Nivel 3; contra personas el resultado puede variar. La deducción por jugadas está
  pensada sobre todo para personas, que casi nunca sueltan carta pudiendo levantar.
