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
