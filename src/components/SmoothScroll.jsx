import Lenis from 'lenis'
import { useEffect, useRef, useState } from 'react'
import { LenisContext } from '../hooks/useLenis'
import { gsap, ScrollTrigger } from '../lib/gsap'

/**
 * Lenis + ScrollTrigger have to agree on who owns the scroll position.
 * The contract is:
 *   1. Lenis is driven by GSAP's ticker (never its own requestAnimationFrame),
 *      so tweens and scroll updates happen in the same frame -> no jitter.
 *   2. ScrollTrigger.update() runs on every Lenis frame, otherwise triggers
 *      lag one frame behind the smoothed position.
 *   3. gsap.ticker.lagSmoothing(0) stops GSAP from "catching up" after a stall,
 *      which would otherwise make scrubbed timelines jump.
 */
export default function SmoothScroll({ children }) {
  const [lenis, setLenis] = useState(null)
  const lenisRef = useRef(null)

  useEffect(() => {
    const html = document.documentElement
    const body = document.body

    html.classList.add('lenis', 'lenis-smooth')
    body.classList.add('lenis', 'lenis-smooth')

    const instance = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // expo.out
      smoothWheel: true,
      syncTouch: false,
    })
    lenisRef.current = instance
    setLenis(instance)

    instance.on('scroll', ScrollTrigger.update)

    const tick = (time) => instance.raf(time * 1000) // GSAP ticker is in seconds
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(tick)
      instance.destroy()
      html.classList.remove('lenis', 'lenis-smooth')
      body.classList.remove('lenis', 'lenis-smooth')
      lenisRef.current = null
      setLenis(null)
    }
  }, [])

  const scrollTo = (target, options) =>
    lenisRef.current?.scrollTo(target, { duration: 1.6, ...options })

  return (
    <LenisContext.Provider value={{ lenis, scrollTo }}>
      {children}
    </LenisContext.Provider>
  )
}
