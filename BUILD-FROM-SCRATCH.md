# Building the Eternal homepage from zero — the line-by-line build log

This is the *microscopic* companion to `GUIDE.md`.

`GUIDE.md` explains **why** (the cloning method, the GSAP mental model).
This document is the **keystroke-level build log**: every command, every file, in
the order you actually type them, and for every block of code an explanation of

1. **the element** — what tag/DOM node exists and why,
2. **the position** — which CSS/Tailwind class puts it where, and what that class
   compiles to,
3. **the animation** — which property is tweened, from what to what, driven by
   what, and what breaks if you do it the obvious-but-wrong way.

Read it with the project open. Every heading is a commit-sized step: after each
one the app runs. Never write 300 lines and then look at the browser — you will
not know which line broke it.

## How to read the code blocks

- `▸ file: src/components/Hero.jsx` means *create or replace that file*.
- Code is shown **complete**, not as a diff, so you can always copy the whole
  file and be in a known-good state.
- After each file you get a `LINE-BY-LINE` section. Line numbers refer to that
  block.
- `⚠️` marks something that will silently not work if you skip it. There are
  about fifteen of these in the whole build and they are the actual content of
  this document — the rest is typing.

## Table of contents

| Step | What you build | New concept |
| --- | --- | --- |
| 0 | Mental model + folder plan | how a scroll site is assembled |
| 1 | Vite + React project | tooling |
| 2 | Dependencies | gsap, @gsap/react, lenis, tailwind v4 |
| 3 | `index.html`, fonts | the document shell |
| 4 | `index.css` design tokens | Tailwind v4 `@theme` |
| 5 | `src/lib/gsap.js` | registering plugins once |
| 6 | `App.jsx` skeleton | render order = animation order |
| 7 | `SmoothScroll.jsx` | Lenis ⇄ ScrollTrigger contract |
| 8 | `AnimatedText.jsx` | per-character hover, `contextSafe` |
| 9 | `Button.jsx` | composing the text effect |
| 10 | `Navbar.jsx` | `toggleClass` trigger, intro tween |
| 11 | `Hero.jsx` | split layout + mask reveal timeline |
| 12 | `Preloader.jsx` | gating, `ScrollTrigger.refresh()` |
| 13 | `TextDivider.jsx` | `toggleActions` |
| 14 | `WatchSequence.jsx` | canvas frame sequence + `pin` + `scrub` |
| 15 | `MoveWithIntention.jsx` | word split, scrubbed opacity |
| 16 | `CraftPanels.jsx` | per-item triggers, counting numbers |
| 17 | `WatchParts.jsx` | `clip-path` stage machine, position params |
| 18 | `FloatingWatch.jsx` | zero-height pinned overlay, `matchMedia` |
| 19 | `Priorities.jsx` | the landing zone |
| 20 | `Footer.jsx` | reuse |
| 21 | Assets | generating stand-ins |
| 22 | Debug + tune + ship | `markers`, refresh order, perf |

---

# Step 0 — The mental model before any code

## 0.1 What the page actually is

Strip the visuals and the homepage is nine stacked blocks in normal document
flow, plus two things that float outside the flow:

```
┌─ <Preloader/>        fixed, z-9999   ← covers everything, then leaves
├─ <Navbar/>           fixed, z-210    ← never scrolls away
│
│  ── normal flow starts ──
├─ 1 <Hero/>              100svh, split 50/50
├─ 2 <TextDivider/>       30–50svh, white band
├─ 3 <WatchSequence/>     100vh, PINNED for +300%  ← canvas
├─ 4 <MoveWithIntention/> ~70svh
├─ 5 <CraftPanels/>       3 × 100svh
├─ 6 <WatchParts/>        100svh, PINNED for +150%
├─ 7 <FloatingWatch/>     height: 0  (overlay, PINNED for +200%)
├─ 8 <Priorities/>        100svh, right half deliberately empty
└─ 9 <Footer/>            auto
```

Two ideas hide in that diagram and they are 80% of "how do people build these":

**Idea 1 — a pinned section buys scroll distance without buying page height.**
`pin: true` + `end: "+=300%"` means: freeze this 100vh section on screen, and
consume 300vh of scrolling while it is frozen. That scroll distance is the
*timeline* for whatever you animate inside. You are not animating "on scroll";
you are using scroll as a scrub bar.

**Idea 2 — an overlay that flies across sections must have zero height.**
`<FloatingWatch/>` sits between sections 6 and 8 in the DOM so it inherits that
scroll position, but its wrapper is `h-0`, so it adds nothing to the document.
Its child is `absolute` and pinned. That is why the watch can drift over the
parts section and land in the empty half of `<Priorities/>`.

## 0.2 The four animation patterns, and that is all there is

Everything on this page is one of these:

| Pattern | Where | Shape of the code |
| --- | --- | --- |
| **Entrance** — plays once, on its own clock | hero, preloader | `gsap.timeline().from(...)` |
| **On-enter reveal** — plays once, when scrolled into view | divider, craft copy | `+ scrollTrigger: { start, once/toggleActions }` |
| **Scrubbed** — progress is literally the scroll position | canvas frames, parts, floating watch | `+ scrollTrigger: { scrub, pin, end }` |
| **Interaction** — hover/click | nav links, buttons | prebuilt `paused: true` timeline, `.play()` / `.reverse()` |

If you can write those four by hand you can clone any site in this genre. The
rest of this document is 700 lines of doing exactly that, carefully.

## 0.3 The folder plan

Decide this now so imports never move:

```
eternal-clone/
├── index.html                 document shell + fonts
├── vite.config.js
├── public/                    served at "/" verbatim
│   ├── logo/                  svg marks we draw ourselves
│   ├── images/
│   │   ├── watch-frame-seq/   1.webp … 120.webp   (the scrub sequence)
│   │   ├── parts/             p1-s1 … p3-s3       (3 columns × 3 stages)
│   │   └── product/animated-watch.webp            (transparent PNG-ish hero object)
│   └── videos/                hero.mp4, craft-1..3.mp4
├── scripts/generate_assets.py generates all of the above
└── src/
    ├── main.jsx               React entry
    ├── index.css              tokens + the 6 global rules
    ├── App.jsx                section order
    ├── lib/gsap.js            registerPlugin, once
    ├── hooks/
    │   ├── useLenis.js        context + hook (no component!)
    │   └── useResponsive.js   media query for *layout*
    └── components/            one file per block in the diagram
```

⚠️ Rule to internalise now: **`public/` is copied as-is and referenced from the
root**. `src="/images/parts/p1-s1.webp"` — no import, no relative path, no
hashing. Anything you `import` from `src/` gets bundled and renamed, which is
useless for 120 files you address by number.

---

# Step 1 — Create the project

```bash
npm create vite@latest eternal-clone -- --template react
cd eternal-clone
npm install
npm run dev     # http://localhost:5173 — confirm the Vite logo renders
```

Then delete the demo so you start clean:

```bash
rm -f src/App.css src/assets/react.svg
```

Kill the dev server for the install step, restart it after Step 2, and leave it
running for the rest of the build. Vite hot-reloads every file you are about to
write.

> On Node 20.18 or older, install Vite 7 instead of 8 (`npm i -D vite@7
> @vitejs/plugin-react@5`). Vite 8 requires Node 20.19+/22.12+ and prints a
> version error. This project pins 7 for that reason.

---

# Step 2 — Dependencies, and what each one is for

```bash
npm i gsap @gsap/react lenis
npm i -D tailwindcss @tailwindcss/vite
npm i -D oxlint          # optional, fast linter
```

| Package | Role | Could you skip it? |
| --- | --- | --- |
| `gsap` | the animation engine + `ScrollTrigger` | no |
| `@gsap/react` | `useGSAP()` — a `useEffect` that auto-reverts animations | technically yes, and you will leak tweens on every hot reload |
| `lenis` | smooth/inertial scrolling | yes, but the scrubbed sections feel cheap without it |
| `tailwindcss` + `@tailwindcss/vite` | styling; v4 is configured **in CSS**, no `tailwind.config.js` | yes — plain CSS works, just verbose |

⚠️ `ScrollTrigger` ships inside the `gsap` package, but it is **not** registered
by default. Unregistered plugin = your `scrollTrigger: {...}` object is silently
ignored, no error. Step 5 fixes that in one place forever.

▸ file: `vite.config.js`

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
})
```

LINE-BY-LINE

- `react()` — JSX transform + React Fast Refresh.
- `tailwindcss()` — the v4 Vite plugin. It scans your source for class names and
  generates only the CSS you used. This is why there is no config file: the
  plugin reads `@theme` out of your CSS (Step 4).

---

# Step 3 — The document shell

▸ file: `index.html`

```html
<!doctype html>
<html lang="en" class="h-full antialiased">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Eternal — GSAP clone</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,200;1,300;1,400&family=Jost:wght@200;300;400;500;600&display=swap"
      rel="stylesheet"
    />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

LINE-BY-LINE

- **2** `class="h-full antialiased"` — `h-full` = `height:100%`. Needed so a
  child using `h-full` has something to be 100% *of*. `antialiased` =
  `-webkit-font-smoothing:antialiased`, which is what makes thin serif type on a
  dark background look like the original instead of chunky.
- **5** favicon lives in `public/favicon.svg`.
- **6** the viewport meta is not optional here: without it mobile Safari reports
  a 980px layout viewport and every `vw`-based font size in this build is wrong.
- **8–13** two fonts, chosen to match the original's pairing:
  - `Cormorant Garamond` → display serif, including *italic* (`ital,wght@1,...`)
    because the divider and eyebrow text are italic.
  - `Jost` → geometric sans for UI/body.
  `display=swap` renders fallback text immediately, then swaps.
  ⚠️ A font swap **changes text height**, which moves every ScrollTrigger
  start/end below it. That is one of the two reasons the preloader exists
  (Step 12).
- **16** React's mount point.
- **17** `type="module"` — Vite serves ESM directly in dev.

Two fonts, one weight range each. Resist adding more: every extra family is a
render-blocking request in front of an animation-heavy page.

---

# Step 4 — Global CSS and the design tokens

▸ file: `src/index.css`

```css
@import 'tailwindcss';

/* Tailwind v4 keeps design tokens in CSS, not a JS config.
   Anything declared here becomes a utility: --color-primary -> text-primary / bg-primary. */
@theme {
  --color-primary: #f2bf6f;
  --color-secondary: #f9e370;
  --color-background: #040707;
  --color-foreground: #ffffff;

  --font-display: 'Cormorant Garamond', ui-serif, Georgia, serif;
  --font-sans: 'Jost', ui-sans-serif, system-ui, sans-serif;
}

html,
body {
  background-color: var(--color-background);
  color: var(--color-foreground);
  /* The original hides horizontal overflow because several pinned layers
     translate outside the viewport during their scroll animations. */
  overflow-x: hidden;
}

body {
  font-family: var(--font-sans);
}

/* Lenis needs this so it can take over the scroll position. */
html.lenis,
html.lenis body {
  height: auto;
}
.lenis.lenis-smooth {
  scroll-behavior: auto !important;
}
.lenis.lenis-stopped {
  overflow: hidden;
}

::selection {
  background: var(--color-primary);
  color: #000;
}

@keyframes fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
.animate-fade-in {
  animation: fade-in 1.4s ease-out both;
}
```

LINE-BY-LINE

- **1** `@import 'tailwindcss'` — the v4 entry. Replaces the v3
  `@tailwind base/components/utilities` trio.
- **5–13 `@theme`** — this is the whole config. Declaring `--color-primary`
  *generates* `text-primary`, `bg-primary`, `border-primary`, `from-primary`,
  plus the opacity variants `text-primary/80`. Same for `--font-display` →
  `font-display`.
  These four hex values came straight off the original site (computed styles in
  DevTools). Sampling the real palette first is the cheapest fidelity win there
  is — layout mistakes read as "unfinished", wrong colours read as "fake".
- **19–21** `overflow-x: hidden` on the root. ⚠️ Required: `<FloatingWatch/>`
  translates a 55vw image by `xPercent: 25`, which sticks out past the right
  edge and would otherwise add a horizontal scrollbar.
  ⚠️ Never put `overflow: hidden` (both axes) or `overflow-y: hidden` here —
  that kills `position: sticky`, which is how ScrollTrigger's `pin` works, and
  every pinned section in this build dies with it.
- **28–37** the three Lenis rules, copied from its docs. `height:auto` lets Lenis
  own the scroll height; `scroll-behavior:auto !important` stops native smooth
  scrolling from fighting Lenis; `lenis-stopped` is what makes `lenis.stop()`
  actually lock the page.
- **45–55** one hand-written keyframe. Not everything needs GSAP — this fades in
  the preloader's "Enter" screen, which has no timing relationship to anything
  else. Choosing CSS for isolated one-shots keeps your GSAP timelines readable.

▸ file: `src/main.jsx` (Vite generated this; just confirm it)

```jsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

⚠️ **`StrictMode` double-invokes effects in development.** Every `useEffect` that
creates an animation runs twice, so a naive implementation ends up with two
ScrollTriggers on the same element, doubled `pin` spacers, and jumping scroll.
Do not remove StrictMode — it is telling you the truth about your cleanup. The
fix is `useGSAP`, which is introduced in Step 5 and used for every single
animation in this project.

---

# Step 5 — Register GSAP once

▸ file: `src/lib/gsap.js`

```js
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'

// Register plugins exactly once, in one module, and import gsap from here
// everywhere else. Registering inside every component works but makes it easy
// to forget one and get a silent no-op tween in a production build.
gsap.registerPlugin(ScrollTrigger, useGSAP)

