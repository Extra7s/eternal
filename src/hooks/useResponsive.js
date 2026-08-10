import { useEffect, useState } from 'react'

/**
 * Small media-query hook. Use it for *layout* decisions (what to render).
 * For *animation* differences prefer gsap.matchMedia() -- it rebuilds and
 * reverts tweens on breakpoint change without re-rendering React.
 */
export function useMediaQuery(query) {
  const [matches, setMatches] = useState(() =>
    typeof window === 'undefined' ? false : window.matchMedia(query).matches,
  )

  useEffect(() => {
    const mql = window.matchMedia(query)
    const onChange = (event) => setMatches(event.matches)
    setMatches(mql.matches)
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [query])

  return matches
}

export function useResponsive() {
  const isSmallerDevice = useMediaQuery('(max-width: 1023px)')
  return { isSmallerDevice, isDesktop: !isSmallerDevice }
}
