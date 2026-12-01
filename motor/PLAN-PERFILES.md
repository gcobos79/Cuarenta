# Plan de perfiles de jugador — Cuarenta · Don Barajón

Estado: **plan, sin código.** Nada de esto está en el juego. Redactado el 01-12-2026 a partir de las conversaciones con el dueño del proyecto.

## 1. Alcance

- **Uno contra uno** (Solo contra Don Barajón y Amigos). No hay parejas ni cuatro jugadores.
- **Reglas del juego tal como están** (ronda de 2 puntos, regla del 38, 4 de falta, escaleras, caída, limpia, conteo). El plan no discute reglas.
- Objetivo a largo plazo: que Don Barajón (Experto y Leyenda) **conozca el estilo de cada jugador y lo aproveche**, sin hacer trampa.

## 2. Reglas que no se rompen

1. **Don nunca usa las cartas ocultas del jugador para decidir.** Tampoco para auditorías. Lo que Don sepa de la mano del jugador viene solo de lo que ya se vio en la mesa.
2. **Todo cálculo que necesite la mano completa se hace al terminar la sección**, cuando las 5 cartas de cada jugador ya están a la vista, y se aplica solo a las secciones y partidas siguientes. Nunca en la sección en curso.
3. **Datos locales:** contadores por nombre, guardados en el dispositivo. No se suben a la base de datos.
4. **Sin manipulación psicológica.** Quedan fuera del plan los mensajes pensados para desequilibrar al jugador y la lectura de frustración para explotarla. Si se detecta frustración, el uso permitido es suavizar el tono de Don.
5. **Una jugada aislada no prueba nada.** Un patrón existe solo si se repite y mejora la predicción.

## 3. Qué se mide

Cada medida se calcula **solo en jugadas con alternativas reales**: si el jugador tenía una única jugada posible, no cuenta. Cada una guarda dos contadores: ocasiones y veces. Mínimo de ocasiones antes de considerarla fiable: **30**.

### A. Estilo (describe cómo juega; no mide si juega bien)

| Id | Patrón | Fórmula | Se calcula |
|---|---|---|---|
| A1 | Protección | Jugadas que no dejan caída ni limpia al rival ÷ jugadas con alternativas | Fin de sección |
| A2 | Ataque | Jugadas que arriesgan por más puntos o cartas ÷ jugadas con alternativas | Fin de sección |
| A3 | Carta alta o baja | Posición de la carta jugada entre sus 5 cartas | Fin de sección |
| A4 | Codicia | Veces que elige la captura que levanta más cartas ÷ ocasiones con varias capturas | Al jugar |
| A5 | Captura mínima | Veces que elige levantar menos cartas ÷ ocasiones con varias capturas | Al jugar |
| A6 | Reserva | Turnos que conserva un valor antes de jugarlo | Fin de sección |
| A7 | Construcción de mesa | Jugadas que dejan parejas, sumas o escaleras ÷ jugadas con alternativas | Al jugar |
| A8 | Bloqueo | Jugadas que interrumpen una escalera de la mesa ÷ ocasiones | Al jugar |
| A9 | Cambio de estilo | Diferencia entre su estilo de la última sección y su perfil | Fin de sección |

### B. Efectividad (si el estilo le da resultados)

| Id | Patrón | Fórmula |
|---|---|---|
| B1 | Caídas por ocasión | Caídas ÷ veces que tuvo una carta que la permitía |
| B2 | Limpias por ocasión | Limpias ÷ veces que la mesa podía quedar vacía |
| B3 | Caídas cortadas | Veces que el rival le cortó un plan armado ÷ planes armados |
| B4 | Caída por valor | Tasa de caída de cada valor |
| B5 | Cartas levantadas por sección | Promedio contra el esperado |

### C. Habilidad (cuánto se acerca a la mejor jugada)

| Id | Patrón | Fórmula |
|---|---|---|
| C1 | **Pérdida esperada por jugada** | El motor de Leyenda evalúa cada jugada del jugador al terminar la sección, con todas las cartas ya a la vista, y calcula los puntos esperados perdidos frente a la mejor alternativa. Se guarda un promedio por partida. **Es la medida principal de habilidad.** |
| C2 | Jugadas casi óptimas | % de jugadas con pérdida menor a 0,15 puntos |
| C3 | Errores graves | % de jugadas con pérdida mayor a 1 punto |

### D. Memoria (estimación, no medición exacta)

