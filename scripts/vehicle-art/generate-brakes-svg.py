"""Usage: python scripts/vehicle-art/generate-brakes-svg.py assets-source/vehicles/parts

Stock brake and suspension parts (SVG, millimetres, centred on the axle).
Brake discs, drums and calipers are drawn at 80% of their original artwork
scale so they sit behind the wheel spokes with visible clearance. Shaded only
radially so they can spin, and kept dark because they sit in the shadow inside
the wheel; the wheel light overlay adds the light direction."""
import math, os, sys
OUT = sys.argv[1]  # parts root: brakes go to <OUT>/brakes, shocks to <OUT>/suspension
BRAKE_SCALE = 0.8

def svg(content, half, defs='', view_half=None):
    defs_tag = f'<defs>{defs}</defs>' if defs else ''
    view_half = half if view_half is None else view_half
    return (f'<svg xmlns="http://www.w3.org/2000/svg" '
            f'viewBox="{-view_half} {-view_half} {2 * view_half} {2 * view_half}" '
            f'width="{2 * half}" height="{2 * half}">{defs_tag}{content}</svg>')

def write(name, half, content, defs=''):
    folder = os.path.join(OUT, 'suspension' if name.startswith('shock') else 'brakes')
    os.makedirs(folder, exist_ok=True)
    view_half = half
    if name.startswith(('brake-disc', 'brake-drum', 'caliper')):
        view_half /= BRAKE_SCALE
    open(os.path.join(folder, name), 'w').write(svg(content, half, defs, view_half))

def ray(r0, r1, a, color, width, opacity=1.0):
    a = math.radians(a)
    return (f'<line x1="{r0 * math.cos(a):.1f}" y1="{r0 * math.sin(a):.1f}" x2="{r1 * math.cos(a):.1f}" '
            f'y2="{r1 * math.sin(a):.1f}" stroke="{color}" stroke-opacity="{opacity}" stroke-width="{width}"/>')

# Front ventilated disc: machined steel friction ring + darker hat.
write('brake-disc-stock-236.svg', 190, f"""
<circle r="186" fill="#858d92" stroke="#4d555a" stroke-width="5"/>
<circle r="171" fill="none" stroke="#a3aaae" stroke-width="2"/>
{''.join(ray(102, 166, a, '#d7dcdf', 2.5, 0.13) for a in range(0, 360, 6))}
{''.join(ray(102, 166, a + 3, '#30373b', 2.5, 0.13) for a in range(0, 360, 6))}
<circle r="102" fill="#51595e" stroke="#a0a7ab" stroke-width="3"/>
<circle r="76" fill="#687075" stroke="#444c51" stroke-width="4"/>
<circle r="34" fill="#525a5f" stroke="#959da2" stroke-width="3"/>
""")

# Rear drum with cooling fins.
write('brake-drum-stock.svg', 188, f"""
<circle r="184" fill="#7d858a" stroke="#4b5358" stroke-width="5"/>
{''.join(ray(150, 178, a, '#343b40', 7) for a in range(0, 360, 12))}
<circle r="148" fill="none" stroke="#60686d" stroke-width="5"/>
{''.join(ray(80, 140, a, '#d2d7da', 2, 0.12) for a in range(0, 360, 10))}
<circle r="78" fill="#646c71" stroke="#424a4f" stroke-width="4"/>
""")

def band(r0, r1, a0, a1):
    a0, a1 = math.radians(a0), math.radians(a1)
    return (f"M {r1 * math.cos(a0):.1f} {r1 * math.sin(a0):.1f} A {r1} {r1} 0 0 1 {r1 * math.cos(a1):.1f} {r1 * math.sin(a1):.1f} "
            f"L {r0 * math.cos(a1):.1f} {r0 * math.sin(a1):.1f} A {r0} {r0} 0 0 0 {r0 * math.cos(a0):.1f} {r0 * math.sin(a0):.1f} Z")

# Front single-piston floating caliper (cast iron, dark), behind the disc centre line.
write('caliper-stock-front.svg', 214, f"""
<path d="{band(132, 206, 194, 244)}" fill="#424a4f" stroke="#1b2024" stroke-width="5" stroke-linejoin="round"/>
<path d="{band(146, 194, 200, 238)}" fill="#4b5358"/>
<path d="{band(176, 190, 204, 234)}" fill="#697278"/>
<circle cx="{196 * math.cos(math.radians(199)):.1f}" cy="{196 * math.sin(math.radians(199)):.1f}" r="7" fill="#b0b7bc"/>
<circle cx="{196 * math.cos(math.radians(239)):.1f}" cy="{196 * math.sin(math.radians(239)):.1f}" r="7" fill="#b0b7bc"/>
""")

def strut(lean):
    """Coil-over strut seen through the wheel well. Kept within r < 352 mm so it
    never covers the body above the arch (the arch edge sits at ~360 mm)."""
    coils = ''.join(
        f'<ellipse cx="{lean * (150 + i * 32) / 340:.1f}" cy="{-150 - i * 32}" rx="62" ry="14" fill="none" '
        f'stroke="#2f3337" stroke-width="15"/>' for i in range(6))
    return f"""
<path d="M -20 -40 L {lean - 20} -350 L {lean + 20} -350 L 20 -40 Z" fill="#26292d"/>
<path d="M -7 -40 L {lean - 7} -350" stroke="#4a4f54" stroke-width="5"/>
{coils}
<ellipse cx="{lean * 0.4:.1f}" cy="-128" rx="70" ry="12" fill="#1d2023"/>
<ellipse cx="{lean * 0.97:.1f}" cy="-342" rx="70" ry="10" fill="#1d2023"/>
"""


write('shock-front-stock.svg', 360, strut(18))
write('shock-rear-stock.svg', 360, strut(-22))
print('ok')
