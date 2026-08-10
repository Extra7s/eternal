import { useRef } from 'react'
import { gsap, useGSAP } from '../lib/gsap'

/**
 * The white "AN ULTRA ENGINEERED WRISTWATCH" band.
 *
 * It is also a deliberate colour break: the section before it is black and the
 * canvas sequence after it is white, so this band makes the swap feel intended.
 */
export default function TextDivider() {
  const root = useRef(null)

  useGSAP(
    () => {
      gsap.from(root.current.querySelectorAll('.divider-line'), {
        yPercent: 110,
        duration: 1,
        ease: 'power3.out',
        stagger: 0.1,
        scrollTrigger: {
          trigger: root.current,
          // "the top of the trigger hits 80% down the viewport"
          start: 'top 80%',
          // Fire once and forget: no scrub, so it plays at its own tempo.
          toggleActions: 'play none none reverse',
        },
      })
    },
    { scope: root },
  )

  return (
    <section
      id="text-divider"
      ref={root}
      className="flex h-[30svh] items-center justify-center bg-white text-center text-black lg:h-[50svh]"
    >
      <h2 className="font-display text-[9vw] leading-[1.1] uppercase md:text-[7vw] lg:text-[5vw]">
        <span className="block overflow-hidden">
          <span className="divider-line block font-light">An Ultra</span>
        </span>
        <span className="block overflow-hidden">
          <span className="divider-line block font-saldo-italic font-extralight italic">Engineered</span>
        </span>
        <span className="block overflow-hidden">
          <span className="divider-line block font-saldo-italic font-extralight italic">WristWatch</span>
        </span>
      </h2>
    </section>
  )
}
