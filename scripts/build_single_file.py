"""Pack public/ into one HTML file that opens in a browser without a server.

Usage: python3 scripts/build_single_file.py OUTPUT.html
"""
import base64
import re
import sys
from pathlib import Path

PUBLIC = Path(__file__).resolve().parent.parent / 'public'


def read(name):
    return (PUBLIC / name).read_text(encoding='utf-8')


def data_uri(name, mime):
    return f'data:{mime};base64,' + base64.b64encode((PUBLIC / name).read_bytes()).decode()


def module(name):
    """Drop import and export keywords so the scripts can share one tag."""
    text = re.sub(r'^import .*;\n', '', read(name), flags=re.M)
    return re.sub(r'^export ', '', text, flags=re.M)


css = re.sub(r'url\(/(fonts/[^)]+)\)', lambda m: f'url({data_uri(m[1], "font/woff2")})', read('styles.css'))
# plates.js keeps its short helper names to itself.
js = f"{module('data.js')}\nconst plate = (() => {{\n{module('plates.js')}\nreturn plate;\n}})();\n{module('app.js')}"
assert '</script' not in js.lower()

html = read('index.html')
html = re.sub(r'  <link rel="(?:preload|manifest|apple-touch-icon)".*\n', '', html)
html = html.replace('<link rel="stylesheet" href="/styles.css">', f'<style>\n{css}</style>')
html = html.replace('<script type="module" src="/app.js"></script>', f'<script type="module">\n{js}</script>')
html = html.replace('/icons/icon.svg', data_uri('icons/icon.svg', 'image/svg+xml'))
html = html.replace('class="brand" href="/"', 'class="brand" href="#"')

left = re.findall(r'(?:src|href)="/[^"]*"|url\(/[^)]*\)', html)
assert not left, f'Still points at other files: {left}'
Path(sys.argv[1]).write_text(html, encoding='utf-8')
