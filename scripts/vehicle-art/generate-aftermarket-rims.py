"""Generate original, unbranded alloy wheel artwork as editable SVG masters.

Usage: python scripts/vehicle-art/generate-aftermarket-rims.py assets-source/vehicles/parts/wheels
Render SVG masters to 1170x1170 PNG with ImageMagick before exporting public WebP variants.
"""
import math
import os
import sys

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)

RADIUS = 195

STYLES = {
    'rim-five-spoke-14': {
        'count': 5, 'lanes': 1, 'inner': 25, 'outer': 13, 'twist': 3,
        'light': '#e5e9ec', 'mid': '#9ca5ac', 'dark': '#333a40',
        'accent': '#c5cbd0',
    },
    'rim-sport-15': {
        'count': 5, 'lanes': 2, 'inner': 12, 'outer': 6, 'twist': -7,
        'light': '#f0f2f3', 'mid': '#a7afb5', 'dark': '#30363c',
        'accent': '#d4d9dd',
    },
    'rim-lightweight-split-15': {
        'count': 10, 'lanes': 1, 'inner': 9, 'outer': 5, 'twist': 4,
        'light': '#e6eaed', 'mid': '#969fa7', 'dark': '#283039',
        'accent': '#c4ccd2',
    },
    'rim-six-spoke-16': {
        'count': 6, 'lanes': 1, 'inner': 21, 'outer': 12, 'twist': -4,
        'light': '#e8ecef', 'mid': '#aab2b8', 'dark': '#353c42',
        'accent': '#d5dade',
    },
    'rim-mesh-16': {
        'count': 15, 'lanes': 1, 'inner': 7, 'outer': 4, 'twist': 8,
        'light': '#e6e9eb', 'mid': '#9ca3a9', 'dark': '#282d32',
        'accent': '#c4c9cd',
    },
    'rim-rally-17': {
        'count': 6, 'lanes': 1, 'inner': 19, 'outer': 10, 'twist': 5,
        'light': '#f2f3f4', 'mid': '#b1b8bd', 'dark': '#252b30',
        'accent': '#d1d6da',
    },
}


def fmt(value):
    return f'{value:.2f}'


def spoke_path(inner_width, outer_width, offset, twist):
    inner_x, outer_x = 48, 164
    tip_twist = twist
    return (
        f'M {inner_x} {fmt(offset - inner_width)} '
        f'C 82 {fmt(offset - inner_width * 0.9)} '
        f'128 {fmt(tip_twist - outer_width * 1.5)} '
        f'{outer_x} {fmt(tip_twist - outer_width)} '
        f'L {outer_x - 2} {fmt(tip_twist + outer_width)} '
        f'C 126 {fmt(tip_twist + outer_width * 1.4)} '
        f'82 {fmt(offset + inner_width * 0.9)} '
        f'48 {fmt(offset + inner_width)} Z'
    )


def make_svg(name, style):
    light = style['light']
    mid = style['mid']
    dark = style['dark']
    accent = style['accent']
    defs = f"""
      <linearGradient id="face" x1="-180" y1="-180" x2="180" y2="180"
          gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="{light}"/>
        <stop offset=".28" stop-color="{accent}"/>
        <stop offset=".58" stop-color="{mid}"/>
        <stop offset=".82" stop-color="#747e86"/>
        <stop offset="1" stop-color="{dark}"/>
      </linearGradient>
      <linearGradient id="spoke" x1="48" y1="-28" x2="164" y2="24"
          gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="{light}"/>
        <stop offset=".18" stop-color="{accent}"/>
        <stop offset=".48" stop-color="{mid}"/>
        <stop offset=".78" stop-color="#69737b"/>
        <stop offset="1" stop-color="{dark}"/>
      </linearGradient>
      <linearGradient id="edge" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffffff" stop-opacity=".85"/>
        <stop offset=".45" stop-color="{accent}" stop-opacity=".7"/>
        <stop offset="1" stop-color="#20262b" stop-opacity=".9"/>
      </linearGradient>
      <radialGradient id="cap" cx="30%" cy="25%" r="80%">
        <stop offset="0" stop-color="{light}"/>
        <stop offset=".42" stop-color="{mid}"/>
        <stop offset="1" stop-color="{dark}"/>
      </radialGradient>
    """
    parts = [
        # Only the rim barrel and lips are solid; openings reveal the brake
        # rotor and caliper underneath the spokes.
        f'<circle r="{RADIUS - 3}" fill="none" stroke="#171c20" stroke-width="18"/>',
        '<circle r="185" fill="none" stroke="url(#face)" stroke-width="12"/>',
        '<circle r="178" fill="none" stroke="#22282d" stroke-width="3"/>',
        '<circle r="171" fill="none" stroke="#e1e5e8" stroke-opacity=".75" stroke-width="2"/>',
        '<circle r="164" fill="none" stroke="#252b30" stroke-width="3"/>',
    ]

    count = style['count']
    lanes = style['lanes']
    for index in range(count):
        angle = index * 360 / count
        parts.append(f'<g transform="rotate({angle:.3f})">')
        for lane in range(lanes):
            lane_offset = (lane - (lanes - 1) / 2) * (style['inner'] * 0.9)
            inner_width = style['inner'] / lanes
            outer_width = style['outer'] / lanes
            path = spoke_path(inner_width, outer_width, lane_offset, style['twist'])
            parts.append(
                f'<path d="{path}" fill="{mid}" stroke="#252c32" stroke-width="3" '
                'stroke-linejoin="round"/>'
            )
            parts.append(
                f'<path d="M 57 {fmt(lane_offset - inner_width * .45)} '
                f'C 91 {fmt(lane_offset - inner_width * .4)} '
                f'135 {fmt(style["twist"] - outer_width * .5)} '
                f'157 {fmt(style["twist"] - outer_width * .38)}" '
                'fill="none" stroke="#f4f6f7" stroke-opacity=".9" stroke-width="2.2" '
                'stroke-linecap="round"/>'
            )
        parts.append('</g>')

    parts.extend([
        '<circle r="49" fill="#20262b" stroke="#101417" stroke-width="4"/>',
        '<circle r="43" fill="url(#cap)" stroke="#e1e5e8" stroke-opacity=".75" stroke-width="2"/>',
    ])
    bolt_count = 5 if count % 5 == 0 else 6
    for index in range(bolt_count):
        angle = math.radians(index * 360 / bolt_count - 90)
        x, y = 35 * math.cos(angle), 35 * math.sin(angle)
        parts.append(
            f'<circle cx="{fmt(x)}" cy="{fmt(y)}" r="4.3" fill="#252b30" '
            'stroke="#e1e5e8" stroke-width="1.6"/>'
        )
        parts.append(
            f'<path d="M {fmt(x - 1.7)} {fmt(y)} L {fmt(x + 1.7)} {fmt(y)}" '
            'stroke="#aeb6bc" stroke-width="1"/>'
        )
    parts.extend([
        '<circle r="20" fill="#30373d" stroke="#151a1e" stroke-width="2"/>',
        '<circle r="14" fill="none" stroke="#d3d8dc" stroke-opacity=".72" stroke-width="1.5"/>',
        '<circle r="5" fill="#181d21"/>',
    ])
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="390" height="390" '
        f'viewBox="-195 -195 390 390"><defs>{defs}</defs>{"".join(parts)}</svg>'
    )


for name, style in STYLES.items():
    svg_path = os.path.join(OUT, f'{name}.svg')
    with open(svg_path, 'w', encoding='utf-8') as output:
        output.write(make_svg(name, style))

print(f'Generated {len(STYLES)} original rim masters in {OUT}')
