import { BLOCK_LIST, isBlockId, type BlockId } from './blocks';
import {
  ASSET_MAP,
  getToolDisplayName,
  isToolId,
  type AssetId,
  type ToolId,
  type ToolTier,
} from './catalog';
import {
  hashSeedString,
  isTorchVoxel,
  VOXEL_BED,
  VOXEL_TO_BLOCK,
  type BiomePreset,
  type SurvivalMode,
  type WorldSize,
  type WorldStructureMarker,
} from './worldGen';
import { STRUCTURE_LOOT_TABLES } from './v02Config';

export interface InventorySlot {
  id: AssetId;
  tier?: ToolTier;
  count: number;
  durability?: number;
  maxDurability?: number;
}

export interface ActiveChestModalState {
  key: string;
  items: Array<{ id: AssetId; count: number }>;
  autoCollected: boolean;
  isStorage?: boolean;
  isPlayerChest?: boolean;
  storageItems?: InventorySlot[];
}

export const TOOL_MAX_DURABILITY: Record<ToolTier, number> = {
  wood: 60,
  stone: 132,
  iron: 251,
  gold: 48,
  diamond: 1000,
};

export function createToolSlot(id: ToolId, tier: ToolTier): InventorySlot {
  const max = TOOL_MAX_DURABILITY[tier];
  return { id, tier, count: 1, durability: max, maxDurability: max };
}

export function normalizeSlotDurability(slot: InventorySlot): InventorySlot {
  if (!isToolId(slot.id)) return slot;
  const tier = slot.tier ?? 'wood';
  const max = slot.maxDurability ?? TOOL_MAX_DURABILITY[tier];
  const dur = slot.durability !== undefined ? Math.max(0, Math.min(max, slot.durability)) : max;
  return { ...slot, tier, durability: dur, maxDurability: max };
}

export function damageToolSlot(
  slot: InventorySlot,
  amount = 1,
): { broken: boolean; remaining: number } {
  if (!isToolId(slot.id)) return { broken: false, remaining: 999 };
  const tier = slot.tier ?? 'wood';
  const max = slot.maxDurability ?? TOOL_MAX_DURABILITY[tier];
  const cur = slot.durability ?? max;
  const next = Math.max(0, cur - amount);
  slot.maxDurability = max;
  slot.durability = next;
  return { broken: next <= 0, remaining: next };
}

export interface SavedWorldRecord {
  id: string;
  name: string;
  seed: number;
  seedText: string;
  mode: SurvivalMode;
  biome: BiomePreset;
  size: WorldSize;
  caves: boolean;
  structures: boolean;
  createdAt: number;
  updatedAt: number;
  dayCount: number;
  timeOfDay: number; // 0..1 (0.25 = bright morning)
  blocksMined: number;
  mobsDefeated: number;
  player: { x: number; y: number; z: number; yaw: number; pitch: number; hp: number; hunger: number };
  bedSpawn?: { x: number; y: number; z: number } | null;
  hotbar: Array<InventorySlot | null>;
  bag: InventorySlot[];
  edits: Record<string, number>;
  openedChests: string[];
  playerChests?: Record<string, InventorySlot[]>;
  furnace?: FurnaceState;
}

export type GraphicsQuality = 'low' | 'high';
export type TouchMode = 'auto' | 'on' | 'off';
export type FpsLimit = 60 | 90 | 120;
export type DeviceMode = 'auto' | 'mobile' | 'tv' | 'pc';

export type KeybindAction =
  | 'forward'
  | 'backward'
  | 'left'
  | 'right'
  | 'jump'
  | 'sprint'
  | 'use'
  | 'drop'
  | 'bag'
  | 'camera'
  | 'pause';

export type KeyBindings = Record<KeybindAction, string>;

export const DEFAULT_KEYBINDS: KeyBindings = {
  forward: 'KeyW',
  backward: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  jump: 'Space',
  sprint: 'ShiftLeft',
  use: 'KeyF',
  drop: 'KeyQ',
  bag: 'KeyE',
  camera: 'KeyV',
  pause: 'KeyP',
};

export const KEYBIND_LIST: ReadonlyArray<{ action: KeybindAction; label: string }> = [
  { action: 'forward', label: 'Đi tiến' },
  { action: 'backward', label: 'Đi lùi' },
  { action: 'left', label: 'Đi trái' },
  { action: 'right', label: 'Đi phải' },
  { action: 'jump', label: 'Nhảy' },
  { action: 'sprint', label: 'Chạy nhanh' },
  { action: 'use', label: 'Đặt / Mở' },
  { action: 'drop', label: 'Vứt đồ' },
  { action: 'bag', label: 'Túi đồ' },
  { action: 'camera', label: 'Góc nhìn' },
  { action: 'pause', label: 'Tạm dừng' },
];

