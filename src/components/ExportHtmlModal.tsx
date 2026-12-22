import { useMemo, useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import {
  generateReadableStageSummary,
  generateStageEditsHtmlReport,
  type StageReportEntry,
} from '../game/stageEditsStore';

interface ExportHtmlModalProps {
  currentEntry: StageReportEntry;
  allModifiedEntries: StageReportEntry[];
  onClose: () => void;
}

/**
 * Clean mobile-friendly HTML report exporter showing both:
 * 1) Human-readable Vietnamese list of every prop & exact (x, y) position
 * 2) Ready-to-copy / downloadable standalone HTML report
 */
export function ExportHtmlModal({
  currentEntry,
  allModifiedEntries,
  onClose,
}: ExportHtmlModalProps) {
  const [scope, setScope] = useState<'all' | 'current'>(
    allModifiedEntries.length > 0 ? 'all' : 'current',
  );
  const [tab, setTab] = useState<'summary' | 'html'>('summary');
  const [copied, setCopied] = useState(false);

  const entries = useMemo(() => {
    if (scope === 'current') return [currentEntry];
    return allModifiedEntries.length > 0 ? allModifiedEntries : [currentEntry];
  }, [scope, currentEntry, allModifiedEntries]);

  const htmlOutput = useMemo(() => generateStageEditsHtmlReport(entries), [entries]);
  const readableLines = useMemo(
    () => entries.flatMap((entry) => generateReadableStageSummary(entry)),
    [entries],
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(htmlOutput);
      setCopied(true);
      globalThis.setTimeout(() => setCopied(false), 1800);
    } catch {
      setTab('html');
    }
  };

  const handleDownload = () => {
    const blob = new Blob([htmlOutput], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download =
      scope === 'current'
        ? `bo-cuc-man-${currentEntry.stage}.html`
        : `bo-cuc-${entries.length}-man-da-sua.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center p-2.5 sm:p-4"
      style={{ backgroundColor: 'rgba(10, 22, 34, 0.72)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Xuất báo cáo HTML chỉnh sửa màn chơi"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92dvh] w-full max-w-[680px] flex-col overflow-hidden rounded-2xl border border-slate-300 bg-white text-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-extrabold text-slate-900 sm:text-base">
              Xuất HTML bố cục màn chơi
            </h2>
            <p className="text-[11px] text-slate-500">
              Ghi rõ tên cây, vật trang trí, ô đặt tháp và tọa độ (x, y) của từng màn
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scope & View Tabs */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-2 text-xs">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setScope('current')}
              className={`cursor-pointer rounded-lg px-2.5 py-1 font-bold ${
                scope === 'current'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Chỉ Màn {currentEntry.stage}
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`cursor-pointer rounded-lg px-2.5 py-1 font-bold ${
                scope === 'all'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Tất cả đã sửa ({allModifiedEntries.length})
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setTab('summary')}
              className={`cursor-pointer rounded-md px-2.5 py-1 font-semibold ${
                tab === 'summary' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              Danh sách đọc nhanh
            </button>
            <button
              type="button"
              onClick={() => setTab('html')}
              className={`cursor-pointer rounded-md px-2.5 py-1 font-semibold ${
                tab === 'html' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              Mã HTML
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="min-h-0 flex-1 overflow-auto bg-slate-50 p-3 sm:p-4">
          {tab === 'summary' ? (
            <div className="space-y-1 rounded-xl border border-slate-200 bg-white p-3 font-mono text-[11.5px] leading-relaxed text-slate-800 sm:text-xs">
              {readableLines.map((line, i) => (
                <div
                  key={i}
                  className={
                    line.startsWith('Màn ')
                      ? 'mt-2 border-b border-slate-100 pb-1 font-sans text-xs font-extrabold text-emerald-800 first:mt-0 sm:text-[13px]'
                      : 'pl-1 text-slate-700'
                  }
                >
                  {line}
                </div>
              ))}
            </div>
          ) : (
            <pre className="overflow-auto rounded-xl border border-slate-200 bg-[#0f172a] p-3 font-mono text-[10.5px] leading-relaxed text-emerald-200 sm:text-[11px]">
              {htmlOutput}
            </pre>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-200 bg-white px-4 py-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-100 px-3 text-xs font-bold text-slate-800 hover:bg-slate-200"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Đã sao chép!' : 'Sao chép HTML'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-600"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Tải file .html</span>
          </button>
        </div>
      </div>
    </div>
  );
}
