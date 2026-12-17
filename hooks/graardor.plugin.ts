import type { npcInitActionHandler } from '@engine/action/pipe/npc-init.action';
import { findNpc } from '@engine/config/config-handler';
import { activeWorld } from '@engine/world';
import type { Npc } from '@engine/world/actor/npc';
import type { SkillName } from '@engine/world/actor/skills';
import { Position } from '@engine/world/position';
import { isDying } from '@plugins/combat/core/combat-state';

/**
 * General Graardor's room (GWD-RESEARCH.md, from live captures and the wiki): his bodyguards that are dead when he
 * respawns come back with him, and while no player is in his room his health and stats are restored.
 */
const GRAARDOR = 'gwd:general_graardor';
const BODYGUARDS = new Set(['gwd:sergeant_strongstack', 'gwd:sergeant_steelwill', 'gwd:sergeant_grimspike']);
/** His room, as his smash's area: x 2864 to 2877, y 5351 to 5373, on his level. */
const ROOM = { x: 2864, y: 5351, width: 14, height: 23 };

const inRoom = (at: Position, level: number): boolean =>
    at.level === level && at.x >= ROOM.x && at.x < ROOM.x + ROOM.width && at.y >= ROOM.y && at.y < ROOM.y + ROOM.height;

const anyoneInRoom = (graardor: Npc): boolean => {
    const centre = new Position(ROOM.x + Math.floor(ROOM.width / 2), ROOM.y + Math.floor(ROOM.height / 2), graardor.position.level);
    return activeWorld
        .findNearbyPlayers(centre, Math.max(ROOM.width, ROOM.height) + 1, graardor.instance.instanceId)
        .some(player => inRoom(player.position, graardor.position.level));
};

/** His levels back to his config's, where any has changed. */
const restore = (graardor: Npc): void => {
    const skills = findNpc(GRAARDOR)?.skills ?? {};
    for (const [name, level] of Object.entries(skills)) {
        if (graardor.skills.getLevel(name as SkillName) !== level) {
            graardor.skills.setLevel(name as SkillName, level ?? 1);
        }
    }
};

/** Each tick he is in the world, with no one in his room, he is himself again. */
const watchRoom = async (graardor: Npc): Promise<void> => {
    while (graardor.exists) {
        try {
            await graardor.tickQueue.requestTicks({ ticks: 1 });
        } catch {
            return;
        }
        if (!isDying(graardor) && !anyoneInRoom(graardor)) {
            restore(graardor);
        }
    }
};

const graardorArrives: npcInitActionHandler = async ({ npc }) => {
    await activeWorld.respawnNow(waiting => BODYGUARDS.has(waiting.key) && waiting.instance.instanceId === npc.instance.instanceId);
    void watchRoom(npc);
};

export default {
    pluginId: 'gwd:graardor',
    hooks: [{ type: 'npc_init', npcs: GRAARDOR, handler: graardorArrives }],
};
