import React, { useState, useMemo } from 'react';
import {
  Check,
  ChevronRight,
  AlertTriangle,
  Sparkles,
  ArrowUpRight,
  RotateCw,
  ShieldCheck,
  MessageSquare,
  ExternalLink,
  Loader2,
  XCircle
} from 'lucide-react';
import {
  P3Workspace,
  P3ActivityGroup,
  P3Perspective,
  P3ActivityStatus,
  TeamMember
} from '../../types.ts';
import {
  P3_ACTIVITIES,
  P3_GROUPS,
  P3ActivityDef,
  P3LinkedTarget,
  P3AiActionType
} from '../../data/p3Methodology.ts';

interface P3CycleMapViewProps {
  workspace: P3Workspace;
  projectName: string;
  perspective: P3Perspective;
  members: TeamMember[];
  onUpdateActivity: (
    code: string,
    updates: {
      status?: P3ActivityStatus;
      notes?: string;
      checklistDone?: number[];
      gateDecision?: 'pending' | 'go' | 'no_go';
      gateReason?: string;
    }
  ) => Promise<void>;
  onAdvanceCycle: (cycleType: 'weekly' | 'monthly') => Promise<void>;
  onNavigateTarget: (target: P3LinkedTarget) => void;
  onRunAiAssist: (actionType: NonNullable<P3AiActionType>, activityCode: string, notes?: string) => Promise<void>;
  aiLoadingCode: string | null;
  aiError: string | null;
}

