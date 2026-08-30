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
  Building2,
  FileText,
  FileCheck,
  List,
  Check,
  Copy,
  FolderPlus,
  GitBranch,
  Shield,
  Workflow,
  Sparkle,
  Sliders,
  Flame,
  FileSpreadsheet,
  MousePointerClick,
  UserCheck,
  PieChart,
  Upload
} from 'lucide-react';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSpecDev?: () => void;
  onOpenHub?: () => void;
  onOpenReport?: () => void;
  onOpenPmoAi?: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({
  isOpen,
  onClose,
  onOpenSpecDev,
  onOpenHub,
  onOpenReport,
  onOpenPmoAi
}) => {
  const [activeCategory, setActiveCategory] = useState<
    'quickstart' | 'navigation' | 'pmo_ai' | 'kanban' | 'tableview' | 'cards' | 'specdev' | 'raci' | 'hub' | 'analytics' | 'copilot' | 'importexport' | 'shortcuts' | 'architecture'
  >('quickstart');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const categories = [
    { id: 'quickstart', label: '1. Quick Start Guide', icon: BookOpen, badge: 'Overview' },
    { id: 'navigation', label: '2. 5-Tier Navigation & Views', icon: LayoutGrid, badge: 'Hierarchy' },
    { id: 'pmo_ai', label: '3. PMO AI Use Cases Studio', icon: Sparkles, badge: '5 AI Tools' },
    { id: 'kanban', label: '4. Kanban Execution & WIP', icon: Kanban, badge: 'Sprint' },
    { id: 'tableview', label: '5. Table & Grid View', icon: List, badge: 'Spreadsheet' },
    { id: 'cards', label: '6. Task Cards & Detail Modal', icon: ListTodo, badge: 'Cards' },
    { id: 'specdev', label: '7. SpecDev Center & BDD', icon: FileCode2, badge: 'Specs' },
    { id: 'raci', label: '8. RACI Matrix & Team Roles', icon: Users, badge: 'Roles' },
    { id: 'hub', label: '9. Webhook Automation & CI/CD', icon: Webhook, badge: 'Integrations' },
    { id: 'analytics', label: '10. Analytics & AI Reports', icon: BarChart3, badge: 'Metrics' },
    { id: 'copilot', label: '11. SmartPM Copilot & Fallback', icon: Cpu, badge: 'AI Engine' },
    { id: 'importexport', label: '12. Data Import & Export', icon: Download, badge: 'Data' },
    { id: 'shortcuts', label: '13. Shortcuts & Tips', icon: Command, badge: 'Productivity' },
    { id: 'architecture', label: '14. App Architecture & Scale', icon: Terminal, badge: '~15k LOC' },
  ];

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return null;
    const q = searchQuery.toLowerCase();

    const items = [
      { cat: 'quickstart', title: 'What is SmartPM?', text: 'SmartPM is an enterprise Agile & PMO platform integrating Kanban execution, SpecDev specifications, RACI accountability matrices, and 5 specialized PMO AI automation tools.' },
      { cat: 'navigation', title: 'Program Overview (Multi-Project Portfolio)', text: 'Manage multiple projects simultaneously, monitor team capacity, detect overloaded team members, and view cross-project RACI assignments.' },
      { cat: 'navigation', title: 'Project Overview & Strategic Roadmap', text: 'Track delivery across Phases and Strategic Work Streams (Architecture, Backend, Frontend, Security, QA) with verified milestones.' },
      { cat: 'navigation', title: 'Operational Analytics (Bento Dashboard)', text: 'Sprint burndown charts, task velocity, difficulty distributions (Easy/Medium/Hard), and WIP bottleneck warnings.' },
      { cat: 'navigation', title: 'Kanban Board & Table Spreadsheet View', text: 'Drag-and-drop workflow execution with WIP limits, or high-density spreadsheet grid mode for rapid grooming.' },
      { cat: 'pmo_ai', title: 'PMO AI Use Cases Studio (PM_AI_UC)', text: '5 AI tools: Meeting Minutes (MoM), WBS Decomposer, Statement of Requirements (SOR/PRD), Weekly Status Report, Master Compiler.' },
      { cat: 'pmo_ai', title: 'Meeting Minutes & Action Items Extractor', text: 'Extract decisions and action items from transcripts with 1-click import into live Kanban cards.' },
      { cat: 'pmo_ai', title: 'WBS & Project Plan Decomposer', text: 'Decompose scope into structured work breakdown packages with estimated Story Points and RACI assignments.' },
      { cat: 'pmo_ai', title: 'Statement of Requirements (SOR / PRD)', text: 'Generate formal requirement specifications with Functional, Non-Functional, and Gherkin BDD criteria.' },
      { cat: 'kanban', title: 'Work In Progress (WIP) Limits', text: 'Configure WIP limits per column to prevent task hoarding and reduce context switching.' },
      { cat: 'tableview', title: 'Spreadsheet Grid View', text: 'High-density tabular view with inline cell editing, multi-column sorting, and bulk backlog grooming.' },
      { cat: 'cards', title: 'Story Points, DoD & Difficulty', text: 'Fibonacci scale estimation (1, 2, 3, 5, 8), Definition of Done checklists, AI subtask breakdown, and scope validation.' },
      { cat: 'specdev', title: 'SpecDev & Gherkin BDD Scenarios', text: 'Specification-Driven Development with Given-When-Then test cases directly mapped to sprint tasks.' },
      { cat: 'raci', title: 'RACI Accountability Matrix', text: 'Explicit role assignments: Responsible (R), Accountable (A), Consulted (C), Informed (I) for each task.' },
      { cat: 'hub', title: 'Webhook Simulator & CI/CD Automation', text: 'Auto-move cards to Done on GitHub PR Merge or flag Blocked on CI/CD build failures.' },
      { cat: 'copilot', title: 'SmartPM Copilot & Resilient Fallback', text: 'Interactive AI assistant with automatic fallback to deterministic rule-engine when API quota is exceeded.' },
      { cat: 'importexport', title: 'Data Import, Export & Backup', text: 'Bulk import backlog tasks from CSV/JSON or raw text, and export entire project states for disaster recovery.' },
      { cat: 'architecture', title: 'Full-Stack Architecture (~15k LOC)', text: 'React 18 + Vite frontend (.tsx) and Express.js Node server (.ts) with local JSON and REST API persistence.' }
    ];

    return items.filter(i => i.title.toLowerCase().includes(q) || i.text.toLowerCase().includes(q));
  }, [searchQuery]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 15 }}
          transition={{ duration: 0.2 }}
          className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200/80 dark:border-slate-800 w-full max-w-6xl h-[92vh] flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-indigo-600/30 border border-indigo-500/40 rounded-xl text-indigo-300">
                <BookOpen size={22} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-extrabold text-white font-display">SmartPM Help & Documentation Center</h3>
                  <span className="text-[10px] font-mono font-bold bg-indigo-900/80 text-indigo-200 border border-indigo-700/60 px-2 py-0.5 rounded-full">
                    v3.5 Enterprise PMO & AI Edition
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">Comprehensive, step-by-step user guide for all modules, architectures, AI tools, and workflows</p>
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
                  className="pl-8 pr-3 py-1.5 bg-slate-800 text-slate-200 text-xs rounded-xl border border-slate-700 focus:outline-none focus:border-indigo-500 w-60 transition-all"
                />
              </div>

              <button
                onClick={onClose}
                className="text-slate-400 hover:text-white p-2 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                title="Close documentation"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Main Layout: Sidebar Navigation + Content Area */}
          <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-slate-50/50 dark:bg-slate-900/50">
            {/* Sidebar Navigation */}
            <div className="w-full md:w-72 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-3 shrink-0 flex flex-row md:flex-col gap-1 overflow-x-auto md:overflow-y-auto">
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
            <div className="flex-1 p-6 md:p-8 overflow-y-auto space-y-8 text-slate-800 dark:text-slate-200">
              {/* Search Results Mode */}
              {searchResults ? (
                <div className="space-y-4 max-w-4xl">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Search size={16} className="text-indigo-600" />
                      Search Results for "{searchQuery}" ({searchResults.length} found)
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
                      <p className="text-xs text-slate-500">No documentation entries match your query.</p>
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
                  {/* Category 1: Quick Start Guide */}
                  {activeCategory === 'quickstart' && (
                    <div className="space-y-6 max-w-4xl">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-md uppercase tracking-wider">
                            Comprehensive Guide • 1. Quick Start
                          </span>
                        </div>
                        <h4 className="text-xl font-black text-slate-900 dark:text-white font-display flex items-center gap-2 mt-1">
                          <Zap className="text-indigo-600" size={24} /> Welcome to SmartPM Enterprise Suite
                        </h4>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                          <strong>SmartPM</strong> is a comprehensive Agile project management and Project Management Office (PMO) platform. It is engineered to bridge the gap between <strong>executive strategic roadmap governance</strong> and <strong>tactical agile engineering execution</strong> by synchronizing requirements, BDD specifications, RACI accountability matrices, and intelligent AI automation.
                        </p>
                      </div>

                      {/* 4 Core Pillars */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xs space-y-2">
                          <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 rounded-xl w-fit">
                            <Building2 size={20} />
                          </div>
                          <h5 className="text-sm font-bold text-slate-900 dark:text-white">1. Portfolio & 5-Tier Governance</h5>
                          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                            Full-spectrum visibility: from multi-project portfolio aggregation and capacity allocation down to individual sprint Kanban execution with automated overload risk detection.
                          </p>
                        </div>

                        <div className="p-5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xs space-y-2">
                          <div className="p-2.5 bg-amber-50 dark:bg-amber-950/50 text-amber-600 rounded-xl w-fit">
                            <Sparkles size={20} />
                          </div>
                          <h5 className="text-sm font-bold text-slate-900 dark:text-white">2. PMO AI Use Cases Studio (PM_AI_UC)</h5>
                          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                            Five integrated AI tools that transform unstructured meeting notes into actionable Kanban cards, decompose scope into WBS hierarchies, draft formal SOR/PRD documents, and compile weekly executive summaries.
                          </p>
                        </div>

                        <div className="p-5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xs space-y-2">
                          <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 rounded-xl w-fit">
                            <FileCode2 size={20} />
                          </div>
                          <h5 className="text-sm font-bold text-slate-900 dark:text-white">3. SpecDev Center & BDD Criteria</h5>
                          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                            Specification-Driven Development methodology with structured Gherkin (<code className="bg-slate-100 dark:bg-slate-900 px-1 py-0.5 rounded text-indigo-600 font-mono text-[11px]">Given-When-Then</code>) acceptance scenarios directly linked to active sprint cards.
                          </p>
                        </div>

                        <div className="p-5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xs space-y-2">
                          <div className="p-2.5 bg-violet-50 dark:bg-violet-950/50 text-violet-600 rounded-xl w-fit">
                            <Users size={20} />
                          </div>
                          <h5 className="text-sm font-bold text-slate-900 dark:text-white">4. RACI Accountability Matrix</h5>
                          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                            Total role clarity: explicitly assigns who executes the work (R), who is the single accountable owner (A), who is consulted (C), and who is kept informed (I) for every deliverable.
                          </p>
                        </div>
                      </div>

                      {/* 5 Steps to Master SmartPM */}
                      <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-5 bg-white dark:bg-slate-800 space-y-4">
                        <h5 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <CheckCircle2 size={18} className="text-emerald-500" /> End-to-End Onboarding Workflow (5 Steps):
                        </h5>
                        <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
                          <div className="flex items-start gap-3 p-3 bg-slate-50 dark:bg-slate-900 rounded-xl">
                            <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center shrink-0">1</span>
                            <div className="space-y-1">
                              <strong className="text-slate-900 dark:text-white font-semibold">Select Project & Active Sprint Board:</strong>
                              <p className="text-slate-500 dark:text-slate-400">Use the top header dropdowns to pick your target Project and active Board (e.g. <em>Sprint 00 - Discovery</em> or <em>Sprint 01 - Foundation</em>). All metrics, cards, and column WIP limits will immediately sync to that workspace.</p>
                            </div>
                          </div>

                          <div className="flex items-start gap-3 p-3 bg-slate-50 dark:bg-slate-900 rounded-xl">
                            <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center shrink-0">2</span>
                            <div className="space-y-1">
                              <strong className="text-slate-900 dark:text-white font-semibold">Choose Your Optimal Perspective (5 View Modes):</strong>
                              <p className="text-slate-500 dark:text-slate-400">Switch between <strong>Kanban Execution</strong> (tactical card movements), <strong>Table View</strong> (high-density spreadsheet grooming), <strong>Operational Analytics</strong> (burnup/burndown velocity), <strong>Roadmap Overview</strong> (phase milestones), and <strong>Program Overview</strong> (cross-project capacity balancing).</p>
                            </div>
                          </div>

                          <div className="flex items-start gap-3 p-3 bg-slate-50 dark:bg-slate-900 rounded-xl">
                            <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center shrink-0">3</span>
                            <div className="space-y-1">
                              <strong className="text-slate-900 dark:text-white font-semibold">Create & Groom Backlog Items:</strong>
                              <p className="text-slate-500 dark:text-slate-400">Click <em>+ Add Task</em> or use <em>AI Bulk Import</em> to populate your backlog. Assign Fibonacci Story Points (1, 2, 3, 5, 8), difficulty ratings, Definition of Done checklists, and RACI roles.</p>
                            </div>
                          </div>

                          <div className="flex items-start gap-3 p-3 bg-slate-50 dark:bg-slate-900 rounded-xl">
                            <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center shrink-0">4</span>
                            <div className="space-y-1">
                              <strong className="text-slate-900 dark:text-white font-semibold">Leverage PMO AI Studio Automation:</strong>
                              <p className="text-slate-500 dark:text-slate-400">Click <em>PM_AI_UC Studio</em> in the top navigation bar. Ingest meeting transcripts to extract action items with 1-click Kanban card generation, decompose scope into WBS trees, or compile weekly executive status reports.</p>
                            </div>
                          </div>

                          <div className="flex items-start gap-3 p-3 bg-slate-50 dark:bg-slate-900 rounded-xl">
                            <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center shrink-0">5</span>
                            <div className="space-y-1">
                              <strong className="text-slate-900 dark:text-white font-semibold">Ask SmartPM Copilot Anytime:</strong>
                              <p className="text-slate-500 dark:text-slate-400">Use the floating Copilot bot at the bottom right corner for immediate methodological advice (Scrum vs Kanban, EVM formulas, RACI conflict resolution) or instant guidance on any application feature.</p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Methodology Support Grid */}
                      <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-5 bg-white dark:bg-slate-800 space-y-3">
                        <h5 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <Workflow size={18} className="text-indigo-600" /> Supported PM Methodologies & Standards:
                        </h5>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                          <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl">
                            <strong className="text-indigo-600 dark:text-indigo-400 block mb-1 font-semibold">Agile & Scrum</strong>
                            <p className="text-slate-500 dark:text-slate-400">Time-boxed sprint boards, story point estimation, Definition of Done checklists, and sprint velocity metrics.</p>
                          </div>
                          <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl">
                            <strong className="text-indigo-600 dark:text-indigo-400 block mb-1 font-semibold">Kanban & Flow</strong>
                            <p className="text-slate-500 dark:text-slate-400">Continuous flow control, configurable WIP limits per column, bottleneck alerts, and cycle time optimization.</p>
                          </div>
                          <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl">
                            <strong className="text-indigo-600 dark:text-indigo-400 block mb-1 font-semibold">PMBOK & PRINCE2</strong>
                            <p className="text-slate-500 dark:text-slate-400">Multi-tier governance, WBS decomposition, RACI accountability matrices, and RAG executive reporting.</p>
                          </div>
                        </div>
                      </div>

                      {/* Quick Action Buttons */}
                      <div className="p-4 bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div>
                          <h5 className="text-xs font-bold text-indigo-900 dark:text-indigo-200">Direct Navigation Shortcuts:</h5>
                          <p className="text-xs text-indigo-700 dark:text-indigo-300 mt-0.5">Jump directly to any key application module:</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {onOpenPmoAi && (
                            <button
                              onClick={() => { onClose(); onOpenPmoAi(); }}
                              className="px-3.5 py-2 bg-gradient-to-r from-indigo-600 to-indigo-800 text-white text-xs font-bold rounded-xl hover:from-indigo-700 hover:to-indigo-900 cursor-pointer transition-all shadow-xs flex items-center gap-1.5"
                            >
                              <Sparkles size={14} className="text-amber-300" />
                              <span>PM_AI_UC Studio</span>
                            </button>
                          )}
                          {onOpenSpecDev && (
                            <button
                              onClick={() => { onClose(); onOpenSpecDev(); }}
                              className="px-3.5 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl hover:bg-indigo-700 cursor-pointer transition-colors"
                            >
                              SpecDev Center
                            </button>
                          )}
                          {onOpenHub && (
                            <button
                              onClick={() => { onClose(); onOpenHub(); }}
                              className="px-3.5 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 cursor-pointer transition-colors"
                            >
                              Webhook Hub
                            </button>
                          )}
                          {onOpenReport && (
                            <button
                              onClick={() => { onClose(); onOpenReport(); }}
                              className="px-3.5 py-2 bg-emerald-600 text-white text-xs font-bold rounded-xl hover:bg-emerald-700 cursor-pointer transition-colors"
                            >
                              Sprint Report
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Category 2: 5-Tier Navigation & Views */}
                  {activeCategory === 'navigation' && (
                    <div className="space-y-6 max-w-4xl">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-md uppercase tracking-wider">
                            Comprehensive Guide • 2. Views & Hierarchy
                          </span>
                        </div>
                        <h4 className="text-xl font-black text-slate-900 dark:text-white font-display flex items-center gap-2 mt-1">
                          <LayoutGrid className="text-indigo-600" size={24} /> 5-Tier Navigation Hierarchy & Views
                        </h4>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                          SmartPM structures project delivery through 5 complementary perspectives. Each tier addresses the unique analytical and operational needs of different organizational roles:
                        </p>
                      </div>

                      <div className="space-y-5">
                        {/* Tier 1 */}
                        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-5 bg-white dark:bg-slate-800 space-y-3">
                          <div className="flex items-center justify-between">
                            <h5 className="text-sm font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
                              <Building2 size={18} /> Tier 1: Program Overview (Multi-Project Portfolio Governance)
                            </h5>
                            <span className="text-[10px] font-mono bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2.5 py-1 rounded-full font-bold border border-indigo-200 dark:border-indigo-800">
                              Executive & Portfolio Leads
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            Aggregated multi-project governance dashboard providing total portfolio-level visibility and capacity management across all engineering teams.
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-400">
                            <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl space-y-1">
                              <strong className="text-slate-800 dark:text-slate-200 font-semibold block">Multi-Select Project Aggregation:</strong>
                              Filter and aggregate metrics across one, several, or all active projects simultaneously. Total Story Points, completed percentages, and card counts recalculate instantly.
                            </div>
                            <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl space-y-1">
                              <strong className="text-slate-800 dark:text-slate-200 font-semibold block">Overload Risk Detection:</strong>
                              The algorithm analyzes allocated Story Points versus sustainable capacity thresholds (e.g. 15+ SP/sprint). An automated visual warning flags overloaded team members for proactive rebalancing.
                            </div>
                            <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl space-y-1">
                              <strong className="text-slate-800 dark:text-slate-200 font-semibold block">Cross-Project RACI Explorer:</strong>
                              Inspect the exact distribution of Responsible, Accountable, Consulted, and Informed commitments for each team member across all projects.
                            </div>
                            <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl space-y-1">
                              <strong className="text-slate-800 dark:text-slate-200 font-semibold block">Direct Project Switcher:</strong>
                              Click on any project or sprint board within the portfolio table to jump directly to its active Kanban execution workspace.
                            </div>
                          </div>
                        </div>

                        {/* Tier 2 */}
                        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-5 bg-white dark:bg-slate-800 space-y-3">
                          <div className="flex items-center justify-between">
                            <h5 className="text-sm font-bold text-blue-600 dark:text-blue-400 flex items-center gap-2">
                              <TrendingUp size={18} /> Tier 2: Project Overview & Strategic Roadmap
                            </h5>
                            <span className="text-[10px] font-mono bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 px-2.5 py-1 rounded-full font-bold border border-blue-200 dark:border-blue-800">
                              PMO Leads & Product Managers
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            Strategic milestone tracker organized into <strong>Phases</strong> (e.g., Phase 1 - MVP, Phase 2 - B2B Pilot, Phase 3 - Enterprise Scale) and <strong>Strategic Work Streams</strong> (Architecture, Core Backend, Frontend UI, Security, QA).
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-400">
                            <div className="p-3 bg-blue-50/50 dark:bg-blue-950/30 rounded-xl space-y-1">
                              <strong className="text-blue-900 dark:text-blue-200 font-semibold block">Milestone Verification:</strong>
                              Every strategic stream contains verifiable milestones with target completion dates and explicit status indicators (Verified, In Progress, Pending).
                            </div>
                            <div className="p-3 bg-blue-50/50 dark:bg-blue-950/30 rounded-xl space-y-1">
                              <strong className="text-blue-900 dark:text-blue-200 font-semibold block">Strategic Stream Tagging:</strong>
                              Cards on the sprint board inherit streams (e.g. <em>#Architecture</em>, <em>#Security</em>), allowing automatic progress roll-up to high-level roadmap milestones.
                            </div>
                          </div>
                        </div>

                        {/* Tier 3 */}
                        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-5 bg-white dark:bg-slate-800 space-y-3">
                          <div className="flex items-center justify-between">
                            <h5 className="text-sm font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                              <BarChart3 size={18} /> Tier 3: Operational Analytics (Bento Dashboard)
                            </h5>
                            <span className="text-[10px] font-mono bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 rounded-full font-bold border border-emerald-200 dark:border-emerald-800">
                              Scrum Masters & Delivery Leads
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            Interactive Bento-Grid KPI analytics displaying sprint velocity, burndown trajectory, task difficulty distributions (Easy, Medium, Hard), and WIP bottleneck warnings.
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600 dark:text-slate-400">
                            <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl space-y-1">
                              <strong className="text-slate-800 dark:text-slate-200 font-semibold block">Burndown Trajectory:</strong>
                              Real-time linear comparison between ideal remaining effort and actual story point burn rate.
                            </div>
                            <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl space-y-1">
                              <strong className="text-slate-800 dark:text-slate-200 font-semibold block">Difficulty Distribution:</strong>
                              Visual breakdown of sprint workload by complexity (Easy / Medium / Hard) to prevent high-risk clustering.
                            </div>
                            <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl space-y-1">
                              <strong className="text-slate-800 dark:text-slate-200 font-semibold block">Bottleneck Alerts:</strong>
                              Automatic alerts when cards spend disproportionate time in Review or In Progress columns.
                            </div>
                          </div>
                        </div>

                        {/* Tier 4 */}
                        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-5 bg-white dark:bg-slate-800 space-y-3">
                          <div className="flex items-center justify-between">
                            <h5 className="text-sm font-bold text-amber-600 dark:text-amber-400 flex items-center gap-2">
                              <Kanban size={18} /> Tier 4: Kanban Execution (Sprint Board)
                            </h5>
                            <span className="text-[10px] font-mono bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 px-2.5 py-1 rounded-full font-bold border border-amber-200 dark:border-amber-800">
                              Software Engineers & Designers
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            Daily engineering execution canvas. Features drag-and-drop card movement across custom workflow columns, configurable WIP limits, subtask checklist counters, and quick filter bars.
                          </p>
                        </div>

                        {/* Tier 5 */}
                        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-5 bg-white dark:bg-slate-800 space-y-3">
                          <div className="flex items-center justify-between">
                            <h5 className="text-sm font-bold text-purple-600 dark:text-purple-400 flex items-center gap-2">
                              <List size={18} /> Tier 5: Table / Spreadsheet View
                            </h5>
                            <span className="text-[10px] font-mono bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300 px-2.5 py-1 rounded-full font-bold border border-purple-200 dark:border-purple-800">
                              Sprint Planning & Backlog Grooming
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            High-density tabular grid view ideal for sprint planning and backlog grooming sessions. Enables instantaneous inline status edits directly inside cells without opening modals, alongside multi-column sorting and filtering.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Category 3: PMO AI Use Cases Studio */}
                  {activeCategory === 'pmo_ai' && (
                    <div className="space-y-6 max-w-4xl">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded-md uppercase tracking-wider">
                            Comprehensive Guide • 3. PMO AI Studio
                          </span>
                        </div>
                        <h4 className="text-xl font-black text-slate-900 dark:text-white font-display flex items-center gap-2 mt-1">
                          <Sparkles className="text-amber-500" size={24} /> PMO AI Use Cases Studio (5 Specialized Tools)
                        </h4>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                          <strong>PMO AI Studio (PM_AI_UC)</strong> automates repetitive administrative and strategic PM tasks. Each tool integrates directly with the live board database, allowing you to instantly convert AI-generated plans into active sprint cards.
                        </p>
                      </div>

                      <div className="space-y-5">
                        {/* Tool 1 */}
                        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-5 bg-white dark:bg-slate-800 space-y-3">
                          <div className="flex items-center justify-between">
                            <h5 className="text-sm font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
                              <FileText size={18} /> 1. Minutes of Meeting & Action Item Extractor (MoM)
                            </h5>
                            <span className="text-[10px] font-mono bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded font-bold">
                              Tool 1 • NLP Extraction
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            <strong>Workflow:</strong> Paste raw meeting notes, voice transcripts from Zoom/Teams/Meet, or bullet points into the prompt area. Click <em>"Generate Meeting Minutes"</em>.
                          </p>
                          <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl text-xs text-slate-600 dark:text-slate-300 space-y-2">
                            <div className="font-semibold text-slate-900 dark:text-white">What AI Generates:</div>
                            <ul className="list-disc list-inside space-y-1 text-slate-500 dark:text-slate-400 pl-2">
                              <li><strong>Executive Summary:</strong> High-level recap of meeting objectives and discussion points.</li>
                              <li><strong>Key Decisions Catalog:</strong> Explicit record of architectural, scope, or deadline agreements.</li>
                              <li><strong>Action Items Table:</strong> Extracted deliverables with auto-assigned owner, priority (P0/P1/P2), and target due dates.</li>
                            </ul>
                            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-indigo-600 dark:text-indigo-400 font-bold flex items-center gap-1.5">
                              <Zap size={14} /> 1-Click Card Import: Select action items using checkboxes and click "Import Selected as Cards" to automatically create tasks on your active board!
                            </div>
                          </div>
                        </div>

                        {/* Tool 2 */}
                        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-5 bg-white dark:bg-slate-800 space-y-3">
                          <div className="flex items-center justify-between">
                            <h5 className="text-sm font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
                              <Layers size={18} /> 2. WBS & Project Plan Decomposer
                            </h5>
                            <span className="text-[10px] font-mono bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded font-bold">
                              Tool 2 • Scope Breakdown
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            <strong>Workflow:</strong> Enter a project scope statement or feature description. The AI creates a structured <strong>Work Breakdown Structure (WBS)</strong> tree decomposed from Epics down to Work Packages and actionable tasks.
                          </p>
                          <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
                            <div className="font-semibold text-slate-900 dark:text-white">Automated Estimates & Roles:</div>
                            <p className="text-slate-500 dark:text-slate-400">Each decomposed package is auto-assigned recommended Fibonacci Story Points (1, 2, 3, 5, 8), difficulty level (Easy/Medium/Hard), and preliminary RACI roles. Click <em>"Import WBS to Backlog"</em> to insert all items into your Backlog column.</p>
                          </div>
                        </div>

                        {/* Tool 3 */}
                        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-5 bg-white dark:bg-slate-800 space-y-3">
                          <div className="flex items-center justify-between">
                            <h5 className="text-sm font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
                              <FileCheck size={18} /> 3. Statement of Requirements (SOR / PRD Generator)
                            </h5>
                            <span className="text-[10px] font-mono bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded font-bold">
                              Tool 3 • Requirements
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            Generates formal Product Requirements Documents (PRD / SOR) containing Functional Requirements (FR), Non-Functional Requirements (NFR), Security & Compliance requirements, and <strong>Gherkin BDD Scenarios</strong>. Documents can be saved directly to the SpecDev Center.
                          </p>
                        </div>

                        {/* Tool 4 */}
                        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-5 bg-white dark:bg-slate-800 space-y-3">
                          <div className="flex items-center justify-between">
                            <h5 className="text-sm font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
                              <BarChart3 size={18} /> 4. Weekly Executive Status Report
                            </h5>
                            <span className="text-[10px] font-mono bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded font-bold">
                              Tool 4 • Executive RAG
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            Analyzes live board data (completed Story Points, blocked tasks, WIP bottlenecks, member workload) and produces an executive status summary with <strong>RAG (Red-Amber-Green)</strong> health scoring and actionable risk mitigations.
                          </p>
                        </div>

                        {/* Tool 5 */}
                        <div className="border border-indigo-200 dark:border-indigo-800 rounded-2xl p-5 bg-gradient-to-br from-indigo-900 to-slate-900 text-white space-y-3 shadow-md">
                          <div className="flex items-center justify-between">
                            <h5 className="text-sm font-bold text-white font-display flex items-center gap-2">
                              <Sparkles size={18} className="text-amber-400" /> 5. Master Document Compiler
                            </h5>
                            <span className="text-[10px] font-mono bg-indigo-700 px-2.5 py-1 rounded-full text-indigo-100 font-bold">
                              Tool 5 • Unified Dossier
                            </span>
                          </div>
                          <p className="text-xs text-indigo-200 leading-relaxed">
                            Compiles all project modules (Roadmap Overview, WBS hierarchy, SOR specifications, and Weekly Status Reports) into a single, cohesive executive project dossier ready for stakeholder distribution or compliance audit.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Category 4: Kanban & WIP */}
                  {activeCategory === 'kanban' && (
                    <div className="space-y-6 max-w-4xl">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded-md uppercase tracking-wider">
                            Comprehensive Guide • 4. Kanban & Flow Control
                          </span>
                        </div>
                        <h4 className="text-xl font-black text-slate-900 dark:text-white font-display flex items-center gap-2 mt-1">
                          <Kanban className="text-amber-600" size={24} /> Kanban Board & Flow Control (WIP Limits)
                        </h4>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                          Visual work-in-progress control designed to optimize team flow, eliminate multitasking, and maintain sprint momentum based on <strong>Little's Law</strong> (<code className="font-mono bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded text-amber-600">WIP = Throughput × Lead Time</code>).
                        </p>
                      </div>

                      <div className="space-y-4">
                        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-5 bg-white dark:bg-slate-800 space-y-3">
                          <h5 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <SlidersHorizontal size={18} className="text-indigo-600" /> Work In Progress (WIP) Limits
                          </h5>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            <strong>Why WIP Limits Matter:</strong> Excess parallel tasks cause context-switching and delayed releases. SmartPM lets you cap the maximum active cards allowed in any column.
                          </p>
                          <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl text-xs text-slate-600 dark:text-slate-400 space-y-2">
                            <div><strong>How to Configure:</strong> Click the gear (Settings) icon on any column header (e.g., <em>In Progress</em> or <em>Review</em>) and set a numerical limit (e.g., <code>3</code> or <code>5</code>).</div>
                            <div><strong>Visual Breach Alert:</strong> When active cards exceed the limit, the column header counter immediately turns red (e.g., <span className="text-red-500 font-bold">5 / 3 (WIP Limit Exceeded!)</span>) signaling the team to finish existing work before pulling new tasks.</div>
                          </div>
                        </div>

                        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-5 bg-white dark:bg-slate-800 space-y-3">
                          <h5 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <Search size={18} className="text-indigo-600" /> Multi-Criteria Filter Bar
                          </h5>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            Filter the active board instantly using the top control bar:
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-400">
                            <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl">
                              <strong>Team Member:</strong> Show only cards assigned to or owned by a specific member.
                            </div>
                            <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl">
                              <strong>Strategic Stream:</strong> Filter by work stream (e.g., <em>Architecture</em>, <em>Core Backend</em>, <em>Security</em>).
                            </div>
                            <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl">
                              <strong>Difficulty Level:</strong> Focus on Easy, Medium, or Hard tasks.
                            </div>
                            <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl">
                              <strong>Keywords & Tags:</strong> Search by title, DoD criteria, or tags like #API, #Auth, #Bug.
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Category 5: Table View */}
                  {activeCategory === 'tableview' && (
                    <div className="space-y-6 max-w-4xl">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono font-bold bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 px-2 py-0.5 rounded-md uppercase tracking-wider">
                            Comprehensive Guide • 5. Table Spreadsheet View
                          </span>
                        </div>
                        <h4 className="text-xl font-black text-slate-900 dark:text-white font-display flex items-center gap-2 mt-1">
                          <List className="text-purple-600" size={24} /> Table & Spreadsheet Grid View
                        </h4>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                          For managing dozens of cards quickly, the <strong>Table View</strong> provides a high-density spreadsheet experience with instant inline status edits.
                        </p>
                      </div>

                      <div className="space-y-4">
                        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-5 bg-white dark:bg-slate-800 space-y-3">
                          <h5 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <MousePointerClick size={18} className="text-indigo-600" /> Inline Status Changes & Cell Editing
                          </h5>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            Click directly on any task's status cell to switch it from Backlog to In Progress, Review, or Done instantly. Click any card title to open the comprehensive modal editor.
                          </p>
                        </div>

                        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-5 bg-white dark:bg-slate-800 space-y-3">
                          <h5 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <Sliders size={18} className="text-indigo-600" /> Multi-Column Sorting & Filtering
                          </h5>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            Click column headers to sort ascending or descending by Story Points, Due Date, Title, or Difficulty. Group rows dynamically by Sprint, Epic, Status, Priority, or Owner.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Category 6: Task Cards */}
                  {activeCategory === 'cards' && (
                    <div className="space-y-6 max-w-4xl">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-md uppercase tracking-wider">
                            Comprehensive Guide • 6. Task Cards & Modals
                          </span>
                        </div>
                        <h4 className="text-xl font-black text-slate-900 dark:text-white font-display flex items-center gap-2 mt-1">
                          <ListTodo className="text-indigo-600" size={24} /> Task Cards & Interactive Detail Modal
                        </h4>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                          Each task card is an autonomous work package with rich metadata, verification checklists, and RACI accountability.
                        </p>
                      </div>

                      <div className="space-y-4">
                        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-5 bg-white dark:bg-slate-800 space-y-3">
                          <h5 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <CheckCircle2 size={18} className="text-indigo-600" /> Key Card Attributes
                          </h5>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-400">
                            <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl space-y-1">
                              <strong className="text-slate-900 dark:text-white font-semibold block">Story Points (SP):</strong>
                              Fibonacci estimation scale (1, 2, 3, 5, 8) quantifying complexity and effort.
                            </div>
                            <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl space-y-1">
                              <strong className="text-slate-900 dark:text-white font-semibold block">Difficulty Badge:</strong>
                              Easy, Medium, or Hard indicator used across analytic distribution charts.
                            </div>
                            <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl space-y-1">
                              <strong className="text-slate-900 dark:text-white font-semibold block">Due Date & Overdue Indicator:</strong>
                              Target delivery date with automatic red highlighting for overdue tasks.
                            </div>
                            <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl space-y-1">
                              <strong className="text-slate-900 dark:text-white font-semibold block">Definition of Done (DoD):</strong>
                              Explicit acceptance criteria that must be satisfied before moving to Done.
                            </div>
                          </div>
                        </div>

                        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-5 bg-white dark:bg-slate-800 space-y-3">
                          <h5 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <Sparkles size={18} className="text-amber-500" /> AI Card Actions
                          </h5>
                          <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl text-xs text-slate-600 dark:text-slate-400 space-y-2">
                            <div><strong>AI Subtask Breakdown:</strong> In the card modal, click <em>"AI Breakdown"</em> to decompose the task into a structured subtask checklist.</div>
                            <div><strong>AI Scope Validation:</strong> Evaluates whether the card description and DoD are sufficiently detailed to prevent development bottlenecks.</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Category 7: SpecDev Center */}
                  {activeCategory === 'specdev' && (
                    <div className="space-y-6 max-w-4xl">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-md uppercase tracking-wider">
                            Comprehensive Guide • 7. SpecDev & BDD
                          </span>
                        </div>
                        <h4 className="text-xl font-black text-slate-900 dark:text-white font-display flex items-center gap-2 mt-1">
                          <FileCode2 className="text-emerald-600" size={24} /> SpecDev Center & Gherkin BDD Scenarios
                        </h4>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                          SpecDev establishes clear technical specifications before writing code, preventing miscommunication and rework through <strong>Specification-Driven Development</strong>.
                        </p>
                      </div>

                      <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-5 bg-white dark:bg-slate-800 space-y-3">
                        <h5 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <LayoutGrid size={18} className="text-emerald-600" /> 3-Pane Interactive SpecDev Workspace
                        </h5>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600 dark:text-slate-400">
                          <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl space-y-1">
                            <strong className="text-slate-800 dark:text-slate-200 font-semibold block">1. Spec Catalog:</strong>
                            Filter specifications by Status (Draft, In Review, Approved, In Progress, Deprecated) and Category (Functional, Technical, Architecture, API, Security).
                          </div>
                          <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl space-y-1">
                            <strong className="text-slate-800 dark:text-slate-200 font-semibold block">2. Versioned Specs:</strong>
                            Semantic versioning (v1.0.0, v1.1.0) with changelogs, architecture diagrams, and REST API routes.
                          </div>
                          <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl space-y-1">
                            <strong className="text-slate-800 dark:text-slate-200 font-semibold block">3. Gherkin Scenarios:</strong>
                            Structured Given-When-Then test cases with pass/fail status and 1-click conversion to active Kanban cards.
                          </div>
                        </div>
                      </div>

                      <div className="p-5 bg-slate-900 text-white rounded-2xl space-y-3">
                        <div className="flex items-center justify-between">
                          <h5 className="text-xs font-bold text-indigo-300 font-mono flex items-center gap-2">
                            <Code size={16} /> Gherkin BDD Acceptance Test Example
                          </h5>
                          <button
                            onClick={() => copyToClipboard(`Feature: PMO AI WBS Import to Kanban
  Scenario: User decomposes project scope into Backlog cards
    Given the user has opened the PM_AI_UC Studio
    When they enter a project scope statement and click "Generate WBS"
    Then the AI generates structured work packages with Story Points and RACI roles
    And clicking "Import All as Backlog Cards" creates active cards on the board`, 'gherkin')}
                            className="flex items-center gap-1 text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                          >
                            {copiedKey === 'gherkin' ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                            <span>{copiedKey === 'gherkin' ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                        <pre className="p-3 bg-slate-950 text-emerald-400 font-mono text-xs rounded-xl overflow-x-auto">
{`Feature: PMO AI WBS Import to Kanban
  Scenario: User decomposes project scope into Backlog cards
    Given the user has opened the PM_AI_UC Studio
    When they enter a project scope statement and click "Generate WBS"
    Then the AI generates structured work packages with Story Points and RACI roles
    And clicking "Import All as Backlog Cards" creates active cards on the board`}
                        </pre>
                      </div>
                    </div>
                  )}

                  {/* Category 8: RACI Matrix */}
                  {activeCategory === 'raci' && (
                    <div className="space-y-6 max-w-4xl">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono font-bold bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 px-2 py-0.5 rounded-md uppercase tracking-wider">
                            Comprehensive Guide • 8. RACI Governance
                          </span>
                        </div>
                        <h4 className="text-xl font-black text-slate-900 dark:text-white font-display flex items-center gap-2 mt-1">
                          <Users className="text-violet-600" size={24} /> RACI Matrix & Team Accountability Model
                        </h4>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                          The RACI matrix eliminates role ambiguity, prevents dropped handoffs, and streamlines decision-making by explicitly assigning four distinct roles for every task:
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-5 bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 rounded-2xl space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="w-8 h-8 rounded-xl bg-indigo-600 text-white font-black text-xs flex items-center justify-center font-mono shadow-xs">R</span>
                            <h5 className="text-sm font-bold text-slate-900 dark:text-white">Responsible (The Doers)</h5>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            The engineers, designers, or writers who actively build the deliverables, author code, or create technical artifacts. Multiple contributors can be assigned to 'R'.
                          </p>
                        </div>

                        <div className="p-5 bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-2xl space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="w-8 h-8 rounded-xl bg-amber-600 text-white font-black text-xs flex items-center justify-center font-mono shadow-xs">A</span>
                            <h5 className="text-sm font-bold text-slate-900 dark:text-white">Accountable (The Owner)</h5>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            The single individual with ultimate decision-making authority and quality sign-off. <strong>Golden Rule:</strong> There must be exactly <strong>one 'A'</strong> per task to ensure unambiguous ownership.
                          </p>
                        </div>

                        <div className="p-5 bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 rounded-2xl space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="w-8 h-8 rounded-xl bg-blue-600 text-white font-black text-xs flex items-center justify-center font-mono shadow-xs">C</span>
                            <h5 className="text-sm font-bold text-slate-900 dark:text-white">Consulted (Subject Matter Experts)</h5>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            Specialists (e.g., Security Engineers, Cloud Architects, Legal & Compliance) who provide essential two-way input and architectural reviews prior to completion.
                          </p>
                        </div>

                        <div className="p-5 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-2xl space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="w-8 h-8 rounded-xl bg-slate-600 text-white font-black text-xs flex items-center justify-center font-mono shadow-xs">I</span>
                            <h5 className="text-sm font-bold text-slate-900 dark:text-white">Informed (Stakeholders)</h5>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            Stakeholders, Product Leaders, and client representatives who receive one-way progress notifications and release announcements upon milestone completion.
                          </p>
                        </div>
                      </div>

                      <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-5 bg-white dark:bg-slate-800 space-y-3">
                        <h5 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <UserCheck size={18} className="text-indigo-600" /> Managing RACI in SmartPM
                        </h5>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          Open any task card modal to modify RACI role assignments via dropdown select menus. In the <strong>Program Overview</strong>, view cross-project RACI heatmaps to verify balanced stakeholder engagement and detect bottlenecks.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Category 9: Webhook Hub */}
                  {activeCategory === 'hub' && (
                    <div className="space-y-6 max-w-4xl">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded-md uppercase tracking-wider">
                            Comprehensive Guide • 9. Webhooks & CI/CD
                          </span>
                        </div>
                        <h4 className="text-xl font-black text-slate-900 dark:text-white font-display flex items-center gap-2 mt-1">
                          <Webhook className="text-slate-700 dark:text-slate-300" size={24} /> Webhook Automation Hub & CI/CD Pipelines
                        </h4>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                          Synchronize your development lifecycle with SmartPM. Automatically transition sprint cards, trigger build alerts, and log commit history via webhook integrations with GitHub, GitLab, Jira, and Jenkins.
                        </p>
                      </div>

                      <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-5 bg-white dark:bg-slate-800 space-y-3">
                        <h5 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <Zap size={18} className="text-amber-500" /> Automated Workflow Triggers:
                        </h5>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600 dark:text-slate-400">
                          <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl space-y-1">
                            <strong className="text-slate-900 dark:text-white font-semibold block">PR Merged → Done:</strong>
                            When a Pull Request with title containing <code>SP-XXX</code> or <code>[GOV-001]</code> is merged, the corresponding card is automatically transitioned to <em>Done</em>.
                          </div>
                          <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl space-y-1">
                            <strong className="text-slate-900 dark:text-white font-semibold block">CI Failure → Blocked:</strong>
                            If automated test suites or pipeline builds fail, the card is immediately flagged as <em>Blocked</em> with diagnostic logs appended.
                          </div>
                          <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl space-y-1">
                            <strong className="text-slate-900 dark:text-white font-semibold block">Commit Timeline:</strong>
                            Every commit referencing a task key appends a clickable timestamped event to the card's activity history.
                          </div>
                        </div>
                      </div>

                      <div className="p-5 bg-slate-900 text-white rounded-2xl space-y-3">
                        <div className="flex items-center justify-between">
                          <h5 className="text-xs font-bold text-indigo-300 font-mono">Sample Webhook Ingestion Payload (POST /api/v1/webhooks/github)</h5>
                          <button
                            onClick={() => copyToClipboard(`{
  "event": "pull_request",
  "action": "closed",
  "pull_request": {
    "merged": true,
    "title": "feat(auth): [GOV-001] Implement Multi-Factor Authentication",
    "html_url": "https://github.com/org/repo/pull/142",
    "user": { "login": "developer-alex" }
  }
}`, 'webhook')}
                            className="flex items-center gap-1 text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                          >
                            {copiedKey === 'webhook' ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                            <span>{copiedKey === 'webhook' ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                        <pre className="p-3 bg-slate-950 text-indigo-300 font-mono text-xs rounded-xl overflow-x-auto">
{`{
  "event": "pull_request",
  "action": "closed",
  "pull_request": {
    "merged": true,
    "title": "feat(auth): [GOV-001] Implement Multi-Factor Authentication",
    "html_url": "https://github.com/org/repo/pull/142",
    "user": { "login": "developer-alex" }
  }
}`}
                        </pre>
                      </div>
                    </div>
                  )}

                  {/* Category 10: Analytics */}
                  {activeCategory === 'analytics' && (
                    <div className="space-y-6 max-w-4xl">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-md uppercase tracking-wider">
                            Comprehensive Guide • 10. Analytics & Reports
                          </span>
                        </div>
                        <h4 className="text-xl font-black text-slate-900 dark:text-white font-display flex items-center gap-2 mt-1">
                          <BarChart3 className="text-emerald-600" size={24} /> Operational Analytics & AI Sprint Reports
                        </h4>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                          Monitor delivery velocity, forecast sprint completion trajectories, and produce boardroom-ready executive health reports with a single click.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl space-y-2">
                          <div className="flex items-center gap-2 text-emerald-600 font-bold text-sm">
                            <TrendingUp size={18} /> Sprint Burndown Trajectory
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            Compares ideal linear burn against actual Story Points completed day-by-day. Automatically recalculates predicted completion dates based on current team velocity.
                          </p>
                        </div>

                        <div className="p-5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl space-y-2">
                          <div className="flex items-center gap-2 text-indigo-600 font-bold text-sm">
                            <Sparkles size={18} /> AI Sprint Executive Synthesis
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            Click <em>"Sprint Report"</em> to generate an immediate synthesis of achieved goals, bottlenecks, and recommendations. In fallback mode, the deterministic engine computes accurate statistics locally.
                          </p>
                        </div>
                      </div>

                      <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-5 bg-white dark:bg-slate-800 space-y-3">
                        <h5 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <PieChart size={18} className="text-indigo-600" /> Workload Complexity & Bottleneck Detection
                        </h5>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          Visual distribution charts break down backlog complexity into Easy, Medium, and Hard tasks. Automated alerts flag cards remaining in In Progress or Review columns beyond historical cycle times.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Category 11: Copilot & Fallback */}
                  {activeCategory === 'copilot' && (
                    <div className="space-y-6 max-w-4xl">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-md uppercase tracking-wider">
                            Comprehensive Guide • 11. AI Copilot
                          </span>
                        </div>
                        <h4 className="text-xl font-black text-slate-900 dark:text-white font-display flex items-center gap-2 mt-1">
                          <Cpu className="text-indigo-600" size={24} /> SmartPM Copilot & Resilient Fallback Engine
                        </h4>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                          Your intelligent agile assistant available 24/7 via the floating bot icon in the bottom right corner of the workspace.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl space-y-2">
                          <h5 className="text-sm font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                            <Sparkles size={16} /> PM Methodology Advisor
                          </h5>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            Ask anything about Agile, Scrum ceremonies, Kanban WIP tuning, EVM calculations (CPI, SPI), OKRs, MoSCoW prioritization, or Gherkin syntax.
                          </p>
                        </div>

                        <div className="p-5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl space-y-2">
                          <h5 className="text-sm font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                            <Layers size={16} /> Context-Aware Board Assistant
                          </h5>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            Copilot automatically reads your active board name, column counts, total story points, and RACI distributions to provide accurate project-specific guidance.
                          </p>
                        </div>
                      </div>

                      <div className="border border-emerald-200 dark:border-emerald-800/60 rounded-2xl p-5 bg-emerald-50/50 dark:bg-emerald-950/20 space-y-3">
                        <h5 className="text-sm font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                          <ShieldCheck size={18} className="text-emerald-600" /> Zero-Downtime Deterministic Fallback Engine
                        </h5>
                        <p className="text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
                          If external Gemini AI services experience quota exhaustion or network timeouts, SmartPM seamlessly engages its internal deterministic analytical engine. You will never experience broken interfaces or dead buttons.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Category 12: Import / Export */}
                  {activeCategory === 'importexport' && (
                    <div className="space-y-6 max-w-4xl">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded-md uppercase tracking-wider">
                            Comprehensive Guide • 12. Data Portability
                          </span>
                        </div>
                        <h4 className="text-xl font-black text-slate-900 dark:text-white font-display flex items-center gap-2 mt-1">
                          <Download className="text-indigo-600" size={24} /> Data Import, Export & Disaster Recovery
                        </h4>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                          Retain complete ownership of your project assets with versatile bulk ingestion and JSON/CSV backup tools.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl space-y-2">
                          <h5 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <Upload size={16} className="text-indigo-600" /> AI Bulk Backlog Ingestion
                          </h5>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            Paste raw lists, Jira CSV exports, or meeting transcripts into the Bulk Import modal. SmartPM parses tasks, estimates Story Points, and creates structured cards in your Backlog.
                          </p>
                        </div>

                        <div className="p-5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl space-y-2">
                          <h5 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <FileSpreadsheet size={16} className="text-emerald-600" /> JSON & CSV Project Snapshots
                          </h5>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            Export complete project databases—including boards, columns, cards, subtasks, RACI roles, and technical specs—for disaster recovery or offline spreadsheet analysis.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Category 13: Shortcuts */}
                  {activeCategory === 'shortcuts' && (
                    <div className="space-y-6 max-w-4xl">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-md uppercase tracking-wider">
                            Comprehensive Guide • 13. Productivity
                          </span>
                        </div>
                        <h4 className="text-xl font-black text-slate-900 dark:text-white font-display flex items-center gap-2 mt-1">
                          <Command className="text-indigo-600" size={24} /> UI Navigation & Productivity Tips
                        </h4>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                          Quick shortcuts and navigation tips to streamline your daily project management workflows:
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between">
                          <span className="text-slate-700 dark:text-slate-300 font-medium">Quick Add Task:</span>
                          <kbd className="px-2 py-1 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-indigo-600 font-mono font-bold">+ Add Task</kbd>
                        </div>
                        <div className="p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between">
                          <span className="text-slate-700 dark:text-slate-300 font-medium">Toggle Dark / Light Mode:</span>
                          <kbd className="px-2 py-1 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-indigo-600 font-mono font-bold">Sun / Moon Icon</kbd>
                        </div>
                        <div className="p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between">
                          <span className="text-slate-700 dark:text-slate-300 font-medium">Open Documentation:</span>
                          <kbd className="px-2 py-1 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-indigo-600 font-mono font-bold">Help Center</kbd>
                        </div>
                        <div className="p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between">
                          <span className="text-slate-700 dark:text-slate-300 font-medium">Open PMO AI Studio:</span>
                          <kbd className="px-2 py-1 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-indigo-600 font-mono font-bold">PM_AI_UC Studio</kbd>
                        </div>
                        <div className="p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between">
                          <span className="text-slate-700 dark:text-slate-300 font-medium">Open SpecDev Center:</span>
                          <kbd className="px-2 py-1 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-indigo-600 font-mono font-bold">SpecDev Button</kbd>
                        </div>
                        <div className="p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between">
                          <span className="text-slate-700 dark:text-slate-300 font-medium">Open AI Copilot:</span>
                          <kbd className="px-2 py-1 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-indigo-600 font-mono font-bold">Bottom-Right Bot</kbd>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Category 14: Architecture */}
                  {activeCategory === 'architecture' && (
                    <div className="space-y-6 max-w-4xl">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded-md uppercase tracking-wider">
                            Comprehensive Guide • 14. Technical Stack
                          </span>
                        </div>
                        <h4 className="text-xl font-black text-slate-900 dark:text-white font-display flex items-center gap-2 mt-1">
                          <Terminal className="text-slate-700 dark:text-slate-300" size={24} /> Application Architecture & Code Scale (~15k LOC)
                        </h4>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                          SmartPM is built as a production-grade full-stack TypeScript application with over <strong>14,500+ lines of custom code</strong> structured across modular frontend components, backend REST APIs, and analytical engines.
                        </p>
                      </div>

                      <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden bg-white dark:bg-slate-800">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                            <tr>
                              <th className="p-3">Module Component</th>
                              <th className="p-3">File Path</th>
                              <th className="p-3">Lines of Code</th>
                              <th className="p-3">Primary Responsibility</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-300">
                            <tr>
                              <td className="p-3 font-semibold text-indigo-600 dark:text-indigo-400">Main Board Container</td>
                              <td className="p-3 font-mono text-[11px]">/src/components/Board.tsx</td>
                              <td className="p-3 font-mono font-bold">~4,480</td>
                              <td className="p-3">State management, drag-and-drop, tab views, filters, and modals.</td>
                            </tr>
                            <tr>
                              <td className="p-3 font-semibold text-indigo-600 dark:text-indigo-400">Backend Server & APIs</td>
                              <td className="p-3 font-mono text-[11px]">/server.ts & /src/server/db.ts</td>
                              <td className="p-3 font-mono font-bold">~2,100</td>
                              <td className="p-3">Express REST API endpoints, AI handlers, and persistence layer.</td>
                            </tr>
                            <tr>
                              <td className="p-3 font-semibold text-indigo-600 dark:text-indigo-400">Card Detail & Editor Modal</td>
                              <td className="p-3 font-mono text-[11px]">/src/components/CardModal.tsx</td>
                              <td className="p-3 font-mono font-bold">~1,530</td>
                              <td className="p-3">Full task editing, subtask checklists, and AI breakdown tools.</td>
                            </tr>
                            <tr>
                              <td className="p-3 font-semibold text-indigo-600 dark:text-indigo-400">Table & Grid View</td>
                              <td className="p-3 font-mono text-[11px]">/src/components/TableView.tsx</td>
                              <td className="p-3 font-mono font-bold">~1,108</td>
                              <td className="p-3">High-density spreadsheet layout with inline editing and sorting.</td>
                            </tr>
                            <tr>
                              <td className="p-3 font-semibold text-indigo-600 dark:text-indigo-400">PMO AI Toolkit Studio</td>
                              <td className="p-3 font-mono text-[11px]">/src/components/PmoAiToolkitModal.tsx</td>
                              <td className="p-3 font-mono font-bold">~950</td>
                              <td className="p-3">5 PMO AI automation tools (MoM, WBS, SOR, Status, Compiler).</td>
                            </tr>
                            <tr>
                              <td className="p-3 font-semibold text-indigo-600 dark:text-indigo-400">Program Overview</td>
                              <td className="p-3 font-mono text-[11px]">/src/components/ProgramOverview.tsx</td>
                              <td className="p-3 font-mono font-bold">~928</td>
                              <td className="p-3">Multi-project portfolio aggregation and capacity analytics.</td>
                            </tr>
                            <tr>
                              <td className="p-3 font-semibold text-indigo-600 dark:text-indigo-400">SpecDev Center</td>
                              <td className="p-3 font-mono text-[11px]">/src/components/SpecDevModal.tsx</td>
                              <td className="p-3 font-mono font-bold">~1,060</td>
                              <td className="p-3">Technical specification editor and Gherkin BDD scenarios.</td>
                            </tr>
                            <tr>
                              <td className="p-3 font-semibold text-indigo-600 dark:text-indigo-400">SmartPM Help Center</td>
                              <td className="p-3 font-mono text-[11px]">/src/components/HelpModal.tsx</td>
                              <td className="p-3 font-mono font-bold">~1,300</td>
                              <td className="p-3">Comprehensive searchable documentation and guides.</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
