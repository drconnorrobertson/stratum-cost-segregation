import re
import unittest
from importlib.util import spec_from_file_location, module_from_spec
from pathlib import Path
import sys

spec = spec_from_file_location('toc', Path(__file__).with_name('complete-study-toc.py'))
toc = module_from_spec(spec)
spec.loader.exec_module(toc)

class ContentsTests(unittest.TestCase):
    def test_current_guide(self):
        source = Path(sys.argv[1]).read_text()
        updated = toc.synchronize(source)
        strip = lambda s: re.sub(r'<nav\b[^>]*aria-label="On this page"[^>]*>.*?</nav>', '', re.sub(r' id="[^"]+"', '', s), flags=re.S)
        self.assertEqual(strip(source), strip(updated))
        self.assertEqual(toc.synchronize(updated), updated)
        old = set(re.findall(r'\bid="([^"]+)"', source))
        ids = re.findall(r'\bid="([^"]+)"', updated)
        self.assertTrue(old.issubset(ids))
        self.assertEqual(len(ids), len(set(ids)))
        nav = re.search(r'<nav\b[^>]*aria-label="On this page"[^>]*>.*?</nav>', updated, re.S).group()
        links = re.findall(r'href="[^"]*#([^"]+)"', nav)
        self.assertGreater(len(links), 7)
        self.assertEqual(len(links), len(set(links)))
        self.assertTrue(set(links).issubset(ids))
    def test_existing_ids_and_collisions(self):
        source = '<main><nav aria-label="On this page"></nav><div id="same"></div>' + ''.join('<h2>Same</h2>' for _ in range(8)) + '<h2 id="kept">Existing</h2><h2>References and scope</h2></main>'
        updated = toc.synchronize(source)
        self.assertIn('id="same-2"', updated)
        self.assertIn('id="same-9"', updated)
        self.assertIn('id="kept"', updated)
        self.assertNotIn('#references-and-scope', updated)
    def test_missing_structure(self):
        with self.assertRaises(ValueError):
            toc.synchronize('<main><h2>Incomplete</h2></main>')

if __name__ == '__main__':
    unittest.main(argv=[sys.argv[0]])
