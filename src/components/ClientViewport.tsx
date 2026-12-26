import { useEffect } from 'react'
import { limitNumberInputDecimals } from '@/utils/commonFunctions'

const measureCssHeight = (heightValue: string): number => {
  const probe = document.createElement('div')
  probe.setAttribute('aria-hidden', 'true')
  probe.style.cssText = `position:fixed;top:0;left:0;width:0;height:${heightValue};visibility:hidden;pointer-events:none`
  document.documentElement.appendChild(probe)
  const height = probe.getBoundingClientRect().height
  probe.remove()
  return height || 0
}

const measureViewportPx = () =>
  Math.round(
    measureCssHeight('100dvh') ||
      window.visualViewport?.height ||
      window.innerHeight
  )

export default function ClientViewport() {
  useEffect(() => {
    const setHeight = () => {
      document.documentElement.style.setProperty(
        '--app-vh',
        `${measureViewportPx() * 0.01}px`
      )
    }

    let frame = 0
    const schedule = () => {
      if (frame) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        setHeight()
      })
    }

    const standalone = window.matchMedia(
      '(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)'
    )
    const onInput = (event: Event) => {
      if (event.target instanceof HTMLInputElement) {
        limitNumberInputDecimals(event.target)
      }
    }

    setHeight()
    window.addEventListener('resize', schedule)
    window.addEventListener('orientationchange', schedule)
    window.visualViewport?.addEventListener('resize', schedule)
    window.visualViewport?.addEventListener('scroll', schedule)
    standalone.addEventListener?.('change', schedule)
    document.addEventListener('input', onInput, true)

    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('orientationchange', schedule)
      window.visualViewport?.removeEventListener('resize', schedule)
      window.visualViewport?.removeEventListener('scroll', schedule)
      standalone.removeEventListener?.('change', schedule)
      document.removeEventListener('input', onInput, true)
    }
  }, [])

  return null
}
