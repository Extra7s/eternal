import { useRef } from 'react'
import { gsap, useGSAP } from '../lib/gsap'

/**
 * Word-by-word scrubbed reveal.
 *
 * Splitting on spaces in JSX is the free alternative to GSAP's SplitText
 * plugin. It is enough for word-level effects; you only need SplitText for
 * per-character work on wrapping, multi-line copy.
 */
export default function MoveWithIntention() {
  const root = useRef(null)
  const body =
    'Time is your most valuable asset, wear it with purpose. Every second matters. This watch is built for those who appreciate detail, value time, and move with intention.'

  useGSAP(
    () => {
      gsap
        .timeline({
          scrollTrigger: {
            trigger: root.current,
            start: 'top 75%',
            end: 'bottom 60%',
            scrub: 1, // tie progress to scroll, with 1s of smoothing
          },
        })
        .from('.intention-title span', {
          yPercent: 110,
          opacity: 0,
          stagger: 0.15,
          ease: 'power2.out',
        })
        .from(
          '.intention-word',
          { opacity: 0.12, stagger: 0.05, ease: 'none', duration: 0.6 },
          '-=0.3',
        )
    },
    { scope: root },
  )

  return (
    <section
      ref={root}
      className="bg-background flex min-h-[70svh] flex-col items-center justify-center px-6 py-28 text-center"
    >
      <h2 className="intention-title font-display mb-8 text-4xl tracking-tight text-white uppercase md:text-6xl lg:text-[4vw]">
        <span className="block overflow-visible pt-1">Move With</span>
        <span className="block overflow-visible pt-1">Intention</span>
      </h2>
      <p className="text-primary/80 mx-auto text-lg leading-relaxed font-light md:text-xl lg:w-[60%] lg:text-[1.5vw]">
        {body.split(' ').map((word, i) => (
          <span key={`${word}-${i}`} className="intention-word inline-block">
            {word}&nbsp;
          </span>
        ))}
      </p>
    </section>
  )
}
