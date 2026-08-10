import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'

// Register plugins exactly once, in one module, and import gsap from here
// everywhere else. Registering inside every component works but makes it easy
// to forget one and get a silent no-op tween in a production build.
gsap.registerPlugin(ScrollTrigger, useGSAP)

export { gsap, ScrollTrigger, useGSAP }
