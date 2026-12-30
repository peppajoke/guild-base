# Guild Base

The stronghold of the WoW Forever guild Thunderclap If You Care, stacked by guild rank with the guild master on top. Every member with a public profile stands on their rank's level; click anyone to see their gear, talents and professions.

Live: https://peppajoke.github.io/guild-base/

## Layout

- `src/`: the app (three.js). `npm install && npm run build` writes `docs/app.js` and `docs/style.css`.
- `src/ranks.js`: rank names, crests, and `LEVEL`, which maps Blizzard's API rank numbers to them.
- `src/lair.js`: The Killer's place beside the stronghold.
- `src/badge.js`: the level medallion.
- `src/filter.js`: the profession, class, race, level and search filter shared by the base, the roster list and the page address (`?prof=Enchanting&class=Mage`).
- `src/layout.js`: turns live ranks into levels where nobody hides anybody from the fixed camera.
- `docs/`: the published site, including `docs/data/` and trimmed copies of the official character renders.
- `tools/export.py`: turns local Blizzard API snapshots into `docs/data/`, copying only a fixed list of character fields.
- `tools/players.json`: hand-kept, character slug to the player's first name. Characters without an entry show no player.
- `tools/sync.py`: export, privacy check, then commit and push when something changed.

## Credits

Fan project, not affiliated with or endorsed by Blizzard Entertainment. World of Warcraft, character renders and game data are property of Blizzard Entertainment, Inc. Item and spell icons are loaded from Wowhead's CDN. three.js is MIT licensed. Metamorphous and Alegreya Sans are under the SIL Open Font License (`docs/fonts/OFL.txt`). The camp, stand-in figures and guild mark are original.
