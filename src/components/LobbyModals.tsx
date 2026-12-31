import { useEffect, useState } from 'react';
import { nextBattleSpeed, parseTvDigitKey } from '../game/battleBonus';
import {
  MAX_META_UPGRADE_LEVEL,
  META_UPGRADE_DEFS,
  SINGLE_DRAW_COST,
  TRIPLE_DRAW_COST,
  drawTowerCards,
  equipHero,
  equipTowerRarity,
  getMetaUpgradeCost,
  resetPlayerMeta,
  toggleSquadTower,
  updatePlayerSettings,
  upgradeHeroMeta,
  upgradeMetaBranch,
  type DrawnCardResult,
  type MetaUpgradeBranch,
  type PlayerMetaState,
} from '../game/playerMetaStore';
import { getHeroThumb128 } from '../game/canvasSpriteCache';
import { LEGENDARY_TOWER_SKILLS } from '../game/legendarySkills';
import {
  ALL_HERO_IDS,
  HERO_DEFS,
  MAX_META_HERO_LEVEL,
  getHeroMetaGoldCost,
  getHeroMetaStatMult,
  getHeroMetaXpRequired,
  type HeroId,
} from '../game/heroSystem';
import {
  ALL_TOWER_IDS,
  MAX_SQUAD_SIZE,
  MIN_SQUAD_SIZE,
  RARITY_ORDER,
  TOWER_DEFS,
  TOWER_RARITIES,
  getTowerBuildCost,
  getTowerMinRarity,
  getTowerStatsAtLevel,
  type TowerRarityId,
  type TowerTypeId,
} from '../game/towerData';
import { playHudClickSound } from '../hud/soundFx';
import {
  QUEST_DEFS,
  isQuestClaimable,
  type QuestState,
} from '../game/questStore';
import {
  PixelArrowUp,
  PixelBolt,
  PixelCard,
  PixelClose,
  PixelCoin,
  PixelGem,
  PixelGroup,
  PixelRefresh,
  PixelScroll,
  PixelSword,
  PixelTarget,
  PixelVolumeOff,
  PixelVolumeOn,
} from './PixelIcons';
import { GachaRevealOverlay } from './GachaRevealOverlay';
import { TowerUnit } from './TowerUnit';

export type LobbyModalKind = 'hero' | 'squad' | 'upgrade' | 'summon' | 'quests' | 'settings';

interface LobbyModalProps {
  kind: LobbyModalKind;
  meta: PlayerMetaState;
  questState?: QuestState;
  onClaimQuest?: (questId: string) => void;
  onCardDrawn?: (count: number) => void;
  onUpdateMeta: (next: PlayerMetaState) => void;
  onResetCampaign: () => void;
  onClose: () => void;
}

const UPGRADE_BRANCH_LIST: readonly MetaUpgradeBranch[] = [...ALL_TOWER_IDS, 'economy'];

