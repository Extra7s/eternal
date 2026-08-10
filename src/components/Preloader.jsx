import { useEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger } from '../lib/gsap'
import { useAudio } from '../contexts/AudioContext'
import { useResponsive } from '../hooks/useResponsive'
import Button from './Button'

const CRITICAL_ASSETS = [
  { type: 'image', url: '/images/product/animated-watch.webp' },
  { type: 'image', url: '/images/parts/p1-s1.webp' },
  { type: 'image', url: '/images/parts/p2-s1.webp' },
  { type: 'image', url: '/images/parts/p3-s1.webp' },
  { type: 'image', url: '/images/watch-frame-seq/1.webp' },
  { type: 'image', url: '/images/watch-frame-seq/60.webp' },
  { type: 'image', url: '/images/watch-frame-seq/120.webp' },
  { type: 'video', url: '/videos/hero.mp4' },
  { type: 'video', url: '/videos/craft-1.mp4' },
  { type: 'video', url: '/videos/craft-2.mp4' },
  { type: 'video', url: '/videos/craft-3.mp4' },
  { type: 'video', url: '/videos/male-watch-video-3.webm' },
]

const PRELOADER_KEY = 'preloader-last-visit'
const AUDIO_PREF_KEY = 'audioPreference'

function ClockIcon({ progress, sizeClass }) {
  return (
    <div className={`relative flex shrink-0 items-center justify-center ${sizeClass}`}>
      <svg className="h-full w-full -rotate-90">
        <circle
          cx="50%"
          cy="50%"
          r="46%"
          fill="none"
          stroke="white"
          strokeWidth="2"
          strokeOpacity="0.08"
        />
        <circle
          cx="50%"
          cy="50%"
          r="46%"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={100 - progress}
          strokeOpacity="0.7"
          className="transition-all duration-300 ease-out"
        />
        <line
          x1="50%"
          y1="50%"
          x2="82%"
          y2="50%"
          stroke="#ffffff"
          strokeWidth="2"
          strokeLinecap="round"
          style={{
            transformOrigin: '50% 50%',
            transform: `rotate(${3.6 * progress}deg)`,
          }}
          className="transition-transform duration-300 ease-out"
        />
      </svg>
      <div className="absolute h-2 w-2 rounded-full bg-white opacity-70" />
    </div>
  )
}

