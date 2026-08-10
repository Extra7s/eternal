import { useRef } from 'react'
import { gsap, useGSAP } from '../lib/gsap'
import { useLenis } from '../hooks/useLenis'
import Button from './Button'

export default function Priorities() {
  const root = useRef(null)

  return (
    <section
      id="priorities"
      ref={root}
      className="relative h-[125svh] overflow-hidden bg-black text-white lg:h-svh"
    >
      <div className="grid h-full grid-cols-1 lg:grid-cols-2">
        <div className="relative z-10 mx-auto flex h-full flex-col items-center justify-end gap-4 px-4 pb-8 text-center md:px-8 lg:ml-auto lg:w-[80%] lg:justify-center lg:gap-8 lg:px-16 lg:pb-0 xl:px-24">
          <div className="flex flex-col items-center gap-4">
            <span className="priority-eyebrow text-[3vw] tracking-[0.2em] text-white/40 italic lg:text-[1vw]">
              Our Priorities
            </span>
            <h2 className="priority-title font-display text-[5.5vw] leading-[1.1] md:text-[3.75vw] lg:text-[2.75vw]">
              <span className="block overflow-hidden">Security, Safety &amp;</span>
              <span className="block overflow-hidden">Longevity.</span>
            </h2>
          </div>

          <div className="mx-auto flex flex-col items-center gap-4 lg:w-[60%] lg:gap-8">
            <div className="priority-rule h-px w-full bg-white/20" />
            <img
              src="/public/logo/icon-gold.png"
              alt=""
              className="priority-icon w-10 opacity-80 lg:w-14"
            />
          </div>

          <div className="mx-auto flex flex-col items-center gap-4 text-[3vw] leading-relaxed font-light text-white/80 md:text-[2vw] lg:w-[80%] lg:text-[1vw]">
            <p className="priority-copy">
              Companion for every new horizon you seek. Precision is our eternal pursuit.
            </p>
            <p className="priority-copy">
              Enduring presence across every time zone.
              <br />
              Peace measured in microns.
            </p>
            <p className="priority-copy">
              Uncompromising integrity in every caliber. Engineered for a lifetime.
            </p>
          </div>

          <div className="priority-cta mt-4 ">
              <Button label="Learn More" href="#top" />
          </div>
        </div>

        {/* Intentionally empty: this is the landing zone for <FloatingWatch />. */}
        <div className="relative hidden h-full lg:block" />
      </div>
    </section>
  )
}
