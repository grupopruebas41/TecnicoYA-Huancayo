# Avance · Pimentel · Panel del administrador, Fase A4 (Personas), adelanto del S7

## Datos de la tarea

- **Integrante:** Pimentel (integración y panel del administrador). Lo ejecuta Claude Code según D-72.
- **Sprint:** adelanto del Sprint 7 (D-73), con IDs S07-TC.
- **Módulo:** F-Administración.
- **HU/RF:** HU-S07-03 (clientes y bloqueos: Usuarios) y HU-S07-01 (dashboard y alertas: Verificación y Desempeño); RNF de seguridad, privacidad (Ley 29733), portabilidad (SQLite) y accesibilidad.
- **Fecha:** 2026-12-01 y 2026-12-02.
- **Rama:** `feature/pimentel/admin/a4-personas`, desde `main` con el #70 integrado.
- **Plan:** `docs/documentacion/sprints/PLAN-PANEL-ADMIN.md` (Fase A4).
- **Decisiones:** D-126 y D-127, nuevas y tomadas por Pimentel; se aplican también D-118 y D-119.

## Commits

- `38c7130`: D-126 y D-127.
- `bd7c248`: Pest en rojo (S07-TC-251 a 269).
- `b351ae6`: backend y demo (DEF-92).
- `03ab2b2`: Vitest en rojo (S07-TC-270 a 279).
- `2b23745`: frontend.
- `68abcf8`: Cypress S07-TC-280 a 282, más las adaptadas.
- El commit siguiente: lo visto en las capturas.
- Documentación: catálogo, contrato 1.11, DEF-92 y DEF-93, plan, evidencias, avance y relevo.

## Cambios

- **Backend:**
  - `GET /admin/users` con `plan`, `sort`, `dir` y `role_counts`;
  - teléfono enmascarado y sin dirección (D-127);
  - `POST /admin/users/{id}/phone-reveal`;
  - pestañas `activity`, `requests`, `offers` y `audit`;
  - `GET /admin/technicians?tab=` con `tab_counts`;
  - `GET …/documents/{document}/preview`;
  - nota de 10 a 500 caracteres;
  - `GET /admin/technicians/performance` (D-126);
  - demo de la Fase A4 (DemoPeople).
  - **Sin migraciones:** los índices de `audit_entries` por sujeto y por actor ya existían.
- **Frontend:** Usuarios (tabla o tarjetas, barra de filtros, detalle con pestañas), Verificación (bandeja, ficha y vista previa segura) y Desempeño de técnicos, que reemplaza la página «en preparación».
- **Pruebas adaptadas sin cambiar su ID** (explicado en el código):
  - Pest: S07-TC-113, 114 y 119; S04-TC-139.
  - Vitest: S07-TC-133, 136, 137, 138 y 157; S05-TC-271.
  - Cypress: S02-TC-069 y 070; S07-TC-164.

## Pruebas

- **IDs nuevos:**
  - Pest: S07-TC-251 a 269 (19; 3 en el grupo `sqlite`);
  - Vitest: S07-TC-270 a 279 (10);
  - Cypress: S07-TC-280 a 282 (3).
- **Resultados:** ver `docs/documentacion/evidencias/sprint-07/admin-a4/README.md` y el comentario del PR (CI y e2e-cierre).

## Pendientes

- **Base de desarrollo:** sin migraciones nuevas; con `TECNICOYA_DEMO_PASSWORD`, `php artisan db:seed --class=DemoSeeder`.
- **DEF-82:** sigue abierto; se corrige en la fase de cierre.
- **D-125:** después del cierre, revisar una versión de Cypress compatible con Chrome 158.
- **`VerificationAdmin.jsx` (pantalla del S2):** ya no se usa en el panel, solo en `Sprint02Portal` y sus pruebas; conserva la validación de 5 a 2000 caracteres del cliente. Se puede retirar en el cierre.
- **Siguiente:** Fase A5, desde S07-TC-283.

## Registro de uso de IA

- **Herramienta y modelo:** Claude Code (Claude Opus 5.5), 2026-12-01 y 2026-12-02.
- **Qué se aceptó:** endpoints, pantallas, demo, pruebas, capturas y documentación.
- **Qué se corrigió:**
  - en mis pruebas:
    - el reloj antes de las reglas v4 (sin umbrales);
    - la sesión que quedaba entre cuentas en S07-TC-265;
    - el cliente de la oferta en S07-TC-266;
    - el separador decimal de es-PE en S07-TC-278;
  - en el código:
    - el rótulo de cada acción pisaba la etiqueta del diálogo de motivo;
    - el PNG de demostración en `demo-media/` contaba como foto de portafolio;
    - la búsqueda y el estado cortados a 1366 px, y la señal de Desempeño a 390 px, vistos en las capturas;
  - en la documentación: los marcadores del catálogo (DEF-93).
- **Revisó:** [PENDIENTE]

## Revisión

- **Revisor:** [PENDIENTE]
- **Enlace a SonarQube:** solo en el cierre del sprint (regla 12b).