export default function Preloader({ onComplete }) {
  const root = useRef(null)
  const onCompleteRef = useRef(onComplete)
  const [hidden, setHidden] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [progress, setProgress] = useState(0)
  const [ready, setReady] = useState(false)
  const [entering, setEntering] = useState(false)
  const { enterWithAudio } = useAudio()
  const { isSmallerDevice } = useResponsive()

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  // Skip preloader if the user has entered within the last 30 days.
  useEffect(() => {
    setMounted(true)
    const last = localStorage.getItem(PRELOADER_KEY)
    if (last) {
      const elapsed = Date.now() - parseInt(last, 10)
      if (elapsed < 30 * 24 * 60 * 60 * 1000) {
        window.hasEnteredIntro = true
        window.dispatchEvent(new Event('introEntered'))
        setHidden(true)
        onCompleteRef.current?.()
      }
    }
  }, [])

  useEffect(() => {
    if (!mounted || hidden) return
    document.body.style.overflow = 'hidden'
    const total = CRITICAL_ASSETS.length
    const finish = () => {
      setProgress(100)
      setReady(true)
    }
    if (total === 0) {
      finish()
      return () => {}
    }
    let loaded = 0
    const bump = () => {
      loaded += 1
      setProgress(Math.floor((loaded / total) * 100))
      if (loaded >= total) finish()
    }
    CRITICAL_ASSETS.forEach((asset) => {
      if (asset.type === 'image') {
        const img = new Image()
        img.onload = bump
        img.onerror = bump
        img.src = asset.url
      } else {
        fetch(asset.url, { method: 'HEAD' }).then(bump).catch(bump)
      }
    })
    const bail = setTimeout(finish, 8000)
    return () => {
      clearTimeout(bail)
      document.body.style.overflow = ''
    }
  }, [mounted, hidden])

  const animateOut = () => {
    gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          setHidden(true)
          onCompleteRef.current?.()
          requestAnimationFrame(() => ScrollTrigger.refresh())
        },
      })
      tl.to('.preloader-content', { opacity: 0, y: -40, duration: 0.8, ease: 'power2.inOut' })
      tl.to('.loader-bg', { yPercent: -100, duration: 1.2, ease: 'expo.inOut' }, '-=0.8')
    }, root)
  }

  const enter = (withAudio) => {
    localStorage.setItem(AUDIO_PREF_KEY, withAudio ? 'on' : 'off')
    localStorage.setItem(PRELOADER_KEY, Date.now().toString())
    window.dispatchEvent(new Event('audioPreferenceChanged'))
    window.hasEnteredIntro = true
    window.dispatchEvent(new Event('introEntered'))
    enterWithAudio(withAudio)
    setEntering(true)
    // Show the small entering clock briefly before sliding away.
    setTimeout(() => animateOut(), 1200)
  }

  if (hidden) return null
  if (!mounted) {
    return <div className="fixed inset-0 z-9999 bg-black" aria-hidden="true" />
  }

  return (
    <div
      ref={root}
      className="loader-wrapper fixed inset-0 z-9999 flex items-center justify-center overflow-hidden bg-black pointer-events-auto"
    >
      <div className="loader-bg absolute inset-0 bg-black" />
      <div className="preloader-content relative z-10 flex flex-col items-center justify-center px-4 text-center lg:max-w-[70vw]">
        <div className="preloader-text mt-8 flex min-h-[280px] items-center justify-center md:min-h-[320px]">
          {entering ? (
            <div className="flex flex-col items-center gap-6">
              <ClockIcon progress={100} sizeClass="size-16 md:size-20" />
            </div>
          ) : ready ? (
            <div className="flex flex-col items-center gap-12 lg:gap-16">
              <div className="animate-fade-in flex max-w-[90vw] flex-col items-center justify-center px-6 text-center lg:max-w-2xl">
                <h2 className="font-display mb-6 text-[8vw] leading-tight tracking-tighter text-white lg:text-[3vw]">
                  “Every second is a battlefield.
                  <br />
                  Conquer it.”
                </h2>
              </div>
              <div className="flex flex-col items-center gap-6">
                <Button
                  label="Enter Experience"
                  onClick={() => enter(true)}
                  variant="outlineWhite"
                  className="px-16! py-4! bg-transparent!"
                />
                <button
                  type="button"
                  onClick={() => enter(false)}
                  className="text-[3vw] font-medium uppercase tracking-[0.3em] text-white/40 transition-colors duration-300 hover:text-white lg:text-[1vw]"
                >
                  Enter without sound
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-12">
              <div className="relative flex aspect-square w-[60vw] shrink-0 items-center justify-center lg:w-[20vw]">
                <svg className="h-full w-full -rotate-90">
                  <circle
                    cx="50%"
                    cy="50%"
                    r="48%"
                    fill="none"
                    stroke="white"
                    strokeWidth="1.5"
                    strokeOpacity="0.05"
                  />
                  <circle
                    cx="50%"
                    cy="50%"
                    r="48%"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2.5"
                    pathLength="100"
                    strokeDasharray="100"
                    strokeDashoffset={100 - progress}
                    strokeOpacity="0.5"
                    className="transition-all duration-300 ease-out"
                  />
                  <line
                    x1="50%"
                    y1="50%"
                    x2="90%"
                    y2="50%"
                    stroke="#ffffff"
                    strokeWidth="2"
                    strokeLinecap="round"
                    style={{
                      transformOrigin: '50% 50%',
                      transform: `rotate(${3.6 * progress}deg)`,
                    }}
                    className="transition-transform duration-300 ease-out"
                  />
                </svg>
                <div className="absolute h-2.5 w-2.5 rounded-full bg-white opacity-60 shadow-[0_0_10px_rgba(255,255,255,0.5)]" />
                <div className="pointer-events-none absolute inset-0">
                  {Array.from({ length: 12 }, (_, idx) => idx + 1).map((num) => {
                    const angle = 30 * num
                    const x = 50 + 42 * Math.sin((angle * Math.PI) / 180)
                    const y = 50 - 42 * Math.cos((angle * Math.PI) / 180)
                    const threshold = (num / 12) * 100
                    const active =
                      progress >= threshold || (num === 12 && progress >= 99)
                    return (
                      <span
                        key={num}
                        className="absolute font-light tracking-widest transition-all duration-700"
                        style={{
                          top: `${y.toFixed(4)}%`,
                          left: `${x.toFixed(4)}%`,
                          color: 'rgb(255, 255, 255)',
                          opacity: active ? 1 : 0.2,
                          transform: `translate(-50%, -50%) scale(${active ? 1.05 : 1})`,
                          fontSize: isSmallerDevice ? '3vw' : '1vw',
                        }}
                      >
                        {num}
                      </span>
                    )
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
