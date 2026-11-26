import React, { useState, useMemo, FormEvent } from 'react';
import {
  FileText,
  GitBranch,
  AlertTriangle,
  HeartPulse,
  Plus,
  Trash2,
  Check,
  Sparkles,
  RefreshCw,
  Loader2,
  ShieldAlert,
  Lock
} from 'lucide-react';
import {
  P3Workspace,
  P3DocumentKey,
  P3ProjectDescription,
  P3DeliverableNode,
  P3FollowUpItem,
  TeamMember,
  Card,
  P3Perspective
} from '../../types.ts';

interface P3CoreDocumentsViewProps {
  workspace: P3Workspace;
  activeDoc: P3DocumentKey;
  onSelectDoc: (doc: P3DocumentKey) => void;
  members: TeamMember[];
  cards: Card[];
  perspective: P3Perspective;
  onSaveDescription: (desc: P3ProjectDescription) => Promise<void>;
  onAddDeliverable: (payload: Partial<P3DeliverableNode>) => Promise<void>;
  onUpdateDeliverable: (id: string, updates: Partial<P3DeliverableNode>) => Promise<void>;
  onDeleteDeliverable: (id: string) => Promise<void>;
  onSyncDeliverablesFromCards: () => Promise<void>;
  onOpenQuickFollowUp: () => void;
  onUpdateFollowUp: (id: string, updates: Partial<P3FollowUpItem>) => Promise<void>;
  onDeleteFollowUp: (id: string) => Promise<void>;
  onAddPeerReview: (payload: { gateCode: 'A07' | 'B02' | 'F03'; reviewerName: string; score: number; rootCauseNotes: string }) => Promise<void>;
  onSubmitSatisfaction: (payload: { surveyType: 'Monthly (E01)' | 'Final (F02)'; alignmentScore: number; communicationScore: number; progressScore: number; feedbackNote: string }) => Promise<void>;
  onRunAiAssist: (actionType: 'draft_description' | 'generate_deliverables' | 'suggest_followup' | 'synthesize_lessons', activityCode: string, notes?: string) => Promise<void>;
  aiLoadingCode: string | null;
  aiError: string | null;
}

