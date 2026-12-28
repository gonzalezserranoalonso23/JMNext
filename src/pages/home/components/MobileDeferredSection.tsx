import { ReactNode, useEffect, useRef, useState } from 'react'

type MobileDeferredSectionProps = {
  children: ReactNode
  className?: string
}

const MobileDeferredSection = ({
  children,
  className = 'min-h-48'
}: MobileDeferredSectionProps) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [isMobile, setIsMobile] = useState(false)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 767px)')
    const updateViewport = () => setIsMobile(mediaQuery.matches)

    updateViewport()
    mediaQuery.addEventListener('change', updateViewport)

    return () => mediaQuery.removeEventListener('change', updateViewport)
  }, [])

  useEffect(() => {
    if (!isMobile) {
      setIsVisible(true)
      return
    }

    const element = containerRef.current
    if (!element || !('IntersectionObserver' in window)) {
      setIsVisible(true)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '240px 0px' }
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [isMobile])

  return (
    <div ref={containerRef} className={className}>
      {isVisible ? children : null}
    </div>
  )
}

export default MobileDeferredSection
