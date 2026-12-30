const STORAGE_KEY = 'jm-theme'
type Theme = 'light' | 'dark'

export const getTheme = () => {
  if (typeof window === 'undefined') return 'dark'
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

export const applyTheme = (theme: Theme) => {
  const dark = theme !== 'light'
  const root = document.documentElement
  root.classList.toggle('dark', dark)
  root.style.colorScheme = dark ? 'dark' : 'light'
  root.style.backgroundColor = ''
  const color = dark ? '#0a0a0a' : '#ffffff'
  document
    .querySelector('meta[name="theme-color"]:not([media])')
    ?.setAttribute('content', color)
  document
    .querySelector('meta[name="color-scheme"]')
    ?.setAttribute('content', dark ? 'dark' : 'light')
}

export const setTheme = (theme: Theme | string): Theme => {
  const next: Theme = theme === 'light' ? 'light' : 'dark'
  try {
    window.localStorage.setItem(STORAGE_KEY, next)
  } catch {
    // The choice still applies for this visit.
  }
  applyTheme(next)
  return next
}
