#!/usr/bin/env python3
"""Export the public guild roster into docs/ (character data only).

Reads the local Blizzard API snapshots, copies a fixed whitelist of fields, and
writes docs/data/*.json plus trimmed WebP copies of the official renders.
Files are only rewritten when their content changes.

  python3 -I tools/export.py [--data DIR]
"""
import hashlib, json, os, re, subprocess, sys, time, unicodedata, urllib.request
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent.parent
DATA = Path(sys.argv[sys.argv.index('--data') + 1]) if '--data' in sys.argv else ROOT.parent.parent / 'data' / 'wow-forever'
SNAP = DATA / 'thunderclap'
DOCS = ROOT / 'docs'
STATE = ROOT / '.state'
FFMPEG, CWEBP = '/opt/homebrew/bin/ffmpeg', '/opt/homebrew/bin/cwebp'
UA = {'User-Agent': 'Mozilla/5.0'}
RENDER_HOST = 'https://render.worldofwarcraft.com/'
NOW = time.time()
warnings = []

RACES = {2: 'Orc', 5: 'Undead', 6: 'Tauren', 8: 'Troll', 96: 'Windshaper Skyborne'}
CLASSES = {1: 'Warrior', 2: 'Paladin', 3: 'Hunter', 4: 'Rogue', 5: 'Priest', 7: 'Shaman', 8: 'Mage', 9: 'Warlock', 11: 'Druid'}


def load(p, default=None):
    try:
        return json.loads(Path(p).read_text())
    except FileNotFoundError:
        return default


def write_if_changed(p, obj):
    text = json.dumps(obj, ensure_ascii=False, separators=(',', ':'), sort_keys=True)
    if p.exists() and p.read_text() == text:
        return False
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text)
    return True


def clean(s):
    """Strip the game client's inline markup from display strings."""
    if not isinstance(s, str):
        return None
    s = re.sub(r'(\d+)(\s*)\|4([^:;]*):([^;]*);', lambda m: m[1] + m[2] + (m[3] if m[1] == '1' else m[4]), s)  # |4Charge:Charges;
    s = re.sub(r'\|A:.*?\|a|\|T.*?\|t|\|c[0-9a-fA-F]{8}|\|r|\|n', ' ', s)
    return re.sub(r'[ \t]+', ' ', s).strip() or None


def ascii_id(slug):
    s = unicodedata.normalize('NFKD', slug).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9-]', '', s.lower())


def compact(d):
    return {k: v for k, v in d.items() if v not in (None, [], {}, '')}


# ---------- icons ----------
ICONS_P = ROOT / 'tools' / 'icon-cache.json'
icons = load(ICONS_P, {})


def icon(kind, id_):
    key = f'{kind}/{int(id_)}'
    if key not in icons:
        try:
            req = urllib.request.Request(f'https://nether.wowhead.com/forever/tooltip/{key}', headers=UA)
            name = json.load(urllib.request.urlopen(req, timeout=15)).get('icon')
            if name and re.fullmatch(r'[A-Za-z0-9_\-. ]+', name):
                icons[key] = name.lower()
            time.sleep(0.05)
        except Exception as e:
            warnings.append(f'icon {key}: {type(e).__name__}')
            return None
    return icons.get(key)


# ---------- renders ----------
RSTATE_P = STATE / 'renders.json'
rstate = load(RSTATE_P, {})
META_P = ROOT / 'tools' / 'render-meta.json'
rmeta = load(META_P, {})


def bbox(png):
    raw = subprocess.run([FFMPEG, '-v', 'error', '-i', str(png), '-vf', 'alphaextract,format=gray', '-f', 'rawvideo', '-'],
                         capture_output=True, check=True).stdout
    probe = png.read_bytes()[16:24]
    w, h = int.from_bytes(probe[:4], 'big'), int.from_bytes(probe[4:], 'big')
    if len(raw) != w * h:
        raise ValueError('unexpected frame size')
    raw = raw.translate(bytes(0 if i < 40 else 1 for i in range(256)))
    x0, x1, y0, y1 = w, 0, None, 0
    for y in range(h):
        row = raw[y * w:(y + 1) * w]
        a = row.find(1)
        if a < 0:
            continue
        y0 = y if y0 is None else y0
        y1, x0, x1 = y, min(x0, a), max(x1, row.rfind(1))
    if y0 is None:
        raise ValueError('empty render')
    pad = 6
    x0, y0, x1, y1 = max(0, x0 - pad), max(0, y0 - pad), min(w - 1, x1 + pad), min(h - 1, y1 + pad)
    return w, h, x0, y0, x1 - x0 + 1, y1 - y0 + 1