export function formatKeyLabel(code: string): string {
  if (!code) return '—';
  if (code.startsWith('Key') && code.length === 4) return code.slice(3);
  if (code.startsWith('Digit') && code.length === 6) return code.slice(5);
  if (code === 'Space') return 'Space';
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'Shift';
  if (code === 'ControlLeft' || code === 'ControlRight') return 'Ctrl';
  if (code === 'AltLeft' || code === 'AltRight') return 'Alt';
  if (code === 'ArrowUp') return '↑';
  if (code === 'ArrowDown') return '↓';
  if (code === 'ArrowLeft') return '←';
  if (code === 'ArrowRight') return '→';
  if (code === 'Enter' || code === 'NumpadEnter') return 'Enter';
  if (code === 'Escape') return 'Esc';
  if (code === 'Backspace') return 'Back';
  if (code === 'Tab') return 'Tab';
  if (code === 'Minus') return '-';
  if (code === 'Equal') return '=';
  if (code === 'BracketLeft') return '[';
  if (code === 'BracketRight') return ']';
  if (code === 'Comma') return ',';
  if (code === 'Period') return '.';
  if (code === 'Slash') return '/';
  if (code === 'Semicolon') return ';';
  if (code === 'Quote') return "'";
  return code;
}

export function normalizeKeybinds(raw?: Partial<KeyBindings> | null): KeyBindings {
  const out: KeyBindings = { ...DEFAULT_KEYBINDS };
  if (!raw || typeof raw !== 'object') return out;
  for (const item of KEYBIND_LIST) {
    const val = raw[item.action];
    if (typeof val === 'string' && val.trim().length > 0) {
      out[item.action] = val.trim();
    }
  }
  return out;
}

export interface GameSettings {
  graphics: GraphicsQuality;
  touchMode: TouchMode;
  deviceMode: DeviceMode;
  fpsLimit: FpsLimit;
  chunkDistance: number; // 1 .. 10
  keybinds: KeyBindings;
  tvScale: boolean;
  tvDpad: boolean;
  sensitivity: number; // 0.4 .. 2.0
  autoJump: boolean;
  dayCycle: boolean;
  showFps: boolean;
  muted: boolean;
}

export const DEFAULT_SETTINGS: GameSettings = {
  graphics: 'low',
  touchMode: 'auto',
  deviceMode: 'auto',
  fpsLimit: 60,
  chunkDistance: 3,
  keybinds: { ...DEFAULT_KEYBINDS },
  tvScale: false,
  tvDpad: false,
  sensitivity: 1.0,
  autoJump: true,
  dayCycle: true,
  showFps: true,
  muted: false,
};

export function normalizeFpsLimit(raw: unknown): FpsLimit {
  const n = Number(raw);
  if (n === 120) return 120;
  if (n === 90) return 90;
  return 60;
}

export function clampChunkDistance(raw: unknown, fallback = 3): number {
  const n = Math.round(Number(raw));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(1, Math.min(10, n));
}

export function resolveDeviceProfile(
  mode: DeviceMode,
  autoIsTouch: boolean,
  autoIsTv: boolean,
): { isTv: boolean; isMobile: boolean; isPc: boolean } {
  if (mode === 'tv') return { isTv: true, isMobile: false, isPc: false };
  if (mode === 'mobile') return { isTv: false, isMobile: true, isPc: false };
  if (mode === 'pc') return { isTv: false, isMobile: false, isPc: true };
  if (autoIsTv) return { isTv: true, isMobile: false, isPc: false };
  if (autoIsTouch) return { isTv: false, isMobile: true, isPc: false };
  return { isTv: false, isMobile: false, isPc: true };
}

const TV_UA_RE =
  /Tizen|Web0S|webOS|SMART-TV|SmartTV|Smart-TV|Android TV|AndroidTV|GoogleTV|BRAVIA|AFT[A-Z]|HbbTV|NetCast|Viera|Aquos|Philips|Opera TV|Vewd|MiBOX|MiTV|SHIELD|TCL|Hisense|VIDAA|CrKey|Roku|InettvBrowser|Large Screen|Xbox|PlayStation|Nintendo/i;

export function detectTvDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  try {
    if (/[?&]tv=1(&|$)/.test(window.location.search || '')) return true;
  } catch {
    // Ignore restricted location access
  }
  return TV_UA_RE.test(navigator.userAgent || '');
}

export const BIOME_LABELS: Record<BiomePreset, { name: string; desc: string }> = {
  random: { name: 'Ngẫu nhiên', desc: 'Mỗi hạt giống tự chọn vùng đất khác nhau' },
  plains: { name: 'Đồng bằng', desc: 'Đồi cỏ xanh, sông uốn & làng dân làng' },
  forest: { name: 'Rừng sồi', desc: 'Rừng gỗ sồi rậm, bí ngô & hang sâu' },
  birch_forest: { name: 'Rừng bạch dương', desc: 'Gỗ bạch dương trắng sáng & thung lũng thoáng' },
  desert: { name: 'Sa mạc', desc: 'Cồn cát vàng rộng & đền kim tự tháp cổ' },
  mountains: { name: 'Núi tuyết', desc: 'Đỉnh núi cao phủ tuyết & mỏ ngọc lục bảo' },
  tundra: { name: 'Băng nguyên', desc: 'Đồng tuyết trải dài & hồ băng trong suốt' },
  highlands: { name: 'Cao nguyên đỏ', desc: 'Vách gạch đỏ bậc thang & giàu quặng vàng' },
  swamp: { name: 'Đầm Lầy Rêu', desc: 'Đất bùn, cây liễu rủ, bí ngô & nhiều Slime ban đêm' },
  jungle: { name: 'Rừng Nhiệt Đới', desc: 'Cây cổ thụ nhiều tầng, dây leo & Đền Rừng Cổ' },
  basalt_highlands: { name: 'Cao Nguyên Bazan', desc: 'Đá đen hiểm trở, giàu Sắt & Vàng, ít Kim cương lộ thiên' },
  taiga: { name: 'Rừng Thông Sương Mù', desc: 'Thông sẫm màu, sương nhẹ, sói hoang & nhà gỗ thợ săn' },
};

