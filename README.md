# gwd: God Wars Dungeon, Bandos

Imported from OSRS build 26 (OpenRS2 cache 352) by `npm run mods:import -- --source <folder> --namespace gwd --select
mods/gwd/selection.json --write`; `--check` proves the folder is what a re-import writes. `imported.json` records the
source's SHA-256s and every key's source number. It needs the newer sequence format (`requires` in mod.json), so a
server on the 435 format leaves it out.

What is ours, not the import's:

- `config/npcs/bandos.json`, `config/items/bandos.json`: stats from the OSRS wiki's pages (the 2007 game), read
  2026-12-17, without their 2025 elemental weaknesses; Graardor's drop table at today's Old School rates (the
  operator's choice), its source in its metadata; items this game lacks left out of it.
- Animation and graphic ids: by their Jagex names, as RuneLite's game values give them (`GODWARS_BANDOS_ATTACK` 7018,
  `GODWARS_BANDOS_PROJ` 1202, `GODWARS_GOBLIN3_HANDAXE_PROJ` 1220, ...). The Bandos spiritual mage's graphics are not
  among the named ones, so it casts without them.
- `config/npc-spawns/bandos.json`: Graardor and his sergeants in his room, the followers in the stronghold, on tiles
  chosen from the map; the 2007 spawn list is not in the cache.
- `config/scenery-spawns/trollheim.json`: the hole, nine tiles west of OSRS's, where the 435's Trollheim is still rock.
- `hooks/`: the rope and the climb, the kill count (reset on leaving), Graardor's door at 40, the stronghold's hammer
  door.
- Graardor and his sergeants go for anyone in his room (an aggression radius of 15, ours); the whole dungeon is
  multi-way (`config/combat-areas`), as in OSRS.
- Respawns the wiki does not give: 25 ticks for followers, 150 for the sergeants (Graardor's).