export const P3CoreDocumentsView: React.FC<P3CoreDocumentsViewProps> = ({
  workspace,
  activeDoc,
  onSelectDoc,
  members,
  cards,
  perspective,
  onSaveDescription,
  onAddDeliverable,
  onUpdateDeliverable,
  onDeleteDeliverable,
  onSyncDeliverablesFromCards,
  onOpenQuickFollowUp,
  onUpdateFollowUp,
  onDeleteFollowUp,
  onAddPeerReview,
  onSubmitSatisfaction,
  onRunAiAssist,
  aiLoadingCode,
  aiError
}) => {
  // Project Description state synced on doc change
  const [descDraft, setDescDraft] = useState<P3ProjectDescription>(workspace.projectDescription);
  const [isSavingDesc, setIsSavingDesc] = useState(false);
  const [descSavedMsg, setDescSavedMsg] = useState(false);

  // Sync local draft when workspace project changes or AI updates it
  React.useEffect(() => {
    setDescDraft(workspace.projectDescription);
  }, [workspace.projectId, workspace.projectDescription]);

  // New Stakeholder form
  const [stkName, setStkName] = useState('');
  const [stkRole, setStkRole] = useState('');
  const [stkOrg, setStkOrg] = useState('Internal');
  const [stkFormat, setStkFormat] = useState('1-Page Weekly Forecast (C01)');

  // New Deliverable form
  const [delTitle, setDelTitle] = useState('');
  const [delParentId, setDelParentId] = useState('');
  const [delDesc, setDelDesc] = useState('');
  const [delPriority, setDelPriority] = useState<'P0' | 'P1' | 'P2' | 'P3'>('P1');
  const [delCustodianId, setDelCustodianId] = useState(members[0]?.id || '');
  const [isSyncingDel, setIsSyncingDel] = useState(false);

  // Follow-up filters
  const [fuTypeFilter, setFuTypeFilter] = useState<'ALL' | 'Risk' | 'Issue' | 'Change Request' | 'Improvement'>('ALL');
  const [fuStatusFilter, setFuStatusFilter] = useState<'ALL' | 'Open' | 'In Action' | 'Closed'>('ALL');
  const [fuCustodianFilter, setFuCustodianFilter] = useState<string>('ALL');

  // Health Register: Peer review & Anonymous Satisfaction forms
  const [prGate, setPrGate] = useState<'A07' | 'B02' | 'F03'>('B02');
  const [prReviewer, setPrReviewer] = useState('');
  const [prScore, setPrScore] = useState(8);
  const [prNotes, setPrNotes] = useState('');

  const [satType, setSatType] = useState<'Monthly (E01)' | 'Final (F02)'>('Monthly (E01)');
  const [satAlign, setSatAlign] = useState(4);
  const [satComm, setSatComm] = useState(4);
  const [satProg, setSatProg] = useState(4);
  const [satNote, setSatNote] = useState('');
  const [satSubmitted, setSatSubmitted] = useState(false);

  const memberName = (id: string | null) => {
    if (!id) return 'Unassigned';
    return members.find(m => m.id === id)?.name || 'Unknown';
  };

  const handleSaveDesc = async (e: FormEvent) => {
    e.preventDefault();
    setIsSavingDesc(true);
    await onSaveDescription(descDraft);
    setIsSavingDesc(false);
    setDescSavedMsg(true);
    setTimeout(() => setDescSavedMsg(false), 2500);
  };

  const handleAddStakeholder = async () => {
    if (!stkName.trim()) return;
    const next: P3ProjectDescription = {
      ...descDraft,
      stakeholders: [
        ...descDraft.stakeholders,
        {
          id: `stk_${Date.now()}`,
          name: stkName.trim(),
          role: stkRole.trim() || 'Stakeholder',
          organization: stkOrg.trim() || 'Internal',
          influence: 'Medium',
          preferredReportFormat: stkFormat
        }
      ]
    };
    setDescDraft(next);
    setStkName('');
    setStkRole('');
    await onSaveDescription(next);
  };

  const handleRemoveStakeholder = async (id: string) => {
    const next: P3ProjectDescription = {
      ...descDraft,
      stakeholders: descDraft.stakeholders.filter(s => s.id !== id)
    };
    setDescDraft(next);
    await onSaveDescription(next);
  };

  const handleCreateDeliverable = async (e: FormEvent) => {
    e.preventDefault();
    if (!delTitle.trim()) return;
    await onAddDeliverable({
      title: delTitle.trim(),
      parentId: delParentId || null,
      description: delDesc.trim(),
      priority: delPriority,
      custodianId: delCustodianId || null,
      cycleTag: `Month ${workspace.monthlyCycleNumber}`
    });
    setDelTitle('');
    setDelDesc('');
  };

  const orderedDeliverables = useMemo(() => {
    const roots = workspace.deliverables.filter(d => !d.parentId);
    const result: { node: P3DeliverableNode; depth: number }[] = [];
    const appendChildren = (parentId: string, depth: number) => {
      workspace.deliverables
        .filter(d => d.parentId === parentId)
        .forEach(child => {
          result.push({ node: child, depth });
          appendChildren(child.id, depth + 1);
        });
    };
    roots.forEach(r => {
      result.push({ node: r, depth: 0 });
      appendChildren(r.id, 1);
    });
    // Include any orphan nodes whose parent was deleted
    workspace.deliverables.forEach(d => {
      if (!result.some(r => r.node.id === d.id)) {
        result.push({ node: d, depth: 0 });
      }
    });
    return result;
  }, [workspace.deliverables]);

  const filteredFollowUps = useMemo(() => {
    return workspace.followUps.filter(item => {
      if (fuTypeFilter !== 'ALL' && item.type !== fuTypeFilter) return false;
      if (fuStatusFilter !== 'ALL' && item.status !== fuStatusFilter) return false;
      if (fuCustodianFilter !== 'ALL' && item.custodianId !== fuCustodianFilter) return false;
      if (perspective === 'Sponsor' && !item.escalateToSponsor && item.severity !== 'High') return false;
      return true;
    });
  }, [workspace.followUps, fuTypeFilter, fuStatusFilter, fuCustodianFilter, perspective]);

  const acceptedDeliverablesCount = workspace.deliverables.filter(d => d.acceptanceStatus !== 'pending').length;
  const openFollowUpsCount = workspace.followUps.filter(f => f.status !== 'Closed').length;

  return (
    <div className="space-y-6">
      {/* Header & Document Switcher */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 font-display">
            4 Core P3.express Registers
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>{workspace.deliverables.length} deliverables ({acceptedDeliverablesCount} accepted)</span>
            <span aria-hidden="true">·</span>
            <span>{openFollowUpsCount} open follow-up items</span>
            <span aria-hidden="true">·</span>
            <span>{workspace.peerReviews.length} peer reviews</span>
            {workspace.archivedSnapshotAt && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                  <Lock size={12} /> Archived ({new Date(workspace.archivedSnapshotAt).toLocaleDateString()})
                </span>
              </>
            )}
          </div>
        </div>

        {/* Document Segmented Control */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => onSelectDoc('description')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeDoc === 'description'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <FileText size={13} />
            <span>Project Description</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectDoc('deliverables')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeDoc === 'deliverables'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <GitBranch size={13} />
            <span>Deliverables Map</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectDoc('followup')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeDoc === 'followup'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <AlertTriangle size={13} />
            <span>Follow-Up Register</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectDoc('health')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeDoc === 'health'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <HeartPulse size={13} />
            <span>Health Register</span>
          </button>
        </div>
      </div>

      {aiError && (
        <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
          {aiError}
        </div>
      )}

      {/* 1. PROJECT DESCRIPTION (A04) */}
      {activeDoc === 'description' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveDesc}
            className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
          >
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 font-display">
                  Project Description (A04)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Keep concise, clear, and free of meaningless corporate statements.
                </p>
              </div>
              <button
                type="button"
                disabled={aiLoadingCode === 'A04'}
                onClick={() => onRunAiAssist('draft_description', 'A04')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {aiLoadingCode === 'A04' ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
                <span>AI Draft</span>
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Purpose & Expected Benefits
              </label>
              <textarea
                rows={3}
                value={descDraft.purposeAndBenefits}
                onChange={e => setDescDraft({ ...descDraft, purposeAndBenefits: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Expected Cost
                </label>
                <input
                  type="text"
                  value={descDraft.expectedCost}
                  onChange={e => setDescDraft({ ...descDraft, expectedCost: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Expected Duration
                </label>
                <input
                  type="text"
                  value={descDraft.expectedDuration}
                  onChange={e => setDescDraft({ ...descDraft, expectedDuration: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Requirements & Quality Expectations
              </label>
              <textarea
                rows={2}
                value={descDraft.requirementsAndQuality}
                onChange={e => setDescDraft({ ...descDraft, requirementsAndQuality: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  In-Scope Elements
                </label>
                <textarea
                  rows={3}
                  value={descDraft.inScope}
                  onChange={e => setDescDraft({ ...descDraft, inScope: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Out-of-Scope Elements
                </label>
                <textarea
                  rows={3}
                  value={descDraft.outOfScope}
                  onChange={e => setDescDraft({ ...descDraft, outOfScope: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {descSavedMsg ? 'Project Description saved.' : `Last updated ${new Date(descDraft.updatedAt).toLocaleDateString()}`}
              </span>
              <button
                type="submit"
                disabled={isSavingDesc}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
              >
                {isSavingDesc ? 'Saving...' : 'Save Project Description'}
              </button>
            </div>
          </form>

          {/* Stakeholders & Report Format Registry (A04 + C01) */}
          <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-display">
                Stakeholders & Report Format (A04 / C01)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Track every influential stakeholder and verify their preferred report format.
              </p>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
              {descDraft.stakeholders.length === 0 ? (
                <div className="p-4 text-xs text-slate-500 dark:text-slate-400">
                  No stakeholders logged yet. Add internal sponsors, team leads, or external customers below.
                </div>
              ) : (
                descDraft.stakeholders.map(s => (
                  <div key={s.id} className="p-3 flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {s.name} · <span className="text-slate-500 dark:text-slate-400 font-normal">{s.role}</span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {s.organization} · Report: {s.preferredReportFormat}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveStakeholder(s.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      aria-label={`Remove ${s.name}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="pt-2 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={stkName}
                  onChange={e => setStkName(e.target.value)}
                  placeholder="Stakeholder name"
                  className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
                <input
                  type="text"
                  value={stkRole}
                  onChange={e => setStkRole(e.target.value)}
                  placeholder="Role (e.g. Sponsor)"
                  className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={stkOrg}
                  onChange={e => setStkOrg(e.target.value)}
                  placeholder="Organization"
                  className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
                <input
                  type="text"
                  value={stkFormat}
                  onChange={e => setStkFormat(e.target.value)}
                  placeholder="Preferred report format"
                  className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
              <button
                type="button"
                onClick={handleAddStakeholder}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Plus size={14} />
                <span>Add Stakeholder</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. DELIVERABLES MAP (A05 + D02) */}
      {activeDoc === 'deliverables' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 font-display">
                Deliverables Map (A05) & Daily Acceptance (D02)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Name deliverables as noun phrases (outputs, not work). Preliminary approval in D02 syncs directly to linked Delivery Board cards.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={isSyncingDel}
                onClick={async () => {
                  setIsSyncingDel(true);
                  await onSyncDeliverablesFromCards();
                  setIsSyncingDel(false);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw size={13} className={isSyncingDel ? 'animate-spin' : ''} />
                <span>Sync Board Cards ({cards.length})</span>
              </button>
              <button
                type="button"
                disabled={aiLoadingCode === 'A05'}
                onClick={() => onRunAiAssist('generate_deliverables', 'A05')}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer whitespace-nowrap"
              >
                {aiLoadingCode === 'A05' ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
                <span>AI Suggest Deliverables</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Deliverables Hierarchy Table */}
            <div className="xl:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              {orderedDeliverables.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    No deliverables defined yet.
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Add noun-phrase deliverables on the right or sync existing Delivery Board / RTM cards.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        <th className="py-3 px-4">Deliverable (Noun Phrase)</th>
                        <th className="py-3 px-3">Priority</th>
                        <th className="py-3 px-3">Custodian</th>
                        <th className="py-3 px-3">Cards</th>
                        <th className="py-3 px-3">Acceptance (D02 / F01)</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                      {orderedDeliverables.map(({ node, depth }) => (
                        <tr key={node.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="py-3 px-4">
                            <div style={{ paddingLeft: `${depth * 20}px` }} className="flex items-start gap-2">
                              {depth > 0 && <span className="text-slate-400 font-mono text-xs mt-0.5">└</span>}
                              <div>
                                <div className="font-medium text-slate-900 dark:text-slate-100">{node.title}</div>
                                {node.description && (
                                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{node.description}</div>
                                )}
                                <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 font-mono">
                                  {node.cycleTag}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                            {node.priority}
                          </td>
                          <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300">
                            {memberName(node.custodianId)}
                          </td>
                          <td className="py-3 px-3 font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                            {node.linkedCardIds?.length || 0}
                          </td>
                          <td className="py-3 px-3">
                            <select
                              value={node.acceptanceStatus}
                              onChange={e =>
                                onUpdateDeliverable(node.id, {
                                  acceptanceStatus: e.target.value as P3DeliverableNode['acceptanceStatus']
                                })
                              }
                              className="px-2 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer"
                            >
                              <option value="pending">Pending</option>
                              <option value="preliminary_approved">Preliminary (D02)</option>
                              <option value="final_approved">Final Handover (F01)</option>
                            </select>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => onDeleteDeliverable(node.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                              aria-label={`Delete ${node.title}`}
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Add Deliverable Form */}
            <form
              onSubmit={handleCreateDeliverable}
              className="xl:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
            >
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-display">
                Add Deliverable Node
              </h3>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Deliverable Name (Noun Phrase)
                </label>
                <input
                  type="text"
                  value={delTitle}
                  onChange={e => setDelTitle(e.target.value)}
                  placeholder="e.g., Customer Onboarding Portal"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Parent Deliverable (Optional)
                </label>
                <select
                  value={delParentId}
                  onChange={e => setDelParentId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  <option value="">Top-Level Deliverable</option>
                  {workspace.deliverables.map(d => (
                    <option key={d.id} value={d.id}>{d.title}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Priority
                  </label>
                  <select
                    value={delPriority}
                    onChange={e => setDelPriority(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    <option value="P0">P0 (Must)</option>
                    <option value="P1">P1 (Should)</option>
                    <option value="P2">P2 (Could)</option>
                    <option value="P3">P3 (Low)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Custodian
                  </label>
                  <select
                    value={delCustodianId}
                    onChange={e => setDelCustodianId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    <option value="">Unassigned</option>
                    {members.map(m => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Scope & Quality Notes
                </label>
                <textarea
                  rows={2}
                  value={delDesc}
                  onChange={e => setDelDesc(e.target.value)}
                  placeholder="Short quality or dependency notes..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
              <button
                type="submit"
                className="w-full px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white cursor-pointer"
              >
                Add to Deliverables Map
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 3. FOLLOW-UP REGISTER (A06 / D01 / E02) */}
      {activeDoc === 'followup' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 font-display">
                Follow-Up Register (Risks, Issues, Changes & Improvements)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Every entry requires an actionable, measurable response and an assigned Custodian.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={aiLoadingCode === 'D01'}
                onClick={() => onRunAiAssist('suggest_followup', 'D01')}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer whitespace-nowrap"
              >
                {aiLoadingCode === 'D01' ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
                <span>AI Suggest Risks & Responses</span>
              </button>
              <button
                type="button"
                onClick={onOpenQuickFollowUp}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer whitespace-nowrap"
              >
                <Plus size={14} />
                <span>Log Follow-Up</span>
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={fuTypeFilter}
              onChange={e => setFuTypeFilter(e.target.value as any)}
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
            >
              <option value="ALL">All Types</option>
              <option value="Risk">Risks</option>
              <option value="Issue">Issues</option>
              <option value="Change Request">Change Requests</option>
              <option value="Improvement">Improvements</option>
            </select>
            <select
              value={fuStatusFilter}
              onChange={e => setFuStatusFilter(e.target.value as any)}
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
            >
              <option value="ALL">All Statuses</option>
              <option value="Open">Open</option>
              <option value="In Action">In Action</option>
              <option value="Closed">Closed</option>
            </select>
            <select
              value={fuCustodianFilter}
              onChange={e => setFuCustodianFilter(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
            >
              <option value="ALL">All Custodians</option>
              {members.map(m => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            {filteredFollowUps.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  No Follow-Up items match the current filter.
                </p>
                <button
                  type="button"
                  onClick={onOpenQuickFollowUp}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                >
                  Log First Item
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <th className="py-3 px-4">Type & Event</th>
                      <th className="py-3 px-3">Actionable Response</th>
                      <th className="py-3 px-3">Custodian</th>
                      <th className="py-3 px-3">Threshold</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-4 text-right">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                    {filteredFollowUps.map(item => (
                      <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 align-top">
                        <td className="py-3 px-4 max-w-xs">
                          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                            {item.type} · {item.severity}
                            {item.escalateToSponsor && (
                              <span className="ml-2 text-rose-600 dark:text-rose-400 font-semibold">
                                · Sponsor Escalation
                              </span>
                            )}
                          </div>
                          <div className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                            {item.title}
                          </div>
                          {item.eventDescription && (
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                              {item.eventDescription}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 max-w-sm text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                          {item.actionableResponse}
                        </td>
                        <td className="py-3 px-3">
                          <select
                            value={item.custodianId || ''}
                            onChange={e => onUpdateFollowUp(item.id, { custodianId: e.target.value || null })}
                            className="px-2 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                          >
                            <option value="">Unassigned</option>
                            {members.map(m => (
                              <option key={m.id} value={m.id}>{m.name}</option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-3 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                          {item.thresholdDate || '—'}
                        </td>
                        <td className="py-3 px-3">
                          <select
                            value={item.status}
                            onChange={e => onUpdateFollowUp(item.id, { status: e.target.value as any })}
                            className="px-2 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                          >
                            <option value="Open">Open</option>
                            <option value="In Action">In Action</option>
                            <option value="Closed">Closed</option>
                          </select>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => onDeleteFollowUp(item.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                            aria-label={`Delete ${item.title}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. HEALTH REGISTER (A07 / B02 / E01 / F02 / F03) */}
      {activeDoc === 'health' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Peer Reviews */}
          <div className="xl:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 font-display">
                Peer Reviews (A07, B02, F03)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                External PM peer review scores and root-cause findings before Go/No-Go decisions.
              </p>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
              {workspace.peerReviews.length === 0 ? (
                <div className="p-4 text-xs text-slate-500 dark:text-slate-400">
                  No peer reviews recorded yet.
                </div>
              ) : (
                workspace.peerReviews.map(pr => (
                  <div key={pr.id} className="p-3.5 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-300">
                        {pr.gateCode} · {pr.cycleLabel}
                      </span>
                      <span className="font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                        {pr.score}/10
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Reviewer: {pr.reviewerName} · {new Date(pr.createdAt).toLocaleDateString()}
                    </div>
                    {pr.rootCauseNotes && (
                      <p className="text-xs text-slate-700 dark:text-slate-300 pt-1">{pr.rootCauseNotes}</p>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="pt-2 space-y-3 border-t border-slate-100 dark:border-slate-800">
              <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Log New Peer Review
              </h3>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={prGate}
                  onChange={e => setPrGate(e.target.value as any)}
                  className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  <option value="A07">A07 Initiation</option>
                  <option value="B02">B02 Monthly</option>
                  <option value="F03">F03 Closure</option>
                </select>
                <input
                  type="text"
                  value={prReviewer}
                  onChange={e => setPrReviewer(e.target.value)}
                  placeholder="Reviewer name"
                  className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={prScore}
                  onChange={e => setPrScore(Number(e.target.value))}
                  className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono tabular-nums"
                />
              </div>
              <textarea
                rows={2}
                value={prNotes}
                onChange={e => setPrNotes(e.target.value)}
                placeholder="Root-cause findings or required adjustments..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={async () => {
                  await onAddPeerReview({
                    gateCode: prGate,
                    reviewerName: prReviewer.trim() || 'External PM',
                    score: prScore,
                    rootCauseNotes: prNotes.trim()
                  });
                  setPrReviewer('');
                  setPrNotes('');
                }}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white cursor-pointer"
              >
                Save Peer Review
              </button>
            </div>
          </div>

          {/* Right: Anonymous Stakeholder Satisfaction (E01 / F02) */}
          <div className="xl:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 font-display">
                  Anonymous Stakeholder Satisfaction (E01, F02)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Strictly aggregate averages only. Individual respondent identities are never recorded.
                </p>
              </div>
              <button
                type="button"
                disabled={aiLoadingCode === 'E02'}
                onClick={() => onRunAiAssist('synthesize_lessons', 'E02')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer shrink-0"
              >
                {aiLoadingCode === 'E02' ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
                <span>AI Lessons (E02)</span>
              </button>
            </div>

            {/* Aggregate Survey Cards */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
              {workspace.satisfactionSurveys.length === 0 ? (
                <div className="p-4 text-xs text-slate-500 dark:text-slate-400">
                  No satisfaction evaluations submitted yet.
                </div>
              ) : (
                workspace.satisfactionSurveys.map(surv => {
                  const count = surv.responses.length || 1;
                  const avgAlign = (surv.responses.reduce((s, r) => s + r.alignmentScore, 0) / count).toFixed(1);
                  const avgComm = (surv.responses.reduce((s, r) => s + r.communicationScore, 0) / count).toFixed(1);
                  const avgProg = (surv.responses.reduce((s, r) => s + r.progressScore, 0) / count).toFixed(1);
                  return (
                    <div key={surv.id} className="p-3.5 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {surv.cycleLabel} · {surv.surveyType}
                        </span>
                        <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                          {surv.responses.length} anonymous responses
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-3 text-xs font-mono tabular-nums pt-1">
                        <div>
                          <div className="text-slate-500 dark:text-slate-400 font-sans">Alignment</div>
                          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{avgAlign} / 5</div>
                        </div>
                        <div>
                          <div className="text-slate-500 dark:text-slate-400 font-sans">Comms</div>
                          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{avgComm} / 5</div>
                        </div>
                        <div>
                          <div className="text-slate-500 dark:text-slate-400 font-sans">Progress</div>
                          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{avgProg} / 5</div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Submit Anonymous Pulse */}
            <div className="pt-2 space-y-3 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Submit Anonymous Evaluation
                </h3>
                <select
                  value={satType}
                  onChange={e => setSatType(e.target.value as any)}
                  className="px-2 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                >
                  <option value="Monthly (E01)">Monthly (E01)</option>
                  <option value="Final (F02)">Final (F02)</option>
                </select>
              </div>
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1">Goal Alignment (1–5)</label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={satAlign}
                    onChange={e => setSatAlign(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1">Communication (1–5)</label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={satComm}
                    onChange={e => setSatComm(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1">Progress Pace (1–5)</label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={satProg}
                    onChange={e => setSatProg(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono tabular-nums"
                  />
                </div>
              </div>
              <input
                type="text"
                value={satNote}
                onChange={e => setSatNote(e.target.value)}
                placeholder="Optional anonymous improvement suggestion (avoid identifiable details)..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
              <div className="flex items-center justify-between">
                <span className="text-xs text-emerald-600 dark:text-emerald-400">
                  {satSubmitted ? 'Anonymous rating aggregated.' : ''}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await onSubmitSatisfaction({
                      surveyType: satType,
                      alignmentScore: satAlign,
                      communicationScore: satComm,
                      progressScore: satProg,
                      feedbackNote: satNote
                    });
                    setSatNote('');
                    setSatSubmitted(true);
                    setTimeout(() => setSatSubmitted(false), 2500);
                  }}
                  className="px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                >
                  Submit Anonymously
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
