import React, { useState, FormEvent } from 'react';
import {
  Sparkles,
  Send,
  Archive,
  TrendingUp,
  Plus,
  Loader2,
  Copy,
  Check
} from 'lucide-react';
import {
  P3Workspace,
  P3BenefitsEvaluation,
  Card,
  Column
} from '../../types.ts';

interface P3ReportsCommsViewProps {
  workspace: P3Workspace;
  projectName: string;
  cards: Card[];
  columns: Column[];
  forecastReport: {
    headline: string;
    healthSignal: string;
    timeAndCostForecast: string;
    keyAchievements: string[];
    deviationsAndRecovery: string[];
    nextCycleFocus: string[];
  } | null;
  commDraft: { subject: string; achievements: string; message: string } | null;
  onGenerateForecast: () => Promise<void>;
  onDraftCommAi: (code: 'A10' | 'B05' | 'C04' | 'E03' | 'F06' | 'G03') => Promise<void>;
  onPublishCommunication: (payload: {
    activityCode: 'A10' | 'B05' | 'C04' | 'E03' | 'F06' | 'G03';
    audience: string;
    subject: string;
    achievements: string;
    message: string;
    senderRole: string;
  }) => Promise<void>;
  onSaveBenefits: (payload: P3BenefitsEvaluation) => Promise<void>;
  onCreateArchive: () => Promise<void>;
  aiLoadingCode: string | null;
  aiError: string | null;
}

