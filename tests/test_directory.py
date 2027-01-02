import hashlib
import importlib.util
import json
import re
import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse, unquote

ROOT = Path(__file__).resolve().parents[1]
DATA = json.loads((ROOT / 'data/apps.json').read_text())
HTML = (ROOT / 'index.html').read_text()

class Elements(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.tags = []
        self.feed(source)
    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))

class DirectoryTests(unittest.TestCase):
    def test_inventory_and_links(self):
        apps = DATA['apps']
        self.assertEqual(len(apps), 22)
        self.assertEqual(len({a['appStoreId'] for a in apps}), len(apps))
        for app in apps:
            self.assertEqual(urlparse(app['appStoreUrl']).hostname, 'apps.apple.com')
            self.assertTrue(urlparse(app['appStoreUrl']).path.endswith('id' + str(app['appStoreId'])))
            if 'websiteUrl' in app:
                self.assertEqual(urlparse(app['websiteUrl']).scheme, 'https')
                self.assertIn(app['websiteUrl'], HTML)
            self.assertIn(app['appStoreUrl'], HTML)
            if 'icon' in app:
                self.assertTrue((ROOT / app['icon']).is_file())
        # These apps keep the verified Cloudflare destinations and current hosting.
        self.assertEqual(len([a for a in apps if 'websiteUrl' in a and urlparse(a['websiteUrl']).hostname.endswith('.pages.dev')]), 5)

    def test_web_tool_inventory(self):
        tools = DATA['webTools']
        self.assertEqual(len(tools), 13)
        self.assertEqual(len({tool['id'] for tool in tools}), len(tools))
        for item in tools:
            self.assertIn(item['websiteUrl'], HTML)
            if item.get('icon'):
                self.assertTrue((ROOT / item['icon']).is_file())
        tool = tools[0]
        self.assertEqual(tool['name'], 'Screenshot Studio')
        self.assertEqual(tool['websiteUrl'], 'https://pond1982.github.io/screenshot-studio/')
        self.assertNotIn('appStoreId', tool)
        self.assertNotIn('appStoreUrl', tool)
        self.assertEqual(tool['group'], 'web')
        self.assertTrue((ROOT / tool['icon']).is_file())
        self.assertIn(tool['websiteUrl'], HTML)
        self.assertIn(f"{len(DATA['apps'])} App Store apps · {len(tools)} websites & tools", HTML)
        self.assertIn(f"{len(DATA['apps'])} App Store apps + {len(tools)} websites &amp; tools", HTML)

    def test_orbit_cd_entry_points(self):
        links = [a for tag, a in Elements(HTML).tags if tag == 'a' and
                 a.get('href') == 'https://pond1982.github.io/Pondd-Page/orbit-cd/']
        self.assertEqual(len(links), 2)
        self.assertTrue(any(a.get('class') == 'music-link' for a in links))
        self.assertTrue((ROOT / 'orbit-cd/index.html').is_file())

    def test_generated_section_is_current(self):
        spec = importlib.util.spec_from_file_location('builder', ROOT / 'scripts/build-app-directory.py')
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        generated = module.render(DATA)
        self.assertIn(generated, HTML)

    def test_apps_compatibility_address(self):
        redirect = (ROOT / "apps.html").read_text()
        self.assertIn('content="0; url=index.html#apps"', redirect)
        self.assertIn('href="index.html#apps"', redirect)
        self.assertIn('id="apps"', HTML)

    def test_ids_anchors_and_local_paths(self):
        elements = Elements(HTML).tags
        ids = [attrs['id'] for _, attrs in elements if 'id' in attrs]
        self.assertEqual(len(ids), len(set(ids)))
        for tag, attrs in elements:
            for key in ('href', 'src'):
                value = attrs.get(key, '')
                if not value or value == '#':
                    continue
                if value.startswith('#'):
                    self.assertIn(value[1:], ids)
                elif not urlparse(value).scheme and not value.startswith('//'):
                    self.assertTrue((ROOT / unquote(value.split('#')[0])).is_file(), value)

    def test_original_cv_is_unchanged_except_additions(self):
        restored = re.sub(r'  <!-- APP DIRECTORY START:.*?<!-- APP DIRECTORY END -->\n\n', '', HTML, flags=re.S)
        restored = restored.replace('<link rel="stylesheet" href="assets/app-directory.css">\n<script src="assets/app-directory.js" defer></script>\n', '')
        restored = restored.replace('      <a href="#apps">Apps</a>\n', '')
        restored = restored.replace('      <a class="app-shortcut" href="#apps">Explore my apps &amp; tools <span>22 App Store apps + 13 websites &amp; tools <span aria-hidden="true">↘</span></span></a>\n\n', '')
        restored = re.sub(r'      <a class="music-link".*?</a>\n', '', restored, flags=re.S)
        # Account for the existing About character and channel directory.
        restored = re.sub(r"\n<!-- Pondd's About-section Easter egg -->.*?pondd-character/init.js\"></script>\n", '', restored, flags=re.S)
        restored = re.sub(r'\n<!-- Pondd character start -->.*?<!-- Pondd character end -->\n', '', restored, flags=re.S)
        restored = re.sub(r'<!-- PONDD YOUTUBE CHANNELS START -->.*?<!-- PONDD YOUTUBE CHANNELS END -->\n', '', restored, flags=re.S)
        restored = restored.replace('\n\n\n</main>', '\n</main>')
        # SHA-256 of index.html from initial commit 8d4ab07. All original wording,
        # styles, markup, anchors and behavior must remain byte-for-byte intact.
        self.assertEqual(hashlib.sha256(restored.encode()).hexdigest(), '3e1321f08f89721b0d30a7f25cfe3f9a93fd6194f322109484719f2b9ef560ba')

if __name__ == '__main__':
    unittest.main()