export { gsap, ScrollTrigger, useGSAP }
```

LINE-BY-LINE

- **8** `registerPlugin` does two things: teaches the core about the plugin, and
  (importantly for bundlers) creates a real reference to it so tree-shaking
  cannot drop it. Registering `useGSAP` too silences GSAP's "plugin missing"
  warning in some setups and is harmless.
- **10** Re-exporting is the point of this file. From now on **every component
  imports from `../lib/gsap`, never from `'gsap'`**. That single convention
  makes the class of bug "this tween does nothing and logs nothing" impossible.

### `useGSAP` in one paragraph, because you will type it 15 times

```js
useGSAP(
  () => {
    /* create tweens/timelines/ScrollTriggers here */
  },
  { scope: rootRef, dependencies: [something] },
)
```

- It is `useLayoutEffect` wrapped in `gsap.context()`.
- Every animation created inside is recorded, and on cleanup (unmount, hot
  reload, dependency change) it is **reverted** — tweens killed, ScrollTriggers
  destroyed, inline styles removed. This is what makes StrictMode harmless.
- `scope: rootRef` means selector strings inside are resolved **within that
  element**, i.e. `'.hero-line'` is `rootRef.current.querySelectorAll('.hero-line')`.
  Scoped selectors are why you can reuse `.craft-reveal` in three panels without
  them colliding.
- `dependencies: []` behaves like `useEffect` deps: the block re-runs (after
  reverting) when they change. Used in Step 14 to build the canvas ScrollTrigger
  only after 120 images have decoded.
- Event handlers created *outside* the callback (a hover handler) must be wrapped
  in `contextSafe()` so their tweens also belong to the context. Step 8.

---

# Step 6 — `App.jsx`: the order is the animation

Write the skeleton now, with the sections commented out, and uncomment each as
you build it.

▸ file: `src/App.jsx` (final form — comment out imports you have not written yet)

```jsx
import { useEffect, useState } from 'react'
import { ScrollTrigger } from './lib/gsap'
import SmoothScroll from './components/SmoothScroll'
import { useLenis } from './hooks/useLenis'
import Preloader from './components/Preloader'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import TextDivider from './components/TextDivider'
import WatchSequence from './components/WatchSequence'
import MoveWithIntention from './components/MoveWithIntention'
import CraftPanels from './components/CraftPanels'
import WatchParts from './components/WatchParts'
import FloatingWatch from './components/FloatingWatch'
import Priorities from './components/Priorities'
import Footer from './components/Footer'

/**
 * SECTION ORDER MATTERS.
 *
 * <FloatingWatch /> is a zero-height pinned overlay that flies over the sections
 * *above* it and lands in the empty column of <Priorities />. Move it and the
 * flight path changes. Everything else is a normal document-flow section.
 */
function Page() {
  const { lenis } = useLenis()
  const [introDone, setIntroDone] = useState(false)

  // Reloading mid-page would leave every pinned trigger measured from the wrong
  // scroll position, so start from the top, always.
  useEffect(() => {
    window.history.scrollRestoration = 'manual'
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  useEffect(() => {
    if (!introDone) return
    lenis?.scrollTo(0, { immediate: true, force: true })
    const id = setTimeout(() => {
      ScrollTrigger.refresh()
      lenis?.resize()
    }, 400)
    return () => clearTimeout(id)
  }, [introDone, lenis])

  return (
    <div className="relative">
      {!introDone && <Preloader onComplete={() => setIntroDone(true)} />}
      <Navbar />
      <main>
        <Hero />
        <TextDivider />
        <WatchSequence />
        <MoveWithIntention />
        <CraftPanels />
        <WatchParts />
        <FloatingWatch />
        <Priorities />
        <Footer />
      </main>
    </div>
  )
}

export default function App() {
  return (
    <SmoothScroll>
      <Page />
    </SmoothScroll>
  )
}
```

LINE-BY-LINE

- **24 `function Page()` + 65 `App()`** — two components, on purpose. `App`
  renders the `<SmoothScroll>` provider; `Page` is *inside* it, so `Page` can
  call `useLenis()`. A context consumer cannot live in the same component that
  renders the provider. This is the smallest correct shape.
- **29–32** `scrollRestoration = 'manual'` + jump to top. Browsers restore your
  old scroll offset on reload. If you reload at 60% of the page, ScrollTriggers
  are created while the document is mid-flight and every `start`/`end` is
  measured against a layout that is still settling — pins engage late, the canvas
  starts on the wrong frame. Forcing the top makes the first measurement
  deterministic. ⚠️ Skipping this produces the single most confusing class of
  bug in scroll work: "it only breaks when I refresh".
- **35–43** after the preloader leaves: hard-reset Lenis to 0, wait 400ms for the
  curtain/layout to settle, then `ScrollTrigger.refresh()` (re-measure every
  trigger) and `lenis.resize()` (re-measure scroll height). The `setTimeout` is a
  deliberate "after the DOM has settled" beat; `requestAnimationFrame` is too
  early because the exit animation is still running.
- **47** `{!introDone && <Preloader/>}` — unmounting rather than hiding. The
  overlay is `fixed`, so it does not affect flow, but unmounting guarantees its
  `overflow:hidden` body lock and its images stop competing for bandwidth.
- **49 `<main>`** — the document-flow stack, in the exact order of the Step 0
  diagram.
- **56 `<FloatingWatch/>` position** — ⚠️ between `<WatchParts/>` and
  `<Priorities/>`. Its ScrollTrigger `start` is relative to *its own* position in
  the document; move the JSX line and the watch flies over different sections.

Order in JSX = order in the document = order of the scroll timeline. When you
clone a site, write this list *first*, from the DevTools element tree, before a
single animation.

---

# Step 7 — Smooth scrolling: the Lenis ⇄ ScrollTrigger contract

Two libraries both want to own "where is the page scrolled to". Lenis hijacks
the wheel and animates the scroll position; ScrollTrigger reads the scroll
position to compute progress. Wire them wrong and you get jitter, a one-frame
lag on every pin, or triggers that never update.

▸ file: `src/hooks/useLenis.js`

```js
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
```

LINE-BY-LINE

- **3** the context object lives here, not in the component file.
- **11–12** `?? { lenis: null, scrollTo: () => {} }` — a null-object default so a
  component used outside the provider (or during the very first render, before
  the Lenis instance exists) can still call `scrollTo()` without a guard at every
  call site.
- Why a separate file at all: React Fast Refresh only works when a module exports
  *only* components. Exporting `SmoothScroll` **and** `useLenis` from one file
  earns you `react(only-export-components)` from the linter and unreliable hot
  reloads. Split it once, forget about it.

▸ file: `src/components/SmoothScroll.jsx`

```jsx
import { useEffect, useRef, useState } from 'react'
import Lenis from 'lenis'
import { gsap, ScrollTrigger } from '../lib/gsap'
import { LenisContext } from '../hooks/useLenis'

/**
 * Lenis + ScrollTrigger have to agree on who owns the scroll position.
 * The contract is:
 *   1. Lenis is driven by GSAP's ticker (never its own requestAnimationFrame),
 *      so tweens and scroll updates happen in the same frame -> no jitter.
 *   2. ScrollTrigger.update() runs on every Lenis frame, otherwise triggers
 *      lag one frame behind the smoothed position.
 *   3. gsap.ticker.lagSmoothing(0) stops GSAP from "catching up" after a stall,
 *      which would otherwise make scrubbed timelines jump.
 */
export default function SmoothScroll({ children }) {
  const [lenis, setLenis] = useState(null)
  const lenisRef = useRef(null)

  useEffect(() => {
    const instance = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // expo.out
      smoothWheel: true,
      syncTouch: false,
    })
    lenisRef.current = instance
    setLenis(instance)

    instance.on('scroll', ScrollTrigger.update)

    const tick = (time) => instance.raf(time * 1000) // GSAP ticker is in seconds
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(tick)
      instance.destroy()
      lenisRef.current = null
      setLenis(null)
    }
  }, [])

  const scrollTo = (target, options) =>
    lenisRef.current?.scrollTo(target, { duration: 1.6, ...options })

  return (
    <LenisContext.Provider value={{ lenis, scrollTo }}>
      {children}
    </LenisContext.Provider>
  )
}
```

LINE-BY-LINE

- **17–18** the instance is held in **both** state and a ref, deliberately:
  - state → re-renders consumers once Lenis exists (so `Page`'s effect can run),
  - ref → gives `scrollTo` a stable, always-current handle without re-creating
    the callback on every render.
- **22 `duration: 1.1`** — how long Lenis takes to ease to the target offset.
  Higher = more floaty. Above ~1.5 the scrub on the canvas sequence starts to
  feel disconnected from the wheel.
- **23 `easing`** — that expression is exponential-out: fast start, long settle.
  It is the standard Lenis snippet and it matches the original's feel.
- **24 `smoothWheel: true`** — smooth the mouse wheel and trackpad.
- **25 `syncTouch: false`** — ⚠️ leave touch alone. Smoothing touch scroll fights
  the OS's own inertia and feels broken on iOS. The original does the same.
- **30 `instance.on('scroll', ScrollTrigger.update)`** — contract clause 2. Lenis
  moves the page, then tells ScrollTrigger to recompute. Without this line
  triggers still fire (native scroll events are still dispatched) but always one
  frame behind the smoothed position, which reads as "the pin is slightly late".
- **32–33** contract clause 1. GSAP's ticker gives us the frame time in
  **seconds**, Lenis's `raf()` wants **milliseconds** — hence `time * 1000`.
  Getting this wrong (passing seconds) makes Lenis think ~0ms elapsed each frame
  and scrolling appears frozen.
  Using GSAP's ticker instead of your own `requestAnimationFrame(raf)` loop means
  scroll updates and tween updates happen in the *same* frame, in a defined
  order. Two independent RAF loops = visible jitter on scrubbed animations.
- **34 `lagSmoothing(0)`** — by default, if a frame takes >500ms GSAP assumes the
  tab stalled and "adjusts" time to avoid a jump. For scroll-driven work that
  adjustment *is* the jump. Disable it.
- **36–41** cleanup: remove the ticker callback **before** destroying the
  instance (otherwise the next tick calls `raf` on a destroyed object).
- **43–44** `scrollTo` with a 1.6s default, spreadable per call. This is what the
  hero button uses: `scrollTo('#text-divider')`.
  ⚠️ Do not use `element.scrollIntoView()` or `window.scrollTo()` while Lenis is
  running — Lenis will fight it and drag you back. Always route programmatic
  scrolling through Lenis.

**Checkpoint.** Nothing is animated yet, but the page should already scroll with
inertia. If it does not: check that the three `.lenis*` CSS rules from Step 4 are
present, and that no ancestor has `overflow:hidden` on the Y axis.
---

# Step 8 — `AnimatedText`: the per-character hover swap

This is the smallest real animation on the page and it teaches three things you
need for everything else: **splitting text**, **prebuilt paused timelines**, and
**`contextSafe`**.

## 8.1 The effect, described physically

The label sits in a box with `overflow:hidden`. There are **two copies** of the
text stacked exactly on top of each other: a white one in flow, and a gold one
absolutely positioned over it. On hover both slide up by exactly their own
height: the white copy exits through the top of the box, the gold copy arrives
from below. Each character moves a fraction later than the one before it
(stagger), which is what makes it read as a mechanical roll rather than a slide.

```
        ┌───────────────┐  overflow-hidden
 before │ NEW EDITION   │  ← white copy, yPercent: 0
        └───────────────┘
          NEW EDITION      ← gold copy, yPercent: 100 (below, clipped)

        ┌───────────────┐
 after  │ NEW EDITION   │  ← gold copy, yPercent: 0
        └───────────────┘
          (white copy is at yPercent -100, above, clipped)
```

## 8.2 Why two copies instead of one

You could fade one copy to gold. It would look cheap: during the transition the
text is mid-colour and slightly translucent. Rendering the target state as a real
second DOM node means **nothing ever cross-fades** — at every instant you are
looking at fully-opaque text. That is the difference between "a hover effect" and
"a hover effect that feels expensive".

## 8.3 Why each character is its own `<span>`

You cannot transform part of a text node. `stagger` needs N separate elements.
So we split the string into `<span class="inline-block">` per character.

⚠️ `inline-block` is mandatory: `transform` does not apply to inline elements.
⚠️ Spaces must become `\u00A0` (non-breaking space) — a plain space inside an
`inline-block` span collapses and the words jam together.

▸ file: `src/components/AnimatedText.jsx`

```jsx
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
```

LINE-BY-LINE — the animation

- **25 `const { contextSafe } = useGSAP(...)`** — ⚠️ the key line. Handlers that
  create/control tweens live *outside* the `useGSAP` callback, so GSAP does not
  know they belong to this context. `contextSafe()` adopts them, so when the
  component unmounts or hot-reloads, anything those handlers started is reverted
  too. Without it: hover a link, edit a file, and the half-played timeline is
  orphaned with inline transforms stuck on the DOM.
- **27–28** the two layers are selected by `data-layer` attribute rather than a
  class, purely so the class attribute stays about styling. `> span` selects
  direct children only — the per-character spans.
- **33–37 the timeline**
  - `paused: true` → built at mount, played later.
  - `defaults: { ease, duration }` → applied to every child tween; write it once.
  - `.to(top, { yPercent: -100, stagger }, 0)` — `yPercent: -100` means "move up
    by 100% of *your own height*". That is the reason this works at every font
    size with no magic numbers.
  - `.fromTo(bottom, { yPercent: 100 }, { yPercent: 0, stagger }, 0)` — `fromTo`
    because the gold copy's resting position must be *below* the box, and that
    start state has to be set by GSAP (not CSS) so that `reverse()` returns to it
    exactly.
  - the trailing **`0`** on both is the *position parameter*: "insert this tween
    at 0 seconds", i.e. both run simultaneously. Without it the second tween
    would be appended after the first and the copies would swap in sequence.
  - `stagger: 0.015` → 15ms between characters. Over ~11 characters that is 165ms
    of spread. Larger values (0.05) look like a wave; this is a tight roll.
- **38 `{ scope: root, dependencies: [children] }`** — rebuild if the label text
  changes (different character count = different spans).
- **41–42** `play()` / `reverse()` — ⚠️ **not** a new tween per hover. If you write
  `onMouseEnter={() => gsap.to(top, {...})}` then flick the mouse in and out
  rapidly, you stack overlapping tweens on the same property and the letters end
  up at fractional offsets forever. `play`/`reverse` on one timeline is
  self-correcting: reversing mid-play just runs backwards from wherever it is.

LINE-BY-LINE — the elements and positioning

- **44–51 `letters(extra)`** — one function, called twice, so both copies are
  guaranteed to have identical geometry. `extra` is the only difference:
  `'text-primary'` (gold) on the bottom copy.
- **48 `key={`${char}-${i}`}`** — index in the key because characters repeat.
- **58 the wrapper classes**
  - `relative` → the containing block for the absolutely-positioned bottom layer.
  - `block` → an inline element cannot have a reliable height for `inset-0`.
  - `overflow-hidden` → **this is the mask**. Delete it and you see both copies
    sliding around outside the box. The entire effect is this one word.
  - `whitespace-nowrap` → a nav label must never wrap; if it did, the two copies
    could wrap differently and misalign.
  - `uppercase` + caller's `className` (size, tracking, colour).
- **59 `lineHeight: 1.15`** — set explicitly, inline, so the box height is exactly
  predictable. The default `normal` varies per font/browser, and since the mask
  height *is* the travel distance, an unpredictable line-height means an
  unpredictable animation.
- **61–63 top layer** — `relative block`: it is in flow and therefore defines the
  wrapper's height.
- **64–66 bottom layer** — `absolute inset-0 block`: `inset-0` is
  `top:0;right:0;bottom:0;left:0`, so it exactly overlays the top layer. It is
  removed from flow, so it contributes no height, which is why the box is exactly
  one line tall even though it contains two copies.

## 8.4 Extending it

Swap the axis for a different feel: `xPercent: 100 → 0` gives a horizontal wipe.
Or stagger `{ from: 'center' }` to have the letters roll outward from the middle.
Both are one-word changes because the DOM structure is doing the hard part.

---

# Step 9 — `Button`: composition, not a new animation

▸ file: `src/components/Button.jsx`

```jsx
import AnimatedText from './AnimatedText'