export const P3ReportsCommsView: React.FC<P3ReportsCommsViewProps> = ({
  workspace,
  projectName,
  cards,
  columns,
  forecastReport,
  commDraft,
  onGenerateForecast,
  onDraftCommAi,
  onPublishCommunication,
  onSaveBenefits,
  onCreateArchive,
  aiLoadingCode,
  aiError
}) => {
  const [subTab, setSubTab] = useState<'forecast' | 'comms' | 'benefits'>('forecast');

  // Focused Communication state
  const [commCode, setCommCode] = useState<'A10' | 'B05' | 'C04' | 'E03' | 'F06' | 'G03'>('C04');
  const [commAudience, setCommAudience] = useState('All Project Stakeholders');
  const [commSubject, setCommSubject] = useState('');
  const [commAchievements, setCommAchievements] = useState('');
  const [commMessage, setCommMessage] = useState('');
  const [commSenderRole, setCommSenderRole] = useState('Project Manager');
  const [copiedForecast, setCopiedForecast] = useState(false);

  // Benefits & Ideas state (G01 / G02)
  const [benefitsDraft, setBenefitsDraft] = useState<P3BenefitsEvaluation>(workspace.benefitsEvaluation);
  const [ideaTitle, setIdeaTitle] = useState('');
  const [ideaTarget, setIdeaTarget] = useState<'Operational Team' | 'Future Project'>('Operational Team');

  React.useEffect(() => {
    setBenefitsDraft(workspace.benefitsEvaluation);
  }, [workspace.projectId, workspace.benefitsEvaluation]);

  React.useEffect(() => {
    if (commDraft) {
      setCommSubject(commDraft.subject || '');
      setCommAchievements(commDraft.achievements || '');
      setCommMessage(commDraft.message || '');
    }
  }, [commDraft]);

  const doneCol = columns[columns.length - 1];
  const doneCards = doneCol ? cards.filter(c => c.columnId === doneCol.id).length : 0;
  const acceptedDel = workspace.deliverables.filter(d => d.acceptanceStatus !== 'pending').length;
  const openRisks = workspace.followUps.filter(f => f.status !== 'Closed').length;

  const handleCopyForecast = () => {
    const text = forecastReport
      ? `${projectName} — 1-Page Forecast (${workspace.currentCycleLabel})\nStatus: ${forecastReport.healthSignal}\n${forecastReport.headline}\nForecast: ${forecastReport.timeAndCostForecast}\nAchievements:\n- ${forecastReport.keyAchievements.join('\n- ')}\nRecovery:\n- ${forecastReport.deviationsAndRecovery.join('\n- ')}`
      : `${projectName} (${workspace.currentCycleLabel}): ${doneCards}/${cards.length} cards done, ${acceptedDel}/${workspace.deliverables.length} deliverables accepted, ${openRisks} open follow-up items.`;
    navigator.clipboard?.writeText(text);
    setCopiedForecast(true);
    setTimeout(() => setCopiedForecast(false), 2000);
  };

  const handleCommSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!commSubject.trim() || !commMessage.trim()) return;
    await onPublishCommunication({
      activityCode: commCode,
      audience: commAudience,
      subject: commSubject.trim(),
      achievements: commAchievements.trim(),
      message: commMessage.trim(),
      senderRole: commSenderRole
    });
    setCommSubject('');
    setCommAchievements('');
    setCommMessage('');
  };

  const handleAddIdea = async () => {
    if (!ideaTitle.trim()) return;
    const next: P3BenefitsEvaluation = {
      ...benefitsDraft,
      ideas: [
        ...benefitsDraft.ideas,
        {
          id: `idea_${Date.now()}`,
          title: ideaTitle.trim(),
          targetType: ideaTarget,
          status: 'Proposed'
        }
      ]
    };
    setBenefitsDraft(next);
    setIdeaTitle('');
    await onSaveBenefits(next);
  };

  return (
    <div className="space-y-6">
      {/* Header & Switcher */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 font-display">
            Reports, Communications & Post-Project Value
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>{workspace.currentCycleLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{doneCards}/{cards.length} board items complete</span>
            <span aria-hidden="true">·</span>
            <span>{acceptedDel}/{workspace.deliverables.length} deliverables accepted</span>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => setSubTab('forecast')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'forecast'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            1-Page Forecast (C01)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('comms')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'comms'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Focused Comms ({workspace.communications.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('benefits')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'benefits'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Archive & Benefits (F04 / G01)
          </button>
        </div>
      </div>

      {aiError && (
        <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
          {aiError}
        </div>
      )}

      {/* 1. 1-PAGE PERFORMANCE & FORECAST REPORT (C01) */}
      {subTab === 'forecast' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 font-display">
                Single-Page Performance & Forecast Report (C01)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Measures progress toward project targets with realistic time/cost forecasts, never effort spent.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyForecast}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                {copiedForecast ? <Check size={13} /> : <Copy size={13} />}
                <span>{copiedForecast ? 'Copied' : 'Copy 1-Page Brief'}</span>
              </button>
              <button
                type="button"
                disabled={aiLoadingCode === 'C01'}
                onClick={onGenerateForecast}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
              >
                {aiLoadingCode === 'C01' ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
                <span>AI Generate Forecast</span>
              </button>
            </div>
          </div>

          {/* Real Numeric KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 py-2 border-b border-slate-100 dark:border-slate-800 font-mono tabular-nums">
            <div>
              <div className="text-xs font-sans text-slate-500 dark:text-slate-400">Deliverables Accepted (D02)</div>
              <div className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-100">
                {acceptedDel}/{workspace.deliverables.length}
              </div>
            </div>
            <div>
              <div className="text-xs font-sans text-slate-500 dark:text-slate-400">Board Completion</div>
              <div className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-100">
                {cards.length > 0 ? Math.round((doneCards / cards.length) * 100) : 0}%
              </div>
            </div>
            <div>
              <div className="text-xs font-sans text-slate-500 dark:text-slate-400">Open Follow-Up Items</div>
              <div className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-100">
                {openRisks}
              </div>
            </div>
            <div>
              <div className="text-xs font-sans text-slate-500 dark:text-slate-400">Target Baseline</div>
              <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100 font-sans truncate">
                {workspace.projectDescription.expectedDuration || 'Not set'}
              </div>
            </div>
          </div>

          {forecastReport ? (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {forecastReport.headline}
                </h3>
                <span className="text-xs font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                  Signal: {forecastReport.healthSignal}
                </span>
              </div>

              <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm text-slate-700 dark:text-slate-200">
                <span className="font-semibold">Time & Cost Forecast: </span>
                {forecastReport.timeAndCostForecast}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Key Achievements
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                    {forecastReport.keyAchievements.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Deviations & C02 Recovery
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                    {forecastReport.deviationsAndRecovery.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Next Cycle Focus
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                    {forecastReport.nextCycleFocus.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center space-y-2">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Click <strong>AI Generate Forecast</strong> to synthesize live board deliverables, velocity, and Follow-Up Register risks into a concise 1-page C01 report.
              </p>
            </div>
          )}
        </div>
      )}

      {/* 2. FOCUSED COMMUNICATIONS (A10, B05, C04, E03, F06, G03) */}
      {subTab === 'comms' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCommSubmit}
            className="xl:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 font-display">
                  Focused Communication Composer
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Keep updates short (a few lines), focused on achievements, with zero corporate jargon.
                </p>
              </div>
              <button
                type="button"
                disabled={aiLoadingCode === commCode}
                onClick={() => onDraftCommAi(commCode)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer shrink-0"
              >
                {aiLoadingCode === commCode ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
                <span>AI Draft</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Checkpoint
                </label>
                <select
                  value={commCode}
                  onChange={e => setCommCode(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  <option value="A10">A10 · Project Start Announcement</option>
                  <option value="B05">B05 · Monthly Expectations Brief</option>
                  <option value="C04">C04 · Weekly Alignment Brief</option>
                  <option value="E03">E03 · Monthly Achievements Thank-You</option>
                  <option value="F06">F06 · Sponsor Closure Announcement</option>
                  <option value="G03">G03 · Realized Benefits Share</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Sender Role
                </label>
                <select
                  value={commSenderRole}
                  onChange={e => setCommSenderRole(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  <option value="Project Manager">Project Manager</option>
                  <option value="Sponsor">Sponsor</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Audience
              </label>
              <input
                type="text"
                value={commAudience}
                onChange={e => setCommAudience(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Subject Line
              </label>
              <input
                type="text"
                value={commSubject}
                onChange={e => setCommSubject(e.target.value)}
                placeholder="Clear, energizing headline..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Expected / Realized Achievements
              </label>
              <input
                type="text"
                value={commAchievements}
                onChange={e => setCommAchievements(e.target.value)}
                placeholder="Focus on tangible outcomes rather than hours worked..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Short Message (3–5 lines max)
              </label>
              <textarea
                rows={4}
                value={commMessage}
                onChange={e => setCommMessage(e.target.value)}
                placeholder="Keep it human, crisp, and aligned with overall goals..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                required
              />
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
            >
              <Send size={13} />
              <span>Publish & Log Communication</span>
            </button>
          </form>

          {/* Communication Feed */}
          <div className="xl:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-display">
              Published Communications Log
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {workspace.communications.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
                  No focused communications logged yet.
                </p>
              ) : (
                workspace.communications.map(c => (
                  <div key={c.id} className="py-3.5 space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                        {c.activityCode} · {c.senderRole}
                      </span>
                      <span className="font-mono tabular-nums">{new Date(c.sentAt).toLocaleDateString()}</span>
                    </div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{c.subject}</div>
                    {c.achievements && (
                      <div className="text-xs text-emerald-700 dark:text-emerald-400">
                        Achievements: {c.achievements}
                      </div>
                    )}
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{c.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. ARCHIVE & POST-PROJECT BENEFITS (F04 / G01 / G02) */}
      {subTab === 'benefits' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 font-display">
                  Post-Project Benefits Evaluation (G01)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Sponsor tracks expected, unexpected, potential benefits, and dis-benefits.
                </p>
              </div>
              <button
                type="button"
                onClick={onCreateArchive}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Archive size={13} />
                <span>{workspace.archivedSnapshotAt ? 'Archive Snapshot Saved' : 'Create F04 Archive'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Expected Benefits Realized
                </label>
                <textarea
                  rows={3}
                  value={benefitsDraft.expectedBenefits}
                  onChange={e => setBenefitsDraft({ ...benefitsDraft, expectedBenefits: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Unexpected Benefits
                </label>
                <textarea
                  rows={3}
                  value={benefitsDraft.unexpectedBenefits}
                  onChange={e => setBenefitsDraft({ ...benefitsDraft, unexpectedBenefits: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Potential Future Benefits
                </label>
                <textarea
                  rows={3}
                  value={benefitsDraft.potentialBenefits}
                  onChange={e => setBenefitsDraft({ ...benefitsDraft, potentialBenefits: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Dis-Benefits Observed
                </label>
                <textarea
                  rows={3}
                  value={benefitsDraft.disBenefits}
                  onChange={e => setBenefitsDraft({ ...benefitsDraft, disBenefits: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => onSaveBenefits(benefitsDraft)}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
              >
                Save Benefits Evaluation
              </button>
            </div>
          </div>

          {/* G02: Generate New Ideas */}
          <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <TrendingUp size={16} className="text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-display">
                Post-Project Ideas & Actions (G02)
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Turn G01 benefit evaluations into concrete operational tweaks or future project proposals.
            </p>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
              {benefitsDraft.ideas.length === 0 ? (
                <div className="p-4 text-xs text-slate-500 dark:text-slate-400">
                  No post-project ideas captured yet.
                </div>
              ) : (
                benefitsDraft.ideas.map(idea => (
                  <div key={idea.id} className="p-3 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100">{idea.title}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{idea.targetType}</div>
                    </div>
                    <select
                      value={idea.status}
                      onChange={async e => {
                        const updated: P3BenefitsEvaluation = {
                          ...benefitsDraft,
                          ideas: benefitsDraft.ideas.map(i =>
                            i.id === idea.id ? { ...i, status: e.target.value as any } : i
                          )
                        };
                        setBenefitsDraft(updated);
                        await onSaveBenefits(updated);
                      }}
                      className="px-2 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    >
                      <option value="Proposed">Proposed</option>
                      <option value="Assigned">Assigned</option>
                      <option value="Launched">Launched</option>
                    </select>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-2 pt-2">
              <input
                type="text"
                value={ideaTitle}
                onChange={e => setIdeaTitle(e.target.value)}
                placeholder="Concrete solution or future project idea..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
              <div className="flex items-center gap-2">
                <select
                  value={ideaTarget}
                  onChange={e => setIdeaTarget(e.target.value as any)}
                  className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  <option value="Operational Team">Operational Team Action</option>
                  <option value="Future Project">New Future Project</option>
                </select>
                <button
                  type="button"
                  onClick={handleAddIdea}
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 cursor-pointer"
                >
                  <Plus size={13} />
                  <span>Add Idea</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
