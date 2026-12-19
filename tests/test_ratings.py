import unittest
import json
from pathlib import Path
from scripts.ratings import rate


class WorkbookTests(unittest.TestCase):
    def test_full_seasons(self):
        for year, count in [(2024, 360), (2025, 375)]:
            reference = json.loads(Path(f'site/data/{year}.json').read_text())['players']
            fields = ['scoring', 'rebounding', 'playmaking', 'defense', 'overall']
            calculated = rate([{k: v for k, v in row.items() if k not in fields} for row in reference])
            self.assertEqual(len(calculated), count)
            for row, actual in zip(reference, calculated, strict=True):
                self.assertEqual(row['name'], actual['name'])
                for key in fields:
                    self.assertAlmostEqual(row[key], actual[key], places=10)

    def test_valid_data(self):
        for path in Path('site/data').glob('*.json'):
            players = json.loads(path.read_text())['players']
            self.assertGreater(len(players), 100)
            for p in players:
                self.assertTrue(p['id'] and p['gp'] and p['min'], p)
                self.assertEqual(p['pts'], 2*p['fg'] + p['three'] + p['ft'], p['name'])

    def test_pace(self):
        from scripts.refresh import qualifies
        self.assertTrue(qualifies(500, 82))
        self.assertTrue(qualifies(250, 41))
        self.assertFalse(qualifies(249.9999, 41))
        self.assertTrue(qualifies(159, 26))
        self.assertFalse(qualifies(159, 27))
        for season in ('2026','current'):
            data = json.loads(Path(f'site/data/{season}.json').read_text())
            for p in data['players']:
                self.assertTrue(qualifies(p['min'], p['teamGames']))
