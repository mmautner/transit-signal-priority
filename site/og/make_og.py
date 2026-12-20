"""Open Graph preview image (1200x630) for the signal-priority page: og/index.png.

    ../san-mateo-speeds/pipeline/.venv/bin/python site/og/make_og.py   # after build_site.py (needs Pillow, and Node for the wait)

The page's first picture, drawn from the same shapes as site/app.js: a bus of 9 people stuck at a red light, cars
stuck behind it, and a parent and child waiting at the stop. If the drawing changes there, change it here.
The seconds lost come from site/model.js, so the image can't disagree with the page.
"""
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent.parent))
import build_site as B  # noqa: E402

OUT = Path(B.OUT) / "og"
W, H, PAD, S = 1200, 630, 72, 2                     # S: drawn at twice the size, then shrunk, for smooth curves
BG, TEXT = "#211e1b", "#f1efe9"
SKY, STREET, WALK, BUS, WINDOW, INK, OFF, RED, HUB = "#2b3138", "#17191c", "#4a5158", "#2d7dd2", "#dcebfa", "#17181a", "#454b52", "#ff5a4c", "#8d959d"
CAR, LAMP, POLE = "#aeb6bd", "#fff3c4", "#59616a"
LATE, SIDE, RIDERS = 4, 150, 9                     # as in site/app.js


