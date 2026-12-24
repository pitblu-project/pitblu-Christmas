"""Optimise editable Christmas cutouts and generate isolated, aligned light overlays.

Run from any directory with Python and Pillow installed.
"""

from pathlib import Path

from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "artwork" / "christmas"
OUTPUT = ROOT / "public" / "assets"
WIDTH, HEIGHT = 832, 490

LIGHTS = {
    "left": {
        "wire": "M-16 252 C 36 255 72 239 112 274 S 191 333 249 302 C 258 355 302 402 362 405 C 397 417 431 362 448 379 Q 477 401 513 423 T 611 456 Q 661 451 690 483",
        "bulbs": [(11, 246), (246, 302), (366, 405), (448, 379), (514, 422), (607, 453)],
    },
    "right": {
        "wire": "M185 484 Q 214 443 234 444 Q 254 421 279 385 Q 308 369 323 404 Q 361 436 440 433 C 477 424 508 361 565 347 Q 637 355 657 339 C 710 318 760 301 802 270 L 833 258",
        "bulbs": [(232, 445), (279, 383), (365, 409), (441, 433), (565, 347), (803, 271)],
    },
}


def prepare_foliage(side):
    original = Image.open(SOURCE / f"foliage-{side}-source.png").convert("RGBA")
    original = original.crop(original.getchannel("A").getbbox())
    art = original.resize((WIDTH * 2, HEIGHT * 2), Image.Resampling.LANCZOS)
    rgb = art.convert("RGB")
    rgb = ImageEnhance.Color(rgb).enhance(0.90)
    rgb = ImageEnhance.Brightness(rgb).enhance(0.79)
    red, green, blue = rgb.split()
    red = red.point(lambda value: int(value * 0.94))
    blue = blue.point(lambda value: min(255, int(value * 1.07)))
    art = Image.merge("RGBA", (red, green, blue, art.getchannel("A")))
    art.save(OUTPUT / f"foliage-{side}.webp", quality=85, method=6, exact=True)


def prepare_lights(side):
    spec = LIGHTS[side]
    bulbs = "\n".join(
        f'    <use href="#bulb" x="{x}" y="{y}" transform="rotate({angle} {x} {y})"/>'
        for (x, y), angle in zip(spec["bulbs"], (15, -31, 18, 32, -24, 6), strict=True)
    )
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {HEIGHT}">
  <defs>
    <radialGradient id="glow">
      <stop stop-color="#ffe9a2" stop-opacity=".82"/>
      <stop offset=".2" stop-color="#ffce74" stop-opacity=".54"/>
      <stop offset=".47" stop-color="#ffc14c" stop-opacity=".20"/>
      <stop offset="1" stop-color="#ffb63e" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="hot" cx=".34" cy=".29" r=".76">
      <stop stop-color="#fffefa"/><stop offset=".56" stop-color="#fff8d4"/>
      <stop offset="1" stop-color="#ffde8f"/>
    </radialGradient>
    <g id="bulb">
      <circle r="32" fill="url(#glow)"/>
      <path d="M0 3v9" stroke="#806038" stroke-width="3.8" stroke-linecap="round"/>
      <ellipse rx="6.4" ry="7.7" fill="url(#hot)"/>
      <ellipse cx="-2" cy="-1.8" rx="2.8" ry="3.4" fill="#fffefa"/>
    </g>
  </defs>
  <path d="{spec["wire"]}" fill="none" stroke="#140e08" stroke-opacity=".83" stroke-width="2.6"/>
  <path d="{spec["wire"]}" fill="none" stroke="#b6954b" stroke-opacity=".83" stroke-width="1.1"/>
  <g>
{bulbs}
  </g>
</svg>
'''
    (OUTPUT / f"foliage-lights-{side}.svg").write_text(svg, encoding="utf-8", newline="\n")


if __name__ == "__main__":
    for corner in LIGHTS:
        prepare_foliage(corner)
        prepare_lights(corner)
