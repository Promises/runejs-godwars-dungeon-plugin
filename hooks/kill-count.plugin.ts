import type { areaEnterActionHandler } from '@engine/action/pipe/area-enter.action';
import type { areaLeaveActionHandler } from '@engine/action/pipe/area-leave.action';
import type { npcDeathActionHandler } from '@engine/action/pipe/npc-death.action';
import type { objectInteractionActionHandler } from '@engine/action/pipe/object-interaction.action';
import { findItem, findNpc, objectId } from '@engine/config/config-handler';
import type { Player } from '@engine/world/actor/player/player';
import { isPlayer } from '@engine/world/actor/util';
import { Position } from '@engine/world/position';

/**
 * Bandos kill count (MODS-PLAN.md section 6, the operator's 2007 rules): each Bandos follower a player kills adds one,
 * shown on the game view while they are in the dungeon; leaving the dungeon, or logging out, resets it. Graardor's
 * door takes 40 of it to go in, and lets anyone out. The stronghold's door is banged open with a hammer by a player
 * of 70 Strength.
 */
const DUNGEON = { x: 2816, y: 5248, w: 128, h: 128 };
const KILL_COUNT = 'gwd:bandos_kill_count';
const BOSS_DOOR = objectId('gwd:big_door_3')!;
const STRONGHOLD_DOOR = objectId('gwd:big_door_2')!;
const HAMMER = findItem('rs:hammer')!.gameId;
const ENTRY_COST = 40;
/** The walkable overlay with a line of text: Barrows' kill count, its six brothers' heads hidden. */
const OVERLAY = 24;
const OVERLAY_TEXT = 0;
const OVERLAY_HEADS = [1, 2, 3, 4, 5, 6];

const killCount = (player: Player): number => (player.metadata[KILL_COUNT] as number | undefined) ?? 0;

const showKillCount = (player: Player): void => {
    player.outgoingPackets.updateWidgetString(OVERLAY, OVERLAY_TEXT, `Bandos kill count: ${killCount(player)}`);
};

const enter: areaEnterActionHandler = ({ player }) => {
    player.interfaceState.openScreenOverlayWidget(OVERLAY);
    for (const head of OVERLAY_HEADS) {
        player.outgoingPackets.toggleWidgetVisibility(OVERLAY, head, true);
    }
    showKillCount(player);
};

const leave: areaLeaveActionHandler = ({ player }) => {
    player.metadata[KILL_COUNT] = 0;
    player.interfaceState.closeScreenOverlayWidget();
};

const followerDied: npcDeathActionHandler = ({ npc, killer }) => {
    if (!killer || !isPlayer(killer) || !findNpc(npc.key)?.metadata?.bandos_follower) {
        return;
    }
    killer.metadata[KILL_COUNT] = killCount(killer) + 1;
    showKillCount(killer);
};

/** Through a door that stands across an east-west way: to the tile on its other side. */
const through = (player: Player, door: { x: number; y: number; level: number }): Position =>
    new Position(player.position.x < door.x ? door.x + 1 : door.x - 1, door.y, door.level);

/** Graardor's room is east of his door. */
const bossDoor: objectInteractionActionHandler = ({ player, object }) => {
    const goingIn = player.position.x < object.x;
    if (goingIn && killCount(player) < ENTRY_COST) {
        player.sendMessage(`You need ${ENTRY_COST} Bandos kill count to go in. You have ${killCount(player)}.`);
        return;
    }
    if (goingIn) {
        player.metadata[KILL_COUNT] = killCount(player) - ENTRY_COST;
        showKillCount(player);
    }
    player.teleport(through(player, object));
};

/** The stronghold is west of its door; the main cavern, where the rope comes down, east. */
const strongholdDoor: objectInteractionActionHandler = ({ player, object }) => {
    const goingIn = player.position.x > object.x;
    if (goingIn && (!player.inventory.has(HAMMER) || player.skills.strength.level < 70)) {
        player.sendMessage('You need a hammer and 70 Strength to bang this door open.');
        return;
    }
    player.teleport(through(player, object));
};

export default {
    pluginId: 'gwd:kill_count',
    hooks: [
        { type: 'area_enter', areas: DUNGEON, handler: enter },
        { type: 'area_leave', areas: DUNGEON, handler: leave },
        { type: 'npc_death', handler: followerDied },
        { type: 'object_interaction', objectIds: BOSS_DOOR, options: 'open', walkTo: true, handler: bossDoor },
        { type: 'object_interaction', objectIds: STRONGHOLD_DOOR, options: 'bang', walkTo: true, handler: strongholdDoor },
    ],
};
