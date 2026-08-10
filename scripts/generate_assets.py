"""
Procedural asset generator for the Eternal clone.

Why this exists
---------------
The original site (eternal.webxnepal.com) ships a 119-frame WebP photo sequence,
three product "part" photos per column, and several mp4 clips. Those files are
someone else's licensed work, so this project ships *its own* look-alike assets
instead: a stylized watch rendered with Pillow, exported as a 120-frame sequence
plus a few short mp4 loops (via ffmpeg).

The point of the exercise is the animation technique, not the pixels. Everything
here is deliberately simple to read: if you drop in a real photo sequence with the
same file naming (`public/images/watch-frame-seq/<n>.webp`, 1-indexed) the React
code keeps working untouched.

Run:  python3 scripts/generate_assets.py
"""

from __future__ import annotations

import math
import shutil
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
SEQ_DIR = PUBLIC / "images" / "watch-frame-seq"
PART_DIR = PUBLIC / "images" / "parts"
PRODUCT_DIR = PUBLIC / "images" / "product"
VIDEO_DIR = PUBLIC / "videos"

FRAME_COUNT = 120          # matches the 119 frames of the original, rounded up
FRAME_SIZE = (1600, 900)   # 16:9 -- the canvas cover-fits it to any viewport
SS = 2                     # supersampling factor for cheap anti-aliasing

GOLD = (242, 191, 111)
GOLD_DARK = (150, 108, 46)
GOLD_LIGHT = (255, 231, 180)
STEEL = (208, 208, 208)
INK = (12, 14, 14)


# --------------------------------------------------------------------------- #
# drawing helpers
# --------------------------------------------------------------------------- #
def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def mix(c1, c2, t: float):
    return tuple(int(round(lerp(c1[i], c2[i], t))) for i in range(3))


def ease_in_out(t: float) -> float:
    return 3 * t * t - 2 * t * t * t


def ring(draw: ImageDraw.ImageDraw, cx, cy, r, width, fill):
    draw.ellipse(
        [cx - r, cy - r, cx + r, cy + r],
        outline=fill,
        width=int(round(width)),
    )


def radial_gold_ring(img: Image.Image, cx, cy, r_out, r_in, angle_offset=0.0):
    """Fake a brushed-metal ring by stacking many thin arcs of shifting colour."""
    draw = ImageDraw.Draw(img)
    steps = 180
    for i in range(steps):
        a0 = 360 * i / steps
        a1 = a0 + 360 / steps + 0.8
        # two bright highlights, opposite each other -> reads as a polished bevel
        phase = math.radians(a0 * 2 + angle_offset)
        t = (math.sin(phase) + 1) / 2
        colour = mix(GOLD_DARK, GOLD_LIGHT, t ** 1.5)
        draw.arc(
            [cx - (r_out + r_in) / 2, cy - (r_out + r_in) / 2,
             cx + (r_out + r_in) / 2, cy + (r_out + r_in) / 2],
            a0, a1, fill=colour, width=int(round(r_out - r_in)),
        )


