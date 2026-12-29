# Après « node test/ui.js apercus » : python3 tools/apercus.py écrit app/th1..5.webp
from PIL import Image
import os

A = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../app/")
for i in range(1, 6):
    m = Image.open("/tmp/th%d.png" % i).convert("RGB")
    m = m.resize((312, round(m.height * 312 / m.width)), Image.LANCZOS)
    m.save(A + "th%d.webp" % i, quality=86, method=6)
