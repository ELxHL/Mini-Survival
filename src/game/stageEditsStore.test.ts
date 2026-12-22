import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateReadableStageSummary,
  generateStageEditsHtmlReport,
  type StageReportEntry,
} from './stageEditsStore.ts';

test('generateStageEditsHtmlReport emits readable Vietnamese HTML with exact coordinates for multiple stages', () => {
  const entries: StageReportEntry[] = [
    {
      stage: 1,
      zoneName: 'Đồng Xanh',
      isModified: true,
      layout: {
        updatedAt: '2026-12-22T00:00:00Z',
        props: [
          { id: 'treeOak', x: 245, y: 180, scale: 1.1, flip: false },
          { id: 'windmill', x: 610, y: 145, scale: 0.95, flip: true },
        ],
        towerSlots: [{ x: 300, y: 310 }],
        pathPoints: [
          { x: 96, y: 205 },
          { x: 904, y: 195 },
        ],
      },
    },
    {
      stage: 2,
      zoneName: 'Đồng Xanh',
      isModified: true,
      layout: {
        updatedAt: '2026-12-22T00:01:00Z',
        props: [{ id: 'lilyPond', x: 480, y: 400, scale: 1.0, flip: false }],
        towerSlots: [{ x: 410, y: 220 }],
        pathPoints: [
          { x: 96, y: 185 },
          { x: 904, y: 255 },
        ],
      },
    },
  ];

  const html = generateStageEditsHtmlReport(entries);
  assert.match(html, /<!doctype html>/i);
  assert.match(html, /Màn 1/);
  assert.match(html, /Màn 2/);
  assert.match(html, /Cây sồi/);
  assert.match(html, /Cối xay gió/);
  assert.match(html, /Hồ sen xanh/);
  assert.match(html, /245, 180/);
  assert.match(html, /610, 145/);
  assert.match(html, /480, 400/);
  assert.match(html, /Ô #1/);

  const summary = generateReadableStageSummary(entries[0]).join('\n');
  assert.match(summary, /Cây sồi.*245.*180/);
  assert.match(summary, /Cối xay gió.*610.*145/);
});
