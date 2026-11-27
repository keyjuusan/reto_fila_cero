# FC-05 · Portada y formulario de solicitud de turno

- **Estado:** backlog
- **Dependencias:** FC-02, FC-04
- **Cubre:** requisito 1 (interfaz de solicitud) y accesibilidad básica

## Objetivo

Dar al ciudadano un flujo de 3 pasos, legible en móvil y con mensajes de error claros, para pedir su turno.

## Criterios de aceptación

- [ ] **DADO** la portada `/`, **CUANDO** se abre, **ENTONCES** se ven 4 accesos grandes: Solicitar turno, Consultar mi turno, Panel operador, Pantalla pública.
- [ ] **DADO** `/solicitar`, **CUANDO** se elige un servicio, **ENTONCES** se muestran sus datos (prefijo y duración estimada).
- [ ] **DADO** el formulario completo, **CUANDO** se envía, **ENTONCES** se llama `POST /api/turnos`, se guardan `code` y `cedula` en `localStorage` y se navega a `/mi-turno?cedula=...`.
- [ ] **DADO** un `409` de turno duplicado, **CUANDO** se recibe, **ENTONCES** se muestra el código existente y un enlace a `/mi-turno?cedula=...` (no un error genérico).
- [ ] **DADO** un `400`, **CUANDO** se recibe, **ENTONCES** se muestra el campo inválido resaltado con mensaje en español.

## Implementación

- `app/page.tsx`: reemplazar el scaffold por la portada (tarjetas grandes, contraste alto, SIN imágenes de `next.svg`).
- `app/solicitar/page.tsx` (`'use client'` si usa hooks): estado local `paso: 1|2|3`, `servicioId`, `cedula`, `nombre`, `canal`.
- `components/ServicePicker.tsx`, `components/TicketForm.tsx`: botones de ≥44 px, `label` asociado, `aria-live` para errores.
- `app/layout.tsx`: título/descripción "Fila Cero", `lang="es"`, navegación simple.

## Notas técnicas

- Los servicios se leen de `GET /api/state` (FC-03) para no duplicar datos en el cliente.
- Usar `router.push` de `next/navigation` tras el alta.
- Tailwind 4 ya configurado vía `@tailwindcss/turbopack` en `next.config.ts`.

## Prueba manual

1. Abrir en móvil (DevTools): completar los 3 pasos con `V-12345678`.
2. Repetir el envío: ver el mensaje de duplicado con el código A-014.
3. Verificar `localStorage.filaCero = { code, cedula }`.

## Done

- [ ] Flujo completo sin recargas.
- [ ] Errores 400/409 con mensaje útil.
- [ ] Diseño legible en móvil y teclado.
