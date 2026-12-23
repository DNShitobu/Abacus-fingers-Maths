"""Convert rendered PNG poses to WebP sprites for the app. Usage: python3 convert.py <pngDir> <outDir>"""
import sys, os
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
for tone in sorted(os.listdir(src)):
    os.makedirs(os.path.join(dst, tone), exist_ok=True)
    for f in sorted(os.listdir(os.path.join(src, tone))):
        im = Image.open(os.path.join(src, tone, f)).convert('RGBA')
        im.save(os.path.join(dst, tone, f.replace('.png', '.webp')), 'WEBP', quality=80, method=6)
print('ok')