export function LobbyModal({
  kind,
  meta,
  questState,
  onClaimQuest,
  onCardDrawn,
  onUpdateMeta,
  onResetCampaign,
  onClose,
}: LobbyModalProps) {
  const [lastDrawn, setLastDrawn] = useState<DrawnCardResult[]>([]);
  const [showGachaReveal, setShowGachaReveal] = useState(false);
  const [pullNonce, setPullNonce] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);
  const [squadNotice, setSquadNotice] = useState<string | null>(null);
  const [squadTab, setSquadTab] = useState<'towers' | 'heroes'>('towers');

  const [heroNotice, setHeroNotice] = useState<string | null>(null);

  const handleEquipHero = (heroId: HeroId) => {
    playHudClickSound(meta.settings.soundEnabled, 'shield');
    onUpdateMeta(equipHero(meta, heroId));
  };

  const handleUpgradeHero = (heroId: HeroId) => {
    const res = upgradeHeroMeta(meta, heroId);
    if (!res.ok) {
      playHudClickSound(meta.settings.soundEnabled, 'soft');
      setHeroNotice(
        res.reason === 'xp'
          ? 'Chưa đủ EXP! Hãy ra trận để tích EXP cho Hero.'
          : res.reason === 'gold'
            ? 'Không đủ Vàng! Hãy thắng màn hoặc làm nhiệm vụ.'
            : 'Hero đã đạt cấp tối đa Lv.30!',
      );
      return;
    }
    playHudClickSound(meta.settings.soundEnabled, 'shield');
    setHeroNotice(`Đã nâng cấp ${HERO_DEFS[heroId].shortName} lên Lv.${res.meta.heroProgress[heroId].level}!`);
    onUpdateMeta(res.meta);
  };

  const handleUpgrade = (branch: MetaUpgradeBranch) => {
    const res = upgradeMetaBranch(meta, branch);
    if (!res.ok) return;
    playHudClickSound(meta.settings.soundEnabled, 'shield');
    onUpdateMeta(res.meta);
  };

  const handleDraw = (count: 1 | 3) => {
    const res = drawTowerCards(meta, count);
    if (!res.ok) return;
    playHudClickSound(meta.settings.soundEnabled, 'shield');
    setLastDrawn(res.drawn);
    setPullNonce((n) => n + 1);
    setShowGachaReveal(true);
    onUpdateMeta(res.meta);
    onCardDrawn?.(count);
  };

  const handleEquip = (towerId: TowerTypeId, rarity: TowerRarityId) => {
    playHudClickSound(meta.settings.soundEnabled, 'soft');
    onUpdateMeta(equipTowerRarity(meta, towerId, rarity));
  };

  const handleToggleSquad = (towerId: TowerTypeId) => {
    const res = toggleSquadTower(meta, towerId);
    if (!res.ok) {
      playHudClickSound(meta.settings.soundEnabled, 'soft');
      setSquadNotice(
        res.reason === 'min'
          ? `Cần trang bị tối thiểu ${MIN_SQUAD_SIZE} tháp trong đội hình!`
          : `Chỉ được trang bị tối đa ${MAX_SQUAD_SIZE} tháp mỗi trận!`,
      );
      return;
    }
    playHudClickSound(meta.settings.soundEnabled, 'shield');
    setSquadNotice(null);
    onUpdateMeta(res.meta);
  };

  const showKeyBadges = meta.settings.tvMode;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        playHudClickSound(meta.settings.soundEnabled, 'soft');
        if (showGachaReveal) {
          setShowGachaReveal(false);
        } else {
          onClose();
        }
        return;
      }
      const digit = parseTvDigitKey(e.key);
      if (digit === null) return;
      if (digit === 0) {
        e.preventDefault();
        playHudClickSound(meta.settings.soundEnabled, 'soft');
        onClose();
        return;
      }
      if (kind === 'squad') {
        if (digit === 8) {
          e.preventDefault();
          playHudClickSound(meta.settings.soundEnabled, 'soft');
          setSquadTab('towers');
        } else if (digit === 9) {
          e.preventDefault();
          playHudClickSound(meta.settings.soundEnabled, 'soft');
          setSquadTab((prev) => (prev === 'towers' ? 'heroes' : 'towers'));
        } else if (squadTab === 'towers' && digit >= 1 && digit <= ALL_TOWER_IDS.length) {
          e.preventDefault();
          handleToggleSquad(ALL_TOWER_IDS[digit - 1]);
        } else if (squadTab === 'heroes' && digit >= 1 && digit <= ALL_HERO_IDS.length) {
          e.preventDefault();
          handleEquipHero(ALL_HERO_IDS[digit - 1]);
        }
      } else if (kind === 'upgrade') {
        if (digit >= 1 && digit <= UPGRADE_BRANCH_LIST.length) {
          e.preventDefault();
          handleUpgrade(UPGRADE_BRANCH_LIST[digit - 1]);
        }
      } else if (kind === 'summon') {
        if (digit === 1) {
          e.preventDefault();
          handleDraw(1);
        } else if (digit === 2) {
          e.preventDefault();
          handleDraw(3);
        }
      } else if (kind === 'quests' && questState && onClaimQuest) {
        const q = QUEST_DEFS[digit - 1];
        if (q && isQuestClaimable(questState, q)) {
          e.preventDefault();
          playHudClickSound(meta.settings.soundEnabled, 'shield');
          onClaimQuest(q.id);
        }
      } else if (kind === 'hero') {
        if (digit >= 1 && digit <= ALL_HERO_IDS.length) {
          e.preventDefault();
          handleUpgradeHero(ALL_HERO_IDS[digit - 1]);
        }
      } else if (kind === 'settings') {
        if (digit === 1) {
          e.preventDefault();
          const nextVal = !meta.settings.soundEnabled;
          if (nextVal) playHudClickSound(true, 'shield');
          onUpdateMeta(updatePlayerSettings(meta, { soundEnabled: nextVal }));
        } else if (digit === 2) {
          e.preventDefault();
          playHudClickSound(meta.settings.soundEnabled, 'soft');
          onUpdateMeta(updatePlayerSettings(meta, { musicEnabled: !meta.settings.musicEnabled }));
        } else if (digit === 3) {
          e.preventDefault();
          playHudClickSound(meta.settings.soundEnabled, 'soft');
          onUpdateMeta(
            updatePlayerSettings(meta, {
              defaultSpeed: nextBattleSpeed(meta.settings.defaultSpeed),
            }),
          );
        } else if (digit === 4) {
          e.preventDefault();
          playHudClickSound(meta.settings.soundEnabled, 'soft');
          onUpdateMeta(updatePlayerSettings(meta, { showHints: !meta.settings.showHints }));
        } else if (digit === 5) {
          e.preventDefault();
          playHudClickSound(meta.settings.soundEnabled, 'soft');
          onUpdateMeta(updatePlayerSettings(meta, { tvMode: !meta.settings.tvMode }));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const modalTitle =
    kind === 'hero'
      ? 'Anh Hùng · Nâng Cấp Lv.1–30'
      : kind === 'squad'
        ? 'Lập Nhóm · Tháp & Hero'
        : kind === 'upgrade'
          ? 'Nâng Cấp Tháp'
          : kind === 'summon'
            ? 'Rút Thẻ Tháp'
            : kind === 'quests'
              ? 'Nhiệm Vụ'
              : 'Cài Đặt';

  return (
    <div
      className="tv-overlay-full z-[1400] p-2.5 sm:p-4"
      style={{ backgroundColor: 'rgba(20, 14, 12, 0.78)', zIndex: 1400 }}
      onClick={onClose}
    >
      <div
        className="studio-modal-frame modal-max-h flex flex-col overflow-hidden"
        style={{ width: '96%', maxWidth: 760 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Ornate Studio Modal Header */}
        <div className="studio-modal-header flex shrink-0 items-center justify-between px-3.5 py-2.5 sm:px-5 sm:py-3">
          <div className="flex items-center gap-2.5">
            {kind === 'hero' ? (
              <span className="studio-modal-ico"><PixelSword className="h-4.5 w-4.5" /></span>
            ) : kind === 'squad' ? (
              <span className="studio-modal-ico"><PixelGroup className="h-4.5 w-4.5" color="#ffe28c" /></span>
            ) : kind === 'upgrade' ? (
              <span className="studio-modal-ico"><PixelArrowUp className="h-4.5 w-4.5" color="#8cf08f" /></span>
            ) : kind === 'summon' ? (
              <span className="studio-modal-ico"><PixelCard className="h-4.5 w-4.5" color="#dcb0ff" /></span>
            ) : kind === 'quests' ? (
              <span className="studio-modal-ico"><PixelScroll className="h-4.5 w-4.5" /></span>
            ) : null}
            <h2 className="studio-modal-title text-base sm:text-lg">{modalTitle}</h2>
          </div>

          <div className="flex items-center gap-1.5">
            {kind === 'squad' ? (
              <span className="pixel-panel-dark inline-flex items-center gap-1 px-2 py-0.5 text-xs text-[#ffdf6b] tabular-nums">
                {squadTab === 'heroes' ? '1/1 Hero' : `${meta.equippedSquad.length}/${MAX_SQUAD_SIZE}`}
              </span>
            ) : kind === 'hero' || kind === 'upgrade' ? (
              <span className="pixel-panel-dark inline-flex items-center gap-1 px-2 py-0.5 text-xs text-[#ffdf6b]">
                <PixelCoin className="h-3.5 w-3.5" />
                <span className="tabular-nums">{meta.gold}</span>
              </span>
            ) : kind === 'quests' ? (
              <>
                <span className="pixel-panel-dark inline-flex items-center gap-1 px-2 py-0.5 text-xs text-[#ffdf6b]">
                  <PixelCoin className="h-3 w-3" />
                  <span className="tabular-nums">{meta.gold}</span>
                </span>
                <span className="pixel-panel-dark inline-flex items-center gap-1 px-2 py-0.5 text-xs text-[#9ce4ff]">
                  <PixelGem className="h-3 w-3" />
                  <span className="tabular-nums">{meta.gems}</span>
                </span>
              </>
            ) : kind === 'summon' ? (
              <span className="pixel-panel-dark inline-flex items-center gap-1 px-2 py-0.5 text-xs text-[#9ce4ff]">
                <PixelGem className="h-3.5 w-3.5" />
                <span className="tabular-nums">{meta.gems}</span>
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => {
                playHudClickSound(meta.settings.soundEnabled, 'soft');
                onClose();
              }}
              aria-label="Đóng"
              className="pixel-btn-dark flex h-7 cursor-pointer items-center justify-center gap-1 px-1.5"
            >
              {showKeyBadges ? <span className="tv-key">0</span> : null}
              <PixelClose className="h-3.5 w-3.5" color="#fff9e8" />
            </button>
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto px-3 py-2 sm:px-4 sm:py-3">
          {kind === 'hero' ? (
            <div className="flex flex-col gap-2.5">
              <div className="pixel-inset flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 text-[11px] text-[#3a2d27] sm:text-xs">
                <span>Đánh quái mỗi trận để tích EXP · Dùng Vàng + EXP nâng vĩnh viễn HP & Sát thương!</span>
                {heroNotice ? <span className="text-[#376b36]">{heroNotice}</span> : null}
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {ALL_HERO_IDS.map((heroId, hIdx) => {
                  const hDef = HERO_DEFS[heroId];
                  const prog = meta.heroProgress[heroId] ?? { level: 1, xp: 0 };
                  const lv = prog.level;
                  const isMax = lv >= MAX_META_HERO_LEVEL;
                  const xpReq = getHeroMetaXpRequired(lv);
                  const goldCost = getHeroMetaGoldCost(lv);
                  const mult = getHeroMetaStatMult(lv);
                  const nextMult = getHeroMetaStatMult(Math.min(MAX_META_HERO_LEVEL, lv + 1));
                  const scaledHp = Math.round(hDef.maxHp * mult);
                  const scaledDmg = Math.round(hDef.damage * mult);
                  const nextHp = Math.round(hDef.maxHp * nextMult);
                  const nextDmg = Math.round(hDef.damage * nextMult);
                  const xpPct = isMax ? 100 : Math.min(100, Math.round((prog.xp / Math.max(1, xpReq)) * 100));
                  const canUpgrade = !isMax && prog.xp >= xpReq && meta.gold >= goldCost;
                  const isEquipped = meta.equippedHeroId === heroId;
                  const thumbUrl = typeof document !== 'undefined' ? getHeroThumb128(heroId, 0) : '';

                  return (
                    <div
                      key={heroId}
                      data-hero-card={heroId}
                      className={`relative flex flex-col gap-2 rounded-2xl border-2 p-2.5 ${
                        isEquipped
                          ? 'border-[#1e120e] bg-[#e9f5d8] shadow-[inset_0_2px_0_#f7ffeb,0_3px_0_#1e120e]'
                          : 'border-[#59463f] bg-[#e6d7b9]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="pixel-panel-dark rounded-full px-2 py-[1px] text-[10px] text-[#ffdf6b] tabular-nums">
                          Lv.{lv}/{MAX_META_HERO_LEVEL}
                        </span>
                        <span
                          className="rounded-full border border-[#1e120e] px-2 py-[1px] text-[9.5px] font-bold"
                          style={{
                            backgroundColor: isEquipped ? '#376b36' : '#8f7958',
                            color: '#fff9e8',
                          }}
                        >
                          {isEquipped ? 'Đang dùng' : hDef.roleLabel}
                        </span>
                      </div>

                      <div className="flex flex-col items-center gap-1.5 text-center">
                        <div
                          className="relative flex h-28 w-28 items-center justify-center rounded-2xl border-2 border-[#1e120e] shadow-[inset_0_2px_0_rgba(255,244,196,0.22),0_4px_0_#1e120e]"
                          style={{
                            background: isEquipped
                              ? 'radial-gradient(ellipse at 50% 45%, #7a5422 0%, #34241a 72%, #1d1410 100%)'
                              : 'radial-gradient(ellipse at 50% 45%, #5c493b 0%, #2b211c 75%, #1a1310 100%)',
                          }}
                        >
                          {thumbUrl ? (
                            <img
                              src={thumbUrl}
                              alt={hDef.name}
                              className="h-[104px] w-[104px] object-contain drop-shadow-[0_4px_5px_rgba(0,0,0,0.48)]"
                            />
                          ) : null}
                        </div>
                        <div className="text-xs font-extrabold text-[#251b18] sm:text-sm">{hDef.name}</div>
                      </div>

                      <div className="pixel-inset flex flex-col gap-1 px-2 py-1.5 text-[10.5px] text-[#251b18]">
                        <div className="flex items-center justify-between">
                          <span>Máu (HP)</span>
                          <span className="tabular-nums text-[#376b36]">
                            {scaledHp}{!isMax ? ` → ${nextHp}` : ''}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Sát thương</span>
                          <span className="tabular-nums text-[#b45309]">
                            {scaledDmg}{!isMax ? ` → ${nextDmg}` : ''}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center justify-between text-[9.5px] text-[#59463f]">
                          <span>EXP</span>
                          <span className="tabular-nums">{isMax ? 'TỐI ĐA' : `${prog.xp}/${xpReq}`}</span>
                        </div>
                        <div className="h-2.5 w-full border border-[#251b18] bg-[#4a3a31]">
                          <div
                            className="h-full"
                            style={{
                              width: `${xpPct}%`,
                              backgroundColor: canUpgrade ? '#4ade80' : '#5ad2ff',
                            }}
                          />
                        </div>
                      </div>

                      <div className="mt-auto flex flex-col gap-1.5">
                        {isMax ? (
                          <div className="pixel-chip flex h-8 items-center justify-center bg-[#eab242] text-xs text-[#251b18]">
                            Đã tối đa Lv.30
                          </div>
                        ) : (
                          <button
                            type="button"
                            data-upgrade-hero={heroId}
                            disabled={!canUpgrade}
                            onClick={() => handleUpgradeHero(heroId)}
                            className={`inline-flex h-8 w-full items-center justify-center gap-1 text-[11px] ${
                              canUpgrade
                                ? 'pixel-btn-green cursor-pointer'
                                : 'pixel-btn-dark cursor-not-allowed text-[#d9c9b4] opacity-85'
                            }`}
                          >
                            {showKeyBadges ? <span className="tv-key">{hIdx + 1}</span> : null}
                            <PixelArrowUp className="h-3 w-3" color={canUpgrade ? '#fff9e8' : '#b8a58e'} />
                            <PixelCoin className="h-3 w-3" />
                            <span>Nâng ({goldCost})</span>
                          </button>
                        )}
                        {!isEquipped ? (
                          <button
                            type="button"
                            onClick={() => handleEquipHero(heroId)}
                            className="pixel-btn h-7 w-full cursor-pointer text-[11px]"
                          >
                            Trang bị
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {kind === 'squad' ? (
            <div className="flex flex-col gap-2.5">
              {/* Two crisp switcher tabs: Tháp & Hero */}
              <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Chọn mục lập nhóm">
                <button
                  type="button"
                  role="tab"
                  aria-selected={squadTab === 'towers'}
                  data-squad-tab="towers"
                  onClick={() => {
                    playHudClickSound(meta.settings.soundEnabled, 'soft');
                    setSquadTab('towers');
                  }}
                  className={`${
                    squadTab === 'towers' ? 'pixel-btn-gold' : 'pixel-btn'
                  } flex h-9 cursor-pointer items-center justify-center gap-1.5 text-xs sm:text-sm`}
                >
                  {showKeyBadges ? <span className="tv-key">8</span> : null}
                  <span>Tháp ({meta.equippedSquad.length}/{MAX_SQUAD_SIZE})</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={squadTab === 'heroes'}
                  data-squad-tab="heroes"
                  onClick={() => {
                    playHudClickSound(meta.settings.soundEnabled, 'soft');
                    setSquadTab('heroes');
                  }}
                  className={`${
                    squadTab === 'heroes' ? 'pixel-btn-gold' : 'pixel-btn'
                  } flex h-9 cursor-pointer items-center justify-center gap-1.5 text-xs sm:text-sm`}
                >
                  {showKeyBadges ? <span className="tv-key">9</span> : null}
                  <span>Hero ({HERO_DEFS[meta.equippedHeroId].shortName})</span>
                </button>
              </div>

              {squadTab === 'towers' ? (
                <>
                  {/* Compact squad status bar */}
                  <div className="pixel-inset flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5">
                    <span className="text-[11px] text-[#3a2d27] sm:text-xs">
                      Chọn từ {MIN_SQUAD_SIZE} đến {MAX_SQUAD_SIZE} tháp mang vào trận ({meta.equippedSquad.length}/{MAX_SQUAD_SIZE})
                    </span>
                    {squadNotice ? (
                      <span className="text-[11px] text-[#a83630]">{squadNotice}</span>
                    ) : null}
                  </div>

              {/* 3 Towers Grid */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {ALL_TOWER_IDS.map((towerId, tIdx) => {
                  const def = TOWER_DEFS[towerId];
                  const eqRarity = meta.equippedRarity[towerId] ?? 'uncommon';
                  const rDef = TOWER_RARITIES[eqRarity];
                  const stats = getTowerStatsAtLevel(towerId, 1, eqRarity);
                  const cost = getTowerBuildCost(towerId, eqRarity);
                  const squadIdx = meta.equippedSquad.indexOf(towerId);
                  const isSelected = squadIdx !== -1;

                  return (
                    <button
                      key={towerId}
                      type="button"
                      data-squad-tower={towerId}
                      aria-pressed={isSelected}
                      onClick={() => handleToggleSquad(towerId)}
                      className={`relative flex cursor-pointer items-center gap-2.5 border-2 p-2 text-left transition-colors ${
                        isSelected
                          ? 'border-[#251b18] bg-[#e9f5d8] shadow-[inset_0_2px_0_#f7ffeb,0_3px_0_#251b18]'
                          : 'border-[#59463f] bg-[#e6d7b9] opacity-85 hover:opacity-100'
                      }`}
                    >
                      {/* Slot order badge + optional TV key */}
                      <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                        {showKeyBadges ? <span className="tv-key">{tIdx + 1}</span> : null}
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center border border-[#251b18] text-[10px] tabular-nums ${
                            isSelected ? 'bg-[#376b36] text-[#fff9e8]' : 'bg-[#8f7958] text-[#fff9e8]'
                          }`}
                        >
                          {isSelected ? squadIdx + 1 : '+'}
                        </span>
                      </div>

                      {/* 64×64 Tower Preview */}
                      <div
                        className="flex h-14 w-12 shrink-0 items-center justify-center border-2 border-[#251b18]"
                        style={{ backgroundColor: isSelected ? '#362924' : '#4a3d36' }}
                      >
                        <div className="h-12 w-10">
                          <TowerUnit typeId={towerId} level={1} rarity={eqRarity} compact />
                        </div>
                      </div>

                      <div className="min-w-0 flex-1 pr-5 leading-tight">
                        <div className="truncate text-xs text-[#251b18] sm:text-sm">{def.name}</div>
                        <div className="mt-0.5 flex items-center gap-1 text-[10px] text-[#59463f]">
                          <span style={{ color: eqRarity === 'common' ? '#695348' : rDef.borderColor }}>
                            {rDef.shortLabel}
                          </span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-0.5 text-[#8a5b10]">
                            <PixelCoin className="h-3 w-3" />
                            {cost}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-[#3a2d27]">
                          <span className="inline-flex items-center gap-0.5">
                            <PixelSword className="h-3 w-3" />
                            {stats.damage}
                          </span>
                          <span className="inline-flex items-center gap-0.5">
                            <PixelTarget className="h-3 w-3" />
                            {stats.range}
                          </span>
                          {stats.splashRadius ? (
                            <span className="inline-flex items-center gap-0.5 text-[#b45309]">
                              <PixelBolt className="h-3 w-3" color="#d97706" />
                              Lan {stats.splashRadius}
                            </span>
                          ) : null}
                        </div>
                        <div className="mt-0.5 truncate text-[10px] text-[#695348]">{def.role}</div>
                        {eqRarity === 'legendary' ? (
                          <div
                            className="mt-0.5 truncate text-[9.5px] font-extrabold text-[#9c5600]"
                            title={LEGENDARY_TOWER_SKILLS[towerId].description}
                          >
                            ★ {LEGENDARY_TOWER_SKILLS[towerId].name}
                          </div>
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>
                </>
              ) : (
                <div className="flex flex-col gap-2.5">
                  <div className="pixel-inset flex items-center justify-between gap-2 px-2.5 py-1.5">
                    <span className="text-[11px] text-[#3a2d27] sm:text-xs">
                      Chọn 1 Hero ra trận · Chạm bản đồ để điều khiển di chuyển!
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {ALL_HERO_IDS.map((heroId, hIdx) => {
                      const hDef = HERO_DEFS[heroId];
                      const isEquipped = meta.equippedHeroId === heroId;
                      const thumbUrl = typeof document !== 'undefined' ? getHeroThumb128(heroId, 0) : '';
                      return (
                        <button
                          key={heroId}
                          type="button"
                          data-equip-hero={heroId}
                          aria-pressed={isEquipped}
                          onClick={() => handleEquipHero(heroId)}
                          className={`relative flex cursor-pointer flex-col items-center gap-1.5 border-2 p-2.5 text-center transition-colors ${
                            isEquipped
                              ? 'border-[#251b18] bg-[#e9f5d8] shadow-[inset_0_2px_0_#f7ffeb,0_3px_0_#251b18]'
                              : 'border-[#59463f] bg-[#e6d7b9] opacity-85 hover:opacity-100'
                          }`}
                        >
                          <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                            {showKeyBadges ? <span className="tv-key">{hIdx + 1}</span> : null}
                            <span
                              className={`border border-[#251b18] px-1.5 py-[1px] text-[9.5px] ${
                                isEquipped ? 'bg-[#376b36] text-[#fff9e8]' : 'bg-[#8f7958] text-[#fff9e8]'
                              }`}
                            >
                              {isEquipped ? 'Đang chọn' : 'Chọn'}
                            </span>
                          </div>
                          <div
                            className="flex h-20 w-20 items-center justify-center rounded-xl border-2 border-[#1e120e]"
                            style={{ backgroundColor: isEquipped ? '#2c221e' : '#4a3d36' }}
                          >
                            {thumbUrl ? (
                              <img
                                src={thumbUrl}
                                alt={hDef.name}
                                className="h-[74px] w-[74px] object-contain"
                              />
                            ) : null}
                          </div>
                          <div className="leading-tight">
                            <div className="text-xs text-[#251b18] sm:text-sm">{hDef.name}</div>
                            <div className="text-[10px] text-[#695348]">{hDef.roleLabel}</div>
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-[#3a2d27]">
                            <span>HP {hDef.maxHp}</span>
                            <span>·</span>
                            <span>ST {hDef.damage}</span>
                          </div>
                          <p className="text-[10px] leading-snug text-[#59463f]">{hDef.skillDesc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : null}

          {kind === 'upgrade' ? (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {UPGRADE_BRANCH_LIST.map((branch, uIdx) => {
                const def = META_UPGRADE_DEFS[branch];
                const lv = meta.upgradeLevels[branch] ?? 0;
                const cost = getMetaUpgradeCost(branch, lv);
                const canAfford = cost !== null && meta.gold >= cost;

                return (
                  <div
                    key={branch}
                    className="pixel-inset flex flex-col justify-between gap-2 p-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-12 w-11 shrink-0 items-center justify-center border-2 border-[#251b18] bg-[#f0e4c8]">
                        {branch === 'economy' ? (
                          <PixelCoin className="h-6 w-6" />
                        ) : (
                          <div className="h-11 w-9">
                            <TowerUnit
                              typeId={branch}
                              level={1}
                              rarity={meta.equippedRarity[branch] ?? 'uncommon'}
                              compact
                            />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate text-xs text-[#251b18] sm:text-sm">
                            {def.name}
                          </span>
                          <span className="text-[11px] text-[#786157] tabular-nums">
                            {lv}/{MAX_META_UPGRADE_LEVEL}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] leading-snug text-[#59463f]">
                          {def.perLevelLabel}
                        </p>
                        <div className="mt-1.5 flex items-center gap-1">
                          {Array.from({ length: MAX_META_UPGRADE_LEVEL }).map((_, idx) => (
                            <span
                              key={idx}
                              className={`h-2 flex-1 border border-[#251b18] ${
                                idx < lv ? 'bg-[#eab242]' : 'bg-[#8f7958]'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    {cost !== null ? (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => handleUpgrade(branch)}
                        className="pixel-btn-green inline-flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {showKeyBadges ? <span className="tv-key">{uIdx + 1}</span> : null}
                        <PixelArrowUp className="h-3 w-3" color="#fff9e8" />
                        <PixelCoin className="h-3 w-3" />
                        <span>Nâng cấp ({cost} Vàng)</span>
                      </button>
                    ) : (
                      <div className="pixel-chip flex h-8 items-center justify-center bg-[#eab242] text-xs text-[#251b18]">
                        Đã tối đa
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : null}

          {kind === 'summon' ? (
            <div className="flex flex-col gap-3">
              {/* Summon Action Row */}
              <div className="pixel-inset flex flex-col gap-2 p-2.5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[11px] leading-snug text-[#251b18] sm:text-xs">
                  Dùng Kim cương rút thẻ nâng độ hiếm cho cả 3 tháp từ Phổ biến tới Huyền thoại!
                </p>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={meta.gems < SINGLE_DRAW_COST}
                    onClick={() => handleDraw(1)}
                    className="pixel-btn-gold inline-flex h-9 cursor-pointer items-center gap-1 px-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {showKeyBadges ? <span className="tv-key">1</span> : null}
                    <PixelGem className="h-3 w-3" />
                    <span className="whitespace-nowrap">Rút x1 ({SINGLE_DRAW_COST})</span>
                  </button>
                  <button
                    type="button"
                    disabled={meta.gems < TRIPLE_DRAW_COST}
                    onClick={() => handleDraw(3)}
                    className="pixel-btn-green inline-flex h-9 cursor-pointer items-center gap-1 px-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {showKeyBadges ? <span className="tv-key">2</span> : null}
                    <PixelGem className="h-3 w-3" />
                    <span className="whitespace-nowrap">Rút x3 ({TRIPLE_DRAW_COST})</span>
                  </button>
                </div>
              </div>

              {showGachaReveal && lastDrawn.length > 0 ? (
                <GachaRevealOverlay
                  cards={lastDrawn}
                  pullNonce={pullNonce}
                  soundEnabled={meta.settings.soundEnabled}
                  canDraw1={meta.gems >= SINGLE_DRAW_COST}
                  canDraw3={meta.gems >= TRIPLE_DRAW_COST}
                  onDrawAgain={handleDraw}
                  onClose={() => setShowGachaReveal(false)}
                />
              ) : null}

              {/* Last Draw Reveal Results */}
              {lastDrawn.length > 0 ? (
                <div className="pixel-panel-dark p-2.5">
                  <div className="mb-1.5 text-[11px] text-[#fff3b0]">Kết quả rút thẻ:</div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {lastDrawn.map((card, i) => {
                      const rDef = TOWER_RARITIES[card.rarity];
                      return (
                        <div
                          key={`${card.towerId}-${i}`}
                          className="flex items-center gap-2 border-2 px-2 py-1.5"
                          style={{
                            borderColor: rDef.borderColor,
                            backgroundColor: rDef.bgTint,
                          }}
                        >
                          <div className="h-10 w-8 shrink-0">
                            <TowerUnit
                              typeId={card.towerId}
                              level={1}
                              rarity={card.rarity}
                              compact
                            />
                          </div>
                          <div className="min-w-0 leading-tight">
                            <div className="truncate text-xs text-[#fff9e8]">{card.towerName}</div>
                            <div className="text-[11px]" style={{ color: rDef.color }}>
                              {rDef.label}
                            </div>
                            <div className="text-[10px] text-[#ffdf6b]">
                              {card.isNewUnlock ? 'Thẻ Mới!' : `Trùng +${card.duplicateGems} Ngọc`}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {/* Equipped Rarity Loadout for all 3 Towers */}
              <div className="flex flex-col gap-2">
                <div className="text-xs text-[#59463f]">Trang bị phẩm chất vào trận:</div>
                {ALL_TOWER_IDS.map((towerId) => {
                  const minRarity = getTowerMinRarity(towerId);
                  const minIdx = RARITY_ORDER.indexOf(minRarity);
                  const unlocked = meta.unlockedRarities[towerId] ?? [minRarity];
                  const equipped = meta.equippedRarity[towerId] ?? minRarity;
                  const availableRarities = RARITY_ORDER.filter(
                    (rId) => RARITY_ORDER.indexOf(rId) >= minIdx,
                  );
                  return (
                    <div
                      key={towerId}
                      className="pixel-inset flex flex-wrap items-center justify-between gap-2 px-2.5 py-2"
                    >
                      <div className="flex items-center gap-2">
                        <div className="h-10 w-8 shrink-0">
                          <TowerUnit typeId={towerId} level={1} rarity={equipped} compact />
                        </div>
                        <div className="leading-tight">
                          <div className="text-xs text-[#251b18] sm:text-sm">
                            {TOWER_DEFS[towerId].name}
                          </div>
                          <div
                            className="mt-0.5 text-[10px] font-bold"
                            style={{ color: equipped === 'legendary' ? '#9c5600' : '#695348' }}
                          >
                            ★ H.thoại: {LEGENDARY_TOWER_SKILLS[towerId].name}
                            {equipped === 'legendary' ? ' (Đã mở)' : ''}
                          </div>
                          <div className="text-[9.5px] leading-snug text-[#59463f]">
                            {towerId === 'archer'
                              ? 'Trói chân cụm quái 2.2s + tên độc xuyên giáp'
                              : towerId === 'cannon'
                                ? 'Đạn pháo tách 5 bom con ném tỏa quanh điểm nổ'
                                : 'Tia hủy diệt: kết liễu ≤45% máu, cấu 14% máu Trùm'}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        {availableRarities.map((rId) => {
                          const rDef = TOWER_RARITIES[rId];
                          const isUnlocked = unlocked.includes(rId);
                          const isEq = equipped === rId;
                          return (
                            <button
                              key={rId}
                              type="button"
                              disabled={!isUnlocked}
                              onClick={() => handleEquip(towerId, rId)}
                              className={`border-2 px-2 py-0.5 text-[10px] sm:text-[11px] ${
                                isEq
                                  ? 'border-[#251b18] bg-[#eab242] text-[#251b18]'
                                  : isUnlocked
                                    ? 'cursor-pointer border-[#251b18] bg-[#362924] hover:brightness-110'
                                    : 'cursor-not-allowed border-[#786157] bg-[#a89578] opacity-40'
                              }`}
                              style={{ color: isEq ? '#251b18' : isUnlocked ? rDef.color : '#251b18' }}
                            >
                              {rDef.shortLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {kind === 'quests' && questState ? (
            <div className="flex flex-col gap-2">
              <div className="pixel-inset flex items-center gap-2 px-3 py-2 text-[11px] text-[#59463f] sm:text-xs">
                <PixelScroll className="h-4 w-4 shrink-0" />
                <span>Hoàn thành nhiệm vụ để nhận nhiều Vàng nâng cấp & Kim cương rút thẻ!</span>
              </div>
              {QUEST_DEFS.map((q, qIdx) => {
                const curr = Math.min(q.target, questState.progress[q.event] ?? 0);
                const claimed = questState.claimedIds.includes(q.id);
                const claimable = isQuestClaimable(questState, q);
                const pct = Math.max(0, Math.min(100, Math.round((curr / q.target) * 100)));
                return (
                  <div
                    key={q.id}
                    data-quest-row={q.id}
                    className={`pixel-inset flex items-center justify-between gap-2 px-3 py-2 ${
                      claimed ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-xs text-[#251b18] sm:text-sm">
                          {q.title}
                        </span>
                        <span className="pixel-panel-dark inline-flex items-center gap-0.5 px-1.5 py-[1px] text-[10px] text-[#ffdf6b]">
                          <PixelCoin className="h-2.5 w-2.5" />+{q.rewardGold}
                        </span>
                        <span className="pixel-panel-dark inline-flex items-center gap-0.5 px-1.5 py-[1px] text-[10px] text-[#9ce4ff]">
                          <PixelGem className="h-2.5 w-2.5" />+{q.rewardGems}
                        </span>
                      </div>
                      <div className="truncate text-[10.5px] text-[#695348] sm:text-[11px]">
                        {q.desc}
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <div className="h-2.5 flex-1 border border-[#251b18] bg-[#4a3a31]">
                          <div
                            className="h-full"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: claimed
                                ? '#7a6d67'
                                : claimable
                                  ? '#4ade80'
                                  : '#eab242',
                            }}
                          />
                        </div>
                        <span className="w-10 text-right text-[10px] text-[#251b18] tabular-nums">
                          {curr}/{q.target}
                        </span>
                      </div>
                    </div>
                    {claimed ? (
                      <span className="pixel-chip shrink-0 bg-[#7a6d67] px-2 py-1 text-[10px] text-[#fff9e8]">
                        Đã nhận
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!claimable}
                        data-claim-quest={q.id}
                        onClick={() => {
                          if (!claimable || !onClaimQuest) return;
                          playHudClickSound(meta.settings.soundEnabled, 'shield');
                          onClaimQuest(q.id);
                        }}
                        className="pixel-btn-green inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 px-2.5 text-[11px] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {showKeyBadges && qIdx < 9 ? <span className="tv-key">{qIdx + 1}</span> : null}
                        <span>Nhận</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : null}

          {kind === 'settings' ? (
            <div className="flex flex-col gap-2.5">
              {/* Sound FX toggle */}
              <div className="pixel-inset flex items-center justify-between px-3 py-2.5">
                <div className="flex items-center gap-2 text-xs text-[#251b18] sm:text-sm">
                  {showKeyBadges ? <span className="tv-key">1</span> : null}
                  {meta.settings.soundEnabled ? (
                    <PixelVolumeOn className="h-4 w-4" color="#376b36" />
                  ) : (
                    <PixelVolumeOff className="h-4 w-4" color="#a83630" />
                  )}
                  <span>Âm thanh hiệu ứng</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextVal = !meta.settings.soundEnabled;
                    if (nextVal) playHudClickSound(true, 'shield');
                    onUpdateMeta(updatePlayerSettings(meta, { soundEnabled: nextVal }));
                  }}
                  className={`${
                    meta.settings.soundEnabled ? 'pixel-btn-green' : 'pixel-btn-dark'
                  } h-8 min-w-[74px] cursor-pointer px-3 text-xs`}
                >
                  {meta.settings.soundEnabled ? 'Bật' : 'Tắt'}
                </button>
              </div>

              {/* Music BGM toggle */}
              <div className="pixel-inset flex items-center justify-between px-3 py-2.5">
                <div className="flex items-center gap-2 text-xs text-[#251b18] sm:text-sm">
                  {showKeyBadges ? <span className="tv-key">2</span> : null}
                  {meta.settings.musicEnabled ? (
                    <PixelVolumeOn className="h-4 w-4" color="#3b6ea5" />
                  ) : (
                    <PixelVolumeOff className="h-4 w-4" color="#a83630" />
                  )}
                  <span>Nhạc nền (BGM)</span>
                </div>
                <button
                  type="button"
                  data-settings-music-toggle="true"
                  onClick={() => {
                    playHudClickSound(meta.settings.soundEnabled, 'soft');
                    onUpdateMeta(
                      updatePlayerSettings(meta, { musicEnabled: !meta.settings.musicEnabled }),
                    );
                  }}
                  className={`${
                    meta.settings.musicEnabled ? 'pixel-btn-green' : 'pixel-btn-dark'
                  } h-8 min-w-[74px] cursor-pointer px-3 text-xs`}
                >
                  {meta.settings.musicEnabled ? 'Bật' : 'Tắt'}
                </button>
              </div>

              {/* Default combat speed (x1 / x2 / x3) */}
              <div className="pixel-inset flex items-center justify-between px-3 py-2.5">
                <div className="flex items-center gap-2 text-xs text-[#251b18] sm:text-sm">
                  {showKeyBadges ? <span className="tv-key">3</span> : null}
                  <span>Tốc độ trận mặc định</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {([1, 2, 3] as const).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => {
                        playHudClickSound(meta.settings.soundEnabled, 'soft');
                        onUpdateMeta(updatePlayerSettings(meta, { defaultSpeed: spd }));
                      }}
                      className={`${
                        meta.settings.defaultSpeed === spd ? 'pixel-btn-gold' : 'pixel-btn-dark'
                      } h-8 min-w-[40px] cursor-pointer px-2 text-xs tabular-nums`}
                    >
                      x{spd}
                    </button>
                  ))}
                </div>
              </div>

              {/* Hints toggle */}
              <div className="pixel-inset flex items-center justify-between px-3 py-2.5">
                <div className="flex items-center gap-2 text-xs text-[#251b18] sm:text-sm">
                  {showKeyBadges ? <span className="tv-key">4</span> : null}
                  <span>Mẹo hướng dẫn nhanh</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playHudClickSound(meta.settings.soundEnabled, 'soft');
                    onUpdateMeta(
                      updatePlayerSettings(meta, { showHints: !meta.settings.showHints }),
                    );
                  }}
                  className={`${
                    meta.settings.showHints ? 'pixel-btn-green' : 'pixel-btn-dark'
                  } h-8 min-w-[74px] cursor-pointer px-3 text-xs`}
                >
                  {meta.settings.showHints ? 'Hiện' : 'Ẩn'}
                </button>
              </div>

              {/* TV Mode numeric remote overlay toggle */}
              <div className="pixel-inset flex items-center justify-between px-3 py-2.5">
                <div className="flex items-center gap-2 text-xs text-[#251b18] sm:text-sm">
                  {showKeyBadges ? <span className="tv-key">5</span> : null}
                  <span>Chế độ TV (Nút số 0–9)</span>
                </div>
                <button
                  type="button"
                  data-settings-tv-toggle="true"
                  onClick={() => {
                    playHudClickSound(meta.settings.soundEnabled, 'soft');
                    onUpdateMeta(
                      updatePlayerSettings(meta, { tvMode: !meta.settings.tvMode }),
                    );
                  }}
                  className={`${
                    meta.settings.tvMode ? 'pixel-btn-gold' : 'pixel-btn-dark'
                  } h-8 min-w-[74px] cursor-pointer px-3 text-xs`}
                >
                  {meta.settings.tvMode ? 'Bật' : 'Tắt'}
                </button>
              </div>

              {/* Reset Progress */}
              <div className="pixel-inset flex items-center justify-between px-3 py-2.5">
                <span className="text-xs text-[#251b18] sm:text-sm">Đặt lại tiến trình</span>
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => {
                      playHudClickSound(meta.settings.soundEnabled, 'soft');
                      setConfirmReset(true);
                    }}
                    className="pixel-btn-danger inline-flex h-8 cursor-pointer items-center gap-1 px-3 text-xs"
                  >
                    <PixelRefresh className="h-3 w-3" color="#fff9e8" />
                    <span>Đặt lại</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const fresh = resetPlayerMeta();
                        onResetCampaign();
                        onUpdateMeta(fresh);
                        setConfirmReset(false);
                      }}
                      className="pixel-btn-danger h-8 cursor-pointer px-2.5 text-xs"
                    >
                      Xác nhận
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="pixel-btn h-8 cursor-pointer px-2.5 text-xs"
                    >
                      Hủy
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

