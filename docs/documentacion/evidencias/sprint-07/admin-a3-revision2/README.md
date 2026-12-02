# Evidencias · Segunda revisión del #70 (Fase A3 del panel del administrador)

- **Fecha:** 2026-12-01.
- **Rama:** `feature/pimentel/admin/a3-operacion` (la misma del #70).
- **Pedido:** revisión de Pimentel antes de integrar el #70.
- **Datos:** solo sintéticos (`@example.test`). Las contraseñas se generan al vuelo y no se guardan.
- **Decisiones aplicadas:** D-21, D-118, D-120 y D-125 (Chrome 157 en el e2e-cierre, PR #71). No hay decisiones nuevas en este PR.

## Qué cambió

**Solicitudes:**
- **Encabezados:** la regla global de la portada (`thead` beige de `marketplace.css`) dejaba los encabezados casi ilegibles. Ahora usan el texto secundario del tema, con peso 600 y fondo suave:
  - contraste medido en las capturas: **5,05:1** en claro y **7,47:1** en oscuro (AA ≥ 4,5:1);
  - la flecha de orden va en la misma línea y solo en la columna ordenada; las demás la muestran tenue al pasar el mouse.
- **Título:** lleva el total («Solicitudes · 70»).
- **Barra de filtros:** chips de estado con su contador (el servidor manda `status_counts`), selects con el estilo de la marca, rango de fechas en un solo control («Últimos 7 días», «Últimos 30 días», «Personalizado»), búsqueda por N.º con ícono y «Limpiar filtros».
- **Filas:** número en negrita, ícono de la especialidad, «Sin asignar» en gris y «Ver» secundario compacto. Un clic en cualquier parte de la fila abre el detalle.

**Emparejamiento en vivo:**
- 4 indicadores con su color e ícono, y la frase «N ofertas vencen en los próximos 10 min».
- Tablero en 3 columnas con contador:
  - «Buscando técnico», con lo que busca sin ofertas abiertas;
  - «Ofertas abiertas»;
  - «Pendiente de 24 h».
- Una franja aparte para «Vencidas recientes».
- Tarjetas compactas de **90 px de alto**, medidas en las capturas:
  - fila 1: ícono de la especialidad, número y subcategoría, y la etiqueta de urgencia;
  - fila 2: distrito, «hace X» y la ronda;
  - a la derecha, el anillo con mm:ss.

  Toda la tarjeta abre el detalle. Van ordenadas por urgencia dentro de cada columna, con filtros por especialidad y distrito y un estado vacío con ilustración en cada columna.

**Alertas operativas:**
- 4 tarjetas de resumen por tipo que funcionan como filtro.
- Grupos plegables.
- Filas compactas en una línea (ícono, título, etiqueta, detalle, tiempo y acciones). El color de la prioridad solo va en el borde izquierdo y en la etiqueta.
- «Reenviar» con rayo, «Ver sensores» con ondas y «Revisar» con persona.
- Desde la sexta alerta de un grupo, «Ver las N restantes».

**Datos de la demo (DEF-90):** en una base local sin el worker de la cola ni el programador de tareas, lo enviado nunca pasaba por el emparejamiento ni por el barrido, y seguía «buscando» semanas. DemoSeeder ahora pone al día las solicitudes de las cuentas `@example.test` con las reglas del flujo real, también en bases ya sembradas:
- lo que busca sin una ronda abierta pasa al pendiente de 24 h, o vence si ese plazo ya pasó;
- el pendiente vencido vence;
- cada paso deja su evento en la línea de tiempo.

## Pruebas

| Suite | Resultado | Commits |
|---|---|---|
| Pest S07-TC-241 a 243 (242 en el grupo `sqlite`) | Rojo en `b25a3fe`; verde en `7fcc898`. En la primera corrida, S07-TC-241 falló por un error de mi ayudante de prueba (`$app` protegido), corregido antes del rojo real | |
| Pest de Sprint07 y de las suites que siembran la demo | **146 de 146** | `7fcc898` |
| Vitest S07-TC-244 a 247 y las adaptadas (S07-TC-211, 215, 217, 233 a 236 y 139) | Rojo en `20e1cba`; verde en `22728f9` | El marcado cambió; cada adaptación lo explica en la prueba |
| Vitest completa, lint y build | 568 de 570 en la corrida completa. S01-TC-016 y S07-TC-057 vencieron por tiempo con la máquina cargada; solas pasan (15 de 15 y 5 de 5). Lint y build correctos | `22728f9` |
| Cypress S07-TC-248 a 250 y las adaptadas (S07-TC-222, 223, 238 y 239) | Ver «e2e-cierre» | |

## e2e-cierre

Necesita Chrome 157 (D-125, PR #71). Ver el comentario del PR #70.

## Capturas (`02d20af`)

Son 16 capturas con demo-admin, a 1366 y 390 px y en tema claro y oscuro: Solicitudes, el detalle de una solicitud en el pendiente, el Emparejamiento en vivo y las Alertas operativas.

**Mediciones (`…-capturas.json`):**
- sin desborde, con el contenido centrado, sin texto partido en vertical, sin imágenes rotas y sin controles de menos de 44 px;
- el contraste de los encabezados de la tabla;
- la altura de las tarjetas del tablero.

**Vistas en las capturas y corregidas:** las tarjetas medían 122 px (`062cfd7`) y después 77 px (`02d20af`); ahora miden 90 px.

**Script:** `capturas.mjs`. Usa el slot A y no se ejecuta a la vez que Pest ni Cypress.
