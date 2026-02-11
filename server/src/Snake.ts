// server/src/Snake.ts — ECS adapter version
import { Vector2, PhysicsConfig, angleDifference, wrapAngle, calculateSnakeRadius } from "../../lib/game/core/Physics";
import { Player } from "../../shared/schemas/GameState";
import { SERVER_CONSTANTS } from './ServerConstants';
import { World } from "../../lib/game/core/World";

export class SnakeLogic {
  player: Player;
  ecsId: number = -1;
  private room?: any;
  private dirX = 1;
  private dirY = 0;
 
  private segmentCount: number = SERVER_CONSTANTS.SNAKE_INITIAL_SEGMENTS;  private massBank = 0;
  private readonly baseMassPerSegment = 2;
  private readonly growthFactor = 0.05;

  public lastInput: { vector: Vector2; boost: boolean } | null = null;
  constructor(player: Player, room?: any) {
    this.player = player;
    this.player.speed = PhysicsConfig.BASE_SPEED;
    this.room = room;

    this.dirX = Math.cos(player.angle);
    this.dirY = Math.sin(player.angle);

    // === ECS allocation ===
    this.ecsId = World.snakeCount++;
    const id = this.ecsId;

    World.snakePosX[id] = player.x;
    World.snakePosY[id] = player.y;
    World.snakeVelX[id] = 0;
    World.snakeVelY[id] = 0;

    World.snakeRadius[id] = player.radius;
    World.snakeAngle[id] = player.angle;
    World.snakeSpeed[id] = player.speed;

    World.snakeAlive[id] = 1;

    // segment ring buffer init
    World.segmentHead[id] = 0;
    World.segmentTail[id] = 0;
    World.segmentLength[id] = 0;
    //World.lastSegmentIndex[id] = -1;

    this.syncLength();
  }
  getDirectionVector(): Vector2 {
    return { x: this.dirX, y: this.dirY };
  }

  initSegments() {
    const mass = 20;
    this.player.mass = mass;
    this.massBank = 0;

    this.segmentCount = Math.max(1, Math.floor(mass / this.baseMassPerSegment));
    this.player.length = this.segmentCount;

    this.updateRadius();
    this.syncLength();
  }

  private massPerSegment(n: number) {
    return this.baseMassPerSegment + n * this.growthFactor;
  }

  applyFoodReward(points: number, foodMass: number) {
    if (points > 0) this.player.score += points;
    if (!(foodMass > 0)) return;

    this.player.mass += foodMass;
    this.massBank += foodMass;

    while (this.massBank >= this.massPerSegment(this.segmentCount)) {
      this.massBank -= this.massPerSegment(this.segmentCount);
      this.grow(1);
    }
  }

  update(dt: number, input: { vector: Vector2; boost: boolean }) {
    if (!this.player.alive) return;

    const boost = input.boost && this.segmentCount > 10;
    this.player.isBoosting = boost;
    this.player.speed = boost ? PhysicsConfig.BOOST_SPEED : PhysicsConfig.BASE_SPEED;

    const v = input.vector;
    const lenSq = v.x * v.x + v.y * v.y;

    if (lenSq > 0.0001) {
      const targetAngle = Math.atan2(v.y, v.x);
      const currentAngle = Math.atan2(this.dirY, this.dirX);
      const diff = angleDifference(currentAngle, targetAngle);

      const maxTurn = PhysicsConfig.TURN_SPEED * Math.min(dt, 0.05);
      const step = Math.sign(diff) * Math.min(maxTurn, Math.abs(diff));
      const newAngle = wrapAngle(currentAngle + step);

      this.dirX = Math.cos(newAngle);
      this.dirY = Math.sin(newAngle);
      this.player.angle = newAngle;
    }

    const moveDist = this.player.speed * dt;

    const id = this.ecsId;
    if (id >= 0) {
      World.snakeVelX[id] = this.dirX * moveDist;
      World.snakeVelY[id] = this.dirY * moveDist;
      World.snakeAngle[id] = this.player.angle;
      World.snakeSpeed[id] = this.player.speed;
      World.snakeRadius[id] = this.player.radius;
    }
  }

  grow(n = 1) {
    this.segmentCount += Math.max(0, Math.floor(n));
    this.player.length = this.segmentCount;
    this.updateRadius();
    this.syncLength();
  }

  shrink(n = 1) {
    const remove = Math.min(
      Math.floor(n),
      this.segmentCount - SERVER_CONSTANTS.SNAKE_MIN_SEGMENTS
    );

    if (remove <= 0) return;

    this.segmentCount -= remove;
    this.player.length = this.segmentCount;
    this.updateRadius();
    this.syncLength();
  }

  private updateRadius() {
    this.player.radius = calculateSnakeRadius(this.segmentCount);
  }

  private syncLength() {
    const id = this.ecsId;
    if (id < 0) return;

    World.snakeLength[id] =
      Math.max(0, this.segmentCount - 1) *
      PhysicsConfig.SEGMENT_DISTANCE;
  }

  respawn() {
    this.player.alive = true;
    this.player.x = 0;
    this.player.y = 0;
    this.player.angle = -Math.PI / 2;

    this.dirX = Math.cos(this.player.angle);
    this.dirY = Math.sin(this.player.angle);

    this.player.mass = 0;
    this.player.score = 0;
    this.player.isBoosting = false;
    this.player.speed = PhysicsConfig.BASE_SPEED;

    this.segmentCount = SERVER_CONSTANTS.SNAKE_INITIAL_SEGMENTS;
    this.player.length = this.segmentCount;
    this.massBank = 0;

    this.updateRadius();
    this.syncLength();
  }
}