export const SIZE_LABELS: Record<WorldSize, { name: string; desc: string }> = {
  small: { name: '1.500 × 1.500m', desc: 'Rộng lớn · nhiều biome, mượt nhẹ' },
  medium: { name: '3.000 × 3.000m', desc: 'Khổng lồ · khám phá không lặp lại' },
};

export interface CraftIngredient {
  id: AssetId;
  count: number;
}

export interface CraftRecipe {
  key: string;
  out: { id: AssetId; tier?: ToolTier; count: number };
  inputs: CraftIngredient[];
  group: 'basic' | 'tool' | 'build';
}

export const CRAFT_RECIPES: readonly CraftRecipe[] = [
  // Basic
  { key: 'plank_oak', out: { id: 'oak_plank', count: 4 }, inputs: [{ id: 'oak_log', count: 1 }], group: 'basic' },
  { key: 'plank_birch', out: { id: 'oak_plank', count: 4 }, inputs: [{ id: 'birch_log', count: 1 }], group: 'basic' },
  { key: 'plank_spruce', out: { id: 'oak_plank', count: 4 }, inputs: [{ id: 'spruce_log', count: 1 }], group: 'basic' },
  { key: 'torch', out: { id: 'torch', count: 4 }, inputs: [{ id: 'coal_ore', count: 1 }, { id: 'oak_plank', count: 1 }], group: 'basic' },
  { key: 'crafting_table', out: { id: 'crafting_table', count: 1 }, inputs: [{ id: 'oak_plank', count: 4 }], group: 'basic' },
  { key: 'furnace', out: { id: 'furnace', count: 1 }, inputs: [{ id: 'cobblestone', count: 6 }], group: 'basic' },
  { key: 'chest', out: { id: 'chest', count: 1 }, inputs: [{ id: 'oak_plank', count: 6 }], group: 'basic' },
  { key: 'bed', out: { id: 'bed', count: 1 }, inputs: [{ id: 'oak_plank', count: 3 }, { id: 'leaves', count: 3 }], group: 'basic' },
  { key: 'bread', out: { id: 'bread', count: 2 }, inputs: [{ id: 'leaves', count: 3 }, { id: 'oak_plank', count: 1 }], group: 'basic' },
  { key: 'bow', out: { id: 'bow', count: 1 }, inputs: [{ id: 'oak_plank', count: 3 }, { id: 'leaves', count: 2 }], group: 'tool' },
  { key: 'shield', out: { id: 'shield', count: 1 }, inputs: [{ id: 'oak_plank', count: 4 }, { id: 'iron_ore', count: 2 }], group: 'tool' },

  // Tools across all 5 tiers
  { key: 'pick_wood', out: { id: 'pickaxe', tier: 'wood', count: 1 }, inputs: [{ id: 'oak_plank', count: 3 }], group: 'tool' },
  { key: 'axe_wood', out: { id: 'axe', tier: 'wood', count: 1 }, inputs: [{ id: 'oak_plank', count: 3 }], group: 'tool' },
  { key: 'sword_wood', out: { id: 'sword', tier: 'wood', count: 1 }, inputs: [{ id: 'oak_plank', count: 2 }], group: 'tool' },
  { key: 'shovel_wood', out: { id: 'shovel', tier: 'wood', count: 1 }, inputs: [{ id: 'oak_plank', count: 2 }], group: 'tool' },

  { key: 'pick_stone', out: { id: 'pickaxe', tier: 'stone', count: 1 }, inputs: [{ id: 'cobblestone', count: 3 }, { id: 'oak_plank', count: 1 }], group: 'tool' },
  { key: 'axe_stone', out: { id: 'axe', tier: 'stone', count: 1 }, inputs: [{ id: 'cobblestone', count: 3 }, { id: 'oak_plank', count: 1 }], group: 'tool' },
  { key: 'sword_stone', out: { id: 'sword', tier: 'stone', count: 1 }, inputs: [{ id: 'cobblestone', count: 2 }, { id: 'oak_plank', count: 1 }], group: 'tool' },
  { key: 'shovel_stone', out: { id: 'shovel', tier: 'stone', count: 1 }, inputs: [{ id: 'cobblestone', count: 1 }, { id: 'oak_plank', count: 2 }], group: 'tool' },

  { key: 'pick_iron', out: { id: 'pickaxe', tier: 'iron', count: 1 }, inputs: [{ id: 'iron_ore', count: 3 }, { id: 'oak_plank', count: 1 }], group: 'tool' },
  { key: 'axe_iron', out: { id: 'axe', tier: 'iron', count: 1 }, inputs: [{ id: 'iron_ore', count: 3 }, { id: 'oak_plank', count: 1 }], group: 'tool' },
  { key: 'sword_iron', out: { id: 'sword', tier: 'iron', count: 1 }, inputs: [{ id: 'iron_ore', count: 2 }, { id: 'oak_plank', count: 1 }], group: 'tool' },

  { key: 'pick_gold', out: { id: 'pickaxe', tier: 'gold', count: 1 }, inputs: [{ id: 'gold_ore', count: 3 }, { id: 'oak_plank', count: 1 }], group: 'tool' },
  { key: 'sword_gold', out: { id: 'sword', tier: 'gold', count: 1 }, inputs: [{ id: 'gold_ore', count: 2 }, { id: 'oak_plank', count: 1 }], group: 'tool' },

  { key: 'pick_diamond', out: { id: 'pickaxe', tier: 'diamond', count: 1 }, inputs: [{ id: 'diamond_ore', count: 3 }, { id: 'oak_plank', count: 1 }], group: 'tool' },
  { key: 'sword_diamond', out: { id: 'sword', tier: 'diamond', count: 1 }, inputs: [{ id: 'diamond_ore', count: 2 }, { id: 'oak_plank', count: 1 }], group: 'tool' },

  // Building blocks
  { key: 'stone_brick', out: { id: 'stone_brick', count: 4 }, inputs: [{ id: 'cobblestone', count: 4 }], group: 'build' },
  { key: 'mossy_stone_brick', out: { id: 'mossy_stone_brick', count: 4 }, inputs: [{ id: 'stone_brick', count: 2 }, { id: 'leaves', count: 2 }], group: 'build' },
  { key: 'brick', out: { id: 'brick', count: 4 }, inputs: [{ id: 'dirt', count: 2 }, { id: 'cobblestone', count: 2 }], group: 'build' },
  { key: 'glass', out: { id: 'glass', count: 4 }, inputs: [{ id: 'sand', count: 4 }], group: 'build' },
  { key: 'bookshelf', out: { id: 'bookshelf', count: 1 }, inputs: [{ id: 'oak_plank', count: 4 }], group: 'build' },
  { key: 'tnt', out: { id: 'tnt', count: 2 }, inputs: [{ id: 'sand', count: 2 }, { id: 'coal_ore', count: 2 }], group: 'build' },
];

