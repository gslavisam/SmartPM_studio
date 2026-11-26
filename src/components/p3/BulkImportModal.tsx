import React, { useState, useMemo, useEffect, FormEvent } from 'react';
import { Layers, X, CheckCircle2, Sparkles, AlertCircle, RefreshCw } from 'lucide-react';
import { Column as ColumnType } from '../../types.ts';

interface BulkImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  columns: ColumnType[];
  onImportSuccess: () => Promise<void>;
}

export const BulkImportModal: React.FC<BulkImportModalProps> = ({
  isOpen,
  onClose,
  columns,
  onImportSuccess
}) => {
  const [targetColumnId, setTargetColumnId] = useState<string>(columns[0]?.id || '');
  const [importText, setImportText] = useState('');
  const [useAi, setUseAi] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (columns.length > 0 && (!targetColumnId || !columns.some(c => c.id === targetColumnId))) {
      setTargetColumnId(columns[0].id);
    }
  }, [columns, targetColumnId]);

  const detectedJsonInfo = useMemo(() => {
    const trimmed = importText.trim();
    if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return null;
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return {
          count: parsed.length,
          label: `${parsed.length} items (Array format)`
        };
      }
      if (parsed && typeof parsed === 'object') {
        const candidates = parsed.requirements || parsed.tasks || parsed.cards || parsed.items || parsed.issues;
        if (Array.isArray(candidates)) {
          const name =
            parsed.metadata?.project ||
            parsed.metadata?.workstream ||
            (parsed.requirements ? 'RTM Requirements' : 'Task List');
          return {
            count: candidates.length,
            label: `${candidates.length} items (${name})`
          };
        }
      }
      return null;
    } catch {
      return null;
    }
  }, [importText]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!importText.trim() || !targetColumnId) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/cards/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          columnId: targetColumnId,
          text: importText.trim(),
          useAi
        })
      });

      if (!res.ok) {
        let errorMsg = 'Failed to import tasks.';
        try {
          const errData = await res.json();
          errorMsg = errData.error || errorMsg;
        } catch {
          const text = await res.text();
          errorMsg = text.slice(0, 200) || `Server error (${res.status})`;
        }
        throw new Error(errorMsg);
      }

      await onImportSuccess();
      setImportText('');
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Error during task import.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-xl w-full flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-900/80">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 rounded-lg">
              <Layers size={16} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-display">
                Bulk Task & JSON Import
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Import plain task lists or structured RTM/JSON files directly into a delivery column.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            aria-label="Close bulk import modal"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Target Column
            </label>
            <select
              value={targetColumnId}
              onChange={e => setTargetColumnId(e.target.value)}
              className="w-full text-xs text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 bg-white dark:bg-slate-800"
              required
            >
              {columns.map(col => (
                <option key={col.id} value={col.id}>
                  {col.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Planning Text or Structured JSON
              </label>
              <span className="text-[11px] text-slate-400 font-mono">JSON / Plain Text</span>
            </div>
            <textarea
              value={importText}
              onChange={e => setImportText(e.target.value)}
              rows={8}
              className="w-full text-xs text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg p-3 bg-slate-50 dark:bg-slate-950 font-mono resize-none focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder={'Paste JSON export (e.g. { "requirements": [...] }) or bullet list of tasks...'}
              required
            />

            {detectedJsonInfo && (
              <div className="mt-2 p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg text-emerald-900 dark:text-emerald-200 text-xs flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div>
                    <p className="font-semibold">Structured JSON Detected</p>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                      Recognized <strong>{detectedJsonInfo.label}</strong>. RACI, Acceptance Criteria, Process Steps, and metadata will be imported natively.
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-semibold bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 px-2 py-0.5 rounded shrink-0">
                  Native Engine
                </span>
              </div>
            )}
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg flex items-start gap-2.5">
            <input
              id="p3-import-ai-toggle"
              type="checkbox"
              checked={useAi}
              onChange={e => setUseAi(e.target.checked)}
              className="w-4 h-4 text-indigo-600 border-slate-300 rounded mt-0.5 cursor-pointer"
            />
            <label htmlFor="p3-import-ai-toggle" className="select-none cursor-pointer">
              <span className="text-xs font-medium text-slate-900 dark:text-slate-100 flex items-center gap-1">
                <Sparkles size={12} className="text-indigo-600 dark:text-indigo-400" />
                Use Smart PM Import (AI Mode for plain text)
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 block">
                Structured JSON bypasses AI automatically for 100% deterministic import. Unstructured text uses Gemini 4 to generate Story Points, priority, and descriptions.
              </span>
            </label>
          </div>

          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg text-rose-700 dark:text-rose-300 text-xs flex items-start gap-1.5">
              <AlertCircle size={14} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading || !importText.trim() || !targetColumnId}
              className="px-4 py-2 text-xs font-medium bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <RefreshCw size={13} className="animate-spin" />
                  <span>Importing...</span>
                </>
              ) : (
                <>
                  {useAi && !detectedJsonInfo ? <Sparkles size={13} /> : <Layers size={13} />}
                  <span>Start Bulk Import</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
