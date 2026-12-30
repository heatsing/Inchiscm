"""Two ordered link lists. Only the less common units need their own factors."""
from functools import lru_cache
from decimal import Decimal
import re

from catalog import read
from unit_reference import url

SYMBOLS = {
    'cm': 'cm', 'mm': 'mm', 'm': 'm', 'meters': 'm', 'km': 'km',
    'inches': 'in', 'feet': 'ft', 'yards': 'yd', 'miles': 'mi',
}


@lru_cache(maxsize=1)
def directory_links():
    data = read('length_directory')
    popular = {}
    for label in data['popular']:
        a, b = label.split(' to ')
        popular[label] = url(SYMBOLS[a], SYMBOLS[b])

    other = []
    for label, spec in data['inch'].items():
        if spec is None:
            # The five repeated pairs point to the exact same addresses.
            href = url('in', 'mi') if label == 'Inch to Mile' else popular[label]
            other.append((href, label, None))
            continue
        key = re.sub('[^a-z0-9]+', '-', label.split(' to ', 1)[1].lower()).strip('-')
        factor = Decimal(spec['factor'])
        if not key or not factor.is_finite() or factor <= 0 or not spec['source'].startswith('https://'):
            raise ValueError('Invalid length conversion: ' + label)
        other.append(('/inch-to-' + key, label, dict(key=key, **spec)))
    targets = set(popular.values()) | {href for href, _, _ in other}
    if (len(popular), len(other), len(targets)) != (38, 91, 124) or any('#' in u for u in targets):
        raise ValueError('Unexpected length directory size or duplicate preset')
    return [(href, label) for label, href in popular.items()], other


def direction_pages():
    from length_article import article
    from unit_reference import DIRECTORY_PAIRS
    examples=read('length_examples')
    popular,other=directory_links()
    labels=dict(popular)
    labels.update({path:label for path,label,_ in other})
    for (a,b),path in DIRECTORY_PAIRS.items():
        label=labels[path]
        yield path,a,b,article(label,a,b,None,examples[label])
    for path,label,spec in other:
        if spec:
            yield path,'in','ext',article(label,'in','ext',spec,examples[label])