export interface SmeltRecipe {
  key: string;
  inputId: AssetId;
  outputId: AssetId;
  outputCount: number;
  durationSec: number;
  label: string;
}

export const SMELT_RECIPES: readonly SmeltRecipe[] = [
  { key: 'cobble_stone', inputId: 'cobblestone', outputId: 'stone', outputCount: 1, durationSec: 2.5, label: 'Đá Cuội → Đá' },
  { key: 'sand_glass', inputId: 'sand', outputId: 'glass', outputCount: 1, durationSec: 2.2, label: 'Cát → Kính' },
  { key: 'oak_coal', inputId: 'oak_log', outputId: 'coal_ore', outputCount: 2, durationSec: 2.8, label: 'Gỗ Sồi → Than ×2' },
  { key: 'birch_coal', inputId: 'birch_log', outputId: 'coal_ore', outputCount: 2, durationSec: 2.8, label: 'Bạch Dương → Than ×2' },
  { key: 'spruce_coal', inputId: 'spruce_log', outputId: 'coal_ore', outputCount: 2, durationSec: 2.8, label: 'Gỗ Thông → Than ×2' },
  { key: 'stone_brick_smelt', inputId: 'stone', outputId: 'stone_brick', outputCount: 2, durationSec: 2.2, label: 'Đá → Gạch Đá ×2' },
  { key: 'dirt_brick', inputId: 'dirt', outputId: 'brick', outputCount: 1, durationSec: 2.6, label: 'Đất → Gạch Đỏ' },
  { key: 'leaves_bread', inputId: 'leaves', outputId: 'bread', outputCount: 1, durationSec: 2.4, label: 'Lá Cây → Bánh Mì' },
  { key: 'apple_potion', inputId: 'apple', outputId: 'potion', outputCount: 1, durationSec: 3.2, label: 'Táo → Thuốc Hồi Máu' },
];

export const FUEL_VALUES: Readonly<Partial<Record<AssetId, number>>> = {
  coal_ore: 8,
  oak_log: 3,
  birch_log: 3,
  spruce_log: 3,
  oak_plank: 2,
};

export interface FurnaceState {
  recipeKey: string | null;
  queuedCount: number;
  fuelUnits: number;
  progress: number; // 0..1
  outputId: AssetId | null;
  outputCount: number;
}

