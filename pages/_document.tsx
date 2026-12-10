import { Head, Html, Main, NextScript } from 'next/document'

export default function Document() {
  return (
    <Html lang="es-MX">
      <Head>
        <meta
          name="description"
          content="Panel administrativo de control de inventario para tienda de abarrotes"
        />
        <meta name="robots" content="noindex, nofollow" />
        <meta name="theme-color" content="#0a0a0a" />
        <meta name="color-scheme" content="dark light" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <link rel="preload" href="/logo.svg" as="image" type="image/svg+xml" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="icon" href="/favicon.svg" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <style>{`
          #startup-splash {
            position: fixed;
            inset: 0;
            z-index: 2147483647;
            display: grid;
            place-items: center;
            background: #080808;
            color: #f4f4f4;
            opacity: 1;
            visibility: visible;
            transition: opacity 280ms ease, visibility 280ms ease;
            animation: startup-splash-failsafe 0s 8s forwards;
          }

          @keyframes startup-splash-failsafe {
            to {
              opacity: 0;
              visibility: hidden;
              pointer-events: none;
            }
          }

          #startup-splash.startup-splash--hidden {
            opacity: 0;
            visibility: hidden;
            pointer-events: none;
          }

          .startup-splash__content {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 1.25rem;
          }

          .startup-splash__logo {
            width: 6rem;
            height: 6rem;
            border-radius: 1rem;
            box-shadow: 0 8px 28px rgb(228 49 58 / 0.28);
            animation: startup-splash-pulse 1.6s ease-in-out infinite;
          }

          .startup-splash__label {
            margin: 0;
            color: #b3b3b3;
            font: 500 0.875rem/1.25 ui-sans-serif, system-ui, sans-serif;
            letter-spacing: 0.04em;
          }

          .startup-splash__loader {
            width: 2rem;
            height: 2rem;
            border: 2px solid rgb(228 49 58 / 0.28);
            border-top-color: #e4313a;
            border-radius: 9999px;
            animation: startup-splash-spin 800ms linear infinite;
          }

          @keyframes startup-splash-pulse {
            0%, 100% { transform: scale(1); }
            50% { transform: scale(1.045); }
          }

          @keyframes startup-splash-spin {
            to { transform: rotate(360deg); }
          }

          @media (prefers-reduced-motion: reduce) {
            #startup-splash { transition: none; }
            .startup-splash__logo,
            .startup-splash__loader { animation: none; }
          }
        `}</style>
      </Head>
      <body>
        <div id="startup-splash" role="status" aria-label="Cargando JM Control">
          <div className="startup-splash__content">
            <img className="startup-splash__logo" src="/logo.svg" alt="JM Control" />
            <div className="startup-splash__loader" aria-hidden="true" />
            <p className="startup-splash__label">Cargando JM Control…</p>
          </div>
        </div>
        <Main />
        <NextScript />
      </body>
    </Html>
  )
}
