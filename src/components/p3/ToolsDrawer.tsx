import React, { useState, FormEvent } from 'react';
import {
  X,
  Upload,
  FileCode2,
  Bot,
  Briefcase,
  Webhook,
  Users,
  Plus,
  CheckCircle2,
  Loader2
} from 'lucide-react';
import { TeamMember, P3Role, P3OrganizationType, Column, Card } from '../../types.ts';

interface ToolsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  members: TeamMember[];
  columns: Column[];
  cards: Card[];
  onAddMember: (payload: {
    name: string;
    role: string;
    p3Role: P3Role;
    organizationType: P3OrganizationType;
  }) => Promise<void>;
  onUpdateMemberRole: (memberId: string, p3Role: P3Role, organizationType: P3OrganizationType) => Promise<void>;
  onOpenBulkImport: () => void;
  onOpenSpecDev: () => void;
  onOpenPmoAi: () => void;
  onOpenProgramPortfolio: () => void;
  onTriggerWebhook: (payload: {
    cardId: string;
    eventType: string;
    branch: string;
    commitMessage: string;
  }) => Promise<string>;
}

export const ToolsDrawer: React.FC<ToolsDrawerProps> = ({
  isOpen,
  onClose,
  members,
  cards,
  onAddMember,
  onUpdateMemberRole,
  onOpenBulkImport,
  onOpenSpecDev,
  onOpenPmoAi,
  onOpenProgramPortfolio,
  onTriggerWebhook
}) => {
  const [newName, setNewName] = useState('');
  const [newJobTitle, setNewJobTitle] = useState('');
  const [newP3Role, setNewP3Role] = useState<P3Role>('Team Member');
  const [newOrgType, setNewOrgType] = useState<P3OrganizationType>('Internal');

  // Webhook simulator state
  const [showWebhook, setShowWebhook] = useState(false);
  const [whCardId, setWhCardId] = useState(cards[0]?.id || '');
  const [whEvent, setWhEvent] = useState('pull_request.closed');
  const [whBranch, setWhBranch] = useState('feature/p3-deliverable');
  const [whMessage, setWhMessage] = useState('feat: complete deliverable verification');
  const [whBusy, setWhBusy] = useState(false);
  const [whStatus, setWhStatus] = useState('');

  if (!isOpen) return null;

  const handleAddMember = async (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await onAddMember({
      name: newName.trim(),
      role: newJobTitle.trim() || newP3Role,
      p3Role: newP3Role,
      organizationType: newOrgType
    });
    setNewName('');
    setNewJobTitle('');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full flex flex-col shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 font-display">
              Workspace Tools & P3 Roles
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Secondary utilities, RTM JSON import, and P3.express role mapping.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Close tools drawer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          {/* Section 1: Power Modules */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Engineering & PMO Modules
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => { onClose(); onOpenBulkImport(); }}
                className="w-full px-4 py-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/60 text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Upload size={16} className="text-indigo-600 dark:text-indigo-400" />
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100">Bulk Task / RTM JSON Import</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Instant native parser for requirements matrices</div>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => { onClose(); onOpenSpecDev(); }}
                className="w-full px-4 py-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/60 text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <FileCode2 size={16} className="text-indigo-600 dark:text-indigo-400" />
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100">SpecDev Center</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Technical specs, versioning & Gherkin scenarios</div>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => { onClose(); onOpenPmoAi(); }}
                className="w-full px-4 py-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/60 text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Bot size={16} className="text-indigo-600 dark:text-indigo-400" />
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100">PMO AI Studio</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Meeting minutes parser, SOR & document compiler</div>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => { onClose(); onOpenProgramPortfolio(); }}
                className="w-full px-4 py-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/60 text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Briefcase size={16} className="text-indigo-600 dark:text-indigo-400" />
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100">Program Portfolio Overview</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Cross-project RACI & workload analytics</div>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setShowWebhook(!showWebhook)}
                className="w-full px-4 py-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/60 text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Webhook size={16} className="text-indigo-600 dark:text-indigo-400" />
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100">CI/CD Webhook Simulator</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Simulate PR merge transitions on cards</div>
                  </div>
                </div>
              </button>
            </div>

            {showWebhook && (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
                <select
                  value={whCardId}
                  onChange={e => setWhCardId(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="">Select target card...</option>
                  {cards.slice(0, 30).map(c => (
                    <option key={c.id} value={c.id}>{c.taskId ? `[${c.taskId}] ` : ''}{c.title}</option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={whEvent}
                    onChange={e => setWhEvent(e.target.value)}
                    className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="pull_request.closed">PR Merged</option>
                    <option value="ci_build.success">CI Build Passed</option>
                    <option value="push">Git Push</option>
                  </select>
                  <input
                    type="text"
                    value={whBranch}
                    onChange={e => setWhBranch(e.target.value)}
                    className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
                <input
                  type="text"
                  value={whMessage}
                  onChange={e => setWhMessage(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                {whStatus && (
                  <div className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 size={13} />
                    <span>{whStatus}</span>
                  </div>
                )}
                <button
                  type="button"
                  disabled={whBusy || !whCardId}
                  onClick={async () => {
                    setWhBusy(true);
                    const msg = await onTriggerWebhook({
                      cardId: whCardId,
                      eventType: whEvent,
                      branch: whBranch,
                      commitMessage: whMessage
                    });
                    setWhStatus(msg);
                    setWhBusy(false);
                  }}
                  className="w-full px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  {whBusy && <Loader2 size={12} className="animate-spin" />}
                  <span>Trigger Webhook</span>
                </button>
              </div>
            )}
          </div>

          {/* Section 2: P3.express Team Roles & Perspectives (A01-A03) */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Users size={15} className="text-slate-500 dark:text-slate-400" />
              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                P3.express Organization & Roles (A01–A03)
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Assign Sponsor, Project Manager, Team Leader, or Supplier PM roles and organization perspective.
            </p>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
              {members.map(m => (
                <div key={m.id} className="p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{m.name}</div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">{m.role}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={m.p3Role || 'Team Member'}
                      onChange={e =>
                        onUpdateMemberRole(
                          m.id,
                          e.target.value as P3Role,
                          m.organizationType || 'Internal'
                        )
                      }
                      className="px-2 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    >
                      <option value="Sponsor">Sponsor</option>
                      <option value="Project Manager">Project Manager</option>
                      <option value="Team Leader">Team Leader</option>
                      <option value="Supplier PM">Supplier PM</option>
                      <option value="Team Member">Team Member</option>
                    </select>
                    <select
                      value={m.organizationType || 'Internal'}
                      onChange={e =>
                        onUpdateMemberRole(
                          m.id,
                          m.p3Role || 'Team Member',
                          e.target.value as P3OrganizationType
                        )
                      }
                      className="px-2 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    >
                      <option value="Internal">Internal</option>
                      <option value="Customer">Customer</option>
                      <option value="Supplier">Supplier</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddMember} className="pt-2 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  placeholder="Member name"
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  required
                />
                <input
                  type="text"
                  value={newJobTitle}
                  onChange={e => setNewJobTitle(e.target.value)}
                  placeholder="Specialty / Title"
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newP3Role}
                  onChange={e => setNewP3Role(e.target.value as P3Role)}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="Sponsor">Sponsor</option>
                  <option value="Project Manager">Project Manager</option>
                  <option value="Team Leader">Team Leader</option>
                  <option value="Supplier PM">Supplier PM</option>
                  <option value="Team Member">Team Member</option>
                </select>
                <select
                  value={newOrgType}
                  onChange={e => setNewOrgType(e.target.value as P3OrganizationType)}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="Internal">Internal</option>
                  <option value="Customer">Customer</option>
                  <option value="Supplier">Supplier</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
              >
                <Plus size={13} />
                <span>Add Team Member</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
