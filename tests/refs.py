"""Standalone regression checks for the static reference content."""
from decimal import Decimal
from fractions import Fraction
from pathlib import Path
import json
import re
import sys
import unittest
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from references import reference_pages


def parse(p):
    return ET.fromstring('<article>' + p['body'] + '</article>')


def rows(page):
    return [[''.join(c.itertext()) for c in row] for row in parse(page).findall('.//tbody/tr')]


class References(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.legacy = set(json.loads((ROOT / 'data/legacy.json').read_text()))
        cls.pages = {p['path']: p for p in reference_pages(cls.legacy)}
        cls.charts = {url: p for url, p in cls.pages.items() if p['kind'] == 'chart'}

    def test_legacy_and_merged_charts(self):
        old = {p for p in self.legacy if p.endswith('-chart')}
        self.assertEqual(old - {'/height-conversion-chart', '/feet-and-inches-to-cm-chart'}, set(self.charts))
        self.assertEqual(len(self.charts), len({p['body'].split('</table>')[0].split('<tbody>')[1] for p in self.charts.values()}))
        self.assertTrue(all(len(rows(p)) >= 8 for p in self.charts.values()))

    def test_markup_and_legacy_routes(self):
        self.assertTrue(set(self.pages) <= self.legacy)
        self.assertEqual(len(self.pages), len(reference_pages()))
        for path, p in self.pages.items():
            self.assertTrue(set(p['related']) <= self.legacy)
            self.assertNotIn(path, p['related'])
            tree = parse(p)
            self.assertTrue(tree.findall('h2'))
            self.assertFalse(tree.findall('.//script'))
            for table in tree.findall('.//table'):
                self.assertTrue(table.get('aria-label'))
                widths = {len(row) for row in table.iter('tr')}
                self.assertEqual(len(widths), 1)

    def test_live_routes_only(self):
        allow = {'/5-7-in-cm','/6-feet-in-cm','/86-36-cm-in-inches','/71-cm-in-inches','/17-3-inch-in-cm'}
        owned = set()
        for page in reference_pages(allow):
            for link in parse(page).iter('a'):
                if link.get('href').startswith('/'):
                    owned.add(link.get('href'))
        self.assertEqual(allow, owned)
        for path, pat in (
            ('/inch-to-cm-chart', r'/\d+(?:-\d+)?-inch(?:es)?-in-cm'),
            ('/cm-to-inch-chart', r'/\d+(?:-\d+)?-cm-in-inches'),
            ('/height-chart', r'/(?:\d+-\d+-in-cm|\d+-feet-in-cm)'),
        ):
            self.assertEqual({u for u in self.legacy if re.fullmatch(pat,u)},
                             {el.get('href') for el in parse(self.charts[path]).iter('a')})

    def test_inches_and_heights(self):
        for i, cm, mm in rows(self.charts['/inch-to-cm-chart']):
            self.assertEqual(Decimal(i) * Decimal('2.54'), Decimal(cm))
            self.assertEqual(Decimal(cm) * 10, Decimal(mm))
        heights = rows(self.charts['/height-chart'])
        self.assertEqual(len(heights), 61)
        self.assertIn(['5′ 7″', '67', '170.18', '1.7018'], heights)
        for label, inches, cm, m in heights:
            self.assertNotIn('12″', label)
            self.assertEqual(Decimal(inches) * Decimal('2.54'), Decimal(cm))
            self.assertEqual(Decimal(cm), Decimal(m)*100)
        self.assertIn(['182','71.65','6′ 0″'], rows(self.charts['/cm-to-feet-and-inches-chart']))

    def test_fractions_and_technical_tables(self):
        for unit, multiplier in [('mm','25.4'),('cm','2.54')]:
            page = self.charts[f'/fraction-inch-to-{unit}-chart']
            marks = [row.get('id') for row in parse(page).findall('.//tbody/tr')]
            self.assertEqual(len(marks),len(set(marks)))
            self.assertEqual(len(marks),64 if unit == 'mm' else 32)
            for path in self.legacy:
                match = re.fullmatch(rf'/fraction-(\d+-\d+)-inch-to-{unit}', path)
                if match:
                    self.assertIn('frac-' + match[1], marks)
            for fraction, decimal, target in rows(page):
                self.assertEqual(Fraction(fraction), Fraction(decimal))
                self.assertEqual(Decimal(decimal) * Decimal(multiplier), Decimal(target))
        self.assertIn(['3440 × 1440','43:18','4.95'], rows(self.charts['/screen-resolution-aspect-ratio-chart']))
        self.assertIn(['12','3.6576','365.76'], rows(self.charts['/feet-to-meter-chart']))
        self.assertIn(['3/8','9.525','10','+0.475'], rows(self.charts['/inches-to-nearest-millimeter-chart']))
        self.assertIn(['18 × 14 × 12','45.72 × 35.56 × 30.48','49.55'], rows(self.charts['/shipping-box-size-chart']))


if __name__ == '__main__':
    unittest.main()