const VARIANTS = {
  solid: 'bg-primary text-black border-2 border-primary hover:bg-white hover:border-white',
  outlineWhite:
    'bg-transparent text-white border border-white/30 hover:border-white hover:bg-white/5',
  outlineBlack:
    'bg-transparent text-black border border-black/30 hover:border-black hover:bg-black/5',
}

export default function Button({
  label,
  onClick,
  href,
  variant = 'outlineWhite',
  className = '',
  type = 'button',
}) {
  const classes = `w-fit px-8 py-3 cursor-pointer inline-flex items-center justify-center
    overflow-hidden transition-all duration-700 ${VARIANTS[variant]} ${className}`

  const content = (
    <AnimatedText className="text-[3vw] md:text-[1.6vw] lg:text-[0.75vw] font-medium tracking-[0.25em]">
      {label}
    </AnimatedText>
  )

  return href ? (
    <a href={href} onClick={onClick} className={classes}>
      {content}
    </a>
  ) : (
    <button type={type} onClick={onClick} className={classes} aria-label={label}>
      {content}
    </button>
  )
}
```

LINE-BY-LINE

- **3–9 `VARIANTS`** — a lookup object instead of conditional class strings. Three
  looks, because the page has black-on-white sections (the divider) as well as
  white-on-black.
- **20 `overflow-hidden`** on the button too: the inner `AnimatedText` already
  masks, but the button has a border and the mask must respect it.
- **21 `transition-all duration-700`** — the *border/background* change is plain
  CSS on `:hover`, while the *text* is GSAP. Mixing is correct: CSS transitions
  are perfect for simple state changes with no sequencing; GSAP is for anything
  staggered, timeline-based, or scroll-driven. Do not reach for GSAP to change a
  border colour.
- **24 the sizes** `text-[3vw] md:text-[1.6vw] lg:text-[0.75vw]` — viewport-relative
  type, which is how the original scales. `0.75vw` at 1920px ≈ 14px.
  `tracking-[0.25em]` is the wide luxury letter-spacing; it is doing more for the
  "expensive" feel than any animation on the page.
- **29–35** renders `<a>` when `href` is given, `<button>` otherwise. Same look,
  correct semantics, and the hero can pass `onClick` with
  `event.preventDefault()` to hand the navigation to Lenis instead.

---

# Step 10 — `Navbar`: an intro tween and a scroll-driven class

Two patterns here: a one-shot entrance, and the cheapest possible
"change appearance after scrolling" implementation.

▸ file: `src/components/Navbar.jsx`

```jsx
import { useRef, useState } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsap'
import AnimatedText from './AnimatedText'

const LEFT_LINKS = ['New Edition', "Men's", "Women's"]
const RIGHT_LINKS = ['Our Universe', 'Time', 'Accessories']