def draw_watch(
    size,
    *,
    scale=1.0,
    spin=0.0,
    hand_angle=0.0,
    dial_colour=INK,
    background=None,
    shadow=True,
    exploded=0.0,
):
    """Render one watch. Returns an RGBA image at `size`.

    scale       1.0 == case diameter is 62% of the shorter edge
    spin        rotates the bezel / indices (degrees)
    hand_angle  rotates the minute hand (degrees)
    exploded    0..1, lifts the bezel ring outward (used for the parts images)
    """
    w, h = size[0] * SS, size[1] * SS
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    if background is not None:
        img.paste(background + (255,), [0, 0, w, h])
    draw = ImageDraw.Draw(img)

    cx, cy = w / 2, h / 2
    r_case = min(w, h) * 0.31 * scale

    if shadow:
        shadow_layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        sd = ImageDraw.Draw(shadow_layer)
        sd.ellipse(
            [cx - r_case * 1.02, cy - r_case * 0.95 + r_case * 0.16,
             cx + r_case * 1.02, cy + r_case * 0.95 + r_case * 0.16],
            fill=(0, 0, 0, 90),
        )
        shadow_layer = shadow_layer.filter(ImageFilter.GaussianBlur(r_case * 0.10))
        img.alpha_composite(shadow_layer)

    # ---- strap (two tapered blocks above/below the case) -------------------
    strap_w = r_case * 0.92
    for direction in (-1, 1):
        top = cy + direction * r_case * 0.92
        end = cy + direction * min(w, h) * 0.62
        draw.polygon(
            [
                (cx - strap_w / 2, top),
                (cx + strap_w / 2, top),
                (cx + strap_w * 0.34, end),
                (cx - strap_w * 0.34, end),
            ],
            fill=(26, 22, 20, 255),
        )

    # ---- outer case ring --------------------------------------------------
    lift = r_case * 0.18 * exploded
    radial_gold_ring(img, cx, cy - lift, r_case + lift * 0.2, r_case * 0.86, spin)
    ring(draw, cx, cy - lift, r_case * 1.005, r_case * 0.02, GOLD_DARK)

    # ---- dial -------------------------------------------------------------
    r_dial = r_case * 0.84
    draw.ellipse([cx - r_dial, cy - r_dial, cx + r_dial, cy + r_dial], fill=dial_colour + (255,))
    # subtle sunburst on the dial
    for i in range(120):
        a = math.radians(360 * i / 120 + spin * 0.4)
        t = (math.sin(a * 3) + 1) / 2
        draw.line(
            [cx, cy, cx + math.cos(a) * r_dial, cy + math.sin(a) * r_dial],
            fill=mix(dial_colour, (90, 90, 90), 0.18 * t), width=int(SS * 2),
        )
    ring(draw, cx, cy, r_dial, r_case * 0.012, (60, 60, 60))

    # ---- indices ----------------------------------------------------------
    for i in range(60):
        a = math.radians(-90 + 6 * i + spin)
        long = i % 5 == 0
        r0 = r_dial * (0.80 if long else 0.88)
        r1 = r_dial * 0.95
        draw.line(
            [cx + math.cos(a) * r0, cy + math.sin(a) * r0,
             cx + math.cos(a) * r1, cy + math.sin(a) * r1],
            fill=GOLD if long else (150, 150, 150),
            width=int(SS * (4 if long else 2)),
        )

    # ---- sub-dial ---------------------------------------------------------
    sub_r = r_dial * 0.22
    sub_c = (cx, cy + r_dial * 0.42)
    draw.ellipse([sub_c[0] - sub_r, sub_c[1] - sub_r, sub_c[0] + sub_r, sub_c[1] + sub_r],
                 fill=mix(dial_colour, (255, 255, 255), 0.08) + (255,))
    ring(draw, sub_c[0], sub_c[1], sub_r, r_case * 0.008, GOLD_DARK)

    # ---- hands ------------------------------------------------------------
    def hand(angle_deg, length, width, colour, tail=0.18):
        a = math.radians(angle_deg - 90)
        draw.line(
            [cx - math.cos(a) * r_dial * tail, cy - math.sin(a) * r_dial * tail,
             cx + math.cos(a) * r_dial * length, cy + math.sin(a) * r_dial * length],
            fill=colour, width=int(SS * width),
        )

    hand(hand_angle * 12, 0.52, 9, GOLD_LIGHT)          # hour
    hand(hand_angle, 0.78, 6, GOLD)                     # minute
    hand(hand_angle * 60 % 360, 0.84, 2, (220, 120, 90))  # second
    draw.ellipse([cx - r_case * 0.035, cy - r_case * 0.035,
                  cx + r_case * 0.035, cy + r_case * 0.035], fill=GOLD_LIGHT)

    # ---- crystal glare ----------------------------------------------------
    glare = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glare)
    gd.ellipse([cx - r_dial * 0.9, cy - r_dial * 1.15,
                cx + r_dial * 0.25, cy - r_dial * 0.1], fill=(255, 255, 255, 34))
    glare = glare.filter(ImageFilter.GaussianBlur(r_case * 0.06))
    img.alpha_composite(glare)

    return img.resize(size, Image.LANCZOS)


