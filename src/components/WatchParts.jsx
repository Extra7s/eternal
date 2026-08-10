import { useRef } from 'react'
import { gsap, useGSAP } from '../lib/gsap'

const PARTS = [
  { id: 1, chapter: '01', label: 'Movement' },
  { id: 2, chapter: '02', label: 'Bezel' },
  { id: 3, chapter: '03', label: 'Case' },
]

/**
 * Three columns, three stacked images each, revealed with clip-path while the
 * section is pinned.
 *
 * Why clip-path instead of opacity?
 *   `inset(100% 0% 0% 0%)` = "clip everything from the top down" -> the image is
 *   fully hidden. Tweening it to `inset(0%)` wipes it into view like a curtain.
 *   Nothing cross-fades, so the layers never look translucent, and clip-path is
 *   GPU-composited (hence will-change:[clip-path] on each layer).
 *
 * The timeline uses explicit position parameters (the trailing `0` / `1`) so
 * stage 2 arrives while stage 1 leaves, in perfect lockstep. Read those numbers
 * as "seconds into the timeline"; with scrub they become scroll fractions.
 */
export default function WatchParts() {
  const root = useRef(null)

  useGSAP(
    () => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: root.current,
          start: 'top top',
          end: '+=150%',
          pin: true,
          pinSpacing: true,
          scrub: 1,
          invalidateOnRefresh: true,
          anticipatePin: 1, // avoids a 1-frame jump when the pin engages
          refreshPriority: 0, // run this timeline's refresh before the WatchSequence one
        },
      })

      const SHOW = 'inset(0% 0% 0% 0%)'
      const HIDE_UP = 'inset(0% 0% 100% 0%)' // clipped away toward the top

      tl.to('.part-s2', { clipPath: SHOW, duration: 1, ease: 'none' }, 0)
        .to('.part-s1', { clipPath: HIDE_UP, duration: 1, ease: 'none' }, 0)
        .to('.part-s3', { clipPath: SHOW, duration: 1, ease: 'none' }, 1)
        .to('.part-s2', { clipPath: HIDE_UP, duration: 1, ease: 'none' }, 1)
        .to('.part-label', { opacity: 1, y: 0, duration: 0.5, stagger: 0.08 }, 0)
        .to('.part-chapter', { opacity: 0.5, duration: 0.5, stagger: 0.08 }, 0.2)
    },
    { scope: root },
  )

  return (
    <section
      ref={root}
      className="relative z-120 h-svh overflow-hidden bg-black will-change-transform"
    >
      <div className="grid h-full w-full grid-cols-1 lg:grid-cols-3">
        {PARTS.map((part) => (
          <div key={part.id} className="relative h-[33.33svh] lg:h-full">
            <div
              className="part-s1 absolute inset-0 bg-[#CFCFCF] will-change-[clip-path]"
              style={{ clipPath: 'inset(0% 0% 0% 0%)' }}
            >
              <img
                src={`/images/parts/p${part.id}-s1.webp`}
                alt={`${part.label} blueprint`}
                className="h-full w-full object-contain"
              />
            </div>

            <div
              className="part-s2 absolute inset-0 z-10 bg-zinc-900 will-change-[clip-path]"
              style={{ clipPath: 'inset(100% 0% 0% 0%)' }}
            >
              <img
                src={`/images/parts/p${part.id}-s2.webp`}
                alt={`${part.label} exploded`}
                className="h-full w-full object-contain"
              />
            </div>

            <div
              className="part-s3 absolute inset-0 z-20 bg-black will-change-[clip-path]"
              style={{ clipPath: 'inset(100% 0% 0% 0%)' }}
            >
              <img
                src={`/images/parts/p${part.id}-s3.webp`}
                alt={`${part.label} finished`}
                className="h-full w-full object-contain"
              />
            </div>

            <div className="absolute bottom-4 left-1/2 z-30 -translate-x-1/2 text-center lg:bottom-12">
              <p className="part-chapter font-display text-primary mb-1 text-sm opacity-0">
                {part.chapter}
              </p>
              <h3 className="part-label translate-y-4 text-lg font-light tracking-[0.3em] text-white uppercase opacity-0 md:text-xl">
                {part.label}
              </h3>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
