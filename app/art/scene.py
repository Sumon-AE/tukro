# Draws the home-screen banner: Tukro's story in one picture.
# A garment factory by the river, a van carrying jhut bundles along the road to a small
# tin-roof shop, bunting made of fabric scraps, a boat with a patched sail. Nothing is thrown away.
# Hand-drawn in SVG, given a watercolour feel with an SVG filter, then rendered to WebP.
# Usage: python3 art/scene.py   (writes public/art/scene-{day,dusk,night}.webp)
import io, os, random, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT = os.path.join(ROOT, "node_modules/@fontsource/galada/files/galada-bengali-400-normal.woff2")
W, H = 1200, 740
DROP = 100  # extra sky on top, so the greeting and the counter sit on open sky, not on the picture

SKY = {
    "day":   ["#F9D9A8", "#FBE7C6", "#FDF4E4", "#F6F1E6"],
    "dusk":  ["#E9A0A0", "#F2B98E", "#F9DDB0", "#F5EBDD"],
    "night": ["#1D2552", "#2E3672", "#5A5A8E", "#8C7C9A"],
}

def scraps(n, seed):
    """Little fabric triangles in the colours of the jhut market."""
    cols = ["#1F3A93", "#F2A93B", "#D9485F", "#2E9C7A", "#7A4FB0", "#E6C14A", "#3A7BD5", "#C2185B"]
    r = random.Random(seed)
    return [r.choice(cols) for _ in range(n)]

def bunting(x1, y1, x2, y2, sag, n, seed):
    # a string that sags, with pennants hanging from it
    out = [f'<path d="M{x1},{y1} Q{(x1+x2)/2},{max(y1,y2)+sag} {x2},{y2}" stroke="#6B4E3A" stroke-width="2" fill="none"/>']
    cols = scraps(n, seed)
    for i in range(n):
        t = (i + 0.5) / n
        # point on the quadratic curve
        cx, cy = (x1 + x2) / 2, max(y1, y2) + sag
        px = (1-t)**2*x1 + 2*(1-t)*t*cx + t**2*x2
        py = (1-t)**2*y1 + 2*(1-t)*t*cy + t**2*y2
        w = max((x2 - x1) / n * 0.42, 7)
        c = cols[i]
        out.append(f'<path d="M{px-w:.1f},{py:.1f} L{px+w:.1f},{py:.1f} L{px:.1f},{py+w*2.1:.1f}Z" fill="{c}"/>')
        if i % 3 == 0:  # some pennants are checked cloth
            out.append(f'<path d="M{px-w*.5:.1f},{py:.1f} L{px-w*.2:.1f},{py+w*1.3:.1f} M{px+w*.2:.1f},{py:.1f} L{px+w*.05:.1f},{py+w*1.6:.1f}" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>')
    return "".join(out)

def palm(x, y, h, lean=0):
    top = (x + lean, y - h)
    trunk = f'<path d="M{x-7},{y} C{x-6},{y-h*.5} {top[0]-4},{y-h*.8} {top[0]-3},{top[1]} L{top[0]+3},{top[1]} C{top[0]+4},{y-h*.8} {x+4},{y-h*.5} {x+7},{y}Z" fill="#8A6A4F"/>'
    rings = "".join(f'<path d="M{x-6+lean*k/8},{y-h*k/8} q7,-3 12,0" stroke="#6E523C" stroke-width="1.6" fill="none"/>' for k in range(1, 8))
    fronds = ""
    for ang, ln, col in [(-160, 95, "#3F8F4E"), (-130, 105, "#4FA35C"), (-95, 80, "#5BB066"), (-55, 105, "#4FA35C"), (-20, 95, "#3F8F4E"), (-185, 70, "#357D44"), (10, 70, "#357D44")]:
        import math
        a = math.radians(ang)
        ex, ey = top[0] + math.cos(a) * ln, top[1] + math.sin(a) * ln * .55 + 28
        mx, my = top[0] + math.cos(a) * ln * .5, top[1] + math.sin(a) * ln * .5 - 8
        fronds += f'<path d="M{top[0]},{top[1]} Q{mx},{my-10} {ex},{ey} Q{mx},{my+6} {top[0]},{top[1]+4}Z" fill="{col}"/>'
    nuts = f'<circle cx="{top[0]-6}" cy="{top[1]+8}" r="6" fill="#6E8B3D"/><circle cx="{top[0]+6}" cy="{top[1]+9}" r="6" fill="#5F7A33"/>'
    return trunk + rings + fronds + nuts

