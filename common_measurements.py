"""Select existing measurement pages for the shared recommendations block."""
from collections import defaultdict
from decimal import Decimal
from math import dist
import re


def _dimensions(path):
    # Compare physical sides in centimetres, including photo and luggage URLs.
    sides = path.rsplit('/', 1)[-1].split('-', 1)[0].split('x')
    scale = 1 if '-cm-to-inches' in path else 2.54
    return tuple(float(side) * scale for side in sides)


def _screens(path):
    # A comparison has two diagonals. A resolution has no physical diagonal.
    match = re.search(r'/(\d+)(?:-vs-(\d+))?-inch-', path)
    return tuple(int(n) for n in match.groups() if n) if match else ()


def primary_targets(page):
    """Keep the contextual link (table, worked example or adjacent value) first."""
    seen=set(re.findall(r'href="(/[^"]*)"',page.get('body','')+page.get('dimension_table','')))
    seen.update(page.get('note',{}).get('targets',[]))
    seen.add(page['path'])
    return seen


def related_tools(page,crumbs,tools):
    if page['kind'] in ('home','guide','index','policy','error') or page.get('area'):
        return []
    seen=primary_targets(page) | {url for url,_ in crumbs}
    if page['path']=='/inches-to-cm':seen.add('/height-converter')
    if page['path']=='/cm-to-inches':seen.add('/decimal-inches-to-fractions')
    return [url for url in tools if url not in seen]


def recommendations_for(pages):
    """Rank only canonical numeric destinations. Never synthesize a URL."""
    home = pages['/']['measurements']
    priority = {url: i for i, (url, _) in enumerate(home)}
    general = [url for url in priority if pages[url]['section'] == 'length']
    groups = defaultdict(list)
    by_pair = defaultdict(list)
    by_source = defaultdict(list)
    values, sizes, diagonals, labels = {}, {}, {}, {}
    for url, page in pages.items():
        if page['kind'] not in ('detail', 'size'):
            continue
        section = page['section']
        groups[section].append(url)
        labels[url] = page.get('short') or page['title']
        if section == 'dimensions':
            sizes[url] = _dimensions(url)
        elif section == 'screens':
            diagonals[url] = _screens(url)
        else:
            calc = page['calc']
            values[url] = Decimal(str(calc['value']))
            if section in ('length', 'fractions'):
                pair = (calc['start'], calc['unit'])
                by_pair[section, pair].append(url)
                by_source[section, pair[0]].append(url)

    def ranked(path, page):
        section = page['section']
        pool = groups[section]
        if section == 'dimensions':
            if path in sizes:
                sides = sizes[path]
                similar = [u for u in pool if len(sizes[u]) == len(sides)]
                return sorted(similar, key=lambda u: dist(sides, sizes[u]))
            if 'box' in path or 'shipping' in path:
                return [u for u in pool if len(sizes[u]) == 3]
            if 'photo' in path or 'paper' in path:
                return [u for u in pool if len(sizes[u]) == 2]
            return sorted(pool, key=lambda u: ('-cm-to-inches' in u) != path.startswith('/cm-'))
        if section == 'screens':
            current = diagonals.get(path, ())
            device = next((k for k in ('monitor', 'tv', 'laptop', 'projector') if k in path), None)
            def screen_rank(url):
                gap = min((abs(a-b) for a in current for b in diagonals[url]), default=float('inf'))
                return (bool(device and device not in url), gap, len(diagonals[url]))
            return sorted(pool, key=screen_rank)
        subject = page
        if section in ('length', 'fractions'):
            # Charts and guides link their subject directly after the directory.
            if page['kind'] in ('guide', 'chart') and len(page['related']) > 1:
                subject = pages.get(page.get('example') or page['related'][1], page)
            calc = subject.get('calc', {})
            pair = subject.get('pair') or subject.get('units') or (calc.get('start'), calc.get('unit'))
            if section == 'fractions' and path.startswith('/fraction-inch-to-'):
                pair = ('in', path.split('-')[3])
            pool = by_pair[section, tuple(pair)] or by_source[section, pair[0]]
            # Generic charts can use curated examples. A km, mi or yd page
            # with no numeric destinations should never inherit inch picks.
            if not pool and not pair[0]:
                pool = general if section == 'length' else groups[section]
        focus = values.get(subject['path'])
        if focus is None and section == 'height':
            focus = 68  # The height calculator opens at 5 ft 8 in.
        if focus is not None:
            return sorted(pool, key=lambda u: (abs(values[u] - focus), values[u]))
        if section == 'fractions':
            # Show common halves, quarters and eighths before finer ruler marks.
            return sorted(pool, key=lambda u: (values[u].as_integer_ratio()[1], values[u]))
        # Keep curated examples first on calculators and charts without a value.
        return sorted(pool, key=lambda u: (priority.get(u, len(home)), not pages[u].get('featured')))

    result = {}
    for path, page in pages.items():
        if path=='/':
            result[path]=list(home)
            continue
        if page['section'] not in groups or page['kind']=='guide' or path=='/game':
            result[path]=[]
            continue
        seen=primary_targets(page)
        # Don't fill the list with increasingly distant values just to hit 15.
        urls=[u for u in ranked(path,page) if u!=path][:15]
        result[path]=[(u,labels[u]) for u in urls if u not in seen]
    return result
