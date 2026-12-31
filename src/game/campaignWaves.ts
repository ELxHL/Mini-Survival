import type { PixelEnemyKey } from './pixelSprites';

export type StoryChapterId = 'plains' | 'river-valley' | 'highland-fortress';

export interface WaveSpawnGroup {
  enemyKey: PixelEnemyKey;
  count: number;
  interval: number; // seconds between spawns
  hpMult: number;
  speedMult: number;
  rewardGold: number;
  isBoss?: boolean;
  bossName?: string;
}

export interface WaveDef {
  waveNumber: number; // 1-based
  title: string;
  groups: WaveSpawnGroup[];
}

export interface StageWavePlan {
  stage: number;
  chapterId: StoryChapterId;
  chapterName: string;
  storyIntro: string;
  victoryEpilogue: string;
  startingGold: number;
  maxHp: number;
  isBossStage: boolean;
  bossTitle?: string;
  waves: WaveDef[];
}

export interface EnemyArchetypeStats {
  key: PixelEnemyKey;
  label: string;
  baseHp: number;
  baseSpeed: number; // lane progress per second
  baseReward: number;
  hpDamage: number; // damage to player flag HP on breach
}

export const ENEMY_ARCHETYPES: Record<PixelEnemyKey, EnemyArchetypeStats> = {
  coral: {
    key: 'coral',
    label: 'Slime Đỏ',
    baseHp: 82,
    baseSpeed: 0.066,
    baseReward: 12,
    hpDamage: 1,
  },
  amber: {
    key: 'amber',
    label: 'Goblin Do Thám',
    baseHp: 64,
    baseSpeed: 0.092,
    baseReward: 14,
    hpDamage: 1,
  },
  boar: {
    key: 'boar',
    label: 'Heo Rừng Hoang',
    baseHp: 118,
    baseSpeed: 0.082,
    baseReward: 18,
    hpDamage: 2,
  },
  shaman: {
    key: 'shaman',
    label: 'Pháp Sư Rừng',
    baseHp: 105,
    baseSpeed: 0.068,
    baseReward: 20,
    hpDamage: 2,
  },
  lizard: {
    key: 'lizard',
    label: 'Thằn Lằn Đầm Lầy',
    baseHp: 145,
    baseSpeed: 0.086,
    baseReward: 22,
    hpDamage: 2,
  },
  teal: {
    key: 'teal',
    label: 'Orc Bọc Thép',
    baseHp: 195,
    baseSpeed: 0.056,
    baseReward: 24,
    hpDamage: 2,
  },
  troll: {
    key: 'troll',
    label: 'Quỷ Sông Rêu',
    baseHp: 280,
    baseSpeed: 0.048,
    baseReward: 32,
    hpDamage: 3,
  },
  knight: {
    key: 'knight',
    label: 'Kỵ Sĩ Hắc Thiết',
    baseHp: 290,
    baseSpeed: 0.06,
    baseReward: 34,
    hpDamage: 3,
  },
  violet: {
    key: 'violet',
    label: 'Golem Cổ Đại',
    baseHp: 350,
    baseSpeed: 0.044,
    baseReward: 38,
    hpDamage: 3,
  },
  wyvern: {
    key: 'wyvern',
    label: 'Quỷ Dung Nham',
    baseHp: 245,
    baseSpeed: 0.084,
    baseReward: 36,
    hpDamage: 3,
  },
};

export const STARS_STORAGE_KEY = 'td_pixel_stage_stars_v1';
export const WAVE_CALL_COOLDOWN_SEC = 20;

