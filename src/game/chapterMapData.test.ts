import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  CHAPTER_1_STAGES,
  CHAPTER_ZONES,
  TOTAL_STAGES,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  boxesOverlap,
  distancePointToBox,
  getLandmarkBoxes,
  getMinDistanceToPolyline,
  getPropBounds,
  getStageByNumber,
  sampleSmoothCurve,
} from './chapterMapData.ts';
import { PROP_META } from './assetManifest.ts';

test('chapter 1 contains exactly 50 sequentially numbered stages across 3 zones and 10 non-repeating arena biomes', () => {
  assert.equal(CHAPTER_1_STAGES.length, TOTAL_STAGES);
  assert.equal(TOTAL_STAGES, 50);
  assert.equal(CHAPTER_ZONES.length, 3);

  const seenBiomes = new Set<string>();
  let prevX = -1;
  for (let i = 0; i < CHAPTER_1_STAGES.length; i++) {
    const s = CHAPTER_1_STAGES[i];
    assert.equal(s.stage, i + 1);
    assert.ok(s.x > prevX, `Stage ${s.stage} x must increase strictly left-to-right`);
    assert.ok(s.x > 60 && s.x < WORLD_WIDTH - 60);
    assert.ok(s.y >= 300 && s.y <= WORLD_HEIGHT - 280, `Stage ${s.stage} y=${s.y} out of safe band`);
    assert.equal(s.isBoss, s.stage % 10 === 0);
    if (i > 0) {
      assert.notEqual(
        s.arenaBgKey,
        CHAPTER_1_STAGES[i - 1].arenaBgKey,
        `Stage ${s.stage} repeats background ${s.arenaBgKey} right after stage ${i}`,
      );
    }
    seenBiomes.add(s.arenaBgKey);
    prevX = s.x;
  }
  assert.equal(seenBiomes.size, 10, '50 stages must showcase all 10 distinct non-snowy battlefield terrains');
});

test('every stage keeps spawn gate, castle, and 4-5 well-separated tower slots clear of UI and each other', () => {
  for (const s of CHAPTER_1_STAGES) {
    assert.ok(s.pathPoints.length >= 5, `Stage ${s.stage} needs at least 5 waypoints`);
    assert.ok(
      s.towerSlots.length >= 4 && s.towerSlots.length <= 5,
      `Stage ${s.stage} expected 4-5 tower slots (got ${s.towerSlots.length})`,
    );

    const spawn = s.pathPoints[0];
    const base = s.pathPoints[s.pathPoints.length - 1];
    assert.ok(
      spawn.x >= 115 && spawn.x <= 165 && spawn.y >= 185 && spawn.y <= 415,
      `Stage ${s.stage} spawn (${spawn.x},${spawn.y}) risks overlapping UI/fence`,
    );
    assert.ok(
      base.x >= ARENA_WIDTH - 165 && base.x <= ARENA_WIDTH - 115 && base.y >= 185 && base.y <= 415,
      `Stage ${s.stage} castle (${base.x},${base.y}) risks overlapping UI/fence`,
    );

    const smooth = sampleSmoothCurve(s.pathPoints);
    for (const slot of s.towerSlots) {
      assert.ok(slot.x >= 195 && slot.x <= ARENA_WIDTH - 195 && slot.y >= 140 && slot.y <= 460);
      const roadDist = getMinDistanceToPolyline(slot, smooth);
      assert.ok(roadDist >= 68, `Stage ${s.stage} slot too close to smooth road (${roadDist.toFixed(1)}px)`);
    }

    for (let i = 0; i < s.towerSlots.length; i++) {
      for (let j = i + 1; j < s.towerSlots.length; j++) {
        const d = Math.hypot(
          s.towerSlots[i].x - s.towerSlots[j].x,
          s.towerSlots[i].y - s.towerSlots[j].y,
        );
        assert.ok(d >= 145, `Stage ${s.stage} slots ${i} & ${j} too close (${d.toFixed(1)}px)`);
      }
    }
  }
});

test('every stage has non-overlapping props strictly separated from each other, slots, landmarks, and roads', () => {
  for (const s of CHAPTER_1_STAGES) {
    assert.ok(
      s.props.length >= 6 && s.props.length <= 14,
      `Stage ${s.stage} expected 6..14 clean props (got ${s.props.length})`,
    );

    const smooth = sampleSmoothCurve(s.pathPoints);
    const { spawnBox, baseBox } = getLandmarkBoxes(
      s.pathPoints[0],
      s.pathPoints[s.pathPoints.length - 1],
    );
    const boxes = s.props.map((p) => getPropBounds(p.id, p.x, p.y, p.scale));

    for (let i = 0; i < s.props.length; i++) {
      const p = s.props[i];
      const box = boxes[i];
      const meta = PROP_META[p.id];
      const minRoad = meta.isGroundDetail ? 46 : 52;

      assert.ok(
        box.left >= 90 && box.right <= ARENA_WIDTH - 90 && box.top >= 100 && box.bottom <= ARENA_HEIGHT - 60,
        `Stage ${s.stage} prop ${p.id} bounds outside safe meadow`,
      );
      assert.ok(!boxesOverlap(box, spawnBox, 18), `Stage ${s.stage} prop ${p.id} touches spawn gate`);
      assert.ok(!boxesOverlap(box, baseBox, 18), `Stage ${s.stage} prop ${p.id} touches castle base`);

      for (const slot of s.towerSlots) {
        const sd = distancePointToBox(slot, box);
        assert.ok(sd >= 48, `Stage ${s.stage} prop ${p.id} overlaps tower slot (${sd.toFixed(1)}px)`);
      }

      const cx = (box.left + box.right) / 2;
      const cy = (box.top + box.bottom) / 2;
      for (const pt of [
        { x: cx, y: box.bottom },
        { x: cx, y: cy },
        { x: cx, y: box.top + 8 },
      ]) {
        const rd = getMinDistanceToPolyline(pt, smooth);
        assert.ok(rd >= minRoad, `Stage ${s.stage} prop ${p.id} too close to road (${rd.toFixed(1)}px)`);
      }

      for (let j = i + 1; j < boxes.length; j++) {
        assert.ok(
          !boxesOverlap(box, boxes[j], 18),
          `Stage ${s.stage} props ${s.props[i].id} and ${s.props[j].id} overlap`,
        );
      }
    }
  }

  const sig1 = JSON.stringify(getStageByNumber(1).props.slice(0, 3));
  const sig20 = JSON.stringify(getStageByNumber(20).props.slice(0, 3));
  const sig45 = JSON.stringify(getStageByNumber(45).props.slice(0, 3));
  assert.notEqual(sig1, sig20);
  assert.notEqual(sig20, sig45);
});

test('getStageByNumber clamps safely to 1..50', () => {
  assert.equal(getStageByNumber(0).stage, 1);
  assert.equal(getStageByNumber(25).stage, 25);
  assert.equal(getStageByNumber(99).stage, 50);
});