def tree(x, y, r, c1="#5AA56A", c2="#3E8A52"):
    return (f'<rect x="{x-5}" y="{y-r*.9}" width="10" height="{r*.9}" fill="#7A5A40"/>'
            f'<circle cx="{x}" cy="{y-r*1.3}" r="{r}" fill="{c2}"/>'
            f'<circle cx="{x-r*.55}" cy="{y-r*1.05}" r="{r*.7}" fill="{c1}"/>'
            f'<circle cx="{x+r*.5}" cy="{y-r*1.15}" r="{r*.75}" fill="{c1}"/>'
            f'<circle cx="{x-r*.1}" cy="{y-r*1.7}" r="{r*.6}" fill="#6DB878"/>')

def banana(x, y):
    leaves = ""
    for d, col in [("M0,0 C-30,-40 -70,-60 -95,-55 C-70,-35 -35,-15 0,-4Z", "#4C9C55"),
                   ("M0,-10 C10,-60 0,-100 -15,-125 C10,-95 20,-55 6,-8Z", "#5DB066"),
                   ("M0,-6 C35,-45 75,-55 98,-45 C70,-30 35,-12 2,0Z", "#3F8A49"),
                   ("M0,-14 C25,-70 45,-95 60,-110 C50,-80 35,-45 5,-6Z", "#56A85F")]:
        leaves += f'<path transform="translate({x},{y-70})" d="{d}" fill="{col}"/>'
    return f'<path d="M{x-8},{y} L{x-5},{y-75} L{x+5},{y-75} L{x+8},{y}Z" fill="#7FA35A"/>' + leaves

def van(x, y):
    # rickshaw van: a flat bed piled with fabric bundles, and the man pedalling it
    b = []
    b.append(f'<circle cx="{x+20}" cy="{y}" r="22" fill="none" stroke="#3B3B4A" stroke-width="5"/><circle cx="{x+20}" cy="{y}" r="3" fill="#3B3B4A"/>')
    b.append(f'<circle cx="{x+120}" cy="{y}" r="22" fill="none" stroke="#3B3B4A" stroke-width="5"/><circle cx="{x+120}" cy="{y}" r="3" fill="#3B3B4A"/>')
    b.append(f'<circle cx="{x+205}" cy="{y}" r="20" fill="none" stroke="#3B3B4A" stroke-width="5"/>')
    for k in range(8):  # spokes
        import math
        a = math.pi * k / 4
        for cx in (x+20, x+120):
            b.append(f'<line x1="{cx}" y1="{y}" x2="{cx+math.cos(a)*20:.1f}" y2="{y+math.sin(a)*20:.1f}" stroke="#3B3B4A" stroke-width="1.2"/>')
    b.append(f'<rect x="{x-8}" y="{y-34}" width="160" height="12" rx="3" fill="#8A5A3C"/>')
    b.append(f'<path d="M{x+150},{y-28} L{x+205},{y} M{x+185},{y-58} L{x+150},{y-28} M{x+178},{y-62} L{x+200},{y-62}" stroke="#3B3B4A" stroke-width="5" stroke-linecap="round" fill="none"/>')
    # bundles of jhut, tied with string
    bundles = [(x+5, y-78, 62, 46, "#1F3A93"), (x+62, y-80, 58, 48, "#F2A93B"), (x+110, y-70, 44, 38, "#D9485F"),
               (x+22, y-112, 52, 38, "#2E9C7A"), (x+70, y-116, 56, 40, "#E6C14A"), (x+45, y-140, 44, 30, "#7A4FB0")]
    for bx, by, bw, bh, c in bundles:
        b.append(f'<rect x="{bx}" y="{by}" width="{bw}" height="{bh}" rx="{bh*.42}" fill="{c}"/>')
        b.append(f'<path d="M{bx+bw*.5},{by+2} L{bx+bw*.5},{by+bh-2} M{bx+4},{by+bh*.5} L{bx+bw-4},{by+bh*.5}" stroke="#F4E6CF" stroke-width="2.2" opacity=".85"/>')
        b.append(f'<path d="M{bx+8},{by+bh*.25} q{bw*.2},-4 {bw*.35},0" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none"/>')
    # the rider: lungi, vest, gamchha on the head
    rx = x + 178
    b.append(f'<path d="M{rx-4},{y-62} L{rx-10},{y-100} L{rx+10},{y-100} L{rx+8},{y-62}Z" fill="#F3F0E8"/>')
    b.append(f'<path d="M{rx-10},{y-64} L{rx-2},{y-30} L{rx+12},{y-30} L{rx+10},{y-64}Z" fill="#2F6E9E"/>')
    b.append(f'<path d="M{rx-2},{y-30} L{rx+6},{y-8} M{rx+10},{y-30} L{rx+22},{y-12}" stroke="#7A4E34" stroke-width="5" stroke-linecap="round"/>')
    b.append(f'<path d="M{rx+8},{y-95} L{rx+26},{y-66}" stroke="#7A4E34" stroke-width="5" stroke-linecap="round"/>')
    b.append(f'<circle cx="{rx}" cy="{y-112}" r="11" fill="#7A4E34"/>')
    b.append(f'<path d="M{rx-12},{y-116} Q{rx},{y-128} {rx+12},{y-116} L{rx+12},{y-112} L{rx-12},{y-112}Z" fill="#D9485F"/>')
    return "".join(b)