export function getStoryChapter(stage: number): {
  id: StoryChapterId;
  name: string;
  intro: string;
  epilogue: string;
} {
  if (stage <= 16) {
    return {
      id: 'plains',
      name: 'Đồng Xanh',
      intro: 'Bầy Slime Đỏ, Goblin và thú rừng đang tràn vào ngôi làng Đồng Xanh yên bình.',
      epilogue: 'Con đường làng đã sạch bóng giặc! Dân làng reo hò mở cổng tiến về Thung Lũng Sông.',
    };
  }
  if (stage <= 34) {
    return {
      id: 'river-valley',
      name: 'Thung Lũng Sông',
      intro: 'Thằn Lằn Đầm Lầy, Orc Bọc Thép và Quỷ Sông đang vượt cầu gỗ đánh chiếm Thung Lũng Sông.',
      epilogue: 'Những cây cầu gỗ đã được giữ vững! Ánh lửa chiến dịch hướng lên Cao Nguyên Pháo Đài.',
    };
  }
  if (stage === 50) {
    return {
      id: 'highland-fortress',
      name: 'Cao Nguyên Pháo Đài',
      intro: 'Trận quyết chiến cuối cùng! Golem Cổ Ngữ cùng Quỷ Dung Nham dẫn đại quân tấn công thành trì.',
      epilogue: 'ĐẠI THẮNG! Golem Cổ Ngữ đã gục ngã, cả vương quốc từ Đồng Xanh đến Pháo Đài lại thanh bình!',
    };
  }
  return {
    id: 'highland-fortress',
    name: 'Cao Nguyên Pháo Đài',
    intro: 'Kỵ Sĩ Hắc Thiết, Quỷ Dung Nham và Golem Cổ Đại đang công phá Cao Nguyên Pháo Đài.',
    epilogue: 'Pháo đài đá vẫn đứng vững trước đợt công kích dữ dội! Tiến bước tới chiến thắng cuối cùng.',
  };
}

function getBossMeta(stage: number): { key: PixelEnemyKey; name: string } | null {
  switch (stage) {
    case 10:
      return { key: 'shaman', name: 'Đại Pháp Sư Rừng' };
    case 20:
      return { key: 'teal', name: 'Orc Thủ Lĩnh Cầu Đá' };
    case 30:
      return { key: 'troll', name: 'Vua Quỷ Sông Rêu' };
    case 40:
      return { key: 'knight', name: 'Đại Kỵ Sĩ Hắc Thiết' };
    case 50:
      return { key: 'violet', name: 'Golem Đá Cổ Ngữ Tối Thượng' };
    default:
      return null;
  }
}

/**
 * Deterministic story-aligned wave rosters for ALL 50 campaign stages with progressively
 * unlocked monster species per zone:
 * - Stages 1..16 (Đồng Xanh): Slime Đỏ -> Goblin -> Heo Rừng (4+) -> Pháp Sư Rừng (8+)
 * - Stages 17..34 (Thung Lũng Sông): Thằn Lằn Đầm Lầy (17+) -> Orc Bọc Thép -> Quỷ Sông Rêu (23+)
 * - Stages 35..50 (Cao Nguyên Pháo Đài): Kỵ Sĩ Hắc Thiết (35+) -> Golem Cổ Đại -> Quỷ Dung Nham (39+)
 */