def render(cid, media):
    """Return {src,w,h,ax,s} for a member, or None when Blizzard has no render."""
    out = DOCS / 'img' / 'c' / f'{cid}.webp'
    urls = {a.get('key'): a.get('value') for a in (media or {}).get('assets', [])}
    url = urls.get('main-raw') or urls.get('main-sd-raw')
    keep = rmeta.get(cid) if out.exists() else None
    if not url or not url.startswith(RENDER_HOST):
        return None
    try:
        head = urllib.request.urlopen(urllib.request.Request(url, method='HEAD', headers=UA), timeout=20)
        tag = head.headers.get('ETag', '')
        if keep and rstate.get(cid) == tag:
            return keep
        data = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40).read()
        if not data.startswith(b'\x89PNG'):
            raise ValueError('not a PNG')
        STATE.mkdir(exist_ok=True)
        out.parent.mkdir(parents=True, exist_ok=True)
        tmp = STATE / 'render.png'
        tmp.write_bytes(data)
        w, h, x, y, cw, ch = bbox(tmp)
        subprocess.run([CWEBP, '-quiet', '-q', '84', '-alpha_q', '90', '-m', '6', '-crop', str(x), str(y), str(cw), str(ch),
                        str(tmp), '-o', str(out)], check=True)
        rstate[cid] = tag
        v = hashlib.sha1(out.read_bytes()).hexdigest()[:10]
        # ax: where the character's centre line falls in the crop. k: size relative to the source frame.
        rmeta[cid] = {'src': f'img/c/{cid}.webp?v={v}', 'w': cw, 'h': ch, 'ax': round((w / 2 - x) / cw, 4), 'k': round(ch / h, 4)}
        return rmeta[cid]
    except Exception as e:
        warnings.append(f'render {cid}: {type(e).__name__} {e}')
        return keep


# ---------- field whitelists ----------
def item_out(i, levels):
    iid = i['item']['id']
    w = i.get('weapon') or {}
    st = i.get('set') or {}
    level = (i.get('level') or {}).get('value') or (None if i.get('bonus_list') else levels.get(str(iid)))
    sub = None if i.get('is_subclass_hidden') else (i.get('item_subclass') or {}).get('name')
    return compact({
        'id': iid,
        'name': clean(i.get('name')),
        'slot': i['slot']['type'],
        'q': (i.get('quality') or {}).get('type'),
        'icon': icon('item', iid),
        'ilvl': level,
        'type': (i.get('inventory_type') or {}).get('name'),
        'sub': sub if sub != 'Miscellaneous' else None,
        'bind': (i.get('binding') or {}).get('name'),
        'unique': clean(i.get('unique_equipped')),
        'armor': clean(((i.get('armor') or {}).get('display') or {}).get('display_string')),
        'block': clean(((i.get('shield_block') or {}).get('display') or {}).get('display_string')),
        'dmg': clean((w.get('damage') or {}).get('display_string')),
        'speed': clean((w.get('attack_speed') or {}).get('display_string')),
        'dps': clean((w.get('dps') or {}).get('display_string')),
        'stats': [s for s in (clean((x.get('display') or {}).get('display_string')) for x in i.get('stats', [])) if s],
        'ench': [s for s in (clean(x.get('display_string')) for x in i.get('enchantments', [])) if s],
        'spells': [s for s in (clean(x.get('description')) for x in i.get('spells', [])) if s],
        'desc': clean(i.get('description')),
        'req': clean(((i.get('requirements') or {}).get('level') or {}).get('display_string')),
        'dur': clean((i.get('durability') or {}).get('display_string')),
        'mog': clean(((i.get('transmog') or {}).get('item') or {}).get('name')),
        'set': compact({
            'name': clean(st.get('display_string')),
            'items': [[clean(x['item'].get('name')), 1 if x.get('is_equipped') else 0] for x in st.get('items', [])],
            'fx': [clean(x.get('display_string')) for x in st.get('effects', [])],
        }),
    })


LAYOUT = load(ROOT / 'tools' / 'talent-layout.json', {})