export function createInitialFurnaceState(): FurnaceState {
  return {
    recipeKey: null,
    queuedCount: 0,
    fuelUnits: 0,
    progress: 0,
    outputId: null,
    outputCount: 0,
  };
}

export function cloneFurnaceState(state: FurnaceState): FurnaceState {
  return {
    recipeKey: state.recipeKey,
    queuedCount: state.queuedCount,
    fuelUnits: state.fuelUnits,
    progress: state.progress,
    outputId: state.outputId,
    outputCount: state.outputCount,
  };
}

export function stepFurnace(
  state: FurnaceState,
  dt: number,
): { completed: boolean; outputId: AssetId | null; outputCount: number } {
  if (!state.recipeKey || state.queuedCount <= 0 || state.fuelUnits <= 0) {
    return { completed: false, outputId: null, outputCount: 0 };
  }
  const recipe = SMELT_RECIPES.find((r) => r.key === state.recipeKey);
  if (!recipe) {
    state.recipeKey = null;
    state.queuedCount = 0;
    state.progress = 0;
    return { completed: false, outputId: null, outputCount: 0 };
  }
  if (state.outputId && state.outputId !== recipe.outputId && state.outputCount > 0) {
    return { completed: false, outputId: null, outputCount: 0 };
  }
  state.progress += dt / recipe.durationSec;
  if (state.progress >= 1) {
    state.progress = 0;
    state.queuedCount = Math.max(0, state.queuedCount - 1);
    state.fuelUnits = Math.max(0, state.fuelUnits - 1);
    state.outputId = recipe.outputId;
    state.outputCount += recipe.outputCount;
    if (state.queuedCount <= 0) {
      state.recipeKey = null;
    }
    return { completed: true, outputId: recipe.outputId, outputCount: recipe.outputCount };
  }
  return { completed: false, outputId: null, outputCount: 0 };
}

export function makeRandomSeedText(): string {
  const n = Math.floor(1000000 + Math.random() * 8999999) ^ (Date.now() & 0xffff);
  return String(Math.abs(n) + 100000);
}

export function pickRandomBiome(): BiomePreset {
  return 'random';
}

export const HOTBAR_SIZE = 9;

export function getSlotDisplayName(slot: InventorySlot | null): string {
  if (!slot) return '';
  if (isToolId(slot.id)) {
    return getToolDisplayName(slot.id, slot.tier ?? 'wood');
  }
  return ASSET_MAP[slot.id].name;
}

export function createStarterInventory(mode: SurvivalMode): {
  hotbar: Array<InventorySlot | null>;
  bag: InventorySlot[];
} {
  if (mode === 'creative') {
    const hotbar: Array<InventorySlot | null> = [
      createToolSlot('pickaxe', 'diamond'),
      createToolSlot('sword', 'diamond'),
      { id: 'grass', count: 64 },
      { id: 'oak_plank', count: 64 },
      { id: 'stone_brick', count: 64 },
      { id: 'brick', count: 64 },
      { id: 'glass', count: 64 },
      { id: 'torch', count: 64 },
      { id: 'tnt', count: 16 },
    ];
    const bag: InventorySlot[] = [
      ...BLOCK_LIST.map((b) => ({ id: b.id as AssetId, count: 64 })),
      { id: 'torch', count: 64 },
      { id: 'bed', count: 16 },
      { id: 'bow', count: 1 },
      { id: 'shield', count: 1 },
      { id: 'apple', count: 16 },
      { id: 'bread', count: 16 },
      { id: 'potion', count: 8 },
      createToolSlot('pickaxe', 'wood'),
      createToolSlot('axe', 'wood'),
      createToolSlot('pickaxe', 'stone'),
      createToolSlot('axe', 'stone'),
      createToolSlot('shovel', 'stone'),
      createToolSlot('pickaxe', 'iron'),
      createToolSlot('axe', 'iron'),
      createToolSlot('sword', 'iron'),
      createToolSlot('pickaxe', 'gold'),
      createToolSlot('sword', 'gold'),
      createToolSlot('axe', 'diamond'),
      createToolSlot('shovel', 'diamond'),
    ];
    return { hotbar, bag };
  }

  // True survival: start empty-handed and gather wood/stone to craft your own gear!
  return { hotbar: new Array<InventorySlot | null>(HOTBAR_SIZE).fill(null), bag: [] };
}

export function countItem(
  hotbar: Array<InventorySlot | null>,
  bag: InventorySlot[],
  id: AssetId,
): number {
  let total = 0;
  for (const s of hotbar) if (s && s.id === id) total += s.count;
  for (const s of bag) if (s.id === id) total += s.count;
  return total;
}

