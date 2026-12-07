import sys, glob, os
from PIL import Image, ImageDraw
# usage: sheet.py <dir> <prefix> <out> [cols] [scale]
d, prefix, out = sys.argv[1], sys.argv[2], sys.argv[3]
cols = int(sys.argv[4]) if len(sys.argv) > 4 else 3
scale = float(sys.argv[5]) if len(sys.argv) > 5 else 0.5
files = sorted(glob.glob(os.path.join(d, prefix + '*.png')))
ims = [Image.open(f).convert('RGB') for f in files]
w, h = int(ims[0].width * scale), int(ims[0].height * scale)
rows = (len(ims) + cols - 1) // cols
sheet = Image.new('RGB', (cols * w + (cols - 1) * 8, rows * (h + 22)), 'white')
dr = ImageDraw.Draw(sheet)
for i, (f, im) in enumerate(zip(files, ims)):
    x, y = (i % cols) * (w + 8), (i // cols) * (h + 22)
    sheet.paste(im.resize((w, h)), (x, y + 20))
    dr.text((x + 4, y + 4), os.path.basename(f).replace(prefix, '').replace('.png', ''), fill='black')
sheet.save(out)
print(out, sheet.size, len(ims))