export function getStageWavePlan(rawStage: number): StageWavePlan {
  const stage = Math.max(1, Math.min(50, Math.round(rawStage)));
  const chapter = getStoryChapter(stage);
  const bossMeta = getBossMeta(stage);

  let waveCount: number;
  if (stage <= 16) {
    waveCount = stage <= 3 ? 3 : stage <= 9 ? 4 : 5;
  } else if (stage <= 34) {
    waveCount = stage <= 21 ? 5 : stage <= 28 ? 6 : 7;
  } else {
    waveCount = stage <= 39 ? 6 : stage <= 45 ? 7 : 8;
  }

  // Balanced starting gold so players can place 2-3 tactical Common towers & upgrade over waves
  const startingGold =
    stage === 1
      ? 230
      : stage <= 16
        ? 230 + (stage - 1) * 14
        : stage <= 34
          ? 390 + (stage - 17) * 16
          : 580 + (stage - 35) * 20;

  // Balanced enemy HP curve: tactical with Common/Uncommon, brisk & satisfying with Rare/Epic/Legendary
  const hpScaleBase =
    stage <= 16
      ? 1.0 + (stage - 1) * 0.05
      : stage <= 34
        ? 1.38 + (stage - 17) * 0.055
        : 1.95 + (stage - 35) * 0.065;
  const speedScaleBase =
    stage <= 16
      ? 0.96 + (stage - 1) * 0.01
      : stage <= 34
        ? 1.02 + (stage - 17) * 0.008
        : 1.06 + (stage - 35) * 0.008;

  const waves: WaveDef[] = [];

  for (let w = 1; w <= waveCount; w++) {
    const waveFrac = w / waveCount;
    const hpMult = Number((hpScaleBase * (1 + (w - 1) * 0.11)).toFixed(2));
    const speedMult = Number((speedScaleBase * (1 + (w - 1) * 0.02)).toFixed(2));
    const groups: WaveSpawnGroup[] = [];
    let title = `Đợt ${w}`;

    if (chapter.id === 'plains') {
      const slimeCount = 4 + Math.floor(stage / 4) + w;
      const goblinCount = 2 + Math.floor(stage / 5) + Math.max(0, w - 1);
      const boarCount = Math.max(2, 1 + Math.floor((stage - 3) / 3) + Math.floor(w * 0.5));
      const shamanCount = Math.max(2, Math.floor((stage - 6) / 3) + Math.floor(w * 0.4));

      if (w === 1) {
        const firstKey: PixelEnemyKey = stage >= 8 ? 'boar' : stage === 1 ? 'amber' : 'coral';
        title =
          firstKey === 'boar'
            ? 'Heo Rừng do thám'
            : firstKey === 'amber'
              ? 'Goblin do thám'
              : 'Slime do thám';
        groups.push({
          enemyKey: firstKey,
          count: firstKey === 'boar' ? boarCount + 1 : firstKey === 'amber' ? Math.max(5, goblinCount + 3) : slimeCount,
          interval: 1.12,
          hpMult,
          speedMult,
          rewardGold: ENEMY_ARCHETYPES[firstKey].baseReward,
        });
      } else if (stage >= 8 && w === waveCount) {
        title = bossMeta ? bossMeta.name : 'Pháp Sư Rừng & Bầy Thú';
        groups.push({
          enemyKey: 'boar',
          count: boarCount + 1,
          interval: 0.95,
          hpMult,
          speedMult,
          rewardGold: ENEMY_ARCHETYPES.boar.baseReward,
        });
        groups.push({
          enemyKey: 'shaman',
          count: shamanCount + 1,
          interval: 1.05,
          hpMult,
          speedMult,
          rewardGold: ENEMY_ARCHETYPES.shaman.baseReward,
        });
      } else if (stage >= 4 && w % 2 === 0) {
        title = stage >= 8 && w >= 3 ? 'Pháp Sư Rừng triệu hồi' : 'Heo Rừng phá rào';
        groups.push({
          enemyKey: 'boar',
          count: boarCount,
          interval: 1.0,
          hpMult,
          speedMult,
          rewardGold: ENEMY_ARCHETYPES.boar.baseReward,
        });
        groups.push({
          enemyKey: stage >= 8 && w >= 3 ? 'shaman' : 'amber',
          count: stage >= 8 && w >= 3 ? shamanCount : goblinCount,
          interval: 0.95,
          hpMult,
          speedMult,
          rewardGold: ENEMY_ARCHETYPES[stage >= 8 && w >= 3 ? 'shaman' : 'amber'].baseReward,
        });
      } else {
        title = w === waveCount ? 'Tràn bờ Đồng Xanh' : 'Bầy Slime & Goblin';
        groups.push({
          enemyKey: 'coral',
          count: Math.max(3, slimeCount - 1),
          interval: 1.05,
          hpMult,
          speedMult,
          rewardGold: ENEMY_ARCHETYPES.coral.baseReward,
        });
        if (stage >= 2 || w >= 2) {
          groups.push({
            enemyKey: 'amber',
            count: goblinCount,
            interval: 0.92,
            hpMult,
            speedMult,
            rewardGold: ENEMY_ARCHETYPES.amber.baseReward,
          });
        }
      }
    } else if (chapter.id === 'river-valley') {
      const lizardCount = 3 + Math.floor((stage - 16) / 4) + Math.floor(w * 0.7);
      const orcCount = 2 + Math.floor((stage - 16) / 5) + Math.floor(w * 0.65);
      const trollCount = Math.max(2, Math.floor((stage - 21) / 4) + Math.floor(w * 0.45));

      if (w === 1) {
        title = 'Thằn Lằn đổ bộ ven sông';
        groups.push({
          enemyKey: 'lizard',
          count: lizardCount + 1,
          interval: 0.88,
          hpMult,
          speedMult,
          rewardGold: ENEMY_ARCHETYPES.lizard.baseReward,
        });
      } else if (waveFrac < 0.75) {
        title =
          stage >= 23 && w % 2 === 1
            ? 'Quỷ Sông Rêu vượt cầu'
            : w % 2 === 0
              ? 'Orc Bọc Thép tiến công'
              : 'Thằn Lằn tập kích';
        const heavyKey: PixelEnemyKey = stage >= 23 && w % 2 === 1 ? 'troll' : 'teal';
        groups.push({
          enemyKey: heavyKey,
          count: heavyKey === 'troll' ? trollCount : orcCount,
          interval: heavyKey === 'troll' ? 1.35 : 1.15,
          hpMult,
          speedMult,
          rewardGold: ENEMY_ARCHETYPES[heavyKey].baseReward,
        });
        groups.push({
          enemyKey: 'lizard',
          count: lizardCount,
          interval: 0.82,
          hpMult,
          speedMult,
          rewardGold: ENEMY_ARCHETYPES.lizard.baseReward,
        });
      } else {
        title = bossMeta ? bossMeta.name : 'Đại đội Thung Lũng Sông';
        if (stage >= 23) {
          groups.push({
            enemyKey: 'troll',
            count: trollCount + 1,
            interval: 1.3,
            hpMult: hpMult * 1.05,
            speedMult,
            rewardGold: ENEMY_ARCHETYPES.troll.baseReward,
          });
        }
        groups.push({
          enemyKey: 'teal',
          count: orcCount + 1,
          interval: 1.08,
          hpMult,
          speedMult,
          rewardGold: ENEMY_ARCHETYPES.teal.baseReward,
        });
        groups.push({
          enemyKey: 'lizard',
          count: lizardCount,
          interval: 0.8,
          hpMult,
          speedMult: speedMult * 1.04,
          rewardGold: ENEMY_ARCHETYPES.lizard.baseReward,
        });
      }
    } else {
      // Cao Nguyên Pháo Đài (35..50): Kỵ Sĩ Hắc Thiết + Golem Cổ Đại + Quỷ Dung Nham (39+)
      const knightCount = 3 + Math.floor((stage - 34) / 4) + Math.floor(w * 0.6);
      const golemCount = 1 + Math.floor((stage - 34) / 5) + Math.floor(w * 0.5);
      const wyvernCount = Math.max(2, Math.floor((stage - 37) / 3) + Math.floor(w * 0.55));

      if (w === 1) {
        title = stage >= 39 ? 'Quỷ Dung Nham không kích' : 'Kỵ Sĩ Hắc Thiết tiên phong';
        const leadKey: PixelEnemyKey = stage >= 39 ? 'wyvern' : 'knight';
        groups.push({
          enemyKey: leadKey,
          count: leadKey === 'wyvern' ? wyvernCount + 1 : knightCount + 1,
          interval: 0.98,
          hpMult,
          speedMult,
          rewardGold: ENEMY_ARCHETYPES[leadKey].baseReward,
        });
      } else if (waveFrac < 0.8) {
        title =
          stage >= 39 && w % 2 === 1
            ? 'Đoàn quân Dung Nham'
            : w % 2 === 0
              ? 'Golem phá cổng thành'
              : 'Kỵ Sĩ Hắc Thiết xung phong';
        groups.push({
          enemyKey: w % 2 === 0 ? 'violet' : 'knight',
          count: w % 2 === 0 ? golemCount + 1 : knightCount + 1,
          interval: w % 2 === 0 ? 1.45 : 1.05,
          hpMult,
          speedMult,
          rewardGold: ENEMY_ARCHETYPES[w % 2 === 0 ? 'violet' : 'knight'].baseReward,
        });
        groups.push({
          enemyKey: stage >= 39 ? 'wyvern' : 'knight',
          count: stage >= 39 ? wyvernCount : knightCount,
          interval: 0.88,
          hpMult,
          speedMult,
          rewardGold: ENEMY_ARCHETYPES[stage >= 39 ? 'wyvern' : 'knight'].baseReward,
        });
      } else {
        title = bossMeta ? bossMeta.name : 'Công phá thành trì';
        groups.push({
          enemyKey: 'violet',
          count: golemCount + 1,
          interval: 1.4,
          hpMult: hpMult * 1.06,
          speedMult,
          rewardGold: ENEMY_ARCHETYPES.violet.baseReward,
        });
        groups.push({
          enemyKey: 'knight',
          count: knightCount + 1,
          interval: 0.96,
          hpMult,
          speedMult,
          rewardGold: ENEMY_ARCHETYPES.knight.baseReward,
        });
        if (stage >= 39) {
          groups.push({
            enemyKey: 'wyvern',
            count: wyvernCount,
            interval: 0.85,
            hpMult,
            speedMult: speedMult * 1.04,
            rewardGold: ENEMY_ARCHETYPES.wyvern.baseReward,
          });
        }
      }
    }

    // Append Boss unit cleanly on final wave of boss stages (10, 20, 30, 40, 50)
    if (bossMeta && w === waveCount) {
      groups.push({
        enemyKey: bossMeta.key,
        count: 1,
        interval: 1.6,
        hpMult: Number((hpMult * (stage === 50 ? 3.8 : 3.0)).toFixed(2)),
        speedMult: Number((speedMult * 0.72).toFixed(2)),
        rewardGold: stage === 50 ? 320 : 150,
        isBoss: true,
        bossName: bossMeta.name,
      });
    }

    waves.push({
      waveNumber: w,
      title,
      groups,
    });
  }

  return {
    stage,
    chapterId: chapter.id,
    chapterName: chapter.name,
    storyIntro: chapter.intro,
    victoryEpilogue: chapter.epilogue,
    startingGold,
    maxHp: 20,
    isBossStage: Boolean(bossMeta),
    bossTitle: bossMeta?.name,
    waves,
  };
}