| Id | Patrón | Fórmula |
|---|---|---|
| D1 | Cartas agotadas | Si ya salieron las 4 copias de un valor, ¿deja ese valor en la mesa sin protegerlo? Se compara con quien no recuerda. |
| D2 | Riesgo según lo que queda | ¿Se protege más cuando quedan copias sin ver? |
| D3 | Conteo de cartas | En la última sección, ¿busca levantar 20 o 21 cuando le conviene? |

### E. Marcador

| Id | Patrón | Fórmula |
|---|---|---|
| E1 | Riesgo según marcador | Su nivel de ataque cuando gana, empata y pierde |
| E2 | Cierre | Su comportamiento cerca de 38 y de 40 |

## 4. Lo que se descarta, y por qué

- **Parejas (10 patrones):** el juego es uno contra uno.
- **Tiempo de respuesta y lectura de frustración:** señales ruidosas (teléfono bloqueado, llamadas). Se podrán registrar más adelante solo para suavizar el tono, nunca para explotar.
- **Psicología de engaño y «detector de trampas» como patrón propio:** con los datos de un jugador no se distingue una trampa de un descarte normal. Se estudiará solo con simulación.
- **Fórmulas genéricas de valor** (V = P + C + D + E − R): sin parámetros medidos no sirven. Se usa el motor de Leyenda, que ya calcula puntos esperados.
- **Reconstruir «matrices de probabilidad»:** Leyenda ya lo hace muestreando manos posibles.

## 5. Etapas y criterios de paso

**Etapa 0 — Medir si hay algo que ganar (sin tocar el juego).**
- Crear con el simulador jugadores de prueba: defensivo, codicioso, carta alta, carta baja, «cae en cebos», aleatorio.
- Medir cuánto gana hoy Leyenda contra cada uno.
- **Pasa a la etapa 1 solo si** Leyenda pierde o empata de forma clara con alguno (huecos explotables).

**Resultado de la etapa 0 (01-12-2026): no pasa a la etapa 1.** Leyenda (24 muestras por jugada, 400 partidas por rival, sin regla del 38 ni «4 de falta», barajado uniforme) gana: aleatorio 99,5 %, carta alta 99,8 %, carta baja 99,5 %, codicioso 91,0 %, captura mínima 90,3 %, «cae en cebos» 87,8 %, **defensivo 76,5 %** (IC95 72,3–80,7). No pierde ni empata con ninguno. Límites: los rivales son bots simples, no humanos; no se midió el barajado «una sí, una no». Scripts: `simulador/arquetipos.js` y `simulador/etapa0.js` (`node etapa0.js 4 400 '{"muestrasFijas":24}'`). Siguiente paso útil si se quiere insistir: un bot defensivo más fuerte.

**Estado (Solo V1.03.139): etapa 1 activa para todos, sin interruptor.** Registra por nombre y por nivel (Normal, Avanzado, Experto, Leyenda, cada uno aparte) solo estos contadores: protección, «levanta pudiendo soltar», carta más alta / más baja, y mayor / menor captura. Se calcula al terminar la sección con las 5 jugadas del jugador (una sección incompleta no cuenta). Clave local `donBarajonPerfilV1`. Botón VER MI PERFIL en Preferencias (informativo). Don Barajón **no los usa**. «Protege» es aproximado: solo cuenta como vistas las cartas de la mesa, las jugadas de esa sección y las propias. Amigos no registra nada.

**Detector de patrones en modo sombra (Solo V1.03.140).** `motor/detector.js`. Genera por sí solo hipótesis «con 0, 1 o 2 pistas públicas del contexto (quién abre, cartas en mesa, sección, última carta del rival, marcador, jugada n.º de la sección), el jugador hace lo habitual», para dos objetivos: el valor de la carta y si levanta o suelta. Predice ANTES de contar la jugada y aprende DESPUÉS. Una hipótesis cuenta solo si mejora claramente a la base (lo más habitual sin pistas) en las mismas ocasiones: prueba de signos z ≥ 4,5, al menos 15 predicciones y mejora ≥ 15 puntos. Se muestra en VER MI PERFIL. Don **no lo usa**. Estado local `donBarajonDetectorV1` (≈50 KB por nivel tras muchas partidas). Prueba: `node simulador/detector-prueba.js 30 60`: con jugadores de hábitos sembrados (abre con 3, siempre levanta, guarda el As hasta el final, abre con J/Q) los encuentra; el control sin hábitos dio 0 falsos patrones en 60 corridas de 30 partidas. Pendiente: medir con el simulador si usar estas hipótesis mejora a Leyenda (etapa 3).

