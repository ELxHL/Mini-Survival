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
    baseHp: 58,
    baseSpeed: 0.068,
    baseReward: 12,
    hpDamage: 1,
  },
  amber: {
    key: 'amber',
    label: 'Goblin Do Thám',
    baseHp: 46,
    baseSpeed: 0.094,
    baseReward: 14,
    hpDamage: 1,
  },
  teal: {
    key: 'teal',
    label: 'Orc Bọc Thép',
    baseHp: 128,
    baseSpeed: 0.056,
    baseReward: 20,
    hpDamage: 2,
  },
  violet: {
    key: 'violet',
    label: 'Golem Cổ Đại',
    baseHp: 215,
    baseSpeed: 0.044,
    baseReward: 32,
    hpDamage: 3,
  },
};

export const STARS_STORAGE_KEY = 'td_pixel_stage_stars_v1';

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
      intro: 'Bầy Slime Đỏ và Goblin đang tràn vào ngôi làng Đồng Xanh yên bình.',
      epilogue: 'Con đường làng đã sạch bóng giặc! Dân làng reo hò mở cổng tiến về Thung Lũng Sông.',
    };
  }
  if (stage <= 34) {
    return {
      id: 'river-valley',
      name: 'Thung Lũng Sông',
      intro: 'Quân Orc Bọc Thép cùng Goblin đang vượt cầu gỗ đánh chiếm Thung Lũng Sông.',
      epilogue: 'Những cây cầu gỗ đã được giữ vững! Ánh lửa chiến dịch hướng lên Cao Nguyên Pháo Đài.',
    };
  }
  if (stage === 50) {
    return {
      id: 'highland-fortress',
      name: 'Cao Nguyên Pháo Đài',
      intro: 'Trận quyết chiến cuối cùng! Golem Đá Cổ Ngữ Tối Thượng dẫn đại quân tấn công thành trì.',
      epilogue: 'ĐẠI THẮNG! Golem Cổ Ngữ đã gục ngã, cả vương quốc từ Đồng Xanh đến Pháo Đài lại thanh bình!',
    };
  }
  return {
    id: 'highland-fortress',
    name: 'Cao Nguyên Pháo Đài',
    intro: 'Golem Cổ Đại và binh đoàn Orc đang công phá tường đá Cao Nguyên Pháo Đài.',
    epilogue: 'Pháo đài đá vẫn đứng vững trước đợt công kích dữ dội! Tiến bước tới chiến thắng cuối cùng.',
  };
}

function getBossMeta(stage: number): { key: PixelEnemyKey; name: string } | null {
  switch (stage) {
    case 10:
      return { key: 'amber', name: 'Goblin Thủ Lĩnh' };
    case 20:
      return { key: 'teal', name: 'Orc Thủ Lĩnh Cầu Đá' };
    case 30:
      return { key: 'teal', name: 'Orc Thiết Giáp' };
    case 40:
      return { key: 'violet', name: 'Golem Cổ Ngữ' };
    case 50:
      return { key: 'violet', name: 'Golem Đá Cổ Ngữ Tối Thượng' };
    default:
      return null;
  }
}