/**
 * Strict multi-target selector:
 * - Lv 1 -> max 1 target
 * - Lv 2 -> max 2 distinct targets
 * - Lv 3 -> max 3 distinct targets
 * If fewer enemies are in range than maxTargets, returns ONLY those enemies
 * (e.g. Lv 3 with 1 enemy in range returns exactly 1 target -> 1 shot!).
 */
export function selectTowerTargets<
  T extends { id: number; progress: number; hp?: number; x?: number; y?: number },
>(
  candidates: readonly T[],
  maxTargets: number,
  mode: 'first' | 'strong' | 'weak' | 'close' = 'first',
  origin?: { x: number; y: number },
): T[] {
  const cap = Math.max(0, Math.floor(maxTargets));
  if (cap === 0 || candidates.length === 0) return [];
  const seen = new Set<number>();
  const unique: T[] = [];
  for (const c of candidates) {
    if (!seen.has(c.id)) {
      seen.add(c.id);
      unique.push(c);
    }
  }
  unique.sort((a, b) => {
    if (mode === 'strong') {
      const dh = (b.hp ?? 0) - (a.hp ?? 0);
      if (dh !== 0) return dh;
    } else if (mode === 'weak') {
      const dh = (a.hp ?? 0) - (b.hp ?? 0);
      if (dh !== 0) return dh;
    } else if (mode === 'close' && origin) {
      const da = Math.hypot((a.x ?? 0) - origin.x, (a.y ?? 0) - origin.y);
      const db = Math.hypot((b.x ?? 0) - origin.x, (b.y ?? 0) - origin.y);
      if (Math.abs(da - db) > 0.01) return da - db;
    }
    return b.progress - a.progress;
  });
  return unique.slice(0, cap);
}

