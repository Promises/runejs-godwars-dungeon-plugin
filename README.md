# gwd: God Wars Dungeon, Bandos

Imported from OSRS build 26 (OpenRS2 cache 352) by `npm run mods:import -- --source <folder> --namespace gwd --select
mods/gwd/selection.json --write`; `--check` proves the folder is what a re-import writes. `imported.json` records the
source's SHA-256s and every key's source number. It needs the newer sequence format (`requires` in mod.json), so a
server on the 435 format leaves it out.

How the fights go comes from live OSRS packet captures in rsprox.net's database (submissions 3282 and 3279 from
Grid Master, 1463 from an ordinary world; decoded 2026-12-17), with the OSRS wiki and other open-source servers where
no capture shows it. The config and hooks follow them, except as noted below.

How soon they fall, by the last blow and not by who they are (all but one of these deaths are from special worlds):

- Graardor: a tick after a plain sword's blow, 12 of 15; the other three had a second hit in the killing tick, behind the blow. With OSRS's
  Voidwaker special he falls in the blow's own tick, 61 of 61. His sergeants: a tick after, 33 of 37. So the server's common rule holds
  for him, and he has no `falls_after`.
- Of the other three generals the recordings do not tell, should they be built: Zilyana's 68 and K'ril's 62 falls in the blow's own tick
  are the Voidwaker's special, and all 80 of Kree'arra's a bow's in a League. By a plain sword there are three: Zilyana a tick after,
  K'ril twice at once.

What is ours, not the import's:

- `config/npcs/bandos.json`, `config/items/bandos.json`: stats from the OSRS wiki's pages (the 2007 game), read
  2026-12-17, without their 2025 elemental weaknesses; Graardor's drop table at today's Old School rates (the
  operator's choice), its source in its metadata; items this game lacks left out of it.
- Every NPC is matched by id, never by name: each config's `metadata.osrs` gives today's OSRS id and Jagex name
  (from RuneLite's game values; build 26's 6458-6461 are 2215-2218, its 6462-6478 are 2233-2249, checked kind by
  kind), which is how a capture or a wiki page finds it. Same-named NPCs (four orks, five goblins, two cyclopes) keep
  their own models, animations and stats; nothing is shared between them by name.
- Animation and graphic ids: the ones the captures show (Steelwill attacks with 7071, Grimspike with 7073, the
  goblins with 6185, orks and spirituals die with 7031, the banner goblin with 7042, the hobgoblin attacks with 164),
  keyed by their Jagex names as RuneLite's game values give them. The spiritual mage casts the game's Earth Wave.
  The banner goblin (2247) was never seen attacking: its attack (6185, the other goblins') is ours.
- Graardor's smash (captures): only with his target in melee range; a rock for every player in his room
  (x 2864-2877, y 5351-5373); 15 to 35 on a hit; his ice (1203) on himself; on the player the wind wave's impact
  (160) on a hit, the splash (85) on a miss; the hit two ticks after the throw. Steelwill's impact (1218) is never
  sent live, so it is not imported.
- `config/npc-spawns/bandos.json`: Graardor and his sergeants in his room, the followers in the stronghold, on tiles
  chosen from the map; the 2007 spawn list is not in the cache.
- `config/scenery-spawns/trollheim.json`: the hole, nine tiles west of OSRS's, where the 435's Trollheim is still rock.
- `hooks/`: the rope and the climb; the kill count (Graardor and his bodyguards count too; up to 4,000; reset on
  leaving the dungeon, the operator's rule, kept through a logout inside it, as the wiki says); Graardor's door at 40
  with the captured texts; his own kill count per player ("Your General Graardor kill count is: N."); his bodyguards
  dead when he respawns back with him; his health and stats restored while his room is empty; the stronghold's
  hammer door. The gong animation the live door plays (7214) is not in the build we import, so the door lets the
  player through at once.
- Graardor and his sergeants go for anyone in his room (an aggression radius of 15, ours); the whole dungeon is
  multi-way (`config/combat-areas`), as in OSRS.
- Respawns are written as an empty world's, as all of the server's: with 2,000 players on it halves them, and that is Old
  School's pace. So twice the captures': followers 50 and goblins 120 (gone for 24 and 59 ticks in the ordinary world's), orks and
  spirituals 50 (gone for 24, 19 of 21 times; it was 30 before, inferred), Graardor 300 (twice the wiki's); sergeants 300 on their own
  (ours), or with Graardor.

Projectiles: every shooter launches from its centre (`projectile_origin`), and each projectile flies with the
profile the captures show (heights, start cycle, end cycle per tile, slope, start distance; Graardor's slope drawn
from 8 to 23 per rock, as live), its launch graphic at the captured height and delay. The hit lands in the flight's
whole ticks, so Graardor's rock hurts two ticks after the throw at an adjacent target, as captured (62 rocks, ending at
cycle 70); for farther ones floor(end / 30) is inference, no capture measured it. The end cycle is counted from
Graardor's edge nearest the target (65 and 5 a tile), as the server counts it for every big monster.

Sounds, as captured. OSRS's old sound ids are the 435's: the captured sounds the 435 cache holds byte for byte play
by id (the goblins' attack 469 for Strongstack, the hobgoblin and the goblins; the sergeants' death 471; the ogre's
448; the orks' 648; the miss 227 for Graardor's rock and Steelwill; Earth Wave's 134, 135 and 227 for the spiritual
mage; the gong 71 at the stronghold's door). GWD's own came after the 435 and come with the mod (`cache/sounds`,
OSRS 26's bytes, keyed by their Jagex names, `selection.json`'s `sounds`): Graardor's punch with his melee
(`godwars_bandos_avatar_attack`, 3871, none with his smash, as captured) and his death (`godwars_bandos_avatar_death`,
3838); Steelwill's cast and impact (`godwars_bandos_magic_cast`, 3868, and `godwars_bandos_magic_impact`, 3873, on a
hit); Grimspike's and the spiritual ranger's axe (`godwars_axe_throw`, 3841). Graardor's sequences keep their frame
sounds (his footsteps 3834, punch 3843, smash 3889, fall 3859), which a client with the newer sequence format may
play. The captures send the sergeants' cast and axe as area sounds on their tile; ours go to the player they strike.
