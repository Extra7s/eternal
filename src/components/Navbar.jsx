import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAudio } from '../contexts/AudioContext'
import { useLenis } from '../hooks/useLenis'
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsap'
import AnimatedText from './AnimatedText'

const LEFT_LINKS = ['New Edition', "Men's", "Women's"]
const RIGHT_LINKS = ['Our Universe', 'Time', 'Accessories']

export default function Navbar() {
  const root = useRef(null)
  const [open, setOpen] = useState(false)
  const [visible, setVisible] = useState(true)
  const { muted, toggle } = useAudio()
  const { pathname } = useLocation()
  const { lenis } = useLenis()

  useEffect(() => {
    let lastScrollY = window.scrollY
    let ticking = false

    const updateNavbar = () => {
      const currentScrollY = window.scrollY
      const shouldShow = currentScrollY < 80 || currentScrollY < lastScrollY

      if (shouldShow !== visible) {
        setVisible(shouldShow)
      }

      lastScrollY = currentScrollY
      ticking = false
    }

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateNavbar)
        ticking = true
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [visible])

  useGSAP(
    () => {
      gsap.from(root.current, { yPercent: -100, duration: 1, ease: 'power3.out', delay: 0.2 })

      ScrollTrigger.create({
        start: 'top top-=80',
        end: 'max',
        toggleClass: { targets: root.current, className: 'nav-scrolled' },
      })
    },
    { scope: root },
  )

  useEffect(() => {
    if (!root.current) return

    gsap.to(root.current, {
      yPercent: visible ? 0 : -100,
      duration: 0.35,
      ease: 'power3.out',
      overwrite: true,
    })
  }, [visible])

  const linkClass =
    'text-[3.2vw] md:text-[1.6vw] xl:text-[0.72vw] font-medium tracking-[0.22em] text-white'

  const hrefFor = (label) => {
    if (label === 'New Edition') return '#text-divider'
    return '#priorities'
  }

  const goHome = (event) => {
    if (pathname === '/') {
      event.preventDefault()
      lenis?.scrollTo(0, { immediate: true, force: true })
    }
  }

  return (
    <nav
      ref={root}
      className="fixed top-0 left-0 z-210 w-full px-4 py-3 transition-colors duration-500 md:px-8 lg:px-16 xl:px-24 [&.nav-scrolled]:bg-black/70 [&.nav-scrolled]:backdrop-blur-md"
    >
      <div className="flex w-full items-center justify-between">
        <div className="hidden flex-1 items-center justify-end gap-10 xl:flex">
          {LEFT_LINKS.map((label) =>
            label === "Men's" ? (
              <Link key={label} to="/men-product" className="py-1">
                <AnimatedText className={linkClass}>{label}</AnimatedText>
              </Link>
            ) : (
              <a key={label} href={hrefFor(label)} className="py-1">
                <AnimatedText className={linkClass}>{label}</AnimatedText>
              </a>
            ),
          )}
        </div>

        <Link to="/" onClick={goHome} className="shrink-0 px-6 xl:px-12">
          <img
            src="/logo/eternal-white.svg"
            alt="Eternal"
            className="h-auto w-[38vw] md:w-[22vw] xl:w-[9vw]"
          />
        </Link>

        <div className="hidden flex-1 items-center justify-start gap-10 xl:flex">
          {RIGHT_LINKS.map((label) => (
            <a key={label} href="#priorities" className="py-1">
              <AnimatedText className={linkClass}>{label}</AnimatedText>
            </a>
          ))}

          <button
            type="button"
            onClick={toggle}
            aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
            className="ml-2 flex h-10 w-10 items-center justify-center  backdrop-blur-sm transition "
          >
            <img
              src={muted ? '/icons/mute.png' : '/icons/volume.png'}
              alt={muted ? 'Unmute' : 'Mute'}
              className="h-5 w-5 object-contain opacity-90 brightness-0 invert transition-opacity "
            />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
          aria-expanded={open}
          className="flex size-10 flex-col items-center justify-center gap-1.5 xl:hidden"
        >
          <span
            className={`block h-px w-6 bg-white transition-transform duration-300 ${
              open ? 'translate-y-[3.5px] rotate-45' : ''
            }`}
          />
          <span
            className={`block h-px w-6 bg-white transition-transform duration-300 ${
              open ? '-translate-y-[3.5px] -rotate-45' : ''
            }`}
          />
        </button>
      </div>

      <div
        className={`grid overflow-hidden transition-[grid-template-rows] duration-500 xl:hidden ${
          open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
        }`}
      >
        <ul className="flex min-h-0 flex-col gap-5 pt-8 pb-4">
          {[...LEFT_LINKS, ...RIGHT_LINKS].map((label) =>
            label === "Men's" ? (
              <li key={label}>
                <Link to="/men-product" onClick={() => setOpen(false)}>
                  <AnimatedText className="text-[4.5vw] tracking-[0.22em] text-white md:text-[2.4vw]">
                    {label}
                  </AnimatedText>
                </Link>
              </li>
            ) : (
              <li key={label}>
                <a href={hrefFor(label)} onClick={() => setOpen(false)}>
                  <AnimatedText className="text-[4.5vw] tracking-[0.22em] text-white md:text-[2.4vw]">
                    {label}
                  </AnimatedText>
                </a>
              </li>
            ),
          )}
          <li>
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                toggle()
              }}
              className="flex items-center gap-3 px-3 py-2 text-[4.5vw] tracking-[0.22em] text-white md:text-[2.4vw]"
            >
              <img
                src={muted ? '/icons/mute.png' : '/icons/volume.png'}
                alt={muted ? 'Unmute' : 'Mute'}
                className="h-5 w-5 object-contain brightness-0 invert"
              />
              {muted ? 'Sound on' : 'Sound off'}
            </button>
          </li>
        </ul>
      </div>
    </nav>
  )
}