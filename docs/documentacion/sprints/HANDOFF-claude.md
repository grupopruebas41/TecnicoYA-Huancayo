# HANDOFF · Claude Code (backend; también frontend hasta el 2026-11-19, D-72)

Archivo de relevo de Claude Code (regla 12 de AGENTS.md). La entrada más reciente va primero. Al empezar, leer también [HANDOFF-codex.md](HANDOFF-codex.md).

## 2026-12-02 · Fase A4 · Personas (PR desde `feature/pimentel/admin/a4-personas`)

- **Decisiones:**
  - D-126: métricas de Desempeño; las cancelaciones son solo informativas;
  - D-127: teléfono enmascarado con «Mostrar» auditado, sin dirección y sin datos de discapacidad.
- **Hecho:**
  - Usuarios con filtros, chips por rol, orden del servidor y detalle con pestañas;
  - Verificación con bandeja por pestañas, vista previa segura y nota de 10 a 500;
  - Desempeño de técnicos;
  - demo con documentos de demostración (DEF-92);
  - catálogo corregido (DEF-93).
- **Pruebas:** Pest S07-TC-251 a 269, Vitest S07-TC-270 a 279 y Cypress S07-TC-280 a 282. Resultados en `evidencias/sprint-07/admin-a4/README.md`.
- **Notas:**
  - la Vitest completa da vencimientos por tiempo con todos los procesos; con `--maxWorkers=2`, 580 de 580;
  - Pest en paralelo no sirve en local (no puede crear las bases por proceso); se corre en serie, unos 22 min.
- **Siguiente:** Fase A5, desde S07-TC-283.

## 2026-12-01 · #71 integrado y main traído al #70

- **#71:** «CI / backend» fallaba en `composer audit`, con 5 avisos de Symfony. Se llevó DEF-89 con cherry-pick (`5354957`); Pimentel lo integró (`5883d4b`).
- **#70:** se trajo `main` con merge (`aa22c4a`):
  - `composer.lock` igual al de `main`, con las versiones parcheadas;
  - `composer audit --locked` sin avisos;
  - en `REGISTRO-DEFECTOS.csv`, una fila por defecto de DEF-82 a DEF-90.
- **DEF-82:** se le agregó la falla de S04-TC-087 en la run `46780861617` (401 en `/me` al cambiar de cuenta), también en `DEUDA-TECNICA.md`. Se corrige en la fase de cierre; no hay DEF nuevo.
- **DEF-91:** el e2e-cierre del #70 (run `46798904913`) falló en S07-TC-239, que leía el contador del menú con `.then()` antes de que llegara `GET /admin/dashboard`.
  - Se corrigió en `11d5eab` con `.should()`.
  - También en S07-TC-238, 248 y 249, que leían el DOM una sola vez tras una respuesta de la API.

## 2026-12-01 · Segunda revisión del #70 y D-125 (Chrome 157)

- **PR #71** (`feature/pimentel/e2e-cierre/s07`, desde `main`):
  - `e2e-cierre` usa Chrome 157 con `browser-actions/setup-chrome` (por SHA);
  - D-125 registrada;
  - su propio e2e-cierre (run `46762760364`) dio los 6 sprints en verde.
- **#70, segunda revisión:**
  - DEF-90: `DemoStaleRequests` pone al día lo que busca hace semanas;
  - `status_counts` y `specialty_code` en el listado;
  - rediseño de la tabla y de los filtros de Solicitudes, del tablero en 3 columnas y de las alertas con resumen y grupos.
- **Commits:** de `b25a3fe` a `02d20af`, más los de docs y Cypress.
- **Pruebas:**
  - Pest: S07-TC-241 a 243, con 146 de 146 en las suites afectadas;
  - Vitest: S07-TC-244 a 247, y 568 de 570 en la completa (las 2 restantes son vencimientos por tiempo que solos pasan);
  - Cypress: S07-TC-248 a 250 y las adaptadas.
- **Pendiente:**
  - e2e-cierre del #70 con Chrome 157, cuando se integre el #71 y se traiga `main`;
  - después del cierre del S7, revisar una versión de Cypress compatible con Chrome 158 (D-125).
- **Fase A4:** empieza en S07-TC-251.
- **Local:** Docker Desktop está en `%LOCALAPPDATA%ProgramsDockerDesktop`; tras reiniciar el equipo hay que iniciarlo antes de Pest.

## 2026-11-25 · Revisión del #70 (Fase A3)

- **Rama:** la misma, `feature/pimentel/admin/a3-operacion`.
- **Commits:** de `4885aed` a `231310e`; los detalles están en el avance.
- **Hecho:**
  - DEF-85: `DemoTimeline` arma la línea de tiempo de la demo y de la siembra E2E; la demo con rondas vencidas queda en el pendiente;
  - DEF-86: `pending_overdue` en el tablero;
  - DEF-87: contador del menú con `has-count`;
  - DEF-88: la ventana de vencidas usa `expires_at`;
  - `action_reasons` y el motivo de la intervención en la línea de tiempo;
  - alertas con `level`, servicio, rondas y `low_performance` (`LowPerformance` compartido con las tareas del Inicio);
  - rediseño del detalle, el tablero y las alertas.
- **Pruebas:**
  - Pest de Sprint07: 114 de 114, más S07-TC-240;
  - Vitest: 566 de 566, con lint y build correctos;
  - e2e-cierre `45530305843`: S07 sin fallos; S01-TC-077 falló por la cookie de sesión y se repite sola en `46751348131`.
- **Lección:**
  - toda solicitud de la demo necesita sus `request_events` y un estado que el barrido pueda avanzar;
  - las ventanas de tiempo van sobre la fecha del hecho, no sobre `updated_at`.
- **2026-12-01, DEF-89 (`ee1dece`):** avisos de Symfony del 2026-11-25 en producción. Actualización puntual sin `-W` de http-kernel, http-foundation, routing y mailer; CI del PR en verde.
- **Bloqueo del e2e-cierre (decisión pendiente):** el runner pasó de Chrome 157 a Chrome 158 y Cypress 16.1.1 se cae al conectarse, con «* is not a valid URL», antes de la primera prueba. Pasa en la rama, en `main` (run `46751860627`) y en local. S07 pasó con Chrome 157 (run `45530305843`).
  - Opción A (recomendada): fijar Chrome 157 en `e2e-cierre.yml` con `browser-actions/setup-chrome`.
  - Opción B: correr con Electron.

## 2026-11-25 · Fase A3 del panel del administrador (Operación)

- **Rama:** `feature/pimentel/admin/a3-operacion`.
- **Commits:** `2c07a38` y `19cdf9f` (Pest rojo y backend), `6e76f08` y `605da32` (Vitest rojo y frontend), `89c8613` (Cypress), `929da5e` (DEF-81), `2f70c54` y `dd04618` (DEF-84), `ba3cce7` (docs), `08f1093` (señal en `AdminMatchingSignal`).
- **Hecho:** detalle completo, cancelar y reenviar (D-116 y D-120) con motivo, versión, clave, auditoría y avisos; CSV de la vista filtrada; Emparejamiento en vivo (canal `admin.matching` o cada 30 s); Alertas operativas priorizadas (D-118); demo y siembra E2E.
- **Pruebas:** Pest completa 572/573 antes de `08f1093` (S04-TC-068, corregida en el código); grupo `sqlite` 7/7; e2e-cierre `45485928414` todo verde salvo S04-TC-088 (DEF-82, 419), y S04 sola `45486976649` 18/18.
- **Lección:** las señales nuevas por Reverb van en su propio evento; `OutboxBroadcast` es una difusión por fila.
- **Pendiente:** DEF-82 (propuesta en el registro), distancias de D-124. La Fase A4 empieza en S07-TC-225.

## 2026-11-25 · Revisión del #69: «Actividad reciente» como línea de tiempo

- **Rama:** la misma. Pedido de Pimentel antes de integrar el #69.
- **Commits:** `c15aede` (Vitest en rojo), `d00307c` (implementación) y `357058b` (ajuste visto en las capturas).
- **Cambios:**
  - `AdmActivity`: hora de Lima con «hace N h» en el title, días «Hoy», «Ayer» o «22 nov», línea continua y punto con ícono;
  - tonos AA por tipo (rojo suave, verde, azul y ámbar), siempre con una etiqueta de tipo en texto;
  - motivo en una línea con el texto completo en el title;
  - chips en el cliente y pie hacia Auditoría (con `audit.view`);
  - vacío con ilustración y entrada escalonada que respeta «Reducir animaciones»;
  - Tareas y Actividad en dos columnas desde 1200 px;
  - nombres en español de `technician.review`, `client.plan.changed` y `catalog.*`.
- **Pruebas:**
  - Vitest S07-TC-195 a 198 (548/548, lint y build);
  - adaptadas: S07-TC-065, 130 y 185, y S07-TC-181 (avanza la animación dentro de `waitFor`; fallaba con el equipo cargado).
- **Capturas:** `evidencias/sprint-07/admin-a2/` (`357058b`), 12, sin problemas medidos.
- **IDs:** la Fase A3 empieza en S07-TC-199.

## 2026-11-25 · Revisión del #69: DEF-83 (Inicio sobre SQLite y partes aisladas)

- **Rama:** la misma, `feature/pimentel/admin/a2-inicio`. Pedido de Pimentel antes de integrar el #69.
- **Causa** (laravel.log, referencia `ff1281f6…`): `Illuminate\Database\QueryException`, «no such column: SECOND», en `AdminDashboard.php:68` (`TIMESTAMPDIFF`). La serie usaba `DATE_SUB` y `AdminStatistics.php:81` también `TIMESTAMPDIFF`: SQL propio de MySQL. La base local de Pimentel es SQLite; la CI y el E2E, MySQL.
- **Commits:** `4eb33f7` (rojo) y `a685d57` (corrección).
- **Corrección:**
  - `App\Shared\Database\SqlDates` (MySQL y SQLite);
  - partes del Inicio aisladas en el backend (`failed_parts`, registro con referencia) y en el panel (aviso y «Reintentar» por sección, también si falla al dibujarse);
  - paso «Pest sobre SQLite (grupo sqlite)» en `ci.yml`, con el Inicio, las Estadísticas y las migraciones.
- **Pruebas:** Pest S07-TC-190 a 192 (grupo `sqlite`: 6/6) y Vitest S07-TC-193 y 194.
- **Nota:** en este equipo, con la carga del navegador y del servidor local, S01-TC-016 y S07-TC-057 rozaron el límite de 5 s de Vitest. Solas pasan.
- **Lección:** cualquier SQL nuevo de fechas va por `SqlDates` y se prueba en el grupo `sqlite`. La Fase A3 empieza en S07-TC-195.
- **Pedidos a Codex:** ninguno.

## 2026-11-25 · Panel del administrador, Fase A2: Inicio tipo panel de control

