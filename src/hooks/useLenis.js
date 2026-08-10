import { createContext, useContext } from 'react'

export const LenisContext = createContext(null)

/**
 * `const { lenis, scrollTo } = useLenis()` anywhere under <SmoothScroll>.
 * Kept in its own file so the component module only exports a component
 * (React Fast Refresh requirement).
 */
export function useLenis() {
  return useContext(LenisContext) ?? { lenis: null, scrollTo: () => {} }
}
