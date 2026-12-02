# Evidencias · Revisión del #70 (Fase A3 del panel del administrador)

- **Fecha:** 2026-11-25.
- **Rama:** `feature/pimentel/admin/a3-operacion` (la misma del #70).
- **Pedido:** revisión de Pimentel antes de integrar el #70.
- **Datos:** solo sintéticos (`@example.test`, rotulados «(demostración)»). Las contraseñas se generan al vuelo y no se guardan.
- **Decisiones aplicadas:** D-89, D-116, D-118 y D-120. No hay decisiones nuevas.

## Defectos

| ID | Qué pasaba | Causa | Corrección |
|---|---|---|---|
| DEF-85 | «Sin eventos registrados» en solicitudes enviadas y en el pendiente (por ejemplo, la N.º 91) | El detalle lee `request_events`, la misma tabla del seguimiento del cliente (D-89), pero la demo insertaba las solicitudes sin sus eventos | `DemoTimeline` arma la línea de tiempo con los tipos del flujo real, también para las siembras anteriores y para la siembra E2E del S7 (`b93eba7`) |
| DEF-86 | «Vence en 0 min» en el pendiente de 24 h | Pendientes con el plazo vencido que el barrido todavía no había cerrado | `pending_overdue` aparte, con «Venció hace X» (`b93eba7` y `b76623e`) |
| DEF-87 | El contador del menú bajaba debajo del texto del ítem activo | El contenedor del texto permitía el salto de línea | Con contador numérico no hay salto: el texto se parte en dos y el contador queda a la derecha (`b76623e`) |
| DEF-88 | «Ofertas vencidas (24 h)» mostraba ofertas de hace meses (visto en las capturas) | La ventana usaba `updated_at`, que las siembras dejan con la hora de la siembra | La ventana usa `expires_at` (`f8d8826`) |

**Demo con semanas de antigüedad:** la solicitud de demostración con 2 rondas vencidas quedaba «buscando» sin ninguna ronda abierta, y el barrido (`tecnicoya:sweep`) solo avanza rondas abiertas y pendientes, así que nunca vencía. Ahora queda en el pendiente de 24 h, como en el flujo real. Todas las fechas de la demo se calculan con el reloj de la siembra. En una base local sin el programador de tareas (`php artisan schedule:work`), nada vence solo: hay que volver a sembrar.

## Pruebas

| Suite | Resultado | Commits |
|---|---|---|
| Pest de la revisión (S07-TC-225 a 228 y 240) | Rojo en `4885aed` y `4cf8903`; verde en `b93eba7` y `f8d8826` | En S07-TC-227 y 228 el primer fallo fue un `TypeError` de mi ayudante de prueba (`Carbon` en vez de `CarbonImmutable`), corregido antes del verde |
| Pest sobre SQLite, S07-TC-229 | Rojo en `4885aed`; verde en `b93eba7` | Grupo `sqlite` de la CI |
| Pest de la carpeta Sprint07 | 114 de 114 antes de DEF-88; A3 y su revisión, 18 de 18 después | S07-TC-210 adaptada: la demo suma la alerta de desempeño bajo |
| Vitest de la revisión (S07-TC-230 a 236) | Rojo en `00f72a7`; verde en `b76623e` | |
| Vitest completa, lint y build | 566 de 566 al correr por separado los archivos que vencieron por tiempo con la máquina cargada; lint sin avisos y build correcto | S07-TC-217 y 139 adaptadas (explicado en el código) |
| Cypress S07-TC-237 a 239 y S07-TC-221 y 222 adaptadas | Ver «e2e-cierre» | `b6ec039` y `231310e` |

## e2e-cierre

- **Run `45529034782` (`2014611`):** S01 a S05 sin fallos. En S07 fallaron dos pruebas nuevas, las dos por errores de la prueba y no del producto:
  - S07-TC-237 buscaba la solicitud «enviada», pero S07-TC-222 la había reenviado y el emparejamiento la dejó en otro estado;
  - S07-TC-239 había perdido las barras invertidas de sus expresiones regulares al generarse el archivo.

  Se corrigieron en `231310e`.
- **Run `45530305843` (`231310e`):** S02, S03, S04, S05 y **S07** (incluye S07-TC-221 a 223 y 237 a 239) sin fallos. En S01 falló S01-TC-077: al borrar la cookie de sesión, Cypress todavía la listaba. Esa prueba no usa nada de esta revisión y pasó en la corrida anterior.
- **Run `46751348131` (`231310e`, solo S01):** ver el comentario del PR.

La Cypress local no arranca en esta máquina: Cypress se cae al iniciar con «* is not a valid URL», antes de ejecutar ninguna prueba. Por eso las Cypress se validan en la CI.

## Capturas (`231310e`)

Son 16 capturas con demo-admin, a 1366 y 390 px y en tema claro y oscuro:
- el detalle de una solicitud en el pendiente;
- el Emparejamiento en vivo;
- las Alertas operativas;
- el menú con el ítem activo y su contador.

**Mediciones (`…-capturas.json`):**
- sin desborde de página, con el contenido centrado;
- sin texto partido en vertical, sin imágenes rotas y sin controles de menos de 44 px;
- el contador del menú a la derecha y en la línea del texto en las 4 combinaciones.

**Vistas en las capturas y corregidas:** DEF-88.

**Script:** `capturas.mjs`. Usa el slot A y no se ejecuta a la vez que Pest ni Cypress.
