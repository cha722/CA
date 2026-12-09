"""Build the bundled catalog from free-exercise-db's public-domain JSON."""
import json, sys, re, unicodedata
from pathlib import Path
rows = json.loads(Path(sys.argv[1]).read_text())
seen, result = set(), []
for item in rows:
    name = item['name'].strip()
    key = re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFKD', name).lower())
    if key in seen or not key:
        continue
    seen.add(key)
    result.append(dict(id=item['id'],name=name,group=', '.join(item['primaryMuscles']),equipment=item['equipment'] or 'other',category=item['category']))
assert len(result) >= 541 and len({e['id'] for e in result}) == len(result)
Path('web/catalog.json').write_text(json.dumps(sorted(result,key=lambda r:r['name'].lower()),separators=(',',':')))
print(len(result), 'unique names and IDs')
