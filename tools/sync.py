#!/usr/bin/env python3
"""Export the roster, check it for private data, then commit and push only if something changed.

  python3 -I tools/sync.py
"""
import fcntl, json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT.parent.parent / 'data' / 'wow-forever'
# The only player names that may ever be published, and only in a member's 'player' field.
PLAYER_NAMES = {'Jack', 'Luke', 'Justin', 'Matt', 'Chris', 'Lauren', 'Phil', 'Shadow', 'Austin', 'Gabi', 'Clea', 'Ray'}
PUBLISHED = ['tools/players.json', 'docs/data', 'docs/img', 'tools/icon-cache.json', 'tools/render-meta.json', 'tools/item-levels.json']


def git(*a, check=True):
    return subprocess.run(['/usr/bin/git', '-C', str(ROOT), *a], check=check, capture_output=True, text=True, timeout=120)


def privacy_check():
    """Refuse to publish anything from the private owner list except the approved first names in the 'player' field."""
    owners = json.loads((DATA / 'owners.json').read_text())
    roster = json.loads((ROOT / 'docs/data/roster.json').read_text())
    players = json.loads((ROOT / 'tools/players.json').read_text())
    if set(roster) != {'guild', 'realm', 'faction', 'ruleset', 'count', 'members', 'asOf', 'asOfText'}:
        raise SystemExit('privacy check: unexpected roster field')
    if any(set(m) - {'id', 'name', 'slug', 'player', 'level', 'race', 'cls', 'rank', 'img', 'profs', 'spec'} for m in roster['members']):
        raise SystemExit('privacy check: unexpected member field')
    if any(not re.fullmatch(r'[^\W_]+(-[^\W_]+)*', k) or v not in PLAYER_NAMES for k, v in players.items()):
        raise SystemExit('privacy check: players.json holds something other than an approved name')
    if any(m.pop('player', None) != players.get(m['slug']) for m in roster['members']):
        raise SystemExit('privacy check: a player name does not match players.json')

    # everything else that gets published, with the approved field taken out
    blob = json.dumps(roster, ensure_ascii=False) + '\n'.join(p.read_text() for p in (ROOT / 'docs/data/c').glob('*.json'))
    if re.search(r'\d{17,20}', blob):
        raise SystemExit('privacy check: something that looks like a Discord id')
    game = {w for m in roster['members'] for w in re.findall(r'\w+', m['name'].lower())}  # character names are public
    ordinary = {'unknown', 'guild', 'bank', 'discord', 'the', 'thunderclap', 'if', 'you', 'care', 'ai'}
    private = set()
    for v in owners.values():
        if not isinstance(v, dict):
            continue
        for key, val in v.items():
            if not isinstance(val, str):
                continue
            if key == 'discord':
                private.add(val.split(' ')[0].strip('.@').lower())
            elif key == 'owner':
                private |= {w.lower() for w in re.findall(r'\b[A-Z]\w+', val)}
            if ' ' in val and val.lower() != roster['guild'].lower():
                private.add(val.lower())
    for word in private - game - ordinary - {''}:
        if re.search(rf'(?<!\w){re.escape(word)}(?!\w)', blob.lower()):
            raise SystemExit('privacy check: something from the private owner list appears outside the player field')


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
