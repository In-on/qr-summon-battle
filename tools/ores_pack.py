# -----------------------------------------------------------------------------
# Blender で描いた鉱石（tools/ores_blender.py の出力）に、まわりの光ときらめきを足して
# ores.js（window.ORE_IMG）を作り直す。
#   python tools/ores_pack.py 描いたフォルダ
# -----------------------------------------------------------------------------
import sys, os, io, base64, json, random, math
from PIL import Image, ImageFilter, ImageDraw, ImageChops

SRC = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = 240  # ゲームに入れる大きさ（px）

# 色はゲームの MATS[k].c、ランク 0=銅 1=銀 2=金 3=虹
ORES = {
    'copper': ('#ffa070', 0), 'amber': ('#ffb040', 0), 'agate': ('#e8a070', 0), 'emer': ('#50e090', 1),
    'lapis': ('#6a8aff', 1), 'gold': ('#ffd24a', 2), 'goldore': ('#ffcf50', 2), 'quartz': ('#e8f0ff', 2),
    'pearl': ('#c8f2ff', 3), 'rain': ('#ffb0e0', 3), 'iron': ('#a8b2d4', 0), 'lava': ('#ff7a30', 0),
    'obsid': ('#9a8ac0', 0), 'sulfur': ('#ffe840', 0), 'stard': ('#8aa0ff', 0), 'silv': ('#eef4ff', 1),
    'celes': ('#5ad0ff', 1), 'star': ('#a8c0ff', 2), 'crys': ('#d9adff', 3), 'ruby': ('#ff5a6a', 3)}
GLOW = [0.32, 0.45, 0.6, 0.8]
SPARK = [1, 2, 3, 4]


def rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def star(d, x, y, r, a=255):
    """4本の光のすじ（きらっ）"""
    w = max(1.0, r * 0.12)
    for ang in (0, math.pi / 2):
        dx, dy = math.cos(ang), math.sin(ang)
        px, py = -dy * w, dx * w
        d.polygon([(x - dx * r, y - dy * r), (x + px, y + py), (x + dx * r, y + dy * r), (x - px, y - py)],
                  fill=(255, 255, 255, a))
    d.ellipse((x - w * 1.6, y - w * 1.6, x + w * 1.6, y + w * 1.6), fill=(255, 255, 255, a))


def make(k):
    col, rank = ORES[k]
    src = Image.open(os.path.join(SRC, k + '.png')).convert('RGBA')
    W = 640
    s = int(W * 0.94)
    obj = src.resize((s, s), Image.LANCZOS)
    canvas = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    off = ((W - s) // 2, (W - s) // 2)
    layer = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    layer.paste(obj, off)
    a = layer.getchannel('A')
    # まわりの光（色つき・ふわっと）
    g = a.filter(ImageFilter.GaussianBlur(26))
    g = g.point(lambda v: int(min(255, v * GLOW[rank] * 1.25)))
    glow = Image.new('RGBA', (W, W), rgb(col) + (0,))
    glow.putalpha(g)
    g2 = a.filter(ImageFilter.GaussianBlur(9)).point(lambda v: int(min(255, v * GLOW[rank] * 0.6)))
    glow2 = Image.new('RGBA', (W, W), tuple(min(255, c + 60) for c in rgb(col)) + (0,))
    glow2.putalpha(g2)
    canvas.alpha_composite(glow)
    canvas.alpha_composite(glow2)
    canvas.alpha_composite(layer)
    # きらめき：明るいところに小さな星
    rnd = random.Random(hash(k) & 0xffff)
    lum = layer.convert('L')
    px = lum.load()
    ap = a.load()
    cands = []
    for y in range(0, W, 4):
        for x in range(0, W, 4):
            if ap[x, y] > 250 and px[x, y] > 200:
                cands.append((px[x, y], x, y))
    cands.sort(reverse=True)
    d = ImageDraw.Draw(canvas)
    used = []
    for _, x, y in cands:
        if len(used) >= SPARK[rank]:
            break
        if any(math.hypot(x - ux, y - uy) < 120 for ux, uy in used):
            continue
        used.append((x, y))
        star(d, x, y, rnd.uniform(16, 26) * (1.2 if len(used) == 1 else 0.8), 235)
    # 小さなきらきら（金・虹は多め）
    for i in range(2 + rank * 2):
        x = rnd.uniform(W * 0.15, W * 0.85)
        y = rnd.uniform(W * 0.12, W * 0.88)
        if ap[int(x), int(y)] < 30:
            star(d, x, y, rnd.uniform(5, 9), 200)
    out = canvas.resize((OUT, OUT), Image.LANCZOS)
    buf = io.BytesIO()
    out.save(buf, 'WEBP', quality=88, method=6)
    return buf.getvalue(), out


order = list(ORES.keys())
data = {}
sheet = Image.new('RGBA', (OUT * 5, OUT * 4), (34, 30, 52, 255))
for i, k in enumerate(order):
    b, im = make(k)
    data[k] = 'data:image/webp;base64,' + base64.b64encode(b).decode()
    sheet.alpha_composite(im, ((i % 5) * OUT, (i // 5) * OUT))
    print(k, len(b))
sheet.convert('RGB').save(os.path.join(SRC, 'packed_sheet.png'))
js = '/* 鉱石のアイコン画像（宝探し用）。Blender で3Dモデルを作って描いたもの（tools/ores_blender.py → tools/ores_pack.py） */\n'
js += 'window.ORE_IMG=' + json.dumps(data, separators=(',', ':')) + ';\n'
open(os.path.join(ROOT, 'ores.js'), 'w', encoding='utf-8', newline='\n').write(js)
print('ores.js', len(js))
