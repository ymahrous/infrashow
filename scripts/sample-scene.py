"""Draws app/images/sample.jpg, the picture behind "Try a sample". It is original artwork made by this script,
so it needs no licence or credit. Usage: python scripts/sample-scene.py app/images/sample.jpg   (needs numpy, opencv-python)"""
import sys
import cv2
import numpy as np

W, H = 1500, 1000
rng = np.random.default_rng(11)

def noise(scale, octaves=5, w=W, h=H, stretch=1.0):
    out, amp, total = np.zeros((h, w), np.float32), 1.0, 0.0
    for o in range(octaves):
        s = scale / 2 ** o
        grid = rng.random((max(2, int(h / s) + 2), max(2, int(w / (s * stretch)) + 2)), dtype=np.float32)
        out += amp * cv2.resize(grid, (w, h), interpolation=cv2.INTER_CUBIC); total += amp; amp *= .5
    return out / total

def blend(img, colour, alpha):
    a = alpha[..., None] if alpha.ndim == 2 else alpha
    return img * (1 - a) + np.asarray(colour, np.float32) * a

yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
# sky, brighter towards the horizon, with soft clouds
t = np.clip(yy / 480, 0, 1)[..., None]
img = np.array([62, 122, 205], np.float32) * (1 - t) + np.array([158, 198, 232], np.float32) * t
c = noise(260, 6, stretch=2.1); cloud = np.clip((c - .53) * 5.5, 0, 1) * np.clip((yy - 40) / 160, 0, 1) * np.clip((430 - yy) / 160, 0, 1)
shade = noise(60, 4)
img = blend(img, np.stack([236 + 16 * shade, 239 + 14 * shade, 245 + 9 * shade], -1), cloud)

def ridge(base, amp, scale, colour, texture, dark):
    global img
    line = base + amp * (noise(scale, 4, W, 4)[1] - .5) * 2
    mask = cv2.GaussianBlur((yy > line).astype(np.float32), (0, 0), .8)
    n = noise(texture, 4); col = np.asarray(colour, np.float32) * (1 - dark + 2 * dark * n)[..., None]
    img = blend(img, col, mask); return line

ridge(400, 46, 420, (112, 136, 142), 40, .06)
ridge(448, 34, 300, (82, 112, 84), 16, .16)

def leaves(cx, cy, rx, ry, count, base, size, light=(-.5, -.8)):
    """a crown built from thousands of small leaf dabs, lit from the upper left"""
    global img
    layer = np.clip(img, 0, 255).astype(np.uint8)
    a = rng.random(count) * 2 * np.pi; r = np.sqrt(rng.random(count)) * (1 + .13 * np.sin(5 * a + cx) + .08 * np.sin(11 * a))
    x, y = cx + rx * r * np.cos(a), cy + ry * r * np.sin(a)
    lit = np.clip(.52 + .42 * (r * np.cos(a) * light[0] + r * np.sin(a) * light[1]) + rng.normal(0, .15, count), .12, 1.12)
    for i in np.argsort(lit + rng.random(count) * .5):
        k = lit[i]; col = (np.array(base) * (.34 + .95 * k) + np.array([18, 16, 0]) * k * rng.random())
        s = size * (.6 + .8 * rng.random())
        cv2.ellipse(layer, (int(x[i] * 16), int(y[i] * 16)), (int(s * 16), int(s * 9)), float(rng.random() * 180), 0, 360, [float(np.clip(v, 0, 255)) for v in col], -1, cv2.LINE_AA, 4)
    img = layer.astype(np.float32)

# far tree line
for x in range(-20, W + 40, 34):
    leaves(x + rng.integers(-8, 8), 506 - rng.integers(0, 20), 30, 30, 420, (66, 104, 46), 3)

# meadow behind the lake
g = noise(9, 3, stretch=.5); gl = noise(130, 3)
meadow = np.stack([104 + 46 * (g - .5) * 2 + 24 * gl, 140 + 52 * (g - .5) * 2 + 20 * gl, 56 + 24 * (g - .5) * 2], -1)
img = blend(img, meadow, cv2.GaussianBlur((yy > 524).astype(np.float32), (0, 0), 1.2))

# brick cottage with a slate roof
def poly(points, colour, tex=None):
    global img
    m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.array(points, np.int32)], 255, cv2.LINE_AA)
    col = np.broadcast_to(np.asarray(colour, np.float32), (H, W, 3)) if tex is None else np.asarray(colour, np.float32) * tex[..., None]
    img = blend(img, col, m.astype(np.float32) / 255)
