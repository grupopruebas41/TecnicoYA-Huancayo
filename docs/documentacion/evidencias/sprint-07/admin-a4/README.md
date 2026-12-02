# Evidencias · Fase A4 del panel del administrador (Personas)

- **Fecha:** 2026-12-01 y 2026-12-02.
- **Rama:** `feature/pimentel/admin/a4-personas`, desde `main` con el #70 integrado.
- **Decisiones:** D-126 (métricas de Desempeño) y D-127 (datos personales en el detalle del usuario), tomadas por Pimentel. Se aplican también D-118 (umbrales) y D-119 (permisos).
- **Datos:** solo sintéticos (`@example.test`). Los documentos de la demo dicen «DOCUMENTO DE DEMOSTRACIÓN». Las contraseñas se generan al vuelo y no se guardan.

## Qué cambió

**Usuarios:**
- Título con el total y chips por rol con su contador.
- Búsqueda con ícono, estado, plan, distrito y fecha de alta en un solo control, y «Limpiar filtros».
- Orden por nombre o alta en el servidor y paginación.
- Tabla a 1366 px y tarjetas a 390 px.
- **Detalle con pestañas** (Datos, Actividad, Solicitudes u Ofertas según el rol, y Auditoría), navegables con las flechas, Inicio y Fin.
- **D-127:**
  - el teléfono se ve enmascarado («••• ••• 103»); «Mostrar» lo pide a `POST …/phone-reveal`, que responde `no-store` y lo audita;
  - sin dirección de referencia;
  - nunca `accessibility_prefs`.
- Se mantienen todas las acciones, con confirmación, motivo y auditoría.

**Verificación de técnicos:**
- **Bandeja:** pestañas Por revisar, Observados y Aprobados, con su contador, de la espera más larga a la más corta.
- **Ficha:**
  - requisitos, servicios y zonas;
  - documentos con «Ver»: la vista previa se pide con la sesión y se muestra con una URL `blob:` local, la imagen en `<img>` y el PDF en un marco;
  - no hay enlaces de descarga.
- **Servidor:** la vista previa responde en línea con `Content-Security-Policy: sandbox`, `nosniff` y `no-store`, y audita cada vista.
- **Decisiones:** aprobar u observar llevan una nota de 10 a 500 caracteres. En Aprobados se suspende y se reactiva con motivo.
- **Contadores:** al resolver, bajan el de la pestaña y el del menú.

**Desempeño de técnicos (D-126):**
- Los últimos 30 días, con aceptación, respuesta media, vencidas, cancelaciones (solo informativas, con nota) y completados.
- La señal «Desempeño bajo» va con color, ícono y texto, y dice su razón. Sin datos se ve «—».
- Filtro «Solo con desempeño bajo», orden en el servidor y «Ver perfil».

**Datos de la demo (DEF-92):**
- 3 técnicos por revisar, 2 observados con su nota y 6 aprobados.
- Técnicos con desempeño alto y bajo.
- Los PDF de verificación de la demo eran un archivo sin páginas y salían en blanco; ahora tienen una página con el rótulo y se reescriben también en bases ya sembradas.
- El PNG de demostración sale de `documento-demostracion.mjs`.

## Pruebas

| Suite | Resultado | Commits |
|---|---|---|
| Pest S07-TC-251 a 269 (266 a 268 en el grupo `sqlite`) | Rojo en `bd7c248`: 18 de 19. S07-TC-260 pasó en rojo por una razón equivocada (la ruta no existía y daba 404); en verde pasa por los controles reales. Verde en `b351ae6` | |
| Pest completa, en serie | 601 pruebas: 596 en verde y 5 rojas. S07-TC-113, 114 y 119 (UserAdministrationTest) y S04-TC-139 (DemoSeederTest) cambian a propósito por D-127 y por la demo de la A4, y las adapté con el motivo en el código. S05-TC-195 cuenta como fotos del portafolio las imágenes de `demo-media/`, y el PNG de demostración estaba ahí: lo moví a `demo-documents/` sin tocar la prueba. Después, sus 3 suites dieron 32 de 32 | `b351ae6` |
| Pest grupo `sqlite` | 12 de 12 | `b351ae6` |
| Vitest S07-TC-270 a 279 | Rojo en `03ab2b2` (no resuelve los componentes); verde en `2b23745` | |
| Vitest completa | 580 de 580 con `--maxWorkers=2`. Con todos los procesos hubo entre 12 y 25 vencimientos por tiempo, distintos en cada corrida, que pasan solos | `2b23745` |
| Vitest adaptadas | S07-TC-133, 136, 137, 138, 157 y S05-TC-271, con el motivo en el código | `2b23745` |
| Cypress S07-TC-280 a 282, y S02-TC-069, S02-TC-070 y S07-TC-164 adaptadas | Ver el e2e-cierre en el PR | `68abcf8` |
| Lint y build | Correctos | |

## Capturas (`68abcf8`, con los ajustes de estilo del commit siguiente)

Son 24 capturas de demo-admin, a 1366 y 390 px y en tema claro y oscuro: Usuarios, el detalle (Datos y Auditoría), la bandeja de Verificación, la ficha con la vista previa del documento y Desempeño.

**Mediciones (`…-capturas.json`):**
- sin desborde, centrado, sin texto partido en vertical, sin imágenes rotas y sin controles de menos de 44 px;
- contraste de los encabezados de las tablas: **5,05:1** en claro y **7,47:1** en oscuro.

**Vistas en las capturas y corregidas:**
- la búsqueda y el estado de Usuarios se cortaban a 1366 px;
- a 390 px, la señal de Desempeño se estiraba y la franja de alerta tapaba el rótulo.

**Repetida sola:** en la corrida completa, la ficha con la vista previa a 1366 px en tema claro no mostró la imagen en 30 s. Era el primer contexto, con el servidor de PHP en frío. Sola, la vista previa respondió 200 y se mostró; las otras 3 variantes salieron en la corrida completa. Queda anotado en el JSON.

**Scripts:** `capturas.mjs` y `documento-demostracion.mjs`. Usan el slot A y no se ejecutan a la vez que Pest ni Cypress.
