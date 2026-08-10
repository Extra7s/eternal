import { useRef } from 'react'
import { gsap, useGSAP } from '../lib/gsap'

/**
 * The watch that appears to fly *over* the sections above it and settle into
 * the empty half of the Priorities section.
 *
 * The layout trick is the important part:
 *   <div class="relative z-100 h-0">      <- zero height: takes no layout space
 *     <section class="absolute h-screen"> <- the thing ScrollTrigger pins
 *       <div>  <img/>  </div>             <- the thing we move
 *
 * Because the wrapper has no height, the overlay can be pinned and translated
 * across neighbouring sections without pushing anything down the page.
 * `pointer-events-none` keeps it from stealing clicks.
 *
 * The two-element split (pin one element, animate its child) is a rule worth
 * memorising: ScrollTrigger writes transforms onto the pinned element, so if you
 * pin and tween the same node they fight each other.
 */
export default function FloatingWatch() {
  const root = useRef(null)
  const pinTarget = useRef(null)
  const mover = useRef(null)

  useGSAP(
    () => {
      // gsap.matchMedia is the responsive primitive: each block is built when the
      // query matches and fully reverted when it stops matching.
      const mm = gsap.matchMedia()

      mm.add({ isMobile: '(max-width: 1023px)', isDesktop: '(min-width: 1024px)' }, (context) => {
        const { isMobile } = context.conditions

        // Centre the element on its own height once, so the y values below are
        // measured from the middle of the image rather than its top edge.
        gsap.set(mover.current, { yPercent: -50 })

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: pinTarget.current,
            start: isMobile ? 'top center' : 'top bottom',
            end: isMobile ? '+=60%' : '+=200%',
            scrub: 1,
            pin: true,
            pinSpacing: true,
            // Pinned overlays are measured LAST so the sections they float over
            // have their final heights first.
            refreshPriority: -1,
            invalidateOnRefresh: true,
          },
        })

        tl.fromTo(
          mover.current,
          { y: isMobile ? '-150vh' : '-200vh', xPercent: isMobile ? 0 : 30 },
          { y: isMobile ? '-52vh' : '-88vh', xPercent: isMobile ? 0 : 18, duration: 1, ease: 'power3.out' },
        )

        return () => tl.kill()
      })

      return () => mm.revert()
    },
    { scope: root },
  )

  return (
    <div ref={root} className="relative z-100 h-0">
      <section
        ref={pinTarget}
        className="pointer-events-none absolute top-0 h-screen w-full select-none"
      >
        <div
          ref={mover}
          className="absolute top-1/2 right-0 left-0 mx-auto flex size-[100vw] transform-gpu items-center justify-center xl:right-0 xl:left-auto xl:mx-0 xl:size-[55vw]"
        >
          <img
            src="/images/product/animated-watch.webp"
            alt="Eternal watch"
            className="h-full w-full object-contain drop-shadow-[0_40px_80px_rgba(0,0,0,0.7)]"
          />
        </div>
      </section>
    </div>
  )
}
  