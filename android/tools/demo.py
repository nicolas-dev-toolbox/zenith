# Edits the film of tools/demo.js: python3 tools/demo.py <pictures> <output folder> <scene>...     needs Pillow and ffmpeg
import json, subprocess, sys
from PIL import Image, ImageDraw

work, out, scenes = sys.argv[1], sys.argv[2], sys.argv[3:]
FPS, W, H, FADE = 20, 1760, 1280, 5
PHONE, AT, ROUND = (580, 1178), (1064, 51), 64

mask = Image.new('L', (PHONE[0] * 2, PHONE[1] * 2), 0)
ImageDraw.Draw(mask).rounded_rectangle((0, 0, mask.width - 1, mask.height - 1), ROUND * 2, fill=255)
mask = mask.resize(PHONE, Image.LANCZOS)


def background(name):
    return Image.open(f'{work}/back-{name}.png').convert('RGB').resize((W, H))


def pictures():
    """Every picture of the film, at a steady rate."""
    for name in scenes:
        back, taken = background(name), json.load(open(f'{work}/{name}.json'))
        draw = ImageDraw.Draw(back)
        draw.rounded_rectangle((AT[0] - 12, AT[1] - 12, AT[0] + PHONE[0] + 11, AT[1] + PHONE[1] + 11), ROUND + 12, fill='#05070f')
        at = 0
        for n in range(int(taken[-1][1] / 1000 * FPS)):
            while at < len(taken) - 1 and taken[at][1] < n * 1000 / FPS:
                at += 1
            picture = back.copy()
            picture.paste(Image.open(taken[at][0]).convert('RGB').resize(PHONE, Image.LANCZOS), AT, mask)
            yield (name, taken[at][0] if len(set(f for f, t in taken)) < 9 else ''), picture
    title = background('title')
    for _ in range(int(2.2 * FPS)):
        yield ('title', ''), title


def film(target, size, options):
    coder = subprocess.Popen(
        ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{size[0]}x{size[1]}', '-r', str(FPS), '-i', '-', *options, target],
        stdin=subprocess.PIPE,
    )
    before, last, since = None, None, FADE
    for name, picture in pictures():
        if last and name != last[0]:
            before, since = last[1], 0
        last = (name, picture)
        shown = picture if since >= FADE else Image.blend(before, picture, (since + 1) / (FADE + 1))
        since += 1
        coder.stdin.write(shown.resize(size, Image.LANCZOS).tobytes())
    coder.stdin.close()
    coder.wait()


film(f'{out}/demo.mp4', (1320, 960), ['-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'])
next(p for name, p in pictures() if name[0] == 'easyjet').resize((880, 640), Image.LANCZOS).save(f'{out}/demo.jpg', quality=84)
film(f'{out}/demo.webp', (880, 640), ['-c:v', 'libwebp_anim', '-quality', '62', '-compression_level', '5', '-loop', '0'])