def shop(x, y, night):
    s = []
    w, h = 300, 128
    # back wall and side
    s.append(f'<rect x="{x}" y="{y-h}" width="{w}" height="{h}" fill="#CFDDE6"/>')
    s.append(f'<rect x="{x}" y="{y-14}" width="{w}" height="14" fill="#B7C7D2"/>')
    # open front: shelves of folded fabric
    inside = "#3A3550" if not night else "#5A4430"
    s.append(f'<rect x="{x+20}" y="{y-h+34}" width="{w-110}" height="{h-48}" fill="{inside}"/>')
    if night:
        s.append(f'<rect x="{x+20}" y="{y-h+34}" width="{w-110}" height="{h-48}" fill="url(#lamp)"/>')
    cols = [c for c in ["#8FA3D6", "#F4C987", "#E89AA6", "#8CCDB6", "#B9A2D8", "#F0DC92"] for _ in range(4)]
    random.Random(7).shuffle(cols)
    for row in range(3):
        for k in range(8):
            c = cols[row*8+k]
            s.append(f'<rect x="{x+26+k*23}" y="{y-h+42+row*26}" width="20" height="9" rx="2" fill="{c}"/>'
                     f'<rect x="{x+26+k*23}" y="{y-h+52+row*26}" width="20" height="9" rx="2" fill="{cols[(row*8+k+3)%24]}"/>')
        s.append(f'<rect x="{x+22}" y="{y-h+62+row*26}" width="{w-114}" height="3" fill="#8A6A4F"/>')
    # door on the right
    s.append(f'<rect x="{x+w-78}" y="{y-h+40}" width="56" height="{h-54}" fill="#8A5A3C"/>')
    s.append(f'<rect x="{x+w-72}" y="{y-h+46}" width="44" height="{h-66}" fill="#A06C48"/>')
    # tin roof, corrugated
    s.append(f'<path d="M{x-24},{y-h+6} L{x+20},{y-h-40} L{x+w+20},{y-h-40} L{x+w+30},{y-h+6}Z" fill="#9AA3AD"/>')
    for k in range(0, w+50, 12):
        s.append(f'<line x1="{x-20+k}" y1="{y-h+5}" x2="{x+22+k*0.98}" y2="{y-h-39}" stroke="#7E8892" stroke-width="2"/>')
    s.append(f'<rect x="{x-26}" y="{y-h+4}" width="{w+58}" height="6" fill="#6F7882"/>')
    # sign board, kraft paper with the name
    # the sign sits above the awning and is tall enough for the ু under ট, which hangs below the line
    s.append(f'<rect x="{x+60}" y="{y-h-56}" width="150" height="62" rx="6" fill="#E8C68D" stroke="#B8935A" stroke-width="2"/>')
    s.append(f'<text x="{x+135}" y="{y-h-17}" font-family="Galada" font-size="31" fill="#1F3A93" text-anchor="middle">টুকরো</text>')
    # striped awning
    for k in range(10):
        c = "#D9485F" if k % 2 == 0 else "#F7EFE2"
        s.append(f'<path d="M{x+18+k*19},{y-h+10} l19,0 l0,20 q-9.5,8 -19,0Z" fill="{c}"/>')
    # sacks of jhut in front
    for bx, c in [(x+10, "#E6D3B0"), (x+50, "#D9C39C"), (x+28, "#EADBBE")]:
        s.append(f'<path d="M{bx},{y} q-6,-34 8,-44 l22,0 q14,10 8,44Z" fill="{c}"/>'
                 f'<path d="M{bx+10},{y-42} q10,-8 20,0" stroke="#A88B62" stroke-width="2" fill="none"/>')
    s.append(f'<path d="M{x+44},{y-44} q-4,-14 10,-18 q10,6 6,18Z" fill="#F2A93B"/>')
    return "".join(s)

