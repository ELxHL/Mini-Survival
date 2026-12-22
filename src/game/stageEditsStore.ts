import { PROP_META, type AssetPropId } from './assetManifest';
import type { Point2D, StageNode, StageProp } from './chapterMapData';

export const STAGE_EDITS_STORAGE_KEY = 'td-chapter1-stage-edits-v1';

export interface EditableStageLayout {
  props: StageProp[];
  towerSlots: Point2D[];
  pathPoints: Point2D[];
  updatedAt: string;
}

export type StageEditsMap = Record<number, EditableStageLayout>;

function cloneLayout(layout: EditableStageLayout): EditableStageLayout {
  return {
    props: layout.props.map((p) => ({ ...p })),
    towerSlots: layout.towerSlots.map((s) => ({ x: Math.round(s.x), y: Math.round(s.y) })),
    pathPoints: layout.pathPoints.map((pt) => ({ x: Math.round(pt.x), y: Math.round(pt.y) })),
    updatedAt: layout.updatedAt,
  };
}

export function getDefaultLayoutForStage(node: StageNode): EditableStageLayout {
  return {
    props: node.props.map((p) => ({ ...p })),
    towerSlots: node.towerSlots.map((s) => ({ ...s })),
    pathPoints: node.pathPoints.map((pt) => ({ ...pt })),
    updatedAt: new Date().toISOString(),
  };
}

export function loadAllStageEdits(): StageEditsMap {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(STAGE_EDITS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, EditableStageLayout>;
    const clean: StageEditsMap = {};
    for (const [k, v] of Object.entries(parsed)) {
      const stageNum = Number(k);
      if (Number.isInteger(stageNum) && stageNum >= 1 && stageNum <= 50 && v && Array.isArray(v.props)) {
        clean[stageNum] = cloneLayout(v);
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function persistAllStageEdits(edits: StageEditsMap): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STAGE_EDITS_STORAGE_KEY, JSON.stringify(edits));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function getPropVietnameseName(id: AssetPropId): string {
  return PROP_META[id]?.label ?? id;
}

function escapeHtml(input: string): string {
  return input
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export interface StageReportEntry {
  stage: number;
  zoneName: string;
  layout: EditableStageLayout;
  isModified: boolean;
}

/** Generate concise human-readable Vietnamese lines listing every prop & coordinate on a stage */
export function generateReadableStageSummary(entry: StageReportEntry): string[] {
  const lines: string[] = [];
  lines.push(
    `Màn ${entry.stage} (${entry.zoneName}) — ${entry.layout.props.length} vật trang trí, ${entry.layout.towerSlots.length} ô đặt tháp`,
  );
  entry.layout.props.forEach((p, idx) => {
    lines.push(
      `  • #${idx + 1} ${getPropVietnameseName(p.id)} (${p.id}) tại (x: ${Math.round(p.x)}, y: ${Math.round(p.y)}) · Tỉ lệ ${p.scale.toFixed(2)}× · Lật: ${p.flip ? 'Có' : 'Không'}`,
    );
  });
  entry.layout.towerSlots.forEach((s, idx) => {
    lines.push(`  • Ô đặt tháp #${idx + 1} tại (x: ${Math.round(s.x)}, y: ${Math.round(s.y)})`);
  });
  return lines;
}

/**
 * Produce a clean, standalone, self-contained HTML report documenting every placed prop,
 * exact (x, y) coordinate, scale, flip flag, tower pad positions, and road waypoints.
 */
export function generateStageEditsHtmlReport(entries: readonly StageReportEntry[]): string {
  const now = new Date().toLocaleString('vi-VN');
  const sections = entries
    .map((entry) => {
      const propRows = entry.layout.props
        .map(
          (p, i) => `        <tr>
          <td>${i + 1}</td>
          <td>${escapeHtml(getPropVietnameseName(p.id))}</td>
          <td><code>${escapeHtml(p.id)}</code></td>
          <td>${Math.round(p.x)}, ${Math.round(p.y)}</td>
          <td>${p.scale.toFixed(2)}×</td>
          <td>${p.flip ? 'Có' : 'Không'}</td>
        </tr>`,
        )
        .join('\n');

      const padRows = entry.layout.towerSlots
        .map(
          (s, i) => `        <tr>
          <td>Ô #${i + 1}</td>
          <td>${Math.round(s.x)}, ${Math.round(s.y)}</td>
        </tr>`,
        )
        .join('\n');

      const roadList = entry.layout.pathPoints
        .map((pt) => `(${Math.round(pt.x)}, ${Math.round(pt.y)})`)
        .join(' → ');

      const badge = entry.isModified ? 'Đã chỉnh sửa' : 'Mặc định';

      return `  <section class="stage-card">
    <h2>Màn ${entry.stage} · ${escapeHtml(entry.zoneName)} <span class="badge">${badge}</span></h2>
    <p class="meta">Lối đi quái (1000×560): ${escapeHtml(roadList)}</p>
    <h3>Vật trang trí (${entry.layout.props.length})</h3>
    <table>
      <thead>
        <tr>
          <th>#</th>
          <th>Tên vật</th>
          <th>Mã</th>
          <th>Vị trí (x, y)</th>
          <th>Tỉ lệ</th>
          <th>Lật ngang</th>
        </tr>
      </thead>
      <tbody>
${propRows || '        <tr><td colspan="6">Chưa có vật trang trí nào.</td></tr>'}
      </tbody>
    </table>
    <h3>Ô đặt tháp (${entry.layout.towerSlots.length})</h3>
    <table>
      <thead>
        <tr>
          <th>Ô</th>
          <th>Vị trí (x, y)</th>
        </tr>
      </thead>
      <tbody>
${padRows}
      </tbody>
    </table>
  </section>`;
    })
    .join('\n\n');

  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>Báo Cáo Chỉnh Sửa Màn Chơi — Chương 1</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #f4f6f1; color: #1e293b; margin: 0; padding: 24px; line-height: 1.5; }
    h1 { margin: 0 0 6px; font-size: 22px; color: #14532d; }
    .sub { margin: 0 0 20px; font-size: 13px; color: #475569; }
    .stage-card { background: #fff; border: 1px solid #cbd5e1; border-radius: 12px; padding: 16px 20px; margin-bottom: 18px; }
    h2 { margin: 0 0 8px; font-size: 17px; color: #0f172a; }
    h3 { margin: 14px 0 6px; font-size: 14px; color: #334155; }
    .badge { display: inline-block; margin-left: 8px; padding: 2px 8px; border-radius: 999px; font-size: 11px; background: #dcfce7; color: #166534; }
    .meta { margin: 4px 0 10px; font-size: 12px; color: #475569; font-family: ui-monospace, monospace; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { border: 1px solid #e2e8f0; padding: 6px 10px; text-align: left; }
    th { background: #f1f5f9; font-weight: 700; }
    code { background: #f1f5f9; padding: 1px 5px; border-radius: 4px; font-size: 12px; }
  </style>
</head>
<body>
  <h1>Báo Cáo Bố Cục & Tài Nguyên Các Màn Chơi</h1>
  <p class="sub">Xuất lúc: ${escapeHtml(now)} · Hệ tọa độ sân đấu: 1000 × 560 · Số màn xuất: ${entries.length}</p>

${sections}
</body>
</html>`;
}
