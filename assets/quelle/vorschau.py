# Vorschau-Bild: so sieht das App-Symbol auf iPhone, Android und beim Öffnen aus.
# Aufruf im Ordner assets:  python3 quelle/vorschau.py <ziel.png>
from PIL import Image, ImageDraw, ImageFont
import subprocess, math, sys
def schrift(gewicht, px):
    p = subprocess.run(['fc-match', '-f', '%{file}', f'Inter:style={gewicht}'], capture_output=True, text=True).stdout
    return ImageFont.truetype(p, px)
def maske_iphone(n):
    g = n * 4; m = Image.new('L', (g, g), 0); d = ImageDraw.Draw(m); a = g / 2; e = 5.0; pts = []
    for i in range(720):
        t = 2 * math.pi * i / 720; c, s = math.cos(t), math.sin(t)
        pts.append((a + a * (abs(c) ** (2 / e)) * (1 if c >= 0 else -1), a + a * (abs(s) ** (2 / e)) * (1 if s >= 0 else -1)))
    d.polygon(pts, fill=255); return m.resize((n, n), Image.LANCZOS)
def maske_kreis(n):
    g = n * 4; m = Image.new('L', (g, g), 0); ImageDraw.Draw(m).ellipse((0, 0, g - 1, g - 1), fill=255); return m.resize((n, n), Image.LANCZOS)
B, H = 1600, 900
bild = Image.new('RGB', (B, H), '#DCE5DF'); z = ImageDraw.Draw(bild)
titel, klein, name = schrift('Bold', 34), schrift('Regular', 26), schrift('Medium', 30)
icon = Image.open('icon.png').convert('RGB'); n = 380; k = 120; y = 210
x = 150
bild.paste(icon.resize((n, n), Image.LANCZOS), (x, y), maske_iphone(n))
z.text((x + n / 2, 150), 'iPhone', font=titel, fill='#1F4D3A', anchor='ms')
z.text((x + n / 2, y + n + 60), 'Amperpfoten', font=name, fill='#1B1B1B', anchor='ms')
bild.paste(icon.resize((k, k), Image.LANCZOS), (x + n // 2 - k // 2, y + n + 110), maske_iphone(k))
hg = Image.open('android-icon-background.png').convert('RGBA'); vg = Image.open('android-icon-foreground.png').convert('RGBA')
zus = Image.alpha_composite(hg, vg); r = 1024 // 6; zus = zus.crop((r, r, 1024 - r, 1024 - r)).convert('RGB')
x2 = 610
bild.paste(zus.resize((n, n), Image.LANCZOS), (x2, y), maske_kreis(n))
z.text((x2 + n / 2, 150), 'Android', font=titel, fill='#1F4D3A', anchor='ms')
z.text((x2 + n / 2, y + n + 60), 'Amperpfoten', font=name, fill='#1B1B1B', anchor='ms')
bild.paste(zus.resize((k, k), Image.LANCZOS), (x2 + n // 2 - k // 2, y + n + 110), maske_kreis(k))
z.text(((x + x2 + n) / 2, y + n + 110 + k + 40), 'so klein auf dem Startbildschirm', font=klein, fill='#55605A', anchor='ms')
x3, bw, bh, y3 = 1090, 340, 640, 190
start = Image.new('RGB', (bw, bh), '#F6F1E7')
logo = Image.open('splash-icon.png').convert('RGBA').resize((150, 150), Image.LANCZOS)
start.paste(logo, ((bw - 150) // 2, (bh - 150) // 2), logo)
m = Image.new('L', (bw * 4, bh * 4), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, bw * 4 - 1, bh * 4 - 1), radius=180, fill=255)
bild.paste(start, (x3, y3), m.resize((bw, bh), Image.LANCZOS))
z.text((x3 + bw / 2, 150), 'Beim Öffnen', font=titel, fill='#1F4D3A', anchor='ms')
bild.save(sys.argv[1])
