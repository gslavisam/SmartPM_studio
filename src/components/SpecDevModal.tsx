import { useState, useEffect } from 'react';
import { SpecDocument, SpecScenario, Card, Board } from '../types.js';
import { 
  FileCode2, Sparkles, Plus, Trash2, Check, ChevronRight, History, GitBranch, X, Search,
  FileText, ShieldCheck, Link2, Cpu
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface SpecDevModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentProjectId: string;
  projectName?: string;
  currentBoardId?: string;
  boards: Board[];
  allCards: Card[];
  onRefreshCards?: () => void;
  onSelectCard?: (card: Card) => void;
}

export default function SpecDevModal({
  isOpen,
  onClose,
  currentProjectId,
  projectName = 'Main Project',
  currentBoardId,
  allCards,
  onRefreshCards,
  onSelectCard,
}: SpecDevModalProps) {
  const [specs, setSpecs] = useState<SpecDocument[]>([]);
  const [selectedSpec, setSelectedSpec] = useState<SpecDocument | null>(null);
  const [activeTab, setActiveTab] = useState<'spec' | 'gherkin' | 'cards'>('spec');

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiCategory, setAiCategory] = useState<'Functional' | 'Technical' | 'Architecture' | 'API' | 'Security'>('Functional');

  // Version bump state
  const [showVersionModal, setShowVersionModal] = useState(false);
  const [versionChangelog, setVersionChangelog] = useState('');

  // Editable state for selected spec
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState<SpecDocument['category']>('Functional');
  const [editStatus, setEditStatus] = useState<SpecDocument['status']>('Draft');
  const [editOverview, setEditOverview] = useState('');
  const [editTechnicalDetails, setEditTechnicalDetails] = useState('');
  const [scenarios, setScenarios] = useState<SpecScenario[]>([]);

  // New Scenario form state
  const [newScenarioTitle, setNewScenarioTitle] = useState('');
  const [newScenarioGiven, setNewScenarioGiven] = useState('');
  const [newScenarioWhen, setNewScenarioWhen] = useState('');
  const [newScenarioThen, setNewScenarioThen] = useState('');

  // Fetch specs on open or project change
  const fetchSpecs = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/specs?projectId=${currentProjectId}`);
      if (res.ok) {
        const data: SpecDocument[] = await res.json();
        setSpecs(data);
        if (data.length > 0 && !selectedSpec) {
          selectSpecItem(data[0]);
        }
      }
    } catch (err) {
      console.error('Error loading specifications:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchSpecs();
    }
  }, [isOpen, currentProjectId]);

  const selectSpecItem = (spec: SpecDocument) => {
    setSelectedSpec(spec);
    setEditTitle(spec.title);
    setEditCategory(spec.category);
    setEditStatus(spec.status);
    setEditOverview(spec.overview);
    setEditTechnicalDetails(spec.technicalDetails);
    setScenarios(spec.scenarios || []);
  };

  const handleSaveSpec = async () => {
    if (!selectedSpec) return;
    setIsSaving(true);
    try {
      const res = await fetch(`/api/specs/${selectedSpec.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editTitle,
          category: editCategory,
          status: editStatus,
          overview: editOverview,
          technicalDetails: editTechnicalDetails,
          scenarios
        })
      });

      if (res.ok) {
        const updated: SpecDocument = await res.json();
        setSpecs(prev => prev.map(s => s.id === updated.id ? updated : s));
        setSelectedSpec(updated);
      }
    } catch (err) {
      console.error('Error saving specification:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateNewSpec = async () => {
    try {
      const res = await fetch('/api/specs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: currentProjectId,
          boardId: currentBoardId,
          title: 'New Untitled Specification',
          code: `SPEC-${Math.floor(10 + Math.random() * 90)}`,
          category: 'Functional',
          status: 'Draft',
          overview: 'Enter description of goals and user requirements...',
          technicalDetails: 'Enter architecture, REST API routes, and database schema...',
          author: 'Slaviša G.'
        })
      });

      if (res.ok) {
        const newSpec: SpecDocument = await res.json();
        setSpecs(prev => [newSpec, ...prev]);
        selectSpecItem(newSpec);
      }
    } catch (err) {
      console.error('Error creating specification:', err);
    }
  };

  const handleBumpVersion = async () => {
    if (!selectedSpec || !versionChangelog.trim()) return;
    try {
      const vCount = selectedSpec.versions ? selectedSpec.versions.length : 1;
      const newVerNum = `v1.${vCount}.0`;

      const res = await fetch(`/api/specs/${selectedSpec.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bumpVersion: true,
          newVersion: newVerNum,
          changelog: versionChangelog,
          overview: editOverview,
          author: 'Slaviša G.'
        })
      });

      if (res.ok) {
        const updated: SpecDocument = await res.json();
        setSpecs(prev => prev.map(s => s.id === updated.id ? updated : s));
        setSelectedSpec(updated);
        setShowVersionModal(false);
        setVersionChangelog('');
      }
    } catch (err) {
      console.error('Error versioning specification:', err);
    }
  };

  const handleAddScenario = () => {
    if (!newScenarioTitle.trim() || !newScenarioGiven.trim() || !selectedSpec) return;
    const newSc: SpecScenario = {
      id: `sc_${Date.now()}`,
      title: newScenarioTitle,
      feature: editTitle,
      given: newScenarioGiven,
      when: newScenarioWhen,
      then: newScenarioThen,
      status: 'Pending'
    };

    const updatedScenarios = [...scenarios, newSc];
    setScenarios(updatedScenarios);
    setNewScenarioTitle('');
    setNewScenarioGiven('');
    setNewScenarioWhen('');
    setNewScenarioThen('');

    // Trigger silent auto save for scenario addition
    fetch(`/api/specs/${selectedSpec.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scenarios: updatedScenarios })
    });
  };

  const handleDeleteScenario = (scId: string) => {
    if (!selectedSpec) return;
    const updated = scenarios.filter(s => s.id !== scId);
    setScenarios(updated);
    fetch(`/api/specs/${selectedSpec.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scenarios: updated })
    });
  };

  const handleUpdateScenarioStatus = (scId: string, status: SpecScenario['status']) => {
    if (!selectedSpec) return;
    const updated = scenarios.map(s => s.id === scId ? { ...s, status } : s);
    setScenarios(updated);
    fetch(`/api/specs/${selectedSpec.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scenarios: updated })
    });
  };

  // AI Generation function
  const handleAiGenerateSpec = async () => {
    if (!aiPrompt.trim()) return;
    setIsAiGenerating(true);
    try {
      const res = await fetch('/api/ai/spec-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: aiPrompt,
          projectName,
          category: aiCategory
        })
      });

      if (res.ok) {
        const data = await res.json();
        // Create new Spec with AI data
        const saveRes = await fetch('/api/specs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            projectId: currentProjectId,
            boardId: currentBoardId,
            title: data.title,
            code: data.code,
            category: data.category || aiCategory,
            status: 'Draft',
            overview: data.overview,
            technicalDetails: data.technicalDetails,
            author: 'AI SmartPM Architect'
          })
        });

        if (saveRes.ok) {
          const newSpec: SpecDocument = await saveRes.json();
          // Update with scenarios if any
          if (data.scenarios && Array.isArray(data.scenarios)) {
            newSpec.scenarios = data.scenarios.map((sc: any, idx: number) => ({
              id: `sc_ai_${Date.now()}_${idx}`,
              title: sc.title || `Test Scenario ${idx + 1}`,
              feature: sc.feature || data.title,
              given: sc.given || '',
              when: sc.when || '',
              then: sc.then || '',
              status: 'Pending'
            }));

            await fetch(`/api/specs/${newSpec.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ scenarios: newSpec.scenarios })
            });
          }

          setSpecs(prev => [newSpec, ...prev]);
          selectSpecItem(newSpec);
          setShowAiModal(false);
          setAiPrompt('');
        }
      }
    } catch (err) {
      console.error('Error AI generating specification:', err);
    } finally {
      setIsAiGenerating(false);
    }
  };

  // AI Convert Spec to Sprint Cards
  const handleAiGenerateCards = async () => {
    if (!selectedSpec || !currentBoardId) return;
    setIsLoading(true);
    try {
      const res = await fetch('/api/ai/spec-to-cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          specId: selectedSpec.id,
          boardId: currentBoardId
        })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.spec) {
          setSelectedSpec(data.spec);
          setSpecs(prev => prev.map(s => s.id === data.spec.id ? data.spec : s));
        }
        if (onRefreshCards) onRefreshCards();
      }
    } catch (err) {
      console.error('Error creating cards from specification:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Filter specs
  const filteredSpecs = specs.filter(s => {
    const matchesSearch = s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          s.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          s.overview.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || s.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || s.category === categoryFilter;
    return matchesSearch && matchesStatus && matchesCategory;
  });

  if (!isOpen) return null;

  // Linked cards details
  const linkedCards = selectedSpec ? allCards.filter(c => selectedSpec.linkedCardIds?.includes(c.id)) : [];
  const completedCardsCount = linkedCards.filter(c => c.progress === 100).length;
  const cardsProgressPercent = linkedCards.length > 0 ? Math.round((completedCardsCount / linkedCards.length) * 100) : 0;

  // Scenario pass rate
  const passedScenariosCount = scenarios.filter(s => s.status === 'Passed').length;
  const scenariosPassPercent = scenarios.length > 0 ? Math.round((passedScenariosCount / scenarios.length) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-md overflow-hidden font-sans">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 15 }}
        className="w-full max-w-7xl h-[92vh] bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Top Header */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-4 border-b border-indigo-900/60 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center shadow-md shadow-indigo-900/50">
              <FileCode2 size={22} className="text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-base sm:text-lg font-display tracking-tight text-white">SpecDev Center</h2>
                <span className="text-[10px] font-mono font-bold bg-indigo-900 text-indigo-200 px-2 py-0.5 rounded border border-indigo-700 uppercase">
                  Specification-Driven Development
                </span>
              </div>
              <p className="text-xs text-indigo-200">
                Project: <strong className="text-white">{projectName}</strong> • Versioned Specs, Gherkin Scenarios & AI Sync
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowAiModal(true)}
              className="bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold py-2 px-3.5 rounded-xl flex items-center gap-1.5 shadow-md transition-all cursor-pointer border border-indigo-400/30"
            >
              <Sparkles size={15} className="text-amber-300" />
              <span>AI Generate Spec</span>
            </button>
            <button
              onClick={handleCreateNewSpec}
              className="bg-white/10 hover:bg-white/20 text-white text-xs font-semibold py-2 px-3 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer border border-white/10"
            >
              <Plus size={16} />
              <span>New Specification</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer ml-1"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Modal Main Split View (Sidebar + Editor) */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Sidebar (Spec List) */}
          <div className="w-80 sm:w-96 border-r border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 flex flex-col shrink-0">
            {/* Search and Filters */}
            <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-2">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search specs (code, title)..."
                  className="w-full text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 text-slate-700 dark:text-slate-300 font-medium"
                >
                  <option value="all">All Statuses</option>
                  <option value="Draft">Draft</option>
                  <option value="In Review">In Review</option>
                  <option value="Approved">Approved</option>
                  <option value="In Implementation">In Implementation</option>
                  <option value="Deprecated">Deprecated</option>
                </select>

                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 text-slate-700 dark:text-slate-300 font-medium"
                >
                  <option value="all">All Categories</option>
                  <option value="Functional">Functional</option>
                  <option value="Technical">Technical</option>
                  <option value="Architecture">Architecture</option>
                  <option value="API">API</option>
                  <option value="Security">Security</option>
                </select>
              </div>
            </div>

            {/* Spec Cards List */}
            <div className="flex-1 overflow-y-auto p-2 space-y-2">
              {isLoading ? (
                <div className="p-8 text-center text-xs text-slate-400 animate-pulse">
                  Loading project specifications...
                </div>
              ) : filteredSpecs.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400 italic">
                  No specifications found. Click "+ New Specification" or use AI.
                </div>
              ) : (
                filteredSpecs.map(spec => {
                  const isSelected = selectedSpec?.id === spec.id;
                  const scCount = spec.scenarios?.length || 0;
                  const cardCount = spec.linkedCardIds?.length || 0;

                  return (
                    <div
                      key={spec.id}
                      onClick={() => selectSpecItem(spec)}
                      className={`p-3 rounded-xl border cursor-pointer transition-all select-none ${
                        isSelected
                          ? 'bg-indigo-50 dark:bg-indigo-950/70 border-indigo-400 dark:border-indigo-600 shadow-sm'
                          : 'bg-white dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900/80 text-indigo-800 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-700">
                          {spec.code}
                        </span>
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                          spec.status === 'Approved' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-400' :
                          spec.status === 'In Implementation' ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-400' :
                          spec.status === 'In Review' ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-400' :
                          'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                        }`}>
                          {spec.status}
                        </span>
                      </div>

                      <h4 className="font-bold text-xs text-slate-900 dark:text-white line-clamp-1 mb-1">
                        {spec.title}
                      </h4>

                      <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 mt-2 pt-2 border-t border-slate-100 dark:border-slate-700/50">
                        <span className="flex items-center gap-1 font-mono">
                          <GitBranch size={11} className="text-indigo-500" />
                          {spec.currentVersion || 'v1.0.0'}
                        </span>
                        <div className="flex items-center gap-2">
                          <span title="Gherkin Scenarios">🧪 {scCount}</span>
                          <span title="Linked Kanban Cards">🔗 {cardCount}</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Editor Content */}
          <div className="flex-1 flex flex-col bg-white dark:bg-slate-900 overflow-hidden">
            {selectedSpec ? (
              <>
                {/* Selected Spec Sub-Header */}
                <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3 shrink-0 bg-slate-50/30 dark:bg-slate-800/20">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 flex-1 min-w-0 sm:min-w-[260px]">
                      <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-indigo-600 text-white shadow-xs shrink-0">
                        {selectedSpec.code}
                      </span>
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="flex-1 min-w-0 font-bold text-base sm:text-lg text-slate-900 dark:text-white bg-transparent border-b border-transparent hover:border-slate-300 focus:border-indigo-500 focus:outline-none px-1 py-0.5 transition-colors"
                        placeholder="Specification title..."
                      />
                    </div>

                    {/* Metadata Badges & Version Bump Button */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value as any)}
                        className="text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-slate-700 dark:text-slate-200"
                      >
                        <option value="Functional">Category: Functional</option>
                        <option value="Technical">Category: Technical</option>
                        <option value="Architecture">Category: Architecture</option>
                        <option value="API">Category: API</option>
                        <option value="Security">Category: Security</option>
                      </select>

                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as any)}
                        className="text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-indigo-600 dark:text-indigo-400"
                      >
                        <option value="Draft">Status: Draft</option>
                        <option value="In Review">Status: In Review</option>
                        <option value="Approved">Status: Approved</option>
                        <option value="In Implementation">Status: In Implementation</option>
                        <option value="Deprecated">Status: Deprecated</option>
                      </select>

                      {/* Version Selector Dropdown */}
                      <button
                        onClick={() => setShowVersionModal(true)}
                        className="text-xs font-mono font-bold bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900 px-2.5 py-1 rounded-lg border border-indigo-200 dark:border-indigo-800 flex items-center gap-1 transition-colors cursor-pointer"
                        title="Versioning and History"
                      >
                        <History size={13} />
                        <span>{selectedSpec.currentVersion || 'v1.0.0'}</span>
                        <span className="text-[10px] text-indigo-500 ml-0.5">({selectedSpec.versions?.length || 1})</span>
                      </button>

                      <button
                        onClick={handleSaveSpec}
                        disabled={isSaving}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all cursor-pointer shadow-xs disabled:opacity-50"
                      >
                        <Check size={14} />
                        <span>{isSaving ? 'Saving...' : 'Save changes'}</span>
                      </button>
                    </div>
                  </div>

                  {/* 3-Part Navigation Tabs */}
                  <div className="flex border-b border-slate-200 dark:border-slate-700 gap-6 text-xs font-bold">
                    <button
                      onClick={() => setActiveTab('spec')}
                      className={`pb-2.5 flex items-center gap-2 border-b-2 cursor-pointer transition-colors ${
                        activeTab === 'spec'
                          ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                          : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      <FileText size={16} />
                      <span>Part 1: Specification & Architecture</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('gherkin')}
                      className={`pb-2.5 flex items-center gap-2 border-b-2 cursor-pointer transition-colors ${
                        activeTab === 'gherkin'
                          ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                          : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      <ShieldCheck size={16} />
                      <span>Part 2: Gherkin Acceptance Criteria ({scenarios.length})</span>
                      {scenarios.length > 0 && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-400">
                          {scenariosPassPercent}% Passed
                        </span>
                      )}
                    </button>

                    <button
                      onClick={() => setActiveTab('cards')}
                      className={`pb-2.5 flex items-center gap-2 border-b-2 cursor-pointer transition-colors ${
                        activeTab === 'cards'
                          ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                          : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      <Link2 size={16} />
                      <span>Part 3: Linked Cards ({linkedCards.length})</span>
                      {linkedCards.length > 0 && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300">
                          {cardsProgressPercent}% Progress
                        </span>
                      )}
                    </button>
                  </div>
                </div>

                {/* Tab Content Body */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
                  {/* TAB 1: Specification & Architecture */}
                  {activeTab === 'spec' && (
                    <div className="space-y-6 max-w-4xl">
                      {/* Functional Overview */}
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                          <FileText size={14} className="text-indigo-600" />
                          <span>Functional Overview & User Requirements (Overview)</span>
                        </label>
                        <textarea
                          rows={6}
                          value={editOverview}
                          onChange={(e) => setEditOverview(e.target.value)}
                          placeholder="Describe functional requirements, business logic, and user stories..."
                          className="w-full text-xs leading-relaxed p-3.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      {/* Technical Details & Architecture */}
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                          <Cpu size={14} className="text-indigo-600" />
                          <span>Technical Details, REST API & Database Architecture</span>
                        </label>
                        <textarea
                          rows={8}
                          value={editTechnicalDetails}
                          onChange={(e) => setEditTechnicalDetails(e.target.value)}
                          placeholder="Define API routes, table structures, algorithms, security checks, and performance requirements..."
                          className="w-full font-mono text-xs leading-relaxed p-3.5 bg-slate-900 text-indigo-100 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                    </div>
                  )}

                  {/* TAB 2: Gherkin Acceptance Criteria & Test Scenarios */}
                  {activeTab === 'gherkin' && (
                    <div className="space-y-6 max-w-4xl">
                      {/* Overall Scenario Pass Meter */}
                      <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between">
                        <div>
                          <h4 className="font-bold text-xs text-slate-900 dark:text-white">
                            Acceptance Test Scenario Coverage (Gherkin Verification)
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {passedScenariosCount} of {scenarios.length} test scenarios verified successfully
                          </p>
                        </div>
                        <div className="w-36 flex items-center gap-2">
                          <div className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-500 transition-all duration-300"
                              style={{ width: `${scenariosPassPercent}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold font-mono text-emerald-600 dark:text-emerald-400">
                            {scenariosPassPercent}%
                          </span>
                        </div>
                      </div>

                      {/* Scenario List */}
                      <div className="space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Test Scenarios (Given - When - Then)
                        </h4>

                        {scenarios.length === 0 ? (
                          <div className="p-6 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl text-center text-xs text-slate-400 italic">
                            No test scenarios defined yet. Add your first Gherkin scenario below.
                          </div>
                        ) : (
                          scenarios.map((sc) => (
                            <div
                              key={sc.id}
                              className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xs space-y-2 relative group"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <h5 className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-2">
                                  <span>🧪 {sc.title}</span>
                                </h5>

                                <div className="flex items-center gap-2">
                                  <select
                                    value={sc.status}
                                    onChange={(e) => handleUpdateScenarioStatus(sc.id, e.target.value as any)}
                                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                                      sc.status === 'Passed' ? 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-300' :
                                      sc.status === 'Failed' ? 'bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-950/80 dark:text-rose-300' :
                                      sc.status === 'In Progress' ? 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/80 dark:text-amber-300' :
                                      'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-700 dark:text-slate-300'
                                    }`}
                                  >
                                    <option value="Passed">Passed</option>
                                    <option value="Failed">Failed</option>
                                    <option value="In Progress">In Progress</option>
                                    <option value="Pending">Pending</option>
                                  </select>

                                  <button
                                    onClick={() => handleDeleteScenario(sc.id)}
                                    className="text-slate-400 hover:text-rose-600 p-1 rounded transition-colors opacity-0 group-hover:opacity-100 cursor-pointer"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </div>

                              <div className="font-mono text-[11px] bg-slate-50 dark:bg-slate-900/80 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1 text-slate-700 dark:text-slate-300">
                                <p><strong className="text-indigo-600 dark:text-indigo-400 font-bold">GIVEN</strong> {sc.given}</p>
                                {sc.when && <p><strong className="text-amber-600 dark:text-amber-400 font-bold">WHEN</strong> {sc.when}</p>}
                                {sc.then && <p><strong className="text-emerald-600 dark:text-emerald-400 font-bold">THEN</strong> {sc.then}</p>}
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      {/* Add New Scenario Form */}
                      <div className="p-4 bg-indigo-50/50 dark:bg-slate-800/50 border border-indigo-100 dark:border-slate-700 rounded-xl space-y-3">
                        <h4 className="font-bold text-xs text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                          <Plus size={14} />
                          <span>Add New Gherkin Test Scenario</span>
                        </h4>

                        <input
                          type="text"
                          value={newScenarioTitle}
                          onChange={(e) => setNewScenarioTitle(e.target.value)}
                          placeholder="Scenario title (e.g. Successful spec versioning)..."
                          className="w-full text-xs p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-mono">
                          <input
                            type="text"
                            value={newScenarioGiven}
                            onChange={(e) => setNewScenarioGiven(e.target.value)}
                            placeholder="GIVEN (Initial state)..."
                            className="p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100"
                          />
                          <input
                            type="text"
                            value={newScenarioWhen}
                            onChange={(e) => setNewScenarioWhen(e.target.value)}
                            placeholder="WHEN (Action)..."
                            className="p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100"
                          />
                          <input
                            type="text"
                            value={newScenarioThen}
                            onChange={(e) => setNewScenarioThen(e.target.value)}
                            placeholder="THEN (Expected outcome)..."
                            className="p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={handleAddScenario}
                          disabled={!newScenarioTitle.trim() || !newScenarioGiven.trim()}
                          className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all cursor-pointer"
                        >
                          <Plus size={14} />
                          <span>Add Scenario</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: Linked Cards & Sync with Sprint */}
                  {activeTab === 'cards' && (
                    <div className="space-y-6 max-w-4xl">
                      {/* Linked Cards Action Bar */}
                      <div className="p-4 bg-gradient-to-r from-indigo-900 to-violet-950 text-white rounded-xl flex flex-wrap items-center justify-between gap-3 shadow-md">
                        <div>
                          <h4 className="font-bold text-sm text-white flex items-center gap-2">
                            <span>🚀 AI Spec-to-Cards Decomposition</span>
                          </h4>
                          <p className="text-xs text-indigo-200 mt-0.5">
                            Automatically create Kanban cards and subtasks on the active board linked to this specification.
                          </p>
                        </div>

                        <button
                          onClick={handleAiGenerateCards}
                          disabled={isLoading}
                          className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-xs px-4 py-2 rounded-xl shadow-lg transition-all cursor-pointer flex items-center gap-1.5 border border-emerald-300/40"
                        >
                          <Sparkles size={15} />
                          <span>{isLoading ? 'Generating cards...' : 'AI Generate Cards'}</span>
                        </button>
                      </div>

                      {/* Linked Cards List */}
                      <div className="space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Linked Cards on Boards ({linkedCards.length})
                        </h4>

                        {linkedCards.length === 0 ? (
                          <div className="p-8 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl text-center text-xs text-slate-400 italic">
                            No linked cards currently. Click "AI Generate Cards" above to auto-populate the Sprint board from the specification.
                          </div>
                        ) : (
                          linkedCards.map((card) => (
                            <div
                              key={card.id}
                              onClick={() => {
                                if (onSelectCard) {
                                  onSelectCard(card);
                                  onClose();
                                }
                              }}
                              className="p-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:border-indigo-400 cursor-pointer transition-all flex items-center justify-between gap-3 shadow-2xs group"
                            >
                              <div className="flex items-center gap-3">
                                <div className={`w-8 h-8 rounded-lg font-mono font-bold text-xs flex items-center justify-center shrink-0 ${
                                  card.progress === 100 
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' 
                                    : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300'
                                }`}>
                                  {card.storyPoints ? `${card.storyPoints}pt` : '—'}
                                </div>
                                <div>
                                  <h5 className="font-bold text-xs text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                                    {card.title}
                                  </h5>
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                                    {card.description}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-3 shrink-0 text-xs">
                                <div className="text-right">
                                  <div className="font-bold font-mono text-slate-700 dark:text-slate-300">
                                    {card.progress || 0}% Progress
                                  </div>
                                  <span className="text-[10px] text-slate-400">
                                    {card.dueDate || 'No due date'}
                                  </span>
                                </div>
                                <ChevronRight size={16} className="text-slate-400 group-hover:translate-x-1 transition-transform" />
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400">
                <FileCode2 size={48} className="text-slate-300 dark:text-slate-700 mb-3" />
                <h3 className="font-bold text-base text-slate-700 dark:text-slate-300">
                  Select a specification from the list
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-500 max-w-sm mt-1">
                  Or create a new one by clicking "+ New Specification" or use Gemini AI for automated spec writing.
                </p>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* Modal 1: AI Spec Generation Prompt */}
      <AnimatePresence>
        {showAiModal && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-indigo-200 dark:border-indigo-900 shadow-2xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles size={18} className="text-indigo-600 dark:text-indigo-400" />
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    Gemini AI Specification Generator
                  </h3>
                </div>
                <button onClick={() => setShowAiModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Specification Category</label>
                  <select
                    value={aiCategory}
                    onChange={(e) => setAiCategory(e.target.value as any)}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 mt-1 text-slate-800 dark:text-slate-100"
                  >
                    <option value="Functional">Functional (Features & Requirements)</option>
                    <option value="Technical">Technical (Technical Details & API)</option>
                    <option value="Architecture">Architecture (System Architecture)</option>
                    <option value="API">API & Integrations</option>
                    <option value="Security">Security & Access</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Description of Feature or Module</label>
                  <textarea
                    rows={4}
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="e.g. Create a spec for a real-time notification system with WebSockets and push notifications for task status changes..."
                    className="w-full text-xs p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 mt-1"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAiModal(false)}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAiGenerateSpec}
                  disabled={!aiPrompt.trim() || isAiGenerating}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5 shadow-md cursor-pointer"
                >
                  <Sparkles size={15} />
                  <span>{isAiGenerating ? 'AI Architect writing...' : 'Generate Specification'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal 2: Bump Version Changelog */}
      <AnimatePresence>
        {showVersionModal && selectedSpec && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <History size={18} className="text-indigo-600 dark:text-indigo-400" />
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    Versioning & Change History ({selectedSpec.code})
                  </h3>
                </div>
                <button onClick={() => setShowVersionModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X size={18} />
                </button>
              </div>

              {/* Version History Log */}
              <div className="max-h-44 overflow-y-auto space-y-2 pr-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Previous Versions</label>
                {(selectedSpec.versions || []).map((v, idx) => (
                  <div key={idx} className="p-2.5 bg-slate-50 dark:bg-slate-800 rounded-lg text-xs border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center justify-between font-mono font-bold text-indigo-600 dark:text-indigo-300">
                      <span>{v.version}</span>
                      <span className="text-[10px] text-slate-400">{new Date(v.updatedAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1">{v.changelog}</p>
                    <div className="text-[10px] text-slate-400 mt-1">Author: {v.author}</div>
                  </div>
                ))}
              </div>

              {/* Create new version form */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Add New Version (Bump Version)
                </label>
                <input
                  type="text"
                  value={versionChangelog}
                  onChange={(e) => setVersionChangelog(e.target.value)}
                  placeholder="Description of changes in new specification version..."
                  className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowVersionModal(false)}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={handleBumpVersion}
                  disabled={!versionChangelog.trim()}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1 shadow-md cursor-pointer"
                >
                  <GitBranch size={14} />
                  <span>Create New Version</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
