import { BODY_WIDTH, BODY_HEIGHT, DUCK_HEIGHT, GRAVITY, jumpHeight } from './platform-physics.js';
import { RUNNER_ZOOM } from './runner-physics.js';
import ducks from './duck-cycles.json' with { type: 'json' };
export const ROUTE_METRICS = {
    standingHeight: BODY_HEIGHT * RUNNER_ZOOM, duckHeight: DUCK_HEIGHT * RUNNER_ZOOM,
    duckArtHeight: Math.max(...Object.values(ducks).map(c => c.maxDrawHeight)),
    ceilingBuffer: 12, jumpTopBuffer: 4, jumpTimingBuffer: .09, landingRecovery: .32, reactionTime: 1.25
};
/** The underside clears both the low hitbox and every canonical duck pose,
 * yet remains below standing height so walking through is impossible. */
export function overheadClearance() {
    const m = ROUTE_METRICS;
    return Math.ceil(Math.max(m.standingHeight - 4, Math.max(m.duckHeight, m.duckArtHeight) + m.ceilingBuffer));
}
/** Shared encounter geometry, in screen pixels, derived from the real physics.
 * Use the slowest normal pace so later acceleration cannot make a box too wide. */
export function jumpEnvelope(speed) {
    const worldSpeed = Math.max(1, speed / RUNNER_ZOOM), height = jumpHeight(worldSpeed);
    return { height: height * RUNNER_ZOOM, flight: 2 * Math.sqrt(2 * GRAVITY * height) / GRAVITY };
}
export function encounterGap(speed, random = Math.random) {
    // Full jump, landing recovery, and a new reaction window AFTER the last item.
    return Math.max(300, speed * (jumpEnvelope(speed).flight * Math.sqrt(1.35) + ROUTE_METRICS.landingRecovery + ROUTE_METRICS.reactionTime) + BODY_WIDTH * RUNNER_ZOOM) + random() * speed * .25;
}
/** A shorter learning-run recovery gap; each encounter still has a full jump,
 * landing time and a fresh 0.9-second reaction window. */
export function learningEncounterGap(speed, random = Math.random) {
    return Math.max(260, speed * (jumpEnvelope(speed).flight * Math.sqrt(1.35) + .24 + .9) + BODY_WIDTH * RUNNER_ZOOM) + random() * speed * .12;
}
export function coinGroup(speed, random = Math.random) {
    // Sample the same jump at quarter-flight intervals. Keep low-speed coins
    // visually separate; the player/coin widths provide collection tolerance.
    const envelope = jumpEnvelope(speed);
    return { count: 3, step: Math.max(46, speed * envelope.flight * .25),
        height: envelope.height * .65 + 12 + random() * 4, rise: envelope.height * .3 };
}
/** One raised want per jump; early learning encounters never form a cluster. */
export function wantGroup(speed, random = Math.random) {
    const group = coinGroup(speed, random);
    return { ...group, count: 1, height: group.height + group.rise + 32, rise: 0 };
}
export function obstacleGeometry(speed, desiredWidth, desiredHeight) {
    const envelope = jumpEnvelope(speed), h = Math.min(desiredHeight, envelope.height * .36);
    const gravity = GRAVITY * RUNNER_ZOOM, v = Math.sqrt(2 * gravity * envelope.height);
    // Time BOTH feet are above the top, minus player width and timing tolerance.
    const clearance = 2 * Math.sqrt(Math.max(0, v * v - 2 * gravity * (h + ROUTE_METRICS.jumpTopBuffer))) / gravity;
    const w = Math.min(desiredWidth, Math.max(12, speed * (clearance - ROUTE_METRICS.jumpTimingBuffer) - BODY_WIDTH * RUNNER_ZOOM));
    return { w: Math.floor(w), h: Math.floor(h) };
}
export function fallingOnto(previous, current, obstacle, verticalSpeed) {
    return verticalSpeed > 0 && previous.y + previous.h <= obstacle.y + 2 && current.y + current.h >= obstacle.y && current.x + current.w > obstacle.x && current.x < obstacle.x + obstacle.w;
}
/** Balanced content, shuffled without a repeating coin/hazard/coin/utility order. */
export function encounterBag(random = Math.random) {
    const bag = [0, 1, 2, 3];
    for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    return bag;
}
