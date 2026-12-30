#!/usr/bin/env python3
"""Export the roster, check it for private data, then commit and push only if something changed.

  python3 -I tools/sync.py
"""
import fcntl, json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT.parent.parent / 'data' / 'wow-forever'
PUBLISHED = ['docs/data', 'docs/img', 'tools/icon-cache.json', 'tools/render-meta.json', 'tools/item-levels.json']


def git(*a, check=True):
    return subprocess.run(['/usr/bin/git', '-C', str(ROOT), *a], check=check, capture_output=True, text=True, timeout=120)


def privacy_check():
    """Refuse to publish account ids or handles from the private owner list, or any unexpected field."""
    owners = json.loads((DATA / 'owners.json').read_text())
    roster = json.loads((ROOT / 'docs/data/roster.json').read_text())
    if set(roster) != {'guild', 'realm', 'faction', 'ruleset', 'count', 'members', 'asOf', 'asOfText'}:
        raise SystemExit('privacy check: unexpected roster field')
    if any(set(m) - {'id', 'name', 'slug', 'level', 'race', 'cls', 'rank', 'img', 'profs', 'spec'} for m in roster['members']):
        raise SystemExit('privacy check: unexpected member field')
    names = {w.lower() for m in roster['members'] for w in m['name'].split()}
    blob = '\n'.join(p.read_text().lower() for p in (ROOT / 'docs/data').rglob('*.json'))
    if re.search(r'\d{17,20}', blob):
        raise SystemExit('privacy check: something that looks like a Discord id')
    for v in owners.values():
        d = (v.get('discord') or '') if isinstance(v, dict) else ''
        handle = d.split(' ')[0].strip('.@').lower()
        if handle and handle not in names | {'unknown'} and re.search(rf'(?<!\w){re.escape(handle)}(?!\w)', blob):
            raise SystemExit('privacy check: a private handle appears in the export')


def main():
    (ROOT / '.state').mkdir(exist_ok=True)
    with open(ROOT / '.state/lock', 'w') as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            print('another sync is running')
            return
        print(subprocess.run([sys.executable, '-I', str(ROOT / 'tools/export.py')], check=True, capture_output=True, text=True, timeout=900).stdout.strip())
        privacy_check()
        git('add', '-A', '--', *PUBLISHED)
        if git('diff', '--cached', '--quiet', '--', *PUBLISHED, check=False).returncode:
            git('commit', '-m', 'Update guild data', '--', *PUBLISHED)
        ahead = git('rev-list', '--count', 'origin/main..HEAD').stdout.strip()
        if ahead == '0':
            print('no changes to publish')
            return
        git('push', 'origin', 'HEAD:main')
        print('published', git('rev-parse', '--short', 'HEAD').stdout.strip())


main()
