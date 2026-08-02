import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  HelpCircle,
  X,
  BookOpen,
  FileCode2,
  Users,
  Webhook,
  Sparkles,
  Kanban,
  Search,
  CheckCircle2,
  ChevronRight,
  ShieldCheck,
  AlertTriangle,
  Zap,
  ArrowRight,
  Code,
  Layers,
  ListTodo,
  BarChart3,
  Download,
  Command,
  SlidersHorizontal,
  FolderGit2,
  Clock,
  Terminal,
  Activity,
  Table as TableIcon,
  LayoutGrid,
  TrendingUp,
  Cpu,
  Building2
} from 'lucide-react';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSpecDev?: () => void;
  onOpenHub?: () => void;
  onOpenReport?: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({
  isOpen,
  onClose,
  onOpenSpecDev,
  onOpenHub,
  onOpenReport
}) => {
  const [activeCategory, setActiveCategory] = useState<
    'quickstart' | 'kanban' | 'cards' | 'specdev' | 'raci' | 'hub' | 'analytics' | 'copilot' | 'importexport' | 'shortcuts' | 'architecture'
  >('quickstart');
  const [searchQuery, setSearchQuery] = useState('');

  const categories = [
    { id: 'quickstart', label: '1. Quick Start Guide', icon: BookOpen, badge: 'Overview' },
    { id: 'kanban', label: '2. Kanban & Views', icon: Kanban, badge: 'Board' },
    { id: 'cards', label: '3. Task Cards & Detail Modal', icon: ListTodo, badge: 'Cards' },
    { id: 'specdev', label: '4. SpecDev Center', icon: FileCode2, badge: 'Specs' },
    { id: 'raci', label: '5. RACI Matrix & Team', icon: Users, badge: 'Roles' },
    { id: 'hub', label: '6. Webhook Automation Hub', icon: Webhook, badge: 'CI/CD' },
    { id: 'analytics', label: '7. Analytics & AI Reports', icon: BarChart3, badge: 'Metrics' },
    { id: 'copilot', label: '8. Copilot & Resilient AI', icon: Sparkles, badge: 'AI Engine' },
    { id: 'importexport', label: '9. Data Import & Export', icon: Download, badge: 'Data' },
    { id: 'shortcuts', label: '10. UI & Navigation Tips', icon: Command, badge: 'Tips' },
    { id: 'architecture', label: '11. App Architecture & Scale', icon: Cpu, badge: 'Code Stats' },
  ];

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return null;
    const q = searchQuery.toLowerCase();

    const items = [
      { cat: 'quickstart', title: 'System Architecture', text: 'SmartPM combines Agile Kanban, SpecDev specification-driven development, and RACI matrices.' },
      { cat: 'quickstart', title: 'Projects and Multi-Board Setup', text: 'Manage multiple projects and switch between dedicated sprint boards.' },
      { cat: 'kanban', title: 'Kanban View vs Table View vs Timeline View', text: 'Switch between visual card drag-and-drop, spreadsheet table view, and Gantt timeline.' },
      { cat: 'kanban', title: 'Work In Progress (WIP) Limits', text: 'Set WIP limits on columns to prevent team bottlenecking and work fragmentation.' },
      { cat: 'cards', title: 'Story Points & Difficulty', text: 'Estimate task complexity using Story Points (1, 2, 3, 5, 8) and Easy/Medium/Hard tags.' },
      { cat: 'cards', title: 'Subtasks & Checklist Progress', text: 'Add interactive subtask checklists to cards with completion percentage bars.' },
      { cat: 'cards', title: 'Due Dates & Overdue Badges', text: 'Track target delivery dates with visual highlight indicators for past-due tasks.' },
      { cat: 'specdev', title: 'Specification-Driven Development (SpecDev)', text: 'Bridge technical specifications, Gherkin acceptance scenarios, and active Kanban sprint cards.' },
      { cat: 'specdev', title: 'Gherkin Acceptance Scenarios', text: 'Write Given-When-Then test cases directly linked to architecture specifications.' },
      { cat: 'raci', title: 'RACI Accountability Matrix', text: 'Assign Responsible (R), Accountable (A), Consulted (C), and Informed (I) roles per task.' },
      { cat: 'raci', title: 'Team Member Management', text: 'Manage team rosters, assign role titles (Tech Lead, QA, Frontend, PM), and color avatars.' },
      { cat: 'hub', title: 'GitHub & CI/CD Webhook Simulator', text: 'Simulate GitHub PR merges, commit pushes, and CI/CD build failures with auto card movement.' },
      { cat: 'hub', title: 'Custom Webhook Endpoints', text: 'Integrate external services using `/api/v1/webhooks/github` POST payloads.' },
      { cat: 'analytics', title: 'AI Board Progress & Velocity Report', text: 'Generate instant sprint summaries, WIP bottleneck alerts, and delivery velocity metrics.' },
      { cat: 'analytics', title: 'Cumulative Flow & Burndown Metrics', text: 'Visualize card flow across columns over time in the right-hand metrics drawer.' },
      { cat: 'copilot', title: 'SmartPM Copilot AI Assistant', text: 'Interactive chat assistant for sprint advice, RACI breakdown, and task optimization.' },
      { cat: 'copilot', title: 'Zero-Downtime Smart Fallback Engine', text: 'Deterministic fallback mode when external Gemini AI API is unavailable or quota is exceeded.' },
      { cat: 'importexport', title: 'Import Backlog Tasks', text: 'Import bulk tasks from CSV or JSON files directly into your board backlog.' },
      { cat: 'importexport', title: 'Export Board Data & Reports', text: 'Export full board state, cards, and AI reports to JSON or printable CSV formats.' },
      { cat: 'shortcuts', title: 'Keyboard & Navigation', text: 'Dark mode toggle, quick task creation, notifications bell, and tools dropdown menu.' },
      { cat: 'architecture', title: 'Application Code Scale (~12k Lines)', text: 'SmartPM is a medium-sized enterprise web application with over 12,000 lines of custom TypeScript code.' },
      { cat: 'architecture', title: 'Full-Stack Architecture (TS vs TSX)', text: 'Combines React 18 frontend UI components (.tsx) with Express.js Node server APIs (.ts) and local JSON storage.' }
    ];

    return items.filter(i => i.title.toLowerCase().includes(q) || i.text.toLowerCase().includes(q));
  }, [searchQuery]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2 }}
          className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200/80 dark:border-slate-800 w-full max-w-6xl h-[90vh] flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-indigo-600/30 border border-indigo-500/40 rounded-xl text-indigo-300">
                <BookOpen size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-extrabold text-white font-display">SmartPM Help & Documentation Center</h3>
                  <span className="text-[10px] font-mono font-bold bg-indigo-900/80 text-indigo-200 border border-indigo-700/60 px-2 py-0.5 rounded-full">
                    v2.5 SpecDev & Enterprise Edition
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">Comprehensive, exhaustive guide to all features and modules in SmartPM</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Search bar */}
              <div className="relative hidden sm:block">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search documentation..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 pr-3 py-1.5 bg-slate-800 text-slate-200 text-xs rounded-xl border border-slate-700 focus:outline-none focus:border-indigo-500 w-56 transition-all"
                />
              </div>

              <button
                onClick={onClose}
                className="text-slate-400 hover:text-white p-2 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                title="Close documentation"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Main Layout: Sidebar Navigation + Content Area */}
          <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-slate-50/50 dark:bg-slate-900/50">
            {/* Sidebar Navigation */}
            <div className="w-full md:w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-3 shrink-0 flex flex-row md:flex-col gap-1 overflow-x-auto md:overflow-y-auto">
              {categories.map((cat) => {
                const Icon = cat.icon;
                const isActive = activeCategory === cat.id && !searchQuery.trim();
                return (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setActiveCategory(cat.id as any);
                      setSearchQuery('');
                    }}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all shrink-0 md:shrink cursor-pointer text-left ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon size={16} className={isActive ? 'text-white' : 'text-slate-400'} />
                    <span className="flex-1 whitespace-nowrap">{cat.label}</span>
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded-md font-mono hidden md:inline-block ${
                        isActive
                          ? 'bg-indigo-700/60 text-indigo-100'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                      }`}
                    >
                      {cat.badge}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Content Area */}
            <div className="flex-1 p-6 overflow-y-auto space-y-6 text-slate-800 dark:text-slate-200">
              {/* Search Results Mode */}
              {searchResults ? (
                <div className="space-y-4 max-w-4xl">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Search size={16} className="text-indigo-600" />
                      Search Results for "{searchQuery}" ({searchResults.length} items found)
                    </h4>
                    <button
                      onClick={() => setSearchQuery('')}
                      className="text-xs text-indigo-600 hover:underline cursor-pointer"
                    >
                      Clear search
                    </button>
                  </div>

                  {searchResults.length === 0 ? (
                    <div className="p-8 text-center bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                      <HelpCircle size={32} className="mx-auto text-slate-400 mb-2" />
                      <p className="text-xs text-slate-500">No documentation entries match your search topic.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {searchResults.map((res, idx) => (
                        <div
                          key={idx}
                          onClick={() => {
                            setActiveCategory(res.cat as any);
                            setSearchQuery('');
                          }}
                          className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:border-indigo-500 transition-all cursor-pointer shadow-2xs"
                        >
                          <div className="flex items-center justify-between">
                            <h5 className="text-xs font-bold text-indigo-600 dark:text-indigo-400">{res.title}</h5>
                            <span className="text-[10px] uppercase font-mono bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-md">
                              {res.cat}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{res.text}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {/* Category 1: Quick Start */}
                  {activeCategory === 'quickstart' && (
                    <div className="space-y-6 max-w-4xl">
                      <div>
                        <h4 className="text-lg font-black text-slate-900 dark:text-white font-display flex items-center gap-2">
                          <Zap className="text-indigo-600" size={20} /> Welcome to SmartPM
                        </h4>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                          SmartPM is an enterprise-grade Agile project management platform designed for modern software development teams. It fuses traditional Kanban boards with <strong>Specification-Driven Development (SpecDev)</strong>, <strong>RACI accountability matrices</strong>, <strong>real-time webhook automation</strong>, and <strong>resilient AI co-pilots</strong>.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xs space-y-2">
                          <div className="p-2 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 rounded-lg w-fit">
                            <Layers size={18} />
                          </div>
                          <h5 className="text-xs font-bold text-slate-900 dark:text-white">Projects & Board Hierarchy</h5>
                          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                            Organize workspace deliverables into multiple distinct projects (e.g., E-Commerce Platform, Mobile App v2). Each project supports multiple active Kanban sprint boards.
                          </p>
                        </div>

                        <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xs space-y-2">
                          <div className="p-2 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 rounded-lg w-fit">
                            <FileCode2 size={18} />
                          </div>
                          <h5 className="text-xs font-bold text-slate-900 dark:text-white">SpecDev Center</h5>
                          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                            Create structured technical specifications with Given-When-Then Gherkin scenarios, then auto-convert specs into sprint tasks.
                          </p>
                        </div>

                        <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xs space-y-2">
                          <div className="p-2 bg-amber-50 dark:bg-amber-950/50 text-amber-600 rounded-lg w-fit">
                            <Users size={18} />
                          </div>
                          <h5 className="text-xs font-bold text-slate-900 dark:text-white">RACI Responsibility Matrix</h5>
                          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                            Eliminate task confusion by explicitly assigning Responsible, Accountable, Consulted, and Informed team members for every item.
                          </p>
                        </div>

                        <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xs space-y-2">
                          <div className="p-2 bg-violet-50 dark:bg-violet-950/50 text-violet-600 rounded-lg w-fit">
                            <Webhook size={18} />
                          </div>
                          <h5 className="text-xs font-bold text-slate-900 dark:text-white">CI/CD & Git Webhook Hub</h5>
                          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                            Simulate or integrate real GitHub PR merges, commits, and build pipeline status triggers that move cards automatically.
                          </p>
                        </div>
                      </div>

                      {/* Architecture Workflow Steps */}
                      <div className="p-5 bg-slate-900 text-white rounded-2xl space-y-3">
                        <h5 className="text-xs font-bold text-indigo-300 font-mono uppercase tracking-wider">Recommended SmartPM Workflow:</h5>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700/60">
                            <span className="text-[10px] font-mono font-bold bg-indigo-600 px-2 py-0.5 rounded text-white mb-1 inline-block">Step 1</span>
                            <h6 className="text-xs font-bold text-white">Draft Specs in SpecDev</h6>
                            <p className="text-[11px] text-slate-300 mt-1">Define architecture, schemas, and Gherkin scenarios before starting code.</p>
                          </div>
                          <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700/60">
                            <span className="text-[10px] font-mono font-bold bg-emerald-600 px-2 py-0.5 rounded text-white mb-1 inline-block">Step 2</span>
                            <h6 className="text-xs font-bold text-white">Generate Sprint Cards</h6>
                            <p className="text-[11px] text-slate-300 mt-1">Convert specs to sprint tasks and assign RACI team responsibilities.</p>
                          </div>
                          <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700/60">
                            <span className="text-[10px] font-mono font-bold bg-violet-600 px-2 py-0.5 rounded text-white mb-1 inline-block">Step 3</span>
                            <h6 className="text-xs font-bold text-white">Execute & Automate</h6>
                            <p className="text-[11px] text-slate-300 mt-1">Track sprint velocity and trigger Git Webhooks to auto-close tasks.</p>
                          </div>
                        </div>
                      </div>

                      <div className="p-4 bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 rounded-xl flex items-center justify-between gap-4">
                        <div>
                          <h5 className="text-xs font-bold text-indigo-900 dark:text-indigo-200">Interactive Shortcuts</h5>
                          <p className="text-xs text-indigo-700 dark:text-indigo-300 mt-0.5">Jump directly to major modules to start managing your projects.</p>
                        </div>
                        <div className="flex gap-2">
                          {onOpenSpecDev && (
                            <button
                              onClick={() => { onClose(); onOpenSpecDev(); }}
                              className="px-3 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-lg hover:bg-indigo-700 cursor-pointer transition-colors"
                            >
                              Open SpecDev
                            </button>
                          )}
                          {onOpenHub && (
                            <button
                              onClick={() => { onClose(); onOpenHub(); }}
                              className="px-3 py-1.5 bg-slate-900 text-white text-xs font-bold rounded-lg hover:bg-slate-800 cursor-pointer transition-colors"
                            >
                              Open Webhook Hub
                            </button>
                          )}
                          {onOpenReport && (
                            <button
                              onClick={() => { onClose(); onOpenReport(); }}
                              className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-lg hover:bg-emerald-700 cursor-pointer transition-colors"
                            >
                              Sprint Report
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Category 2: Kanban & Views */}
                  {activeCategory === 'kanban' && (
                    <div className="space-y-6 max-w-4xl">
                      <div>
                        <h4 className="text-lg font-black text-slate-900 dark:text-white font-display flex items-center gap-2">
                          <Kanban className="text-indigo-600" size={20} /> Kanban Boards, Custom Columns & View Modes
                        </h4>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                          Visualize and streamline team velocity across custom workflows and flexible layout perspectives.
                        </p>
                      </div>

                      <div className="space-y-4">
                        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-800 space-y-2">
                          <h5 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                            <LayoutGrid size={15} /> 1. View Perspectives (Kanban vs Table vs Timeline)
                          </h5>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            SmartPM provides three distinct view modes located at the top toolbar:
                          </p>
                          <ul className="text-xs text-slate-600 dark:text-slate-400 list-disc list-inside space-y-1.5 pl-2">
                            <li><strong>Kanban Board View:</strong> Drag-and-drop cards across workflow columns (Backlog, To Do, In Progress, Review, Done).</li>
                            <li><strong>Table View:</strong> Spreadsheet-style interface for bulk scanning, sorting by Story Points, due date, and RACI roles.</li>
                            <li><strong>Timeline / Gantt View:</strong> Visual schedule chart mapping task due dates and milestones across sprint weeks.</li>
                          </ul>
                        </div>

                        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-800 space-y-2">
                          <h5 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                            <SlidersHorizontal size={15} /> 2. Work In Progress (WIP) Limits & Column Rules
                          </h5>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            Click the settings icon on any column header to configure <strong>WIP Limits</strong>. When the number of active cards in a column exceeds the limit, the column highlights in red to warn the team against task fragmentation.
                          </p>
                        </div>

                        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-800 space-y-2">
                          <h5 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                            <Search size={15} /> 3. Multi-Filter & Search Engine
                          </h5>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            Use the filter bar to isolate cards by keyword, Difficulty (Easy, Medium, Hard), Tags (e.g. #Backend, #Frontend), Assignees, or RACI roles.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Category 3: Task Cards */}
                  {activeCategory === 'cards' && (
                    <div className="space-y-6 max-w-4xl">
                      <div>
                        <h4 className="text-lg font-black text-slate-900 dark:text-white font-display flex items-center gap-2">
                          <ListTodo className="text-indigo-600" size={20} /> Task Card Details & Interactive Modal
                        </h4>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                          Every task card is a self-contained work unit containing metadata, checklists, audit trails, and RACI links.
                        </p>
                      </div>

                      <div className="space-y-4">
                        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-800 space-y-2">
                          <h5 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                            <CheckCircle2 size={15} /> Core Card Attributes
                          </h5>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-400 mt-2">
                            <div className="p-2.5 bg-slate-50 dark:bg-slate-900 rounded-lg">
                              <strong>Story Points (SP):</strong> Fibonacci values (1, 2, 3, 5, 8) measuring technical effort.
                            </div>
                            <div className="p-2.5 bg-slate-50 dark:bg-slate-900 rounded-lg">
                              <strong>Difficulty Level:</strong> Easy, Medium, or Hard indicator.
                            </div>
                            <div className="p-2.5 bg-slate-50 dark:bg-slate-900 rounded-lg">
                              <strong>Due Date:</strong> Target completion date with red warning badge if overdue.
                            </div>
                            <div className="p-2.5 bg-slate-50 dark:bg-slate-900 rounded-lg">
                              <strong>Tags & Categories:</strong> Categorize cards (e.g., Feature, Bug, Refactor, Security).
                            </div>
                          </div>
                        </div>

                        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-800 space-y-2">
                          <h5 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                            <Sparkles size={15} /> AI Breakdown & Task Validation
                          </h5>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            Inside the card modal, use <strong>AI Breakdown</strong> to automatically generate subtask checklists and complexity estimates. Use <strong>AI Validate Scope</strong> to check if the card description meets team clarity standards.
                          </p>
                        </div>

                        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-800 space-y-2">
                          <h5 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                            <Activity size={15} /> Activity Stream & Audit Logs
                          </h5>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            Every status movement, subtask toggle, RACI role assignment, and GitHub commit webhook is automatically logged in the card's activity history tab.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Category 4: SpecDev Center */}
                  {activeCategory === 'specdev' && (
                    <div className="space-y-6 max-w-4xl">
                      <div>
                        <h4 className="text-lg font-black text-slate-900 dark:text-white font-display flex items-center gap-2">
                          <FileCode2 className="text-indigo-600" size={20} /> SpecDev Center (Specification-Driven Development)
                        </h4>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                          Eliminate feature ambiguity by writing executable technical specifications before writing code.
                        </p>
                      </div>

                      <div className="p-4 bg-indigo-900 text-white rounded-xl space-y-3">
                        <h5 className="text-xs font-extrabold text-indigo-200 font-mono">The SpecDev Methodology</h5>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          Traditional project management often suffers from vague user stories. SpecDev enforces structured technical definitions with <strong>Gherkin acceptance tests</strong> (<code className="bg-indigo-950 px-1.5 py-0.5 rounded text-indigo-300">Given - When - Then</code>) and linked sprint tasks.
                        </p>
                      </div>

                      <div className="space-y-4">
                        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-800 space-y-2">
                          <h5 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <Code size={15} className="text-indigo-600" /> Gherkin Scenario Syntax Example
                          </h5>
                          <pre className="p-3 bg-slate-900 text-slate-200 font-mono text-[11px] rounded-lg overflow-x-auto">
{`Scenario: User authenticates via OAuth 2.0
  Given the user is on the login screen
  When they click "Sign in with Google" and authorize permissions
  Then a secure JWT token is generated
  And the user is redirected to the main sprint board`}
                          </pre>
                        </div>

                        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-800 space-y-2">
                          <h5 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <ArrowRight size={15} className="text-indigo-600" /> Specification Approval & Auto-Progress
                          </h5>
                          <p className="text-xs text-slate-600 dark:text-slate-400">
                            Specifications transition through <strong>Draft</strong>, <strong>Under Review</strong>, and <strong>Approved</strong> states. As linked sprint cards move to "Done" on the Kanban board, the specification's completion bar updates in real time.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Category 5: RACI Matrix */}
                  {activeCategory === 'raci' && (
                    <div className="space-y-6 max-w-4xl">
                      <div>
                        <h4 className="text-lg font-black text-slate-900 dark:text-white font-display flex items-center gap-2">
                          <Users className="text-indigo-600" size={20} /> RACI Matrix & Team Responsibilities
                        </h4>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                          Ensure absolute clarity on team member roles for every single deliverable.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-4 bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 rounded-xl space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white font-black text-xs flex items-center justify-center font-mono">R</span>
                            <h5 className="text-xs font-bold text-slate-900 dark:text-white">Responsible (The Doer)</h5>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300">The team members who execute code, design artifacts, or write documentation.</p>
                        </div>

                        <div className="p-4 bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-xl space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-lg bg-amber-600 text-white font-black text-xs flex items-center justify-center font-mono">A</span>
                            <h5 className="text-xs font-bold text-slate-900 dark:text-white">Accountable (The Owner)</h5>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300">The single individual who owns final approval and quality verification before release.</p>
                        </div>

                        <div className="p-4 bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 rounded-xl space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-lg bg-blue-600 text-white font-black text-xs flex items-center justify-center font-mono">C</span>
                            <h5 className="text-xs font-bold text-slate-900 dark:text-white">Consulted (The Expert)</h5>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300">Subject matter experts, architects, or security officers consulted during work.</p>
                        </div>

                        <div className="p-4 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-lg bg-slate-600 text-white font-black text-xs flex items-center justify-center font-mono">I</span>
                            <h5 className="text-xs font-bold text-slate-900 dark:text-white">Informed (The Stakeholder)</h5>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300">Stakeholders updated on progress without direct operational involvement.</p>
                        </div>
                      </div>

                      <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-800 space-y-2">
                        <h5 className="text-xs font-bold text-slate-900 dark:text-white">Managing Team Members</h5>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          Access <strong>Tools ▾ → Manage Team Members</strong> to add team members, assign titles (e.g. Lead Architect, QA Lead, Backend Eng), and customize avatar colors.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Category 6: Webhook Automation Hub */}
                  {activeCategory === 'hub' && (
                    <div className="space-y-6 max-w-4xl">
                      <div>
                        <h4 className="text-lg font-black text-slate-900 dark:text-white font-display flex items-center gap-2">
                          <Webhook className="text-emerald-500" size={20} /> Webhook Automation Hub Simulator
                        </h4>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                          Automate task state transitions based on external GitHub commits, Pull Requests, and CI/CD builds.
                        </p>
                      </div>

                      <div className="space-y-4">
                        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-800 space-y-2">
                          <h5 className="text-xs font-bold text-slate-900 dark:text-white">Supported Event Triggers</h5>
                          <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-2">
                            <li className="flex items-start gap-2">
                              <ChevronRight size={14} className="text-emerald-500 shrink-0 mt-0.5" />
                              <span><strong>GitHub Pull Request Merged:</strong> Auto-moves connected sprint cards directly to the "Done" column.</span>
                            </li>
                            <li className="flex items-start gap-2">
                              <ChevronRight size={14} className="text-emerald-500 shrink-0 mt-0.5" />
                              <span><strong>GitHub Commit Pushed:</strong> Logs the commit hash and message directly in the card's activity stream.</span>
                            </li>
                            <li className="flex items-start gap-2">
                              <ChevronRight size={14} className="text-emerald-500 shrink-0 mt-0.5" />
                              <span><strong>CI/CD Build Failed:</strong> Tags the card with a "Blocked" label and sends alerts to the Accountable role.</span>
                            </li>
                          </ul>
                        </div>

                        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-800 space-y-2">
                          <h5 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <Terminal size={15} className="text-indigo-600" /> Webhook Payload Sample
                          </h5>
                          <pre className="p-3 bg-slate-900 text-slate-200 font-mono text-[11px] rounded-lg overflow-x-auto">
{`POST /api/v1/webhooks/github
Content-Type: application/json

{
  "event": "pull_request.closed",
  "merged": true,
  "card_id": "CARD-102",
  "commit": "8f3b9a1",
  "author": "alex@company.com"
}`}
                          </pre>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Category 7: Analytics & Reports */}
                  {activeCategory === 'analytics' && (
                    <div className="space-y-6 max-w-4xl">
                      <div>
                        <h4 className="text-lg font-black text-slate-900 dark:text-white font-display flex items-center gap-2">
                          <BarChart3 className="text-indigo-600" size={20} /> Analytics & AI Board Reports
                        </h4>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                          Real-time sprint velocity metrics, WIP bottleneck alerts, and cumulative flow reports.
                        </p>
                      </div>

                      <div className="space-y-4">
                        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-800 space-y-2">
                          <h5 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <Sparkles size={15} className="text-indigo-600" /> AI Board Progress Summary
                          </h5>
                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            Click <strong>AI Summary</strong> in the top header. SmartPM analyzes total Story Points completed vs. active, detects WIP overload across in-progress columns, and generates key sprint recommendations.
                          </p>
                        </div>

                        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-800 space-y-2">
                          <h5 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <TrendingUp size={15} className="text-indigo-600" /> Metrics Drawer
                          </h5>
                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            Toggle the right-hand metrics drawer to view live breakdown charts: completion percentages, Story Point distribution by difficulty, and overdue items.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Category 8: Copilot & Resilient AI */}
                  {activeCategory === 'copilot' && (
                    <div className="space-y-6 max-w-4xl">
                      <div>
                        <h4 className="text-lg font-black text-slate-900 dark:text-white font-display flex items-center gap-2">
                          <Sparkles className="text-indigo-600" size={20} /> SmartPM Copilot & Resilient Fallback Engine
                        </h4>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                          Context-aware AI assistance with enterprise fallback protection against API outages.
                        </p>
                      </div>

                      <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-xl space-y-2">
                        <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-bold text-xs">
                          <AlertTriangle size={16} className="text-amber-600" />
                          <span>Transparent Fallback Protection (Zero Downtime)</span>
                        </div>
                        <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                          If external Gemini AI services are unreachable (e.g., quota limits or connection drop), SmartPM automatically switches to the built-in <strong>SmartPM Rule Engine</strong>. It provides complete responses marked with a clear amber notice (`isFallback`), ensuring your sprint workflow is never blocked.
                        </p>
                      </div>

                      <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-800 space-y-2">
                        <h5 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <Cpu size={15} className="text-indigo-600" /> Floating Copilot Features
                        </h5>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          The floating robot button at the bottom right allows you to ask questions about your sprint, query RACI definitions, ask for SpecDev guidance, or request task optimization.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Category 9: Import & Export */}
                  {activeCategory === 'importexport' && (
                    <div className="space-y-6 max-w-4xl">
                      <div>
                        <h4 className="text-lg font-black text-slate-900 dark:text-white font-display flex items-center gap-2">
                          <Download className="text-indigo-600" size={20} /> Data Import, Export & Project Management
                        </h4>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                          Easily transfer data between SmartPM and external toolchains.
                        </p>
                      </div>

                      <div className="space-y-4">
                        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-800 space-y-2">
                          <h5 className="text-xs font-bold text-slate-900 dark:text-white">Importing Tasks into Backlog</h5>
                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            Go to <strong>Tools ▾ → Import Tasks to Backlog</strong>. You can paste CSV or JSON formatted task arrays to populate your board instantly.
                          </p>
                        </div>

                        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-800 space-y-2">
                          <h5 className="text-xs font-bold text-slate-900 dark:text-white">Exporting Board State & AI Reports</h5>
                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            Use <strong>Tools ▾ → Export Board Data</strong> to download complete board JSON files or CSV summary spreadsheets for archiving or reporting.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Category 10: Shortcuts & Tips */}
                  {activeCategory === 'shortcuts' && (
                    <div className="space-y-6 max-w-4xl">
                      <div>
                        <h4 className="text-lg font-black text-slate-900 dark:text-white font-display flex items-center gap-2">
                          <Command className="text-indigo-600" size={20} /> Navigation Tips & UI Shortcuts
                        </h4>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                          Maximize productivity with header shortcuts and controls.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl">
                          <h5 className="text-xs font-bold text-slate-900 dark:text-white">Dark / Light Mode</h5>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Click the Sun/Moon icon in the header to toggle theme preference.</p>
                        </div>

                        <div className="p-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl">
                          <h5 className="text-xs font-bold text-slate-900 dark:text-white">Notification Bell</h5>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">View system notifications, webhook alerts, and overdue card reminders.</p>
                        </div>

                        <div className="p-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl">
                          <h5 className="text-xs font-bold text-slate-900 dark:text-white">Quick Create Menu</h5>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Click "+ Quick Create" in the header to rapidly add cards, specs, or projects.</p>
                        </div>

                        <div className="p-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl">
                          <h5 className="text-xs font-bold text-slate-900 dark:text-white">Help Center Button</h5>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Click "Help" in the top bar anytime to open this documentation center.</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Category 11: Architecture & Code Scale */}
                  {activeCategory === 'architecture' && (
                    <div className="space-y-6 max-w-4xl">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-md uppercase tracking-wider">
                            Project Telemetry & Specs
                          </span>
                        </div>
                        <h4 className="text-lg font-black text-slate-900 dark:text-white font-display flex items-center gap-2 mt-1">
                          <Cpu className="text-indigo-600" size={20} /> Application Architecture & Code Scale
                        </h4>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                          Technical overview of SmartPM codebase scale, full-stack architecture, module breakdown, and file structure conventions.
                        </p>
                      </div>

                      {/* Scale Summary Banner */}
                      <div className="p-4 bg-indigo-900 text-white rounded-2xl shadow-md space-y-3">
                        <div className="flex items-center justify-between border-b border-indigo-800/80 pb-2">
                          <div className="flex items-center gap-2">
                            <Terminal size={18} className="text-indigo-300" />
                            <span className="text-xs font-extrabold font-display">Codebase Project Classification</span>
                          </div>
                          <span className="text-xs font-mono font-bold bg-indigo-700 px-2.5 py-0.5 rounded-md text-indigo-100">
                            Medium-Sized Application (~12,000 LOC)
                          </span>
                        </div>
                        <p className="text-xs text-indigo-200 leading-relaxed">
                          With over <strong>12,000 lines of custom TypeScript code</strong>, SmartPM falls squarely into the <strong>Srednji projekat (Medium-sized App)</strong> category. It features high functional density, complex client-side state engines, Express REST servers, Webhook simulators, and SpecDev specifications.
                        </p>
                      </div>

                      {/* Grid 1: .TS vs .TSX Explanation */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2">
                          <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold text-xs">
                            <Code size={16} />
                            <span>.TS Files (Pure TypeScript)</span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            Used for backend business logic, API server endpoints, data models, type definitions, and helper utilities.
                          </p>
                          <ul className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1 list-disc list-inside font-mono">
                            <li>server.ts (Express backend & REST APIs)</li>
                            <li>src/types.ts (Global TypeScript interfaces)</li>
                            <li>src/server/db.ts (Local JSON DB handler)</li>
                          </ul>
                        </div>

                        <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2">
                          <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold text-xs">
                            <FileCode2 size={16} />
                            <span>.TSX Files (TypeScript + JSX)</span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            Used for React UI components combining TypeScript logic with JSX HTML layout templates.
                          </p>
                          <ul className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1 list-disc list-inside font-mono">
                            <li>Board.tsx (Core Kanban view & engine)</li>
                            <li>ProgramOverview.tsx (Portfolio view)</li>
                            <li>CardModal.tsx & SpecDevModal.tsx</li>
                          </ul>
                        </div>
                      </div>

                      {/* File Volume Breakdown Table */}
                      <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-white dark:bg-slate-800 space-y-3">
                        <h5 className="text-xs font-black text-slate-900 dark:text-white font-display flex items-center gap-2">
                          <Layers size={16} className="text-indigo-600" /> Key Source Files & Line Counts
                        </h5>

                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse font-mono">
                            <thead>
                              <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-400 text-[10px] uppercase">
                                <th className="py-2 px-2 font-bold">File Path</th>
                                <th className="py-2 px-2 font-bold">Lines</th>
                                <th className="py-2 px-2 font-bold">Type</th>
                                <th className="py-2 px-2 font-bold">Responsibility</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-[11px]">
                              <tr>
                                <td className="py-2 px-2 font-bold text-indigo-600 dark:text-indigo-400">src/components/Board.tsx</td>
                                <td className="py-2 px-2 font-extrabold text-slate-900 dark:text-white">~4,000</td>
                                <td className="py-2 px-2 text-slate-500">.TSX</td>
                                <td className="py-2 px-2 text-slate-600 dark:text-slate-300 font-sans">Main Kanban board, project state & view tabs</td>
                              </tr>
                              <tr>
                                <td className="py-2 px-2 font-bold text-indigo-600 dark:text-indigo-400">server.ts</td>
                                <td className="py-2 px-2 font-extrabold text-slate-900 dark:text-white">~1,550</td>
                                <td className="py-2 px-2 text-slate-500">.TS</td>
                                <td className="py-2 px-2 text-slate-600 dark:text-slate-300 font-sans">Express backend, REST APIs, Webhook listener</td>
                              </tr>
                              <tr>
                                <td className="py-2 px-2 font-bold text-indigo-600 dark:text-indigo-400">src/components/CardModal.tsx</td>
                                <td className="py-2 px-2 font-extrabold text-slate-900 dark:text-white">~1,350</td>
                                <td className="py-2 px-2 text-slate-500">.TSX</td>
                                <td className="py-2 px-2 text-slate-600 dark:text-slate-300 font-sans">Task detail, RACI assignment, comments & subtasks</td>
                              </tr>
                              <tr>
                                <td className="py-2 px-2 font-bold text-indigo-600 dark:text-indigo-400">src/components/SpecDevModal.tsx</td>
                                <td className="py-2 px-2 font-extrabold text-slate-900 dark:text-white">~1,050</td>
                                <td className="py-2 px-2 text-slate-500">.TSX</td>
                                <td className="py-2 px-2 text-slate-600 dark:text-slate-300 font-sans">SpecDev editor & Gherkin test generator</td>
                              </tr>
                              <tr>
                                <td className="py-2 px-2 font-bold text-indigo-600 dark:text-indigo-400">src/components/ProgramOverview.tsx</td>
                                <td className="py-2 px-2 font-extrabold text-slate-900 dark:text-white">~920</td>
                                <td className="py-2 px-2 text-slate-500">.TSX</td>
                                <td className="py-2 px-2 text-slate-600 dark:text-slate-300 font-sans">Multi-project portfolio dropdown & RACI matrix</td>
                              </tr>
                              <tr>
                                <td className="py-2 px-2 font-bold text-indigo-600 dark:text-indigo-400">src/components/HelpModal.tsx</td>
                                <td className="py-2 px-2 font-extrabold text-slate-900 dark:text-white">~750</td>
                                <td className="py-2 px-2 text-slate-500">.TSX</td>
                                <td className="py-2 px-2 text-slate-600 dark:text-slate-300 font-sans">In-app documentation & architecture guide</td>
                              </tr>
                              <tr>
                                <td className="py-2 px-2 font-bold text-indigo-600 dark:text-indigo-400">src/components/SmartPMCopilot.tsx</td>
                                <td className="py-2 px-2 font-extrabold text-slate-900 dark:text-white">~450</td>
                                <td className="py-2 px-2 text-slate-500">.TSX</td>
                                <td className="py-2 px-2 text-slate-600 dark:text-slate-300 font-sans">Interactive AI assistant chatbot</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Detailed 6 Core Functional Modules Architecture */}
                      <div className="space-y-4 pt-2">
                        <h5 className="text-sm font-black text-slate-900 dark:text-white font-display flex items-center gap-2">
                          <Building2 size={18} className="text-indigo-600" /> Detaljan Pregled 6 Glavnih Arhitektonskih Modula
                        </h5>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                          {/* Module 1 */}
                          <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl space-y-2 flex flex-col justify-between">
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-mono font-bold uppercase tracking-wider bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded">
                                  Nivo 1: Portfolio
                                </span>
                                <span className="text-[10px] font-mono text-slate-400">ProgramOverview.tsx</span>
                              </div>
                              <h6 className="font-extrabold text-slate-900 dark:text-white font-display text-sm">
                                1. Globalni Program Overview & RACI Matrica
                              </h6>
                              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                                Nudi enterprise upravljanje sa <strong>dropdown multiselect selekcijom</strong> projekata. Agregira sve sprint table i kartice iz izabranih projekata.
                              </p>
                              <ul className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1 list-disc list-inside">
                                <li>Dinamički proračun opterećenja resursa po Story Point-ovima.</li>
                                <li>RACI matrica (Responsible, Accountable, Consulted, Informed).</li>
                                <li>Automatska detekcija preopterećenih članova tima (Overloaded Risk).</li>
                              </ul>
                            </div>
                          </div>

                          {/* Module 2 */}
                          <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl space-y-2 flex flex-col justify-between">
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-mono font-bold uppercase tracking-wider bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded">
                                  Nivo 2: Strateški Roadmap
                                </span>
                                <span className="text-[10px] font-mono text-slate-400">Board.tsx</span>
                              </div>
                              <h6 className="font-extrabold text-slate-900 dark:text-white font-display text-sm">
                                2. Strategic Overview & Milestone Engine
                              </h6>
                              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                                Strateško praćenje životnog ciklusa projekta kroz <strong>faze razvoja (Phases)</strong> i verifikovane milestone tačke sa definisanim rokovima.
                              </p>
                              <ul className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1 list-disc list-inside">
                                <li>Podjela na streams (Arhitektura, Core Backend, Frontend UI, Security, QA).</li>
                                <li>Praćenje procentualnog napretka i preostalog Story Point kapaciteta.</li>
                                <li>Statusni indikatori verifikacije po fazama.</li>
                              </ul>
                            </div>
                          </div>

                          {/* Module 3 */}
                          <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl space-y-2 flex flex-col justify-between">
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded">
                                  Nivo 3: Analitika
                                </span>
                                <span className="text-[10px] font-mono text-slate-400">Board.tsx</span>
                              </div>
                              <h6 className="font-extrabold text-slate-900 dark:text-white font-display text-sm">
                                3. Bento Dashboard & Vizuelna Analitika
                              </h6>
                              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                                Modularni <strong>Bento-grid raspored</strong> za trenutni uvid u ključne pokazatelje performansi (KPI) projekta i sprinta.
                              </p>
                              <ul className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1 list-disc list-inside">
                                <li>Spali-down (Burndown) trend grafikoni sa predikcijom.</li>
                                <li>Distribucija zadataka po prioritetima, statusu i tipovima.</li>
                                <li>Analiza rizičnih stavki i nepokrivenih RACI zadataka.</li>
                              </ul>
                            </div>
                          </div>

                          {/* Module 4 */}
                          <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl space-y-2 flex flex-col justify-between">
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-mono font-bold uppercase tracking-wider bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded">
                                  Nivo 4: Operativni Sprint
                                </span>
                                <span className="text-[10px] font-mono text-slate-400">Column.tsx / Card.tsx</span>
                              </div>
                              <h6 className="font-extrabold text-slate-900 dark:text-white font-display text-sm">
                                4. Interactive Kanban Board & Card Engine
                              </h6>
                              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                                Operativna radna tabla sa prilagodljivim kolonama, podrškom za <strong>drag-and-drop reorder</strong> i bogatim modalima zadataka.
                              </p>
                              <ul className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1 list-disc list-inside">
                                <li>Upravljanje podzadacima (subtasks) sa izračunavanjem procenta.</li>
                                <li>Komentari u realnom vremenu, prilozi i SpecDev Gherkin testovi.</li>
                                <li>Napredna filtriranja po članovima tima, tagovima i RACI ulogama.</li>
                              </ul>
                            </div>
                          </div>

                          {/* Module 5 */}
                          <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl space-y-2 flex flex-col justify-between">
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-mono font-bold uppercase tracking-wider bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded">
                                  AI Modul
                                </span>
                                <span className="text-[10px] font-mono text-slate-400">SmartPMCopilot.tsx</span>
                              </div>
                              <h6 className="font-extrabold text-slate-900 dark:text-white font-display text-sm">
                                5. SmartPM AI Copilot & SpecDev Engine
                              </h6>
                              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                                Kontekstualni AI asistent koji poznaje trenutno izabranu karticu, tablu i projekat za automatsko generisanje odgovora i specifikacija.
                              </p>
                              <ul className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1 list-disc list-inside">
                                <li>Generisanje Gherkin BDD test scenarija za SpecDev module.</li>
                                <li>Automatska kreacija zadataka iz prirodnog jezika korisnika.</li>
                                <li><strong>Resilient Fallback Mode</strong>: Garancija rada i bez eksternog API ključa.</li>
                              </ul>
                            </div>
                          </div>

                          {/* Module 6 */}
                          <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl space-y-2 flex flex-col justify-between">
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-mono font-bold uppercase tracking-wider bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 px-2 py-0.5 rounded">
                                  Backend Server
                                </span>
                                <span className="text-[10px] font-mono text-slate-400">server.ts / db.ts</span>
                              </div>
                              <h6 className="font-extrabold text-slate-900 dark:text-white font-display text-sm">
                                6. Express Backend & Data Persistence
                              </h6>
                              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                                Robusni REST API backend na portu 3000 sa sačuvanom perzistencijom podataka u lokalnom <code>db.json</code> fajlu.
                              </p>
                              <ul className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1 list-disc list-inside">
                                <li>REST endpointi za projekte, table, kolone, kartice, komentare i specifikacije.</li>
                                <li>Webhook simulacije za eksterne integracije i obaveštenja.</li>
                                <li>Podrška za import i eksport projektnih podataka.</li>
                              </ul>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-3.5 bg-slate-100 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck size={15} className="text-emerald-500" />
              <span>SmartPM Enterprise Platform • Full Documentation Suite (SpecDev & Fallback Edition)</span>
            </div>

            <button
              onClick={onClose}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-sm"
            >
              Close Documentation
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
