"""Check package metadata and any version tag without loading Hermes."""

import json
import os
from pathlib import Path

import yaml

root = Path(__file__).resolve().parents[1]
plugin = yaml.safe_load((root / 'plugin.yaml').read_text(encoding='utf-8'))
dashboard = json.loads((root / 'dashboard/manifest.json').read_text(encoding='utf-8'))
for field in ('name', 'version'):
    if not plugin.get(field) or plugin[field] != dashboard.get(field):
        raise SystemExit(f'Plugin and dashboard disagree on {field}')

version = plugin['version']
ref = os.environ.get('GITHUB_REF', '')
if ref.startswith('refs/tags/v') and ref != f'refs/tags/v{version}':
    raise SystemExit(f'Tag {ref} does not match v{version}')
print(f"{plugin['name']} v{version}: metadata OK")