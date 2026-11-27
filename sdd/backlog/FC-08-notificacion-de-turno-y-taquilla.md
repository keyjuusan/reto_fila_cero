# FC-08 · Notificación de turno exacto y re-llamada

- **Estado:** backlog
- **Dependencias:** FC-04, FC-06, FC-07
- **Cubre:** requisito 3 (segunda alerta con taquilla) y requisito 4 (re-llamar)

## Objetivo

Avisar en el momento exacto del llamado indicando la taquilla, y permitir re-llamar sin cambiar el estado del turno.

## Criterios de aceptación

- [ ] **DADO** que el operador llama a `A-014` en `T1`, **CUANDO** se completa la mutación, **ENTONCES** el turno pasa a `en_atencion`, guarda `counterId: "T1"` y `calledAt`, y recibe una notificación `tu_turno` con texto "Su turno A-014 · Taquilla T1".
- [ ] **DADO** un turno en atención, **CUANDO** se re-llama, **ENTONCES** se añade una notificación `rellamada` y el estado permanece `en_atencion`.
- [ ] **DADO** el ciudadano en `/mi-turno`, **CUANDO** llega `tu_turno`, **ENTONCES** ve un banner destacado con el número de taquilla.
- [ ] **DADO** que el ciudadano se reconecta, **CUANDO** consulta su turno, **ENTONCES** ve la última notificación de turno/re-llamada.
- [ ] **DADO** `NOTIFY_WEBHOOK_URL`, **CUANDO** se dispara `tu_turno` o `rellamada`, **ENTONCES** se hace un POST opcional con el mensaje (fallo silencioso).

## Implementación

- `lib/notifications.ts`: añadir `notificarTurno(state, code, taquilla)` y `notificarRellamada(state, code)`.
- `app/api/turnos/[code]/relamar/route.ts` se implementa en FC-09; aquí solo se define la función de notificación reutilizable.
- `components/AlertBanner.tsx`: variante `turno` con taquilla en grande; para `rellamada`, texto "Le están llamando de nuevo".
- Historial de notificaciones en `TicketCard.tsx` (últimas 3, con hora).

## Notas técnicas

- La notificación `tu_turno` se genera en la misma mutación del llamado para que el SSE y la UI lleguen juntos.
- No usar `window.Notification` como único canal: la web en tiempo real es obligatoria; la API del navegador sería un extra opcional.

## Prueba manual

1. Llamar un turno desde el panel y verificar banner con taquilla.
2. Pulsar "Re-llamar": debe aparecer el segundo aviso sin cambiar el estado.
3. Recargar `/mi-turno`: avisos visibles en el historial.

## Done

- [ ] `tu_turno` incluye taquilla y hora.
- [ ] `rellamada` no altera el estado.
- [ ] Webhook opcional no bloquea la mutación.
