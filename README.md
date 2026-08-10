# Eternal — React + GSAP study clone

A from-scratch rebuild of the homepage of <https://eternal.webxnepal.com/>, built to
learn scroll-driven animation with GSAP + ScrollTrigger in React.

Two documents, and they are the actual deliverable — this file is just how to run it:

- **[`BUILD-FROM-SCRATCH.md`](./BUILD-FROM-SCRATCH.md)** — the line-by-line build log.
  23 steps, in typing order, every file complete, and for every block: what the element
  is, which class positions it, what is animated and what breaks if you do it the
  obvious-but-wrong way. Start here if you want to build it yourself.
- **[`GUIDE.md`](./GUIDE.md)** — the method and the theory: how to take any site apart,
  each animation technique in isolation, the GSAP mental model, the bug list, exercises.

## Run it

Requires Node 20.19+ (or 22.12+) and Python 3 with Pillow for the asset step.

```bash
npm install
python3 scripts/generate_assets.py   # ~2-5 min: renders the 120-frame sequence + mp4 loops
npm run dev                          # http://localhost:5173
```

`npm run build` / `npm run preview` for a production build, `npm run lint` for oxlint.

The generated assets are not committed (see `.gitignore`) — regenerate them, or drop in
your own files using the same names:

```
public/images/watch-frame-seq/1.webp … 120.webp   scroll sequence (1-indexed)
public/images/parts/p{1,2,3}-s{1,2,3}.webp        3 columns x 3 reveal stages
public/images/product/animated-watch.webp         the floating watch
public/videos/hero.mp4, craft-{1,2,3}.mp4         background loops
```

## Where everything lives

```
src/
  lib/gsap.js                  plugin registration in one place
  hooks/useLenis.js            smooth-scroll context
  hooks/useResponsive.js       media-query hook for layout decisions
  components/
    SmoothScroll.jsx           Lenis <-> ScrollTrigger wiring        (GUIDE B1)
    Preloader.jsx              % counter, enter gate, curtain        (GUIDE B2)
    AnimatedText.jsx           per-character hover swap              (GUIDE B3)
    Navbar.jsx                 toggleClass scroll state             (GUIDE B9)
    Hero.jsx                   mask-reveal intro timeline            (GUIDE B4)
    TextDivider.jsx            play-once reveal
    WatchSequence.jsx          pinned 120-frame canvas scrub         (GUIDE B5)
    MoveWithIntention.jsx      word-by-word scrubbed reveal          (GUIDE B8)
    CraftPanels.jsx            alternating panels + counters         (GUIDE B8)
    WatchParts.jsx             pinned clip-path stage reveals        (GUIDE B6)
    FloatingWatch.jsx          zero-height pinned overlay            (GUIDE B7)
    Priorities.jsx             landing zone for the overlay
    Footer.jsx
scripts/generate_assets.py     procedural stand-ins for the original media
```

`App.jsx` documents why the section order matters — `FloatingWatch` must stay between
`WatchParts` and `Priorities`.

## Not a copy of the original

Design, copy and layout follow the original for study purposes. The images, video, fonts
and logo here are generated or substituted (Cormorant Garamond / Jost instead of the
licensed Saldo / TT Fors), and the stack is Vite instead of Next.js. Don't ship this as
a product.