export default function Navbar() {
  const root = useRef(null)
  const [open, setOpen] = useState(false)

  useGSAP(
    () => {
      // Intro: drop the bar in after the preloader curtain leaves.
      gsap.from(root.current, { yPercent: -100, duration: 1, ease: 'power3.out', delay: 0.2 })

      // Scroll state: solid background once we are past the first viewport.
      // `toggleClass` on a ScrollTrigger is the cheapest way to do this --
      // no React state, no re-render on every scroll frame.
      ScrollTrigger.create({
        start: 'top top-=80',
        end: 'max',
        toggleClass: { targets: root.current, className: 'nav-scrolled' },
      })
    },
    { scope: root },
  )

  const linkClass =
    'text-[3.2vw] md:text-[1.6vw] xl:text-[0.72vw] font-medium tracking-[0.22em] text-white'

  return (
    <nav
      ref={root}
      className="fixed top-0 left-0 z-210 w-full px-4 py-4 transition-colors duration-500
                 md:px-8 lg:px-16 xl:px-24 [&.nav-scrolled]:bg-black/70 [&.nav-scrolled]:backdrop-blur-md"
    >
      <div className="flex w-full items-center justify-between">
        <div className="hidden flex-1 items-center justify-end gap-10 xl:flex">
          {LEFT_LINKS.map((label) => (
            <a key={label} href="#text-divider" className="py-1">
              <AnimatedText className={linkClass}>{label}</AnimatedText>
            </a>
          ))}
        </div>

        <a href="#top" className="shrink-0 px-6 xl:px-12">
          <img
            src="/logo/eternal-white.svg"
            alt="Eternal"
            className="h-auto w-[38vw] md:w-[22vw] xl:w-[9vw]"
          />
        </a>

        <div className="hidden flex-1 items-center justify-start gap-10 xl:flex">
          {RIGHT_LINKS.map((label) => (
            <a key={label} href="#priorities" className="py-1">
              <AnimatedText className={linkClass}>{label}</AnimatedText>
            </a>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
          aria-expanded={open}
          className="flex size-10 flex-col items-center justify-center gap-1.5 xl:hidden"
        >
          <span
            className={`block h-px w-6 bg-white transition-transform duration-300 ${
              open ? 'translate-y-[3.5px] rotate-45' : ''
            }`}
          />
          <span
            className={`block h-px w-6 bg-white transition-transform duration-300 ${
              open ? '-translate-y-[3.5px] -rotate-45' : ''
            }`}
          />
        </button>
      </div>

      {/* Mobile sheet. Height animation is CSS here on purpose: not every
          transition needs GSAP, and grid-template-rows keeps it a11y-friendly. */}
      <div
        className={`grid overflow-hidden transition-[grid-template-rows] duration-500 xl:hidden ${
          open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
        }`}
      >
        <ul className="flex min-h-0 flex-col gap-5 pt-8 pb-4">
          {[...LEFT_LINKS, ...RIGHT_LINKS].map((label) => (
            <li key={label}>
              <a href="#text-divider" onClick={() => setOpen(false)}>
                <AnimatedText className="text-[4.5vw] tracking-[0.22em] text-white md:text-[2.4vw]">
                  {label}
                </AnimatedText>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}
```

LINE-BY-LINE — the animation

- **15 `gsap.from(root.current, { yPercent: -100, ... })`**
  - `from` (not `to`): the element's **final** state is what you wrote in CSS, and
    GSAP animates *from* the offset state to it. This is the single most useful
    habit in entrance work — if JS never runs, the page is still correct and
    visible. Build with `from`, not `to` + an opacity-0 CSS default.
  - `yPercent: -100` → starts one full bar-height above its position, slides down.
  - `delay: 0.2` → gives the preloader curtain a head start.
- **21–25 `ScrollTrigger.create({ toggleClass })`** — no tween at all. A
  ScrollTrigger is allowed to exist purely to toggle a class.
  - `start: 'top top-=80'` reads as "when the **top of the trigger element**
    reaches **80px above the top of the viewport**". No `trigger` is given, so it
    defaults to the whole viewport/document — effectively "once you have scrolled
    80px".
  - `end: 'max'` → stay active until the very bottom of the page.
  - `toggleClass: { targets, className }` → adds the class while active, removes
    it when not.
  - ⚠️ Why not React state? `onUpdate: () => setScrolled(...)` re-renders the
    component on scroll frames. At 120fps with Lenis that is a re-render storm for
    a background colour. Class toggling never touches React.

LINE-BY-LINE — the elements and positioning

- **33–36 `<nav>`**
  - `fixed top-0 left-0 w-full` → pulled out of flow, pinned to the viewport.
  - `z-210` → above every section (`<WatchParts/>` uses `z-120`, `<FloatingWatch/>`
    `z-100`). Pick a z-scale early and write it down, or you will spend an hour
    wondering why a pinned overlay covers the menu.
  - `px-4 md:px-8 lg:px-16 xl:px-24` → the responsive gutter used on every section
    in this build. Consistency here is most of what makes a clone look "designed".
  - `transition-colors duration-500` → the CSS half of the scroll-state effect.
  - `[&.nav-scrolled]:bg-black/70 [&.nav-scrolled]:backdrop-blur-md` → Tailwind
    arbitrary-variant syntax: "when this element also has `.nav-scrolled`, apply
    these". The GSAP trigger adds the class; CSS does the visual work.
- **38 the row** `flex items-center justify-between`.
- **39 / 55 the two link groups** `hidden xl:flex` + `flex-1` and mirrored
  `justify-end` / `justify-start` → the classic centred-logo nav: two equal
  flexible groups pushing their content *toward* the middle, with the logo
  `shrink-0` between them so it never compresses.
- **47–53 the logo** `w-[38vw] md:w-[22vw] xl:w-[9vw]` — huge on phones, small on
  desktop, because on desktop it shares the row with six links.
- **63–80 the burger** — two 1px lines; `translate-y-[3.5px] rotate-45` and its
  mirror form the X. `h-px w-6` = 1px tall, 24px wide. Half of `gap-1.5` (6px) is
  3px, plus the 0.5px line centre = 3.5px, which is why that oddly specific number
  makes the lines meet exactly.
- **85–88 the mobile sheet** — `grid` + `grid-rows-[0fr] → [1fr]` with
  `transition-[grid-template-rows]`. This animates to the content's *natural*
  height without measuring anything in JS (the old `max-height: 9999px` hack) and
  without `display:none` (which would hide the links from assistive tech
  abruptly). `min-h-0` on the `<ul>` is required for the `0fr` row to actually
  collapse.

---

# Step 11 — `Hero`: the split screen and the mask-reveal timeline

## 11.1 The layout, before any animation

Desktop: two halves — copy on the left, video on the right.
Mobile: stacked, **video on top**, copy below.

That mobile order is why the container is `flex-col-reverse`:

```
flex-col-reverse   →  DOM order [copy, media] renders as [media, copy] vertically
lg:flex-row        →  at ≥1024px it becomes a row, DOM order restored
```

Writing the copy first in the DOM (so it is first for screen readers and for
LCP), then flipping the *visual* order with flexbox, is the correct way round.

▸ file: `src/components/Hero.jsx`

```jsx
import { useRef } from 'react'
import { gsap, useGSAP } from '../lib/gsap'
import { useLenis } from '../hooks/useLenis'
import Button from './Button'

export default function Hero() {
  const root = useRef(null)
  const { scrollTo } = useLenis()

  useGSAP(
    () => {
      // A plain (non-scroll) entrance timeline. Everything is a `from` tween so
      // the markup stays in its final state -- if JS fails the page still reads.
      gsap
        .timeline({ defaults: { ease: 'power3.out' }, delay: 0.25 })
        .from('.hero-icon', { scale: 0.6, opacity: 0, duration: 1 })
        .from('.hero-line', { yPercent: 120, opacity: 0, duration: 1, stagger: 0.12 }, '-=0.6')
        .from('.hero-rule', { scaleX: 0, transformOrigin: 'left center', duration: 0.9 }, '-=0.7')
        .from('.hero-sub', { y: 24, opacity: 0, duration: 0.8 }, '-=0.6')
        .from('.hero-cta', { y: 20, opacity: 0, duration: 0.7 }, '-=0.5')
        .from('.hero-media', { opacity: 0, scale: 1.08, duration: 1.4 }, 0)
    },
    { scope: root },
  )

  return (
    <section id="top" ref={root} className="h-svh">
      <div className="flex h-full w-full flex-col-reverse items-center justify-center lg:flex-row">
        <div className="flex h-1/2 w-full flex-col items-center justify-center gap-4 bg-black lg:h-full lg:w-1/2 lg:gap-8 lg:pl-[10vw]">
          <img
            src="/logo/icon-gold.svg"
            alt=""
            className="hero-icon size-[10vw] md:size-[8vw] lg:size-[6vw]"
          />

          <div className="mx-auto flex flex-col items-center gap-4 text-center lg:w-[80%]">
            {/* Each line lives in its own overflow-hidden box so the text can
                slide in from *below its own baseline* -- a "mask reveal". */}
            <h1 className="font-display text-[7.5vw] leading-tight tracking-wider text-white uppercase md:text-[6vw] lg:text-[3.25vw]">
              <span className="block overflow-hidden">
                <span className="hero-line block">Welcome to the</span>
              </span>
              <span className="block overflow-hidden">
                <span className="hero-line block whitespace-nowrap">World of Eternal.</span>
              </span>
            </h1>
            <div className="hero-rule h-0.5 w-full bg-zinc-800" />
            <p className="hero-sub text-[4vw] leading-[1.6] tracking-[0.2rem] text-white/70 md:text-[2.5vw] lg:text-[1.25vw]">
              Time, Perfected Forever.
            </p>
          </div>

          <div className="hero-cta mt-4">
            <Button
              label="Discover Eternal"
              onClick={(event) => {
                event.preventDefault()
                scrollTo('#text-divider')
              }}
            />
          </div>
        </div>

        <div className="hero-media h-1/2 w-full lg:h-full lg:w-1/2">
          <video
            src="/videos/hero.mp4"
            poster="/images/watch-frame-seq/1.webp"
            autoPlay
            muted
            loop
            playsInline
            className="pointer-events-none h-full w-full object-cover"
          />
        </div>
      </div>
    </section>
  )
}
```

LINE-BY-LINE — the timeline (this is the pattern to memorise)

- **15 `gsap.timeline({ defaults: { ease: 'power3.out' }, delay: 0.25 })`**
  - `defaults` — every child tween inherits this ease. Write the ease once.
  - `delay: 0.25` — the whole sequence starts a quarter second late so it does not
    collide with the preloader exit.
  - `power3.out` — decelerating, strong. This is *the* ease for entrances: fast
    arrival, soft landing. `power2.out` is gentler, `expo.out` is more dramatic.
- **16 `.from('.hero-icon', { scale: 0.6, opacity: 0, duration: 1 })`** — the
  selector string is resolved against `scope: root`, so it means "the
  `.hero-icon` inside this hero". Scaling *up* from 0.6 while fading in reads as
  "arriving toward the viewer".
- **17 `.from('.hero-line', { yPercent: 120, opacity: 0, stagger: 0.12 }, '-=0.6')`**
  - `yPercent: 120` — each line starts 120% of its own height *below* its
    position and slides up. Because the parent has `overflow-hidden`, you never
    see it outside the box: it emerges from its own baseline. **This is the mask
    reveal**, and it is the highest-value trick in the whole document. 120 rather
    than 100 so the descenders (the "f" tail) are also fully clear at the start.
  - `stagger: 0.12` — two lines, 120ms apart.
  - **`'-=0.6'`** — the position parameter as a *relative offset*: start this
    tween 0.6s **before** the previous one ends, i.e. overlap them. This is how
    you get a sequence that flows instead of ticking. The vocabulary:

    | Position arg | Meaning |
    | --- | --- |
    | *(omitted)* | after everything so far ends |
    | `0` | at the very start (parallel) |
    | `1.5` | at 1.5s absolute |
    | `'-=0.6'` | 0.6s before the end of the previous tween (overlap) |
    | `'+=0.3'` | 0.3s gap after the previous tween |
    | `'<'` | at the *start* of the previous tween |
    | `'myLabel'` | at a named label |

- **18 `.from('.hero-rule', { scaleX: 0, transformOrigin: 'left center' })`** — a
  line drawing itself. `scaleX` from 0 with a left origin = it grows rightward.
  ⚠️ Animate `scaleX`, never `width`: scale is composited on the GPU, width
  triggers layout on every frame.
- **19–20** `y: 24, opacity: 0` — a plain small rise for the subtitle and CTA.
  Note `y` (pixels) here, not `yPercent`: these are not masked, so the distance
  should be a small fixed nudge, not proportional to the element.
- **21 `.from('.hero-media', { opacity: 0, scale: 1.08, duration: 1.4 }, 0)`** —
  position `0`, so the video's slow scale-*down* from 1.08 to 1 runs underneath the
  entire text sequence. A long, slow background move plus quick foreground moves
  is a depth cue.

LINE-BY-LINE — the elements and positioning

- **28 `<section id="top" className="h-svh">`**
  - `id="top"` → the logo link target.
  - `h-svh` = `height: 100svh`, the **small** viewport height. ⚠️ Use `svh` (or
    `dvh`) rather than `vh` for full-screen sections: on mobile, `100vh` is the
    height *without* the browser chrome, so a `100vh` hero is taller than the
    visible area and everything below starts off-screen.
- **29** `flex h-full w-full flex-col-reverse items-center justify-center lg:flex-row`
  — the split described in 11.1.
- **30 the copy half** — `h-1/2 w-full` on mobile (half the hero, full width) →
  `lg:h-full lg:w-1/2` (full height, half width) on desktop.
  `lg:pl-[10vw]` pushes the text off the left edge so it sits optically centred in
  its half rather than mathematically centred. `gap-4 lg:gap-8` — tighter
  spacing on phones.
- **39–46 the `<h1>`** — the mask structure, which is worth reading twice:

  ```
  <h1>                                      ← font size / colour live here
    <span class="block overflow-hidden">    ← THE MASK, one per line
      <span class="hero-line block">…</span>← THE MOVER, animated by GSAP
  ```

  Three rules: the mask must be `block` (inline elements have no reliable box),
  the mask must be **exactly one line tall** (hence a wrapper per line, not one
  around the whole heading), and the mover must be `block` so `yPercent` resolves
  against its own full line height.
  `whitespace-nowrap` on line 2 keeps "World of Eternal." unbroken — if it wrapped
  inside a one-line mask, the second half would be permanently clipped.
- **47 `hero-rule h-0.5 w-full bg-zinc-800`** — `h-0.5` = 2px. A real element, so
  it can be scaled.
- **48–50** `tracking-[0.2rem]` and `text-white/70`: the `/70` is Tailwind's
  opacity shorthand → `rgb(255 255 255 / 0.7)`.
- **64–74 the media half** — `object-cover` makes the video fill the box while
  keeping its aspect ratio (cropping the overflow).
  `autoPlay muted loop playsInline` — ⚠️ all four are required for autoplay to
  actually happen: browsers only autoplay muted video, and iOS additionally
  requires `playsInline` or it opens fullscreen.
  `poster` shows frame 1 of the sequence while the video buffers.
  `pointer-events-none` so the video never eats a click.

**Checkpoint.** You now have a nav and a hero that animate in on load. This is
already the hardest *conceptual* material in the entrance category — the rest of
the page reuses `from`, masks, staggers and position parameters.

---

# Step 12 — `Preloader`: buying yourself a clean first measurement

This looks like decoration. It is actually load-order engineering.

Three real jobs:

1. **Measurement.** Pinned ScrollTriggers compute `start`/`end` when they are
   created. If fonts are still swapping and images still arriving, `end: '+=300%'`
   is computed against a layout that is about to change. The gate gives you one
   defined moment to call `ScrollTrigger.refresh()` on the final layout.
2. **Gesture.** Browsers block audio until a user interaction, and the original
   site has ambient sound. A click satisfies that.
3. **Cosmetics.** Hides the first-paint flash of a page whose animations are
   mid-initialisation.

▸ file: `src/components/Preloader.jsx`

```jsx
import { useEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsap'
import Button from './Button'

/** Assets worth blocking the intro for. Everything else can stream in later. */
const CRITICAL_ASSETS = [
  '/images/product/animated-watch.webp',
  '/images/parts/p1-s1.webp',
  '/images/parts/p2-s1.webp',
  '/images/parts/p3-s1.webp',
  '/images/watch-frame-seq/1.webp',
  '/images/watch-frame-seq/60.webp',
  '/images/watch-frame-seq/120.webp',
]

export default function Preloader({ onComplete }) {
  const root = useRef(null)
  const [progress, setProgress] = useState(0)
  const [ready, setReady] = useState(false)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    let loaded = 0
    const total = CRITICAL_ASSETS.length
    const bump = () => {
      loaded += 1
      setProgress(Math.round((loaded / total) * 100))
      if (loaded >= total) setReady(true)
    }
    CRITICAL_ASSETS.forEach((url) => {
      const img = new Image()
      img.onload = bump
      img.onerror = bump
      img.src = url
    })
    // Never trap the visitor behind a hung request.
    const bail = setTimeout(() => {
      setProgress(100)
      setReady(true)
    }, 6000)
    return () => {
      clearTimeout(bail)
      document.body.style.overflow = ''
    }
  }, [])

  const { contextSafe } = useGSAP({ scope: root })

  const enter = contextSafe(() => {
    setLeaving(true)
    gsap
      .timeline({
        onComplete: () => {
          document.body.style.overflow = ''
          onComplete?.()
          // Layout just changed (the overlay left the flow) -> re-measure.
          requestAnimationFrame(() => ScrollTrigger.refresh())
        },
      })
      .to('.preloader-content', { opacity: 0, y: -40, duration: 0.6, ease: 'power2.inOut' })
      .to('.preloader-curtain', { yPercent: -100, duration: 1.1, ease: 'expo.inOut' }, '-=0.25')
  })

  return (
    <div
      ref={root}
      className="fixed inset-0 z-9999 flex items-center justify-center overflow-hidden bg-black"
      aria-hidden={leaving}
    >
      <div className="preloader-curtain absolute inset-0 bg-black" />

      <div className="preloader-content relative z-10 flex flex-col items-center gap-10 px-6 text-center">
        <img src="/logo/icon-gold.svg" alt="" className="w-12 opacity-80" />

        {ready ? (
          <div className="animate-fade-in flex flex-col items-center gap-10">
            <h2 className="font-display max-w-[18ch] text-[8vw] leading-tight text-white lg:text-[3vw]">
              “Every second is a battlefield. Conquer it.”
            </h2>
            <Button label="Enter Experience" onClick={enter} className="px-16! py-4!" />
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <p className="font-display text-primary text-[12vw] leading-none lg:text-[4vw]">
              {String(progress).padStart(3, '0')}
            </p>
            <p className="text-[0.65rem] tracking-[0.4em] text-white/40 uppercase">
              Preparing the experience
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
```

LINE-BY-LINE — the loading logic

- **6–14 `CRITICAL_ASSETS`** — seven files, not all 130. You are gating on "the
  things that would visibly pop in", plus three probe frames (1/60/120) of the
  sequence so the connection is warm. Gating on 120 frames would mean a ten-second
  preloader; the sequence has its own loader (Step 14).
- **23** `document.body.style.overflow = 'hidden'` — lock scrolling while the
  overlay is up.
- **26–30 `bump`** — a closure over a plain `let loaded` counter rather than
  state, because several images can complete in the same tick and `setProgress(p
  => p+1)` batching would make the percentage wrong.
- **31–36** `new Image(); img.src = url` — the canonical preload. Setting `src`
  starts the fetch; the browser caches and **decodes** it, so when the real
  `<img>` renders it appears instantly.
- **33–34** `onload` *and* `onerror` both call `bump`. ⚠️ A 404 must not stall the
  counter at 85% forever.
- **38–41 the 6s bail-out** — after six seconds, proceed regardless. Any gate you
  build must have one of these. Users on bad connections should see a site, not a
  spinner.
- **43–46 cleanup** — restore `overflow` even if the component unmounts by another
  path, and clear the timer.

LINE-BY-LINE — the exit animation

- **48 `const { contextSafe } = useGSAP({ scope: root })`** — note there is **no
  callback**. This form of `useGSAP` exists purely to create a context and hand
  you `contextSafe`, for components whose only animation is triggered by an event.
- **50–61 the exit timeline**
  - `.to('.preloader-content', { opacity: 0, y: -40 })` — the text leaves first,
    drifting upward.
  - `.to('.preloader-curtain', { yPercent: -100 }, '-=0.25')` — then the black
    panel slides up off the screen, starting 0.25s before the text finishes.
    `yPercent: -100` on a full-screen element = exactly one viewport up.
  - `ease: 'expo.inOut'` on the curtain: slow start, violent middle, slow finish.
    For a large object crossing the whole screen, `inOut` is right; `out` would
    look like it was yanked.
  - **`onComplete`** does three things in order: unlock scrolling, tell the parent
    the intro is done (which unmounts this component), and then
    `requestAnimationFrame(() => ScrollTrigger.refresh())` — ⚠️ the refresh must
    happen *after* the browser has painted the new layout, hence the RAF. Refresh
    re-measures every trigger against the now-final document.
- **65 `z-9999`** and `fixed inset-0` — above everything, covering everything.
- **66 `aria-hidden={leaving}`** — once it starts leaving it is decoration; hide it
  from assistive tech.
- **69 the curtain** is a *separate* absolutely-positioned element from the
  content, because they animate independently (content fades, curtain slides).
  One element cannot do both cleanly.
- **74–90** the two states: a zero-padded counter (`padStart(3,'0')` → `007`,
  which is a small detail that makes it feel engineered), then the quote + Enter
  button, faded in with the CSS keyframe from Step 4.
- **80 `className="px-16! py-4!"`** — Tailwind v4's important modifier is a
  *trailing* `!` (v3 used a leading one). This overrides the button's default
  padding.

---

# Step 13 — `TextDivider`: `toggleActions`, the on-enter reveal

The smallest scroll-triggered animation in the build, and the right place to learn
`start` syntax.

▸ file: `src/components/TextDivider.jsx`

```jsx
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
          <span className="divider-line block font-extralight italic">Engineered</span>
        </span>
        <span className="block overflow-hidden">
          <span className="divider-line block font-extralight italic">WristWatch</span>
        </span>
      </h2>
    </section>
  )
}
```

LINE-BY-LINE

- **15** the same mask reveal as the hero, but with a `scrollTrigger`. Identical
  tween, different clock. That is the whole idea: **the animation and its trigger
  are orthogonal.**
- **20–26 the trigger**
  - `trigger: root.current` — the element whose position is watched.
  - `start: 'top 80%'` — the syntax is `"<trigger point> <viewport point>"`:
    "when the **top** of the trigger reaches **80% down** the viewport". Since
    the section is entering from the bottom, this fires while it is still
    partly below the fold, so the text is already moving as it becomes visible.

    | `start` value | Fires when |
    | --- | --- |
    | `'top bottom'` | the element's top touches the bottom of the screen (first pixel visible) |
    | `'top 80%'` | its top is 80% down the screen |
    | `'top center'` | its top reaches the middle |
    | `'top top'` | its top hits the top of the screen (used for pins) |
    | `'center center'` | its middle reaches the middle |
    | `'bottom bottom'` | it is fully scrolled past |

  - `toggleActions: 'play none none reverse'` — four slots:
    **onEnter, onLeave, onEnterBack, onLeaveBack**.
    So: play going down, do nothing when it leaves the top, do nothing coming
    back down into it, reverse when scrolling back up past the start. Result: the
    text re-hides if you scroll up, and replays on the way down.
    Alternatives: `'play none none none'` (play once, never undo — but no `once`
    optimisation), or `once: true` (play once and **kill the trigger**, cheapest).
    ⚠️ `toggleActions` is ignored entirely when `scrub` is set — scrub means
    progress *is* scroll position, so there is nothing to "toggle".
- **35 the height** `h-[30svh] lg:h-[50svh]` — deliberately not full-screen: it is
  a breath between two full-height sections.
- **35 `bg-white text-black`** — the colour inversion. The section above is black
  and the canvas below is white; without this band the transition would look like
  a rendering bug. Cloning is as much about noticing *these* decisions as about
  the animations.
- **39–48** three masks, three movers, `stagger: 0.1`. Mixed weights and italics
  (`font-light`, `font-extralight italic`) copied from the original — typographic
  contrast inside one heading is the cheapest luxury signal in the whole design.
---

# Step 14 — `WatchSequence`: the scroll-scrubbed canvas image sequence

The signature effect. This is the one people think requires WebGL or video. It is
120 WebP files and eleven lines of GSAP.

## 14.1 The mechanism in four sentences

1. Pin a full-screen `<canvas>` for 300% of the viewport height.
2. Preload and decode all 120 frames into an array of `Image` objects.
3. Tween a plain JS object from `{frame: 0}` to `{frame: 119}` with `scrub`.
4. On every update, draw `images[Math.round(state.frame)]` to the canvas.

Nothing is animated in the DOM at all. GSAP animates a **number**; you paint.

## 14.2 Why not the obvious approaches

| Approach | Why it fails |
| --- | --- |
| `<img src>` swapping per frame | the browser decodes on the main thread *during* scroll → stutter. Canvas draws pre-decoded bitmaps. |
| a `<video>` + `currentTime = progress` | seeking is not frame-accurate, keyframe-dependent, and janky on Safari. Every Apple-style page uses frames for this reason. |
| 120 stacked `<img>` + opacity | 120 composited layers; memory and paint cost explode. |
| CSS `animation-timeline: scroll()` | genuinely good, but no cross-browser support yet and no `pin` equivalent. |

## 14.3 Frame budget

The original uses 119 frames; we use 120 (1-indexed files `1.webp … 120.webp`).
For a 300vh scroll distance that is one frame per ~25px of scroll at a 1000px
viewport — smooth. Cutting to 60 frames halves the payload and is visibly
steppier on fast scrolls; 240 is invisible improvement and double the bytes.
Keep each frame under ~40KB (WebP, quality ~80, sized to the largest viewport you
target, not to 4K).

▸ file: `src/components/WatchSequence.jsx`

```jsx
import { useEffect, useRef, useState } from 'react'
import { gsap, useGSAP } from '../lib/gsap'

const FRAME_COUNT = 120
const framePath = (index) => `/images/watch-frame-seq/${index + 1}.webp` // 1-indexed files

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
          end: '+=300%', // 3 extra viewports of scroll drive the 120 frames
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
```

## LINE-BY-LINE — the loader (lines 14–43)

- **10 `images = useRef([])`** — a ref, not state. Writing 120 decoded images into
  state would trigger 120 re-renders and React would deep-compare a huge array for
  nothing. Only the *boolean* "are we ready" belongs in state.
- **15 `let alive = true`** + **40 `alive = false`** in cleanup — the classic async
  guard. StrictMode mounts, unmounts and remounts; without this you write into a
  dead component's ref and start 120 duplicate requests.
- **16 `BATCH = 10`** and the loop — ⚠️ **do not fire 120 requests at once.** HTTP/2
  will happily accept them and then deliver them all slowly and out of order, so
  frame 1 might arrive last. Ten at a time means the early frames (which the user
  sees first) are complete within a few hundred milliseconds.
- **22–32 the per-image promise** — resolves on `onload` *or* `onerror`. A missing
  file leaves a hole in `images.current` (a sparse array), which `render()` handles
  by simply skipping (`if (!img) return`), leaving the previous frame on screen.
  Graceful degradation instead of a deadlocked `Promise.all`.
- **34–35** progress is updated per batch, not per image — twelve state updates
  total instead of 120.
- **37 `setLoaded(true)`** — this flips the `dependencies` of the `useGSAP` below,
  which is how the ScrollTrigger gets built at the right moment. ⚠️ Creating the
  pin before the frames exist means it measures a section containing an empty
  canvas, and the whole pin geometry is wrong.

## LINE-BY-LINE — the canvas plumbing (lines 45–80)

- **47 the guard** — `useGSAP` runs on mount too (when `loaded` is false); bail out
  until we have both the flag and the refs.
- **51 `getContext('2d', { alpha: false })`** — an opaque canvas. The compositor can
  skip blending it with what is behind → measurably cheaper per frame. Correct
  here because we fill the whole surface with white anyway.
- **57–67 `resize()`** — the retina story, which is the number one reason people's
  canvas sequences look blurry:
  - `canvas.width/height` = the **backing store** in device pixels.
  - the CSS size (`h-full w-full`) = the **display** size in CSS pixels.
  - On a 2× display these must differ by 2×, or the browser upscales a
    half-resolution bitmap.
  - `ctx.setTransform(dpr, 0, 0, dpr, 0, 0)` then lets you keep drawing in CSS
    pixel coordinates.
  - ⚠️ **Assigning `canvas.width` resets the entire 2D context state**, including
    the transform. That is why `setTransform` comes *after* the size assignment.
    Getting this order wrong is a silent 1× render on retina.
  - `Math.min(dpr, 2)` — a 3× phone would need 9× the fill rate for no perceptible
    gain. Cap it.
- **70–79 `render(index)`** — `object-fit: cover` implemented by hand, because a
  canvas has no `object-fit`:
  - `scale = Math.max(width/img.width, height/img.height)` — `max` = cover (fill,
    crop overflow). Use `Math.min` for `contain` (fit, letterbox).
  - the draw offsets `(width - w)/2, (height - h)/2` centre the overflow.
  - the `fillRect` first is the "clear" step. ⚠️ Skipping it leaves the previous
    frame visible around the edges of anything transparent or smaller.
- **81–82** `resize(); render(0)` — paint frame 1 immediately so the section is
  never blank before the first scroll event.

## LINE-BY-LINE — the tween (lines 84–98) — the important eleven lines

```js
const state = { frame: 0 }
const tween = gsap.to(state, {
  frame: FRAME_COUNT - 1,
  ease: 'none',
  scrollTrigger: {
    trigger: section,
    start: 'top top',
    end: '+=300%',
    pin: true,
    scrub: 0.5,
    invalidateOnRefresh: true,
    onUpdate: () => render(Math.round(state.frame)),
  },
})
```

- **`gsap.to(state, ...)`** — GSAP animates **any** object property, not just DOM.
  Here the "animation" is a counter going 0 → 119. This decoupling (tween a
  number, react in `onUpdate`) is the single most reusable GSAP idea: use it for
  counters, SVG path offsets, WebGL uniforms, audio volume, Lottie frames.
- **`ease: 'none'`** — ⚠️ mandatory for scrubbed sequences. The scroll position is
  already the timing function; adding an ease means the frames speed up and slow
  down relative to your wheel, which feels like lag.
- **`start: 'top top'`** — pin exactly when the section's top reaches the top of
  the viewport, i.e. when it perfectly fills the screen.
- **`end: '+=300%'`** — the total scroll length of the trigger, measured **from the
  start**, as a percentage of the **viewport height**. So 3 extra screens of
  scrolling are consumed while pinned, and those 3 screens map onto frames 0→119.
  This is your only speed dial: `+=600%` = the same 120 frames spread over twice
  the scrolling (slow, luxurious); `+=150%` = twice as fast (frantic).
- **`pin: true`** — ScrollTrigger fixes the trigger element in place for the
  duration, and inserts a "pin spacer" element of the same height into the flow so
  nothing below jumps. Look at the DOM in DevTools while pinned: your section is
  wrapped in a `div.pin-spacer` and given `position: fixed`. Understanding that is
  what makes the pinning bugs make sense.
- **`scrub: 0.5`** — tie progress to scroll, with 0.5s of catch-up smoothing.
  - `scrub: true` → locked 1:1 to the scroll position, mechanical, no lag.
  - `scrub: <number>` → takes that many seconds to ease toward the target
    progress. Numbers between 0.3 and 1 feel expensive. Above ~1.5 it drifts.
  - With Lenis already smoothing the scroll, 0.5 is plenty.
- **`invalidateOnRefresh: true`** — on refresh, throw away the recorded start/end
  *values* and re-read them. Needed for anything whose numbers depend on viewport
  size (here `+=300%`).
- **`onUpdate`** — fires on every progress change. `Math.round` because
  `state.frame` is fractional and array indices are not.
- **⚠️ Note what is *not* here:** no `markers: true`. Add it while developing (see
  Step 22) — it draws the start/end lines on screen and turns pin debugging from
  guesswork into reading.

- **100–105 the resize listener** — on window resize, re-measure the canvas and
  redraw the *current* frame (not frame 0). ScrollTrigger refreshes itself on
  resize; the canvas backing store is our own responsibility.
- **108–111 cleanup** — `useGSAP` reverts the tween and its ScrollTrigger
  automatically, so only the manual `window` listener strictly needs removing.
  `tween.kill()` is belt-and-braces and harmless.
- **113 `dependencies: [loaded]`** — build the trigger when, and only when, the
  frames are ready.

## LINE-BY-LINE — the markup (lines 116–133)

- **117 `<section className="relative h-screen w-full overflow-hidden bg-white">`**
  - `h-screen` (100vh) here rather than `svh`: this section is pinned, so it is
    only ever seen while filling the viewport, and `vh` is what the pin geometry
    expects.
  - `relative` → containing block for the absolute canvas and overlays.
  - `bg-white` → matches the frames' background so any sub-pixel gap is invisible.
- **118 the canvas** `absolute inset-0 block h-full w-full` — fills the section.
  `block` because a canvas is `inline` by default, which leaves a few pixels of
  baseline gap under it.
- **120–127 the loading overlay** — rendered only while `!loaded`, `z-50` over the
  canvas, with a CSS-only spinner: a circle with a 2px border whose top segment is
  transparent (`border-t-transparent`), spun by Tailwind's `animate-spin`.
- **129–133 the "Scroll" hint** — `absolute bottom-8 left-1/2 -translate-x-1/2` is
  the standard horizontal-centre idiom for absolutely positioned elements: move to
  the 50% line, then shift back by half your own width.

## 14.4 Tuning table for this section

| Symptom | Dial |
| --- | --- |
| animation feels too fast | raise `end` (`+=400%`) |
| feels laggy / disconnected | lower `scrub` (0.3) or set `true` |
| visible stepping between frames | more frames, or shorten `end` |
| blurry on a retina laptop | the `dpr` / `setTransform` order in `resize()` |
| blank canvas until first scroll | you removed the initial `render(0)` |
| pin jumps by a few pixels when engaging | add `anticipatePin: 1` |
| section overlaps the one below | `pinSpacing` (default `true`) was disabled |

---

# Step 15 — `MoveWithIntention`: word-level split and a scrubbed opacity wash

A quiet section, but it introduces **scrubbing a normal timeline** (not a pin) and
the free alternative to GSAP's paid `SplitText` plugin.

▸ file: `src/components/MoveWithIntention.jsx`

```jsx
import { useRef } from 'react'
import { gsap, useGSAP } from '../lib/gsap'

/**
 * Word-by-word scrubbed reveal.
 *
 * Splitting on spaces in JSX is the free alternative to GSAP's SplitText
 * plugin. It is enough for word-level effects; you only need SplitText for
 * per-character work on wrapping, multi-line copy.
 */
export default function MoveWithIntention() {
  const root = useRef(null)
  const body =
    'Time is your most valuable asset, wear it with purpose. Every second matters. This watch is built for those who appreciate detail, value time, and move with intention.'

  useGSAP(
    () => {
      gsap
        .timeline({
          scrollTrigger: {
            trigger: root.current,
            start: 'top 75%',
            end: 'bottom 60%',
            scrub: 1, // tie progress to scroll, with 1s of smoothing
          },
        })
        .from('.intention-title span', {
          yPercent: 110,
          opacity: 0,
          stagger: 0.15,
          ease: 'power2.out',
        })
        .from(
          '.intention-word',
          { opacity: 0.12, stagger: 0.05, ease: 'none', duration: 0.6 },
          '-=0.3',
        )
    },
    { scope: root },
  )

  return (
    <section
      ref={root}
      className="bg-background flex min-h-[70svh] flex-col items-center justify-center px-6 py-24 text-center"
    >
      <h2 className="intention-title font-display mb-8 text-4xl tracking-tight text-white uppercase md:text-6xl lg:text-[4vw]">
        <span className="block overflow-hidden">Move With</span>
        <span className="block overflow-hidden">Intention</span>
      </h2>
      <p className="text-primary/80 mx-auto text-lg leading-relaxed font-light md:text-xl lg:w-[60%] lg:text-[1.5vw]">
        {body.split(' ').map((word, i) => (
          <span key={`${word}-${i}`} className="intention-word inline-block">
            {word}&nbsp;
          </span>
        ))}
      </p>
    </section>
  )
}
```

LINE-BY-LINE

- **13–14** the copy as a plain string constant, so the split logic stays in the
  JSX and the text stays editable in one place.
- **19–25 a scrubbed trigger with no pin** — the important variation. Progress runs
  from `start` to `end` as the section crosses the viewport, and nothing is frozen.
  - `start: 'top 75%'` → begins when the section's top is three-quarters down the
    screen.
  - `end: 'bottom 60%'` → finishes when the section's **bottom** reaches 60% down
    the screen. Using `bottom` for the end (rather than `+=...`) ties the animation
    to the element's own length, which is what you want for a text block whose
    height varies with viewport width.
  - `scrub: 1` → one second of smoothing. Generous, because this is a soft effect
    and slight lag reads as elegance here rather than as latency.
- **27–32 the title** — the mask reveal again, but note the selector:
  `'.intention-title span'` targets the two `<span class="block overflow-hidden">`
  wrappers directly. Here the mask *is* the mover, which is fine because the parent
  `<h2>` clips nothing and the spans are the only line boxes. Cheaper markup when
  you do not need a separate mask.
- **33–37 the word wash** — `.from('.intention-word', { opacity: 0.12 })`. Read the
  direction carefully: the words start at **12% opacity** and animate **to** their
  natural 100% (`from` = "come from this state"). With `stagger: 0.05` and a
  scrubbed parent, dragging the scroll wheel pulls a wave of brightness across the
  paragraph, left to right, word by word. This is the effect everyone wants and it
  is one `from` with a stagger.
  - `ease: 'none'` on the individual words so the wave front moves at constant
    speed; the *stagger* is what creates the shape, not the ease.
  - `'-=0.3'` overlaps it slightly with the title.
- **44–45 the section box** — `min-h-[70svh]` (not fixed height) plus `py-24`, so
  long copy can grow instead of overflowing. `bg-background` is the token from Step
  4 (`#040707`) — going back to near-black after the white canvas section.
- **51 `text-primary/80`** — body copy in 80% gold. On a near-black background,
  pure gold at full opacity vibrates; 80% settles it.
- **52–56 the split** — `body.split(' ')` → one `inline-block` span per word, each
  followed by `&nbsp;`.
  ⚠️ Both details are load-bearing: `inline-block` so `opacity`/transform apply and
  the browser still wraps between spans, and `&nbsp;` because the whitespace
  *between* JSX expressions is dropped, so without it the words run together.
  Downside of the naive split: a word can no longer break mid-word, and per-*character*
  effects on wrapping text need real line-aware splitting — that is when you buy
  `SplitText`.

---

# Step 16 — `CraftPanels`: per-item triggers and counting numbers

Three alternating panels. Two new patterns: **one trigger per repeated element**
(not one for the group), and **animating text content**.

▸ file: `src/components/CraftPanels.jsx`

```jsx
import { useRef } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsap'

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
      // Per-panel copy reveal. gsap.utils.toArray + forEach is the standard way
      // to give every repeated block its own ScrollTrigger.
      gsap.utils.toArray('.craft-panel').forEach((panel) => {
        gsap
          .timeline({
            scrollTrigger: { trigger: panel, start: 'top 65%', once: true },
            defaults: { ease: 'power3.out', duration: 0.9 },
          })
          .from(panel.querySelectorAll('.craft-reveal'), { y: 40, opacity: 0, stagger: 0.12 })
          .from(panel.querySelector('.craft-rule'), { scaleX: 0, transformOrigin: 'left center' }, 0)
      })

      // Counting numbers: tween a proxy object and write the rounded value into
      // textContent. GSAP has no "text" plugin need here -- onUpdate is enough.
      gsap.utils.toArray('.craft-stat-value').forEach((el) => {
        const target = Number(el.dataset.value)
        const proxy = { value: 0 }
        gsap.to(proxy, {
          value: target,
          duration: 1.6,
          ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 85%', once: true },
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
              onLoadedMetadata={() => ScrollTrigger.refresh()}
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
                    <span className="text-[2.6vw] tracking-[0.2em] text-zinc-500 uppercase md:text-[1.6vw] lg:text-[0.7vw]">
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
```

LINE-BY-LINE — data-driven markup

- **4–38 `PANELS`** — content as data, markup as a loop. Not decoration: it means
  the animation code can say "for every `.craft-panel`" and stay correct when you
  add a fourth. Every clone should be built this way; you will discover the
  original is too (their JSON is usually visible in the page source).
- **`reversed`** flips which side the video is on.

LINE-BY-LINE — one trigger per panel (lines 47–56)

- **47 `gsap.utils.toArray('.craft-panel')`** — converts a selector (or NodeList, or
  array) into a real array so you can `forEach`. Inside a scoped `useGSAP`, the
  selector is scoped to the root.
- **⚠️ Why a loop and not one timeline for all three**: a single trigger on the
  container would fire once, when the container enters — and the container is three
  screens tall, so panels 2 and 3 would have animated invisibly, off-screen, long
  before you reached them. **One repeated block = one trigger.** This is the most
  common structural mistake in scroll pages.
- **50 `{ trigger: panel, start: 'top 65%', once: true }`** — `once: true` plays and
  then **kills** the ScrollTrigger. Right for content reveals: no reason to keep
  computing, and re-animating text as the user scrolls back up is annoying.
- **53 `panel.querySelectorAll('.craft-reveal')`** — an explicit DOM query rather
  than a selector string, because we are already inside a `forEach` over panels and
  need "the reveals *of this panel*". Both work; being explicit here is clearer.
- **54 `.from(panel.querySelector('.craft-rule'), { scaleX: 0 }, 0)`** — position
  `0`, so the rule draws itself simultaneously with the text rising, not after it.

LINE-BY-LINE — counting numbers (lines 60–75)

- **61 `Number(el.dataset.value)`** — the target comes from a `data-value` attribute
  rather than from JS state. This keeps the animation code generic: it counts
  *anything* wearing `.craft-stat-value`, and the markup owns the numbers.
- **62–63 `const proxy = { value: 0 }`; `gsap.to(proxy, {...})`** — the same
  "animate a plain object" pattern as the canvas sequence. GSAP cannot tween
  `textContent`; it can tween a number, and you can write that number into the DOM.
- **66 `start: 'top 85%'`, `once: true`** — a bit later than the copy reveal, so the
  numbers start rolling after the block has settled.
- **68–72 `onUpdate`** — assemble prefix + rounded value + suffix.
  - `Math.round` because you never want `28,799.4` on screen.
  - `toLocaleString('en-US')` gives `28,800` with a thousands separator. Small
    detail, large credibility.
  - the suffixes let the same mechanism produce `100%`, `72h`, `18k Gold`, `10 ATM`.
- **⚠️ Do not** tween `duration` per digit or use a `setInterval`. A single 1.6s
  `power2.out` tween is what makes it decelerate into the final value like a
  mechanical counter.

LINE-BY-LINE — layout and the video refresh

- **84 `grid min-h-svh grid-cols-1 lg:grid-cols-2`** — stacked on mobile, two
  columns on desktop. `min-h-svh` (not `h-svh`) so long copy grows the panel
  instead of overflowing it.
- **88–91 `lg:order-first` / `lg:order-last`** — the alternation. Grid/flex `order`
  changes the *visual* position without touching the DOM, so the copy is always
  before the video for screen readers and the source stays uniform.
- **93–94 ⚠️ `onLoadedMetadata={() => ScrollTrigger.refresh()}`** — the bug this
  prevents is worth understanding. A `<video>` has *no intrinsic height* until its
  metadata loads. Before that the browser guesses; after it, the element resizes,
  the panel gets taller, and **every ScrollTrigger start/end below it on the page
  is now wrong** — the parts section pins late, the floating watch flies to the
  wrong place. `refresh()` re-measures everything. The same applies to any image
  without explicit dimensions, web fonts, and lazily-injected content.
- **95–97 `ref={(el) => { if (el) el.playbackRate = 1.5 }}`** — a ref callback used
  as a tiny imperative escape hatch; `playbackRate` is not a React prop. 1.5× makes
  slow footage feel deliberate.
- **102 `grayscale-[0.35] transition-all duration-1000 hover:grayscale-0`** — 35%
  desaturated at rest, full colour on hover over a full second. CSS, not GSAP,
  because it is a single property with no sequencing.
- **106 the `bg-black/20` scrim** — a 20% black overlay over the video so white text
  stays legible regardless of the frame underneath. `pointer-events-none` so it
  does not block the hover.
- **109 the copy column** — `flex flex-col justify-center` vertically centres the
  block; `border-b border-white/5 lg:border-none` gives mobile a hairline
  separation between stacked panels that desktop does not need.
- **125–130 the stat spans** — note the initial text content is `0`, so before the
  animation (or with JS disabled) the markup is still valid, and the
  `data-prefix`/`data-suffix` attributes travel with the element.
---

# Step 17 — `WatchParts`: a `clip-path` stage machine on a pinned section

Three columns; each column shows three images in sequence (blueprint → exploded →
finished). While the section is pinned, the stages wipe over each other.

## 17.1 The stack, physically

Each column is a `relative` box containing three `absolute inset-0` layers:

```
z-20  .part-s3   finished    clipPath: inset(100% 0% 0% 0%)   ← fully hidden
z-10  .part-s2   exploded    clipPath: inset(100% 0% 0% 0%)   ← fully hidden
z-0   .part-s1   blueprint   clipPath: inset(0% 0% 0% 0%)     ← fully visible
```

`inset()` takes four insets — **top, right, bottom, left** — measured inward from
the element's own box:

| value | meaning |
| --- | --- |
| `inset(0% 0% 0% 0%)` | nothing clipped → fully visible |
| `inset(100% 0% 0% 0%)` | clipped 100% from the **top** → invisible, and it will reveal *downward* |
| `inset(0% 0% 100% 0%)` | clipped 100% from the **bottom** → invisible, having disappeared *upward* |

So the transition is: tween `s2` from `inset(100% 0 0 0)` to `inset(0)` — it wipes
in from the top — while tweening `s1` to `inset(0 0 100% 0)` — it wipes out toward
the top. Both move in the same direction at the same speed, so it reads as one
sheet sliding away to expose the next.

## 17.2 Why `clip-path` and not opacity

- **No translucency.** Cross-fading two watch photos gives you a ghost frame in
  the middle where both are half-visible. A wipe means at every instant every
  pixel belongs to exactly one image.
- **Compositable.** `clip-path` animates on the compositor thread (hence
  `will-change-[clip-path]`), unlike `height` or `clip` (deprecated).
- **Directional.** The reveal has a direction, which you can match to the scroll
  direction. That is what sells "the scroll is driving this".

▸ file: `src/components/WatchParts.jsx`

```jsx
import { useRef } from 'react'
import { gsap, useGSAP } from '../lib/gsap'

const PARTS = [
  { id: 1, chapter: '01', label: 'Movement' },
  { id: 2, chapter: '02', label: 'Bezel' },
  { id: 3, chapter: '03', label: 'Case' },
]

export default function WatchParts() {
  const root = useRef(null)

  useGSAP(
    () => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: root.current,
          start: 'top top',
          end: '+=150%',
          pin: true,
          pinSpacing: true,
          scrub: 1,
          invalidateOnRefresh: true,
          anticipatePin: 1, // avoids a 1-frame jump when the pin engages
        },
      })

      const SHOW = 'inset(0% 0% 0% 0%)'
      const HIDE_UP = 'inset(0% 0% 100% 0%)' // clipped away toward the top

      tl.to('.part-s2', { clipPath: SHOW, duration: 1, ease: 'none' }, 0)
        .to('.part-s1', { clipPath: HIDE_UP, duration: 1, ease: 'none' }, 0)
        .to('.part-s3', { clipPath: SHOW, duration: 1, ease: 'none' }, 1)
        .to('.part-s2', { clipPath: HIDE_UP, duration: 1, ease: 'none' }, 1)
        .to('.part-label', { opacity: 1, y: 0, duration: 0.5, stagger: 0.08 }, 0)
        .to('.part-chapter', { opacity: 0.5, duration: 0.5, stagger: 0.08 }, 0.2)
    },
    { scope: root },
  )

  return (
    <section
      ref={root}
      className="relative z-120 h-svh overflow-hidden bg-black will-change-transform"
    >
      <div className="grid h-full w-full grid-cols-1 lg:grid-cols-3">
        {PARTS.map((part) => (
          <div key={part.id} className="relative h-[33.33svh] lg:h-full">
            <div
              className="part-s1 absolute inset-0 bg-[#CFCFCF] will-change-[clip-path]"
              style={{ clipPath: 'inset(0% 0% 0% 0%)' }}
            >
              <img
                src={`/images/parts/p${part.id}-s1.webp`}
                alt={`${part.label} blueprint`}
                className="h-full w-full object-contain"
              />
            </div>

            <div
              className="part-s2 absolute inset-0 z-10 bg-zinc-900 will-change-[clip-path]"
              style={{ clipPath: 'inset(100% 0% 0% 0%)' }}
            >
              <img
                src={`/images/parts/p${part.id}-s2.webp`}
                alt={`${part.label} exploded`}
                className="h-full w-full object-contain"
              />
            </div>

            <div
              className="part-s3 absolute inset-0 z-20 bg-black will-change-[clip-path]"
              style={{ clipPath: 'inset(100% 0% 0% 0%)' }}
            >
              <img
                src={`/images/parts/p${part.id}-s3.webp`}
                alt={`${part.label} finished`}
                className="h-full w-full object-contain"
              />
            </div>

            <div className="absolute bottom-4 left-1/2 z-30 -translate-x-1/2 text-center lg:bottom-12">
              <p className="part-chapter font-display text-primary mb-1 text-sm opacity-0">
                {part.chapter}
              </p>
              <h3 className="part-label translate-y-4 text-lg font-light tracking-[0.3em] text-white uppercase opacity-0 md:text-xl">
                {part.label}
              </h3>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
```

LINE-BY-LINE — the trigger (lines 15–26)

- **17 `trigger: root.current`, 18 `start: 'top top'`** — pin when the section fills
  the screen, same as the canvas.
- **19 `end: '+=150%'`** — 1.5 viewports of scroll for two stage transitions.
  Shorter than the canvas because there are only two events, not 120 frames.
- **21 `pinSpacing: true`** (the default, written explicitly for teaching) —
  ScrollTrigger inserts a spacer of `end - start` height so the sections below stay
  where they belong. ⚠️ Set it to `false` only when you *want* the next section to
  slide over the pinned one, and then expect to fix overlaps by hand.
- **22 `scrub: 1`** — one second of smoothing. Slower than the canvas's 0.5 because
  a wipe is a big, slow gesture.
- **24 `anticipatePin: 1`** — ⚠️ fixes a real artefact. When you scroll fast, the
  browser can paint one frame *after* the pin point but *before* ScrollTrigger has
  applied `position: fixed`, which shows up as a one-frame jump. `anticipatePin`
  makes it engage slightly early. Add it to every fast-scrolled pin.

LINE-BY-LINE — the timeline (lines 28–36) — read the position parameters

```js
tl.to('.part-s2', { clipPath: SHOW,    ... }, 0)   // stage 2 wipes IN     at t=0
  .to('.part-s1', { clipPath: HIDE_UP, ... }, 0)   // stage 1 wipes OUT    at t=0
  .to('.part-s3', { clipPath: SHOW,    ... }, 1)   // stage 3 wipes IN     at t=1
  .to('.part-s2', { clipPath: HIDE_UP, ... }, 1)   // stage 2 wipes OUT    at t=1
  .to('.part-label',   { opacity: 1, y: 0, stagger: 0.08 }, 0)
  .to('.part-chapter', { opacity: 0.5,     stagger: 0.08 }, 0.2)
```

- The trailing `0` / `1` / `0.2` are **absolute positions in seconds** on this
  timeline. Because the timeline is scrubbed, absolute seconds become *fractions of
  the scroll distance*: the timeline is 2s long, so `t=0…1` is the first half of the
  150% scroll and `t=1…2` is the second half. **This is the cleanest way to think
  about scrubbed choreography: build the timeline in seconds, let scrub map it onto
  distance.**
- Pairing "in" and "out" at the *same* position is what makes the two layers move
  as one sheet. Off by even 0.1s and you get a flash of the layer behind.
- **`ease: 'none'`** everywhere, for the same reason as the canvas: the scroll is
  the timing function.
- **Each selector matches three elements** (one per column) because the selectors
  are scoped to the section, so `.part-s2` is all three columns' stage 2. They move
  in perfect unison — which is the design. Add `stagger: 0.1` to those tweens and
  the columns cascade instead; try both.
- **35–36 the labels** — `opacity` and `y` (from the classes `opacity-0
  translate-y-4`) tween *to* their visible state, staggered by column, with the
  chapter numbers 0.2s behind. These are `.to()` tweens because the resting state in
  the markup is the *hidden* one.

LINE-BY-LINE — the layout

- **41–44 the section** — `h-svh overflow-hidden bg-black`, plus:
  - `z-120` — above `<FloatingWatch/>`'s `z-100`, so the watch flies *behind* this
    section. Z-order is choreography here, not styling.
  - `will-change-transform` — a hint that this element will be transformed (pinning
    applies transforms/fixed positioning), which lets the browser promote it to its
    own layer up front instead of mid-scroll.
- **45 the grid** `grid-cols-1 lg:grid-cols-3` and **47** each column
  `h-[33.33svh] lg:h-full` — on mobile the three columns stack, each a third of the
  screen tall, so the whole set still fits in one pinned viewport. That is the
  responsive answer for this section: don't reflow the animation, reflow the boxes.
- **49–52 layer 1** — `absolute inset-0` to fill the column, an explicit
  `bg-[#CFCFCF]` behind the blueprint (`object-contain` leaves letterboxing, and a
  colour matching the artwork hides it), and:
  - **⚠️ `style={{ clipPath: 'inset(0% 0% 0% 0%)' }}` as an inline style, not a
    class.** GSAP interpolates between two `inset()` values by parsing the numbers.
    If the start value is missing (or is `none`, the CSS default), there is nothing
    to interpolate from and you get a hard jump on the first frame. **Always set the
    initial `clip-path` explicitly**, either inline as here or with `gsap.set()`.
    Writing `inset(0% 0% 0% 0%)` rather than `inset(0)` also keeps the *shape* of
    the value identical at both ends, which is the safest thing to hand a parser.
  - `will-change-[clip-path]` → promote it to a composited layer.
- **60 / 71 layers 2 and 3** — identical except `z-10` / `z-20` and the initial
  `inset(100% 0% 0% 0%)` (hidden above).
- **83–90 the caption block** — `absolute bottom-4 left-1/2 -translate-x-1/2 z-30`:
  centred at the bottom, above all three image layers. `tracking-[0.3em]` again for
  the luxury feel. Both elements carry `opacity-0` in the markup so they cannot
  flash before the timeline runs.

## 17.3 Variations worth trying tonight

| Change | Effect |
| --- | --- |
| `HIDE_UP` → `'inset(0% 0% 0% 100%)'` | stages wipe out to the left instead of up |
| add `stagger: 0.12` to the s2/s3 tweens | columns cascade instead of moving together |
| `end: '+=300%'` | the same choreography, half the speed |
| positions `0` and `1` → `0` and `0.8` | the second transition starts before the first fully finishes |

---

# Step 18 — `FloatingWatch`: a zero-height pinned overlay

The hardest layout in the build. The watch appears to fly *over* the sections
above it and settle into the empty right half of `<Priorities/>`.

## 18.1 The three-element structure, and why each one exists

```jsx
<div  ref={root}      className="relative z-100 h-0">        {/* 1 spacer-less anchor */}
  <section ref={pinTarget} className="absolute top-0 h-screen w-full pointer-events-none">
                                                             {/* 2 the pinned element */}
    <div ref={mover}  className="absolute top-1/2 …">        {/* 3 the animated element */}
      <img … />
```

1. **`h-0` wrapper** — its only job is to occupy a *position* in the document flow
   without occupying any *height*. The overlay's ScrollTrigger start is measured
   from here, i.e. from between `<WatchParts/>` and `<Priorities/>`. Give this
   element a height and you punch a gap into the page.
2. **the pinned `<section>`** — `absolute` (so, again, no flow impact) and
   `h-screen` so pinning has a full viewport to fix. `pointer-events-none` so a
   full-screen invisible overlay never eats clicks on the content behind it.
3. **the `mover`** — the element GSAP translates.

⚠️ **Rule: never pin and tween the same element.** ScrollTrigger implements `pin`
by writing `position/transform` onto the pinned node. If your tween also writes
`transform` there, the two fight, and the symptom is bizarre — the element drifts,
snaps back, or vanishes. Pin the parent, animate the child. Memorise this; it is
the single most common "GSAP is broken" report on their forum.

▸ file: `src/components/FloatingWatch.jsx`

```jsx
import { useRef } from 'react'
import { gsap, useGSAP } from '../lib/gsap'

export default function FloatingWatch() {
  const root = useRef(null)
  const pinTarget = useRef(null)
  const mover = useRef(null)

  useGSAP(
    () => {
      // gsap.matchMedia is the responsive primitive: each block is built when the
      // query matches and fully reverted when it stops matching.
      const mm = gsap.matchMedia()

      mm.add({ isMobile: '(max-width: 1023px)', isDesktop: '(min-width: 1024px)' }, (context) => {
        const { isMobile } = context.conditions

        // Centre the element on its own height once, so the y values below are
        // measured from the middle of the image rather than its top edge.
        gsap.set(mover.current, { yPercent: -50 })

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: pinTarget.current,
            start: isMobile ? 'top center' : 'top bottom',
            end: isMobile ? '+=60%' : '+=200%',
            scrub: 1,
            pin: true,
            pinSpacing: true,
            // Pinned overlays are measured LAST so the sections they float over
            // have their final heights first.
            refreshPriority: -1,
            invalidateOnRefresh: true,
          },
        })

        tl.fromTo(
          mover.current,
          { y: isMobile ? '-150vh' : '-200vh', xPercent: isMobile ? 0 : 25 },
          { y: isMobile ? '-52vh' : '-88vh', xPercent: isMobile ? 0 : 8, duration: 1, ease: 'power3.out' },
        ).to(mover.current, { rotate: isMobile ? 0 : -12, duration: 1, ease: 'none' }, 0)

        return () => tl.kill()
      })

      return () => mm.revert()
    },
    { scope: root },
  )

  return (
    <div ref={root} className="relative z-100 h-0">
      <section
        ref={pinTarget}
        className="pointer-events-none absolute top-0 h-screen w-full select-none"
      >
        <div
          ref={mover}
          className="absolute top-1/2 right-0 left-0 mx-auto flex size-[100vw] transform-gpu items-center justify-center xl:right-0 xl:left-auto xl:mx-0 xl:size-[55vw]"
        >
          <img
            src="/images/product/animated-watch.webp"
            alt="Eternal watch"
            className="h-full w-full object-contain drop-shadow-[0_40px_80px_rgba(0,0,0,0.7)]"
          />
        </div>
      </section>
    </div>
  )
}
```

LINE-BY-LINE — `gsap.matchMedia`

- **13 `const mm = gsap.matchMedia()`** and **15 `mm.add({...}, (context) => {...})`**
  - The object form registers **named** conditions. Inside, `context.conditions`
    gives you booleans (`isMobile`, `isDesktop`), so one callback handles both
    breakpoints with ternaries instead of two near-duplicate blocks.
  - The callback runs when a condition **starts** matching, and the function it
    returns runs when it **stops** — so resizing across 1024px tears down the
    desktop timeline (reverting all inline styles) and builds the mobile one.
  - **⚠️ Why not `useMediaQuery` + React state?** Because a re-render does not undo
    the inline transforms GSAP already wrote, nor kill the old ScrollTrigger and its
    pin spacer. `matchMedia` reverts. Use React media queries for *what to render*;
    use `gsap.matchMedia` for *what to animate*.
- **20 `gsap.set(mover.current, { yPercent: -50 })`** — `set` is an instant tween
  (duration 0). Combined with the CSS `top-1/2`, this is the "centre me on my own
  height" idiom: `top: 50%` puts the element's *top edge* at the middle, then
  `yPercent: -50` pulls it back by half its own height. Doing the centring here,
  once and separately, means the `y` values in the timeline are pure motion — you
  are not mixing "where the origin is" with "how far it travels".
  ⚠️ It also means the timeline must animate `y` and never `yPercent`: they
  compose into the same `translate`, so mixing them on one element makes the maths
  unreadable. Different units, different jobs.
- **24 `trigger: pinTarget.current`** — the trigger is the *pinned* element itself,
  whose position is that of the `h-0` wrapper.
- **25 `start: isMobile ? 'top center' : 'top bottom'`**
  - desktop `'top bottom'` — begin as soon as the overlay's top touches the bottom
    of the viewport, i.e. as early as possible, so the watch has a long approach.
  - mobile `'top center'` — later, so the shorter flight is not wasted off-screen.
- **26 `end: '+=200%'` / `'+=60%'`** — the flight length. Desktop gets two
  viewports of travel; mobile 0.6 because phones have less patience and less GPU.
- **31 `refreshPriority: -1`** — ⚠️ subtle and important. On `ScrollTrigger.refresh()`
  all triggers re-measure, in creation order by default. This overlay's start
  position depends on the **final** heights of every section above it. A negative
  priority means "measure me last", after the canvas and parts pins have settled
  their spacers. Symptom of getting this wrong: the watch lands correctly on first
  load but is 300px off after a resize or a video finishes loading.
- **32 `invalidateOnRefresh: true`** — recompute the `vh`-based `from`/`to` values on
  refresh, because they depend on viewport height.

LINE-BY-LINE — the flight path (lines 36–40)

```js
tl.fromTo(
  mover.current,
  { y: '-200vh', xPercent: 25 },              // start: two screens above, right of centre
  { y: '-88vh',  xPercent: 8, ease: 'power3.out' },  // end: settled into place
).to(mover.current, { rotate: -12, ease: 'none' }, 0)  // and rotate throughout
```

- **`fromTo`** rather than `from`/`to`, because both ends of an overlay's path are
  arbitrary — there is no meaningful "natural" resting position to animate from.
- **`y` in `vh`** — the travel is expressed in viewport heights, so it scales with
  the screen instead of needing a pixel table per breakpoint. `-200vh` means "start
  two screens above where you would be", i.e. up around the parts section.
- **`xPercent: 25 → 8`** — a *sideways* drift, in percent of the element's own
  width, so it also scales. This is what makes the watch feel like it is being
  carried on a path rather than sliding down a rail.
- **`ease: 'power3.out'`** on the position: it arrives fast and settles, which sells
  "landing".
- **the second tween, `rotate: -12` at position `0`** — a separate `.to()` running in
  parallel with `ease: 'none'`, so the rotation is perfectly linear across the whole
  flight while the position eases. **Two different eases on two properties of the
  same element** is a technique worth stealing: it is how you make motion feel
  physical rather than tweened.
- **`return () => tl.kill()`** inside the matchMedia block; **`return () => mm.revert()`**
  from the `useGSAP` callback. Two levels of cleanup: per-breakpoint, and per-mount.

LINE-BY-LINE — the classes

- **51 `relative z-100 h-0`** — discussed above. `z-100` puts the watch above
  `<Priorities/>` (default stacking) but below `<WatchParts/>` (`z-120`), so it
  emerges from behind the parts section and floats over the priorities copy.
- **54 `pointer-events-none absolute top-0 h-screen w-full select-none`** —
  `select-none` because dragging across a floating image and selecting it is an
  ugly failure mode on an overlay.
- **59 the mover** — `absolute top-1/2 right-0 left-0 mx-auto` centres it
  horizontally on mobile; `xl:left-auto xl:mx-0` releases the left edge so on large
  screens it hangs off the right side. `size-[100vw]` → `xl:size-[55vw]`: a
  viewport-relative square, so the watch is always proportionally the same size.
  `transform-gpu` forces a 3D layer (`translateZ(0)`), keeping the transform on the
  compositor.
- **63–66 the image** — `object-contain` (never crop a product shot) and a big soft
  `drop-shadow` so the watch reads as floating above the page rather than pasted on.
  ⚠️ Use `drop-shadow` (which follows the alpha channel of a transparent PNG/WebP),
  not `box-shadow` (which would draw a rectangle).

---

# Step 19 — `Priorities`: the landing zone

Nothing new animation-wise — a staggered entrance timeline — but the *layout*
completes the floating watch.

▸ file: `src/components/Priorities.jsx`

```jsx
import { useRef } from 'react'
import { gsap, useGSAP } from '../lib/gsap'
import Button from './Button'

export default function Priorities() {
  const root = useRef(null)

  useGSAP(
    () => {
      gsap
        .timeline({
          scrollTrigger: { trigger: root.current, start: 'top 70%', once: true },
          defaults: { ease: 'power3.out', duration: 0.9 },
        })
        .from('.priority-eyebrow', { y: 20, opacity: 0 })
        .from('.priority-title span', { yPercent: 110, stagger: 0.1 }, '-=0.6')
        .from('.priority-rule', { scaleX: 0, transformOrigin: 'center' }, '-=0.6')
        .from('.priority-icon', { scale: 0.6, opacity: 0, rotate: -30 }, '-=0.5')
        .from('.priority-copy', { y: 24, opacity: 0, stagger: 0.12 }, '-=0.5')
        .from('.priority-cta', { y: 16, opacity: 0 }, '-=0.4')
    },
    { scope: root },
  )

  return (
    <section
      id="priorities"
      ref={root}
      className="relative h-[125svh] overflow-hidden bg-black text-white lg:h-svh"
    >
      <div className="grid h-full grid-cols-1 lg:grid-cols-2">
        <div className="relative z-10 mx-auto flex h-full flex-col items-center justify-end gap-4 px-4 pb-8 text-center md:px-8 lg:ml-auto lg:w-[80%] lg:justify-center lg:gap-8 lg:px-16 lg:pb-0 xl:px-24">
          {/* eyebrow, title, rule, icon, copy, CTA — see the file */}
        </div>

        {/* Intentionally empty: this is the landing zone for <FloatingWatch />. */}
        <div className="relative hidden h-full lg:block" />
      </div>
    </section>
  )
}
```

LINE-BY-LINE

- **12 `start: 'top 70%'`, `once: true`** — a standard content reveal.
- **15–20 the cascade** — six `from` tweens, each overlapping the previous by
  0.4–0.6s. Read the whole block as choreography: eyebrow, then the title lines
  rising out of their masks, then the rule drawing itself, then the icon spinning
  in, then the three paragraphs, then the button.
  - **17 `transformOrigin: 'center'`** — unlike the hero's rule (`left center`),
    this one grows from the middle outward, because it sits under centred text.
    The origin is the difference between "a line is drawn" and "a line opens".
  - **18 `rotate: -30`** on the icon, combined with `scale: 0.6` — a rotation of a
    small element during entrance costs one property and adds a lot of life.
- **29 `h-[125svh] lg:h-svh`** — ⚠️ deliberately **taller than the screen on
  mobile**. On phones the watch stacks above the copy instead of beside it, so the
  section needs the extra 25% to fit both. On desktop it is exactly one viewport.
- **31 `grid grid-cols-1 lg:grid-cols-2`** — and **35 the second cell is empty**:
  `<div className="relative hidden h-full lg:block" />`. That empty half is not an
  oversight; it is the negative space `<FloatingWatch/>` flies into. Noticing that
  the original reserved an empty column — rather than trying to position the watch
  *over* text — is exactly the kind of observation the cloning process is for.
- **32 the copy column** — `justify-end pb-8` on mobile (copy sits at the bottom,
  watch above it), `lg:justify-center lg:pb-0` on desktop (vertically centred in its
  half). `lg:ml-auto lg:w-[80%]` pushes the block toward the middle of the page so
  it is not glued to the left edge. `z-10` keeps the text above the section
  background, while the watch's `z-100` keeps it above the text.

---

# Step 20 — `Footer`: reuse, no new animation

The footer has **no GSAP at all**, and that is a deliberate lesson: by the time
the user reaches the footer they want information, not choreography. It reuses
`AnimatedText` for the link hovers, which is enough.

Key layout notes from the file:

- **`grid-cols-1 lg:grid-cols-12`** with the brand block on `lg:col-span-5` and the
  link columns on `lg:col-span-6 lg:col-start-7` — a 12-column grid with a
  deliberate empty column between, which is what gives the footer its airy feel.
- **the newsletter input** — `border-b border-white/20 bg-transparent
  focus:border-primary` with `outline-hidden`: a single underline that turns gold on
  focus. `transition-all duration-500` makes it languid.
  ⚠️ `outline-hidden` (Tailwind v4) removes the default outline *but* keeps a
  focus-visible ring for keyboard users; never use `outline-none` and leave nothing.
- **the top hairline** — `absolute top-0 h-px bg-gradient-to-r from-transparent
  via-primary/40 to-transparent`: a 1px gradient that fades out at both ends
  instead of a hard border. Cheap, and it looks bespoke.
- **`{new Date().getFullYear()}`** in the copyright, so it never goes stale.

---

# Step 21 — Assets: getting 130 files without stealing them

The original's images, videos, logos and fonts are almost certainly licensed. For
a study clone, generate stand-ins with the same *shapes and dimensions*, so all the
animation code is exercised for real.

```bash
python3 scripts/generate_assets.py     # needs Pillow + ffmpeg; ~5 min
```

It produces exactly the files the components reference:

| Path | Count | Used by |
| --- | --- | --- |
| `public/images/watch-frame-seq/1..120.webp` | 120 | `WatchSequence` |
| `public/images/parts/p{1..3}-s{1..3}.webp` | 9 | `WatchParts` |
| `public/images/product/animated-watch.webp` | 1 | `FloatingWatch`, `Preloader` |
| `public/videos/hero.mp4`, `craft-1..3.mp4` | 4 | `Hero`, `CraftPanels` |
| `public/logo/*.svg`, `public/favicon.svg` | 4 | `Navbar`, `Hero`, `Footer` |

**How the sequence is generated** (the principle matters more than the code): a
watch face is drawn once, then re-rendered 120 times with the rotation angle and
lighting stepped a little each frame. That is what a real product sequence is too
— an orbit rendered out of Blender/Cinema4D/Spline as a PNG sequence, then
converted:

```bash
# from a rendered PNG sequence
for f in render/*.png; do
  cwebp -q 80 -resize 1600 0 "$f" -o "public/images/watch-frame-seq/$(basename ${f%.png}).webp"
done
```

Swapping in your own assets requires **no code changes** — keep the filenames.
When you replace them, check three things:
1. all frames share identical dimensions (a single odd frame makes the canvas jump),
2. total sequence weight (target < 4MB; 120 × ~30KB),
3. the parts images are transparent or match the layer `bg-*` colour, because
   `object-contain` letterboxes.

---

# Step 22 — Debugging, tuning and shipping

## 22.1 `markers: true` — use it constantly

```js
scrollTrigger: { trigger: el, start: 'top top', end: '+=300%', markers: true }
```

You get four labels drawn on the page: `start`/`end` (green/red, on the trigger)
and `scroller-start`/`scroller-end` (on the viewport). Nine tenths of scroll
debugging is "the marker is not where I think it is". Read the markers instead of
guessing, then delete the flag.

Also useful in the console:

```js
ScrollTrigger.getAll()                 // every trigger; check the count is what you expect
ScrollTrigger.getAll().length          // doubled? your cleanup is broken (StrictMode)
ScrollTrigger.getAll().forEach(t => console.log(t.trigger, t.start, t.end))
ScrollTrigger.refresh()                // re-measure everything, by hand
gsap.globalTimeline.timeScale(0.2)     // slow ALL animations 5× to inspect them
```

## 22.2 The bug table

| Symptom | Cause | Fix |
| --- | --- | --- |
| animation runs twice / triggers doubled | StrictMode double-mount without cleanup | use `useGSAP` (never bare `useEffect` + `gsap.to`) |
| tween silently does nothing, no error | plugin not registered | import from `src/lib/gsap.js` |
| pins jump one frame on fast scroll | pin engages a frame late | `anticipatePin: 1` |
| everything below a pin overlaps it | `pinSpacing: false` | leave it `true` |
| pin does nothing at all | an ancestor has `overflow: hidden` on Y | only `overflow-x: hidden`, on `html/body` |
| start/end positions wrong after images/video load | measured before final layout | `ScrollTrigger.refresh()` on `onLoadedMetadata` / after the preloader |
| overlay lands in the wrong place after resize | measured before the pins above it | `refreshPriority: -1` + `invalidateOnRefresh: true` |
| `clip-path` snaps instead of wiping | no explicit initial `clip-path` | set it inline or with `gsap.set` |
| scrubbed sequence feels rubbery | an ease on a scrubbed tween | `ease: 'none'` |
| scroll feels frozen with Lenis | `raf(time)` instead of `raf(time * 1000)` | multiply by 1000 |
| triggers lag one frame behind | missing `lenis.on('scroll', ScrollTrigger.update)` | add it |
| hover effect drifts out of alignment | a new tween per `mouseenter` | one paused timeline + `play`/`reverse` |
| letters do not move | animating inline elements | `inline-block` |
| horizontal scrollbar appears | an overlay translated past the right edge | `overflow-x: hidden` on `html, body` |
| only breaks on refresh | browser restored the scroll position | `scrollRestoration = 'manual'` + scroll to top |
| mobile hero is taller than the screen | `100vh` includes browser chrome | `svh` / `dvh` |

## 22.3 Performance rules for this kind of page

1. **Animate only `transform` and `opacity`** (plus `clip-path`, which is also
   composited). Never `width`, `height`, `top`, `left`, `margin` — each one forces
   layout on every frame.
2. **`will-change` on the handful of elements that actually animate.** It costs
   memory per layer; putting it on everything is slower than not using it.
3. **Cap `devicePixelRatio` at 2** for canvas work.
4. **Batch image loading**, and never decode during scroll.
5. **`once: true`** for content reveals — a killed trigger costs nothing.
6. **Nothing in React state on scroll.** Class toggles, refs and canvas draws only;
   a re-render per scroll frame is the one mistake that will drop you to 20fps.
7. Check the frame chart in DevTools → Performance while scrubbing, not by feel.
8. Respect `prefers-reduced-motion`:

```js
const mm = gsap.matchMedia()
mm.add('(prefers-reduced-motion: reduce)', () => {
  gsap.set(['.hero-line', '.divider-line'], { clearProps: 'all' })
  // build no scrubbed timelines; show final states
})
```

## 22.4 Ship checklist

```bash
npm run lint        # oxlint
npm run build       # production bundle
npm run preview     # serve dist/ and re-test EVERY section
```

- Test at 1920, 1440, 1024, 768 and 390px wide. Pinned sections are where
  responsive breaks.
- Test a hard reload at the bottom of the page (`Ctrl+Shift+R`), then scroll up.
- Test with the network throttled to Fast 3G — does the preloader bail out?
- Watch the console for GSAP warnings (`target not found` means a selector no
  longer matches — usually a renamed class).

---

# Appendix A — Tailwind classes used in this build, decoded

Positioning and layout:

| Class | CSS | Why it appears here |
| --- | --- | --- |
| `fixed inset-0` | `position:fixed; top/right/bottom/left:0` | preloader overlay |
| `absolute inset-0` | same, absolute | stacked `clip-path` layers, canvas |
| `relative` | `position:relative` | any parent of an `absolute` child |
| `h-svh` / `h-screen` | `100svh` / `100vh` | full-screen sections (`svh` for flow, `vh` for pinned) |
| `h-0` | `height:0` | the floating-watch anchor |
| `z-100` / `z-120` / `z-210` / `z-9999` | `z-index` | watch < parts < nav < preloader |
| `grid grid-cols-1 lg:grid-cols-3` | responsive grid | parts columns, craft panels |
| `flex flex-col-reverse lg:flex-row` | visual reordering | hero split |
| `lg:order-first` / `lg:order-last` | `order` | alternating craft panels |
| `left-1/2 -translate-x-1/2` | centre an absolute element | scroll hint, part labels |
| `top-1/2` + `yPercent:-50` | centre on own height | floating watch |
| `overflow-hidden` | clip children | **every mask reveal** |
| `mx-auto` | `margin-inline:auto` | centring blocks |
| `size-[55vw]` | `width` + `height` | square, viewport-relative watch |

Type and colour:

| Class | Meaning |
| --- | --- |
| `font-display` / `font-sans` | the two `@theme` fonts |
| `text-[3vw] md:… lg:…` | viewport-relative type scale |
| `tracking-[0.25em]` | wide letter-spacing (the luxury signal) |
| `text-primary/80` | token colour at 80% opacity |
| `text-white/40`, `bg-black/70`, `border-white/5` | opacity shorthand |
| `uppercase`, `italic`, `font-extralight` | the original's typographic mix |
| `bg-[#CFCFCF]` | arbitrary value when it is artwork-specific, not a token |

Effects:

| Class | Meaning |
| --- | --- |
| `backdrop-blur-md` | frosted nav when scrolled |
| `grayscale-[0.35] hover:grayscale-0` | craft video desaturation |
| `drop-shadow-[0_40px_80px_rgba(0,0,0,0.7)]` | alpha-aware shadow on the watch |
| `will-change-transform` / `will-change-[clip-path]` | layer promotion hints |
| `transform-gpu` | force a compositor layer |
| `pointer-events-none` / `select-none` | overlays that must not intercept input |
| `[&.nav-scrolled]:bg-black/70` | arbitrary variant, paired with `toggleClass` |
| `px-16!` | v4 important modifier (trailing `!`) |

# Appendix B — the GSAP API actually used, in one page

```js
// tweens
gsap.to(target, vars)          // animate TO these values
gsap.from(target, vars)        // animate FROM these values (best for entrances)
gsap.fromTo(target, from, to)  // both ends explicit (best for overlays/arbitrary paths)
gsap.set(target, vars)         // apply instantly (duration 0)

// timelines
const tl = gsap.timeline({ defaults, paused, delay, scrollTrigger })
tl.to(...).from(...)           // chained; sequential by default
tl.to(..., 0)                  // position parameter: absolute seconds
tl.to(..., '-=0.6')            // 0.6s before the previous tween ends (overlap)
tl.play(); tl.reverse(); tl.kill()

// targets can be
'.selector'                    // resolved against useGSAP's scope
elementRef.current
gsap.utils.toArray('.repeated')
{ anyPlainObject: 0 }          // ← the canvas frame counter and the stat counters

// vars worth knowing
{ x, y }                       // pixels
{ xPercent, yPercent }         // percent of the element's own size ← responsive
{ scale, scaleX, rotate }      // transforms; set transformOrigin to control the pivot
{ opacity, clipPath }
{ duration, delay, ease, stagger, repeat, yoyo }
{ onUpdate, onComplete }
{ clearProps: 'all' }          // remove GSAP's inline styles at the end

// eases
'none'                         // ← mandatory for scrubbed animations
'power2.out' / 'power3.out'    // entrances
'expo.inOut'                   // big elements crossing the screen
'back.out(1.7)' / 'elastic'    // playful; wrong for this brand

// ScrollTrigger
{
  trigger, start: 'top 80%', end: '+=300%' | 'bottom 60%',
  scrub: true | 0.5,           // progress follows scroll
  pin: true, pinSpacing: true, anticipatePin: 1,
  toggleActions: 'play none none reverse',   // ignored when scrubbing
  once: true,
  toggleClass: { targets, className },
  markers: true,               // development only
  invalidateOnRefresh: true, refreshPriority: -1,
  onUpdate: (self) => self.progress,
}
ScrollTrigger.refresh()        // re-measure everything after a layout change
ScrollTrigger.getAll()

// React
useGSAP(() => { /* animations */ }, { scope: ref, dependencies: [x] })
const { contextSafe } = useGSAP({ scope: ref })   // for event handlers

// responsive
const mm = gsap.matchMedia()
mm.add({ isMobile: '(max-width:1023px)' }, (ctx) => { /* … */ return () => {} })
mm.revert()
```

# Appendix C — the tuning dials, all in one place

| Want | Change | In |
| --- | --- | --- |
| slower canvas scrub | `end: '+=300%'` → `'+=600%'` | `WatchSequence` |
| tighter canvas lock | `scrub: 0.5` → `true` | `WatchSequence` |
| more/fewer frames | `FRAME_COUNT` + regenerate | `WatchSequence` |
| parts wipe sideways | `HIDE_UP` → `'inset(0% 0% 0% 100%)'` | `WatchParts` |
| parts cascade per column | add `stagger: 0.12` | `WatchParts` |
| watch flies further | `y: '-200vh'` / `end: '+=200%'` | `FloatingWatch` |
| snappier hero | `duration` values ÷ 1.5 | `Hero` |
| slower letter roll | `stagger: 0.015` → `0.04` | `AnimatedText` |
| floatier page | Lenis `duration: 1.1` → `1.6` | `SmoothScroll` |
| brand colours | `--color-primary` etc. | `index.css` |

---

# Where to go next

1. Re-read Part D of `GUIDE.md` (common bugs) once you have hit two of them
   yourself — it will read completely differently.
2. Do the exercises at the end of `GUIDE.md`, in order. They are ordered by how
   much of this document you have to understand to finish them.
3. Then clone a second site **without** reading anyone's source, using only the
   Step 0 process: list the sections, classify each animation into one of the four
   patterns, build the layout first with no animation at all, then add one
   animation at a time and look at the browser after each.

The pattern list is the whole skill. Everything else is typing.