/** Compute 1-3 victory stars based on remaining goal HP ratio. */
export function computeVictoryStars(hp: number, maxHp: number): 1 | 2 | 3 {
  if (maxHp <= 0) return 1;
  const ratio = hp / maxHp;
  if (ratio >= 0.8) return 3;
  if (ratio >= 0.45) return 2;
  return 1;
}

/** Bonus gold for calling the next wave early while previous enemies are still marching. */
export function getEarlyCallBonus(waveNumber: number): number {
  return Math.min(80, 20 + Math.max(0, waveNumber - 1) * 8);
}

export interface WaveCallStatus {
  canCall: boolean;
  lockedByCooldown: boolean;
  cooldownRemaining: number;
  nextWaveNumber: number | null;
}

/**
 * Pure wave-call cooldown gate:
 * - First wave (currentWave === 0): immediately ready.
 * - After calling wave k: enforces a 20s cooldown UNLESS every enemy of the
 *   current wave has been cleared (enemiesAlive === 0 && queuePending === 0).
 * - Guarantees pressing the skull button calls AT MOST 1 wave per 20s or wave clear.
 */
export function evaluateWaveCallStatus(opts: {
  outcome: 'playing' | 'victory' | 'defeat';
  currentWave: number;
  totalWaves: number;
  waveCooldown: number;
  enemiesAlive: number;
  queuePending: number;
}): WaveCallStatus {
  const { outcome, currentWave, totalWaves, waveCooldown, enemiesAlive, queuePending } = opts;
  if (outcome !== 'playing' || currentWave >= totalWaves) {
    return {
      canCall: false,
      lockedByCooldown: false,
      cooldownRemaining: 0,
      nextWaveNumber: null,
    };
  }
  const nextWaveNumber = currentWave + 1;
  if (currentWave === 0) {
    return {
      canCall: true,
      lockedByCooldown: false,
      cooldownRemaining: 0,
      nextWaveNumber,
    };
  }
  const waveCleared = enemiesAlive <= 0 && queuePending <= 0;
  if (waveCleared || waveCooldown <= 0) {
    return {
      canCall: true,
      lockedByCooldown: false,
      cooldownRemaining: 0,
      nextWaveNumber,
    };
  }
  return {
    canCall: false,
    lockedByCooldown: true,
    cooldownRemaining: Math.ceil(waveCooldown),
    nextWaveNumber,
  };
}

