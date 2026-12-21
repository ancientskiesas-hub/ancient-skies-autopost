"""Ancient Skies branded cards for the news posts (Matthew, Dec 18, 2026).

Facebook gets one 16:9 card; Instagram gets a 4-slide 1080x1350 carousel. Both are built
from the post's space-agency image, which is always shown whole: the photo panel takes the picture's own shape, no bars.

Optional "card" block in post.json (the hourly run writes it):
  "card": {
    "tag": "DEEP CUT",                     # pill above the headline (SPACE NEWS, ON THIS DAY, DEEP CUT...)
    "headline": "Iapetus has a mountain ridge around its waist",
    "highlight": ["mountain ridge"],       # words drawn in the accent color
    "slides": ["details text", "one more thing text"],   # carousel slides 2 and 3
    "question": "What do you think made it?"            # carousel slide 4
  }
Without it, the headline is the post's first sentence and the carousel is shorter.

  python tools/x_cards.py <post folder>       -> writes fb_card.jpg and ig_1.jpg ... ig_N.jpg
"""
import json, pathlib, re, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance

ROOT = pathlib.Path(__file__).resolve().parent.parent
FONTS = ROOT / "tools" / "fonts"
LOGO = ROOT / "studio" / "brand" / "logo_mark_transparent.png"
NAVY, PURPLE = (9, 12, 38), (46, 30, 84)
ACCENT = (150, 168, 255)          # periwinkle from the logo's sky
WHITE, SOFT = (255, 255, 255), (214, 220, 245)
IG_HANDLE = "@ancientskiesas"


def font(name, size):
    return ImageFont.truetype(str(FONTS / name), size)


def bold(s): return font("Poppins-Bold.ttf", s)
def medium(s): return font("Poppins-Medium.ttf", s)
def body(s): return font("Inter-Regular.otf", s)
def semi(s): return font("Inter-SemiBold.otf", s)


def strip_emoji(t):
    return re.sub(r"[\U0001F000-\U0001FFFF\u2600-\u27BF\uFE0F]", "", t).strip()


def logo(h):
    im = Image.open(LOGO).convert("RGBA")
    im = im.crop(im.getbbox())
    white = Image.new("RGBA", im.size, (255, 255, 255, 255))
    white.putalpha(im.getchannel("A"))
    return white.resize((round(im.width * h / im.height), h), Image.LANCZOS)


def cover(img, w, h):
    s = max(w / img.width, h / img.height)
    r = img.resize((max(w, round(img.width * s)), max(h, round(img.height * s))), Image.LANCZOS)
    x, y = (r.width - w) // 2, (r.height - h) // 2
    return r.crop((x, y, x + w, y + h))