def factory(x, y, night):
    f = []
    w, h = 360, 120
    wall, win = ("#E7D7C4", "#8EA5C6") if not night else ("#8E86A4", "#F6D98A")
    f.append(f'<rect x="{x}" y="{y-h}" width="{w}" height="{h}" fill="{wall}"/>')
    # saw-tooth roof
    for k in range(6):
        sx = x + k * 60
        f.append(f'<path d="M{sx},{y-h} L{sx},{y-h-34} L{sx+60},{y-h}Z" fill="#B9A58E"/>'
                 f'<path d="M{sx+2},{y-h-30} L{sx+2},{y-h-2} L{sx+10},{y-h-2} L{sx+10},{y-h-22}Z" fill="{win}" opacity=".9"/>')
    for row in range(2):
        for k in range(9):
            f.append(f'<rect x="{x+18+k*38}" y="{y-h+20+row*40}" width="24" height="24" rx="2" fill="{win}"/>')
    f.append(f'<rect x="{x+w*.42}" y="{y-36}" width="54" height="36" fill="#6E6A80"/>')
    f.append(f'<rect x="{x+20}" y="{y-h-62}" width="16" height="64" fill="#A8968A"/>')  # a cold chimney, no smoke
    return "".join(f)

def boat(x, y):
    # country boat with a sail sewn from patches
    p = [f'<path d="M{x-80},{y} Q{x},{y+30} {x+90},{y-4} Q{x+70},{y+18} {x},{y+20} Q{x-55},{y+18} {x-80},{y}Z" fill="#6B4630"/>',
         f'<line x1="{x}" y1="{y+4}" x2="{x}" y2="{y-120}" stroke="#5A3A28" stroke-width="4"/>']
    patches = [("#F2A93B", 0, 0), ("#D9485F", 1, 0), ("#1F3A93", 0, 1), ("#2E9C7A", 1, 1), ("#E6C14A", 0, 2), ("#7A4FB0", 1, 2)]
    for c, i, j in patches:
        px, py = x + 4 + i * 30, y - 116 + j * 34
        p.append(f'<rect x="{px}" y="{py}" width="30" height="34" fill="{c}"/>')
    p.append(f'<path d="M{x+4},{y-116} l60,0 l0,102 l-60,0Z" fill="none" stroke="#F4E6CF" stroke-width="2" stroke-dasharray="4 3"/>')
    p.append(f'<circle cx="{x-40}" cy="{y-14}" r="7" fill="#5A3A28"/><path d="M{x-46},{y-8} l12,0 l2,10 l-16,0Z" fill="#F3F0E8"/>')
    return "".join(p)

def skyline(night):
    c = "#CBD0DD" if not night else "#3C4378"
    r = random.Random(3)
    out, x = [], 0
    while x < 1200:
        bw = r.randint(26, 58); bh = r.randint(30, 105)
        out.append(f'<rect x="{x}" y="{400-bh}" width="{bw}" height="{bh+30}" fill="{c}"/>')
        if night:
            for k in range(r.randint(1, 4)):
                out.append(f'<rect x="{x+r.randint(4,bw-8)}" y="{400-bh+r.randint(8,bh-10)}" width="4" height="5" fill="#F6D98A" opacity=".8"/>')
        x += bw + r.randint(2, 10)
    # a mosque: dome and minaret
    out.append(f'<path d="M640,330 q40,-60 80,0Z" fill="{c}"/><rect x="636" y="330" width="88" height="80" fill="{c}"/><rect x="740" y="250" width="12" height="160" fill="{c}"/><path d="M738,250 l8,-22 l8,22Z" fill="{c}"/>')
    return f'<g opacity="{.45 if not night else .8}" filter="url(#haze)">{"".join(out)}</g>'

