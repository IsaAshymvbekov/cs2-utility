"""Draws the Mirage schematic and prints callout centres for mirage-map.sql.

A simplified plan made for this app from the map's general layout, not a copy of the game's radar.
Usage: python3 draw-mirage-map.py ../../apps/mobile/public/art/mirage-map.webp
"""
import io
import sys

from PIL import Image
from playwright.sync_api import sync_playwright

# Rooms on a 100 x 100 grid: slug -> (x, y, width, height), or None for the drawing only.
ROOMS = {
    't-spawn': (86, 30, 11, 14), 'top-mid': (60, 36, 16, 17), 'mid': (42, 41, 18, 9), 'window': (33, 41, 8, 9),
    'connector': (44, 52, 8, 10), 'jungle': (33, 63, 11, 8), 'stairs': (46, 63, 9, 8), 'a-site': (46, 74, 17, 14),
    'ct-spawn': (13, 66, 14, 14), 'ticket': (29, 80, 15, 9), 'palace': (66, 79, 22, 10), 'a-ramp': (65, 66, 18, 8),
    'short': (36, 27, 9, 12), 'b-site': (9, 19, 15, 13), 'bench': (3, 11, 9, 7), 'b-apartments': (40, 10, 22, 8),
    'market': (8, 41, 20, 11),
}
CORRIDORS = [  # points of a wide line
    [(88, 32), (88, 20), (70, 20), (70, 40)], [(88, 22), (76, 13), (58, 13)], [(44, 14), (30, 14), (18, 20)],
    [(92, 42), (92, 62), (80, 69)], [(90, 60), (90, 70), (84, 82)], [(68, 84), (60, 82)], [(68, 70), (60, 77)],
    [(55, 45), (62, 44)], [(40, 45), (45, 45)], [(48, 48), (48, 54)], [(47, 60), (40, 66)], [(50, 60), (50, 66)], [(51, 68), (53, 77)],
    [(35, 67), (24, 70)], [(24, 76), (33, 84)], [(41, 84), (49, 82)], [(38, 46), (30, 47), (24, 47)], [(40, 36), (40, 42)],
    [(38, 31), (22, 27)], [(12, 30), (12, 43)], [(20, 30), (20, 43)], [(18, 50), (18, 68)], [(8, 17), (13, 22)], [(44, 34), (48, 42)],
]
DOORS = {'market-door': (12, 37), 'market-window': (20, 37)}


def main(out):
    def path(points):
        return 'M' + 'L'.join(f'{x} {y}' for x, y in points)

    lanes = ''.join(f'<path d="{path(p)}"/>' for p in CORRIDORS)
    rooms = ''.join(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="1.4"/>' for x, y, w, h in ROOMS.values())

    def zone(slug, fill):
        x, y, w, h = ROOMS[slug]
        return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="1.4" fill="{fill}"/>'

    def letter(slug, text):
        x, y, w, h = ROOMS[slug]
        return (f'<circle cx="{x + w / 2}" cy="{y + h / 2}" r="4.6" fill="none" stroke="#FF7A1A" stroke-width=".7"/>'
                f'<text x="{x + w / 2}" y="{y + h / 2 + 2.2}" font-size="6.2" font-weight="800" font-family="sans-serif" fill="#FF7A1A" text-anchor="middle">{text}</text>')

    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="1400" viewBox="0 0 100 100">
<defs><pattern id="grid" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M5 0H0V5" fill="none" stroke="#1C1F23" stroke-width=".25"/></pattern></defs>
<rect width="100" height="100" fill="#131518"/><rect width="100" height="100" fill="url(#grid)"/>
<g fill="#5B646E" stroke="#5B646E" stroke-width="1.2" stroke-linejoin="round">{rooms}<g fill="none" stroke-width="7.2" stroke-linecap="round">{lanes}</g></g>
<g fill="#343A41"><g fill="none" stroke="#343A41" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">{lanes}</g>{rooms}</g>
{zone('t-spawn', '#5A4326')}{zone('ct-spawn', '#25405E')}{zone('a-site', '#4A3326')}{zone('b-site', '#4A3326')}
{letter('a-site', 'A')}{letter('b-site', 'B')}
</svg>'''
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path='/usr/bin/google-chrome')
        page = browser.new_page(viewport={'width': 1400, 'height': 1400})
        page.set_content(f'<style>body{{margin:0}}svg{{display:block}}</style>{svg}')
        Image.open(io.BytesIO(page.screenshot())).convert('RGB').save(out, quality=88)
    for slug, (x, y, w, h) in ROOMS.items():
        print(f"  ('{slug}', {(x + w / 2) / 100:.3f}, {(y + h / 2) / 100:.3f}),")
    for slug, (x, y) in DOORS.items():
        print(f"  ('{slug}', {x / 100:.3f}, {y / 100:.3f}),")


main(sys.argv[1])
