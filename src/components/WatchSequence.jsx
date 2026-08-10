import { useEffect, useRef, useState } from 'react'
import { gsap, useGSAP } from '../lib/gsap'

const FRAME_COUNT = 120
const framePath = (index) => `/images/watch-frame-seq/${index + 1}.webp` // 1-indexed files

/**
 * Scroll-driven image sequence — the "Apple product page" effect.
 *
 * The whole trick in three lines:
 *   1. Pin a full-screen <canvas> for 300% of the viewport height.
 *   2. Tween a plain object `{ frame: 0 } -> { frame: 119 }` with `scrub`.
 *   3. In onUpdate, draw the matching pre-decoded <img> to the canvas.
 *
 * Things that matter in practice and are easy to get wrong:
 *   - Draw to a CANVAS, not by swapping <img src>. Swapping src makes the
 *     browser decode during scroll and it stutters. We decode up-front.
 *   - Load in small batches. 120 parallel requests saturate the connection and
 *     the first frames arrive last.
 *   - Multiply the canvas backing store by devicePixelRatio, then ctx.scale, or
 *     everything is blurry on retina screens.
 *   - `ease: 'none'` on the frame tween: the scroll position IS the timing
 *     function; any other ease makes the playback feel rubbery.
 *   - Never start the ScrollTrigger before the images exist, otherwise it
 *     measures and pins around an empty section.
 */
export default function WatchSequence() {
  const root = useRef(null)
  const canvasRef = useRef(null)
  const images = useRef([])
  const [loaded, setLoaded] = useState(false)
  const [loadProgress, setLoadProgress] = useState(0)

  useEffect(() => {
    let alive = true
    const BATCH = 10

    const loadAll = async () => {
      for (let start = 0; start < FRAME_COUNT && alive; start += BATCH) {
        const batch = []
        for (let i = start; i < Math.min(start + BATCH, FRAME_COUNT); i += 1) {
          batch.push(
            new Promise((resolve) => {
              const img = new Image()
              img.src = framePath(i)
              img.onload = () => {
                if (alive) images.current[i] = img
                resolve()
              }
              img.onerror = resolve // a hole in the sequence must not deadlock us
            }),
          )
        }
        await Promise.all(batch)
        if (alive) setLoadProgress(Math.min(start + BATCH, FRAME_COUNT) / FRAME_COUNT)
      }
      if (alive) setLoaded(true)
    }

    loadAll()
    return () => {
      alive = false
      images.current = []
    }
  }, [])

  useGSAP(
    () => {
      if (!loaded || !canvasRef.current || !root.current) return

      const canvas = canvasRef.current
      const section = root.current
      const ctx = canvas.getContext('2d', { alpha: false })
      if (!ctx) return

      let width = 0
      let height = 0

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2) // cap: 3x costs a lot for no gain
        const rect = section.getBoundingClientRect()
        width = rect.width
        height = rect.height
        canvas.width = width * dpr
        canvas.height = height * dpr
        // Setting canvas.width resets the transform, so re-apply the scale.
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      }

      // object-fit: cover, by hand.
      const render = (index) => {
        const img = images.current[index]
        if (!img) return
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, width, height)
        const scale = Math.max(width / img.width, height / img.height)
        const w = img.width * scale
        const h = img.height * scale
        ctx.drawImage(img, (width - w) / 2, (height - h) / 2, w, h)
      }

      resize()
      render(0)

      const state = { frame: 0 }
      const tween = gsap.to(state, {
        frame: FRAME_COUNT - 1,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=300% ', // 3 extra viewports of scroll drive the 120 frames
          pin: true,
          scrub: 0.5, // small catch-up smoothing; 'true' = locked to scroll
          invalidateOnRefresh: true,
          onUpdate: () => render(Math.round(state.frame)),
        },
      })

      const onResize = () => {
        resize()
        render(Math.round(state.frame))
      }
      window.addEventListener('resize', onResize)

      // useGSAP reverts tweens/triggers in this scope automatically; only the
      // manual listener needs cleaning up.
      return () => {
        window.removeEventListener('resize', onResize)
        tween.kill()
      }
    },
    { scope: root, dependencies: [loaded] },
  )

  return (
    <section ref={root} className="relative h-screen w-full overflow-hidden bg-white">
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" />

      {!loaded && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-white">
          <div className="border-primary size-12 animate-spin rounded-full border-2 border-t-transparent" />
          <p className="text-primary text-xs tracking-widest uppercase">
            Loading experience {Math.round(loadProgress * 100)}%
          </p>
        </div>
      )}

      <div className="pointer-events-none absolute bottom-8 left-1/2 z-10 -translate-x-1/2 text-center">
        <p className="text-[0.6rem] tracking-[0.4em] text-black/40 uppercase">Scroll</p>
      </div>
    </section>
  )
}