def talents_out(spec, cls):
    """All of the class's trees with the member's ranks filled in, or None if nothing was returned."""
    if not spec:
        return None
    groups = spec.get('specialization_groups', [])
    group = next((g for g in groups if g.get('is_active')), None)
    if group is None:
        return None
    got = {}
    for s in group.get('specializations', []):
        name = s.get('specialization_name') or s['specialization']['name']
        got[name] = {'pts': s.get('spent_points'), 'tal': {t['talent']['id']: t for t in s.get('talents', [])}}
    trees = []
    # Blizzard numbers columns across all three trees (1-4, 7-10, 14-17); bring each back to 1-4.
    for tree, shift in zip(LAYOUT.get(cls, []), (0, 6, 13)):
        mine = got.pop(tree['spec'], None) or got.pop(tree['name'], None) or {'pts': 0, 'tal': {}}
        nodes, used = [], set()
        for n in tree['nodes']:
            hit = next((mine['tal'][t] for t in n['t'] if t in mine['tal']), None)
            if hit:
                used.add(hit['talent']['id'])
            tip = (hit or {}).get('spell_tooltip') or {}
            nodes.append(compact({'n': clean(n['n']), 'i': icon('spell', n['s']) if n.get('s') else None, 'r': n['r'], 'c': n['c'] - shift,
                                  'm': n['m'], 'v': (hit or {}).get('talent_rank'), 'd': clean(tip.get('description'))}))
        extra = [compact({'n': clean(t['talent']['name']), 'v': t.get('talent_rank'), 'd': clean((t.get('spell_tooltip') or {}).get('description'))})
                 for k, t in mine['tal'].items() if k not in used]
        trees.append(compact({'name': tree['name'], 'pts': mine['pts'] or 0, 'nodes': nodes, 'extra': extra}))
    for name, mine in got.items():
        trees.append({'name': name, 'pts': mine['pts'] or 0,
                      'extra': [compact({'n': clean(t['talent']['name']), 'v': t.get('talent_rank')}) for t in mine['tal'].values()]})
    return trees


def profs_out(prof, with_recipes):
    if prof is None:
        return None
    out = []
    for kind, key in ((1, 'primaries'), (0, 'secondaries')):
        for p in prof.get(key, []):
            tiers = p.get('tiers') or [p]
            row = {'n': p['profession']['name'], 'p': kind,
                   's': sum(t.get('skill_points') or 0 for t in tiers), 'm': sum(t.get('max_skill_points') or 0 for t in tiers)}
            if with_recipes:
                row['rec'] = sorted({clean(r.get('name')) for t in tiers for r in t.get('known_recipes', []) if r.get('name')})
            out.append(row)
    return out


def item_levels(ids):
    """Base item levels from the game-data item dump (Blizzard API), cached because the dump is large."""
    p = ROOT / 'tools' / 'item-levels.json'
    cache = load(p, {})
    if ids - cache.keys():
        dump = load(DATA / 'items.json', {})
        for i in ids - cache.keys():
            cache[i] = (dump.get(i) or {}).get('level')
        write_if_changed(p, cache)
    return cache


GONE_AFTER = 3  # refreshes in a row