- **Rama:** `feature/pimentel/admin/a2-inicio`, desde `main` `475d471` (#68 integrado).
- **Commits:**
  - `a17c772` Pest en rojo y `0c37d47` backend;
  - `d97d076` Vitest en rojo y `fd0616c` frontend;
  - `ff39f25` Cypress y `4fd7f0a` pruebas adaptadas;
  - `864c646` y `afe0bf1` ajustes de las capturas.
- **Cambios:**
  - `/admin/dashboard` con `kpis`, `series` (30 días de Lima) y `tasks` (`AdminTasks`, con su `limit`), y 10 eventos;
  - `RuleBook::formalized` (D-121): garantía, factor IoT y mantenimiento ya no son constantes;
  - `DemoAdminOperations`, con demo-operacion y demo-tecnico-ocupado;
  - `data/district-distances.php`, donde se cargan los km de D-124;
  - `AdminHome` y `AdmTrendChart`, con paleta validada con dataviz.
- **Pruebas:**
  - Pest S07-TC-167 a 178; la suite completa quedó en verde después de adaptar S04-TC-139 y S07-TC-173;
  - Vitest S07-TC-179 a 186 (542/542, lint y build);
  - Cypress S07-TC-187 a 189.
- **e2e-cierre:**
  - run `45425981779` (`ff39f25`): S07 en verde (6 casos);
  - S04-TC-088 falló en `switchAccount`: no llegó al panel tras cambiar de cuenta. Es el mismo intermitente de cambio de cuenta que ya se vio en S04-TC-087 y S01-TC-077; esta fase no toca ese flujo;
  - run `45450004938` (`76f54a9`): S01 17, S02 17, S03 17, S05 35 y S07 6, 0 fallos; S04 falló en S04-TC-087 (mismo intermitente);
  - run `45451490535` (solo S04, misma rama): 18 de 18; y la de `main` `45451496479` también pasa;
  - registrado como **DEF-82** (abierto): el login que falla responde en 0,08 ms, se rechaza antes de autenticar; se descartó el limitador.
- **CI del #69:** S07-TC-173 falló dos veces (52 frente a 51 consultas): la consulta de más venía de la sesión o del middleware de la petición HTTP, no del Inicio. Ahora cuenta solo `AdminDashboard::snapshot`; la CI está en verde.
- **Lecciones:**
  - un SVG con viewBox fijo se encoge en el celular: medir el ancho real del contenedor;
  - el reloj de `Sprint04::boot` es el 2026-10-20: las pruebas que usan la v4 de las reglas viajan después del 2026-11-24.
- **Siguiente:** Fase A3 (Operación), desde S07-TC-190, con DEF-81.
- **Pedidos a Codex:** ninguno.

## 2026-11-24 · Panel del administrador, Fase A1: base y menú (con el plan de la A0 en el mismo PR)

- **Rama:** `feature/pimentel/admin/a1-base`, desde `main` `90a2a62`. Era `a0-plan`; se renombró antes de publicarla, porque el plan entra con la A1 (pedido de Pimentel).
- **Decisiones:** D-118 a D-124 tomadas (ADM-13 a ADM-19: opción A; en ADM-19, las 5 zonas del informe).
- **Commits:**
  - `2d74b51` Pest en rojo y `dee78c3` Vitest en rojo;
  - `6d2b1ba` backend y `6e5069d` frontend;
  - `db92077` siembra E2E con su Pest y las Cypress;
  - `12263e4` workflow.
- **Cambios:**
  - permisos `requests.intervene`, `audit.view` y `content.manage`;
  - Pilcomayo y Huancán, sin km entre distritos (pendiente de consultarlos como en D-64);
  - reglas v4, adelantada desde A2 porque los contadores necesitan los umbrales;
  - `badges` en `/admin/dashboard`;
  - menú en 8 grupos, Próximamente con su sprint y secciones «en preparación» sin enlaces rotos;
  - bienvenida y tutorial de 5 pasos;
  - Ayuda › «Cómo funciona el panel»;
  - Catálogo y Palabras clave separados;
  - demo-admin vuelve a su primera visita en cada siembra.
- **Pruebas:**
  - Pest S07-TC-144 a 152 y 166;
  - Vitest S07-TC-153 a 162 (534/534, lint y build). S07-TC-161 pasó desde el inicio: fija lo que ya existía;
  - Cypress S07-TC-163 a 165;
  - e2e-cierre en la rama, run `45399494547` (`12263e4`): **107 casos, 0 fallos** (S01 17, S02 17, S03 17, S04 18, S05 35 y S07 3); segunda corrida sobre `e905f96` (tras el fix del tutorial), run `45402755609`: también 107 y 0;
  - CI del #68: la primera falló por dos pruebas (S07-TC-166 con la guarda E2E y la simulación de S07-TC-157); corregidas en `43bccdf`, CI en verde;
  - Pest completa: 546/546 después de adaptar S01-TC-063 (lista exacta de permisos del administrador);
  - adaptadas con explicación: S02-TC-020, S04-TC-136, S07-TC-057, S07-TC-129 y S01-TC-063.
- **Capturas:** 23 en `evidencias/sprint-07/admin-a1/` (`b36bd42`). DEF-81: Solicitudes (bloque C) desborda a 390 px y tiene botones de menos de 44 px; se corrige en A3.
- **Lecciones:**
  - con `git add` de una ruta ya eliminada falla todo el `add`, y lo que estaba en el índice entra al commit siguiente. Antes de publicar, revisar con `git show --stat`;
  - `Sprint04::boot` viaja al 2026-10-20: para probar la v4 de las reglas hay que viajar después del 2026-11-24.
- **Siguiente:** Fase A2 (Inicio), desde S07-TC-167; garantía, mantenimiento y factor IoT pasan a leerse del `RuleBook`.
- **Pedidos a Codex:** ninguno.

## 2026-11-24 · Panel del administrador, Fase A0: plan (sin código de producto)

- **Rama:** `feature/pimentel/admin/a0-plan` (después, `a1-base`), desde `main` `90a2a62` (#67 integrado).
- **Cambios:**
  - `PLAN-PANEL-ADMIN.md` reescrito: inventario real, lenguaje visual (`adm-`), fases A1 a A6 con endpoints, migraciones, permisos, IDs estimados desde S07-TC-144 y riesgos. El plan del 2026-10-26 queda en el historial.
  - `DECISIONES.md`: D-115, D-116 y D-117 tomadas; ADM-13 a ADM-19 pendientes.
- **Hallazgos del inventario:**
  - el administrador ya tiene los 8 ajustes de accesibilidad;
  - no hay Cypress ni siembra E2E del S07;
  - solo hay 3 distritos sembrados (el prompt dice 5; ADM-19);
  - la garantía, el mantenimiento y el umbral IoT están en el código, no en las reglas (ADM-16);
  - las promociones son comunicados `kind = promotion` y solo las ve el Premium (ADM-17).
- **Pruebas:** ninguna (solo documentación).
- **Siguiente:** esperar ADM-13 a ADM-19 (ADM-14 bloquea A1) y empezar la Fase A1.
- **Pedidos a Codex:** ninguno.

## 2026-11-23 · Cuentas de la exposición en el DemoSeeder

- **Rama:** `feature/pimentel/demo/expo-cuentas/s05`, desde `main` `f526c7d` (#66 integrado). PR pequeño.
- **Commits:** `c891d51` Pest en rojo y `84c44a7` implementación.
- **Cambio (solo APP_ENV=local):**
  - **`demo-expo-cliente`:** cliente Premium con DemoPremium (3 equipos, sensores con 24 h de lecturas, una falla abierta y un recordatorio), la garantía de ejemplo y las del historial del técnico, 1 pedido activo y 3 favoritos.
  - **`demo-expo-tecnico`:** verificado con la ficha de refrigeración, 2 documentos aprobados, servicios con tarifa, portafolio, reseñas de ejemplo, agenda, ofertas, trabajos e historial de meses. Tiene «Responde en ~N min».
  - **`demo-expo-apoyo`:** recibe las otras visitas del técnico para que el cliente quede con un solo pedido activo.
  - **Primera visita:** en cada siembra las dos cuentas vuelven a ella (`firstVisit` también limpia `theme_preference`) y los datos no se duplican.
  - **Contraseña:** la de `TECNICOYA_DEMO_PASSWORD`; no se guarda en el código.
- **Pruebas:**
  - S05-TC-421 a 423;
  - S04-TC-139 ajustada (4 técnicos verificados) con la explicación en el código;
  - suite completa 536/536.
- **Pedidos a Codex:** ninguno.

## 2026-11-22 · Revisión del #66: límite de pedidos (DEF-80), alertas de falla fuera del límite (D-113), imágenes de equipos y CLI-09 (D-114)

- **Rama:** la misma, `feature/delgado/cliente/pulido-final`. Pedido de Pimentel en la revisión del #66.
- **Commits:** `7c84e5e` Pest en rojo, `d1d446a` backend, `d5d35af` Vitest en rojo, `1568355` frontend y `7471337` las 11 imágenes del equipo.
- **DEF-80:**
  - La referencia era el `request_id` de la respuesta 409. Las reglas de negocio no se registran en `laravel.log`, así que no aparece ahí y no hay datos que anonimizar.
  - Causa: `ActiveOrders` contaba por fechas y las 14 terminadas de la demo no las tenían (15 activos).
  - Ahora cuenta por estado vivo y además sin fechas de cierre ni de cancelación.
  - `service_orders` no tiene estado propio: el pedido cuenta mientras le quede una solicitud viva. La cancelación real ya lo liberaba (S05-TC-408).
- **D-113 (tomada):** la solicitud desde una alerta de falla no cuenta ni se bloquea; el recordatorio sí.
  - La alerta se enlaza antes del envío.
  - Se relee con bloqueo, así que una misma alerta nunca crea dos solicitudes.
- **D-114 (CLI-09, opción A):** `response_minutes` y «Responde en ~N min» o «~N h» en la barra del perfil.
- **Aviso del límite:** `LimitNotice` (ícono, texto y «Ver mis solicitudes») en Alertas, en el resumen del asistente dirigido y en Nueva solicitud (`OrderBlocked`). La «Referencia» queda solo para errores reales.
- **Demo:** demo-mype con 2 activos y demo-cliente con 1; lo terminado guarda su fecha.
- **Pruebas:**
  - Pest S05-TC-407 a 414 (suite completa: 533/533);
  - Vitest S05-TC-415 a 420, con 524 en verde, lint y build;
  - adaptadas con explicación: S03-TC-077, S05-TC-138 y la Cypress `pedido.cy.js` («Ver mis solicitudes»);
  - e2e-cierre, run 45067814350 (`03e2269`): **104 casos, 0 fallos**. Las dos corridas anteriores tuvieron un intermitente cada una, en pruebas que no se tocaron: S04-TC-087 (401 en `/me` al cambiar de cuenta) y S01-TC-077 (`cy.clearCookie` no borró la cookie). En la run 45066288268, S03-TC-068 falló por el cambio esperado y se adaptó.
- **Siguiente (después de integrar el #66):** antes del pulido del técnico, renombrar `.tech-card`, `.tech-badges` y `.tech-week` de `technician.css` y retirar las reglas viejas de `search.css`.
- **Pedidos a Codex:** ninguno.

## 2026-11-22 · Pulido final del panel del cliente (antes del pulido del técnico y los puntos 3 a 8 del cierre)

- **Rama:** `feature/delgado/cliente/pulido-final`, desde `main` `c4da798` (#65 integrado); un solo PR.
- **Commits:**
  - TDD: `5e634fd` Pest en rojo, `ae57780` backend, `c05a030` y `2a11984` DEF-78, `385a5d0` Vitest en rojo;
  - una pantalla o grupo por commit (`5fd2f4e` a `1b28282`);
  - Cypress en `3a6ea02` y la S05-TC-234 adaptada.
- **Defectos:**
  - DEF-76: sensores en «Falla» sin lecturas (`no_data` y siembra con 24 h vigentes);
  - DEF-77: insignias partidas en Buscar técnicos por el choque con `technician.css`;
  - DEF-78: texto de desarrollo en el comunicado demo;
  - DEF-79: tabla de disponibilidad del perfil desarmada por `.tech-week`.
- **Decisión pendiente:** CLI-09, «Responde en ~N min» en el perfil (A: mediana de 30 días con 5 o más ofertas; B: no publicarla). Hoy se aplica B.
- **Pruebas:**
  - Pest S05-TC-380 a 387 (suite completa: 525/525, más el ajuste de S04-TC-142 explicado en el código: el titular recibe `specialty` y `from_iot_alert`);
  - Vitest S05-TC-388 a 403 (518/518), lint y build;
  - Cypress S05-TC-404 a 406 y e2e-cierre en la rama: e2e-cierre en la rama, run `45055447761` (`81d71b1`): **104 casos, 0 fallos** (S01 17, S02 17, S03 17, S04 18 y S05 35). La primera corrida (`45054900228`) encontró S05-TC-234, que esperaba `<details>` y se adaptó.
- **Capturas:** `evidencias/sprint-05/pulido-cliente/`, antes (66) y después (68). Las mediciones del después no muestran desborde, texto vertical, imágenes rotas ni controles de menos de 44 px.
- **Lecciones:**
  - Es el cuarto choque de clases entre paneles (DEF-70, 77 y 79, y los mini pasos `request-steps`). Lo nuevo del cliente lleva el prefijo `cx-` o `tcard-`.
  - En el pulido del técnico, conviene renombrar las clases genéricas de `technician.css` (`.tech-card`, `.tech-badges`, `.tech-week`) y retirar las viejas de `search.css`.
  - En esta máquina Cypress se cae al arrancar con «* is not a valid URL», antes de ejecutar las pruebas. Se valida en e2e-cierre.
- **Extensiones:** el lápiz flotante y el aviso «¿No escucha nada?» no son nuestros: no aparecen sin extensiones y no están en el código.
- **Pendiente:**
  - las imágenes de `public/img/equipos/`, que genera el equipo;
  - la subida de la foto propia del equipo;
  - el pulido del técnico y los puntos 3 a 8 del cierre.
- **Pedidos a Codex:** ninguno.

## 2026-11-19 · Cierre común S4-S5, punto 2: workflow «e2e-cierre» con las Cypress de S01 a S05 en verde

- **Rama:** `feature/pimentel/e2e-cierre/s05`, desde `main`, con `main` traído después de integrar el #64 (merge, sin `--force`).
- **Workflow:** `.github/workflows/e2e-cierre.yml`.
  - Un job por sprint, con MySQL 8.4, la API con 4 procesos, Vite y, desde el S4, Reverb, la cola y el scheduler.
  - Corre `scripts/run-e2e.mjs`; deja JUnit, capturas de fallos y el log de la API como artefactos, con un resumen por sprint.
  - Sin el JIT de opcache (DEF-73).
  - Es manual (`workflow_dispatch`) y también corre en `feature/pimentel/e2e-cierre/**`.
  - S07 no tiene Cypress ni siembra E2E.
- **Resultado:** sexta ejecución (`44539805436`, `b0c0512`), **101 casos, 0 fallos**: S01 17, S02 17, S03 17, S04 18 y S05 32. La meta de Cypress (14 o más) se cumple en todos los sprints. Evidencia en `evidencias/sprint-05/cierre/e2e/`, con un puntero desde `sprint-04/cierre/e2e/`.
- **Defectos con prueba en rojo:**
  - DEF-71: siembras sin la bienvenida marcada (S05-TC-376);
  - DEF-72: invitado sin JSON con 500 (S05-TC-377);
  - DEF-73: la API caía con SIGSEGV por el JIT (S05-TC-378 para el reloj E2E);
  - DEF-74: el carrusel con movimiento reducido tapaba sus controles (S05-TC-379).
- **DEF-75:** Cypress desactualizadas frente a los paneles nuevos; cada cambio está explicado en el código. S02-TC-071 a 075 se reescribieron (pedido de Pimentel): la 073 prueba franjas fijas y la 075, zonas (sin pausa, D-104).
- **`run-e2e`:**
  - avisa si un servicio termina;
  - vigila `/api/health` y, si no responde, registra los procesos PHP y `SHOW FULL PROCESSLIST` (solo con `E2E_MYSQL_ROOT_PASSWORD`, en la CI);
  - en la CI guarda capturas de fallo (`CI=true`).
- **Lección:** el JIT de opcache de `setup-php` rompe el servidor de desarrollo de PHP. En jobs que lo usen, desactivarlo.
- **Aviso:** durante el diagnóstico corrí dos veces un script sobre el slot A mientras Pimentel tenía `artisan test` corriendo en esa base; su corrida pudo dar fallos falsos.
- **Siguiente:** punto 3, accesibilidad automática con vitest-axe y cypress-axe.

## 2026-11-18 · Cierre común S4-S5, punto 1: SonarQube con Quality Gate aprobado

- **Rama:** `feature/pimentel/cierre-sonar/s05`, desde `main` `3f359ff` (#63 integrado). Termina el modo rápido.
- **Resultado:** análisis `sprint-05` (código nuevo desde `sprint-03`, cubre S4 y S5). Gate «TecnicoYa» **aprobado**:
  - fiabilidad, seguridad y mantenibilidad A;
  - cobertura nueva 89,8 %;
  - duplicación 0,33 %.
- **Antes y después:** 49 → 0 hallazgos de fiabilidad y 45 → 0 de mantenibilidad High. Detalle en `evidencias/sprint-05/cierre/sonar/README.md`.
- **Pedido de Pimentel:** corregir de verdad, sin marcar falsos positivos. Solo S5693 (`StoreMediaRequest`, 5 MB, D-46) lo aceptó Pimentel en la interfaz.
- **Cambios con efecto visible mínimo:**
  - fondos de diálogo como botón nativo «Cerrar al tocar fuera»;
  - `<dialog>` nativo en los diálogos de técnico, registro, panel legal y fotos;
  - tarjeta de comunicado con botón estirado;
  - menú «⋯» con flechas;
  - carruseles sin parada de tabulación en el contenedor.
- **Pruebas:**
  - S05-TC-374 (expresiones regulares) y S05-TC-375 (piezas separadas por complejidad);
  - tres pruebas ajustadas con explicación en el código;
  - Pest 514/514 (96,1 %), Vitest 501/501 (85,8 %), lint 0 y build correcto.
- **Pendiente:**
  - 332 hallazgos de mantenibilidad Medium, Low o Info, en `calidad/DEUDA-TECNICA.md`;
  - la captura del panel real de SonarQube, que exige la sesión del administrador. Se guardó un resumen generado desde la API.
- **Nota:** `scripts/initialize-quality.mjs --renovar-token` renueva el token de análisis (dura 30 días).
- **Siguiente:** punto 2, el workflow `e2e-cierre`, con la reescritura de S02-TC-071 a 075.

## 2026-11-18 · Revisión del #63 (antes de integrar): etiquetas del menú sin cortes

- **Rama:** la misma, `feature/pimentel/tecnico/t5-accesibilidad`. Pedido de Pimentel en la revisión del #63.
- **Commits:**
  - `e3917ea`: pruebas en rojo S05-TC-372 (Pest) y S05-TC-373 (Vitest);
  - `7d740c3`: implementación;
  - `c199372`, `e936300` y `d3b0328`: ajustes vistos en las capturas.
- **Cambios:**
  - **`PanelShell`, para técnico, cliente y administrador:**
    - el texto del ítem y su etiqueta van juntos en `.panel-nav-text`: el texto con `min-width: 0` y la etiqueta con `flex-shrink: 0`;
    - si no caben lado a lado (texto al 115 % o más), la etiqueta baja bajo el texto, que nunca se separa de su ícono;
    - el menú reserva la barra (`scrollbar-gutter: stable`) y solo la muestra al pasar el mouse;
    - con el menú contraído, el estado es un punto de color sobre el ícono y el tooltip lleva el texto completo.
  - **Verificación en el menú:** «Aprobado», «En revisión», «Falta N» u «Observado», con ícono. El texto completo va en `title`, `aria-label` y la descripción del ítem. La página de Verificación no cambia.
  - **Backend:** el texto completo dice «Faltan 2 documentos» cuando faltan los dos.
  - **Colores AA sobre el menú oscuro:** verde 6,1:1, ámbar 8,7:1, azul 6,1:1 y rojo suave 7,4:1. Letra de 12 px, que crece con el tamaño de texto.
  - **Visto en las capturas:** el Inicio del técnico se desbordaba a 390 px con texto al 150 % (430 px). Ahora la columna del Inicio y la oferta en vivo no crecen con su contenido, y Aceptar y Rechazar se apilan si no caben.
- **Pruebas:**
  - S05-TC-300 se adaptó: espera «Falta 1» en vez de «Falta un documento» (explicado en el commit).
  - Vitest 499 de 499, lint 0 y build correcto.
  - Pest: `TechnicianHomeTest` y `TechnicianOnboardingTest`, 12 de 12.
- **Capturas:** `docs/documentacion/evidencias/sprint-05/2026-11-18-d3b0328-revision-63-*`.
  - 1366 y 390, claro y oscuro, texto al 100 y al 150 %; técnico, técnico aprobado, cliente y administrador; menú contraído.
  - Mediciones en `…-capturas.json`: 20 capturas sin problemas (etiquetas dentro del menú, letra de 12 px o más, texto sin cortar y sin desborde).
- **Pedidos a Codex:** ninguno.

## 2026-11-18 · Panel del técnico, Fase T5 (modo rápido): accesibilidad, avisos, bienvenida, tutorial y Primeros pasos

- **Rama:** `feature/pimentel/tecnico/t5-accesibilidad`, desde `main` `797efc0` (#62 integrado); un solo PR.
- **Commits (TDD):** `555d9f3` Pest en rojo, `53e376a` backend, `fa73f97` Vitest en rojo, `4a078c6` frontend, `aadc6b4` Cypress escritas; `03a5083` `offer_alerts` solo para técnicos (la suite completa encontró S05-TC-240 en rojo: el cliente también lo recibía); `35138ac` y `e6bcb54` objetivos de 44 px y rótulo de «Avisos», vistos en las capturas; más la documentación.
- **Backend:**
  - **`/me/preferences`:** `offer_alerts` (sonido, vibración, destello y voz) en `users.offer_alert_prefs`, con los valores de D-112 (propuesta, opción A aplicada).
    - Solo el técnico los cambia; otro rol recibe 422.
    - Las claves ajenas se rechazan.
  - **`GET /technicians/me/home`:** `first_steps`, con 4 pasos hechos de las tareas del progreso (D-109): perfil, documentos, zonas y horarios, y servicio con tarifa.
  - **`DemoSeeder::firstVisit`:** `demo-tecnico-pendiente` vuelve a su primera visita en cada siembra (sin ajustes ni avisos); los técnicos verificados ya la vieron.
  - **`Sprint05E2ESeeder`:**
    - todos los técnicos E2E marcan la bienvenida y el tutorial como vistos, para no romper las Cypress anteriores;
    - `e2e-technician-nuevo` (por verificar, sin servicios, zonas ni documentos) empieza de cero en cada siembra.
- **Frontend:**
  - **Los 8 ajustes de accesibilidad** del cliente ya estaban en la cuenta del técnico desde la T1 (D-105). En la T5:
    - el dictado llega a los textos del Perfil profesional (`Dictation` exportado de `ProblemSearch`);
    - el modo simple agranda Aceptar y Rechazar.
  - **`offerAlerts.jsx`:**
    - pestaña «Avisos»: 4 interruptores, «Probar el aviso», alertas y vuelta atrás si falla;
    - `OfferAlertWatcher` avisa de cada oferta nueva desde cualquier página (la primera carga no avisa): sonido con Web Audio, `navigator.vibrate`, destello (fijo con «Reducir animaciones») y voz es-PE, con anuncio para lectores de pantalla;
    - «Leer la oferta en voz alta» en la oferta en vivo.
  - **`ClientOnboarding` generalizado** (`cards`, `steps` y `onAlerts`). `TechnicianOnboarding` suma la tarjeta «Avisos de ofertas más notorios» y un tutorial de 5 pasos: Ofertas, Primeros pasos, Mi negocio, campana y cuenta, y «Aa». Se repite desde Ayuda › Cómo funciona sin volver a marcarlo.
  - **`FirstSteps`** en el Inicio; desaparece al completarse.
  - **WCAG 2.1 AA:**
    - el rótulo «Mañana» no se corta con texto al 150 % en el celular (medido);
    - «Saltar al contenido», «Abrir menú», los botones del carrusel (también «Pantalla completa») y los botones de texto miden 44 px en el panel del técnico (medido: ningún control por debajo de 44 px en las capturas).
- **Decisiones:**
  - D-111 aprobada (opción A, Pimentel, 2026-11-18).
  - D-112 pendiente: valores por omisión de los avisos.
- **Pruebas:**
  - Pest: S05-TC-354 a 356; suite completa 513 de 513 (`2026-11-18-e6bcb54-tecnico-t5-pest-verde.txt`).
  - Vitest: S05-TC-357 a 368; 498 de 498, más lint y build.
  - Capturas: `docs/documentacion/evidencias/sprint-05/2026-11-18-e6bcb54-tecnico-t5-*` (1366 y 390, tema claro; bienvenida, 5 pasos del tutorial, Primeros pasos, Avisos, Cómo funciona, modo simple y agenda al 150 %), con mediciones en `…-capturas.json`: sin desborde, burbuja siempre dentro y «Mañana» sin cortar.
  - Cypress escritas sin ejecutar: S05-TC-369 a 371 (`sprint-05/technician-onboarding.cy.js`).
  - Adaptadas, con explicación en el código:
    - S05-TC-283 («Avisos» con interruptores);
    - el técnico simulado de `staffShell.test.jsx` ya vio la bienvenida;
    - S05-TC-356 recibe una contraseña sintética para la siembra E2E.
- **Lección:** la primera corrida completa de Pest coincidió con las capturas, que hacen `migrate:fresh` en la misma base del slot A, y dio 95 fallos falsos (QueryException y Deadlock). Nunca correr Pest y el script de capturas a la vez.
- **Pendiente para el cierre común (pedido de Pimentel, 2026-11-18):**
  - reescribir las Cypress S02-TC-071 a 075 sobre las pantallas nuevas, junto con la ejecución de todas las Cypress (cliente, S4 y técnico);
  - catálogo, contrato y avances de T1 a T5.
- **Pedidos a Codex:** ninguno.

## 2026-11-18 · Revisión del #62 (antes de integrar): botones, diálogos, selector de subcategorías y tarifa S/ 120,00

- **Rama:** la misma, `feature/pimentel/tecnico/t4-negocio`; commit `3d1da0e` (pedido de Pimentel en la revisión del #62).
- **Botones secundarios (los tres roles, `panel.css`):**
  - al pasar el mouse y con el foco se rellenan con el acento y el texto sobre acento (claro: #1f6f6b con blanco, 5,9:1);
  - «Quitar» se rellena de rojo suave con el texto rojo oscuro;
  - transición suave, apagada con «Reducir animaciones».
- **`TechDialog` (`businessCommon.jsx`), montado con un portal en `body`:**
  - centrado, con el fondo oscurecido y desenfocado;
  - entrada con escala y profundidad (la perspectiva solo vive dentro de la animación);
  - hasta 760 px de ancho con desplazamiento interno; pantalla completa en el celular;
  - foco atrapado; Esc o el fondo lo cierran y el foco vuelve al botón que lo abrió;
  - Cancelar y Guardar fijos al pie.
- **«Añadir servicio» en el diálogo:**
  - buscador y filtros por especialidad (Todas, Cómputo, Refrigeración comercial y Electricidad) con su ícono y color;
  - tarjetas iguales agrupadas por especialidad (2 columnas; 1 en el celular) con la descripción o la tarifa sugerida;
  - «Ya lo ofreces» desactivadas;
  - flechas, Inicio, Fin, Enter y Espacio;
  - el formulario aparece debajo del grupo de la tarjeta elegida;
  - sin resultados: «No encontramos “…”. Prueba con otra palabra».
- **Portafolio:** «Añadir trabajo» y «Editar» abren el mismo diálogo.
- **Tarifa:** `soles()` en `format.js` da «S/ 120,00» y «S/ 1 200,00», como `feeLabel` de las ofertas.
- **Defectos:** DEF-70 (choque de clases CSS con `marketplace.css` y `search.css`), corregido.
- **Pruebas:**
  - Vitest: S05-TC-342, 343 y 345 actualizadas; S05-TC-353 nueva (diálogo).
  - Las 30 del técnico, lint y build en verde.
  - La suite completa dio tiempos límite al azar en local (5 s), con el servidor de desarrollo del usuario (puerto 3000 y Vite) corriendo a la vez; aisladas pasan. Lo confirma la CI.
  - Sin cambios de backend.
- **Capturas:** `docs/documentacion/evidencias/sprint-05/2026-11-18-3d1da0e-tecnico-t4-*` (23 por ancho, con el estado al pasar el mouse y los diálogos), sin desbordes, controles nativos ni errores de página. Las `582ec09` quedan como el antes.
- **Siguiente:** T5 desde **S05-TC-354**.

## 2026-11-17 · Panel del técnico, Fase T4 (modo rápido): Mi negocio y Estadísticas

- **Rama:** `feature/pimentel/tecnico/t4-negocio`, desde `main` `4f484b0` (con #59, #60 y #61 integrados); un solo PR.
- **Commits (TDD):** `8327327` Pest en rojo, `cbfc25c` backend, `9899c88` Vitest en rojo y Cypress escritas, `5539851` frontend, `582ec09` ajustes vistos en las capturas, más la documentación.
- **Backend:**
  - `GET /technicians/me/stats?period=week|month` (`TechnicianStats`):
    - 8 semanas de lunes a domingo o 6 meses, en hora de Lima;
    - aceptadas, rechazadas, vencidas, tasa de aceptación (D-109), tiempo medio de respuesta y completados, por período y en total;
    - solo datos del propio técnico.
  - `GET /technicians/me/verification` (`TechnicianVerification`):
    - una tarjeta por documento obligatorio con Recibido, En revisión, Aprobado u Observado con la nota (D-106 y D-107);
    - el mismo estado general del menú;
    - tipos válidos (D-111, propuesta), límites y si puede pedir una nueva revisión.
  - `PATCH /technicians/me/portfolio/order` y migración `000038` (`portfolio_items.position`, inicial por `created_at`): lo nuevo va primero; el orden vale también en la galería pública.
  - `image_captions`: texto alternativo obligatorio en cada imagen nueva del portafolio (POST y PATCH). Las imágenes que ya estaban conservan el suyo.
  - Todo lo nuevo responde 403 al cliente y al administrador.
  - **Siembras:**
    - `DemoSeeder::verificationDocuments`: los 2 documentos obligatorios, PDF sintéticos privados, en los técnicos demo verificados; `demo-tecnico-pendiente` queda con uno en revisión y otro por subir;
    - `Sprint05E2ESeeder` los agrega a e2e-technician-frio, e2e-technician-perfil, e2e-demo-rosa y e2e-demo-diego;
    - `DemoTechnicianActivity::history`: historial de 30 a 158 días atrás para los gráficos, sin cambiar el Inicio.
- **Frontend (`features/technician/`):**
  - `ProfessionalProfile`: tarjetas Sobre mí, Forma de trabajo, Garantía y Experiencia; contador de caracteres; años con botones − y +; distrito base en una lista con estilo propio; vista previa en vivo sin llamar al perfil público.
  - `ServicesPage`: tarjeta por servicio con el ícono de la especialidad, la tarifa grande con «S/», «Qué incluye», Editar y Quitar (con confirmación); «Añadir servicio» con buscador y los rubros declarados.
  - `PortfolioPage`: antes y después con su etiqueta, texto alternativo obligatorio, Subir y Bajar, y Quitar con confirmación.
  - `VerificationPage`: aviso del estado general, tarjeta por documento con estado, ícono y nota, «Tipo de documento» como lista y subida con arrastrar y soltar, nombre del archivo y barra de progreso (`uploadWithProgress` en `http.js`, con XMLHttpRequest).
  - `StatsPage`: 4 indicadores, resumen en texto, 4 gráficos SVG de un solo eje (paleta validada en orden fijo, leyenda, detalle al pasar o al enfocar cada barra) y la tabla de datos; por semana y por mes.
  - Comunes en `businessCommon.jsx` y `business.css`; todo respeta «Reducir animaciones».
- **Decisiones:** D-103 a D-108 pasan a «Decisiones tomadas» sin cambiar su texto ni su fecha (pedido de Pimentel). **D-111** queda pendiente: lista de «Tipo de documento» (A, recomendada y aplicada: los 2 obligatorios más «Otro documento de respaldo»; B: solo los 2).
- **Defectos:** DEF-69 (menú «Aprobado» con la página «No has adjuntado documentos»), corregido.
- **Pruebas:**
  - Pest: S05-TC-331 a 339 en verde; suite completa 510 de 510 (5901 aserciones) en el slot A.
  - Vitest: S05-TC-340 a 349; 485 de 485, más lint y build.
  - Cypress escritas sin ejecutar: S05-TC-350 a 352 (`sprint-05/technician-business.cy.js`).
  - Evidencias del rojo: `2026-11-17-8327327-tecnico-t4-pest-rojo.txt` y `2026-11-17-9899c88-tecnico-t4-vitest-rojo.txt`.
- **Pruebas adaptadas, con explicación en el código:**
  - S02-TC-007, S02-TC-042 y S05-TC-196 envían el texto alternativo de sus imágenes nuevas;
  - S05-TC-299: Estadísticas ya no es «Próximamente».
- **Capturas:** `docs/documentacion/evidencias/sprint-05/2026-11-18-582ec09-tecnico-t4-*`, a 1366 y 390 en tema claro: 18 pantallas por ancho, con Rosa (aprobada) y Diego (observado). Incluyen las mediciones (`*-capturas.json`: sin desborde horizontal, sin controles nativos y sin errores de página) y el script. Las imágenes del antes y el después se dibujan en un canvas (sintéticas).
- **Pendiente para el cierre común:**
  - Cypress del S2 del técnico que usaban el panel viejo: S02-TC-071, 072 y 074 se suman a la 073 y la 075, que quedaron obsoletas en la T3. Hay que reescribirlas sobre las pantallas nuevas.
  - Catálogo, contrato (§ de stats, verification y order) y avance de la T4.
  - `Sprint02Portal` y `TechnicianPanel` ya no se usan en la app; solo los usan sus Vitest del S2. Retirarlos en el cierre.
- **Siguiente:** Fase T5 desde S05-TC-354 (la 353 la usa la revisión del #62), D-112 y DEF-71.
- **Pedidos a Codex:** ninguno.

## 2026-11-17 · Corrección de Mi agenda del técnico: navegación de semanas y contador «Visitas»

- **Rama:** `feature/pimentel/tecnico/t3-agenda-semanas`, desde `feature/pimentel/tecnico/t3-trabajos` (`7f7f713`), porque Mi agenda aún no estaba en `main`; PR #59. Tras integrarse el #58, se trajo `main` (merge `6e6e6e8`) y el diff quedó solo en esta corrección, más D-109 pasada a «Decisiones tomadas» (pedido de Pimentel).
- **Cambios (solo frontend, sin backend):**
  - «Semana anterior», «Esta semana» y «Semana siguiente» en un grupo segmentado de 3 botones iguales, con chevrons SVG de 20 px (trazo 2,6), resaltado en hover y en foco; en el celular las flechas muestran solo el ícono, con `aria-label`.
  - «Esta semana» siempre visible, con `aria-disabled` y atenuado en la semana actual.
  - El rango tiene ancho fijo (no se mueve) y lleva la etiqueta «Semana actual», «Próxima semana», «Semana pasada» o «En/Hace N semanas» (`weekTag`).
  - La semana vive en el estado (su lunes, hora de Lima) y el rango se calcula en el cliente. **Defecto visto en las capturas del antes:** con la respuesta aún sin pintar, «Semana anterior» partía de la semana vieja y volvía a la actual.
  - Contadores centrados (`inline-flex`, `align-items`/`justify-content: center`, `line-height: 1`, alto fijo): leyenda «Visitas» (se desviaba 2,9 px porque heredaba el `inline-flex` de `.tech-legend span`), casillas de la semana (1 a 1,5 px con texto al 150 %; en el celular, círculo fijo de 18 px) y contador numérico del menú (`panel.css`, común a todos los paneles).
- **Pruebas:**
  - Vitest: S05-TC-329 («Esta semana» desactivado en la actual) y S05-TC-330 (flechas sin carrera y etiqueta). S05-TC-324 se ajustó porque el nombre accesible de la flecha ya no lleva «›». Rojo `d4d9656` (3 fallan) y verde `ae01040`; 475 Vitest, lint y build en verde.
  - Sin Pest ni Cypress nuevas (no hay cambios de backend ni de flujo).
- **Capturas:** `docs/documentacion/evidencias/sprint-05/2026-11-17-*-tecnico-agenda-{antes,despues}-*` a 1366 y 390, en claro y oscuro, con foco y con texto al 150 %, más las mediciones (`*-capturas.json`) y el script.
- **Fuera de alcance, visto en las capturas:** con texto al 150 % en el celular, el rótulo «Mañana» de la columna de franjas se corta (ya pasaba antes). Queda como pendiente de la T5 en `PLAN-PANEL-TECNICO.md`.
- **Pedidos a Codex:** ninguno.

## 2026-11-17 · CI: `npm audit` de producción (D-110, DEF-67) y S07-TC-125 determinista (DEF-68)

- **Rama:** `feature/pimentel/calidad/ci-audit-y-s07-125`, desde `main` `3345227` (#60 integrado); un solo PR, que se integra **antes** del #58 y del #59.
- **Motivo:** al traer `main` al #58 (merge `5dd3068`), su CI falló por dos causas ajenas a él:
  - `npm audit`: aviso alto de `picomatch` ≤ 4.0.7 sin parche publicado;
  - S07-TC-125: prueba intermitente.
- **`npm audit` (D-110, opción A de Pimentel):**
  - **Bloquea:** `npm audit --omit=dev --audit-level=high`.
  - **No bloquea:** el informe completo `npm-audit.json` en `frontend-reportes`, más un resumen en el log y en el resumen del job (`scripts/resumen-npm-audit.mjs`).
  - **DEF-67:** CVE-2026-112366, registrado como «Riesgo aceptado»; solo afecta a desarrollo (vite y vitest).
  - **Revisión:** cuando salga `picomatch` 4.0.8 o en el cierre del sprint, lo que ocurra primero.
  - Actualicé la definición de terminado en AGENTS.md §8 y en PLAN-MAESTRO-v3.
  - Sin `npm audit fix --force` y sin cambiar vite ni vitest.
- **S07-TC-125 (DEF-68):**
  - **Causa:** la lotería de sesiones de Laravel (`[2, 100]`, con `SESSION_DRIVER=database`) agregaba al azar un `delete from sessions` y el conteo daba 17 contra 16.
  - **Arreglo:** la prueba fija `session.lottery` en `[0, 100]`, con un comentario.
  - **Verificación con la lotería forzada al 50 %:** 20 de 20 aprobadas con el arreglo y 9 fallos de 20 sin él.
- **Pruebas en local:**
  - `AdminInsightsTest`: 8 de 8;
  - Vitest: 465 de 465, más lint y build;
  - `npm audit --omit=dev --audit-level=high`: 0;
  - evidencias en `docs/documentacion/evidencias/sprint-05/2026-11-17-{e9308a1,0e5e3bf}-*`.
- **Siguiente:**
  1. Cuando se integre, traer `main` al #58 otra vez, esperar su CI y avisar.
  2. Luego hacer lo mismo con el #59.

## 2026-11-17 · Seguridad: laravel/framework a v12.72.0 (DEF-66, CVE-2026-128083)

- **Rama:** `feature/pimentel/seguridad/laravel-12-71`, desde `main` `355e2e1`; PR #60, que se integra **antes** del #58 y del #59.
- **Motivo:** desde el 2026-11-13, `composer audit` falla en la CI por GHSA-63hm-g96r-2m2q (gravedad baja: inyección en la salida de tareas de Concurrency Process), que afecta a `laravel/framework` < 12.71.0. Usábamos la v12.69.3.
- **Cambio:**
  - `composer update laravel/framework` sin `-W` (opción A, elegida por Pimentel);
  - el lock solo cambia `laravel/framework` (v12.69.3 a v12.72.0), sin arrastrar otros paquetes;
  - `composer.json` sin cambios.
- **Pruebas:**
  - `composer audit` sin avisos;
  - Pest completo en el slot A: 496 aprobadas (5679 aserciones);
  - evidencias en `docs/documentacion/evidencias/sprint-05/2026-11-17-4391d72-*`.
- **Siguiente:** cuando se integre, actualizar el #58 con `main` (merge, sin `--force`), esperar su CI y después hacer lo mismo con el #59. El pendiente de la T5 (rótulo «Mañana» cortado con texto al 150 % en el celular) quedó anotado en `PLAN-PANEL-TECNICO.md` dentro del #59.

## 2026-11-10 · Panel del técnico, Fase T3 (modo rápido): Ofertas, Mis trabajos, Mi agenda y Zonas

- **Rama:** `feature/pimentel/tecnico/t3-trabajos`, desde `main` `355e2e1` (PR #57 integrado); un solo PR, sin migraciones.
- **Backend (`TechnicianJobs`):**
  - `GET /technicians/me/jobs`:
    - `tab` (asignados, en curso, completados o cancelados), `q` (hasta 60 caracteres) y paginación;
    - `counts` por pestaña;
    - orden por la visita o por lo más reciente;
    - línea de tiempo;
    - la dirección solo si el trabajo está asignado, en curso o completado.
  - `GET /technicians/me/jobs/{id}`: 404 si el trabajo es ajeno.
  - `GET /technicians/me/agenda?week=`: semana de lunes a domingo, hora de Lima, solo citas confirmadas.
  - Todo responde 403 a clientes y administradores.
- **Frontend:**
  - **Ofertas:** Pendientes, con la tarjeta del Inicio por vencimiento, e Historial, con el estado como etiqueta de color y paginación. Las fechas se leen como «mié 11 nov · 08:00–10:00 (Mañana)».
  - **Mis trabajos:**
    - pestañas con contador;
    - búsqueda con espera de 300 ms;
    - paginación, esqueleto de carga y estado vacío por pestaña;
    - tarjetas con dirección o aviso de privacidad, y línea de tiempo.
  - **Zonas y disponibilidad:**
    - semana 7 × 3 con casillas que se activan con un clic;
    - chips de distrito;
    - vista previa «Así te ven los clientes»;
    - doble validación (al menos una franja y un distrito) y alertas;
    - `PUT availability` con las franjas contiguas unidas y `pause: null` (D-104).
  - **Mi agenda:** semana con hoy resaltado y el número de visitas por franja, navegación entre semanas, lista de visitas y el mismo editor.
  - `format.js` con la fecha legible y la conversión entre horarios y franjas.
- **Cypress del S4:** `login` abre «Ofertas» cuando entra un técnico.
- **Decisiones:** D-109 aprobada.
- **Pruebas:**
  - Pest: S05-TC-313 a 317;
  - Vitest: S05-TC-318 a 325, más las 379 Vitest en verde;
  - Cypress escritas sin ejecutar: S05-TC-326 a 328 (`sprint-05/technician-work.cy.js`).
- **Pruebas adaptadas, con explicación en el código:** S05-TC-285, 299 y 303.
- **Capturas:** `docs/documentacion/evidencias/sprint-05/2026-11-10-a0c69d9-tecnico-t3-*`.
- **Límite:** sin acciones «Iniciar» ni «Completar» (son del módulo de atención, Sprint 6). Los horarios personalizados que no coinciden con las franjas se ajustan al guardar, y la pantalla lo avisa.
- **Pendiente para el cierre común:** ejecutar las Cypress (también las del S4 con el `login` nuevo); catálogo, contrato y avance de la T3.
- **Siguiente:** Fase T4 desde S05-TC-331 (la 329 y la 330 las usa la corrección de Mi agenda), con el diseño anotado en `PLAN-PANEL-TECNICO.md`.
- **Pedidos a Codex:** ninguno.

## 2026-11-10 · Panel del técnico, Fase T2 (modo rápido): menú del técnico e Inicio con oferta en vivo

- **Rama:** `feature/pimentel/tecnico/t2-inicio`, desde `main` `95df11a` (PR #56 integrado); un solo PR.
- **Backend:**
  - `GET /technicians/me/home` (`TechnicianHome`), solo del propio técnico (403 a otros roles):
    - verificación con su estado (D-106 y D-107);
    - ofertas pendientes;
    - indicadores de 30 días;
    - «Mi día» por franja, solo con el distrito;
    - progreso del perfil con 8 tareas e insignias calculadas.
  - La oferta trae `request.specialty` (campo nuevo; S04-TC-140 ajustada).
  - `tecnicoya:demo-offer {email} {--urgent}` (D-108):
    - solo con `APP_ENV=local` y para `demo-tecnico-…@example.test`;
    - solicitud dirigida de demo-cliente por el matching real, en una franja de la disponibilidad del técnico;
    - la oferta dura 10 minutos.
  - `DemoTechnicianActivity` en el DemoSeeder, para demo-tecnico-computo: 12 ofertas (9 aceptadas, 1 rechazada, 2 vencidas), 5 trabajos completados, 1 en curso y 1 asignado hoy, 1 asignado mañana y 1 cancelado. Se reconoce por su rótulo, así que no se duplica.
- **Frontend:**
  - `features/technician/` (`TechnicianApp`, `TechnicianHome`, `OfferSpotlight`, `TechnicianHelp` y `technician.css`).
  - **Menú:**
    - Trabajo, Mi negocio, Mi desempeño y Ayuda;
    - «Próximamente» con `aria-disabled` en Mis trabajos y Mi agenda (T3), Estadísticas (T4), Calificaciones (S6), Ganancias (S8) y Reportar;
    - contadores: ofertas con punto que late, porcentaje del perfil y estado de la verificación.
  - **Inicio:**
    - saludo;
    - oferta en vivo con anillo de 10 minutos (verde, ámbar y rojo, con el tiempo en texto) y cola por vencimiento;
    - estado vacío;
    - indicadores animados que respetan «Reducir animaciones»;
    - Mi día;
    - progreso con tareas («Hacerlo» lleva a la sección o abre la cuenta) e insignias con texto;
    - comunicados al final.
  - **Mi negocio:** usa los editores actuales con `TechnicianPanel only=…` hasta la T4.
  - **Hooks compartidos con la bandeja del S4:** `useOfferResponse`, `useOffers` y `useCountdown`.
  - `ConfirmDialog` acepta contenido.
- **Decisiones:** D-109 propuesta, con los valores del Inicio (umbrales del anillo, indicadores, tareas, insignias y saludo).
- **Defectos:** DEF-64 (el motivo del rechazo quedaba detrás del fondo del diálogo), corregido también en la bandeja del S4.
- **Pruebas:**
  - Pest: S05-TC-291 a 298, más 250 Pest del S4 y del S5 en verde;
  - Vitest: S05-TC-299 a 306;
  - Cypress escritas sin ejecutar: S05-TC-307 a 309 (`sprint-05/technician-home.cy.js`).
- **Pruebas adaptadas, con explicación en el código:** S04-TC-140, S01-TC-017, S07-TC-070 y S05-TC-285 y 287.
- **Capturas:** `docs/documentacion/evidencias/sprint-05/2026-11-10-4244f01-tecnico-t2-*`, con `e2e-technician-perfil`, la historia demo y una oferta abierta con `tecnicoya:e2e open-round`.
- **Pendiente para el cierre común:** ejecutar las Cypress nuevas; catálogo, contrato (§ del Inicio del técnico y `tecnicoya:demo-offer`) y avance de la T2; confirmar D-109.
- **Correcciones pedidas antes de integrar el #57 (misma rama):**
  - **Ofertas en espera:** tarjetas con borde y fondo suave, ícono de la especialidad en círculo, mini anillo con el mismo color verde, ámbar o rojo, «Vence a las HH:MM» destacado, «Ver» como botón primario y el título con contador («2 ofertas en espera»).
  - **Barra superior (los tres roles):** la campana, «Aa» y el avatar se ven activos (color de acento con el ícono en blanco) mientras su panel está abierto, con hover y foco visibles.
  - **Panel «Aa»:**
    - botón real «Leer la pantalla en voz alta» con ícono de parlante, que cambia a «Detener lectura» con estilo activo;
    - «Alto contraste» como interruptor de TécnicoYa;
    - «Más ajustes en tu cuenta» abre la cuenta en la pestaña Accesibilidad.
  - **DEF-65:** a 390 px el panel «Aa» salía por la izquierda de la pantalla.
  - **Pruebas:** S05-TC-310 a 312 (Vitest); S05-TC-225 y 304 adaptadas con explicación.
  - **Capturas:** `2026-11-10-daf2cc9-tecnico-t2-ajustes-*`.
  - **Diseño de la T3 y la T4:** anotado en `PLAN-PANEL-TECNICO.md` («Diseño pedido para la T3 y la T4»).
- **Siguiente:** Fase T3 (Ofertas, Mis trabajos y Agenda) desde S05-TC-313.
- **Pedidos a Codex:** ninguno.

## 2026-11-10 · Panel del técnico, Fase T1 (modo rápido): base común del técnico y del administrador

- **Rama:** `feature/pimentel/tecnico/t1-base`, desde `main` `e5d9d8d` (PR #55 integrado); un solo PR con backend y frontend.
- **Backend:**
  - migración `000037` (`users.accessibility_prefs`, `onboarding_completed_at`, `tour_completed_at` y `offer_alert_prefs`; copia los datos de `client_profiles`);
  - `GET/PUT /me/preferences` para los tres roles; `/client/me/preferences` usa el mismo controlador (D-105);
  - `/me` trae `preferences` para todos (y `client_profile.preferences` por compatibilidad);
  - `POST /me/sessions/revoke-others` (conserva la sesión actual, sube `auth_version` y audita `auth.sessions_revoked`);
  - avisos `technician.verification.approved` y `rejected` al decidir la revisión, y `offer.expired` al técnico cuando vence su oferta; categorías `verification` y `cancel` en la campana.
- **Frontend:**
  - el técnico y el administrador usan `PanelShell` con `modern`: ☰ junto al logo, campana, «Aa», avatar y abajo solo «Ir al sitio»;
  - panel de la cuenta con pestañas por rol: técnico (Mi cuenta, Seguridad, Accesibilidad, Avisos como Próximamente y Apariencia) y administrador (sin Avisos);
  - Seguridad: cambiar la contraseña y «Cerrar las otras sesiones» con confirmación;
  - un solo indicador de conexión en la barra superior (`data-cy=connection`); `ConnectionStatus` no se muestra dentro del panel;
  - página completa de Notificaciones para el técnico y el administrador; estado vacío de la campana según el rol;
  - el Inicio del técnico ya no repite la lista de avisos (la tiene la campana).
- **Decisiones:** D-105, D-106 y D-107 aprobadas; D-108 (comando local `tecnicoya:demo-offer`) registrada; se implementa en la T2.
- **Defectos:** DEF-62 (foco perdido tras confirmar «Cerrar las otras sesiones») y DEF-63 (ícono de «Cerrar sesión» separado del texto a 390 px), los dos corregidos.
- **Pruebas:**
  - Pest: S05-TC-275 a 281, más 376 Pest afectadas en verde (S1, S2 de verificación, S4, S5 y S7);
  - Vitest: S05-TC-282 a 287;
  - Cypress escritas sin ejecutar: S05-TC-288 a 290 (`sprint-05/staff-shell.cy.js`).
- **Pruebas adaptadas, con explicación en el código:**
  - S07-TC-057, 061, 062, 063, 070, 071 y 129: Mi perfil, el tema y «Cerrar sesión» pasan al panel de la cuenta;
  - S05-TC-225 y 244 a 256: el guardado pasa a `/me/preferences`;
  - Cypress S04-TC-093 a 095: miran el indicador de la barra superior;
  - `openProfile` abre siempre el avatar.
- **Capturas:** `docs/documentacion/evidencias/sprint-05/2026-11-10-b5d57a1-tecnico-t1-*` (técnico y administrador, 1366 y 390, tema claro). Sin Reverb en ese entorno, el indicador sale «Sin conexión».
- **Pendiente para el cierre común:**
  - ejecutar las Cypress nuevas y las adaptadas;
  - catálogo, contrato y avance de la T1;
  - las columnas viejas de `client_profiles` (accesibilidad, bienvenida y tutorial) quedan sin uso y se pueden borrar en el cierre.
- **Siguiente:** Fase T2 (menú del técnico e Inicio) desde S05-TC-291, con `tecnicoya:demo-offer`.
- **Pedidos a Codex:** ninguno.

## 2026-11-10 · Panel del técnico, Fase T0 (plan, sin código de producto)

- **Rama:** `feature/pimentel/tecnico/t0-plan`, desde `main` `9c3675d` (PR #54 integrado); un solo PR de documentación.
- **Entregado:** `PLAN-PANEL-TECNICO.md` (inventario, pantallas, endpoints, migraciones, IDs por fase, riesgos y reutilización del cliente).
- **Decisiones:** D-103 aprobada; D-104 aprobada (alcance del panel del técnico, IDs S05 desde S05-TC-275); D-105, D-106 y D-107 propuestas (preferencias en `users`, estados de documentos, documentos obligatorios e insignias).
- **Pruebas:** ninguna (fase de plan). Siguiente ID: S05-TC-275; siguiente defecto: DEF-62.
- **Pendiente para el cierre común (cliente y técnico):**
  - SonarQube S4, S5 y el código del técnico;
  - workflow «e2e-cierre» y todas las Cypress;
  - vitest-axe y cypress-axe;
  - mutación en Linux;
  - promociones con audiencia «clientes Premium» y Reverb en sensores;
  - bienvenida y tutorial del administrador;
  - catálogo, contrato, avances, INFORME-SPRINT-04/05 y resumen para el informe Word.
- **Siguiente:** Fase T1, cuando Pimentel revise el plan.
- **Pedidos a Codex:** ninguno.

## 2026-11-10 · Panel del cliente final, Fase 6 (modo rápido): plan Premium «Mi hogar / Mi negocio» con sensores IoT simulados

- **Rama:** `feature/pimentel/cliente/premium-iot`, desde `main` `b57521f`; un solo PR.
- **Backend:** migración `000036` (plan, `client_equipment`, `iot_devices`, `iot_readings`, `iot_alerts` y `service_requests.equipment_id`); middleware `premium` (403 a free y otros roles); `PATCH /admin/users/{id}/plan` con motivo y auditoría; `tecnicoya:iot-simulate` cada 10 min (solo demo o `IOT_SIMULATION=true`); alertas por umbral y mantenimiento con aviso `iot.alert`; solicitud desde la alerta con la misma validación, idempotencia y matching.
- **Frontend:** Mis equipos, Sensores IoT (franja de demostración, estado con ícono y texto, valor, umbral, gráfico de 24 h con resumen, actualización cada 30 s), Alertas, Promociones y Garantías de ejemplo; acción de plan en el detalle del usuario.
- **Datos:** DemoSeeder deja a demo-mype Premium y a demo-cliente free; `Sprint05E2ESeeder` crea `e2e-client-premium`.
- **Decisiones:** D-102 aprobada (correo propio en `/me`); D-103 propuesta (valores de la Fase 6).
- **Pruebas:** S05-TC-258 a 265 (Pest), 266 a 271 (Vitest); Cypress 272 a 274 escritas. S07-TC-136 adaptada. Capturas `2026-11-10-8e90359-premium-*`.
- **Pendiente para el cierre:** audiencia «clientes premium» en los comunicados del administrador, Reverb en el panel de sensores (hoy se actualiza cada 30 s), Cypress, catálogo, contrato §14, avance y evidencias.
- **Siguiente:** Fase 7 (cierre del panel del cliente).
- **Pedidos a Codex:** ninguno.

## 2026-11-10 · Panel del cliente final, Fase 5 (modo rápido): accesibilidad en la cuenta, bienvenida y tutorial

- **Rama:** `feature/delgado/cliente/accesibilidad`, desde `main` `8152f9e`; un solo PR.
- **Backend:** migración `000035` (`accessibility_prefs`, `onboarding_completed_at` y `tour_completed_at`) y `GET/PUT /client/me/preferences` con lista blanca; `/me` trae las preferencias para aplicarlas antes del primer render.
- **Frontend:** 8 ajustes (tamaño, alto contraste, fuente legible, reducir animaciones, foco grueso, leer en voz alta, dictado y modo simple), bienvenida con tarjetas de preferencia (D-97), tutorial de 4 pasos repetible desde «Cómo funciona», dictado con el aviso de Google y «Saltar al contenido». Fuente Atkinson Hyperlegible con `@fontsource` (OFL, sin CDN).
- **Pruebas:** S05-TC-240 a 243 (Pest), 244 a 249 y 253 (Vitest); Cypress S05-TC-250 a 252 escritas. Los ayudantes de Cypress omiten la bienvenida (`dismissOnboarding`). Capturas `2026-11-10-5d8257c-accesibilidad-*`.
- **Pendiente para el cierre:** vitest-axe y cypress-axe en las pantallas principales (no se agregaron en modo rápido), ejecutar Cypress, catálogo, contrato §13, avance y evidencias.
- **Ajustes de diseño del 2026-11-10 (misma rama, pedido de Pimentel):** el tutorial expande el menú contraído o abre el cajón, desplaza la zona con `scrollIntoView` centrado, mide en cada cuadro y coloca la burbuja siempre dentro de la pantalla. «Tu cuenta» pasa a diálogo centrado (hasta 880 px, fondo desenfocado) con avatar, correo y plan, pestañas con ícono y acento, tarjetas de tema y controles con los colores de TécnicoYa. `/me` suma el correo solo para su dueño. S05-TC-254 (Pest) y 255 a 257 (Vitest). Capturas `2026-11-10-e4222dc-cuenta-tutorial-*`.
- **Siguiente:** Fase 6 (Premium IoT) desde S05-TC-258.
- **Pedidos a Codex:** ninguno.

## 2026-11-10 · Panel del cliente final, Fase 4 (modo rápido): barra superior, panel del avatar y menú nuevo

- **Rama:** `feature/delgado/cliente/shell-menu`, desde `main`; un solo PR con backend y frontend.
- **Backend:** migración `000034` (`client_addresses`, `communication_prefs` y `sidebar_collapsed`); `/client/addresses`, `/client/me/communication` y `sidebar_collapsed` en `/me`. D-101 quedó aprobada.
- **Frontend:** ☰ junto al logo, campana con «Marcar todas como leídas», «Aa», panel del avatar con 5 pestañas, menú sin CUENTA (Servicios, Mi hogar / Mi negocio con candado, Descubre y Ayuda) y direcciones guardadas en el paso 4.
- **Pruebas:** S05-TC-217 a 221 (Pest) y 222 a 231 (Vitest) en verde; Cypress S05-TC-232 a 234 escritas sin ejecutar. Capturas `2026-11-10-7a92bee-shell-*` (1366 y 390, claro).
- **Pruebas adaptadas:** S05-TC-026, 035, 036 y 037, S01-TC-016, 076 y 084, y las Cypress del S1 (`logout()` y `openProfile()` abren el panel del avatar).
- **Rediseño de la campana (pedido de Pimentel el 2026-11-10, misma rama):** `/notifications` suma `category` y `context` (pedido, solicitud, especialidad y subcategorías). Panel y página con «N nuevas», pestañas Todas y No leídas, grupos Hoy, Ayer y Anteriores, repetidos agrupados, tiempo relativo, estado vacío y pantalla completa en el celular. S05-TC-235 (Pest) y 236 a 239 (Vitest). Capturas `2026-11-10-9fb09c6-campana-*`. La Fase 5 empieza en S05-TC-240.
- **Pendiente para el cierre:** catálogo, contrato §12, avance y evidencias detalladas de la Fase 4; ejecutar Cypress. La pestaña Accesibilidad trae lo básico; el resto de ajustes y guardarlos en la cuenta van en la Fase 5.
- **Pedidos a Codex:** ninguno.

## 2026-11-09 · Panel del cliente final, Fase 3: Buscar técnicos y perfil del técnico modernos (D-101 propuesta)

- **Ramas:**
  - `feature/mayhuasca/cliente/perfil-publico-v2`, desde `main` `1554edc`: API, migración `000033` y DemoSeeder;
  - `feature/delgado/cliente/buscar-perfil`, apilada sobre la anterior: SPA, datos E2E del S5 y documentos.
- **Detalle:**
  - `docs/avances/mayhuasca/cliente/perfil-publico-v2/avance.md`;
  - `docs/avances/delgado/cliente/buscar-perfil/avance.md`;
  - contrato S5 §11.
- **Pruebas:**
  - S05-TC-181 a 216: 16 Pest, 16 Vitest y 4 Cypress;
  - Pest 462/462 y Vitest 418/418; lint, build y auditorías aprobados;
  - 48 capturas sin defectos, tras dos rondas de corrección (S05-TC-215 y 216).
- **Pendiente:**
  - confirmar D-101;
  - ejecutar las Cypress S05-TC-211 a 214, la del S3 adaptada y las del S5 anteriores (S05-TC-146, 147, 178 y 179) cuando haya 1,5 GB libres.
- **Modo rápido (pedido de Pimentel el 2026-11-09, hasta terminar la Fase 6):**
  - un PR por fase, con backend y frontend juntos: el #51 reemplaza al #50;
  - capturas solo a 1366 y 390 en tema claro.
- **Pendiente para el cierre:**
  - ejecutar Cypress (solo se escriben las specs);
  - mutación y SonarQube;
  - separar los commits de prueba en rojo;
  - actualizar catálogo, contrato, avances y evidencias detalladas de las Fases 4 a 6.
- **Siguiente:** la Fase 4 (barra superior y menú) desde S05-TC-217, cuando Pimentel revise la Fase 3.
- **Pedidos a Codex:** ninguno.

## 2026-11-08 · D-100 aprobada: motivo de cancelación de una lista cerrada

- **Rama:** `feature/mayhuasca/cliente/cancelacion-motivos` (PR #49), hacia `main` desde que se integró el #47. Detalle en `docs/avances/mayhuasca/cliente/cancelacion-motivos/avance.md`.
- **Cambios:** migración `000032` (`cancellation_reason_code`), validación de la lista y diálogo con seis opciones grandes.
- **Pruebas:** Pest 445/445; Vitest 400/400; Cypress S05-TC-179 adaptada, sin ejecutar. Pimentel lo probó en local el 2026-11-09.
- **Defecto visto en las capturas y corregido:** el diálogo superaba la pantalla y el botón quedaba fuera.
- **Pendiente:** Cypress S5 (S05-TC-146, 147, 178 y 179) cuando haya 1,5 GB libres.
- **Pedidos a Codex:** ninguno.

## 2026-11-08 · DEF-59: las 8 Cypress del S4

- **Rama:** `feature/pimentel/cliente/def-59-cypress-s4` (PR #48), hacia `main` desde que se integró el #47. Detalle en `docs/avances/pimentel/cliente/def-59-cypress-s4/avance.md`.
- **Causas:**
  - en las pruebas: `cy.visit` a otro hash no recarga; Enter sin `text`; espera menor que el plazo de pusher-js;
  - en el producto: **DEF-60** (conexión «activa» sin canal suscrito y sin recuperación tras pasar por `connecting`) y **DEF-61** (oferta vencida respondía «La información cambió»).
- **Pruebas:** S04-TC-144 a 146; Cypress S4 19/19 y S3 17/17; Pest 446/446; Vitest 402/402.
- **Pendiente:** repetir la Cypress del S5, que quedó cortada por una interrupción de la sesión.
- **Relevo común:** esta entrada y la de D-100 van iguales en las ramas del #48 y del #49, para que se integren en cualquier orden sin conflicto.
- **Siguiente:** la Fase 3 desde S05-TC-181.
- **Pedidos a Codex:** ninguno.

## 2026-11-04 · Panel del cliente final, Fase 2: Mis solicitudes completo

- **Ramas:**
  - `feature/mayhuasca/cliente/mis-solicitudes-api`, desde `main` `8bc2446`;
  - `feature/delgado/cliente/mis-solicitudes`, apilada sobre la anterior.
  - El backend solo agrega endpoints: integrarlo primero no rompe `main`.
- **Backend:** `GET /client/requests` (`ClientRequestBoard`) y `POST /requests/{id}/cancellation` (`RequestCancellation`). Sin migraciones. Contrato §10.
- **Frontend:** `MyRequests` nuevo y `CancelRequestDialog`.
- **Pruebas:**
  - Pest 445/445 en `0bc8bee`; Vitest, lint, build y audits en la evidencia `fase2-frontend`;
  - IDs S05-TC-148 a 180;
  - **Cypress ejecutada por primera vez desde el cierre del S4:** S5 4/4 (incluye S05-TC-146 y 147 de la Fase 1), S3 17/17 y S4 con 8 fallos.
- **DEF-59 abierto:** S04-TC-085, 086, 088, 093, 094, 095, 096 y 100 fallan también en `main` `8bc2446`, así que no los causa esta fase. No se analizó su origen.
- **D-100 propuesta y aplicada de forma provisional:** falta que Pimentel la confirme.
- **Nota:** Pest completo tarda de 7 a 10 minutos. No usar `timeout` por debajo de eso: cortó una corrida en la prueba 307.
- **Siguiente:** Fase 3, desde S05-TC-181, cuando Pimentel revise la Fase 2.
- **Pedidos a Codex:** ninguno.

## 2026-11-04 · Panel del cliente final, Fase 1: errores y asistente (D-95 y D-96)

- **Ramas:**
  - `feature/mayhuasca/cliente/fix-pedido-mis-solicitudes`, desde `main` `ce58081`;
  - `feature/delgado/cliente/asistente-sin-limites`, apilada sobre la anterior.
  - Se integran en ese orden y seguidas: la primera cambia el cuerpo de `POST /orders`.
- **Backend:**
  - migración `000030` para MySQL y SQLite, recuperable de un intento a medias (DEF-53 y DEF-54);
  - `down()` de la `000027` (DEF-58);
  - `000031`: `request_subcategories` y versión 3 de reglas, porque la 2 ya existe por D-63;
  - `ActiveOrders`, `RequestSubcategories` y `matching_v2`.
- **Frontend:**
  - asistente por especialidad, sin aviso ni contador (DEF-55);
  - pie nuevo (DEF-56);
  - bloqueo con 3 pedidos;
  - error legible con la referencia aparte;
  - perfil sin descripción (DEF-57).
- **Pruebas:**
  - Pest 431/431 en `d4b78fe`; Vitest, lint, build y audits en la evidencia `fase1-frontend`;
  - IDs S05-TC-115 a 147;
  - Cypress S05-TC-146 y 147 **escritas, sin ejecutar** (menos de 1,5 GB libres); S03-TC-068 adaptada, sin ejecutar;
  - 52 capturas más 8 tras corregir el botón de bloqueo, sin desborde.
- **Nota de D-96:** el conteo que decide si H es «nuevo» sigue contando todos los servicios, como en `matching_v1`; solo la estimación de tiempo se limita a las subcategorías de la solicitud. H sigue neutro hasta el S6.
- **Regla para las migraciones siguientes:** los CHECK van con guarda de MySQL; S05-TC-115 falla si no.
- **Siguiente:** Fase 2 (Mis solicitudes), cuando Pimentel revise la Fase 1.
- **Pedidos a Codex:** ninguno.

## 2026-11-04 · Panel del cliente final, Fase 0: diagnóstico y plan

- **Rama:** `feature/pimentel/cliente/fase0-plan-final`, sobre `37d93bc` (PR #42). Solo documentación. Detalle en `docs/avances/pimentel/cliente/fase0-plan-final/avance.md`.
- **Plan:** `docs/documentacion/sprints/PLAN-PANEL-CLIENTE-FINAL.md`.
- **Causa de los dos 500:** la migración `000030` no está aplicada en `database/local.sqlite` y tampoco se puede aplicar, porque su SQL es solo de MySQL. Un intento deja `service_orders` a medias: **no correr `artisan migrate` en local antes de la corrección**.
- **Decisiones:** D-95 a D-99 registradas; Pimentel eligió las opciones recomendadas de C-1 a C-5 el 2026-11-04.
- **Pruebas:**
  - reproducción temporal, no versionada: los dos 500 y el fallo en SQLite confirmados, con `Tests: 3 failed` por el desmontaje (`down()` de la migración `000027`), no por las aserciones;
  - control S05-TC-088 y 101: 2/2;
  - no se corrió la suite completa porque no hay código de producto.
- **Numeración:** el catálogo sigue en S05-TC-115 y los defectos en DEF-53 (DEF-52 está en el PR #41). Los defectos se registran en la Fase 1.
- **PR:**
  - #41 y #42 integrados en `main` (`c574124`);
  - #42 sumó `symfony/http-foundation`, `http-kernel`, `routing` y `yaml` 7.4.23 (`e8e0eba`) y el override de `minimatch` 11.0.4 (`138c0e2`), aceptado por Pimentel. Hay que quitarlo cuando `eslint` admita una versión corregida;
  - #43 apunta a `main`.
- **Bloqueos:** que Pimentel integre el #43, para que D-95 y D-96 estén en `main`. Cypress no se puede ejecutar por memoria (1,08 GB libres en la última medición).
- **Siguiente:** Fase 1 desde `main`; incluye DEF-58, las migraciones en SQLite con comprobación en CI y el README.
- **Pedidos a Codex:** ninguno.

## 2026-10-28 · Pedido con varios rubros y rediseño del asistente (D-92, Parte B)

- **Rama:** `feature/mayhuasca/cliente/pedido-multiple`, desde `main` `b799ab0`.
  - Commits: `99ca9ff` (Pest en rojo), `1026e27` (backend), `87e3af6` (Vitest en rojo), `f9e58c5` (frontend), `8fdcb4f` (capturas) y `afa87c5` (Cypress), más documentación.
  - Detalle en `docs/avances/mayhuasca/cliente/pedido-multiple/avance.md`.
- **Qué hay:**
  - `POST /orders` (de 1 a 3 rubros, envío atómico con idempotencia y D-11 al pedido entero), `GET /orders/quota` y síntomas sembrados;
  - asistente nuevo `OrderWizard`, sin fotos;
  - Mis solicitudes agrupadas por pedido;
  - la dirigida y los borradores siguen en `RequestWizard`.
  - Contrato S5 §9.
- **Pruebas:**
  - Pest 412/412 y Vitest 363/363; lint y build aprobados;
  - IDs S05-TC-088 a 114 (S5: 60 Pest y 54 Vitest);
  - Cypress adaptadas sin ejecutar.
- **Capturas:** 48 con envío real de 3 rubros en claro y oscuro, a 1366 y 390 px (`evidencias/sprint-05/2026-10-28-f9e58c5-pedido-*`).
- **Parches de seguridad (PR #41, rama `feature/pimentel/seguridad/symfony-mime`):**
  - `symfony/mime` 7.4.22 y `systeminformation` 5.33.18;
  - DEF-52: S05-TC-054 apaga la lotería de sesiones;
  - CI en verde.
- **Bloqueo:** esta rama falla en las auditorías hasta que se integre el #41. Luego hay que actualizarla con `main` (merge, sin rebase).
- **Siguiente:** las 14 Cypress del S5 para el pedido.
- **Pedidos a Codex:** ninguno.

## 2026-10-28 · Buscador «¿Qué se malogró?» (D-94, RECO-01)

- **Rama:** `feature/mayhuasca/cliente/buscador`, desde `main` `4b4060b`. Commits `1ae5eb3` (Pest en rojo), `6d1eafe` (backend), `991ccde` (Vitest en rojo), `3549146` (frontend), `587c06a` (siembra E2E), `fa0f93d` y `07649f6` (DEF-51, rojo y verde), más documentación. Detalle en `docs/avances/mayhuasca/cliente/buscador/avance.md`.
- **Pruebas:** Pest 397/397 y Vitest 349/349; lint, build y `npm audit` limpios. IDs S05-TC-061 a 085 (S05: 45 Pest y 40 Vitest). Cypress no se ejecutó.
- **Capturas:** 71 sin desborde (`evidencias/sprint-05/2026-10-28-07649f6-buscador-*`). DEF-51 corregido.
- **Ajuste del panel de sugerencias (mismo PR #40):**
  - `7466b2b` (rojo) y `7821a2d` (verde), más el ajuste móvil y la documentación;
  - el panel va debajo del campo y dentro del flujo, con filas, carga, pie y cierre con un clic fuera;
  - Vitest 351/351 e IDs S05-TC-086 y 087;
  - 12 capturas medidas, sin solapes (`2026-10-28-7821a2d-panel-sugerencias-*`);
  - el MySQL de pruebas se había detenido (código 137, falta de memoria) y se volvió a arrancar con `docker start`.
- **IA:** queda desactivada hasta definir `AI_PROVIDER`, `AI_API_KEY` y `AI_MODEL`; sin ellos responde solo el diccionario.
- **Bloqueo:** `composer audit` falla desde el 2026-10-28 por `symfony/mime` 7.4.17 (CVE-2026-45070, severidad media, se corrige en 7.4.22). Afecta también a `main`. Falta autorizar el parche.
- **Siguiente:** la Parte B (D-92), cuando se integre este PR.
- **Pedidos a Codex:** ninguno.

## 2026-10-28 · Inicio del cliente aprobado (PR #39) y decisiones D-92 y D-93

- **Rama:** `feature/delgado/cliente/panel-base` (PR #39). Commits `266bb9c` (rojo), `b9dfa35` (Inicio y `GET /client/home`) y `b7a95b4` (listas), más documentación.
- **Decisiones:** D-92 (PEDIDO-01, Parte B) y D-93 (RECO-00) registradas.
- **Pruebas:** Pest 381/381; Vitest 340/340; lint, build y audits limpios. Conteo S05: 29 Pest y 31 Vitest (60).
- **Siguiente:** la Parte B (`feature/mayhuasca/cliente/pedido-multiple`), solo cuando Pimentel integre el #39.
- **Pedidos a Codex:** ninguno.

## 2026-10-28 · Rediseño del panel del cliente tras la revisión del PR #39 (DEF-50)

- **Rama:** `feature/delgado/cliente/panel-base` (PR #39), con `origin/main` integrado (`d505b96`) después del #38.
- **Commits:** `c2e7cd6` (rojo), `7fc7002` (rediseño) y `96b0bbf` (ajustes vistos en las capturas), más documentación. El detalle está en el avance del panel base.
- **Pruebas en `96b0bbf`:**
  - Vitest 334/334, lint, build y `npm audit` limpios;
  - IDs nuevos S05-TC-041 a 049; conteo S05: 24 Pest y 25 Vitest;
  - 43 capturas revisadas una por una (claro y oscuro, 1366 y 390 px), sin desborde.
- **DEF-50:** corregido en `7fc7002`.
- **Cypress:** los pasos del asistente pasan de `select` a radios; adaptadas sin ejecutar.
- **Entorno:** tras un reinicio del equipo, Docker Desktop no corría. Se inició y se levantó solo `tecnicoya-mysql-test`.
- **Parte B (pedido múltiple):** no se programó. Se informaron a Pimentel los choques con los CANVAS S3/S4 y las decisiones pendientes antes de empezar.
- **Pedidos a Codex:** ninguno.

## 2026-10-27 · Panel del cliente, PR 2 de 2 · SPA (D-87 a D-91, DEF-49)

- **Rama:** `feature/delgado/cliente/panel-base`, apilada sobre `feature/mayhuasca/cliente/cercania` (PR #38, todavía abierto). El detalle está en `docs/avances/delgado/cliente/panel-base/avance.md`.
- **Commits:** `750c463` (Vitest en rojo) y `4eed58b` (SPA), más documentación.
- **Hecho:**
  - `ClientPanel` sobre `PanelShell`, con Inicio, búsqueda por cercanía, Mis solicitudes con pestañas y línea de tiempo, Notificaciones y datos de cliente;
  - DEF-49 corregido;
  - `ClientPortal` retirado.
- **Pruebas en `4eed58b`:**
  - Vitest 325/325, lint, build y `npm audit` en verde;
  - IDs S05-TC-025 a 040; conteo S05: 24 Pest y 16 Vitest;
  - 31 capturas sin desborde.
- **Cypress:** adaptadas sin ejecutar (`openMyRequests()` y el menú del cliente en `support/sprint01.js`). Las corre la regresión pendiente.
- **Nota del entorno:** con 0,3 GB libres (SonarQube levantado), las capturas tardaron más de 10 minutos.
- **Pedidos a Codex:** ninguno.

## 2026-10-27 · Panel del cliente, PR 1 de 2 · API (D-87 a D-91)

- **Rama:** `feature/mayhuasca/cliente/cercania`, desde `main` `c7dc292`. El detalle está en `docs/avances/mayhuasca/cliente/cercania/avance.md`.
- **Commits:** `e9fd62c` (plan), `cb95a4b` (Pest en rojo), `3eef886` (API) y después documentación.
- **API (contrato `plan-pruebas-v3/sprint-05/CONTRATO-API.md`):**
  - `GET /technicians` con `sort=proximity`, `distance` y `max_fee`;
  - `GET /requests` con subcategoría y distrito;
  - `timeline` del titular en `GET /requests/{id}`;
  - `POST /notifications/{id}/read` y `/read-all`, y `state`, `type` y `unread_count` en la bandeja;
  - `district_id` y `reference_address` del cliente en `PATCH /me`.
- **Sin migraciones ni dependencias.**
- **Pruebas en `3eef886`:** Pest 376/376 y `composer audit` limpio. IDs nuevos: S05-TC-001 a 024. Ajustadas: S04-TC-142 y 143 (campos aditivos).
- **Decisiones:** D-87 a D-91 registradas; ASES-01 (asesoría remota) pendiente. **DEF-49** registrado como abierto: la campana del panel siempre cuenta 0 con la API real.
- **Siguiente:** PR 2 en `feature/delgado/cliente/panel-base`, el frontend, con el arreglo de DEF-49. Ya existe con el commit del plan (`77f5ec1`) y se rebasa sobre `main` cuando se integre este PR.
- **Nota:** `REGISTRO-DEFECTOS.md` no lleva DEF-47 a 49 (el CSV sí).
- **Pedidos a Codex:** ninguno.

## 2026-10-27 · Cierre del Sprint 4 (S4.6) · en curso

- **Rama:** `feature/pimentel/cierre/s04`, desde `main` `4d1ba16`. PR #36, en **borrador**. El detalle está en `docs/avances/pimentel/cierre/s04/avance.md`.
- **Hecho:**
  - tarea E2E `replay` y Cypress S04-TC-094 sin `skip` (S04-TC-137);
  - D-86 (DIST-02 A, S04-TC-138);
  - mutación en Linux (`scripts/mutacion.sh` y workflow «Mutación»), S3 rehecho en 63,21 % e informe del S3 corregido;
  - refuerzo del S4 (S04-TC-140 a 143);
  - `DemoSeeder` (S04-TC-139) y README de desarrollo;
  - CI sin `docs/**` y `qs` 6.17.0;
  - evidencias movidas de `frontend/web/` y revisores en los avances.
- **Pruebas en `2e7f87c`:**
  - Pest 350/350 y Vitest 308/308; lint y build aprobados; audits limpios;
  - conteo S04 sin Cypress: Pest 112 y Vitest 13.
- **Bloqueado por RAM** (0,83 a 0,87 GB libres, por debajo de 1,5 GB): la regresión Cypress S1 a S4, el conteo final y SonarQube. `INFORME-SPRINT-04` espera esos datos.
- **Mutación en Linux:** S3 63,21 % (`1fe9e11`) y S4 68,61 % (`8db658f`, antes 63,12 %). Controles negativos aprobados. Siguen altos MatchingFlow, Matcher y ClientSelection.
- **Para la PR #35 y `main`:** la auditoría npm falla por GHSA-6pq8-jhm2-2vcw hasta integrar `dbb59f1` (`qs` 6.17.0).
## 2026-10-27 · D-85 confirmada · reconfirmar la contraseña al crear un administrador

- **Rama:** `feature/pimentel/admin/reconfirmar-admin`, desde `main` tras el PR #34.
- **Commits:** de `590c20b` a `a4854b5` (detalle en `docs/avances/pimentel/admin/reconfirmar-admin/avance.md`).
- **API:** `POST /admin/users` con `account_type=admin` exige `current_password` (5 fallos cada 15 minutos por cuenta).
- **Tras integrar el PR #36:** `merge origin/main` en `70edd04`. Conflictos en HANDOFF (se conservan las dos entradas) y en DECISIONES (D-85 confirmada más D-86).
- **Corrección:** `1016320` arregla S07-TC-143. El mock respondía el listado al detalle y dejaba un error no capturado: Vitest salía con código 1 aunque pasaban 309/309. Después del arreglo: Vitest 309/309 sin errores, lint, build y `npm audit` con 0, y la CI del #35 en verde.
- **Pruebas en `a4854b5`:** Pest 345/345 y Vitest 309/309; lint y build aprobados; IDs nuevos S07-TC-141 a 143; 6 capturas.
- **Pendiente:** nada de este cambio.
- **Pedidos a Codex:** ninguno.

## 2026-10-27 · Bloque C · usuarios, menú agrupado, estadísticas, solicitudes e Inicio (D-85)

- **Rama:** `feature/pimentel/admin/usuarios`, creada desde `main` tras el PR #33.
- **Commits:** de `94c4bcf` a `d926e19` (detalle en `docs/avances/pimentel/admin/usuarios/avance.md`).
- **API (contrato S07 §9):**
  - `/admin/users` (`users.manage`);
  - `/admin/statistics` y `/admin/requests` en solo lectura (`dashboard.view`);
  - `/admin/dashboard` agrega contadores y eventos;
  - el restablecimiento activa las cuentas pendientes.
- **Datos:** migración `000028`, más el broker `activations` (72 horas).
- **Pruebas en `d926e19`:**
  - Pest 343/343 y Vitest 308/308; lint y build aprobados; audits limpios;
  - IDs nuevos: S07-TC-109 a 140; el catálogo S07 queda con 140 IDs;
  - 41 capturas.
- **Pendiente:**
  - confirmar los cuatro valores de D-85;
  - en desarrollo, correr `php artisan migrate`;
  - la regresión Cypress S4.6.
- **Pedidos a Codex:** ninguno.

## 2026-10-27 · Ajuste del PR #33 · editar, restaurar y eliminar comunicados (D-84)

- **Rama:** `feature/pimentel/admin/comunicados-carrusel`, la misma del PR #33.
- **Commits:** `aa3b168`, `6a57f7f`, `5e8b6a7`, `c9302aa`, `610b83d`, `3eea65b` y `968fe50`, más los de documentación.
- **API (contrato S07 §8.9):**
  - `PATCH` admite publicados;
  - nuevos `POST /admin/announcements/{id}/restoration` y `DELETE /admin/announcements/{id}/permanent` (con `confirmation=ELIMINAR`).
- **Sin migración nueva.**
- **D-84** reemplaza a D-51.
- **Pruebas en `968fe50`:**
  - Pest 323/323 y Vitest 296/296; lint y build aprobados; audits limpios;
  - IDs nuevos: Pest S07-TC-098 a 104 y Vitest S07-TC-105 a 108; el catálogo S07 queda con 108 IDs;
  - 12 capturas D-84.
- **Pruebas ajustadas:** S02-TC-026, S07-TC-094, S02-TC-079 (complemento) y la Cypress S02-TC-066, esta sin ejecutar.
- **Pendiente:** los dos valores de D-83 y la regresión Cypress S4.6.
- **Pedidos a Codex:** ninguno.

## 2026-10-27 · Bloque B · comunicados en carrusel (D-83)

- **Rama:** `feature/pimentel/admin/comunicados-carrusel`, creada desde `main` tras el PR #32.
- **Commits:**
  - `0d54c67`, `da854c4` y `685c060`: Pest en rojo y restauración del helper `Sprint07.php`;
  - `62a90bf`: API;
  - `4f03b4a`: Vitest en rojo;
  - `7ec18ca`: SPA;
  - `58ca594` y `3d549eb`: ajustes vistos en las capturas;
  - después, documentación y evidencias.
- **API:**
  - migración `000027`;
  - finalidad de media `announcement` (JPG o WebP de hasta 600 KB);
  - origen `image` y `genially`;
  - `PUT /admin/announcements/order` y `DELETE /admin/announcements/{id}/publication`;
  - contrato S07, §8.
- **Pruebas en `3d549eb`:**
  - Pest 316/316 y Vitest 292/292;
  - lint y build aprobados; los dos audits, limpios;
  - S07-TC-078 a 097, con 97 IDs en el catálogo S07;
  - 35 capturas con la API real del slot A.
- **Cypress (sin ejecutar):** S02-TC-065 a 068 están adaptadas; se corren en la regresión S4.6.
- **Pendiente:**
  - confirmar los dos valores de D-83: el mínimo de la imagen móvil y la tolerancia de proporción;
  - en desarrollo, correr `php artisan migrate`;
  - después, el bloque C en `feature/pimentel/admin/usuarios`.
- **Nota del entorno:** con poca memoria libre, Chromium falló con `ERR_BLOB_OUT_OF_MEMORY` y `goto` con `networkidle` se colgó. El script de capturas espera `load` y las imágenes.
- **Pedidos a Codex:** ninguno.

## 2026-10-26 · Ajustes de la revisión del PR #32 (bloque A, D-82)

- **Rama:** `feature/pimentel/admin/panel-base` (la misma del PR #32).
- **Commits:** `f9e2663`, `c5b7798`, `d2d51b6`, `525f424` y `788a88f`.
- **A1 (foto de perfil):**
  - La causa fue la migración 000026 sin aplicar en el SQLite de desarrollo al subir la foto; ya está aplicada.
  - El log de errores ahora incluye el `request_id` (S07-TC-072).
- **A2:** catálogo en lista compacta (S07-TC-073 a 076).
- **A3:** paleta clara nueva (S07-TC-077, con contrastes AA calculados).
- **A4:** vista previa de comunicados legible.
- **Pruebas:**
  - Pest 306/306 y Vitest 282/282, con lint, build, `npm audit` y `composer audit` en verde;
  - la Cypress S02-TC-063 está adaptada, sin ejecutar.
- **Siguiente:**
  - **Bloque B** (comunicados en carrusel), en `feature/pimentel/admin/comunicados-carrusel`, cuando se integre el #32;
  - **Bloque C** (usuarios y solicitudes), en `feature/pimentel/admin/usuarios`, después del B.
- **Pedidos a Codex:** ninguno.

## 2026-10-26 · Adelanto S7 · Fase 1 del panel del administrador (D-73 a D-79, D-81)

- **Rama:** `feature/pimentel/admin/panel-base`, creada desde `main` tras el PR #31, con backend y frontend.
- **Commits:**
  - `ff7009c`: plan;
  - `ba479ea`: Pest en rojo;
  - `16b38b0`: API;
  - `35316af`: Vitest en rojo;
  - `3f98aac`: frontend;
  - `786bc84`: Cypress S1;
  - `48dc495`: ajuste de S01-TC-063 y S02-TC-039.
- **API:**
  - nuevos `GET /admin/dashboard` (`dashboard.view`) y `POST /me/password`;
  - `PATCH /me` y `GET /me` ampliados (nombres, tema y avatar);
  - finalidad de media `avatar`;
  - contrato S07, §7.
- **Datos:** migración `000026`; permisos `dashboard.view` y `users.manage` en `AuthorizationSeeder` (D-81).
  - En desarrollo hay que correr `php artisan migrate` y `php artisan db:seed --class=AuthorizationSeeder`.
- **Frontend:**
  - `src/features/panel/` (`PanelShell`, `NotificationBell`, `AdminHome`, `ProfilePage`, `useTheme`, `useDismiss`, `panel.css`);
  - `AccountApp` monta el panel para los tres roles;
  - Verificación con suspender y reactivar.
- **Pruebas:**
  - Pest S07-TC-046 a 056; Pest completo 305/305 en `48dc495`; S01-TC-063 y S02-TC-039 se ajustaron por los permisos y la finalidad nuevos;
  - Vitest S07-TC-057 a 071; suite completa 277/277;
  - lint y build aprobados; `composer audit` y `npm audit` limpios;
  - 71 IDs S07 en total (32 Pest y 39 Vitest).
- **Cypress (sin ejecutar):** S01-TC-025, 073, 074, 076 y 077 usan `openProfile()`. Se corren en la regresión S4.6.
- **Capturas:** 44 con la API real del slot A (`evidencias/sprint-07/2026-10-26-3f98aac-panel-*`). Para hacerlas, `tecnicoya_testing` se rehízo con `migrate:fresh`: quedó a medias cuando se cortó una corrida anterior de Pest.
- **Pendiente:** Fase 2 (Usuarios, con `users.manage`).

## 2026-10-26 · Adelanto S7 · registro detallado y recuperación de contraseña (D-73, D-80)

- **Rama:** `feature/mayhuasca/auth/registro-detallado`, creada desde `main` `01b93ee`, con backend y frontend.
- **Decisiones:** D-73 a D-79 (plan del panel, opciones recomendadas) y D-80 (campos del registro y recuperación), registradas aquí.
- **Commits:**
  - `d4fb090`: decisiones;
  - `c172023`, `880b410` y `2fd0b6e`: pruebas en rojo;
  - `b839954` y `ec19c4d`: implementación;
  - `f3e9ffb`: Cypress y seeder;
  - `1e3a00b`: sobre `data` y CSS.
- **API:**
  - `POST /auth/register` ampliado; acepta todavía `name` por compatibilidad con el S1;
  - `GET /me` con nombres y `client_profile.district_id`;
  - nuevos `POST /auth/password/forgot` y `POST /auth/password/reset`.
  - Contrato en `plan-pruebas-v3/sprint-07/CONTRATO-API.md`.
- **Migración:** `2026_10_26_000024_add_registration_details`.
  - En la base de desarrollo hay que correr `php artisan migrate` con el `.env` de desarrollo.
  - En desarrollo, el enlace de recuperación queda en `storage/logs` (`MAIL_MAILER=log`).
- **Pruebas:**
  - Pest 289/289 en el slot A;
  - Vitest 252/252; lint y build aprobados;
  - `composer audit` y `npm audit` limpios;
  - 30 IDs S07-TC (16 Pest y 14 Vitest).
- **Cypress (sin ejecutar):** se ajustaron las del S1 y el S3 que llenan el registro, con el helper `fillRegistration()` y S01-TC-075 por teclado. **La Cypress S01-TC-075 quedó ajustada sin ejecutar y se corre en la regresión del cierre S4.6**, junto con portals, technician-signup, validation y el helper del S3.
- **Ajuste del PR #31 (rubros por especialidad):**
  - `subcategory_ids` en el registro del técnico;
  - tabla `technician_declared_subcategories` (migración `000025`: hay que volver a correr `artisan migrate`);
  - selector en dos niveles;
  - rubros pendientes de tarifa en «Servicios y tarifas»;
  - DEF-48 corregido;
  - Pest 294/294 y Vitest 262/262;
  - commits de `9d460cc` a `239e373`.
- **Pendiente:** después de integrar, empezar la Fase 1 del panel del administrador.

## 2026-10-26 · Sesión · encuadre de la pantalla #cuenta (frontend, D-72)

- **Rama:** `feature/delgado/auth/encuadre-login`, creada desde `main` `16cf3cb`.
- **Commits:** `f20bb97` en rojo; `4aa5ff6` en verde.
- **Cambios:**
  - cabecera compacta;
  - tarjeta centrada de 1080 px, con formulario al 60 % y panel de marca al 40 %;
  - error de conexión y «Reintentar» dentro de la tarjeta;
  - registro con dos campos por fila;
  - «Comprobando tu sesión» en la misma tarjeta;
  - panel de marca reducido en móvil.
- **Pruebas:** Vitest 234/234; lint y build aprobados; Cypress no se ejecutó.
- **Pruebas Cypress afectadas:** S01-TC-075 depende del orden del DOM y los `data-cy`, y ambos se conservan.
- **Evidencias:** `docs/documentacion/evidencias/login/`.
- **Ajuste del 2026-10-26:**
  - `a1b1498` en rojo; `3ad452d` en verde;
  - el cambio de modo queda solo en el panel, con deslizamiento de 600 ms y foco al primer campo;
  - botón Mostrar contraseña;
  - Vitest 238/238;
  - Cypress S01-TC-075 ajustada (sin ejecutar): foco automático y un Tab por cada botón Mostrar.

## 2026-10-26 · Sprint 4 · catálogo público: image_url, reference_fee y DatabaseSeeder

- **Rama:** `feature/mayhuasca/catalogo/campos-landing`, creada desde `main` `16cf3cb`.
- **Commits:** cherry-pick de S04-TC-133 (`9d8a068` y `6b94db0`); `e0415f5` en rojo; `ac293d8` en verde.
- **Cambios:** `reference_fee` en `GET /catalog/carousel` y `DatabaseSeeder` idempotente. Contrato S4 v1.3.
- **Pruebas:** Pest 273/273 en el slot A; `composer audit` limpio.
- **Distritos en la base de desarrollo:** el problema era que no existía `DatabaseSeeder`. Ahora basta con `artisan db:seed`, que no borra datos.
- **Rama local `feature/pimentel/ui/rediseno-visual`:**
  - `045618f` y `be6708e` → este PR;
  - `42123bb` → PR #28, solo la opción `--spec`;
  - `cb47276` → descartado;
  - la rama se borra cuando el usuario lo confirme.
- **Pendiente:** registrar D-73 a D-79 y empezar la Fase 1 del panel del administrador, después de integrar este PR y el del login.

## 2026-10-26 · Landing · pulido visual de landing y Nosotros (frontend, D-72)

- **Rama:** `feature/delgado/landing/pulido-visual` desde `main` `441644b`.
- **Commits:**
  - `2076753`: pruebas en rojo;
  - `febb525`: implementación;
  - `e2b7850`: ajuste de ancho de la vitrina;
  - `9d747e2`: documentación.
- **PR:** https://github.com/grupopruebas41/TecnicoYA-Huancayo/pull/27 (CI: ver los checks del PR).
- **Cambios:** puntos A1 a A4, B1 a B6 y C1 a C9 de la revisión visual. El detalle está en `docs/avances/delgado/landing/pulido-visual/avance.md`.
  - **Causa raíz de A1:** los tokens `--ty-md/lg/xl/2xl` no estaban definidos.
  - **Encuadre:** alineación superior bajo la cabecera, o bajo cabecera + barra del submenú en Nosotros. Cómo funciona se centra en un grupo con `data-frame="center"`.
  - **Contacto:** datos centralizados en `frontend/web/src/landing/contact.js`, en `null`, y mostrados como «Por confirmar».
- **Pruebas:**
  - Vitest 228/228 en 28 archivos (antes 218), lint aprobado y build aprobado;
  - Cypress no ejecutado;
  - en una corrida intermedia, 3 pruebas de otros módulos se pasaron del límite de 5 s por carga del equipo; al repetir pasaron.
- **Evidencias:** `docs/documentacion/evidencias/landing/2026-10-26-*`, con 40 capturas anonimizadas, el JSON de medidas, los scripts de Playwright y la nota de verificación.
- **Entorno:**
  - Vite en el puerto 5180, porque el 5173 estaba ocupado por otro proceso que no se tocó;
  - Playwright tomado de `~/.cache/codex-runtimes/.../node_modules/playwright`, con el Chromium 1248 ya instalado;
  - no se instaló nada.
- **Correcciones adicionales en el mismo PR:**
  - `70efaa6`: pruebas en rojo;
  - `a48812f`: «Empieza ahora» con dos caminos; submenú de Nosotros oculto sobre la portada (`aria-hidden`, `inert`); cabecera + submenú en un solo bloque sin hueco;
  - **causa del hueco:** el rect de la cabecera se medía durante su animación de entrada;
  - Vitest 231/231; lint y build aprobados; evidencias en `2026-10-26-a48812f-*`.
- **Pendiente:** revisión humana; datos reales de contacto; marcador ✦ del mapa MVV junto a «PUNTO 1 DE 3» (diseño previo que se conservó).
- **Bloqueos:** ninguno.

## 2026-10-25 · ORG-01 · Claude Code asume el frontend (D-72)

- **Rama:** `docs/pimentel/reasignacion-frontend` desde `main` `441644b` (PR #24 y #25 integrados). Solo documentación.
- **Cambio:** D-72 en `DECISIONES.md`. Codex no está disponible hasta el 2026-11-19; Claude Code asume también `frontend/web` y trabaja solo en la carpeta principal (no toca `..\TecnicoYa-cx`). Ramas de frontend con prefijo `feature/delgado/...`.
- **Estado del frontend recibido** (HANDOFF-codex, avance `docs/avances/delgado/landing/`, `frontend/web/src/landing/`):
  - `App.jsx` enruta `/` y `/nosotros` por `pathname` (sin hash); `#cuenta/...`, `#plataforma` y `#catalogo` siguen por hash.
  - `landing/navigation.js`: `navigateToPath`/`navigateToSection` y `calculateScrollTarget`, que centra la sección bajo el header y el submenú fijos medidos (margen 16 px) y limpia el hash público.
  - Hero: intro de video (`VideoExperience.jsx`) y fondo fijo `landing/HeroBackground.jsx`, que se pausa al salir de la vista.
  - Vitrina de subespecialidades: abanico 3D en `ServiceCarousel.jsx` (5 cartas en escritorio, 3 en móvil; autoplay 3 s con pausa por hover, foco y visibilidad), estilos aislados bajo `.landing-page .ty-product-stage`.
  - Nosotros: `landing/About.jsx` (12 bloques, coverflow de testimonios de ejemplo); `Shared.jsx` (Header, CTA, Footer, Zonas); `hooks.js` (`useCatalog`, `useReveal`, `useMotion`, `useCount`).
  - Último estado de Codex (PR #25): Vitest 218/218 (27 archivos), lint y build aprobados; Cypress no ejecutado.
- **Pendientes heredados de Codex (backend):** `image_url` en `GET /catalog/specialties`, `reference_fee` en `GET /catalog/carousel` (D-52), tarea de replay del mismo `event_id` para S04-TC-094.
- **Reglas para cambios de frontend:** Vitest, lint y build en verde; si hay cambio visual, capturas con Playwright y el Chromium ya instalado en `docs/documentacion/evidencias/landing/`. Sin dependencias nuevas sin permiso; Cypress solo a pedido.
- **Pruebas:** no aplica (solo documentación). **Bloqueos:** ninguno.
- **Nota:** `docs/documentacion/evidencias/ui/` estaba sin versionar en `main` al empezar; no se tocó.

## 2026-10-17 · Sprint 4 · paso 5: cobertura, mutación, audit, avance y PR

- **Rama:** `feature/mayhuasca/b-matching/s04` publicada. **PR #21:** https://github.com/grupopruebas41/TecnicoYA-Huancayo/pull/21
- **Commits nuevos:** `b94e484` test S04-TC-129 a 132 (herramientas E2E; pasaron a la primera, sin commit en rojo), `570d96d` docs (contrato v1.1, DIST-02, evidencias 02 y 05), `e726174` test (mutación válida y DEF-46) y el de avance y relevo.
- **Resultados** (slot A):

  | Prueba | Resultado |
  |---|---|
  | Pest completo | **269/269** (2510 aserciones) |
  | Conteo S04 | **101 IDs Pest** aprobados; Cypress y Vitest a cargo de Codex |
  | Cobertura | Total 95,0 %; `BMatching` 96,40 %, `CNotifications` 100 % |
  | Mutación de las clases del S4 | **63,12 %**: 1513 mutantes, 955 eliminados, 439 sobrevivientes, 119 sin cubrir (unos 150 min, bloqueo de Cypress tomado) |
  | `composer audit` | Limpio |

- **DEF-46 (Abierto):** en Windows, `pest --mutate` contaba como eliminados los mutantes cuyo proceso moría (`--filter="A|B"` y cmd) o se cortaba por tiempo. La primera corrida del S4 dio **92,13 % falso**. La del S3 (93,05 % en 12,67 s) **muy probablemente también es falsa**.
  - Para medir se usó un parche **local y temporal** en `vendor/pestphp/pest-plugin-mutate/src/MutationTest.php` (ya revertido) y `TECNICOYA_MUTATION_MIGRATED=1` (en `tests/bootstrap.php`, tras una migración única).
  - **Antes de confiar en una mutación, hacer un control negativo** (mutar `Scorer` solo con `EligibilityTest`: deben quedar sobrevivientes).
- **Pendiente:**
  1. integrar el PR (revisión humana);
  2. reforzar las aserciones de las clases con sobrevivientes (vistas, `MatchingFlow`, `ClientSelection`) y repetir su mutación; repetir la del S3;
  3. una solución versionada para DEF-46 (parche con composer o mutación en Linux);
  4. decidir **DIST-02** (opción A aplicada de forma provisional);
  5. cierre del sprint: Cypress del S4, SonarQube, `npm audit` e informe.
- **Para Codex:** lo de la entrada del S4.3 (tareas `tareasSprint04`, cuentas del seeder, `VITE_REVERB_*`).
- **CI del PR #21:** la primera corrida falló en 6 pruebas porque el workflow define `QUEUE_CONNECTION=sync` y los jobs encolados tras el commit se ejecutaban solos. `73cd861` fija la cola `null` en `tests/bootstrap.php` (Laravel lee primero `$_SERVER`) y el workflow pasa a `"null"`. CI en verde en `73cd861`: backend, frontend y conteo.
- **Bloqueos:** ninguno. MySQL de pruebas arriba.

## 2026-10-17 · Sprint 4 · S4.3 completado (backend en verde)

- **Rama:** `feature/mayhuasca/b-matching/s04`, sin publicar todavía.
- **Commits:** `c9759bc` test (comparación sin orden de claves en 042, 051 y 076), `b604d41` feat D-60 y D-61, `2114fec` test S04-TC-128 (rojo), `f64355b` test (base confirmada para concurrencia y reloj fijo en S03-TC-030), `ffa7b17` chore laravel/reverb, `a3aeea9` refactor (Idempotency, RuleBook, READ COMMITTED), `5ab9643` feat del S4, `a5d1fc2` feat E2E.
- **Pruebas:** suite Pest completa **265/265** (2470 aserciones), slot A. Concurrencia (040, 045, 046) estable en 3 corridas seguidas.
- **Hallazgos con procesos reales** (corregidos):
  - deadlock en `Idempotency` por bloqueos de hueco: ahora reserva la clave insertándola;
  - con REPEATABLE READ, lo leído tras esperar el bloqueo de la solicitud era una foto vieja y los `FOR UPDATE` por rango chocaban con otra solicitud: la conexión MySQL pasa a **READ COMMITTED** (`config/database.php`, `DB_ISOLATION_LEVEL`).
- **Supuestos de diseño a confirmar** (no son reglas de negocio; documentados en el contrato):
  - sin distrito base declarado, C = 0 (la cercanía no aporta);
  - `PrepareMatching` abre la ronda en el mismo job (lo exige TC-030);
  - avisos de bandeja al cliente en awaiting_choice, direct_declined, pendiente y expirada, y al técnico elegido.
- **Para Codex (S4.4 y S4.5):**
  - registrar las tareas con `import {tareasSprint04} from '../../scripts/e2e-tareas-s04.mjs'` y `on('task', tareasSprint04())` en `cypress.e2e.config.js`;
  - cuentas del seeder en el contrato §9; las ofertas duran 10 min desde la siembra: usar `serverClock` y `serverClock('reset')` al terminar cada spec;
  - el arrancador expone `VITE_REVERB_APP_KEY`, `VITE_REVERB_HOST`, `VITE_REVERB_PORT` y `VITE_REVERB_SCHEME`; `GET /offers?status=pending,accepted` acepta la lista separada por comas.

**Qué falta:** cobertura, mutación de las clases nuevas, `composer audit`, contrato v1.1, avance de Mayhuasca, push y PR.

## 2026-10-16 · Sprint 4 · S4.2 completado (Pest en rojo)

- **Rama:** `feature/mayhuasca/b-matching/s04`. `main` `38c9c14` (PR #19) fusionado en `3cda4b4`; el conflicto del HANDOFF se resolvió conservando las dos entradas.
- **Commits:**
  - `9c0ad10` docs: S04-TC-120 a 127 en `CATALOGO-S04.csv` (Transversal, RNF-SEG, como S03-TC-082 a 085) y revisor del avance S4 de Pimentel («Pimentel Chumbes James», indicado por el usuario).
  - `217503f` test: los 88 casos Pest del catálogo (001 a 082 y 114 a 119).
- **Rojo** (slot A): **87 fallan y 9 pasan**. Pasan las 8 de la guarda (120 a 127) y S04-TC-078, que el código ya cumplía y se conserva como regresión de D-60. Motivos en `evidencias/sprint-04/01-rojo-antes-de-implementar.txt`.
- **Diseño fijado por las pruebas** (se documenta en el contrato al terminar S4.3):
  - la cola de pruebas es `null` y los jobs se ejecutan de forma explícita (`tests/Support/Sprint04.php`);
  - `PrepareMatching` ejecuta el matching y abre la ronda en el mismo job (TC-030 exige ronda tras preparar);
  - el barrido del scheduler es `tecnicoya:sweep`;
  - 040, 045 y 046 usan dos procesos PHP reales con barrera `GET_LOCK` y `DatabaseMigrations`.
- **Entorno:** el contenedor `tecnicoya-mysql-test` estaba detenido; se levantó desde `backend/api` (donde está el Compose).

**Qué falta:** S4.3 (verde), suite completa, cobertura, mutación de las clases nuevas, `composer audit`, avance de Mayhuasca y PR.

## 2026-10-16 · Retiro del prototipo: regresión, DEF-45 y PR

- **Rama:** `feature/pimentel/infra/retiro-prototipo`, con `main` `4e85669` fusionado (PR #18 de Codex y etiqueta `v0.3-antes-retiro-prototipo` sobre `cced99e`). Merge sin conflictos.
- **DEF-45** (segundo artisan manual contra `tecnicoya`):
  - `DestructiveCommandGuard` rechaza `migrate:fresh`, `migrate:refresh`, `migrate:reset`, `db:wipe` y `db:seed` con `APP_ENV=testing` si la base, o la de `--database`, no termina en `_testing`.
  - Va en `AppServiceProvider`, leyendo `argv`. **Laravel no emite `CommandStarting` con `APP_ENV=testing`** (`runningUnitTests`), así que un listener de eventos no sirve.
  - Commits: `017d786` y `0ac7ce8` (rojo; las pruebas pasan a un proceso aparte, explicado en el commit) y `20cf695` (verde, con S04-TC-127 dentro del proceso).
- **Regla nueva** (AGENTS §13 y memoria): artisan a mano solo con las variables del slot o con el arrancador.
- **Regresión** (slot A):

  | Prueba | Resultado |
  |---|---|
  | Pest | 176/176 |
  | Mutación de la guarda | 21/21 |
  | Vitest | 117/117 (82,66 % de líneas) y build |
  | Cypress S01, S02 y S03 | 17/17 cada uno |
  | `composer audit` y `npm audit` | Limpios |

  Evidencias en `evidencias/sprint-04/retiro/`. Avance en `docs/avances/pimentel/sprint-04/avance.md`.
- **PR #19:** https://github.com/grupopruebas41/TecnicoYA-Huancayo/pull/19.
  - La primera CI falló en S04-TC-121: con 80 columnas, la consola partió el mensaje dentro de «tecnicoya».
  - `6945f42` fija `COLUMNS=1000` en el proceso hijo, con las mismas aserciones.
  - CI en verde en `6945f42`: backend, frontend y conteo.
- **Para la rama del S4:** al fusionar `main`, agregar S04-TC-120 a 127 a `CATALOGO-S04.csv` y resolver el conflicto del HANDOFF (las dos ramas añaden entradas arriba).

**Qué falta:** que se integre este PR; después, merge de `main` en `feature/mayhuasca/b-matching/s04`, S4.2 y S4.3.

## 2026-10-16 · Retiro del prototipo, parte backend, Python e infraestructura (D-26, D-62)

- **Rama:** `feature/pimentel/infra/retiro-prototipo`, desde `main` `cced99e`. **Sin publicar:** se publica tras la regresión.
- **Commits:**
  - `07e15aa` refactor: API con token, backend del prototipo y migración 000020;
  - `ae11118` chore: Python, `domain/`, `sync-rules.py`, Compose, VS Code y `project.yml`;
  - `f5f8100` docs: AGENTS §2 (Vite 8 y Vitest 5), README, PLAN-MAESTRO, D-26 y DEF-22/26 cerrados.
- **Pruebas** (slot A):
  - Pest **168/168** (1940 aserciones). Antes eran 189; salen las 21 del prototipo.
  - `route:list`: fuera de `/api/v1` solo queda `GET /api/health`.
  - Migración 000020 comprobada con `migrate:fresh`, `rollback` y `migrate`, desde una prueba temporal de Pest ya borrada.
- **Aviso:** un `artisan migrate:fresh --env=testing` a mano apuntó a la base de desarrollo `tecnicoya` y MySQL rechazó el acceso, sin cambios (mismo patrón que DEF-44). Para pruebas manuales de base, usar Pest o las variables del arrancador.
- **Pendiente para Pimentel:** la etiqueta previa al retiro todavía no existía en origin al empezar (`git ls-remote --tags` vacío).
- **Referencias:** D-62 y D-63 se citan aquí, pero sus filas están en la rama del S4 (`96a055a`) y llegan a `main` con ese PR.
- **Sin cambiar:** `users.role` (lo usan `AuthorizationSeeder` y una prueba de S1) y los generadores históricos `scripts/generar-*.py` y `documentar-calidad.py`, que describen el plan antiguo.

**Qué falta:**
1. Que se integre el PR de frontend de Codex.
2. Merge de `main` en esta rama y regresión completa en el slot A: Pest, Vitest, Cypress S01, S02 y S03 (uno a la vez), `composer audit` y `npm audit`.
3. Push, PR con `gh` y CI.

**Para Codex:** tu parte es la lista F de ANALISIS-S04 §5. Además retira la copia `frontend/web/src/domain/rules.json` (DEF-26).

## 2026-10-16 · Sprint 4 · S4.1 completado: CONTRATO LISTO PARA CODEX

- **Rama:** `feature/mayhuasca/b-matching/s04`, desde `main` `cced99e` (PR #17 integrado), publicada en origin. Commit docs(s04) con el análisis, el contrato, el catálogo, DECISIONES y este relevo.
- **Decisiones** (Pimentel, 2026-10-16):
  - **D-60** IDEM-01 A y **D-61** MEDIA-02 A;
  - **D-62 a D-70**, las nueve del S4 en opción A: RETIRO-01, PARAM-02, DIST-01 (km de Google Maps: Huancayo–El Tambo 3,5; Huancayo–Chilca 2,5; El Tambo–Chilca 5,5; mismo distrito 1), EMP-01, RES-01, PEND-01, NOTIF-01, EST-01 y DEP-01;
  - **D-71**: se aceptan los 5 supuestos de diseño.
- **Ya decididas y aplicadas sin volver a preguntar:** P05 (D-23), P11 (D-22), P12 (D-21), P15 (D-20), P16 (D-25), P19 (D-24) y MATCH-01 (D-19, PHP en Laravel).
- **Documentos** en `plan-pruebas-v3/sprint-04/`:
  - `ANALISIS-S04.md`: brechas, catálogo, decisiones y plan de retiro;
  - `CONTRATO-API.md` v1.0;
  - `CATALOGO-S04.csv`: **119 ejecutables** (88 Pest, 18 Cypress y 13 Vitest). Los 114 a 119 quedaron desbloqueados.
- **DEP-01:** solo instalo `laravel/reverb` (sin `-W`), en el S4.3. `laravel-echo` y `pusher-js` los instala Codex.
- **Pruebas:** ninguna; solo documentos.

**Qué falta:**
- el retiro del prototipo en `feature/pimentel/infra/retiro-prototipo`, antes del S4.2 (D-62);
- después, merge de `main` en esta rama y S4.2 y S4.3.

**Para Codex:**
1. El contrato de S4 está listo para el S4.4.
2. D-62: tu parte del retiro va en otra rama (ANALISIS §5, lista F: desacoplar `Announcements.jsx`, `TechnicianProfile.jsx` y `auth.css` antes de borrar).
3. D-64 agrega `base_district_id` al perfil del técnico (`PATCH /technicians/me/profile`): hace falta el campo en la pantalla del perfil.
4. D-70: instala `laravel-echo` y `pusher-js`.

**Bloqueos:** ninguno.

## 2026-10-16 · Sprint 3 · cierre S3.6 completado

- **Rama:** `feature/pimentel/a-solicitudes/s03-cierre`, desde `main` `913a538` (PR #14, #15 y #16).
- **Commits:**
  - `e7d4878` test(s03): S03-TC-082 a 085 (3 en rojo);
  - `66be473` fix(s03): `E2EDatabaseGuard` (DEF-44);
  - `2947a4d` ci(s03): `projectVersion=sprint-03`;
  - `e99cfef` docs(s03): cierre del Sprint 3;
  - test(s03): S03-TC-085 no depende del nombre de la base. En la primera CI falló porque la base es `tecnicoya_ci_testing` y la guarda la rechaza con razón.
  - **PR #17:** https://github.com/grupopruebas41/TecnicoYA-Huancayo/pull/17
- **Aviso:** para comprobar esa corrección, la prueba de la guarda corrió también en el slot B, lo que recreó `tecnicoya_b_testing` (`RefreshDatabase`). Codex no estaba ejecutando nada.
- **Resultados** (slot A; Codex no corrió nada):

  | Prueba | Resultado |
  |---|---|
  | Pest | 189/189 (2114 aserciones); total 96,5 %; `ARequests` y `BMatching` 100 % |
  | Vitest | 146/146; líneas 83,42 %; `requests` 84,67 % y `matching` 83,92 % |
  | pytest | 4/4, con Python 3.12 local y `PYTHONPATH=.runtime-python` |
  | Cypress | S01, S02 y S03 17/17 cada uno |
  | Conteo S03 | **85 IDs** (Pest 55, Cypress 17, Vitest 13) |
  | Mutación de las 4 clases del cierre | 98,29 % (0 sobrevivientes) |
  | SonarQube `sprint-03` (`2947a4d`) | Gate **OK** a la primera; cobertura nueva 86,2 % |
  | Auditorías | `composer audit` y `npm audit` limpios |

  SonarQube se detuvo al terminar.
- **DEF-44:** la guarda de base aislada solo vivía en `Sprint01E2ESeeder`. Ahora `E2EDatabaseGuard::ensureIsolated()` va al inicio de los tres seeders E2E y nombra la base rechazada (D-59).
- **Registro:**
  - DEF-44 nuevo y cerrado;
  - DEF-16, 24 y 25 cerrados;
  - resumen: 32 cerrados, 9 abiertos y 3 duplicados.
- **Matriz y catálogo:** 24 de 24 filas de S3 en APROBADO; S03-TC-052 a 081 pasan a Implementado.
- **Decisiones pendientes nuevas:** IDEM-01 (`POST /requests` no es idempotente) y MEDIA-02 (no se puede borrar una evidencia no vinculada). Recomendación: A en ambas (INFORME-SPRINT-03 §4.2). **No implementar sin la decisión.**
- **Avance de Mayhuasca S3:** revisor «Pimentel Chumbes James», indicado por el usuario.
- **SonarQube, incidencias nuevas** (8, ninguna bloquea el Gate):
  - para Claude Code: `php:S112` ×2 en `RuleBook.php:19` y `27`;
  - para Codex: el resto (ver «Para Codex»).

**Qué falta:**
- Revisión humana e integración del PR de cierre.
- Decidir IDEM-01 y MEDIA-02.
- Programar el retiro del prototipo (DEF-22): la condición de D-26 ya se cumple.

**Para Codex:**
1. Incidencias nuevas de SonarQube en tu código:
   - `S2004` (crítica) en `useWizardFlow.js:26`;
   - `S6772` ×3 en `TechnicianSearch.jsx:88`, `EvidencePicker.jsx:158` y `RequestSummary.jsx:135`;
   - `S7776` en `searchQuery.js:1`;
   - `S6749` en `RequestWizard.jsx:149`.
2. Cuando se decidan IDEM-01 y MEDIA-02, habrá contrato v1.1 antes de tocar el asistente.

**Bloqueos:** ninguno.

## 2026-10-15 · Sprint 3 · DEF-43: composer audit (PR #16)

- **Rama:** `feature/pimentel/infra/s03-composer-audit`, desde `main` `5814a5d` (con el PR #14).
- **PR #16:** https://github.com/grupopruebas41/TecnicoYA-Huancayo/pull/16. CI con backend, frontend y conteo en verde.
- **Causa:** la CI del PR #15 (Codex) fallaba en `composer audit` por dos avisos, CVE-2026-108082 y CVE-2026-109413. También afectaba a `main`.
- **Cambio:** `composer update symfony/http-foundation symfony/yaml --with-dependencies`, sin `-W`.
  - `symfony/http-foundation` y `symfony/yaml`: 7.4.17 → 7.4.21.
  - `symfony/polyfill-mbstring`, `polyfill-php80` y `polyfill-php83`: → 1.43.0.
  - Solo cambia `composer.lock`.
- **Verificación:** `composer audit` limpio; Pest 185/185 en el slot A. DEF-43 registrado y cerrado (`b69b637`).

**Para Codex:** cuando se integre el PR #16, fusionar `main` en la rama del PR #15 para que su CI pase.

## 2026-10-15 · Sprint 3 · S3.3 completado (backend en verde y PR)

- **Rama:** `feature/mayhuasca/a-solicitudes/s03`, publicada. Commit `20dcc34` feat(s03) y `5f10884` docs. **PR #14:** https://github.com/grupopruebas41/TecnicoYA-Huancayo/pull/14
- **Implementado:**
  - `POST /media` con `purpose=evidence` (solo clientes, privada);
  - límites de descripción, dirección e inicio programado (D-12, D-55, D-56);
  - máximo de 5 fotos;
  - `SubmissionPolicy`: revalida al enviar y aplica el máximo de 3 activas con `rule_version_id` (D-11, D-24, D-58);
  - tablas `rule_*` y `RuleBook`;
  - `GET /technicians` en `BMatching` (D-18, D-57);
  - `Sprint03E2ESeeder`.
- **Resultados** (slot A):

  | Prueba | Resultado |
  |---|---|
  | Pest | **185/185** (2100 aserciones); Sprint03 51/51 |
  | Cobertura | Total 90,5 %; clases del sprint al 100 % |
  | Mutación de las 10 clases | **93,05 %**: 375/403, 0 sobrevivientes y 28 constantes sin cubrir. Corrió con `tmp/e2e-cypress.lock` tomado, que se liberó al terminar |
  | `composer audit` | Limpio |
  | Seeder E2E | Idempotente |

- **Evidencias:** `evidencias/sprint-03/01` (rojo), `02` (verde), `04` (mutación) y `05` (audit). Avance en `docs/avances/mayhuasca/sprint-03/avance.md`.
- **Aviso:**
  - una primera prueba del seeder sin las variables del slot apuntó a la base `tecnicoya`; MySQL rechazó el acceso y no cambió nada;
  - para sembrar a mano, usar las variables del arrancador (`DB_DATABASE=tecnicoya_testing`, `DB_USERNAME=tecnicoya_test`, `APP_ENV=testing`).

**Para Codex (S3.4 y S3.5):**
- El backend del contrato ya responde en esta rama.
- Para Cypress, esperar a que el PR esté en `main`. `node scripts/run-e2e.mjs --sprint 03 --slot B` usará `Sprint03E2ESeeder`, con cuentas `e2e-client-limit`, `e2e-client-mixed`, `e2e-technician-frio` y `e2e-technician-paused` (`@example.test`).

**Qué falta:** revisión e integración del PR; S3.4 y S3.5 de Codex; cierre S3.6.

## 2026-10-15 · Sprint 3 · S3.2 completado (Pest en rojo)

- **Rama:** `feature/mayhuasca/a-solicitudes/s03`. Commit `acebacc`: test(s03) S03-TC-016 a 051.
- **Resultado:** Pest Sprint03 con **21 en rojo y 30 en verde** (431 aserciones), slot A. Detalle y motivo de cada fallo en `evidencias/sprint-03/01-rojo-antes-de-implementar.txt`.
- **Ya pasan con el código existente**, sin tocar el producto, y se conservan como regresión:
  - 001 a 015 (las 15 renombradas);
  - 023 a 026 y 031 a 041.
  - La 020 se endureció: exige un único error en `file`, para que no pase solo porque `purpose=evidence` aún no existe.
- **Qué falta:** S3.3 (backend en verde).

## 2026-10-15 · Sprint 3 · S3.1 completado: CONTRATO LISTO PARA CODEX

- **Rama:** `feature/mayhuasca/a-solicitudes/s03`, publicada en origin.
- **Contrato:** `docs/documentacion/plan-pruebas-v3/sprint-03/CONTRATO-API.md` v1.0, con un ejemplo JSON por endpoint, la tabla rol × ruta, los 5 pasos y la idempotencia del envío.
- **Catálogo:** `docs/documentacion/plan-pruebas-v3/sprint-03/CATALOGO-S03.csv`, 81 casos ejecutables.
  - **Pest (51):** 001 a 051; del 001 al 015 ya existen.
  - **Cypress (17):** 052 a 068.
  - **Vitest (13):** 069 a 081.
- **Decisiones:**
  - El usuario confirmó que se aplican D-11, D-12, D-13, D-15, D-23 y D-25.
  - Nuevas, de Pimentel (2026-10-15):
    - D-55: inicio programado ≥ hora del servidor;
    - D-56: dirección de 5 a 255;
    - D-57: técnico en pausa fuera de la búsqueda;
    - D-58: tablas `rule_*` con la versión 1 y N=3.

**Para Codex (S3.4):**
- Pantallas en `features/requests` (asistente, resumen y Mis solicitudes) y `features/matching` (búsqueda y perfil), con Vitest S03-TC-069 a 081, según el contrato.
- Los nombres de archivo del catálogo son propuestos: puedes cambiarlos si mantienes los IDs.
- Cypress 052 a 068 después de que se integre el PR de S3.3 (seeder E2E en §7 del contrato).

## 2026-10-15 · Sprint 3 · S3.1 en curso (en espera de confirmación)

- **Rama:** `feature/mayhuasca/a-solicitudes/s03`, creada desde `main` `af074b5` (con los PR #12 y #13). Solo local: sin push.
- **Commits:**
  - `40c615a` docs(s02): D-53, `php:S5693` como falso positivo; D-54, TC-131 → S02-TC-074 y TC-135 → S02-TC-073 en `Matriz-Trazabilidad-TC.csv`.
  - `15a5df8` test(s03): las 15 Pest del S3 pasan a `S03-TC-001..015 … [TC-0xx]`, solo renombradas; 15/15 en el slot A (254 aserciones).
- **Presentado al usuario, sin escribir todavía:**
  - tabla de brechas;
  - resumen del catálogo (S03-TC-016 en adelante);
  - decisiones.
- **Conflicto de fuentes pendiente:** el prompt pide opciones para P03, P05, P10, P16, P17 y P22, pero `DECISIONES.md` ya las decidió (D-15, D-23, D-11, D-25, D-12 y D-13). Hay que esperar la respuesta del usuario.
- **Brechas clave halladas:**
  - `POST /media` no admite evidencias de solicitud (`purpose` solo `portfolio`, `catalog` y `document`).
  - Faltan en el servidor:
    - la descripción de 20 a 1000 caracteres (D-12);
    - el máximo de 5 fotos por solicitud;
    - el límite de 3 activas (D-11);
    - la revalidación de subcategoría, distrito y técnico al enviar.
  - `address` es `text` y no tiene límite.
  - No existe `GET /technicians`.
  - No hay tablas de reglas (`rule_*`) ni de calificaciones.
- **Qué falta:** con la confirmación, escribir `plan-pruebas-v3/sprint-03/CATALOGO-S03.csv` y `CONTRATO-API.md` y registrar las decisiones nuevas.

## 2026-10-15 · Sprint 2 · cierre S2.6 completado

- **Rama:** `feature/pimentel/f-administracion/s02-cierre`. `origin/main` `0a5977f` (PR #10) se fusionó en `8730a13`, sin rebase. El conflicto de `REGISTRO-DEFECTOS.csv` se resolvió conservando DEF-40 a 42 cerradas.
- **Commits del cierre:**
  - `e176a6b` ci(s02): `projectVersion=sprint-02`;
  - el commit «docs(s02): cierre del Sprint 2» (evidencias, informe, matriz, catálogo, registro, avances y este relevo).
  - PR: ver abajo.
- **Resultados** (slot A, revisión `8730a13`):

  | Prueba | Resultado |
  |---|---|
  | Pest | 149/149 (1685 aserciones); cobertura total 92,8 %, `FAdministration` 97,22 % |
  | Vitest | 116/116; líneas 82,89 %, `features/administration` 86,77 % |
  | Cypress | S01 17/17 y S02 17/17 (Chrome 156) |
  | Conteo S02 | 90 IDs (Pest 59, Cypress 17, Vitest 14) |
  | Mutación de las 4 clases | 91,32 % (284/311; 7 sobrevivientes y 20 sin cubrir) |
  | SonarQube `sprint-02` (`e176a6b`) | Gate OK |
  | Auditorías | `composer audit` y `npm audit` limpios |

  En SonarQube, `php:S5693` es una incidencia, no un hotspot. Se marcó False Positive (D-46); con eso el Gate pasó de FAILED a OK. SonarQube se detuvo al terminar.
- **Registro:**
  - DEF-27 cerrado (CI del PR #9);
  - DEF-16, 24 y 25 parciales (S2 hecho);
  - resumen: 27 cerrados, 12 abiertos y 3 duplicados.
- **Matriz:** 15 de las 17 filas de S2 en APROBADO. TC-131 y TC-135 no tienen caso S02 que las cite; el equipo decide si se vinculan a S02-TC-074 y 073.
- **Avances:**
  - Pimentel S2 con la sección del cierre;
  - Mayhuasca S2 con revisor «Pimentel Chumbes James», indicado por el usuario el 2026-10-13.

**Qué falta:**
- Revisión humana e integración del PR de cierre.
- Que el equipo confirme el falso positivo `php:S5693` y decida sobre TC-131 y TC-135.

**Para Codex:**
1. Atender los 13 `S6819` y los 20 `S3358` del frontend (lista en la entrada del 2026-10-13).
2. Hacer `git pull` de `main` cuando se integre este PR (trae `run-e2e.mjs` con log de la API y aviso de RAM).

**Bloqueos:** ninguno.

## 2026-10-14 · Sprint 2 · cierre S2.6: DEF-42 (en espera de la integración del PR #10)

- **Rama:** `feature/pimentel/f-administracion/s02-cierre`. Solo local: sin push ni PR.
- **Contexto:** Codex se quedó sin uso. El usuario pidió diagnosticar DEF-42 en el slot A sobre la rama del PR #10 (`b3302c1`, checkout separado) y volver a esta rama.
- **Resultado:** **Cypress S2 17/17 tres veces en Chrome (slot A)**, sin cambios en producto ni pruebas. Cypress S1 17/17. El producto no tiene el defecto:
  - la API sin navegador responde 201 en menos de 1 s;
  - Chrome sin Cypress (CDP) también responde 201.
  - El fallo solo se vio en Cypress + Chrome en el estado del equipo del 2026-10-13, con poca RAM y todo más lento. La causa exacta no quedó aislada. Detalle en `evidencias/sprint-02/cypress/2026-10-14-DEF-42-diagnostico.md`.
- **CI del PR #10:** backend, frontend y conteo en verde; OPEN y MERGEABLE.
- **Commits:**
  - `9e1c272` ci(s02): `run-e2e.mjs` guarda la salida de la API en `tmp/e2e-api-<slot>.log` e informa la RAM libre, con aviso por debajo de 1 GB.
  - commit de evidencias, registro y este relevo.
- **Registro de defectos:**
  - DEF-41 copiado tal cual de la rama de Codex (Cerrado, `0bb4438`);
  - DEF-42 Cerrado (`9e1c272`);
  - DEF-40 sigue Cerrado (`86a65aa`).
  - Al fusionar `main` con el PR #10 habrá conflicto en las últimas filas de `REGISTRO-DEFECTOS.csv`: conservar las de esta rama.
- **No se tocó** la rama de Codex: no hubo arreglo de frontend ni de pruebas, así que no hubo commit ni push allí.
- **Limpieza:**
  - se restauraron los specs que se apartaron para el diagnóstico y `run-e2e.mjs` en el checkout separado;
  - se quitaron dos bloqueos huérfanos (`tmp/e2e-cypress.lock` y `tmp/e2e-slot-A.lock`, PID 15180, de la corrida interrumpida);
  - no quedan puertos 8001, 5174 ni 9333 en uso.

**Para Codex:** DEF-42 no exige cambios en `frontend/`. Si vuelve a aparecer en el slot B, revisar `tmp/e2e-api-B.log` (disponible cuando esta rama esté en `main`).

**Qué falta:** tras el aviso del usuario de que el PR #10 está en `main`, la parte pesada del cierre (ver la entrada siguiente).

## 2026-10-13 · Sprint 2 · cierre S2.6: DEF-40 e incidencias de SonarQube (en espera del aviso)

- **Rama:** `feature/pimentel/f-administracion/s02-cierre`. Solo local: sin push ni PR.
- **Commits:**
  - `989761e` test(s02): S02-TC-090 en rojo («null is identical to 1» en la respuesta del PATCH) y su fila en `CATALOGO-S02.csv`, que pasa a 90 casos (59 Pest).
  - `86a65aa` fix(s02): `Portfolio::present` devuelve `subcategory_id`, también si la subcategoría está inactiva o es null. La galería pública y el 201 del POST no cambian.
  - `3b9e6d8` docs(s02): `CONTRATO-API.md` v1.2 (§5.1 y §5.6) y DEF-40 cerrado en `REGISTRO-DEFECTOS.csv` y `.md`.
  - `1c58b45` refactor(s02): incidencias seguras de SonarQube (ver abajo).
  - commit de este relevo.
- **Pruebas** (solo los archivos tocados, slot A):
  - PortfolioAndProfileTest y TC021PublishedPortfolioWorkTest: 6/6 (198 aserciones);
  - ProvisionAdminTest, TC011 y TC012: 5/5 (44 aserciones);
  - `php -l` sin errores.
  - Pint pasa en los archivos tocados, con LF. En la copia de trabajo (CRLF por `core.autocrlf=true`) Pint marca `line_ending` en archivos que nadie tocó. Siguen fallando, desde antes, la migración `add_account_access` (prototipo compacto) y `Sprint01E2ESeeder` (`not_operator_with_successor_space`).
- **No se ejecutó:** suite completa, mutación ni análisis nuevo de SonarQube.

**SonarQube: incidencias abiertas de Reliability y Maintainability, consultadas por la API**
- Son las del último análisis guardado. El token no deja leer `project_analyses`, así que no se sabe de qué commit es; incluye `features/administration`.
- En total hay 116: 55 de `backend/api` y 61 de `frontend/`.
- **Corregidas en backend (7):**
  - php:S112 ×5: `SeedingRefused` y `AdministratorProvisioningRefused`, subclases de `RuntimeException` con los mismos mensajes;
  - php:S1186: `AppServiceProvider::register`;
  - php:S113: la migración `add_account_access`.
- **No corregidas en backend (48), con su motivo:**
  - **Prototipo congelado (AGENTS §2, D-26), se retira y no se toca (41):**
    - `app/Http/Controllers/AuthController.php` (4) y `MarketplaceController.php` (6);
    - `app/Services/Marketplace.php` (14), `Matching.php` (12) y `Announcements.php` (4, servicio histórico);
    - migración `create_marketplace` (1).
    - Las S2681 («solo la primera sentencia es condicional») de estos archivos son las de más riesgo y deben revisarse al retirar el prototipo, no antes.
  - **php:S107**, 8 parámetros, en `AuditTrail::record` y `RequestTimeline`: cambiar la firma afecta a todas las llamadas; no es pequeño.
  - **php:S1142**, más de 3 `return`, en `MediaController`, `ApiExceptionRenderer` y el comando `ProvisionAdmin`: es un refactor de flujo y no aporta seguridad.
  - **php:S1172**, `$attribute` sin usar en `RegisterAccountRequest`: Laravel pasa los argumentos de la regla closure por posición, así que el parámetro es obligatorio.
  - **php:S1192** en `config/logging.php`: es la configuración estándar de Laravel; se deja como viene para facilitar las actualizaciones.
- **Frontend (61), para Codex; no se tocaron:**
  - S2681 ×14, sentencias de una línea sin llaves: `Marketplace.jsx` 5, `domain/demo.js` 3, `Announcements.jsx` 2, `App.jsx` 2, `ServiceCarousel.jsx` 1 y `marketplace-api.js` 1.
  - S3358 ×11, ternarios anidados: `ServiceCarousel` 3, `Marketplace` 3, `AccountPanel`, `Announcements`, `App`, `Auth` y `SessionForm`.
  - S6819 ×12, `role="group"` en lugar de `<fieldset>`/`<details>`: `Marketplace` 3, `Catalog` 2, `AccountApp`, `forms.jsx`, `SessionForm`, `AccountPanel`, `Announcements`, `Auth` y `TechnicianProfile`.
  - S7718 ×9, el parámetro de `catch` debe llamarse `error_`: `AccountApp` 3, `ProfileForm` 3, `Catalog` 2 y `SessionForm`.
  - S3776 ×5, complejidad cognitiva de 16 a 17: `AccountApp`, `ProfileForm`, `forms.jsx`, `Marketplace` y `demo.js`.
  - S7723 ×6, `new Error()`: `demo.js` 3, `marketplace-api.js` 2 y `Marketplace`.
  - S6479 ×2, índice como `key`: `App` y `Marketplace`.
  - S6825 ×1, `aria-hidden` en un elemento enfocable: `VideoExperience`.
  - S1788 ×1, parámetro por defecto que no va al final: `features/administration/http.js`.
  - `Marketplace.jsx`, `demo.js` y `marketplace-api.js` son de la demo congelada.

**Pedidos a Codex:**
1. DEF-40 está cerrado en esta rama (`86a65aa`). En tu `REGISTRO-DEFECTOS.csv` local, DEF-40 sigue «Abierto». Al integrar habrá conflicto en las últimas filas: conserva la fila DEF-40 cerrada de esta rama y tu DEF-41. Ya puedes precargar `subcategory_id` desde `GET /technicians/me/profile` (contrato v1.2 §5.1).
2. Revisa las incidencias de frontend de arriba que no sean de la demo congelada; S6819 y S6825 afectan a la accesibilidad (DoD).

**Qué falta:** lo mismo de la entrada siguiente (mutación de las 4 clases, regresión, conteo, SonarQube y PR), tras el aviso del usuario.

## 2026-10-13 · Sprint 2 · cierre S2.6, parte liviana (en espera del PR #10 y de S2.5)

- **Rama:** `feature/pimentel/f-administracion/s02-cierre`, creada desde `origin/main` `f7c524e`. Solo local: sin push ni PR, como pidió el usuario.
- **Estado de `main`:** contiene solo el PR #11 (backend). El PR #10 de Codex (frontend S2.4) sigue **abierto** y no hay Cypress de S2.5. Por eso el usuario pidió hacer ahora solo lo liviano y esperar su aviso.
- **Commits:**
  - `9896b40` chore(s02): `.gitignore` estándar de Laravel en `backend/api/storage/` (app, app/private, app/public, framework y sus subcarpetas, logs). Se quitaron de la raíz `storage/logs/*` y `storage/framework/*`, que los tapaban. Los 20 PNG de DEF-38 y los logs quedan ignorados.
  - `670a1cb` test(s02): refuerzo de aserciones, sin cambiar IDs ni resultados esperados:
    - ManageAnnouncements: S02-TC-026, 027 y 028;
    - Portfolio: S02-TC-007 y 042 (S02-TC-007 ahora siembra `CatalogSeeder`);
    - TechnicianDirectory: S02-TC-032 y 034;
    - UpdateTechnicianProfileRequest: S02-TC-045.
  - `439aac3` refactor(s02): nueva `CatalogEntries` con el alta y la edición versionada comunes a `ManageDistricts`, `ManageSpecialties` y `ManageSubcategories`. La API y las acciones auditadas no cambian.
  - commit de este relevo.
- **Pruebas** (solo los archivos tocados, slot A):
  - las 4 de Sprint02 reforzadas: 19/19 (380 aserciones);
  - las de las rutas del catálogo administrativo: 21/21 (202 aserciones);
  - Pint: sin cambios.
  - Comprobación manual: se inyectó un mutante por clase (filtro `published`, versión +2 al retirar, `bio` fuera de la ficha, sin `min:0`). Los cuatro hicieron fallar su prueba y luego se revirtieron con `git checkout`.
- **No se ejecutó**, por pedido del usuario, para no coincidir con el Cypress S2.5 de Codex en el slot B: mutación, suite completa, Vitest, Cypress, conteo, cobertura, SonarQube ni auditorías.

**Qué falta (tras el aviso del usuario de que #10 y S2.5 están en `main`):**
1. Fusionar `origin/main` en esta rama, sin rebase.
2. Mutación **solo** de ManageAnnouncements, UpdateTechnicianProfileRequest, TechnicianDirectory y Portfolio.
   - Las líneas de constantes (`FIELDS`, `EDITABLE`, `FILTERS`) salen UNCOVERED porque PCOV no las registra: no se pueden matar.
   - Los `RemoveIntegerCast` sobre versiones que ya llegan como `int` son equivalentes.
3. Regresión en el slot A: Pest, Vitest, pytest y Cypress de todos los sprints, con el bloqueo global.
4. Conteo, cobertura, `scripts/run-quality.ps1` y Quality Gate. Marcar como Safe el hotspot php:S5693 de `StoreMediaRequest` L33 (D-46, 5 MB). Exportar con `exportar-sonar-anonimo.mjs`. `composer audit` y `npm audit`.
5. Trazabilidad, REGISTRO-DEFECTOS, DECISIONES, avance de Pimentel (revisor del avance S2 de Mayhuasca: Pimentel Chumbes James, indicado por el usuario), `INFORME-SPRINT-02.md`, commit «docs(s02): cierre del Sprint 2», push y PR.

**Bloqueos:** PR #10 y S2.5 de Codex.

**Notas:**
- `CatalogEntries` es una clase nueva. Entra en la mutación de cierre solo si el usuario lo pide.
- El contenedor `tecnicoya-quality-sonar-db-1` ya estaba arriba al empezar; no lo toqué.

## 2026-10-10 · Sprint 2 · paso S2.3: backend en verde y precisiones de Codex

- **Rama:** `feature/mayhuasca/f-administracion/s02`. **PR:** ver abajo (pedido del usuario; revisión humana [PENDIENTE]).
- **Commits:**
  - `f501a95` feat(s02): backend en verde.
  - `522862b` fix(s02): precisiones de Codex (contrato v1.1).
  - commit de evidencias, avance y este relevo.
- **Pruebas:**
  - Pest 148/148 (1547 aserciones); Sprint02 58/58.
  - Cobertura: FAdministration 96,74 %; clases de S2 97,14 %.
  - `composer audit` limpio.
  - Mutación de las 37 clases de S2: **82,91 %** (176 sobrevivientes, sobre todo campos de respuesta y de auditoría sin aserción). Detalle en `evidencias/sprint-02/pest/04-mutacion.txt`.
- **Respuesta a las precisiones de Codex (HANDOFF-codex S2.4):**
  1. **`Sprint02E2ESeeder`.** Existe desde `f501a95` (no estaba en `2140555`) y se amplió en `522862b`. Ver contrato §10.
     - Cuentas, todas con `TECNICOYA_E2E_PASSWORD`, la contraseña que genera el arrancador:
       - `e2e-admin@`, `e2e-client@` y `e2e-technician@` (pendiente e incompleto, de S1);
       - `e2e-technician-ready@`, pendiente y completo, para aprobar (S02-TC-069);
       - `e2e-technician-reject@`, pendiente y completo, para rechazar (S02-TC-070);
       - `e2e-technician-active@`, activo, con servicio, franja, zona y un trabajo publicado.
     - Carrusel: dos subcategorías de Cómputo con foto (`computo-hardware` y `computo-mantenimiento`).
     - Comunicados: uno publicado y uno en borrador.
     - Es idempotente; se probó dos veces en el slot A.
  2. **Límites de la tarifa orientativa (`subcategories.reference_fee`).** **Se corrigió el backend:** ahora exige 2 decimales como máximo; antes MySQL redondeaba sin avisar. Lo prueba S02-TC-017. El rango sigue de 0 a 100 000: no es la tarifa del técnico, así que no aplican los límites de D-48. Ver contrato §7.4.
  3. **`subcategory_id` del portafolio.** **Solo se aclaró el contrato:** el backend ya exigía una subcategoría existente, aunque esté inactiva. Ver §5.5.
  4. **`performed_on` del portafolio.** **Se corrigió el backend:** ya no acepta fechas posteriores a hoy (reloj UTC del servidor) y responde «La fecha del trabajo no puede ser futura.». Lo prueba S02-TC-042. La validación del cliente debe imitarla.

**Qué falta:**
- Revisión e integración del PR.
- Codex: S2.5 (Cypress 059–075 en el slot B tras integrar).
- Reforzar las aserciones de las clases con sobrevivientes y repetir su mutación.
- Cierre S2.6: SonarQube, conteo e informe.

**Bloqueos:** ninguno.

**Notas:**
- La mutación tardó unas 4,5 h de reloj y ocupó el slot A.
- `backend/api/storage/` sigue sin `.gitignore`: los 20 PNG de DEF-38 siguen en el disco, sin versionar.

## 2026-10-10 · Sprint 2 · paso S2.2: Pest en rojo

- **Rama:** `feature/mayhuasca/f-administracion/s02`.
- **Commits:**
  - `93f448c` test(s02): 46 casos nuevos (013–058); 8 archivos en `tests/Feature/Sprint02/`, helpers en `tests/Support/Sprint02.php` y fixtures en `tests/fixtures/sprint02`.
  - el siguiente commit marca los fixtures como binarios (`backend/api/.gitattributes`).
  - `ad89d4d` evidencia `evidencias/sprint-02/pest/01-rojo.txt`.
- **Rojo:** 36 fallan y 22 pasan.
  - Pasan los 12 renombrados y, por código existente: 016, 017, 029, 033, 047, 050, 052, 056 y 057.
  - **S02-TC-043 pasa en falso:** la ruta no existe y devuelve el 404 esperado. Hay que revisarla tras S2.3.
- **Catálogo:** 050 y 051 se reformularon para no duplicar aserciones de S02-TC-008.

**Qué falta:** S2.3 (verde). Orden previsto:
1. migración `media_files.purpose` y `POST /media` con `ImageSanitizer` en PHP puro;
2. `DistrictSeeder` y `/catalog/districts`;
3. carrusel;
4. especialidades y distritos admin;
5. comunicados;
6. verificación (bandeja, ficha, reject, suspensión y reactivación, verification-request);
7. perfil propio, documentos y PATCH/DELETE de portafolio;
8. reglas de D-49 y D-48 y auditoría de tarifa;
9. `Sprint02E2ESeeder`.

## 2026-10-10 · Sprint 2 · paso S2.1: brechas, catálogo, contrato y decisiones

- **Rama:** `feature/mayhuasca/f-administracion/s02`, base `main` `1bfb8f4` (PR #9 integrado), publicada en origin.
- **Commits:**
  - `500187b` test(s02): renombra las 12 Pest a S02-TC-001…012 con su `[TC-0xx]` (solo descripciones).
  - `fee8f84` docs(s02): `plan-pruebas-v3/sprint-02/CATALOGO-S02.csv` (89 casos: 58 Pest, 17 Cypress y 14 Vitest), `CONTRATO-API.md` y D-46 a D-52.
- **Pruebas:** Pest Sprint02 12/12 (148 aserciones) tras el renombrado.
- **Decisiones (Pimentel, 2026-10-10):**
  - D-46 (P17-S2): archivos JPG, PNG o WebP de hasta 5 MB y 5 por trabajo; documentos PDF, JPG o PNG, 5 vigentes.
  - D-47 (MEDIA-01): revisión automática y sin EXIF.
  - D-48 (TARIFA-01): tarifa de S/ 1 a S/ 5000, con 2 decimales.
  - D-49 (FRANJA-01): sin solapes, contiguas permitidas, ≥ 30 min.
  - D-50 (VERIF-01): rechazo → `rejected` y nueva solicitud; suspensión solo en backend en S2.
  - D-51 (COM-01): solo se editan borradores.
  - D-52 (CAT-01): `reference_fee` orientativa.
- **Brechas principales:**
  - no hay `POST /media`;
  - falta el CRUD de especialidades, distritos y comunicados;
  - faltan la bandeja, la ficha, el rechazo y la suspensión;
  - faltan los distritos semilla (D-15) y el perfil propio del técnico;
  - no hay ninguna pantalla v1;
  - la landing tiene 3 de 10 secciones.
- **Observación técnica:** el PHP de XAMPP no tiene GD (`php_gd.dll` existe pero no está cargado), y la CI instala solo `pdo_mysql`. El EXIF se quitará en PHP puro, sin depender de GD.

**Qué falta:** S2.2 (Pest 013–058 en rojo) y S2.3 (backend en verde, empezando por `POST /media`).

**Bloqueos:** ninguno.

**Pedidos a Codex:** S2.4 con el contrato (§11). La landing tiene 10 secciones (S02-TC-089). No hay pantalla de suspensión en S2.

## 2026-10-10 · Sprint 1 · paso S1.6: cierre del sprint

- **Rama:** `feature/pimentel/f-administracion/s01-cierre`, base `main` `8c570e9` (PR #6 y #7 integrados). **PR:** [#8](https://github.com/grupopruebas41/TecnicoYA-Huancayo/pull/8), abierto.
- **Commits:**
  - `4171f06` test(s01): refuerza S01-TC-010 (mata los 9 sobrevivientes de `CatalogController`)
  - `b0d794b` fix(s01): DEF-38 (`Storage::fake('public')`)
  - `61076a9` ci(s01): `projectVersion` `sprint-01`
  - `52ed276` docs(s01): cierre (evidencias, informe, D-45, defectos, matriz, catálogo y avances)
  - este relevo
- **Pruebas (slot A), todas aprobadas:**
  - Pest 102/102.
  - Cypress S01 17/17. No había Cypress de Codex en curso y el bloqueo estaba libre.
  - Vitest 92/92.
  - Conteo S01: **87 IDs** (54/17/24).
  - Mutación de `CatalogController`: 27/27. Las 12 clases, recalculadas: 96,06 %.
  - `composer audit` y `npm audit` limpios.
- **SonarQube `sprint-01`** (revisión `4171f06`; el producto es `main` `8c570e9`): **Gate OK**, con cobertura nueva de 77,8 %, 116 code smells (35 críticos) y 850 min de deuda. Exporte anonimizado en `evidencias/sprint-01/cierre/sonar/`. Lo arranqué solo para este paso con el bloqueo de Cypress tomado; quedó detenido con `stop` y el bloqueo, liberado.
- **Defectos:**
  - Cerrados: DEF-36 (sin S9011) y DEF-34.
  - DEF-25 queda parcial.
  - Nuevos y cerrados: DEF-38 y DEF-39.
  - `REGISTRO-DEFECTOS.md` se regeneró desde el CSV (le faltaban DEF-36 y DEF-37).
- **Informe:** `docs/documentacion/sprints/INFORME-SPRINT-01.md`. Veredicto: cumple la DoD con salvedades (sin CI; revisión de PR #8 pendiente).
- **Herramienta:** el bloqueo se tomó con un proceso vivo (`tail -f /dev/null`) cuyo PID de Windows se escribió en `tmp/e2e-cypress.lock`; el arrancador descarta los bloqueos con PID muerto.

**Qué falta:**
1. Revisión humana e integración del PR #8.
2. Borrar a mano los 20 PNG sintéticos sin versionar de `backend/api/storage/app/public/media` (DEF-38). No los borré porque la acción fue denegada.
3. Workflow de GitHub Actions (D-39, DEF-27), al inicio de S2.
4. Cubrir la rama de rol inactivo de `AuthController::login` y la carrera de `RegisterAccount` (10 mutantes sin cubrir).
5. DEF-16: matriz de S2 y S3.

**Bloqueos:** ninguno.

**Pedidos a Codex:**
- `AccountApp.jsx:42` tiene complejidad cognitiva 17 de 15 (`javascript:S3776`, crítico nuevo).
- 3 avisos `S6819` (`role="status"` frente a `<output>`) en `AccountApp.jsx` y `Catalog.jsx`.

## 2026-10-09 · Sprint 1 · pasos S1.1 a S1.3 (catálogo, contrato, Pest y D-43/D-44)

- **Rama:** `feature/mayhuasca/f-administracion/s01`, base `main` `6dfec52` (PR #5 integrado por squash). **PR:** [#6](https://github.com/grupopruebas41/TecnicoYA-Huancayo/pull/6), abierto.
- **Commits:**
  - `768fa75` test(s01): renombra las pruebas existentes a S01-TC-NNN (Pest, Cypress y Vitest; solo descripciones)
  - `66da984` docs(s01): catálogo de 87 casos, contrato de API y decisiones D-43 y D-44
  - `93a11ff` test(s01): 38 casos Pest nuevos y casos de D-43 y D-44 en rojo
  - `10986ab` docs(s01): evidencia del rojo
  - `2e5b3d0` feat(s01): registro sin sesión (D-43) y auditoría de accesos de administradores (D-44)
  - `faa9046` docs(s01): evidencias 02 a 05, avance de Mayhuasca y DEF-37
  - este relevo
- **Documentos:** `plan-pruebas-v3/sprint-01/CATALOGO-S01.csv` (87 casos: 54 Pest, 17 Cypress y 16 Vitest) y `CONTRATO-API.md`.
- **Decisiones:** D-43 (registro con sesión abierta → 403 `SESSION_ACTIVE`) y D-44 (auditoría de accesos de administradores), decididas por Pimentel.
- **Defectos:** DEF-36 abierto (4 botones sin `type`, Codex) y DEF-37 cerrado (falsa puntuación de mutación en Windows).
- **Pruebas:**
  - Rojo: Pest Sprint01 52/54. Los 38 nuevos de 034 a 071 pasaron desde el inicio (regresión de código existente); fallaron 086 y 087; 0 omitidos.
  - Verde: suite completa 102/102 (1038 aserciones).
  - Cobertura: total 94,6 %; FAdministration 95,7 %.
  - Mutación: 12 clases del S1, 254 mutantes, **92,52 %** (9 sobrevivientes en `CatalogController` y 10 sin cubrir).
  - `composer audit` limpio. Vitest de administración 25/25 tras el renombrado.
  - Cypress no se ejecutó en esta tarea (los specs solo cambian de nombre; `node --check` correcto).
- **Mutación en Windows (DEF-37):** invocar `'vendor\bin\pest'` con `C:\xampp\php` en el PATH y `--clear-cache`. Con `vendor/bin/pest` los procesos de mutante no arrancan y todos cuentan como eliminados. `--covered-only` genera 0 mutantes (las rutas de cobertura no casan); usar `--everything --path=…`.

**Qué falta:**
1. S1.6: mutación del módulo completo (848 mutantes, unas 2,8 h, con la base del slot A ocupada); matar los 9 sobrevivientes de `CatalogController`; cubrir la rama de rol inactivo de `AuthController::login` y la carrera de `RegisterAccount`.
2. S1.6: regresión completa con Cypress, conteo con `contar-pruebas-sprint.mjs`, SonarQube con Gate sobre el commit integrado, `npm audit` e `INFORME-SPRINT-01.md`.
3. Crear el workflow de GitHub Actions (D-39).

**Bloqueos:** ninguno.

**Pedidos a Codex** (detalle en `CONTRATO-API.md` §4):
- Vitest S01-TC-078 a 085 y Cypress S01-TC-072 a 077 según el catálogo.
- DEF-36: `type="button"` en 3 botones de `AccountApp.jsx` y 1 de `Catalog.jsx`.
- D-43: no ofrecer «Crear una cuenta» con sesión abierta y mostrar `error.message` ante `SESSION_ACTIVE`.
- Mostrar el 429 en español y reactivar el botón.
- En `portals.cy.js`, el bucle de TC-005 ahora asigna un ID por rol (016 a 018); no volver al formato anterior.

## 2026-10-09 · Sprint 0 · COV-01 aplicada: Quality Gate en verde

- **Rama:** `feature/pimentel/f-administracion/s00-calidad`. El [PR #5](https://github.com/grupopruebas41/TecnicoYA-Huancayo/pull/5) se actualiza con este push.
- **Commits:**
  - `4aaebe0` docs(s00): registra COV-01 (D-42)
  - `5ab67a6` ci(s00): cobertura PHPUnit de database, routes y config
  - `a2d7129` ci(s00): PCOV instrumenta todo backend/api salvo vendor, storage y caché
  - docs(s00): reanálisis con D-42 y cierre de DEF-35
  - este relevo
- **D-42:** COV-01 opción A, decidida por Pimentel el 2026-10-09.
- **Hallazgo:** ampliar `<source>` no bastaba. PCOV solo instrumenta `pcov.directory`, que por defecto es `app/`, así que el primer reanálisis (`5ab67a6`) siguió en rojo con 58,8 %. Su evidencia se conservó como `*-d42-intento1.txt`. Con `-d pcov.directory=.` en `composer test:sonar` y `test:coverage` quedó resuelto.
- **Reanálisis de `a2d7129`:** las fuentes de producto son iguales a `main` `0f2d1cd`; la versión sigue siendo `sprint-00` y la línea base, `8997de8`.
  - **Gate APROBADO (OK).**
  - Cobertura de código nuevo **93,8 %** ✅.
  - Duplicación 1,89 % ✅.
  - Confiabilidad A ✅, seguridad A ✅ y mantenibilidad A ✅.
  - Hotspots: 0, así que la condición no se evalúa.
  - Cobertura total 78,3 % (`app` 96,3 %, `database` 89,2 %, `routes` 95 %, `config` 100 %, `frontend/web/src` 56,3 %).
- **Pruebas:**
  - Pest 62/62 (714 aserciones), slot A.
  - Vitest 63/63.
  - Cypress no se ejecutó; el bloqueo estuvo tomado mientras SonarQube estaba arriba.
- **Registro:** DEF-35 cerrado.
- **Entorno:** SonarQube detenido con `stop` y bloqueo de Cypress liberado.
- **Evidencias:** `evidencias/sprint-00/calidad/sonar-d42/` y `2026-10-09-*-d42*.txt`. `calidad/QUALITY-GATE.md` tiene una §6 nueva.
- **Incidente (DEF-17):**
  - `88f4775` versionó y subió `sonar-d42/issues.json`, el exporte crudo con los correos de los autores. La regla `**/sonar/issues.json` no cubría la carpeta `sonar-d42`.
  - Lo retiré del árbol en `33b299d` y amplié la regla a `**/sonar*/`.
  - El archivo **sigue en el historial de la rama** y del PR #5. No reescribí historial (regla 5): purgarlo es decisión del equipo.

**Qué falta:**
1. La cobertura total del frontend (56,3 %) está por debajo del 70 % de la DoD. El Gate no la ve porque es código anterior a la línea base. Es un pedido a Codex para el cierre de S2 y S3.
2. Los 32 code smells críticos se revisan en el cierre de cada sprint.
3. TC-122, TC-123 y TC-130 se escriben en los pasos S3.1 y S3.2.
4. Crear el workflow de GitHub Actions (D-39).

**Bloqueos:** ninguno.

## 2026-10-09 · Sprint 0 · paso 1.7: Quality Gate real en SonarQube

- **Rama:** `feature/pimentel/f-administracion/s00-calidad`, base `main` `0f2d1cd` (PR #4 integrado).
- **SonarQube:** Community Build 26.9.0.129388.
  - Quality Gate «TecnicoYa» creado y asignado, con 6 condiciones sobre código nuevo.
  - Periodo de código nuevo `PREVIOUS_VERSION`: la línea base es el análisis `8997de8` (versión `sprint-01`), así que el código nuevo es S2, S3 y S0.
  - Se configura con `node scripts/configurar-quality-gate.mjs`, y está documentado en `calidad/QUALITY-GATE.md`.
- **Análisis de main `0f2d1cd` (versión `sprint-00`): el Gate FALLA.**
  - Cobertura de código nuevo **66,1 %**, por debajo del 70 % ❌.
  - Duplicación 1,89 % ✅.
  - Confiabilidad A ✅, seguridad A ✅ y mantenibilidad A ✅.
  - Hotspots: 0, así que la condición no se evalúa.
  - Medidas globales: cobertura total 58,8 % (antes 0 %), 0 bugs, 0 vulnerabilidades y 109 code smells (32 críticos).
- **Causa del rojo (DEF-35):** `phpunit.xml` solo instrumenta `app/`, que tiene 97,8 % de cobertura nueva. `database/` (302 líneas), `routes/` y `config/` entran con 0 %. El frontend nuevo tiene 74,8 %. Queda la decisión **COV-01** en `DECISIONES.md`:
  - A, recomendada: ampliar `<source>` de `phpunit.xml`.
  - B: excluir esos directorios en Sonar.
- **Pruebas:**
  - `composer test:sonar` (slot A): Pest 62/62, 714 aserciones; Clover con 71 archivos.
  - `npm run test:coverage`: Vitest 63/63; líneas al 61,82 %.
  - `npm audit`: 0 vulnerabilidades.
  - Cypress no se ejecutó: el bloqueo `tmp/e2e-cypress.lock` estuvo tomado mientras SonarQube estaba arriba.
- **Registro de defectos:**
  - Cerrados: DEF-07, DEF-08 (S9011 = 0), DEF-10 (sin regex en `forms.jsx`), DEF-13 (web con la evidencia de Codex; SonarQube no analiza los Dockerfile) y DEF-18.
  - Abierto: DEF-35.
- **Evidencias:** `docs/documentacion/evidencias/sprint-00/calidad/`. Incluyen `sonar/` con gate, measures, hotspots sin autores, analyses e `issues-anonimo.json`. El `issues.json` crudo está ignorado por Git.
- **Entorno:**
  - `vm.max_map_count` subió a 524288 (WSL, temporal) y SonarQube quedó detenido con `stop`.
  - El MySQL de pruebas sigue arriba.
  - Aviso del scanner: busca un `tsconfig` de `examples/backend/jsts-AdonisJS` fuera de `sonar.sources`; no afecta al análisis.

**Qué falta:**
1. **Decidir COV-01**, aplicarlo y repetir el análisis para dejar el Gate en verde. Si se reanaliza con la versión `sprint-00`, la línea base no se mueve.
2. Los 32 code smells críticos se atienden en el cierre de cada sprint.
3. TC-122, TC-123 y TC-130 se escriben en los pasos S3.1 y S3.2.
4. Crear el workflow de GitHub Actions (D-39).

**Bloqueos:** COV-01 bloqueaba el Gate en verde; quedó resuelto en la entrada de arriba.

**Pedidos a Codex:**
- La cobertura de `frontend/web/src` en código nuevo ya pasa el 70 %, pero la total es 56,3 %. Conviene subirla en las pantallas v1 de S2 y S3.
- No lanzar Cypress mientras exista `tmp/e2e-cypress.lock`.

## 2026-10-09 · Sprint 0 · decisiones D-38 a D-41 (complemento del PR #4)

- **Rama:** `feature/pimentel/f-administracion/s00-decisiones-registro`.
- **PR:** [#4](https://github.com/grupopruebas41/TecnicoYA-Huancayo/pull/4), abierto; este push lo actualiza.
- **Commits:**
  - docs(s00): registra MOD-01, CI-01, P04 y P07 (D-38 a D-41)
  - este relevo
- **Decisiones registradas:**
  - **D-38, MOD-01:** Mayhuasca `a-solicitudes` y `b-matching`; Pimentel `c-notificaciones` y `f-administracion`; Delgado `d-atencion` y `e-calificaciones`. El dueño responde y otro integrante revisa. Las ramas siguen la capa (regla 5).
  - **D-39, CI-01:** opción A (GitHub Actions); cambia a C si el docente exige su GitLab.
  - **D-40, P04:** el responsable del backlog es Pimentel.
  - **D-41, P07:** una sola apelación por reseña.
- **Archivos:**
  - `DECISIONES.md`: las cuatro filas nuevas; D-17 y D-31 remiten a D-40 y D-41.
  - Reglas de negocio §9 y §10.
  - AGENTS.md, regla 10.
  - `docs/avances/README.md`, con la tabla del reparto.
- **Única pendiente:** P17-S6, los límites de contenido de S6.
- **Pruebas:** no se ejecutaron porque el cambio es solo documental.

**Qué falta:**
1. **TC-122, TC-123 y TC-130:** se escriben en los pasos S3.1 y S3.2 del plan, junto con el catálogo de 60 casos de S3, por decisión del usuario del 2026-10-09. No se adelantan.
2. **Cierre de S1 a S3:** paso N.1 de S1, con el catálogo de 60 casos y el contrato de API.
3. **Paso 1.7:** su contenido sigue sin identificar en el repositorio.
4. **CI:** crear el workflow de GitHub Actions (D-39). Pertenece al módulo común; falta acordar en qué sprint.

**Bloqueos:** ninguno de decisión para S1 a S4.

## 2026-10-09 · Sprint 0 · registro de las decisiones del equipo

- **Rama:** `feature/pimentel/f-administracion/s00-decisiones-registro`, base `main` `93388b7` (PR #3 ya integrado).
- **Commits:**
  - `788351f` docs(s00): registra las decisiones D-10 a D-37 del equipo
  - `bd8fa0e` docs(s00): alinea AGENTS, README y avances con las decisiones
  - este relevo
- **Entregado:**
  - `DECISIONES.md`: D-10 a D-37, «decidido por el equipo (Delgado, Mayhuasca y Pimentel)», con fecha 2026-10-09.
  - Reglas de negocio 1.1, con una §10 nueva y la §7 actualizada: `max_active_requests_per_client = 3`; `Dref` y `Aref` relativos.
  - AGENTS.md (reglas 2 y 10), `README.md` y `docs/avances/README.md`.
- **Valores aplicados:** P10 N = 3; P17 descripción de 20 a 1000 caracteres y fotos JPG, PNG o WebP de hasta 5 MB, con un máximo de 5; P21 con RNF-01 (≤ 3 s) y RNF-02 (200 concurrentes); PROTO-01 B, retiro cuando las pantallas v1 de S2 y S3 pasen Cypress.
- **No registrado** (el pedido traía marcadores sin rellenar):
  - CI-01 `[A o C, según lo que diga el docente]`;
  - MOD-01 `[el reparto que acordaron]`.

  Quedan en «Decisiones pendientes» junto con el nombre del responsable del backlog (P04-N), el número de apelaciones (P07-N) y los límites de contenido de S6 (P17-S6).
- **Pruebas:** no se ejecutaron porque el cambio es solo documental. Se pidió quitar el `skip` de TC-122, TC-123 y TC-130, pero **esas pruebas no existen** (no hay ningún `skip` en `backend/api/tests`): hay que escribirlas.

**Qué falta:**
1. **TC-122, TC-123 y TC-130 en Pest** (reprogramado para S3.1 y S3.2, ver la entrada de arriba), con ciclo TDD en una rama de backend (`feature/mayhuasca/a-solicitudes/s03`):
   - `test(s03)` en rojo y después `feat(s03)` en verde;
   - el límite de 3 solicitudes activas al enviar;
   - la validación de la descripción y de las fotos.
2. **Pedido a Codex:** la validación de cliente de P17 y del límite de P10 (doble validación) y la parte Cypress de TC-130.
3. **Paso 1.7:** sigue pendiente; su contenido está sin identificar en el repositorio.
4. **MOD-01 y CI-01:** transcribir el reparto y la respuesta del docente.

**Bloqueos:**
- Ninguno de negocio para S3.
- MOD-01 sigue pendiente para nombrar las ramas por dueño.

## 2026-10-09 · Sprint 0 · hoja de decisiones

- **Rama:** `feature/pimentel/f-administracion/s00-decisiones`, base `main` `9c64fb6`.
- **Integrado en `main`:** el PR #2 (`feature/pimentel/f-administracion/s00`, entrada de abajo) y el PR #1 de Codex (`codex/s00-frontend`). El pedido 1 a Codex está cumplido: su relevo ya está en `docs/documentacion/sprints/HANDOFF-codex.md`.
- **PR:** [#3](https://github.com/grupopruebas41/TecnicoYA-Huancayo/pull/3), integrado el 2026-10-09.
- **Commits:**
  - `42be842` docs(s00): hoja de decisiones
  - este relevo
- **Entregado:** `docs/documentacion/sprints/HOJA-DE-DECISIONES.md`, con 29 filas: P01 a P23 (P07 en dos partes) más MOD-01, META-01, PERM-01, CI-01, MATCH-01 y PROTO-01. Tiene tres bloques: cierre de S1 a S3, Sprint 4 y el resto. Cada fila trae opciones, recomendación y la columna «Decisión del equipo» vacía. No registra decisiones ni fija valores de mercado; los límites de ejemplo están marcados «sin fuente».
- **Pruebas:** no se ejecutaron porque el cambio es solo documental y no toca código.

**Qué falta:**
1. **Paso 1.7:** pendiente, según el equipo.
2. **Decisiones:** la reunión del equipo con la hoja. Después, Claude Code pasa cada fila decidida a «Decisiones tomadas» de `DECISIONES.md`, con la fecha y quién decidió. Las más urgentes son MOD-01, META-01, P17, P10 y P22.
3. Siguen pendientes los puntos 1, 2, 4 y 5 de la entrada de abajo. El 3 (DEF-13 web) lo entregó Codex en el PR #1, pero falta cerrarlo en `REGISTRO-DEFECTOS.csv`.

**Bloqueos:**
- MOD-01, que define las ramas por módulo para S1 a S3.
- P10, P17 y P22, que bloquean TC-122, TC-123 y TC-130.
- Calendario sin fechas.

**Pedidos a Codex:** ninguno nuevo.

## 2026-10-09 · Sprint 0 · puesta en orden (reglas, entorno paralelo, deuda y plan v3)

- **Rama:** `feature/pimentel/f-administracion/s00` (configuración común), base `main` `d361c63`. PR pendiente de crear: `gh` no está instalado.
- **Commits** (orden cronológico):
  - `fa6de02` ci(s00): entornos de prueba en paralelo por slot
  - `6f0fad9` docs(s00): registro de defectos DEF-01 a DEF-34
  - `3b52cff` fix(s00): retira el exporte crudo de SonarQube con datos personales (DEF-17)
  - `6e454f4` docs(s01): salida del único análisis SonarQube del Sprint 1
  - `08db8e3` fix(s00): Laravel 12.69.3 y league/commonmark 2.10.3 (DEF-11)
  - `985f971` fix(s00): retira firebase/php-jwt (DEF-14)
  - `508eb4b` fix(s00): MySQL 8.4 como motor del producto (DEF-12)
  - `a8c886d` fix(s00): matching sin root (DEF-13)
  - `b3edf5a` docs(s00): evidencias de sprint-00 y registro actualizado
  - `deabac5` AGENTS.md · `4634204` CLAUDE.md · `5ef25f8` HANDOFF-codex.md · `34d5d2a` DECISIONES.md · `5b41b5c` docs/avances/README.md · `3754494` PLAN-MAESTRO-v3.md
  - `2ee5815` test(s00): conteo de pruebas por sprint y herramienta desde JUnit
  - `d5601f6` docs(s00): análisis de estado versionados y causa de NEW-01 corregida
  - `acd932a` fix(s00): retira el Word con códigos de alumno (DEF-17)
- **Pruebas** (09-10, slot A, después de recrear el volumen):
  - Pest 62/62 (714 aserciones).
  - Prueba de humo en el slot B: 1/1 contra `tecnicoya_b_testing`.
  - Cypress Sprint 1: 11/11 con `--junit`.
  - Vitest en `main`: 38/38.
  - `composer audit`: sin avisos.
  - Fallidas: ninguna.
- **Conteo** (`node scripts/contar-pruebas-sprint.mjs`, IDs heredados TC-NNN): S01 13 (Pest 11, Cypress 8), S02 12 y S03 15. Ningún sprint llega a 60. No hay todavía IDs `SNN-TC-NNN`.
- **Entorno:** el volumen de pruebas se recreó (`down -v` y `up -d --wait`). Existen `tecnicoya_testing` y `tecnicoya_b_testing`, con permisos del usuario de pruebas sobre las dos.
- **Evidencias:** `docs/documentacion/evidencias/sprint-00/` (Pest, composer audit, Docker) y `evidencias/sprint-01/continuacion/DIAGNOSTICO-E2E-2026-10-09.md`.

**Qué falta:**
1. DEF-17: reemplazar `fuentes/proyecto-final.pdf` cuando el equipo entregue la versión sin códigos (D-08). La purga no se ejecuta (D-09).
2. DEF-07: análisis SonarQube con cobertura (`composer test:sonar`) sobre el commit integrado, en el cierre del sprint.
3. DEF-13: contenedor web sin root (pedido a Codex, abajo).
4. Cierre de S1 a S3:
   - catálogo de 60 casos por sprint y contrato de API (paso N.1 del plan v3);
   - renombrar los IDs a `SNN-TC-NNN`;
   - `GET /api/v1/technicians`;
   - endpoints de S2 que faltan.
5. DEF-16: actualizar `Matriz-Trazabilidad-TC.csv` con los casos de S2 y S3 que pasan.

**Bloqueos:**
- Decisiones P10, P17 y P22 (bloquean TC-122, 123 y 130 de S3) y MOD-01 (asignación de módulos).
- Calendario sin fechas.

**Pedidos a Codex:**
1. Al integrar el PR #1, mover `/HANDOFF-codex.md` de la raíz a `docs/documentacion/sprints/HANDOFF-codex.md` (regla 12).
2. DEF-13: añadir un usuario no root a `frontend/web/Dockerfile`.
3. Las specs de `cypress/e2e/sprint-01/` ya no tienen puertos ni cookie fijos: leen `Cypress.expose('apiUrl')`, `Cypress.expose('sessionCookie')` y `Cypress.config('baseUrl')` (commit `fa6de02`). Las specs nuevas deben seguir ese patrón y lanzarse con `node scripts/run-e2e.mjs --sprint NN --slot B --junit`.
4. Al cerrar S1 a S3, renombrar las pruebas Vitest y Cypress a `SNN-TC-NNN [TC-0xx]` para que cuenten.
5. Tras integrar el PR #1, Claude Code cerrará en el registro DEF-08, DEF-10 y DEF-18 cuando el nuevo análisis SonarQube y `npm audit` lo confirmen.

**Integración:** el PR #1 (`codex/s00-frontend`) y esta rama **no comparten archivos**; se pueden integrar en cualquier orden.
