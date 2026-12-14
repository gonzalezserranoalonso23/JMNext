# JM-Control

Aplicación unificada de JM-Control con Next.js, TypeScript y Pages Router. El frontend y el backend se despliegan juntos; la API conserva las rutas existentes bajo `/api` y está separada por dominio en `pages/api/*/[[...route]].ts`.

## Desarrollo

1. Copia `.env.example` a `.env.local` y completa `MONGODB_URI` y `SECURITY_JM`.
2. Instala dependencias con `pnpm install`.
3. Inicia la aplicación con `pnpm dev`.

La aplicación queda disponible en `http://localhost:3000`. La API de comprobación es `GET /api/health`.

## Producción

```bash
pnpm build
pnpm start
```

No se requiere un servicio separado para el backend: Next ejecuta el handler serverless de `pages/api` y reutiliza los modelos, controladores y middleware de `src/api`.

Para los recordatorios y cierres automáticos de asistencia, configura un
scheduler externo que invoque `GET /api/cron/shift-reminders` cada minuto con
el encabezado `Authorization: Bearer <CRON_SECRET>`. Define `CRON_SECRET` en
las variables de entorno de producción de Vercel y en el encabezado del
scheduler. Las funciones serverless no mantienen temporizadores en segundo
plano entre peticiones. El plan Hobby de Vercel solo permite cron nativo diario,
por lo que se requiere un scheduler externo para conservar la precisión por
minuto de estos avisos.

### Cambio del modelo de caja

El modelo nuevo guarda `openAt`, `closeAt`, denominaciones y cantidades de
apertura/cierre, `OpenAmount` y `ClosedAmount` calculados desde los conteos,
`YompRegisterOpened` y `YompRegisterClosed` capturados por separado, `isOpen` y
los usuarios que abrieron y cerraron. Los valores Yomp pueden ser iguales o
diferentes a los importes contados. La aplicación conserva una sola caja
abierta globalmente.
“Legacy” se refiere a los registros guardados con el modelo anterior. No se
eliminan al desplegar.

Si quieres retirar el historial anterior, haz primero un respaldo y ejecuta
manualmente este comando, con `MONGODB_URI` de la base correcta en `.env.local`:

```bash
CONFIRM_LEGACY_CASH_DELETE=DELETE_LEGACY_CASH_REGISTERS pnpm cash:clear-legacy
```

El script solo borra documentos del esquema anterior que tengan `status: open`
o `status: closed`; no se ejecuta durante el build ni al iniciar la aplicación.
