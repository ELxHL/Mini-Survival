import { useState } from 'react';
import {
  MAX_META_UPGRADE_LEVEL,
  META_UPGRADE_DEFS,
  SINGLE_DRAW_COST,
  TRIPLE_DRAW_COST,
  drawTowerCards,
  equipTowerRarity,
  getMetaUpgradeCost,
  resetPlayerMeta,
  updatePlayerSettings,
  upgradeMetaBranch,
  type DrawnCardResult,
  type MetaUpgradeBranch,
  type PlayerMetaState,
} from '../game/playerMetaStore';
import {
  RARITY_ORDER,
  TOWER_DEFS,
  TOWER_RARITIES,
  type TowerRarityId,
  type TowerTypeId,
} from '../game/towerData';
import { playHudClickSound } from '../hud/soundFx';
import {
  PixelArrowUp,
  PixelCard,
  PixelClose,
  PixelCoin,
  PixelGem,
  PixelRefresh,
  PixelVolumeOff,
  PixelVolumeOn,
} from './PixelIcons';
import { TowerUnit } from './TowerUnit';

export type LobbyModalKind = 'upgrade' | 'summon' | 'settings';

interface LobbyModalProps {
  kind: LobbyModalKind;
  meta: PlayerMetaState;
  onUpdateMeta: (next: PlayerMetaState) => void;
  onResetCampaign: () => void;
  onClose: () => void;
}

const UPGRADE_BRANCH_LIST: readonly MetaUpgradeBranch[] = [
  'archer',
  'cannon',
  'mage',
  'economy',
];

const TOWER_IDS: readonly TowerTypeId[] = ['archer', 'cannon', 'mage'];

