import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildBlankCustomStage,
  buildModularDataFromCustom,
  deleteCustomStage,
  generateStagesExportHtml,
  getCustomStage,
  listCustomStageNumbers,
  saveCustomStage,
  sampleEditorSpline,
  seedCustomFromExistingStage,
} from './customStageStore';

test('blank custom stage starts empty with safe tower slots', () => {
  const blank = buildBlankCustomStage(7, 'desert');
  assert.equal(blank.stage, 7);
  assert.equal(blank.biomeId, 'desert');
  assert.equal(blank.lowerCtrl.length, 0);
  assert.equal(blank.upperCtrl.length, 0);
  assert.equal(blank.streamCtrl.length, 0);
  assert.equal(blank.props.length, 0);
  assert.equal(blank.towerSlots.length, 3);

  const mod = buildModularDataFromCustom(blank);
  assert.equal(mod.lowerLane.length, 0);
  assert.equal(mod.bridges.length, 0);
  assert.equal(mod.props.length, 0);
});

test('custom road crossing a custom stream auto-builds bridges and samples smooth splines', () => {
  const stage = buildBlankCustomStage(3, 'meadow');
  stage.lowerCtrl = [
    { x: 60, y: 280 },
    { x: 500, y: 280 },
    { x: 940, y: 280 },
  ];
  stage.streamCtrl = [
    { x: 500, y: 20 },
    { x: 500, y: 280 },
    { x: 500, y: 540 },
  ];
  stage.props = [
    { uid: 'p1', id: 'treeOak', x: 240, y: 180, scale: 1, flipX: false },
    { uid: 'p2', id: 'bushDaisy', x: 300, y: 360, scale: 1.1, flipX: true },
  ];

  const smooth = sampleEditorSpline(stage.lowerCtrl, 7, true);
  assert.ok(smooth.length >= 15);
  assert.equal(smooth[0].x, 60);
  assert.equal(smooth[smooth.length - 1].x, 940);

  const mod = buildModularDataFromCustom(stage);
  assert.equal(mod.bridges.length, 1, 'Crossing road and river must auto-build a bridge');
  assert.ok(Math.abs(mod.bridges[0].x - 500) < 12);
  assert.ok(Math.abs(mod.bridges[0].y - 280) < 12);
  assert.equal(mod.props.length, 2);
  assert.equal(mod.spawnPt.x, 60);
  assert.equal(mod.exitPt.x, 940);
});

test('save/get/list/delete custom stage round-trip cleanly and export HTML embeds lossless JSON', () => {
  const s1 = seedCustomFromExistingStage(1);
  const s5 = buildBlankCustomStage(5, 'volcanic');
  s5.lowerCtrl = [
    { x: 80, y: 300 },
    { x: 920, y: 300 },
  ];
  s5.streamKind = 'lava';

  saveCustomStage(s1);
  saveCustomStage(s5);

  assert.deepEqual(listCustomStageNumbers(), [1, 5]);
  assert.equal(getCustomStage(5)?.biomeId, 'volcanic');

  const html = generateStagesExportHtml([s5, s1]);
  assert.ok(html.includes('<!doctype html>'));
  assert.ok(html.includes('Đã hoàn thành sửa 2 màn chơi'));
  assert.ok(html.includes('Màn 1'));
  assert.ok(html.includes('Màn 5'));
  assert.ok(html.includes('<svg viewBox="0 0 1000 560"'));

  const match = html.match(/<script type="application\/json" id="stage-editor-data">([\s\S]*?)<\/script>/);
  assert.ok(match, 'HTML must contain embedded JSON script block');
  const parsed = JSON.parse(match[1]) as { version: number; stages: Array<{ stage: number; biomeId: string }> };
  assert.equal(parsed.version, 1);
  assert.deepEqual(
    parsed.stages.map((st) => st.stage),
    [1, 5],
  );
  assert.equal(parsed.stages[1].biomeId, 'volcanic');

  deleteCustomStage(1);
  deleteCustomStage(5);
  assert.deepEqual(listCustomStageNumbers(), []);
});