def visible_members(members, by_slug, stamp):
    """Leave out characters Blizzard shows nothing for (profile 404), such as bank alts.

    A character appears as soon as a profile has been fetched once. After that it only disappears when the profile
    has been 404 in GONE_AFTER separate refreshes in a row; any other error never counts against it.
    """
    path = STATE / 'missing.json'
    seen, out = load(path, {}), []
    known = [m for m in members if (SNAP / f"{m['character']['slug']}__profile.json").exists()]
    code = {m['character']['slug']: by_slug.get(m['character']['slug'], {}).get('status', {}).get('profile') for m in members}
    # Many known characters turning 404 at once is an outage, not a purge.
    outage = sum(code[m['character']['slug']] == 404 for m in known) > max(3, len(known) // 5)
    for m in members:
        slug = m['character']['slug']
        n, last = seen.get(slug, [0, 0])
        if code[slug] == 200:
            seen.pop(slug, None)
            n = 0
        elif code[slug] == 404 and not outage and stamp != last:
            n += 1
            seen[slug] = [n, stamp]
        if m in known and n < GONE_AFTER:
            out.append(m)
    current = {m['character']['slug'] for m in members}
    STATE.mkdir(exist_ok=True)
    write_if_changed(path, {k: v for k, v in seen.items() if k in current})
    return out


def main():
    status = load(SNAP / '_status.json')
    roster = load(SNAP / 'guild-roster.json')
    guild = load(SNAP / 'guild.json')
    if not (status and roster and roster.get('members')):
        raise SystemExit('no roster snapshot, nothing exported')
    if status['guild'].get('guild-roster') != 200:
        raise SystemExit('last roster fetch failed, keeping the published data')
    by_slug = {m['slug']: m for m in status['members']}
    everyone, roster['members'] = roster['members'], visible_members(roster['members'], by_slug, int((SNAP / '_status.json').stat().st_mtime))
    if not roster['members']:
        raise SystemExit('nobody has a visible profile, keeping the published data')
    raw = {}
    for m in roster['members']:
        slug = m['character']['slug']
        # Files outlive a failed fetch, so an API error falls back to the last good copy. A 404 on one part means it has no such data.
        ok = by_slug.get(slug, {}).get('status', {})
        raw[slug] = {k: (load(SNAP / f'{slug}__{k}.json') if ok.get(k) != 404 or k == 'profile' else None)
                     for k in ('profile', 'equipment', 'professions', 'specializations', 'character-media')}
    ids = {str(i['item']['id']) for r in raw.values() for i in (r['equipment'] or {}).get('equipped_items', [])}
    levels = item_levels(ids)

    players = load(ROOT / 'tools' / 'players.json', {})  # hand-kept: character slug -> first name to show. The only source of player names.
    changed, people, seen = [], [], set()
    for m in roster['members']:
        ch, slug = m['character'], m['character']['slug']
        r, cid = raw[slug], ascii_id(slug)
        if not cid or cid in seen:
            cid = f'{cid}-{ch["id"]}'
        seen.add(cid)
        prof = r['profile'] or {}
        cls = (prof.get('character_class') or {}).get('name') or CLASSES.get(ch['playable_class']['id'], 'Unknown class')
        race = (prof.get('race') or {}).get('name') or RACES.get(ch['playable_race']['id'], 'Unknown race')
        skills = profs_out(r['professions'], False)
        trees = talents_out(r['specializations'], cls)
        people.append(compact({
            'id': cid,
            'name': ' '.join(x for x in (ch['name'], ch.get('surname')) if x),
            'slug': slug,
            'player': players.get(slug),
            'level': prof.get('level') or ch.get('level'),
            'race': race, 'cls': cls, 'rank': m.get('rank'),
            'img': render(cid, r['character-media']),
            'profs': [[p['n'], p['s'], p['m'], p['p']] for p in skills or []],
            'spec': max(trees, key=lambda t: t['pts'])['name'] if trees and any(t['pts'] for t in trees) else None,
        }))
        gear = r['equipment']
        detail = {
            'gear': None if gear is None else [item_out(i, levels) for i in gear.get('equipped_items', [])],
            'talents': trees,
            'profs': profs_out(r['professions'], True),
        }
        if write_if_changed(DOCS / 'data' / 'c' / f'{cid}.json', detail):
            changed.append(cid)

    keep = {p['id'] for p in people}
    for folder, ext in (('data/c', 'json'), ('img/c', 'webp')):
        for f in (DOCS / folder).glob(f'*.{ext}'):
            if f.stem not in keep:
                f.unlink()
                changed.append(f'-{f.stem}')
    for gone in set(rmeta) - keep:
        rmeta.pop(gone)
        rstate.pop(gone, None)

    people.sort(key=lambda p: (p['rank'], -p['level'], p['name']))
    body = {'guild': guild['name'], 'realm': 'WoW Forever', 'faction': guild['faction']['name'],
            'ruleset': guild['ruleset']['name'], 'count': len(people), 'members': people}
    rp = DOCS / 'data' / 'roster.json'
    old = load(rp, {})
    if changed or {k: v for k, v in old.items() if k not in ('asOf', 'asOfText')} != body:
        t = datetime.fromtimestamp((SNAP / '_status.json').stat().st_mtime, ZoneInfo('America/New_York'))
        body['asOf'] = int(t.timestamp())
        body['asOfText'] = t.strftime('%b %-d, %Y, %-I:%M %p ET')
        write_if_changed(rp, body)
        changed.append('roster')
    write_if_changed(ICONS_P, icons)
    write_if_changed(META_P, rmeta)
    STATE.mkdir(exist_ok=True)
    write_if_changed(RSTATE_P, rstate)
    print(json.dumps({'members': len(people), 'hidden': len(everyone) - len(people), 'noRender': [p['id'] for p in people if 'img' not in p],
                      'changed': changed, 'warnings': warnings}, ensure_ascii=False))


main()
