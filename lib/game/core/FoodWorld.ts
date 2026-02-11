// lib/game/core/FoodWorld.ts
// ECS storage for food (truth layer)
// Server GameState is just a mirror of this

export const MAX_FOOD = 50000;

export const FoodWorld = {
  // total allocated slots (not compacted)
  count: 0,

  // ECS arrays
  x: new Float32Array(MAX_FOOD),
  y: new Float32Array(MAX_FOOD),
  mass: new Float32Array(MAX_FOOD),
  points: new Float32Array(MAX_FOOD),
  kind: new Uint8Array(MAX_FOOD),
  alive: new Uint8Array(MAX_FOOD),

  // map ECS index -> GameState food id
  id: new Array<string>(MAX_FOOD),

  // indices eaten this frame
  eaten: [] as number[],
};

/**
 * Spawn a food entity into ECS
 */
export function spawnFoodECS(
  id: string,
  x: number,
  y: number,
  mass: number,
  points: number,
  kind: number
): number {
  if (FoodWorld.count >= MAX_FOOD) {
    console.warn("FoodWorld overflow");
    return -1;
  }

  const i = FoodWorld.count++;

  FoodWorld.x[i] = x;
  FoodWorld.y[i] = y;
  FoodWorld.mass[i] = mass;
  FoodWorld.points[i] = points;
  FoodWorld.kind[i] = kind;
  FoodWorld.alive[i] = 1;
  FoodWorld.id[i] = id;

  return i;
}

/**
 * Mark food as eaten (deferred removal)
 */
export function killFoodECS(index: number) {
  if (index < 0 || index >= FoodWorld.count) return;
  if (!FoodWorld.alive[index]) return;

  FoodWorld.alive[index] = 0;
  FoodWorld.eaten.push(index);
}

/**
 * Reset ECS food world (on server restart / room reset)
 */
export function resetFoodWorld() {
  FoodWorld.count = 0;
  FoodWorld.eaten.length = 0;
  FoodWorld.alive.fill(0);
}