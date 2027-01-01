"""Build the four registered, straight-axis saber layers from the local paintings."""
from pathlib import Path
from math import hypot
import numpy as np
from PIL import Image

folder = Path(__file__).resolve().parents[1] / 'art' / 'interactions'
width, height = 1650, 320
c, s = 1 / hypot(1, .48), .48 / hypot(1, .48)
y, x = np.mgrid[:height, :width]


def straighten(slug, sx=1, sy=1, dx=0, dy=0):
    image = Image.open(folder / f'saber-{slug}.webp').convert('RGBA')
    # Map all layers to the original front painting. Grip centreline is y=155.
    u, v = -dx/sx, -dy/sy-100
    data = image.transform((width, height), Image.Transform.AFFINE,
                           (c/sx, -s/sy, c*u-s*v, s/sx, c/sy, s*u+c*v),
                           Image.Resampling.BICUBIC)
    return np.array(data)


def export(name, pixels, mask):
    result = pixels.copy()
    result[:, :, 3] = np.rint(pixels[:, :, 3] * np.clip(mask, 0, 1))
    image = Image.fromarray(result)
    image.save(folder / f'saber-axis-{name}.webp', quality=95, method=5)
    return image


def edge(points):
    return np.interp(y, *zip(*points))


front = straighten('front')
back = straighten('back', dy=1)
# Follow the actual guard rim. Fill a narrow underlap so antialiasing never
# opens a transparent gap between steel and guard, including at fractional DPR.
rim = edge([(79, 1100), (85, 1093), (96, 1084), (112, 1077), (133, 1070),
            (156, 1064), (177, 1060), (201, 1057.5), (220, 1056), (234, 1051)])
blade = np.minimum.reduce([rim-x+2, y-80, 224-y])
export('blade', front, blade)
# Use the same silhouette on the two faces. Keep the intact edge of the
# front painting wherever the reverse painting has a transparent fringe.
back[back[:, :, 3] < 245] = front[back[:, :, 3] < 245]
back[:, :, 3] = front[:, :, 3]
export('reverse', back, blade)
export('grip', front, x-rim+1)

# Only leather and the two ferrules come from the sheathed illustration.
# Align its mouth to the curved guard and keep the guard out of the pull.
sheath = straighten('sheath', 1.319, 1.47, 4, -62)
mouth = edge([(68, 1096), (77, 1096), (92, 1091), (112, 1081),
              (135, 1072), (159, 1065), (186, 1061), (212, 1059), (239, 1058)])
depth = mouth-x
# A narrow polished bevel on the inside of the open ferrule.
profile = np.interp(depth, [0, 1.6, 3, 5, 9, 11], [.32, .47, 1.36, 1.12, .88, 1])
sheath[:, :, :3] = np.clip(sheath[:, :, :3]*profile[:, :, None], 0, 255)
export('sheath', sheath, np.minimum.reduce([depth+.5, y-62, 245-y]))
