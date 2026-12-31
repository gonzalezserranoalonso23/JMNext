import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'

interface ManifestIcon {
  src: string
}

interface ManifestShortcut {
  icons?: ManifestIcon[]
}

interface WebManifest {
  description: string
  categories: string[]
  display: string
  display_override: string[]
  icons: ManifestIcon[]
  shortcuts: ManifestShortcut[]
}

const html =
  readFileSync('pages/_document.tsx', 'utf8') +
  readFileSync('pages/_app.tsx', 'utf8')
const manifest = JSON.parse(
  readFileSync('public/manifest.webmanifest', 'utf8')
) as WebManifest

describe('metadatos', () => {
  it('describe la app como herramienta de control de inventario', () => {
    expect(html).toMatch(/control de inventario/i)
    expect(html).toMatch(/name="description"/)
    expect(manifest.description).toMatch(/inventario/i)
    expect(manifest.categories).toContain('business')
  })

  it('no sugiere juegos ni pasatiempos', () => {
    expect(html + JSON.stringify(manifest)).not.toMatch(
      /\b(juego|game|hobby|casino|apuesta)\b/i
    )
  })

  it('es responsive y no se indexa', () => {
    expect(html).toMatch(/width=device-width/)
    expect(html).toMatch(/viewport-fit=cover/)
    expect(html).toMatch(/noindex/)
  })

  it('los iconos del manifiesto existen', () => {
    expect(manifest.display).toBe('standalone')
    expect(manifest.display_override[0]).toBe('standalone')
    const sources = [
      ...manifest.icons.map((icon) => icon.src),
      ...manifest.shortcuts.flatMap((shortcut) =>
        (shortcut.icons || []).map((icon) => icon.src)
      )
    ]
    for (const src of sources) {
      const path = new URL(src, 'https://jm-panel.local').pathname
      expect(existsSync(`public${path}`), src).toBe(true)
      if (path.endsWith('.png')) expect(src).toMatch(/\?v=\d+$/)
    }
    expect(existsSync('public/apple-touch-icon.png')).toBe(true)
  })
})