export function LobbyModal({
  kind,
  meta,
  onUpdateMeta,
  onResetCampaign,
  onClose,
}: LobbyModalProps) {
  const [lastDrawn, setLastDrawn] = useState<DrawnCardResult[]>([]);
  const [confirmReset, setConfirmReset] = useState(false);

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
    onUpdateMeta(res.meta);
  };

  const handleEquip = (towerId: TowerTypeId, rarity: TowerRarityId) => {
    playHudClickSound(meta.settings.soundEnabled, 'soft');
    onUpdateMeta(equipTowerRarity(meta, towerId, rarity));
  };

  return (
    <div
      className="fixed inset-0 z-[1400] flex items-center justify-center p-2.5 sm:p-4"
      style={{ backgroundColor: 'rgba(20, 14, 12, 0.76)' }}
      onClick={onClose}
    >
      <div
        className="pixel-panel flex max-h-[92dvh] w-[min(96vw,680px)] flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex shrink-0 items-center justify-between border-b-2 border-[#251b18] bg-[#e2d2b0] px-3 py-1.5 sm:px-4 sm:py-2.5">
          <div className="flex items-center gap-2">
            {kind === 'upgrade' ? (
              <PixelArrowUp className="h-4 w-4" color="#376b36" />
            ) : kind === 'summon' ? (
              <PixelCard className="h-4 w-4" color="#9942bd" />
            ) : null}
            <h2 className="text-base text-[#251b18] sm:text-lg">
              {kind === 'upgrade'
                ? 'Nâng Cấp Tháp'
                : kind === 'summon'
                  ? 'Rút Thẻ Tháp'
                  : 'Cài Đặt'}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {kind !== 'settings' ? (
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
              className="pixel-btn-dark flex h-7 w-7 cursor-pointer items-center justify-center"
            >
              <PixelClose className="h-3.5 w-3.5" color="#fff9e8" />
            </button>
          </div>
        </div>

        {/* Scrollable Content Body (never clips even on mobile landscape) */}
        <div className="flex-1 overflow-y-auto px-3 py-2 sm:px-4 sm:py-3">
          {kind === 'upgrade' ? (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {UPGRADE_BRANCH_LIST.map((branch) => {
                const def = META_UPGRADE_DEFS[branch];
                const lv = meta.upgradeLevels[branch] ?? 0;
                const cost = getMetaUpgradeCost(branch, lv);
                const canAfford = cost !== null && meta.gems >= cost;

                return (
                  <div
                    key={branch}
                    className="pixel-inset flex flex-col justify-between gap-2 p-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-12 w-11 shrink-0 items-center justify-center bg-[#f0e4c8] border-2 border-[#251b18]">
                        {branch === 'economy' ? (
                          <PixelCoin className="h-6 w-6" />
                        ) : (
                          <div className="h-11 w-9">
                            <TowerUnit
                              typeId={branch}
                              level={1}
                              rarity={meta.equippedRarity[branch]}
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
                        {/* 5-pip level bar */}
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
                        <PixelArrowUp className="h-3 w-3" color="#fff9e8" />
                        <span>Nâng cấp ({cost} Ngọc)</span>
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
                  Rút thẻ để mở khóa phẩm chất cao hơn (tới Huyền thoại) và trang bị vào trận!
                </p>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={meta.gems < SINGLE_DRAW_COST}
                    onClick={() => handleDraw(1)}
                    className="pixel-btn-gold inline-flex h-9 cursor-pointer items-center gap-1 px-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <PixelGem className="h-3 w-3" />
                    <span className="whitespace-nowrap">Rút x1 ({SINGLE_DRAW_COST})</span>
                  </button>
                  <button
                    type="button"
                    disabled={meta.gems < TRIPLE_DRAW_COST}
                    onClick={() => handleDraw(3)}
                    className="pixel-btn-green inline-flex h-9 cursor-pointer items-center gap-1 px-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <PixelGem className="h-3 w-3" />
                    <span className="whitespace-nowrap">Rút x3 ({TRIPLE_DRAW_COST})</span>
                  </button>
                </div>
              </div>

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

              {/* Equipped Rarity Loadout per Tower */}
              <div className="flex flex-col gap-2">
                <div className="text-xs text-[#59463f]">Trang bị phẩm chất vào trận:</div>
                {TOWER_IDS.map((towerId) => {
                  const unlocked = meta.unlockedRarities[towerId];
                  const equipped = meta.equippedRarity[towerId];
                  return (
                    <div
                      key={towerId}
                      className="pixel-inset flex flex-wrap items-center justify-between gap-2 px-2.5 py-2"
                    >
                      <div className="flex items-center gap-2">
                        <div className="h-10 w-8 shrink-0">
                          <TowerUnit typeId={towerId} level={1} rarity={equipped} compact />
                        </div>
                        <span className="text-xs text-[#251b18] sm:text-sm">
                          {TOWER_DEFS[towerId].name}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        {RARITY_ORDER.map((rId) => {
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

          {kind === 'settings' ? (
            <div className="flex flex-col gap-2.5">
              {/* Sound FX toggle */}
              <div className="pixel-inset flex items-center justify-between px-3 py-2.5">
                <div className="flex items-center gap-2 text-xs text-[#251b18] sm:text-sm">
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

              {/* Default combat speed */}
              <div className="pixel-inset flex items-center justify-between px-3 py-2.5">
                <span className="text-xs text-[#251b18] sm:text-sm">Tốc độ trận mặc định</span>
                <div className="flex items-center gap-1.5">
                  {([1, 2] as const).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => {
                        playHudClickSound(meta.settings.soundEnabled, 'soft');
                        onUpdateMeta(updatePlayerSettings(meta, { defaultSpeed: spd }));
                      }}
                      className={`${
                        meta.settings.defaultSpeed === spd ? 'pixel-btn-gold' : 'pixel-btn-dark'
                      } h-8 min-w-[44px] cursor-pointer px-2.5 text-xs tabular-nums`}
                    >
                      x{spd}
                    </button>
                  ))}
                </div>
              </div>

              {/* Hints toggle */}
              <div className="pixel-inset flex items-center justify-between px-3 py-2.5">
                <span className="text-xs text-[#251b18] sm:text-sm">Mẹo hướng dẫn nhanh</span>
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
