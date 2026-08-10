import { useRef } from 'react'
import { gsap, useGSAP } from '../lib/gsap'

const PANELS = [
  {
    id: 1,
    video: '/videos/craft-1.mp4',
    title: 'The Art of Eternal Precision',
    desc: 'Our journey began with a single vision: to create timepieces that transcend generations. We combine traditional horological artistry with avant-garde engineering to redefine what a watch can be.',
    stats: [
      { label: 'Components', value: 328 },
      { label: 'Hand-Finished', value: 100, suffix: '%' },
    ],
    reversed: false,
  },
  {
    id: 2,
    video: '/videos/craft-2.mp4',
    title: 'Meticulous Engineering',
    desc: 'Every Eternal movement is a symphony of over three hundred components, each hand-polished and precisely aligned. Our craftsmen dedicate hundreds of hours to ensuring every heartbeat is perfect.',
    stats: [
      { label: 'Power Reserve', value: 72, suffix: 'h' },
      { label: 'Vibrations', value: 28800 },
    ],
    reversed: true,
  },
  {
    id: 3,
    video: '/videos/craft-3.mp4',
    title: 'Uncompromising Luxury',
    desc: "From 18k Rose Gold cases to ultra-resilient sapphire crystals, we source only the world's most exceptional materials. Every Eternal watch is a testament to the belief that true beauty should be as enduring as the mechanical heartbeat within.",
    stats: [
      { label: 'Case Material', value: 18, prefix: '', suffix: 'k Gold' },
      { label: 'Durability', value: 10, suffix: ' ATM' },
    ],
    reversed: false,
  },
]

export default function CraftPanels() {
  const root = useRef(null)

  useGSAP(
    () => {
      // Per-panel copy reveal. Runs immediately on mount for every panel,
      // no scroll trigger involved.
      gsap.utils.toArray('.craft-panel').forEach((panel) => {
        gsap
          .timeline({
            defaults: { ease: 'power3.out', duration: 0.9 },
          })
          .from(panel.querySelectorAll('.craft-reveal'), { y: 40, opacity: 0, stagger: 0.12 })
          .from(panel.querySelector('.craft-rule'), { scaleX: 0, transformOrigin: 'left center' }, 0)
      })

      // Counting numbers: tween a proxy object and write the rounded value into
      // textContent, starting immediately on mount.
      gsap.utils.toArray('.craft-stat-value').forEach((el) => {
        const target = Number(el.dataset.value)
        const proxy = { value: 0 }
        gsap.to(proxy, {
          value: target,
          duration: 1.6,
          ease: 'power2.out',
          onUpdate: () => {
            el.textContent =
              (el.dataset.prefix ?? '') +
              Math.round(proxy.value).toLocaleString('en-US') +
              (el.dataset.suffix ?? '')
          },
        })
      })
    },
    { scope: root },
  )

  return (
    <div ref={root} className="relative bg-black">
      {PANELS.map((panel) => (
        <div
          key={panel.id}
          id={panel.id === 3 ? 'about-section-end' : undefined}
          className="craft-panel relative grid min-h-svh grid-cols-1 lg:grid-cols-2"
        >
          <div
            className={`relative min-h-[50vh] overflow-hidden lg:h-full ${
              panel.reversed ? 'lg:order-first' : 'lg:order-last'
            }`}
          >
            <video
              ref={(el) => {
                if (el) el.playbackRate = 1.5
              }}
              autoPlay
              loop
              muted
              playsInline
              className="h-full w-full object-cover grayscale-[0.35] transition-all duration-1000 hover:grayscale-0"
            >
              <source src={panel.video} type="video/mp4" />
            </video>
            <div className="pointer-events-none absolute inset-0 bg-black/20" />
          </div>

          <div className="flex min-h-[50svh] flex-col justify-center border-b border-white/5 px-8 py-12 md:px-16 lg:h-full lg:border-none lg:px-24 lg:py-0">
            <div className="max-w-[90%]">
              <h2 className="craft-reveal font-display mb-4 text-[7vw] leading-tight tracking-tight uppercase md:text-[5.5vw] lg:mb-8 lg:text-[3vw]">
                {panel.title}
              </h2>
              <p className="craft-reveal mb-12 text-[4vw] leading-relaxed font-light text-zinc-400 md:text-[3vw] lg:text-[1.25vw]">
                {panel.desc}
              </p>
              <div className="craft-rule mb-6 h-px w-full bg-white/10 lg:mb-12" />
              <div className="grid grid-cols-2 gap-8">
                {panel.stats.map((stat) => (
                  <div key={stat.label} className="craft-reveal">
                    <span
                      className="craft-stat-value mb-2 block text-[4.5vw] font-light uppercase lg:text-[1.5vw]"
                      data-value={stat.value}
                      data-prefix={stat.prefix ?? ''}
                      data-suffix={stat.suffix ?? ''}
                    >
                      0
                    </span>
                    <span className="text-primary text-[2vw] font-medium tracking-[0.3em] uppercase lg:text-[0.75vw]">
                      {stat.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}