def contain_blurfill(img, w, h):
    """Whole image fitted inside w x h, empty sides filled with a blurred, enlarged copy."""
    small = img.convert("L").resize((64, 64))
    edge = [small.getpixel((x, y)) for x in range(64) for y in (0, 1, 62, 63)] + \
           [small.getpixel((x, y)) for y in range(64) for x in (0, 1, 62, 63)]
    if sum(edge) / len(edge) < 22:   # black-sky photo: a plain dark fill looks cleaner than a blur
        bg = Image.new("RGB", (w, h), (0, 0, 0))
    else:
        bg = cover(img, w, h).filter(ImageFilter.GaussianBlur(30))
        bg = ImageEnhance.Brightness(bg).enhance(0.6)
    s = min(w / img.width, h / img.height)
    fg = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
    bg.paste(fg, ((w - fg.width) // 2, (h - fg.height) // 2))
    return bg


def fit_photo(img, maxw, maxh, max_aspect=2.4):
    """Whole photo scaled to fit inside maxw x maxh; the panel takes the photo's own shape,
    so wide or tall pictures get no black/blurred bars (Matthew, Dec 18, 2026). Only extreme
    panoramas (wider than max_aspect) are trimmed a little at the sides."""
    if img.width / img.height > max_aspect:
        nw = round(img.height * max_aspect)
        x = (img.width - nw) // 2
        img = img.crop((x, 0, x + nw, img.height))
    s = min(maxw / img.width, maxh / img.height)
    return img.resize((max(1, round(img.width * s)), max(1, round(img.height * s))), Image.LANCZOS)


def backdrop(img, w, h):
    """Blurred, darkened photo under a navy-to-purple wash (the brand's dusk sky)."""
    base = cover(img, w, h).filter(ImageFilter.GaussianBlur(45)) if img else Image.new("RGB", (w, h), NAVY)
    base = ImageEnhance.Brightness(base).enhance(0.45)
    grad = Image.new("RGB", (w, h))
    gd = ImageDraw.Draw(grad)
    for y in range(h):
        t = y / max(1, h - 1)
        gd.line([(0, y), (w, y)], fill=tuple(round(NAVY[i] * (1 - t) + PURPLE[i] * t) for i in range(3)))
    return Image.blend(base, grad, 0.62)


def rounded(panel, r):
    m = Image.new("L", panel.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, panel.width - 1, panel.height - 1], r, fill=255)
    return m


def paste_panel(canvas, panel, xy, r=28):
    sh = Image.new("RGBA", (panel.width + 60, panel.height + 60), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle([30, 30, 30 + panel.width, 30 + panel.height], r, fill=(0, 0, 0, 150))
    sh = sh.filter(ImageFilter.GaussianBlur(16))
    canvas.paste(sh, (xy[0] - 30, xy[1] - 22), sh)
    canvas.paste(panel, xy, rounded(panel, r))
    ImageDraw.Draw(canvas).rounded_rectangle([xy[0], xy[1], xy[0] + panel.width - 1, xy[1] + panel.height - 1], r,
                                             outline=(255, 255, 255, 60), width=2)


def brand_header(canvas, x, y, h):
    lg = logo(h)
    canvas.paste(lg, (x, y), lg)
    d = ImageDraw.Draw(canvas)
    f = bold(round(h * 0.42))
    tx, ty = x + lg.width + round(h * 0.28), y + h // 2
    d.text((tx, ty), "ANCIENT SKIES", font=f, fill=WHITE, anchor="lm")


def pill(canvas, x, y, text, size):
    d = ImageDraw.Draw(canvas)
    f = bold(size)
    w = d.textlength(text, font=f)
    padx, h = round(size * 0.8), round(size * 1.9)
    d.rounded_rectangle([x, y, x + w + 2 * padx, y + h], h // 2, fill=ACCENT)
    d.text((x + padx, y + h / 2), text, font=f, fill=NAVY, anchor="lm")
    return h


def words_with_color(text, highlight):
    hl = [h.lower() for h in (highlight or [])]
    spans = []  # (start, end) char ranges to color
    low = text.lower()
    for h in hl:
        i = low.find(h)
        if i >= 0:
            spans.append((i, i + len(h)))
    out, pos = [], 0
    for m in re.finditer(r"\S+", text):
        on = any(s <= m.start() < e for s, e in spans)
        out.append((m.group(), on))
    return out


def wrap_words(d, words, f, maxw):
    lines, cur = [], []
    for w, on in words:
        test = " ".join(x for x, _ in cur + [(w, on)])
        if cur and d.textlength(test, font=f) > maxw:
            lines.append(cur)
            cur = [(w, on)]
        else:
            cur.append((w, on))
    if cur:
        lines.append(cur)
    return lines


def fit_headline(d, text, highlight, maxw, maxh, start, minsize=34, lh=1.12):
    words = words_with_color(text, highlight)
    size = start
    while size > minsize:
        f = bold(size)
        lines = wrap_words(d, words, f, maxw)
        if len(lines) * size * lh <= maxh:
            return f, lines, size
        size -= 2
    f = bold(minsize)
    return f, wrap_words(d, words, f, maxw), minsize


def draw_headline(d, x, y, f, lines, size, lh=1.12, align="left", width=0):
    space = d.textlength(" ", font=f)
    for i, ln in enumerate(lines):
        lw = sum(d.textlength(w, font=f) for w, _ in ln) + space * (len(ln) - 1)
        cx = x + (width - lw) / 2 if align == "center" else x
        for w, on in ln:
            d.text((cx, y + i * size * lh), w, font=f, fill=ACCENT if on else WHITE)
            cx += d.textlength(w, font=f) + space
    return y + len(lines) * size * lh


def wrap_text(d, text, f, maxw):
    out = []
    for para in text.split("\n"):
        if not para.strip():
            out.append("")
            continue
        cur = ""
        for w in para.split():
            t = (cur + " " + w).strip()
            if cur and d.textlength(t, font=f) > maxw:
                out.append(cur)
                cur = w
            else:
                cur = t
        out.append(cur)
    return out


def credit_of(post):
    m = re.search(r"(?:📷|🎥|Image:|Video:)\s*(.+)$", post.get("text", "").strip())
    return m.group(1).strip() if m else ""


def headline_of(post):
    c = post.get("card") or {}
    if c.get("headline"):
        return c["headline"]
    first = re.split(r"(?<=[.!?])\s", strip_emoji(post["text"]).split("\n")[0])[0]
    return first[:120]


# ---------------------------------------------------------------- Facebook / X style 16:9 card
def fb_card(img, post, out):
    W, H = 1600, 900
    c = post.get("card") or {}
    cv = backdrop(img, W, H).convert("RGBA")
    if img:
        ph = fit_photo(img, 880, 780)
        px = W - 72 - ph.width
        paste_panel(cv, ph, (px, (H - ph.height) // 2))
        textw = px - 72 - 64
    else:
        textw = 1400
    d = ImageDraw.Draw(cv)
    brand_header(cv, 72, 70, 74)
    y = 230
    y += pill(cv, 72, y, (c.get("tag") or "SPACE NEWS").upper(), 24) + 34
    # Keep attribution in the headline column, growing upward from the footer.
    cr = credit_of(post)
    headline_bottom = 750
    if cr:
        label = ("Image: " if post.get("image") else "Video: ") + cr
        face = medium(22)
        rows = []
        for row in wrap_text(d, label, face, textw):
            # A single long handle or URL can exceed the column on its own.
            while d.textlength(row, font=face) > textw:
                cut = len(row) - 1
                while cut > 1 and d.textlength(row[:cut], font=face) > textw:
                    cut -= 1
                rows.append(row[:cut])
                row = row[cut:]
            rows.append(row)
        baseline = 830 - 32 * (len(rows) - 1)
        headline_bottom = baseline - 80
        for i, row in enumerate(rows):
            d.text((72, baseline + 32 * i), row, font=face, fill=SOFT, anchor="ls")
    f, lines, size = fit_headline(d, headline_of(post), c.get("highlight"), textw, headline_bottom - y, 72)
    draw_headline(d, 72, y, f, lines, size)
    cv.convert("RGB").save(out, quality=92)


# ---------------------------------------------------------------- Instagram 4:5 carousel
def ig_frame(img, page, total):
    W, H = 1080, 1350
    cv = backdrop(img, W, H).convert("RGBA")
    brand_header(cv, 64, 56, 64)
    d = ImageDraw.Draw(cv)
    if total > 1:  # little page dots, top right
        for i in range(total):
            cx = W - 64 - (total - 1 - i) * 26
            d.ellipse([cx - 7, 81, cx + 7, 95], fill=WHITE if i == page else (96, 102, 140))
    return cv, d


def ig_hook(img, post, total):
    cv, d = ig_frame(img, 0, total)
    c = post.get("card") or {}
    y = 160
    if img:
        ph = fit_photo(img, 952, 700)
        paste_panel(cv, ph, ((1080 - ph.width) // 2, y))
        y += ph.height + 44
    else:
        y += 200
    y += pill(cv, 64, y, (c.get("tag") or "SPACE NEWS").upper(), 24) + 28
    f, lines, size = fit_headline(d, headline_of(post), c.get("highlight"), 952, 1350 - y - 90, 74)
    draw_headline(d, 64, y, f, lines, size)
    if total > 1:
        d.text((1016, 1300), "Swipe  →", font=semi(28), fill=SOFT, anchor="rs")
    cr = credit_of(post)
    if cr:
        d.text((64, 1300), ("Image: " if post.get("image") else "Video: ") + cr, font=medium(20), fill=SOFT, anchor="ls")
    return cv


def ig_text(img, post, page, total, label, text):
    cv, d = ig_frame(img, page, total)
    y = 250
    y += pill(cv, 64, y, label, 26) + 50
    f = body(46)
    lines = wrap_text(d, text, f, 952)
    for i, ln in enumerate(lines):
        d.text((64, y + i * 66), ln, font=f, fill=WHITE)
    top = y + len(lines) * 66 + 50
    if img and 1240 - top >= 300:   # the photo again underneath, so the slide doesn't feel empty
        ph = fit_photo(img, 952, min(560, 1240 - top))
        paste_panel(cv, ph, ((1080 - ph.width) // 2, round(top)))
    if page < total - 1:
        d.text((1016, 1300), "Swipe  →", font=semi(28), fill=SOFT, anchor="rs")
    return cv


def ig_question(img, post, page, total):
    cv, d = ig_frame(img, page, total)
    q = (post.get("card") or {}).get("question", "")
    y = 360
    pill_w = d.textlength("YOUR TURN", font=bold(26)) + 2 * round(26 * 0.8)
    pill(cv, round((1080 - pill_w) / 2), y, "YOUR TURN", 26)
    y += 110
    f, lines, size = fit_headline(d, q, [], 900, 420, 70)
    y = draw_headline(d, 90, y, f, lines, size, align="center", width=900) + 80
    lg = logo(150)
    cv.paste(lg, ((1080 - lg.width) // 2, round(y)), lg)
    d.text((540, y + 210), "Tell us in the comments", font=semi(34), fill=SOFT, anchor="mm")
    d.text((540, y + 270), f"Follow {IG_HANDLE} for daily space news", font=semi(34), fill=ACCENT, anchor="mm")
    return cv


def build(folder):
    folder = pathlib.Path(folder)
    post = json.loads((folder / "post.json").read_text())
    img = None
    if post.get("image") and (folder / post["image"]).exists():
        img = Image.open(folder / post["image"]).convert("RGB")
    elif post.get("card_image") and (folder / post["card_image"]).exists():  # still frame for video posts
        img = Image.open(folder / post["card_image"]).convert("RGB")
    fb_card(img, post, folder / "fb_card.jpg")
    c = post.get("card") or {}
    slides = [s for s in c.get("slides", []) if s.strip()][:2]
    total = 1 + len(slides) + (1 if c.get("question") else 0)
    pages = [ig_hook(img, post, total)]
    for i, s in enumerate(slides):
        pages.append(ig_text(img, post, 1 + i, total, "THE DETAILS" if i == 0 else "ONE MORE THING", s))
    if c.get("question"):
        pages.append(ig_question(img, post, total - 1, total))
    for old in folder.glob("ig_*.jpg"):
        old.unlink()
    out = []
    for i, p in enumerate(pages, 1):
        path = folder / f"ig_{i}.jpg"
        p.convert("RGB").save(path, quality=92)
        out.append(path.name)
    return ["fb_card.jpg"], out


if __name__ == "__main__":
    print(build(sys.argv[1]))
