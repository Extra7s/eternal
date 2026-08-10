import { createContext, useCallback, useContext, useRef, useState } from 'react'

const AudioContext = createContext(null)

export function AudioProvider({ children }) {
  const audioRef = useRef(null)
  const [muted, setMuted] = useState(true)
  const [started, setStarted] = useState(false)

  const play = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.play().catch(() => {
      // Autoplay/browser policy may block; muted stays true.
    })
  }, [])

  const toggle = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    if (!started) {
      setStarted(true)
      setMuted(false)
      audio.muted = false
      play()
    } else {
      const next = !muted
      setMuted(next)
      audio.muted = next
      if (!next && audio.paused) play()
    }
  }, [muted, started, play])

  const enterWithAudio = useCallback(
    (withAudio) => {
      const audio = audioRef.current
      if (!audio) return
      setStarted(true)
      setMuted(!withAudio)
      audio.muted = !withAudio
      if (withAudio) play()
    },
    [play],
  )

  return (
    <AudioContext.Provider value={{ muted, started, toggle, enterWithAudio }}>
      <audio
        ref={audioRef}
        src="/audio/ambient.mp3"
        loop
        preload="auto"
        className="hidden"
      />
      {children}
    </AudioContext.Provider>
  )
}

export function useAudio() {
  const ctx = useContext(AudioContext)
  if (!ctx) throw new Error('useAudio must be used inside <AudioProvider>')
  return ctx
}
