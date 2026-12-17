import type { itemOnObjectActionHandler } from '@engine/action/pipe/item-on-object.action';
import type { objectInteractionActionHandler } from '@engine/action/pipe/object-interaction.action';
import type { playerInitActionHandler } from '@engine/action/pipe/player-init.action';
import { findItem, objectId } from '@engine/config/config-handler';
import { animationIds } from '@engine/world/config/animation-ids';
import type { Player } from '@engine/world/actor/player/player';
import { Position } from '@engine/world/position';

/**
 * Into God Wars by Trollheim, as in OSRS: a rope is tied to the hole once, kept for the player, after which the hole
 * shows them Climb-down; climbing lands beside the rope on the dungeon's level 2, and the rope climbs back up.
 */
const HOLE = objectId('gwd:hole')!;
const ROPED_HOLE = objectId('gwd:hole_2')!;
const ROPE_UP = objectId('gwd:rope')!;
const ROPE = findItem('rs:rope')!.gameId;
/**
 * Where the hole stands on the 435's Trollheim (config/scenery-spawns/trollheim.json): at the foot of the mountain,
 * nine tiles west of OSRS's, where the 2006 map still has rock and not the 2007 path to it.
 */
const HOLE_AT = { x: 2908, y: 3740, level: 0 };
const LANDING = new Position(2882, 5311, 2);
const TROLLHEIM = new Position(2907, 3740, 0);
/** Kept in the save: the player tied a rope to the hole. */
const ROPED = 'gwd:trollheim_hole_roped';
const CLIMB_TICKS = 1;

/** The hole as this player sees it: with their rope, once they tied it. */
const showRope = (player: Player): void => {
    const hole = { objectId: HOLE, ...HOLE_AT, type: 10, orientation: 0 };
    void player.personalInstance.replaceGameObject(ROPED_HOLE, hole);
};

const tieRope = (player: Player): void => {
    if (!player.inventory.has(ROPE)) {
        player.sendMessage('You need a rope to climb down there.');
        return;
    }
    player.inventory.removeFirst(ROPE);
    player.savedMetadata[ROPED] = true;
    player.sendMessage('You tie the rope to a rock and let it down the hole.');
    showRope(player);
};

const climb = async (player: Player, to: Position): Promise<void> => {
    player.playAnimation(animationIds.climbLadder);
    await player.delayManager.applyDelay(CLIMB_TICKS);
    player.teleport(to);
};

const onHole: objectInteractionActionHandler = ({ player }) => tieRope(player);
const ropeOnHole: itemOnObjectActionHandler = ({ player }) => tieRope(player);
const climbDown: objectInteractionActionHandler = ({ player }) => climb(player, LANDING);
const climbUp: objectInteractionActionHandler = ({ player }) => climb(player, TROLLHEIM);
const remember: playerInitActionHandler = ({ player }) => {
    if (player.savedMetadata[ROPED]) {
        showRope(player);
    }
};

export default {
    pluginId: 'gwd:entrance',
    hooks: [
        { type: 'object_interaction', objectIds: HOLE, options: 'tie-rope', walkTo: true, handler: onHole },
        { type: 'item_on_object', objectIds: HOLE, itemIds: ROPE, walkTo: true, handler: ropeOnHole },
        { type: 'object_interaction', objectIds: ROPED_HOLE, options: 'climb-down', walkTo: true, handler: climbDown },
        { type: 'object_interaction', objectIds: ROPE_UP, options: 'climb', walkTo: true, handler: climbUp },
        { type: 'player_init', handler: remember },
    ],
};
