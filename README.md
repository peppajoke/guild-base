# Guild Base

An overhead view of the war camp of the WoW Forever guild Thunderclap If You Care. Every member on the guild roster stands in the camp; click anyone to see their gear, talents and professions.

Live: https://peppajoke.github.io/guild-base/

## Layout

- `src/`: the app (three.js). `npm install && npm run build` writes `docs/app.js` and `docs/style.css`.
- `docs/`: the published site, including `docs/data/` and trimmed copies of the official character renders.
- `tools/export.py`: turns local Blizzard API snapshots into `docs/data/`, copying only a fixed list of character fields.
- `tools/sync.py`: export, privacy check, then commit and push when something changed.

## Credits

Fan project, not affiliated with or endorsed by Blizzard Entertainment. World of Warcraft, character renders and game data are property of Blizzard Entertainment, Inc. Item and spell icons are loaded from Wowhead's CDN. three.js is MIT licensed. Metamorphous and Alegreya Sans are under the SIL Open Font License (`docs/fonts/OFL.txt`). The camp, spirit wolf, stand-in figures and guild mark are original.