row = ((yy // 9) % 2) * 11; mortar = ((yy % 9 < 1.6) | ((xx + row) % 22 < 1.8)).astype(np.float32)
brick = (.86 + .3 * noise(12, 3)) * (1 - .0 * mortar)
poly([(1010, 446), (1010, 566), (1236, 566), (1236, 446)], (166, 88, 62), brick)
m = np.zeros((H, W), np.float32); m[446:566, 1010:1236] = 1; img = blend(img, (184, 160, 140), mortar * m * .75)
poly([(1236, 446), (1236, 566), (1310, 552), (1310, 446)], (122, 64, 46), brick)
poly([(1000, 450), (1048, 372), (1290, 372), (1318, 450)], (84, 90, 100), .8 + .4 * noise(7, 3, stretch=5))
poly([(1068, 340), (1068, 384), (1098, 384), (1098, 340)], (150, 80, 58), brick)
for x in (1040, 1160): poly([(x, 476), (x, 520), (x + 42, 520), (x + 42, 476)], (238, 236, 228)); poly([(x + 4, 480), (x + 4, 516), (x + 38, 516), (x + 38, 480)], (62, 78, 92))
poly([(1106, 490), (1106, 566), (1138, 566), (1138, 490)], (92, 60, 38))

# lake with ripples and a dim reflection
shore_t, shore_b = 612 + 10 * np.sin(xx / 170), 772 + 22 * np.sin(xx / 260 + 1)
flip = cv2.remap(np.clip(img, 0, 255).astype(np.uint8), xx + 5 * np.sin(yy / 2.7 + xx / 90), np.clip(1206 - yy * .98, 0, H - 1), cv2.INTER_LINEAR).astype(np.float32)
rip = noise(9, 3, stretch=9)
lake = (np.array([62, 112, 158], np.float32) * .74 + cv2.GaussianBlur(flip, (0, 0), 6) * .1) * (.86 + .3 * rip)[..., None]
inside = cv2.GaussianBlur(((yy > shore_t) & (yy < shore_b)).astype(np.float32), (0, 0), 1.6)
img = blend(img, lake, inside)
img = blend(img, (226, 236, 242), np.clip((noise(8, 3, stretch=12) - .7) * 6, 0, 1) * inside * .5)

# near bank, with a sandy path
g = noise(7, 3, stretch=.35); gl = noise(170, 3)
near = np.stack([88 + 62 * (g - .5) * 2 + 34 * gl, 126 + 66 * (g - .5) * 2 + 30 * gl, 42 + 28 * (g - .5) * 2 + 8 * gl], -1)
img = blend(img, near, cv2.GaussianBlur((yy >= shore_b).astype(np.float32), (0, 0), 1.6))
mid = 900 + 190 * np.sin((yy - 760) / 150); wid = 22 + (yy - 770) * .34
path = cv2.GaussianBlur(((np.abs(xx - mid) < wid) & (yy > shore_b + 8)).astype(np.float32), (0, 0), 3) * np.clip(.7 + noise(16, 3), 0, 1)
img = blend(img, np.stack([190 + 34 * g, 162 + 30 * g, 122 + 24 * g], -1), path)

# two large trees frame the view
def tree(x, foot, height, crown, count):
    global img
    m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.array([(x - 24, foot), (x - 11, foot - height), (x + 11, foot - height), (x + 26, foot)], np.int32)], 255, cv2.LINE_AA)
    img = blend(img, np.array([92, 70, 50], np.float32) * (.7 + .6 * noise(10, 3, stretch=.15))[..., None], m.astype(np.float32) / 255)
    for dx, dy, r in crown: leaves(x + dx, foot - height + dy, r, r * .82, count, (84, 128, 44), 5.5)
tree(250, 846, 330, [(-120, 10, 125), (110, 0, 130), (0, -100, 150), (-10, 50, 130), (90, -120, 95), (-110, -90, 100)], 5200)
tree(1400, 806, 250, [(-70, 10, 90), (70, 0, 95), (0, -80, 110), (0, 30, 95)], 4200)

img = img + rng.normal(0, 2.2, (H, W, 1)).astype(np.float32)
cv2.imwrite(sys.argv[1], np.clip(img, 0, 255).astype(np.uint8)[:, :, ::-1], [cv2.IMWRITE_JPEG_QUALITY, 88])
