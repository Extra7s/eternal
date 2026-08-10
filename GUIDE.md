# Cloning eternal.webxnepal.com with React + GSAP — the complete walkthrough

This is the guide I wish existed when I started doing scroll-driven sites. It has two
halves:

- **Part A — the cloning process.** A repeatable method for taking *any* site apart:
  recon, structure, assets, animation reverse-engineering, rebuild, verify.
- **Part B — the animations, one section at a time.** Every effect on the Eternal
  homepage, explained from first principles, with the exact code in this repo.

Then **Part C** is GSAP theory you can carry to your own projects, **Part D** is the
bug list (the things that will waste your weekend), and **Part E** is a set of
exercises that force you to actually learn instead of copy.

Read Part A once. Then work through Part B with `npm run dev` open on one screen and
the real site open on another.

---

## 0. What we are cloning

Target: <https://eternal.webxnepal.com/> — a luxury-watch brand page. What it is made
of (verified by reading its shipped bundle, see §A3):

| Layer         | The original                    | This clone                        |
| ------------- | ------------------------------- | --------------------------------- |
| Framework     | Next.js (App Router, turbopack) | Vite + React 19                   |
| Styling       | Tailwind CSS v4                 | Tailwind CSS v4                   |
| Animation     | `gsap` + `ScrollTrigger`        | same                              |
| React glue    | `@gsap/react` (`useGSAP`)       | same                              |
| Smooth scroll | `lenis`                         | same                              |
| Micro-UI      | `framer-motion` for nav hover   | GSAP (one library is enough)      |
| Assets        | 119-frame WebP sequence + mp4s  | 120 frames generated with Pillow  |

Two deliberate differences:

1. **Next.js → Vite.** The page is fully client-side animated; nothing on it needs SSR,
   routing or image optimisation. Vite removes a layer between you and the animation.
   Everything in Part B ports to Next.js unchanged except `next/image` and
   `'use client'` (see §D8).
2. **Their assets → generated look-alikes.** Photos, fonts (Saldo, TT Fors) and video
   are licensed work. `scripts/generate_assets.py` renders a stand-in watch, and the
   fonts are Google substitutes (Cormorant Garamond ≈ Saldo, Jost ≈ TT Fors). Drop your
   own files in with the same names and the code needs no edits.

> **On cloning and ethics:** rebuilding a page to learn is normal practice and how most
> of us got good. Two rules: don't ship someone else's copy, images, fonts or brand as
> your own product, and don't present the clone as your original design. Keep the
> *techniques* — they're yours now.

---

# Part A — The cloning process

The process is the transferable skill. The site is just this week's target.

## A1. Recon: watch it before you code

Open the site and scroll it **five times**, each time watching one thing only:

1. **Colour and rhythm.** Where does the page change background? Eternal alternates
   black → white → black. That's the skeleton.
2. **What is pinned.** Anything that stays still while the scrollbar keeps moving is a
   `pin`. Count them: the canvas sequence, the three-column parts section, the floating
   watch. Three pins.
3. **What is scrubbed vs. what plays.** Scrub = position tied to the scrollbar (scroll
   back and it rewinds). Play = fires once and runs on its own clock. Text reveals
   here play; the sequence and the parts scrub.
4. **What moves in and out of layout.** The floating watch flies over other sections —
   so it must be `position: absolute` inside a zero-height wrapper (§B7).
5. **What breaks.** Resize the window mid-animation. Reload halfway down the page.
   Throttle to Slow 3G. Those three actions expose almost every scroll-animation bug,
   and you want to know how the original handles them before you meet the same problem.

Write it down as a shot list. Mine for Eternal:

```
1 hero            split screen, video right, staggered mask-reveal text
2 divider (white) 3 lines, mask reveal on enter
3 sequence        PINNED 300vh, 119-frame canvas, scrub
4 intention       text, word-by-word scrub reveal
5 craft x3        alternating video/copy panels, counters
6 parts           PINNED 150vh, 3 cols x 3 clip-path layers, scrub
7 floating watch  PINNED 200vh overlay, flies right→left, lands in 8
8 priorities      text left, empty right half (landing zone)
9 footer          per-letter hover links
+ preloader       % counter → "Enter Experience" → curtain up
```

## A2. Structure: read the DOM, not the pixels

Now open DevTools and copy the class list of each `<section>`. On a Tailwind site the
class list **is** the design spec — you get the exact spacing scale, breakpoints and
sizes for free. Eternal's parts section, verbatim:

```
px-0 py-0 h-svh bg-black overflow-hidden relative z-120 will-change-transform
```

Four decisions are visible in that one string: full viewport height using `svh` (not
`vh` — §D5), clipped children, a stacking context above its neighbours, and a hint that
it will be transformed (because it gets pinned).

A fast way to get the whole skeleton at once:

```bash
curl -s https://eternal.webxnepal.com/ -o page.html
# then strip <script> tags and print an indented tag+class outline
```

I keep a 25-line Python script that does exactly that; any HTML-tidy tool works. The
goal is one screen of tag/class outline you can read top to bottom.

## A3. Assets and animation logic: read the bundle

This is the step most people skip, and it is where all the real answers are.

```bash
# 1. list every JS chunk the page loads
grep -o 'src="/_next/static/chunks/[^"]*"' page.html | sed 's/.*chunks\///;s/"//' | sort -u
# 2. download them
# 3. find the one that actually contains the animation code
grep -l "scrollTrigger:" chunks/*.js
grep -l "drawImage"      chunks/*.js
```

Minified code is still perfectly readable if you know what you're looking for, because
**object keys survive minification**. Only local variable names get mangled. Searching
the bundle for `scrollTrigger:{`, `pin:!0` (that's `pin: true`), `scrub`, `clipPath`,
`drawImage` or `padStart` takes you straight to the interesting lines.

Here is the actual find for the sequence section, reformatted by hand:

```js
// from the site's own bundle — the whole effect, 8 lines
for (let t = 1; t <= 119; t += 10) {           // preload in batches of 10
  /* ... new Image(); img.src = `/images/watch-frame-seq/${l}.webp` ... */
}
let x = { frame: 0 };
gsap.to(x, {
  frame: 118,
  ease: "none",
  scrollTrigger: { trigger: r, start: "top top", end: "+=300%", pin: !0, scrub: .5,
                   onUpdate: () => h(Math.round(x.frame)) },
});
```x

That single snippet gave me: the frame count, the URL pattern, the batch size, the pin
length (`+=300%`), the scrub amount (`0.5`) and the fact that they tween a **proxy
object** rather than the DOM. Ten minutes of grepping replaced a day of guessing.

Do the same for assets: `grep -o '/images/[^"]*"' page.html` gives you the naming
convention, and `curl -o /dev/null -w '%{size_download}'` tells you how heavy each one
is (Eternal's frames are ~125 KB × 119 ≈ 15 MB — worth knowing before you copy the
approach onto a mobile-first site).

## A4. Rebuild in this order

Do **not** start with the fancy section. Order matters because each step de-risks the
next:

1. **Tokens.** Colours, fonts, breakpoints → `src/index.css` `@theme`. 10 minutes.
2. **Static layout, no animation at all.** Every section, correct in its final state,
   scrollable top to bottom. If the page reads correctly with JS disabled you have a
   solid base — and an accessible fallback for free.
3. **Smooth scroll + one trigger.** Wire Lenis to ScrollTrigger (§B1) and add a single
   `gsap.from` reveal. Prove the plumbing works before adding 20 tweens.
4. **Simple reveals**, top to bottom of the page.
5. **The pinned sections**, one at a time, each verified with `markers: true`.
6. **The overlay** (floating watch) last — it depends on the final height of everything
   above it.
7. **Responsive pass** with `gsap.matchMedia`, then the performance pass.

## A5. Verify like it's production

- Scroll down slowly, then **up** slowly. Reversed scrubs expose ordering bugs.
- Resize wide → narrow **mid-pin**. Nothing should jump or leave a gap.
- Reload at 50% page height. (We force scroll to top for this reason — §D3.)
- `ScrollTrigger.getAll().length` in the console: is it what you expect, and does it
  stay constant across React hot reloads? If it climbs, you're leaking triggers (§D1).
- Throttle the network. Does the sequence section show a loader instead of blank white?
- `prefers-reduced-motion` — see §D9.

---

# Part B — Every animation, explained

Order below follows the page. Each entry: **what you see → why the markup is shaped
that way → the code → what to try.**

## B1. The foundation: Lenis + ScrollTrigger + `useGSAP`

`src/components/SmoothScroll.jsx`, `src/lib/gsap.js`

Native scrolling is instant: one wheel tick moves the page N pixels immediately. Lenis
intercepts wheel events and *animates* `window.scrollTo` toward the target, which is
what gives these sites their heavy, expensive feel. That means the browser's scroll
position and the "real" one disagree for a few hundred milliseconds, and
ScrollTrigger has to be told about it:

```js
const lenis = new Lenis({ duration: 1.1, easing: t => Math.min(1, 1.001 - 2 ** (-10 * t)) })

lenis.on('scroll', ScrollTrigger.update)      // 1. triggers follow the smoothed value
const tick = (time) => lenis.raf(time * 1000) // 2. one loop, not two
gsap.ticker.add(tick)
gsap.ticker.lagSmoothing(0)                   // 3. no catch-up jumps after a stall
```

All three lines are load-bearing:

1. Without it, triggers read the *native* scroll position and fire early/late.
2. Lenis has its own `requestAnimationFrame` loop by default. Two loops = tween and
   scroll updates land in different frames = visible jitter. Driving Lenis from GSAP's
   ticker puts them in the same frame.
3. `lagSmoothing` normally lets GSAP fast-forward after the main thread stalls. On a
   scrubbed timeline that reads as a jump; turn it off.

**`useGSAP` is not sugar.** It is the React lifecycle fix. In React 19 + StrictMode,
effects run twice in dev; with hot reload they run again on every save. Naked
`useEffect` + `gsap.to` therefore creates duplicate tweens and duplicate ScrollTriggers
that never get cleaned up — the classic "why is my animation twice as fast / stuck"
bug. `useGSAP` wraps the body in a `gsap.context()` and reverts everything it created on
cleanup:

```js
useGSAP(() => {
  gsap.from('.hero-line', { yPercent: 120 })   // selector is scoped to root, not global
}, { scope: root, dependencies: [loaded] })
```

Two habits worth adopting from day one:

- Always pass `scope`. Then `'.hero-line'` means "inside this component", so the same
  class name in another component can't be hit by mistake.
- Any animation started by a **user event** (hover, click) must be wrapped in
  `contextSafe()` so it also gets cleaned up. See `AnimatedText.jsx`.

## B2. Preloader: a gate, not decoration

`src/components/Preloader.jsx`

It looks like branding. It is actually solving three real problems:

1. Browsers refuse to autoplay audio without a user gesture (the original plays ambient
   sound), so you need one click somewhere.
2. **Measurement.** A pinned ScrollTrigger computes `end: '+=300%'` from the page
   layout *at creation time*. If images, video metadata and web fonts are still landing,
   it measures the wrong document. The gate gives you one clean moment afterwards to
   call `ScrollTrigger.refresh()`.
3. It hides the first-paint flash of a half-animated page.

The exit is two tweens with a deliberate overlap:

```js
gsap.timeline({ onComplete: () => { onComplete(); requestAnimationFrame(() => ScrollTrigger.refresh()) } })
  .to('.preloader-content', { opacity: 0, y: -40, duration: 0.6, ease: 'power2.inOut' })
  .to('.preloader-curtain', { yPercent: -100, duration: 1.1, ease: 'expo.inOut' }, '-=0.25')
```

`'-=0.25'` is a **position parameter**: start this tween 0.25s before the previous one
ends. Overlap is most of what makes a sequence feel designed rather than queued.
`yPercent: -100` slides the curtain up by exactly its own height, whatever that is —
percentage-of-self transforms are how you write responsive motion without measuring.

`expo.inOut` is the "expensive curtain" ease: very slow start, violent middle, long
settle. Compare it against `power2.inOut` in the browser; you'll feel the difference
immediately.

## B3. Nav links: per-character hover swap

`src/components/AnimatedText.jsx`

The original renders every label **twice**, and every character as its own
`inline-block` `<span>`. That's not accidental:

- You cannot transform part of a text node. To move characters independently, each one
  needs its own box. `inline-block` gives it one without breaking the line.
- Two stacked copies inside `overflow-hidden` mean the swap needs no fade: the white
  copy slides out the top as the gold copy slides in from the bottom. Nothing is ever
  semi-transparent, which is what makes it feel crisp.

```js
timeline.current = gsap.timeline({ paused: true, defaults: { ease: 'power3.out', duration: 0.4 } })
  .to(top,    { yPercent: -100, stagger: 0.015 }, 0)
  .fromTo(bottom, { yPercent: 100 }, { yPercent: 0, stagger: 0.015 }, 0)

const enter = contextSafe(() => timeline.current.play())
const leave = contextSafe(() => timeline.current.reverse())
```

**Build the timeline once, paused, then `play()` / `reverse()` it.** Creating a fresh
tween on every `mouseenter` is the classic bug: hover in and out quickly and the
conflicting tweens leave characters stranded mid-slide. A single reversible timeline
can't get into that state.

`stagger: 0.015` — 15ms between characters — is the whole effect. At 0 it's a flat
swap; at 0.1 it's a slow wave. Try both.

Accessibility note: splitting into spans destroys the word for screen readers in some
combinations, so keep the real label on the `aria-label` of the button/link (see
`Button.jsx`).

## B4. Hero: mask reveals and one shared timeline

`src/components/Hero.jsx`

```jsx
<span className="block overflow-hidden">        {/* the mask */}
  <span className="hero-line block">Welcome to the</span>  {/* the mover */}
</span>
```

Two elements per line, always: the outer one clips, the inner one moves. Then
`yPercent: 120` starts the text fully below its own mask and slides it up into view.
This is the single most reusable pattern in the whole genre.

```js
gsap.timeline({ defaults: { ease: 'power3.out' }, delay: 0.25 })
  .from('.hero-icon', { scale: 0.6, opacity: 0, duration: 1 })
  .from('.hero-line', { yPercent: 120, opacity: 0, duration: 1, stagger: 0.12 }, '-=0.6')
  .from('.hero-rule', { scaleX: 0, transformOrigin: 'left center', duration: 0.9 }, '-=0.7')
  .from('.hero-sub',  { y: 24, opacity: 0, duration: 0.8 }, '-=0.6')
  .from('.hero-media',{ opacity: 0, scale: 1.08, duration: 1.4 }, 0)
```

Four things to internalise:

- **`from` not `to`.** The markup stays in its final state, so if JS fails or is slow
  the content is still readable. `from` tweens also survive re-renders better.
- **`defaults`** applies to every child tween. Set the ease once.
- The trailing `0` on `.hero-media` means "start at the beginning of the timeline", so
  the image fades in *underneath* the text sequence instead of after it. Position
  parameters, again, are where timing quality lives.
- Rules and underlines animate with `scaleX` + `transformOrigin`, never `width`.
  Transforms are composited on the GPU; `width` triggers layout on every frame.

## B5. The canvas image sequence — the headline effect

`src/components/WatchSequence.jsx`

**What it is:** 120 stills of a rotating watch, played by the scrollbar while the
section is pinned for 300% of the viewport height. This is the Apple-product-page
technique, and it's much simpler than it looks.

```js
const state = { frame: 0 }                    // 1. a plain object, not the DOM
gsap.to(state, {
  frame: FRAME_COUNT - 1,
  ease: 'none',                               // 2. scroll IS the easing
  scrollTrigger: {
    trigger: section,
    start: 'top top',
    end: '+=300%',                            // 3. 3 viewports of scroll
    pin: true,
    scrub: 0.5,                               // 4. 0.5s of catch-up smoothing
    invalidateOnRefresh: true,
    onUpdate: () => render(Math.round(state.frame)),   // 5. draw
  },
})
```

1. **Tween a proxy object.** GSAP can animate any numeric property of any object. There
   is no DOM property "current frame", so we invent one and read it in `onUpdate`. Learn
   this pattern — it's how you drive canvas, WebGL, counters, audio volume, anything.
2. `ease: 'none'` is mandatory. With `scrub`, the scroll position already provides
   timing; any additional ease makes playback feel rubbery and mismatched to the wheel.
3. `end: '+=300%'` = 300% of the **viewport** height past the start. 120 frames over
   3 viewports ≈ 40 frames per viewport of scroll. Longer = slower, more cinematic, more
   scrolling for the visitor. This number is a design decision.
4. `scrub: 0.5` means "take 0.5s to catch up to the scrollbar". `scrub: true` locks
   1:1 (crisper, twitchier). For a frame sequence a little smoothing hides the
   discreteness of the frames.
5. All the render does is `drawImage`.

### Why canvas instead of swapping `<img src>`

Swapping `src` makes the browser fetch/decode *during* the scroll, so it stutters and
flashes. We decode everything up-front into `Image` objects and then only blit already
decoded bitmaps. Same reason the loop is batched:

```js
for (let start = 0; start < FRAME_COUNT; start += 10) {
  await Promise.all(/* 10 images */)          // 120 parallel requests would starve frame 1
  setLoadProgress(...)
}
```

Batches of ten keep the connection busy without letting the first frames queue behind
the last ones — and they give you a real progress number for the loader.

### The two details that ruin this effect if you get them wrong

**Retina.** A canvas has a CSS size and a bitmap size. If you only set the CSS size the
bitmap is stretched and everything looks soft:

```js
const dpr = Math.min(window.devicePixelRatio || 1, 2)   // cap at 2: 3x costs a lot, shows nothing
canvas.width  = rect.width  * dpr
canvas.height = rect.height * dpr
ctx.setTransform(dpr, 0, 0, dpr, 0, 0)   // assigning canvas.width RESETS the transform
```

That last line must come *after* setting `width`/`height`, every time, because writing
to either one resets the canvas state.

**`object-fit: cover`, by hand.** Canvas has no `object-fit`, so:

```js
const scale = Math.max(width / img.width, height / img.height)   // max = cover, min = contain
ctx.drawImage(img, (width - w) / 2, (height - h) / 2, w, h)      // centre it
```

Finally, note the ScrollTrigger is created inside `useGSAP(..., { dependencies: [loaded] })`
— it must not exist before the images do, or it pins and measures an empty section.

## B6. Clip-path stage reveals

`src/components/WatchParts.jsx`

Three columns; each has three stacked images (blueprint → exploded → finished) revealed
by wiping `clip-path` while the section is pinned for 150%.

```js
const SHOW    = 'inset(0% 0% 0% 0%)'      // nothing clipped
const HIDE_UP = 'inset(0% 0% 100% 0%)'    // clipped away toward the top

tl.to('.part-s2', { clipPath: SHOW,    duration: 1, ease: 'none' }, 0)   // stage 2 in
  .to('.part-s1', { clipPath: HIDE_UP, duration: 1, ease: 'none' }, 0)   // ...as 1 leaves
  .to('.part-s3', { clipPath: SHOW,    duration: 1, ease: 'none' }, 1)   // stage 3 in
  .to('.part-s2', { clipPath: HIDE_UP, duration: 1, ease: 'none' }, 1)
  .to('.part-label', { opacity: 1, y: 0, duration: 0.5, stagger: 0.08 }, 0)
```

Read `inset(top right bottom left)` as "how much to clip from each edge". `inset(100% 0
0 0)` clips 100% from the top → invisible. Tween it to `inset(0…)` and it wipes down
into view.

**Why not opacity?** Two overlapping half-opacity images look muddy and you can see
through both. A clip-path wipe means each pixel belongs to exactly one layer at all
times, so it reads as a solid curtain. It's also GPU-composited — hence
`will-change: clip-path` on each layer.

The explicit position parameters (`0`, `0`, `1`, `1`) are the point of this section:
stage 2 arrives on exactly the same frames that stage 1 leaves. Written as sequential
`.to()` calls with no positions you'd get four separate phases and a visible gap.

With `scrub`, "seconds" become scroll fractions: this timeline is 2s long over a 150%
scroll distance, so t=1s is the halfway point of the pin.

## B7. The floating watch: a pinned overlay that flies across sections

`src/components/FloatingWatch.jsx` — the cleverest piece of the original.

The watch appears to travel over the sections above it and land in the empty right half
of the Priorities section. Structure:

```jsx
<div className="relative z-100 h-0">                        {/* zero height: no layout impact */}
  <section className="absolute top-0 h-screen w-full pointer-events-none">  {/* pinned */}
    <div ref={mover}> <img … /> </div>                      {/* animated */}
```

Three ideas stacked:

1. **`h-0` wrapper.** A zero-height element still establishes a position for its
   absolute child, so the overlay can be a full screen tall and travel far without
   pushing a single pixel of layout. `pointer-events-none` stops it eating clicks.
2. **Pin one element, animate its child.** ScrollTrigger implements `pin` by writing
   transforms onto the pinned element. If you pin and tween the *same* node they fight
   and you get drift. Always split: pin the wrapper, move the child. This rule applies
   to every pinned section you will ever build.
3. **`yPercent: -50` set once**, so all the `y` values below are measured from the
   middle of the image, not its top edge.

```js
gsap.set(mover.current, { yPercent: -50 })

gsap.timeline({ scrollTrigger: {
    trigger: pinTarget.current,
    start: isMobile ? 'top center' : 'top bottom',
    end:   isMobile ? '+=60%'      : '+=200%',
    scrub: 1, pin: true, pinSpacing: true,
    refreshPriority: -1,          // measure this LAST
    invalidateOnRefresh: true,    // recompute the vh values on resize
}}).fromTo(mover.current,
  { y: '-200vh', xPercent: 25 },
  { y: '-88vh',  xPercent: 8, duration: 1, ease: 'power3.out' })
```

- `start: 'top bottom'` = "when the top of the trigger reaches the bottom of the
  viewport", i.e. the moment it *could* first be seen. That's why the watch is already
  gliding before you reach its section.
- **`refreshPriority: -1`** is subtle and important. On refresh, ScrollTrigger
  re-measures all triggers; order matters when one pins something that changes the page
  height. Negative priority = measured last, so the overlay reads the *final* heights
  of the sections it floats over. The original does the mirror image of this: it puts
  `refreshPriority: 10` on the craft container so that block is measured first.
- Negative `y` in `vh` units + `invalidateOnRefresh: true` = the flight path is
  recomputed on resize instead of being baked into pixels at creation.

## B8. Scrubbed text and counters

`MoveWithIntention.jsx`, `CraftPanels.jsx`

Word-by-word reveal without any plugin — split on spaces in JSX:

```jsx
{body.split(' ').map((word, i) => <span key={i} className="intention-word inline-block">{word}&nbsp;</span>)}
```

then

```js
gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top 75%', end: 'bottom 60%', scrub: 1 } })
  .from('.intention-word', { opacity: 0.12, stagger: 0.05, ease: 'none' })
```

This is the free alternative to GSAP's SplitText. You only need SplitText for
*per-character* work on wrapping multi-line copy, where you'd have to re-split on resize.

Counters use the proxy-object trick from B5 again:

```js
const proxy = { value: 0 }
gsap.to(proxy, {
  value: Number(el.dataset.value), duration: 1.6, ease: 'power2.out',
  scrollTrigger: { trigger: el, start: 'top 85%', once: true },
  onUpdate: () => { el.textContent = Math.round(proxy.value).toLocaleString('en-US') },
})
```

`once: true` matters here: nobody wants the number to re-count every time it scrolls
past. Compare with `toggleActions: 'play none none reverse'` (used in `TextDivider`),
which replays in reverse when you scroll back up.

For repeated blocks, iterate — never one giant selector:

```js
gsap.utils.toArray('.craft-panel').forEach((panel) => {
  gsap.timeline({ scrollTrigger: { trigger: panel, start: 'top 65%', once: true } })
      .from(panel.querySelectorAll('.craft-reveal'), { y: 40, opacity: 0, stagger: 0.12 })
})
```

Each panel gets its own trigger, tied to its own position. A single
`gsap.from('.craft-reveal', …)` with one trigger would animate panel 3 while it's still
off-screen.

## B9. Nav scroll state without a re-render

`Navbar.jsx`

```js
ScrollTrigger.create({
  start: 'top top-=80', end: 'max',
  toggleClass: { targets: root.current, className: 'nav-scrolled' },
})
```

A `useState` + scroll listener would re-render React on every scroll frame. `toggleClass`
adds a class and lets CSS do the transition — zero React work. Reach for this any time
"scrolled past X" only needs to change appearance.

---

# Part C — GSAP mental model

If you only keep one section of this document, keep this one.

## C1. Tween

```js
gsap.to(target,   { x: 100 })                 // current → 100
gsap.from(target, { x: 100 })                 // 100 → current   (best default in React)
gsap.fromTo(target, { x: 0 }, { x: 100 })     // explicit both ends (best under scrub)
gsap.set(target,  { x: 100 })                 // no animation, just apply
```

Targets: a selector string, an element, a NodeList, an array, **or any plain object**.
That last one is your escape hatch to canvas/counters/WebGL.

## C2. Transforms: use GSAP's shorthands

`x`, `y` (px), `xPercent`, `yPercent` (% of the element's own size), `scale`,
`rotate`, `skew`, `transformOrigin`. GSAP writes one combined `transform` and never
loses track of the pieces (which is exactly what happens when you hand-write
`style.transform` strings).

Percentage-of-self (`yPercent: -100`) is the responsive trick: "move by exactly your own
height", no measurement, no breakpoints.

## C3. Timeline

```js
const tl = gsap.timeline({ defaults: { duration: 1, ease: 'power3.out' }, paused: true })
tl.to(a, { x: 100 })          // after the previous tween
  .to(b, { y: 50 }, '<')      // at the same time as the previous tween
  .to(c, { opacity: 1 }, '-=0.3')  // 0.3s before the previous one ends (overlap)
  .to(d, { scale: 2 }, 1.5)   // at absolute time 1.5s
```

The position parameter is the whole craft. Sequences that "queue" feel amateur;
overlapping tweens feel designed. Timelines are also controllable:
`play() pause() reverse() seek() timeScale(2) progress(0.5)`.

## C4. Stagger

```js
gsap.from('.item', { y: 40, stagger: 0.1 })                          // 100ms apart
gsap.from('.item', { y: 40, stagger: { each: 0.1, from: 'center' } })
gsap.from('.cell', { scale: 0, stagger: { grid: 'auto', from: 'edges', amount: 1 } })
```

## C5. Easing — the actual difference between amateur and expensive

- `power1…power4` — the workhorses. Higher = sharper.
- `.out` for things **entering** (fast start, gentle settle — feels responsive).
- `.in` for things **leaving**.
- `.inOut` for full journeys (curtains, page transitions).
- `expo.inOut` — dramatic; the luxury-site default.
- `back.out(1.7)` — slight overshoot; playful.
- `elastic`, `bounce` — rarely appropriate outside games.
- **`none`** — mandatory for anything scrubbed.

Visualiser: <https://gsap.com/docs/v3/Eases/>. Spend ten minutes there; it pays off
more than any amount of extra code.

## C6. ScrollTrigger

```js
scrollTrigger: {
  trigger: el,
  start: 'top 80%',      // trigger's top hits 80% down the viewport
  end: '+=300%',         // 300% of viewport height later
  scrub: true,           // or a number = seconds of catch-up
  pin: true,
  pinSpacing: true,
  markers: true,         // YOUR DEBUGGER. use it constantly, remove before shipping
  toggleActions: 'play none none reverse',   // onEnter onLeave onEnterBack onLeaveBack
  once: true,
  invalidateOnRefresh: true,
  refreshPriority: 0,
  anticipatePin: 1,
}
```

`start` / `end` syntax is always `"<trigger edge> <viewport edge>"`:
`'top bottom'` = trigger top reaches viewport bottom (entering). `'top top'` = pinned at
the top. `'center center'`, `'top 80%'`, `'bottom 20%'` all work, and
`'top top-=80'` offsets by 80px.

**`markers: true` is not optional while learning.** It draws the start/end lines for
trigger and scroller. Nine out of ten "my animation doesn't fire" questions are answered
in two seconds by looking at the markers.

Mental model of `pin`: ScrollTrigger wraps your element in a "pin spacer" of the pin's
length, then holds the element with `position: fixed`-like transforms while the spacer
scrolls past. Which is why the page gets *taller* when you pin, and why
`pinSpacing: false` (no extra space; the next section scrolls over the top) is a
completely different look — try both.

## C7. Responsive: `gsap.matchMedia`

```js
const mm = gsap.matchMedia()
mm.add({ isMobile: '(max-width: 1023px)', isDesktop: '(min-width: 1024px)' }, (ctx) => {
  const { isMobile } = ctx.conditions
  const tl = gsap.timeline({ scrollTrigger: { /* different numbers per breakpoint */ } })
  return () => tl.kill()      // reverted automatically when the query stops matching
})
```

Everything created inside the callback is built when the query matches and **fully
reverted** when it stops. This is how you avoid a desktop pin surviving into mobile
layout — an `if (window.innerWidth < 1024)` check can't do that, because it never runs
again after a resize.

## C8. Performance

- Animate `transform` and `opacity`. Everything else (width, height, top, left,
  margin) triggers layout on every frame.
- `will-change` on the handful of elements that really transform, not on everything —
  each one costs a compositor layer.
- `force3D: true` / `transform-gpu` when you want a promoted layer.
- Cap `devicePixelRatio` at 2 for canvas work.
- Serve WebP/AVIF sequences and consider halving the frame count on mobile.
- Measure with DevTools → Performance → check "frames"; look for long yellow
  scripting bars during scroll.

---

# Part D — The bugs you are going to hit

**D1. Duplicate animations in dev.** StrictMode double-invokes effects; hot reload
re-runs them. Symptom: things move twice as fast, or triggers stack up.
Fix: `useGSAP` with a `scope`, and `contextSafe` for event handlers. Check with
`ScrollTrigger.getAll().length` — it must be stable across saves.

**D2. Triggers measured against the wrong layout.** Symptom: pins engage too early/late,
or a section is pinned for the wrong distance. Cause: images/video/fonts changed the
page height after the trigger was created. Fix: `ScrollTrigger.refresh()` after the
layout settles — on `onLoadedMetadata` for videos, after the preloader, after any
conditional render that changes height.

**D3. Reloading mid-page.** The browser restores the scroll position *before* your
triggers exist, so everything measures from a scrolled state. Fix (in `App.jsx`):

```js
window.history.scrollRestoration = 'manual'
window.scrollTo({ top: 0, behavior: 'instant' })
```

**D4. Pinning and tweening the same element.** Symptom: drift, double transforms,
jumping. Fix: pin a wrapper, animate a child. Always.

**D5. `100vh` on mobile.** Includes the browser chrome, so a "full screen" section is
taller than the visible area and jumps when the toolbar hides. Use `svh` (small
viewport height) — Tailwind's `h-svh`. The original uses it everywhere; so does this
clone.

**D6. Lenis and ScrollTrigger out of sync.** Symptom: jitter, or triggers firing at the
wrong place. Fix: the three lines in §B1. Also give Lenis a chance to `resize()` when
the document height changes.

**D7. `scrub` + easing.** An ease on a scrubbed tween fights the scrollbar. `ease: 'none'`
on the scrubbed tween; put personality into eases on non-scrubbed reveals instead.

**D8. Porting to Next.js.** Any component with `useGSAP`/`useEffect` needs
`'use client'`. `next/image` needs a sized parent (`fill` + `relative`), and for canvas
frame sequences skip `next/image` entirely — you want raw `new Image()`. Guard anything
touching `window` for SSR.

**D9. Motion sensitivity.** Respect the OS setting:

```js
const mm = gsap.matchMedia()
mm.add('(prefers-reduced-motion: reduce)', () => { gsap.set('.hero-line', { clearProps: 'all' }) })
```

At minimum, don't scrub-pin someone who asked for reduced motion.

**D10. Class-based selectors and scope.** `gsap.to('.card', …)` without `scope` hits
every `.card` on the page, including ones from other components. Always pass `scope`,
or use refs.

**D11. Fighting Tailwind transforms.** If a class sets `translate-y-4` and GSAP also
animates `y`, GSAP wins (inline style) but the initial value comes from the computed
class — usually what you want, occasionally surprising. If in doubt, set the start state
in `gsap.set()`/`fromTo` and keep transforms out of the class list.

---

# Part E — Exercises (do these, don't just read)

Ordered easy → hard. Each one is a real change to this repo.

1. **Feel the parameters.** In `WatchSequence.jsx` set `end: '+=100%'`, then `'+=600%'`.
   Then `scrub: true` vs `scrub: 2`. Then delete `ease: 'none'`. Write down what each
   change does to the *feel*, not the code.
2. **Add `markers: true`** to every ScrollTrigger in the project, scroll the whole page
   once, and match each marker pair to the effect it drives. Then remove them.
3. **Reverse the wipe.** In `WatchParts.jsx` change `HIDE_UP` to
   `inset(0% 0% 0% 100%)` (clip from the left) and make the stages wipe sideways.
4. **A new section.** Add a horizontal-scroll gallery: pin a section and tween a wide
   flex row `xPercent: -100 * (panels - 1)` with `scrub`. This is the other canonical
   ScrollTrigger pattern and it uses everything from B5–B7.
5. **Word-level → character-level.** Convert `MoveWithIntention` to per-character
   reveal. Handle a window resize correctly (this is exactly why SplitText exists —
   feel the pain first, then read its docs).
6. **Mobile pass.** Wrap the sequence in `gsap.matchMedia` and use every 2nd frame
   under 768px. Halve the load, keep the effect.
7. **Reduced motion.** Make the entire page usable and pleasant with
   `prefers-reduced-motion: reduce` — no pins, no scrubs, plain fades.
8. **Swap the assets.** Shoot or render your own 60-frame sequence (a phone on a
   turntable is genuinely enough), export WebP at 1600px, drop it in
   `public/images/watch-frame-seq/` and adjust `FRAME_COUNT`. Nothing else should change.
9. **Clone a different site from scratch** using Part A only, without looking at this
   repo. That's the graduation test.

---

## Reference

- GSAP docs — <https://gsap.com/docs/v3/>
- ScrollTrigger — <https://gsap.com/docs/v3/Plugins/ScrollTrigger/>
- Ease visualiser — <https://gsap.com/docs/v3/Eases/>
- `useGSAP` — <https://gsap.com/resources/React/>
- Lenis — <https://github.com/darkroomengineering/lenis>
- GSAP forums — genuinely the best support of any animation library; the staff answer
  minimal demos within hours.

Since 2024 GSAP (including ScrollTrigger and the former Club plugins such as SplitText
and MorphSVG) is free for commercial use under Webflow's stewardship. Check the current
license before you rely on that for a paid project.
