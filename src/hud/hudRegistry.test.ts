import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HUD_BUTTON_REGISTRY,
  countVisibleButtons,
  createDefaultVisibility,
  getButtonsByZone,
  toggleHudButtonVisibility,
} from './hudRegistry';

test('default visibility enables only the 8 curated core controls and keeps optional ones tucked away', () => {
  const vis = createDefaultVisibility();
  assert.equal(countVisibleButtons(vis), 8);
  assert.equal(vis.start, true);
  assert.equal(vis.team, true);
  assert.equal(vis.upgrade, true);
  assert.equal(vis.summon, true);
  assert.equal(vis.shop, true);
  assert.equal(vis.quest, true);
  assert.equal(vis.mail, true);
  assert.equal(vis.settings, true);
  assert.equal(vis.pvp, false);
  assert.equal(vis.guild, false);
  assert.equal(vis.codex, false);
  assert.equal(vis.event, false);
});

test('every registry button has unique id and export filename', () => {
  const ids = new Set(HUD_BUTTON_REGISTRY.map((b) => b.id));
  const files = new Set(HUD_BUTTON_REGISTRY.map((b) => b.exportFilename));
  assert.equal(ids.size, HUD_BUTTON_REGISTRY.length);
  assert.equal(files.size, HUD_BUTTON_REGISTRY.length);
});

test('toggling optional buttons adds and removes them from their designated HUD zone cleanly', () => {
  let vis = createDefaultVisibility();
  assert.equal(getButtonsByZone(vis, 'bottom').length, 5);
  vis = toggleHudButtonVisibility(vis, 'pvp');
  assert.equal(vis.pvp, true);
  assert.equal(getButtonsByZone(vis, 'bottom').length, 6);
  vis = toggleHudButtonVisibility(vis, 'pvp');
  assert.equal(vis.pvp, false);
  assert.equal(getButtonsByZone(vis, 'bottom').length, 5);
});