def scene(mode):
    night = mode == "night"
    s0, s1, s2, s3 = SKY[mode]
    g = []
    g.append(f'''<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{s0}"/><stop offset=".45" stop-color="{s1}"/><stop offset=".75" stop-color="{s2}"/><stop offset="1" stop-color="{s3}"/></linearGradient>
<linearGradient id="river" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{'#9CC3D9' if not night else '#3B4A86'}"/><stop offset="1" stop-color="{'#6FA3C4' if not night else '#2A3568'}"/></linearGradient>
<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3F4F7" stop-opacity="0"/><stop offset=".7" stop-color="#F3F4F7" stop-opacity=".85"/><stop offset="1" stop-color="#F3F4F7"/></linearGradient>
<radialGradient id="sun"><stop offset="0" stop-color="{'#FFF6DE' if not night else '#FFF8E4'}"/><stop offset=".35" stop-color="{'#FBE0A6' if not night else '#E9E3F7'}" stop-opacity=".8"/><stop offset="1" stop-color="{s1}" stop-opacity="0"/></radialGradient>
<radialGradient id="lamp" cx=".5" cy=".2" r=".9"><stop offset="0" stop-color="#FFD98A" stop-opacity=".9"/><stop offset="1" stop-color="#FFD98A" stop-opacity="0"/></radialGradient>
<filter id="paint" x="-5%" y="-5%" width="110%" height="110%">
  <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G"/>
</filter>
<filter id="paper"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="2"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .38  0 0 0 0 .3  0 0 0 .55 0"/></filter>
<filter id="haze"><feGaussianBlur stdDeviation="1.2"/></filter>
<filter id="soft"><feGaussianBlur stdDeviation="10"/></filter>
</defs>''')
    g.append(f'<rect width="{W}" height="{H}" fill="url(#sky)"/>')
    if night:
        r = random.Random(9)
        g.append("".join(f'<circle cx="{r.randint(0,1200)}" cy="{r.randint(0,260)}" r="{r.choice([1,1,1.5,2])}" fill="#fff" opacity="{r.uniform(.4,.95):.2f}"/>' for _ in range(90)))
        g.append('<circle cx="960" cy="205" r="110" fill="url(#sun)"/><mask id="cres"><rect width="1200" height="740" fill="#fff"/><circle cx="978" cy="193" r="30" fill="#000"/></mask><circle cx="960" cy="205" r="34" fill="#FFF6DD" mask="url(#cres)"/>')
    else:
        g.append(f'<circle cx="960" cy="{215 if mode=="day" else 300}" r="150" fill="url(#sun)"/><circle cx="960" cy="{215 if mode=="day" else 300}" r="42" fill="#FFF3D6" opacity=".95"/>')
        g.append('<g filter="url(#soft)" opacity=".75" fill="#fff"><ellipse cx="260" cy="120" rx="120" ry="26"/><ellipse cx="330" cy="104" rx="70" ry="24"/><ellipse cx="700" cy="80" rx="140" ry="22"/><ellipse cx="1110" cy="285" rx="100" ry="16"/></g>')
        g.append('<g stroke="#6B5B5B" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".7"><path d="M500,272 q8,-8 16,0 q8,-8 16,0"/><path d="M552,250 q6,-6 12,0 q6,-6 12,0"/><path d="M586,290 q5,-5 10,0 q5,-5 10,0"/></g>')
    g.append(f'<g transform="translate(0,{DROP})">')
    g.append(skyline(night))
    art = []
    # river and the far bank
    art.append('<path d="M0,430 L1200,430 L1200,700 L0,700Z" fill="url(#river)"/>')
    art.append(f'<g stroke="#fff" stroke-opacity="{.5 if not night else .25}" stroke-width="3" stroke-linecap="round"><line x1="40" y1="500" x2="120" y2="500"/><line x1="200" y1="530" x2="300" y2="530"/><line x1="90" y1="560" x2="150" y2="560"/><line x1="330" y1="490" x2="390" y2="490"/></g>')
    art.append(f'<path d="M0,440 L520,440 L520,452 L0,452Z" fill="{"#7DB26F" if not night else "#3E5E52"}"/>')
    art.append(factory(60, 442, night))
    art.append(tree(470, 446, 34))
    art.append(tree(30, 446, 26, "#6AAF72", "#4B9658"))
    # near bank: green land with a dirt road
    land = "#86BC6E" if not night else "#3F6450"
    land2 = "#6FA85C" if not night else "#355443"
    art.append(f'<path d="M430,640 C470,560 520,500 640,486 L1200,470 L1200,700 L410,700Z" fill="{land}"/>')
    art.append(f'<path d="M500,640 C540,590 600,540 700,520 L1200,505 L1200,700 L480,700Z" fill="{land2}" opacity=".6"/>')
    art.append(f'<path d="M560,640 C600,580 680,540 800,532 L1200,526 L1200,560 L820,566 C720,572 660,600 640,640Z" fill="{"#D9BE8E" if not night else "#7A6A5A"}"/>')
    art.append(boat(250, 520))
    art.append(palm(760, 520, 190, lean=-14))
    art.append(shop(850, 528, night))
    art.append(banana(1165, 528))
    art.append(bunting(752, 336, 828, 400, 22, 5, 11))
    art.append(van(610, 590))
    # bushes and grass in the front
    for bx, by, br in [(470, 620, 30), (520, 600, 22), (1120, 560, 28), (1180, 555, 24), (1040, 575, 18)]:
        art.append(f'<circle cx="{bx}" cy="{by}" r="{br}" fill="{"#4E9A57" if not night else "#2F5240"}"/><circle cx="{bx+br*.6}" cy="{by+4}" r="{br*.7}" fill="{"#5FAE66" if not night else "#365C48"}"/>')
    for fx, fy, fc in [(1060, 566, "#F2A93B"), (1100, 552, "#D9485F"), (500, 596, "#F7EFE2"), (1140, 560, "#F7EFE2")]:
        art.append(f'<circle cx="{fx}" cy="{fy}" r="4.5" fill="{fc}"/>')
    g.append(f'<g filter="url(#paint)" transform="translate(0,-36)">{"".join(art)}</g>')
    g.append('</g>')
    if night:
        g.append('<rect width="1200" height="740" fill="#2A2F66" opacity=".38" style="mix-blend-mode:multiply"/>')
        g.append('<ellipse cx="960" cy="420" rx="120" ry="46" fill="#FFD98A" opacity=".28" filter="url(#soft)" style="mix-blend-mode:screen"/>')
    g.append(f'<rect width="{W}" height="{H}" filter="url(#paper)" opacity=".22" style="mix-blend-mode:multiply"/>')
    g.append(f'<rect y="{H-95}" width="{W}" height="95" fill="url(#fade)"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">{"".join(g)}</svg>'

if __name__ == "__main__":
    from playwright.sync_api import sync_playwright
    out = os.path.join(ROOT, "public/art"); os.makedirs(out, exist_ok=True)
    preview = sys.argv[1] if len(sys.argv) > 1 else None
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={"width": W, "height": H}, device_scale_factor=1)
        for mode in ["day", "dusk", "night"]:
            html = f'<html><head><style>@font-face{{font-family:Galada;src:url("file://{FONT}")}}body{{margin:0}}</style></head><body>{scene(mode)}</body></html>'
            path = os.path.join(out, f"_tmp.html"); open(path, "w").write(html)
            pg.goto("file://" + path); pg.wait_for_timeout(400)
            png = pg.screenshot(clip={"x": 0, "y": 0, "width": W, "height": H})
            im = Image.open(io.BytesIO(png)).convert("RGB")
            im.save(os.path.join(out, f"scene-{mode}.webp"), "WEBP", quality=78, method=6)
            if preview: im.save(os.path.join(preview, f"scene-{mode}.png"))
            os.remove(path)
        b.close()
    for m in ["day", "dusk", "night"]:
        print(m, os.path.getsize(os.path.join(out, f"scene-{m}.webp")) // 1024, "KB")