export const P3CycleMapView: React.FC<P3CycleMapViewProps> = ({
  workspace,
  projectName,
  perspective,
  members,
  onUpdateActivity,
  onAdvanceCycle,
  onNavigateTarget,
  onRunAiAssist,
  aiLoadingCode,
  aiError
}) => {
  const [selectedCode, setSelectedCode] = useState<string>('C01');
  const [groupFilter, setGroupFilter] = useState<P3ActivityGroup | 'ALL'>('ALL');
  const [noteDraft, setNoteDraft] = useState<string>('');
  const [gateReasonDraft, setGateReasonDraft] = useState<string>('');
  const [aiNotesInput, setAiNotesInput] = useState<string>('');

  const selectedDef = useMemo(
    () => P3_ACTIVITIES.find(a => a.code === selectedCode) || P3_ACTIVITIES[0],
    [selectedCode]
  );

  const selectedState = workspace.activities[selectedDef.code] || {
    code: selectedDef.code,
    status: 'pending',
    checklistDone: []
  };

  const handleSelectNode = (def: P3ActivityDef) => {
    setSelectedCode(def.code);
    const st = workspace.activities[def.code];
    setNoteDraft(st?.notes || '');
    setGateReasonDraft(st?.gateReason || '');
    setAiNotesInput('');
  };

  const filteredActivities = useMemo(() => {
    return P3_ACTIVITIES.filter(act => {
      if (groupFilter !== 'ALL' && act.group !== groupFilter) return false;
      if (perspective === 'Sponsor') return act.perspectiveTags.includes('Sponsor');
      if (perspective === 'PM') return act.perspectiveTags.includes('PM');
      if (perspective === 'Team Lead') return act.perspectiveTags.includes('Team Lead');
      return true;
    });
  }, [groupFilter, perspective]);

  const progressStats = useMemo(() => {
    const total = P3_ACTIVITIES.length;
    const completed = P3_ACTIVITIES.filter(
      a => workspace.activities[a.code]?.status === 'completed'
    ).length;
    const inProgress = P3_ACTIVITIES.filter(
      a => workspace.activities[a.code]?.status === 'in_progress'
    ).length;
    return { total, completed, inProgress };
  }, [workspace.activities]);

  const sponsorMember = members.find(m => m.p3Role === 'Sponsor');
  const pmMember = members.find(m => m.p3Role === 'Project Manager');

  const toggleChecklistItem = async (idx: number) => {
    const current = selectedState.checklistDone || [];
    const next = current.includes(idx)
      ? current.filter(i => i !== idx)
      : [...current, idx];
    const allChecked = next.length === selectedDef.keyActions.length;
    await onUpdateActivity(selectedDef.code, {
      checklistDone: next,
      status: allChecked ? 'completed' : next.length > 0 ? 'in_progress' : selectedState.status
    });
  };

  const isHighlighted = (act: P3ActivityDef) => {
    if (groupFilter !== 'ALL' && act.group !== groupFilter) return false;
    if (perspective === 'Sponsor' && !act.perspectiveTags.includes('Sponsor')) return false;
    if (perspective === 'PM' && !act.perspectiveTags.includes('PM')) return false;
    if (perspective === 'Team Lead' && !act.perspectiveTags.includes('Team Lead')) return false;
    return true;
  };

  return (
    <div className="space-y-6">
      {/* Top Cycle Summary Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 font-display text-balance">
            P3.express Lifecycle Map
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-700 dark:text-slate-200">{workspace.currentCycleLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums font-mono">{progressStats.completed}/{progressStats.total} activities completed</span>
            <span aria-hidden="true">·</span>
            <span>Sponsor: {sponsorMember?.name || 'Unassigned'}</span>
            <span aria-hidden="true">·</span>
            <span>PM: {pmMember?.name || 'Unassigned'}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onAdvanceCycle('weekly')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCw size={14} />
            <span>Start Next Week (C01–C04)</span>
          </button>
          <button
            type="button"
            onClick={() => onAdvanceCycle('monthly')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCw size={14} />
            <span>Start Next Month (B01–E03)</span>
          </button>
        </div>
      </div>

      {/* Group Filter Segmented Bar */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setGroupFilter('ALL')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            groupFilter === 'ALL'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          All Groups (33)
        </button>
        {P3_GROUPS.map(g => (
          <button
            key={g.id}
            type="button"
            onClick={() => setGroupFilter(g.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              groupFilter === g.id
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <span className="font-mono mr-1">{g.id}</span>
            {g.name}
          </button>
        ))}
      </div>

      {/* Main Split: Interactive Loop SVG + Inline Activity Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive P3.express Loop Diagram + Activity Grid */}
        <div className="xl:col-span-7 space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-display">
                  Interactive P3.express Process Loop
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Click any node A01–G03 to inspect purpose, pitfalls, checklists, and linked registers.
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                <span>Done: {progressStats.completed}</span>
                <span aria-hidden="true">·</span>
                <span>Active: {progressStats.inProgress}</span>
              </div>
            </div>

            {/* SVG P3.express Process Loop */}
            <div className="w-full overflow-x-auto">
              <svg
                viewBox="0 0 940 340"
                className="w-full h-auto min-w-[640px] select-none"
                role="img"
                aria-label="P3.express 33-activity project management lifecycle diagram"
              >
                {/* Path 1: Initiation Tail (A01 -> A10 -> B01) */}
                <path
                  d="M 52 298 Q 220 285 368 168 Q 382 145 382 132"
                  fill="none"
                  stroke="currentColor"
                  className="text-slate-300 dark:text-slate-700"
                  strokeWidth="2.5"
                />

                {/* Path 2: Monthly & Weekly Outer Loop (B01 -> B05 -> C01..C04 -> E01..E03 -> B01) */}
                <path
                  d="M 382 132 C 392 42, 490 22, 575 34 C 668 48, 705 130, 665 212 C 625 288, 520 302, 442 260 C 385 228, 372 175, 382 132 Z"
                  fill="none"
                  stroke="currentColor"
                  className="text-slate-300 dark:text-slate-700"
                  strokeWidth="2.5"
                />

                {/* Path 3: Daily Management Inner Circle (D01 <-> D02) */}
                <circle
                  cx="558"
                  cy="132"
                  r="56"
                  fill="none"
                  stroke="currentColor"
                  className="text-slate-300 dark:text-slate-700"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                />

                {/* Path 4: Project Closure Tail (from Monthly loop exit to F06 -> G loop) */}
                <path
                  d="M 678 168 Q 715 220 760 270 Q 805 302 848 286"
                  fill="none"
                  stroke="currentColor"
                  className="text-slate-300 dark:text-slate-700"
                  strokeWidth="2.5"
                />

                {/* Path 5: Post-Project Management Loop (G01 -> G02 -> G03) */}
                <circle
                  cx="876"
                  cy="262"
                  r="34"
                  fill="none"
                  stroke="currentColor"
                  className="text-slate-300 dark:text-slate-700"
                  strokeWidth="2.2"
                />

                {/* Group Labels */}
                <text x="155" y="325" className="fill-slate-500 dark:fill-slate-400 text-[11px] font-medium" textAnchor="middle">
                  Project Initiation
                </text>
                <text x="342" y="68" className="fill-slate-500 dark:fill-slate-400 text-[11px] font-medium" textAnchor="middle">
                  Monthly Initiation
                </text>
                <text x="642" y="42" className="fill-slate-500 dark:fill-slate-400 text-[11px] font-medium" textAnchor="middle">
                  Weekly Management
                </text>
                <text x="558" y="144" className="fill-slate-500 dark:fill-slate-400 text-[11px] font-medium" textAnchor="middle">
                  Daily Mgmt
                </text>
                <text x="605" y="314" className="fill-slate-500 dark:fill-slate-400 text-[11px] font-medium" textAnchor="middle">
                  Monthly Closure
                </text>
                <text x="772" y="218" className="fill-slate-500 dark:fill-slate-400 text-[11px] font-medium" textAnchor="middle">
                  Project Closure
                </text>
                <text x="876" y="214" className="fill-slate-500 dark:fill-slate-400 text-[11px] font-medium" textAnchor="middle">
                  Post-Project
                </text>

                {/* 33 Activity Nodes */}
                {P3_ACTIVITIES.map(act => {
                  const state = workspace.activities[act.code];
                  const status = state?.status || 'pending';
                  const isSelected = act.code === selectedCode;
                  const visible = isHighlighted(act);

                  let fillClass = 'fill-white dark:fill-slate-900 stroke-slate-400 dark:stroke-slate-600';
                  let textClass = 'fill-slate-800 dark:fill-slate-200';

                  if (status === 'completed') {
                    fillClass = 'fill-emerald-600 stroke-emerald-700';
                    textClass = 'fill-white';
                  } else if (status === 'in_progress') {
                    fillClass = 'fill-indigo-600 stroke-indigo-700';
                    textClass = 'fill-white';
                  } else if (act.isGate && state?.gateDecision === 'no_go') {
                    fillClass = 'fill-rose-600 stroke-rose-700';
                    textClass = 'fill-white';
                  }

                  return (
                    <g
                      key={act.code}
                      onClick={() => handleSelectNode(act)}
                      className={`cursor-pointer transition-opacity ${visible ? 'opacity-100' : 'opacity-25'}`}
                    >
                      {isSelected && (
                        <circle
                          cx={act.svgX}
                          cy={act.svgY}
                          r={19}
                          fill="none"
                          stroke="#4f46e5"
                          strokeWidth="2.5"
                        />
                      )}
                      <circle
                        cx={act.svgX}
                        cy={act.svgY}
                        r={14.5}
                        className={fillClass}
                        strokeWidth={isSelected ? '2' : '1.5'}
                      />
                      <text
                        x={act.svgX}
                        y={act.svgY + 3.5}
                        textAnchor="middle"
                        className={`text-[9.5px] font-mono font-semibold pointer-events-none ${textClass}`}
                      >
                        {act.code}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Legend */}
            <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-5 text-xs text-slate-500 dark:text-slate-400">
              <span>Pending (outlined)</span>
              <span aria-hidden="true">·</span>
              <span className="text-indigo-600 dark:text-indigo-400 font-medium">In Progress (indigo)</span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-medium">Completed (green)</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">A08, B03 = Sponsor Go/No-Go Gates</span>
            </div>
          </div>

          {/* Compact Activity List for Filtered Group / Role */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 font-display">
                Activities ({filteredActivities.length})
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Perspective: {perspective}
              </span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[340px] overflow-y-auto">
              {filteredActivities.map(act => {
                const st = workspace.activities[act.code]?.status || 'pending';
                const active = act.code === selectedCode;
                return (
                  <button
                    key={act.code}
                    type="button"
                    onClick={() => handleSelectNode(act)}
                    className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-indigo-50/70 dark:bg-indigo-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 shrink-0 w-9 tabular-nums">
                        {act.code}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {act.title}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {act.groupName} · Lead: {act.leadRole}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 text-xs">
                      <span
                        className={
                          st === 'completed'
                            ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                            : st === 'in_progress'
                            ? 'text-indigo-600 dark:text-indigo-400 font-medium'
                            : 'text-slate-400 dark:text-slate-500'
                        }
                      >
                        {st === 'completed' ? 'Completed' : st === 'in_progress' ? 'In Progress' : 'Pending'}
                      </span>
                      <ChevronRight size={14} className="text-slate-400" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Inline Activity Inspector */}
        <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          {/* Inspector Header */}
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <div className="text-xs font-mono text-indigo-600 dark:text-indigo-400 font-semibold">
                {selectedDef.code} · {selectedDef.groupName}
              </div>
              <h2 className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100 font-display text-balance">
                {selectedDef.title}
              </h2>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Lead Role: <span className="font-medium text-slate-700 dark:text-slate-200">{selectedDef.leadRole}</span>
                {' · '}
                Project: {projectName}
              </div>
            </div>

            <select
              aria-label="Activity Status"
              value={selectedState.status}
              onChange={e => onUpdateActivity(selectedDef.code, { status: e.target.value as P3ActivityStatus })}
              className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 cursor-pointer shrink-0"
            >
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="skipped">Skipped</option>
            </select>
          </div>

          {/* Purpose */}
          <div>
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Purpose
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {selectedDef.purpose}
            </p>
          </div>

          {/* Sponsor Go / No-Go Gate (A08 & B03) */}
          {selectedDef.isGate && (
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  <ShieldCheck size={15} className="text-indigo-600 dark:text-indigo-400" />
                  <span>Sponsor Go / No-Go Gate ({selectedDef.code})</span>
                </div>
                <span className="text-xs font-mono text-slate-600 dark:text-slate-300">
                  Current: {(selectedState.gateDecision || 'pending').toUpperCase()}
                </span>
              </div>
              <input
                type="text"
                value={gateReasonDraft}
                onChange={e => setGateReasonDraft(e.target.value)}
                placeholder="Justification or portfolio decision rationale..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateActivity(selectedDef.code, {
                      gateDecision: 'go',
                      gateReason: gateReasonDraft,
                      status: 'completed'
                    })
                  }
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
                >
                  <Check size={14} />
                  <span>Approve Go</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateActivity(selectedDef.code, {
                      gateDecision: 'no_go',
                      gateReason: gateReasonDraft,
                      status: 'completed'
                    })
                  }
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-rose-600 text-white hover:bg-rose-700 transition-colors cursor-pointer"
                >
                  <XCircle size={14} />
                  <span>Record No-Go (Close)</span>
                </button>
              </div>
            </div>
          )}

          {/* Action Checklist */}
          <div>
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Execution Checklist
            </h3>
            <div className="space-y-2">
              {selectedDef.keyActions.map((action, idx) => {
                const checked = (selectedState.checklistDone || []).includes(idx);
                return (
                  <label
                    key={idx}
                    className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleChecklistItem(idx)}
                      className="mt-1 rounded border-slate-300 dark:border-slate-600 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    <span className={checked ? 'line-through text-slate-400 dark:text-slate-500' : ''}>
                      {action}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Common Pitfalls */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 mb-2">
              <AlertTriangle size={14} />
              <span>Common Pitfalls to Avoid</span>
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 list-disc pl-4">
              {selectedDef.commonPitfalls.map((pitfall, i) => (
                <li key={i} className="leading-relaxed">{pitfall}</li>
              ))}
            </ul>
          </div>

          {/* Activity Notes */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="p3-activity-note" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                PM / Facilitator Notes
              </label>
              <button
                type="button"
                onClick={() => onUpdateActivity(selectedDef.code, { notes: noteDraft })}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                Save Note
              </button>
            </div>
            <textarea
              id="p3-activity-note"
              rows={2}
              value={noteDraft}
              onChange={e => setNoteDraft(e.target.value)}
              placeholder="Record brief workshop notes or decisions..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            />
          </div>

          {/* Linked Register + Embedded Contextual AI */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            {selectedDef.aiActionType && (
              <div className="space-y-2">
                <input
                  type="text"
                  value={aiNotesInput}
                  onChange={e => setAiNotesInput(e.target.value)}
                  placeholder="Optional context for AI assistant..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
                {aiError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">{aiError}</p>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {selectedDef.linkedTarget && (
                <button
                  type="button"
                  onClick={() => onNavigateTarget(selectedDef.linkedTarget)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ExternalLink size={13} />
                  <span>{selectedDef.linkedLabel || 'Open Linked View'}</span>
                </button>
              )}

              {selectedDef.aiActionType && (
                <button
                  type="button"
                  disabled={aiLoadingCode === selectedDef.code}
                  onClick={() => onRunAiAssist(selectedDef.aiActionType!, selectedDef.code, aiNotesInput)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {aiLoadingCode === selectedDef.code ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <Sparkles size={13} />
                  )}
                  <span>{selectedDef.aiButtonLabel || 'AI Assist'}</span>
                </button>
              )}

              {selectedDef.isCommunication && (
                <button
                  type="button"
                  onClick={() => onNavigateTarget('comms')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <MessageSquare size={13} />
                  <span>Compose Update</span>
                  <ArrowUpRight size={13} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
