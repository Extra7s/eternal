import { useRef } from 'react'
import { gsap, useGSAP } from '../lib/gsap'

export default function MenCollection() {
  const container = useRef(null)
  const videoRef = useRef(null)

  useGSAP(
    () => {
      const video = videoRef.current
      if (!video || !container.current) return

      const setupScrub = async () => {
        if (video.__stSetup) return
        video.__stSetup = true

        // The poster stays on screen until the browser has actually played
        // the video at least once -- setting currentTime alone on a
        // never-played element is not enough to make browsers commit to
        // decoding/painting a real frame. A muted play->pause is allowed
        // without a user gesture and forces that first real frame in.
        try {
          await video.play()
          video.pause()
        } catch {
          // If autoplay is blocked, scrubbing may still not paint until the
          // user interacts -- rare, but not fatal to the rest of the page.
        }
        video.currentTime = 0

        gsap
          .timeline({
            scrollTrigger: {
              trigger: container.current,
              start: 'top top',
              end: '+=200%',
              pin: true,
              scrub: 1,
              invalidateOnRefresh: true,
              anticipatePin: 1,
              refreshPriority: 10,
            },
          })
          .to(video, { currentTime: video.duration, ease: 'none' })
      }

      if (video.readyState >= 2) {
        setupScrub()
      } else {
        const onReady = () => {
          setupScrub()
          cleanup()
        }
        const cleanup = () => {
          video.removeEventListener('loadeddata', onReady)
          video.removeEventListener('canplay', onReady)
        }
        video.addEventListener('loadeddata', onReady)
        video.addEventListener('canplay', onReady)
        if (video.readyState === 0) video.load()
        return cleanup
      }
    },
    { scope: container },
  )

  return (
    <div>
      {/* Section 1: scroll-scrubbed video hero */}
      <section ref={container} className="h-svh overflow-hidden bg-white px-0 py-0">
        <video
          ref={videoRef}
          src="/videos/male-watch-video-3.webm"
          poster="/images/product/men/male-watch-poster.webp"
          muted
          playsInline
          preload="auto"
          className="pointer-events-none h-full w-full object-cover"
        />
      </section>

      {/* Section 2: The Pulse of Time */}
      <section className="overflow-hidden bg-black px-4 py-24 text-white md:px-8 lg:px-16 lg:py-48 xl:px-24">
        <div className="mx-auto w-full pb-12 text-center md:w-[80%] lg:w-[60%] lg:pb-24">
          <h4 className="font-display mb-6 text-[6vw] leading-[1.2] tracking-wide uppercase md:text-[4vw] lg:text-[2.5vw]">
            Time is more than moments passing, it is symbol, legacy,
            <br />
            ambition, and identity.
          </h4>
          <p className="text-[3.75vw] font-light leading-snug tracking-wide md:text-[2.5vw] lg:text-[1.25vw]">
            Made for men who value every second. Forged with timeless craftsmanship and modern
            innovation, each piece reflects the discipline and moments that define greatness.
            Time, when worn with confidence, becomes more than passing hours, it becomes identity.
          </p>
        </div>

        <div className="flex flex-col items-center gap-16 lg:flex-row lg:gap-32">
          <div className="order-2 flex w-full flex-col justify-center text-center lg:order-1 lg:w-1/2 lg:text-left">
            <div className="reveal-text">
              <span className="font-display mb-4 block text-[6vw] leading-snug tracking-wide uppercase md:text-[4vw] lg:text-[2.5vw]">
                The Pulse of Time
              </span>
              <p className="text-base font-light leading-[1.8] opacity-90 lg:text-lg">
                Powered by Calibre 7122, this timepiece introduces Eternal&apos;s first selfwinding
                jumping hour movement, combining precision, durability, and a 52-hour power reserve.
                Engineered for reliability and refined with exceptional craftsmanship, it reflects the
                perfect balance of innovation and timeless horology.
              </p>
            </div>
          </div>

          <div className="order-1 w-full lg:order-2 lg:w-1/2">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-sm lg:aspect-square">
              <div className="absolute inset-0 h-full w-full">
                <img
                  src="/images/product/product-ad-26.webp"
                  alt="Mated masterpiece movement"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/40 via-transparent to-transparent" />
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}