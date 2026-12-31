# Cierre de auditoría y remediación

## Diagnóstico

**Veredicto:** Los contratos, los estados de error y el Home quedaron más honestos y verificables; falta cerrar accesibilidad avanzada y rendimiento medido.

**Stack:** Next.js 16 Pages Router, React 19, TypeScript 5.9, Tailwind CSS 4 y TanStack Query. Aplicación web responsive/PWA.

**Revisado:** Correcciones técnicas de la auditoría anterior y Home en `localhost:5050`; tareas: consultar el estado operativo y cambiar el rango de ventas. Se inspeccionó Home en 375, 768, 1280 y 1920 px; se probó el selector de 7 a 30 días y de regreso.

**Score:** 21/24 Outpatient · Task path 4 · Truth 4 · Native fit ~3 · States ~3 · Access ~3 · Specificity 4

**Performance:** No perfilado.

## Correcciones verificadas

- La precarga SSR de Home coincide con la query y endpoint del dashboard; se eliminó la solicitud redundante y la ruta inválida del gráfico.
- Caja y perfiles muestran error recuperable sin inventar saldo cero ni quedar cargando indefinidamente.
- Las solicitudes, DTOs, respuestas nativas y eventos de chat tienen contratos explícitos; se quitaron los casts `as any` de TypeScript.
- Se agregó `typecheck:tests` bajo `strict` y se tiparon los mocks/fixtures que fallaban.
- Se mantuvieron las rutas y controles existentes; el gráfico de proyección conserva puntos con leyenda que explica su significado.

## Verificación

- `npx tsc --noEmit`: pasa.
- `npm run typecheck:tests`: pasa.
- `npm test`: 43 archivos, 181 pruebas pasan.
- `npm run lint`: pasa.
- `npm run build`: pasa.
- Búsqueda de `any` en archivos `.ts/.tsx`: sin coincidencias.
- Detector: 9 archivos visuales revisados; los dos hits restantes son puntos de la proyección explicados por su leyenda.
- `record.js --check`: 3/3 links, 36/36 handlers, 12/12 IDs y 9/9 archivos conservados.
- Home respondió en `localhost:5050`; no se detectó overflow horizontal en los cuatro anchos probados. Se comprobó el cambio de rango y se restauró el tema oscuro después de revisar claro/oscuro.

## No comprobado

- Zoom real al 200%, tamaño de texto máximo, lector de pantalla, recorrido completo por teclado y contraste exhaustivo.
- Rendimiento en producción (LCP, INP, CLS, tareas largas o peso por ruta).
- El HMR falla al abrir la app con `127.0.0.1:5050`, pero el handshake funciona con el host canónico `localhost:5050`; usar `http://localhost:5050/home`.
- No existe `.unslop-anything/chart.md`; la identidad se infirió del producto y las visitas anteriores.
