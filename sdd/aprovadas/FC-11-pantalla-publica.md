# FC-11 · Pantalla pública de sala de espera

- **Estado:** aprobada
- **Dependencias:** FC-03, FC-04, FC-09
- **Cubre:** requisito 2 (pantalla pública recomendada)

## Objetivo

Mostrar en una pantalla compartida los últimos turnos llamados, su taquilla y el estado general de la cola.

## Criterios de aceptación

- [ ] **DADO** `/pantalla`, **CUANDO** se abre en modo pantalla completa, **ENTONCES** se ven los últimos 6 turnos llamados con código, servicio y taquilla.
- [ ] **DADO** una taquilla atendiendo, **CUANDO** cambia el estado, **ENTONCES** la fila se actualiza en tiempo real vía SSE.
- [ ] **DADO** un turno `atendido` o `ausente`, **CUANDO** se cierra, **ENTONCES** se muestra el estado final con color distinto.
- [ ] **DADO** el reloj de la cabecera, **CUANDO** pasa un minuto, **ENTONCES** se actualiza la hora local.
- [ ] **DADO** una conexión caída, **CUANDO** se usa polling, **ENTONCES** se muestra el indicador de estado sin dejar la pantalla en blanco.

## Implementación

- `app/pantalla/page.tsx`: usa `useQueueSnapshot()` sin filtro de servicio.
- `components/PublicBoard.tsx`: tabla grande con columnas Turno | Servicio | Taquilla | Estado; estilos de alto contraste.
- Cabecera con "Fila Cero · Sala de espera" y hora (`new Date()` vía cliente).

## Notas técnicas

- No mostrar cédulas ni nombres en la pantalla pública (solo código, servicio y taquilla).
- Fuente grande (>= 24 px en códigos), fondo oscuro o claro de alto contraste.
- La lista de "últimos llamados" se deriva de `calledAt` descendente.

## Prueba manual

1. Abrir `/pantalla` en una segunda ventana.
2. Llamar turnos desde `/operador` y verificar actualización inmediata.
3. Verificar que no se muestran datos personales.

## Done

- [ ] Últimos 6 llamados con taquilla.
- [ ] Actualización en vivo y reloj.
- [ ] Sin PII en pantalla pública.
