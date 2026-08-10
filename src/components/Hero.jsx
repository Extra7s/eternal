import { useRef } from 'react'
import { gsap, useGSAP } from '../lib/gsap'
import { useLenis } from '../hooks/useLenis'
import Button from './Button'

export default function Hero() {
  const root = useRef(null)
  const { scrollTo } = useLenis()

  useGSAP(
    () => {
      // A plain (non-scroll) entrance timeline. Everything is a `from` tween so
      // the markup stays in its final state -- if JS fails the page still reads.
      gsap
        .timeline({ defaults: { ease: 'power3.out' }, delay: 0.25 })
        .from('.hero-icon', { scale: 0.6, opacity: 0, duration: 1 })
        .from('.hero-line', { yPercent: 120, opacity: 0, duration: 1, stagger: 0.12 }, '-=0.6')
        .from('.hero-rule', { scaleX: 0, transformOrigin: 'left center', duration: 0.9 }, '-=0.7')
        .from('.hero-sub', { y: 24, opacity: 0, duration: 0.8 }, '-=0.6')
        .from('.hero-cta', { y: 20, opacity: 0, duration: 0.7 }, '-=0.5')
        .from('.hero-media', { opacity: 0, scale: 1.08, duration: 1.4 }, 0)
    },
    { scope: root },
  )

  return (
    <section id="top" ref={root} className="h-svh">
      <div className="flex h-full w-full flex-col-reverse items-center justify-center lg:flex-row">
        <div className="flex h-1/2 w-full flex-col items-center justify-center gap-4 bg-black lg:h-full lg:w-1/2 lg:gap-8 lg:pl-[10vw]">
          <img
            src="/logo/icon-gold.png"
            alt=""
            className="hero-icon size-[10vw] md:size-[8vw] lg:size-[6vw]"
          />

          <div className="mx-auto flex flex-col items-center gap-4 text-center lg:w-[80%]">
            {/* Each line lives in its own overflow-hidden box so the text can
                slide in from *below its own baseline* -- a "mask reveal". */}
            <h1 className="font-display text-[7.5vw] leading-tight tracking-wider text-white uppercase md:text-[6vw] lg:text-[3.25vw]">
              <span className="block overflow-hidden">
                <span className="hero-line block">Welcome to the</span>
              </span>
              <span className="block overflow-hidden">
                <span className="hero-line block whitespace-nowrap">World of Eternal.</span>
              </span>
            </h1>
            <div className="hero-rule h-0.5 w-full bg-zinc-800" />
            <p className="hero-sub text-[4vw] leading-[1.6] tracking-[0.2rem] text-white/70 md:text-[2.5vw] lg:text-[1.25vw]">
              Time, Perfected Forever.
            </p>
          </div>

          <div className="hero-cta mt-4">
            <Button
              label="Discover Eternal"
              onClick={(event) => {
                event.preventDefault()
                scrollTo('#text-divider')
              }}
            />
          </div>
        </div>

        <div className="hero-media h-1/2 w-full lg:h-full lg:w-1/2">
          <video
            src="/videos/hero.mp4"
            poster="/images/watch-frame-seq/1.webp"
            autoPlay
            muted
            loop
            playsInline
            className="pointer-events-none h-full w-full object-cover"
          />
        </div>
      </div>
    </section>
  )
}