/**
 * Deterministic story-aligned wave rosters for ALL 50 campaign stages:
 * - Stages 1..16 (Đồng Xanh): 3-5 waves of Slime Đỏ & Goblin (Boss 10: Goblin Thủ Lĩnh)
 * - Stages 17..34 (Thung Lũng Sông): 5-7 waves of Goblin & Orc Bọc Thép (Boss 20, 30)
 * - Stages 35..50 (Cao Nguyên Pháo Đài): 6-8 waves of Orc & Golem Cổ Đại (Boss 40, 50)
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

  // Balanced starting gold so players can build immediately & upgrade to Lv 2-3 as waves progress
  const startingGold =
    stage === 1
      ? 240
      : stage <= 16
        ? 230 + (stage - 1) * 12
        : stage <= 34
          ? 360 + (stage - 17) * 14
          : 540 + (stage - 35) * 18;

  // Smooth stage difficulty scaling inside each chapter
  const hpScaleBase =
    stage <= 16
      ? 0.88 + (stage - 1) * 0.06
      : stage <= 34
        ? 1.35 + (stage - 17) * 0.065
        : 2.0 + (stage - 35) * 0.08;
  const speedScaleBase =
    stage <= 16
      ? 0.96 + (stage - 1) * 0.012
      : stage <= 34
        ? 1.02 + (stage - 17) * 0.01
        : 1.06 + (stage - 35) * 0.01;

  const waves: WaveDef[] = [];

  for (let w = 1; w <= waveCount; w++) {
    const waveFrac = w / waveCount;
    const hpMult = Number((hpScaleBase * (1 + (w - 1) * 0.14)).toFixed(2));
    const speedMult = Number((speedScaleBase * (1 + (w - 1) * 0.025)).toFixed(2));
    const groups: WaveSpawnGroup[] = [];
    let title = `Đợt ${w}`;

    if (chapter.id === 'plains') {
      const slimeCount = 4 + Math.floor(stage / 4) + w;
      const goblinCount = 2 + Math.floor(stage / 5) + Math.max(0, w - 1);
      if (w === 1) {
        title = 'Slime do thám';
        groups.push({
          enemyKey: 'coral',
          count: slimeCount,
          interval: 1.15,
          hpMult,
          speedMult,
          rewardGold: ENEMY_ARCHETYPES.coral.baseReward,
        });
      } else if (w === waveCount && stage >= 3) {
        title = bossMeta ? bossMeta.name : 'Tràn bờ đồng xanh';
        groups.push({
          enemyKey: 'coral',
          count: Math.max(4, slimeCount - 1),
          interval: 0.95,
          hpMult,
          speedMult,
          rewardGold: ENEMY_ARCHETYPES.coral.baseReward,
        });
        groups.push({
          enemyKey: 'amber',
          count: goblinCount + 1,
          interval: 0.85,
          hpMult,
          speedMult: speedMult * 1.04,
          rewardGold: ENEMY_ARCHETYPES.amber.baseReward,
        });
      } else {
        title = w % 2 === 0 ? 'Goblin tập kích' : 'Bầy Slime tiến quân';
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
      const goblinCount = 4 + Math.floor((stage - 16) / 4) + Math.floor(w * 0.8);
      const orcCount = 2 + Math.floor((stage - 16) / 5) + Math.floor(w * 0.7);
      if (w === 1) {
        title = 'Trinh sát ven sông';
        groups.push({
          enemyKey: 'amber',
          count: goblinCount,
          interval: 0.85,
          hpMult,
          speedMult,
          rewardGold: ENEMY_ARCHETYPES.amber.baseReward,
        });
      } else if (waveFrac < 0.75) {
        title = w % 2 === 0 ? 'Orc vượt cầu' : 'Goblin & Slime quấy phá';
        groups.push({
          enemyKey: w % 2 === 0 ? 'teal' : 'coral',
          count: w % 2 === 0 ? orcCount : Math.max(4, goblinCount),
          interval: w % 2 === 0 ? 1.25 : 0.85,
          hpMult,
          speedMult,
          rewardGold:
            w % 2 === 0
              ? ENEMY_ARCHETYPES.teal.baseReward
              : ENEMY_ARCHETYPES.coral.baseReward,
        });
        groups.push({
          enemyKey: 'amber',
          count: Math.max(3, goblinCount - 1),
          interval: 0.82,
          hpMult,
          speedMult,
          rewardGold: ENEMY_ARCHETYPES.amber.baseReward,
        });
      } else {
        title = bossMeta ? bossMeta.name : 'Đại đội Orc thiết giáp';
        groups.push({
          enemyKey: 'teal',
          count: orcCount + 2,
          interval: 1.12,
          hpMult: hpMult * 1.05,
          speedMult,
          rewardGold: ENEMY_ARCHETYPES.teal.baseReward,
        });
        groups.push({
          enemyKey: 'amber',
          count: goblinCount,
          interval: 0.74,
          hpMult,
          speedMult: speedMult * 1.05,
          rewardGold: ENEMY_ARCHETYPES.amber.baseReward,
        });
      }
    } else {
      // Highland Fortress (35..50): Orc + Golem + mixed rushes
      const orcCount = 3 + Math.floor((stage - 34) / 4) + Math.floor(w * 0.8);
      const golemCount = 1 + Math.floor((stage - 34) / 5) + Math.floor(w * 0.55);
      if (w === 1) {
        title = 'Tiên phong Orc';
        groups.push({
          enemyKey: 'teal',
          count: orcCount,
          interval: 1.1,
          hpMult,
          speedMult,
          rewardGold: ENEMY_ARCHETYPES.teal.baseReward,
        });
      } else if (waveFrac < 0.8) {
        title = w % 2 === 0 ? 'Golem phá cổng' : 'Đoàn quân pháo đài';
        groups.push({
          enemyKey: 'violet',
          count: golemCount,
          interval: 1.55,
          hpMult,
          speedMult,
          rewardGold: ENEMY_ARCHETYPES.violet.baseReward,
        });
        groups.push({
          enemyKey: w % 2 === 0 ? 'teal' : 'amber',
          count: Math.max(4, orcCount),
          interval: w % 2 === 0 ? 1.02 : 0.72,
          hpMult,
          speedMult,
          rewardGold:
            w % 2 === 0
              ? ENEMY_ARCHETYPES.teal.baseReward
              : ENEMY_ARCHETYPES.amber.baseReward,
        });
      } else {
        title = bossMeta ? bossMeta.name : 'Công phá thành trì';
        groups.push({
          enemyKey: 'violet',
          count: golemCount + 1,
          interval: 1.45,
          hpMult: hpMult * 1.08,
          speedMult,
          rewardGold: ENEMY_ARCHETYPES.violet.baseReward,
        });
        groups.push({
          enemyKey: 'teal',
          count: orcCount + 1,
          interval: 0.94,
          hpMult,
          speedMult,
          rewardGold: ENEMY_ARCHETYPES.teal.baseReward,
        });
      }
    }

    // Append Boss unit cleanly on final wave of boss stages (10, 20, 30, 40, 50)
    if (bossMeta && w === waveCount) {
      groups.push({
        enemyKey: bossMeta.key,
        count: 1,
        interval: 1.6,
        hpMult: Number((hpMult * (stage === 50 ? 4.4 : 3.2)).toFixed(2)),
        speedMult: Number((speedMult * 0.72).toFixed(2)),
        rewardGold: stage === 50 ? 300 : 140,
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
export function selectTowerTargets<T extends { id: number; progress: number }>(
  candidates: readonly T[],
  maxTargets: number,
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
  unique.sort((a, b) => b.progress - a.progress);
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