**Prueba de uso del perfil en el simulador (01-12-2026): sin mejora clara.** `simulador/etapa3-prueba.js`: Leyenda con y sin modelo del jugador (`modeloRival` en `motor/nivel4.js`, `distribucion` en `motor/detector.js`; el juego NO lo usa), 300 partidas por caso contra defensivos con hábito, mismos repartos. Gana sin/con perfil: defensivo sin hábito 74,0 / 78,0 %; abre con 3 81,0 / 83,3 %; guarda el As 87,0 / 89,3 %; ambos 91,3 / 89,0 %. Los intervalos se solapan: no cumple el criterio de la etapa 3, así que no se usa. Pendiente (V1.03.142): evaluación en modo sombra en el juego (¿habría decidido distinto el perfil y mejor?), con peso por calidad de las jugadas, resultado y nivel del rival, e informe con veredicto en HISTÓRICOS (solo dueño). Regla de decisión fijada: al menos 200 ocasiones ponderadas y ventaja media positiva con el 95 % de confianza por encima de cero; si no, no se usa. Nada de esto cambia cómo juega ningún nivel.

**Evaluación en modo sombra (Solo V1.03.143).** Implementada: al terminar cada sección se compara a Leyenda con y sin perfil sobre las decisiones de Don (mismo muestreo, perfil congelado al empezar la sección), se puntúa con la mano real del rival, y se pondera por nivel (0,25 / 0,5 / 1 / 1), calidad de las jugadas del jugador (pérdida media < 0,4 → 1; < 1 → 0,6; si no 0,25) y resultado (gana 1; pierde por ≤ 8 puntos 0,7; más 0,3). Veredicto en HISTÓRICOS (solo dueño) según la regla fijada. Don no lo usa para jugar.

**Etapa 1 — Registrar** (solo contadores, sin usarlos).
- A, B, C y D en todos los niveles, por nombre, en el dispositivo. Los niveles bajos se etiquetan aparte, porque el jugador juega distinto contra un rival débil.
- Duración: unas semanas de partidas reales.
- **Pasa a la etapa 2 cuando** haya al menos 20 partidas de un mismo jugador.

**Etapa 2 — Analizar.**
- ¿Qué patrones son estables entre partidas? ¿Cuáles **predicen** la jugada siguiente mejor que un modelo sin perfil?
- **Pasa a la etapa 3 si** el perfil mejora la predicción de forma clara en al menos 3 patrones.

**Etapa 3 — Usar** (solo Experto y Leyenda).
- Ponderar las manos posibles del rival según su perfil, con pesos pequeños al inicio, que crecen con la evidencia y envejecen si el jugador cambia.
- Verificar con el simulador antes de publicar: no puede empeorar contra un jugador sin perfil.
- Se aplica la regla de `CLAUDE.md`: medir con `simulador/torneo.js` antes de cambiar la dificultad.

**Etapa 4 (opcional) — Planes que cruzan secciones.**
- Hoy Leyenda calcula hasta el final de la sección. Armar la mesa para cobrar varias secciones después (por ejemplo, dejar 1, 2, 4, 5, 6, 7, J, Q, K y jugar un 3) requeriría mirar más lejos, con costo de tiempo. Solo si la etapa 0 y los datos reales muestran que ocurre a menudo.

## 6. Datos y privacidad

- Se guarda por nombre: contadores (ocasiones y veces) y un promedio de pérdida esperada por partida. Unos pocos KB.
- No se guardan jugadas completas ni cartas.
- Todo queda en el dispositivo. Usar partidas de otros jugadores para buscar patrones de «buenos jugadores» **requiere aviso visible y permiso**, nombres fuera, y no se hará sin eso. Hoy la base solo guarda resultados de unas 150 partidas: no alcanza.

## 7. Ideas del dueño que quedan registradas

- Armar la mesa para cobrar una gran limpia con una carta final (ver etapa 4).
- Trampas con cebos (ver etapa 0).
- Memoria del jugador como señal de habilidad (ver D).
- Distinguir al jugador defensivo del de ataque (ver A1, A2).

## 8. Sin decidir

- Cuántos nombres distintos soporta un mismo dispositivo antes de mezclarse.
- Si el perfil debe olvidarse con el tiempo, y en cuánto.
- Si el jugador puede ver o borrar su perfil (recomendado: sí, en Configuración).