# --------------------------------------------------------------------------- #
# generators
# --------------------------------------------------------------------------- #
def generate_sequence() -> None:
    """The hero scroll sequence: watch rotates + pushes toward the camera."""
    SEQ_DIR.mkdir(parents=True, exist_ok=True)
    for n in range(1, FRAME_COUNT + 1):
        t = (n - 1) / (FRAME_COUNT - 1)
        e = ease_in_out(t)
        frame = draw_watch(
            FRAME_SIZE,
            scale=lerp(0.72, 1.55, e),
            spin=lerp(0, 300, t),
            hand_angle=lerp(0, 220, t),
            dial_colour=mix(INK, (30, 28, 26), t),
            background=(255, 255, 255),
        )
        frame.convert("RGB").save(SEQ_DIR / f"{n}.webp", "WEBP", quality=78, method=4)
    print(f"  {FRAME_COUNT} sequence frames -> {SEQ_DIR.relative_to(ROOT)}")


def generate_parts() -> None:
    """Three columns x three stacked stages for the clip-path reveal section."""
    PART_DIR.mkdir(parents=True, exist_ok=True)
    stages = [
        dict(dial_colour=(207, 207, 207), exploded=0.0, spin=0),      # s1 blueprint
        dict(dial_colour=(24, 24, 27), exploded=0.55, spin=25),       # s2 exploded
        dict(dial_colour=INK, exploded=0.0, spin=50),                 # s3 finished
    ]
    for col, base_spin in enumerate([0, 40, 80], start=1):
        for stage_i, stage in enumerate(stages, start=1):
            img = draw_watch(
                (900, 1200),
                scale=1.15,
                spin=stage["spin"] + base_spin,
                hand_angle=40 * col,
                dial_colour=stage["dial_colour"],
                exploded=stage["exploded"],
                shadow=stage_i != 1,
            )
            img.save(PART_DIR / f"p{col}-s{stage_i}.webp", "WEBP", quality=85)
    print(f"  9 part images -> {PART_DIR.relative_to(ROOT)}")


def generate_product() -> None:
    """Transparent hero watch used by the pinned 'floating watch' overlay."""
    PRODUCT_DIR.mkdir(parents=True, exist_ok=True)
    draw_watch((1200, 1200), scale=1.25, spin=18, hand_angle=140).save(
        PRODUCT_DIR / "animated-watch.webp", "WEBP", quality=88
    )
    print(f"  1 product image -> {PRODUCT_DIR.relative_to(ROOT)}")


def generate_videos() -> None:
    """Short silent loops for the hero + craftsmanship panels."""
    if not shutil.which("ffmpeg"):
        print("  ffmpeg not found -- skipping videos (components fall back to a poster)")
        return
    VIDEO_DIR.mkdir(parents=True, exist_ok=True)
    tmp = ROOT / ".tmp-video-frames"
    clips = {
        "hero.mp4": dict(size=(1280, 1600), dial=INK, spin0=0, spin1=90),
        "craft-1.mp4": dict(size=(1280, 1280), dial=(20, 20, 22), spin0=0, spin1=60),
        "craft-2.mp4": dict(size=(1280, 1280), dial=(26, 22, 20), spin0=90, spin1=150),
        "craft-3.mp4": dict(size=(1280, 1280), dial=(16, 18, 20), spin0=180, spin1=240),
    }
    for name, cfg in clips.items():
        if tmp.exists():
            shutil.rmtree(tmp)
        tmp.mkdir()
        n_frames = 60
        for i in range(n_frames):
            t = i / n_frames
            draw_watch(
                cfg["size"],
                scale=lerp(1.0, 1.06, math.sin(t * math.pi)),
                spin=lerp(cfg["spin0"], cfg["spin1"], t),
                hand_angle=t * 360,
                dial_colour=cfg["dial"],
                background=(6, 7, 7),
            ).convert("RGB").save(tmp / f"{i:03d}.png")
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-framerate", "24",
             "-i", str(tmp / "%03d.png"), "-c:v", "libx264", "-pix_fmt", "yuv420p",
             "-crf", "30", "-movflags", "+faststart", str(VIDEO_DIR / name)],
            check=True,
        )
        print(f"  {name}")
    shutil.rmtree(tmp, ignore_errors=True)


def main() -> None:
    print("Generating assets (this takes ~1-2 minutes)...")
    generate_sequence()
    generate_parts()
    generate_product()
    generate_videos()
    print("Done.")


if __name__ == "__main__":
    main()
