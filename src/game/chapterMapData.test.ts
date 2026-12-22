import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAPTER_1_STAGES,
  CHAPTER_ZONES,
  TOTAL_STAGES,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  getMinDistanceToPolyline,
  getStageByNumber,
  sampleSmoothCurve,
} from './chapterMapData.ts';

test('chapter 1 contains exactly 50 sequentially numbered stages across 3 non-snowy zones', () => {
  assert.equal(CHAPTER_1_STAGES.length, TOTAL_STAGES);
  assert.equal(TOTAL_STAGES, 50);
  assert.equal(CHAPTER_ZONES.length, 3);

  let prevX = -1;
  for (let i = 0; i < CHAPTER_1_STAGES.length; i++) {
    const s = CHAPTER_1_STAGES[i];
    assert.equal(s.stage, i + 1);
    assert.ok(s.x > prevX, `Stage ${s.stage} x must increase strictly left-to-right`);
    assert.ok(s.x > 60 && s.x < WORLD_WIDTH - 60);
    assert.ok(s.y >= 300 && s.y <= WORLD_HEIGHT - 280, `Stage ${s.stage} y=${s.y} out of safe band`);
    assert.equal(s.isBoss, s.stage % 10 === 0);
    prevX = s.x;
  }
});

test('every stage has a valid enemy path and non-overlapping tower slots clear of the smooth road curve', () => {
  for (const s of CHAPTER_1_STAGES) {
    assert.ok(s.pathPoints.length >= 5, `Stage ${s.stage} needs at least 5 waypoints`);
    assert.ok(s.towerSlots.length >= 6, `Stage ${s.stage} needs at least 6 tower build slots`);
    const smooth = sampleSmoothCurve(s.pathPoints);

    for (const slot of s.towerSlots) {
      const roadDist = getMinDistanceToPolyline(slot, smooth);
      assert.ok(roadDist >= 56, `Stage ${s.stage} slot too close to smooth road (${roadDist.toFixed(1)}px)`);
    }

    for (let i = 0; i < s.towerSlots.length; i++) {
      for (let j = i + 1; j < s.towerSlots.length; j++) {
        const d = Math.hypot(
          s.towerSlots[i].x - s.towerSlots[j].x,
          s.towerSlots[i].y - s.towerSlots[j].y,
        );
        assert.ok(d >= 75, `Stage ${s.stage} slots ${i} & ${j} overlap (${d.toFixed(1)}px)`);
      }
    }
  }
});

test('every stage has unique non-snowy environment props clear of smooth road and tower slots', () => {
  const groundDetails = new Set([
    'flowersTuft',
    'shrubStones',
    'fernsReeds',
    'mushrooms',
    'bushDaisy',
    'pumpkinPatch',
    'campfire',
    'stoneBench',
    'lilyPond',
  ]);
  for (const s of CHAPTER_1_STAGES) {
    assert.ok(s.props.length >= 10, `Stage ${s.stage} should look lush with >= 10 props (got ${s.props.length})`);
    const smooth = sampleSmoothCurve(s.pathPoints);
    for (const p of s.props) {
      const roadDist = getMinDistanceToPolyline(p, smooth);
      const minRoad = groundDetails.has(p.id) ? 54 : 76;
      assert.ok(roadDist >= minRoad, `Stage ${s.stage} prop ${p.id} too close to road (${roadDist.toFixed(1)}px)`);
      const minSlot = groundDetails.has(p.id) ? 58 : 74;
      for (const slot of s.towerSlots) {
        const sd = Math.hypot(slot.x - p.x, slot.y - p.y);
        assert.ok(sd >= minSlot, `Stage ${s.stage} prop ${p.id} overlaps tower slot (${sd.toFixed(1)}px)`);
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
