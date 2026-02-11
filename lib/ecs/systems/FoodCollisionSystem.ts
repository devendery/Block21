import { World, isSegmentCreatingCollision, MAX_SNAKES } from "../../game/core/World";
import { queryNearbySegmentsInto } from "../SegmentBucketGrid";

// Smaller temp buffers → faster cache, enough for 3x3 bucket queries
const TEMP_SEGMENTS = new Uint16Array(2048);
const SEGMENTS_BY_OWNER = new Uint16Array(2048);

const OWNER_LIST = new Uint16Array(MAX_SNAKES);
const OWNER_MARK = new Uint8Array(MAX_SNAKES);
const OWNER_TOTAL = new Uint16Array(MAX_SNAKES);
const OWNER_WRITE = new Uint16Array(MAX_SNAKES);
const OWNER_START = new Uint16Array(MAX_SNAKES);

/**
 * Update food collision system
 */
export function updateFoodCollision() {
  const n = World.snakeCount;
  World.toKill.length = 0;

  for (let i = 0; i < n; i++) {
    if (!World.snakeAlive[i]) continue;

    const hx = World.snakePosX[i];
    const hy = World.snakePosY[i];
    const rBase = World.snakeRadius[i];

    // Query nearby segments into temp buffer
    const tempCount = queryNearbySegmentsInto(hx, hy, TEMP_SEGMENTS);

    let ownerCount = 0;

    // Phase 1: count segments per owner
    for (let t = 0; t < tempCount; t++) {
      const s = TEMP_SEGMENTS[t];
      const owner = World.segmentOwner[s] | 0;

      if (owner === i) continue;
      if (!World.snakeAlive[owner]) continue;
      if (!isSegmentCreatingCollision(owner, s)) continue;

      if (OWNER_MARK[owner] === 0) {
        OWNER_MARK[owner] = 1;
        OWNER_LIST[ownerCount++] = owner;
        OWNER_TOTAL[owner] = 0;
      }

      OWNER_TOTAL[owner]++;
    }

    // Phase 2: compute write offsets
    let writePos = 0;
    for (let k = 0; k < ownerCount; k++) {
      const owner = OWNER_LIST[k];
      OWNER_START[owner] = writePos;
      OWNER_WRITE[owner] = 0;
      writePos += OWNER_TOTAL[owner];
    }

    // Phase 3: group segments by owner
    for (let t = 0; t < tempCount; t++) {
      const s = TEMP_SEGMENTS[t];
      const owner = World.segmentOwner[s] | 0;

      if (OWNER_MARK[owner] === 0) continue;
      if (owner === i) continue;
      if (!World.snakeAlive[owner]) continue;
      if (!isSegmentCreatingCollision(owner, s)) continue;

      const dst = OWNER_START[owner] + OWNER_WRITE[owner];
      SEGMENTS_BY_OWNER[dst] = s;
      OWNER_WRITE[owner]++;
    }

    // Phase 4: actual collision test
    let killed = false;

    for (let k = 0; k < ownerCount; k++) {
      const owner = OWNER_LIST[k];
      const count = OWNER_TOTAL[owner];
      if (count <= 0) continue;

      const start = OWNER_START[owner];
      const end = start + count;

      const rSum = rBase + World.snakeRadius[owner];
      const rSumSq = rSum * rSum;

      for (let j = start; j < end; j++) {
        const s = SEGMENTS_BY_OWNER[j];
        const dx = hx - World.segmentX[s];
        const dy = hy - World.segmentY[s];

        if (dx * dx + dy * dy <= rSumSq) {
          World.toKill.push(i);
          killed = true;
          break;
        }
      }

      // cleanup owner state
      OWNER_MARK[owner] = 0;
      OWNER_TOTAL[owner] = 0;
      OWNER_WRITE[owner] = 0;

      if (killed) break;
    }

    // extra cleanup safety
    for (let k = 0; k < ownerCount; k++) {
      const owner = OWNER_LIST[k];
      OWNER_MARK[owner] = 0;
      OWNER_TOTAL[owner] = 0;
      OWNER_WRITE[owner] = 0;
    }
  }
}