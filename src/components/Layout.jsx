import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { ScrollTrigger } from '../lib/gsap'
import Preloader from './Preloader'
import Navbar from './Navbar'
import Footer from './Footer'
import { useLenis } from '../hooks/useLenis'

export default function Layout() {
  const { lenis } = useLenis()
  const { pathname } = useLocation()
  const [introDone, setIntroDone] = useState(false)

  useEffect(() => {
    window.history.scrollRestoration = 'manual'
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  useEffect(() => {
    if (!introDone) return
    lenis?.scrollTo(0, { immediate: true, force: true })
    const id = setTimeout(() => {
      ScrollTrigger.refresh()
      lenis?.resize()
    }, 400)
    return () => clearTimeout(id)
  }, [introDone, lenis])

  // Route changed after the intro already played: reset scroll and let
  // Lenis/ScrollTrigger re-measure the new page's content.
  useEffect(() => {
    if (!introDone) return
    lenis?.scrollTo(0, { immediate: true, force: true })
    const id = setTimeout(() => {
      lenis?.resize()
      ScrollTrigger.refresh()
    }, 100)
    return () => clearTimeout(id)
  }, [pathname, introDone, lenis])

  return (
    <div className="relative">
      {!introDone && <Preloader onComplete={() => setIntroDone(true)} />}
      <Navbar />
      <main>
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}