export function addItemToInventory(
  hotbar: Array<InventorySlot | null>,
  bag: InventorySlot[],
  id: AssetId,
  count: number,
  tier?: ToolTier,
): void {
  const stackable = !isToolId(id);
  if (stackable) {
    for (const s of hotbar) {
      if (s && s.id === id) {
        s.count += count;
        return;
      }
    }
    for (const s of bag) {
      if (s.id === id) {
        s.count += count;
        return;
      }
    }
  }
  const newSlot: InventorySlot = isToolId(id)
    ? createToolSlot(id, tier ?? 'wood')
    : { id, tier, count };
  const emptyIdx = hotbar.findIndex((s) => s === null);
  if (emptyIdx !== -1) {
    hotbar[emptyIdx] = newSlot;
    return;
  }
  bag.push(newSlot);
}

export function consumeItemFromInventory(
  hotbar: Array<InventorySlot | null>,
  bag: InventorySlot[],
  id: AssetId,
  amount: number,
): boolean {
  if (countItem(hotbar, bag, id) < amount) return false;
  let rem = amount;
  for (let i = bag.length - 1; i >= 0 && rem > 0; i--) {
    if (bag[i].id === id) {
      const take = Math.min(rem, bag[i].count);
      bag[i].count -= take;
      rem -= take;
      if (bag[i].count <= 0) bag.splice(i, 1);
    }
  }
  for (let i = 0; i < hotbar.length && rem > 0; i++) {
    const s = hotbar[i];
    if (s && s.id === id) {
      const take = Math.min(rem, s.count);
      s.count -= take;
      rem -= take;
      if (s.count <= 0) hotbar[i] = null;
    }
  }
  return true;
}

export function addSlotToContainer(list: InventorySlot[], slot: InventorySlot): void {
  const stackable = !isToolId(slot.id);
  if (stackable) {
    for (const existing of list) {
      if (existing.id === slot.id) {
        existing.count += slot.count;
        return;
      }
    }
  }
  list.push(normalizeSlotDurability({ ...slot }));
}

export function addSlotToInventory(
  hotbar: Array<InventorySlot | null>,
  bag: InventorySlot[],
  slot: InventorySlot,
): void {
  const stackable = !isToolId(slot.id);
  if (stackable) {
    addItemToInventory(hotbar, bag, slot.id, slot.count, slot.tier);
    return;
  }
  const copy = normalizeSlotDurability({ ...slot });
  const emptyIdx = hotbar.findIndex((s) => s === null);
  if (emptyIdx !== -1) {
    hotbar[emptyIdx] = copy;
    return;
  }
  bag.push(copy);
}

export function dropItemFromHotbar(
  hotbar: Array<InventorySlot | null>,
  slotIdx: number,
  amount: 'one' | 'all' = 'one',
): InventorySlot | null {
  if (slotIdx < 0 || slotIdx >= hotbar.length) return null;
  const cur = hotbar[slotIdx];
  if (!cur) return null;
  const take = amount === 'all' || isToolId(cur.id) ? cur.count : 1;
  const dropped: InventorySlot = { ...cur, count: take };
  cur.count -= take;
  if (cur.count <= 0) {
    hotbar[slotIdx] = null;
  }
  return dropped;
}

export function dropItemFromBag(
  bag: InventorySlot[],
  bagIdx: number,
  amount: 'one' | 'all' = 'one',
): InventorySlot | null {
  if (bagIdx < 0 || bagIdx >= bag.length) return null;
  const cur = bag[bagIdx];
  if (!cur) return null;
  const take = amount === 'all' || isToolId(cur.id) ? cur.count : 1;
  const dropped: InventorySlot = { ...cur, count: take };
  cur.count -= take;
  if (cur.count <= 0) {
    bag.splice(bagIdx, 1);
  }
  return dropped;
}

export function depositSlotToChest(
  hotbar: Array<InventorySlot | null>,
  bag: InventorySlot[],
  chestItems: InventorySlot[],
  source: 'hotbar' | 'bag',
  index: number,
  amount: 'one' | 'all' = 'one',
): InventorySlot | null {
  const taken =
    source === 'hotbar'
      ? dropItemFromHotbar(hotbar, index, amount)
      : dropItemFromBag(bag, index, amount);
  if (!taken) return null;
  addSlotToContainer(chestItems, taken);
  return taken;
}

export function withdrawSlotFromChest(
  hotbar: Array<InventorySlot | null>,
  bag: InventorySlot[],
  chestItems: InventorySlot[],
  chestIndex: number,
  amount: 'one' | 'all' = 'one',
): InventorySlot | null {
  const taken = dropItemFromBag(chestItems, chestIndex, amount);
  if (!taken) return null;
  addSlotToInventory(hotbar, bag, taken);
  return taken;
}

export function canCraftRecipe(
  recipe: CraftRecipe,
  hotbar: Array<InventorySlot | null>,
  bag: InventorySlot[],
  mode: SurvivalMode,
): boolean {
  if (mode === 'creative') return true;
  return recipe.inputs.every((inp) => countItem(hotbar, bag, inp.id) >= inp.count);
}

