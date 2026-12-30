"""Exercise every height in the site inventory, including whole-foot boundaries."""
from decimal import Decimal
import json
from pathlib import Path
import sys
import unittest
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from height_result import height_body


class HeightResults(unittest.TestCase):
    def test_exact_and_rounded_entries(self):
        for total in range(36, 97):
            with self.subTest(inches=total):
                body = height_body(total)
                tree = ET.fromstring("<div>" + body + "</div>")
                feet, inches = divmod(total, 12)
                hundredths = total * 254
                cm = str(Decimal(hundredths) / 100)
                meters = str(Decimal(hundredths) / 10000)
                rounded = (hundredths + 50) // 100
                self.assertIn(f"= {cm} cm = {meters} m", tree.find('p[@class="feature"]').text)
                self.assertEqual(tree.find("p/strong").text, f"{rounded} cm")
                gap = rounded * 100 - hundredths
                if gap:
                    self.assertIn(f"{Decimal(abs(gap)) / 10} mm " + ("above" if gap > 0 else "below"), body)
                forward, reverse = tree.findall("p/a")
                self.assertEqual(forward.get("href"), f"/height-converter#height={feet}ft{inches}in")
                self.assertEqual(forward.text, "Open this height in the converter")
                self.assertEqual(reverse.get("href"), f"/cm-to-feet-and-inches#cm={cm}")

    def test_nearby_links(self):
        legacy = set(json.loads((ROOT / "data/legacy.json").read_text()))
        for total in range(36, 97):
            tree = ET.fromstring("<div>" + height_body(total) + "</div>")
            rows = tree.findall(".//tbody/tr")
            expected = [n for n in range(36, 97) if abs(n - total) <= 2]
            self.assertEqual([int(row[1].text) for row in rows], expected)
            for row, n in zip(rows, expected):
                ft, remaining = divmod(n, 12)
                self.assertEqual("".join(row[0].itertext()), f"{ft}′{remaining}″")
                self.assertEqual(Decimal(row[2].text) * 100, n * 254)
                if n == total:
                    self.assertIsNone(row.find("th/a"))
                else:
                    route = row.find("th/a").get("href")
                    self.assertEqual(route, f"/{ft}-{remaining or 'feet'}-in-cm")
                    self.assertIn(route, legacy)

    def test_branch_cases(self):
        self.assertIn("already an exact number", height_body(50))
        self.assertIn("3.556 cm taller", height_body(67))
        self.assertIn("5.10 feet", height_body(70))
        self.assertIn("22.352 cm shorter", height_body(70))
        self.assertIn("one inch short of 6 feet", height_body(71))
        self.assertIn("halfway between 190 and 191 cm", height_body(75))
        self.assertIn("0 for inches", height_body(96))
        for value in [35, 97, 67.5, "67"]:
            with self.assertRaises(ValueError):
                height_body(value)


if __name__ == "__main__":
    unittest.main()
