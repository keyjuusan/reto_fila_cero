# FC-11 · Pantalla pública de sala de espera

- **Estado:** activa (implementada)
- **Dependencias:** FC-03, FC-04, FC-09
- **Cubre:** requisito 2 (pantalla pública recomendada)

## Objetivo

Mostrar en una pantalla compartida los últimos turnos llamados, su taquilla y el estado general de la cola.

## Criterios de aceptación

- [x] **DADO** `/pantalla`, **CUANDO** se abre en modo pantalla completa, **ENTONCES** se ven los últimos 6 turnos llamados con código, servicio y taquilla.
- [x] **DADO** una taquilla atendiendo, **CUANDO** cambia el estado, **ENTONCES** la fila se actualiza en tiempo real vía SSE.
- [x] **DADO** un turno `atendido` o `ausente`, **CUANDO** se cierra, **ENTONCES** se muestra el estado final con color distinto.
- [x] **DADO** el reloj de la cabecera, **CUANDO** pasa un minuto, **ENTONCES** se actualiza la hora local.
- [x] **DADO** una conexión caída, **CUANDO** se usa polling, **ENTONCES** se muestra el indicador de estado sin dejar la pantalla en blanco.

## Implementación

- `app/pantalla/page.tsx`: usa `useQueueSnapshot()` sin filtro de servicio.
- `components/PublicBoard.tsx`: tabla grande con columnas Turno | Servicio | Taquilla | Estado; estilos de alto contraste.
- Cabecera con "Fila Cero · Sala de espera" y hora (`new Date()` vía cliente).
- Botón de pantalla completa mediante Fullscreen API, con estado sincronizado con `fullscreenchange`.
- `ConnectionBadge` comparte los tres estados del hook (en vivo, reconectando y polling) y la tabla muestra mensajes de carga/vacío para nunca dejar la pantalla en blanco.

## Notas técnicas

- No mostrar cédulas ni nombres en la pantalla pública (solo código, servicio y taquilla).
- Fuente grande (>= 24 px en códigos), fondo oscuro o claro de alto contraste.
- La lista de "últimos llamados" se deriva de `calledAt` descendente: se consume directamente `snapshot.ultimosLlamados` de FC-03.
- `proximo`, `en_atencion`, `atendido` y `ausente` usan colores distintos; los estados finales son verde y rojo respectivamente.
- El reloj se inicializa en `useEffect` para evitar diferencias de hidratación y se actualiza cada 15 s.
- El estado de taquillas se deriva de `enCursoPorTaquilla`; sólo se muestra el código del turno en atención, nunca su cédula.

## Prueba manual

1. Abrir `/pantalla` en una segunda ventana y pulsar "Pantalla completa".
2. Llamar turnos desde `/operador` y verificar actualización inmediata por SSE, incluido el cambio a `atendido`/`ausente`.
3. Verificar que no se muestran datos personales y que el reloj cambia al pasar un minuto.
4. Detener SSE (por ejemplo, bloqueando `/api/stream`) y comprobar el indicador de polling sin pantalla en blanco.

## Done

- [x] Últimos 6 llamados con taquilla.
- [x] Actualización en vivo y reloj.
- [x] Sin PII en pantalla pública.
- [x] `bunx tsc --noEmit` y `bun run lint` en verde.
