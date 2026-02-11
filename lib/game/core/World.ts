export const MAX_SNAKES = 1024;
export const MAX_SEG_PER_SNAKE = 256;
export const MAX_SEGMENTS = MAX_SNAKES * MAX_SEG_PER_SNAKE;

export const World = {
  snakeCount: 0,
  tickCounter: 0,

  snakePosX: new Float32Array(MAX_SNAKES),
  snakePosY: new Float32Array(MAX_SNAKES),

  snakeVelX: new Float32Array(MAX_SNAKES),
  snakeVelY: new Float32Array(MAX_SNAKES),

  snakeRadius: new Float32Array(MAX_SNAKES),
  snakeMass: new Float32Array(MAX_SNAKES),
  snakeLength: new Float32Array(MAX_SNAKES),

  snakeAlive: new Uint8Array(MAX_SNAKES),
  snakeBoosting: new Uint8Array(MAX_SNAKES),

  snakeAngle: new Float32Array(MAX_SNAKES),
  snakeSpeed: new Float32Array(MAX_SNAKES),

  snakeScore: new Uint32Array(MAX_SNAKES),

  // segment storage
  segmentX: new Float32Array(MAX_SEGMENTS),
  segmentY: new Float32Array(MAX_SEGMENTS),
  segmentOwner: new Uint16Array(MAX_SEGMENTS),

  segmentHead: new Uint16Array(MAX_SNAKES),
  segmentTail: new Uint16Array(MAX_SNAKES),
  segmentLength: new Uint16Array(MAX_SNAKES),

  // compatibility fields for ECS systems
  lastSegmentIndex: new Int32Array(MAX_SNAKES),
  toKill: [] as number[],
};

export function allocateSegment(ownerId: number, x: number, y: number): number {
  const base = ownerId * MAX_SEG_PER_SNAKE;
  const head = World.segmentHead[ownerId];
  const len = World.segmentLength[ownerId];

  const index =
    len === 0
      ? base
      : base + ((head - base + 1) % MAX_SEG_PER_SNAKE);

  World.segmentX[index] = x;
  World.segmentY[index] = y;
  World.segmentOwner[index] = ownerId;

  World.segmentHead[ownerId] = index;
  World.lastSegmentIndex[ownerId] = index;

  if (len === 0) {
    World.segmentTail[ownerId] = index;
    World.segmentLength[ownerId] = 1;
  } else if (len < MAX_SEG_PER_SNAKE) {
    World.segmentLength[ownerId]++;
  } else {
    World.segmentTail[ownerId] =
      base + ((World.segmentTail[ownerId] - base + 1) % MAX_SEG_PER_SNAKE);
  }

  return index;
}

export function isSegmentActive(ownerId: number, index: number) {
  if (World.segmentOwner[index] !== ownerId) return false;

  const base = ownerId * MAX_SEG_PER_SNAKE;
  const head = World.segmentHead[ownerId];
  const tail = World.segmentTail[ownerId];

  if (tail <= head) return index >= tail && index <= head;
  return index >= tail || index <= head;
}

export function isSegmentCreatingCollision(ownerId: number, index: number) {
  return isSegmentActive(ownerId, index);
}

export function getTotalSegmentCount(): number {
  let total = 0;
  for (let i = 0; i < World.snakeCount; i++) {
    total += World.segmentLength[i];
  }
  return total;
}

export function resetWorld() {
  World.snakeCount = 0;
  World.tickCounter = 0;

  World.snakeAlive.fill(0);
  World.segmentHead.fill(0);
  World.segmentTail.fill(0);
  World.segmentLength.fill(0);
  World.lastSegmentIndex.fill(-1);

  World.toKill.length = 0;
}