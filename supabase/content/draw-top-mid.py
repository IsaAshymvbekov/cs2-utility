"""Draws the step pictures for the Mirage Top Mid smoke: simple diagrams of our own, no game images.

Usage: python3 draw-top-mid.py ../../apps/mobile/public/art
"""
import io
import sys

from PIL import Image
from playwright.sync_api import sync_playwright

SKY = '<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#3F78A8"/><stop offset="1" stop-color="#A9CBE0"/></linearGradient></defs><rect width="1280" height="720" fill="url(#s)"/>'

# A bin in the corner of two walls.
POSITION = '''<rect width="1280" height="720" fill="#C9A76B"/>
<path d="M0 0H640V500L0 640Z" fill="#B8935A"/><path d="M640 0H1280V640L640 500Z" fill="#D5B57B"/>
<path d="M0 640L640 500L1280 640V720H0Z" fill="#8F7B5C"/>
<path d="M640 0V500" stroke="#8C6C3D" stroke-width="6"/><path d="M0 640L640 500L1280 640" fill="none" stroke="#6D5A3F" stroke-width="6"/>
<ellipse cx="640" cy="640" rx="125" ry="26" fill="#000" opacity=".25"/>
<path d="M540 390H740L720 632Q640 660 560 632Z" fill="#6F7A70"/>
<g stroke="#535C54" stroke-width="10"><path d="M580 400L592 636"/><path d="M620 402L624 644"/><path d="M660 402L656 644"/><path d="M700 400L688 636"/></g>
<ellipse cx="640" cy="390" rx="112" ry="24" fill="#8E998F"/><path d="M560 386Q640 300 720 386Z" fill="#A3AEA4"/>'''

# A roof antenna: the aiming point is the lower right end of its long bar.
AIM = SKY + '''<path d="M330 610L950 560V720H330Z" fill="#A9523A"/><path d="M310 612L970 558V584L310 640Z" fill="#D8C39A"/>
<g stroke="#2B2F33" stroke-linecap="round" fill="none"><path d="M600 590V215" stroke-width="12"/><path d="M470 130L770 390" stroke-width="10"/>
<g stroke-width="6"><path d="M395 190L560 130"/><path d="M440 240L625 172"/><path d="M490 290L690 217"/><path d="M640 378L820 330"/></g></g>'''


def main(art):
    plan = Image.open(f'{art}/mirage-plan.webp').convert('RGB')
    with sync_playwright() as p:
        page = p.chromium.launch(executable_path='/usr/bin/google-chrome').new_page(viewport={'width': 1280, 'height': 720})
        for name, body in {'position': POSITION, 'aim': AIM}.items():
            page.set_content(f'<style>body{{margin:0}}svg{{display:block}}</style><svg width="1280" height="720" xmlns="http://www.w3.org/2000/svg">{body}</svg>')
            Image.open(io.BytesIO(page.screenshot())).convert('RGB').save(f'{art}/lineups/top-mid-{name}.webp', quality=88)
    # The result is shown on our plan: x 46-100, y 22-52.4 of it.
    w = plan.width
    plan.crop((int(w * .46), int(w * .22), w, int(w * .22) + int(w * .54 * 9 / 16))).resize((1280, 720), Image.LANCZOS).save(f'{art}/lineups/top-mid-result.webp', quality=90)


main(sys.argv[1])
