import { useRef } from 'react'
import { gsap, useGSAP } from '../lib/gsap'

/**
 * The nav / footer link effect from the original site.
 *
 * How it works: the label is rendered TWICE, one copy stacked on top of the
 * other inside an `overflow-hidden` box. Each character is its own
 * `inline-block` so it can be transformed independently (you cannot translate
 * part of a text node). On hover the top copy slides up and out while the gold
 * copy slides up into place, with a per-character stagger.
 *
 * Rendering the second copy in the DOM (instead of animating one copy twice) is
 * what makes the swap feel instant -- nothing has to fade.
 */
export default function AnimatedText({
  children,
  className = '',
  as: Tag = 'span',
  stagger = 0.015,
}) {
  const root = useRef(null)
  const timeline = useRef(null)

  const { contextSafe } = useGSAP(
    () => {
      const top = root.current.querySelectorAll('[data-layer="top"] > span')
      const bottom = root.current.querySelectorAll('[data-layer="bottom"] > span')

      // Build the timeline ONCE, paused, then play/reverse it on hover.
      // Creating a new tween on every mouseenter is the classic beginner bug:
      // rapid hovers stack conflicting tweens and the text ends up misaligned.
      timeline.current = gsap
        .timeline({ paused: true, defaults: { ease: 'power3.out', duration: 0.4 } })
        .to(top, { yPercent: -100, stagger }, 0)
        .fromTo(bottom, { yPercent: 100 }, { yPercent: 0, stagger }, 0)
    },
    { scope: root, dependencies: [children] },
  )

  const enter = contextSafe(() => timeline.current?.play())
  const leave = contextSafe(() => timeline.current?.reverse())

  const letters = (extra) =>
    String(children)
      .split('')
      .map((char, i) => (
        <span key={`${char}-${i}`} className={`inline-block ${extra}`}>
          {char === ' ' ? '\u00A0' : char}
        </span>
      ))

  return (
    <Tag
      ref={root}
      onMouseEnter={enter}
      onMouseLeave={leave}
      className={`relative block overflow-hidden whitespace-nowrap uppercase ${className}`}
      style={{ lineHeight: 1.15 }}
    >
      <span data-layer="top" className="relative block">
        {letters('')}
      </span>
      <span data-layer="bottom" className="absolute inset-0 block">
        {letters('text-primary')}
      </span>
    </Tag>
  )
}