export function craftRecipe(
  recipe: CraftRecipe,
  hotbar: Array<InventorySlot | null>,
  bag: InventorySlot[],
  mode: SurvivalMode,
): boolean {
  if (!canCraftRecipe(recipe, hotbar, bag, mode)) return false;
  if (mode === 'survival') {
    for (const inp of recipe.inputs) {
      consumeItemFromInventory(hotbar, bag, inp.id, inp.count);
    }
  }
  addItemToInventory(hotbar, bag, recipe.out.id, recipe.out.count, recipe.out.tier);
  return true;
}

export function voxelDropItem(voxel: number): AssetId | null {
  if (isTorchVoxel(voxel)) return 'torch';
  if (voxel === VOXEL_BED) return 'bed';
  const b = VOXEL_TO_BLOCK[voxel];
  if (!b) return null;
  if (b === 'grass') return 'dirt';
  if (b === 'stone') return 'cobblestone';
  return b;
}

const TIER_SPEED: Record<ToolTier, number> = {
  wood: 2.0,
  stone: 3.1,
  iron: 4.5,
  gold: 5.6,
  diamond: 7.4,
};

const TIER_DAMAGE: Record<ToolTier, number> = {
  wood: 4,
  stone: 5,
  iron: 6,
  gold: 6,
  diamond: 8,
};

export function getAttackDamage(held: InventorySlot | null): number {
  if (!held || !isToolId(held.id)) return 2;
  const base = TIER_DAMAGE[held.tier ?? 'wood'];
  return held.id === 'sword' ? base + 2 : held.id === 'axe' ? base + 1 : base;
}

export function getPreferredTool(voxel: number): ToolId | null {
  if (voxel === VOXEL_BED) return 'axe';
  const id = VOXEL_TO_BLOCK[voxel];
  if (!id) return null;
  const stoneLike: BlockId[] = [
    'stone', 'cobblestone', 'stone_brick', 'mossy_stone_brick', 'brick', 'furnace', 'basalt',
    'coal_ore', 'iron_ore', 'gold_ore', 'diamond_ore', 'emerald_ore',
  ];
  const woodLike: BlockId[] = [
    'oak_log', 'birch_log', 'spruce_log', 'oak_plank', 'crafting_table', 'chest', 'bookshelf', 'pumpkin',
  ];
  const earthLike: BlockId[] = ['grass', 'dirt', 'mud', 'sand', 'snow'];
  if (stoneLike.includes(id)) return 'pickaxe';
  if (woodLike.includes(id)) return 'axe';
  if (earthLike.includes(id)) return 'shovel';
  return null;
}

export function getBlockBreakTime(
  voxel: number,
  held: InventorySlot | null,
  mode: SurvivalMode,
): number {
  if (mode === 'creative') return 0.06;
  if (isTorchVoxel(voxel)) return 0.08;
  if (voxel === VOXEL_BED) return 0.28;
  const id = VOXEL_TO_BLOCK[voxel];
  if (!id) return 999;

  let hardness = 0.72;
  const preferred = getPreferredTool(voxel);

  if (preferred === 'pickaxe') {
    hardness =
      id === 'diamond_ore' || id === 'emerald_ore'
        ? 3.2
        : id === 'gold_ore'
          ? 2.5
          : id === 'iron_ore' || id === 'furnace' || id === 'basalt'
            ? 2.1
            : id === 'stone_brick' || id === 'mossy_stone_brick' || id === 'brick' || id === 'cobblestone'
              ? 1.9
              : 1.6;
  } else if (preferred === 'axe') {
    hardness = id === 'chest' || id === 'crafting_table' ? 1.45 : 1.15;
  } else if (preferred === 'shovel') {
    hardness = id === 'mud' ? 0.65 : 0.58;
  } else if (id === 'leaves' || id === 'glass' || id === 'tnt') {
    hardness = 0.24;
  }

  let mult = 1;
  if (held && isToolId(held.id) && held.id === preferred) {
    mult = TIER_SPEED[held.tier ?? 'wood'];
  } else if (preferred === 'pickaxe') {
    // Mining stone/ore bare-handed or with wrong tool is noticeably slower
    mult = 0.52;
  }
  return Math.max(0.14, hardness / mult);
}

export function getFoodRestore(id: AssetId): { hp: number; hunger: number } | null {
  if (id === 'apple') return { hp: 2, hunger: 4 };
  if (id === 'bread') return { hp: 3, hunger: 6 };
  if (id === 'potion') return { hp: 8, hunger: 1 };
  return null;
}

export function isPlaceableItem(id: AssetId): boolean {
  return id === 'torch' || id === 'bed' || isBlockId(id);
}

export function generateChestLoot(
  seed: number,
  kind: WorldStructureMarker['kind'] | 'default' = 'default',
): Array<{ id: AssetId; count: number }> {
  const table =
    kind === 'jungle_temple' ||
    kind === 'dungeon' ||
    kind === 'witch_hut' ||
    kind === 'outpost' ||
    kind === 'desert_oasis'
      ? STRUCTURE_LOOT_TABLES[kind]
      : STRUCTURE_LOOT_TABLES.default;
  const pick = Math.abs(seed) % table.length;
  return table[pick].map((item) => ({ id: item.id, count: item.count }));
}

