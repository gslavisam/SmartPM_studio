import React, { useState, FormEvent } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { TeamMember } from '../../types.ts';

interface QuickFollowUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: TeamMember[];
  onSubmit: (payload: {
    type: 'Risk' | 'Issue' | 'Change Request' | 'Improvement';
    title: string;
    eventDescription: string;
    actionableResponse: string;
    custodianId: string | null;
    thresholdDate: string | null;
    severity: 'Low' | 'Medium' | 'High';
    escalateToSponsor: boolean;
    sourceActivity: string;
  }) => Promise<void>;
}

export const QuickFollowUpModal: React.FC<QuickFollowUpModalProps> = ({
  isOpen,
  onClose,
  members,
  onSubmit
}) => {
  const [type, setType] = useState<'Risk' | 'Issue' | 'Change Request' | 'Improvement'>('Risk');
  const [title, setTitle] = useState('');
  const [eventDescription, setEventDescription] = useState('');
  const [actionableResponse, setActionableResponse] = useState('');
  const [custodianId, setCustodianId] = useState<string>(members[0]?.id || '');
  const [thresholdDate, setThresholdDate] = useState('');
  const [severity, setSeverity] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [escalateToSponsor, setEscalateToSponsor] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !actionableResponse.trim()) {
      setError('Both a concise title and an actionable response are required (P3.express D01).');
      return;
    }
    setError('');
    setIsSaving(true);
    try {
      await onSubmit({
        type,
        title: title.trim(),
        eventDescription: eventDescription.trim(),
        actionableResponse: actionableResponse.trim(),
        custodianId: custodianId || null,
        thresholdDate: thresholdDate || null,
        severity,
        escalateToSponsor,
        sourceActivity: 'D01'
      });
      setTitle('');
      setEventDescription('');
      setActionableResponse('');
      setThresholdDate('');
      setEscalateToSponsor(false);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Could not save Follow-Up item.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 font-display">
              Immediate Follow-Up Capture (D01)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Record uncertain risk events, issues, or change requests with an assigned Custodian.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle size={15} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Entry Type
              </label>
              <select
                value={type}
                onChange={e => setType(e.target.value as any)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                <option value="Risk">Risk (Uncertain Event)</option>
                <option value="Issue">Issue (Active Problem)</option>
                <option value="Change Request">Change Request</option>
                <option value="Improvement">Improvement Lesson</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Severity
              </label>
              <select
                value={severity}
                onChange={e => setSeverity(e.target.value as any)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Title (Specific Event or Item)
            </label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g., Supplier API sandbox credentials delayed past Friday"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Event Description (Not just potential impact)
            </label>
            <textarea
              rows={2}
              value={eventDescription}
              onChange={e => setEventDescription(e.target.value)}
              placeholder="Describe the concrete trigger or situation..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Actionable Response (Measurable & Owned)
            </label>
            <textarea
              rows={2}
              value={actionableResponse}
              onChange={e => setActionableResponse(e.target.value)}
              placeholder="e.g., Switch integration tests to local mock adapter and escalate vendor SLA to Sponsor"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Custodian
              </label>
              <select
                value={custodianId}
                onChange={e => setCustodianId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                <option value="">Unassigned</option>
                {members.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.p3Role || m.role})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Closure Threshold Date
              </label>
              <input
                type="date"
                value={thresholdDate}
                onChange={e => setThresholdDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={escalateToSponsor}
              onChange={e => setEscalateToSponsor(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600"
            />
            <span>Escalate to Project Sponsor for approval/visibility</span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
            >
              {isSaving ? 'Saving...' : 'Log in Follow-Up Register'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
