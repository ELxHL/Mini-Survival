import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SPRITE_PRESETS,
  deleteSpriteProject,
  generateSpritesExportHtml,
  getActiveGameSpriteMap,
  getSpriteProject,
  listDrawnSpriteProjects,
  parseSpritesFromHtml,
  resetSpritesToDefaultPack,
  resolveAnimatedFrameIndex,
  saveSpriteProject,
  summarizeDrawnSprites,
  type SpriteProject,
} from './spriteStudioStore';

const FAKE_PNG_A = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const FAKE_PNG_B = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAEklEQVR42mP8z8AARAwMjDAGABwEAf9uX+9vAAAAAElFTkSuQmCC';

test('SPRITE_PRESETS covers characters, towers, and enemies cleanly', () => {
  const cats = new Set(SPRITE_PRESETS.map((p) => p.category));
  assert.ok(cats.has('character'));
  assert.ok(cats.has('tower'));
  assert.ok(cats.has('enemy'));
  assert.equal(SPRITE_PRESETS.length, 10);
});

test('summarizeDrawnSprites counts only genuinely drawn entries accurately per category', () => {
  const sample: SpriteProject[] = [
    {
      id: 'hero_archer',
      name: 'Xạ thủ cung',
      category: 'character',
      targetKey: 'hero_archer',
      fps: 6,
      frames: [FAKE_PNG_A, FAKE_PNG_B],
      useInGame: true,
      updatedAt: 1,
    },
    {
      id: 'tower_cannon',
      name: 'Tháp Pháo',
      category: 'tower',
      targetKey: 'tower_cannon',
      fps: 8,
      frames: [FAKE_PNG_A, FAKE_PNG_B, FAKE_PNG_A],
      useInGame: true,
      updatedAt: 2,
    },
    {
      id: 'enemy_coral',
      name: 'Slime Đỏ',
      category: 'enemy',
      targetKey: 'enemy_coral',
      fps: 6,
      frames: [FAKE_PNG_A],
      useInGame: true,
      updatedAt: 3,
    },
    {
      id: 'empty_draft',
      name: 'Bản nháp trống',
      category: 'enemy',
      targetKey: 'custom',
      fps: 6,
      frames: ['', '   '],
      useInGame: false,
      updatedAt: 4,
    },
  ];

  const { items, counts } = summarizeDrawnSprites(sample);
  assert.equal(items.length, 3);
  assert.equal(counts.total, 3);
  assert.equal(counts.characters, 1);
  assert.equal(counts.towers, 1);
  assert.equal(counts.enemies, 1);
  assert.equal(counts.totalFrames, 6);
});

test('default imported pack loads all 10 sprites and supports override, delete, and reset', () => {
  resetSpritesToDefaultPack();
  assert.equal(listDrawnSpriteProjects().length, 10);
  const activeDefaults = getActiveGameSpriteMap();
  assert.ok(activeDefaults.hero_archer);
  assert.ok(activeDefaults.tower_cannon);
  assert.ok(activeDefaults.enemy_violet);

  saveSpriteProject({
    id: 'enemy_amber',
    name: 'Goblin Rừng',
    category: 'enemy',
    targetKey: 'enemy_amber',
    fps: 10,
    frames: [FAKE_PNG_A, FAKE_PNG_B],
    useInGame: true,
    updatedAt: 0,
  });

  const loaded = getSpriteProject('enemy_amber');
  assert.ok(loaded);
  assert.equal(loaded.frames.length, 2);
  assert.equal(listDrawnSpriteProjects().length, 10);

  const activeMap = getActiveGameSpriteMap();
  assert.ok(activeMap.enemy_amber);
  assert.equal(activeMap.enemy_amber?.fps, 10);

  deleteSpriteProject('enemy_amber');
  assert.equal(getSpriteProject('enemy_amber'), null);
  assert.equal(listDrawnSpriteProjects().length, 9);

  resetSpritesToDefaultPack();
  assert.equal(listDrawnSpriteProjects().length, 10);
});

test('parseSpritesFromHtml extracts valid sprites and rejects unsafe/invalid entries', () => {
  const html = generateSpritesExportHtml([
    {
      id: 'hero_archer',
      name: 'Xạ thủ',
      category: 'character',
      targetKey: 'hero_archer',
      fps: 6,
      frames: [FAKE_PNG_A],
      useInGame: true,
      updatedAt: 1,
    },
  ]);
  const parsed = parseSpritesFromHtml(html);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].id, 'hero_archer');
  assert.equal(parsed[0].frames[0], FAKE_PNG_A);
  assert.deepEqual(parseSpritesFromHtml('<html>no data</html>'), []);
});

test('generateSpritesExportHtml outputs exact drawn counts, animated frames, and valid JSON', () => {
  const projects: SpriteProject[] = [
    {
      id: 'hero_mage',
      name: 'Pháp sư <Lửa>',
      category: 'character',
      targetKey: 'hero_mage',
      fps: 6,
      frames: [FAKE_PNG_A, FAKE_PNG_B],
      useInGame: true,
      updatedAt: 10,
    },
    {
      id: 'tower_archer',
      name: 'Tháp Cung Gỗ',
      category: 'tower',
      targetKey: 'tower_archer',
      fps: 8,
      frames: [FAKE_PNG_A],
      useInGame: true,
      updatedAt: 11,
    },
  ];

  const html = generateSpritesExportHtml(projects);
  assert.ok(html.includes('Đã vẽ hoàn thành 2 mẫu (3 khung hoạt ảnh)'));
  assert.ok(html.includes('Nhân vật: 1'));
  assert.ok(html.includes('Tháp: 1'));
  assert.ok(html.includes('Quái vật: 0'));
  assert.ok(!html.includes('Pháp sư <Lửa>'));
  assert.ok(html.includes('Pháp sư &lt;Lửa&gt;'));

  const m = html.match(/<script type="application\/json" id="sprite-studio-data">([\s\S]*?)<\/script>/);
  assert.ok(m, 'Export HTML must embed sprite-studio-data JSON');
  const parsed = JSON.parse(m[1]) as { counts: { total: number; totalFrames: number }; sprites: SpriteProject[] };
  assert.equal(parsed.counts.total, 2);
  assert.equal(parsed.counts.totalFrames, 3);
  assert.equal(parsed.sprites.length, 2);
});

test('resolveAnimatedFrameIndex cycles cleanly across frameCount and elapsed time', () => {
  assert.equal(resolveAnimatedFrameIndex(0.5, 1, 6), 0);
  assert.equal(resolveAnimatedFrameIndex(0.0, 4, 4), 0);
  assert.equal(resolveAnimatedFrameIndex(0.26, 4, 4), 1);
  assert.equal(resolveAnimatedFrameIndex(0.51, 4, 4), 2);
  assert.equal(resolveAnimatedFrameIndex(0.76, 4, 4), 3);
  assert.equal(resolveAnimatedFrameIndex(1.01, 4, 4), 0);
});
