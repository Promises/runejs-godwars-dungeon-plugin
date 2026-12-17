import type { areaEnterActionHandler } from '@engine/action/pipe/area-enter.action';
import type { areaLeaveActionHandler } from '@engine/action/pipe/area-leave.action';
import type { npcDeathActionHandler } from '@engine/action/pipe/npc-death.action';
import type { objectInteractionActionHandler } from '@engine/action/pipe/object-interaction.action';
import type { playerInitActionHandler } from '@engine/action/pipe/player-init.action';
import { findItem, findNpc, objectId } from '@engine/config/config-handler';
import type { Player } from '@engine/world/actor/player/player';
import { isPlayer } from '@engine/world/actor/util';
import { Position } from '@engine/world/position';

/**
 * Bandos kill count (the operator's rules; the game's from live captures and the wiki, see the README): each Bandos
 * follower a player kills adds one, and Graardor and his bodyguards too, up to 4,000, shown on the game view while
 * they are in the dungeon. Leaving the dungeon resets it; logging out inside keeps it. Graardor's door takes 40 of it
 * to go in, and lets anyone out; each of his deaths adds to the killer's own General Graardor kill count. The
 * stronghold's door is banged open with a hammer by a player of 70 Strength.
 */
const DUNGEON = { x: 2816, y: 5248, w: 128, h: 128 };
const KILL_COUNT = 'gwd:bandos_kill_count';
const GRAARDOR = 'gwd:general_graardor';
const GRAARDOR_KILLS = 'gwd:general_graardor_kills';
/** Graardor and his bodyguards count as followers do. */
const BOSSES = new Set([GRAARDOR, 'gwd:sergeant_strongstack', 'gwd:sergeant_steelwill', 'gwd:sergeant_grimspike']);
const MAX_KILL_COUNT = 4000;
const BOSS_DOOR = objectId('gwd:big_door_3')!;
const STRONGHOLD_DOOR = objectId('gwd:big_door_2')!;
const HAMMER = findItem('rs:hammer')!.gameId;
/** The gong the stronghold's door is banged on: sound 71, the same in the 435 cache as in OSRS. */
const GONG_SOUND = 71;
const ENTRY_COST = 40;
/** The walkable overlay with a line of text: Barrows' kill count, its six brothers' heads hidden. */
const OVERLAY = 24;
const OVERLAY_TEXT = 0;
const OVERLAY_HEADS = [1, 2, 3, 4, 5, 6];

// Saved with the player: a logout inside the dungeon keeps it
const killCount = (player: Player): number => (player.savedMetadata[KILL_COUNT] as number | undefined) ?? 0;

const setKillCount = (player: Player, count: number): void => {
    if (count > 0) {
        player.savedMetadata[KILL_COUNT] = Math.min(count, MAX_KILL_COUNT);
    } else {
        delete player.savedMetadata[KILL_COUNT];
    }
};

const inDungeon = (at: Position): boolean =>
    at.x >= DUNGEON.x && at.x < DUNGEON.x + DUNGEON.w && at.y >= DUNGEON.y && at.y < DUNGEON.y + DUNGEON.h;

const showKillCount = (player: Player): void => {
    player.outgoingPackets.updateWidgetString(OVERLAY, OVERLAY_TEXT, `Bandos kill count: ${killCount(player)}`);
};

const showOverlay = (player: Player): void => {
    player.interfaceState.openScreenOverlayWidget(OVERLAY);
    for (const head of OVERLAY_HEADS) {
        player.outgoingPackets.toggleWidgetVisibility(OVERLAY, head, true);
    }
    showKillCount(player);
};

const enter: areaEnterActionHandler = ({ player }) => showOverlay(player);

/** Logging in is not a step into the dungeon: one who logged out inside gets their count back on screen. */
const loggedIn: playerInitActionHandler = ({ player }) => {
    if (inDungeon(player.position)) {
        showOverlay(player);
    }
};

const leave: areaLeaveActionHandler = ({ player }) => {
    setKillCount(player, 0);
    player.interfaceState.closeScreenOverlayWidget();
};

const followerDied: npcDeathActionHandler = ({ npc, killer }) => {
    if (!killer || !isPlayer(killer) || !(BOSSES.has(npc.key) || findNpc(npc.key)?.metadata?.bandos_follower)) {
        return;
    }
    setKillCount(killer, killCount(killer) + 1);
    showKillCount(killer);
    if (npc.key === GRAARDOR) {
        const kills = ((killer.savedMetadata[GRAARDOR_KILLS] as number | undefined) ?? 0) + 1;
        killer.savedMetadata[GRAARDOR_KILLS] = kills;
        killer.sendMessage(`Your General Graardor kill count is: ${kills}.`);
    }
};

type Door = { x: number; y: number; level: number; type: number; orientation: number };

/**
 * Whether a wall door (type 0) stands on its tile's west edge (orientation 0): then its own tile, where a player who
 * walks up to it stands, is on its east side. A door of type 10 fills its tile, and no one stands on it.
 */
const onWestEdge = (door: Door): boolean => door.type === 0 && door.orientation === 0;

/** Whether the player is on a door's east side, which ever kind of door it is. */
const eastOf = (player: Player, door: Door): boolean => (onWestEdge(door) ? player.position.x >= door.x : player.position.x > door.x);

/** Through a door across an east-west way: to the first tile on its other side. */
const through = (player: Player, door: Door): Position =>
    new Position(eastOf(player, door) ? door.x - 1 : onWestEdge(door) ? door.x : door.x + 1, door.y, door.level);

/** Graardor's room is east of his door. */
const bossDoor: objectInteractionActionHandler = ({ player, object }) => {
    const goingIn = !eastOf(player, object);
    if (goingIn && killCount(player) < ENTRY_COST) {
        player.sendMessage(
            `This door is locked by the power of Bandos! You will need to collect the essence of at least ${ENTRY_COST} of his followers before the door will open.`,
        );
        return;
    }
    if (goingIn) {
        setKillCount(player, killCount(player) - ENTRY_COST);
        showKillCount(player);
        player.sendMessage(`The door devours the life-force of ${ENTRY_COST} followers of Bandos that you have slain.`);
    }
    player.teleport(through(player, object));
};

/** The stronghold is west of its door; the main cavern, where the rope comes down, east. */
const strongholdDoor: objectInteractionActionHandler = ({ player, object }) => {
    const goingIn = eastOf(player, object);
    if (goingIn && (!player.inventory.has(HAMMER) || player.skills.strength.level < 70)) {
        player.sendMessage('You need a hammer and 70 Strength to bang this door open.');
        return;
    }
    // Live, the gong rings three ticks after the hammer's swing (7214, later than the build we import): the ring and
    // the step, at once
    if (goingIn) {
        player.playSound(GONG_SOUND, 1, 0);
    }
    player.teleport(through(player, object));
};

export default {
    pluginId: 'gwd:kill_count',
    hooks: [
        { type: 'area_enter', areas: DUNGEON, handler: enter },
        { type: 'player_init', handler: loggedIn },
        { type: 'area_leave', areas: DUNGEON, handler: leave },
        { type: 'npc_death', handler: followerDied },
        { type: 'object_interaction', objectIds: BOSS_DOOR, options: 'open', walkTo: true, handler: bossDoor },
        { type: 'object_interaction', objectIds: STRONGHOLD_DOOR, options: 'bang', walkTo: true, handler: strongholdDoor },
    ],
};
