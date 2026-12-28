"""Synchronize navigation for the individually reviewed engineering guide only."""
import html
from html.parser import HTMLParser
from pathlib import Path
import re
import sys

ROUTE = 'resources/buyers/engineering-study-versus-desktop-analysis/'

def synchronize(source):
    match = re.search(r'<main\b[^>]*>.*?</main>', source, re.S)
    if not match:
        raise ValueError('Missing main content')
    main = match.group()
    toc = re.search(r'<nav\b[^>]*aria-label="On this page"[^>]*>.*?</nav>', main, re.S)
    if not toc:
        raise ValueError('Missing guide contents navigation')
    ids = set(re.findall(r'\bid="([^"]+)"', source))
    headings = []
    def heading(m):
        attrs, body = m.groups()
        title = html.unescape(re.sub(r'<[^>]+>', '', body)).strip()
        if title in {'References and scope', 'Related work', 'Bring the evidence into a property review', 'Related resources'}:
            return m.group()
        existing = re.search(r'\bid="([^"]+)"', attrs)
        if existing:
            anchor = existing[1]
        else:
            base = re.sub(r'[^a-z0-9]+', '-', title.lower()).strip('-') or 'guide-section'
            anchor = base
            n = 2
            while anchor in ids:
                anchor = base + '-' + str(n)
                n += 1
            ids.add(anchor)
            attrs += ' id="' + anchor + '"'
        headings.append((anchor, title))
        return '<h2' + attrs + '>' + body + '</h2>'
    updated = re.sub(r'<h2([^>]*)>(.*?)</h2>', heading, main, flags=re.S)
    if len(headings) < 8:
        raise ValueError('Expanded guide sections missing')
    nav = '<nav class="guide-toc" aria-label="On this page"><strong>On this page</strong><ul>'
    nav += ''.join('<li><a href="/' + ROUTE + '#' + html.escape(anchor, quote=True) + '">' + html.escape(title) + '</a></li>' for anchor, title in headings)
    nav += '</ul></nav>'
    updated = updated.replace(toc.group(), nav, 1)
    return source[:match.start()] + updated + source[match.end():]

if __name__ == '__main__':
    root = Path(sys.argv[1])
    target = root / ROUTE / 'index.html'
    original = target.read_text()
    updated = synchronize(original)
    assert synchronize(updated) == updated, 'Navigation must be idempotent'
    target.write_text(updated)
    print('Synchronized reviewed engineering guide contents')