/** Ticks the 20s wave cooldown cleanly and resets immediately when the wave is cleared. */
export function advanceWaveCooldown(
  currentCooldown: number,
  dt: number,
  waveCleared: boolean,
): number {
  if (waveCleared || currentCooldown <= 0) return 0;
  return Math.max(0, currentCooldown - Math.max(0, dt));
}

/** Flatten a wave definition into a sequential queue of timed spawn entries. */
export interface QueuedSpawn {
  enemyKey: PixelEnemyKey;
  delay: number;
  hpMult: number;
  speedMult: number;
  rewardGold: number;
  isBoss?: boolean;
  bossName?: string;
}

export function flattenWaveSpawns(wave: WaveDef): QueuedSpawn[] {
  const out: QueuedSpawn[] = [];
  wave.groups.forEach((group, gIdx) => {
    for (let i = 0; i < group.count; i++) {
      out.push({
        enemyKey: group.enemyKey,
        delay: i === 0 && gIdx === 0 ? 0.12 : group.interval,
        hpMult: group.hpMult,
        speedMult: group.speedMult,
        rewardGold: group.rewardGold,
        isBoss: group.isBoss,
        bossName: group.bossName,
      });
    }
  });
  return out;
}

export function loadStageStars(): Record<number, number> {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(STARS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Record<number, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      const stage = Number(k);
      const stars = Number(v);
      if (Number.isInteger(stage) && stage >= 1 && stage <= 50 && stars >= 1 && stars <= 3) {
        out[stage] = Math.round(stars);
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function saveStageStar(stage: number, stars: 1 | 2 | 3): Record<number, number> {
  const curr = loadStageStars();
  const prev = curr[stage] ?? 0;
  const next = { ...curr, [stage]: Math.max(prev, stars) };
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(STARS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota / privacy mode errors gracefully
    }
  }
  return next;
}

export function clearCampaignProgress(): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(STARS_STORAGE_KEY);
    } catch {
      // Ignore storage errors cleanly
    }
  }
}

/**
 * Sequential campaign unlock progression:
 * - Stage 1 is always unlocked.
 * - Beating stage N (stars[N] >= 1) unlocks stage N + 1 (capped at 50).
 * - Players cannot jump ahead to locked stages.
 */
export function getHighestUnlockedStage(stars: Record<number, number>): number {
  let highest = 1;
  for (let s = 1; s < 50; s++) {
    if ((stars[s] ?? 0) >= 1) {
      highest = s + 1;
    } else {
      break;
    }
  }
  return Math.max(1, Math.min(50, highest));
}

export function isStageUnlocked(stage: number, stars: Record<number, number>): boolean {
  if (stage < 1 || stage > 50) return false;
  return stage <= getHighestUnlockedStage(stars);
}

/** Returns the current progression frontier stage to launch directly from the Lobby Start button */
export function getNextPlayableStage(stars: Record<number, number>): number {
  return getHighestUnlockedStage(stars);
}
