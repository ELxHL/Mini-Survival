/**
 * Persistent Short Quests Store (`localStorage` key `td_pixel_quests_v1`)
 * Lets players earn extra Gems through natural gameplay milestones.
 */
export const QUEST_STORAGE_KEY = 'td_pixel_quests_v1';

export type QuestEventKind = 'kill' | 'spell' | 'victory' | 'evolve' | 'draw';

export interface QuestDef {
  id: string;
  event: QuestEventKind;
  title: string;
  desc: string;
  target: number;
  rewardGold: number;
  rewardGems: number;
}

export const QUEST_DEFS: readonly QuestDef[] = [
  {
    id: 'kill_25',
    event: 'kill',
    title: 'Thợ Săn Quái',
    desc: 'Hạ gục 25 quái vật trên đường hành quân',
    target: 25,
    rewardGold: 260,
    rewardGems: 40,
  },
  {
    id: 'cast_3',
    event: 'spell',
    title: 'Chỉ Huy Tài Ba',
    desc: 'Dùng 3 lần kỹ năng chủ động trong trận',
    target: 3,
    rewardGold: 240,
    rewardGems: 45,
  },
  {
    id: 'draw_1',
    event: 'draw',
    title: 'Nhà Sưu Tầm',
    desc: 'Rút thẻ nâng cấp độ hiếm 1 lần',
    target: 1,
    rewardGold: 200,
    rewardGems: 40,
  },
  {
    id: 'evolve_1',
    event: 'evolve',
    title: 'Tiến Hóa Tối Thượng',
    desc: 'Chọn nhánh cấp 3 cho 1 tháp bất kỳ',
    target: 1,
    rewardGold: 320,
    rewardGems: 55,
  },
  {
    id: 'clear_1',
    event: 'victory',
    title: 'Người Gác Cổng',
    desc: 'Chiến thắng 1 màn chiến dịch',
    target: 1,
    rewardGold: 420,
    rewardGems: 60,
  },
  {
    id: 'kill_100',
    event: 'kill',
    title: 'Diệt Quái Tinh Nhuệ',
    desc: 'Hạ gục tổng cộng 100 quái vật',
    target: 100,
    rewardGold: 650,
    rewardGems: 90,
  },
] as const;

export interface QuestState {
  progress: Record<QuestEventKind, number>;
  claimedIds: string[];
}

export function createDefaultQuestState(): QuestState {
  return {
    progress: {
      kill: 0,
      spell: 0,
      victory: 0,
      evolve: 0,
      draw: 0,
    },
    claimedIds: [],
  };
}

export function loadQuestState(): QuestState {
  const fallback = createDefaultQuestState();
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(QUEST_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<QuestState>;
    const events: QuestEventKind[] = ['kill', 'spell', 'victory', 'evolve', 'draw'];
    const progress = { ...fallback.progress };
    for (const ev of events) {
      const val = parsed.progress?.[ev];
      if (typeof val === 'number' && Number.isFinite(val)) {
        progress[ev] = Math.max(0, Math.floor(val));
      }
    }
    const validIds = new Set(QUEST_DEFS.map((q) => q.id));
    const claimedIds = Array.isArray(parsed.claimedIds)
      ? parsed.claimedIds.filter((id): id is string => typeof id === 'string' && validIds.has(id))
      : [];
    return { progress, claimedIds: Array.from(new Set(claimedIds)) };
  } catch {
    return fallback;
  }
}

export function saveQuestState(state: QuestState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(QUEST_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors gracefully
  }
}

export function resetQuestState(): QuestState {
  const fresh = createDefaultQuestState();
  saveQuestState(fresh);
  return fresh;
}

export function advanceQuestProgress(
  state: QuestState,
  event: QuestEventKind,
  amount = 1,
): QuestState {
  if (amount <= 0) return state;
  return {
    ...state,
    progress: {
      ...state.progress,
      [event]: (state.progress[event] ?? 0) + Math.floor(amount),
    },
  };
}

export function isQuestClaimable(state: QuestState, def: QuestDef): boolean {
  if (state.claimedIds.includes(def.id)) return false;
  return (state.progress[def.event] ?? 0) >= def.target;
}

export function countClaimableQuests(state: QuestState): number {
  return QUEST_DEFS.filter((q) => isQuestClaimable(state, q)).length;
}

export function claimQuestReward(
  state: QuestState,
  questId: string,
): { ok: boolean; rewardGold: number; rewardGems: number; state: QuestState } {
  const def = QUEST_DEFS.find((q) => q.id === questId);
  if (!def || !isQuestClaimable(state, def)) {
    return { ok: false, rewardGold: 0, rewardGems: 0, state };
  }
  return {
    ok: true,
    rewardGold: def.rewardGold,
    rewardGems: def.rewardGems,
    state: {
      ...state,
      claimedIds: [...state.claimedIds, def.id],
    },
  };
}
