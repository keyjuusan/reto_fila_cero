# FC-05 · Portada y formulario de solicitud de turno

- **Estado:** activas
- **Dependencias:** FC-02, FC-04
- **Cubre:** requisito 1 (interfaz de solicitud) y accesibilidad básica

## Objetivo

Dar al ciudadano un flujo de 3 pasos, legible en móvil y con mensajes de error claros, para pedir su turno.

## Criterios de aceptación

- [x] **DADO** la portada `/`, **CUANDO** se abre, **ENTONCES** se ven 4 accesos grandes: Solicitar turno, Consultar mi turno, Panel operador, Pantalla pública.
- [x] **DADO** `/solicitar`, **CUANDO** se elige un servicio, **ENTONCES** se muestran sus datos (prefijo y duración estimada).
- [x] **DADO** el formulario completo, **CUANDO** se envía, **ENTONCES** se llama `POST /api/turnos`, se guardan `code` y `cedula` en `localStorage` y se navega a `/mi-turno?cedula=...`.
- [x] **DADO** un `409` de turno duplicado, **CUANDO** se recibe, **ENTONCES** se muestra el código existente y un enlace a `/mi-turno?cedula=...` (no un error genérico).
- [x] **DADO** un `400`, **CUANDO** se recibe, **ENTONCES** se muestra el campo inválido resaltado con mensaje en español.

## Implementación

- [x] `app/page.tsx`: reemplazar el scaffold por la portada (tarjetas grandes, contraste alto, SIN imágenes de `next.svg`).
- [x] `app/solicitar/page.tsx` (`'use client'` si usa hooks): estado local `paso: 1|2|3`, `servicioId`, `cedula`, `nombre`, `canal`.
- [x] `components/ServicePicker.tsx`, `components/TicketForm.tsx`: botones de ≥44 px, `label` asociado, `aria-live` para errores.
- [x] `app/layout.tsx`: título/descripción "Fila Cero", `lang="es"`, navegación simple.

## Notas técnicas

- Los servicios se leen de `GET /api/state` (FC-03) para no duplicar datos en el cliente.
- Usar `router.push` de `next/navigation` tras el alta.
- Tailwind 4 ya configurado vía `@tailwindcss/turbopack` en `next.config.ts`.
- La validación del paso 2 reutiliza `validarCreacionTurno()` para no duplicar reglas; los errores `400` de la API se mapean al campo por el texto en español y se resaltan con `aria-invalid` + `aria-live`.
- En `409` se usa `turnoExistente` de la API: se muestra su `code`, se guarda en `localStorage` y se ofrece el enlace a `/mi-turno`.
- `Route` de `next` se usa con un cast controlado para los enlaces a rutas aún no implementadas (`/mi-turno`, `/operador`, `/pantalla`), que llegan con FC-06, FC-10 y FC-11. Esas rutas devuelven `404` hasta entonces; FC-05 solo navega hacia ellas.

## Prueba manual

1. Abrir en móvil (DevTools): completar los 3 pasos con `V-12345678`.
2. Repetir el envío: ver el mensaje de duplicado con el código A-014.
3. Verificar `localStorage.filaCero = { code, cedula }`.

## Done

- [x] Flujo completo sin recargas.
- [x] Errores 400/409 con mensaje útil.
- [x] Diseño legible en móvil y teclado.

## Verificación

- `bunx tsc --noEmit` y `bun run lint`: sin errores.
- Prueba end-to-end en Chromium Headless (CDP) sobre servidor aislado: portada con 4 accesos, servicios desde `/api/state`, detalle de prefijo/duración, `400` con cédula resaltada, alta `201`, `localStorage.filaCero = {"code":"A-014","cedula":"V-12345678"}`, navegación a `/mi-turno?cedula=V-12345678` y duplicado `409` con `A-014` y enlace de consulta.
- Emulación móvil 375 × 812: sin desbordamiento horizontal, botones/enlaces ≥44 px (salvo el enlace de salto, oculto hasta recibir foco) y todos los `input` con `label` asociado.
