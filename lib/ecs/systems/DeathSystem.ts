import { World,getTotalSegmentCount } from "../../game/core/World";

export function processDeaths() {
  for (let k = 0; k < World.toKill.length; k++) {
    const id = World.toKill[k] | 0;
    if (id < 0 || id >= World.snakeCount) continue;
    if (!World.snakeAlive[id]) continue;

    // mark dead
    World.snakeAlive[id] = 0;
    World.snakeVelX[id] = 0;
    World.snakeVelY[id] = 0;
    World.snakeSpeed[id] = 0;
    World.snakeBoosting[id] = 0;

    // clear segment chain
    World.segmentHead[id] = 0;
    World.segmentTail[id] = 0;
    World.segmentLength[id] = 0;
    World.lastSegmentIndex[id] = -1;
  }

  World.toKill.length = 0;
}