def wait():
    js = f"Math.round(require({str(HERE.parent / 'model.js')!r}).choice({LATE}, {SIDE}).saved)"
    return int(subprocess.run(["node", "-p", js], check=True, capture_output=True, text=True).stdout)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    img = Image.new("RGB", (W * S, H * S), BG)
    d = ImageDraw.Draw(img, "RGBA")                  # RGBA: see-through door glass

    def font(name, size, weight):
        f = ImageFont.truetype(str(HERE / "fonts" / name), size * S)
        f.set_variation_by_axes([weight, min(72, size) if "Newsreader" in name else 100])
        return f

    def text(x, y, s, f, fill, anchor="ls"):
        d.text((x * S, y * S), s, font=f, fill=fill, anchor=anchor)

    def rect(x, y, w, h, fill, r=0):
        d.rounded_rectangle([x * S, y * S, (x + w) * S, (y + h) * S], radius=r * S, fill=fill)

    def dot(x, y, r, fill):
        d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill=fill)

    text(W / 2, 112, B.TITLE, font("Newsreader.ttf", 46, 600), TEXT, "ms")

    # From here on, units are the page's own: a scene 350 wide and 136 tall, as on a phone, scaled up to fill the image.
    k, oy = W / 350, 160

    def box(x, y, w, h, fill, r=0):
        rect(x * k, oy + y * k, w * k, h * k, fill, r * k)

    def ball(x, y, r, fill):
        dot(x * k, oy + y * k, r * k, fill)

    outer_box, outer_ball = box, ball

    def words(x, y, s, size, fill, anchor="ls"):
        text(x * k, oy + y * k, s, font("IBMPlexSans.ttf", round(size * k), 600), fill, anchor)

    def limb(points, width, fill):
        pts = [(x * k * S, (oy + y * k) * S) for x, y in points]
        d.line(pts, fill=fill, width=round(width * k * S), joint="curve")
        for x, y in points:
            ball(x, y, width / 2, fill)

    def car(x0, y0, people, z=21 / 18):              # from the side, nose at x0, wheels on y0; z as in site/app.js
        def box(x, y, w, h, fill, r=0):
            outer_box(x0 + (x - x0) * z, y0 + (y - y0) * z, w * z, h * z, fill, r * z)

        def ball(x, y, r, fill):
            outer_ball(x0 + (x - x0) * z, y0 + (y - y0) * z, r * z, fill)

        x, y = x0, y0
        box(x - 24.3, y - 19.3, 19.6, 13, STREET, 5)      # a dark edge, so cars that overlap stay separate
        box(x - 31.3, y - 11.3, 32.6, 10.6, STREET, 4)
        box(x - 23, y - 18, 17, 11, CAR, 4)
        box(x - 21, y - 16, 13, 7, WINDOW, 2)
        for i in range(people):
            ball(x - 11.5 - 6 * i, y - 12.5, 1.9, INK)
            box(x - 14 - 6 * i, y - 10.5, 5, 2, INK, 1)
        box(x - 30, y - 10, 30, 8, CAR, 3)
        ball(x - 1.5, y - 7, 1.5, LAMP)
        for a in (7, 23):
            ball(x - a, y - 2.5, 3, INK)

    def person(x, y, z, skin, hair, coat, legs):    # standing, feet at (x, y), looking left for the bus
        for side in (-1, 1):
            limb([(x, y - 11.5 * z), (x + side * 1.5 * z, y - 6 * z), (x + side * 2.2 * z, y - 1 * z)], 2.2 * z, legs)
        box(x - 3.1 * z, y - 20.5 * z, 6.2 * z, 10 * z, coat, 2.6 * z)
        limb([(x, y - 18.5 * z), (x + 0.6 * z, y - 14.5 * z), (x - 0.6 * z, y - 11.5 * z)], 2.1 * z, coat)
        hy = y - 24 * z
        ball(x - 0.2 * z, hy, 3.1 * z, skin)
        cx, cy, r = (x + 0.2 * z) * k * S, (oy + (hy - 0.3 * z) * k) * S, 3.4 * z * k * S
        d.chord([cx - r, cy - r, cx + r, cy + r], 207, 36, fill=hair)

    road, line, length = 114, 175, 105
    pole, street = line + 6, line + 40
    rect(0, oy, W, H - oy, SKY)
    box(0, road - 10, 350, 40, STREET)
    box(-9, road + 6, street - 24, 30, WALK, 9)
    box(street + 33, road + 6, 200, 30, WALK, 9)
    d.polygon([(x * k * S, (oy + y * k) * S) for x, y in ((street - 25, road), (street - 8, road - 66), (street + 8, road - 66), (street + 25, road))], fill=STREET)
    box(pole - 2, 50, 4, road - 60, POLE)
    box(line, road - 10, 4, 16, RED)
    box(pole - 12, 3, 24, 60, INK, 6)
    for i, c in enumerate((RED, OFF, OFF)):
        ball(pole, 14 + 19 * i, 8, c)

    for n in range(5):                              # two lanes of cars, the nearer one queued behind the bus
        car(line - 5 - 39 * n, road - 7, 2 - n % 2)
    for n in range(2):
        car(line - 11 - length - 39 * n, road + 4, 1 + n % 2)

    x, top, step = line - 5 - length, road - 48, (length - 18) / 19
    box(x, top, length, 42, BUS, 6)
    box(x + 5, top + 4, length - 10, 28, WINDOW, 3)
    taken = {i * 11 % 40 for i in range(RIDERS)}     # 40 seats, people spread out
    for i in range(40):
        hx, hy = x + 9 + step * (i % 20), top + (17 if i < 20 else 27)
        if i in taken:
            ball(hx, hy, step * 0.48, INK)
        else:
            box(hx - step * 0.3, hy - 2, step * 0.6, 5, "#9fb6cc", 1)
    for a in (0.18, 0.69):
        ball(x + length * a, road - 6, 8, INK)
        ball(x + length * a, road - 6, 3, HUB)
    box(x + length - 3, top + 33, 3, 5, LAMP, 1)
    box(x, top + 33, 2, 5, RED, 1)
    for a in (0.5, 0.88):                           # doors, shut
        for side in (-6, 0):
            px = x + length * a + side
            d.rectangle([px * k * S, (oy + (top + 5) * k) * S, (px + 6) * k * S, (oy + (top + 41) * k) * S],
                        fill=(195, 220, 244, 90), outline="#1d5796", width=round(1.2 * k * S))

    door = 337 - length * 0.12                      # where the front door will be when the bus gets there
    person(door - 9, road + 14, 0.66, "#e3b48c", "#4a2c1a", "#ffd84d", "#d98fb0")
    person(door + 3, road + 14, 1, "#e3b48c", "#2a1d17", "#7fb3ff", "#b9a27c")
    box(341, 50, 3, road - 36, "#9aa3ab")
    box(281, 46, 64, 16, TEXT, 3)
    words(313, 58, "BUS STOP", 11, INK, "ms")

    words(14, 34, f"{wait()} sec", 30, RED)
    words(14, 56, "lost per rider", 15, TEXT)
    text(14 * k, H - 18, f"maxmautner.com{B.BASE.rstrip('/')}", font("IBMPlexSans.ttf", 24, 500), TEXT)
    img.resize((W, H), Image.LANCZOS).save(OUT / "index.png", optimize=True)
    print(f"wrote {OUT / 'index.png'}", file=sys.stderr)


if __name__ == "__main__":
    main()
