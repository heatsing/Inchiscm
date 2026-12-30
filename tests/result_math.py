"""Check HTML and numerics independently from the main page generator."""
import sys
import unittest
from decimal import Decimal as D, ROUND_HALF_UP
from fractions import Fraction
from pathlib import Path
from xml.etree import ElementTree as ET

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from result_math import result_sections, ruler_rows


def article(n, unit):
    return ET.fromstring("<article>" + result_sections(D(n), unit) + "</article>")


class ResultMath(unittest.TestCase):
    def test_reference(self):
        doc = article("16.94", "cm")
        self.assertEqual(doc.findtext('p[@class="feature"]'), "16.94 ÷ 2.54 ≈ 6.669291 in")
        self.assertIn("6.6693 in", "".join(doc.itertext()))
        rows = doc.findall(".//tbody/tr")
        self.assertEqual([r.findtext("td") for r in rows], ["6 5/8″", "6 11/16″", "6 21/32″", "6 43/64″"])
        self.assertEqual([r.findall("td")[1].text for r in rows], ["−1.13", "+0.46", "−0.33", "+0.07"])
        self.assertEqual([r[2] for r in ruler_rows(D("169.4"))], list(map(D, ["-1.125", "0.4625", "-0.33125", "0.065625"])))

    def test_height(self):
        doc = article("170", "cm")
        self.assertIn("170 − 167.64 = 2.36", doc.findtext("ol/li"))
        self.assertEqual(doc.findtext("p/strong"), "66 59/64″")
        self.assertIn("66.929134 in", doc.findtext('p[@class="feature"]'))
        self.assertIn("0.00086 mm", "".join(doc.itertext()))

    def test_fraction(self):
        self.assertIn("1 3/8″", article("1.375", "in").findtext("ol/li"))
        self.assertIn("1/4″", article("0.25", "in").findtext("ol/li"))
        self.assertIn("50/127", "".join(article("1", "cm").itertext()))
        self.assertEqual(article("25.4", "cm").findtext("p/strong"), "10″")
        self.assertEqual(article("6.35", "cm").findtext("p/strong"), "2 1/2″")
        for n, text in [("2.54", "Exact"), ("2.5401", "−0.001"), ("2.539999999", "<0.000001 over")]:
            self.assertEqual(article(n, "cm").find(".//tbody/tr").findall("td")[1].text, text)

    def test_tie_and_carry(self):
        for d in [8, 16, 32, 64]:
            for tick in [0, 1, d - 1, 4 * d, 37 * d + 3]:
                mm = D("25.4") * (tick + D(".5")) / d
                row = next(r for r in ruler_rows(mm) if r[0] == d)
                self.assertEqual(row[1:], (Fraction(tick + 1, d), D("12.7") / d, True))
        self.assertIn("halfway", "".join(article("0.0625", "in").itertext()))
        self.assertEqual(article("0.9375", "in").findtext(".//tbody/tr/td"), "1″")

    def test_across_range(self):
        for i in range(1, 2001):
            mm = (D(i) / 3).quantize(D("0.0001"))
            for divisions, mark, offset, _ in ruler_rows(mm):
                tick = (mm * divisions / D("25.4")).to_integral_value(rounding=ROUND_HALF_UP)
                self.assertEqual(mark, Fraction(int(tick), divisions))
                self.assertEqual(offset, tick * D("25.4") / divisions - mm)
                self.assertLessEqual(abs(offset), D("12.7") / divisions)

    def test_invalid(self):
        for n, unit in [("0", "cm"), ("-2", "cm"), ("3", "ft"), ("NaN", "in")]:
            with self.assertRaises(ValueError):
                result_sections(D(n), unit)


if __name__ == "__main__":
    unittest.main()