// =============================================================================
// localStorage Persistence (offline-safe & GitHub Pages-safe)
// =============================================================================
const WORLDS_KEY = 'terrablock_worlds_v1';
const SETTINGS_KEY = 'terrablock_settings_v1';

function safeStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function createWorldRecord(params: {
  name: string;
  seedText: string;
  mode: SurvivalMode;
  biome: BiomePreset;
  size: WorldSize;
  caves: boolean;
  structures: boolean;
}): SavedWorldRecord {
  const now = Date.now();
  const cleanName = params.name.trim() || 'Thế Giới Mới';
  const seedText = params.seedText.trim() || String((now % 89999) + 10000);
  const seed = hashSeedString(seedText);
  const inv = createStarterInventory(params.mode);
  return {
    id: `w_${now.toString(36)}_${Math.floor(Math.random() * 9999).toString(36)}`,
    name: cleanName,
    seed,
    seedText,
    mode: params.mode,
    biome: params.biome,
    size: params.size,
    caves: params.caves,
    structures: params.structures,
    createdAt: now,
    updatedAt: now,
    dayCount: 1,
    timeOfDay: 0.27, // Bright morning at start of the 5-minute daylight half
    blocksMined: 0,
    mobsDefeated: 0,
    player: { x: 0, y: -1, z: 0, yaw: 0.14, pitch: -0.06, hp: 20, hunger: 20 },
    bedSpawn: null,
    hotbar: inv.hotbar,
    bag: inv.bag,
    edits: {},
    openedChests: [],
    playerChests: {},
    furnace: createInitialFurnaceState(),
  };
}

export function listSavedWorlds(): SavedWorldRecord[] {
  const st = safeStorage();
  if (!st) return [];
  try {
    const raw = st.getItem(WORLDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as SavedWorldRecord[])
      .map((w) => {
        const cleanChests: Record<string, InventorySlot[]> = {};
        if (w.playerChests && typeof w.playerChests === 'object') {
          for (const [k, items] of Object.entries(w.playerChests)) {
            if (Array.isArray(items)) {
              cleanChests[k] = items.map((s) => normalizeSlotDurability(s));
            }
          }
        }
        return {
          ...w,
          biome: w.biome in BIOME_LABELS ? w.biome : 'random',
          bedSpawn: w.bedSpawn ?? null,
          playerChests: cleanChests,
          hotbar: Array.isArray(w.hotbar)
            ? w.hotbar.map((s) => (s ? normalizeSlotDurability(s) : null))
            : [],
          bag: Array.isArray(w.bag) ? w.bag.map((s) => normalizeSlotDurability(s)) : [],
        };
      })
      .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
  } catch {
    return [];
  }
}

export function saveWorldRecord(record: SavedWorldRecord): SavedWorldRecord[] {
  const list = listSavedWorlds().filter((w) => w.id !== record.id);
  const updated: SavedWorldRecord = { ...record, updatedAt: Date.now() };
  list.unshift(updated);
  const trimmed = list.slice(0, 12);
  const st = safeStorage();
  if (st) {
    try {
      st.setItem(WORLDS_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignore quota errors gracefully
    }
  }
  return trimmed;
}

export function deleteWorldRecord(id: string): SavedWorldRecord[] {
  const list = listSavedWorlds().filter((w) => w.id !== id);
  const st = safeStorage();
  if (st) {
    try {
      st.setItem(WORLDS_KEY, JSON.stringify(list));
    } catch {
      // Ignore quota errors
    }
  }
  return list;
}

export function loadSettings(): GameSettings {
  const isTv = detectTvDevice();
  const base: GameSettings = isTv
    ? {
        ...DEFAULT_SETTINGS,
        tvScale: true,
        tvDpad: true,
        graphics: 'low',
        chunkDistance: 2,
        keybinds: { ...DEFAULT_KEYBINDS },
      }
    : { ...DEFAULT_SETTINGS, keybinds: { ...DEFAULT_KEYBINDS } };
  const st = safeStorage();
  if (!st) return base;
  try {
    const raw = st.getItem(SETTINGS_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const dm: DeviceMode =
      parsed.deviceMode === 'mobile' ||
      parsed.deviceMode === 'tv' ||
      parsed.deviceMode === 'pc' ||
      parsed.deviceMode === 'auto'
        ? parsed.deviceMode
        : 'auto';
    return {
      ...base,
      ...parsed,
      deviceMode: dm,
      fpsLimit: normalizeFpsLimit(parsed.fpsLimit ?? base.fpsLimit),
      chunkDistance: clampChunkDistance(parsed.chunkDistance ?? base.chunkDistance, base.chunkDistance),
      keybinds: normalizeKeybinds(parsed.keybinds),
      sensitivity: Math.max(0.4, Math.min(2.0, Number(parsed.sensitivity ?? 1.0))),
      showFps: typeof parsed.showFps === 'boolean' ? parsed.showFps : true,
    };
  } catch {
    return base;
  }
}

export function saveSettings(settings: GameSettings): void {
  const st = safeStorage();
  if (!st) return;
  try {
    st.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}
