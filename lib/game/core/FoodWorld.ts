export const MAX_FOOD = 50000;

export const FoodWorld = {
  count: 0,

  x: new Float32Array(MAX_FOOD),
  y: new Float32Array(MAX_FOOD),
  mass: new Float32Array(MAX_FOOD),
  points: new Float32Array(MAX_FOOD),
  kind: new Uint8Array(MAX_FOOD),
  alive: new Uint8Array(MAX_FOOD),

  id: new Array<string>(MAX_FOOD),

  eaten: [] as number[],
};

export function spawnFoodECS(
  id: string,
  x: number,
  y: number,
  mass: number,
  points: number,
  kind: number
): number {
  if (FoodWorld.count >= MAX_FOOD) return -1;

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

export function killFoodECS(index: number) {
  if (index < 0 || index >= FoodWorld.count) return;
  if (!FoodWorld.alive[index]) return;

  FoodWorld.alive[index] = 0;
  FoodWorld.eaten.push(index);
}

export function compactFoodWorld() {
  let write = 0;

  for (let read = 0; read < FoodWorld.count; read++) {
    if (!FoodWorld.alive[read]) continue;

    if (write !== read) {
      FoodWorld.x[write] = FoodWorld.x[read];
      FoodWorld.y[write] = FoodWorld.y[read];
      FoodWorld.mass[write] = FoodWorld.mass[read];
      FoodWorld.points[write] = FoodWorld.points[read];
      FoodWorld.kind[write] = FoodWorld.kind[read];
      FoodWorld.alive[write] = 1;
      FoodWorld.id[write] = FoodWorld.id[read];
    }

    write++;
  }

  FoodWorld.count = write;
  FoodWorld.eaten.length = 0;
}

export function resetFoodWorld() {
  FoodWorld.count = 0;
  FoodWorld.eaten.length = 0;
  FoodWorld.alive.fill(0);
}